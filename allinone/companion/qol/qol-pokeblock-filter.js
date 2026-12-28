/* Poke'Catch Unified MV3 — Native PC/Event Filter Extension, Card Taste Badges & Rainbow Pokéblock Forecast
 * Ported cleanly from GreasyFork 609205 PKC_POKEBLOCK_AND_FILTER_MODULE:
 *  - Extends native PC (#pc-sf) and Event Picker (#evt-sf + #evt-lend) filter menus with:
 *      rainbow-pokeblock full/partial, tasteDown (-20%), tasteUp (+%), megaState (applied/eligible).
 *  - Renders subtle taste badges on Pokémon cards (#team-slots, #pc-grid, #evt-team, #evt-pc, #evt-lend, #pen-grid).
 *  - Shows a default-collapsed, draggable, closable floating rainbow-pokeblock forecast panel beside #modal-root .gt-modal.
 *  - All injected nodes carry data-pcg-own="1" & data-pcg-gen and MutationObservers drain/ignore own records to prevent loops.
 *  - Cross-reload safe: stamps data-pcg-pbf-gen on <html> and self-tears down on !chrome.runtime?.id or newer generation takeover.
 *  - Controlled by PCG_QOL.getPref('pokeblockFilter'); cleanly removes all DOM & disables hook when off.
 */
/* global chrome */

(function (root) {
  "use strict";

  // Check extension context liveness (gracefully returns true in non-extension Node/VM harnesses).
  const STARTED_WITH_RUNTIME_ID = (() => {
    try {
      return typeof chrome !== "undefined" && Boolean(chrome && chrome.runtime && chrome.runtime.id);
    } catch (_) {
      return false;
    }
  })();

  function isExtensionContextAlive() {
    try {
      if (typeof chrome === "undefined" || !chrome || !chrome.runtime) {
        return !STARTED_WITH_RUNTIME_ID;
      }
      if (STARTED_WITH_RUNTIME_ID) {
        return Boolean(chrome.runtime.id);
      }
      if ("id" in chrome.runtime) {
        return Boolean(chrome.runtime.id);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  if (!isExtensionContextAlive()) {
    return;
  }

  // Idempotent teardown of any previous injection in the same JS world before initializing fresh instance.
  if (typeof window !== "undefined" && typeof window.__PCG_PBF_TEARDOWN__ === "function") {
    try {
      window.__PCG_PBF_TEARDOWN__();
    } catch (_) {}
  } else if (typeof root.__PCG_PBF_TEARDOWN__ === "function") {
    try {
      root.__PCG_PBF_TEARDOWN__();
    } catch (_) {}
  } else if (root.PCG_QOL && root.PCG_QOL.pokeblockFilter && typeof root.PCG_QOL.pokeblockFilter.destroy === "function") {
    try {
      root.PCG_QOL.pokeblockFilter.destroy();
    } catch (_) {}
  }

  const QOL = root.PCG_QOL;
  if (!QOL) {
    return;
  }

  const INSTANCE_ID = `pbf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const MY_GEN = INSTANCE_ID;
  const GEN_ATTR = "data-pcg-pbf-gen";
  const NODE_GEN_ATTR = "data-pcg-gen";
  const STYLE_ID = "pkc-pbf-styles";
  const REOPEN_CHIP_ID = "pkc-taste-reopen";
  const LEGACY_STYLE_IDS = ["pkc-pbf-styles", "pcg-qol-pokeblock-filter-styles"];
  const ARRAY_FILTER_PATCH_SYMBOL = Symbol.for("pokecatch.pokemonFilterExt.arrayFilterPatched");
  const TASTE_FLOAT_UI_KEY = "pcg-qol-taste-float-ui-v3";
  const TASTE_FLOAT_POS_KEY = "pcg-qol-taste-float-pos-v3";

  // Stamp generation on <html> immediately so any orphaned older isolated-world instance yields cleanly.
  try {
    root.document?.documentElement?.setAttribute?.(GEN_ATTR, MY_GEN);
  } catch (_) {}

  const TASTE_CAP_EFFECT = 0.2;
  const TASTE_CAP_EPSILON = 1e-4;
  const TASTE_MAX_LEVEL = 25;
  const TASTE_LINEAR_WEIGHT = 0.4;
  const TASTE_QUADRATIC_WEIGHT = 0.6;
  const DEFAULT_PREDICT_ROLL_COUNT = 300;
  const FLOAT_FALLBACK_WIDTH = 312;
  const FLOAT_FALLBACK_HEIGHT = 500;
  const FLOAT_COLLAPSED_FALLBACK_WIDTH = 276;
  const FLOAT_COLLAPSED_FALLBACK_HEIGHT = 44;
  const FLOAT_MAX_HEIGHT_CAP = 580;
  const FLOAT_MODAL_GAP = 12;
  const FLOAT_EDGE_MARGIN = 8;
  const DRAG_THRESHOLD_PX = 5;
  const TASTE_KING_MAX_STEPS = [3, 5, 10, 20];
  const TASTE_KING_SHORT = { atk: "攻", def: "防", spa: "特攻", spd: "特防", spe: "速" };

  // Built-in fallback names for special / alternate / Mega / Primal form IDs.
  const SPECIAL_FORM_NAMES = Object.freeze({
    17201: "刺刺耳皮丘",
    35101: "飘浮泡泡 (太阳的样子)",
    35102: "飘浮泡泡 (雨水的样子)",
    35103: "飘浮泡泡 (雪云的样子)",
    38601: "代欧奇希斯 (攻击形态)",
    38602: "代欧奇希斯 (防御形态)",
    38603: "代欧奇希斯 (速度形态)",
    41201: "结草儿 (砂土蓑衣)",
    41202: "结草儿 (垃圾蓑衣)",
    41301: "结草贵妇 (砂土蓑衣)",
    41302: "结草贵妇 (垃圾蓑衣)",
    42101: "樱花儿 (晴天形态)",
    42201: "无壳海兔 (东海)",
    42301: "海兔兽 (东海)",
    47901: "洛托姆 (加热形态)",
    47902: "洛托姆 (清洗形态)",
    47903: "洛托姆 (结冰形态)",
    47904: "洛托姆 (旋转形态)",
    47905: "洛托姆 (切割形态)",
    48701: "骑拉帝纳 (起源形态)",
    49201: "谢米 (天空形态)",
    49301: "阿尔宙斯 (火)",
    49302: "阿尔宙斯 (水)",
    49303: "阿尔宙斯 (草)",
    49304: "阿尔宙斯 (电)",
    49305: "阿尔宙斯 (冰)",
    49306: "阿尔宙斯 (格斗)",
    49307: "阿尔宙斯 (毒)",
    49308: "阿尔宙斯 (地面)",
    49309: "阿尔宙斯 (飞行)",
    49310: "阿尔宙斯 (超能力)",
    49311: "阿尔宙斯 (虫)",
    49312: "阿尔宙斯 (岩石)",
    49313: "阿尔宙斯 (幽灵)",
    49314: "阿尔宙斯 (龙)",
    49315: "阿尔宙斯 (恶)",
    49316: "阿尔宙斯 (钢)",
    49317: "阿尔宙斯 (妖精)",
    52101: "高傲雉鸡 (雌性的样子)",
    55001: "野蛮鲈鱼 (蓝条纹的样子)",
    55501: "达摩狒狒 (达摩模式)",
    58501: "四季鹿 (夏天的样子)",
    58502: "四季鹿 (秋天的样子)",
    58503: "四季鹿 (冬天的样子)",
    58601: "萌芽鹿 (夏天的样子)",
    58602: "萌芽鹿 (秋天的样子)",
    58603: "萌芽鹿 (冬天的样子)",
    59201: "轻飘飘 (雌性的样子)",
    59301: "胖嘟嘟 (雌性的样子)",
    64101: "龙卷云 (灵兽形态)",
    64201: "雷电云 (灵兽形态)",
    64501: "土地云 (灵兽形态)",
    64601: "暗黑酋雷姆",
    64602: "焰白酋雷姆",
    64801: "美洛耶塔 (舞步形态)",
    64901: "盖诺赛克特 (水流卡带)",
    64902: "盖诺赛克特 (闪电卡带)",
    64903: "盖诺赛克特 (火焰卡带)",
    64904: "盖诺赛克特 (冰冻卡带)",
    66801: "火炎狮 (雌性的样子)",
    67801: "超能妙喵 (雌性的样子)",
    68101: "坚盾剑怪 (刀剑形态)",
    70031: "超级妙蛙花",
    70061: "超级喷火龙X",
    70062: "超级喷火龙Y",
    70091: "超级水箭龟",
    70151: "超级大针蜂",
    70181: "超级大比鸟",
    70651: "超级胡地",
    70801: "超级呆壳兽",
    70941: "超级耿鬼",
    71001: "南瓜精 (小尺寸)",
    71002: "南瓜精 (大尺寸)",
    71003: "南瓜精 (特大尺寸)",
    71101: "南瓜怪人 (小尺寸)",
    71102: "南瓜怪人 (大尺寸)",
    71103: "南瓜怪人 (特大尺寸)",
    71151: "超级袋兽",
    71271: "超级凯罗斯",
    71301: "超级暴鲤龙",
    71421: "超级化石翼龙",
    71501: "超级超梦X",
    71502: "超级超梦Y",
    71811: "超级电龙",
    72001: "解放胡帕",
    72081: "超级大钢蛇",
    72121: "超级巨钳螳螂",
    72141: "超级赫拉克罗斯",
    72291: "超级黑鲁加",
    72481: "超级班基拉斯",
    72541: "超级蜥蜴王",
    72571: "超级火焰鸡",
    72601: "超级巨沼怪",
    72821: "超级沙奈朵",
    73021: "超级勾魂眼",
    73031: "超级大嘴娃",
    73061: "超级波士可多拉",
    73081: "超级恰雷姆",
    73101: "超级雷电兽",
    73191: "超级巨牙鲨",
    73231: "超级喷火驼",
    73341: "超级七夕青鸟",
    73541: "超级诅咒娃娃",
    73591: "超级阿勃梭鲁",
    73621: "超级冰鬼护",
    73731: "超级暴飞龙",
    73761: "超级巨金怪",
    73801: "超级拉帝亚斯",
    73811: "超级拉帝欧斯",
    73821: "原始盖欧卡",
    73831: "原始固拉多",
    73841: "超级烈空坐",
    74281: "超级长耳兔",
    74451: "超级烈咬陆鲨",
    74481: "超级路卡利欧",
    74601: "超级暴雪王",
    74751: "超级艾路雷朵",
    75311: "超级差不多娃娃",
    77191: "超级蒂安希",
    90025: "皮卡丘 (特别个体)",
    90125: "圣诞皮卡丘",
    90225: "插画家皮卡丘"
  });

  const CASINO_H1 = 1779033703 ^ ((24348 << 16) | 41597);
  const CASINO_H2 = (3144134277 | 0) ^ ((15337 << 16) | 49222);

  const TASTE_ORDER = ["atk", "def", "spa", "spd", "spe"];
  const TASTE_STAT_META = {
    atk: { zh: "攻击", hex: "#ff5a4e" },
    def: { zh: "防御", hex: "#ffd23f" },
    spa: { zh: "特攻", hex: "#4ea3ff" },
    spd: { zh: "特防", hex: "#4fd16b" },
    spe: { zh: "速度", hex: "#ff8ad1" }
  };

  const FALLBACK_MEGA_FORM_IDS = [
    70031, 70061, 70062, 70091, 70151, 70181, 70651, 70801, 70941, 71151,
    71271, 71301, 71421, 71501, 71502, 71811, 72081, 72121, 72141, 72291,
    72481, 72541, 72571, 72601, 72821, 73021, 73031, 73061, 73081, 73101,
    73191, 73231, 73341, 73541, 73591, 73621, 73731, 73761, 73801, 73811,
    73821, 73831, 73841, 74281, 74451, 74481, 74601, 74751, 75311, 77191
  ];
  const FALLBACK_REGULAR_MEGA_BASE_IDS = [
    3, 6, 9, 15, 18, 65, 80, 94, 115, 127, 130, 142, 181, 208, 212, 214,
    229, 248, 254, 257, 260, 282, 302, 303, 306, 308, 310, 319, 323, 334,
    354, 359, 362, 373, 376, 428, 445, 448, 460, 475, 531
  ];

  function buildMegaSets() {
    const formSet = new Set(FALLBACK_MEGA_FORM_IDS);
    const eligibleSet = new Set(FALLBACK_REGULAR_MEGA_BASE_IDS);
    try {
      const stones = root.MegaDexOverlay?.MEGA_STONES;
      if (Array.isArray(stones) && stones.length) {
        for (const s of stones) {
          if (Number.isInteger(s?.megaId)) formSet.add(s.megaId);
          if (Number.isInteger(s?.baseId) && s.category !== "legend_raid") {
            eligibleSet.add(s.baseId);
          }
        }
      }
      const pccMega = root.PCC?.data?.mega;
      if (Array.isArray(pccMega?.ids)) {
        for (const id of pccMega.ids) if (Number.isInteger(id)) formSet.add(id);
      }
    } catch (err) {
      // Fallback sets already populated
    }
    return { formSet, eligibleSet };
  }

  const { formSet: MEGA_FORM_ID_SET, eligibleSet: REGULAR_MEGA_ELIGIBLE_BASE_ID_SET } = buildMegaSets();

  const CARD_ROOT_SELECTORS = ["#team-slots", "#pc-grid", "#evt-team", "#evt-pc", "#evt-lend", "#pen-grid"];
  const CARD_SELECTOR =
    "#team-slots .slot.filled[data-uid], #evt-team .slot.filled[data-uid], #pc-grid .pc-cell[data-uid], #evt-pc .pc-cell[data-uid], #evt-lend .pc-cell[data-uid], #pen-grid .pc-cell[data-uid]";

  const TASTE_FILL_OPTIONS = [
    {
      value: "partial",
      label: "未喂满加成",
      pillLabel: "宝可方块: 未喂满加成",
      title: "仅显示已吃过彩虹宝可方块且总正向增益低于 20% 的宝可梦"
    },
    {
      value: "full",
      label: "已喂满加成",
      pillLabel: "宝可方块: 已喂满加成",
      title: "仅显示已吃过彩虹宝可方块且总正向增益达到 20% 满额的宝可梦"
    }
  ];

  const MEGA_STATE_OPTIONS = [
    {
      value: "applied",
      label: "已应用MEGA石",
      pillLabel: "已应用MEGA石",
      title: "仅显示已应用超级石的超级进化/原始回归形态宝可梦"
    },
    {
      value: "eligible",
      label: "可应用MEGA石",
      pillLabel: "可应用MEGA石",
      title: "仅显示可直接应用常规超级石的最终进化基础形态宝可梦"
    }
  ];

  const FONT_STACK =
    QOL.UI_FONT_FAMILY ||
    '"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';

  const STYLES_TEXT = [
    `.pkc-taste-tags,.pkc-taste-tag,#pkc-taste-float,#pkc-taste-float *,#pkc-taste-reopen,#pkc-taste-reopen *,.pkc-ext-menu,.pkc-ext-menu *,[data-pkc-ext-filter="1"],[data-pkc-ext-filter="1"] *,[data-pkc-ext-pill="1"],[data-pkc-ext-pill="1"] *,.pcg-tk-btn,#pcg-taste-king-bar,#pcg-taste-king-bar *,.pcg-tk-step{font-family:${FONT_STACK}}`,
    /* ---- #pkc-taste-float: Dark-First Default (Higher Specificity Against Any Foreign Styles) ---- */
    "#pkc-taste-float[data-pcg-own='1']{position:fixed;z-index:975;display:flex;flex-direction:column;box-sizing:border-box;width:min(312px,calc(100vw - 16px));max-height:min(80vh,580px);overflow:hidden;border-radius:16px;background:linear-gradient(180deg,rgba(20,30,48,0.97),rgba(13,20,34,0.98));backdrop-filter:blur(12px);border:1px solid #2d3b52;box-shadow:0 16px 38px rgba(2,6,23,0.6),0 4px 12px rgba(2,6,23,0.36),inset 0 1px 0 rgba(255,255,255,0.07);color:#e2e8f0;padding:11px 12px;font-size:13.5px;line-height:1.42}",
    "#pkc-taste-float[data-pcg-own='1'][hidden]{display:none !important}",
    "#pkc-taste-float[data-pcg-own='1'].is-collapsed{width:auto;max-width:calc(100vw - 16px);padding:7px 10px 7px 12px;border-radius:999px;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none}",
    "#pkc-taste-float[data-pcg-own='1'].is-collapsed .pkc-tf-head{padding-bottom:0;border-bottom:none;gap:8px}",
    "#pkc-taste-float[data-pcg-own='1'].is-collapsed .pkc-tf-body{display:none !important}",
    "#pkc-taste-float[data-pcg-own='1'].is-dragging,#pkc-taste-float[data-pcg-own='1'].is-dragging .pkc-tf-head{cursor:grabbing !important;user-select:none !important;-webkit-user-select:none !important;transition:none !important}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-head{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:8px;border-bottom:1px solid #2d3b52;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-head:active{cursor:grabbing}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-head-l{display:inline-flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-grip{font-size:13px;line-height:1;color:#64748b;flex:none;letter-spacing:-1px}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-head b{font-size:14.5px;font-weight:800;color:#f8fafc;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#pkc-taste-float[data-pcg-own='1'].is-collapsed .pkc-tf-head b{font-size:14px}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-head-r{display:inline-flex;align-items:center;gap:6px;flex:none}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-fold{appearance:none;border:1px solid #3b4d6b;background:rgba(30,41,59,0.92);color:#f1f5f9;border-radius:999px;padding:3px 10px;font-size:13px;font-weight:700;line-height:1.3;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-fold:hover{background:#334155;border-color:#64748b}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-close{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:1px solid #3b4d6b;background:rgba(30,41,59,0.88);color:#cbd5e1;border-radius:999px;font-size:15px;font-weight:800;line-height:1;cursor:pointer;flex:none;transition:background .15s,border-color .15s,color .15s}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-close:hover{background:rgba(239,68,68,0.22);border-color:rgba(248,113,113,0.65);color:#fca5a5}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-body[hidden]{display:none !important}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-body{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;overflow:hidden}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-pill{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:800;color:#fbbf24;background:rgba(245,158,11,0.18);border:1px solid rgba(251,191,36,0.44);white-space:nowrap;font-variant-numeric:tabular-nums}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-sub{flex:none;font-size:12.5px;font-weight:600;color:#94a3b8;padding:7px 0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-target-sum{flex:none;font-size:12.5px;font-weight:700;padding:5px 8px;margin-bottom:7px;border-radius:9px;background:rgba(16,185,129,0.15);border:1px solid rgba(52,211,153,0.42);color:#6ee7b7;line-height:1.38}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-target-sum.is-miss{background:rgba(148,163,184,0.12);border-color:rgba(148,163,184,0.3);color:#94a3b8}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-list{display:flex;flex-direction:column;gap:5px;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-right:2px;scrollbar-width:thin;scrollbar-color:#334155 transparent}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-list::-webkit-scrollbar{width:5px}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-list::-webkit-scrollbar-track{background:transparent}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-list::-webkit-scrollbar-thumb{background:#334155;border-radius:999px}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-row{flex:none;display:flex;flex-direction:column;gap:4px;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.82);border:1px solid #263449;color:#e2e8f0;font-size:13.5px;font-variant-numeric:tabular-nums}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-row-main{display:grid;grid-template-columns:36px 1fr 1fr;align-items:center;gap:6px}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-row.is-next{border-color:rgba(248,113,113,0.6);background:rgba(239,68,68,0.15)}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-row.is-over-stock{opacity:0.8}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-row.is-target-hit{opacity:1;border:1.5px solid #34d399;background:rgba(16,185,129,0.16);box-shadow:0 2px 10px rgba(16,185,129,0.18)}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-row.is-target-hit.is-over-stock{border-style:dashed;border-color:#fbbf24;background:rgba(245,158,11,0.16)}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-hit-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;font-weight:800;padding-top:3px;border-top:1px dashed rgba(52,211,153,0.34)}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-hit-tag{color:#6ee7b7}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-stock-ok{color:#6ee7b7}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-stock-no{color:#fbbf24}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-idx{color:#94a3b8;font-weight:800;font-size:12.5px}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-dn,#pkc-taste-float[data-pcg-own='1'] .pkc-tf-up{display:inline-flex;align-items:center;gap:5px;font-weight:700;white-space:nowrap}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-dn{color:#f87171}#pkc-taste-float[data-pcg-own='1'] .pkc-tf-up{color:#4ade80}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-dot,.pkc-taste-dot,.pkc-pill-dot{width:8px;height:8px;border-radius:50%;flex:none;box-shadow:0 0 0 1px rgba(255,255,255,0.24)}",
    "#pkc-taste-float[data-pcg-own='1'] .pkc-tf-empty{font-size:13px;color:#94a3b8;padding:10px 2px;line-height:1.55}",
    /* ---- #pkc-taste-reopen: Tiny Unobtrusive Reopen Chip When Closed ---- */
    "#pkc-taste-reopen[data-pcg-own='1']{position:fixed;top:14px;right:14px;z-index:974;appearance:none;display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:999px;background:rgba(17,24,39,0.95);backdrop-filter:blur(10px);border:1px solid #3b4d6b;box-shadow:0 8px 20px rgba(2,6,23,0.48);color:#e2e8f0;font-size:13px;font-weight:700;line-height:1.25;cursor:pointer;user-select:none;transition:background .15s,border-color .15s,transform .12s}",
    "#pkc-taste-reopen[data-pcg-own='1'][hidden]{display:none !important}",
    "#pkc-taste-reopen[data-pcg-own='1']:hover{background:#1e293b;border-color:#60a5fa;transform:translateY(-1px)}",
    /* ---- #pkc-taste-float & Reopen Chip: Crisp Light Theme Overrides ---- */
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1']{background:rgba(255,255,255,0.98);border-color:#dce4ef;box-shadow:0 12px 28px rgba(15,23,42,0.14),0 2px 6px rgba(15,23,42,0.06);color:#161e2e}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-head{border-bottom-color:#e1e7f0}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-grip{color:#94a3b8}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-head b{color:#161e2e}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-fold{border-color:#cdd6e3;background:#f1f4f8;color:#161e2e}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-fold:hover{background:#e1e7f0;border-color:#94a3b8}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-close{border-color:#cdd6e3;background:#f1f4f8;color:#475569}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-close:hover{background:rgba(220,38,38,0.12);border-color:rgba(220,38,38,0.45);color:#b91c1c}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-pill{color:#b45309;background:rgba(180,83,9,0.12);border-color:rgba(180,83,9,0.3)}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-sub{color:#4a586e}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-target-sum{background:rgba(21,128,61,0.09);border-color:rgba(21,128,61,0.3);color:#15803d}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-target-sum.is-miss{background:rgba(100,116,139,0.09);border-color:rgba(100,116,139,0.26);color:#4a586e}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-list{scrollbar-color:#cbd5e1 transparent}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-list::-webkit-scrollbar-thumb{background:#cbd5e1}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-row{background:#fafbfd;border-color:#e1e7f0;color:#161e2e}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-row.is-next{border-color:rgba(217,72,52,0.48);background:rgba(217,72,52,0.08)}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-row.is-target-hit{border-color:#15803d;background:rgba(21,128,61,0.11);box-shadow:0 2px 8px rgba(21,128,61,0.12)}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-row.is-target-hit.is-over-stock{border-color:#b45309;background:rgba(251,191,36,0.13)}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-hit-meta{border-top-color:rgba(21,128,61,0.24)}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-hit-tag,:root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-stock-ok{color:#15803d}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-stock-no{color:#b45309}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-idx,:root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-empty{color:#64748b}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-dn{color:#d94834}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-up{color:#15803d}",
    ":root[data-theme='light'] #pkc-taste-float[data-pcg-own='1'] .pkc-tf-dot,:root[data-theme='light'] .pkc-taste-dot,:root[data-theme='light'] .pkc-pill-dot{box-shadow:0 0 0 1px rgba(15,23,42,0.18)}",
    ":root[data-theme='light'] #pkc-taste-reopen[data-pcg-own='1']{background:rgba(255,255,255,0.96);border-color:#cbd5e1;color:#161e2e;box-shadow:0 6px 16px rgba(15,23,42,0.14)}",
    ":root[data-theme='light'] #pkc-taste-reopen[data-pcg-own='1']:hover{background:#f1f5f9;border-color:#3b82f6}",
    /* ---- Card Taste Tags: Dark-First Default + Light Override ---- */
    ".pkc-taste-tags{position:absolute;top:2px;left:50%;transform:translateX(-50%);z-index:2;display:flex;flex-direction:column;align-items:center;gap:1.5px;max-width:calc(100% - 4px);pointer-events:none;user-select:none}",
    ".slot.filled>.pkc-taste-tags{top:4px;flex-direction:row;flex-wrap:wrap;justify-content:center;gap:2.5px;max-width:calc(100% - 12px)}",
    ".pkc-taste-tag{display:inline-flex;align-items:center;justify-content:center;text-align:center;font-size:10px;font-weight:800;line-height:1.05;padding:1.5px 5px;border-radius:999px;background:rgba(17,24,39,0.92);color:#e2e8f0;pointer-events:none;user-select:none;white-space:nowrap;box-shadow:0 2px 6px rgba(2,6,23,0.45)}",
    ".pc-cell .pkc-taste-tag{font-size:8.5px;padding:1px 3.5px}",
    ".pkc-taste-tag.is-up{color:#4ade80;border:1px solid rgba(74,222,128,0.52)}",
    ".pkc-taste-tag.is-up.is-partial{color:#fbbf24;border:1px dashed rgba(251,191,36,0.75);background:rgba(30,27,18,0.92);pointer-events:auto}",
    ".pkc-taste-tag.is-dn{color:#f87171;border:1px solid rgba(248,113,113,0.52)}",
    ":root[data-theme='light'] .pkc-taste-tag{background:rgba(255,255,255,0.95);color:#161e2e;box-shadow:0 2px 5px rgba(15,23,42,0.14)}",
    ":root[data-theme='light'] .pkc-taste-tag.is-up{color:#15803d;border-color:rgba(21,128,61,0.52)}",
    ":root[data-theme='light'] .pkc-taste-tag.is-up.is-partial{color:#b45309;border-color:rgba(180,83,9,0.72);background:#fffbeb}",
    ":root[data-theme='light'] .pkc-taste-tag.is-dn{color:#d94834;border-color:rgba(217,72,52,0.52)}",
    /* ---- Extended Filter Menu (.pkc-ext-menu) & Taste Chips: Dark-First + Light Override ---- */
    ".pkc-ext-menu{color:#e2e8f0;font-size:13px}",
    ".sf-h.pkc-ext-menu{font-size:13px}",
    ".sf-h.pkc-ext-menu .sf-x{font-size:12px}",
    ".pkc-ext-menu .sf-t{font-size:13px}",
    ".pkc-ext-menu .pkc-taste-chip,.pkc-taste-chip{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:27px;padding:0 7px;border-radius:9px;background:rgba(22,32,51,0.92);border:1px solid #2d3b52;color:#e2e8f0;font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".pkc-ext-menu .pkc-taste-chip.is-dn,.pkc-taste-chip.is-dn{color:#fca5a5;background:rgba(239,68,68,0.16);border-color:rgba(248,113,113,0.4)}",
    ".pkc-ext-menu .pkc-taste-chip.is-up,.pkc-taste-chip.is-up{color:#6ee7b7;background:rgba(16,185,129,0.16);border-color:rgba(52,211,153,0.4)}",
    ":root[data-theme='light'] .pkc-ext-menu{color:#161e2e}",
    ":root[data-theme='light'] .pkc-ext-menu .pkc-taste-chip,:root[data-theme='light'] .pkc-taste-chip{background:#f1f4f8;border-color:#e1e7f0;color:#161e2e}",
    ":root[data-theme='light'] .pkc-ext-menu .pkc-taste-chip.is-dn,:root[data-theme='light'] .pkc-taste-chip.is-dn{color:#d94834;background:rgba(217,72,52,0.09);border-color:rgba(217,72,52,0.28)}",
    ":root[data-theme='light'] .pkc-ext-menu .pkc-taste-chip.is-up,:root[data-theme='light'] .pkc-taste-chip.is-up{color:#15803d;background:rgba(21,128,61,0.09);border-color:rgba(21,128,61,0.28)}",
    /* ---- Taste King Controls (.pcg-tk-btn, #pcg-taste-king-bar): Dark-First + Light Override ---- */
    "#screen-pension .pcg-tk-btn,#screen-pension #pcg-taste-king-bar,#screen-pension .pcg-tk-step,#screen-pension [data-pkc-clear-ext='tasteKing']{display:none !important}",
    ".pcg-tk-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 11px;border-radius:10px;border:1px solid rgba(251,191,36,0.46);background:rgba(251,191,36,0.13);color:#fcd34d;font-size:13.5px;font-weight:800;white-space:nowrap;cursor:pointer;transition:background .15s,border-color .15s,transform .12s}",
    ".pcg-tk-btn:hover{background:rgba(251,191,36,0.23);border-color:rgba(251,191,36,0.72)}",
    ".pcg-tk-btn.is-open,.pcg-tk-btn.is-active{background:linear-gradient(135deg,rgba(245,158,11,0.34),rgba(217,119,6,0.24));border-color:#fbbf24;color:#fef3c7;box-shadow:0 0 0 1px rgba(251,191,36,0.25)}",
    ".pcg-tk-btn-cnt{display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;border-radius:999px;background:#f59e0b;color:#0f172a;font-size:12px;font-weight:900;font-variant-numeric:tabular-nums}",
    ":root[data-theme='light'] .pcg-tk-btn{background:rgba(245,158,11,0.12);border-color:rgba(217,119,6,0.44);color:#92400e}",
    ":root[data-theme='light'] .pcg-tk-btn:hover{background:rgba(245,158,11,0.22)}",
    ":root[data-theme='light'] .pcg-tk-btn.is-open,:root[data-theme='light'] .pcg-tk-btn.is-active{background:rgba(245,158,11,0.22);border-color:#d97706;color:#78350f}",
    "#pcg-taste-king-bar{margin-top:7px;padding:11px 13px;border-radius:14px;background:linear-gradient(180deg,rgba(22,32,51,0.96),rgba(17,24,39,0.98));border:1px solid #2d3b52;color:#e2e8f0;font-size:13.5px;line-height:1.4;box-shadow:0 8px 22px rgba(2,6,23,0.34);display:flex;flex-direction:column;gap:9px}",
    "#pcg-taste-king-bar[hidden]{display:none !important}",
    ":root[data-theme='light'] #pcg-taste-king-bar{background:rgba(255,255,255,0.97);border-color:#e1e7f0;color:#161e2e;box-shadow:0 6px 18px rgba(15,23,42,0.08)}",
    "#pcg-taste-king-bar .pcg-tk-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}",
    "#pcg-taste-king-bar .pcg-tk-title{display:inline-flex;align-items:center;gap:7px;font-weight:800;font-size:14.5px}",
    "#pcg-taste-king-bar .pcg-tk-stock{display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;font-size:12.5px;font-weight:800;color:#fcd34d;background:rgba(251,191,36,0.15);border:1px solid rgba(251,191,36,0.4);font-variant-numeric:tabular-nums}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-stock{color:#b45309;background:rgba(180,83,9,0.11);border-color:rgba(180,83,9,0.34)}",
    "#pcg-taste-king-bar .pcg-tk-top-r{display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap}",
    "#pcg-taste-king-bar .pcg-tk-tog{appearance:none;display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:9px;border:1px solid #2d3b52;background:rgba(30,41,59,0.8);color:inherit;font-size:13px;font-weight:700;cursor:pointer}",
    "#pcg-taste-king-bar .pcg-tk-tog.on{border-color:rgba(251,191,36,0.68);background:rgba(251,191,36,0.2);color:#fcd34d}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-tog{background:#f1f4f8;border-color:#cdd6e3}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-tog.on{background:rgba(245,158,11,0.18);border-color:#d97706;color:#92400e}",
    "#pcg-taste-king-bar .pcg-tk-clr{appearance:none;padding:4px 10px;border-radius:9px;border:1px solid rgba(251,113,133,0.46);background:rgba(251,113,133,0.15);color:#fb7185;font-size:13px;font-weight:700;cursor:pointer}",
    "#pcg-taste-king-bar .pcg-tk-clr:disabled{opacity:0.42;cursor:not-allowed}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-clr{color:#d94834;background:rgba(217,72,52,0.1);border-color:rgba(217,72,52,0.36)}",
    "#pcg-taste-king-bar .pcg-tk-rows{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}",
    "#pcg-taste-king-bar .pcg-tk-grp{display:inline-flex;flex-wrap:wrap;align-items:center;gap:5px}",
    "#pcg-taste-king-bar .pcg-tk-lbl{font-size:12.5px;font-weight:700;opacity:0.84;margin-right:2px;white-space:nowrap}",
    "#pcg-taste-king-bar .pcg-tk-opt{appearance:none;display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:8px;border:1px solid #2d3b52;background:rgba(17,24,39,0.84);color:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .12s,border-color .12s}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-opt{background:#f1f4f8;border-color:#d5dde8}",
    "#pcg-taste-king-bar .pcg-tk-opt:hover{border-color:rgba(148,163,184,0.62)}",
    "#pcg-taste-king-bar .pcg-tk-opt.on{border-color:#60a5fa;background:rgba(96,165,250,0.22);color:#93c5fd}",
    "#pcg-taste-king-bar .pcg-tk-opt.on.is-up{border-color:#34d399;background:rgba(52,211,153,0.2);color:#6ee7b7}",
    "#pcg-taste-king-bar .pcg-tk-opt.on.is-dn{border-color:#fb7185;background:rgba(251,113,133,0.2);color:#fda4af}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-opt.on{border-color:#2563eb;background:rgba(37,99,235,0.12);color:#1d4ed8}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-opt.on.is-up{border-color:#15803d;background:rgba(21,128,61,0.13);color:#15803d}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-opt.on.is-dn{border-color:#d94834;background:rgba(217,72,52,0.12);color:#d94834}",
    "#pcg-taste-king-bar .pcg-tk-dot{width:7px;height:7px;border-radius:50%;flex:none}",
    "#pcg-taste-king-bar .pcg-tk-res{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding-top:7px;border-top:1px solid #2d3b52}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-res{border-top-color:#e1e7f0}",
    "#pcg-taste-king-bar .pcg-tk-hint{font-size:12.5px;opacity:0.84}",
    "#pcg-taste-king-bar .pcg-tk-chip{appearance:none;display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 5px;border-radius:999px;border:1px solid #2d3b52;background:rgba(22,32,51,0.88);color:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;transition:border-color .14s,transform .12s}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-chip{background:#fafbfd;border-color:#cdd6e3}",
    "#pcg-taste-king-bar .pcg-tk-chip:hover{border-color:#fbbf24;transform:translateY(-1px)}",
    "#pcg-taste-king-bar .pcg-tk-chip.is-reach{border-color:rgba(52,211,153,0.52)}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-chip.is-reach{border-color:rgba(21,128,61,0.46)}",
    "#pcg-taste-king-bar .pcg-tk-chip img{width:22px;height:22px;object-fit:contain;image-rendering:pixelated;display:block}",
    "#pcg-taste-king-bar .pcg-tk-chip-step{color:#fbbf24;font-weight:800;font-variant-numeric:tabular-nums}",
    ":root[data-theme='light'] #pcg-taste-king-bar .pcg-tk-chip-step{color:#b45309}",
    ".pc-cell .pcg-tk-step{position:absolute;right:2px;bottom:2px;z-index:3;display:inline-flex;align-items:center;gap:1px;padding:1px 4.5px;border-radius:999px;font-size:9px;font-weight:900;line-height:1.1;color:#fff;background:linear-gradient(135deg,#f59e0b,#d97706);border:1px solid rgba(254,243,199,0.75);box-shadow:0 2px 5px rgba(15,23,42,0.34);pointer-events:none;user-select:none;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".pc-cell .pcg-tk-step.is-reach{background:linear-gradient(135deg,#16a34a,#15803d);border-color:rgba(220,252,231,0.8)}",
    "@media (max-width: 640px){#pkc-taste-float[data-pcg-own='1']{max-height:min(52vh,380px);padding:9px 10px}#pkc-taste-float[data-pcg-own='1'].is-collapsed{padding:6px 9px 6px 11px}.pc-cell>.pkc-taste-tags{top:auto;bottom:15px;flex-direction:row;flex-wrap:nowrap;gap:1px}.pc-cell .pkc-taste-tag{font-size:7.5px;padding:0.5px 2px}}",
    "@media (max-width: 520px){.sf-fp [data-pkc-ext-filter='1'].sf-grid.w{grid-template-columns:repeat(3,minmax(0,1fr))}}"
  ].join("");

  // ---------------------------------------------------------------------------
  // 1. Pure Taste Math & Rainbow Pokéblock Forecast
  // ---------------------------------------------------------------------------
  function casinoFixedRoll(seed, domain, key, subIndex) {
    const inputText = `${seed}|${domain}|${key}|${subIndex || 0}`;
    let h1 = CASINO_H1;
    let h2 = CASINO_H2;
    for (let i = 0; i < inputText.length; i++) {
      const ch = inputText.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)) / 9007199254740992;
  }

  function computeTasteEffectRaw(level) {
    const ratio = Math.min(Math.max(+level || 0, 0), TASTE_MAX_LEVEL) / TASTE_MAX_LEVEL;
    return TASTE_CAP_EFFECT * (TASTE_QUADRATIC_WEIGHT * (1 - (1 - ratio) * (1 - ratio)) + TASTE_LINEAR_WEIGHT * ratio);
  }

  function computeTasteEffectPercent(level) {
    return Math.round(Math.round(computeTasteEffectRaw(level) * 1e6) / 1e3) / 10;
  }

  function formatTastePercent(pct) {
    return Number.isInteger(pct) ? String(pct) : pct.toFixed(1);
  }

  function computeTotalPositiveTasteEffect(pokemon) {
    const up = pokemon?.taste?.up;
    if (!up || typeof up !== "object") return 0;
    let total = 0;
    for (const statKey of TASTE_ORDER) {
      const lv = Number(up[statKey]) || 0;
      if (lv > 0) total += computeTasteEffectRaw(lv);
    }
    return total;
  }

  function hasOpenedRainbowTaste(pokemon) {
    const h = pokemon?.taste?.h;
    return Boolean(h && TASTE_STAT_META[h]);
  }

  function computeTasteStatTags(pokemon) {
    const taste = pokemon?.taste;
    if (!taste || typeof taste !== "object" || !taste.h || !TASTE_STAT_META[taste.h]) return null;
    const items = [];
    const upMap = taste.up && typeof taste.up === "object" ? taste.up : {};
    const upKeys = TASTE_ORDER.filter((k) => +upMap[k] > 0).sort((a, b) => +upMap[b] - +upMap[a]);
    const totalEffect = upKeys.reduce((acc, k) => acc + computeTasteEffectRaw(upMap[k]), 0);
    const totalPct = Math.round(Math.round(totalEffect * 1e6) / 1e3) / 10;
    const isMaxed = totalEffect >= TASTE_CAP_EFFECT - TASTE_CAP_EPSILON;
    const isPartial = !isMaxed;
    const remainText = isPartial ? formatTastePercent(Math.max(0.1, Math.round((20 - totalPct) * 10) / 10)) : "";
    const partialTitle = isPartial
      ? `宝可方块总增益未吃满：当前 +${formatTastePercent(totalPct)}% / 20%，距满额还差 ${remainText}%。`
      : "";

    if (upKeys.length) {
      for (const statKey of upKeys) {
        const pctText = formatTastePercent(computeTasteEffectPercent(upMap[statKey]));
        items.push({
          stat: statKey,
          kind: "up",
          partial: isPartial,
          title: partialTitle,
          text: `${TASTE_STAT_META[statKey].zh}+${pctText}%`
        });
      }
    } else {
      items.push({ stat: "", kind: "up", partial: true, title: partialTitle, text: "增益+0%" });
    }
    items.push({
      stat: taste.h,
      kind: "dn",
      partial: false,
      title: "",
      text: `${TASTE_STAT_META[taste.h].zh}-20%`
    });
    return {
      items,
      sig: `${isPartial ? "P:" + remainText : "F"}|${items.map((x) => `${x.kind}:${x.stat}:${x.text}`).join("|")}`
    };
  }

  function predictRainbowTastes(saveState, pokemon, count) {
    if (!saveState || !pokemon || pokemon.uid == null) return [];
    const rolls = count || DEFAULT_PREDICT_ROLL_COUNT;
    const trainerSeed = `${saveState.trainer?.since ?? ""}:${saveState.trainer?.id ?? ""}`;
    const startTd = Math.max(0, Math.floor(+pokemon.td || 0));
    let prevHate = pokemon.taste?.h && TASTE_STAT_META[pokemon.taste.h] ? pokemon.taste.h : null;
    const out = [];
    for (let i = 0; i < rolls; i++) {
      const td = startTd + i;
      const rollKey = `${pokemon.uid}:${td}`;
      const downPool = TASTE_ORDER.filter((k) => k !== prevHate);
      const r0 = root.PCC?.rng?.roll
        ? root.PCC.rng.roll(saveState, "taste", rollKey, 0)
        : casinoFixedRoll(trainerSeed, "taste", rollKey, 0);
      const dn = downPool[Math.min(downPool.length - 1, Math.floor(r0 * downPool.length))];
      const upPool = TASTE_ORDER.filter((k) => k !== dn);
      const r1 = root.PCC?.rng?.roll
        ? root.PCC.rng.roll(saveState, "taste", rollKey, 1)
        : casinoFixedRoll(trainerSeed, "taste", rollKey, 1);
      const up = upPool[Math.min(upPool.length - 1, Math.floor(r1 * upPool.length))];
      out.push({ step: i + 1, td, dn, up });
      prevHate = dn;
    }
    return out;
  }

  function iterLivingMons(saveState) {
    if (!saveState || typeof saveState !== "object") return [];
    const list = [];
    const pushList = (arr) => {
      if (!Array.isArray(arr)) return;
      for (const m of arr) {
        if (!m || typeof m !== "object") continue;
        if (m.lent || String(m.uid || "").startsWith("f:")) continue;
        list.push(m);
      }
    };
    pushList(saveState.mons);
    if (Array.isArray(saveState.pension?.mons)) {
      pushList(saveState.pension.mons.map((e) => e?.mon));
    }
    if (Array.isArray(saveState.under?.slots)) {
      for (const slot of saveState.under.slots) pushList(slot?.mons);
    }
    if (Array.isArray(saveState.under?.mons)) pushList(saveState.under.mons);
    if (saveState.tradeOut?.mon) list.push(saveState.tradeOut.mon);
    if (Array.isArray(saveState.worldOuts)) pushList(saveState.worldOuts.map((e) => e?.mon));
    if (saveState.tradeIn?.mon) list.push(saveState.tradeIn.mon);
    if (Array.isArray(saveState.mktOut)) pushList(saveState.mktOut.map((e) => e?.mon));
    return list;
  }

  function collectFriendLendMons(saveState) {
    const out = [];
    const seen = new Set();
    const add = (m) => {
      if (!m || typeof m !== "object" || m.uid == null) return;
      const u = String(m.uid);
      if (seen.has(u)) return;
      seen.add(u);
      out.push(m);
    };
    try {
      const pccOffers = root.PCC?.friends?.offers?.();
      if (Array.isArray(pccOffers)) {
        for (const o of pccOffers) add(o?.mon || o);
      }
    } catch (err) {
      // Ignore
    }
    const copies = saveState?.fl?.copies;
    if (copies && typeof copies === "object") {
      for (const m of Object.values(copies)) add(m);
    }
    return out;
  }

  const rainbowMemo = new Map();

  function predictRainbowTastesCached(saveState, pokemon, count) {
    if (!saveState || !pokemon || pokemon.uid == null) return [];
    const need = count || DEFAULT_PREDICT_ROLL_COUNT;
    const trainerSeed = `${saveState.trainer?.since ?? ""}:${saveState.trainer?.id ?? ""}`;
    const td = Math.max(0, Math.floor(+pokemon.td || 0));
    const h = pokemon.taste?.h && TASTE_STAT_META[pokemon.taste.h] ? pokemon.taste.h : "";
    const key = `${trainerSeed}|${pokemon.uid}|${td}|${h}`;
    let rows = rainbowMemo.get(key);
    if (!rows || rows.length < need) {
      if (rainbowMemo.size > 6000) rainbowMemo.clear();
      rows = predictRainbowTastes(saveState, pokemon, Math.max(20, need));
      rainbowMemo.set(key, rows);
    }
    return rows.length === need ? rows : rows.slice(0, need);
  }

  function getRainbowCandyStock(saveState) {
    if (!saveState || typeof saveState !== "object") return 0;
    const base = saveState.items?.["mystery-candy"] ?? saveState.bag?.["mystery-candy"] ?? 0;
    const stash = saveState.link?.stash?.items?.["mystery-candy"] ?? 0;
    return Math.max(0, Math.floor(+base || 0)) + Math.max(0, Math.floor(+stash || 0));
  }

  function getSpriteUrl(speciesId, shiny) {
    const id = Number(speciesId);
    if (!Number.isFinite(id) || id <= 0) return "";
    try {
      if (typeof root.PCC?.ui?.sprite === "function") {
        const u = root.PCC.ui.sprite(id, Boolean(shiny));
        if (u) return u;
      }
    } catch (err) {
      // Fallback
    }
    try {
      return new URL(
        `assets/pokemon/${shiny ? "shiny/" : ""}${encodeURIComponent(String(id))}.png`,
        root.document?.baseURI || root.location?.href || "https://pokecatch-online.app/"
      ).href;
    } catch (err) {
      return "";
    }
  }

  let isDestroyed = false;
  const pendingTimeouts = new Set();
  const pendingIntervals = new Set();
  const pendingRafs = new Set();

  function isSupersededByNewerGen() {
    const docEl = root.document?.documentElement;
    if (!docEl || typeof docEl.getAttribute !== "function") return false;
    const curGen = docEl.getAttribute(GEN_ATTR);
    return Boolean(curGen && curGen !== MY_GEN);
  }

  function guardAlive() {
    if (isDestroyed) return false;
    const superseded = isSupersededByNewerGen();
    if (superseded || !isExtensionContextAlive()) {
      teardown({ superseded });
      return false;
    }
    return true;
  }

  function safeSetTimeout(fn, delay) {
    if (isDestroyed) return null;
    const id = root.setTimeout(() => {
      pendingTimeouts.delete(id);
      if (guardAlive()) fn();
    }, delay);
    pendingTimeouts.add(id);
    return id;
  }

  function safeSetInterval(fn, delay) {
    if (isDestroyed) return null;
    const id = root.PCG_QOL.pollUI(() => {
      if (!guardAlive()) {
        id();
        pendingIntervals.delete(id);
        return;
      }
      fn();
    }, delay);
    pendingIntervals.add(id);
    return id;
  }

  function clearAllTimers() {
    for (const id of pendingTimeouts) {
      try {
        root.clearTimeout(id);
      } catch (_) {}
    }
    pendingTimeouts.clear();
    for (const id of pendingIntervals) {
      try {
        id();
      } catch (_) {}
    }
    pendingIntervals.clear();
    if (typeof root.cancelAnimationFrame === "function") {
      for (const id of pendingRafs) {
        try {
          root.cancelAnimationFrame(id);
        } catch (_) {}
      }
    }
    pendingRafs.clear();
  }

  function isValidResolvedName(name, speciesId) {
    if (typeof name !== "string") return false;
    const s = name.trim();
    if (!s) return false;
    if (/^#?\d+$/.test(s)) return false;
    if (/^No\.?\s*\d+$/i.test(s)) return false;
    if (speciesId != null && (s === String(speciesId) || s === "#" + String(speciesId))) return false;
    return true;
  }

  const MODAL_HEADER_NOISE_RE = /^(?:口味|宝可方块|彩虹宝可方块|关闭|给予|确认|取消|go[uû]ts?|tastes?|fermer|donner|close|give|\?|？|×|✕|X|★|✦|\s)+$/i;

  function cleanModalNameCandidate(raw) {
    if (typeof raw !== "string") return "";
    let s = raw
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s*[★✦✨]\s*$/g, "")
      .replace(/\s*Lv\.?\s*\d+\s*$/i, "")
      .replace(/^(?:口味|go[uû]ts?|tastes?)\s*[·:：\-]\s*/i, "")
      .replace(/^(?:#\s*\d+|No\.?\s*\d+)\s+/i, "")
      .trim();
    if (!s || MODAL_HEADER_NOISE_RE.test(s) || /^#?\d+$/.test(s) || /^No\.?\s*\d+$/i.test(s)) {
      return "";
    }
    return s;
  }

  function extractModalSpriteHints(modalEl) {
    if (!modalEl || typeof modalEl.querySelector !== "function") {
      return { speciesId: 0, shiny: null };
    }
    const img =
      modalEl.querySelector(".dc-sum img") ||
      modalEl.querySelector('img[src*="/pokemon/"]') ||
      modalEl.querySelector("img");
    const spriteSrc = img?.getAttribute?.("src") || img?.src || "";
    const m = /\/pokemon\/(shiny\/)?(\d+)\.(?:png|webp|gif|svg)/i.exec(spriteSrc);
    return {
      speciesId: m ? Number(m[2]) : 0,
      shiny: m ? Boolean(m[1]) : null
    };
  }

  function extractModalMonName(modalEl) {
    if (!modalEl || typeof modalEl.querySelector !== "function") return "";
    const directSelectors = [
      ".dc-head .dc-sum > span",
      ".dc-head .dc-sum span",
      ".dc-sum > span",
      ".dc-sum span",
      ".dc-sum .name",
      ".gt-mon",
      ".gt-name",
      ".gt-who",
      ".gt-species",
      ".gt-head .name",
      ".gt-hd .name",
      ".modal-head .name",
      ".modal-hd .name",
      ".m-head .name",
      ".m-hd .name"
    ];
    for (const sel of directSelectors) {
      const el = modalEl.querySelector(sel);
      if (!el || el.closest?.("button")) continue;
      const cand = cleanModalNameCandidate(el.textContent || "");
      if (cand) return cand;
    }

    const head =
      modalEl.querySelector(".dc-head, .gt-head, .gt-hd, .gt-top, .modal-head, .modal-hd, .m-head, .m-hd, header") ||
      modalEl.firstElementChild;
    if (head && typeof head.querySelectorAll === "function") {
      const els = Array.from(head.querySelectorAll("span, b, strong, h1, h2, h3, h4, div, small"));
      for (let i = els.length - 1; i >= 0; i--) {
        const el = els[i];
        if (!el || el.closest?.("button")) continue;
        // Prefer leaf-ish nodes so combined header text like "口味 ? 暗黑酋雷姆 X" doesn't swallow everything.
        if (el.children && el.children.length > 0) continue;
        const cand = cleanModalNameCandidate(el.textContent || "");
        if (cand) return cand;
      }
      if (head.childNodes) {
        for (let i = head.childNodes.length - 1; i >= 0; i--) {
          const n = head.childNodes[i];
          if (n && n.nodeType === 3) {
            const cand = cleanModalNameCandidate(n.nodeValue || n.textContent || "");
            if (cand) return cand;
          }
        }
      }
      const headText = String(head.textContent || "");
      const stripped = cleanModalNameCandidate(
        headText
          .replace(/口味|go[uû]ts?|tastes?/gi, " ")
          .replace(/(?:^|\s)[xX×✕?？](?=\s|$)/g, " ")
          .replace(/[?？×✕]/g, " ")
          .trim()
      );
      if (stripped) return stripped;
    }

    const imgAlt = cleanModalNameCandidate(
      modalEl.querySelector(".dc-sum img, img")?.getAttribute?.("alt") || ""
    );
    return imgAlt || "";
  }

  let megaOverlayNameMapCache = null;
  let megaOverlaySourceRef = null;

  function lookupMegaOverlayName(id) {
    try {
      const overlay = root.MegaDexOverlay;
      if (!overlay) return "";
      if (typeof overlay.speciesName === "function") {
        const n = overlay.speciesName(id);
        if (isValidResolvedName(n, id)) return n.trim();
      }
      const stones = overlay.MEGA_STONES;
      if (Array.isArray(stones)) {
        if (megaOverlaySourceRef !== stones || !megaOverlayNameMapCache) {
          megaOverlaySourceRef = stones;
          megaOverlayNameMapCache = new Map();
          for (const s of stones) {
            if (Number.isInteger(s?.megaId) && s?.name) {
              megaOverlayNameMapCache.set(s.megaId, String(s.name).trim());
            }
          }
        }
        const hit = megaOverlayNameMapCache.get(id);
        if (isValidResolvedName(hit, id)) return hit;
      }
    } catch (_) {
      // Ignore lookup errors
    }
    return "";
  }

  function lookupModelDexName(id) {
    try {
      const model = root.POKECATCH_MODEL;
      if (!model || typeof model !== "object") return "";
      const tables = [model.dex, model.species, model.pokemon, model.names, model.megaNames, model.formNames];
      for (const tbl of tables) {
        if (!tbl || typeof tbl !== "object") continue;
        const hit = tbl[id] ?? tbl[String(id)];
        if (typeof hit === "string" && isValidResolvedName(hit, id)) return hit.trim();
        if (Array.isArray(hit) && isValidResolvedName(hit[0], id)) return hit[0].trim();
        if (hit && typeof hit === "object") {
          const hn = hit.name || hit.n || hit.zh || hit.cn;
          if (isValidResolvedName(hn, id)) return hn.trim();
        }
      }
    } catch (_) {
      // Ignore lookup errors
    }
    return "";
  }

  function lookupSpeciesTableName(id) {
    try {
      const sp =
        root.PCC?.data?.species?.[id] ??
        root.PCC?.data?.species?.[String(id)] ??
        root.PCC_DATA?.species?.[id] ??
        root.PCC_DATA?.species?.[String(id)];
      if (typeof sp === "string" && isValidResolvedName(sp, id)) return sp.trim();
      if (Array.isArray(sp) && isValidResolvedName(sp[0], id)) return sp[0].trim();
      if (sp && typeof sp === "object") {
        const sn = sp.name || sp.n || sp.zh;
        if (isValidResolvedName(sn, id)) return sn.trim();
      }
    } catch (_) {
      // Ignore lookup errors
    }
    return "";
  }

  function resolveMonName(monOrId, modalEl) {
    const isObj = Boolean(monOrId && typeof monOrId === "object");
    const id = Number(isObj ? monOrId.id : monOrId);
    if (isObj) {
      if (isValidResolvedName(monOrId.nick, id)) return monOrId.nick.trim();
      if (isValidResolvedName(monOrId.name, id)) return monOrId.name.trim();
    }

    let pccFallbackName = "";
    if (Number.isFinite(id) && id > 0) {
      // 1. Check PCC.dex.name(id) — verify it does not return "#64601" or String(id)
      try {
        const dex = root.PCC?.dex;
        if (dex && typeof dex.name === "function") {
          const n = dex.name(id);
          if (isValidResolvedName(n, id)) {
            const isBaseFallbackOnly = typeof dex.has === "function" && !dex.has(id);
            if (!isBaseFallbackOnly) return n.trim();
            pccFallbackName = n.trim();
          }
        }
      } catch (_) {
        // Ignore
      }

      // 2. Check exact species tables, POKECATCH_MODEL.dex / megaNames, built-in special forms, and MegaDexOverlay
      const tableHit = lookupSpeciesTableName(id);
      if (tableHit) return tableHit;

      const modelHit = lookupModelDexName(id);
      if (modelHit) return modelHit;

      const specialHit = SPECIAL_FORM_NAMES[id];
      if (isValidResolvedName(specialHit, id)) return specialHit;

      const overlayHit = lookupMegaOverlayName(id);
      if (overlayHit) return overlayHit;
    }

    // 3. Authoritative live .gt-modal header fallback when .gt-modal is open
    const liveModal =
      modalEl ||
      root.document?.querySelector?.("#modal-root .gt-modal") ||
      root.document?.querySelector?.(".gt-modal") ||
      null;
    if (liveModal) {
      const spHints = extractModalSpriteHints(liveModal);
      const modalMatchesId = Boolean(modalEl) || !spHints.speciesId || !Number.isFinite(id) || id <= 0 || spHints.speciesId === id;
      if (modalMatchesId) {
        const modalName = extractModalMonName(liveModal);
        if (isValidResolvedName(modalName, id)) return modalName;
      }
    }

    // 4. Base-species fallback from PCC.dex.name if form wasn't in any exact table
    if (pccFallbackName) return pccFallbackName;

    // 5. Final ID fallback (single formatted ID, never duplicated by caller)
    return formatDexId(id);
  }

  function formatDexId(speciesId) {
    return "#" + String(Math.max(0, Number(speciesId) || 0)).padStart(3, "0");
  }

  function formatMonHeaderLabel(mon, modalEl) {
    const numId = Number(mon?.id);
    const dexTag = formatDexId(numId);
    const nick = typeof mon?.nick === "string" ? mon.nick.trim() : "";
    let displayName = isValidResolvedName(nick, numId) ? nick : "";
    if (!displayName) {
      const resolved = resolveMonName(mon, modalEl);
      if (isValidResolvedName(resolved, numId)) {
        displayName = resolved.trim();
      }
    }
    if (!displayName && modalEl) {
      const modalName = extractModalMonName(modalEl);
      if (isValidResolvedName(modalName, numId)) {
        displayName = modalName.trim();
      }
    }
    if (displayName) {
      // Strip redundant leading dex ID (e.g. "#382 盖欧卡" -> "盖欧卡") so we NEVER output "#382 #382".
      displayName = displayName
        .replace(/^(?:#\s*0*(\d+)|No\.?\s*0*(\d+))\s*/i, (m, a, b) => {
          const parsed = Number(a || b);
          return Number.isFinite(numId) && parsed === numId ? "" : m;
        })
        .trim();
    }
    if (!displayName || displayName === dexTag || /^#?\d+$/.test(displayName) || /^No\.?\s*\d+$/i.test(displayName)) {
      return dexTag;
    }
    return `${dexTag} ${displayName}`;
  }

  function ensureStyles() {
    const doc = root.document;
    if (!doc || !guardAlive()) return;
    const allStyles = Array.from(
      doc.querySelectorAll?.("#pkc-pbf-styles, #pcg-qol-pokeblock-filter-styles") || []
    );
    let el = doc.getElementById(STYLE_ID);
    for (const st of allStyles) {
      if (st !== el) {
        try {
          st.remove();
        } catch (_) {}
      }
    }
    if (!el) {
      el = doc.createElement("style");
      el.id = STYLE_ID;
      el.setAttribute("data-pcg-own", "1");
      el.setAttribute(NODE_GEN_ATTR, MY_GEN);
      el.setAttribute("data-pcg-pbf-inst", INSTANCE_ID);
      el.textContent = STYLES_TEXT;
      (doc.head || doc.documentElement)?.appendChild(el);
    } else {
      el.setAttribute("data-pcg-own", "1");
      el.setAttribute(NODE_GEN_ATTR, MY_GEN);
      el.setAttribute("data-pcg-pbf-inst", INSTANCE_ID);
      if (el.textContent !== STYLES_TEXT) el.textContent = STYLES_TEXT;
    }
  }

  function createRafThrottle(fn) {
    let pending = false;
    return () => {
      if (pending || !guardAlive()) return;
      pending = true;
      if (typeof root.requestAnimationFrame === "function") {
        let rafId = null;
        rafId = root.requestAnimationFrame(() => {
          pendingRafs.delete(rafId);
          pending = false;
          if (guardAlive()) fn();
        });
        pendingRafs.add(rafId);
      } else {
        safeSetTimeout(() => {
          pending = false;
          if (guardAlive()) fn();
        }, 16);
      }
    };
  }

  // ---------------------------------------------------------------------------
  // 2. Extended Filter State & Predicate (+ Taste King Criteria)
  // ---------------------------------------------------------------------------
  function createEmptyTasteKing() {
    return {
      up: "",
      down: "",
      maxStep: 10,
      shinyOnly: true
    };
  }

  function createEmptyFilterState() {
    return {
      tasteFill: null,
      tasteDown: new Set(),
      tasteUp: new Set(),
      megaState: null,
      tasteKing: createEmptyTasteKing()
    };
  }

  function resetTasteKingState(fs) {
    if (!fs) return;
    if (!fs.tasteKing) fs.tasteKing = createEmptyTasteKing();
    fs.tasteKing.up = "";
    fs.tasteKing.down = "";
    fs.tasteKing.maxStep = 10;
    fs.tasteKing.shinyOnly = true;
  }

  function resetFilterState(fs) {
    fs.tasteFill = null;
    fs.tasteDown.clear();
    fs.tasteUp.clear();
    fs.megaState = null;
    resetTasteKingState(fs);
  }

  function isTasteKingActive(fs) {
    const tk = fs?.tasteKing;
    return Boolean(tk && (tk.up || tk.down));
  }

  function countActiveFilters(fs) {
    if (!fs) return 0;
    let n = 0;
    if (fs.tasteFill === "partial" || fs.tasteFill === "full") n++;
    n += fs.tasteDown.size + fs.tasteUp.size;
    if (fs.megaState === "applied" || fs.megaState === "eligible") n++;
    return n;
  }

  function findTasteKingHit(saveState, pokemon, tk) {
    if (!saveState || !pokemon || pokemon.uid == null || !tk) return null;
    if (!tk.up && !tk.down) return null;
    if (tk.up && tk.down && tk.up === tk.down) return null;
    if (tk.shinyOnly && !pokemon.shiny) return null;
    const maxStep = Math.max(1, Math.min(DEFAULT_PREDICT_ROLL_COUNT, Number(tk.maxStep) || 10));
    const rows = predictRainbowTastesCached(saveState, pokemon, maxStep);
    for (let i = 0; i < rows.length && i < maxStep; i++) {
      const r = rows[i];
      if ((!tk.up || r.up === tk.up) && (!tk.down || r.dn === tk.down)) {
        return r;
      }
    }
    return null;
  }

  function describeTasteKingTarget(tk) {
    if (!tk || (!tk.up && !tk.down)) return "";
    const parts = [];
    if (tk.up && TASTE_KING_SHORT[tk.up]) parts.push(`增${TASTE_KING_SHORT[tk.up]}`);
    if (tk.down && TASTE_KING_SHORT[tk.down]) parts.push(`减${TASTE_KING_SHORT[tk.down]}`);
    return parts.join(" ");
  }

  function matchesExtendedFilter(pokemon, fs) {
    if (!fs) return true;
    if (!pokemon || typeof pokemon !== "object") return false;
    if (fs.tasteFill === "partial" || fs.tasteFill === "full") {
      if (!hasOpenedRainbowTaste(pokemon)) return false;
      const isFull = computeTotalPositiveTasteEffect(pokemon) >= TASTE_CAP_EFFECT - TASTE_CAP_EPSILON;
      if (fs.tasteFill === "partial" && isFull) return false;
      if (fs.tasteFill === "full" && !isFull) return false;
    }
    if (fs.tasteDown.size > 0) {
      const h = pokemon.taste?.h;
      if (!h || !fs.tasteDown.has(h)) return false;
    }
    if (fs.tasteUp.size > 0) {
      const up = pokemon.taste?.up;
      if (!up || typeof up !== "object") return false;
      let hit = false;
      for (const k of fs.tasteUp) {
        if (Number(up[k]) > 0) {
          hit = true;
          break;
        }
      }
      if (!hit) return false;
    }
    if (fs.megaState === "applied") {
      if (!MEGA_FORM_ID_SET.has(Number(pokemon.id))) return false;
    } else if (fs.megaState === "eligible") {
      if (!REGULAR_MEGA_ELIGIBLE_BASE_ID_SET.has(Number(pokemon.id))) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // 3. Filter Extension Controller (PC & Event Picker)
  // ---------------------------------------------------------------------------
  const pcFilterState = createEmptyFilterState();
  const eventFilterState = createEmptyFilterState();
  const scopes = {
    pc: { key: "pc", filterState: pcFilterState, sfSel: "#pc-sf", actSel: "#pc-active" },
    event: { key: "event", filterState: eventFilterState, sfSel: "#evt-sf", actSel: "#evt-active" }
  };

  let isSelfMutating = false;
  let rootObserver = null;
  let scopeObserver = null;
  const observedPanels = new WeakSet();
  const observedActive = new WeakSet();
  const boundSfRoots = new WeakSet();
  const boundActive = new WeakSet();
  const boundListeners = [];

  function isEnabled() {
    return !isDestroyed && QOL.getPref("pokeblockFilter") !== false;
  }

  function isTasteKingEnabled() {
    return !isDestroyed && QOL.getPref("pageEmbeds") !== false;
  }

  function isPcInTeamScreen() {
    const doc = root.document;
    if (!doc) return false;
    const sticky = doc.querySelector(".pc-sticky");
    if (!sticky) return false;
    if (sticky.closest("#screen-pension")) return false;
    return Boolean(sticky.closest("#screen-team"));
  }

  function isEventPickerOpen() {
    return Boolean(root.document?.getElementById?.("evt-pick")?.classList?.contains("open"));
  }

  function ensureArrayFilterHook() {
    const arrProto = (root.Array || Array).prototype;
    const cur = arrProto.filter;
    if (typeof cur !== "function") return null;
    if (cur[ARRAY_FILTER_PATCH_SYMBOL]) return cur[ARRAY_FILTER_PATCH_SYMBOL];
    const orig = cur;
    const reg = { delegate: null };
    const wrapped = function (cb, thisArg) {
      if (!reg.delegate) return orig.apply(this, arguments);
      return reg.delegate.call(this, orig, cb, thisArg, arguments);
    };
    try {
      Object.defineProperty(wrapped, ARRAY_FILTER_PATCH_SYMBOL, { value: reg, configurable: true });
    } catch (err) {
      wrapped[ARRAY_FILTER_PATCH_SYMBOL] = reg;
    }
    arrProto.filter = wrapped;
    return reg;
  }

  const arrayFilterReg = ensureArrayFilterHook();
  const filterDelegate = function (origFilter, cb, thisArg, rawArgs) {
    const hasPcExt = isEnabled() && countActiveFilters(pcFilterState) > 0;
    const hasPcTk = isTasteKingEnabled() && isTasteKingActive(pcFilterState) && isPcInTeamScreen();
    const hasEvt = isEnabled() && countActiveFilters(eventFilterState) > 0;
    if (!hasPcExt && !hasPcTk && !hasEvt) return origFilter.apply(this, rawArgs);
    if (!Array.isArray(this) || this.length === 0 || typeof cb !== "function") {
      return origFilter.apply(this, rawArgs);
    }
    const first = this[0];
    if (!first || typeof first !== "object" || typeof first.uid !== "string" || !Number.isInteger(first.id)) {
      return origFilter.apply(this, rawArgs);
    }
    const liveSave = QOL.readSave();
    if (liveSave && (this === liveSave.mons || this === liveSave.pension?.mons)) {
      return origFilter.apply(this, rawArgs);
    }
    const cbSrc = Function.prototype.toString.call(cb);
    let applyExt = null;
    let applyTk = false;
    if ((hasPcExt || hasPcTk) && cbSrc.includes(".famHit(") && cbSrc.includes(".tierOf(")) {
      if (hasPcExt) applyExt = pcFilterState;
      if (hasPcTk) applyTk = true;
    } else if (hasEvt && isEventPickerOpen()) {
      const isEvtGrid = cbSrc.includes(".includes(") && cbSrc.includes(".uid)") && (cbSrc.match(/&&/g)?.length || 0) >= 2;
      const isEvtCount = /&&\s*\(!\w+\s*\|\|\s*\w+\(\w+\)\s*>\s*0\)/.test(cbSrc);
      if (isEvtGrid || isEvtCount) applyExt = eventFilterState;
    }
    if (!applyExt && !applyTk) return origFilter.apply(this, rawArgs);
    const tkCfg = applyTk ? pcFilterState.tasteKing : null;
    return origFilter.call(this, function (mon, idx, arr) {
      if (!cb.call(thisArg, mon, idx, arr)) return false;
      if (applyExt && !matchesExtendedFilter(mon, applyExt)) return false;
      if (tkCfg && !findTasteKingHit(liveSave, mon, tkCfg)) return false;
      return true;
    });
  };

  const MAIN_BRIDGE_SYNC_EVENT = "pcg-pbf-filter-sync";
  const MAIN_BRIDGE_READY_EVENT = "pcg-pbf-bridge-ready";
  const MAIN_BRIDGE_SYNC_ATTR = "data-pcg-pbf-sync";
  let lastMainSyncSig = "";

  function collectAllowedUidsForPc(save, hasExt, hasTk) {
    if (!save) return { extUids: null, tkUids: null };
    const extUids = hasExt ? [] : null;
    const tkUids = hasTk ? [] : null;
    const seen = new Set();
    const visit = (m) => {
      if (!m || typeof m !== "object" || m.uid == null) return;
      const u = String(m.uid);
      if (seen.has(u)) return;
      seen.add(u);
      if (extUids && matchesExtendedFilter(m, pcFilterState)) extUids.push(u);
      if (tkUids && findTasteKingHit(save, m, pcFilterState.tasteKing)) tkUids.push(u);
    };
    if (Array.isArray(save.mons)) {
      for (const m of save.mons) visit(m);
    }
    for (const m of iterLivingMons(save)) visit(m);
    return { extUids, tkUids };
  }

  function collectAllowedUidsForEvent(save, hasEvt) {
    if (!hasEvt || !save) return null;
    const out = [];
    const seen = new Set();
    const visit = (m) => {
      if (!m || typeof m !== "object" || m.uid == null) return;
      const u = String(m.uid);
      if (seen.has(u)) return;
      seen.add(u);
      if (matchesExtendedFilter(m, eventFilterState)) out.push(u);
    };
    for (const m of iterLivingMons(save)) visit(m);
    for (const m of collectFriendLendMons(save)) visit(m);
    return out;
  }

  function pushMainWorldFilterState(force) {
    if (typeof root.dispatchEvent !== "function" || typeof root.CustomEvent !== "function") return;
    const pcExtActive = !isDestroyed && isEnabled() && countActiveFilters(pcFilterState) > 0;
    const pcTkActive = !isDestroyed && isTasteKingEnabled() && isTasteKingActive(pcFilterState);
    const evtActive = !isDestroyed && isEnabled() && countActiveFilters(eventFilterState) > 0;

    let pcExtUids = null;
    let pcTkUids = null;
    let evtUids = null;
    if (pcExtActive || pcTkActive || evtActive) {
      const save = QOL.readSave();
      if (pcExtActive || pcTkActive) {
        const res = collectAllowedUidsForPc(save, pcExtActive, pcTkActive);
        pcExtUids = res.extUids;
        pcTkUids = res.tkUids;
      }
      if (evtActive) {
        evtUids = collectAllowedUidsForEvent(save, evtActive);
      }
    }

    const sig = [
      pcExtActive ? 1 : 0,
      pcExtUids ? pcExtUids.join(",") : "",
      pcTkActive ? 1 : 0,
      pcTkUids ? pcTkUids.join(",") : "",
      evtActive ? 1 : 0,
      evtUids ? evtUids.join(",") : ""
    ].join("|");
    if (!force && sig === lastMainSyncSig) return;
    lastMainSyncSig = sig;

    const payload = {
      pcExtActive,
      pcExtUids,
      pcTkActive,
      pcTkUids,
      evtActive,
      evtUids
    };
    const jsonStr = JSON.stringify(payload);
    const docEl = root.document?.documentElement || null;
    const prevSelf = isSelfMutating;
    isSelfMutating = true;
    try {
      if (docEl) docEl.setAttribute(MAIN_BRIDGE_SYNC_ATTR, jsonStr);
      root.dispatchEvent(new root.CustomEvent(MAIN_BRIDGE_SYNC_EVENT, { detail: jsonStr }));
    } catch (err) {
      // Ignore bridge dispatch error
    } finally {
      if (docEl) {
        try {
          docEl.removeAttribute(MAIN_BRIDGE_SYNC_ATTR);
        } catch (err) {
          // Ignore
        }
      }
      isSelfMutating = prevSelf;
    }
  }

  function syncArrayFilterDelegate(forceBridge) {
    if (arrayFilterReg) {
      const need =
        (isEnabled() && (countActiveFilters(pcFilterState) > 0 || countActiveFilters(eventFilterState) > 0)) ||
        (isTasteKingEnabled() && isTasteKingActive(pcFilterState));
      arrayFilterReg.delegate = need ? filterDelegate : null;
    }
    pushMainWorldFilterState(Boolean(forceBridge));
  }

  function getScopeDom(sc) {
    const doc = root.document;
    const sfRoot = doc?.querySelector?.(sc.sfSel) || null;
    const panel = sfRoot?.querySelector?.(".sf-fp") || null;
    const btn = sfRoot?.querySelector?.(".sf-f") || null;
    const badge = btn?.querySelector?.(".sf-n") || null;
    const active = doc?.querySelector?.(sc.actSel) || null;
    return { sfRoot, panel, btn, badge, active };
  }

  function resolveNativeCount(dom) {
    const { panel, badge, active } = dom;
    const hasNative = Boolean(panel?.querySelector?.(".sf-h:not([data-pkc-ext-filter='1'])"));
    if (panel && !panel.hidden && hasNative) {
      return panel.querySelectorAll(".sf-grid:not([data-pkc-ext-filter='1']) .sf-o.on, .sf-tog:not([data-pkc-ext-filter='1']) .sf-t.on").length;
    }
    if (active) {
      let c = 0;
      for (const p of active.querySelectorAll(".pill[data-clear]:not([data-pkc-ext-pill='1'])")) {
        const k = p.dataset?.clear || "";
        if (k === "q" || k === "shiny" || k === "all") continue;
        c++;
      }
      if (c > 0) return c;
    }
    if (!badge) return 0;
    const txt = String(badge.textContent || "").trim();
    if (badge.dataset?.pkcLastTotal !== undefined && txt === badge.dataset.pkcLastTotal) {
      return Math.max(0, Number(badge.dataset.pkcNativeCount) || 0);
    }
    return Math.max(0, parseInt(txt, 10) || 0);
  }

  function buildExtendedSections(fs) {
    const doc = root.document;
    const frag = doc.createDocumentFragment();
    const makeHeader = (title, groupKey, hasSel) => {
      const hd = doc.createElement("div");
      hd.className = "sf-h pkc-ext-menu";
      hd.setAttribute("data-pkc-ext-filter", "1");
      hd.setAttribute("data-pcg-own", "1");
      hd.setAttribute("data-pkc-sec-group", groupKey);
      const sp = doc.createElement("span");
      sp.textContent = title;
      hd.appendChild(sp);
      if (hasSel) {
        const clr = doc.createElement("button");
        clr.type = "button";
        clr.className = "sf-x";
        clr.setAttribute("data-pkc-clr", groupKey);
        clr.setAttribute("data-pcg-own", "1");
        clr.textContent = "清除";
        hd.appendChild(clr);
      }
      return hd;
    };

    frag.appendChild(makeHeader("宝可方块加成", "tasteFill", Boolean(fs.tasteFill)));
    const fillRow = doc.createElement("div");
    fillRow.className = "sf-tog pkc-ext-menu";
    fillRow.setAttribute("data-pkc-ext-filter", "1");
    fillRow.setAttribute("data-pcg-own", "1");
    for (const opt of TASTE_FILL_OPTIONS) {
      const b = doc.createElement("button");
      b.type = "button";
      b.className = `sf-t${fs.tasteFill === opt.value ? " on" : ""}`;
      b.setAttribute("data-pkc-ext-group", "tasteFill");
      b.setAttribute("data-pkc-ext-val", opt.value);
      b.title = opt.title;
      b.textContent = opt.label;
      fillRow.appendChild(b);
    }
    frag.appendChild(fillRow);

    frag.appendChild(makeHeader("偏食降低 (-20%)", "tasteDown", fs.tasteDown.size > 0));
    const dnGrid = doc.createElement("div");
    dnGrid.className = `sf-grid w pkc-ext-menu${fs.tasteDown.size > 0 ? " picked" : ""}`;
    dnGrid.setAttribute("data-pkc-ext-filter", "1");
    dnGrid.setAttribute("data-pcg-own", "1");
    dnGrid.setAttribute("data-pkc-grid-group", "tasteDown");
    for (const k of TASTE_ORDER) {
      const m = TASTE_STAT_META[k];
      const b = doc.createElement("button");
      b.type = "button";
      b.className = `sf-o${fs.tasteDown.has(k) ? " on" : ""}`;
      b.setAttribute("data-pkc-ext-group", "tasteDown");
      b.setAttribute("data-pkc-ext-val", k);
      b.innerHTML = `<span class="pkc-taste-chip is-dn"><i class="pkc-taste-dot" style="background:${m.hex}"></i>减${QOL.escHtml(m.zh)}</span>`;
      dnGrid.appendChild(b);
    }
    frag.appendChild(dnGrid);

    frag.appendChild(makeHeader("偏食提升 (+%)", "tasteUp", fs.tasteUp.size > 0));
    const upGrid = doc.createElement("div");
    upGrid.className = `sf-grid w pkc-ext-menu${fs.tasteUp.size > 0 ? " picked" : ""}`;
    upGrid.setAttribute("data-pkc-ext-filter", "1");
    upGrid.setAttribute("data-pcg-own", "1");
    upGrid.setAttribute("data-pkc-grid-group", "tasteUp");
    for (const k of TASTE_ORDER) {
      const m = TASTE_STAT_META[k];
      const b = doc.createElement("button");
      b.type = "button";
      b.className = `sf-o${fs.tasteUp.has(k) ? " on" : ""}`;
      b.setAttribute("data-pkc-ext-group", "tasteUp");
      b.setAttribute("data-pkc-ext-val", k);
      b.innerHTML = `<span class="pkc-taste-chip is-up"><i class="pkc-taste-dot" style="background:${m.hex}"></i>增${QOL.escHtml(m.zh)}</span>`;
      upGrid.appendChild(b);
    }
    frag.appendChild(upGrid);

    frag.appendChild(makeHeader("超级进化", "megaState", Boolean(fs.megaState)));
    const megaRow = doc.createElement("div");
    megaRow.className = "sf-tog pkc-ext-menu";
    megaRow.setAttribute("data-pkc-ext-filter", "1");
    megaRow.setAttribute("data-pcg-own", "1");
    for (const opt of MEGA_STATE_OPTIONS) {
      const b = doc.createElement("button");
      b.type = "button";
      b.className = `sf-t${fs.megaState === opt.value ? " on" : ""}`;
      b.setAttribute("data-pkc-ext-group", "megaState");
      b.setAttribute("data-pkc-ext-val", opt.value);
      b.title = opt.title;
      b.textContent = opt.label;
      megaRow.appendChild(b);
    }
    frag.appendChild(megaRow);
    return frag;
  }

  function buildExtendedPills(fs, scopeKey) {
    const doc = root.document;
    const pills = [];
    const makePill = (clearSpec, html) => {
      const b = doc.createElement("button");
      b.type = "button";
      b.className = "pill";
      b.setAttribute("data-pkc-ext-pill", "1");
      b.setAttribute("data-pcg-own", "1");
      b.setAttribute("data-pkc-clear-ext", clearSpec);
      b.innerHTML = html;
      return b;
    };
    if (isEnabled()) {
      if (fs.tasteFill) {
        const meta = TASTE_FILL_OPTIONS.find((o) => o.value === fs.tasteFill);
        if (meta) pills.push(makePill("tasteFill", `${QOL.escHtml(meta.pillLabel)}<i>✕</i>`));
      }
      for (const k of TASTE_ORDER) {
        if (!fs.tasteDown.has(k)) continue;
        const m = TASTE_STAT_META[k];
        pills.push(makePill(`tasteDown:${k}`, `<span class="pkc-pill-dot" style="background:${m.hex}"></span>减${QOL.escHtml(m.zh)}<i>✕</i>`));
      }
      for (const k of TASTE_ORDER) {
        if (!fs.tasteUp.has(k)) continue;
        const m = TASTE_STAT_META[k];
        pills.push(makePill(`tasteUp:${k}`, `<span class="pkc-pill-dot" style="background:${m.hex}"></span>增${QOL.escHtml(m.zh)}<i>✕</i>`));
      }
      if (fs.megaState) {
        const meta = MEGA_STATE_OPTIONS.find((o) => o.value === fs.megaState);
        if (meta) pills.push(makePill("megaState", `${QOL.escHtml(meta.pillLabel)}<i>✕</i>`));
      }
    }
    if (scopeKey === "pc" && isTasteKingEnabled() && isTasteKingActive(fs) && isPcInTeamScreen()) {
      const tk = fs.tasteKing;
      const desc = describeTasteKingTarget(tk);
      const shinyLbl = tk.shinyOnly ? "闪" : "全";
      pills.push(
        makePill(
          "tasteKing",
          `🍬 口味王: ${QOL.escHtml(desc)} ≤${tk.maxStep}颗(${shinyLbl})<i>✕</i>`
        )
      );
    }
    return pills;
  }

  function syncEvtLendFilterDom() {
    const doc = root.document;
    const evtLend = doc?.getElementById?.("evt-lend");
    if (!evtLend) return;
    const active = isEnabled() && countActiveFilters(eventFilterState) > 0;
    const lendMap = new Map();
    if (active) {
      for (const m of collectFriendLendMons(QOL.readSave())) {
        if (m?.uid != null) lendMap.set(String(m.uid), m);
      }
    }
    for (const cell of evtLend.querySelectorAll(".pc-cell[data-uid]")) {
      if (!active) {
        if (cell.hidden) cell.hidden = false;
        continue;
      }
      const mon = lendMap.get(String(cell.dataset?.uid || ""));
      const hide = mon ? !matchesExtendedFilter(mon, eventFilterState) : false;
      if (cell.hidden !== hide) cell.hidden = hide;
    }
    for (const grid of evtLend.querySelectorAll(".evt-lend-grid")) {
      const hideGrid = active && !grid.querySelector(".pc-cell:not([hidden])");
      if (grid.hidden !== hideGrid) grid.hidden = hideGrid;
      const prev = grid.previousElementSibling;
      if (prev?.classList?.contains?.("evt-lend-lv") && prev.hidden !== hideGrid) {
        prev.hidden = hideGrid;
      }
    }
  }

  function syncScope(scopeKey) {
    if (!guardAlive()) return;
    const sc = scopes[scopeKey];
    if (!sc) return;
    const dom = getScopeDom(sc);
    const { panel, btn, badge, active } = dom;
    const activeFlag = isEnabled();

    isSelfMutating = true;
    try {
      if (activeFlag || isTasteKingEnabled()) ensureStyles();
      if (panel) {
        const existing = panel.querySelectorAll("[data-pkc-ext-filter='1']");
        const foot = panel.querySelector(".sf-foot");
        if (!activeFlag || !foot) {
          for (const n of existing) n.remove();
        } else if (existing.length === 0) {
          panel.insertBefore(buildExtendedSections(sc.filterState), foot);
        } else {
          const fs = sc.filterState;
          const byGroup = {
            tasteFill: Boolean(fs.tasteFill),
            tasteDown: fs.tasteDown.size > 0,
            tasteUp: fs.tasteUp.size > 0,
            megaState: Boolean(fs.megaState)
          };
          for (const hd of panel.querySelectorAll("[data-pkc-sec-group]")) {
            const gk = hd.getAttribute("data-pkc-sec-group");
            const hasSel = Boolean(byGroup[gk]);
            const clrBtn = hd.querySelector("[data-pkc-clr]");
            if (hasSel && !clrBtn) {
              const b = root.document.createElement("button");
              b.type = "button";
              b.className = "sf-x";
              b.setAttribute("data-pkc-clr", gk);
              b.setAttribute("data-pcg-own", "1");
              b.textContent = "清除";
              hd.appendChild(b);
            } else if (!hasSel && clrBtn) {
              clrBtn.remove();
            }
          }
          for (const g of panel.querySelectorAll("[data-pkc-grid-group]")) {
            g.classList.toggle("picked", Boolean(byGroup[g.getAttribute("data-pkc-grid-group")]));
          }
          for (const optBtn of panel.querySelectorAll("[data-pkc-ext-group]")) {
            const gk = optBtn.getAttribute("data-pkc-ext-group");
            const vk = optBtn.getAttribute("data-pkc-ext-val");
            const on =
              gk === "tasteFill"
                ? fs.tasteFill === vk
                : gk === "megaState"
                  ? fs.megaState === vk
                  : fs[gk]?.has?.(vk) || false;
            optBtn.classList.toggle("on", on);
          }
        }
      }

      const nativeCnt = resolveNativeCount(dom);
      const extCnt = activeFlag ? countActiveFilters(sc.filterState) : 0;
      const totalCnt = nativeCnt + extCnt;
      if (btn) btn.classList.toggle("on", totalCnt > 0 || Boolean(panel && !panel.hidden));
      if (badge) {
        const txt = totalCnt > 0 ? String(totalCnt) : "";
        if (badge.textContent !== txt) badge.textContent = txt;
        if (badge.hidden !== (totalCnt === 0)) badge.hidden = totalCnt === 0;
        if (badge.dataset) {
          badge.dataset.pkcNativeCount = String(nativeCnt);
          badge.dataset.pkcLastTotal = String(totalCnt);
        }
      }
      const clrAll = panel?.querySelector?.(".sf-clr");
      if (clrAll) clrAll.disabled = totalCnt === 0;

      if (active) {
        for (const n of active.querySelectorAll("[data-pkc-ext-pill='1']")) n.remove();
        const nativePills = active.querySelectorAll(".pill:not(.clear):not([data-pkc-ext-pill='1'])");
        const nativeClearAll = active.querySelector(".pill.clear[data-clear='all']:not([data-pkc-ext-pill='1'])");
        const extPills = buildExtendedPills(sc.filterState, scopeKey);
        const totalPills = nativePills.length + extPills.length;
        for (const p of extPills) {
          if (nativeClearAll) active.insertBefore(p, nativeClearAll);
          else active.appendChild(p);
        }
        if (totalPills >= 2) {
          if (!nativeClearAll) {
            const b = root.document.createElement("button");
            b.type = "button";
            b.className = "pill clear";
            b.setAttribute("data-clear", "all");
            b.setAttribute("data-pkc-ext-pill", "1");
            b.setAttribute("data-pcg-own", "1");
            b.textContent = "全部清除";
            active.appendChild(b);
          }
        } else if (nativeClearAll) {
          nativeClearAll.remove();
        }
        if (active.hidden !== (totalPills === 0)) active.hidden = totalPills === 0;
      }
    } finally {
      scopeObserver?.takeRecords?.();
      isSelfMutating = false;
      syncArrayFilterDelegate();
      if (scopeKey === "event") syncEvtLendFilterDom();
    }
  }

  function triggerNativeRefresh(scopeKey) {
    const sc = scopes[scopeKey];
    const active = sc ? root.document?.querySelector?.(sc.actSel) : null;
    if (!active) return false;
    const tmp = root.document.createElement("button");
    tmp.type = "button";
    tmp.setAttribute("data-clear", "type:__pkc_refresh");
    tmp.setAttribute("data-pcg-own", "1");
    tmp.hidden = true;
    const stopProp = (ev) => ev?.stopPropagation?.();
    isSelfMutating = true;
    try {
      active.addEventListener("click", stopProp, false);
      active.appendChild(tmp);
      const ClickCtor = root.MouseEvent || root.Event;
      tmp.dispatchEvent(new ClickCtor("click", { bubbles: true, cancelable: true }));
    } finally {
      active.removeEventListener("click", stopProp, false);
      tmp.remove();
      scopeObserver?.takeRecords?.();
      isSelfMutating = false;
    }
    return true;
  }

  function applyFilterMutation(scopeKey, fn) {
    const sc = scopes[scopeKey];
    if (!sc) return;
    const { panel } = getScopeDom(sc);
    const prevScroll = panel ? panel.scrollTop : 0;
    fn(sc.filterState);
    syncArrayFilterDelegate();
    triggerNativeRefresh(scopeKey);
    syncScope(scopeKey);
    if (scopeKey === "pc") {
      syncTasteKingUi();
      syncCardTags();
      syncTasteFloat();
    }
    if (panel && prevScroll > 0) panel.scrollTop = prevScroll;
  }

  function isOwnNode(node) {
    if (!node || node.nodeType !== 1) return false;
    // Foreign #pkc-taste-float / #pkc-taste-reopen nodes (from another/orphaned script) must NOT be treated as own,
    // so our MutationObserver catches and deduplicates them immediately.
    if (
      node.id === "pkc-taste-float" ||
      node.hasAttribute?.("data-pkc-taste-float") ||
      node.id === REOPEN_CHIP_ID ||
      node.hasAttribute?.("data-pkc-taste-reopen")
    ) {
      return (
        node.getAttribute?.("data-pcg-pbf-inst") === INSTANCE_ID ||
        node.getAttribute?.(NODE_GEN_ATTR) === MY_GEN
      );
    }
    return (
      node.getAttribute?.("data-pcg-own") === "1" ||
      node.getAttribute?.("data-pkc-ext-filter") === "1" ||
      node.getAttribute?.("data-pkc-ext-pill") === "1" ||
      node.getAttribute?.("data-clear") === "type:__pkc_refresh" ||
      node.id === "pcg-taste-king-bar" ||
      Boolean(
        node.classList &&
          (node.classList.contains("pkc-taste-tags") ||
            node.classList.contains("pkc-taste-tag") ||
            node.classList.contains("pcg-tk-btn") ||
            node.classList.contains("pcg-tk-step"))
      )
    );
  }

  function isOwnRecord(rec) {
    if (isOwnNode(rec.target)) return true;
    if (rec.type === "attributes") {
      const a = rec.attributeName;
      if (
        a === "data-pkc-native-count" ||
        a === "data-pkc-last-total" ||
        a === "data-pkc-taste-sig" ||
        a === "data-pcg-tk-step" ||
        a === "data-pkc-placement" ||
        a === "data-pkc-dismissed" ||
        a === NODE_GEN_ATTR ||
        a === GEN_ATTR ||
        a === MAIN_BRIDGE_SYNC_ATTR
      ) {
        return true;
      }
    }
    if (rec.type === "childList") {
      const added = Array.from(rec.addedNodes || []);
      const removed = Array.from(rec.removedNodes || []);
      if ((added.length || removed.length) && added.every(isOwnNode) && removed.every(isOwnNode)) return true;
    }
    return false;
  }

  function attachScopeHandlers(scopeKey) {
    const sc = scopes[scopeKey];
    const dom = getScopeDom(sc);
    const { sfRoot, panel, active } = dom;
    if (typeof MutationObserver === "function") {
      if (!scopeObserver) {
        scopeObserver = new MutationObserver((records) => {
          if (!guardAlive() || isSelfMutating) return;
          if (records.length > 0 && records.every(isOwnRecord)) return;
          if (!isEnabled() && !isTasteKingEnabled()) return;
          for (const k of ["pc", "event"]) {
            const d = getScopeDom(scopes[k]);
            if (records.some((r) => (d.panel && (r.target === d.panel || d.panel.contains(r.target))) || (d.active && (r.target === d.active || d.active.contains(r.target))))) {
              syncScope(k);
            }
          }
          const evtLend = root.document?.getElementById?.("evt-lend");
          if (evtLend && records.some((r) => r.target === evtLend || evtLend.contains(r.target))) {
            syncEvtLendFilterDom();
          }
        });
      }
      const evtLendEl = root.document?.getElementById?.("evt-lend");
      if (evtLendEl && !observedActive.has(evtLendEl)) {
        observedActive.add(evtLendEl);
        scopeObserver.observe(evtLendEl, { childList: true });
      }
      if (panel && !observedPanels.has(panel)) {
        observedPanels.add(panel);
        scopeObserver.observe(panel, { childList: true, attributes: true, attributeFilter: ["hidden"] });
      }
      if (active && !observedActive.has(active)) {
        observedActive.add(active);
        scopeObserver.observe(active, { childList: true, attributes: true, attributeFilter: ["hidden"] });
      }
    }

    if (sfRoot && !boundSfRoots.has(sfRoot)) {
      boundSfRoots.add(sfRoot);
      const onCap = (ev) => {
        if (!isEnabled()) return;
        const btn = ev.target?.closest?.("button");
        if (!btn) return;
        if (btn.getAttribute("data-clr") === "*") {
          resetFilterState(sc.filterState);
          syncArrayFilterDelegate();
          if (scopeKey === "pc") {
            syncTasteKingUi();
            syncCardTags();
            syncTasteFloat();
          }
          return;
        }
        const clrGroup = btn.getAttribute("data-pkc-clr");
        if (clrGroup) {
          ev.preventDefault();
          ev.stopPropagation();
          applyFilterMutation(scopeKey, (fs) => {
            if (clrGroup === "tasteFill") fs.tasteFill = null;
            else if (clrGroup === "megaState") fs.megaState = null;
            else if (clrGroup === "tasteDown") fs.tasteDown.clear();
            else if (clrGroup === "tasteUp") fs.tasteUp.clear();
          });
          return;
        }
        const grp = btn.getAttribute("data-pkc-ext-group");
        const val = btn.getAttribute("data-pkc-ext-val");
        if (grp && val) {
          ev.preventDefault();
          ev.stopPropagation();
          applyFilterMutation(scopeKey, (fs) => {
            if (grp === "tasteFill") fs.tasteFill = fs.tasteFill === val ? null : val;
            else if (grp === "megaState") fs.megaState = fs.megaState === val ? null : val;
            else if (grp === "tasteDown" || grp === "tasteUp") {
              if (fs[grp].has(val)) fs[grp].delete(val);
              else fs[grp].add(val);
            }
          });
        }
      };
      const onBub = (ev) => {
        if (!isEnabled()) return;
        const btn = ev.target?.closest?.("button");
        if (!btn) return;
        const ds = btn.dataset || {};
        if (ds.clr != null || ds.k != null || ds.t != null || btn.classList?.contains("sf-f")) {
          syncScope(scopeKey);
        }
      };
      sfRoot.addEventListener("click", onCap, true);
      sfRoot.addEventListener("click", onBub, false);
      boundListeners.push(
        () => sfRoot.removeEventListener("click", onCap, true),
        () => sfRoot.removeEventListener("click", onBub, false)
      );
    }

    if (active && !boundActive.has(active)) {
      boundActive.add(active);
      const onActCap = (ev) => {
        if (!isEnabled() && !isTasteKingEnabled()) return;
        const clrExt = ev.target?.closest?.("[data-pkc-clear-ext]");
        if (clrExt) {
          ev.preventDefault();
          ev.stopPropagation();
          const [g, s] = (clrExt.getAttribute("data-pkc-clear-ext") || "").split(":");
          applyFilterMutation(scopeKey, (fs) => {
            if (g === "tasteFill") fs.tasteFill = null;
            else if (g === "megaState") fs.megaState = null;
            else if (g === "tasteDown" && s) fs.tasteDown.delete(s);
            else if (g === "tasteUp" && s) fs.tasteUp.delete(s);
            else if (g === "tasteKing") resetTasteKingState(fs);
          });
          return;
        }
        if (ev.target?.closest?.('[data-clear="all"]')) {
          resetFilterState(sc.filterState);
          syncArrayFilterDelegate();
          if (scopeKey === "pc") {
            syncTasteKingUi();
            syncCardTags();
            syncTasteFloat();
          }
        }
      };
      const onActBub = (ev) => {
        if (!isEnabled() && !isTasteKingEnabled()) return;
        const btn = ev.target?.closest?.("[data-clear]");
        if (!btn) return;
        if (btn.getAttribute("data-clear") === "type:__pkc_refresh") {
          ev.stopPropagation?.();
          return;
        }
        syncScope(scopeKey);
      };
      active.addEventListener("click", onActCap, true);
      active.addEventListener("click", onActBub, false);
      boundListeners.push(
        () => active.removeEventListener("click", onActCap, true),
        () => active.removeEventListener("click", onActBub, false)
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 3B. Taste King Quick-Highlight & Filter Bar Inside .pc-sticky (#screen-team)
  // ---------------------------------------------------------------------------
  let tasteKingBarOpen = false;
  let tasteKingBtnEl = null;
  let tasteKingBarEl = null;
  let lastTasteKingBarSig = "";
  let lastTasteKingMatches = [];

  function setNativeInputValue(inputEl, val) {
    if (!inputEl) return false;
    const str = String(val == null ? "" : val);
    try {
      const proto = root.HTMLInputElement && root.HTMLInputElement.prototype;
      const desc = proto ? Object.getOwnPropertyDescriptor(proto, "value") : null;
      if (desc && typeof desc.set === "function") desc.set.call(inputEl, str);
      else inputEl.value = str;
    } catch (err) {
      inputEl.value = str;
    }
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    inputEl.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function locateAndOpenMonInPc(uid, monName) {
    const doc = root.document;
    if (!doc || !uid) return;
    if (doc.querySelector("#modal-root .modal, dialog[open]")) return;
    const escUid =
      typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(String(uid))
        : String(uid).replace(/"/g, '\\"');
    const findCard = () =>
      doc.querySelector(`#pc-grid .pc-cell[data-uid="${escUid}"]`) ||
      doc.querySelector(`#team-slots .slot.filled[data-uid="${escUid}"]`);

    const openCard = (el) => {
      if (!el || !el.isConnected) return false;
      lastClickedUid = String(uid);
      try {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (err) {
        el.scrollIntoView?.();
      }
      el.click();
      return true;
    };

    const direct = findCard();
    if (direct) {
      openCard(direct);
      return;
    }

    // Virtualized fallback: narrow via #pc-search and click matching cell once rendered
    const searchInput = doc.querySelector("#screen-team #pc-search") || doc.getElementById("pc-search");
    if (!searchInput || !monName) return;
    setNativeInputValue(searchInput, monName);
    const deadline = Date.now() + 900;
    const poll = () => {
      if (isDestroyed) return;
      const hit = findCard();
      if (hit) {
        openCard(hit);
        return;
      }
      if (Date.now() < deadline) {
        safeSetTimeout(poll, 45);
      }
    };
    if (typeof root.requestAnimationFrame === "function") {
      let rafId = null;
      rafId = root.requestAnimationFrame(() => {
        pendingRafs.delete(rafId);
        if (!isDestroyed) safeSetTimeout(poll, 35);
      });
      pendingRafs.add(rafId);
    } else {
      safeSetTimeout(poll, 35);
    }
  }

  function collectPcTasteKingMatches(save, tk) {
    if (!save || !Array.isArray(save.mons) || !tk || (!tk.up && !tk.down)) return [];
    const matches = [];
    for (const mon of save.mons) {
      if (!mon || typeof mon !== "object" || mon.uid == null) continue;
      if (mon.lent || String(mon.uid || "").startsWith("f:")) continue;
      const hit = findTasteKingHit(save, mon, tk);
      if (hit) {
        matches.push({ mon, hit });
      }
    }
    matches.sort((a, b) => {
      if (a.hit.step !== b.hit.step) return a.hit.step - b.hit.step;
      const shDiff = (b.mon.shiny ? 1 : 0) - (a.mon.shiny ? 1 : 0);
      if (shDiff !== 0) return shDiff;
      const lvDiff = (+b.mon.level || 0) - (+a.mon.level || 0);
      if (lvDiff !== 0) return lvDiff;
      return (+a.mon.id || 0) - (+b.mon.id || 0);
    });
    return matches;
  }

  function ensureTasteKingElements() {
    const doc = root.document;
    if (!doc) return null;
    const pcSticky = doc.querySelector(".pc-sticky");
    if (!pcSticky) return null;
    const pcFilters = pcSticky.querySelector(".pc-filters");
    const pcSf = pcFilters?.querySelector("#pc-sf");
    if (!pcFilters || !pcSf) return null;

    if (!tasteKingBtnEl) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "pcg-tk-btn";
      btn.setAttribute("data-pcg-own", "1");
      btn.setAttribute(NODE_GEN_ATTR, MY_GEN);
      btn.title = "打开口味王快速筛选（按未来彩虹糖果目标口味筛选闪光个体）";
      const onTkBtnClick = (ev) => {
        if (!guardAlive()) return;
        ev.preventDefault();
        ev.stopPropagation();
        tasteKingBarOpen = !tasteKingBarOpen;
        syncTasteKingUi(true);
      };
      btn.addEventListener("click", onTkBtnClick);
      boundListeners.push(() => btn.removeEventListener("click", onTkBtnClick));
      tasteKingBtnEl = btn;
    }

    if (!tasteKingBarEl) {
      const bar = doc.createElement("div");
      bar.id = "pcg-taste-king-bar";
      bar.setAttribute("data-pcg-own", "1");
      bar.setAttribute(NODE_GEN_ATTR, MY_GEN);
      bar.hidden = !tasteKingBarOpen;
      bar.addEventListener("click", onTasteKingBarClick);
      boundListeners.push(() => bar.removeEventListener("click", onTasteKingBarClick));
      tasteKingBarEl = bar;
    }

    isSelfMutating = true;
    try {
      ensureStyles();
      // Strictly deduplicate Taste King button & bar
      for (const el of doc.querySelectorAll(".pcg-tk-btn")) {
        if (el !== tasteKingBtnEl) el.remove();
      }
      for (const el of doc.querySelectorAll("#pcg-taste-king-bar")) {
        if (el !== tasteKingBarEl) el.remove();
      }
      // Place toggle button immediately after #pc-sf INSIDE .pc-sticky .pc-filters
      if (tasteKingBtnEl.parentElement !== pcFilters || tasteKingBtnEl.previousElementSibling !== pcSf) {
        pcSf.after(tasteKingBtnEl);
      }
      // CRITICAL INVARIANT: Place #pcg-taste-king-bar as LAST child INSIDE .pc-sticky (after #pc-active),
      // so .pc-sticky.nextElementSibling ALWAYS remains #pc-grid / #pen-grid!
      if (tasteKingBarEl.parentElement !== pcSticky || pcSticky.lastElementChild !== tasteKingBarEl) {
        pcSticky.appendChild(tasteKingBarEl);
      }
    } finally {
      scopeObserver?.takeRecords?.();
      isSelfMutating = false;
    }

    return { pcSticky, pcFilters, pcSf };
  }

  function onTasteKingBarClick(ev) {
    if (!isTasteKingEnabled()) return;

    const chip = ev.target?.closest?.("[data-tk-uid]");
    if (chip) {
      ev.preventDefault();
      ev.stopPropagation();
      const uid = chip.getAttribute("data-tk-uid");
      const monName = chip.getAttribute("data-tk-name") || "";
      locateAndOpenMonInPc(uid, monName);
      return;
    }

    const upBtn = ev.target?.closest?.("[data-tk-up]");
    if (upBtn) {
      ev.preventDefault();
      ev.stopPropagation();
      const val = upBtn.getAttribute("data-tk-up") || "";
      applyFilterMutation("pc", (fs) => {
        const tk = fs.tasteKing;
        tk.up = tk.up === val ? "" : val;
        if (tk.up && tk.down === tk.up) tk.down = "";
      });
      return;
    }

    const dnBtn = ev.target?.closest?.("[data-tk-dn]");
    if (dnBtn) {
      ev.preventDefault();
      ev.stopPropagation();
      const val = dnBtn.getAttribute("data-tk-dn") || "";
      applyFilterMutation("pc", (fs) => {
        const tk = fs.tasteKing;
        tk.down = tk.down === val ? "" : val;
        if (tk.down && tk.up === tk.down) tk.up = "";
      });
      return;
    }

    const stepBtn = ev.target?.closest?.("[data-tk-step]");
    if (stepBtn) {
      ev.preventDefault();
      ev.stopPropagation();
      const val = Math.max(1, Math.min(20, Number(stepBtn.getAttribute("data-tk-step")) || 10));
      applyFilterMutation("pc", (fs) => {
        fs.tasteKing.maxStep = val;
      });
      return;
    }

    const shinyBtn = ev.target?.closest?.("[data-tk-shiny]");
    if (shinyBtn) {
      ev.preventDefault();
      ev.stopPropagation();
      applyFilterMutation("pc", (fs) => {
        fs.tasteKing.shinyOnly = !fs.tasteKing.shinyOnly;
      });
      return;
    }

    const clearBtn = ev.target?.closest?.("[data-tk-clear]");
    if (clearBtn) {
      ev.preventDefault();
      ev.stopPropagation();
      applyFilterMutation("pc", (fs) => {
        resetTasteKingState(fs);
      });
    }
  }

  function removeAllTasteKingStepBadges() {
    const doc = root.document;
    if (!doc) return;
    for (const el of doc.querySelectorAll(".pcg-tk-step")) {
      const p = el.parentElement;
      if (p?.dataset && "pcgTkStep" in p.dataset) delete p.dataset.pcgTkStep;
      el.remove();
    }
  }

  function syncTasteKingStepBadges(save, candyStock) {
    const doc = root.document;
    if (!doc) return;
    const active = isTasteKingEnabled() && isTasteKingActive(pcFilterState) && isPcInTeamScreen();
    if (!active || !save) {
      removeAllTasteKingStepBadges();
      return;
    }
    const pcGrid = doc.getElementById("pc-grid");
    if (!pcGrid) return;
    ensureStyles();
    const tk = pcFilterState.tasteKing;
    const monsByUid = new Map();
    if (Array.isArray(save.mons)) {
      for (const m of save.mons) {
        if (m?.uid != null) monsByUid.set(String(m.uid), m);
      }
    }
    const stock = candyStock == null ? getRainbowCandyStock(save) : candyStock;

    isSelfMutating = true;
    try {
      for (const cell of pcGrid.querySelectorAll(".pc-cell[data-uid]")) {
        const uid = cell.dataset?.uid;
        const mon = uid != null ? monsByUid.get(String(uid)) : null;
        const hit = mon ? findTasteKingHit(save, mon, tk) : null;
        const nextSig = hit ? `${hit.step}:${hit.step <= stock ? 1 : 0}` : "";
        let badge = cell.querySelector(".pcg-tk-step");
        if (!hit) {
          if (badge) badge.remove();
          if (cell.dataset && "pcgTkStep" in cell.dataset) delete cell.dataset.pcgTkStep;
          continue;
        }
        if (cell.dataset?.pcgTkStep === nextSig && badge) continue;
        if (!badge) {
          badge = doc.createElement("span");
          badge.setAttribute("data-pcg-own", "1");
          cell.appendChild(badge);
        }
        const reachable = hit.step <= stock;
        badge.className = `pcg-tk-step${reachable ? " is-reach" : ""}`;
        badge.textContent = `🍬 #${hit.step}`;
        badge.title = `第 ${hit.step} 颗彩虹宝可方块命中：增${TASTE_STAT_META[hit.up].zh} / 减${TASTE_STAT_META[hit.dn].zh}（库存 ×${stock}，${reachable ? "库存可达" : "还差 " + (hit.step - stock) + " 颗"}）`;
        if (cell.dataset) cell.dataset.pcgTkStep = nextSig;
      }
    } finally {
      scopeObserver?.takeRecords?.();
      isSelfMutating = false;
    }
  }

  function syncTasteKingUi(force) {
    if (!guardAlive()) return;
    if (!isTasteKingEnabled()) {
      removeTasteKingUi();
      return;
    }
    const mounted = ensureTasteKingElements();
    if (!mounted) return;

    const tk = pcFilterState.tasteKing;
    const active = isTasteKingActive(pcFilterState);
    const inTeam = isPcInTeamScreen();
    const save = QOL.readSave();
    const candyStock = getRainbowCandyStock(save);
    const matches = active && inTeam ? collectPcTasteKingMatches(save, tk) : [];
    lastTasteKingMatches = matches;

    // Update compact toggle button inside .pc-sticky .pc-filters
    if (tasteKingBtnEl) {
      tasteKingBtnEl.classList.toggle("is-open", tasteKingBarOpen);
      tasteKingBtnEl.classList.toggle("is-active", active);
      const cntHtml = active ? `<span class="pcg-tk-btn-cnt" data-pcg-own="1">${matches.length}</span>` : "";
      const nextBtnHtml = `🍬 口味王${cntHtml}`;
      if (tasteKingBtnEl.innerHTML !== nextBtnHtml) {
        isSelfMutating = true;
        try {
          tasteKingBtnEl.innerHTML = nextBtnHtml;
        } finally {
          scopeObserver?.takeRecords?.();
          isSelfMutating = false;
        }
      }
    }

    if (!tasteKingBarEl) return;
    if (tasteKingBarEl.hidden !== !tasteKingBarOpen) {
      tasteKingBarEl.hidden = !tasteKingBarOpen;
    }
    if (!tasteKingBarOpen) return;

    const topChips = matches.slice(0, 16);
    const barSig = [
      inTeam ? 1 : 0,
      tk.up,
      tk.down,
      tk.maxStep,
      tk.shinyOnly ? 1 : 0,
      candyStock,
      matches.length,
      topChips.map((x) => `${x.mon.uid}:${x.hit.step}`).join(",")
    ].join("|");
    if (!force && barSig === lastTasteKingBarSig) return;
    lastTasteKingBarSig = barSig;

    const renderStatBtns = (attrName, curVal, toneCls) => {
      const anyBtn = `<button type="button" class="pcg-tk-opt${curVal === "" ? " on" : ""}" data-pcg-own="1" ${attrName}="">任意</button>`;
      const statBtns = TASTE_ORDER.map((k) => {
        const m = TASTE_STAT_META[k];
        const on = curVal === k;
        return (
          `<button type="button" class="pcg-tk-opt${on ? " on " + toneCls : ""}" data-pcg-own="1" ${attrName}="${k}" title="${QOL.escHtml(m.zh)}">` +
            `<i class="pcg-tk-dot" style="background:${m.hex}"></i>${QOL.escHtml(TASTE_KING_SHORT[k])}` +
          `</button>`
        );
      }).join("");
      return anyBtn + statBtns;
    };

    const stepBtnsHtml = TASTE_KING_MAX_STEPS.map((n) => {
      const on = tk.maxStep === n;
      return `<button type="button" class="pcg-tk-opt${on ? " on" : ""}" data-pcg-own="1" data-tk-step="${n}">≤${n}颗</button>`;
    }).join("");

    let resultHtml = "";
    if (!active) {
      resultHtml = `<span class="pcg-tk-hint">选择「目标提升」或「目标降低」属性即可实时筛选电脑盒子，并在格子上标注 🍬 #步数。</span>`;
    } else if (!matches.length) {
      resultHtml = `<span class="pcg-tk-hint">在 ≤${tk.maxStep} 颗范围内暂无匹配${tk.shinyOnly ? "闪光" : ""}个体（可放宽颗数或关闭「仅闪光」）。</span>`;
    } else {
      const reachCnt = matches.filter((x) => x.hit.step <= candyStock).length;
      const chipsHtml = topChips
        .map(({ mon, hit }) => {
          const monName = resolveMonName(mon);
          const spr = getSpriteUrl(mon.id, Boolean(mon.shiny));
          const reach = hit.step <= candyStock;
          const tip = `${monName}${mon.shiny ? " ★" : ""} · 第 #${hit.step} 颗命中（增${TASTE_STAT_META[hit.up].zh}/减${TASTE_STAT_META[hit.dn].zh}）· 点击打开详情卡`;
          return (
            `<button type="button" class="pcg-tk-chip${reach ? " is-reach" : ""}" data-pcg-own="1" data-tk-uid="${QOL.escHtml(mon.uid)}" data-tk-name="${QOL.escHtml(monName)}" title="${QOL.escHtml(tip)}">` +
              (spr ? `<img src="${QOL.escHtml(spr)}" alt="" loading="lazy" decoding="async">` : "") +
              `<span>${QOL.escHtml(monName)}</span>` +
              `<b class="pcg-tk-chip-step">#${hit.step}</b>` +
            `</button>`
          );
        })
        .join("");
      const moreTxt = matches.length > topChips.length ? `<span class="pcg-tk-hint">等共 ${matches.length} 只</span>` : "";
      resultHtml =
        `<span class="pcg-tk-hint">命中 <b>${matches.length}</b> 只（库存可达 <b>${reachCnt}</b> 只）· 点击定位开卡：</span>` +
        chipsHtml +
        moreTxt;
    }

    isSelfMutating = true;
    try {
      tasteKingBarEl.innerHTML =
        `<div class="pcg-tk-top" data-pcg-own="1">` +
          `<span class="pcg-tk-title" data-pcg-own="1">🍬 口味王快速筛选<span class="pcg-tk-stock" data-pcg-own="1">彩虹糖果 ×${candyStock}</span></span>` +
          `<div class="pcg-tk-top-r" data-pcg-own="1">` +
            `<button type="button" class="pcg-tk-tog${tk.shinyOnly ? " on" : ""}" data-pcg-own="1" data-tk-shiny="1">${tk.shinyOnly ? "★ 仅闪光" : "全部个体"}</button>` +
            `<button type="button" class="pcg-tk-clr" data-pcg-own="1" data-tk-clear="1"${active ? "" : " disabled"}>清除口味王筛选</button>` +
          `</div>` +
        `</div>` +
        `<div class="pcg-tk-rows" data-pcg-own="1">` +
          `<div class="pcg-tk-grp" data-pcg-own="1"><span class="pcg-tk-lbl">目标提升</span>${renderStatBtns("data-tk-up", tk.up, "is-up")}</div>` +
          `<div class="pcg-tk-grp" data-pcg-own="1"><span class="pcg-tk-lbl">目标降低</span>${renderStatBtns("data-tk-dn", tk.down, "is-dn")}</div>` +
          `<div class="pcg-tk-grp" data-pcg-own="1"><span class="pcg-tk-lbl">最多颗数</span>${stepBtnsHtml}</div>` +
        `</div>` +
        `<div class="pcg-tk-res" data-pcg-own="1">${resultHtml}</div>`;
    } finally {
      scopeObserver?.takeRecords?.();
      isSelfMutating = false;
    }
  }

  function removeTasteKingUi() {
    const hadTk = isTasteKingActive(pcFilterState);
    tasteKingBarOpen = false;
    lastTasteKingBarSig = "";
    lastTasteKingMatches = [];
    resetTasteKingState(pcFilterState);
    isSelfMutating = true;
    try {
      if (tasteKingBtnEl) {
        tasteKingBtnEl.remove();
        tasteKingBtnEl = null;
      }
      if (tasteKingBarEl) {
        tasteKingBarEl.remove();
        tasteKingBarEl = null;
      }
      removeAllTasteKingStepBadges();
      syncScope("pc");
    } finally {
      scopeObserver?.takeRecords?.();
      isSelfMutating = false;
    }
    syncArrayFilterDelegate(true);
    if (hadTk) triggerNativeRefresh("pc");
    syncTasteFloat();
  }

  // ---------------------------------------------------------------------------
  // 4. Card Taste Badges & Floating Rainbow Pokéblock Forecast Panel
  // ---------------------------------------------------------------------------
  function loadFloatUiState() {
    let savedCollapsed = true; // Default COLLAPSED (默认收起)
    let savedLeft = null;
    let savedTop = null;
    let savedDragged = false;
    try {
      const rawSession = JSON.parse(root.sessionStorage?.getItem?.(TASTE_FLOAT_UI_KEY) || "null");
      if (rawSession && typeof rawSession === "object") {
        if (typeof rawSession.collapsed === "boolean") {
          savedCollapsed = rawSession.collapsed;
        }
        if (rawSession.userDragged && Number.isFinite(rawSession.left) && Number.isFinite(rawSession.top)) {
          savedDragged = true;
          savedLeft = Math.round(rawSession.left);
          savedTop = Math.round(rawSession.top);
        }
      }
    } catch (_) {
      // Ignore sessionStorage read errors
    }
    if (!savedDragged) {
      try {
        const rawPos = JSON.parse(root.localStorage?.getItem?.(TASTE_FLOAT_POS_KEY) || "null");
        if (rawPos && rawPos.userDragged && Number.isFinite(rawPos.left) && Number.isFinite(rawPos.top)) {
          savedDragged = true;
          savedLeft = Math.round(rawPos.left);
          savedTop = Math.round(rawPos.top);
        }
      } catch (_) {
        // Ignore localStorage read errors
      }
    }
    return {
      left: savedLeft,
      top: savedTop,
      userDragged: savedDragged,
      collapsed: savedCollapsed
    };
  }
  const floatUiState = loadFloatUiState();
  function saveFloatUiState() {
    try {
      root.sessionStorage?.setItem?.(TASTE_FLOAT_UI_KEY, JSON.stringify(floatUiState));
    } catch (_) {
      // Ignore
    }
    if (floatUiState.userDragged && Number.isFinite(floatUiState.left) && Number.isFinite(floatUiState.top)) {
      try {
        root.localStorage?.setItem?.(
          TASTE_FLOAT_POS_KEY,
          JSON.stringify({ userDragged: true, left: floatUiState.left, top: floatUiState.top })
        );
      } catch (_) {
        // Ignore
      }
    }
  }

  let floatPanel = null;
  let reopenChip = null;
  let dragState = null;
  let lastDragMoveEv = null;
  let lastDragEndEv = null;
  let dismissedForCurrentModal = false;
  let dismissedModalEl = null;
  let lastClickedUid = null;
  let lastRenderKey = "";
  let currentModalEl = null;
  let trackedModalRoot = null;
  let modalObserver = null;
  let cardObserver = null;
  let resizeObserver = null;
  let genObserver = null;
  const boundModals = new WeakSet();
  const observedCardRoots = new WeakSet();
  const tasteMemo = new WeakMap();

  function dedupeTasteFloat(preferredEl) {
    const doc = root.document;
    if (!doc || typeof doc.querySelectorAll !== "function") return preferredEl || null;
    const nodes = Array.from(doc.querySelectorAll("#pkc-taste-float, [data-pkc-taste-float]"));
    let keeper = preferredEl && preferredEl.nodeType === 1 ? preferredEl : null;
    if (!keeper && nodes.length > 0) {
      keeper =
        nodes.find(
          (el) =>
            el.getAttribute?.("data-pcg-pbf-inst") === INSTANCE_ID ||
            el.getAttribute?.(NODE_GEN_ATTR) === MY_GEN
        ) || null;
    }
    const chipNodes = Array.from(doc.querySelectorAll(`#${REOPEN_CHIP_ID}, [data-pkc-taste-reopen]`));
    let removedAny = false;
    const prevSelf = isSelfMutating;
    isSelfMutating = true;
    try {
      for (const el of nodes) {
        if (el !== keeper) {
          try {
            el.remove();
            removedAny = true;
          } catch (_) {}
        }
      }
      for (const chip of chipNodes) {
        if (chip !== reopenChip) {
          try {
            chip.remove();
            removedAny = true;
          } catch (_) {}
        }
      }
    } finally {
      if (removedAny) rootObserver?.takeRecords?.();
      isSelfMutating = prevSelf;
    }
    return keeper;
  }

  function ensureReopenChip() {
    if (reopenChip) {
      reopenChip.id = REOPEN_CHIP_ID;
      reopenChip.setAttribute("data-pkc-taste-reopen", "1");
      reopenChip.setAttribute("data-pcg-own", "1");
      reopenChip.setAttribute(NODE_GEN_ATTR, MY_GEN);
      reopenChip.setAttribute("data-pcg-pbf-inst", INSTANCE_ID);
      return reopenChip;
    }
    const doc = root.document;
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.id = REOPEN_CHIP_ID;
    btn.setAttribute("data-pkc-taste-reopen", "1");
    btn.setAttribute("data-pcg-own", "1");
    btn.setAttribute(NODE_GEN_ATTR, MY_GEN);
    btn.setAttribute("data-pcg-pbf-inst", INSTANCE_ID);
    btn.title = "重新打开彩虹方块预测浮窗";
    btn.textContent = "🌈 预测";
    btn.hidden = true;

    const onReopenClick = (ev) => {
      if (!guardAlive()) return;
      ev.preventDefault();
      ev.stopPropagation();
      dismissedForCurrentModal = false;
      dismissedModalEl = null;
      btn.hidden = true;
      if (floatPanel) {
        floatPanel.removeAttribute("data-pkc-dismissed");
      }
      syncTasteFloat();
    };
    btn.addEventListener("click", onReopenClick);
    boundListeners.push(() => btn.removeEventListener("click", onReopenClick));
    reopenChip = btn;
    return btn;
  }

  function applyFloatCollapsedDom(aside) {
    if (!aside) return;
    const collapsed = Boolean(floatUiState.collapsed);
    aside.classList.toggle("is-collapsed", collapsed);
    const bodyEl = aside.querySelector(".pkc-tf-body");
    if (bodyEl) bodyEl.hidden = collapsed;
    const foldBtn = aside.querySelector("[data-pkc-tf-fold]");
    if (foldBtn) {
      foldBtn.textContent = collapsed ? "展开" : "收起";
      foldBtn.setAttribute("aria-expanded", String(!collapsed));
    }
  }

  function ensureTasteFloat() {
    if (floatPanel) {
      dedupeTasteFloat(floatPanel);
      floatPanel.id = "pkc-taste-float";
      floatPanel.setAttribute("data-pkc-taste-float", "1");
      floatPanel.setAttribute("data-pcg-own", "1");
      floatPanel.setAttribute(NODE_GEN_ATTR, MY_GEN);
      floatPanel.setAttribute("data-pcg-pbf-inst", INSTANCE_ID);
      return floatPanel;
    }
    // Remove any stale/foreign duplicate floats before creating our strict singleton.
    dedupeTasteFloat(null);
    const doc = root.document;
    const aside = doc.createElement("aside");
    aside.id = "pkc-taste-float";
    aside.setAttribute("data-pkc-taste-float", "1");
    aside.setAttribute("data-pcg-own", "1");
    aside.setAttribute(NODE_GEN_ATTR, MY_GEN);
    aside.setAttribute("data-pcg-pbf-inst", INSTANCE_ID);
    aside.setAttribute("aria-label", "彩虹宝可方块预测");
    aside.hidden = true;
    aside.classList.toggle("is-collapsed", Boolean(floatUiState.collapsed));

    const onAsideClick = (ev) => {
      if (!guardAlive()) return;
      const closeBtn = ev.target?.closest?.("[data-pkc-tf-close]");
      if (closeBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        dismissedForCurrentModal = true;
        dismissedModalEl = currentModalEl;
        dragState = null;
        aside.classList.remove("is-dragging");
        aside.setAttribute("data-pkc-dismissed", "1");
        aside.hidden = true;
        resizeObserver?.disconnect?.();
        if (currentModalEl) {
          const chip = ensureReopenChip();
          if (!chip.isConnected) {
            isSelfMutating = true;
            try {
              (root.document?.body || root.document?.documentElement)?.appendChild(chip);
            } finally {
              isSelfMutating = false;
            }
          }
          chip.hidden = false;
        }
        return;
      }

      const foldBtn = ev.target?.closest?.("[data-pkc-tf-fold]");
      if (!foldBtn) return;
      ev.preventDefault();
      ev.stopPropagation();
      floatUiState.collapsed = !floatUiState.collapsed;
      saveFloatUiState();
      applyFloatCollapsedDom(aside);
      positionFloatPanel(currentModalEl);
    };

    const onAsidePointerDown = (ev) => {
      if (!guardAlive()) return;
      if (ev.target?.closest?.("button, [data-pkc-tf-fold], [data-pkc-tf-close]")) return;
      if (ev.button != null && ev.button !== 0) return;
      const isCollapsed = aside.classList.contains("is-collapsed");
      const head = ev.target?.closest?.(".pkc-tf-head");
      if (!head && !isCollapsed) return;
      const rect = aside.getBoundingClientRect ? aside.getBoundingClientRect() : { left: 0, top: 0 };
      const styleLeft = parseFloat(aside.style?.left);
      const styleTop = parseFloat(aside.style?.top);
      const baseLeft = Number.isFinite(styleLeft)
        ? styleLeft
        : Number.isFinite(rect.left)
          ? rect.left
          : floatUiState.userDragged && Number.isFinite(floatUiState.left)
            ? floatUiState.left
            : 0;
      const baseTop = Number.isFinite(styleTop)
        ? styleTop
        : Number.isFinite(rect.top)
          ? rect.top
          : floatUiState.userDragged && Number.isFinite(floatUiState.top)
            ? floatUiState.top
            : 0;
      dragState = {
        id: ev.pointerId,
        startX: Number(ev.clientX) || 0,
        startY: Number(ev.clientY) || 0,
        startLeft: baseLeft,
        startTop: baseTop,
        moved: false
      };
      try {
        aside.setPointerCapture?.(ev.pointerId);
      } catch (_) {}
    };

    const onAsidePointerMove = (ev) => {
      if (ev === lastDragMoveEv) return;
      lastDragMoveEv = ev;
      if (!guardAlive() || !dragState) return;
      if (dragState.id != null && ev.pointerId != null && ev.pointerId !== dragState.id) return;
      const dx = (Number(ev.clientX) || 0) - dragState.startX;
      const dy = (Number(ev.clientY) || 0) - dragState.startY;
      if (!dragState.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      dragState.moved = true;
      aside.classList.add("is-dragging");
      floatUiState.userDragged = true;
      floatUiState.left = Math.round(dragState.startLeft + dx);
      floatUiState.top = Math.round(dragState.startTop + dy);
      const clamped = positionFloatPanel(currentModalEl);
      if (clamped) {
        floatUiState.left = clamped.left;
        floatUiState.top = clamped.top;
      }
    };

    const endDrag = (ev) => {
      if (ev && ev === lastDragEndEv) return;
      if (ev) lastDragEndEv = ev;
      if (!dragState) return;
      if (ev && dragState.id != null && ev.pointerId != null && ev.pointerId !== dragState.id) return;
      const moved = dragState.moved;
      const pid = dragState.id;
      dragState = null;
      aside.classList.remove("is-dragging");
      try {
        if (pid != null) aside.releasePointerCapture?.(pid);
      } catch (_) {}
      if (moved) saveFloatUiState();
    };

    aside.addEventListener("click", onAsideClick);
    aside.addEventListener("pointerdown", onAsidePointerDown);
    aside.addEventListener("pointermove", onAsidePointerMove);
    aside.addEventListener("pointerup", endDrag);
    aside.addEventListener("pointercancel", endDrag);
    root.addEventListener?.("pointermove", onAsidePointerMove);
    root.addEventListener?.("pointerup", endDrag);
    root.addEventListener?.("pointercancel", endDrag);
    boundListeners.push(
      () => aside.removeEventListener("click", onAsideClick),
      () => aside.removeEventListener("pointerdown", onAsidePointerDown),
      () => aside.removeEventListener("pointermove", onAsidePointerMove),
      () => aside.removeEventListener("pointerup", endDrag),
      () => aside.removeEventListener("pointercancel", endDrag),
      () => root.removeEventListener?.("pointermove", onAsidePointerMove),
      () => root.removeEventListener?.("pointerup", endDrag),
      () => root.removeEventListener?.("pointercancel", endDrag)
    );
    floatPanel = aside;
    return aside;
  }

  function computeTasteFloatPosition(modalRect, floatW, floatH, viewportW, viewportH, savedPos, isCollapsed) {
    const vw = Number.isFinite(viewportW) && viewportW > 0 ? viewportW : 1280;
    const vh = Number.isFinite(viewportH) && viewportH > 0 ? viewportH : 800;
    const collapsedMode = Boolean(isCollapsed);
    const defaultW = collapsedMode ? FLOAT_COLLAPSED_FALLBACK_WIDTH : FLOAT_FALLBACK_WIDTH;
    const defaultH = collapsedMode ? FLOAT_COLLAPSED_FALLBACK_HEIGHT : FLOAT_FALLBACK_HEIGHT;
    const pw = Math.min(Number.isFinite(floatW) && floatW > 0 ? floatW : defaultW, Math.max(180, vw - FLOAT_EDGE_MARGIN * 2));
    const maxHeight = Math.max(160, Math.min(Math.round(vh * 0.8), FLOAT_MAX_HEIGHT_CAP, Math.max(160, vh - 20)));
    const ph = Math.min(Number.isFinite(floatH) && floatH > 0 ? floatH : defaultH, maxHeight);
    const minTop = 10;
    const maxTop = Math.max(minTop, vh - ph - 10);
    const maxLeft = Math.max(FLOAT_EDGE_MARGIN, vw - pw - FLOAT_EDGE_MARGIN);

    if (savedPos && savedPos.userDragged && Number.isFinite(savedPos.left) && Number.isFinite(savedPos.top)) {
      return {
        left: Math.round(Math.max(FLOAT_EDGE_MARGIN, Math.min(savedPos.left, maxLeft))),
        top: Math.round(Math.max(minTop, Math.min(savedPos.top, maxTop))),
        maxHeight,
        placement: "dragged"
      };
    }

    if (!modalRect || (modalRect.width === 0 && modalRect.height === 0)) {
      return null;
    }

    const top = Math.round(Math.max(minTop, Math.min(modalRect.top, maxTop)));
    const rightSpace = vw - modalRect.right;
    const leftSpace = modalRect.left;

    // 1. Prefer strictly to the RIGHT of .gt-modal (rect.right + 12)
    if (modalRect.right + FLOAT_MODAL_GAP + pw + FLOAT_EDGE_MARGIN <= vw) {
      return {
        left: Math.round(modalRect.right + FLOAT_MODAL_GAP),
        top,
        maxHeight,
        placement: "right"
      };
    }
    // 2. Next prefer strictly to the LEFT of .gt-modal (rect.left - floatW - 12)
    if (modalRect.left - FLOAT_MODAL_GAP - pw >= FLOAT_EDGE_MARGIN) {
      return {
        left: Math.round(modalRect.left - pw - FLOAT_MODAL_GAP),
        top,
        maxHeight,
        placement: "left"
      };
    }
    // 3. Tight non-overlapping placement outside .gt-modal before resorting to above/edge dock
    const tightGap = 8;
    const tightEdge = 4;
    if (modalRect.right + tightGap + pw + tightEdge <= vw) {
      return {
        left: Math.round(modalRect.right + tightGap),
        top,
        maxHeight,
        placement: "right"
      };
    }
    if (modalRect.left - tightGap - pw >= tightEdge) {
      return {
        left: Math.round(modalRect.left - pw - tightGap),
        top,
        maxHeight,
        placement: "left"
      };
    }
    // 4. When collapsed on a narrow viewport, place neatly ABOVE .gt-modal if vertical room permits
    if (collapsedMode && modalRect.top - ph - 8 >= 6) {
      const aboveLeft = Math.round(Math.max(FLOAT_EDGE_MARGIN, Math.min(modalRect.right - pw, maxLeft)));
      return {
        left: aboveLeft,
        top: Math.round(modalRect.top - ph - 8),
        maxHeight,
        placement: "above"
      };
    }
    // 5. Ultra-narrow viewport fallback (< modalW + floatW + 24 or neither side fits):
    //    dock cleanly to whichever viewport edge has more space, never centered over radar chart.
    if (rightSpace >= leftSpace) {
      return {
        left: Math.round(maxLeft),
        top,
        maxHeight,
        placement: "dock-right"
      };
    }
    return {
      left: FLOAT_EDGE_MARGIN,
      top,
      maxHeight,
      placement: "dock-left"
    };
  }

  function getSettledModalRect(modalEl) {
    const rect = modalEl?.getBoundingClientRect?.();
    if (!rect || (rect.width === 0 && rect.height === 0)) return null;
    const ow = Number(modalEl.offsetWidth) || 0;
    const oh = Number(modalEl.offsetHeight) || 0;
    let left = rect.left;
    let right = rect.right;
    let top = rect.top;
    let bottom = rect.bottom;
    let width = rect.width;
    let height = rect.height;
    // Compensate for CSS transform: scale(...) entrance animations where
    // getBoundingClientRect() is temporarily shrunk around center compared to layout size.
    if (ow > rect.width + 1) {
      const cx = (rect.left + rect.right) / 2;
      left = cx - ow / 2;
      right = cx + ow / 2;
      width = ow;
    }
    if (oh > rect.height + 1) {
      const cy = (rect.top + rect.bottom) / 2;
      top = cy - oh / 2;
      bottom = cy + oh / 2;
      height = oh;
    }
    return { left, right, top, bottom, width, height };
  }

  function scheduleModalSettleReposition(modalEl) {
    if (!modalEl || isDestroyed) return;
    for (const ms of [80, 220, 400]) {
      safeSetTimeout(() => {
        if (!guardAlive() || currentModalEl !== modalEl || floatUiState.userDragged || dismissedForCurrentModal) return;
        positionFloatPanel(modalEl);
      }, ms);
    }
  }

  function positionFloatPanel(modalEl) {
    if (!guardAlive() || !floatPanel || floatPanel.hidden) return null;
    const vw = root.innerWidth || 1280;
    const vh = root.innerHeight || 800;
    const collapsed = Boolean(floatUiState.collapsed);
    const pw = floatPanel.offsetWidth || (collapsed ? FLOAT_COLLAPSED_FALLBACK_WIDTH : FLOAT_FALLBACK_WIDTH);
    const ph = floatPanel.offsetHeight || (collapsed ? FLOAT_COLLAPSED_FALLBACK_HEIGHT : FLOAT_FALLBACK_HEIGHT);
    const rect = getSettledModalRect(modalEl);
    const pos = computeTasteFloatPosition(rect, pw, ph, vw, vh, floatUiState, collapsed);
    if (!pos) return null;
    floatPanel.style.left = pos.left + "px";
    floatPanel.style.top = pos.top + "px";
    floatPanel.style.maxHeight = pos.maxHeight + "px";
    floatPanel.setAttribute("data-pkc-placement", pos.placement);
    return pos;
  }

  function hideFloatPanel(removeNode) {
    currentModalEl = null;
    dismissedForCurrentModal = false;
    dismissedModalEl = null;
    dragState = null;
    resizeObserver?.disconnect?.();
    dedupeTasteFloat(removeNode ? null : floatPanel);
    if (reopenChip) {
      reopenChip.hidden = true;
      if (removeNode) {
        reopenChip.remove();
        reopenChip = null;
      }
    }
    if (floatPanel) {
      floatPanel.classList.remove("is-dragging");
      floatPanel.removeAttribute("data-pkc-dismissed");
      floatPanel.hidden = true;
      if (removeNode) {
        lastRenderKey = "";
        floatPanel.remove();
        floatPanel = null;
      }
    }
  }

  function removeAllCardTags() {
    const doc = root.document;
    if (!doc) return;
    for (const el of doc.querySelectorAll(".pkc-taste-tags")) {
      const p = el.parentElement;
      if (p?.dataset && "pkcTasteSig" in p.dataset) delete p.dataset.pkcTasteSig;
      el.remove();
    }
  }

  function syncCardTags() {
    if (!guardAlive()) return;
    const doc = root.document;
    if (!doc) return;
    const save = QOL.readSave();
    syncTasteKingStepBadges(save);
    if (!isEnabled()) {
      removeAllCardTags();
      return;
    }
    const cards = doc.querySelectorAll(CARD_SELECTOR);
    if (!cards.length) return;
    ensureStyles();

    const monsByUid = new Map();
    if (save) {
      for (const m of iterLivingMons(save)) {
        if (m?.uid != null) monsByUid.set(String(m.uid), m);
      }
      for (const m of collectFriendLendMons(save)) {
        if (m?.uid != null && !monsByUid.has(String(m.uid))) monsByUid.set(String(m.uid), m);
      }
    }

    for (const card of cards) {
      const uid = card.dataset?.uid;
      const mon = uid != null ? monsByUid.get(String(uid)) : null;
      let summary = null;
      if (mon && mon.taste?.h) {
        const up = mon.taste.up || {};
        const c = tasteMemo.get(mon);
        if (
          c &&
          c.h === mon.taste.h &&
          c.atk === (+up.atk || 0) &&
          c.def === (+up.def || 0) &&
          c.spa === (+up.spa || 0) &&
          c.spd === (+up.spd || 0) &&
          c.spe === (+up.spe || 0)
        ) {
          summary = c.summary;
        } else {
          summary = computeTasteStatTags(mon);
          tasteMemo.set(mon, {
            h: mon.taste.h,
            atk: +up.atk || 0,
            def: +up.def || 0,
            spa: +up.spa || 0,
            spd: +up.spd || 0,
            spe: +up.spe || 0,
            summary
          });
        }
      }
      const prevSig = card.dataset?.pkcTasteSig || "";
      let box = card.querySelector(".pkc-taste-tags");
      if (!summary) {
        if (box) box.remove();
        if (card.dataset && "pkcTasteSig" in card.dataset) delete card.dataset.pkcTasteSig;
        continue;
      }
      if (prevSig === summary.sig && box) continue;
      if (!box) {
        box = doc.createElement("div");
        box.className = "pkc-taste-tags";
        box.setAttribute("data-pcg-own", "1");
        card.appendChild(box);
      }
      box.innerHTML = summary.items
        .map((it) => {
          const cls = `pkc-taste-tag is-${it.kind}${it.partial ? " is-partial" : ""}`;
          const t = it.title ? ` title="${QOL.escHtml(it.title)}"` : "";
          return `<span class="${cls}" data-pcg-own="1"${t}>${QOL.escHtml(it.text)}</span>`;
        })
        .join("");
      if (card.dataset) card.dataset.pkcTasteSig = summary.sig;
    }
  }

  function findMonForModal(save, uid, nameHint, speciesIdHint, shinyHint) {
    if (!save) return null;
    const all = iterLivingMons(save).concat(collectFriendLendMons(save));
    if (uid) {
      const hit = all.find((m) => m?.uid != null && String(m.uid) === String(uid));
      if (hit && (!speciesIdHint || Number(hit.id)===speciesIdHint) && (shinyHint==null || !!hit.shiny===shinyHint)) return hit;
    }
    const hint = cleanModalNameCandidate(nameHint || "");
    const candidates = all.filter((m) => {
      if (speciesIdHint > 0 && Number(m.id) !== speciesIdHint) return false;
      if (shinyHint !== null && Boolean(m.shiny) !== shinyHint) return false;
      return true;
    });
    if (candidates.length === 1) return candidates[0];
    if (hint) {
      const byName = candidates.filter((m) => {
        const resolved = resolveMonName(m.id);
        return (m.nick && String(m.nick).trim() === hint) || resolved === hint;
      });
      if (byName.length === 1) return byName[0];
      if (byName.length > 0) candidates.splice(0,candidates.length,...byName);
    }
    const value=el=>(el?.textContent||'').replace(/\s/g,'');
    const card=document.querySelector('.dexcard-modal')||currentModalEl;
    const level=+value(card?.querySelector('.dc-fact .lvl')).replace(/\D/g,'');
    const hp=value(card?.querySelector('.dc-fact .hp-now')).split('/')[0];
    const wins=value(card?.querySelectorAll('.dc-history .dc-fact b')[4]).replace(/\D/g,'');
    const xp=value(card?.querySelector('.xpbar > span')).split('/')[0].replace(/\D/g,'');
    const precise=candidates.filter(m=>(!level||m.level===level)&&(!hp||m.hp==null||+hp===m.hp)&&(!wins||+wins===(m.wins||0))&&(!xp||+xp===(m.xp||0)));
    if(precise.length===1)return precise[0];
    const text=currentModalEl?.textContent||"";
    const fields=[["hp",/(?:HP|体力|生命)\s*[:：]?\s*(\d+)/i],["wins",/(?:胜场|胜利|wins?)\s*[:：]?\s*(\d+)/i],["xp",/(?:XP|经验|EXP)\s*[:：]?\s*(\d+)/i]];
    const matches=candidates.filter(m=>fields.every(([k,re])=>{const v=text.match(re); return !v||Number(m[k])===+v[1]}));
    return matches.length===1?matches[0]:null;
  }

  function syncTasteFloat() {
    if (!guardAlive()) return;
    const doc = root.document;
    if (!doc) return;
    // Enforce strict singleton before doing anything else.
    dedupeTasteFloat(floatPanel);
    if (!isEnabled()) {
      hideFloatPanel(true);
      return;
    }
    const modal = doc.querySelector("#modal-root .gt-modal") || doc.querySelector(".gt-modal");
    if (!modal) {
      hideFloatPanel(false);
      return;
    }
    ensureStyles();

    let modalChanged = false;
    if (modal !== currentModalEl) {
      modalChanged = true;
      currentModalEl = modal;
      // New modal instance opens a fresh session; reset dismissed state.
      if (dismissedModalEl !== modal) {
        dismissedForCurrentModal = false;
        dismissedModalEl = null;
      }
      resizeObserver?.disconnect?.();
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(() => {
          if (guardAlive() && !dismissedForCurrentModal) positionFloatPanel(currentModalEl);
        });
        resizeObserver.observe(modal);
      }
      if (!boundModals.has(modal)) {
        boundModals.add(modal);
        const onModalClick = (ev) => {
          if (!guardAlive()) return;
          if (ev.target?.closest?.(".gt-give, .gt-mys-row")) {
            safeSetTimeout(syncAll, 80);
            safeSetTimeout(syncAll, 280);
          }
        };
        const onModalSettle = () => {
          if (!guardAlive() || currentModalEl !== modal || floatUiState.userDragged || dismissedForCurrentModal) return;
          positionFloatPanel(modal);
        };
        modal.addEventListener("click", onModalClick);
        modal.addEventListener("animationend", onModalSettle);
        modal.addEventListener("transitionend", onModalSettle);
        boundListeners.push(
          () => modal.removeEventListener("click", onModalClick),
          () => modal.removeEventListener("animationend", onModalSettle),
          () => modal.removeEventListener("transitionend", onModalSettle)
        );
      }
    }

    // If the user explicitly clicked × during this .gt-modal session, keep the float hidden
    // and only display the tiny reopen chip until modal closes or user clicks reopen.
    if (dismissedForCurrentModal && dismissedModalEl === modal) {
      if (floatPanel) floatPanel.hidden = true;
      const chip = ensureReopenChip();
      if (!chip.isConnected) {
        isSelfMutating = true;
        try {
          (doc.body || doc.documentElement)?.appendChild(chip);
        } finally {
          isSelfMutating = false;
        }
      }
      chip.hidden = false;
      return;
    }

    if (reopenChip) reopenChip.hidden = true;

    const panel = ensureTasteFloat();
    if (!panel.isConnected) {
      isSelfMutating = true;
      try {
        (doc.body || doc.documentElement)?.appendChild(panel);
      } finally {
        isSelfMutating = false;
      }
    }
    dedupeTasteFloat(panel);

    const save = QOL.readSave();
    const nameHint = extractModalMonName(modal);
    const spHints = extractModalSpriteHints(modal);
    const candyCnt = getRainbowCandyStock(save);
    const mon = findMonForModal(save, lastClickedUid, nameHint, spHints.speciesId, spHints.shiny);
    const activeTk = isTasteKingEnabled() && isTasteKingActive(pcFilterState) ? pcFilterState.tasteKing : null;
    const tkKey = activeTk ? `${activeTk.up}:${activeTk.down}:${activeTk.maxStep}` : "";
    const key = `${save ? 1 : 0}|${mon?.uid ?? ""}|${mon?.id ?? ""}|${Math.floor(+mon?.td || 0)}|${mon?.taste?.h || ""}|${candyCnt}|${nameHint}|${tkKey}`;

    if (key !== lastRenderKey) {
      lastRenderKey = key;
      const collapsed = Boolean(floatUiState.collapsed);
      const foldHtml = `<button type="button" class="pkc-tf-fold" data-pkc-tf-fold="1" aria-expanded="${!collapsed}">${collapsed ? "展开" : "收起"}</button>`;
      const closeHtml = `<button type="button" class="pkc-tf-close" data-pkc-tf-close="1" title="关闭预测浮窗（本次口味弹窗内不再弹出）" aria-label="关闭">×</button>`;
      const bHide = collapsed ? " hidden" : "";
      const headHtml = (headTitle) =>
        `<div class="pkc-tf-head" title="${QOL.escHtml(headTitle)}">` +
          `<span class="pkc-tf-head-l"><span class="pkc-tf-grip" aria-hidden="true">⠿</span><b>🌈 彩虹方块预测</b></span>` +
          `<span class="pkc-tf-head-r"><span class="pkc-tf-pill">剩×${candyCnt}</span>${foldHtml}${closeHtml}</span>` +
        `</div>`;

      if (!save || !mon || mon.uid == null) {
        panel.innerHTML =
          headHtml("拖动移动位置 · 点击展开查看未来预测") +
          `<div class="pkc-tf-body"${bHide}><div class="pkc-tf-empty">请从队伍或背包点击具体宝可梦后再打开口味界面。</div></div>`;
      } else {
        const rows = predictRainbowTastesCached(save, mon, DEFAULT_PREDICT_ROLL_COUNT);
        const pref=globalThis.PCC?.pokeblock?.defaultTargetFor?.(mon);
        const label = formatMonHeaderLabel(mon, modal)+(pref?' · 推荐 '+(pref.like==='spa'?'特攻↑ 攻击↓':pref.like==='atk'?'攻击↑ 特攻↓':pref.like):'');
        let firstHit = null;
        const rowsHtml = rows
          .map((r, idx) => {
            const dn = TASTE_STAT_META[r.dn];
            const up = TASTE_STAT_META[r.up];
            const isTargetHit = Boolean(
              activeTk && (!activeTk.up || r.up === activeTk.up) && (!activeTk.down || r.dn === activeTk.down)
            );
            if (isTargetHit && !firstHit) firstHit = r;
            const canReach = candyCnt >= r.step;
            const rowCls = [
              "pkc-tf-row",
              idx === 0 ? "is-next" : "",
              isTargetHit ? "is-target-hit" : "",
              !canReach ? "is-over-stock" : ""
            ]
              .filter(Boolean)
              .join(" ");
            const hitMetaHtml = isTargetHit
              ? `<div class="pkc-tf-hit-meta">` +
                  `<span class="pkc-tf-hit-tag">♥ 命中目标</span>` +
                  `<span class="${canReach ? "pkc-tf-stock-ok" : "pkc-tf-stock-no"}">${canReach ? "✓ 库存可达" : `库存不足 (缺 ${r.step - candyCnt} 颗)`}</span>` +
                `</div>`
              : "";
            return (
              `<div class="${rowCls}">` +
                `<div class="pkc-tf-row-main">` +
                  `<span class="pkc-tf-idx">#${r.step}</span>` +
                  `<span class="pkc-tf-dn"><i class="pkc-tf-dot" style="background:${dn.hex}"></i>减 ${QOL.escHtml(dn.zh)}</span>` +
                  `<span class="pkc-tf-up"><i class="pkc-tf-dot" style="background:${up.hex}"></i>增 ${QOL.escHtml(up.zh)}</span>` +
                `</div>` +
                hitMetaHtml +
              `</div>`
            );
          })
          .join("");

        let targetSumHtml = "";
        if (activeTk) {
          const tDesc = describeTasteKingTarget(activeTk);
          if (firstHit) {
            const ok = candyCnt >= firstHit.step;
            targetSumHtml =
              `<div class="pkc-tf-target-sum">口味王目标 ${QOL.escHtml(tDesc)} · 首中 #${firstHit.step}（${ok ? "✓ 当前库存可达" : `还差 ${firstHit.step - candyCnt} 颗`}）</div>`;
          } else {
            targetSumHtml =
              `<div class="pkc-tf-target-sum is-miss">口味王目标 ${QOL.escHtml(tDesc)} · 未来 300 颗内未命中</div>`;
          }
        }

        const first = rows[0];
        const headTip = first
          ? `${label} · 下一颗 #1: 减${TASTE_STAT_META[first.dn].zh} / 增${TASTE_STAT_META[first.up].zh}（按住可拖动）`
          : `${label}（按住可拖动）`;
        panel.innerHTML =
          headHtml(headTip) +
          `<div class="pkc-tf-body"${bHide}><div class="pkc-tf-sub" title="${QOL.escHtml(label)}">${QOL.escHtml(label)} · 已洗 ${Math.floor(+mon.td || 0)} 次</div>${targetSumHtml}<div class="pkc-tf-list">${rowsHtml}</div></div>`;
      }
    }

    applyFloatCollapsedDom(panel);
    if (panel.hidden) {
      panel.hidden = false;
      positionFloatPanel(modal);
      if (typeof root.requestAnimationFrame === "function") {
        let rafId = null;
        rafId = root.requestAnimationFrame(() => {
          pendingRafs.delete(rafId);
          if (guardAlive() && !dismissedForCurrentModal) positionFloatPanel(modal);
        });
        pendingRafs.add(rafId);
      }
      scheduleModalSettleReposition(modal);
    } else {
      positionFloatPanel(modal);
      if (modalChanged) scheduleModalSettleReposition(modal);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Observers & Lifecycle
  // ---------------------------------------------------------------------------
  const INJECTED_SELECTORS = [
    "[data-pkc-taste-float]",
    "#pkc-taste-float",
    "[data-pkc-taste-reopen]",
    `#${REOPEN_CHIP_ID}`,
    "#pcg-taste-king-bar",
    ".pcg-tk-btn",
    ".pcg-tk-step",
    "#pkc-pbf-styles",
    "#pcg-qol-pokeblock-filter-styles",
    "[data-pkc-ext-filter='1']",
    "[data-pkc-ext-pill='1']",
    ".pkc-taste-tags"
  ].join(",");

  function removeAllInjectedDomNodes() {
    const doc = root.document;
    if (!doc || typeof doc.querySelectorAll !== "function") return;
    for (const el of doc.querySelectorAll(INJECTED_SELECTORS)) {
      try {
        const p = el.parentElement;
        if (p?.dataset) {
          if ("pkcTasteSig" in p.dataset) delete p.dataset.pkcTasteSig;
          if ("pcgTkStep" in p.dataset) delete p.dataset.pcgTkStep;
        }
        el.remove();
      } catch (_) {}
    }
  }

  function removeOwnGenDomNodes() {
    const doc = root.document;
    if (!doc || typeof doc.querySelectorAll !== "function") return;
    const ownNodes = Array.from(
      doc.querySelectorAll(`[${NODE_GEN_ATTR}="${MY_GEN}"], [data-pcg-pbf-inst="${INSTANCE_ID}"]`)
    );
    for (const el of ownNodes) {
      try {
        el.remove();
      } catch (_) {}
    }
    for (const ref of [floatPanel, reopenChip, tasteKingBtnEl, tasteKingBarEl]) {
      if (ref && ref.isConnected) {
        const refGen = ref.getAttribute?.(NODE_GEN_ATTR);
        if (!refGen || refGen === MY_GEN) {
          try {
            ref.remove();
          } catch (_) {}
        }
      }
    }
  }

  // Sweep any stale nodes left over from an earlier/reloaded extension world before mounting.
  removeAllInjectedDomNodes();

  const onMainBridgeReady = () => {
    if (guardAlive()) pushMainWorldFilterState(true);
  };
  root.addEventListener?.(MAIN_BRIDGE_READY_EVENT, onMainBridgeReady);
  boundListeners.push(() => root.removeEventListener?.(MAIN_BRIDGE_READY_EVENT, onMainBridgeReady));

  let lastPcInTeam = null;
  const scheduleCardSync = createRafThrottle(() => {
    if (!guardAlive()) return;
    const inTeam = isPcInTeamScreen();
    syncArrayFilterDelegate();
    syncCardTags();
    if (isTasteKingEnabled()) {
      syncTasteKingUi();
      if (lastPcInTeam !== inTeam) {
        lastPcInTeam = inTeam;
        syncScope("pc");
        if (inTeam && isTasteKingActive(pcFilterState)) {
          triggerNativeRefresh("pc");
        }
      }
    }
  });
  const scheduleFloatSync = createRafThrottle(() => {
    if (guardAlive()) syncTasteFloat();
  });
  const scheduleScopes = createRafThrottle(() => {
    if (!guardAlive()) return;
    attachScopeHandlers("pc");
    attachScopeHandlers("event");
    if (isEnabled() || isTasteKingEnabled()) {
      syncScope("pc");
    }
    if (isEnabled()) {
      syncScope("event");
    }
    if (isTasteKingEnabled()) {
      syncTasteKingUi();
    }
  });

  function syncAll() {
    if (!guardAlive()) return;
    attachScopeHandlers("pc");
    attachScopeHandlers("event");
    syncScope("pc");
    syncScope("event");
    syncTasteKingUi();
    syncCardTags();
    syncTasteFloat();
  }

  function ensureCardAndModalObservers() {
    if (!guardAlive()) return;
    const doc = root.document;
    if (!doc || typeof MutationObserver !== "function") return;
    const modalRoot = doc.getElementById("modal-root");
    if (modalRoot && modalRoot !== trackedModalRoot) {
      modalObserver?.disconnect?.();
      trackedModalRoot = modalRoot;
      modalObserver = new MutationObserver(() => {
        if (!guardAlive()) return;
        if (currentModalEl || doc.querySelector("#modal-root .gt-modal, .gt-modal")) scheduleFloatSync();
      });
      modalObserver.observe(modalRoot, { childList: true, attributes: true, attributeFilter: ["class"] });
    }
    if (!cardObserver) {
      cardObserver = new MutationObserver((records) => {
        if (!guardAlive()) return;
        if (records.length > 0 && records.every(isOwnRecord)) return;
        scheduleCardSync();
      });
    }
    for (const sel of CARD_ROOT_SELECTORS) {
      const el = doc.querySelector(sel);
      if (el && !observedCardRoots.has(el)) {
        observedCardRoots.add(el);
        cardObserver.observe(el, { childList: true, subtree: true });
      }
    }
    for (const id of ["screen-team", "screen-pension", "evt-pick"]) {
      const el = doc.getElementById(id);
      if (el && !observedCardRoots.has(el)) {
        observedCardRoots.add(el);
        cardObserver.observe(el, { attributes: true, attributeFilter: ["class"] });
      }
    }
  }

  function startRootObserver() {
    if (!guardAlive()) return;
    const doc = root.document;
    if (!doc || typeof MutationObserver !== "function") return;
    const docEl = doc.documentElement;
    if (docEl && !genObserver) {
      genObserver = new MutationObserver(() => {
        guardAlive();
      });
      genObserver.observe(docEl, { attributes: true, attributeFilter: [GEN_ATTR] });
    }
    const target = doc.body || docEl;
    if (!target) return;
    rootObserver?.disconnect?.();
    rootObserver = new MutationObserver((records) => {
      if (!guardAlive() || isSelfMutating) return;
      if (records.length > 0 && records.every(isOwnRecord)) return;
      dedupeTasteFloat(floatPanel);
      ensureCardAndModalObservers();
      scheduleScopes();
      if (currentModalEl || doc.querySelector("#modal-root .gt-modal, .gt-modal")) {
        scheduleFloatSync();
      }
    });
    rootObserver.observe(target, { childList: true, subtree: true });
  }

  // Periodic extension-context liveness guard: cleans up orphaned floats & observers if extension reloads/disables.
  safeSetInterval(() => {
    guardAlive();
  }, 2500);

  const captureUid = (ev) => {
    if (!guardAlive()) return;
    const el = ev.target?.closest?.("[data-uid]");
    if (el?.dataset?.uid) lastClickedUid = el.dataset.uid;
  };
  const onWindowResize = () => {
    if (guardAlive() && !dismissedForCurrentModal) positionFloatPanel(currentModalEl);
  };
  root.document?.addEventListener?.("pointerdown", captureUid, { capture: true, passive: true });
  root.document?.addEventListener?.("click", captureUid, { capture: true, passive: true });
  root.addEventListener?.("resize", onWindowResize, { passive: true });
  boundListeners.push(
    () => root.document?.removeEventListener?.("pointerdown", captureUid, { capture: true }),
    () => root.document?.removeEventListener?.("click", captureUid, { capture: true }),
    () => root.removeEventListener?.("resize", onWindowResize)
  );

  function removeStyleTags() {
    const doc = root.document;
    if (!doc) return;
    for (const sid of LEGACY_STYLE_IDS) {
      doc.getElementById?.(sid)?.remove?.();
    }
  }

  function disablePokeblockOnly() {
    const hadPc = countActiveFilters(pcFilterState) > 0;
    const hadEvt = countActiveFilters(eventFilterState) > 0;
    pcFilterState.tasteFill = null;
    pcFilterState.tasteDown.clear();
    pcFilterState.tasteUp.clear();
    pcFilterState.megaState = null;
    resetFilterState(eventFilterState);
    syncArrayFilterDelegate(true);
    isSelfMutating = true;
    try {
      for (const n of root.document?.querySelectorAll?.("[data-pkc-ext-filter='1'], [data-pkc-ext-pill='1']") || []) {
        n.remove();
      }
      syncScope("pc");
      syncScope("event");
    } finally {
      scopeObserver?.takeRecords?.();
      isSelfMutating = false;
    }
    if (hadPc) triggerNativeRefresh("pc");
    if (hadEvt && isEventPickerOpen()) triggerNativeRefresh("event");
    removeAllCardTags();
    hideFloatPanel(true);
    if (!isTasteKingEnabled()) {
      removeStyleTags();
    }
  }

  function disableAndCleanup() {
    removeTasteKingUi();
    disablePokeblockOnly();
    removeAllInjectedDomNodes();
  }

  const offPrefsChange = QOL.onPrefsChange((prefs, changedKeys) => {
    if (!guardAlive()) return;
    const pbfChanged = !changedKeys || changedKeys.includes("pokeblockFilter");
    const embedChanged = !changedKeys || changedKeys.includes("pageEmbeds");

    if (pbfChanged) {
      if (prefs.pokeblockFilter !== false) {
        ensureCardAndModalObservers();
        syncAll();
      } else {
        disablePokeblockOnly();
      }
    }
    if (embedChanged) {
      if (prefs.pageEmbeds !== false) {
        ensureCardAndModalObservers();
        syncTasteKingUi(true);
        syncScope("pc");
        syncCardTags();
        syncTasteFloat();
      } else {
        removeTasteKingUi();
        if (!isEnabled()) {
          removeStyleTags();
        }
      }
    }
  });
  if (typeof offPrefsChange === "function") {
    boundListeners.push(offPrefsChange);
  }

  function teardown(options) {
    const superseded = Boolean(options?.superseded) || isSupersededByNewerGen();
    if (!isDestroyed) {
      isDestroyed = true;
      clearAllTimers();
      try { rootObserver?.disconnect?.(); } catch (_) {}
      try { scopeObserver?.disconnect?.(); } catch (_) {}
      try { modalObserver?.disconnect?.(); } catch (_) {}
      try { cardObserver?.disconnect?.(); } catch (_) {}
      try { resizeObserver?.disconnect?.(); } catch (_) {}
      try { genObserver?.disconnect?.(); } catch (_) {}
      rootObserver = null;
      scopeObserver = null;
      modalObserver = null;
      cardObserver = null;
      resizeObserver = null;
      genObserver = null;
      trackedModalRoot = null;
      currentModalEl = null;
      dismissedForCurrentModal = false;
      dismissedModalEl = null;
      dragState = null;

      for (const off of boundListeners) {
        try { off(); } catch (_) {}
      }
      boundListeners.length = 0;

      if (arrayFilterReg && arrayFilterReg.delegate === filterDelegate) {
        arrayFilterReg.delegate = null;
      }
      resetFilterState(pcFilterState);
      resetFilterState(eventFilterState);
      if (!superseded) {
        pushMainWorldFilterState(true);
      }
    }

    if (superseded) {
      // A newer generation owns the page DOM: remove ONLY our own generation's nodes.
      removeOwnGenDomNodes();
    } else {
      // Normal teardown or extension unload without successor: sweep all stale injected nodes.
      removeAllInjectedDomNodes();
      try {
        const docEl = root.document?.documentElement;
        if (docEl && docEl.getAttribute?.(GEN_ATTR) === MY_GEN) {
          docEl.removeAttribute(GEN_ATTR);
        }
      } catch (_) {}
    }

    floatPanel = null;
    reopenChip = null;
    tasteKingBtnEl = null;
    tasteKingBarEl = null;
    lastRenderKey = "";
    lastTasteKingBarSig = "";
    lastTasteKingMatches = [];

    if (QOL.pokeblockFilter && QOL.pokeblockFilter.__instanceId === INSTANCE_ID) {
      delete QOL.pokeblockFilter;
    }
    if (root.__PCG_PBF_TEARDOWN__ === teardown) {
      delete root.__PCG_PBF_TEARDOWN__;
    }
    if (typeof window !== "undefined" && window !== root && window.__PCG_PBF_TEARDOWN__ === teardown) {
      delete window.__PCG_PBF_TEARDOWN__;
    }
  }

  root.__PCG_PBF_TEARDOWN__ = teardown;
  if (typeof window !== "undefined" && window !== root) {
    window.__PCG_PBF_TEARDOWN__ = teardown;
  }

  QOL.ready().then(() => {
    if (!guardAlive()) return;
    ensureCardAndModalObservers();
    startRootObserver();
    if (isEnabled() || isTasteKingEnabled()) syncAll();
  });

  QOL.pokeblockFilter = {
    __initialized: true,
    __instanceId: INSTANCE_ID,
    __gen: MY_GEN,
    isAlive: () => !isDestroyed && !isSupersededByNewerGen() && isExtensionContextAlive(),
    getFloatUiState: () => Object.assign({}, floatUiState),
    syncAll,
    syncTasteFloat,
    ensureTasteFloat,
    resolveMonName,
    formatMonHeaderLabel,
    computeTasteFloatPosition,
    predictRainbowTastes,
    computeTasteStatTags,
    matchesExtendedFilter,
    findTasteKingHit,
    getTasteKingMatches: () => lastTasteKingMatches.slice(),
    clearFilters: () => {
      if (!guardAlive()) return;
      resetFilterState(pcFilterState);
      resetFilterState(eventFilterState);
      syncArrayFilterDelegate(true);
      triggerNativeRefresh("pc");
      if (isEventPickerOpen()) triggerNativeRefresh("event");
      syncScope("pc");
      syncScope("event");
      syncTasteKingUi(true);
      syncCardTags();
      syncTasteFloat();
    },
    teardown,
    destroy: teardown
  };
})(typeof window !== "undefined" ? window : globalThis);
