// ==UserScript==
// @name         Poke'Catch 攻略百科自动同步存档
// @namespace    https://github.com/leibnizxu-ship-it/Pokecatch-guide
// @version      1.3.0
// @description  支持在攻略站顶栏一键点击「读取存档」实时拉取 pokecatch-online.app 最新存档（仅 gachamon-save-v1，不含登录凭证），并每 5 秒后台自动同步
// @match        https://pokecatch-online.app/*
// @match        https://www.pokecatch-online.app/*
// @match        https://*.pokecatch-online.app/*
// @match        https://pokecatch-online.pages.dev/*
// @match        https://*.pokecatch-online.pages.dev/*
// @match        https://pokecatch-online.netlify.app/*
// @match        https://*.pokecatch-online.netlify.app/*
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

  const isGameHost = location.protocol === "https:" &&
    /^(?:[a-z0-9-]+\.)*pokecatch-online\.(?:app|netlify\.app|pages\.dev)$/.test(host);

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
          await gmSet(STORAGE_KEY, raw);
          await gmSet(TIME_KEY, nowIso);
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
        // pagehide can be followed by a BFCache restore. Keep failed writes eligible for retry.
        if (typeof GM_setValue !== "function") {
          syncFromGame(false);
          return;
        }
        GM_setValue(STORAGE_KEY, raw);
        GM_setValue(TIME_KEY, new Date().toISOString());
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
    const isStandaloneViewer = /^(?:home|wild|eggs|slots|trades|taste|offline)$/.test(document.body?.dataset?.page) &&
      Boolean(document.getElementById("importBtn")) && /pokecatch/i.test(document.title);
    if (!isMainGuide && !isStandaloneViewer) return;

    try {
      if (document.documentElement) {
        document.documentElement.dataset.pokecatchUserscript = VERSION;
      }
    } catch (_) {}

    if (isMainGuide && /^https?:\/\//i.test(location.href)) {
      gmSet(GUIDE_URL_KEY, location.href.split("#")[0]).catch(() => {});
    }

    const targetOrigin = location.origin && location.origin !== "null" ? location.origin : "*";
    let pending = null;
    let pushSequence = 0;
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

    async function pushToGuide(opts = {}) {
      const request = opts.request || null;
      if (request !== pending) return false;
      const sequence = ++pushSequence;
      let saveJson = (typeof opts.saveJson === "string" && opts.saveJson) || "";
      if (!saveJson) {
        saveJson = (await gmGet(STORAGE_KEY, "")) || latestSaveFromListener || "";
      }
      if (!saveJson && opts.retryOnEmpty) {
        await new Promise((r) => setTimeout(r, 150));
        saveJson = (await gmGet(STORAGE_KEY, "")) || latestSaveFromListener || "";
      }
      if (sequence !== pushSequence) return false;
      if (!saveJson) {
        if (request) {
          window.postMessage({ type: "pokecatch-sync-empty", reqId: request.id }, targetOrigin);
        }
        return false;
      }
      const syncedAt =
        (typeof opts.syncedAt === "string" && opts.syncedAt) ||
        (await gmGet(TIME_KEY, "")) ||
        latestTimeFromListener ||
        "";
      if (sequence !== pushSequence) return false;
      if (isStandaloneViewer) {
        try {
          localStorage.setItem("pokecatch_guide_cached_save_v1", saveJson);
        } catch (_) {}
      }
      window.postMessage(
        {
          type: "pokecatch-save-sync",
          saveJson,
          raw: saveJson,
          syncedAt,
          source: "userscript",
          force: Boolean(opts.force),
          live: Boolean(opts.live),
          reqId: request ? request.id : ""
        },
        targetOrigin
      );
      return true;
    }

    async function finishPending(request, live, syncedAt, err) {
      if (request !== pending || request.done) return;
      request.done = true;
      clearTimeout(request.timer);
      try {
        if (err) {
          window.postMessage({ type: "pokecatch-sync-error", reqId: request.id, message: err }, targetOrigin);
        } else {
          await pushToGuide({ request, force: true, live, syncedAt, retryOnEmpty: live });
        }
      } finally {
        if (pending === request) pending = null;
      }
    }

    function handleAck(value) {
      if (!pending || typeof value !== "string" || !value.startsWith(pending.id + ":")) return;
      const status = value.slice(pending.id.length + 1);
      if (status === "ok" || status.startsWith("ok:")) finishPending(pending, true, status.slice(3));
      else if (status.startsWith("err:")) finishPending(pending, true, "", status.slice(4));
      // An empty tab may respond first. Let other tabs reply before falling back to the cache.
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
        if (pending) clearTimeout(pending.timer);
        ++pushSequence;
        const request = pending = { id: String(e.data.reqId || Date.now()) };
        // Wait up to 2500ms for MV3 service worker wake-up + background game tab response; then fall back to cached save
        request.timer = setTimeout(async () => {
          const ack = await gmGet(PULL_ACK_KEY, "");
          if (pending !== request) return;
          handleAck(ack);
          finishPending(request, false);
        }, PULL_TIMEOUT_MS);
        gmSet(PULL_REQ_KEY, request.id).catch((err) => {
          console.warn("[Pokecatch-guide sync] 发送拉取请求失败:", err);
          finishPending(request, false, "", String((err && err.message) || err || "发送同步请求失败"));
        });
      }
    });

    if (typeof GM_addValueChangeListener === "function") {
      GM_addValueChangeListener(TIME_KEY, (_name, _oldVal, newVal) => {
        if (typeof newVal === "string" && newVal) latestTimeFromListener = newVal;
      });
      GM_addValueChangeListener(PULL_ACK_KEY, (_name, _oldVal, newVal) => handleAck(newVal));
      GM_addValueChangeListener(STORAGE_KEY, (_name, _oldVal, newVal) => {
        const freshSave = typeof newVal === "string" ? newVal : "";
        latestSaveFromListener = freshSave;
        // A background write has no request ID. Only a matching ACK can complete a live pull.
        if (freshSave && !pending) pushToGuide({ force: false, live: true, saveJson: freshSave, syncedAt: new Date().toISOString() });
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
