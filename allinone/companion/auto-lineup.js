/* Poke'Catch Unified MV3 — In-Game Auto-Lineup Watcher & #evt-pick DOM Auto-Filler
 *
 * Strictly scoped IIFE, zero inline handlers, zero CSS bleed into game DOM, strictly read-only on localStorage.
 *
 * Guarantees:
 *  - Lite Pilot Coexistence: yields completely (never mounts UI or touches #evt-pick) whenever
 *    PCC.pilot.state.busy || PCC.pilot.state.task is truthy (checked on open AND before every single tap step).
 *  - Language-Independent Dual-Signal Identification covering ALL 13+1 #evt-pick battle callers in v0.6.292.
 *  - Underground Path A: reuses Lite's cached PCC.planner.current(liveSave) (<1ms, 100% RNG-exact, zero stone-wear)
 *    before falling back to SW PCG_SOLVE_BATTLE_TEAM.
 *  - Exact real-game DOM tap engine: PointerEvent('pointerdown' + 'pointerup') + VGrid #evt-search fallback
 *    + filter reset + instant isTrusted user-interrupt guard + [撤销还原].
 *  - NEVER clicks #evt-go or any .mp-go start-battle button. NEVER equips Mega Stones.
 *  - Zero writes to localStorage or chrome.storage.local on boot.
 */
/* global chrome */

(function (root) {
  "use strict";

  if (typeof root.__PCG_AUTO_LINEUP_TEARDOWN__ === "function") {
    try {
      root.__PCG_AUTO_LINEUP_TEARDOWN__();
    } catch (err) {
      // Ignore stale teardown errors
    }
  } else if (root.__PCG_AUTO_LINEUP__ && typeof root.__PCG_AUTO_LINEUP__.teardown === "function") {
    try {
      root.__PCG_AUTO_LINEUP__.teardown();
    } catch (err) {
      // Ignore stale teardown errors
    }
  }

  const SAVE_KEY = "gachamon-save-v1";
  const PREFS_STORAGE_KEY = "pcgComp.autoLineup";
  const BAR_HOST_ID = "pcg-auto-lineup-bar";
  const PILL_HOST_ID = "pcg-battle-auto-pill";
  const WINRATE_HOST_ID = "pcg-winrate-float";
  const MODAL_ZFIX_STYLE_ID = "pcg-evt-modal-zfix";
  const GEN_DATASET_KEY = "pcgAutoLineupGen";
  const GEN_ATTR_NAME = "data-pcg-auto-lineup-gen";
  const MY_GEN = String(Date.now()) + "-" + Math.random().toString(36).slice(2, 9);
  const HAD_CHROME_OBJECT = typeof chrome !== "undefined" && Boolean(chrome);
  const BAR_FOLD_KEY = "pcg_auto_lineup_bar_fold_v1";
  const WINRATE_FOLD_KEY = "pcg_winrate_float_fold_v1";
  const WINRATE_POS_KEY = "pcg_winrate_float_pos_v1";
  const WINRATE_DRAG_THRESHOLD_PX = 5;
  const CLICK_FRESH_MS = 5000;
  const OPEN_DEBOUNCE_MS = 60;
  const DETAIL_SCAN_DEBOUNCE_MS = 150;
  const DETAIL_OPEN_WAIT_MS = 2000;
  const DETAIL_SAVE_SETTLE_MS = 120;
  const SOLVE_TIMEOUT_MS = 6000;
  const WAIT_DROP_MS = 1200;
  const WAIT_ADD_MS = 1200;
  const WAIT_SEARCH_MS = 800;
  const POLL_INTERVAL_MS = 30;
  const STEP_SETTLE_MS = 25;
  const RANK_ROMAN = Object.freeze(["", "I", "II", "III", "IV", "V"]);

  const PREF_MODE_KEYS = Object.freeze([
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

  const DEFAULT_PREFS = Object.freeze({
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

  const MODE_LABELS = Object.freeze({
    legend: "神兽/精英",
    megaraid: "周二超级团本",
    megachapter: "章节天气Mega",
    candy: "糖果塔",
    bloc: "方块首领",
    wb_shield: "世界首领护盾",
    wb_capture: "阿尔宙斯捕获",
    shiny_raid: "异色双人团本",
    fete15: "庆典双人团本",
    league: "精英联盟",
    underground: "地下洞窟",
    event: "限时活动"
  });

  const UG_TYPE_SET_TO_THEME = Object.freeze({
    "electric,grass,water": "flooded",
    "fire,ground,rock": "volcanic",
    "ice,psychic,steel": "crystal",
    "dark,ghost,poison": "shadowy",
    "dragon,fairy,fighting": "ancient",
    "bug,fairy,grass": "lush",
    "electric,poison,steel": "industrial",
    "flying,ice,water": "frozen",
    "ghost,ground,rock": "ossuary",
    "dark,fighting,normal": "hideout",
    "dragon,fire,psychic": "meteor",
    "bug,flying,normal": "tunnels"
  });

  // The native recommendation buttons also change the team, outside the PC and team grids.
  const PICKER_EDIT_SELECTOR = "#evt-team, #evt-pc, #evt-lend, #evt-pick [data-pop], #evt-pick [data-log], #evt-opt, #evt-go [data-ug-from]";
  const PLAYER_MODAL_SELECTOR = "#modal-root .ev-modal, #modal-root .dev-modal";

  const TRIGGER_SELECTOR = [
    "[data-lz-team]",
    "[data-mr-team]",
    "[data-lg-team]",
    "[data-raid-edit]",
    "[data-raid-go]",
    "[data-raid-lend]",
    "[data-f15-edit]",
    "[data-ug-slot]",
    "[data-wb-pick]",
    "[data-wbz-team]",
    "[data-cr-team]",
    "[data-bb-team]",
    ".bb-tiles",
    "[data-evt-edit]",
    "[data-evt-id]"
  ].join(",");

  const NON_COMBAT_TRIGGER_SELECTOR = [
    "[data-fr-lend]",
    ".fr-lend [data-fr-lend]",
    ".tc [data-team]",
    "[data-tc-team]",
    "[data-pal]",
    ".tc-pick[data-pal]"
  ].join(",");

  const DETAIL_ROOT_SELECTORS = Object.freeze([
    "#map-root",
    "#mega-root",
    "#candy-root",
    "#bloc-root",
    "#wb-root",
    "#chroma-root",
    "#raid-root"
  ]);

  const DETAIL_TRIGGER_SELECTOR = [
    "[data-lz-team]",
    "[data-mr-team]",
    "[data-lg-team]",
    "[data-cr-team]",
    "[data-bb-team]",
    "[data-wb-pick]",
    "[data-wbz-team]",
    "[data-raid-edit]",
    "[data-f15-edit]"
  ].join(",");

  let contextAlive = true;
  let prefs = normalizePrefs(null);
  let prefsLoaded = false;
  let prefsLoadResolvers = [];

  let lastClick = null;
  let pickerObserver = null;
  let evtHeadObserver = null;
  let bodyObserver = null;
  let teamObserver = null;
  let detailObserver = null;
  let genObserver = null;
  let observedPickerEl = null;
  let observedEvtHeadEl = null;
  let observedTeamEl = null;
  let openDebounceTimer = null;
  let detailScanTimer = null;
  let openSessionActive = false;
  let detailAutoFillInProgress = false;
  let applyInProgressDepth = 0;
  let openSeq = 0;
  let runSeq = 0;
  let detailRunSeq = 0;

  let currentSession = null;
  let activeRun = null;

  let barHost = null;
  let barShadow = null;
  let panelCollapsed = readLocalFlag(BAR_FOLD_KEY, true);
  let banSyncInProgress = false;
  let singleTapInProgress = false;
  let themeObserver = null;
  let qolPrefsUnsub = null;
  let monMovesDebounceTimer = null;
  let modalRootObserver = null;
  let observedModalRootEl = null;
  let modalWasOpen = false;
  let selfMutatingDomDepth = 0;
  let barRemountRaf = 0;
  let barMorphRecoveryTimes = [];
  let pillRemountRaf = 0;
  let pillMorphRecoveryTimes = [];
  let barUi = {
    tone: "idle", // idle | busy | ok | warn | error
    statusText: "",
    metricText: ""
  };

  let detailPillHost = null;
  let detailPillShadow = null;
  let detailPillTrigger = null;
  let detailPillCtx = null;
  let detailActiveSig = null;
  let detailHandledSig = null;
  const detailRecords = new Map();

  // =========================================================================
  // 1. Utility, Prefs & Save Helpers (Strictly Read-Only on localStorage)
  // =========================================================================
  function getDoc(docOverride) {
    return docOverride || root.document || (typeof document !== "undefined" ? document : null);
  }

  function readLocalFlag(key, fallback) {
    try {
      const v = root.localStorage ? root.localStorage.getItem(key) : null;
      if (v === "1") return true;
      if (v === "0") return false;
    } catch (err) {
      // Ignore storage access errors
    }
    return fallback;
  }

  function writeLocalFlag(key, val) {
    try {
      if (root.localStorage) root.localStorage.setItem(key, val ? "1" : "0");
    } catch (err) {
      // Ignore storage access errors
    }
  }

  function readWinRatePos() {
    try {
      const raw = root.localStorage ? root.localStorage.getItem(WINRATE_POS_KEY) : null;
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Number.isFinite(Number(parsed.left)) && Number.isFinite(Number(parsed.top))) {
        return { left: Number(parsed.left), top: Number(parsed.top) };
      }
    } catch (err) {
      // Ignore storage/parse errors
    }
    return null;
  }

  function writeWinRatePos(pos) {
    if (!pos || !Number.isFinite(Number(pos.left)) || !Number.isFinite(Number(pos.top))) return;
    try {
      if (root.localStorage) {
        root.localStorage.setItem(WINRATE_POS_KEY, JSON.stringify({
          left: Math.round(Number(pos.left)),
          top: Math.round(Number(pos.top))
        }));
      }
    } catch (err) {
      // Ignore storage errors
    }
  }

  function isRuntimeAlive() {
    if (typeof chrome === "undefined" || !chrome) {
      return !HAD_CHROME_OBJECT;
    }
    try {
      return Boolean(chrome.runtime && chrome.runtime.id);
    } catch (err) {
      return false;
    }
  }

  function stampGeneration(docOverride) {
    const doc = getDoc(docOverride);
    const el = doc && doc.documentElement;
    if (!el) return;
    if (el.dataset) {
      el.dataset[GEN_DATASET_KEY] = MY_GEN;
    }
    if (typeof el.setAttribute === "function") {
      try {
        el.setAttribute(GEN_ATTR_NAME, MY_GEN);
      } catch (err) {
        // Ignore
      }
    }
  }

  function readGeneration(docOverride) {
    const doc = getDoc(docOverride);
    const el = doc && doc.documentElement;
    if (!el) return null;
    if (el.dataset && typeof el.dataset[GEN_DATASET_KEY] === "string" && el.dataset[GEN_DATASET_KEY] !== "") {
      return el.dataset[GEN_DATASET_KEY];
    }
    if (typeof el.getAttribute === "function") {
      const attr = el.getAttribute(GEN_ATTR_NAME);
      if (attr != null && attr !== "") return String(attr);
    }
    return null;
  }

  function checkAliveOrTeardown(docOverride) {
    if (!contextAlive) return false;
    if (!isRuntimeAlive()) {
      teardown({ preserveForeignHosts: true });
      return false;
    }
    const doc = getDoc(docOverride);
    const curGen = readGeneration(doc);
    if (curGen != null && curGen !== MY_GEN) {
      teardown({ preserveForeignHosts: true });
      return false;
    }
    return true;
  }

  function isContextValid(docOverride) {
    return checkAliveOrTeardown(docOverride);
  }

  function withSelfDomMutation(fn) {
    selfMutatingDomDepth++;
    try {
      return fn();
    } finally {
      selfMutatingDomDepth = Math.max(0, selfMutatingDomDepth - 1);
    }
  }

  function nextElementSiblingSafe(el) {
    if (!el) return null;
    if ("nextElementSibling" in el) return el.nextElementSibling || null;
    let cur = el.nextSibling;
    while (cur && cur.nodeType !== 1) cur = cur.nextSibling;
    return cur || null;
  }

  function lastElementChildSafe(el) {
    if (!el) return null;
    if ("lastElementChild" in el) return el.lastElementChild || null;
    const kids = el.children || el.childNodes;
    if (!kids || !kids.length) return null;
    for (let i = kids.length - 1; i >= 0; i--) {
      if (kids[i] && kids[i].nodeType === 1) return kids[i];
    }
    return null;
  }

  function isOwnHostNode(node) {
    if (!node || node.nodeType !== 1) return false;
    const id = node.id;
    return id === PILL_HOST_ID || id === BAR_HOST_ID || id === WINRATE_HOST_ID;
  }

  function nodeMatchesGen(node, gen) {
    if (!node || !gen) return false;
    const attr = typeof node.getAttribute === "function" ? node.getAttribute("data-pcg-gen") : null;
    if (attr != null) return String(attr) === String(gen);
    if (node.dataset && node.dataset.pcgGen != null) return String(node.dataset.pcgGen) === String(gen);
    return false;
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function sleepRaf() {
    return new Promise((resolve) => {
      if (typeof root.requestAnimationFrame === "function") {
        root.requestAnimationFrame(() => resolve());
      } else {
        setTimeout(resolve, 16);
      }
    });
  }

  function escHtml(raw) {
    return String(raw == null ? "" : raw)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isPageEmbedsEnabled() {
    try {
      if (root.PCG_QOL && typeof root.PCG_QOL.getPref === "function") {
        return root.PCG_QOL.getPref("pageEmbeds") !== false;
      }
    } catch (err) {
      // Default to enabled when PCG_QOL is unavailable
    }
    return true;
  }

  function isExpUnmegaEnabled() {
    try {
      if (root.PCG_QOL && typeof root.PCG_QOL.getPref === "function") {
        return root.PCG_QOL.getPref("expUnmega") === true;
      }
    } catch (err) {
      // Default off
    }
    return false;
  }

  const SPECIAL_FORM_NAMES = Object.freeze({
    64601: "暗黑酋雷姆",
    64602: "焰白酋雷姆",
    71001: "南瓜精 (小尺寸)",
    71002: "南瓜精 (大尺寸)",
    71003: "南瓜精 (特大尺寸)",
    71101: "南瓜怪人 (小尺寸)",
    71102: "南瓜怪人 (大尺寸)",
    71103: "南瓜怪人 (特大尺寸)",
    72001: "解放胡帕",
    90025: "皮卡丘（特别个体）",
    90125: "圣诞皮卡丘",
    90225: "插画家皮卡丘"
  });

  function isNonMega70kFormId(id) {
    const n = Number(id);
    return (n >= 71001 && n <= 71003) || (n >= 71101 && n <= 71103) || n === 72001;
  }

  function isMegaSpeciesId(id) {
    const n = Number(id);
    if (!Number.isFinite(n) || n <= 0 || isNonMega70kFormId(n)) return false;
    let hasAuthoritative = false;
    try {
      if (root.MegaDexOverlay && typeof root.MegaDexOverlay.isMegaId === "function") {
        hasAuthoritative = true;
        if (root.MegaDexOverlay.isMegaId(n)) return true;
      }
      if (root.PCC && root.PCC.dex && typeof root.PCC.dex.isMega === "function") {
        hasAuthoritative = true;
        if (root.PCC.dex.isMega(n)) return true;
      }
      if (root.POKECATCH_MODEL && root.POKECATCH_MODEL.megaStats) {
        hasAuthoritative = true;
        if (root.POKECATCH_MODEL.megaStats[n]) return true;
      }
      if (root.MegaDexOverlay && root.MegaDexOverlay.MEGAS_BY_ID) {
        hasAuthoritative = true;
        if (root.MegaDexOverlay.MEGAS_BY_ID[n]) return true;
      }
    } catch (err) {
      // Fallback below
    }
    if (hasAuthoritative) return false;
    return n >= 70000 && n < 80000;
  }

  function getMonDisplayName(id, slot) {
    if (slot && typeof slot.name === "string" && slot.name.trim() && !/^#\d+$/.test(slot.name.trim())) {
      return slot.name.trim();
    }
    const n = Number(id);
    if (!Number.isFinite(n) || n <= 0) return "#0";
    try {
      if (root.MegaDexOverlay && root.MegaDexOverlay.MEGAS_BY_ID && root.MegaDexOverlay.MEGAS_BY_ID[n] && root.MegaDexOverlay.MEGAS_BY_ID[n].name) {
        return String(root.MegaDexOverlay.MEGAS_BY_ID[n].name);
      }
      if (root.PCC && root.PCC.dex && typeof root.PCC.dex.name === "function") {
        const s = String(root.PCC.dex.name(n) || "").trim();
        if (s && !s.startsWith("#")) return s;
      }
      if (root.MegaDexOverlay && typeof root.MegaDexOverlay.speciesName === "function") {
        const s = String(root.MegaDexOverlay.speciesName(n) || "").trim();
        if (s && !s.startsWith("#")) {
          if (SPECIAL_FORM_NAMES[n] && (!root.MegaDexOverlay.FORM_NAMES || !root.MegaDexOverlay.FORM_NAMES[n])) {
            const base = getDexNum(n);
            const baseName = base && base !== n ? String(root.MegaDexOverlay.speciesName(base) || "").trim() : "";
            if (s === baseName || isNonMega70kFormId(n)) {
              return SPECIAL_FORM_NAMES[n];
            }
          }
          return s;
        }
      }
    } catch (err) {
      // Ignore
    }
    if (SPECIAL_FORM_NAMES[n]) return SPECIAL_FORM_NAMES[n];
    return "#" + n;
  }

  function formatDexCode(id, baseId) {
    const num = Number(baseId) > 0 ? Number(baseId) : (getDexNum(id) || Number(id) || 0);
    if (!Number.isFinite(num) || num <= 0) return "#???";
    return "#" + String(Math.floor(num)).padStart(3, "0");
  }

  function getMoveNameZh(key) {
    const k = String(key || "").trim();
    if (!k) return "";
    try {
      const m = root.POKECATCH_MODEL && root.POKECATCH_MODEL.moveNames;
      if (m && typeof m === "object" && m[k]) return String(m[k]);
    } catch (err) {
      // Ignore
    }
    return k;
  }

  function getMonSpriteUrls(id, baseId, shiny, docOverride) {
    const doc = getDoc(docOverride);
    const baseHref = (doc && doc.baseURI) || (root.location && root.location.href) || "https://pokecatch-online.app/";
    const resolveUrl = (rel) => {
      try {
        return new URL(rel, baseHref).href;
      } catch (err) {
        return rel;
      }
    };
    const spId = Number(id) || Number(baseId) || 0;
    const fbId = Number(baseId) > 0 ? Number(baseId) : (getDexNum(spId) || spId);
    const primary = resolveUrl(`assets/pokemon/${shiny ? "shiny/" : ""}${spId}.png`);
    const fallback = resolveUrl(`assets/pokemon/${fbId}.png`);
    return { primary, fallback };
  }

  function getMonAwayState(liveSave, uid) {
    const targetUid = String(uid || "").trim();
    if (!targetUid || !liveSave || typeof liveSave !== "object") {
      return { inBox: false, away: null, awayLabel: "", liveMon: null };
    }
    const mons = Array.isArray(liveSave.mons) ? liveSave.mons : [];
    for (let i = 0; i < mons.length; i++) {
      const m = mons[i];
      if (m && m.uid != null && String(m.uid) === targetUid) {
        return { inBox: true, away: null, awayLabel: "", liveMon: m };
      }
    }
    const ugSlots = Array.isArray(liveSave.under && liveSave.under.slots) ? liveSave.under.slots : [];
    for (let i = 0; i < ugSlots.length; i++) {
      const slotMons = Array.isArray(ugSlots[i] && ugSlots[i].mons) ? ugSlots[i].mons : [];
      for (let j = 0; j < slotMons.length; j++) {
        const m = slotMons[j];
        if (m && m.uid != null && String(m.uid) === targetUid) {
          return { inBox: false, away: "underground", awayLabel: "在地下", liveMon: m };
        }
      }
    }
    const penMons = Array.isArray(liveSave.pension && liveSave.pension.mons) ? liveSave.pension.mons : [];
    for (let i = 0; i < penMons.length; i++) {
      const m = penMons[i] && (penMons[i].mon || penMons[i]);
      if (m && m.uid != null && String(m.uid) === targetUid) {
        return { inBox: false, away: "pension", awayLabel: "在培育", liveMon: m };
      }
    }
    const tradePool = [
      liveSave.tradeOut && liveSave.tradeOut.mon,
      liveSave.tradeIn && liveSave.tradeIn.mon,
      ...(Array.isArray(liveSave.worldOuts) ? liveSave.worldOuts.map((e) => e && e.mon) : []),
      ...(Array.isArray(liveSave.mktOut) ? liveSave.mktOut.map((e) => e && e.mon) : [])
    ];
    for (let i = 0; i < tradePool.length; i++) {
      const m = tradePool[i];
      if (m && m.uid != null && String(m.uid) === targetUid) {
        return { inBox: false, away: "trade", awayLabel: "在交易", liveMon: m };
      }
    }
    return { inBox: false, away: null, awayLabel: "", liveMon: null };
  }

  function ensureModalZFixStyle(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc || typeof doc.createElement !== "function") return;
    const existing = doc.getElementById ? doc.getElementById(MODAL_ZFIX_STYLE_ID) : doc.querySelector("#" + MODAL_ZFIX_STYLE_ID);
    if (existing) return;
    const st = doc.createElement("style");
    st.id = MODAL_ZFIX_STYLE_ID;
    st.textContent = "#modal-root.open{z-index:65!important;}.mvd-root{z-index:70!important;}";
    const target = doc.head || doc.documentElement;
    if (target && typeof target.appendChild === "function") {
      target.appendChild(st);
    }
  }

  function removeModalZFixStyle(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc) return;
    const el = doc.getElementById ? doc.getElementById(MODAL_ZFIX_STYLE_ID) : doc.querySelector("#" + MODAL_ZFIX_STYLE_ID);
    if (el && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }

  function isDocumentLightTheme(docOverride) {
    const doc = getDoc(docOverride);
    const rootEl = doc && doc.documentElement;
    if (!rootEl) return false;
    if (rootEl.dataset && rootEl.dataset.theme === "light") return true;
    if (typeof rootEl.getAttribute === "function" && rootEl.getAttribute("data-theme") === "light") return true;
    return false;
  }

  function applyThemeToHost(host, isLight) {
    if (!host || typeof host.setAttribute !== "function") return;
    if (isLight) {
      if (typeof host.getAttribute !== "function" || host.getAttribute("data-theme") !== "light") {
        host.setAttribute("data-theme", "light");
      }
    } else if (typeof host.removeAttribute === "function") {
      if (typeof host.hasAttribute !== "function" || host.hasAttribute("data-theme")) {
        host.removeAttribute("data-theme");
      }
    }
  }

  function syncHostTheme(docOverride) {
    const isLight = isDocumentLightTheme(docOverride);
    applyThemeToHost(barHost, isLight);
    applyThemeToHost(detailPillHost, isLight);
    applyThemeToHost(winRateHost, isLight);
  }

  function removeAllMatchingNodes(docOverride, selector, keepEl, onlyGen) {
    const doc = getDoc(docOverride);
    if (!doc || typeof doc.querySelectorAll !== "function") return;
    let nodes = null;
    try {
      nodes = doc.querySelectorAll(selector);
    } catch (err) {
      return;
    }
    if (!nodes || !nodes.length) return;
    withSelfDomMutation(() => {
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (!node || node === keepEl || !node.parentNode) continue;
        if (onlyGen && !nodeMatchesGen(node, onlyGen)) continue;
        try {
          node.parentNode.removeChild(node);
        } catch (err) {
          // Ignore
        }
      }
    });
  }

  function cleanupStaleHosts(docOverride, opts) {
    const doc = getDoc(docOverride);
    if (!doc) return;
    const onlyGen = opts && opts.onlyGen ? String(opts.onlyGen) : null;
    removeAllMatchingNodes(doc, "#" + BAR_HOST_ID + ", [data-pcg-auto-lineup]", null, onlyGen);
    removeAllMatchingNodes(doc, "#" + PILL_HOST_ID + ", [data-pcg-battle-pill]", null, onlyGen);
    removeAllMatchingNodes(doc, "#" + WINRATE_HOST_ID + ", [data-pcg-winrate-float]", null, onlyGen);
    if (!onlyGen) {
      removeModalZFixStyle(doc);
    }
  }

  function cssEscape(value) {
    const s = String(value == null ? "" : value);
    if (root.CSS && typeof root.CSS.escape === "function") {
      try {
        return root.CSS.escape(s);
      } catch (err) {
        // Fallback below
      }
    }
    return s.replace(/(["\\[\].#:>+~*^$|()])/g, "\\$1");
  }

  function normalizePrefs(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const srcModes = src.modes && typeof src.modes === "object" ? src.modes : {};
    const modes = {};
    for (const key of PREF_MODE_KEYS) {
      if (srcModes[key] !== undefined && srcModes[key] !== null) {
        modes[key] = Boolean(srcModes[key]);
      } else if (key === "megachapter" && srcModes.megaraid !== undefined && srcModes.megaraid !== null) {
        modes[key] = Boolean(srcModes.megaraid);
      } else {
        modes[key] = DEFAULT_PREFS.modes[key];
      }
    }
    return {
      enabled: src.enabled !== undefined && src.enabled !== null ? Boolean(src.enabled) : DEFAULT_PREFS.enabled,
      modes
    };
  }

  function mergePrefsPatch(base, patch) {
    const cur = normalizePrefs(base);
    const src = patch && typeof patch === "object" ? patch : {};
    const srcModes = src.modes && typeof src.modes === "object" ? src.modes : {};
    const modes = Object.assign({}, cur.modes);
    for (const key of PREF_MODE_KEYS) {
      if (Object.prototype.hasOwnProperty.call(srcModes, key) && srcModes[key] !== undefined && srcModes[key] !== null) {
        modes[key] = Boolean(srcModes[key]);
      }
    }
    return {
      enabled: src.enabled !== undefined && src.enabled !== null ? Boolean(src.enabled) : cur.enabled,
      modes
    };
  }

  function isMegaChapterBossId(bossId) {
    const id = Number(bossId);
    if (!Number.isFinite(id) || isNonMega70kFormId(id) || id < 70000 || id >= 80000) return false;
    try {
      const ov = root.MegaDexOverlay;
      if (ov && ov.MEGAS_BY_ID && typeof ov.MEGAS_BY_ID === "object") {
        const entry = ov.MEGAS_BY_ID[id];
        if (!entry) return false;
        if (entry.category) {
          return entry.category === "raid" || entry.category === "story_raid";
        }
        return true;
      }
    } catch (err) {
      // Fallback below
    }
    return isMegaSpeciesId(id);
  }

  function mapModeToPrefKey(mode) {
    const norm = String(mode || "").trim().toLowerCase();
    switch (norm) {
      case "wb_shield":
      case "wb_capture":
      case "wb":
        return "wb";
      case "shiny_raid":
      case "fete15":
        return "shiny_raid";
      case "event":
      case "legend":
        return "legend";
      case "megaraid":
      case "mega_raid":
        return "megaraid";
      case "megachapter":
      case "mega_chapter":
      case "mch":
        return "megachapter";
      case "candy":
      case "bloc":
      case "league":
      case "underground":
        return norm;
      default:
        return "legend";
    }
  }

  function isModeAutoEnabled(mode) {
    if (!prefs || !prefs.enabled) return false;
    const prefKey = mapModeToPrefKey(mode);
    if (!prefKey || !prefs.modes) return false;
    if (Object.prototype.hasOwnProperty.call(prefs.modes, prefKey) && prefs.modes[prefKey] !== undefined && prefs.modes[prefKey] !== null) {
      return Boolean(prefs.modes[prefKey]);
    }
    if (prefKey === "megachapter" && Object.prototype.hasOwnProperty.call(prefs.modes, "megaraid") && prefs.modes.megaraid !== undefined && prefs.modes.megaraid !== null) {
      return Boolean(prefs.modes.megaraid);
    }
    return Boolean(DEFAULT_PREFS.modes[prefKey]);
  }

  function isApplyInProgress() {
    return Boolean(
      applyInProgressDepth > 0 ||
      (activeRun && !activeRun.finished) ||
      singleTapInProgress ||
      banSyncInProgress ||
      detailAutoFillInProgress
    );
  }

  function normalizeUgTheme(theme) {
    const s = String(theme || "").toLowerCase().trim();
    if (!s) return "";
    if (s === "dark" || s === "shadowy") return "shadowy";
    if (s === "galleries" || s === "tunnels") return "tunnels";
    return s;
  }

  function sameUidList(a, b) {
    const x = Array.isArray(a) ? a : [];
    const y = Array.isArray(b) ? b : [];
    if (x.length !== y.length) return false;
    for (let i = 0; i < x.length; i++) {
      if (String(x[i]) !== String(y[i])) return false;
    }
    return true;
  }

  function dedupeStrings(arr) {
    const out = [];
    const seen = new Set();
    for (const item of arr || []) {
      if (item == null) continue;
      const s = String(item).trim();
      if (!s || seen.has(s)) continue;
      seen.add(s);
      out.push(s);
    }
    return out;
  }

  const MUTEX_OWNER = "auto-lineup";
  const MUTEX_TTL_MS = 20000;
  let mutexDepth = 0;

  function getSharedMutex() {
    try {
      return root.__PCC_MUTEX__ || (typeof window !== "undefined" ? window.__PCC_MUTEX__ : null);
    } catch (err) {
      return null;
    }
  }

  function acquireAutoLineupMutex() {
    const mutex = getSharedMutex();
    if (!mutex || typeof mutex.acquire !== "function") {
      mutexDepth++;
      return true;
    }
    if (mutexDepth > 0) {
      if (typeof mutex.touch === "function") mutex.touch(MUTEX_OWNER, MUTEX_TTL_MS);
      mutexDepth++;
      return true;
    }
    if (!mutex.acquire(MUTEX_OWNER, MUTEX_TTL_MS)) {
      return false;
    }
    mutexDepth = 1;
    return true;
  }

  function releaseAutoLineupMutex() {
    if (mutexDepth <= 0) return;
    mutexDepth--;
    if (mutexDepth === 0) {
      const mutex = getSharedMutex();
      if (mutex && typeof mutex.release === "function") {
        try {
          mutex.release(MUTEX_OWNER);
        } catch (err) {
          // Ignore
        }
      }
    }
  }

  function isPilotBusy() {
    try {
      const ps = root.PCC && root.PCC.pilot && root.PCC.pilot.state;
      if (ps && (ps.busy || ps.task)) return true;
      const up = root.PCC && root.PCC.underPlan;
      if (up && up.staging) return true;
      const mdExec = root.PCC && root.PCC.mdAddon && root.PCC.mdAddon.exec;
      if (mdExec && typeof mdExec.isStandaloneBusy === "function" && mdExec.isStandaloneBusy()) {
        return true;
      }
      const mutex = root.__PCC_MUTEX__ || (typeof window !== "undefined" ? window.__PCC_MUTEX__ : null);
      if (mutex && typeof mutex.isHeldByOther === "function" && mutex.isHeldByOther("auto-lineup")) {
        return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  }

  function readRawSave() {
    try {
      return root.localStorage ? root.localStorage.getItem(SAVE_KEY) : null;
    } catch (err) {
      return null;
    }
  }

  function unpackFmt2Fallback(v) {
    if (!v || typeof v !== "object" || v.fmt !== 2 || !v.mz || typeof v.mz !== "object") {
      return v;
    }
    const z = v.mz;
    const out = Object.assign({}, v);
    const regs = Array.isArray(z.r) ? z.r : [];
    const wheres = Array.isArray(z.w) ? z.w : [];
    delete out.mz;
    delete out.fmt;
    out.mons = (Array.isArray(z.m) ? z.m : []).map((row) => {
      if (!Array.isArray(row)) return row;
      const m = { shiny: false };
      if (row[0] != null) m.uid = row[0];
      if (row[1] != null) m.id = row[1];
      if (row[2] != null) m.level = row[2];
      if (row[3] != null) m.xp = row[3];
      if (row[4] != null) m.reg = regs[row[4]];
      if (row[5] != null) m.where = wheres[row[5]];
      if (row[7] && typeof row[7] === "object" && !Array.isArray(row[7])) {
        Object.assign(m, row[7]);
      }
      return m;
    });
    return out;
  }

  function parseLiveSave(rawOverride) {
    const raw = typeof rawOverride === "string" ? rawOverride : readRawSave();
    if (!raw || typeof raw !== "string") return null;
    try {
      if (root.PCC && root.PCC.save && typeof root.PCC.save.parse === "function") {
        const parsed = root.PCC.save.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (err) {
      // Fallback below
    }
    try {
      if (root.MegaDexOverlay && typeof root.MegaDexOverlay.unpackSave === "function") {
        const parsed = root.MegaDexOverlay.unpackSave(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (err) {
      // Fallback below
    }
    try {
      let parsed = JSON.parse(raw);
      if (typeof parsed === "string") parsed = JSON.parse(parsed);
      if (!parsed || typeof parsed !== "object") return null;
      parsed = unpackFmt2Fallback(parsed);
      if (!Array.isArray(parsed.mons)) parsed.mons = [];
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function getDexNum(speciesId) {
    const id = Number(speciesId);
    if (!Number.isFinite(id) || id <= 0) return null;
    // Guard special non-Mega 70000-series & 90000-series IDs BEFORE Mega formula & MegaDexOverlay.baseSpeciesId
    if (id >= 71001 && id <= 71003) return 710; // Pumpkaboo sizes (not Mega #100)
    if (id >= 71101 && id <= 71103) return 711; // Gourgeist sizes (not Mega #110)
    if (id === 72001) return 720;               // Hoopa Unbound (not Mega #200)
    if (id >= 90000) return 25;                 // Special Pikachu forms (e.g. #90025, #90125, #90225)
    try {
      if (root.PCC && root.PCC.dex && typeof root.PCC.dex.num === "function") {
        const n = Number(root.PCC.dex.num(id));
        if (Number.isFinite(n) && n > 0) return n;
      }
    } catch (err) {
      // Fallback below
    }
    try {
      if (root.MegaDexOverlay && typeof root.MegaDexOverlay.baseSpeciesId === "function") {
        const b = Number(root.MegaDexOverlay.baseSpeciesId(id));
        if (Number.isFinite(b) && b > 0) return b;
      }
    } catch (err) {
      // Fallback below
    }
    if (isMegaSpeciesId(id)) return Math.floor((id - 70000) / 10);
    if (id >= 10000 && id < 80000) return Math.floor(id / 100);
    return id;
  }

  function getSpeciesSearchTerms(mon, slot) {
    const idRaw = mon && mon.id != null ? mon.id : slot && slot.id != null ? slot.id : null;
    const id = idRaw != null ? Number(idRaw) : NaN;
    const slotBaseId = slot && slot.baseId != null ? Number(slot.baseId) : NaN;
    if (!Number.isFinite(id) && !Number.isFinite(slotBaseId) && !(slot && slot.name)) {
      return [];
    }

    const terms = [];
    const dexNum = Number.isFinite(id) && id > 0 ? getDexNum(id) : null;
    if (dexNum != null && Number.isFinite(dexNum) && dexNum > 0) {
      terms.push(String(dexNum));
    }
    if (Number.isFinite(slotBaseId) && slotBaseId > 0) {
      terms.push(String(slotBaseId));
    }
    if (Number.isFinite(id) && id > 0 && String(id) !== String(dexNum)) {
      terms.push(String(id));
    }
    if (slot && typeof slot.name === "string") {
      const slotName = slot.name.trim();
      if (slotName && !slotName.startsWith("#")) terms.push(slotName);
    }
    if (Number.isFinite(id) && id > 0) {
      try {
        if (root.PCC && root.PCC.dex && typeof root.PCC.dex.name === "function") {
          const name = String(root.PCC.dex.name(id) || "").trim();
          if (name && !name.startsWith("#")) terms.push(name);
        }
      } catch (err) {
        // Ignore
      }
      const displayName = getMonDisplayName(id, null);
      if (displayName && !displayName.startsWith("#")) {
        terms.push(displayName);
      }
      if (SPECIAL_FORM_NAMES[id]) {
        terms.push(SPECIAL_FORM_NAMES[id]);
      }
      if (!isNonMega70kFormId(id) || (root.MegaDexOverlay && root.MegaDexOverlay.FORM_NAMES && root.MegaDexOverlay.FORM_NAMES[id])) {
        try {
          if (root.MegaDexOverlay && typeof root.MegaDexOverlay.speciesName === "function") {
            const name = String(root.MegaDexOverlay.speciesName(id) || "").trim();
            if (name && !name.startsWith("#")) terms.push(name);
          }
        } catch (err) {
          // Ignore
        }
      }
      if (id >= 90000) {
        terms.push("皮卡丘");
      }
    }
    return dedupeStrings(terms);
  }

  function sendRuntimeMessage(message, timeoutMs) {
    return new Promise((resolve) => {
      if (!isContextValid()) {
        resolve({ ok: false, error: "扩展上下文已失效" });
        return;
      }
      const rt = typeof chrome !== "undefined" && chrome && chrome.runtime ? chrome.runtime : null;
      if (!rt || typeof rt.sendMessage !== "function") {
        resolve({ ok: false, error: "扩展后台不可用" });
        return;
      }

      let settled = false;
      const ms = Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0 ? Number(timeoutMs) : SOLVE_TIMEOUT_MS;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve({ ok: false, timedOut: true, error: "配队求解超时，请稍后重试" });
      }, ms);

      try {
        rt.sendMessage(message, (response) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (rt.lastError) {
            const errMsg = String(rt.lastError.message || "后台通信失败");
            if (errMsg.includes("Extension context invalidated")) {
              teardown({ preserveForeignHosts: true });
            }
            resolve({ ok: false, error: errMsg });
            return;
          }
          resolve(response || { ok: false, error: "后台未返回结果" });
        });
      } catch (err) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          const msg = err && err.message ? err.message : String(err);
          if (msg.includes("Extension context invalidated")) {
            teardown({ preserveForeignHosts: true });
          }
          resolve({ ok: false, error: msg });
        }
      }
    });
  }

  function finishPrefsLoad() {
    prefsLoaded = true;
    const waiting = prefsLoadResolvers.slice();
    prefsLoadResolvers = [];
    for (const fn of waiting) {
      try {
        fn(prefs);
      } catch (err) {
        // Ignore
      }
    }
  }

  function waitForPrefs(maxWaitMs) {
    if (prefsLoaded) return Promise.resolve(prefs);
    return new Promise((resolve) => {
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        resolve(prefs);
      }, maxWaitMs || 250);
      prefsLoadResolvers.push((p) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(p);
      });
    });
  }

  function refreshDetailPillForPrefsChange(docOverride) {
    const doc = getDoc(docOverride);
    if (!checkAliveOrTeardown(doc) || !doc || isPilotBusy() || detailAutoFillInProgress) return;
    if (isPickerOpen(doc)) return;
    if (detailPillTrigger && detailPillTrigger.isConnected !== false && isTriggerActiveAndVisible(detailPillTrigger, doc)) {
      const liveCtx =
        identifyDetailPanelContext(detailPillTrigger, doc) ||
        (detailActiveSig && detailRecords.get(detailActiveSig) && detailRecords.get(detailActiveSig).ctx) ||
        detailPillCtx;
      if (liveCtx) {
        renderDetailPill(detailPillTrigger, liveCtx, doc);
        const liveSig = buildDetailPanelSig(liveCtx);
        if (isModeAutoEnabled(liveCtx.mode) && detailHandledSig !== liveSig) {
          scheduleDetailScan(doc);
        }
        return;
      }
    }
    scheduleDetailScan(doc);
  }

  function loadInitialPrefs() {
    const area = typeof chrome !== "undefined" && chrome && chrome.storage && chrome.storage.local ? chrome.storage.local : null;
    if (!area || typeof area.get !== "function") {
      finishPrefsLoad();
      return;
    }
    try {
      area.get([PREFS_STORAGE_KEY], (res) => {
        try {
          if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.lastError) {
            finishPrefsLoad();
            return;
          }
          if (!prefsLoaded && res && Object.prototype.hasOwnProperty.call(res, PREFS_STORAGE_KEY)) {
            prefs = normalizePrefs(res[PREFS_STORAGE_KEY]);
          }
        } finally {
          finishPrefsLoad();
          renderBar();
          refreshDetailPillForPrefsChange();
        }
      });
    } catch (err) {
      finishPrefsLoad();
    }
  }

  async function saveAutoLineupPrefs(patch) {
    const cleanPatch = patch && typeof patch === "object" ? patch : {};
    // Optimistically merge partial patch onto local cache for instant bar feedback
    prefs = mergePrefsPatch(prefs, cleanPatch);
    renderBar();
    refreshDetailPillForPrefsChange();

    // Send ONLY the minimal partial patch so bg-companion merges onto authoritative stored prefs
    const res = await sendRuntimeMessage(
      {
        type: "PCG_SET_AUTO_LINEUP_PREFS",
        prefs: cleanPatch
      },
      2500
    );
    if (res && res.ok && res.prefs) {
      prefs = normalizePrefs(res.prefs);
      renderBar();
      refreshDetailPillForPrefsChange();
      return prefs;
    }

    // Fallback direct storage write only on explicit user toggle if SW RPC unavailable:
    // read latest stored prefs first so sibling modes are preserved
    const area = typeof chrome !== "undefined" && chrome && chrome.storage && chrome.storage.local ? chrome.storage.local : null;
    if (area && typeof area.set === "function") {
      try {
        if (typeof area.get === "function") {
          area.get([PREFS_STORAGE_KEY], (stored) => {
            void (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.lastError);
            const merged = mergePrefsPatch(stored && stored[PREFS_STORAGE_KEY] ? stored[PREFS_STORAGE_KEY] : prefs, cleanPatch);
            prefs = merged;
            renderBar();
            refreshDetailPillForPrefsChange();
            area.set({ [PREFS_STORAGE_KEY]: merged }, () => {
              void (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.lastError);
            });
          });
        } else {
          area.set({ [PREFS_STORAGE_KEY]: prefs }, () => {
            void (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.lastError);
          });
        }
      } catch (err) {
        // Ignore
      }
    }
    return prefs;
  }

  function isArceusSpeciesId(id) {
    const n = Number(id);
    return n === 493 || (Number.isInteger(n) && n >= 49300 && n <= 49317);
  }

  function isArceusChallenge(ctx) {
    return ctx?.key === "zone:493" || ctx?.mode === "wb_capture" || ctx?.mode === "wb_shield" ||
      Number(ctx?.zoneId) === 493 || isArceusSpeciesId(ctx?.bossId);
  }

  function isBorrowedSlot(slot) {
    return Boolean(slot && (slot.isLent || slot.is_lent || slot.borrowed || slot.lent || slot._borrowed ||
      String(slot.uid || "").startsWith("f:") || String(slot.sourceUid || "").startsWith("f:")));
  }

  const NO_ARCEUS_LOANS = "挑战阿尔宙斯不可借用好友宝可梦";
  const NO_FRIENDS = Object.freeze({ includeFriends: false, considerFriends: false, useFriends: false, maxFriends: 0 });

  function collectWorldBossExclusions(liveSave) {
    if (!liveSave || !Array.isArray(liveSave.mons)) return [];
    const out = [];
    for (let i = 0; i < liveSave.mons.length; i++) {
      const m = liveSave.mons[i];
      if (m && m.uid != null && (isArceusSpeciesId(m.id) || isBorrowedSlot(m))) {
        out.push(String(m.uid));
      }
    }
    return out;
  }

  function detectWbCaptureStage(doc, liveSave, headImgId) {
    let rawTier = 0;
    const wbzEliteBtn = doc && typeof doc.querySelector === "function"
      ? doc.querySelector("#wb-root [data-wbz-elite], [data-wbz-elite]")
      : null;
    if (wbzEliteBtn && wbzEliteBtn.dataset && wbzEliteBtn.dataset.wbzElite != null && wbzEliteBtn.dataset.wbzElite !== "") {
      const n = Number(wbzEliteBtn.dataset.wbzElite);
      if (Number.isFinite(n) && n >= 1 && n <= 6) rawTier = Math.floor(n);
    }
    let bossId = isArceusSpeciesId(headImgId) ? Number(headImgId) : null;
    if (!bossId && doc && typeof doc.querySelector === "function") {
      const wbRoot = doc.querySelector("#wb-root .wb-capv") || doc.querySelector(".wb-capv") || doc.querySelector("#wb-root");
      const foundId = extractImgBossId(wbRoot, (id) => isArceusSpeciesId(id));
      if (foundId) bossId = foundId;
    }
    if (!bossId && liveSave && liveSave.adv && liveSave.adv.zone && isArceusSpeciesId(liveSave.adv.zone.foe)) {
      bossId = Number(liveSave.adv.zone.foe);
    }
    const zone = liveSave?.adv?.zone;
    const active = isArceusSpeciesId(zone?.id);
    bossId ||= active ? Number(zone.id) : 493;
    if (!rawTier && active) {
      rawTier = zone.chroma ? 6 : Math.max(0, Math.min(5, Math.floor(Number(zone.elite) || 0)));
    } else if (!rawTier) {
      const wb = liveSave?.wb;
      const e493 = liveSave?.elite?.[493];
      const second = currentWbSecond(wb);
      const edition = wb?.ed ?? second?.ed;
      const current = record => record && (edition == null || record.ed == null || Number(record.ed) === Number(edition));
      const progress = current(e493) ? e493 : null;
      const cleared = Math.floor(Number(progress?.r?.t ?? progress?.t) || 0);
      const cx = progress?.cxf?.[bossId] ?? progress?.cx;
      const chroma = current(cx) && (cx.tries || cx.won || cx.uid);
      if (chroma && cx.uid) rawTier = 0;
      else if (cleared >= 5 || chroma) rawTier = 6;
      else if (cleared > 0) rawTier = cleared + 1;
      else if (wb?.two || second || (progress?.ed != null && edition != null && !progress.mc)) rawTier = 1;
    }
    return { bossId, tier: rawTier, rawTier };
  }

  // =========================================================================
  // 2. Dual-Signal Language-Independent Battle Identification (All 13+1 Modes)
  // =========================================================================
  function onDocumentClickCapture(ev) {
    if (!isContextValid()) return;
    if (observedPickerEl && observedPickerEl.isConnected === false) {
      attachPickerObserver();
    }
    if (!ev || !ev.target || typeof ev.target.closest !== "function") return;
    if (
      ev.target.closest("#" + BAR_HOST_ID) ||
      ev.target.closest("#" + PILL_HOST_ID) ||
      ev.target.closest("#" + WINRATE_HOST_ID)
    ) return;
    const mrSeeHit = ev.target.closest("[data-mr-see]");
    if (mrSeeHit) {
      lastClick = { ts: Date.now(), mrTeam: mrSeeHit.dataset.mrSee || null, mrTier: null };
      detailHandledSig = null;
      scheduleDetailScan();
      return;
    }
    const nonCombatHit = ev.target.closest(NON_COMBAT_TRIGGER_SELECTOR);
    if (nonCombatHit) {
      lastClick = { ts: Date.now(), nonCombat: true };
      return;
    }
    const hit = ev.target.closest(TRIGGER_SELECTOR);
    if (!hit) return;

    const d = hit.dataset || {};
    const evtHolder = d.evtId != null ? hit : hit.closest("[data-evt-id]");
    const record = {
      ts: Date.now(),
      nonCombat: false,
      lzTeam: d.lzTeam != null ? String(d.lzTeam) : null,
      lzTier: d.lzTier != null ? String(d.lzTier) : null,
      lzChroma: d.lzChroma != null ? String(d.lzChroma) : null,
      mrTeam: d.mrTeam != null ? String(d.mrTeam) : null,
      mrTier: d.mrTier != null ? String(d.mrTier) : null,
      lgTeam: d.lgTeam != null ? String(d.lgTeam) : null,
      raidEdit: d.raidEdit != null ? String(d.raidEdit) : null,
      raidGo: d.raidGo != null ? String(d.raidGo) : null,
      raidLend: d.raidLend != null ? String(d.raidLend) : null,
      f15Edit: d.f15Edit != null ? String(d.f15Edit) : null,
      ugSlot: d.ugSlot != null ? String(d.ugSlot) : null,
      wbPick: d.wbPick != null || hit.hasAttribute("data-wb-pick") ? String(d.wbPick ?? "1") : null,
      wbzTeam: d.wbzTeam != null || hit.hasAttribute("data-wbz-team") ? String(d.wbzTeam ?? "1") : null,
      crTeam: d.crTeam != null || hit.hasAttribute("data-cr-team") ? String(d.crTeam ?? "1") : null,
      bbTeam:
        d.bbTeam != null ||
        hit.hasAttribute("data-bb-team") ||
        (hit.classList && hit.classList.contains("bb-tiles"))
          ? String(d.bbTeam ?? "1")
          : null,
      evtId: evtHolder && evtHolder.dataset && evtHolder.dataset.evtId != null ? String(evtHolder.dataset.evtId) : null
    };
    lastClick = record;
  }

  function isNonCombatPicker(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc) return false;
    const picker = doc.querySelector("#evt-pick");
    if (!picker) return false;
    if (picker.classList && picker.classList.contains("tc-over")) return true;
    const dialog = picker.querySelector(".evt-pick");
    if (dialog && dialog.classList && dialog.classList.contains("compact")) return true;
    if (doc.querySelector("#screen-friends.active")) return true;
    const head = doc.querySelector("#evt-pick-head");
    if (head && head.querySelector(".evt-face")) return true;
    const headImg = head ? head.querySelector(".evt-leg img") : null;
    if (/friend-ball\.png/i.test(getAttrOrPropSrc(headImg))) return true;
    const recent = getRecentClick();
    if (recent && recent.nonCombat) {
      const hasCombatHead = Boolean(
        head && (
          head.querySelector(".evt-lv") ||
          head.querySelector(".evt-leg.ug-leg") ||
          head.querySelector(".evt-leg.wb-leg") ||
          head.querySelector(".evt-meta .type[data-type]")
        )
      );
      if (!hasCombatHead) return true;
    }
    return false;
  }

  function getRecentClick() {
    if (!lastClick) return null;
    if (Date.now() - lastClick.ts > CLICK_FRESH_MS) return null;
    return lastClick;
  }

  function getAttrOrPropSrc(img) {
    if (!img) return "";
    const attr = typeof img.getAttribute === "function" ? img.getAttribute("src") : "";
    return String(attr || img.src || "");
  }

  function parseBossIdFromImgSrc(src) {
    const s = String(src || "");
    if (!s) return null;
    const m = s.match(/(?:assets\/pokemon\/(?:art\/)?(?:shiny\/)?|\/)(\d+)\.(?:gif|png|webp)(?:[?#]|$)/i);
    if (!m) return null;
    const n = Number(m[1]);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function lzMatchesBoss(zoneId, bossId) {
    const z = Number(zoneId);
    const b = Number(bossId);
    if (!Number.isFinite(z) || !Number.isFinite(b) || z <= 0 || b <= 0) return false;
    if (z === b) return true;
    if (z >= 9000000 && z - 9000000 === b) return true;
    if (z === 386 && (b === 38601 || b === 38602 || b === 38603)) return true;
    return false;
  }

  function readDomTeamUids(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc) return [];
    const nodes = doc.querySelectorAll("#evt-team .slot.filled[data-uid]");
    const out = [];
    for (let i = 0; i < nodes.length; i++) {
      const uid = nodes[i] && nodes[i].dataset ? nodes[i].dataset.uid : null;
      if (uid != null && String(uid) !== "") out.push(String(uid));
    }
    return out;
  }

  function readLockedPcUids(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc) return [];
    const nodes = doc.querySelectorAll("#evt-pc .pc-cell.evt-lock[data-uid], #evt-lend .pc-cell.evt-lock[data-uid]");
    const out = [];
    for (let i = 0; i < nodes.length; i++) {
      const uid = nodes[i] && nodes[i].dataset ? nodes[i].dataset.uid : null;
      if (uid != null && String(uid) !== "") out.push(String(uid));
    }
    return dedupeStrings(out);
  }

  function extractUgTheme(head, bay, liveSave) {
    if (head) {
      const typeEls = head.querySelectorAll(".ug-foes .type[data-type]");
      if (typeEls && typeEls.length >= 3) {
        const types = [];
        for (let i = 0; i < typeEls.length; i++) {
          const t = String((typeEls[i].dataset && typeEls[i].dataset.type) || "").toLowerCase().trim();
          if (t) types.push(t);
        }
        const key = Array.from(new Set(types)).sort().join(",");
        if (UG_TYPE_SET_TO_THEME[key]) return UG_TYPE_SET_TO_THEME[key];
      }

      const legEl = head.querySelector(".evt-leg.ug-leg");
      const emojiText = legEl ? String(legEl.textContent || "") : "";
      if (emojiText.includes("\uD83C\uDF0A")) return "flooded"; // 🌊
      if (emojiText.includes("\uD83C\uDF0B")) return "volcanic"; // 🌋
      if (emojiText.includes("\uD83D\uDC8E")) return "crystal"; // 💎
      if (emojiText.includes("\uD83C\uDF11")) return "shadowy"; // 🌑
      if (emojiText.includes("\uD83C\uDFDB")) return "ancient"; // 🏛
      if (emojiText.includes("\u26CF")) return "tunnels"; // ⛏
      if (/[🌿🌱🌳🍃]/u.test(emojiText)) return "lush";
      if (/[🏭⚙]/u.test(emojiText)) return "industrial";
      if (/[❄🧊]/u.test(emojiText)) return "frozen";
      if (/[🦴💀☠]/u.test(emojiText)) return "ossuary";
      if (/[🥷🕶🕳🏴🦹]/u.test(emojiText)) return "hideout";
      if (/[☄🌠]/u.test(emojiText)) return "meteor";
    }

    const fromSave =
      (liveSave && liveSave.under && Array.isArray(liveSave.under.next) && liveSave.under.next[bay]) ||
      (liveSave && liveSave.under && liveSave.under.next && typeof liveSave.under.next === "object" && liveSave.under.next[bay]) ||
      (liveSave && liveSave.under && Array.isArray(liveSave.under.board) && liveSave.under.board[bay]) ||
      (liveSave && liveSave.under && Array.isArray(liveSave.under.themes) && liveSave.under.themes[bay]) ||
      "";
    return normalizeUgTheme(fromSave) || null;
  }

  const BLOC_STEP_LABELS_WEEKDAY = Object.freeze([
    "Lv.50", "Lv.70", "Lv.85", "Lv.100",
    "等阶I", "等阶II", "等阶III", "等阶IV", "等阶V",
    "等阶VI", "等阶VII", "等阶VIII", "等阶IX", "等阶X"
  ]);

  const BLOC_STEP_LABELS_WEEKEND = Object.freeze([
    "Lv.50", "Lv.70", "Lv.78", "Lv.85", "Lv.92", "Lv.100",
    "等阶I", "等阶I+", "等阶II", "等阶II+", "等阶III",
    "等阶IV", "等阶V", "等阶VI", "等阶VII", "等阶VIII", "等阶IX", "等阶X"
  ]);

  function formatBlocStepLabel(step, taste) {
    const idx = Math.floor(Number(step));
    if (!Number.isFinite(idx) || idx < 0) return "";
    const isWeekend = String(taste || "").toLowerCase().trim() === "all";
    const table = isWeekend ? BLOC_STEP_LABELS_WEEKEND : BLOC_STEP_LABELS_WEEKDAY;
    return table[Math.min(table.length - 1, idx)] || table[0];
  }

  function getParisDateKey(nowMs) {
    const d = nowMs != null ? new Date(nowMs) : new Date();
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Paris",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(d);
      let y = "";
      let m = "";
      let day = "";
      for (let i = 0; i < parts.length; i++) {
        if (parts[i].type === "year") y = parts[i].value;
        else if (parts[i].type === "month") m = parts[i].value;
        else if (parts[i].type === "day") day = parts[i].value;
      }
      if (y && m && day) return `${y}-${m}-${day}`;
    } catch (err) {
      // Fallback UTC below
    }
    return d.toISOString().slice(0, 10);
  }

  function resolveCandyFloorCamp(liveSave, typeKey) {
    const candy = liveSave && liveSave.candy && typeof liveSave.candy === "object" ? liveSave.candy : null;
    const hasRun = Boolean(candy && candy.run && typeof candy.run === "object");
    const runFloor = hasRun ? Number(candy.run.floor) : NaN;
    if (Number.isFinite(runFloor) && runFloor > 0) {
      const floor = Math.floor(runFloor);
      const camp = Math.min(1000, Math.floor(floor / 5) * 5 + 5);
      return { floor, camp };
    }
    const bestRaw =
      candy && candy.best && typeof candy.best === "object"
        ? Number(typeKey ? candy.best[typeKey] : 0)
        : Number(candy && candy.best);
    const floor = Math.max(1, Math.floor(Number.isFinite(bestRaw) && bestRaw > 0 ? bestRaw : 50));
    const camp = Math.min(1000, Math.floor(floor / 5) * 5 + 5);
    return { floor, camp };
  }

  function extractBlocTaste(src) {
    const s = String(src || "").toLowerCase();
    if (s.includes("mystery-candy")) return "all";
    if (s.includes("taste-spicy")) return "atk";
    if (s.includes("taste-sour")) return "def";
    if (s.includes("taste-dry")) return "spa";
    if (s.includes("taste-bitter")) return "spd";
    if (s.includes("taste-sweet")) return "spe";
    return null;
  }

  function detectBlocTasteFromContainer(container) {
    if (!container || typeof container.querySelectorAll !== "function") return null;
    const imgs = container.querySelectorAll("img");
    // Pass 1: Scan ALL images for mystery-candy.png FIRST (weekends render a single-flavor Va icon before mystery-candy!)
    for (let i = 0; i < imgs.length; i++) {
      if (extractBlocTaste(getAttrOrPropSrc(imgs[i])) === "all") {
        return "all";
      }
    }
    // Pass 2: Fall back to single weekday flavor taste-*.png
    for (let i = 0; i < imgs.length; i++) {
      const t = extractBlocTaste(getAttrOrPropSrc(imgs[i]));
      if (t) return t;
    }
    return null;
  }

  function resolveBlocDayAndRun(liveSave) {
    const parisDay = getParisDateKey();
    const bloc = liveSave && liveSave.bloc && typeof liveSave.bloc === "object" ? liveSave.bloc : null;
    const blocDay = bloc ? String(bloc.played || bloc.day || "").trim() : "";
    const rawDone = bloc ? (bloc.runs != null ? Number(bloc.runs) : Number(bloc.n)) : 0;
    const doneToday = blocDay === parisDay && Number.isFinite(rawDone) && rawDone > 0 ? Math.floor(rawDone) : 0;
    const run = Math.min(2, Math.max(1, doneToday + 1));
    return { parisDay, run };
  }

  function currentWbSecond(wb) {
    const second = wb?.s2;
    return second && typeof second === "object" &&
      (wb.ed == null || second.ed == null || Number(wb.ed) === Number(second.ed)) ? second : null;
  }

  function shieldFields(doc, liveSave) {
    const wb = liveSave?.wb, second = currentWbSecond(wb);
    const two = Boolean(wb?.two || second);
    const record = second || wb;
    const done = Math.max(0, Math.floor(Number(record?.n) || 0));
    return {
      two,
      bossType: two ? record.type ?? record.bossType ?? null : null,
      teamIndex: Math.min(2, done),
      attacksLeft: Math.max(0, 3 - done),
      boost: detectWbBoost(doc, record)
    };
  }

  function detectWbBoost(doc, record) {
    if (doc && typeof doc.querySelectorAll === "function") {
      const els = doc.querySelectorAll("#wb-root .wb-boost, .wb-boost");
      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        if (!el) continue;
        const dsBoost = el.dataset && el.dataset.boost != null ? Number(el.dataset.boost) : NaN;
        if (Number.isFinite(dsBoost) && dsBoost >= 1 && dsBoost <= 5) return dsBoost;
        const txt = String(el.textContent || "");
        const m = txt.match(/[×x]\s*(\d+(?:[.,]\d+)?)/i);
        if (m) {
          const parsed = Number(m[1].replace(",", "."));
          if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 5) return parsed;
        }
      }
    }
    const saveBoost = Number(record?.boost);
    if (Number.isFinite(saveBoost) && saveBoost >= 1 && saveBoost <= 5) {
      return saveBoost;
    }
    try {
      const snapRaw = root.localStorage ? root.localStorage.getItem("pc-wb-snap") : null;
      if (snapRaw) {
        const snap = JSON.parse(snapRaw);
        const snapBoost = Number(snap && (snap.boost != null ? snap.boost : snap.ed && snap.ed.boost));
        if (Number.isFinite(snapBoost) && snapBoost >= 1 && snapBoost <= 5) {
          return snapBoost;
        }
      }
    } catch (err) {
      // Ignore storage/parse errors
    }
    return 1;
  }

  function resolveLeagueTier(goLeague, reg, liveSave) {
    const tierRaw =
      goLeague && goLeague.dataset && goLeague.dataset.tier != null && goLeague.dataset.tier !== ""
        ? Number(goLeague.dataset.tier)
        : NaN;
    if (Number.isFinite(tierRaw) && tierRaw > 0) {
      return Math.min(5, Math.floor(tierRaw));
    }
    const regKey = reg ? String(reg).toLowerCase().trim() : "";
    const clearedObj = regKey && liveSave && liveSave.eliteLeague && liveSave.eliteLeague[regKey];
    const clearedRaw =
      clearedObj != null
        ? Number(typeof clearedObj === "object" ? clearedObj.t : clearedObj)
        : NaN;
    if (Number.isFinite(clearedRaw) && clearedRaw >= 5) {
      return 5;
    }
    if (goLeague && goLeague.disabled && /\bV\b|精英\s*V|Élite\s*V/i.test(String(goLeague.textContent || ""))) {
      return 5;
    }
    return 0;
  }

  function formatDamageRangeShort(low, high) {
    const lo = Number(low);
    const hi = Number(high);
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= 0) return "";
    if (hi >= 10000) {
      return `${(lo / 10000).toFixed(1)}~${(hi / 10000).toFixed(1)}万`;
    }
    return `${Math.round(lo)}~${Math.round(hi)}`;
  }

  function formatWinRateTransition(meta) {
    if (!meta || typeof meta !== "object") return "";
    const wr = meta.winRate != null && Number.isFinite(Number(meta.winRate)) ? Math.round(Number(meta.winRate)) : null;
    const liveWr =
      meta.liveWinRate != null && Number.isFinite(Number(meta.liveWinRate)) ? Math.round(Number(meta.liveWinRate)) : null;
    if (liveWr != null && wr != null && liveWr !== wr) {
      return `当前招式 ${liveWr}% → 调招后 ${wr}%`;
    }
    return "";
  }

  function stripBogusShinyLootLabel(text) {
    return String(text || "")
      .replace(/\s*[（(]\s*\+?\d+(?:\.\d+)?%\s*掉率\s*[）)]/g, "")
      .replace(/\s*[·•]\s*\+?\d+(?:\.\d+)?%\s*掉率/g, "")
      .replace(/\s*\+?\d+(?:\.\d+)?%\s*掉率/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function resolveCatchRateHint(mode, ctx, meta) {
    const rawPct = meta && meta.catchRatePct != null ? Number(meta.catchRatePct) : NaN;
    if (Number.isFinite(rawPct) && rawPct > 0 && rawPct < 100) {
      const pctTxt = Number.isInteger(rawPct) ? String(rawPct) : rawPct.toFixed(1).replace(/\.0$/, "");
      return ` (${pctTxt}% 捕获率)`;
    }
    if (mode === "wb_capture") {
      const t = Number(ctx && ctx.tier != null ? ctx.tier : meta && meta.tier);
      return t >= 1 && t <= 5 ? "" : " (1% 捕获率)";
    }
    if (mode === "megaraid" && Number(ctx && ctx.tier != null ? ctx.tier : meta && meta.tier) === 6) {
      return " (1% 捕获率)";
    }
    return "";
  }

  function formatCiLowNote(meta) {
    if (!meta || typeof meta !== "object") return "";
    const wr = meta.winRate != null && Number.isFinite(Number(meta.winRate)) ? Math.round(Number(meta.winRate)) : null;
    const ciLow = meta.winRateCiLow != null && Number.isFinite(Number(meta.winRateCiLow)) ? Number(meta.winRateCiLow) : null;
    if (wr === 100 && ciLow != null && ciLow < 99) {
      const txt = Number.isInteger(ciLow) ? String(ciLow) : ciLow.toFixed(1).replace(/\.0$/, "");
      return `95% 下界 ${txt}%`;
    }
    return "";
  }

  function formatCleanNum(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return "";
    return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
  }

  function extractRaidPanel(doc) {
    if (!doc) return "";
    const panels = doc.querySelectorAll("#raid-root > .rh-pn[data-pn]");
    for (let i = 0; i < panels.length; i++) {
      const p = panels[i];
      if (!p || p.hidden) continue;
      const pn = p.dataset && p.dataset.pn ? String(p.dataset.pn).trim() : "";
      if (pn) return pn;
    }
    const fallback = doc.querySelector("#raid-root .rh-pn[data-pn]");
    if (fallback && !fallback.hidden && fallback.dataset && fallback.dataset.pn) {
      return String(fallback.dataset.pn).trim();
    }
    return "";
  }

  function makeContext(fields) {
    return Object.assign(
      {
        mode: null,
        key: null,
        size: 6,
        bossId: null,
        zoneId: null,
        bypassLink: false,
        tier: 0,
        rawTier: 0,
        typeKey: null,
        floor: null,
        camp: null,
        taste: null,
        day: null,
        run: null,
        bay: null,
        theme: null,
        reg: null,
        fromFloor: null,
        teamIndex: null,
        attacksLeft: null,
        boost: null,
        splitRaid: false,
        maxOwn: null,
        maxFriends: null,
        includeFriends: null,
        lockedUids: [],
        excludeUids: []
      },
      fields,
      isArceusChallenge(fields) ? NO_FRIENDS : null
    );
  }

  function identifyContext(docOverride, saveOverride) {
    const doc = getDoc(docOverride);
    if (!doc) return null;

    const picker = doc.querySelector("#evt-pick");
    if (!picker || !picker.classList || !picker.classList.contains("open")) {
      return null;
    }
    if (isNonCombatPicker(doc)) {
      return null;
    }

    const liveSave = saveOverride || parseLiveSave();
    const head = doc.querySelector("#evt-pick-head");
    const teamEl = doc.querySelector("#evt-team");
    const goEl = doc.querySelector("#evt-go");
    const activeScreenEl = doc.querySelector(".screen.active");
    const activeScreen = activeScreenEl ? String(activeScreenEl.id || "") : "";
    const raidPn = activeScreen === "screen-raid" ? extractRaidPanel(doc) : "";
    const recent = getRecentClick();

    const headImg = head ? head.querySelector(".evt-leg img") : null;
    const headImgSrc = getAttrOrPropSrc(headImg);
    const headImgIdRaw = headImg && headImg.dataset ? Number(headImg.dataset.id) : NaN;
    const headImgId =
      Number.isFinite(headImgIdRaw) && headImgIdRaw > 0
        ? headImgIdRaw
        : parseBossIdFromImgSrc(headImgSrc);
    const slotCount = teamEl ? teamEl.querySelectorAll(".slot").length : 0;
    const isDuo = Boolean(teamEl && teamEl.classList && teamEl.classList.contains("duo"));
    const isGoVisible = Boolean(goEl && !goEl.hidden && (typeof goEl.getAttribute !== "function" || goEl.getAttribute("hidden") == null));
    const hasLegendsBadge = Boolean(head && head.querySelector(".evt-meta .evt-legends"));
    const hasChromaStar = Boolean(head && String(head.textContent || "").includes("\u2726"));
    const lockedUids = readLockedPcUids(doc);

    // 1. Underground (#evt-pick-head .evt-leg.ug-leg)
    if (
      (head && head.querySelector(".evt-leg.ug-leg")) ||
      (activeScreen === "screen-underground" && (recent?.ugSlot != null || slotCount === 3))
    ) {
      let bay = null;
      if (recent && recent.ugSlot != null) {
        const parsedBay = parseInt(String(recent.ugSlot).split(".")[0], 10);
        if (Number.isInteger(parsedBay) && parsedBay >= 0 && parsedBay <= 3) {
          bay = parsedBay;
        }
      }
      if (bay == null && head) {
        const h2 = head.querySelector("h2");
        const m = h2 ? String(h2.textContent || "").match(/\d+/) : null;
        if (m) {
          const idx = Number(m[0]) - 1;
          if (Number.isInteger(idx) && idx >= 0 && idx <= 3) bay = idx;
        }
      }
      if (bay == null) bay = 0;

      const theme = extractUgTheme(head, bay, liveSave);
      let fromFloor = null;
      const floorSelector = 'select[data-ug-from="' + bay + '"]';
      const fromSel = doc.querySelector("#evt-pick.open #evt-go " + floorSelector) || doc.querySelector("#ug-root " + floorSelector);
      if (fromSel && fromSel.value != null && fromSel.value !== "") {
        const n = Number(fromSel.value);
        if (Number.isFinite(n) && n > 0) fromFloor = Math.floor(n);
      }
      if (fromFloor == null && liveSave && liveSave.under) {
        const rawFrom =
          (Array.isArray(liveSave.under.from) && liveSave.under.from[bay]) ||
          (liveSave.under.from && typeof liveSave.under.from === "object" && liveSave.under.from[bay]) ||
          1;
        const n = Number(rawFrom);
        fromFloor = Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
      }
      if (fromFloor == null) fromFloor = 1;

      const curTeamSet = new Set(readDomTeamUids(doc));
      const excludeList = [];
      const eventTeams = liveSave && liveSave.eventTeams && typeof liveSave.eventTeams === "object" ? liveSave.eventTeams : null;
      if (eventTeams) {
        for (let b = 0; b < 4; b++) {
          if (b === bay) continue;
          const otherTeam = eventTeams["under:" + b];
          if (Array.isArray(otherTeam)) {
            for (const uid of otherTeam) {
              const s = String(uid || "").trim();
              if (s && !curTeamSet.has(s)) excludeList.push(s);
            }
          }
        }
      }

      return makeContext({
        mode: "underground",
        key: "under:" + bay,
        size: 3,
        bay,
        theme,
        reg: "sinnoh",
        fromFloor,
        lockedUids,
        excludeUids: dedupeStrings(excludeList)
      });
    }

    // 2. World Boss — Shield Attack Phase (#evt-pick-head .evt-leg.wb-leg)
    if (head && head.querySelector(".evt-leg.wb-leg")) {
      return makeContext({
        mode: "wb_shield",
        key: "wb",
        size: 6,
        bossId: 493,
        tier: 0,
        rawTier: 0,
        reg: "sinnoh",
        ...shieldFields(doc, liveSave),
        disallowArceus: true,
        excludeUids: dedupeStrings(collectWorldBossExclusions(liveSave)),
        lockedUids
      });
    }

    // 3. World Boss — Arceus Capture / Phase 2 Elite I-V / Stage 6 Shiny (#screen-raid.active + .rh-pn[data-pn="wb"])
    if (
      activeScreen === "screen-raid" &&
      raidPn === "wb" &&
      (Boolean(doc.querySelector("#wb-root .wb-capv, .wb-capv, #wb-root [data-wbz-elite]")) || isArceusSpeciesId(headImgId) || Boolean(recent && recent.wbzTeam))
    ) {
      const wbStage = detectWbCaptureStage(doc, liveSave, headImgId);
      return makeContext({
        mode: "wb_capture",
        disallowArceus: true,
        excludeUids: dedupeStrings(collectWorldBossExclusions(liveSave)),
        key: "zone:493",
        size: 6,
        bossId: wbStage.bossId,
        tier: wbStage.tier,
        rawTier: wbStage.rawTier,
        reg: "sinnoh",
        lockedUids
      });
    }

    // 4. Candy Tower (img[src*="rare-candy.png"] or .rh-pn[data-pn="candy"])
    if (
      /rare-candy\.png/i.test(headImgSrc) ||
      (activeScreen === "screen-raid" && raidPn === "candy")
    ) {
      const metaTypeEl = head ? head.querySelector(".evt-meta .type[data-type]") : null;
      const rootTypeEl = doc.querySelector("#candy-root .cr-type .type[data-type]");
      const typeKey =
        (metaTypeEl && metaTypeEl.dataset && metaTypeEl.dataset.type) ||
        (rootTypeEl && rootTypeEl.dataset && rootTypeEl.dataset.type) ||
        (liveSave && liveSave.candy && liveSave.candy.run && liveSave.candy.run.type) ||
        (liveSave && liveSave.candy && liveSave.candy.last && liveSave.candy.last.type) ||
        null;
      const normType = typeKey ? String(typeKey).toLowerCase().trim() : null;
      const { floor, camp } = resolveCandyFloorCamp(liveSave, normType);
      return makeContext({
        mode: "candy",
        key: "candy",
        size: 6,
        typeKey: normType,
        floor,
        camp,
        lockedUids
      });
    }

    // 5. Pokéblock Boss (.rh-pn[data-pn="bloc"] + 10 slots + taste img + #bloc-root .bb-boss img[src])
    if (
      (activeScreen === "screen-raid" && raidPn === "bloc") ||
      /taste-|mystery-candy\.png/i.test(headImgSrc) ||
      slotCount === 10
    ) {
      const { parisDay, run } = resolveBlocDayAndRun(liveSave);
      const blocLast = liveSave && liveSave.bloc && liveSave.bloc.last && typeof liveSave.bloc.last === "object"
        ? liveSave.bloc.last
        : null;
      const isBlocLastToday = Boolean(blocLast && String(blocLast.day || "").trim() === parisDay);
      const blocLegacy = liveSave && liveSave.blocInfo && typeof liveSave.blocInfo === "object"
        ? liveSave.blocInfo
        : null;
      const isBlocLegacyToday = Boolean(blocLegacy && String(blocLegacy.day || "").trim() === parisDay);
      let taste =
        detectBlocTasteFromContainer(head) ||
        extractBlocTaste(headImgSrc) ||
        detectBlocTasteFromContainer(doc.querySelector("#bloc-root"));
      if (!taste && isBlocLastToday && blocLast.taste) {
        taste = String(blocLast.taste).toLowerCase().trim();
      } else if (!taste && isBlocLegacyToday && blocLegacy.taste) {
        taste = String(blocLegacy.taste).toLowerCase().trim();
      }
      const bossImgs = doc.querySelectorAll("#bloc-root .bb-boss img");
      let bossId = null;
      for (let i = 0; i < bossImgs.length; i++) {
        const img = bossImgs[i];
        const byData = img && img.dataset && img.dataset.id ? Number(img.dataset.id) : NaN;
        if (Number.isFinite(byData) && byData > 0) {
          bossId = byData;
          break;
        }
        const bySrc = parseBossIdFromImgSrc(getAttrOrPropSrc(img));
        if (bySrc) {
          bossId = bySrc;
          break;
        }
      }
      if (!bossId && isBlocLastToday && Number.isFinite(Number(blocLast.boss)) && Number(blocLast.boss) > 0) {
        bossId = Number(blocLast.boss);
      } else if (!bossId && isBlocLegacyToday && Number.isFinite(Number(blocLegacy.boss)) && Number(blocLegacy.boss) > 0) {
        bossId = Number(blocLegacy.boss);
      }
      return makeContext({
        mode: "bloc",
        key: "bloc",
        size: 10,
        bossId,
        taste,
        day: parisDay,
        run,
        lockedUids
      });
    }

    // 6. Tuesday MegaRaid (.rh-pn[data-pn="mega"] + img[data-id] + [data-mr-team][data-mr-tier] + multi-boss [data-mr-see])
    if (activeScreen === "screen-raid" && raidPn === "mega") {
      const mrSeeActive = doc.querySelector('#mega-root [data-mr-see][aria-selected="true"]');
      const activeSeeId = mrSeeActive && mrSeeActive.dataset && mrSeeActive.dataset.mrSee ? Number(mrSeeActive.dataset.mrSee) : null;
      const mrBtnMatch = headImgId
        ? doc.querySelector('#mega-root [data-mr-team="' + cssEscape(headImgId) + '"]')
        : activeSeeId
          ? doc.querySelector('#mega-root [data-mr-team="' + cssEscape(activeSeeId) + '"]')
          : null;
      const mrBtnAny = mrBtnMatch || doc.querySelector("#mega-root [data-mr-team]");
      const bossId =
        headImgId ||
        (Number.isFinite(activeSeeId) && activeSeeId > 0 ? activeSeeId : null) ||
        Number(mrBtnAny?.dataset?.mrTeam) || Number(recent?.mrTeam) || null;

      let rawTier = null;
      if (recent && recent.mrTier != null && (!recent.mrTeam || !bossId || Number(recent.mrTeam) === Number(bossId))) {
        const t = Number(recent.mrTier);
        if (Number.isFinite(t) && t > 0) rawTier = t;
      }
      if (rawTier == null && Number(mrBtnAny?.dataset?.mrTeam) === bossId && mrBtnAny?.dataset?.mrTier != null) {
        const t = Number(mrBtnAny.dataset.mrTier);
        if (Number.isFinite(t) && t > 0) rawTier = t;
      }
      if (rawTier == null) rawTier = 1;
      const tier = rawTier === 7 ? 1 : rawTier;

      return makeContext({
        mode: "megaraid",
        key: bossId ? "zone:" + bossId : "zone:mega",
        size: 6,
        bossId: bossId || null,
        tier,
        rawTier,
        reg: "kalos",
        lockedUids
      });
    }

    // 7. Shiny Raid (.rh-pn[data-pn="chroma"] + v0.6.32 split 2 own + 4 lent or legacy duo)
    if (activeScreen === "screen-raid" && raidPn === "chroma") {
      const bossId = headImgId;
      let reg = (recent && (recent.raidEdit || recent.raidGo || recent.raidLend)) || null;
      if (!reg) {
        const dets = doc.querySelectorAll("#chroma-root .rc-det[data-rc]");
        if (bossId && dets.length > 0) {
          const needle = "/" + bossId + ".";
          for (let i = 0; i < dets.length; i++) {
            const det = dets[i];
            const imgs = det.querySelectorAll("img");
            let matched = false;
            for (let j = 0; j < imgs.length; j++) {
              const s = getAttrOrPropSrc(imgs[j]);
              if (s.includes(needle) || Number(imgs[j].dataset?.id) === bossId) {
                matched = true;
                break;
              }
            }
            if (matched && det.dataset && det.dataset.rc) {
              reg = String(det.dataset.rc);
              break;
            }
          }
        }
        if (!reg && dets.length === 1 && dets[0].dataset && dets[0].dataset.rc) {
          reg = String(dets[0].dataset.rc);
        }
      }
      const lendLineEl = doc.querySelector("#evt-lendline:not([hidden])");
      const lendLineText = lendLineEl ? String(lendLineEl.textContent || "") : "";
      const isSplitRaid = /\b\d+\s*\/\s*4\b/.test(lendLineText) || slotCount === 6;
      return makeContext({
        mode: "shiny_raid",
        key: reg ? "raid:" + reg : "raid",
        size: isSplitRaid ? 6 : 2,
        splitRaid: isSplitRaid,
        maxOwn: 2,
        maxFriends: isSplitRaid ? 4 : 0,
        includeFriends: isSplitRaid,
        bossId,
        tier: 0,
        rawTier: 0,
        reg: reg || null,
        lockedUids
      });
    }

    // 8. Fête 15 000 Raid (#screen-raid.active + no .rh-pn + #evt-team.duo + #evt-go:not([hidden]) + img[data-id] + reg)
    if (
      activeScreen === "screen-raid" &&
      !raidPn &&
      (isDuo || slotCount === 2) &&
      (isGoVisible || Boolean(recent && recent.f15Edit))
    ) {
      const bossId = headImgId;
      let reg = (recent && recent.f15Edit) || null;
      if (!reg) {
        const cards = doc.querySelectorAll(".f15-card");
        const needle = bossId ? "/" + bossId + "." : "";
        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          const editBtn = card.querySelector("[data-f15-edit]");
          if (!editBtn) continue;
          if (!bossId) {
            reg = editBtn.dataset.f15Edit || null;
            break;
          }
          const imgs = card.querySelectorAll("img");
          for (let j = 0; j < imgs.length; j++) {
            const s = getAttrOrPropSrc(imgs[j]);
            if (s.includes(needle) || Number(imgs[j].dataset?.id) === bossId) {
              reg = editBtn.dataset.f15Edit || null;
              break;
            }
          }
          if (reg) break;
        }
      }
      if (!reg) {
        const anyF15 = doc.querySelector("[data-f15-edit]");
        if (anyF15 && anyF15.dataset && anyF15.dataset.f15Edit) {
          reg = String(anyF15.dataset.f15Edit);
        }
      }
      if (!reg && bossId && liveSave && liveSave.fete15 && typeof liveSave.fete15 === "object") {
        for (const [k, v] of Object.entries(liveSave.fete15)) {
          if (v && (Number(v.boss) === bossId || Number(v.id) === bossId || Number(v) === bossId)) {
            reg = k;
            break;
          }
        }
      }
      return makeContext({
        mode: "fete15",
        key: reg ? "fete15:" + reg : "fete15",
        size: 2,
        bossId,
        tier: 0,
        rawTier: 0,
        reg: reg || null,
        lockedUids
      });
    }

    // 9. Elite League (#screen-map.active + img[src*="master-ball.png"] + [data-lg-team] + .mp-go[data-league][data-tier])
    if (
      /master-ball\.png/i.test(headImgSrc) ||
      (activeScreen === "screen-map" && !headImgId && Boolean(recent && recent.lgTeam))
    ) {
      const lgBtn = doc.querySelector("#map-root [data-lg-team]");
      const reg =
        (recent && recent.lgTeam) ||
        (lgBtn && lgBtn.dataset && lgBtn.dataset.lgTeam) ||
        (doc.querySelector("#map-root .mp-go[data-league]")?.dataset?.league) ||
        null;
      const goLeague =
        (reg && doc.querySelector('#map-root .mp-go[data-league="' + cssEscape(reg) + '"]')) ||
        doc.querySelector("#map-root .mp-go[data-league]");
      const tier = resolveLeagueTier(goLeague, reg, liveSave);
      return makeContext({
        mode: "league",
        key: reg ? "league:" + reg : "league",
        size: 6,
        bossId: null,
        tier,
        rawTier: tier,
        reg: reg || null,
        lockedUids
      });
    }

    // 10 & 11. LegendZone & MegaChapter (#screen-map.active + img[data-id])
    if (activeScreen === "screen-map" && (headImgId || (recent && recent.lzTeam))) {
      const bossId = headImgId;
      let lzTeamStr = null;
      let lzTierStr = null;
      let lzChromaStr = null;

      if (recent && recent.lzTeam != null && (!bossId || lzMatchesBoss(recent.lzTeam, bossId))) {
        lzTeamStr = recent.lzTeam;
        lzTierStr = recent.lzTier;
        lzChromaStr = recent.lzChroma;
      } else {
        const lzBtns = Array.from(doc.querySelectorAll("#map-root [data-lz-team]"));
        let chosen = null;
        if (lzBtns.length > 0) {
          const matchingBoss = bossId ? lzBtns.filter((b) => lzMatchesBoss(b.dataset?.lzTeam, bossId)) : lzBtns;
          const pool = matchingBoss.length > 0 ? matchingBoss : lzBtns;
          if (hasLegendsBadge) {
            chosen =
              (hasChromaStar ? pool.find((b) => b.dataset?.lzChroma === "1") : pool.find((b) => b.dataset?.lzTier != null && b.dataset.lzTier !== "" && b.dataset?.lzChroma !== "1")) ||
              pool.find((b) => b.dataset?.lzChroma === "1") ||
              pool.find((b) => b.dataset?.lzTier != null && b.dataset.lzTier !== "") ||
              pool[0];
          } else {
            chosen =
              pool.find((b) => !b.dataset?.lzTier && b.dataset?.lzChroma !== "1") ||
              pool[0];
          }
        }
        if (chosen && chosen.dataset) {
          lzTeamStr = chosen.dataset.lzTeam != null ? String(chosen.dataset.lzTeam) : null;
          lzTierStr = chosen.dataset.lzTier != null ? String(chosen.dataset.lzTier) : null;
          lzChromaStr = chosen.dataset.lzChroma != null ? String(chosen.dataset.lzChroma) : null;
        }
      }

      let zoneId = lzTeamStr != null ? Number(lzTeamStr) : NaN;
      if (!Number.isFinite(zoneId) || zoneId <= 0) {
        zoneId = isMegaChapterBossId(bossId)
          ? 9000000 + bossId
          : bossId;
      }

      if (Number.isFinite(zoneId) && zoneId >= 9000000) {
        const resolvedBossId = bossId || zoneId - 9000000;
        return makeContext({
          mode: "megachapter",
          key: "zone:" + zoneId,
          size: 6,
          bossId: resolvedBossId,
          zoneId,
          bypassLink: true,
          tier: 0,
          rawTier: 0,
          lockedUids
        });
      }

      let tier = 0;
      if (String(lzChromaStr) === "1") {
        tier = 6;
      } else if (lzTierStr != null && lzTierStr !== "") {
        const n = Number(lzTierStr);
        tier = Number.isFinite(n) && n >= 0 ? n : 0;
      } else if (hasLegendsBadge) {
        const goElMap =
          (zoneId && doc.querySelector('#map-root .mp-go[data-zone="' + cssEscape(zoneId) + '"][data-tier]')) ||
          doc.querySelector("#map-root .mp-go[data-zone][data-tier]");
        const goTier = goElMap && goElMap.dataset ? Number(goElMap.dataset.tier) : NaN;
        tier = Number.isFinite(goTier) && goTier > 0 ? goTier : 1;
      }

      return makeContext({
        mode: "legend",
        key: zoneId ? "zone:" + zoneId : bossId ? "zone:" + bossId : "zone",
        size: 6,
        bossId: bossId || zoneId || null,
        tier,
        rawTier: tier,
        lockedUids
      });
    }

    // 12. Legacy Timed Event (#screen-event.active + img[data-id])
    if (activeScreen === "screen-event" && (headImgId || (recent && recent.evtId))) {
      const bossId = headImgId || (recent && recent.evtId ? Number(recent.evtId) : null);
      const key = bossId ? String(bossId) : String((recent && recent.evtId) || "");
      return makeContext({
        mode: "event",
        key,
        size: 6,
        bossId: Number.isFinite(bossId) && bossId > 0 ? bossId : null,
        tier: 0,
        rawTier: 0,
        lockedUids
      });
    }

    return null;
  }

  // =========================================================================
  // 3. Solving Strategy (Lite Planner Path A for Underground + SW Solver)
  // =========================================================================
  function trySolveUndergroundFromLitePlanner(ctx, liveSave) {
    try {
      const planner = root.PCC && root.PCC.planner;
      if (!planner || typeof planner.current !== "function" || !liveSave) return null;
      const plan = planner.current(liveSave);
      if (!plan || !plan.ok || !Array.isArray(plan.slots)) return null;

      const wantTheme = normalizeUgTheme(ctx.theme);
      const slot = plan.slots.find((sl) => {
        if (!sl || Number(sl.bay) !== Number(ctx.bay)) return false;
        if (wantTheme && sl.theme && normalizeUgTheme(sl.theme) !== wantTheme) return false;
        return true;
      });
      if (!slot || !Array.isArray(slot.team) || slot.team.length !== 3) return null;
      // Never auto-equip Mega Stones: only reuse Lite plan slots with zero pending stone wear actions
      if (Array.isArray(slot.changes) && slot.changes.length > 0) return null;

      const uids = dedupeStrings(slot.team.map((m) => (m && m.uid != null ? String(m.uid) : "")));
      if (uids.length !== 3) return null;

      const boxSet = new Set((liveSave.mons || []).map((m) => String(m.uid)));
      const friends = root.PCC?.friends;
      if (ctx.considerFriends !== false && planner.getConfig?.().considerFriends !== false) {
        for (const m of friends?.offers(liveSave) || []) {
          if (!friends.reason(liveSave, m)) boxSet.add(String(m.uid));
        }
      }
      const lockedSet = new Set(dedupeStrings([...(ctx.lockedUids || []), ...(ctx.excludeUids || [])]));
      const curTeamSet = new Set(readDomTeamUids());

      for (const uid of uids) {
        if (!boxSet.has(uid)) return null;
        if (lockedSet.has(uid) && !curTeamSet.has(uid)) return null;
      }

      const floors = Number(slot.floors);
      const from = Number(slot.from) || ctx.fromFloor || 1;
      const reviewMean =
        slot.review && Number.isFinite(Number(slot.review.mean)) && Number(slot.review.mean) > 0
          ? Math.round(Number(slot.review.mean))
          : null;
      const reviewP20 =
        slot.review && Number.isFinite(Number(slot.review.p20)) && Number(slot.review.p20) > 0
          ? Math.round(Number(slot.review.p20))
          : null;
      const useReviewMean = Boolean(plan.online && reviewMean != null);
      const singleSeedFloor = !useReviewMean && Number.isFinite(floors) && floors > 0 ? Math.round(floors) : null;
      const runN = slot.runN ?? null;
      let summary = "Lite 方案（3 人队）";
      if (useReviewMean) {
        summary = reviewP20 != null ? `Lite 方案 · 预计均 ${reviewMean}F (P20 ${reviewP20}F)` : `Lite 方案 · 预计均 ${reviewMean}F`;
      } else if (singleSeedFloor != null) {
        const runTag = runN != null ? ` #${runN}` : "";
        summary = `单局模拟${runTag}：${singleSeedFloor}F${reviewP20 != null ? ` · P20 ${reviewP20}F` : ""}`;
      }

      return {
        ok: true,
        source: "lite-planner",
        mode: "underground",
        uids,
        slots: slot.team.map((m) => ({
          uid: String(m.uid),
          sourceUid: String(m.uid),
          id: m.id,
          baseId: getDexNum(m.id) || Number(m.id) || 0,
          name: getMonDisplayName(m.id, m),
          level: m.level,
          rank: m.rank,
          shiny: Boolean(m.shiny),
          ...(m.lent ? { isLent:true, lentFrom:m.lent.from, lentName:m.lent.name, lootBonus:m.friendBonus } : {}),
          dmgPct: null,
          unmegaNeeded: false,
          ban: []
        })),
        summary,
        statusBanDiff: [],
        meta: {
          avgFloor: useReviewMean ? reviewMean : null,
          singleSeedFloor,
          p20Floor: reviewP20,
          fromFloor: from,
          runN,
          ms: 0,
          cached: true
        }
      };
    } catch (err) {
      return null;
    }
  }

  function formatSolveMetric(res, ctx) {
    if (!res || typeof res !== "object") return "";
    const meta = res.meta && typeof res.meta === "object" ? res.meta : {};
    const mode = (ctx && ctx.mode) || res.mode || "";
    const wrTransition = formatWinRateTransition(meta);
    const catchHint = resolveCatchRateHint(mode, ctx, meta);
    const ciLowNote = formatCiLowNote(meta);
    const bossShinyPct = Number(meta.tier) >= 6 ? "+15%" : "+10%";
    const bossShinyTag = meta.bossShiny === true ? `✦闪光Boss(${bossShinyPct})` : "";

    if (mode === "candy" && meta.avgFloor != null && Number.isFinite(Number(meta.avgFloor))) {
      const candyParts = [`预计均 ${formatCleanNum(meta.avgFloor)}F`];
      if (meta.p20Floor != null && Number.isFinite(Number(meta.p20Floor))) {
        candyParts.push(`P20 ${Math.round(Number(meta.p20Floor))}F`);
      }
      if (meta.avgCandy != null && Number.isFinite(Number(meta.avgCandy))) {
        candyParts.push(`约 ${formatCleanNum(meta.avgCandy)} 糖`);
      }
      return candyParts.join(" · ");
    }

    if (typeof res.summary === "string" && res.summary.trim()) {
      let text = res.summary.trim();
      if (mode === "shiny_raid") {
        text = stripBogusShinyLootLabel(text);
      }
      if (wrTransition && !text.includes("当前招式") && !text.includes("调招后")) {
        if (/胜率\s*\d+(?:\.\d+)?%/.test(text)) {
          text = text.replace(/胜率\s*\d+(?:\.\d+)?%/, wrTransition);
        } else {
          text += " · " + wrTransition;
        }
      }
      if (catchHint && !text.includes("捕获率")) {
        if (/(?:胜率|调招后)\s*\d+(?:\.\d+)?%/.test(text)) {
          text = text.replace(/((?:胜率|调招后)\s*\d+(?:\.\d+)?%)/, "$1" + catchHint);
        } else {
          text += catchHint;
        }
      }
      if (ciLowNote && !text.includes("下界") && !/\bCI\b/i.test(text)) {
        text += ` (${ciLowNote})`;
      }
      if (bossShinyTag && !text.includes("闪光Boss") && !text.includes("✦闪光")) {
        text += " · " + bossShinyTag;
      }
      if (mode === "bloc") {
        const stepLabel =
          (typeof meta.stepLabel === "string" && meta.stepLabel.trim()) ||
          (meta.step != null && Number.isFinite(Number(meta.step))
            ? formatBlocStepLabel(meta.step, meta.taste || (ctx && ctx.taste))
            : "");
        if (stepLabel && /预计第\s*\d+\s*阶/.test(text)) {
          text = text.replace(/预计第\s*\d+\s*阶/, `预计 ${stepLabel}`);
        }
        const p20Label =
          (typeof meta.p20StepLabel === "string" && meta.p20StepLabel.trim()) ||
          (meta.p20Step != null && Number.isFinite(Number(meta.p20Step))
            ? formatBlocStepLabel(meta.p20Step, meta.taste || (ctx && ctx.taste))
            : "");
        if (p20Label && p20Label !== stepLabel && !text.includes("P20")) {
          text += ` · P20 ${p20Label}`;
        }
      }
      if (mode === "underground" && meta.p20Floor != null && Number.isFinite(Number(meta.p20Floor)) && !text.includes("P20")) {
        text += ` · P20 ${Math.round(Number(meta.p20Floor))}F`;
      }
      if (mode === "wb_shield") {
        const dmgLow = meta.damageLow != null ? meta.damageLow : meta.low;
        const dmgHigh = meta.damageHigh != null ? meta.damageHigh : meta.high;
        const rangeTxt = formatDamageRangeShort(dmgLow, dmgHigh);
        if (rangeTxt && !/[~–-]/.test(text)) {
          text += ` (${rangeTxt})`;
        }
      }
      return text;
    }

    const parts = [];
    if (wrTransition) {
      parts.push(wrTransition + catchHint + (ciLowNote ? ` (${ciLowNote})` : ""));
    } else if (meta.winRate != null && Number.isFinite(Number(meta.winRate))) {
      // Solver metadata is already a percentage, including 1% and fractional values like 99.5%.
      parts.push("胜率 " + formatCleanNum(meta.winRate) + "%" + catchHint + (ciLowNote ? ` (${ciLowNote})` : ""));
    }
    if (bossShinyTag) {
      parts.push(bossShinyTag);
    }
    if (meta.avgHpPct != null && Number.isFinite(Number(meta.avgHpPct))) {
      parts.push("均剩 HP " + Math.round(Number(meta.avgHpPct)) + "%");
    }
    if (meta.avgTurns != null && Number.isFinite(Number(meta.avgTurns))) {
      parts.push("均 " + Number(meta.avgTurns).toFixed(1) + " 回");
    }
    if (meta.singleSeedFloor != null && Number.isFinite(Number(meta.singleSeedFloor)) && meta.avgFloor == null) {
      const runTag = meta.runN != null ? ` #${meta.runN}` : "";
      parts.push(`单局模拟${runTag}：${Math.round(Number(meta.singleSeedFloor))}F`);
    } else if (meta.avgFloor != null && Number.isFinite(Number(meta.avgFloor))) {
      parts.push("预计均 " + formatCleanNum(meta.avgFloor) + "F");
    }
    if (meta.p20Floor != null && Number.isFinite(Number(meta.p20Floor))) {
      parts.push("P20 " + Math.round(Number(meta.p20Floor)) + "F");
    }
    if (meta.avgCandy != null && Number.isFinite(Number(meta.avgCandy))) {
      parts.push(`约 ${formatCleanNum(meta.avgCandy)} 糖`);
    }
    if (!parts.length && (mode === "bloc" || meta.stepLabel || meta.step != null)) {
      const stepLabel =
        (typeof meta.stepLabel === "string" && meta.stepLabel.trim()) ||
        (meta.step != null && Number.isFinite(Number(meta.step))
          ? formatBlocStepLabel(meta.step, meta.taste || (ctx && ctx.taste))
          : "");
      if (stepLabel) {
        const rbTxt = meta.rainbow != null && Number.isFinite(Number(meta.rainbow)) ? ` (${Math.round(Number(meta.rainbow))} 彩虹)` : "";
        parts.push(`预计 ${stepLabel}${rbTxt}`);
        const p20Label =
          (typeof meta.p20StepLabel === "string" && meta.p20StepLabel.trim()) ||
          (meta.p20Step != null && Number.isFinite(Number(meta.p20Step))
            ? formatBlocStepLabel(meta.p20Step, meta.taste || (ctx && ctx.taste))
            : "");
        if (p20Label && p20Label !== stepLabel) {
          parts.push(`P20 ${p20Label}`);
        }
      }
    }
    if (!parts.length && mode === "wb_shield") {
      const rangeTxt = formatDamageRangeShort(meta.damageLow ?? meta.low, meta.damageHigh ?? meta.high);
      if (rangeTxt) parts.push("预计破盾 " + rangeTxt);
      else if (meta.damage != null && Number.isFinite(Number(meta.damage))) parts.push("预计破盾 " + formatDamageShort(meta.damage));
    }
    if (!parts.length && meta.power != null && Number.isFinite(Number(meta.power))) {
      parts.push("战力 " + Math.round(Number(meta.power)));
    }
    if (parts.length) return parts.join(" · ");
    const label = MODE_LABELS[mode] || "推荐阵容";
    const cnt = Array.isArray(res.uids) ? res.uids.length : (ctx && ctx.size) || 0;
    return cnt > 0 ? `${label} ${cnt} 人队` : label;
  }

  async function requestBattleSolution(ctx, opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    const noCache = Boolean(options.noCache);
    const saveRaw = readRawSave();
    const liveSave = parseLiveSave(saveRaw);
    if (!saveRaw || !liveSave) {
      return { ok: false, error: "未读取到有效的本地游戏存档" };
    }

    const worldBoss = isArceusChallenge(ctx);
    if (!worldBoss && ctx.mode === "underground" && !noCache) {
      const litePlan = trySolveUndergroundFromLitePlanner(ctx, liveSave);
      if (litePlan && litePlan.ok && Array.isArray(litePlan.uids) && litePlan.uids.length > 0) {
        return litePlan;
      }
    }

    const solveReq = Object.assign({}, ctx, {
      allowUnequipMega: isExpUnmegaEnabled(),
      noCache
    });
    const wbExcluded = worldBoss ? collectWorldBossExclusions(liveSave) : [];
    if (worldBoss) {
      Object.assign(solveReq, NO_FRIENDS, { friends: [] });
      solveReq.disallowArceus = true;
      solveReq.excludeUids = dedupeStrings([...(Array.isArray(solveReq.excludeUids) ? solveReq.excludeUids : []), ...wbExcluded]);
    } else if (ctx.mode === "underground") {
      solveReq.considerFriends = ctx.considerFriends ?? root.PCC?.planner?.getConfig?.().considerFriends ?? false;
      if (root.PCC?.friends) solveReq.friends = solveReq.considerFriends ? root.PCC.friends.list(liveSave) : [];
    }

    const res = await sendRuntimeMessage(
      {
        type: "PCG_SOLVE_BATTLE_TEAM",
        saveRaw,
        req: solveReq
      },
      SOLVE_TIMEOUT_MS
    );

    if (!res || !res.ok) {
      if (res && res.unsupported) {
        const reason = String(res.reason || res.error || "当前首领暂不支持自动模拟配队");
        return {
          ok: false,
          unsupported: true,
          reason,
          error: reason
        };
      }
      return {
        ok: false,
        error: (res && res.error) || "配队求解失败"
      };
    }

    let recommendation = res;
    if (worldBoss) {
      // Shield wave switches read meta.waves directly, so filter each team too.
      const blocked = new Set(wbExcluded);
      const waves = Array.isArray(res.meta?.waves) ? res.meta.waves : [];
      for (const team of [res, ...waves]) {
        for (const slot of team.slots || []) {
          if (!isArceusSpeciesId(slot?.id) && !isBorrowedSlot(slot)) continue;
          if (slot.uid != null) blocked.add(String(slot.uid));
          if (slot.sourceUid != null) blocked.add(String(slot.sourceUid));
        }
      }
      const filterTeam = team => ({
        ...team,
        uids: dedupeStrings(team.uids || []).filter(uid => !uid.startsWith("f:") && !blocked.has(uid)),
        slots: team.slots?.filter(slot => slot && !isArceusSpeciesId(slot.id) && !isBorrowedSlot(slot) &&
          !blocked.has(String(slot.uid)) && !blocked.has(String(slot.sourceUid)))
      });
      recommendation = filterTeam(res);
      if (waves.length) {
        const filtered = waves.map(filterTeam).filter(team => team.uids.length);
        recommendation.meta = { ...res.meta, waves: filtered, remainingWaves: filtered.length };
      }
    }
    const uids = dedupeStrings(Array.isArray(recommendation.uids) ? recommendation.uids : []);
    if (!uids.length) {
      return {
        ok: false,
        error: res.error || "当前没有符合该模式规则的可上阵精灵"
      };
    }

    return Object.assign({}, recommendation, {
      ok: true,
      source: res.source || "sw-solver",
      uids
    });
  }

  // =========================================================================
  // 4. Exact Real-Game DOM Tap Engine (#evt-pick.open)
  // =========================================================================
  function isPickerOpen(docOverride) {
    const doc = getDoc(docOverride);
    const picker = doc ? doc.querySelector("#evt-pick") : null;
    return Boolean(
      picker &&
      picker.isConnected !== false &&
      picker.classList &&
      picker.classList.contains("open") &&
      !picker.hidden
    );
  }

  function isElVisible(el) {
    if (!el || el.isConnected === false || el.disabled || el.hidden) return false;
    if (typeof el.getAttribute === "function" && el.getAttribute("aria-disabled") === "true") return false;
    if (typeof el.getClientRects === "function") {
      const rects = el.getClientRects();
      if (rects && rects.length === 0) return false;
    }
    if (typeof root.getComputedStyle === "function") {
      try {
        const cs = root.getComputedStyle(el);
        if (cs && (cs.visibility === "hidden" || cs.display === "none")) return false;
      } catch (err) {
        // Ignore
      }
    }
    return true;
  }

  function getTapPoint(el) {
    if (el && typeof el.getBoundingClientRect === "function") {
      try {
        const r = el.getBoundingClientRect();
        if (r && (r.width > 0 || r.height > 0)) {
          return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
        }
      } catch (err) {
        // Fallback below
      }
    }
    return { x: 16, y: 16 };
  }

  function dispatchPointerTap(el, docOverride) {
    if (!el || typeof el.dispatchEvent !== "function") return;
    if (typeof el.scrollIntoView === "function") {
      try {
        el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      } catch (err) {
        try {
          el.scrollIntoView({ block: "nearest" });
        } catch (err2) {
          // Ignore
        }
      }
    }
    const pt = getTapPoint(el);
    const downInit = {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      pointerType: "mouse",
      pointerId: 19,
      button: 0,
      buttons: 1,
      clientX: pt.x,
      clientY: pt.y
    };
    const upInit = Object.assign({}, downInit, { buttons: 0 });
    const EvCtor =
      typeof root.PointerEvent === "function"
        ? root.PointerEvent
        : typeof root.MouseEvent === "function"
          ? root.MouseEvent
          : null;
    const downEv = EvCtor ? new EvCtor("pointerdown", downInit) : Object.assign({ type: "pointerdown" }, downInit);
    const upEv = EvCtor ? new EvCtor("pointerup", upInit) : Object.assign({ type: "pointerup" }, upInit);
    el.dispatchEvent(downEv);
    const doc = getDoc(docOverride);
    if (el.isConnected !== false) {
      el.dispatchEvent(upEv);
    } else if (doc && typeof doc.dispatchEvent === "function") {
      doc.dispatchEvent(upEv);
    }
  }

  function dispatchInputValue(inputEl, value) {
    if (!inputEl) return;
    inputEl.value = String(value);
    const EvCtor = typeof root.Event === "function" ? root.Event : null;
    const ev = EvCtor ? new EvCtor("input", { bubbles: true }) : { type: "input", bubbles: true };
    if (typeof inputEl.dispatchEvent === "function") {
      inputEl.dispatchEvent(ev);
    }
  }

  async function waitUntil(pred, timeoutMs, pollMs, checkGuard) {
    const start = Date.now();
    const interval = Math.max(5, Number(pollMs) || POLL_INTERVAL_MS);
    while (true) {
      if (checkGuard) {
        const abortReason = checkGuard();
        if (abortReason) return { ok: false, aborted: true, abortReason };
      }
      const val = pred();
      if (val) return { ok: true, value: val };
      if (Date.now() - start >= timeoutMs) {
        return { ok: false, timedOut: true };
      }
      await sleep(interval);
    }
  }

  function clickSafe(el) {
    if (!el) return false;
    if (typeof el.click === "function") {
      el.click();
      return true;
    }
    if (typeof el.dispatchEvent === "function") {
      const EvCtor = typeof root.MouseEvent === "function" ? root.MouseEvent : typeof root.Event === "function" ? root.Event : null;
      const ev = EvCtor ? new EvCtor("click", { bubbles: true, cancelable: true }) : { type: "click", bubbles: true };
      el.dispatchEvent(ev);
      return true;
    }
    return false;
  }

  async function ensureEvtTab(doc, targetTab, checkGuard) {
    if (!doc) return false;
    const tab = targetTab === "lend" ? "lend" : "pc";
    const tabBtn = doc.querySelector('#evt-seg:not([hidden]) [data-tab="' + tab + '"]');
    if (!tabBtn) {
      return tab === "pc";
    }
    const gridId = tab === "lend" ? "evt-lend" : "evt-pc";
    const isReady = () => {
      const btn = doc.querySelector('#evt-seg:not([hidden]) [data-tab="' + tab + '"]');
      const grid = doc.getElementById ? doc.getElementById(gridId) : doc.querySelector("#" + gridId);
      return Boolean(btn && btn.classList && btn.classList.contains("on") && grid && !grid.hidden);
    };
    if (isReady()) return true;
    clickSafe(tabBtn);
    await sleepRaf();
    const waitRes = await waitUntil(isReady, 450, 20, checkGuard);
    return Boolean(waitRes && waitRes.ok);
  }

  async function findPcCellWithScroll(doc, gridEl, uid, checkGuard) {
    if (!doc || !gridEl || !uid) return null;
    const sel = '.pc-cell[data-uid="' + cssEscape(uid) + '"]';
    const direct = gridEl.querySelector(sel);
    if (direct) return direct;

    let isInnerScrollable = false;
    try {
      const cs = typeof root.getComputedStyle === "function" ? root.getComputedStyle(gridEl) : null;
      isInnerScrollable =
        Boolean(cs && (cs.overflowY === "auto" || cs.overflowY === "scroll")) &&
        (gridEl.scrollHeight || 0) > (gridEl.clientHeight || 0) + 1;
    } catch (err) {
      isInnerScrollable = (gridEl.scrollHeight || 0) > (gridEl.clientHeight || 0) + 1;
    }

    const EvCtor = typeof root.Event === "function" ? root.Event : null;
    const emitScroll = (target) => {
      if (!target || typeof target.dispatchEvent !== "function") return;
      const ev = EvCtor ? new EvCtor("scroll", { bubbles: true }) : { type: "scroll", bubbles: true };
      target.dispatchEvent(ev);
    };

    if (isInnerScrollable) {
      const origTop = gridEl.scrollTop || 0;
      const maxTop = Math.max(0, (gridEl.scrollHeight || 0) - (gridEl.clientHeight || 0));
      const step = Math.max(120, Math.floor((gridEl.clientHeight || 300) * 0.72));
      for (let y = 0; y <= maxTop + step; y += step) {
        if (checkGuard && checkGuard()) break;
        gridEl.scrollTop = Math.min(maxTop, y);
        emitScroll(gridEl);
        await sleepRaf();
        await sleepRaf();
        const found = gridEl.querySelector(sel);
        if (found) return found;
        if (y >= maxTop) break;
      }
      gridEl.scrollTop = origTop;
      emitScroll(gridEl);
      return null;
    }

    const scroller = doc.querySelector("#evt-pick .evt-pick") || null;
    if (scroller && (scroller.scrollHeight || 0) > (scroller.clientHeight || 0) + 1) {
      const origTop = scroller.scrollTop || 0;
      const maxTop = Math.max(0, (scroller.scrollHeight || 0) - (scroller.clientHeight || 0));
      const step = Math.max(160, Math.floor((scroller.clientHeight || 420) * 0.65));
      for (let y = 0; y <= maxTop + step; y += step) {
        if (checkGuard && checkGuard()) break;
        scroller.scrollTop = Math.min(maxTop, y);
        emitScroll(scroller);
        await sleepRaf();
        await sleepRaf();
        const found = gridEl.querySelector(sel);
        if (found) return found;
        if (y >= maxTop) break;
      }
      scroller.scrollTop = origTop;
      emitScroll(scroller);
    }
    return null;
  }

  function openMonDetailNative(docOverride, uid, onWarn, saveOverride) {
    const doc = getDoc(docOverride);
    if (!doc || !uid || doc.querySelector(PLAYER_MODAL_SELECTOR)) return false;
    const targetUid = String(uid).trim();
    if (!targetUid || targetUid.startsWith("f:")) {
      if (typeof onWarn === "function") onWarn("好友借用宝可梦不可修改详情。", true);
      return false;
    }

    const liveSave = saveOverride || parseLiveSave();
    if (liveSave) {
      const away = getMonAwayState(liveSave, targetUid);
      if (!away.inBox && (away.away === "underground" || away.away === "pension")) {
        if (typeof onWarn === "function") {
          onWarn("该宝可梦当前处于地下远征或培育屋外出状态，无法直接在详情页修改。", true);
        }
        return false;
      }
    }

    ensureModalZFixStyle(doc);
    attachModalRootObserver(doc);

    const escapedUid = cssEscape(targetUid);
    const pcGrid = doc.getElementById ? doc.getElementById("pc-grid") : doc.querySelector("#pc-grid");
    const existingCell = pcGrid ? pcGrid.querySelector('.pc-cell[data-uid="' + escapedUid + '"]:not([data-out])') : null;
    if (existingCell) {
      clickSafe(existingCell);
      return true;
    }

    if (pcGrid && typeof doc.createElement === "function") {
      // Light-DOM temp .pc-cell inside #pc-grid triggers live_app's delegated monDetail()
      // AND populates qol-experimental.js lastClickedUid across Shadow DOM automatically.
      const tempCell = doc.createElement("div");
      tempCell.className = "pc-cell";
      tempCell.dataset.uid = targetUid;
      tempCell.style.display = "none";
      pcGrid.appendChild(tempCell);
      try {
        clickSafe(tempCell);
      } finally {
        if (tempCell.parentNode) tempCell.parentNode.removeChild(tempCell);
      }
      return true;
    }

    const fallbackEl =
      doc.querySelector('#team-slots .slot.filled[data-uid="' + escapedUid + '"]') ||
      doc.querySelector('#adv-team .tcard[data-uid="' + escapedUid + '"]');
    if (fallbackEl) {
      clickSafe(fallbackEl);
      return true;
    }

    if (typeof onWarn === "function") onWarn("未找到可用的宝可梦详情页入口。", true);
    return false;
  }

  async function closeNativeMoveAndDetailModals(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc) return;
    const mvd = doc.querySelector(".mvd-root:not(.out)");
    if (mvd) {
      clickSafe(mvd.querySelector(".dc-x") || mvd);
      await waitUntil(() => !doc.querySelector(".mvd-root:not(.out)"), 1500, 20);
    }
    const modalRoot = doc.getElementById ? doc.getElementById("modal-root") : doc.querySelector("#modal-root");
    if (modalRoot && modalRoot.classList && modalRoot.classList.contains("open") && !doc.querySelector(PLAYER_MODAL_SELECTOR)) {
      clickSafe(modalRoot.querySelector(".dc-x") || modalRoot.querySelector(".modal-actions button:last-child") || modalRoot);
      await waitUntil(() => {
        const mr = doc.getElementById ? doc.getElementById("modal-root") : doc.querySelector("#modal-root");
        return !mr || !mr.classList || !mr.classList.contains("open");
      }, 1500, 20);
    }
  }

  function computeLiveBanDiffs(solve, liveSave, activeSlots) {
    const rawDiffs = Array.isArray(solve && solve.statusBanDiff) ? solve.statusBanDiff : [];
    if (!rawDiffs.length) return [];
    const activeUidSet =
      Array.isArray(activeSlots) && activeSlots.length > 0
        ? new Set(activeSlots.map((s) => String((s && (s.sourceUid || s.uid)) || "").replace(/:unequip$/, "")).filter(Boolean))
        : null;

    const out = [];
    for (let i = 0; i < rawDiffs.length; i++) {
      const item = rawDiffs[i];
      if (!item || !item.uid) continue;
      const uid = String(item.uid).replace(/:unequip$/, "");
      if (!uid || uid.startsWith("f:")) continue;
      if (activeUidSet && !activeUidSet.has(uid)) continue;

      const away = liveSave ? getMonAwayState(liveSave, uid) : { inBox: true, away: null, liveMon: null };
      const liveBans = Array.isArray(away.liveMon && away.liveMon.ban) ? away.liveMon.ban.map(String) : [];
      const liveSet = new Set(liveBans);

      const mapMv = (m) => {
        const key = typeof m === "string" ? m : String((m && m.key) || "").trim();
        if (!key) return null;
        const rawZh = typeof m === "object" && m && m.nameZh ? String(m.nameZh) : "";
        const nameZh = rawZh && rawZh !== key ? rawZh : getMoveNameZh(key);
        return { key, nameZh };
      };

      const toBan = (Array.isArray(item.toBan) ? item.toBan : []).map(mapMv).filter((m) => m && !liveSet.has(m.key));
      const toUnban = (Array.isArray(item.toUnban) ? item.toUnban : []).map(mapMv).filter((m) => m && liveSet.has(m.key));
      const toUnbanDamaging = (Array.isArray(item.toUnbanDamaging) ? item.toUnbanDamaging : [])
        .map(mapMv)
        .filter((m) => m && liveSet.has(m.key));
      const toBanDamagingBloc = (Array.isArray(item.toBanDamagingBloc) ? item.toBanDamagingBloc : [])
        .map(mapMv)
        .filter((m) => m && !liveSet.has(m.key));

      if (!toBan.length && !toUnban.length && !toUnbanDamaging.length && !toBanDamagingBloc.length) {
        continue;
      }

      out.push({
        uid,
        id: Number(item.id) || Number(away.liveMon && away.liveMon.id) || 0,
        nameZh: item.nameZh || getMonDisplayName(item.id || (away.liveMon && away.liveMon.id), null),
        inBox: away.inBox,
        awayLabel: away.awayLabel || "",
        toBan,
        toUnban,
        toUnbanDamaging,
        toBanDamagingBloc
      });
    }
    return out;
  }

  function buildBanSyncTasks(liveDiffs) {
    const tasks = [];
    for (let i = 0; i < (liveDiffs || []).length; i++) {
      const d = liveDiffs[i];
      if (!d || !d.uid || !d.inBox) continue;
      // Order unban (false) BEFORE ban (true) so live_app's "keep >= 1 damaging move" guard never shakes!
      const ops = [];
      const seen = new Set();
      for (const m of [...(d.toUnbanDamaging || []), ...(d.toUnban || [])]) {
        if (m && m.key && !seen.has(m.key)) {
          seen.add(m.key);
          ops.push([m.key, false]);
        }
      }
      for (const m of [...(d.toBan || []), ...(d.toBanDamagingBloc || [])]) {
        if (m && m.key && !seen.has(m.key)) {
          seen.add(m.key);
          ops.push([m.key, true]);
        }
      }
      if (ops.length > 0) {
        tasks.push([d.uid, ops]);
      }
    }
    return tasks;
  }

  async function executeNativeBanTasks(tasks, docOverride, saveOverride) {
    const doc = getDoc(docOverride);
    if (!doc || !Array.isArray(tasks) || !tasks.length) {
      return { ok: true, done: 0, skip: 0 };
    }
    if (isPilotBusy()) {
      return { ok: false, yielded: true, done: 0, skip: tasks.length, error: "Lite 自动调度运行中，已退让" };
    }
    if (!acquireAutoLineupMutex()) {
      return { ok: false, yielded: true, done: 0, skip: tasks.length, error: "其他自动模块运行中，已退让" };
    }

    banSyncInProgress = true;
    pauseLiveWinRateEval();
    renderBar();
    let done = 0;
    let skip = 0;
    const liveSave = saveOverride || parseLiveSave();
    const checkGuard = () => {
      if (!checkAliveOrTeardown(doc)) return "invalidated";
      if (isPilotBusy()) return "pilot";
      return null;
    };

    try {
      for (let i = 0; i < tasks.length; i++) {
        if (checkGuard()) break;
        const [uid, ops] = tasks[i];
        await closeNativeMoveAndDetailModals(doc);
        if (!openMonDetailNative(doc, uid, null, liveSave)) {
          skip++;
          continue;
        }
        const moveBtnRes = await waitUntil(
          () => doc.querySelector("#modal-root.open .mon-card .dc-move"),
          DETAIL_OPEN_WAIT_MS,
          25,
          checkGuard
        );
        if (!moveBtnRes.ok || !moveBtnRes.value) {
          skip++;
          await closeNativeMoveAndDetailModals(doc);
          continue;
        }
        clickSafe(moveBtnRes.value);
        const roadRes = await waitUntil(
          () => doc.querySelector(".mvd-root:not(.out) .mvd-road"),
          DETAIL_OPEN_WAIT_MS,
          25,
          checkGuard
        );
        if (!roadRes.ok || !roadRes.value) {
          skip++;
          await closeNativeMoveAndDetailModals(doc);
          continue;
        }
        for (let j = 0; j < ops.length; j++) {
          if (checkGuard()) break;
          const [moveKey, shouldBan] = ops[j];
          const row = doc.querySelector('.mvd-root:not(.out) li.mvd-row.done[data-k="' + cssEscape(moveKey) + '"]');
          if (row && row.classList.contains("ban") !== Boolean(shouldBan)) {
            clickSafe(row.querySelector(".mvd-mv") || row);
            await sleepRaf();
            await sleep(20);
          }
        }
        done++;
        await closeNativeMoveAndDetailModals(doc);
      }
      return { ok: done > 0 || skip === 0, done, skip };
    } finally {
      await closeNativeMoveAndDetailModals(doc);
      banSyncInProgress = false;
      releaseAutoLineupMutex();
      renderBar();
    }
  }

  async function clearPickerFilters(doc, checkGuard, settleMs) {
    const scope = "#evt-pick.open ";
    const delay = Math.max(5, Number(settleMs) || STEP_SETTLE_MS);

    const stepGuard = () => {
      const reason = checkGuard();
      if (reason) return reason;
      return null;
    };

    // 1. Collapse open filter/sort dropdowns
    for (const sel of [scope + '#evt-sf .sf-f[aria-expanded="true"]', scope + '#evt-sf .sf-s[aria-expanded="true"]']) {
      if (stepGuard()) return stepGuard();
      const el = doc.querySelector(sel);
      if (isElVisible(el)) {
        clickSafe(el);
        await sleep(delay);
      }
    }

    // 2. Clear active filter chips
    if (stepGuard()) return stepGuard();
    const clearAll = doc.querySelector(scope + '#evt-active button[data-clear="all"]');
    if (isElVisible(clearAll)) {
      clickSafe(clearAll);
      await sleep(delay);
    } else {
      for (let i = 0; i < 10; i++) {
        if (stepGuard()) return stepGuard();
        const chip = doc.querySelector(scope + '#evt-active button[data-clear]:not([data-clear="q"])');
        if (!isElVisible(chip)) break;
        clickSafe(chip);
        await sleep(delay);
      }
    }

    // 3. Toggle off shiny filter
    if (stepGuard()) return stepGuard();
    const shinyBtn = doc.querySelector(scope + "#evt-shiny.on");
    if (isElVisible(shinyBtn)) {
      clickSafe(shinyBtn);
      await sleep(delay);
    }

    // 4. Reset filter panel if .sf-n > 0
    if (stepGuard()) return stepGuard();
    const countEl = doc.querySelector(scope + "#evt-sf .sf-f .sf-n");
    const activeFilterCount = Number((countEl && countEl.textContent) || 0);
    if (activeFilterCount > 0) {
      const panelBtn = doc.querySelector(scope + "#evt-sf .sf-f");
      if (isElVisible(panelBtn)) {
        clickSafe(panelBtn);
        await sleep(delay);
      }
      if (stepGuard()) return stepGuard();
      const resetBtn =
        doc.querySelector(scope + '#evt-sf .sf-fp button.sf-clr[data-clr="*"]') ||
        doc.querySelector(scope + '#evt-sf .sf-clr[data-clr="*"]') ||
        doc.querySelector(scope + '.sf-clr[data-clr="*"]');
      if (isElVisible(resetBtn)) {
        clickSafe(resetBtn);
        await sleep(delay);
      }
      if (stepGuard()) return stepGuard();
      const expandedBtn = doc.querySelector(scope + '#evt-sf .sf-f[aria-expanded="true"]');
      if (isElVisible(expandedBtn)) {
        clickSafe(expandedBtn);
        await sleep(delay);
      }
    }

    // 5. Clear search input
    if (stepGuard()) return stepGuard();
    const searchEl = doc.querySelector("#evt-search");
    if (searchEl && searchEl.value) {
      dispatchInputValue(searchEl, "");
      await sleep(delay);
    }

    return null;
  }

  function findUnmegaBlockers(slots, liveSave) {
    if (!Array.isArray(slots) || !slots.length || !liveSave) return [];
    const blocked = [];
    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i];
      if (!sl || !sl.unmegaNeeded) continue;
      const uid = String(sl.sourceUid || sl.uid || "").replace(/:unequip$/, "");
      if (!uid || uid.startsWith("f:")) continue;
      const away = getMonAwayState(liveSave, uid);
      if (away.liveMon && isMegaSpeciesId(away.liveMon.id)) {
        blocked.push(getMonDisplayName(away.liveMon.id, sl));
      }
    }
    return blocked;
  }

  async function toggleOrAddSingleMon(slot, ctx, docOverride) {
    const doc = getDoc(docOverride);
    if (!doc || !slot || !isPickerOpen(doc)) {
      return { ok: false, error: "编队窗口未打开" };
    }
    if (isPilotBusy()) {
      hideBar();
      return { ok: false, yielded: true, error: "Lite 自动调度运行中，已退让" };
    }
    if ((activeRun && !activeRun.finished) || singleTapInProgress || banSyncInProgress) {
      return { ok: false, skipped: true, error: "操作进行中，请稍候" };
    }

    const uid = String(slot.sourceUid || slot.uid || "").replace(/:unequip$/, "");
    if (!uid) return { ok: false, error: "缺少宝可梦 UID" };
    const isLent = isBorrowedSlot(slot);
    const liveSave = parseLiveSave();
    const monName = getMonDisplayName(slot.id, slot);

    if (!isLent && slot.unmegaNeeded && liveSave) {
      const awayCheck = getMonAwayState(liveSave, uid);
      if (awayCheck.liveMon && isMegaSpeciesId(awayCheck.liveMon.id)) {
        const msg = `「${getMonDisplayName(awayCheck.liveMon.id, slot)}」当前仍佩戴超级石，请先点右上角「详情」手动卸下超级石后再入队。`;
        setBarState("warn", msg, "");
        return { ok: false, error: msg };
      }
    }

    if (!isLent && liveSave) {
      const away = getMonAwayState(liveSave, uid);
      if (!away.inBox && away.away) {
        const msg = `「${monName}」当前处于${away.awayLabel}外出状态，无法加入队伍。`;
        setBarState("warn", msg, "");
        return { ok: false, error: msg };
      }
    }

    if (!acquireAutoLineupMutex()) {
      return { ok: false, yielded: true, error: "其他自动模块运行中，已退让" };
    }

    singleTapInProgress = true;
    pauseLiveWinRateEval();
    let searchTouched = false;
    const checkGuard = () => {
      if (!checkAliveOrTeardown(doc)) return "invalidated";
      if (isPilotBusy()) return "pilot";
      if (!isPickerOpen(doc)) return "closed";
      return null;
    };

    try {
      const curTeam = readDomTeamUids(doc);
      // Already in party -> click slot to remove cleanly (toggle)
      if (curTeam.includes(uid)) {
        const slotEl = doc.querySelector('#evt-team .slot.filled[data-uid="' + cssEscape(uid) + '"]');
        if (!slotEl) {
          setBarState("warn", "未找到该队员槽位", "");
          return { ok: false, error: "未找到槽位" };
        }
        dispatchPointerTap(slotEl, doc);
        const dropRes = await waitUntil(() => !readDomTeamUids(doc).includes(uid), WAIT_DROP_MS, POLL_INTERVAL_MS, checkGuard);
        if (!dropRes.ok) {
          setBarState("warn", `移出「${monName}」超时`, "");
          return { ok: false, error: "移出超时" };
        }
        setBarState("ok", `已将「${monName}」移出队伍`, "");
        return { ok: true, action: "removed", uid };
      }

      // An old loan may be removed above, but never select the lend tab here.
      if (isArceusChallenge(ctx || currentSession?.context || identifyContext(doc, liveSave)) &&
          (isLent || liveSave?.mons?.some(m => String(m?.uid) === uid && isBorrowedSlot(m)))) {
        setBarState("warn", NO_ARCEUS_LOANS, "");
        return { ok: false, error: NO_ARCEUS_LOANS };
      }

      // Capacity checks (including v0.6.32 split Shiny Raid 2 own / 4 lent)
      const maxSlots = doc.querySelectorAll("#evt-team .slot").length || (ctx && ctx.size) || 6;
      const lendLineText = String(doc.querySelector("#evt-lendline:not([hidden])")?.textContent || "");
      if (/\b\d+\s*\/\s*4\b/.test(lendLineText)) {
        const lentFilled = curTeam.filter((u) => String(u).startsWith("f:")).length;
        const ownFilled = curTeam.length - lentFilled;
        if (isLent && lentFilled >= 4) {
          const msg = "好友助战槽位已满（4/4），请先移出一位好友助战。";
          setBarState("warn", msg, "");
          return { ok: false, error: msg };
        }
        if (!isLent && ownFilled >= 2) {
          const msg = "自有出战槽位已满（2/2），请先移出一位自有宝可梦。";
          setBarState("warn", msg, "");
          return { ok: false, error: msg };
        }
      } else if (curTeam.length >= maxSlots) {
        const msg = `队伍已满（${curTeam.length}/${maxSlots}），请先从上方移出一位成员。`;
        setBarState("warn", msg, "");
        return { ok: false, error: msg };
      }

      await ensureEvtTab(doc, isLent ? "lend" : "pc", checkGuard);
      const gridEl = doc.querySelector(isLent ? "#evt-lend" : "#evt-pc");
      if (!gridEl) {
        const msg = isLent ? "未找到好友外借列表容器" : "未找到电脑列表容器";
        setBarState("warn", msg, "");
        return { ok: false, error: msg };
      }

      const selCell = '.pc-cell[data-uid="' + cssEscape(uid) + '"]';
      let cellEl = gridEl.querySelector(selCell);

      if (!cellEl && !isLent) {
        const searchEl = doc.querySelector("#evt-search");
        const mon = liveSave && Array.isArray(liveSave.mons) ? liveSave.mons.find((m) => String(m && m.uid) === uid) : null;
        const terms = getSpeciesSearchTerms(mon, slot);
        if (searchEl && searchEl.value) terms.push("");
        for (let i = 0; i < terms.length; i++) {
          if (checkGuard()) break;
          if (!searchEl || searchEl.isConnected === false) break;
          searchTouched = true;
          dispatchInputValue(searchEl, terms[i]);
          const foundRes = await waitUntil(() => gridEl.querySelector(selCell), WAIT_SEARCH_MS, POLL_INTERVAL_MS, checkGuard);
          if (foundRes.ok && foundRes.value) {
            cellEl = foundRes.value;
            break;
          }
        }
        if (!cellEl && searchTouched && searchEl) {
          dispatchInputValue(searchEl, "");
          await sleep(STEP_SETTLE_MS);
        }
      }

      if (!cellEl) {
        cellEl = await findPcCellWithScroll(doc, gridEl, uid, checkGuard);
      }

      if (!cellEl) {
        const msg = isLent
          ? `未在好友外借列表中找到「${monName}」（可能今日额度已用完或好友已更换）。`
          : `未在当前 PC 列表中找到「${monName}」（请清空筛选后重试）。`;
        setBarState("warn", msg, "");
        return { ok: false, error: msg };
      }

      if (
        cellEl.classList.contains("evt-lock") ||
        cellEl.classList.contains("away") ||
        cellEl.classList.contains("ug-out")
      ) {
        const msg = `「${monName}」当前处于锁区或外出冷却状态，无法加入队伍。`;
        setBarState("warn", msg, "");
        return { ok: false, error: msg };
      }

      dispatchPointerTap(cellEl, doc);
      const addRes = await waitUntil(() => readDomTeamUids(doc).includes(uid), WAIT_ADD_MS, POLL_INTERVAL_MS, checkGuard);
      if (!addRes.ok) {
        const msg = `游戏未接受「${monName}」入队（可能触发规则或超级进化互斥）。`;
        setBarState("warn", msg, "");
        return { ok: false, error: msg };
      }

      setBarState("ok", `✓ 已将「${monName}」加入队伍`, "");
      return { ok: true, action: "added", uid };
    } finally {
      singleTapInProgress = false;
      if (searchTouched) {
        const searchEl = doc.querySelector("#evt-search");
        if (searchEl && searchEl.isConnected !== false && searchEl.value !== "" && isPickerOpen(doc) && !isPilotBusy()) {
          dispatchInputValue(searchEl, "");
        }
      }
      releaseAutoLineupMutex();
      renderBar();
      if (!isApplyInProgress() && openSessionActive && isPickerOpen(doc) && !isPilotBusy()) {
        scheduleLiveWinRateEval(doc, { force: true });
      }
    }
  }

  async function fillTeam(wantUidsInput, opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    const doc = getDoc(options.doc);
    const isUndo = Boolean(options.isUndo);
    const pollMs = Number(options.pollMs) > 0 ? Number(options.pollMs) : POLL_INTERVAL_MS;
    const settleMs = Number(options.stepDelayMs) >= 0 && options.stepDelayMs != null ? Number(options.stepDelayMs) : STEP_SETTLE_MS;
    const waitDropMs = Number(options.waitDropMs) > 0 ? Number(options.waitDropMs) : WAIT_DROP_MS;
    const waitAddMs = Number(options.waitAddMs) > 0 ? Number(options.waitAddMs) : WAIT_ADD_MS;
    const waitSearchMs = Number(options.waitSearchMs) > 0 ? Number(options.waitSearchMs) : WAIT_SEARCH_MS;

    // Critical Lite Pilot / shared mutex coexistence guard BEFORE acting
    if (isPilotBusy()) {
      hideBar();
      return { ok: false, yielded: true, reason: "pilot", error: "Lite 自动调度运行中，已退让" };
    }
    if (!doc || !isPickerOpen(doc)) {
      return { ok: false, aborted: true, abortReason: "closed", error: "编队窗口未打开" };
    }
    if (!acquireAutoLineupMutex()) {
      hideBar();
      return { ok: false, yielded: true, reason: "pilot", error: "其他自动模块运行中，已退让" };
    }

    // Ensure session exists (supports direct __PCG_AUTO_LINEUP__.fillTeam() calls before open debounce)
    if (openDebounceTimer) {
      clearTimeout(openDebounceTimer);
      openDebounceTimer = null;
    }
    openSessionActive = true;
    if (!currentSession) {
      currentSession = {
        openId: ++openSeq,
        context: identifyContext(doc),
        beforeUids: readDomTeamUids(doc),
        lastWantUids: null,
        lastSolve: null,
        wbWaveIndex: 0,
        solving: false,
        solveError: "",
        nonCombat: false
      };
    }

    const wantUids = dedupeStrings(
      (Array.isArray(wantUidsInput) ? wantUidsInput : []).map((u) => String(u || "").replace(/:unequip$/, ""))
    );
    const liveSave = options.save || parseLiveSave();
    const boxMap = new Map();
    if (liveSave && Array.isArray(liveSave.mons)) {
      for (const m of liveSave.mons) {
        if (m && m.uid != null) boxMap.set(String(m.uid), m);
      }
    }

    const slotMap = new Map();
    const rawSlots = Array.isArray(options.slots)
      ? options.slots
      : currentSession && currentSession.lastSolve && Array.isArray(currentSession.lastSolve.slots)
        ? currentSession.lastSolve.slots
        : [];
    for (const sl of rawSlots) {
      if (!sl) continue;
      for (const id of [sl.uid, sl.sourceUid]) {
        const uid = String(id || "").replace(/:unequip$/, "");
        if (uid) slotMap.set(uid, sl);
      }
    }

    // A direct fill or undo can run before the session catches up with a boss/zone change.
    const hasLoan = wantUids.some(uid =>
      uid.startsWith("f:") || isBorrowedSlot(slotMap.get(uid)) || isBorrowedSlot(boxMap.get(uid)));
    if (hasLoan && (isArceusChallenge(currentSession.context) || isArceusChallenge(identifyContext(doc, liveSave)))) {
      setBarState("warn", NO_ARCEUS_LOANS, "");
      releaseAutoLineupMutex();
      return { ok: false, error: NO_ARCEUS_LOANS };
    }

    // Pre-check unmegaNeeded blockers before touching DOM
    if (!isUndo && rawSlots.length > 0 && liveSave) {
      const blockedNames = findUnmegaBlockers(rawSlots, liveSave);
      if (blockedNames.length > 0) {
        const err = `以下宝可梦仍佩戴超级石，请先点对应卡片「详情」手动卸石后再应用：${blockedNames.join("、")}。`;
        setBarState("warn", err, "");
        releaseAutoLineupMutex();
        return { ok: false, blockedByUnmega: true, error: err };
      }
    }

    const liveLockedSet = new Set(readLockedPcUids(doc));
    const currentTeamBefore = readDomTeamUids(doc);
    const currentTeamBeforeSet = new Set(currentTeamBefore);

    // Pre-tap validation: every owned wantUid must exist in live save.mons and not be in .evt-lock
    for (const uid of wantUids) {
      const isLentUid = String(uid).startsWith("f:");
      if (!isLentUid && boxMap.size > 0 && !boxMap.has(uid)) {
        const err = "存档已变动，推荐精灵不在电脑中，请点击重新配队";
        setBarState("warn", err, "");
        releaseAutoLineupMutex();
        return { ok: false, error: err };
      }
      if (liveLockedSet.has(uid) && !currentTeamBeforeSet.has(uid)) {
        const err = "推荐精灵已被锁定，无法自动上阵";
        setBarState("warn", err, "");
        releaseAutoLineupMutex();
        return { ok: false, error: err };
      }
    }

    // Already optimal shortcut
    if (sameUidList(currentTeamBefore, wantUids)) {
      if (!isUndo) {
        currentSession.lastWantUids = wantUids.slice();
        const metric = options.metricText || "";
        const liveDiffs = currentSession && currentSession.lastSolve
          ? computeLiveBanDiffs(currentSession.lastSolve, liveSave, rawSlots)
          : [];
        if (liveDiffs.length > 0) {
          setBarState("ban", `✓ 阵容已就位 · 待调 ${liveDiffs.length} 只招式`, metric);
        } else {
          setBarState("ok", "✓ 当前已是推荐最优阵容", metric);
        }
      } else {
        setBarState("idle", "当前已是打开前的原阵容", "");
      }
      releaseAutoLineupMutex();
      return { ok: true, alreadyOptimal: true, uids: currentTeamBefore };
    }

    // Abort any prior in-flight run cleanly
    if (activeRun && !activeRun.finished) {
      activeRun.aborted = true;
      activeRun.abortReason = "superseded";
    }

    const myRunId = ++runSeq;
    const run = {
      id: myRunId,
      aborted: false,
      abortReason: null,
      finished: false,
      isUndo
    };
    applyInProgressDepth++;
    activeRun = run;
    if (detailAutoFillInProgress) {
      hideWinRateFloat();
    } else {
      pauseLiveWinRateEval();
    }

    const checkGuard = () => {
      if (!checkAliveOrTeardown(doc)) return "invalidated";
      if (isPilotBusy()) {
        run.aborted = true;
        run.abortReason = "pilot";
        return "pilot";
      }
      if (!isPickerOpen(doc)) {
        run.aborted = true;
        run.abortReason = "closed";
        return "closed";
      }
      if (run.aborted) return run.abortReason || "aborted";
      if (activeRun !== run) {
        run.aborted = true;
        run.abortReason = "superseded";
        return "superseded";
      }
      return null;
    };

    const onRunPointerDown = (ev) => {
      if (run.finished || run.aborted) return;
      if (!ev || ev.isTrusted !== true) return;
      const target = ev.target;
      if (!target || typeof target.closest !== "function") return;
      if (target.closest("#" + BAR_HOST_ID)) return;
      if (target.closest(PICKER_EDIT_SELECTOR)) {
        run.aborted = true;
        run.abortReason = "user";
      }
    };

    if (typeof doc.addEventListener === "function") {
      doc.addEventListener("pointerdown", onRunPointerDown, true);
    }

    let searchTouched = false;
    const startedOnPcTab = Boolean(doc.querySelector('#evt-seg:not([hidden]) [data-tab="pc"].on'));
    setBarState("busy", isUndo ? "⏳ 正在还原打开前的原阵容..." : "⏳ 正在自动上阵推荐阵容...", options.metricText || "");

    try {
      // Step A — Clear Filters
      const filterAbort = await clearPickerFilters(doc, checkGuard, settleMs);
      if (filterAbort) {
        return handleRunAbort(filterAbort);
      }

      // Step B — Remove Unwanted Team Slots (preserve common prefix, remove back-to-front)
      const domTeam = readDomTeamUids(doc);
      let keep = 0;
      while (keep < domTeam.length && keep < wantUids.length && domTeam[keep] === wantUids[keep]) {
        keep++;
      }

      const toRemove = domTeam.slice(keep).reverse();
      for (const uid of toRemove) {
        const g1 = checkGuard();
        if (g1) return handleRunAbort(g1);

        if (!readDomTeamUids(doc).includes(uid)) continue;
        const slotEl = doc.querySelector('#evt-team .slot.filled[data-uid="' + cssEscape(uid) + '"]');
        if (!slotEl) {
          if (!readDomTeamUids(doc).includes(uid)) continue;
          const err = "未找到待移出的槽位，已停止自动上阵";
          setBarState("warn", err, "");
          return { ok: false, error: err };
        }

        dispatchPointerTap(slotEl, doc);
        const dropRes = await waitUntil(
          () => !readDomTeamUids(doc).includes(uid),
          waitDropMs,
          pollMs,
          checkGuard
        );
        if (dropRes.aborted) return handleRunAbort(dropRes.abortReason);
        if (!dropRes.ok) {
          const err = "移出原队员超时，已停止自动上阵";
          setBarState("warn", err, "");
          return { ok: false, error: err };
        }
        if (settleMs > 0) await sleep(settleMs);
      }

      // Step C — Add Recommended Mons (handles both owned #evt-pc + VGrid search/scroll & borrowed #evt-lend!)
      const toAdd = wantUids.slice(keep);
      for (const uid of toAdd) {
        const g2 = checkGuard();
        if (g2) return handleRunAbort(g2);

        if (readDomTeamUids(doc).includes(uid)) continue;

        const isLentUid = String(uid).startsWith("f:");
        const gridSelector = isLentUid ? "#evt-lend" : "#evt-pc";
        await ensureEvtTab(doc, isLentUid ? "lend" : "pc", checkGuard);
        const gridEl = doc.querySelector(gridSelector);

        const findSelectableCell = () => {
          const el = doc.querySelector(gridSelector + ' .pc-cell[data-uid="' + cssEscape(uid) + '"]:not(.evt-lock)');
          return el && el.isConnected !== false ? el : null;
        };
        const findLockedCell = () => {
          const el = doc.querySelector(gridSelector + ' .pc-cell[data-uid="' + cssEscape(uid) + '"].evt-lock');
          return el && el.isConnected !== false ? el : null;
        };

        if (findLockedCell()) {
          const err = "目标精灵已被锁定，无法上阵";
          setBarState("warn", err, "");
          return { ok: false, error: err };
        }

        let cellEl = findSelectableCell();

        // VGrid virtualization search fallback (owned PC)
        if (!cellEl && !isLentUid) {
          const searchEl = doc.querySelector("#evt-search");
          const mon = boxMap.get(uid);
          const slot = slotMap.get(uid);
          const terms = getSpeciesSearchTerms(mon, slot);
          if (searchEl && searchEl.value) {
            terms.push("");
          }
          for (const term of terms) {
            const g3 = checkGuard();
            if (g3) return handleRunAbort(g3);
            if (!searchEl || searchEl.isConnected === false) break;

            searchTouched = true;
            dispatchInputValue(searchEl, term);
            const foundRes = await waitUntil(
              () => findSelectableCell() || findLockedCell(),
              waitSearchMs,
              pollMs,
              checkGuard
            );
            if (foundRes.aborted) return handleRunAbort(foundRes.abortReason);
            if (foundRes.ok && foundRes.value) {
              if (foundRes.value.classList && foundRes.value.classList.contains("evt-lock")) {
                const err = "目标精灵已被锁定，无法上阵";
                setBarState("warn", err, "");
                return { ok: false, error: err };
              }
              cellEl = foundRes.value;
              break;
            }
          }
          if (!cellEl && searchTouched && searchEl) {
            dispatchInputValue(searchEl, "");
            await sleep(settleMs);
          }
        }

        // Scroll fallback if still not materialized
        if (!cellEl && gridEl) {
          const scrolled = await findPcCellWithScroll(doc, gridEl, uid, checkGuard);
          if (scrolled) {
            if (scrolled.classList && scrolled.classList.contains("evt-lock")) {
              const err = "目标精灵已被锁定，无法上阵";
              setBarState("warn", err, "");
              return { ok: false, error: err };
            }
            cellEl = scrolled;
          }
        }

        const g4 = checkGuard();
        if (g4) return handleRunAbort(g4);

        if (!cellEl || (cellEl.classList && cellEl.classList.contains("evt-lock"))) {
          const err = isLentUid ? "好友外借列表中未找到目标助战精灵，已停止" : "电脑列表中未找到可上阵目标精灵，已停止";
          setBarState("warn", err, "");
          return { ok: false, error: err };
        }

        dispatchPointerTap(cellEl, doc);
        const addRes = await waitUntil(
          () => readDomTeamUids(doc).includes(uid),
          waitAddMs,
          pollMs,
          checkGuard
        );
        if (addRes.aborted) return handleRunAbort(addRes.abortReason);
        if (!addRes.ok) {
          const err = "游戏未接受队员上阵（可能触发规则互斥），已停止";
          setBarState("warn", err, "");
          return { ok: false, error: err };
        }
        if (settleMs > 0) await sleep(settleMs);
      }

      const finalGuard = checkGuard();
      if (finalGuard) return handleRunAbort(finalGuard);

      const finalTeam = readDomTeamUids(doc);
      if (!isUndo) {
        currentSession.lastWantUids = wantUids.slice();
      }

      if (sameUidList(finalTeam, wantUids)) {
        if (isUndo) {
          setBarState("ok", "✓ 已撤销并还原原阵容", "");
        } else {
          const liveDiffsAfter = currentSession && currentSession.lastSolve
            ? computeLiveBanDiffs(currentSession.lastSolve, parseLiveSave() || liveSave, rawSlots)
            : [];
          if (liveDiffsAfter.length > 0) {
            setBarState("ban", `✓ 阵容已就位 · 待调 ${liveDiffsAfter.length} 只招式`, options.metricText || "");
          } else {
            setBarState("ok", "✓ 已一键应用推荐阵容", options.metricText || "");
          }
        }
        return { ok: true, uids: finalTeam };
      }

      const partialMsg = isUndo ? "原阵容已部分还原，请核对槽位" : "已上阵部分推荐精灵，请核对槽位";
      setBarState("warn", partialMsg, options.metricText || "");
      return { ok: false, partial: true, uids: finalTeam, error: partialMsg };
    } finally {
      releaseAutoLineupMutex();
      run.finished = true;
      if (typeof doc.removeEventListener === "function") {
        doc.removeEventListener("pointerdown", onRunPointerDown, true);
      }
      // Step D — Cleanup: always restore #evt-search to "" + input event and pc tab if originally active
      if (searchTouched) {
        const searchEl = doc.querySelector("#evt-search");
        if (searchEl && searchEl.isConnected !== false && searchEl.value !== "" && isPickerOpen(doc) && !isPilotBusy()) {
          dispatchInputValue(searchEl, "");
        }
      }
      if (startedOnPcTab && isPickerOpen(doc) && !isPilotBusy()) {
        const pcTab = doc.querySelector('#evt-seg:not([hidden]) [data-tab="pc"]');
        if (pcTab && !pcTab.classList.contains("on")) {
          clickSafe(pcTab);
        }
      }
      applyInProgressDepth = Math.max(0, applyInProgressDepth - 1);
      if (activeRun === run) {
        activeRun = null;
      }
      renderBar();
      if (!isApplyInProgress() && openSessionActive && isPickerOpen(doc) && !isPilotBusy()) {
        scheduleLiveWinRateEval(doc, { force: true });
      }
    }
  }

  function handleRunAbort(reason) {
    if (reason === "pilot") {
      hideBar();
      return { ok: false, aborted: true, yielded: true, abortReason: "pilot", error: "Lite 自动调度运行中，已退让" };
    }
    if (reason === "user") {
      const msg = "检测到手动调整，已停止自动上阵";
      setBarState("warn", msg, "");
      return { ok: false, aborted: true, abortReason: "user", error: msg };
    }
    if (reason === "closed") {
      return { ok: false, aborted: true, abortReason: "closed", error: "编队窗口已关闭" };
    }
    return { ok: false, aborted: true, abortReason: String(reason || "aborted"), error: "自动上阵已中断" };
  }

  async function undoTeam(opts) {
    if (isPilotBusy()) {
      hideBar();
      return { ok: false, yielded: true, reason: "pilot", error: "Lite 自动调度运行中，已退让" };
    }
    if (!currentSession || !Array.isArray(currentSession.beforeUids)) {
      return { ok: false, error: "当前无可还原的原阵容记录" };
    }
    return fillTeam(currentSession.beforeUids.slice(), Object.assign({}, opts || {}, { isUndo: true, metricText: "" }));
  }

  function getActiveRecommendation(session) {
    const solve = session && session.lastSolve;
    if (!solve || !solve.ok) {
      return { uids: [], slots: [], waveMeta: null, waves: [] };
    }
    const waves = Array.isArray(solve.meta && solve.meta.waves) ? solve.meta.waves : [];
    if (solve.mode === "wb_shield" && waves.length > 0) {
      const idx = Math.max(0, Math.min(waves.length - 1, Number(session.wbWaveIndex) || 0));
      session.wbWaveIndex = idx;
      const w = waves[idx] || waves[0];
      return {
        uids: Array.isArray(w.uids) ? w.uids : [],
        slots: Array.isArray(w.slots) ? w.slots : [],
        waveMeta: w,
        waves
      };
    }
    return {
      uids: Array.isArray(solve.uids) ? solve.uids : [],
      slots: Array.isArray(solve.slots) ? solve.slots : [],
      waveMeta: null,
      waves: []
    };
  }

  async function solveForSession(contextOverride, opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    const doc = getDoc(options.doc);
    const autoFill = Boolean(options.autoFill);
    const noCache = Boolean(options.noCache);

    if (isPilotBusy()) {
      hideBar();
      return { ok: false, yielded: true, reason: "pilot", error: "Lite 自动调度运行中，已退让" };
    }
    if (!doc || !isPickerOpen(doc)) {
      return { ok: false, aborted: true, abortReason: "closed", error: "编队窗口未打开" };
    }

    const ctx = contextOverride || (currentSession && currentSession.context) || identifyContext(doc);
    if (!ctx) {
      return { ok: false, error: "未能识别当前战斗编队类型" };
    }

    if (openDebounceTimer) {
      clearTimeout(openDebounceTimer);
      openDebounceTimer = null;
    }
    openSessionActive = true;
    if (!currentSession) {
      currentSession = {
        openId: ++openSeq,
        context: ctx,
        beforeUids: readDomTeamUids(doc),
        lastWantUids: null,
        lastSolve: null,
        wbWaveIndex: 0,
        solving: false,
        solveError: "",
        nonCombat: false
      };
    } else {
      currentSession.context = ctx;
    }

    const myOpenId = currentSession.openId;
    const modeLabel = MODE_LABELS[ctx.mode] || "战斗";
    currentSession.solving = true;
    currentSession.solveError = "";
    currentSession.solveUnsupported = false;
    setBarState("busy", `⏳ 正在计算${modeLabel}推荐阵容...`, "");

    let userInterruptedDuringSolve = false;
    const onSolvePointerDown = (ev) => {
      if (!ev || ev.isTrusted !== true) return;
      const target = ev.target;
      if (!target || typeof target.closest !== "function") return;
      if (target.closest("#" + BAR_HOST_ID)) return;
      if (target.closest(PICKER_EDIT_SELECTOR)) {
        userInterruptedDuringSolve = true;
      }
    };
    if (autoFill && typeof doc.addEventListener === "function") {
      doc.addEventListener("pointerdown", onSolvePointerDown, true);
    }

    let solved;
    if (autoFill) {
      applyInProgressDepth++;
      pauseLiveWinRateEval();
    }
    try {
      try {
        solved = await requestBattleSolution(ctx, { noCache });
      } finally {
        if (autoFill && typeof doc.removeEventListener === "function") {
          doc.removeEventListener("pointerdown", onSolvePointerDown, true);
        }
      }

      if (isPilotBusy()) {
        hideBar();
        return { ok: false, yielded: true, reason: "pilot", error: "Lite 自动调度运行中，已退让" };
      }
      if (!isPickerOpen(doc) || !currentSession || currentSession.openId !== myOpenId) {
        return { ok: false, aborted: true, abortReason: "stale", error: "编队窗口已切换或关闭" };
      }

      currentSession.solving = false;
      if (!solved || !solved.ok) {
        if (solved && solved.unsupported) {
          const infoMsg = String(solved.reason || solved.error || "当前首领暂不支持自动模拟配队");
          currentSession.solveError = infoMsg;
          currentSession.solveUnsupported = true;
          setBarState("idle", "ℹ " + infoMsg, "");
          return { ok: false, unsupported: true, reason: infoMsg };
        }
        const errMsg = (solved && solved.error) || "配队计算失败";
        currentSession.solveError = errMsg;
        currentSession.solveUnsupported = false;
        setBarState("error", "⚠ " + errMsg, "");
        return { ok: false, error: errMsg };
      }

      currentSession.solveUnsupported = false;

      currentSession.lastSolve = solved;
      currentSession.wbWaveIndex = 0;
      const metricText = formatSolveMetric(solved, ctx);
      const active = getActiveRecommendation(currentSession);

      if (!autoFill) {
        setBarState("idle", "", metricText);
        scheduleLiveWinRateEval(doc, { force: true });
        return { ok: true, solved, uids: active.uids };
      }

      if (userInterruptedDuringSolve) {
        return handleRunAbort("user");
      }

      return await fillTeam(
        active.uids,
        Object.assign({}, options, {
          doc,
          metricText,
          slots: active.slots,
          isUndo: false
        })
      );
    } finally {
      if (autoFill) {
        applyInProgressDepth = Math.max(0, applyInProgressDepth - 1);
        if (!isApplyInProgress() && openSessionActive && isPickerOpen(doc) && !isPilotBusy()) {
          scheduleLiveWinRateEval(doc, { force: true });
        }
      }
    }
  }

  async function solveAndFill(contextOverride, opts) {
    return solveForSession(contextOverride, Object.assign({}, opts || {}, { autoFill: true }));
  }

  async function applyRecommendedActiveTeam(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc || !isPickerOpen(doc)) return { ok: false, error: "编队窗口未打开" };
    const ctx = (currentSession && currentSession.context) || identifyContext(doc);
    if (!ctx) {
      setBarState("warn", "未识别当前编队类型", "");
      return { ok: false, error: "未识别当前编队类型" };
    }
    const hasSolve = Boolean(currentSession && currentSession.lastSolve && currentSession.lastSolve.ok);
    const active = hasSolve ? getActiveRecommendation(currentSession) : { uids: [], slots: [] };
    const needsApply = !hasSolve || !active.uids.length || !sameUidList(readDomTeamUids(doc), active.uids);

    if (!needsApply) {
      const metricText = formatSolveMetric(currentSession.lastSolve, ctx);
      return fillTeam(active.uids, {
        doc,
        metricText,
        slots: active.slots,
        isUndo: false
      });
    }

    applyInProgressDepth++;
    pauseLiveWinRateEval();
    try {
      if (!hasSolve || !active.uids.length) {
        return await solveAndFill(ctx, { trigger: "manual", doc });
      }
      const metricText = formatSolveMetric(currentSession.lastSolve, ctx);
      return await fillTeam(active.uids, {
        doc,
        metricText,
        slots: active.slots,
        isUndo: false
      });
    } finally {
      applyInProgressDepth = Math.max(0, applyInProgressDepth - 1);
      if (!isApplyInProgress() && openSessionActive && isPickerOpen(doc) && !isPilotBusy()) {
        scheduleLiveWinRateEval(doc, { force: true });
      }
    }
  }

  async function runSyncTeamBans(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc || !currentSession || !currentSession.lastSolve || banSyncInProgress) return;
    const liveSave = parseLiveSave();
    const active = getActiveRecommendation(currentSession);
    const liveDiffs = computeLiveBanDiffs(currentSession.lastSolve, liveSave, active.slots);
    const tasks = buildBanSyncTasks(liveDiffs);
    if (!tasks.length) {
      setBarState("ok", "✓ 本队禁招已与推荐同步", "");
      return;
    }
    setBarState("busy", `⏳ 正在同步 ${tasks.length} 只宝可梦禁招...`, "");
    const res = await executeNativeBanTasks(tasks, doc, liveSave);
    if (res && res.yielded) {
      setBarState("warn", res.error || "自动模块运行中，已跳过禁招同步", "");
      return;
    }
    const done = res ? res.done : 0;
    const skip = res ? res.skip : 0;
    const msg = `✓ 已同步 ${done}/${tasks.length} 只宝可梦禁招${skip ? `（跳过 ${skip} 只）` : ""}`;
    setBarState(skip > 0 && !done ? "warn" : "ok", msg, "");
    if (isPickerOpen(doc) && currentSession && currentSession.context) {
      scheduleLiveWinRateEval(doc, { force: true });
    }
  }

  // =========================================================================
  // 5. Embedded Interactive Team Recommendation Panel (#pcg-auto-lineup-bar, Shadow DOM)
  // =========================================================================
  const BAR_CSS = [
    ":host{all:initial;display:block;width:100%;box-sizing:border-box;margin:6px 0 8px;font-family:'Plus Jakarta Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',-apple-system,sans-serif;}",
    ":host([hidden]){display:none!important;}",
    "*{box-sizing:border-box;}",
    ".panel{display:flex;flex-direction:column;gap:8px;padding:9px 12px;border-radius:10px;border:1px solid rgba(99,179,237,0.36);background:rgba(16,23,38,0.94);color:#e9eef8;font-size:13.5px;line-height:1.45;box-shadow:0 4px 14px rgba(2,6,23,0.3);}",
    ".panel.is-collapsed{gap:0;padding:7px 11px;}",
    ":host([data-theme='light']) .panel{background:#f8fafc;border-color:rgba(37,99,235,0.28);color:#0f172a;box-shadow:0 3px 10px rgba(15,23,42,0.08);}",
    ".panel.tone-ok{border-color:rgba(52,211,153,0.52);}",
    ".panel.tone-ban{border-color:rgba(245,158,11,0.58);}",
    ".panel.tone-warn{border-color:rgba(251,191,36,0.55);}",
    ".panel.tone-error{border-color:rgba(248,113,113,0.55);}",
    ".panel.tone-busy{border-color:rgba(56,189,248,0.55);}",
    ".head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;}",
    ".title-wrap{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;min-width:0;flex:1 1 200px;}",
    ".badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;line-height:1.35;background:rgba(99,179,237,0.18);border:1px solid rgba(99,179,237,0.45);color:#90cdf4;white-space:nowrap;}",
    ":host([data-theme='light']) .badge{background:rgba(37,99,235,0.11);border-color:rgba(37,99,235,0.36);color:#1d4ed8;}",
    ".stage-title{font-weight:700;font-size:14.5px;color:#f8fafc;overflow-wrap:anywhere;}",
    ":host([data-theme='light']) .stage-title{color:#0f172a;}",
    ".head-mini{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:12.5px;font-weight:700;line-height:1.35;font-variant-numeric:tabular-nums;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.46);color:#6ee7b7;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
    ".head-mini[hidden]{display:none!important;}",
    ".panel.tone-ban .head-mini,.panel.tone-warn .head-mini{background:rgba(245,158,11,0.16);border-color:rgba(251,191,36,0.5);color:#fde68a;}",
    ".panel.tone-error .head-mini{background:rgba(248,113,113,0.16);border-color:rgba(248,113,113,0.48);color:#fecaca;}",
    ".panel.tone-busy .head-mini{background:rgba(56,189,248,0.16);border-color:rgba(56,189,248,0.48);color:#7dd3fc;}",
    ":host([data-theme='light']) .head-mini{background:rgba(16,185,129,0.12);border-color:rgba(5,150,105,0.4);color:#047857;}",
    ":host([data-theme='light']) .panel.tone-ban .head-mini,:host([data-theme='light']) .panel.tone-warn .head-mini{background:rgba(245,158,11,0.12);border-color:rgba(217,119,6,0.42);color:#b45309;}",
    ":host([data-theme='light']) .panel.tone-error .head-mini{background:rgba(239,68,68,0.1);border-color:rgba(220,38,38,0.38);color:#b91c1c;}",
    ":host([data-theme='light']) .panel.tone-busy .head-mini{background:rgba(2,132,199,0.1);border-color:rgba(2,132,199,0.38);color:#0369a1;}",
    ".ctrl{display:flex;flex-wrap:wrap;align-items:center;gap:6px;flex-shrink:0;}",
    ".btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;min-height:30px;padding:4px 11px;border-radius:7px;border:1px solid rgba(148,163,196,0.36);background:rgba(255,255,255,0.06);color:inherit;font:inherit;font-size:13px;font-weight:600;line-height:1.25;cursor:pointer;white-space:nowrap;transition:background-color .12s ease,border-color .12s ease,opacity .12s ease;}",
    ".btn[hidden]{display:none!important;}",
    ".btn:hover:not(:disabled){background:rgba(99,179,237,0.16);border-color:rgba(99,179,237,0.58);}",
    ".btn:disabled{opacity:0.46;cursor:not-allowed;}",
    ":host([data-theme='light']) .btn{background:rgba(15,23,42,0.045);border-color:rgba(15,23,42,0.2);color:#1e293b;}",
    ":host([data-theme='light']) .btn:hover:not(:disabled){background:#eff6ff;border-color:#2563eb;color:#1d4ed8;}",
    ".btn.apply{background:rgba(16,185,129,0.22);border-color:rgba(52,211,153,0.68);color:#a7f3d0;}",
    ".btn.apply:hover:not(:disabled){background:rgba(16,185,129,0.34);border-color:#34d399;}",
    ":host([data-theme='light']) .btn.apply{background:rgba(16,185,129,0.14);border-color:#059669;color:#047857;}",
    ":host([data-theme='light']) .btn.apply:hover:not(:disabled){background:rgba(16,185,129,0.24);border-color:#047857;color:#065f46;}",
    ".btn.auto-on{background:rgba(16,185,129,0.16);border-color:rgba(52,211,153,0.48);color:#6ee7b7;}",
    ":host([data-theme='light']) .btn.auto-on{background:rgba(16,185,129,0.12);border-color:rgba(5,150,105,0.42);color:#047857;}",
    ".btn.auto-off{background:rgba(71,85,105,0.24);border-color:rgba(148,163,184,0.3);color:#94a3b8;}",
    ":host([data-theme='light']) .btn.auto-off{background:rgba(15,23,42,0.04);border-color:rgba(15,23,42,0.18);color:#64748b;}",
    ".body{display:flex;flex-direction:column;gap:8px;}",
    ".body[hidden]{display:none!important;}",
    ".ban-alert{padding:8px 10px;border-radius:8px;border:1.5px solid rgba(251,191,36,0.72);background:rgba(245,158,11,0.14);color:#fef3c7;display:flex;flex-direction:column;gap:6px;}",
    ":host([data-theme='light']) .ban-alert{background:rgba(245,158,11,0.1);border-color:#d97706;color:#78350f;}",
    ".ban-alert-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;}",
    ".ban-alert-hd{font-weight:700;font-size:13.5px;color:#fbbf24;}",
    ":host([data-theme='light']) .ban-alert-hd{color:#b45309;}",
    ".ban-alert-list{display:flex;flex-wrap:wrap;gap:5px 8px;font-size:12.5px;}",
    ".ban-link{appearance:none;display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:6px;border:1px solid rgba(251,191,36,0.52);background:rgba(251,191,36,0.14);color:inherit;font:inherit;font-size:12.5px;cursor:pointer;text-align:left;}",
    ".ban-link:hover{border-color:#fbbf24;background:rgba(251,191,36,0.26);}",
    ":host([data-theme='light']) .ban-link{border-color:rgba(217,119,6,0.45);background:rgba(245,158,11,0.12);}",
    ":host([data-theme='light']) .ban-link:hover{border-color:#d97706;background:rgba(245,158,11,0.22);}",
    ".metrics{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;font-size:13.5px;color:#cbd5e1;font-variant-numeric:tabular-nums;}",
    ":host([data-theme='light']) .metrics{color:#475569;}",
    ".metrics b{color:#5cd69d;font-weight:700;}",
    ":host([data-theme='light']) .metrics b{color:#059669;}",
    ".metrics .ci-note{font-size:12px;color:#94a3b8;font-weight:500;}",
    ":host([data-theme='light']) .metrics .ci-note{color:#64748b;}",
    ".metrics .tag-shiny-boss{display:inline-flex;align-items:center;padding:1px 7px;border-radius:5px;font-size:12px;font-weight:700;background:rgba(251,191,36,0.18);border:1px solid rgba(251,191,36,0.45);color:#fde68a;}",
    ":host([data-theme='light']) .metrics .tag-shiny-boss{background:rgba(245,158,11,0.14);border-color:rgba(217,119,6,0.42);color:#b45309;}",
    ".waves{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}",
    ".wave-btn{appearance:none;padding:4px 10px;border-radius:7px;border:1px solid rgba(148,163,196,0.34);background:rgba(255,255,255,0.05);color:inherit;font:inherit;font-size:13px;font-weight:600;cursor:pointer;}",
    ".wave-btn.is-on{background:rgba(99,179,237,0.24);border-color:#63b3ed;color:#bee3f8;}",
    ":host([data-theme='light']) .wave-btn{background:rgba(15,23,42,0.04);border-color:rgba(15,23,42,0.18);}",
    ":host([data-theme='light']) .wave-btn.is-on{background:rgba(37,99,235,0.14);border-color:#2563eb;color:#1d4ed8;}",
    ".msg{padding:6px 10px;border-radius:7px;font-size:13px;font-weight:600;background:rgba(99,179,237,0.14);border:1px solid rgba(99,179,237,0.35);color:#bee3f8;}",
    ".msg.tone-ok{background:rgba(16,185,129,0.14);border-color:rgba(52,211,153,0.42);color:#a7f3d0;}",
    ".msg.tone-ban{background:linear-gradient(135deg,rgba(20,184,166,0.16),rgba(245,158,11,0.18));border-color:rgba(245,158,11,0.55);color:#fde68a;}",
    ".msg.tone-warn{background:rgba(251,191,36,0.14);border-color:rgba(251,191,36,0.45);color:#fde68a;}",
    ".msg.tone-error{background:rgba(248,113,113,0.15);border-color:rgba(248,113,113,0.48);color:#fecaca;}",
    ":host([data-theme='light']) .msg{background:rgba(37,99,235,0.08);border-color:rgba(37,99,235,0.28);color:#1e40af;}",
    ":host([data-theme='light']) .msg.tone-ok{background:rgba(16,185,129,0.1);border-color:rgba(5,150,105,0.35);color:#047857;}",
    ":host([data-theme='light']) .msg.tone-ban{background:linear-gradient(135deg,rgba(13,148,136,0.1),rgba(245,158,11,0.12));border-color:rgba(217,119,6,0.45);color:#92400e;}",
    ":host([data-theme='light']) .msg.tone-warn{background:rgba(245,158,11,0.1);border-color:rgba(217,119,6,0.4);color:#b45309;}",
    ":host([data-theme='light']) .msg.tone-error{background:rgba(239,68,68,0.09);border-color:rgba(220,38,38,0.38);color:#b91c1c;}",
    ".cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:7px;}",
    ".card-wrap{position:relative;display:flex;flex-direction:column;min-width:0;}",
    ".card{appearance:none;width:100%;height:100%;text-align:left;display:flex;flex-direction:column;gap:5px;padding:7px 9px;border-radius:8px;border:1px solid rgba(148,163,196,0.26);background:rgba(255,255,255,0.045);color:inherit;font:inherit;cursor:pointer;transition:border-color .12s,background-color .12s;}",
    ".card:hover{border-color:rgba(99,179,237,0.72);background:rgba(99,179,237,0.11);}",
    ".card.is-in-party{border-color:rgba(52,211,153,0.58);background:rgba(16,185,129,0.1);}",
    ".card.is-need-unmega{border-color:rgba(251,191,36,0.62);}",
    ".card.is-away,.card.is-locked{opacity:0.74;border-color:rgba(148,163,184,0.34);}",
    ":host([data-theme='light']) .card{background:#ffffff;border-color:rgba(15,23,42,0.15);}",
    ":host([data-theme='light']) .card:hover{background:#eff6ff;border-color:#2563eb;}",
    ":host([data-theme='light']) .card.is-in-party{background:rgba(16,185,129,0.08);border-color:rgba(5,150,105,0.45);}",
    ":host([data-theme='light']) .card.is-need-unmega{background:rgba(245,158,11,0.08);border-color:#d97706;}",
    ":host([data-theme='light']) .card.is-away,:host([data-theme='light']) .card.is-locked{background:#f1f5f9;border-color:rgba(100,116,139,0.34);}",
    ".card-top{display:flex;align-items:center;gap:7px;min-width:0;}",
    ".card-wrap.has-detail .card-top{padding-right:48px;}",
    ".spr{width:32px;height:32px;object-fit:contain;image-rendering:pixelated;flex:none;}",
    ".card-meta{display:flex;flex-direction:column;min-width:0;flex:1;gap:1px;}",
    ".card-name{font-weight:700;font-size:13.5px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
    ".card-sub{font-size:12px;color:#9aa6c1;display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;font-variant-numeric:tabular-nums;}",
    ":host([data-theme='light']) .card-sub{color:#64748b;}",
    ".tags{display:flex;flex-wrap:wrap;gap:4px;align-items:center;}",
    ".tag{display:inline-flex;align-items:center;padding:1px 6px;border-radius:4px;font-size:12px;font-weight:700;line-height:1.4;background:rgba(148,163,196,0.16);color:#cbd5e1;}",
    ".tag-in{background:rgba(16,185,129,0.22);color:#6ee7b7;}",
    ".tag-unmega{background:rgba(251,191,36,0.22);color:#fde68a;}",
    ".tag-lent{background:rgba(56,189,248,0.2);color:#7dd3fc;}",
    ".tag-away{background:rgba(248,113,113,0.2);color:#fca5a5;}",
    ".tag-lock{background:rgba(251,191,36,0.16);color:#fcd34d;}",
    ".tag-ban{background:rgba(239,68,68,0.2);color:#fca5a5;border:1px dashed rgba(251,191,36,0.65);}",
    ".tag-bloc-ban{background:rgba(249,115,22,0.22);color:#fdba74;border:1px dashed rgba(251,146,60,0.75);}",
    ".tag-unban{background:rgba(45,212,191,0.2);color:#5eead4;border:1px dashed rgba(45,212,191,0.65);}",
    ":host([data-theme='light']) .tag{background:rgba(15,23,42,0.07);color:#475569;}",
    ":host([data-theme='light']) .tag-in{background:rgba(16,185,129,0.14);color:#047857;}",
    ":host([data-theme='light']) .tag-unmega{background:rgba(245,158,11,0.16);color:#b45309;}",
    ":host([data-theme='light']) .tag-lent{background:rgba(2,132,199,0.13);color:#0369a1;}",
    ":host([data-theme='light']) .tag-away{background:rgba(239,68,68,0.12);color:#b91c1c;}",
    ":host([data-theme='light']) .tag-lock{background:rgba(245,158,11,0.16);color:#b45309;}",
    ":host([data-theme='light']) .tag-ban{background:rgba(239,68,68,0.12);color:#b91c1c;}",
    ":host([data-theme='light']) .tag-bloc-ban{background:rgba(234,88,12,0.12);color:#c2410c;border-color:rgba(234,88,12,0.55);}",
    ":host([data-theme='light']) .tag-unban{background:rgba(13,148,136,0.13);color:#0f766e;}",
    ".detail-btn{position:absolute;top:6px;right:6px;z-index:2;appearance:none;padding:2px 7px;border-radius:5px;border:1px solid rgba(148,163,196,0.38);background:rgba(15,23,42,0.84);color:#cbd5e1;font:inherit;font-size:12px;font-weight:700;line-height:1.35;cursor:pointer;}",
    ".detail-btn:hover{border-color:#63b3ed;background:rgba(59,130,246,0.28);color:#ffffff;}",
    ":host([data-theme='light']) .detail-btn{background:rgba(241,245,249,0.95);border-color:rgba(15,23,42,0.22);color:#334155;}",
    ":host([data-theme='light']) .detail-btn:hover{background:#dbeafe;border-color:#2563eb;color:#1d4ed8;}",
    ".hint{font-size:12.5px;color:#94a3b8;line-height:1.45;}",
    ":host([data-theme='light']) .hint{color:#64748b;}",
    "@media (max-width:900px),(max-height:780px){.body{max-height:min(40dvh,320px);overflow-y:auto;overscroll-behavior:contain;padding-right:2px;scrollbar-width:thin;}}",
    "@media (max-width:640px){.body{max-height:min(30dvh,220px);}.panel{padding:8px 9px;gap:6px;}.cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}.card{padding:6px 7px;}.spr{width:28px;height:28px;}}"
  ].join("");

  function hideBar(docOverride, opts) {
    const onlyGen = opts && opts.onlyGen ? String(opts.onlyGen) : null;
    if (barRemountRaf) {
      try {
        if (typeof root.cancelAnimationFrame === "function") root.cancelAnimationFrame(barRemountRaf);
        else clearTimeout(barRemountRaf);
      } catch (err) {
        // Ignore
      }
      barRemountRaf = 0;
    }
    if (barHost && barHost.parentNode && (!onlyGen || nodeMatchesGen(barHost, onlyGen))) {
      withSelfDomMutation(() => {
        try {
          barHost.parentNode.removeChild(barHost);
        } catch (err) {
          // Ignore
        }
      });
    }
    barHost = null;
    barShadow = null;
    removeAllMatchingNodes(docOverride, "#" + BAR_HOST_ID + ", [data-pcg-auto-lineup]", null, onlyGen);
  }

  function buildStageTitle(ctx, solve) {
    const meta = (solve && solve.meta) || {};
    if (!ctx || !ctx.mode) return "推荐配队";
    switch (ctx.mode) {
      case "legend":
      case "megaraid":
      case "megachapter":
      case "wb_capture":
      case "event": {
        const bName = meta.bossName || (ctx.bossId ? getMonDisplayName(ctx.bossId, null) : MODE_LABELS[ctx.mode]);
        const tLabel = meta.tierLabel || (ctx.tier === 6 ? "★ 异色捕获" : ctx.tier > 0 ? `精英 ${RANK_ROMAN[ctx.tier] || ctx.tier}` : MODE_LABELS[ctx.mode]);
        return bName && tLabel && bName !== tLabel ? `${bName} · ${tLabel}` : bName || tLabel || "首领挑战";
      }
      case "league": {
        const rName = meta.regName || ctx.reg || "";
        const tLabel = meta.tierLabel || (ctx.tier > 0 ? `精英 ${RANK_ROMAN[ctx.tier] || ctx.tier}` : "联盟挑战");
        return `${rName}联盟 · ${tLabel}`;
      }
      case "underground": {
        const thName = meta.themeName || ctx.theme || "地下洞窟";
        return `${thName} · 队伍 ${(ctx.bay != null ? Number(ctx.bay) : 0) + 1}`;
      }
      case "candy":
        return `糖果塔 · ${meta.typeName || ctx.typeKey || ""}`;
      case "bloc":
        return `宝可方块首领${meta.bossName ? " · " + meta.bossName : ""}${meta.tasteLabel ? " (" + meta.tasteLabel + ")" : ""}`;
      case "wb_shield":
        return "世界首领 · 护盾攻击";
      case "shiny_raid":
      case "fete15": {
        const bName = meta.bossName || (ctx.bossId ? getMonDisplayName(ctx.bossId, null) : "");
        const prefix = ctx.mode === "fete15" ? "庆典团本" : ctx.splitRaid ? "异色团本 (2+4)" : "异色团本";
        return bName ? `${prefix} · ${bName}` : prefix;
      }
      default:
        return MODE_LABELS[ctx.mode] || "推荐阵容";
    }
  }

  function formatDamageShort(val) {
    const n = Number(val) || 0;
    return n >= 10000 ? `${(n / 10000).toFixed(1)} 万` : String(Math.round(n));
  }

  function formatHeaderMetricPill(solve, ctx, liveDiffs) {
    if (!solve || !solve.ok) return "";
    const meta = (solve.meta && typeof solve.meta === "object") ? solve.meta : {};
    const mode = (ctx && ctx.mode) || solve.mode || "";
    let core = "";
    if (mode === "legend" || mode === "megaraid" || mode === "megachapter" || mode === "wb_capture" || mode === "event" || mode === "league") {
      const wrTransition = formatWinRateTransition(meta);
      const catchHint = resolveCatchRateHint(mode, ctx, meta);
      if (wrTransition) {
        core = wrTransition + catchHint;
      } else if (meta.winRate != null && Number.isFinite(Number(meta.winRate))) {
        core = `模拟胜率 ${formatCleanNum(meta.winRate)}%${catchHint}`;
      }
    } else if (mode === "bloc") {
      const stepLabel =
        (typeof meta.stepLabel === "string" && meta.stepLabel.trim()) ||
        (meta.step != null && Number.isFinite(Number(meta.step)) ? formatBlocStepLabel(meta.step, meta.taste || (ctx && ctx.taste)) : "");
      if (stepLabel) {
        core = `预计 ${stepLabel}`;
      }
    } else if (mode === "wb_shield") {
      const rangeTxt = formatDamageRangeShort(meta.damageLow ?? meta.low, meta.damageHigh ?? meta.high);
      if (rangeTxt) core = `预计破盾 ${rangeTxt}`;
      else if (meta.damage != null && Number.isFinite(Number(meta.damage))) core = `预计破盾 ${formatDamageShort(meta.damage)}`;
    }
    if (!core) {
      core = formatSolveMetric(solve, ctx);
    }
    const diffCount = Array.isArray(liveDiffs) ? liveDiffs.length : 0;
    if (diffCount > 0 && core && !core.includes("待调")) {
      core += ` · 待调${diffCount}招`;
    }
    return core;
  }

  function buildMetricsRowHtml(ctx, solve, active) {
    const meta = (solve && solve.meta) || {};
    const parts = [];
    if (ctx && (ctx.mode === "legend" || ctx.mode === "megaraid" || ctx.mode === "megachapter" || ctx.mode === "wb_capture" || ctx.mode === "event" || ctx.mode === "league")) {
      const wrTransition = formatWinRateTransition(meta);
      const catchHint = resolveCatchRateHint(ctx.mode, ctx, meta);
      const ciLowNote = formatCiLowNote(meta);
      const ciHtml = ciLowNote ? ` <span class="ci-note" title="Wilson 95% 置信下界">(${escHtml(ciLowNote)})</span>` : "";
      const ciTitleAttr = ciLowNote ? ` title="Wilson ${escHtml(ciLowNote)}"` : "";
      if (wrTransition) {
        parts.push(`<span${ciTitleAttr}><b>${escHtml(wrTransition)}</b>${escHtml(catchHint)}${ciHtml}</span>`);
      } else if (meta.winRate != null && Number.isFinite(Number(meta.winRate))) {
        parts.push(`<span${ciTitleAttr}>模拟胜率 <b>${escHtml(formatCleanNum(meta.winRate))}%</b>${escHtml(catchHint)}${ciHtml}</span>`);
      }
      if (meta.bossShiny === true) {
        const bossShinyPct = Number(meta.tier) >= 6 ? "+15%" : "+10%";
        parts.push(`<span class="tag-shiny-boss" title="闪光首领全属性 ${bossShinyPct}">✦闪光Boss(${bossShinyPct})</span>`);
      }
      if (meta.avgHpPct != null && Number.isFinite(Number(meta.avgHpPct))) {
        parts.push(`<span>均剩 HP <b>${Math.round(Number(meta.avgHpPct))}%</b></span>`);
      }
      if (meta.avgTurns != null && Number.isFinite(Number(meta.avgTurns))) {
        parts.push(`<span>均 <b>${Number(meta.avgTurns).toFixed(1)}</b> 回合</span>`);
      }
    } else if (ctx && ctx.mode === "underground") {
      if (meta.fromFloor != null) parts.push(`<span>起点 <b>${Math.floor(Number(meta.fromFloor))}F</b></span>`);
      if (meta.singleSeedFloor != null && Number.isFinite(Number(meta.singleSeedFloor)) && meta.avgFloor == null) {
        const runTag = meta.runN != null ? ` #${meta.runN}` : "";
        parts.push(`<span>单局模拟${escHtml(runTag)}：<b>${Math.round(Number(meta.singleSeedFloor))}F</b></span>`);
      } else if (meta.avgFloor != null && Number.isFinite(Number(meta.avgFloor))) {
        parts.push(`<span>预计均 <b>${Math.round(Number(meta.avgFloor))}F</b></span>`);
      }
      if (meta.p20Floor != null && Number.isFinite(Number(meta.p20Floor))) {
        parts.push(`<span>P20 <b>${Math.round(Number(meta.p20Floor))}F</b></span>`);
      }
      if (meta.shardEq != null && Number.isFinite(Number(meta.shardEq)) && Number(meta.shardEq) > 0) {
        parts.push(`<span>等效碎片 <b>${Math.round(Number(meta.shardEq))}</b></span>`);
      }
    } else if (ctx && ctx.mode === "candy") {
      if (meta.avgFloor != null && Number.isFinite(Number(meta.avgFloor))) {
        parts.push(`<span>预计均 <b>${escHtml(formatCleanNum(meta.avgFloor))}F</b></span>`);
        if (meta.p20Floor != null && Number.isFinite(Number(meta.p20Floor))) {
          parts.push(`<span>P20 <b>${Math.round(Number(meta.p20Floor))}F</b></span>`);
        }
        if (meta.avgCandy != null && Number.isFinite(Number(meta.avgCandy))) {
          parts.push(`<span>约 <b>${escHtml(formatCleanNum(meta.avgCandy))}</b> 糖</span>`);
        }
      } else {
        if (meta.camp != null) parts.push(`<span>目标 <b>F${Math.max(1, Number(meta.camp) - 4)}–F${Number(meta.camp) - 1}</b></span>`);
        if (meta.score != null && Math.round(Number(meta.score)) !== 5310) {
          parts.push(`<span>均分 <b>${Math.round(Number(meta.score))}</b></span>`);
        }
      }
    } else if (ctx && ctx.mode === "bloc") {
      const stepLabel =
        (typeof meta.stepLabel === "string" && meta.stepLabel.trim()) ||
        (meta.step != null && Number.isFinite(Number(meta.step)) ? formatBlocStepLabel(meta.step, meta.taste || ctx.taste) : "");
      if (stepLabel) {
        const rbTxt = meta.rainbow != null && Number.isFinite(Number(meta.rainbow)) ? ` (${Math.round(Number(meta.rainbow))} 彩虹)` : "";
        parts.push(`<span>预计 <b>${escHtml(stepLabel)}</b>${escHtml(rbTxt)}</span>`);
      }
      const p20Label =
        (typeof meta.p20StepLabel === "string" && meta.p20StepLabel.trim()) ||
        (meta.p20Step != null && Number.isFinite(Number(meta.p20Step)) ? formatBlocStepLabel(meta.p20Step, meta.taste || ctx.taste) : "");
      if (p20Label && p20Label !== stepLabel) {
        parts.push(`<span>P20 <b>${escHtml(p20Label)}</b></span>`);
      }
      if (meta.blocks != null && Number.isFinite(Number(meta.blocks))) {
        parts.push(`<span>方块 <b>${Math.round(Number(meta.blocks))}</b></span>`);
      }
      if (meta.avgHpPct != null && Number.isFinite(Number(meta.avgHpPct))) {
        parts.push(`<span>均剩 HP <b>${Math.round(Number(meta.avgHpPct))}%</b></span>`);
      }
    } else if (ctx && ctx.mode === "wb_shield") {
      const w = active.waveMeta || meta;
      const dmgLow = w.damageLow != null ? w.damageLow : w.low;
      const dmgHigh = w.damageHigh != null ? w.damageHigh : w.high;
      const rangeTxt = formatDamageRangeShort(dmgLow, dmgHigh);
      if (rangeTxt) {
        parts.push(`<span>预计破盾 <b>${escHtml(rangeTxt)}</b>${w.damage != null ? ` (均 ${escHtml(formatDamageShort(w.damage))})` : ""}</span>`);
      } else if (w.damage != null) {
        parts.push(`<span>预计破盾 <b>${escHtml(formatDamageShort(w.damage))}</b></span>`);
      }
      const boostVal = Number(w.boost ?? meta.boost ?? ctx.boost);
      if (Number.isFinite(boostVal) && boostVal > 1.001) {
        parts.push(`<span>增伤 <b>×${boostVal}</b></span>`);
      }
      if (w.power != null) parts.push(`<span>战力 <b>${Math.round(Number(w.power))}</b></span>`);
      if (w.duration != null) parts.push(`<span>耗时 <b>${Number(w.duration).toFixed(1)}s</b></span>`);
    } else if (ctx && (ctx.mode === "shiny_raid" || ctx.mode === "fete15")) {
      if (meta.avgDps != null) parts.push(`<span>均伤 <b>${Math.round(Number(meta.avgDps))}</b>${meta.bestEff ? ` (×${meta.bestEff})` : ""}</span>`);
      const lentCnt = (active.slots || []).filter((s) => s && (s.isLent || String(s.uid || "").startsWith("f:"))).length;
      if (lentCnt > 0) {
        parts.push(`<span>含 <b>${lentCnt}</b> 只好友助战</span>`);
      }
    }
    if (!parts.length && solve && solve.summary) {
      const sumText = ctx && ctx.mode === "shiny_raid" ? stripBogusShinyLootLabel(solve.summary) : solve.summary;
      parts.push(`<span><b>${escHtml(sumText)}</b></span>`);
    }
    return parts.length ? `<div class="metrics">${parts.join("")}</div>` : "";
  }

  function buildBanAlertBannerHtml(liveDiffs) {
    if (!Array.isArray(liveDiffs) || !liveDiffs.length) return "";
    const editableTasks = buildBanSyncTasks(liveDiffs);
    const syncBtn =
      editableTasks.length > 0
        ? `<button type="button" class="btn apply" data-btn="sync-bans"${banSyncInProgress ? " disabled" : ""}>${banSyncInProgress ? "正在同步禁招..." : `一键同步本队禁招（${editableTasks.length} 只）`}</button>`
        : "";
    const links = liveDiffs
      .map((d) => {
        const segs = [];
        if (d.toBan.length) segs.push(`需禁 ${d.toBan.map((m) => m.nameZh).join("、")}`);
        if (d.toBanDamagingBloc.length) segs.push(`首领增伤禁 ${d.toBanDamagingBloc.map((m) => m.nameZh).join("、")}`);
        if (d.toUnban.length) segs.push(`需开 ${d.toUnban.map((m) => m.nameZh).join("、")}`);
        if (d.toUnbanDamaging.length) segs.push(`解禁攻招 ${d.toUnbanDamaging.map((m) => m.nameZh).join("、")}`);
        if (!segs.length) return "";
        const dex = formatDexCode(d.id, null);
        return `<button type="button" class="ban-link" data-detail-uid="${escHtml(d.uid)}" title="点击打开 ${escHtml(d.nameZh)} 详情页调整招式"><b>${escHtml(dex)} ${escHtml(d.nameZh)}</b>：${escHtml(segs.join("；"))}</button>`;
      })
      .filter(Boolean)
      .join("");
    if (!links) return "";
    return `<div class="ban-alert" role="status"><div class="ban-alert-top"><div class="ban-alert-hd">变化技 / 招式优化提醒（共 ${liveDiffs.length} 只）</div>${syncBtn}</div><div class="ban-alert-list">${links}</div></div>`;
  }

  function buildCardsHtml(slots, ctx, doc, liveSave, partySet, lockedSet, liveDiffs) {
    const diffByUid = new Map();
    for (let i = 0; i < (liveDiffs || []).length; i++) {
      diffByUid.set(liveDiffs[i].uid, liveDiffs[i]);
    }
    const isWbShield = Boolean(ctx && ctx.mode === "wb_shield");

    return (slots || [])
      .map((slot, idx) => {
        if (!slot) return "";
        const physUid = String(slot.sourceUid || slot.uid || "").replace(/:unequip$/, "");
        const isLent = Boolean(slot.isLent || physUid.startsWith("f:"));
        const inParty = partySet.has(physUid);
        const away = !isLent && liveSave ? getMonAwayState(liveSave, physUid) : { inBox: true, away: null, awayLabel: "", liveMon: null };
        const needsUnequip = !isLent && Boolean(slot.unmegaNeeded) && Boolean(away.liveMon && isMegaSpeciesId(away.liveMon.id));
        const isLocked = !inParty && lockedSet.has(physUid);
        const isAway = !isLent && !away.inBox && Boolean(away.away);

        const dexCode = formatDexCode(slot.id, slot.baseId);
        const name = getMonDisplayName(slot.id, slot);
        const rankTag = Number(slot.rank) > 0 ? `${RANK_ROMAN[Number(slot.rank)] || slot.rank}阶` : "";
        const art = getMonSpriteUrls(slot.id, slot.baseId, Boolean(slot.shiny), doc);

        let rightSub = "";
        if (isWbShield && slot.wbPower != null && Number.isFinite(Number(slot.wbPower))) {
          rightSub = `<span>战力 ${Math.round(Number(slot.wbPower))}</span>`;
        } else if (slot.dmgPct != null && Number.isFinite(Number(slot.dmgPct))) {
          rightSub = `<span>输出 ${Math.round(Number(slot.dmgPct))}%</span>`;
        }

        const tags = [];
        if (inParty) tags.push('<span class="tag tag-in">已在队</span>');
        if (isLent) {
          const statBonusPct = Number(slot.statMult) > 1.001 ? Math.round((Number(slot.statMult) - 1) * 100) : 0;
          const lentTxt = statBonusPct > 0 ? `好友借用 +${statBonusPct}%` : "好友借用";
          const tip = slot.lentName ? ` title="借自好友：${escHtml(slot.lentName)}"` : "";
          tags.push(`<span class="tag tag-lent"${tip}>${escHtml(lentTxt)}</span>`);
        }
        if (needsUnequip) tags.push('<span class="tag tag-unmega">需卸超级石</span>');
        if (isAway) tags.push(`<span class="tag tag-away">${escHtml(away.awayLabel || "外出中")}</span>`);
        if (isLocked) tags.push('<span class="tag tag-lock">已锁定</span>');

        const diff = diffByUid.get(physUid);
        if (diff) {
          for (const m of diff.toBan) tags.push(`<span class="tag tag-ban">禁:${escHtml(m.nameZh)}</span>`);
          for (const m of diff.toBanDamagingBloc) tags.push(`<span class="tag tag-bloc-ban">首领增伤禁:${escHtml(m.nameZh)}</span>`);
          for (const m of diff.toUnban) tags.push(`<span class="tag tag-unban">开:${escHtml(m.nameZh)}</span>`);
          for (const m of diff.toUnbanDamaging) tags.push(`<span class="tag tag-unban">开(攻):${escHtml(m.nameZh)}</span>`);
        }
        if (!inParty && !needsUnequip && !isAway && !isLocked && !tags.length) {
          tags.push('<span class="tag">可加入</span>');
        }

        const cardCls =
          "card" +
          (inParty ? " is-in-party" : "") +
          (needsUnequip ? " is-need-unmega" : "") +
          (isAway ? " is-away" : "") +
          (isLocked ? " is-locked" : "");
        const cardTitle = inParty
          ? `点击将「${name}」移出队伍`
          : needsUnequip
            ? "请先点右上角「详情」手动卸下超级石后再入队"
            : isAway
              ? `当前处于${away.awayLabel}状态，无法入队`
              : isLent
                ? `点击切换至「好友外借」并将「${name}」加入队伍`
                : `点击将「${name}」加入队伍`;
        const detailBtn = isLent
          ? ""
          : `<button type="button" class="detail-btn" data-detail-uid="${escHtml(physUid)}" title="打开 ${escHtml(name)} 详情页（调整变化技或卸下超级石）">详情</button>`;

        return (
          `<div class="card-wrap${isLent ? "" : " has-detail"}">` +
          `<button type="button" class="${cardCls}" data-card-idx="${idx}" data-uid="${escHtml(physUid)}" title="${escHtml(cardTitle)}">` +
          `<div class="card-top">` +
          `<img class="spr" src="${escHtml(art.primary)}" data-fb="${escHtml(art.fallback)}" alt="">` +
          `<div class="card-meta">` +
          `<span class="card-name">${escHtml(dexCode)} ${escHtml(name)}${slot.shiny ? " ✦" : ""}</span>` +
          `<span class="card-sub"><span>Lv.${Math.floor(Number(slot.level) || 1)}</span>${rankTag ? `<span>${escHtml(rankTag)}</span>` : ""}${rightSub}</span>` +
          `</div>` +
          `</div>` +
          `<div class="tags">${tags.join("")}</div>` +
          `</button>` +
          detailBtn +
          `</div>`
        );
      })
      .join("");
  }

  function handlePanelClick(ev, doc) {
    if (!isContextValid(doc)) return;
    if (!ev || !ev.target) return;
    if (typeof ev.stopPropagation === "function") ev.stopPropagation();
    if (isPilotBusy()) return;

    const btn = typeof ev.target.closest === "function" ? ev.target.closest("button") : null;
    if (!btn || btn.disabled) return;

    const dataBtn = btn.getAttribute("data-btn");
    if (dataBtn === "fold") {
      panelCollapsed = !panelCollapsed;
      writeLocalFlag(BAR_FOLD_KEY, panelCollapsed);
      renderBar();
      if (!panelCollapsed && currentSession && currentSession.context && !currentSession.lastSolve && !currentSession.solving) {
        void solveForSession(currentSession.context, { autoFill: false, doc });
      }
      return;
    }
    if (dataBtn === "resolve") {
      const ctx = (currentSession && currentSession.context) || identifyContext(doc);
      if (ctx) {
        void solveForSession(ctx, { noCache: true, autoFill: false, doc });
      }
      return;
    }
    if (dataBtn === "toggle-auto") {
      const ctx = (currentSession && currentSession.context) || identifyContext(doc);
      const prefKey = mapModeToPrefKey(ctx && ctx.mode);
      const effectiveOn = isModeAutoEnabled(ctx && ctx.mode);
      const patch = effectiveOn ? { modes: { [prefKey]: false } } : { enabled: true, modes: { [prefKey]: true } };
      void saveAutoLineupPrefs(patch);
      return;
    }
    if (dataBtn === "undo") {
      void undoTeam({ doc });
      return;
    }
    if (dataBtn === "apply-all") {
      void applyRecommendedActiveTeam(doc);
      return;
    }
    if (dataBtn === "sync-bans") {
      void runSyncTeamBans(doc);
      return;
    }

    const waveAttr = btn.getAttribute("data-wb-wave");
    if (waveAttr != null && currentSession) {
      currentSession.wbWaveIndex = Math.max(0, Number(waveAttr) || 0);
      renderBar();
      return;
    }

    const detailUid = btn.getAttribute("data-detail-uid");
    if (detailUid) {
      openMonDetailNative(
        doc,
        detailUid,
        (msg, isWarn) => setBarState(isWarn ? "warn" : "idle", msg, ""),
        parseLiveSave()
      );
      return;
    }

    const cardIdxAttr = btn.getAttribute("data-card-idx");
    if (cardIdxAttr != null && currentSession) {
      const idx = Number(cardIdxAttr);
      const active = getActiveRecommendation(currentSession);
      const slot = active.slots[idx];
      if (slot) {
        void toggleOrAddSingleMon(slot, currentSession.context, doc);
      }
    }
  }

  function isBarAttachedToPicker(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc || !isPickerOpen(doc)) return false;
    const picker = doc.querySelector("#evt-pick");
    if (!picker || picker.isConnected === false) return false;
    const existing = doc.getElementById ? doc.getElementById(BAR_HOST_ID) : doc.querySelector("#" + BAR_HOST_ID);
    if (!existing || existing.isConnected === false || existing.hidden) return false;
    if (typeof picker.contains === "function" && !picker.contains(existing)) return false;
    return Boolean(barHost && barHost === existing && barShadow);
  }

  function insertBarIntoMount(host, evtHead, rpSearch, dialog) {
    if (!host || !dialog) return;
    if (evtHead && rpSearch && rpSearch.parentNode === evtHead && typeof evtHead.insertBefore === "function") {
      evtHead.insertBefore(host, rpSearch);
      return;
    }
    const fallbackAnchor =
      (dialog.querySelector && (dialog.querySelector("#evt-pc") || dialog.querySelector("#evt-pop") || dialog.querySelector("#evt-go"))) ||
      null;
    if (fallbackAnchor && fallbackAnchor.parentNode === dialog && typeof dialog.insertBefore === "function") {
      dialog.insertBefore(host, fallbackAnchor);
    } else {
      dialog.appendChild(host);
    }
  }

  function ensureBarMounted(docOverride) {
    const doc = getDoc(docOverride);
    if (!isContextValid(doc)) return null;
    if (isPilotBusy() || !isPageEmbedsEnabled()) {
      hideBar(doc);
      return null;
    }
    if (!doc || !isPickerOpen(doc) || isNonCombatPicker(doc)) {
      hideBar(doc);
      return null;
    }

    const picker = doc.querySelector("#evt-pick");
    const dialog = (picker && picker.querySelector(".evt-pick")) || picker;
    if (!dialog) return null;

    // Exact v0.6.32/v0.6.332 mount anchor: inside .evt-head right BEFORE .rp-search (survives fe() re-renders!)
    const evtHead = dialog.querySelector ? dialog.querySelector(".evt-head") : null;
    const rpSearch = evtHead && evtHead.querySelector ? evtHead.querySelector(".rp-search") : dialog.querySelector ? dialog.querySelector(".rp-search") : null;
    const mountParent = evtHead && rpSearch && rpSearch.parentNode === evtHead ? evtHead : dialog;

    const existing = doc.getElementById ? doc.getElementById(BAR_HOST_ID) : doc.querySelector("#" + BAR_HOST_ID);
    const inPicker = Boolean(barHost && barHost.isConnected !== false && (typeof picker.contains !== "function" || picker.contains(barHost)));
    if (barHost && barHost === existing && inPicker && barHost.parentNode === mountParent && barShadow) {
      barHost.hidden = false;
      removeAllMatchingNodes(doc, "#" + BAR_HOST_ID + ", [data-pcg-auto-lineup]", barHost);
      syncHostTheme(doc);
      attachEvtHeadObserver(doc);
      return barShadow;
    }

    // Reuse our detached Shadow DOM host cleanly on .evt-head DOM morph/re-render (strict singleton <= 1!)
    if (barHost && barShadow && nodeMatchesGen(barHost, MY_GEN)) {
      barHost.hidden = false;
      removeAllMatchingNodes(doc, "#" + BAR_HOST_ID + ", [data-pcg-auto-lineup]", barHost);
      withSelfDomMutation(() => {
        insertBarIntoMount(barHost, evtHead, rpSearch, dialog);
      });
      syncHostTheme(doc);
      ensureModalZFixStyle(doc);
      attachModalRootObserver(doc);
      attachEvtHeadObserver(doc);
      return barShadow;
    }

    removeAllMatchingNodes(doc, "#" + BAR_HOST_ID + ", [data-pcg-auto-lineup]");

    const host = doc.createElement("div");
    host.id = BAR_HOST_ID;
    host.setAttribute("data-pcg-auto-lineup", "1");
    host.setAttribute("data-pcg-own", "1");
    host.setAttribute("data-pcg-gen", MY_GEN);
    applyThemeToHost(host, isDocumentLightTheme(doc));

    const shadow = typeof host.attachShadow === "function" ? host.attachShadow({ mode: "open" }) : host;

    const style = doc.createElement("style");
    style.textContent = BAR_CSS;

    const panel = doc.createElement("section");
    panel.className = "panel tone-idle" + (panelCollapsed ? " is-collapsed" : "");
    panel.innerHTML =
      '<div class="head">' +
      '<div class="title-wrap">' +
      '<span class="badge">推荐配队</span>' +
      '<span class="stage-title"></span>' +
      '<span class="head-mini" hidden></span>' +
      "</div>" +
      '<div class="ctrl">' +
      '<button type="button" class="btn apply" data-btn="apply-all">⚡ 一键应用推荐阵容</button>' +
      '<button type="button" class="btn" data-btn="resolve">重新配队</button>' +
      '<button type="button" class="btn auto-on" data-btn="toggle-auto">自动: 开</button>' +
      '<button type="button" class="btn" data-btn="undo" disabled>撤销还原</button>' +
      `<button type="button" class="btn" data-btn="fold" aria-expanded="${panelCollapsed ? "false" : "true"}">${panelCollapsed ? "展开" : "收起"}</button>` +
      "</div>" +
      "</div>" +
      `<div class="body"${panelCollapsed ? " hidden" : ""}></div>`;

    panel.addEventListener("click", (ev) => handlePanelClick(ev, doc));

    shadow.appendChild(style);
    shadow.appendChild(panel);

    withSelfDomMutation(() => {
      insertBarIntoMount(host, evtHead, rpSearch, dialog);
    });

    barHost = host;
    barShadow = shadow;
    syncHostTheme(doc);
    ensureModalZFixStyle(doc);
    attachModalRootObserver(doc);
    attachEvtHeadObserver(doc);
    return shadow;
  }

  function setBarState(tone, statusText, metricText) {
    barUi = {
      tone: tone || "idle",
      statusText: String(statusText || ""),
      metricText: String(metricText || "")
    };
    renderBar();
  }

  function renderBar() {
    const doc = getDoc();
    if (!isContextValid(doc)) return;
    if (isPilotBusy() || !isPageEmbedsEnabled()) {
      hideBar(doc);
      return;
    }
    if (!doc || !isPickerOpen(doc) || isNonCombatPicker(doc) || (currentSession && currentSession.nonCombat)) {
      hideBar(doc);
      return;
    }

    const shadow = ensureBarMounted(doc);
    if (!shadow) return;

    const panel = shadow.querySelector(".panel");
    const titleEl = shadow.querySelector(".stage-title");
    const miniEl = shadow.querySelector(".head-mini");
    const applyBtn = shadow.querySelector('[data-btn="apply-all"]');
    const resolveBtn = shadow.querySelector('[data-btn="resolve"]');
    const autoBtn = shadow.querySelector('[data-btn="toggle-auto"]');
    const undoBtn = shadow.querySelector('[data-btn="undo"]');
    const foldBtn = shadow.querySelector('[data-btn="fold"]');
    const bodyEl = shadow.querySelector(".body");
    if (!panel || !titleEl || !autoBtn || !undoBtn || !foldBtn || !bodyEl) return;

    const running = Boolean((activeRun && !activeRun.finished) || singleTapInProgress || banSyncInProgress);
    const solving = Boolean(currentSession && currentSession.solving);
    const ctx = currentSession && currentSession.context;
    const solve = currentSession && currentSession.lastSolve;
    const unsupported = Boolean(currentSession && currentSession.solveUnsupported);
    const effectiveAuto = isModeAutoEnabled(ctx && ctx.mode);
    const curTeam = readDomTeamUids(doc);
    const beforeUids = (currentSession && currentSession.beforeUids) || [];
    const canUndo = !running && !solving && !sameUidList(curTeam, beforeUids);

    const active = solve && solve.ok ? getActiveRecommendation(currentSession) : { uids: [], slots: [], waveMeta: null, waves: [] };
    const liveSave = solve && solve.ok ? parseLiveSave() : null;
    const liveDiffs = solve && solve.ok ? computeLiveBanDiffs(solve, liveSave, active.slots) : [];

    panel.className = "panel tone-" + (barUi.tone || "idle") + (panelCollapsed ? " is-collapsed" : "");
    titleEl.textContent = buildStageTitle(ctx, solve);

    if (miniEl) {
      let pillText = "";
      if (panelCollapsed) {
        if (solving && (!solve || !solve.ok)) {
          pillText = "⏳ 计算中...";
        } else if (solve && solve.ok) {
          pillText = formatHeaderMetricPill(solve, ctx, liveDiffs);
        } else if (barUi.statusText) {
          pillText = barUi.statusText;
        }
      }
      miniEl.textContent = pillText;
      miniEl.hidden = !pillText;
    }

    if (applyBtn) {
      applyBtn.hidden = !ctx || unsupported;
      applyBtn.disabled = running || solving || !ctx || unsupported;
      applyBtn.textContent = running ? "上阵中..." : solving && (!solve || !solve.ok) ? "计算中..." : "⚡ 一键应用推荐阵容";
    }
    if (resolveBtn) {
      resolveBtn.hidden = panelCollapsed;
      resolveBtn.disabled = running || solving || !ctx;
      resolveBtn.textContent = solving ? "计算中..." : "重新配队";
    }
    autoBtn.hidden = panelCollapsed;
    autoBtn.textContent = effectiveAuto ? "自动: 开" : "自动: 关";
    autoBtn.className = "btn " + (effectiveAuto ? "auto-on" : "auto-off");
    autoBtn.title = effectiveAuto ? "点击关闭当前模式的开战自动上阵" : "点击开启当前模式的开战自动上阵";
    undoBtn.hidden = panelCollapsed && !canUndo;
    undoBtn.disabled = !canUndo;
    foldBtn.textContent = panelCollapsed ? "展开" : "收起";
    foldBtn.setAttribute("aria-expanded", panelCollapsed ? "false" : "true");

    bodyEl.hidden = panelCollapsed;
    if (panelCollapsed) return;

    const msgHtml = barUi.statusText
      ? `<div class="msg tone-${escHtml(barUi.tone || "idle")}">${escHtml(barUi.statusText)}</div>`
      : "";

    if (!ctx) {
      bodyEl.innerHTML = msgHtml || '<div class="hint">未能识别当前编队类型，可手动选队或重新打开窗口。</div>';
      return;
    }

    if (solving && (!solve || !solve.ok)) {
      bodyEl.innerHTML = msgHtml || '<div class="msg tone-busy">⏳ 正在计算最优推荐阵容...</div>';
      return;
    }

    if (!solve || !solve.ok) {
      if (unsupported) {
        const infoText = currentSession.solveError || "当前首领暂不支持自动模拟配队";
        bodyEl.innerHTML =
          `<div class="msg tone-idle">ℹ ${escHtml(infoText)}</div>` +
          '<div class="hint">当前首领暂未接入自动模拟，可按属性克制手动选队。</div>';
        return;
      }
      const errHtml = currentSession && currentSession.solveError
        ? `<div class="msg tone-error">⚠ ${escHtml(currentSession.solveError)}</div>`
        : msgHtml;
      bodyEl.innerHTML = errHtml + '<div class="hint">点击右上角「重新配队」计算当前挑战推荐阵容。</div>';
      return;
    }

    const partySet = new Set(curTeam);
    const lockedSet = new Set(readLockedPcUids(doc));

    const banBannerHtml = buildBanAlertBannerHtml(liveDiffs);
    const metricsHtml = buildMetricsRowHtml(ctx, solve, active);

    let wavesHtml = "";
    if (ctx.mode === "wb_shield" && active.waves.length > 1) {
      const curWaveIdx = Number(currentSession.wbWaveIndex) || 0;
      wavesHtml =
        '<div class="waves">' +
        active.waves
          .map((w, wi) => {
            const wRange = formatDamageRangeShort(w.damageLow != null ? w.damageLow : w.low, w.damageHigh != null ? w.damageHigh : w.high);
            const wLbl = wRange || formatDamageShort(w.damage);
            return `<button type="button" class="wave-btn${wi === curWaveIdx ? " is-on" : ""}" data-wb-wave="${wi}">第 ${wi + 1} 队（${escHtml(wLbl)}）</button>`;
          })
          .join("") +
        "</div>";
    }

    const cardsHtml = buildCardsHtml(active.slots, ctx, doc, liveSave, partySet, lockedSet, liveDiffs);
    const hintText =
      ctx.mode === "wb_shield"
        ? "点击卡片可单只加入或移出本轮队伍；世界首领破盾按面板力量估算（固定 10% 异色且不计口味）。"
        : "点击推荐卡片可单只加入或移出队伍，或点「一键应用推荐阵容」按序排入；点自有卡片右上角「详情」可调整变化技或卸下超级石。";

    bodyEl.innerHTML =
      banBannerHtml +
      metricsHtml +
      wavesHtml +
      msgHtml +
      `<div class="cards">${cardsHtml}</div>` +
      `<div class="hint">${escHtml(hintText)}</div>`;

    const imgs = bodyEl.querySelectorAll("img.spr");
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      img.addEventListener("error", () => {
        const fb = img.getAttribute("data-fb");
        if (fb && img.src !== fb) {
          img.src = fb;
        }
      }, { once: true });
    }
  }

  // =========================================================================
  // 5A-2. In-Game Live Team Win-Rate Floating Card (#pcg-winrate-float)
  // =========================================================================
  const WINRATE_FLOAT_CSS = [
    ":host{all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483640;pointer-events:none;font-family:'Plus Jakarta Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',-apple-system,sans-serif;}",
    ":host([hidden]){display:none!important;}",
    "*{box-sizing:border-box;}",
    ".wf{pointer-events:auto;user-select:none;touch-action:none;cursor:grab;background:rgba(15,23,42,0.95);border:1.5px solid rgba(148,163,184,0.4);color:#f1f5f9;font-size:13.5px;line-height:1.4;box-shadow:0 10px 28px rgba(2,6,23,0.48);backdrop-filter:blur(8px);transition:border-color .16s ease,box-shadow .16s ease;}",
    ".wf.is-dragging{cursor:grabbing;transition:none;box-shadow:0 14px 34px rgba(2,6,23,0.62);}",
    ".wf.is-collapsed{display:inline-flex;flex-direction:column;min-width:0;max-width:min(440px,calc(100vw - 16px));padding:7px 10px 7px 12px;border-radius:999px;}",
    ".wf:not(.is-collapsed){min-width:256px;max-width:min(350px,calc(100vw - 16px));padding:11px 14px;border-radius:14px;}",
    ":host([data-theme='light']) .wf{background:rgba(255,255,255,0.97);border-color:rgba(15,23,42,0.2);color:#0f172a;box-shadow:0 10px 26px rgba(15,23,42,0.14);}",
    ":host([data-theme='light']) .wf.is-dragging{box-shadow:0 14px 32px rgba(15,23,42,0.22);}",
    ".wf.tone-ok{border-color:rgba(52,211,153,0.72);}",
    ".wf.tone-warn{border-color:rgba(251,191,36,0.72);}",
    ".wf.tone-bad{border-color:rgba(248,113,113,0.78);}",
    ".wf.tone-busy{border-color:rgba(56,189,248,0.72);}",
    ":host([data-theme='light']) .wf.tone-ok{border-color:rgba(5,150,105,0.62);}",
    ":host([data-theme='light']) .wf.tone-warn{border-color:rgba(217,119,6,0.62);}",
    ":host([data-theme='light']) .wf.tone-bad{border-color:rgba(220,38,38,0.65);}",
    ":host([data-theme='light']) .wf.tone-busy{border-color:rgba(2,132,199,0.62);}",
    ".wf-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;}",
    ".wf-head-l{display:flex;align-items:center;gap:7px;min-width:0;flex:1 1 auto;}",
    ".wf-grip{flex:0 0 auto;font-size:13px;line-height:1;color:#94a3b8;opacity:0.78;cursor:grab;}",
    ".wf.is-dragging .wf-grip{cursor:grabbing;}",
    ":host([data-theme='light']) .wf-grip{color:#64748b;}",
    ".wf-tag{font-size:13px;font-weight:700;color:#cbd5e1;letter-spacing:0.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:165px;}",
    ".wf:not(.is-collapsed) .wf-tag{font-size:14px;max-width:210px;}",
    ":host([data-theme='light']) .wf-tag{color:#334155;}",
    ".wf-pill-val{font-size:14px;font-weight:800;font-variant-numeric:tabular-nums;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:175px;}",
    ".wf:not(.is-collapsed) .wf-pill-val{display:none;}",
    ":host([data-theme='light']) .wf-pill-val{color:#0f172a;}",
    ".wf-btns{display:inline-flex;align-items:center;gap:5px;flex:0 0 auto;margin-left:2px;}",
    ".wf-toggle{pointer-events:auto;appearance:none;border:1px solid rgba(148,163,184,0.38);background:rgba(255,255,255,0.08);color:#e2e8f0;border-radius:999px;padding:2px 9px;min-height:26px;font:inherit;font-size:12.5px;font-weight:700;line-height:1.25;cursor:pointer;white-space:nowrap;transition:background-color .12s ease,border-color .12s ease;}",
    ".wf-toggle:hover{background:rgba(99,179,237,0.22);border-color:rgba(99,179,237,0.62);color:#ffffff;}",
    ":host([data-theme='light']) .wf-toggle{background:rgba(15,23,42,0.05);border-color:rgba(15,23,42,0.2);color:#1e293b;}",
    ":host([data-theme='light']) .wf-toggle:hover{background:#eff6ff;border-color:#2563eb;color:#1d4ed8;}",
    ".wf-x{pointer-events:auto;appearance:none;display:inline-flex;align-items:center;justify-content:center;border:1px solid transparent;background:transparent;color:#94a3b8;font:inherit;font-size:16px;font-weight:700;line-height:1;min-width:26px;min-height:26px;padding:0 5px;border-radius:999px;cursor:pointer;transition:background-color .12s ease,color .12s ease;}",
    ".wf-x:hover{color:#f8fafc;background:rgba(248,113,113,0.24);border-color:rgba(248,113,113,0.45);}",
    ":host([data-theme='light']) .wf-x{color:#64748b;}",
    ":host([data-theme='light']) .wf-x:hover{color:#b91c1c;background:rgba(239,68,68,0.12);border-color:rgba(220,38,38,0.32);}",
    ".wf-detail{margin-top:8px;padding-top:7px;border-top:1px solid rgba(148,163,184,0.22);}",
    ":host([data-theme='light']) .wf-detail{border-top-color:rgba(15,23,42,0.12);}",
    ".wf-detail[hidden]{display:none!important;}",
    ".wf-main{font-size:20px;font-weight:900;line-height:1.2;letter-spacing:-0.01em;font-variant-numeric:tabular-nums;color:#f8fafc;}",
    ":host([data-theme='light']) .wf-main{color:#0f172a;}",
    ".wf.tone-ok .wf-main,.wf.tone-ok .wf-pill-val{color:#34d399;}",
    ".wf.tone-warn .wf-main,.wf.tone-warn .wf-pill-val{color:#fbbf24;}",
    ".wf.tone-bad .wf-main,.wf.tone-bad .wf-pill-val{color:#f87171;}",
    ".wf.tone-busy .wf-main,.wf.tone-busy .wf-pill-val{color:#38bdf8;}",
    ".wf.tone-busy .wf-main{font-size:15px;}",
    ":host([data-theme='light']) .wf.tone-ok .wf-main,:host([data-theme='light']) .wf.tone-ok .wf-pill-val{color:#059669;}",
    ":host([data-theme='light']) .wf.tone-warn .wf-main,:host([data-theme='light']) .wf.tone-warn .wf-pill-val{color:#d97706;}",
    ":host([data-theme='light']) .wf.tone-bad .wf-main,:host([data-theme='light']) .wf.tone-bad .wf-pill-val{color:#dc2626;}",
    ":host([data-theme='light']) .wf.tone-busy .wf-main,:host([data-theme='light']) .wf.tone-busy .wf-pill-val{color:#0284c7;}",
    ".wf-sub{margin-top:5px;font-size:13px;color:#cbd5e1;font-variant-numeric:tabular-nums;line-height:1.45;}",
    ".wf-sub:empty{display:none;}",
    ":host([data-theme='light']) .wf-sub{color:#475569;}"
  ].join("");

  let winRateHost = null;
  let winRateShadow = null;
  let winRateDebounceTimer = null;
  let winRatePendingForce = false;
  let winRateEvalSeq = 0;
  let winRateLastSig = "";
  let winRateDismissedForSession = false;
  let winRateDismissedBattleSig = "";
  let winRateCollapsed = readLocalFlag(WINRATE_FOLD_KEY, true);
  let winRatePos = null;
  let winRateLastPayload = null;
  let winRateDragCleanup = null;
  let winRateSuppressClickUntil = 0;

  function isWinRateDismissed(ctx) {
    if (winRateDismissedForSession) return true;
    if (!winRateDismissedBattleSig) return false;
    if (winRateDismissedBattleSig === "__session__") return false;
    const sig = ctx ? buildDetailPanelSig(ctx) : "";
    return Boolean(sig && sig === winRateDismissedBattleSig);
  }

  function dismissWinRateForCurrentSession(docOverride) {
    winRateDismissedForSession = true;
    const ctx = currentSession && currentSession.context;
    winRateDismissedBattleSig = ctx ? buildDetailPanelSig(ctx) : "__session__";
    removeWinRateFloat(docOverride);
  }

  function clampWinRatePosition(left, top, hostEl) {
    const doc = getDoc();
    const vw = Number(root.innerWidth) || (doc && doc.documentElement && Number(doc.documentElement.clientWidth)) || 1280;
    const vh = Number(root.innerHeight) || (doc && doc.documentElement && Number(doc.documentElement.clientHeight)) || 720;
    const rect = hostEl && typeof hostEl.getBoundingClientRect === "function" ? hostEl.getBoundingClientRect() : null;
    const w = rect && rect.width > 0 ? rect.width : (winRateCollapsed ? 280 : 310);
    const h = rect && rect.height > 0 ? rect.height : (winRateCollapsed ? 46 : 132);
    const margin = 8;
    const maxLeft = Math.max(margin, vw - w - margin);
    const maxTop = Math.max(margin, vh - h - margin);
    const numLeft = Number.isFinite(Number(left)) ? Number(left) : maxLeft;
    const numTop = Number.isFinite(Number(top)) ? Number(top) : maxTop;
    return {
      left: Math.round(Math.min(maxLeft, Math.max(margin, numLeft))),
      top: Math.round(Math.min(maxTop, Math.max(margin, numTop)))
    };
  }

  function applyWinRatePosition(hostEl, pos) {
    if (!hostEl || !hostEl.style || !pos) return;
    const clamped = clampWinRatePosition(pos.left, pos.top, hostEl);
    winRatePos = clamped;
    hostEl.style.left = clamped.left + "px";
    hostEl.style.top = clamped.top + "px";
    hostEl.style.right = "auto";
    hostEl.style.bottom = "auto";
  }

  function onWindowResize() {
    if (!isContextValid()) return;
    if (winRateHost && winRateHost.isConnected !== false && !winRateHost.hidden && winRatePos) {
      applyWinRatePosition(winRateHost, winRatePos);
    }
  }

  function bindWinRateDrag(host, wrap, doc) {
    if (!host || !wrap || typeof wrap.addEventListener !== "function") return;
    wrap.addEventListener("pointerdown", (ev) => {
      if (!isContextValid(doc)) return;
      if (!ev) return;
      if (typeof ev.button === "number" && ev.button !== 0) return;
      const target = ev.target;
      if (target && typeof target.closest === "function" && target.closest("button")) return;

      if (typeof winRateDragCleanup === "function") {
        winRateDragCleanup();
      }

      const startX = Number(ev.clientX) || 0;
      const startY = Number(ev.clientY) || 0;
      const rect = typeof host.getBoundingClientRect === "function" ? host.getBoundingClientRect() : null;
      const hasRect = Boolean(rect && (rect.width > 0 || rect.height > 0 || rect.left !== 0 || rect.top !== 0));
      let origLeft;
      let origTop;
      if (winRatePos && Number.isFinite(winRatePos.left) && Number.isFinite(winRatePos.top)) {
        origLeft = winRatePos.left;
        origTop = winRatePos.top;
      } else if (hasRect) {
        origLeft = rect.left;
        origTop = rect.top;
      } else {
        const vw = Number(root.innerWidth) || (doc && doc.documentElement && Number(doc.documentElement.clientWidth)) || 1280;
        const vh = Number(root.innerHeight) || (doc && doc.documentElement && Number(doc.documentElement.clientHeight)) || 720;
        origLeft = Math.max(8, vw - (winRateCollapsed ? 280 : 310) - 16);
        origTop = Math.max(8, vh - (winRateCollapsed ? 46 : 132) - 16);
      }

      let dragging = false;
      const pointerId = ev.pointerId;
      const evtTarget = typeof root.addEventListener === "function" ? root : doc;

      const onMove = (mev) => {
        if (!isContextValid(doc)) {
          cleanup();
          return;
        }
        const dx = (Number(mev && mev.clientX) || 0) - startX;
        const dy = (Number(mev && mev.clientY) || 0) - startY;
        if (!dragging) {
          if (Math.hypot(dx, dy) < WINRATE_DRAG_THRESHOLD_PX) return;
          dragging = true;
          if (wrap.classList) wrap.classList.add("is-dragging");
          if (pointerId != null && typeof wrap.setPointerCapture === "function") {
            try {
              wrap.setPointerCapture(pointerId);
            } catch (err) {
              // Ignore
            }
          }
        }
        if (mev && typeof mev.preventDefault === "function") mev.preventDefault();
        applyWinRatePosition(host, { left: origLeft + dx, top: origTop + dy });
      };

      const cleanup = () => {
        if (evtTarget && typeof evtTarget.removeEventListener === "function") {
          evtTarget.removeEventListener("pointermove", onMove);
          evtTarget.removeEventListener("pointerup", onUp);
          evtTarget.removeEventListener("pointercancel", onUp);
        }
        if (wrap.classList) wrap.classList.remove("is-dragging");
        if (pointerId != null && typeof wrap.releasePointerCapture === "function") {
          try {
            wrap.releasePointerCapture(pointerId);
          } catch (err) {
            // Ignore
          }
        }
        if (winRateDragCleanup === cleanup) {
          winRateDragCleanup = null;
        }
      };

      const onUp = () => {
        const wasDragging = dragging;
        cleanup();
        if (wasDragging && winRatePos) {
          winRateSuppressClickUntil = Date.now() + 200;
          writeWinRatePos(winRatePos);
        }
      };

      winRateDragCleanup = cleanup;
      if (evtTarget && typeof evtTarget.addEventListener === "function") {
        evtTarget.addEventListener("pointermove", onMove);
        evtTarget.addEventListener("pointerup", onUp);
        evtTarget.addEventListener("pointercancel", onUp);
      }
    });
  }

  function applyWinRateFoldUi(shadow, host) {
    if (!shadow) return;
    const wrap = shadow.querySelector(".wf");
    const detailEl = shadow.querySelector(".wf-detail");
    const foldBtn = shadow.querySelector('[data-wf-btn="fold"]');
    if (wrap && wrap.classList) {
      if (winRateCollapsed) wrap.classList.add("is-collapsed");
      else wrap.classList.remove("is-collapsed");
    }
    if (detailEl) detailEl.hidden = winRateCollapsed;
    if (foldBtn) {
      foldBtn.textContent = winRateCollapsed ? "展开" : "收起";
      foldBtn.title = winRateCollapsed ? "展开胜率详情" : "收起为紧凑浮标";
      foldBtn.setAttribute("aria-expanded", winRateCollapsed ? "false" : "true");
    }
    if (host && winRatePos) {
      applyWinRatePosition(host, winRatePos);
    }
  }

  function pauseLiveWinRateEval(opts) {
    if (winRateDebounceTimer) {
      clearTimeout(winRateDebounceTimer);
      winRateDebounceTimer = null;
    }
    winRatePendingForce = false;
    winRateEvalSeq++;
    winRateLastSig = "";
    if (opts && opts.hide && winRateHost) {
      try { winRateHost.hidden = true; } catch (e) { /* noop */ }
    }
  }

  function hideWinRateFloat() {
    if (typeof winRateDragCleanup === "function") {
      winRateDragCleanup();
    }
    pauseLiveWinRateEval({ hide: true });
  }

  function removeWinRateFloat(docOverride, opts) {
    const onlyGen = opts && opts.onlyGen ? String(opts.onlyGen) : null;
    hideWinRateFloat();
    if (winRateHost && winRateHost.parentNode && (!onlyGen || nodeMatchesGen(winRateHost, onlyGen))) {
      withSelfDomMutation(() => {
        try { winRateHost.parentNode.removeChild(winRateHost); } catch (e) { /* noop */ }
      });
    }
    winRateHost = null;
    winRateShadow = null;
    removeAllMatchingNodes(docOverride, "#" + WINRATE_HOST_ID + ", [data-pcg-winrate-float]", null, onlyGen);
  }

  function ensureWinRateFloatMounted(docOverride) {
    const doc = getDoc(docOverride);
    const ctx = currentSession && currentSession.context;
    if (!isContextValid(doc) || isPilotBusy() || isWinRateDismissed(ctx)) return null;
    if (!doc || !doc.body || !isPickerOpen(doc)) return null;
    const existing = doc.getElementById ? doc.getElementById(WINRATE_HOST_ID) : doc.querySelector("#" + WINRATE_HOST_ID);
    if (winRateHost && winRateHost === existing && winRateHost.isConnected !== false && winRateShadow) {
      removeAllMatchingNodes(doc, "#" + WINRATE_HOST_ID + ", [data-pcg-winrate-float]", winRateHost);
      winRateHost.hidden = false;
      if (winRatePos) {
        applyWinRatePosition(winRateHost, winRatePos);
      }
      syncHostTheme(doc);
      return winRateShadow;
    }
    removeAllMatchingNodes(doc, "#" + WINRATE_HOST_ID + ", [data-pcg-winrate-float]");
    if (typeof doc.createElement !== "function") return null;
    const host = doc.createElement("div");
    host.id = WINRATE_HOST_ID;
    host.setAttribute("data-pcg-winrate-float", "1");
    host.setAttribute("data-pcg-own", "1");
    host.setAttribute("data-pcg-gen", MY_GEN);
    applyThemeToHost(host, isDocumentLightTheme(doc));
    if (typeof host.attachShadow !== "function") return null;
    const shadow = host.attachShadow({ mode: "open" });
    const style = doc.createElement("style");
    style.textContent = WINRATE_FLOAT_CSS;

    const wrap = doc.createElement("div");
    wrap.className = "wf tone-idle" + (winRateCollapsed ? " is-collapsed" : "");

    const bar = doc.createElement("div");
    bar.className = "wf-bar";

    const headLeft = doc.createElement("div");
    headLeft.className = "wf-head-l";

    const grip = doc.createElement("span");
    grip.className = "wf-grip";
    grip.setAttribute("aria-hidden", "true");
    grip.title = "拖动调整位置";
    grip.textContent = "⠿";

    const tag = doc.createElement("span");
    tag.className = "wf-tag";
    tag.textContent = "实时胜率";

    const pillVal = doc.createElement("span");
    pillVal.className = "wf-pill-val";
    pillVal.textContent = "计算中...";

    headLeft.appendChild(grip);
    headLeft.appendChild(tag);
    headLeft.appendChild(pillVal);

    const btns = doc.createElement("div");
    btns.className = "wf-btns";

    const foldBtn = doc.createElement("button");
    foldBtn.type = "button";
    foldBtn.className = "wf-toggle";
    foldBtn.setAttribute("data-wf-btn", "fold");
    foldBtn.setAttribute("aria-expanded", winRateCollapsed ? "false" : "true");
    foldBtn.title = winRateCollapsed ? "展开胜率详情" : "收起为紧凑浮标";
    foldBtn.textContent = winRateCollapsed ? "展开" : "收起";
    foldBtn.addEventListener("pointerdown", (ev) => {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
    });
    foldBtn.addEventListener("click", (ev) => {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
      if (!isContextValid(doc) || Date.now() < winRateSuppressClickUntil) return;
      winRateCollapsed = !winRateCollapsed;
      writeLocalFlag(WINRATE_FOLD_KEY, winRateCollapsed);
      applyWinRateFoldUi(shadow, host);
    });

    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "wf-x";
    closeBtn.setAttribute("data-wf-btn", "close");
    closeBtn.setAttribute("aria-label", "关闭实时胜率浮窗");
    closeBtn.title = "本次关闭浮窗";
    closeBtn.textContent = "×";
    closeBtn.addEventListener("pointerdown", (ev) => {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
    });
    closeBtn.addEventListener("click", (ev) => {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
      dismissWinRateForCurrentSession(doc);
    });

    btns.appendChild(foldBtn);
    btns.appendChild(closeBtn);
    bar.appendChild(headLeft);
    bar.appendChild(btns);

    const detailWrap = doc.createElement("div");
    detailWrap.className = "wf-detail";
    detailWrap.hidden = winRateCollapsed;

    const mainEl = doc.createElement("div");
    mainEl.className = "wf-main";
    mainEl.textContent = "计算中...";
    const subEl = doc.createElement("div");
    subEl.className = "wf-sub";
    subEl.textContent = "";

    detailWrap.appendChild(mainEl);
    detailWrap.appendChild(subEl);
    wrap.appendChild(bar);
    wrap.appendChild(detailWrap);
    shadow.appendChild(style);
    shadow.appendChild(wrap);

    withSelfDomMutation(() => {
      doc.body.appendChild(host);
    });

    winRateHost = host;
    winRateShadow = shadow;
    bindWinRateDrag(host, wrap, doc);

    if (!winRatePos) {
      const savedPos = readWinRatePos();
      if (savedPos) winRatePos = savedPos;
    }
    if (winRatePos) {
      applyWinRatePosition(host, winRatePos);
    }

    syncHostTheme(doc);
    return shadow;
  }

  function renderWinRateFloat(payload, docOverride) {
    const doc = getDoc(docOverride);
    const ctx = currentSession && currentSession.context;
    if (!isContextValid(doc) || isApplyInProgress()) return;
    if (isPilotBusy() || isWinRateDismissed(ctx)) {
      removeWinRateFloat(doc);
      return;
    }
    if (!doc || !isPickerOpen(doc)) {
      removeWinRateFloat(doc);
      return;
    }
    winRateLastPayload = payload ? Object.assign({}, payload) : null;
    const shadow = ensureWinRateFloatMounted(doc);
    if (!shadow) return;
    const wrap = shadow.querySelector(".wf");
    const tagEl = shadow.querySelector(".wf-tag");
    const pillValEl = shadow.querySelector(".wf-pill-val");
    const mainEl = shadow.querySelector(".wf-main");
    const subEl = shadow.querySelector(".wf-sub");
    if (!wrap || !tagEl || !mainEl || !subEl) return;
    const tone = (payload && payload.tone) || "idle";
    const headline = (payload && payload.headline) || "—";
    wrap.className = "wf tone-" + tone + (winRateCollapsed ? " is-collapsed" : "");
    tagEl.textContent = (payload && payload.targetLabel) || "实时胜率";
    if (pillValEl) pillValEl.textContent = headline;
    mainEl.textContent = headline;
    subEl.textContent = (payload && payload.detail) || "";
    applyWinRateFoldUi(shadow, winRateHost);
  }

  function scheduleLiveWinRateEval(docOverride, opts) {
    const doc = getDoc(docOverride);
    const ctx = currentSession && currentSession.context;
    if (!isContextValid(doc) || isPilotBusy() || isApplyInProgress() || isWinRateDismissed(ctx)) return;
    if (!doc || !isPickerOpen(doc)) return;
    if (!ctx || !ctx.mode) return;
    const force = Boolean(opts && opts.force);
    winRatePendingForce = Boolean(winRatePendingForce || force);
    const delayMs = winRatePendingForce ? 35 : 160;
    if (winRateDebounceTimer) clearTimeout(winRateDebounceTimer);
    winRateDebounceTimer = setTimeout(async () => {
      winRateDebounceTimer = null;
      const runForce = winRatePendingForce;
      winRatePendingForce = false;
      const curCtx = currentSession && currentSession.context;
      if (!isContextValid(doc) || isPilotBusy() || isApplyInProgress() || isWinRateDismissed(curCtx) || !isPickerOpen(doc)) return;
      if (!curCtx || !curCtx.mode) return;
      const teamUids = readDomTeamUids(doc);
      const sig = JSON.stringify([curCtx.mode, curCtx.bossId, curCtx.tier, curCtx.rawTier,
        curCtx.reg, curCtx.theme, curCtx.taste, curCtx.day, curCtx.run, curCtx.boost, curCtx.two, curCtx.bossType, curCtx.fromFloor, curCtx.night, teamUids]);
      if (!runForce && sig === winRateLastSig) return;
      winRateLastSig = sig;
      const mySeq = ++winRateEvalSeq;
      const modeLabel = MODE_LABELS[curCtx.mode] || "当前战斗";
      renderWinRateFloat({
        tone: "busy",
        targetLabel: modeLabel,
        headline: "计算中...",
        detail: `当前已选 ${teamUids.length} 只精灵`
      }, doc);
      const saveRaw = readRawSave();
      const res = await sendRuntimeMessage({
        type: "PCG_EVALUATE_BATTLE_TEAM",
        payload: {
          saveRaw,
          req: Object.assign({}, curCtx, { teamUids })
        }
      }, 6000);
      if (!isContextValid(doc) || mySeq !== winRateEvalSeq || isApplyInProgress() || !isPickerOpen(doc) || isPilotBusy() || isWinRateDismissed(curCtx)) return;
      if (!sameUidList(teamUids, readDomTeamUids(doc))) {
        scheduleLiveWinRateEval(doc, { force: true });
        return;
      }
      if (res && res.ok) {
        if (res.unsynced) winRateLastSig = "";
        let headline = res.headline || `已选 ${teamUids.length} 只`;
        let detail = res.detail || "";
        if (curCtx.mode === "shiny_raid") {
          headline = stripBogusShinyLootLabel(headline);
          detail = stripBogusShinyLootLabel(detail);
        }
        const evalMeta = (res.meta && typeof res.meta === "object") ? res.meta : res;
        const evalCatchHint = resolveCatchRateHint(curCtx.mode, curCtx, evalMeta);
        if (evalCatchHint && !headline.includes("捕获率") && /%/.test(headline)) {
          headline += evalCatchHint;
        }
        if (evalMeta && evalMeta.bossShiny === true && !detail.includes("闪光Boss") && !detail.includes("✦闪光")) {
          const bossShinyPct = Number(evalMeta.tier ?? curCtx.tier) >= 6 ? "+15%" : "+10%";
          const shinyTag = `✦闪光Boss(${bossShinyPct})`;
          detail = detail ? `${detail} · ${shinyTag}` : shinyTag;
        }
        renderWinRateFloat({
          tone: res.tone || "idle",
          targetLabel: res.targetLabel || modeLabel,
          headline,
          detail
        }, doc);
      } else if (res && res.unsupported) {
        renderWinRateFloat({
          tone: "idle",
          targetLabel: modeLabel,
          headline: "暂不支持模拟",
          detail: String(res.reason || res.error || "当前首领暂未接入自动模拟")
        }, doc);
      } else {
        winRateLastSig = "";
        renderWinRateFloat({
          tone: "idle",
          targetLabel: modeLabel,
          headline: `已选 ${teamUids.length} 只`,
          detail: (res && res.error) ? String(res.error) : "等待实时测算"
        }, doc);
      }
    }, delayMs);
  }

  // =========================================================================
  // 5B. Battle Detail Panel Auto-Lineup (Zero-Manual-Click + #pcg-battle-auto-pill)
  // =========================================================================
  const PILL_CSS = [
    ":host{all:initial;display:block;grid-column:1 / -1;flex:0 0 auto;align-self:stretch;width:100%;max-width:100%;min-width:0;box-sizing:border-box;margin:8px 0 2px;position:relative;z-index:2;font-family:'Plus Jakarta Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',-apple-system,sans-serif;}",
    ":host([hidden]){display:none!important;}",
    "*{box-sizing:border-box;}",
    ".pill{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 10px;width:100%;max-width:100%;min-width:0;padding:8px 12px;border-radius:10px;background:rgba(16,24,40,0.92);border:1px solid rgba(94,160,230,0.38);color:#eef4ff;box-shadow:0 2px 8px rgba(2,6,23,0.26);font-size:13.5px;line-height:1.4;}",
    ".pill.tone-ok{border-color:rgba(52,211,153,0.52);}",
    ".pill.tone-ban{border-color:rgba(245,158,11,0.62);background:linear-gradient(135deg,rgba(15,52,58,0.94),rgba(48,36,14,0.94));}",
    ".pill.tone-warn{border-color:rgba(251,191,36,0.52);}",
    ".pill.tone-error{border-color:rgba(248,113,113,0.55);}",
    ".pill.tone-busy{border-color:rgba(56,189,248,0.55);}",
    ".pill-info{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-width:0;flex:1 1 200px;}",
    ".pill-actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px;flex:0 0 auto;margin-left:auto;}",
    ".st{font-weight:700;font-size:14px;color:#f8fafc;white-space:normal;overflow-wrap:anywhere;}",
    ".pill.tone-ok .st{color:#6ee7b7;}",
    ".pill.tone-ban .st{color:#fbbf24;}",
    ".pill.tone-warn .st{color:#fcd34d;}",
    ".pill.tone-error .st{color:#fca5a5;}",
    ".pill.tone-busy .st{color:#7dd3fc;}",
    ".mt{font-size:13px;color:#cbd5e1;font-variant-numeric:tabular-nums;white-space:normal;overflow-wrap:anywhere;}",
    ".mt:empty{display:none;}",
    ".pbtn{appearance:none;display:inline-flex;align-items:center;justify-content:center;min-height:30px;border:1px solid rgba(148,163,184,0.36);background:rgba(30,41,59,0.9);color:#e2e8f0;border-radius:999px;padding:4px 12px;font-size:13px;font-weight:600;line-height:1.3;cursor:pointer;font-family:inherit;white-space:nowrap;flex-shrink:0;transition:background-color .12s ease,border-color .12s ease,opacity .12s ease;}",
    ".pbtn:hover:not(:disabled){background:rgba(51,65,85,0.96);border-color:rgba(148,163,184,0.58);}",
    ".pbtn:disabled{opacity:0.44;cursor:not-allowed;}",
    ".pbtn.pri{background:linear-gradient(135deg,#0284c7,#2563eb);border-color:rgba(125,211,252,0.55);color:#ffffff;}",
    ".pbtn.pri:hover:not(:disabled){background:linear-gradient(135deg,#0369a1,#1d4ed8);}",
    ":host([data-theme='light']) .pill{background:rgba(248,250,252,0.97);border-color:rgba(37,99,235,0.3);color:#0f172a;box-shadow:0 2px 8px rgba(15,23,42,0.08);}",
    ":host([data-theme='light']) .pill.tone-ok{border-color:rgba(5,150,105,0.48);background:rgba(240,253,244,0.96);}",
    ":host([data-theme='light']) .pill.tone-ban{border-color:rgba(217,119,6,0.55);background:linear-gradient(135deg,rgba(240,253,250,0.97),rgba(255,251,235,0.97));}",
    ":host([data-theme='light']) .pill.tone-warn{border-color:rgba(217,119,6,0.48);background:rgba(255,251,235,0.96);}",
    ":host([data-theme='light']) .pill.tone-error{border-color:rgba(220,38,38,0.48);background:rgba(254,242,242,0.96);}",
    ":host([data-theme='light']) .pill.tone-busy{border-color:rgba(2,132,199,0.48);background:rgba(240,249,255,0.96);}",
    ":host([data-theme='light']) .st{color:#0f172a;}",
    ":host([data-theme='light']) .pill.tone-ok .st{color:#047857;}",
    ":host([data-theme='light']) .pill.tone-ban .st{color:#b45309;}",
    ":host([data-theme='light']) .pill.tone-warn .st{color:#b45309;}",
    ":host([data-theme='light']) .pill.tone-error .st{color:#b91c1c;}",
    ":host([data-theme='light']) .pill.tone-busy .st{color:#0369a1;}",
    ":host([data-theme='light']) .mt{color:#475569;}",
    ":host([data-theme='light']) .pbtn{background:#ffffff;border-color:rgba(15,23,42,0.2);color:#1e293b;}",
    ":host([data-theme='light']) .pbtn:hover:not(:disabled){background:#eff6ff;border-color:#2563eb;color:#1d4ed8;}",
    ":host([data-theme='light']) .pbtn.pri{background:linear-gradient(135deg,#0284c7,#2563eb);border-color:#1d4ed8;color:#ffffff;}",
    ":host([data-theme='light']) .pbtn.pri:hover:not(:disabled){background:linear-gradient(135deg,#0369a1,#1d4ed8);color:#ffffff;}"
  ].join("");

  const PILL_ESCAPE_CLASS_SET = Object.freeze(new Set([
    "cr-slots",
    "bb-tiles",
    "rc-team",
    "f15-tl",
    "ug-slots",
    "team-slots",
    "ct-slots",
    "bb-eye",
    "bb-acts"
  ]));

  const PILL_ESCAPE_TAG_SET = Object.freeze(new Set([
    "H1", "H2", "H3", "H4", "H5", "H6", "SPAN", "P", "LABEL"
  ]));

  const PILL_SLOT_CHILD_CLASS_SET = Object.freeze(new Set([
    "slot",
    "cr-slot",
    "ug-slot",
    "bb-tile",
    "lz-mon",
    "rc-grp"
  ]));

  const PILL_ROOT_ID_SET = Object.freeze(new Set([
    "map-root",
    "mega-root",
    "candy-root",
    "bloc-root",
    "wb-root",
    "chroma-root",
    "raid-root"
  ]));

  function readSavedEventTeamUids(liveSave, key) {
    if (!liveSave || !key) return [];
    const et = liveSave.eventTeams;
    if (!et || typeof et !== "object") return [];
    const arr = et[key];
    if (!Array.isArray(arr)) return [];
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] != null && String(arr[i]).trim() !== "") {
        out.push(String(arr[i]).trim());
      }
    }
    return out;
  }

  function isTriggerActiveAndVisible(el, doc) {
    if (!isElVisible(el)) return false;
    let cur = el.parentNode;
    while (cur && cur !== doc && cur !== doc.documentElement) {
      if (cur.hidden) return false;
      if (typeof cur.getAttribute === "function" && cur.getAttribute("hidden") != null) return false;
      if (cur.classList && cur.classList.contains("screen") && !cur.classList.contains("active")) return false;
      if (cur.id === "modal-root" || (cur.tagName && String(cur.tagName).toUpperCase() === "DIALOG")) return false;
      cur = cur.parentNode;
    }
    return true;
  }

  function extractImgBossId(container, matcher) {
    if (!container || typeof container.querySelectorAll !== "function") return null;
    const imgs = container.querySelectorAll("img");
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      const byData = img && img.dataset && img.dataset.id ? Number(img.dataset.id) : NaN;
      const cand = Number.isFinite(byData) && byData > 0 ? byData : parseBossIdFromImgSrc(getAttrOrPropSrc(img));
      if (cand && (!matcher || matcher(cand))) {
        return cand;
      }
    }
    return null;
  }

  function identifyDetailPanelContext(triggerEl, docOverride, saveOverride) {
    if (!triggerEl || !triggerEl.dataset) return null;
    const doc = getDoc(docOverride);
    if (!doc) return null;
    const liveSave = saveOverride || parseLiveSave();
    const d = triggerEl.dataset;

    // 1. LegendZone / MegaChapter ([data-lz-team])
    if (d.lzTeam != null || (typeof triggerEl.hasAttribute === "function" && triggerEl.hasAttribute("data-lz-team"))) {
      const zoneId = Number(d.lzTeam);
      if (!Number.isFinite(zoneId) || zoneId <= 0) return null;
      if (zoneId >= 9000000 || isMegaChapterBossId(zoneId)) {
        const resolvedBossId = zoneId >= 9000000 ? zoneId - 9000000 : zoneId;
        const resolvedZoneId = zoneId >= 9000000 ? zoneId : 9000000 + zoneId;
        return makeContext({
          mode: "megachapter",
          key: "zone:" + zoneId,
          size: 6,
          bossId: resolvedBossId,
          zoneId: resolvedZoneId,
          bypassLink: true,
          tier: 0,
          rawTier: 0
        });
      }
      let tier = 0;
      if (String(d.lzChroma) === "1") {
        tier = 6;
      } else if (d.lzTier != null && d.lzTier !== "") {
        const n = Number(d.lzTier);
        tier = Number.isFinite(n) && n >= 0 ? n : 0;
      }
      const det = (typeof triggerEl.closest === "function" && triggerEl.closest(".mp-det")) || doc.querySelector("#map-root .mp-det");
      const imgBossId = extractImgBossId(det, (id) => lzMatchesBoss(zoneId, id));
      return makeContext({
        mode: "legend",
        key: "zone:" + zoneId,
        size: 6,
        bossId: imgBossId || zoneId,
        tier,
        rawTier: tier
      });
    }

    // 2. Tuesday MegaRaid ([data-mr-team])
    if (d.mrTeam != null || (typeof triggerEl.hasAttribute === "function" && triggerEl.hasAttribute("data-mr-team"))) {
      const bossId = Number(d.mrTeam);
      if (!Number.isFinite(bossId) || bossId <= 0) return null;
      const rawTierNum = d.mrTier != null && d.mrTier !== "" ? Number(d.mrTier) : 1;
      const rawTier = Number.isFinite(rawTierNum) && rawTierNum > 0 ? rawTierNum : 1;
      const tier = rawTier === 7 ? 1 : rawTier;
      return makeContext({
        mode: "megaraid",
        key: "zone:" + bossId,
        size: 6,
        bossId,
        tier,
        rawTier,
        reg: "kalos"
      });
    }

    // 3. Elite League ([data-lg-team])
    if (d.lgTeam != null || (typeof triggerEl.hasAttribute === "function" && triggerEl.hasAttribute("data-lg-team"))) {
      const reg = String(d.lgTeam || "").trim() || null;
      const goLeague =
        (reg && doc.querySelector('#map-root .mp-go[data-league="' + cssEscape(reg) + '"]')) ||
        doc.querySelector("#map-root .mp-go[data-league]");
      const tier = resolveLeagueTier(goLeague, reg, liveSave);
      return makeContext({
        mode: "league",
        key: reg ? "league:" + reg : "league",
        size: 6,
        bossId: null,
        tier,
        rawTier: tier,
        reg
      });
    }

    // 4. Candy Tower ([data-cr-team])
    if (d.crTeam != null || (typeof triggerEl.hasAttribute === "function" && triggerEl.hasAttribute("data-cr-team"))) {
      const rootTypeEl =
        doc.querySelector("#candy-root .cr-type .type[data-type]") ||
        doc.querySelector(".cr-type .type[data-type]");
      const typeKey =
        (rootTypeEl && rootTypeEl.dataset && rootTypeEl.dataset.type) ||
        (liveSave && liveSave.candy && liveSave.candy.run && liveSave.candy.run.type) ||
        (liveSave && liveSave.candy && liveSave.candy.last && liveSave.candy.last.type) ||
        null;
      const normType = typeKey ? String(typeKey).toLowerCase().trim() : null;
      const { floor, camp } = resolveCandyFloorCamp(liveSave, normType);
      return makeContext({
        mode: "candy",
        key: "candy",
        size: 6,
        typeKey: normType,
        floor,
        camp
      });
    }

    // 5. Pokéblock Boss ([data-bb-team])
    if (d.bbTeam != null || (typeof triggerEl.hasAttribute === "function" && triggerEl.hasAttribute("data-bb-team"))) {
      const { parisDay, run } = resolveBlocDayAndRun(liveSave);
      const blocRoot = doc.querySelector("#bloc-root") || (typeof triggerEl.closest === "function" && triggerEl.closest("#bloc-root")) || doc;
      const bossContainer = (blocRoot.querySelector && blocRoot.querySelector(".bb-boss")) || blocRoot;
      const blocLast = liveSave && liveSave.bloc && liveSave.bloc.last && typeof liveSave.bloc.last === "object"
        ? liveSave.bloc.last
        : null;
      const isBlocLastToday = Boolean(blocLast && String(blocLast.day || "").trim() === parisDay);
      const blocLegacy = liveSave && liveSave.blocInfo && typeof liveSave.blocInfo === "object"
        ? liveSave.blocInfo
        : null;
      const isBlocLegacyToday = Boolean(blocLegacy && String(blocLegacy.day || "").trim() === parisDay);
      let bossId = extractImgBossId(bossContainer);
      if (!bossId && isBlocLastToday && Number.isFinite(Number(blocLast.boss)) && Number(blocLast.boss) > 0) {
        bossId = Number(blocLast.boss);
      } else if (!bossId && isBlocLegacyToday && Number.isFinite(Number(blocLegacy.boss)) && Number(blocLegacy.boss) > 0) {
        bossId = Number(blocLegacy.boss);
      }
      let taste = detectBlocTasteFromContainer(blocRoot);
      if (!taste && isBlocLastToday && blocLast.taste) {
        taste = String(blocLast.taste).toLowerCase().trim();
      } else if (!taste && isBlocLegacyToday && blocLegacy.taste) {
        taste = String(blocLegacy.taste).toLowerCase().trim();
      }
      return makeContext({
        mode: "bloc",
        key: "bloc",
        size: 10,
        bossId,
        taste,
        day: parisDay,
        run
      });
    }

    // 6. World Boss — Shield Attack ([data-wb-pick])
    if (d.wbPick != null || (typeof triggerEl.hasAttribute === "function" && triggerEl.hasAttribute("data-wb-pick"))) {
      return makeContext({
        mode: "wb_shield",
        key: "wb",
        size: 6,
        bossId: 493,
        tier: 0,
        rawTier: 0,
        reg: "sinnoh",
        ...shieldFields(doc, liveSave),
        disallowArceus: true,
        excludeUids: dedupeStrings(collectWorldBossExclusions(liveSave))
      });
    }

    // 7. World Boss — Arceus Capture / Phase 2 Elite I-V / Stage 6 Shiny ([data-wbz-team])
    if (d.wbzTeam != null || (typeof triggerEl.hasAttribute === "function" && triggerEl.hasAttribute("data-wbz-team"))) {
      const wbStage = detectWbCaptureStage(doc, liveSave, null);
      return makeContext({
        mode: "wb_capture",
        disallowArceus: true,
        excludeUids: dedupeStrings(collectWorldBossExclusions(liveSave)),
        key: "zone:493",
        size: 6,
        bossId: wbStage.bossId,
        tier: wbStage.tier,
        rawTier: wbStage.rawTier,
        reg: "sinnoh"
      });
    }

    // 8. Shiny Raid ([data-raid-edit] — v0.6.32 split 2 own + 4 lent)
    if (d.raidEdit != null || (typeof triggerEl.hasAttribute === "function" && triggerEl.hasAttribute("data-raid-edit"))) {
      const det = typeof triggerEl.closest === "function" ? triggerEl.closest(".rc-det[data-rc]") : null;
      const reg = String(d.raidEdit || (det && det.dataset && det.dataset.rc) || "").trim() || null;
      const bossId = extractImgBossId(det || doc.querySelector("#chroma-root"));
      return makeContext({
        mode: "shiny_raid",
        key: reg ? "raid:" + reg : "raid",
        size: 6,
        splitRaid: true,
        maxOwn: 2,
        maxFriends: 4,
        includeFriends: true,
        bossId,
        tier: 0,
        rawTier: 0,
        reg
      });
    }

    // 9. Fête 15 000 Raid ([data-f15-edit])
    if (d.f15Edit != null || (typeof triggerEl.hasAttribute === "function" && triggerEl.hasAttribute("data-f15-edit"))) {
      const card = typeof triggerEl.closest === "function" ? triggerEl.closest(".f15-card") : null;
      const reg = String(d.f15Edit || "").trim() || null;
      const bossId = extractImgBossId(card);
      return makeContext({
        mode: "fete15",
        key: reg ? "fete15:" + reg : "fete15",
        size: 2,
        bossId,
        tier: 0,
        rawTier: 0,
        reg
      });
    }

    return null;
  }

  function buildDetailPanelSig(ctx) {
    if (!ctx) return "";
    return [
      ctx.key || "",
      ctx.bossId != null ? String(ctx.bossId) : "",
      ctx.tier != null ? String(ctx.tier) : "0",
      ctx.mode || "",
      ctx.typeKey || "",
      ctx.taste || "",
      ctx.run != null ? String(ctx.run) : "",
      ctx.boost != null ? String(ctx.boost) : "",
      ctx.two ?? "", ctx.bossType ?? "", ctx.attacksLeft ?? ""
    ].join("|");
  }

  function findVisibleDetailTriggers(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc) return [];
    const seen = new Set();
    const out = [];
    for (let i = 0; i < DETAIL_ROOT_SELECTORS.length; i++) {
      const rootEl = doc.querySelector(DETAIL_ROOT_SELECTORS[i]);
      if (!rootEl) continue;
      const btns = rootEl.querySelectorAll ? rootEl.querySelectorAll(DETAIL_TRIGGER_SELECTOR) : [];
      for (let j = 0; j < btns.length; j++) {
        const el = btns[j];
        if (!el || seen.has(el)) continue;
        if (!isTriggerActiveAndVisible(el, doc)) continue;
        seen.add(el);
        out.push(el);
      }
    }
    return out;
  }

  function hasAnyClass(el, classSet) {
    if (!el) return false;
    if (el.classList && typeof el.classList.contains === "function") {
      for (const cls of classSet) {
        if (el.classList.contains(cls)) return true;
      }
    }
    const raw = typeof el.className === "string" ? el.className : "";
    if (raw) {
      const parts = raw.trim().split(/\s+/);
      for (let i = 0; i < parts.length; i++) {
        if (classSet.has(parts[i])) return true;
      }
    }
    return false;
  }

  function findAncestorByClass(el, className) {
    if (!el) return null;
    if (typeof el.closest === "function") {
      try {
        const hit = el.closest("." + className);
        if (hit) return hit;
      } catch (err) {
        // Fallback below
      }
    }
    let cur = el;
    while (cur && cur.nodeType === 1) {
      if (cur.classList && typeof cur.classList.contains === "function" && cur.classList.contains(className)) {
        return cur;
      }
      if (typeof cur.className === "string" && (" " + cur.className + " ").includes(" " + className + " ")) {
        return cur;
      }
      cur = cur.parentNode;
    }
    return null;
  }

  function isSlotOrInlineContainer(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName ? String(el.tagName).toUpperCase() : "";
    if (PILL_ESCAPE_TAG_SET.has(tag)) return true;
    if (hasAnyClass(el, PILL_ESCAPE_CLASS_SET)) return true;
    const rawCls = typeof el.className === "string" ? el.className : "";
    if (rawCls && /(?:^|\s)[\w-]*(?:slots|tiles|slot-grid)(?:\s|$)/i.test(rawCls)) {
      return true;
    }

    // Check computed or inline display: grid / inline-grid / inline-flex / inline / horizontal flex
    let disp = "";
    let flexDir = "";
    if (typeof root.getComputedStyle === "function") {
      try {
        const cs = root.getComputedStyle(el);
        if (cs) {
          disp = String(cs.display || "").toLowerCase().trim();
          flexDir = String(cs.flexDirection || "").toLowerCase().trim();
        }
      } catch (err) {
        // Fallback to inline style below
      }
    }
    if (!disp && el.style) {
      disp = String(el.style.display || "").toLowerCase().trim();
      flexDir = String(el.style.flexDirection || "").toLowerCase().trim();
    }
    if (disp === "grid" || disp === "inline-grid" || disp === "inline-flex" || disp === "inline") {
      return true;
    }
    if (disp === "flex" && flexDir !== "column" && flexDir !== "column-reverse") {
      return true;
    }

    // Check if container directly holds multiple team slot tiles (e.g., .cr-slot / .slot / .ug-slot / .bb-tile)
    const kids = el.children || el.childNodes;
    if (kids && kids.length >= 2) {
      let slotCount = 0;
      for (let i = 0; i < kids.length; i++) {
        const child = kids[i];
        if (!child || child.nodeType !== 1) continue;
        if (
          hasAnyClass(child, PILL_SLOT_CHILD_CLASS_SET) ||
          (typeof child.hasAttribute === "function" && child.hasAttribute("data-cr-team")) ||
          (child.dataset && child.dataset.crTeam != null)
        ) {
          slotCount++;
          if (slotCount >= 2) return true;
        }
      }
    }
    return false;
  }

  function resolveDetailPillMountPoint(triggerEl, docOverride) {
    const doc = getDoc(docOverride);
    if (!triggerEl || !triggerEl.parentNode) return null;

    // 1. Candy Tower: mount cleanly inside .cr-team AFTER .cr-slots (NEVER inside .cr-slots grid!)
    const crTeam = findAncestorByClass(triggerEl, "cr-team");
    if (crTeam && !isSlotOrInlineContainer(crTeam)) {
      return { parent: crTeam, afterEl: null };
    }
    const crSlots = findAncestorByClass(triggerEl, "cr-slots");
    if (crSlots && crSlots.parentNode && crSlots.parentNode.nodeType === 1) {
      return { parent: crSlots.parentNode, afterEl: crSlots };
    }

    // 2. Legend Zone / Mega Chapter / Tuesday Mega Raid / Elite League / World Boss Shield & Capture:
    //    mount inside .dc-sec.lz-team AFTER .lz-mons (escapes <h4> on World Boss screens!)
    const lzTeam = findAncestorByClass(triggerEl, "lz-team");
    if (lzTeam && !isSlotOrInlineContainer(lzTeam)) {
      return { parent: lzTeam, afterEl: null };
    }

    // 3. Shiny Raid: mount inside .dc-sec.rc-sec AFTER <span class="rc-team"> (NEVER splits player & ally groups!)
    const rcSec = findAncestorByClass(triggerEl, "rc-sec");
    if (rcSec && !isSlotOrInlineContainer(rcSec)) {
      return { parent: rcSec, afterEl: null };
    }

    // 4. Pokéblock Boss: mount cleanly at trailing end of .bb-left (escapes .bb-eye/.bb-tiles/.bb-acts AND avoids a.UI.morph index collision with .bb-rule!)
    const isBbTrigger =
      (triggerEl.dataset && triggerEl.dataset.bbTeam != null) ||
      (typeof triggerEl.hasAttribute === "function" && triggerEl.hasAttribute("data-bb-team"));
    const bbLeft =
      findAncestorByClass(triggerEl, "bb-left") ||
      (isBbTrigger && doc && typeof doc.querySelector === "function" ? doc.querySelector("#bloc-root .bb-left") : null);
    if (bbLeft && !isSlotOrInlineContainer(bbLeft)) {
      return { parent: bbLeft, afterEl: null };
    }

    // 5. Fête 15 000 Raid: escape both <span class="rc-team"> and <span class="f15-tl">
    const f15Tl = findAncestorByClass(triggerEl, "f15-tl");
    if (f15Tl && f15Tl.parentNode && f15Tl.parentNode.nodeType === 1) {
      return { parent: f15Tl.parentNode, afterEl: f15Tl };
    }

    // 6. Generic .dc-sec wrapper (if vertical block)
    const dcSec = findAncestorByClass(triggerEl, "dc-sec");
    if (dcSec && !isSlotOrInlineContainer(dcSec)) {
      return { parent: dcSec, afterEl: null };
    }

    // 7. Generic slot-grid / inline-header escape (covers .ct-team / .team-slots / .ug-slots / future grids)
    let anchor = triggerEl;
    for (let hop = 0; hop < 4; hop++) {
      const p = anchor && anchor.parentNode;
      if (!p || p.nodeType !== 1) break;
      if (p === doc.body || p === doc.documentElement || (p.id && PILL_ROOT_ID_SET.has(p.id))) break;
      if (!p.parentNode || p.parentNode.nodeType !== 1 || p.parentNode === doc.documentElement) break;
      if (!isSlotOrInlineContainer(p)) break;
      anchor = p;
    }

    const finalParent = anchor && anchor.parentNode;
    if (!finalParent) return null;
    // If even the root boundary container is a grid/slot container, append at end (with grid-column: 1 / -1)
    if (isSlotOrInlineContainer(finalParent)) {
      return { parent: finalParent, afterEl: null };
    }
    return { parent: finalParent, afterEl: anchor };
  }

  function insertPillIntoMount(host, parent, afterEl) {
    if (!host || !parent) return;
    if (afterEl && afterEl.parentNode === parent && typeof parent.insertBefore === "function") {
      parent.insertBefore(host, afterEl.nextSibling || null);
    } else {
      parent.appendChild(host);
    }
  }

  function removeDetailPill(docOverride, opts) {
    const onlyGen = opts && opts.onlyGen ? String(opts.onlyGen) : null;
    if (pillRemountRaf && typeof root.cancelAnimationFrame === "function") {
      try {
        root.cancelAnimationFrame(pillRemountRaf);
      } catch (err) {
        // Ignore
      }
      pillRemountRaf = 0;
    }
    if (detailPillHost && detailPillHost.parentNode && (!onlyGen || nodeMatchesGen(detailPillHost, onlyGen))) {
      withSelfDomMutation(() => {
        try {
          detailPillHost.parentNode.removeChild(detailPillHost);
        } catch (err) {
          // Ignore
        }
      });
    }
    detailPillHost = null;
    detailPillShadow = null;
    detailPillTrigger = null;
    detailPillCtx = null;
    removeAllMatchingNodes(docOverride, "#" + PILL_HOST_ID + ", [data-pcg-battle-pill]", null, onlyGen);
  }

  function ensureDetailPillMounted(triggerEl, ctx, docOverride) {
    const doc = getDoc(docOverride);
    if (!isContextValid(doc)) return null;
    if (isPilotBusy()) {
      removeDetailPill(doc);
      return null;
    }
    if (!doc || !triggerEl || !triggerEl.parentNode || triggerEl.isConnected === false || !isTriggerActiveAndVisible(triggerEl, doc)) {
      removeDetailPill(doc);
      return null;
    }

    const mount = resolveDetailPillMountPoint(triggerEl, doc);
    if (!mount || !mount.parent) return null;
    const { parent, afterEl } = mount;

    const existing = doc.getElementById ? doc.getElementById(PILL_HOST_ID) : doc.querySelector("#" + PILL_HOST_ID);
    const positionMatches = Boolean(
      detailPillHost &&
      detailPillHost.parentNode === parent &&
      (afterEl ? nextElementSiblingSafe(afterEl) === detailPillHost : lastElementChildSafe(parent) === detailPillHost)
    );
    if (
      detailPillHost &&
      detailPillHost === existing &&
      positionMatches &&
      detailPillShadow
    ) {
      detailPillTrigger = triggerEl;
      detailPillCtx = ctx;
      removeAllMatchingNodes(doc, "#" + PILL_HOST_ID + ", [data-pcg-battle-pill]", detailPillHost);
      syncHostTheme(doc);
      return detailPillShadow;
    }

    // Reuse existing Shadow DOM pill host cleanly when a.UI.morph detaches or repositions it (zero style flash!)
    if (detailPillHost && detailPillShadow && nodeMatchesGen(detailPillHost, MY_GEN)) {
      removeAllMatchingNodes(doc, "#" + PILL_HOST_ID + ", [data-pcg-battle-pill]", detailPillHost);
      withSelfDomMutation(() => {
        insertPillIntoMount(detailPillHost, parent, afterEl);
      });
      detailPillTrigger = triggerEl;
      detailPillCtx = ctx;
      syncHostTheme(doc);
      return detailPillShadow;
    }

    removeAllMatchingNodes(doc, "#" + PILL_HOST_ID + ", [data-pcg-battle-pill]");

    const host = doc.createElement("aside");
    host.id = PILL_HOST_ID;
    host.setAttribute("data-pcg-battle-pill", "1");
    host.setAttribute("data-pcg-own", "1");
    host.setAttribute("data-pcg-gen", MY_GEN);
    applyThemeToHost(host, isDocumentLightTheme(doc));

    const shadow = typeof host.attachShadow === "function" ? host.attachShadow({ mode: "open" }) : host;

    const style = doc.createElement("style");
    style.textContent = PILL_CSS;

    const pill = doc.createElement("div");
    pill.className = "pill tone-idle";

    const infoWrap = doc.createElement("div");
    infoWrap.className = "pill-info";

    const stEl = doc.createElement("span");
    stEl.className = "st";
    stEl.textContent = "⚡ 自动配队就绪";

    const mtEl = doc.createElement("span");
    mtEl.className = "mt";
    mtEl.textContent = "";

    const actionsWrap = doc.createElement("div");
    actionsWrap.className = "pill-actions";

    const runBtn = doc.createElement("button");
    runBtn.type = "button";
    runBtn.className = "pbtn pri";
    runBtn.setAttribute("data-pill-btn", "fill");
    runBtn.textContent = "⚡ 立即配队";

    const undoBtn = doc.createElement("button");
    undoBtn.type = "button";
    undoBtn.className = "pbtn";
    undoBtn.setAttribute("data-pill-btn", "undo");
    undoBtn.textContent = "撤销还原";
    undoBtn.disabled = true;

    runBtn.addEventListener("click", (ev) => {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      if (!isContextValid(doc) || isPilotBusy() || detailAutoFillInProgress) return;
      const activeCtx = detailPillCtx || ctx;
      const activeTrig = detailPillTrigger || triggerEl;
      const liveTrigger = findMatchingTrigger(activeCtx, doc) || activeTrig;
      const liveCtx = identifyDetailPanelContext(liveTrigger, doc) || activeCtx;
      if (liveTrigger && liveCtx) {
        void runDetailPanelAutoFill(liveTrigger, liveCtx, { doc, forceManual: true });
      }
    });

    undoBtn.addEventListener("click", (ev) => {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      if (!isContextValid(doc) || isPilotBusy() || detailAutoFillInProgress) return;
      const activeCtx = detailPillCtx || ctx;
      const activeTrig = detailPillTrigger || triggerEl;
      const sig = buildDetailPanelSig(activeCtx);
      const rec = detailRecords.get(sig);
      const liveTrigger = findMatchingTrigger(activeCtx, doc) || activeTrig;
      if (liveTrigger && rec && Array.isArray(rec.beforeUids)) {
        void undoDetailPanelTeam(liveTrigger, activeCtx, rec, { doc });
      }
    });

    infoWrap.appendChild(stEl);
    infoWrap.appendChild(mtEl);
    actionsWrap.appendChild(runBtn);
    actionsWrap.appendChild(undoBtn);
    pill.appendChild(infoWrap);
    pill.appendChild(actionsWrap);
    shadow.appendChild(style);
    shadow.appendChild(pill);

    withSelfDomMutation(() => {
      insertPillIntoMount(host, parent, afterEl);
    });

    detailPillHost = host;
    detailPillShadow = shadow;
    detailPillTrigger = triggerEl;
    detailPillCtx = ctx;
    syncHostTheme(doc);
    return shadow;
  }

  function findMatchingTrigger(ctx, docOverride) {
    if (!ctx) return null;
    const doc = getDoc(docOverride);
    const triggers = findVisibleDetailTriggers(doc);
    const wantSig = buildDetailPanelSig(ctx);
    for (let i = 0; i < triggers.length; i++) {
      const c = identifyDetailPanelContext(triggers[i], doc);
      if (c && buildDetailPanelSig(c) === wantSig) {
        return triggers[i];
      }
    }
    return wantSig ? null : (triggers[0] || null);
  }

  function renderDetailPill(triggerEl, ctx, docOverride) {
    const doc = getDoc(docOverride);
    if (!isContextValid(doc)) return;
    if (isPilotBusy()) {
      removeDetailPill(doc);
      return;
    }
    if (!doc || !triggerEl || !ctx || triggerEl.isConnected === false || !isTriggerActiveAndVisible(triggerEl, doc)) {
      removeDetailPill(doc);
      return;
    }

    const shadow = ensureDetailPillMounted(triggerEl, ctx, doc);
    if (!shadow) return;

    const pill = shadow.querySelector(".pill");
    const stEl = shadow.querySelector(".st");
    const mtEl = shadow.querySelector(".mt");
    const runBtn = shadow.querySelector('[data-pill-btn="fill"]');
    const undoBtn = shadow.querySelector('[data-pill-btn="undo"]');
    if (!pill || !stEl || !mtEl || !runBtn || !undoBtn) return;

    const sig = buildDetailPanelSig(ctx);
    const rec = detailRecords.get(sig);
    const autoOn = isModeAutoEnabled(ctx.mode);
    const busy = detailAutoFillInProgress;

    const tone = rec ? rec.tone : "idle";
    const statusText = rec && rec.statusText ? rec.statusText : autoOn ? "⚡ 自动配队就绪" : "自动配队已关闭";
    const metricText = rec && rec.metricText ? rec.metricText : "";

    let canUndo = false;
    if (!busy && rec && Array.isArray(rec.beforeUids) && rec.canUndo) {
      const curSaved = readSavedEventTeamUids(parseLiveSave(), ctx.key);
      canUndo = !sameUidList(curSaved, rec.beforeUids);
    }

    pill.className = "pill tone-" + (tone || "idle");
    stEl.textContent = statusText;
    mtEl.textContent = metricText ? "· " + metricText : "";
    runBtn.disabled = busy;
    runBtn.textContent = busy ? "配队中..." : "⚡ 立即配队";
    undoBtn.disabled = !canUndo;
  }

  function clickTriggerSafely(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains("mp-go")) return false;
    if (el.id === "evt-go" || (typeof el.closest === "function" && el.closest("#evt-go"))) return false;
    return clickSafe(el);
  }

  async function runDetailPanelAutoFill(triggerEl, ctx, opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    const doc = getDoc(options.doc);
    const forceManual = Boolean(options.forceManual);
    const settleMs = options.saveSettleMs != null && Number(options.saveSettleMs) >= 0 ? Number(options.saveSettleMs) : DETAIL_SAVE_SETTLE_MS;
    const openWaitMs = Number(options.openWaitMs) > 0 ? Number(options.openWaitMs) : DETAIL_OPEN_WAIT_MS;
    const pollMs = Number(options.pollMs) > 0 ? Number(options.pollMs) : POLL_INTERVAL_MS;

    if (!checkAliveOrTeardown(doc) || !doc || !triggerEl || !ctx) {
      return { ok: false, error: "无有效战斗详情面板" };
    }
    if (isPilotBusy()) {
      removeDetailPill();
      return { ok: false, yielded: true, reason: "pilot", error: "Lite 自动调度运行中，已退让" };
    }
    if (isPickerOpen(doc) || detailAutoFillInProgress) {
      return { ok: false, skipped: true, reason: "busy" };
    }

    const sig = buildDetailPanelSig(ctx);
    if (!forceManual) {
      if (!isModeAutoEnabled(ctx.mode)) {
        renderDetailPill(triggerEl, ctx, doc);
        return { ok: false, skipped: true, reason: "disabled" };
      }
      if (detailHandledSig === sig) {
        renderDetailPill(triggerEl, ctx, doc);
        return { ok: true, skipped: true, reason: "already-handled" };
      }
    }

    const myDetailRun = ++detailRunSeq;
    detailHandledSig = sig;
    detailActiveSig = sig;
    detailRecords.set(sig, {
      tone: "busy",
      statusText: "⏳ 正在后台计算最优阵容...",
      metricText: "",
      beforeUids: null,
      wantUids: null,
      ctx,
      canUndo: false
    });
    renderDetailPill(triggerEl, ctx, doc);

    // Step 1: Solve in background FIRST (zero visual flicker if already optimal)
    const solved = await requestBattleSolution(ctx);
    if (!checkAliveOrTeardown(doc) || detailRunSeq !== myDetailRun) {
      return { ok: false, aborted: true, abortReason: "stale" };
    }
    if (isPilotBusy()) {
      removeDetailPill();
      return { ok: false, yielded: true, reason: "pilot" };
    }
    if (isPickerOpen(doc)) {
      return { ok: false, aborted: true, abortReason: "picker-open" };
    }
    if (!solved || !solved.ok || !Array.isArray(solved.uids) || solved.uids.length === 0) {
      if (solved && solved.unsupported) {
        const infoMsg = String(solved.reason || solved.error || "当前首领暂不支持自动模拟配队");
        detailRecords.set(sig, {
          tone: "idle",
          statusText: "ℹ " + infoMsg,
          metricText: "",
          beforeUids: null,
          wantUids: null,
          ctx,
          canUndo: false
        });
        const infoTrigger = findMatchingTrigger(ctx, doc);
        if (infoTrigger) renderDetailPill(infoTrigger, ctx, doc);
        return { ok: false, unsupported: true, reason: infoMsg };
      }
      const errMsg = (solved && solved.error) || "配队计算失败";
      detailRecords.set(sig, {
        tone: "error",
        statusText: "⚠ " + errMsg,
        metricText: "",
        beforeUids: null,
        wantUids: null,
        ctx,
        canUndo: false
      });
      const errTrigger = findMatchingTrigger(ctx, doc);
      if (errTrigger) renderDetailPill(errTrigger, ctx, doc);
      return { ok: false, error: errMsg };
    }

    const wantUids = dedupeStrings(solved.uids);
    const metricText = formatSolveMetric(solved, ctx);
    const liveSave = parseLiveSave();
    const currentSavedUids = readSavedEventTeamUids(liveSave, ctx.key);

    // Step 2a: Already identical -> 0 clicks!
    if (sameUidList(currentSavedUids, wantUids)) {
      const liveDiffs = computeLiveBanDiffs(solved, liveSave, Array.isArray(solved.slots) ? solved.slots : []);
      const hasBanDiffs = liveDiffs.length > 0;
      detailRecords.set(sig, {
        tone: hasBanDiffs ? "ban" : "ok",
        statusText: hasBanDiffs ? `✓ 阵容已就位 · 待调 ${liveDiffs.length} 只招式` : "✓ 当前已是推荐最优队",
        metricText,
        beforeUids: currentSavedUids.slice(),
        wantUids,
        ctx,
        canUndo: false
      });
      const okTrigger = findMatchingTrigger(ctx, doc);
      if (okTrigger) renderDetailPill(okTrigger, ctx, doc);
      return { ok: true, alreadyOptimal: true, uids: currentSavedUids, metricText, liveBanDiffCount: liveDiffs.length };
    }

    // Step 2b: Different -> save beforeUids, open #evt-pick, fillTeam, wait 120ms, close [data-evt-close]
    let beforeUids = currentSavedUids.slice();
    let userTouched = false;
    const onDetailUserTouch = (ev) => {
      if (!ev || ev.isTrusted !== true) return;
      const target = ev.target;
      if (!target || typeof target.closest !== "function") return;
      if (target.closest("#" + BAR_HOST_ID) || target.closest("#" + PILL_HOST_ID)) return;
      if (target.closest(PICKER_EDIT_SELECTOR)) {
        userTouched = true;
      }
    };

    if (!acquireAutoLineupMutex()) {
      removeDetailPill();
      return { ok: false, yielded: true, reason: "pilot", error: "其他自动模块运行中，已退让" };
    }

    detailAutoFillInProgress = true;
    if (typeof doc.addEventListener === "function") {
      doc.addEventListener("pointerdown", onDetailUserTouch, true);
    }

    try {
      const liveTrigger = findMatchingTrigger(ctx, doc);
      if (!liveTrigger) {
        return { ok: false, aborted: true, abortReason: "target-changed" };
      }
      if (!clickTriggerSafely(liveTrigger)) {
        const err = "未能打开编队选择界面";
        detailRecords.set(sig, {
          tone: "warn",
          statusText: "⚠ " + err,
          metricText,
          beforeUids,
          wantUids,
          ctx,
          canUndo: false
        });
        renderDetailPill(liveTrigger, ctx, doc);
        return { ok: false, error: err };
      }

      const openRes = await waitUntil(
        () => isPickerOpen(doc),
        openWaitMs,
        pollMs,
        () => {
          if (!checkAliveOrTeardown(doc)) return "invalidated";
          if (isPilotBusy()) return "pilot";
          if (userTouched) return "user";
          return null;
        }
      );
      if (openRes.aborted) {
        if (openRes.abortReason === "pilot") {
          hideBar();
          removeDetailPill();
          return { ok: false, yielded: true, reason: "pilot" };
        }
        return { ok: false, aborted: true, abortReason: openRes.abortReason };
      }
      if (!openRes.ok) {
        const err = "等待编队窗口打开超时";
        detailRecords.set(sig, {
          tone: "warn",
          statusText: "⚠ " + err,
          metricText,
          beforeUids,
          wantUids,
          ctx,
          canUndo: false
        });
        renderDetailPill(findMatchingTrigger(ctx, doc) || triggerEl, ctx, doc);
        return { ok: false, error: err };
      }

      if (!beforeUids.length) {
        beforeUids = readDomTeamUids(doc);
      }
      openSessionActive = true;
      currentSession = {
        openId: ++openSeq,
        context: ctx,
        beforeUids: beforeUids.slice(),
        lastWantUids: null,
        lastSolve: solved,
        wbWaveIndex: 0,
        solving: false,
        solveError: "",
        nonCombat: false
      };
      attachTeamObserver(doc);
      ensureBarMounted(doc);

      const fillRes = await fillTeam(wantUids, {
        doc,
        metricText,
        slots: Array.isArray(solved.slots) ? solved.slots : [],
        isUndo: false,
        stepDelayMs: options.stepDelayMs,
        pollMs
      });

      if ((fillRes && fillRes.aborted && fillRes.abortReason === "user") || userTouched) {
        // Leave #evt-pick open in the user's hands!
        detailRecords.set(sig, {
          tone: "warn",
          statusText: "检测到手动调整，已停止自动上阵",
          metricText: "",
          beforeUids,
          wantUids,
          ctx,
          canUndo: false
        });
        return fillRes || { ok: false, aborted: true, abortReason: "user" };
      }

      if (fillRes && fillRes.yielded) {
        removeDetailPill();
        return fillRes;
      }

      if (fillRes && fillRes.ok) {
        // Wait 120ms for synchronous Game.save() + UI settle
        if (settleMs > 0) await sleep(settleMs);
        if (!checkAliveOrTeardown(doc)) {
          return { ok: false, aborted: true, abortReason: "invalidated" };
        }
        if (userTouched) {
          detailRecords.set(sig, {
            tone: "warn",
            statusText: "检测到手动调整，已保留编队窗口",
            metricText: "",
            beforeUids,
            wantUids,
            ctx,
            canUndo: false
          });
          return { ok: false, aborted: true, abortReason: "user" };
        }
        if (isPilotBusy()) {
          hideBar();
          removeDetailPill();
          return { ok: false, yielded: true, reason: "pilot" };
        }

        // Close #evt-pick via [data-evt-close] to return cleanly to the battle detail screen
        if (isPickerOpen(doc)) {
          const closeBtn =
            doc.querySelector("#evt-pick [data-evt-close]") ||
            doc.querySelector("[data-evt-close]");
          if (closeBtn) {
            clickSafe(closeBtn);
          }
        }
        if (!isPickerOpen(doc)) {
          handlePickerClosed();
        }

        detailAutoFillInProgress = false;
        const liveDiffsAfter = computeLiveBanDiffs(
          solved,
          parseLiveSave() || liveSave,
          Array.isArray(solved.slots) ? solved.slots : []
        );
        const hasBanDiffsAfter = liveDiffsAfter.length > 0;
        detailRecords.set(sig, {
          tone: hasBanDiffsAfter ? "ban" : "ok",
          statusText: hasBanDiffsAfter ? `✓ 阵容已就位 · 待调 ${liveDiffsAfter.length} 只招式` : "✓ 已自动上阵最优队",
          metricText,
          beforeUids,
          wantUids,
          ctx,
          canUndo: !sameUidList(beforeUids, wantUids)
        });
        const refreshedTrigger = findMatchingTrigger(ctx, doc);
        if (refreshedTrigger) renderDetailPill(refreshedTrigger, ctx, doc);
        return { ok: true, uids: fillRes.uids, beforeUids, metricText, liveBanDiffCount: liveDiffsAfter.length };
      }

      detailAutoFillInProgress = false;
      const failMsg = (fillRes && fillRes.error) || "自动上阵未完成";
      detailRecords.set(sig, {
        tone: "warn",
        statusText: "⚠ " + failMsg,
        metricText,
        beforeUids,
        wantUids,
        ctx,
        canUndo: false
      });
      const failTrigger = findMatchingTrigger(ctx, doc);
      if (failTrigger) renderDetailPill(failTrigger, ctx, doc);
      return fillRes || { ok: false, error: failMsg };
    } finally {
      releaseAutoLineupMutex();
      if (typeof doc.removeEventListener === "function") {
        doc.removeEventListener("pointerdown", onDetailUserTouch, true);
      }
      detailAutoFillInProgress = false;
      if (checkAliveOrTeardown(doc) && isPickerOpen(doc) && !isPilotBusy()) {
        syncPickerState(doc);
      }
    }
  }

  async function undoDetailPanelTeam(triggerEl, ctx, record, opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    const doc = getDoc(options.doc);
    const settleMs = options.saveSettleMs != null && Number(options.saveSettleMs) >= 0 ? Number(options.saveSettleMs) : DETAIL_SAVE_SETTLE_MS;
    const openWaitMs = Number(options.openWaitMs) > 0 ? Number(options.openWaitMs) : DETAIL_OPEN_WAIT_MS;
    const pollMs = Number(options.pollMs) > 0 ? Number(options.pollMs) : POLL_INTERVAL_MS;

    if (!checkAliveOrTeardown(doc) || !doc || !triggerEl || !ctx || !record || !Array.isArray(record.beforeUids)) {
      return { ok: false, error: "无可还原的原阵容记录" };
    }
    if (isPilotBusy() || detailAutoFillInProgress || isPickerOpen(doc)) {
      return { ok: false, skipped: true };
    }

    if (!acquireAutoLineupMutex()) {
      removeDetailPill();
      return { ok: false, yielded: true, reason: "pilot", error: "其他自动模块运行中，已退让" };
    }

    const sig = buildDetailPanelSig(ctx);
    detailHandledSig = sig;
    detailAutoFillInProgress = true;
    try {
      const liveTrigger = findMatchingTrigger(ctx, doc);
      if (!liveTrigger || !clickTriggerSafely(liveTrigger)) {
        return { ok: false, error: "未能打开编队窗口进行撤销" };
      }
      const openRes = await waitUntil(() => isPickerOpen(doc), openWaitMs, pollMs, () => (isPilotBusy() ? "pilot" : null));
      if (!openRes.ok) {
        return { ok: false, error: "等待编队窗口打开超时" };
      }
      openSessionActive = true;
      currentSession = {
        openId: ++openSeq,
        context: ctx,
        beforeUids: record.beforeUids.slice(),
        lastWantUids: record.wantUids ? record.wantUids.slice() : null,
        lastSolve: null,
        wbWaveIndex: 0,
        solving: false,
        solveError: "",
        nonCombat: false
      };
      const res = await fillTeam(record.beforeUids.slice(), {
        doc,
        isUndo: true,
        metricText: "",
        stepDelayMs: options.stepDelayMs,
        pollMs
      });
      if (res && res.ok) {
        if (settleMs > 0) await sleep(settleMs);
        if (isPickerOpen(doc) && !isPilotBusy()) {
          const closeBtn =
            doc.querySelector("#evt-pick [data-evt-close]") ||
            doc.querySelector("[data-evt-close]");
          if (closeBtn) clickSafe(closeBtn);
        }
        if (!isPickerOpen(doc)) {
          handlePickerClosed();
        }
        detailAutoFillInProgress = false;
        detailRecords.set(sig, {
          tone: "idle",
          statusText: "✓ 已撤销并还原原阵容",
          metricText: "",
          beforeUids: record.beforeUids.slice(),
          wantUids: record.wantUids,
          ctx,
          canUndo: false
        });
        renderDetailPill(findMatchingTrigger(ctx, doc) || triggerEl, ctx, doc);
      }
      return res;
    } finally {
      releaseAutoLineupMutex();
      detailAutoFillInProgress = false;
      if (checkAliveOrTeardown(doc) && isPickerOpen(doc) && !isPilotBusy()) {
        syncPickerState(doc);
      }
    }
  }

  async function scanDetailPanels(docOverride) {
    detailScanTimer = null;
    const doc = getDoc(docOverride);
    if (!checkAliveOrTeardown(doc) || !doc) return null;

    if (isPilotBusy()) {
      removeDetailPill(doc);
      return null;
    }
    if (detailAutoFillInProgress || isPickerOpen(doc)) {
      return null;
    }

    const triggers = findVisibleDetailTriggers(doc);
    if (!triggers.length) {
      detailActiveSig = null;
      detailHandledSig = null;
      removeDetailPill(doc);
      return null;
    }

    const triggerEl = triggers[0];
    const ctx = identifyDetailPanelContext(triggerEl, doc);
    if (!ctx) {
      return null;
    }

    const sig = buildDetailPanelSig(ctx);
    if (detailActiveSig !== sig) {
      detailActiveSig = sig;
      if (detailHandledSig && detailHandledSig !== sig) {
        detailHandledSig = null;
      }
    }

    await waitForPrefs(250);
    if (!checkAliveOrTeardown(doc) || isPilotBusy() || detailAutoFillInProgress || isPickerOpen(doc)) {
      return null;
    }

    const liveTrigger = (triggerEl && triggerEl.parentNode && triggerEl.isConnected !== false && isTriggerActiveAndVisible(triggerEl, doc))
      ? triggerEl
      : findMatchingTrigger(ctx, doc);
    if (!liveTrigger || liveTrigger.isConnected === false || !isTriggerActiveAndVisible(liveTrigger, doc)) {
      removeDetailPill(doc);
      return null;
    }

    renderDetailPill(liveTrigger, ctx, doc);

    if (isModeAutoEnabled(ctx.mode) && detailHandledSig !== sig) {
      return runDetailPanelAutoFill(liveTrigger, ctx, { doc, forceManual: false });
    }
    return { ok: true, context: ctx, sig };
  }

  function scheduleDetailScan(docOverride) {
    if (!checkAliveOrTeardown(docOverride) || isPilotBusy() || detailAutoFillInProgress) return;
    if (detailScanTimer) {
      clearTimeout(detailScanTimer);
    }
    detailScanTimer = setTimeout(() => {
      detailScanTimer = null;
      if (!checkAliveOrTeardown(docOverride)) return;
      void scanDetailPanels(docOverride);
    }, DETAIL_SCAN_DEBOUNCE_MS);
  }

  function schedulePillMorphRecovery(docOverride) {
    const doc = getDoc(docOverride);
    if (!checkAliveOrTeardown(doc) || isPilotBusy() || detailAutoFillInProgress || isPickerOpen(doc)) return;
    const now = Date.now();
    pillMorphRecoveryTimes = pillMorphRecoveryTimes.filter((ts) => now - ts < 1500);
    if (pillMorphRecoveryTimes.length >= 6) {
      scheduleDetailScan(doc);
      return;
    }
    if (pillRemountRaf) return;
    pillMorphRecoveryTimes.push(now);
    const runRecovery = () => {
      pillRemountRaf = 0;
      if (!checkAliveOrTeardown(doc) || isPilotBusy() || detailAutoFillInProgress || isPickerOpen(doc)) return;
      const activeCtx = detailPillCtx;
      const liveTrigger = activeCtx ? findMatchingTrigger(activeCtx, doc) : null;
      if (liveTrigger && activeCtx) {
        renderDetailPill(liveTrigger, activeCtx, doc);
      } else {
        scheduleDetailScan(doc);
      }
    };
    if (typeof root.requestAnimationFrame === "function") {
      pillRemountRaf = root.requestAnimationFrame(runRecovery);
    } else {
      pillRemountRaf = setTimeout(runRecovery, 16);
    }
  }

  function attachDetailObserver(docOverride) {
    const doc = getDoc(docOverride);
    if (!checkAliveOrTeardown(doc) || !doc || typeof root.MutationObserver !== "function") return false;
    if (detailObserver) return true;

    const target = doc.body || doc.documentElement;
    if (!target) return false;

    detailObserver = new root.MutationObserver((mutations) => {
      if (!checkAliveOrTeardown(doc)) return;
      if (selfMutatingDomDepth > 0 || detailAutoFillInProgress || isPilotBusy()) return;
      if (observedPickerEl && observedPickerEl.isConnected === false) {
        attachPickerObserver(doc);
      }
      let pillDetached = false;
      let barDetached = false;
      if (Array.isArray(mutations) && mutations.length > 0) {
        let relevant = false;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          const t = m && m.target;
          if (!t) continue;
          if (isOwnHostNode(t)) continue;
          if (
            typeof t.closest === "function" &&
            (t.closest("#" + PILL_HOST_ID) || t.closest("#" + BAR_HOST_ID) || t.closest("#" + WINRATE_HOST_ID))
          ) {
            continue;
          }
          if (m.type === "childList") {
            const added = m.addedNodes || [];
            const removed = m.removedNodes || [];
            let onlyOwnCurrentAdded = added.length > 0 && removed.length === 0;
            if (onlyOwnCurrentAdded) {
              for (let j = 0; j < added.length; j++) {
                const an = added[j];
                if (!isOwnHostNode(an) || !nodeMatchesGen(an, MY_GEN)) {
                  onlyOwnCurrentAdded = false;
                  break;
                }
              }
              if (onlyOwnCurrentAdded) continue;
            }
            let onlyOwnRemoved = removed.length > 0 && added.length === 0;
            if (onlyOwnRemoved) {
              for (let j = 0; j < removed.length; j++) {
                const rn = removed[j];
                if (!isOwnHostNode(rn)) {
                  onlyOwnRemoved = false;
                  break;
                }
                if (detailPillHost && rn === detailPillHost && detailPillHost.isConnected === false) {
                  pillDetached = true;
                }
                if (barHost && rn === barHost && barHost.isConnected === false) {
                  barDetached = true;
                }
              }
              if (onlyOwnRemoved) continue;
            }
            for (let j = 0; j < removed.length; j++) {
              if (detailPillHost && removed[j] === detailPillHost && detailPillHost.isConnected === false) {
                pillDetached = true;
              }
              if (barHost && removed[j] === barHost && barHost.isConnected === false) {
                barDetached = true;
              }
            }
          }
          relevant = true;
          break;
        }
        if (barDetached && isPickerOpen(doc) && isPageEmbedsEnabled() && !isNonCombatPicker(doc) && !(currentSession && currentSession.nonCombat)) {
          scheduleBarMorphRecovery(doc);
        }
        if (!relevant) {
          if (pillDetached && detailPillHost && detailPillHost.isConnected === false && !isPickerOpen(doc)) {
            schedulePillMorphRecovery(doc);
          }
          return;
        }
      }
      if (isPickerOpen(doc)) {
        if (isPageEmbedsEnabled() && !isNonCombatPicker(doc) && !(currentSession && currentSession.nonCombat) && !isBarAttachedToPicker(doc)) {
          if ((openSessionActive && currentSession) || !openDebounceTimer) {
            scheduleBarMorphRecovery(doc);
          }
        }
        return;
      }
      scheduleDetailScan(doc);
    });
    try {
      detailObserver.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "hidden", "data-mr-team", "data-mr-tier", "data-wbz-elite", "aria-selected"]
      });
    } catch (err) {
      // Ignore
    }
    scheduleDetailScan(doc);
    return true;
  }

  // =========================================================================
  // 6. Picker MutationObserver & Session Lifecycle
  // =========================================================================
  function scheduleBarMorphRecovery(docOverride) {
    const doc = getDoc(docOverride);
    if (!checkAliveOrTeardown(doc) || isPilotBusy() || !isPageEmbedsEnabled() || !isPickerOpen(doc)) return;
    if (isNonCombatPicker(doc) || (currentSession && currentSession.nonCombat)) return;
    const now = Date.now();
    barMorphRecoveryTimes = barMorphRecoveryTimes.filter((ts) => now - ts < 1500);
    if (barMorphRecoveryTimes.length >= 8) {
      return;
    }
    if (barRemountRaf) return;
    barMorphRecoveryTimes.push(now);
    const runRecovery = () => {
      barRemountRaf = 0;
      if (!checkAliveOrTeardown(doc) || isPilotBusy() || !isPageEmbedsEnabled() || !isPickerOpen(doc)) return;
      if (isNonCombatPicker(doc) || (currentSession && currentSession.nonCombat)) return;
      if (!isBarAttachedToPicker(doc)) {
        if (openSessionActive && currentSession) {
          ensureBarMounted(doc);
          renderBar();
        } else if (!detailAutoFillInProgress && !openDebounceTimer) {
          syncPickerState(doc);
        }
      }
    };
    if (typeof root.requestAnimationFrame === "function") {
      barRemountRaf = root.requestAnimationFrame(runRecovery);
    } else {
      barRemountRaf = setTimeout(runRecovery, 16);
    }
  }

  function attachEvtHeadObserver(docOverride) {
    const doc = getDoc(docOverride);
    if (!checkAliveOrTeardown(doc) || !doc || typeof root.MutationObserver !== "function") return;
    const picker = doc.querySelector("#evt-pick");
    const dialog = (picker && picker.querySelector(".evt-pick")) || picker;
    if (!dialog) return;
    const evtHead = dialog.querySelector ? dialog.querySelector(".evt-head") : null;
    const target = evtHead || dialog;
    if (evtHeadObserver && observedEvtHeadEl === target && target.isConnected !== false) return;
    if (evtHeadObserver) {
      try {
        evtHeadObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      evtHeadObserver = null;
    }
    observedEvtHeadEl = target;
    evtHeadObserver = new root.MutationObserver(() => {
      if (!checkAliveOrTeardown(doc)) return;
      if (selfMutatingDomDepth > 0 || isPilotBusy() || !isPageEmbedsEnabled()) return;
      if (!isPickerOpen(doc) || isNonCombatPicker(doc) || (currentSession && currentSession.nonCombat)) return;
      if (!isBarAttachedToPicker(doc)) {
        scheduleBarMorphRecovery(doc);
      }
    });
    try {
      evtHeadObserver.observe(target, { childList: true });
      if (evtHead && dialog && dialog !== evtHead) {
        evtHeadObserver.observe(dialog, { childList: true });
      }
    } catch (err) {
      // Ignore
    }
  }

  function attachTeamObserver(doc) {
    if (!checkAliveOrTeardown(doc)) return;
    if (typeof root.MutationObserver !== "function") return;
    const teamEl = doc ? doc.querySelector("#evt-team") : null;
    if (!teamEl) return;
    if (teamObserver && observedTeamEl === teamEl && teamEl.isConnected !== false) return;
    if (teamObserver) {
      try {
        teamObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      teamObserver = null;
    }
    observedTeamEl = teamEl;
    teamObserver = new root.MutationObserver(() => {
      if (!checkAliveOrTeardown(doc)) return;
      if (isApplyInProgress() || isPilotBusy()) return;
      if (openSessionActive) {
        renderBar();
        scheduleLiveWinRateEval(doc);
      } else if (isPickerOpen(doc) && !openDebounceTimer) {
        syncPickerState(doc);
      }
    });
    try {
      teamObserver.observe(teamEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "data-uid"] });
    } catch (err) {
      // Ignore
    }
  }

  function handlePickerClosed(hostOpts) {
    if (openDebounceTimer) {
      clearTimeout(openDebounceTimer);
      openDebounceTimer = null;
    }
    if (monMovesDebounceTimer) {
      clearTimeout(monMovesDebounceTimer);
      monMovesDebounceTimer = null;
    }
    if (activeRun && !activeRun.finished) {
      activeRun.aborted = true;
      activeRun.abortReason = "closed";
    }
    openSessionActive = false;
    currentSession = null;
    winRateDismissedForSession = false;
    barUi = { tone: "idle", statusText: "", metricText: "" };
    hideBar(undefined, hostOpts);
    hideWinRateFloat();
  }

  async function waitForQolReady(maxWaitMs) {
    try {
      const qol = root.PCG_QOL;
      if (!qol || typeof qol.ready !== "function") return;
      if (typeof qol.isPrefsLoaded === "function" && qol.isPrefsLoaded()) return;
      await Promise.race([
        qol.ready(),
        sleep(maxWaitMs || 250)
      ]);
    } catch (err) {
      // Ignore
    }
  }

  async function handlePickerOpenedSettled() {
    openDebounceTimer = null;
    const doc = getDoc();
    if (!checkAliveOrTeardown(doc) || !doc) return;

    // If our detail-panel orchestrator opened #evt-pick, let it drive the fill lifecycle
    if (detailAutoFillInProgress) {
      return;
    }

    // Critical Lite Pilot Coexistence Guard
    if (isPilotBusy()) {
      hideBar(doc);
      return;
    }
    if (!isPickerOpen(doc)) {
      handlePickerClosed();
      return;
    }
    if (openSessionActive && currentSession) {
      if (!currentSession.nonCombat && isPageEmbedsEnabled() && !isBarAttachedToPicker(doc)) {
        ensureBarMounted(doc);
        renderBar();
      }
      attachTeamObserver(doc);
      attachEvtHeadObserver(doc);
      return;
    }

    // Non-combat #evt-pick pickers (Friend Lend showcase, Trainer Card / Buddy) -> stay completely hidden
    if (isNonCombatPicker(doc)) {
      openSessionActive = true;
      currentSession = {
        openId: ++openSeq,
        context: null,
        beforeUids: readDomTeamUids(doc),
        lastWantUids: null,
        lastSolve: null,
        wbWaveIndex: 0,
        solving: false,
        solveError: "",
        nonCombat: true
      };
      hideBar(doc);
      hideWinRateFloat();
      return;
    }

    await Promise.all([waitForPrefs(250), waitForQolReady(250)]);

    // Re-check after awaiting prefs
    if (!checkAliveOrTeardown(doc)) return;
    if (isPilotBusy()) {
      hideBar(doc);
      return;
    }
    if (!isPickerOpen(doc) || isNonCombatPicker(doc)) {
      hideBar(doc);
      hideWinRateFloat();
      return;
    }
    if (openSessionActive && currentSession) {
      if (!currentSession.nonCombat && isPageEmbedsEnabled() && !isBarAttachedToPicker(doc)) {
        ensureBarMounted(doc);
        renderBar();
      }
      attachTeamObserver(doc);
      attachEvtHeadObserver(doc);
      return;
    }

    const ctx = identifyContext(doc);
    if (!ctx) {
      openSessionActive = true;
      currentSession = {
        openId: ++openSeq,
        context: null,
        beforeUids: readDomTeamUids(doc),
        lastWantUids: null,
        lastSolve: null,
        wbWaveIndex: 0,
        solving: false,
        solveError: "",
        nonCombat: false
      };
      attachTeamObserver(doc);
      attachEvtHeadObserver(doc);
      if (isPageEmbedsEnabled()) {
        ensureBarMounted(doc);
        setBarState("warn", "未识别当前编队类型", "可手动选队或重新打开编队窗口");
      } else {
        hideBar(doc);
      }
      return;
    }

    openSessionActive = true;
    const myOpenId = ++openSeq;
    currentSession = {
      openId: myOpenId,
      context: ctx,
      beforeUids: readDomTeamUids(doc),
      lastWantUids: null,
      lastSolve: null,
      wbWaveIndex: 0,
      solving: false,
      solveError: "",
      nonCombat: false
    };

    attachTeamObserver(doc);
    attachEvtHeadObserver(doc);
    attachModalRootObserver(doc);
    winRateDismissedForSession = false;

    const autoEnabled = isModeAutoEnabled(ctx.mode);
    const embedsEnabled = isPageEmbedsEnabled();
    if (embedsEnabled) {
      ensureBarMounted(doc);
    } else {
      hideBar(doc);
    }

    // Always solve & display cards when #evt-pick opens (if embeds enabled); auto-fill ONLY if mode auto is ON!
    if (embedsEnabled || autoEnabled) {
      void solveForSession(ctx, { trigger: autoEnabled ? "auto" : "open-preview", autoFill: autoEnabled, doc }).then(() => {
        if (!checkAliveOrTeardown(doc)) return;
        if (openSessionActive && currentSession && currentSession.openId === myOpenId && !isApplyInProgress()) {
          scheduleLiveWinRateEval(doc, { force: true });
        }
      });
    } else {
      scheduleLiveWinRateEval(doc, { force: true });
    }
  }

  function onWindowKeyDownCapture(ev) {
    if (!checkAliveOrTeardown()) return;
    if (!ev || ev.key !== "Escape") return;
    const doc = getDoc();
    if (!doc) return;
    // Let native .mvd-root capture listener close the move drawer first if open
    if (doc.querySelector(".mvd-root:not(.out)") || doc.querySelector(PLAYER_MODAL_SELECTOR)) return;
    const modalRoot = doc.getElementById ? doc.getElementById("modal-root") : doc.querySelector("#modal-root");
    const evtPick = doc.getElementById ? doc.getElementById("evt-pick") : doc.querySelector("#evt-pick");
    if (
      !modalRoot ||
      !modalRoot.classList ||
      !modalRoot.classList.contains("open") ||
      !evtPick ||
      !evtPick.classList ||
      !evtPick.classList.contains("open")
    ) {
      return;
    }
    if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
    if (typeof ev.preventDefault === "function") ev.preventDefault();
    const closeBtn =
      modalRoot.querySelector(".dc-x") ||
      modalRoot.querySelector(".modal-actions button:last-child");
    if (closeBtn) {
      clickSafe(closeBtn);
    } else if (typeof modalRoot.dispatchEvent === "function") {
      const EvCtor = typeof root.MouseEvent === "function" ? root.MouseEvent : typeof root.Event === "function" ? root.Event : null;
      const clickEv = EvCtor ? new EvCtor("click", { bubbles: true }) : { type: "click", bubbles: true };
      modalRoot.dispatchEvent(clickEv);
    }
  }

  function onMonMovesEvent() {
    if (!checkAliveOrTeardown() || banSyncInProgress) return;
    const doc = getDoc();
    if (!doc || !isPickerOpen(doc) || !openSessionActive || !currentSession || currentSession.nonCombat) return;
    renderBar();
    scheduleLiveWinRateEval(doc, { force: true });
    if (currentSession.context && !currentSession.solving && !activeRun) {
      if (monMovesDebounceTimer) clearTimeout(monMovesDebounceTimer);
      const openIdSnap = currentSession.openId;
      monMovesDebounceTimer = setTimeout(() => {
        monMovesDebounceTimer = null;
        if (!checkAliveOrTeardown(doc) || banSyncInProgress || !isPickerOpen(doc)) return;
        if (!currentSession || currentSession.openId !== openIdSnap || !currentSession.context) return;
        void solveForSession(currentSession.context, { noCache: true, autoFill: false, doc });
      }, 240);
    }
  }

  function onWindowStorage(ev) {
    if (!checkAliveOrTeardown() || !ev || ev.key !== SAVE_KEY) return;
    const doc = getDoc();
    if (!doc || !isPickerOpen(doc) || !openSessionActive || !currentSession || currentSession.nonCombat) return;
    renderBar();
  }

  function attachModalRootObserver(docOverride) {
    const doc = getDoc(docOverride);
    if (!checkAliveOrTeardown(doc) || !doc || typeof root.MutationObserver !== "function") return;
    const mr = doc.getElementById ? doc.getElementById("modal-root") : doc.querySelector("#modal-root");
    if (!mr || (modalRootObserver && observedModalRootEl === mr)) return;
    if (modalRootObserver) {
      try {
        modalRootObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      modalRootObserver = null;
    }
    observedModalRootEl = mr;
    modalWasOpen = Boolean(mr.classList && mr.classList.contains("open"));
    modalRootObserver = new root.MutationObserver(() => {
      if (!checkAliveOrTeardown(doc) || banSyncInProgress) return;
      const nowOpen = Boolean(mr.classList && mr.classList.contains("open"));
      const justClosed = modalWasOpen && !nowOpen;
      modalWasOpen = nowOpen;
      if (justClosed && isPickerOpen(doc) && openSessionActive && currentSession && !currentSession.nonCombat) {
        renderBar();
        scheduleLiveWinRateEval(doc, { force: true });
      }
    });
    try {
      modalRootObserver.observe(mr, { attributes: true, attributeFilter: ["class"] });
    } catch (err) {
      // Ignore
    }
  }

  function attachThemeObserver(docOverride) {
    const doc = getDoc(docOverride);
    if (!checkAliveOrTeardown(doc) || !doc || !doc.documentElement || typeof root.MutationObserver !== "function") return;
    syncHostTheme(doc);
    if (themeObserver) return;
    themeObserver = new root.MutationObserver(() => {
      if (!checkAliveOrTeardown(doc)) return;
      syncHostTheme(doc);
    });
    try {
      themeObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
    } catch (err) {
      // Ignore
    }
  }

  function attachGenerationObserver(docOverride) {
    const doc = getDoc(docOverride);
    if (!doc || !doc.documentElement || typeof root.MutationObserver !== "function") return;
    if (genObserver) return;
    genObserver = new root.MutationObserver(() => {
      checkAliveOrTeardown(doc);
    });
    try {
      genObserver.observe(doc.documentElement, { attributes: true, attributeFilter: [GEN_ATTR_NAME] });
    } catch (err) {
      // Ignore
    }
  }

  function schedulePickerOpen() {
    if (!checkAliveOrTeardown()) return;
    if (isPilotBusy()) {
      hideBar();
      return;
    }
    if (openDebounceTimer) {
      clearTimeout(openDebounceTimer);
    }
    openDebounceTimer = setTimeout(() => {
      openDebounceTimer = null;
      if (!checkAliveOrTeardown()) return;
      void handlePickerOpenedSettled();
    }, OPEN_DEBOUNCE_MS);
  }

  function didPickerReopenInMutations(mutations) {
    if (!Array.isArray(mutations) || !mutations.length) return false;
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      if (!m || m.type !== "attributes" || m.attributeName !== "class") continue;
      if (typeof m.oldValue === "string" && !(" " + m.oldValue + " ").includes(" open ")) {
        return true;
      }
    }
    return false;
  }

  function syncPickerState(docOverride, opts) {
    const doc = getDoc(docOverride);
    if (!checkAliveOrTeardown(doc) || !doc) return;
    const reopened = Boolean(opts && opts.reopened);

    if (observedPickerEl && observedPickerEl.isConnected === false) {
      attachPickerObserver(doc);
    }

    if (!isPickerOpen(doc)) {
      const strayBar = doc.getElementById ? doc.getElementById(BAR_HOST_ID) : doc.querySelector("#" + BAR_HOST_ID);
      if (openSessionActive || openDebounceTimer || barHost || strayBar) {
        handlePickerClosed();
      }
      return;
    }

    if (detailAutoFillInProgress) {
      return;
    }
    if (isPilotBusy()) {
      hideBar(doc);
      return;
    }
    if (isNonCombatPicker(doc)) {
      hideBar(doc);
      hideWinRateFloat();
      return;
    }

    attachTeamObserver(doc);
    attachEvtHeadObserver(doc);
    attachModalRootObserver(doc);

    if (openSessionActive && currentSession) {
      let contextChanged = false;
      if (currentSession.nonCombat) {
        contextChanged = true;
      } else if (!reopened) {
        const liveCtx = identifyContext(doc);
        const curSig = buildDetailPanelSig(currentSession.context);
        const nextSig = buildDetailPanelSig(liveCtx);
        if ((nextSig && curSig && nextSig !== curSig) || (nextSig && !curSig)) {
          contextChanged = true;
        }
      }
      if (reopened || contextChanged) {
        handlePickerClosed();
        schedulePickerOpen();
        return;
      }
      if (isPageEmbedsEnabled() && !isBarAttachedToPicker(doc)) {
        ensureBarMounted(doc);
        renderBar();
      }
      return;
    }

    if (!openDebounceTimer) {
      schedulePickerOpen();
    }
  }

  function onPickerClassMutation(mutations) {
    const doc = getDoc();
    if (!checkAliveOrTeardown(doc) || !doc) return;
    const reopened = didPickerReopenInMutations(mutations);
    syncPickerState(doc, { reopened });
  }

  function attachPickerObserver(docOverride) {
    const doc = getDoc(docOverride);
    if (!checkAliveOrTeardown(doc) || !doc) return false;
    const picker = doc.querySelector("#evt-pick");

    if (picker && picker !== observedPickerEl) {
      if (pickerObserver) {
        try {
          pickerObserver.disconnect();
        } catch (err) {
          // Ignore
        }
        pickerObserver = null;
      }
      observedPickerEl = picker;
      if (typeof root.MutationObserver === "function") {
        pickerObserver = new root.MutationObserver((mutations) => {
          if (!checkAliveOrTeardown(doc)) return;
          onPickerClassMutation(mutations);
        });
        try {
          pickerObserver.observe(picker, {
            attributes: true,
            attributeFilter: ["class", "hidden"],
            attributeOldValue: true
          });
        } catch (err) {
          // Ignore
        }
      }
      attachEvtHeadObserver(doc);
      if (isPickerOpen(doc)) {
        syncPickerState(doc);
      }
      return true;
    }

    // Fallback observer on document.body if #evt-pick mounts lazily
    if (!picker && !bodyObserver && doc.body && typeof root.MutationObserver === "function") {
      bodyObserver = new root.MutationObserver(() => {
        if (!checkAliveOrTeardown(doc)) return;
        const mounted = doc.querySelector("#evt-pick");
        if (mounted) {
          try {
            bodyObserver.disconnect();
          } catch (err) {
            // Ignore
          }
          bodyObserver = null;
          attachPickerObserver(doc);
        }
      });
      try {
        bodyObserver.observe(doc.body, { childList: true, subtree: true });
      } catch (err) {
        // Ignore
      }
    }
    return Boolean(picker);
  }

  function onChromeStorageChanged(changes, areaName) {
    if (!checkAliveOrTeardown()) return;
    if (areaName !== "local" || !changes) return;
    if (Object.prototype.hasOwnProperty.call(changes, PREFS_STORAGE_KEY)) {
      prefs = normalizePrefs(changes[PREFS_STORAGE_KEY].newValue);
      if (!prefsLoaded) finishPrefsLoad();
      renderBar();
      refreshDetailPillForPrefsChange();
    }
  }

  function getState() {
    const doc = getDoc();
    return {
      installed: true,
      gen: MY_GEN,
      contextAlive,
      open: isPickerOpen(doc),
      pilotBusy: isPilotBusy(),
      running: Boolean((activeRun && !activeRun.finished) || detailAutoFillInProgress || singleTapInProgress || banSyncInProgress),
      applyInProgress: isApplyInProgress(),
      detailAutoFillInProgress,
      aborted: Boolean(activeRun && activeRun.aborted),
      prefs: normalizePrefs(prefs),
      context: currentSession ? (currentSession.context ? Object.assign({}, currentSession.context) : null) : null,
      beforeUids: currentSession && Array.isArray(currentSession.beforeUids) ? currentSession.beforeUids.slice() : [],
      lastWantUids: currentSession && Array.isArray(currentSession.lastWantUids) ? currentSession.lastWantUids.slice() : null,
      lastSolve: currentSession ? currentSession.lastSolve : null,
      statusText: barUi.statusText,
      metricText: barUi.metricText,
      panelCollapsed,
      winRateCollapsed,
      barMounted: isBarAttachedToPicker(doc),
      pillMounted: Boolean(detailPillHost && detailPillHost.isConnected !== false),
      winRateMounted: Boolean(winRateHost && winRateHost.isConnected !== false && !winRateHost.hidden),
      winRateDismissed: Boolean(isWinRateDismissed(currentSession && currentSession.context)),
      winRatePos: winRatePos ? Object.assign({}, winRatePos) : null,
      detailActiveSig,
      detailHandledSig
    };
  }

  function teardown(opts) {
    const doc = getDoc();
    const curGen = readGeneration(doc);
    const superseded = Boolean(opts && opts.preserveForeignHosts) || (curGen != null && curGen !== MY_GEN);
    const hostOpts = superseded ? { onlyGen: MY_GEN } : null;
    contextAlive = false;
    applyInProgressDepth = 0;
    winRatePendingForce = false;
    handlePickerClosed(hostOpts);
    if (detailScanTimer) {
      clearTimeout(detailScanTimer);
      detailScanTimer = null;
    }
    if (monMovesDebounceTimer) {
      clearTimeout(monMovesDebounceTimer);
      monMovesDebounceTimer = null;
    }
    if (winRateDebounceTimer) {
      clearTimeout(winRateDebounceTimer);
      winRateDebounceTimer = null;
    }
    if (barRemountRaf) {
      try {
        if (typeof root.cancelAnimationFrame === "function") root.cancelAnimationFrame(barRemountRaf);
        else clearTimeout(barRemountRaf);
      } catch (err) {
        // Ignore
      }
      barRemountRaf = 0;
    }
    barMorphRecoveryTimes = [];
    if (pillRemountRaf) {
      try {
        if (typeof root.cancelAnimationFrame === "function") root.cancelAnimationFrame(pillRemountRaf);
        else clearTimeout(pillRemountRaf);
      } catch (err) {
        // Ignore
      }
      pillRemountRaf = 0;
    }
    prefsLoadResolvers = [];
    while (mutexDepth > 0) {
      releaseAutoLineupMutex();
    }
    hideBar(doc, hostOpts);
    removeDetailPill(doc, hostOpts);
    removeWinRateFloat(doc, hostOpts);
    cleanupStaleHosts(doc, hostOpts);
    if (genObserver) {
      try {
        genObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      genObserver = null;
    }
    if (themeObserver) {
      try {
        themeObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      themeObserver = null;
    }
    if (modalRootObserver) {
      try {
        modalRootObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      modalRootObserver = null;
      observedModalRootEl = null;
      modalWasOpen = false;
    }
    if (typeof qolPrefsUnsub === "function") {
      try {
        qolPrefsUnsub();
      } catch (err) {
        // Ignore
      }
      qolPrefsUnsub = null;
    }
    if (detailObserver) {
      try {
        detailObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      detailObserver = null;
    }
    if (pickerObserver) {
      try {
        pickerObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      pickerObserver = null;
    }
    if (evtHeadObserver) {
      try {
        evtHeadObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      evtHeadObserver = null;
    }
    if (bodyObserver) {
      try {
        bodyObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      bodyObserver = null;
    }
    if (teamObserver) {
      try {
        teamObserver.disconnect();
      } catch (err) {
        // Ignore
      }
      teamObserver = null;
    }
    observedPickerEl = null;
    observedEvtHeadEl = null;
    observedTeamEl = null;
    if (doc && typeof doc.removeEventListener === "function") {
      doc.removeEventListener("click", onDocumentClickCapture, true);
    }
    if (typeof root.removeEventListener === "function") {
      root.removeEventListener("keydown", onWindowKeyDownCapture, true);
      root.removeEventListener("mon-moves", onMonMovesEvent);
      root.removeEventListener("storage", onWindowStorage);
      root.removeEventListener("resize", onWindowResize);
    }
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
      try {
        chrome.storage.onChanged.removeListener(onChromeStorageChanged);
      } catch (err) {
        // Ignore
      }
    }
    if (root.__PCG_AUTO_LINEUP_TEARDOWN__ === teardown) {
      try {
        delete root.__PCG_AUTO_LINEUP_TEARDOWN__;
      } catch (err) {
        root.__PCG_AUTO_LINEUP_TEARDOWN__ = null;
      }
    }
  }

  function boot() {
    const doc = getDoc();
    if (!isRuntimeAlive()) {
      contextAlive = false;
      return;
    }
    stampGeneration(doc);
    cleanupStaleHosts(doc);
    attachGenerationObserver(doc);
    loadInitialPrefs();
    if (doc && typeof doc.addEventListener === "function") {
      doc.addEventListener("click", onDocumentClickCapture, true);
    }
    if (typeof root.addEventListener === "function") {
      root.addEventListener("keydown", onWindowKeyDownCapture, true);
      root.addEventListener("mon-moves", onMonMovesEvent);
      root.addEventListener("storage", onWindowStorage);
      root.addEventListener("resize", onWindowResize);
    }
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
      try {
        chrome.storage.onChanged.addListener(onChromeStorageChanged);
      } catch (err) {
        // Ignore
      }
    }
    if (root.PCG_QOL && typeof root.PCG_QOL.onPrefsChange === "function") {
      qolPrefsUnsub = root.PCG_QOL.onPrefsChange((_next, changed) => {
        if (!checkAliveOrTeardown()) return;
        const d = getDoc();
        if (!changed || changed.includes("pageEmbeds")) {
          if (!isPageEmbedsEnabled()) {
            hideBar(d);
          } else if (d && isPickerOpen(d) && openSessionActive && currentSession && !currentSession.nonCombat) {
            ensureBarMounted(d);
            if (!currentSession.lastSolve && !currentSession.solving && currentSession.context) {
              void solveForSession(currentSession.context, { autoFill: false, doc: d });
            } else {
              renderBar();
            }
          }
        }
        if (changed && changed.includes("expUnmega")) {
          if (d && isPickerOpen(d) && openSessionActive && currentSession && currentSession.context && !currentSession.nonCombat) {
            void solveForSession(currentSession.context, { noCache: true, autoFill: false, doc: d });
          }
        }
      });
    }
    attachThemeObserver(doc);
    attachPickerObserver(doc);
    attachDetailObserver(doc);
  }

  root.__PCG_AUTO_LINEUP_TEARDOWN__ = teardown;
  root.__PCG_AUTO_LINEUP__ = Object.freeze({
    __installed: true,
    gen: MY_GEN,
    checkAliveOrTeardown,
    identifyContext,
    identifyDetailPanelContext,
    isNonCombatPicker,
    fillTeam,
    undoTeam,
    solveAndFill,
    solveForSession,
    toggleOrAddSingleMon,
    openMonDetailNative,
    executeNativeBanTasks,
    scanDetailPanels,
    runDetailPanelAutoFill,
    undoDetailPanelTeam,
    resolveDetailPillMountPoint,
    getState,
    triggerOpenCheck: onPickerClassMutation,
    syncPickerState,
    isBarAttachedToPicker,
    mapModeToPrefKey,
    normalizePrefs,
    isModeAutoEnabled,
    lzMatchesBoss,
    isMegaSpeciesId,
    getDexNum,
    getMonDisplayName,
    getSpeciesSearchTerms,
    teardown
  });

  boot();
})(typeof window !== "undefined" ? window : globalThis);
