const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8').replace(/\r\n/g, '\n');
const run = (ctx, rel) => vm.runInContext(read(rel), ctx, { filename: rel });
const noop = () => {};

function createBaseAddonSandbox(opts = {}) {
  const nowRef = { value: opts.now ?? Date.parse('2026-06-15T12:00:00Z') };
  const kv = new Map();
  let currentModal = opts.modal || null;
  let currentScreen = opts.screen || 'adventure';

  const save = opts.save || {
    trainer: { id: 'tr1', since: 100 },
    mons: [
      { uid: 'u1', id: 150, level: 100, rank: 5, shiny: false },
      { uid: 'u2', id: 384, level: 100, rank: 5, shiny: false },
      { uid: 'u3', id: 483, level: 100, rank: 5, shiny: false },
      { uid: 'u4', id: 643, level: 100, rank: 5, shiny: false },
      { uid: 'u5', id: 716, level: 100, rank: 5, shiny: false },
      { uid: 'u6', id: 248, level: 100, rank: 5, shiny: false },
      { uid: 'u_gengar', id: 94, level: 80, rank: 0, shiny: false },
      { uid: 'u_slowbro', id: 80, level: 80, rank: 0, shiny: false }
    ],
    team: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'],
    road: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'],
    eventTeams: {},
    items: { 'poke-ball': 100 },
    stats: { battles: 100 },
    adv: {
      chapter: 4,
      unlocked: 101,
      nodes: [{ type: 'wild' }, { type: 'wild' }],
      node: 0,
      zone: null,
      tower: null,
      league: false,
      event: null,
      pending: false,
      paused: false,
      battle: null
    },
    mega: { g: {}, s: {}, wait: {}, qb: {}, q: {}, qd: {}, r: {}, dry: {} }
  };

  const chapterNames = Array.from({ length: 110 }, (_, i) => `第 ${i + 1} 章`);
  const chapters = Array.from({ length: 110 }, () => 0);

  const ctx = vm.createContext({
    console,
    setTimeout: (fn, ms) => {
      if (ms > 0) Promise.resolve().then(fn);
      return 0;
    },
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop,
    document: {
      body: { classList: { contains: () => false } },
      querySelector: (sel) => (sel === '#app #tabs' ? {} : null),
      querySelectorAll: () => []
    },
    PCC: {
      now: () => nowRef.value,
      save: { read: () => save, serial: 1 },
      store: {
        ready: Promise.resolve(),
        get: (k, def) => (kv.has(k) ? kv.get(k) : def),
        set: (k, v) => {
          if (v === null) kv.delete(k);
          else kv.set(k, v);
        }
      },
      data: {
        chapters,
        chapterNames,
        regions: [{ key: 'kanto' }],
        forms: { single: [386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720] }
      },
      dex: {
        name: (id) => ({ 94: '耿鬼', 80: '呆壳兽', 150: '超梦', 384: '裂空座', 483: '帝牙卢卡', 643: '莱希拉姆', 716: '哲尔尼亚斯', 248: '班基拉斯', 70181: '超级大比鸟' }[id] || `#${id}`),
        isMega: (id) => Number(id) >= 70000,
        baseOf: (id) => (Number(id) >= 70000 ? Math.floor((Number(id) - 70000) / 10) : Number(id)),
        num: (id) => (Number(id) >= 70000 ? Math.floor((Number(id) - 70000) / 10) : Number(id))
      },
      world: () => ({ regionUnlocked: () => true }),
      util: { arr: (x) => (Array.isArray(x) ? x : []), esc: (x) => String(x ?? '') },
      pilotSteps: {
        read: () => save,
        modal: () => currentModal,
        getScreen: () => currentScreen,
        actions: opts.actions || (() => ({
          screen: async (sc) => { currentScreen = sc; },
          travel: async () => true,
          changeTeam: async () => true
        }))
      },
      planner: { busy: false },
      addons: {
        reservedProviders: [],
        pilotSlots: [],
        register(slot) {
          if (slot.reserved) this.reservedProviders.push(slot.reserved);
          this.pilotSlots.push(slot);
        }
      }
    }
  });
  ctx.window = ctx.self = ctx.globalThis = ctx;

  if (opts.overlay) ctx.MegaDexOverlay = opts.overlay;
  if (opts.plannerMock) ctx.MegaDexPlanner = opts.plannerMock;

  run(ctx, 'allinone/src/mega-dex-addon/addon-state.js');
  run(ctx, 'allinone/src/mega-dex-addon/addon-exec.js');

  return {
    w: ctx,
    P: ctx.PCC,
    save,
    kv,
    state: ctx.PCC.mdAddon.state,
    exec: ctx.PCC.mdAddon.exec,
    setModal: (m) => { currentModal = m; },
    setScreen: (sc) => { currentScreen = sc; },
    getScreen: () => currentScreen,
    nowRef
  };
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
    speciesName: (id) => ({ 94: '耿鬼', 150: '超梦', 384: '裂空座', 448: '路卡利欧', 584: '双倍多多冰' }[id] || `#${id}`),
    META: { version: '0.6.41', bundle: 'app.b24eef4629.js' }
  };
  run(ctx, 'allinone/companion/sidepanel.js');
  return ctx.PcgSidePanel;
}

// ============================================================================
// PILLAR 1: Mega Raid <-> Golden Spot Transition Fixes
// ============================================================================

test('Pillar 1a: S.road lag fix — same-chapter spot restart syncs s.road without 20s lock, then rolls immediately on next tick', async () => {
  const planObj = {
    megas: {
      isChampion: true,
      byKey: {
        gengarite: {
          key: 'gengarite',
          stoneName: '耿鬼进化石',
          category: 'spot',
          normalOwned: false,
          shinyOwned: false,
          status: 'ready',
          windowOpenNow: true,
          cooldownLeft: 0,
          partyUids: ['u_gengar'],
          chapter: 4,
          routeZh: 'Ch.5'
        }
      },
      items: []
    },
    dex: { missing: { wildNow: [], all: [] } },
    world: { activeRaids: {}, upcomingWindows: [] },
    tasks: [
      {
        id: 'p0:spot:gengarite',
        tier: 'P0',
        kind: 'golden_spot',
        title: '金色据点：耿鬼进化石',
        targetKey: 'gengarite',
        chapter: 4,
        autoAllowed: true,
        advisoryOnly: false,
        pinned: true,
        meta: { key: 'gengarite', partyUids: ['u_gengar'] }
      }
    ]
  };

  const { P, save, state, exec, nowRef } = createBaseAddonSandbox({
    plannerMock: { buildPriorityPlan: () => planObj }
  });

  // Simulate post-team-swap state on Ch.5: u_gengar IS in s.team, NOT YET in s.road!
  save.team = ['u1', 'u2', 'u3', 'u4', 'u5', 'u_gengar'];
  save.road = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'];
  save.adv.chapter = 4;

  state.putCfg(save, { mode: 'assist', pinnedOnly: true, pinnedTargets: ['gengarite'], stopBeforeShiny: 0 });

  assert.equal(exec.isSpotPartyLiveOnRoad(save, ['u_gengar']), false, 'stale s.road must report false');

  const travels = [];
  const stepState = { active: true, busy: false, lastMap: 0, task: '', pending: null };
  const makeCtx = () => ({
    s: save,
    now: nowRef.value,
    c: { stopShiny: false },
    state: stepState,
    check: noop,
    read: () => save,
    note: noop,
    act: {
      travel: async (dest, restart) => {
        travels.push({ ch: dest.ch, restart });
        // Simulate real app.js on(4): Mega.spot() runs BEFORE road updates!
        // So first restart syncs s.road from s.team; second restart runs with live s.road!
        if (travels.length === 1) {
          save.road = save.team.slice();
        }
        return true;
      },
      changeTeam: async () => true
    }
  });

  // Tick 1: Road-sync hop — must restart AND NOT set lastSpotEntryRestart!
  const r1 = await exec.step(makeCtx());
  assert.equal(r1.acted, true);
  assert.deepEqual(travels[0], { ch: 4, restart: true });
  assert.equal(state.session.lastSpotEntryRestart || null, null, 'road-sync hop must NOT set 20s lastSpotEntryRestart throttle');
  assert.equal(exec.isSpotPartyLiveOnRoad(save, ['u_gengar']), true, 's.road now contains u_gengar');

  // Tick 2 (4s later, well inside 20s window): must immediately restart again so Mega.spot() sees live s.road!
  stepState.lastMap = 0;
  nowRef.value += 4000;
  const r2 = await exec.step(makeCtx());
  assert.equal(r2.acted, true, 'must roll immediately on second tick without 20s lock');
  assert.deepEqual(travels[1], { ch: 4, restart: true });
  assert.equal(state.session.lastSpotEntryRestart?.key, 'gengarite', 'only actual live-road roll sets lastSpotEntryRestart');
});

test('Pillar 1b: Same-chapter restore syncs stale s.road via restart=true instead of leaving spot mon stuck on road', async () => {
  const { save, state, exec, setScreen } = createBaseAddonSandbox();
  save.adv.chapter = 4;
  save.team = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'];
  save.road = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'];
  state.putCfg(save, { mode: 'assist', pinnedOnly: false, autoSpot: true });
  state.saveSnapshot(save, { targetKey: 'gengarite', targetKind: 'golden_spot' });

  // Team was restored back to u1..u6 on #screen-team, but s.road STILL has u_gengar!
  save.road = ['u1', 'u2', 'u3', 'u4', 'u5', 'u_gengar'];
  setScreen('team');
  state.session.pendingRestore = true;

  const travels = [];
  const stepState = { active: true, busy: false, lastMap: 0, task: '', pending: null };
  const res = await exec.step({
    s: save,
    now: Date.now(),
    c: { stopShiny: false },
    state: stepState,
    check: noop,
    read: () => save,
    note: noop,
    act: {
      travel: async (dest, restart) => {
        travels.push({ ch: dest.ch, restart });
        save.road = save.team.slice();
        setScreen('adventure');
        return true;
      },
      screen: async (sc) => setScreen(sc)
    }
  });

  assert.equal(res.acted, true);
  assert.deepEqual(travels, [{ ch: 4, restart: true }], 'same-chapter stale s.road must trigger restart=true road sync');
  assert.equal(exec.isTeamLiveOnRoad(save, ['u1', 'u2', 'u3', 'u4', 'u5', 'u6']), true);
});

test('Pillar 1c: Single-button .gf-modal auto-dismisses cleanly in step() and rejects unsafe/danger modals', async () => {
  const { save, state, exec, setModal } = createBaseAddonSandbox();
  state.putCfg(save, { mode: 'assist', pinnedOnly: true, pinnedTargets: ['gengarite'], stopBeforeShiny: 0 });

  let clicked = 0;
  const makeGemModal = (opts = {}) => {
    const btn = {
      disabled: Boolean(opts.disabled),
      isConnected: true,
      getAttribute: () => null,
      matches: (sel) => sel === '.gold:not(.danger)' && !opts.dangerBtn,
      getClientRects: () => [{ width: 60, height: 24 }],
      click: () => {
        clicked++;
        setModal(null);
      }
    };
    const btns = opts.twoButtons ? [btn, btn] : [btn];
    return {
      matches: (sel) => {
        if (sel === '#modal-root .modal.dexcard-modal.gf-modal:not(.mon-modal):not(.up-modal)') {
          return !opts.wrongClass;
        }
        return false;
      },
      querySelector: (sel) => {
        if (sel.includes('.rel-btn') && opts.hasDangerChild) return {};
        if (sel === '.modal-actions button.gold:not(.danger)') return btn;
        return null;
      },
      querySelectorAll: (sel) => (sel === '.modal-actions button' ? btns : [])
    };
  };

  // Safety checks: reject non-gf-modal, danger buttons, 2-button modals, or disallowed children
  assert.equal(exec.isBenignMegaGemModal(makeGemModal({ wrongClass: true })), false);
  assert.equal(exec.isBenignMegaGemModal(makeGemModal({ dangerBtn: true })), false);
  assert.equal(exec.isBenignMegaGemModal(makeGemModal({ twoButtons: true })), false);
  assert.equal(exec.isBenignMegaGemModal(makeGemModal({ hasDangerChild: true })), false);

  // Valid single-button .gf-modal -> auto-dismissed inside step() BEFORE safety guards!
  const validModal = makeGemModal();
  assert.equal(exec.isBenignMegaGemModal(validModal), true);
  setModal(validModal);

  const r = await exec.step({
    s: save,
    now: Date.now(),
    c: { stopShiny: false },
    state: { active: true, busy: false, lastMap: 0, task: '', pending: null },
    check: noop,
    read: () => save,
    note: noop,
    act: { travel: async () => true, changeTeam: async () => true }
  });
  assert.equal(r.acted, true);
  assert.equal(clicked, 1, 'benign .gf-modal must be clicked exactly once');
});

test('Pillar 1d: Mega Raid -> Golden Spot & Restore ALWAYS exit Mega Raid FIRST before calling changeTeam', async () => {
  const planObj = {
    megas: {
      isChampion: true,
      byKey: {
        gengarite: {
          key: 'gengarite',
          stoneName: '耿鬼进化石',
          category: 'spot',
          normalOwned: false,
          shinyOwned: false,
          status: 'ready',
          windowOpenNow: true,
          cooldownLeft: 0,
          partyUids: ['u_gengar'],
          chapter: 4,
          routeZh: 'Ch.5'
        }
      },
      items: []
    },
    dex: { missing: { wildNow: [], all: [] } },
    world: { activeRaids: {}, upcomingWindows: [] },
    tasks: [
      {
        id: 'p0:spot:gengarite',
        tier: 'P0',
        kind: 'golden_spot',
        title: '金色据点：耿鬼进化石',
        targetKey: 'gengarite',
        chapter: 4,
        autoAllowed: true,
        advisoryOnly: false,
        pinned: true,
        meta: { key: 'gengarite', partyUids: ['u_gengar'] }
      }
    ]
  };

  const { save, state, exec } = createBaseAddonSandbox({
    plannerMock: { buildPriorityPlan: () => planObj }
  });

  // Currently INSIDE a Mega Raid (zone >= 9000000) with u1..u6 (no Gengar yet)
  save.adv.chapter = 10;
  save.adv.zone = { id: 9070181, mch: 'pidgeotite', back: 2 };
  state.putCfg(save, { mode: 'assist', pinnedOnly: true, pinnedTargets: ['gengarite'], stopBeforeShiny: 0 });

  const ops = [];
  const res = await exec.step({
    s: save,
    now: Date.now(),
    c: { stopShiny: false },
    state: { active: true, busy: false, lastMap: 0, task: '', pending: null },
    check: noop,
    read: () => save,
    note: noop,
    act: {
      travel: async (dest) => {
        ops.push(`travel:${dest.ch}`);
        save.adv.zone = null;
        save.adv.chapter = dest.ch;
        return true;
      },
      changeTeam: async () => {
        ops.push('changeTeam');
        return true;
      }
    }
  });

  assert.equal(res.acted, true);
  assert.deepEqual(ops, ['travel:4'], 'must exit Mega Raid directly to Ch.5 FIRST before touching #screen-team');
  assert.equal(state.getSnapshot(save)?.chapter, 2, 'snapshot chapter captured inside raid must use zone.back (Ch.3)');

  // Now verify Restore from inside a Mega Raid ALSO exits raid BEFORE swapping team!
  save.adv.zone = { id: 9070181, mch: 'pidgeotite', back: 2 };
  save.team = ['u1', 'u2', 'u3', 'u4', 'u5', 'u_gengar'];
  state.session.pendingRestore = true;
  ops.length = 0;

  const rRestore = await exec.step({
    s: save,
    now: Date.now(),
    c: { stopShiny: false },
    state: { active: true, busy: false, lastMap: 0, task: '', pending: null },
    check: noop,
    read: () => save,
    note: noop,
    act: {
      travel: async (dest) => {
        ops.push(`travel:${dest.ch}`);
        save.adv.zone = null;
        save.adv.chapter = dest.ch;
        return true;
      },
      changeTeam: async () => {
        ops.push('changeTeam');
        return true;
      }
    }
  });
  assert.equal(rRestore.acted, true);
  assert.deepEqual(ops, ['travel:2'], 'restore from inside Mega Raid must exit raid FIRST before changeTeam');
});

test('Pillar 1e & 1f: saveSnapshot tracks lastSpotKey for keepSpot64; isPickup beats higher-rank pinned raid; 1B restores team before empty-eventTeam raid even with Auto-up', async () => {
  const planObj = {
    megas: {
      isChampion: true,
      byKey: {
        pidgeotite: { key: 'pidgeotite', stoneName: '大比鸟进化石', category: 'raid', megaId: 70181, normalOwned: false, shinyOwned: false, windowOpenNow: true },
        gengarite: { key: 'gengarite', stoneName: '耿鬼进化石', category: 'spot', normalOwned: false, shinyOwned: false, status: 'ready', cooldownLeft: 10, partyUids: ['u_gengar'] }
      },
      items: []
    },
    dex: { missing: { wildNow: [], all: [] } },
    world: { activeRaids: { pidgeotite: { active: true, chapter: 10 } }, upcomingWindows: [] },
    tasks: [
      {
        id: 'p0:raid:pidgeotite',
        tier: 'P0',
        kind: 'chapter_mega_raid',
        title: '超级团体战：大比鸟进化石',
        targetKey: 'pidgeotite',
        targetId: 70181,
        chapter: 10,
        autoAllowed: true,
        advisoryOnly: false,
        pinned: true,
        meta: { key: 'pidgeotite', megaId: 70181 }
      },
      {
        id: 'p0:pickup:gengarite',
        tier: 'P0',
        kind: 'mega_wait_pickup',
        title: '金色据点拾取：耿鬼进化石',
        targetKey: 'gengarite',
        chapter: 4,
        autoAllowed: true,
        advisoryOnly: false,
        pinned: true,
        meta: { key: 'gengarite' }
      }
    ]
  };

  const { P, save, state, exec } = createBaseAddonSandbox({
    plannerMock: { buildPriorityPlan: () => planObj }
  });

  // 1. saveSnapshot started on Mega Raid, then moved to Golden Spot -> original team/chapter preserved, lastSpotKey updated -> keepSpot64 returns true!
  state.putCfg(save, { mode: 'assist', pinnedOnly: false, autoSpot: true, spotStay64: true });
  state.saveSnapshot(save, { targetKey: 'pidgeotite', targetKind: 'chapter_mega_raid' });
  save.team = ['u1', 'u2', 'u3', 'u4', 'u5', 'u_gengar'];
  const snap2 = state.saveSnapshot(save, { targetKey: 'gengarite', targetKind: 'golden_spot' });
  assert.deepEqual(snap2.team, ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'], 'original team must NOT be overwritten');
  assert.equal(snap2.lastSpotKey, 'gengarite', 'lastSpotKey must be updated for keepSpot64');
  assert.equal(exec.keepSpot64(save, null, snap2, state.getCfg(save), planObj), true, 'keepSpot64 must work even when session started on Mega Raid');

  // 2. isPickup beats higher-rank pinned raid (#1 pidgeotite raid vs #2 gengarite pickup -> pickup wins!)
  state.putCfg(save, { mode: 'assist', pinnedOnly: true, pinnedTargets: ['pidgeotite', 'gengarite'], stopBeforeShiny: 0 });
  const picked = exec.selectAssistTarget(planObj, save, state.getCfg(save));
  assert.equal(picked?.task?.kind, 'mega_wait_pickup', 'already-spawned golden ? pickup must outrank higher-pin raid');

  // 3. 1B restores snap.team before entering empty-eventTeam Mega Raid EVEN WHEN autoUpActive === true!
  planObj.tasks = [planObj.tasks[0]]; // Only pidgeotite raid remains; eventTeams['zone:9070181'] is empty!
  P.pilot = { state: { active: true, busy: false } };
  let swapped = false;
  const r1b = await exec.step({
    s: save,
    now: Date.now(),
    c: { up: true, stopShiny: false },
    state: { active: true, busy: false, lastMap: 0, task: '', pending: null },
    check: noop,
    read: () => save,
    note: noop,
    act: {
      changeTeam: async () => { swapped = true; return true; },
      enterMegaRaid: async () => true
    }
  });
  assert.equal(r1b.acted, true);
  assert.equal(swapped, true, 'must restore snap.team before entering Mega Raid without eventTeams even when Auto-up is active');
});

// ============================================================================
// PILLAR 2: Underground <-> Mega Farming Linkage Fixes
// ============================================================================

test('Pillar 2: PCC.planner.busy freezes addon-exec; getReservedUids protects snap.team; mega-dex is preemptable & holders deprioritize snap/raid teams', () => {
  const { P, save, state, exec } = createBaseAddonSandbox();
  state.putCfg(save, { mode: 'assist', pinnedOnly: false, autoSpot: true, protectSpotMons: false });

  // 1. PCC.planner.busy freezes checkSafetyGuards
  P.planner.busy = true;
  const guardBusy = exec.checkSafetyGuards({ s: save, now: Date.now(), c: { stopShiny: false } }, state.getCfg(save));
  assert.equal(guardBusy.ok, false);
  assert.match(guardBusy.why, /地下洞窟规划计算中/);
  P.planner.busy = false;
  assert.equal(exec.checkSafetyGuards({ s: save, now: Date.now(), c: { stopShiny: false } }, state.getCfg(save)).ok, true);

  // 2. getReservedUids protects snap.team even when protectSpotMons is false AND even if mode flips to 'off' while snapshot is un-restored!
  state.saveSnapshot(save, { targetKey: 'gengarite', targetKind: 'golden_spot' });
  save.team = ['u1', 'u2', 'u3', 'u4', 'u5', 'u_gengar']; // u6 temporarily boxed!
  const reservedAssist = exec.getReservedUids(save);
  assert.ok(reservedAssist.includes('u6'), 'boxed snapshot member u6 must be reserved from underground dispatch');

  state.putCfg(save, { mode: 'off' });
  const reservedPaused = exec.getReservedUids(save);
  assert.ok(reservedPaused.includes('u6'), 'un-restored snapshot member u6 must stay protected even when paused/off');

  // Once snapshot is cleared and mode is off -> completely inert []
  state.clearSnapshot(save);
  assert.deepEqual(Array.from(exec.getReservedUids(save)), [], 'mode=off with no snapshot must remain completely inert');

  // 3. Static contract checks on under-plan.js & qol-underground-dispatch.js
  const underPlanSrc = read('allinone/src/under-plan.js');
  assert.match(underPlanSrc, /preemptable\s*=\s*\['shiny-steer','hunt-queue','offline-reroll','mega-dex'\]/);
  assert.match(underPlanSrc, /Mega\/快照保护/);

  const ugDispatchSrc = read('allinone/companion/qol/qol-underground-dispatch.js');
  assert.match(ugDispatchSrc, /PREEMPTABLE_MUTEX_OWNERS\s*=\s*new Set\(\["shiny-steer", "hunt-queue", "offline-reroll", "mega-dex"\]\)/);
  assert.match(ugDispatchSrc, /priorityPenalty/);

  const ugEmbedSrc = read('allinone/companion/qol/qol-embed-underground.js');
  assert.match(ugEmbedSrc, /isPreemptableHolder.*mega-dex/);
});

// ============================================================================
// PILLAR 3 & 4: Underground Full Auto + Unlocked Visual Snapshots (RPC & UI)
// ============================================================================

test('Pillar 3 & 4: addon-state.updateSnapshot, auto-up.updateBackup/clearBackup, bg-companion whitelist, and content-sync RPCs', () => {
  const { save, state, exec } = createBaseAddonSandbox();

  // 1. Mega snapshot unlock & update + teamMembers preview (including missing/away detection)
  save.adv.chapter = 4;
  save.team = ['u1', 'u2'];
  state.saveSnapshot(save, { targetKey: 'gengarite', targetKind: 'golden_spot' });
  save.adv.chapter = 12;
  save.team = ['u3', 'u4', 'u_missing'];
  const updated = state.updateSnapshot(save);
  assert.equal(updated.chapter, 12, 'updateSnapshot must overwrite locked chapter');
  assert.deepEqual(updated.team, ['u3', 'u4', 'u_missing'], 'updateSnapshot must overwrite locked team');

  const status = exec.getStatus(save);
  assert.equal(status.snapshot.teamMembers.length, 3);
  assert.equal(status.snapshot.teamMembers[0].name, '帝牙卢卡');
  assert.equal(status.snapshot.teamMembers[0].missing, false);
  assert.equal(status.snapshot.teamMembers[2].missing, true);
  assert.match(status.snapshot.teamMembers[2].awayReason, /电脑/);

  // 2. auto-up.js updateBackup & clearBackup
  const kvUp = new Map();
  const upCtx = vm.createContext({
    console, Date, Math, Number, String, Array, Object, Set, Map, JSON,
    PCC: {
      util: { arr: (x) => (Array.isArray(x) ? x : []) },
      rotation: { ids: (x) => x.map(String), combine: () => new Map() },
      store: { get: (k) => kvUp.get(k) || null, set: (k, v) => (v == null ? kvUp.delete(k) : kvUp.set(k, v)) },
      engine: {},
      dex: { isMega: () => false, baseOf: (id) => id, name: (id) => `#${id}` },
      data: { forms: { single: [] }, chapters: [0], regions: [{ key: 'kanto' }], chapterNames: ['Ch.1'] },
      recovery: { save: noop }
    }
  });
  upCtx.window = upCtx.globalThis = upCtx;
  run(upCtx, 'allinone/src/auto-up.js');
  const pilotState = { upSession: null };
  const bk = upCtx.PCC.autoUp.updateBackup(save, pilotState);
  assert.equal(bk.chapter, 12);
  assert.equal(bk.formation, true);
  assert.deepEqual(bk.team, ['u3', 'u4', 'u_missing']);
  assert.deepEqual(upCtx.PCC.autoUp.backup(save).team, ['u3', 'u4', 'u_missing']);
  upCtx.PCC.autoUp.clearBackup(save, pilotState);
  assert.equal(upCtx.PCC.autoUp.backup(save), null);
  assert.equal(pilotState.upSession, null);

  // 3. bg-companion.js RPC whitelist & content-sync.js handlers
  const bgSrc = read('allinone/companion/bg-companion.js');
  for (const method of ['updateSnapshot', 'updateUpBackup', 'clearUpBackup']) {
    assert.ok(bgSrc.includes(`"${method}"`), `bg-companion.js must whitelist ${method}`);
  }
  const syncSrc = read('allinone/companion/content-sync.js');
  assert.ok(syncSrc.includes('case "updateSnapshot":'));
  assert.ok(syncSrc.includes('case "updateUpBackup":'));
  assert.ok(syncSrc.includes('case "clearUpBackup":'));
  assert.ok(syncSrc.includes('"dress70"'));
  assert.ok(syncSrc.includes('tripCap'));
  assert.ok(syncSrc.includes('cadence81'));
  assert.ok(syncSrc.includes('ugAuto,'));
});

test('Pillar 3, 4, 5: Side Panel renders Underground Full Auto (both tabs), Snapshot Manager (3 buttons), Capped Scroll CSS, and Zero-Jump Anchor Compensation', () => {
  const sp = loadSidepanelExports();
  const css = read('allinone/companion/sidepanel.css');

  // Pillar 5 CSS checks
  assert.match(css, /\.up-queue-list\s*\{[^}]*max-height:\s*220px;[^}]*overflow-y:\s*auto;/s);
  assert.match(css, /\.pc-pin-list\s*\{[^}]*max-height:\s*300px;[^}]*overflow-y:\s*auto;/s);

  const mockState = {
    activeTab: 'autofarm',
    autofarmSubTab: 'ugauto',
    upQueueCollapsed: false,
    save: { trainer: { id: 'tr1', since: 100 }, adv: { chapter: 4, unlocked: 101 }, mons: [], under: { slots: [] } },
    userPrefs: { actionOrder: sp.DEFAULT_ACTION_ORDER.slice(), disabledActions: [], pinnedTargets: ['gengarite'], ignoredTargets: [] },
    qolPrefs: { autoUnmegaForUnderground: false },
    ugPlan: sp.defaultUgPlan(),
    addonRuntime: {
      connected: true,
      mode: 'assist',
      pinnedOnly: true,
      snapshot: {
        chapter: 4,
        chapterName: '第 5 章',
        teamCount: 2,
        team: ['u1', 'u_away'],
        teamMembers: [
          { uid: 'u1', id: 150, name: '超梦', shiny: false, level: 100, missing: false, awayReason: '' },
          { uid: 'u_away', id: 0, name: '#u_away', shiny: false, level: 0, missing: true, awayReason: '原队伍成员正在地下探险中，领回后再还原。' }
        ]
      },
      pilotSummary: { active: true, take: true, send: true, ugRunning: true }
    },
    pilotConfig: {
      active: true,
      status: '已派第 1 趟 · 洞 1',
      cfg: { take: true, send: true, dress70: true, tripCap: 6, up: false, upList: [{ uid: 'u1', goal: 100 }], upLeads: [], upGoal: 100, snackOn: false, snackList: [] },
      ugAuto: { active: true, running: true, take: true, send: true, dress70: true, tripCap: 6, cadence81: 'smart', daySent: 3, dayPerDay: 10, dayLeft: 7, readyClaimCount: 1, activeRunsCount: 2, freeBaysCount: 1, sessionSent: 2, sessionTake: 1, status: '正在运行', batchSlots: [{ bay: 0, theme: 'lush', from: 75, floors: 250 }], batchNext: 0 },
      upBackup: { chapter: 4, chapterName: '第 5 章', team: [{ uid: 'u1', id: 150, name: '超梦', level: 100, shiny: false, missing: false }] },
      party: [],
      pcMons: [{ uid: 'u1', id: 150, num: 150, name: '超梦', level: 50, rank: 0, shiny: false, bst: 680, status: '电脑', types: ['超能力'] }],
      chapters: []
    },
    plan: {
      megas: { items: [], summary: {} },
      dex: { missing: { needXpEvo: [], all: [], wildNow: [], roamer: [] }, summary: {} },
      tasks: [],
      byTier: { P0: [], P1: [], P2: [], P3: [], P4: [] }
    }
  };

  // Pillar 3: Underground Auto Card in BOTH 挂机->ugauto AND 洞窟 tab, plus 优先页 jump button & live chip
  const ugAutoSubHtml = sp.renderAutoFarmTabHtml(mockState);
  assert.ok(ugAutoSubHtml.includes('data-autofarm-sub="ugauto"'));
  assert.ok(ugAutoSubHtml.includes('id="ugAutoConsoleCard"'));
  assert.ok(ugAutoSubHtml.includes('data-action="ug-auto-stop"'));
  assert.ok(ugAutoSubHtml.includes('data-pilot-bool="dress70"'));
  assert.ok(ugAutoSubHtml.includes('data-pilot-num="tripCap"'));
  assert.ok(ugAutoSubHtml.includes('data-pilot-select="cadence81"'));

  const ugTabHtml = sp.renderUndergroundTabHtml(mockState);
  assert.ok(ugTabHtml.includes('id="ugAutoTopCard"'), '洞窟 tab must render Underground Full Auto card at top');

  const prioTabHtml = sp.renderPriorityTabHtml(mockState);
  assert.ok(prioTabHtml.includes('data-action="goto-autofarm-ugauto"'), '优先 tab underground row must include 全自动 jump button');
  assert.ok(prioTabHtml.includes('全自动运行中'), '优先 tab underground row must display live 全自动运行中 chip');

  // Pillar 4: Mega Snapshot Manager card (member chips + missing warn + 3 buttons) & Auto-up Backup card (3 buttons)
  const snapHtml = sp.renderMegaSnapshotCardHtml(mockState);
  assert.ok(snapHtml.includes('超梦'));
  assert.ok(snapHtml.includes('is-missing'));
  assert.ok(snapHtml.includes('data-action="addon-update-snapshot"'));
  assert.ok(snapHtml.includes('data-action="addon-restore-snapshot"'));
  assert.ok(snapHtml.includes('data-action="addon-clear-snapshot"'));

  mockState.autofarmSubTab = 'autoup';
  const upHtml = sp.renderAutoFarmTabHtml(mockState);
  assert.ok(upHtml.includes('data-action="up-update-backup"'));
  assert.ok(upHtml.includes('data-action="up-toggle-restore"'));
  assert.ok(upHtml.includes('data-action="up-clear-backup"'));
  assert.ok(upHtml.includes('data-action="up-toggle-queue-collapse"'));

  // Pillar 5: patchTabRootHtml zero-jump anchor compensation + scrollBottomSelector
  const mainEl = { scrollTop: 120 };
  let pickerTop = 300;
  const queueBox = { scrollTop: 0, scrollHeight: 480 };
  const rootEl = {
    id: 'testAutofarmRoot',
    childNodes: [{}],
    _html: '',
    set innerHTML(v) {
      this._html = v;
      // Simulate queue above picker growing by +64px when a new item is added!
      pickerTop += 64;
    },
    get innerHTML() { return this._html; },
    querySelector(sel) {
      if (sel === '#autoUpPickerCard') return { getBoundingClientRect: () => ({ top: pickerTop }) };
      if (sel === '.up-queue-list') return queueBox;
      return null;
    },
    querySelectorAll: () => []
  };

  // Run patchTabRootHtml inside a VM context with document.getElementById('cockpitMain')
  const domCtx = vm.createContext({
    console, URL, URLSearchParams,
    setTimeout: () => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
    document: {
      readyState: 'loading',
      addEventListener: noop,
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById: (id) => (id === 'cockpitMain' ? mainEl : null)
    }
  });
  domCtx.window = domCtx.self = domCtx;
  run(domCtx, 'allinone/companion/sidepanel.js');

  domCtx.PcgSidePanel.patchTabRootHtml(rootEl, '<div>updated</div>', {
    force: true,
    anchorSelector: '#autoUpPickerCard',
    scrollBottomSelector: '.up-queue-list'
  });

  assert.equal(mainEl.scrollTop, 184, 'cockpitMain.scrollTop must compensate +64px so #autoUpPickerCard stays stationary');
  assert.equal(queueBox.scrollTop, 480, '.up-queue-list must auto-scroll to bottom to reveal newly added item');
});

test('Live Audit Regressions: shiny capture modal auto-dismisses without blocking, at most one Mega pin marked running, away snapshot member resolves species name, UG auto derives live bay counts', async () => {
  // 1. Shiny capture .dexcard-modal (not .oc-modal/.nw-modal) recognized by isBenignCaptureNoticeModal & dismissed in step()
  const { save, state, exec, setModal } = createBaseAddonSandbox();
  state.putCfg(save, { mode: 'assist', pinnedOnly: true, pinnedTargets: ['banettite', 'swampertite'], stopBeforeShiny: 0 });

  let capClicked = 0;
  const makeCardModal = (classes = ['modal', 'dexcard-modal']) => {
    const clsSet = new Set(classes);
    const btn = {
      disabled: false,
      isConnected: true,
      getAttribute: () => null,
      matches: (sel) => sel === '.gold:not(.danger)',
      getClientRects: () => [{ width: 80, height: 30 }],
      click: () => { capClicked++; setModal(null); }
    };
    return {
      classList: { contains: (c) => clsSet.has(c) },
      matches: (sel) => {
        if (sel.includes('.gf-modal:not(')) return clsSet.has('gf-modal');
        if (sel.includes(':not(.gf-modal):not(.mon-modal):not(.up-modal):not(.oc-modal)')) {
          return clsSet.has('dexcard-modal') && !clsSet.has('gf-modal') && !clsSet.has('oc-modal') && !clsSet.has('nw-modal') && !clsSet.has('mon-modal');
        }
        return false;
      },
      querySelector: (sel) => (sel === '.modal-actions button.gold:not(.danger)' ? btn : null),
      querySelectorAll: (sel) => (sel === '.modal-actions button' ? [btn] : [])
    };
  };

  assert.equal(exec.isBenignCaptureNoticeModal(makeCardModal(['modal', 'dexcard-modal', 'oc-modal'])), false, 'must NOT touch .oc-modal offline recap');
  assert.equal(exec.isBenignCaptureNoticeModal(makeCardModal(['modal', 'dexcard-modal', 'nw-modal'])), false, 'must NOT touch .nw-modal patch notes');
  const shinyCapModal = makeCardModal(['modal', 'dexcard-modal']);
  assert.equal(exec.isBenignCaptureNoticeModal(shinyCapModal), true, 'single-button shiny capture card must be recognized');
  setModal(shinyCapModal);
  const res = await exec.step({
    s: save,
    now: Date.now(),
    c: { stopShiny: false },
    state: { active: true, busy: false, lastMap: 0, task: '', pending: null },
    check: noop,
    read: () => save,
    note: noop,
    act: { travel: async () => true, changeTeam: async () => true }
  });
  assert.equal(res.acted, true);
  assert.equal(capClicked, 1, 'shiny capture card must be dismissed automatically in step()');

  // 2. Dual "刷取中" bug fixed: when activeTargetKey='swampertite' and #1 banettite becomes runnable, ONLY swampertite is status='running'!
  state.session.holding = true;
  state.session.activeTargetKey = 'swampertite';
  state.session.activeTarget = 'p1:wild_mega:swampertite';
  state.session.standaloneActive = true;
  state.session.paused = false;
  const dualPlan = {
    megas: {
      isChampion: true,
      byKey: {
        banettite: { key: 'banettite', stoneName: '诅咒娃娃进化石', category: 'spot', normalOwned: false, shinyOwned: false, status: 'ready', windowOpenNow: true, cooldownLeft: 0, partyUids: ['u_gengar'] },
        swampertite: { key: 'swampertite', stoneName: '巨沼怪进化石', category: 'wild', when: 'rain', normalOwned: false, shinyOwned: false, status: 'ready', windowOpenNow: true }
      },
      items: []
    },
    dex: { missing: { wildNow: [], all: [] } },
    world: { activeRaids: {}, upcomingWindows: [] },
    tasks: [
      { id: 'p0:spot:banettite', tier: 'P0', kind: 'golden_spot', title: '诅咒娃娃进化石', targetKey: 'banettite', chapter: 4, autoAllowed: true, advisoryOnly: false, pinned: true, meta: { key: 'banettite', partyUids: ['u_gengar'] } },
      { id: 'p1:wild_mega:swampertite', tier: 'P1', kind: 'timed_wild_mega', title: '巨沼怪进化石', targetKey: 'swampertite', chapter: 4, autoAllowed: true, advisoryOnly: false, pinned: true, meta: { key: 'swampertite' } }
    ]
  };
  const classified = exec.classifyPinnedTargets(dualPlan, save, state.getCfg(save));
  const runningItems = classified.items.filter((x) => x.status === 'running');
  assert.equal(runningItems.length <= 1, true, 'at most ONE pinned target may be marked running at a time');
  if (runningItems.length === 1) {
    assert.equal(runningItems[0].key, 'swampertite', 'explicit activeTargetKey must be the sole running item');
  }

  // 3. Snapshot away member in s.under.slots resolves real species name & awayTag='探险中' instead of raw #uid
  save.under = {
    slots: [{ bay: 0, end: Date.now() - 1000, mons: [{ uid: 'u_ug_away', id: 248, level: 100, shiny: true }] }]
  };
  state.updateSnapshot(save, { team: ['u1', 'u_ug_away'], chapter: 4 });
  const stSnap = exec.getStatus(save).snapshot;
  const awayEntry = stSnap.teamMembers.find((m) => m.uid === 'u_ug_away');
  assert.equal(awayEntry.missing, true);
  assert.equal(awayEntry.name, '班基拉斯', 'away underground member must display real species name');
  assert.equal(awayEntry.shiny, true);
  assert.equal(awayEntry.awayTag, '探险中');

  // 4. Side Panel UG auto card derives live readyClaimCount / activeRunsCount from state.save.under.slots & exposes notice toggle
  const sp = loadSidepanelExports();
  const now = Date.now();
  const ugHtml = sp.renderUndergroundAutoCardHtml({
    now,
    save: {
      under: {
        sent: 8,
        slots: [
          { bay: 0, end: now + 3600000 },
          { bay: 1, end: now - 60000 }, // finished -> claimable!
          { bay: 2, end: now + 1800000 },
          { bay: 3, end: now + 1200000 }
        ]
      }
    },
    userPrefs: { disabledActions: [] },
    ugPlan: sp.defaultUgPlan(),
    addonRuntime: { connected: true, pilotSummary: { active: true, take: true, send: true, status: '等待处理游戏弹窗。不会代选其他确认项。' } },
    pilotConfig: {
      active: true,
      cfg: { take: true, send: true, dress70: false, tripCap: 0, capturePopup: false, gemPopup: false },
      ugAuto: { active: true, running: true, take: true, send: true, readyClaimCount: 0, activeRunsCount: 4, daySent: 8, dayPerDay: 10, dayLeft: 2, status: 'stale' }
    }
  });
  assert.ok(ugHtml.includes('可领取 1 洞'), 'must derive live claimable count (1) from state.save even if pilotConfig.ugAuto is stale');
  assert.ok(ugHtml.includes('在途 3 洞'), 'must derive live active count (3) from state.save');
  assert.ok(ugHtml.includes('data-pilot-notice="1"'), 'must expose notice popup auto-confirm toggle');
  assert.ok(ugHtml.includes('data-action="enable-pilot-notices"'), 'must show quick-fix banner when blocked by game modal');

  // 5. Golden Spot miss log uses true pityMax (231) + currentRate instead of misleading hardcoded /35
  const missPlan = {
    megas: {
      isChampion: true,
      byKey: {
        banettite: {
          key: 'banettite',
          stoneName: '诅咒娃娃进化石',
          category: 'spot',
          normalOwned: true,
          shinyOwned: false,
          status: 'cooldown',
          cooldownLeft: 15,
          pityCurrent: 46,
          pityMax: 231,
          currentRate: 0.075,
          extra: { lastSpotBattle: 1234 }
        }
      },
      items: []
    },
    dex: { missing: { wildNow: [], all: [] } },
    world: { activeRaids: {}, upcomingWindows: [] },
    tasks: []
  };
  const { save: missSave, state: missState, exec: missExec } = createBaseAddonSandbox({
    plannerMock: { buildPriorityPlan: () => missPlan }
  });
  missState.putCfg(missSave, { mode: 'assist', pinnedOnly: true, pinnedTargets: ['banettite'], stopBeforeShiny: 0 });
  missState.session.activeKind = 'golden_spot';
  missState.session.activeTargetKey = 'banettite';
  await missExec.step({
    s: missSave,
    now: Date.now(),
    c: { stopShiny: false },
    state: { active: true, busy: false, lastMap: 0, task: '', pending: null },
    check: noop,
    read: () => missSave,
    note: noop,
    act: { travel: async () => true, changeTeam: async () => true }
  });
  const missLog = (missState.session.log || []).find((entry) => /诅咒娃娃进化石.*本次进图判定未中/.test(entry.msg || entry));
  assert.ok(missLog, 'must log Golden Spot miss cooldown');
  const missMsg = typeof missLog === 'string' ? missLog : missLog.msg;
  assert.doesNotMatch(missMsg, /\/35/, 'must NOT hardcode misleading /35 cap');
  assert.match(missMsg, /保底 46\/231.*当前率 7\.5%/, 'must display true pityMax (231) and currentRate (7.5%)');

  // 6. Fresher addonRuntime.pilotSummary immediately overrides stale pilotConfig.ugAuto counters (no 20s lag)
  const freshUgHtml = sp.renderUndergroundAutoCardHtml({
    now,
    save: { under: { sent: 8, slots: [{ bay: 0, end: now + 3600000 }] } },
    userPrefs: { disabledActions: [] },
    ugPlan: sp.defaultUgPlan(),
    addonRuntime: {
      connected: true,
      checkedAt: now + 5000,
      pilotSummary: {
        active: true,
        take: true,
        send: true,
        ugRunning: true,
        capturePopup: true,
        gemPopup: true,
        sessionTake: 2,
        sessionSent: 1,
        status: '待命 · 洞 #1 进行中'
      }
    },
    pilotConfig: {
      _fetchedAt: now,
      active: true,
      cfg: { take: true, send: true, capturePopup: true, gemPopup: true },
      ugAuto: { active: true, running: true, take: true, send: true, sessionTake: 1, sessionSent: 0, status: 'stale' }
    }
  });
  assert.ok(freshUgHtml.includes('本轮 领2 / 派1'), 'fresher addonRuntime.pilotSummary must immediately update sessionTake/sessionSent');

  // 7. content-sync.js lightweight session heartbeat tracks pilotSummary sessionTake/sessionSent/status
  const csSrc = read('allinone/companion/content-sync.js');
  assert.match(csSrc, /slim\.pilotSummary \? slim\.pilotSummary\.sessionTake : 0/);
  assert.match(csSrc, /slim\.pilotSummary \? slim\.pilotSummary\.sessionSent : 0/);
  assert.match(csSrc, /slim\.pilotSummary \? slim\.pilotSummary\.status : ""/);

  // 8. BUG-01 (Shiny Steer Live Audit): F.note updates immediately on config enable AND even when wildN advances during async predict('land')
  const steerPollFns = [];
  let steerSave = {
    trainer: { id: '7440', since: '1700' },
    wildN: 189105,
    adv: { chapter: 31, node: 5, paused: false, pending: false, zone: null, event: null, tower: null }
  };
  const steerPrefs = { huntOwner: '7440/1700', huntMode: 'pilot', shinyAuto: true, globalPause: false, fastWrite: false, enhancedBerry: false, replaySteps: 7 };
  const steerF = {
    Q: { isUndergroundPriorityActive: () => false, isActionDisabledByOrder: () => false },
    prefs: steerPrefs,
    get save() { return steerSave; },
    account: '7440/1700',
    ids: [152, 155, 163],
    leader: true,
    until: Date.now() + 60000,
    pending: false,
    intercept: false,
    note: '原版 P0–P4',
    poll: (fn) => steerPollFns.push(fn),
    predict: async () => {
      // Simulate a live Mega farming battle advancing wildN while land prediction runs!
      steerSave = Object.assign({}, steerSave, { wildN: steerSave.wildN + 1 });
      return { n: 190485, far: true };
    },
    exclusive: async () => {},
    update: async () => {}
  };
  const steerCtx = vm.createContext({
    console, Date, Math, Number, String, Array, Object, Set, Map, JSON,
    document: { hidden: false, body: { classList: { contains: () => false } } },
    chrome: { storage: { local: { get: async () => ({}), set: async () => {} }, onChanged: { addListener: noop } } },
    PCC: { fusion: steerF, pilotSteps: { modal: () => null, actions: () => ({}) }, returnScreen: { interrupted: () => false } }
  });
  steerCtx.window = steerCtx.self = steerCtx;
  run(steerCtx, 'allinone/src/shiny-steer.js');
  await steerPollFns[0](); // first poll loads owner cache
  await steerPollFns[0](); // second poll predicts land while wildN ticks
  assert.equal(steerF.intercept, false, 'far shiny in pilot mode must NOT intercept Mega farming');
  assert.match(steerF.note, /领航待命（远期） · #190485/, 'F.note must update even when wildN advances during async predict');
  assert.match(read('allinone/src/shiny-engine.js'), /F\.note='领航中 · 计算下一闪…'/);
  assert.match(read('allinone/companion/views/view-shiny-center.js'), /formatSteerStatus/);

  // 9. BUG-02 (Wild Predictor Live Audit): companion/viewer/assets/common.js auto-detects completed regional dex (721/721) + Starf Berry instead of defaulting to 1/2048
  const els = new Map();
  const makeEl = (id, value = '') => {
    const o = { id, value, textContent: '', hidden: false, onchange: null, onclick: null, oninput: null, ondragover: null, ondrop: null, dataset: {}, classList: { add: noop, toggle: noop }, replaceChildren: noop, append: noop };
    els.set(id, o);
    return o;
  };
  makeEl('wildRate', '2048');
  makeEl('dexMode', 'no');
  makeEl('captureMult', '1.5');
  makeEl('count', '5');
  makeEl('file', '');
  makeEl('dropZone', '');
  makeEl('pokemonSuggestions', '');
  makeEl('pokemonSearch', '');
  makeEl('captureIndex', '');
  makeEl('results', '');
  makeEl('error', '');
  makeEl('wildHero', '');
  makeEl('wildNote', '');
  makeEl('detected', '');
  makeEl('wildTable', '');
  makeEl('pokemonTable', '');
  makeEl('pokemonCount', '');
  makeEl('captureResult', '');
  makeEl('fileName', '');
  makeEl('saveTime', '');
  const commonCtx = vm.createContext({
    console, Date, Math, Number, String, Array, Object, Set, Map, JSON, URLSearchParams,
    POKECATCH_MODEL: { mega: [72601], baseOf: {}, capture: {} },
    species: Array.from({ length: 721 }, (_, i) => [i + 1, `Mon${i + 1}`, `mon${i + 1}`]),
    formNames: {},
    baseOf: (id) => id,
    rolls: () => () => 0.0001,
    upcoming: () => [[10, 100]],
    threshold: () => 0.1,
    viewerList: (v) => (Array.isArray(v) ? v : []),
    localStorage: { getItem: () => null, setItem: noop },
    sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    document: {
      body: { dataset: { page: 'wild' } },
      documentElement: { dataset: {}, style: {} },
      getElementById: (id) => els.get(id) || null,
      querySelectorAll: (sel) => (sel === 'select' ? [els.get('wildRate'), els.get('dexMode'), els.get('captureMult')] : []),
      createElement: () => ({ className: '', textContent: '', style: {}, dataset: {}, classList: { add: noop, toggle: noop }, append: noop, replaceChildren: noop })
    }
  });
  commonCtx.window = commonCtx.self = commonCtx;
  commonCtx.window.addEventListener = noop;
  run(commonCtx, 'allinone/companion/viewer/assets/common.js');

  const fullDex = {};
  for (let i = 1; i <= 721; i++) fullDex[i] = { n: 1 };
  // Case A: 721/721 completed dex, no Starf Berry -> auto-selects dexMode='yes' & wildRate='1024'
  commonCtx.load(JSON.stringify({
    trainer: { id: '7440', since: '1700' },
    lastTick: 100000,
    wildN: 189105,
    adv: { chapter: 31 },
    dex: fullDex,
    mons: [{ id: 260, uid: 'u1', level: 100 }],
    buffs: {}
  }), 'test-save-dex');
  assert.equal(els.get('dexMode').value, 'yes', '721/721 Hoenn save must auto-detect dexMode=yes');
  assert.equal(els.get('wildRate').value, '1024', '721/721 save without Starf Berry must auto-select 1/1024');
  assert.match(els.get('detected').textContent, /丰缘.*图鉴已完成/);

  // Case B: 721/721 completed dex + active Starf Berry -> auto-selects wildRate='512'
  commonCtx.load(JSON.stringify({
    trainer: { id: '7440', since: '1700' },
    lastTick: 100000,
    wildN: 189106,
    adv: { chapter: 31 },
    dex: fullDex,
    mons: [{ id: 260, uid: 'u1', level: 100 }],
    buffs: { shiny: { until: 200000, key: 'starf-berry' } }
  }), 'test-save-starf');
  assert.equal(els.get('wildRate').value, '512', '721/721 + active Starf Berry must auto-select 1/512');

  // Case C: Manual user override is preserved across subsequent live save syncs!
  els.get('wildRate').value = '2048';
  els.get('wildRate').onchange();
  commonCtx.load(JSON.stringify({
    trainer: { id: '7440', since: '1700' },
    lastTick: 100000,
    wildN: 189107,
    adv: { chapter: 31 },
    dex: fullDex,
    mons: [{ id: 260, uid: 'u1', level: 100 }],
    buffs: { shiny: { until: 200000, key: 'starf-berry' } }
  }), 'test-save-manual');
  assert.equal(els.get('wildRate').value, '2048', 'manual user override must NOT be overwritten by auto-sync');

  // 10. UG Tab shows "今日已派满 10/10" instead of misleading "待生成 / 尚未生成今日规划" when daily trips are exhausted
  const fullDayHtml = sp.renderUndergroundTabHtml({
    now,
    save: { under: { sent: 10, n: 284, slots: [{ bay: 0, end: now + 7200000 }, { bay: 1, end: now + 5400000 }] } },
    userPrefs: { disabledActions: [] },
    qolPrefs: { autoUnmegaForUnderground: true },
    ugPlan: sp.defaultUgPlan(),
    addonRuntime: { connected: true, checkedAt: now, pilotSummary: { active: true, take: true, send: true, ugRunning: true, sessionTake: 3, sessionSent: 2 } },
    pilotConfig: { active: true, cfg: { take: true, send: true }, ugAuto: { daySent: 10, dayPerDay: 10, dayLeft: 0 } }
  });
  assert.ok(fullDayHtml.includes('今日已派满 10/10'), 'must show 今日已派满 10/10 badge when 10/10 trips sent');
  assert.ok(fullDayHtml.includes('今日 10/10 趟地下探险已全部派出'), 'must show completed-day notice instead of 尚未生成今日规划');
  assert.ok(!fullDayHtml.includes('尚未生成今日规划'), 'must NOT show misleading 尚未生成今日规划 after 10/10 dispatched');
});
