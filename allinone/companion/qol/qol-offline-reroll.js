/* Poke'Catch Unified MV3 — 500-Round Offline Seed Reroll State Machine
 * Ported cleanly from 树大哥改版 predict-view.js (pcc:predict-auto) with ZERO static 1.89MB bundle:
 *  - Uses the live page's existing PCC.engine / sandbox/engine.html (or PCC.predictEngine if present).
 *  - Persists reroll progress in localStorage['pcc:predict-auto'] & tab ID in sessionStorage['pcc:predict-auto-tab'],
 *    surviving page reloads and syncing across tabs.
 *  - Triggered via PCG_QOL_ACTION:
 *      { action: 'startOfflineReroll', targetMin, mode }
 *      { action: 'stopOfflineReroll' }
 *      { action: 'updateOfflineRerollTarget', targetMin }
 *      { action: 'getOfflineRerollState' }
 *      { action: 'takeOverOfflineReroll' }
 *  - Renders a compact Shadow-DOM in-page status bar ONLY when active or showing a recent result/stop note.
 *  - Respects window.__PCC_MUTEX__ ('offline-reroll') and yields when PCG_QOL.isPilotBusy() is true.
 */

(function (root) {
  "use strict";

  if (typeof root.__PCG_OFFLINE_REROLL_TEARDOWN__ === "function") {
    try {
      root.__PCG_OFFLINE_REROLL_TEARDOWN__();
    } catch (_) {
      // Ignore prior teardown errors
    }
  }

  const QOL = root.PCG_QOL;
  if (!QOL) {
    return;
  }

  let disposed = false;

  const MAX_MS = 8 * 3600 * 1000;
  const MAX_TARGET_MIN = Math.round(MAX_MS / 60000);
  const MAX_ROUNDS = 500;
  const AUTO_KEY = "pcc:predict-auto";
  const TAB_KEY = "pcc:predict-auto-tab";
  const DISMISSED_ID_KEY = "pcg_qol_reroll_dismissed_id_v1";
  const POS_KEY = "pcg_qol_reroll_bar_pos_v1";
  const COLLAPSE_KEY = "pcg_qol_reroll_bar_collapsed_v1";
  const MUTEX_OWNER = "offline-reroll";
  const BAR_HOST_ID = "pcg-qol-reroll-bar";
  const DRAG_THRESHOLD_PX = 5;
  const VIEWPORT_MARGIN = 8;
  const HEALTH_POLL_MS = 2000;

  const MY_GEN = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    if (root.document?.documentElement?.dataset) {
      root.document.documentElement.dataset.pcgRerollGen = MY_GEN;
    }
  } catch (_) {}

  const sim = { running: false, runId: 0, result: null, progress: null };
  let activeRun = null;
  let barHost = null;
  let barShadow = null;
  let barUi = null;
  let docElObs = null;
  let healthTimer = 0;
  let simTimeoutTimer = 0;
  let simCancelCb = null;
  let simEarlyAbortCb = null;
  const activeSleepTimers = new Set();

  let barDismissed = false;
  let dismissedRunId = readDismissedId();
  let prevDocTitle = "";
  let barCollapsed = readCollapsedPref();
  let hasCustomPos = false;
  let lastAppliedPos = null;
  let dragState = null;
  let lastPointerMoveEv = null;
  let lastRenderSig = "";
  let lastBadgesHtml = "";

  // Immediately sweep any orphaned bars left behind by a prior extension instance
  dedupBarHosts(null);

  const tabId = getTabId();
  let auto = readAuto();
  if(root.PCC?.fusion)root.PCC.fusion.rerolling=()=>!!(auto?.on||activeRun?.on||sim.running);
  if (auto && isDismissedAuto(auto)) {
    barDismissed = true;
    const dKey = getAutoRunKey(auto);
    if (dKey) dismissedRunId = dKey;
    if (!auto.on) {
      try {
        root.localStorage?.removeItem?.(AUTO_KEY);
      } catch (_) {}
    }
    auto = null;
  }

  // ---------------------------------------------------------------------------
  // 0. Dead-Context / Generation Guard & Timer Management
  // ---------------------------------------------------------------------------
  function isSuperseded() {
    try {
      const gen = root.document?.documentElement?.dataset?.pcgRerollGen;
      return Boolean(gen && gen !== MY_GEN);
    } catch (_) {
      return false;
    }
  }

  function isRuntimeDead() {
    try {
      const ch = root.chrome !== undefined ? root.chrome : typeof chrome !== "undefined" ? chrome : undefined;
      if (ch !== undefined) {
        return !(ch && ch.runtime && ch.runtime.id);
      }
    } catch (_) {
      return true;
    }
    return false;
  }

  function isContextDead() {
    return disposed || isSuperseded() || isRuntimeDead();
  }

  function checkAliveOrTeardown() {
    if (disposed) return false;
    if (isSuperseded() || isRuntimeDead()) {
      teardown(false);
      return false;
    }
    return true;
  }

  function dedupBarHosts(keepHost) {
    try {
      const nodes = root.document?.querySelectorAll?.(`#${BAR_HOST_ID}`);
      if (!nodes) return;
      for (const el of nodes) {
        if (el && el !== keepHost) {
          try {
            el.remove();
          } catch (_) {}
        }
      }
    } catch (_) {}
  }

  function clearAllTimers() {
    for (const entry of Array.from(activeSleepTimers)) {
      activeSleepTimers.delete(entry);
      try {
        root.clearTimeout(entry.id);
      } catch (_) {}
      try {
        entry.resolve();
      } catch (_) {}
    }
    if (simTimeoutTimer) {
      try {
        root.clearTimeout(simTimeoutTimer);
      } catch (_) {}
      simTimeoutTimer = 0;
    }
  }

  function readDismissedId() {
    try {
      const v = root.localStorage?.getItem?.(DISMISSED_ID_KEY);
      return v ? String(v).trim() : "";
    } catch (_) {
      return "";
    }
  }

  function writeDismissedId(id) {
    const val = id != null ? String(id).trim() : "";
    if (!val) return;
    try {
      root.localStorage?.setItem?.(DISMISSED_ID_KEY, val);
    } catch (_) {}
  }

  function clearDismissedId() {
    dismissedRunId = "";
    try {
      root.localStorage?.removeItem?.(DISMISSED_ID_KEY);
    } catch (_) {}
  }

  function getAutoRunKey(obj) {
    if (!obj || typeof obj !== "object") return "";
    if (obj.id != null && String(obj.id).trim()) return String(obj.id).trim();
    if (obj.result && obj.result.at != null && String(obj.result.at).trim()) {
      return `at:${String(obj.result.at).trim()}`;
    }
    if (obj.result || obj.stopped || obj.last || obj.best) {
      return `fp:${Number(obj.count) || 0}|${String(obj.stopped || "")}|${Number(obj.result?.elapsed) || 0}|${String(obj.result?.foeName || "")}|${Number(obj.last?.at) || Number(obj.best?.at) || 0}`;
    }
    return "";
  }

  function isDismissedAuto(obj) {
    if (!obj) return true;
    if (obj.dismissed) return true;
    const runKey = getAutoRunKey(obj);
    const storedDismissed = readDismissedId();
    if (runKey && ((dismissedRunId && runKey === dismissedRunId) || (storedDismissed && runKey === storedDismissed))) {
      return true;
    }
    if (!obj.on && barDismissed && !runKey) return true;
    return false;
  }

  function isAutoStaleInStorage(targetAuto) {
    if (!targetAuto) return true;
    const latest = readAuto();
    if (!latest || isDismissedAuto(latest)) return true;
    if (targetAuto.id && latest.id && String(latest.id) !== String(targetAuto.id)) return true;
    return false;
  }

  // ---------------------------------------------------------------------------
  // 1. Formatting & State Persistence
  // ---------------------------------------------------------------------------
  function sleep(ms) {
    if (disposed) return Promise.resolve();
    return new Promise((resolve) => {
      const entry = { id: 0, resolve };
      entry.id = root.setTimeout(() => {
        activeSleepTimers.delete(entry);
        resolve();
      }, ms);
      activeSleepTimers.add(entry);
    });
  }
  const pad2 = (n) => (n < 10 ? "0" : "") + n;

  function readCollapsedPref() {
    try {
      const v = root.localStorage?.getItem?.(COLLAPSE_KEY);
      if (v === "0") return false;
      return true;
    } catch (_) {
      return true;
    }
  }

  function saveCollapsedPref(collapsed) {
    try {
      root.localStorage?.setItem?.(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch (_) {}
  }

  function readSavedPos() {
    try {
      const raw = root.localStorage?.getItem?.(POS_KEY);
      if (!raw) return null;
      const pos = JSON.parse(raw);
      if (Number.isFinite(Number(pos?.left)) && Number.isFinite(Number(pos?.top))) {
        return { left: Number(pos.left), top: Number(pos.top) };
      }
    } catch (_) {}
    return null;
  }

  function savePos(left, top) {
    try {
      root.localStorage?.setItem?.(POS_KEY, JSON.stringify({ left: Math.round(left), top: Math.round(top) }));
    } catch (_) {}
  }

  function fmtClock(ts) {
    const d = new Date(ts);
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
  }

  function fmtDur(ms) {
    if (ms < 0) ms = 0;
    const sec = Math.max(0, Math.round(ms / 1000));
    if (sec < 60) return sec + " 秒";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m < 60) return s ? `${m} 分 ${s} 秒` : `${m} 分`;
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return s ? `${h} 小时 ${remM} 分 ${s} 秒` : `${h} 小时 ${remM} 分`;
  }

  function fmtSimMin(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n <= 0) return "0";
    return (n / 60000).toFixed(1).replace(/\.0$/, "");
  }

  function clampTargetMinValue(val) {
    const n = val === "" || val == null ? NaN : Number(val);
    if (!Number.isFinite(n)) return NaN;
    return Math.max(1, Math.min(MAX_TARGET_MIN, n));
  }

  function clampTargetMsValue(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.max(60000, Math.min(MAX_MS, Math.round(n)));
  }

  function getActiveTargetMs() {
    const run = activeRun && activeRun.on ? activeRun : auto && auto.on && auto.tab === tabId ? auto : null;
    if (!run) return 0;
    return clampTargetMsValue(run.targetMs);
  }

  function getTabId() {
    try {
      let id = root.sessionStorage?.getItem?.(TAB_KEY);
      if (!id) {
        id = root.crypto?.randomUUID ? root.crypto.randomUUID() : "tab-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
        root.sessionStorage?.setItem?.(TAB_KEY, id);
      }
      return id;
    } catch (err) {
      return null;
    }
  }

  function readAuto() {
    try {
      const raw = root.localStorage?.getItem?.(AUTO_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function saveAuto() {
    if (!checkAliveOrTeardown()) return false;
    try {
      if (!tabId) throw new Error("no_tab_id");
      if (auto == null) {
        root.localStorage?.removeItem?.(AUTO_KEY);
      } else {
        root.localStorage?.setItem?.(AUTO_KEY, JSON.stringify(auto));
      }
      return true;
    } catch (err) {
      if (auto) {
        auto.on = false;
        auto.stopped = "无法保存自动刷种子的进度。";
      }
      return false;
    } finally {
      renderBar();
    }
  }

  function ownsRun(run) {
    if (!checkAliveOrTeardown()) return false;
    if (!run || !run.on || auto !== run) return false;
    const latest = readAuto();
    if (latest?.on && latest.tab === tabId && latest.id === run.id && !isDismissedAuto(latest)) return true;
    run.on = false;
    auto = isDismissedAuto(latest) ? null : latest;
    renderBar();
    return false;
  }

  // ---------------------------------------------------------------------------
  // 2. Quick Zone & Save Inspection
  // ---------------------------------------------------------------------------
  function monName(id) {
    const n = Number(id);
    const key = Number.isFinite(n) ? n : id;
    const fallback = "#" + id;
    try {
      const fromDex = root.PCC?.dex?.name?.(key);
      if (fromDex && typeof fromDex === "string" && fromDex !== fallback && fromDex !== "#" + key) {
        return fromDex;
      }
    } catch (_) {}
    const sp = root.PCC?.data?.species?.[key] ?? root.PCC?.data?.species?.[id];
    const spName = Array.isArray(sp) ? sp[0] : sp?.name;
    if (spName && typeof spName === "string") return spName;
    try {
      const fromOverlay = root.MegaDexOverlay?.speciesName?.(key);
      if (fromOverlay && typeof fromOverlay === "string" && fromOverlay !== fallback && fromOverlay !== "#" + key) {
        return fromOverlay;
      }
    } catch (_) {}
    const dex = root.PCG_MODEL_DATA?.DEX?.[key] ?? root.PCG_MODEL_DATA?.DEX?.[id];
    if (dex && dex.name) return dex.name;
    return fallback;
  }

  function quickZone(raw) {
    const s = QOL.parseSaveJson(raw);
    if (!s) return { ok: false, reason: raw ? "bad" : "nosave" };
    const z = s.adv && s.adv.zone;
    const lastTick = typeof s.lastTick === "number" && s.lastTick > 0 ? s.lastTick : null;
    const raid = s.adv && s.adv.event;
    if (raid && raid.raid && !raid.fete && raid.date !== "fete15") {
      return {
        ok: true,
        isRaid: true,
        zoneId: `raid:${raid.reg}:${raid.date}`,
        foeId: raid.id,
        foeName: monName(raid.id),
        zoneName: "每日团队战 · " + raid.reg,
        level: raid.level || 100,
        region: raid.reg,
        date: raid.date,
        lastTick
      };
    }
    if (!z) return { ok: false, reason: "notinzone", lastTick };
    const foeId = z.foe != null ? z.foe : z.id;
    const isMega = Boolean(z.mcap || (z.chroma && z.mega) || root.MegaDexOverlay?.MEGA_STONES?.some?.((x) => x.category === "legend_raid" && x.baseId === foeId));
    return {
      ok: true,
      isRaid: false,
      zoneId: z.id,
      foeId,
      foeName: monName(foeId),
      level: z.level || 100,
      riddle: Boolean(z.riddle),
      elite: Boolean(z.elite),
      eliteTier: typeof z.elite === "number" ? z.elite : z.elite ? 1 : 0,
      chroma: z.chroma || 0,
      isMega,
      mcap: Boolean(z.mcap),
      lastTick
    };
  }

  function canRunZone(q) {
    if (!q || !q.ok || q.riddle) return false;
    if (q.isMega) return Boolean(q.mcap || q.chroma >= 1);
    if (q.elite && !(q.chroma >= 1)) return false;
    return true;
  }

  // ---------------------------------------------------------------------------
  // 3. Live-Engine Simulation Bridge (NO 1.89MB static bundle)
  // ---------------------------------------------------------------------------
  function stopSim(silent) {
    sim.runId++;
    sim.running = false;
    sim.progress = null;
    if (simTimeoutTimer) {
      try {
        root.clearTimeout(simTimeoutTimer);
      } catch (_) {}
      simTimeoutTimer = 0;
    }
    simEarlyAbortCb = null;
    if (typeof simCancelCb === "function") {
      const cb = simCancelCb;
      simCancelCb = null;
      try {
        cb();
      } catch (_) {}
    }
    if (!silent) renderBar();
  }

  function normalizeOfflinePredictResult(res, fallbackFoeName) {
    if (!res || typeof res !== "object") {
      return { kind: "error", elapsed: 0, foeName: fallbackFoeName || "", message: "引擎返回空结果" };
    }
    const minsRaw = res.minutes ?? res.etaMin ?? res.hitMin;
    const minsNum = minsRaw != null && minsRaw !== "" ? Number(minsRaw) : NaN;
    let elapsed = 0;
    if (Number.isFinite(Number(res.elapsed)) && Number(res.elapsed) > 0) {
      elapsed = Number(res.elapsed);
    } else if (Number.isFinite(Number(res.elapsedMs)) && Number(res.elapsedMs) > 0) {
      elapsed = Number(res.elapsedMs);
    } else if (Number.isFinite(minsNum) && minsNum >= 0) {
      elapsed = Math.round(minsNum * 60000);
    }

    let kind = typeof res.kind === "string" && res.kind.trim() ? res.kind.trim() : "";
    if (!kind) {
      if (res.ok === false) {
        kind = typeof res.reason === "string" && res.reason ? res.reason : "error";
      } else if (res.hit === true || res.caught === true || (Number.isFinite(minsNum) && minsNum >= 0)) {
        kind = "caught";
      } else if (res.hit === false || res.caught === false) {
        kind = "timeout";
      } else {
        kind = "error";
      }
    }

    return Object.assign({}, res, {
      kind,
      elapsed,
      minutes: Number.isFinite(minsNum) ? minsNum : elapsed > 0 ? Math.round((elapsed / 60000) * 100) / 100 : null,
      foeName: String(res.foeName || res.targetName || fallbackFoeName || ""),
      message: String(res.message || res.error || res.summary || "")
    });
  }

  async function runOfflineSim(raw, targetMs, mode, onProgress) {
    const myId = ++sim.runId;
    sim.running = true;
    sim.result = null;
    const isTargetFn = typeof targetMs === "function";
    const boundToActiveRun = isTargetFn || Boolean(activeRun && activeRun.on);
    const rawStaticTarget = isTargetFn ? 0 : Number(targetMs);
    const staticTarget = Number.isFinite(rawStaticTarget) && rawStaticTarget > 0 ? Math.min(Math.round(rawStaticTarget), MAX_MS) : 0;
    const resolveTargetMs = () => {
      if (isTargetFn) {
        const live = Number(targetMs());
        return Number.isFinite(live) && live > 0 ? Math.min(Math.round(live), MAX_MS) : 0;
      }
      if (boundToActiveRun) {
        const live = getActiveTargetMs();
        if (live > 0) return live;
      }
      return staticTarget;
    };
    const initialTarget = resolveTargetMs();
    const progressMax = initialTarget > 0 ? initialTarget : MAX_MS;
    const parsedSave = QOL.parseSaveJson(raw);
    const zoneInfo = quickZone(raw);
    const fallbackFoeName = zoneInfo && zoneInfo.foeName ? zoneInfo.foeName : "";
    const emitProgress = (prog) => {
      if (typeof onProgress !== "function") return;
      try {
        onProgress(Object.assign({}, prog));
      } catch (err) {
        // Isolate subscriber error
      }
    };
    sim.progress = { elapsed: 0, max: progressMax, tries: 0, battles: 0 };
    emitProgress(sim.progress);
    renderBar();

    try {
      const P = root.PCC;
      // Path A: Preferred — live page's existing PCC.engine / sandbox/engine.html
      if (P && P.engine && typeof P.engine.call === "function") {
        if (typeof P.engine.ensure === "function") {
          await P.engine.ensure();
        }
        if (myId !== sim.runId) return null;

        const nowMs = typeof P.now === "function" ? P.now() : Date.now();
        const launchTarget = resolveTargetMs();
        const launchHasTarget = launchTarget > 0;
        const launchTargetMin = launchHasTarget ? Math.max(1, Math.round(launchTarget / 60000)) : 0;
        if (sim.progress) {
          sim.progress.max = launchHasTarget ? launchTarget : MAX_MS;
        }
        const callPayload = {
          tag: `offline-reroll:${MY_GEN}:${myId}`,
          save: parsedSave,
          raw,
          mode: mode || "auto",
          targetMin: launchTargetMin,
          targetMs: launchTarget,
          maxMs: MAX_MS,
          now: nowMs
        };
        // The shared engine can be planning a team or an underground trip at the same time.
        const cancelPrediction = () => {
          try {
            Promise.resolve(P.engine.call("cancel", { tag: callPayload.tag })).catch(() => {});
          } catch (_) {}
        };

        try {
          if (simTimeoutTimer) {
            try {
              root.clearTimeout(simTimeoutTimer);
            } catch (_) {}
            simTimeoutTimer = 0;
          }

          let earlyAborted = false;
          let resolveEarlyRace = null;
          const triggerEarlyOverTarget = (cutoffMs, elapsedMs) => {
            if (earlyAborted || myId !== sim.runId) return false;
            const effCutoff = Number(cutoffMs);
            if (!Number.isFinite(effCutoff) || effCutoff <= 0) return false;
            earlyAborted = true;
            simEarlyAbortCb = null;
            if (simTimeoutTimer) {
              try {
                root.clearTimeout(simTimeoutTimer);
              } catch (_) {}
              simTimeoutTimer = 0;
            }
            const effElapsed = Number.isFinite(Number(elapsedMs)) && Number(elapsedMs) >= 0 ? Number(elapsedMs) : effCutoff;
            cancelPrediction();
            if (typeof resolveEarlyRace === "function") {
              const fn = resolveEarlyRace;
              resolveEarlyRace = null;
              fn({
                ok: true,
                kind: "overTarget",
                earlyCutoff: true,
                cutoffMs: effCutoff,
                elapsed: effElapsed,
                foeName: fallbackFoeName,
                summary: `超过目标 ${fmtDur(effCutoff)} 仍未捕获`
              });
            }
            return true;
          };

          const earlyAbortPromise = new Promise((resolve) => {
            resolveEarlyRace = resolve;
            simEarlyAbortCb = triggerEarlyOverTarget;
          });

          const res = await Promise.race([
            P.engine.call("offlinePredict", callPayload, (p) => {
              if (myId !== sim.runId || !sim.running || earlyAborted || !p) return;
              const curTargetMs = resolveTargetMs();
              const maxVal = curTargetMs > 0 ? curTargetMs : (Number(p.max ?? p.maxMs) || progressMax);
              let elapsedVal = Number(p.elapsed ?? p.elapsedMs);
              if (!Number.isFinite(elapsedVal)) {
                const pMin = Number(p.minutes ?? p.etaMin);
                if (Number.isFinite(pMin) && pMin >= 0) {
                  elapsedVal = Math.round(pMin * 60000);
                } else if (Number.isFinite(Number(p.pct))) {
                  elapsedVal = Math.round((Math.max(0, Math.min(100, Number(p.pct))) / 100) * maxVal);
                } else {
                  elapsedVal = 0;
                }
              }
              sim.progress = {
                elapsed: elapsedVal,
                max: maxVal,
                tries: Number(p.tries) || 0,
                battles: Number(p.battles) || 0,
                message: typeof p.message === "string" ? p.message : ""
              };
              emitProgress(sim.progress);
              renderBar();
              if (curTargetMs > 0 && (p.overTarget === true || elapsedVal > curTargetMs)) {
                triggerEarlyOverTarget(curTargetMs, elapsedVal);
              }
            }),
            earlyAbortPromise,
            new Promise((resolve) => {
              simCancelCb = () => {
                cancelPrediction();
                resolve(null);
              };
            }),
            new Promise((_, reject) => {
              simTimeoutTimer = root.setTimeout(() => {
                if (myId !== sim.runId) return;
                simTimeoutTimer = 0;
                earlyAborted = true;
                cancelPrediction();
                reject(new Error("离线模拟计算超时（90秒），请检查游戏引擎沙盒状态"));
              }, 90000);
            })
          ]).finally(() => {
            if (myId !== sim.runId) return;
            if (simTimeoutTimer) {
              try {
                root.clearTimeout(simTimeoutTimer);
              } catch (_) {}
              simTimeoutTimer = 0;
            }
            simCancelCb = null;
            simEarlyAbortCb = null;
            resolveEarlyRace = null;
          });
          if (myId !== sim.runId) return null;
          sim.running = false;
          sim.progress = null;
          sim.result = normalizeOfflinePredictResult(res, fallbackFoeName);
          renderBar();
          return sim.result;
        } catch (err) {
          if (myId !== sim.runId) return null;
          const msg = String((err && err.message) || err);
          if (/未知指令\s*offlinePredict/i.test(msg)) {
            sim.running = false;
            sim.progress = null;
            sim.result = {
              kind: "unsupported",
              message: "当前实战引擎沙盒未注册 offlinePredict 指令（请在攻略站使用离线模拟或升级沙盒）"
            };
            renderBar();
            return sim.result;
          }
          throw err;
        }
      }

      sim.running = false;
      sim.progress = null;
      sim.result = { kind: "error", message: "实战引擎 PCC.engine 未就绪" };
      renderBar();
      return sim.result;
    } catch (err) {
      if (myId !== sim.runId) return null;
      sim.running = false;
      sim.progress = null;
      sim.result = { kind: "error", message: String((err && err.message) || err) };
      renderBar();
      return sim.result;
    }
  }

  // ---------------------------------------------------------------------------
  // 4. 500-Round Auto-Seed-Reroll State Machine
  // ---------------------------------------------------------------------------
  function isPreemptedByHigherPriority() {
    return (
      QOL.isPilotBusy() ||
      Boolean(QOL.isUndergroundPriorityActive?.()) ||
      Boolean(QOL.mutex?.isHeldByOther?.(MUTEX_OWNER))
    );
  }

  async function waitVisibleAndIdle(run) {
    if (!ownsRun(run)) return false;
    while (ownsRun(run)) {
      if (root.document?.hidden) {
        QOL.mutex?.release?.(MUTEX_OWNER);
        run.phase = "等待标签页回到前台…";
        if (!saveAuto()) return false;
        while (root.document?.hidden && ownsRun(run)) await sleep(500);
        if (!ownsRun(run)) return false;
      }
      if (isPreemptedByHigherPriority()) {
        QOL.mutex?.release?.(MUTEX_OWNER);
        run.phase = QOL.isUndergroundPriorityActive?.()
          ? "地下洞窟优先执行中，暂停等待…"
          : "等待挂机操作完成…";
        if (!saveAuto()) return false;
        while (isPreemptedByHigherPriority() && ownsRun(run)) await sleep(600);
        if (!ownsRun(run)) return false;
      }
      if (QOL.mutex?.owner?.() !== MUTEX_OWNER) {
        if (!QOL.mutex?.acquire?.(MUTEX_OWNER, 180000)) {
          run.phase = QOL.isUndergroundPriorityActive?.()
            ? "地下洞窟优先执行中，暂停等待…"
            : "等待自动化锁释放…";
          if (!saveAuto()) return false;
          await sleep(600);
          continue;
        }
      }
      if (!root.document?.hidden && !isPreemptedByHigherPriority()) {
        return ownsRun(run);
      }
    }
    return false;
  }

  function evaluateAuto(run, result) {
    if (!result) return false;
    const { kind, elapsed, foeName } = result;
    if (kind === "cancelled") {
      stopAuto(result.message || "计算已取消");
      return false;
    }
    const item = {
      kind,
      elapsed: Number(elapsed) || 0,
      foeName: foeName || "",
      at: Date.now(),
      earlyCutoff: Boolean(result.earlyCutoff || kind === "overTarget"),
      cutoffMs: Number(result.cutoffMs) || run.targetMs
    };
    run.count = (run.count || 0) + 1;
    run.last = item;
    run.history = [...(run.history || []), item].slice(-12);

    if (kind === "caught" && (!run.best || item.elapsed < run.best.elapsed)) {
      run.best = item;
    }
    if (kind === "caught" && item.elapsed <= run.targetMs) {
      run.result = item;
      stopAuto("预计耗时达标");
      try {
        const curTitle = String(root.document?.title || "");
        if (curTitle && !curTitle.startsWith("✅ 预计耗时达标 · ")) {
          prevDocTitle = curTitle;
        }
        if (root.document) {
          root.document.title = "✅ 预计耗时达标 · " + fmtDur(item.elapsed);
        }
      } catch (err) {
        // Ignore
      }
      return false;
    }

    if (kind === "unsupported") {
      stopAuto(result.message || "引擎不支持离线预测");
      return false;
    }

    run.errorCount = kind === "error" ? (run.errorCount || 0) + 1 : 0;
    const fatalMsg = {
      notinzone: "请先进入传说区域、超级团本或每日团本",
      riddle: "当前处于解谜阶段，离线无法解谜",
      elite: "当前处于精英阶段，离线无法挂机",
      megaElite: "当前处于精英阶段，离线无法挂机"
    }[kind];

    if (fatalMsg) stopAuto(fatalMsg);
    else if (run.errorCount >= 3) stopAuto("连续 3 次计算失败：" + (result.message || ""));
    else if (run.count >= MAX_ROUNDS) stopAuto(`已试 ${MAX_ROUNDS} 轮，预计耗时未达标。`);
    if (run.on && kind === "overTarget") {
      if (isAutoStaleInStorage(run)) {
        run.on = false;
        auto = null;
        removeBar(false);
        return false;
      }
      run.phase = `超过阈值（>${fmtDur(run.targetMs)}）提前中止，准备重随战斗…`;
      saveAuto();
    }
    return Boolean(run.on);
  }

  const BOSS_CATCH_DETERMINISTIC_HINT =
    "首领投球按账号固定序列 S.bossN（bosscatch）判定。刷新 lastTick 仅重随战斗随机种子，不改变第几球抓获。";

  function parseVersionTuple(v) {
    const m = String(v || "").match(/(\d+)\.(\d+)\.(\d+)/);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
  }

  function isVersionAtLeast(v, maj, min, pat) {
    const t = parseVersionTuple(v);
    if (!t) return false;
    if (t[0] !== maj) return t[0] > maj;
    if (t[1] !== min) return t[1] > min;
    return t[2] >= pat;
  }

  // Keep only the last raw string and the two facts needed by progress renders.
  let lastBossRaw;
  let lastBossFacts;
  function isDeterministicBossCatch(rawOrSave, res) {
    if (res && (res.deterministic === true || res.kind === "deterministic" || res.bossN != null)) {
      return true;
    }
    const raw = typeof rawOrSave === "string";
    let facts;
    if (raw && rawOrSave === lastBossRaw) {
      facts = lastBossFacts;
    } else {
      facts = bossCatchFacts(raw ? QOL.parseSaveJson(rawOrSave) : rawOrSave);
      if (raw) {
        lastBossRaw = rawOrSave;
        lastBossFacts = facts;
      }
    }
    return facts.boss && (facts.hasCounter || isVersionAtLeast(root.PCC?.data?.build?.version, 0, 6, 40));
  }

  function bossCatchFacts(s) {
    if (!s || typeof s !== "object") return { boss: false };
    const z = s.adv && s.adv.zone;
    const raid = s.adv && s.adv.event;
    const isBossBattle = Boolean(
      (raid && raid.raid && !raid.fete && raid.date !== "fete15") ||
      z ||
      s.adv?.battle?.kind === "static"
    );
    return {
      boss: isBossBattle,
      hasCounter: Object.prototype.hasOwnProperty.call(s, "bossN") && Number.isFinite(Number(s.bossN))
    };
  }

  async function continueAndReload(run) {
    if (!(await waitVisibleAndIdle(run))) return;
    if (isAutoStaleInStorage(run)) {
      run.on = false;
      auto = null;
      removeBar(false);
      return;
    }
    run.phase =
      run.last?.kind === "overTarget"
        ? `超过阈值（>${fmtDur(run.targetMs)}）提前中止，准备重随战斗…`
        : "继续游戏，准备刷新战斗种子…";
    if (!saveAuto()) return;
    await sleep(200);
    if (!(await waitVisibleAndIdle(run))) return;

    const doc = root.document;
    const button =
      doc.querySelector(".ti-go:not([disabled])") ||
      doc.querySelector(".oc-modal .modal-actions .btn.gold:not([disabled])") ||
      doc.querySelector(".oc-modal .modal-actions .btn:not([disabled])");
    button?.click?.();

    const onTitle = () => doc.body?.classList?.contains("titled") || Boolean(doc.querySelector(".title-fx"));
    for (let i = 0; i < 30 && onTitle(); i++) {
      if (!ownsRun(run)) return;
      if (isPreemptedByHigherPriority() && !(await waitVisibleAndIdle(run))) return;
      await sleep(100);
    }
    if (onTitle()) {
      stopAuto("游戏仍停在标题画面，自动刷新已停止。");
      return;
    }
    await sleep(button ? 800 : 500);
    while (ownsRun(run)) {
      if (!(await waitVisibleAndIdle(run))) return;
      if (isAutoStaleInStorage(run)) {
        run.on = false;
        auto = null;
        removeBar(false);
        return;
      }
      run.phase = "刷新战斗种子…";
      if (!saveAuto()) return;
      if (!QOL.isUndergroundPriorityActive?.() && !isPreemptedByHigherPriority()) {
        root.location.reload();
        return;
      }
      QOL.mutex?.release?.(MUTEX_OWNER);
    }
  }

  async function runAuto(run, afterReload) {
    if (activeRun || !ownsRun(run)) return;
    if (!QOL.mutex.acquire(MUTEX_OWNER, 180000)) {
      if (!afterReload && !QOL.isUndergroundPriorityActive?.()) {
        stopAuto("其他自动化任务正在占用，请稍后重试");
        return;
      }
    }
    activeRun = run;
    barDismissed = false;
    try {
      if (!(await waitVisibleAndIdle(run))) return;
      run.phase = "等待存档就绪…";
      if (!saveAuto()) return;

      if (afterReload) {
        for (let i = 0; i < 40 && !root.document?.querySelector?.(".ti-go"); i++) {
          if (!ownsRun(run)) return;
          if (isPreemptedByHigherPriority() && !(await waitVisibleAndIdle(run))) return;
          await sleep(500);
        }
        await sleep(500);
      }

      for (let i = 0, outside = 0; i < 80; i++) {
        if (!ownsRun(run)) return;
        if (isPreemptedByHigherPriority() && !(await waitVisibleAndIdle(run))) return;
        const zone = quickZone(QOL.readRawSave());
        if (zone.ok || (zone.reason === "notinzone" && ++outside >= 4)) break;
        await sleep(500);
      }

      if (!(await waitVisibleAndIdle(run))) return;
      const raw = QOL.readRawSave();
      if (!raw) {
        stopAuto("没读到存档");
        return;
      }
      const q = quickZone(raw);
      if (!canRunZone(q)) {
        stopAuto("请先进入可离线捕获的传说区或每日团队战");
        return;
      }

      run.deterministicBossCatch = isDeterministicBossCatch(raw);
      run.targetMs = clampTargetMsValue(run.targetMs) || 30 * 60000;
      run.phase = `观星计算中（${q.foeName}）…`;
      if (!saveAuto()) return;
      if (!(await waitVisibleAndIdle(run))) return;
      QOL.mutex?.release?.(MUTEX_OWNER);

      const res = await runOfflineSim(raw, getActiveTargetMs, run.mode);
      if (!ownsRun(run)) return;
      if (!(await waitVisibleAndIdle(run))) return;
      if (ownsRun(run) && evaluateAuto(run, res)) {
        await continueAndReload(run);
      }
    } catch (err) {
      if (sim.running) stopSim(true);
      if (ownsRun(run)) stopAuto("自动刷种子失败：" + String((err && err.message) || err));
    } finally {
      if (activeRun === run) {
        activeRun = null;
        QOL.mutex?.release?.(MUTEX_OWNER);
      }
      renderBar();
    }
  }

  function startAutoLoop(targetMin, mode) {
    if (!checkAliveOrTeardown()) {
      return { ok: false, error: "context_invalidated" };
    }
    if (QOL.getPref("offlineReroll") === false) {
      return { ok: false, error: "offline_reroll_disabled" };
    }
    if (activeRun || sim.running) {
      return { ok: false, error: "already_running" };
    }
    if (QOL.isPilotBusy() || QOL.isUndergroundPriorityActive?.()) {
      return { ok: false, error: "pilot_busy" };
    }
    const rawSave = QOL.readRawSave();
    const q = quickZone(rawSave);
    if (!canRunZone(q)) {
      return { ok: false, error: "invalid_zone", message: "请先进入传说区域、超级团本或每日团本" };
    }
    const latest = readAuto();
    if (latest?.on && !isDismissedAuto(latest)) {
      auto = latest;
      barDismissed = false;
      dismissedRunId = "";
      renderBar();
      return { ok: false, error: "running_in_other_tab" };
    }
    const minVal = Number(targetMin);
    const targetMs =
      Number.isFinite(minVal) && minVal > 0
        ? Math.max(60000, Math.min(MAX_MS, Math.round(minVal * 60000)))
        : 30 * 60000;
    const deterministicBossCatch = isDeterministicBossCatch(rawSave);
    const id = root.crypto?.randomUUID ? root.crypto.randomUUID() : "run-" + Date.now();
    auto = {
      id,
      tab: tabId,
      on: true,
      mode: mode || (q.isRaid ? "raid" : q.isMega ? "mega" : "legend"),
      targetMs,
      deterministicBossCatch,
      count: 0,
      errorCount: 0,
      phase: "初始化…",
      history: []
    };
    barDismissed = false;
    clearDismissedId();
    barCollapsed = readCollapsedPref();
    if (saveAuto()) {
      runAuto(auto, false);
      return {
        ok: true,
        deterministicBossCatch,
        ...(deterministicBossCatch ? { hint: BOSS_CATCH_DETERMINISTIC_HINT } : {}),
        state: getState()
      };
    }
    return { ok: false, error: "storage_failed" };
  }

  function takeOverAuto() {
    if (!checkAliveOrTeardown()) return { ok: false, error: "context_invalidated" };
    if (activeRun || sim.running) return { ok: false, error: "busy" };
    const latest = readAuto();
    if (!latest?.on || latest.tab === tabId || isDismissedAuto(latest)) return { ok: false, error: "nothing_to_takeover" };
    auto = Object.assign({}, latest, { tab: tabId });
    barDismissed = false;
    clearDismissedId();
    barCollapsed = readCollapsedPref();
    if (saveAuto()) {
      runAuto(auto, true);
      return { ok: true, state: getState() };
    }
    return { ok: false, error: "storage_failed" };
  }

  function updateTargetMin(targetMin) {
    if (!checkAliveOrTeardown()) {
      return { ok: false, error: "context_invalidated" };
    }
    const clamped = clampTargetMinValue(targetMin);
    if (!Number.isFinite(clamped)) {
      return { ok: false, error: "invalid_target", state: getState() };
    }
    const newTargetMs = Math.max(60000, Math.min(MAX_MS, Math.round(clamped * 60000)));
    if (auto && auto.on && auto.tab === tabId) {
      if (isAutoStaleInStorage(auto)) {
        if (activeRun) activeRun.on = false;
        auto.on = false;
        clearAllTimers();
        if (sim.running) stopSim(true);
        auto = null;
        removeBar(false);
        return { ok: true, state: getState() };
      }
      auto.targetMs = newTargetMs;
      if (activeRun && activeRun !== auto && activeRun.id === auto.id) {
        activeRun.targetMs = newTargetMs;
      }
      saveAuto();
      if (sim.running && sim.progress) {
        sim.progress.max = newTargetMs;
        renderBar();
        if (sim.progress.elapsed > newTargetMs && typeof simEarlyAbortCb === "function") {
          simEarlyAbortCb(newTargetMs, sim.progress.elapsed);
        }
      }
    }
    return { ok: true, state: getState() };
  }

  function stopAuto(reason) {
    if (!checkAliveOrTeardown()) return { ok: false, error: "context_invalidated" };
    clearAllTimers();
    if (sim.running) stopSim(true);
    if (!auto) return { ok: true, state: getState() };
    if (isAutoStaleInStorage(auto)) {
      if (activeRun) activeRun.on = false;
      auto.on = false;
      auto = null;
      removeBar(false);
      return { ok: true, state: getState() };
    }
    if (auto.on && auto.tab === tabId) {
      auto.on = false;
      auto.stopped = reason || "手动停止";
      saveAuto();
      return { ok: true, state: getState() };
    }
    if (auto.on) {
      auto.on = false;
      auto.stopped = reason || "手动停止";
      saveAuto();
    }
    return { ok: true, state: getState() };
  }

  function dismissBar() {
    const latestBeforeRemove = readAuto();
    const prevId =
      (auto && auto.id) ||
      (activeRun && activeRun.id) ||
      (latestBeforeRemove && latestBeforeRemove.id) ||
      "";
    const dismissToken =
      (prevId ? String(prevId).trim() : "") ||
      getAutoRunKey(auto) ||
      getAutoRunKey(activeRun) ||
      getAutoRunKey(latestBeforeRemove) ||
      `dismissed:${Date.now()}`;

    barDismissed = true;
    dismissedRunId = dismissToken;
    writeDismissedId(dismissToken);

    if (activeRun) {
      activeRun.on = false;
      activeRun = null;
    }
    clearAllTimers();
    if (sim.running) {
      stopSim(true);
    }
    try {
      QOL.mutex?.release?.(MUTEX_OWNER);
    } catch (_) {}
    auto = null;

    let removeFailed = false;
    try {
      root.localStorage?.removeItem?.(AUTO_KEY);
    } catch (_) {
      removeFailed = true;
    }
    try {
      if (removeFailed || root.localStorage?.getItem?.(AUTO_KEY) != null) {
        root.localStorage?.setItem?.(
          AUTO_KEY,
          JSON.stringify({ on: false, dismissed: true, id: prevId ? String(prevId) : undefined })
        );
      }
    } catch (_) {}

    barCollapsed = true;
    try {
      root.localStorage?.removeItem?.(COLLAPSE_KEY);
    } catch (_) {}
    try {
      if (prevDocTitle && root.document && String(root.document.title || "").startsWith("✅ 预计耗时达标 · ")) {
        root.document.title = prevDocTitle;
        prevDocTitle = "";
      }
    } catch (_) {}
    removeBar(false);
    try {
      root.PCG_EMBED_ADVENTURE?.refresh?.();
    } catch (_) {}
    return { ok: true, state: getState() };
  }

  function getState() {
    const latest = readAuto();
    const cur = latest && !isDismissedAuto(latest) ? latest : auto && !isDismissedAuto(auto) ? auto : null;
    const clampedTargetMs = cur && cur.targetMs ? clampTargetMsValue(cur.targetMs) : 0;
    const targetMs = clampedTargetMs > 0 ? clampedTargetMs : 30 * 60000;
    const deterministicBossCatch = Boolean(cur?.deterministicBossCatch) || isDeterministicBossCatch(QOL.readRawSave());
    return {
      running: Boolean(cur?.on && cur.tab === tabId),
      runningOtherTab: Boolean(cur?.on && cur.tab !== tabId),
      simRunning: Boolean(sim.running),
      deterministicBossCatch,
      deterministicNotice: deterministicBossCatch ? BOSS_CATCH_DETERMINISTIC_HINT : "",
      count: Number(cur?.count) || 0,
      maxRounds: MAX_ROUNDS,
      targetMs,
      targetMin: Math.round((targetMs / 60000) * 10) / 10,
      mode: cur?.mode || "auto",
      phase: cur?.phase || "",
      best: cur?.best || null,
      last: cur?.last || null,
      result: cur?.result || null,
      stopped: cur?.stopped || "",
      progress: sim.progress ? Object.assign({}, sim.progress) : null
    };
  }

  async function predictOnce(mode, onProgress) {
    let resolvedMode = typeof mode === "string" && mode.trim() ? mode.trim() : "auto";
    let progressCb = typeof onProgress === "function" ? onProgress : null;
    let targetMs = 0;

    if (mode && typeof mode === "object") {
      if (typeof mode.mode === "string" && mode.mode.trim()) resolvedMode = mode.mode.trim();
      if (typeof mode.onProgress === "function") progressCb = mode.onProgress;
      if (Number.isFinite(Number(mode.targetMs)) && Number(mode.targetMs) > 0) {
        targetMs = Math.min(MAX_MS, Math.round(Number(mode.targetMs)));
      }
    } else if (onProgress && typeof onProgress === "object") {
      if (typeof onProgress.onProgress === "function") progressCb = onProgress.onProgress;
      if (Number.isFinite(Number(onProgress.targetMs)) && Number(onProgress.targetMs) > 0) {
        targetMs = Math.min(MAX_MS, Math.round(Number(onProgress.targetMs)));
      }
    }

    if (activeRun || sim.running) {
      return { ok: false, kind: "busy", error: "already_running", message: "离线预测或自动刷种正在运行中" };
    }
    const raw = QOL.readRawSave();
    if (!raw) {
      return { ok: false, kind: "nosave", error: "nosave", message: "未读取到存档" };
    }
    const q = quickZone(raw);
    if (!canRunZone(q)) {
      const msg = q.riddle
        ? "当前处于解谜阶段，离线无法解谜"
        : q.elite && !(q.chroma >= 1)
          ? "当前处于精英阶段，离线无法挂机"
          : q.isMega && !q.mcap && !(q.chroma >= 1)
            ? "当前处于超级团本前置阶段，暂不可离线捕获"
            : "请先进入可离线捕获的传说区或每日团队战";
      return {
        ok: false,
        kind: q.riddle ? "riddle" : q.elite ? "elite" : "invalid_zone",
        error: "invalid_zone",
        message: msg
      };
    }
    if (!resolvedMode || resolvedMode === "auto") {
      resolvedMode = q.isRaid ? "raid" : q.isMega ? "mega" : "legend";
    }
    const res = await runOfflineSim(raw, targetMs, resolvedMode, progressCb);
    if (!res) {
      return { ok: false, kind: "cancelled", cancelled: true, message: "预测已取消" };
    }
    const deterministicBossCatch = isDeterministicBossCatch(raw, res);
    return Object.assign(
      {
        ok: res.kind !== "error" && res.kind !== "unsupported",
        zone: q,
        deterministicBossCatch,
        ...(deterministicBossCatch ? { deterministicNotice: BOSS_CATCH_DETERMINISTIC_HINT } : {})
      },
      res
    );
  }

  // ---------------------------------------------------------------------------
  // 5. Compact Collapsible & Draggable Status Bar (Shadow DOM, Dark/Light Sync)
  // ---------------------------------------------------------------------------
  function syncBarTheme() {
    if (!barHost) return;
    const rawTheme = String(root.document?.documentElement?.dataset?.theme || "").toLowerCase();
    const isLight = rawTheme === "light" || rawTheme === "jour";
    barHost.setAttribute("data-theme", isLight ? "light" : "dark");
    if (typeof barHost.toggleAttribute === "function") {
      barHost.toggleAttribute("data-light", isLight);
    } else if (isLight) {
      barHost.setAttribute("data-light", "");
    } else {
      barHost.removeAttribute?.("data-light");
    }
  }

  function getViewportSize() {
    const vw = Number(root.innerWidth) || Number(root.document?.documentElement?.clientWidth) || 1200;
    const vh = Number(root.innerHeight) || Number(root.document?.documentElement?.clientHeight) || 800;
    return { vw: Math.max(100, vw), vh: Math.max(100, vh) };
  }

  function getHostSize(hostEl) {
    const rect = hostEl && typeof hostEl.getBoundingClientRect === "function" ? hostEl.getBoundingClientRect() : null;
    const w = (rect && rect.width > 0 ? rect.width : Number(hostEl?.offsetWidth)) || (barCollapsed ? 280 : 460);
    const h = (rect && rect.height > 0 ? rect.height : Number(hostEl?.offsetHeight)) || (barCollapsed ? 44 : 92);
    return { w, h };
  }

  function clampPosition(left, top, hostEl) {
    const { vw, vh } = getViewportSize();
    const { w, h } = getHostSize(hostEl);
    const maxLeft = Math.max(VIEWPORT_MARGIN, vw - w - VIEWPORT_MARGIN);
    const maxTop = Math.max(VIEWPORT_MARGIN, vh - h - VIEWPORT_MARGIN);
    const cLeft = Math.round(Math.max(VIEWPORT_MARGIN, Math.min(maxLeft, Number(left) || 0)));
    const cTop = Math.round(Math.max(VIEWPORT_MARGIN, Math.min(maxTop, Number(top) || 0)));
    return { left: cLeft, top: cTop };
  }

  function applyHostPosition(hostEl, left, top) {
    if (!hostEl || !hostEl.style) return;
    hostEl.style.left = `${left}px`;
    hostEl.style.top = `${top}px`;
    hostEl.style.right = "auto";
    hostEl.style.bottom = "auto";
    hostEl.style.transform = "none";
    lastAppliedPos = { left, top };
  }

  function applySavedPositionIfAny(hostEl) {
    const saved = readSavedPos();
    if (!saved) {
      hasCustomPos = false;
      lastAppliedPos = null;
      return;
    }
    hasCustomPos = true;
    const clamped = clampPosition(saved.left, saved.top, hostEl);
    applyHostPosition(hostEl, clamped.left, clamped.top);
  }

  function isInteractiveTarget(ev) {
    if (findActionNode(ev)) return true;
    const t = ev && ev.target;
    if (t && typeof t.closest === "function" && t.closest("button, [data-act], a, input, select, textarea")) {
      return true;
    }
    if (t && typeof t.getAttribute === "function" && t.getAttribute("data-act")) {
      return true;
    }
    if (ev && typeof ev.composedPath === "function") {
      try {
        for (const node of ev.composedPath()) {
          if (node === barUi?.box || node === barHost) break;
          const tag = String(node?.tagName || "").toUpperCase();
          if (tag === "BUTTON" || tag === "A" || tag === "INPUT" || (node?.getAttribute && node.getAttribute("data-act"))) {
            return true;
          }
        }
      } catch (_) {}
    }
    return false;
  }

  function detachDragWindowListeners() {
    try {
      root.removeEventListener?.("pointermove", onPointerMove);
      root.removeEventListener?.("pointerup", onPointerUp);
      root.removeEventListener?.("pointercancel", onPointerCancel);
    } catch (_) {}
    dragState = null;
    lastPointerMoveEv = null;
  }

  function onPointerDown(ev) {
    if (typeof ev.button === "number" && ev.button !== 0) return;
    if (isInteractiveTarget(ev)) {
      const act = findActionNode(ev)?.getAttribute?.("data-act");
      if (isContextDead()) {
        if (act === "close") {
          ev.preventDefault?.();
          ev.stopPropagation?.();
          dismissBar();
          teardown(false);
          return;
        }
        teardown(false);
        return;
      }
      return;
    }
    if (!checkAliveOrTeardown()) return;
    if (!barHost || !barUi?.box) return;

    const rect = typeof barHost.getBoundingClientRect === "function" ? barHost.getBoundingClientRect() : null;
    let origLeft = rect && Number.isFinite(Number(rect.left)) ? Number(rect.left) : NaN;
    let origTop = rect && Number.isFinite(Number(rect.top)) ? Number(rect.top) : NaN;
    if (lastAppliedPos && hasCustomPos && (!rect || (origLeft === 0 && origTop === 0 && (lastAppliedPos.left !== 0 || lastAppliedPos.top !== 0)))) {
      origLeft = lastAppliedPos.left;
      origTop = lastAppliedPos.top;
    }
    if (!Number.isFinite(origLeft)) origLeft = VIEWPORT_MARGIN;
    if (!Number.isFinite(origTop)) origTop = VIEWPORT_MARGIN;

    dragState = {
      pointerId: ev.pointerId,
      startX: Number(ev.clientX) || 0,
      startY: Number(ev.clientY) || 0,
      origLeft,
      origTop,
      dragging: false
    };

    try {
      root.addEventListener?.("pointermove", onPointerMove);
      root.addEventListener?.("pointerup", onPointerUp);
      root.addEventListener?.("pointercancel", onPointerCancel);
    } catch (_) {}
  }

  function onPointerMove(ev) {
    if (!dragState || !barHost || !barUi?.box) return;
    if (ev && ev === lastPointerMoveEv) return;
    lastPointerMoveEv = ev || null;
    if (dragState.pointerId != null && ev.pointerId != null && ev.pointerId !== dragState.pointerId) return;

    const dx = (Number(ev.clientX) || 0) - dragState.startX;
    const dy = (Number(ev.clientY) || 0) - dragState.startY;
    const dist = Math.hypot(dx, dy);

    if (!dragState.dragging) {
      if (dist < DRAG_THRESHOLD_PX) return;
      dragState.dragging = true;
      barUi.box.classList?.add?.("is-dragging");
      if (dragState.pointerId != null) {
        try {
          barUi.box.setPointerCapture?.(dragState.pointerId);
        } catch (_) {}
      }
    }

    const clamped = clampPosition(dragState.origLeft + dx, dragState.origTop + dy, barHost);
    hasCustomPos = true;
    applyHostPosition(barHost, clamped.left, clamped.top);
    if (typeof ev.preventDefault === "function") ev.preventDefault();
  }

  function finishDrag(ev) {
    if (!dragState) return;
    if (dragState.pointerId != null && ev && ev.pointerId != null && ev.pointerId !== dragState.pointerId) return;
    const wasDragging = dragState.dragging;
    const pid = dragState.pointerId;
    detachDragWindowListeners();
    barUi?.box?.classList?.remove?.("is-dragging");
    if (wasDragging && pid != null) {
      try {
        barUi?.box?.releasePointerCapture?.(pid);
      } catch (_) {}
    }
    if (wasDragging && lastAppliedPos) {
      savePos(lastAppliedPos.left, lastAppliedPos.top);
    }
  }

  function onPointerUp(ev) {
    finishDrag(ev);
  }

  function onPointerCancel(ev) {
    finishDrag(ev);
  }

  function onWindowResize() {
    if (!checkAliveOrTeardown()) return;
    if (!barHost || !hasCustomPos) return;
    const base = lastAppliedPos || readSavedPos();
    if (!base) return;
    const clamped = clampPosition(base.left, base.top, barHost);
    applyHostPosition(barHost, clamped.left, clamped.top);
    savePos(clamped.left, clamped.top);
  }

  function toggleCollapsed() {
    if (!checkAliveOrTeardown()) return;
    barCollapsed = !barCollapsed;
    saveCollapsedPref(barCollapsed);
    renderBar();
    if (hasCustomPos && barHost && lastAppliedPos) {
      const clamped = clampPosition(lastAppliedPos.left, lastAppliedPos.top, barHost);
      applyHostPosition(barHost, clamped.left, clamped.top);
      savePos(clamped.left, clamped.top);
    }
  }

  function findActionNode(ev) {
    const t = ev && ev.target;
    if (t && typeof t.closest === "function") {
      const hit = t.closest("[data-act]");
      if (hit) return hit;
    }
    if (t && typeof t.getAttribute === "function" && t.getAttribute("data-act")) {
      return t;
    }
    if (ev && typeof ev.composedPath === "function") {
      try {
        for (const node of ev.composedPath()) {
          if (node === barUi?.box || node === barHost) break;
          if (node && typeof node.getAttribute === "function" && node.getAttribute("data-act")) {
            return node;
          }
        }
      } catch (_) {}
    }
    return null;
  }

  function onBarClick(ev) {
    const btn = findActionNode(ev);
    if (!btn) return;
    const act = btn.getAttribute("data-act");
    if (!act) return;
    if (typeof ev.preventDefault === "function") ev.preventDefault();
    if (typeof ev.stopPropagation === "function") ev.stopPropagation();

    if (isContextDead()) {
      if (act === "close") dismissBar();
      teardown(false);
      return;
    }
    if (act === "close") {
      dismissBar();
    } else if (act === "toggle") {
      toggleCollapsed();
    } else if (act === "stop") {
      stopAuto("手动停止");
    }
  }

  function removeBar(ownOnly) {
    detachDragWindowListeners();
    try {
      root.removeEventListener?.("resize", onWindowResize);
    } catch (_) {}
    const doc = root.document;
    const onlyMine = Boolean(ownOnly || isSuperseded());
    if (barHost) {
      try {
        barHost.remove();
      } catch (_) {}
    }
    if (doc && typeof doc.querySelectorAll === "function") {
      try {
        const nodes = doc.querySelectorAll(`#${BAR_HOST_ID}`);
        for (const el of nodes) {
          if (!el) continue;
          if (onlyMine) {
            const g = el.getAttribute ? el.getAttribute("data-pcg-gen") : null;
            if (el === barHost || g === MY_GEN) {
              try {
                el.remove();
              } catch (_) {}
            }
          } else {
            try {
              el.remove();
            } catch (_) {}
          }
        }
      } catch (_) {}
    }
    barHost = null;
    barShadow = null;
    barUi = null;
    lastRenderSig = "";
    lastBadgesHtml = "";
  }

  function ensureBar() {
    if (!checkAliveOrTeardown()) return null;
    const doc = root.document;
    if (!doc || (!doc.body && !doc.documentElement)) return null;
    if (barHost && barHost.isConnected && barShadow && barUi) {
      dedupBarHosts(barHost);
      syncBarTheme();
      return barShadow;
    }
    dedupBarHosts(null);

    const host = doc.createElement("div");
    host.id = BAR_HOST_ID;
    host.setAttribute("data-pcg-own", "1");
    host.setAttribute("data-pcg-gen", MY_GEN);
    const shadow = host.attachShadow({ mode: "open" });

    const style = doc.createElement("style");
    const fontStack =
      QOL.UI_FONT_FAMILY ||
      '"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';
    style.textContent = [
      `:host{all:initial;position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483640;pointer-events:auto;font-family:${fontStack};color-scheme:dark;` +
        "--rr-bg:rgba(17,24,39,0.96);--rr-border:#2d3b52;--rr-text:#e2e8f0;--rr-title:#f8fafc;--rr-muted:#94a3b8;" +
        "--rr-badge-bg:rgba(30,41,59,0.92);--rr-badge-bd:#334155;--rr-badge-fg:#cbd5e1;" +
        "--rr-shadow:0 12px 28px rgba(2,6,23,0.54),0 2px 8px rgba(2,6,23,0.32);" +
        "--rr-ok-bd:rgba(52,211,153,0.55);--rr-ok-bg:rgba(16,185,129,0.16);--rr-ok-fg:#6ee7b7;" +
        "--rr-warn-bd:rgba(248,113,113,0.55);--rr-warn-bg:rgba(239,68,68,0.16);--rr-warn-fg:#fca5a5;" +
        "--rr-prog-bg:#1e293b;--rr-fill:linear-gradient(90deg,#f87171,#fb923c);" +
        "--rr-btn-bg:#1e293b;--rr-btn-bd:#3b4b63;--rr-btn-fg:#f1f5f9;--rr-btn-hover:#273549;--rr-btn-hover-bd:#64748b;" +
        "--rr-close-hover-bg:rgba(239,68,68,0.20);--rr-close-hover-bd:rgba(248,113,113,0.65);--rr-close-hover-fg:#fecaca;" +
        "--rr-stop-bg:#dc2626;--rr-stop-bd:#ef4444;--rr-stop-hover:#b91c1c;}",
      ':host([data-theme="light"]),:host([data-light]),:host-context(:root[data-theme="light"]){color-scheme:light;' +
        "--rr-bg:rgba(255,255,255,0.97);--rr-border:#d8e0ec;--rr-text:#161e2e;--rr-title:#0f172a;--rr-muted:#475569;" +
        "--rr-badge-bg:#f1f5f9;--rr-badge-bd:#cbd5e1;--rr-badge-fg:#334155;" +
        "--rr-shadow:0 10px 26px rgba(15,23,42,0.12),0 2px 6px rgba(15,23,42,0.06);" +
        "--rr-ok-bd:rgba(21,128,61,0.48);--rr-ok-bg:rgba(22,163,74,0.12);--rr-ok-fg:#15803d;" +
        "--rr-warn-bd:rgba(217,72,52,0.48);--rr-warn-bg:rgba(220,38,38,0.10);--rr-warn-fg:#b91c1c;" +
        "--rr-prog-bg:#e2e8f0;--rr-fill:linear-gradient(90deg,#d94834,#ef6b57);" +
        "--rr-btn-bg:#f1f5f9;--rr-btn-bd:#cbd5e1;--rr-btn-fg:#1e293b;--rr-btn-hover:#e2e8f0;--rr-btn-hover-bd:#94a3b8;" +
        "--rr-close-hover-bg:rgba(220,38,38,0.10);--rr-close-hover-bd:rgba(220,38,38,0.45);--rr-close-hover-fg:#b91c1c;" +
        "--rr-stop-bg:#d94834;--rr-stop-bd:#d94834;--rr-stop-hover:#b93624;}",
      ":host-context(html.sleeping){display:none !important;}",
      "*,*::before,*::after{box-sizing:border-box;}",
      "[hidden]{display:none !important;}",
      ".bar{display:block;max-width:min(600px,calc(100vw - 16px));padding:11px 15px;border-radius:15px;border:1px solid var(--rr-border);background:var(--rr-bg);backdrop-filter:blur(10px);color:var(--rr-text);box-shadow:var(--rr-shadow);font-size:13.5px;line-height:1.4;cursor:grab;user-select:none;touch-action:none;}",
      ".bar.is-collapsed{max-width:min(520px,calc(100vw - 16px));padding:7px 12px;border-radius:999px;}",
      ".bar.is-dragging{cursor:grabbing;opacity:0.96;}",
      ".bar.is-ok{border-color:var(--rr-ok-bd);}",
      ".bar.is-warn{border-color:var(--rr-warn-bd);}",
      ".bar.is-collapsed .exp-wrap{display:none;}",
      ".bar:not(.is-collapsed) .pill-row{display:none;}",
      ".pill-row{display:flex;align-items:center;gap:9px;min-width:0;}",
      ".pill-text{min-width:0;flex:1;font-size:14px;font-weight:700;line-height:1.3;color:var(--rr-title);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums;}",
      ".grip{flex-shrink:0;font-size:15px;line-height:1;color:var(--rr-muted);opacity:0.75;padding:0 2px;user-select:none;}",
      ".bar:hover .grip,.bar.is-dragging .grip{opacity:1;}",
      ".exp-wrap{display:flex;flex-direction:column;gap:6px;min-width:0;}",
      ".exp-head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0;}",
      ".exp-title-row{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0;flex:1;}",
      ".title{font-size:15px;font-weight:700;line-height:1.35;color:var(--rr-title);}",
      ".badges{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;}",
      ".badges:empty{display:none;}",
      ".badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;border:1px solid var(--rr-badge-bd);background:var(--rr-badge-bg);color:var(--rr-badge-fg);font-size:12.5px;font-weight:700;line-height:1.25;font-variant-numeric:tabular-nums;white-space:nowrap;}",
      ".badge.is-ok{border-color:var(--rr-ok-bd);background:var(--rr-ok-bg);color:var(--rr-ok-fg);}",
      ".badge.is-warn{border-color:var(--rr-warn-bd);background:var(--rr-warn-bg);color:var(--rr-warn-fg);}",
      ".sub{font-size:13.5px;line-height:1.45;color:var(--rr-muted);font-variant-numeric:tabular-nums;word-break:break-word;}",
      ".prog{height:6px;border-radius:999px;background:var(--rr-prog-bg);overflow:hidden;margin-top:2px;}",
      ".fill{height:100%;background:var(--rr-fill);width:0%;border-radius:999px;transition:width .15s;}",
      ".actions{display:inline-flex;align-items:center;gap:6px;flex-shrink:0;}",
      ".btn{appearance:none;border:1px solid var(--rr-btn-bd);background:var(--rr-btn-bg);color:var(--rr-btn-fg);border-radius:9px;padding:5px 12px;font-family:inherit;font-size:13.5px;font-weight:700;line-height:1.25;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s,color .15s;}",
      ".bar.is-collapsed .btn{padding:4px 11px;border-radius:999px;}",
      ".btn:hover{background:var(--rr-btn-hover);border-color:var(--rr-btn-hover-bd);}",
      ".btn-close:hover{background:var(--rr-close-hover-bg);border-color:var(--rr-close-hover-bd);color:var(--rr-close-hover-fg);}",
      ".btn-stop{border-color:var(--rr-stop-bd);color:#ffffff;background:var(--rr-stop-bg);}",
      ".btn-stop:hover{border-color:var(--rr-stop-hover);background:var(--rr-stop-hover);}"
    ].join("");

    const box = doc.createElement("div");
    box.className = "bar is-collapsed";
    box.innerHTML =
      `<div class="pill-row">` +
        `<span class="grip" aria-hidden="true" title="拖动位置">⠿</span>` +
        `<span class="pill-text" data-k="pill-text" title="${QOL.escHtml(BOSS_CATCH_DETERMINISTIC_HINT)}"></span>` +
        `<div class="actions">` +
          `<button type="button" class="btn btn-toggle" data-act="toggle" aria-expanded="false">展开</button>` +
          `<button type="button" class="btn btn-close" data-act="close" aria-label="关闭离线刷种提示">关闭</button>` +
        `</div>` +
      `</div>` +
      `<div class="exp-wrap">` +
        `<div class="exp-head">` +
          `<div class="exp-title-row">` +
            `<span class="grip" aria-hidden="true" title="拖动位置">⠿</span>` +
            `<span class="title" data-k="title"></span>` +
            `<span class="badges" data-k="badges"></span>` +
          `</div>` +
          `<div class="actions">` +
            `<button type="button" class="btn btn-toggle" data-act="toggle" aria-expanded="true">收起</button>` +
            `<button type="button" class="btn btn-stop" data-act="stop" hidden>停止自动</button>` +
            `<button type="button" class="btn btn-close" data-act="close" aria-label="关闭离线刷种提示">关闭</button>` +
          `</div>` +
        `</div>` +
        `<div class="sub" data-k="sub"></div>` +
        `<div class="prog" data-k="prog" hidden><div class="fill" data-k="fill" style="width:0%"></div></div>` +
      `</div>`;

    box.addEventListener("click", onBarClick);
    box.addEventListener("pointerdown", onPointerDown);
    box.addEventListener("pointermove", onPointerMove);
    box.addEventListener("pointerup", onPointerUp);
    box.addEventListener("pointercancel", onPointerCancel);

    shadow.appendChild(style);
    shadow.appendChild(box);
    (doc.body || doc.documentElement).appendChild(host);

    barHost = host;
    barShadow = shadow;
    barUi = {
      box,
      pillText: box.querySelector('[data-k="pill-text"]'),
      title: box.querySelector('[data-k="title"]'),
      badges: box.querySelector('[data-k="badges"]'),
      sub: box.querySelector('[data-k="sub"]'),
      prog: box.querySelector('[data-k="prog"]'),
      fill: box.querySelector('[data-k="fill"]'),
      stopBtn: box.querySelector('[data-act="stop"]')
    };

    syncBarTheme();
    applySavedPositionIfAny(host);
    try {
      root.addEventListener?.("resize", onWindowResize);
    } catch (_) {}
    return shadow;
  }

  function renderBar() {
    if (!checkAliveOrTeardown()) return;
    if (QOL.getPref("offlineReroll") === false) {
      removeBar(false);
      return;
    }
    const isRunningHere = Boolean(auto?.on && auto.tab === tabId && !isDismissedAuto(auto));
    const hasRecent = !barDismissed && Boolean(auto && !isDismissedAuto(auto) && (auto.result || auto.stopped));
    if (!isRunningHere && !hasRecent) {
      removeBar(false);
      return;
    }
    const shadow = ensureBar();
    if (!shadow || !barUi) return;

    const { box, pillText, title, badges, sub, prog, fill, stopBtn } = barUi;
    const isOk = Boolean(!isRunningHere && auto?.result);
    const isWarn = Boolean(!isRunningHere && !auto?.result && auto?.stopped);

    const pct =
      isRunningHere && sim.progress && sim.progress.max > 0
        ? Math.max(0, Math.min(100, (sim.progress.elapsed / sim.progress.max) * 100))
        : 0;

    let pillStr = "";
    let titleStr = "";
    let badgesHtml = "";
    let subStr = "";
    let showProg = false;
    let showStop = false;

    const isDetBoss = Boolean(auto?.deterministicBossCatch) || isDeterministicBossCatch(QOL.readRawSave());
    if (isRunningHere) {
      const pctLabel = sim.running ? ` · ${Math.round(pct)}%` : "";
      pillStr = `🔄 刷种 ${auto.count || 0}/${MAX_ROUNDS}${pctLabel}`;
      titleStr = "离线自动刷战斗种子";
      badgesHtml =
        `<span class="badge">${auto.count || 0}/${MAX_ROUNDS}</span>` +
        `<span class="badge">目标 ≤ ${QOL.escHtml(fmtDur(auto.targetMs))}</span>` +
        (isDetBoss ? `<span class="badge is-warn" title="${QOL.escHtml(BOSS_CATCH_DETERMINISTIC_HINT)}">bossN 固定序列</span>` : "");
      const bestTxt = auto.best ? ` · 最快 ${fmtDur(auto.best.elapsed)} (${fmtClock(auto.best.at)})` : "";
      const lastCutoffTxt = auto.last?.kind === "overTarget" ? " · 上轮超阈已提前重刷" : "";
      const detHintTxt = isDetBoss ? ` · ${BOSS_CATCH_DETERMINISTIC_HINT}` : "";
      if (sim.running && sim.progress && sim.progress.max > 0) {
        const simTxt = `已推演 ${fmtSimMin(sim.progress.elapsed)}/${fmtSimMin(sim.progress.max)} 分 (${Math.round(pct)}%) · 超阈自动重刷`;
        subStr = `${auto.phase || "运行中…"} · ${simTxt}${lastCutoffTxt}${bestTxt}${detHintTxt}`;
      } else {
        subStr = `${auto.phase || "运行中…"}${lastCutoffTxt}${bestTxt}${detHintTxt}`;
      }
      showProg = Boolean(sim.running);
      showStop = true;
    } else if (auto?.result) {
      const durStr = fmtDur(auto.result.elapsed);
      const foeStr = auto.result.foeName || "目标";
      const cnt = Number(auto.count) || 0;
      pillStr = `✅ 耗时达标 · ${durStr} ${foeStr}`;
      titleStr = "✅ 预计耗时达标";
      badgesHtml = cnt > 0 ? `<span class="badge is-ok">共试 ${cnt} 次</span>` : "";
      subStr = `预计离线 ${durStr} 后捕获 ${foeStr}（共试 ${cnt} 次）`;
    } else {
      const cnt = Number(auto?.count) || 0;
      const bestTxt = auto?.best ? ` · 最快 ${fmtDur(auto.best.elapsed)}` : "";
      pillStr = `⚠ 刷种已停止${cnt > 0 ? ` (${cnt}次)` : ""}`;
      titleStr = "离线刷种子已停止";
      badgesHtml = cnt > 0 ? `<span class="badge is-warn">已试 ${cnt} 次</span>` : "";
      subStr = `${auto?.stopped || ""}${bestTxt}`;
    }

    const sig = [
      barCollapsed ? 1 : 0,
      isOk ? 1 : 0,
      isWarn ? 1 : 0,
      showStop ? 1 : 0,
      showProg ? pct.toFixed(1) : "",
      pillStr,
      titleStr,
      badgesHtml,
      subStr
    ].join("|");

    if (sig === lastRenderSig) return;
    lastRenderSig = sig;

    box.classList.toggle("is-collapsed", barCollapsed);
    box.classList.toggle("is-ok", isOk);
    box.classList.toggle("is-warn", isWarn);

    if (pillText) pillText.textContent = pillStr;
    if (title) title.textContent = titleStr;
    if (badges && badgesHtml !== lastBadgesHtml) {
      badges.innerHTML = badgesHtml;
      lastBadgesHtml = badgesHtml;
    }
    if (sub) sub.textContent = subStr;
    if (stopBtn) stopBtn.hidden = !showStop;
    if (prog) prog.hidden = !showProg;
    if (fill && showProg) fill.style.width = `${pct.toFixed(1)}%`;

    if (hasCustomPos && barHost && lastAppliedPos) {
      const clamped = clampPosition(lastAppliedPos.left, lastAppliedPos.top, barHost);
      if (clamped.left !== lastAppliedPos.left || clamped.top !== lastAppliedPos.top) {
        applyHostPosition(barHost, clamped.left, clamped.top);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Cross-Tab Sync, Watchdog, Action Bus, Idempotent Teardown & Auto-Resume
  // ---------------------------------------------------------------------------
  function ensureDocElObserver() {
    if (disposed || docElObs) return;
    const docEl = root.document?.documentElement;
    if (!docEl || typeof MutationObserver !== "function") return;
    try {
      docElObs = new MutationObserver((mutations) => {
        if (disposed) return;
        if (isSuperseded() || isRuntimeDead()) {
          teardown(false);
          return;
        }
        let themeChanged = false;
        if (Array.isArray(mutations)) {
          for (const m of mutations) {
            if (!m || m.attributeName === "data-theme") themeChanged = true;
          }
        } else {
          themeChanged = true;
        }
        if (themeChanged) syncBarTheme();
      });
      docElObs.observe(docEl, { attributes: true, attributeFilter: ["data-theme", "data-pcg-reroll-gen"] });
    } catch (_) {
      docElObs = null;
    }
  }

  function startHealthWatchdog() {
    if (disposed || healthTimer) return;
    try {
      healthTimer = root.PCG_QOL.pollUI(() => {
        checkAliveOrTeardown();
      }, HEALTH_POLL_MS);
      if (healthTimer && typeof healthTimer.unref === "function") {
        healthTimer.unref();
      }
    } catch (_) {
      healthTimer = 0;
    }
  }

  function onVisibilityChange() {
    checkAliveOrTeardown();
  }

  function onStorageEvent(ev) {
    if (!checkAliveOrTeardown()) return;
    if (ev && ev.key === POS_KEY) {
      if (barHost) applySavedPositionIfAny(barHost);
      return;
    }
    if (ev && ev.key !== AUTO_KEY && ev.key !== DISMISSED_ID_KEY && ev.key !== null) return;
    const latest = readAuto();
    const storedDismissed = readDismissedId();
    if (storedDismissed) {
      dismissedRunId = storedDismissed;
    } else if (ev && ev.key === DISMISSED_ID_KEY && !ev.newValue) {
      dismissedRunId = "";
    }
    if (activeRun && (!latest?.on || latest.tab !== tabId || latest.id !== activeRun.id || isDismissedAuto(latest))) {
      activeRun.on = false;
      clearAllTimers();
      if (sim.running) stopSim(true);
    }
    if (!activeRun?.on) {
      if (!latest || isDismissedAuto(latest)) {
        auto = null;
        if (!latest || latest.dismissed) barDismissed = true;
      } else {
        const latestKey = getAutoRunKey(latest);
        if (latest.on && latestKey !== dismissedRunId) {
          barDismissed = false;
          dismissedRunId = "";
        }
        auto = latest;
      }
    }
    renderBar();
  }
  root.addEventListener("storage", onStorageEvent);
  try {
    root.document?.addEventListener?.("visibilitychange", onVisibilityChange);
  } catch (_) {}
  ensureDocElObserver();
  startHealthWatchdog();

  const unsubPrefs = QOL.onPrefsChange((prefs, changedKeys) => {
    if (!checkAliveOrTeardown()) return;
    if (!changedKeys || changedKeys.includes("offlineReroll")) {
      if (!prefs.offlineReroll && auto?.on && auto.tab === tabId) {
        stopAuto("已在设置中关闭离线刷种子");
      }
      renderBar();
    }
  });

  const unsubStart = QOL.onAction("startOfflineReroll", (payload) => startAutoLoop(payload?.targetMin, payload?.mode));
  const unsubStop = QOL.onAction("stopOfflineReroll", () => stopAuto("从侧边栏停止"));
  const unsubUpdateTarget = QOL.onAction("updateOfflineRerollTarget", (msg) => updateTargetMin(msg && msg.targetMin));
  const unsubDismiss = QOL.onAction("dismissOfflineReroll", () => dismissBar());
  const unsubState = QOL.onAction("getOfflineRerollState", () => ({ ok: true, state: getState() }));
  const unsubTakeOver = QOL.onAction("takeOverOfflineReroll", () => takeOverAuto());

  function teardown(stopPersistent) {
    if (disposed) return;
    const superseded = isSuperseded();
    disposed = true;
    if (healthTimer) {
      try {
        healthTimer();
      } catch (_) {}
      healthTimer = 0;
    }
    if (docElObs) {
      try {
        docElObs.disconnect();
      } catch (_) {}
      docElObs = null;
    }
    clearAllTimers();
    if (stopPersistent && activeRun) {
      activeRun.on = false;
      if (auto === activeRun) {
        if (isAutoStaleInStorage(auto)) {
          auto.on = false;
          auto = null;
        } else {
          auto.on = false;
          auto.stopped = "模块卸载";
          try {
            root.localStorage?.setItem?.(AUTO_KEY, JSON.stringify(auto));
          } catch (_) {}
        }
      }
      activeRun = null;
      if (sim.running) stopSim(true);
      try {
        QOL.mutex?.release?.(MUTEX_OWNER);
      } catch (_) {}
    } else {
      if (activeRun) activeRun.on = false;
      activeRun = null;
      if (sim.running) {
        stopSim(true);
      }
      try {
        QOL.mutex?.release?.(MUTEX_OWNER);
      } catch (_) {}
    }
    try {
      root.removeEventListener?.("storage", onStorageEvent);
    } catch (_) {}
    try {
      root.document?.removeEventListener?.("visibilitychange", onVisibilityChange);
    } catch (_) {}
    for (const unsub of [unsubPrefs, unsubStart, unsubStop, unsubUpdateTarget, unsubDismiss, unsubState, unsubTakeOver]) {
      try {
        if (typeof unsub === "function") unsub();
      } catch (_) {}
    }
    removeBar(superseded);
  }

  root.__PCG_OFFLINE_REROLL_TEARDOWN__ = () => teardown(false);

  QOL.ready().then(() => {
    if (!checkAliveOrTeardown()) return;
    if (QOL.getPref("offlineReroll") !== false && auto?.on && auto.tab === tabId) {
      runAuto(auto, true);
    } else {
      renderBar();
    }
  });

  QOL.offlineReroll = {
    __initialized: true,
    start: startAutoLoop,
    stop: stopAuto,
    updateTarget: updateTargetMin,
    dismiss: dismissBar,
    takeOver: takeOverAuto,
    getState,
    quickZone,
    predictOnce,
    destroy: () => teardown(true)
  };
})(typeof window !== "undefined" ? window : globalThis);
