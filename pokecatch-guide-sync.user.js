// ==UserScript==
// @name         Poke'Catch 攻略百科自动同步存档
// @namespace    https://github.com/leibnizxu-ship-it/Pokecatch-guide
// @version      1.2.0
// @description  支持在攻略站顶栏一键点击「读取存档」实时拉取 pokecatch-online.app 最新存档（仅 gachamon-save-v1，不含登录凭证），并每 5 秒后台自动同步
// @match        https://pokecatch-online.app/*
// @match        https://leibnizxu-ship-it.github.io/Pokecatch-guide/*
// @match        http://localhost:*/*
// @match        http://127.0.0.1:*/*
// @match        http://localhost/*
// @match        http://127.0.0.1/*
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";

  const VERSION = "1.2.0";
  const STORAGE_KEY = "pokecatch_guide_synced_save_v1";
  const TIME_KEY = "pokecatch_guide_synced_at_v1";
  const PULL_REQ_KEY = "pokecatch_guide_pull_req_v1";
  const PULL_ACK_KEY = "pokecatch_guide_pull_ack_v1";
  const GUIDE_URL_KEY = "pokecatch_guide_last_url_v1";
  const DEFAULT_GUIDE_URL = "https://leibnizxu-ship-it.github.io/Pokecatch-guide/";
  const host = location.hostname;

  if (host === "pokecatch-online.app") {
    let lastRaw = "";

    function syncFromGame(force, reqId) {
      try {
        const raw = localStorage.getItem("gachamon-save-v1");
        if (!raw) {
          if (reqId) GM_setValue(PULL_ACK_KEY, `${reqId}:empty`);
          return;
        }
        const nowIso = new Date().toISOString();
        if (force || raw !== lastRaw) {
          lastRaw = raw;
          // Write TIME_KEY before STORAGE_KEY so cross-tab STORAGE_KEY listeners read fresh syncedAt
          GM_setValue(TIME_KEY, nowIso);
          GM_setValue(STORAGE_KEY, raw);
        }
        if (reqId) GM_setValue(PULL_ACK_KEY, `${reqId}:ok:${nowIso}`);
      } catch (_) {}
    }

    syncFromGame(false);
    setInterval(() => syncFromGame(false), 5000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") syncFromGame(true);
    });
    window.addEventListener("pagehide", () => syncFromGame(true));
    window.addEventListener("beforeunload", () => syncFromGame(true));

    // Listen for instant on-demand pull requests triggered from the guide page
    if (typeof GM_addValueChangeListener === "function") {
      GM_addValueChangeListener(PULL_REQ_KEY, (_name, _oldVal, newVal) => {
        if (newVal) syncFromGame(true, String(newVal));
      });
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
        let guideUrl = DEFAULT_GUIDE_URL;
        try {
          const remembered = GM_getValue(GUIDE_URL_KEY, "");
          if (typeof remembered === "string" && /^https?:\/\//i.test(remembered)) {
            guideUrl = remembered;
          }
        } catch (_) {}
        window.open(guideUrl, "pokecatch_guide");
      });
      document.body.appendChild(btn);
    }

    if (document.body) mountJumpButton();
    else document.addEventListener("DOMContentLoaded", mountJumpButton, { once: true });
  } else {
    // Only activate on actual PokéCatch Guide / Viewer pages when running on localhost:*/*
    const isMainGuide = Boolean(document.getElementById("header-refresh-save-btn"));
    const isStandaloneViewer = Boolean(document.body && document.body.dataset && document.body.dataset.page);
    if (!isMainGuide && !isStandaloneViewer && !/pokecatch/i.test(document.title + " " + location.pathname)) {
      return;
    }

    if (isMainGuide) {
      try {
        GM_setValue(GUIDE_URL_KEY, location.href.split("#")[0]);
      } catch (_) {}
    }

    const targetOrigin = location.origin && location.origin !== "null" ? location.origin : "*";
    let pendingReqId = "";
    let pendingTimer = null;
    let sawEmptyAck = false;

    function announceReady() {
      window.postMessage({ type: "pokecatch-userscript-ready", version: VERSION }, targetOrigin);
    }

    function pushToGuide(opts) {
      const saveJson = GM_getValue(STORAGE_KEY, "");
      if (!saveJson) {
        if (opts?.reqId) {
          window.postMessage({ type: "pokecatch-sync-empty", reqId: opts.reqId }, targetOrigin);
        }
        return;
      }
      if (isStandaloneViewer) {
        try {
          localStorage.setItem("pokecatch_guide_cached_save_v1", saveJson);
        } catch (_) {}
      }
      const syncedAt = GM_getValue(TIME_KEY, "");
      window.postMessage(
        {
          type: "pokecatch-save-sync",
          saveJson,
          raw: saveJson,
          syncedAt,
          source: "userscript",
          force: Boolean(opts?.force),
          live: Boolean(opts?.live),
          reqId: opts?.reqId || ""
        },
        targetOrigin
      );
    }

    function finishPending(live, isEmpty) {
      if (!pendingReqId) return;
      const reqId = pendingReqId;
      pendingReqId = "";
      sawEmptyAck = false;
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      if (isEmpty && !GM_getValue(STORAGE_KEY, "")) {
        window.postMessage({ type: "pokecatch-sync-empty", reqId }, targetOrigin);
        return;
      }
      pushToGuide({ force: true, live, reqId });
    }

    window.addEventListener("message", (e) => {
      // Note: in Tampermonkey sandbox, e.source is unsafeWindow while `window` is the sandbox proxy,
      // so comparing `e.source !== window` rejects page messages; verify same-origin instead.
      if (e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
      if (e.data.type === "pokecatch-userscript-ping") {
        announceReady();
        return;
      }
      if (e.data.type === "pokecatch-request-sync") {
        const reqId = String(e.data.reqId || Date.now());
        pendingReqId = reqId;
        sawEmptyAck = false;
        if (pendingTimer) clearTimeout(pendingTimer);
        GM_setValue(PULL_REQ_KEY, reqId);
        // Wait up to 650ms for an active game tab to respond; fall back to cached GM save
        pendingTimer = setTimeout(() => finishPending(false, sawEmptyAck), 650);
      }
    });

    if (typeof GM_addValueChangeListener === "function") {
      GM_addValueChangeListener(PULL_ACK_KEY, (_name, _oldVal, newVal) => {
        if (!pendingReqId || typeof newVal !== "string" || !newVal.startsWith(pendingReqId + ":")) return;
        if (newVal.startsWith(pendingReqId + ":ok")) {
          finishPending(true, false);
        } else if (newVal.endsWith(":empty")) {
          // Do not abort early in case another open game tab has a valid save or GM cache is populated
          sawEmptyAck = true;
        }
      });
      GM_addValueChangeListener(STORAGE_KEY, () => {
        if (pendingReqId) finishPending(true, false);
        else pushToGuide({ force: false, live: true });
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
