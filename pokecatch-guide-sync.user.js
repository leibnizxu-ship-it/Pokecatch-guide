// ==UserScript==
// @name         Poke'Catch 攻略百科自动同步存档
// @namespace    https://github.com/leibnizxu-ship-it/Pokecatch-guide
// @version      1.1.2
// @description  支持在攻略站顶栏一键点击「读取存档」实时拉取 pokecatch-online.app 最新存档（仅 gachamon-save-v1，不含登录凭证），并每 5 秒后台自动同步
// @match        https://pokecatch-online.app/*
// @match        https://leibnizxu-ship-it.github.io/Pokecatch-guide/*
// @match        http://localhost:8090/*
// @match        http://127.0.0.1:8090/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";

  const STORAGE_KEY = "pokecatch_guide_synced_save_v1";
  const TIME_KEY = "pokecatch_guide_synced_at_v1";
  const PULL_REQ_KEY = "pokecatch_guide_pull_req_v1";
  const PULL_ACK_KEY = "pokecatch_guide_pull_ack_v1";
  const DEFAULT_GUIDE_URL = "https://leibnizxu-ship-it.github.io/Pokecatch-guide/";
  const host = location.hostname;

  if (host === "pokecatch-online.app") {
    let lastHash = "";

    function syncFromGame(force, reqId) {
      try {
        const raw = localStorage.getItem("gachamon-save-v1");
        if (!raw) {
          if (reqId) GM_setValue(PULL_ACK_KEY, `${reqId}:empty`);
          return;
        }
        const quickSig = `${raw.length}:${raw.slice(0, 80)}:${raw.slice(-80)}`;
        if (force || quickSig !== lastHash) {
          lastHash = quickSig;
          GM_setValue(STORAGE_KEY, raw);
          GM_setValue(TIME_KEY, new Date().toISOString());
        }
        if (reqId) GM_setValue(PULL_ACK_KEY, `${reqId}:ok`);
      } catch (_) {}
    }

    syncFromGame(false);
    setInterval(() => syncFromGame(false), 5000);
    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") syncFromGame(false);
    });

    // Listen for instant on-demand pull requests triggered from the guide page!
    if (typeof GM_addValueChangeListener === "function") {
      GM_addValueChangeListener(PULL_REQ_KEY, (_name, _oldVal, newVal) => {
        if (newVal) syncFromGame(true, String(newVal));
      });
    }

    // Add a discreet floating button to jump to the guide
    const btn = document.createElement("button");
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
      window.open(DEFAULT_GUIDE_URL, "pokecatch_guide");
    });
    document.body.appendChild(btn);
  } else {
    // Guide page side: announce userscript availability & support instant 1-click pull
    let pendingReqId = "";
    let pendingTimer = null;

    function announceReady() {
      window.postMessage({ type: "pokecatch-userscript-ready", version: "1.1.2" }, "*");
    }

    function pushToGuide(opts) {
      const saveJson = GM_getValue(STORAGE_KEY, "");
      if (!saveJson) {
        if (opts?.reqId) {
          window.postMessage({ type: "pokecatch-sync-empty", reqId: opts.reqId }, "*");
        }
        return;
      }
      const syncedAt = GM_getValue(TIME_KEY, "");
      window.postMessage(
        {
          type: "pokecatch-save-sync",
          saveJson,
          syncedAt,
          source: "userscript",
          force: Boolean(opts?.force),
          live: Boolean(opts?.live),
          reqId: opts?.reqId || ""
        },
        "*"
      );
    }

    function finishPending(live, isEmpty) {
      if (!pendingReqId) return;
      const reqId = pendingReqId;
      pendingReqId = "";
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      if (isEmpty) {
        window.postMessage({ type: "pokecatch-sync-empty", reqId }, "*");
        return;
      }
      pushToGuide({ force: true, live, reqId });
    }

    window.addEventListener("message", (e) => {
      // Note: in Tampermonkey sandbox, e.source is unsafeWindow while `window` is the sandbox proxy,
      // so comparing `e.source !== window` always rejects page messages! Verify same-origin instead.
      if (e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
      if (e.data.type === "pokecatch-userscript-ping") {
        announceReady();
        return;
      }
      if (e.data.type === "pokecatch-request-sync") {
        const reqId = String(e.data.reqId || Date.now());
        pendingReqId = reqId;
        if (pendingTimer) clearTimeout(pendingTimer);
        // Broadcast pull request to any open pokecatch-online.app tab
        GM_setValue(PULL_REQ_KEY, reqId);
        // If game tab is closed or slow, fall back to latest cached GM save after 650ms
        pendingTimer = setTimeout(() => finishPending(false, false), 650);
      }
    });

    if (typeof GM_addValueChangeListener === "function") {
      GM_addValueChangeListener(PULL_ACK_KEY, (_name, _oldVal, newVal) => {
        if (pendingReqId && typeof newVal === "string" && newVal.startsWith(pendingReqId + ":")) {
          const isEmpty = newVal.endsWith(":empty");
          finishPending(true, isEmpty);
        }
      });
      GM_addValueChangeListener(STORAGE_KEY, () => {
        if (pendingReqId) finishPending(true);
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
