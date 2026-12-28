/* Mega-Dex Core — Event-Driven Window/Change Detector & Deduplicated Alert Generator
 * Pure state machine (zero DOM, zero storage side effects; caller persists `firedMap`).
 * UMD (Node CommonJS + Browser global window.MegaDexWatcher).
 */
(function (root, factory) {
  const Overlay = (typeof module !== "undefined" && module.exports)
    ? require("./overlay-v06292.js")
    : (root && root.MegaDexOverlay);
  const Planner = (typeof module !== "undefined" && module.exports)
    ? require("./planner.js")
    : (root && root.MegaDexPlanner);
  const api = factory(Overlay, Planner);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MegaDexWatcher = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function (Overlay, Planner) {
  "use strict";

  if (!Overlay || !Planner) {
    throw new Error("MegaDexWatcher requires MegaDexOverlay and MegaDexPlanner.");
  }

  const DEFAULT_PRE_OPEN_MIN = 10;
  const DEFAULT_CLOSING_MIN = 15;
  const DEFAULT_TTL_MS = 24 * 3600 * 1000;
  const ROAMER_SLOT_MS = 15 * 60 * 1000;

  function createState(initial) {
    const src = (initial && typeof initial === "object") ? initial : {};
    return {
      firedMap: Object.assign({}, src.firedMap || {}),
      lastSerial: src.lastSerial ?? null,
      lastHourKey: src.lastHourKey ?? null,
      lastParisDay: src.lastParisDay ?? null,
      lastRoamerSlot: src.lastRoamerSlot ?? null,
      lastSpotCooldowns: Object.assign({}, src.lastSpotCooldowns || {})
    };
  }

  const isValidNum = (v) => v != null && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v));

  function resetExpired(firedMap, nowMs, ttlMs) {
    const now = isValidNum(nowMs) ? Number(nowMs) : Date.now();
    const ttl = isValidNum(ttlMs) && Number(ttlMs) > 0 ? Number(ttlMs) : DEFAULT_TTL_MS;
    const next = {};
    for (const [k, ts] of Object.entries(firedMap || {})) {
      if (isValidNum(ts) && (now - Number(ts)) < ttl) {
        next[k] = Number(ts);
      }
    }
    return next;
  }

  // Event-driven recompute gate: avoids polling overhead by triggering only on meaningful state transitions
  function shouldRecompute(prevState, snapshot) {
    const st = createState(prevState);
    const snap = (snapshot && typeof snapshot === "object") ? snapshot : {};
    const save = snap.save ? (Overlay.unpackSave(snap.save) || {}) : {};
    const clockInfo = Overlay.parseClockOffset(snap.clockRaw, snap.now);
    const now = isValidNum(snap.now) ? Number(snap.now) : clockInfo.gameNow;
    const paris = Overlay.getParisTimeInfo(now);
    const roamerSlot = Math.floor(now / ROAMER_SLOT_MS);
    const reasons = [];

    if (snap.force) reasons.push("force");

    const serial = snap.saveSerial !== undefined ? snap.saveSerial : (save.lastTick ?? null);
    if (st.lastSerial === null || (serial !== null && serial !== st.lastSerial)) {
      reasons.push("save_changed");
    }
    if (st.lastHourKey === null || paris.hourKey !== st.lastHourKey) {
      reasons.push("hour_boundary");
    }
    if (st.lastParisDay === null || paris.dateKey !== st.lastParisDay) {
      reasons.push(paris.isTuesday ? "paris_tuesday_rollover" : "paris_day_rollover");
    }
    if (st.lastRoamerSlot === null || roamerSlot !== st.lastRoamerSlot) {
      reasons.push("roamer_rotation");
    }

    const totalBattles = Number(save.stats?.battles) || 0;
    const qb = save.mega?.qb || {};
    const currentCooldowns = {};
    for (const sp of Overlay.MEGA_STONES) {
      if (sp.category !== "spot") continue;
      const cd = Overlay.spotCooldownLeft(totalBattles, qb[sp.key]);
      currentCooldowns[sp.key] = cd;
      const prevCd = st.lastSpotCooldowns[sp.key];
      if (prevCd > 0 && cd === 0) {
        reasons.push(`spot_cooldown_ready:${sp.key}`);
      }
    }

    const nextState = Object.assign({}, st, {
      lastSerial: serial,
      lastHourKey: paris.hourKey,
      lastParisDay: paris.dateKey,
      lastRoamerSlot: roamerSlot,
      lastSpotCooldowns: currentCooldowns
    });

    return {
      recompute: reasons.length > 0,
      reasons,
      now,
      paris,
      nextState
    };
  }

  // Deduplicated alert generator using pure `state.firedMap`
  function collectAlerts(planOrSave, state, opts) {
    const o = (opts && typeof opts === "object") ? opts : {};
    const st = createState(state);
    const isPlan = Boolean(planOrSave && planOrSave.megas && planOrSave.dex && Array.isArray(planOrSave.tasks));
    const plan = isPlan
      ? planOrSave
      : Planner.buildPriorityPlan(planOrSave, o.ctx || o, o.liveWorld);

    const now = isValidNum(o.now) ? Number(o.now) : plan.now;
    const paris = plan.paris || Overlay.getParisTimeInfo(now);
    const preOpenMin = isValidNum(o.preOpenMin) ? Number(o.preOpenMin) : DEFAULT_PRE_OPEN_MIN;
    const closingMin = isValidNum(o.closingMin) ? Number(o.closingMin) : DEFAULT_CLOSING_MIN;
    const ttlMs = isValidNum(o.ttlMs) ? Number(o.ttlMs) : DEFAULT_TTL_MS;

    const nextFired = resetExpired(st.firedMap, now, ttlMs);
    const alerts = [];

    const emit = (dedupeKey, payload) => {
      if (Object.prototype.hasOwnProperty.call(nextFired, dedupeKey)) return false;
      nextFired[dedupeKey] = now;
      alerts.push(Object.assign({ dedupeKey, at: now }, payload));
      return true;
    };

    // 1. mega.wait pending Golden Spot pickup (P0 — highest urgency)
    for (const m of plan.megas.items) {
      if (m.pendingPickup) {
        const variant = m.pendingPickupVariant || "normal";
        emit(`pickup:${m.key}:${variant}`, {
          kind: "mega_wait_pickup",
          severity: "P0",
          targetKey: m.key,
          targetId: m.megaId,
          title: `金色据点超级石待拾取：${m.stoneName}`,
          body: `${m.routeZh} 已刷新${variant === "shiny" ? "闪光" : "普通"}${m.stoneName}，前往即可零消耗领取。`,
          route: m.route,
          chapter: m.chapter
        });
      }
    }

    // 2. Tuesday Legendary Mega Raid open & incomplete (P0 advisory)
    const openLegendRaids = plan.megas.items.filter(
      m => m.category === "legend_raid" && m.windowOpenNow && m.status !== "done" && m.status !== "locked"
    );
    if (openLegendRaids.length > 0) {
      const idsKey = openLegendRaids.map(m => m.megaId).sort((a, b) => a - b).join(",");
      emit(`tuesday_raid:${paris.dateKey}:${idsKey}`, {
        kind: "tuesday_legend_raid",
        severity: "P0",
        advisoryOnly: true,
        targetKey: null,
        targetId: openLegendRaids[0].megaId,
        targetIds: openLegendRaids.map(m => m.megaId),
        title: `巴黎周二传说 Mega 团本已开放（${openLegendRaids.length} 只未毕业）`,
        body: `可挑战：${openLegendRaids.map(m => m.name).join("、")}（仅提示配队，不自动操作）。`,
        remainingMin: openLegendRaids[0].windowRemainingMin
      });
    }

    // 3. Golden Spot ready (cooldownLeft === 0, party owned, no priorSpot blocker, window open)
    for (const m of plan.megas.items) {
      if (
        m.category === "spot" &&
        !m.pendingPickup &&
        m.status !== "done" &&
        m.status !== "locked" &&
        m.cooldownLeft === 0 &&
        m.partyMissing.length === 0 &&
        !m.priorSpotBlocker &&
        m.windowOpenNow
      ) {
        const lastBattle = m.extra?.lastSpotBattle ?? 0;
        const cycleKey = m.when ? `${lastBattle}:${paris.hourKey}` : `${lastBattle}`;
        emit(`spot_ready:${m.key}:${cycleKey}`, {
          kind: "spot_ready",
          severity: "P1",
          targetKey: m.key,
          targetId: m.megaId,
          title: `金色据点冷却就绪：${m.stoneName}`,
          body: `${m.routeZh} 所需队伍已齐且冷却归零（保底 ${m.pityCurrent}/${m.pityMax}，当前 ${(m.currentRate * 100).toFixed(1)}%）。`,
          route: m.route,
          chapter: m.chapter,
          partyUids: m.partyUids
        });
      }
    }

    // 4. T-15m Closing-soon alerts (active Chapter Mega Raids, timed Spots, timed Wild Megas)
    for (const m of plan.megas.items) {
      if (m.status === "done" || m.status === "locked" || !m.windowOpenNow || m.pendingPickup) continue;
      if (m.category !== "raid" && m.category !== "story_raid" && m.category !== "spot" && m.category !== "wild") continue;
      if (m.category === "story_raid" && !m.extra?.raidActive) continue;
      if (m.windowRemainingMin != null && m.windowRemainingMin > 0 && m.windowRemainingMin <= closingMin) {
        const idTag = m.key || String(m.megaId);
        const sev = (m.category === "raid" || m.category === "story_raid") ? "P0" : "P1";
        emit(`closing:${m.category}:${idTag}:${paris.hourKey}`, {
          kind: "window_closing",
          severity: sev,
          targetKey: m.key,
          targetId: m.megaId,
          remainingMin: m.windowRemainingMin,
          title: `窗口即将结束（剩 ${m.windowRemainingMin} 分）：${m.stoneName}`,
          body: `${m.routeZh} 的 ${m.stoneName} 窗口将在 ${m.windowRemainingMin} 分钟后关闭。`,
          route: m.route,
          chapter: m.chapter
        });
      }
    }

    // 5. T-10m Pre-open alerts:
    //    (a) Explicit upcomingWindows supplied by caller: [{ kind, key, id, name, startsInMin, windowKey, route, chapter }]
    const explicitUpcoming = Array.isArray(o.upcomingWindows) ? o.upcomingWindows : [];
    for (const up of explicitUpcoming) {
      if (!up) continue;
      const startsIn = up.startsInMin != null
        ? Number(up.startsInMin)
        : (up.startsAt != null ? Math.ceil((Number(up.startsAt) - now) / 60000) : Number(up.inMin));
      if (!Number.isFinite(startsIn) || startsIn <= 0 || startsIn > preOpenMin) continue;
      const tag = up.key || String(up.megaId || up.id || up.name || "unknown");
      const winKey = up.windowKey != null
        ? String(up.windowKey)
        : (up.slot != null ? String(up.slot) : String(paris.hourKey + 1));
      const normKind = (up.kind === "mega_raid" || up.kind === "raid" || up.kind === "story_raid")
        ? "raid"
        : (up.kind || "window");
      emit(`preopen:${normKind}:${tag}:${winKey}`, {
        kind: "window_preopen",
        sourceKind: up.kind || "window",
        severity: up.severity || (normKind === "raid" ? "P0" : "P1"),
        targetKey: up.key || null,
        targetId: up.megaId ?? up.id ?? null,
        startsInMin: startsIn,
        startsAt: up.startsAt ?? null,
        endsAt: up.endsAt ?? null,
        when: up.when || null,
        title: `窗口即将开启（${startsIn} 分钟后）：${up.name || up.title || tag}`,
        body: `${up.routeZh || up.route || ""} 将在 ${startsIn} 分钟后开放。`,
        route: up.route || null,
        chapter: up.chapter ?? null
      });
    }

    //    (a2) Deterministic plan.world.upcomingWindows (72h forecast from v1.1.0 world engine)
    //         Emits T-10m pre-open alerts ONLY for uncompleted, unlocked Mega Chapter Raids & weather Mega Stones
    const worldUpcoming = Array.isArray(plan.world?.upcomingWindows) ? plan.world.upcomingWindows : [];
    for (const up of worldUpcoming) {
      if (!up) continue;
      const isRaidKind = up.kind === "mega_raid" || up.kind === "raid" || up.kind === "story_raid";
      const isWeatherMegaKind = up.kind === "wild_mega" || up.kind === "spot_mega";
      const isDexWeatherKind = up.kind === "dex_weather";
      if (!isRaidKind && !isWeatherMegaKind && !(isDexWeatherKind && o.includeDexWeatherAlerts)) continue;

      const startsIn = up.startsAt != null
        ? Math.ceil((Number(up.startsAt) - now) / 60000)
        : Number(up.startsInMin ?? up.inMin);
      if (!Number.isFinite(startsIn) || startsIn <= 0 || startsIn > preOpenMin) continue;

      // Never alert on completed or locked targets
      if (up.completed || up.locked) continue;
      const mRec = (up.key && plan.megas?.byKey?.[up.key]) || (up.megaId && plan.megas?.byId?.[up.megaId]) || null;
      if (mRec) {
        if (mRec.status === "done" || mRec.status === "locked") continue;
        if (mRec.category === "story_raid" && (mRec.shinyOwned || !plan.megas.isChampion)) continue;
      }

      const tag = up.key || String(up.megaId || up.id || up.title || "unknown");
      const winKey = up.windowKey != null
        ? String(up.windowKey)
        : (up.slot != null ? String(up.slot) : String(paris.hourKey + 1));
      const normKind = isRaidKind ? "raid" : (up.kind || "window");
      const label = (mRec && mRec.stoneName) || up.title || up.name || tag;
      emit(`preopen:${normKind}:${tag}:${winKey}`, {
        kind: "window_preopen",
        sourceKind: up.kind || "window",
        severity: isRaidKind ? "P0" : "P1",
        targetKey: up.key || null,
        targetId: (mRec && mRec.megaId) ?? up.megaId ?? up.id ?? null,
        startsInMin: startsIn,
        startsAt: up.startsAt ?? null,
        endsAt: up.endsAt ?? null,
        when: up.when || null,
        title: isRaidKind
          ? `章节 Mega 团本将在 ${startsIn} 分钟后开启：${label}`
          : `天气窗口将在 ${startsIn} 分钟后开启：${label}`,
        body: `${up.routeZh || (mRec && mRec.routeZh) || up.route || ""} 将在 ${startsIn} 分钟后开放。`,
        route: up.route || (mRec && mRec.route) || null,
        chapter: up.chapter ?? (mRec && mRec.chapter) ?? null
      });
    }

    //    (b) Built-in phase transition pre-open (T-10m before Paris 08:00 day or 20:00 night flip)
    if (paris.nextPhaseChangeMin > 0 && paris.nextPhaseChangeMin <= preOpenMin) {
      const nextPhase = paris.phase === "day" ? "night" : "day";
      const upcomingPhaseMegas = plan.megas.items.filter(
        m => (m.category === "wild" || m.category === "spot") &&
             m.when === nextPhase &&
             m.status !== "done" &&
             m.status !== "locked" &&
             !m.pendingPickup
      );
      for (const m of upcomingPhaseMegas) {
        emit(`preopen:phase:${m.key}:${paris.dateKey}:${nextPhase}`, {
          kind: "window_preopen",
          severity: "P1",
          targetKey: m.key,
          targetId: m.megaId,
          startsInMin: paris.nextPhaseChangeMin,
          title: `${nextPhase === "night" ? "夜晚" : "白天"}窗口 ${paris.nextPhaseChangeMin} 分钟后开启：${m.stoneName}`,
          body: `${m.routeZh} 的 ${m.stoneName} 将在 ${paris.nextPhaseChangeMin} 分钟后开放。`,
          route: m.route,
          chapter: m.chapter
        });
      }
    }

    //    (c) Built-in Paris Tuesday pre-open (Monday 23:50..23:59 Paris time)
    if (paris.weekday === "Mon" && paris.remainingMinInDay > 0 && paris.remainingMinInDay <= preOpenMin && plan.megas.isChampion) {
      const incompleteLegends = plan.megas.items.filter(
        m => m.category === "legend_raid" && m.status !== "done" && m.status !== "locked"
      );
      if (incompleteLegends.length > 0) {
        emit(`preopen:tuesday_raid:${paris.dateKey}`, {
          kind: "window_preopen",
          severity: "P0",
          advisoryOnly: true,
          targetKey: null,
          targetId: incompleteLegends[0].megaId,
          startsInMin: paris.remainingMinInDay,
          title: `巴黎周二传说 Mega 团本将在 ${paris.remainingMinInDay} 分钟后开启`,
          body: `仍有 ${incompleteLegends.length} 只传说 Mega 未毕业，请提前准备好对应配队。`
        });
      }
    }

    // 6. Spiritomb 108 souls quest ready at night
    const spQuest = plan.dex?.questProgress?.spiritomb;
    if (spQuest && !spQuest.done && spQuest.readyToTrigger) {
      emit(`quest:spiritomb_108:${paris.dateKey}`, {
        kind: "quest_ready",
        severity: "P1",
        targetKey: "spiritomb",
        targetId: 442,
        title: "花岩怪 108 灵魂已齐（夜晚可触发）",
        body: `已收集 ${spQuest.soulsOwned}/108 灵魂且图鉴幽灵 ${spQuest.ghostsOwned}/16，现在为夜晚，可前往神奥·灵魂之塔（Ch.52）触发花岩怪！`,
        route: "sinnoh:Tour Sacrée",
        chapter: 51
      });
    }

    const nextState = Object.assign({}, st, {
      firedMap: nextFired,
      lastHourKey: paris.hourKey,
      lastParisDay: paris.dateKey,
      lastRoamerSlot: Math.floor(now / ROAMER_SLOT_MS)
    });

    return {
      alerts,
      nextState
    };
  }

  return Object.freeze({
    CORE_VERSION: Overlay.CORE_VERSION || "1.1.0",
    DEFAULT_PRE_OPEN_MIN,
    DEFAULT_CLOSING_MIN,
    DEFAULT_TTL_MS,
    createState,
    resetExpired,
    shouldRecompute,
    collectAlerts
  });
});
