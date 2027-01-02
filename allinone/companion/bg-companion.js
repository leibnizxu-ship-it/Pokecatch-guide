/* Poke'Catch Unified MV3 — Companion & Guide Background Service Worker Module
 * Loaded at the end of unified background.js via:
 *   importScripts('companion/engine/model-data.js', 'companion/engine/sim-engine.js', 'companion/engine/guide-models.js', 'companion/engine/raid-model.js', 'src/mega-dex-addon/overlay-v06292.js', 'src/mega-dex-addon/planner.js', 'src/mega-dex-addon/watcher.js', 'companion/bg-team-solver.js', 'companion/bg-companion.js');
 *
 * Isolation & zero-regression guarantees:
 *  - Fully IIFE-scoped: zero top-level identifier collisions with Lite background.js.
 *  - Never touches Lite's chrome.storage.local keys (settings, fired, history, assistant13-*, pcc.up46.*, etc.).
 *  - Strictly filters chrome.notifications.onClicked to 'pcgComp:' prefix so Lite's 'pcc:*' notifications are never hijacked.
 *  - Strictly filters chrome.alarms.onAlarm to 'pcg-minute-tick' / 'pcgComp.alertTick'.
 *  - Supports all Companion v1.1.0 messages + unified v1.2.0 RPCs + v1.3.0 battle team solver RPCs (PCG_SOLVE_BATTLE_TEAM, PCG_GET_AUTO_LINEUP_PREFS, PCG_SET_AUTO_LINEUP_PREFS).
 */
/* global chrome, MegaDexOverlay, MegaDexPlanner, MegaDexWatcher, PcgTeamSolver */

(function (global) {
  "use strict";

  const STORAGE_KEYS = Object.freeze({
    LIVE: "pcgComp.live",
    SUMMARY: "pcgComp.summary",
    ALERT_PREFS: "pcgComp.alertPrefs",
    HUD_ENABLED: "pcgComp.hudEnabled",
    MANUAL_CONTEXT: "pcgComp.manualContext",
    GUIDE_PREFS: "pcgComp.guidePrefs",
    AUTO_LINEUP: "pcgComp.autoLineup",
    QOL_PREFS: "pcgComp.qolPrefs",
    BACKUPS: "pcgComp.backups",
    FRIENDS_SESSION: "pcgComp.friends",
    UG_PLAN_SESSION: "pcgComp.ugPlan",
    ALERT_PREFIX: "pcgComp.alerts.",
    PREFS_PREFIX: "pcgComp.prefs.",
    RUNTIME_SESSION_PREFIX: "pcc.mdAddon.runtime."
  });

  const GUIDE_SITE_URL = "https://leibnizxu-ship-it.github.io/Pokecatch-guide/";
  const MAX_BACKUP_ACCOUNTS = 12;

  const ALARM_NAME = "pcg-minute-tick";
  const LEGACY_ALARM_NAME = "pcgComp.alertTick";
  const NOTIF_PREFIX = "pcgComp:";
  const MIRROR_PATTERNS = Object.freeze([
    "https://pokecatch-online.app/*",
    "https://*.pokecatch-online.app/*",
    "https://pokecatch-online.netlify.app/*",
    "https://*.pokecatch-online.netlify.app/*",
    "https://pokecatch-online.pages.dev/*",
    "https://*.pokecatch-online.pages.dev/*"
  ]);
  const GAME_URL_RE = /^https:\/\/(?:[a-z0-9-]+\.)*pokecatch-online\.(?:app|netlify\.app|pages\.dev)(?:\/|$|\?|#)/i;
  // Strictly match genuine missing-receiver errors; never re-inject on "message port closed"
  // (which means a content script IS already active) or "No tab with id".
  const MISSING_RECEIVER_RE = /Receiving end does not exist|Could not establish connection/i;
  const RUNTIME_INJECT_MARKER = "__PCG_BG_INJECTED_RUNTIME_ID__";
  const injectingTabs = new Map();
  let reinjectInFlight = null;

  const ALLOWED_ADDON_METHODS = Object.freeze(new Set([
    "getRuntime",
    "getStatus",
    "setMode",
    "enqueueAutoUp",
    "togglePin",
    "toggleExclude",
    "resetBreaker",
    "restoreSnapshot",
    "updateSnapshot",
    "startPilot",
    "stopPilot",
    "getPilotConfig",
    "putPilotConfig",
    "updateUpBackup",
    "clearUpBackup",
    "previewAutoUp",
    "cancelAutoUpPreview",
    "startStandalone",
    "stopStandalone",
    "pauseStandalone",
    "resumeStandalone",
    "startPinnedQueue",
    "stopPinnedQueue",
    "syncPinnedTargets",
    "runOnceNow",
    "putCfg",
    "clearSnapshot"
  ]));

  const GRANULAR_FARM_KEYS = Object.freeze([
    "autoSpot",
    "autoMegaRaid",
    "autoWildMega",
    "autoRareDex",
    "autoCooldownBurn"
  ]);

  const LEGACY_ROUTE_FARM_KEYS = Object.freeze([
    "autoMegaRaid",
    "autoWildMega",
    "autoRareDex"
  ]);

  const ALERT_CATEGORIES = Object.freeze([
    "mega_wait_pickup",
    "spot_ready",
    "tuesday_legend_raid",
    "window_preopen",
    "window_closing"
  ]);

  const DEFAULT_ALERT_PREFS = Object.freeze({
    enabled: false,
    categories: Object.freeze({
      mega_wait_pickup: true,
      spot_ready: true,
      tuesday_legend_raid: true,
      window_preopen: true,
      window_closing: true
    })
  });

  const DEFAULT_MANUAL_CONTEXT = Object.freeze({
    weather: "",
    activeRaids: []
  });

  const AUTO_LINEUP_MODES = Object.freeze([
    "legend",
    "megaraid",
    "megachapter",
    "candy",
    "bloc",
    "wb",
    "shiny_raid",
    "league",
    "underground"
  ]);

  const DEFAULT_AUTO_LINEUP_PREFS = Object.freeze({
    enabled: true,
    modes: Object.freeze({
      legend: true,
      megaraid: true,
      megachapter: true,
      candy: true,
      bloc: true,
      wb: true,
      shiny_raid: true,
      league: true,
      underground: true
    })
  });

  const DEFAULT_QOL_PREFS = Object.freeze({
    pageEmbeds: true,
    ugOneClickClaim: true,
    backupEnabled: true,
    pokeblockFilter: true,
    badgePolish: true,
    offlineReroll: true,
    casinoAuto: false,
    casinoReserveCoins: 5000000,
    minimap: true,
    statusMoveGold: true,
    loopTags: true,
    wildRarity: true,
    berryTips: true,
    xpTicker: false,
    pacePanel: false,
    expUnmega: false,
    expAnimSpeed: false,
    expAnimSkipCutscene: false,
    expAnimAutoSlotStop: false,
    expAnimAutoConfirm: false,
    shinyAuto:false, autoPruneShiny:true, huntMode:'pilot', huntIds:[], huntOwner:'', replaySteps:7,
    globalPause:false, fastWrite:false, enhancedBerry:false, pushAuto:false,pushOwner:'',
    ugAllRanks:false, ugAlgorithm:'original', ugCadence:'', titleForecast:true,
    autoUnmegaForUnderground: false
  });

  const QOL_BOOL_KEYS = Object.freeze(
    Object.keys(DEFAULT_QOL_PREFS).filter((k) => typeof DEFAULT_QOL_PREFS[k] === "boolean")
  );

  let latestFriendsSnapshot = null;
  let latestUgPlan = null;

  const PULL_TIMEOUT_MS = 2000;
  const ADDON_RPC_TIMEOUT_MS = 5000;
  const START_PILOT_RPC_TIMEOUT_MS = 15000;
  const LONG_ADDON_RPC_METHODS = Object.freeze(new Set([
    "startPilot",
    "putPilotConfig",
    "previewAutoUp",
    "startStandalone",
    "resumeStandalone",
    "startPinnedQueue",
    "stopPinnedQueue",
    "syncPinnedTargets",
    "runOnceNow",
    "restoreSnapshot"
  ]));

  let notifSeq = 0;
  let evalQueue = Promise.resolve();

  function isValidNum(v) {
    return v != null && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v));
  }

  function getCore() {
    return {
      Overlay: global.MegaDexOverlay,
      Planner: global.MegaDexPlanner,
      Watcher: global.MegaDexWatcher
    };
  }

  function storageGet(keys, strict = false) {
    return new Promise((resolve) => {
      try {
        if (!chrome || !chrome.storage || !chrome.storage.local) {
          resolve(strict ? null : {});
          return;
        }
        chrome.storage.local.get(keys, (res) => {
          const error = chrome.runtime && chrome.runtime.lastError;
          resolve(strict && (error || !res) ? null : (res || {}));
        });
      } catch (err) {
        resolve(strict ? null : {});
      }
    });
  }

  function storageSet(items) {
    return new Promise((resolve) => {
      try {
        if (!chrome || !chrome.storage || !chrome.storage.local) {
          resolve(false);
          return;
        }
        chrome.storage.local.set(items, () => {
          resolve(!chrome.runtime?.lastError);
        });
      } catch (err) {
        resolve(false);
      }
    });
  }

  function storageRemove(keys) {
    return new Promise((resolve) => {
      try {
        if (!chrome || !chrome.storage || !chrome.storage.local) {
          resolve(false);
          return;
        }
        chrome.storage.local.remove(keys, () => {
          void (chrome.runtime && chrome.runtime.lastError);
          resolve(true);
        });
      } catch (err) {
        resolve(false);
      }
    });
  }

  function sessionGet(keys) {
    return new Promise((resolve) => {
      try {
        if (!chrome || !chrome.storage || !chrome.storage.session) {
          resolve({});
          return;
        }
        chrome.storage.session.get(keys, (res) => {
          void (chrome.runtime && chrome.runtime.lastError);
          resolve(res || {});
        });
      } catch (err) {
        resolve({});
      }
    });
  }

  function sessionSet(items) {
    return new Promise((resolve) => {
      try {
        if (!chrome || !chrome.storage || !chrome.storage.session) {
          resolve(false);
          return;
        }
        chrome.storage.session.set(items, () => {
          void (chrome.runtime && chrome.runtime.lastError);
          resolve(true);
        });
      } catch (err) {
        resolve(false);
      }
    });
  }

  function queryTabs(queryInfo) {
    return new Promise((resolve) => {
      try {
        if (!chrome || !chrome.tabs || typeof chrome.tabs.query !== "function") {
          resolve([]);
          return;
        }
        chrome.tabs.query(queryInfo, (tabs) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            resolve([]);
            return;
          }
          resolve(Array.isArray(tabs) ? tabs : []);
        });
      } catch (err) {
        resolve([]);
      }
    });
  }

  function updateTab(tabId, props) {
    return new Promise((resolve) => {
      try {
        if (!chrome || !chrome.tabs || typeof chrome.tabs.update !== "function") {
          resolve(null);
          return;
        }
        chrome.tabs.update(tabId, props, (tab) => {
          void (chrome.runtime && chrome.runtime.lastError);
          resolve(tab || null);
        });
      } catch (err) {
        resolve(null);
      }
    });
  }

  function createTab(props) {
    return new Promise((resolve) => {
      try {
        if (!chrome || !chrome.tabs || typeof chrome.tabs.create !== "function") {
          resolve(null);
          return;
        }
        chrome.tabs.create(props, (tab) => {
          void (chrome.runtime && chrome.runtime.lastError);
          resolve(tab || null);
        });
      } catch (err) {
        resolve(null);
      }
    });
  }

  function focusWindow(windowId) {
    return new Promise((resolve) => {
      try {
        if (windowId == null || !chrome || !chrome.windows || typeof chrome.windows.update !== "function") {
          resolve(false);
          return;
        }
        chrome.windows.update(windowId, { focused: true }, () => {
          void (chrome.runtime && chrome.runtime.lastError);
          resolve(true);
        });
      } catch (err) {
        resolve(false);
      }
    });
  }

  function sendTabMessage(tabId, payload, timeoutMs) {
    return new Promise((resolve) => {
      if (tabId == null || !chrome || !chrome.tabs || typeof chrome.tabs.sendMessage !== "function") {
        resolve({ ok: false, transportError: true, error: "tabs.sendMessage unavailable" });
        return;
      }
      let settled = false;
      const ms = Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0 ? Number(timeoutMs) : 2000;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve({ ok: false, timedOut: true, transportError: true, error: "游戏标签页响应超时" });
      }, ms);

      try {
        chrome.tabs.sendMessage(tabId, payload, (response) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (chrome.runtime && chrome.runtime.lastError) {
            resolve({
              ok: false,
              transportError: true,
              error: String(chrome.runtime.lastError.message || "无法连接游戏标签页")
            });
            return;
          }
          resolve({ ok: true, response });
        });
      } catch (err) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve({
            ok: false,
            transportError: true,
            error: err && err.message ? err.message : String(err)
          });
        }
      }
    });
  }

  function normalizeAlertPrefs(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const cats = src.categories && typeof src.categories === "object" ? src.categories : {};
    const mergedCats = {};
    for (const k of ALERT_CATEGORIES) {
      mergedCats[k] = cats[k] !== undefined ? Boolean(cats[k]) : DEFAULT_ALERT_PREFS.categories[k];
    }
    return {
      enabled: Boolean(src.enabled),
      categories: mergedCats
    };
  }

  function normalizeManualContext(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    return {
      weather: typeof src.weather === "string" ? src.weather.trim() : "",
      activeRaids: Array.isArray(src.activeRaids) ? src.activeRaids.filter((x) => typeof x === "string") : []
    };
  }

  function normalizeUserPrefs(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const clean = (arr) =>
      Array.isArray(arr)
        ? Array.from(new Set(arr.filter((x) => x != null && String(x).trim() !== "").map((x) => String(x).trim())))
        : [];
    const ignoredTargets = clean(src.ignoredTargets);
    const ignoredSet = new Set(ignoredTargets);
    const pinnedTargets = clean(src.pinnedTargets).filter((x) => !ignoredSet.has(x));
    const actionOrder = clean(src.actionOrder);
    const disabledActions = clean(src.disabledActions);
    return { pinnedTargets, ignoredTargets, actionOrder, disabledActions };
  }

  function normalizeAutoLineupPrefs(raw, base) {
    const fallback = base && typeof base === "object" ? base : DEFAULT_AUTO_LINEUP_PREFS;
    const baseModes = fallback.modes && typeof fallback.modes === "object" ? fallback.modes : DEFAULT_AUTO_LINEUP_PREFS.modes;
    const src = raw && typeof raw === "object" ? raw : {};
    const srcModes = src.modes && typeof src.modes === "object" ? src.modes : {};
    const mergedModes = {};
    for (const k of AUTO_LINEUP_MODES) {
      if (srcModes[k] !== undefined) {
        mergedModes[k] = Boolean(srcModes[k]);
      } else if (baseModes[k] !== undefined) {
        mergedModes[k] = Boolean(baseModes[k]);
      } else {
        mergedModes[k] = DEFAULT_AUTO_LINEUP_PREFS.modes[k];
      }
    }
    return {
      enabled: src.enabled !== undefined ? Boolean(src.enabled) : (fallback.enabled !== undefined ? Boolean(fallback.enabled) : DEFAULT_AUTO_LINEUP_PREFS.enabled),
      modes: mergedModes
    };
  }

  function normalizeQolPrefs(raw, base) {
    const fallback = base && typeof base === "object" ? base : DEFAULT_QOL_PREFS;
    const src = raw && typeof raw === "object" ? raw : {};
    const out = {};
    for (const k of QOL_BOOL_KEYS) {
      if (k === "autoPruneShiny") {
        out[k] = (k in src ? src[k] : fallback[k]) !== false;
      } else if (src[k] !== undefined) {
        out[k] = DEFAULT_QOL_PREFS[k] ? Boolean(src[k]) : src[k] === true || src[k] === 1;
      } else if (fallback[k] !== undefined) {
        out[k] = Boolean(fallback[k]);
      } else {
        out[k] = DEFAULT_QOL_PREFS[k];
      }
    }
    const hasFallbackReserve =
      fallback.casinoReserveCoins !== undefined &&
      fallback.casinoReserveCoins !== null &&
      fallback.casinoReserveCoins !== "";
    const parsedFallbackReserve = hasFallbackReserve ? Number(fallback.casinoReserveCoins) : NaN;
    const fallbackReserve =
      Number.isFinite(parsedFallbackReserve) && parsedFallbackReserve >= 0
        ? Math.min(99999999, Math.floor(parsedFallbackReserve))
        : DEFAULT_QOL_PREFS.casinoReserveCoins;
    const hasSrcReserve =
      src.casinoReserveCoins !== undefined &&
      src.casinoReserveCoins !== null &&
      src.casinoReserveCoins !== "";
    const parsedSrcReserve = hasSrcReserve ? Number(src.casinoReserveCoins) : NaN;
    out.casinoReserveCoins =
      Number.isFinite(parsedSrcReserve) && parsedSrcReserve >= 0
        ? Math.min(99999999, Math.floor(parsedSrcReserve))
        : fallbackReserve;
    for(const k of ['huntIds','huntMode','huntOwner','pushOwner','replaySteps','ugAlgorithm','ugCadence'])
      out[k]=src[k]??fallback[k]??DEFAULT_QOL_PREFS[k];
    out.huntIds = Array.isArray(out.huntIds)
      ? [...new Set(out.huntIds.filter(id => Number.isSafeInteger(id) && id > 0))].slice(0, 100) : [];
    if (!["pilot", "queue", "elite", "chapter", "items", "steps"].includes(out.huntMode)) out.huntMode = "pilot";
    if (!out.expAnimSpeed) {
      out.expAnimSkipCutscene = out.expAnimAutoSlotStop = out.expAnimAutoConfirm = false;
    }
    return out;
  }

  function computeBackupContentHash(rawJson) {
    const sourceText = typeof rawJson === "string" ? rawJson : "";
    let hashOne = 2166136261;
    let hashTwo = 33554467;
    for (let i = 0; i < sourceText.length; i++) {
      const charCode = sourceText.charCodeAt(i);
      hashOne = Math.imul(hashOne ^ charCode, 16777619);
      hashTwo = Math.imul(hashTwo ^ (charCode + i), 2654435761);
    }
    return (
      (hashOne >>> 0).toString(16).padStart(8, "0") +
      (hashTwo >>> 0).toString(16).padStart(8, "0") +
      ":" +
      sourceText.length
    );
  }

  function extractBackupMetrics(unpacked) {
    let dexCount = 0;
    let shinyDexCount = 0;
    if (unpacked && unpacked.dex && typeof unpacked.dex === "object") {
      for (const entry of Object.values(unpacked.dex)) {
        if (!entry) continue;
        if (Array.isArray(entry)) {
          if (!entry[0]) continue;
          dexCount++;
          if (entry[3]) shinyDexCount++;
        } else {
          dexCount++;
          if (entry.shiny) shinyDexCount++;
        }
      }
    }
    const badges = Array.isArray(unpacked?.adv?.badges) ? unpacked.adv.badges.length : 0;
    const battles = Math.max(0, Math.floor(+(unpacked?.stats?.battles || 0)));
    let megaCount = 0;
    for (const bucket of [unpacked?.mega?.g, unpacked?.mega?.s]) {
      if (!bucket || typeof bucket !== "object") continue;
      for (const val of Object.values(bucket)) {
        const cnt = Array.isArray(val)
          ? Math.max(0, Math.floor(+val[0] || 0)) + Math.max(0, Math.floor(+val[1] || 0))
          : (typeof val === "number" && Number.isFinite(val) ? Math.max(0, Math.floor(val)) : 0);
        if (cnt > 0) megaCount++;
      }
    }
    return { dexCount, shinyDexCount, badges, battles, megaCount };
  }

  function normalizeBackupRecord(item, fallbackKey) {
    if (!item || typeof item !== "object") return null;
    const rawJson =
      typeof item.rawJson === "string" && item.rawJson.trim()
        ? item.rawJson
        : typeof item.saveRaw === "string" && item.saveRaw.trim()
          ? item.saveRaw
          : "";
    if (!rawJson) return null;

    const slotKey = String(item.slotKey || item.key || fallbackKey || item.who || "").trim();
    const key = String(item.key || slotKey || item.accountKey || item.who || fallbackKey || "").trim();
    if (!key) return null;
    const who = String(item.who || key).trim();
    const accountKey = String(item.accountKey || who).trim();
    const ts = Number(item.lastBackupAt ?? item.savedAt ?? item.updatedAt ?? 0) || 0;
    const createdAt = Number(item.createdAt) || ts;
    const byteSize = Number(item.byteSize ?? item.sizeBytes) || rawJson.length;
    const metrics = item.metrics && typeof item.metrics === "object"
      ? {
          dexCount: Math.max(0, Math.floor(Number(item.metrics.dexCount) || 0)),
          shinyDexCount: Math.max(0, Math.floor(Number(item.metrics.shinyDexCount) || 0)),
          badges: Math.max(0, Math.floor(Number(item.metrics.badges) || 0)),
          battles: Math.max(0, Math.floor(Number(item.metrics.battles) || 0)),
          megaCount: Math.max(0, Math.floor(Number(item.metrics.megaCount) || 0))
        }
      : {
          dexCount: Math.max(0, Math.floor(Number(item.dexOwned) || 0)),
          shinyDexCount: 0,
          badges: 0,
          battles: 0,
          megaCount: 0
        };

    // Store rawJson ONCE in storage (never duplicate saveRaw into chrome.storage.local)
    return {
      key,
      who,
      accountKey,
      slotKey: slotKey || key,
      trainerName: String(item.trainerName || who || key),
      shortId: String(item.shortId || ""),
      isCloud: Boolean(item.isCloud),
      host: String(item.host || ""),
      note: String(item.note || ""),
      lastBackupAt: ts,
      savedAt: ts,
      updatedAt: ts,
      createdAt,
      contentHash: String(item.contentHash || computeBackupContentHash(rawJson)),
      byteSize,
      sizeBytes: byteSize,
      monsCount: Math.max(0, Math.floor(Number(item.monsCount) || 0)),
      dexOwned: Number.isFinite(Number(item.dexOwned)) ? Math.max(0, Math.floor(Number(item.dexOwned))) : metrics.dexCount,
      metrics,
      rawJson
    };
  }

  function formatBackupResponseSlot(record, includeRaw) {
    if (!record || typeof record !== "object") return null;
    if (includeRaw) {
      return Object.assign({}, record, { saveRaw: record.rawJson });
    }
    const copy = Object.assign({}, record);
    delete copy.rawJson;
    delete copy.saveRaw;
    return copy;
  }

  function normalizeBackupMap(raw) {
    const map = Object.create(null);
    if (Array.isArray(raw)) {
      for (const item of raw) {
        const rec = normalizeBackupRecord(item, "");
        if (rec) map[rec.key] = rec;
      }
      return map;
    }
    if (raw && typeof raw === "object") {
      for (const [k, item] of Object.entries(raw)) {
        const rec = normalizeBackupRecord(item, k);
        if (rec) map[rec.key] = rec;
      }
    }
    return map;
  }

  function buildBackupsSummary(map) {
    const entries = Object.values(normalizeBackupMap(map)).sort(
      (a, b) => (Number(b.lastBackupAt || b.updatedAt) || 0) - (Number(a.lastBackupAt || a.updatedAt) || 0)
    );
    return {
      count: entries.length,
      max: MAX_BACKUP_ACCOUNTS,
      latestAt: entries.length ? Number(entries[0].lastBackupAt || entries[0].updatedAt) || 0 : 0,
      accounts: entries.map((e) => ({
        key: e.key,
        who: e.who,
        accountKey: e.accountKey,
        slotKey: e.slotKey,
        trainerName: e.trainerName || e.who,
        shortId: e.shortId || "",
        isCloud: Boolean(e.isCloud),
        host: e.host || "",
        note: e.note || "",
        byteSize: Number(e.byteSize || e.sizeBytes) || (typeof e.rawJson === "string" ? e.rawJson.length : 0),
        sizeBytes: Number(e.sizeBytes || e.byteSize) || (typeof e.rawJson === "string" ? e.rawJson.length : 0),
        monsCount: Number(e.monsCount) || 0,
        dexOwned: Number(e.dexOwned ?? e.metrics?.dexCount) || 0,
        metrics: e.metrics || null,
        contentHash: e.contentHash || "",
        lastBackupAt: Number(e.lastBackupAt || e.updatedAt) || 0,
        savedAt: Number(e.savedAt || e.lastBackupAt || e.updatedAt) || 0,
        updatedAt: Number(e.updatedAt || e.lastBackupAt) || 0,
        createdAt: Number(e.createdAt) || Number(e.lastBackupAt || e.updatedAt) || 0
      }))
    };
  }

  const FRIEND_GIFT_LEVELS = Object.freeze([1, 15, 40, 80]);
  const FRIEND_STAT_BONUS = Object.freeze([1.03, 1.06, 1.1, 1.15]);
  const FRIEND_LOOT_BONUS = Object.freeze([0.03, 0.06, 0.1, 0.15]);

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
      } catch (_) {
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

  function sanitizeFriendsSnapshot(raw, meta, saveSource) {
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
    const hasSaveFp = flFpMap !== null;

    const list = [];
    const seen = new Set();
    for (const f of rawList) {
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
      for (const m of rawLend.slice(0, 6)) {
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
      owner: typeof src.owner === "string" ? src.owner : null,
      at: isValidNum(src.at) ? Number(src.at) : Date.now(),
      origin: typeof src.origin === "string" ? src.origin : (meta && meta.origin ? String(meta.origin) : ""),
      tabId: meta && Number.isInteger(meta.tabId) ? meta.tabId : null
    };
  }

  function mergeFriendsWithSave(friendsInput, saveSource) {
    if (!friendsInput) return friendsInput;
    if (friendsInput.owner) {
      const save = typeof saveSource === "string" ? getCore().Overlay.unpackSave(saveSource) : saveSource;
      const trainer = save?.trainer;
      if (!trainer || friendsInput.owner !== JSON.stringify([trainer.id, trainer.since])) return [];
    }
    const flFpMap = extractSaveFriendFpMap(saveSource);
    if (flFpMap === null) return friendsInput;
    if (Array.isArray(friendsInput)) {
      const hasFriendRecord = friendsInput.some(
        (e) => e && typeof e === "object" && !(e.id != null && (String(e.uid || "").startsWith("f:") || e.isLent || e.is_lent))
      );
      if (!hasFriendRecord) return friendsInput;
      const out = [];
      for (const e of friendsInput) {
        if (!e || typeof e !== "object") continue;
        if (e.id != null && (String(e.uid || "").startsWith("f:") || e.isLent || e.is_lent)) {
          out.push(e);
        } else {
          const merged = sanitizeFriendsSnapshot({ list: [e] }, null, { fl: { fp: flFpMap } });
          if (merged.list.length > 0) out.push(merged.list[0]);
        }
      }
      return out;
    }
    if (typeof friendsInput === "object") {
      if (Array.isArray(friendsInput.offers) && !Array.isArray(friendsInput.list) && !Array.isArray(friendsInput.friends)) {
        return friendsInput;
      }
      return sanitizeFriendsSnapshot(
        friendsInput,
        { origin: friendsInput.origin, tabId: friendsInput.tabId },
        { fl: { fp: flFpMap } }
      );
    }
    return friendsInput;
  }

  function buildFriendsSummary(snapshot) {
    const snap = snapshot && typeof snapshot === "object" ? snapshot : null;
    const list = snap && Array.isArray(snap.list) ? snap.list : [];
    let lendMonCount = 0;
    for (const f of list) {
      if (f && Array.isArray(f.lend)) lendMonCount += f.lend.length;
    }
    return {
      available: list.length > 0,
      friendCount: list.length,
      lendMonCount,
      updatedAt: snap && isValidNum(snap.at) ? Number(snap.at) : 0
    };
  }

  async function getLatestFriendsSnapshot() {
    if (latestFriendsSnapshot && Array.isArray(latestFriendsSnapshot.list)) {
      return latestFriendsSnapshot;
    }
    const sess = await sessionGet([STORAGE_KEYS.FRIENDS_SESSION]);
    if (sess && sess[STORAGE_KEYS.FRIENDS_SESSION]) {
      latestFriendsSnapshot = sess[STORAGE_KEYS.FRIENDS_SESSION];
      return latestFriendsSnapshot;
    }
    return null;
  }

  async function getLatestUgPlan() {
    if (latestUgPlan && typeof latestUgPlan === "object") {
      return latestUgPlan;
    }
    const sess = await sessionGet([STORAGE_KEYS.UG_PLAN_SESSION]);
    if (sess && sess[STORAGE_KEYS.UG_PLAN_SESSION] && typeof sess[STORAGE_KEYS.UG_PLAN_SESSION] === "object") {
      latestUgPlan = sess[STORAGE_KEYS.UG_PLAN_SESSION];
      return latestUgPlan;
    }
    return null;
  }

  function broadcastUgPlanUpdate(plan) {
    if (!chrome || !chrome.runtime || typeof chrome.runtime.sendMessage !== "function") return;
    try {
      chrome.runtime.sendMessage({ type: "PCG_UG_PLAN_SYNC", plan, payload: plan }, () => {
        void (chrome.runtime && chrome.runtime.lastError);
      });
    } catch (_) {
      // Ignore when no Side Panel or extension view is listening
    }
  }

  function deriveWhoKey(save, live) {
    let raw = null;
    if (save && typeof save === "object") {
      const tr = save.trainer;
      if (tr && typeof tr === "object") {
        if (tr.since != null && tr.id != null) {
          raw = `${tr.since}-${tr.id}`;
        } else if (tr.id != null) {
          raw = `trainer-${tr.id}`;
        } else if (tr.name) {
          raw = tr.name;
        }
      }
      if (!raw) {
        raw =
          save.uid ||
          save.id ||
          save.playerId ||
          (save.player && (save.player.id || save.player.name)) ||
          save.name ||
          null;
      }
    }
    if (!raw) {
      raw = (live && live.host) || (live && live.origin) || "default";
    }
    const clean = String(raw).trim().replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 48);
    return clean || "default";
  }

  function alertStorageKey(who) {
    return STORAGE_KEYS.ALERT_PREFIX + (who || "default");
  }

  function prefsStorageKey(who) {
    return STORAGE_KEYS.PREFS_PREFIX + (who || "default");
  }

  function runtimeSessionKey(who) {
    return STORAGE_KEYS.RUNTIME_SESSION_PREFIX + (who || "default");
  }

  function isAlertIgnored(alert, ignoredSet) {
    if (!alert || !ignoredSet || ignoredSet.size === 0) return false;
    if (alert.targetKey && ignoredSet.has(String(alert.targetKey))) return true;
    if (Array.isArray(alert.targetIds) && alert.targetIds.length > 0) {
      return alert.targetIds.every((id) => ignoredSet.has(String(id)));
    }
    if (alert.targetId != null && ignoredSet.has(String(alert.targetId))) return true;
    return false;
  }

  function buildPlannerContext(live, manualContext, nowOverride, userPrefs) {
    const ctx = {};
    const refNow = isValidNum(nowOverride) ? Number(nowOverride) : Date.now();
    if (live && live.clockRaw != null && live.clockRaw !== "") {
      const syncedAt = isValidNum(live.syncedAt) ? Number(live.syncedAt) : null;
      const isFresh = syncedAt != null && Math.abs(refNow - syncedAt) <= 15000;
      const rawNum = Number(live.clockRaw);
      if (isValidNum(live.clockRaw) && rawNum > 1e11) {
        // pokecatch.clock stores an epoch ms timestamp; compute offset against syncedAt and ignore < 30s drift (matching a.Clock)
        if (syncedAt != null) {
          const drift = Math.round(rawNum - syncedAt);
          if (Math.abs(drift) >= 30000) {
            ctx.clockRaw = JSON.stringify({ offset: drift });
          } else if (isFresh) {
            ctx.clockRaw = JSON.stringify({ offset: 0 });
          }
        }
      } else if (isFresh) {
        ctx.clockRaw = live.clockRaw;
      } else if (typeof live.clockRaw === "string") {
        try {
          const parsed = JSON.parse(live.clockRaw);
          if (parsed && typeof parsed === "object" && isValidNum(parsed.offset) && Math.abs(Number(parsed.offset)) >= 30000) {
            ctx.clockRaw = JSON.stringify({ offset: Math.round(Number(parsed.offset)) });
          }
        } catch (_) {
          // Stale or unparseable clockRaw: omit so gameNow never freezes
        }
      }
    }
    if (isValidNum(nowOverride)) {
      ctx.now = Number(nowOverride);
    }
    if (manualContext && manualContext.weather) {
      ctx.weather = manualContext.weather;
    }
    if (manualContext && Array.isArray(manualContext.activeRaids) && manualContext.activeRaids.length > 0) {
      ctx.activeRaids = manualContext.activeRaids;
    }
    if (userPrefs && typeof userPrefs === "object") {
      ctx.prefs = normalizeUserPrefs(userPrefs);
    }
    return ctx;
  }

  function buildHudSummary(plan, live, who, pendingAlertsCount, nowMs) {
    const nonIgnoredTasks = (plan.tasks || []).filter((t) => !t.ignored);
    const top = nonIgnoredTasks[0] || null;
    const p0Count = (plan.byTier.P0 || []).filter((t) => !t.ignored).length;
    const p1Count = (plan.byTier.P1 || []).filter((t) => !t.ignored).length;
    const rawActiveRaids = plan.world && plan.world.activeRaids;
    const activeRaidCount = Array.isArray(rawActiveRaids)
      ? rawActiveRaids.length
      : rawActiveRaids && typeof rawActiveRaids === "object"
        ? Object.keys(rawActiveRaids).length
        : 0;
    return {
      hasSave: true,
      who,
      source: live.source || "live",
      host: live.host || live.origin || "pokecatch",
      syncedAt: live.syncedAt || nowMs,
      evaluatedAt: nowMs,
      topTask: top
        ? {
            id: top.id,
            tier: top.tier,
            score: top.score,
            kind: top.kind,
            title: top.title,
            routeZh: top.routeZh || "",
            advisoryOnly: Boolean(top.advisoryOnly),
            remainingMin: top.remainingMin ?? null,
            pinned: Boolean(top.pinned)
          }
        : null,
      p0Count,
      p1Count,
      pendingPickupCount: plan.megas.summary.pendingPickupCount,
      megaNormal: plan.megas.summary.normalOwnedCount,
      megaShiny: plan.megas.summary.shinyOwnedCount,
      megaFull: plan.megas.summary.fullDoneCount,
      megaTotal: plan.megas.summary.total,
      dexOwned: plan.dex.summary.owned,
      dexTotal: plan.dex.summary.total,
      paris: {
        dateKey: plan.paris.dateKey,
        weekday: plan.paris.weekday,
        hour: plan.paris.hour,
        minute: plan.paris.minute,
        phase: plan.paris.phase,
        isTuesday: plan.paris.isTuesday,
        nextPhaseChangeMin: plan.paris.nextPhaseChangeMin
      },
      world: plan.world
        ? {
            slot: plan.world.slot,
            remainingMinInSlot: plan.world.remainingMinInSlot,
            isDeterministic: Boolean(plan.world.isDeterministic),
            manualWeatherOverride: Boolean(plan.world.manualWeatherOverride),
            activeRaidCount
          }
        : null,
      pendingAlertsCount
    };
  }

  function updateActionBadge(summary) {
    if (!chrome || !chrome.action || typeof chrome.action.setBadgeText !== "function") return;
    try {
      if (!summary || !summary.hasSave) {
        chrome.action.setBadgeText({ text: "" });
        return;
      }
      if (summary.pendingPickupCount > 0) {
        chrome.action.setBadgeBackgroundColor({ color: "#d94834" });
        chrome.action.setBadgeText({ text: String(summary.pendingPickupCount) });
      } else if (summary.p0Count > 0) {
        chrome.action.setBadgeBackgroundColor({ color: "#b45309" });
        chrome.action.setBadgeText({ text: "P0" });
      } else {
        chrome.action.setBadgeText({ text: "" });
      }
    } catch (err) {
      // Ignore badge API errors in restricted contexts
    }
  }

  function getNotificationIconUrl() {
    if (chrome && chrome.runtime && typeof chrome.runtime.getURL === "function") {
      return chrome.runtime.getURL("icons/icon128.png");
    }
    return "icons/icon128.png";
  }

  function emitDesktopNotification(alert) {
    if (!chrome || !chrome.notifications || typeof chrome.notifications.create !== "function") {
      return Promise.resolve(null);
    }
    const notifId = `${NOTIF_PREFIX}${alert.dedupeKey}:${alert.at}:${++notifSeq}`;
    const opts = {
      type: "basic",
      iconUrl: getNotificationIconUrl(),
      title: alert.title || "Poke'Catch 伴侣提醒",
      message: alert.body || "",
      priority: alert.severity === "P0" ? 2 : 1
    };
    return new Promise((resolve) => {
      try {
        chrome.notifications.create(notifId, opts, (createdId) => {
          void (chrome.runtime && chrome.runtime.lastError);
          resolve(createdId || notifId);
        });
      } catch (err) {
        resolve(null);
      }
    });
  }

  function evaluateAndNotify(reason, opts) {
    const run = () => evaluateAndNotifyImpl(reason, opts);
    const next = evalQueue.then(run, run);
    evalQueue = next.catch(() => {});
    return next;
  }

  async function evaluateAndNotifyImpl(reason, opts) {
    const { Overlay, Planner, Watcher } = getCore();
    if (!Overlay || !Planner || !Watcher) {
      return { ok: false, error: "Core modules not loaded" };
    }

    const nowOverride = opts && opts.now != null ? opts.now : undefined;
    const nowMs = isValidNum(nowOverride) ? Number(nowOverride) : Date.now();
    const stored = await storageGet([
      STORAGE_KEYS.LIVE,
      STORAGE_KEYS.ALERT_PREFS,
      STORAGE_KEYS.MANUAL_CONTEXT
    ]);

    const live = stored[STORAGE_KEYS.LIVE];
    if (!live || !live.saveRaw) {
      updateActionBadge(null);
      return { ok: true, hasSave: false, alerts: [], dispatched: [] };
    }

    const save = Overlay.unpackSave(live.saveRaw);
    if (!save) {
      return { ok: false, error: "Invalid save payload" };
    }

    const who = live.who || deriveWhoKey(save, live);
    const alertKey = alertStorageKey(who);
    const prefsKey = prefsStorageKey(who);
    const perWhoStored = await storageGet([alertKey, prefsKey]);
    const prevState = Watcher.createState(perWhoStored[alertKey]);
    const userPrefs = normalizeUserPrefs(perWhoStored[prefsKey]);

    const alertPrefs = normalizeAlertPrefs(stored[STORAGE_KEYS.ALERT_PREFS]);
    const manualContext = normalizeManualContext(stored[STORAGE_KEYS.MANUAL_CONTEXT]);
    const ctx = buildPlannerContext(live, manualContext, nowOverride, userPrefs);

    const plan = Planner.buildPriorityPlan(save, ctx);
    const watchRes = Watcher.collectAlerts(plan, prevState, { now: plan.now });
    const ignoredSet = new Set(userPrefs.ignoredTargets);
    const activeAlerts = watchRes.alerts.filter((a) => !isAlertIgnored(a, ignoredSet));

    const nextFired = Watcher.resetExpired(prevState.firedMap, plan.now);
    const dispatched = [];

    if (alertPrefs.enabled) {
      for (const alert of activeAlerts) {
        if (!ALERT_CATEGORIES.includes(alert.kind)) continue;
        if (!alertPrefs.categories[alert.kind]) continue;
        nextFired[alert.dedupeKey] = plan.now;
        dispatched.push(alert);
        await emitDesktopNotification(alert);
      }
    }

    const persistedAlertState = Object.assign({}, watchRes.nextState, {
      firedMap: nextFired,
      lastSerial: save.lastTick ?? live.syncedAt ?? prevState.lastSerial,
      lastCheckedAt: nowMs,
      lastReason: reason || "tick"
    });

    const summary = buildHudSummary(plan, live, who, activeAlerts.length, nowMs);

    const writeBatch = {};
    writeBatch[alertKey] = persistedAlertState;
    writeBatch[STORAGE_KEYS.SUMMARY] = summary;
    await storageSet(writeBatch);

    updateActionBadge(summary);

    return {
      ok: true,
      hasSave: true,
      who,
      summary,
      world: plan.world || null,
      userPrefs,
      alerts: activeAlerts,
      dispatched
    };
  }

  function isGameTabUrl(url) {
    return typeof url === "string" && GAME_URL_RE.test(url.trim());
  }

  function isMissingReceiverError(errMsg) {
    return typeof errMsg === "string" && MISSING_RECEIVER_RE.test(errMsg);
  }

  function sleepMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function findCandidateGameTabs(preferredTabId) {
    let tabs = await queryTabs({ url: MIRROR_PATTERNS });
    if (!tabs.length) {
      const allTabs = await queryTabs({});
      tabs = allTabs.filter((t) => t && (isGameTabUrl(t.url) || isGameTabUrl(t.pendingUrl)));
    }
    if (!tabs.length) return [];

    let wantId = preferredTabId;
    if (wantId == null) {
      const stored = await storageGet([STORAGE_KEYS.LIVE]);
      if (stored[STORAGE_KEYS.LIVE] && Number.isInteger(stored[STORAGE_KEYS.LIVE].tabId)) {
        wantId = stored[STORAGE_KEYS.LIVE].tabId;
      }
    }

    const scoreTab = (t) => {
      let s = 0;
      const alive = !t.discarded && !t.frozen && t.status !== "unloaded";
      if (alive) s += 100;
      if (t.status === "complete") s += 10;
      if (t.active) s += 40;
      if (wantId != null && t.id === wantId) s += 20;
      return s;
    };

    return tabs.slice().sort((a, b) => scoreTab(b) - scoreTab(a));
  }

  async function findTargetGameTab(preferredTabId) {
    const candidates = await findCandidateGameTabs(preferredTabId);
    return candidates[0] || null;
  }

  function getTabById(tabId) {
    return new Promise((resolve) => {
      try {
        if (!chrome || !chrome.tabs || typeof chrome.tabs.get !== "function") {
          resolve({ available: false, tab: null, error: null });
          return;
        }
        chrome.tabs.get(tabId, (tab) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            resolve({
              available: true,
              tab: null,
              error: String(chrome.runtime.lastError.message || "tab_not_found")
            });
            return;
          }
          resolve({ available: true, tab: tab || null, error: null });
        });
      } catch (err) {
        resolve({
          available: true,
          tab: null,
          error: err && err.message ? err.message : String(err)
        });
      }
    });
  }

  // Executed inside the target tab's current-extension ISOLATED world (must remain 100% self-contained).
  function probeContentRuntimeInTab(expectedRuntimeId, markerKey) {
    const hasChromeRuntime = typeof chrome !== "undefined" && Boolean(chrome && chrome.runtime);
    const activeRuntimeId =
      hasChromeRuntime && typeof chrome.runtime.id === "string" ? chrome.runtime.id : "";
    const effectiveRuntimeId = expectedRuntimeId || activeRuntimeId || "__pcg_runtime__";
    const runtimeMatches = !expectedRuntimeId
      ? (!hasChromeRuntime || Boolean(activeRuntimeId))
      : (!hasChromeRuntime || activeRuntimeId === expectedRuntimeId);

    const hasContentSync = Boolean(window.PcgContentSync && window.PcgContentSync.__installed);
    const hasQolCore = Boolean(window.PCG_QOL && window.PCG_QOL.__initialized);
    const hasPccStarted = Boolean(window.__PCC_STARTED__);
    const stampedRuntimeId = typeof window[markerKey] === "string" ? window[markerKey] : "";
    const stampedMatch = Boolean(stampedRuntimeId && stampedRuntimeId === effectiveRuntimeId);
    const alreadyActive = Boolean(
      runtimeMatches && (stampedMatch || hasContentSync || hasQolCore || hasPccStarted)
    );

    const readyState =
      typeof document !== "undefined" && document && document.readyState
        ? String(document.readyState)
        : "";
    const href =
      typeof location !== "undefined" && location && location.href
        ? String(location.href)
        : "";
    const gameUrlRe = /^https:\/\/(?:[a-z0-9-]+\.)*pokecatch-online\.(?:app|netlify\.app|pages\.dev)(?:\/|$|\?|#)/i;
    const isDocumentComplete = !readyState || readyState === "complete";
    const isGameHref = !href || gameUrlRe.test(href);

    let claimed = false;
    if (!alreadyActive && isDocumentComplete && isGameHref) {
      try {
        window[markerKey] = effectiveRuntimeId;
        claimed = true;
      } catch (_) {
        claimed = false;
      }
    }

    return {
      alreadyActive,
      claimed,
      notReady: !isDocumentComplete,
      notGameUrl: !isGameHref,
      hasContentSync,
      hasQolCore,
      hasPccStarted,
      stampedRuntimeId,
      activeRuntimeId,
      readyState,
      href
    };
  }

  // Best-effort rollback executed inside the target tab if isolated injection throws before core scripts load.
  function releaseContentRuntimeMarkerInTab(expectedRuntimeId, markerKey) {
    const hasContentSync = Boolean(window.PcgContentSync && window.PcgContentSync.__installed);
    const hasQolCore = Boolean(window.PCG_QOL && window.PCG_QOL.__initialized);
    const hasPccStarted = Boolean(window.__PCC_STARTED__);
    if (!hasContentSync && !hasQolCore && !hasPccStarted) {
      if (!expectedRuntimeId || window[markerKey] === expectedRuntimeId) {
        try {
          delete window[markerKey];
        } catch (_) {
          window[markerKey] = "";
        }
      }
    }
  }

  async function probeTabRuntimeState(tabId) {
    const runtimeId =
      chrome && chrome.runtime && typeof chrome.runtime.id === "string" ? chrome.runtime.id : "";
    const results = await chrome.scripting.executeScript({
      target: { tabId, allFrames: false },
      func: probeContentRuntimeInTab,
      args: [runtimeId, RUNTIME_INJECT_MARKER]
    });
    const first = Array.isArray(results) && results[0] ? results[0] : null;
    return first && first.result && typeof first.result === "object" ? first.result : null;
  }

  async function injectGameTabScripts(tabId, opts) {
    const numericTabId = Number(tabId);
    if (tabId == null || !Number.isInteger(numericTabId) || numericTabId < 0) {
      return { ok: false, error: "invalid_tab_id" };
    }
    if (!chrome || !chrome.scripting || typeof chrome.scripting.executeScript !== "function") {
      return { ok: false, error: "scripting_api_unavailable" };
    }
    if (injectingTabs.has(numericTabId)) {
      return injectingTabs.get(numericTabId);
    }

    const runtimeId =
      chrome && chrome.runtime && typeof chrome.runtime.id === "string" ? chrome.runtime.id : "";
    const effectiveRuntimeId = runtimeId || "__pcg_runtime__";
    const providedTab = opts && opts.tab && typeof opts.tab === "object" ? opts.tab : null;

    const task = (async () => {
      let claimedMarker = false;
      try {
        const tabLookup = await getTabById(numericTabId);
        if (tabLookup.available && !tabLookup.tab) {
          return { ok: false, error: tabLookup.error || "tab_not_found", tabId: numericTabId };
        }
        const tabInfo = tabLookup.tab || providedTab;
        if (tabInfo) {
          if (tabInfo.discarded || tabInfo.frozen || tabInfo.status === "unloaded") {
            return { ok: false, skipped: true, reason: "tab_unloaded", tabId: numericTabId };
          }
          // Never dynamically inject while a tab is still loading: manifest.json content_scripts
          // automatically injects at document_start / document_idle.
          if (tabInfo.status && tabInfo.status !== "complete") {
            return { ok: false, skipped: true, reason: "tab_loading", tabId: numericTabId };
          }
          if (tabInfo.url && !isGameTabUrl(tabInfo.url)) {
            return { ok: false, skipped: true, reason: "not_game_tab", tabId: numericTabId };
          }
        }

        const probe = await probeTabRuntimeState(numericTabId);
        if (!probe) {
          return { ok: false, error: "probe_no_result", tabId: numericTabId };
        }
        if (probe.alreadyActive) {
          return {
            ok: true,
            alreadyActive: true,
            skipped: true,
            injected: false,
            tabId: numericTabId
          };
        }
        if (probe.notReady) {
          return {
            ok: false,
            skipped: true,
            reason: "tab_loading",
            readyState: probe.readyState || "",
            tabId: numericTabId
          };
        }
        if (probe.notGameUrl) {
          return {
            ok: false,
            skipped: true,
            reason: "not_game_tab",
            tabId: numericTabId
          };
        }
        claimedMarker = Boolean(probe.claimed);

        const manifest = chrome.runtime && typeof chrome.runtime.getManifest === "function"
          ? chrome.runtime.getManifest()
          : null;
        const groups = Array.isArray(manifest && manifest.content_scripts) ? manifest.content_scripts : [];
        if (!groups.length) {
          if (claimedMarker) {
            try {
              await chrome.scripting.executeScript({
                target: { tabId: numericTabId, allFrames: false },
                func: releaseContentRuntimeMarkerInTab,
                args: [effectiveRuntimeId, RUNTIME_INJECT_MARKER]
              });
            } catch (_) {
              // Ignore marker cleanup errors
            }
          }
          return { ok: false, error: "no_manifest_content_scripts", tabId: numericTabId };
        }

        const mainGroups = groups.filter((g) => g && g.world === "MAIN" && Array.isArray(g.js) && g.js.length);
        const isoGroups = groups.filter((g) => g && g.world !== "MAIN" && Array.isArray(g.js) && g.js.length);

        for (const g of mainGroups) {
          try {
            await chrome.scripting.executeScript({
              target: { tabId: numericTabId, allFrames: false },
              files: g.js,
              world: "MAIN"
            });
          } catch (err) {
            // Non-fatal: MAIN world bridge is optional; isolated world content-sync still connects save & RPCs
          }
        }
        for (const g of isoGroups) {
          await chrome.scripting.executeScript({
            target: { tabId: numericTabId, allFrames: false },
            files: g.js
          });
        }
        await sleepMs(260);
        return {
          ok: true,
          alreadyActive: false,
          skipped: false,
          injected: true,
          tabId: numericTabId
        };
      } catch (err) {
        if (claimedMarker) {
          try {
            await chrome.scripting.executeScript({
              target: { tabId: numericTabId, allFrames: false },
              func: releaseContentRuntimeMarkerInTab,
              args: [effectiveRuntimeId, RUNTIME_INJECT_MARKER]
            });
          } catch (_) {
            // Ignore marker cleanup errors
          }
        }
        return { ok: false, error: err && err.message ? err.message : String(err), tabId: numericTabId };
      } finally {
        injectingTabs.delete(numericTabId);
      }
    })();

    injectingTabs.set(numericTabId, task);
    return task;
  }

  async function sendGameTabMessageWithRecovery(preferredTabId, payload, timeoutMs) {
    const candidates = await findCandidateGameTabs(preferredTabId);
    if (!candidates.length) {
      return {
        ok: false,
        tab: null,
        tabFound: false,
        needsReload: false,
        error: "未检测到打开的 Poke'Catch 游戏标签页"
      };
    }

    let lastErr = "";
    let firstTab = candidates[0];
    let skippedForLoading = false;
    for (const tab of candidates) {
      if (!tab || tab.id == null) continue;
      const sent = await sendTabMessage(tab.id, payload, timeoutMs);
      if (sent && sent.ok) {
        return {
          ok: true,
          tab,
          tabFound: true,
          needsReload: false,
          response: sent.response
        };
      }
      lastErr = (sent && sent.error) || "";
      if (tab.status === "loading") {
        skippedForLoading = true;
        continue;
      }
      const tabComplete = !tab.status || tab.status === "complete";
      const canRecover =
        isMissingReceiverError(lastErr) &&
        !tab.discarded &&
        !tab.frozen &&
        tabComplete &&
        (!tab.url || isGameTabUrl(tab.url));
      if (canRecover) {
        const inj = await injectGameTabScripts(tab.id, { tab });
        if (inj && inj.reason === "tab_loading") {
          skippedForLoading = true;
          continue;
        }
        if (inj && inj.ok) {
          const retry = await sendTabMessage(tab.id, payload, timeoutMs);
          if (retry && retry.ok) {
            return {
              ok: true,
              tab,
              tabFound: true,
              recovered: !inj.skipped,
              needsReload: false,
              response: retry.response
            };
          }
          lastErr = (retry && retry.error) || lastErr;
        }
      }
    }

    if (skippedForLoading && candidates.every((t) => !t || t.status === "loading" || t.discarded || t.frozen)) {
      return {
        ok: false,
        tab: firstTab,
        tabFound: true,
        loading: true,
        needsReload: false,
        error: "游戏标签页正在加载中，请稍候重试"
      };
    }

    return {
      ok: false,
      tab: firstTab,
      tabFound: true,
      needsReload: true,
      error: isMissingReceiverError(lastErr)
        ? "已检测到游戏标签页但扩展尚未注入，请刷新游戏页或点击「刷新游戏页重连」"
        : (lastErr || "游戏标签页暂未响应，请刷新游戏页后重试")
    };
  }

  async function reinjectOpenGameTabs() {
    if (reinjectInFlight) {
      return reinjectInFlight;
    }
    const run = (async () => {
      const summary = { checked: 0, alreadyActive: 0, injected: 0, skipped: 0, failed: 0 };
      try {
        const candidates = await findCandidateGameTabs();
        for (const tab of candidates) {
          if (!tab || tab.id == null) continue;
          if (tab.discarded || tab.frozen || tab.status === "unloaded") {
            summary.skipped++;
            continue;
          }
          // Skip tabs still loading: manifest.json content_scripts will inject them automatically.
          if (tab.status && tab.status !== "complete") {
            summary.skipped++;
            continue;
          }
          if (tab.url && !isGameTabUrl(tab.url)) {
            summary.skipped++;
            continue;
          }
          summary.checked++;
          const ping = await sendTabMessage(tab.id, { type: "PCG_FORCE_READ_SAVE" }, 700);
          if (ping && ping.ok) {
            summary.alreadyActive++;
            if (ping.response && typeof ping.response.saveRaw === "string" && ping.response.saveRaw.trim()) {
              await handleSyncSave(ping.response, { tabId: tab.id });
            }
            continue;
          }
          if (isMissingReceiverError(ping && ping.error)) {
            const inj = await injectGameTabScripts(tab.id, { tab });
            if (inj && inj.ok) {
              if (inj.alreadyActive) {
                summary.alreadyActive++;
              } else {
                summary.injected++;
              }
              const after = await sendTabMessage(tab.id, { type: "PCG_FORCE_READ_SAVE" }, 1200);
              if (after && after.ok && after.response && typeof after.response.saveRaw === "string" && after.response.saveRaw.trim()) {
                await handleSyncSave(after.response, { tabId: tab.id });
              }
            } else if (inj && inj.skipped) {
              summary.skipped++;
            } else {
              summary.failed++;
            }
          } else {
            summary.skipped++;
          }
        }
      } catch (err) {
        // Ignore install/update reinject failures
      } finally {
        reinjectInFlight = null;
      }
      return summary;
    })();
    reinjectInFlight = run;
    return run;
  }

  async function handleReloadGameTab(payload) {
    const opts = payload && typeof payload === "object" ? payload : {};
    const tab = await findTargetGameTab(Number.isInteger(opts.tabId) ? opts.tabId : undefined);
    if (!tab || tab.id == null) {
      return { ok: false, tabFound: false, error: "未检测到打开的 Poke'Catch 游戏标签页" };
    }
    try {
      if (chrome && chrome.tabs && typeof chrome.tabs.reload === "function") {
        await new Promise((resolve) => {
          chrome.tabs.reload(tab.id, { bypassCache: false }, () => {
            void (chrome.runtime && chrome.runtime.lastError);
            resolve();
          });
        });
        if (opts.focus) {
          await updateTab(tab.id, { active: true });
          if (tab.windowId != null) await focusWindow(tab.windowId);
        }
        return { ok: true, tabFound: true, tabId: tab.id, reloaded: true };
      }
      return { ok: false, tabFound: true, error: "tabs.reload unavailable" };
    } catch (err) {
      return { ok: false, tabFound: true, error: err && err.message ? err.message : String(err) };
    }
  }

  async function handleSyncSave(payload, meta) {
    const { Overlay } = getCore();
    if (!payload || typeof payload.saveRaw !== "string" || !payload.saveRaw.trim()) {
      return { ok: false, error: "Empty save payload" };
    }
    const unpacked = Overlay.unpackSave(payload.saveRaw);
    if (!unpacked) {
      return { ok: false, error: "Unable to parse save JSON" };
    }

    const nowMs = isValidNum(payload.syncedAt) ? Number(payload.syncedAt) : Date.now();
    const origin = typeof payload.origin === "string" ? payload.origin : "";
    const host = typeof payload.host === "string" ? payload.host : origin;
    const tabId =
      meta && Number.isInteger(meta.tabId)
        ? meta.tabId
        : Number.isInteger(payload.tabId)
          ? payload.tabId
          : null;

    const live = {
      saveRaw: payload.saveRaw,
      clockRaw: payload.clockRaw != null ? String(payload.clockRaw) : null,
      url: typeof payload.url === "string" ? payload.url : "",
      origin,
      host,
      source: "live",
      fileName: null,
      syncedAt: nowMs,
      who: deriveWhoKey(unpacked, { origin, host }),
      saveSerial: unpacked.lastTick ?? nowMs,
      tabId
    };

    const batch = {};
    batch[STORAGE_KEYS.LIVE] = live;
    await storageSet(batch);

    const evalRes = await evaluateAndNotify("sync");
    return {
      ok: true,
      who: live.who,
      live,
      summary: evalRes.summary || null,
      dispatchedCount: evalRes.dispatched ? evalRes.dispatched.length : 0
    };
  }

  async function handleImportManual(payload) {
    const { Overlay } = getCore();
    if (!payload || typeof payload.saveRaw !== "string" || !payload.saveRaw.trim()) {
      return { ok: false, error: "请提供有效的存档 JSON 内容" };
    }
    const unpacked = Overlay.unpackSave(payload.saveRaw);
    if (!unpacked) {
      return { ok: false, error: "无法解析该存档 JSON，请检查格式（支持原始 JSON 与 fmt:2 压缩格式）" };
    }

    const nowMs = isValidNum(payload.syncedAt) ? Number(payload.syncedAt) : Date.now();
    const fileName = typeof payload.fileName === "string" && payload.fileName ? payload.fileName : "manual-save.json";
    const live = {
      saveRaw: payload.saveRaw,
      clockRaw: null,
      url: "manual://import",
      origin: "manual",
      host: fileName,
      source: "manual",
      fileName,
      syncedAt: nowMs,
      who: deriveWhoKey(unpacked, { origin: "manual", host: fileName }),
      saveSerial: unpacked.lastTick ?? nowMs,
      tabId: null
    };

    const batch = {};
    batch[STORAGE_KEYS.LIVE] = live;
    await storageSet(batch);

    const evalRes = await evaluateAndNotify("manual_import");
    return {
      ok: true,
      who: live.who,
      live,
      summary: evalRes.summary || null
    };
  }

  async function handleClearSave() {
    await storageRemove([STORAGE_KEYS.LIVE, STORAGE_KEYS.SUMMARY]);
    updateActionBadge(null);
    return { ok: true };
  }

  async function handleResetAlerts(payload) {
    const stored = await storageGet([STORAGE_KEYS.LIVE]);
    const live = stored[STORAGE_KEYS.LIVE];
    const who = (payload && payload.who) || (live && live.who) || "default";
    const alertKey = alertStorageKey(who);
    const { Watcher } = getCore();
    const fresh = Watcher ? Watcher.createState() : { firedMap: {} };
    const batch = {};
    batch[alertKey] = fresh;
    await storageSet(batch);
    return { ok: true, who };
  }

  let userPrefsWriteChain = Promise.resolve();

  function handleSetUserPrefs(payload) {
    const task = userPrefsWriteChain.then(() => handleSetUserPrefsImpl(payload));
    userPrefsWriteChain = task.catch(() => {});
    return task;
  }

  async function handleSetUserPrefsImpl(payload) {
    const stored = await storageGet([STORAGE_KEYS.LIVE]);
    const live = stored[STORAGE_KEYS.LIVE];
    const who = (payload && payload.who) || (live && live.who) || "default";
    const pKey = prefsStorageKey(who);
    const prevStored = await storageGet([pKey]);
    const prevRaw = prevStored[pKey];
    const prevPrefs = normalizeUserPrefs(prevRaw);
    const prevUpdatedAt = Number(prevRaw && prevRaw.updatedAt) || 0;
    const incomingUpdatedAt = Number(
      (payload && payload.updatedAt)
      || (payload && payload.prefs && payload.prefs.updatedAt)
      || 0
    ) || 0;
    if (incomingUpdatedAt > 0 && prevUpdatedAt > incomingUpdatedAt) {
      return {
        ok: true,
        stale: true,
        who,
        userPrefs: prevPrefs
      };
    }
    const patch =
      payload && payload.prefs && typeof payload.prefs === "object"
        ? payload.prefs
        : payload && typeof payload === "object"
          ? payload
          : {};
    const mergedInput = {
      pinnedTargets: Object.prototype.hasOwnProperty.call(patch, "pinnedTargets")
        ? patch.pinnedTargets
        : prevPrefs.pinnedTargets,
      ignoredTargets: Object.prototype.hasOwnProperty.call(patch, "ignoredTargets")
        ? patch.ignoredTargets
        : prevPrefs.ignoredTargets,
      actionOrder: Object.prototype.hasOwnProperty.call(patch, "actionOrder")
        ? patch.actionOrder
        : prevPrefs.actionOrder,
      disabledActions: Object.prototype.hasOwnProperty.call(patch, "disabledActions")
        ? patch.disabledActions
        : prevPrefs.disabledActions
    };
    const normalized = normalizeUserPrefs(mergedInput);
    const userPrefs = {
      pinnedTargets: normalized.pinnedTargets,
      ignoredTargets: normalized.ignoredTargets,
      actionOrder: normalized.actionOrder,
      disabledActions: normalized.disabledActions,
      updatedAt: Math.max(Date.now(), incomingUpdatedAt, prevUpdatedAt)
    };
    const batch = {};
    batch[pKey] = userPrefs;
    await storageSet(batch);
    const evalRes = await evaluateAndNotify("prefs_changed");

    // When a connected game tab has mode === 'assist' (and this update didn't originate from the game bridge),
    // cleanly notify it via syncPinnedTargets so live queue order updates immediately without ever auto-starting when stopped!
    const fromGameBridge = Boolean(payload && payload.fromGameBridge);
    if (!fromGameBridge && who) {
      try {
        const cfgKey = `pcc.mdAddon.cfg.${who}`;
        const rKey = runtimeSessionKey(who);
        const [cfgRes, sessRes] = await Promise.all([storageGet([cfgKey]), sessionGet([rKey])]);
        const storedCfg = cfgRes && cfgRes[cfgKey] && typeof cfgRes[cfgKey] === "object" ? cfgRes[cfgKey] : null;
        const cachedRt = sessRes && sessRes[rKey] && typeof sessRes[rKey] === "object" ? sessRes[rKey] : null;
        const isAssistMode = storedCfg
          ? storedCfg.mode === "assist"
          : Boolean(cachedRt && cachedRt.mode === "assist");
        if (isAssistMode) {
          const sent = await sendGameTabMessageWithRecovery(
            undefined,
            {
              type: "PCG_ADDON_EXEC",
              method: "syncPinnedTargets",
              args: {
                pinnedTargets: userPrefs.pinnedTargets,
                excludedTargets: userPrefs.ignoredTargets
              }
            },
            ADDON_RPC_TIMEOUT_MS
          );
          if (!sent || !sent.ok) {
            await writeOfflineSyncPinnedTargets({
              who,
              pinnedTargets: userPrefs.pinnedTargets,
              excludedTargets: userPrefs.ignoredTargets
            });
          }
        } else if (storedCfg) {
          // Keep existing offline/stopped cfg record's pin/exclude lists synced without touching mode or resumeAfterReload
          await writeOfflineSyncPinnedTargets({
            who,
            pinnedTargets: userPrefs.pinnedTargets,
            excludedTargets: userPrefs.ignoredTargets
          });
        }
      } catch (err) {
        // Non-fatal: prefs are already persisted under pcgComp.prefs.<who>
      }
    }

    return {
      ok: true,
      who,
      userPrefs,
      summary: evalRes.summary || null
    };
  }

  async function handleGetState() {
    const stored = await storageGet([
      STORAGE_KEYS.LIVE,
      STORAGE_KEYS.SUMMARY,
      STORAGE_KEYS.ALERT_PREFS,
      STORAGE_KEYS.HUD_ENABLED,
      STORAGE_KEYS.MANUAL_CONTEXT,
      STORAGE_KEYS.GUIDE_PREFS,
      STORAGE_KEYS.AUTO_LINEUP,
      STORAGE_KEYS.QOL_PREFS,
      STORAGE_KEYS.BACKUPS
    ]);
    const live = stored[STORAGE_KEYS.LIVE] || null;
    let alertState = null;
    let userPrefs = normalizeUserPrefs(null);
    let addonRuntime = null;
    const friendsSnap = await getLatestFriendsSnapshot();
    const ugPlan = await getLatestUgPlan();
    if (live && live.who) {
      const aKey = alertStorageKey(live.who);
      const pKey = prefsStorageKey(live.who);
      const rKey = runtimeSessionKey(live.who);
      const [perWho, sess] = await Promise.all([
        storageGet([aKey, pKey]),
        sessionGet([rKey])
      ]);
      alertState = perWho[aKey] || null;
      userPrefs = normalizeUserPrefs(perWho[pKey]);
      addonRuntime = sess[rKey] || null;
    }
    return {
      ok: true,
      live,
      summary: stored[STORAGE_KEYS.SUMMARY] || null,
      alertPrefs: normalizeAlertPrefs(stored[STORAGE_KEYS.ALERT_PREFS]),
      hudEnabled: stored[STORAGE_KEYS.HUD_ENABLED] === true,
      manualContext: normalizeManualContext(stored[STORAGE_KEYS.MANUAL_CONTEXT]),
      guidePrefs: stored[STORAGE_KEYS.GUIDE_PREFS] || null,
      autoLineupPrefs: normalizeAutoLineupPrefs(stored[STORAGE_KEYS.AUTO_LINEUP]),
      qolPrefs: normalizeQolPrefs(stored[STORAGE_KEYS.QOL_PREFS]),
      backupsSummary: buildBackupsSummary(stored[STORAGE_KEYS.BACKUPS]),
      friendsSummary: buildFriendsSummary(friendsSnap),
      ugPlan,
      userPrefs,
      alertState,
      addonRuntime
    };
  }

  async function handleGetQolPrefs() {
    const stored = await storageGet([STORAGE_KEYS.QOL_PREFS]);
    return {
      ok: true,
      prefs: normalizeQolPrefs(stored[STORAGE_KEYS.QOL_PREFS])
    };
  }

  async function handleSetQolPrefs(payload) {
    const raw =
      payload && payload.prefs && typeof payload.prefs === "object"
        ? payload.prefs
        : payload && typeof payload === "object"
          ? payload
          : {};
    const stored = await storageGet([STORAGE_KEYS.QOL_PREFS]);
    const current = normalizeQolPrefs(stored[STORAGE_KEYS.QOL_PREFS]);
    const prefs = normalizeQolPrefs(raw, current);
    const batch = {};
    batch[STORAGE_KEYS.QOL_PREFS] = prefs;
    await storageSet(batch);
    return { ok: true, prefs };
  }

  // Tabs share one storage record. Serialize read/modify/write in this worker,
  // and repeat the content script's progress checks against the latest record.
  let backupWrites = Promise.resolve();
  function queueBackupWrite(operation) {
    const result = backupWrites.then(operation);
    backupWrites = result.catch(() => {});
    return result;
  }

  function handleBackupSave(payload) {
    return queueBackupWrite(() => saveBackup(payload));
  }

  async function saveBackup(payload) {
    const opts = payload && typeof payload === "object" ? payload : {};
    let rawJson =
      typeof opts.rawJson === "string" && opts.rawJson.trim()
        ? opts.rawJson
        : typeof opts.saveRaw === "string" && opts.saveRaw.trim()
          ? opts.saveRaw
          : typeof opts.raw === "string" && opts.raw.trim()
            ? opts.raw
            : "";
    if (!rawJson && opts.save && typeof opts.save === "object") {
      try {
        rawJson = JSON.stringify(opts.save);
      } catch (_) {
        rawJson = "";
      }
    }
    const stored = await storageGet([STORAGE_KEYS.BACKUPS, STORAGE_KEYS.LIVE], true);
    if (!stored) return { ok: false, error: "读取已有备份失败，已取消写入" };
    const live = stored[STORAGE_KEYS.LIVE] || null;
    if (!rawJson && live && typeof live.saveRaw === "string") {
      rawJson = live.saveRaw;
    }
    if (!rawJson || !rawJson.trim()) {
      return { ok: false, error: "缺少可备份的存档内容" };
    }

    const { Overlay } = getCore();
    const unpacked = Overlay && typeof Overlay.unpackSave === "function" ? Overlay.unpackSave(rawJson) : null;
    if (!unpacked?.trainer || !Array.isArray(unpacked.mons)) {
      return { ok: false, error: "备份存档格式无效" };
    }
    const derivedWho =
      (typeof opts.who === "string" && opts.who.trim()) ||
      (unpacked ? deriveWhoKey(unpacked, opts) : "") ||
      (live && live.who) ||
      "default";
    const accountKey =
      (typeof opts.accountKey === "string" && opts.accountKey.trim()) ||
      derivedWho;
    const slotKey =
      (typeof opts.slotKey === "string" && opts.slotKey.trim()) ||
      (typeof opts.key === "string" && opts.key.trim()) ||
      derivedWho;
    const nowMs = isValidNum(opts.lastBackupAt ?? opts.savedAt ?? opts.updatedAt)
      ? Number(opts.lastBackupAt ?? opts.savedAt ?? opts.updatedAt)
      : Date.now();

    const map = normalizeBackupMap(stored[STORAGE_KEYS.BACKUPS]);
    // Find existing slot by any matching identifier to avoid duplicate entries for the same account
    let existingKey = "";
    let existing = null;
    for (const [k, item] of Object.entries(map)) {
      // Short ids and display names are not unique. Never merge two explicit
      // account identities, or replace one with a name-only emergency snapshot.
      if (/^(?:local|cloud)_/.test(item.accountKey) && item.accountKey !== accountKey) continue;
      if (
        k === slotKey ||
        k === accountKey ||
        k === derivedWho ||
        item.slotKey === slotKey ||
        (accountKey && item.accountKey === accountKey) ||
        (derivedWho && item.who === derivedWho) ||
        (opts.shortId && item.shortId === opts.shortId && Boolean(item.isCloud) === Boolean(opts.isCloud))
      ) {
        existingKey = k;
        existing = item;
        break;
      }
    }
    let canonicalKey = existingKey || slotKey || accountKey || derivedWho;
    if (map[canonicalKey] && canonicalKey !== existingKey) {
      let suffix = 2;
      while (map[slotKey + "_" + suffix]) suffix++;
      canonicalKey = slotKey + "_" + suffix;
    }

    let trainerName = typeof opts.trainerName === "string" ? opts.trainerName.trim() : "";
    if (!trainerName && unpacked && unpacked.trainer && unpacked.trainer.name) {
      trainerName = String(unpacked.trainer.name).trim();
    }
    if (!trainerName) trainerName = (existing && existing.trainerName) || derivedWho;

    const metrics = extractBackupMetrics(unpacked);
    if (existing && (nowMs < existing.lastBackupAt ||
        Object.keys(metrics).some(field => !Number.isFinite(metrics[field]) || metrics[field] < existing.metrics[field]))) {
      return { ok: false, error: "存档时间或进度回退，已保留原备份" };
    }
    const monsCount = isValidNum(opts.monsCount)
      ? Math.max(0, Math.floor(Number(opts.monsCount)))
      : unpacked && Array.isArray(unpacked.mons)
        ? unpacked.mons.length
        : (existing && Number(existing.monsCount)) || 0;
    const dexOwned = isValidNum(opts.dexOwned)
      ? Math.max(0, Math.floor(Number(opts.dexOwned)))
      : metrics.dexCount;
    const contentHash =
      (typeof opts.contentHash === "string" && opts.contentHash.trim()) ||
      computeBackupContentHash(rawJson);
    const byteSize = isValidNum(opts.byteSize ?? opts.sizeBytes)
      ? Math.max(0, Math.floor(Number(opts.byteSize ?? opts.sizeBytes)))
      : rawJson.length;
    const note =
      typeof opts.note === "string"
        ? opts.note.trim().slice(0, 120)
        : typeof opts.reason === "string"
          ? opts.reason.trim().slice(0, 120)
          : (existing && existing.note) || "";

    const record = {
      key: canonicalKey,
      who: derivedWho,
      accountKey,
      slotKey: canonicalKey,
      trainerName,
      shortId: typeof opts.shortId === "string" ? opts.shortId.trim() : (existing && existing.shortId) || "",
      isCloud: opts.isCloud !== undefined ? Boolean(opts.isCloud) : Boolean(existing && existing.isCloud),
      host: typeof opts.host === "string" ? opts.host : (existing && existing.host) || (live && live.host) || "",
      note,
      lastBackupAt: nowMs,
      savedAt: nowMs,
      updatedAt: nowMs,
      createdAt: (existing && Number(existing.createdAt)) || nowMs,
      contentHash,
      byteSize,
      sizeBytes: byteSize,
      monsCount,
      dexOwned,
      metrics,
      rawJson
    };

    map[canonicalKey] = record;

    // Cap at MAX_BACKUP_ACCOUNTS (12) by evicting oldest lastBackupAt
    const keys = Object.keys(map);
    if (keys.length > MAX_BACKUP_ACCOUNTS) {
      const sorted = keys.sort(
        (a, b) => (Number(map[b].lastBackupAt || map[b].updatedAt) || 0) - (Number(map[a].lastBackupAt || map[a].updatedAt) || 0)
      );
      for (let i = MAX_BACKUP_ACCOUNTS; i < sorted.length; i++) {
        delete map[sorted[i]];
      }
    }

    if (!await storageSet({ [STORAGE_KEYS.BACKUPS]: map })) {
      return { ok: false, error: "备份写入失败，请检查可用存储空间" };
    }
    return {
      ok: true,
      key: canonicalKey,
      who: derivedWho,
      slotKey: canonicalKey,
      accountKey,
      slot: formatBackupResponseSlot(record, true),
      summary: buildBackupsSummary(map)
    };
  }

  async function handleBackupList(payload) {
    const opts = payload && typeof payload === "object" ? payload : {};
    const includeRaw = opts.includeRaw !== false;
    const stored = await storageGet([STORAGE_KEYS.BACKUPS]);
    const map = normalizeBackupMap(stored[STORAGE_KEYS.BACKUPS]);
    const list = Object.values(map)
      .sort((a, b) => (Number(b.lastBackupAt || b.updatedAt) || 0) - (Number(a.lastBackupAt || a.updatedAt) || 0))
      .map((item) => formatBackupResponseSlot(item, includeRaw));
    return {
      ok: true,
      backups: list,
      summary: buildBackupsSummary(map)
    };
  }

  function handleBackupDelete(payload) {
    return queueBackupWrite(() => deleteBackup(payload));
  }

  async function deleteBackup(payload) {
    const opts = payload && typeof payload === "object" ? payload : {};
    const stored = await storageGet([STORAGE_KEYS.BACKUPS], true);
    if (!stored) return { ok: false, error: "读取已有备份失败，已取消删除" };
    const map = normalizeBackupMap(stored[STORAGE_KEYS.BACKUPS]);
    if (opts.all === true) {
      if (!await storageSet({ [STORAGE_KEYS.BACKUPS]: {} })) return { ok: false, error: "清空备份失败" };
      return { ok: true, clearedAll: true, backups: [], summary: buildBackupsSummary({}) };
    }
    const targetId = String(opts.key || opts.slotKey || opts.accountKey || opts.who || opts.id || "").trim();
    if (!targetId) {
      return { ok: false, error: "缺少要删除的备份账号标识 who" };
    }
    let matchedKey = "";
    if (Object.prototype.hasOwnProperty.call(map, targetId)) {
      matchedKey = targetId;
    } else {
      for (const [k, item] of Object.entries(map)) {
        if (
          item.who === targetId ||
          item.key === targetId ||
          item.slotKey === targetId ||
          item.accountKey === targetId
        ) {
          matchedKey = k;
          break;
        }
      }
    }
    const existed = Boolean(matchedKey);
    if (existed) {
      delete map[matchedKey];
    }
    if (!await storageSet({ [STORAGE_KEYS.BACKUPS]: map })) return { ok: false, error: "删除备份失败" };
    const list = Object.values(map)
      .sort((a, b) => (Number(b.lastBackupAt || b.updatedAt) || 0) - (Number(a.lastBackupAt || a.updatedAt) || 0))
      .map((item) => formatBackupResponseSlot(item, true));
    return {
      ok: true,
      who: targetId,
      key: matchedKey || targetId,
      deleted: existed,
      backups: list,
      summary: buildBackupsSummary(map)
    };
  }

  async function handleSyncFriends(payload, sender) {
    const meta = {
      tabId: sender && sender.tab && Number.isInteger(sender.tab.id) ? sender.tab.id : null,
      origin: sender && sender.tab && typeof sender.tab.url === "string" ? sender.tab.url : ""
    };
    let saveSource;
    if (!payload || (payload.raw == null && payload.fl == null)) {
      try {
        const stored = await storageGet([STORAGE_KEYS.LIVE]);
        const live = stored && stored[STORAGE_KEYS.LIVE];
        if (live && live.saveRaw) saveSource = live.saveRaw;
      } catch (_) {
        // Non-fatal: fall back to payload fields
      }
    }
    const snap = sanitizeFriendsSnapshot(payload, meta, saveSource);
    latestFriendsSnapshot = snap;
    await sessionSet({ [STORAGE_KEYS.FRIENDS_SESSION]: snap });
    return {
      ok: true,
      friendsSummary: buildFriendsSummary(snap)
    };
  }

  async function handleQolAction(payload) {
    const opts = payload && typeof payload === "object" ? payload : {};
    const action = typeof opts.action === "string" ? opts.action.trim() : "";
    if (!action) {
      return { ok: false, error: "缺少 QoL 操作名称 action" };
    }
    const forwardMsg = Object.assign({}, opts, {
      type: "PCG_QOL_ACTION",
      action
    });
    const sent = await sendGameTabMessageWithRecovery(
      Number.isInteger(opts.tabId) ? opts.tabId : undefined,
      forwardMsg,
      ADDON_RPC_TIMEOUT_MS
    );
    if (!sent || !sent.ok) {
      return {
        ok: false,
        offline: true,
        tabFound: Boolean(sent && sent.tabFound),
        needsReload: Boolean(sent && sent.needsReload),
        tabId: sent && sent.tab ? sent.tab.id : undefined,
        error: (sent && sent.error) || "未检测到活跃的 Poke'Catch 游戏标签页"
      };
    }
    const resp = sent.response !== undefined ? sent.response : null;
    if (resp && typeof resp === "object" && resp.ok === false) {
      return {
        ok: false,
        tabId: sent.tab.id,
        action,
        error: resp.error || resp.status || resp.message || "操作未生效",
        status: resp.status || resp.message || "",
        response: resp
      };
    }
    return {
      ok: true,
      tabId: sent.tab.id,
      action,
      status: resp && typeof resp === "object" ? (resp.status || resp.message || "") : "",
      response: resp
    };
  }

  async function cacheUgPlanSnapshot(rawPlan, sender) {
    if (!rawPlan || typeof rawPlan !== "object") return null;
    const snap = Object.assign({}, rawPlan, {
      syncedAt: isValidNum(rawPlan.syncedAt) ? Number(rawPlan.syncedAt) : Date.now(),
      tabId:
        sender && sender.tab && Number.isInteger(sender.tab.id)
          ? sender.tab.id
          : Number.isInteger(rawPlan.tabId)
            ? rawPlan.tabId
            : null
    });
    latestUgPlan = snap;
    await sessionSet({ [STORAGE_KEYS.UG_PLAN_SESSION]: snap });
    return snap;
  }

  const UG_ENVELOPE_KEYS = Object.freeze(new Set(["type", "tabId", "requestId", "respond", "__respond"]));

  function extractUgFlatFields(src) {
    if (!src || typeof src !== "object") return null;
    const out = {};
    let count = 0;
    for (const [k, v] of Object.entries(src)) {
      if (UG_ENVELOPE_KEYS.has(k)) continue;
      out[k] = v;
      count++;
    }
    return count > 0 ? out : null;
  }

  function extractUgCommandPayload(message) {
    if (!message || typeof message !== "object") return {};
    if (message.payload && typeof message.payload === "object") {
      if (Number.isInteger(message.tabId) && !Number.isInteger(message.payload.tabId)) {
        return Object.assign({}, message.payload, { tabId: message.tabId });
      }
      return message.payload;
    }
    return message;
  }

  async function handleUgPlanSync(payload, sender) {
    const isPlainObj = (v) => Boolean(v && typeof v === "object" && !Array.isArray(v));
    const hasEnvelopePlanKey =
      isPlainObj(payload) &&
      (Object.prototype.hasOwnProperty.call(payload, "plan") ||
        Object.prototype.hasOwnProperty.call(payload, "ugPlan") ||
        Object.prototype.hasOwnProperty.call(payload, "payload"));
    const rawPlan =
      isPlainObj(payload && payload.plan)
        ? payload.plan
        : isPlainObj(payload && payload.ugPlan)
          ? payload.ugPlan
          : isPlainObj(payload && payload.payload)
            ? isPlainObj(payload.payload.plan)
              ? payload.payload.plan
              : isPlainObj(payload.payload.ugPlan)
                ? payload.payload.ugPlan
                : Object.prototype.hasOwnProperty.call(payload.payload, "plan") ||
                    Object.prototype.hasOwnProperty.call(payload.payload, "ugPlan")
                  ? null
                  : payload.payload
            : isPlainObj(payload) && !hasEnvelopePlanKey
              ? payload
              : null;
    if (!rawPlan) {
      return { ok: false, error: "缺少地下规划快照数据" };
    }
    const snap = await cacheUgPlanSnapshot(rawPlan, sender);
    broadcastUgPlanUpdate(snap);
    return { ok: true, ugPlan: snap, plan: snap };
  }

  async function handleUgPlanGet(payload) {
    const opts = payload && typeof payload === "object" ? payload : {};
    if (opts.cachedOnly !== true) {
      const sent = await sendGameTabMessageWithRecovery(
        Number.isInteger(opts.tabId) ? opts.tabId : undefined,
        Object.assign({}, opts, { type: "PCG_UG_PLAN_GET" }),
        PULL_TIMEOUT_MS
      );
      const reply = sent && sent.ok && sent.response && typeof sent.response === "object" ? sent.response : null;
      const freshPlan = reply ? (reply.plan || reply.ugPlan || (reply.slots ? reply : null)) : null;
      if (freshPlan && typeof freshPlan === "object") {
        const snap = await cacheUgPlanSnapshot(freshPlan, { tab: { id: sent.tab.id } });
        return { ok: true, ugPlan: snap, plan: snap, fresh: true, cached: false, tabId: sent.tab.id };
      }
    }
    const cached = await getLatestUgPlan();
    return {
      ok: true,
      ugPlan: cached,
      plan: cached,
      fresh: false,
      cached: Boolean(cached)
    };
  }

  async function forwardUgCommand(type, payload, timeoutMs) {
    const opts = payload && typeof payload === "object" ? payload : {};
    const forwardMsg = Object.assign({}, opts, { type });
    const sent = await sendGameTabMessageWithRecovery(
      Number.isInteger(opts.tabId) ? opts.tabId : undefined,
      forwardMsg,
      timeoutMs
    );
    if (!sent || !sent.ok) {
      return {
        ok: false,
        offline: true,
        tabFound: Boolean(sent && sent.tabFound),
        needsReload: Boolean(sent && sent.needsReload),
        tabId: sent && sent.tab ? sent.tab.id : undefined,
        error: (sent && sent.error) || "未检测到活跃的 Poke'Catch 游戏标签页"
      };
    }
    const tab = sent.tab;
    const reply = sent.response;
    if (reply && typeof reply === "object") {
      const maybePlan = reply.plan || reply.ugPlan;
      if (maybePlan && typeof maybePlan === "object") {
        await cacheUgPlanSnapshot(maybePlan, { tab: { id: tab.id } });
      }
      return Object.assign(
        { ok: reply.ok !== false, tabId: tab.id },
        reply,
        { response: reply }
      );
    }
    return {
      ok: true,
      tabId: tab.id,
      response: reply !== undefined ? reply : null
    };
  }

  async function handleUgPlanRun(payload) {
    const opts = payload && typeof payload === "object" ? Object.assign({}, payload) : {};
    const hasContainer =
      (opts.opts && typeof opts.opts === "object") ||
      (opts.payload && typeof opts.payload === "object");
    if (!hasContainer) {
      const flat = extractUgFlatFields(opts);
      if (flat) {
        opts.opts = flat;
      }
    }
    return forwardUgCommand("PCG_UG_PLAN_RUN", opts, START_PILOT_RPC_TIMEOUT_MS);
  }

  async function handleUgPlanCancel(payload) {
    return forwardUgCommand("PCG_UG_PLAN_CANCEL", payload, ADDON_RPC_TIMEOUT_MS);
  }

  async function handleUgPlanConfig(payload) {
    const opts = payload && typeof payload === "object" ? Object.assign({}, payload) : {};
    const hasContainer =
      (opts.patch && typeof opts.patch === "object") ||
      (opts.config && typeof opts.config === "object") ||
      (opts.payload && typeof opts.payload === "object");
    if (!hasContainer) {
      const flat = extractUgFlatFields(opts);
      if (flat) {
        opts.patch = flat;
      }
    }
    return forwardUgCommand("PCG_UG_PLAN_CONFIG", opts, ADDON_RPC_TIMEOUT_MS);
  }

  async function handleUgDispatch(payload) {
    // Dispatch handler validates synchronously and replies immediately with { ok: true, started: true }
    // while streaming live progress via PCG_UG_PLAN_SYNC (dispatchStatus).
    return forwardUgCommand("PCG_UG_DISPATCH", payload, 20000);
  }

  async function handleGetAutoLineupPrefs() {
    const stored = await storageGet([STORAGE_KEYS.AUTO_LINEUP]);
    return {
      ok: true,
      prefs: normalizeAutoLineupPrefs(stored[STORAGE_KEYS.AUTO_LINEUP])
    };
  }

  async function handleSetAutoLineupPrefs(payload) {
    const raw =
      payload && payload.prefs && typeof payload.prefs === "object"
        ? payload.prefs
        : payload && typeof payload === "object"
          ? payload
          : {};
    const stored = await storageGet([STORAGE_KEYS.AUTO_LINEUP]);
    const current = normalizeAutoLineupPrefs(stored[STORAGE_KEYS.AUTO_LINEUP]);
    const prefs = normalizeAutoLineupPrefs(raw, current);
    const batch = {};
    batch[STORAGE_KEYS.AUTO_LINEUP] = prefs;
    await storageSet(batch);
    return { ok: true, prefs };
  }

  async function handleEvaluateBattleTeam(payload) {
    try {
      const solver = global.PcgTeamSolver;
      if (!solver || typeof solver.evaluateBattleTeam !== "function") {
        return { ok: false, error: "Team evaluator module not loaded" };
      }
      const opts = payload && typeof payload === "object" ? payload : {};
      const req = opts.req && typeof opts.req === "object" ? opts.req : opts;
      let saveRaw = opts.saveRaw;
      if (saveRaw == null || (typeof saveRaw === "string" && !saveRaw.trim())) {
        const stored = await storageGet([STORAGE_KEYS.LIVE]);
        const live = stored[STORAGE_KEYS.LIVE];
        saveRaw = live && live.saveRaw ? live.saveRaw : null;
      }
      if (!saveRaw) {
        return { ok: false, error: "未找到可用存档数据" };
      }
      const reqWithFriends = Object.assign({}, req);
      if (req.mode === "underground" && (req.friends === undefined || req.friends === true)) {
        reqWithFriends.friends = await getLatestFriendsSnapshot();
      }
      if (reqWithFriends.friends) {
        reqWithFriends.friends = mergeFriendsWithSave(reqWithFriends.friends, saveRaw);
      }
      return solver.evaluateBattleTeam(saveRaw, reqWithFriends);
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : String(err) };
    }
  }

  async function handleSolveBattleTeam(payload) {
    try {
      const solver = global.PcgTeamSolver;
      if (!solver || typeof solver.solveBattleTeam !== "function") {
        return {
          ok: false,
          mode: "",
          size: 0,
          uids: [],
          slots: [],
          summary: "",
          error: "Team solver module not loaded",
          meta: { ms: 0, cached: false }
        };
      }
      const opts = payload && typeof payload === "object" ? payload : {};
      const req = opts.req && typeof opts.req === "object" ? opts.req : opts;
      let saveRaw = opts.saveRaw;
      if (saveRaw == null || (typeof saveRaw === "string" && !saveRaw.trim())) {
        const stored = await storageGet([STORAGE_KEYS.LIVE]);
        const live = stored[STORAGE_KEYS.LIVE];
        saveRaw = live && live.saveRaw ? live.saveRaw : null;
      }
      if (!saveRaw) {
        return {
          ok: false,
          mode: req && req.mode ? String(req.mode) : "",
          size: 0,
          uids: [],
          slots: [],
          summary: "",
          error: "未找到可用存档数据，请先进入游戏或同步存档",
          meta: { ms: 0, cached: false }
        };
      }
      const reqWithFriends = Object.assign({}, req);
      if (req.mode === "underground" && req.friends === undefined &&
          req.considerFriends == null && req.useFriends == null && req.includeFriends == null) {
        const plan = await getLatestUgPlan();
        reqWithFriends.considerFriends = Boolean(plan?.useFriends ?? plan?.config?.useFriends);
      }
      if (reqWithFriends.friends === undefined || reqWithFriends.friends === true) {
        const friendsSnap = await getLatestFriendsSnapshot();
        if (friendsSnap && Array.isArray(friendsSnap.list) && friendsSnap.list.length > 0) {
          reqWithFriends.friends = mergeFriendsWithSave(friendsSnap, saveRaw);
        }
      } else if (reqWithFriends.friends) {
        reqWithFriends.friends = mergeFriendsWithSave(reqWithFriends.friends, saveRaw);
      }
      const res = solver.solveBattleTeam(saveRaw, reqWithFriends);
      if (!res || typeof res !== "object") {
        return {
          ok: false,
          mode: req && req.mode ? String(req.mode) : "",
          size: 0,
          uids: [],
          slots: [],
          summary: "",
          error: "求解器返回无效结果",
          meta: { ms: 0, cached: false }
        };
      }
      return res;
    } catch (err) {
      return {
        ok: false,
        mode: payload && payload.req && payload.req.mode ? String(payload.req.mode) : "",
        size: 0,
        uids: [],
        slots: [],
        summary: "",
        error: err && err.message ? err.message : String(err),
        meta: { ms: 0, cached: false }
      };
    }
  }

  async function handleOpenSidePanel(sender) {
    if (!chrome || !chrome.sidePanel || typeof chrome.sidePanel.open !== "function") {
      return { ok: false, fallbackHint: true, error: "sidePanel.open unavailable" };
    }
    try {
      const target = {};
      if (sender && sender.tab && sender.tab.windowId != null) {
        target.windowId = sender.tab.windowId;
      } else if (sender && sender.tab && sender.tab.id != null) {
        target.tabId = sender.tab.id;
      } else {
        const gameTab = await findTargetGameTab();
        if (gameTab && gameTab.windowId != null) {
          target.windowId = gameTab.windowId;
        }
      }
      await chrome.sidePanel.open(target);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        fallbackHint: true,
        error: err && err.message ? err.message : String(err)
      };
    }
  }

  async function handleOpenGuide(payload) {
    const opts = payload && typeof payload === "object" ? payload : {};
    const cleanRoute = typeof opts.route === "string" ? opts.route.trim().replace(/^#/, "") : "";
    const forceNewTab = Boolean(opts.forceNewTab);
    const baseUrl = GUIDE_SITE_URL;
    const targetUrl = baseUrl + (cleanRoute ? "#" + cleanRoute : "");

    if (!forceNewTab) {
      const existingTabs = await queryTabs({ url: baseUrl + "*" });
      const existing = existingTabs.find((t) => t.active) || existingTabs[0] || null;
      if (existing && existing.id != null) {
        const updateProps = cleanRoute ? { active: true, url: targetUrl } : { active: true };
        await updateTab(existing.id, updateProps);
        if (existing.windowId != null) {
          await focusWindow(existing.windowId);
        }
        return { ok: true, reused: true, tabId: existing.id, route: cleanRoute, url: targetUrl };
      }
    }

    const created = await createTab({ url: targetUrl });
    return {
      ok: Boolean(created),
      reused: false,
      tabId: created && created.id != null ? created.id : null,
      route: cleanRoute,
      url: targetUrl,
      error: created ? undefined : "无法打开在线攻略工作台标签页"
    };
  }

  async function handlePullSaveNow() {
    const sent = await sendGameTabMessageWithRecovery(undefined, { type: "PCG_FORCE_READ_SAVE" }, PULL_TIMEOUT_MS);
    const tab = sent && sent.tab ? sent.tab : null;
    const reply = sent && sent.ok ? sent.response : null;
    if (tab && reply && typeof reply.saveRaw === "string" && reply.saveRaw.trim()) {
      const synced = await handleSyncSave(reply, { tabId: tab.id });
      if (synced && synced.ok) {
        return {
          ok: true,
          fresh: true,
          cached: false,
          offline: false,
          tabFound: true,
          needsReload: false,
          who: synced.who,
          live: synced.live,
          summary: synced.summary
        };
      }
    }

    // Fallback to cached chrome.storage.local['pcgComp.live']
    const stored = await storageGet([STORAGE_KEYS.LIVE, STORAGE_KEYS.SUMMARY]);
    const cachedLive = stored[STORAGE_KEYS.LIVE] || null;
    if (cachedLive && cachedLive.saveRaw) {
      return {
        ok: true,
        fresh: false,
        cached: true,
        offline: !sent.ok,
        tabFound: Boolean(sent && sent.tabFound),
        needsReload: Boolean(sent && sent.needsReload),
        who: cachedLive.who || "default",
        live: cachedLive,
        summary: stored[STORAGE_KEYS.SUMMARY] || null
      };
    }

    return {
      ok: false,
      fresh: false,
      cached: false,
      offline: true,
      tabFound: Boolean(sent && sent.tabFound),
      needsReload: Boolean(sent && sent.needsReload),
      live: null,
      error: sent && sent.needsReload
        ? sent.error
        : tab
          ? "游戏标签页尚未产生有效存档"
          : "未检测到打开的 Poke'Catch 游戏标签页"
    };
  }

  async function readOfflineAddonFallback(whoOverride) {
    let who = typeof whoOverride === "string" ? whoOverride.trim() : "";
    if (!who) {
      const stored = await storageGet([STORAGE_KEYS.LIVE]);
      const live = stored[STORAGE_KEYS.LIVE] || null;
      who = live && live.who ? live.who : "";
    }
    if (!who) return null;
    const cfgKey = `pcc.mdAddon.cfg.${who}`;
    const breakerKey = `pcc.mdAddon.breaker.${who}`;
    const snapKey = `pcc.mdAddon.snap.${who}`;
    const rKey = runtimeSessionKey(who);
    const [localRes, sessRes] = await Promise.all([
      storageGet([cfgKey, breakerKey, snapKey]),
      sessionGet([rKey])
    ]);
    const cachedRuntime = sessRes[rKey] || null;
    const cfg = localRes[cfgKey] || null;
    const breaker = localRes[breakerKey] || null;
    const snap = localRes[snapKey] || null;
    if (!cachedRuntime && !cfg && !breaker && !snap) return null;
    return Object.assign(
      {},
      cachedRuntime || {},
      {
        who,
        mode: (cfg && cfg.mode) || (cachedRuntime && cachedRuntime.mode) || "off",
        pinnedOnly: cfg ? cfg.pinnedOnly !== false : (cachedRuntime ? cachedRuntime.pinnedOnly !== false : true),
        pinnedSummary: (cachedRuntime && cachedRuntime.pinnedSummary) || null,
        cfg,
        breaker,
        snapshot: snap,
        online: false,
        pilotActive: false,
        standaloneActive: false,
        running: false
      }
    );
  }

  function sanitizeTargetListBg(raw) {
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

  async function resolveOfflineWho(rawArgs) {
    const first = Array.isArray(rawArgs) ? rawArgs[0] : rawArgs;
    const argsObj = first && typeof first === "object" ? first : {};
    if (typeof argsObj.who === "string" && argsObj.who.trim()) {
      return argsObj.who.trim();
    }
    const stored = await storageGet([STORAGE_KEYS.LIVE]);
    const live = stored[STORAGE_KEYS.LIVE] || null;
    return live && live.who ? String(live.who) : "";
  }

  async function writeOfflineStopPinnedQueue(rawArgs, meta) {
    const who = await resolveOfflineWho(rawArgs);
    let nextCfg = null;
    if (who) {
      const cfgKey = `pcc.mdAddon.cfg.${who}`;
      const rKey = runtimeSessionKey(who);
      const [localRes, sessRes] = await Promise.all([storageGet([cfgKey]), sessionGet([rKey])]);
      const existing = localRes[cfgKey] && typeof localRes[cfgKey] === "object" ? localRes[cfgKey] : null;
      nextCfg = Object.assign({}, existing || {}, {
        mode: "off",
        resumeAfterReload: false
      });
      await storageSet({ [cfgKey]: nextCfg });
      const cachedRt = sessRes[rKey] && typeof sessRes[rKey] === "object" ? sessRes[rKey] : null;
      if (cachedRt) {
        await sessionSet({
          [rKey]: Object.assign({}, cachedRt, {
            mode: "off",
            running: false,
            standaloneActive: false,
            pilotActive: false,
            paused: false,
            holding: false,
            updatedAt: Date.now()
          })
        });
      }
    }
    const runtime = await readOfflineAddonFallback(who);
    return {
      ok: true,
      offline: true,
      offlineSynced: Boolean(who),
      tabFound: Boolean(meta && meta.tabFound),
      needsReload: Boolean(meta && meta.needsReload),
      data: {
        mode: "off",
        cfg: nextCfg,
        runtime
      },
      runtime
    };
  }

  async function writeOfflineSyncPinnedTargets(rawArgs, meta) {
    const first = Array.isArray(rawArgs) ? rawArgs[0] : rawArgs;
    const argsObj = first && typeof first === "object" ? first : {};
    const who = await resolveOfflineWho(argsObj);
    let nextCfg = null;
    let offlineSynced = false;
    if (who) {
      const cfgKey = `pcc.mdAddon.cfg.${who}`;
      const localRes = await storageGet([cfgKey]);
      const existing = localRes[cfgKey] && typeof localRes[cfgKey] === "object" ? localRes[cfgKey] : null;
      // Only update pcc.mdAddon.cfg.<who> if record already exists, without touching mode or resumeAfterReload!
      if (existing) {
        const hasExcl =
          Object.prototype.hasOwnProperty.call(argsObj, "excludedTargets") ||
          Object.prototype.hasOwnProperty.call(argsObj, "ignoredTargets");
        const excludedTargets = sanitizeTargetListBg(
          hasExcl ? (argsObj.excludedTargets ?? argsObj.ignoredTargets) : existing.excludedTargets
        );
        const exclSet = new Set(excludedTargets);
        const hasPins = Object.prototype.hasOwnProperty.call(argsObj, "pinnedTargets");
        const pinnedTargets = sanitizeTargetListBg(
          hasPins ? argsObj.pinnedTargets : existing.pinnedTargets
        ).filter((x) => !exclSet.has(x));
        nextCfg = Object.assign({}, existing, {
          pinnedTargets,
          excludedTargets
        });
        await storageSet({ [cfgKey]: nextCfg });
        offlineSynced = true;
      }
    }
    const runtime = await readOfflineAddonFallback(who);
    return {
      ok: true,
      offline: true,
      offlineSynced,
      tabFound: Boolean(meta && meta.tabFound),
      needsReload: Boolean(meta && meta.needsReload),
      data: {
        mode: nextCfg ? (nextCfg.mode || "off") : (runtime ? runtime.mode : "off"),
        cfg: nextCfg,
        runtime
      },
      runtime
    };
  }

  async function writeOfflinePauseStandalone(rawArgs, meta) {
    const first = Array.isArray(rawArgs) ? rawArgs[0] : rawArgs;
    const argsObj = first && typeof first === "object" ? first : {};
    const persistOff = argsObj.persistOff === true;
    const isPause = !persistOff && argsObj.pause !== false;
    const reason = typeof argsObj.reason === "string" && argsObj.reason.trim() ? argsObj.reason.trim() : "";
    const who = await resolveOfflineWho(rawArgs);
    let nextCfg = null;
    let offlineSynced = false;
    if (who) {
      const cfgKey = `pcc.mdAddon.cfg.${who}`;
      const rKey = runtimeSessionKey(who);
      const [localRes, sessRes] = await Promise.all([storageGet([cfgKey]), sessionGet([rKey])]);
      const existing = localRes[cfgKey] && typeof localRes[cfgKey] === "object" ? localRes[cfgKey] : null;
      if (persistOff) {
        nextCfg = Object.assign({}, existing || {}, {
          mode: "off",
          resumeAfterReload: false
        });
        await storageSet({ [cfgKey]: nextCfg });
        offlineSynced = true;
      } else if (existing) {
        nextCfg = Object.assign({}, existing, { resumeAfterReload: false });
        await storageSet({ [cfgKey]: nextCfg });
        offlineSynced = true;
      }
      const cachedRt = sessRes[rKey] && typeof sessRes[rKey] === "object" ? sessRes[rKey] : null;
      if (cachedRt) {
        const nextRt = Object.assign({}, cachedRt, {
          running: false,
          standaloneActive: false,
          pilotActive: false,
          paused: persistOff ? false : isPause,
          updatedAt: Date.now()
        });
        if (persistOff) {
          nextRt.mode = "off";
          nextRt.holding = false;
        }
        if (reason) {
          nextRt.status = reason;
        }
        await sessionSet({ [rKey]: nextRt });
      }
    }
    const runtime = await readOfflineAddonFallback(who);
    return {
      ok: true,
      offline: true,
      offlineSynced,
      tabFound: Boolean(meta && meta.tabFound),
      needsReload: Boolean(meta && meta.needsReload),
      data: runtime,
      runtime
    };
  }

  async function writeOfflineAddonCfg(rawPatch, meta) {
    const tabFound = Boolean(meta && meta.tabFound);
    const needsReload = Boolean(meta && meta.needsReload);
    const patch = Array.isArray(rawPatch) ? rawPatch[0] : rawPatch;
    if (!patch || typeof patch !== "object") {
      return {
        ok: false,
        offline: true,
        offlineSynced: false,
        tabFound,
        needsReload,
        data: null,
        runtime: null,
        error: "缺少配置补丁参数"
      };
    }

    const stored = await storageGet([STORAGE_KEYS.LIVE]);
    const live = stored[STORAGE_KEYS.LIVE] || null;
    const who = live && live.who ? live.who : "";
    if (!who) {
      return {
        ok: false,
        offline: true,
        offlineSynced: false,
        tabFound,
        needsReload,
        data: null,
        runtime: null,
        error: "未检测到活跃的 Poke'Catch 游戏标签页且无本地档案"
      };
    }

    const cfgKey = `pcc.mdAddon.cfg.${who}`;
    const localRes = await storageGet([cfgKey]);
    const existing = localRes[cfgKey] && typeof localRes[cfgKey] === "object" ? localRes[cfgKey] : null;

    // Preserve mode === 'off' zero-write invariant if no existing cfg and patch only sets 'off'/inactive switches
    const hasNonOffMode = typeof patch.mode === "string" && (patch.mode === "guide" || patch.mode === "assist");
    const hasActiveSwitch = GRANULAR_FARM_KEYS.some((k) => patch[k] === true) || patch.autoRoute === true;
    const hasOtherPatchKeys = Object.keys(patch).some(
      (k) => k !== "mode" && !GRANULAR_FARM_KEYS.includes(k) && k !== "autoRoute"
    );
    if (!existing && !hasNonOffMode && !hasActiveSwitch && !hasOtherPatchKeys) {
      const cleanOffCfg = {
        mode: "off",
        autoSpot: false,
        autoMegaRaid: false,
        autoWildMega: false,
        autoRareDex: false,
        autoCooldownBurn: false
      };
      const runtime = await readOfflineAddonFallback(who);
      return {
        ok: true,
        offline: true,
        offlineSynced: false,
        tabFound,
        needsReload,
        data: {
          mode: "off",
          cfg: cleanOffCfg,
          runtime
        },
        runtime
      };
    }

    const cur = existing ? Object.assign({}, existing) : {};
    const merged = Object.assign({}, cur);
    const hasExplicitAutoRoute = Object.prototype.hasOwnProperty.call(patch, "autoRoute");
    const patchesRouteChild = LEGACY_ROUTE_FARM_KEYS.some((k) => Object.prototype.hasOwnProperty.call(patch, k));

    if (cur.autoRoute === true && !hasExplicitAutoRoute && patchesRouteChild) {
      merged.autoRoute = false;
      for (const k of LEGACY_ROUTE_FARM_KEYS) {
        if (!Object.prototype.hasOwnProperty.call(patch, k)) {
          merged[k] = true;
        }
      }
    }

    for (const [k, v] of Object.entries(patch)) {
      if (k === "mode") {
        if (v === "off" || v === "guide" || v === "assist") merged.mode = v;
      } else if (GRANULAR_FARM_KEYS.includes(k) || k === "autoRoute") {
        merged[k] = Boolean(v);
      } else {
        merged[k] = v;
      }
    }

    for (const k of GRANULAR_FARM_KEYS) {
      merged[k] = Boolean(merged[k]);
    }
    const touchedFarmSwitch =
      GRANULAR_FARM_KEYS.some((k) => Object.prototype.hasOwnProperty.call(patch, k)) || hasExplicitAutoRoute;
    const turnedOnFarmSwitch = GRANULAR_FARM_KEYS.some((k) => patch[k] === true) || patch.autoRoute === true;
    const anyFarmOn = GRANULAR_FARM_KEYS.some((k) => merged[k] === true) || merged.autoRoute === true;
    const pinnedOnlyMode = merged.pinnedOnly !== false;
    if (pinnedOnlyMode) {
      merged.autoCooldownBurn = false;
    }
    if (!Object.prototype.hasOwnProperty.call(patch, "mode")) {
      if (!pinnedOnlyMode && turnedOnFarmSwitch && merged.mode !== "assist") {
        merged.mode = "assist";
      } else if (!pinnedOnlyMode && touchedFarmSwitch && merged.mode === "assist" && !anyFarmOn && (merged.protectSpotMons !== false || merged.notifyWindows !== false)) {
        merged.mode = "guide";
      }
    }
    if (merged.mode !== "off" && merged.mode !== "guide" && merged.mode !== "assist") {
      merged.mode = "off";
    }
    if (!Object.prototype.hasOwnProperty.call(patch, "resumeAfterReload")) {
      if (pinnedOnlyMode) {
        if (patch.mode === "assist") {
          merged.resumeAfterReload = true;
        } else if (merged.mode !== "assist") {
          merged.resumeAfterReload = false;
        }
      } else if (merged.mode === "assist" && anyFarmOn) {
        merged.resumeAfterReload = true;
      } else if (!anyFarmOn || merged.mode !== "assist") {
        merged.resumeAfterReload = false;
      }
    }

    const prevMode = cur.mode || "off";
    if (prevMode === "off" && merged.mode !== "off") {
      const prefsKey = `${STORAGE_KEYS.PREFS_PREFIX}${who}`;
      const prefsRes = await storageGet([prefsKey]);
      const compPrefs = prefsRes && prefsRes[prefsKey] && typeof prefsRes[prefsKey] === "object" ? prefsRes[prefsKey] : null;
      if (compPrefs) {
        if (!Object.prototype.hasOwnProperty.call(patch, "pinnedTargets") && Array.isArray(compPrefs.pinnedTargets)) {
          merged.pinnedTargets = compPrefs.pinnedTargets.map(String);
        }
        if (!Object.prototype.hasOwnProperty.call(patch, "excludedTargets") && Array.isArray(compPrefs.ignoredTargets)) {
          merged.excludedTargets = compPrefs.ignoredTargets.map(String);
        }
      }
    }
    if (merged.stopBeforeShiny != null) {
      merged.stopBeforeShiny = Math.max(0, Math.min(100, Math.floor(Number(merged.stopBeforeShiny) || 0)));
    }
    if (merged.minFreeBoxSlots != null) {
      merged.minFreeBoxSlots = Math.max(0, Math.min(50, Math.floor(Number(merged.minFreeBoxSlots) || 0)));
    }
    if (merged.maxMinutes != null) {
      merged.maxMinutes = Math.max(0, Math.min(480, Math.floor(Number(merged.maxMinutes) || 0)));
    }
    if (merged.maxSwitches != null) {
      merged.maxSwitches = Math.max(0, Math.min(500, Math.floor(Number(merged.maxSwitches) || 0)));
    }

    await storageSet({ [cfgKey]: merged });
    const runtime = await readOfflineAddonFallback(who);
    return {
      ok: true,
      offline: true,
      offlineSynced: true,
      tabFound,
      needsReload,
      data: {
        mode: merged.mode,
        cfg: merged,
        runtime
      },
      runtime
    };
  }

  function extractAddonRpcRequest(payload) {
    const opts = payload && typeof payload === "object" ? payload : {};
    const inner = opts.payload && typeof opts.payload === "object" ? opts.payload : null;
    const method =
      (typeof opts.method === "string" && opts.method.trim()) ||
      (inner && typeof inner.method === "string" && inner.method.trim()) ||
      (typeof opts.action === "string" && opts.action.trim()) ||
      (inner && typeof inner.action === "string" && inner.action.trim()) ||
      "";
    let args = opts.args !== undefined ? opts.args : (inner ? inner.args : undefined);
    if (args === undefined) {
      const src = inner || opts;
      const flat = {};
      let hasFlat = false;
      for (const [k, v] of Object.entries(src)) {
        if (k === "type" || k === "method" || k === "action" || k === "args" || k === "payload" || k === "tabId") continue;
        flat[k] = v;
        hasFlat = true;
      }
      if (hasFlat) args = flat;
    }
    return { method, args };
  }

  async function handleAddonRpc(payload) {
    const { method, args } = extractAddonRpcRequest(payload);

    if (!method || !ALLOWED_ADDON_METHODS.has(method)) {
      return {
        ok: false,
        data: null,
        runtime: null,
        offline: false,
        error: `Unsupported addon RPC method: ${method || "(empty)"}`
      };
    }

    const rpcTimeoutMs = LONG_ADDON_RPC_METHODS.has(method) ? START_PILOT_RPC_TIMEOUT_MS : ADDON_RPC_TIMEOUT_MS;
    const sent = await sendGameTabMessageWithRecovery(
      undefined,
      { type: "PCG_ADDON_EXEC", method, args },
      rpcTimeoutMs
    );

    if (!sent || !sent.ok) {
      const tabFound = Boolean(sent && sent.tabFound);
      const needsReload = Boolean(sent && sent.needsReload);

      // startPinnedQueue offline guard: NEVER write offline mode:'assist' / resumeAfterReload:true!
      if (method === "startPinnedQueue") {
        return {
          ok: false,
          offline: true,
          tabFound,
          needsReload,
          data: null,
          runtime: null,
          error: tabFound
            ? "请先刷新游戏页面重新连接，再启动置顶队列刷取"
            : "未检测到打开的游戏页面，请先打开游戏页后再启动置顶队列刷取"
        };
      }

      // stopPinnedQueue offline safety: STILL persist { mode: 'off', resumeAfterReload: false }!
      if (method === "stopPinnedQueue") {
        return await writeOfflineStopPinnedQueue(args, { tabFound, needsReload });
      }

      // syncPinnedTargets offline safety: safely update pinnedTargets/excludedTargets if record exists without touching mode/resumeAfterReload!
      if (method === "syncPinnedTargets") {
        return await writeOfflineSyncPinnedTargets(args, { tabFound, needsReload });
      }

      // pauseStandalone / stopStandalone offline safety: persist resumeAfterReload: false (and mode: 'off' when persistOff === true)!
      if (method === "pauseStandalone" || method === "stopStandalone") {
        return await writeOfflinePauseStandalone(args, { tabFound, needsReload });
      }

      if (method === "putCfg") {
        return await writeOfflineAddonCfg(args, { tabFound, needsReload });
      }

      const fallbackData = (method === "getRuntime" || method === "getStatus")
        ? await readOfflineAddonFallback()
        : null;
      return {
        ok: false,
        data: fallbackData,
        runtime: fallbackData,
        offline: true,
        tabFound,
        needsReload,
        error: (sent && sent.error) || "未检测到活跃的 Poke'Catch 游戏标签页"
      };
    }

    const reply = sent.response;
    if (!reply || typeof reply !== "object") {
      if (method === "startPinnedQueue") {
        return {
          ok: false,
          offline: true,
          tabFound: true,
          needsReload: true,
          data: null,
          runtime: null,
          error: "请先刷新游戏页面重新连接，再启动置顶队列刷取"
        };
      }
      if (method === "stopPinnedQueue") {
        return await writeOfflineStopPinnedQueue(args, { tabFound: true, needsReload: true });
      }
      if (method === "syncPinnedTargets") {
        return await writeOfflineSyncPinnedTargets(args, { tabFound: true, needsReload: true });
      }
      if (method === "pauseStandalone" || method === "stopStandalone") {
        return await writeOfflinePauseStandalone(args, { tabFound: true, needsReload: true });
      }
      return {
        ok: false,
        data: null,
        runtime: null,
        offline: true,
        tabFound: true,
        needsReload: true,
        error: "游戏标签页未返回有效响应"
      };
    }

    const extractedRuntime =
      (reply.runtime && typeof reply.runtime === "object" && reply.runtime) ||
      (reply.data && typeof reply.data === "object" && reply.data.runtime && typeof reply.data.runtime === "object"
        ? reply.data.runtime
        : (method === "getRuntime" || method === "getStatus") && reply.data && typeof reply.data === "object"
          ? reply.data
          : null);
    const out = {
      ok: Boolean(reply.ok),
      data: reply.data !== undefined ? reply.data : (extractedRuntime ? { runtime: extractedRuntime } : null),
      offline: false,
      tabFound: true,
      needsReload: false,
      error: reply.ok ? undefined : String(reply.error || "扩展操作失败")
    };
    if (extractedRuntime) {
      out.runtime = extractedRuntime;
    }
    if (reply.code) {
      out.code = reply.code;
    } else if (reply.data && typeof reply.data === "object" && reply.data.code) {
      out.code = reply.data.code;
    }
    return out;
  }

  async function handleOfflineNotify(payload) {
    const opts = payload && typeof payload === "object" ? payload : {};
    if (!chrome || !chrome.notifications || typeof chrome.notifications.create !== "function") {
      return { ok: false, error: "notifications API unavailable" };
    }
    const notifId = `${NOTIF_PREFIX}offline:${Date.now()}:${++notifSeq}`;
    const title = String(opts.title || "Poke'Catch 离线预测已到点！");
    const message = String(
      opts.message || "目标节点已越过 +3 分钟缓冲，现在可以重新打开或刷新游戏结算。"
    );
    return new Promise((resolve) => {
      try {
        chrome.notifications.create(
          notifId,
          {
            type: "basic",
            iconUrl: getNotificationIconUrl(),
            title,
            message,
            priority: 2
          },
          (createdId) => {
            void (chrome.runtime && chrome.runtime.lastError);
            resolve({ ok: true, id: createdId || notifId });
          }
        );
      } catch (err) {
        resolve({ ok: false, error: err && err.message ? err.message : String(err) });
      }
    });
  }

  async function handleRuntimeHeartbeat(payload, sender) {
    const opts = payload && typeof payload === "object" ? payload : {};
    const who = typeof opts.who === "string" ? opts.who.trim() : "";
    if (!who) return { ok: false, error: "Missing who key" };
    const runtime = opts.runtime && typeof opts.runtime === "object"
      ? Object.assign({}, opts.runtime, {
          tabId: sender && sender.tab && sender.tab.id != null ? sender.tab.id : opts.runtime.tabId ?? null,
          updatedAt: Date.now()
        })
      : null;
    const key = runtimeSessionKey(who);
    await sessionSet({ [key]: runtime });
    return { ok: true };
  }

  function ensureSidePanelBehavior() {
    if (chrome && chrome.sidePanel && typeof chrome.sidePanel.setPanelBehavior === "function") {
      try {
        const res = chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
        if (res && typeof res.catch === "function") res.catch(() => {});
      } catch (err) {
        // Ignore in older browsers
      }
    }
  }

  function ensureAlertAlarm() {
    if (!chrome || !chrome.alarms || typeof chrome.alarms.create !== "function") return;
    try {
      if (typeof chrome.alarms.clear === "function") {
        chrome.alarms.clear(LEGACY_ALARM_NAME);
      }
      chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
    } catch (err) {
      // Ignore
    }
  }

  async function initializeDefaults() {
    const existing = await storageGet([
      STORAGE_KEYS.ALERT_PREFS,
      STORAGE_KEYS.HUD_ENABLED,
      STORAGE_KEYS.MANUAL_CONTEXT
    ]);
    const patch = {};
    if (existing[STORAGE_KEYS.ALERT_PREFS] === undefined) {
      patch[STORAGE_KEYS.ALERT_PREFS] = normalizeAlertPrefs(DEFAULT_ALERT_PREFS);
    }
    if (existing[STORAGE_KEYS.HUD_ENABLED] === undefined) {
      patch[STORAGE_KEYS.HUD_ENABLED] = false;
    }
    if (existing[STORAGE_KEYS.MANUAL_CONTEXT] === undefined) {
      patch[STORAGE_KEYS.MANUAL_CONTEXT] = normalizeManualContext(DEFAULT_MANUAL_CONTEXT);
    }
    if (Object.keys(patch).length > 0) {
      await storageSet(patch);
    }
  }

  function extractPayload(message) {
    if (message && message.payload && typeof message.payload === "object") {
      return message.payload;
    }
    return message || {};
  }

  function registerListeners() {
    ensureSidePanelBehavior();
    ensureAlertAlarm();

    if (chrome && chrome.runtime && chrome.runtime.onInstalled) {
      chrome.runtime.onInstalled.addListener((details) => {
        ensureSidePanelBehavior();
        ensureAlertAlarm();
        initializeDefaults();
        const reason = details && typeof details.reason === "string" ? details.reason : "";
        // Only recover already-open stale tabs after extension install/update/reload.
        if (!reason || reason === "install" || reason === "update") {
          reinjectOpenGameTabs();
        }
      });
    }

    if (chrome && chrome.runtime && chrome.runtime.onStartup) {
      chrome.runtime.onStartup.addListener(() => {
        ensureSidePanelBehavior();
        ensureAlertAlarm();
        // Do NOT call reinjectOpenGameTabs() on browser startup: restored tabs load fresh
        // and manifest.json content_scripts injects them automatically without racing.
        evaluateAndNotify("startup");
      });
    }

    if (chrome && chrome.alarms && chrome.alarms.onAlarm) {
      chrome.alarms.onAlarm.addListener((alarm) => {
        if (!alarm || (alarm.name !== ALARM_NAME && alarm.name !== LEGACY_ALARM_NAME)) return;
        evaluateAndNotify("alarm");
      });
    }

    // Strict prefix guard: NEVER clear or hijack Lite's 'pcc:*' or 'pcc-watchdog:*' notifications!
    if (chrome && chrome.notifications && chrome.notifications.onClicked) {
      chrome.notifications.onClicked.addListener((notificationId) => {
        const idStr = String(notificationId || "");
        if (!idStr.startsWith(NOTIF_PREFIX)) return;
        try {
          if (chrome.notifications.clear) {
            chrome.notifications.clear(notificationId, () => {
              void (chrome.runtime && chrome.runtime.lastError);
            });
          }
          findTargetGameTab().then((tab) => {
            if (tab && tab.id != null) {
              updateTab(tab.id, { active: true });
              if (tab.windowId != null) focusWindow(tab.windowId);
            } else if (idStr.startsWith(`${NOTIF_PREFIX}offline:`)) {
              handleOpenGuide({ route: "offline" });
            }
          });
        } catch (err) {
          // Ignore focus errors
        }
      });
    }

    if (chrome && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (!message || typeof message.type !== "string") return false;
        let promise = null;
        switch (message.type) {
          case "PCG_SYNC_SAVE":
            promise = handleSyncSave(extractPayload(message), {
              tabId: sender && sender.tab && sender.tab.id != null ? sender.tab.id : null
            });
            break;
          case "PCG_IMPORT_MANUAL":
            promise = handleImportManual(extractPayload(message));
            break;
          case "PCG_CLEAR_SAVE":
            promise = handleClearSave();
            break;
          case "PCG_EVALUATE_NOW":
          case "PCG_EVAL_ALERTS_NOW":
            promise = evaluateAndNotify("manual_check", message.payload);
            break;
          case "PCG_RESET_ALERTS":
            promise = handleResetAlerts(extractPayload(message));
            break;
          case "PCG_SET_USER_PREFS":
            promise = handleSetUserPrefs(extractPayload(message));
            break;
          case "PCG_GET_STATE":
            promise = handleGetState();
            break;
          case "PCG_OPEN_SIDEPANEL":
            promise = handleOpenSidePanel(sender);
            break;
          case "PCG_OPEN_GUIDE":
            promise = handleOpenGuide(extractPayload(message));
            break;
          case "PCG_PULL_SAVE_NOW":
            promise = handlePullSaveNow();
            break;
          case "PCG_RELOAD_GAME_TAB":
            promise = handleReloadGameTab(extractPayload(message));
            break;
          case "PCG_ADDON_RPC":
            promise = handleAddonRpc(extractPayload(message));
            break;
          case "PCG_OFFLINE_NOTIFY":
            promise = handleOfflineNotify(extractPayload(message));
            break;
          case "PCG_RUNTIME_HEARTBEAT":
            promise = handleRuntimeHeartbeat(extractPayload(message), sender);
            break;
          case "PCG_SOLVE_BATTLE_TEAM":
            promise = handleSolveBattleTeam(extractPayload(message));
            break;
          case "PCG_EVALUATE_BATTLE_TEAM":
            promise = handleEvaluateBattleTeam(extractPayload(message));
            break;
          case "PCG_GET_AUTO_LINEUP_PREFS":
            promise = handleGetAutoLineupPrefs();
            break;
          case "PCG_SET_AUTO_LINEUP_PREFS":
            promise = handleSetAutoLineupPrefs(extractPayload(message));
            break;
          case "PCG_GET_QOL_PREFS":
            promise = handleGetQolPrefs();
            break;
          case "PCG_SET_QOL_PREFS":
            promise = handleSetQolPrefs(extractPayload(message));
            break;
          case "PCG_BACKUP_SAVE":
            promise = handleBackupSave(extractPayload(message));
            break;
          case "PCG_BACKUP_LIST":
            promise = handleBackupList(extractPayload(message));
            break;
          case "PCG_BACKUP_DELETE":
            promise = handleBackupDelete(extractPayload(message));
            break;
          case "PCG_SYNC_FRIENDS":
            promise = handleSyncFriends(extractPayload(message), sender);
            break;
          case "PCG_QOL_ACTION":
            promise = handleQolAction(extractPayload(message));
            break;
          case "PCG_UG_PLAN_SYNC":
            promise = handleUgPlanSync(extractPayload(message), sender);
            break;
          case "PCG_UG_PLAN_GET":
            promise = handleUgPlanGet(extractUgCommandPayload(message));
            break;
          case "PCG_UG_PLAN_RUN":
            promise = handleUgPlanRun(extractUgCommandPayload(message));
            break;
          case "PCG_UG_PLAN_CANCEL":
            promise = handleUgPlanCancel(extractUgCommandPayload(message));
            break;
          case "PCG_UG_PLAN_CONFIG":
            promise = handleUgPlanConfig(extractUgCommandPayload(message));
            break;
          case "PCG_UG_DISPATCH":
            promise = handleUgDispatch(extractUgCommandPayload(message));
            break;
          default:
            return false;
        }
        promise
          .then((res) => sendResponse(res))
          .catch((err) => sendResponse({ ok: false, error: err && err.message ? err.message : String(err) }));
        return true;
      });
    }
  }

  registerListeners();

  // Expose internal helpers for Node/VM verification tests
  global.PcgCompanionBackground = Object.freeze({
    STORAGE_KEYS,
    ALARM_NAME,
    LEGACY_ALARM_NAME,
    NOTIF_PREFIX,
    MIRROR_PATTERNS,
    ALLOWED_ADDON_METHODS,
    ALERT_CATEGORIES,
    DEFAULT_ALERT_PREFS,
    GUIDE_SITE_URL,
    MAX_BACKUP_ACCOUNTS,
    AUTO_LINEUP_MODES,
    DEFAULT_AUTO_LINEUP_PREFS,
    DEFAULT_QOL_PREFS,
    deriveWhoKey,
    alertStorageKey,
    prefsStorageKey,
    runtimeSessionKey,
    normalizeAlertPrefs,
    normalizeUserPrefs,
    normalizeAutoLineupPrefs,
    normalizeQolPrefs,
    buildBackupsSummary,
    parseFriendFpEntry,
    computeFriendGiftLevel,
    sanitizeFriendsSnapshot,
    mergeFriendsWithSave,
    buildFriendsSummary,
    buildPlannerContext,
    isGameTabUrl,
    isMissingReceiverError,
    RUNTIME_INJECT_MARKER,
    findCandidateGameTabs,
    findTargetGameTab,
    probeTabRuntimeState,
    injectGameTabScripts,
    sendGameTabMessageWithRecovery,
    reinjectOpenGameTabs,
    handleReloadGameTab,
    evaluateAndNotify,
    handleSyncSave,
    handleImportManual,
    handleClearSave,
    handleResetAlerts,
    handleSetUserPrefs,
    handleGetState,
    handleGetAutoLineupPrefs,
    handleSetAutoLineupPrefs,
    handleGetQolPrefs,
    handleSetQolPrefs,
    handleBackupSave,
    handleBackupList,
    handleBackupDelete,
    handleSyncFriends,
    handleQolAction,
    handleUgPlanSync,
    handleUgPlanGet,
    handleUgPlanRun,
    handleUgPlanCancel,
    handleUgPlanConfig,
    handleUgDispatch,
    handleSolveBattleTeam,
    handleOpenSidePanel,
    handleOpenGuide,
    handlePullSaveNow,
    handleAddonRpc,
    extractAddonRpcRequest,
    writeOfflineAddonCfg,
    writeOfflineStopPinnedQueue,
    writeOfflineSyncPinnedTargets,
    writeOfflinePauseStandalone,
    handleOfflineNotify,
    handleRuntimeHeartbeat
  });
})(typeof self !== "undefined" ? self : globalThis);

// Fusion commands from the extension's isolated game scripts only.
(()=>{
  const grants=new Map();
  chrome.tabs?.onRemoved?.addListener(id=>{
    for(const [owner,grant] of grants)if(grant.id===id)grants.delete(owner);
  });
  chrome.runtime.onMessage.addListener((m,s,reply)=>{
    if(m?.type==='PCC21_TRIAL'&&s.tab&&s.id===chrome.runtime.id){
      chrome.sidePanel.open({windowId:s.tab.windowId}).then(()=>chrome.storage.local.set({pccTrialNav:{at:Date.now(),windowId:s.tab.windowId}})).then(()=>reply(true),()=>reply(false));
      return true;
    }
    if(!s.tab||s.id!==chrome.runtime.id||!['PCC21_LEASE','PCC21_FAST'].includes(m?.type))return false;
    const now=Date.now(),id=s.tab.id;
    for(const [key,v] of grants)if(v.until<now)grants.delete(key);
    if(m.type==='PCC21_LEASE'){
      const granted=!grants.has(m.owner)||grants.get(m.owner).id===id;
      if(granted)grants.set(m.owner,{id,until:now+5000});
      reply({granted});return false;
    }
    (async()=>{
      const prefs=(await chrome.storage.local.get('pcgComp.qolPrefs'))['pcgComp.qolPrefs'];
      const grant=grants.get(m.owner);
      if(!prefs?.fastWrite||prefs.globalPause||grant?.id!==id||!(grant.until>Date.now())||!s.tab.active)return false;
      const [{result}]=await chrome.scripting.executeScript({target:{tabId:id},world:'MAIN',
        func:(ch,restart,from)=>window.__pccTravel21?.(ch,restart,from)===true,args:[m.ch,!!m.restart,m.from]});
      return result;
    })().then(reply,()=>reply(false));return true;
  });
})();
