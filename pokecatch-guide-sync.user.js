// ==UserScript==
// @name         Poke'Catch 攻略百科自动同步存档
// @namespace    https://github.com/leibnizxu-ship-it/Pokecatch-guide
// @version      1.0.0
// @description  自动将 pokecatch-online.app 的最新游戏存档（仅 gachamon-save-v1，不含登录凭证）同步到 Pokecatch-guide 网页攻略
// @match        https://pokecatch-online.app/*
// @match        https://leibnizxu-ship-it.github.io/Pokecatch-guide/*
// @match        http://localhost:8090/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";

  const STORAGE_KEY = "pokecatch_guide_synced_save_v1";
  const TIME_KEY = "pokecatch_guide_synced_at_v1";
  const DEFAULT_GUIDE_URL = "https://leibnizxu-ship-it.github.io/Pokecatch-guide/";
  const host = location.hostname;

  if (host === "pokecatch-online.app") {
    let lastHash = "";

    function syncFromGame() {
      try {
        const raw = localStorage.getItem("gachamon-save-v1");
        if (!raw) return;
        const quickSig = `${raw.length}:${raw.slice(0, 80)}:${raw.slice(-80)}`;
        if (quickSig === lastHash) return;
        lastHash = quickSig;
        GM_setValue(STORAGE_KEY, raw);
        GM_setValue(TIME_KEY, new Date().toISOString());
      } catch (_) {}
    }

    syncFromGame();
    setInterval(syncFromGame, 5000);
    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") syncFromGame();
    });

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
      syncFromGame();
      window.open(DEFAULT_GUIDE_URL, "pokecatch_guide");
    });
    document.body.appendChild(btn);
  } else {
    // Guide page side: inject latest save whenever loaded, focused, or updated
    function pushToGuide() {
      const saveJson = GM_getValue(STORAGE_KEY, "");
      if (!saveJson) return;
      const syncedAt = GM_getValue(TIME_KEY, "");
      window.postMessage(
        {
          type: "pokecatch-save-sync",
          saveJson,
          syncedAt,
          source: "userscript"
        },
        "*"
      );
    }

    setTimeout(pushToGuide, 250);
    window.addEventListener("focus", pushToGuide);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") pushToGuide();
    });
    if (typeof GM_addValueChangeListener === "function") {
      GM_addValueChangeListener(STORAGE_KEY, () => pushToGuide());
    }
  }
})();
