/* Poke'Catch Unified MV3 — Native Page Embeds for Adventure (#screen-adventure) & World Map (#screen-map)
 *
 * Mount anchors (immune to game re-renders & a.UI.morph):
 *  1. #screen-adventure: Open Shadow DOM host #pcg-embed-adventure (data-pcg-own="1")
 *     inserted via zonePanel.before(host) inside .zone-panel — strictly OUTSIDE #bag-panel and
 *     #zone-panel (which the game wipes via innerHTML in Ka()/En()), 0 #arena shift, zero clash
 *     with #pkc-minimap-host in .scene-top.
 *  2. #screen-map: Open Shadow DOM host #pcg-embed-map (data-pcg-own="1")
 *     inserted via mapRoot.before(host) inside #screen-map — strictly OUTSIDE #map-root so
 *     a.UI.morph(#map-root, ...) NEVER deletes or re-triggers our embed.
 *
 * Cross-reload & singleton guarantees:
 *  - Stamps document.documentElement.dataset.pcgAdvGen = MY_GEN on boot; any prior isolated world
 *    immediately self-tears-down on !chrome.runtime?.id OR dataset.pcgAdvGen !== MY_GEN.
 *  - Document-wide deduplication for #pcg-embed-map, #pcg-embed-adventure, and #adv-rr-strip.
 *  - Both embeds default to COLLAPSED (收起) unless user saved preference explicitly expands them.
 *
 * Strictly read-only on game localStorage save keys. Respects PCG_QOL pref `pageEmbeds` (default true),
 * window.__PCC_MUTEX__, and PCG_QOL.isPilotBusy(). Works even when mdAddon mode === 'off'.
 */
/* global chrome */

(function (root) {
  "use strict";

  const HAD_CHROME_RUNTIME = (() => {
    try {
      return typeof chrome !== "undefined" && Boolean(chrome && chrome.runtime && chrome.runtime.id);
    } catch {
      return false;
    }
  })();

  function isRuntimeInvalidated() {
    try {
      if (typeof chrome !== "undefined" && chrome && chrome.runtime) {
        return !chrome.runtime.id;
      }
    } catch {
      return true;
    }
    return HAD_CHROME_RUNTIME;
  }

  if (isRuntimeInvalidated()) {
    return;
  }

  try {
    if (typeof root.__PCG_EMBED_ADV_TEARDOWN__ === "function") {
      root.__PCG_EMBED_ADV_TEARDOWN__();
    }
  } catch {}

  const QOL = root.PCG_QOL;
  if (!QOL) {
    return;
  }

  const ADV_HOST_ID = "pcg-embed-adventure";
  const MAP_HOST_ID = "pcg-embed-map";
  const RR_STRIP_ID = "adv-rr-strip";
  const PAGE_STYLE_ID = "pcg-embed-adv-page-style";
  const ADV_FOLD_KEY = "pcg_adv_embed_fold";
  const MAP_FOLD_KEY = "pcg_map_embed_fold";
  const MUTEX_ADV_TRAVEL = "embed-adv-travel";
  const MUTEX_MAP_TRAVEL = "embed-map-travel";
  const WILD_SCAN_LIMIT = 500000;
  const TICK_MS = 1000;
  const RR_LIVE_TICK_MS = 250;
  const MY_GEN = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

  function getDocGen() {
    const el = document.documentElement;
    if (!el) return "";
    if (el.dataset && typeof el.dataset.pcgAdvGen === "string") return el.dataset.pcgAdvGen;
    if (typeof el.getAttribute === "function") return el.getAttribute("data-pcg-adv-gen") || "";
    return "";
  }

  function setDocGen(gen) {
    const el = document.documentElement;
    if (!el) return;
    if (el.dataset) el.dataset.pcgAdvGen = gen;
    if (typeof el.getAttribute === "function" && typeof el.setAttribute === "function") {
      if (el.getAttribute("data-pcg-adv-gen") !== gen) {
        el.setAttribute("data-pcg-adv-gen", gen);
      }
    }
  }

  function getNodeGen(node) {
    if (!node) return "";
    if (node.dataset && typeof node.dataset.pcgAdvGen === "string") return node.dataset.pcgAdvGen;
    if (typeof node.getAttribute === "function") return node.getAttribute("data-pcg-adv-gen") || "";
    return "";
  }

  function stampNodeGen(node) {
    if (!node) return;
    if (node.dataset) node.dataset.pcgAdvGen = MY_GEN;
    if (typeof node.getAttribute === "function" && typeof node.setAttribute === "function") {
      if (node.getAttribute("data-pcg-adv-gen") !== MY_GEN) {
        node.setAttribute("data-pcg-adv-gen", MY_GEN);
      }
    }
  }

  // Immediately claim generation ownership so any orphan pre-reload world self-tears-down at once
  setDocGen(MY_GEN);

  const UI_FONT_FAMILY =
    QOL.UI_FONT_FAMILY ||
    '"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';

  const WHEN_ZH = Object.freeze({
    day: "白天",
    morning: "白天",
    night: "夜晚",
    rain: "雨天",
    storm: "雷暴",
    sun: "晴天",
    fog: "大雾",
    gale: "大风",
    snow: "下雪",
    blizzard: "暴风雪",
    sand: "沙暴",
    ash: "灰烬",
    breeze: "微风"
  });

  const WEATHER_KEYS = new Set([
    "rain", "storm", "sun", "fog", "gale", "snow", "blizzard", "sand", "ash", "breeze"
  ]);

  const MAP_STONE_CATEGORIES = new Set(["wild", "spot", "raid", "story_raid"]);

  // ---------------------------------------------------------------------------
  // 1. State & Caches
  // ---------------------------------------------------------------------------
  let isDestroyed = false;
  let enabled = false;
  let advHost = null;
  let advShadow = null;
  let mapHost = null;
  let mapShadow = null;
  let unsubPrefs = null;

  let bootObs = null;
  let docAttrObs = null;
  let advScreenObs = null;
  let zoneObs = null;
  let mapScreenObs = null;
  let observedZoneEl = null;
  let observedAdvScreen = null;
  let observedMapScreen = null;

  let tickTimer = 0;
  let rrLiveTimer = 0;
  let syncRaf = 0;
  let highlightTimer = 0;
  let highlightedCell = null;
  let mapHighlightTimer = 0;
  let mapHighlightedEl = null;

  // Both embeds default to COLLAPSED (收起) unless saved user preference explicitly says expanded ("0")
  let advFolded = readFoldPref(ADV_FOLD_KEY, true);
  let mapFolded = readFoldPref(MAP_FOLD_KEY, true);
  let shinyDrawerOpen = false;
  let selectedMilestoneIdx = 0;
  let berryPreviewMode = "auto"; // "auto" | "golden" | "razz" | "none"

  // Legend / Raid offline predict & reroll UI state
  const RR_HINT_TITLE = "首领投球按 bossN 固定序列（bosscatch）判定。刷种仅重随战斗胜负与耗时，不改变第几球抓获。";
  let rrTargetMin = 30;
  let rrLastZoneId = "";
  let rrPredictRunning = false;
  let rrPredictProgress = null;
  let rrPredictResult = null;

  // Toast feedback inside shadow roots
  let advNotice = { text: "", tone: "info", until: 0 };
  let mapNotice = { text: "", tone: "info", until: 0 };
  let advNoticeTimer = 0;
  let mapNoticeTimer = 0;

  // Compute caches
  let wildScanCache = { key: "", milestones: [] };
  let lastAdvRow1Sig = "";
  let lastAdvDrawerSig = "";
  let lastAdvRrSig = "";
  let lastAdvRrBossSig = "";
  let lastAdvRrLiveHtml = "";
  let lastFoldedRrSig = "";
  let lastMapSig = "";
  let lastAdvMegaLookup = new Map();
  let lastMapMegaLookup = new Map();

  let travelBusy = false;
  let mapActionBusy = false;
  let eatBusy = false;

  // ---------------------------------------------------------------------------
  // 2. Utilities
  // ---------------------------------------------------------------------------
  const sleep = (ms) => new Promise((resolve) => root.setTimeout(resolve, ms));
  const esc = (v) => QOL.escHtml(v == null ? "" : v);

  function readFoldPref(key, fallback) {
    try {
      const v = root.localStorage?.getItem(key);
      if (v === "1") return true;
      if (v === "0") return false;
    } catch (err) {
      // Ignore storage errors
    }
    return fallback;
  }

  function writeFoldPref(key, val) {
    try {
      root.localStorage?.setItem(key, val ? "1" : "0");
    } catch (err) {
      // Ignore storage errors
    }
  }

  function cssEscapeVal(v) {
    if (typeof root.CSS !== "undefined" && typeof root.CSS.escape === "function") {
      return root.CSS.escape(String(v));
    }
    return String(v).replace(/["\\]/g, "\\$&");
  }

  function getNowMs() {
    try {
      if (root.PCC && typeof root.PCC.now === "function") return root.PCC.now();
    } catch (err) {
      // Fallback
    }
    return Date.now();
  }

  function isSleeping() {
    return Boolean(document.documentElement?.classList?.contains("sleeping"));
  }

  function isTakenOver() {
    const cur = getDocGen();
    return Boolean(cur && cur !== MY_GEN);
  }

  function isSupersededOrDead() {
    if (isDestroyed) return true;
    if (isRuntimeInvalidated()) return true;
    const cur = getDocGen();
    if (cur !== MY_GEN) return true;
    return false;
  }

  function checkAliveOrTeardown() {
    if (isSupersededOrDead()) {
      teardown();
      return false;
    }
    return true;
  }

  function dedupeById(id, keepEl) {
    try {
      const nodes = document.querySelectorAll(`#${id}`);
      for (const n of nodes) {
        if (n !== keepEl) n.remove();
      }
    } catch {}
  }

  function dedupeAllHosts() {
    dedupeById(ADV_HOST_ID, advHost);
    dedupeById(MAP_HOST_ID, mapHost);
    dedupeById(RR_STRIP_ID, null);
    try {
      const stamped = document.querySelectorAll("[data-pcg-adv-gen]");
      for (const n of stamped) {
        if (n === advHost || n === mapHost) continue;
        if (n.id === PAGE_STYLE_ID && getNodeGen(n) === MY_GEN) continue;
        if (getNodeGen(n) !== MY_GEN) {
          n.remove();
        }
      }
    } catch {}
    if (advShadow) {
      try {
        const strips = advShadow.querySelectorAll(`#${RR_STRIP_ID}`);
        for (let i = 1; i < strips.length; i++) {
          strips[i].remove();
        }
      } catch {}
    }
  }

  function isLightTheme() {
    const el = document.documentElement;
    if (!el) return false;
    if (el.dataset && typeof el.dataset.theme === "string") {
      return el.dataset.theme === "light";
    }
    return typeof el.getAttribute === "function" && el.getAttribute("data-theme") === "light";
  }

  function isScreenActive(id) {
    const el = document.getElementById(id);
    return Boolean(el && el.classList.contains("active") && !el.hidden);
  }

  function hasBlockingModal() {
    if (root.PCC?.pilotSteps?.modal) {
      try {
        if (root.PCC.pilotSteps.modal()) return true;
      } catch (err) {
        // Fallback below
      }
    }
    return Boolean(document.querySelector("#modal-root .modal, dialog[open]"));
  }

  function hasBlockingFx() {
    return Boolean(document.querySelector("#evt-pick.open,.lk-fx,.rc-fx,.capture-fx,.evo-fx"));
  }

  function isOwnNode(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.getAttribute?.("data-pcg-own") === "1") return true;
    if (getNodeGen(node)) return true;
    if (node.id === ADV_HOST_ID || node.id === MAP_HOST_ID || node.id === PAGE_STYLE_ID || node.id === RR_STRIP_ID) return true;
    if (node.classList?.contains("pkc-rarity-tag") || node.classList?.contains("pkc-berry-tag")) return true;
    return false;
  }

  function isOwnMutationRecord(rec) {
    if (!rec) return true;
    if (rec.target && isOwnNode(rec.target)) return true;
    if (rec.type === "childList") {
      const added = Array.from(rec.addedNodes || []);
      const removed = Array.from(rec.removedNodes || []);
      if ((added.length > 0 || removed.length > 0) &&
          added.every((n) => n.nodeType === 1 && isOwnNode(n)) &&
          removed.every((n) => n.nodeType === 1 && isOwnNode(n))) {
        return true;
      }
    }
    return false;
  }

  function spriteUrl(id, shiny) {
    if (root.PCC?.ui && typeof root.PCC.ui.sprite === "function") {
      return root.PCC.ui.sprite(id, Boolean(shiny));
    }
    try {
      return new URL(
        "assets/pokemon/" + (shiny ? "shiny/" : "") + encodeURIComponent(String(id)) + ".png",
        document.baseURI
      ).href;
    } catch (err) {
      return "";
    }
  }

  function itemSpriteUrl(key) {
    if (!key) return "";
    if (root.PCC?.ui && typeof root.PCC.ui.itemSprite === "function") {
      return root.PCC.ui.itemSprite(key);
    }
    try {
      return new URL("assets/items/" + encodeURIComponent(String(key)) + ".png", document.baseURI).href;
    } catch (err) {
      return "";
    }
  }

  function baseSpeciesId(id) {
    const n = Number(id);
    if (!Number.isFinite(n) || n <= 0) return 0;
    if (root.PCC?.dex?.baseOf) {
      const b = Number(root.PCC.dex.baseOf(n));
      if (b >= 1 && b <= 721) return b;
    }
    if (root.PCC?.dex?.num) {
      const b = Number(root.PCC.dex.num(n));
      if (b >= 1 && b <= 721) return b;
    }
    if (root.MegaDexOverlay?.baseSpeciesId) {
      const b = Number(root.MegaDexOverlay.baseSpeciesId(n));
      if (b >= 1 && b <= 721) return b;
    }
    if (n >= 1 && n <= 721) return Math.floor(n);
    if (root.MegaDexOverlay?.isMegaId?.(n)) return Math.floor((n - 70000) / 10);
    if (n >= 90000 && n < 91000) return 25;
    if (n > 1000) return Math.floor(n / 100);
    return Math.floor(n);
  }

  function speciesName(id) {
    const n = Number(id);
    if (Number.isFinite(n) && n > 0) {
      const dex = root.PCC?.dex;
      let dexFallback = "";
      if (dex && typeof dex.name === "function") {
        const dn = dex.name(n);
        if (dn && dn !== "#" + n && dn !== String(n)) {
          if (typeof dex.has !== "function" || dex.has(n)) return dn;
          dexFallback = dn;
        }
      }
      const overlayName = root.MegaDexOverlay?.speciesName?.(n);
      if (overlayName && overlayName !== "#" + n && overlayName !== String(n)) return overlayName;
      if (dexFallback) return dexFallback;
    }
    return "#" + id;
  }

  function shortStoneName(stoneName, fallbackName) {
    const raw = String(stoneName || fallbackName || "").trim();
    if (!raw) return "超级石";
    return raw.replace(/进化石/g, "石");
  }

  function fmtDurShort(ms) {
    const sec = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    if (sec < 60) return sec + "秒";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m < 60) return s ? `${m}分${s}秒` : `${m}分`;
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return remM ? `${h}h${remM}m` : `${h}h`;
  }

  function fmtMinCompact(ms) {
    const mins = (Number(ms) || 0) / 60000;
    if (!Number.isFinite(mins) || mins < 0) return "0m";
    if (mins < 1) return Math.max(1, Math.round(mins * 60)) + "s";
    if (mins < 60) return (mins < 10 ? mins.toFixed(1) : Math.round(mins)) + "m";
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return m ? `${h}h${m}m` : `${h}h`;
  }

  function fmtSimMin(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n <= 0) return "0";
    return (n / 60000).toFixed(1).replace(/\.0$/, "");
  }

  function clampRerollTargetMin(raw, fallback) {
    const fb = Number.isFinite(Number(fallback)) ? Number(fallback) : 30;
    const str = raw == null ? "" : String(raw).trim();
    if (!str) return Math.max(1, Math.min(480, Math.round(fb)));
    const n = Number(str);
    if (!Number.isFinite(n)) return Math.max(1, Math.min(480, Math.round(fb)));
    return Math.max(1, Math.min(480, Math.round(n)));
  }

  function fmtPct(x) {
    const v = Number(x);
    if (!Number.isFinite(v) || v <= 0) return "0%";
    const p = v * 100;
    if (p >= 10) return p.toFixed(1) + "%";
    if (p >= 1) return p.toFixed(2) + "%";
    return p.toFixed(2) + "%";
  }

  function fmtRemainingMin(min) {
    const m = Math.max(0, Math.floor(Number(min) || 0));
    if (m < 60) return m + "m";
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem ? `${h}h${rem}m` : `${h}h`;
  }

  function setAdvNotice(text, tone = "info", ttl = 3200) {
    if (!checkAliveOrTeardown()) return;
    advNotice = { text: String(text || ""), tone, until: text ? Date.now() + ttl : 0 };
    root.clearTimeout(advNoticeTimer);
    renderAdvNotice();
    if (text && ttl > 0) {
      advNoticeTimer = root.setTimeout(() => {
        if (!checkAliveOrTeardown()) return;
        if (Date.now() >= advNotice.until) {
          advNotice = { text: "", tone: "info", until: 0 };
          renderAdvNotice();
        }
      }, ttl + 40);
    }
  }

  function setMapNotice(text, tone = "info", ttl = 3200) {
    if (!checkAliveOrTeardown()) return;
    mapNotice = { text: String(text || ""), tone, until: text ? Date.now() + ttl : 0 };
    root.clearTimeout(mapNoticeTimer);
    renderMapNotice();
    if (text && ttl > 0) {
      mapNoticeTimer = root.setTimeout(() => {
        if (!checkAliveOrTeardown()) return;
        if (Date.now() >= mapNotice.until) {
          mapNotice = { text: "", tone: "info", until: 0 };
          renderMapNotice();
        }
      }, ttl + 40);
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Page-Level Temporary Highlight Styles (Safe, Strictly Own Tagged)
  // ---------------------------------------------------------------------------
  function ensurePageStyle() {
    if (!checkAliveOrTeardown()) return;
    const existing = document.getElementById(PAGE_STYLE_ID);
    if (existing) {
      stampNodeGen(existing);
      dedupeById(PAGE_STYLE_ID, existing);
      return;
    }
    const st = document.createElement("style");
    st.id = PAGE_STYLE_ID;
    st.setAttribute("data-pcg-own", "1");
    stampNodeGen(st);
    st.textContent = [
      "@keyframes pcg-adv-pulse-ring{0%{box-shadow:0 0 0 0 rgba(251,191,36,.95),inset 0 0 0 2px #fbbf24;}70%{box-shadow:0 0 0 7px rgba(251,191,36,0),inset 0 0 0 2px #fbbf24;}100%{box-shadow:0 0 0 0 rgba(251,191,36,0),inset 0 0 0 2px #fbbf24;}}",
      "#zone-panel .zone-cell.pcg-adv-pulse{outline:2px solid #fbbf24 !important;outline-offset:1px !important;animation:pcg-adv-pulse-ring .8s ease-out 2 !important;z-index:5 !important;}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function removePageStyle(preserveOtherGen = false) {
    if (highlightedCell) {
      highlightedCell.classList.remove("pcg-adv-pulse");
      highlightedCell = null;
    }
    if (mapHighlightedEl) {
      mapHighlightedEl.style.outline = "";
      mapHighlightedEl.style.outlineOffset = "";
      mapHighlightedEl = null;
    }
    root.clearTimeout(highlightTimer);
    root.clearTimeout(mapHighlightTimer);
    if (preserveOtherGen) {
      try {
        for (const n of document.querySelectorAll(`#${PAGE_STYLE_ID}`)) {
          if (getNodeGen(n) === MY_GEN) n.remove();
        }
      } catch {}
    } else {
      dedupeById(PAGE_STYLE_ID, null);
    }
  }

  function pulseZoneSpecies(speciesId) {
    const zoneEl = document.getElementById("zone-panel");
    if (!zoneEl) {
      setAdvNotice("当前画面未显示区域出没面板", "warn");
      return;
    }
    const idStr = String(speciesId);
    let cell = zoneEl.querySelector(`.zone-cell[data-id="${cssEscapeVal(idStr)}"]`);
    if (!cell) {
      for (const c of zoneEl.querySelectorAll(".zone-cell")) {
        const src = c.querySelector("img")?.getAttribute("src") || "";
        const m = /\/(\d+)\.png(?:\?|$)/.exec(src);
        if (m && m[1] === idStr) {
          cell = c;
          break;
        }
      }
    }
    if (!cell) {
      setAdvNotice(`本图列表未找到 ${speciesName(speciesId)}`, "warn");
      return;
    }
    ensurePageStyle();
    if (highlightedCell && highlightedCell !== cell) {
      highlightedCell.classList.remove("pcg-adv-pulse");
    }
    highlightedCell = cell;
    cell.classList.remove("pcg-adv-pulse");
    void cell.offsetWidth;
    cell.classList.add("pcg-adv-pulse");
    try {
      cell.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (err) {
      cell.scrollIntoView();
    }
    root.clearTimeout(highlightTimer);
    highlightTimer = root.setTimeout(() => {
      if (highlightedCell) {
        highlightedCell.classList.remove("pcg-adv-pulse");
        highlightedCell = null;
      }
    }, 1700);
  }

  // ---------------------------------------------------------------------------
  // 4. Wild Shiny Exact Calculation & Route Species Catchability
  // ---------------------------------------------------------------------------
  function readRouteSpeciesFromDom() {
    const zoneEl = document.getElementById("zone-panel");
    if (!zoneEl) return [];
    const cells = zoneEl.querySelectorAll(".zone-cell");
    const seen = new Set();
    const list = [];
    for (const cell of cells) {
      let id = Math.trunc(Number(cell.dataset?.id || 0));
      if (!Number.isInteger(id) || id <= 0) {
        const src = cell.querySelector("img")?.getAttribute("src") || "";
        const m = /\/(\d+)\.png(?:\?|$)/.exec(src);
        if (m) id = Number(m[1]);
      }
      if (!Number.isInteger(id) || id <= 0 || seen.has(id)) continue;
      seen.add(id);
      list.push({
        id,
        baseId: baseSpeciesId(id),
        name: speciesName(id)
      });
    }
    return list;
  }

  function getActiveBuffInfo(s, family, now) {
    const b = s?.buffs?.[family];
    if (!b || (!s.link?.stash?.buffs && b.side==='from' && s.link?.side==='to') || !(Number(b.until) > now)) {
      return { active: false, key: "", mult: 1, remMs: 0, until: 0 };
    }
    const key = String(b.key || "");
    const defs = root.PCC?.data?.buffs?.berries;
    const modelBerries = root.POKECATCH_MODEL?.berries;
    const mult =
      Number(defs?.[key]?.mult) ||
      Number(modelBerries?.[key]) ||
      (key === "golden-razz-berry" ? 1.5 : key === "razz-berry" ? 1.25 : key === "starf-berry" ? 2 : 1);
    return {
      active: true,
      key,
      mult,
      remMs: Math.max(0, Number(b.until) - now),
      until: Number(b.until)
    };
  }

  function computeWildShinyData(s, now) {
    const P = root.PCC;
    if (!s || !P?.rng?.hasTrainer?.(s) || !P?.world) {
      return { ok: false, reason: "等待存档与训练家种子" };
    }
    const ch = Number.isInteger(s.adv?.chapter) ? s.adv.chapter : Math.max(0, Math.floor(Number(s.adv?.chapter) || 0));
    const regIdx = P.data?.chapters?.[ch];
    const regKey = P.data?.regions?.[regIdx]?.key || P.world(s).homeHere?.() || "kanto";
    const baseRate = P.world(s).shinyRate(regKey);
    const shinyBuff = getActiveBuffInfo(s, "shiny", now);
    const captureBuff = getActiveBuffInfo(s, "capture", now);
    const p = Math.min(1, baseRate * shinyBuff.mult);
    if (!(p > 0)) return { ok: false, reason: "异色率无效" };

    const start = Number.isSafeInteger(s.wildN)
      ? s.wildN
      : Math.max(0, Math.floor(Number(s.stats?.battles) || 0));
    const tKey = `${s.trainer?.since ?? ""}:${s.trainer?.id ?? ""}`;
    const cacheKey = `${tKey}|${start}|${p.toPrecision(10)}`;

    let milestones;
    if (wildScanCache.key === cacheKey) {
      milestones = wildScanCache.milestones;
    } else {
      milestones = [];
      for (let i = 0; i < WILD_SCAN_LIMIT && milestones.length < 5; i++) {
        const k = start + i;
        if (P.rng.roll(s, "wild", k) < p) {
          const r0 = P.rng.roll(s, "wildcatch", k, 0);
          const r1 = P.rng.roll(s, "wildcatch", k, 1);
          const r2 = P.rng.roll(s, "wildcatch", k, 2);
          const r3 = P.rng.roll(s, "wildcatch", k, 3);
          const limit = Math.pow(Math.max(r0, r1, r2, r3), 4);
          milestones.push({ dist: i + 1, k, limit });
        }
      }
      wildScanCache = { key: cacheKey, milestones };
    }

    if (!milestones.length) {
      return { ok: false, reason: "50万战内未检测到路闪" };
    }

    const activeMult = captureBuff.active ? captureBuff.mult : 1;
    let previewMult = activeMult;
    let effectivePreviewKey = captureBuff.active
      ? (captureBuff.key === "golden-razz-berry" ? "golden" : captureBuff.key === "razz-berry" ? "razz" : "none")
      : "none";
    if (berryPreviewMode === "golden") {
      previewMult = 1.5;
      effectivePreviewKey = "golden";
    } else if (berryPreviewMode === "razz") {
      previewMult = 1.25;
      effectivePreviewKey = "razz";
    } else if (berryPreviewMode === "none") {
      previewMult = 1.0;
      effectivePreviewKey = "none";
    }

    const M = root.POKECATCH_MODEL;
    const legendSet = new Set(Array.isArray(M?.legend) ? M.legend : []);
    const capMax = Number(M?.combat?.CAPTURE_MAX) || 0.6;
    const capBonus = Number(M?.combat?.CAPTURE_BONUS) || 0.6;
    const legCapRate = Number(M?.combat?.LEGENDARY_CAPTURE_RATE) || 3;

    const evalSpecies = (speciesList, limit, mult) => {
      let okCount = 0;
      const rows = speciesList.map((sp) => {
        const baseId = sp.baseId;
        const isLegend = legendSet.has(baseId) || Boolean(P.dex?.isLegend?.(sp.id));
        const rawCap = Number(M?.capture?.[baseId] ?? M?.capture?.[sp.id] ?? 0);
        const known = isLegend || rawCap > 0;
        const baseProb = isLegend
          ? legCapRate / 255
          : Math.min(capMax, (rawCap * capBonus) / 255);
        const prob = known ? baseProb * mult : 0;
        const ok = known ? prob > limit : false;
        if (ok) okCount++;
        return {
          id: sp.id,
          baseId,
          name: sp.name,
          rawCap,
          isLegend,
          known,
          prob,
          ok
        };
      });
      return { rows, okCount, total: rows.length };
    };

    const routeSpecies = readRouteSpeciesFromDom();
    const first = milestones[0];
    const liveSummary = evalSpecies(routeSpecies, first.limit, activeMult);

    const safeIdx = Math.max(0, Math.min(milestones.length - 1, selectedMilestoneIdx));
    const sel = milestones[safeIdx];
    const drawerEval = evalSpecies(routeSpecies, sel.limit, previewMult);
    const maxCapWithMult = capMax * previewMult;
    const impossible = sel.limit >= maxCapWithMult;
    const minBase = impossible ? null : Math.min(255, Math.floor((sel.limit * 255) / maxCapWithMult) + 1);

    return {
      ok: true,
      regKey,
      start,
      rate: p,
      shinyBuff,
      captureBuff,
      activeMult,
      previewMult,
      effectivePreviewKey,
      milestones,
      first,
      selectedIdx: safeIdx,
      selected: sel,
      liveOk: liveSummary.okCount,
      liveTotal: liveSummary.total,
      drawerRows: drawerEval.rows,
      drawerOk: drawerEval.okCount,
      drawerTotal: drawerEval.total,
      impossible,
      minBase,
      goldenStock: Math.max(0, Math.floor(Number(s.items?.["golden-razz-berry"]) || 0)),
      starfStock: Math.max(0, Math.floor(Number(s.items?.["starf-berry"]) || 0))
    };
  }

  // ---------------------------------------------------------------------------
  // 5. Mega Stone Plan & Exact PRNG Roll Resolution (Works When mdAddon === 'off')
  // ---------------------------------------------------------------------------
  function resolveChapterEntrySafe(s, ch) {
    if (!Number.isInteger(ch) || ch < 0) return null;
    const exec = root.PCC?.mdAddon?.exec;
    if (exec && typeof exec.resolveChapterEntry === "function") {
      try {
        return exec.resolveChapterEntry(s, ch);
      } catch (err) {
        // Fallback below
      }
    }
    const unlocked = Number(s?.adv?.unlocked);
    if (Number.isFinite(unlocked) && ch > unlocked) return null;
    const D = root.PCC?.data;
    const regIdx = D?.chapters?.[ch];
    const reg = D?.regions?.[regIdx]?.key || "kanto";
    if (D?.regions && root.PCC?.world && s?.adv) {
      try {
        if (!root.PCC.world(s).regionUnlocked(reg)) return null;
      } catch (err) {
        // Ignore
      }
    }
    const chapter = (D?.chapterNames && D.chapterNames[ch]) || ("第 " + (ch + 1) + " 章");
    return { kind: "chapter", ch, reg, chapter };
  }

  function resolveMegaStoneChapters(s, m, plan) {
    const Overlay = root.MegaDexOverlay;
    const Planner = root.MegaDexPlanner;
    const chapters = [];
    const pushCh = (c) => {
      const n = Number(c);
      if (Number.isInteger(n) && n >= 0 && !chapters.includes(n)) chapters.push(n);
    };

    if (m.category === "story_raid") {
      if (m.extra?.raidActive && !m.shinyOwned) pushCh(m.chapter);
      if (!m.normalOwned && m.extra?.storyChapter != null) pushCh(m.extra.storyChapter);
      pushCh(m.chapter);
    } else {
      // Check matching task in plan.tasks first (already resolves weather-preferred chapters)
      const matchedTask = Array.isArray(plan?.tasks)
        ? plan.tasks.find((t) => t && (t.targetKey === m.key || t.meta?.key === m.key))
        : null;
      if (matchedTask) {
        if (Array.isArray(matchedTask.chapter)) matchedTask.chapter.forEach(pushCh);
        else if (Number.isInteger(matchedTask.chapter)) pushCh(matchedTask.chapter);
      }
      if (Array.isArray(m.chapter)) m.chapter.forEach(pushCh);
      else if (Number.isInteger(m.chapter)) pushCh(m.chapter);

      // Fallback for wild stones with chapter: null (e.g. houndoominite)
      if (!chapters.length && Overlay) {
        const def = Overlay.MEGAS_BY_KEY?.[m.key];
        const fam = Array.isArray(def?.family) ? def.family : [m.baseId];
        for (const spId of fam) {
          const tup = Overlay.SPECIES_ROUTES?.[spId];
          if (!tup) continue;
          const rk = `${tup[0]} · ${tup[1]}`;
          const ch = Planner?.resolveChapterForRouteZh
            ? Planner.resolveChapterForRouteZh(rk)
            : Overlay.ZH_ROUTE_WEATHER_MAP?.[rk]?.[0];
          if (Number.isInteger(ch)) pushCh(ch);
        }
      }
    }

    // Prefer chapter whose live weather matches m.when if weather-gated
    if (chapters.length > 1 && m.when && WEATHER_KEYS.has(m.when) && plan?.world) {
      const wxMap = plan.world.weather;
      const rWxMap = plan.world.routeWeather;
      const routes = Array.isArray(m.route) ? m.route : m.route ? [m.route] : [];
      const weatherMatched = [];
      const rest = [];
      for (let i = 0; i < chapters.length; i++) {
        const ch = chapters[i];
        const rKey = routes[i] || null;
        const hit =
          (typeof wxMap === "string" && wxMap === m.when) ||
          (rKey && rWxMap && rWxMap[rKey] === m.when) ||
          (wxMap && typeof wxMap === "object" && (wxMap[ch] === m.when || wxMap[String(ch)] === m.when));
        if (hit) weatherMatched.push(ch);
        else rest.push(ch);
      }
      chapters.length = 0;
      chapters.push(...weatherMatched, ...rest);
    }

    const entries = [];
    for (const ch of chapters) {
      const entry = resolveChapterEntrySafe(s, ch);
      if (entry) entries.push(entry);
    }
    return entries;
  }

  function getExactPrng(s, m) {
    if (m.prng && typeof m.prng === "object") return m.prng;
    const Overlay = root.MegaDexOverlay;
    if (!Overlay || typeof Overlay.predictStoneExactRolls !== "function") return null;
    const def = Overlay.MEGAS_BY_KEY?.[m.key] || null;
    if (!def) return null;
    try {
      return Overlay.predictStoneExactRolls(s, def);
    } catch (err) {
      return null;
    }
  }

  function formatExactRollCounts(m, prng) {
    if (m.pendingPickup) {
      return m.pendingPickupVariant === "shiny" ? "⚡ 待拾取(闪)" : "⚡ 待拾取";
    }
    if (m.category === "story_raid") {
      if (!m.normalOwned) return "主线必得";
      if (!m.shinyOwned) return "1次必得闪";
    }
    if (!prng || !prng.predictable) {
      const rateTxt = m.currentRate ? Math.round(m.currentRate * 1000) / 10 + "%" : "—";
      return `保底 ${m.pityCurrent || 0} (${rateTxt})`;
    }
    const nVal = !m.normalOwned && prng.normalRollsNeeded != null ? prng.normalRollsNeeded : null;
    const sVal = !m.shinyOwned && prng.shinyRollsNeeded != null ? prng.shinyRollsNeeded : null;
    if (nVal != null && sVal != null) {
      return `普剩 ${nVal}次 / 闪剩 ${sVal}次`;
    }
    if (nVal != null) return `普剩 ${nVal}次`;
    if (sVal != null) return `闪剩 ${sVal}次`;
    if (prng.nextRollsNeeded != null) return `剩 ${prng.nextRollsNeeded}次`;
    return "扫描上限外";
  }

  function formatCompactRollTag(m, prng) {
    if (m.pendingPickup) {
      return m.pendingPickupVariant === "shiny" ? "⚡ 待拾取(闪)" : "⚡ 待拾取";
    }
    if (m.category === "story_raid") {
      return !m.normalOwned ? "主线必得" : "剩1次(闪)";
    }
    if (m.category === "spot" && m.cooldownLeft > 0) {
      const base = prng?.nextRollsNeeded != null ? `剩${prng.nextRollsNeeded}次` : "";
      return `冷却${m.cooldownLeft}战${base ? "·" + base : ""}`;
    }
    if (prng?.predictable && prng.nextRollsNeeded != null) {
      const prefix = prng.nextDropShiny ? "闪" : "";
      return `${prefix}剩${prng.nextRollsNeeded}次`;
    }
    return m.currentRate ? `${(m.currentRate * 100).toFixed(1)}%` : "可刷";
  }

  function buildMegaOverview(s, now) {
    const P = root.PCC;
    const exec = P?.mdAddon?.exec;
    let plan = null;
    try {
      if (exec && typeof exec.getPlan === "function") {
        plan = exec.getPlan(s, now);
      } else if (root.MegaDexPlanner && typeof root.MegaDexPlanner.buildPriorityPlan === "function") {
        plan = root.MegaDexPlanner.buildPriorityPlan(s, { now });
      }
    } catch (err) {
      plan = null;
    }
    if (!plan || !plan.megas || !Array.isArray(plan.megas.items)) {
      return { ok: false, plan: null, currentChapterItems: [], readyItems: [], top3Ready: [], remainingMinInSlot: null, standby: null };
    }

    const curCh = Number.isInteger(s.adv?.chapter) ? s.adv.chapter : null;
    const curZoneId = Number(s.adv?.zone?.id);
    const curZoneMegaId = Number.isFinite(curZoneId) && curZoneId >= 9000000 ? curZoneId - 9000000 : null;
    const remSlot = plan.world?.remainingMinInSlot ?? plan.paris?.remainingMinInHour ?? null;

    const enriched = [];
    for (const m of plan.megas.items) {
      if (!m || !m.key || m.status === "done") continue;
      if (!MAP_STONE_CATEGORIES.has(m.category)) continue;
      const prng = getExactPrng(s, m);
      const entries = resolveMegaStoneChapters(s, m, plan);
      const primaryEntry = entries[0] || null;
      const isRaidActive =
        (m.category === "raid" && m.windowOpenNow) ||
        (m.category === "story_raid" && Boolean(m.extra?.raidActive) && !m.shinyOwned);
      const zoneId = isRaidActive ? 9000000 + m.megaId : null;
      const sortRolls = m.pendingPickup
        ? 0
        : (m.category === "story_raid" && (!m.normalOwned || m.extra?.raidActive))
          ? 1
          : (prng?.predictable && Number.isFinite(prng.nextRollsNeeded) && prng.nextRollsNeeded > 0)
            ? prng.nextRollsNeeded
            : 999999;
      const inCurrentChapter = Boolean(
        (curZoneMegaId != null && m.megaId === curZoneMegaId) ||
        (curCh != null && entries.some((e) => e.ch === curCh))
      );
      const blockedReason =
        m.pendingPickup
          ? ""
          : m.priorSpotBlocker
            ? "被前置据点占用"
            : (m.category === "spot" && Array.isArray(m.partyMissing) && m.partyMissing.length > 0)
              ? "缺少指定队员"
              : (m.category === "spot" && m.cooldownLeft > 0)
                ? `冷却剩${m.cooldownLeft}战`
                : "";

      enriched.push({
        m,
        key: m.key,
        megaId: m.megaId,
        stoneName: m.stoneName || m.name,
        shortName: shortStoneName(m.stoneName, m.name),
        category: m.category,
        prng,
        entries,
        entry: primaryEntry,
        isRaid: isRaidActive && !m.pendingPickup,
        zoneId,
        pendingPickup: Boolean(m.pendingPickup),
        windowOpenNow: Boolean(m.windowOpenNow),
        windowRemainingMin: m.windowRemainingMin != null ? m.windowRemainingMin : (isRaidActive ? remSlot : null),
        inCurrentChapter,
        inCurrentRaidZone: Boolean(curZoneMegaId != null && m.megaId === curZoneMegaId),
        sortRolls,
        blockedReason,
        exactText: formatExactRollCounts(m, prng),
        compactRollText: formatCompactRollTag(m, prng)
      });
    }

    // Current chapter Mega stone(s): show unfinished stones in current chapter/raid
    // (exclude closed raids unless currently inside that raid)
    const currentChapterItems = enriched
      .filter((x) => {
        if (!x.inCurrentChapter) return false;
        if (x.category === "raid" && !x.windowOpenNow && !x.inCurrentRaidZone) return false;
        return true;
      })
      .sort((a, b) =>
        (b.inCurrentRaidZone ? 1 : 0) - (a.inCurrentRaidZone ? 1 : 0) ||
        (b.pendingPickup ? 1 : 0) - (a.pendingPickup ? 1 : 0) ||
        (b.windowOpenNow ? 1 : 0) - (a.windowOpenNow ? 1 : 0) ||
        a.sortRolls - b.sortRolls
      );

    // All currently ready (pickup & now) map-accessible Mega stones sorted by fastest exact PRNG rolls
    const readyItems = enriched
      .filter((x) => Boolean(x.entry) && (x.pendingPickup || x.windowOpenNow))
      .sort((a, b) =>
        (b.pendingPickup ? 1 : 0) - (a.pendingPickup ? 1 : 0) ||
        (a.blockedReason ? 1 : 0) - (b.blockedReason ? 1 : 0) ||
        a.sortRolls - b.sortRolls ||
        (Number(b.m.currentRate) || 0) - (Number(a.m.currentRate) || 0) ||
        (a.windowRemainingMin ?? 9999) - (b.windowRemainingMin ?? 9999) ||
        a.key.localeCompare(b.key)
      );

    const curShownKeys = new Set(currentChapterItems.slice(0, 2).map((x) => x.key));
    const top3Ready = readyItems.filter((x) => !curShownKeys.has(x.key)).slice(0, 3);

    return {
      ok: true,
      plan,
      currentChapterItems: currentChapterItems.slice(0, 2),
      readyItems,
      top3Ready,
      remainingMinInSlot: remSlot,
      standby: plan.standbyCountdown || null
    };
  }

  // ---------------------------------------------------------------------------
  // 6. Click Linkages (Berry Quick-Eat, Adventure Travel, Map Inspect & Direct Go)
  // ---------------------------------------------------------------------------
  async function quickEatBerry(berryKey) {
    if (eatBusy) return;
    if (QOL.isPilotBusy()) {
      setAdvNotice("自动挂机运行中，暂不自动吃果", "warn");
      return;
    }
    if (hasBlockingModal() || hasBlockingFx()) {
      setAdvNotice("请先关闭游戏弹窗或等待演出结束", "warn");
      return;
    }
    const label = berryKey === "golden-razz-berry" ? "金色蔓莓果" : berryKey === "starf-berry" ? "星桃果" : berryKey;
    const s = QOL.readSave();
    const stock = Math.max(0, Math.floor(Number(s?.items?.[berryKey]) || 0));
    if (stock <= 0) {
      setAdvNotice(`背包中没有${label}`, "warn");
      return;
    }

    eatBusy = true;
    try {
      const bagPanel = document.querySelector("#screen-adventure #bag-panel");
      if (!bagPanel) {
        setAdvNotice("当前画面未找到消耗品面板", "warn");
        return;
      }
      const foldHead = bagPanel.querySelector('.bag-box > .zone-head.foldable[aria-expanded="false"]');
      if (foldHead) {
        foldHead.click();
        await sleep(130);
      }
      const findBtn = () =>
        bagPanel.querySelector(`.bag-cell[data-k="${cssEscapeVal(berryKey)}"]:not(.empty):not([disabled])`);
      let btn = findBtn();
      for (let i = 0; i < 10 && !btn; i++) {
        await sleep(100);
        btn = findBtn();
      }
      if (!btn) {
        setAdvNotice(`消耗品栏中未找到可用的${label}`, "warn");
        return;
      }
      btn.click();
      setAdvNotice(`已点击使用 1 颗${label}`, "ok");
      root.setTimeout(() => {
        if (checkAliveOrTeardown()) scheduleSync();
      }, 260);
    } finally {
      eatBusy = false;
    }
  }

  function chapterWaitMessage(adv) {
    if (adv.tower) return `请先退出${adv.tower.kind === "candy" ? "糖果工厂" : "对战塔"}，再切换章节`;
    return "当前处于传说区 / 活动 / 联盟 / 剧情选择 / 暂停中，暂不能切换章节";
  }

  async function travelFromAdventure(item) {
    if (!item || !item.entry) {
      setAdvNotice("目标章节尚未解锁或不可前往", "warn");
      return;
    }
    if (travelBusy) {
      setAdvNotice("正在切换章节，请稍候…", "info");
      return;
    }
    if (QOL.isPilotBusy()) {
      setAdvNotice("挂机自动化正在占用操作，请先暂停后再点击前往", "warn");
      return;
    }
    if (hasBlockingModal() || hasBlockingFx()) {
      setAdvNotice("请先关闭当前弹窗或等待游戏演出结束", "warn");
      return;
    }
    const s = QOL.readSave();
    const a = s?.adv;
    if (!a) {
      setAdvNotice("尚未读取到冒险存档状态", "warn");
      return;
    }
    const curZoneId = Number(a.zone?.id);
    const inMegaChapterZone = Number.isFinite(curZoneId) && curZoneId >= 9000000;
    if ((a.zone && !inMegaChapterZone) || a.event || a.tower || a.league || a.pending || a.paused) {
      setAdvNotice(chapterWaitMessage(a), "warn", 4000);
      return;
    }

    const entry = resolveChapterEntrySafe(s, item.entry.ch);
    if (!entry) {
      setAdvNotice("目标章节尚未解锁", "warn");
      return;
    }

    if (item.isRaid && item.zoneId != null) {
      if (inMegaChapterZone && curZoneId === item.zoneId) {
        setAdvNotice(`已在 ${item.shortName} 超级团体战中`, "ok");
        return;
      }
    } else if (!a.zone && a.chapter === entry.ch) {
      setAdvNotice(`当前已在「${entry.chapter}」`, "ok");
      return;
    }

    const steps = root.PCC?.pilotSteps;
    if (!steps || typeof steps.actions !== "function") {
      setAdvNotice("游戏地图控制接口未就绪", "bad");
      return;
    }

    if (!QOL.mutex.acquire(MUTEX_ADV_TRAVEL, 25000)) {
      setAdvNotice("其他自动化任务正在占用地图互斥锁，请稍后重试", "warn");
      return;
    }

    travelBusy = true;
    try {
      const dest =
        item.isRaid && item.zoneId != null
          ? { kind: "raid", ch: entry.ch, reg: entry.reg, zone: item.zoneId, chapter: entry.chapter, key: item.key }
          : entry;
      setAdvNotice(item.isRaid ? `正在进入 ${item.shortName} 团本…` : `正在前往 ${entry.chapter}…`, "info", 8000);

      const check = () => {
        if (!checkAliveOrTeardown() || !enabled) throw new Error("页内卡片已关闭");
        if (QOL.isPilotBusy()) throw new Error("挂机自动化接管，已取消切图");
        QOL.mutex.touch(MUTEX_ADV_TRAVEL, 25000);
      };
      const act = steps.actions(check, (msg) => {
        if (msg) setAdvNotice(msg, "info", 5000);
      });
      const leaving = inMegaChapterZone
        ? () => {
            const curA = QOL.readSave()?.adv;
            const zId = Number(curA?.zone?.id);
            return Boolean(
              curA &&
              !curA.event &&
              !curA.tower &&
              !curA.league &&
              !curA.pending &&
              !curA.paused &&
              (!curA.zone || (Number.isFinite(zId) && zId >= 9000000))
            );
          }
        : null;

      const ok = await act.travel(dest, false, false, leaving);
      if (ok) {
        setAdvNotice(item.isRaid ? `已进入 ${item.shortName} 超级团体战` : `已抵达 ${entry.chapter}`, "ok");
      }
      scheduleSync();
    } catch (err) {
      const msg = String((err && err.message) || err || "切图失败");
      setAdvNotice(msg, "bad", 4500);
    } finally {
      travelBusy = false;
      QOL.mutex.release(MUTEX_ADV_TRAVEL);
    }
  }

  async function waitForSelector(selector, timeoutMs = 1500) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() <= deadline) {
      if (isSupersededOrDead()) return null;
      const el = document.querySelector(selector);
      if (el && el.isConnected && el.getClientRects().length > 0) return el;
      await sleep(45);
    }
    return isSupersededOrDead() ? null : document.querySelector(selector);
  }

  async function navigateMapToItem(item, directGo) {
    if (!item || !item.entry) {
      setMapNotice("目标章节尚未解锁", "warn");
      return;
    }
    if (mapActionBusy) return;
    if (hasBlockingModal()) {
      setMapNotice("请先关闭游戏内弹窗", "warn");
      return;
    }

    if (directGo) {
      if (QOL.isPilotBusy()) {
        setMapNotice("挂机自动化运行中，暂不直接切图", "warn");
        return;
      }
      const s = QOL.readSave();
      const a = s?.adv;
      const curZoneId = Number(a?.zone?.id);
      const inMegaChapterZone = Number.isFinite(curZoneId) && curZoneId >= 9000000;
      if (a && ((a.zone && !inMegaChapterZone) || a.event || a.tower || a.league || a.pending || a.paused)) {
        setMapNotice(chapterWaitMessage(a), "warn", 3800);
        return;
      }
      if (!QOL.mutex.acquire(MUTEX_MAP_TRAVEL, 12000)) {
        setMapNotice("其他自动化正在操作地图，请稍后重试", "warn");
        return;
      }
    }

    mapActionBusy = true;
    try {
      const mapRoot = document.getElementById("map-root");
      if (!mapRoot) {
        setMapNotice("未找到世界地图容器", "warn");
        return;
      }
      const ch = item.entry.ch;
      const reg = item.entry.reg;
      const rowSel = `#map-root .mp-row[data-ch="${cssEscapeVal(String(ch))}"]`;

      // Step 1: Switch region tab if chapter row is not in current region view
      if (!document.querySelector(rowSel)) {
        const regSel = `#map-root .rg.open[data-rg="${cssEscapeVal(String(reg))}"]`;
        const regBtn = document.querySelector(regSel);
        if (!regBtn) {
          setMapNotice(`未找到已开放的地区入口 (${reg})`, "warn");
          return;
        }
        regBtn.click();
        await waitForSelector(rowSel, 1500);
      }

      // Step 2: Select chapter row (re-query fresh after a.UI.morph)
      const rowEl = document.querySelector(rowSel);
      if (!rowEl) {
        setMapNotice(`未找到章节「${item.entry.chapter}」`, "warn");
        return;
      }
      try {
        rowEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch (err) {
        // Ignore
      }
      const raidTabSel = '#map-root .mp-det [data-ch-tab="raid"]';
      const chTabSel = '#map-root .mp-det [data-ch-tab="chapter"]';
      const targetGoSel = item.isRaid && item.zoneId != null
        ? `#map-root .mp-go[data-zone="${cssEscapeVal(String(item.zoneId))}"]`
        : `#map-root .mp-go[data-go="${cssEscapeVal(String(ch))}"]`;

      const detVisible = () => {
        const d = document.querySelector("#map-root .mp-det");
        return Boolean(d && d.getClientRects().length > 0);
      };
      if (!rowEl.classList.contains("sel") || !detVisible()) {
        rowEl.click();
        await waitForSelector("#map-root .mp-det", 1200);
        await sleep(60);
      }

      // Step 3: Switch between raid / chapter tab inside .mp-det
      if (item.isRaid) {
        const raidTab = await waitForSelector(raidTabSel, 900);
        if (raidTab && !raidTab.classList.contains("on")) {
          raidTab.click();
          await waitForSelector(targetGoSel, 1000);
          await sleep(50);
        }
      } else {
        const chTab = document.querySelector(chTabSel);
        if (chTab && !chTab.classList.contains("on")) {
          chTab.click();
          await waitForSelector(targetGoSel, 900);
          await sleep(50);
        }
      }

      // Step 4: Scroll .mp-det into view & optionally click direct-go button
      const detEl = document.querySelector("#map-root .mp-det");
      if (detEl) {
        try {
          detEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        } catch (err) {
          // Ignore
        }
        if (mapHighlightedEl && mapHighlightedEl !== detEl) {
          mapHighlightedEl.style.outline = "";
          mapHighlightedEl.style.outlineOffset = "";
        }
        mapHighlightedEl = detEl;
        detEl.style.outline = "2px solid #fbbf24";
        detEl.style.outlineOffset = "2px";
        root.clearTimeout(mapHighlightTimer);
        mapHighlightTimer = root.setTimeout(() => {
          if (mapHighlightedEl) {
            mapHighlightedEl.style.outline = "";
            mapHighlightedEl.style.outlineOffset = "";
            mapHighlightedEl = null;
          }
        }, 1400);
      }

      if (directGo) {
        const goBtn = await waitForSelector(targetGoSel + ":not([disabled])", 1100);
        if (goBtn && !goBtn.disabled) {
          goBtn.click();
          setMapNotice(
            item.isRaid ? `正在进入 ${item.shortName} 超级团体战…` : `正在前往 ${item.entry.chapter}…`,
            "ok"
          );
        } else {
          setMapNotice("当前章节或团本入口暂不可点击（已定位详情）", "warn", 3600);
        }
      } else {
        setMapNotice(
          `已定位：${item.entry.chapter} · ${item.shortName}${item.isRaid ? "（超级团体战）" : ""}`,
          "ok",
          2400
        );
      }
    } finally {
      mapActionBusy = false;
      if (directGo) QOL.mutex.release(MUTEX_MAP_TRAVEL);
    }
  }

  // ---------------------------------------------------------------------------
  // 7. Legend / Raid Offline Predict & 500-Round Reroll Actions
  // ---------------------------------------------------------------------------
  function canRunOfflineZone(qz) {
    if (!qz || !qz.ok || qz.riddle) return false;
    if (qz.isMega) return Boolean(qz.mcap || qz.chroma >= 1);
    if (qz.elite && !(qz.chroma >= 1)) return false;
    return true;
  }

  function resolveOfflineMode(qz) {
    if (!qz || !qz.ok) return "auto";
    if (qz.isRaid) return "raid";
    if (qz.isMega) return "mega";
    return "legend";
  }

  async function handlePredictOnce() {
    const rr = QOL.offlineReroll;
    if (!rr || typeof rr.predictOnce !== "function") {
      setAdvNotice("离线预测模块未就绪", "bad");
      return;
    }
    if (rrPredictRunning) return;
    const raw = QOL.readRawSave();
    const qz = rr.quickZone ? rr.quickZone(raw) : { ok: false };
    if (!canRunOfflineZone(qz)) {
      setAdvNotice("当前阶段尚不可离线预测（需进入捕获阶段）", "warn");
      return;
    }
    const mode = resolveOfflineMode(qz);
    rrPredictRunning = true;
    rrPredictResult = null;
    rrPredictProgress = { elapsed: 0, max: 8 * 3600 * 1000, tries: 0, battles: 0 };
    lastAdvRrSig = "";
    renderAdventureAll();

    try {
      const res = await rr.predictOnce(mode, (prog) => {
        if (!checkAliveOrTeardown() || !enabled) return;
        rrPredictProgress = prog;
        lastAdvRrSig = "";
        updateOfflineStripLive();
      });
      if (!checkAliveOrTeardown() || !enabled) return;
      rrPredictResult = res;
    } catch (err) {
      rrPredictResult = { ok: false, kind: "error", message: String((err && err.message) || err) };
    } finally {
      rrPredictRunning = false;
      rrPredictProgress = null;
      lastAdvRrSig = "";
      if (checkAliveOrTeardown() && enabled) renderAdventureAll();
    }
  }

  function applyRerollTargetMin(rawMin) {
    const rr = QOL.offlineReroll;
    const st = rr?.getState ? rr.getState() : null;
    if (st?.runningOtherTab) return;

    const clampedMin = clampRerollTargetMin(rawMin, rrTargetMin || 30);
    rrTargetMin = clampedMin;
    if (advShadow) {
      const inp = advShadow.getElementById("adv-rr-min");
      if (inp && inp.value !== String(clampedMin)) inp.value = String(clampedMin);
    }
    updateRrPresetButtons();

    if (st?.running && typeof rr.updateTarget === "function") {
      const handleUpdateRes = (res) => {
        if (!checkAliveOrTeardown() || !enabled) return;
        if (res && res.ok === false) {
          setAdvNotice(res.message || "更新目标阈值失败", "warn");
        } else {
          const suffix = res?.aborted || res?.earlyCutoff || res?.rerolled ? "，已触发提前重刷" : "";
          setAdvNotice(`刷种目标已更新为 ≤ ${clampedMin}m${suffix}`, "info", 2400);
        }
        lastAdvRrSig = "";
        updateOfflineStripLive();
      };
      const res = rr.updateTarget(clampedMin);
      if (res && typeof res.then === "function") {
        res.then(handleUpdateRes, (err) => handleUpdateRes({ ok: false, message: String((err && err.message) || err) }));
      } else {
        handleUpdateRes(res);
      }
    }
  }

  function handleToggleReroll() {
    const rr = QOL.offlineReroll;
    if (!rr) return;
    const st = rr.getState ? rr.getState() : null;
    if (st?.running) {
      rr.stop("从页内快捷条停止");
      setAdvNotice("已停止 500 轮自动刷种", "info");
      lastAdvRrSig = "";
      renderAdventureAll();
      return;
    }
    if (st?.runningOtherTab) {
      const res = rr.takeOver?.();
      if (!res?.ok) setAdvNotice("接管失败：" + (res?.error || ""), "warn");
      else setAdvNotice("已接管 500 轮刷种任务", "ok");
      lastAdvRrSig = "";
      renderAdventureAll();
      return;
    }
    if (QOL.isPilotBusy()) {
      setAdvNotice("自动挂机运行中，请先暂停后再启动刷种", "warn");
      return;
    }
    const raw = QOL.readRawSave();
    const qz = rr.quickZone ? rr.quickZone(raw) : { ok: false };
    if (!canRunOfflineZone(qz)) {
      setAdvNotice("当前阶段尚不可刷种（需进入捕获阶段）", "warn");
      return;
    }
    const clampedMin = Math.max(1, Math.min(480, Math.round(Number(rrTargetMin) || 30)));
    rrTargetMin = clampedMin;
    const mode = resolveOfflineMode(qz);
    const res = rr.start(clampedMin, mode);
    if (!res?.ok) {
      const errMap = {
        offline_reroll_disabled: "离线刷种功能已在设置中关闭",
        already_running: "离线预测或刷种正在运行中",
        pilot_busy: "自动挂机运行中，请先暂停",
        running_in_other_tab: "另一个标签页正在刷种，可点击接管",
        storage_failed: "无法保存刷种进度"
      };
      setAdvNotice(res?.message || errMap[res?.error] || `启动失败 (${res?.error || "unknown"})`, "bad");
    } else {
      setAdvNotice(`已启动 500 轮刷种（目标 ≤ ${clampedMin}m）`, "ok");
    }
    lastAdvRrSig = "";
    renderAdventureAll();
  }

  // ---------------------------------------------------------------------------
  // 8. Shared Shadow DOM Styles (Dark-First + :root[data-theme="light"])
  // ---------------------------------------------------------------------------
  const SHARED_CSS = `
:host {
  all: initial;
  display: block;
  flex: 0 0 auto;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  margin: 6px 0;
  font-family: ${UI_FONT_FAMILY};
  color-scheme: dark;
  --bg: rgba(15, 23, 42, 0.92);
  --surface: rgba(30, 41, 59, 0.94);
  --surface-2: rgba(51, 65, 85, 0.72);
  --surface-hover: rgba(71, 85, 105, 0.85);
  --border: rgba(148, 163, 184, 0.22);
  --border-strong: rgba(148, 163, 184, 0.36);
  --text: #f1f5f9;
  --muted: #94a3b8;
  --accent: #f05a46;
  --ok: #34d399;
  --ok-bg: rgba(16, 185, 129, 0.14);
  --ok-bd: rgba(52, 211, 153, 0.42);
  --warn: #fbbf24;
  --warn-bg: rgba(245, 158, 11, 0.15);
  --warn-bd: rgba(251, 191, 36, 0.44);
  --bad: #fb7185;
  --bad-bg: rgba(244, 63, 94, 0.16);
  --bad-bd: rgba(251, 113, 133, 0.46);
  --info: #60a5fa;
  --info-bg: rgba(59, 130, 246, 0.16);
  --info-bd: rgba(96, 165, 250, 0.42);
  --gold: #fbbf24;
  --gold-bg: rgba(251, 191, 36, 0.18);
  --gold-bd: rgba(251, 191, 36, 0.52);
  --shadow: 0 6px 18px rgba(2, 6, 23, 0.34);
  color: var(--text);
  font-size: 13.5px;
  line-height: 1.4;
  -webkit-font-smoothing: antialiased;
}
:host([data-light]),
:host-context(:root[data-theme="light"]) {
  color-scheme: light;
  --bg: rgba(255, 255, 255, 0.96);
  --surface: #f8fafc;
  --surface-2: #f1f4f8;
  --surface-hover: #e2e8f0;
  --border: #e1e7f0;
  --border-strong: #cbd5e1;
  --text: #161e2e;
  --muted: #4a586e;
  --accent: #d94834;
  --ok: #15803d;
  --ok-bg: rgba(21, 128, 61, 0.10);
  --ok-bd: rgba(21, 128, 61, 0.34);
  --warn: #b45309;
  --warn-bg: rgba(180, 83, 9, 0.10);
  --warn-bd: rgba(180, 83, 9, 0.36);
  --bad: #dc2626;
  --bad-bg: rgba(220, 38, 38, 0.10);
  --bad-bd: rgba(220, 38, 38, 0.36);
  --info: #2563eb;
  --info-bg: rgba(37, 99, 235, 0.10);
  --info-bd: rgba(37, 99, 235, 0.34);
  --gold: #b45309;
  --gold-bg: rgba(217, 119, 6, 0.13);
  --gold-bd: rgba(180, 83, 9, 0.42);
  --shadow: 0 8px 22px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(15, 23, 42, 0.04);
}
:host([hidden]), :host-context(html.sleeping), [hidden] { display: none !important; }
*, *::before, *::after { box-sizing: border-box; }
button, input { font: inherit; color: inherit; }
button { cursor: pointer; }
button:disabled { opacity: 0.48; cursor: not-allowed; }
img { image-rendering: pixelated; }

.shell {
  width: 100%;
  max-width: 100%;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 13px;
  box-shadow: var(--shadow);
  backdrop-filter: blur(10px);
  overflow: hidden;
  font-variant-numeric: tabular-nums;
}

.row1 {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 9px;
  flex-wrap: wrap;
}
.row1-chips {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1 1 140px;
  min-width: 0;
  max-width: 100%;
}
.row1-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  flex: none;
  max-width: 100%;
}

.chip {
  appearance: none;
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
  min-height: 28px;
  padding: 4px 9px;
  border-radius: 11px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
  line-height: 1.3;
  text-align: left;
  white-space: normal;
  overflow-wrap: anywhere;
  min-width: 0;
  max-width: 100%;
  transition: background .14s, border-color .14s, transform .1s;
}
.chip:hover:not(:disabled) {
  background: var(--surface-hover);
  border-color: var(--info);
}
.chip:active:not(:disabled) { transform: scale(0.98); }
.chip.is-open { border-color: var(--gold); box-shadow: 0 0 0 1px var(--gold-bd); }
.chip.is-ok { background: var(--ok-bg); border-color: var(--ok-bd); color: var(--ok); }
.chip.is-warn { background: var(--warn-bg); border-color: var(--warn-bd); color: var(--warn); }
.chip.is-bad { background: var(--bad-bg); border-color: var(--bad-bd); color: var(--bad); }
.chip.is-gold { background: var(--gold-bg); border-color: var(--gold-bd); color: var(--gold); }
.chip.is-info { background: var(--info-bg); border-color: var(--info-bd); color: var(--info); }
.chip.is-urgent { box-shadow: 0 0 0 1.5px var(--gold); }
.chip.is-muted { opacity: 0.82; }
.chip img.ic { width: 18px; height: 18px; object-fit: contain; flex: none; }
.chip .sub { font-weight: 550; opacity: 0.9; font-size: 12.5px; }
.badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.3;
  background: var(--surface-2);
  color: var(--text);
  white-space: nowrap;
  flex: none;
}
.badge.hot { background: var(--bad-bg); color: var(--bad); }
.badge.gold { background: var(--gold-bg); color: var(--gold); }
.badge.ok { background: var(--ok-bg); color: var(--ok); }
.chip .chev { font-size: 12px; opacity: 0.8; margin-left: 2px; }

.btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 28px;
  padding: 3px 10px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.25;
  white-space: nowrap;
  transition: background .14s, border-color .14s;
}
.btn:hover:not(:disabled) { background: var(--surface-hover); }
.btn.primary { background: #2563eb; border-color: #2563eb; color: #fff; }
.btn.primary:hover:not(:disabled) { background: #1d4ed8; border-color: #1d4ed8; }
.btn.danger { background: var(--accent); border-color: var(--accent); color: #fff; }
.btn.danger:hover:not(:disabled) { filter: brightness(1.08); }
.btn.gold { background: var(--gold-bg); border-color: var(--gold-bd); color: var(--gold); }
.btn.ok { background: var(--ok-bg); border-color: var(--ok-bd); color: var(--ok); }
.btn.on { background: var(--info-bg); border-color: var(--info); color: var(--info); }
.btn.xs { min-height: 26px; padding: 2px 9px; font-size: 12.5px; }

.notice {
  display: inline-flex;
  align-items: center;
  max-width: min(240px, 100%);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  background: var(--info-bg);
  border: 1px solid var(--info-bd);
  color: var(--info);
}
.notice.ok { background: var(--ok-bg); border-color: var(--ok-bd); color: var(--ok); }
.notice.warn { background: var(--warn-bg); border-color: var(--warn-bd); color: var(--warn); }
.notice.bad { background: var(--bad-bg); border-color: var(--bad-bd); color: var(--bad); }

/* Shiny Drawer (capped height + internal scroll so #zone-panel below stays visible in 300px sidebar) */
.drawer {
  border-top: 1px solid var(--border);
  padding: 8px 9px 9px;
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 7px;
  max-height: min(340px, 44vh);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--border-strong) transparent;
}
.drawer::-webkit-scrollbar { width: 5px; }
.drawer::-webkit-scrollbar-track { background: transparent; }
.drawer::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 999px; }
.mile-tabs {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 124px), 1fr));
  gap: 5px;
}
.mile-tab {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 2px 5px;
  padding: 5px 8px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  font-size: 12.5px;
  font-weight: 650;
  line-height: 1.25;
  min-width: 0;
  transition: border-color .14s, background .14s;
}
.mile-tab:hover { border-color: var(--gold); }
.mile-tab.active {
  background: var(--gold-bg);
  border-color: var(--gold);
  color: var(--gold);
}
.mile-tab .mk { font-weight: 550; opacity: 0.85; font-size: 12px; }

.drawer-ctl {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}
.seg {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  max-width: 100%;
}
.seg-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  border-radius: 6px;
  padding: 3px 7px;
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
}
.seg-btn:hover { color: var(--text); }
.seg-btn.on {
  background: var(--bg);
  border-color: var(--border-strong);
  color: var(--text);
}
.seg-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ok);
  margin-left: 3px;
  vertical-align: middle;
}
.eat-group {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  max-width: 100%;
}
.meta-line {
  font-size: 12.5px;
  color: var(--muted);
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
}
.meta-line b { color: var(--text); }

.sp-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 155px), 1fr));
  gap: 6px;
}
.sp-card {
  appearance: none;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text);
  min-width: 0;
  max-width: 100%;
  transition: border-color .14s, transform .1s, background .14s;
}
.sp-card:hover { border-color: var(--gold); background: var(--surface-2); transform: translateY(-1px); }
.sp-card.is-ok { border-color: var(--ok-bd); }
.sp-card.is-no { border-color: var(--bad-bd); }
.sp-spr {
  width: 28px;
  height: 28px;
  object-fit: contain;
  flex: none;
}
.sp-info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
.sp-top { display: flex; align-items: center; justify-content: space-between; gap: 4px; }
.sp-name { font-size: 13px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sp-mark { font-size: 13px; font-weight: 900; flex: none; }
.sp-mark.ok { color: var(--ok); }
.sp-mark.no { color: var(--bad); }
.sp-bar {
  position: relative;
  height: 5px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: visible;
}
.sp-fill { height: 100%; border-radius: 999px; }
.sp-fill.ok { background: var(--ok); }
.sp-fill.no { background: var(--bad); }
.sp-lim {
  position: absolute;
  top: -2px;
  bottom: -2px;
  width: 2px;
  background: var(--gold);
  border-radius: 2px;
}
.sp-nums { font-size: 12px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.empty-note {
  padding: 9px 11px;
  border-radius: 9px;
  background: var(--surface-2);
  color: var(--muted);
  font-size: 13px;
  line-height: 1.45;
}

/* Context-Aware Legend / Raid Offline Strip */
.rr-strip {
  border-top: 1px solid var(--border);
  padding: 8px 10px;
  background: linear-gradient(90deg, var(--gold-bg), transparent 55%), var(--surface);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.rr-main {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
}
.rr-boss {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
}
.rr-boss img { width: 28px; height: 28px; object-fit: contain; flex: none; }
.rr-boss-name { font-size: 14.5px; font-weight: 800; color: var(--text); overflow-wrap: anywhere; }
.rr-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 750;
  background: var(--gold-bg);
  border: 1px solid var(--gold-bd);
  color: var(--gold);
  white-space: nowrap;
}
.rr-ctl {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  margin-left: auto;
  max-width: 100%;
}
.rr-input-wrap {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  color: var(--muted);
}
.rr-input {
  width: 52px;
  height: 27px;
  padding: 0 6px;
  border-radius: 7px;
  border: 1px solid var(--border-strong);
  background: var(--bg);
  color: var(--text);
  font-size: 13px;
  font-weight: 700;
  text-align: center;
  outline: none;
}
.rr-input:focus { border-color: var(--info); box-shadow: 0 0 0 2px var(--info-bg); }
.rr-hint { font-size: 12px; line-height: 1.4; color: var(--muted); overflow-wrap: anywhere; }
.rr-live {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  font-size: 13px;
  color: var(--muted);
}
.rr-live b { color: var(--text); }
.rr-live .ok { color: var(--ok); font-weight: 750; }
.rr-live .warn { color: var(--warn); font-weight: 750; }
.rr-live .bad { color: var(--bad); font-weight: 750; }
.prog {
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}
.prog-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--accent), var(--gold));
  transition: width .15s ease;
}

/* World Map Embed Strip */
.map-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 11px;
  flex-wrap: wrap;
}
.map-title {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  font-size: 15px;
  font-weight: 800;
  color: var(--text);
  min-width: 0;
}
.map-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 750;
  background: var(--info-bg);
  border: 1px solid var(--info-bd);
  color: var(--info);
  white-space: nowrap;
}
.map-pill.gold { background: var(--gold-bg); border-color: var(--gold-bd); color: var(--gold); }
.map-body {
  border-top: 1px solid var(--border);
  padding: 9px 11px 10px;
  background: var(--surface);
}
.map-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
.map-card {
  display: inline-flex;
  align-items: stretch;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  background: var(--bg);
  overflow: hidden;
  max-width: 100%;
  transition: border-color .14s;
}
.map-card:hover { border-color: var(--info); }
.map-card.is-pickup { border-color: var(--gold-bd); background: linear-gradient(90deg, var(--gold-bg), transparent 70%), var(--bg); }
.map-card.is-raid { border-color: var(--bad-bd); }
.map-card-main {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--text);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  text-align: left;
  flex: 1 1 auto;
  min-width: 0;
}
.map-card-main:hover { background: var(--surface-2); }
.map-card-main img { width: 22px; height: 22px; object-fit: contain; flex: none; }
.map-card-txt { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.map-card-top { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 750; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.map-card-sub { font-size: 12.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.map-card-go {
  appearance: none;
  border: 0;
  border-left: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--info);
  padding: 0 12px;
  font-size: 13px;
  font-weight: 750;
  white-space: nowrap;
  flex: none;
  transition: background .14s, color .14s;
}
.map-card-go:hover:not(:disabled) { background: var(--info); color: #fff; }
.map-card.is-pickup .map-card-go { color: var(--gold); }
.map-card.is-pickup .map-card-go:hover:not(:disabled) { background: var(--gold); color: #0f172a; }
:host([data-light]) .map-card.is-pickup .map-card-go:hover:not(:disabled),
:host-context(:root[data-theme="light"]) .map-card.is-pickup .map-card-go:hover:not(:disabled) { color: #ffffff; }
.map-card.is-raid .map-card-go { color: var(--bad); }
.map-card.is-raid .map-card-go:hover:not(:disabled) { background: var(--bad); color: #fff; }
`;

  // ---------------------------------------------------------------------------
  // 9. Mount & Skeleton Builders (#pcg-embed-adventure & #pcg-embed-map)
  // ---------------------------------------------------------------------------
  function syncThemeAttributes() {
    const light = isLightTheme();
    if (advHost && advHost.hasAttribute("data-light") !== light) {
      advHost.toggleAttribute("data-light", light);
    }
    if (mapHost && mapHost.hasAttribute("data-light") !== light) {
      mapHost.toggleAttribute("data-light", light);
    }
  }

  function setHostHidden(host, hidden) {
    if (host && host.hidden !== hidden) {
      host.hidden = hidden;
    }
  }

  function ensureAdventureHost() {
    if (!checkAliveOrTeardown() || !enabled) return false;
    const screenEl = document.getElementById("screen-adventure");
    const zonePanel = screenEl?.querySelector("#zone-panel");
    const expectedParent = zonePanel?.parentNode || null;
    if (!screenEl || !zonePanel || !expectedParent) return false;

    if (!advHost || !advShadow) {
      dedupeById(ADV_HOST_ID, null);
      dedupeById(RR_STRIP_ID, null);

      const host = document.createElement("div");
      host.id = ADV_HOST_ID;
      host.setAttribute("data-pcg-own", "1");
      stampNodeGen(host);
      host.hidden = !isScreenActive("screen-adventure") || isSleeping();
      const shadow = host.attachShadow({ mode: "open" });

      shadow.innerHTML =
        `<style>${SHARED_CSS}</style>` +
        `<div class="shell" id="adv-shell">` +
        `<div class="row1">` +
        `<div class="row1-chips" id="adv-row1-chips"></div>` +
        `<div class="row1-right">` +
        `<span class="notice" id="adv-notice" hidden></span>` +
        `<button type="button" class="btn xs" id="adv-fold-btn" data-act="toggle-fold" aria-expanded="${!advFolded}">${advFolded ? "展开" : "收起"}</button>` +
        `</div>` +
        `</div>` +
        `<div class="drawer" id="adv-shiny-drawer" hidden></div>` +
        `<div class="rr-strip" id="${RR_STRIP_ID}" hidden>` +
        `<div class="rr-main">` +
        `<div class="rr-boss" id="adv-rr-boss"></div>` +
        `<div class="rr-ctl">` +
        `<label class="rr-input-wrap">目标 ≤ <input type="number" class="rr-input" id="adv-rr-min" min="1" max="480" value="${rrTargetMin}"><span>m</span></label>` +
        `<button type="button" class="btn xs" data-act="rr-preset" data-min="15">15</button>` +
        `<button type="button" class="btn xs" data-act="rr-preset" data-min="30">30</button>` +
        `<button type="button" class="btn xs" data-act="rr-preset" data-min="60">60</button>` +
        `<button type="button" class="btn primary xs" id="adv-rr-pred-btn" data-act="rr-predict-once">单次 8h 预测</button>` +
        `<button type="button" class="btn gold xs" id="adv-rr-toggle-btn" data-act="rr-toggle" title="${RR_HINT_TITLE}">启动 500 轮刷种</button>` +
        `</div>` +
        `</div>` +
        `<div class="rr-hint">首领投球按 bossN 固定序列，刷种仅重随战斗。</div>` +
        `<div class="rr-live" id="adv-rr-live" hidden></div>` +
        `<div class="prog" id="adv-rr-prog" hidden><div class="prog-fill" id="adv-rr-prog-fill"></div></div>` +
        `</div>` +
        `</div>`;

      wireAdventureEvents(shadow);
      advHost = host;
      advShadow = shadow;
      lastAdvRow1Sig = "";
      lastAdvDrawerSig = "";
      lastAdvRrSig = "";
      lastAdvRrBossSig = "";
      lastAdvRrLiveHtml = "";
      lastFoldedRrSig = "";
    }

    dedupeAllHosts();

    // Mount strictly OUTSIDE #bag-panel and #zone-panel as direct sibling BEFORE #zone-panel inside .zone-panel.
    // Never touch DOM when already connected in the right parent right before zonePanel.
    if (!advHost.isConnected || advHost.parentNode !== expectedParent || advHost.nextElementSibling !== zonePanel) {
      zonePanel.before(advHost);
    }

    syncThemeAttributes();
    wireZoneObserver(zonePanel);
    wireAdvScreenObserver(screenEl);
    return true;
  }

  function ensureMapHost() {
    if (!checkAliveOrTeardown() || !enabled) return false;
    const screenEl = document.getElementById("screen-map");
    const mapRoot = screenEl?.querySelector("#map-root");
    const expectedParent = mapRoot?.parentNode || null;
    if (!screenEl || !mapRoot || !expectedParent) return false;

    if (!mapHost || !mapShadow) {
      dedupeById(MAP_HOST_ID, null);

      const host = document.createElement("div");
      host.id = MAP_HOST_ID;
      host.setAttribute("data-pcg-own", "1");
      stampNodeGen(host);
      host.hidden = !isScreenActive("screen-map") || isSleeping();
      const shadow = host.attachShadow({ mode: "open" });

      shadow.innerHTML =
        `<style>${SHARED_CSS}</style>` +
        `<div class="shell" id="map-shell">` +
        `<div class="map-head">` +
        `<div class="map-title"><span>💎 就绪超级石速览</span><span class="map-pill gold" id="map-ready-count">0 颗就绪</span><span class="map-pill" id="map-slot-rem" hidden></span></div>` +
        `<div class="row1-right">` +
        `<span class="notice" id="map-notice" hidden></span>` +
        `<button type="button" class="btn xs" id="map-fold-btn" data-act="map-toggle-fold" aria-expanded="${!mapFolded}">${mapFolded ? "展开" : "收起"}</button>` +
        `</div>` +
        `</div>` +
        `<div class="map-body" id="map-body" ${mapFolded ? "hidden" : ""}></div>` +
        `</div>`;

      wireMapEvents(shadow);
      mapHost = host;
      mapShadow = shadow;
      lastMapSig = "";
    }

    dedupeAllHosts();

    // Mount strictly OUTSIDE #map-root as direct sibling BEFORE #map-root inside #screen-map
    // so a.UI.morph(#map-root, ...) NEVER deletes or re-triggers our host.
    if (!mapHost.isConnected || mapHost.parentNode !== expectedParent || mapHost.nextElementSibling !== mapRoot) {
      mapRoot.before(mapHost);
    }

    syncThemeAttributes();
    wireMapScreenObserver(screenEl);
    return true;
  }

  function attachImgFallback(shadow) {
    shadow.addEventListener("error", (ev) => {
      const img = ev.target;
      if (!img || img.tagName !== "IMG") return;
      const fb = img.dataset?.fallback;
      if (fb && img.src !== fb) {
        img.dataset.fallback = "";
        img.src = fb;
      }
    }, true);
  }

  function wireAdventureEvents(shadow) {
    attachImgFallback(shadow);
    shadow.addEventListener("click", (ev) => {
      if (!checkAliveOrTeardown()) return;
      const btn = ev.target?.closest?.("[data-act]");
      if (!btn || btn.disabled) return;
      ev.stopPropagation();
      const act = btn.dataset.act;

      if (act === "toggle-fold") {
        advFolded = !advFolded;
        writeFoldPref(ADV_FOLD_KEY, advFolded);
        const foldBtn = shadow.getElementById("adv-fold-btn");
        if (foldBtn) {
          foldBtn.textContent = advFolded ? "展开" : "收起";
          foldBtn.setAttribute("aria-expanded", String(!advFolded));
        }
        lastAdvRow1Sig = "";
        lastAdvDrawerSig = "";
        lastAdvRrSig = "";
        renderAdventureAll();
        return;
      }

      if (act === "toggle-shiny-drawer") {
        if (advFolded) {
          advFolded = false;
          writeFoldPref(ADV_FOLD_KEY, false);
          const foldBtn = shadow.getElementById("adv-fold-btn");
          if (foldBtn) {
            foldBtn.textContent = "收起";
            foldBtn.setAttribute("aria-expanded", "true");
          }
          shinyDrawerOpen = true;
        } else {
          shinyDrawerOpen = !shinyDrawerOpen;
        }
        lastAdvRow1Sig = "";
        lastAdvDrawerSig = "";
        lastAdvRrSig = "";
        renderAdventureAll();
        return;
      }

      if (act === "select-shiny-idx") {
        const idx = Number(btn.dataset.idx);
        if (Number.isInteger(idx) && idx >= 0 && idx < 5) {
          selectedMilestoneIdx = idx;
          lastAdvDrawerSig = "";
          renderAdventureAll();
        }
        return;
      }

      if (act === "set-berry-preview") {
        const mode = btn.dataset.mode;
        if (mode === "golden" || mode === "razz" || mode === "none") {
          berryPreviewMode = mode;
          lastAdvDrawerSig = "";
          renderAdventureAll();
        }
        return;
      }

      if (act === "quick-eat") {
        const key = btn.dataset.key;
        if (key) quickEatBerry(key);
        return;
      }

      if (act === "highlight-zone-species") {
        const id = Number(btn.dataset.id);
        if (Number.isInteger(id) && id > 0) pulseZoneSpecies(id);
        return;
      }

      if (act === "adv-mega-go") {
        const key = btn.dataset.key;
        const item = key ? lastAdvMegaLookup.get(key) : null;
        if (item) travelFromAdventure(item);
        return;
      }

      if (act === "rr-preset") {
        applyRerollTargetMin(btn.dataset.min);
        return;
      }

      if (act === "rr-predict-once") {
        handlePredictOnce();
        return;
      }

      if (act === "rr-toggle") {
        handleToggleReroll();
      }
    });

    const minInput = shadow.getElementById("adv-rr-min");
    if (minInput) {
      minInput.addEventListener("keydown", (ev) => {
        ev.stopPropagation();
        if (ev.key === "Enter") {
          ev.preventDefault();
          minInput.blur();
        }
      });
      minInput.addEventListener("input", () => {
        const n = Number(minInput.value);
        if (Number.isFinite(n) && n >= 1) {
          rrTargetMin = Math.max(1, Math.min(480, Math.round(n)));
          updateRrPresetButtons();
        }
      });
      minInput.addEventListener("change", () => {
        applyRerollTargetMin(minInput.value);
      });
      minInput.addEventListener("blur", () => {
        const n = clampRerollTargetMin(minInput.value, rrTargetMin || 30);
        rrTargetMin = n;
        minInput.value = String(n);
        updateRrPresetButtons();
        const rr = QOL.offlineReroll;
        const st = rr?.getState ? rr.getState() : null;
        if (st?.running && Math.round(Number(st.targetMin) || 0) !== n) {
          applyRerollTargetMin(n);
        }
      });
    }
  }

  function wireMapEvents(shadow) {
    attachImgFallback(shadow);
    shadow.addEventListener("click", (ev) => {
      if (!checkAliveOrTeardown()) return;
      const btn = ev.target?.closest?.("[data-act]");
      if (!btn || btn.disabled) return;
      ev.stopPropagation();
      const act = btn.dataset.act;

      if (act === "map-toggle-fold") {
        mapFolded = !mapFolded;
        writeFoldPref(MAP_FOLD_KEY, mapFolded);
        const foldBtn = shadow.getElementById("map-fold-btn");
        if (foldBtn) {
          foldBtn.textContent = mapFolded ? "展开" : "收起";
          foldBtn.setAttribute("aria-expanded", String(!mapFolded));
        }
        const body = shadow.getElementById("map-body");
        if (body) body.hidden = mapFolded;
        if (!mapFolded) {
          lastMapSig = "";
          renderMapAll();
        }
        return;
      }

      if (act === "map-mega-inspect" || act === "map-mega-go") {
        const key = btn.dataset.key;
        const item = key ? lastMapMegaLookup.get(key) : null;
        if (item) navigateMapToItem(item, act === "map-mega-go");
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 10. Renderers (Fingerprinted, Zero Flicker, Preserves Focus)
  // ---------------------------------------------------------------------------
  function renderAdvNotice() {
    if (!advShadow) return;
    const el = advShadow.getElementById("adv-notice");
    if (!el) return;
    if (!advNotice.text || Date.now() >= advNotice.until) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.className = "notice " + (advNotice.tone || "info");
    el.textContent = advNotice.text;
    el.title = advNotice.text;
  }

  function renderMapNotice() {
    if (!mapShadow) return;
    const el = mapShadow.getElementById("map-notice");
    if (!el) return;
    if (!mapNotice.text || Date.now() >= mapNotice.until) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.className = "notice " + (mapNotice.tone || "info");
    el.textContent = mapNotice.text;
    el.title = mapNotice.text;
  }

  function updateRrPresetButtons(disabled) {
    if (!advShadow) return;
    for (const btn of advShadow.querySelectorAll('[data-act="rr-preset"]')) {
      btn.classList.toggle("on", Number(btn.dataset.min) === rrTargetMin);
      if (typeof disabled === "boolean") {
        btn.disabled = disabled;
      }
    }
  }

  function buildAdvMegaChipHtml(item, isCurrent) {
    const itemIc = itemSpriteUrl(item.key);
    const monIc = spriteUrl(item.megaId, item.m.normalOwned && !item.m.shinyOwned);
    const icUrl = itemIc || monIc;
    const fbAttr = itemIc && monIc ? ` data-fallback="${esc(monIc)}"` : "";
    const imgHtml = icUrl ? `<img class="ic" src="${esc(icUrl)}"${fbAttr} alt="">` : "";
    let cls = "chip";
    if (item.pendingPickup) cls += " is-gold";
    else if (item.isRaid) cls += " is-bad";
    else if (isCurrent && !item.windowOpenNow) cls += " is-muted";
    else if (isCurrent) cls += " is-info";

    let labelHtml = "";
    if (isCurrent) {
      const condNote = !item.windowOpenNow && !item.pendingPickup && item.m.when
        ? ` <span class="badge">${esc(WHEN_ZH[item.m.when] || item.m.when)}</span>`
        : "";
      const raidBadge = item.isRaid
        ? `<span class="badge hot">团本剩${esc(fmtRemainingMin(item.windowRemainingMin ?? 0))}</span>`
        : "";
      labelHtml =
        `${imgHtml}` +
        `<span>本图 ${esc(item.shortName)}</span>` +
        `<span class="sub">${esc(item.exactText)}</span>` +
        `${raidBadge}${condNote}`;
    } else if (item.pendingPickup) {
      labelHtml = `${imgHtml}<span class="badge gold">⚡ 待拾取</span><span>${esc(item.shortName)}</span>`;
    } else if (item.isRaid) {
      const remTxt = item.windowRemainingMin != null ? `团本剩${fmtRemainingMin(item.windowRemainingMin)}` : "团本开放";
      labelHtml =
        `${imgHtml}` +
        `<span class="badge hot">⛈ ${esc(remTxt)}</span>` +
        `<span>${esc(item.shortName)}</span>` +
        `<span class="sub">${esc(item.compactRollText)}</span>`;
    } else {
      const prefix = item.category === "spot" ? "✦ " : "";
      const remNote = item.windowRemainingMin != null ? ` · ${fmtRemainingMin(item.windowRemainingMin)}` : "";
      labelHtml =
        `${imgHtml}` +
        `<span>${prefix}${esc(item.shortName)}</span>` +
        `<span class="sub">${esc(item.compactRollText)}${esc(remNote)}</span>`;
    }

    const tipParts = [
      `${item.stoneName} (${item.exactText})`,
      item.entry ? `位置：${item.entry.chapter}` : "",
      item.m.routeZh ? `路线：${item.m.routeZh}` : "",
      item.blockedReason ? `提示：${item.blockedReason}` : "",
      item.isRaid ? "点击安全进入超级团体战" : (isCurrent ? "当前章节超级石（点击校验/进入）" : "点击安全前往该章节")
    ].filter(Boolean);

    return `<button type="button" class="${cls}" data-act="adv-mega-go" data-key="${esc(item.key)}" title="${esc(tipParts.join("\n"))}">${labelHtml}</button>`;
  }

  function readOfflineSummaryInfo() {
    const rr = QOL.offlineReroll;
    const raw = QOL.readRawSave();
    const qz = raw && rr?.quickZone ? rr.quickZone(raw) : { ok: false };
    const st = rr?.getState ? rr.getState() : { running: false, runningOtherTab: false, count: 0, maxRounds: 500 };
    return {
      ok: Boolean(qz && qz.ok),
      running: Boolean(st && st.running),
      runningOtherTab: Boolean(st && st.runningOtherTab),
      count: Number(st?.count) || 0,
      maxRounds: Number(st?.maxRounds) || 500
    };
  }

  function renderAdventureRow1(shiny, mega, offlineInfo) {
    if (!advShadow) return;
    const container = advShadow.getElementById("adv-row1-chips");
    if (!container) return;

    const foldBtn = advShadow.getElementById("adv-fold-btn");
    if (foldBtn) {
      const wantTxt = advFolded ? "展开" : "收起";
      if (foldBtn.textContent !== wantTxt) foldBtn.textContent = wantTxt;
      const wantExp = String(!advFolded);
      if (foldBtn.getAttribute("aria-expanded") !== wantExp) foldBtn.setAttribute("aria-expanded", wantExp);
    }

    lastAdvMegaLookup = new Map();
    for (const x of mega.currentChapterItems) lastAdvMegaLookup.set(x.key, x);
    for (const x of mega.top3Ready) lastAdvMegaLookup.set(x.key, x);

    const shinySig = shiny.ok
      ? `ok:${shiny.first.dist}:${shiny.first.k}:${shiny.liveOk}/${shiny.liveTotal}:${shiny.shinyBuff.active ? 1 : 0}:${shiny.captureBuff.key}:${shinyDrawerOpen ? 1 : 0}`
      : `no:${shiny.reason}`;
    const offSig = offlineInfo?.ok
      ? `off:${offlineInfo.running ? offlineInfo.count + "/" + offlineInfo.maxRounds : rrPredictRunning ? "pred" : "idle"}`
      : "off:0";
    const megaSig = advFolded
      ? `rc:${mega.readyItems.length}:${mega.currentChapterItems[0]?.shortName || ""}`
      : [
          ...mega.currentChapterItems.map((x) => `c:${x.key}:${x.exactText}:${x.windowOpenNow ? 1 : 0}:${x.windowRemainingMin}`),
          ...mega.top3Ready.map((x) => `r:${x.key}:${x.compactRollText}:${x.pendingPickup ? 1 : 0}:${x.windowRemainingMin}`)
        ].join("|");
    const sig = `${advFolded ? "F" : "E"}|${shinySig}|${offSig}|${megaSig}`;
    if (sig === lastAdvRow1Sig) return;
    lastAdvRow1Sig = sig;

    const chips = [];

    if (advFolded) {
      // Crisp 1-line collapsed summary header for 300px sidebar
      if (shiny.ok) {
        const f = shiny.first;
        let sCls = "chip";
        if (shiny.liveTotal > 0) {
          if (shiny.liveOk === shiny.liveTotal) sCls += " is-ok";
          else if (shiny.liveOk > 0) sCls += " is-warn";
          else sCls += " is-bad";
        } else {
          sCls += " is-gold";
        }
        if (f.dist <= 10) sCls += " is-urgent";
        const compactRoute = shiny.liveTotal > 0
          ? `${shiny.liveOk}/${shiny.liveTotal}可捕`
          : `槛${fmtPct(f.limit)}`;
        chips.push(
          `<button type="button" class="${sCls}" data-act="toggle-shiny-drawer" title="点击展开路闪详情与本图可捕分析">` +
          `<span>✦ 路闪 +${f.dist}战 <span class="sub">· ${esc(compactRoute)}</span></span>` +
          `</button>`
        );
      } else {
        chips.push(
          `<button type="button" class="chip is-muted" data-act="toggle-fold" title="点击展开路闪与离线模拟面板。${RR_HINT_TITLE}"><span>✦ 路闪 / 离线模拟</span></button>`
        );
      }

      if (offlineInfo?.ok) {
        const maxRounds = Math.max(1, Number(offlineInfo.maxRounds) || 500);
        const curRound = Math.min((Number(offlineInfo.count) || 0) + 1, maxRounds);
        const offLabel = offlineInfo.running
          ? `🔄 刷种 ${curRound}/${maxRounds}`
          : rrPredictRunning
            ? "⏳ 预测中"
            : "⏱ 离线模拟";
        const offCls = offlineInfo.running ? "chip is-gold" : "chip is-info";
        chips.push(
          `<button type="button" class="${offCls}" data-act="toggle-fold" title="点击展开离线预测与 500 轮刷种。${RR_HINT_TITLE}">${esc(offLabel)}</button>`
        );
      } else if (mega.readyItems.length > 0) {
        chips.push(
          `<button type="button" class="chip is-gold" data-act="toggle-fold" title="点击展开超级石速览与快速前往">💎 ${mega.readyItems.length} 颗就绪</button>`
        );
      } else if (mega.currentChapterItems.length > 0) {
        chips.push(
          `<button type="button" class="chip is-info" data-act="toggle-fold" title="点击展开当前章节超级石详情">💎 ${esc(mega.currentChapterItems[0].shortName)}</button>`
        );
      }

      container.innerHTML = chips.join("");
      return;
    }

    // Expanded view: full Wild Shiny chip + current chapter & Top 3 ready Mega Stone chips
    if (shiny.ok) {
      const f = shiny.first;
      let sCls = "chip";
      if (shiny.liveTotal > 0) {
        if (shiny.liveOk === shiny.liveTotal) sCls += " is-ok";
        else if (shiny.liveOk > 0) sCls += " is-warn";
        else sCls += " is-bad";
      } else {
        sCls += " is-gold";
      }
      if (f.dist <= 10) sCls += " is-urgent";
      if (shinyDrawerOpen) sCls += " is-open";

      const routeTxt = shiny.liveTotal > 0
        ? `本图 ${shiny.liveOk}/${shiny.liveTotal} 可捕`
        : `门槛 ${fmtPct(f.limit)}`;
      const starfBadge = shiny.shinyBuff.active ? `<span class="badge gold">星桃×2</span>` : "";
      const capBadge = shiny.captureBuff.active
        ? `<span class="badge ok">${shiny.captureBuff.key === "golden-razz-berry" ? "金蔓×1.5" : "蔓莓×1.25"}</span>`
        : "";
      const chev = `<span class="chev">${shinyDrawerOpen ? "▴" : "▾"}</span>`;

      chips.push(
        `<button type="button" class="${sCls}" data-act="toggle-shiny-drawer" title="点击展开/收起路闪详情与本图可捕分析">` +
        `<span>✦ 路闪 +${f.dist}战 <span class="sub">(#${f.k})</span> · ${esc(routeTxt)}</span>` +
        `${starfBadge}${capBadge}${chev}` +
        `</button>`
      );
    } else {
      chips.push(
        `<span class="chip is-muted"><span>✦ 路闪：${esc(shiny.reason || "等待存档")}</span></span>`
      );
    }

    for (const curItem of mega.currentChapterItems) {
      chips.push(buildAdvMegaChipHtml(curItem, true));
    }
    for (const readyItem of mega.top3Ready) {
      chips.push(buildAdvMegaChipHtml(readyItem, false));
    }
    if (!mega.currentChapterItems.length && !mega.top3Ready.length && mega.ok) {
      const sb = mega.standby;
      const sbTxt = sb && sb.within24h && sb.inMin != null
        ? `💎 暂无就绪石 · 下个窗口 ${fmtRemainingMin(sb.inMin)}后`
        : "💎 当前暂无就绪超级石";
      chips.push(`<span class="chip is-muted">${esc(sbTxt)}</span>`);
    }

    container.innerHTML = chips.join("");
  }

  function renderAdventureShinyDrawer(shiny) {
    if (!advShadow) return;
    const drawer = advShadow.getElementById("adv-shiny-drawer");
    if (!drawer) return;

    if (advFolded || !shinyDrawerOpen || !shiny.ok) {
      drawer.hidden = true;
      lastAdvDrawerSig = "";
      return;
    }
    drawer.hidden = false;

    const sig = [
      shiny.start,
      shiny.regKey,
      shiny.selectedIdx,
      shiny.effectivePreviewKey,
      shiny.shinyBuff.active ? Math.ceil(shiny.shinyBuff.remMs / 60000) : 0,
      shiny.captureBuff.key,
      shiny.captureBuff.active ? Math.ceil(shiny.captureBuff.remMs / 60000) : 0,
      shiny.goldenStock,
      shiny.starfStock,
      shiny.drawerRows.map((r) => `${r.id}:${r.ok ? 1 : 0}`).join(",")
    ].join("|");

    if (sig === lastAdvDrawerSig) return;
    lastAdvDrawerSig = sig;

    const mileHtml = shiny.milestones
      .map((m, idx) => {
        const active = idx === shiny.selectedIdx ? " active" : "";
        return (
          `<button type="button" class="mile-tab${active}" data-act="select-shiny-idx" data-idx="${idx}">` +
          `<span>第${idx + 1}闪 +${m.dist}战</span>` +
          `<span class="mk">#${m.k} · 槛${fmtPct(m.limit)}</span>` +
          `</button>`
        );
      })
      .join("");

    const curCapKey = shiny.captureBuff.active ? shiny.captureBuff.key : "";
    const pKey = shiny.effectivePreviewKey;
    const dotOf = (isLive) => (isLive ? `<span class="seg-dot" title="游戏内当前生效"></span>` : "");

    const previewSegHtml =
      `<div class="seg" role="group" aria-label="捕捉树果预览">` +
      `<button type="button" class="seg-btn${pKey === "golden" ? " on" : ""}" data-act="set-berry-preview" data-mode="golden">金蔓莓 ×1.5${dotOf(curCapKey === "golden-razz-berry")}</button>` +
      `<button type="button" class="seg-btn${pKey === "razz" ? " on" : ""}" data-act="set-berry-preview" data-mode="razz">蔓莓 ×1.25${dotOf(curCapKey === "razz-berry")}</button>` +
      `<button type="button" class="seg-btn${pKey === "none" ? " on" : ""}" data-act="set-berry-preview" data-mode="none">无 ×1.0${dotOf(!curCapKey)}</button>` +
      `</div>`;

    const goldenRem = curCapKey === "golden-razz-berry" ? ` · 剩${fmtRemainingMin(Math.ceil(shiny.captureBuff.remMs / 60000))}` : "";
    const starfRem = shiny.shinyBuff.active ? ` · 剩${fmtRemainingMin(Math.ceil(shiny.shinyBuff.remMs / 60000))}` : "";
    const eatHtml =
      `<div class="eat-group">` +
      `<button type="button" class="btn gold xs" data-act="quick-eat" data-key="golden-razz-berry"${shiny.goldenStock <= 0 ? " disabled" : ""} title="点击消耗品栏使用 1 颗金色蔓莓果">🍓 吃金蔓莓 (×${shiny.goldenStock}${goldenRem})</button>` +
      `<button type="button" class="btn ok xs" data-act="quick-eat" data-key="starf-berry"${shiny.starfStock <= 0 ? " disabled" : ""} title="点击消耗品栏使用 1 颗星桃果">⭐ 吃星桃果 (×${shiny.starfStock}${starfRem})</button>` +
      `</div>`;

    const sel = shiny.selected;
    const minBaseTxt = shiny.impossible
      ? `<b style="color:var(--bad)">常规无法达到</b>`
      : `最低基础捕获值 <b>${shiny.minBase}</b>`;
    const metaHtml =
      `<div class="meta-line">` +
      `<span>序号 <b>#${sel.k}</b>（+${sel.dist} 战）</span>` +
      `<span>捕捉门槛 <b>${fmtPct(sel.limit)}</b></span>` +
      `<span>${minBaseTxt}</span>` +
      (shiny.drawerTotal > 0 ? `<span>本图预览：<b>${shiny.drawerOk}/${shiny.drawerTotal}</b> 可捕（点击卡片定位图鉴格）</span>` : "") +
      `</div>`;

    let speciesHtml = "";
    if (!shiny.drawerRows.length) {
      speciesHtml = `<div class="empty-note">当前节点暂无野生宝可梦列表（进入草丛/道路出没节点后，将自动列出本图全部物种的精确可捕判定）。</div>`;
    } else {
      const limPct = Math.min(100, Math.max(0, sel.limit * 100)).toFixed(2);
      speciesHtml =
        `<div class="sp-grid">` +
        shiny.drawerRows
          .map((r) => {
            const fillPct = Math.min(100, Math.max(0, r.prob * 100)).toFixed(2);
            const sprShiny = spriteUrl(r.id, true);
            const sprNorm = spriteUrl(r.id, false);
            return (
              `<button type="button" class="sp-card ${r.ok ? "is-ok" : "is-no"}" data-act="highlight-zone-species" data-id="${r.id}" title="点击高亮本图列表中的 ${esc(r.name)}">` +
              `<img class="sp-spr" src="${esc(sprShiny)}" data-fallback="${esc(sprNorm)}" alt="">` +
              `<div class="sp-info">` +
              `<div class="sp-top"><span class="sp-name">${esc(r.name)}</span><span class="sp-mark ${r.ok ? "ok" : "no"}">${r.ok ? "✓" : "✗"}</span></div>` +
              `<div class="sp-bar"><div class="sp-fill ${r.ok ? "ok" : "no"}" style="width:${fillPct}%"></div><div class="sp-lim" style="left:${limPct}%"></div></div>` +
              `<div class="sp-nums">${r.known ? esc(fmtPct(r.prob)) : "未知"} / 槛${esc(fmtPct(sel.limit))}</div>` +
              `</div>` +
              `</button>`
            );
          })
          .join("") +
        `</div>`;
    }

    drawer.innerHTML =
      `<div class="mile-tabs">${mileHtml}</div>` +
      `<div class="drawer-ctl">${previewSegHtml}${eatHtml}</div>` +
      `${metaHtml}${speciesHtml}`;
  }

  function updateOfflineStripLive() {
    if (!advShadow) return;
    const strip = advShadow.getElementById("adv-rr-strip");
    if (!strip) return;

    const rr = QOL.offlineReroll;
    const raw = QOL.readRawSave();
    const qz = raw && rr?.quickZone ? rr.quickZone(raw) : { ok: false };
    const st = rr?.getState ? rr.getState() : { running: false, runningOtherTab: false, simRunning: false, count: 0, maxRounds: 500 };

    syncRrLiveTimer(Boolean(st && (st.running || st.runningOtherTab)));

    if (advFolded || !qz || !qz.ok) {
      strip.hidden = true;
      lastAdvRrSig = "";
      return;
    }

    // Reset stale single-predict result when moving to a different zone
    const zKey = String(qz.zoneId ?? qz.foeId ?? "");
    if (zKey !== rrLastZoneId) {
      rrLastZoneId = zKey;
      rrPredictResult = null;
      lastAdvRrSig = "";
      lastAdvRrBossSig = "";
      lastAdvRrLiveHtml = "";
    }

    strip.hidden = false;

    const runnable = canRunOfflineZone(qz);
    const hasSimProg = Boolean(st.running && st.simRunning && st.progress && Number(st.progress.max) > 0);
    const activeProg = rrPredictRunning ? rrPredictProgress : (hasSimProg ? st.progress : null);
    const progPct = activeProg && activeProg.max > 0
      ? Math.min(100, Math.max(0, (Number(activeProg.elapsed) / Number(activeProg.max)) * 100))
      : 0;
    const disableTargetCtl = Boolean(st.runningOtherTab || (!runnable && !st.running));

    const sig = [
      zKey,
      qz.foeId,
      qz.chroma || 0,
      qz.riddle ? 1 : 0,
      qz.elite ? 1 : 0,
      qz.mcap ? 1 : 0,
      runnable ? 1 : 0,
      disableTargetCtl ? 1 : 0,
      rrPredictRunning ? 1 : 0,
      rrPredictResult ? `${rrPredictResult.kind}:${rrPredictResult.elapsed || 0}:${rrPredictResult.cutoffMs || 0}:${rrPredictResult.message || ""}` : "",
      st.running ? 1 : 0,
      st.runningOtherTab ? 1 : 0,
      st.simRunning ? 1 : 0,
      st.count || 0,
      st.maxRounds || 500,
      st.targetMin || 0,
      st.phase || "",
      st.best ? st.best.elapsed : "",
      st.last ? `${st.last.kind || ""}:${st.last.cutoffMs || 0}` : "",
      st.result ? st.result.elapsed : "",
      st.stopped || "",
      activeProg ? `${fmtSimMin(activeProg.elapsed)}/${fmtSimMin(activeProg.max)}` : "",
      Math.round(progPct)
    ].join("|");

    if (sig === lastAdvRrSig) return;
    lastAdvRrSig = sig;

    // 1. Boss header (rebuild only when boss identity/labels change)
    const bossEl = advShadow.getElementById("adv-rr-boss");
    const bossName = (qz.foeName && !/^#\d+$/.test(String(qz.foeName)))
      ? String(qz.foeName)
      : (qz.foeId != null ? speciesName(qz.foeId) : "目标");
    const bossSig = `${qz.foeId}|${qz.chroma || 0}|${qz.isRaid ? 1 : 0}|${qz.isMega ? 1 : 0}|${bossName}`;
    if (bossEl && bossSig !== lastAdvRrBossSig) {
      lastAdvRrBossSig = bossSig;
      const spr = spriteUrl(qz.foeId, Boolean(qz.chroma >= 1));
      const zoneLabel = qz.isRaid
        ? "每日团队战"
        : qz.isMega
          ? (qz.chroma >= 1 ? "超级团本 · 异色" : "超级团本")
          : (qz.chroma >= 1 ? "传说区 · 异色" : "传说区");
      bossEl.innerHTML =
        (spr ? `<img src="${esc(spr)}" alt="">` : "") +
        `<span class="rr-boss-name">${esc(bossName)}</span>` +
        `<span class="rr-tag">${esc(zoneLabel)}</span>`;
    }

    // 2. Sync target input & preset buttons (enabled while running for live threshold tuning; disabled in runningOtherTab)
    const minInp = advShadow.getElementById("adv-rr-min");
    if (minInp) {
      minInp.disabled = disableTargetCtl;
      if (advShadow.activeElement !== minInp) {
        if (st.running && st.targetMin) {
          rrTargetMin = clampRerollTargetMin(st.targetMin, rrTargetMin || 30);
        }
        if (minInp.value !== String(rrTargetMin)) {
          minInp.value = String(rrTargetMin);
        }
      }
    }
    updateRrPresetButtons(disableTargetCtl);

    // 3. Action buttons
    const predBtn = advShadow.getElementById("adv-rr-pred-btn");
    if (predBtn) {
      predBtn.disabled = Boolean(!runnable || rrPredictRunning || st.running || st.simRunning);
      predBtn.textContent = rrPredictRunning ? "预测中…" : "单次 8h 预测";
    }
    const togBtn = advShadow.getElementById("adv-rr-toggle-btn");
    if (togBtn) {
      if (st.running) {
        togBtn.disabled = false;
        togBtn.className = "btn danger xs";
        togBtn.textContent = "停止刷种";
      } else if (st.runningOtherTab) {
        togBtn.disabled = false;
        togBtn.className = "btn gold xs";
        togBtn.textContent = "接管刷种";
      } else {
        togBtn.disabled = Boolean(!runnable || rrPredictRunning);
        togBtn.className = "btn gold xs";
        togBtn.textContent = "启动 500 轮刷种";
      }
    }

    // 4. Live status & ETA row
    const liveEl = advShadow.getElementById("adv-rr-live");
    const progEl = advShadow.getElementById("adv-rr-prog");
    const fillEl = advShadow.getElementById("adv-rr-prog-fill");
    const parts = [];

    if (!runnable && !st.running) {
      const reason = qz.riddle
        ? "当前处于解谜阶段，完成解谜进入捕获阶段后可预测/刷种"
        : "当前处于精英前置阶段，进入捕获阶段后可预测/刷种";
      parts.push(`<span class="warn">⚠ ${esc(reason)}</span>`);
    } else if (st.running) {
      const maxRounds = Math.max(1, Number(st.maxRounds) || 500);
      const curRound = Math.min((Number(st.count) || 0) + 1, maxRounds);
      const bestTxt = st.best ? ` · 最快 <b>${esc(fmtMinCompact(st.best.elapsed))}</b>` : "";
      parts.push(`<span>🔄 刷种中 <b>${curRound}/${maxRounds}</b>${bestTxt}</span>`);
      if (st.phase) parts.push(`<span>${esc(st.phase)}</span>`);
      if (hasSimProg) {
        parts.push(
          `<span>已推演 <b>${esc(fmtSimMin(st.progress.elapsed))}/${esc(fmtSimMin(st.progress.max))}</b> 分 (${Math.round(progPct)}%) · 超阈自动重刷</span>`
        );
      }
      if (st.last && st.last.kind === "overTarget") {
        parts.push(`<span class="warn">上轮超阈已提前重刷</span>`);
      }
    } else if (rrPredictRunning) {
      const simMin = activeProg ? fmtMinCompact(activeProg.elapsed) : "0m";
      const triesTxt = activeProg?.tries ? ` · 尝试 ${activeProg.tries}次` : "";
      parts.push(`<span>⏳ 8h 模拟中 ${Math.round(progPct)}%（已推演 ${esc(simMin)}${esc(triesTxt)}）</span>`);
    } else {
      if (rrPredictResult) {
        const r = rrPredictResult;
        const rFoeName = (r.foeName && !/^#\d+$/.test(String(r.foeName))) ? r.foeName : bossName;
        if (r.kind === "caught") {
          parts.push(`<span class="ok">✅ 预计离线 ${esc(fmtDurShort(r.elapsed))} 捕获 ${esc(rFoeName)}</span>`);
        } else if (r.kind === "overTarget") {
          const cutMs = Number(r.cutoffMs) > 0 ? r.cutoffMs : r.elapsed;
          const cutTxt = Number(cutMs) > 0 ? `${fmtSimMin(cutMs)} 分` : "目标阈值";
          const attemptsPart = Number(r.attempts) > 0 ? `（尝试 ${Number(r.attempts)} 次）` : "";
          parts.push(`<span class="warn">⏱ 超过 ${esc(cutTxt)} 阈值已提前结束${esc(attemptsPart)}</span>`);
        } else if (r.kind === "timeout") {
          parts.push(`<span class="warn">⏱ 8 小时内未捕获（尝试 ${Number(r.attempts) || 0} 次）</span>`);
        } else if (r.kind === "gone") {
          parts.push(`<span class="warn">⏱ 离线 ${esc(fmtDurShort(r.elapsed))} 后区域关闭</span>`);
        } else {
          parts.push(`<span class="bad">⚠ ${esc(r.message || "预测失败")}</span>`);
        }
      }
      if (st.result) {
        parts.push(`<span class="ok">🎯 上轮达标：${esc(fmtDurShort(st.result.elapsed))}（共 ${st.count} 轮）</span>`);
      } else if (st.runningOtherTab && !rrPredictResult) {
        parts.push(`<span>🔄 其他标签页刷种中，可点击「接管刷种」切到本页</span>`);
      } else if (st.stopped && !rrPredictResult) {
        const bestTxt = st.best ? ` · 最快 ${fmtMinCompact(st.best.elapsed)}` : "";
        parts.push(`<span>上次刷种：${esc(st.stopped)}${esc(bestTxt)}</span>`);
      }
    }

    if (liveEl) {
      liveEl.hidden = parts.length === 0;
      const nextLiveHtml = parts.join("");
      if (parts.length && nextLiveHtml !== lastAdvRrLiveHtml) {
        lastAdvRrLiveHtml = nextLiveHtml;
        liveEl.innerHTML = nextLiveHtml;
      } else if (!parts.length) {
        lastAdvRrLiveHtml = "";
      }
    }
    if (progEl && fillEl) {
      const showProg = Boolean(rrPredictRunning || hasSimProg);
      progEl.hidden = !showProg;
      if (showProg) fillEl.style.width = progPct.toFixed(1) + "%";
    }
  }

  function renderAdventureAll() {
    if (!checkAliveOrTeardown() || !enabled) return;
    if (!isScreenActive("screen-adventure") || isSleeping()) {
      syncRrLiveTimer(false);
      setHostHidden(advHost, true);
      return;
    }
    if (!ensureAdventureHost()) return;
    setHostHidden(advHost, false);

    const s = QOL.readSave();
    const now = getNowMs();
    const shiny = computeWildShinyData(s, now);
    const mega = buildMegaOverview(s, now);
    const offlineInfo = readOfflineSummaryInfo();

    syncRrLiveTimer(Boolean(offlineInfo && (offlineInfo.running || offlineInfo.runningOtherTab)));

    renderAdventureRow1(shiny, mega, offlineInfo);
    renderAdventureShinyDrawer(shiny);
    updateOfflineStripLive();
    renderAdvNotice();
  }

  function renderMapAll() {
    if (!checkAliveOrTeardown() || !enabled) return;
    if (!isScreenActive("screen-map") || isSleeping()) {
      setHostHidden(mapHost, true);
      return;
    }
    if (!ensureMapHost()) return;
    setHostHidden(mapHost, false);

    const s = QOL.readSave();
    const now = getNowMs();
    const mega = buildMegaOverview(s, now);

    const countEl = mapShadow.getElementById("map-ready-count");
    const slotEl = mapShadow.getElementById("map-slot-rem");
    const bodyEl = mapShadow.getElementById("map-body");
    const foldBtn = mapShadow.getElementById("map-fold-btn");

    if (foldBtn) {
      const wantTxt = mapFolded ? "展开" : "收起";
      if (foldBtn.textContent !== wantTxt) foldBtn.textContent = wantTxt;
      const wantExp = String(!mapFolded);
      if (foldBtn.getAttribute("aria-expanded") !== wantExp) foldBtn.setAttribute("aria-expanded", wantExp);
    }

    if (countEl) {
      const nextCount = `${mega.readyItems.length} 颗就绪`;
      if (countEl.textContent !== nextCount) countEl.textContent = nextCount;
    }
    if (slotEl) {
      if (mega.remainingMinInSlot != null) {
        if (slotEl.hidden) slotEl.hidden = false;
        const nextSlot = `本小时剩 ${fmtRemainingMin(mega.remainingMinInSlot)}`;
        if (slotEl.textContent !== nextSlot) slotEl.textContent = nextSlot;
      } else if (!slotEl.hidden) {
        slotEl.hidden = true;
      }
    }
    renderMapNotice();

    if (mapFolded || !bodyEl) {
      if (bodyEl && !bodyEl.hidden) bodyEl.hidden = true;
      return;
    }
    if (bodyEl.hidden) bodyEl.hidden = false;

    lastMapMegaLookup = new Map();
    for (const x of mega.readyItems) lastMapMegaLookup.set(x.key, x);

    const sig = mega.readyItems
      .map((x) => `${x.key}:${x.pendingPickup ? 1 : 0}:${x.isRaid ? 1 : 0}:${x.exactText}:${x.windowRemainingMin ?? ""}:${x.entry?.ch ?? ""}`)
      .join("|") + "|" + (mega.standby?.inMin ?? "");
    if (sig === lastMapSig) return;
    lastMapSig = sig;

    if (!mega.readyItems.length) {
      const sb = mega.standby;
      const hint = sb && sb.within24h && sb.inMin != null
        ? `当前暂无就绪的地图超级石 · 下一窗口：<b>${esc(fmtRemainingMin(sb.inMin))}后</b>（${esc(sb.nextTargetLabel)}）`
        : (sb?.nextReason ? `当前暂无就绪的地图超级石（${esc(sb.nextReason)}）` : "当前暂无就绪的地图超级石。");
      bodyEl.innerHTML = `<div class="empty-note">${hint}</div>`;
      return;
    }

    const cardsHtml = mega.readyItems
      .map((item) => {
        const itemIc = itemSpriteUrl(item.key);
        const monIc = spriteUrl(item.megaId, item.m.normalOwned && !item.m.shinyOwned);
        const icUrl = itemIc || monIc;
        const fbAttr = itemIc && monIc ? ` data-fallback="${esc(monIc)}"` : "";
        const cardCls = `map-card${item.pendingPickup ? " is-pickup" : ""}${item.isRaid ? " is-raid" : ""}`;
        const kindTag = item.pendingPickup
          ? `<span class="badge gold">⚡ 待拾取</span>`
          : item.isRaid
            ? `<span class="badge hot">⛈ 团本</span>`
            : item.category === "spot"
              ? `<span class="badge">✦ 据点</span>`
              : `<span class="badge">🌿 野外</span>`;
        const winTxt = item.windowRemainingMin != null ? ` · 剩${fmtRemainingMin(item.windowRemainingMin)}` : "";
        const chTxt = item.entry ? `Ch.${item.entry.ch + 1} ${item.entry.chapter}` : "";
        const blkTxt = item.blockedReason ? ` · ${item.blockedReason}` : "";
        return (
          `<div class="${cardCls}">` +
          `<button type="button" class="map-card-main" data-act="map-mega-inspect" data-key="${esc(item.key)}" title="点击在地图中展开并定位该章节详情">` +
          (icUrl ? `<img src="${esc(icUrl)}"${fbAttr} alt="">` : "") +
          `<div class="map-card-txt">` +
          `<div class="map-card-top"><span>${esc(item.shortName)}</span>${kindTag}</div>` +
          `<div class="map-card-sub">${esc(item.exactText)}${esc(winTxt)}${chTxt ? " · " + esc(chTxt) : ""}${esc(blkTxt)}</div>` +
          `</div>` +
          `</button>` +
          `<button type="button" class="map-card-go" data-act="map-mega-go" data-key="${esc(item.key)}" title="在地图中定位并直接前往${item.isRaid ? "该超级团体战" : "该章节"}">直接前往</button>` +
          `</div>`
        );
      })
      .join("");

    bodyEl.innerHTML = `<div class="map-grid">${cardsHtml}</div>`;
  }

  // ---------------------------------------------------------------------------
  // 11. Observers, Scheduler & Clean Teardown
  // ---------------------------------------------------------------------------
  function syncAll() {
    syncRaf = 0;
    if (!checkAliveOrTeardown() || !enabled) return;
    dedupeAllHosts();
    if (document.hidden || isSleeping()) {
      setHostHidden(advHost, true);
      setHostHidden(mapHost, true);
      return;
    }
    syncThemeAttributes();
    renderAdventureAll();
    renderMapAll();
  }

  function scheduleSync() {
    if (!checkAliveOrTeardown() || !enabled || syncRaf) return;
    syncRaf = root.requestAnimationFrame
      ? root.requestAnimationFrame(syncAll)
      : root.setTimeout(syncAll, 32);
  }

  function syncRrLiveTimer(active) {
    if (active && enabled && !isSupersededOrDead()) {
      if (!rrLiveTimer) {
        rrLiveTimer = root.PCG_QOL.pollUI(() => {
          if (!checkAliveOrTeardown() || !enabled) {
            syncRrLiveTimer(false);
            return;
          }
          if (document.hidden || isSleeping() || !isScreenActive("screen-adventure")) return;
          const rr = QOL.offlineReroll;
          const st = rr?.getState ? rr.getState() : null;
          const stillActive = Boolean(st && (st.running || st.runningOtherTab));
          if (!advFolded) {
            updateOfflineStripLive();
          } else {
            const raw = QOL.readRawSave();
            const qz = raw && rr?.quickZone ? rr.quickZone(raw) : { ok: false };
            if (qz?.ok) {
              const maxRounds = Math.max(1, Number(st?.maxRounds) || 500);
              const curRound = Math.min((Number(st?.count) || 0) + 1, maxRounds);
              const nextSig = st?.running ? `r:${curRound}/${maxRounds}` : (st?.runningOtherTab ? "other" : "idle");
              if (nextSig !== lastFoldedRrSig) {
                lastFoldedRrSig = nextSig;
                scheduleSync();
              }
            }
          }
          if (!stillActive) {
            syncRrLiveTimer(false);
            scheduleSync();
          }
        }, RR_LIVE_TICK_MS);
      }
    } else if (rrLiveTimer) {
      rrLiveTimer();
      rrLiveTimer = 0;
    }
  }

  function wireZoneObserver(zonePanel) {
    if (!zonePanel || typeof MutationObserver !== "function") return;
    if (zoneObs && observedZoneEl === zonePanel) return;
    if (zoneObs) zoneObs.disconnect();
    observedZoneEl = zonePanel;
    zoneObs = new MutationObserver((records) => {
      if (!checkAliveOrTeardown() || !enabled) return;
      if (records.every(isOwnMutationRecord)) return;
      scheduleSync();
    });
    zoneObs.observe(zonePanel, { childList: true, subtree: true });
  }

  function wireAdvScreenObserver(screenEl) {
    if (!screenEl || typeof MutationObserver !== "function") return;
    if (advScreenObs && observedAdvScreen === screenEl) return;
    if (advScreenObs) advScreenObs.disconnect();
    observedAdvScreen = screenEl;
    advScreenObs = new MutationObserver((records) => {
      if (!checkAliveOrTeardown() || !enabled) return;
      if (records.every(isOwnMutationRecord)) return;
      scheduleSync();
    });
    advScreenObs.observe(screenEl, { attributes: true, attributeFilter: ["class", "hidden"], childList: true });
  }

  function wireMapScreenObserver(screenEl) {
    if (!screenEl || typeof MutationObserver !== "function") return;
    if (mapScreenObs && observedMapScreen === screenEl) return;
    if (mapScreenObs) mapScreenObs.disconnect();
    observedMapScreen = screenEl;
    mapScreenObs = new MutationObserver((records) => {
      if (!checkAliveOrTeardown() || !enabled) return;
      if (records.every(isOwnMutationRecord)) return;
      scheduleSync();
    });
    mapScreenObs.observe(screenEl, { attributes: true, attributeFilter: ["class", "hidden"], childList: true });
  }

  function startLifecycle() {
    if (!checkAliveOrTeardown() || enabled) return;
    enabled = true;

    const okAdv = ensureAdventureHost();
    const okMap = ensureMapHost();

    if (typeof MutationObserver === "function") {
      docAttrObs = new MutationObserver((records) => {
        if (!checkAliveOrTeardown() || !enabled) return;
        const meaningful = records.some((r) => r.attributeName === "data-theme" || r.attributeName === "class");
        if (!meaningful) return;
        syncThemeAttributes();
        scheduleSync();
      });
      docAttrObs.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "class", "data-pcg-adv-gen"]
      });

      if (!(okAdv && okMap) && (document.body || document.documentElement)) {
        bootObs = new MutationObserver((records) => {
          if (!checkAliveOrTeardown() || !enabled || records.every(isOwnMutationRecord)) return;
          const gotAdv = Boolean(advHost && advHost.isConnected) || ensureAdventureHost();
          const gotMap = Boolean(mapHost && mapHost.isConnected) || ensureMapHost();
          if (gotAdv && gotMap && bootObs) {
            bootObs.disconnect();
            bootObs = null;
          }
          scheduleSync();
        });
        bootObs.observe(document.body || document.documentElement, { childList: true, subtree: true });
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    root.addEventListener("storage", onStorageChange);

    tickTimer = root.PCG_QOL.pollUI(() => {
      if (!checkAliveOrTeardown() || !enabled || document.hidden || isSleeping()) return;
      if (isScreenActive("screen-adventure") || isScreenActive("screen-map")) {
        scheduleSync();
      }
    }, TICK_MS, false, () => isScreenActive("screen-adventure") || isScreenActive("screen-map") ? 0 : 4000);

    scheduleSync();
  }

  function stopLifecycle(preserveOtherGen = false) {
    enabled = false;

    if (syncRaf) {
      if (root.cancelAnimationFrame) root.cancelAnimationFrame(syncRaf);
      else root.clearTimeout(syncRaf);
      syncRaf = 0;
    }
    if (tickTimer) {
      tickTimer();
      tickTimer = 0;
    }
    if (rrLiveTimer) {
      rrLiveTimer();
      rrLiveTimer = 0;
    }
    root.clearTimeout(advNoticeTimer);
    advNoticeTimer = 0;
    root.clearTimeout(mapNoticeTimer);
    mapNoticeTimer = 0;

    document.removeEventListener("visibilitychange", onVisibilityChange);
    root.removeEventListener("storage", onStorageChange);

    if (bootObs) { bootObs.disconnect(); bootObs = null; }
    if (docAttrObs) { docAttrObs.disconnect(); docAttrObs = null; }
    if (advScreenObs) { advScreenObs.disconnect(); advScreenObs = null; observedAdvScreen = null; }
    if (zoneObs) { zoneObs.disconnect(); zoneObs = null; observedZoneEl = null; }
    if (mapScreenObs) { mapScreenObs.disconnect(); mapScreenObs = null; observedMapScreen = null; }

    if (advHost) {
      if (!preserveOtherGen || getNodeGen(advHost) === MY_GEN) advHost.remove();
      advHost = null;
      advShadow = null;
    }
    if (mapHost) {
      if (!preserveOtherGen || getNodeGen(mapHost) === MY_GEN) mapHost.remove();
      mapHost = null;
      mapShadow = null;
    }
    if (!preserveOtherGen) {
      dedupeById(ADV_HOST_ID, null);
      dedupeById(MAP_HOST_ID, null);
      dedupeById(RR_STRIP_ID, null);
    }
    removePageStyle(preserveOtherGen);

    lastAdvRow1Sig = "";
    lastAdvDrawerSig = "";
    lastAdvRrSig = "";
    lastAdvRrBossSig = "";
    lastAdvRrLiveHtml = "";
    lastFoldedRrSig = "";
    lastMapSig = "";
    lastAdvMegaLookup.clear();
    lastMapMegaLookup.clear();
  }

  function onVisibilityChange() {
    if (!checkAliveOrTeardown() || !enabled) return;
    if (!document.hidden) scheduleSync();
  }

  function onStorageChange(ev) {
    if (!checkAliveOrTeardown() || !enabled) return;
    if (ev.key === "pcc:predict-auto" || ev.key === null) {
      lastAdvRrSig = "";
      scheduleSync();
    }
  }

  function applyPrefs(prefs) {
    if (!checkAliveOrTeardown()) return;
    const want = prefs ? prefs.pageEmbeds !== false : QOL.getPref("pageEmbeds") !== false;
    if (want) startLifecycle();
    else stopLifecycle(isTakenOver());
  }

  function teardown() {
    if (isDestroyed) return;
    isDestroyed = true;
    const preserveOtherGen = isTakenOver();
    if (typeof unsubPrefs === "function") {
      try { unsubPrefs(); } catch {}
      unsubPrefs = null;
    }
    try { QOL.mutex?.release?.(MUTEX_ADV_TRAVEL); } catch {}
    try { QOL.mutex?.release?.(MUTEX_MAP_TRAVEL); } catch {}
    stopLifecycle(preserveOtherGen);
    if (root.__PCG_EMBED_ADV_TEARDOWN__ === teardown) {
      delete root.__PCG_EMBED_ADV_TEARDOWN__;
    }
  }

  // Clean up any stale DOM hosts left over from a prior extension generation right away
  dedupeAllHosts();

  root.__PCG_EMBED_ADV_TEARDOWN__ = teardown;

  unsubPrefs = QOL.onPrefsChange((prefs, changedKeys) => {
    if (!checkAliveOrTeardown()) return;
    if (!changedKeys || changedKeys.includes("pageEmbeds")) {
      applyPrefs(prefs);
    }
  });

  QOL.ready().then((prefs) => {
    if (checkAliveOrTeardown()) applyPrefs(prefs);
  });

  root.PCG_EMBED_ADVENTURE = {
    __initialized: true,
    gen: MY_GEN,
    isActive: () => !isSupersededOrDead() && enabled,
    refresh: () => {
      if (!checkAliveOrTeardown()) return;
      lastAdvRow1Sig = "";
      lastAdvDrawerSig = "";
      lastAdvRrSig = "";
      lastAdvRrBossSig = "";
      lastAdvRrLiveHtml = "";
      lastFoldedRrSig = "";
      lastMapSig = "";
      scheduleSync();
    },
    destroy: teardown
  };
})(typeof window !== "undefined" ? window : globalThis);
