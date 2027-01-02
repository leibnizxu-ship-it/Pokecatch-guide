/* Poke'Catch Unified MV3 — Strictly Read-Only Save Sync & Addon RPC Bridge
 * Guarantees:
 *  - Strictly read-only on game localStorage: ONLY calls getItem("gachamon-save-v1") & getItem("pokecatch.clock").
 *  - Streams save/clock diffs to background PCG_SYNC_SAVE on load, storage event, 3s check, and visibilitychange
 *    — works even when mega-dex-addon is in mode === 'off'!
 *  - Optional Shadow-DOM mini HUD pill (#pcg-hud-root), strictly OFF by default
 *    (controlled solely by chrome.storage.local['pcgComp.hudEnabled'] === true);
 *    defaults collapsed, draggable, viewport-clamped, dark/light synced, and non-overlapping.
 *  - Non-destructively adopts legacy userscript sync pill (#pcg-sync-jump-btn) if present
 *    so it is default-collapsed, draggable, closeable, deduplicated, and never collides.
 *  - Dead-context guard (!chrome.runtime?.id) + cross-reload generation takeover (dataset.pcgSyncGen).
 *  - Handles PCG_FORCE_READ_SAVE and PCG_ADDON_EXEC messages from Service Worker.
 *  - Publishes lightweight runtime snapshot pcc.mdAddon.runtime.<who> to chrome.storage.session
 *    (or via SW heartbeat) with ZERO writes to chrome.storage.local.
 */
/* global chrome */

(function (root) {
  "use strict";

  const GEN_DATASET_KEY = "pcgSyncGen";

  if (root.PcgContentSync && root.PcgContentSync.__installed) {
    const activeGen =
      typeof document !== "undefined" && document.documentElement && document.documentElement.dataset
        ? document.documentElement.dataset[GEN_DATASET_KEY]
        : "";
    const prevAlive =
      typeof root.PcgContentSync.isAlive === "function" ? root.PcgContentSync.isAlive() : true;
    if (prevAlive && (!activeGen || activeGen === root.PcgContentSync.__gen)) {
      return;
    }
    try {
      if (typeof root.PcgContentSync.teardown === "function") {
        root.PcgContentSync.teardown();
      }
    } catch (err) {
      // Ignore stale teardown error
    }
  }

  const SAVE_KEY = "gachamon-save-v1";
  const CLOCK_KEY = "pokecatch.clock";
  const HUD_STORAGE_KEY = "pcgComp.hudEnabled";
  const SUMMARY_STORAGE_KEY = "pcgComp.summary";
  const HUD_POS_KEY = "pcgComp.hud.pos";
  const HUD_COLLAPSED_KEY = "pcgComp.hud.collapsed";
  const JUMP_BTN_ID = "pcg-sync-jump-btn";
  const JUMP_HOST_ID = "pcg-sync-jump-wrap";
  const JUMP_POS_KEY = "pcgComp.syncJump.pos";
  const JUMP_COLLAPSED_KEY = "pcgComp.syncJump.collapsed";
  const JUMP_HIDDEN_KEY = "pcgComp.syncJump.hidden";
  const RUNTIME_SESSION_PREFIX = "pcc.mdAddon.runtime.";
  const FRIEND_LEND_CHANNEL = "pcc-friend-lend-v1";
  const FRIEND_GIFT_LEVELS = Object.freeze([1, 15, 40, 80]);
  const FRIEND_STAT_BONUS = Object.freeze([1.03, 1.06, 1.1, 1.15]);
  const FRIEND_LOOT_BONUS = Object.freeze([0.03, 0.06, 0.1, 0.15]);
  const UG_CMD_TYPES = new Set([
    "PCG_UG_PLAN_RUN",
    "PCG_UG_PLAN_CANCEL",
    "PCG_UG_PLAN_CONFIG",
    "PCG_UG_DISPATCH",
    "PCG_UG_PLAN_GET"
  ]);
  const HUD_HOST_ID = "pcg-hud-root";
  const POLL_INTERVAL_MS = 3000;
  const RUNTIME_HEARTBEAT_MS = 5000;
  const DRAG_THRESHOLD_PX = 5;
  const VIEWPORT_MARGIN = 8;

  const hadRuntimeId = Boolean(
    typeof chrome !== "undefined" &&
      chrome.runtime &&
      typeof chrome.runtime.id === "string" &&
      chrome.runtime.id.length > 0
  );
  const MY_GEN =
    (hadRuntimeId ? String(chrome.runtime.id) + ":" : "") +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 8);

  let lastSentSave = null;
  let lastSentClock = null;
  let saveSequence = 0;
  let lastRuntimeSig = "";
  let lastRuntimeWho = "";
  let lastFriendsSig = "";
  let lastFriendsAt = 0;
  let hudEnabled;
  let hudCollapsed = true;
  let latestSummary;
  let hudHost = null;
  let hudShadow = null;
  let hudDragCtrl = null;
  let jumpHost = null;
  let jumpShadow = null;
  let jumpBtn = null;
  let jumpDragCtrl = null;
  let jumpCollapsed = true;
  let jumpHidden = false;
  let adoptingJump = false;
  let themeObserver = null;
  let jumpObserver = null;
  let pollTimer = null;
  let runtimeTimer = null;
  let hintTimeout = null;
  let contextAlive = true;

  function checkContextAlive() {
    if (!contextAlive) return false;
    if (typeof chrome !== "undefined" && chrome.runtime) {
      const hasIdProp = "id" in chrome.runtime;
      if ((hadRuntimeId || hasIdProp) && !chrome.runtime.id) {
        teardown();
        return false;
      }
    } else if (hadRuntimeId) {
      teardown();
      return false;
    }
    try {
      const docEl = typeof document !== "undefined" ? document.documentElement : null;
      if (docEl && docEl.dataset) {
        const curGen = docEl.dataset[GEN_DATASET_KEY];
        if (curGen && curGen !== MY_GEN) {
          teardown();
          return false;
        }
      }
    } catch (err) {
      // Ignore DOM dataset access error
    }
    return contextAlive;
  }

  function readGameStorageKey(key) {
    try {
      return root.localStorage ? root.localStorage.getItem(key) : null;
    } catch (err) {
      return null;
    }
  }

  function readUiPref(key) {
    try {
      return root.localStorage ? root.localStorage.getItem(key) : null;
    } catch (err) {
      return null;
    }
  }

  function writeUiPref(key, value) {
    try {
      if (!root.localStorage) return;
      if (value === null || value === undefined) {
        root.localStorage.removeItem(key);
      } else {
        root.localStorage.setItem(key, String(value));
      }
    } catch (err) {
      // Ignore storage quota/access errors
    }
  }

  function readCollapsedPref(key) {
    // Strictly default collapsed unless user explicitly expanded ("0")
    return readUiPref(key) === "0" ? false : true;
  }

  function readSavedPos(key) {
    const raw = readUiPref(key);
    if (!raw) return null;
    try {
      const obj = JSON.parse(raw);
      if (
        obj &&
        typeof obj === "object" &&
        Number.isFinite(Number(obj.left)) &&
        Number.isFinite(Number(obj.top))
      ) {
        return { left: Number(obj.left), top: Number(obj.top) };
      }
    } catch (err) {
      // Ignore malformed saved pos
    }
    return null;
  }

  function writeSavedPos(key, left, top) {
    if (!Number.isFinite(Number(left)) || !Number.isFinite(Number(top))) return;
    writeUiPref(
      key,
      JSON.stringify({ left: Math.round(Number(left)), top: Math.round(Number(top)) })
    );
  }

  function safeSendMessage(message, onReply) {
    if (!checkContextAlive()) return;
    if (typeof chrome === "undefined" || !chrome.runtime || typeof chrome.runtime.sendMessage !== "function") {
      return;
    }
    try {
      chrome.runtime.sendMessage(message, (response) => {
        if (!checkContextAlive()) return;
        if (chrome.runtime && chrome.runtime.lastError) {
          const msg = String(chrome.runtime.lastError.message || "");
          if (msg.includes("Extension context invalidated")) {
            teardown();
          } else if (typeof onReply === "function") {
            onReply(null);
          }
          return;
        }
        if (typeof onReply === "function") {
          onReply(response);
        }
      });
    } catch (err) {
      teardown();
    }
  }

  function buildSavePayload(saveRaw, clockRaw) {
    return {
      saveRaw,
      clockRaw,
      url: root.location ? String(root.location.href || "") : "",
      origin: root.location ? String(root.location.origin || "") : "",
      host: root.location ? String(root.location.host || "") : "",
      syncedAt: Date.now()
    };
  }

  function syncIfChanged(force) {
    if (!checkContextAlive()) return false;
    const saveRaw = readGameStorageKey(SAVE_KEY);
    const clockRaw = readGameStorageKey(CLOCK_KEY);
    if (!saveRaw || typeof saveRaw !== "string") {
      return false;
    }
    if (!force && saveRaw === lastSentSave && clockRaw === lastSentClock) {
      return false;
    }

    lastSentSave = saveRaw;
    lastSentClock = clockRaw;
    const sequence = ++saveSequence;

    safeSendMessage(
      {
        type: "PCG_SYNC_SAVE",
        payload: buildSavePayload(saveRaw, clockRaw)
      },
      (res) => {
        if (sequence !== saveSequence || !checkContextAlive()) return;
        // An interrupted worker channel should retry at the next poll. Never
        // invalidate a newer push, or keep retrying an explicitly rejected save.
        if (!res) {
          lastSentSave = lastSentClock = null;
          return;
        }
        if (res && res.ok && res.summary) {
          latestSummary = res.summary;
          if (hudEnabled) renderHud();
        }
      }
    );
    return true;
  }

  // ---------- Addon Runtime & Safe RPC Execution ----------
  function getAddonHandles() {
    const P = root.PCC || null;
    const md = P && P.mdAddon ? P.mdAddon : null;
    const State = md && md.state ? md.state : null;
    const Exec = md && md.exec ? md.exec : null;
    const freshSave = P && P.save && typeof P.save.read === "function" ? P.save.read() : null;
    const save = freshSave || (P && P.app && P.app.save ? P.app.save : null);
    return { P, md, State, Exec, save };
  }

  const NO_FARMABLE_PINS_MSG = "置顶队列中没有可自动刷取的 Mega 石（仅手动提醒或已双毕业项无法自动刷）";

  function sanitizeTargetArray(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = new Set();
    for (let i = 0; i < raw.length; i++) {
      const item = raw[i];
      if (item == null) continue;
      const v = String(item).trim();
      if (!v || seen.has(v)) continue;
      seen.add(v);
      out.push(v);
      if (out.length >= 200) break;
    }
    return out;
  }

  function expectsSaveFirstArg(fn) {
    if (typeof fn !== "function") return false;
    if (fn.length >= 2) return true;
    try {
      const head = Function.prototype.toString.call(fn).slice(0, 200);
      const openIdx = head.indexOf("(");
      const arrowIdx = head.indexOf("=>");
      if (openIdx < 0 || (arrowIdx >= 0 && arrowIdx < openIdx)) return false;
      let depth = 0;
      for (let i = openIdx + 1; i < head.length; i++) {
        const ch = head[i];
        if (ch === "(" || ch === "{" || ch === "[") depth++;
        else if (ch === ")" || ch === "}" || ch === "]") {
          if (ch === ")" && depth === 0) return false;
          depth = Math.max(0, depth - 1);
        } else if (ch === "," && depth === 0) {
          return true;
        }
      }
    } catch (err) {
      // Ignore toString failure
    }
    return false;
  }

  function invokeExecHelper(fn, save, opts) {
    if (typeof fn !== "function") return undefined;
    const payload = opts && typeof opts === "object" ? opts : {};
    if (expectsSaveFirstArg(fn)) {
      return fn(save, payload);
    }
    return fn(Object.assign({ save }, payload));
  }

  function computePinnedSummary(P, State, Exec, save, cfg, nowMs) {
    if (!save || !cfg) return null;
    const t = nowMs != null ? nowMs : (P && P.now ? P.now() : Date.now());
    const extraCtx = {
      prefs: {
        pinnedTargets: sanitizeTargetArray(cfg.pinnedTargets),
        ignoredTargets: sanitizeTargetArray(cfg.excludedTargets)
      }
    };
    try {
      if (Exec && typeof Exec.classifyPinnedTargets === "function") {
        const plan = typeof Exec.getPlan === "function"
          ? Exec.getPlan(save, t, undefined, extraCtx)
          : null;
        return Exec.classifyPinnedTargets(plan, save, cfg);
      }
    } catch (err) {
      // Fall back to bridge classifier
    }
    try {
      if (P && P.mdAddon && P.mdAddon.bridge && typeof P.mdAddon.bridge.getPinnedSummary === "function") {
        return P.mdAddon.bridge.getPinnedSummary(save, cfg);
      }
    } catch (err) {
      // Ignore fallback failure
    }
    return null;
  }

  function hasLegacyFarmSwitchOn(cfg) {
    return Boolean(
      cfg &&
        (cfg.autoSpot ||
          cfg.autoMegaRaid ||
          cfg.autoWildMega ||
          cfg.autoRareDex ||
          cfg.autoCooldownBurn ||
          cfg.autoRoute)
    );
  }

  function isCfgPinnedOnly(State, cfg) {
    if (!cfg) return true;
    if (State && typeof State.isPinnedOnly === "function") {
      return Boolean(State.isPinnedOnly(cfg));
    }
    return cfg.pinnedOnly !== false;
  }

  function hasRunnableConfigJob(State, Exec, save, cfg) {
    if (!cfg) return false;
    if (isCfgPinnedOnly(State, cfg)) {
      return Array.isArray(cfg.pinnedTargets) && cfg.pinnedTargets.length > 0;
    }
    if (Exec && typeof Exec.hasJob === "function" && cfg.mode === "assist") {
      try {
        return Boolean(Exec.hasJob(save));
      } catch (err) {
        // Fallback below
      }
    }
    return hasLegacyFarmSwitchOn(cfg);
  }

  function buildRuntimeSnapshot() {
    const { P, State, Exec, save } = getAddonHandles();
    if (!P || !State) {
      return null;
    }
    const nowMs = P.now ? P.now() : Date.now();
    const who = save && typeof State.who === "function" ? State.who(save) : "";
    const cfg = save && typeof State.getCfg === "function" ? State.getCfg(save) : null;
    const breaker = save && typeof State.getBreaker === "function" ? State.getBreaker(save) : null;
    const snap = save && typeof State.getSnapshot === "function" ? State.getSnapshot(save) : null;
    const sess = State.session || {};
    const budget = cfg && typeof State.budgetStatus === "function" ? State.budgetStatus(cfg, nowMs) : null;
    const pilotActive = Boolean(P.pilot && P.pilot.state && P.pilot.state.active);
    const pilotBusy = Boolean(P.pilot && P.pilot.state && P.pilot.state.busy);
    const pilotStatus = (P.pilot && P.pilot.state && P.pilot.state.status) || "";
    const standaloneActive = Boolean(Exec && typeof Exec.isStandaloneRunning === "function" && Exec.isStandaloneRunning());
    const running = Boolean(pilotActive || standaloneActive);
    const paused = Boolean(sess && sess.paused);
    const pinnedOnly = isCfgPinnedOnly(State, cfg);
    const pinnedSummary = computePinnedSummary(P, State, Exec, save, cfg, nowMs);

    let autoUpCount = 0;
    let pilotSummary = null;
    try {
      if (save && P.pilot && typeof P.pilot.load === "function") {
        const pCfg = P.pilot.load(save);
        const pState = P.pilot.state || {};
        autoUpCount = Array.isArray(pCfg && pCfg.upList) ? pCfg.upList.length : 0;
        const snackListLen = P.snacks && typeof P.snacks.normalizeList === "function"
          ? P.snacks.normalizeList(pCfg).length
          : (Array.isArray(pCfg?.snackList) ? pCfg.snackList.length : 0);
        const ugDisabledByOrder = Boolean(root.PCG_QOL?.isActionDisabledByOrder?.("underground", save));
        pilotSummary = {
          active: Boolean(pState.active),
          busy: Boolean(pState.busy),
          status: String(pState.status || ""),
          task: String(pState.task || ""),
          snackOn: Boolean(pCfg && pCfg.snackOn),
          snackCount: snackListLen,
          sessionSnacks: Number(pState.sessionSnacks) || 0,
          upOn: Boolean(pCfg && pCfg.up),
          upListCount: autoUpCount,
          upLeadsCount: Array.isArray(pCfg && pCfg.upLeads) ? pCfg.upLeads.length : 0,
          upRestore: Boolean(pCfg && pCfg.upRestore),
          sessionCandies: Number(pState.sessionCandies) || 0,
          take: Boolean(pCfg && pCfg.take),
          send: Boolean(pCfg && pCfg.send),
          dress70: Boolean(pCfg && pCfg.dress70),
          tripCap: Number(pCfg && pCfg.tripCap) || 0,
          capturePopup: Boolean(pCfg && pCfg.capturePopup),
          gemPopup: Boolean(pCfg && pCfg.gemPopup),
          sessionSent: Number(pState.sessionSent) || 0,
          sessionTake: Number(pState.sessionTake) || 0,
          ugDisabledByOrder,
          ugRunning: Boolean(pState.active && (pCfg?.take || pCfg?.send) && !ugDisabledByOrder)
        };
      }
    } catch (err) {
      autoUpCount = 0;
      pilotSummary = null;
    }

    let protectedCount = 0;
    try {
      if (save && Exec && typeof Exec.getReservedUids === "function") {
        protectedCount = Exec.getReservedUids(save).length;
      }
    } catch (err) {
      protectedCount = 0;
    }

    const cleanSession = {
      owner: sess.owner || who || "",
      startedAt: Number(sess.startedAt) || 0,
      switches: Number(sess.switches) || 0,
      activeTarget: sess.activeTarget || null,
      activeKind: sess.activeKind || "",
      activeTargetKey: sess.activeTargetKey || null,
      activeChapter: sess.activeChapter != null ? sess.activeChapter : null,
      holding: Boolean(sess.holding),
      pendingRestore: Boolean(sess.pendingRestore),
      bootPausedFromAssist: Boolean(sess.bootPausedFromAssist),
      status: sess.status || "",
      log: Array.isArray(sess.log) ? sess.log.slice(0, 12) : []
    };

    const cleanSnapshot = snap
      ? (() => {
          const teamUids = Array.isArray(snap.team) ? snap.team.map(String) : [];
          let teamMembers = [];
          try {
            const stFromExec = Exec && typeof Exec.getStatus === "function" ? Exec.getStatus(save) : null;
            if (Array.isArray(stFromExec?.snapshot?.teamMembers)) {
              teamMembers = stFromExec.snapshot.teamMembers;
            }
          } catch { /* fallback below */ }
          if (!teamMembers.length && teamUids.length) {
            const pcMap = new Map(
              (Array.isArray(save?.mons) ? save.mons : [])
                .filter((m) => m && m.uid != null)
                .map((m) => [String(m.uid), m])
            );
            const dex = P.dex;
            teamMembers = teamUids.map((uid) => {
              const m = pcMap.get(uid);
              if (m) {
                const id = Number(m.id) || 0;
                const name = dex && typeof dex.name === "function" ? dex.name(id) : `#${id}`;
                return { uid, id, name, shiny: Boolean(m.shiny), level: Math.max(1, Math.floor(+m.level || 1)), missing: false, awayReason: "" };
              }
              return { uid, id: 0, name: `#${uid.slice(0, 6)}`, shiny: false, level: 0, missing: true, awayReason: "暂不在电脑中" };
            });
          }
          return {
            owner: snap.owner || who,
            chapter: Number.isInteger(snap.chapter) ? snap.chapter : 0,
            chapterName:
              (P.data && P.data.chapterNames && P.data.chapterNames[snap.chapter]) ||
              "第 " + ((snap.chapter || 0) + 1) + " 章",
            teamCount: teamUids.length,
            team: teamUids,
            teamMembers,
            hadAutoUp: Boolean(snap.hadAutoUp),
            targetKey: snap.targetKey || null,
            targetKind: snap.targetKind || null,
            lastSpotKey: snap.lastSpotKey || null,
            at: Number(snap.at) || 0
          };
        })()
      : null;

    return {
      online: true,
      hasSave: Boolean(save),
      who,
      mode: cfg ? cfg.mode : "off",
      pinnedOnly,
      pinnedSummary,
      cfg,
      breaker,
      snapshot: cleanSnapshot,
      session: cleanSession,
      budget: budget
        ? {
            elapsedMin: Math.floor(Number(budget.elapsedMin) || 0),
            switches: Number(budget.switches) || 0,
            exceeded: Boolean(budget.exceeded),
            reason: budget.reason || ""
          }
        : { elapsedMin: 0, switches: 0, exceeded: false, reason: "" },
      pilotActive,
      pilotBusy,
      pilotStatus,
      pilotSummary,
      standaloneActive,
      running,
      paused,
      autoUpCount,
      protectedCount,
      holding: cleanSession.holding,
      activeTarget: cleanSession.activeTarget,
      switches: budget ? Number(budget.switches) || 0 : cleanSession.switches,
      elapsedMin: budget ? Math.floor(Number(budget.elapsedMin) || 0) : 0,
      status: cleanSession.status,
      updatedAt: Date.now()
    };
  }

  function buildLightweightSessionSnapshot(rt) {
    if (!rt || !rt.who) return null;
    const ps = rt.pinnedSummary && typeof rt.pinnedSummary === "object"
      ? {
          total: Number(rt.pinnedSummary.total) || 0,
          autoFarmable: Number(rt.pinnedSummary.autoFarmable) || 0,
          runnableNow: Number(rt.pinnedSummary.runnableNow) || 0,
          waiting: Number(rt.pinnedSummary.waiting) || 0,
          completed: Number(rt.pinnedSummary.completed) || 0,
          manualOnly: Number(rt.pinnedSummary.manualOnly) || 0,
          activeKey: rt.pinnedSummary.activeKey || null,
          activeLabel: rt.pinnedSummary.activeLabel || "",
          waitingReason: rt.pinnedSummary.waitingReason || "",
          allCompleted: Boolean(rt.pinnedSummary.allCompleted)
        }
      : null;
    const pSum = rt.pilotSummary && typeof rt.pilotSummary === "object"
      ? {
          active: Boolean(rt.pilotSummary.active),
          busy: Boolean(rt.pilotSummary.busy),
          status: String(rt.pilotSummary.status || ""),
          take: Boolean(rt.pilotSummary.take),
          send: Boolean(rt.pilotSummary.send),
          dress70: Boolean(rt.pilotSummary.dress70),
          tripCap: Number(rt.pilotSummary.tripCap) || 0,
          ugDisabledByOrder: Boolean(rt.pilotSummary.ugDisabledByOrder),
          ugRunning: Boolean(rt.pilotSummary.ugRunning),
          sessionSent: Number(rt.pilotSummary.sessionSent) || 0,
          sessionTake: Number(rt.pilotSummary.sessionTake) || 0,
          capturePopup: Boolean(rt.pilotSummary.capturePopup),
          gemPopup: Boolean(rt.pilotSummary.gemPopup)
        }
      : null;
    return {
      who: rt.who,
      mode: rt.mode,
      pinnedOnly: Boolean(rt.pinnedOnly),
      pinnedSummary: ps,
      pilotActive: rt.pilotActive,
      pilotSummary: pSum,
      standaloneActive: Boolean(rt.standaloneActive),
      running: Boolean(rt.running),
      paused: Boolean(rt.paused),
      holding: rt.holding,
      activeTarget: rt.activeTarget,
      switches: rt.switches,
      elapsedMin: rt.elapsedMin,
      status: rt.status,
      tripped: Boolean(rt.breaker && rt.breaker.tripped),
      hasSnapshot: Boolean(rt.snapshot),
      updatedAt: rt.updatedAt
    };
  }

  function publishRuntimeSession(force) {
    if (!checkContextAlive()) return;
    const rt = buildRuntimeSnapshot();
    if (!rt || !rt.who) return;

    // Only write when addon is active (mode !== 'off') OR transitioning back to 'off' after previously publishing.
    const isActive = rt.mode !== "off" || rt.pilotActive || rt.standaloneActive || Boolean(rt.snapshot) || Boolean(rt.breaker && rt.breaker.tripped);
    if (!isActive && !force && lastRuntimeWho !== rt.who) {
      return;
    }

    const slim = buildLightweightSessionSnapshot(rt);
    const sig = JSON.stringify([
      slim.who,
      slim.mode,
      slim.pinnedOnly,
      slim.pinnedSummary ? slim.pinnedSummary.activeKey : null,
      slim.pinnedSummary ? slim.pinnedSummary.waitingReason : "",
      slim.pinnedSummary ? slim.pinnedSummary.completed : 0,
      slim.pinnedSummary ? slim.pinnedSummary.autoFarmable : 0,
      slim.pinnedSummary ? slim.pinnedSummary.allCompleted : false,
      slim.pilotActive,
      slim.pilotSummary ? slim.pilotSummary.active : false,
      slim.pilotSummary ? slim.pilotSummary.busy : false,
      slim.pilotSummary ? slim.pilotSummary.status : "",
      slim.pilotSummary ? slim.pilotSummary.take : false,
      slim.pilotSummary ? slim.pilotSummary.send : false,
      slim.pilotSummary ? slim.pilotSummary.dress70 : false,
      slim.pilotSummary ? slim.pilotSummary.tripCap : 0,
      slim.pilotSummary ? slim.pilotSummary.ugDisabledByOrder : false,
      slim.pilotSummary ? slim.pilotSummary.ugRunning : false,
      slim.pilotSummary ? slim.pilotSummary.sessionTake : 0,
      slim.pilotSummary ? slim.pilotSummary.sessionSent : 0,
      slim.pilotSummary ? slim.pilotSummary.capturePopup : false,
      slim.pilotSummary ? slim.pilotSummary.gemPopup : false,
      slim.standaloneActive,
      slim.running,
      slim.paused,
      slim.holding,
      slim.activeTarget,
      slim.switches,
      slim.elapsedMin,
      slim.status,
      slim.tripped,
      slim.hasSnapshot
    ]);

    if (!force && sig === lastRuntimeSig && lastRuntimeWho === slim.who) {
      return;
    }

    lastRuntimeSig = sig;
    lastRuntimeWho = slim.who;

    // Prefer direct chrome.storage.session when accessible (zero chrome.storage.local writes);
    // otherwise relay lightweight heartbeat to SW which owns chrome.storage.session in MV3.
    const sessionKey = RUNTIME_SESSION_PREFIX + slim.who;
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.session && typeof chrome.storage.session.set === "function") {
      try {
        chrome.storage.session.set({ [sessionKey]: slim }, () => {
          if (chrome.runtime && chrome.runtime.lastError) {
            safeSendMessage({
              type: "PCG_RUNTIME_HEARTBEAT",
              payload: { who: slim.who, runtime: slim }
            });
          }
        });
        return;
      } catch (err) {
        // Fall through to SW heartbeat
      }
    }

    safeSendMessage({
      type: "PCG_RUNTIME_HEARTBEAT",
      payload: { who: slim.who, runtime: slim }
    });
  }

  function extractTargetKey(args) {
    if (typeof args === "string") return args.trim();
    if (Array.isArray(args) && args.length > 0) return String(args[0] || "").trim();
    if (args && typeof args === "object") {
      const k = args.targetKey ?? args.target ?? args.key ?? args.id;
      return k != null ? String(k).trim() : "";
    }
    return "";
  }

  function renderLiteUi() {
    try {
      const P = root.PCC;
      if (P && P.ui && typeof P.ui.render === "function") {
        P.ui.render(true);
      }
    } catch (err) {
      // Ignore UI render error
    }
  }

  function buildPilotConfigSnapshot(P, save) {
    if (!P || !P.pilot || typeof P.pilot.load !== "function" || !save) return null;
    const cfg = P.pilot.load(save);
    const st = P.pilot.state || {};
    const nowMs = P.now ? P.now() : Date.now();
    const dex = P.dex;
    const R = P.rotation;
    const arr = (x) => (Array.isArray(x) ? x : []);

    const snackKeys = P.snacks && typeof P.snacks.normalizeList === "function"
      ? P.snacks.normalizeList(cfg)
      : (P.snacks && typeof P.snacks.selection === "function" ? P.snacks.selection(cfg) : arr(cfg.snackList));
    const snacks = P.snacks && typeof P.snacks.snapshot === "function"
      ? P.snacks.snapshot(save, cfg, st, nowMs)
      : [];
    const snacksNext = P.snacks && typeof P.snacks.next === "function"
      ? P.snacks.next(save, cfg, st, nowMs)
      : null;

    const combineMap = R && typeof R.combine === "function"
      ? R.combine(save)
      : new Map(arr(save.mons).filter((m) => m && m.uid != null).map((m) => [String(m.uid), m]));
    const homeSet = new Set(R && typeof R.residents === "function" ? R.residents(save).map((m) => String(m.uid)) : []);
    const teamOrder = new Map(arr(save.team).map((uid, i) => [String(uid), i]));
    const candyBusy = new Set(arr(save.candy?.run?.mons).map((x) => String(x?.src || "")));
    const awaySet = new Set(arr(save.under?.slots).flatMap((x) => arr(x?.team)).map(String));
    const megaStones = arr(P.data?.mega?.stones);

    const pcMons = [];
    for (const [uid, m] of combineMap.entries()) {
      if (!m) continue;
      const teamSlot = teamOrder.has(uid) ? teamOrder.get(uid) : -1;
      const status = teamSlot >= 0
        ? `在队 ${teamSlot + 1} 号位`
        : homeSet.has(uid)
          ? "寄放中"
          : awaySet.has(uid)
            ? "探险中"
            : candyBusy.has(uid)
              ? "工厂中"
              : "电脑";
      const id = Number(m.id) || 0;
      const name = dex && typeof dex.name === "function" ? dex.name(id) : `#${id}`;
      const num = dex && typeof dex.num === "function" ? dex.num(id) : id;
      const types = dex && typeof dex.types === "function"
        ? dex.types(id).map((t) => (typeof dex.typeName === "function" ? dex.typeName(t) : t))
        : [];
      const bst = dex && typeof dex.bst === "function" ? dex.bst(id) : 0;
      const isMega = Boolean(dex && typeof dex.isMega === "function" ? dex.isMega(id) : false);
      const isShinyMegaCand = Boolean(m.shiny && megaStones.some((x) => x[1] === id || x[2] === id));
      pcMons.push({
        uid,
        id,
        num,
        name,
        types,
        level: Math.max(1, Math.floor(+m.level || 1)),
        rank: Math.max(0, Math.floor(+m.rank || 0)),
        shiny: Boolean(m.shiny),
        bst,
        tasted: Boolean(m.taste && m.taste.h),
        banned: Boolean(Array.isArray(m.ban) && m.ban.length > 0),
        isMega,
        isShinyMegaCand,
        teamSlot,
        inTeam: teamSlot >= 0,
        inPc: teamSlot < 0 && !homeSet.has(uid) && !awaySet.has(uid) && !candyBusy.has(uid),
        away: awaySet.has(uid),
        status
      });
    }

    const party = arr(save.team).map((rawUid, idx) => {
      const uid = String(rawUid);
      const m = combineMap.get(uid);
      if (!m) return { slot: idx, uid, id: 0, name: "暂未读到", shiny: false, level: 0, rank: 0, missing: true };
      const id = Number(m.id) || 0;
      return {
        slot: idx,
        uid,
        id,
        name: dex && typeof dex.name === "function" ? dex.name(id) : `#${id}`,
        shiny: Boolean(m.shiny),
        level: Math.max(1, Math.floor(+m.level || 1)),
        rank: Math.max(0, Math.floor(+m.rank || 0)),
        missing: false
      };
    });

    const upInfo = P.autoUp && P.autoUp.info ? P.autoUp.info : null;
    const upOut = upInfo && upInfo.out ? upInfo.out : null;
    const upValid = Boolean(upOut && P.autoUp && typeof P.autoUp.still === "function" && P.autoUp.still(save, cfg, upOut));
    const upPlan = upInfo ? {
      pending: Boolean(upInfo.pending),
      progress: String(upInfo.progress || ""),
      reason: String(upInfo.reason || ""),
      valid: upValid,
      ok: Boolean(upValid && upOut && upOut.ok),
      done: Boolean(upValid && upOut && upOut.done),
      travel: upValid && upOut && upOut.travel ? { ch: upOut.travel.ch, chapter: upOut.travel.chapter } : null,
      carriers: upValid && upOut ? arr(upOut.carriers).map(String) : [],
      train: upValid && upOut ? arr(upOut.train).map(String) : [],
      buddy: upValid && upOut && upOut.buddy != null ? String(upOut.buddy) : null,
      party: upValid && upOut ? arr(upOut.party).map((m) => ({
        uid: String(m.uid),
        id: Number(m.id) || 0,
        name: dex && typeof dex.name === "function" ? dex.name(m.id) : `#${m.id}`,
        shiny: Boolean(m.shiny),
        level: Math.max(1, Math.floor(+m.level || 1)),
        rank: Math.max(0, Math.floor(+m.rank || 0))
      })) : [],
      rows: upValid && upOut ? arr(upOut.rows).map((r) => ({
        uid: String(r.uid),
        stop: Number(r.stop) || 100,
        done: Boolean(r.done),
        why: String(r.why || "")
      })) : [],
      paths: upValid && upOut ? arr(upOut.paths).slice(0, 8).map((x) => ({
        ch: x.ch,
        chapter: x.chapter,
        ok: Boolean(x.ok),
        perHour: Number(x.perHour) || 0,
        wins: Number(x.wins) || 0,
        loss: Boolean(x.loss),
        blocked: String(x.blocked || "")
      })) : []
    } : null;

    const rawBook = P.autoUp && typeof P.autoUp.backup === "function" ? P.autoUp.backup(save) : null;
    const pcOnlySet = new Set(arr(save.mons).filter((m) => m && m.uid != null).map((m) => String(m.uid)));
    const upBackup = rawBook ? {
      chapter: rawBook.chapter,
      chapterName: P.data?.chapterNames?.[rawBook.chapter] || (rawBook.chapter != null ? `第 ${rawBook.chapter + 1} 章` : ""),
      buddy: rawBook.buddy != null ? String(rawBook.buddy) : null,
      at: Number(rawBook.at) || 0,
      team: arr(rawBook.team).map((u) => {
        const uid = String(u);
        const m = combineMap.get(uid);
        const inPc = pcOnlySet.has(uid);
        return {
          uid,
          id: m ? Number(m.id) || 0 : 0,
          name: m && dex && typeof dex.name === "function" ? dex.name(m.id) : uid,
          shiny: Boolean(m && m.shiny),
          level: m ? Math.max(1, Math.floor(+m.level || 1)) : 0,
          missing: !inPc,
          awayReason: !inPc ? (awaySet.has(uid) ? "探险中" : homeSet.has(uid) ? "寄放中" : "暂不在电脑中") : ""
        };
      })
    } : null;

    const ugInfo = P.underground && typeof P.underground.analyze === "function" ? P.underground.analyze(save, nowMs) : null;
    const ugQuota = ugInfo && ugInfo.quota
      ? ugInfo.quota
      : (P.underground && typeof P.underground.quota === "function" ? P.underground.quota(save, nowMs) : null);
    const ugReadyClaimCount = ugInfo && Array.isArray(ugInfo.runs) ? ugInfo.runs.filter((r) => r && r.ready && r.done).length : 0;
    const ugActiveRunsCount = ugInfo && Array.isArray(ugInfo.runs) ? ugInfo.runs.filter((r) => r && r.ready && !r.done).length : 0;
    const ugFreeBaysCount = ugInfo && Array.isArray(ugInfo.bays) ? ugInfo.bays.filter((b) => b && !b.run).length : 0;
    const ugDisabledByOrder = Boolean(root.PCG_QOL?.isActionDisabledByOrder?.("underground", save));
    const ugPlannerCfg = P.planner && typeof P.planner.getConfig === "function"
      ? P.planner.getConfig()
      : (P.planner && typeof P.planner.config === "function" ? P.planner.config() : null);
    const ugBatchSlots = st.batch && Array.isArray(st.batch.slots)
      ? st.batch.slots.map((sl) => ({
          bay: Number(sl.bay),
          theme: String(sl.theme || ""),
          from: Number(sl.from) || 1,
          floors: Number(sl.floors) || 0
        }))
      : [];
    const ugAuto = {
      active: Boolean(st.active),
      running: Boolean(st.active && (cfg.take || cfg.send) && !ugDisabledByOrder),
      busy: Boolean(st.busy),
      plannerBusy: Boolean(P.planner && P.planner.busy),
      take: Boolean(cfg.take),
      send: Boolean(cfg.send),
      dress70: Boolean(cfg.dress70),
      capturePopup: Boolean(cfg.capturePopup),
      gemPopup: Boolean(cfg.gemPopup),
      tripCap: Math.max(0, Math.min(10, Math.floor(Number(cfg.tripCap) || 0))),
      cadence81: String(ugPlannerCfg?.cadence81 || "free"),
      sessionSent: Number(st.sessionSent) || 0,
      sessionTake: Number(st.sessionTake) || 0,
      task: String(st.task || ""),
      status: String(st.status || "未启动"),
      batchSlots: ugBatchSlots,
      batchNext: st.batch ? (Number(st.batch.next) || 0) : 0,
      wait80Label: String(st.wait80?.label || ""),
      disabledByOrder: ugDisabledByOrder,
      unlocked: Boolean(ugInfo ? ugInfo.unlocked : save.under?.unlocked),
      day: typeof P.parisDay === "function" ? P.parisDay(nowMs) : "",
      daySent: Number(ugQuota?.sent) || 0,
      dayPerDay: Number(ugQuota?.perDay) || 10,
      dayLeft: Number(ugQuota?.left) || 0,
      readyClaimCount: ugReadyClaimCount,
      activeRunsCount: ugActiveRunsCount,
      freeBaysCount: ugFreeBaysCount
    };

    const worldObj = typeof P.world === "function" ? P.world(save) : null;
    const unlockedCap = Number(save.adv?.unlocked) || 0;
    const chapters = arr(P.data?.chapterNames)
      .map((name, i) => ({ ch: i, name: `${i + 1} · ${name}` }))
      .filter(({ ch }) => {
        if (ch > unlockedCap) return false;
        const regKey = P.data?.regions?.[P.data?.chapters?.[ch]]?.key;
        if (worldObj && regKey && typeof worldObj.regionUnlocked === "function") {
          return Boolean(worldObj.regionUnlocked(regKey));
        }
        return true;
      });

    return {
      active: Boolean(st.active),
      busy: Boolean(st.busy),
      status: String(st.status || "未启动"),
      task: String(st.task || ""),
      upWhy: String(st.upWhy61 || ""),
      session: {
        sent: Number(st.sessionSent) || 0,
        take: Number(st.sessionTake) || 0,
        candies: Number(st.sessionCandies) || 0,
        snacks: Number(st.sessionSnacks) || 0
      },
      log: arr(st.log).slice(0, 16),
      cfg: {
        snackOn: Boolean(cfg.snackOn),
        snackList: snackKeys,
        snackHold: Object.assign({}, cfg.snackHold || {}),
        snackAhead: Number(cfg.snackAhead) || 0,
        snackMax: Number(cfg.snackMax) || 0,
        snackFirst: cfg.snackFirst !== false,
        up: Boolean(cfg.up),
        upList: arr(cfg.upList).map((x) => ({
          uid: String(x?.uid ?? x),
          goal: Math.max(1, Math.min(100, Math.floor(+(x?.goal ?? cfg.upGoal) || 100)))
        })),
        upLeads: arr(cfg.upLeads).map((x) => String(x?.uid ?? x)),
        upGoal: Math.max(1, Math.min(100, Math.floor(+cfg.upGoal || 100))),
        upRoute: String(cfg.upRoute || "smart"),
        upCh: Number.isInteger(Number(cfg.upCh)) ? Number(cfg.upCh) : -1,
        upBuddy: Boolean(cfg.upBuddy),
        upWait73: Boolean(cfg.upWait73),
        upBag: Boolean(cfg.upBag),
        upRare: Boolean(cfg.upRare),
        upKeep: Number.isFinite(Number(cfg.upKeep)) ? Math.max(0, Math.floor(Number(cfg.upKeep))) : 1,
        upRareKeep: Number.isFinite(Number(cfg.upRareKeep)) ? Math.max(0, Math.floor(Number(cfg.upRareKeep))) : 3,
        upRareFrom: Number.isFinite(Number(cfg.upRareFrom)) ? Math.max(1, Math.min(100, Math.floor(Number(cfg.upRareFrom)))) : 95,
        upLimit: Number.isFinite(Number(cfg.upLimit)) ? Math.max(0, Math.floor(Number(cfg.upLimit))) : 10,
        upPolicy: String(cfg.upPolicy || "classic"),
        upBack: cfg.upBack !== false,
        upBuddyBack: cfg.upBuddyBack !== false,
        upMapBack: Boolean(cfg.upMapBack),
        upRestore: Boolean(cfg.upRestore),
        take: Boolean(cfg.take),
        send: Boolean(cfg.send),
        dress70: Boolean(cfg.dress70),
        tripCap: Math.max(0, Math.min(10, Math.floor(Number(cfg.tripCap) || 0))),
        capturePopup: Boolean(cfg.capturePopup),
        gemPopup: Boolean(cfg.gemPopup),
        stopShiny: Boolean(cfg.stopShiny)
      },
      ugAuto,
      snacks,
      snacksNext: snacksNext ? { ready: Boolean(snacksNext.ready), key: snacksNext.key || "", text: String(snacksNext.text || "") } : null,
      snacksDisabledByOrder: Boolean(root.PCG_QOL?.isActionDisabledByOrder?.("snacks", save)),
      enhancedBerry: (root.PCG_QOL && typeof root.PCG_QOL.getPref === "function")
        ? Boolean(root.PCG_QOL.getPref("enhancedBerry"))
        : (root.PCG_QOL && root.PCG_QOL.prefs && typeof root.PCG_QOL.prefs.enhancedBerry === "boolean"
          ? root.PCG_QOL.prefs.enhancedBerry
          : Boolean(P.fusion?.prefs?.enhancedBerry)),
      upPlan,
      upBackup,
      party,
      pcMons,
      chapters,
      now: nowMs
    };
  }

  async function executeAddonMethod(method, args) {
    const { P, State, Exec, save } = getAddonHandles();
    const isPilotMethod =
      method === "startPilot" ||
      method === "stopPilot" ||
      method === "getPilotConfig" ||
      method === "putPilotConfig" ||
      method === "updateUpBackup" ||
      method === "clearUpBackup" ||
      method === "previewAutoUp" ||
      method === "cancelAutoUpPreview";
    if (!P || (!isPilotMethod && (!State || !Exec))) {
      return { ok: false, error: "游戏内超级石/图鉴扩展尚未初始化" };
    }

    if (method === "getRuntime" || method === "getStatus") {
      const runtime = buildRuntimeSnapshot();
      publishRuntimeSession(Boolean(runtime && runtime.who && lastRuntimeWho !== runtime.who));
      return { ok: true, data: runtime, runtime };
    }

    if (!save) {
      return { ok: false, error: "当前游戏页尚未加载有效存档" };
    }

    switch (method) {
      case "startPinnedQueue": {
        const rawOpts = Array.isArray(args) ? args[0] : (args && typeof args === "object" ? args : {});
        const curCfg = typeof State.getCfg === "function" ? State.getCfg(save) : {};
        const hasExcl =
          Object.prototype.hasOwnProperty.call(rawOpts, "excludedTargets") ||
          Object.prototype.hasOwnProperty.call(rawOpts, "ignoredTargets");
        const excludedTargets = sanitizeTargetArray(
          hasExcl ? (rawOpts.excludedTargets ?? rawOpts.ignoredTargets) : curCfg.excludedTargets
        );
        const exclSet = new Set(excludedTargets);
        const hasPins = Object.prototype.hasOwnProperty.call(rawOpts, "pinnedTargets");
        const pinnedTargets = sanitizeTargetArray(
          hasPins ? rawOpts.pinnedTargets : curCfg.pinnedTargets
        ).filter((x) => !exclSet.has(x));

        const atomicPatch = {
          mode: "assist",
          pinnedOnly: true,
          pinnedTargets,
          excludedTargets,
          autoCooldownBurn: false,
          resumeAfterReload: true
        };
        if (typeof rawOpts.farmShinyMega === "boolean") {
          atomicPatch.farmShinyMega = rawOpts.farmShinyMega;
        }
        if (typeof rawOpts.autoRestartAfterRange === "boolean") {
          atomicPatch.autoRestartAfterRange = rawOpts.autoRestartAfterRange;
          atomicPatch.cutoffReset = rawOpts.autoRestartAfterRange;
        } else if (typeof rawOpts.cutoffReset === "boolean") {
          atomicPatch.cutoffReset = rawOpts.cutoffReset;
          atomicPatch.autoRestartAfterRange = rawOpts.cutoffReset;
        }

        // Validate at least 1 incomplete auto-farmable pinned target BEFORE touching mode or starting!
        const previewCfg = Object.assign({}, curCfg, atomicPatch);
        const nowMs = P.now ? P.now() : Date.now();
        const summary = computePinnedSummary(P, State, Exec, save, previewCfg, nowMs);
        const hasFarmable =
          pinnedTargets.length > 0 &&
          (!summary ||
            (summary.autoFarmable > 0 &&
              !summary.allCompleted &&
              summary.autoFarmable - (summary.completed || 0) > 0));
        if (!hasFarmable) {
          const runtime = buildRuntimeSnapshot();
          return {
            ok: false,
            code: "NO_FARMABLE_PINS",
            error: NO_FARMABLE_PINS_MSG,
            data: { code: "NO_FARMABLE_PINS", runtime },
            runtime
          };
        }

        const breaker = typeof State.getBreaker === "function" ? State.getBreaker(save) : null;
        if (breaker && breaker.tripped) {
          const runtime = buildRuntimeSnapshot();
          return {
            ok: false,
            error: "已触发异常熔断，请先解除熔断状态",
            data: { runtime },
            runtime
          };
        }

        const bridge = P.mdAddon && P.mdAddon.bridge ? P.mdAddon.bridge : null;
        if (bridge && typeof bridge.startPinnedQueue === "function") {
          const bRes = await bridge.startPinnedQueue(save, Object.assign({}, rawOpts, {
            pinnedTargets,
            excludedTargets
          }));
          renderLiteUi();
          publishRuntimeSession(true);
          const runtime = buildRuntimeSnapshot();
          if (!bRes || !bRes.ok) {
            return {
              ok: false,
              code: bRes && bRes.code ? bRes.code : undefined,
              error: String((bRes && bRes.error) || "未能启动置顶队列刷取"),
              data: { code: bRes && bRes.code ? bRes.code : undefined, runtime },
              runtime
            };
          }
          return {
            ok: true,
            data: { runtime, cfg: runtime ? runtime.cfg : null },
            runtime
          };
        }

        // Direct fallback when addon-bridge is absent: delegate directly to Exec.startPinnedQueue when available;
        // only perform atomic putCfg + startStandalone in the fallback path when Exec.startPinnedQueue is absent.
        if (typeof Exec.startPinnedQueue === "function") {
          const execOpts = Object.assign({}, rawOpts, { pinnedTargets, excludedTargets });
          if (typeof atomicPatch.farmShinyMega === "boolean") execOpts.farmShinyMega = atomicPatch.farmShinyMega;
          if (typeof atomicPatch.autoRestartAfterRange === "boolean") {
            execOpts.autoRestartAfterRange = atomicPatch.autoRestartAfterRange;
            execOpts.cutoffReset = atomicPatch.cutoffReset;
          }
          const eRes = await invokeExecHelper(Exec.startPinnedQueue, save, execOpts);
          if (eRes && eRes.ok === false) {
            renderLiteUi();
            publishRuntimeSession(true);
            const runtime = buildRuntimeSnapshot();
            return {
              ok: false,
              code: eRes.code,
              error: String(eRes.error || eRes.why || "未能启动置顶队列刷取"),
              data: { code: eRes.code, runtime },
              runtime
            };
          }
        } else {
          const prevMode = curCfg.mode || "off";
          const prevResume = Boolean(curCfg.resumeAfterReload);
          State.putCfg(save, atomicPatch);
          const alreadyRunning = typeof Exec.isStandaloneRunning === "function" && Exec.isStandaloneRunning();
          const started = alreadyRunning || (typeof Exec.startStandalone === "function" ? Exec.startStandalone(save) : false);
          if (!started) {
            if (prevMode !== "assist") {
              State.putCfg(save, { mode: prevMode, resumeAfterReload: prevResume });
            }
            renderLiteUi();
            publishRuntimeSession(true);
            const runtime = buildRuntimeSnapshot();
            return {
              ok: false,
              error: (State.session && State.session.status) || "未能启动置顶队列刷取",
              data: { runtime },
              runtime
            };
          }
          if (typeof Exec.runOnceNow === "function") {
            await Exec.runOnceNow(save);
          }
        }

        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: true,
          data: { runtime, cfg: runtime ? runtime.cfg : null },
          runtime
        };
      }

      case "stopPinnedQueue": {
        const rawOpts = Array.isArray(args) ? args[0] : (args && typeof args === "object" ? args : {});
        const reason = typeof rawOpts.reason === "string" && rawOpts.reason.trim() ? rawOpts.reason.trim() : "";
        const wantRestore = rawOpts.restoreSnapshot === true;

        if (typeof Exec.stopPinnedQueue === "function") {
          await invokeExecHelper(Exec.stopPinnedQueue, save, {
            restoreSnapshot: wantRestore,
            reason
          });
        } else {
          if (typeof Exec.stopStandalone === "function") {
            Exec.stopStandalone({ persistOff: true, pause: false, reason });
          }
          State.putCfg(save, { mode: "off", resumeAfterReload: false });
        }

        // Defensively guarantee mode === 'off' and resumeAfterReload === false persisted
        const afterCfg = typeof State.getCfg === "function" ? State.getCfg(save) : null;
        if (afterCfg && (afterCfg.mode !== "off" || afterCfg.resumeAfterReload !== false)) {
          State.putCfg(save, { mode: "off", resumeAfterReload: false });
        }

        let restored = null;
        if (wantRestore && typeof Exec.requestRestoreSnapshot === "function") {
          const snap = typeof State.getSnapshot === "function" ? State.getSnapshot(save) : null;
          if (snap) {
            restored = await Exec.requestRestoreSnapshot(save);
          }
        }

        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: true,
          restored: restored || undefined,
          data: { runtime, cfg: runtime ? runtime.cfg : null, restored: restored || undefined },
          runtime
        };
      }

      case "syncPinnedTargets": {
        const rawOpts = Array.isArray(args) ? args[0] : (args && typeof args === "object" ? args : {});
        const curCfg = typeof State.getCfg === "function" ? State.getCfg(save) : {};
        const hasExcl =
          Object.prototype.hasOwnProperty.call(rawOpts, "excludedTargets") ||
          Object.prototype.hasOwnProperty.call(rawOpts, "ignoredTargets");
        const excludedTargets = sanitizeTargetArray(
          hasExcl ? (rawOpts.excludedTargets ?? rawOpts.ignoredTargets) : curCfg.excludedTargets
        );
        const exclSet = new Set(excludedTargets);
        const hasPins = Object.prototype.hasOwnProperty.call(rawOpts, "pinnedTargets");
        const pinnedTargets = sanitizeTargetArray(
          hasPins ? rawOpts.pinnedTargets : curCfg.pinnedTargets
        ).filter((x) => !exclSet.has(x));

        const bridge = P.mdAddon && P.mdAddon.bridge ? P.mdAddon.bridge : null;
        let execSyncRes = null;
        let usedExecSync = false;
        if (bridge && typeof bridge.syncPinnedTargets === "function") {
          const bRes = bridge.syncPinnedTargets(save, { pinnedTargets, excludedTargets, retick: false });
          usedExecSync = Boolean(bRes && (bRes.usedExecSync || bRes.execResult));
          execSyncRes = bRes && bRes.execResult ? await Promise.resolve(bRes.execResult) : null;
        } else if (typeof Exec.syncPinnedTargets === "function") {
          usedExecSync = true;
          execSyncRes = await Promise.resolve(invokeExecHelper(Exec.syncPinnedTargets, save, { pinnedTargets, excludedTargets }));
        } else {
          // Update ONLY pinnedTargets & excludedTargets without changing mode or resumeAfterReload
          State.putCfg(save, { pinnedTargets, excludedTargets });
        }

        // If mode === 'assist' and standalone is active, trigger immediate live re-evaluation
        // ONLY when Exec.syncPinnedTargets was NOT called or explicitly returned { ticked: false }
        // (Exec.syncPinnedTargets already runs await standaloneTick() internally).
        const afterCfg = typeof State.getCfg === "function" ? State.getCfg(save) : null;
        const standaloneRunning = Boolean(
          typeof Exec.isStandaloneRunning === "function" && Exec.isStandaloneRunning()
        );
        const standaloneBusyNow = Boolean(
          typeof Exec.isStandaloneBusy === "function" && Exec.isStandaloneBusy()
        );
        const needFallbackTick = !usedExecSync || Boolean(execSyncRes && execSyncRes.ticked === false);
        if (
          afterCfg &&
          afterCfg.mode === "assist" &&
          standaloneRunning &&
          !standaloneBusyNow &&
          needFallbackTick &&
          typeof Exec.runOnceNow === "function"
        ) {
          await Exec.runOnceNow(save);
        }

        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: true,
          data: { runtime, cfg: runtime ? runtime.cfg : null },
          runtime
        };
      }

      case "setMode": {
        const mode =
          typeof args === "string"
            ? args
            : Array.isArray(args)
              ? args[0]
              : args && typeof args === "object"
                ? args.mode
                : "";
        if (!State.MODES.includes(mode)) {
          return { ok: false, error: `无效模式：${String(mode)}` };
        }
        if (mode === "assist" && args && typeof args === "object" && args.confirmed === false) {
          return { ok: false, error: "开启自动挂机接管前需用户明确确认" };
        }
        const nextCfg = State.setMode(save, mode);
        if (mode === "assist" && typeof State.pushLog === "function") {
          State.pushLog("已通过伴侣侧边栏确认开启自动挂机接管");
        }
        const hasJobNow = hasRunnableConfigJob(State, Exec, save, nextCfg);
        if (nextCfg.mode === "assist" && hasJobNow) {
          if (typeof Exec.startStandalone === "function") {
            Exec.startStandalone(save);
          }
        } else if (nextCfg.mode !== "assist" && typeof Exec.stopStandalone === "function") {
          Exec.stopStandalone();
        }
        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: true,
          data: {
            mode: nextCfg.mode,
            cfg: nextCfg,
            runtime
          },
          runtime
        };
      }

      case "putCfg": {
        const patch = Array.isArray(args) ? args[0] : args;
        if (!patch || typeof patch !== "object") {
          return { ok: false, error: "缺少配置补丁参数" };
        }
        const farmKeys = ["autoSpot", "autoMegaRaid", "autoWildMega", "autoRareDex", "autoCooldownBurn", "autoRoute"];
        const effectivePatch = Object.assign({}, patch);
        const curCfg = typeof State.getCfg === "function" ? State.getCfg(save) : {};
        const wasPaused = Boolean(State.session && State.session.paused);
        const prevAnyFarmOn = farmKeys.some((k) => Boolean(curCfg[k]));
        const turnedOnAnyFarm = farmKeys.some((k) => effectivePatch[k] === true && !curCfg[k]);
        const preview = Object.assign({}, curCfg, effectivePatch);
        const pinnedOnlyNext = isCfgPinnedOnly(State, preview);
        if (pinnedOnlyNext) {
          effectivePatch.autoCooldownBurn = false;
        }
        const explicitResume =
          effectivePatch.resumeAfterReload === true ||
          (effectivePatch.mode === "assist" && curCfg.mode !== "assist") ||
          (!pinnedOnlyNext && turnedOnAnyFarm && !prevAnyFarmOn);
        if (!Object.prototype.hasOwnProperty.call(effectivePatch, "resumeAfterReload")) {
          const anyFarmOn = farmKeys.some((k) => Boolean(preview[k]));
          const touchedFarm = farmKeys.some((k) => Object.prototype.hasOwnProperty.call(effectivePatch, k));
          if (pinnedOnlyNext) {
            if (effectivePatch.mode === "assist") {
              effectivePatch.resumeAfterReload = true;
            } else if (effectivePatch.mode && effectivePatch.mode !== "assist") {
              effectivePatch.resumeAfterReload = false;
            }
          } else {
            const targetMode = effectivePatch.mode || (anyFarmOn && touchedFarm ? "assist" : curCfg.mode);
            if (targetMode === "assist" && anyFarmOn) {
              if (!wasPaused || explicitResume) {
                effectivePatch.resumeAfterReload = true;
              }
            } else if ((touchedFarm && !anyFarmOn) || (effectivePatch.mode && effectivePatch.mode !== "assist")) {
              effectivePatch.resumeAfterReload = false;
            }
          }
        }
        const nextCfg = State.putCfg(save, effectivePatch);
        const hasJobNow = hasRunnableConfigJob(State, Exec, save, nextCfg);
        if (nextCfg.mode === "assist" && hasJobNow) {
          if ((!wasPaused || explicitResume) && typeof Exec.startStandalone === "function") {
            Exec.startStandalone(save);
          }
        } else if ((nextCfg.mode !== "assist" || !hasJobNow) && typeof Exec.stopStandalone === "function") {
          Exec.stopStandalone();
        }
        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: true,
          data: {
            mode: nextCfg.mode,
            cfg: nextCfg,
            runtime
          },
          runtime
        };
      }

      case "enqueueAutoUp": {
        const rawOpts = Array.isArray(args) ? args[0] : args;
        const opts = rawOpts && typeof rawOpts === "object" ? Object.assign({}, rawOpts) : {};
        // Support optional region filter (e.g. from Side Panel 721 Dex pane)
        if (opts.region && opts.region !== "all" && !Array.isArray(opts.uids)) {
          const Planner = root.MegaDexPlanner;
          if (Planner && typeof Planner.evaluateDex === "function") {
            const dex = Planner.evaluateDex(save, Exec.buildPlannerContext ? Exec.buildPlannerContext(save) : {});
            const needList = Array.isArray(dex && dex.missing && dex.missing.needXpEvo) ? dex.missing.needXpEvo : [];
            opts.uids = needList
              .filter((e) => e && e.region === opts.region && e.uid)
              .map((e) => String(e.uid));
          }
        }
        const res = Exec.enqueueEvoBatchToAutoUp(save, opts);
        if (res && Array.isArray(res.added) && res.added.length > 0 && P.ui && P.ui.el && typeof P.ui.toast === "function") {
          P.ui.toast({
            key: "md-enq",
            kind: "ok",
            title: "已推入 " + res.added.length + " 只到 Auto-up",
            text: "当前 Auto-up 队列共 " + res.total + " 只（跳过已存在 " + res.skipped + " 只）。",
            ttl: 6000
          });
        }
        renderLiteUi();
        publishRuntimeSession(true);
        return {
          ok: !res || !res.error,
          data: {
            added: (res && res.added) || [],
            skipped: (res && res.skipped) || 0,
            total: (res && res.total) || 0
          },
          error: res && res.error ? String(res.error) : undefined
        };
      }

      case "togglePin": {
        const key = extractTargetKey(args);
        if (!key) return { ok: false, error: "缺少目标键 targetKey" };
        const nextCfg = State.togglePin(save, key);
        renderLiteUi();
        return {
          ok: true,
          data: {
            mode: nextCfg.mode,
            cfg: nextCfg,
            pinned: nextCfg.pinnedTargets.includes(key)
          }
        };
      }

      case "toggleExclude": {
        const key = extractTargetKey(args);
        if (!key) return { ok: false, error: "缺少目标键 targetKey" };
        const nextCfg = State.toggleExclude(save, key);
        renderLiteUi();
        return {
          ok: true,
          data: {
            mode: nextCfg.mode,
            cfg: nextCfg,
            excluded: nextCfg.excludedTargets.includes(key)
          }
        };
      }

      case "resetBreaker": {
        const breaker = State.resetBreaker(save);
        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: true,
          data: {
            breaker,
            runtime
          },
          runtime
        };
      }

      case "restoreSnapshot": {
        const res = await Exec.requestRestoreSnapshot(save);
        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: Boolean(res && res.ok),
          data: Object.assign({}, res || {}, { runtime }),
          runtime,
          error: res && res.ok ? undefined : String((res && res.why) || "暂无法还原快照")
        };
      }

      case "clearSnapshot": {
        State.clearSnapshot(save);
        if (State.session) State.session.pendingRestore = false;
        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: true,
          data: { runtime },
          runtime
        };
      }

      case "updateSnapshot": {
        if (typeof State.updateSnapshot !== "function") {
          return { ok: false, error: "当前版本不支持更新原队快照" };
        }
        State.updateSnapshot(save);
        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: true,
          data: { snapshot: runtime ? runtime.snapshot : null, runtime },
          runtime
        };
      }

      case "updateUpBackup": {
        if (!P.autoUp || typeof P.autoUp.updateBackup !== "function") {
          return { ok: false, error: "Auto-up 快照更新接口未就绪" };
        }
        P.autoUp.updateBackup(save, P.pilot && P.pilot.state);
        renderLiteUi();
        publishRuntimeSession(true);
        const pilot = buildPilotConfigSnapshot(P, save);
        const runtime = buildRuntimeSnapshot();
        return { ok: true, data: pilot, pilot, runtime };
      }

      case "clearUpBackup": {
        if (!P.autoUp || typeof P.autoUp.clearBackup !== "function") {
          return { ok: false, error: "Auto-up 快照清除接口未就绪" };
        }
        P.autoUp.clearBackup(save, P.pilot && P.pilot.state);
        renderLiteUi();
        publishRuntimeSession(true);
        const pilot = buildPilotConfigSnapshot(P, save);
        const runtime = buildRuntimeSnapshot();
        return { ok: true, data: pilot, pilot, runtime };
      }

      case "startPilot": {
        if (!P.pilot || typeof P.pilot.start !== "function") {
          return { ok: false, error: "自动调度器未就绪" };
        }
        await P.pilot.start();
        renderLiteUi();
        publishRuntimeSession(true);
        const active = Boolean(P.pilot.state && P.pilot.state.active);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: active,
          data: runtime,
          runtime,
          error: active ? undefined : String((P.pilot.state && P.pilot.state.status) || "调度器未能启动")
        };
      }

      case "stopPilot": {
        if (P.pilot && typeof P.pilot.halt === "function") {
          P.pilot.halt();
        }
        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: true,
          data: runtime,
          runtime,
          pilot: buildPilotConfigSnapshot(P, save)
        };
      }

      case "getPilotConfig": {
        if (!P.pilot || typeof P.pilot.load !== "function") {
          return { ok: false, error: "自动调度器未就绪" };
        }
        if (P.store && P.store.isReady === false && P.store.ready && typeof P.store.ready.then === "function") {
          await P.store.ready;
        }
        const pilot = buildPilotConfigSnapshot(P, save);
        const runtime = buildRuntimeSnapshot();
        return { ok: true, data: pilot, pilot, runtime };
      }

      case "putPilotConfig": {
        if (!P.pilot || typeof P.pilot.load !== "function" || typeof P.pilot.put !== "function") {
          return { ok: false, error: "自动调度器未就绪" };
        }
        if (P.store && P.store.isReady === false && P.store.ready && typeof P.store.ready.then === "function") {
          await P.store.ready;
        }
        const raw = Array.isArray(args) ? args[0] : (args && typeof args === "object" ? args : {});
        const patch = raw.patch && typeof raw.patch === "object" ? raw.patch : raw;
        const cur = P.pilot.load(save);
        const arr = (x) => (Array.isArray(x) ? x : []);
        const clamp = (v, lo, hi, def) => {
          const n = Math.floor(Number(v));
          return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def;
        };

        if (raw.clearSnackFault && P.pilot.state && P.pilot.state.snackFault) {
          if (typeof raw.clearSnackFault === "string") delete P.pilot.state.snackFault[raw.clearSnackFault];
          else P.pilot.state.snackFault = {};
        }

        const boolKeys = [
          "snackOn", "snackFirst", "up", "upBuddy", "upWait73", "upBag", "upRare",
          "upBack", "upBuddyBack", "upMapBack", "upRestore", "take", "send", "dress70",
          "capturePopup", "gemPopup", "stopShiny"
        ];
        for (const k of boolKeys) {
          if (Object.prototype.hasOwnProperty.call(patch, k)) {
            P.pilot.put(k, Boolean(patch[k]));
          }
        }
        if (Object.prototype.hasOwnProperty.call(patch, "tripCap")) {
          P.pilot.put("tripCap", clamp(patch.tripCap, 0, 10, 0));
        }
        if (Object.prototype.hasOwnProperty.call(patch, "cadence81") && P.planner && typeof P.planner.setConfig === "function") {
          const cad = String(patch.cadence81 || "free");
          if (["free", "smart", "together"].includes(cad)) {
            P.planner.setConfig({ cadence81: cad });
          }
        }
        if (Object.prototype.hasOwnProperty.call(patch, "snackAhead")) {
          const v = Number(patch.snackAhead);
          P.pilot.put("snackAhead", [0, 1, 2, 5, 10].includes(v) ? v : 0);
        }
        if (Object.prototype.hasOwnProperty.call(patch, "snackMax")) {
          P.pilot.put("snackMax", clamp(patch.snackMax, 0, 9999, 0));
        }
        if (Object.prototype.hasOwnProperty.call(patch, "snackHold") && patch.snackHold && typeof patch.snackHold === "object") {
          const nextHold = Object.assign({}, cur.snackHold || {});
          for (const [bk, bv] of Object.entries(patch.snackHold)) {
            if (!P.snacks || typeof P.snacks.known !== "function" || P.snacks.known(bk)) {
              nextHold[bk] = clamp(bv, 0, 9999, 0);
            }
          }
          P.pilot.put("snackHold", nextHold);
        }
        if (Object.prototype.hasOwnProperty.call(patch, "snackList") && Array.isArray(patch.snackList)) {
          const normalized = P.snacks && typeof P.snacks.normalizeList === "function"
            ? P.snacks.normalizeList({ snackList: patch.snackList })
            : (P.snacks && typeof P.snacks.selection === "function" ? P.snacks.selection({ snackList: patch.snackList }) : patch.snackList);
          P.pilot.put("snackList", normalized);
        }
        if (Object.prototype.hasOwnProperty.call(patch, "upGoal")) {
          P.pilot.put("upGoal", clamp(patch.upGoal, 1, 100, 100));
        }
        if (Object.prototype.hasOwnProperty.call(patch, "upRoute")) {
          const r = String(patch.upRoute || "smart");
          P.pilot.put("upRoute", ["smart", "current", "fixed"].includes(r) ? r : "smart");
        }
        if (Object.prototype.hasOwnProperty.call(patch, "upCh")) {
          P.pilot.put("upCh", clamp(patch.upCh, -1, 999, -1));
        }
        if (Object.prototype.hasOwnProperty.call(patch, "upKeep")) {
          P.pilot.put("upKeep", clamp(patch.upKeep, 0, 9999, 1));
        }
        if (Object.prototype.hasOwnProperty.call(patch, "upRareKeep")) {
          P.pilot.put("upRareKeep", clamp(patch.upRareKeep, 0, 9999, 3));
        }
        if (Object.prototype.hasOwnProperty.call(patch, "upRareFrom")) {
          P.pilot.put("upRareFrom", clamp(patch.upRareFrom, 1, 100, 95));
        }
        if (Object.prototype.hasOwnProperty.call(patch, "upLimit")) {
          P.pilot.put("upLimit", clamp(patch.upLimit, 0, 999, 10));
        }
        if (Object.prototype.hasOwnProperty.call(patch, "upLeads") && Array.isArray(patch.upLeads)) {
          const seen = new Set();
          const leads = [];
          const combineMap = P.rotation && typeof P.rotation.combine === "function" ? P.rotation.combine(save) : null;
          for (const rawUid of patch.upLeads) {
            const uid = String(rawUid?.uid ?? rawUid ?? "").trim();
            if (!uid || seen.has(uid) || leads.length >= 2) continue;
            if (combineMap && P.autoUp && typeof P.autoUp.conflict === "function") {
              const m = combineMap.get(uid);
              if (m && leads.some((lu) => P.autoUp.conflict(m, combineMap.get(lu)))) continue;
            }
            seen.add(uid);
            leads.push(uid);
          }
          P.pilot.put("upLeads", leads);
          // Ensure leads are not duplicated in upList
          if (!Object.prototype.hasOwnProperty.call(patch, "upList")) {
            const leadSet = new Set(leads);
            const filteredUp = arr(P.pilot.load(save).upList).filter((x) => !leadSet.has(String(x?.uid ?? x)));
            if (filteredUp.length !== arr(P.pilot.load(save).upList).length) {
              P.pilot.put("upList", filteredUp);
            }
          }
        }
        if (Object.prototype.hasOwnProperty.call(patch, "upList") && Array.isArray(patch.upList)) {
          const leadSet = new Set(arr(P.pilot.load(save).upLeads).map((x) => String(x?.uid ?? x)));
          const seen = new Set();
          const defGoal = clamp(P.pilot.load(save).upGoal, 1, 100, 100);
          const nextList = [];
          for (const entry of patch.upList) {
            const uid = String(entry?.uid ?? entry ?? "").trim();
            if (!uid || seen.has(uid) || leadSet.has(uid)) continue;
            seen.add(uid);
            nextList.push({ uid, goal: clamp(entry?.goal ?? defGoal, 1, 100, defGoal) });
          }
          P.pilot.put("upList", nextList);
        }

        let startError = "";
        if (raw.autoStart === true && !P.pilot.state.active && typeof P.pilot.start === "function") {
          try {
            await P.pilot.start();
            if (!P.pilot.state.active) {
              startError = String(P.pilot.state.status || "调度器未能启动");
            }
          } catch (err) {
            startError = String((err && err.message) || err);
          }
        }

        renderLiteUi();
        publishRuntimeSession(true);
        const pilot = buildPilotConfigSnapshot(P, save);
        const runtime = buildRuntimeSnapshot();
        return { ok: true, data: pilot, pilot, runtime, startError };
      }

      case "previewAutoUp": {
        if (!P.pilot || !P.autoUp || typeof P.autoUp.plan !== "function") {
          return { ok: false, error: "Auto-up 试算模块未就绪" };
        }
        const cfg = P.pilot.load(save);
        try {
          await P.autoUp.plan(save, cfg, true);
        } catch (err) {
          const pilot = buildPilotConfigSnapshot(P, save);
          return { ok: false, error: String((err && err.message) || err), data: pilot, pilot, runtime: buildRuntimeSnapshot() };
        }
        renderLiteUi();
        const pilot = buildPilotConfigSnapshot(P, save);
        return { ok: true, data: pilot, pilot, runtime: buildRuntimeSnapshot() };
      }

      case "cancelAutoUpPreview": {
        if (P.autoUp && typeof P.autoUp.invalidate === "function") {
          P.autoUp.invalidate();
        }
        renderLiteUi();
        const pilot = buildPilotConfigSnapshot(P, save);
        return { ok: true, data: pilot, pilot, runtime: buildRuntimeSnapshot() };
      }

      case "startStandalone":
      case "resumeStandalone": {
        if (typeof Exec.startStandalone !== "function") {
          return { ok: false, error: "独立自动刷取引擎未就绪" };
        }
        const started = Exec.startStandalone(save);
        if (!started) {
          const cfg = typeof State.getCfg === "function" ? State.getCfg(save) : null;
          const breaker = typeof State.getBreaker === "function" ? State.getBreaker(save) : null;
          const reason =
            (breaker && breaker.tripped && "已触发异常熔断，请先解除熔断状态") ||
            (cfg && cfg.mode !== "assist" && "请先启动置顶队列或开启自动刷取模式") ||
            (State.session && State.session.status) ||
            "未能启动自动挂机刷取，请检查置顶队列配置";
          renderLiteUi();
          publishRuntimeSession(true);
          const rt = buildRuntimeSnapshot();
          return {
            ok: false,
            error: reason,
            data: Object.assign({}, rt || {}, { note: reason }),
            runtime: rt
          };
        }
        let stepRes = null;
        if (typeof Exec.runOnceNow === "function") {
          stepRes = await Exec.runOnceNow(save);
        }
        renderLiteUi();
        publishRuntimeSession(true);
        const rt = buildRuntimeSnapshot();
        const stepNote = (stepRes && (stepRes.why || stepRes.note)) || "";
        return {
          ok: true,
          data: Object.assign({}, rt || {}, stepNote ? { note: stepNote } : {}),
          runtime: rt
        };
      }

      case "stopStandalone":
      case "pauseStandalone": {
        const firstArg = Array.isArray(args) ? args[0] : args;
        const rawOpts = firstArg && typeof firstArg === "object" ? firstArg : {};
        const persistOff = rawOpts.persistOff === true;
        const isPause = !persistOff && (method === "pauseStandalone" || rawOpts.pause !== false);
        const reason = typeof rawOpts.reason === "string" && rawOpts.reason.trim() ? rawOpts.reason.trim() : "";
        if (typeof Exec.stopStandalone === "function") {
          const stopOpts = {
            save,
            persistOff,
            pause: isPause
          };
          if (reason) stopOpts.reason = reason;
          Exec.stopStandalone(stopOpts);
        }
        // Defensively persist mode:'off' + resumeAfterReload:false (when persistOff) or resumeAfterReload:false (on pause)
        // so stopping/pausing + refreshing the page NEVER resurrects farming!
        if (typeof State.putCfg === "function") {
          const cur = typeof State.getCfg === "function" ? State.getCfg(save) : null;
          if (persistOff) {
            if (!cur || cur.mode !== "off" || cur.resumeAfterReload !== false) {
              State.putCfg(save, { mode: "off", resumeAfterReload: false });
            }
          } else if (cur && cur.resumeAfterReload !== false) {
            State.putCfg(save, { resumeAfterReload: false });
          }
        }
        renderLiteUi();
        publishRuntimeSession(true);
        const runtime = buildRuntimeSnapshot();
        return {
          ok: true,
          data: runtime,
          runtime
        };
      }

      case "runOnceNow": {
        if (typeof Exec.runOnceNow !== "function") {
          return { ok: false, error: "独立单步执行引擎未就绪" };
        }
        const res = await Exec.runOnceNow(save);
        renderLiteUi();
        publishRuntimeSession(true);
        const ok = Boolean(res && res.ok !== false);
        const note = (res && (res.why || res.note)) || (State.session && State.session.status) || "";
        const runtime = buildRuntimeSnapshot();
        return {
          ok,
          error: ok ? undefined : String(note || "本次未执行自动操作"),
          data: {
            result: res !== undefined ? res : null,
            note,
            runtime
          },
          runtime
        };
      }

      default:
        return { ok: false, error: `不支持的扩展操作：${String(method)}` };
    }
  }

  // ---------- Shared Theme, Clamping & Pointer-Event Drag Helpers ----------
  function isLightTheme() {
    try {
      const docEl = typeof document !== "undefined" ? document.documentElement : null;
      if (!docEl || typeof docEl.getAttribute !== "function") return false;
      const t = String(docEl.getAttribute("data-theme") || "").toLowerCase();
      return t === "light" || t === "jour";
    } catch (err) {
      return false;
    }
  }

  function syncHostTheme(host) {
    if (!host || typeof host.setAttribute !== "function") return;
    const next = isLightTheme() ? "light" : "dark";
    if (typeof host.getAttribute !== "function" || host.getAttribute("data-theme") !== next) {
      host.setAttribute("data-theme", next);
    }
  }

  function syncAllHostThemes() {
    syncHostTheme(hudHost);
    syncHostTheme(jumpHost);
  }

  function getViewportSize() {
    const w =
      (typeof root.innerWidth === "number" && root.innerWidth > 0 ? root.innerWidth : 0) ||
      (typeof document !== "undefined" && document.documentElement && document.documentElement.clientWidth) ||
      1280;
    const h =
      (typeof root.innerHeight === "number" && root.innerHeight > 0 ? root.innerHeight : 0) ||
      (typeof document !== "undefined" && document.documentElement && document.documentElement.clientHeight) ||
      720;
    return { width: w, height: h };
  }

  function clampPosition(left, top, elWidth, elHeight) {
    const vp = getViewportSize();
    const w = Math.max(24, Number(elWidth) || 0);
    const h = Math.max(24, Number(elHeight) || 0);
    const maxLeft = Math.max(VIEWPORT_MARGIN, vp.width - w - VIEWPORT_MARGIN);
    const maxTop = Math.max(VIEWPORT_MARGIN, vp.height - h - VIEWPORT_MARGIN);
    const clampedLeft = Math.min(maxLeft, Math.max(VIEWPORT_MARGIN, Math.round(Number(left) || VIEWPORT_MARGIN)));
    const clampedTop = Math.min(maxTop, Math.max(VIEWPORT_MARGIN, Math.round(Number(top) || VIEWPORT_MARGIN)));
    return { left: clampedLeft, top: clampedTop };
  }

  function measureHostSize(host, fallbackW, fallbackH) {
    let w = fallbackW || 180;
    let h = fallbackH || 40;
    try {
      if (host && typeof host.getBoundingClientRect === "function") {
        const rect = host.getBoundingClientRect();
        if (rect && rect.width > 0) w = rect.width;
        if (rect && rect.height > 0) h = rect.height;
      }
    } catch (err) {
      // Use fallback dimensions
    }
    return { width: w, height: h };
  }

  function applySavedHostPosition(host, posStorageKey, fallbackW, fallbackH) {
    if (!host || !host.style) return false;
    const saved = readSavedPos(posStorageKey);
    if (!saved) return false;
    const sz = measureHostSize(host, fallbackW, fallbackH);
    const clamped = clampPosition(saved.left, saved.top, sz.width, sz.height);
    host.style.left = clamped.left + "px";
    host.style.top = clamped.top + "px";
    host.style.right = "auto";
    host.style.bottom = "auto";
    return true;
  }

  function attachFloatingDrag(host, handleEl, posStorageKey, options) {
    const opts = options && typeof options === "object" ? options : {};
    const fallbackW = opts.fallbackW || 180;
    const fallbackH = opts.fallbackH || 40;

    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;
    let hostW = fallbackW;
    let hostH = fallbackH;
    let isDragging = false;
    let suppressClickUntil = 0;
    let lastPos = null;

    function stopTracking() {
      if (typeof root.removeEventListener === "function") {
        root.removeEventListener("pointermove", onPointerMove);
        root.removeEventListener("pointerup", onPointerUp);
        root.removeEventListener("pointercancel", onPointerUp);
      }
    }

    function onPointerDown(ev) {
      if (!checkContextAlive()) return;
      if (!ev) return;
      if (typeof ev.button === "number" && ev.button !== 0) return;

      pointerId = ev.pointerId != null ? ev.pointerId : 1;
      startX = Number(ev.clientX) || 0;
      startY = Number(ev.clientY) || 0;

      const vp = getViewportSize();
      let rect = null;
      try {
        rect = typeof host.getBoundingClientRect === "function" ? host.getBoundingClientRect() : null;
      } catch (err) {
        rect = null;
      }
      hostW = rect && rect.width > 0 ? rect.width : fallbackW;
      hostH = rect && rect.height > 0 ? rect.height : fallbackH;
      originLeft =
        rect && Number.isFinite(rect.left) && (rect.width > 0 || rect.left !== 0)
          ? rect.left
          : Number.parseFloat(host.style && host.style.left) || 14;
      originTop =
        rect && Number.isFinite(rect.top) && (rect.height > 0 || rect.top !== 0)
          ? rect.top
          : Number.parseFloat(host.style && host.style.top) || Math.max(VIEWPORT_MARGIN, vp.height - hostH - 14);
      isDragging = false;
      lastPos = null;

      if (typeof root.addEventListener === "function") {
        root.addEventListener("pointermove", onPointerMove);
        root.addEventListener("pointerup", onPointerUp);
        root.addEventListener("pointercancel", onPointerUp);
      }
    }

    function onPointerMove(ev) {
      if (pointerId === null || !ev) return;
      if (ev.pointerId != null && ev.pointerId !== pointerId) return;
      const curX = Number(ev.clientX) || 0;
      const curY = Number(ev.clientY) || 0;
      const dx = curX - startX;
      const dy = curY - startY;

      if (!isDragging) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        isDragging = true;
        if (typeof host.setAttribute === "function") host.setAttribute("data-dragging", "1");
        if (handleEl && handleEl.classList) handleEl.classList.add("is-dragging");
        try {
          if (handleEl && typeof handleEl.setPointerCapture === "function") {
            handleEl.setPointerCapture(pointerId);
          }
        } catch (err) {
          // Ignore pointer capture errors
        }
      }

      if (typeof ev.preventDefault === "function") ev.preventDefault();
      const clamped = clampPosition(originLeft + dx, originTop + dy, hostW, hostH);
      if (host.style) {
        host.style.left = clamped.left + "px";
        host.style.top = clamped.top + "px";
        host.style.right = "auto";
        host.style.bottom = "auto";
      }
      lastPos = clamped;
    }

    function onPointerUp(ev) {
      if (pointerId === null) return;
      if (ev && ev.pointerId != null && ev.pointerId !== pointerId) return;
      stopTracking();
      if (isDragging) {
        suppressClickUntil = Date.now() + 260;
        if (typeof host.removeAttribute === "function") host.removeAttribute("data-dragging");
        if (handleEl && handleEl.classList) handleEl.classList.remove("is-dragging");
        try {
          if (handleEl && typeof handleEl.releasePointerCapture === "function") {
            handleEl.releasePointerCapture(pointerId);
          }
        } catch (err) {
          // Ignore pointer capture release errors
        }
        if (lastPos) {
          writeSavedPos(posStorageKey, lastPos.left, lastPos.top);
          if (typeof opts.onDragged === "function") opts.onDragged(lastPos);
        }
      }
      pointerId = null;
      isDragging = false;
      lastPos = null;
    }

    function onClickCapture(ev) {
      if (Date.now() < suppressClickUntil) {
        if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
        if (ev && typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      }
    }

    if (handleEl && typeof handleEl.addEventListener === "function") {
      handleEl.addEventListener("pointerdown", onPointerDown);
      handleEl.addEventListener("click", onClickCapture, true);
    }
    if (host && host !== handleEl && typeof host.addEventListener === "function") {
      host.addEventListener("click", onClickCapture, true);
    }

    return {
      clampToViewport() {
        return applySavedHostPosition(host, posStorageKey, fallbackW, fallbackH);
      },
      destroy() {
        stopTracking();
        if (handleEl && typeof handleEl.removeEventListener === "function") {
          handleEl.removeEventListener("pointerdown", onPointerDown);
          handleEl.removeEventListener("click", onClickCapture, true);
        }
        if (host && host !== handleEl && typeof host.removeEventListener === "function") {
          host.removeEventListener("click", onClickCapture, true);
        }
      }
    };
  }

  function dedupeElementsById(id, keepEl) {
    if (typeof document === "undefined") return;
    try {
      if (typeof document.querySelectorAll === "function") {
        const all = document.querySelectorAll("#" + id);
        for (let i = 0; i < all.length; i++) {
          const el = all[i];
          if (el && el !== keepEl && el.parentNode) {
            el.parentNode.removeChild(el);
          }
        }
        return;
      }
      const existing = typeof document.getElementById === "function" ? document.getElementById(id) : null;
      if (existing && existing !== keepEl && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
    } catch (err) {
      // Ignore DOM query errors
    }
  }

  // ---------- Optional Shadow-DOM Mini HUD (Strictly OFF by default; defaults collapsed when enabled) ----------
  function removeHud() {
    if (hintTimeout) {
      clearTimeout(hintTimeout);
      hintTimeout = null;
    }
    if (hudDragCtrl) {
      hudDragCtrl.destroy();
      hudDragCtrl = null;
    }
    if (hudHost && hudHost.parentNode) {
      hudHost.parentNode.removeChild(hudHost);
    }
    hudHost = null;
    hudShadow = null;
    updateJumpDefaultOffset();
  }

  function applyHudCollapsedState() {
    if (!hudShadow || !hudHost) return;
    const pill = hudShadow.querySelector(".pill");
    const body = hudShadow.querySelector(".body");
    const openBtn = hudShadow.querySelector(".open-btn");
    const toggleBtn = hudShadow.querySelector(".toggle-btn");
    const hint = hudShadow.querySelector(".hint");
    if (pill && pill.classList) {
      pill.classList.toggle("is-collapsed", hudCollapsed);
    }
    if (body) body.hidden = hudCollapsed;
    if (openBtn) openBtn.hidden = hudCollapsed;
    if (hint && hudCollapsed) hint.hidden = true;
    if (toggleBtn) {
      toggleBtn.textContent = hudCollapsed ? "展开" : "收起";
      toggleBtn.title = hudCollapsed ? "展开悬浮同步详情" : "收起为紧凑悬浮标签";
      if (typeof toggleBtn.setAttribute === "function") {
        toggleBtn.setAttribute("aria-expanded", String(!hudCollapsed));
      }
    }
    if (hudDragCtrl) {
      hudDragCtrl.clampToViewport();
    }
  }

  function ensureHudMounted() {
    if (!checkContextAlive()) return null;
    if (!hudEnabled) {
      removeHud();
      return null;
    }
    if (hudHost && hudShadow) {
      dedupeElementsById(HUD_HOST_ID, hudHost);
      syncHostTheme(hudHost);
      return hudShadow;
    }
    dedupeElementsById(HUD_HOST_ID, null);

    const mountRoot = document.body || document.documentElement;
    if (!mountRoot) return null;

    hudCollapsed = readCollapsedPref(HUD_COLLAPSED_KEY);

    const host = document.createElement("div");
    host.id = HUD_HOST_ID;
    host.setAttribute("data-pcg-companion", "readonly-hud");
    host.setAttribute("data-pcg-sync-gen", MY_GEN);
    syncHostTheme(host);
    const shadow = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = [
      ":host{all:initial;position:fixed;left:14px;bottom:max(14px,env(safe-area-inset-bottom));right:auto;top:auto;z-index:2147483000;font-family:'Plus Jakarta Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',-apple-system,sans-serif;color-scheme:dark;--hud-bg:rgba(18,24,38,0.95);--hud-border:rgba(148,163,184,0.32);--hud-shadow:0 10px 26px rgba(2,6,23,0.5),0 2px 8px rgba(2,6,23,0.28);--hud-text:#f1f5f9;--hud-sub:#cbd5e1;--hud-muted:#94a3b8;--hud-btn-bg:rgba(51,65,85,0.78);--hud-btn-bd:rgba(148,163,184,0.36);--hud-btn-hover:rgba(71,85,105,0.95);--hud-accent:#2563eb;--hud-accent-hover:#3b82f6;--hud-hint-bg:#0f172a;--hud-hint-text:#f8fafc;--hud-hint-bd:rgba(148,163,184,0.35);}",
      ":host([data-theme='light']),:host-context(:root[data-theme='light']){color-scheme:light;--hud-bg:rgba(255,255,255,0.96);--hud-border:#cbd5e1;--hud-shadow:0 10px 24px rgba(15,23,42,0.14),0 2px 6px rgba(15,23,42,0.08);--hud-text:#0f172a;--hud-sub:#475569;--hud-muted:#64748b;--hud-btn-bg:#f1f5f9;--hud-btn-bd:#cbd5e1;--hud-btn-hover:#e2e8f0;--hud-accent:#2563eb;--hud-accent-hover:#1d4ed8;--hud-hint-bg:#1e293b;--hud-hint-text:#f8fafc;--hud-hint-bd:rgba(15,23,42,0.2);}",
      ":host-context(html.sleeping){display:none !important;}",
      ".wrap{display:flex;flex-direction:column;align-items:flex-start;gap:6px;}",
      ".pill{display:flex;align-items:center;gap:8px;max-width:min(410px,calc(100vw - 24px));padding:7px 11px;border-radius:999px;background:var(--hud-bg);color:var(--hud-text);border:1px solid var(--hud-border);box-shadow:var(--hud-shadow);font-size:13.5px;line-height:1.35;backdrop-filter:blur(10px);user-select:none;touch-action:none;cursor:grab;box-sizing:border-box;}",
      ".pill.is-collapsed{gap:6px;padding:6px 10px;max-width:min(260px,calc(100vw - 24px));}",
      ".pill.is-dragging,.pill.is-dragging .grip{cursor:grabbing;}",
      ".grip{font-size:14px;line-height:1;color:var(--hud-muted);flex-shrink:0;padding:0 1px;cursor:grab;user-select:none;}",
      ".dot{width:15px;height:15px;border-radius:50%;flex-shrink:0;background:linear-gradient(180deg,#d94834 0 46%,#0f172a 46% 54%,#ffffff 54% 100%);border:1.5px solid #0f172a;box-sizing:border-box;}",
      ".tier{display:inline-flex;align-items:center;justify-content:center;padding:2px 7px;border-radius:999px;font-weight:700;font-size:12px;line-height:1.25;letter-spacing:0.02em;flex-shrink:0;font-variant-numeric:tabular-nums;}",
      ".tier-P0{background:rgba(239,68,68,0.22);color:#fca5a5;}",
      ".tier-P1{background:rgba(245,158,11,0.22);color:#fcd34d;}",
      ".tier-P2{background:rgba(59,130,246,0.22);color:#93c5fd;}",
      ".tier-P3{background:rgba(16,185,129,0.22);color:#6ee7b7;}",
      ".tier-P4,.tier-OK{background:rgba(148,163,184,0.2);color:#e2e8f0;}",
      ":host([data-theme='light']) .tier-P0,:host-context(:root[data-theme='light']) .tier-P0{background:rgba(217,72,52,0.14);color:#b91c1c;}",
      ":host([data-theme='light']) .tier-P1,:host-context(:root[data-theme='light']) .tier-P1{background:rgba(180,83,9,0.14);color:#92400e;}",
      ":host([data-theme='light']) .tier-P2,:host-context(:root[data-theme='light']) .tier-P2{background:rgba(37,99,235,0.12);color:#1d4ed8;}",
      ":host([data-theme='light']) .tier-P3,:host-context(:root[data-theme='light']) .tier-P3{background:rgba(21,128,61,0.12);color:#15803d;}",
      ":host([data-theme='light']) .tier-P4,:host([data-theme='light']) .tier-OK,:host-context(:root[data-theme='light']) .tier-P4,:host-context(:root[data-theme='light']) .tier-OK{background:#e2e8f0;color:#334155;}",
      ".body{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px;}",
      ".body[hidden],.open-btn[hidden],.hint[hidden]{display:none !important;}",
      ".title{font-size:14px;font-weight:700;color:var(--hud-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".sub{font-size:12.5px;color:var(--hud-sub);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".open-btn{border:1px solid var(--hud-accent);background:var(--hud-accent);color:#ffffff;border-radius:999px;padding:4px 10px;font-size:13px;font-weight:700;line-height:1.25;cursor:pointer;flex-shrink:0;white-space:nowrap;}",
      ".open-btn:hover{background:var(--hud-accent-hover);border-color:var(--hud-accent-hover);}",
      ".toggle-btn{border:1px solid var(--hud-btn-bd);background:var(--hud-btn-bg);color:var(--hud-text);border-radius:999px;padding:4px 9px;font-size:13px;font-weight:600;line-height:1.25;cursor:pointer;flex-shrink:0;white-space:nowrap;}",
      ".toggle-btn:hover{background:var(--hud-btn-hover);}",
      ".close-btn{border:none;background:transparent;color:var(--hud-muted);cursor:pointer;font-size:16px;font-weight:700;line-height:1;padding:3px 5px;border-radius:999px;flex-shrink:0;}",
      ".close-btn:hover{color:var(--hud-text);background:var(--hud-btn-bg);}",
      ".hint{padding:7px 11px;border-radius:10px;background:var(--hud-hint-bg);color:var(--hud-hint-text);border:1px solid var(--hud-hint-bd);font-size:13px;line-height:1.4;box-shadow:0 6px 16px rgba(2,6,23,0.32);max-width:min(360px,calc(100vw - 24px));}"
    ].join("");

    const wrap = document.createElement("div");
    wrap.className = "wrap";

    const pill = document.createElement("div");
    pill.className = "pill";
    pill.title = "拖动可移动位置";

    const grip = document.createElement("span");
    grip.className = "grip";
    grip.textContent = "⠿";
    grip.setAttribute("aria-hidden", "true");

    const dot = document.createElement("span");
    dot.className = "dot";

    const tier = document.createElement("span");
    tier.className = "tier tier-OK";
    tier.textContent = "伴侣";

    const body = document.createElement("div");
    body.className = "body";

    const title = document.createElement("div");
    title.className = "title";
    title.textContent = "等待同步游戏存档...";

    const sub = document.createElement("div");
    sub.className = "sub";
    sub.textContent = "只读同步 · v0.6.422";

    body.appendChild(title);
    body.appendChild(sub);

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "open-btn";
    openBtn.textContent = "侧边栏";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "toggle-btn";
    toggleBtn.textContent = hudCollapsed ? "展开" : "收起";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "close-btn";
    closeBtn.title = "隐藏悬浮条（可在伴侣设置重新开启）";
    closeBtn.setAttribute("aria-label", "关闭悬浮条");
    closeBtn.textContent = "×";

    const hint = document.createElement("div");
    hint.className = "hint";
    hint.hidden = true;
    hint.textContent = "请点击浏览器右上角 Poke'Catch 全能助手图标打开侧边栏";

    openBtn.addEventListener("click", () => {
      if (!checkContextAlive()) return;
      safeSendMessage({ type: "PCG_OPEN_SIDEPANEL" }, (res) => {
        if (!checkContextAlive()) return;
        if (!res || !res.ok) {
          hint.hidden = false;
          if (hintTimeout) clearTimeout(hintTimeout);
          hintTimeout = setTimeout(() => {
            hint.hidden = true;
          }, 4000);
        }
      });
    });

    toggleBtn.addEventListener("click", () => {
      if (!checkContextAlive()) return;
      hudCollapsed = !hudCollapsed;
      writeUiPref(HUD_COLLAPSED_KEY, hudCollapsed ? "1" : "0");
      applyHudCollapsedState();
    });

    closeBtn.addEventListener("click", () => {
      hudEnabled = false;
      removeHud();
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        try {
          const patch = {};
          patch[HUD_STORAGE_KEY] = false;
          chrome.storage.local.set(patch);
        } catch (err) {
          // Ignore storage error
        }
      }
    });

    pill.appendChild(grip);
    pill.appendChild(dot);
    pill.appendChild(tier);
    pill.appendChild(body);
    pill.appendChild(openBtn);
    pill.appendChild(toggleBtn);
    pill.appendChild(closeBtn);
    wrap.appendChild(pill);
    wrap.appendChild(hint);

    shadow.appendChild(style);
    shadow.appendChild(wrap);

    hudHost = host;
    hudShadow = shadow;
    mountRoot.appendChild(host);
    hudDragCtrl = attachFloatingDrag(host, pill, HUD_POS_KEY, {
      fallbackW: 200,
      fallbackH: 40,
      onDragged: () => updateJumpDefaultOffset()
    });

    applyHudCollapsedState();
    applySavedHostPosition(host, HUD_POS_KEY, 200, 40);
    updateJumpDefaultOffset();
    return shadow;
  }

  function renderHud() {
    if (document.hidden) return;
    if (!checkContextAlive()) return;
    if (!hudEnabled) {
      removeHud();
      return;
    }
    const shadow = ensureHudMounted();
    if (!shadow) return;

    syncHostTheme(hudHost);
    applyHudCollapsedState();

    const tierEl = shadow.querySelector(".tier");
    const titleEl = shadow.querySelector(".title");
    const subEl = shadow.querySelector(".sub");
    if (!tierEl || !titleEl || !subEl) return;

    const s = latestSummary;
    if (!s || !s.hasSave) {
      tierEl.className = "tier tier-OK";
      tierEl.textContent = "伴侣";
      titleEl.textContent = "已连接只读监听";
      subEl.textContent = "等待读取游戏存档...";
      return;
    }

    if (s.topTask) {
      const t = s.topTask.tier || "OK";
      tierEl.className = "tier tier-" + t;
      tierEl.textContent = t;
      titleEl.textContent = s.topTask.title || "查看今日优先行动";
    } else {
      tierEl.className = "tier tier-OK";
      tierEl.textContent = "满档";
      titleEl.textContent = "50 Mega 与 721 图鉴已全部达成";
    }

    const parts = [
      `Mega ${s.megaFull}/${s.megaTotal}`,
      `图鉴 ${s.dexOwned}/${s.dexTotal}`
    ];
    if (s.pendingPickupCount > 0) {
      parts.unshift(`待拾取 ${s.pendingPickupCount}`);
    }
    subEl.textContent = parts.join(" · ");
  }

  // ---------- Non-Destructive Adoption for Legacy Userscript Sync Pill (#pcg-sync-jump-btn) ----------
  function updateJumpDefaultOffset() {
    if (!jumpHost || !jumpHost.style) return;
    if (readSavedPos(JUMP_POS_KEY)) return;
    const hudAtDefaultBottomLeft = Boolean(hudHost && hudEnabled && !readSavedPos(HUD_POS_KEY));
    jumpHost.style.left = "14px";
    jumpHost.style.right = "auto";
    jumpHost.style.top = "auto";
    jumpHost.style.bottom = hudAtDefaultBottomLeft
      ? "calc(max(14px, env(safe-area-inset-bottom)) + 56px)"
      : "max(14px, env(safe-area-inset-bottom))";
  }

  function applyJumpUiState() {
    if (!jumpHost || !jumpShadow) return;
    jumpHost.hidden = jumpHidden;
    if (jumpHost.style) {
      jumpHost.style.display = jumpHidden ? "none" : "";
    }
    const pill = jumpShadow.querySelector(".pill");
    const compactBtn = jumpShadow.querySelector(".compact-sync-btn");
    const slotWrap = jumpShadow.querySelector(".slot-wrap");
    const toggleBtn = jumpShadow.querySelector(".toggle-btn");
    if (pill && pill.classList) {
      pill.classList.toggle("is-collapsed", jumpCollapsed);
    }
    if (compactBtn) compactBtn.hidden = !jumpCollapsed;
    if (slotWrap) slotWrap.hidden = jumpCollapsed;
    if (toggleBtn) {
      toggleBtn.textContent = jumpCollapsed ? "展开" : "收起";
      toggleBtn.title = jumpCollapsed ? "展开同步到攻略页按钮" : "收起为紧凑同步按钮";
      if (typeof toggleBtn.setAttribute === "function") {
        toggleBtn.setAttribute("aria-expanded", String(!jumpCollapsed));
      }
    }
    if (!jumpHidden) {
      if (!applySavedHostPosition(jumpHost, JUMP_POS_KEY, jumpCollapsed ? 148 : 240, 40)) {
        updateJumpDefaultOffset();
      }
    }
  }

  function normalizeAdoptedJumpBtn(btn) {
    if (!btn || !btn.style) return;
    btn.style.position = "static";
    btn.style.right = "auto";
    btn.style.bottom = "auto";
    btn.style.left = "auto";
    btn.style.top = "auto";
    btn.style.zIndex = "auto";
    btn.style.padding = "2px 4px";
    btn.style.margin = "0";
    btn.style.borderRadius = "6px";
    btn.style.border = "none";
    btn.style.background = "transparent";
    btn.style.color = "inherit";
    btn.style.fontSize = "13.5px";
    btn.style.fontWeight = "700";
    btn.style.lineHeight = "1.3";
    btn.style.boxShadow = "none";
    btn.style.opacity = "1";
    btn.style.whiteSpace = "nowrap";
    btn.style.cursor = "pointer";
  }

  function removeJumpHost(restoreBtn) {
    if (jumpDragCtrl) {
      jumpDragCtrl.destroy();
      jumpDragCtrl = null;
    }
    const host = jumpHost;
    const btn = jumpBtn;
    jumpHost = null;
    jumpShadow = null;
    jumpBtn = null;
    if (restoreBtn && btn && host && btn.parentNode === host && typeof document !== "undefined" && document.body) {
      try {
        document.body.appendChild(btn);
      } catch (err) {
        // Ignore restore error
      }
    }
    if (host && host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }

  function adoptLegacySyncJumpBtn() {
    if (adoptingJump || !checkContextAlive() || typeof document === "undefined") return false;
    const mountRoot = document.body || document.documentElement;
    if (!mountRoot) return false;
    adoptingJump = true;
    try {
      return adoptLegacySyncJumpBtnInner(mountRoot);
    } finally {
      adoptingJump = false;
    }
  }

  function adoptLegacySyncJumpBtnInner(mountRoot) {
    // Collect all #pcg-sync-jump-btn instances (rescue the first one, deduplicate any extras)
    let foundBtns = [];
    try {
      if (typeof document.querySelectorAll === "function") {
        foundBtns = Array.from(document.querySelectorAll("#" + JUMP_BTN_ID));
      } else if (typeof document.getElementById === "function") {
        const single = document.getElementById(JUMP_BTN_ID);
        if (single) foundBtns = [single];
      }
    } catch (err) {
      foundBtns = [];
    }

    if (foundBtns.length === 0) {
      if (jumpHost) removeJumpHost(false);
      return false;
    }

    const primaryBtn = foundBtns[0];
    for (let i = 1; i < foundBtns.length; i++) {
      const extra = foundBtns[i];
      if (extra && extra !== primaryBtn && extra.parentNode) {
        extra.parentNode.removeChild(extra);
      }
    }

    if (jumpHost && jumpShadow && jumpBtn === primaryBtn && primaryBtn.parentNode === jumpHost && jumpHost.parentNode) {
      dedupeElementsById(JUMP_HOST_ID, jumpHost);
      syncHostTheme(jumpHost);
      applyJumpUiState();
      return true;
    }

    // Rescue primaryBtn BEFORE removing stale wrappers from a previous extension generation
    if (primaryBtn.parentNode !== mountRoot) {
      try {
        mountRoot.appendChild(primaryBtn);
      } catch (err) {
        return false;
      }
    }
    if (jumpHost) {
      removeJumpHost(false);
    }
    dedupeElementsById(JUMP_HOST_ID, null);

    jumpCollapsed = readCollapsedPref(JUMP_COLLAPSED_KEY);
    jumpHidden = readUiPref(JUMP_HIDDEN_KEY) === "1";

    const host = document.createElement("div");
    host.id = JUMP_HOST_ID;
    host.setAttribute("data-pcg-companion", "sync-jump-wrap");
    host.setAttribute("data-pcg-sync-gen", MY_GEN);
    syncHostTheme(host);

    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = [
      ":host{all:initial;position:fixed;left:14px;bottom:max(14px,env(safe-area-inset-bottom));right:auto;top:auto;z-index:2147483001;font-family:'Plus Jakarta Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',-apple-system,sans-serif;color-scheme:dark;--sj-bg:rgba(18,24,38,0.95);--sj-border:rgba(148,163,184,0.34);--sj-shadow:0 10px 24px rgba(2,6,23,0.48),0 2px 8px rgba(2,6,23,0.28);--sj-text:#f1f5f9;--sj-muted:#94a3b8;--sj-btn-bg:rgba(51,65,85,0.78);--sj-btn-bd:rgba(148,163,184,0.36);--sj-btn-hover:rgba(71,85,105,0.95);--sj-accent:#2563eb;}",
      ":host([data-theme='light']),:host-context(:root[data-theme='light']){color-scheme:light;--sj-bg:rgba(255,255,255,0.96);--sj-border:#cbd5e1;--sj-shadow:0 10px 24px rgba(15,23,42,0.14),0 2px 6px rgba(15,23,42,0.08);--sj-text:#0f172a;--sj-muted:#64748b;--sj-btn-bg:#f1f5f9;--sj-btn-bd:#cbd5e1;--sj-btn-hover:#e2e8f0;--sj-accent:#2563eb;}",
      ":host([hidden]),:host-context(html.sleeping){display:none !important;}",
      ".pill{display:flex;align-items:center;gap:7px;max-width:min(340px,calc(100vw - 24px));padding:6px 10px;border-radius:999px;background:var(--sj-bg);color:var(--sj-text);border:1px solid var(--sj-border);box-shadow:var(--sj-shadow);font-size:13.5px;line-height:1.35;backdrop-filter:blur(10px);user-select:none;touch-action:none;cursor:grab;box-sizing:border-box;}",
      ".pill.is-collapsed{gap:6px;padding:6px 9px;}",
      ".pill.is-dragging,.pill.is-dragging .grip{cursor:grabbing;}",
      ".grip{font-size:14px;line-height:1;color:var(--sj-muted);flex-shrink:0;padding:0 1px;cursor:grab;user-select:none;}",
      ".compact-sync-btn{border:none;background:transparent;color:var(--sj-text);font-size:14px;font-weight:700;line-height:1.25;padding:2px 4px;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;}",
      ".compact-sync-btn:hover{background:var(--sj-btn-bg);}",
      ".compact-sync-btn[hidden],.slot-wrap[hidden]{display:none !important;}",
      ".slot-wrap{display:inline-flex;align-items:center;}",
      "::slotted(#pcg-sync-jump-btn){position:static !important;right:auto !important;bottom:auto !important;left:auto !important;top:auto !important;z-index:auto !important;background:transparent !important;border:none !important;box-shadow:none !important;color:inherit !important;font-family:inherit !important;font-size:13.5px !important;font-weight:700 !important;line-height:1.3 !important;padding:2px 4px !important;margin:0 !important;opacity:1 !important;white-space:nowrap !important;cursor:pointer !important;}",
      ".toggle-btn{border:1px solid var(--sj-btn-bd);background:var(--sj-btn-bg);color:var(--sj-text);border-radius:999px;padding:3px 9px;font-size:13px;font-weight:600;line-height:1.25;cursor:pointer;flex-shrink:0;white-space:nowrap;}",
      ".toggle-btn:hover{background:var(--sj-btn-hover);}",
      ".close-btn{border:none;background:transparent;color:var(--sj-muted);cursor:pointer;font-size:16px;font-weight:700;line-height:1;padding:3px 5px;border-radius:999px;flex-shrink:0;}",
      ".close-btn:hover{color:var(--sj-text);background:var(--sj-btn-bg);}"
    ].join("");

    const pill = document.createElement("div");
    pill.className = "pill";
    pill.title = "拖动可移动位置";

    const grip = document.createElement("span");
    grip.className = "grip";
    grip.textContent = "⠿";
    grip.setAttribute("aria-hidden", "true");

    const compactBtn = document.createElement("button");
    compactBtn.type = "button";
    compactBtn.className = "compact-sync-btn";
    compactBtn.textContent = "📊";
    compactBtn.title = "同步到攻略页（拖动可移动）";
    compactBtn.setAttribute("aria-label", "同步到攻略页");

    const slotWrap = document.createElement("span");
    slotWrap.className = "slot-wrap";
    const slot = document.createElement("slot");
    slotWrap.appendChild(slot);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "toggle-btn";
    toggleBtn.textContent = jumpCollapsed ? "展开" : "收起";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "close-btn";
    closeBtn.title = "隐藏同步到攻略页悬浮条";
    closeBtn.setAttribute("aria-label", "关闭同步到攻略页悬浮条");
    closeBtn.textContent = "×";

    compactBtn.addEventListener("click", () => {
      if (jumpBtn && typeof jumpBtn.click === "function") {
        jumpBtn.click();
      }
    });

    toggleBtn.addEventListener("click", () => {
      jumpCollapsed = !jumpCollapsed;
      writeUiPref(JUMP_COLLAPSED_KEY, jumpCollapsed ? "1" : "0");
      applyJumpUiState();
    });

    closeBtn.addEventListener("click", () => {
      jumpHidden = true;
      writeUiPref(JUMP_HIDDEN_KEY, "1");
      applyJumpUiState();
    });

    pill.appendChild(grip);
    pill.appendChild(compactBtn);
    pill.appendChild(slotWrap);
    pill.appendChild(toggleBtn);
    pill.appendChild(closeBtn);
    shadow.appendChild(style);
    shadow.appendChild(pill);

    normalizeAdoptedJumpBtn(primaryBtn);
    jumpHost = host;
    jumpShadow = shadow;
    jumpBtn = primaryBtn;
    host.appendChild(primaryBtn);
    mountRoot.appendChild(host);

    jumpDragCtrl = attachFloatingDrag(host, pill, JUMP_POS_KEY, {
      fallbackW: 160,
      fallbackH: 40
    });

    applyJumpUiState();
    return true;
  }

  function startObservers() {
    if (typeof MutationObserver !== "function" || typeof document === "undefined") return;
    if (document.documentElement && !themeObserver) {
      themeObserver = new MutationObserver(() => {
        if (!checkContextAlive()) return;
        syncAllHostThemes();
      });
      try {
        themeObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["data-theme", "data-pcg-sync-gen"]
        });
      } catch (err) {
        themeObserver = null;
      }
    }

    const observeBody = () => {
      if (!checkContextAlive() || !document.body || jumpObserver) return;
      adoptLegacySyncJumpBtn();
      jumpObserver = new MutationObserver((mutations) => {
        if (!checkContextAlive()) return;
        let sawRelevant = false;
        for (let i = 0; i < mutations.length; i++) {
          const added = mutations[i].addedNodes;
          if (!added) continue;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (node && (node.id === JUMP_BTN_ID || node.id === JUMP_HOST_ID || node.id === HUD_HOST_ID)) {
              sawRelevant = true;
              break;
            }
          }
          if (sawRelevant) break;
        }
        if (sawRelevant) {
          adoptLegacySyncJumpBtn();
          if (hudHost && hudEnabled) dedupeElementsById(HUD_HOST_ID, hudHost);
        }
      });
      try {
        jumpObserver.observe(document.body, { childList: true, subtree: false });
      } catch (err) {
        jumpObserver = null;
      }
    };

    if (document.body) {
      observeBody();
    } else if (typeof document.addEventListener === "function") {
      document.addEventListener("DOMContentLoaded", observeBody, { once: true });
    }
  }

  function onWindowResize() {
    if (!checkContextAlive()) return;
    if (hudDragCtrl) hudDragCtrl.clampToViewport();
    if (jumpDragCtrl && !jumpHidden) jumpDragCtrl.clampToViewport();
  }

  function loadInitialHudPrefs() {
    if (!checkContextAlive()) return;
    if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local) return;
    try {
      chrome.storage.local.get([HUD_STORAGE_KEY, SUMMARY_STORAGE_KEY], (res) => {
        if (!checkContextAlive() || !res) return;
        if (hudEnabled === undefined) hudEnabled = res[HUD_STORAGE_KEY] === true;
        if (latestSummary === undefined && res[SUMMARY_STORAGE_KEY]) {
          latestSummary = res[SUMMARY_STORAGE_KEY];
        }
        renderHud();
      });
    } catch (err) {
      // Ignore
    }
  }

  function onStorageEvent(ev) {
    if (!checkContextAlive()) return;
    if (!ev || ev.key === null || ev.key === SAVE_KEY || ev.key === CLOCK_KEY) {
      syncIfChanged(false);
    }
  }

  function onVisibilityChange() {
    if (!checkContextAlive()) return;
    stopPolling();
    if (!document.hidden) {
      startPolling();
      renderHud();
      syncIfChanged(false);
      publishRuntimeSession(false);
    }
  }

  function onChromeStorageChange(changes, areaName) {
    if (!checkContextAlive()) return;
    if (areaName !== "local" || !changes) return;
    let dirty = false;
    if (Object.prototype.hasOwnProperty.call(changes, HUD_STORAGE_KEY)) {
      hudEnabled = changes[HUD_STORAGE_KEY].newValue === true;
      dirty = true;
    }
    if (Object.prototype.hasOwnProperty.call(changes, SUMMARY_STORAGE_KEY)) {
      latestSummary = changes[SUMMARY_STORAGE_KEY].newValue || null;
      dirty = true;
    }
    if (dirty) renderHud();
  }

  function parseFriendFpEntry(rawVal, since) {
    if (Array.isArray(rawVal)) {
      const n = Number(rawVal[0]);
      if (!Number.isFinite(n) || n <= 0) return 0;
      const entrySince = rawVal.length >= 2 && rawVal[1] != null ? Number(rawVal[1]) : NaN;
      if (since > 0 && Number.isFinite(entrySince) && entrySince > 0 && entrySince !== since) {
        return 0;
      }
      return Math.floor(n);
    }
    const n = Number(rawVal);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  function computeFriendGiftLevel(totalPts) {
    const pts = Math.max(0, Number(totalPts) || 0);
    let lvl = 0;
    for (let i = 0; i < FRIEND_GIFT_LEVELS.length; i++) {
      if (pts >= FRIEND_GIFT_LEVELS[i]) lvl = i + 1;
    }
    return lvl;
  }

  function extractSaveFriendFpMap(saveSource) {
    let obj = null;
    if (typeof saveSource === "string") {
      const trimmed = saveSource.trim();
      if (!trimmed) return null;
      try {
        obj = JSON.parse(trimmed);
      } catch (err) {
        return null;
      }
    } else if (saveSource && typeof saveSource === "object") {
      obj = saveSource;
    }
    if (!obj || typeof obj !== "object") return null;
    if (obj.fl && typeof obj.fl === "object") {
      return obj.fl.fp && typeof obj.fl.fp === "object" ? obj.fl.fp : {};
    }
    if (obj.fp && typeof obj.fp === "object") {
      return obj.fp;
    }
    if (Array.isArray(obj.mons) || (obj.trainer && typeof obj.trainer === "object")) {
      return {};
    }
    return null;
  }

  function sanitizeFriendSnapshot(raw, saveSource) {
    const src = raw && typeof raw === "object" ? raw : {};
    const rawList = Array.isArray(src.list)
      ? src.list
      : Array.isArray(src.friends)
        ? src.friends
        : Array.isArray(raw)
          ? raw
          : [];
    let flFpMap = null;
    if (saveSource !== undefined) {
      flFpMap = extractSaveFriendFpMap(saveSource);
    }
    if (flFpMap === null && src.raw != null) {
      flFpMap = extractSaveFriendFpMap(src.raw);
    }
    if (flFpMap === null && src.fl && typeof src.fl === "object") {
      flFpMap = extractSaveFriendFpMap({ fl: src.fl });
    }
    if (flFpMap === null && saveSource === undefined) {
      const liveRaw = readGameStorageKey(SAVE_KEY);
      if (liveRaw) flFpMap = extractSaveFriendFpMap(liveRaw);
    }
    const hasSaveFp = flFpMap !== null;

    const list = [];
    const seen = new Set();
    for (let i = 0; i < rawList.length; i++) {
      const f = rawList[i];
      if (!f || typeof f !== "object") continue;
      const uid = String(f.uid || "").trim();
      if (!uid || seen.has(uid)) continue;
      if (f.status && f.status !== "accepted") continue;
      seen.add(uid);
      const since = f.since != null && Number.isFinite(Number(f.since)) ? Number(f.since) : 0;
      const pts = Math.max(0, Number(f.pts) || 0);
      const fpIn = parseFriendFpEntry(f.fpIn, since);
      const fpOut = hasSaveFp
        ? parseFriendFpEntry(flFpMap[uid], since)
        : parseFriendFpEntry(f.fpOut, since);
      const totalPts = pts + fpIn + fpOut;
      const friendLevel = computeFriendGiftLevel(totalPts);
      const statMult = friendLevel > 0 ? FRIEND_STAT_BONUS[friendLevel - 1] : 1;
      const lootBonus = friendLevel > 0 ? FRIEND_LOOT_BONUS[friendLevel - 1] : 0;
      const attachDerivedBonus = hasSaveFp || fpOut > 0;

      const rawLend = Array.isArray(f.lend) ? f.lend : [];
      const lend = [];
      for (let j = 0; j < rawLend.length && j < 6; j++) {
        const m = rawLend[j];
        if (!m || typeof m !== "object") continue;
        const id = Math.floor(Number(m.id) || 0);
        const u = m.u != null ? String(m.u).trim() : "";
        if (!u || id <= 0) continue;
        const cleanMon = {
          u,
          id,
          level: Math.max(1, Math.min(100, Math.floor(Number(m.level) || 1))),
          rank: Math.max(0, Math.min(5, Math.floor(Number(m.rank) || 0))),
          shiny: Boolean(m.shiny)
        };
        if (m.sb != null && m.sb !== "" && Number.isFinite(Number(m.sb)) && Number(m.sb) >= 0) {
          cleanMon.sb = Number(m.sb);
        }
        if (m.taste && typeof m.taste === "object" && typeof m.taste.h === "string") {
          cleanMon.taste = {
            h: String(m.taste.h),
            up: m.taste.up && typeof m.taste.up === "object" ? Object.assign({}, m.taste.up) : {}
          };
        }
        if (attachDerivedBonus) {
          cleanMon.statMult = statMult;
          cleanMon.lootBonus = lootBonus;
        } else if (Number(m.statMult) > 0) {
          cleanMon.statMult = Number(m.statMult);
          if (Number.isFinite(Number(m.lootBonus))) {
            cleanMon.lootBonus = Math.max(0, Number(m.lootBonus));
          }
        }
        lend.push(cleanMon);
      }
      list.push({
        uid,
        name: String(f.name || "").slice(0, 48),
        status: "accepted",
        since,
        pts,
        fpIn,
        fpOut,
        totalPts,
        friendLevel,
        statMult,
        lootBonus,
        lend
      });
    }
    return {
      list,
      at: Number.isFinite(Number(src.at)) ? Number(src.at) : Date.now(),
      origin: root.location ? String(root.location.origin || "") : ""
    };
  }

  function onWindowMessage(ev) {
    if (!checkContextAlive() || !ev || !ev.data || typeof ev.data !== "object") return;
    if (ev.source !== root) return;
    if (root.location && root.location.origin && ev.origin && ev.origin !== root.location.origin) {
      return;
    }
    const data = ev.data;
    const isFriendMsg =
      data.type === FRIEND_LEND_CHANNEL ||
      (data.channel === FRIEND_LEND_CHANNEL && data.kind === "snapshot");
    if (!isFriendMsg) return;

    const rawSnap = data.snapshot !== undefined ? data.snapshot : (data.payload !== undefined ? data.payload : data);
    if (data.replay && rawSnap?.at <= lastFriendsAt) return;
    lastFriendsAt = rawSnap?.at || 0;
    const sanitized = rawSnap === null ? { list: [], at: Date.now(), origin: root.location ? String(root.location.origin || "") : "" } : sanitizeFriendSnapshot(rawSnap);
    const trainer = rawSnap?.raw && root.PCC?.save?.parse(rawSnap.raw)?.trainer;
    if (trainer) sanitized.owner = JSON.stringify([trainer.id, trainer.since]);
    const sig = JSON.stringify([sanitized.owner, sanitized.list]);
    if (sig === lastFriendsSig) return;
    lastFriendsSig = sig;

    safeSendMessage({
      type: "PCG_SYNC_FRIENDS",
      payload: sanitized
    });
  }

  function onRuntimeMessage(message, sender, sendResponse) {
    if (!checkContextAlive()) return false;
    if (!message || typeof message.type !== "string") return false;

    if (message.type === "PCG_FORCE_READ_SAVE") {
      const saveRaw = readGameStorageKey(SAVE_KEY);
      const clockRaw = readGameStorageKey(CLOCK_KEY);
      const payload = buildSavePayload(saveRaw, clockRaw);
      if (saveRaw) {
        // Update dedupe cache without emitting a duplicate concurrent PCG_SYNC_SAVE
        // (caller handlePullSaveNow passes this response directly to handleSyncSave).
        saveSequence++;
        lastSentSave = saveRaw;
        lastSentClock = clockRaw;
      }
      sendResponse(Object.assign({ ok: Boolean(saveRaw) }, payload));
      return false;
    }

    if (message.type === "PCG_ADDON_EXEC" || message.type === "PCG_ADDON_RPC") {
      const src = message.payload && typeof message.payload === "object" ? message.payload : message;
      const resolvedMethod =
        (typeof message.method === "string" && message.method.trim()) ||
        (typeof src.method === "string" && src.method.trim()) ||
        (typeof message.action === "string" && message.action.trim()) ||
        (typeof src.action === "string" && src.action.trim()) ||
        "";
      let resolvedArgs = message.args !== undefined ? message.args : src.args;
      if (resolvedArgs === undefined) {
        const flat = {};
        let hasFlat = false;
        for (const [k, v] of Object.entries(src)) {
          if (k === "type" || k === "method" || k === "action" || k === "args" || k === "payload" || k === "tabId") continue;
          flat[k] = v;
          hasFlat = true;
        }
        if (hasFlat) resolvedArgs = flat;
      }
      executeAddonMethod(resolvedMethod, resolvedArgs)
        .then((res) => sendResponse(res))
        .catch((err) => sendResponse({ ok: false, error: err && err.message ? err.message : String(err) }));
      return true;
    }

    if (message.type === "PCG_QOL_ACTION") {
      try {
        if (root.PCG_QOL && typeof root.PCG_QOL.dispatchAction === "function") {
          Promise.resolve(root.PCG_QOL.dispatchAction(message)).then(
            (res) => {
              sendResponse(res && typeof res === "object" ? res : { ok: true, dispatched: true, action: message.action || "" });
            },
            (err) => {
              sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
            }
          );
          return true;
        }
        if (typeof root.dispatchEvent === "function" && typeof CustomEvent === "function") {
          root.dispatchEvent(new CustomEvent("pcg-qol-action", { detail: message }));
        }
        sendResponse({ ok: true, dispatched: true, action: message.action || "" });
      } catch (err) {
        sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
      }
      return false;
    }

    if (UG_CMD_TYPES.has(message.type)) {
      let settled = false;
      const requestId = "ug-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
      const timeoutMs =
        message.type === "PCG_UG_DISPATCH"
          ? 15000
          : message.type === "PCG_UG_PLAN_RUN"
            ? 14000
            : 4500;

      let timer = null;
      const onResult = (ev) => {
        const d = ev && ev.detail;
        if (!d || d.requestId !== requestId) return;
        finish(d.response !== undefined ? d.response : d);
      };

      const finish = (res) => {
        if (settled) return;
        settled = true;
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
        if (typeof root.removeEventListener === "function") {
          root.removeEventListener("pcg-ug-cmd-result", onResult);
        }
        sendResponse(res);
      };

      timer = setTimeout(() => {
        finish({ ok: false, timedOut: true, error: "地下规划模块响应超时", type: message.type });
      }, timeoutMs);

      if (typeof root.addEventListener === "function") {
        root.addEventListener("pcg-ug-cmd-result", onResult);
      }

      const detail = Object.assign({}, message, {
        requestId,
        respond: (res) => finish(res)
      });
      if (
        message.type === "PCG_UG_PLAN_CONFIG" &&
        !(detail.patch && typeof detail.patch === "object") &&
        !(detail.config && typeof detail.config === "object") &&
        !(detail.payload && typeof detail.payload === "object")
      ) {
        const flat = {};
        let hasFlat = false;
        for (const [k, v] of Object.entries(message)) {
          if (k === "type" || k === "tabId" || k === "requestId" || k === "respond" || k === "__respond") continue;
          flat[k] = v;
          hasFlat = true;
        }
        if (hasFlat) detail.patch = flat;
      } else if (
        message.type === "PCG_UG_PLAN_RUN" &&
        !(detail.opts && typeof detail.opts === "object") &&
        !(detail.payload && typeof detail.payload === "object")
      ) {
        const flat = {};
        let hasFlat = false;
        for (const [k, v] of Object.entries(message)) {
          if (k === "type" || k === "tabId" || k === "requestId" || k === "respond" || k === "__respond") continue;
          flat[k] = v;
          hasFlat = true;
        }
        if (hasFlat) detail.opts = flat;
      }

      try {
        if (typeof root.dispatchEvent === "function" && typeof CustomEvent === "function") {
          root.dispatchEvent(new CustomEvent("pcg-ug-cmd", { detail }));
        } else {
          finish({ ok: false, error: "CustomEvent unavailable" });
          return false;
        }
        if (detail.promise && typeof detail.promise.then === "function") {
          detail.promise.then(
            (res) => finish(res),
            (err) => finish({ ok: false, error: err && err.message ? err.message : String(err) })
          );
        } else if (detail.result !== undefined && !settled) {
          finish(detail.result);
        }
      } catch (err) {
        finish({ ok: false, error: err && err.message ? err.message : String(err) });
        return false;
      }
      return !settled;
    }

    return false;
  }

  function startPolling() {
    const delay = ms => root.__PCC_PERF__?.scaleDelay(ms) ?? ms;
    pollTimer = setInterval(() => {
      if (checkContextAlive() && !document.hidden) syncIfChanged(false);
    }, delay(POLL_INTERVAL_MS));
    runtimeTimer = setInterval(() => {
      if (checkContextAlive() && !document.hidden) publishRuntimeSession(false);
    }, delay(RUNTIME_HEARTBEAT_MS));
  }

  function stopPolling() {
    clearInterval(pollTimer);
    clearInterval(runtimeTimer);
    pollTimer = runtimeTimer = null;
  }

  function teardown() {
    if (!contextAlive && !hudHost && !jumpHost && !pollTimer && !runtimeTimer && !themeObserver && !jumpObserver) {
      return;
    }
    contextAlive = false;
    stopPolling();
    if (themeObserver) {
      try {
        themeObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      themeObserver = null;
    }
    if (jumpObserver) {
      try {
        jumpObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      jumpObserver = null;
    }
    if (typeof root.removeEventListener === "function") {
      root.removeEventListener("storage", onStorageEvent);
      root.removeEventListener("message", onWindowMessage);
      root.removeEventListener("resize", onWindowResize);
    }
    if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
    try {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged && typeof chrome.storage.onChanged.removeListener === "function") {
        chrome.storage.onChanged.removeListener(onChromeStorageChange);
      }
    } catch (err) {
      // Ignore
    }
    try {
      if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage && typeof chrome.runtime.onMessage.removeListener === "function") {
        chrome.runtime.onMessage.removeListener(onRuntimeMessage);
      }
    } catch (err) {
      // Ignore
    }
    removeHud();
    removeJumpHost(true);
  }

  function boot() {
    try {
      if (typeof document !== "undefined" && document.documentElement && document.documentElement.dataset) {
        document.documentElement.dataset[GEN_DATASET_KEY] = MY_GEN;
      }
    } catch (err) {
      // Ignore dataset write errors
    }
    dedupeElementsById(HUD_HOST_ID, null);
    startObservers();
    adoptLegacySyncJumpBtn();
    loadInitialHudPrefs();
    syncIfChanged(true);
    publishRuntimeSession(false);
    if (!checkContextAlive()) return;

    if (typeof root.addEventListener === "function") {
      root.addEventListener("storage", onStorageEvent);
      root.addEventListener("message", onWindowMessage);
      root.addEventListener("resize", onWindowResize);
    }
    if (typeof root.postMessage === "function" && root.location && root.location.origin) {
      try {
        root.postMessage({ channel: FRIEND_LEND_CHANNEL, kind: "read" }, root.location.origin);
      } catch (err) {
        // Ignore cross-origin postMessage error
      }
    }
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    if (!document.hidden) startPolling();

    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener(onChromeStorageChange);
    }
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener(onRuntimeMessage);
    }
  }

  boot();

  // Expose internal hooks for automated verification tests
  root.PcgContentSync = Object.freeze({
    __installed: true,
    __gen: MY_GEN,
    SAVE_KEY,
    CLOCK_KEY,
    isAlive: checkContextAlive,
    clampPosition,
    adoptLegacySyncJumpBtn,
    renderHud,
    syncIfChanged,
    buildRuntimeSnapshot,
    executeAddonMethod,
    publishRuntimeSession,
    parseFriendFpEntry,
    computeFriendGiftLevel,
    sanitizeFriendSnapshot,
    teardown
  });
})(typeof window !== "undefined" ? window : globalThis);
