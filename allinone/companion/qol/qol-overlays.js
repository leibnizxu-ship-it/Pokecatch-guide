/* Poke'Catch Unified MV3 — Native Page Overlays & Markdown BOX Export
 * Ported cleanly from GF 609205 PKC_ADVENTURE_OVERLAYS_MODULE + BOX Export:
 *  - Interactive full chapter minimap (Alt+M) + chapter trimLimit cutoff (minimap)
 *  - Status-move gold border highlight in move detail modal (statusMoveGold)
 *  - World map "正在循环" loop tags (loopTags)
 *  - Wild rarity tags & berry effect badges (wildRarity, berryTips)
 *  - Battle XP ticker bar (xpTicker, default false)
 *  - 1-click Markdown BOX export via PCG_QOL_ACTION: { action: 'exportMarkdownBox' }
 * IMPORTANT: Zero floating ball! Every sub-feature is strictly gated by window.PCG_QOL prefs.
 */

(function (root) {
  "use strict";

  if (typeof root.__PCG_OVERLAYS_TEARDOWN__ === "function") {
    try {
      root.__PCG_OVERLAYS_TEARDOWN__();
    } catch (_) {
      // Ignore prior teardown errors
    }
  }

  let disposed = false;

  const UI_FONT_FAMILY =
    (root.PCG_QOL && root.PCG_QOL.UI_FONT_FAMILY) ||
    '"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';

  const OVERLAY_STYLE_ID = "pcg-qol-overlays-style";
  const MINIMAP_HOST_ID = "pkc-minimap-host";
  const TOAST_ID = "pcg-qol-toast";
  const MINIMAP_FOLD_KEY = "pcg_mm_folded_v2";
  const MINIMAP_POS_KEY = "pcg_mm_pos_v1";
  const MINIMAP_TRIM_KEY = "pcg_mm_trim_v1";
  const MUTEX_TRIM_OWNER = "qol-minimap-trim";
  const GEN_ATTR = "data-pcg-overlays-gen";
  const MY_GEN = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const HAD_CHROME_RUNTIME = typeof chrome !== "undefined" && Boolean(chrome.runtime && chrome.runtime.id);
  const DRAG_THRESHOLD_PX = 5;

  const isLightTheme = () => document.documentElement?.dataset?.theme === "light";

  try {
    document.documentElement?.setAttribute(GEN_ATTR, MY_GEN);
  } catch (_) {}

  function isSuperseded() {
    try {
      const cur = document.documentElement?.getAttribute(GEN_ATTR);
      return Boolean(cur && cur !== MY_GEN);
    } catch (_) {
      return false;
    }
  }

  function isContextAlive() {
    if (disposed) return false;
    if (isSuperseded()) return false;
    if (HAD_CHROME_RUNTIME) {
      try {
        if (typeof chrome === "undefined" || !chrome.runtime || !chrome.runtime.id) return false;
      } catch (_) {
        return false;
      }
    }
    return true;
  }

  function checkAliveOrTeardown() {
    if (isContextAlive()) return true;
    if (!disposed) teardown();
    return false;
  }

  // ---------------------------------------------------------------------------
  // 1. Official Data Tables (Status Moves, Rarity Tiers, Berry Effects)
  // ---------------------------------------------------------------------------
  const STATUS_MOVE_SLUGS = [
    "will-o-wisp","toxic","sleep-powder","spore","hypnosis","sing","lovely-kiss",
    "stun-spore","thunder-wave","glare","poison-powder","poison-gas","confuse-ray",
    "supersonic","sweet-kiss"
  ];
  const STATUS_MOVE_ROW_SEL = `.mvd-row:is(.fx, ${STATUS_MOVE_SLUGS.map((s) => `[data-k="${s}"]`).join(", ")})`;

  const TIER_META = [
    [0, "common", "常见", "#4a586e", "#cbd5e1"],
    [1, "uncommon", "少见", "#2563eb", "#60a5fa"],
    [2, "rare", "稀有", "#6d28d9", "#c084fc"],
    [3, "legendary", "传说", "#b45309", "#fbbf24"],
    [4, "unique", "独一无二", "#d94834", "#f87171"],
    [5, "mega", "至尊", "#b45309", "#fbbf24"]
  ];
  const TIER_BUCKETS = [
    [10,13,16,19,21,23,25,27,29,32,35,37,39,41,43,46,48,50,52,54,56,58,60,63,66,69,72,74,77,79,81,83,84,86,88,92,95,96,98,100,102,104,109,114,116,118,120,129,161,163,165,167,170,172,173,174,175,177,179,183,187,190,191,193,194,198,200,201,203,204,207,209,215,216,218,220,223,225,228,231,234,235,241,261,263,265,270,273,276,278,285,290,293,296,298,299,300,304,307,309,315,316,318,320,322,324,325,327,328,331,333,335,336,339,341,343,353,355,360,361,363,366,370,396,399,401,403,406,412,415,417,418,422,425,427,431,434,436,438,439,440,449,451,453,456,459,504,506,509,517,519,522,524,527,532,543,546,548,550,551,554,557,559,561,562,568,572,574,577,582,585,588,590,592,595,597,599,605,607,613,616,618,622,624,632,659,661,664,674,677,690,694,708,17201,41201,41202,42201,55001,58501,58502,58503,59201],
    [11,12,14,15,17,18,20,22,24,26,28,30,31,33,34,36,38,40,42,44,45,47,49,51,53,55,57,59,61,62,64,67,68,70,71,73,75,76,78,80,82,85,87,89,90,93,97,99,101,103,105,108,110,111,112,115,117,119,121,122,128,133,162,164,166,168,169,171,178,180,182,184,185,186,188,189,192,195,199,202,205,210,211,217,219,221,222,224,227,230,232,236,262,264,266,267,268,269,271,272,274,275,277,279,280,281,283,284,286,291,292,294,295,297,301,302,303,305,308,310,311,312,313,314,317,319,321,323,326,329,330,332,334,337,338,340,342,344,352,354,356,357,358,359,362,364,365,367,368,369,397,398,400,402,404,405,407,413,414,416,419,420,421,423,424,426,428,429,430,432,433,435,437,441,446,447,450,452,454,455,457,460,461,462,464,465,469,472,473,476,477,478,505,507,508,510,511,513,515,518,520,521,523,525,526,528,533,534,535,536,537,538,539,540,541,542,544,545,547,549,552,553,555,558,560,563,569,573,575,576,578,579,583,584,586,589,591,593,596,598,600,601,602,603,606,608,609,614,617,619,621,623,625,627,629,631,660,662,663,665,666,667,669,670,672,675,676,678,679,680,686,688,691,692,695,709,710,712,714,20101,20102,20103,20104,20105,20106,20107,20108,20109,20110,20111,20112,20113,20114,20115,20116,20117,20118,20119,20120,20121,20122,20123,20124,20125,20126,20127,41301,41302,42101,42301,52101,55501,58601,58602,58603,59301,66601,66602,66603,66604,66605,66606,66607,66608,66609,66610,66611,66612,66613,66614,66615,66616,66617,66618,66619,66901,66902,66903,66904,67001,67002,67003,67004,67601,67602,67603,67604,67605,67606,67607,67608,67609,67801,70151,70181,70801,71001,71002,71003,71151,73021,73031,73081,73101,73191,73231,73341,73541,73591,73621,74281,74601],
    [1,2,3,4,5,6,7,8,9,65,91,94,106,107,113,123,124,125,126,127,130,131,132,134,135,136,137,138,139,140,141,142,143,147,148,149,152,153,154,155,156,157,158,159,160,176,181,196,197,206,208,212,213,214,226,229,233,237,238,239,240,242,246,247,248,252,253,254,255,256,257,258,259,260,282,287,288,289,306,345,346,347,348,349,350,351,371,372,373,374,375,376,387,388,389,390,391,392,393,394,395,408,409,410,411,442,443,444,445,448,458,463,466,467,468,470,471,474,475,479,495,496,497,498,499,500,501,502,503,512,514,516,529,530,531,556,564,565,566,567,570,571,580,581,587,594,604,610,611,612,615,620,626,628,630,633,634,635,636,637,650,651,652,653,654,655,656,657,658,668,671,673,681,682,683,684,685,687,689,693,696,697,698,699,700,701,702,703,704,705,706,707,711,713,715,35101,35102,35103,47901,47902,47903,47904,47905,66801,67101,67102,67103,67104,68101,70031,70061,70062,70091,70651,70941,71101,71102,71103,71271,71301,71421,71811,72081,72121,72141,72291,72481,72541,72571,72601,72821,73061,73731,73761,74451,74481,74751,75311],
    [144,145,146,150,151,243,244,245,249,250,251,377,378,379,380,381,382,383,384,385,386,480,481,482,483,484,485,486,487,488,489,490,491,492,493,494,638,639,640,641,642,643,644,645,646,647,648,649,716,717,718,719,720,721,38601,38602,38603,48701,49201,49301,49302,49303,49304,49305,49306,49307,49308,49309,49310,49311,49312,49313,49314,49315,49316,49317,64101,64201,64501,64601,64602,64801,64901,64902,64903,64904,72001],
    [90025,90225],
    [71501,71502,73801,73811,73821,73831,73841,77191]
  ];
  const DEX_TIER_MAP = new Map();
  TIER_BUCKETS.forEach((ids, tierIdx) => {
    for (const id of ids) DEX_TIER_MAP.set(id, tierIdx);
  });

  const BERRY_BUFF_BADGES = {
    "razz-berry": { text: "捕捉+25%", color: "#d94834", darkColor: "#f87171" },
    "golden-razz-berry": { text: "捕捉+50%", color: "#b45309", darkColor: "#fbbf24" },
    "cheri-berry": { text: "仅常见", color: "#4a586e", darkColor: "#cbd5e1" },
    "bluk-berry": { text: "少见×2", color: "#2563eb", darkColor: "#60a5fa" },
    "nanab-berry": { text: "稀有×2", color: "#6d28d9", darkColor: "#c084fc" },
    "enigma-berry": { text: "未抓×3", color: "#6d28d9", darkColor: "#c084fc" },
    "pinap-berry": { text: "经验+25%", color: "#b45309", darkColor: "#fbbf24" },
    "lansat-berry": { text: "金钱+25%", color: "#b45309", darkColor: "#fbbf24" },
    "starf-berry": { text: "异色×2", color: "#be185d", darkColor: "#f472b6" },
    "rowap-berry": { text: "游走30分", color: "#0369a1", darkColor: "#38bdf8" },
    "pomeg-berry": { text: "群战×2", color: "#15803d", darkColor: "#34d399" },
    "belue-berry": { text: "孵异色×2", color: "#4f46e5", darkColor: "#818cf8" },
    "berry-oran": { text: "生蛋-5分", color: "#2563eb", darkColor: "#60a5fa" },
    "berry-pecha": { text: "生蛋-15分", color: "#be185d", darkColor: "#f472b6" },
    "berry-sitrus": { text: "生蛋-30分", color: "#b45309", darkColor: "#fbbf24" }
  };

  const MM_LOOP_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 5.5A5 5 0 0 0 3.6 4.8M3.5 2.5v2.6h2.6"/><path d="M3.5 10.5a5 5 0 0 0 8.9.7M12.5 13.5v-2.6H9.9"/></svg>`;
  const CURRENT_ARROWS_PATH = "M0.6 0.6L4.6 4.6M1.5 4.6H4.6V1.5M27.4 0.6L23.4 4.6M26.5 4.6H23.4V1.5M0.6 27.4L4.6 23.4M1.5 23.4H4.6V26.5M27.4 27.4L23.4 23.4M26.5 23.4H23.4V26.5";
  const CURRENT_ARROWS_SVG = `<svg class="mm-cur" viewBox="0 0 28 28" aria-hidden="true"><rect class="mm-cur-box" x="3.5" y="3.5" width="21" height="21" rx="3.5"/><path class="mm-cur-bg" d="${CURRENT_ARROWS_PATH}"/><path class="mm-cur-fg" d="${CURRENT_ARROWS_PATH}"/></svg>`;

  const LEAGUE_RANGES = [
    [9, 13, "kanto"],
    [25, 29, "johto"],
    [43, 47, "hoenn"],
    [60, 64, "sinnoh"],
    [77, 82, "unova"],
    [96, 100, "kalos"]
  ];
  const RANK_ROMAN = ["", "I", "II", "III", "IV", "V"];
  const TASTE_ZH = { atk: "攻击", def: "防御", spa: "特攻", spd: "特防", spe: "速度" };

  // ---------------------------------------------------------------------------
  // 2. Shared Styles (Dark-First Default + :root[data-theme="light"] Overrides)
  // ---------------------------------------------------------------------------
  const PAGE_CSS = `
.pkc-rg-loop-tag, .pkc-rarity-tag, .pkc-berry-tag { font-family: ${UI_FONT_FAMILY}; }
#pkc-minimap-host { position: relative; flex: 1 1 0%; min-width: 0; max-width: 100%; z-index: 20; pointer-events: none; margin: 0; padding: 0; border: 0; }
#pkc-minimap-host.is-floating { position: fixed !important; flex: none !important; width: max-content !important; max-width: min(680px, calc(100vw - 16px)) !important; z-index: 2147483050 !important; margin: 0 !important; }
#pkc-minimap-host.is-floating.is-expanded { width: min(640px, calc(100vw - 16px)) !important; }
#pkc-minimap-host[hidden],
body.titled #pkc-minimap-host { display: none !important; }
@media (max-width: 640px) { #pkc-minimap-host:not(.is-floating) { flex: 1 0 100%; } }
#screen-adventure .scene-top:has(>#pkc-minimap-host:not([hidden]):not(.is-floating)) { position: relative; }
#screen-adventure .scene-top > .tl-rail[data-pkc-covered="1"] { position: absolute !important; inset: 0 0 auto 0 !important; visibility: hidden !important; pointer-events: none !important; }
#arena { position: relative; }
html[data-pkc-xp-ticker="1"] #arena-fx .xp-pop.dup { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }
html[data-pkc-xp-ticker="1"] #toasts .toast[data-pkc-xp-hidden="1"] { display: none !important; }
@keyframes pkc-xp-marquee { 0%, 15% { transform: translateX(0); } 85%, 100% { transform: translateX(var(--pkc-xp-shift, 0px)); } }
.pkc-xp-ticker { container-type: inline-size; position: absolute; top: 25%; left: 50%; transform: translate(-50%, -50%); width: min(46%, calc(100% - 24px)); z-index: 9; pointer-events: none; opacity: 1; transition: opacity .15s ease; }
.pkc-xp-ticker[hidden] { display: none !important; }
.pkc-xp-ticker.is-fading { opacity: 0; transition: opacity 1s linear; }
.pkc-xp-ticker-box { width: 100%; box-sizing: border-box; padding: 7px 15px; border-radius: 14px; background: rgba(17, 24, 39, 0.92); backdrop-filter: blur(10px); border: 1px solid #2d3b52; box-shadow: 0 10px 26px rgba(2, 6, 23, 0.45), 0 2px 6px rgba(2, 6, 23, 0.28); overflow: hidden; display: flex; flex-direction: column; gap: 3px; }
.pkc-xp-ticker-txt { display: inline-block; min-width: 100%; text-align: center; white-space: nowrap; font-family: ${UI_FONT_FAMILY}; font-size: 14px; font-weight: 600; line-height: 1.38; color: #e2e8f0; animation: pkc-xp-marquee 3s linear 1; }
:root[data-theme="light"] .pkc-xp-ticker-box { background: rgba(255, 255, 255, 0.96); border-color: #e1e7f0; box-shadow: 0 10px 26px rgba(15, 23, 42, 0.09), 0 2px 6px rgba(15, 23, 42, 0.04); }
:root[data-theme="light"] .pkc-xp-ticker-txt { color: #161e2e; }
#screen-map .rg.open .rg-top { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
.pkc-rg-loop-tag { margin-left: auto; flex-shrink: 0; display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; font-size: 12px; font-weight: 700; line-height: 1.15; background: rgba(52, 211, 153, 0.15); border: 1px solid rgba(52, 211, 153, 0.44); color: #34d399; white-space: nowrap; }
:root[data-theme="light"] .pkc-rg-loop-tag { background: rgba(21, 128, 61, 0.11); border-color: rgba(21, 128, 61, 0.36); color: #15803d; }
.pkc-rg-loop-tag svg { width: 13px; height: 13px; flex: none; }
#zone-panel .zone-cell { position: relative; isolation: isolate; overflow: hidden; }
.pkc-rarity-tag { position: absolute; top: 2px; left: 2px; z-index: 1; max-width: calc(100% - 4px); overflow: hidden; text-overflow: ellipsis; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; line-height: 1.1; padding: 2px 6px; border-radius: 999px; background: rgba(15, 23, 42, 0.92); border: 1px solid color-mix(in srgb, var(--pkc-tier-dark, #cbd5e1) 62%, transparent); color: var(--pkc-tier-dark, #cbd5e1); box-shadow: 0 1px 4px rgba(2, 6, 23, 0.48); pointer-events: none; user-select: none; white-space: nowrap; }
:root[data-theme="light"] .pkc-rarity-tag { background: rgba(255, 255, 255, 0.96); border-color: var(--pkc-tier-light, #4a586e); color: var(--pkc-tier-light, #4a586e); box-shadow: 0 1px 4px rgba(15, 23, 42, 0.12); }
#bag-panel .bag-cell, .bag-modal .bag-cell, #pen-berries .bag-cell { position: relative; isolation: isolate; }
.pkc-berry-tag { position: absolute; top: 1px; left: 50%; transform: translateX(-50%); z-index: 1; max-width: calc(100% - 2px); overflow: hidden; text-overflow: ellipsis; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; line-height: 1.1; padding: 2px 6px; border-radius: 999px; background: rgba(15, 23, 42, 0.92); border: 1px solid color-mix(in srgb, var(--pkc-berry-dark, #fbbf24) 62%, transparent); color: var(--pkc-berry-dark, #fbbf24); box-shadow: 0 1px 4px rgba(2, 6, 23, 0.48); pointer-events: none; user-select: none; opacity: 1 !important; white-space: nowrap; }
:root[data-theme="light"] .pkc-berry-tag { background: rgba(255, 255, 255, 0.96); border-color: var(--pkc-berry-light, #b45309); color: var(--pkc-berry-light, #b45309); box-shadow: 0 1px 4px rgba(15, 23, 42, 0.12); }
html[data-pkc-status-hl="1"] .mvd ${STATUS_MOVE_ROW_SEL} .mvd-mv { position: relative; z-index: 2; border-color: #fff200 !important; background: color-mix(in srgb, #ffe600 9%, var(--panel, #1c2030)); box-shadow: inset 0 0 9px rgba(255,242,0,.38), 0 0 0 1px rgba(255,248,120,.72), 0 0 12px 2.5px rgba(255,230,0,.92); }
html[data-pkc-status-hl="1"][data-theme="light"] .mvd ${STATUS_MOVE_ROW_SEL} .mvd-mv { border-color: #f59e0b !important; background: color-mix(in srgb, #fde047 16%, var(--panel, #fff)); box-shadow: inset 0 0 9px rgba(245,184,0,.42), 0 0 0 1px rgba(27,27,34,.55), 0 0 11px 2.5px rgba(245,168,0,.9); }
#${TOAST_ID} { position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%); z-index: 2147483645; max-width: min(480px, calc(100vw - 24px)); padding: 9px 18px; border-radius: 999px; background: rgba(17, 24, 39, 0.95); backdrop-filter: blur(10px); border: 1px solid #2d3b52; color: #e2e8f0; font-family: ${UI_FONT_FAMILY}; font-size: 13.5px; font-weight: 700; box-shadow: 0 10px 26px rgba(2, 6, 23, 0.50), 0 2px 6px rgba(2, 6, 23, 0.30); pointer-events: none; }
:root[data-theme="light"] #${TOAST_ID} { background: rgba(255, 255, 255, 0.96); border-color: #e1e7f0; color: #161e2e; box-shadow: 0 10px 26px rgba(15, 23, 42, 0.09), 0 2px 6px rgba(15, 23, 42, 0.04); }
`;

  const MINIMAP_SHADOW_CSS = `
:host {
  all: initial;
  display: block;
  width: 100%;
  max-width: 100%;
  font-family: ${UI_FONT_FAMILY};
  color-scheme: dark;
  --mm-bg: rgba(17, 24, 39, 0.94);
  --mm-border: #2d3b52;
  --mm-shadow: 0 8px 22px rgba(2, 6, 23, 0.45), 0 2px 6px rgba(2, 6, 23, 0.28);
  --mm-float-shadow: 0 14px 34px rgba(2, 6, 23, 0.62), 0 4px 12px rgba(2, 6, 23, 0.36);
  --mm-text: #e2e8f0;
  --mm-title: #f1f5f9;
  --mm-muted: #94a3b8;
  --mm-input-bg: #0f172a;
  --mm-input-bd: #334155;
  --mm-btn-bg: #1e293b;
  --mm-btn-bd: #334155;
  --mm-btn-hover: #273549;
  --mm-btn-hover-bd: #475569;
  --mm-blue: #60a5fa;
  --mm-blue-ring: rgba(96, 165, 250, 0.22);
  --mm-green: #34d399;
  --mm-green-bg: rgba(52, 211, 153, 0.14);
  --mm-green-bd: rgba(52, 211, 153, 0.46);
  --mm-red: #f87171;
  --mm-red-bg: rgba(248, 113, 113, 0.14);
  --mm-red-hover: rgba(248, 113, 113, 0.24);
  --mm-red-bd: rgba(248, 113, 113, 0.42);
  --mm-gold: #fbbf24;
  --mm-gold-bg: rgba(251, 191, 36, 0.14);
  --mm-gold-bd: rgba(251, 191, 36, 0.48);
  --mm-fight-bd: #0f172a;
  --mm-cur-box: rgba(96, 165, 250, 0.65);
  --mm-cur-bg: #0f172a;
  --mm-cur-fg: #60a5fa;
  --mm-tip-bg: #1e293b;
  --mm-tip-bd: #2d3b52;
  --mm-node-hover: rgba(148, 163, 184, 0.14);
  color: var(--mm-text);
  -webkit-font-smoothing: antialiased;
}
:host([data-theme="light"]),
:host([data-light]),
:host-context(:root[data-theme="light"]) {
  color-scheme: light;
  --mm-bg: rgba(255, 255, 255, 0.96);
  --mm-border: #e1e7f0;
  --mm-shadow: 0 10px 26px rgba(15, 23, 42, 0.09), 0 2px 6px rgba(15, 23, 42, 0.04);
  --mm-float-shadow: 0 16px 36px rgba(15, 23, 42, 0.18), 0 4px 12px rgba(15, 23, 42, 0.08);
  --mm-text: #161e2e;
  --mm-title: #161e2e;
  --mm-muted: #4a586e;
  --mm-input-bg: #fafbfd;
  --mm-input-bd: #cdd6e3;
  --mm-btn-bg: #f1f4f8;
  --mm-btn-bd: #cdd6e3;
  --mm-btn-hover: #e1e7f0;
  --mm-btn-hover-bd: #94a3b8;
  --mm-blue: #2563eb;
  --mm-blue-ring: rgba(37, 99, 235, 0.14);
  --mm-green: #15803d;
  --mm-green-bg: rgba(21, 128, 61, 0.10);
  --mm-green-bd: rgba(21, 128, 61, 0.42);
  --mm-red: #d94834;
  --mm-red-bg: rgba(217, 72, 52, 0.09);
  --mm-red-hover: rgba(217, 72, 52, 0.16);
  --mm-red-bd: rgba(217, 72, 52, 0.36);
  --mm-gold: #b45309;
  --mm-gold-bg: rgba(180, 83, 9, 0.12);
  --mm-gold-bd: rgba(180, 83, 9, 0.45);
  --mm-fight-bd: #161e2e;
  --mm-cur-box: rgba(37, 99, 235, 0.55);
  --mm-cur-bg: #ffffff;
  --mm-cur-fg: #2563eb;
  --mm-tip-bg: #f1f4f8;
  --mm-tip-bd: #e1e7f0;
  --mm-node-hover: rgba(15, 23, 42, 0.06);
}
:host([hidden]), :host-context(html.sleeping), :host-context(body.titled), [hidden] { display: none !important; }
*, *::before, *::after { box-sizing: border-box; }
.mm-bar { pointer-events: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 7px 10px; min-height: var(--mm-rail-h, 36px); padding: 8px 14px; background: var(--mm-bg); backdrop-filter: blur(10px); border: 1px solid var(--mm-border); border-radius: 14px; box-shadow: var(--mm-shadow); color: var(--mm-text); font-size: 13.5px; line-height: 1.25; cursor: grab; user-select: none; touch-action: none; }
.mm-bar.is-dragging { cursor: grabbing; }
:host(.is-floating) .mm-bar { box-shadow: var(--mm-float-shadow); border-color: var(--mm-blue); }
.mm-grip { display: inline-flex; align-items: center; justify-content: center; padding: 2px 3px; border-radius: 6px; color: var(--mm-muted); font-size: 14px; line-height: 1; cursor: grab; flex: none; transition: color .15s, background .15s; }
.mm-grip:hover { color: var(--mm-title); background: var(--mm-node-hover); }
.mm-bar.is-dragging .mm-grip { cursor: grabbing; }
.mm-zone { display: flex; align-items: center; flex-wrap: wrap; gap: 7px 8px; min-width: 0; }
.mm-zone-row { font-size: 15px; font-weight: 800; color: var(--mm-title); white-space: nowrap; }
.mm-trim-wrap { display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 600; color: var(--mm-muted); white-space: nowrap; cursor: default; }
.mm-trim-wrap.is-disabled { opacity: 0.55; }
.mm-trim-input { width: 44px; height: 28px; padding: 0 5px; border-radius: 8px; border: 1px solid var(--mm-input-bd); background: var(--mm-input-bg); color: var(--mm-title); font-family: inherit; font-size: 13.5px; font-weight: 700; font-variant-numeric: tabular-nums; text-align: center; outline: none; user-select: text; cursor: text; transition: border-color .15s, box-shadow .15s, background .15s; }
.mm-trim-input:focus { border-color: var(--mm-blue); box-shadow: 0 0 0 3px var(--mm-blue-ring); }
.mm-trim-wrap.is-active { color: var(--mm-green); }
.mm-trim-wrap.is-active .mm-trim-input { border-color: var(--mm-green); color: var(--mm-green); background: var(--mm-green-bg); }
.mm-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 28px; padding: 0 11px; border-radius: 8px; border: 1px solid var(--mm-btn-bd); background: var(--mm-btn-bg); color: var(--mm-text); font-family: inherit; font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap; transition: background .15s, border-color .15s, color .15s, opacity .15s; }
.mm-btn:hover { background: var(--mm-btn-hover); border-color: var(--mm-btn-hover-bd); }
.mm-btn.is-reset { color: var(--mm-red); border-color: var(--mm-red-bd); background: var(--mm-red-bg); }
.mm-btn.is-reset:hover { background: var(--mm-red-hover); border-color: var(--mm-red); }
.mm-btn.is-reset.is-disabled { opacity: 0.55; }
.mm-btn.is-loop.on { color: var(--mm-green); border-color: var(--mm-green-bd); background: var(--mm-green-bg); }
.mm-btn.is-dock { color: var(--mm-blue); border-color: var(--mm-blue-ring); }
.mm-btn svg { width: 14px; height: 14px; flex: none; }
.mm-track { flex: 1 1 280px; display: flex; flex-wrap: wrap; align-items: center; gap: 18px 8px; padding-top: 16px; cursor: default; }
.mm-tail { display: inline-flex; align-items: center; gap: 8px; margin-left: auto; }
.mm-count { font-size: 14px; font-weight: 800; color: var(--mm-gold); font-variant-numeric: tabular-nums; white-space: nowrap; }
.mm-node { position: relative; width: 26px; height: 26px; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; user-select: none; transition: background .12s; }
.mm-node:hover { background: var(--mm-node-hover); }
.mm-num { position: absolute; bottom: calc(100% + 2px); left: 50%; transform: translateX(-50%); font-size: 12px; font-weight: 700; line-height: 1; color: var(--mm-muted); pointer-events: none; white-space: nowrap; font-variant-numeric: tabular-nums; }
.mm-node.current .mm-num { color: var(--mm-blue); font-weight: 800; }
.mm-node > img { width: 22px; height: 22px; object-fit: contain; image-rendering: pixelated; }
.mm-node.fight::before { content: ""; width: 14px; height: 14px; border-radius: 4px; border: 1.5px solid var(--mm-fight-bd); background: var(--mm-red); }
.mm-node.fight.done::before { background: var(--mm-green); }
.mm-node.done > img { opacity: .45; }
.mm-node.gym { border: 1.5px solid var(--mm-gold); background: var(--mm-gold-bg); }
.mm-node.gym.done { border-color: var(--mm-green); background: var(--mm-green-bg); }
.mm-node.misc { border: 1px solid var(--mm-gold-bd); background: var(--mm-gold-bg); color: var(--mm-gold); font-size: 13px; font-weight: 800; }
.mm-node.misc.done { border-color: var(--mm-green); background: var(--mm-green-bg); color: var(--mm-green); }
.mm-node.is-tapped { outline: 2px solid var(--mm-blue); outline-offset: 1px; }
.mm-cur { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 34px; height: 34px; pointer-events: none; z-index: 6; }
.mm-cur-box { fill: none; stroke: var(--mm-cur-box); stroke-width: 1.25; stroke-dasharray: 2.5 2; }
.mm-cur-bg { fill: none; stroke: var(--mm-cur-bg); stroke-width: 3; stroke-linecap: round; }
.mm-cur-fg { fill: none; stroke: var(--mm-cur-fg); stroke-width: 1.75; stroke-linecap: round; }
.mm-node-tip { flex: 1 0 100%; margin-top: 3px; padding: 7px 12px; border-radius: 10px; background: var(--mm-tip-bg); border: 1px solid var(--mm-tip-bd); color: var(--mm-text); font-size: 13.5px; line-height: 1.35; cursor: default; }
`;

  let ownStyleEl = null;

  function ensureOverlayStyle() {
    if (!checkAliveOrTeardown()) return;
    if (ownStyleEl && ownStyleEl.isConnected) return;
    const existing = document.querySelectorAll(`#${OVERLAY_STYLE_ID}`);
    existing.forEach((el) => el.remove());
    const st = document.createElement("style");
    st.id = OVERLAY_STYLE_ID;
    st.setAttribute("data-pcg-own", "1");
    st.setAttribute("data-pcg-gen", MY_GEN);
    st.textContent = PAGE_CSS;
    (document.head || document.documentElement).appendChild(st);
    ownStyleEl = st;
  }

  function showToast(message) {
    if (!message || !checkAliveOrTeardown()) return;
    const body = document.body || document.documentElement;
    if (!body) return;
    ensureOverlayStyle();
    const existing = Array.from(document.querySelectorAll(`#${TOAST_ID}`));
    let el = existing[0] || null;
    for (let i = 1; i < existing.length; i++) existing[i].remove();
    if (!el) {
      el = document.createElement("div");
      el.id = TOAST_ID;
      el.setAttribute("data-pcg-own", "1");
      el.setAttribute("data-pcg-gen", MY_GEN);
      body.appendChild(el);
    } else {
      el.setAttribute("data-pcg-gen", MY_GEN);
    }
    el.textContent = String(message);
    el.hidden = false;
    root.clearTimeout(el.__hideTimer);
    el.__hideTimer = root.setTimeout(() => {
      if (el) el.hidden = true;
    }, 2600);
  }

  function readSave() {
    if (root.PCG_QOL && typeof root.PCG_QOL.readSave === "function") return root.PCG_QOL.readSave();
    try {
      const raw = root.localStorage?.getItem("gachamon-save-v1");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function regionOfChapter(ch) {
    if (ch >= 84) return "kalos";
    if (ch >= 66) return "unova";
    if (ch >= 48) return "sinnoh";
    if (ch >= 31) return "hoenn";
    if (ch >= 14) return "johto";
    return "kanto";
  }

  function leagueRangeOf(ch) {
    for (const r of LEAGUE_RANGES) {
      if (ch >= r[0] && ch <= r[1]) return r;
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // 3. Sub-feature A: Status-Move Gold Border (statusMoveGold)
  // ---------------------------------------------------------------------------
  function applyStatusMoveGold(enabled) {
    if (enabled) {
      ensureOverlayStyle();
      document.documentElement?.setAttribute("data-pkc-status-hl", "1");
    } else {
      document.documentElement?.removeAttribute("data-pkc-status-hl");
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Sub-feature B: World Map Loop Tags (loopTags)
  // ---------------------------------------------------------------------------
  const loopTagsCtrl = (() => {
    let enabled = false;
    let mapObs = null;
    let observedMap = null;
    let rafId = 0;
    const ownAdded = new WeakSet();
    const ownRemoved = new WeakSet();

    function readLoopRegions(save) {
      const set = new Set();
      const loops = Array.isArray(save?.adv?.loops) ? save.adv.loops : [];
      for (const k of loops) {
        if (typeof k === "string" && k.startsWith("L")) {
          set.add(k === "L" ? "kanto" : k.slice(2));
        } else if (Number.isInteger(k) && k >= 0) {
          set.add(regionOfChapter(k));
        }
      }
      return set;
    }

    function clearAll() {
      const mapEl = document.getElementById("screen-map");
      if (!mapEl) return;
      for (const tag of mapEl.querySelectorAll(".pkc-rg-loop-tag")) {
        ownRemoved.add(tag);
        tag.remove();
      }
    }

    function paint() {
      rafId = 0;
      if (!checkAliveOrTeardown()) return;
      if (!enabled) {
        clearAll();
        return;
      }
      const mapEl = document.getElementById("screen-map");
      if (!mapEl) return;
      const regs = readLoopRegions(readSave());
      for (const btn of mapEl.querySelectorAll(".rg.open[data-rg]")) {
        const top = btn.querySelector(".rg-top");
        if (!top) continue;
        const isLooping = regs.has(btn.dataset.rg);
        const existing = top.querySelector(".pkc-rg-loop-tag");
        if (isLooping && !existing) {
          const tag = document.createElement("span");
          tag.className = "pkc-rg-loop-tag";
          tag.setAttribute("data-pcg-own", "1");
          tag.setAttribute("data-pcg-gen", MY_GEN);
          tag.innerHTML = `${MM_LOOP_SVG}<span>正在循环</span>`;
          ownAdded.add(tag);
          top.appendChild(tag);
        } else if (!isLooping && existing) {
          ownRemoved.add(existing);
          existing.remove();
        }
      }
    }

    function schedulePaint() {
      if (document.hidden) return;
      if (!checkAliveOrTeardown()) return;
      if (rafId) return;
      rafId = root.requestAnimationFrame ? root.requestAnimationFrame(paint) : root.setTimeout(paint, 16);
    }

    function ensureWired() {
      const mapEl = document.getElementById("screen-map");
      if (!mapEl || typeof MutationObserver !== "function") return false;
      if (mapObs && observedMap === mapEl) return true;
      if (mapObs) mapObs.disconnect();
      observedMap = mapEl;
      mapObs = new MutationObserver((records) => {
        if (!checkAliveOrTeardown()) return;
        let ownOnly = records.length > 0;
        for (const rec of records) {
          if (rec.type !== "childList") {
            ownOnly = false;
            continue;
          }
          const added = Array.from(rec.addedNodes || []);
          const removed = Array.from(rec.removedNodes || []);
          const ok = (added.length > 0 || removed.length > 0) && added.every((n) => ownAdded.has(n)) && removed.every((n) => ownRemoved.has(n));
          for (const n of added) ownAdded.delete(n);
          for (const n of removed) ownRemoved.delete(n);
          if (!ok) ownOnly = false;
        }
        if (!ownOnly) schedulePaint();
      });
      mapObs.observe(mapEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "data-rg"] });
      return true;
    }

    function setEnabled(next) {
      enabled = Boolean(next);
      if (enabled) {
        ensureOverlayStyle();
        ensureWired();
        schedulePaint();
      } else {
        if (rafId) {
          if (root.cancelAnimationFrame) root.cancelAnimationFrame(rafId);
          else root.clearTimeout(rafId);
          rafId = 0;
        }
        if (mapObs) {
          mapObs.disconnect();
          mapObs = null;
          observedMap = null;
        }
        if (!isSuperseded()) clearAll();
      }
    }

    return { setEnabled, schedulePaint, ensureWired };
  })();

  // ---------------------------------------------------------------------------
  // 5. Sub-feature C: Wild Rarity Tags & Berry Effect Badges (wildRarity, berryTips)
  // ---------------------------------------------------------------------------
  const badgesCtrl = (() => {
    let wildEnabled = false;
    let berryEnabled = false;
    let obs = null;
    let rafId = 0;

    function annotate() {
      rafId = 0;
      if (!checkAliveOrTeardown()) return;
      const zoneEl = document.getElementById("zone-panel");
      if (zoneEl) {
        for (const cell of zoneEl.querySelectorAll(".zone-cell")) {
          if (!wildEnabled) {
            cell.querySelector(".pkc-rarity-tag")?.remove();
            delete cell.dataset.pkcRarity;
            continue;
          }
          let id = Math.trunc(+(cell.dataset?.id || 0));
          if (!Number.isInteger(id) || id <= 0) {
            const src = cell.querySelector("img")?.getAttribute("src") || "";
            const m = /\/(\d+)\.png(?:\?|$)/.exec(src);
            if (m) id = +m[1];
          }
          const tierIdx = DEX_TIER_MAP.get(id);
          if (tierIdx === undefined) {
            cell.querySelector(".pkc-rarity-tag")?.remove();
            delete cell.dataset.pkcRarity;
            continue;
          }
          const [, , label, lightColor, darkColor] = TIER_META[tierIdx];
          let tag = cell.querySelector(".pkc-rarity-tag");
          if (cell.dataset.pkcRarity === label && tag && tag.style.getPropertyValue("--pkc-tier-dark")) continue;
          cell.dataset.pkcRarity = label;
          const isNew = !tag;
          if (!tag) {
            tag = document.createElement("span");
            tag.className = "pkc-rarity-tag";
            tag.setAttribute("data-pcg-own", "1");
          }
          tag.style.setProperty("--pkc-tier-light", lightColor);
          tag.style.setProperty("--pkc-tier-dark", darkColor || lightColor);
          tag.textContent = label;
          if (isNew) cell.appendChild(tag);
        }
      }

      const tagBerry = (cell, key) => {
        if (!berryEnabled) {
          cell.querySelector(".pkc-berry-tag")?.remove();
          delete cell.dataset.pkcBerry;
          return;
        }
        const meta = key ? BERRY_BUFF_BADGES[key] : null;
        if (!meta) {
          cell.querySelector(".pkc-berry-tag")?.remove();
          delete cell.dataset.pkcBerry;
          return;
        }
        let tag = cell.querySelector(".pkc-berry-tag");
        if (cell.dataset.pkcBerry === meta.text && tag && tag.style.getPropertyValue("--pkc-berry-dark")) return;
        cell.dataset.pkcBerry = meta.text;
        const isNew = !tag;
        if (!tag) {
          tag = document.createElement("span");
          tag.className = "pkc-berry-tag";
          tag.setAttribute("data-pcg-own", "1");
        }
        tag.style.setProperty("--pkc-berry-light", meta.color);
        tag.style.setProperty("--pkc-berry-dark", meta.darkColor || meta.color);
        tag.textContent = meta.text;
        if (isNew) cell.appendChild(tag);
      };

      const bagEl = document.getElementById("bag-panel");
      if (bagEl) {
        for (const cell of bagEl.querySelectorAll(".bag-cell[data-k]")) tagBerry(cell, cell.dataset.k || "");
      }
      const modalRoot = document.getElementById("modal-root");
      if (modalRoot) {
        for (const cell of modalRoot.querySelectorAll(".bag-modal .bag-cell[data-k]")) tagBerry(cell, cell.dataset.k || "");
      }
      const penBerries = document.getElementById("pen-berries");
      if (penBerries) {
        for (const cell of penBerries.querySelectorAll(".bag-cell[data-berry], .bag-cell[data-myrte]")) {
          const key = cell.dataset.berry || (cell.hasAttribute("data-myrte") ? "belue-berry" : "");
          tagBerry(cell, key);
        }
      }
    }

    function schedule() {
      if (document.hidden) return;
      if (!checkAliveOrTeardown()) return;
      if (rafId) return;
      rafId = root.requestAnimationFrame ? root.requestAnimationFrame(annotate) : root.setTimeout(annotate, 16);
    }

    function syncObserver() {
      const need = wildEnabled || berryEnabled;
      if (need) {
        ensureOverlayStyle();
        if (!obs && typeof MutationObserver === "function") {
          const target = document.body || document.documentElement;
          if (target) {
            const isOwnBadgeNode = (n) =>
              n && n.nodeType === 1 && (n.classList?.contains("pkc-rarity-tag") || n.classList?.contains("pkc-berry-tag") || n.getAttribute?.("data-pcg-own") === "1");
            obs = new MutationObserver((records) => {
              if (!checkAliveOrTeardown()) return;
              for (const r of records) {
                const t = r.target;
                if (isOwnBadgeNode(t)) continue;
                if (r.type === "childList") {
                  const added = Array.from(r.addedNodes || []);
                  const removed = Array.from(r.removedNodes || []);
                  if ((added.length || removed.length) && added.every(isOwnBadgeNode) && removed.every(isOwnBadgeNode)) continue;
                }
                schedule();
                break;
              }
            });
            obs.observe(target, { childList: true, subtree: true });
          }
        }
        schedule();
      } else {
        if (rafId) {
          if (root.cancelAnimationFrame) root.cancelAnimationFrame(rafId);
          else root.clearTimeout(rafId);
          rafId = 0;
        }
        if (obs) {
          obs.disconnect();
          obs = null;
        }
        if (!isSuperseded()) annotate();
      }
    }

    function setConfig(wild, berry) {
      wildEnabled = Boolean(wild);
      berryEnabled = Boolean(berry);
      syncObserver();
    }

    return { setConfig };
  })();

  // ---------------------------------------------------------------------------
  // 6. Sub-feature D: Battle XP Ticker Bar (xpTicker)
  // ---------------------------------------------------------------------------
  const xpTickerCtrl = (() => {
    let enabled = false;
    let bannerEl = null;
    let boxEl = null;
    let toastObs = null;
    let bootObs = null;
    let fadeTimer = 0;
    let hideTimer = 0;
    const queue = { messages: [], lastAt: 0, visible: false };

    function classifyToast(text) {
      if (/^(?:伙伴加成[：:]|Bonus de copain\s*:)/.test(text)) return "buddy";
      if (/^(?:重复[：:].*(?:经验值|等级上限|升到了)|Doublon\s*:.*(?:XP|niveau max|passe du niveau))/i.test(text)) return "dup";
      return "";
    }

    function clearBanner() {
      root.clearTimeout(fadeTimer);
      root.clearTimeout(hideTimer);
      fadeTimer = 0;
      hideTimer = 0;
      queue.messages = [];
      queue.lastAt = 0;
      queue.visible = false;
      if (bannerEl) {
        bannerEl.remove();
        bannerEl = null;
        boxEl = null;
      }
    }

    function ensureBanner() {
      const arena = document.getElementById("arena");
      if (!arena) return null;
      const existing = Array.from(arena.querySelectorAll(".pkc-xp-ticker"));
      if (existing.length > 1) {
        for (let i = 1; i < existing.length; i++) existing[i].remove();
      }
      if (!bannerEl || bannerEl.parentNode !== arena) {
        bannerEl = existing[0] || null;
        if (!bannerEl) {
          bannerEl = document.createElement("div");
          bannerEl.className = "pkc-xp-ticker";
          bannerEl.setAttribute("data-pcg-own", "1");
          bannerEl.setAttribute("data-pcg-gen", MY_GEN);
          bannerEl.hidden = true;
          bannerEl.innerHTML = `<div class="pkc-xp-ticker-box"></div>`;
          arena.appendChild(bannerEl);
        } else {
          bannerEl.setAttribute("data-pcg-gen", MY_GEN);
        }
        boxEl = bannerEl.querySelector(".pkc-xp-ticker-box");
      }
      return boxEl;
    }

    function showMessage(rawText) {
      if (!enabled) return;
      const clean = String(rawText || "").replace(/\s+/g, " ").trim();
      if (!clean || !ensureBanner() || !boxEl) return;
      const now = Date.now();
      if (!bannerEl.hidden && now - queue.lastAt < 4000) {
        queue.messages.push(clean);
        if (queue.messages.length > 5) queue.messages.splice(0, queue.messages.length - 5);
      } else {
        queue.messages = [clean];
      }
      queue.lastAt = now;
      queue.visible = true;

      root.clearTimeout(fadeTimer);
      root.clearTimeout(hideTimer);
      bannerEl.classList.remove("is-fading");
      bannerEl.hidden = false;
      boxEl.replaceChildren(
        ...queue.messages.map((txt) => {
          const sp = document.createElement("span");
          sp.className = "pkc-xp-ticker-txt";
          sp.style.animation = "none";
          sp.textContent = txt;
          return sp;
        })
      );
      const cs = root.getComputedStyle(boxEl);
      const avail = boxEl.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      const spans = Array.from(boxEl.children);
      let needReflow = false;
      for (const sp of spans) {
        const over = Math.max(0, Math.ceil(sp.scrollWidth - avail));
        sp.style.setProperty("--pkc-xp-shift", over > 0 ? `-${over}px` : "0px");
        if (over > 0) needReflow = true;
      }
      if (needReflow) void boxEl.offsetWidth;
      for (const sp of spans) sp.style.animation = "";

      fadeTimer = root.setTimeout(() => bannerEl?.classList.add("is-fading"), 3000);
      hideTimer = root.setTimeout(() => {
        queue.messages = [];
        queue.visible = false;
        if (bannerEl) {
          bannerEl.hidden = true;
          bannerEl.classList.remove("is-fading");
        }
      }, 4000);
    }

    function scanToast(node) {
      if (!enabled || !node || node.nodeType !== 1) return;
      const list = node.classList?.contains("toast") ? [node] : Array.from(node.querySelectorAll?.(".toast") || []);
      for (const el of list) {
        if (el.dataset?.pkcXpDone === "1") continue;
        const txt = (el.textContent || "").trim();
        if (!classifyToast(txt)) continue;
        el.dataset.pkcXpDone = "1";
        const arena = document.getElementById("arena");
        const inAdv = Boolean(arena && document.getElementById("screen-adventure")?.classList.contains("active") && arena.getBoundingClientRect().width > 0);
        if (!inAdv) continue;
        el.dataset.pkcXpHidden = "1";
        showMessage(txt);
      }
    }

    function wireToasts() {
      const toasts = document.getElementById("toasts");
      if (!toasts || typeof MutationObserver !== "function") return false;
      if (!toastObs) {
        Array.from(toasts.children || []).forEach(scanToast);
        toastObs = new MutationObserver((records) => {
          if (!checkAliveOrTeardown()) return;
          for (const rec of records) rec.addedNodes?.forEach(scanToast);
        });
        toastObs.observe(toasts, { childList: true, subtree: true });
      }
      return true;
    }

    function setEnabled(next) {
      enabled = Boolean(next);
      if (enabled) {
        ensureOverlayStyle();
        document.documentElement?.setAttribute("data-pkc-xp-ticker", "1");
        if (!wireToasts() && !bootObs && typeof MutationObserver === "function") {
          bootObs = new MutationObserver(() => {
            if (!checkAliveOrTeardown()) return;
            if (wireToasts()) {
              bootObs.disconnect();
              bootObs = null;
            }
          });
          bootObs.observe(document.body || document.documentElement, { childList: true, subtree: true });
        }
      } else {
        if (!isSuperseded()) {
          document.documentElement?.removeAttribute("data-pkc-xp-ticker");
        }
        if (toastObs) {
          toastObs.disconnect();
          toastObs = null;
        }
        if (bootObs) {
          bootObs.disconnect();
          bootObs = null;
        }
        if (!isSuperseded()) {
          clearBanner();
          document.querySelectorAll('#toasts .toast[data-pkc-xp-hidden="1"]').forEach((el) => {
            delete el.dataset.pkcXpHidden;
          });
        } else {
          root.clearTimeout(fadeTimer);
          root.clearTimeout(hideTimer);
          fadeTimer = 0;
          hideTimer = 0;
          if (bannerEl && bannerEl.getAttribute("data-pcg-gen") === MY_GEN) {
            bannerEl.remove();
          }
          bannerEl = null;
          boxEl = null;
        }
      }
    }

    return { setEnabled };
  })();

  // ---------------------------------------------------------------------------
  // 7. Sub-feature E: Interactive Minimap (Alt+M) + trimLimit Cutoff (minimap)
  // ---------------------------------------------------------------------------
  const minimapCtrl = (() => {
    let enabled = false;
    let host = null;
    let shadow = null;
    let sceneTopEl = null;
    let tlRail = null;
    let timelineEl = null;
    let tlObs = null;
    let visObs = null;
    let bootObs = null;
    let rafId = 0;
    let trimWatchTimer = 0;
    let resizeWired = false;
    let actionInFlight = false;

    // Default COLLAPSED (收起) on fresh load unless user explicitly expanded
    let mmFolded = true;
    try {
      const savedFold = root.localStorage?.getItem(MINIMAP_FOLD_KEY);
      if (savedFold === "0") mmFolded = false;
      else if (savedFold === "1") mmFolded = true;
    } catch (_) {}

    // Optional persisted floating position ({ x, y }) when dragged out of .scene-top
    let floatPos = null;
    try {
      const rawPos = root.localStorage?.getItem(MINIMAP_POS_KEY);
      if (rawPos) {
        const parsed = JSON.parse(rawPos);
        if (parsed && Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
          floatPos = { x: Math.round(parsed.x), y: Math.round(parsed.y) };
        }
      }
    } catch (_) {}

    let trimN = 0;
    let trimChapter = null;
    try {
      const rawTrim = root.localStorage?.getItem(MINIMAP_TRIM_KEY);
      if (rawTrim) {
        const parsed = JSON.parse(rawTrim);
        const savedN = Math.floor(Number(parsed?.n) || 0);
        if (savedN > 0 && typeof parsed?.loopKey === "string" && parsed.loopKey) {
          trimN = Math.min(savedN, 99);
          trimChapter = parsed.loopKey;
        }
      }
    } catch (_) {}

    let lastNodeCount = 0;
    let autoResetCooldownUntil = 0;
    let tappedNodeEl = null;
    let tipTimer = 0;
    let dragCleanup = null;

    function persistTrim() {
      try {
        if (trimN > 0 && trimChapter) {
          root.localStorage?.setItem(MINIMAP_TRIM_KEY, JSON.stringify({ n: trimN, loopKey: trimChapter }));
        } else {
          root.localStorage?.removeItem(MINIMAP_TRIM_KEY);
        }
      } catch (_) {}
    }

    function persistFloatPos() {
      try {
        if (floatPos && Number.isFinite(floatPos.x) && Number.isFinite(floatPos.y)) {
          root.localStorage?.setItem(MINIMAP_POS_KEY, JSON.stringify(floatPos));
        } else {
          root.localStorage?.removeItem(MINIMAP_POS_KEY);
        }
      } catch (_) {}
    }

    function normalizeTrimLimit(raw, maxNodes) {
      const n = Math.floor(Number(String(raw ?? "").replace(/[^\d]/g, "")) || 0);
      if (!Number.isFinite(n) || n <= 0) return 0;
      return maxNodes > 0 ? Math.min(n, maxNodes) : Math.min(n, 99);
    }

    function hasBlockingModal() {
      if (document.getElementById("evt-pick")?.classList?.contains("open")) return true;
      const mr = document.getElementById("modal-root");
      if (!mr || mr.hidden) return false;
      const modals = mr.querySelectorAll ? mr.querySelectorAll(".modal") : [];
      if (modals.length > 0) {
        for (let i = 0; i < modals.length; i++) {
          const m = modals[i];
          if (!m.hidden && !m.classList?.contains("up-modal")) return true;
        }
        return false;
      }
      return Boolean(mr.classList?.contains("open") || mr.children.length > 0);
    }

    function hasBlockingSceneFx() {
      return Boolean(
        document.querySelector(
          "#arena .rd-scene, #arena > .boss-intro, #arena > .legend-intro, #enemy-slot .enemy.in-ball, #arena-fx .capture-fx"
        )
      );
    }

    function setNativeHidden(hide) {
      if (!tlRail?.isConnected) return;
      if (hide) {
        if (tlRail.getAttribute("data-pkc-covered") !== "1") tlRail.setAttribute("data-pkc-covered", "1");
      } else {
        tlRail.removeAttribute("data-pkc-covered");
      }
    }

    function getChapterMeta() {
      const save = readSave();
      const adv = save?.adv;
      if (!adv || typeof adv !== "object") return null;
      // Live v0.6.32 stores chapter index at save.adv.chapter (fallback to legacy .ch)
      const ch = Number.isInteger(adv.chapter)
        ? adv.chapter
        : Number.isInteger(adv.ch)
          ? adv.ch
          : null;
      if (ch == null || ch < 0) return null;
      const specialMode = adv.tower ? (adv.tower.kind === "candy" ? "糖果工厂" : "对战塔")
        : adv.league ? "联盟" : adv.zone ? "特殊区域" : adv.event ? "活动" : "";
      const lr = leagueRangeOf(ch);
      const isLeague = Boolean(lr);
      const reg = lr ? lr[2] : regionOfChapter(ch);
      const loopKey = isLeague ? (reg === "kanto" ? "L" : `L:${reg}`) : String(ch);
      const loops = Array.isArray(adv.loops) ? adv.loops : [];
      const isLooping = loops.some((x) => String(x) === loopKey);
      return {
        ch,
        resetCh: lr ? lr[0] : ch,
        isLeague,
        isSpecialMode: Boolean(specialMode),
        resetBlockedReason: specialMode ? `当前在${specialMode}中，暂不支持章节重开` : "",
        reg,
        loopKey,
        isLooping
      };
    }

    function findRestartButton(screenMap, meta) {
      if (!screenMap || !meta) return null;
      const restartCh = meta.resetCh ?? meta.ch;
      let btn = screenMap.querySelector(`.mp-restart[data-restart="${restartCh}"]`);
      if (btn) return btn;

      const rowSel = meta.isLeague ? '.mp-row[data-ch="L"]' : `.mp-row[data-ch="${meta.ch}"]`;
      const rowBtn = screenMap.querySelector(rowSel);
      if (rowBtn && !rowBtn.classList.contains("sel")) {
        rowBtn.click();
        btn = screenMap.querySelector(`.mp-restart[data-restart="${restartCh}"]`);
        if (btn) return btn;
      }

      // Live v0.6.32: chapters with an active Mega Raid open on [data-ch-tab="raid"];
      // switch to the "chapter" sub-tab so .mp-restart renders.
      const chTab = screenMap.querySelector('[data-ch-tab="chapter"]:not(.on)');
      if (chTab) {
        chTab.click();
        btn = screenMap.querySelector(`.mp-restart[data-restart="${restartCh}"]`);
        if (btn) return btn;
      }

      // Live v0.6.32: regional League panel remembers [data-lg-view="elite"];
      // switch back to "league" so .mp-restart renders.
      if (meta.isLeague) {
        const lgTab = screenMap.querySelector('[data-lg-view="league"]:not(.on)');
        if (lgTab) {
          lgTab.click();
          btn = screenMap.querySelector(`.mp-restart[data-restart="${restartCh}"]`);
          if (btn) return btn;
        }
      }

      // If row was already selected or needed click after region switch
      if (rowBtn) {
        rowBtn.click();
        const chTab2 = screenMap.querySelector('[data-ch-tab="chapter"]:not(.on)');
        if (chTab2) chTab2.click();
        if (meta.isLeague) {
          const lgTab2 = screenMap.querySelector('[data-lg-view="league"]:not(.on)');
          if (lgTab2) lgTab2.click();
        }
        btn = screenMap.querySelector(`.mp-restart[data-restart="${restartCh}"]`);
      }
      return btn || null;
    }

    function triggerMapAction(kind, meta, opts) {
      const manual = Boolean(opts && opts.manual);
      if (!checkAliveOrTeardown()) return false;
      if (!meta) {
        if (manual) showToast("未读取到存档，无法执行操作。");
        return false;
      }
      if (kind === "reset" && meta.isSpecialMode) {
        if (manual) showToast(meta.resetBlockedReason);
        return false;
      }
      if (actionInFlight) return false;

      const q = root.PCG_QOL;
      const mutex = root.__PCC_MUTEX__ || (q && q.mutex);
      if (q && typeof q.isPilotBusy === "function" && q.isPilotBusy()) {
        if (manual) showToast("自动排程运行中，暂无法手动切换地图。");
        return false;
      }
      if (mutex && typeof mutex.isHeldByOther === "function" && mutex.isHeldByOther(MUTEX_TRIM_OWNER)) {
        if (manual) showToast("其他自动化正在操作界面，请稍候重试。");
        return false;
      }

      const mapTab = document.querySelector('#tabs [data-screen="map"], #side [data-screen="map"]');
      const advTab = document.querySelector('#tabs [data-screen="adventure"], #side [data-screen="adventure"]');
      if (!mapTab || mapTab.classList?.contains("locked")) {
        if (manual) showToast("世界地图尚未解锁，暂无法操作。");
        return false;
      }

      if (!mutex?.acquire?.(MUTEX_TRIM_OWNER, 4000)) {
        if (manual) showToast("未取得操作权，请稍候重试。");
        return false;
      }
      actionInFlight = true;

      const finish = (ok) => {
        const advEl = document.getElementById("screen-adventure");
        if (advTab && !advEl?.classList?.contains("active")) {
          try {
            advTab.click();
          } catch (_) {}
        }
        actionInFlight = false;
        if (mutex && typeof mutex.release === "function") mutex.release(MUTEX_TRIM_OWNER);
        if (manual) {
          if (ok && kind === "reset") showToast("已重开当前章节");
          else if (!ok) showToast(kind === "reset" ? "未找到当前章节的重开按钮。" : "未找到当前章节的循环开关。");
        }
        scheduleSync();
        root.setTimeout(() => {
          if (checkAliveOrTeardown()) scheduleSync();
        }, 80);
      };

      const stepOnMap = () => {
        const screenMap = document.getElementById("screen-map");
        if (!screenMap) return false;

        // Ensure correct region is active (synchronous render in live v0.6.32)
        const rgBtn = screenMap.querySelector(`.rg.open[data-rg="${meta.reg}"]`);
        if (rgBtn && !rgBtn.classList.contains("active")) {
          rgBtn.click();
        }

        if (kind === "reset") {
          const restartBtn = findRestartButton(screenMap, meta);
          if (restartBtn) {
            restartBtn.click();
            // Live restartChapter() calls a.App.show("adventure") synchronously
            finish(true);
            return true;
          }
        } else if (kind === "loop") {
          const loopBtn = screenMap.querySelector(`.pg-loop[data-loop="${meta.loopKey}"]`);
          if (loopBtn) {
            loopBtn.click();
            finish(true);
            return true;
          }
        }
        return false;
      };

      const tryOnMap = (triesLeft) => {
        if (!checkAliveOrTeardown()) {
          actionInFlight = false;
          if (mutex && typeof mutex.release === "function") mutex.release(MUTEX_TRIM_OWNER);
          return;
        }
        if (stepOnMap()) return;
        if (triesLeft > 0) {
          if (root.requestAnimationFrame) root.requestAnimationFrame(() => tryOnMap(triesLeft - 1));
          else root.setTimeout(() => tryOnMap(triesLeft - 1), 16);
        } else {
          finish(false);
        }
      };

      if (!document.getElementById("screen-map")?.classList?.contains("active")) {
        mapTab.click();
      }
      // Fast synchronous path: live v0.6.32 renders #screen-map & executes restartChapter synchronously
      tryOnMap(12);
      return true;
    }

    function hideTip() {
      root.clearTimeout(tipTimer);
      tipTimer = 0;
      tappedNodeEl?.classList.remove("is-tapped");
      tappedNodeEl = null;
      const tip = shadow?.getElementById("mm-node-tip");
      if (tip) {
        tip.hidden = true;
        tip.textContent = "";
      }
    }

    function syncHostTheme() {
      if (!host) return;
      const light = isLightTheme();
      host.setAttribute("data-theme", light ? "light" : "dark");
      host.toggleAttribute("data-light", light);
    }

    function dedupeMinimapHosts(keepNode) {
      const all = document.querySelectorAll(`#${MINIMAP_HOST_ID}`);
      for (const node of all) {
        if (node !== keepNode) node.remove();
      }
    }

    function clampPos(x, y) {
      const pad = 8;
      const vw = Math.max(320, Number(root.innerWidth) || document.documentElement?.clientWidth || 1024);
      const vh = Math.max(240, Number(root.innerHeight) || document.documentElement?.clientHeight || 768);
      const rect = host ? host.getBoundingClientRect() : null;
      const w = Math.min(vw - pad * 2, Math.max(200, Math.round(rect?.width || 360)));
      const h = Math.min(vh - pad * 2, Math.max(40, Math.round(rect?.height || 48)));
      return {
        x: Math.max(pad, Math.min(Math.round(x), Math.max(pad, vw - w - pad))),
        y: Math.max(pad, Math.min(Math.round(y), Math.max(pad, vh - h - pad)))
      };
    }

    function applyPlacement() {
      if (!host) return;
      const floating = Boolean(floatPos);
      host.classList.toggle("is-floating", floating);
      host.classList.toggle("is-expanded", !mmFolded);
      const dockBtn = shadow?.getElementById("mm-dock");
      if (dockBtn) dockBtn.hidden = !floating;

      if (floating) {
        const body = document.body || document.documentElement;
        if (body && host.parentNode !== body) body.appendChild(host);
        if (!host.hidden) {
          const clamped = clampPos(floatPos.x, floatPos.y);
          floatPos = clamped;
        }
        host.style.left = `${floatPos.x}px`;
        host.style.top = `${floatPos.y}px`;
        setNativeHidden(false);
      } else {
        host.style.left = "";
        host.style.top = "";
        if (sceneTopEl?.isConnected && host.parentNode !== sceneTopEl) {
          sceneTopEl.appendChild(host);
        }
        setNativeHidden(!host.hidden);
      }
    }

    function resetDock() {
      floatPos = null;
      persistFloatPos();
      applyPlacement();
      scheduleSync();
    }

    function setFolded(nextFolded, persist) {
      mmFolded = Boolean(nextFolded);
      if (persist !== false) {
        try {
          root.localStorage?.setItem(MINIMAP_FOLD_KEY, mmFolded ? "1" : "0");
        } catch (_) {}
      }
      if (shadow) {
        const foldBtn = shadow.getElementById("mm-fold");
        const trackEl = shadow.getElementById("mm-track");
        if (foldBtn) {
          foldBtn.textContent = mmFolded ? "展开" : "收起";
          foldBtn.setAttribute("aria-expanded", String(!mmFolded));
        }
        if (trackEl) trackEl.hidden = mmFolded;
        if (mmFolded) hideTip();
      }
      if (host) {
        host.classList.toggle("is-expanded", !mmFolded);
        if (floatPos) {
          const reclamp = () => {
            if (host && floatPos && !host.hidden) applyPlacement();
          };
          if (root.requestAnimationFrame) root.requestAnimationFrame(reclamp);
          else reclamp();
        }
      }
    }

    function wireDrag(barEl) {
      if (!barEl) return;
      if (typeof dragCleanup === "function") {
        dragCleanup();
        dragCleanup = null;
      }

      let activePointerId = null;
      let startX = 0;
      let startY = 0;
      let originX = 0;
      let originY = 0;
      let dragging = false;

      const isInteractiveTarget = (target) => {
        if (!target || typeof target.closest !== "function") return false;
        return Boolean(target.closest("button, input, label, .mm-node, .mm-node-tip"));
      };

      const onPointerMove = (ev) => {
        if (activePointerId === null || ev.pointerId !== activePointerId) return;
        if (!checkAliveOrTeardown()) {
          endDrag();
          return;
        }
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!dragging) {
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
          dragging = true;
          barEl.classList.add("is-dragging");
          const rect = host.getBoundingClientRect();
          originX = rect.left;
          originY = rect.top;
          floatPos = clampPos(originX, originY);
          applyPlacement();
        }
        ev.preventDefault();
        const next = clampPos(originX + dx, originY + dy);
        floatPos = next;
        if (host) {
          host.style.left = `${next.x}px`;
          host.style.top = `${next.y}px`;
        }
      };

      const endDrag = (ev) => {
        if (activePointerId === null) return;
        if (ev && ev.pointerId !== undefined && ev.pointerId !== activePointerId) return;
        activePointerId = null;
        root.removeEventListener("pointermove", onPointerMove);
        root.removeEventListener("pointerup", endDrag);
        root.removeEventListener("pointercancel", endDrag);
        if (dragging) {
          dragging = false;
          barEl.classList.remove("is-dragging");
          persistFloatPos();
        }
      };

      const onPointerDown = (ev) => {
        if (ev.button !== undefined && ev.button !== 0) return;
        if (isInteractiveTarget(ev.target)) return;
        if (!host) return;
        activePointerId = ev.pointerId ?? 1;
        startX = ev.clientX;
        startY = ev.clientY;
        const rect = host.getBoundingClientRect();
        originX = rect.left;
        originY = rect.top;
        dragging = false;
        root.addEventListener("pointermove", onPointerMove);
        root.addEventListener("pointerup", endDrag);
        root.addEventListener("pointercancel", endDrag);
      };

      barEl.addEventListener("pointerdown", onPointerDown);
      dragCleanup = () => {
        barEl.removeEventListener("pointerdown", onPointerDown);
        root.removeEventListener("pointermove", onPointerMove);
        root.removeEventListener("pointerup", endDrag);
        root.removeEventListener("pointercancel", endDrag);
      };
    }

    function onWindowResize() {
      if (!checkAliveOrTeardown()) return;
      if (host && floatPos && !host.hidden) {
        applyPlacement();
      }
    }

    function syncTrimWatchdog() {
      const shouldRun = Boolean(enabled && trimN > 0 && !disposed);
      if (shouldRun && !trimWatchTimer) {
        trimWatchTimer = root.PCG_QOL.pollUI(() => {
          if (!checkAliveOrTeardown()) return;
          if (!enabled || trimN <= 0) {
            syncTrimWatchdog();
            return;
          }
          sync();
        }, 650);
      } else if (!shouldRun && trimWatchTimer) {
        trimWatchTimer();
        trimWatchTimer = 0;
      }
    }

    function setTrim(rawValue, opts) {
      const commit = !opts || opts.commit !== false;
      const cleanDigits = String(rawValue ?? "").replace(/[^\d]/g, "");
      const meta = getChapterMeta();
      if (cleanDigits === "" && !commit) {
        trimN = 0;
        trimChapter = null;
        persistTrim();
        syncTrimWatchdog();
        sync();
        return 0;
      }
      const next = normalizeTrimLimit(cleanDigits, lastNodeCount);
      trimN = next;
      trimChapter = trimN > 0 && meta ? meta.loopKey : null;
      autoResetCooldownUntil = 0;
      persistTrim();
      const trimInput = shadow?.getElementById("mm-trim-input");
      if (trimInput && commit) trimInput.value = String(trimN);
      syncTrimWatchdog();
      sync();
      return trimN;
    }

    function mount() {
      if (!enabled || !checkAliveOrTeardown()) return false;
      const nextSceneTop = document.querySelector("#screen-adventure .scene-top");
      const nextRail = nextSceneTop?.querySelector(".tl-rail");
      const nextTimeline = document.getElementById("timeline");
      if (!nextSceneTop || !nextRail || !nextTimeline) return false;
      if (host?.isConnected && nextSceneTop === sceneTopEl && nextRail === tlRail && nextTimeline === timelineEl) {
        dedupeMinimapHosts(host);
        syncHostTheme();
        return true;
      }

      ensureOverlayStyle();
      disconnectObservers();
      sceneTopEl = nextSceneTop;
      tlRail = nextRail;
      timelineEl = nextTimeline;

      // Always remove any stale or duplicate #pkc-minimap-host from previous reloads/injections
      dedupeMinimapHosts(null);
      host = document.createElement("div");
      host.id = MINIMAP_HOST_ID;
      host.setAttribute("data-pcg-own", "1");
      host.setAttribute("data-pcg-gen", MY_GEN);
      host.setAttribute("aria-label", "完整章节小地图");
      syncHostTheme();
      shadow = host.attachShadow({ mode: "open" });
      shadow.innerHTML = `<style>${MINIMAP_SHADOW_CSS}</style>
          <div class="mm-bar" id="mm-bar">
            <span class="mm-grip" id="mm-grip" title="拖动自由移动小地图，双击归位" aria-label="拖动小地图">⠿</span>
            <div class="mm-zone">
              <button type="button" class="mm-btn is-loop" id="mm-loop" title="切换章节循环">${MM_LOOP_SVG}<span>循环</span></button>
              <button type="button" class="mm-btn is-reset" id="mm-reset" title="重开当前章节">重开</button>
              <span class="mm-zone-row" id="mm-zone-row"></span>
              <label class="mm-trim-wrap" id="mm-trim-wrap" title="刷完前 N 格（到达第 N+1 格）后自动重开本章；0=关闭">
                <span>只刷前</span>
                <input type="text" inputmode="numeric" maxlength="2" class="mm-trim-input" id="mm-trim-input" value="${trimN}" aria-label="只刷前 N 格">
                <span>格</span>
              </label>
            </div>
            <div class="mm-track" id="mm-track"${mmFolded ? " hidden" : ""}></div>
            <div class="mm-tail">
              <span class="mm-count" id="mm-count"></span>
              <button type="button" class="mm-btn is-dock" id="mm-dock" title="归位到顶部路线栏"${floatPos ? "" : " hidden"}>归位</button>
              <button type="button" class="mm-btn" id="mm-fold" aria-expanded="${!mmFolded}">${mmFolded ? "展开" : "收起"}</button>
            </div>
            <div class="mm-node-tip" id="mm-node-tip" hidden></div>
          </div>`;

      const barEl = shadow.getElementById("mm-bar");
      wireDrag(barEl);

      shadow.getElementById("mm-grip").addEventListener("dblclick", (e) => {
        e.stopPropagation();
        if (floatPos) resetDock();
      });

      shadow.getElementById("mm-dock").addEventListener("click", (e) => {
        e.stopPropagation();
        resetDock();
      });

      shadow.getElementById("mm-fold").addEventListener("click", (e) => {
        e.stopPropagation();
        setFolded(!mmFolded, true);
      });

      shadow.getElementById("mm-reset").addEventListener("click", (e) => {
        e.stopPropagation();
        const meta = getChapterMeta();
        triggerMapAction("reset", meta, { manual: true });
      });

      shadow.getElementById("mm-loop").addEventListener("click", (e) => {
        e.stopPropagation();
        const meta = getChapterMeta();
        triggerMapAction("loop", meta, { manual: true });
      });

      const trimInput = shadow.getElementById("mm-trim-input");
      trimInput.addEventListener("focus", () => {
        try {
          trimInput.select();
        } catch (_) {}
      });
      trimInput.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          setTrim(trimInput.value, { commit: true });
          trimInput.blur();
        }
      });
      trimInput.addEventListener("input", () => {
        const cleaned = String(trimInput.value || "").replace(/[^\d]/g, "").slice(0, 2);
        if (trimInput.value !== cleaned) trimInput.value = cleaned;
        setTrim(cleaned, { commit: false });
      });
      trimInput.addEventListener("change", () => setTrim(trimInput.value, { commit: true }));
      trimInput.addEventListener("blur", () => setTrim(trimInput.value, { commit: true }));

      shadow.getElementById("mm-track").addEventListener("click", (e) => {
        const nodeEl = e.target?.closest?.(".mm-node");
        const tipEl = shadow.getElementById("mm-node-tip");
        if (!nodeEl || !tipEl) return;
        e.stopPropagation();
        if (tappedNodeEl === nodeEl && !tipEl.hidden) {
          hideTip();
          return;
        }
        hideTip();
        const num = nodeEl.dataset.num || "";
        const title = nodeEl.getAttribute("title") || "地图节点";
        tipEl.textContent = num ? `第 ${num} 格：${title}` : title;
        tipEl.hidden = false;
        tappedNodeEl = nodeEl;
        nodeEl.classList.add("is-tapped");
        tipTimer = root.setTimeout(hideTip, 4500);
      });

      host.hidden = Boolean(
        document.body?.classList?.contains("titled") ||
        document.documentElement?.classList?.contains("sleeping")
      );
      applyPlacement();

      if (!resizeWired) {
        root.addEventListener("resize", onWindowResize, { passive: true });
        resizeWired = true;
      }

      if (typeof MutationObserver === "function") {
        tlObs = new MutationObserver(() => {
          if (checkAliveOrTeardown()) scheduleSync();
        });
        tlObs.observe(timelineEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "title", "hidden"] });
        visObs = new MutationObserver(() => {
          if (!checkAliveOrTeardown()) return;
          syncHostTheme();
          scheduleSync();
        });
        const adv = document.getElementById("screen-adventure");
        if (adv) visObs.observe(adv, { attributes: true, attributeFilter: ["class", "hidden"] });
        visObs.observe(tlRail, { attributes: true, attributeFilter: ["class", "hidden"] });
        visObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
        if (document.body) visObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      }
      syncTrimWatchdog();
      return true;
    }

    function disconnectObservers() {
      if (tlObs) {
        tlObs.disconnect();
        tlObs = null;
      }
      if (visObs) {
        visObs.disconnect();
        visObs = null;
      }
      if (typeof dragCleanup === "function") {
        dragCleanup();
        dragCleanup = null;
      }
      if (!isSuperseded()) setNativeHidden(false);
    }

    function getTimelineTileNodes(el) {
      const kids = Array.from(el?.children || []);
      const tlNodes = kids.filter(
        (node) => node.classList?.contains("tl-node") && !node.classList.contains("tl-cursor")
      );
      if (tlNodes.length > 0) return tlNodes;
      return kids.filter(
        (node) =>
          node.classList &&
          !node.classList.contains("tl-cursor") &&
          !node.classList.contains("tl-link") &&
          String(node.tagName || "").toUpperCase() !== "I"
      );
    }

    function resolveCurrentTileIdx(srcNodes, countText) {
      for (let i = 0; i < srcNodes.length; i++) {
        if (srcNodes[i].classList?.contains("current")) return i;
      }
      const m = /^(\d+)\s*\/\s*(\d+)$/.exec(String(countText || "").trim());
      if (m) {
        const oneBased = Math.floor(Number(m[1]));
        if (oneBased >= 1) return oneBased - 1;
      }
      return -1;
    }

    function sync() {
      if (rafId) {
        if (root.cancelAnimationFrame) root.cancelAnimationFrame(rafId);
        else root.clearTimeout(rafId);
        rafId = 0;
      }
      if (!enabled || !checkAliveOrTeardown()) return;
      if (!mount()) return;

      const adv = document.getElementById("screen-adventure");
      const sleeping = Boolean(document.documentElement?.classList?.contains("sleeping"));
      const titled = Boolean(document.body?.classList?.contains("titled"));
      const visible = Boolean(adv?.classList.contains("active") && !adv.hidden && !sleeping && !titled && !tlRail.hidden);
      syncHostTheme();
      host.hidden = !visible;
      applyPlacement();
      if (!visible) return;

      host.style.setProperty("--mm-rail-h", `${Math.max(36, Math.ceil(tlRail.offsetHeight || 0))}px`);

      const zoneEl = shadow.getElementById("mm-zone-row");
      const countEl = shadow.getElementById("mm-count");
      const trackEl = shadow.getElementById("mm-track");
      const loopBtn = shadow.getElementById("mm-loop");
      const resetBtn = shadow.getElementById("mm-reset");
      const foldBtn = shadow.getElementById("mm-fold");
      const trimWrap = shadow.getElementById("mm-trim-wrap");
      const trimInput = shadow.getElementById("mm-trim-input");

      const tlZone = document.getElementById("tl-zone");
      const tlCount = document.getElementById("tl-count");
      const countText = (tlCount?.textContent || "").trim();
      if (zoneEl && tlZone) zoneEl.textContent = (tlZone.textContent || "").trim();
      if (countEl && tlCount) countEl.textContent = countText;
      if (foldBtn) {
        foldBtn.textContent = mmFolded ? "展开" : "收起";
        foldBtn.setAttribute("aria-expanded", String(!mmFolded));
      }

      const meta = getChapterMeta();
      const canChapterReset = Boolean(meta && !meta.isSpecialMode);
      if (loopBtn) {
        loopBtn.classList.toggle("on", Boolean(meta && meta.isLooping));
        loopBtn.hidden = !canChapterReset;
      }
      if (resetBtn) {
        resetBtn.classList.toggle("is-disabled", !canChapterReset);
        resetBtn.title = canChapterReset
          ? "重开当前章节"
          : meta?.isSpecialMode
            ? meta.resetBlockedReason
            : "未读取到章节信息";
      }
      if (trimChapter && meta && meta.loopKey !== trimChapter) {
        trimN = 0;
        trimChapter = null;
        persistTrim();
        syncTrimWatchdog();
        if (trimInput && shadow.activeElement !== trimInput) trimInput.value = "0";
      }
      if (trimWrap) {
        trimWrap.classList.toggle("is-active", trimN > 0 && canChapterReset);
        trimWrap.classList.toggle("is-disabled", !canChapterReset);
      }

      const srcNodes = getTimelineTileNodes(timelineEl);
      lastNodeCount = srcNodes.length;
      trackEl.hidden = mmFolded;

      const curIdx = resolveCurrentTileIdx(srcNodes, countText);
      const frag = document.createDocumentFragment();
      srcNodes.forEach((src, idx) => {
        const isCur = idx === curIdx || src.classList.contains("current");
        const isDone = src.classList.contains("done");
        const kind = ["heal", "gym", "ev", "candy", "wild", "fight"].find((k) => src.classList.contains(k)) || "misc";

        const node = document.createElement("div");
        node.className = `mm-node ${kind}${isDone ? " done" : ""}${isCur ? " current" : ""}`;
        node.dataset.num = String(idx + 1);
        node.title = src.getAttribute("title") || "";

        const numEl = document.createElement("span");
        numEl.className = "mm-num";
        numEl.textContent = String(idx + 1);
        node.appendChild(numEl);

        const img = src.querySelector("img");
        if (img && img.getAttribute("src")) {
          const cloneImg = document.createElement("img");
          cloneImg.src = img.src;
          cloneImg.alt = "";
          node.appendChild(cloneImg);
        } else if (kind === "misc") {
          node.appendChild(document.createTextNode("?"));
        }

        if (isCur) {
          node.insertAdjacentHTML("beforeend", CURRENT_ARROWS_SVG);
        }
        frag.appendChild(node);
      });
      trackEl.replaceChildren(frag);

      // Chapter trimLimit ("只刷前 N 格") cutoff check:
      // 0-based curIdx represents 1-based tile (curIdx + 1).
      // Tiles 1..N are curIdx 0..N-1; reaching curIdx >= N means the first N tiles are complete.
      if (trimN > 0 && canChapterReset) {
        if (curIdx >= 0 && curIdx < trimN) {
          autoResetCooldownUntil = 0;
        }
        const nowMs = Date.now();
        if (
          curIdx >= trimN &&
          nowMs >= autoResetCooldownUntil &&
          !actionInFlight &&
          !hasBlockingModal() &&
          !hasBlockingSceneFx()
        ) {
          autoResetCooldownUntil = nowMs + 1500;
          triggerMapAction("reset", meta, { manual: false });
        }
      }
    }

    function scheduleSync() {
      if (document.hidden) return;
      if (rafId || !enabled || !checkAliveOrTeardown()) return;
      rafId = root.requestAnimationFrame
        ? root.requestAnimationFrame(() => {
            rafId = 0;
            sync();
          })
        : root.setTimeout(() => {
            rafId = 0;
            sync();
          }, 16);
    }

    function setEnabled(next) {
      enabled = Boolean(next);
      if (enabled) {
        if (!mount() && !bootObs && typeof MutationObserver === "function") {
          bootObs = new MutationObserver(() => {
            if (!checkAliveOrTeardown()) return;
            if (mount()) {
              bootObs.disconnect();
              bootObs = null;
              scheduleSync();
            }
          });
          bootObs.observe(document.body || document.documentElement, { childList: true, subtree: true });
        } else {
          scheduleSync();
        }
      } else {
        if (rafId) {
          if (root.cancelAnimationFrame) root.cancelAnimationFrame(rafId);
          else root.clearTimeout(rafId);
          rafId = 0;
        }
        if (trimWatchTimer) {
          trimWatchTimer();
          trimWatchTimer = 0;
        }
        if (bootObs) {
          bootObs.disconnect();
          bootObs = null;
        }
        if (resizeWired) {
          root.removeEventListener("resize", onWindowResize);
          resizeWired = false;
        }
        disconnectObservers();
        hideTip();
        if (!isSuperseded()) {
          dedupeMinimapHosts(null);
        } else if (host && host.getAttribute("data-pcg-gen") === MY_GEN) {
          host.remove();
        }
        host = null;
        shadow = null;
        sceneTopEl = null;
        tlRail = null;
        timelineEl = null;
      }
    }

    return {
      setEnabled,
      scheduleSync,
      sync,
      isEnabled: () => enabled,
      getState: () => ({
        enabled,
        folded: mmFolded,
        floating: Boolean(floatPos),
        floatPos: floatPos ? { ...floatPos } : null,
        trimN,
        trimChapter,
        meta: getChapterMeta()
      }),
      setFolded: (v) => setFolded(v, true),
      setTrim: (v) => setTrim(v, { commit: true }),
      resetDock,
      triggerReset: (manual) => triggerMapAction("reset", getChapterMeta(), { manual: manual !== false }),
      triggerLoop: (manual) => triggerMapAction("loop", getChapterMeta(), { manual: manual !== false })
    };
  })();

  // Alt+M keyboard shortcut to toggle minimap
  function onAltMKeydown(ev) {
    if (!checkAliveOrTeardown()) return;
    if (!ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    if (String(ev.key || "").toLowerCase() !== "m") return;
    const tag = (ev.target && ev.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || ev.target?.isContentEditable) return;
    ev.preventDefault();
    const q = root.PCG_QOL;
    if (q && typeof q.setPrefs === "function") {
      const cur = q.getPref("minimap");
      q.setPrefs({ minimap: !cur });
      showToast(!cur ? "已开启完整小地图 (Alt+M)" : "已关闭完整小地图 (Alt+M)");
    } else {
      minimapCtrl.setEnabled(!minimapCtrl.isEnabled());
    }
  }
  document.addEventListener("keydown", onAltMKeydown);

  // ---------------------------------------------------------------------------
  // 8. Sub-feature F: 1-Click Markdown BOX Export (exportMarkdownBox)
  // ---------------------------------------------------------------------------
  function resolveMonName(id) {
    const n = Number(id);
    if (Number.isFinite(n) && n > 0) {
      try {
        const dex = root.PCC?.dex;
        let dexFallback = "";
        if (dex && typeof dex.name === "function") {
          const dn = dex.name(n);
          if (dn && dn !== `#${n}` && dn !== String(n)) {
            if (typeof dex.has !== "function" || dex.has(n)) return dn;
            dexFallback = dn;
          }
        }
        const ov = root.MegaDexOverlay?.speciesName?.(n);
        if (ov && ov !== `#${n}` && ov !== String(n)) return ov;
        if (dexFallback) return dexFallback;
      } catch (_) {}
    }
    return (
      (root.I18N_DATA && root.I18N_DATA["zh-Hans"] && root.I18N_DATA["zh-Hans"].pokemon && root.I18N_DATA["zh-Hans"].pokemon[id] && root.I18N_DATA["zh-Hans"].pokemon[id][0]) ||
      `#${id}`
    );
  }

  function resolveItemName(id) {
    return (
      (root.I18N_DATA && root.I18N_DATA["zh-Hans"] && root.I18N_DATA["zh-Hans"].items && root.I18N_DATA["zh-Hans"].items[id]) ||
      id
    );
  }

  function buildMarkdownBoxExport(save) {
    if (!save || typeof save !== "object") return "";
    const trainerName = save.trainer?.name || "训练家";
    const money = Math.floor(+save.money || 0).toLocaleString("en-US");
    const coins = Math.floor(+save.items?.coin || 0).toLocaleString("en-US");
    const badges = Array.isArray(save.adv?.badges) ? save.adv.badges.length : 0;
    const dexObj = save.dex && typeof save.dex === "object" ? save.dex : {};
    const dexCount = Object.values(dexObj).filter((v) => v && v.caught).length;
    const shinyDexCount = Object.values(dexObj).filter((v) => v && v.shiny).length;
    const mons = Array.isArray(save.mons) ? save.mons.slice() : [];
    const teamSet = new Set(Array.isArray(save.team) ? save.team.map(String) : []);

    mons.sort((a, b) => {
      const aT = teamSet.has(String(a?.uid)) ? 1 : 0;
      const bT = teamSet.has(String(b?.uid)) ? 1 : 0;
      if (aT !== bT) return bT - aT;
      if ((+b?.level || 0) !== (+a?.level || 0)) return (+b?.level || 0) - (+a?.level || 0);
      if ((+b?.rank || 0) !== (+a?.rank || 0)) return (+b?.rank || 0) - (+a?.rank || 0);
      return (b?.shiny ? 1 : 0) - (a?.shiny ? 1 : 0);
    });

    const boxRows = mons.map((m) => {
      const id = Number(m?.id) || 0;
      const name = resolveMonName(id);
      const lv = Math.floor(+m?.level || 1);
      const rk = RANK_ROMAN[Math.min(5, Math.max(0, Math.floor(+m?.rank || 0)))] || "-";
      const shiny = m?.shiny ? "★异色" : "普通";
      const inTeam = teamSet.has(String(m?.uid)) ? "队伍" : "BOX";
      const taste = m?.taste && m.taste.up ? `${TASTE_ZH[m.taste.up] || m.taste.up}+` : "-";
      return `| #${id} ${name} | Lv.${lv} | ${rk} | ${shiny} | ${taste} | ${inTeam} |`;
    });

    const items = save.items && typeof save.items === "object" ? save.items : {};
    const invRows = Object.entries(items)
      .filter(([, count]) => Number(count) > 0)
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .slice(0, 60)
      .map(([k, v]) => `| ${resolveItemName(k)} (\`${k}\`) | ${Math.floor(Number(v)).toLocaleString("en-US")} |`);

    const ugBest = Math.floor(Math.max(Number(save.under?.top) || 0, Number(save.under?.best) || 0));
    const towerBest = Math.floor(Math.max(+save.tower?.top || 0, +save.tower?.best?.floor || 0));
    const candyBest = Math.floor(+save.candy?.best || 0);
    const battles = Math.floor(+save.stats?.battles || 0).toLocaleString("en-US");

    const lines = [
      `# PokéCatch 练度与 BOX 信息`,
      ``,
      `- **训练家**: ${trainerName}`,
      `- **金钱 / 代币**: ${money}₽ / ${coins} 枚`,
      `- **徽章 / 图鉴 / 异色图鉴**: ${badges} / ${dexCount} / ${shinyDexCount}`,
      `- **总战斗 / 地下通道 / 对战塔 / 糖果工厂**: ${battles} 场 / ${ugBest} 层 / ${towerBest} 层 / ${candyBest} 层`,
      ``,
      `## BOX（共 ${mons.length} 只）`,
      ``,
      `| 宝可梦 | 等级 | 阶级 | 异色 | 口味 | 位置 |`,
      `| --- | --- | --- | --- | --- | --- |`,
      ...boxRows,
      ``,
      `## INVENTORY（主要道具 Top ${invRows.length}）`,
      ``,
      `| 道具 | 数量 |`,
      `| --- | --- |`,
      ...invRows
    ];
    return lines.join("\n");
  }

  async function exportMarkdownBox() {
    const save = readSave();
    if (!save) {
      showToast("未读取到存档，无法导出 Markdown BOX。");
      return { ok: false, error: "no_save" };
    }
    const md = buildMarkdownBoxExport(save);
    const ok = root.PCG_QOL && typeof root.PCG_QOL.copyText === "function" ? await root.PCG_QOL.copyText(md) : false;
    showToast(ok ? `已复制 Markdown BOX（${md.length} 字符）` : "复制失败，请检查剪贴板权限。");
    return { ok, length: md.length };
  }

  // ---------------------------------------------------------------------------
  // 9. Wire to window.PCG_QOL & Idempotent Cross-Reload Teardown
  // ---------------------------------------------------------------------------
  let unsubAction = null;
  let unsubPrefs = null;
  let contextWatchTimer = 0;

  function applyPrefs(prefs) {
    if (!checkAliveOrTeardown()) return;
    const p = prefs || {};
    applyStatusMoveGold(p.statusMoveGold !== false);
    loopTagsCtrl.setEnabled(p.loopTags !== false);
    badgesCtrl.setConfig(p.wildRarity !== false, p.berryTips !== false);
    xpTickerCtrl.setEnabled(Boolean(p.xpTicker));
    minimapCtrl.setEnabled(p.minimap !== false);
  }

  function teardown() {
    if (disposed) return;
    disposed = true;
    const superseded = isSuperseded();
    document.removeEventListener('visibilitychange', resumeOverlays);
    if (contextWatchTimer) {
      contextWatchTimer();
      contextWatchTimer = 0;
    }
    try {
      if (typeof unsubAction === "function") unsubAction();
    } catch (_) {}
    try {
      if (typeof unsubPrefs === "function") unsubPrefs();
    } catch (_) {}
    unsubAction = null;
    unsubPrefs = null;
    try {
      document.removeEventListener("keydown", onAltMKeydown);
    } catch (_) {}
    try {
      minimapCtrl.setEnabled(false);
    } catch (_) {}
    try {
      xpTickerCtrl.setEnabled(false);
    } catch (_) {}
    try {
      badgesCtrl.setConfig(false, false);
    } catch (_) {}
    try {
      loopTagsCtrl.setEnabled(false);
    } catch (_) {}
    if (!superseded) {
      try {
        applyStatusMoveGold(false);
      } catch (_) {}
    }
    try {
      const removeOwn = (el) => {
        if (!superseded || el.getAttribute("data-pcg-gen") === MY_GEN) {
          if (el.__hideTimer) root.clearTimeout(el.__hideTimer);
          el.remove();
        }
      };
      document.querySelectorAll(`#${MINIMAP_HOST_ID}, #${OVERLAY_STYLE_ID}, .pkc-xp-ticker, #${TOAST_ID}`).forEach(removeOwn);
    } catch (_) {}
    ownStyleEl = null;
  }

  root.__PCG_OVERLAYS_TEARDOWN__ = teardown;

  function resumeOverlays() {
    if (!document.hidden && checkAliveOrTeardown()) applyPrefs(root.PCG_QOL.getPrefs());
  }

  function init() {
    document.addEventListener('visibilitychange', resumeOverlays);
    contextWatchTimer = root.PCG_QOL.pollUI(() => {
      checkAliveOrTeardown();
    }, 4000);
    const q = root.PCG_QOL;
    if (q) {
      unsubAction = q.onAction("exportMarkdownBox", () => exportMarkdownBox());
      unsubPrefs = q.onPrefsChange((prefs) => applyPrefs(prefs));
      q.ready().then((prefs) => {
        if (checkAliveOrTeardown()) applyPrefs(prefs);
      });
    }
  }

  init();

  root.PCG_QOL_OVERLAYS = {
    __initialized: true,
    __gen: MY_GEN,
    exportMarkdownBox,
    buildMarkdownBoxExport,
    applyPrefs,
    minimap: minimapCtrl,
    destroy: teardown
  };
})(typeof window !== "undefined" ? window : globalThis);
