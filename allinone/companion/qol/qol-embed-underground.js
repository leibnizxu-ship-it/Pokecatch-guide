/* Poke'Catch Unified MV3 — Underground Screen Native Interactive Embed (#screen-underground)
 * Mounts an open Shadow DOM host (#pcg-embed-ug, data-pcg-own="1", data-pcg-embed="ug") strictly
 * as a STATIC SIBLING OUTSIDE #ug-root (direct child of #screen-underground right before #ug-root):
 *  - 100% immune to Ht() / a.UI.morph(#ug-root, ...) ticks & DOM wipes (zero flicker!)
 *  - Cross-reload generation token (document.documentElement.dataset.pcgUgGen) + !chrome.runtime?.id
 *    immediate self-teardown + document-wide host deduplication (strict DOM singleton!)
 *  - Default collapsed (收起) compact 1-line summary headers for both cards until user expands
 *  - Live Active Bays (save.under.slots):
 *      * Exact slot.res icon-only reward wall (73 bundled chrome.runtime.getURL('companion/icons/ug/*.png') PNGs;
 *        STRICTLY image + ×count ONLY, Chinese names/details strictly in hover title tooltips!)
 *      * 1s ticking countdown (⏱ 剩 Xh Ym · 预计 HH:MM 完成) + live floor (curF → finalF) + progress bar
 *      * Exact shiny fossil detection & claim-order awareness via PCC.underground.analyze()
 *  - Collapsible Daily Planner Inline Bar:
 *      * Consumes window.PCG_UG_DISPATCH.buildUgPlanSnapshot() & 'pcc-ug-plan-updated'
 *      * Goal / Precision / Friends controls + 生成规划 / 取消 + live progress bar
 *      * Recommended dispatch order (#1, #2...) + start floors + icon-only projected geodes/candy
 *      * Mega Stone readiness & conflict pills (click -> gems or team holder search)
 *  - Click-to-Interact Game Linkages:
 *      * Ready bay 一键领取 -> clicks native #ug-root [data-ug-take="<bay>"] and auto-confirms [data-ug-paid="<bay>"]
 *        (2-click guard if orderMatters); native #ug-root [data-ug-take] clicks also auto-confirm [data-ug-paid]
 *        when ugOneClickClaim !== false (even if pageEmbeds is off).
 *      * Ready bays 一键全收 -> sequentially claims all ready/recalled bays in claimOrder.takeOrder order.
 *      * Ready bay body -> smooth scroll & pulse-highlight native .ug-bay[data-bay]
 *      * Mining bay body -> clicks native .ug-scene[data-ug-follow="<bay>"] to open live viewer
 *      * Planned bay 上阵此洞 -> PCC.pilotSteps.actions(...).stageBay(row) under __PCC_MUTEX__
 *      * 仅上阵全部 / 一键按序出发 -> dispatches window 'pcg-ug-cmd' (PCG_UG_DISPATCH)
 *      * Mega conflict chip -> jumps to gems screen or team screen filtered to holder name
 *  - Respects PCG_QOL.getPref('pageEmbeds') !== false; cleanly unmounts with 0 timers/observers when off.
 */
/* global chrome */

(function (root) {
  "use strict";

  function readRuntimeId() {
    try {
      if (typeof chrome !== "undefined" && chrome && chrome.runtime && typeof chrome.runtime.id === "string" && chrome.runtime.id) {
        return chrome.runtime.id;
      }
    } catch {}
    return "";
  }

  const HAS_CHROME_ENV = typeof chrome !== "undefined";
  const INITIAL_RUNTIME_ID = readRuntimeId();

  function isContextInvalidated() {
    if (HAS_CHROME_ENV) {
      const curId = readRuntimeId();
      if (!curId) return true;
      if (INITIAL_RUNTIME_ID && curId !== INITIAL_RUNTIME_ID) return true;
    }
    return false;
  }

  // Abort immediately if running inside an already-invalidated extension world
  if (isContextInvalidated()) {
    return;
  }

  try {
    if (typeof root.__PCG_EMBED_UG_TEARDOWN__ === "function") {
      root.__PCG_EMBED_UG_TEARDOWN__();
    }
  } catch {}

  const HOST_ID = "pcg-embed-ug";
  const EMBED_ATTR = "data-pcg-embed";
  const EMBED_VAL = "ug";
  const GEN_ATTR = "data-pcg-ug-gen";
  const GEN_DATASET_KEY = "pcgUgGen";
  const MY_GEN = `ug_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const PAGE_STYLE_ID = "pcg-embed-ug-page-style";
  const UI_STATE_KEY = "pcg_ug_embed_ui_v2";
  const STAGE_MUTEX_OWNER = "ug-embed-stage";
  const STAGE_MUTEX_TTL_MS = 60000;
  const DEFAULT_STEP_MS = 2800;
  const UG_GUARD_EVERY = 10;
  const DEFAULT_MAX_FLOORS = 1000;

  function stampDocGen() {
    try {
      const de = document.documentElement;
      if (!de) return;
      if (de.dataset) de.dataset[GEN_DATASET_KEY] = MY_GEN;
      if (typeof de.setAttribute === "function" && de.getAttribute?.(GEN_ATTR) !== MY_GEN) {
        de.setAttribute(GEN_ATTR, MY_GEN);
      }
    } catch {}
  }

  function isSuperseded() {
    try {
      const de = document.documentElement;
      if (!de) return false;
      const dsVal = de.dataset && typeof de.dataset[GEN_DATASET_KEY] === "string" ? de.dataset[GEN_DATASET_KEY] : "";
      const attrVal = typeof de.getAttribute === "function" ? (de.getAttribute(GEN_ATTR) || "") : "";
      if (dsVal && dsVal !== MY_GEN) return true;
      if (attrVal && attrVal !== MY_GEN) return true;
    } catch {}
    return false;
  }

  // Stamp generation token immediately so any older isolated-world instance tears down at once
  stampDocGen();

  const UI_FONT_FAMILY =
    (root.PCG_QOL && root.PCG_QOL.UI_FONT_FAMILY) ||
    '"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';

  // ---------------------------------------------------------------------------
  // 1. Canonical Underground Metadata & 73 Bundled Icon Stems
  // ---------------------------------------------------------------------------
  const UG_GEODE_META = Object.freeze([
    { tier: 0, key: "common",   icon: "geode-common",    name: "普通晶洞", tone: "is-common" },
    { tier: 1, key: "uncommon", icon: "geode-uncommon",  name: "罕见晶洞", tone: "is-uncommon" },
    { tier: 2, key: "rare",     icon: "geode-rare",      name: "稀有晶洞", tone: "is-rare" },
    { tier: 3, key: "legend",   icon: "geode-legendary", name: "传说晶洞", tone: "is-legend" },
    { tier: 4, key: "supreme",  icon: "geode-mega",      name: "至尊晶洞", tone: "is-supreme" }
  ]);

  const UG_FOSSIL_META = Object.freeze({
    138: { icon: "helix-fossil", name: "菊石兽",   fossilName: "贝之化石" },
    140: { icon: "dome-fossil",  name: "化石盔",   fossilName: "甲壳化石" },
    142: { icon: "old-amber",    name: "化石翼龙", fossilName: "秘密琥珀" },
    345: { icon: "root-fossil",  name: "触手百合", fossilName: "根状化石" },
    347: { icon: "claw-fossil",  name: "太古羽虫", fossilName: "爪子化石" },
    408: { icon: "skull-fossil", name: "头盖龙",   fossilName: "头盖化石" },
    410: { icon: "armor-fossil", name: "盾甲龙",   fossilName: "盾甲化石" },
    564: { icon: "cover-fossil", name: "原盖海龟", fossilName: "背盖化石" },
    566: { icon: "plume-fossil", name: "始祖小鸟", fossilName: "羽毛化石" },
    696: { icon: "jaw-fossil",   name: "宝宝暴龙", fossilName: "颚之化石" },
    698: { icon: "sail-fossil",  name: "冰雪龙",   fossilName: "鳍之化石" }
  });

  const UG_PLATE_NAME_ZH = Object.freeze({
    fire: "火球石板", water: "水滴石板", electric: "雷电石板", grass: "碧绿石板",
    ice: "冰柱石板", fighting: "拳头石板", poison: "剧毒石板", ground: "大地石板",
    flying: "蓝天石板", psychic: "神奇石板", bug: "玉虫石板", rock: "岩石石板",
    ghost: "妖怪石板", dragon: "龙之石板", dark: "恶颜石板", steel: "钢铁石板",
    fairy: "妖精石板"
  });

  const UG_ITEM_ORDER = Object.freeze([
    "rare-candy", "exp-candy-big", "exp-candy-xl", "exp-candy-m", "exp-candy-s",
    "fire-stone", "water-stone", "thunder-stone", "leaf-stone", "moon-stone",
    "sun-stone", "shiny-stone", "dusk-stone", "dawn-stone", "ice-stone",
    "kings-rock", "metal-coat", "dragon-scale", "prism-scale", "deep-sea-tooth", "deep-sea-scale",
    "oval-stone", "protector", "electirizer", "magmarizer", "reaper-cloth", "razor-claw", "razor-fang",
    "starf-berry", "golden-razz-berry", "enigma-berry", "lansat-berry",
    "pinap-berry", "nanab-berry", "bluk-berry", "cheri-berry"
  ]);
  const UG_ITEM_RANK = new Map(UG_ITEM_ORDER.map((id, idx) => [id, idx]));

  const UG_ITEM_NAME_ZH = Object.freeze({
    "geode-common": "普通晶洞", "geode-uncommon": "罕见晶洞", "geode-rare": "稀有晶洞",
    "geode-legendary": "传说晶洞", "geode-mega": "至尊晶洞", "event-shard": "活动碎片",
    "rare-candy": "神奇糖果", "exp-candy-big": "特大经验糖果", "exp-candy-xl": "经验糖果 XL",
    "exp-candy-m": "经验糖果 M", "exp-candy-s": "经验糖果 S",
    "fire-stone": "火之石", "water-stone": "水之石", "thunder-stone": "雷之石",
    "leaf-stone": "叶之石", "moon-stone": "月之石", "sun-stone": "日之石",
    "shiny-stone": "光之石", "dusk-stone": "暗之石", "dawn-stone": "觉醒之石", "ice-stone": "冰之石",
    "kings-rock": "王者之证", "metal-coat": "金属膜", "dragon-scale": "龙之鳞片",
    "prism-scale": "美丽鳞片", "deep-sea-tooth": "深海之牙", "deep-sea-scale": "深海鳞片",
    "oval-stone": "浑圆之石", "protector": "护具", "electirizer": "电力增幅器",
    "magmarizer": "熔岩增幅器", "reaper-cloth": "灵界之布", "razor-claw": "锐利之爪",
    "razor-fang": "锐利之牙",
    "cheri-berry": "樱子果", "pinap-berry": "凰梨果", "lansat-berry": "兰萨果",
    "golden-razz-berry": "金色蔓莓果", "nanab-berry": "蕉香果", "enigma-berry": "谜芝果",
    "bluk-berry": "墨莓果", "starf-berry": "星桃果",
    "aerodactylite": "化石翼龙进化石", "sablenite": "勾魂眼进化石", "steelixite": "大钢蛇进化石"
  });

  const UG_BUNDLED_ICONS = new Set([
    ...UG_GEODE_META.map((g) => g.icon),
    "event-shard",
    ...Object.values(UG_FOSSIL_META).map((f) => f.icon),
    ...UG_ITEM_ORDER,
    ...Object.keys(UG_PLATE_NAME_ZH).map((t) => `plate-${t}`),
    "aerodactylite", "sablenite", "steelixite"
  ]);

  const UG_THEME_META = Object.freeze({
    flooded:   { label: "洪泛", tone: "cobalt" },
    volcanic:  { label: "火山", tone: "red" },
    crystal:   { label: "结晶", tone: "purple" },
    shadowy:   { label: "幽暗", tone: "slate" },
    dark:      { label: "幽暗", tone: "slate" },
    ancient:   { label: "远古", tone: "gold" },
    tunnels:   { label: "隧道", tone: "teal" },
    lush: { label: "繁茂", tone: "teal" },
    industrial: { label: "工业", tone: "teal" },
    frozen: { label: "冰封", tone: "teal" },
    ossuary: { label: "骸骨", tone: "teal" },
    hideout: { label: "巢穴", tone: "teal" },
    meteor: { label: "陨石", tone: "teal" },
    galleries: { label: "隧道", tone: "teal" }
  });

  const UG_GOAL_OPTIONS = Object.freeze([
    { key: "legend",   label: "传说晶洞优先" },
    { key: "supreme",  label: "至尊晶洞优先" },
    { key: "high81",   label: "传说＋至尊合计" },
    { key: "rare",     label: "稀有晶洞优先" },
    { key: "balanced", label: "综合收益" },
    { key: "candy",    label: "神奇糖果优先" }
  ]);

  const UG_PRECISION_OPTIONS = Object.freeze([
    { key: "standard", label: "标准（完整顺序优化 · 推荐）" },
    { key: "fast",     label: "极速（跳过顺序精排）" },
    { key: "precise",  label: "精算（192次抽样复核）" }
  ]);
  const UG_PRECISION_SET = new Set(UG_PRECISION_OPTIONS.map((o) => o.key));

  // ---------------------------------------------------------------------------
  // 2. Styles (Dark-First Native Aesthetic + :host([data-light]) Light Mode)
  // ---------------------------------------------------------------------------
  const PAGE_PULSE_CSS = `
@keyframes pcg-ug-bay-pulse {
  0% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.85), 0 0 18px rgba(250, 204, 21, 0.55); }
  55% { box-shadow: 0 0 0 6px rgba(250, 204, 21, 0.32), 0 0 24px rgba(250, 204, 21, 0.45); }
  100% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0); }
}
.ug-bay.pcg-ug-pulse-ring {
  outline: 2.5px solid #facc15 !important;
  outline-offset: 2px;
  animation: pcg-ug-bay-pulse 1.5s ease-out 1;
}
#pcg-ug-claim-toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  z-index: 2147483645;
  max-width: min(460px, calc(100vw - 24px));
  padding: 8px 16px;
  border-radius: 999px;
  background: rgba(17, 24, 39, 0.95);
  border: 1px solid rgba(250, 204, 21, 0.55);
  color: #fef3c7;
  font-family: ${UI_FONT_FAMILY};
  font-size: 13px;
  font-weight: 700;
  line-height: 1.35;
  box-shadow: 0 10px 26px rgba(2, 6, 23, 0.45);
  pointer-events: none;
  text-align: center;
}
:root[data-theme="light"] #pcg-ug-claim-toast {
  background: rgba(255, 255, 255, 0.97);
  border-color: rgba(180, 83, 9, 0.45);
  color: #92400e;
  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.12);
}
`;

  const SHADOW_CSS = `
:host {
  all: initial;
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  margin: 0 0 12px 0;
  font-family: ${UI_FONT_FAMILY};
  color-scheme: dark;
  --bg: rgba(20, 25, 39, 0.94);
  --bg-card: rgba(29, 36, 56, 0.92);
  --bg-subtle: rgba(255, 255, 255, 0.045);
  --bg-tile: rgba(15, 20, 33, 0.84);
  --border: rgba(148, 163, 184, 0.22);
  --border-strong: rgba(148, 163, 184, 0.38);
  --ink: #f1f5f9;
  --muted: #94a3b8;
  --soft: #cbd5e1;
  --shadow: 0 10px 26px rgba(0, 0, 0, 0.34), 0 2px 6px rgba(0, 0, 0, 0.22);
  --gold: #facc15;
  --gold-bg: rgba(250, 204, 21, 0.14);
  --gold-bd: rgba(250, 204, 21, 0.45);
  --teal: #34d399;
  --teal-bg: rgba(52, 211, 153, 0.14);
  --teal-bd: rgba(52, 211, 153, 0.42);
  --cobalt: #60a5fa;
  --cobalt-bg: rgba(96, 165, 250, 0.14);
  --cobalt-bd: rgba(96, 165, 250, 0.42);
  --purple: #c084fc;
  --purple-bg: rgba(192, 132, 252, 0.15);
  --purple-bd: rgba(192, 132, 252, 0.42);
  --red: #f87171;
  --red-bg: rgba(248, 113, 113, 0.14);
  --red-bd: rgba(248, 113, 113, 0.44);
  --btn-bg: rgba(148, 163, 184, 0.14);
  --btn-hover: rgba(148, 163, 184, 0.24);
  --primary-bg: #2563eb;
  --primary-hover: #1d4ed8;
  --ok-bg: #15803d;
  --ok-hover: #166534;
  --danger-bg: #dc2626;
  --danger-hover: #b91c1c;
}
:host([data-light]) {
  color-scheme: light;
  --bg: rgba(255, 255, 255, 0.96);
  --bg-card: #fafbfd;
  --bg-subtle: #f1f5f9;
  --bg-tile: #ffffff;
  --border: #e1e7f0;
  --border-strong: #cbd5e1;
  --ink: #161e2e;
  --muted: #64748b;
  --soft: #334155;
  --shadow: 0 10px 26px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(15, 23, 42, 0.04);
  --gold: #b45309;
  --gold-bg: rgba(180, 83, 9, 0.11);
  --gold-bd: rgba(180, 83, 9, 0.36);
  --teal: #15803d;
  --teal-bg: rgba(21, 128, 61, 0.1);
  --teal-bd: rgba(21, 128, 61, 0.35);
  --cobalt: #1d4ed8;
  --cobalt-bg: rgba(37, 99, 235, 0.1);
  --cobalt-bd: rgba(37, 99, 235, 0.34);
  --purple: #6d28d9;
  --purple-bg: rgba(109, 40, 217, 0.1);
  --purple-bd: rgba(109, 40, 217, 0.32);
  --red: #d94834;
  --red-bg: rgba(217, 72, 52, 0.1);
  --red-bd: rgba(217, 72, 52, 0.36);
  --btn-bg: #f1f4f8;
  --btn-hover: #e2e8f0;
}
:host([hidden]), [hidden] { display: none !important; }
*, *::before, *::after { box-sizing: border-box; }
.num { font-variant-numeric: tabular-nums; }

.ug-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  max-width: 100%;
  color: var(--ink);
  font-size: 13.5px;
  line-height: 1.45;
}
.panel {
  border-radius: 14px;
  background: var(--bg);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  backdrop-filter: blur(10px);
  overflow: hidden;
  min-width: 0;
  max-width: 100%;
}
.panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-subtle);
  cursor: pointer;
  user-select: none;
  transition: background .14s;
}
.panel-head:hover { background: var(--btn-bg); }
.panel.is-collapsed .panel-head { border-bottom-color: transparent; }
.head-left, .head-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  min-width: 0;
  max-width: 100%;
}
.panel-title {
  font-size: 15px;
  font-weight: 800;
  color: var(--ink);
  letter-spacing: -0.01em;
}
.panel-body {
  padding: 12px 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.panel.is-collapsed .panel-body { display: none; }

/* Pills & Chips */
.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.3;
  border: 1px solid var(--border);
  background: var(--bg-subtle);
  color: var(--soft);
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.chip.is-teal { color: var(--teal); background: var(--teal-bg); border-color: var(--teal-bd); }
.chip.is-cobalt { color: var(--cobalt); background: var(--cobalt-bg); border-color: var(--cobalt-bd); }
.chip.is-gold { color: var(--gold); background: var(--gold-bg); border-color: var(--gold-bd); }
.chip.is-purple { color: var(--purple); background: var(--purple-bg); border-color: var(--purple-bd); }
.chip.is-red { color: var(--red); background: var(--red-bg); border-color: var(--red-bd); }
.chip.is-btn { cursor: pointer; transition: filter .15s, transform .1s; }
.chip.is-btn:hover { filter: brightness(1.12); transform: translateY(-0.5px); }

/* Buttons & Controls */
.btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 30px;
  padding: 4px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--btn-bg);
  color: var(--ink);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.25;
  cursor: pointer;
  white-space: nowrap;
  transition: background .14s, border-color .14s, opacity .14s;
}
.btn:hover:not(:disabled) { background: var(--btn-hover); }
.btn:disabled { opacity: 0.45; cursor: not-allowed; }
.btn.is-primary { background: var(--primary-bg); border-color: var(--primary-bg); color: #ffffff; }
.btn.is-primary:hover:not(:disabled) { background: var(--primary-hover); border-color: var(--primary-hover); }
.btn.is-ok { background: var(--ok-bg); border-color: var(--ok-bg); color: #ffffff; }
.btn.is-ok:hover:not(:disabled) { background: var(--ok-hover); border-color: var(--ok-hover); }
.btn.is-gold { background: var(--gold-bg); border-color: var(--gold-bd); color: var(--gold); }
.btn.is-gold:hover:not(:disabled) { filter: brightness(1.1); }
.btn.is-danger { background: var(--red-bg); border-color: var(--red-bd); color: var(--red); }
.btn.is-danger:hover:not(:disabled) { background: var(--danger-bg); border-color: var(--danger-bg); color: #ffffff; }
.btn.is-xs { min-height: 28px; padding: 3px 10px; font-size: 12.5px; border-radius: 7px; }

.sel {
  min-height: 30px;
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--bg-tile);
  color: var(--ink);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  outline: none;
  cursor: pointer;
  max-width: 100%;
}
.sel option {
  background: #141927;
  color: #f1f5f9;
}
:host([data-light]) .sel option {
  background: #ffffff;
  color: #161e2e;
}
.seg {
  display: inline-flex;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  overflow: hidden;
  background: var(--bg-tile);
}
.seg button {
  appearance: none;
  border: 0;
  border-right: 1px solid var(--border);
  background: transparent;
  color: var(--muted);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  padding: 4px 10px;
  min-height: 28px;
  cursor: pointer;
}
.seg button:last-child { border-right: 0; }
.seg button.on { background: var(--primary-bg); color: #ffffff; }
.seg button:disabled { opacity: 0.45; cursor: not-allowed; }
.chk-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--bg-tile);
  color: var(--soft);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  user-select: none;
}
.chk-pill input { margin: 0; accent-color: #2563eb; cursor: pointer; }

/* Live Bays Grid */
.live-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr));
  gap: 10px;
}
.live-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  cursor: pointer;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  transition: border-color .15s, transform .12s, box-shadow .15s;
}
.live-card:hover {
  border-color: var(--border-strong);
  transform: translateY(-1px);
}
.live-card.is-ready { border-color: var(--teal-bd); box-shadow: inset 0 0 0 1px var(--teal-bg); }
.live-card.is-recalled { border-color: var(--gold-bd); }
.live-card.has-shiny { border-color: var(--gold-bd); box-shadow: 0 0 14px rgba(250, 204, 21, 0.14); }
.card-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.card-top-l {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.bay-badge {
  font-size: 12.5px;
  font-weight: 800;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--cobalt-bg);
  color: var(--cobalt);
  border: 1px solid var(--cobalt-bd);
}
.floor-pill {
  font-size: 13px;
  font-weight: 800;
  color: var(--ink);
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  white-space: nowrap;
}
.eta-box {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 7px 9px;
  border-radius: 9px;
  background: var(--bg-subtle);
  border: 1px solid var(--border);
}
.eta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 8px;
  font-size: 13px;
}
.eta-rem { font-weight: 800; color: var(--ink); }
.eta-clock { font-weight: 700; color: var(--cobalt); }
.eta-dur { color: var(--muted); margin-left: auto; font-size: 12px; }
.prog-row {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--muted);
}
.prog-track {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.2);
  overflow: hidden;
}
.prog-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #3b82f6, #34d399);
  transition: width .3s ease;
}
.live-card.is-ready .prog-fill { background: linear-gradient(90deg, #16a34a, #34d399); }
.meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 12.5px;
  color: var(--muted);
}
.team-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.mon-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px 2px 4px;
  border-radius: 7px;
  background: var(--bg-tile);
  border: 1px solid var(--border);
  font-size: 12.5px;
  color: var(--soft);
  max-width: 100%;
}
.mon-chip.is-shiny { border-color: var(--gold-bd); color: var(--gold); }
.mon-chip.is-mega { border-color: var(--purple-bd); }
.mon-chip img { width: 22px; height: 22px; object-fit: contain; image-rendering: pixelated; flex: none; }
.mon-chip b { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 96px; }
.mon-chip small { font-size: 12px; color: var(--muted); }

/* STRICT ICON + COUNT ONLY REWARD WALL */
.loot-wall {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}
.loot-tile {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 6px 3px 4px;
  border-radius: 7px;
  background: var(--bg-tile);
  border: 1px solid var(--border);
  cursor: default;
}
.loot-tile.is-supreme { border-color: var(--red-bd); background: var(--red-bg); }
.loot-tile.is-legend { border-color: var(--gold-bd); background: var(--gold-bg); }
.loot-tile.is-rare { border-color: var(--purple-bd); background: var(--purple-bg); }
.loot-tile.is-uncommon { border-color: var(--cobalt-bd); background: var(--cobalt-bg); }
.loot-tile.is-plate { border-color: var(--teal-bd); background: var(--teal-bg); }
.loot-tile.is-candy { border-color: var(--purple-bd); background: var(--purple-bg); }
.loot-tile.is-shiny-fossil {
  border-color: var(--gold);
  background: var(--gold-bg);
  box-shadow: 0 0 8px rgba(250, 204, 21, 0.35);
}
.loot-img {
  width: 22px;
  height: 22px;
  object-fit: contain;
  image-rendering: pixelated;
  display: block;
  flex: none;
}
.loot-cnt {
  font-size: 12px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1;
}
.loot-star {
  position: absolute;
  top: -5px;
  right: -4px;
  font-size: 12px;
  line-height: 1;
  color: #facc15;
  text-shadow: 0 0 3px #000;
  pointer-events: none;
}
.card-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: auto;
  padding-top: 6px;
  border-top: 1px dashed var(--border);
}
.card-hint { font-size: 12.5px; color: var(--muted); }

/* Planner Inline Bar */
.ctrl-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.plan-prog {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 11px;
  border-radius: 9px;
  background: var(--cobalt-bg);
  border: 1px solid var(--cobalt-bd);
}
.plan-prog-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  color: var(--cobalt);
}
.plan-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 11px;
  border-radius: 10px;
  background: var(--bg-subtle);
  border: 1px solid var(--border);
}
.plan-summary-main {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  flex: 1 1 auto;
}
.plan-summary-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.plan-slots {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 10px;
}
.plan-card {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 12px;
  border-radius: 11px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  cursor: pointer;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  transition: border-color .14s, transform .12s;
}
.plan-card:hover { border-color: var(--cobalt-bd); transform: translateY(-1px); }
.order-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 22px;
  padding: 0 6px;
  border-radius: 6px;
  background: #2563eb;
  color: #ffffff;
  font-size: 12.5px;
  font-weight: 800;
}
.banner {
  padding: 8px 11px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 600;
  border: 1px solid var(--border);
  background: var(--bg-subtle);
  color: var(--soft);
}
.banner.is-warn { color: var(--gold); background: var(--gold-bg); border-color: var(--gold-bd); }
.banner.is-err { color: var(--red); background: var(--red-bg); border-color: var(--red-bd); }
.banner.is-ok { color: var(--teal); background: var(--teal-bg); border-color: var(--teal-bd); }
.warn-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
}
.warn-strip-text {
  flex: 1 1 220px;
  min-width: 0;
  line-height: 1.4;
}
.order-strip {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 11px;
  border-radius: 10px;
  background: var(--bg-subtle);
  border: 1px solid var(--border);
}
.order-seq-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.order-seq-steps {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
  font-weight: 700;
  color: var(--ink);
}
.order-step-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--bg-tile);
  border: 1px solid var(--border);
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
}
.order-arrow {
  color: var(--muted);
  font-size: 12.5px;
  font-weight: 700;
}
.order-compare {
  border-top: 1px dashed var(--border);
  padding-top: 6px;
}
.order-compare-sum {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 8px;
  cursor: pointer;
  list-style: none;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--teal);
  user-select: none;
}
.order-compare-sum::-webkit-details-marker { display: none; }
.order-compare-toggle {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}
.order-compare-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 6px;
}
.order-compare-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 8px;
  padding: 5px 8px;
  border-radius: 7px;
  background: var(--bg-tile);
  border: 1px solid var(--border);
  font-size: 12.5px;
  color: var(--soft);
}
.order-compare-row.is-best {
  border-color: var(--teal-bd);
  background: var(--teal-bg);
  color: var(--ink);
  font-weight: 700;
}
.order-compare-metrics {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--muted);
}
.order-compare-row.is-best .order-compare-metrics {
  color: var(--teal);
}
.run-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--teal-bg);
  color: var(--teal);
  border: 1px solid var(--teal-bd);
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}
.conflict-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.conflict-list .chip {
  white-space: normal;
  text-align: left;
  overflow-wrap: anywhere;
  max-width: 100%;
}
.empty-note { font-size: 13px; color: var(--muted); padding: 2px 0; }
@media (max-width: 640px) {
  .live-grid, .plan-slots { grid-template-columns: minmax(0, 1fr); }
}
`;

  // ---------------------------------------------------------------------------
  // 3. State & Helpers
  // ---------------------------------------------------------------------------
  let isDestroyed = false;
  let enabled = true;
  let oneClickClaimEnabled = true;
  let nativeTakeListenerBound = false;
  let hostEl = null;
  let shadow = null;
  let rootEl = null;
  let ugRootEl = null;
  let screenEl = null;
  let observedScreenEl = null;
  let bootObs = null;
  let screenObs = null;
  let themeObs = null;
  let paidObs = null;
  let paidObsRoot = null;
  let tickTimer = 0;
  let pulseTimer = 0;
  let paidScanTimer = 0;
  let claimToastTimer = 0;
  let unsubPrefs = null;
  let lastRenderSig = "";
  let lastRawSave = "";
  let stagingBay = null;
  let stagingAll = false;
  let claimingAll = false;
  let embedStagingCount = 0;
  let inlineNotice = null; // { kind, text, until }
  let pendingOrderConfirm = null; // { bay, until }
  const CLAIM_TOAST_ID = "pcg-ug-claim-toast";
  const PAID_ARM_TTL_MS = 5000;
  const PAID_MIN_SETTLE_MS = 65;
  const pendingPaidBays = new Map(); // bay -> { armedAt, deadline, source }
  const lastPaidHighlights = new Map(); // bay -> { items, at }

  function pushEmbedStagingFlag() {
    embedStagingCount++;
    root.PCG_EMBED_UG_STAGING = embedStagingCount > 0;
  }

  function popEmbedStagingFlag() {
    embedStagingCount = Math.max(0, embedStagingCount - 1);
    root.PCG_EMBED_UG_STAGING = embedStagingCount > 0;
  }

  function dedupeById(id, keepEl) {
    try {
      const nodes = document.querySelectorAll(`#${id}`);
      for (const n of nodes) {
        if (n !== keepEl && typeof n.remove === "function") n.remove();
      }
    } catch {}
  }

  function purgeDuplicateHosts(keepEl) {
    const found = [];
    try {
      const byId = document.querySelectorAll(`#${HOST_ID}`);
      for (const n of byId) found.push(n);
    } catch {}
    try {
      const byAttr = document.querySelectorAll(`[${EMBED_ATTR}="${EMBED_VAL}"]`);
      for (const n of byAttr) found.push(n);
    } catch {}
    const seen = new Set();
    for (const n of found) {
      if (!n || seen.has(n)) continue;
      seen.add(n);
      if (n !== keepEl && typeof n.remove === "function") {
        n.remove();
      }
    }
  }

  function checkAlive() {
    if (isDestroyed) return false;
    const superseded = isSuperseded();
    if (superseded || isContextInvalidated()) {
      teardown({ superseded });
      return false;
    }
    return true;
  }

  function isLightTheme() {
    const el = document.documentElement;
    if (!el) return false;
    if (el.dataset && typeof el.dataset.theme === "string") {
      return el.dataset.theme === "light";
    }
    return typeof el.getAttribute === "function" && el.getAttribute("data-theme") === "light";
  }

  const uiState = loadUiState();

  function loadUiState() {
    try {
      const raw = root.localStorage?.getItem?.(UI_STATE_KEY);
      if (!raw) return { liveFolded: true, planFolded: true };
      const parsed = JSON.parse(raw);
      return {
        liveFolded: typeof parsed?.liveFolded === "boolean" ? parsed.liveFolded : true,
        planFolded: typeof parsed?.planFolded === "boolean" ? parsed.planFolded : true
      };
    } catch {
      return { liveFolded: true, planFolded: true };
    }
  }

  function saveUiState() {
    try {
      root.localStorage?.setItem?.(UI_STATE_KEY, JSON.stringify(uiState));
    } catch {}
  }

  function getQol() {
    return root.PCG_QOL || null;
  }

  function getPCC() {
    return root.PCC || null;
  }

  function getNowMs() {
    const P = getPCC();
    if (P && typeof P.now === "function") return P.now();
    return Date.now();
  }

  function getStepMs() {
    const step = Number(getPCC()?.data?.under?.stepMs);
    return Number.isFinite(step) && step > 0 ? step : DEFAULT_STEP_MS;
  }

  function getMaxFloors() {
    const mf = Number(getPCC()?.data?.under?.floors);
    return Number.isFinite(mf) && mf > 0 ? mf : DEFAULT_MAX_FLOORS;
  }

  function escHtml(raw) {
    const q = getQol();
    if (q && typeof q.escHtml === "function") return q.escHtml(raw);
    return String(raw == null ? "" : raw)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isValidNum(v) {
    return v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
  }

  function fmtInt(n) {
    return Math.round(Number(n) || 0).toLocaleString("en-US");
  }

  function fmtPlanNum(v) {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return "0";
    if (Math.abs(n - Math.round(n)) < 0.05) return String(Math.round(n));
    return n.toFixed(1);
  }

  function fmtDeltaNum(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return "0";
    if (Math.abs(n - Math.round(n)) < 0.05) return String(Math.round(n));
    return n.toFixed(1);
  }

  function fmtSignedDelta(v) {
    const n = Number(v);
    if (!Number.isFinite(n) || Math.abs(n) < 0.05) return "0";
    return `${n > 0 ? "+" : "-"}${fmtDeltaNum(Math.abs(n))}`;
  }

  function formatDuration(ms) {
    if (!isValidNum(ms) || Number(ms) <= 0) return "0m";
    const rawMs = Number(ms);
    if (rawMs < 60000) return `${Math.max(1, Math.ceil(rawMs / 1000))}s`;
    const totalMin = Math.ceil(rawMs / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
    return `${m}m`;
  }

  function formatEtaClock(endMs, nowMs) {
    if (!isValidNum(endMs) || Number(endMs) <= 0) return "";
    const endD = new Date(Number(endMs));
    const nowD = new Date(isValidNum(nowMs) ? Number(nowMs) : Date.now());
    const endDay = new Date(endD.getFullYear(), endD.getMonth(), endD.getDate()).getTime();
    const nowDay = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()).getTime();
    const dayDiff = Math.round((endDay - nowDay) / 86400000);
    const hh = String(endD.getHours()).padStart(2, "0");
    const mm = String(endD.getMinutes()).padStart(2, "0");
    if (dayDiff === 0) return `${hh}:${mm}`;
    if (dayDiff === 1) return `明日 ${hh}:${mm}`;
    return `${String(endD.getMonth() + 1).padStart(2, "0")}/${String(endD.getDate()).padStart(2, "0")} ${hh}:${mm}`;
  }

  function resolveUgIconUrl(iconId) {
    const key = String(iconId || "").trim().toLowerCase();
    if (!key) return "";
    if (
      UG_BUNDLED_ICONS.has(key) &&
      typeof chrome !== "undefined" &&
      chrome.runtime &&
      typeof chrome.runtime.getURL === "function"
    ) {
      return chrome.runtime.getURL(`companion/icons/ug/${key}.png`);
    }
    const P = getPCC();
    if (P && P.ui && typeof P.ui.itemSprite === "function") {
      return P.ui.itemSprite(key);
    }
    return `assets/items/${encodeURIComponent(key)}.png`;
  }

  function resolveMonSpriteUrl(id, shiny) {
    const P = getPCC();
    if (P && P.ui && typeof P.ui.sprite === "function") {
      return P.ui.sprite(id, Boolean(shiny));
    }
    return `assets/pokemon/${shiny ? "shiny/" : ""}${encodeURIComponent(String(id))}.png`;
  }

  function resolveSpeciesName(id) {
    const n = Number(id);
    const P = getPCC();
    let dexFallback = "";
    if (P && P.dex && typeof P.dex.name === "function" && Number.isFinite(n) && n > 0) {
      const name = P.dex.name(n);
      if (name && name !== `#${n}` && name !== String(n)) {
        if (typeof P.dex.has !== "function" || P.dex.has(n)) return name;
        dexFallback = name;
      }
    }
    if (Number.isFinite(n) && n > 0 && root.MegaDexOverlay && typeof root.MegaDexOverlay.speciesName === "function") {
      const overlayName = root.MegaDexOverlay.speciesName(n);
      if (overlayName && overlayName !== `#${n}` && overlayName !== String(n)) return overlayName;
    }
    if (dexFallback) return dexFallback;
    if (UG_FOSSIL_META[n]) return UG_FOSSIL_META[n].name;
    return Number.isFinite(n) && n > 0 ? `#${n}` : "宝可梦";
  }

  function readLiveSave() {
    try {
      const P = getPCC();
      if (P && P.save && typeof P.save.read === "function") {
        const s = P.save.read();
        if (s) return s;
      }
    } catch {}
    try {
      const q = getQol();
      if (q && typeof q.readSave === "function") return q.readSave();
    } catch {}
    return null;
  }

  function readRawSave() {
    try {
      const q = getQol();
      if (q && typeof q.readRawSave === "function") return q.readRawSave();
    } catch {}
    try {
      return root.localStorage ? root.localStorage.getItem("gachamon-save-v1") || "" : "";
    } catch {
      return "";
    }
  }

  function setNotice(kind, text, ttlMs = 5500) {
    inlineNotice = { kind: kind || "info", text: String(text || ""), until: Date.now() + ttlMs };
    render(true);
  }

  // ---------------------------------------------------------------------------
  // 4. Exact Live Slot Reward & Floor Parser (Matches sidepanel.js + PCC.underground)
  // ---------------------------------------------------------------------------
  function extractOwnedPlates(save) {
    const raw = save?.under?.plates;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.map((x) => String(x || "").trim().toLowerCase()).filter(Boolean);
    if (typeof raw === "object") {
      return Object.keys(raw).filter((k) => Boolean(raw[k])).map((k) => String(k || "").trim().toLowerCase());
    }
    return [];
  }

  function computeLiveFloor(slot, nowMs) {
    const stepMs = getStepMs();
    const maxFloors = getMaxFloors();
    const res = slot && slot.res;
    const fromFloor = Math.max(1, Math.floor(Number(slot?.from) || 1));
    const startMs = Math.max(0, Number(slot?.start) || 0);
    const endMs = Math.max(0, Number(slot?.end) || 0);
    const recalledAt =
      typeof slot?.recalledAt === "number" && Number.isFinite(slot.recalledAt) && slot.recalledAt > 0
        ? slot.recalledAt
        : typeof slot?.recalled === "number" && Number.isFinite(slot.recalled) && slot.recalled > 0
        ? slot.recalled
        : null;
    const recalled = Boolean(slot?.recalled != null || recalledAt !== null);
    const refMs = recalledAt !== null ? recalledAt : nowMs;
    const doneByTime = endMs > 0 && refMs >= endMs;
    const done = recalled || doneByTime;

    if (!res || typeof res !== "object" || !Number.isFinite(Number(res.floors)) || !Array.isArray(res.loot)) {
      return {
        hasRes: false, fromFloor, startMs, endMs, recalled, recalledAt, refMs, doneByTime, done,
        currentFloor: fromFloor, finalFloor: null, effectiveFloor: null
      };
    }

    const finalFloor = Math.max(0, Math.min(maxFloors, Math.floor(Number(res.floors) || 0)));
    const at = Array.isArray(res.at) ? res.at : [];
    let currentFloor = 0;
    if (at.length > 0 && startMs > 0) {
      const step = (refMs - startMs) / stepMs;
      if (step < 0) {
        currentFloor = Math.min(finalFloor, Math.max(0, fromFloor - 1));
      } else {
        while (currentFloor < at.length && at[currentFloor] <= step) currentFloor++;
        currentFloor = done && !recalled ? finalFloor : Math.min(currentFloor, finalFloor);
      }
    } else {
      currentFloor = done ? finalFloor : Math.min(finalFloor, Math.max(0, fromFloor - 1));
    }
    const effectiveFloor = recalled ? currentFloor : finalFloor;
    return {
      hasRes: true, fromFloor, startMs, endMs, recalled, recalledAt, refMs, doneByTime, done,
      currentFloor, finalFloor, effectiveFloor
    };
  }

  function summarizeLiveSlot(slot, save, nowMs, pccRun) {
    if (!slot || typeof slot !== "object") return null;
    const stepMs = getStepMs();
    const maxFloors = getMaxFloors();
    const fl = computeLiveFloor(slot, nowMs);
    const bay = isValidNum(slot.bay) ? Math.trunc(Number(slot.bay)) : 0;
    const rawTheme = String(slot.theme || "").trim().toLowerCase();
    const themeMeta = UG_THEME_META[rawTheme] || { label: rawTheme || "未知", tone: "slate" };
    const status = fl.recalled ? "recalled" : fl.doneByTime ? "ready" : "mining";

    const res = slot.res;
    let totalMs = fl.endMs > fl.startMs ? fl.endMs - fl.startMs : 0;
    if (totalMs <= 0 && fl.hasRes && Number.isFinite(Number(res.end)) && Number(res.end) > 0) {
      totalMs = Math.round((Number(res.end) + 1) * stepMs);
    }
    const elapsedMs = fl.startMs > 0 ? Math.max(0, fl.refMs - fl.startMs) : 0;
    const remainingMs = fl.done ? 0 : fl.endMs > 0 ? Math.max(0, fl.endMs - nowMs) : 0;
    const progressPct = fl.done
      ? 100
      : totalMs > 0
      ? Math.max(0, Math.min(99, Math.round((elapsedMs / totalMs) * 100)))
      : 0;

    let durMs = 0;
    if (fl.recalled && fl.recalledAt && fl.startMs > 0) durMs = Math.max(60000, fl.recalledAt - fl.startMs);
    else if (fl.endMs > fl.startMs) durMs = fl.endMs - fl.startMs;
    else if (fl.hasRes && Number.isFinite(Number(res.end)) && Number(res.end) > 0) durMs = (Number(res.end) + 1) * stepMs;
    const durationMin = durMs > 0 ? Math.max(1, Math.round(durMs / 60000)) : null;

    const P = getPCC();
    const rawMons = Array.isArray(slot.mons) ? slot.mons : [];
    const team = rawMons.slice(0, 3).map((m) => {
      const id = Number(m?.id) || 0;
      return {
        id,
        name: resolveSpeciesName(id),
        level: isValidNum(m?.level) ? Math.max(1, Math.floor(Number(m.level))) : null,
        rank: isValidNum(m?.rank) ? Math.max(0, Math.floor(Number(m.rank))) : 0,
        shiny: Boolean(m?.shiny),
        isMega: Boolean(P?.dex?.isMega?.(id) || root.MegaDexOverlay?.isMegaId?.(id)),
        lent: m?.lent || null
      };
    });

    // Collect shiny fossil species IDs from PCC.underground.analyze()
    const shinyFossilIds = new Set();
    const shinyFossilList = Array.isArray(pccRun?.shinyFossils) ? pccRun.shinyFossils : [];
    for (const sf of shinyFossilList) {
      if (sf && Number.isInteger(sf.id)) shinyFossilIds.add(sf.id);
    }

    const out = {
      bay,
      bay1: bay + 1,
      slotId: String(slot.id == null ? slot.start : slot.id),
      rawTheme,
      themeLabel: themeMeta.label,
      themeTone: themeMeta.tone,
      fromFloor: fl.fromFloor,
      startMs: fl.startMs,
      endMs: fl.endMs,
      recalled: fl.recalled,
      done: fl.done,
      status,
      remainingMs,
      progressPct,
      durationMin,
      etaClock: fl.endMs > 0 ? formatEtaClock(fl.endMs, nowMs) : "",
      team,
      hasRes: fl.hasRes,
      currentFloor: fl.currentFloor,
      finalFloor: fl.finalFloor,
      effectiveFloor: fl.effectiveFloor,
      guards: 0,
      money: 0,
      directShards: 0,
      geodes: [0, 0, 0, 0, 0],
      newPlates: [],
      dupPlatesByTier: [0, 0, 0, 0, 0],
      fossils: [],
      sortedRawItems: [],
      shinyFossilList,
      lostLabel: "",
      lostFoeName: ""
    };

    if (!fl.hasRes) return out;

    const cap = Math.max(0, Math.min(fl.effectiveFloor, res.loot.length));
    let money = 0;
    let directShards = 0;
    const geodes = [0, 0, 0, 0, 0];
    const dupPlatesByTier = [0, 0, 0, 0, 0];
    const rawItems = {};
    const newPlates = [];
    const fossilMap = new Map();
    const seenPlates = new Set(extractOwnedPlates(save));

    for (let i = 0; i < cap; i++) {
      const floorNum = i + 1;
      if (floorNum < fl.fromFloor) continue;
      const entries = res.loot[i];
      if (!Array.isArray(entries)) continue;
      for (let j = 0; j < entries.length; j++) {
        const e = entries[j];
        if (!e || typeof e !== "object") continue;
        if (e.k === "money") {
          money += Math.max(0, Number(e.n) || 0);
        } else if (e.k === "shards") {
          directShards += Math.max(0, Number(e.n) || 0);
        } else if (e.k === "geode") {
          const tier = Math.max(0, Math.min(4, Math.floor(Number(e.t) || 0)));
          geodes[tier]++;
        } else if (e.k === "plate") {
          const pType = String(e.type || "").trim().toLowerCase();
          const pTier = Math.max(0, Math.min(4, Math.floor(Number(e.t) || 0)));
          if (!pType) continue;
          if (seenPlates.has(pType)) {
            geodes[pTier]++;
            dupPlatesByTier[pTier]++;
          } else {
            seenPlates.add(pType);
            newPlates.push({ floor: floorNum, type: pType, tier: pTier });
          }
        } else if (e.k === "fossil") {
          const fid = Number(e.id);
          if (Number.isInteger(fid) && fid > 0) {
            let agg = fossilMap.get(fid);
            if (!agg) {
              agg = { id: fid, count: 0, floors: [], hasShiny: shinyFossilIds.has(fid) };
              fossilMap.set(fid, agg);
            }
            agg.count++;
            agg.floors.push(floorNum);
          }
        } else if (e.k === "item") {
          const itemId = String(e.id || "").trim();
          if (itemId) rawItems[itemId] = (rawItems[itemId] || 0) + 1;
        }
      }
    }

    let guards = 0;
    if (cap === fl.finalFloor && Number.isFinite(Number(res.guards))) {
      guards = Math.max(0, Math.floor(Number(res.guards)));
    } else if (UG_GUARD_EVERY > 0 && cap >= fl.fromFloor) {
      const firstGuard = Math.ceil(fl.fromFloor / UG_GUARD_EVERY) * UG_GUARD_EVERY;
      if (firstGuard <= cap) guards = Math.floor((cap - firstGuard) / UG_GUARD_EVERY) + 1;
    }

    const lost = res.lost === "guard" || res.lost === "wild" ? res.lost : null;
    const lostFloor = lost ? fl.finalFloor + 1 : null;
    let lostFoeId = null;
    if (lost === "guard" && res.gfoes && typeof res.gfoes === "object") {
      const gid = Number(res.gfoes[lostFloor] ?? res.gfoes[String(lostFloor)]);
      if (Number.isInteger(gid) && gid > 0) lostFoeId = gid;
    } else if (lost === "wild" && Array.isArray(res.foes)) {
      const wid = Number(res.foes[fl.finalFloor]);
      if (Number.isInteger(wid) && wid > 0) lostFoeId = wid;
    }
    const lostFoeName = lostFoeId ? resolveSpeciesName(lostFoeId) : "";
    const lostLabel = fl.recalled
      ? "提前召回结算"
      : lost === "guard"
      ? `止步 ${lostFloor}F 守卫`
      : lost === "wild"
      ? `止步 ${lostFloor}F`
      : fl.finalFloor >= maxFloors
      ? `登顶 ${maxFloors}F`
      : `完成 ${fl.finalFloor}F`;

    out.guards = guards;
    out.money = Math.round(money);
    out.directShards = Math.round(directShards);
    out.geodes = geodes;
    out.newPlates = newPlates;
    out.dupPlatesByTier = dupPlatesByTier;
    out.fossils = Array.from(fossilMap.values()).sort((a, b) => Number(b.hasShiny) - Number(a.hasShiny) || b.count - a.count || a.id - b.id);
    out.sortedRawItems = Object.entries(rawItems)
      .filter(([, cnt]) => cnt > 0)
      .sort(([idA], [idB]) => {
        const rA = UG_ITEM_RANK.has(idA) ? UG_ITEM_RANK.get(idA) : 9999;
        const rB = UG_ITEM_RANK.has(idB) ? UG_ITEM_RANK.get(idB) : 9999;
        return rA - rB || idA.localeCompare(idB);
      })
      .map(([id, count]) => ({ id, count }));
    out.lostLabel = lostLabel;
    out.lostFoeName = lostFoeName;
    return out;
  }

  function renderIconTile(iconKey, countText, tooltip, toneCls, isShinyFossil) {
    const src = resolveUgIconUrl(iconKey);
    const cls = ["loot-tile", toneCls || "", isShinyFossil ? "is-shiny-fossil" : ""].filter(Boolean).join(" ");
    return `<span class="${cls}" title="${escHtml(tooltip)}"><img class="loot-img" src="${escHtml(src)}" alt="" loading="lazy"><b class="loot-cnt num">×${escHtml(countText)}</b>${isShinyFossil ? '<i class="loot-star" aria-hidden="true">★</i>' : ""}</span>`;
  }

  const LEGACY_UG_BERRIES = new Set([
    "starf-berry", "golden-razz-berry", "enigma-berry", "lansat-berry",
    "pinap-berry", "nanab-berry", "bluk-berry", "cheri-berry"
  ]);
  const UG_BAND8_FLOOR = 250;

  function renderBand8Chip(floorNum) {
    const f = Number(floorNum);
    if (!Number.isFinite(f) || f < UG_BAND8_FLOOR) return "";
    return `<span class="chip is-purple num" title="已达 F250+ 第 8 奖励档（至尊晶洞权重 0.45 / 守卫 0.57）">F250+ 8档</span>`;
  }

  function renderLiveRewardWall(info) {
    if (!info.hasRes) {
      return `<div class="empty-note">等待完整探险掉落数据…</div>`;
    }
    const tiles = [];

    // 1. New Arceus Plates
    for (const p of info.newPlates) {
      const pName = UG_PLATE_NAME_ZH[p.type] || `${p.type}石板`;
      tiles.push(renderIconTile(`plate-${p.type}`, "1", `${pName}（新石板 @${p.floor}F）`, "is-plate", false));
    }

    // 2. Geodes Tier 4 -> 0
    for (let tier = 4; tier >= 0; tier--) {
      const cnt = info.geodes[tier] || 0;
      if (cnt <= 0) continue;
      const gm = UG_GEODE_META[tier];
      const dupCnt = info.dupPlatesByTier[tier] || 0;
      const tip = dupCnt > 0 ? `${gm.name} ×${cnt}（含 ${dupCnt} 重复石板转化）` : `${gm.name} ×${cnt}`;
      tiles.push(renderIconTile(gm.icon, String(cnt), tip, gm.tone, false));
    }

    // 3. Direct event shards
    if (info.directShards > 0) {
      tiles.push(renderIconTile("event-shard", String(info.directShards), `${UG_ITEM_NAME_ZH["event-shard"]} ×${info.directShards}`, "", false));
    }

    // 4. Aggregated Fossils (with golden ★ highlight when predicted shiny!)
    for (const f of info.fossils) {
      const fm = UG_FOSSIL_META[f.id];
      const iconStem = fm ? fm.icon : "helix-fossil";
      const monName = fm ? fm.name : resolveSpeciesName(f.id);
      const floorsStr = f.floors.map((fl) => `@${fl}F`).join(", ");
      const tip = `${f.hasShiny ? "✨ 异色化石 · " : ""}${monName} ×${f.count} (${floorsStr})`;
      tiles.push(renderIconTile(iconStem, String(f.count), tip, "", f.hasShiny));
    }

    // 5. All concrete rawItems (v0.6.40 removed berries from UG loot; only render legacy berries if actually in this in-flight run)
    for (const it of info.sortedRawItems) {
      if (!(it.count > 0)) continue;
      const isLegacyBerry = LEGACY_UG_BERRIES.has(it.id);
      const nameCn = UG_ITEM_NAME_ZH[it.id] || it.id;
      const tone = it.id === "rare-candy" ? "is-candy" : "";
      const tip = isLegacyBerry ? `${nameCn} ×${it.count}（旧版在途掉落）` : `${nameCn} ×${it.count}`;
      tiles.push(renderIconTile(it.id, String(it.count), tip, tone, false));
    }

    return tiles.length > 0
      ? `<div class="loot-wall">${tiles.join("")}</div>`
      : `<div class="empty-note">本趟暂无掉落明细</div>`;
  }

  function renderPlanLootWall(geodesArr, candyCount) {
    const tiles = [];
    const arr = Array.isArray(geodesArr) ? geodesArr : [0, 0, 0, 0, 0];
    for (let tier = 4; tier >= 0; tier--) {
      const v = Number(arr[tier]) || 0;
      if (v <= 0) continue;
      const gm = UG_GEODE_META[tier];
      const cntTxt = fmtPlanNum(v);
      tiles.push(renderIconTile(gm.icon, cntTxt, `${gm.name} 预计 ×${cntTxt}`, gm.tone, false));
    }
    const cVal = Number(candyCount) || 0;
    if (cVal > 0) {
      const cntTxt = fmtPlanNum(cVal);
      tiles.push(renderIconTile("rare-candy", cntTxt, `神奇糖果 预计 ×${cntTxt}`, "is-candy", false));
    }
    return tiles.length > 0 ? `<div class="loot-wall">${tiles.join("")}</div>` : "";
  }

  // ---------------------------------------------------------------------------
  // 5. Native Game Click Linkages
  // ---------------------------------------------------------------------------
  function ensurePageStyle() {
    const existing = document.getElementById(PAGE_STYLE_ID);
    if (existing) {
      dedupeById(PAGE_STYLE_ID, existing);
      return;
    }
    const st = document.createElement("style");
    st.id = PAGE_STYLE_ID;
    st.setAttribute("data-pcg-own", "1");
    st.textContent = PAGE_PULSE_CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureExpTabVisible() {
    try {
      const ug = document.querySelector("#ug-root .ug");
      const expBtn = document.querySelector('#ug-root [data-ug-tab="exp"]');
      if (
        expBtn &&
        typeof expBtn.click === "function" &&
        ((ug && ug.dataset && ug.dataset.tab !== "exp") || !expBtn.classList?.contains("on"))
      ) {
        expBtn.click();
      }
    } catch {}
  }

  function findBenignOfflineRecapButton() {
    try {
      const dlg = document.querySelector(
        "#modal-root .dexcard-modal.oc-modal:not(.ug-back):not(.mon-modal):not(.up-modal):not(.dp-modal):not(.ev-modal):not(.dev-modal)"
      );
      if (!dlg) return null;
      const btns = Array.from(dlg.querySelectorAll(".modal-actions button"));
      if (btns.length !== 1) return null;
      const okBtn = btns[0];
      if (!okBtn || okBtn.disabled) return null;
      const isGold =
        Boolean(okBtn.classList && okBtn.classList.contains("gold") && !okBtn.classList.contains("danger")) ||
        Boolean(typeof okBtn.matches === "function" && okBtn.matches(".btn.gold:not(.danger), button.gold:not(.danger)"));
      if (!isGold) return null;
      if (dlg.querySelector(".rel-btn, .dc-candy, [data-price], .danger, input, select")) return null;
      return { dlg, okBtn };
    } catch {
      return null;
    }
  }

  function hasBlockingModal() {
    try {
      const P = getPCC();
      if (P && P.pilotSteps && typeof P.pilotSteps.modal === "function") {
        return Boolean(P.pilotSteps.modal());
      }
    } catch {}
    try {
      return Boolean(document.querySelector("#modal-root .modal, dialog[open]"));
    } catch {
      return false;
    }
  }

  async function dismissOfflineRecapSafe() {
    let dismissed = false;
    try {
      const P = getPCC();
      if (P && P.pilotSteps && typeof P.pilotSteps.dismissOfflineRecap === "function") {
        const res = await P.pilotSteps.dismissOfflineRecap();
        if (res) dismissed = true;
      }
    } catch {}

    const hit = findBenignOfflineRecapButton();
    if (hit && hit.okBtn && typeof hit.okBtn.click === "function") {
      try {
        hit.okBtn.click();
        dismissed = true;
      } catch {}
    }

    if (dismissed && hasBlockingModal()) {
      await new Promise((r) => root.setTimeout(r, 120));
    }
    return dismissed;
  }

  function queryNativeBay(bay) {
    return (
      document.querySelector(`#ug-root [data-ug-bays] .ug-bay[data-bay="${bay}"]`) ||
      document.querySelector(`#ug-root .ug-bay[data-bay="${bay}"]`)
    );
  }

  function isBigViewerOpenFor(bay) {
    try {
      const big = document.querySelector("#ug-root .ug-big[data-ug-big]");
      if (!big || big.hidden) return false;
      const innerBay = big.querySelector(".ug-bay[data-bay]");
      if (!innerBay) return true;
      const innerId = innerBay.dataset?.bay ?? innerBay.getAttribute?.("data-bay");
      return Number(innerId) === Number(bay);
    } catch {
      return false;
    }
  }

  function scrollAndPulseBay(bay) {
    ensureExpTabVisible();
    const bayEl = queryNativeBay(bay);
    if (!bayEl) return null;
    ensurePageStyle();
    if (typeof bayEl.scrollIntoView === "function") {
      bayEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    bayEl.classList.remove("pcg-ug-pulse-ring");
    void bayEl.offsetWidth;
    bayEl.classList.add("pcg-ug-pulse-ring");
    if (pulseTimer) root.clearTimeout(pulseTimer);
    pulseTimer = root.setTimeout(() => {
      pulseTimer = 0;
      bayEl.classList.remove("pcg-ug-pulse-ring");
    }, 1600);
    return bayEl;
  }

  async function clickFollowBay(bay) {
    await dismissOfflineRecapSafe();
    if (!checkAlive()) return false;
    ensureExpTabVisible();
    if (isBigViewerOpenFor(bay)) return true;

    const findScene = () => {
      const bayEl = queryNativeBay(bay);
      return (
        (bayEl && bayEl.querySelector(`.ug-scene[data-ug-follow="${bay}"]`)) ||
        document.querySelector(`#ug-root [data-ug-bays] .ug-bay[data-bay="${bay}"] .ug-scene[data-ug-follow="${bay}"]`) ||
        document.querySelector(`#ug-root .ug-bay[data-bay="${bay}"] .ug-scene[data-ug-follow="${bay}"]`)
      );
    };

    let scene = findScene();
    if (!scene) {
      await new Promise((r) => root.setTimeout(r, 80));
      if (!checkAlive()) return false;
      ensureExpTabVisible();
      scene = findScene();
    }
    if (!scene) {
      scrollAndPulseBay(bay);
      return false;
    }

    if (typeof scene.click === "function") {
      scene.click();
    }
    if (isBigViewerOpenFor(bay)) return true;

    if (typeof MouseEvent === "function" && typeof scene.dispatchEvent === "function") {
      const fresh = findScene() || scene;
      fresh.dispatchEvent(
        new MouseEvent("click", { view: root, bubbles: true, cancelable: true, composed: true, detail: 1 })
      );
    }
    if (isBigViewerOpenFor(bay)) return true;

    await new Promise((r) => root.setTimeout(r, 80));
    if (!checkAlive()) return false;
    if (isBigViewerOpenFor(bay)) return true;
    ensureExpTabVisible();
    const retryScene = findScene();
    if (retryScene && typeof retryScene.click === "function") {
      retryScene.click();
    }
    return isBigViewerOpenFor(bay);
  }

  function isVisibleControl(el) {
    if (!el || el.isConnected === false || el.disabled || el.hidden) return false;
    if (el.getAttribute?.("aria-hidden") === "true") return false;
    if (typeof el.getClientRects === "function" && el.getClientRects().length === 0) return false;
    return true;
  }

  function showHighlightToast(text, ttlMs = 4500) {
    if (!text) return;
    try {
      const body = document.body || document.documentElement;
      if (!body) return;
      ensurePageStyle();
      let el = document.getElementById(CLAIM_TOAST_ID);
      if (!el) {
        el = document.createElement("div");
        el.id = CLAIM_TOAST_ID;
        el.setAttribute("data-pcg-own", "1");
        body.appendChild(el);
      }
      el.textContent = String(text);
      el.hidden = false;
      if (claimToastTimer) root.clearTimeout(claimToastTimer);
      claimToastTimer = root.setTimeout(() => {
        claimToastTimer = 0;
        if (el) el.hidden = true;
      }, ttlMs);
    } catch {}
  }

  function extractPaidHighlights(bay) {
    const out = [];
    try {
      const bayEl = queryNativeBay(bay);
      const rc =
        (bayEl && bayEl.querySelector(".ug-rc")) ||
        document.querySelector(`#ug-root [data-ug-paid="${bay}"]`)?.closest?.(".ug-rc") ||
        null;
      if (!rc) return out;
      for (const note of rc.querySelectorAll(".ug-rc-n span")) {
        const txt = String(note?.textContent || "").trim();
        if (txt && !out.includes(txt)) out.push(txt);
      }
      for (const item of rc.querySelectorAll(".ug-rc-i.mon")) {
        const isShiny = Boolean(item.querySelector(".shiny-ico"));
        const isNew = Boolean(item.querySelector(".new"));
        if (!isShiny && !isNew) continue;
        const rawTitle = String(item.getAttribute?.("title") || "").trim();
        const name = rawTitle.split("·")[0].trim() || "化石宝可梦";
        const tag = isShiny ? (isNew ? `✨ NEW 异色 ${name}` : `✨ 异色 ${name}`) : `NEW ${name}`;
        out.push(tag);
      }
    } catch {}
    return out;
  }

  function stopPaidWatcher() {
    if (paidScanTimer) {
      root.clearTimeout(paidScanTimer);
      paidScanTimer = 0;
    }
    if (paidObs) {
      paidObs.disconnect();
      paidObs = null;
      paidObsRoot = null;
    }
  }

  function schedulePaidScan(delayMs) {
    if (paidScanTimer || pendingPaidBays.size === 0 || isDestroyed) return;
    paidScanTimer = root.setTimeout(() => {
      paidScanTimer = 0;
      flushPendingPaidBays();
    }, Math.max(16, Number(delayMs) || 40));
  }

  function ensurePaidObserver() {
    if (pendingPaidBays.size === 0 || typeof MutationObserver !== "function" || isDestroyed) return;
    const ugRoot = document.getElementById("ug-root");
    if (!ugRoot) return;
    if (paidObs && paidObsRoot === ugRoot) return;
    if (paidObs) paidObs.disconnect();
    paidObsRoot = ugRoot;
    paidObs = new MutationObserver(() => {
      if (!checkAlive()) return;
      if (pendingPaidBays.size === 0) {
        stopPaidWatcher();
        return;
      }
      schedulePaidScan(25);
    });
    paidObs.observe(ugRoot, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["disabled", "hidden"]
    });
  }

  function flushPendingPaidBays() {
    if (!checkAlive() || pendingPaidBays.size === 0) {
      stopPaidWatcher();
      return;
    }
    const q = getQol();
    if (q?.getPrefs?.()?.globalPause || q?.isPilotBusy?.()) {
      pendingPaidBays.clear();
      stopPaidWatcher();
      return;
    }
    const now = Date.now();
    let nextDelay = 0;
    let confirmedAny = false;
    const modalOpen = hasBlockingModal();

    for (const [bay, entry] of [...pendingPaidBays.entries()]) {
      if (!entry || now >= entry.deadline) {
        pendingPaidBays.delete(bay);
        continue;
      }
      if (entry.source === "native" && !oneClickClaimEnabled) {
        pendingPaidBays.delete(bay);
        continue;
      }
      const paidBtn = document.querySelector(`#ug-root [data-ug-paid="${bay}"]`);
      if (paidBtn) {
        const waitLeft = PAID_MIN_SETTLE_MS - (now - entry.armedAt);
        if (waitLeft > 0) {
          nextDelay = nextDelay ? Math.min(nextDelay, waitLeft) : waitLeft;
          continue;
        }
        if (modalOpen || !isVisibleControl(paidBtn)) {
          nextDelay = nextDelay ? Math.min(nextDelay, 120) : 120;
          continue;
        }
        const highlights = extractPaidHighlights(bay);
        lastPaidHighlights.set(bay, { items: highlights, at: now });
        pendingPaidBays.delete(bay);
        try {
          paidBtn.click();
          confirmedAny = true;
        } catch {}
        if (entry.source === "native" && highlights.length > 0) {
          const msg = `✨ 第 ${bay + 1} 洞已收获：${highlights.join(" · ")}`;
          if (enabled && hostEl?.isConnected && !uiState.liveFolded) {
            setNotice("ok", msg, 5500);
          } else {
            showHighlightToast(msg, 5500);
          }
        }
        continue;
      }
      const hasSlot = Boolean(document.querySelector(`#ug-root [data-ug-slot="${bay}.0"]`));
      if (hasSlot && now - entry.armedAt >= 180) {
        pendingPaidBays.delete(bay);
        continue;
      }
      nextDelay = nextDelay ? Math.min(nextDelay, 70) : 70;
    }

    if (pendingPaidBays.size === 0) {
      stopPaidWatcher();
    } else {
      ensurePaidObserver();
      schedulePaidScan(nextDelay || 70);
    }

    if (confirmedAny && enabled && isUndergroundActive()) {
      root.setTimeout(() => {
        if (checkAlive() && enabled && isUndergroundActive()) render(true);
      }, 60);
    }
  }

  function armAutoConfirmPaid(bay, source = "native") {
    const idx = Number(bay);
    if (!Number.isInteger(idx) || idx < 0) return false;
    if (!checkAlive()) return false;
    if (source === "native" && !oneClickClaimEnabled) return false;
    const q = getQol();
    if (q?.getPrefs?.()?.globalPause || q?.isPilotBusy?.()) return false;
    const now = Date.now();
    lastPaidHighlights.delete(idx);
    pendingPaidBays.set(idx, { armedAt: now, deadline: now + PAID_ARM_TTL_MS, source });
    ensurePaidObserver();
    schedulePaidScan(PAID_MIN_SETTLE_MS);
    return true;
  }

  function onNativeUgTakeClick(ev) {
    if (!checkAlive() || !oneClickClaimEnabled || claimingAll) return;
    const q = getQol();
    if (q?.getPrefs?.()?.globalPause || q?.isPilotBusy?.()) return;
    const target = ev && ev.target;
    if (!target || typeof target.closest !== "function") return;
    const takeBtn = target.closest("#ug-root [data-ug-take]");
    if (!takeBtn || takeBtn.disabled) return;
    const bay = Number(takeBtn.getAttribute("data-ug-take"));
    if (!Number.isInteger(bay) || bay < 0) return;
    if (pendingPaidBays.has(bay)) return;
    armAutoConfirmPaid(bay, "native");
  }

  function syncNativeOneClickListener() {
    if (isDestroyed) return;
    if (oneClickClaimEnabled) {
      if (!nativeTakeListenerBound) {
        nativeTakeListenerBound = true;
        document.addEventListener("click", onNativeUgTakeClick, true);
      }
    } else {
      if (nativeTakeListenerBound) {
        nativeTakeListenerBound = false;
        document.removeEventListener("click", onNativeUgTakeClick, true);
      }
      for (const [bay, entry] of [...pendingPaidBays.entries()]) {
        if (entry?.source === "native") pendingPaidBays.delete(bay);
      }
      if (pendingPaidBays.size === 0) stopPaidWatcher();
    }
  }

  async function waitForBaySettledAfterClaim(bay, timeoutMs = 2500) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (!checkAlive()) return false;
      flushPendingPaidBays();
      const hasTake = Boolean(document.querySelector(`#ug-root [data-ug-take="${bay}"]`));
      const hasPaid = Boolean(document.querySelector(`#ug-root [data-ug-paid="${bay}"]`));
      const hasSlot = Boolean(document.querySelector(`#ug-root [data-ug-slot="${bay}.0"]`));
      if (!hasTake && !hasPaid && (hasSlot || !pendingPaidBays.has(bay))) return true;
      await new Promise((r) => root.setTimeout(r, 60));
    }
    flushPendingPaidBays();
    return !document.querySelector(`#ug-root [data-ug-take="${bay}"]`) && !document.querySelector(`#ug-root [data-ug-paid="${bay}"]`);
  }

  function consumeBayHighlights(bay) {
    const rec = lastPaidHighlights.get(bay);
    lastPaidHighlights.delete(bay);
    if (!rec || Date.now() - rec.at > 10000) return [];
    return Array.isArray(rec.items) ? rec.items : [];
  }

  async function clickClaimBay(bay, claimInfo) {
    const q = getQol();
    if (q && typeof q.isPilotBusy === "function" && q.isPilotBusy()) {
      setNotice("warn", "自动挂机正在操作中，请稍候再领取。");
      return;
    }
    if (claimingAll) {
      setNotice("warn", "正在按序一键全收中，请稍候。");
      return;
    }
    await dismissOfflineRecapSafe();
    if (!checkAlive()) return;
    if (hasBlockingModal()) {
      setNotice("warn", "请先关闭游戏内的弹窗。");
      return;
    }

    // 2-click safety guard if shiny fossil claim order matters (supports both 0-indexed ints & { bay } entries)
    if (claimInfo && claimInfo.orderMatters && Array.isArray(claimInfo.takeOrder) && claimInfo.takeOrder.length > 0) {
      const firstEntry = claimInfo.takeOrder[0];
      const recommendedBay =
        typeof firstEntry === "number" && Number.isInteger(firstEntry)
          ? firstEntry
          : firstEntry && typeof firstEntry === "object" && isValidNum(firstEntry.bay)
          ? Math.trunc(Number(firstEntry.bay))
          : null;
      if (recommendedBay !== null && recommendedBay !== bay) {
        const now = Date.now();
        if (!pendingOrderConfirm || pendingOrderConfirm.bay !== bay || pendingOrderConfirm.until < now) {
          pendingOrderConfirm = { bay, until: now + 6000 };
          setNotice("warn", `⚠ 异色化石顺序敏感：建议先领第 ${recommendedBay + 1} 洞！6 秒内再点一次「一键领取」将直接领取第 ${bay + 1} 洞。`, 6000);
          return;
        }
        pendingOrderConfirm = null;
      }
    }

    ensureExpTabVisible();
    let paidBtn = document.querySelector(`#ug-root [data-ug-paid="${bay}"]`);
    if (paidBtn && !paidBtn.disabled) {
      const highlights = extractPaidHighlights(bay);
      paidBtn.click();
      setNotice("ok", `已确认第 ${bay + 1} 洞收获${highlights.length ? `（${highlights.join(" · ")}）` : ""}。`, 3500);
      render(true);
      return;
    }

    const bayEl = scrollAndPulseBay(bay);
    let takeBtn = document.querySelector(`#ug-root [data-ug-take="${bay}"]`);
    if (!takeBtn) {
      await new Promise((r) => root.setTimeout(r, 60));
      if (!checkAlive()) return;
      ensureExpTabVisible();
      takeBtn = document.querySelector(`#ug-root [data-ug-take="${bay}"]`);
    }
    if (!takeBtn || takeBtn.disabled) {
      setNotice("warn", `未找到第 ${bay + 1} 洞的领取按钮，请检查页面状态。`);
      return;
    }

    const shouldAutoConfirm = oneClickClaimEnabled;
    if (shouldAutoConfirm) {
      armAutoConfirmPaid(bay, "embed");
    }
    takeBtn.click();
    if (bayEl) bayEl.classList.remove("pcg-ug-pulse-ring");

    if (shouldAutoConfirm) {
      await waitForBaySettledAfterClaim(bay, 2500);
      if (!checkAlive()) return;
      const highlights = consumeBayHighlights(bay);
      setNotice("ok", `已一键收取第 ${bay + 1} 洞${highlights.length ? `（${highlights.join(" · ")}）` : ""}。`, highlights.length ? 5500 : 3000);
      render(true);
    } else {
      setNotice("ok", `已触发第 ${bay + 1} 洞领取。`, 3000);
    }
  }

  async function claimAllReadyBays() {
    if (claimingAll) return;
    const q = getQol();
    if (q?.getPrefs?.()?.globalPause) {
      setNotice("warn", "全局暂停已开启，请先恢复后再一键全收。");
      return;
    }
    if (q && typeof q.isPilotBusy === "function" && q.isPilotBusy()) {
      setNotice("warn", "自动挂机正在操作中，请稍候再一键全收。");
      return;
    }
    await dismissOfflineRecapSafe();
    if (!checkAlive()) return;
    if (hasBlockingModal()) {
      setNotice("warn", "请先关闭游戏内的弹窗后再一键全收。");
      return;
    }

    const curSave = readLiveSave();
    const nowMs = getNowMs();
    const rawSlots = Array.isArray(curSave?.under?.slots) ? curSave.under.slots : [];
    let analysis = null;
    try {
      const P = getPCC();
      if (P?.underground?.analyze) analysis = P.underground.analyze(curSave, nowMs);
    } catch {}
    const runsByBay = new Map();
    if (analysis && analysis.ready && Array.isArray(analysis.runs)) {
      for (const r of analysis.runs) {
        if (r && r.bay != null) runsByBay.set(Number(r.bay), r);
      }
    }
    const claimOrder = resolveClaimOrder(getPlanSnapshot(), analysis, curSave, nowMs);
    const readyBays = rawSlots
      .map((slot, idx) => {
        const bay = isValidNum(slot?.bay) ? Math.trunc(Number(slot.bay)) : idx;
        return summarizeLiveSlot(slot, curSave, nowMs, runsByBay.get(bay));
      })
      .filter((info) => info && (info.status === "ready" || info.status === "recalled"))
      .map((info) => info.bay);
    if (!readyBays.length) {
      setNotice("info", "当前没有可收取的已完成洞位。");
      return;
    }

    const orderIdx = new Map(claimOrder.takeOrder.map((e, i) => [e.bay, i]));
    const orderedBays = [...new Set(readyBays)].sort((a, b) => {
      const ia = orderIdx.has(a) ? orderIdx.get(a) : 999 + a;
      const ib = orderIdx.has(b) ? orderIdx.get(b) : 999 + b;
      return ia - ib;
    });

    claimingAll = true;
    render(true);
    let claimed = 0;
    const allHighlights = [];
    let stoppedReason = "";

    try {
      ensureExpTabVisible();
      for (let i = 0; i < orderedBays.length; i++) {
        const bay = orderedBays[i];
        if (!checkAlive()) return;
        if (q?.getPrefs?.()?.globalPause) {
          stoppedReason = "全局暂停已开启";
          break;
        }
        if (q && typeof q.isPilotBusy === "function" && q.isPilotBusy()) {
          stoppedReason = "自动挂机接管中";
          break;
        }
        if (hasBlockingModal()) {
          stoppedReason = "检测到游戏弹窗（如进化确认）";
          break;
        }
        ensureExpTabVisible();
        let paidBtn = document.querySelector(`#ug-root [data-ug-paid="${bay}"]`);
        if (paidBtn && !paidBtn.disabled) {
          const hl = extractPaidHighlights(bay);
          if (hl.length) allHighlights.push(`洞#${bay + 1}:${hl.join("/")}`);
          paidBtn.click();
          claimed++;
          await new Promise((r) => root.setTimeout(r, 120));
          continue;
        }
        let takeBtn = document.querySelector(`#ug-root [data-ug-take="${bay}"]`);
        if (!takeBtn) {
          await new Promise((r) => root.setTimeout(r, 60));
          if (!checkAlive()) return;
          ensureExpTabVisible();
          takeBtn = document.querySelector(`#ug-root [data-ug-take="${bay}"]`);
        }
        if (!takeBtn || takeBtn.disabled) continue;

        armAutoConfirmPaid(bay, "batch");
        takeBtn.click();
        await waitForBaySettledAfterClaim(bay, 2500);
        if (!checkAlive()) return;
        const hl = consumeBayHighlights(bay);
        if (hl.length) allHighlights.push(`洞#${bay + 1}:${hl.join("/")}`);
        claimed++;
        if (i + 1 < orderedBays.length) {
          await new Promise((r) => root.setTimeout(r, 120));
        }
      }
    } finally {
      claimingAll = false;
      if (checkAlive()) {
        const hlText = allHighlights.length ? ` · ${allHighlights.join("；")}` : "";
        if (stoppedReason) {
          const msg = `已收取 ${claimed}/${orderedBays.length} 洞，因${stoppedReason}暂停${hlText}。`;
          setNotice("warn", msg, 6000);
          if (uiState.liveFolded) showHighlightToast(msg, 5500);
        } else if (claimed > 0) {
          const orderNote = claimOrder.orderMatters ? "按推荐顺序" : "";
          const msg = `✅ 已${orderNote}一键收取 ${claimed} 个洞位${hlText}。`;
          setNotice("ok", msg, allHighlights.length ? 6000 : 3500);
          if (uiState.liveFolded) showHighlightToast(msg, allHighlights.length ? 5500 : 3200);
        } else {
          setNotice("warn", "未能定位可领取洞位按钮，请确认位于探险页签。");
        }
        render(true);
      }
    }
  }

  function dispatchUgCmd(type, extra) {
    return new Promise((resolve) => {
      let settled = false;
      const done = (res) => {
        if (settled) return;
        settled = true;
        resolve(res || { ok: true });
      };
      try {
        root.dispatchEvent(
          new CustomEvent("pcg-ug-cmd", {
            detail: Object.assign({ type, __respond: done }, extra || {})
          })
        );
      } catch (err) {
        done({ ok: false, error: String((err && err.message) || err) });
      }
      root.setTimeout(() => done({ ok: false, error: "命令响应超时" }), 4000);
    });
  }

  function formatMegaConflictItem(c) {
    const stone = c.stoneName || c.megaKey || "对应 Mega 石";
    const target = c.baseName || c.monName || "目标队员";
    if (c.status === "blocked_by_other") {
      const holder = c.holderName && c.holderName !== "未知持有者" ? c.holderName : "其他宝可梦";
      return `${stone}（正装在 ${holder} 身上，需先卸下再装备给 ${target}）`;
    }
    return `${stone}（库存已有，请先前往超级石盒装备给 ${target}）`;
  }

  function collectBayMegaWarnings(plan, bayOrNull, save) {
    const P = getPCC();
    const liveSave = save || readLiveSave();
    const roster = P?.friends?.map?.(liveSave) || new Map((liveSave?.mons || []).map((m) => [String(m.uid), m]));
    const slots = Array.isArray(plan?.slots)
      ? bayOrNull == null
        ? plan.slots
        : plan.slots.filter((s) => Number(s.bay) === Number(bayOrNull))
      : [];
    const teamUids = new Set();
    for (const sl of slots) {
      for (const m of sl.team || []) {
        if (m && m.uid != null) teamUids.add(String(m.uid));
      }
    }

    const warnings = [];
    const coveredUids = new Set();
    const rawConflicts = Array.isArray(plan?.megaConflicts) ? plan.megaConflicts : [];
    for (const c of rawConflicts) {
      if (!c || c.status === "ready") continue;
      const uidStr = c.uid != null ? String(c.uid) : "";
      const matchesBay = bayOrNull == null || Number(c.bay) === Number(bayOrNull) || (uidStr && teamUids.has(uidStr));
      if (!matchesBay) continue;
      // If live save already shows this mon in the target Mega form, skip stale conflict
      const liveMon = uidStr ? roster.get(uidStr) : null;
      if (liveMon && c.monId != null && Number(liveMon.id) === Number(c.monId)) continue;
      if (uidStr) coveredUids.add(uidStr);
      warnings.push(formatMegaConflictItem(c));
    }

    // Fallback check against slot.team + slot.changes in case megaConflicts wasn't populated
    for (const sl of slots) {
      const changesByUid = new Map(
        (Array.isArray(sl.changes) ? sl.changes : [])
          .filter((ch) => ch && ch.uid != null)
          .map((ch) => [String(ch.uid), ch])
      );
      for (const m of sl.team || []) {
        if (!m || m.uid == null || m.lent) continue;
        const uidStr = String(m.uid);
        if (coveredUids.has(uidStr)) continue;
        const liveMon = roster.get(uidStr);
        if (!liveMon) continue;
        const ch = changesByUid.get(uidStr);
        const wantId = ch && ch.to != null && Number(ch.to) > 0 ? Number(ch.to) : Number(m.id);
        if (Number(liveMon.id) !== wantId) {
          coveredUids.add(uidStr);
          const rawKey = (ch && ch.key) || m.megaKey || "";
          const stone =
            (ch && ch.stoneName) ||
            (rawKey && P?.dex && typeof P.dex.itemName === "function" ? P.dex.itemName(rawKey) : rawKey) ||
            "对应 Mega 石";
          warnings.push(`${stone}（请先为 ${m.name || resolveSpeciesName(liveMon.id)} 装备对应 Mega 石）`);
        }
      }
    }

    return warnings;
  }

  function verifyStagedBays(expectedSlots) {
    const liveSave = readLiveSave();
    if (!liveSave) {
      return { ok: false, error: "上阵后无法读取最新存档进行校验。" };
    }
    ensureExpTabVisible();
    for (const exp of expectedSlots || []) {
      const bay = Number(exp.bay);
      const wantFrom = Number(exp.from);
      const wantTeam = (exp.team || []).map((m) => String(m.uid));
      const actualTeam = Array.isArray(liveSave.eventTeams?.["under:" + bay])
        ? liveSave.eventTeams["under:" + bay].map(String)
        : [];
      const teamMatched =
        actualTeam.length === wantTeam.length && actualTeam.every((uid, idx) => uid === wantTeam[idx]);
      if (!teamMatched) {
        return {
          ok: false,
          error: `第 ${bay + 1} 洞队员未正确写入（当前 ${actualTeam.length}/${wantTeam.length} 人），请检查游戏界面后重试。`
        };
      }
      const selFrom = document.querySelector(`#ug-root select[data-ug-from="${bay}"]`);
      if (selFrom) {
        const curFrom = Number(selFrom.value || 1);
        if (curFrom !== wantFrom) {
          return {
            ok: false,
            error: `第 ${bay + 1} 洞出发层未更新（当前第 ${curFrom} 层，期望第 ${wantFrom} 层）。`
          };
        }
      } else if (wantFrom > 1) {
        return {
          ok: false,
          error: `第 ${bay + 1} 洞未找到出发层控件，无法确认已设为第 ${wantFrom} 层。`
        };
      }
    }
    return { ok: true };
  }

  async function stageSinglePlannedBay(bay) {
    if (stagingBay !== null || stagingAll) return;
    stagingBay = bay;
    let lockHeld = false;
    const q = getQol();
    const P = getPCC();
    const steps = P && P.pilotSteps;
    const mtx = root.__PCC_MUTEX__ || (q && q.mutex);

    try {
      if (q && typeof q.isPilotBusy === "function" && q.isPilotBusy()) {
        setNotice("warn", "自动挂机或其他派遣正在执行，请稍后再试。", 7000);
        return;
      }
      if (!P || !steps || typeof steps.actions !== "function") {
        setNotice("err", "当前页面未就绪 PCC.pilotSteps，无法自动上阵。", 7000);
        return;
      }

      const plan = getPlanSnapshot();
      const slot = plan && plan.valid && Array.isArray(plan.slots)
        ? plan.slots.find((s) => Number(s.bay) === Number(bay))
        : null;
      if (!slot) {
        setNotice("warn", "规划已失效或找不到该洞方案，请先重新生成规划。", 7000);
        return;
      }

      // Check Mega stone status (need_equip / blocked_by_other) FIRST so user gets an immediate clear warning banner
      const save = readLiveSave();
      const megaWarnings = collectBayMegaWarnings(plan, bay, save);
      if (megaWarnings.length > 0) {
        setNotice(
          "warn",
          `⚠ 第 ${bay + 1} 洞需先处理 Mega 石：${megaWarnings.join("；")}。点击上方 Mega 冲突徽章可直达处理。`,
          8500
        );
        return;
      }

      // Verify every planned member is still available in live roster
      const roster = P.friends?.map?.(save) || new Map((save?.mons || []).map((m) => [String(m.uid), m]));
      for (const m of slot.team || []) {
        const liveMon = roster.get(String(m.uid));
        if (!liveMon) {
          setNotice("warn", `队员 ${m.name} 已不在可用列表中，请重新生成规划。`, 7000);
          return;
        }
        if (Number(liveMon.id) !== Number(m.id)) {
          setNotice(
            "warn",
            `⚠ 第 ${bay + 1} 洞的 ${m.name} 尚未装备对应 Mega 石，请先装备或点击上方冲突徽章前往处理。`,
            8500
          );
          return;
        }
      }

      // Safely dismiss read-only offline welcome-back recap modal before checking blocking modals
      await dismissOfflineRecapSafe();
      if (!checkAlive()) return;
      if (hasBlockingModal()) {
        setNotice("warn", "请先关闭当前游戏弹窗再上阵。", 7000);
        return;
      }

      if (mtx && typeof mtx.acquire === "function") {
        let acquired = mtx.acquire(STAGE_MUTEX_OWNER, STAGE_MUTEX_TTL_MS);
        if (!acquired) {
          let holder = typeof mtx.owner === "function" ? mtx.owner() : "";
          const isGlobalPaused = Boolean(q?.getPrefs?.()?.globalPause);
          const isPreemptableHolder = (h) => h === "shiny-steer" || h === "hunt-queue" || h === "offline-reroll" || h === "mega-dex";
          if (!isGlobalPaused && isPreemptableHolder(holder)) {
            pushEmbedStagingFlag();
            try {
              const deadline = Date.now() + 1600;
              while (Date.now() < deadline && checkAlive()) {
                await new Promise((r) => root.setTimeout(r, 120));
                if (!checkAlive()) break;
                if (mtx.acquire(STAGE_MUTEX_OWNER, STAGE_MUTEX_TTL_MS)) {
                  acquired = true;
                  break;
                }
                if (q?.getPrefs?.()?.globalPause) break;
                holder = typeof mtx.owner === "function" ? mtx.owner() : holder;
                if (holder && !isPreemptableHolder(holder)) break;
              }
            } finally {
              popEmbedStagingFlag();
            }
          }
          if (!acquired) {
            if (!checkAlive()) return;
            const curHolder = (typeof mtx.owner === "function" ? mtx.owner() : holder) || "其他模块";
            setNotice("warn", `自动化互斥锁正被「${curHolder}」占用，请稍候。`, 7000);
            return;
          }
        }
        lockHeld = true;
      }

      render(true);
      const check = () => {
        if (P.pilot?.state?.active) throw new Error("请先暂停自动挂机再手动上阵。");
        const cur = readLiveSave();
        if (!cur) throw new Error("无法读取当前存档。");
        if (hasBlockingModal()) throw new Error("请先关闭游戏弹窗。");
        return cur;
      };

      try {
        await dismissOfflineRecapSafe();
        const actions = steps.actions(check, () => {});
        await actions.underground();
        // Release planned members from other idle bays if needed
        const wantIds = (slot.team || []).map((m) => m.uid);
        const wantSet = new Set(wantIds.map(String));
        const curSave = check();
        for (const [k, ids] of Object.entries(curSave.eventTeams || {})) {
          if (!/^under:\d+$/.test(k)) continue;
          const otherBay = Number(k.slice(6));
          if (otherBay === bay || !Array.isArray(ids)) continue;
          if (ids.some((u) => wantSet.has(String(u)))) {
            const retained = ids.filter((u) => !wantSet.has(String(u)));
            mtx?.touch?.(STAGE_MUTEX_OWNER, STAGE_MUTEX_TTL_MS);
            await actions.editBay(otherBay, retained);
          }
        }
        mtx?.touch?.(STAGE_MUTEX_OWNER, STAGE_MUTEX_TTL_MS);
        const wantFrom = Number(slot.from);
        await actions.stageBay({
          bay: slot.bay,
          theme: slot.theme,
          from: wantFrom,
          team: slot.team
        });
        const verified = verifyStagedBays([{ bay: slot.bay, from: wantFrom, team: slot.team }]);
        if (!verified.ok) {
          throw new Error(verified.error);
        }
        scrollAndPulseBay(slot.bay);
        setNotice("ok", `已完成第 ${slot.bay1} 洞上阵（起点第 ${wantFrom} 层）。`, 5500);
      } catch (err) {
        setNotice("err", `第 ${bay + 1} 洞上阵未完成：${String((err && err.message) || err || "未知错误")}`, 8500);
      }
    } finally {
      stagingBay = null;
      if (lockHeld) mtx?.release?.(STAGE_MUTEX_OWNER);
      render(true);
    }
  }

  function waitForStageOnlyCompletion(startedAt, timeoutMs = 120000) {
    return new Promise((resolve) => {
      let finished = false;
      let pollId = 0;
      let timeoutId = 0;
      const finish = (snap) => {
        if (finished) return;
        finished = true;
        root.removeEventListener("pcc-ug-plan-updated", checkNow);
        if (pollId) root.clearInterval(pollId);
        if (timeoutId) root.clearTimeout(timeoutId);
        resolve(snap);
      };
      const checkNow = () => {
        if (!checkAlive()) {
          finish(null);
          return;
        }
        const snap = getPlanSnapshot();
        if (!snap) return;
        const ds = snap.dispatchStatus || null;
        const doneByStatus = Boolean(ds && ds.done && (!ds.updatedAt || Number(ds.updatedAt) >= startedAt));
        if (!snap.dispatching && !snap.staging && (doneByStatus || Date.now() - startedAt > 250)) {
          finish(snap);
        }
      };
      root.addEventListener("pcc-ug-plan-updated", checkNow);
      pollId = root.setInterval(checkNow, 250);
      timeoutId = root.setTimeout(() => finish(getPlanSnapshot()), timeoutMs);
      root.setTimeout(checkNow, 60);
    });
  }

  async function stageAllPlannedBays() {
    if (stagingBay !== null || stagingAll) return;
    const q = getQol();
    if (q && typeof q.isPilotBusy === "function" && q.isPilotBusy()) {
      setNotice("warn", "自动挂机或其他派遣正在执行，请稍后再试。", 7000);
      return;
    }

    const plan = getPlanSnapshot();
    if (!plan || !plan.valid || !Array.isArray(plan.slots) || !plan.slots.length) {
      setNotice("warn", "当前没有有效的地下规划方案，请先生成规划。", 7000);
      return;
    }

    const save = readLiveSave();
    const megaWarnings = collectBayMegaWarnings(plan, null, save);
    if (megaWarnings.length > 0) {
      setNotice(
        "warn",
        `⚠ 全部上阵前需先处理 Mega 石：${megaWarnings.join("；")}。点击上方 Mega 冲突徽章可直达处理。`,
        8500
      );
      return;
    }

    await dismissOfflineRecapSafe();
    if (!checkAlive()) return;
    if (hasBlockingModal()) {
      setNotice("warn", "请先关闭当前游戏弹窗再上阵。", 7000);
      return;
    }

    const expectedSlots = plan.slots.map((sl) => ({
      bay: Number(sl.bay),
      from: Number(sl.from),
      team: Array.isArray(sl.team) ? sl.team : []
    }));
    const startedAt = Date.now();
    stagingAll = true;
    render(true);

    try {
      const res = await dispatchUgCmd("PCG_UG_DISPATCH", { payload: { mode: "stageOnly" } });
      if (!checkAlive()) return;
      if (!res || !res.ok) {
        throw new Error((res && res.error) || "一键上阵启动失败，请重试。");
      }
      const finalPlan = res.started ? await waitForStageOnlyCompletion(startedAt) : getPlanSnapshot();
      if (!checkAlive()) return;
      const dsErr = finalPlan?.dispatchStatus?.error;
      if (dsErr) {
        throw new Error(String(dsErr));
      }
      const verified = verifyStagedBays(expectedSlots);
      if (!verified.ok) {
        throw new Error(verified.error);
      }
      setNotice("ok", `已完成全部 ${expectedSlots.length} 洞上阵并校验出发层。`, 5500);
    } catch (err) {
      setNotice("err", `全部上阵未完成：${String((err && err.message) || err || "未知错误")}`, 8500);
    } finally {
      stagingAll = false;
      render(true);
    }
  }

  function isScreenActive(target) {
    try {
      const scr = document.getElementById(`screen-${target}`);
      return Boolean(scr && scr.classList && scr.classList.contains("active"));
    } catch {
      return false;
    }
  }

  function isTargetScreenReached(target, tab) {
    try {
      const scr = document.getElementById(`screen-${target}`);
      if (scr) return Boolean(scr.classList && scr.classList.contains("active"));
      return Boolean(tab);
    } catch {
      return false;
    }
  }

  function expandCollapsedNavGroup(tab) {
    if (!tab) return;
    try {
      const grp = typeof tab.closest === "function" ? tab.closest(".nav-grp") : null;
      const grpIn = typeof tab.closest === "function" ? tab.closest(".nav-grp-in") : null;
      const hasInertAttr = (el) =>
        Boolean(el && (el.inert === true || (typeof el.hasAttribute === "function" && el.hasAttribute("inert"))));
      const collapsed = Boolean(
        hasInertAttr(tab) ||
        hasInertAttr(grpIn) ||
        (grp && !grp.classList?.contains("open") && !grp.classList?.contains("sheet")) ||
        (typeof tab.closest === "function" && tab.closest("[inert]"))
      );
      if (collapsed && grp) {
        const hdr = grp.querySelector(".nav-grp-h");
        if (hdr && typeof hdr.click === "function") {
          hdr.click();
        }
      }
      // Defensive fallback: clear any remaining inert attribute along ancestor chain inside #tabs
      let cur = tab;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (hasInertAttr(cur)) {
          cur.inert = false;
          if (typeof cur.removeAttribute === "function") cur.removeAttribute("inert");
        }
        if (cur.id === "tabs") break;
        cur = cur.parentElement;
      }
    } catch {}
  }

  async function navigateToScreen(target) {
    if (isScreenActive(target)) return { ok: true };
    const findTab = () =>
      document.querySelector(`#tabs [data-screen="${target}"]`) ||
      document.querySelector(`#side [data-screen="${target}"]`);
    let tab = findTab();
    if (tab && tab.classList?.contains("locked")) {
      return { ok: false, reason: "locked" };
    }
    if (tab) {
      expandCollapsedNavGroup(tab);
      if (typeof tab.click === "function") tab.click();
      if (isTargetScreenReached(target, tab)) return { ok: true };

      if (typeof MouseEvent === "function" && typeof tab.dispatchEvent === "function") {
        expandCollapsedNavGroup(tab);
        tab.dispatchEvent(
          new MouseEvent("click", { view: root, bubbles: true, cancelable: true, composed: true, detail: 1 })
        );
        if (isTargetScreenReached(target, tab)) return { ok: true };
      }
    }

    // Fallback to PCC.pilotSteps.actions().screen(target) when pilot is idle
    const q = getQol();
    const P = getPCC();
    const pilotIdle = !(q && typeof q.isPilotBusy === "function" && q.isPilotBusy()) && !P?.pilot?.state?.active;
    if (pilotIdle && P && P.pilotSteps && typeof P.pilotSteps.actions === "function") {
      try {
        tab = findTab();
        if (tab) expandCollapsedNavGroup(tab);
        const actions = P.pilotSteps.actions(() => {
          if (P.pilot?.state?.active) throw new Error("pilot_busy");
        }, () => {});
        if (actions && typeof actions.screen === "function") {
          await actions.screen(target);
          if (isTargetScreenReached(target, findTab())) return { ok: true };
        }
      } catch {}
    }

    return { ok: isTargetScreenReached(target, findTab()), reason: tab ? "failed" : "missing" };
  }

  function applyTeamSearchQuery(cleanName) {
    const tryFill = () => {
      const inp = document.querySelector("#screen-team #pc-search") || document.querySelector("#pc-search");
      if (!inp) return false;
      inp.value = cleanName;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      if (typeof inp.scrollIntoView === "function") {
        inp.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return true;
    };
    if (tryFill()) return;
    let attempts = 0;
    const step = () => {
      if (!checkAlive() || tryFill() || ++attempts >= 5) return;
      root.setTimeout(step, 90);
    };
    root.setTimeout(step, 120);
  }

  async function jumpToMegaConflict(status, holderName) {
    await dismissOfflineRecapSafe();
    if (!checkAlive()) return;
    if (hasBlockingModal()) {
      setNotice("warn", "请先关闭当前弹窗后再跳转。", 6000);
      return;
    }
    const isBlocked = status === "blocked_by_other";
    const targetScreen = isBlocked ? "team" : "gems";
    const nav = await navigateToScreen(targetScreen);
    if (!checkAlive()) return;
    if (!nav.ok) {
      setNotice(
        "warn",
        nav.reason === "locked" ? "目标页面尚未解锁，无法跳转。" : "未能切换到目标页面，请手动打开左侧菜单。",
        6000
      );
      return;
    }
    if (isBlocked) {
      const cleanName = String(holderName || "").replace(/^异色\s*/, "").trim();
      if (cleanName && cleanName !== "未知持有者") {
        applyTeamSearchQuery(cleanName);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Snapshot & Rendering
  // ---------------------------------------------------------------------------
  function getPlanSnapshot() {
    try {
      if (root.PCG_UG_DISPATCH && typeof root.PCG_UG_DISPATCH.buildUgPlanSnapshot === "function") {
        return root.PCG_UG_DISPATCH.buildUgPlanSnapshot();
      }
    } catch {}
    return null;
  }

  function isUndergroundActive() {
    if (!enabled || isDestroyed) return false;
    if (document.documentElement?.classList?.contains("sleeping")) return false;
    const scr = document.getElementById("screen-underground");
    if (!scr || !scr.classList.contains("active") || scr.hidden) return false;
    const ugRoot = document.getElementById("ug-root");
    if (ugRoot && ugRoot.querySelector(".pg-empty") && !ugRoot.querySelector(".ug")) return false;
    return true;
  }

  function syncThemeAttr() {
    if (!hostEl) return;
    hostEl.toggleAttribute("data-light", isLightTheme());
  }

  function normalizeTakeOrderEntries(rawList, runsByBay) {
    if (!Array.isArray(rawList) || !rawList.length) return [];
    const seen = new Set();
    const out = [];
    for (const entry of rawList) {
      let bay = null;
      let bay1 = null;
      let fossilCount = null;
      let shinyCount = null;
      let freshShinyCount = null;
      let theme = "";
      if (typeof entry === "number" && Number.isInteger(entry) && entry >= 0) {
        bay = entry;
        bay1 = entry + 1;
      } else if (typeof entry === "string" && /^\d+$/.test(entry.trim())) {
        bay = Math.trunc(Number(entry.trim()));
        bay1 = bay + 1;
      } else if (entry && typeof entry === "object") {
        if (isValidNum(entry.bay)) {
          bay = Math.trunc(Number(entry.bay));
          bay1 = isValidNum(entry.bay1) ? Math.trunc(Number(entry.bay1)) : bay + 1;
        } else if (isValidNum(entry.bay1)) {
          bay1 = Math.trunc(Number(entry.bay1));
          bay = bay1 - 1;
        }
        if (isValidNum(entry.fossilCount)) fossilCount = Math.max(0, Math.trunc(Number(entry.fossilCount)));
        if (isValidNum(entry.shinyCount)) shinyCount = Math.max(0, Math.trunc(Number(entry.shinyCount)));
        if (isValidNum(entry.freshShinyCount)) freshShinyCount = Math.max(0, Math.trunc(Number(entry.freshShinyCount)));
        if (typeof entry.theme === "string") theme = entry.theme;
      }
      if (bay === null || bay < 0 || seen.has(bay)) continue;
      seen.add(bay);
      const run = runsByBay && runsByBay.get(bay);
      if (run) {
        const fossilsNow = Array.isArray(run.fossilsNow) ? run.fossilsNow : [];
        if (fossilCount === null && fossilsNow.length) fossilCount = fossilsNow.length;
        if (shinyCount === null && Array.isArray(run.shinyFossils)) shinyCount = run.shinyFossils.length;
        if (freshShinyCount === null && fossilsNow.length) {
          freshShinyCount = fossilsNow.filter((f) => f && f.shiny && !f.dup).length;
        }
      }
      out.push({ bay, bay1: bay1 != null ? bay1 : bay + 1, theme, fossilCount, shinyCount, freshShinyCount });
    }
    return out;
  }

  function getReadyBaySet(save, nowMs) {
    const set = new Set();
    const rawSlots = Array.isArray(save?.under?.slots) ? save.under.slots : [];
    for (let i = 0; i < rawSlots.length; i++) {
      const slot = rawSlots[i];
      if (!slot || typeof slot !== "object") continue;
      const fl = computeLiveFloor(slot, nowMs);
      if (fl.done) {
        const bay = isValidNum(slot.bay) ? Math.trunc(Number(slot.bay)) : i;
        set.add(bay);
      }
    }
    return set;
  }

  function resolveClaimOrder(plan, analysis, save, nowMs) {
    const runsByBay = new Map();
    if (analysis && analysis.ready && Array.isArray(analysis.runs)) {
      for (const r of analysis.runs) {
        if (r && isValidNum(r.bay)) runsByBay.set(Math.trunc(Number(r.bay)), r);
      }
    }
    const snapCo = plan && plan.claimOrder && typeof plan.claimOrder === "object" ? plan.claimOrder : null;
    const snapEntries = snapCo ? normalizeTakeOrderEntries(snapCo.takeOrder, runsByBay) : [];
    const localEntries = analysis && analysis.ready ? normalizeTakeOrderEntries(analysis.takeOrder, runsByBay) : [];

    if (analysis && analysis.ready && analysis.orderMatters && localEntries.length > 0) {
      const snapByBay = new Map(snapEntries.map((e) => [e.bay, e]));
      const merged = localEntries.map((e) => {
        const se = snapByBay.get(e.bay);
        if (!se) return e;
        return {
          bay: e.bay,
          bay1: e.bay1,
          theme: e.theme || se.theme,
          fossilCount: e.fossilCount ?? se.fossilCount,
          shinyCount: e.shinyCount ?? se.shinyCount,
          freshShinyCount: e.freshShinyCount ?? se.freshShinyCount
        };
      });
      return { orderMatters: true, takeOrder: merged };
    }

    if (snapCo && snapCo.orderMatters && snapEntries.length > 0) {
      if (!analysis || !analysis.ready) {
        return { orderMatters: true, takeOrder: snapEntries };
      }
      if (localEntries.length === 0) {
        const readyBays = save ? getReadyBaySet(save, nowMs) : null;
        if (!readyBays || (readyBays.size >= snapEntries.length && snapEntries.every((e) => readyBays.has(e.bay)))) {
          return { orderMatters: true, takeOrder: snapEntries };
        }
      }
    }

    return { orderMatters: false, takeOrder: localEntries.length ? localEntries : snapEntries };
  }

  function resolvePlanMeta(plan, save) {
    const cfg = plan && plan.config && typeof plan.config === "object" ? plan.config : {};
    const goal = String(cfg.goal || plan?.goal || "legend");
    const rawPrec = cfg.precision ?? plan?.precision;
    const precision = UG_PRECISION_SET.has(rawPrec) ? rawPrec : "standard";
    const useFriends = Boolean(cfg.useFriends ?? plan?.useFriends ?? false);
    const stableDay =
      typeof cfg.stableDay === "boolean"
        ? cfg.stableDay
        : typeof plan?.stableDay === "boolean"
        ? plan.stableDay
        : precision !== "fast";
    const floorMode = String(cfg.floorMode || plan?.floorMode || "auto");

    let effectiveOnline;
    if (typeof cfg.effectiveOnline === "boolean") {
      effectiveOnline = cfg.effectiveOnline;
    } else if (typeof plan?.effectiveOnline === "boolean") {
      effectiveOnline = plan.effectiveOnline;
    } else if (floorMode === "mean") {
      effectiveOnline = true;
    } else if (floorMode === "local") {
      effectiveOnline = false;
    } else if (typeof plan?.planOnline === "boolean") {
      effectiveOnline = plan.planOnline;
    } else if (typeof plan?.online === "boolean") {
      effectiveOnline = plan.online;
    } else {
      let fm = false;
      try {
        const P = getPCC();
        if (P?.floorReview && typeof P.floorReview.mode === "function") {
          fm = Boolean(P.floorReview.mode());
        }
      } catch {}
      effectiveOnline = fm;
    }

    const planOnline =
      typeof plan?.planOnline === "boolean"
        ? plan.planOnline
        : typeof plan?.online === "boolean"
        ? plan.online
        : effectiveOnline;

    const liveN = isValidNum(save?.under?.n) ? Math.max(0, Math.trunc(Number(save.under.n))) : 0;
    const n0 = isValidNum(plan?.n0) ? Math.max(0, Math.trunc(Number(plan.n0))) : liveN;

    let pendingOrder = plan && plan.pendingOrder && typeof plan.pendingOrder === "object" ? plan.pendingOrder : null;
    if (!pendingOrder && plan && plan.valid && Array.isArray(plan.slots) && plan.slots.length > 0 && save?.under) {
      const activeBays = new Set(
        (Array.isArray(save.under.slots) ? save.under.slots : [])
          .map((s) => (isValidNum(s?.bay) ? Math.trunc(Number(s.bay)) : null))
          .filter((b) => b !== null)
      );
      let nextIdx = -1;
      for (let i = 0; i < plan.slots.length; i++) {
        const b = isValidNum(plan.slots[i]?.bay) ? Math.trunc(Number(plan.slots[i].bay)) : i;
        if (!activeBays.has(b)) {
          nextIdx = i;
          break;
        }
      }
      const nextSlot = nextIdx >= 0 ? plan.slots[nextIdx] : null;
      const laterActive =
        nextIdx >= 0 &&
        plan.slots.slice(nextIdx + 1).some((sl, j) => {
          const b = isValidNum(sl?.bay) ? Math.trunc(Number(sl.bay)) : nextIdx + 1 + j;
          return activeBays.has(b);
        });
      const expectedRunN = nextSlot && isValidNum(nextSlot.runN) ? Math.trunc(Number(nextSlot.runN)) : null;
      const runNMismatch = Boolean(nextSlot && !planOnline && expectedRunN !== null && liveN !== expectedRunN);
      const outOfOrder = Boolean(nextSlot && (laterActive || runNMismatch));
      const nextBay = nextSlot && isValidNum(nextSlot.bay) ? Math.trunc(Number(nextSlot.bay)) : null;
      pendingOrder = {
        outOfOrder,
        reason: laterActive ? "order" : runNMismatch ? "runN" : "",
        expectedRunN,
        actualRunN: liveN,
        next: nextSlot
          ? {
              idx: nextIdx,
              bay: nextBay,
              bay1: isValidNum(nextSlot.bay1) ? Math.trunc(Number(nextSlot.bay1)) : (nextBay != null ? nextBay + 1 : nextIdx + 1),
              runN: expectedRunN,
              from: isValidNum(nextSlot.from) ? Math.trunc(Number(nextSlot.from)) : null
            }
          : null,
        remainingBays: plan.slots
          .map((sl, i) => (isValidNum(sl?.bay) ? Math.trunc(Number(sl.bay)) : i))
          .filter((b) => !activeBays.has(b))
      };
    }

    // 既有快照和本地推算都可能保留已派完的旧计划，不能再提示下一洞失序。
    const proj = plan?.projection;
    const dayExhausted = (isValidNum(proj?.remainingRuns) && Number(proj.remainingRuns) <= 0) ||
      (Number(proj?.perDay) > 0 && Number(proj.sentToday) >= Number(proj.perDay));
    if (dayExhausted && pendingOrder?.outOfOrder) {
      pendingOrder = { ...pendingOrder, outOfOrder: false, reason: "" };
    }

    return {
      cfg,
      goal,
      precision,
      useFriends,
      stableDay,
      floorMode,
      effectiveOnline,
      planOnline,
      n0,
      liveN,
      pendingOrder
    };
  }

  function renderLiveBaysSection(save, nowMs, analysis, plan) {
    const rawSlots = Array.isArray(save?.under?.slots) ? save.under.slots : [];
    if (rawSlots.length === 0) return "";

    const runsByBay = new Map();
    if (analysis && analysis.ready && Array.isArray(analysis.runs)) {
      for (const r of analysis.runs) {
        if (r && r.bay != null) runsByBay.set(Number(r.bay), r);
      }
    }

    const items = rawSlots
      .map((slot, idx) => {
        const bay = isValidNum(slot?.bay) ? Math.trunc(Number(slot.bay)) : idx;
        return { slot, info: summarizeLiveSlot(slot, save, nowMs, runsByBay.get(bay)) };
      })
      .filter((x) => x.info)
      .sort((a, b) => a.info.bay - b.info.bay);
    if (!items.length) return "";

    const readyCount = items.filter((x) => x.info.status === "ready").length;
    const recalledCount = items.filter((x) => x.info.status === "recalled").length;
    const miningCount = items.length - readyCount - recalledCount;
    const claimOrder = resolveClaimOrder(plan, analysis, save, nowMs);
    const claimByBay = new Map(claimOrder.takeOrder.map((e) => [e.bay, e]));
    const orderMatters = Boolean(claimOrder.orderMatters && claimOrder.takeOrder.length > 0);
    const firstTakeBay = orderMatters ? claimOrder.takeOrder[0].bay : null;

    const cardsHtml = items
      .map(({ info }) => {
        const coEntry = claimByBay.get(info.bay);
        const hasShiny = info.shinyFossilList.length > 0 || Boolean(coEntry && coEntry.shinyCount > 0);
        const isFirstOrder = orderMatters && firstTakeBay === info.bay;
        const statusChip =
          info.status === "ready"
            ? `<span class="chip is-teal">✅ 可收取</span>`
            : info.status === "recalled"
            ? `<span class="chip is-gold">↩ 已召回</span>`
            : `<span class="chip is-cobalt">⛏️ 挖矿中</span>`;
        const remText =
          info.status === "ready"
            ? "✅ 已完成"
            : info.status === "recalled"
            ? "↩ 已召回"
            : info.endMs > 0
            ? `⏱ 剩 ${formatDuration(info.remainingMs)}`
            : "⏱ 进行中";
        const etaText =
          info.status === "ready"
            ? "可立即领取"
            : info.status === "recalled"
            ? "待领取结算"
            : info.etaClock
            ? `预计 ${info.etaClock} 完成`
            : "";
        const floorText = info.hasRes ? `${info.currentFloor}F → ${info.effectiveFloor}F` : `起点 ${info.fromFloor}F`;

        const teamHtml = info.team.length
          ? `<div class="team-row">${info.team
              .map((m) => {
                const meta = [m.level != null ? `Lv${m.level}` : "", m.rank > 0 ? `R${m.rank}` : "", m.lent ? "助" : ""].filter(Boolean).join(" ");
                const spr = resolveMonSpriteUrl(m.id, m.shiny);
                return `<span class="mon-chip${m.shiny ? " is-shiny" : ""}${m.isMega ? " is-mega" : ""}" title="${escHtml(`${m.shiny ? "★ " : ""}${m.name} ${meta}`)}"><img src="${escHtml(spr)}" alt="" loading="lazy"><b>${escHtml(m.name)}</b>${meta ? `<small class="num">${escHtml(meta)}</small>` : ""}</span>`;
              })
              .join("")}</div>`
          : "";

        const stopTitle = info.lostFoeName ? `${info.lostLabel}（${info.lostFoeName}）` : info.lostLabel;
        const metaHtml = info.hasRes
          ? `<div class="meta-row num"><span>₽${escHtml(fmtInt(info.money))} · ${info.guards}守卫</span><span title="${escHtml(stopTitle)}">${escHtml(info.lostLabel)}</span></div>`
          : "";

        const actionFoot =
          info.status === "ready" || info.status === "recalled"
            ? `<div class="card-foot">
                <span class="card-hint">${isFirstOrder ? "✨ 建议优先领取（保异色化石）" : "点击卡片定位原坑位"}</span>
                <button type="button" class="btn is-xs ${isFirstOrder ? "is-gold" : "is-ok"}" data-act="claim-bay" data-bay="${info.bay}">一键领取</button>
              </div>`
            : `<div class="card-foot"><span class="card-hint">点击卡片进入实况追踪视图</span></div>`;

        return `<article class="live-card is-${info.status}${hasShiny ? " has-shiny" : ""}" data-live-card="${info.bay}" data-live-status="${info.status}" data-live-start="${info.startMs}" data-live-end="${info.endMs}" data-live-recalled="${info.recalled ? "1" : "0"}">
          <div class="card-top">
            <div class="card-top-l">
              <span class="bay-badge num">洞 #${info.bay1}</span>
              ${statusChip}
              <span class="chip is-${escHtml(info.themeTone)}">${escHtml(info.themeLabel)}</span>
              ${renderBand8Chip(info.effectiveFloor)}
              ${hasShiny ? `<span class="chip is-gold" title="领回时含异色化石">✨ 异色化石</span>` : ""}
              ${isFirstOrder ? `<span class="chip is-gold">先领 #1</span>` : ""}
            </div>
            <span class="floor-pill num" data-live-floor="${info.bay}">${escHtml(floorText)}</span>
          </div>
          <div class="eta-box">
            <div class="eta-row">
              <span class="eta-rem num" data-live-rem="${info.bay}">${escHtml(remText)}</span>
              <span class="eta-clock num" data-live-eta="${info.bay}">${escHtml(etaText)}</span>
              ${info.durationMin != null ? `<span class="eta-dur num">共 ${info.durationMin}m</span>` : ""}
            </div>
            <div class="prog-row">
              <span class="num">${info.fromFloor}F起</span>
              <div class="prog-track"><div class="prog-fill" data-live-bar="${info.bay}" style="width:${info.progressPct}%"></div></div>
              <span class="num" data-live-pct="${info.bay}">${info.progressPct}%</span>
            </div>
          </div>
          ${metaHtml}
          ${teamHtml}
          ${renderLiveRewardWall(info)}
          ${actionFoot}
        </article>`;
      })
      .join("");

    const orderHintHtml = orderMatters
      ? `<div class="banner is-warn" data-claim-order-banner="1">✨ 检测到异色化石顺序敏感，建议按顺序领取：${claimOrder.takeOrder
          .map((entry, i) => {
            const shinyTag = entry.shinyCount > 0 ? ` ✨×${entry.shinyCount}` : "";
            return `#${i + 1} 洞${entry.bay1}${shinyTag}`;
          })
          .join(" → ")}</div>`
      : "";

    const collapsedSummaryHtml = uiState.liveFolded
      ? `${orderMatters ? `<span class="chip is-gold" title="异色化石顺序敏感，展开查看建议领取顺序">✨ 顺序领</span>` : ""}${items
          .map(({ info }) => {
            const coEntry = claimByBay.get(info.bay);
            const hasShiny = info.shinyFossilList.length > 0 || Boolean(coEntry && coEntry.shinyCount > 0);
            const shinySuffix = hasShiny ? " ✨" : "";
            const cls =
              info.status === "ready"
                ? "chip is-teal num"
                : info.status === "recalled"
                ? "chip is-gold num"
                : "chip is-cobalt num";
            const floorShort = info.hasRes ? `${info.currentFloor}F→${info.effectiveFloor}F` : `${info.fromFloor}F起`;
            const txt =
              info.status === "ready"
                ? `洞#${info.bay1} 可收取${shinySuffix}`
                : info.status === "recalled"
                ? `洞#${info.bay1} 已召回${shinySuffix}`
                : `洞#${info.bay1} ${floorShort}${info.endMs > 0 ? ` 剩${formatDuration(info.remainingMs)}` : ""}${shinySuffix}`;
            return `<span class="${cls}" data-live-sum="${info.bay}" data-live-status="${info.status}" data-has-shiny="${hasShiny ? "1" : "0"}">${escHtml(txt)}</span>`;
          })
          .join("")}`
      : `${readyCount > 0 ? `<span class="chip is-teal num">✅ 可收取 ${readyCount}</span>` : ""}${miningCount > 0 ? `<span class="chip is-cobalt num">⛏️ 挖矿中 ${miningCount}</span>` : ""}${recalledCount > 0 ? `<span class="chip is-gold num">↩ 已召回 ${recalledCount}</span>` : ""}`;

    const claimableCount = readyCount + recalledCount;
    const claimAllBtnHtml = claimableCount >= 2
      ? `<button type="button" class="btn is-xs ${orderMatters ? "is-gold" : "is-ok"}" data-act="claim-all" ${claimingAll ? "disabled" : ""} title="${orderMatters ? "按推荐顺序依次一键收取全部已完成洞位（保异色化石）" : "依次一键收取全部已完成洞位（免二次确认）"}">${claimingAll ? "收取中…" : `⚡ 一键全收 (${claimableCount})`}</button>`
      : "";

    return `<section class="panel${uiState.liveFolded ? " is-collapsed" : ""}" data-pcg-section="live">
      <div class="panel-head" data-head-toggle="live">
        <div class="head-left">
          <span class="panel-title">⛏️ 当前挖矿实况</span>
          <span class="chip num">${items.length} 洞</span>
          ${collapsedSummaryHtml}
        </div>
        <div class="head-right">
          ${claimAllBtnHtml}
          <button type="button" class="btn is-xs" data-act="toggle-live">${uiState.liveFolded ? "展开" : "收起"}</button>
        </div>
      </div>
      <div class="panel-body">
        ${orderHintHtml}
        <div class="live-grid">${cardsHtml}</div>
      </div>
    </section>`;
  }

  function renderOrderStripHtml(plan, proj, planOnline) {
    const slots = Array.isArray(plan?.slots) ? plan.slots : [];
    if (!slots.length) return "";

    const stepsHtml = slots
      .map((sl, idx) => {
        const ord = isValidNum(sl.order) ? Math.trunc(Number(sl.order)) : idx + 1;
        const bay1 = isValidNum(sl.bay1) ? Math.trunc(Number(sl.bay1)) : (isValidNum(sl.bay) ? Math.trunc(Number(sl.bay)) + 1 : idx + 1);
        const fromF = isValidNum(sl.from) ? Math.trunc(Number(sl.from)) : 1;
        const runNTip = !planOnline && isValidNum(sl.runN) ? ` · 本地序号 #${Math.trunc(Number(sl.runN))}` : "";
        return `${idx > 0 ? '<span class="order-arrow" aria-hidden="true">→</span>' : ""}<span class="order-step-pill num" title="${escHtml(`第 ${ord} 队出发 · 洞 ${bay1} 从 ${fromF}F 起${runNTip}`)}">#${ord} 洞${bay1}(${fromF}F)</span>`;
      })
      .join("");

    const orderList = Array.isArray(proj?.orderList) ? proj.orderList : [];
    let compareHtml = "";
    if (orderList.length > 1) {
      const best = orderList[0];
      const runner = orderList[1];
      const bestScore = isValidNum(best?.score) ? Number(best.score) : null;
      const runnerScore = isValidNum(runner?.score) ? Number(runner.score) : null;
      const scoreGain =
        bestScore !== null && runnerScore !== null
          ? bestScore - runnerScore
          : isValidNum(runner?.deltaScore)
          ? -Number(runner.deltaScore)
          : null;

      const bestFloors = isValidNum(best?.floors) ? Number(best.floors) : null;
      const runnerFloors = isValidNum(runner?.floors) ? Number(runner.floors) : null;
      const floorGain =
        bestFloors !== null && runnerFloors !== null
          ? bestFloors - runnerFloors
          : isValidNum(runner?.deltaFloors)
          ? -Number(runner.deltaFloors)
          : null;

      const hasScoreDiff = scoreGain !== null && Math.abs(scoreGain) >= 0.05;
      const hasFloorDiff = floorGain !== null && Math.abs(floorGain) >= 0.05;
      let deltaSummary = "";
      if (hasScoreDiff || hasFloorDiff) {
        const parts = [];
        if (hasScoreDiff) parts.push(`${fmtSignedDelta(scoreGain)} 分`);
        if (hasFloorDiff) parts.push(`${fmtSignedDelta(floorGain)} 层`);
        const allPositive = (!hasScoreDiff || scoreGain > 0) && (!hasFloorDiff || floorGain > 0);
        deltaSummary = allPositive
          ? `最优序比次优多 ${parts.join(" / ")}`
          : `最优序 vs 次优：${parts.join(" / ")}`;
      } else if (runner?.localTie) {
        deltaSummary = "最优序与次优同分（并列）";
      } else {
        deltaSummary = `已对比 ${orderList.length} 组候选出发序（最优与次优接近）`;
      }

      const rowsHtml = orderList
        .map((cand, idx) => {
          const isBest = Boolean(cand?.isBest || cand?.recommended || idx === 0);
          const bays = Array.isArray(cand?.bays) ? cand.bays : [];
          const starts = Array.isArray(cand?.starts) ? cand.starts : [];
          const oneIdx = cand?.baysOneIndexed !== false;
          const seqTxt = bays.length
            ? bays
                .map((b, bi) => {
                  const bNum = oneIdx ? Math.trunc(Number(b)) : Math.trunc(Number(b)) + 1;
                  const stTxt = isValidNum(starts[bi]) ? `(${Math.round(Number(starts[bi]))}F)` : "";
                  return `#${bi + 1} 洞${bNum}${stTxt}`;
                })
                .join(" → ")
            : `候选 #${idx + 1}`;
          const prefix = isBest ? "★ 最优" : idx === 1 ? "次优" : `备选#${idx + 1}`;
          const metricParts = [];
          if (isValidNum(cand?.score)) metricParts.push(`${fmtDeltaNum(cand.score)} 分`);
          if (isValidNum(cand?.floors)) metricParts.push(`${fmtDeltaNum(cand.floors)} 层`);
          if (!isBest) {
            const dScore = isValidNum(cand?.deltaScore)
              ? Number(cand.deltaScore)
              : isValidNum(cand?.score) && bestScore !== null
              ? Number(cand.score) - bestScore
              : null;
            const dFloors = isValidNum(cand?.deltaFloors)
              ? Number(cand.deltaFloors)
              : isValidNum(cand?.floors) && bestFloors !== null
              ? Number(cand.floors) - bestFloors
              : null;
            const diffParts = [];
            if (dScore !== null && Math.abs(dScore) >= 0.05) diffParts.push(`${fmtSignedDelta(dScore)} 分`);
            if (dFloors !== null && Math.abs(dFloors) >= 0.05) diffParts.push(`${fmtSignedDelta(dFloors)} 层`);
            if (diffParts.length) metricParts.push(`(${diffParts.join(" / ")})`);
            else if (cand?.localTie) metricParts.push("(同分)");
          }
          return `<div class="order-compare-row${isBest ? " is-best" : ""}">
            <span class="num">${escHtml(`${prefix}：${seqTxt}`)}</span>
            <span class="order-compare-metrics num">${escHtml(metricParts.join(" · ") || "—")}</span>
          </div>`;
        })
        .join("");

      compareHtml = `<details class="order-compare" data-order-compare="1">
        <summary class="order-compare-sum">
          <span class="num">${escHtml(deltaSummary)}</span>
          <span class="order-compare-toggle num">对比 ${orderList.length} 组序 ▾</span>
        </summary>
        <div class="order-compare-list">${rowsHtml}</div>
      </details>`;
    }

    return `<div class="order-strip" data-order-strip="1">
      <div class="order-seq-row">
        <span class="chip is-cobalt">出发序</span>
        <span class="order-seq-steps">${stepsHtml}</span>
      </div>
      ${compareHtml}
    </div>`;
  }

  function renderPlannerSection(plan, save) {
    const busy = Boolean(plan?.running || plan?.staging || plan?.dispatching || stagingBay !== null || stagingAll);
    const meta = resolvePlanMeta(plan, save);
    const { goal, precision, useFriends, stableDay, effectiveOnline, planOnline, n0, pendingOrder } = meta;
    const isOnlineMode = plan?.valid ? planOnline : effectiveOnline;
    const proj = plan?.projection || {};
    const quotaText =
      Number(proj.perDay) > 0
        ? `今日 ${proj.sentToday || 0}/${proj.perDay} · 剩 ${proj.remainingRuns || 0} 趟`
        : "";

    const modePillHtml = isOnlineMode
      ? `<span class="chip is-cobalt" data-ug-mode-pill="online" title="多次随机期望模式：按多样本平均层数与期望奖励评估">多次期望</span>`
      : `<span class="chip is-teal num" data-ug-mode-pill="local" title="${escHtml(`本地确定性序号模式（起点 #${n0}）：派遣顺序直接决定各洞种子、层数与奖励`)}">本地序号 #${n0}</span>`;

    const fastOrUnstableWarnHtml =
      precision === "fast" || stableDay === false
        ? `<div class="banner is-warn warn-strip" data-ug-warn="precision">
            <span class="warn-strip-text">⚠ 当前${precision === "fast" ? "处于极速档" : "已关闭全天优化"}，跳过完整顺序精排，层数与奖励未按派遣序最优化。</span>
            <button type="button" class="btn is-xs is-gold" data-act="switch-standard" ${busy ? "disabled" : ""}>切回标准</button>
          </div>`
        : "";

    let outOfOrderWarnHtml = "";
    if (pendingOrder && pendingOrder.outOfOrder) {
      const nextBay1 =
        pendingOrder.next && isValidNum(pendingOrder.next.bay1)
          ? Math.trunc(Number(pendingOrder.next.bay1))
          : pendingOrder.next && isValidNum(pendingOrder.next.bay)
          ? Math.trunc(Number(pendingOrder.next.bay)) + 1
          : null;
      const reasonMsg =
        pendingOrder.reason === "runN" && isValidNum(pendingOrder.expectedRunN)
          ? `派遣序号已偏移：计划下一洞${nextBay1 != null ? ` 洞${nextBay1}` : ""} (#${Math.trunc(Number(pendingOrder.expectedRunN))})，当前 #${Math.trunc(Number(pendingOrder.actualRunN || 0))}，层数与奖励将变化。`
          : nextBay1 != null
          ? `检测到失序派遣：计划下一洞 洞${nextBay1} 尚未先出发，原顺序预测已失准。`
          : "检测到派遣顺序或序号偏移，当前层数与奖励预测可能失准。";
      outOfOrderWarnHtml = `<div class="banner is-warn warn-strip" data-ug-warn="out-of-order">
        <span class="warn-strip-text">⚠ ${escHtml(reasonMsg)}</span>
        <button type="button" class="btn is-xs is-gold" data-act="plan-recompute" ${busy ? "disabled" : ""}>重算</button>
      </div>`;
    }

    const noticeHtml =
      inlineNotice && inlineNotice.until > Date.now()
        ? `<div class="banner is-${inlineNotice.kind === "ok" ? "ok" : inlineNotice.kind === "err" ? "err" : "warn"}">${escHtml(inlineNotice.text)}</div>`
        : "";

    const ds = plan?.dispatchStatus || null;
    const dsFresh = Boolean(ds && (!ds.updatedAt || Date.now() - Number(ds.updatedAt) < 15000));
    const dispatchBanner =
      ds && ds.active && ds.message
        ? `<div class="banner is-ok">🚀 ${escHtml(ds.message)}</div>`
        : !noticeHtml && ds && ds.done && ds.error && dsFresh
        ? `<div class="banner is-err">${escHtml(ds.error)}</div>`
        : plan?.error
        ? `<div class="banner is-err">${escHtml(plan.error)}</div>`
        : "";

    let progressHtml = "";
    if (plan?.running) {
      const pi = plan.progressInfo || {};
      const pct = Math.max(0, Math.min(100, Number(pi.pct) || 0));
      progressHtml = `<div class="plan-prog">
        <div class="plan-prog-top">
          <span>正在演算每日地下规划… ${escHtml(pi.stage || plan.progress || "")}</span>
          <span class="num">${pi.total > 0 ? `${pi.used}/${pi.total} (${pct}%)` : `${pct}%`}</span>
        </div>
        <div class="prog-track"><div class="prog-fill" style="width:${pct}%"></div></div>
      </div>`;
    }

    let bodyPlanHtml = "";
    if (plan && plan.valid && Array.isArray(plan.slots) && plan.slots.length > 0) {
      const ms = plan.megaSummary || { total: 0, ready: 0, needEquip: 0, blocked: 0 };
      const unresolved = (plan.megaConflicts || []).filter((c) => c.status !== "ready");
      const megaPill =
        ms.blocked > 0
          ? `<span class="chip is-red is-btn" data-act="jump-mega" data-status="blocked_by_other" data-holder="${escHtml(unresolved.find((c) => c.status === "blocked_by_other")?.holderName || "")}" title="点击前往 PC 定位占用者">⛔ Mega冲突 ${ms.blocked}${ms.needEquip > 0 ? ` · 待装 ${ms.needEquip}` : ""}</span>`
          : ms.needEquip > 0
          ? `<span class="chip is-gold is-btn" data-act="jump-mega" data-status="need_equip" title="点击前往超级石盒装备">⚠ Mega待装 ${ms.needEquip}</span>`
          : `<span class="chip is-teal">✅ Mega就绪${ms.ready > 0 ? ` (${ms.ready})` : ""}</span>`;

      const conflictChipsHtml =
        unresolved.length > 0
          ? `<div class="conflict-list">${unresolved
              .map((c) => {
                const isBlocked = c.status === "blocked_by_other";
                const lbl = isBlocked
                  ? `⛔ ${c.stoneName}（在 ${c.holderName} 身上 → 给 ${c.baseName}）`
                  : `⚠ ${c.stoneName}（库存已有 → 给 ${c.baseName}）`;
                return `<button type="button" class="chip is-btn ${isBlocked ? "is-red" : "is-gold"}" data-act="jump-mega" data-status="${escHtml(c.status)}" data-holder="${escHtml(c.holderName || "")}" title="点击跳转处理">${escHtml(lbl)}</button>`;
              })
              .join("")}</div>`
          : "";

      const remProj = proj.remainingProjection || proj;
      const remRuns = Number(proj.remainingRuns) > 0 ? Math.round(Number(proj.remainingRuns)) : plan.slots.length;
      const summaryLoot = renderPlanLootWall(remProj.geodes, remProj.totalCandy ?? remProj.candy);
      const earned = proj.todayEarned || null;
      const earnedRuns = Number(proj.collectedToday ?? earned?.runs ?? 0);
      const hasEarnedLoot = Boolean(
        earned &&
          ((Array.isArray(earned.geodes) && earned.geodes.some((v) => Number(v) > 0)) ||
            Number(earned.totalCandy ?? earned.candy ?? 0) > 0)
      );
      const fullDay = proj.fullDayTotal || null;
      const fullDayLoot = fullDay && (earnedRuns > 0 || hasEarnedLoot)
        ? renderPlanLootWall(fullDay.geodes, fullDay.totalCandy ?? fullDay.candy)
        : "";
      const fullDayHtml = fullDayLoot
        ? `<div class="plan-summary-sub">
            <span class="chip is-teal num" title="${escHtml(`已领${earnedRuns > 0 ? ` ${earnedRuns} 趟` : ""} + 余 ${remRuns} 趟预计`)}">今日总计（含已领${earnedRuns > 0 ? ` ${earnedRuns} 趟` : ""}）</span>
            ${fullDayLoot}
          </div>`
        : "";

      const orderStripHtml = renderOrderStripHtml(plan, proj, planOnline);

      const slotsHtml = plan.slots
        .map((sl, idx) => {
          const isExactSlot = typeof sl.exact === "boolean" ? sl.exact : !planOnline;
          const primaryFloors = isExactSlot
            ? (isValidNum(sl.floors) ? Number(sl.floors) : (isValidNum(sl.meanFloors) ? Number(sl.meanFloors) : null))
            : (isValidNum(sl.meanFloors) ? Number(sl.meanFloors) : (isValidNum(sl.floors) ? Number(sl.floors) : null));
          const hasP20 = sl.p20Floors != null && Number.isFinite(Number(sl.p20Floors));
          const p20Val = hasP20 ? Math.round(Number(sl.p20Floors)) : null;
          const floorBase = primaryFloors != null ? `${isExactSlot ? "精确" : "均"} ${primaryFloors}F` : "";
          const floorTxt = floorBase
            ? (hasP20 ? `${floorBase} · P20 ${p20Val}F` : floorBase)
            : (hasP20 ? `P20 ${p20Val}F` : "");
          const floorTitle = isExactSlot
            ? (hasP20
                ? `精确 ${primaryFloors}F（按 #1→#N 顺序出发实测；多样本保守下限 P20 ${p20Val}F）`
                : `精确 ${primaryFloors}F（需按 #1→#N 顺序出发）`)
            : (hasP20 ? `预计平均 ${primaryFloors}F · 保守下限 P20 ${p20Val}F（80% 概率不低于此层）` : "");
          const durTxt = sl.tripMin != null ? `约 ${formatDuration(sl.tripMin * 60000)}` : "";
          const teamHtml = (sl.team || [])
            .map((m) => {
              const spr = resolveMonSpriteUrl(m.id, m.shiny);
              const metaStr = [`Lv${m.level}`, m.rank > 0 ? `R${m.rank}` : "", m.lent ? "助" : ""].filter(Boolean).join(" ");
              return `<span class="mon-chip${m.shiny ? " is-shiny" : ""}${m.isMega ? " is-mega" : ""}" title="${escHtml(`${m.shiny ? "★ " : ""}${m.name} ${metaStr}${m.tasteText ? ` · ${m.tasteText}` : ""}`)}"><img src="${escHtml(spr)}" alt="" loading="lazy"><b>${escHtml(m.name)}</b><small class="num">${escHtml(metaStr)}</small></span>`;
            })
            .join("");
          const lootWall = renderPlanLootWall(sl.geodesArr, sl.candy);
          const themeMeta = UG_THEME_META[String(sl.theme || "").toLowerCase()] || { label: sl.themeName || sl.theme, tone: "slate" };
          const isStagingThis = stagingBay === sl.bay;
          const ordNum = isValidNum(sl.order) ? Math.trunc(Number(sl.order)) : idx + 1;
          const bay1Num = isValidNum(sl.bay1) ? Math.trunc(Number(sl.bay1)) : (isValidNum(sl.bay) ? Math.trunc(Number(sl.bay)) + 1 : idx + 1);
          const runNVal = !planOnline && isValidNum(sl.runN) ? Math.trunc(Number(sl.runN)) : null;
          const runNBadgeHtml =
            runNVal !== null
              ? `<span class="run-badge num" data-slot-runn="${runNVal}" title="${escHtml(`本洞对应本地出发序号 #${runNVal}（需按 #1→#N 顺序出发命中该种子）`)}">序号 #${runNVal}</span>`
              : "";

          return `<article class="plan-card" data-plan-card="${sl.bay}">
            <div class="card-top">
              <div class="card-top-l">
                <span class="order-num num">#${ordNum}</span>
                ${runNBadgeHtml}
                <span class="bay-badge num">洞 ${bay1Num}</span>
                <span class="chip is-${escHtml(themeMeta.tone)}">${escHtml(sl.themeName || themeMeta.label)}</span>
                <span class="chip is-gold num">${sl.from}F起</span>
                ${renderBand8Chip(primaryFloors)}
              </div>
              <span class="floor-pill num"${floorTitle ? ` title="${escHtml(floorTitle)}"` : ""}>${escHtml([floorTxt, durTxt].filter(Boolean).join(" · ") || "—")}</span>
            </div>
            <div class="team-row">${teamHtml}</div>
            ${lootWall}
            <div class="card-foot">
              <span class="card-hint">${sl.friendBonus > 0 ? `好友加成 +${Math.round(sl.friendBonus * 100)}%` : "点击定位该坑洞"}</span>
              <button type="button" class="btn is-xs is-primary" data-act="stage-bay" data-bay="${sl.bay}" ${busy ? "disabled" : ""}>${isStagingThis ? "上阵中…" : "上阵此洞"}</button>
            </div>
          </article>`;
        })
        .join("");

      bodyPlanHtml = `
        <div class="plan-summary">
          <div class="plan-summary-main">
            <div class="head-left">
              <span class="chip is-cobalt num" title="仅计今日剩余趟次预计收益，不含已领历史趟次">今日余 ${remRuns} 趟预计</span>
              ${summaryLoot}
              ${megaPill}
            </div>
            ${fullDayHtml}
          </div>
          <div class="head-right">
            <button type="button" class="btn" data-act="stage-all" ${busy ? "disabled" : ""}>${plan.staging || stagingAll ? "上阵中…" : "仅上阵全部"}</button>
            <button type="button" class="btn is-ok" data-act="depart-all" ${busy ? "disabled" : ""}>${plan.dispatching ? "派遣中…" : "一键按序出发"}</button>
          </div>
        </div>
        ${conflictChipsHtml}
        ${orderStripHtml}
        <div class="plan-slots">${slotsHtml}</div>
      `;
    } else if (!plan?.running) {
      bodyPlanHtml = `<div class="empty-note">点击「生成规划」演算推荐出发顺序、最佳起始层与晶洞收益，支持单洞上阵或一键按序出发。</div>`;
    }

    const friendsTip = plan?.friends?.loaded
      ? `已加载 ${plan.friends.total} 只好友助战（V阶可用 ${plan.friends.availableV} 只）`
      : "勾选后规划将计入好友助战";

    const headRunningPct = plan?.running ? Math.max(0, Math.min(100, Number(plan.progressInfo?.pct) || 0)) : 0;
    const headMs = plan?.megaSummary || { blocked: 0, needEquip: 0 };
    const headStatusHtml = plan?.running
      ? `<span class="chip is-cobalt num">演算中 ${headRunningPct}%</span>`
      : plan?.dispatchStatus?.active
      ? `<span class="chip is-teal">🚀 派遣中</span>`
      : plan?.valid && plan.slots?.length
      ? `<span class="chip is-teal num">已就绪 ${plan.slots.length} 队</span>${
          uiState.planFolded && pendingOrder?.outOfOrder
            ? `<span class="chip is-gold">⚠ 失序</span>`
            : ""
        }${
          uiState.planFolded && headMs.blocked > 0
            ? `<span class="chip is-red num">⛔ Mega冲突 ${headMs.blocked}</span>`
            : uiState.planFolded && headMs.needEquip > 0
            ? `<span class="chip is-gold num">⚠ Mega待装 ${headMs.needEquip}</span>`
            : ""
        }`
      : "";

    return `<section class="panel${uiState.planFolded ? " is-collapsed" : ""}" data-pcg-section="plan">
      <div class="panel-head" data-head-toggle="plan">
        <div class="head-left">
          <span class="panel-title">🗺️ 每日地下规划</span>
          ${modePillHtml}
          ${quotaText ? `<span class="chip num">${escHtml(quotaText)}</span>` : ""}
          ${headStatusHtml}
        </div>
        <div class="head-right">
          ${
            plan?.running
              ? `<button type="button" class="btn is-xs is-danger" data-act="plan-cancel">取消演算</button>`
              : `<button type="button" class="btn is-xs is-primary" data-act="plan-run" ${busy ? "disabled" : ""}>生成规划</button>`
          }
          <button type="button" class="btn is-xs" data-act="toggle-plan">${uiState.planFolded ? "展开" : "收起"}</button>
        </div>
      </div>
      <div class="panel-body">
        <div class="ctrl-row">
          <select class="sel" data-cfg="goal" aria-label="优先收益目标" ${busy ? "disabled" : ""}>
            ${UG_GOAL_OPTIONS.map((o) => `<option value="${o.key}"${goal === o.key ? " selected" : ""}>${escHtml(o.label)}</option>`).join("")}
          </select>
          <select class="sel" data-cfg="precision" aria-label="演算精度" ${busy ? "disabled" : ""}>
            ${UG_PRECISION_OPTIONS.map((o) => `<option value="${o.key}"${precision === o.key ? " selected" : ""}>${escHtml(o.label)}</option>`).join("")}
          </select>
          <label class="chk-pill" title="${escHtml(friendsTip)}">
            <input type="checkbox" data-cfg="useFriends" ${useFriends ? "checked" : ""} ${busy ? "disabled" : ""}>
            <span>好友助战</span>
          </label>
        </div>
        ${fastOrUnstableWarnHtml}
        ${outOfOrderWarnHtml}
        ${noticeHtml}
        ${dispatchBanner}
        ${progressHtml}
        ${bodyPlanHtml}
      </div>
    </section>`;
  }

  function computeRenderSig(save, plan, nowMs, analysis) {
    const slots = Array.isArray(save?.under?.slots) ? save.under.slots : [];
    const slotSig = slots.map((s) => {
      const fl = computeLiveFloor(s, nowMs);
      return [s.id ?? s.start, s.bay, s.theme, fl.status || (fl.recalled ? "r" : fl.doneByTime ? "d" : "m"), fl.currentFloor, fl.effectiveFloor, s.end];
    });
    const meta = resolvePlanMeta(plan, save);
    const claimOrder = resolveClaimOrder(plan, analysis, save, nowMs);
    const claimSig = [
      Boolean(claimOrder.orderMatters),
      claimOrder.takeOrder.map((e) => [e.bay, e.shinyCount ?? null, e.freshShinyCount ?? null, e.fossilCount ?? null])
    ];
    const po = meta.pendingOrder;
    const pendingSig = po
      ? [
          Boolean(po.outOfOrder),
          po.reason || "",
          po.expectedRunN ?? null,
          po.actualRunN ?? null,
          po.next ? [po.next.idx ?? null, po.next.bay ?? null, po.next.runN ?? null, po.next.from ?? null] : null,
          Array.isArray(po.remainingBays) ? po.remainingBays : []
        ]
      : null;
    const orderListSig = Array.isArray(plan?.projection?.orderList)
      ? plan.projection.orderList.map((o) => [
          o.bays || null,
          o.starts || null,
          o.score ?? null,
          o.floors ?? null,
          o.deltaScore ?? null,
          o.deltaFloors ?? null,
          Boolean(o.localTie)
        ])
      : [];
    const planSig = plan
      ? [
          plan.running,
          plan.staging,
          plan.dispatching,
          plan.valid,
          meta.goal,
          meta.precision,
          meta.useFriends,
          meta.stableDay,
          meta.floorMode,
          meta.effectiveOnline,
          meta.planOnline,
          meta.n0,
          pendingSig,
          plan.computedAt,
          plan.error,
          plan.progressInfo?.used,
          plan.progressInfo?.total,
          plan.progressInfo?.stage,
          plan.dispatchStatus?.active,
          plan.dispatchStatus?.done,
          plan.dispatchStatus?.error,
          plan.dispatchStatus?.message,
          plan.dispatchStatus?.updatedAt,
          plan.projection?.sentToday,
          plan.projection?.collectedToday,
          plan.projection?.remainingRuns,
          orderListSig,
          (plan.slots || []).map((x) => [x.order ?? null, x.bay, x.from, x.runN ?? null, x.theme, x.score, x.floors ?? null, x.meanFloors, x.p20Floors]),
          (plan.megaConflicts || []).map((c) => [c.uid, c.status])
        ]
      : [meta.goal, meta.precision, meta.stableDay, meta.floorMode, meta.effectiveOnline, meta.n0];
    const noticeSig = inlineNotice && inlineNotice.until > Date.now() ? `${inlineNotice.kind}:${inlineNotice.text}` : "";
    return JSON.stringify([uiState.liveFolded, uiState.planFolded, stagingBay, stagingAll, claimingAll, meta.liveN, slotSig, claimSig, planSig, noticeSig]);
  }

  function patchLiveTimers() {
    if (!checkAlive()) return;
    if (!shadow || !hostEl || hostEl.hidden) return;
    const save = readLiveSave();
    const rawSlots = Array.isArray(save?.under?.slots) ? save.under.slots : [];
    if (!rawSlots.length) return;
    const nowMs = getNowMs();
    let statusFlipped = false;

    for (const slot of rawSlots) {
      const bay = isValidNum(slot?.bay) ? Math.trunc(Number(slot.bay)) : 0;
      const card = shadow.querySelector(`[data-live-card="${bay}"]`);
      const sumEl = shadow.querySelector(`[data-live-sum="${bay}"]`);
      if (!card && !sumEl) {
        statusFlipped = true;
        continue;
      }
      const fl = computeLiveFloor(slot, nowMs);
      const nextStatus = fl.recalled ? "recalled" : fl.doneByTime ? "ready" : "mining";
      const curStatus = card ? card.dataset.liveStatus : sumEl?.dataset?.liveStatus;
      if (curStatus !== nextStatus) {
        statusFlipped = true;
        continue;
      }
      if (nextStatus !== "mining") continue;

      const remMs = fl.endMs > 0 ? Math.max(0, fl.endMs - nowMs) : 0;
      const totalMs = fl.endMs > fl.startMs ? fl.endMs - fl.startMs : 0;
      const pct = totalMs > 0 ? Math.max(0, Math.min(99, Math.round((Math.max(0, fl.refMs - fl.startMs) / totalMs) * 100))) : 0;

      if (card) {
        const remEl = shadow.querySelector(`[data-live-rem="${bay}"]`);
        const etaEl = shadow.querySelector(`[data-live-eta="${bay}"]`);
        const flEl = shadow.querySelector(`[data-live-floor="${bay}"]`);
        const barEl = shadow.querySelector(`[data-live-bar="${bay}"]`);
        const pctEl = shadow.querySelector(`[data-live-pct="${bay}"]`);

        if (remEl && fl.endMs > 0) remEl.textContent = `⏱ 剩 ${formatDuration(remMs)}`;
        if (etaEl && fl.endMs > 0) etaEl.textContent = `预计 ${formatEtaClock(fl.endMs, nowMs)} 完成`;
        if (flEl && fl.hasRes) flEl.textContent = `${fl.currentFloor}F → ${fl.effectiveFloor}F`;
        if (barEl) barEl.style.width = `${pct}%`;
        if (pctEl) pctEl.textContent = `${pct}%`;
      }
      if (sumEl) {
        const floorShort = fl.hasRes ? `${fl.currentFloor}F→${fl.effectiveFloor}F` : `${fl.fromFloor}F起`;
        const shinySuffix = sumEl.dataset.hasShiny === "1" ? " ✨" : "";
        sumEl.textContent = `洞#${bay + 1} ${floorShort}${fl.endMs > 0 ? ` 剩${formatDuration(remMs)}` : ""}${shinySuffix}`;
      }
    }

    if (statusFlipped) render(true);
  }

  function render(force) {
    if (!checkAlive()) return;
    if (!enabled) {
      unmount();
      return;
    }
    if (!mount()) return;
    purgeDuplicateHosts(hostEl);
    syncThemeAttr();

    const active = isUndergroundActive();
    hostEl.hidden = !active;
    if (!active || !rootEl) return;

    const save = readLiveSave();
    if (!save || !save.under) {
      if (lastRenderSig !== "nosave") {
        lastRenderSig = "nosave";
        rootEl.innerHTML = "";
      }
      return;
    }

    const nowMs = getNowMs();
    const plan = getPlanSnapshot();
    let analysis = null;
    try {
      const P = getPCC();
      if (P && P.underground && typeof P.underground.analyze === "function") {
        analysis = P.underground.analyze(save, nowMs);
      }
    } catch {}

    const sig = computeRenderSig(save, plan, nowMs, analysis);
    if (!force && sig === lastRenderSig) {
      patchLiveTimers();
      return;
    }
    lastRenderSig = sig;

    // Strict single render: exactly 0 or 1 live section + 1 planner section inside the single #ug-wrap
    const liveHtml = renderLiveBaysSection(save, nowMs, analysis, plan);
    const planHtml = renderPlannerSection(plan, save);
    rootEl.innerHTML = liveHtml + planHtml;
  }

  // ---------------------------------------------------------------------------
  // 7. Shadow Event Delegation & Mounting / Observers
  // ---------------------------------------------------------------------------
  function bindShadowEvents() {
    if (!shadow || shadow.__pcgBound) return;
    shadow.__pcgBound = true;

    shadow.addEventListener("click", (ev) => {
      if (!checkAlive()) return;
      const target = ev.target;
      if (!target || typeof target.closest !== "function") return;

      const actBtn = target.closest("[data-act]");
      if (actBtn) {
        ev.stopPropagation();
        const act = actBtn.dataset.act;
        if (act === "toggle-live") {
          uiState.liveFolded = !uiState.liveFolded;
          saveUiState();
          render(true);
          return;
        }
        if (act === "toggle-plan") {
          uiState.planFolded = !uiState.planFolded;
          saveUiState();
          render(true);
          return;
        }
        if (act === "claim-bay") {
          const bay = Number(actBtn.dataset.bay);
          const curSave = readLiveSave();
          const nowMs = getNowMs();
          let analysis = null;
          try {
            const P = getPCC();
            if (P?.underground?.analyze) analysis = P.underground.analyze(curSave, nowMs);
          } catch {}
          const claimOrder = resolveClaimOrder(getPlanSnapshot(), analysis, curSave, nowMs);
          clickClaimBay(bay, claimOrder);
          return;
        }
        if (act === "claim-all") {
          claimAllReadyBays();
          return;
        }
        if (act === "switch-standard") {
          dispatchUgCmd("PCG_UG_PLAN_CONFIG", { patch: { precision: "standard", stableDay: true } }).then((res) => {
            if (!checkAlive()) return;
            if (res && !res.ok && res.error) setNotice("err", res.error);
            else render(true);
          });
          return;
        }
        if (act === "plan-run" || act === "plan-recompute") {
          if (uiState.planFolded) {
            uiState.planFolded = false;
            saveUiState();
          }
          dispatchUgCmd("PCG_UG_PLAN_RUN").then((res) => {
            if (!checkAlive()) return;
            if (res && !res.ok && res.error) setNotice("err", res.error);
            else render(true);
          });
          return;
        }
        if (act === "plan-cancel") {
          dispatchUgCmd("PCG_UG_PLAN_CANCEL").then(() => {
            if (checkAlive()) render(true);
          });
          return;
        }
        if (act === "stage-bay") {
          stageSinglePlannedBay(Number(actBtn.dataset.bay));
          return;
        }
        if (act === "stage-all") {
          stageAllPlannedBays();
          return;
        }
        if (act === "depart-all") {
          dismissOfflineRecapSafe().then(() => {
            if (!checkAlive()) return;
            return dispatchUgCmd("PCG_UG_DISPATCH", { payload: { mode: "stageAndDepart" } }).then((res) => {
              if (!checkAlive()) return;
              if (res && !res.ok) {
                if (res.waitingForMega) setNotice("warn", "存在未就绪 Mega 石（规划已保留），点击上方橙/红色 Mega 徽章可直达处理。", 7000);
                else if (res.error) setNotice("err", res.error, 8000);
              }
              render(true);
            });
          });
          return;
        }
        if (act === "jump-mega") {
          jumpToMegaConflict(actBtn.dataset.status, actBtn.dataset.holder || "");
          return;
        }
      }

      const headToggle = target.closest("[data-head-toggle]");
      if (headToggle && !target.closest("button, select, input, label, a")) {
        const which = headToggle.dataset.headToggle;
        if (which === "live") {
          uiState.liveFolded = !uiState.liveFolded;
          saveUiState();
          render(true);
          return;
        }
        if (which === "plan") {
          uiState.planFolded = !uiState.planFolded;
          saveUiState();
          render(true);
          return;
        }
      }

      const precBtn = target.closest("[data-cfg-prec]");
      if (precBtn && !precBtn.disabled) {
        ev.stopPropagation();
        dispatchUgCmd("PCG_UG_PLAN_CONFIG", { patch: { precision: precBtn.dataset.cfgPrec } }).then(() => {
          if (checkAlive()) render(true);
        });
        return;
      }

      const liveCard = target.closest("[data-live-card]");
      if (liveCard) {
        const bay = Number(liveCard.dataset.liveCard);
        if (liveCard.dataset.liveStatus === "mining") clickFollowBay(bay);
        else scrollAndPulseBay(bay);
        return;
      }

      const planCard = target.closest("[data-plan-card]");
      if (planCard) {
        scrollAndPulseBay(Number(planCard.dataset.planCard));
      }
    });

    shadow.addEventListener("change", (ev) => {
      if (!checkAlive()) return;
      const target = ev.target;
      if (!target || !target.dataset) return;
      if (target.dataset.cfg === "goal") {
        dispatchUgCmd("PCG_UG_PLAN_CONFIG", { patch: { goal: target.value } }).then(() => {
          if (checkAlive()) render(true);
        });
      } else if (target.dataset.cfg === "precision") {
        dispatchUgCmd("PCG_UG_PLAN_CONFIG", { patch: { precision: target.value } }).then(() => {
          if (checkAlive()) render(true);
        });
      } else if (target.dataset.cfg === "useFriends") {
        dispatchUgCmd("PCG_UG_PLAN_CONFIG", { patch: { useFriends: Boolean(target.checked) } }).then(() => {
          if (checkAlive()) render(true);
        });
      }
    });
  }

  function isOwnMutation(records) {
    if (!records || !records.length) return false;
    for (const r of records) {
      if (r.target === hostEl || r.target?.getAttribute?.(GEN_ATTR) === MY_GEN) continue;
      if (r.type === "childList") {
        const added = Array.from(r.addedNodes || []);
        const removed = Array.from(r.removedNodes || []);
        // If our own host was removed, never ignore — we must re-mount!
        if (hostEl && removed.includes(hostEl)) return false;
        // If any foreign host duplicate was added, never ignore — we must purge it!
        const hasForeignHost = added.some(
          (n) =>
            n &&
            n !== hostEl &&
            n.nodeType === 1 &&
            (n.id === HOST_ID || n.getAttribute?.(EMBED_ATTR) === EMBED_VAL)
        );
        if (hasForeignHost) return false;
        const all = [...added, ...removed];
        if (all.length > 0 && all.every((n) => n === hostEl || (n?.nodeType === 1 && n.getAttribute?.("data-pcg-own") === "1"))) {
          continue;
        }
      }
      return false;
    }
    return true;
  }

  function ensureThemeObserver() {
    if (!checkAlive() || !enabled || themeObs || typeof MutationObserver !== "function" || !document.documentElement) {
      return;
    }
    themeObs = new MutationObserver(() => {
      if (!checkAlive() || !enabled) return;
      syncThemeAttr();
      render(false);
    });
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class", GEN_ATTR]
    });
  }

  function mount() {
    if (!checkAlive() || !enabled) return false;
    const scr = document.getElementById("screen-underground");
    const ugRoot = document.getElementById("ug-root");
    if (!scr || !ugRoot) return false;
    const mountParent = ugRoot.parentNode || scr;
    if (!mountParent) return false;

    screenEl = scr;
    ugRootEl = ugRoot;

    if (!hostEl || !hostEl.shadowRoot) {
      purgeDuplicateHosts(null);
      hostEl = document.createElement("div");
      hostEl.id = HOST_ID;
      hostEl.setAttribute("data-pcg-own", "1");
      hostEl.setAttribute(EMBED_ATTR, EMBED_VAL);
      hostEl.setAttribute(GEN_ATTR, MY_GEN);
      shadow = hostEl.attachShadow({ mode: "open" });
      shadow.innerHTML = `<style>${SHADOW_CSS}</style><div class="ug-wrap" id="ug-wrap"></div>`;
      rootEl = shadow.getElementById("ug-wrap");
      bindShadowEvents();
    } else {
      purgeDuplicateHosts(hostEl);
      if (hostEl.getAttribute(EMBED_ATTR) !== EMBED_VAL) hostEl.setAttribute(EMBED_ATTR, EMBED_VAL);
      if (hostEl.getAttribute(GEN_ATTR) !== MY_GEN) hostEl.setAttribute(GEN_ATTR, MY_GEN);
      shadow = hostEl.shadowRoot;
      rootEl = shadow.getElementById("ug-wrap");
    }

    syncThemeAttr();

    // Mount strictly as a static sibling OUTSIDE #ug-root (right before #ug-root inside #screen-underground)
    // so Ht() / a.UI.morph(#ug-root, ...) NEVER touches or removes #pcg-embed-ug.
    if (hostEl.parentNode !== mountParent || hostEl.nextSibling !== ugRoot) {
      mountParent.insertBefore(hostEl, ugRoot);
    }

    if (typeof MutationObserver === "function") {
      if (!screenObs || observedScreenEl !== scr) {
        if (screenObs) screenObs.disconnect();
        observedScreenEl = scr;
        screenObs = new MutationObserver((records) => {
          if (!checkAlive() || !enabled) return;
          if (isOwnMutation(records)) return;
          if (!hostEl?.isConnected) mount();
          render(false);
        });
        screenObs.observe(scr, {
          attributes: true,
          attributeFilter: ["class", "hidden"],
          childList: true
        });
      }
      ensureThemeObserver();
    }

    if (!tickTimer) {
      tickTimer = root.PCG_QOL.pollUI(() => {
        if (!checkAlive()) return;
        if (document.hidden || !enabled || !isUndergroundActive()) return;
        purgeDuplicateHosts(hostEl);
        const raw = readRawSave();
        if (raw && raw !== lastRawSave) {
          lastRawSave = raw;
          render(false);
        } else if (inlineNotice && inlineNotice.until <= Date.now()) {
          inlineNotice = null;
          render(true);
        } else {
          patchLiveTimers();
        }
      }, 1000, false, () => isUndergroundActive() ? 0 : 4000);
    }

    return true;
  }

  function unmount(opts) {
    const superseded = Boolean(opts && opts.superseded);
    if (tickTimer) {
      tickTimer();
      tickTimer = 0;
    }
    if (pulseTimer) {
      root.clearTimeout(pulseTimer);
      pulseTimer = 0;
    }
    if (bootObs) {
      bootObs.disconnect();
      bootObs = null;
    }
    if (screenObs) {
      screenObs.disconnect();
      screenObs = null;
    }
    observedScreenEl = null;
    if (themeObs) {
      themeObs.disconnect();
      themeObs = null;
    }
    if (hostEl) {
      if (!superseded || hostEl.getAttribute?.(GEN_ATTR) === MY_GEN) {
        hostEl.remove();
      }
      hostEl = null;
      shadow = null;
      rootEl = null;
    }
    if (!superseded) {
      purgeDuplicateHosts(null);
      dedupeById(PAGE_STYLE_ID, null);
    }
    screenEl = null;
    ugRootEl = null;
    lastRenderSig = "";
  }

  function ensureBoot() {
    if (!checkAlive()) return;
    if (!enabled) {
      unmount();
      return;
    }
    ensureThemeObserver();
    if (mount()) {
      render(true);
      return;
    }
    if (!bootObs && typeof MutationObserver === "function") {
      const target = document.body || document.documentElement;
      if (target) {
        bootObs = new MutationObserver((records) => {
          if (!checkAlive() || !enabled || isOwnMutation(records)) return;
          if (mount()) {
            bootObs.disconnect();
            bootObs = null;
            render(true);
          }
        });
        bootObs.observe(target, { childList: true, subtree: true });
      }
    }
  }

  function onPlanUpdated() {
    if (checkAlive() && enabled && isUndergroundActive()) render(true);
  }

  function onStorage(ev) {
    if (checkAlive() && !document.hidden && ev && ev.key === "gachamon-save-v1" && enabled && isUndergroundActive()) {
      render(false);
    }
  }

  function onVisibilityChange() {
    if (checkAlive() && !document.hidden && enabled && isUndergroundActive()) render(true);
  }

  function applyPrefs(prefs) {
    if (!checkAlive()) return;
    const nextOneClick = !prefs || prefs.ugOneClickClaim !== false;
    oneClickClaimEnabled = nextOneClick;
    syncNativeOneClickListener();
    const next = !prefs || prefs.pageEmbeds !== false;
    if (next === enabled && (next ? Boolean(hostEl?.isConnected || bootObs) : !hostEl)) {
      return;
    }
    enabled = next;
    if (enabled) ensureBoot();
    else unmount();
  }

  function teardown(opts) {
    if (isDestroyed) return;
    const superseded = Boolean((opts && opts.superseded) || isSuperseded());
    isDestroyed = true;
    enabled = false;
    oneClickClaimEnabled = false;
    claimingAll = false;
    pendingPaidBays.clear();
    lastPaidHighlights.clear();
    stopPaidWatcher();
    if (claimToastTimer) {
      root.clearTimeout(claimToastTimer);
      claimToastTimer = 0;
    }
    if (!superseded) {
      dedupeById(CLAIM_TOAST_ID, null);
    }
    if (nativeTakeListenerBound) {
      nativeTakeListenerBound = false;
      document.removeEventListener("click", onNativeUgTakeClick, true);
    }
    root.removeEventListener("pcc-ug-plan-updated", onPlanUpdated);
    root.removeEventListener("storage", onStorage);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    if (typeof unsubPrefs === "function") {
      try { unsubPrefs(); } catch {}
      unsubPrefs = null;
    }
    if (stagingBay !== null) {
      stagingBay = null;
      const mtx = root.__PCC_MUTEX__ || (getQol() && getQol().mutex);
      try { mtx?.release?.(STAGE_MUTEX_OWNER); } catch {}
    }
    if (embedStagingCount > 0) {
      embedStagingCount = 0;
      root.PCG_EMBED_UG_STAGING = false;
    }
    stagingAll = false;
    unmount({ superseded });
    if (root.__PCG_EMBED_UG_TEARDOWN__ === teardown) {
      delete root.__PCG_EMBED_UG_TEARDOWN__;
    }
  }

  root.__PCG_EMBED_UG_TEARDOWN__ = teardown;

  root.addEventListener("pcc-ug-plan-updated", onPlanUpdated);
  root.addEventListener("storage", onStorage);
  document.addEventListener("visibilitychange", onVisibilityChange);

  const qol = getQol();
  if (qol) {
    unsubPrefs = qol.onPrefsChange((prefs, changedKeys) => {
      if (!checkAlive()) return;
      if (!changedKeys || changedKeys.includes("pageEmbeds") || changedKeys.includes("ugOneClickClaim")) {
        applyPrefs(prefs);
      }
    });
    qol.ready().then((prefs) => {
      if (checkAlive()) applyPrefs(prefs);
    });
  } else {
    syncNativeOneClickListener();
    ensureBoot();
  }

  root.PCG_EMBED_UG = Object.freeze({
    __initialized: true,
    generation: MY_GEN,
    isActive: () => Boolean(!isDestroyed && enabled && hostEl && hostEl.isConnected),
    render: () => render(true),
    unmount,
    destroy: teardown,
    applyPrefs,
    clickClaimBay,
    claimAllReadyBays,
    armAutoConfirmPaid,
    extractPaidHighlights,
    computeLiveFloor,
    summarizeLiveSlot,
    resolveUgIconUrl,
    UG_BUNDLED_ICONS
  });
})(typeof window !== "undefined" ? window : globalThis);
