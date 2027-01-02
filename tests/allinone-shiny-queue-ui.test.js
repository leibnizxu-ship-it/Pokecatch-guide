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
    append(child) { this.children.push(child); },
    prepend(child) { this.children.unshift(child); },
    replaceChildren() { this.children = []; },
    querySelector(selector) { return this.children.find(e => e.tag === selector); }
  };
}

async function shinyView(ids, prefs = {}) {
  const root = element('div'), panel = element('div');
  const info = {account: 'player', ids, prefs};
  const patches = [];
  const dex = [{key: 'kanto', got: [104]}, {key: 'johto', got: [201]}];
  const ctx = {
    PCC_DATA: {species: {104: ['卡拉卡拉'], 201: ['未知图腾']}, regions: []},
    document: {
      createElement: element, addEventListener() {},
      querySelector: s => s === '#panel-dex' ? panel : null
    },
    MutationObserver: class { observe() {} },
    setTimeout, clearTimeout,
    chrome: {
      runtime: {getManifest: () => ({})},
      tabs: {
        query: async () => [{id: 1}],
        async sendMessage(tab, {op, args}) {
          if (op === 'config') patches.push(structuredClone(args));
          return {ok: true, data: op === 'dex' ? dex : info};
        }
      }
    }
  };
  ctx.window = ctx;
  const ui = load('views/view-shiny-center.js', ctx).FusionUI;
  await ui.dex(root, () => {});
  const card = root.children[0];
  const actions = card.children.find(e => e.className === 'fbar-actions');
  const toggle = actions.querySelector('label').querySelector('input');
  const clean = actions.children.find(e => e.textContent === '清理已闪');
  const rows = card.children.find(e => e.tag === 'div' && !e.className).children[0]?.children;
  return {info, patches, toggle, clean, rows};
}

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
