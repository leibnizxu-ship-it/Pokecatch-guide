/* Mega-Dex Addon — Isolated Per-Trainer State, Snapshot & Circuit Breaker
 * ALL persistence lives strictly under store.get/set('pcc.mdAddon.*').
 * NEVER touches PCC.store.settings. 100% inert when mode === 'off'.
 */
(function (root) {
  'use strict';
  const P = root.PCC = root.PCC || {};
  const arr = (x) => (Array.isArray(x) ? x : []);

  const MODES = Object.freeze(['off', 'guide', 'assist']);
  const GRANULAR_ROUTE_KEYS = Object.freeze(['autoMegaRaid', 'autoWildMega', 'autoRareDex']);
  const DEFAULT_FARM_ORDER = Object.freeze(['autoMegaRaid', 'autoSpot', 'autoWildMega', 'autoRareDex', 'autoCooldownBurn']);
  const ACTION_ORDER_KEYS = Object.freeze([
    'autoPickup',
    'autoMegaRaid',
    'autoSpot',
    'autoTimedWildMega',
    'autoRoamer',
    'autoWildMega',
    'autoRareDex',
    'autoDex',
    'autoCooldownBurn',
  ]);
  const SIDEPANEL_TO_ACTION_KEY = Object.freeze({
    mega_pickup: 'autoPickup',
    mega_raid: 'autoMegaRaid',
    golden_spot: 'autoSpot',
    timed_wild_mega: 'autoTimedWildMega',
    wild_mega_base: 'autoWildMega',
    roamer_dex: 'autoRareDex',
  });
  const ACTION_TO_FARM_KEY = Object.freeze({
    autoPickup: 'autoSpot',
    autoMegaRaid: 'autoMegaRaid',
    autoSpot: 'autoSpot',
    autoTimedWildMega: 'autoWildMega',
    autoWildMega: 'autoWildMega',
    autoRoamer: 'autoRareDex',
    autoRareDex: 'autoRareDex',
    autoDex: 'autoRareDex',
    autoCooldownBurn: 'autoCooldownBurn',
    mega_pickup: 'autoSpot',
    mega_raid: 'autoMegaRaid',
    golden_spot: 'autoSpot',
    timed_wild_mega: 'autoWildMega',
    wild_mega_base: 'autoWildMega',
    roamer_dex: 'autoRareDex',
  });
  const FARM_SWITCH_KEYS = Object.freeze(['autoSpot', 'autoMegaRaid', 'autoWildMega', 'autoRareDex', 'autoRoute', 'autoCooldownBurn']);
  const isPinnedOnly = (c) => (c?.pinnedOnly !== false);
  const hasFarmSwitchOn = (c) => Boolean(c && (c.autoSpot || c.autoMegaRaid || c.autoWildMega || c.autoRareDex || c.autoRoute || c.autoCooldownBurn));
  const hasActiveWork = (c) => Boolean(
    c && (isPinnedOnly(c)
      ? (Array.isArray(c.pinnedTargets) && c.pinnedTargets.length > 0)
      : hasFarmSwitchOn(c))
  );
  const MAX_ERRORS = 3;

  const DEFAULTS = Object.freeze({
    mode: 'off',              // 'off' | 'guide' | 'assist' (DEFAULT: 'off')
    pinnedOnly: true,         // 1.A 严格置顶队列模式：仅按优先置顶队列 #1→#N 刷取，绝不散刷或清冷却
    // Phase 2: Guide & Protection
    protectSpotMons: true,    // 保护金色据点所需宝可梦不被地下洞窟派走
    protectPartyEvos: false,  // 保护队伍进化伴随宝可梦（铁炮鱼/盖盖虫/小嘴蜗）
    notifyWindows: true,      // 桌面与面板限时窗口提醒
    // Phase 3: Bounded Opt-In Auto-Assist (strictly inactive unless mode === 'assist')
    autoSpot: false,          // 金色据点自动切队 / 切图 / 领石并还原
    autoMegaRaid: false,      // 自动切图刷限时章节 Mega 团本（9 场天气团本 + Ch.89 闪光路卡利欧石）
    autoWildMega: false,      // 自动切图刷野外掉落 Mega 石（16 颗限时 + 常驻野外石，掉完自动切下一颗）
    autoRareDex: false,       // 自动切图补全稀有 / 游走 / 缺失野生图鉴（追击游走传说 + 限时天气/昼夜稀有种 + 多目标合刷图，抓完自动切下一张）
    autoRoute: false,         // 兼容旧配置总开关（true 时等效同时开启 autoMegaRaid + autoWildMega + autoRareDex）
    autoCooldownBurn: false,  // 冷却期自动前往缺口图鉴合刷图清 15 场冷却
    farmShinyMega: true,      // 默认持续刷到普通 + 异色超级石双全后自动切换/退团本；关闭则仅刷普通石
    cutoffReset: true,        // 过末节点立即截断重置（野外石/图鉴刷过本章最后刷新格且非战斗/弹窗时自动重开提速）
    autoRestartAfterRange: true, // 兼容旧配置别名，与 cutoffReset 同步
    spotStay64: true,         // 定点间隔留队（金色据点进入 15 场冷却期间保留已上阵据点队员，避免反复切队）
    stopBeforeShiny: 10,      // 尊重路闪距离保护（<= N 场自动退让；0 仅遵循 stopShiny）
    minFreeBoxSlots: 5,       // 电脑空位低于该值自动退让
    maxMinutes: 0,            // 单轮接管最长分钟数上限（0 = 不限，持续循环刷冷却）
    maxSwitches: 0,           // 单轮最多切换章节次数上限（0 = 不限，持续循环刷冷却）
    resumeAfterReload: false, // 默认刷新后暂停（切回 guide）
    // Per-trainer target preferences (sanitized string arrays; zero write while mode === 'off')
    farmOrder: DEFAULT_FARM_ORDER,
    actionOrder: Object.freeze([]),
    disabledActions: Object.freeze([]),
    pinnedTargets: Object.freeze([]),
    excludedTargets: Object.freeze([]),
  });

  function sanitizeActionOrder(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = new Set();
    for (const item of raw) {
      const rawKey = String(item || '').trim();
      const k = ACTION_ORDER_KEYS.includes(rawKey) ? rawKey : SIDEPANEL_TO_ACTION_KEY[rawKey];
      if (!k || !ACTION_ORDER_KEYS.includes(k) || seen.has(k)) continue;
      seen.add(k);
      out.push(k);
    }
    return out;
  }

  function sanitizeDisabledActions(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = new Set();
    for (const item of raw) {
      const rawKey = String(item || '').trim();
      if (!rawKey) continue;
      const mapped = ACTION_ORDER_KEYS.includes(rawKey) ? rawKey : SIDEPANEL_TO_ACTION_KEY[rawKey];
      const k = mapped || rawKey;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(k);
    }
    return out;
  }

  function sanitizeFarmOrder(raw) {
    const out = [];
    const seen = new Set();
    if (Array.isArray(raw)) {
      for (const item of raw) {
        const rawKey = String(item || '').trim();
        const k = DEFAULT_FARM_ORDER.includes(rawKey) ? rawKey : ACTION_TO_FARM_KEY[rawKey];
        if (!k || !DEFAULT_FARM_ORDER.includes(k) || seen.has(k)) continue;
        seen.add(k);
        out.push(k);
      }
    }
    for (const defKey of DEFAULT_FARM_ORDER) {
      if (!seen.has(defKey)) out.push(defKey);
    }
    return out;
  }

  function defaultCfg() {
    return Object.assign({}, DEFAULTS, {
      farmOrder: DEFAULT_FARM_ORDER.slice(),
      actionOrder: [],
      disabledActions: [],
      pinnedTargets: [],
      excludedTargets: [],
    });
  }

  const BREAKER_DEFAULT = Object.freeze({
    consecutiveErrors: 0,
    tripped: false,
    reason: '',
    trippedAt: 0,
    tripLog: [],
  });

  const UI_DEFAULT = Object.freeze({
    subPane: 'priority',
    megaFilter: 'todo',
    dexRegion: 'all',
    showExcluded: false,
  });

  const store = () => P.store;
  const who = (s) => (s?.trainer?.id != null && s?.trainer?.since != null ? s.trainer.since + '-' + s.trainer.id : '');
  const keyFor = (kind, s) => {
    const w = who(s);
    return w ? 'pcc.mdAddon.' + kind + '.' + w : '';
  };

  const clampInt = (v, lo, hi, def) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return def;
    return Math.max(lo, Math.min(hi, Math.floor(n)));
  };

  function sanitizeTargetList(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = new Set();
    for (const item of raw) {
      if (item == null) continue;
      const v = String(item).trim();
      if (!v || seen.has(v)) continue;
      seen.add(v);
      out.push(v);
      if (out.length >= 200) break;
    }
    return out;
  }

  function sanitizeCfg(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const excludedTargets = sanitizeTargetList(src.excludedTargets);
    const excludedSet = new Set(excludedTargets);
    const pinnedTargets = sanitizeTargetList(src.pinnedTargets).filter((x) => !excludedSet.has(x));
    const pinnedOnly = typeof src.pinnedOnly === 'boolean' ? src.pinnedOnly : DEFAULTS.pinnedOnly;
    const autoCooldownBurn = pinnedOnly
      ? false
      : (typeof src.autoCooldownBurn === 'boolean' ? src.autoCooldownBurn : DEFAULTS.autoCooldownBurn);
    const cutoffVal = typeof src.cutoffReset === 'boolean'
      ? src.cutoffReset
      : (typeof src.autoRestartAfterRange === 'boolean' ? src.autoRestartAfterRange : DEFAULTS.cutoffReset);
    return {
      mode: MODES.includes(src.mode) ? src.mode : DEFAULTS.mode,
      pinnedOnly,
      protectSpotMons: typeof src.protectSpotMons === 'boolean' ? src.protectSpotMons : DEFAULTS.protectSpotMons,
      protectPartyEvos: typeof src.protectPartyEvos === 'boolean' ? src.protectPartyEvos : DEFAULTS.protectPartyEvos,
      notifyWindows: typeof src.notifyWindows === 'boolean' ? src.notifyWindows : DEFAULTS.notifyWindows,
      autoSpot: typeof src.autoSpot === 'boolean' ? src.autoSpot : DEFAULTS.autoSpot,
      autoMegaRaid: typeof src.autoMegaRaid === 'boolean' ? src.autoMegaRaid : DEFAULTS.autoMegaRaid,
      autoWildMega: typeof src.autoWildMega === 'boolean' ? src.autoWildMega : DEFAULTS.autoWildMega,
      autoRareDex: typeof src.autoRareDex === 'boolean' ? src.autoRareDex : DEFAULTS.autoRareDex,
      autoRoute: typeof src.autoRoute === 'boolean' ? src.autoRoute : DEFAULTS.autoRoute,
      autoCooldownBurn,
      farmShinyMega: typeof src.farmShinyMega === 'boolean' ? src.farmShinyMega : DEFAULTS.farmShinyMega,
      cutoffReset: cutoffVal,
      autoRestartAfterRange: cutoffVal,
      spotStay64: typeof src.spotStay64 === 'boolean' ? src.spotStay64 : DEFAULTS.spotStay64,
      stopBeforeShiny: clampInt(src.stopBeforeShiny, 0, 100, DEFAULTS.stopBeforeShiny),
      minFreeBoxSlots: clampInt(src.minFreeBoxSlots, 0, 50, DEFAULTS.minFreeBoxSlots),
      maxMinutes: clampInt(src.maxMinutes, 0, 480, DEFAULTS.maxMinutes),
      maxSwitches: clampInt(src.maxSwitches, 0, 500, DEFAULTS.maxSwitches),
      resumeAfterReload: typeof src.resumeAfterReload === 'boolean' ? src.resumeAfterReload : DEFAULTS.resumeAfterReload,
      farmOrder: sanitizeFarmOrder(src.farmOrder),
      actionOrder: sanitizeActionOrder(src.actionOrder),
      disabledActions: sanitizeDisabledActions(src.disabledActions),
      pinnedTargets,
      excludedTargets,
    };
  }

  // Runtime session state (in-memory only, zero storage footprint while OFF)
  const session = {
    owner: '',
    startedAt: 0,
    switches: 0,
    activeTarget: null,
    activeKind: '',
    activeTargetKey: null,
    activeChapter: null,
    holding: false,
    pendingRestore: false,
    bootPausedFromAssist: false,
    standaloneActive: false,
    paused: false,
    lastRaid: null,
    status: '',
    log: [],
  };

  const bootChecked = new Set();
  let storeReady = !(P.store && P.store.ready && typeof P.store.ready.then === 'function');
  if (!storeReady) {
    P.store.ready.then(() => { storeReady = true; });
  }

  function syncOwner(s) {
    const w = who(s);
    if (w && session.owner && session.owner !== w) {
      resetSession(w);
    } else if (w && !session.owner) {
      session.owner = w;
    }
    return w;
  }

  function resetSession(owner) {
    session.owner = owner || '';
    session.startedAt = 0;
    session.switches = 0;
    session.activeTarget = null;
    session.activeKind = '';
    session.activeTargetKey = null;
    session.activeChapter = null;
    session.holding = false;
    session.pendingRestore = false;
    session.standaloneActive = false;
    session.paused = false;
    session.lastRaid = null;
    session.status = '';
    session.log = [];
  }

  function pushLog(msg) {
    if (!msg) return;
    if (session.log[0]?.msg === msg) return;
    session.log.unshift({
      msg: String(msg),
      t: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
    });
    if (session.log.length > 30) session.log.length = 30;
  }

  // Reload safety guard: if persisted config was 'assist' with resumeAfterReload=false,
  // downgrade cleanly to 'guide' on first read after async chrome.storage.local is ready.
  // Zero writes if 'off' or 'guide', and never marks bootChecked before store.ready resolves.
  function applyBootReloadGuard(s) {
    if (!storeReady) return;
    const w = who(s);
    if (!w || bootChecked.has(w)) return;
    bootChecked.add(w);
    const st = store();
    if (!st) return;
    const k = keyFor('cfg', s);
    const raw = st.get(k, null);
    if (raw && raw.mode === 'assist' && !raw.resumeAfterReload) {
      const next = sanitizeCfg(Object.assign({}, raw, { mode: 'guide' }));
      st.set(k, next);
      session.bootPausedFromAssist = true;
      pushLog('页面刷新后按默认安全策略切回引导模式');
    }
  }

  function getCfg(s) {
    const st = store();
    const k = keyFor('cfg', s);
    if (!st || !k) return defaultCfg();
    applyBootReloadGuard(s);
    const raw = st.get(k, null);
    if (!raw) return defaultCfg();
    return sanitizeCfg(raw);
  }

  function putCfg(s, patch) {
    const st = store();
    const w = syncOwner(s);
    const k = keyFor('cfg', s);
    if (!st || !k) return defaultCfg();
    if (storeReady) bootChecked.add(w);
    const cur = getCfg(s);
    const p = patch && typeof patch === 'object' ? patch : {};
    const hasGranular = GRANULAR_ROUTE_KEYS.some((rk) => p[rk] !== undefined);
    const merged = (cur.autoRoute === true && p.autoRoute === undefined && hasGranular)
      ? Object.assign({}, cur, { autoMegaRaid: true, autoWildMega: true, autoRareDex: true }, p, { autoRoute: false })
      : Object.assign({}, cur, p);
    if (Array.isArray(p.actionOrder) && p.actionOrder.length > 0 && p.farmOrder === undefined) {
      merged.farmOrder = sanitizeFarmOrder(p.actionOrder);
    } else if (Array.isArray(p.farmOrder) && p.farmOrder.length > 0 && p.actionOrder === undefined) {
      merged.actionOrder = [];
    }
    if (p.cutoffReset !== undefined && p.autoRestartAfterRange === undefined) {
      merged.autoRestartAfterRange = Boolean(p.cutoffReset);
    } else if (p.autoRestartAfterRange !== undefined && p.cutoffReset === undefined) {
      merged.cutoffReset = Boolean(p.autoRestartAfterRange);
    }

    const nextPinnedOnly = isPinnedOnly(merged);
    if (nextPinnedOnly) {
      merged.autoCooldownBurn = false;
    }

    // Legacy mode only: auto-activate assist mode when user turns ON any farm switch.
    // In strict pinnedOnly mode (2.A), NEVER auto-flip mode to 'assist' on target/preference updates!
    const turnedOnFarmSwitch = !nextPinnedOnly && FARM_SWITCH_KEYS.some((fk) => p[fk] === true);
    const touchedFarmSwitch = !nextPinnedOnly && FARM_SWITCH_KEYS.some((fk) => p[fk] !== undefined);
    if (p.mode === undefined && !nextPinnedOnly) {
      if (turnedOnFarmSwitch && merged.mode !== 'assist') {
        merged.mode = 'assist';
      } else if (touchedFarmSwitch && merged.mode === 'assist' && !hasFarmSwitchOn(merged) && (merged.protectSpotMons || merged.notifyWindows)) {
        merged.mode = 'guide';
      }
    }
    if (p.resumeAfterReload === undefined) {
      if (merged.mode === 'assist' && hasActiveWork(merged) && (turnedOnFarmSwitch || touchedFarmSwitch || p.mode === 'assist')) {
        merged.resumeAfterReload = true;
      } else if ((touchedFarmSwitch && !hasFarmSwitchOn(merged)) || (p.mode !== undefined && merged.mode !== 'assist')) {
        merged.resumeAfterReload = false;
      }
    }

    const next = sanitizeCfg(merged);
    st.set(k, next);
    if (next.mode !== 'assist') {
      session.holding = false;
      session.activeTarget = null;
      session.activeKind = '';
      session.activeTargetKey = null;
      session.activeChapter = null;
      if (P.mdAddon?.exec?.stopStandalone) P.mdAddon.exec.stopStandalone({ persistOff: false });
      if (next.mode === 'off') {
        session.startedAt = 0;
        session.switches = 0;
        session.pendingRestore = false;
        session.bootPausedFromAssist = false;
        session.paused = false;
      }
    } else {
      session.bootPausedFromAssist = false;
      if (turnedOnFarmSwitch || p.mode === 'assist') session.paused = false;
      if (turnedOnFarmSwitch || p.mode === 'assist' || p.maxMinutes !== undefined || p.maxSwitches !== undefined) {
        session.startedAt = 0;
        session.switches = 0;
      }
      if (hasActiveWork(next)) {
        if (!session.paused && !getBreaker(s).tripped && P.mdAddon?.exec?.startStandalone) {
          P.mdAddon.exec.startStandalone(s);
        }
      } else if (P.mdAddon?.exec?.stopStandalone) {
        P.mdAddon.exec.stopStandalone({ persistOff: false });
      }
    }
    return next;
  }

  function setMode(s, mode) {
    if (!MODES.includes(mode)) return getCfg(s);
    if (mode === 'assist') {
      const b = getBreaker(s);
      if (b.tripped) resetBreaker(s);
      session.startedAt = 0;
      session.switches = 0;
      session.paused = false;
    } else if (P.mdAddon?.exec?.stopStandalone) {
      P.mdAddon.exec.stopStandalone({ persistOff: false });
    }
    return putCfg(s, mode === 'assist' ? { mode } : { mode, resumeAfterReload: false });
  }

  // Per-target pin / exclude preference helpers (zero storage write while mode === 'off')
  function togglePin(s, targetKey) {
    const cur = getCfg(s);
    if (cur.mode === 'off') return cur;
    const key = String(targetKey ?? '').trim();
    if (!key) return cur;
    const pinned = cur.pinnedTargets.slice();
    const idx = pinned.indexOf(key);
    let excluded = cur.excludedTargets.slice();
    if (idx >= 0) {
      pinned.splice(idx, 1);
    } else {
      pinned.push(key);
      excluded = excluded.filter((x) => x !== key);
    }
    return putCfg(s, { pinnedTargets: pinned, excludedTargets: excluded });
  }

  function toggleExclude(s, targetKey) {
    const cur = getCfg(s);
    if (cur.mode === 'off') return cur;
    const key = String(targetKey ?? '').trim();
    if (!key) return cur;
    const excluded = cur.excludedTargets.slice();
    const idx = excluded.indexOf(key);
    let pinned = cur.pinnedTargets.slice();
    if (idx >= 0) {
      excluded.splice(idx, 1);
    } else {
      excluded.push(key);
      pinned = pinned.filter((x) => x !== key);
    }
    return putCfg(s, { pinnedTargets: pinned, excludedTargets: excluded });
  }

  function clearTargetPrefs(s) {
    const cur = getCfg(s);
    if (cur.mode === 'off') return cur;
    if (!cur.pinnedTargets.length && !cur.excludedTargets.length) return cur;
    return putCfg(s, { pinnedTargets: [], excludedTargets: [] });
  }

  // ---------- Pre-Mutation Snapshot (pcc.mdAddon.snap.<who>) ----------
  function getSnapshot(s) {
    const st = store();
    const k = keyFor('snap', s);
    if (!st || !k) return null;
    const snap = st.get(k, null);
    if (!snap || typeof snap !== 'object' || !Array.isArray(snap.team)) return null;
    return snap;
  }

  function resolveSnapshotChapter(s) {
    const z = s?.adv?.zone;
    if (z && typeof z === 'object' && Number.isInteger(z.back)) return z.back;
    return Number.isInteger(s?.adv?.chapter) ? s.adv.chapter : 0;
  }

  function saveSnapshot(s, meta) {
    const st = store();
    const w = syncOwner(s);
    const k = keyFor('snap', s);
    if (!st || !k) return null;
    const existing = getSnapshot(s);
    if (existing && existing.owner === w) {
      let changed = false;
      const next = Object.assign({}, existing);
      if (meta && meta.targetKey && next.targetKey !== meta.targetKey) {
        next.targetKey = meta.targetKey;
        changed = true;
      }
      if (meta && meta.targetKind && next.targetKind !== meta.targetKind) {
        next.targetKind = meta.targetKind;
        changed = true;
      }
      if (meta && meta.targetKind === 'golden_spot' && meta.targetKey && next.lastSpotKey !== meta.targetKey) {
        next.lastSpotKey = meta.targetKey;
        changed = true;
      }
      if (changed) st.set(k, next);
      return next;
    }
    const snap = {
      owner: w,
      team: arr(s?.team).map(String),
      chapter: resolveSnapshotChapter(s),
      hadAutoUp: Boolean(P.autoUp?.backup?.(s) || P.pilot?.config?.up),
      targetKey: meta?.targetKey || null,
      targetKind: meta?.targetKind || null,
      lastSpotKey: meta?.targetKind === 'golden_spot' ? (meta?.targetKey || null) : null,
      at: Date.now(),
    };
    st.set(k, snap);
    pushLog('已保存原队与章节快照（第 ' + (snap.chapter + 1) + ' 章 · ' + snap.team.length + ' 只）');
    return snap;
  }

  function updateSnapshot(s, meta) {
    const st = store();
    const w = syncOwner(s);
    const k = keyFor('snap', s);
    if (!st || !k) return null;
    const existing = getSnapshot(s);
    const chapter = Number.isInteger(meta?.chapter) ? meta.chapter : resolveSnapshotChapter(s);
    const team = Array.isArray(meta?.team) ? meta.team.map(String) : arr(s?.team).map(String);
    const snap = {
      owner: w,
      team,
      chapter,
      hadAutoUp: Boolean(P.autoUp?.backup?.(s) || P.pilot?.config?.up),
      targetKey: meta?.targetKey !== undefined ? (meta.targetKey || null) : (existing?.targetKey || null),
      targetKind: meta?.targetKind !== undefined ? (meta.targetKind || null) : (existing?.targetKind || null),
      lastSpotKey: meta?.lastSpotKey !== undefined ? (meta.lastSpotKey || null) : (existing?.lastSpotKey || null),
      at: Date.now(),
    };
    st.set(k, snap);
    pushLog('已更新原队与章节快照为当前队伍（第 ' + (snap.chapter + 1) + ' 章 · ' + snap.team.length + ' 只）');
    return snap;
  }

  function clearSnapshot(s) {
    const st = store();
    const k = keyFor('snap', s);
    if (!st || !k) return;
    if (st.get(k, null) != null) st.set(k, null);
  }

  // ---------- Isolated Circuit Breaker (pcc.mdAddon.breaker.<who>) ----------
  function getBreaker(s) {
    const st = store();
    const k = keyFor('breaker', s);
    if (!st || !k) return Object.assign({}, BREAKER_DEFAULT, { tripLog: [] });
    const raw = st.get(k, null);
    if (!raw || typeof raw !== 'object') return Object.assign({}, BREAKER_DEFAULT, { tripLog: [] });
    return {
      consecutiveErrors: clampInt(raw.consecutiveErrors, 0, 99, 0),
      tripped: Boolean(raw.tripped),
      reason: String(raw.reason || ''),
      trippedAt: Number(raw.trippedAt) || 0,
      tripLog: arr(raw.tripLog).slice(0, 15),
    };
  }

  function recordSuccess(s) {
    const st = store();
    const k = keyFor('breaker', s);
    if (!st || !k) return;
    const cur = getBreaker(s);
    if (cur.consecutiveErrors > 0) {
      cur.consecutiveErrors = 0;
      st.set(k, cur);
    }
  }

  function recordError(s, reason) {
    const st = store();
    const k = keyFor('breaker', s);
    const cur = getBreaker(s);
    const msg = String(reason || '未知异常');
    cur.consecutiveErrors += 1;
    cur.tripLog = [{ at: Date.now(), reason: msg }].concat(cur.tripLog).slice(0, 15);
    let trippedNow = false;
    if (cur.consecutiveErrors >= MAX_ERRORS) {
      cur.tripped = true;
      cur.reason = msg;
      cur.trippedAt = Date.now();
      trippedNow = true;
    }
    if (st && k) st.set(k, cur);
    if (trippedNow) {
      // Downgrade ONLY addon mode to Phase 2 ('guide') and never auto-resume on reload; NEVER halt pilot/Underground/Auto-up!
      putCfg(s, { mode: 'guide', resumeAfterReload: false });
      session.holding = false;
      session.activeTarget = null;
      session.activeKind = '';
      session.activeTargetKey = null;
      session.activeChapter = null;
      session.status = '已熔断降级至引导模式：' + msg;
      pushLog('熔断触发（连续 ' + cur.consecutiveErrors + ' 次异常），已降级至引导模式');
      if (P.ui?.el && typeof P.ui.toast === 'function') {
        P.ui.toast({
          key: 'md-breaker',
          kind: 'warn',
          title: '超级石/图鉴扩展已熔断降级',
          text: '连续 ' + MAX_ERRORS + ' 次异常（' + msg + '），已自动切回引导模式。地下探险与 Auto-up 继续不受影响。',
          ttl: 12000,
        });
      }
    }
    return { tripped: trippedNow, breaker: cur };
  }

  function resetBreaker(s) {
    const st = store();
    const k = keyFor('breaker', s);
    const cur = getBreaker(s);
    const next = {
      consecutiveErrors: 0,
      tripped: false,
      reason: '',
      trippedAt: 0,
      tripLog: cur.tripLog,
    };
    if (st && k) st.set(k, next);
    session.status = '';
    return next;
  }

  // ---------- Watcher State (pcc.mdAddon.watch.<who>) ----------
  function getWatchState(s) {
    const st = store();
    const k = keyFor('watch', s);
    if (!st || !k) return null;
    return st.get(k, null);
  }

  function setWatchState(s, next) {
    const st = store();
    const k = keyFor('watch', s);
    if (!st || !k) return;
    st.set(k, next);
  }

  // ---------- View UI Prefs (pcc.mdAddon.ui.<who>) ----------
  function getUiPrefs(s) {
    const st = store();
    const k = keyFor('ui', s);
    if (!st || !k) return Object.assign({}, UI_DEFAULT);
    const raw = st.get(k, null);
    if (!raw || typeof raw !== 'object') return Object.assign({}, UI_DEFAULT);
    return {
      subPane: ['priority', 'megas', 'dex'].includes(raw.subPane) ? raw.subPane : UI_DEFAULT.subPane,
      megaFilter: typeof raw.megaFilter === 'string' ? raw.megaFilter : UI_DEFAULT.megaFilter,
      dexRegion: typeof raw.dexRegion === 'string' ? raw.dexRegion : UI_DEFAULT.dexRegion,
      showExcluded: Boolean(raw.showExcluded),
    };
  }

  function putUiPrefs(s, patch) {
    const st = store();
    const k = keyFor('ui', s);
    if (!st || !k) return Object.assign({}, UI_DEFAULT);
    const next = Object.assign({}, getUiPrefs(s), patch || {});
    st.set(k, next);
    return next;
  }

  // ---------- Budget & Active Control Helpers ----------
  function resetBudget() {
    session.startedAt = 0;
    session.switches = 0;
  }

  function recordSwitch(now) {
    if (!session.startedAt) session.startedAt = now || Date.now();
    session.switches += 1;
  }

  function budgetStatus(cfg, now) {
    const t = now || Date.now();
    const elapsedMin = session.startedAt > 0 ? (t - session.startedAt) / 60000 : 0;
    const maxMin = Number(cfg?.maxMinutes) || 0;
    const maxSw = Number(cfg?.maxSwitches) || 0;
    const hitTime = maxMin > 0 && session.startedAt > 0 && elapsedMin >= maxMin;
    const hitSwitches = maxSw > 0 && session.switches >= maxSw;
    return {
      elapsedMin,
      switches: session.switches,
      maxMinutes: maxMin,
      maxSwitches: maxSw,
      exceeded: hitTime || hitSwitches,
      reason: hitTime
        ? '已达到单轮最长接管时间（' + maxMin + ' 分钟）'
        : hitSwitches
          ? '已达到单轮最多切换次数（' + maxSw + ' 次）'
          : '',
    };
  }

  function setActiveTarget(target, ch) {
    session.activeTarget = target ? target.id : null;
    session.activeKind = target ? target.kind : '';
    session.activeTargetKey = target
      ? (target.targetKey || target.meta?.key || (target.targetId != null ? String(target.targetId) : (target.id || null)))
      : null;
    session.activeChapter = ch != null ? ch : null;
    session.holding = Boolean(target);
  }

  function clearActiveHold() {
    session.activeTarget = null;
    session.activeKind = '';
    session.activeTargetKey = null;
    session.activeChapter = null;
    session.holding = false;
  }

  function resetBootGuardForTests() {
    bootChecked.clear();
  }

  const api = {
    MODES,
    MAX_ERRORS,
    DEFAULT_FARM_ORDER,
    ACTION_ORDER_KEYS,
    SIDEPANEL_TO_ACTION_KEY,
    DEFAULTS,
    DEFAULT_CFG: DEFAULTS,
    isPinnedOnly,
    hasActiveWork,
    sanitizeCfg,
    normalizeCfg: sanitizeCfg,
    sanitizeFarmOrder,
    sanitizeActionOrder,
    sanitizeDisabledActions,
    who,
    keyFor,
    session,
    resetSession,
    pushLog,
    getCfg,
    putCfg,
    setMode,
    togglePin,
    toggleExclude,
    clearTargetPrefs,
    getSnapshot,
    saveSnapshot,
    updateSnapshot,
    clearSnapshot,
    getBreaker,
    recordSuccess,
    recordError,
    resetBreaker,
    getWatchState,
    setWatchState,
    getUiPrefs,
    putUiPrefs,
    resetBudget,
    recordSwitch,
    budgetStatus,
    setActiveTarget,
    clearActiveHold,
    isStoreReady: () => storeReady,
    resetBootGuardForTests,
  };

  P.mdAddon = P.mdAddon || {};
  P.mdAddon.state = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
