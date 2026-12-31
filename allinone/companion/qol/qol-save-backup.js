/* Poke'Catch Unified MV3 — Anti-Wipe Multi-Account Save Backup & Login Rescue Orb
 * Ported cleanly from GreasyFork 609205 SAVE_BACKUP_MODULE to Chrome MV3:
 *  - Strictly read-only on game localStorage (gachamon-save-v1, pokecatch-cloud-user,
 *    pokecatch-cloud-wiped, pokecatch-ban).
 *  - Monotonic progress guard across dexCount, shinyDexCount, badges, battles, megaCount.
 *  - Detects cloudWiped / banned anomalies and NEVER overwrites a good backup with wiped data.
 *  - Sends PCG_BACKUP_SAVE to Service Worker (stored in chrome.storage.local['pcgComp.backups'])
 *    only when non-regressing & content hash changed & interval elapsed.
 *  - Injects a subtle Shadow-DOM "存档急救" rescue orb on login/title screen or when save looks
 *    wiped/regressed, offering 1-click copy of any backed-up slot JSON or live JSON.
 */
/* global chrome */

(function (root) {
  "use strict";

  if (typeof root.__PCG_SAVE_BACKUP_TEARDOWN__ === "function") {
    try {
      root.__PCG_SAVE_BACKUP_TEARDOWN__();
    } catch (_) {
      // Ignore prior teardown errors
    }
  }

  const QOL = root.PCG_QOL;
  if (!QOL) {
    return;
  }

  let disposed = false;

  const SAVE_KEY = "gachamon-save-v1";
  const CLOUD_USER_KEY = "pokecatch-cloud-user";
  const CLOUD_WIPED_KEY = "pokecatch-cloud-wiped";
  const BAN_KEY = "pokecatch-ban";
  const BACKUPS_STORAGE_KEY = QOL.BACKUPS_STORAGE_KEY || "pcgComp.backups";

  const BACKUP_INTERVAL_MS = 15 * 60 * 1000;
  const POLL_INTERVAL_MS = 60 * 1000;
  const INITIAL_DELAY_MS = 15 * 1000;
  const ERROR_RETRY_COOLDOWN_MS = 5 * 60 * 1000;
  const RESCUE_HOST_ID = "pcg-qol-rescue-host";
  const RESCUE_POS_STORAGE_KEY = "pcg_rescue_orb_pos_v1";
  const RESCUE_COLLAPSED_STORAGE_KEY = "pcg_rescue_orb_collapsed_v1";
  const RESCUE_DISMISSED_SESSION_KEY = "pcg_rescue_orb_dismissed_v1";
  const GEN_DATASET_KEY = "pcgSaveBackupGen";
  const GEN_ATTR_NAME = "data-pcg-save-backup-gen";
  const MY_GEN = `sb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const DRAG_THRESHOLD_PX = 5;

  const hadChromeRuntime = (() => {
    try {
      return Boolean(typeof chrome !== "undefined" && chrome && chrome.runtime && chrome.runtime.id);
    } catch (_) {
      return false;
    }
  })();

  function isSuperseded() {
    const docEl = root.document && root.document.documentElement;
    if (!docEl || !docEl.dataset) return false;
    const cur = docEl.dataset[GEN_DATASET_KEY];
    return Boolean(cur && cur !== MY_GEN);
  }

  function isExtensionContextInvalidated() {
    try {
      if (typeof chrome !== "undefined" && chrome && chrome.runtime) {
        return !chrome.runtime.id;
      }
      if (hadChromeRuntime) return true;
    } catch (_) {
      return true;
    }
    return false;
  }

  function isContextDead() {
    return disposed || isExtensionContextInvalidated() || isSuperseded();
  }

  function claimGeneration() {
    const doc = root.document;
    const docEl = doc && doc.documentElement;
    if (docEl && docEl.dataset) {
      docEl.dataset[GEN_DATASET_KEY] = MY_GEN;
    }
    try {
      doc?.querySelectorAll?.(`#${RESCUE_HOST_ID}`)?.forEach((el) => {
        if (el.getAttribute("data-pcg-gen") !== MY_GEN) el.remove();
      });
    } catch (_) {}
  }

  claimGeneration();

  const MONOTONIC_METRIC_CHECKS = [
    ["dexCount", "dex_regressed"],
    ["shinyDexCount", "shiny_dex_regressed"],
    ["badges", "badges_regressed"],
    ["battles", "battles_regressed"],
    ["megaCount", "mega_regressed"]
  ];

  // ---------------------------------------------------------------------------
  // 1. Pure Hashing, Identity, Progress Metrics & Guard Logic
  // ---------------------------------------------------------------------------
  function fnv1aHex8(inputText) {
    let hash = 2166136261;
    const str = String(inputText || "");
    for (let i = 0; i < str.length; i++) {
      hash = Math.imul(hash ^ str.charCodeAt(i), 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  function computeContentHash(rawJson) {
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

  function sanitizeTrainerName(name) {
    const cleaned = String(name || "")
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")
      .replace(/\s+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^[._]+|[._]+$/g, "")
      .slice(0, 24)
      .replace(/[._]+$/g, "");
    return cleaned || "trainer";
  }

  function extractAccountIdentity(saveState, cloudUserRaw) {
    const trainerName =
      typeof saveState?.trainer?.name === "string" && saveState.trainer.name.trim()
        ? saveState.trainer.name.trim()
        : "trainer";
    let cloudUserId = "";
    if (typeof cloudUserRaw === "string" && cloudUserRaw.trim()) {
      try {
        const cloudUserData = JSON.parse(cloudUserRaw);
        if (typeof cloudUserData?.user === "string" && cloudUserData.user.trim()) {
          cloudUserId = cloudUserData.user.trim();
        }
      } catch (err) {
        // Ignore invalid cloud user JSON
      }
    }
    if (cloudUserId) {
      const alnumId = cloudUserId.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
      const shortId = alnumId.length >= 8 ? alnumId.slice(0, 8) : fnv1aHex8(cloudUserId);
      return {
        accountKey: "cloud_" + cloudUserId,
        shortId,
        isCloud: true,
        trainerName
      };
    }
    const trainerInfo = saveState?.trainer;
    if (trainerInfo && (trainerInfo.since != null || trainerInfo.id != null)) {
      const rawId = `${trainerInfo.since ?? ""}_${trainerInfo.id ?? ""}`;
      return {
        accountKey: "local_" + rawId,
        shortId: fnv1aHex8(rawId),
        isCloud: false,
        trainerName
      };
    }
    return null;
  }

  function extractCloudUserAccountKey(cloudUserRaw) {
    if (typeof cloudUserRaw !== "string" || !cloudUserRaw.trim()) return "";
    try {
      const cloudUserData = JSON.parse(cloudUserRaw);
      if (typeof cloudUserData?.user === "string" && cloudUserData.user.trim()) {
        return "cloud_" + cloudUserData.user.trim();
      }
    } catch (err) {
      // Ignore
    }
    return "";
  }

  function buildSlotKey(trainerName, shortId) {
    return sanitizeTrainerName(trainerName) + "_" + (shortId || "00000000");
  }

  function readCountPair(rawCount) {
    if (Array.isArray(rawCount)) {
      return Math.max(0, Math.floor(+rawCount[0] || 0)) + Math.max(0, Math.floor(+rawCount[1] || 0));
    }
    if (typeof rawCount === "number" && Number.isFinite(rawCount)) {
      return Math.max(0, Math.floor(rawCount));
    }
    return 0;
  }

  function countObtainedMegaStones(saveState) {
    let count = 0;
    for (const bucket of [saveState?.mega?.g, saveState?.mega?.s]) {
      if (!bucket || typeof bucket !== "object") continue;
      for (const val of Object.values(bucket)) {
        if (readCountPair(val) > 0) count++;
      }
    }
    return count;
  }

  function extractProgressMetrics(saveState) {
    const dexMap = saveState?.dex && typeof saveState.dex === "object" ? saveState.dex : null;
    let dexCount = 0;
    let shinyDexCount = 0;
    if (dexMap) {
      for (const entry of Object.values(dexMap)) {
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
    const badges = Array.isArray(saveState?.adv?.badges) ? saveState.adv.badges.length : 0;
    const battles = Math.max(0, Math.floor(+(saveState?.stats?.battles || 0)));
    const megaCount = countObtainedMegaStones(saveState);
    return {
      hasTrainer: Boolean(saveState?.trainer),
      dexCount,
      shinyDexCount,
      badges,
      battles,
      megaCount
    };
  }

  function isAccountWipedOrBanned(cloudUserRaw, cloudWipedRaw, banRaw, nowMs) {
    const now = nowMs == null ? Date.now() : nowMs;
    if (typeof cloudWipedRaw === "string" && cloudWipedRaw.trim()) {
      return { blocked: true, reason: "cloud_wiped_flag" };
    }
    if (typeof banRaw === "string" && banRaw.trim()) {
      try {
        const banData = JSON.parse(banRaw);
        if (banData && (!banData.until || Date.parse(banData.until) > now)) {
          return { blocked: true, reason: "account_banned" };
        }
      } catch (err) {
        return { blocked: true, reason: "account_banned" };
      }
    }
    if (typeof cloudUserRaw === "string" && cloudUserRaw.trim()) {
      try {
        const cloudUserData = JSON.parse(cloudUserRaw);
        if (cloudUserData && +cloudUserData.wiped > 0 && cloudUserData.played === false) {
          return { blocked: true, reason: "cloud_user_wiped" };
        }
      } catch (err) {
        // Ignore
      }
    }
    return { blocked: false, reason: "" };
  }

  function deriveLegacyWhoKey(saveState) {
    const tr = saveState?.trainer;
    if (!tr || typeof tr !== "object") return "";
    let raw = "";
    if (tr.since != null && tr.id != null) {
      raw = `${tr.since}-${tr.id}`;
    } else if (tr.id != null) {
      raw = `trainer-${tr.id}`;
    } else if (tr.name) {
      raw = String(tr.name);
    }
    return raw ? raw.trim().replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 48) : "";
  }

  function extractStoredRawJson(entry) {
    if (!entry || typeof entry !== "object") return "";
    if (typeof entry.rawJson === "string" && entry.rawJson.trim()) return entry.rawJson;
    if (typeof entry.saveRaw === "string" && entry.saveRaw.trim()) return entry.saveRaw;
    return "";
  }

  function extractEntryTimestamp(entry) {
    if (!entry || typeof entry !== "object") return 0;
    const ts = Number(entry.lastBackupAt ?? entry.savedAt ?? entry.updatedAt ?? 0);
    return Number.isFinite(ts) && ts > 0 ? ts : 0;
  }

  function extractEntryMetrics(entry) {
    if (!entry || typeof entry !== "object") return null;
    if (entry.metrics && typeof entry.metrics === "object") {
      return entry.metrics;
    }
    const raw = extractStoredRawJson(entry);
    if (raw) {
      const parsed = QOL.parseSaveJson(raw);
      if (parsed) return extractProgressMetrics(parsed);
    }
    return null;
  }

  function findPreviousEntry(backupsMap, identity, saveState) {
    if (!backupsMap || typeof backupsMap !== "object" || !identity) return null;
    const slotKey = buildSlotKey(identity.trainerName, identity.shortId);
    const legacyWho = saveState ? deriveLegacyWhoKey(saveState) : "";
    const entries = Object.values(backupsMap);
    const exact = entries.find(entry => entry?.accountKey === identity.accountKey);
    if (exact) return exact;
    for (const [key, entry] of Object.entries(backupsMap)) {
      if (!entry || typeof entry !== "object" || /^(?:cloud|local)_/.test(entry.accountKey)) continue;
      if (key === slotKey || key === identity.accountKey || (legacyWho && key === legacyWho)) return entry;
      if (entry.slotKey && entry.slotKey === slotKey) return entry;
      if (entry.key && (entry.key === slotKey || entry.key === identity.accountKey)) return entry;
      if (entry.shortId && entry.shortId === identity.shortId && Boolean(entry.isCloud) === Boolean(identity.isCloud)) {
        return entry;
      }
      if (legacyWho && (entry.who === legacyWho || entry.key === legacyWho)) {
        return entry;
      }
    }
    return null;
  }

  function evaluateBackupDecision({
    rawJson,
    saveState,
    cloudUserRaw,
    cloudWipedRaw,
    banRaw,
    backupsMap,
    nowMs = Date.now(),
    intervalMs = BACKUP_INTERVAL_MS,
    forceInterval = false
  }) {
    if (typeof rawJson !== "string" || !rawJson || !saveState || typeof saveState !== "object" || !saveState.trainer) {
      return { shouldBackup: false, reason: "no_save" };
    }
    const guardResult = isAccountWipedOrBanned(cloudUserRaw, cloudWipedRaw, banRaw, nowMs);
    if (guardResult.blocked) {
      return { shouldBackup: false, reason: guardResult.reason };
    }
    const identity = extractAccountIdentity(saveState, cloudUserRaw);
    if (!identity) {
      return { shouldBackup: false, reason: "no_identity" };
    }
    const metrics = extractProgressMetrics(saveState);
    if (metrics.dexCount <= 0) {
      return { shouldBackup: false, reason: "empty_dex", accountKey: identity.accountKey, metrics };
    }

    const previousEntry = findPreviousEntry(backupsMap, identity, saveState);
    const prevMetrics = extractEntryMetrics(previousEntry);
    if (previousEntry && prevMetrics) {
      for (const [field, reason] of MONOTONIC_METRIC_CHECKS) {
        const prevVal = Number.isFinite(+prevMetrics[field]) ? +prevMetrics[field] : 0;
        if (metrics[field] < prevVal) {
          return { shouldBackup: false, reason, accountKey: identity.accountKey, metrics };
        }
      }
    }

    const prevBackupAt = extractEntryTimestamp(previousEntry);
    if (!forceInterval && previousEntry && prevBackupAt > 0 && nowMs - prevBackupAt < intervalMs) {
      return { shouldBackup: false, reason: "interval_not_elapsed", accountKey: identity.accountKey, metrics };
    }

    const contentHash = computeContentHash(rawJson);
    const prevRaw = extractStoredRawJson(previousEntry);
    const prevHash = previousEntry?.contentHash || (prevRaw ? computeContentHash(prevRaw) : "");
    if (previousEntry && prevHash && prevHash === contentHash) {
      return { shouldBackup: false, reason: "unchanged", accountKey: identity.accountKey, metrics };
    }

    const slotKey = previousEntry?.slotKey || buildSlotKey(identity.trainerName, identity.shortId);
    const legacyWho = deriveLegacyWhoKey(saveState);
    return {
      shouldBackup: true,
      reason: previousEntry ? "periodic_update" : "initial_backup",
      accountKey: identity.accountKey,
      slotKey,
      identity,
      metrics,
      contentHash,
      payload: {
        key: slotKey,
        who: legacyWho || slotKey,
        accountKey: identity.accountKey,
        slotKey,
        trainerName: identity.trainerName,
        shortId: identity.shortId,
        isCloud: identity.isCloud,
        lastBackupAt: nowMs,
        savedAt: nowMs,
        contentHash,
        metrics: {
          dexCount: metrics.dexCount,
          shinyDexCount: metrics.shinyDexCount,
          badges: metrics.badges,
          battles: metrics.battles,
          megaCount: metrics.megaCount
        },
        rawJson,
        byteSize: rawJson.length
      }
    };
  }

  function formatBackupTime(timestampMs) {
    if (!Number.isFinite(+timestampMs) || +timestampMs <= 0) return "";
    const d = new Date(+timestampMs);
    if (Number.isNaN(d.getTime())) return "";
    const pad2 = (v) => String(v).padStart(2, "0");
    return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  // ---------------------------------------------------------------------------
  // 2. Local Input Reading & Storage Access
  // ---------------------------------------------------------------------------
  function readLocalInputs() {
    let rawJson = "";
    let cloudUserRaw = "";
    let cloudWipedRaw = "";
    let banRaw = "";
    try {
      rawJson = root.localStorage?.getItem?.(SAVE_KEY) || "";
      cloudUserRaw = root.localStorage?.getItem?.(CLOUD_USER_KEY) || "";
      cloudWipedRaw = root.localStorage?.getItem?.(CLOUD_WIPED_KEY) || "";
      banRaw = root.localStorage?.getItem?.(BAN_KEY) || "";
    } catch (err) {
      return null;
    }
    const saveState = rawJson ? QOL.parseSaveJson(rawJson) : null;
    return { rawJson, saveState, cloudUserRaw, cloudWipedRaw, banRaw };
  }

  function readBackupsFromStorage() {
    return new Promise((resolve) => {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        try {
          chrome.storage.local.get([BACKUPS_STORAGE_KEY], (items) => {
            if (!chrome.runtime?.lastError && items && items[BACKUPS_STORAGE_KEY] && typeof items[BACKUPS_STORAGE_KEY] === "object") {
              resolve(items[BACKUPS_STORAGE_KEY]);
              return;
            }
            QOL.sendMessage({ type: "PCG_BACKUP_LIST", includeRaw: true }).then((res) => {
              if (res && res.ok && res.backups && typeof res.backups === "object") {
                resolve(res.backups);
              } else {
                resolve({});
              }
            });
          });
          return;
        } catch (err) {
          // Fall through
        }
      }
      QOL.sendMessage({ type: "PCG_BACKUP_LIST", includeRaw: true }).then((res) => {
        resolve(res && res.ok && res.backups && typeof res.backups === "object" ? res.backups : {});
      });
    });
  }

  function normalizeBackupsMap(rawBackups) {
    if (!rawBackups) return {};
    if (Array.isArray(rawBackups)) {
      const map = {};
      for (const item of rawBackups) {
        if (!item || typeof item !== "object") continue;
        const key = item.slotKey || item.key || item.accountKey || item.who || "";
        if (key) map[key] = item;
      }
      return map;
    }
    if (typeof rawBackups === "object") return rawBackups;
    return {};
  }

  async function listCopyCandidates() {
    const inputs = readLocalInputs() || {
      rawJson: "",
      saveState: null,
      cloudUserRaw: "",
      cloudWipedRaw: "",
      banRaw: ""
    };
    const { rawJson, saveState, cloudUserRaw, cloudWipedRaw, banRaw } = inputs;
    const backupsMap = normalizeBackupsMap(await readBackupsFromStorage());
    const nowMs = Date.now();
    const hasValidLive = Boolean(rawJson.trim() && saveState && typeof saveState === "object" && saveState.trainer);
    const guardResult = isAccountWipedOrBanned(cloudUserRaw, cloudWipedRaw, banRaw, nowMs);
    const currentIdentity = hasValidLive ? extractAccountIdentity(saveState, cloudUserRaw) : null;
    const liveMetrics = hasValidLive ? extractProgressMetrics(saveState) : null;
    const fallbackCloudKey = currentIdentity ? "" : extractCloudUserAccountKey(cloudUserRaw);
    const effectiveCurrentKey = currentIdentity?.accountKey || fallbackCloudKey;
    const currentLegacyWho = hasValidLive ? deriveLegacyWhoKey(saveState) : "";
    const previousForAccount = currentIdentity
      ? findPreviousEntry(backupsMap, currentIdentity, saveState)
      : effectiveCurrentKey
        ? Object.values(backupsMap).find((e) => e && e.accountKey === effectiveCurrentKey) || null
        : null;

    const backupItems = [];
    for (const [k, entry] of Object.entries(backupsMap)) {
      if (!entry || typeof entry !== "object") continue;
      const storedRaw = extractStoredRawJson(entry);
      if (!storedRaw.trim()) continue;
      const slotKey = entry.slotKey || entry.key || k;
      const accountKey = entry.accountKey || entry.who || "";
      const isCur = Boolean(
        (effectiveCurrentKey && accountKey === effectiveCurrentKey) ||
        (!/^(?:local|cloud)_/.test(accountKey) && currentLegacyWho && (entry.who === currentLegacyWho || entry.key === currentLegacyWho))
      );
      backupItems.push({
        id: "backup:" + (accountKey || slotKey),
        source: "backup",
        accountKey,
        slotKey,
        trainerName: entry.trainerName || "trainer",
        shortId: entry.shortId || "",
        isCloud: Boolean(entry.isCloud),
        lastBackupAt: extractEntryTimestamp(entry),
        metrics: extractEntryMetrics(entry),
        rawJson: storedRaw,
        byteSize: storedRaw.length,
        isCurrentAccount: isCur,
        warning: ""
      });
    }
    backupItems.sort((a, b) => {
      const curDiff = (b.isCurrentAccount ? 1 : 0) - (a.isCurrentAccount ? 1 : 0);
      if (curDiff !== 0) return curDiff;
      return (b.lastBackupAt || 0) - (a.lastBackupAt || 0);
    });

    let liveItem = null;
    if (rawJson.trim()) {
      let warning = "";
      if (guardResult.reason === "account_banned") {
        warning = "已封禁";
      } else if (guardResult.reason === "cloud_wiped_flag" || guardResult.reason === "cloud_user_wiped") {
        warning = "已删档";
      } else if (!hasValidLive) {
        warning = "未初始化";
      } else if (liveMetrics.dexCount <= 0) {
        warning = "空图鉴";
      } else if (previousForAccount?.metrics) {
        for (const [field] of MONOTONIC_METRIC_CHECKS) {
          const prevVal = Number.isFinite(+previousForAccount.metrics[field]) ? +previousForAccount.metrics[field] : 0;
          if (liveMetrics[field] < prevVal) {
            warning = "进度回退";
            break;
          }
        }
      }
      const liveTrainerName =
        currentIdentity?.trainerName ||
        (typeof saveState?.trainer?.name === "string" && saveState.trainer.name.trim()
          ? saveState.trainer.name.trim()
          : "当前页面存档");
      liveItem = {
        id: "live:current",
        source: "live",
        accountKey: effectiveCurrentKey || "",
        slotKey: "",
        trainerName: liveTrainerName,
        shortId: currentIdentity?.shortId || "",
        isCloud: Boolean(currentIdentity?.isCloud || fallbackCloudKey),
        lastBackupAt: 0,
        metrics: liveMetrics,
        rawJson,
        byteSize: rawJson.length,
        isCurrentAccount: true,
        warning
      };
    }

    if (liveItem && !liveItem.warning) {
      return [liveItem, ...backupItems];
    }
    return liveItem ? [...backupItems, liveItem] : backupItems;
  }

  // ---------------------------------------------------------------------------
  // 3. Auto-Backup Loop (via SW PCG_BACKUP_SAVE)
  // ---------------------------------------------------------------------------
  const errorRetryMap = new Map();
  let runningCheck = false;
  let lastBackupCount = 0;

  async function runOnce(forceInterval) {
    if (isContextDead()) {
      teardown();
      return { triggered: false, reason: "disposed" };
    }
    if (runningCheck) return { triggered: false, reason: "busy" };
    if (!forceInterval && QOL.getPref("backupEnabled") === false) {
      return { triggered: false, reason: "disabled" };
    }
    runningCheck = true;
    try {
      const inputs = readLocalInputs();
      if (!inputs) return { triggered: false, reason: "storage_unavailable" };

      const backupsMap = normalizeBackupsMap(await readBackupsFromStorage());
      if (isContextDead()) {
        teardown();
        return { triggered: false, reason: "disposed" };
      }
      lastBackupCount = Object.keys(backupsMap).length;
      const nowMs = Date.now();
      const decision = evaluateBackupDecision({
        rawJson: inputs.rawJson,
        saveState: inputs.saveState,
        cloudUserRaw: inputs.cloudUserRaw,
        cloudWipedRaw: inputs.cloudWipedRaw,
        banRaw: inputs.banRaw,
        backupsMap,
        nowMs,
        forceInterval: Boolean(forceInterval)
      });

      if (!document.hidden) syncRescueOrbVisibility(inputs, backupsMap);

      if (!decision.shouldBackup) {
        return { triggered: false, reason: decision.reason };
      }

      const lastErr = errorRetryMap.get(decision.accountKey) || 0;
      if (!forceInterval && lastErr && nowMs - lastErr < ERROR_RETRY_COOLDOWN_MS) {
        return { triggered: false, reason: "error_cooldown" };
      }

      const res = await QOL.sendMessage({
        type: "PCG_BACKUP_SAVE",
        payload: decision.payload
      });
      if (res && res.ok) {
        errorRetryMap.delete(decision.accountKey);
        return {
          triggered: true,
          reason: decision.reason,
          slotKey: decision.slotKey,
          accountKey: decision.accountKey,
          metrics: decision.metrics
        };
      }
      errorRetryMap.set(decision.accountKey, Date.now());
      return { triggered: false, reason: (res && res.error) || "sw_save_failed" };
    } finally {
      runningCheck = false;
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Login-Page / Wiped-Save Rescue Orb (Isolated Shadow DOM, Dark-First)
  // ---------------------------------------------------------------------------
  function readSavedRescueCollapsed() {
    try {
      const raw = root.localStorage?.getItem(RESCUE_COLLAPSED_STORAGE_KEY);
      if (raw === "0" || raw === "false") return false;
      if (raw === "1" || raw === "true") return true;
    } catch (_) {}
    return true; // Default collapsed when no saved user preference says expanded
  }

  function writeSavedRescueCollapsed(isCollapsed) {
    try {
      root.localStorage?.setItem(RESCUE_COLLAPSED_STORAGE_KEY, isCollapsed ? "1" : "0");
    } catch (_) {}
  }

  function readSessionDismissed() {
    try {
      return root.sessionStorage?.getItem(RESCUE_DISMISSED_SESSION_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function writeSessionDismissed(flag) {
    try {
      if (flag) {
        root.sessionStorage?.setItem(RESCUE_DISMISSED_SESSION_KEY, "1");
      } else {
        root.sessionStorage?.removeItem(RESCUE_DISMISSED_SESSION_KEY);
      }
    } catch (_) {}
  }

  let rescueHost = null;
  let rescueShadow = null;
  let rescueThemeObs = null;
  let rescueGenObs = null;
  let rescueDragCleanups = [];
  let menuHeaderDragCleanup = null;
  let menuOpen = false;
  let userDismissed = readSessionDismissed();
  let feedbackTimer = 0;

  function syncRescueTheme() {
    if (!rescueHost) return;
    const isLight = root.document?.documentElement?.dataset?.theme === "light";
    rescueHost.setAttribute("data-theme", isLight ? "light" : "dark");
    rescueHost.toggleAttribute("data-light", isLight);
  }

  function disconnectRescueThemeObs() {
    if (rescueThemeObs) {
      rescueThemeObs.disconnect();
      rescueThemeObs = null;
    }
  }

  function ensureRescueThemeObs() {
    const docEl = root.document?.documentElement;
    if (!docEl || rescueThemeObs || typeof MutationObserver !== "function") return;
    rescueThemeObs = new MutationObserver(() => {
      if (isContextDead()) {
        teardown();
        return;
      }
      syncRescueTheme();
    });
    rescueThemeObs.observe(docEl, { attributes: true, attributeFilter: ["data-theme"] });
  }

  function clampRescuePosition(host, left, top) {
    const vw = Math.max(240, Number(root.innerWidth) || 1200);
    const vh = Math.max(160, Number(root.innerHeight) || 800);
    const rect = host && typeof host.getBoundingClientRect === "function" ? host.getBoundingClientRect() : null;
    const w = Math.max((host && host.offsetWidth) || 0, (rect && rect.width) || 0, 180);
    const h = Math.max((host && host.offsetHeight) || 0, (rect && rect.height) || 0, 44);
    const pad = 8;
    const maxLeft = Math.max(pad, vw - w - pad);
    const maxTop = Math.max(pad, vh - h - pad);
    return {
      left: Math.round(Math.max(pad, Math.min(maxLeft, left))),
      top: Math.round(Math.max(pad, Math.min(maxTop, top)))
    };
  }

  function syncRescueAlignment() {
    if (!rescueHost || !rescueShadow) return;
    const wrap = rescueShadow.querySelector(".wrap");
    if (!wrap) return;
    const vw = Math.max(240, Number(root.innerWidth) || 1200);
    const rect = typeof rescueHost.getBoundingClientRect === "function" ? rescueHost.getBoundingClientRect() : null;
    const leftVal = rescueHost.style.left && rescueHost.style.left !== "auto"
      ? parseFloat(rescueHost.style.left)
      : rect && Number.isFinite(rect.left)
        ? rect.left
        : vw;
    const widthVal = Math.max(rescueHost.offsetWidth || 0, (rect && rect.width) || 0, 180);
    const alignLeft = Number.isFinite(leftVal) && leftVal + widthVal / 2 < vw / 2;
    wrap.classList.toggle("align-left", alignLeft);
  }

  function clampRescueHostIntoViewport(persist) {
    if (!rescueHost || !rescueHost.style || !rescueHost.style.left || rescueHost.style.left === "auto") {
      syncRescueAlignment();
      return;
    }
    const curLeft = parseFloat(rescueHost.style.left);
    const curTop = parseFloat(rescueHost.style.top);
    if (!Number.isFinite(curLeft) || !Number.isFinite(curTop)) return;
    const clamped = clampRescuePosition(rescueHost, curLeft, curTop);
    rescueHost.style.left = `${clamped.left}px`;
    rescueHost.style.top = `${clamped.top}px`;
    rescueHost.style.right = "auto";
    rescueHost.style.bottom = "auto";
    syncRescueAlignment();
    if (persist) {
      try {
        root.localStorage?.setItem(RESCUE_POS_STORAGE_KEY, JSON.stringify(clamped));
      } catch (_) {}
    }
  }

  function applySavedRescuePosition(host) {
    try {
      const raw = root.localStorage?.getItem(RESCUE_POS_STORAGE_KEY);
      if (!raw) return;
      const pos = JSON.parse(raw);
      if (Number.isFinite(pos?.left) && Number.isFinite(pos?.top)) {
        const clamped = clampRescuePosition(host, pos.left, pos.top);
        host.style.left = `${clamped.left}px`;
        host.style.top = `${clamped.top}px`;
        host.style.right = "auto";
        host.style.bottom = "auto";
      }
    } catch (_) {}
  }

  function attachRescueDraggable(host, handle) {
    let pending = false;
    let dragging = false;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;
    let lastPos = null;
    let suppressClickUntil = 0;

    function onPointerDown(ev) {
      if (isContextDead()) {
        teardown();
        return;
      }
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      if (ev.target && typeof ev.target.closest === "function" && ev.target.closest("button")) return;
      const rect = typeof host.getBoundingClientRect === "function"
        ? host.getBoundingClientRect()
        : { left: parseFloat(host.style.left) || 8, top: parseFloat(host.style.top) || 8 };
      pending = true;
      dragging = false;
      activePointerId = ev.pointerId != null ? ev.pointerId : null;
      startX = Number(ev.clientX) || 0;
      startY = Number(ev.clientY) || 0;
      origLeft = Number.isFinite(rect.left) ? rect.left : 8;
      origTop = Number.isFinite(rect.top) ? rect.top : 8;
      lastPos = null;
    }

    function onPointerMove(ev) {
      if (!pending && !dragging) return;
      if (isContextDead()) {
        teardown();
        return;
      }
      if (activePointerId != null && ev.pointerId != null && ev.pointerId !== activePointerId) return;
      const dx = (Number(ev.clientX) || 0) - startX;
      const dy = (Number(ev.clientY) || 0) - startY;
      if (!dragging) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        dragging = true;
        handle.classList.add("is-dragging");
        try {
          if (activePointerId != null && typeof handle.setPointerCapture === "function") {
            handle.setPointerCapture(activePointerId);
          }
        } catch (_) {}
      }
      const clamped = clampRescuePosition(host, origLeft + dx, origTop + dy);
      lastPos = clamped;
      host.style.left = `${clamped.left}px`;
      host.style.top = `${clamped.top}px`;
      host.style.right = "auto";
      host.style.bottom = "auto";
      syncRescueAlignment();
    }

    function finishDrag(ev) {
      if (!pending && !dragging) return;
      if (activePointerId != null && ev && ev.pointerId != null && ev.pointerId !== activePointerId) return;
      const wasDragging = dragging;
      const capturedId = activePointerId;
      pending = false;
      dragging = false;
      activePointerId = null;
      handle.classList.remove("is-dragging");
      try {
        if (capturedId != null && typeof handle.releasePointerCapture === "function") {
          handle.releasePointerCapture(capturedId);
        }
      } catch (_) {}
      if (wasDragging) {
        suppressClickUntil = Date.now() + 250;
        const pos = lastPos || clampRescuePosition(host, parseFloat(host.style.left) || origLeft, parseFloat(host.style.top) || origTop);
        try {
          root.localStorage?.setItem(RESCUE_POS_STORAGE_KEY, JSON.stringify(pos));
        } catch (_) {}
      }
      lastPos = null;
    }

    handle.addEventListener("pointerdown", onPointerDown);
    handle.addEventListener("pointermove", onPointerMove);
    handle.addEventListener("pointerup", finishDrag);
    handle.addEventListener("pointercancel", finishDrag);
    root.addEventListener?.("pointermove", onPointerMove);
    root.addEventListener?.("pointerup", finishDrag);
    root.addEventListener?.("pointercancel", finishDrag);

    const cleanup = () => {
      try {
        handle.removeEventListener("pointerdown", onPointerDown);
        handle.removeEventListener("pointermove", onPointerMove);
        handle.removeEventListener("pointerup", finishDrag);
        handle.removeEventListener("pointercancel", finishDrag);
        root.removeEventListener?.("pointermove", onPointerMove);
        root.removeEventListener?.("pointerup", finishDrag);
        root.removeEventListener?.("pointercancel", finishDrag);
      } catch (_) {}
    };
    rescueDragCleanups.push(cleanup);
    return {
      isClickSuppressed: () => Date.now() < suppressClickUntil,
      cleanup
    };
  }

  function isOnLoginOrTitleScreen() {
    const doc = root.document;
    if (!doc || !doc.body) return false;
    if (doc.body.classList.contains("titled")) return true;
    if (doc.querySelector(".ti-go, .title-fx, .auth-modal, #auth-screen, .login-screen")) return true;
    return false;
  }

  function isSaveAbnormal(inputs, backupsMap) {
    if (!inputs) return false;
    const guard = isAccountWipedOrBanned(inputs.cloudUserRaw, inputs.cloudWipedRaw, inputs.banRaw, Date.now());
    if (guard.blocked) return true;
    const hasBackups = backupsMap && Object.keys(backupsMap).length > 0;
    if (!hasBackups) return false;
    if (!inputs.rawJson.trim() || !inputs.saveState || !inputs.saveState.trainer) {
      return true;
    }
    const metrics = extractProgressMetrics(inputs.saveState);
    if (metrics.dexCount <= 0) return true;
    const identity = extractAccountIdentity(inputs.saveState, inputs.cloudUserRaw);
    const prev = findPreviousEntry(backupsMap, identity, inputs.saveState);
    const prevMetrics = extractEntryMetrics(prev);
    if (prev && prevMetrics) {
      for (const [field] of MONOTONIC_METRIC_CHECKS) {
        const prevVal = Number.isFinite(+prevMetrics[field]) ? +prevMetrics[field] : 0;
        if (metrics[field] < prevVal) return true;
      }
    }
    return false;
  }

  function syncMenuOpenUi(orb, menu) {
    if (menu) menu.hidden = !menuOpen;
    if (orb) {
      orb.classList.toggle("is-expanded", menuOpen);
      const toggleBtn = orb.querySelector('[data-act="toggle"]');
      if (toggleBtn) {
        toggleBtn.textContent = menuOpen ? "收起" : "展开";
        toggleBtn.title = menuOpen ? "收起存档急救列表" : "展开存档急救列表";
        toggleBtn.setAttribute("aria-expanded", menuOpen ? "true" : "false");
      }
    }
    clampRescueHostIntoViewport(false);
  }

  function closeRescueOrb() {
    userDismissed = true;
    writeSessionDismissed(true);
    menuOpen = false;
    writeSavedRescueCollapsed(true);
    removeRescueHost();
  }

  function resetRescueDismissed() {
    userDismissed = false;
    writeSessionDismissed(false);
  }

  async function setRescueMenuOpen(nextOpen, orb, menu, persist) {
    if (isContextDead()) {
      teardown();
      return;
    }
    menuOpen = Boolean(nextOpen);
    if (persist !== false) {
      writeSavedRescueCollapsed(!menuOpen);
    }
    if (menuOpen && menu) {
      await renderRescueMenu(menu, orb);
      if (isContextDead() || userDismissed || !menuOpen) return;
    }
    syncMenuOpenUi(orb, menu);
  }

  function ensureRescueHost() {
    if (isContextDead()) {
      teardown();
      return null;
    }
    if (userDismissed) return null;
    const doc = root.document;
    if (!doc || (!doc.body && !doc.documentElement)) return null;
    if (rescueHost && rescueHost.isConnected && rescueShadow) {
      doc.querySelectorAll(`#${RESCUE_HOST_ID}`).forEach((el) => {
        if (el !== rescueHost) el.remove();
      });
      syncRescueTheme();
      return rescueShadow;
    }
    doc.querySelectorAll(`#${RESCUE_HOST_ID}`).forEach((el) => el.remove());

    const host = doc.createElement("div");
    host.id = RESCUE_HOST_ID;
    host.setAttribute("data-pcg-own", "1");
    host.setAttribute("data-pcg-gen", MY_GEN);
    const shadow = host.attachShadow({ mode: "open" });

    const style = doc.createElement("style");
    const fontStack =
      QOL.UI_FONT_FAMILY ||
      '"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';
    style.textContent = [
      `:host{all:initial;position:fixed;top:12px;right:12px;z-index:2147483641;font-family:${fontStack};color-scheme:dark;` +
        "--sb-bg:rgba(17,24,39,0.96);--sb-bg-hover:#1e293b;--sb-item-bg:#162033;--sb-item-hover:rgba(96,165,250,0.16);--sb-item-hover-bd:#60a5fa;" +
        "--sb-border:#2d3b52;--sb-text:#e2e8f0;--sb-title:#f1f5f9;--sb-muted:#94a3b8;" +
        "--sb-btn-bg:#1e293b;--sb-btn-bd:#334155;--sb-btn-text:#e2e8f0;--sb-btn-hover:#273549;--sb-btn-hover-bd:#475569;" +
        "--sb-close-hover-bg:rgba(248,113,113,0.18);--sb-close-hover-bd:rgba(248,113,113,0.55);--sb-close-hover-fg:#fca5a5;" +
        "--sb-shadow:0 12px 28px rgba(2,6,23,0.52),0 2px 8px rgba(2,6,23,0.32);" +
        "--sb-orb-bd:rgba(248,113,113,0.55);--sb-red:#f87171;--sb-red-solid:#dc2626;--sb-red-solid-hover:#b91c1c;" +
        "--sb-red-bg:rgba(248,113,113,0.14);--sb-red-bd:rgba(248,113,113,0.42);" +
        "--sb-ok:#34d399;--sb-ok-bg:rgba(52,211,153,0.15);--sb-ok-bd:rgba(52,211,153,0.38);" +
        "--sb-live:#60a5fa;--sb-live-bg:rgba(96,165,250,0.15);--sb-live-bd:rgba(96,165,250,0.38);" +
        "--sb-cur:#fbbf24;--sb-cur-bg:rgba(251,191,36,0.15);--sb-cur-bd:rgba(251,191,36,0.40);}",
      ':host([data-theme="light"]),:host([data-light]),:host-context(:root[data-theme="light"]){color-scheme:light;' +
        "--sb-bg:rgba(255,255,255,0.97);--sb-bg-hover:#ffffff;--sb-item-bg:#f8fafc;--sb-item-hover:rgba(37,99,235,0.08);--sb-item-hover-bd:#2563eb;" +
        "--sb-border:#d8e0ec;--sb-text:#161e2e;--sb-title:#0f172a;--sb-muted:#475569;" +
        "--sb-btn-bg:#f1f5f9;--sb-btn-bd:#cbd5e1;--sb-btn-text:#1e293b;--sb-btn-hover:#e2e8f0;--sb-btn-hover-bd:#94a3b8;" +
        "--sb-close-hover-bg:rgba(220,38,38,0.12);--sb-close-hover-bd:rgba(220,38,38,0.45);--sb-close-hover-fg:#b91c1c;" +
        "--sb-shadow:0 10px 26px rgba(15,23,42,0.10),0 2px 6px rgba(15,23,42,0.05);" +
        "--sb-orb-bd:rgba(217,72,52,0.52);--sb-red:#d94834;--sb-red-solid:#d94834;--sb-red-solid-hover:#b93624;" +
        "--sb-red-bg:rgba(217,72,52,0.10);--sb-red-bd:rgba(217,72,52,0.36);" +
        "--sb-ok:#15803d;--sb-ok-bg:rgba(21,128,61,0.11);--sb-ok-bd:rgba(21,128,61,0.28);" +
        "--sb-live:#1d4ed8;--sb-live-bg:rgba(37,99,235,0.11);--sb-live-bd:rgba(37,99,235,0.28);" +
        "--sb-cur:#b45309;--sb-cur-bg:rgba(180,83,9,0.12);--sb-cur-bd:rgba(180,83,9,0.30);}",
      ":host-context(html.sleeping){display:none !important;}",
      "*,*::before,*::after{box-sizing:border-box;}",
      ".wrap{position:relative;display:inline-flex;flex-direction:column;align-items:flex-end;user-select:none;}",
      ".wrap.align-left{align-items:flex-start;}",
      ".orb{display:inline-flex;align-items:center;gap:8px;padding:6px 8px 6px 12px;border-radius:999px;border:1.5px solid var(--sb-orb-bd);background:var(--sb-bg);color:var(--sb-title);font-family:inherit;font-size:14px;font-weight:700;line-height:1.35;cursor:grab;touch-action:none;box-shadow:var(--sb-shadow);backdrop-filter:blur(10px);transition:border-color .15s,background .15s,box-shadow .15s,color .15s;}",
      ".orb:hover{border-color:var(--sb-red);background:var(--sb-bg-hover);}",
      ".orb.is-dragging{cursor:grabbing;opacity:0.94;}",
      ".orb.is-alert{border-color:var(--sb-red-solid);background:var(--sb-red-solid);color:#ffffff;}",
      ".orb.is-alert:hover{border-color:var(--sb-red-solid-hover);background:var(--sb-red-solid-hover);color:#ffffff;}",
      ".orb.is-ok{border-color:var(--sb-ok);background:var(--sb-bg);color:var(--sb-ok);}",
      ".orb-drag{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;}",
      ".grip{opacity:0.65;font-size:13px;line-height:1;}",
      ".dot{width:9px;height:9px;border-radius:50%;background:var(--sb-red);flex:none;}",
      ".orb.is-alert .dot{background:#ffffff;}",
      ".orb.is-ok .dot{background:var(--sb-ok);}",
      ".orb-btns{display:inline-flex;align-items:center;gap:4px;flex:none;}",
      ".orb-btn{appearance:none;border:1px solid var(--sb-btn-bd);background:var(--sb-btn-bg);color:var(--sb-btn-text);border-radius:999px;padding:2px 10px;font-family:inherit;font-size:13.5px;font-weight:700;line-height:1.35;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s,color .15s;}",
      ".orb-btn:hover{background:var(--sb-btn-hover);border-color:var(--sb-btn-hover-bd);color:var(--sb-title);}",
      ".orb-btn.orb-close{padding:2px 8px;font-size:14px;}",
      ".orb-btn.orb-close:hover{background:var(--sb-close-hover-bg);border-color:var(--sb-close-hover-bd);color:var(--sb-close-hover-fg);}",
      ".orb.is-alert .orb-btn{background:rgba(255,255,255,0.18);border-color:rgba(255,255,255,0.42);color:#ffffff;}",
      ".orb.is-alert .orb-btn:hover{background:rgba(255,255,255,0.30);border-color:rgba(255,255,255,0.72);color:#ffffff;}",
      ".menu{margin-top:8px;width:min(392px,calc(100vw - 24px));max-height:min(380px,calc(100dvh - 80px));overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:11px;border-radius:15px;border:1px solid var(--sb-border);background:var(--sb-bg);backdrop-filter:blur(10px);box-shadow:var(--sb-shadow);color:var(--sb-text);font-size:13.5px;line-height:1.4;}",
      ".menu[hidden]{display:none !important;}",
      ".menu-hd{font-size:14.5px;font-weight:800;color:var(--sb-title);padding:2px 4px 8px;border-bottom:1px solid var(--sb-border);display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:grab;touch-action:none;}",
      ".menu-hd.is-dragging{cursor:grabbing;}",
      ".menu-title{display:inline-flex;align-items:center;gap:6px;min-width:0;}",
      ".hd-btns{display:inline-flex;align-items:center;gap:5px;flex:none;}",
      ".hd-btn{appearance:none;border:1px solid var(--sb-btn-bd);background:var(--sb-btn-bg);color:var(--sb-btn-text);border-radius:8px;padding:2px 9px;font-family:inherit;font-size:13.5px;font-weight:700;line-height:1.35;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s,color .15s;}",
      ".hd-btn:hover{background:var(--sb-btn-hover);border-color:var(--sb-btn-hover-bd);color:var(--sb-title);}",
      ".hd-btn.hd-close{padding:2px 8px;font-size:14px;}",
      ".hd-btn.hd-close:hover{background:var(--sb-close-hover-bg);border-color:var(--sb-close-hover-bd);color:var(--sb-close-hover-fg);}",
      ".item{appearance:none;width:100%;text-align:left;display:flex;flex-direction:column;gap:4px;padding:9px 11px;border-radius:10px;border:1px solid var(--sb-border);background:var(--sb-item-bg);color:var(--sb-text);font-family:inherit;font-size:13.5px;line-height:1.4;cursor:pointer;transition:background .15s,border-color .15s;}",
      ".item:hover{background:var(--sb-item-hover);border-color:var(--sb-item-hover-bd);}",
      ".item.is-warn{border-color:var(--sb-red-bd);background:var(--sb-red-bg);}",
      ".top{display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:14px;font-weight:700;color:var(--sb-title);}",
      ".sub{font-size:12.5px;line-height:1.4;color:var(--sb-muted);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;}",
      ".badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:12.5px;font-weight:700;line-height:1.35;}",
      ".badge.bak{background:var(--sb-ok-bg);color:var(--sb-ok);border:1px solid var(--sb-ok-bd);}",
      ".badge.live{background:var(--sb-live-bg);color:var(--sb-live);border:1px solid var(--sb-live-bd);}",
      ".badge.cur{background:var(--sb-cur-bg);color:var(--sb-cur);border:1px solid var(--sb-cur-bd);}",
      ".badge.bad{background:var(--sb-red-bg);color:var(--sb-red);border:1px solid var(--sb-red-bd);}",
      ".empty{padding:14px 8px;text-align:center;color:var(--sb-muted);font-size:13.5px;}"
    ].join("");

    const wrap = doc.createElement("div");
    wrap.className = "wrap";

    const orb = doc.createElement("div");
    orb.className = "orb";
    orb.setAttribute("role", "region");
    orb.setAttribute("aria-label", "存档急救");
    orb.innerHTML =
      '<span class="orb-drag" title="拖动调整位置"><span class="grip">⠿</span><span class="dot"></span><span class="lbl">存档急救</span></span>' +
      '<span class="orb-btns">' +
      '<button type="button" class="orb-btn" data-act="toggle" title="展开存档急救列表" aria-expanded="false">展开</button>' +
      '<button type="button" class="orb-btn orb-close" data-act="close" title="关闭存档急救浮窗" aria-label="关闭">×</button>' +
      "</span>";

    const menu = doc.createElement("div");
    menu.className = "menu";
    menu.hidden = true;

    wrap.appendChild(orb);
    wrap.appendChild(menu);
    shadow.appendChild(style);
    shadow.appendChild(wrap);
    (doc.body || doc.documentElement).appendChild(host);

    rescueHost = host;
    rescueShadow = shadow;
    applySavedRescuePosition(host);
    const orbDrag = attachRescueDraggable(host, orb);

    const toggleBtn = orb.querySelector('[data-act="toggle"]');
    const closeBtn = orb.querySelector('[data-act="close"]');
    const dragLabel = orb.querySelector(".orb-drag");

    if (toggleBtn) {
      toggleBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (isContextDead()) {
          teardown();
          return;
        }
        setRescueMenuOpen(!menuOpen, orb, menu, true);
      });
    }
    if (dragLabel) {
      dragLabel.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (orbDrag.isClickSuppressed()) return;
        if (isContextDead()) {
          teardown();
          return;
        }
        setRescueMenuOpen(!menuOpen, orb, menu, true);
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (isContextDead()) {
          teardown();
          return;
        }
        closeRescueOrb();
      });
    }

    menuOpen = !readSavedRescueCollapsed();
    syncRescueTheme();
    ensureRescueThemeObs();
    if (menuOpen) {
      setRescueMenuOpen(true, orb, menu, false);
    } else {
      syncMenuOpenUi(orb, menu);
    }
    return shadow;
  }

  function flashOrbLabel(orb, text, ok) {
    const lbl = orb.querySelector(".lbl");
    if (!lbl) return;
    if (feedbackTimer) root.clearTimeout(feedbackTimer);
    lbl.textContent = text;
    orb.classList.toggle("is-ok", Boolean(ok));
    feedbackTimer = root.setTimeout(() => {
      feedbackTimer = 0;
      lbl.textContent = orb.classList.contains("is-alert") ? "存档急救！" : "存档急救";
      orb.classList.remove("is-ok");
    }, 2600);
  }

  async function renderRescueMenu(menu, orb) {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (typeof menuHeaderDragCleanup === "function") {
      try {
        menuHeaderDragCleanup();
      } catch (_) {}
      menuHeaderDragCleanup = null;
    }
    menu.textContent = "";
    const hd = root.document.createElement("div");
    hd.className = "menu-hd";
    const titleSpan = root.document.createElement("span");
    titleSpan.className = "menu-title";
    titleSpan.textContent = "选择存档（点击复制 JSON）";
    const hdBtns = root.document.createElement("span");
    hdBtns.className = "hd-btns";
    const collapseBtn = root.document.createElement("button");
    collapseBtn.type = "button";
    collapseBtn.className = "hd-btn";
    collapseBtn.setAttribute("data-act", "collapse");
    collapseBtn.title = "收起存档急救列表";
    collapseBtn.textContent = "收起";
    const hdCloseBtn = root.document.createElement("button");
    hdCloseBtn.type = "button";
    hdCloseBtn.className = "hd-btn hd-close";
    hdCloseBtn.setAttribute("data-act", "close");
    hdCloseBtn.title = "关闭存档急救浮窗";
    hdCloseBtn.setAttribute("aria-label", "关闭");
    hdCloseBtn.textContent = "×";
    hdBtns.appendChild(collapseBtn);
    hdBtns.appendChild(hdCloseBtn);
    hd.appendChild(titleSpan);
    hd.appendChild(hdBtns);
    menu.appendChild(hd);

    if (rescueHost) {
      const hdDrag = attachRescueDraggable(rescueHost, hd);
      menuHeaderDragCleanup = hdDrag.cleanup;
      // Avoid duplicate entry in rescueDragCleanups since menuHeaderDragCleanup manages its lifecycle
      const idx = rescueDragCleanups.indexOf(hdDrag.cleanup);
      if (idx >= 0) rescueDragCleanups.splice(idx, 1);
    }
    collapseBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (isContextDead()) {
        teardown();
        return;
      }
      setRescueMenuOpen(false, orb, menu, true);
    });
    hdCloseBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (isContextDead()) {
        teardown();
        return;
      }
      closeRescueOrb();
    });

    const candidates = await listCopyCandidates();
    if (isContextDead() || !menu.isConnected || !menuOpen) return;
    if (!candidates.length) {
      const empty = root.document.createElement("div");
      empty.className = "empty";
      empty.textContent = "暂无可复制的实时或备份存档";
      menu.appendChild(empty);
      return;
    }

    for (const c of candidates) {
      const btn = root.document.createElement("button");
      btn.type = "button";
      btn.className = "item" + (c.warning ? " is-warn" : "");

      const top = root.document.createElement("div");
      top.className = "top";
      const srcBadge = root.document.createElement("span");
      srcBadge.className = "badge " + (c.source === "backup" ? "bak" : "live");
      srcBadge.textContent = c.source === "backup" ? "扩展备份" : "实时存档";
      top.appendChild(srcBadge);

      const nameSpan = root.document.createElement("span");
      nameSpan.textContent = c.trainerName || "未知训练家";
      top.appendChild(nameSpan);

      if (c.isCurrentAccount && c.source === "backup") {
        const cur = root.document.createElement("span");
        cur.className = "badge cur";
        cur.textContent = "当前账号";
        top.appendChild(cur);
      }
      if (c.warning) {
        const warn = root.document.createElement("span");
        warn.className = "badge bad";
        warn.textContent = c.warning;
        top.appendChild(warn);
      }
      btn.appendChild(top);

      const sub = root.document.createElement("div");
      sub.className = "sub";
      const parts = [];
      if (c.shortId) parts.push(c.shortId);
      parts.push(c.isCloud ? "云端" : "离线");
      if (c.metrics) {
        parts.push("图鉴 " + c.metrics.dexCount);
        if (c.metrics.shinyDexCount > 0) parts.push("异色 " + c.metrics.shinyDexCount);
        parts.push("徽章 " + c.metrics.badges);
        if (c.metrics.megaCount > 0) parts.push("超级石 " + c.metrics.megaCount);
      }
      parts.push((c.byteSize / 1024).toFixed(1) + " KB");
      const ts = formatBackupTime(c.lastBackupAt);
      if (ts) parts.push("备份于 " + ts);
      sub.textContent = parts.join(" · ");
      btn.appendChild(sub);

      btn.addEventListener("click", async () => {
        if (isContextDead()) {
          teardown();
          return;
        }
        const copied = await QOL.copyText(c.rawJson);
        menuOpen = false;
        writeSavedRescueCollapsed(true);
        syncMenuOpenUi(orb, menu);
        const sizeKb = (c.byteSize / 1024).toFixed(1);
        flashOrbLabel(
          orb,
          copied ? `已复制 ${c.trainerName} (${sizeKb}KB)` : "复制失败",
          copied
        );
      });
      menu.appendChild(btn);
    }
    clampRescueHostIntoViewport(false);
  }

  function clearRescueDragCleanups() {
    if (typeof menuHeaderDragCleanup === "function") {
      try {
        menuHeaderDragCleanup();
      } catch (_) {}
      menuHeaderDragCleanup = null;
    }
    while (rescueDragCleanups.length > 0) {
      const fn = rescueDragCleanups.pop();
      try {
        if (typeof fn === "function") fn();
      } catch (_) {}
    }
  }

  function removeRescueHost() {
    menuOpen = false;
    if (feedbackTimer) {
      root.clearTimeout(feedbackTimer);
      feedbackTimer = 0;
    }
    clearRescueDragCleanups();
    disconnectRescueThemeObs();
    const superseded = isSuperseded();
    const doc = root.document;
    if (superseded) {
      if (rescueHost && rescueHost.getAttribute?.("data-pcg-gen") === MY_GEN) {
        rescueHost.remove();
      }
      doc?.querySelectorAll?.(`#${RESCUE_HOST_ID}[data-pcg-gen="${MY_GEN}"]`)?.forEach((el) => el.remove());
    } else {
      doc?.querySelectorAll?.(`#${RESCUE_HOST_ID}`)?.forEach((el) => el.remove());
    }
    rescueHost = null;
    rescueShadow = null;
  }

  function syncRescueOrbVisibility(inputs, backupsMap) {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (userDismissed || QOL.getPref("backupEnabled") === false) {
      removeRescueHost();
      return;
    }
    const abnormal = isSaveAbnormal(inputs, backupsMap);
    const onLogin = isOnLoginOrTitleScreen();
    const shouldShow = abnormal || (onLogin && (lastBackupCount > 0 || (backupsMap && Object.keys(backupsMap).length > 0)));
    if (!shouldShow) {
      removeRescueHost();
      return;
    }
    const shadow = ensureRescueHost();
    if (!shadow) return;
    const orb = shadow.querySelector(".orb");
    if (orb) {
      orb.classList.toggle("is-alert", abnormal);
      if (!feedbackTimer) {
        const lbl = orb.querySelector(".lbl");
        if (lbl) lbl.textContent = abnormal ? "存档急救！" : "存档急救";
      }
    }
  }

  // Close menu when clicking outside
  function onDocPointerDown(ev) {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (!menuOpen || !rescueHost) return;
    const path = typeof ev.composedPath === "function" ? ev.composedPath() : null;
    const inside = path
      ? path.includes(rescueHost)
      : Boolean(
          ev.target &&
            (ev.target === rescueHost ||
              (typeof rescueHost.contains === "function" && rescueHost.contains(ev.target)) ||
              (rescueShadow && typeof rescueShadow.contains === "function" && rescueShadow.contains(ev.target)))
        );
    if (!inside) {
      const orb = rescueShadow?.querySelector?.(".orb");
      const menu = rescueShadow?.querySelector?.(".menu");
      menuOpen = false;
      writeSavedRescueCollapsed(true);
      syncMenuOpenUi(orb, menu);
    }
  }
  root.document?.addEventListener?.("pointerdown", onDocPointerDown);

  function onWindowResize() {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (rescueHost && rescueHost.isConnected) {
      clampRescueHostIntoViewport(false);
    }
  }
  root.addEventListener?.("resize", onWindowResize);

  // Observe cross-reload generation takeover on documentElement
  (function initGenObserver() {
    const docEl = root.document && root.document.documentElement;
    if (!docEl || typeof MutationObserver !== "function") return;
    try {
      rescueGenObs = new MutationObserver(() => {
        if (isContextDead()) teardown();
      });
      rescueGenObs.observe(docEl, { attributes: true, attributeFilter: [GEN_ATTR_NAME] });
    } catch (_) {}
  })();

  // ---------------------------------------------------------------------------
  // 5. Lifecycle, Actions & Subscriptions
  // ---------------------------------------------------------------------------
  let initTimer = 0;
  let pollTimer = 0;
  let screenTimer = 0;
  let prevBackupEnabled = QOL.getPref("backupEnabled") !== false;

  async function refreshOrbOnly() {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (userDismissed || QOL.getPref("backupEnabled") === false) {
      removeRescueHost();
      return;
    }
    const inputs = readLocalInputs();
    const backupsMap = normalizeBackupsMap(await readBackupsFromStorage());
    if (isContextDead()) {
      teardown();
      return;
    }
    lastBackupCount = Object.keys(backupsMap).length;
    syncRescueOrbVisibility(inputs, backupsMap);
  }

  const unsubPrefs = QOL.onPrefsChange((prefs, changedKeys) => {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (!changedKeys || changedKeys.includes("backupEnabled")) {
      const nextEnabled = Boolean(prefs && prefs.backupEnabled);
      if (nextEnabled) {
        if (!prevBackupEnabled) {
          resetRescueDismissed();
        }
        prevBackupEnabled = true;
        runOnce(false);
      } else {
        prevBackupEnabled = false;
        removeRescueHost();
      }
    }
  });

  const unsubBackupNow = QOL.onAction("backupNow", () => {
    if (isContextDead()) {
      teardown();
      return { triggered: false, reason: "disposed" };
    }
    return runOnce(true);
  });

  function onStorageEvent(ev) {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (ev && (ev.key === CLOUD_USER_KEY || ev.key === CLOUD_WIPED_KEY || ev.key === BAN_KEY)) {
      runOnce(false);
    }
  }
  root.addEventListener("storage", onStorageEvent);

  function teardown() {
    if (disposed) return;
    disposed = true;
    if (initTimer) root.clearTimeout(initTimer);
    if (pollTimer) root.clearInterval(pollTimer);
    if (screenTimer) screenTimer();
    initTimer = 0;
    pollTimer = 0;
    screenTimer = 0;
    if (rescueGenObs) {
      try {
        rescueGenObs.disconnect();
      } catch (_) {}
      rescueGenObs = null;
    }
    try {
      if (typeof unsubPrefs === "function") unsubPrefs();
    } catch (_) {}
    try {
      if (typeof unsubBackupNow === "function") unsubBackupNow();
    } catch (_) {}
    try {
      root.document?.removeEventListener?.("pointerdown", onDocPointerDown);
    } catch (_) {}
    try {
      root.removeEventListener?.("resize", onWindowResize);
    } catch (_) {}
    try {
      root.removeEventListener?.("storage", onStorageEvent);
    } catch (_) {}
    removeRescueHost();
  }

  root.__PCG_SAVE_BACKUP_TEARDOWN__ = teardown;

  QOL.ready().then(() => {
    if (isContextDead()) {
      teardown();
      return;
    }
    prevBackupEnabled = QOL.getPref("backupEnabled") !== false;
    refreshOrbOnly();
    initTimer = root.setTimeout(() => {
      if (isContextDead()) {
        teardown();
        return;
      }
      runOnce(false);
    }, INITIAL_DELAY_MS);
    pollTimer = root.setInterval(() => {
      if (isContextDead()) {
        teardown();
        return;
      }
      runOnce(false);
    }, POLL_INTERVAL_MS);
    screenTimer = root.PCG_QOL.pollUI(() => {
      if (isContextDead()) {
        teardown();
        return;
      }
      if (!userDismissed && QOL.getPref("backupEnabled") !== false) {
        const inputs = readLocalInputs();
        syncRescueOrbVisibility(inputs, lastBackupCount > 0 ? { _cached: true } : {});
      }
    }, 5000);
  });

  QOL.saveBackup = {
    __initialized: true,
    runOnce,
    listCopyCandidates,
    extractProgressMetrics,
    findPreviousEntry,
    isAccountWipedOrBanned,
    evaluateBackupDecision,
    syncRescueOrbVisibility,
    closeRescueOrb,
    resetRescueDismissed,
    isRescueMenuOpen: () => menuOpen,
    isRescueDismissed: () => userDismissed,
    getGen: () => MY_GEN,
    destroy: teardown
  };
})(typeof window !== "undefined" ? window : globalThis);
