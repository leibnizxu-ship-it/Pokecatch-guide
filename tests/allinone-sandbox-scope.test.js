const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const noop = () => {};
const timerOps = ['solve', 'trial', 'train', 'ug', 'dayPlan', 'offline'];
const longOps = [...timerOps, 'geodes'];

function load(file, context) {
  context.window = context.self = context;
  const filename = path.resolve(__dirname, '../allinone', file);
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), context, { filename });
  return context;
}

function fusion(state, port) {
  const Game = {
    S: { mons: [] }, DEX: { 104: {}, 105: {} }, now: () => 0, getMon: noop,
    shinyGot: id => id === 104, regionOfDex: () => 'kanto'
  };
  const ns = { Game, FORMS: { baseOf: id => id }, Mega: { GEMS: [] } };
  const source = { src: 'game' };
  const ctx = load('sandbox/training-custom-sim.js', {
    PCCEngine: {
      boot: () => ({ env: { state, g: {} }, ns }),
      createEngine: () => ({ loadSave: noop })
    },
    PCCPort: port
  });
  return args => ctx.PCCFusionSandbox.run(args, {}, source, '{}');
}

test('land and road prune by the live Game.shinyGot for every route input unless explicitly disabled', async () => {
  const run = fusion({ timers: false }, (_, options) => ({
    landPlan: () => ({ far: true, n: options.ids[0] }), leaguesOpen: () => [], leagueRooms: noop, numberedAhead: noop,
    queuePlan: () => ({ pick: options.queue[0] }),
    runInfo: ids => ({ hits: [...ids] }), itemRun: () => ({}), replayAt: noop,
    shinyForecast: () => ({}), previewChapters: () => [], shinyStep: noop,
    btTowerBans: () => options.ids
  }));
  const ids = ['104', 105, 999];
  for (const op of ['land', 'road']) {
    for (const autoPruneShiny of [undefined, true, null, false]) {
      const result = await run({ op, ids, mode: 'queue', autoPruneShiny });
      const plan = op === 'land' ? result : result.plan;
      const expected = autoPruneShiny === false ? [104, 105] : [105];
      assert.deepEqual([...plan.hits], expected, op);
      assert.equal(plan.n, expected[0], op);
      assert.equal(plan.pick.id, expected[0], op);
    }
  }
  assert.deepEqual([...(await run({ op: 'tower', ids }))], [104, 105], 'unrelated ids must be retained');
  const empty = await run({ op: 'land', ids: [104], mode: 'queue' });
  assert.equal(empty.pick, null);
  assert.equal(empty.hits.length, 0);
});

test('only simulations enable game timers, restoring the incoming state on errors and early returns', async () => {
  let current;
  const writes = [];
  const state = { get timers() { return current; }, set timers(v) { writes.push(v); current = v; } };
  // Stop inside each op at the first call into the game, while its timer scope is active.
  const stop = new Error('game call');
  const run = fusion(state, () => new Proxy({}, { get: () => () => { throw stop; } }));
  const readOps = ['land', 'road', 'geodes', 'dex', 'trade', 'casino', 'minimap', 'eggs', 'fights', 'tower'];
  for (const initial of [false, true]) {
    current = initial;
    for (const op of [...timerOps, ...readOps, 'candy', 'ask', 'stones']) {
      if (['candy', 'ask', 'stones'].includes(op)) await run({ op });
      else await assert.rejects(run({ op }), e => e === stop, op);
      assert.deepEqual(writes.splice(0), timerOps.includes(op) ? [true, initial] : [], op);
      assert.equal(current, initial, op);
    }
  }
});

test('simulate and exactSimulate keep an outer timer scope intact on success and rejection', async () => {
  const { createEngine } = require('../allinone/sandbox/engine-core.js');
  const state = { timers: false };
  const team = ['a', 'b', 'c'];
  const Game = {
    S: { under: {} }, load: noop, allMons: () => [], getMon: uid => ({ uid }),
    beingOf: m => m.uid, teamApart: () => false
  };
  let fail;
  const Underground = {
    best: noop, starts: noop, unlocked: noop, today: () => ({}), themeOf: noop, lootSum: () => ({}),
    async simulate() {
      await Promise.resolve();
      assert.equal(state.timers, true);
      if (fail) throw Error('simulation failed');
      return { floors: 1, at: [1] };
    }
  };
  const ns = { Game, Underground, STORY: { REGIONS: [] }, CONFIG: { UNDERGROUND: { TEAM: 3, STEP_MS: 1 } } };
  const engine = createEngine({ ns, env: { state, store: new Map(), setRandom: noop } });
  engine.loadSave('{}');
  for (const op of ['simulate', 'exactSimulate']) {
    for (const initial of [false, true]) {
      state.timers = initial;
      fail = false;
      assert.equal((await engine[op](team, 'ice', 1, 12)).floors, 1);
      assert.equal(state.timers, initial, op);
      fail = true;
      await assert.rejects(engine[op](team, 'ice', 1, 12), /simulation failed/);
      assert.equal(state.timers, initial, op);
    }
  }
});

test('fusion sends a 2.5s heartbeat for long ops, stops on cancellation and releases intervals', async () => {
  const messages = [], delays = [];
  const port = { postMessage: m => messages.push(m) };
  let pulse;
  load('sandbox/engine.js', {
    __PCC_INLINE_PORT__: port, setTimeout: queueMicrotask, clearTimeout: noop,
    setInterval(fn, ms) { pulse = fn; delays.push(ms); return 1; },
    clearInterval() { pulse = null; },
    PCCEngine: { boot: () => ({}), extract: () => ({ build: {} }), createEngine: () => ({}) },
    PCCFusionSandbox: { run({ op }, job) {
      pulse?.();
      job.cancelled = true;
      pulse?.();
      if (op === 'geodes') throw Error('interrupted');
    } }
  });
  port.onmessage({ data: { id: 'boot', cmd: 'boot' } });
  for (const op of [...longOps, 'dex', 'land']) {
    port.onmessage({ data: { id: op, cmd: 'fusion', args: { op } } });
    await new Promise(setImmediate);
    const replies = messages.filter(m => m.id === op);
    assert.deepEqual(delays.splice(0), longOps.includes(op) ? [2500] : [], op);
    assert.equal(replies.filter(m => m.progress).length, longOps.includes(op) ? 1 : 0, op);
    if (op === 'geodes') assert.equal(replies.at(-1).error, 'interrupted');
    else assert.equal(replies.at(-1).ok, true, op);
    assert.ok(!pulse, op);
  }
});

test('shiny center allows 180s for long ops including ug/geodes and 35s for ordinary reads', async () => {
  const element = () => ({
    children: [], append(child) { this.children.push(child); },
    prepend: noop, replaceChildren: noop, setAttribute: noop
  });
  let delay;
  const { FusionUI } = load('companion/views/view-shiny-center.js', {
    PCC_DATA: { species: {} },
    document: { querySelector: element, createElement: element, addEventListener: noop },
    MutationObserver: class { observe() {} },
    chrome: {
      runtime: { getManifest: () => ({}) },
      tabs: { query: async () => [{ id: 1 }], sendMessage: () => new Promise(noop) }
    },
    setTimeout(fn, ms) { delay = ms; queueMicrotask(fn); return 1; }, clearTimeout: noop
  });
  for (const op of [...longOps, 'originalPlan', 'dex', 'land']) {
    await assert.rejects(FusionUI.api(op), /引擎响应超时/);
    assert.equal(delay, ['dex', 'land'].includes(op) ? 35000 : 180000, op);
  }
});
