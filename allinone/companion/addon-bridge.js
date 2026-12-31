/* Poke'Catch Unified MV3 — Lite-Addon <-> Companion Bidirectional Bridge & Fluid Panel Resize
 * Loaded right after src/mega-dex-addon/addon-view.js and BEFORE src/main.js.
 * Keeps src/ui.js, src/ui-style.js, and src/mega-dex-addon/* 100% untouched while providing:
 *  1. Bidirectional Pin/Ignore sync (pcgComp.prefs.<who> <-> pcc.mdAddon.cfg.<who>),
 *     keeping pinnedTargets/excludedTargets synced cleanly even while mode === 'off'
 *     WITHOUT ever flipping mode to 'assist' or starting farming, plus atomic startPinnedQueue.
 *  2. Single-authority desktop notification dedup (suppresses redundant pcc-notify
 *     in pollAlerts when pcgComp.alertPrefs.enabled === true while keeping P.ui.toast).
 *  3. Clean 2-button quick-launch bar appended to P.views.megadex
 *     (md-open-sidepanel -> PCG_OPEN_SIDEPANEL, md-open-guide -> PCG_OPEN_GUIDE).
 *  4. User-draggable left-edge + bottom-left corner resize handles & fluid width-class
 *     adaptation (data-wide="md" | "lg" + CSS container queries) for the in-game Lite
 *     Shadow DOM panel, persisted ONLY on user drag in localStorage['pcc.unified.panelSize']
 *     (completely separate from PCC.store.settings; zero writes on boot / mode === 'off').
 */
(function (root) {
  'use strict';

  const P = root.PCC = root.PCC || {};
  if (P.mdAddon && P.mdAddon.bridge && P.mdAddon.bridge.__installed) return;

  const PREFS_PREFIX = 'pcgComp.prefs.';
  const ALERT_PREFS_KEY = 'pcgComp.alertPrefs';
  const AUTO_LINEUP_KEY = 'pcgComp.autoLineup';
  const AUTO_LINEUP_MODE_KEYS = Object.freeze([
    'legend',
    'megaraid',
    'megachapter',
    'candy',
    'bloc',
    'wb',
    'shiny_raid',
    'league',
    'underground',
  ]);
  const ADDON_CFG_PREFIX = 'pcc.mdAddon.cfg.';
  const PANEL_SIZE_KEY = 'pcc.unified.panelSize';
  const RESIZE_STYLE_ID = 'pcc-unified-resize-style';

  const PANEL_MIN_W = 320;
  const PANEL_MAX_W = 960;
  const PANEL_MIN_H = 420;
  const WIDE_MD_BP = 540;
  const WIDE_LG_BP = 780;

  const getState = () => P.mdAddon && P.mdAddon.state;
  const getExec = () => P.mdAddon && P.mdAddon.exec;
  const readSave = () => P.app?.save || (P.save ? P.save.read() : null);

  let syncingFromCompanion = false;
  let syncingToCompanion = false;
  let cachedAlertPrefs;
  let cachedAutoLineupPrefs;
  let companionRevision = 0;
  let resizeInstalledShadow = null;
  let resizeInstalledPanel = null;
  let panelResizeObserver = null;
  let rootHostObserver = null;

  function sanitizeList(raw) {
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

  function normalizePrefs(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const ignoredTargets = sanitizeList(src.ignoredTargets ?? src.excludedTargets);
    const ignoredSet = new Set(ignoredTargets);
    const pinnedTargets = sanitizeList(src.pinnedTargets).filter((x) => !ignoredSet.has(x));
    const actionOrder = sanitizeList(src.actionOrder ?? src.farmOrder);
    const disabledActions = sanitizeList(src.disabledActions);
    return { pinnedTargets, ignoredTargets, actionOrder, disabledActions };
  }

  function normalizeAutoLineupPrefs(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const rawModes = src.modes && typeof src.modes === 'object' ? src.modes : {};
    const modes = {};
    for (const k of AUTO_LINEUP_MODE_KEYS) {
      modes[k] = rawModes[k] !== undefined ? Boolean(rawModes[k]) : true;
    }
    return {
      enabled: src.enabled !== undefined ? Boolean(src.enabled) : true,
      modes,
    };
  }

  function getAutoLineupPrefs() {
    if (cachedAutoLineupPrefs && typeof cachedAutoLineupPrefs === 'object') {
      return normalizeAutoLineupPrefs(cachedAutoLineupPrefs);
    }
    const fromStore = readStoredKey(AUTO_LINEUP_KEY);
    if (fromStore && typeof fromStore === 'object') {
      return normalizeAutoLineupPrefs(fromStore);
    }
    return normalizeAutoLineupPrefs(null);
  }

  function toggleAutoLineup() {
    const cur = getAutoLineupPrefs();
    const next = normalizeAutoLineupPrefs(Object.assign({}, cur, { enabled: !cur.enabled }));
    cachedAutoLineupPrefs = next;

    const area = getChromeStorageLocal();
    if (area && typeof area.set === 'function') {
      try {
        area.set({ [AUTO_LINEUP_KEY]: next }, () => {
          void (root.chrome && root.chrome.runtime && root.chrome.runtime.lastError);
        });
      } catch (e) { /* ignore */ }
    } else if (P.store && typeof P.store.set === 'function') {
      P.store.set(AUTO_LINEUP_KEY, next);
    }

    refreshLiteUi();
    P.ui?.toast?.({
      key: 'md-toggle-autolineup',
      kind: next.enabled ? 'ok' : 'info',
      title: '开战自动选队上阵',
      text: next.enabled
        ? '已开启：点开战斗编队时将自动选择最优阵容上阵（绝不自动点开打）。'
        : '已关闭：战斗编队将保持手动选择，可随时点选按钮手动触发。',
      ttl: 4500,
    });
    return next;
  }

  function sameList(a, b) {
    const x = Array.isArray(a) ? a : [];
    const y = Array.isArray(b) ? b : [];
    return x.length === y.length && x.every((v, i) => String(v) === String(y[i]));
  }

  function getChromeStorageLocal() {
    try {
      return root.chrome && root.chrome.storage && root.chrome.storage.local
        ? root.chrome.storage.local
        : null;
    } catch (e) {
      return null;
    }
  }

  function safeSendMessage(msg, cb) {
    try {
      if (!root.chrome || !root.chrome.runtime || typeof root.chrome.runtime.sendMessage !== 'function') {
        if (typeof cb === 'function') cb({ ok: false, error: 'runtime unavailable' });
        return;
      }
      root.chrome.runtime.sendMessage(msg, (res) => {
        if (root.chrome.runtime && root.chrome.runtime.lastError) {
          if (typeof cb === 'function') cb({ ok: false, error: root.chrome.runtime.lastError.message });
          return;
        }
        if (typeof cb === 'function') cb(res || { ok: false });
      });
    } catch (e) {
      if (typeof cb === 'function') cb({ ok: false, error: String(e) });
    }
  }

  function readStoredKey(key) {
    if (P.store && typeof P.store.get === 'function') {
      return P.store.get(key, undefined);
    }
    return undefined;
  }

  function readWho(s) {
    const State = getState();
    if (!State || !s) return '';
    return State.who(s) || '';
  }

  function refreshLiteUi() {
    if (!P.ui) return;
    if (P.ui.tab === 'megadex' && typeof P.ui.render === 'function') {
      try { P.ui.render(true); } catch (e) { /* ignore */ }
    } else if (typeof P.ui.invalidate === 'function') {
      try { P.ui.invalidate(); } catch (e) { /* ignore */ }
    }
  }

  const NO_FARMABLE_PINS_MSG = '置顶队列中没有可自动刷取的 Mega 石（仅手动提醒或已双毕业项无法自动刷）';
  const AUTO_FARMABLE_MEGA_CATS = new Set(['wild', 'spot', 'chapter_raid', 'raid', 'story_raid']);
  const AUTO_FARMABLE_TASK_KINDS = new Set([
    'mega_wait_pickup',
    'golden_spot',
    'chapter_mega_raid',
    'timed_wild_mega',
    'wild_mega_base',
    'roamer_hunt',
    'timed_missing_dex',
    'rare_missing_dex',
  ]);

  function isSaveLike(obj) {
    return Boolean(obj && typeof obj === 'object' && (obj.trainer || Array.isArray(obj.mons) || obj.adv));
  }

  function resolveSaveAndOpts(a, b) {
    if (isSaveLike(a)) {
      return { save: a, opts: b && typeof b === 'object' ? b : {} };
    }
    const opts = a && typeof a === 'object' ? a : {};
    return { save: isSaveLike(opts.save) ? opts.save : readSave(), opts };
  }

  function expectsSaveFirstArg(fn) {
    if (typeof fn !== 'function') return false;
    if (fn.length >= 2) return true;
    try {
      const head = Function.prototype.toString.call(fn).slice(0, 200);
      const openIdx = head.indexOf('(');
      const arrowIdx = head.indexOf('=>');
      if (openIdx < 0 || (arrowIdx >= 0 && arrowIdx < openIdx)) return false;
      let depth = 0;
      for (let i = openIdx + 1; i < head.length; i++) {
        const ch = head[i];
        if (ch === '(' || ch === '{' || ch === '[') depth++;
        else if (ch === ')' || ch === '}' || ch === ']') {
          if (ch === ')' && depth === 0) return false;
          depth = Math.max(0, depth - 1);
        } else if (ch === ',' && depth === 0) {
          return true;
        }
      }
    } catch (e) { /* ignore */ }
    return false;
  }

  function invokeExecWithCompat(fn, save, opts) {
    if (typeof fn !== 'function') return undefined;
    const payload = opts && typeof opts === 'object' ? opts : {};
    if (expectsSaveFirstArg(fn)) {
      return fn(save, payload);
    }
    return fn(Object.assign({ save }, payload));
  }

  function fallbackClassifyPinnedTargets(plan, save, cfg) {
    const pinned = sanitizeList(cfg && cfg.pinnedTargets);
    const excluded = new Set(sanitizeList(cfg && cfg.excludedTargets));
    const activePins = pinned.filter((k) => !excluded.has(k));
    const farmShiny = !cfg || cfg.farmShinyMega !== false;
    const items = [];
    const megasList = Array.isArray(plan && plan.megas && plan.megas.items)
      ? plan.megas.items
      : (Array.isArray(plan && plan.allMissingMegas) ? plan.allMissingMegas : []);
    const tasksList = Array.isArray(plan && plan.tasks) ? plan.tasks : [];
    const sess = getState()?.session || {};
    const activeTargetKey = sess.activeTargetKey || null;

    let autoFarmable = 0;
    let runnableNow = 0;
    let waiting = 0;
    let completed = 0;
    let manualOnly = 0;
    let activeKey = null;
    let activeLabel = '';
    let waitingReason = '';

    for (let i = 0; i < activePins.length; i++) {
      const key = activePins[i];
      const rank = i + 1;
      const mega =
        (plan && plan.megas && plan.megas.byKey && plan.megas.byKey[key]) ||
        megasList.find((m) => m && (String(m.key || '') === key || String(m.megaId ?? '') === key)) ||
        null;
      if (mega) {
        const cat = String(mega.category || '');
        const isFarmable = !mega.isLegendRaid && AUTO_FARMABLE_MEGA_CATS.has(cat);
        if (!isFarmable) {
          manualOnly += 1;
          items.push({ key, rank, kind: cat || 'manual', farmable: false, status: 'manual', reason: mega.availabilityLabel || '仅手动提醒' });
          continue;
        }
        autoFarmable += 1;
        const isShinyOnlyRaid = Boolean(
          mega.shinyOnlyRaid ||
          (mega.extra && mega.extra.shinyOnlyRaid) ||
          cat === 'story_raid' ||
          String(mega.key || key) === 'lucarionite'
        );
        const satisfied = isShinyOnlyRaid
          ? Boolean(mega.shinyOwned)
          : (mega.status === 'done' || (Boolean(mega.normalOwned) && (!farmShiny || Boolean(mega.shinyOwned))));
        if (satisfied) {
          completed += 1;
          const bothDone = Boolean(mega.normalOwned && mega.shinyOwned);
          const doneReason = bothDone
            ? '已双毕业'
            : (isShinyOnlyRaid ? '异色石已获得' : '已完成普通石');
          items.push({ key, rank, kind: cat, farmable: true, status: 'completed', reason: doneReason });
          continue;
        }
        const matchTask = tasksList.find((t) =>
          t && !t.advisoryOnly && t.autoAllowed !== false && AUTO_FARMABLE_TASK_KINDS.has(t.kind) &&
          (String(t.targetKey || '') === key || String(t.meta?.key || '') === key ||
            (Array.isArray(t.meta?.wildMegaKeys) && t.meta.wildMegaKeys.map(String).includes(key)))
        );
        const isRunningItem = Boolean(activeTargetKey && String(activeTargetKey) === key && sess.holding);
        if (isRunningItem) {
          runnableNow += 1;
          activeKey = key;
          activeLabel = mega.name || mega.stoneName || key;
          items.push({ key, rank, kind: matchTask ? matchTask.kind : cat, farmable: true, status: 'running', reason: '刷取中' });
        } else if (matchTask || mega.pendingPickup || mega.windowOpenNow === true) {
          runnableNow += 1;
          items.push({ key, rank, kind: matchTask ? matchTask.kind : cat, farmable: true, status: 'runnable', reason: '可立即刷' });
        } else {
          waiting += 1;
          const reason = mega.cooldownLeft > 0
            ? '据点冷却剩 ' + mega.cooldownLeft + ' 战'
            : (mega.availabilityLabel || '等待窗口开放');
          if (!waitingReason) waitingReason = '等待 #' + rank + ' ' + (mega.name || key) + '（' + reason + '）';
          items.push({ key, rank, kind: cat, farmable: true, status: 'waiting', reason });
        }
        continue;
      }

      const task = tasksList.find((t) =>
        t && (String(t.id || '') === key || String(t.targetKey || '') === key || String(t.targetId ?? '') === key)
      ) || null;
      if (task && !task.advisoryOnly && task.autoAllowed !== false && AUTO_FARMABLE_TASK_KINDS.has(task.kind)) {
        autoFarmable += 1;
        runnableNow += 1;
        const isRunningItem = Boolean(sess.activeTarget && String(sess.activeTarget) === String(task.id) && sess.holding);
        if (isRunningItem) {
          activeKey = key;
          activeLabel = task.title || key;
        }
        items.push({ key, rank, kind: task.kind, farmable: true, status: isRunningItem ? 'running' : 'runnable', reason: isRunningItem ? '刷取中' : '可立即刷' });
      } else {
        manualOnly += 1;
        items.push({ key, rank, kind: task ? task.kind : 'manual', farmable: false, status: 'manual', reason: '仅手动提醒' });
      }
    }

    return {
      total: activePins.length,
      autoFarmable,
      runnableNow,
      waiting,
      completed,
      manualOnly,
      activeKey,
      activeLabel,
      waitingReason,
      allCompleted: autoFarmable > 0 && completed === autoFarmable,
      items,
    };
  }

  function getPinnedSummary(s, cfgOverride) {
    const State = getState();
    const Exec = getExec();
    const curSave = s || readSave();
    const cfg = cfgOverride || (curSave && State && typeof State.getCfg === 'function' ? State.getCfg(curSave) : null);
    if (!curSave || !cfg) return null;
    const nowMs = P.now ? P.now() : Date.now();
    const extraCtx = {
      prefs: {
        pinnedTargets: sanitizeList(cfg.pinnedTargets),
        ignoredTargets: sanitizeList(cfg.excludedTargets),
      },
    };
    let plan = null;
    try {
      if (Exec && typeof Exec.getPlan === 'function') {
        plan = Exec.getPlan(curSave, nowMs, undefined, extraCtx);
      } else if (root.MegaDexPlanner && typeof root.MegaDexPlanner.buildPriorityPlan === 'function') {
        const ctx = Exec && typeof Exec.buildPlannerContext === 'function'
          ? Exec.buildPlannerContext(curSave, nowMs, extraCtx)
          : Object.assign({ now: nowMs }, extraCtx);
        plan = root.MegaDexPlanner.buildPriorityPlan(curSave, ctx);
      }
    } catch (e) {
      plan = null;
    }
    if (Exec && typeof Exec.classifyPinnedTargets === 'function') {
      try {
        return Exec.classifyPinnedTargets(plan, curSave, cfg);
      } catch (e) { /* fall back */ }
    }
    if (plan) {
      return fallbackClassifyPinnedTargets(plan, curSave, cfg);
    }
    return null;
  }

  function getRuntimeSnapshot(s) {
    const State = getState();
    const Exec = getExec();
    const curSave = s || readSave();
    if (!State) return null;
    const nowMs = P.now ? P.now() : Date.now();
    const who = curSave && typeof State.who === 'function' ? State.who(curSave) : '';
    const cfg = curSave && typeof State.getCfg === 'function' ? State.getCfg(curSave) : null;
    const breaker = curSave && typeof State.getBreaker === 'function' ? State.getBreaker(curSave) : null;
    const snap = curSave && typeof State.getSnapshot === 'function' ? State.getSnapshot(curSave) : null;
    const sess = State.session || {};
    const budget = cfg && typeof State.budgetStatus === 'function' ? State.budgetStatus(cfg, nowMs) : null;
    const pilotActive = Boolean(P.pilot && P.pilot.state && P.pilot.state.active);
    const pilotBusy = Boolean(P.pilot && P.pilot.state && P.pilot.state.busy);
    const pilotStatus = (P.pilot && P.pilot.state && P.pilot.state.status) || '';
    const standaloneActive = Boolean(Exec && typeof Exec.isStandaloneRunning === 'function' && Exec.isStandaloneRunning());
    const running = Boolean(pilotActive || standaloneActive);
    const paused = Boolean(sess && sess.paused);
    const pinnedOnly = cfg
      ? (typeof State.isPinnedOnly === 'function' ? State.isPinnedOnly(cfg) : cfg.pinnedOnly !== false)
      : true;
    const pinnedSummary = curSave && cfg ? getPinnedSummary(curSave, cfg) : null;
    return {
      online: true,
      hasSave: Boolean(curSave),
      who,
      mode: cfg ? cfg.mode : 'off',
      pinnedOnly,
      pinnedSummary,
      cfg,
      breaker,
      snapshot: snap
        ? {
            owner: snap.owner || who,
            chapter: Number.isInteger(snap.chapter) ? snap.chapter : 0,
            chapterName:
              (P.data && P.data.chapterNames && P.data.chapterNames[snap.chapter]) ||
              '第 ' + ((snap.chapter || 0) + 1) + ' 章',
            teamCount: Array.isArray(snap.team) ? snap.team.length : 0,
            hadAutoUp: Boolean(snap.hadAutoUp),
            targetKey: snap.targetKey || null,
            targetKind: snap.targetKind || null,
            at: Number(snap.at) || 0,
          }
        : null,
      session: {
        owner: sess.owner || who || '',
        startedAt: Number(sess.startedAt) || 0,
        switches: Number(sess.switches) || 0,
        activeTarget: sess.activeTarget || null,
        activeKind: sess.activeKind || '',
        activeTargetKey: sess.activeTargetKey || null,
        activeChapter: sess.activeChapter != null ? sess.activeChapter : null,
        holding: Boolean(sess.holding),
        pendingRestore: Boolean(sess.pendingRestore),
        bootPausedFromAssist: Boolean(sess.bootPausedFromAssist),
        status: sess.status || '',
        log: Array.isArray(sess.log) ? sess.log.slice(0, 12) : [],
      },
      budget: budget
        ? {
            elapsedMin: Math.floor(Number(budget.elapsedMin) || 0),
            switches: Number(budget.switches) || 0,
            exceeded: Boolean(budget.exceeded),
            reason: budget.reason || '',
          }
        : { elapsedMin: 0, switches: 0, exceeded: false, reason: '' },
      pilotActive,
      pilotBusy,
      pilotStatus,
      standaloneActive,
      running,
      paused,
      holding: Boolean(sess.holding),
      activeTarget: sess.activeTarget || null,
      switches: budget ? Number(budget.switches) || 0 : Number(sess.switches) || 0,
      elapsedMin: budget ? Math.floor(Number(budget.elapsedMin) || 0) : 0,
      status: sess.status || '',
      updatedAt: Date.now(),
    };
  }

  // =========================================================================
  // 1. Bidirectional Pin / Ignore Sync (safe even while mode === 'off':
  //    syncs pinnedTargets/excludedTargets without flipping mode or starting)
  // =========================================================================
  function syncFromCompanion(s, rawPrefs) {
    if (syncingToCompanion) return false;
    const State = getState();
    const curSave = s || readSave();
    if (!State || !curSave) return false;

    const w = readWho(curSave);
    if (!w) return false;

    const cfg = State.getCfg(curSave);
    if (!cfg) return false;

    const source = rawPrefs !== undefined ? rawPrefs : readStoredKey(PREFS_PREFIX + w);
    if (!source || typeof source !== 'object') return false;

    const norm = normalizePrefs(source);
    const pinsSame = sameList(cfg.pinnedTargets, norm.pinnedTargets);
    const exclSame = sameList(cfg.excludedTargets, norm.ignoredTargets);

    // When mode === 'off', ONLY sync pinnedTargets & excludedTargets (when changed)
    // and NEVER flip mode to 'assist', touch resumeAfterReload, or start farming!
    if (cfg.mode === 'off') {
      if (pinsSame && exclSame) {
        return false;
      }
      syncingFromCompanion = true;
      try {
        State.putCfg(curSave, {
          pinnedTargets: norm.pinnedTargets,
          excludedTargets: norm.ignoredTargets,
        });
      } finally {
        syncingFromCompanion = false;
      }
      refreshLiteUi();
      return true;
    }

    const hasActionOrder = norm.actionOrder.length > 0;
    const hasDisabledProp = Object.prototype.hasOwnProperty.call(source, 'disabledActions');
    const nextFarmOrder = hasActionOrder && typeof State.sanitizeFarmOrder === 'function'
      ? State.sanitizeFarmOrder(norm.actionOrder)
      : null;
    const nextActionOrder = hasActionOrder && typeof State.sanitizeActionOrder === 'function'
      ? State.sanitizeActionOrder(norm.actionOrder)
      : norm.actionOrder;
    const nextDisabledActions = typeof State.sanitizeDisabledActions === 'function'
      ? State.sanitizeDisabledActions(norm.disabledActions)
      : norm.disabledActions;
    const actionSame = !hasActionOrder || (
      sameList(cfg.actionOrder, nextActionOrder) &&
      (!nextFarmOrder || sameList(cfg.farmOrder, nextFarmOrder))
    );
    const disabledSame = !hasDisabledProp || sameList(cfg.disabledActions, nextDisabledActions);
    if (pinsSame && exclSame && actionSame && disabledSame) {
      return false;
    }

    syncingFromCompanion = true;
    try {
      const patch = {
        pinnedTargets: norm.pinnedTargets,
        excludedTargets: norm.ignoredTargets,
      };
      if (hasActionOrder) {
        patch.actionOrder = nextActionOrder;
        if (nextFarmOrder) patch.farmOrder = nextFarmOrder;
      }
      if (hasDisabledProp) {
        patch.disabledActions = nextDisabledActions;
      }
      State.putCfg(curSave, patch);
    } finally {
      syncingFromCompanion = false;
    }
    refreshLiteUi();
    return true;
  }

  function syncPinnedTargets(a, b) {
    const State = getState();
    const Exec = getExec();
    const { save: curSave, opts } = resolveSaveAndOpts(a, b);
    if (!State || !curSave) {
      return { ok: false, error: '当前游戏页尚未加载有效存档' };
    }
    const curCfg = State.getCfg(curSave);
    const hasExcl =
      Object.prototype.hasOwnProperty.call(opts, 'excludedTargets') ||
      Object.prototype.hasOwnProperty.call(opts, 'ignoredTargets');
    const excludedTargets = sanitizeList(
      hasExcl ? (opts.excludedTargets ?? opts.ignoredTargets) : curCfg.excludedTargets
    );
    const exclSet = new Set(excludedTargets);
    const hasPins = Object.prototype.hasOwnProperty.call(opts, 'pinnedTargets');
    const pinnedTargets = sanitizeList(hasPins ? opts.pinnedTargets : curCfg.pinnedTargets).filter(
      (x) => !exclSet.has(x)
    );

    syncingFromCompanion = true;
    let nextCfg = curCfg;
    let execRes = null;
    let usedExecSync = false;
    try {
      if (Exec && typeof Exec.syncPinnedTargets === 'function') {
        execRes = invokeExecWithCompat(Exec.syncPinnedTargets, curSave, { pinnedTargets, excludedTargets });
        usedExecSync = true;
        nextCfg = State.getCfg(curSave);
      } else {
        nextCfg = State.putCfg(curSave, { pinnedTargets, excludedTargets });
      }
    } finally {
      syncingFromCompanion = false;
    }

    if (
      !usedExecSync &&
      opts.retick !== false &&
      nextCfg &&
      nextCfg.mode === 'assist' &&
      Exec &&
      typeof Exec.isStandaloneRunning === 'function' &&
      Exec.isStandaloneRunning() &&
      !(typeof Exec.isStandaloneBusy === 'function' && Exec.isStandaloneBusy()) &&
      typeof Exec.runOnceNow === 'function'
    ) {
      Promise.resolve(Exec.runOnceNow(curSave)).catch(() => {});
    }

    refreshLiteUi();
    return {
      ok: true,
      cfg: nextCfg,
      usedExecSync,
      execResult: execRes,
      runtime: getRuntimeSnapshot(curSave),
    };
  }

  async function startPinnedQueue(a, b) {
    const State = getState();
    const Exec = getExec();
    const { save: curSave, opts } = resolveSaveAndOpts(a, b);
    if (!State || !Exec || !curSave) {
      return { ok: false, error: '当前游戏页尚未加载有效存档' };
    }

    const w = readWho(curSave);
    const curCfg = State.getCfg(curSave);
    const compPrefs = w ? readStoredKey(PREFS_PREFIX + w) : null;
    const compNorm = compPrefs && typeof compPrefs === 'object' ? normalizePrefs(compPrefs) : null;

    const hasExcl =
      Object.prototype.hasOwnProperty.call(opts, 'excludedTargets') ||
      Object.prototype.hasOwnProperty.call(opts, 'ignoredTargets');
    const excludedTargets = sanitizeList(
      hasExcl
        ? (opts.excludedTargets ?? opts.ignoredTargets)
        : (compNorm ? compNorm.ignoredTargets : curCfg.excludedTargets)
    );
    const exclSet = new Set(excludedTargets);
    const hasPins = Object.prototype.hasOwnProperty.call(opts, 'pinnedTargets');
    const pinnedTargets = sanitizeList(
      hasPins
        ? opts.pinnedTargets
        : (compNorm ? compNorm.pinnedTargets : curCfg.pinnedTargets)
    ).filter((x) => !exclSet.has(x));

    // Build atomic patch & preview config for pre-start validation
    const atomicPatch = {
      pinnedTargets,
      excludedTargets,
      pinnedOnly: true,
      autoCooldownBurn: false,
      mode: 'assist',
      resumeAfterReload: true,
    };
    if (typeof opts.farmShinyMega === 'boolean') {
      atomicPatch.farmShinyMega = opts.farmShinyMega;
    }
    if (typeof opts.autoRestartAfterRange === 'boolean') {
      atomicPatch.autoRestartAfterRange = opts.autoRestartAfterRange;
      atomicPatch.cutoffReset = opts.autoRestartAfterRange;
    } else if (typeof opts.cutoffReset === 'boolean') {
      atomicPatch.cutoffReset = opts.cutoffReset;
      atomicPatch.autoRestartAfterRange = opts.cutoffReset;
    }

    const previewCfg = Object.assign({}, curCfg, atomicPatch);
    const summary = getPinnedSummary(curSave, previewCfg);
    const hasFarmable =
      pinnedTargets.length > 0 &&
      (!summary || (summary.autoFarmable > 0 && !summary.allCompleted && (summary.autoFarmable - (summary.completed || 0)) > 0));
    if (!hasFarmable) {
      return {
        ok: false,
        code: 'NO_FARMABLE_PINS',
        error: NO_FARMABLE_PINS_MSG,
        runtime: getRuntimeSnapshot(curSave),
      };
    }

    const breaker = typeof State.getBreaker === 'function' ? State.getBreaker(curSave) : null;
    if (breaker && breaker.tripped) {
      return {
        ok: false,
        error: '已触发异常熔断，请先解除熔断状态',
        runtime: getRuntimeSnapshot(curSave),
      };
    }

    let execRes = null;
    if (typeof Exec.startPinnedQueue === 'function') {
      const execOpts = Object.assign({}, opts, {
        pinnedTargets,
        excludedTargets,
      });
      if (typeof atomicPatch.farmShinyMega === 'boolean') {
        execOpts.farmShinyMega = atomicPatch.farmShinyMega;
      }
      if (typeof atomicPatch.autoRestartAfterRange === 'boolean') {
        execOpts.autoRestartAfterRange = atomicPatch.autoRestartAfterRange;
        execOpts.cutoffReset = atomicPatch.cutoffReset;
      }
      // Delegate directly to Exec.startPinnedQueue (single atomic State.putCfg + controlled tick; no double putCfg)
      let execPromise;
      syncingFromCompanion = true;
      try {
        execPromise = invokeExecWithCompat(Exec.startPinnedQueue, curSave, execOpts);
      } finally {
        syncingFromCompanion = false;
      }
      execRes = await execPromise;
      if (execRes && execRes.ok === false) {
        refreshLiteUi();
        return {
          ok: false,
          code: execRes.code,
          error: String(execRes.error || execRes.why || '未能启动置顶队列刷取'),
          runtime: getRuntimeSnapshot(curSave),
        };
      }
    } else {
      // Fallback when Exec.startPinnedQueue is absent: write pinnedTargets, excludedTargets,
      // pinnedOnly, autoCooldownBurn, mode, resumeAfterReload atomically in ONE putCfg BEFORE
      // starting standalone so there is ZERO async storage.get race!
      const prevMode = curCfg ? curCfg.mode : 'off';
      const prevResume = Boolean(curCfg && curCfg.resumeAfterReload);
      syncingFromCompanion = true;
      try {
        State.putCfg(curSave, atomicPatch);
      } finally {
        syncingFromCompanion = false;
      }
      const alreadyRunning = typeof Exec.isStandaloneRunning === 'function' && Exec.isStandaloneRunning();
      const started = alreadyRunning || (typeof Exec.startStandalone === 'function' ? Exec.startStandalone(curSave) : false);
      if (!started) {
        if (prevMode !== 'assist') {
          syncingFromCompanion = true;
          try {
            State.putCfg(curSave, { mode: prevMode, resumeAfterReload: prevResume });
          } finally {
            syncingFromCompanion = false;
          }
        }
        refreshLiteUi();
        return {
          ok: false,
          error: (State.session && State.session.status) || '未能启动置顶队列刷取',
          runtime: getRuntimeSnapshot(curSave),
        };
      }
      if (typeof Exec.runOnceNow === 'function') {
        execRes = await Exec.runOnceNow(curSave);
      }
    }

    refreshLiteUi();
    return {
      ok: true,
      result: execRes,
      runtime: getRuntimeSnapshot(curSave),
    };
  }

  async function stopPinnedQueue(a, b) {
    const State = getState();
    const Exec = getExec();
    const { save: curSave, opts } = resolveSaveAndOpts(a, b);
    if (!State || !curSave) {
      return { ok: false, error: '当前游戏页尚未加载有效存档' };
    }

    const reason = typeof opts.reason === 'string' && opts.reason.trim() ? opts.reason.trim() : '';
    if (Exec && typeof Exec.stopPinnedQueue === 'function') {
      await invokeExecWithCompat(Exec.stopPinnedQueue, curSave, {
        restoreSnapshot: Boolean(opts.restoreSnapshot),
        reason,
      });
    } else {
      if (Exec && typeof Exec.stopStandalone === 'function') {
        Exec.stopStandalone({ persistOff: true, pause: false, reason });
      }
      State.putCfg(curSave, { mode: 'off', resumeAfterReload: false });
    }

    // Defensive persistence check: ensure mode === 'off' and resumeAfterReload === false
    const afterCfg = State.getCfg(curSave);
    if (afterCfg && (afterCfg.mode !== 'off' || afterCfg.resumeAfterReload !== false)) {
      State.putCfg(curSave, { mode: 'off', resumeAfterReload: false });
    }

    let restored = null;
    if (opts.restoreSnapshot === true && Exec && typeof Exec.requestRestoreSnapshot === 'function') {
      const snap = typeof State.getSnapshot === 'function' ? State.getSnapshot(curSave) : null;
      if (snap) {
        restored = await Exec.requestRestoreSnapshot(curSave);
      }
    }

    refreshLiteUi();
    return {
      ok: true,
      restored,
      runtime: getRuntimeSnapshot(curSave),
    };
  }

  function syncToCompanion(s, cfgOverride) {
    if (syncingFromCompanion) return false;
    const State = getState();
    const curSave = s || readSave();
    if (!State || !curSave) return false;

    const w = readWho(curSave);
    if (!w) return false;

    const cfg = cfgOverride || State.getCfg(curSave);
    if (!cfg || cfg.mode === 'off') return false;

    const compKey = PREFS_PREFIX + w;
    const existingRaw = readStoredKey(compKey);
    const existingNorm = existingRaw && typeof existingRaw === 'object' ? normalizePrefs(existingRaw) : null;
    const effectiveActionOrder = existingNorm && existingNorm.actionOrder.length > 0
      ? existingNorm.actionOrder
      : sanitizeList(
          Array.isArray(cfg.actionOrder) && cfg.actionOrder.length > 0 ? cfg.actionOrder : cfg.farmOrder
        );
    const effectiveDisabledActions = existingNorm && existingRaw && Object.prototype.hasOwnProperty.call(existingRaw, 'disabledActions')
      ? existingNorm.disabledActions
      : sanitizeList(cfg.disabledActions);
    const nextPrefs = {
      pinnedTargets: sanitizeList(cfg.pinnedTargets),
      ignoredTargets: sanitizeList(cfg.excludedTargets),
      actionOrder: effectiveActionOrder,
      disabledActions: effectiveDisabledActions,
      updatedAt: Date.now(),
    };

    if (existingNorm) {
      if (
        sameList(existingNorm.pinnedTargets, nextPrefs.pinnedTargets) &&
        sameList(existingNorm.ignoredTargets, nextPrefs.ignoredTargets) &&
        sameList(existingNorm.actionOrder, nextPrefs.actionOrder) &&
        sameList(existingNorm.disabledActions, nextPrefs.disabledActions)
      ) {
        return false;
      }
    }

    syncingToCompanion = true;
    try {
      const area = getChromeStorageLocal();
      if (area && typeof area.set === 'function') {
        area.set({ [compKey]: nextPrefs }, () => {
          void (root.chrome && root.chrome.runtime && root.chrome.runtime.lastError);
        });
      } else if (P.store && typeof P.store.set === 'function') {
        P.store.set(compKey, nextPrefs);
      }
      safeSendMessage({
        type: 'PCG_SET_USER_PREFS',
        payload: {
          who: w,
          fromGameBridge: true,
          prefs: {
            pinnedTargets: nextPrefs.pinnedTargets,
            ignoredTargets: nextPrefs.ignoredTargets,
            actionOrder: nextPrefs.actionOrder,
            disabledActions: nextPrefs.disabledActions,
          },
        },
      });
    } finally {
      syncingToCompanion = false;
    }
    return true;
  }

  function wrapStatePrefMethods() {
    const State = getState();
    if (!State) return;

    for (const fnName of ['togglePin', 'toggleExclude', 'clearTargetPrefs']) {
      const orig = State[fnName];
      if (typeof orig !== 'function') continue;
      State[fnName] = function (s) {
        const before = State.getCfg(s);
        const next = orig.apply(this, arguments);
        if (!syncingFromCompanion && before && before.mode !== 'off' && next && next.mode !== 'off') {
          const changed =
            !sameList(before.pinnedTargets, next.pinnedTargets) ||
            !sameList(before.excludedTargets, next.excludedTargets);
          if (changed) {
            syncToCompanion(s, next);
          }
        }
        return next;
      };
    }

    function pullCompanionPrefsIfLeavingOff(s, prev, next, explicitPatch) {
      if (prev && prev.mode === 'off' && next && next.mode !== 'off') {
        const p = explicitPatch && typeof explicitPatch === 'object' ? explicitPatch : null;
        // If caller atomically provided pinnedTargets/excludedTargets (e.g. startPinnedQueue),
        // NEVER kick off a delayed/stale storage.get that could race or clobber them!
        if (
          p &&
          (Object.prototype.hasOwnProperty.call(p, 'pinnedTargets') ||
            Object.prototype.hasOwnProperty.call(p, 'excludedTargets'))
        ) {
          return;
        }
        const w = readWho(s);
        if (w) {
          const existingComp = readStoredKey(PREFS_PREFIX + w);
          if (existingComp && typeof existingComp === 'object') {
            syncFromCompanion(s, existingComp);
          } else {
            const area = getChromeStorageLocal();
            if (area && typeof area.get === 'function') {
              try {
                const revision = companionRevision;
                area.get([PREFS_PREFIX + w], (res) => {
                  if (revision === companionRevision && readWho(readSave()) === w && res && res[PREFS_PREFIX + w]) {
                    syncFromCompanion(s, res[PREFS_PREFIX + w]);
                  }
                });
              } catch (e) { /* ignore */ }
            }
          }
        }
      }
    }

    const origPutCfg = State.putCfg;
    if (typeof origPutCfg === 'function') {
      State.putCfg = function (s, patch) {
        const prev = State.getCfg(s);
        const next = origPutCfg.apply(this, arguments);
        pullCompanionPrefsIfLeavingOff(s, prev, next, patch);
        if (!syncingFromCompanion && prev && prev.mode !== 'off' && next && next.mode !== 'off' && patch && typeof patch === 'object') {
          const prefsChanged =
            !sameList(prev.pinnedTargets, next.pinnedTargets) ||
            !sameList(prev.excludedTargets, next.excludedTargets) ||
            !sameList(prev.farmOrder, next.farmOrder) ||
            !sameList(prev.actionOrder, next.actionOrder);
          if (prefsChanged) {
            syncToCompanion(s, next);
          }
        }
        return next;
      };
    }

    const origSetMode = State.setMode;
    if (typeof origSetMode === 'function') {
      State.setMode = function (s, mode) {
        const prev = State.getCfg(s);
        const next = origSetMode.apply(this, arguments);
        // When transitioning out of 'off' into 'guide' or 'assist', pull authoritative pcgComp.prefs.<who>
        pullCompanionPrefsIfLeavingOff(s, prev, next);
        return next;
      };
    }
  }

  // =========================================================================
  // 2. Single-Authority Desktop Notification Dedup (wrap exec.pollAlerts)
  // =========================================================================
  function isCompanionAlertsEnabled() {
    const fromStore = readStoredKey(ALERT_PREFS_KEY);
    if (fromStore && typeof fromStore === 'object') {
      return fromStore.enabled === true;
    }
    return Boolean(cachedAlertPrefs && cachedAlertPrefs.enabled === true);
  }

  function wrapPollAlerts() {
    const exec = getExec();
    if (!exec || typeof exec.pollAlerts !== 'function') return;
    const origPollAlerts = exec.pollAlerts;

    exec.pollAlerts = function (s, now, liveWorld) {
      if (!isCompanionAlertsEnabled()) {
        return origPollAlerts.apply(this, arguments);
      }

      // Companion background service worker owns desktop alerts: keep P.ui.toast firing,
      // suppress ONLY redundant 'pcc-notify' desktop notifications without touching P.store.settings!
      const rt = root.chrome && root.chrome.runtime;
      const origSend = rt && typeof rt.sendMessage === 'function' ? rt.sendMessage : null;
      let patchedSend = false;
      if (origSend) {
        try {
          rt.sendMessage = function (msg, cb) {
            if (msg && msg.type === 'pcc-notify') {
              if (typeof cb === 'function') {
                try { cb({ ok: true, suppressedByCompanion: true }); } catch (e) { /* ignore */ }
              }
              return;
            }
            return origSend.apply(this, arguments);
          };
          patchedSend = rt.sendMessage !== origSend;
        } catch (e) {
          patchedSend = false;
        }
      }

      if (patchedSend) {
        try {
          return origPollAlerts.apply(this, arguments);
        } finally {
          try { rt.sendMessage = origSend; } catch (e) { /* ignore */ }
        }
      }

      // Fallback when chrome.runtime.sendMessage is non-writable: temporarily mask P.store.extension
      // (a runtime flag on P.store, NEVER touching P.store.settings) for this synchronous call only.
      const hasStore = Boolean(P.store && Object.prototype.hasOwnProperty.call(P.store, 'extension'));
      const prevExt = hasStore ? P.store.extension : undefined;
      if (hasStore) P.store.extension = false;
      try {
        return origPollAlerts.apply(this, arguments);
      } finally {
        if (hasStore) P.store.extension = prevExt;
      }
    };
  }

  // =========================================================================
  // 3. Auto-Lineup Switch + Quick-Launch 2-Button Bar in Lite 'megadex' Tab (zero .line usage!)
  // =========================================================================
  function renderAutoLineupSwitchCard() {
    const prefs = getAutoLineupPrefs();
    const enabled = Boolean(prefs.enabled);
    const enabledModes = AUTO_LINEUP_MODE_KEYS.filter((k) => prefs.modes[k]).length;
    const btnCls = enabled ? 'btn small main' : 'btn small';
    const btnLabel = enabled ? '已开启 (' + enabledModes + '/' + AUTO_LINEUP_MODE_KEYS.length + ')' : '已关闭 · 仅手动';
    return '<div class="card md-bridge-autolineup" data-md-bridge="auto-lineup">' +
      '<div class="md-row" style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
        '<span style="flex:1;min-width:0;font-size:12px">开战自动选队上阵（点开战斗即自动上阵最优队，不自动开打）</span>' +
        '<span style="flex:none;white-space:nowrap">' +
          '<button type="button" class="' + btnCls + '" data-act="md-toggle-autolineup" aria-pressed="' + (enabled ? 'true' : 'false') + '">' + btnLabel + '</button>' +
        '</span>' +
      '</div></div>';
  }

  function renderQuickLaunchCard() {
    return '<div class="card md-bridge-launch" data-md-bridge="quick-launch">' +
      '<div class="title"><span>全能侧边栏与预测工作台</span><span class="sp"></span><span class="tag info">一键直达</span></div>' +
      '<div class="meta">实时同步当前存档与置顶/排除偏好，支持侧边栏常驻或全屏深度配队与 8h 离线预测。</div>' +
      '<div class="acts">' +
        '<button type="button" class="btn small main" data-act="md-open-sidepanel">打开全能侧边栏</button>' +
        '<button type="button" class="btn small" data-act="md-open-guide">打开预测与攻略工作台 ↗</button>' +
      '</div></div>';
  }

  function wrapMegaDexView() {
    if (!P.views || typeof P.views.megadex !== 'function') return;
    const origView = P.views.megadex;
    const wrappedView = function () {
      const baseHtml = origView.apply(this, arguments);
      if (typeof baseHtml !== 'string') {
        return baseHtml;
      }
      let out = baseHtml;
      if (!out.includes('data-md-bridge="auto-lineup"')) {
        out += renderAutoLineupSwitchCard();
      }
      if (!out.includes('data-md-bridge="quick-launch"')) {
        out += renderQuickLaunchCard();
      }
      return out;
    };
    P.views.megadex = wrappedView;
    if (P.mdAddon && P.mdAddon.view) {
      P.mdAddon.view.render = wrappedView;
    }

    if (P.ui && P.ui.actions) {
      if (!P.ui.actions['md-toggle-autolineup']) {
        P.ui.actions['md-toggle-autolineup'] = () => {
          toggleAutoLineup();
        };
      }
      if (!P.ui.actions['md-open-sidepanel']) {
        P.ui.actions['md-open-sidepanel'] = () => {
          safeSendMessage({ type: 'PCG_OPEN_SIDEPANEL' }, (res) => {
            if (!res || !res.ok) {
              P.ui?.toast?.({
                key: 'md-open-sp',
                kind: 'info',
                title: '打开伴侣侧边栏',
                text: '请点击浏览器右上角 PokeCatch 图标即可呼出全能侧边栏。',
                ttl: 6000,
              });
            }
          });
        };
      }
      if (!P.ui.actions['md-open-guide']) {
        P.ui.actions['md-open-guide'] = (d) => {
          const route = d && d.route ? String(d.route) : '';
          safeSendMessage({ type: 'PCG_OPEN_GUIDE', route }, (res) => {
            if (!res || !res.ok) {
              P.ui?.toast?.({
                key: 'md-open-guide',
                kind: 'warn',
                title: '未能打开攻略工作台',
                text: (res && res.error) ? String(res.error) : '请确认扩展后台运行正常后重试。',
                ttl: 5000,
              });
            }
          });
        };
      }
    }
  }

  // =========================================================================
  // 4. User-Draggable Resize + Fluid Width-Class Adaptation for Lite Panel
  //    (ZERO edits to src/ui.js / src/ui-style.js, ZERO PCC.store.settings
  //     writes, ZERO localStorage writes on boot or mode === 'off'!)
  // =========================================================================
  const UNIFIED_RESIZE_CSS = `
/* Poke'Catch Unified — Suppress in-page Lite floating launcher/drawer (Side Panel is the unified UI) */
:host,
.root,
.root > .launcher,
.root > .panel,
.root > .restore,
.root > .toasts {
  display: none !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
/* Poke'Catch Unified — Floating Lite Panel Resize & Fluid Adaptation */
.display {
  container-type: inline-size;
  container-name: pcc-screen;
}
@media (min-width: 641px) {
  .panel {
    width: clamp(320px, var(--pcc-panel-w, var(--p48-width, 452px)), min(94vw, 960px));
    max-height: clamp(420px, var(--pcc-panel-h, var(--p48-height, min(80vh, 680px))), 92vh);
  }
  .panel[data-pcc-resized="1"] {
    --ph: clamp(420px, var(--pcc-panel-h, var(--p48-height, 680px)), 92vh);
    width: clamp(320px, var(--pcc-panel-w, var(--p48-width, 452px)), min(94vw, 960px));
    height: var(--ph);
    max-height: var(--ph);
  }
}
@media (min-width: 1000px) {
  .root.open:not(.moved) .toasts {
    left: calc((100vw - clamp(320px, var(--pcc-panel-w, var(--p48-width, 452px)), min(94vw, 960px)) - 120px) / 2);
  }
  .root.open.at-left:not(.moved) .toasts {
    left: calc((100vw + clamp(320px, var(--pcc-panel-w, var(--p48-width, 452px)), min(94vw, 960px)) + 120px) / 2);
  }
}
.panel.pcc-u-resizing {
  transition: none !important;
  user-select: none;
}

/* Sleek Left Edge Resize Bar + Bottom-Left Corner Grip */
.pcc-u-resize-edge {
  position: absolute;
  left: -2px;
  top: 52px;
  bottom: 28px;
  width: 12px;
  z-index: 8;
  border: 0;
  padding: 0;
  margin: 0;
  background: transparent;
  cursor: ew-resize;
  touch-action: none;
  display: flex;
  align-items: center;
  justify-content: center;
}
.pcc-u-resize-edge::after {
  content: "";
  width: 5px;
  height: 56px;
  border-radius: 3px;
  background: #ffcb3d;
  box-shadow: 0 0 0 1.5px #a8301b;
  opacity: 0.65;
  transition: opacity 0.16s ease, background-color 0.16s ease, height 0.16s ease, box-shadow 0.16s ease;
}
.pcc-u-resize-edge:hover::after,
.pcc-u-resize-edge:focus-visible::after,
.pcc-u-resize-edge.is-active::after {
  opacity: 1;
  height: 88px;
  background: #ffcb3d;
  box-shadow: 0 0 0 1.5px #a8301b, 0 0 10px rgba(255, 203, 61, 0.65);
}
.pcc-u-resize-corner {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 22px;
  height: 22px;
  z-index: 9;
  border: 0;
  padding: 0;
  margin: 0;
  background: transparent;
  cursor: nesw-resize;
  touch-action: none;
  display: grid;
  place-items: center;
}
.pcc-u-resize-corner::before,
.pcc-u-resize-corner::after {
  content: "";
  position: absolute;
  border-radius: 999px;
  background: rgba(255, 203, 61, 0.8);
  transform: rotate(45deg);
  opacity: 0.58;
  transition: opacity 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
}
.pcc-u-resize-corner::before {
  width: 11px;
  height: 2px;
  left: 5px;
  bottom: 8px;
}
.pcc-u-resize-corner::after {
  width: 6px;
  height: 2px;
  left: 5px;
  bottom: 4px;
}
.pcc-u-resize-corner:hover::before,
.pcc-u-resize-corner:hover::after,
.pcc-u-resize-corner:focus-visible::before,
.pcc-u-resize-corner:focus-visible::after,
.pcc-u-resize-corner.is-active::before,
.pcc-u-resize-corner.is-active::after {
  opacity: 1;
  background: #ffcb3d;
  box-shadow: 0 0 6px rgba(255, 203, 61, 0.65);
}
@media (max-width: 640px) {
  .pcc-u-resize-edge,
  .pcc-u-resize-corner {
    display: none;
  }
}

/* Fluid Adaptive Layout — Medium Wide (>= 540px: data-wide="md" or "lg") */
.panel[data-wide="md"] .body[data-page="megadex"],
.panel[data-wide="lg"] .body[data-page="megadex"] {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  align-content: start;
}
.panel[data-wide="lg"] .body[data-page="megadex"] {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
}
.panel[data-wide] .body[data-page="megadex"] > .card {
  margin: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.panel[data-wide] .body[data-page="megadex"] > .card > .acts:last-child {
  margin-top: auto;
  padding-top: 6px;
}
.panel[data-wide] .body[data-page="megadex"] > .seg,
.panel[data-wide] .body[data-page="megadex"] > .note,
.panel[data-wide] .body[data-page="megadex"] > .empty,
.panel[data-wide] .body[data-page="megadex"] > .card.md-bridge-autolineup,
.panel[data-wide] .body[data-page="megadex"] > .card.md-bridge-launch,
.panel[data-wide] .body[data-page="megadex"] > .card:has(> .seg),
.panel[data-wide] .body[data-page="megadex"] > .card:has(> details),
.panel[data-wide] .body[data-page="megadex"] > .card:has(> .guide-stat),
.panel[data-wide] .body[data-page="megadex"] > .card:has([data-act="md-mega-filter"]),
.panel[data-wide] .body[data-page="megadex"] > .card:has([data-act="md-dex-region"]),
.panel[data-wide] .body[data-page="megadex"] > .card:has(> .meta:only-child) {
  grid-column: 1 / -1;
}
.panel[data-wide] .guide-stat {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.panel[data-wide] .guide-stat > span {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 9px;
  background: var(--card2);
}
.panel[data-wide="md"] .tiles {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}
.panel[data-wide="lg"] .tiles {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}
.panel[data-wide="md"] .ms48-list,
.panel[data-wide="md"] .pks.wide,
.panel[data-wide="md"] .pb-plans {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.panel[data-wide="md"] .ms48-list .ms48-heading,
.panel[data-wide="lg"] .ms48-list .ms48-heading {
  grid-column: 1 / -1;
}
.panel[data-wide="lg"] .ms48-list,
.panel[data-wide="lg"] .pks.wide {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(245px, 1fr));
  gap: 9px;
}
.panel[data-wide="lg"] .pb-plans {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.panel[data-wide="md"] .up-sgrid {
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
}
.panel[data-wide="md"] .up-guards {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.panel[data-wide="lg"] .up-guards {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.panel[data-wide] .pb-inv {
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
}
.panel[data-wide] .rq-shortcuts {
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
}
.panel[data-wide="lg"] .task-links {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.panel[data-wide] .cs-mgrid {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}
.panel[data-wide] .cs-pgrid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.panel[data-wide] .stats60 {
  grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
}

/* Container-query reinforcement for smooth reflow during resize */
@container pcc-screen (min-width: 500px) {
  .dexgrid {
    grid-template-columns: repeat(auto-fill, minmax(82px, 1fr));
    gap: 7px;
  }
  .pks:not(.wide):not(.mini):not(.dense) {
    grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  }
}
`;

  function clampPanelSize(w, h) {
    const vw = Number(root.innerWidth) > 0 ? Number(root.innerWidth) : 1440;
    const vh = Number(root.innerHeight) > 0 ? Number(root.innerHeight) : 900;
    const maxW = Math.max(PANEL_MIN_W, Math.min(Math.floor(vw * 0.94), PANEL_MAX_W));
    const maxH = Math.max(PANEL_MIN_H, Math.floor(vh * 0.92));
    const clampedW = Math.round(Math.max(PANEL_MIN_W, Math.min(maxW, Number(w) || 452)));
    const clampedH = Math.round(Math.max(PANEL_MIN_H, Math.min(maxH, Number(h) || 680)));
    return { w: clampedW, h: clampedH };
  }

  function readSavedPanelSize() {
    try {
      const raw = root.localStorage ? root.localStorage.getItem(PANEL_SIZE_KEY) : null;
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      const w = Number(parsed.w);
      const h = Number(parsed.h);
      if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
      return clampPanelSize(w, h);
    } catch (e) {
      return null;
    }
  }

  function writeSavedPanelSize(size) {
    if (!size || !root.localStorage) return false;
    try {
      const clamped = clampPanelSize(size.w, size.h);
      root.localStorage.setItem(PANEL_SIZE_KEY, JSON.stringify({ w: clamped.w, h: clamped.h }));
      return true;
    } catch (e) {
      return false;
    }
  }

  function clearSavedPanelSize() {
    if (!root.localStorage) return false;
    try {
      if (root.localStorage.getItem(PANEL_SIZE_KEY) != null) {
        root.localStorage.removeItem(PANEL_SIZE_KEY);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function updatePanelWideState(panel, widthOverride) {
    if (!panel || !panel.dataset) return '';
    let w = Number(widthOverride);
    if (!Number.isFinite(w) || w <= 0) {
      try {
        const rect = typeof panel.getBoundingClientRect === 'function' ? panel.getBoundingClientRect() : null;
        if (rect && rect.width > 0) w = rect.width;
      } catch (e) { /* ignore */ }
    }
    if (!Number.isFinite(w) || w <= 0) {
      w = Number(panel.offsetWidth) || 0;
    }
    if ((!Number.isFinite(w) || w <= 0) && panel.style && typeof panel.style.getPropertyValue === 'function') {
      w = parseFloat(panel.style.getPropertyValue('--pcc-panel-w')) || 0;
    }
    const wide = w >= WIDE_LG_BP ? 'lg' : w >= WIDE_MD_BP ? 'md' : '';
    if (wide) {
      panel.dataset.wide = wide;
    } else {
      delete panel.dataset.wide;
    }
    return wide;
  }

  function applyPanelSize(panel, size, persist) {
    if (!panel || !size) return null;
    const clamped = clampPanelSize(size.w, size.h);
    const uiRoot = P.ui && P.ui.el;
    if (panel.style && typeof panel.style.setProperty === 'function') {
      panel.style.setProperty('--pcc-panel-w', clamped.w + 'px');
      panel.style.setProperty('--pcc-panel-h', clamped.h + 'px');
    }
    if (uiRoot && uiRoot.style && typeof uiRoot.style.setProperty === 'function') {
      uiRoot.style.setProperty('--pcc-panel-w', clamped.w + 'px');
      uiRoot.style.setProperty('--pcc-panel-h', clamped.h + 'px');
    }
    if (panel.dataset) {
      panel.dataset.pccResized = '1';
    }
    updatePanelWideState(panel, clamped.w);
    if (persist) {
      writeSavedPanelSize(clamped);
    }
    return clamped;
  }

  function resetPanelSize(panel) {
    const target = panel || (P.ui && P.ui.shadow && P.ui.shadow.querySelector('.panel'));
    const uiRoot = P.ui && P.ui.el;
    if (target) {
      if (target.style && typeof target.style.removeProperty === 'function') {
        target.style.removeProperty('--pcc-panel-w');
        target.style.removeProperty('--pcc-panel-h');
      }
      if (target.dataset) {
        delete target.dataset.pccResized;
      }
    }
    if (uiRoot && uiRoot.style && typeof uiRoot.style.removeProperty === 'function') {
      uiRoot.style.removeProperty('--pcc-panel-w');
      uiRoot.style.removeProperty('--pcc-panel-h');
    }
    clearSavedPanelSize();
    if (P.ui && typeof P.ui.applyLayout === 'function') {
      try { P.ui.applyLayout(); } catch (e) { /* ignore */ }
    }
    if (target) {
      updatePanelWideState(target);
    }
  }

  function bindResizeHandle(handle, panel, mode) {
    if (!handle || !panel || typeof handle.addEventListener !== 'function') return;
    let drag = null;
    let rafId = 0;

    const commitFrame = () => {
      rafId = 0;
      if (!drag) return;
      const clamped = applyPanelSize(panel, { w: drag.nextW, h: drag.nextH }, false);
      if (clamped && drag.hasExplicitLeft) {
        const nextLeft = Math.max(8, Math.round(drag.startRight - clamped.w));
        panel.style.left = nextLeft + 'px';
        panel.style.right = 'auto';
      }
    };

    handle.addEventListener('pointerdown', (ev) => {
      if (ev.button != null && ev.button !== 0) return;
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
      if (typeof ev.stopPropagation === 'function') ev.stopPropagation();

      const rect = typeof panel.getBoundingClientRect === 'function'
        ? panel.getBoundingClientRect()
        : { width: 452, height: 680, left: 0, right: 452 };
      const startW = rect.width > 0 ? rect.width : (Number(panel.offsetWidth) || 452);
      const startH = rect.height > 0 ? rect.height : (Number(panel.offsetHeight) || 680);
      const hasExplicitLeft = Boolean(panel.style && panel.style.left && panel.style.left !== 'auto');

      drag = {
        pointerId: ev.pointerId,
        startX: Number(ev.clientX) || 0,
        startY: Number(ev.clientY) || 0,
        startW,
        startH,
        startRight: hasExplicitLeft ? (parseFloat(panel.style.left) || rect.left) + startW : rect.right,
        hasExplicitLeft,
        nextW: startW,
        nextH: startH,
        moved: false,
      };

      if (handle.classList) handle.classList.add('is-active');
      if (panel.classList) panel.classList.add('pcc-u-resizing');
      if (typeof handle.setPointerCapture === 'function' && ev.pointerId != null) {
        try { handle.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      }
    });

    handle.addEventListener('pointermove', (ev) => {
      if (!drag) return;
      const dx = (Number(ev.clientX) || 0) - drag.startX;
      const dy = (Number(ev.clientY) || 0) - drag.startY;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 2) return;
      drag.moved = true;

      // Left edge / bottom-left corner: dragging leftward (dx < 0) widens the panel
      drag.nextW = drag.startW - dx;
      drag.nextH = mode === 'bl' ? drag.startH + dy : drag.startH;

      if (typeof root.requestAnimationFrame === 'function') {
        if (!rafId) rafId = root.requestAnimationFrame(commitFrame);
      } else {
        commitFrame();
      }
    });

    const finishDrag = () => {
      if (rafId && typeof root.cancelAnimationFrame === 'function') {
        root.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (!drag) return;
      const done = drag;
      drag = null;

      if (handle.classList) handle.classList.remove('is-active');
      if (panel.classList) panel.classList.remove('pcc-u-resizing');

      if (done.moved) {
        const clamped = applyPanelSize(panel, { w: done.nextW, h: done.nextH }, true);
        if (clamped && done.hasExplicitLeft) {
          const nextLeft = Math.max(8, Math.round(done.startRight - clamped.w));
          panel.style.left = nextLeft + 'px';
          panel.style.right = 'auto';
        }
      }
    };

    handle.addEventListener('pointerup', finishDrag);
    handle.addEventListener('pointercancel', finishDrag);
    handle.addEventListener('lostpointercapture', finishDrag);
    handle.addEventListener('dblclick', (ev) => {
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
      if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
      resetPanelSize(panel);
    });
  }

  function findDirectChild(parent, predicate) {
    if (!parent || !parent.children) return null;
    for (let i = 0; i < parent.children.length; i++) {
      const child = parent.children[i];
      if (child && predicate(child)) return child;
    }
    return null;
  }

  function hideLiteFloatingHost(docOverride) {
    const doc = docOverride || root.document;
    if (!doc || typeof doc.getElementById !== 'function') return false;
    const host = doc.getElementById('pcc-root');
    if (!host) return false;
    try {
      host.hidden = true;
      if (typeof host.setAttribute === 'function') {
        host.setAttribute('hidden', '');
        host.setAttribute('aria-hidden', 'true');
        host.setAttribute('data-pcc-floating-hidden', '1');
      }
      if (host.style) {
        if (typeof host.style.setProperty === 'function') {
          host.style.setProperty('display', 'none', 'important');
          host.style.setProperty('visibility', 'hidden', 'important');
          host.style.setProperty('pointer-events', 'none', 'important');
        } else {
          host.style.display = 'none';
          host.style.visibility = 'hidden';
          host.style.pointerEvents = 'none';
        }
      }
    } catch (e) { /* ignore */ }
    return true;
  }

  function installPanelResize(shadowOverride) {
    const doc = root.document;
    hideLiteFloatingHost(doc);
    const shadow = shadowOverride || (P.ui && P.ui.shadow) || (doc && doc.getElementById && doc.getElementById('pcc-root')?.shadowRoot);
    if (!shadow || !doc || typeof doc.createElement !== 'function') return false;
    if (resizeInstalledShadow === shadow && resizeInstalledPanel) {
      const saved = readSavedPanelSize();
      if (saved) applyPanelSize(resizeInstalledPanel, saved, false);
      else updatePanelWideState(resizeInstalledPanel);
      return true;
    }

    const panel = typeof shadow.querySelector === 'function' ? shadow.querySelector('.panel') : null;
    if (!panel) return false;

    // 1. Inject scoped resize & fluid responsive style into Lite Shadow DOM (idempotent)
    const hasStyle = Boolean(findDirectChild(shadow, (c) => c.id === RESIZE_STYLE_ID));
    if (!hasStyle) {
      const styleEl = doc.createElement('style');
      styleEl.id = RESIZE_STYLE_ID;
      styleEl.textContent = UNIFIED_RESIZE_CSS;
      if (typeof shadow.appendChild === 'function') {
        shadow.appendChild(styleEl);
      }
    }

    // 2. Attach sleek left-edge resize bar + bottom-left corner grip (idempotent)
    const existingEdge = findDirectChild(
      panel,
      (c) => typeof c.getAttribute === 'function' && c.getAttribute('data-pcc-resize') === 'left'
    );
    if (!existingEdge) {
      const edgeBtn = doc.createElement('button');
      edgeBtn.type = 'button';
      edgeBtn.className = 'pcc-u-resize-edge';
      edgeBtn.setAttribute('data-pcc-resize', 'left');
      edgeBtn.setAttribute('aria-label', '拖动左边缘调整面板宽度，双击恢复默认');
      edgeBtn.title = '拖动左边缘调整面板宽度 · 双击恢复默认尺寸';
      panel.appendChild(edgeBtn);
      bindResizeHandle(edgeBtn, panel, 'left');
    }

    const existingCorner = findDirectChild(
      panel,
      (c) => typeof c.getAttribute === 'function' && c.getAttribute('data-pcc-resize') === 'bl'
    );
    if (!existingCorner) {
      const cornerBtn = doc.createElement('button');
      cornerBtn.type = 'button';
      cornerBtn.className = 'pcc-u-resize-corner';
      cornerBtn.setAttribute('data-pcc-resize', 'bl');
      cornerBtn.setAttribute('aria-label', '拖动左下角调整面板宽高，双击恢复默认');
      cornerBtn.title = '拖动左下角调整面板宽高 · 双击恢复默认尺寸';
      panel.appendChild(cornerBtn);
      bindResizeHandle(cornerBtn, panel, 'bl');
    }

    // 3. Apply persisted user size (strictly read-only; zero localStorage writes on boot!)
    const saved = readSavedPanelSize();
    if (saved) {
      applyPanelSize(panel, saved, false);
    } else {
      updatePanelWideState(panel);
    }

    // 4. Observe live width changes to keep panel.dataset.wide = 'md' | 'lg' synchronized
    if (panelResizeObserver) {
      try { panelResizeObserver.disconnect(); } catch (e) { /* ignore */ }
      panelResizeObserver = null;
    }
    if (typeof root.ResizeObserver === 'function') {
      try {
        panelResizeObserver = new root.ResizeObserver((entries) => {
          const entry = entries && entries[0];
          const w = entry && entry.borderBoxSize && entry.borderBoxSize[0]
            ? entry.borderBoxSize[0].inlineSize
            : (entry && entry.contentRect ? entry.contentRect.width : 0);
          if (w > 0) updatePanelWideState(panel, w);
        });
        panelResizeObserver.observe(panel);
      } catch (e) {
        panelResizeObserver = null;
      }
    }

    resizeInstalledShadow = shadow;
    resizeInstalledPanel = panel;
    if (rootHostObserver) {
      try { rootHostObserver.disconnect(); } catch (e) { /* ignore */ }
      rootHostObserver = null;
    }
    return true;
  }

  function hookLiteUiMount() {
    if (P.ui) {
      if (typeof P.ui.mount === 'function' && !P.ui.mount.__pccUnifiedResizeWrapped) {
        const origMount = P.ui.mount;
        const wrappedMount = function () {
          const res = origMount.apply(this, arguments);
          try {
            hideLiteFloatingHost(root.document);
            installPanelResize(P.ui.shadow);
          } catch (e) { /* ignore */ }
          return res;
        };
        wrappedMount.__pccUnifiedResizeWrapped = true;
        P.ui.mount = wrappedMount;
      }

      if (typeof P.ui.applyLayout === 'function' && !P.ui.applyLayout.__pccUnifiedResizeWrapped) {
        const origApplyLayout = P.ui.applyLayout;
        const wrappedApplyLayout = function () {
          const res = origApplyLayout.apply(this, arguments);
          try {
            hideLiteFloatingHost(root.document);
            if (P.ui.shadow) {
              installPanelResize(P.ui.shadow);
            }
          } catch (e) { /* ignore */ }
          return res;
        };
        wrappedApplyLayout.__pccUnifiedResizeWrapped = true;
        P.ui.applyLayout = wrappedApplyLayout;
      }

      if (P.ui.shadow) {
        try { installPanelResize(P.ui.shadow); } catch (e) { /* ignore */ }
      }
    }

    // Lightweight observer fallback if #pcc-root is mounted outside wrapped P.ui.mount
    const doc = root.document;
    if (!resizeInstalledShadow && doc && doc.documentElement && typeof root.MutationObserver === 'function') {
      try {
        rootHostObserver = new root.MutationObserver(() => {
          const host = doc.getElementById ? doc.getElementById('pcc-root') : null;
          if (host) {
            hideLiteFloatingHost(doc);
            if (host.shadowRoot) {
              installPanelResize(host.shadowRoot);
            }
          }
        });
        rootHostObserver.observe(doc.documentElement, { childList: true });
      } catch (e) {
        rootHostObserver = null;
      }
    }
  }

  // =========================================================================
  // 5. Storage Listeners & Boot Sync
  // =========================================================================
  function bindStorageSync() {
    const area = getChromeStorageLocal();
    if (area && typeof area.get === 'function') {
      try {
        area.get([ALERT_PREFS_KEY, AUTO_LINEUP_KEY], (res) => {
          if (cachedAlertPrefs === undefined && res && res[ALERT_PREFS_KEY] && typeof res[ALERT_PREFS_KEY] === 'object') {
            cachedAlertPrefs = res[ALERT_PREFS_KEY];
          }
          if (cachedAutoLineupPrefs === undefined && res && res[AUTO_LINEUP_KEY] && typeof res[AUTO_LINEUP_KEY] === 'object') {
            cachedAutoLineupPrefs = normalizeAutoLineupPrefs(res[AUTO_LINEUP_KEY]);
            if (P.ui && P.ui.tab === 'megadex') {
              refreshLiteUi();
            }
          }
        });
      } catch (e) { /* ignore */ }
    }

    if (root.chrome && root.chrome.storage && root.chrome.storage.onChanged) {
      try {
        root.chrome.storage.onChanged.addListener((changes, ns) => {
          if (ns !== 'local' || !changes) return;

          if (Object.prototype.hasOwnProperty.call(changes, ALERT_PREFS_KEY)) {
            const nv = changes[ALERT_PREFS_KEY].newValue;
            cachedAlertPrefs = nv && typeof nv === 'object' ? nv : null;
          }

          if (Object.prototype.hasOwnProperty.call(changes, AUTO_LINEUP_KEY)) {
            const nv = changes[AUTO_LINEUP_KEY].newValue;
            cachedAutoLineupPrefs = nv && typeof nv === 'object' ? normalizeAutoLineupPrefs(nv) : null;
            refreshLiteUi();
          }

          const s = readSave();
          const w = readWho(s);
          if (!w) return;

          const compKey = PREFS_PREFIX + w;
          if (Object.prototype.hasOwnProperty.call(changes, compKey)) {
            companionRevision++;
            const nv = changes[compKey].newValue;
            if (nv && typeof nv === 'object') {
              syncFromCompanion(s, nv);
            }
          }

          const cfgKey = ADDON_CFG_PREFIX + w;
          if (Object.prototype.hasOwnProperty.call(changes, cfgKey)) {
            refreshLiteUi();
          }
        });
      } catch (e) { /* ignore */ }
    }

    const runInitialBootSync = () => {
      const s = readSave();
      const w = readWho(s);
      if (!w) return;
      const storedPrefs = readStoredKey(PREFS_PREFIX + w);
      if (storedPrefs && typeof storedPrefs === 'object') {
        syncFromCompanion(s, storedPrefs);
      } else if (area && typeof area.get === 'function') {
        try {
          const revision = companionRevision;
          area.get([PREFS_PREFIX + w], (res) => {
            if (revision === companionRevision && readWho(readSave()) === w && res && res[PREFS_PREFIX + w]) {
              syncFromCompanion(s, res[PREFS_PREFIX + w]);
            }
          });
        } catch (e) { /* ignore */ }
      }
    };

    if (P.store && P.store.ready && typeof P.store.ready.then === 'function') {
      P.store.ready.then(runInitialBootSync);
    } else {
      runInitialBootSync();
    }
  }

  wrapStatePrefMethods();
  wrapPollAlerts();
  wrapMegaDexView();
  hookLiteUiMount();
  bindStorageSync();

  P.mdAddon = P.mdAddon || {};
  P.mdAddon.bridge = {
    __installed: true,
    PREFS_PREFIX,
    ALERT_PREFS_KEY,
    AUTO_LINEUP_KEY,
    AUTO_LINEUP_MODE_KEYS,
    PANEL_SIZE_KEY,
    RESIZE_STYLE_ID,
    WIDE_MD_BP,
    WIDE_LG_BP,
    normalizePrefs,
    normalizeAutoLineupPrefs,
    getAutoLineupPrefs,
    toggleAutoLineup,
    isCompanionAlertsEnabled,
    syncFromCompanion,
    syncToCompanion,
    syncPinnedTargets,
    startPinnedQueue,
    stopPinnedQueue,
    getPinnedSummary,
    getRuntimeSnapshot,
    renderAutoLineupSwitchCard,
    renderQuickLaunchCard,
    clampPanelSize,
    readSavedPanelSize,
    applyPanelSize,
    resetPanelSize,
    updatePanelWideState,
    hideLiteFloatingHost,
    installPanelResize,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = P.mdAddon.bridge;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
