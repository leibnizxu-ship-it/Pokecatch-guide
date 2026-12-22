// ==UserScript==
// @name         Poke'Catch 攻略百科自动同步存档
// @namespace    https://github.com/leibnizxu-ship-it/Pokecatch-guide
// @version      1.3.0
// @description  支持在攻略站顶栏一键点击「读取存档」实时拉取 pokecatch-online.app 最新存档（仅 gachamon-save-v1，不含登录凭证），并每 5 秒后台自动同步
// @match        https://pokecatch-online.app/*
// @match        https://www.pokecatch-online.app/*
// @match        https://*.pokecatch-online.pages.dev/*
// @match        https://leibnizxu-ship-it.github.io/Pokecatch-guide/*
// @match        https://leibnizxu-ship-it.github.io/Pokecatch-guide
// @match        http://localhost:*/*
// @match        http://127.0.0.1:*/*
// @match        http://localhost/*
// @match        http://127.0.0.1/*
// @match        http://[::1]:*/*
// @match        file:///*
// @updateURL    https://leibnizxu-ship-it.github.io/Pokecatch-guide/pokecatch-guide-sync.user.js
// @downloadURL  https://leibnizxu-ship-it.github.io/Pokecatch-guide/pokecatch-guide-sync.user.js
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM.getValue
// @grant        GM.setValue
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";

  const VERSION = "1.3.0";
  const STORAGE_KEY = "pokecatch_guide_synced_save_v1";
  const TIME_KEY = "pokecatch_guide_synced_at_v1";
  const PULL_REQ_KEY = "pokecatch_guide_pull_req_v1";
  const PULL_ACK_KEY = "pokecatch_guide_pull_ack_v1";
  const GUIDE_URL_KEY = "pokecatch_guide_last_url_v1";
  const DEFAULT_GUIDE_URL = "https://leibnizxu-ship-it.github.io/Pokecatch-guide/";
  const PULL_TIMEOUT_MS = 2500;
  const host = String(location.hostname || "").toLowerCase();

  async function gmGet(key, fallback) {
    try {
      if (typeof GM !== "undefined" && GM && typeof GM.getValue === "function") {
        const val = await GM.getValue(key, fallback);
        return val === undefined ? fallback : val;
      }
    } catch (err) {
      console.warn("[Pokecatch-guide sync] GM.getValue failed:", key, err);
    }
    try {
      if (typeof GM_getValue === "function") {
        const val = GM_getValue(key, fallback);
        return val === undefined ? fallback : val;
      }
    } catch (err) {
      console.warn("[Pokecatch-guide sync] GM_getValue failed:", key, err);
    }
    return fallback;
  }

  async function gmSet(key, value) {
    if (typeof GM !== "undefined" && GM && typeof GM.setValue === "function") {
      await GM.setValue(key, value);
      return;
    }
    if (typeof GM_setValue === "function") {
      GM_setValue(key, value);
      return;
    }
    throw new Error("油猴存储 API（GM.setValue / GM_setValue）不可用");
  }

  function gmSetSyncBestEffort(key, value) {
    try {
      if (typeof GM_setValue === "function") {
        GM_setValue(key, value);
        return;
      }
      if (typeof GM !== "undefined" && GM && typeof GM.setValue === "function") {
        Promise.resolve(GM.setValue(key, value)).catch(() => {});
      }
    } catch (_) {}
  }

  const isGameHost =
    host === "pokecatch-online.app" ||
    host === "www.pokecatch-online.app" ||
    host.endsWith(".pokecatch-online.pages.dev");

  if (isGameHost) {
    let lastRaw = "";
    let lastHandledReqId = "";
    let rememberedGuideUrl = DEFAULT_GUIDE_URL;
    let syncChain = Promise.resolve();

    function refreshRememberedGuideUrl() {
      gmGet(GUIDE_URL_KEY, "").then((remembered) => {
        if (typeof remembered === "string" && /^https?:\/\//i.test(remembered)) {
          rememberedGuideUrl = remembered;
        }
      });
    }

    async function doSyncFromGame(force, reqId) {
      try {
        const raw = localStorage.getItem("gachamon-save-v1");
        if (!raw) {
          if (reqId) await gmSet(PULL_ACK_KEY, `${reqId}:empty`);
          return false;
        }
        const nowIso = new Date().toISOString();
        if (force || raw !== lastRaw) {
          // Await storage commits before updating lastRaw or sending ACK to prevent MV3 cross-tab races
          await gmSet(TIME_KEY, nowIso);
          await gmSet(STORAGE_KEY, raw);
          lastRaw = raw;
        }
        if (reqId) {
          await gmSet(PULL_ACK_KEY, `${reqId}:ok:${nowIso}`);
        }
        return true;
      } catch (err) {
        console.warn("[Pokecatch-guide sync] 游戏侧读取或写入存档失败:", err);
        if (reqId) {
          const msg = String((err && err.message) || err || "写入油猴存储失败").slice(0, 120);
          try {
            await gmSet(PULL_ACK_KEY, `${reqId}:err:${msg}`);
          } catch (_) {}
        }
        return false;
      }
    }

    function syncFromGame(force, reqId) {
      syncChain = syncChain.then(() => doSyncFromGame(force, reqId), () => doSyncFromGame(force, reqId));
      return syncChain;
    }

    function syncBeforeUnload() {
      try {
        const raw = localStorage.getItem("gachamon-save-v1");
        if (!raw || raw === lastRaw) return;
        const nowIso = new Date().toISOString();
        gmSetSyncBestEffort(TIME_KEY, nowIso);
        gmSetSyncBestEffort(STORAGE_KEY, raw);
        lastRaw = raw;
      } catch (_) {}
    }

    function handlePullRequest(reqVal) {
      const id = typeof reqVal === "string" ? reqVal.trim() : String(reqVal || "").trim();
      if (!id || id === lastHandledReqId) return;
      lastHandledReqId = id;
      syncFromGame(true, id);
    }

    refreshRememberedGuideUrl();
    // Ignore stale pull requests written before this game tab opened
    gmGet(PULL_REQ_KEY, "").then((existingReq) => {
      if (existingReq && !lastHandledReqId) lastHandledReqId = String(existingReq);
    });

    syncFromGame(false);
    setInterval(() => {
      syncFromGame(false);
      refreshRememberedGuideUrl();
      // Fallback polling for script managers without reliable GM_addValueChangeListener
      gmGet(PULL_REQ_KEY, "").then((reqVal) => {
        if (reqVal) handlePullRequest(reqVal);
      });
    }, 5000);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") syncFromGame(true);
      else syncFromGame(false);
    });
    window.addEventListener("pagehide", syncBeforeUnload);
    window.addEventListener("beforeunload", syncBeforeUnload);

    // Listen for instant on-demand pull requests triggered from the guide page
    if (typeof GM_addValueChangeListener === "function") {
      GM_addValueChangeListener(PULL_REQ_KEY, (_name, _oldVal, newVal) => {
        if (newVal) handlePullRequest(newVal);
      });
      GM_addValueChangeListener(GUIDE_URL_KEY, (_name, _oldVal, newVal) => {
        if (typeof newVal === "string" && /^https?:\/\//i.test(newVal)) {
          rememberedGuideUrl = newVal;
        }
      });
    } else {
      // Faster fallback polling when GM_addValueChangeListener is unavailable
      setInterval(() => {
        gmGet(PULL_REQ_KEY, "").then((reqVal) => {
          if (reqVal) handlePullRequest(reqVal);
        });
      }, 1000);
    }

    // Discreet floating button to jump to the active guide instance (remembers local dev server or fork)
    function mountJumpButton() {
      if (!document.body || document.getElementById("pcg-sync-jump-btn")) return;
      const btn = document.createElement("button");
      btn.id = "pcg-sync-jump-btn";
      btn.type = "button";
      btn.textContent = "📊 同步到攻略页";
      Object.assign(btn.style, {
        position: "fixed",
        right: "14px",
        bottom: "14px",
        zIndex: "99999",
        padding: "7px 12px",
        borderRadius: "999px",
        border: "1px solid rgba(255,255,255,0.28)",
        background: "#18202c",
        color: "#ffffff",
        fontSize: "12px",
        fontWeight: "600",
        cursor: "pointer",
        boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
        opacity: "0.86"
      });
      btn.addEventListener("mouseenter", () => (btn.style.opacity = "1"));
      btn.addEventListener("mouseleave", () => (btn.style.opacity = "0.86"));
      btn.addEventListener("click", () => {
        syncFromGame(true);
        // Open synchronously inside click gesture to avoid browser popup blockers
        window.open(rememberedGuideUrl || DEFAULT_GUIDE_URL, "pokecatch_guide");
      });
      document.body.appendChild(btn);
    }

    if (document.body) mountJumpButton();
    else document.addEventListener("DOMContentLoaded", mountJumpButton, { once: true });
  } else {
    // Only activate on actual PokéCatch Guide / Viewer pages when running on localhost/file
    const isMainGuide = Boolean(document.getElementById("header-refresh-save-btn"));
    const isStandaloneViewer = Boolean(document.body && document.body.dataset && document.body.dataset.page);
    if (!isMainGuide && !isStandaloneViewer && !/pokecatch/i.test(document.title + " " + location.pathname)) {
      return;
    }

    try {
      if (document.documentElement) {
        document.documentElement.dataset.pokecatchUserscript = VERSION;
      }
    } catch (_) {}

    if (isMainGuide && /^https?:\/\//i.test(location.href)) {
      gmSet(GUIDE_URL_KEY, location.href.split("#")[0]).catch(() => {});
    }

    const targetOrigin = location.origin && location.origin !== "null" ? location.origin : "*";
    let pendingReqId = "";
    let pendingTimer = null;
    let sawEmptyAck = false;
    let sawErrAck = "";
    let latestSaveFromListener = "";
    let latestTimeFromListener = "";

    function isSamePageOrigin(origin) {
      if (location.origin === "null") {
        return origin === "null" || origin === "";
      }
      return origin === location.origin;
    }

    function announceReady() {
      window.postMessage({ type: "pokecatch-userscript-ready", version: VERSION }, targetOrigin);
    }

    async function pushToGuide(opts) {
      let saveJson = (opts && typeof opts.saveJson === "string" && opts.saveJson) || "";
      if (!saveJson) {
        saveJson = (await gmGet(STORAGE_KEY, "")) || latestSaveFromListener || "";
      }
      if (!saveJson && opts && opts.retryOnEmpty) {
        await new Promise((r) => setTimeout(r, 150));
        saveJson = (await gmGet(STORAGE_KEY, "")) || latestSaveFromListener || "";
      }
      if (!saveJson) {
        if (opts && opts.reqId) {
          window.postMessage({ type: "pokecatch-sync-empty", reqId: opts.reqId }, targetOrigin);
        }
        return false;
      }
      if (isStandaloneViewer) {
        try {
          localStorage.setItem("pokecatch_guide_cached_save_v1", saveJson);
        } catch (_) {}
      }
      const syncedAt =
        (opts && typeof opts.syncedAt === "string" && opts.syncedAt) ||
        (await gmGet(TIME_KEY, "")) ||
        latestTimeFromListener ||
        "";
      window.postMessage(
        {
          type: "pokecatch-save-sync",
          saveJson,
          raw: saveJson,
          syncedAt,
          source: "userscript",
          force: Boolean(opts && opts.force),
          live: Boolean(opts && opts.live),
          reqId: (opts && opts.reqId) || ""
        },
        targetOrigin
      );
      return true;
    }

    async function finishPending(live, isEmpty, extra) {
      if (!pendingReqId) return;
      const reqId = pendingReqId;
      pendingReqId = "";
      sawEmptyAck = false;
      sawErrAck = "";
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      if (extra && extra.err) {
        window.postMessage({ type: "pokecatch-sync-error", reqId, message: extra.err }, targetOrigin);
        return;
      }
      if (isEmpty) {
        const cached = (await gmGet(STORAGE_KEY, "")) || latestSaveFromListener || "";
        if (!cached) {
          window.postMessage({ type: "pokecatch-sync-empty", reqId }, targetOrigin);
          return;
        }
        await pushToGuide({ force: true, live, reqId, saveJson: cached });
        return;
      }
      await pushToGuide({
        force: true,
        live,
        reqId,
        saveJson: extra && extra.saveJson,
        syncedAt: extra && extra.syncedAt,
        retryOnEmpty: Boolean(live)
      });
    }

    window.addEventListener("message", (e) => {
      // Note: in Tampermonkey sandbox, e.source is unsafeWindow while `window` is the sandbox proxy,
      // so comparing `e.source !== window` rejects page messages; verify same-origin instead.
      if (!isSamePageOrigin(e.origin) || !e.data || typeof e.data !== "object") return;
      if (e.data.type === "pokecatch-userscript-ping") {
        announceReady();
        return;
      }
      if (e.data.type === "pokecatch-request-sync") {
        const reqId = String(e.data.reqId || Date.now());
        pendingReqId = reqId;
        sawEmptyAck = false;
        sawErrAck = "";
        if (pendingTimer) clearTimeout(pendingTimer);
        // Wait up to 2500ms for MV3 service worker wake-up + background game tab response; then fall back to cached save
        pendingTimer = setTimeout(() => {
          finishPending(false, sawEmptyAck, sawErrAck ? { err: sawErrAck } : undefined);
        }, PULL_TIMEOUT_MS);
        gmSet(PULL_REQ_KEY, reqId).catch((err) => {
          console.warn("[Pokecatch-guide sync] 发送拉取请求失败:", err);
          finishPending(false, false, { err: String((err && err.message) || err || "发送同步请求失败") });
        });
      }
    });

    if (typeof GM_addValueChangeListener === "function") {
      GM_addValueChangeListener(TIME_KEY, (_name, _oldVal, newVal) => {
        if (typeof newVal === "string" && newVal) latestTimeFromListener = newVal;
      });
      GM_addValueChangeListener(PULL_ACK_KEY, (_name, _oldVal, newVal) => {
        if (!pendingReqId || typeof newVal !== "string" || !newVal.startsWith(pendingReqId + ":")) return;
        const okPrefix = pendingReqId + ":ok";
        const errPrefix = pendingReqId + ":err:";
        if (newVal.startsWith(okPrefix)) {
          const syncedAt = newVal.startsWith(okPrefix + ":") ? newVal.slice(okPrefix.length + 1) : "";
          finishPending(true, false, { syncedAt });
        } else if (newVal.startsWith(errPrefix)) {
          sawErrAck = newVal.slice(errPrefix.length);
          finishPending(true, false, { err: sawErrAck });
        } else if (newVal.endsWith(":empty")) {
          // Do not abort early in case another open game tab has a valid save or GM cache is populated
          sawEmptyAck = true;
        }
      });
      GM_addValueChangeListener(STORAGE_KEY, (_name, _oldVal, newVal) => {
        const freshSave = typeof newVal === "string" ? newVal : "";
        if (freshSave) latestSaveFromListener = freshSave;
        if (pendingReqId) finishPending(true, false, { saveJson: freshSave });
        else pushToGuide({ force: false, live: true, saveJson: freshSave });
      });
    }

    announceReady();
    setTimeout(() => {
      announceReady();
      pushToGuide({ force: false, live: false });
    }, 250);
    window.addEventListener("focus", () => pushToGuide({ force: false, live: false }));
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") pushToGuide({ force: false, live: false });
    });
  }
})();
