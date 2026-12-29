const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8').replace(/\r\n/g, '\n');
const run = (ctx, rel) => vm.runInContext(read(rel), ctx, { filename: rel });
const plain = (val) => JSON.parse(JSON.stringify(val));
const tick = () => new Promise((resolve) => setImmediate(resolve));
const noop = () => {};

function createMemoryChrome(initialLocal = {}, sendMessageImpl = async () => ({ granted: true })) {
  const store = new Map(Object.entries(initialLocal).map(([k, v]) => [k, structuredClone(v)]));
  const changeListeners = new Set();

  function emitChanges(changes) {
    if (!Object.keys(changes).length) return;
    for (const fn of [...changeListeners]) {
      fn(structuredClone(changes), 'local');
    }
  }

  const local = {
    get(keys, cb) {
      const out = {};
      if (keys == null) {
        for (const [k, v] of store.entries()) out[k] = structuredClone(v);
      } else if (typeof keys === 'string') {
        if (store.has(keys)) out[keys] = structuredClone(store.get(keys));
      } else if (Array.isArray(keys)) {
        for (const k of keys) {
          if (store.has(k)) out[k] = structuredClone(store.get(k));
        }
      } else if (typeof keys === 'object') {
        for (const [k, defVal] of Object.entries(keys)) {
          out[k] = store.has(k) ? structuredClone(store.get(k)) : structuredClone(defVal);
        }
      }
      if (typeof cb === 'function') {
        cb(out);
        return;
      }
      return Promise.resolve(out);
    },
    set(items, cb) {
      const changes = {};
      for (const [k, v] of Object.entries(items || {})) {
        const oldValue = store.has(k) ? structuredClone(store.get(k)) : undefined;
        const newValue = structuredClone(v);
        store.set(k, newValue);
        changes[k] = { oldValue, newValue };
      }
      emitChanges(changes);
      if (typeof cb === 'function') {
        cb();
        return;
      }
      return Promise.resolve();
    },
    remove(keys, cb) {
      const list = Array.isArray(keys) ? keys : [keys];
      const changes = {};
      for (const k of list) {
        if (store.has(k)) {
          changes[k] = { oldValue: structuredClone(store.get(k)), newValue: undefined };
          store.delete(k);
        }
      }
      emitChanges(changes);
      if (typeof cb === 'function') {
        cb();
        return;
      }
      return Promise.resolve();
    }
  };

  return {
    store,
    chrome: {
      runtime: {
        id: 'test-ext-id',
        lastError: null,
        sendMessage: sendMessageImpl
      },
      storage: {
        local,
        onChanged: {
          addListener(fn) { changeListeners.add(fn); },
          removeListener(fn) { changeListeners.delete(fn); }
        }
      }
    }
  };
}

function createQolSandbox(opts = {}) {
  let nowMs = opts.now ?? Date.parse('2026-12-29T12:00:00Z');
  class MockDate extends Date {
    constructor(...args) {
      super(...(args.length ? args : [nowMs]));
    }
    static now() {
      return nowMs;
    }
  }

  const ls = new Map();
  if (opts.save) {
    ls.set('gachamon-save-v1', JSON.stringify(opts.save));
  }
  const localStorage = {
    getItem: (k) => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => ls.set(k, String(v)),
    removeItem: (k) => ls.delete(k)
  };

  const initialChrome = Object.assign({}, opts.chromeStorage || {});
  if (opts.qolPrefs) {
    initialChrome['pcgComp.qolPrefs'] = opts.qolPrefs;
  }
  const { chrome, store } = createMemoryChrome(initialChrome, opts.sendMessage);

  const docListeners = new Map();
  const winListeners = new Map();
  const makeTarget = (map) => ({
    addEventListener(type, fn, options) {
      const list = map.get(type) || [];
      list.push({ fn, once: Boolean(options && options.once) });
      map.set(type, list);
    },
    removeEventListener(type, fn) {
      const list = map.get(type);
      if (!list) return;
      map.set(type, list.filter((entry) => entry.fn !== fn));
    },
    dispatchEvent(evt) {
      const list = (map.get(evt.type) || []).slice();
      for (const entry of list) {
        if (entry.once) {
          const cur = map.get(evt.type) || [];
          map.set(evt.type, cur.filter((x) => x !== entry));
        }
        entry.fn(evt);
      }
      return true;
    }
  });

  const docTarget = makeTarget(docListeners);
  const winTarget = makeTarget(winListeners);

  const document = {
    readyState: 'complete',
    hidden: false,
    body: { classList: { contains: () => false } },
    querySelector: (sel) => (sel === '#app #tabs' ? {} : null),
    querySelectorAll: () => [],
    createElement: () => ({ style: {}, dataset: {}, append: noop, remove: noop }),
    ...docTarget
  };

  const ctx = vm.createContext({
    console,
    Date: MockDate,
    URL,
    URLSearchParams,
    Event,
    CustomEvent,
    structuredClone,
    localStorage,
    document,
    chrome,
    navigator: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0.0.0' },
    location: new URL('https://pokecatch-online.app/play'),
    setTimeout: () => 0,
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop,
    ...winTarget
  });
  ctx.window = ctx.self = ctx.top = ctx.parent = ctx;
  ctx.PCC = {};

  run(ctx, 'allinone/companion/qol/qol-core.js');

  return {
    w: ctx,
    chrome,
    chromeStore: store,
    localStorageMap: ls,
    setSave(save) {
      ls.set('gachamon-save-v1', JSON.stringify(save));
    },
    getNow: () => nowMs,
    advanceNow: (ms) => { nowMs += ms; return nowMs; }
  };
}

function loadSidepanelExports() {
  const ctx = vm.createContext({
    console,
    URL,
    URLSearchParams,
    setTimeout: () => 0,
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop
  });
  ctx.window = ctx.self = ctx;
  run(ctx, 'allinone/companion/sidepanel.js');
  return ctx.PcgSidePanel;
}

function loadAddonStateExports() {
  const ctx = vm.createContext({ console, Date });
  ctx.window = ctx.self = ctx;
  ctx.PCC = {};
  run(ctx, 'allinone/src/mega-dex-addon/addon-state.js');
  return ctx.PCC.mdAddon.state;
}

// ============================================================================
// 1. qol-core.js Priority Arbitration (VM-loaded)
// ============================================================================

test('qol-core: isUndergroundOwner classifies underground vs non-underground owners accurately', () => {
  const { w } = createQolSandbox();
  const Q = w.PCG_QOL;

  for (const ugOwner of ['ug-dispatch', 'stagePlan', 'ug-embed-stage', 'pilot-ug', '  pilot-ug  ']) {
    assert.equal(Q.isUndergroundOwner(ugOwner), true, `${ugOwner} should be an underground owner`);
  }

  for (const nonUg of ['shiny-steer', 'hunt-queue', 'pilot', 'casino-auto', 'auto-lineup', '', null, undefined, 123]) {
    assert.equal(Q.isUndergroundOwner(nonUg), false, `${String(nonUg)} should NOT be an underground owner`);
  }
});

test('qol-core: when PCC.fusion.blocked() is true, underground owners acquire mutex while lower-priority owners are blocked', () => {
  const { w } = createQolSandbox();
  const mutex = w.__PCC_MUTEX__;
  w.PCC.fusion = { blocked: () => true };

  // Underground owners bypass fusion.blocked()
  for (const ugOwner of ['ug-dispatch', 'stagePlan', 'ug-embed-stage', 'pilot-ug']) {
    assert.equal(mutex.isHeldByOther(ugOwner), false, `${ugOwner} must not see mutex held by other`);
    assert.equal(mutex.acquire(ugOwner, 10000), true, `${ugOwner} must acquire mutex despite fusion.blocked()`);
    assert.equal(mutex.owner(), ugOwner);
    assert.equal(mutex.release(ugOwner), true);
  }

  // Lower-priority owners are blocked by fusion.blocked()
  for (const lowOwner of ['pilot', 'casino-auto', 'auto-lineup']) {
    assert.equal(mutex.isHeldByOther(lowOwner), true, `${lowOwner} must see mutex blocked`);
    assert.equal(mutex.acquire(lowOwner, 10000), false, `${lowOwner} must NOT acquire mutex when fusion.blocked()`);
  }

  // shiny-steer / hunt-queue themselves still acquire when UG is not active
  for (const shinyOwner of ['shiny-steer', 'hunt-queue']) {
    assert.equal(mutex.isHeldByOther(shinyOwner), false);
    assert.equal(mutex.acquire(shinyOwner, 10000), true);
    assert.equal(mutex.release(shinyOwner), true);
  }
});

test('qol-core: isUndergroundPriorityActive blocks shiny-steer & hunt-queue across all 4 triggers and restores immediately on release', () => {
  const { w } = createQolSandbox();
  const Q = w.PCG_QOL;
  const mutex = w.__PCC_MUTEX__;

  const scenarios = [
    {
      name: 'PCC.underPlan.staging',
      activate: () => { w.PCC.underPlan = { staging: true }; },
      deactivate: () => { w.PCC.underPlan.staging = false; }
    },
    {
      name: 'PCG_UG_DISPATCH.isDispatching()',
      activate: () => { w.PCG_UG_DISPATCH = { isDispatching: () => true }; },
      deactivate: () => { w.PCG_UG_DISPATCH = { isDispatching: () => false }; }
    },
    {
      name: 'PCC.pilot.isUndergroundUrgent()',
      activate: () => { w.PCC.pilot = { state: { busy: false, task: '' }, isUndergroundUrgent: () => true }; },
      deactivate: () => { w.PCC.pilot = { state: { busy: false, task: '' }, isUndergroundUrgent: () => false }; }
    },
    {
      name: 'mutex held by ug-dispatch',
      activate: () => { assert.equal(mutex.acquire('ug-dispatch', 15000), true); },
      deactivate: () => { assert.equal(mutex.release('ug-dispatch'), true); }
    },
    {
      name: 'mutex held by pilot-ug',
      activate: () => { assert.equal(mutex.acquire('pilot-ug', 15000), true); },
      deactivate: () => { assert.equal(mutex.release('pilot-ug'), true); }
    }
  ];

  for (const sc of scenarios) {
    assert.equal(Q.isUndergroundPriorityActive(), false, `baseline before ${sc.name}`);
    sc.activate();

    assert.equal(Q.isUndergroundPriorityActive(), true, `${sc.name} must activate underground priority`);
    for (const owner of ['shiny-steer', 'hunt-queue']) {
      assert.equal(mutex.acquire(owner, 10000), false, `${owner} cannot acquire during ${sc.name}`);
      assert.equal(mutex.isHeldByOther(owner), true, `isHeldByOther(${owner}) must be true during ${sc.name}`);
      assert.equal(Q.canAutomate(owner), false, `canAutomate(${owner}) must be false during ${sc.name}`);
    }

    sc.deactivate();

    assert.equal(Q.isUndergroundPriorityActive(), false, `${sc.name} cleared`);
    assert.equal(mutex.isHeldByOther('shiny-steer'), false, `shiny-steer unblocked after ${sc.name}`);
    assert.equal(Q.canAutomate('shiny-steer'), true, `canAutomate(shiny-steer) restored after ${sc.name}`);
    assert.equal(mutex.acquire('shiny-steer', 10000), true, `shiny-steer immediately acquires after ${sc.name}`);
    assert.equal(mutex.release('shiny-steer'), true);
  }
});

test('qol-core: globalPause blocks ALL owners including underground owners', async () => {
  const { w } = createQolSandbox();
  const Q = w.PCG_QOL;
  const mutex = w.__PCC_MUTEX__;

  await Q.setPrefs({ globalPause: true });
  assert.equal(Q.isPilotBusy(), true);

  for (const owner of ['ug-dispatch', 'stagePlan', 'ug-embed-stage', 'pilot-ug', 'shiny-steer', 'hunt-queue', 'pilot', 'casino-auto', 'auto-lineup']) {
    assert.equal(mutex.acquire(owner, 10000), false, `${owner} must be blocked under globalPause`);
    assert.equal(mutex.isHeldByOther(owner), true, `isHeldByOther(${owner}) must be true under globalPause`);
    assert.equal(Q.canAutomate(owner), false, `canAutomate(${owner}) must be false under globalPause`);
  }

  await Q.setPrefs({ globalPause: false });
  assert.equal(mutex.acquire('ug-dispatch', 10000), true);
  assert.equal(mutex.release('ug-dispatch'), true);
});

// ============================================================================
// 2. ns-client.js, shiny-steer.js, pilot.js, addon-exec.js Behavior Checks
// ============================================================================

test('ns-client: F.blocked() yields to underground priority (unless globalPause) and F.exclusive throws ugPreempted', async () => {
  const save = { trainer: { id: 'tr1', since: 100 } };
  const { w, getNow } = createQolSandbox({
    save,
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25], huntMode: 'pilot', globalPause: false }
  });
  run(w, 'allinone/src/ns-client.js');
  await w.PCG_QOL.ready();

  const F = w.PCC.fusion;
  F.leader = true;
  F.intercept = true;
  F.until = getNow() + 60000;

  // Baseline: shiny-steer intercepting blocks non-UG automation
  assert.equal(F.blocked(), true);

  // Underground priority active -> F.blocked() returns false
  w.PCC.underPlan = { staging: true };
  assert.equal(F.blocked(), false);

  // globalPause still forces F.blocked() === true even when underground priority is active
  await w.PCG_QOL.setPrefs({ globalPause: true });
  assert.equal(F.blocked(), true);
  await w.PCG_QOL.setPrefs({ globalPause: false });
  assert.equal(F.blocked(), false);

  // F.exclusive bails before mutex acquisition while underground priority is active
  let actCalls = 0;
  const skipped = await F.exclusive('shiny-steer', async () => { actCalls++; return 'ran'; });
  assert.equal(skipped, undefined);
  assert.equal(actCalls, 0);
  assert.equal(w.__PCC_MUTEX__.owner(), null);

  // F.exclusive preempts mid-flight when underground priority turns on during check()
  w.PCC.underPlan.staging = false;
  let caughtErr = null;
  let observedOwner = null;
  let observedPending = false;
  try {
    await F.exclusive('shiny-steer', async (check) => {
      actCalls++;
      observedOwner = w.__PCC_MUTEX__.owner();
      observedPending = F.pending;
      w.PCG_UG_DISPATCH = { isDispatching: () => true };
      check();
    });
  } catch (err) {
    caughtErr = err;
  }

  assert.equal(actCalls, 1);
  assert.equal(observedOwner, 'shiny-steer');
  assert.equal(observedPending, true);
  assert.ok(caughtErr && typeof caughtErr.message === 'string', 'preemption should throw an Error-like object');
  assert.match(caughtErr.message, /地下洞窟/);
  assert.equal(caughtErr.ugPreempted, true);
  assert.equal(F.intercept, false, 'F.intercept must be cleared immediately on ugPreempted');
  assert.equal(F.pending, false, 'F.pending must be cleared in finally');
  assert.equal(w.__PCC_MUTEX__.owner(), null, 'mutex must be released after ugPreempted');

  // F.exclusive also clears F.intercept immediately when ugPreempted triggers on entry check() before act() runs
  w.PCG_UG_DISPATCH = { isDispatching: () => false };
  F.intercept = true;
  const origMtx = w.__PCC_MUTEX__;
  w.__PCC_MUTEX__ = Object.assign({}, origMtx, {
    acquire(ownerName, ttl) {
      const ok = origMtx.acquire(ownerName, ttl);
      if (ok && ownerName === 'shiny-steer') {
        w.PCG_UG_DISPATCH = { isDispatching: () => true };
      }
      return ok;
    }
  });
  let preActCalls = 0;
  let preActErr = null;
  try {
    await F.exclusive('shiny-steer', async () => { preActCalls++; });
  } catch (err) {
    preActErr = err;
  } finally {
    w.__PCC_MUTEX__ = origMtx;
    w.PCG_UG_DISPATCH = { isDispatching: () => false };
  }
  assert.equal(preActCalls, 0);
  assert.equal(preActErr && preActErr.ugPreempted, true);
  assert.equal(F.intercept, false, 'F.intercept must be cleared immediately even when entry check() throws ugPreempted');
  assert.equal(F.pending, false);
  assert.equal(w.__PCC_MUTEX__.owner(), null);
});

test('shiny-steer: yields on underground priority or disabledActions and does not increment tries on ugPreempted', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    wildN: 50,
    adv: { chapter: 1, node: 2, nodes: [0, 1, 2, 3, 4, 5], league: false, paused: false, pending: false }
  };
  const { w, chrome, getNow, advanceNow } = createQolSandbox({
    save,
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25], huntMode: 'pilot', globalPause: false }
  });
  run(w, 'allinone/src/ns-client.js');
  await w.PCG_QOL.ready();

  const F = w.PCC.fusion;
  let shinyTick = null;
  F.poll = (fn) => {
    shinyTick = fn;
    return noop;
  };

  let predictCalls = 0;
  let predictHook = null;
  F.predict = async () => {
    predictCalls++;
    if (predictHook) predictHook();
    return { n: 55, kind: 'move', dest: { ch: 5, cx: 1 }, here: { ch: 1, cx: 0 } };
  };

  const updateCalls = [];
  F.update = async (patch) => {
    updateCalls.push(structuredClone(patch));
    await w.PCG_QOL.setPrefs(patch);
  };

  let travelCalls = 0;
  let travelHandler = async (check) => {
    check();
    return false;
  };

  w.PCC.pilotSteps = {
    modal: () => null,
    read: () => save,
    actions: (check) => ({
      travel: async (target, restart, flag, valid) => {
        travelCalls++;
        return await travelHandler(check, target, restart, valid);
      }
    })
  };

  run(w, 'allinone/src/shiny-steer.js');
  assert.equal(typeof shinyTick, 'function');

  F.leader = true;
  F.until = getNow() + 600000;

  // Tick 1 hydrates loadedOwner from storage
  await shinyTick();
  assert.equal(predictCalls, 0);

  // A. Underground priority active before predict -> immediate yield
  F.intercept = true;
  w.PCC.underPlan = { staging: true };
  await shinyTick();
  assert.equal(F.intercept, false);
  assert.match(F.note, /地下洞窟/);
  assert.equal(predictCalls, 0);
  assert.equal(travelCalls, 0);

  // B. Underground priority activates during await F.predict('land') -> yield before exclusive/travel
  w.PCC.underPlan.staging = false;
  F.intercept = true;
  predictHook = () => { w.PCC.underPlan.staging = true; };
  await shinyTick();
  predictHook = null;
  assert.equal(F.intercept, false);
  assert.match(F.note, /地下洞窟/);
  assert.equal(predictCalls, 1);
  assert.equal(travelCalls, 0);

  // C. shiny_steer disabled via homepage priority order (chrome.storage.local['pcgComp.prefs.<who>'])
  w.PCC.underPlan.staging = false;
  await chrome.storage.local.set({ 'pcgComp.prefs.100-tr1': { disabledActions: ['shiny_steer'] } });
  F.intercept = true;
  await shinyTick();
  assert.equal(F.intercept, false);
  assert.match(F.note, /已停用闪光领航/);
  assert.equal(travelCalls, 0);

  // Re-enable shiny_steer via storage onChanged
  await chrome.storage.local.set({ 'pcgComp.prefs.100-tr1': { disabledActions: [] } });

  // D. Mid-flight ugPreempted must clear F.intercept and NOT increment tries (even after 4+ consecutive preemptions)
  travelHandler = async (check) => {
    w.PCC.underPlan.staging = true;
    check(); // throws { ugPreempted: true }
    return false;
  };

  for (let i = 0; i < 4; i++) {
    w.PCC.underPlan.staging = false;
    F.until = getNow() + 600000;
    let err = null;
    try {
      await shinyTick();
    } catch (e) {
      err = e;
    }
    assert.ok(err && err.ugPreempted === true, `attempt ${i + 1} should throw ugPreempted`);
    assert.equal(F.intercept, false, `attempt ${i + 1} should clear F.intercept`);
    advanceNow(5000);
  }
  assert.equal(travelCalls, 4);
  assert.equal(updateCalls.length, 0, 'ugPreempted must NEVER trigger 3-strike auto-stop');
  assert.equal(w.PCG_QOL.getPrefs().shinyAuto, true);

  // E. Contrast: 3 real (non-ugPreempted) failed attempts DO increment tries and auto-stop on the 4th tick
  w.PCC.underPlan.staging = false;
  travelHandler = async (check) => {
    check();
    return false;
  };
  for (let i = 0; i < 3; i++) {
    F.until = getNow() + 600000;
    await shinyTick();
    advanceNow(5000);
  }
  assert.equal(updateCalls.length, 0);
  F.until = getNow() + 600000;
  await assert.rejects(() => shinyTick(), /连续 3 次无进展/);
  assert.equal(updateCalls.length, 1);
  assert.deepEqual(updateCalls[0], { huntMode: 'pilot', shinyAuto: false });
});

test('pilot: exports isUndergroundUrgent, executes take/send with pilot-ug while fusion.blocked() is true, and stops before snacks/addons/autoUp', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    adv: { unlocked: 50, badges: [], battle: null },
    mons: [
      { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
      { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false },
      { uid: 'm3', id: 7, level: 100, rank: 5, shiny: false }
    ],
    under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
  };

  const { w, getNow } = createQolSandbox({ save });
  const P = w.PCC;

  const kv = new Map();
  let analyzeState = {
    ready: true,
    unlocked: true,
    quota: { left: 10, sent: 0, perDay: 12, used: {}, starts: [1, 30, 60], resetAt: getNow() + 3600000 },
    runs: [{ id: 'run1', bay: 0, theme: 'lush', from: 1, finalFloor: 140, ready: true, done: true, start: getNow() - 60000, lootFinal: { geodes: [0, 0, 0, 1, 0], items: {} } }],
    bays: [{ bay: 0, run: null, next: 'lush' }],
    takeOrder: [0]
  };
  let groupWait = null;

  const calls = {
    take: [],
    depart: [],
    snacks: 0,
    addon: 0,
    autoUp: 0
  };

  P.now = () => getNow();
  P.parisDay = () => '2026-12-29';
  P.util = { esc: (x) => String(x), arr: (x) => (Array.isArray(x) ? x : []) };
  P.data = {
    solo: false,
    under: { themes: [{ key: 'lush', name: '繁茂溶洞' }, { key: 'frozen', name: '冰封溶洞' }] }
  };
  P.app = { verifiedBundle: 'app.test.js', dataState: 'ok', faults59: {}, save };
  P.page = { state: 'ok' };
  P.store = {
    ready: Promise.resolve(),
    get: (k, def) => (kv.has(k) ? kv.get(k) : def),
    set: (k, v) => kv.set(k, v)
  };
  P.ui = { el: null, onChange: noop, invalidate: noop, scheduleRender: noop, render: noop, toast: noop };
  P.dex = { isMega: () => false, baseOf: (id) => id };
  P.engine = {
    bundleName: () => 'app.test.js',
    ensure: async () => {},
    sync: async () => {},
    info: { bundle: 'app.test.js', seedsOk: true }
  };
  P.rotation = { ids: () => [] };
  P.floorReview = { match: () => null, count: () => 0, logView: () => '', actualTag: () => '' };
  P.returnScreen = { interrupted: () => false, begin: noop, clear: noop, idle: async () => {} };
  P.recovery = { suspended: () => false, save: noop, clear: noop, changed: noop, started: noop, recoverable: () => false };
  P.underground = { analyze: () => analyzeState, quota: () => analyzeState.quota };
  P.planner = {
    busy: false,
    result: null,
    cancel: noop,
    boardKey: () => 'bk-1',
    settingsKey: () => 'sk-1',
    loadout77: () => 'lo-1',
    startMatches: () => true,
    skipped: () => [],
    needsBoard: () => false,
    reserveIds: () => [],
    kept: () => false,
    groupDecision: () => groupWait,
    freeList: (info) => info.bays.filter((b) => !b.run && b.next),
    holdKey80: () => 'hk-1',
    current: () => null,
    validPlan: () => true,
    prepare: async () => ({ ok: true, slots: [] })
  };
  P.snacks = {
    defaults: { snackOn: false, snackList: [] },
    selection: () => [],
    enabled: (c) => Boolean(c.snackOn),
    step: async () => { calls.snacks++; return { acted: false, why: 'snack' }; }
  };
  P.autoUp = {
    defaults: { up: false, upRestore: false, upList: [], upLeads: [], upRoute: 'best', upCh: 0 },
    info: { out: null, pending: false },
    invalidate: noop,
    step: async () => { calls.autoUp++; return { acted: false, why: 'up' }; }
  };
  P.addons = {
    pilotSlots: [{
      tab: 'megadex',
      hasJob: () => true,
      pilotStep: async () => { calls.addon++; return { acted: false }; }
    }]
  };
  P.pilotSteps = {
    read: () => save,
    modal: () => null,
    getScreen: () => 'adventure',
    select: () => null,
    clearNotice: async () => false,
    actions: (check) => ({
      take: async (r) => {
        check();
        calls.take.push({ bay: r.bay, lockOwner: w.__PCC_MUTEX__.owner() });
      },
      depart: async (row, assertFn) => {
        check();
        assertFn(false);
        calls.depart.push({ bay: row.bay, lockOwner: w.__PCC_MUTEX__.owner() });
        save.under.n += 1;
        return { res: null };
      },
      underground: async () => { check(); },
      click: async () => { check(); }
    })
  };
  P.fusion = {
    intercept: true,
    leader: true,
    until: getNow() + 600000,
    prefs: { huntOwner: 'tr1/100' },
    account: 'tr1/100',
    blocked: () => true
  };

  run(w, 'allinone/src/pilot.js');
  await tick();

  assert.equal(typeof P.pilot.isUndergroundUrgent, 'function');
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'inactive pilot is not underground urgent');

  // Activate pilot with take + snacks + up enabled
  P.pilot.put('take', true);
  P.pilot.put('snackOn', true);
  P.pilot.put('up', true);
  Object.assign(P.pilot.state, {
    active: true,
    owner: '100-tr1',
    day: '2026-12-29',
    tickAt: 0,
    busy: false,
    generation: 1
  });

  // A. Urgent take runs with 'pilot-ug' even though P.fusion.blocked() returns true
  assert.equal(P.pilot.isUndergroundUrgent(), true);
  await P.pilot.tick();
  assert.equal(calls.take.length, 1);
  assert.equal(calls.take[0].lockOwner, 'pilot-ug');
  assert.equal(P.pilot.state.sessionTake, 1);
  assert.equal(w.__PCC_MUTEX__.owner(), null, 'pilot-ug mutex released after tick');
  assert.equal(calls.snacks, 0);
  assert.equal(calls.addon, 0);
  assert.equal(calls.autoUp, 0);

  // B. Urgent send runs with 'pilot-ug' even though P.fusion.blocked() returns true
  analyzeState.runs = [];
  P.pilot.put('send', true);
  P.pilot.state.tickAt = 0;
  P.pilot.state.batch = {
    day: '2026-12-29',
    settingsKey: 'sk-1',
    sent: 0,
    next: 0,
    slots: [{
      idx: 0,
      runN: 0,
      bay: 0,
      theme: 'lush',
      from: 1,
      loadout77: 'lo-1',
      changes: [],
      team: save.mons.map((m) => ({ ...m }))
    }]
  };

  assert.equal(P.pilot.isUndergroundUrgent(), true);
  await P.pilot.tick();
  assert.equal(calls.depart.length, 1);
  assert.equal(calls.depart[0].lockOwner, 'pilot-ug');
  assert.equal(w.__PCC_MUTEX__.owner(), null, 'pilot-ug mutex released after depart');
  assert.equal(calls.snacks, 0);
  assert.equal(calls.addon, 0);
  assert.equal(calls.autoUp, 0);

  // C. Handback before snacks/addons/autoUp when fusion wants control:
  // Suppose ugUrgent was true on entry, but inside tick() underground ends up waiting (e.g. groupWait kicks in).
  // Pilot must NOT fall through into snacks, L3 addons, or autoUp while fusion wants control.
  P.pilot.state.batch = null;
  P.pilot.state.tickAt = 0;
  let analyzeCalls = 0;
  P.underground.analyze = () => {
    analyzeCalls++;
    // First call is isUndergroundUrgent() -> looks ready; second call inside tick() -> group wait
    groupWait = analyzeCalls >= 2 ? { wait: true, message: '等待凑齐分组' } : null;
    return analyzeState;
  };
  await P.pilot.tick();
  assert.equal(calls.snacks, 0, 'must stop before snacks when fusion wants control');
  assert.equal(calls.addon, 0, 'must stop before L3 addons when fusion wants control');
  assert.equal(calls.autoUp, 0, 'must stop before autoUp when fusion wants control');
  assert.equal(w.__PCC_MUTEX__.owner(), null);

  // D. When underground is NOT urgent and fusion.blocked() is true, tick returns immediately
  P.pilot.put('take', false);
  P.pilot.put('send', false);
  P.pilot.state.tickAt = 0;
  assert.equal(P.pilot.isUndergroundUrgent(), false);
  await P.pilot.tick();
  assert.equal(calls.snacks, 0);
  assert.equal(calls.addon, 0);
  assert.equal(calls.autoUp, 0);
});

test('pilot: isUndergroundUrgent returns false during planner.busy (without batch), #evt-pick.open/cutscene, or !live() while idle', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    adv: { unlocked: 50, badges: [], battle: null },
    mons: [
      { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
      { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false },
      { uid: 'm3', id: 7, level: 100, rank: 5, shiny: false }
    ],
    under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
  };

  const { w, getNow } = createQolSandbox({ save });
  const P = w.PCC;
  const kv = new Map();
  let evtPickOpen = false;
  let captureFxOpen = false;
  let currentScreen = 'adventure';
  let isTitled = false;

  w.document.querySelector = (sel) => {
    if (sel === '#app #tabs') return {};
    if (sel === '#evt-pick.open,.lk-fx,.rc-fx,.capture-fx,.evo-fx') {
      return (evtPickOpen || captureFxOpen) ? {} : null;
    }
    return null;
  };
  w.document.body = { classList: { contains: (cls) => cls === 'titled' && isTitled } };

  const analyzeState = {
    ready: true,
    unlocked: true,
    quota: { left: 10, sent: 0, perDay: 12, used: {}, starts: [1, 30, 60], resetAt: getNow() + 3600000 },
    runs: [],
    bays: [{ bay: 0, run: null, next: 'lush' }],
    takeOrder: [0]
  };

  P.now = () => getNow();
  P.parisDay = () => '2026-12-29';
  P.util = { esc: (x) => String(x), arr: (x) => (Array.isArray(x) ? x : []) };
  P.data = { solo: false, under: { themes: [{ key: 'lush', name: '繁茂溶洞' }] } };
  P.app = { verifiedBundle: 'app.test.js', dataState: 'ok', faults59: {}, save };
  P.page = { state: 'ok' };
  P.store = { ready: Promise.resolve(), get: (k, def) => (kv.has(k) ? kv.get(k) : def), set: (k, v) => kv.set(k, v) };
  P.ui = { el: null, onChange: noop, invalidate: noop, scheduleRender: noop, render: noop, toast: noop };
  P.dex = { isMega: () => false, baseOf: (id) => id };
  P.engine = { bundleName: () => 'app.test.js', ensure: async () => {}, sync: async () => {}, info: { bundle: 'app.test.js', seedsOk: true } };
  P.rotation = { ids: () => [] };
  P.floorReview = { match: () => null, count: () => 0, logView: () => '', actualTag: () => '' };
  P.returnScreen = { interrupted: () => false, begin: noop, clear: noop, idle: async () => {} };
  P.recovery = { suspended: () => false, save: noop, clear: noop, changed: noop, started: noop, recoverable: () => false };
  P.underground = { analyze: () => analyzeState, quota: () => analyzeState.quota };
  P.planner = {
    busy: false,
    result: null,
    cancel: noop,
    boardKey: () => 'bk-1',
    settingsKey: () => 'sk-1',
    loadout77: () => 'lo-1',
    startMatches: () => true,
    skipped: () => [],
    needsBoard: () => false,
    reserveIds: () => [],
    kept: () => false,
    groupDecision: () => null,
    freeList: (info) => info.bays.filter((b) => !b.run && b.next),
    holdKey80: () => 'hk-1',
    current: () => null,
    validPlan: () => true,
    prepare: async () => ({ ok: true, slots: [] })
  };
  P.snacks = { defaults: { snackOn: false, snackList: [] }, selection: () => [], enabled: () => false, step: async () => ({ acted: false }) };
  P.autoUp = { defaults: { up: false, upRestore: false, upList: [], upLeads: [], upRoute: 'best', upCh: 0 }, info: { out: null, pending: false }, invalidate: noop, step: async () => ({ acted: false }) };
  P.pilotSteps = { read: () => save, modal: () => null, getScreen: () => currentScreen, select: () => null, clearNotice: async () => false, actions: () => ({}) };

  run(w, 'allinone/src/pilot.js');
  await tick();

  P.pilot.put('send', true);
  Object.assign(P.pilot.state, { active: true, owner: '100-tr1', day: '2026-12-29', tickAt: 0, busy: false, task: '', batch: null, generation: 1 });

  // Baseline: ready to send -> urgent
  assert.equal(P.pilot.isUndergroundUrgent(), true);

  // 1. Background planning (planner.busy === true without state.batch) -> NOT urgent
  P.planner.busy = true;
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'must not starve shiny-steer/offline-reroll while planner.busy without batch');

  // With a ready batch, still urgent even if planner.busy flipped
  P.pilot.state.batch = { day: '2026-12-29', settingsKey: 'sk-1', sent: 0, next: 0, slots: [] };
  assert.equal(P.pilot.isUndergroundUrgent(), true);
  P.pilot.state.batch = null;
  P.planner.busy = false;
  assert.equal(P.pilot.isUndergroundUrgent(), true);

  // 2. Team picker (#evt-pick.open) or cutscene (.capture-fx) while !state.busy -> NOT urgent
  evtPickOpen = true;
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'must not starve auto-lineup while #evt-pick.open is active');
  evtPickOpen = false;
  captureFxOpen = true;
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'must not be urgent during capture cutscene while idle');
  captureFxOpen = false;
  assert.equal(P.pilot.isUndergroundUrgent(), true);

  // 3. Not live (titled screen or no screen) while !state.busy -> NOT urgent
  isTitled = true;
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'must not be urgent on title screen');
  isTitled = false;
  currentScreen = '';
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'must not be urgent when getScreen() is empty');
  currentScreen = 'adventure';
  assert.equal(P.pilot.isUndergroundUrgent(), true);

  // 4. While actively executing a send/take/planning step (state.busy === true), stays urgent
  evtPickOpen = true;
  P.pilot.state.busy = true;
  P.pilot.state.task = 'send';
  assert.equal(P.pilot.isUndergroundUrgent(), true);
});

test('qol-underground-dispatch: preempts shiny-steer via isDispatching() within 1600ms, lets stageOnly reach stagePlan, and rejects non-preemptable/timeout cleanly', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    mons: [
      { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
      { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false },
      { uid: 'm3', id: 7, level: 100, rank: 5, shiny: false }
    ],
    items: {},
    eventTeams: {},
    under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
  };

  const { w, advanceNow } = createQolSandbox({ save });
  const mutex = w.__PCC_MUTEX__;

  // Fast virtual timer so preemption polling completes immediately without real sleeps
  let timeoutSeq = 0;
  let onPollTick = null;
  w.setTimeout = (fn, ms = 0) => {
    const id = ++timeoutSeq;
    // Ignore the boot sync timer (1200ms) and toast timers; drive preemption poll timers (120ms)
    if (ms === 120) {
      setImmediate(() => {
        advanceNow(ms);
        if (onPollTick) onPollTick();
        fn();
      });
    }
    return id;
  };
  w.sessionStorage = {
    _m: new Map(),
    getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
    setItem(k, v) { this._m.set(k, String(v)); },
    removeItem(k) { this._m.delete(k); }
  };

  const plan = {
    ok: true,
    online: false,
    day: '2026-12-29',
    n0: 0,
    slots: [{
      bay: 0,
      from: 1,
      theme: 'lush',
      runN: 0,
      floors: 120,
      changes: [],
      team: save.mons.map((m) => ({ ...m }))
    }]
  };

  let stagePlanCalls = 0;
  let stagePlanSawDispatching = false;
  let departCalls = 0;
  let departOwner = null;

  w.PCC.save = { read: () => save };
  w.PCC.pilot = { state: { active: false, busy: false } };
  w.PCC.dex = { isMega: () => false, baseOf: (id) => id, name: (id) => `Mon#${id}` };
  w.PCC.planner = {
    getState: () => ({ out: plan, valid: true }),
    getConfig: () => ({}),
    stagePlan: async () => {
      stagePlanCalls++;
      stagePlanSawDispatching = Boolean(w.PCG_UG_DISPATCH.isDispatching());
      mutex.release('shiny-steer');
    }
  };
  w.PCC.pilotSteps = {
    modal: () => null,
    dismissOfflineRecap: async () => {},
    same: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    actions: () => ({
      underground: async () => {},
      editBay: async () => {},
      depart: async () => {
        departCalls++;
        departOwner = mutex.owner();
        save.under.n += 1;
        save.under.slots.push({ bay: 0 });
        return { res: null };
      }
    })
  };

  run(w, 'allinone/companion/qol/qol-underground-dispatch.js');
  const D = w.PCG_UG_DISPATCH;
  assert.ok(D && typeof D.handleDispatch === 'function');

  // 1. stageAndDepart preempts shiny-steer: signals isDispatching() -> shiny-steer releases -> acquires ug-dispatch
  assert.equal(mutex.acquire('shiny-steer', 20000), true);
  let pollsObserved = 0;
  let sawDispatchingDuringWait = false;
  let sawUgPriorityDuringWait = false;
  onPollTick = () => {
    pollsObserved++;
    if (D.isDispatching()) sawDispatchingDuringWait = true;
    if (w.PCG_QOL.isUndergroundPriorityActive()) sawUgPriorityDuringWait = true;
    if (pollsObserved === 2) {
      mutex.release('shiny-steer');
    }
  };

  const res = await D.handleDispatch({ mode: 'stageAndDepart' });
  onPollTick = null;

  assert.equal(res.ok, true, `expected preemption to succeed, got ${JSON.stringify(res)}`);
  assert.equal(res.started, true);
  assert.equal(sawDispatchingDuringWait, true, 'must signal isDispatching() while preempting shiny-steer');
  assert.equal(sawUgPriorityDuringWait, true, 'must activate PCG_QOL.isUndergroundPriorityActive() while preempting');
  assert.equal(mutex.owner(), 'ug-dispatch', 'must hold ug-dispatch mutex immediately after preemption succeeds');

  // Let queued executeSequentialDepart microtask finish and release lock
  await tick();
  await tick();
  assert.equal(departCalls, 1);
  assert.equal(departOwner, 'ug-dispatch');
  assert.equal(D.isDispatching(), false);
  assert.equal(mutex.owner(), null);

  // Reset bay state for stageOnly test
  save.under.slots = [];
  save.under.n = 0;

  // 2. stageOnly does NOT reject prematurely when shiny-steer holds mutex; reaches planner.stagePlan()
  assert.equal(mutex.acquire('shiny-steer', 20000), true);
  const stageRes = await D.handleDispatch({ mode: 'stageOnly' });
  assert.equal(stageRes.ok, true, `stageOnly must not reject prematurely on shiny-steer: ${JSON.stringify(stageRes)}`);
  await tick();
  await tick();
  assert.equal(stagePlanCalls, 1);
  assert.equal(stagePlanSawDispatching, true);
  assert.equal(D.isDispatching(), false);

  // 3. Non-preemptable holder (e.g. casino-auto) rejects immediately without waiting or leaking dispatching
  assert.equal(mutex.acquire('casino-auto', 20000), true);
  let nonPreemptPolls = 0;
  onPollTick = () => { nonPreemptPolls++; };
  const blockedRes = await D.handleDispatch({ mode: 'stageAndDepart' });
  onPollTick = null;
  assert.equal(blockedRes.ok, false);
  assert.match(blockedRes.error, /casino-auto/);
  assert.equal(nonPreemptPolls, 0, 'non-preemptable holder should reject immediately without polling');
  assert.equal(D.isDispatching(), false);
  mutex.release('casino-auto');

  // 4. Preemptable holder (offline-reroll) that never yields times out cleanly and restores isDispatching() === false
  assert.equal(mutex.acquire('offline-reroll', 20000), true);
  let timeoutPolls = 0;
  onPollTick = () => { timeoutPolls++; };
  const timeoutRes = await D.handleDispatch({ mode: 'stageAndDepart' });
  onPollTick = null;
  assert.equal(timeoutRes.ok, false);
  assert.match(timeoutRes.error, /offline-reroll/);
  assert.ok(timeoutPolls >= 10, `expected polling up to 1600ms, saw ${timeoutPolls} polls`);
  assert.equal(D.isDispatching(), false, 'dispatching flag must be restored to false on preemption timeout');
  mutex.release('offline-reroll');
});

test('addon-exec: yields in checkSafetyGuards, buildStandaloneCtx, and standaloneTick when underground priority or dispatch is active', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    adv: { chapter: 5, node: 1, zone: null, tower: null, league: false, event: null, pending: false, paused: false, battle: null },
    mons: [],
    items: {}
  };

  const { w, getNow } = createQolSandbox({ save });
  const kv = new Map();
  w.PCC.store = {
    ready: Promise.resolve(),
    get: (k, def) => (kv.has(k) ? kv.get(k) : def),
    set: (k, v) => kv.set(k, v)
  };
  w.PCC.save = { read: () => save };
  w.PCC.pilotSteps = {
    read: () => save,
    modal: () => null,
    actions: (check, note) => ({ check, note })
  };

  run(w, 'allinone/src/mega-dex-addon/addon-state.js');
  run(w, 'allinone/src/mega-dex-addon/addon-exec.js');

  const exec = w.PCC.mdAddon.exec;
  const stateApi = w.PCC.mdAddon.state;
  const ctx = { s: save, now: getNow(), c: { stopShiny: false } };
  const mdCfg = { stopBeforeShiny: 0, minFreeBoxSlots: 0 };

  // Baseline: safe when underground is idle
  assert.deepEqual(plain(exec.checkSafetyGuards(ctx, mdCfg)), { ok: true });

  // 1. Yields when PCG_QOL.isUndergroundPriorityActive() is true (via pilot.isUndergroundUrgent)
  w.PCC.pilot = { state: { active: false, busy: false }, isUndergroundUrgent: () => true };
  let guardRes = exec.checkSafetyGuards(ctx, mdCfg);
  assert.equal(guardRes.ok, false);
  assert.match(guardRes.why, /地下洞窟自动派遣优先执行/);
  w.PCC.pilot = { state: { active: false, busy: false }, isUndergroundUrgent: () => false };
  assert.deepEqual(plain(exec.checkSafetyGuards(ctx, mdCfg)), { ok: true });

  // 2. Yields when PCG_UG_DISPATCH.isDispatching() is true
  w.PCG_UG_DISPATCH = { isDispatching: () => true };
  guardRes = exec.checkSafetyGuards(ctx, mdCfg);
  assert.equal(guardRes.ok, false);
  assert.match(guardRes.why, /地下洞窟自动派遣优先执行/);

  // 3. standaloneTick (via runOnceNow) yields immediately while isDispatching() is true
  stateApi.putCfg(save, { mode: 'assist', pinnedOnly: false, autoSpot: true });
  const runRes = await exec.runOnceNow(save, { now: getNow() });
  assert.equal(runRes.ok, false);
  assert.equal(runRes.acted, false);

  // 4. Verify buildStandaloneCtx check() and standaloneTick both check isUndergroundPriorityActive & isDispatching
  const src = read('allinone/src/mega-dex-addon/addon-exec.js');
  assert.match(src, /function buildStandaloneCtx[\s\S]*?isUndergroundPriorityActive\?\.\(\)\s*\|\|\s*root\.PCG_UG_DISPATCH\?\.isDispatching\?\.\(\)/);
  assert.match(src, /async function standaloneTick[\s\S]*?isUndergroundPriorityActive\?\.\(\)\s*\|\|\s*root\.PCG_UG_DISPATCH\?\.isDispatching\?\.\(\)/);
});

// ============================================================================
// 3. Homepage Priority Ordering UI (sidepanel.js, addon-state.js)
// ============================================================================

test('sidepanel: DEFAULT_ACTION_ORDER and GLOBAL_ACTION_CATEGORIES place underground (#1 最高) and shiny_steer (#2 闪光领航)', () => {
  const sp = loadSidepanelExports();

  assert.equal(sp.DEFAULT_ACTION_ORDER.length, 12);
  assert.equal(sp.DEFAULT_ACTION_ORDER[0], 'underground');
  assert.equal(sp.DEFAULT_ACTION_ORDER[1], 'shiny_steer');

  assert.equal(sp.GLOBAL_ACTION_CATEGORIES[0].key, 'underground');
  assert.equal(sp.GLOBAL_ACTION_CATEGORIES[0].layer, '最高');

  const shinyMeta = sp.GLOBAL_ACTION_CATEGORIES.find((c) => c.key === 'shiny_steer');
  assert.ok(shinyMeta, 'shiny_steer must exist in GLOBAL_ACTION_CATEGORIES');
  assert.ok(shinyMeta.label.includes('闪光领航'), `expected shiny_steer label to contain 闪光领航, got ${shinyMeta.label}`);
});

test('sidepanel: normalizeActionOrder migrates legacy 11-item order and preserves custom shiny_steer index', () => {
  const sp = loadSidepanelExports();

  // Legacy 11-item saved order (without shiny_steer), with custom user ordering
  const legacyCustom = [
    'snacks',
    'mega_pickup',
    'underground',
    'mega_raid',
    'golden_spot',
    'timed_wild_mega',
    'wild_mega_base',
    'roamer_dex',
    'auto_up',
    'casino_auto',
    'daily_modes'
  ];
  const migrated = plain(sp.normalizeActionOrder(legacyCustom));
  assert.equal(migrated.length, 12);
  assert.deepEqual(migrated, [
    'snacks',
    'mega_pickup',
    'underground',
    'shiny_steer',
    'mega_raid',
    'golden_spot',
    'timed_wild_mega',
    'wild_mega_base',
    'roamer_dex',
    'auto_up',
    'casino_auto',
    'daily_modes'
  ]);

  // Legacy 11-item default order -> inserts shiny_steer right after underground (index 1)
  const legacyDefault = plain(sp.DEFAULT_ACTION_ORDER).filter((k) => k !== 'shiny_steer');
  assert.equal(legacyDefault.length, 11);
  assert.deepEqual(plain(sp.normalizeActionOrder(legacyDefault)), plain(sp.DEFAULT_ACTION_ORDER));

  // Custom order that ALREADY contains shiny_steer preserves user's chosen index
  const customWithShiny = [
    'underground',
    'snacks',
    'mega_pickup',
    'mega_raid',
    'golden_spot',
    'shiny_steer',
    'timed_wild_mega',
    'wild_mega_base',
    'roamer_dex',
    'auto_up',
    'casino_auto',
    'daily_modes'
  ];
  const preserved = plain(sp.normalizeActionOrder(customWithShiny));
  assert.deepEqual(preserved, customWithShiny);
  assert.equal(preserved.indexOf('shiny_steer'), 5);
});

test('sidepanel: getGlobalActionStatusChip("shiny_steer", ...) handles disabled, active shinyAuto, custom huntMode, selected huntIds, and idle', () => {
  const sp = loadSidepanelExports();
  const baseSave = { trainer: { id: 'tr1', since: 100 } };

  // 1. Disabled takes precedence over active shinyAuto
  const disabledChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: ['shiny_steer'] },
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25, 133], huntMode: 'pilot' }
  }, []);
  assert.equal(disabledChip.text, '已停用');

  // 2. Active shinyAuto with selected huntIds -> 领航中
  const activeChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: [] },
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25, 133], huntMode: 'pilot' }
  }, []);
  assert.equal(activeChip.cls, 'chip-purple');
  assert.match(activeChip.text, /领航中/);
  assert.match(activeChip.text, /2/);

  // 3. Custom huntMode (when shinyAuto is off)
  for (const [mode, expectedLabel] of [
    ['queue', '队列追捕'],
    ['elite', '精英追捕'],
    ['chapter', '章节追捕'],
    ['items', '道具追捕'],
    ['steps', '步数重开']
  ]) {
    const modeChip = sp.getGlobalActionStatusChip('shiny_steer', {
      save: baseSave,
      userPrefs: { disabledActions: [] },
      qolPrefs: { huntOwner: 'tr1/100', shinyAuto: false, huntIds: [25], huntMode: mode }
    }, []);
    assert.equal(modeChip.cls, 'chip-cobalt', `huntMode=${mode} should use chip-cobalt`);
    assert.equal(modeChip.text, expectedLabel);
  }

  // 4. Selected huntIds (pilot mode, shinyAuto off) -> 已选 N 目标
  const selectedChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: [] },
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: false, huntIds: [6, 150, 384], huntMode: 'pilot' }
  }, []);
  assert.equal(selectedChip.cls, 'chip-gold');
  assert.equal(selectedChip.text, '已选 3 目标');

  // 5. Idle (no shinyAuto, pilot mode, empty huntIds) -> 待机
  const idleChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: [] },
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: false, huntIds: [], huntMode: 'pilot' }
  }, []);
  assert.equal(idleChip.text, '待机');

  // 6. Owner mismatch falls back to idle
  const mismatchChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: [] },
    qolPrefs: { huntOwner: 'other/999', shinyAuto: true, huntIds: [25], huntMode: 'queue' }
  }, []);
  assert.equal(mismatchChip.text, '待机');
});

test('sidepanel: renderPrioritySection1Html renders shiny_steer row, goto-shiny-steer button, and is-top-priority on underground', () => {
  const sp = loadSidepanelExports();
  const state = {
    save: { trainer: { id: 'tr1', since: 100 }, under: { slots: [] } },
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25], huntMode: 'pilot' },
    actionOrderExpanded: true,
    plan: { dex: { missing: { roamer: [], wildNow: [], needXpEvo: [] } } },
    ugPlan: null
  };

  const html = sp.renderPrioritySection1Html(state, {}, []);

  assert.match(html, /class="pc-order-row is-enabled is-top-priority" data-action-order-row="underground"/);
  assert.match(html, /<span class="pc-layer-tag is-top-priority">最高<\/span>/);
  assert.match(html, /data-action-order-row="shiny_steer"/);
  assert.match(html, /data-action="goto-shiny-steer"/);
  assert.match(html, /闪光领航/);
  assert.match(html, /12\/12/);

  // Verify underground appears before shiny_steer in default order
  const ugPos = html.indexOf('data-action-order-row="underground"');
  const shinyPos = html.indexOf('data-action-order-row="shiny_steer"');
  assert.ok(ugPos > 0 && shinyPos > ugPos, 'underground row must render before shiny_steer row');

  // When shiny_steer is disabled, chip reflects 11/12 and row has is-disabled + 已停用
  const disabledHtml = sp.renderPrioritySection1Html(state, { disabledActions: ['shiny_steer'] }, []);
  assert.match(disabledHtml, /11\/12/);
  assert.match(disabledHtml, /class="pc-order-row is-disabled" data-action-order-row="shiny_steer"/);
  assert.match(disabledHtml, /已停用/);
});

test('addon-state: sanitizeDisabledActions preserves both shiny_steer and underground', () => {
  const stateApi = loadAddonStateExports();

  assert.deepEqual(
    plain(stateApi.sanitizeDisabledActions(['shiny_steer', 'underground'])),
    ['shiny_steer', 'underground']
  );

  // Deduplication, trimming, and sidepanel-to-action mapping coexist cleanly
  assert.deepEqual(
    plain(stateApi.sanitizeDisabledActions([' shiny_steer ', 'underground', 'shiny_steer', '', null, 'mega_raid'])),
    ['shiny_steer', 'underground', 'autoMegaRaid']
  );
});
