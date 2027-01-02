/* Poke'Catch Unified MV3 — QoL Core, Unified Preferences, Action Bus & Shared Mutex
 * Owns:
 *  - window.__PCC_MUTEX__ (cross-module automation lock with TTL)
 *  - window.PCG_QOL (prefs synced via chrome.storage.local['pcgComp.qolPrefs'] + onChanged,
 *    isPilotBusy(), readSave()/readRawSave(), sendMessage(), copyText(), onAction() bridge)
 * Strictly read-only on game localStorage keys.
 */
/* global chrome */

(function (root) {
  "use strict";

  if (root.PCG_QOL && root.PCG_QOL.__initialized) {
    return;
  }

  const SAVE_KEY = "gachamon-save-v1";
  const PREFS_STORAGE_KEY = "pcgComp.qolPrefs";
  const ORDER_PREFS_PREFIX = "pcgComp.prefs.";
  const BACKUPS_STORAGE_KEY = "pcgComp.backups";
  const UI_FONT_FAMILY =
    "'Plus Jakarta Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";

  const DEFAULT_PREFS = Object.freeze({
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

  // ---------------------------------------------------------------------------
  // 1. Shared Automation Mutex (window.__PCC_MUTEX__) & Underground Priority
  // ---------------------------------------------------------------------------
  const UNDERGROUND_MUTEX_OWNERS = Object.freeze(new Set(["ug-dispatch", "stagePlan", "ug-embed-stage", "pilot-ug"]));

  function isUndergroundOwner(ownerName) {
    return UNDERGROUND_MUTEX_OWNERS.has(typeof ownerName === "string" ? ownerName.trim() : "");
  }

  function isUndergroundPriorityActive() {
    try {
      if (root.PCC && root.PCC.underPlan && root.PCC.underPlan.staging) return true;
      if (root.PCG_EMBED_UG_STAGING) return true;
      if (root.PCG_UG_DISPATCH && typeof root.PCG_UG_DISPATCH.isDispatching === "function" && root.PCG_UG_DISPATCH.isDispatching()) {
        return true;
      }
      if (mutex && typeof mutex.owner === "function" && isUndergroundOwner(mutex.owner())) {
        return true;
      }
      if (root.PCC && root.PCC.pilot && typeof root.PCC.pilot.isUndergroundUrgent === "function" && root.PCC.pilot.isUndergroundUrgent()) {
        return true;
      }
    } catch (err) {
      // Ignore inspection errors
    }
    return false;
  }

  function createMutex() {
    let currentOwner = null;
    let expiresAt = 0;

    function pruneIfExpired(nowMs) {
      const now = nowMs == null ? Date.now() : nowMs;
      if (currentOwner && expiresAt > 0 && now >= expiresAt) {
        currentOwner = null;
        expiresAt = 0;
      }
    }

    function acquire(ownerName, ttlMs) {
      const name = typeof ownerName === "string" ? ownerName.trim() : "";
      if (!name || currentPrefs.globalPause) return false;
      const isUg = isUndergroundOwner(name);
      if (!isUg && isUndergroundPriorityActive()) return false;
      if (!isUg && !["shiny-steer", "hunt-queue"].includes(name) && root.PCC?.fusion?.blocked?.()) return false;
      const now = Date.now();
      pruneIfExpired(now);
      if (currentOwner && currentOwner !== name) {
        return false;
      }
      const ttl = Number.isFinite(Number(ttlMs)) && Number(ttlMs) > 0 ? Math.floor(Number(ttlMs)) : 30000;
      currentOwner = name;
      expiresAt = now + ttl;
      return true;
    }

    function release(ownerName) {
      const name = typeof ownerName === "string" ? ownerName.trim() : "";
      if (!name) return false;
      pruneIfExpired();
      if (currentOwner === name) {
        currentOwner = null;
        expiresAt = 0;
        return true;
      }
      return false;
    }

    function touch(ownerName, ttlMs) {
      const name = typeof ownerName === "string" ? ownerName.trim() : "";
      if (!name) return false;
      const now = Date.now();
      pruneIfExpired(now);
      if (currentOwner !== name) return false;
      const ttl = Number.isFinite(Number(ttlMs)) && Number(ttlMs) > 0 ? Math.floor(Number(ttlMs)) : 30000;
      expiresAt = now + ttl;
      return true;
    }

    function owner() {
      pruneIfExpired();
      return currentOwner;
    }

    function isHeldByOther(ownerName) {
      if (currentPrefs.globalPause) return true;
      pruneIfExpired();
      const name = typeof ownerName === "string" ? ownerName.trim() : "";
      if (name === "pilot" && currentOwner === "pilot") return false;
      const isUg = isUndergroundOwner(name);
      if (!isUg && isUndergroundPriorityActive()) return true;
      if (!isUg && !["shiny-steer", "hunt-queue"].includes(name) && root.PCC?.fusion?.blocked?.()) return true;
      if (!currentOwner) return false;
      return currentOwner !== name;
    }

    function getState() {
      const now = Date.now();
      pruneIfExpired(now);
      return {
        owner: currentOwner,
        expiresAt,
        remainingMs: currentOwner ? Math.max(0, expiresAt - now) : 0
      };
    }

    return Object.freeze({
      acquire,
      release,
      touch,
      owner,
      isHeldByOther,
      getState
    });
  }

  const mutex = root.__PCC_MUTEX__ && typeof root.__PCC_MUTEX__.acquire === "function"
    ? root.__PCC_MUTEX__
    : createMutex();
  root.__PCC_MUTEX__ = mutex;

  // ---------------------------------------------------------------------------
  // 2. Pilot / Automation Busy Guard
  // ---------------------------------------------------------------------------
  function isPilotBusy() {
    if (currentPrefs.globalPause) return true;
    try {
      if (root.PCG_UG_DISPATCH && typeof root.PCG_UG_DISPATCH.isDispatching === "function" && root.PCG_UG_DISPATCH.isDispatching()) {
        return true;
      }
      const P = root.PCC;
      if (!P) return false;
      if (P.pilot && P.pilot.state && (P.pilot.state.busy || P.pilot.state.task)) {
        return true;
      }
      if (P.underPlan && P.underPlan.staging) {
        return true;
      }
      if (
        P.mdAddon &&
        P.mdAddon.exec &&
        typeof P.mdAddon.exec.isStandaloneBusy === "function" &&
        P.mdAddon.exec.isStandaloneBusy()
      ) {
        return true;
      }
    } catch (err) {
      // Ignore inspection errors
    }
    return false;
  }

  function canAutomate(ownerName) {
    if (currentPrefs.globalPause) return false;
    const isUg = isUndergroundOwner(ownerName);
    if (isUg) {
      if (ownerName && mutex.isHeldByOther(ownerName)) return false;
      return true;
    }
    if (isUndergroundPriorityActive()) return false;
    if (isPilotBusy()) return false;
    if (ownerName && mutex.isHeldByOther(ownerName)) return false;
    return true;
  }

  // ---------------------------------------------------------------------------
  // 3. Unified Preferences (chrome.storage.local['pcgComp.qolPrefs'])
  // ---------------------------------------------------------------------------
  let currentPrefs = Object.assign({}, DEFAULT_PREFS);
  let prefsLoaded = false;
  const prefListeners = new Set();

  function normalizePrefs(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const out = Object.assign({}, DEFAULT_PREFS);
    for (const key of Object.keys(DEFAULT_PREFS)) {
      if (!Object.prototype.hasOwnProperty.call(src, key)) continue;
      if (key === "autoPruneShiny") {
        out[key] = src[key] !== false;
      } else if (typeof DEFAULT_PREFS[key] === "boolean") {
        out[key] = DEFAULT_PREFS[key] ? Boolean(src[key]) : src[key] === true || src[key] === 1;
      } else if (typeof DEFAULT_PREFS[key] === "number") {
        const n = Number(src[key]);
        out[key] = Number.isFinite(n) && n >= 0 ? Math.floor(n) : DEFAULT_PREFS[key];
      } else {
        out[key] = src[key];
      }
    }
    out.huntIds = Array.isArray(out.huntIds)
      ? [...new Set(out.huntIds.filter(id => Number.isSafeInteger(id) && id > 0))].slice(0, 100) : [];
    if (!["pilot", "queue", "elite", "chapter", "items", "steps"].includes(out.huntMode)) out.huntMode = "pilot";
    // Enforce experimental sub-flag coupling when master switch is off
    if (!out.expAnimSpeed) {
      out.expAnimSkipCutscene = false;
      out.expAnimAutoSlotStop = false;
      out.expAnimAutoConfirm = false;
    }
    return out;
  }

  function notifyPrefListeners(changedKeys) {
    const snapshot = Object.assign({}, currentPrefs);
    for (const fn of prefListeners) {
      try {
        fn(snapshot, changedKeys || null);
      } catch (err) {
        // Isolate subscriber errors
      }
    }
  }

  function diffPrefKeys(prevObj, nextObj) {
    const changed = [];
    for (const key of Object.keys(DEFAULT_PREFS)) {
      if (key === "huntIds" && prevObj.huntIds.length === nextObj.huntIds.length &&
          prevObj.huntIds.every((id, i) => id === nextObj.huntIds[i])) continue;
      if (prevObj[key] !== nextObj[key]) changed.push(key);
    }
    return changed;
  }

  function loadPrefsFromStorage() {
    if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local) {
      prefsLoaded = true;
      return Promise.resolve(Object.assign({}, currentPrefs));
    }
    return new Promise((resolve) => {
      try {
        const initial = currentPrefs;
        chrome.storage.local.get([PREFS_STORAGE_KEY], (items) => {
          if (chrome.runtime?.lastError || currentPrefs !== initial) {
            prefsLoaded = true;
            resolve(Object.assign({}, currentPrefs));
            return;
          }
          const prev = currentPrefs;
          currentPrefs = normalizePrefs(items && items[PREFS_STORAGE_KEY]);
          prefsLoaded = true;
          const changed = diffPrefKeys(prev, currentPrefs);
          if (changed.length > 0) {
            notifyPrefListeners(changed);
          }
          resolve(Object.assign({}, currentPrefs));
        });
      } catch (err) {
        prefsLoaded = true;
        resolve(Object.assign({}, currentPrefs));
      }
    });
  }

  function getPrefs() {
    return Object.assign({}, currentPrefs);
  }

  function getPref(key) {
    return Object.prototype.hasOwnProperty.call(currentPrefs, key)
      ? currentPrefs[key]
      : DEFAULT_PREFS[key];
  }

  function setPrefs(patch) {
    if (!prefsLoaded) return readyPromise.then(() => setPrefs(patch));
    if (!patch || typeof patch !== "object") {
      return Promise.resolve(getPrefs());
    }
    const prev = currentPrefs;
    const next = normalizePrefs(Object.assign({}, currentPrefs, patch));
    currentPrefs = next;
    const changed = diffPrefKeys(prev, next);
    if (changed.length > 0) {
      notifyPrefListeners(changed);
    }
    if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local) {
      return Promise.resolve(getPrefs());
    }
    return new Promise((resolve) => {
      try {
        chrome.storage.local.set({ [PREFS_STORAGE_KEY]: next }, () => {
          resolve(getPrefs());
        });
      } catch (err) {
        resolve(getPrefs());
      }
    });
  }

  function onPrefsChange(fn) {
    if (typeof fn !== "function") return () => {};
    prefListeners.add(fn);
    return () => {
      prefListeners.delete(fn);
    };
  }

  const orderDisabledCache = new Map();
  const orderPendingLoads = new Set();

  function whoOfSave(s) {
    return s && s.trainer && s.trainer.id != null && s.trainer.since != null
      ? String(s.trainer.since) + "-" + String(s.trainer.id)
      : "default";
  }

  function ensureOrderDisabledLoaded(w) {
    if (orderDisabledCache.has(w) || orderPendingLoads.has(w)) return;
    if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local || typeof chrome.storage.local.get !== "function") {
      return;
    }
    const key = ORDER_PREFS_PREFIX + w;
    orderPendingLoads.add(w);
    try {
      chrome.storage.local.get([key], (res) => {
        orderPendingLoads.delete(w);
        if (chrome.runtime && chrome.runtime.lastError) return;
        if (orderDisabledCache.has(w)) return;
        const arr = res && res[key] && res[key].disabledActions;
        orderDisabledCache.set(w, new Set(Array.isArray(arr) ? arr : []));
      });
    } catch (err) {
      orderPendingLoads.delete(w);
    }
  }

  function isActionDisabledByOrder(catKey, save) {
    const key = String(catKey || "").trim();
    if (!key) return false;
    const s = save || readSave();
    const w = whoOfSave(s);
    ensureOrderDisabledLoaded(w);
    if (orderDisabledCache.has(w)) {
      return orderDisabledCache.get(w).has(key);
    }
    try {
      const fallback = root.PCC && root.PCC.mdAddon && root.PCC.mdAddon.state &&
        typeof root.PCC.mdAddon.state.getCfg === "function"
        ? root.PCC.mdAddon.state.getCfg(s)?.disabledActions
        : null;
      if (Array.isArray(fallback)) {
        return fallback.includes(key);
      }
    } catch (err) {
      // Ignore fallback errors
    }
    return false;
  }

  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
    try {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== "local" || !changes) return;
        for (const key of Object.keys(changes)) {
          if (key.startsWith(ORDER_PREFS_PREFIX)) {
            const w = key.slice(ORDER_PREFS_PREFIX.length);
            const chg = changes[key];
            const arr = chg && chg.newValue && Array.isArray(chg.newValue.disabledActions)
              ? chg.newValue.disabledActions
              : [];
            orderDisabledCache.set(w, new Set(arr));
          }
        }
        if (!changes[PREFS_STORAGE_KEY]) return;
        const prev = currentPrefs;
        currentPrefs = normalizePrefs(changes[PREFS_STORAGE_KEY].newValue);
        prefsLoaded = true;
        const changed = diffPrefKeys(prev, currentPrefs);
        if (changed.length > 0) {
          notifyPrefListeners(changed);
        }
      });
    } catch (err) {
      // Ignore listener registration errors
    }
  }

  const readyPromise = loadPrefsFromStorage();

  // ---------------------------------------------------------------------------
  // 4. Read-Only Save Helpers (handles fmt 2 wire format)
  // ---------------------------------------------------------------------------
  function isPlainObject(v) {
    return Boolean(v && typeof v === "object" && !Array.isArray(v));
  }

  function unpackMon(v, regs, wheres) {
    if (!Array.isArray(v)) return v;
    const m = { shiny: false };
    if (v[0] != null) m.uid = v[0];
    if (v[1] != null) m.id = v[1];
    if (v[2] != null) m.level = v[2];
    if (v[3] != null) m.xp = v[3];
    if (v[4] != null) m.reg = regs[v[4]];
    if (v[5] != null) m.where = wheres[v[5]];
    if (typeof v[6] === "number" && Number.isSafeInteger(v[6]) && typeof v[0] === "string" && /^[0-9a-z]{8}/.test(v[0])) {
      const base = parseInt(v[0].slice(0, 8), 36);
      if (Number.isSafeInteger(base)) m.caughtAt = base + v[6];
    }
    if (isPlainObject(v[7])) Object.assign(m, v[7]);
    return m;
  }

  function unpackDex(v, regs) {
    if (!Array.isArray(v)) return v;
    const o = {};
    if (Number.isSafeInteger(v[2]) && v[2] >= 0) {
      o.regs = {};
      for (let i = 0; i < regs.length; i++) {
        if (v[2] & (1 << i)) o.regs[regs[i]] = 1;
      }
    }
    if (v[0] != null) o.caught = v[0];
    if (v[1] != null) o.firstAt = v[1];
    if (v.length > 3 && v[3] !== null) o.shiny = v[3];
    if (v.length > 4 && v[4] !== null) o.n = v[4];
    return o;
  }

  function unpackSaveWireV2(v) {
    if (!isPlainObject(v) || v.fmt !== 2 || !isPlainObject(v.mz)) return v;
    const z = v.mz;
    const out = Object.assign({}, v);
    const regs = Array.isArray(z.r) ? z.r : [];
    const wheres = Array.isArray(z.w) ? z.w : [];
    delete out.mz;
    delete out.fmt;
    out.mons = Array.isArray(z.m) ? z.m.map((m) => unpackMon(m, regs, wheres)) : [];
    if (z.dx === 1 && isPlainObject(v.dex)) {
      out.dex = {};
      for (const k of Object.keys(v.dex)) out.dex[k] = unpackDex(v.dex[k], regs);
    }
    if (Array.isArray(z.s)) {
      out.seen = {};
      for (const k of Object.keys(isPlainObject(out.dex) ? out.dex : {}).concat(z.s)) {
        out.seen[k] = true;
      }
    }
    if (Array.isArray(z.o)) {
      out.pcOrder = z.o.map((x) => (Number.isSafeInteger(x) ? (out.mons[x] || {}).uid : x));
    }
    return out;
  }

  function parseSaveJson(rawText) {
    if (typeof rawText !== "string" || !rawText.trim()) return null;
    try {
      if (root.PCC && root.PCC.save && typeof root.PCC.save.parse === "function") {
        return root.PCC.save.parse(rawText);
      }
    } catch (err) {
      // Fallback below
    }
    try {
      let parsed = JSON.parse(rawText);
      if (typeof parsed === "string") parsed = JSON.parse(parsed);
      if (!isPlainObject(parsed)) return null;
      parsed = unpackSaveWireV2(parsed);
      if (!Array.isArray(parsed.mons)) parsed.mons = [];
      return parsed;
    } catch (err) {
      return null;
    }
  }

  let cachedRaw = null;
  let cachedSave = null;

  function readRawSave() {
    try {
      return root.localStorage ? root.localStorage.getItem(SAVE_KEY) || "" : "";
    } catch (err) {
      return "";
    }
  }

  function readSave() {
    const raw = readRawSave();
    if (!raw) {
      cachedRaw = "";
      cachedSave = null;
      return null;
    }
    if (raw === cachedRaw && cachedSave) {
      return cachedSave;
    }
    cachedRaw = raw;
    cachedSave = parseSaveJson(raw);
    return cachedSave;
  }

  // ---------------------------------------------------------------------------
  // 5. Messaging, Clipboard & Utilities
  // ---------------------------------------------------------------------------
  let extensionAlive = true;

  function sendMessage(message) {
    if (!extensionAlive) return Promise.resolve({ ok: false, error: "context_invalidated" });
    if (typeof chrome === "undefined" || !chrome.runtime || typeof chrome.runtime.sendMessage !== "function") {
      return Promise.resolve({ ok: false, error: "runtime_unavailable" });
    }
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (res) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            const msg = String(chrome.runtime.lastError.message || "");
            if (msg.includes("Extension context invalidated")) {
              extensionAlive = false;
            }
            resolve({ ok: false, error: msg });
            return;
          }
          resolve(res || { ok: true });
        });
      } catch (err) {
        const msg = String((err && err.message) || err);
        if (msg.includes("Extension context invalidated")) {
          extensionAlive = false;
        }
        resolve({ ok: false, error: msg });
      }
    });
  }

  async function copyText(text) {
    const str = String(text == null ? "" : text);
    if (!str) return false;
    try {
      if (root.navigator && root.navigator.clipboard && typeof root.navigator.clipboard.writeText === "function") {
        await root.navigator.clipboard.writeText(str);
        return true;
      }
    } catch (err) {
      // Fallback to execCommand
    }
    try {
      const doc = root.document;
      if (!doc || !doc.body) return false;
      const ta = doc.createElement("textarea");
      ta.value = str;
      ta.setAttribute("readonly", "readonly");
      ta.style.cssText = "position:fixed;left:-9999px;top:-9999px;opacity:0;";
      doc.body.appendChild(ta);
      ta.select();
      const ok = doc.execCommand("copy");
      ta.remove();
      return Boolean(ok);
    } catch (err) {
      return false;
    }
  }

  function escHtml(raw) {
    return String(raw == null ? "" : raw)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ---------------------------------------------------------------------------
  // 6. PCG_QOL_ACTION Event Bus (bridges content-sync CustomEvent + runtime)
  // ---------------------------------------------------------------------------
  const actionHandlers = new Map();

  function onAction(actionName, handler) {
    if (typeof actionName !== "string" || !actionName || typeof handler !== "function") {
      return () => {};
    }
    let set = actionHandlers.get(actionName);
    if (!set) {
      set = new Set();
      actionHandlers.set(actionName, set);
    }
    set.add(handler);
    return () => {
      set.delete(handler);
    };
  }

  async function dispatchAction(detail) {
    if (!detail || typeof detail !== "object") return { ok: false, error: "empty_action" };
    const payload = detail.payload && typeof detail.payload === "object" ? detail.payload : detail;
    const actionName = String(detail.action || payload.action || "").trim();
    if (!actionName) return { ok: false, error: "missing_action" };
    const set = actionHandlers.get(actionName);
    if (!set || set.size === 0) {
      return { ok: false, error: "unhandled_action:" + actionName };
    }
    let lastResult = { ok: true };
    for (const handler of set) {
      try {
        const res = await handler(payload, detail);
        if (res !== undefined) lastResult = res;
      } catch (err) {
        lastResult = { ok: false, error: String((err && err.message) || err) };
      }
    }
    return lastResult;
  }

  root.addEventListener("pcg-qol-action", (ev) => {
    const detail = ev && ev.detail ? ev.detail : null;
    if (!detail) return;
    dispatchAction(detail).then((res) => {
      if (detail && typeof detail.__respond === "function") {
        try {
          detail.__respond(res);
        } catch (err) {
          // Ignore callback error
        }
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 7. Export window.PCG_QOL
  // ---------------------------------------------------------------------------
  // All foreground jobs (including fusion) share the nearest deadline. Keep the
  // nominal phase so batching never accumulates drift or replays missed ticks.
  const visibleJobs = new Set();
  const delay = ms => root.__PCC_PERF__?.scaleDelay(ms) ?? ms;
  const mobile = root.__PCC_PERF__?.isMobile ?? !!(root.matchMedia?.('(pointer: coarse)')?.matches ||
    (root.navigator?.maxTouchPoints > 0 && root.innerWidth <= 820) ||
    /Android|Mobile|iPhone|iPad|iPod/i.test(root.navigator?.userAgent));
  let timer = null, deadline = Infinity, paused = !!root.document.hidden;
  function advanceJob(job, now) {
    let ms = job.ms;
    if (mobile && job.mobileDelay) {
      try { ms = job.mobileDelay() || ms; }
      catch (e) { console.error('[PCC] pollUI delay', e); }
    }
    job.due += ms;
    if (job.due <= now) job.due = now + ms;
    job.at = mobile && !job.critical ? Math.ceil(job.due / 250) * 250 : job.due;
  }
  function scheduleUI() {
    let next = Infinity;
    if (!paused) for (const job of visibleJobs) next = Math.min(next, job.at);
    if (deadline === next) return;
    root.clearTimeout(timer);
    deadline = next;
    timer = next === Infinity ? null : root.setTimeout(tickUI, Math.max(0, next - Date.now()));
  }
  function tickUI(resume = false) {
    deadline = Infinity;
    timer = null;
    const now = Date.now();
    for (const job of [...visibleJobs]) {
      if (paused || !visibleJobs.has(job) || (!resume && job.at > now)) continue;
      if (resume) job.due = now;
      advanceJob(job, now);
      try { job.fn(); } catch (e) { console.error('[PCC] pollUI', e); }
    }
    scheduleUI();
  }
  function pollUI(fn, ms, critical = false, mobileDelay) {
    const job = {fn, ms:critical ? ms : delay(ms), critical, mobileDelay, due:Date.now()};
    advanceJob(job, job.due);
    visibleJobs.add(job);
    scheduleUI();
    return () => {
      visibleJobs.delete(job);
      scheduleUI();
    };
  }
  root.document?.addEventListener?.('visibilitychange', () => {
    if (paused === !!root.document.hidden) return;
    paused = !!root.document.hidden;
    if (paused) scheduleUI();
    else tickUI(true);
  });
  // Recovery and active automation retain their original timing, including in the background.
  function pollCore(fn, ms, active, mobileIdleMs) {
    const schedule = () => root.setTimeout(() => {
      try { fn(); } finally { schedule(); }
    }, active() ? ms : (mobile && mobileIdleMs) || delay(ms));
    schedule();
  }
  const PCG_QOL = {
    pollUI, pollCore, delay, isMobile:mobile,
    __initialized: true,
    VERSION: "1.0.0",
    SAVE_KEY,
    PREFS_STORAGE_KEY,
    BACKUPS_STORAGE_KEY,
    UI_FONT_FAMILY,
    DEFAULT_PREFS,
    mutex,
    isUndergroundOwner,
    isUndergroundPriorityActive,
    isActionDisabledByOrder,
    isPilotBusy,
    canAutomate,
    ready: () => readyPromise,
    isPrefsLoaded: () => prefsLoaded,
    normalizePrefs,
    getPrefs,
    getPref,
    setPrefs,
    onPrefsChange,
    readRawSave,
    readSave,
    parseSaveJson,
    unpackSaveWireV2,
    sendMessage,
    copyText,
    escHtml,
    onAction,
    dispatchAction
  };

  root.PCG_QOL = PCG_QOL;
})(typeof window !== "undefined" ? window : globalThis);
