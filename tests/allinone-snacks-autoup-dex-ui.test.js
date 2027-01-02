const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8').replace(/\r\n/g, '\n');
const run = (ctx, rel) => vm.runInContext(read(rel), ctx, { filename: rel });
const noop = () => {};
const realDataCtx = vm.createContext({ window: {} });
realDataCtx.window = realDataCtx.self = realDataCtx;
run(realDataCtx, 'allinone/src/data.js');
const REAL_PCC_DATA = realDataCtx.PCC_DATA;

const mockPccBase = (nowMs = Date.parse('2027-01-01T06:00:00Z')) => ({
  titles: {},
  views: {},
  data: REAL_PCC_DATA,
  now: () => nowMs,
  world: () => ({ regionUnlocked: () => true }),
  util: {
    esc: (s) => String(s ?? ''),
    arr: (x) => (Array.isArray(x) ? x : []),
    clamp: (n, a, b) => Math.min(b, Math.max(a, +n || 0)),
    uniq: (a) => [...new Set(a)]
  },
  dex: {
    item: (k) => k,
    itemName: (k) => REAL_PCC_DATA.items?.[k] || k
  },
  html: { raw: (s) => s, h: () => '' },
  ui: {
    h: () => ({}),
    text: () => ({}),
    pill: () => ({}),
    field: () => ({}),
    toggle: () => ({}),
    select: () => ({}),
    on: noop,
    onChange: noop,
    onClick: noop,
    render: noop,
    scheduleRender: noop,
    invalidate: noop,
    toast: noop,
    clear: noop
  }
});

function loadSnackSandbox(opts = {}) {
  const nowMs = opts.now ?? Date.parse('2027-01-01T06:00:00Z');
  const ctx = vm.createContext({
    console,
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    JSON,
    setTimeout: () => 0,
    clearTimeout: noop,
    PCC: mockPccBase(nowMs),
    PCG_QOL: opts.qol || { prefs: { enhancedBerry: Boolean(opts.enhancedBerry) } }
  });
  ctx.window = ctx.self = ctx;
  run(ctx, 'allinone/src/snack.js');
  return { w: ctx, snacks: ctx.PCC.snacks, nowMs };
}

function loadSidepanelExports() {
  const ctx = vm.createContext({
    console,
    URL,
    URLSearchParams,
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    JSON,
    setTimeout: () => 0,
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop
  });
  ctx.window = ctx.self = ctx;
  ctx.MegaDexOverlay = {
    speciesName: (id) => ({ 1: '妙蛙种子', 2: '妙蛙草', 4: '小火龙', 5: '火恐龙', 25: '皮卡丘', 150: '超梦', 442: '花岩怪', 474: '多边兽乙型', 479: '洛托姆', 490: '玛纳霏', 610: '牙牙', 636: '燃烧虫', 718: '基格尔德' }[id] || `#${id}`),
    META: { version: '0.6.422', bundle: 'app.6dc1e3bcd9.js' }
  };
  run(ctx, 'allinone/companion/sidepanel.js');
  return ctx.PcgSidePanel;
}

test('snack.js normalizeList preserves multi-rare berries only in enhancedBerry mode and snapshot reports all 11 buff berries', () => {
  const normal = loadSnackSandbox({ enhancedBerry: false });
  assert.deepEqual(
    [...normal.snacks.normalizeList({ snackList: ['cheri-berry', 'bluk-berry', 'nanab-berry', 'pinap-berry', 'starf-berry', 'unknown-item'] })],
    ['nanab-berry', 'pinap-berry', 'starf-berry']
  );

  const enhanced = loadSnackSandbox({ enhancedBerry: true });
  assert.deepEqual(
    [...enhanced.snacks.normalizeList({ snackList: ['cheri-berry', 'bluk-berry', 'nanab-berry', 'razz-berry', 'golden-razz-berry', 'pinap-berry', 'pinap-berry'] })],
    ['cheri-berry', 'bluk-berry', 'nanab-berry', 'golden-razz-berry', 'pinap-berry']
  );

  const now = enhanced.nowMs;
  const save = {
    items: { 'pinap-berry': 12, 'starf-berry': 2, 'cheri-berry': 5, 'bluk-berry': 4 },
    buffs: { xp: { key: 'pinap-berry', until: now + 7.5 * 3600000 } },
    adv: { chapter: 0 }
  };
  const cfg = {
    snackOn: true,
    snackList: ['cheri-berry', 'bluk-berry', 'pinap-berry', 'starf-berry'],
    snackHold: { 'starf-berry': 2 },
    snackFirst: true,
    snackAhead: 0,
    snackMax: 0
  };
  const st = { sessionSnacks: 1, snackFault: { 'cheri-berry': true } };
  const snap = enhanced.snacks.snapshot(save, cfg, st, now);
  assert.equal(snap.length, 11);

  const byKey = new Map(snap.map((b) => [b.key, b]));
  assert.equal(byKey.get('pinap-berry').selected, true);
  assert.equal(byKey.get('pinap-berry').live, true);
  assert.equal(byKey.get('pinap-berry').stock, 12);
  assert.equal(byKey.get('pinap-berry').ready, false);

  assert.equal(byKey.get('starf-berry').selected, true);
  assert.equal(byKey.get('starf-berry').stock, 2);
  assert.equal(byKey.get('starf-berry').hold, 2);
  assert.equal(byKey.get('starf-berry').ready, false);

  assert.equal(byKey.get('cheri-berry').selected, true);
  assert.equal(byKey.get('cheri-berry').fault, true);
  assert.equal(byKey.get('bluk-berry').selected, true);
  assert.equal(byKey.get('bluk-berry').ready, true);
});

test('pilot.js load() preserves enhancedBerry multi-rare list and tick() respects isActionDisabledByOrder("snacks")', async () => {
  const memStore = new Map();
  let disabledSnacks = true;
  let snackStepCalls = 0;
  const nowMs = Date.parse('2027-01-01T06:00:00Z');
  const save = {
    trainer: { since: 1, id: 9 },
    items: { 'cheri-berry': 5, 'bluk-berry': 5, 'pinap-berry': 5 },
    buffs: {},
    adv: { chapter: 0 },
    under: { slots: [], n: 0 }
  };

  const ctx = vm.createContext({
    console,
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    JSON,
    Promise,
    setTimeout: () => 0,
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop,
    document: { hidden: false, body: { classList: { contains: () => false } }, querySelector: (sel) => (sel === '#app #tabs' ? {} : null), querySelectorAll: () => [] },
    addEventListener: noop,
    removeEventListener: noop,
    PCC: Object.assign(mockPccBase(nowMs), {
      parisDay: () => '2027-01-01',
      app: { verifiedBundle: 'app.test.js', dataState: 'ok', faults59: {}, save },
      page: { state: 'ok' },
      save: { read: () => save },
      store: {
        ready: Promise.resolve(),
        get: (k, def) => (memStore.has(k) ? memStore.get(k) : def),
        set: (k, v) => { memStore.set(k, v); }
      },
      engine: {
        bundleName: () => 'app.test.js',
        ensure: async () => {},
        sync: async () => {},
        info: { bundle: 'app.test.js', seedsOk: true }
      },
      returnScreen: { interrupted: () => false, begin: noop, mark: noop, clear: noop, idle: async () => {} },
      recovery: { suspended: () => false, save: noop, clear: noop, changed: noop, started: noop, recoverable: () => false },
      underground: { analyze: () => ({ ok: true, bays: [], quota: { left: 0 } }), quota: () => ({ left: 0 }) },
      planner: { cancel: noop, busy: false, result: null, validPlan: () => false, freeList: () => [], skipped: () => [], reserveIds: () => [], kept: () => false, needsBoard: () => false, current: () => null }
    }),
    PCG_QOL: {
      prefs: { enhancedBerry: true },
      isActionDisabledByOrder: (key) => key === 'snacks' && disabledSnacks,
      pollCore: noop
    }
  });
  ctx.window = ctx.self = ctx;

  // Load real snack.js first so normalizeList is real
  run(ctx, 'allinone/src/snack.js');

  const realStep = ctx.PCC.snacks.step;
  ctx.PCC.snacks.step = async () => {
    snackStepCalls++;
    return { acted: false, why: 'mocked snack step' };
  };
  ctx.PCC.pilotSteps = {
    read: () => save,
    modal: () => null,
    getScreen: () => 'adventure',
    select: () => null,
    clearNotice: async () => false,
    actions: () => ({})
  };
  ctx.PCC.autoUp = {
    defaults: { up: false, upGoal: 100, upRoute: 'smart', upCh: -1, upList: [], upLeads: [], upRestore: false },
    info: { out: null, pending: false },
    invalidate: noop,
    plan: () => ({ ok: false, reason: 'idle' }),
    step: async () => ({ acted: false }),
    restore: async () => ({ acted: false }),
    peek: () => null,
    cancel: noop,
    backup: () => null,
    backupInfo: () => null,
    cleanDone: () => 0
  };
  ctx.PCC.underPlan = {
    fresh: () => false,
    staging: false,
    load: () => ({}),
    note: () => ''
  };
  ctx.PCC.addons = { pilotSlots: [] };

  run(ctx, 'allinone/src/pilot.js');
  await new Promise((r) => setImmediate(r));

  const P = ctx.PCC;
  P.pilot.put('snackOn', true);
  P.pilot.put('snackList', ['cheri-berry', 'bluk-berry', 'pinap-berry']);
  const loaded = P.pilot.load(save);
  assert.deepEqual([...loaded.snackList], ['cheri-berry', 'bluk-berry', 'pinap-berry']);

  // Activate pilot with snacks disabled by priority order -> snack.step MUST NOT run
  Object.assign(P.pilot.state, {
    active: true,
    owner: '1-9',
    day: '2027-01-01',
    tickAt: 0,
    busy: false,
    generation: 1
  });
  await P.pilot.tick();
  assert.equal(snackStepCalls, 0);

  // Re-enable snacks in priority order and call tick() -> snack.step MUST run
  disabledSnacks = false;
  P.pilot.state.tickAt = 0;
  await P.pilot.tick();
  assert.equal(snackStepCalls, 1);

  P.pilot.halt();
  assert.equal(typeof realStep, 'function');
});

test('bg-companion.js whitelists pilot config & Auto-up preview RPC methods', () => {
  const src = read('allinone/companion/bg-companion.js');
  for (const m of ['getPilotConfig', 'putPilotConfig', 'previewAutoUp', 'cancelAutoUpPreview']) {
    assert.match(src, new RegExp(`"${m}"`), `bg-companion.js should whitelist ${m}`);
  }
  assert.match(src, /LONG_ADDON_RPC_METHODS[\s\S]*"putPilotConfig"/);
  assert.match(src, /LONG_ADDON_RPC_METHODS[\s\S]*"previewAutoUp"/);
});

test('content-sync.js handles getPilotConfig / putPilotConfig with validation, mutual exclusion, and autoStart', () => {
  let active = false;
  let startedCount = 0;
  let cfg = {
    snackOn: false,
    snackList: [],
    snackHold: {},
    snackFirst: true,
    snackAhead: 0,
    snackMax: 0,
    up: false,
    upGoal: 100,
    upRoute: 'smart',
    upCh: -1,
    upList: [],
    upLeads: [],
    upBuddy: false,
    upWait73: false,
    upBag: false,
    upRare: false,
    upLimit: 10,
    upKeep: 1,
    upRareFrom: 95,
    upRareKeep: 3,
    upBack: true,
    upBuddyBack: true,
    upMapBack: false,
    upRestore: false
  };
  const st = { snacks: 0, candies: 0, sent: 0, take: 0, snackFault: { 'pinap-berry': 'fault' } };
  const sampleSave = {
    trainer: { since: 100, id: 7 },
    team: ['u1', 'u2'],
    mons: [
      { uid: 'u1', id: 150, level: 100, rank: 5, shiny: true },
      { uid: 'u2', id: 4, level: 14, rank: 0, shiny: false },
      { uid: 'u3', id: 25, level: 32, rank: 2, shiny: false }
    ],
    items: { 'pinap-berry': 9, 'starf-berry': 3 },
    buffs: {},
    adv: { chapter: 0, unlocked: 3 }
  };

  let onMessageHandler = null;
  const ctx = vm.createContext({
    console,
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    JSON,
    Promise,
    URL,
    localStorage: {
      getItem: (k) => (k === 'gachamon-save-v1' ? JSON.stringify(sampleSave) : null),
      setItem: noop,
      removeItem: noop
    },
    location: new URL('https://pokecatch-online.app/#'),
    document: { hidden: false, readyState: 'complete', addEventListener: noop, querySelector: () => null },
    addEventListener: noop,
    removeEventListener: noop,
    setTimeout: () => 0,
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop,
    chrome: {
      runtime: {
        id: 'test-ext',
        sendMessage: noop,
        onMessage: { addListener: (fn) => { onMessageHandler = fn; } }
      },
      storage: { local: { get: (_k, cb) => cb && cb({}), set: (_v, cb) => cb && cb() } }
    },
    PCC_DATA: {
      species: { 4: ['小火龙', 309, ['火']], 25: ['皮卡丘', 320, ['电']], 150: ['超梦', 680, ['超能力']] },
      chapterNames: ['真新镇', '常磐森林', '月见山'],
      regions: []
    },
    PCG_QOL: { prefs: { enhancedBerry: false }, isActionDisabledByOrder: () => false },
    PCC: Object.assign(mockPccBase(), {
      app: { save: sampleSave },
      save: { read: () => sampleSave },
      pilot: {
        state: { active: false, busy: false, status: '未启动', task: null, sessionSnacks: 0, sessionCandies: 0, sent: 0, take: 0, snackFault: st.snackFault },
        load: () => Object.assign({}, cfg),
        put: (k, v) => {
          if (typeof k === 'string') cfg[k] = v;
          else if (k && typeof k === 'object') Object.assign(cfg, k);
          return Object.assign({}, cfg);
        },
        start: () => { active = true; ctx.PCC.pilot.state.active = true; startedCount++; },
        stop: () => { active = false; ctx.PCC.pilot.state.active = false; },
        tick: async () => {}
      },
      autoUp: {
        info: { out: null, pending: false },
        plan: () => ({ ok: false, reason: '等待选择学员' }),
        invalidate: noop,
        backup: () => null,
        preview: async () => ({ ok: true, party: [], rows: [], carriers: ['u1'], train: ['u2'] }),
        cancel: noop
      },
      underPlan: { fresh: () => false, staging: false, note: () => '' }
    })
  });
  ctx.window = ctx.self = ctx;
  run(ctx, 'allinone/src/snack.js');
  run(ctx, 'allinone/companion/content-sync.js');

  assert.equal(typeof onMessageHandler, 'function');

  const callRpc = (method, payload) => new Promise((resolve) => {
    onMessageHandler({ type: 'PCG_ADDON_RPC', method, payload }, {}, resolve);
  });

  return Promise.resolve().then(async () => {
    const init = await callRpc('getPilotConfig');
    assert.equal(init.ok, true, init.error || 'getPilotConfig failed');
    assert.equal(init.pilot.snacks.length, 11);
    assert.equal(init.pilot.party.length, 2);
    assert.equal(init.pilot.pcMons.length, 3);
    assert.equal(init.pilot.chapters.length, 4);

    const updated = await callRpc('putPilotConfig', {
      patch: {
        snackOn: true,
        snackList: ['pinap-berry', 'starf-berry'],
        snackHold: { 'pinap-berry': 3 },
        up: true,
        upGoal: 36,
        upLeads: ['u1', 'u2', 'u3'], // capped at 2
        upList: [{ uid: 'u1', goal: 50 }, { uid: 'u3', goal: 40 }] // u1 excluded because it's in upLeads
      },
      clearSnackFault: true,
      autoStart: true
    });
    assert.equal(updated.ok, true, updated.error || 'putPilotConfig failed');
    assert.equal(startedCount, 1);
    assert.equal(updated.pilot.active, true);
    assert.deepEqual([...updated.pilot.cfg.snackList], ['pinap-berry', 'starf-berry']);
    assert.equal(updated.pilot.cfg.snackHold['pinap-berry'], 3);
    assert.deepEqual([...updated.pilot.cfg.upLeads], ['u1', 'u2']);
    assert.deepEqual(JSON.parse(JSON.stringify(updated.pilot.cfg.upList)), [{ uid: 'u3', goal: 40 }]);
    assert.equal(Object.keys(ctx.PCC.pilot.state.snackFault).length, 0);
  });
});

test('sidepanel.js renders 3-subtab AutoFarm (pinned/snacks/autoup), filters Auto-up picker, and renders visual Pokédex with zero inline onerror', () => {
  const sp = loadSidepanelExports();

  const mockPilotConfig = {
    now: Date.parse('2027-01-01T06:00:00Z'),
    active: true,
    busy: false,
    status: '监测中',
    session: { snacks: 2, candies: 1, sent: 3, take: 2 },
    snacksDisabledByOrder: false,
    enhancedBerry: false,
    snacksNext: { text: '准备续吃 凰梨果' },
    cfg: {
      snackOn: true,
      snackList: ['pinap-berry', 'starf-berry'],
      snackHold: { 'pinap-berry': 2 },
      snackFirst: true,
      snackAhead: 1,
      snackMax: 20,
      up: true,
      upGoal: 50,
      upRoute: 'smart',
      upCh: -1,
      upList: [{ uid: 'u2', goal: 36 }],
      upLeads: ['u1'],
      upBuddy: false,
      upWait73: false,
      upBag: false,
      upRare: false,
      upBack: true,
      upBuddyBack: true,
      upMapBack: false,
      upRestore: false
    },
    snacks: [
      { key: 'pinap-berry', name: '凰梨果', family: 'xp', groupLabel: '经验', effect: '+30% 经验', selected: true, stock: 14, hold: 2, live: true, until: Date.parse('2027-01-01T06:25:00Z'), ready: false, text: '效果生效中', fault: false },
      { key: 'starf-berry', name: '星桃果', family: 'shiny', groupLabel: '闪光', effect: '+25% 闪光', selected: true, stock: 1, hold: 1, live: false, until: 0, ready: false, text: '已达留存量', fault: false }
    ],
    party: [
      { uid: 'u1', id: 150, num: 150, name: '超梦', level: 100, rank: 5, shiny: true, missing: false },
      { uid: 'u2', id: 4, num: 4, name: '小火龙', level: 14, rank: 0, shiny: false, missing: false }
    ],
    pcMons: [
      { uid: 'u1', id: 150, num: 150, name: '超梦', level: 100, rank: 5, shiny: true, bst: 680, types: ['超能力'], inTeam: true, teamSlot: 0, inPc: false, status: '队伍第 1 位' },
      { uid: 'u2', id: 4, num: 4, name: '小火龙', level: 14, rank: 0, shiny: false, bst: 309, types: ['火'], inTeam: true, teamSlot: 1, inPc: false, status: '队伍第 2 位' },
      { uid: 'u3', id: 25, num: 25, name: '皮卡丘', level: 32, rank: 2, shiny: true, bst: 320, types: ['电'], inTeam: false, teamSlot: -1, inPc: true, status: '电脑中' },
      { uid: 'u4', id: 1, num: 1, name: '妙蛙种子', level: 8, rank: 0, shiny: false, bst: 318, types: ['草', '毒'], inTeam: false, teamSlot: -1, inPc: true, status: '电脑中' }
    ],
    chapters: [{ ch: 0, name: '1 · 真新镇' }],
    upPlan: { ok: true, travel: { chapter: '真新镇' }, carriers: ['u1'], train: ['u2'], party: [{ uid: 'u1', id: 150, name: '超梦', level: 100, shiny: true }, { uid: 'u2', id: 4, name: '小火龙', level: 14, shiny: false }], rows: [{ uid: 'u2', stop: 36 }], paths: [] },
    upWhy: '',
    upBackup: null
  };

  // 1. Default AutoFarm subtab = pinned (preserves #addonControlCard)
  const stPinned = Object.assign({}, sp.state, { autofarmSubTab: 'pinned', pilotConfig: mockPilotConfig });
  const pinnedHtml = sp.renderAutoFarmTabHtml(stPinned);
  assert.match(pinnedHtml, /id="addonControlCard"/);
  assert.match(pinnedHtml, /data-autofarm-sub="snacks"/);
  assert.match(pinnedHtml, /data-autofarm-sub="autoup"/);
  assert.doesNotMatch(pinnedHtml, /\bonerror\s*=/i);

  // 2. Snacks subtab
  const stSnacks = Object.assign({}, sp.state, { autofarmSubTab: 'snacks', pilotConfig: mockPilotConfig });
  const snacksHtml = sp.renderAutoFarmTabHtml(stSnacks);
  assert.match(snacksHtml, /id="snacksControlCard"/);
  assert.match(snacksHtml, /凰梨果/);
  assert.match(snacksHtml, /data-snack-toggle="pinap-berry"/);
  assert.match(snacksHtml, /data-snack-hold="pinap-berry"/);
  assert.match(snacksHtml, /data-pilot-bool="snackOn"/);
  assert.doesNotMatch(snacksHtml, /\bonerror\s*=/i);

  // 3. Auto-up subtab & filterAndSortUpPickerMons
  const stUp = Object.assign({}, sp.state, {
    autofarmSubTab: 'autoup',
    pilotConfig: mockPilotConfig,
    upPickerTab: 'upList',
    upPickerFilter: 'train',
    upPickerQuery: '',
    upPickerOrder: 'low'
  });
  const candidates = sp.filterAndSortUpPickerMons(mockPilotConfig, stUp);
  // u2 already in upList, u1 is Lv100 filtered out by 'train', so u4 (Lv8) comes before u3 (Lv32)
  assert.deepEqual(Array.from(candidates, (x) => x.mon.uid), ['u4', 'u3']);

  const shinyOnly = sp.filterAndSortUpPickerMons(mockPilotConfig, Object.assign({}, stUp, { upPickerFilter: 'shiny' }));
  // u3 is available shiny, u1 is shiny Lv100 in upLeads so blocked with reason
  assert.equal(shinyOnly[0].mon.uid, 'u3');
  assert.equal(shinyOnly[0].reason, '');
  assert.equal(shinyOnly[1].mon.uid, 'u1');
  assert.match(shinyOnly[1].reason, /已在带练主力/);

  const upHtml = sp.renderAutoFarmTabHtml(stUp);
  assert.match(upHtml, /id="autoUpControlCard"/);
  assert.match(upHtml, /id="autoUpPartyCard"/);
  assert.match(upHtml, /id="autoUpQueueCard"/);
  assert.match(upHtml, /id="autoUpPickerCard"/);
  assert.match(upHtml, /id="upPickerSearchInput"/);
  assert.match(upHtml, /class="mon-av/);
  assert.doesNotMatch(upHtml, /\bonerror\s*=/i);

  // 4. Visual Pokédex tab with sprites, KPI strip, live search & per-mon Auto-up button
  const mockDexState = Object.assign({}, sp.state, {
    save: { mons: [] },
    pilotConfig: mockPilotConfig,
    dexRegion: '',
    dexSubFilter: 'needXpEvo',
    dexQuery: '',
    plan: {
      dex: {
        summary: { owned: 700, total: 721, missing: 21, pct: 700 / 721 },
        dexOwnedSet: new Set([201]),
        regions: { kanto: { name: '关都' } },
        regionList: [{ key: 'kanto', name: '关都', owned: 149, total: 151, missingCount: 2, pct: 149 / 151, complete: false, nearDone: true, shinyBonus: 0.1 }],
        berryRec: [],
        missing: {
          readyEvo: [{ id: 1, fromName: '妙蛙种子', targetId: 2, name: '妙蛙草', region: 'kanto', method: 'level', curLv: 16, goalLv: 16 }],
          waitingEvo: [],
          needItemEvo: [],
          needXpEvo: [
            { id: 4, fromName: '小火龙', targetId: 5, name: '火恐龙', region: 'kanto', uid: 'u2', curLv: 14, goalLv: 16, levelsNeeded: 2 },
            { id: 1, fromName: '妙蛙种子', targetId: 2, name: '妙蛙草', region: 'kanto', uid: 'u4', curLv: 8, goalLv: 16, levelsNeeded: 8 }
          ],
          wildNow: [],
          wildTimed: [],
          nursery: [],
          fossil: [],
          casino: [],
          roamer: [],
          legendary: []
        },
        questProgress: {
          spiritomb: { done: false, readyToTrigger: false, ghostsOwned: 10, ghostsNeed: 30, soulsOwned: 3, soulsNeed: 10 },
          rotom: { done: false, readyToTrigger: false, baseDone: true, appliancesDone: 2, appliancesTotal: 5, appliances: [] },
          axew: { done: false, readyToTrigger: false, fangsOwned: 4, fangsNeed: 10 },
          larvesta: { done: false, readyToTrigger: false, unovaChampion: true },
          manaphy: { done: false, readyToTrigger: false, hatchesCount: 20, hatchesNeed: 100, sinnohChampion: true },
          zygarde: { done: false, readyToTrigger: false, cellsOwned: 50, cellsNeed: 100, hasXerneas: true, hasYveltal: false }
        }
      }
    }
  });

  const dexHtml = sp.renderDexTabHtml(mockDexState);
  assert.match(dexHtml, /dex-kpi-strip/);
  assert.match(dexHtml, /id="dexSearchInput"/);
  assert.match(dexHtml, /dex-evo-pair/);
  assert.match(dexHtml, /dex-mini-bar/);
  assert.match(dexHtml, /data-action="up-add-single"/);
  assert.match(dexHtml, /已在队列/);
  assert.match(dexHtml, /＋ 练级/);
  assert.doesNotMatch(dexHtml, /\bonerror\s*=/i);

  // Search filter narrows down to 火恐龙 only
  const dexFilteredHtml = sp.renderDexTabHtml(Object.assign({}, mockDexState, { dexQuery: '火恐龙' }));
  assert.match(dexFilteredHtml, /火恐龙/);
  assert.doesNotMatch(dexFilteredHtml, /妙蛙草/);
});

test('view-shiny-center.js includes regional search in Shiny Dex and visual grid/filters in All Dex & Forms', () => {
  const src = read('allinone/companion/views/view-shiny-center.js');
  assert.match(src, /savedDexQuery/);
  assert.match(src, /fdex-search-input/);
  assert.match(src, /ALL_DEX_REGIONS/);
  assert.match(src, /切换图鉴网格\/列表视图/);
  assert.match(src, /fdex-grid/);
});

test('sidepanel.js preserves .up-picker-list and #cockpitMain scrollTop across background re-renders and list updates', () => {
  let innerWriteCount = 0;
  let pickerBox = { scrollTop: 0 };
  const cockpitMain = { scrollTop: 185 };
  const autofarmRoot = {
    id: 'autofarmRoot',
    childNodes: [],
    _html: '',
    get innerHTML() { return this._html; },
    set innerHTML(v) {
      innerWriteCount++;
      this._html = v;
      this.childNodes = [{}];
      // Simulate browser recreating inner DOM with scrollTop reset to 0
      pickerBox = { scrollTop: 0 };
    },
    querySelector(sel) {
      if (sel === '.up-picker-list') return pickerBox;
      return null;
    },
    querySelectorAll() { return []; }
  };

  const ctx = vm.createContext({
    console, URL, URLSearchParams, Date, Math, Number, String, Array, Object, Set, Map, JSON,
    setTimeout: () => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
    document: {
      hidden: false,
      readyState: 'loading',
      activeElement: null,
      addEventListener: noop,
      getElementById(id) {
        if (id === 'autofarmRoot') return autofarmRoot;
        if (id === 'cockpitMain') return cockpitMain;
        return null;
      },
      querySelector: () => null,
      querySelectorAll: () => []
    }
  });
  ctx.window = ctx.self = ctx;
  run(ctx, 'allinone/companion/sidepanel.js');
  const sp = ctx.PcgSidePanel;

  sp.state.activeTab = 'autofarm';
  sp.state.autofarmSubTab = 'autoup';
  sp.state.pilotConfig = {
    now: Date.now(),
    active: false,
    status: '未启动',
    session: { snacks: 0, candies: 0, sent: 0, take: 0 },
    cfg: { up: false, upGoal: 100, upRoute: 'smart', upCh: -1, upList: [], upLeads: [] },
    snacks: [],
    party: [],
    pcMons: Array.from({ length: 40 }, (_, i) => ({
      uid: `m${i}`, id: i + 1, num: i + 1, name: `精灵${i}`, level: 10 + i, rank: 0, shiny: true, bst: 400, types: ['火'], inTeam: false, teamSlot: -1, inPc: true, status: '电脑中'
    })),
    chapters: []
  };

  // 1. Initial render writes DOM once
  sp.renderActiveTab();
  assert.equal(innerWriteCount, 1);

  // User scrolls down inside .up-picker-list and #cockpitMain
  pickerBox.scrollTop = 240;
  cockpitMain.scrollTop = 310;

  // 2. Background save sync with unchanged HTML skips innerHTML completely -> scrollTop stays 240/310!
  sp.renderActiveTab();
  assert.equal(innerWriteCount, 1);
  assert.equal(pickerBox.scrollTop, 240);
  assert.equal(cockpitMain.scrollTop, 310);

  // 3. Changing list (e.g. clicking "再显示 30 只" or adding a mon) rewrites DOM but restores scrollTop!
  sp.state.upPickerLimit = 54;
  sp.renderActiveTab();
  assert.equal(innerWriteCount, 2);
  assert.equal(pickerBox.scrollTop, 240);
  assert.equal(cockpitMain.scrollTop, 310);

  // 4. Explicit filter change sets _resetUpPickerScroll -> resets pickerBox.scrollTop to 0!
  sp.state.upPickerFilter = 'all';
  sp.state._resetUpPickerScroll = true;
  sp.renderActiveTab();
  assert.equal(innerWriteCount, 3);
  assert.equal(pickerBox.scrollTop, 0);
});

test('QA v2.2.11 regressions: H1 filtered push/copy, M1 CSS, M3 zero candy, M4 enhancedBerry off, M5/M6/M7, L1/L2 search, U1-U3', async () => {
  const sp = loadSidepanelExports();

  // H1 + L1: #id search & filtered needXpEvo for both push & clipboard copy
  const mockPlan = {
    dex: {
      summary: { owned: 10, total: 721, missing: 711, pct: 10 / 721 },
      dexOwnedSet: new Set([201]),
      regions: { kanto: { name: '关都' }, johto: { name: '城都' } },
      regionList: [{ key: 'kanto', name: '关都', owned: 5, total: 151, missingCount: 146, pct: 5 / 151, complete: false, nearDone: false, shinyBonus: 0 }],
      berryRec: [],
      missing: {
        readyEvo: [],
        waitingEvo: [],
        needItemEvo: [],
        needXpEvo: [
          { id: 4, fromName: '小火龙', targetId: 5, name: '火恐龙', region: 'kanto', uid: 'd4', curLv: 14, goalLv: 16, levelsNeeded: 2 },
          { id: 1, fromName: '妙蛙种子', targetId: 2, name: '妙蛙草', region: 'kanto', uid: 'd1', curLv: 12, goalLv: 16, levelsNeeded: 4 },
          { id: 152, fromName: '菊草叶', targetId: 153, name: '月桂叶', region: 'johto', uid: 'd152', curLv: 7, goalLv: 16, levelsNeeded: 9 },
          { id: 16, fromName: '波波', targetId: 17, name: '比比鸟', region: 'kanto', uid: 'd16', curLv: 5, goalLv: 18, levelsNeeded: 13 }
        ],
        wildNow: [],
        wildTimed: [],
        nursery: [],
        fossil: [],
        casino: [],
        roamer: [],
        legendary: []
      },
      questProgress: {
        spiritomb: { done: false, readyToTrigger: false, ghostsOwned: 10, ghostsNeed: 30, soulsOwned: 3, soulsNeed: 10 },
        rotom: { done: false, readyToTrigger: false, baseDone: false, appliancesDone: 0, appliancesTotal: 5, appliances: [] },
        axew: { done: false, readyToTrigger: false, fangsOwned: 0, fangsNeed: 10 },
        larvesta: { done: false, readyToTrigger: false, unovaChampion: false },
        manaphy: { done: false, readyToTrigger: false, hatchesCount: 0, hatchesNeed: 100, sinnohChampion: false },
        zygarde: { done: false, readyToTrigger: false, cellsOwned: 0, cellsNeed: 100, hasXerneas: false, hasYveltal: false }
      }
    }
  };

  assert.deepEqual(
    Array.from(sp.getFilteredNeedXpEvo(mockPlan, '', '小火龙'), (x) => x.uid),
    ['d4']
  );
  assert.deepEqual(
    Array.from(sp.getFilteredNeedXpEvo(mockPlan, '', '#5'), (x) => x.uid),
    ['d4']
  );
  // Exact #id must NOT prefix-match #51
  assert.equal(sp.matchesDexSearchQuery({ id: 50, targetId: 51, name: '三地鼠' }, '#5'), false);
  assert.equal(sp.matchesDexSearchQuery({ id: 50, targetId: 51, name: '三地鼠' }, '#51'), true);
  const clip = sp.buildAutoUpClipboardText(mockPlan, '', '小火龙');
  assert.match(clip, /共 1 只/);
  assert.match(clip, /小火龙/);
  assert.doesNotMatch(clip, /妙蛙种子/);
  assert.doesNotMatch(clip, /菊草叶/);

  // L2: quest tab respects dexQuery + count badge updates
  const questHtml = sp.renderDexTabHtml(Object.assign({}, sp.state, {
    save: { mons: [] },
    plan: mockPlan,
    dexRegion: '',
    dexSubFilter: 'quest',
    dexQuery: '花岩怪'
  }));
  assert.match(questHtml, /#442 花岩怪/);
  assert.doesNotMatch(questHtml, /#479 洛托姆/);
  assert.match(questHtml, /data-action="dex-reset-filters"/); // U2 clickable total gap KPI

  // M3: Auto-up candy params keep explicit 0 (not reverting to 10/1/3)
  const upZeroHtml = sp.renderAutoUpConsoleHtml(Object.assign({}, sp.state, {
    pilotConfig: {
      now: Date.now(),
      active: false,
      status: '未启动',
      session: { snacks: 0, candies: 0, sent: 0, take: 0 },
      cfg: { up: true, upGoal: 100, upRoute: 'smart', upCh: -1, upList: [], upLeads: [], upBag: true, upRare: true, upLimit: 0, upKeep: 0, upRareFrom: 95, upRareKeep: 0 },
      snacks: [],
      party: [],
      pcMons: [],
      chapters: []
    }
  }));
  assert.match(upZeroHtml, /data-pilot-num="upLimit" value="0"/);
  assert.match(upZeroHtml, /data-pilot-num="upKeep" value="0"/);
  assert.match(upZeroHtml, /data-pilot-num="upRareKeep" value="0"/);

  // M4: turning enhancedBerry OFF immediately renders single-select even if stale pc.enhancedBerry was true
  const snackOffHtml = sp.renderSnacksConsoleHtml(Object.assign({}, sp.state, {
    qolPrefs: Object.assign({}, sp.DEFAULT_QOL_PREFS, { enhancedBerry: false }),
    pilotConfig: {
      now: Date.now(),
      active: false,
      status: '未启动',
      session: { snacks: 0, candies: 0, sent: 0, take: 0 },
      enhancedBerry: true, // stale snapshot
      cfg: { snackOn: false, snackList: ['cheri-berry', 'bluk-berry'], snackHold: {}, snackAhead: 0, snackMax: 0, snackFirst: true },
      snacks: [
        { key: 'cheri-berry', name: '樱子果', family: 'rare', groupLabel: '出没种类', effect: '常见', selected: true, stock: 5, hold: 0, live: false, until: 0, ready: false, text: '', fault: false },
        { key: 'bluk-berry', name: '墨莓果', family: 'rare', groupLabel: '出没种类', effect: '少见', selected: true, stock: 5, hold: 0, live: false, until: 0, ready: false, text: '', fault: false }
      ],
      party: [],
      pcMons: [],
      chapters: []
    }
  }));
  assert.match(snackOffHtml, /已选 1 种/);
  assert.match(snackOffHtml, /同组单选/);
  assert.doesNotMatch(snackOffHtml, /增强模式可多选/);

  // U3: manual backup button present in Tools tab
  const toolsHtml = sp.renderToolsTabHtml(Object.assign({}, sp.state, { backups: [] }));
  assert.match(toolsHtml, /data-action="backup-now"/);

  // M1 + U1 + Obs 4/5: CSS regression checks
  const css = read('allinone/companion/sidepanel.css');
  assert.match(css, /\.dex-row:not\(\.dex-card-row\) > div:first-child/);
  assert.doesNotMatch(css, /\.pd-ver-pill\s*\{\s*display:\s*none;/);

  // M7: qol-badge-polish polishBadges action returns immediate started ack without awaiting full polish loop
  const bpSrc = read('allinone/companion/qol/qol-badge-polish.js');
  assert.match(bpSrc, /function beginPolishRun\(\)/);
  assert.match(bpSrc, /started:\s*true/);

  // M5: view-shiny-center preserves pagination & updates grid tiles in-place
  const scSrc = read('allinone/companion/views/view-shiny-center.js');
  assert.match(scSrc, /syncGridTileBadge/);
  assert.match(scSrc, /preserveShown/);
});
