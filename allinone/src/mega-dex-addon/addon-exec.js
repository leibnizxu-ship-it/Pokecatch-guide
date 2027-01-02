/* Mega-Dex Addon — Phase 2 Guided Helpers & Phase 3 Bounded L3 Pilot Executor
 * Zero regression guarantee:
 *  - Mode 'off': returns [] / null immediately (0 CPU, 0 DOM, 0 storage writes).
 *  - Mode 'guide' (Phase 2): Underground Spot protection, 1-click Auto-up evo push, manual confirmed travel, window alerts.
 *  - Mode 'assist' (Phase 3): Bounded L3 slot strictly AFTER L0/L1/L2 and BEFORE L4 Auto-up,
 *    with permanent hard bans, safety guards, pre-mutation snapshot/restore, and isolated circuit breaker.
 */
(function (root) {
  'use strict';
  const P = root.PCC = root.PCC || {};
  const arr = (x) => (Array.isArray(x) ? x : []);
  const eq = (a, b) => String(a ?? '') === String(b ?? '');
  const sameArr = (a, b) => a.length === b.length && a.every((v, i) => eq(v, b[i]));
  const isValidNum = (v) => v != null && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v));
  const resolveNowMs = (v) => (isValidNum(v) && Number(v) > 0 ? Number(v) : (P.now ? P.now() : Date.now()));

  const getOverlay = () => root.MegaDexOverlay;
  const getPlanner = () => root.MegaDexPlanner;
  const getWatcher = () => root.MegaDexWatcher;
  const getState = () => P.mdAddon && P.mdAddon.state;

  // Shared cross-module automation mutex (safe fallback when qol-core.js is not loaded)
  const MUTEX_OWNER = 'mega-dex';
  const MUTEX_TTL_MS = 15000;

  function getMutex() {
    const m = root && root.__PCC_MUTEX__;
    return m && typeof m === 'object' ? m : null;
  }

  function getMutexOwner() {
    const m = getMutex();
    if (!m || typeof m.owner !== 'function') return null;
    try { return m.owner() || null; } catch (e) { return null; }
  }

  function isMutexHeldByOther(opts) {
    const m = getMutex();
    if (!m) return false;
    try {
      const curOwner = typeof m.owner === 'function' ? m.owner() : null;
      if (opts?.allowPilotHost && curOwner === 'pilot') return Boolean(m.isHeldByOther?.('pilot'));
      if (typeof m.isHeldByOther === 'function') return Boolean(m.isHeldByOther(MUTEX_OWNER));
      return Boolean(curOwner && curOwner !== MUTEX_OWNER);
    } catch (e) {
      return false;
    }
  }

  function acquireMutex(ttlMs) {
    const m = getMutex();
    if (!m || typeof m.acquire !== 'function') return true;
    try { return Boolean(m.acquire(MUTEX_OWNER, ttlMs || MUTEX_TTL_MS)); } catch (e) { return true; }
  }

  function releaseMutex() {
    const m = getMutex();
    if (!m || typeof m.release !== 'function') return;
    try { m.release(MUTEX_OWNER); } catch (e) { /* ignore */ }
  }

  // Spiritomb 108 souls + special quest progress stamp (invalidates plan cache immediately on drop)
  function questStamp(s) {
    if (!s || typeof s !== 'object') return '';
    return [
      Number(s.items?.soul) || 0,
      s.adv?.gifts?.spiritomb ? 1 : 0,
      Number(s.items?.['axew-fang']) || 0,
      Number(s.items?.['zygarde-cell']) || 0,
      Number(s.stats?.hatched) || 0,
      s.adv?.gifts?.['rotom-tv'] ? 1 : 0,
    ].join(':');
  }

  // Permanent Hard Bans — NEVER executed automatically under ANY mode or setting
  const HARD_BANNED_KINDS = Object.freeze(new Set([
    'tuesday_legend_raid',
    'mega_wear',
    'wear',
    'release',
    'buy_item',
    'use_evo_stone',
    'use_rare_candy',
    'world_boss',
    'online_raid',
    'trade',
    'market',
    'ready_evo_batch',
    'need_xp_evo_batch',
    'supreme_geode',
    'passive_nursery',
    'quest_chain',
    'mega_rank5',
    'mega_tower',
    'mega_casino',
    'fossil_revival',
    'casino_dex',
    'legendary_zones',
  ]));

  // Only tasks that genuinely require catching wild Pokémon need Poké Balls.
  // Wild Mega Stones (wild_mega_base / timed_wild_mega) drop on defeat without spending balls!
  const CATCHING_KINDS = new Set([
    'timed_missing_dex',
    'rare_missing_dex',
    'roamer_hunt',
  ]);

  let cachedLiveWorld = null;
  let planCache = { key: '', at: 0, plan: null };

  function setLiveWorld(w) {
    cachedLiveWorld = w && typeof w === 'object' ? w : null;
    planCache.key = '';
  }

  function buildPlannerContext(s, now, extraCtx) {
    const t = resolveNowMs(now);
    let clockRaw = null;
    try {
      clockRaw = root.localStorage ? root.localStorage.getItem('pokecatch.clock') : null;
    } catch (e) {
      clockRaw = null;
    }
    const rawPhase = P.dayPhase ? P.dayPhase(s, t) : null;
    const phase = rawPhase === 'morning' ? 'day' : rawPhase || undefined;
    const base = { now: t, clockRaw };
    if (phase) base.phase = phase;
    return extraCtx && typeof extraCtx === 'object' ? Object.assign(base, extraCtx) : base;
  }

  function getPlan(s, now, liveWorld, extraCtx) {
    const Planner = getPlanner();
    if (!Planner || !s) return null;
    const State = getState();
    const cfg = State ? State.getCfg(s) : null;
    const t = resolveNowMs(now);
    const lw = liveWorld !== undefined ? liveWorld : cachedLiveWorld;
    const serial = P.save ? P.save.serial : 0;
    const minute = Math.floor(t / 60000);
    const prefs = (extraCtx && extraCtx.prefs && typeof extraCtx.prefs === 'object')
      ? {
          pinnedTargets: arr(extraCtx.prefs.pinnedTargets).map(String),
          ignoredTargets: arr(extraCtx.prefs.ignoredTargets).map(String),
        }
      : {
          pinnedTargets: arr(cfg?.pinnedTargets).map(String),
          ignoredTargets: arr(cfg?.excludedTargets).map(String),
        };
    const prefSig = prefs.pinnedTargets.join(',') + '#' + prefs.ignoredTargets.join(',');
    const qbSig = s.mega?.qb && typeof s.mega.qb === 'object'
      ? Object.keys(s.mega.qb).sort().map((k) => k + '=' + s.mega.qb[k]).join(',')
      : '';
    const qdSig = s.mega?.qd && typeof s.mega.qd === 'object'
      ? Object.keys(s.mega.qd).sort().map((k) => k + '=' + s.mega.qd[k]).join(',')
      : '';
    const megaSig = Object.keys(s.mega?.g || {}).length + ':' + Object.keys(s.mega?.s || {}).length + ':' +
      Object.keys(s.mega?.wait || {}).length + ':' + (s.mega?.spot?.key || '') + ':' + qbSig + ':' + qdSig;
    const dexSig = Object.keys(s.dex || {}).length;
    const roamAt = s.roam?.at && typeof s.roam.at === 'object' ? s.roam.at : null;
    const roamSig = (roamAt ? Object.keys(roamAt).sort().map((k) => k + '@' + (roamAt[k]?.ch ?? '')).join(',') : '') +
      '|' + (Array.isArray(s.roam?.caught) ? s.roam.caught.length : 0);
    const qSig = questStamp(s);
    const cacheKey = serial + '|' + minute + '|' + (s.stats?.battles || 0) + '|' + (s.adv?.chapter ?? '') + '|' + (lw ? 'lw' : '') + '|' + prefSig + '|' + megaSig + '|' + dexSig + '|' + roamSig + '|' + qSig;
    if (!extraCtx && !liveWorld && planCache.key === cacheKey && planCache.plan && Date.now() - planCache.at < 5000) {
      return planCache.plan;
    }
    const mergedExtra = extraCtx && typeof extraCtx === 'object'
      ? Object.assign({ prefs }, extraCtx, { prefs })
      : { prefs };
    const ctx = buildPlannerContext(s, t, mergedExtra);
    const plan = Planner.buildPriorityPlan(s, ctx, lw);
    if (!extraCtx && !liveWorld) {
      planCache = { key: cacheKey, at: Date.now(), plan };
    }
    return plan;
  }

  // ---------- Chapter & Team Utilities (Read-Only) ----------
  // Extract canonical French route names for a task so we can locate its exact [minNode, maxNode] range in save.adv.nodes
  function extractTargetRouteNames(task) {
    const names = new Set();
    if (!task) return names;
    const Overlay = getOverlay();
    const addRaw = (raw) => {
      if (!raw || typeof raw !== 'string') return;
      const trimmed = raw.trim();
      if (!trimmed) return;
      if (Overlay?.ZH_ROUTE_WEATHER_MAP && Object.prototype.hasOwnProperty.call(Overlay.ZH_ROUTE_WEATHER_MAP, trimmed)) {
        const fr = Overlay.ZH_ROUTE_WEATHER_MAP[trimmed][1];
        if (fr) names.add(String(fr));
      }
      const colonIdx = trimmed.indexOf(':');
      if (colonIdx >= 0) {
        const after = trimmed.slice(colonIdx + 1).trim();
        if (after && after !== '*') names.add(after);
      } else if (!/[\u4e00-\u9fa5]/.test(trimmed)) {
        names.add(trimmed);
      }
    };
    const pushField = (val) => {
      if (Array.isArray(val)) val.forEach(addRaw);
      else addRaw(val);
    };
    pushField(task.route);
    pushField(task.routeZh);
    pushField(task.meta?.route);
    pushField(task.meta?.routeZh);
    if (task.targetKey && Array.isArray(Overlay?.MEGA_STONES)) {
      const mRec = Overlay.MEGA_STONES.find((m) => m && m.key === task.targetKey);
      if (mRec) {
        pushField(mRec.route);
        pushField(mRec.routeZh);
      }
    }
    return names;
  }

  // Inspect live save.adv.nodes to find the exact 0-based [minNode, maxNode] tile range where target spawns/drops
  function computeTargetNodeRange(s, task) {
    const nodes = Array.isArray(s?.adv?.nodes) ? s.adv.nodes : null;
    if (!nodes || nodes.length === 0 || !task) return null;
    const curNode = Number.isInteger(s?.adv?.node) ? s.adv.node : Math.max(0, Math.floor(Number(s?.adv?.node) || 0));
    const kind = task.kind;
    let minNode = -1;
    let maxNode = -1;

    if (kind === 'roamer_hunt') {
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i]?.roamer != null) {
          if (minNode < 0) minNode = i;
          maxNode = i;
        }
      }
    } else if (kind === 'mega_wait_pickup' || kind === 'golden_spot') {
      const stoneKey = task.targetKey || task.meta?.key || null;
      for (let i = 0; i < nodes.length; i++) {
        if (stoneKey && nodes[i]?.find?.gem === stoneKey) {
          if (minNode < 0) minNode = i;
          maxNode = i;
        }
      }
      if (minNode < 0) {
        const routeNames = extractTargetRouteNames(task);
        if (routeNames.size > 0) {
          for (let i = 0; i < nodes.length; i++) {
            const nd = nodes[i];
            if (nd && routeNames.has(nd.name) && (nd.type === 'wild' || nd.type === 'item')) {
              if (minNode < 0) minNode = i;
              maxNode = i;
            }
          }
        }
      }
    } else if (
      kind === 'wild_mega_base' ||
      kind === 'timed_wild_mega' ||
      kind === 'timed_missing_dex' ||
      kind === 'rare_missing_dex' ||
      kind === 'cofarm_route'
    ) {
      const routeNames = extractTargetRouteNames(task);
      if (routeNames.size > 0) {
        for (let i = 0; i < nodes.length; i++) {
          const nd = nodes[i];
          if (nd && nd.type === 'wild' && routeNames.has(nd.name)) {
            if (minNode < 0) minNode = i;
            maxNode = i;
          }
        }
      }
    }

    if (minNode < 0 || maxNode < 0) return null;

    let trailingBattles = 0;
    let hasTrailingGym = false;
    let hasAheadGem = false;
    for (let i = Math.max(curNode, maxNode + 1); i < nodes.length; i++) {
      const nd = nodes[i];
      if (!nd) continue;
      if (nd.find?.gem) hasAheadGem = true;
      if (nd.type === 'gym') hasTrailingGym = true;
      if (nd.type === 'wild' || nd.type === 'trainer' || nd.type === 'gym' || nd.type === 'static') {
        trailingBattles++;
      }
    }

    return {
      minNode,
      maxNode,
      curNode,
      totalNodes: nodes.length,
      pastRange: curNode > maxNode,
      trailingBattles,
      hasTrailingGym,
      hasAheadGem,
      shouldRestart: curNode > maxNode && !hasAheadGem && (trailingBattles >= 2 || hasTrailingGym),
    };
  }

  // Cost-efficiency cutoff node constants (GF 609205 parity)
  const CUTOFF_RESET_OVERHEAD = 0.5;
  const CUTOFF_WILD_COST = 1.0;
  const CUTOFF_TRAINER_COST = 1.6;
  const CUTOFF_STATIC_COST = 1.4;
  const CUTOFF_GYM_COST = 2.0;
  const CUTOFF_MISC_COST = 0.15;

  function cutoffNodeCost(node) {
    if (!node) return 0;
    if (node.type === 'wild') return CUTOFF_WILD_COST;
    if (node.type === 'trainer') return CUTOFF_TRAINER_COST;
    if (node.type === 'static') return CUTOFF_STATIC_COST;
    if (node.type === 'gym') return CUTOFF_GYM_COST;
    return CUTOFF_MISC_COST;
  }

  function computeLastTriggerNode(nodes, task) {
    if (!Array.isArray(nodes) || !nodes.length || !task) return -1;
    const kind = task.kind;
    if (kind === 'chapter_mega_raid') return -1;
    if (kind === 'roamer_hunt') {
      let lastIdx = -1;
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i]?.roamer != null) lastIdx = i;
      }
      return lastIdx;
    }
    if (kind === 'mega_wait_pickup') {
      const stoneKey = task.targetKey || task.meta?.key || null;
      const routeNames = extractTargetRouteNames(task);
      let lastIdx = -1;
      for (let i = 0; i < nodes.length; i++) {
        const nd = nodes[i];
        if (!nd) continue;
        if (stoneKey && nd.find?.gem === stoneKey) lastIdx = i;
        else if (lastIdx < 0 && routeNames.has(nd.name)) lastIdx = i;
      }
      return lastIdx;
    }
    if (
      kind === 'wild_mega_base' ||
      kind === 'timed_wild_mega' ||
      kind === 'timed_missing_dex' ||
      kind === 'rare_missing_dex' ||
      kind === 'cofarm_route'
    ) {
      const routeNames = extractTargetRouteNames(task);
      if (!routeNames.size) return -1;
      const skipIndoor = Boolean(task.meta?.when && task.meta.when !== 'base' && task.meta.when !== 'day' && task.meta.when !== 'night');
      let cumulativeCost = CUTOFF_RESET_OVERHEAD;
      let matchedCount = 0;
      let bestIdx = -1;
      let bestEff = -1;
      for (let i = 0; i < nodes.length; i++) {
        const nd = nodes[i];
        if (!nd) continue;
        cumulativeCost += cutoffNodeCost(nd);
        if (nd.type !== 'wild' || nd.special) continue;
        if (!routeNames.has(nd.name)) continue;
        if (skipIndoor && nd.indoor) continue;
        matchedCount += 1;
        const eff = matchedCount / cumulativeCost;
        if (eff >= bestEff - 1e-12) {
          bestEff = eff;
          bestIdx = i;
        }
      }
      return bestIdx;
    }
    return -1;
  }

  // 过末节点立即截断重置：当刷野外超级石/图鉴已越过本章最优最后刷新格且非战斗/弹窗时，安全触发同章重开
  function shouldTriggerCutoffReset(s, task, opts) {
    if (!s || !s.adv || !task) return false;
    const kind = task.kind;
    if (
      kind !== 'wild_mega_base' &&
      kind !== 'timed_wild_mega' &&
      kind !== 'timed_missing_dex' &&
      kind !== 'rare_missing_dex' &&
      kind !== 'cofarm_route' &&
      kind !== 'roamer_hunt'
    ) {
      return false;
    }
    const a = s.adv;
    if (a.zone || a.event || a.league || a.tower || a.pending || a.paused) return false;
    if (a.battle) return false;
    if (P.pilotSteps?.modal?.() || hasBlockingFx()) return false;
    const nodes = Array.isArray(a.nodes) ? a.nodes : null;
    if (!nodes || !nodes.length) return false;
    const curNode = Number.isInteger(opts?.liveNodeIdx) && opts.liveNodeIdx >= 0
      ? opts.liveNodeIdx
      : (Number.isInteger(a.node) ? a.node : Math.max(0, Math.floor(Number(a.node) || 0)));
    const lastIdx = computeLastTriggerNode(nodes, task);
    if (lastIdx < 0 || lastIdx >= nodes.length - 1) return false;
    if (curNode <= lastIdx) return false;
    // Never skip ahead golden gem pickup tiles!
    for (let i = curNode; i < nodes.length; i++) {
      if (nodes[i]?.find?.gem) return false;
    }
    return true;
  }

  function formatRangeTag(range) {
    if (!range) return '';
    const cur1 = range.curNode + 1;
    const min1 = range.minNode + 1;
    const max1 = range.maxNode + 1;
    const span = min1 === max1 ? '第 ' + min1 + ' 格' : '第 ' + min1 + '–' + max1 + ' 格';
    return '第 ' + cur1 + '/' + range.totalNodes + ' 格 · 目标区 ' + span;
  }

  function resolveChapterEntry(s, ch) {
    if (!Number.isInteger(ch) || ch < 0) return null;
    const unlocked = Number(s?.adv?.unlocked);
    if (Number.isFinite(unlocked) && ch > unlocked) return null;
    const D = P.data;
    const regIdx = D?.chapters?.[ch];
    const reg = D?.regions?.[regIdx]?.key || 'kanto';
    if (D?.regions && P.world && s?.adv) {
      try {
        if (!P.world(s).regionUnlocked(reg)) return null;
      } catch (e) { /* allow minimal test fixture */ }
    }
    const chapter = (D?.chapterNames && D.chapterNames[ch]) || ('第 ' + (ch + 1) + ' 章');
    return { kind: 'chapter', ch, reg, chapter };
  }

  function resolveChapterForTask(s, task, world) {
    if (!task) return null;
    const Overlay = getOverlay();
    if (Number.isInteger(task.chapter)) return resolveChapterEntry(s, task.chapter);
    if (Array.isArray(task.chapter)) {
      const when = task.meta?.when || task.when || null;
      const isWeatherCond = Boolean(when && Overlay?.WEATHER_CONFIG?.TYPES && Object.prototype.hasOwnProperty.call(Overlay.WEATHER_CONFIG.TYPES, when));
      if (isWeatherCond && world) {
        const routes = Array.isArray(task.route) ? task.route : [];
        const wxMap = world.weather;
        const rWxMap = world.routeWeather;
        for (let i = 0; i < task.chapter.length; i++) {
          const ch = task.chapter[i];
          const rKey = routes[i] || null;
          const matched = (typeof wxMap === 'string' && wxMap === when) ||
            (rKey && rWxMap && rWxMap[rKey] === when) ||
            (wxMap && typeof wxMap === 'object' && (wxMap[ch] === when || wxMap[String(ch)] === when));
          if (!matched) continue;
          const entry = resolveChapterEntry(s, ch);
          if (entry) return entry;
        }
      }
      for (const ch of task.chapter) {
        const entry = resolveChapterEntry(s, ch);
        if (entry) return entry;
      }
      return null;
    }
    if (Number.isInteger(task.meta?.chapter)) return resolveChapterEntry(s, task.meta.chapter);
    const rk = task.routeZh || task.route;
    if (rk && typeof rk === 'string') {
      const Planner = getPlanner();
      if (Planner && typeof Planner.resolveChapterForRouteZh === 'function') {
        const chNum = Planner.resolveChapterForRouteZh(rk);
        if (Number.isInteger(chNum)) return resolveChapterEntry(s, chNum);
      }
      if (Overlay?.ZH_ROUTE_WEATHER_MAP && Object.prototype.hasOwnProperty.call(Overlay.ZH_ROUTE_WEATHER_MAP, rk)) {
        const chNum = Overlay.ZH_ROUTE_WEATHER_MAP[rk][0];
        if (Number.isInteger(chNum)) return resolveChapterEntry(s, chNum);
      }
    }
    return null;
  }

  function lookupMon(s, uid) {
    return arr(s?.mons).find((m) => eq(m?.uid, uid)) || null;
  }

  function locateUnavailableMonReason(s, uid) {
    const u = String(uid ?? '');
    if (!u || !s) return '原队伍成员暂不在电脑中。';
    if (arr(s.pension?.mons).some((x) => eq(x?.mon?.uid, u))) {
      return '原队伍成员正在培育屋寄放中，请先领回后再还原。';
    }
    if (arr(s.under?.slots).some((sl) => arr(sl?.mons).some((m) => eq(m?.uid, u)))) {
      return '原队伍成员正在地下探险中，领回后再还原。';
    }
    const trading = [
      s.tradeOut?.mon,
      ...arr(s.worldOuts).map((x) => x?.mon),
      s.tradeIn?.mon,
      ...arr(s.mktOut).map((x) => x?.mon),
    ];
    if (trading.some((m) => eq(m?.uid, u))) {
      return '原队伍成员正在交易中，暂无法归队。';
    }
    return '队员不在电脑中，等待返回。';
  }

  const SINGLE_FORM_BASES = Object.freeze(new Set([386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720]));

  function monConflict(m, n) {
    if (!m || !n) return false;
    if (P.autoUp && typeof P.autoUp.conflict === 'function' && Array.isArray(P.data?.forms?.single) && P.data.forms.single.length > 0) {
      try { return P.autoUp.conflict(m, n); } catch (e) { /* fallback below */ }
    }
    const mid = Number(m.id);
    const nid = Number(n.id);
    if ((m.uid != null && m.uid !== '' && n.uid != null && n.uid !== '' && eq(m.uid, n.uid)) || (mid === nid && !!m.shiny === !!n.shiny)) return true;
    const Overlay = getOverlay();
    const isMega = (id) => (P.dex?.isMega ? P.dex.isMega(id) : Overlay?.isMegaId(id));
    if (isMega(mid) && isMega(nid)) return true;
    const baseOf = (id) => (P.dex?.baseOf ? P.dex.baseOf(id) : Overlay?.baseSpeciesId(id));
    const base = baseOf(mid);
    const singleList = P.data?.forms?.single;
    const isSingle = Array.isArray(singleList) && singleList.length > 0
      ? singleList.includes(base)
      : SINGLE_FORM_BASES.has(base);
    if (base && isSingle && baseOf(nid) === base) return true;
    return [[643, 64602], [644, 64601]].some(([a, b]) => (mid === a && nid === b) || (mid === b && nid === a));
  }

  function computeNextMove(s, targetTeam, opts) {
    const removeExtraFirst = Boolean(opts && opts.removeExtraFirst);
    if (!removeExtraFirst && P.autoUp && typeof P.autoUp.nextMove === 'function') {
      try { return P.autoUp.nextMove(s, targetTeam); } catch (e) { /* fallback below */ }
    }
    const team = arr(s?.team).map(String);
    const goal = arr(targetTeam).map(String);
    if (!goal.length || goal.length > 6 || new Set(goal).size !== goal.length) return { why: '目标队伍不完整。' };
    for (let i = 0; i < goal.length; i++) {
      const m = lookupMon(s, goal[i]);
      if (!m) return { why: locateUnavailableMonReason(s, goal[i]) };
      if (goal.slice(0, i).some((k) => monConflict(m, lookupMon(s, k)))) return { why: '目标队伍包含互斥个体。' };
    }
    if (sameArr(team, goal)) return null;

    const missing = goal.filter((k) => !team.includes(k));
    const extraIndices = [];
    for (let i = 0; i < team.length; i++) {
      if (!goal.includes(team[i])) extraIndices.push(i);
    }

    // When restoring/swapping safely with removeExtraFirst:
    // Remove extra/swapped mon FIRST when party is 6/6, when team has surplus members, or when an extra mon
    // conflicts (Mega / same-species / single-form / TEAM_APART) with an incoming mon. Keep >= 1 mon in party.
    if (removeExtraFirst && extraIndices.length > 0 && team.length > 1) {
      const missingMons = missing.map((u) => lookupMon(s, u)).filter(Boolean);
      let rmIdx = -1;
      for (let i = extraIndices.length - 1; i >= 0; i--) {
        const idx = extraIndices[i];
        const em = lookupMon(s, team[idx]);
        if (em && missingMons.some((mm) => monConflict(em, mm))) {
          rmIdx = idx;
          break;
        }
      }
      if (rmIdx < 0 && (missing.length === 0 || team.length >= 6)) {
        rmIdx = extraIndices[extraIndices.length - 1];
      }
      if (rmIdx >= 0) {
        return {
          kind: 'out',
          uid: team[rmIdx],
          index: rmIdx,
          expected: team.filter((_, i) => i !== rmIdx),
        };
      }
    }

    if (missing.length > 0) {
      // If an open slot exists at team.length and goal[team.length] is missing, place it directly into its final slot.
      const add = (team.length < 6 && goal[team.length] && missing.includes(goal[team.length]))
        ? goal[team.length]
        : missing[0];
      const m = lookupMon(s, add);
      const clash = team.findIndex((u) => monConflict(m, lookupMon(s, u)));
      let to = clash >= 0 ? clash : (team.length < 6 ? team.length : team.findIndex((k) => !goal.includes(k)));
      if (to < 0) to = team.length;
      if (to >= 6) return { why: '没有可替换的位置。' };
      const expected = team.slice();
      expected[to] = add;
      return { kind: 'in', uid: add, to, expected };
    }
    if (team.length > goal.length) {
      const index = extraIndices.length > 0 ? extraIndices[extraIndices.length - 1] : team.findIndex((u) => !goal.includes(u));
      return { kind: 'out', uid: team[index], index, expected: team.filter((_, i) => i !== index) };
    }
    const to = goal.findIndex((x, i) => x !== team[i]);
    const index = team.indexOf(goal[to]);
    const expected = team.slice();
    [expected[to], expected[index]] = [expected[index], expected[to]];
    return { kind: 'swap', uid: team[index], index, to, expected };
  }

  function buildSpotParty(s, requiredUids, baseTeam) {
    const req = arr(requiredUids).map(String).filter(Boolean);
    if (!req.length) return { ok: false, why: '缺少据点必需宝可梦。' };
    const reqMons = req.map((u) => lookupMon(s, u));
    if (reqMons.some((m) => !m)) return { ok: false, why: '据点所需宝可梦当前不在电脑中。' };
    for (let i = 0; i < reqMons.length; i++) {
      for (let j = i + 1; j < reqMons.length; j++) {
        if (monConflict(reqMons[i], reqMons[j])) return { ok: false, why: '据点所需宝可梦互斥，无法同时上阵。' };
      }
    }
    const curTeam = arr(s?.team).map(String);
    const seedRaw = Array.isArray(baseTeam) && baseTeam.length ? baseTeam.map(String) : curTeam;
    const seedValid = seedRaw.filter((u) => Boolean(lookupMon(s, u)));
    const donorTeam = seedValid.length ? seedValid : curTeam;
    if (req.every((u) => curTeam.includes(u)) && !Array.isArray(baseTeam)) {
      return { ok: true, team: curTeam, alreadyReady: true };
    }
    const maxSize = Math.min(6, Math.max(donorTeam.length, curTeam.length, req.length));
    const target = [];
    // Keep original non-conflicting team members first, reserving room for all required UIDs
    const keepSlots = Math.max(0, maxSize - req.length);
    for (const u of donorTeam) {
      if (req.includes(u)) continue;
      if (target.length >= keepSlots) break;
      const m = lookupMon(s, u);
      if (!m) continue;
      if (reqMons.some((rm) => monConflict(m, rm))) continue;
      if (target.some((tu) => monConflict(m, lookupMon(s, tu)))) continue;
      target.push(u);
    }
    for (const u of req) {
      if (target.length < 6 && !target.includes(u)) target.push(u);
    }
    return { ok: true, team: target, alreadyReady: sameArr(curTeam, target) };
  }

  // =========================================================================
  // Phase 2: Guided Protection, Auto-up Enqueue, Confirmed Travel, Alerts
  // =========================================================================
  function getReservedUids(s) {
    const State = getState();
    const Planner = getPlanner();
    if (!s || !State) return [];
    const cfg = State.getCfg(s);
    const snap = State.getSnapshot(s);
    const hasPendingSnapTeam = Boolean(
      snap &&
      Array.isArray(snap.team) &&
      snap.team.length > 0 &&
      (cfg.mode !== 'off' || !sameArr(arr(s.team).map(String), snap.team.map(String)))
    );
    if (cfg.mode === 'off' && !hasPendingSnapTeam) return [];
    const out = new Set();
    if (cfg.mode !== 'off' && cfg.protectSpotMons && Planner && typeof Planner.getProtectedUids === 'function') {
      for (const uid of arr(Planner.getProtectedUids(s, {
        onlyAvailable: false,
        includePartyEvos: Boolean(cfg.protectPartyEvos),
      }))) {
        if (uid != null && uid !== '') out.add(String(uid));
      }
    }
    if (hasPendingSnapTeam) {
      for (const uid of snap.team) {
        if (uid != null && uid !== '') out.add(String(uid));
      }
    }
    return [...out];
  }

  function enqueueEvoBatchToAutoUp(s, opts) {
    const Planner = getPlanner();
    const pilot = P.pilot;
    if (!s || !Planner || !pilot) return { added: [], skipped: 0, total: 0, error: '未就绪' };
    const o = opts && typeof opts === 'object' ? opts : {};
    const dex = Planner.evaluateDex(s, buildPlannerContext(s));
    const needList = arr(dex?.missing?.needXpEvo);
    const filterUids = Array.isArray(o.uids) ? new Set(o.uids.map(String)) : null;
    const limit = Number.isFinite(Number(o.limit)) && Number(o.limit) > 0 ? Math.floor(Number(o.limit)) : needList.length;

    const pCfg = pilot.load(s);
    const existing = arr(pCfg.upList).slice();
    const existingUids = new Set(existing.map((x) => String(x?.uid ?? x)));
    const leadUids = new Set(P.rotation ? P.rotation.ids(pCfg.upLeads) : arr(pCfg.upLeads).map(String));
    const roster = P.rotation ? P.rotation.combine(s) : new Map(arr(s.mons).map((m) => [String(m.uid), m]));

    const added = [];
    let skipped = 0;

    for (const entry of needList) {
      if (added.length >= limit) break;
      const uid = String(entry.uid || '');
      if (!uid) continue;
      if (filterUids && !filterUids.has(uid)) continue;
      if (existingUids.has(uid) || leadUids.has(uid)) {
        skipped++;
        continue;
      }
      const mon = roster.get(uid);
      const goal = Math.max(1, Math.min(100, Math.floor(Number(entry.goalLv) || 100)));
      if (!mon || mon.level >= goal) {
        skipped++;
        continue;
      }
      const row = { uid, goal };
      existing.push(row);
      existingUids.add(uid);
      added.push(Object.assign({}, entry, row));
    }

    if (added.length > 0) {
      pilot.put('upList', existing);
    }
    return { added, skipped, total: existing.length };
  }

  function hasBlockingFx() {
    if (typeof root.document === 'undefined' || typeof root.document.querySelector !== 'function') return false;
    return Boolean(root.document.querySelector('#evt-pick.open,.lk-fx,.rc-fx,.capture-fx,.evo-fx'));
  }

  function checkDomReady() {
    const doc = typeof root.document !== 'undefined' ? root.document : null;
    if (!doc) return { ok: true };
    if (doc.body?.classList?.contains('titled')) {
      return { ok: false, why: '当前停留在标题界面，等待进入游戏' };
    }
    if (typeof doc.querySelector === 'function') {
      if (!doc.querySelector('#app #tabs')) {
        return { ok: false, why: '等待游戏主界面加载完成' };
      }
      if (doc.querySelector('#modal-root .cl-modal,.sleep-fx')) {
        return { ok: false, why: '等待游戏恢复或休眠演出结束' };
      }
    }
    return { ok: true };
  }

  function getZoneId(zone) {
    if (zone == null) return null;
    if (typeof zone === 'number') return Number.isFinite(zone) ? zone : null;
    if (typeof zone === 'object') {
      const id = Number(zone.id);
      return Number.isFinite(id) ? id : null;
    }
    return null;
  }

  function isMegaChapterZone(zone) {
    const id = getZoneId(zone);
    return id != null && id >= 9000000;
  }

  function roadUids(s) {
    if (!Array.isArray(s?.road)) return null;
    return s.road
      .map((x) => String(x && typeof x === 'object' ? (x.uid ?? '') : (x ?? '')))
      .filter(Boolean);
  }

  function isTeamLiveOnRoad(s, wantTeam) {
    const road = roadUids(s);
    if (road === null) return true;
    if (isMegaChapterZone(s?.adv?.zone)) return false;
    const want = arr(wantTeam).map(String).filter(Boolean);
    if (!want.length) return true;
    return sameArr(road, want);
  }

  function isSpotPartyLiveOnRoad(s, requiredUids) {
    const road = roadUids(s);
    if (road === null) return true;
    if (isMegaChapterZone(s?.adv?.zone)) return false;
    const req = arr(requiredUids).map(String).filter(Boolean);
    if (!req.length) return true;
    const Overlay = getOverlay();
    const baseOf = (id) => (P.dex?.baseOf ? P.dex.baseOf(id) : (Overlay?.baseSpeciesId?.(id) || Number(id)));
    const roadBaseIds = new Set(
      road
        .map((u) => {
          const m = lookupMon(s, u);
          return m ? baseOf(m.id) : null;
        })
        .filter((x) => x != null)
    );
    return req.every((u) => {
      if (road.includes(u)) return true;
      const m = lookupMon(s, u);
      return Boolean(m && roadBaseIds.has(baseOf(m.id)));
    });
  }

  function isBenignMegaGemModal(dialog) {
    if (!dialog) return false;
    if (typeof dialog.matches !== 'function' || !dialog.matches('#modal-root .modal.dexcard-modal.gf-modal:not(.mon-modal):not(.up-modal):not(.ev-modal):not(.dev-modal)')) {
      return false;
    }
    if (dialog.querySelector?.('.rel-btn,.dc-candy,[data-price],.danger,input,select')) return false;
    const all = dialog.querySelectorAll ? dialog.querySelectorAll('.modal-actions button') : [];
    const yes = all[0];
    if (all.length !== 1 || !yes || yes.disabled || yes.isConnected === false || yes.getAttribute?.('aria-disabled') === 'true') {
      return false;
    }
    if (typeof yes.matches === 'function' && !yes.matches('.gold:not(.danger)')) return false;
    if (typeof yes.getClientRects === 'function' && yes.getClientRects().length === 0) return false;
    if (typeof root.getComputedStyle === 'function') {
      try {
        if (root.getComputedStyle(yes)?.visibility === 'hidden') return false;
      } catch (e) { /* ignore */ }
    }
    return true;
  }

  function isBenignCaptureNoticeModal(dialog) {
    if (!dialog) return false;
    if (
      typeof dialog.matches !== 'function' ||
      !dialog.matches('#modal-root .modal.dexcard-modal:not(.gf-modal):not(.mon-modal):not(.up-modal):not(.oc-modal):not(.ug-back):not(.dp-modal):not(.mkc-modal):not(.nw-modal):not(.ev-modal):not(.dev-modal)')
    ) {
      return false;
    }
    if (dialog.querySelector?.('.rel-btn,.dc-candy,[data-price],.danger,input,select,.evo-recap')) return false;
    const all = dialog.querySelectorAll ? dialog.querySelectorAll('.modal-actions button') : [];
    const yes = all[0];
    if (all.length !== 1 || !yes || yes.disabled || yes.isConnected === false || yes.getAttribute?.('aria-disabled') === 'true') {
      return false;
    }
    if (typeof yes.matches === 'function' && !yes.matches('.gold:not(.danger)')) return false;
    if (typeof yes.getClientRects === 'function' && yes.getClientRects().length === 0) return false;
    if (typeof root.getComputedStyle === 'function') {
      try {
        if (root.getComputedStyle(yes)?.visibility === 'hidden') return false;
      } catch (e) { /* ignore */ }
    }
    return true;
  }

  function isBenignNoticeModal(dialog) {
    return isBenignMegaGemModal(dialog) || isBenignCaptureNoticeModal(dialog);
  }

  async function dismissBenignMegaGemModal(ctx) {
    const dialog = P.pilotSteps?.modal?.();
    const isGem = isBenignMegaGemModal(dialog);
    const isCap = !isGem && isBenignCaptureNoticeModal(dialog);
    if (!isGem && !isCap) return false;
    const yes = dialog.querySelector?.('.modal-actions button.gold:not(.danger)') || dialog.querySelectorAll?.('.modal-actions button')?.[0];
    if (!yes || typeof yes.click !== 'function') return false;
    const domReady = checkDomReady();
    if (!domReady.ok) return false;
    const State = getState();
    yes.click();
    const deadline = Date.now() + 1800;
    while (Date.now() < deadline && P.pilotSteps?.modal?.() === dialog) {
      await delayMs(60);
    }
    if (P.pilotSteps?.modal?.() !== dialog) {
      await delayMs(120);
      const statusMsg = isGem ? '已自动确认超级石获得弹窗' : '已自动确认新捕获/异色图鉴提示弹窗';
      const logMsg = isGem ? '已自动确认超级石获得提示（.gf-modal）' : '已自动确认新捕获/异色图鉴卡片（.dexcard-modal）';
      if (State) {
        State.session.status = statusMsg;
        State.pushLog(logMsg);
      }
      if (typeof ctx?.note === 'function') ctx.note(statusMsg, true);
      return true;
    }
    return false;
  }

  function resolveMegaRaidZoneId(task) {
    if (!task || task.kind !== 'chapter_mega_raid') return null;
    const Overlay = getOverlay();
    const key = task.targetKey || task.meta?.key || task.meta?.stoneKey || null;
    let megaId = Number(task.targetId || task.meta?.megaId || 0);
    if ((!Number.isFinite(megaId) || megaId < 70000) && key && Overlay?.MEGA_BY_KEY?.[key]) {
      megaId = Number(Overlay.MEGA_BY_KEY[key].megaId || 0);
    }
    if (!Number.isFinite(megaId) || megaId <= 0) return null;
    return megaId >= 9000000 ? megaId : 9000000 + megaId;
  }

  function cssEscapeVal(v) {
    return typeof root.CSS !== 'undefined' && typeof root.CSS.escape === 'function'
      ? root.CSS.escape(String(v))
      : String(v).replace(/["\\]/g, '\\$&');
  }

  function towerWait(tower) {
    return '当前处于' + (tower.kind === 'candy' ? '糖果工厂' : '对战塔') + '中，退出后自动接管';
  }

  function safeAdventureState(s, opts) {
    const domReady = checkDomReady();
    if (!domReady.ok) return { ok: false, why: domReady.why };
    const a = s?.adv;
    if (!a) return { ok: false, why: '等待读取冒险状态。' };
    const allowMegaZone = Boolean(opts?.allowMegaChapterZone) && isMegaChapterZone(a.zone);
    if (a.tower) return { ok: false, why: towerWait(a.tower) };
    if ((a.zone && !allowMegaZone) || a.event || a.league || a.pending || a.paused || (a.battle?.boss && !allowMegaZone)) {
      return { ok: false, why: '当前正在活动、首领战、暂停或剧情选择中，暂不切换章节。' };
    }
    if (P.pilotSteps?.modal?.()) return { ok: false, why: '请先关闭游戏内的提示弹窗。' };
    if (hasBlockingFx()) return { ok: false, why: '等待游戏演出或编队窗口结束。' };
    return { ok: true };
  }

  // Sleep helper (safe in browser & Node)
  const delayMs = (ms) => new Promise((resolve) => {
    if (typeof root.setTimeout === 'function') root.setTimeout(resolve, ms);
    else resolve();
  });

  function scrollTeamScreenTop() {
    try {
      if (typeof root.scrollTo === 'function') {
        try { root.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
        catch (e) { root.scrollTo(0, 0); }
      }
      if (root.document?.documentElement) root.document.documentElement.scrollTop = 0;
      if (root.document?.body) root.document.body.scrollTop = 0;
    } catch (e) { /* ignore */ }
  }

  function setSearchField(act, el, val) {
    if (!el) return;
    if (act && typeof act.field === 'function') {
      act.field(el, val);
      return;
    }
    el.value = String(val);
    if (typeof root.Event === 'function') {
      el.dispatchEvent(new root.Event('input', { bubbles: true }));
    }
  }

  async function clearTeamPcFilters(act, check) {
    const doc = root.document;
    const select = P.pilotSteps?.select;
    if (!doc || !select || !act || typeof act.click !== 'function') return;
    const scope = '#screen-team.active';
    const prefix = scope + ' #pc-';
    const safe = () => Boolean(doc.querySelector(scope)) && !P.pilotSteps?.modal?.() && !doc.querySelector('#evt-pick.open');
    const tapFilter = async (sel) => {
      const el = select(sel);
      if (!el || !safe()) return;
      await act.click(el, '清除电脑筛选', { before: safe, refind: () => select(sel), delay: 180 });
    };
    const panel = prefix + 'sf .sf-f';
    const sort = prefix + 'sf .sf-s';
    for (const toggle of [panel, sort]) {
      if (select(toggle + '[aria-expanded="true"]')) await tapFilter(toggle);
    }
    const chips = prefix + 'active button[data-clear]';
    if (select(chips + '[data-clear="all"]')) {
      await tapFilter(chips + '[data-clear="all"]');
    } else {
      let guard = 0;
      while (guard++ < 8 && select(chips + ':not([data-clear="q"])')) {
        await tapFilter(chips + ':not([data-clear="q"])');
      }
    }
    if (select(prefix + 'shiny.on')) await tapFilter(prefix + 'shiny.on');
    if (select(prefix + 'fav.on')) await tapFilter(prefix + 'fav.on');
    const count = () => Number(doc.querySelector(panel + ' .sf-n')?.textContent || 0);
    if (count() > 0 && select(panel)) {
      await tapFilter(panel);
      const reset = prefix + 'sf .sf-fp button.sf-clr[data-clr="*"]';
      if (select(reset)) await tapFilter(reset);
      if (select(panel + '[aria-expanded="true"]')) await tapFilter(panel);
    }
    const search = doc.querySelector(prefix + 'search');
    if (search && search.value) {
      setSearchField(act, search, '');
      await delayMs(240);
      if (typeof check === 'function') check();
    }
  }

  function dispatchTeamPointerDrag(doc, src, a, b) {
    const PE = root.PointerEvent;
    if (typeof PE !== 'function') return false;
    const fire = (target, type, x, y, buttons) => {
      target.dispatchEvent(new PE(type, {
        bubbles: true,
        cancelable: true,
        isPrimary: true,
        pointerType: 'mouse',
        pointerId: 19,
        button: 0,
        buttons,
        clientX: x,
        clientY: y,
      }));
    };
    // Clear any stale synthetic drag left over on pointerId 19 before starting a new drag
    fire(doc, 'pointercancel', a.x, a.y, 0);
    fire(src, 'pointerdown', a.x, a.y, 1);
    fire(doc, 'pointermove', a.x + 12, a.y + 2, 1);
    fire(doc, 'pointermove', (a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 1);
    fire(doc, 'pointermove', b.x, b.y, 1);
    fire(doc, 'pointerup', b.x, b.y, 0);
    return true;
  }

  // Robust DOM team-swap executor for live v0.6.332 #screen-team:
  //  1) Clears PC filters/search completely before operating
  //  2) For kind==='in': narrows #pc-search by exact mon.id / dex num / name FIRST so the target card
  //     renders at row 0 right beneath #team-slots, preventing offscreen VGrid scrollIntoView & #team-mini races
  //  3) Scrolls window to (0, 0) so #team-slots is stationary at top and #team-mini is hidden
  //  4) For kind==='out': clamps drop point inside visible #pc-grid bounds (never y = 8000px offscreen)
  //  5) Re-queries live DOM nodes immediately before drag and retries once if a background battle tick shifts layout
  //  6) Falls back seamlessly to act.changeTeam(move, valid) in DOM-less unit test environments
  async function changeTeamSmart(ctx, move, valid) {
    const { act, check, read, note } = ctx;
    const doc = typeof root.document !== 'undefined' ? root.document : null;
    const select = P.pilotSteps?.select;
    const canUseDirectDom = Boolean(
      doc &&
      typeof doc.querySelector === 'function' &&
      typeof root.PointerEvent === 'function' &&
      select &&
      act &&
      typeof act.screen === 'function' &&
      typeof act.wait === 'function' &&
      doc.querySelector('#screen-team')
    );
    if (!canUseDirectDom) {
      return act.changeTeam(move, valid);
    }

    const State = getState();
    const setStatus = (msg) => {
      if (State) State.session.status = msg;
      if (typeof note === 'function') note(msg);
    };
    const getSlotsEl = () => doc.querySelector('#team-mini.show') || doc.querySelector('#team-slots');
    const rectCenter = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, w: r.width, h: r.height };
    };
    const monName = (uid) => {
      const m = lookupMon(read(), uid);
      if (!m) return String(uid);
      if (P.dex?.name) return P.dex.name(m.id);
      return getOverlay()?.speciesName?.(m.id) || ('#' + m.id);
    };

    await act.screen('team');
    if (typeof check === 'function') check();

    const oldTeam = arr(read()?.team).map(String);
    const isValid = () => sameArr(arr(read()?.team).map(String), oldTeam) && (typeof valid !== 'function' || valid());
    if (!isValid()) return false;

    const searchEl = doc.querySelector('#screen-team #pc-search');
    const prevSearch = searchEl ? String(searchEl.value || '') : '';
    const escapedUid = cssEscapeVal(move.uid);

    const tryAttempt = async () => {
      await clearTeamPcFilters(act, check);
      scrollTeamScreenTop();
      await delayMs(160);
      if (typeof check === 'function') check();
      if (!isValid() || P.pilotSteps?.modal?.()) return { aborted: true };

      if (move.kind === 'in') {
        const curSave = read();
        const mon = lookupMon(curSave, move.uid);
        if (!mon) throw new Error(locateUnavailableMonReason(curSave, move.uid));
        if (arr(curSave.team).map(String).includes(String(move.uid))) {
          return { done: true, team: arr(curSave.team).map(String) };
        }
        const findCell = () => select('#screen-team.active #pc-grid .pc-cell[data-uid="' + escapedUid + '"]:not(.ug-out)');
        const baseNum = P.dex?.num ? P.dex.num(mon.id) : (getOverlay()?.baseSpeciesId?.(mon.id) || mon.id);
        const spName = P.dex?.name ? P.dex.name(mon.id) : (getOverlay()?.speciesName?.(mon.id) || '');
        const terms = [];
        for (const t of [String(mon.id), String(baseNum), spName, '']) {
          if (t != null && !terms.includes(t)) terms.push(t);
        }
        const input = doc.querySelector('#screen-team #pc-search');
        let src = null;
        for (const term of terms) {
          if (input) {
            setSearchField(act, input, term);
            await delayMs(260);
            if (typeof check === 'function') check();
          }
          scrollTeamScreenTop();
          await delayMs(120);
          src = findCell();
          if (src && !src.dataset.out) break;
        }
        if (!src || src.dataset.out) {
          throw new Error('筛选已清空，仍找不到 ' + monName(move.uid) + '，请确认队员是否在寄放、探险或其他活动中。');
        }
        if (!isValid() || P.pilotSteps?.modal?.()) return { aborted: true };

        // Re-query fresh live DOM nodes right before drag
        scrollTeamScreenTop();
        await delayMs(120);
        src = findCell();
        const slotsEl = getSlotsEl();
        const dst = slotsEl && slotsEl.children ? slotsEl.children[move.to] : null;
        if (!src || !dst || src.dataset.uid !== String(move.uid)) {
          return { retry: true, why: '队伍或电脑槽位在操作前发生变化。' };
        }
        const expectedSlotUid = oldTeam[move.to] != null ? String(oldTeam[move.to]) : '';
        if ((dst.dataset.teamUid || '') !== expectedSlotUid) {
          return { retry: true, why: '队伍槽位状态与存档不一致。' };
        }
        const a = rectCenter(src);
        const b = rectCenter(dst);
        if (!(a.w > 0 && a.h > 0 && b.w > 0 && b.h > 0)) {
          return { retry: true, why: '队伍或电脑槽位尚未完成排版。' };
        }
        setStatus('上阵 ' + monName(move.uid));
        dispatchTeamPointerDrag(doc, src, a, b);
      } else if (move.kind === 'out') {
        const slotsEl = getSlotsEl();
        const src = slotsEl && slotsEl.children ? slotsEl.children[move.index] : null;
        const grid = doc.querySelector('#screen-team.active #pc-grid');
        if (!src || !grid || src.dataset.uid !== String(move.uid)) {
          return { retry: true, why: '移出队员不在预期队伍槽位中。' };
        }
        const a = rectCenter(src);
        const gr = grid.getBoundingClientRect();
        if (!(a.w > 0 && a.h > 0 && gr.width > 0 && gr.height > 0)) {
          return { retry: true, why: '电脑列表尚未完成排版。' };
        }
        const vh = Number(root.innerHeight) || 720;
        const visTop = Math.max(gr.top, 0);
        const visBottom = Math.min(gr.bottom, vh);
        const dropY = visBottom > visTop + 20
          ? (visTop + Math.min(visBottom, visTop + 120)) * 0.5
          : (gr.top + Math.min(gr.height, 120) * 0.5);
        const b = { x: gr.left + gr.width * 0.5, y: dropY };
        setStatus('领队还原 · 移出 ' + monName(move.uid));
        dispatchTeamPointerDrag(doc, src, a, b);
      } else {
        const slotsEl = getSlotsEl();
        const src = slotsEl && slotsEl.children ? slotsEl.children[move.index] : null;
        const dst = slotsEl && slotsEl.children ? slotsEl.children[move.to] : null;
        if (!src || !dst || src.dataset.uid !== String(move.uid)) {
          return { retry: true, why: '调整顺序的队伍槽位发生变化。' };
        }
        const a = rectCenter(src);
        const b = rectCenter(dst);
        if (!(a.w > 0 && a.h > 0 && b.w > 0 && b.h > 0)) {
          return { retry: true, why: '队伍槽位尚未完成排版。' };
        }
        setStatus('调整顺序 · ' + monName(move.uid));
        dispatchTeamPointerDrag(doc, src, a, b);
      }

      try {
        const after = await act.wait(
          () => {
            const t = arr(read()?.team).map(String);
            return !sameArr(t, oldTeam) ? t : null;
          },
          '没有确认上阵变化，请检查互斥队员、电脑和队伍筛选。',
          4600
        );
        return { done: true, team: after };
      } catch (e) {
        return { retry: true, why: String(e?.message || e || '没有确认上阵变化，请检查互斥队员、电脑和队伍筛选。') };
      }
    };

    try {
      let lastWhy = '没有确认上阵变化，请检查互斥队员、电脑和队伍筛选。';
      for (let attempt = 0; attempt < 2; attempt++) {
        const res = await tryAttempt();
        if (res.aborted) return false;
        if (res.done) {
          if (Array.isArray(move.expected) && !sameArr(res.team, move.expected.map(String))) {
            // Confirm whether the intended membership change happened even if slot order shifted slightly
            const uidStr = String(move.uid);
            const membershipOk = move.kind === 'in'
              ? res.team.includes(uidStr)
              : move.kind === 'out'
                ? !res.team.includes(uidStr)
                : sameArr(res.team, move.expected.map(String));
            if (!membershipOk) {
              throw new Error('实际阵容与换队步骤不符，请检查当前队伍。');
            }
          }
          await delayMs(230);
          if (typeof check === 'function') check();
          return true;
        }
        if (res.why) lastWhy = res.why;
        await delayMs(260);
      }
      throw new Error(lastWhy);
    } finally {
      const curSearch = doc.querySelector('#screen-team #pc-search');
      const restoreVal = prevSearch && !sameArr(arr(read()?.team).map(String), oldTeam) ? '' : prevSearch;
      if (curSearch && curSearch.isConnected && curSearch.value !== restoreVal && !P.pilotSteps?.modal?.()) {
        setSearchField(act, curSearch, restoreVal);
        await delayMs(200);
      }
    }
  }

  // Enter Chapter Weather Mega Raid (超级团体战: [data-ch-tab="raid"] -> .mp-go[data-zone="9000000+megaId"])
  // NEVER falls back to [data-ch-tab="chapter"] / act.travel(), so it will NEVER enter normal chapter wild battles!
  async function enterMegaChapterRaid(ctx, dest, zoneId) {
    const { act, read } = ctx;
    const select = P.pilotSteps?.select;
    const getScreen = P.pilotSteps?.getScreen;
    if (act && typeof act.enterMegaRaid === 'function') {
      return act.enterMegaRaid(dest, zoneId);
    }
    if (!act || !select || typeof act.screen !== 'function' || typeof act.click !== 'function' || typeof act.wait !== 'function') {
      throw new Error('缺少超级团体战地图控制接口');
    }
    await act.screen('map');
    const findRow = () => select('#map-root .mp-row[data-ch="' + dest.ch + '"]');
    if (!findRow()) {
      const regBtn = select('#map-root .rg.open[data-rg="' + cssEscapeVal(dest.reg) + '"]');
      if (regBtn) await act.click(regBtn, '切换到目标地区');
    }
    const rowEl = await act.wait(findRow, '没有找到目标超级团体战所在章节。');
    const goSel = '#map-root .mp-go[data-zone="' + zoneId + '"]:not([disabled])';
    const raidTabSel = '#map-root .mp-det [data-ch-tab="raid"]';
    // Narrow/Side-Panel viewports keep .pg-info drawer closed even when .mp-row already has .sel!
    if (!select(goSel) && !select(raidTabSel)) {
      await act.click(rowEl, '打开 ' + dest.chapter + ' 详情');
    } else if (!rowEl.classList?.contains('sel')) {
      await act.click(rowEl, '选择 ' + dest.chapter);
    }
    try {
      await act.wait(() => select(goSel) || select(raidTabSel), '等待章节详情加载', 2000);
    } catch (e) { /* continue to explicit wait below */ }
    const raidTab = select(raidTabSel);
    if (raidTab && !raidTab.classList?.contains('on')) {
      await act.click(raidTab, '切换至超级团体战');
    }
    const curZoneTeam = read()?.eventTeams?.['zone:' + zoneId];
    if (!Array.isArray(curZoneTeam) || curZoneTeam.length === 0) {
      const teamBtn = select('#map-root .mp-det [data-lz-team="' + zoneId + '"]');
      if (teamBtn) {
        await act.click(teamBtn, '配置超级团体战队伍');
        const optBtn = await act.wait(() => select('#evt-pick.open #evt-opt'), '等待团体战推荐配队按钮', 3000).catch(() => null);
        if (optBtn) {
          await act.click(optBtn, '一键采用推荐团体战队伍');
          await delayMs(420);
        }
        const closeBtn = select('#evt-pick.open [data-evt-close]');
        if (closeBtn) {
          await act.click(closeBtn, '关闭团体战配队窗口');
          await delayMs(180);
        }
      }
    }
    const goBtn = await act.wait(() => select(goSel), '当前章节的超级团体战窗口暂未开放，未进入普通章节。');
    const clicked = await act.click(goBtn, '进入超级团体战 · ' + dest.chapter, {
      before: () => {
        const a = read()?.adv;
        return Boolean(a && !a.event && !a.tower && !a.league && !a.pending && !a.paused && (!a.zone || isMegaChapterZone(a.zone)));
      },
      commit: () => {
        if (P.returnScreen && typeof P.returnScreen.visit === 'function') {
          P.returnScreen.visit('adventure');
        }
      },
    });
    if (!clicked) return false;
    await act.wait(
      () => {
        const a = read()?.adv;
        return getZoneId(a?.zone) === zoneId && (!getScreen || getScreen() === 'adventure');
      },
      '进入超级团体战未获确认，请检查游戏画面。',
      7800
    );
    return true;
  }

  // Travel to or restart a regular chapter, handling:
  //  1) Narrow/Side-Panel drawer mode where .pg-info is collapsed even when .mp-row already has .sel (Da=0 -> click row sets Da=2)
  //  2) Active Chapter Mega Raid tab auto-selected on .mp-det (click [data-ch-tab="chapter"]:not(.on) first)
  //  3) Exiting an active Chapter Mega Raid (s.adv.zone >= 9000000) cleanly via .mp-go[data-go="<ch>"]
  async function travelToChapterSmart(ctx, s, dest, restart) {
    const { act, read } = ctx;
    const isRestart = Boolean(restart);
    const select = P.pilotSteps?.select;
    const getScreen = P.pilotSteps?.getScreen;
    if (!act || !select || typeof act.screen !== 'function' || typeof act.click !== 'function' || typeof act.wait !== 'function') {
      return act.travel(dest, isRestart);
    }
    await act.screen('map');
    const findRow = () => select('#map-root .mp-row[data-ch="' + dest.ch + '"]');
    if (!findRow()) {
      const regBtn = select('#map-root .rg.open[data-rg="' + cssEscapeVal(dest.reg) + '"]');
      if (regBtn) await act.click(regBtn, '切换到目标地区');
    }
    const rowEl = await act.wait(findRow, '没有找到目标章节「' + dest.chapter + '」。');
    const primarySel = isRestart
      ? '#map-root .mp-restart[data-restart="' + dest.ch + '"]'
      : '#map-root .mp-go[data-go="' + dest.ch + '"]';
    const fallbackGoSel = '#map-root .mp-go[data-go="' + dest.ch + '"]';
    const chapterTabSel = '#map-root .mp-det [data-ch-tab="chapter"]:not(.on)';
    const isAlreadyOnDestChapter = () => {
      const a = read()?.adv;
      return Boolean(a && !isMegaChapterZone(a.zone) && a.chapter === dest.ch);
    };
    const findActionBtn = () => select(primarySel) || (isRestart && !isAlreadyOnDestChapter() ? select(fallbackGoSel) : null);

    // Always click rowEl if not .sel OR if the detail drawer is currently closed (narrow viewport with Side Panel open)
    if (!rowEl.classList?.contains('sel') || (!findActionBtn() && !select(chapterTabSel))) {
      await act.click(rowEl, '打开 ' + dest.chapter);
    }
    try {
      await act.wait(() => findActionBtn() || select(chapterTabSel), '等待章节详情展开', 2000);
    } catch (e) { /* proceed to explicit check below */ }
    const chapterTab = select(chapterTabSel);
    if (chapterTab) {
      await act.click(chapterTab, '切换至普通章节页');
    }
    const goBtn = await act.wait(
      findActionBtn,
      '目标章节「' + dest.chapter + '」暂不可进入，请检查是否已解锁或活动窗口。'
    );
    const label = isRestart
      ? '重开 ' + dest.chapter
      : (isMegaChapterZone(s?.adv?.zone) ? '退出超级团体战并返回 ' + dest.chapter : '前往 ' + dest.chapter);
    const clicked = await act.click(goBtn, label, {
      before: () => {
        const a = read()?.adv;
        return Boolean(a && !a.event && !a.tower && !a.league && !a.pending && !a.paused && (!a.zone || isMegaChapterZone(a.zone)));
      },
      commit: () => {
        if (P.returnScreen && typeof P.returnScreen.visit === 'function') {
          P.returnScreen.visit('adventure');
        }
      },
    });
    if (!clicked) return false;
    await act.wait(
      () => {
        const a = read()?.adv;
        return !a?.zone && a?.chapter === dest.ch && (!getScreen || getScreen() === 'adventure');
      },
      (isRestart ? '重开' : '切换') + '章节「' + dest.chapter + '」未获确认，请检查游戏画面。',
      7800
    );
    return true;
  }

  async function confirmTravelToChapter(ch, opts) {
    const State = getState();
    const s = (opts && opts.save) || (P.save ? P.save.read() : P.app?.save);
    if (!s || !State) return { ok: false, why: '尚未读取存档。' };
    const cfg = State.getCfg(s);
    if (cfg.mode === 'off') return { ok: false, why: '请先开启引导模式或自动挂机模式。' };
    if (P.pilot?.state?.active || P.pilot?.state?.busy) {
      return { ok: false, why: '自动调度器正在运行，请先暂停或使用自动挂机接管。' };
    }
    const advCheck = safeAdventureState(s);
    if (!advCheck.ok) return advCheck;
    const entry = resolveChapterEntry(s, ch);
    if (!entry) return { ok: false, why: '目标章节尚未解锁或不可前往。' };
    if (s.adv?.chapter === entry.ch) return { ok: true, alreadyThere: true, chapter: entry.chapter };

    const doTravel = async () => {
      if (isMutexHeldByOther()) {
        return { ok: false, why: '其他自动化模块正在占用地图互斥锁，请稍后重试。' };
      }
      if (!acquireMutex(MUTEX_TTL_MS)) {
        return { ok: false, why: '无法获取地图互斥锁，请稍后重试。' };
      }
      try {
        const check = () => {
          const cur = P.save ? P.save.read() : s;
          const ok = safeAdventureState(cur);
          if (!ok.ok) throw new Error(ok.why);
        };
        const act = P.pilotSteps.actions(check, (msg) => { State.session.status = msg; });
        await act.travel(entry, false);
        State.pushLog('手动前往 ' + entry.chapter);
        return { ok: true, chapter: entry.chapter, note: '已进入 ' + entry.chapter };
      } finally {
        releaseMutex();
      }
    };

    if (opts?.confirmed || !P.act) {
      return doTravel();
    }

    return new Promise((resolve) => {
      P.act({
        title: '前往推荐章节：' + entry.chapter,
        text: '将从当前冒险地图切换至「' + entry.chapter + '」。确认后执行一次切图操作。',
        yes: '确认前往',
        done: () => '已前往 ' + entry.chapter,
        run: async () => {
          const res = await doTravel();
          resolve(res);
          return res;
        },
        after: () => { if (P.ui) P.ui.render(true); },
      });
    });
  }

  // Phase 2/3 Window Alerts (ZERO work when mode === 'off')
  function pollAlerts(s, now, liveWorld) {
    const State = getState();
    const Watcher = getWatcher();
    if (!s || !State || !Watcher) return [];
    const cfg = State.getCfg(s);
    if (cfg.mode === 'off' || !cfg.notifyWindows) return [];
    const t = resolveNowMs(now);
    const prev = State.getWatchState(s);
    const slotMs = getOverlay()?.WEATHER_CONFIG?.SLOT_MS || 3600000;
    const slot = Math.floor(t / slotMs);
    const remMinInSlot = Math.max(0, Math.ceil(((slot + 1) * slotMs - t) / 60000));
    const preOpenTrigger = remMinInSlot > 0 && remMinInSlot <= 10 && prev?.lastPreOpenSlot !== slot;
    const gate = Watcher.shouldRecompute(prev, {
      save: s,
      now: t,
      saveSerial: P.save?.serial,
      force: preOpenTrigger,
    });
    if (!gate.recompute) return [];
    const plan = getPlan(s, t, liveWorld);
    if (!plan) return [];
    const out = Watcher.collectAlerts(plan, gate.nextState, { now: t });
    const persisted = Object.assign({}, out.nextState, {
      lastPreOpenSlot: remMinInSlot <= 10 ? slot : (prev?.lastPreOpenSlot ?? null),
    });
    State.setWatchState(s, persisted);
    for (const al of out.alerts) {
      if (P.ui?.el && typeof P.ui.toast === 'function') {
        P.ui.toast({
          key: 'md-alert:' + al.dedupeKey,
          kind: al.severity === 'P0' ? 'ok' : 'info',
          title: al.title,
          text: al.body,
          ttl: 10000,
        });
      }
      if (P.store?.settings?.sysNotify && P.store?.extension && root.chrome?.runtime?.sendMessage) {
        try {
          root.chrome.runtime.sendMessage({
            type: 'pcc-notify',
            title: al.title,
            message: al.body || '',
          }, () => { void root.chrome.runtime.lastError; });
        } catch (e) { /* ignore */ }
      }
    }
    return out.alerts;
  }

  // Read-only summary formatter for one-click clipboard copy (P0–P2 routes + upcoming windows + Auto-up queue)
  function formatSummaryText(plan) {
    if (!plan || !plan.megas || !plan.dex) return '';
    const Overlay = getOverlay();
    const lines = [];
    const ms = plan.megas.summary || {};
    const ds = plan.dex.summary || {};
    const pTime = plan.paris ? (plan.paris.dateKey + ' ' + String(plan.paris.hour).padStart(2, '0') + ':' + String(plan.paris.minute).padStart(2, '0') + ' 巴黎') : '';
    lines.push('【PokeCatch 超级石与图鉴 · 优先行动清单】' + (pTime ? '（' + pTime + '）' : ''));
    lines.push('总进度：超级石双色 ' + (ms.fullDoneCount ?? 0) + '/' + (ms.total ?? 50) + ' · 721 图鉴 ' + (ds.owned ?? 0) + '/721');

    const activeRaids = Object.values(plan.world?.activeRaids || {}).filter((r) => r && r.active);
    if (activeRaids.length) {
      const raidStrs = activeRaids.map((r) => {
        const def = Overlay?.MEGAS_BY_KEY?.[r.key];
        const label = def ? def.stoneName : r.key;
        return label + '（' + (r.routeZh || ('Ch.' + (r.chapter + 1))) + ' · 剩 ' + (r.remainingMin ?? '?') + ' 分）';
      });
      lines.push('当前开放团本：' + raidStrs.join('；'));
    }

    const p02 = arr(plan.tasks).filter((t) => t && !t.ignored && (t.tier === 'P0' || t.tier === 'P1' || t.tier === 'P2'));
    lines.push('');
    lines.push('=== 优先路线（P0–P2，共 ' + p02.length + ' 项）===');
    if (p02.length) {
      for (const t of p02.slice(0, 12)) {
        const flags = [];
        if (t.pinned) flags.push('★置顶');
        if (t.advisoryOnly) flags.push('仅建议');
        if (t.remainingMin != null) flags.push('剩 ' + t.remainingMin + ' 分');
        lines.push('[' + t.tier + (flags.length ? ' ' + flags.join('/') : '') + '] ' + t.title + (t.routeZh ? ' · ' + t.routeZh : ''));
      }
    } else {
      lines.push('（当前暂无未排除的 P0–P2 行动）');
    }

    const upcoming = arr(plan.world?.upcomingWindows).filter((w) => w && !w.completed && !w.locked && (w.kind === 'mega_raid' || w.kind === 'wild_mega' || w.kind === 'spot_mega'));
    if (upcoming.length) {
      lines.push('');
      lines.push('=== 未来 72h 超级石窗口预告 ===');
      for (const w of upcoming.slice(0, 6)) {
        const inTxt = w.inMin < 60 ? (w.inMin + ' 分后') : (Math.floor(w.inMin / 60) + 'h' + (w.inMin % 60 ? (w.inMin % 60) + 'm' : '') + ' 后');
        lines.push('· ' + w.title + ' · ' + (w.routeZh || '') + '（' + inTxt + '）');
      }
    }

    const needXp = arr(plan.dex.missing?.needXpEvo);
    if (needXp.length) {
      lines.push('');
      lines.push('=== Auto-up 待练级进化队列（共 ' + needXp.length + ' 只）===');
      for (const e of needXp.slice(0, 10)) {
        lines.push('· ' + e.fromName + ' Lv' + e.curLv + ' → ' + e.name + '（目标 Lv' + e.goalLv + '）');
      }
      if (needXp.length > 10) lines.push('… 其余 ' + (needXp.length - 10) + ' 只请在面板「721 图鉴」一键推入');
    }

    return lines.join('\n');
  }

  // =========================================================================
  // Phase 3: Bounded Opt-In L3 Pilot Slot
  // =========================================================================
  function getNextWildShinyDistance(s, now, maxLookahead) {
    const limit = Math.max(0, Math.floor(Number(maxLookahead) || 0));
    if (limit <= 0 || !P.rng?.hasTrainer?.(s) || !P.world || !P.data?.chapters || !P.data?.regions) return null;
    const reg = P.data.regions[P.data.chapters[s.adv?.chapter || 0]];
    if (!reg) return null;
    const buff = s.buffs?.shiny;
    const paused = !s.link?.stash?.buffs && s.link?.side === 'to' && buff?.side === 'from';
    const mult = buff?.until > now && !paused ? (P.data.buffs?.berries?.[buff.key]?.mult || 1) : 1;
    const p = P.world(s).shinyRate(reg.key) * mult;
    if (!(p > 0)) return null;
    const next = Number.isSafeInteger(s.wildN) ? s.wildN : Math.max(0, Math.floor(Number(s.stats?.battles) || 0));
    for (let i = 0; i < limit; i++) {
      if (P.rng.roll(s, 'wild', next + i) < p) return i + 1;
    }
    return null;
  }

  const DEFAULT_PC_CAP = 2000;

  function getFreeBoxSlots(s) {
    if (!s || typeof s !== 'object') return null;
    const cap = Number(s.pcCap ?? s.boxCap ?? s.boxLimit ?? P.data?.pcCap ?? P.data?.boxCap ?? DEFAULT_PC_CAP);
    if (!Number.isFinite(cap) || cap <= 0) return null;
    return Math.max(0, Math.floor(cap) - arr(s.mons).length);
  }

  function getPokeBallCount(s) {
    if (!s?.items || typeof s.items !== 'object') return null;
    return (Number(s.items['poke-ball']) || 0) +
      (Number(s.items['great-ball']) || 0) +
      (Number(s.items['ultra-ball']) || 0);
  }

  function checkSafetyGuards(ctx, mdCfg, opts) {
    const s = ctx.s;
    const now = resolveNowMs(ctx.now);
    const forRestore = Boolean(opts?.forRestore);
    const domReady = checkDomReady();
    if (!domReady.ok) return { ok: false, why: domReady.why };
    if (!s || !s.adv) return { ok: false, why: '等待读取存档' };
    const a = s.adv;
    if (a.tower) return { ok: false, why: towerWait(a.tower) };
    const allowMegaZone = Boolean(opts?.allowMegaChapterZone) && isMegaChapterZone(a.zone);
    if (a.zone && !allowMegaZone) {
      const zId = getZoneId(a.zone);
      return { ok: false, why: '当前处于特殊区域/神兽定点' + (zId != null ? '（#' + zId + '）' : '') + '，退出至普通章节后自动接管' };
    }
    if (a.league) return { ok: false, why: '当前处于联盟挑战中，结束后自动接管' };
    if (a.event || a.pending) return { ok: false, why: '等待活动或剧情选择结束' };
    if (a.paused) return { ok: false, why: '游戏处于暂停状态，恢复后自动接管' };
    if (a.battle?.boss && !allowMegaZone) return { ok: false, why: '等待首领战结束' };
    if (P.underPlan?.staging || P.planner?.busy || root.PCG_QOL?.isUndergroundPriorityActive?.() || root.PCG_UG_DISPATCH?.isDispatching?.()) {
      return { ok: false, why: P.planner?.busy ? '地下洞窟规划计算中，暂停换队与切图以防打断' : '地下洞窟自动派遣优先执行，扩展暂停本拍' };
    }
    if (isMutexHeldByOther({ allowPilotHost: Boolean(P.pilot?.state?.active && !standaloneBusy) })) {
      const holder = getMutexOwner();
      return { ok: false, why: '地图互斥锁正被 ' + (holder || '其他自动化') + ' 占用，扩展已退让' };
    }
    if (P.returnScreen?.interrupted?.()) return { ok: false, why: '玩家正在操作，扩展暂停本拍' };
    if (P.pilotSteps?.modal?.()) return { ok: false, why: '等待处理游戏弹窗' };
    if (hasBlockingFx()) return { ok: false, why: '等待游戏演出结束' };
    if (ctx.c?.stopShiny && arr(a.battle?.enemies).some((m) => m?.shiny) && a.battle?.kind === 'wild') {
      return { ok: false, why: '发现野外异色，扩展已退让' };
    }
    if (!forRestore) {
      if (mdCfg.stopBeforeShiny > 0) {
        const dist = getNextWildShinyDistance(s, now, mdCfg.stopBeforeShiny);
        if (dist != null) {
          return { ok: false, why: '路闪仅剩 ' + dist + ' 场（保护阈值 ' + mdCfg.stopBeforeShiny + '），扩展已退让' };
        }
      }
      if (mdCfg.minFreeBoxSlots > 0) {
        const free = getFreeBoxSlots(s);
        if (free != null && free < mdCfg.minFreeBoxSlots) {
          return { ok: false, why: '电脑剩余空位不足（' + free + ' < ' + mdCfg.minFreeBoxSlots + '），扩展已退让' };
        }
      }
    }
    return { ok: true };
  }

  function isTaskExcluded(task, excludedSet) {
    if (!task) return true;
    if (task.ignored === true) return true;
    if (!excludedSet || excludedSet.size === 0) return false;
    if (task.id && excludedSet.has(String(task.id))) return true;
    if (task.targetKey && excludedSet.has(String(task.targetKey))) return true;
    if (task.targetId != null && excludedSet.has(String(task.targetId))) return true;
    if (
      Array.isArray(task.meta?.wildMegaKeys) &&
      task.meta.wildMegaKeys.length > 0 &&
      (!Array.isArray(task.meta?.missingDexIds) || task.meta.missingDexIds.length === 0) &&
      task.meta.wildMegaKeys.every((mk) => excludedSet.has(String(mk)))
    ) {
      return true;
    }
    return false;
  }

  function hasAnyAutoToggle(cfg) {
    return Boolean(cfg && (cfg.autoSpot || cfg.autoMegaRaid || cfg.autoWildMega || cfg.autoRareDex || cfg.autoRoute || cfg.autoCooldownBurn));
  }

  function getMegaStoneOwnership(plan, s, stoneKey) {
    if (!stoneKey) return { normalOwned: false, shinyOwned: false, shinyOnlyRaid: false };
    const rec = plan?.megas?.byKey?.[stoneKey];
    if (rec) {
      return {
        normalOwned: Boolean(rec.normalOwned),
        shinyOwned: Boolean(rec.shinyOwned),
        shinyOnlyRaid: Boolean(rec.extra?.shinyOnlyRaid || rec.category === 'story_raid'),
      };
    }
    const gMap = s?.mega?.g || {};
    const sMap = s?.mega?.s || {};
    const hasPair = (pair) => {
      if (!pair) return false;
      if (Array.isArray(pair)) return (Number(pair[0]) || 0) + (Number(pair[1]) || 0) > 0;
      if (typeof pair === 'number') return pair > 0;
      if (typeof pair === 'object') return (Number(pair.ready ?? pair.r ?? 0) || 0) + (Number(pair.used ?? pair.u ?? 0) || 0) > 0;
      return pair === true;
    };
    return {
      normalOwned: hasPair(gMap[stoneKey]),
      shinyOwned: hasPair(sMap[stoneKey]),
      shinyOnlyRaid: stoneKey === 'lucarionite',
    };
  }

  function isMegaStoneSatisfiedForAuto(plan, s, stoneKey, mdCfg, task) {
    if (!stoneKey) return false;
    const own = getMegaStoneOwnership(plan, s, stoneKey);
    if (own.normalOwned && own.shinyOwned) return true;
    const isShinyOnlyRaid = Boolean(own.shinyOnlyRaid || task?.meta?.shinyOnlyRaid);
    if (isShinyOnlyRaid) {
      return Boolean(own.shinyOwned);
    }
    const wantShinyMega = mdCfg?.farmShinyMega !== false;
    if (own.normalOwned && !wantShinyMega) {
      return true;
    }
    return false;
  }

  const DEFAULT_FARM_ORDER = Object.freeze(['autoMegaRaid', 'autoSpot', 'autoWildMega', 'autoRareDex', 'autoCooldownBurn']);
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

  function normalizeFarmOrder(raw) {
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

  function resolveCatRank(kind, categoryKey, farmOrder, actionOrder) {
    if (Array.isArray(actionOrder) && actionOrder.length > 0) {
      const probes = [];
      if (kind === 'mega_wait_pickup') probes.push('mega_pickup', 'autoPickup', 'golden_spot', 'autoSpot');
      else if (kind === 'chapter_mega_raid') probes.push('mega_raid', 'autoMegaRaid');
      else if (kind === 'golden_spot') probes.push('golden_spot', 'autoSpot');
      else if (kind === 'timed_wild_mega') probes.push('timed_wild_mega', 'autoTimedWildMega', 'wild_mega_base', 'autoWildMega');
      else if (kind === 'wild_mega_base') probes.push('wild_mega_base', 'autoWildMega');
      else if (kind === 'roamer_hunt') probes.push('roamer_dex', 'autoRoamer', 'autoRareDex', 'autoDex');
      else if (kind === 'timed_missing_dex' || kind === 'rare_missing_dex') probes.push('roamer_dex', 'autoRareDex', 'autoDex');
      else if (categoryKey === 'autoRareDex') probes.push('roamer_dex', 'autoRareDex', 'autoDex');
      else if (categoryKey) probes.push(categoryKey);
      for (const p of probes) {
        const idx = actionOrder.indexOf(p);
        if (idx >= 0) return idx;
      }
      return actionOrder.length + (farmOrder.indexOf(categoryKey) >= 0 ? farmOrder.indexOf(categoryKey) : 99);
    }
    const idx = farmOrder.indexOf(categoryKey);
    return idx >= 0 ? idx : 99;
  }

  function isActionDisabled(kind, disabledSet) {
    if (!disabledSet || disabledSet.size === 0) return false;
    if (kind === 'mega_wait_pickup') return disabledSet.has('mega_pickup') || disabledSet.has('autoPickup');
    if (kind === 'chapter_mega_raid') return disabledSet.has('mega_raid') || disabledSet.has('autoMegaRaid');
    if (kind === 'golden_spot') return disabledSet.has('golden_spot') || disabledSet.has('autoSpot');
    if (kind === 'timed_wild_mega') return disabledSet.has('timed_wild_mega') || disabledSet.has('autoTimedWildMega');
    if (kind === 'wild_mega_base') return disabledSet.has('wild_mega_base') || disabledSet.has('autoWildMega');
    if (kind === 'roamer_hunt' || kind === 'timed_missing_dex' || kind === 'rare_missing_dex') {
      return disabledSet.has('roamer_dex') || disabledSet.has('autoRareDex') || disabledSet.has('autoRoamer');
    }
    return false;
  }

  const AUTO_FARMABLE_MEGA_CATEGORIES = Object.freeze(new Set([
    'wild',
    'spot',
    'raid',
    'chapter_raid',
    'story_raid',
  ]));

  const PINNED_AUTO_KINDS = Object.freeze(new Set([
    'mega_wait_pickup',
    'golden_spot',
    'chapter_mega_raid',
    'timed_wild_mega',
    'wild_mega_base',
    'roamer_hunt',
    'timed_missing_dex',
    'rare_missing_dex',
  ]));

  const WHEN_ZH = Object.freeze({
    day: '白天',
    morning: '白天',
    night: '夜晚',
    rain: '雨天',
    storm: '雷暴',
    sun: '晴天',
    fog: '大雾',
    gale: '大风',
    snow: '下雪',
    blizzard: '暴风雪',
    spring: '春季',
    summer: '夏季',
    autumn: '秋季',
    winter: '冬季',
    tuesday: '巴黎周二',
    base: '常驻',
  });

  const MANUAL_MEGA_CAT_ZH = Object.freeze({
    legend_raid: '周二传说团本',
    geode: '地下至尊晶洞',
    nursery: '培育屋',
    tower: '对战塔',
    casino: '游戏城推币机',
    rank5: '地下满阶 R5',
  });

  function isPinnedOnlyCfg(mdCfg) {
    const State = getState();
    if (State && typeof State.isPinnedOnly === 'function') return State.isPinnedOnly(mdCfg);
    return mdCfg?.pinnedOnly !== false;
  }

  function readLiveSave(fallback) {
    return fallback || (P.pilotSteps?.read ? P.pilotSteps.read() : (P.save ? P.save.read() : P.app?.save)) || null;
  }

  function formatWaitInMin(inMin) {
    if (inMin == null || !Number.isFinite(Number(inMin))) return '';
    const mins = Math.max(1, Math.round(Number(inMin)));
    if (mins < 60) return mins + 'm后';
    const h = Math.floor(mins / 60);
    const rem = mins % 60;
    return (rem === 0 || h >= 10) ? (h + 'h后') : (h + 'h' + rem + 'm后');
  }

  function resolveTaskPinRank(task, pinnedIndexMap) {
    if (!task || !pinnedIndexMap || pinnedIndexMap.size === 0) return -1;
    const Overlay = getOverlay();
    let best = Infinity;
    const probe = (v) => {
      if (v == null || v === '') return;
      const idx = pinnedIndexMap.get(String(v));
      if (idx != null && idx < best) best = idx;
    };
    probe(task.id);
    probe(task.targetKey);
    probe(task.meta?.key);
    probe(task.targetId);
    if (task.targetKey && Overlay?.MEGAS_BY_KEY?.[task.targetKey]?.megaId != null) {
      probe(Overlay.MEGAS_BY_KEY[task.targetKey].megaId);
    }
    if (task.targetId != null && Overlay?.MEGAS_BY_ID?.[Number(task.targetId)]?.key) {
      probe(Overlay.MEGAS_BY_ID[Number(task.targetId)].key);
    }
    return best < Infinity ? best : -1;
  }

  function buildPinnedIndexMap(mdCfg, excludedSet) {
    const map = new Map();
    const list = arr(mdCfg?.pinnedTargets);
    for (let i = 0; i < list.length; i++) {
      const k = String(list[i] || '').trim();
      if (!k || (excludedSet && excludedSet.has(k)) || map.has(k)) continue;
      map.set(k, i);
    }
    return map;
  }

  // Strictly collects runnable candidates for pinnedOnly mode (1.A).
  // Rejects ALL unpinned tasks and ALL cofarm_route / cooldown-burn / hard-banned / advisory tasks.
  // Authorizes auto-farmable pinned kinds directly without requiring legacy category toggles or being blocked by stale disabledActions.
  function collectPinnedCandidates(plan, s, mdCfg) {
    if (!plan || !mdCfg) return [];
    const excludedSet = new Set(arr(mdCfg.excludedTargets).map(String));
    const pinnedIndexMap = buildPinnedIndexMap(mdCfg, excludedSet);
    if (pinnedIndexMap.size === 0) return [];

    const tasks = Array.isArray(plan.tasks) ? plan.tasks : [];
    const candidates = [];
    const coveredDexIds = new Set();

    for (let idx = 0; idx < tasks.length; idx++) {
      const task = tasks[idx];
      if (!task) continue;
      if (task.advisoryOnly === true || task.autoAllowed === false || HARD_BANNED_KINDS.has(task.kind)) {
        continue;
      }
      if (isTaskExcluded(task, excludedSet)) {
        continue;
      }
      const kind = task.kind;
      if (!PINNED_AUTO_KINDS.has(kind)) {
        continue;
      }
      if (kind === 'roamer_hunt' && task.autoAllowed !== true) {
        continue;
      }
      const matchedPinRank = resolveTaskPinRank(task, pinnedIndexMap);
      if (matchedPinRank < 0 || task.pinned === false) {
        continue;
      }
      if (kind === 'chapter_mega_raid' || kind === 'golden_spot' || kind === 'timed_wild_mega' || kind === 'wild_mega_base') {
        const stoneKey = task.targetKey || task.meta?.key || null;
        if (stoneKey && isMegaStoneSatisfiedForAuto(plan, s, stoneKey, mdCfg, task)) {
          continue;
        }
      }
      const dest = resolveChapterForTask(s, task, plan.world);
      if (!dest) continue;

      if (kind === 'golden_spot') {
        const built = buildSpotParty(s, task.meta?.partyUids || []);
        if (!built.ok) continue;
      }
      if (CATCHING_KINDS.has(kind)) {
        const balls = getPokeBallCount(s);
        if (balls != null && balls <= 0) continue;
        if (task.targetId != null) coveredDexIds.add(Number(task.targetId));
      }
      candidates.push({
        task: Object.assign({}, task, { pinned: true, pinRank: matchedPinRank }),
        dest,
        isPickup: kind === 'mega_wait_pickup' ? 1 : 0,
        pinned: true,
        pinRank: matchedPinRank,
        origIdx: idx,
      });
    }

    // If a user explicitly pinned an auto-farmable rare/timed wild missing dex species that planner rolled into a cofarm_route,
    // allow it directly as a strict pinned rare_missing_dex/timed_missing_dex target (never touching unpinned species).
    const wildNow = arr(plan.dex?.missing?.wildNow);
    if (wildNow.length > 0) {
      const balls = getPokeBallCount(s);
      const hasBalls = balls == null || balls > 0;
      if (hasBalls) {
        for (let i = 0; i < wildNow.length; i++) {
          const sp = wildNow[i];
          if (!sp || !sp.openNow || !sp.route?.routeKey) continue;
          const spId = Number(sp.id);
          if (!Number.isInteger(spId) || coveredDexIds.has(spId)) continue;
          const isFarmableDex = Boolean(sp.limited || (sp.tier || 0) >= 2 || (sp.captureRate != null && sp.captureRate <= 45));
          if (!isFarmableDex) continue;
          const idStr = String(spId);
          if (excludedSet.has(idStr)) continue;
          let pinRank = -1;
          for (const probeKey of [idStr, 'p1:timed_dex:' + spId, 'p2:rare_dex:' + spId]) {
            if (pinnedIndexMap.has(probeKey)) {
              const r = pinnedIndexMap.get(probeKey);
              if (pinRank < 0 || r < pinRank) pinRank = r;
            }
          }
          if (pinRank < 0) continue;
          const synthKind = sp.limited ? 'timed_missing_dex' : 'rare_missing_dex';
          const synthTask = {
            id: (sp.limited ? 'p1:timed_dex:' : 'p2:rare_dex:') + spId,
            tier: sp.limited ? 'P1' : 'P2',
            score: sp.limited ? 820 : 650,
            kind: synthKind,
            title: (sp.limited ? '限时图鉴补缺' : '稀有野生图鉴补缺') + '：#' + spId + ' ' + sp.name + '（' + sp.route.routeKey + '）',
            targetKey: null,
            targetId: spId,
            route: sp.route.routeKey,
            routeZh: sp.route.routeKey,
            chapter: null,
            advisoryOnly: false,
            autoAllowed: true,
            pinned: true,
            pinRank,
            meta: {
              when: sp.when,
              region: sp.region,
              regionNearDone: Boolean(sp.regionNearDone),
              tier: sp.tier,
              captureRate: sp.captureRate,
            },
          };
          const dest = resolveChapterForTask(s, synthTask, plan.world);
          if (!dest) continue;
          synthTask.chapter = dest.ch;
          coveredDexIds.add(spId);
          candidates.push({
            task: synthTask,
            dest,
            isPickup: 0,
            pinned: true,
            pinRank,
            origIdx: tasks.length + i,
          });
        }
      }
    }

    // Always pick up an already-spawned golden ? mega_wait_pickup tile FIRST before switching away to another pinned target!
    candidates.sort((a, b) => {
      if (a.isPickup !== b.isPickup) return b.isPickup - a.isPickup;
      if (a.pinRank !== b.pinRank) return a.pinRank - b.pinRank;
      return a.origIdx - b.origIdx;
    });
    return candidates;
  }

  function resolvePinnedMegaRecord(key, plan) {
    const Overlay = getOverlay();
    const byKey = plan?.megas?.byKey || null;
    const byId = plan?.megas?.byId || null;
    const tryLookup = (k) => {
      if (!k) return null;
      if (byKey && byKey[k]) return byKey[k];
      if (/^\d+$/.test(k)) {
        const n = Number(k);
        if (byId && byId[n]) return byId[n];
        if (Overlay?.MEGAS_BY_ID?.[n]) return Overlay.MEGAS_BY_ID[n];
      }
      if (Overlay?.MEGAS_BY_KEY?.[k]) return Overlay.MEGAS_BY_KEY[k];
      return null;
    };
    const direct = tryLookup(key);
    if (direct) return direct;
    const m = /^p\d+:(?:pickup|raid|spot|wild_mega|wild_mega_base|legend_raid|tower|casino|rank5):(.+)$/.exec(key);
    if (m && m[1]) {
      return tryLookup(m[1]);
    }
    return null;
  }

  function resolvePinnedDexId(key) {
    if (/^\d+$/.test(key)) {
      const n = Number(key);
      if (Number.isInteger(n) && n >= 1 && n <= 721) return n;
    }
    const m = /^p\d+:(?:roamer|timed_dex|rare_dex):(\d+)$/.exec(key);
    if (m && m[1]) {
      const n = Number(m[1]);
      if (Number.isInteger(n) && n >= 1 && n <= 721) return n;
    }
    return null;
  }

  function classifyPinnedTargets(plan, save, cfg) {
    const State = getState();
    const Overlay = getOverlay();
    const s = save || readLiveSave();
    const mdCfg = cfg || (s && State ? State.getCfg(s) : { pinnedTargets: [], excludedTargets: [], farmShinyMega: true, pinnedOnly: true });
    const p = plan || (s ? getPlan(s) : null);
    const pinnedList = arr(mdCfg?.pinnedTargets).map((x) => String(x || '').trim()).filter(Boolean);
    const excludedSet = new Set(arr(mdCfg?.excludedTargets).map(String));

    const upcomingInMinByKey = new Map();
    for (const w of arr(p?.world?.upcomingWindows)) {
      if (!w || !w.key || w.completed || w.locked) continue;
      const inMin = Number(w.inMin);
      if (!Number.isFinite(inMin) || inMin < 0) continue;
      const prev = upcomingInMinByKey.get(w.key);
      if (prev == null || inMin < prev) upcomingInMinByKey.set(w.key, inMin);
    }

    const runnableCandidates = p && s ? collectPinnedCandidates(p, s, mdCfg) : [];
    const topCand = runnableCandidates[0] || null;
    const runningNow = Boolean(mdCfg?.mode === 'assist' && (isStandaloneRunning() || P.pilot?.state?.active));
    const activeTargetId = State?.session?.activeTarget || null;
    const activeTargetKey = State?.session?.activeTargetKey || null;
    const sessionHolding = Boolean(State?.session?.holding);

    const items = [];
    let autoFarmable = 0;
    let runnableNow = 0;
    let waiting = 0;
    let completed = 0;
    let manualOnly = 0;

    for (let idx = 0; idx < pinnedList.length; idx++) {
      const key = pinnedList[idx];
      const rank = idx + 1;
      const matchedCand = runnableCandidates.find((c) => c.pinRank === idx) || null;
      const mRec = resolvePinnedMegaRecord(key, p);

      if (mRec) {
        const isFarmable = Boolean(!mRec.isLegendRaid && AUTO_FARMABLE_MEGA_CATEGORIES.has(mRec.category));
        const label = mRec.stoneName || mRec.name || key;
        const routeZh = mRec.routeZh || '';
        const baseKind = mRec.isLegendRaid
          ? 'tuesday_legend_raid'
          : mRec.category === 'spot'
            ? (mRec.pendingPickup ? 'mega_wait_pickup' : 'golden_spot')
            : (mRec.category === 'raid' || mRec.category === 'story_raid')
              ? 'chapter_mega_raid'
              : mRec.category === 'wild'
                ? (mRec.when && mRec.when !== 'base' ? 'timed_wild_mega' : 'wild_mega_base')
                : mRec.category === 'geode'
                  ? 'supreme_geode'
                  : mRec.category === 'nursery'
                    ? 'passive_nursery'
                    : ('mega_' + mRec.category);

        if (!isFarmable) {
          manualOnly++;
          const catZh = MANUAL_MEGA_CAT_ZH[mRec.category] || mRec.category;
          const ownedBoth = Boolean(mRec.normalOwned && mRec.shinyOwned);
          items.push({
            key,
            rank,
            pinRank: idx,
            label,
            kind: baseKind,
            category: mRec.category,
            farmable: false,
            status: 'manual',
            reason: ownedBoth ? ('仅手动（已双毕业 · ' + catZh + '）') : ('仅手动提醒（' + catZh + '）'),
            routeZh,
          });
          continue;
        }

        autoFarmable++;
        const stoneKey = mRec.key || key;
        const satisfied = Boolean(s && isMegaStoneSatisfiedForAuto(p, s, stoneKey, mdCfg, null));
        if (satisfied) {
          completed++;
          const bothDone = Boolean(mRec.normalOwned && mRec.shinyOwned);
          const doneReason = bothDone
            ? '已双色毕业'
            : (mRec.category === 'story_raid' ? '异色石已获得' : '普通石已获得（未开启异色续刷）');
          items.push({
            key,
            rank,
            pinRank: idx,
            label,
            kind: baseKind,
            category: mRec.category,
            farmable: true,
            status: 'completed',
            reason: doneReason,
            routeZh,
          });
          continue;
        }

        if (matchedCand) {
          const hasExplicitActive = Boolean(activeTargetKey || activeTargetId);
          const isThisRunning = Boolean(
            runningNow && (
              hasExplicitActive
                ? ((activeTargetKey && (activeTargetKey === stoneKey || activeTargetKey === key)) ||
                   (activeTargetId && activeTargetId === matchedCand.task.id))
                : (sessionHolding && topCand && topCand.task.id === matchedCand.task.id)
            )
          );
          runnableNow++;
          const k = matchedCand.task.kind;
          const runReason = isThisRunning
            ? (k === 'mega_wait_pickup' ? '拾取中' : k === 'chapter_mega_raid' ? '团本刷取中' : k === 'golden_spot' ? '据点刷取中' : '刷取中')
            : (k === 'mega_wait_pickup'
                ? '待拾取（可立即领）'
                : (matchedCand.task.remainingMin != null ? ('可立即刷 · 剩' + matchedCand.task.remainingMin + '分') : '可立即刷'));
          items.push({
            key,
            rank,
            pinRank: idx,
            label,
            kind: k,
            category: mRec.category,
            farmable: true,
            status: isThisRunning ? 'running' : 'runnable',
            reason: runReason,
            routeZh: matchedCand.task.routeZh || routeZh,
            taskId: matchedCand.task.id,
          });
          continue;
        }

        // Farmable, incomplete, NOT runnable right now -> waiting with exact reason
        waiting++;
        let waitReason = '等待条件就绪';
        if (excludedSet.has(key) || (mRec.key && excludedSet.has(mRec.key))) {
          waitReason = '已排除自动刷取';
        } else if (p?.megas && !p.megas.isChampion && mRec.status === 'locked') {
          waitReason = '尚未解锁卡洛斯冠军';
        } else if (mRec.category === 'spot') {
          if (mRec.cooldownLeft > 0) {
            waitReason = '据点冷却剩 ' + mRec.cooldownLeft + ' 战';
          } else if (Array.isArray(mRec.partyMissing) && mRec.partyMissing.length > 0) {
            const missNames = mRec.partyMissing.map((id) => Overlay?.speciesName?.(id) || ('#' + id)).join('、');
            waitReason = '缺少携带队员（' + missNames + '）';
          } else if (mRec.priorSpotBlocker) {
            const blkName = p?.megas?.byKey?.[mRec.priorSpotBlocker]?.stoneName || mRec.priorSpotBlocker;
            waitReason = '同图据点优先判定中（' + blkName + '）';
          } else if (!mRec.windowOpenNow) {
            const isPhase = mRec.when === 'day' || mRec.when === 'night';
            const whenTxt = WHEN_ZH[mRec.when] || mRec.when || '限时';
            const waitIn = upcomingInMinByKey.has(stoneKey)
              ? upcomingInMinByKey.get(stoneKey)
              : (isPhase ? p?.paris?.nextPhaseChangeMin : null);
            const suffix = formatWaitInMin(waitIn);
            waitReason = whenTxt + '窗口未开' + (suffix ? ' · ' + suffix : '');
          } else if (s) {
            const built = buildSpotParty(s, mRec.partyUids || []);
            if (!built.ok) {
              waitReason = built.why || '据点队伍暂不可用';
            } else if (!resolveChapterForTask(s, mRec, p?.world)) {
              waitReason = '目标章节尚未解锁';
            }
          }
        } else if (mRec.category === 'raid' || mRec.category === 'story_raid') {
          const raidOpen = mRec.category === 'story_raid' ? Boolean(mRec.extra?.raidActive) : Boolean(mRec.windowOpenNow);
          if (!raidOpen) {
            const whenTxt = mRec.category === 'story_raid' ? 'Ch.89 异色团本' : ((WHEN_ZH[mRec.when] || mRec.when || '天气') + '团本');
            const suffix = formatWaitInMin(upcomingInMinByKey.get(stoneKey));
            waitReason = whenTxt + '窗口未开' + (suffix ? ' · ' + suffix : '');
          } else if (s && !resolveChapterForTask(s, mRec, p?.world)) {
            waitReason = '目标章节尚未解锁';
          }
        } else if (mRec.category === 'wild') {
          if (!mRec.windowOpenNow) {
            const isPhase = mRec.when === 'day' || mRec.when === 'night';
            const whenTxt = WHEN_ZH[mRec.when] || mRec.when || '限时';
            const waitIn = upcomingInMinByKey.has(stoneKey)
              ? upcomingInMinByKey.get(stoneKey)
              : (isPhase ? p?.paris?.nextPhaseChangeMin : null);
            const suffix = formatWaitInMin(waitIn);
            waitReason = whenTxt + '窗口未开' + (suffix ? ' · ' + suffix : '');
          } else if (s && !resolveChapterForTask(s, mRec, p?.world)) {
            waitReason = '目标章节尚未解锁';
          }
        }

        items.push({
          key,
          rank,
          pinRank: idx,
          label,
          kind: baseKind,
          category: mRec.category,
          farmable: true,
          status: 'waiting',
          reason: waitReason,
          routeZh,
        });
        continue;
      }

      // Check Pokédex species / roamer target
      const spId = resolvePinnedDexId(key);
      if (spId != null) {
        const spName = Overlay?.speciesName ? Overlay.speciesName(spId) : ('#' + spId);
        const label = '#' + spId + ' ' + spName;
        const roamerSpec = Overlay?.ROAMER_BY_ID?.[spId] || null;
        const missingEntry = arr(p?.dex?.missing?.all).find((d) => Number(d?.id) === spId) || null;
        const isCaught = Boolean(
          p?.dex?.dexOwnedSet?.has(spId) ||
          (s?.dex?.[spId] && (s.dex[spId].caught ?? 1) > 0)
        );
        const routeTuple = Overlay?.SPECIES_ROUTES?.[spId] || null;
        const spTier = Overlay?.SPECIES_TIERS?.[spId] ?? 0;
        const spCap = Overlay?.SPECIES_CAPTURE?.[spId] ?? 45;
        const isManualOnlyDex = Boolean(
          (Overlay?.CASINO_ONLY_IDS && Overlay.CASINO_ONLY_IDS.includes(spId)) ||
          (Overlay?.FOSSIL_IDS && Overlay.FOSSIL_IDS.includes(spId)) ||
          (Overlay?.BABY_IDS && Overlay.BABY_IDS.includes(spId)) ||
          (Overlay?.STATIC_LEGEND_IDS && Overlay.STATIC_LEGEND_IDS.includes(spId)) ||
          (Overlay?.STATIC_MYTHICAL_IDS && Overlay.STATIC_MYTHICAL_IDS.includes(spId)) ||
          (missingEntry && ['casino', 'fossil', 'nursery', 'legendary', 'quest', 'readyEvo', 'needXpEvo', 'waitingEvo', 'needItemEvo'].includes(missingEntry.primaryCategory))
        );
        const isWildFarmableDex = !isManualOnlyDex && Boolean(
          roamerSpec ||
          matchedCand ||
          (missingEntry && (missingEntry.primaryCategory === 'wildNow' || missingEntry.primaryCategory === 'wildTimed') && missingEntry.route?.routeKey && (missingEntry.limited || (missingEntry.tier || 0) >= 2 || (missingEntry.captureRate != null && missingEntry.captureRate <= 45))) ||
          (isCaught && routeTuple && ((routeTuple[2] && routeTuple[2] !== 'base') || spTier >= 2 || spCap <= 45))
        );
        const dexKind = roamerSpec
          ? 'roamer_hunt'
          : ((missingEntry?.limited || (routeTuple && routeTuple[2] && routeTuple[2] !== 'base')) ? 'timed_missing_dex' : 'rare_missing_dex');
        const routeZh = missingEntry?.route?.routeKey || (routeTuple ? (routeTuple[0] + ' · ' + routeTuple[1]) : '');

        if (!isWildFarmableDex) {
          manualOnly++;
          items.push({
            key,
            rank,
            pinRank: idx,
            label,
            kind: missingEntry?.primaryCategory || 'dex_manual',
            category: 'dex',
            farmable: false,
            status: 'manual',
            reason: isCaught ? '仅手动（图鉴已捕获）' : '仅手动提醒（非自动刷取图鉴项）',
            routeZh,
          });
          continue;
        }

        autoFarmable++;
        if (isCaught) {
          completed++;
          items.push({
            key,
            rank,
            pinRank: idx,
            label,
            kind: dexKind,
            category: 'dex',
            farmable: true,
            status: 'completed',
            reason: '图鉴已捕获',
            routeZh,
          });
          continue;
        }

        if (matchedCand) {
          const hasExplicitActive = Boolean(activeTargetKey || activeTargetId);
          const isThisRunning = Boolean(
            runningNow && (
              hasExplicitActive
                ? ((activeTargetKey && (activeTargetKey === String(spId) || activeTargetKey === key)) ||
                   (activeTargetId && activeTargetId === matchedCand.task.id))
                : (sessionHolding && topCand && topCand.task.id === matchedCand.task.id)
            )
          );
          runnableNow++;
          items.push({
            key,
            rank,
            pinRank: idx,
            label,
            kind: matchedCand.task.kind,
            category: 'dex',
            farmable: true,
            status: isThisRunning ? 'running' : 'runnable',
            reason: isThisRunning ? '刷取中' : (matchedCand.task.remainingMin != null ? ('可立即抓 · 剩' + matchedCand.task.remainingMin + '分') : '可立即抓'),
            routeZh: matchedCand.task.routeZh || routeZh,
            taskId: matchedCand.task.id,
          });
          continue;
        }

        waiting++;
        const balls = s ? getPokeBallCount(s) : null;
        let waitReason = '等待条件就绪';
        if (balls != null && balls <= 0) {
          waitReason = '精灵球数量不足';
        } else if (roamerSpec) {
          const badgeOwned = Boolean(missingEntry?.badgeOwned);
          waitReason = badgeOwned ? '等待游走神兽定位刷新' : '尚未解锁对应地区冠军徽章';
        } else if (missingEntry && !missingEntry.openNow) {
          const whenTxt = WHEN_ZH[missingEntry.when] || missingEntry.when || '限时';
          waitReason = whenTxt + '窗口未开';
        } else {
          waitReason = '目标章节尚未解锁';
        }
        items.push({
          key,
          rank,
          pinRank: idx,
          label,
          kind: dexKind,
          category: 'dex',
          farmable: true,
          status: 'waiting',
          reason: waitReason,
          routeZh,
        });
        continue;
      }

      // Fallback: quest / cofarm / advisory / unknown key -> manual only
      const matchedTask = arr(p?.tasks).find((t) => t && (t.id === key || t.targetKey === key)) || null;
      const isCofarmKey = key.startsWith('p2:cofarm:') || matchedTask?.kind === 'cofarm_route';
      const isQuestKey = Boolean(p?.dex?.questProgress?.[key] || matchedTask?.kind === 'quest_chain');
      manualOnly++;
      items.push({
        key,
        rank,
        pinRank: idx,
        label: matchedTask?.title || p?.dex?.questProgress?.[key]?.name || key,
        kind: matchedTask?.kind || (isQuestKey ? 'quest_chain' : isCofarmKey ? 'cofarm_route' : 'unknown'),
        category: 'manual',
        farmable: false,
        status: 'manual',
        reason: isCofarmKey
          ? '仅手动提醒（严格置顶模式不跑合刷路线）'
          : isQuestKey
            ? '仅手动提醒（支线任务）'
            : '仅手动提醒（不可自动刷取）',
        routeZh: matchedTask?.routeZh || '',
      });
    }

    const activeItem = items.find((it) => it.status === 'running') || null;
    const topWaiting = items.find((it) => it.status === 'waiting') || null;
    const allCompleted = autoFarmable > 0 && completed === autoFarmable;
    let waitingReason = '';
    if (!allCompleted && runnableNow === 0) {
      if (topWaiting) {
        waitingReason = '等待 #' + topWaiting.rank + ' ' + topWaiting.label + '（' + topWaiting.reason + '）';
      } else if (items.length === 0) {
        waitingReason = '置顶队列为空';
      } else if (autoFarmable === 0) {
        waitingReason = '置顶队列仅含手动提醒项';
      }
    }

    return {
      total: items.length,
      autoFarmable,
      runnableNow,
      waiting,
      completed,
      manualOnly,
      activeKey: activeItem ? activeItem.key : null,
      activeLabel: activeItem ? activeItem.label : '',
      waitingReason,
      allCompleted,
      items,
    };
  }

  // Strictly enforces permanent hard bans, user exclusions, mega-stone ownership checks, opt-in sub-toggles, and strict pinnedOnly or legacy farmOrder priority
  function selectAssistTarget(plan, s, mdCfg) {
    if (!plan || !Array.isArray(plan.tasks) || !mdCfg || mdCfg.mode !== 'assist') return null;
    if (isPinnedOnlyCfg(mdCfg)) {
      const pinnedCandidates = collectPinnedCandidates(plan, s, mdCfg);
      return pinnedCandidates.length > 0
        ? { task: pinnedCandidates[0].task, dest: pinnedCandidates[0].dest }
        : null;
    }
    const excludedSet = new Set(arr(mdCfg.excludedTargets).map(String));
    const disabledSet = new Set(arr(mdCfg.disabledActions).map((k) => String(k || '').trim()).filter(Boolean));
    const allowMegaRaid = Boolean(mdCfg.autoMegaRaid || mdCfg.autoRoute);
    const allowWildMega = Boolean(mdCfg.autoWildMega || mdCfg.autoRoute);
    const allowRareDex = Boolean(mdCfg.autoRareDex || mdCfg.autoRoute);
    const actionOrder = Array.isArray(mdCfg.actionOrder) && mdCfg.actionOrder.length > 0
      ? mdCfg.actionOrder.map((k) => String(k || '').trim()).filter(Boolean)
      : (Array.isArray(mdCfg.catOrder) && mdCfg.catOrder.length > 0
          ? mdCfg.catOrder.map((k) => String(k || '').trim()).filter(Boolean)
          : []);
    const farmOrder = normalizeFarmOrder(
      (Array.isArray(mdCfg.farmOrder) && mdCfg.farmOrder.length > 0) ? mdCfg.farmOrder : actionOrder
    );
    const rankOf = (catKey, kind) => resolveCatRank(kind, catKey, farmOrder, actionOrder);
    const candidates = [];
    for (let idx = 0; idx < plan.tasks.length; idx++) {
      const task = plan.tasks[idx];
      if (!task) continue;
      // Permanent Hard Bans & User Exclusions (strictly block advisoryOnly / autoAllowed===false)
      if (task.advisoryOnly === true || task.autoAllowed === false || HARD_BANNED_KINDS.has(task.kind)) {
        continue;
      }
      if (isTaskExcluded(task, excludedSet)) {
        continue;
      }
      const kind = task.kind;
      if (isActionDisabled(kind, disabledSet)) {
        continue;
      }
      // roamer_hunt is ONLY permitted when explicitly active/unlocked (autoAllowed === true && advisoryOnly !== true)
      if (kind === 'roamer_hunt' && task.autoAllowed !== true) {
        continue;
      }
      // Always verify live Mega Stone ownership so obtained stones NEVER keep farming the same raid/chapter
      if (kind === 'chapter_mega_raid' || kind === 'golden_spot' || kind === 'timed_wild_mega' || kind === 'wild_mega_base') {
        const stoneKey = task.targetKey || task.meta?.key || null;
        if (stoneKey && isMegaStoneSatisfiedForAuto(plan, s, stoneKey, mdCfg, task)) {
          continue;
        }
      }
      let permitted = false;
      let deferWildOnlyCofarm = false;
      let deferShinyMega = false;
      let categoryKey = null;
      if (kind === 'mega_wait_pickup' || kind === 'golden_spot') {
        permitted = Boolean(mdCfg.autoSpot);
        categoryKey = 'autoSpot';
      } else if (kind === 'chapter_mega_raid') {
        permitted = allowMegaRaid;
        categoryKey = 'autoMegaRaid';
      } else if (kind === 'timed_wild_mega' || kind === 'wild_mega_base') {
        permitted = allowWildMega;
        categoryKey = 'autoWildMega';
      } else if (kind === 'roamer_hunt' || kind === 'timed_missing_dex' || kind === 'rare_missing_dex') {
        permitted = allowRareDex;
        categoryKey = 'autoRareDex';
      } else if (kind === 'cofarm_route') {
        const isCooldownSynergy = Boolean(task.meta?.cooldownSynergy?.active);
        const hasMissingDex = Array.isArray(task.meta?.missingDexIds) && task.meta.missingDexIds.length > 0;
        const hasActiveWildMega = Array.isArray(task.meta?.wildMegaKeys) &&
          task.meta.wildMegaKeys.some((mk) => !excludedSet.has(String(mk)) && !isMegaStoneSatisfiedForAuto(plan, s, mk, mdCfg, null));
        const matchedCats = [];
        if (mdCfg.autoCooldownBurn && isCooldownSynergy) matchedCats.push('autoCooldownBurn');
        if ((mdCfg.autoRareDex || mdCfg.autoRoute) && hasMissingDex) matchedCats.push('autoRareDex');
        const directPermitted = Boolean(mdCfg.autoRoute || matchedCats.length > 0);
        if ((mdCfg.autoWildMega || mdCfg.autoRoute) && hasActiveWildMega) matchedCats.push('autoWildMega');
        permitted = directPermitted || matchedCats.length > 0;
        deferWildOnlyCofarm = permitted && !directPermitted;
        if (matchedCats.length > 0) {
          matchedCats.sort((a, b) => rankOf(a) - rankOf(b));
          categoryKey = matchedCats[0];
        } else {
          categoryKey = 'autoRareDex';
        }
      }
      if (!permitted) continue;

      if (kind === 'chapter_mega_raid' || kind === 'golden_spot' || kind === 'timed_wild_mega' || kind === 'wild_mega_base') {
        const stoneKey = task.targetKey || task.meta?.key || null;
        if (stoneKey) {
          const own = getMegaStoneOwnership(plan, s, stoneKey);
          if (own.normalOwned && !own.shinyOwned && !own.shinyOnlyRaid) {
            deferShinyMega = true;
          }
        }
      }

      const dest = resolveChapterForTask(s, task, plan.world);
      if (!dest) continue;

      if (kind === 'golden_spot') {
        const built = buildSpotParty(s, task.meta?.partyUids || []);
        if (!built.ok) continue;
      }
      if (CATCHING_KINDS.has(kind)) {
        const balls = getPokeBallCount(s);
        if (balls != null && balls <= 0) continue;
      }
      candidates.push({
        task,
        dest,
        isPickup: kind === 'mega_wait_pickup' ? 1 : 0,
        pinned: Boolean(task.pinned),
        pinRank: Number.isInteger(task.pinRank) && task.pinRank >= 0 ? task.pinRank : 999999,
        catRank: rankOf(categoryKey, kind),
        deferShiny: deferShinyMega ? 1 : 0,
        deferWildCofarm: deferWildOnlyCofarm ? 1 : 0,
        origIdx: idx,
      });
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => {
      if (a.isPickup !== b.isPickup) return b.isPickup - a.isPickup;
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.pinned && b.pinned && a.pinRank !== b.pinRank) return a.pinRank - b.pinRank;
      if (a.deferWildCofarm !== b.deferWildCofarm) return a.deferWildCofarm - b.deferWildCofarm;
      if (a.catRank !== b.catRank) return a.catRank - b.catRank;
      if (a.deferShiny !== b.deferShiny) return a.deferShiny - b.deferShiny;
      return a.origIdx - b.origIdx;
    });
    return { task: candidates[0].task, dest: candidates[0].dest };
  }

  function diagnoseNoTarget(plan, s, mdCfg) {
    if (!plan) return '尚未生成规划，待命中';
    if (isPinnedOnlyCfg(mdCfg)) {
      const summary = classifyPinnedTargets(plan, s, mdCfg);
      if (summary.allCompleted) return '✅ 置顶队列已全部刷完';
      if (summary.waitingReason) return summary.waitingReason;
      return '当前置顶队列暂无可立即刷取的目标，待命中';
    }
    const allowWildMega = Boolean(mdCfg?.autoWildMega || mdCfg?.autoRoute);
    const allowMegaRaid = Boolean(mdCfg?.autoMegaRaid || mdCfg?.autoRoute);
    const allowSpot = Boolean(mdCfg?.autoSpot);
    if ((allowWildMega || allowMegaRaid || allowSpot) && plan.megas && !plan.megas.isChampion) {
      return '尚未解锁卡洛斯冠军（Maître Kalos），超级石暂未开放';
    }
    if (allowSpot && plan.megas && Array.isArray(plan.megas.items)) {
      const coolingSpots = plan.megas.items.filter((m) =>
        m.category === 'spot' &&
        m.status !== 'done' &&
        m.status !== 'locked' &&
        !m.pendingPickup &&
        m.cooldownLeft > 0 &&
        !isMegaStoneSatisfiedForAuto(plan, s, m.key, mdCfg, null)
      );
      if (coolingSpots.length > 0) {
        const minCd = Math.min(...coolingSpots.map((m) => m.cooldownLeft));
        return '金色据点本次判定未中，冷却中（还需 ' + minCd + ' 场战斗可再判定；建议开启「冷却期蹭图」清冷却）';
      }
    }
    if (allowWildMega && plan.megas && Array.isArray(plan.megas.items)) {
      const wilds = plan.megas.items.filter((m) => m.category === 'wild');
      const wantShinyMega = mdCfg?.farmShinyMega !== false;
      const missingNormal = wilds.filter((m) => !m.normalOwned);
      const missingShiny = wilds.filter((m) => m.normalOwned && !m.shinyOwned);
      if (missingNormal.length === 0 && missingShiny.length === 0) {
        return '全部 16 颗野外超级石（含异色）已双全毕业！';
      }
      if (missingNormal.length === 0 && missingShiny.length > 0 && !wantShinyMega) {
        return '野外超级石普通形态已全部拥有（勾选「持续刷到异色 Mega 石」可继续刷异色）';
      }
      const remaining = wantShinyMega ? wilds.filter((m) => !(m.normalOwned && m.shinyOwned)) : missingNormal;
      if (remaining.length > 0 && !remaining.some((m) => m.windowOpenNow)) {
        return '剩余野外超级石均需等待对应昼夜/天气窗口开启，待命中';
      }
    }
    if (allowMegaRaid && plan.megas && Array.isArray(plan.megas.items)) {
      const raids = plan.megas.items.filter((m) => m.category === 'raid' || m.category === 'story_raid');
      const openUnowned = raids.some((m) => m.windowOpenNow && !isMegaStoneSatisfiedForAuto(plan, s, m.key, mdCfg, null));
      if (!openUnowned && !allowWildMega && !allowSpot && !mdCfg?.autoRareDex) {
        return '当前小时暂无未完成的章节 Mega 团本，待命中';
      }
    }
    return '当前无满足条件的挂机目标，待命中';
  }

  function hasJob(sOrCfg, pilotCfg) {
    const State = getState();
    if (!sOrCfg) return false;
    const isCfgObj = typeof sOrCfg.mode === 'string' && !sOrCfg.adv && !sOrCfg.trainer && !Array.isArray(sOrCfg.mons);
    if (isCfgObj) {
      const cfg = sOrCfg;
      if (cfg.mode !== 'assist') return false;
      if (isPinnedOnlyCfg(cfg)) {
        return Boolean(Array.isArray(cfg.pinnedTargets) && cfg.pinnedTargets.length > 0);
      }
      return hasAnyAutoToggle(cfg);
    }
    const s = sOrCfg;
    if (!State) return false;
    const cfg = State.getCfg(s);
    if (cfg.mode !== 'assist') return false;
    const breaker = State.getBreaker(s);
    if (breaker.tripped) return false;
    if (State.session.pendingRestore && State.getSnapshot(s)) return true;
    if (isPinnedOnlyCfg(cfg)) {
      return Boolean(Array.isArray(cfg.pinnedTargets) && cfg.pinnedTargets.length > 0);
    }
    return hasAnyAutoToggle(cfg);
  }

  function isGlobalPilotError(e, state) {
    if (!state?.active || e?.deferred) return true;
    const msg = String(e?.message || e || '');
    return msg === '已停止' ||
      msg.includes('训练家已变化') ||
      msg.includes('游戏构建已变化') ||
      msg.includes('等待游戏恢复') ||
      msg.includes('等待游戏连接');
  }

  async function runProtectedDomStep(ctx, s, label, fn) {
    const State = getState();
    const { state, note } = ctx;
    // A registered pilot step runs inside the pilot's existing lock. A second
    // acquisition under "mega-dex" would conflict with its own parent.
    const allowPilotHost = state === P.pilot?.state && state?.active && state.busy && !standaloneBusy && getMutexOwner() === 'pilot';
    if (isMutexHeldByOther({ allowPilotHost })) {
      const holder = getMutexOwner();
      const why = '地图互斥锁正被 ' + (holder || '其他自动化') + ' 占用，稍后重试';
      State.session.status = why;
      return { ok: false, tripped: false, why };
    }
    const acquired = allowPilotHost || acquireMutex(MUTEX_TTL_MS);
    if (!acquired) {
      const why = '未能获取地图互斥锁，稍后重试';
      State.session.status = why;
      return { ok: false, tripped: false, why };
    }
    state.task = 'md-addon';
    const prevPending = state.pending;
    state.pending = { group: 'md-addon', label, at: Date.now() };
    try {
      ctx.check();
      const result = await fn();
      state.pending = prevPending;
      return { ok: true, result };
    } catch (e) {
      state.pending = prevPending;
      if (isGlobalPilotError(e, state)) throw e;
      const msg = String(e?.message || e || '未知异常');
      const res = State.recordError(s, label + '：' + msg);
      State.pushLog('异常 (' + res.breaker.consecutiveErrors + '/' + State.MAX_ERRORS + ')：' + msg);
      if (res.tripped) {
        note('超级石/图鉴扩展连续 ' + State.MAX_ERRORS + ' 次异常，已自动熔断降级至引导模式（地下与 Auto-up 不受影响）。', true);
        return { ok: false, tripped: true, why: '' };
      }
      const why = '扩展操作重试 (' + res.breaker.consecutiveErrors + '/' + State.MAX_ERRORS + ')：' + msg;
      State.session.status = why;
      return { ok: false, tripped: false, why };
    } finally {
      if (!allowPilotHost) releaseMutex();
    }
  }

  // 定点间隔留队 (keepSpot64): 金色据点进入 15 场冷却期间，保留已上阵的据点所需宝可梦在队伍中，
  // 避免每次未中都把据点宝可梦换出又在 15 战后换回！
  // 严格置顶模式（pinnedOnly）下关闭冷却清战，绝不为未置顶据点留队，也不让玩家滞留于非目标据点。
  function keepSpot64(s, task, snap, mdCfg, plan) {
    if (!mdCfg || mdCfg.spotStay64 === false) return false;
    if (isPinnedOnlyCfg(mdCfg)) return false;
    if (!mdCfg.autoSpot) return false;
    const spotKey = snap?.lastSpotKey || (snap?.targetKind === 'golden_spot' ? snap.targetKey : null);
    if (!snap || !spotKey) return false;
    if (isMegaStoneSatisfiedForAuto(plan, s, spotKey, mdCfg, null)) return false;
    const spotRec = plan?.megas?.byKey?.[spotKey];
    if (!spotRec || spotRec.category !== 'spot' || spotRec.status === 'done' || spotRec.status === 'locked') return false;
    const reqUids = arr(spotRec.partyUids).map(String).filter(Boolean);
    const curTeam = arr(s?.team).map(String);
    if (!reqUids.length || !reqUids.every((u) => curTeam.includes(u))) return false;
    // Stay in party when continuing the same spot, picking it up, or burning its 15-battle cooldown
    if (!task) {
      return spotRec.cooldownLeft > 0;
    }
    if ((task.kind === 'golden_spot' || task.kind === 'mega_wait_pickup') && task.targetKey === spotKey) {
      return true;
    }
    if (task.kind === 'cofarm_route' && task.meta?.cooldownSynergy?.active && spotRec.cooldownLeft > 0) {
      return true;
    }
    return false;
  }

  // 判断当前是否处于由本扩展进入的超级团体战中
  function ownedRaid(s) {
    const State = getState();
    const z = s?.adv?.zone;
    if (!isMegaChapterZone(z)) return false;
    const r = State?.session?.lastRaid;
    if (!r) return false;
    const zId = getZoneId(z);
    if (r.owner && State.who(s) && r.owner !== State.who(s)) return false;
    return r.zone === zId;
  }

  // 刷齐或取消团战后自动退回原章 (leaveCancelledRaid)
  async function leaveCancelledRaid(ctx, s, mdCfg, reason) {
    const State = getState();
    const a = s?.adv;
    if (a?.tower) return { acted: false, hold: true, why: towerWait(a.tower) };
    if (!a || a.pending || a.event || a.league || a.paused) {
      return { acted: false, hold: true, why: '等待冒险恢复，再退出已取消/完成的超级团体战' };
    }
    const r = State.session.lastRaid;
    const snap = State.getSnapshot(s);
    const backCh = Number.isInteger(snap?.chapter)
      ? snap.chapter
      : (Number.isInteger(r?.back) ? r.back : (Number.isInteger(a.zone?.back) ? a.zone.back : (Number.isInteger(a.chapter) ? a.chapter : null)));
    const dest = resolveChapterEntry(s, backCh);
    if (!dest) {
      State.session.lastRaid = null;
      return { acted: false, hold: false, why: '无法确认团体战前的原章节，请手动返回地图' };
    }
    if (Date.now() - (ctx.state?.lastMap || 0) < 3600) {
      return { acted: false, hold: true, why: (reason || '超级团体战已结束') + '，等待退回 ' + dest.chapter };
    }
    const label = '退出超级团体战并返回 ' + dest.chapter;
    const res = await runProtectedDomStep(ctx, s, label, () => travelToChapterSmart(ctx, s, dest, false));
    if (!res.ok) return res.tripped ? null : { acted: false, hold: false, why: res.why };
    ctx.state.lastMap = Date.now();
    State.session.lastRaid = null;
    State.clearActiveHold();
    State.recordSuccess(s);
    const msg = (reason || '目标已刷齐或取消') + '，已自动退出超级团体战并返回 ' + dest.chapter;
    State.session.status = msg;
    State.pushLog(msg);
    ctx.note('超级团体战 · 已退回 ' + dest.chapter, true);
    return { acted: true };
  }

  async function executeRestoreStep(ctx, s, snap, mdCfg, reason) {
    const State = getState();
    const { act, check, read, note, state } = ctx;
    const autoUpActive = Boolean(P.pilot?.state?.active && ctx.c?.up);

    // If Auto-up is enabled (and user didn't force manual restore), yield cleanly without touching pcc.up46.<who>!
    if (autoUpActive && !State.session.pendingRestore) {
      State.clearSnapshot(s);
      State.clearActiveHold();
      State.session.status = reason || '目标结束，已交还控制权给 Auto-up';
      State.pushLog(State.session.status);
      return null;
    }

    // 0. Exit Chapter Mega Raid FIRST before swapping party on #screen-team
    if (isMegaChapterZone(s.adv?.zone)) {
      const exitCh = Number.isInteger(snap.chapter)
        ? snap.chapter
        : (Number.isInteger(s.adv?.zone?.back) ? s.adv.zone.back : s.adv?.chapter);
      const exitDest = resolveChapterEntry(s, exitCh);
      if (exitDest) {
        if (Date.now() - (state.lastMap || 0) < 3600) {
          return { acted: false, hold: true, why: '等待退出超级团体战后再还原队伍' };
        }
        const r = await runProtectedDomStep(ctx, s, '退出超级团体战并返回 ' + exitDest.chapter, () => travelToChapterSmart(ctx, s, exitDest));
        if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
        state.lastMap = Date.now();
        State.session.lastRaid = null;
        State.recordSuccess(s);
        State.pushLog('已退出超级团体战并返回 ' + exitDest.chapter);
        note('超级石/图鉴扩展已退出超级团体战 · ' + exitDest.chapter, true);
        return { acted: true };
      }
    }

    // 1. Restore original party team if changed
    const wantTeam = arr(snap.team).map(String);
    const curTeam = arr(s.team).map(String);
    if (wantTeam.length && !sameArr(curTeam, wantTeam)) {
      const move = computeNextMove(s, wantTeam, { removeExtraFirst: true });
      if (!move || move.why) {
        const why = '等待原队伍成员返回：' + (move?.why || '');
        State.session.status = why;
        return { acted: false, hold: true, why };
      }
      const valid = () => {
        check();
        const cur = read();
        return safeAdventureState(cur, { allowMegaChapterZone: true }).ok && sameArr(arr(cur.team).map(String), curTeam);
      };
      const r = await runProtectedDomStep(ctx, s, '还原原队', () => changeTeamSmart(ctx, move, valid));
      if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
      if (r.result === false) {
        State.session.status = '还原原队被游戏状态打断，稍后自动重试';
        return { acted: false, hold: false, why: State.session.status };
      }
      State.recordSuccess(s);
      State.pushLog('正在还原扩展接管前的冒险队');
      note('超级石/图鉴扩展正在还原原冒险队', true);
      return { acted: true };
    }

    // 2. Restore original chapter if changed, OR sync s.road on same chapter when restored team isn't live on road yet
    if (Number.isInteger(snap.chapter)) {
      const needChapterTravel = s.adv?.chapter !== snap.chapter || isMegaChapterZone(s.adv?.zone);
      const needRoadSync = !needChapterTravel && wantTeam.length > 0 && !isTeamLiveOnRoad(s, wantTeam);
      if (needChapterTravel || needRoadSync) {
        const dest = resolveChapterEntry(s, snap.chapter);
        if (dest) {
          if (Date.now() - (state.lastMap || 0) < 3600) {
            return { acted: false, hold: true, why: needRoadSync ? '等待同步原冒险队出场冷却' : '等待切回原章节冷却' };
          }
          const lbl = needRoadSync ? ('同步原冒险队并回到 ' + dest.chapter) : ('切回原章节 ' + dest.chapter);
          const r = await runProtectedDomStep(ctx, s, lbl, () => travelToChapterSmart(ctx, s, dest, needRoadSync));
          if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
          state.lastMap = Date.now();
          State.recordSuccess(s);
          State.pushLog(needRoadSync ? ('已同步原冒险队出场 · ' + dest.chapter) : ('已还原章节至 ' + dest.chapter));
          note('超级石/图鉴扩展' + (needRoadSync ? '已同步原冒险队 · ' : '已切回原章节 · ') + dest.chapter, true);
          return { acted: true };
        }
      } else if (P.pilotSteps?.getScreen?.() === 'team' && typeof act?.screen === 'function') {
        await runProtectedDomStep(ctx, s, '返回冒险界面', () => act.screen('adventure'));
      }
    }

    // Fully restored!
    State.clearSnapshot(s);
    State.session.pendingRestore = false;
    State.clearActiveHold();
    // Reset per-round budget after a normal cooldown/window restore so the next 15-battle cycle starts fresh!
    if (typeof State.resetBudget === 'function' && !State.budgetStatus(mdCfg, resolveNowMs(ctx.now)).exceeded) {
      State.resetBudget();
    }
    State.recordSuccess(s);
    State.session.status = '已还原接管前的队伍与章节';
    State.pushLog(State.session.status);
    return { acted: true };
  }

  async function step(ctx) {
    const State = getState();
    const s = ctx?.s || ctx?.read?.();
    if (!s || !State) return null;

    const mdCfg = State.getCfg(s);
    const breaker = State.getBreaker(s);
    if (mdCfg.mode !== 'assist' || breaker.tripped) return null;

    const snap = State.getSnapshot(s);
    const pinnedOnly = isPinnedOnlyCfg(mdCfg);
    const hasWork = pinnedOnly
      ? (Array.isArray(mdCfg.pinnedTargets) && mdCfg.pinnedTargets.length > 0)
      : hasAnyAutoToggle(mdCfg);
    if (!hasWork && !(State.session.pendingRestore && snap)) {
      return null;
    }

    const now = resolveNowMs(ctx.now);
    const budget = State.budgetStatus(mdCfg, now);

    const inMegaChapterZone = isMegaChapterZone(s.adv?.zone);

    // Auto-dismiss benign single-button Mega Stone (.gf-modal) or new/shiny capture (.dexcard-modal) popup
    // before safety guards so neither Mega drops nor wild shiny capture cards ever deadlock transitions!
    if (
      isBenignNoticeModal(P.pilotSteps?.modal?.()) &&
      !P.underPlan?.staging &&
      !P.planner?.busy &&
      !root.PCG_QOL?.isUndergroundPriorityActive?.() &&
      !root.PCG_UG_DISPATCH?.isDispatching?.() &&
      !P.returnScreen?.interrupted?.()
    ) {
      const dismissed = await dismissBenignMegaGemModal(ctx);
      if (dismissed) {
        State.recordSuccess(s);
        return { acted: true };
      }
    }

    // Explicit restore request or budget exceeded
    if (State.session.pendingRestore || budget.exceeded) {
      if (snap) {
        const restoreGuard = checkSafetyGuards(ctx, mdCfg, { forRestore: true, allowMegaChapterZone: inMegaChapterZone });
        if (!restoreGuard.ok) return { acted: false, hold: false, why: restoreGuard.why };
        return executeRestoreStep(ctx, s, snap, mdCfg, budget.reason || '手动还原快照');
      }
      State.session.pendingRestore = false;
      State.clearActiveHold();
      if (budget.exceeded) {
        State.session.status = budget.reason;
        return { acted: false, hold: false, why: budget.reason };
      }
      return null;
    }

    // Full L3 safety guard check (allows active Chapter Mega Raid zone >= 9000000 so we can hold or cleanly exit)
    const guardRes = checkSafetyGuards(ctx, mdCfg, { forRestore: false, allowMegaChapterZone: inMegaChapterZone });
    if (!guardRes.ok) {
      State.session.status = guardRes.why;
      return { acted: false, hold: false, why: guardRes.why };
    }

    // Build plan & select strictly allowed target
    const plan = getPlan(s, now, ctx.liveWorld, ctx.plannerCtx);

    // Stale lastRaid cleanup & leaveCancelledRaid check: if currently in an owned Chapter Mega Raid
    // whose stone is now obtained, excluded, raid toggle turned off, or window expired -> auto return to original chapter!
    if (State.session.lastRaid?.zone && !ownedRaid(s)) {
      State.session.lastRaid = null;
    }
    if (ownedRaid(s)) {
      const lr = State.session.lastRaid;
      const excludedSet = new Set(arr(mdCfg.excludedTargets).map(String));
      const pinnedSet = new Set(arr(mdCfg.pinnedTargets).map(String));
      const raidMegaId = lr.key ? getOverlay()?.MEGAS_BY_KEY?.[lr.key]?.megaId : null;
      const allowRaid = pinnedOnly
        ? Boolean(
            lr.key && (
              pinnedSet.has(String(lr.key)) ||
              pinnedSet.has('p0:raid:' + lr.key) ||
              (raidMegaId != null && pinnedSet.has(String(raidMegaId)))
            )
          )
        : Boolean(mdCfg.autoMegaRaid || mdCfg.autoRoute);
      const raidDone = Boolean(lr.key && isMegaStoneSatisfiedForAuto(plan, s, lr.key, mdCfg, null));
      const raidExcluded = Boolean(lr.key && excludedSet.has(String(lr.key)));
      const raidMeta = lr.key ? plan?.world?.activeRaids?.[lr.key] : null;
      const raidExpired = Boolean(lr.key && plan?.world?.activeRaids && !(raidMeta && raidMeta.active));
      if (!allowRaid || raidDone || raidExcluded || raidExpired) {
        const why = raidDone
          ? '目标超级石已刷齐'
          : !allowRaid
            ? (pinnedOnly ? '目标超级石已移出置顶队列' : '超级团体战开关已关闭')
            : raidExcluded
              ? '目标超级石已排除'
              : '超级团体战窗口已结束';
        const pinnedCheck = pinnedOnly ? classifyPinnedTargets(plan, s, mdCfg) : null;
        const queueFinished = Boolean(pinnedOnly && pinnedCheck && (pinnedCheck.allCompleted || pinnedCheck.autoFarmable === 0));
        const nextCandidate = queueFinished ? null : selectAssistTarget(plan, s, mdCfg);
        if (nextCandidate) {
          // Transition directly to the next target without detouring through r.back!
          State.session.lastRaid = null;
          State.pushLog(why + '，准备直接衔接下一目标：' + nextCandidate.task.title);
        } else {
          return leaveCancelledRaid(ctx, s, mdCfg, why);
        }
      }
    }

    const pinnedSummary = pinnedOnly ? classifyPinnedTargets(plan, s, mdCfg) : null;

    // Case A (strict pinnedOnly): All auto-farmable pinned targets completed (or 0 farmable remain) ->
    // exit any active raid, restore pre-takeover snapshot cleanly, persist mode:'off' & resumeAfterReload:false, and stop!
    if (pinnedOnly && pinnedSummary && (pinnedSummary.allCompleted || pinnedSummary.autoFarmable === 0)) {
      const isAllDone = pinnedSummary.allCompleted;
      const finishMsg = isAllDone
        ? '✅ 置顶队列已全部刷完，已自动还原并停止'
        : '置顶队列中暂无可自动刷取的目标，已自动停止';
      if (ownedRaid(s)) {
        return leaveCancelledRaid(ctx, s, mdCfg, isAllDone ? '置顶队列已全部刷完' : '置顶队列无自动可刷项');
      }
      if (snap) {
        const restoreRes = await executeRestoreStep(
          ctx,
          s,
          snap,
          mdCfg,
          isAllDone ? '置顶队列已全部刷完，正在还原原队与原章节' : '置顶队列无自动可刷项，正在还原原队与原章节'
        );
        if (State.getSnapshot(s)) {
          return restoreRes;
        }
      } else if (inMegaChapterZone) {
        const exitCh = Number.isInteger(s.adv?.zone?.back)
          ? s.adv.zone.back
          : (Number.isInteger(s.adv?.chapter) ? s.adv.chapter : null);
        const exitDest = resolveChapterEntry(s, exitCh);
        if (exitDest) {
          if (Date.now() - (ctx.state?.lastMap || 0) < 3600) {
            return { acted: false, hold: true, why: '置顶队列已完成，等待退出超级团体战' };
          }
          const r = await runProtectedDomStep(ctx, s, '置顶队列完成 · 退出超级团体战', () => travelToChapterSmart(ctx, s, exitDest));
          if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
          ctx.state.lastMap = Date.now();
          State.recordSuccess(s);
          return { acted: true };
        }
      }
      stopStandalone({ persistOff: true, pause: false, save: s, reason: finishMsg });
      State.clearActiveHold();
      State.session.status = finishMsg;
      State.pushLog(finishMsg);
      if (typeof ctx.note === 'function') ctx.note(finishMsg, true);
      return { acted: true, completed: isAllDone, why: finishMsg };
    }

    const picked = selectAssistTarget(plan, s, mdCfg);

    // Detect if previous golden_spot target just rolled on chapter entry (hit mega.wait OR missed into 15-battle cooldown)
    const prevKind = State.session.activeKind || '';
    const prevKey = State.session.activeTargetKey || null;
    if (prevKind === 'golden_spot' && prevKey) {
      const prevRec = plan?.megas?.byKey?.[prevKey];
      if (prevRec) {
        if (prevRec.pendingPickup) {
          const hitKey = prevKey + ':hit:' + (prevRec.pendingPickupVariant || 'normal');
          if (State.session.lastLoggedSpotCooldown !== hitKey) {
            State.session.lastLoggedSpotCooldown = hitKey;
            State.pushLog(
              '⚡ ' + prevRec.stoneName + ' 触发金色据点待拾取（' + (prevRec.pendingPickupVariant === 'shiny' ? '闪光' : '普通') + '）！正在前进拾取'
            );
          }
        } else if (prevRec.cooldownLeft > 0 && !isMegaStoneSatisfiedForAuto(plan, s, prevKey, mdCfg, null)) {
          const cdKey = prevKey + ':' + (prevRec.extra?.lastSpotBattle ?? '');
          if (State.session.lastLoggedSpotCooldown !== cdKey) {
            State.session.lastLoggedSpotCooldown = cdKey;
            const pityCur = prevRec.pityCurrent || 0;
            const pityMax = Number(prevRec.pityMax) || 0;
            const rateNum = Number(prevRec.currentRate);
            const rateTxt = Number.isFinite(rateNum) && rateNum > 0
              ? '，当前率 ' + (Math.round(rateNum * 1000) / 10).toFixed(1) + '%'
              : '';
            const pityTxt = pityMax > 0
              ? '保底 ' + pityCur + '/' + pityMax + rateTxt
              : '累计未中 ' + pityCur + ' 次' + rateTxt;
            State.pushLog(
              prevRec.stoneName + ' 本次进图判定未中（' + pityTxt + '），进入 15 战冷却（剩 ' + prevRec.cooldownLeft + ' 战）'
            );
          }
        }
      }
    }

    if (!picked) {
      if (snap) {
        // keepSpot64: if cooling down for an incomplete Golden Spot and spotStay64 is enabled, keep spot team in party!
        if (keepSpot64(s, null, snap, mdCfg, plan)) {
          const spotRec = plan?.megas?.byKey?.[snap.targetKey];
          const cdMsg = '定点留队等待冷却 · ' + (spotRec?.stoneName || snap.targetKey) + '（还需 ' + (spotRec?.cooldownLeft ?? '?') + ' 战）';
          State.session.status = cdMsg;
          return { acted: false, hold: false, why: cdMsg };
        }
        const snapKey = prevKey || snap.targetKey || null;
        const snapRec = snapKey ? plan?.megas?.byKey?.[snapKey] : null;
        let restoreReason = '当前时间/天气窗口已结束，正在还原';
        if (snapKey && isMegaStoneSatisfiedForAuto(plan, s, snapKey, mdCfg, null)) {
          restoreReason = (snapRec ? snapRec.stoneName : snapKey) + ' 已获得，正在还原原队与原章节';
        } else if (snapRec && snapRec.category === 'spot' && snapRec.cooldownLeft > 0) {
          restoreReason = snapRec.stoneName + ' 本次判定未中，冷却中（还需 ' + snapRec.cooldownLeft + ' 战），暂还原等待清冷却';
        }
        return executeRestoreStep(ctx, s, snap, mdCfg, restoreReason);
      }
      // Even without a saved snapshot, NEVER stay trapped inside a finished Chapter Mega Raid!
      if (inMegaChapterZone) {
        const exitCh = Number.isInteger(s.adv?.zone?.back)
          ? s.adv.zone.back
          : (Number.isInteger(s.adv?.chapter) ? s.adv.chapter : null);
        const exitDest = resolveChapterEntry(s, exitCh);
        if (exitDest) {
          const Overlay = getOverlay();
          const raidRec = Overlay?.MEGA_CHAPTER_BY_CHAPTER?.[s.adv.chapter] || null;
          const actuallyObtained = Boolean(raidRec && isMegaStoneSatisfiedForAuto(plan, s, raidRec.key, mdCfg, null));
          if (Date.now() - (ctx.state?.lastMap || 0) < 3600) {
            return {
              acted: false,
              hold: true,
              why: actuallyObtained ? '超级石已获得，等待退出超级团体战' : '超级团体战窗口已结束，等待退出',
            };
          }
          const exitLabel = actuallyObtained ? '退出已获得超级石的超级团体战' : '退出已结束的超级团体战';
          const r = await runProtectedDomStep(ctx, s, exitLabel, () => travelToChapterSmart(ctx, s, exitDest));
          if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
          ctx.state.lastMap = Date.now();
          State.clearActiveHold();
          State.recordSuccess(s);
          State.session.status = actuallyObtained
            ? '目标超级石已获得，已自动退出超级团体战'
            : '当前超级团体战窗口已结束或已关闭，已自动退出超级团体战';
          State.pushLog(State.session.status);
          ctx.note(
            actuallyObtained ? '超级石已获得 · 已自动退出超级团体战' : '超级团体战窗口已结束 · 已自动退出',
            true
          );
          return { acted: true };
        }
      }
      State.clearActiveHold();
      const waitMsg = (pinnedOnly && pinnedSummary?.waitingReason) || diagnoseNoTarget(plan, s, mdCfg);
      State.session.status = waitMsg;
      return pinnedOnly ? { acted: false, hold: false, why: waitMsg } : null;
    }

    const { task, dest } = picked;
    const { act, check, read, note, state } = ctx;
    const pinPrefix = pinnedOnly && Number.isInteger(task.pinRank) && task.pinRank >= 0
      ? ('#' + (task.pinRank + 1) + ' ')
      : '';
    if (!State.session.startedAt) State.session.startedAt = now;

    // 0. If currently inside a Chapter Mega Raid and transitioning to a NON-raid task (Golden Spot / Wild / Dex / Pickup),
    // exit the Mega Raid directly to dest FIRST before touching #screen-team!
    if (isMegaChapterZone(s.adv?.zone) && task.kind !== 'chapter_mega_raid') {
      if (Date.now() - (state.lastMap || 0) < 3600) {
        State.setActiveTarget(task, dest.ch);
        return { acted: false, hold: true, why: '扩展接管中 · 等待退出超级团体战并前往 ' + dest.chapter };
      }
      State.saveSnapshot(s, { targetKey: task.targetKey, targetKind: task.kind });
      const r = await runProtectedDomStep(ctx, s, '退出超级团体战并前往 ' + dest.chapter, () => travelToChapterSmart(ctx, s, dest));
      if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
      state.lastMap = Date.now();
      State.session.lastRaid = null;
      State.recordSwitch(now);
      State.recordSuccess(s);
      State.setActiveTarget(task, dest.ch);
      State.session.status = '已退出超级团体战 · 前往 ' + dest.chapter;
      State.pushLog(State.session.status);
      note('超级石/图鉴扩展 · 退出团本并前往 ' + dest.chapter, true);
      return { acted: true };
    }

    // 1. Golden Spot party preparation (swap required mons into party, preserving snapshot first)
    if (task.kind === 'golden_spot') {
      const built = buildSpotParty(s, task.meta?.partyUids || [], snap?.team);
      if (!built.ok) {
        State.session.status = built.why;
        return { acted: false, hold: false, why: built.why };
      }
      const curTeam = arr(s.team).map(String);
      if (!sameArr(curTeam, built.team)) {
        const move = computeNextMove(s, built.team, { removeExtraFirst: true });
        if (!move || move.why) {
          State.session.status = move?.why || '无法调整据点阵容';
          return { acted: false, hold: false, why: State.session.status };
        }
        State.saveSnapshot(s, { targetKey: task.targetKey, targetKind: task.kind });
        const valid = () => {
          check();
          const cur = read();
          return safeAdventureState(cur, { allowMegaChapterZone: true }).ok && sameArr(arr(cur.team).map(String), curTeam);
        };
        const r = await runProtectedDomStep(ctx, s, '据点配队 · ' + task.title, () => changeTeamSmart(ctx, move, valid));
        if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
        if (r.result === false) {
          State.session.status = '据点配队被游戏状态打断，稍后自动重试';
          return { acted: false, hold: false, why: State.session.status };
        }
        State.recordSuccess(s);
        State.setActiveTarget(task, dest.ch);
        State.session.status = '据点上阵 · ' + task.title;
        State.pushLog(State.session.status);
        note('超级石扩展 · ' + task.title + '（调整阵容）', true);
        return { acted: true };
      }
    } else if (task.kind !== 'mega_wait_pickup' && snap && Array.isArray(snap.team) && snap.team.length) {
      // 1B. Transitioning from a Golden Spot team swap into a non-spot task:
      // keepSpot64 keeps the spot team across the 15-battle cooldown burn (cofarm_route with cooldownSynergy);
      // otherwise restore the user's original team first so spot mons aren't left stuck in the party!
      const autoUpActive = Boolean(P.pilot?.state?.active && ctx.c?.up);
      const keepForCooldown = keepSpot64(s, task, snap, mdCfg, plan);
      const wantTeam = arr(snap.team).map(String);
      const curTeam = arr(s.team).map(String);
      const isRaidWithoutEventTeam = task.kind === 'chapter_mega_raid' && (() => {
        const zId = resolveMegaRaidZoneId(task);
        if (!zId) return false;
        const zTeam = s.eventTeams?.['zone:' + zId];
        return !Array.isArray(zTeam) || zTeam.length === 0;
      })();
      if (!keepForCooldown && (!autoUpActive || isRaidWithoutEventTeam) && wantTeam.length && !sameArr(curTeam, wantTeam)) {
        const move = computeNextMove(s, wantTeam, { removeExtraFirst: true });
        if (move && !move.why) {
          const valid = () => {
            check();
            const cur = read();
            return safeAdventureState(cur, { allowMegaChapterZone: true }).ok && sameArr(arr(cur.team).map(String), curTeam);
          };
          const r = await runProtectedDomStep(ctx, s, '切图前还原原冒险队', () => changeTeamSmart(ctx, move, valid));
          if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
          if (r.result === false) {
            State.session.status = '还原原冒险队被游戏状态打断，稍后自动重试';
            return { acted: false, hold: false, why: State.session.status };
          }
          State.recordSuccess(s);
          State.setActiveTarget(task, dest.ch);
          State.session.status = '据点判定结束，正在还原原冒险队';
          State.pushLog(State.session.status);
          note('超级石扩展 · 正在还原原冒险队', true);
          return { acted: true };
        }
      }
    }

    // 2A. Chapter Weather Mega Raid (超级团体战): MUST enter [data-ch-tab="raid"] -> .mp-go[data-zone="9000000+megaId"]
    if (task.kind === 'chapter_mega_raid') {
      const targetZoneId = resolveMegaRaidZoneId(task);
      const curZoneId = getZoneId(s.adv?.zone);
      if (!targetZoneId) {
        State.session.status = '无法解析超级团体战区域编号 · ' + task.title;
        return { acted: false, hold: false, why: State.session.status };
      }
      if (curZoneId !== targetZoneId) {
        if (Date.now() - (state.lastMap || 0) < 3600) {
          State.setActiveTarget(task, dest.ch);
          return { acted: false, hold: true, why: '扩展接管中 · 等待进入超级团体战 ' + task.title };
        }
        State.saveSnapshot(s, { targetKey: task.targetKey, targetKind: task.kind });
        const backChapter = Number.isInteger(s.adv?.chapter) ? s.adv.chapter : dest.ch;
        const r = await runProtectedDomStep(ctx, s, '进入超级团体战 · ' + task.title, () => enterMegaChapterRaid(ctx, dest, targetZoneId));
        if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
        state.lastMap = Date.now();
        State.session.lastRaid = {
          key: task.targetKey || task.meta?.key || null,
          zone: targetZoneId,
          back: backChapter,
          owner: State.who(s),
          at: now,
        };
        State.recordSwitch(now);
        State.recordSuccess(s);
        State.setActiveTarget(task, dest.ch);
        State.session.status = '进入超级团体战 · ' + task.title;
        State.pushLog(State.session.status);
        note('超级石扩展 · 进入超级团体战 ' + task.title, true);
        return { acted: true };
      }
      State.setActiveTarget(task, dest.ch);
      const raidHoldMsg = (pinnedOnly ? '队列刷取中 · ' + pinPrefix : '扩展接管中 · 超级团体战 ') + task.title;
      State.session.status = raidHoldMsg;
      return { acted: false, hold: true, why: raidHoldMsg };
    }

    // 2B. Regular chapter travel (Golden Spot / Wild Mega / Rare Dex / Cofarm), exiting Mega Raid if needed
    if (s.adv?.chapter !== dest.ch || isMegaChapterZone(s.adv?.zone)) {
      if (Date.now() - (state.lastMap || 0) < 3600) {
        State.setActiveTarget(task, dest.ch);
        return { acted: false, hold: true, why: '扩展接管中 · 等待切换至 ' + dest.chapter };
      }
      State.saveSnapshot(s, { targetKey: task.targetKey, targetKind: task.kind });
      const r = await runProtectedDomStep(ctx, s, '前往 ' + dest.chapter, () => travelToChapterSmart(ctx, s, dest));
      if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
      state.lastMap = Date.now();
      State.recordSwitch(now);
      State.recordSuccess(s);
      State.setActiveTarget(task, dest.ch);
      State.session.status = '前往 ' + dest.chapter + ' · ' + task.title;
      State.pushLog(State.session.status);
      note('超级石/图鉴扩展 · 前往 ' + dest.chapter, true);
      return { acted: true };
    }

    // 2C. Golden Spot / Pickup chapter-entry trigger:
    // In live v0.6.292, Mega.spot() & Mega.waitingAt() ONLY run during chapter node generation (buildNodes).
    // If we are already inside dest.ch when party/cooldown becomes ready (or mega_wait_pickup has no ahead ? tile),
    // restart dest.ch once so the game rolls Mega.spot / spawns the golden ? pickup tile.
    if (task.kind === 'mega_wait_pickup' || task.kind === 'golden_spot') {
      const stoneKey = task.targetKey || task.meta?.key || null;
      const nodes = Array.isArray(s.adv?.nodes) ? s.adv.nodes : [];
      const curNode = Number.isInteger(s.adv?.node) ? s.adv.node : Math.max(0, Math.floor(Number(s.adv?.node) || 0));
      const hasAheadTargetGem = Boolean(
        stoneKey && nodes.some((nd, idx) => idx >= curNode && nd?.find?.gem === stoneKey)
      );
      const battlesNow = Math.max(0, Math.floor(Number(s.stats?.battles) || 0));
      const lastTry = State.session.lastSpotEntryRestart || null;
      const recentlyRetriedSame = Boolean(
        lastTry &&
        lastTry.key === stoneKey &&
        lastTry.ch === dest.ch &&
        lastTry.battles === battlesNow &&
        now - lastTry.at < 20000
      );
      const partyLiveOnRoadBefore = task.kind === 'golden_spot'
        ? isSpotPartyLiveOnRoad(s, task.meta?.partyUids || [])
        : true;
      const needsPickupRespawn = task.kind === 'mega_wait_pickup' && stoneKey && !hasAheadTargetGem;
      const needsSpotRoadSync = task.kind === 'golden_spot' && stoneKey && !hasAheadTargetGem && !partyLiveOnRoadBefore;
      const needsSpotEntryRoll = task.kind === 'golden_spot' && stoneKey && !hasAheadTargetGem && partyLiveOnRoadBefore && !recentlyRetriedSame;
      if (needsPickupRespawn || needsSpotRoadSync || needsSpotEntryRoll) {
        if (Date.now() - (state.lastMap || 0) < 3600) {
          State.setActiveTarget(task, dest.ch);
          return { acted: false, hold: true, why: '扩展接管中 · 等待重开 ' + dest.chapter + (needsSpotRoadSync ? ' 同步据点阵容' : ' 触发金色据点') };
        }
        State.saveSnapshot(s, { targetKey: task.targetKey, targetKind: task.kind });
        const label = needsPickupRespawn
          ? '重开 ' + dest.chapter + ' 刷新金色据点拾取'
          : needsSpotRoadSync
            ? '重开 ' + dest.chapter + ' 同步据点阵容出场'
            : '重开 ' + dest.chapter + ' 触发金色据点判定';
        const r = await runProtectedDomStep(ctx, s, label, () => travelToChapterSmart(ctx, s, dest, true));
        if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
        state.lastMap = Date.now();
        // Only record lastSpotEntryRestart when the spot party was ALREADY live in s.road before this restart
        // (because live app.js runs Mega.spot() BEFORE updating s.road from s.team!).
        if (partyLiveOnRoadBefore) {
          State.session.lastSpotEntryRestart = { key: stoneKey, ch: dest.ch, battles: battlesNow, at: now };
        }
        State.recordSuccess(s);
        State.setActiveTarget(task, dest.ch);
        State.session.status = label + ' · ' + task.title;
        State.pushLog(State.session.status);
        note('金色据点 · ' + label, true);
        return { acted: true };
      }
    }

    // 3. Already on target team & chapter -> check shouldTriggerCutoffReset (过末节点立即截断重置)
    const nodeRange = computeTargetNodeRange(s, task);
    const cutoffEnabled = mdCfg.cutoffReset !== false && mdCfg.autoRestartAfterRange !== false;
    const triggerCutoff = cutoffEnabled && (shouldTriggerCutoffReset(s, task) || Boolean(nodeRange && nodeRange.shouldRestart && !s.adv?.battle));
    if (triggerCutoff) {
      if (Date.now() - (state.lastMap || 0) < 3600) {
        State.setActiveTarget(task, dest.ch);
        return { acted: false, hold: true, why: '已过末节点（' + formatRangeTag(nodeRange) + '），等待截断重开冷却' };
      }
      const restartLabel = '过末节点截断重开 · ' + dest.chapter + (nodeRange ? '（' + formatRangeTag(nodeRange) + '）' : '');
      const r = await runProtectedDomStep(ctx, s, restartLabel, () => travelToChapterSmart(ctx, s, dest, true));
      if (!r.ok) return r.tripped ? null : { acted: false, hold: false, why: r.why };
      state.lastMap = Date.now();
      // Same-chapter cutoff restart does NOT consume cross-chapter maxSwitches budget!
      State.recordSuccess(s);
      State.setActiveTarget(task, dest.ch);
      State.session.status = '已过末节点' + (nodeRange ? '（' + formatRangeTag(nodeRange) + '）' : '') + '，立即截断重开加速';
      State.pushLog(State.session.status);
      note('截断重开 · ' + dest.chapter, true);
      return { acted: true };
    }

    // Hold L3 slot so L4 Auto-up defers cleanly (show live [min..max] tile range when available)
    State.setActiveTarget(task, dest.ch);
    const rangeSuffix = nodeRange ? ' · ' + formatRangeTag(nodeRange) : '';
    const holdMsg = (pinnedOnly ? '队列刷取中 · ' + pinPrefix : '扩展接管中 · ') + task.title + '（' + dest.chapter + rangeSuffix + '）';
    State.session.status = holdMsg;
    return { acted: false, hold: true, why: holdMsg };
  }

  // =========================================================================
  // Self-Contained Standalone Auto-Farm Loop (Zero Lite pilot.js Version Lock)
  // Yields completely whenever P.pilot.state.active or busy is true.
  // =========================================================================
  const STANDALONE_INTERVAL_MS = 2500;
  let standaloneTimer = null;
  let standaloneBusy = false;
  let restoreBusy = false;
  let stoppingStandalone = false;
  let suppressAutoStartStandalone = false;
  const standalonePilotState = { active: false, busy: false, task: '', pending: null, lastMap: 0 };

  async function requestRestoreSnapshot(s) {
    const State = getState();
    if (!s || !State) return { ok: false, why: '未就绪' };
    if (restoreBusy) return { ok: false, why: '正在还原原队快照，请稍候。' };
    const snap = State.getSnapshot(s);
    if (!snap) return { ok: false, why: '没有待还原的快照。' };
    if (P.pilot?.state?.active) {
      State.session.pendingRestore = true;
      return { ok: true, queued: true, note: '已排入调度队列，将在下一拍自动还原。' };
    }

    // Stop standalone loop cleanly and wait for any in-flight standalone tick to finish
    // (standalone shares MUTEX_OWNER = 'mega-dex', so isMutexHeldByOther() would not block it).
    if (isStandaloneRunning() || standaloneBusy || standalonePilotState.busy) {
      stopStandalone({ pause: true });
      const drainDeadline = Date.now() + 8000;
      while ((standaloneBusy || standalonePilotState.busy) && Date.now() < drainDeadline) {
        await delayMs(100);
      }
      if (standaloneBusy || standalonePilotState.busy) {
        return { ok: false, why: '独立挂机任务仍在执行中，已暂停挂机，请稍后再试。' };
      }
    }

    const readSave = () => (P.pilotSteps?.read ? P.pilotSteps.read() : (P.save ? P.save.read() : s)) || s;
    if (isBenignNoticeModal(P.pilotSteps?.modal?.())) {
      await dismissBenignMegaGemModal({ note: (msg) => { if (State && msg) State.session.status = String(msg); } });
    }
    const liveSave = readSave();
    const advCheck = safeAdventureState(liveSave, { allowMegaChapterZone: isMegaChapterZone(liveSave.adv?.zone) });
    if (!advCheck.ok) return advCheck;
    if (isMutexHeldByOther()) return { ok: false, why: '其他自动化模块正占用地图互斥锁，请稍后重试。' };
    if (!acquireMutex(MUTEX_TTL_MS)) return { ok: false, why: '无法获取地图互斥锁，请稍后重试。' };

    restoreBusy = true;
    try {
      const check = () => {
        const cur = readSave();
        const ok = safeAdventureState(cur, { allowMegaChapterZone: true });
        if (!ok.ok) throw new Error(ok.why);
      };
      const note = (msg) => {
        if (State && msg) State.session.status = String(msg);
      };
      const act = P.pilotSteps.actions(check, note);
      const restoreCtx = { act, check, read: readSave, note };
      const wantTeam = arr(snap.team).map(String);

      // 0. Exit Chapter Mega Raid FIRST before swapping party on #screen-team
      const initialLive = readSave();
      if (isMegaChapterZone(initialLive.adv?.zone)) {
        const exitCh = Number.isInteger(snap.chapter)
          ? snap.chapter
          : (Number.isInteger(initialLive.adv?.zone?.back) ? initialLive.adv.zone.back : initialLive.adv?.chapter);
        const exitDest = resolveChapterEntry(initialLive, exitCh);
        if (exitDest) {
          acquireMutex(MUTEX_TTL_MS);
          const exited = await travelToChapterSmart(restoreCtx, initialLive, exitDest);
          if (exited === false) {
            return { ok: false, why: '退出超级团体战被游戏状态打断，请稍后重试。' };
          }
        }
      }

      let safety = 0;
      while (safety++ < 16) {
        const cur = readSave();
        const curTeam = arr(cur.team).map(String);
        if (!wantTeam.length || sameArr(curTeam, wantTeam)) break;
        const move = computeNextMove(cur, wantTeam, { removeExtraFirst: true });
        if (!move || move.why) return { ok: false, why: move?.why || '原队伍成员暂不在电脑中。' };
        acquireMutex(MUTEX_TTL_MS);
        const stepOk = await changeTeamSmart(
          restoreCtx,
          move,
          () => safeAdventureState(readSave(), { allowMegaChapterZone: true }).ok
        );
        if (stepOk === false) {
          return { ok: false, why: '还原原队被游戏状态打断，请稍后重试。' };
        }
      }

      const afterTeam = readSave();
      const finalTeam = arr(afterTeam.team).map(String);
      if (wantTeam.length && !sameArr(finalTeam, wantTeam)) {
        return { ok: false, why: '原队伍未能完全还原，请检查队伍与电脑状态后重试。' };
      }

      let dest = null;
      if (Number.isInteger(snap.chapter)) {
        const needChapterTravel = afterTeam.adv?.chapter !== snap.chapter || isMegaChapterZone(afterTeam.adv?.zone);
        const needRoadSync = !needChapterTravel && wantTeam.length > 0 && !isTeamLiveOnRoad(afterTeam, wantTeam);
        if (needChapterTravel || needRoadSync) {
          dest = resolveChapterEntry(afterTeam, snap.chapter);
          if (dest) {
            acquireMutex(MUTEX_TTL_MS);
            const travelled = await travelToChapterSmart(restoreCtx, afterTeam, dest, needRoadSync);
            if (travelled === false) {
              return { ok: false, why: (needRoadSync ? '同步原冒险队' : '切回原章节') + '被游戏状态打断，请稍后重试。' };
            }
          }
        } else if (P.pilotSteps?.getScreen?.() === 'team' && typeof act?.screen === 'function') {
          await act.screen('adventure');
        }
      }

      const finalSave = readSave();
      if (
        dest &&
        Number.isInteger(snap.chapter) &&
        (finalSave.adv?.chapter !== snap.chapter || isMegaChapterZone(finalSave.adv?.zone))
      ) {
        return { ok: false, why: '未能确认切回原章节「' + dest.chapter + '」，快照已保留。' };
      }

      State.clearSnapshot(finalSave);
      State.session.pendingRestore = false;
      State.session.lastRaid = null;
      State.clearActiveHold();
      State.session.status = '已还原接管前的队伍与章节';
      State.pushLog('已手动还原原队与原章节');
      return { ok: true, note: '已还原接管前的队伍与章节。' };
    } catch (e) {
      const why = String(e?.message || e || '还原原队快照失败');
      State.session.status = why;
      return { ok: false, why };
    } finally {
      restoreBusy = false;
      releaseMutex();
    }
  }

  function buildStandaloneCtx(s, now) {
    const State = getState();
    const rawPilotCfg = P.pilot?.load ? P.pilot.load(s) : null;
    // Always enforce stopShiny: true in standalone mode (Lite #pcc-root is hidden, so wild shiny must never be abandoned)
    const pilotCfg = Object.assign(
      { up: false },
      rawPilotCfg && typeof rawPilotCfg === 'object' ? rawPilotCfg : {},
      { stopShiny: true }
    );
    const defer = (msg) => Object.assign(new Error(msg), { deferred: true });
    const check = () => {
      if (!standalonePilotState.active) throw new Error('已停止');
      if (P.pilot?.state?.active) throw defer('原版调度器已接管，独立循环让位');
      if (P.underPlan?.staging || P.planner?.busy || root.PCG_QOL?.isUndergroundPriorityActive?.() || root.PCG_UG_DISPATCH?.isDispatching?.()) {
        throw defer(P.planner?.busy ? '地下洞窟规划计算中，扩展让位' : '地下洞窟自动派遣优先执行，扩展让位');
      }
      if (isMutexHeldByOther() || (standalonePilotState.pending && getMutex()?.touch?.(MUTEX_OWNER, MUTEX_TTL_MS) === false)) {
        throw defer('地图操作权已变化，独立循环让位');
      }
      const domReady = checkDomReady();
      if (!domReady.ok) throw defer(domReady.why);
      const cur = P.pilotSteps?.read ? P.pilotSteps.read() : (P.save ? P.save.read() : s);
      if (!cur || !cur.adv) throw defer('等待读取存档');
      const whoCur = State?.who?.(cur);
      const whoInit = State?.who?.(s);
      if (whoInit && whoCur && whoCur !== whoInit) throw new Error('训练家已变化');
      if (arr(cur.adv.battle?.enemies).some((m) => m?.shiny) && cur.adv.battle?.kind === 'wild') {
        throw defer('发现野外异色，扩展已退让');
      }
      const ok = safeAdventureState(cur, { allowMegaChapterZone: true });
      if (!ok.ok) throw defer(ok.why);
    };
    const note = (msg) => {
      if (State && msg) State.session.status = String(msg);
    };
    const act = P.pilotSteps.actions(check, note);
    return {
      s,
      now: resolveNowMs(now),
      c: pilotCfg,
      state: standalonePilotState,
      act,
      check,
      read: () => (P.pilotSteps?.read ? P.pilotSteps.read() : (P.save ? P.save.read() : s)),
      note,
      version: () => (P.engine?.bundleName ? P.engine.bundleName() : ''),
    };
  }

  async function standaloneTick(opts) {
    if (standaloneBusy || restoreBusy) return null;
    if (P.pilot?.state?.active || P.pilot?.state?.busy || P.underPlan?.staging || P.planner?.busy || root.PCG_QOL?.isUndergroundPriorityActive?.() || root.PCG_UG_DISPATCH?.isDispatching?.()) return null;
    if (isMutexHeldByOther()) return null;
    const State = getState();
    if (!State || !P.pilotSteps?.actions) return null;
    const domReady = checkDomReady();
    if (!domReady.ok) {
      State.session.status = domReady.why;
      return { acted: false, hold: false, why: domReady.why };
    }
    const s = (opts && opts.save) || (P.pilotSteps?.read ? P.pilotSteps.read() : (P.save ? P.save.read() : P.app?.save));
    if (!s) return null;
    const cfg = State.getCfg(s);
    const breaker = State.getBreaker(s);
    if (cfg.mode !== 'assist' || breaker.tripped || (!opts?.manualOnce && State.session.paused) || !hasJob(s)) {
      if (!opts?.manualOnce) stopStandalone({ persistOff: false });
      return null;
    }
    standaloneBusy = true;
    const prevActive = standalonePilotState.active;
    standalonePilotState.active = true;
    standalonePilotState.busy = true;
    try {
      const ctx = buildStandaloneCtx(s, opts?.now);
      return await step(ctx);
    } catch (e) {
      const msg = String(e?.message || e || '独立执行异常');
      if (msg !== '已停止') State.session.status = msg;
      return { acted: false, hold: false, why: msg };
    } finally {
      standaloneBusy = false;
      standalonePilotState.busy = false;
      if (!State.session.standaloneActive) {
        standalonePilotState.active = false;
      } else if (opts?.manualOnce) {
        standalonePilotState.active = prevActive;
      }
      if (P.ui?.render) P.ui.render(false);
    }
  }

  function startStandalone(s, opts) {
    if (suppressAutoStartStandalone && !opts?.force) return false;
    const State = getState();
    const curSave = readLiveSave(s);
    if (!State || !curSave) return false;
    const cfg = State.getCfg(curSave);
    const breaker = State.getBreaker(curSave);
    if (cfg.mode !== 'assist' || breaker.tripped || !hasJob(curSave)) return false;
    if (typeof State.resetBudget === 'function' && State.budgetStatus(cfg, resolveNowMs()).exceeded) {
      State.resetBudget();
    }
    State.session.paused = false;
    State.session.standaloneActive = true;
    standalonePilotState.active = true;
    if (!standaloneTimer && typeof root.setInterval === 'function') {
      standaloneTimer = root.setInterval(() => {
        standaloneTick().catch(() => {});
      }, STANDALONE_INTERVAL_MS);
    }
    if (!opts?.deferFirstTick && typeof root.setTimeout === 'function') {
      root.setTimeout(() => {
        if (State.session.standaloneActive && !State.session.paused) {
          standaloneTick().catch(() => {});
        }
      }, 0);
    }
    return true;
  }

  function stopStandalone(opts) {
    if (standaloneTimer != null && typeof root.clearInterval === 'function') {
      root.clearInterval(standaloneTimer);
    }
    standaloneTimer = null;
    standalonePilotState.active = false;
    const State = getState();
    if (!State) return;
    State.session.standaloneActive = false;
    const o = opts && typeof opts === 'object' ? opts : {};
    const persistOff = o.persistOff === true;
    const isPause = Boolean(o.pause) && !persistOff;
    if (persistOff) {
      State.session.paused = false;
      State.clearActiveHold();
    } else if (isPause) {
      State.session.paused = true;
    }
    if (o.reason) {
      State.session.status = String(o.reason);
    }
    // Persist mode:'off' & resumeAfterReload:false (on explicit stop) or resumeAfterReload:false (on pause)
    // so reloading the game page NEVER resurrects farming!
    if ((persistOff || isPause) && !stoppingStandalone && typeof State.putCfg === 'function') {
      const curSave = readLiveSave(o.save);
      if (curSave) {
        stoppingStandalone = true;
        try {
          if (persistOff) {
            State.putCfg(curSave, { mode: 'off', resumeAfterReload: false });
          } else if (isPause) {
            State.putCfg(curSave, { resumeAfterReload: false });
          }
        } finally {
          stoppingStandalone = false;
        }
      }
    }
  }

  function isStandaloneRunning() {
    const State = getState();
    return Boolean(State?.session?.standaloneActive && !State?.session?.paused && standalonePilotState.active);
  }

  function isStandaloneBusy() {
    return Boolean(standaloneBusy || standalonePilotState.busy || restoreBusy);
  }

  function resolveSaveAndOpts(a, b) {
    if (b !== undefined) {
      return { s: readLiveSave(a), opts: (b && typeof b === 'object') ? b : {} };
    }
    if (a && typeof a === 'object' && (a.adv || a.trainer || Array.isArray(a.mons))) {
      return { s: a, opts: {} };
    }
    const opts = (a && typeof a === 'object') ? a : {};
    return { s: readLiveSave(opts.save), opts };
  }

  function getStatus(a, b) {
    const { s, opts } = resolveSaveAndOpts(a, b);
    const State = getState();
    const nowMs = resolveNowMs(opts?.now);
    const who = s && State && typeof State.who === 'function' ? State.who(s) : '';
    const cfg = s && State && typeof State.getCfg === 'function' ? State.getCfg(s) : null;
    const breaker = s && State && typeof State.getBreaker === 'function' ? State.getBreaker(s) : null;
    const snap = s && State && typeof State.getSnapshot === 'function' ? State.getSnapshot(s) : null;
    const sess = (State && State.session) || {};
    const budget = cfg && State && typeof State.budgetStatus === 'function' ? State.budgetStatus(cfg, nowMs) : null;
    const pilotActive = Boolean(P.pilot && P.pilot.state && P.pilot.state.active);
    const pilotBusy = Boolean(P.pilot && P.pilot.state && P.pilot.state.busy);
    const standaloneActive = isStandaloneRunning();
    const running = Boolean(pilotActive || standaloneActive);
    const paused = Boolean(sess.paused);
    const pinnedOnly = isPinnedOnlyCfg(cfg);
    let pinnedSummary = null;
    try {
      if (s && cfg) {
        const plan = opts?.plan || getPlan(s, nowMs);
        pinnedSummary = classifyPinnedTargets(plan, s, cfg);
      }
    } catch (e) {
      pinnedSummary = null;
    }

    return {
      online: true,
      hasSave: Boolean(s),
      who,
      mode: cfg ? cfg.mode : 'off',
      pinnedOnly,
      cfg,
      breaker,
      snapshot: snap
        ? {
            owner: snap.owner || who,
            chapter: Number.isInteger(snap.chapter) ? snap.chapter : 0,
            chapterName:
              (P.data && P.data.chapterNames && P.data.chapterNames[snap.chapter]) ||
              ('第 ' + ((snap.chapter || 0) + 1) + ' 章'),
            teamCount: Array.isArray(snap.team) ? snap.team.length : 0,
            team: Array.isArray(snap.team) ? snap.team.map(String) : [],
            teamMembers: Array.isArray(snap.team)
              ? (() => {
                  const combined = P.rotation && typeof P.rotation.combine === 'function' ? P.rotation.combine(s) : null;
                  const findAwayMon = (uid) => {
                    if (combined && combined.has(uid)) return combined.get(uid);
                    for (const sl of arr(s?.under?.slots)) {
                      const hit = arr(sl?.mons).find((x) => eq(x?.uid, uid));
                      if (hit) return hit;
                    }
                    const penHit = arr(s?.pension?.mons).find((x) => eq(x?.mon?.uid, uid));
                    if (penHit?.mon) return penHit.mon;
                    return null;
                  };
                  const resolveAwayTag = (uid) => {
                    if (arr(s?.under?.slots).some((sl) => arr(sl?.mons).some((x) => eq(x?.uid, uid)))) return '探险中';
                    if (arr(s?.pension?.mons).some((x) => eq(x?.mon?.uid, uid))) return '寄放中';
                    const trading = [s?.tradeOut?.mon, ...arr(s?.worldOuts).map((x) => x?.mon), s?.tradeIn?.mon, ...arr(s?.mktOut).map((x) => x?.mon)];
                    if (trading.some((x) => eq(x?.uid, uid))) return '交易中';
                    return '不在电脑';
                  };
                  return snap.team.map((u) => {
                    const uid = String(u);
                    const m = lookupMon(s, uid);
                    if (m) {
                      const name = P.dex?.name
                        ? P.dex.name(m.id)
                        : (getOverlay()?.speciesName?.(m.id) || ('#' + m.id));
                      return {
                        uid,
                        id: Number(m.id),
                        name,
                        shiny: Boolean(m.shiny),
                        level: Number(m.level) || 1,
                        missing: false,
                        awayTag: '',
                        awayReason: '',
                      };
                    }
                    const awayMon = findAwayMon(uid);
                    const awayName = awayMon
                      ? (P.dex?.name ? P.dex.name(awayMon.id) : (getOverlay()?.speciesName?.(awayMon.id) || ('#' + awayMon.id)))
                      : ('#' + uid.slice(0, 6));
                    return {
                      uid,
                      id: awayMon ? Number(awayMon.id) : 0,
                      name: awayName,
                      shiny: Boolean(awayMon?.shiny),
                      level: awayMon ? (Number(awayMon.level) || 1) : 0,
                      missing: true,
                      awayTag: resolveAwayTag(uid),
                      awayReason: locateUnavailableMonReason(s, uid),
                    };
                  });
                })()
              : [],
            hadAutoUp: Boolean(snap.hadAutoUp),
            targetKey: snap.targetKey || null,
            targetKind: snap.targetKind || null,
            lastSpotKey: snap.lastSpotKey || null,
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
      standaloneActive,
      running,
      paused,
      busy: isStandaloneBusy(),
      holding: Boolean(sess.holding),
      activeTarget: sess.activeTarget || null,
      activeTargetKey: sess.activeTargetKey || null,
      switches: budget ? Number(budget.switches) || 0 : Number(sess.switches) || 0,
      elapsedMin: budget ? Math.floor(Number(budget.elapsedMin) || 0) : 0,
      status: sess.status || '',
      pinnedSummary,
      updatedAt: Date.now(),
    };
  }

  function updateSnapshot(a, b) {
    const { s, opts } = resolveSaveAndOpts(a, b);
    const State = getState();
    if (!s || !State || typeof State.updateSnapshot !== 'function') {
      return { ok: false, error: '当前游戏页尚未加载有效存档', runtime: getStatus(null) };
    }
    const snap = State.updateSnapshot(s, opts);
    const runtime = getStatus(s);
    return {
      ok: Boolean(snap),
      snapshot: runtime.snapshot,
      runtime,
    };
  }

  async function startPinnedQueue(a, b) {
    const { s, opts } = resolveSaveAndOpts(a, b);
    const State = getState();
    if (!State || !s) {
      return { ok: false, code: 'NO_SAVE', error: '当前游戏页尚未加载有效存档', runtime: getStatus(null) };
    }
    const breaker = State.getBreaker(s);
    if (breaker.tripped) {
      return { ok: false, code: 'BREAKER_TRIPPED', error: '已触发异常熔断，请先解除熔断状态', runtime: getStatus(s) };
    }

    const curCfg = State.getCfg(s);
    const previewInput = Object.assign({}, curCfg, {
      pinnedOnly: true,
      autoCooldownBurn: false,
    });
    if (Array.isArray(opts.pinnedTargets)) previewInput.pinnedTargets = opts.pinnedTargets;
    if (Array.isArray(opts.excludedTargets)) previewInput.excludedTargets = opts.excludedTargets;
    if (typeof opts.farmShinyMega === 'boolean') previewInput.farmShinyMega = opts.farmShinyMega;
    if (typeof opts.autoRestartAfterRange === 'boolean') {
      previewInput.autoRestartAfterRange = opts.autoRestartAfterRange;
      previewInput.cutoffReset = opts.autoRestartAfterRange;
    } else if (typeof opts.cutoffReset === 'boolean') {
      previewInput.cutoffReset = opts.cutoffReset;
      previewInput.autoRestartAfterRange = opts.cutoffReset;
    }
    const previewCfg = typeof State.sanitizeCfg === 'function' ? State.sanitizeCfg(previewInput) : previewInput;
    const nowMs = resolveNowMs(opts.now);
    const previewPlan = getPlan(s, nowMs, opts.liveWorld, {
      prefs: {
        pinnedTargets: previewCfg.pinnedTargets,
        ignoredTargets: previewCfg.excludedTargets,
      },
    });
    const pinnedSummary = classifyPinnedTargets(previewPlan, s, previewCfg);

    if (pinnedSummary.total === 0) {
      return {
        ok: false,
        code: 'NO_FARMABLE_PINS',
        error: '置顶队列为空，请先在「优先 → 预约置顶队列」加入想要刷取的 Mega 石',
        pinnedSummary,
        runtime: getStatus(s),
      };
    }
    if (pinnedSummary.autoFarmable === 0) {
      return {
        ok: false,
        code: 'NO_FARMABLE_PINS',
        error: '置顶队列中没有可自动刷取的 Mega 石（仅手动提醒或已双毕业项无法自动刷）',
        pinnedSummary,
        runtime: getStatus(s),
      };
    }
    if (pinnedSummary.allCompleted) {
      return {
        ok: false,
        code: 'NO_FARMABLE_PINS',
        error: '置顶队列中可自动刷取的目标已全部双毕业，无需启动刷取',
        pinnedSummary,
        runtime: getStatus(s),
      };
    }

    // Atomic single putCfg BEFORE starting standalone so there is zero storage race
    const patch = {
      mode: 'assist',
      pinnedOnly: true,
      autoCooldownBurn: false,
      resumeAfterReload: true,
      pinnedTargets: previewCfg.pinnedTargets,
      excludedTargets: previewCfg.excludedTargets,
    };
    if (typeof opts.farmShinyMega === 'boolean') patch.farmShinyMega = opts.farmShinyMega;
    if (typeof opts.autoRestartAfterRange === 'boolean') {
      patch.autoRestartAfterRange = opts.autoRestartAfterRange;
      patch.cutoffReset = opts.autoRestartAfterRange;
    } else if (typeof opts.cutoffReset === 'boolean') {
      patch.cutoffReset = opts.cutoffReset;
      patch.autoRestartAfterRange = opts.cutoffReset;
    }

    planCache.key = '';
    State.session.paused = false;
    State.session.bootPausedFromAssist = false;
    if (typeof State.resetBudget === 'function') State.resetBudget();
    suppressAutoStartStandalone = true;
    try {
      State.putCfg(s, patch);
    } finally {
      suppressAutoStartStandalone = false;
    }
    State.pushLog('▶ 已启动置顶队列刷取（' + pinnedSummary.autoFarmable + ' 项可自动刷）');

    startStandalone(s, { deferFirstTick: true, force: true });
    let stepResult = null;
    if (!opts.skipImmediateTick && !P.pilot?.state?.active && !P.pilot?.state?.busy && P.pilotSteps?.actions) {
      stepResult = await standaloneTick({ save: s, now: nowMs });
    }
    const runtime = getStatus(s, { now: nowMs });
    return {
      ok: true,
      runtime,
      pinnedSummary: runtime.pinnedSummary,
      stepResult,
    };
  }

  async function stopPinnedQueue(a, b) {
    const { s, opts } = resolveSaveAndOpts(a, b);
    const State = getState();
    const reason = String(opts.reason || '已手动停止置顶队列刷取');
    stopStandalone({ persistOff: true, pause: false, save: s, reason });
    if (State) {
      State.pushLog('⏹ ' + reason);
    }
    let restoreResult = null;
    if (opts.restoreSnapshot === true && s && State && State.getSnapshot(s)) {
      restoreResult = await requestRestoreSnapshot(s);
    }
    return {
      ok: true,
      runtime: getStatus(s),
      restoreResult,
    };
  }

  async function syncPinnedTargets(a, b) {
    const { s, opts } = resolveSaveAndOpts(a, b);
    const State = getState();
    if (!State || !s) {
      return { ok: false, error: '当前游戏页尚未加载有效存档', runtime: getStatus(null) };
    }
    const curCfg = State.getCfg(s);
    const wasRunning = curCfg.mode === 'assist' && isStandaloneRunning();
    const patch = {};
    if (Array.isArray(opts.pinnedTargets)) patch.pinnedTargets = opts.pinnedTargets;
    if (Array.isArray(opts.excludedTargets)) patch.excludedTargets = opts.excludedTargets;
    planCache.key = '';
    // Update pinnedTargets / excludedTargets WITHOUT changing mode or resumeAfterReload
    const nextCfg = Object.keys(patch).length > 0 ? State.putCfg(s, patch) : curCfg;

    if (wasRunning) {
      if (isPinnedOnlyCfg(nextCfg) && (!Array.isArray(nextCfg.pinnedTargets) || nextCfg.pinnedTargets.length === 0)) {
        const stopMsg = '置顶队列已清空，已自动停止刷取';
        stopStandalone({ persistOff: true, pause: false, save: s, reason: stopMsg });
        State.pushLog('⏹ ' + stopMsg);
      } else if (!standaloneBusy && !restoreBusy && !P.pilot?.state?.active && P.pilotSteps?.actions) {
        await standaloneTick({ save: s, now: opts.now });
      }
    }
    return {
      ok: true,
      runtime: getStatus(s, { now: opts.now }),
    };
  }

  async function runOnceNow(s, opts) {
    const State = getState();
    const curSave = readLiveSave(s);
    if (!State || !curSave) return { ok: false, acted: false, why: '尚未读取存档' };
    if (P.pilot?.state?.active || P.pilot?.state?.busy) {
      return { ok: false, acted: false, yielded: true, why: '原版调度器正在运行，已自动让位' };
    }
    const cfg = State.getCfg(curSave);
    const breaker = State.getBreaker(curSave);
    const pinnedOnly = isPinnedOnlyCfg(cfg);
    if (cfg.mode !== 'assist') {
      return {
        ok: false,
        acted: false,
        why: pinnedOnly ? '请先在「优先 → 预约置顶队列」点击「按队列开刷」' : '请先开启至少一个自动挂机刷取开关',
      };
    }
    if (breaker.tripped) return { ok: false, acted: false, why: '已触发异常熔断，请先解除熔断状态' };
    if (!hasJob(curSave)) {
      return {
        ok: false,
        acted: false,
        why: pinnedOnly ? '置顶队列为空，请先加入想要刷取的 Mega 石' : '当前未勾选任何自动刷取开关',
      };
    }
    if (typeof State.resetBudget === 'function' && State.budgetStatus(cfg, resolveNowMs(opts?.now)).exceeded) {
      State.resetBudget();
    }
    const res = await standaloneTick({ save: curSave, now: opts?.now, manualOnce: true });
    return Object.assign({ ok: Boolean(res && (res.acted || res.hold)) }, res || { acted: false, hold: false, why: State.session.status });
  }

  // Auto-boot standalone loop ONLY if persisted config is already 'assist' with explicit resumeAfterReload===true
  // Retries briefly if game save hasn't finished hydrating from localStorage yet.
  if (P.store?.ready && typeof P.store.ready.then === 'function') {
    P.store.ready.then(() => {
      let tries = 0;
      const tryBoot = () => {
        const s = P.save ? P.save.read() : P.app?.save;
        const State = getState();
        if (!s || !State) {
          if (++tries < 10 && typeof root.setTimeout === 'function') {
            root.setTimeout(tryBoot, 1500);
          }
          return;
        }
        const cfg = State.getCfg(s);
        if (cfg.mode === 'assist' && cfg.resumeAfterReload === true && !State.session.paused && hasJob(s)) {
          startStandalone(s);
        }
      };
      tryBoot();
    });
  }

  const api = {
    HARD_BANNED_KINDS,
    AUTO_FARMABLE_MEGA_CATEGORIES,
    PINNED_AUTO_KINDS,
    SINGLE_FORM_BASES,
    monConflict,
    setLiveWorld,
    buildPlannerContext,
    getPlan,
    resolveChapterEntry,
    resolveChapterForTask,
    extractTargetRouteNames,
    computeTargetNodeRange,
    computeLastTriggerNode,
    shouldTriggerCutoffReset,
    keepSpot64,
    ownedRaid,
    leaveCancelledRaid,
    questStamp,
    isMutexHeldByOther,
    acquireMutex,
    releaseMutex,
    buildSpotParty,
    computeNextMove,
    changeTeamSmart,
    getReservedUids,
    enqueueEvoBatchToAutoUp,
    confirmTravelToChapter,
    pollAlerts,
    formatSummaryText,
    isTaskExcluded,
    getFreeBoxSlots,
    getNextWildShinyDistance,
    DEFAULT_FARM_ORDER,
    normalizeFarmOrder,
    getZoneId,
    isMegaChapterZone,
    roadUids,
    isTeamLiveOnRoad,
    isSpotPartyLiveOnRoad,
    isBenignMegaGemModal,
    isBenignCaptureNoticeModal,
    isBenignNoticeModal,
    dismissBenignMegaGemModal,
    resolveMegaRaidZoneId,
    enterMegaChapterRaid,
    travelToChapterSmart,
    getMegaStoneOwnership,
    isMegaStoneSatisfiedForAuto,
    checkSafetyGuards,
    classifyPinnedTargets,
    selectAssistTarget,
    hasJob,
    step,
    updateSnapshot,
    requestRestoreSnapshot,
    startStandalone,
    stopStandalone,
    isStandaloneRunning,
    isStandaloneBusy,
    getStatus,
    getRuntime: getStatus,
    startPinnedQueue,
    stopPinnedQueue,
    syncPinnedTargets,
    runOnceNow,
  };

  P.mdAddon = P.mdAddon || {};
  P.mdAddon.exec = api;

  // Register inert-when-OFF hooks with PCC.addons (created in split.js)
  if (P.addons && typeof P.addons.register === 'function') {
    P.addons.register({
      id: 'mega-dex-addon',
      tab: 'megadex',
      reserved: getReservedUids,
      hasJob,
      pilotStep: step,
    });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
