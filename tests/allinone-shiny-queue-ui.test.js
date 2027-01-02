const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load(file, ctx) {
  const source = fs.readFileSync(path.join(__dirname, '../allinone/companion', file), 'utf8');
  vm.runInNewContext(source, ctx, {filename: file});
  return ctx;
}

test('QoL, background and panel default autoPruneShiny on unless explicitly false', async () => {
  const page = () => ({document: {readyState: 'loading', addEventListener() {}}, addEventListener() {}});
  const core = load('qol/qol-core.js', page()).PCG_QOL;
  const panel = load('sidepanel.js', page()).PcgSidePanel;
  const bg = load('bg-companion.js', {
    chrome: {runtime: {id: 'test', onMessage: {addListener() {}}}, storage: {local: {}}}
  }).PcgCompanionBackground;
  for (const normalize of [core.normalizePrefs, panel.normalizeQolPrefs, bg.normalizeQolPrefs]) {
    assert.equal(normalize({huntIds: [104]}).autoPruneShiny, true);
    for (const value of [undefined, null, 0, '', true, false]) {
      assert.equal(normalize({autoPruneShiny: value}).autoPruneShiny, value !== false);
    }
  }
  await core.setPrefs({autoPruneShiny: false});
  assert.equal((await core.setPrefs({shinyAuto: true})).autoPruneShiny, false);
  assert.equal(bg.normalizeQolPrefs({globalPause: true}, core.getPrefs()).autoPruneShiny, false);
});

function element(tag) {
  return {
    tag, children: [], style: {}, addEventListener() {}, setAttribute() {},
    get isConnected() { return !!(this.isRoot || this.parent?.isConnected); },
    append(child) { child.parent = this; this.children.push(child); },
    prepend(child) { child.parent = this; this.children.unshift(child); },
    remove() {
      if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
      this.parent = null;
    },
    replaceChildren() { for (const child of this.children) child.parent = null; this.children = []; },
    querySelector(selector) { return this.children.find(e => e.tag === selector); }
  };
}

function shinyPanel(ids, prefs = {}) {
  const panel = element('div');
  panel.isRoot = true;
  const info = {account: 'player', ids, prefs: {huntOwner: 'player', huntIds: ids, ...prefs}, leader: true};
  const listeners = new Set();
  let visibilityChanged;
  const patches = [], calls = [], hooks = {}, statusTimers = new Set();
  const dex = [{key: 'kanto', ids: [25, 104], got: [104], plan: [{id: 25, way: 'wild'}]}, {key: 'johto', got: [201]}];
  const ctx = {
    PCC_DATA: {species: {104: ['卡拉卡拉'], 201: ['未知图腾']}, regions: []},
    document: {
      createElement: element, addEventListener() {},
      querySelector: s => s === '#panel-dex' ? panel : null
    },
    MutationObserver: class { constructor(fn) { visibilityChanged = fn; } observe() {} },
    setTimeout(fn, ms) {
      if (ms !== 1800) return setTimeout(fn, ms);
      statusTimers.add(fn);
      return fn;
    },
    clearTimeout(timer) { if (!statusTimers.delete(timer)) clearTimeout(timer); },
    chrome: {
      storage: {
        local: {get: async () => ({'pcgComp.qolPrefs': info.prefs})},
        onChanged: {
          addListener: fn => listeners.add(fn),
          removeListener: fn => listeners.delete(fn)
        }
      },
      runtime: {getManifest: () => ({})},
      tabs: {
        query: async () => [{id: 1}],
        async sendMessage(tab, {op, args, queueBase}) {
          calls.push(op);
          if (op === 'config') {
            await hooks.beforeConfig?.();
            if (queueBase && (queueBase.account !== info.account || queueBase.owner !== info.prefs.huntOwner ||
                queueBase.ids.join() !== info.ids.join())) return {ok: true, data: {queueConflict: true}};
            const patch = structuredClone(args);
            patches.push(patch);
            info.prefs = {...info.prefs, ...patch};
            if (patch.huntIds) info.ids = patch.huntIds;
            await hooks.afterConfig?.();
          }
          const data = structuredClone(op === 'dex' ? dex : info);
          if (op === 'info') hooks.afterInfo?.();
          return {ok: true, data};
        }
      }
    }
  };
  ctx.window = ctx;
  const ui = load('views/view-shiny-center.js', ctx).FusionUI;
  const nav = panel.children[0].children[0].children;
  const emit = (patch, area = 'local') => {
    const oldValue = info.prefs;
    const newValue = patch ? {...oldValue, ...patch} : undefined;
    if (area === 'local') {
      info.prefs = newValue || {};
      info.ids = info.prefs.huntOwner === info.account ? info.prefs.huntIds : [];
    }
    for (const listener of listeners) listener({'pcgComp.qolPrefs': {oldValue, newValue}}, area);
  };
  return {ui, panel, nav, listeners, emit, info, patches, calls, hooks, statusTimers, dex,
    hide(hidden) { panel.hidden = hidden; visibilityChanged(); }
  };
}

async function shinyView(ids, prefs = {}) {
  const root = element('div');
  root.isRoot = true;
  const {ui, info, patches} = shinyPanel(ids, prefs);
  await ui.dex(root, () => {});
  const card = root.children[0];
  const actions = card.children.find(e => e.className === 'fbar-actions');
  const toggle = actions.querySelector('label').querySelector('input');
  const clean = actions.children.find(e => e.textContent === '清理已闪');
  const rows = card.children.find(e => e.tag === 'div' && !e.className).children[0]?.children;
  return {info, patches, toggle, clean, rows};
}

const flush = () => new Promise(setImmediate);
const nodes = e => [e, ...e.children.flatMap(nodes)];

test('live dex repaints queue, regional ranks and controls when local hunt preferences change', async () => {
  const {panel, nav, emit, patches, hooks} = shinyPanel([104, 25], {shinyAuto: true, huntMode: 'queue'});
  await nav[1].onclick();
  await flush();
  const find = cls => nodes(panel).find(e => e.className === cls);
  const text = label => nodes(panel).find(e => e.textContent === label);
  const rank = () => find('fdex-tag rank')?.textContent;
  const queue = find('fqueue-list');
  const toggle = find('fqueue-prune').querySelector('input');
  const clean = text('清理已闪'), clear = text('清空队列');
  assert.equal(queue.children.length, 2);
  assert.equal(rank(), '#2');
  emit({huntIds: []}, 'session');
  emit({foo: 'unrelated'});
  assert.equal(find('fqueue-list'), queue);
  emit({huntIds: [25]});
  assert.equal(find('fqueue-list').children.length, 1);
  assert.equal(rank(), '#1');
  assert.ok(text('异色追踪队列 · 领航中 · 1 目标'));
  assert.equal(clean.hidden, true);
  emit({autoPruneShiny: false});
  assert.equal(toggle.checked, false);
  emit({shinyAuto: false});
  assert.ok(text('开启自动领航'));
  emit({huntIds: [], huntMode: 'pilot'});
  assert.equal(clear.hidden, true);
  assert.equal(rank(), undefined);
  assert.equal(find('fqueue-list'), undefined);
  emit({huntOwner: 'other player', huntIds: [201]});
  assert.equal(find('fqueue-list'), undefined);
  emit({huntOwner: 'player', huntIds: [25]});
  assert.equal(clear.hidden, false);
  assert.deepEqual(patches, []);
  hooks.afterConfig = () => emit({huntIds: [201]});
  await find('fdex-grid').children[0].onclick();
  assert.deepEqual(patches.pop(), {huntIds: [], shinyAuto: false, huntMode: 'pilot'});
  assert.equal(find('fqueue-name').textContent, '未知图腾', 'late RPC response must not overwrite the newer queue');
});

test('rapid sort, grid removal and cleanup serialize on fresh IDs after a silent auto-prune', async () => {
  const {panel, nav, info, patches, calls, hooks} = shinyPanel([104, 25, 42, 201]);
  await nav[1].onclick();
  await flush();
  const rows = nodes(panel).filter(e => e.className === 'fqueue-item');
  const click = (root, label) => nodes(root).find(e => e.textContent === label).onclick();
  const tile = nodes(panel).find(e => e.className === 'fdex-grid').children[0];
  info.ids = [25, 42, 201]; // The game pruned #104 before the panel received onChanged.
  calls.length = 0;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  hooks.beforeConfig = () => gate;
  const pending = [click(rows[3], '↑'), click(rows[1], '↓'), tile.onclick(), click(panel, '清理已闪')];
  await flush();
  assert.deepEqual(calls, ['info', 'config'], 'nothing may read past the blocked first write');
  release();
  await Promise.all(pending);
  assert.deepEqual(patches.map(p => p.huntIds), [[25, 201, 42], [201, 25, 42], [201, 42], [42]]);
  assert.deepEqual(info.prefs.huntIds, [42]);
  assert.deepEqual(nodes(panel).filter(e => e.className === 'fqueue-name').map(e => e.textContent), ['#42']);
});

test('queue conflict between info and config retries the same move and a stale removal never adds a target', async () => {
  const {panel, nav, info, patches, calls, hooks} = shinyPanel([104, 25, 42]);
  await nav[1].onclick();
  await flush();
  const find = text => nodes(panel).find(e => e.textContent === text);
  await find('全部图鉴').onclick();
  const staleTile = nodes(panel).find(e => e.className === 'fdex-grid').children[1];
  const ops = nodes(panel).filter(e => e.className === 'fqueue-ops');
  calls.length = 0;
  hooks.beforeConfig = () => { info.ids = [25, 42]; };
  await ops[2].children.find(e => e.textContent === '顶').onclick();
  assert.deepEqual(calls, ['info', 'config', 'info', 'config']);
  assert.deepEqual(patches, [{huntIds: [42, 25]}]);
  delete hooks.beforeConfig;
  await staleTile.onclick();
  await ops[0].children.find(e => e.textContent === '×').onclick();
  assert.equal(patches.length, 1, 'removing an already pruned target is a no-op');
  assert.deepEqual(info.prefs.huntIds, [42, 25]);
  assert.equal(find('#104').parent.title.includes('点击加入追踪队列'), true);
});

test('queue writes reject a changed account without poisoning subsequent grid additions', async () => {
  const {panel, nav, info, patches} = shinyPanel([104, 42]);
  await nav[1].onclick();
  await flush();
  const tile = nodes(panel).find(e => e.className === 'fdex-grid').children[0];
  info.account = 'another';
  await tile.onclick();
  assert.deepEqual(patches, []);
  assert.ok(nodes(panel).some(e => e.textContent === '存档已切换，请刷新'));
  info.account = 'player';
  info.ids = [42];
  await tile.onclick();
  assert.deepEqual(patches, [{huntIds: [42, 25]}]);
  assert.equal(nodes(panel).find(e => e.className === 'fdex-tag rank').textContent, '#2');
});

test('a no-op based on a delayed info reply cannot replace a newer queue notification', async () => {
  const {panel, nav, info, patches, hooks, emit} = shinyPanel([25, 104]);
  await nav[1].onclick();
  await flush();
  info.ids = [104];
  hooks.afterInfo = () => emit({huntIds: [201]});
  await nodes(panel).find(e => e.className === 'fdex-grid').children[0].onclick();
  assert.deepEqual(patches, []);
  assert.equal(nodes(panel).find(e => e.className === 'fqueue-name').textContent, '未知图腾');
});

test('batch recommendations skip newly caught shinies even when the displayed plan is stale', async () => {
  const {panel, nav, emit, patches, dex} = shinyPanel([104, 42]);
  dex[0].got = [];
  dex[0].plan.unshift({id: 104, way: 'wild'});
  await nav[1].onclick();
  await flush();
  dex[0].got = [104];
  emit({huntIds: [42]});
  const click = label => nodes(panel).find(e => e.textContent === label).onclick();
  await click('＋ 本区推荐顺序 (2)');
  await click('写入并切到追捕队列模式');
  assert.deepEqual(patches, [{huntIds: [42, 25]}, {huntIds: [25], huntMode: 'queue'}]);
});

test('pause and replay steps update immediately, steering refresh survives unrelated preferences', async () => {
  const {panel, nav, info, emit, statusTimers} = shinyPanel([25], {huntMode: 'steps', replaySteps: 3});
  await nav[1].onclick();
  await flush();
  const title = nodes(panel).find(e => e.tag === 'strong');
  const input = nodes(panel).find(e => e.title === '联盟步数');
  assert.equal(statusTimers.size, 0);
  emit({shinyAuto: true});
  assert.equal(title.textContent, '异色追踪队列 · 领航中 · 1 目标');
  assert.equal(statusTimers.size, 1);
  emit({globalPause: true});
  assert.equal(title.textContent, '异色追踪队列 · 已暂停');
  assert.equal(statusTimers.size, 0);
  emit({globalPause: false});
  assert.equal(title.textContent, '异色追踪队列 · 领航中 · 1 目标');
  const [timer] = statusTimers;
  emit({replaySteps: 14});
  assert.equal(Number(input.value), 14);
  emit({autoPruneShiny: false});
  emit({foo: 'unrelated'});
  assert.ok(statusTimers.has(timer));
  info.note = '领航中 · #83';
  timer();
  await flush();
  assert.equal(title.textContent, '异色追踪队列 · 领航中 · #83');
  emit({shinyAuto: false});
  assert.equal(statusTimers.size, 0);
});

test('dex storage listener is released on refresh, tab switch, hide and late render completion', async () => {
  const {panel, nav, listeners, hide} = shinyPanel([104, 25]);
  const base = listeners.size; // Global pause listener is independent of the mounted dex view.
  await nav[1].onclick();
  await flush();
  assert.equal(listeners.size, base + 1);
  const old = [...listeners].at(-1);
  await nodes(panel).find(e => e.className === 'frefresh').onclick();
  await flush();
  assert.equal(listeners.size, base + 1);
  assert.ok(!listeners.has(old));
  hide(true);
  assert.equal(listeners.size, base);
  hide(false);
  await flush();
  assert.equal(listeners.size, base + 1);
  await nav[0].onclick();
  assert.equal(listeners.size, base);
  const pending = nav[1].onclick();
  await nav[0].onclick();
  await pending;
  await flush();
  assert.equal(listeners.size, base);
});

test('queue marks shinies across regions, toggles pruning, and cleans the latest queue in order', async () => {
  const {rows, toggle, clean, patches, info} = await shinyView([104, 25, 201]);
  assert.deepEqual(rows.map(r => r.children.some(e => e.textContent === '已闪')), [true, false, true]);
  assert.equal(toggle.checked, true);
  toggle.checked = false;
  await toggle.onchange();
  assert.deepEqual(patches.pop(), {autoPruneShiny: false});
  assert.equal(clean.hidden, false);
  info.ids = [104, 42, 201, 25];
  await clean.onclick();
  assert.deepEqual(patches.pop(), {huntIds: [42, 25]});
});

test('manual cleanup remains available with pruning off, resets an empty queue and hides when unneeded', async () => {
  const {toggle, clean, patches} = await shinyView([104, 201], {autoPruneShiny: false});
  assert.equal(toggle.checked, false);
  assert.equal(clean.hidden, false);
  await clean.onclick();
  assert.deepEqual(patches.pop(), {huntIds: [], shinyAuto: false, huntMode: 'pilot'});
  const mixed = await shinyView([25, 201]);
  const ops = mixed.rows[1].children.find(e => e.className === 'fqueue-ops');
  await ops.children.find(e => e.textContent === '×').onclick();
  assert.equal(mixed.clean.hidden, true);
});
