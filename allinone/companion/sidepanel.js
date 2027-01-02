/* Poke'Catch Unified Companion MV3 — Side Panel Cockpit Controller & Renderer
 * Zero inline scripts, zero inline event handlers (strict MV3 CSP).
 * Zero embedded guide iframes — all 7 tabs are fast, native extension views:
 *   优先 / 挂机 / 配队 / 超级石 / 图鉴 / 工具 / 设置
 * Offloaded guide/viewers open on the hosted website via PCG_OPEN_GUIDE.
 */
/* global chrome, MegaDexOverlay, MegaDexPlanner, MegaDexWatcher */

(function (global) {
  "use strict";

  const WEBSITE_BASE_URL = "https://leibnizxu-ship-it.github.io/Pokecatch-guide/";

  function getExtensionVersionInfo() {
    try {
      if (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.getManifest === "function") {
        const mf = chrome.runtime.getManifest();
        if (mf) {
          return {
            version: String(mf.version || ""),
            versionName: String(mf.version_name || mf.version || "")
          };
        }
      }
    } catch (_) {
      // Ignore outside extension context
    }
    return { version: "dev", versionName: "dev" };
  }

  const EXTENSION_VERSION = getExtensionVersionInfo().version;

  const TAB_META = Object.freeze({
    priority: { title: "优先排程", sub: "置顶队列开刷 · 行动顺位 · 超级石池", fam: "combat" },
    autofarm: { title: "自动挂机", sub: "置顶队列联动 · 辅助保护与护栏", fam: "progress" },
    underground: { title: "地下洞窟", sub: "实况挖矿 · 每日规划 · 晶洞预测", fam: "progress" },
    autolineup: { title: "自动配队", sub: "9 模式自动选队与禁招预览", fam: "combat" },
    megas: { title: "50 超级石", sub: "剩余抽次与窗口倒计时", fam: "dex" },
    predict: { title: "内置预测", sub: "路闪 · 蛋闪 · 老虎机 · 交易 · 口味王 · 离线", fam: "progress" },
    dex: { title: "721 图鉴", sub: "地区缺口与进化链", fam: "dex" },
    tools: { title: "工具与备份", sub: "防清档备份 · 快捷动作 · 攻略站", fam: "progress" },
    settings: { title: "设置", sub: "外观 · 提醒 · 增强开关", fam: "system" }
  });

  const ALL_PANEL_TABS = Object.freeze([
    "priority",
    "autofarm",
    "underground",
    "autolineup",
    "megas",
    "predict",
    "dex",
    "tools",
    "settings"
  ]);

  const PREDICT_VIEWERS = Object.freeze([
    { key: "wild", label: "路闪", title: "路闪与捕捉", src: "viewer/路闪与捕捉.html", route: "view-shiny" },
    { key: "eggs", label: "蛋闪", title: "蛋闪预测", src: "viewer/蛋闪.html", route: "view-eggs" },
    { key: "slots", label: "老虎机", title: "游戏城老虎机", src: "viewer/老虎机.html", route: "view-slot" },
    { key: "trades", label: "交易预测", title: "交易预测", src: "viewer/交易预测.html", route: "view-trade" },
    { key: "taste", label: "口味王", title: "口味王分析", src: "viewer/口味王.html", route: "view-taste" },
    { key: "offline", label: "离线模拟", title: "离线模拟与刷种（仅重随战斗，首领投球按 bossN 固定序列判定）", src: "viewer/离线模拟.html", route: "view-offline" }
  ]);
  const PREDICT_VIEWER_BY_KEY = Object.freeze(
    PREDICT_VIEWERS.reduce((acc, v) => {
      acc[v.key] = v;
      return acc;
    }, {})
  );
  const PREDICT_VIEWER_BY_ROUTE = Object.freeze(
    PREDICT_VIEWERS.reduce((acc, v) => {
      acc[v.route] = v.key;
      return acc;
    }, {})
  );
  const DEX_WALLS = Object.freeze([
    { key: "uni", label: "纯色简约" },
    { key: "ciel", label: "像素晴空" },
    { key: "balls", label: "精灵球纹" },
    { key: "rayons", label: "放射光束" }
  ]);
  const DEX_WALL_SET = new Set(DEX_WALLS.map((w) => w.key));
  const DEFAULT_DEX_UI_PREFS = Object.freeze({
    theme: "jour",
    wall: "uni",
    lcd: true,
    calm: false
  });
  const MIRRORS = [
    { label: "pokecatch-online.app", url: "https://pokecatch-online.app/" },
    { label: "netlify.app 镜像", url: "https://pokecatch-online.netlify.app/" },
    { label: "pages.dev 镜像", url: "https://pokecatch-online.pages.dev/" }
  ];

  const GUIDE_MODULES = Object.freeze([
    { route: "view-shiny", label: "路闪查看", shortLabel: "路闪", icon: "✨", desc: "闪光距离与捕捉" },
    { route: "view-eggs", label: "蛋闪预测", shortLabel: "蛋闪", icon: "🥚", desc: "培育屋蛋闪队列" },
    { route: "view-slot", label: "老虎机预测", shortLabel: "老虎机", icon: "🎰", desc: "倍率收益与 777" },
    { route: "view-trade", label: "交易预测", shortLabel: "交易", icon: "⇄", desc: "NPC 接受倒计时" },
    { route: "view-taste", label: "口味王分析", shortLabel: "口味王", icon: "🍬", desc: "闪光口味培养" },
    { route: "view-dex", label: "全图鉴速查", shortLabel: "全图鉴", icon: "◎", desc: "721 缺口与分布" },
    { route: "view-underground", label: "地下洞窟", shortLabel: "洞窟", icon: "⛏", desc: "收益与出发规划" },
    { route: "view-offline", label: "离线模拟与刷种", shortLabel: "离线", icon: "⏱", desc: "8h 推演 · 500 轮仅重随战斗" }
  ]);

  const VALID_GUIDE_ROUTES = new Set([
    "",
    ...GUIDE_MODULES.map((m) => m.route),
    "overview",
    "optimizer",
    "cave",
    "gems",
    "dex",
    "mega",
    "shiny",
    "predict",
    "offline"
  ]);

  const STORAGE_KEYS = {
    LIVE: "pcgComp.live",
    SUMMARY: "pcgComp.summary",
    ALERT_PREFS: "pcgComp.alertPrefs",
    AUTO_LINEUP: "pcgComp.autoLineup",
    QOL_PREFS: "pcgComp.qolPrefs",
    BACKUPS: "pcgComp.backups",
    HUD_ENABLED: "pcgComp.hudEnabled",
    MANUAL_CONTEXT: "pcgComp.manualContext",
    GUIDE_PREFS: "pcgComp.guidePrefs",
    DEX_UI: "pcgComp.dexUi",
    ALERT_PREFIX: "pcgComp.alerts.",
    PREFS_PREFIX: "pcgComp.prefs.",
    ADDON_CFG_PREFIX: "pcc.mdAddon.cfg.",
    ADDON_BREAKER_PREFIX: "pcc.mdAddon.breaker.",
    ADDON_SNAP_PREFIX: "pcc.mdAddon.snap."
  };

  // Same-origin local preview sync keys (used ONLY when chrome.* runtime is absent, e.g. http://127.0.0.1 demo)
  const LOCAL_PREVIEW_KEYS = {
    LIVE: "pcgComp.localPreview.live",
    PREFS: "pcgComp.localPreview.prefs",
    GUIDE_PREFS: "pcgComp.localPreview.guidePrefs",
    DEX_UI: "pcgComp.localPreview.dexUi",
    QOL_PREFS: "pcgComp.localPreview.qolPrefs",
    AUTO_LINEUP: "pcgComp.autoLineup"
  };

  const DEFAULT_QOL_PREFS = Object.freeze({
    pageEmbeds: true,
    ugOneClickClaim: true,
    backupEnabled: true,
    pokeblockFilter: true,
    badgePolish: true,
    offlineReroll: true,
    casinoAuto: false,
    casinoReserveCoins: 5000000,
    minimap: true,
    statusMoveGold: true,
    loopTags: true,
    wildRarity: true,
    berryTips: true,
    xpTicker: false,
    pacePanel: false,
    expUnmega: false,
    shinyAuto:false, autoPruneShiny:true, huntMode:'pilot', huntIds:[], huntOwner:'', replaySteps:7,
    globalPause:false, fastWrite:false, enhancedBerry:false, pushAuto:false,pushOwner:'',
    ugAllRanks:false, ugAlgorithm:'original', ugCadence:'', titleForecast:true,
    autoUnmegaForUnderground: false,
    expAnimSpeed: false,
    expAnimSkipCutscene: false,
    expAnimAutoSlotStop: false,
    expAnimAutoConfirm: false
  });

  const QOL_BOOL_KEYS = Object.freeze([
    "shinyAuto","autoPruneShiny","enhancedBerry","fastWrite","titleForecast","ugAllRanks","globalPause","pushAuto",
    "pageEmbeds",
    "ugOneClickClaim",
    "backupEnabled",
    "pokeblockFilter",
    "badgePolish",
    "offlineReroll",
    "casinoAuto",
    "minimap",
    "statusMoveGold",
    "loopTags",
    "wildRarity",
    "berryTips",
    "xpTicker",
    "pacePanel",
    "expUnmega",
    "autoUnmegaForUnderground",
    "expAnimSpeed",
    "expAnimSkipCutscene",
    "expAnimAutoSlotStop",
    "expAnimAutoConfirm"
  ]);

  const QOL_SETTINGS_META = Object.freeze([
    { key: "pageEmbeds", label: "游戏页面内嵌数据卡片", desc: "在地下、游戏城、培育屋、冒险、交易与 PC 页面内嵌联动数据" },
    { key: "ugOneClickClaim", label: "地下洞窟一键收货", desc: "领取洞窟奖励后自动确认「太棒了！」，免二次点击" },
    { key: "backupEnabled", label: "多账号自动备份", desc: "进度增长时自动备份，防清缓存丢档" },
    { key: "pokeblockFilter", label: "PC 筛选与彩虹预测", desc: "增加口味/Mega 筛选与喂食预测" },
    { key: "badgePolish", label: "一键擦徽章", desc: "徽章弹窗显示一键擦拭按钮" },
    { key: "offlineReroll", label: "离线 500 轮刷种", desc: "允许自动刷种，仅重随战斗胜负与耗时。神兽/团本投球按 bossN 固定序列判定，刷种不改变第几球抓获。" },
    { key: "minimap", label: "章节小地图 (Alt+M)", desc: "完整地图与目标区截断提示" },
    { key: "statusMoveGold", label: "变化技金框高亮", desc: "技能弹窗金框标注变化技" },
    { key: "loopTags", label: "地图循环角标", desc: "章节卡片显示当前循环状态" },
    { key: "wildRarity", label: "野生罕见度标签", desc: "路线视图标注宝可梦稀有度" },
    { key: "berryTips", label: "树果倍率提示", desc: "查看树果时显示抓捕/刷闪倍率" },
    { key: "xpTicker", label: "战斗经验播报", desc: "画面边缘显示实时经验条" },
    { key: "pacePanel", label: "收益速率面板", desc: "统计每分钟经验、金币与满级时间" }
  ]);

  const EXP_ANIM_SUB_META = Object.freeze([
    { key: "expAnimSkipCutscene", label: "跳过过场动画", desc: "跳过抽卡、进化与结算动画" },
    { key: "expAnimAutoSlotStop", label: "老虎机自动急停", desc: "滚轮启动后自动急停" },
    { key: "expAnimAutoConfirm", label: "弹窗自动确认", desc: "自动点击重复确认弹窗" }
  ]);

  function normalizeQolPrefs(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const out = {};
    for (const k of QOL_BOOL_KEYS) {
      out[k] = k === "autoPruneShiny" ? src[k] !== false
        : src[k] === undefined ? DEFAULT_QOL_PREFS[k]
        : DEFAULT_QOL_PREFS[k] ? Boolean(src[k]) : src[k] === true || src[k] === 1;
    }
    const hasCoins =
      src.casinoReserveCoins !== undefined &&
      src.casinoReserveCoins !== null &&
      src.casinoReserveCoins !== "";
    const rawCoins = hasCoins ? Number(src.casinoReserveCoins) : NaN;
    out.casinoReserveCoins = Number.isFinite(rawCoins) && rawCoins >= 0
      ? Math.min(99999999, Math.floor(rawCoins))
      : DEFAULT_QOL_PREFS.casinoReserveCoins;
    for(const k of ['huntIds','huntMode','huntOwner','pushOwner','replaySteps','ugAlgorithm','ugCadence'])
      out[k]=src[k]??DEFAULT_QOL_PREFS[k];
    out.huntIds = Array.isArray(out.huntIds)
      ? [...new Set(out.huntIds.filter(id => Number.isSafeInteger(id) && id > 0))].slice(0, 100) : [];
    if (!["pilot", "queue", "elite", "chapter", "items", "steps"].includes(out.huntMode)) out.huntMode = "pilot";
    if (!out.expAnimSpeed) {
      out.expAnimSkipCutscene = out.expAnimAutoSlotStop = out.expAnimAutoConfirm = false;
    }
    return out;
  }

  const AUTO_LINEUP_MODES = Object.freeze([
    { key: "legend", label: "神兽传说", desc: "精英 I–V / ★ 异色抓取" },
    { key: "megaraid", label: "周二超级传说团本", desc: "4 组多首领 · 8 只传说 Mega" },
    { key: "megachapter", label: "章节天气 Mega 团本", desc: "10 场单人团本" },
    { key: "candy", label: "糖果工厂", desc: "6 人队" },
    { key: "bloc", label: "方块首领", desc: "10 人队" },
    { key: "wb", label: "世界首领", desc: "破盾、阿尔宙斯捕获与精英挑战均不可借用好友宝可梦" },
    { key: "shiny_raid", label: "异色 / 庆典团本", desc: "双人合作团本" },
    { key: "league", label: "精英联盟", desc: "6 地区天王/冠军" },
    { key: "underground", label: "地下洞窟手动槽位", desc: "3 人探险队" }
  ]);

  const AUTO_LINEUP_MODE_KEYS = Object.freeze(AUTO_LINEUP_MODES.map((m) => m.key));

  const LINEUP_PREVIEW_MODES = AUTO_LINEUP_MODES;

  const LINEUP_PREVIEW_TIERS = Object.freeze([
    { value: 0, label: "普通捕获" },
    { value: 1, label: "精英 I" },
    { value: 2, label: "精英 II" },
    { value: 3, label: "精英 III" },
    { value: 4, label: "精英 IV" },
    { value: 5, label: "精英 V" },
    { value: 6, label: "★ 异色捕获" }
  ]);

  const LINEUP_PREVIEW_REGIONS = Object.freeze([
    { key: "kanto", label: "关都" },
    { key: "johto", label: "城都" },
    { key: "hoenn", label: "丰缘" },
    { key: "sinnoh", label: "神奥" },
    { key: "unova", label: "合众" },
    { key: "kalos", label: "卡洛斯" }
  ]);

  const LINEUP_PREVIEW_THEMES = Object.freeze([
    { key: "flooded", label: "淹水溶洞 (flooded)" },
    { key: "volcanic", label: "火山溶洞 (volcanic)" },
    { key: "crystal", label: "水晶溶洞 (crystal)" },
    { key: "shadowy", label: "幽暗溶洞 (shadowy)" },
    { key: "ancient", label: "远古遗迹 (ancient)" },
    { key: "lush", label: "繁茂溶洞 (lush)" },
    { key: "industrial", label: "工业溶洞 (industrial)" },
    { key: "frozen", label: "冰封溶洞 (frozen)" },
    { key: "ossuary", label: "骸骨溶洞 (ossuary)" },
    { key: "hideout", label: "巢穴溶洞 (hideout)" },
    { key: "meteor", label: "陨石溶洞 (meteor)" },
    { key: "tunnels", label: "幽邃矿道 (tunnels)" }
  ]);

  const LINEUP_PREVIEW_BLOC_BOSSES = Object.freeze([
    143, 217, 463, 631, 317, 89, 518, 321,
    71, 450, 306, 604, 473, 297, 214, 279
  ]);

  const MEGA_RAID_WEEKLY_ROSTERS = Object.freeze([
    Object.freeze([71501, 71502]),
    Object.freeze([77191]),
    Object.freeze([73801, 73811]),
    Object.freeze([73821, 73831, 73841])
  ]);

  const LINEUP_PREVIEW_WB_SUBMODES = Object.freeze([
    { key: "wb_capture", label: "阿尔宙斯捕获 (#493)", tier: 0 },
    { key: "wb_shield", label: "世界首领破盾（禁阿尔宙斯）", tier: 0 },
    { key: "wb_elite_1", label: "阿尔宙斯 · 精英 I", tier: 1 },
    { key: "wb_elite_2", label: "阿尔宙斯 · 精英 II", tier: 2 },
    { key: "wb_elite_3", label: "阿尔宙斯 · 精英 III", tier: 3 },
    { key: "wb_elite_4", label: "阿尔宙斯 · 精英 IV", tier: 4 },
    { key: "wb_elite_5", label: "阿尔宙斯 · 精英 V", tier: 5 },
    { key: "wb_elite_6", label: "阿尔宙斯 · ★ 异色捕获", tier: 6 }
  ]);

  const LINEUP_PREVIEW_FALLBACK_LEGENDS = Object.freeze([
    144, 145, 146, 150, 151, 249, 250, 251,
    377, 378, 379, 382, 383, 384, 385, 386,
    480, 482, 483, 484, 485, 486, 487, 488, 491, 492, 494,
    638, 639, 640, 643, 644, 645, 646, 647, 648, 649,
    716, 717, 718, 719, 720, 721
  ]);

  const LINEUP_PREVIEW_LEGEND_ALT_FORMS = Object.freeze([
    38601, 38602, 38603,
    48701, 49201,
    64101, 64201, 64501,
    64601, 64602,
    64801,
    64901, 64902, 64903, 64904,
    72001
  ]);

  function summarizePensionSave(save) {
    const p = save && save.pension && typeof save.pension === "object" ? save.pension : null;
    if (!p) return null;
    const raw = Array.isArray(p.mons) ? p.mons : [];
    const guests = raw.filter((x) => x && !x.sup && x.mon);
    const supports = raw.filter((x) => x && x.sup && !x.lay && x.mon);
    const lay = raw.find((x) => x && x.lay && x.mon) || null;
    const pts = Number(p.pts) || 0;
    const level = 1 + [60, 800, 2500, 6000, 13000, 25000, 44000].filter((t) => pts >= t).length;
    const eggs = Array.isArray(p.eggs) ? p.eggs.length : 0;
    return { guests, supports, lay, level, eggs, pts };
  }

  function getLineupPreviewBossOptions(mode, save) {
    const Overlay = global.MegaDexOverlay;
    const spName = (id) => (Overlay && typeof Overlay.speciesName === "function" ? Overlay.speciesName(id) : `#${id}`);
    const spReg = (id) => {
      if (Overlay && typeof Overlay.regionOfSpecies === "function") {
        const r = Overlay.regionOfSpecies(id);
        if (typeof r === "string" && r) return r;
        if (r && typeof r === "object" && (r.key || r.id)) return String(r.key || r.id);
      }
      const raw = Number(id);
      const n = raw > 1000 ? Math.floor(raw / 100) : raw;
      if (n >= 1 && n <= 151) return "kanto";
      if (n >= 152 && n <= 251) return "johto";
      if (n >= 252 && n <= 386) return "hoenn";
      if (n >= 387 && n <= 493) return "sinnoh";
      if (n >= 494 && n <= 649) return "unova";
      if (n >= 650 && n <= 721) return "kalos";
      return "";
    };

    if (mode === "megaraid") {
      const list = Overlay && Array.isArray(Overlay.MEGA_LEGEND_RAIDS) && Overlay.MEGA_LEGEND_RAIDS.length
        ? Overlay.MEGA_LEGEND_RAIDS
        : [
            { megaId: 71501, name: "超级超梦X" },
            { megaId: 71502, name: "超级超梦Y" },
            { megaId: 77191, name: "超级蒂安希" },
            { megaId: 73801, name: "超级拉帝亚斯" },
            { megaId: 73811, name: "超级拉帝欧斯" },
            { megaId: 73821, name: "原始盖欧卡" },
            { megaId: 73831, name: "原始固拉多" },
            { megaId: 73841, name: "超级烈空坐" }
          ];
      const byId = new Map(list.map((m) => [Number(m.megaId), m]));
      const orderedIds = MEGA_RAID_WEEKLY_ROSTERS.flat();
      const extraIds = list.map((m) => Number(m.megaId)).filter((id) => !orderedIds.includes(id));
      const activePick = Number(save && save.megaRaid && save.megaRaid.pick) || 0;
      return [...orderedIds, ...extraIds].map((id) => {
        const m = byId.get(id);
        const rosterIdx = MEGA_RAID_WEEKLY_ROSTERS.findIndex((grp) => grp.includes(id));
        const grpTag = rosterIdx >= 0 ? `第${rosterIdx + 1}组 · ` : "";
        const pickTag = activePick && activePick === id ? " [当前]" : "";
        return { id, label: `${grpTag}${(m && m.name) || spName(id)}${pickTag}`, reg: "kalos", roster: rosterIdx + 1 };
      });
    }

    if (mode === "megachapter") {
      const list = Overlay && Array.isArray(Overlay.MEGA_CHAPTER_RAIDS) && Overlay.MEGA_CHAPTER_RAIDS.length
        ? Overlay.MEGA_CHAPTER_RAIDS
        : [
            { key: "slowbronite", megaId: 70801, reg: "kanto" },
            { key: "gyaradosite", megaId: 71301, reg: "johto" },
            { key: "absolite", megaId: 73591, reg: "hoenn" },
            { key: "abomasite", megaId: 74601, reg: "sinnoh" },
            { key: "pidgeotite", megaId: 70181, reg: "kanto" },
            { key: "manectite", megaId: 73101, reg: "hoenn" },
            { key: "altarianite", megaId: 73341, reg: "hoenn" },
            { key: "glalitite", megaId: 73621, reg: "hoenn" },
            { key: "sharpedonite", megaId: 73191, reg: "hoenn" },
            { key: "lucarionite", megaId: 74481, reg: "kalos" }
          ];
      const byKey = (Overlay && Overlay.MEGAS_BY_KEY) || {};
      return list.map((r) => {
        const def = r.key ? byKey[r.key] : null;
        return {
          id: Number(r.megaId),
          label: `${(def && def.name) || `#${r.megaId}`} (${r.reg || "kalos"})`,
          reg: String(r.reg || "kalos")
        };
      });
    }

    if (mode === "bloc") {
      return [{ id: "", label: "今日默认 / 全方块首领", reg: "" }].concat(
        LINEUP_PREVIEW_BLOC_BOSSES.map((id) => ({ id, label: `#${id} ${spName(id)}`, reg: "" }))
      );
    }

    if (mode === "legend" || mode === "shiny_raid") {
      const baseRawIds = Overlay && Array.isArray(Overlay.STATIC_LEGEND_IDS)
        ? Overlay.STATIC_LEGEND_IDS.concat(Array.isArray(Overlay.STATIC_MYTHICAL_IDS) ? Overlay.STATIC_MYTHICAL_IDS : [])
        : LINEUP_PREVIEW_FALLBACK_LEGENDS;
      const rawIds = mode === "legend"
        ? baseRawIds.concat(LINEUP_PREVIEW_LEGEND_ALT_FORMS)
        : baseRawIds;
      const seen = new Set();
      const ids = [];
      for (const x of rawIds) {
        const n = Number(x);
        if (!Number.isInteger(n) || n <= 0 || seen.has(n)) continue;
        if (mode === "legend" && n === 493) continue;
        seen.add(n);
        ids.push(n);
      }
      const sortBase = (id) => (id > 1000 ? Math.floor(id / 100) : id);
      ids.sort((a, b) => (sortBase(a) - sortBase(b)) || (a - b));
      return ids.map((id) => ({ id, label: `#${id} ${spName(id)}`, reg: spReg(id) || "" }));
    }

    return [];
  }

  function formatBanMoveList(list) {
    if (!Array.isArray(list) || !list.length) return "";
    return list
      .map((mv) => {
        if (typeof mv === "string") return mv.trim();
        if (mv && typeof mv === "object") return String(mv.nameZh || mv.name || mv.key || "").trim();
        return "";
      })
      .filter(Boolean)
      .join("、");
  }

  function resolveDefaultUndergroundPreviewTheme(stateObj) {
    const validKeys = new Set(LINEUP_PREVIEW_THEMES.map((t) => t.key));
    const chosen = String((stateObj && stateObj.lineupPreviewTheme) || "").trim().toLowerCase();
    if (validKeys.has(chosen)) return chosen;
    const planTheme = String(stateObj?.ugPlan?.slots?.[0]?.theme || "").trim().toLowerCase();
    if (validKeys.has(planTheme)) return planTheme;
    const nextBay = stateObj?.save?.under?.next;
    const rawNext = Array.isArray(nextBay) ? nextBay[0] : (nextBay && typeof nextBay === "object" ? nextBay[0] : "");
    const mapped = UG_LIVE_THEME_META[String(rawNext || "").trim().toLowerCase()]?.key || "";
    if (validKeys.has(mapped)) return mapped;
    return "flooded";
  }

  function buildLineupPreviewRequest(stateObj, modeOverride) {
    const st = stateObj && typeof stateObj === "object" ? stateObj : {};
    const mode = LINEUP_PREVIEW_MODES.some((m) => m.key === (modeOverride || st.lineupPreviewMode))
      ? (modeOverride || st.lineupPreviewMode)
      : "legend";
    const modeMeta = LINEUP_PREVIEW_MODES.find((m) => m.key === mode);
    const modeLabel = modeMeta ? modeMeta.label : mode;

    if (mode === "legend") {
      const opts = getLineupPreviewBossOptions("legend");
      const rawBoss = Number(st.lineupPreviewBossId);
      const hit = opts.find((o) => o.id === rawBoss) || opts.find((o) => o.id === 150) || opts[0];
      const bossId = hit ? hit.id : 150;
      const tierNum = Number.isFinite(Number(st.lineupPreviewTier)) ? Math.max(0, Math.min(6, Math.floor(Number(st.lineupPreviewTier)))) : 5;
      const tierMeta = LINEUP_PREVIEW_TIERS.find((t) => t.value === tierNum) || LINEUP_PREVIEW_TIERS[5];
      const req = { mode: "legend", bossId, tier: tierNum };
      if (hit && hit.reg) req.reg = hit.reg;
      return { req, mode, targetLabel: `${modeLabel} · ${hit ? hit.label : `#${bossId}`} · ${tierMeta.label}` };
    }

    if (mode === "megaraid") {
      const opts = getLineupPreviewBossOptions("megaraid", st.save);
      const rawBoss = Number(st.lineupPreviewMegaRaidId) || Number(st.save && st.save.megaRaid && st.save.megaRaid.pick);
      const hit = opts.find((o) => o.id === rawBoss) || opts[0];
      const bossId = hit ? hit.id : 71501;
      const rawTier = Number.isFinite(Number(st.lineupPreviewTier)) ? Math.floor(Number(st.lineupPreviewTier)) : 5;
      const tierNum = Math.max(0, Math.min(6, rawTier));
      const tierMeta = LINEUP_PREVIEW_TIERS.find((t) => t.value === tierNum) || LINEUP_PREVIEW_TIERS[5];
      return {
        req: { mode: "megaraid", bossId, tier: tierNum, reg: "kalos" },
        mode,
        targetLabel: `${modeLabel} · ${hit ? hit.label : `#${bossId}`} · ${tierMeta.label}`
      };
    }

    if (mode === "megachapter") {
      const opts = getLineupPreviewBossOptions("megachapter");
      const rawBoss = Number(st.lineupPreviewMegaChapterId);
      const hit = opts.find((o) => o.id === rawBoss) || opts[0];
      const bossId = hit ? hit.id : 70801;
      const reg = (hit && hit.reg) || "kanto";
      return {
        req: { mode: "megachapter", bossId, tier: 0, reg },
        mode,
        targetLabel: `${modeLabel} · ${hit ? hit.label : `#${bossId}`}`
      };
    }

    if (mode === "league") {
      const regKey = LINEUP_PREVIEW_REGIONS.some((r) => r.key === st.lineupPreviewReg) ? st.lineupPreviewReg : "kanto";
      const regMeta = LINEUP_PREVIEW_REGIONS.find((r) => r.key === regKey) || LINEUP_PREVIEW_REGIONS[0];
      const rawTier = Number.isFinite(Number(st.lineupPreviewTier)) ? Math.floor(Number(st.lineupPreviewTier)) : 5;
      const tierNum = Math.max(0, Math.min(5, rawTier));
      const tierLabel = tierNum === 0 ? "普通联盟" : (LINEUP_PREVIEW_TIERS.find((t) => t.value === tierNum)?.label || `精英 ${tierNum}`);
      return {
        req: { mode: "league", reg: regKey, tier: tierNum },
        mode,
        targetLabel: `${modeLabel} · ${regMeta.label} · ${tierLabel}`
      };
    }

    if (mode === "underground") {
      const themeKey = resolveDefaultUndergroundPreviewTheme(st);
      const themeMeta = LINEUP_PREVIEW_THEMES.find((t) => t.key === themeKey) || LINEUP_PREVIEW_THEMES[0];
      return {
        req: { mode: "underground", theme: themeKey, reg: "sinnoh" },
        mode,
        targetLabel: `${modeLabel} · ${themeMeta.label}`
      };
    }

    if (mode === "shiny_raid") {
      const opts = getLineupPreviewBossOptions("shiny_raid");
      const rawBoss = Number(st.lineupPreviewShinyRaidBossId);
      const hit = opts.find((o) => o.id === rawBoss) || opts.find((o) => o.id === 150) || opts[0];
      const bossId = hit ? hit.id : 150;
      const req = { mode: "shiny_raid", bossId };
      if (hit && hit.reg) req.reg = hit.reg;
      return {
        req,
        mode,
        targetLabel: `${modeLabel} · ${hit ? hit.label : `#${bossId}`}`
      };
    }

    if (mode === "bloc") {
      const rawBoss = st.lineupPreviewBlocBossId === "" || st.lineupPreviewBlocBossId == null ? "" : Number(st.lineupPreviewBlocBossId);
      const opts = getLineupPreviewBossOptions("bloc");
      const hit = rawBoss ? opts.find((o) => o.id === rawBoss) : opts[0];
      const req = { mode: "bloc" };
      if (hit && hit.id) req.bossId = Number(hit.id);
      return {
        req,
        mode,
        targetLabel: `${modeLabel} · ${hit ? hit.label : "今日默认"}`
      };
    }

    if (mode === "wb") {
      const subMeta = LINEUP_PREVIEW_WB_SUBMODES.find((w) => w.key === st.lineupPreviewWbMode) || LINEUP_PREVIEW_WB_SUBMODES[0];
      const subMode = subMeta.key;
      const req = subMode === "wb_shield"
        ? { mode: "wb_shield", disallowArceus: true, bossId: 493 }
        : { mode: "wb_capture", disallowArceus: true, bossId: 493, tier: Number(subMeta.tier) || 0, reg: "sinnoh" };
      return {
        req,
        mode,
        targetLabel: `${modeLabel} · ${subMeta.label}`
      };
    }

    return {
      req: { mode },
      mode,
      targetLabel: modeLabel
    };
  }

  const DEFAULT_AUTO_LINEUP_PREFS = Object.freeze({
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

  const DEFAULT_ALERT_PREFS = {
    enabled: false,
    categories: {
      mega_wait_pickup: true,
      spot_ready: true,
      tuesday_legend_raid: true,
      window_preopen: true,
      window_closing: true
    }
  };

  const ALERT_CATEGORY_META = [
    { key: "mega_wait_pickup", label: "金色据点待拾取 (P0)", desc: "已出货可零消耗领取时提醒" },
    { key: "spot_ready", label: "金色据点就绪 (P1)", desc: "冷却归零且队伍齐备时提醒" },
    { key: "tuesday_legend_raid", label: "周二传说团本 (P0)", desc: "周二仍有未毕业传说 Mega 时提醒" },
    { key: "window_preopen", label: "窗口预开 (提前 10 分)", desc: "团本、天气超级石与昼夜切换前提醒" },
    { key: "window_closing", label: "窗口将闭 (剩 15 分)", desc: "当前限时窗口临近结束时提醒" }
  ];

  // Strict Pinned-Queue-Only mode (1.A): only auxiliary/protection switches remain here.
  // Standalone category toggles (autoSpot/autoMegaRaid/autoWildMega/autoRareDex/autoCooldownBurn) are retired.
  const AUTO_FARM_SWITCHES = Object.freeze([
    {
      key: "farmShinyMega",
      label: "刷至异色石双全",
      desc: "拿普通石后继续刷到异色石",
      isFarm: false
    },
    {
      key: "autoRestartAfterRange",
      label: "过格自动重开",
      desc: "离开目标区后自动重开本章",
      isFarm: false
    },
    {
      key: "protectSpotMons",
      label: "据点主力保护",
      desc: "防止据点主力被派去地下",
      isFarm: false
    }
  ]);

  const PHASE3_FARM_SWITCHES = AUTO_FARM_SWITCHES;
  const AUTO_FARM_KEYS = new Set(AUTO_FARM_SWITCHES.map((s) => s.key));

  const AUTO_FARMABLE_MEGA_CATEGORIES = Object.freeze(new Set([
    "wild",
    "spot",
    "raid",
    "chapter_raid",
    "story_raid"
  ]));

  const AUTO_FARMABLE_TASK_KINDS = Object.freeze(new Set([
    "mega_wait_pickup",
    "golden_spot",
    "chapter_mega_raid",
    "timed_wild_mega",
    "wild_mega_base",
    "roamer_hunt",
    "timed_missing_dex",
    "rare_missing_dex"
  ]));

  const MANUAL_ONLY_TASK_KINDS = Object.freeze(new Set([
    "tuesday_legend_raid",
    "quest_chain",
    "ready_evo_batch",
    "need_xp_evo_batch",
    "supreme_geode",
    "passive_nursery",
    "mega_rank5",
    "mega_tower",
    "mega_casino",
    "fossil_revival",
    "casino_dex",
    "legendary_zones",
    "cofarm_route"
  ]));

  const AUTO_FARM_GUARD_PARAMS = Object.freeze([
    { key: "stopBeforeShiny", label: "路闪距离保护", sub: "距保底步数内暂停（0=关）", min: 0, max: 100, def: 10 },
    { key: "minFreeBoxSlots", label: "电脑空位保护", sub: "少于该空位暂停（0=关）", min: 0, max: 50, def: 5 },
    { key: "maxMinutes", label: "单轮最长分钟", sub: "0 为不限（持续循环）", min: 0, max: 480, def: 0 },
    { key: "maxSwitches", label: "单轮最多切图", sub: "0 为不限（持续循环）", min: 0, max: 500, def: 0 }
  ]);
  const AUTO_FARM_GUARD_KEYS = new Set(AUTO_FARM_GUARD_PARAMS.map((g) => g.key));

  const WHEN_LABELS = {
    base: "全天候",
    day: "白天 (08–20 本地)",
    night: "夜晚 (20–08 本地)",
    sun: "烈日",
    rain: "雨天",
    storm: "雷暴",
    gale: "狂风",
    fog: "浓雾",
    snow: "降雪",
    blizzard: "暴风雪",
    sand: "沙暴",
    ash: "火山灰",
    breeze: "微风",
    psyche: "精神场地",
    shiny: "异色团本",
    spring: "春季",
    summer: "夏季",
    autumn: "秋季",
    winter: "冬季",
    tuesday: "巴黎周二"
  };

  const WEATHER_ICONS = {
    sun: "🔆",
    rain: "🌧️",
    storm: "⛈️",
    gale: "🌬️",
    fog: "🌫️",
    snow: "❄️",
    blizzard: "🌨️",
    sand: "🌪️",
    ash: "🌋",
    breeze: "🍃",
    psyche: "🔮",
    shiny: "✨"
  };

  const FORECAST_KIND_META = {
    mega_raid: { label: "章节团本", chipCls: "chip-red" },
    raid: { label: "章节团本", chipCls: "chip-red" },
    story_raid: { label: "异色团本", chipCls: "chip-purple" },
    spot_mega: { label: "据点石", chipCls: "chip-gold" },
    wild_mega: { label: "野外石", chipCls: "chip-cobalt" },
    dex_weather: { label: "天气图鉴", chipCls: "chip-teal" }
  };

  const WEEKDAY_ZH = {
    Mon: "周一",
    Tue: "周二",
    Wed: "周三",
    Thu: "周四",
    Fri: "周五",
    Sat: "周六",
    Sun: "周日"
  };

  const CATEGORY_ZH = {
    wild: "野外掉落",
    spot: "金色据点",
    raid: "天气团本",
    story_raid: "主线/异色团本",
    geode: "至尊晶洞",
    rank5: "地下 R5",
    nursery: "培育屋",
    tower: "对战塔",
    casino: "推币机",
    legend_raid: "周二传说团本"
  };

  const MEGA_FILTERS = [
    { key: "all", label: "全部" },
    { key: "wild", label: "野外" },
    { key: "spot", label: "定点" },
    { key: "raid", label: "团战" },
    { key: "geode", label: "晶洞" },
    { key: "other", label: "塔·培育·推币" },
    { key: "legend_raid", label: "周二神兽" }
  ];

  const MEGA_VARIANT_FILTERS = [
    { key: "all", label: "全部形态" },
    { key: "incomplete", label: "全部未齐" },
    { key: "miss_normal", label: "缺普通" },
    { key: "miss_shiny", label: "缺闪光" },
    { key: "done", label: "已双齐" }
  ];

  const MEGA_SORT_OPTIONS = [
    { key: "prng_asc", label: "按真实剩余次数升序（最快出货优先）" },
    { key: "normal_asc", label: "按普通剩余次数升序" },
    { key: "shiny_asc", label: "按闪光剩余次数升序" },
    { key: "default", label: "默认编号顺序" }
  ];

  const DEX_SUBFILTERS = [
    { key: "readyEvo", label: "立即可进化" },
    { key: "needXpEvo", label: "待升级推Auto-up" },
    { key: "wildNow", label: "野外可抓" },
    { key: "wildTimed", label: "限时天气" },
    { key: "breed_fossil", label: "培育&化石" },
    { key: "quest", label: "任务链" },
    { key: "casino_roamer", label: "游戏城&游走" }
  ];

  function isValidNum(v) {
    return v != null && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v));
  }

  function getFreshClockRaw(live, nowMs) {
    if (!live || live.clockRaw == null || live.clockRaw === "") return null;
    const syncedAt = isValidNum(live.syncedAt) ? Number(live.syncedAt) : null;
    const refNow = isValidNum(nowMs) ? Number(nowMs) : Date.now();
    const isFresh = syncedAt != null && Math.abs(refNow - syncedAt) <= 15000;
    const rawNum = Number(live.clockRaw);
    if (isValidNum(live.clockRaw) && rawNum > 1e11) {
      if (syncedAt != null) {
        const drift = Math.round(rawNum - syncedAt);
        if (Math.abs(drift) >= 30000) {
          return JSON.stringify({ offset: drift });
        }
        if (isFresh) {
          return JSON.stringify({ offset: 0 });
        }
      }
      return null;
    }
    if (isFresh) return live.clockRaw;
    if (typeof live.clockRaw === "string") {
      try {
        const parsed = JSON.parse(live.clockRaw);
        if (parsed && typeof parsed === "object" && isValidNum(parsed.offset) && Math.abs(Number(parsed.offset)) >= 30000) {
          return JSON.stringify({ offset: Math.round(Number(parsed.offset)) });
        }
      } catch (_) {
        // Ignore unparseable stale clockRaw
      }
    }
    return null;
  }

  function escHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeGuideRoute(route) {
    const cleaned = String(route || "").replace(/^#/, "").trim();
    return VALID_GUIDE_ROUTES.has(cleaned) ? cleaned : "";
  }

  function buildGuideUrl(route) {
    const r = sanitizeGuideRoute(route);
    return r ? `${WEBSITE_BASE_URL}#${r}` : WEBSITE_BASE_URL;
  }

  function formatWhen(when) {
    if (!when) return "全天候";
    if (Array.isArray(when)) return when.map((w) => WHEN_LABELS[w] || w).join(" / ");
    return WHEN_LABELS[when] || String(when);
  }

  function formatPct(rate) {
    if (rate == null || !Number.isFinite(Number(rate))) return "—";
    return (Number(rate) * 100).toFixed(1) + "%";
  }

  function formatRelTime(ts, nowMs) {
    if (!ts || !Number.isFinite(Number(ts))) return "";
    const diffSec = Math.max(0, Math.floor(((nowMs || Date.now()) - Number(ts)) / 1000));
    if (diffSec < 10) return "刚刚";
    if (diffSec < 60) return `${diffSec}秒前`;
    const min = Math.floor(diffSec / 60);
    if (min < 60) return `${min}分钟前`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}小时前`;
    return `${Math.floor(hr / 24)}天前`;
  }

  function formatDurationMin(mins) {
    if (mins == null || !Number.isFinite(Number(mins))) return "";
    const m = Math.max(0, Math.round(Number(mins)));
    const h = Math.floor(m / 60);
    const r = m % 60;
    return h > 0 ? `${h}h${String(r).padStart(2, "0")}m` : `${r}m`;
  }

  function prefsStorageKey(who) {
    return STORAGE_KEYS.PREFS_PREFIX + (who || "default");
  }

  const GLOBAL_ACTION_CATEGORIES = Object.freeze([
    { key: "underground", label: "地下洞窟自动领回/派遣", layer: "最高", desc: "自动化最高优先级：自动领回完成远征并按规划派发下一轮（优先于闪光领航及其他任务）" },
    { key: "shiny_steer", label: "闪光领航（路闪追踪与定位）", layer: "P-1", desc: "野生异色追踪预测、队列追捕与自动卡闪定位（仅次于地下自动派遣）" },
    { key: "snacks", label: "冒险树果自动续吃", layer: "L2", desc: "冒险树果增益到期自动续补" },
    { key: "mega_pickup", label: "金色据点零消耗待拾取", layer: "P0", desc: "mega.wait 已出货的普通/闪光超级石零消耗领取" },
    { key: "mega_raid", label: "章节天气 Mega 团本", layer: "P0", desc: "限时章节天气超级团本与 Ch.89 异色团本" },
    { key: "golden_spot", label: "金色据点就绪", layer: "P1", desc: "冷却归零且队伍齐备的金色据点超级石" },
    { key: "timed_wild_mega", label: "限时野外超级石", layer: "P1", desc: "依赖天气或昼夜窗口的野外掉落超级石" },
    { key: "wild_mega_base", label: "常驻野外超级石", layer: "P2", desc: "全天候野外常驻掉落超级石" },
    { key: "roamer_dex", label: "游走神兽 / 限时与稀有图鉴", layer: "P2", desc: "已解锁游走传说、限时天气与稀有缺失图鉴" },
    { key: "auto_up", label: "Auto-up 自动练级与进化", layer: "L4", desc: "自动练级队列与待升级进化宝可梦" },
    { key: "casino_auto", label: "游戏城策略 AUTO-SLOT", layer: "QoL", desc: "保留底金门槛下自动运行策略老虎机" },
    { key: "daily_modes", label: "糖果工厂 / 方块首领日常", layer: "日常", desc: "糖果工厂与方块首领日常" }
  ]);
  const DEFAULT_ACTION_ORDER = Object.freeze(GLOBAL_ACTION_CATEGORIES.map((c) => c.key));
  const ACTION_CATEGORY_SET = new Set(DEFAULT_ACTION_ORDER);

  function normalizeActionOrder(raw) {
    const out = [];
    const seen = new Set();
    if (Array.isArray(raw)) {
      for (const item of raw) {
        const k = String(item || "").trim();
        if (!ACTION_CATEGORY_SET.has(k) || seen.has(k)) continue;
        seen.add(k);
        out.push(k);
      }
    }
    if (out.length > 0 && !seen.has("shiny_steer")) {
      const ugIdx = out.indexOf("underground");
      const insertAt = ugIdx >= 0 ? ugIdx + 1 : Math.min(1, out.length);
      out.splice(insertAt, 0, "shiny_steer");
      seen.add("shiny_steer");
    }
    for (const defKey of DEFAULT_ACTION_ORDER) {
      if (!seen.has(defKey)) out.push(defKey);
    }
    return out;
  }

  function normalizeUserPrefs(raw) {
    const src = (raw && typeof raw === "object") ? raw : {};
    const clean = (arr) => Array.isArray(arr)
      ? Array.from(new Set(arr.filter((x) => x != null && String(x).trim() !== "").map((x) => String(x).trim())))
      : [];
    const ignoredTargets = clean(src.ignoredTargets);
    const ignoredSet = new Set(ignoredTargets);
    const pinnedTargets = clean(src.pinnedTargets).filter((x) => !ignoredSet.has(x));
    const actionOrder = normalizeActionOrder(src.actionOrder);
    const disabledActions = clean(src.disabledActions).filter((k) => ACTION_CATEGORY_SET.has(k));
    return { pinnedTargets, ignoredTargets, actionOrder, disabledActions };
  }

  function normalizeAutoLineupPrefs(raw) {
    const src = (raw && typeof raw === "object") ? raw : {};
    const rawModes = (src.modes && typeof src.modes === "object") ? src.modes : {};
    const modes = {};
    for (const key of AUTO_LINEUP_MODE_KEYS) {
      modes[key] = rawModes[key] !== undefined ? Boolean(rawModes[key]) : DEFAULT_AUTO_LINEUP_PREFS.modes[key];
    }
    return {
      enabled: src.enabled !== undefined ? Boolean(src.enabled) : DEFAULT_AUTO_LINEUP_PREFS.enabled,
      modes
    };
  }

  function countEnabledAutoLineupModes(prefs) {
    const norm = normalizeAutoLineupPrefs(prefs);
    return AUTO_LINEUP_MODE_KEYS.filter((k) => norm.modes[k]).length;
  }

  function defaultAddonRuntime() {
    return {
      connected: false,
      offline: true,
      tabFound: false,
      needsReload: false,
      simulated: false,
      who: "",
      mode: "off",
      pinnedOnly: true,
      pinnedSummary: null,
      cfg: null,
      breaker: { consecutiveErrors: 0, tripped: false, reason: "" },
      snapshot: null,
      session: { status: "", holding: false, activeTarget: null, switches: 0, startedAt: 0, paused: false, standaloneActive: false },
      budget: { switches: 0, elapsedMin: 0, maxSwitches: 0, maxMinutes: 0, exceeded: false, reason: "" },
      pilotActive: false,
      standaloneActive: false,
      running: false,
      paused: false,
      checkedAt: 0
    };
  }

  function resolveAutoFarmSwitchChecked(cfg, sw) {
    const src = cfg && typeof cfg === "object" ? cfg : {};
    if (sw.key === "protectSpotMons") {
      return src.protectSpotMons !== undefined ? Boolean(src.protectSpotMons) : (src.mode === "guide" || src.mode === "assist");
    }
    if (sw.key === "farmShinyMega") {
      return src.farmShinyMega !== false;
    }
    if (sw.key === "autoRestartAfterRange") {
      return src.autoRestartAfterRange !== false;
    }
    return Boolean(src[sw.key]);
  }

  function isPinnedQueueRunning(runtime) {
    const rt = runtime || defaultAddonRuntime();
    if (!rt || (!rt.connected && !rt.simulated)) return false;
    if (rt.breaker && rt.breaker.tripped) return false;
    if (rt.paused || rt.session?.paused) return false;
    if (rt.mode !== "assist") return false;
    return Boolean(rt.running || rt.standaloneActive || rt.pilotActive);
  }

  function getAddonStatusMeta(runtime) {
    const rt = runtime || defaultAddonRuntime();
    if (!rt.connected && !rt.simulated) {
      if (rt.tabFound && rt.needsReload) {
        return {
          label: "需刷新重连",
          cls: "status-warn",
          chipCls: "chip-gold",
          title: "检测到游戏页但连接已断开，请刷新游戏页重新连接"
        };
      }
      return {
        label: "未检测到游戏页",
        cls: "status-offline",
        chipCls: "",
        title: "打开 Poke'Catch 游戏标签页后即可按置顶队列刷取"
      };
    }
    if (rt.breaker && rt.breaker.tripped) {
      return {
        label: "已熔断 · 已停止",
        cls: "status-warn",
        chipCls: "chip-red",
        title: rt.breaker.reason || "连续操作异常已触发安全熔断"
      };
    }
    const cfg = rt.cfg && typeof rt.cfg === "object" ? rt.cfg : {};
    if (isPinnedQueueRunning(rt)) {
      const pSum = rt.pinnedSummary && typeof rt.pinnedSummary === "object" ? rt.pinnedSummary : null;
      const activeLabel = pSum?.activeLabel || rt.session?.activeTarget?.title || "";
      const waitingReason = pSum?.waitingReason || "";
      const detail = activeLabel
        ? `队列刷取中 · 当前：${activeLabel}`
        : waitingReason
          ? `队列刷取中 · 等待：${waitingReason}`
          : (rt.session?.status || "按优先置顶队列顺序刷取中");
      return {
        label: "队列刷取中",
        cls: "status-assist",
        chipCls: "chip-gold",
        title: detail
      };
    }
    if (rt.mode === "guide" && resolveAutoFarmSwitchChecked(cfg, { key: "protectSpotMons" })) {
      return {
        label: "待机 · 据点保护",
        cls: "status-guide",
        chipCls: "chip-teal",
        title: "置顶队列待机中；已开启据点主力保护"
      };
    }
    return {
      label: "待机",
      cls: "status-off",
      chipCls: "",
      title: "置顶队列待机中；前往「优先 → ② 预约置顶队列」点按队列开刷"
    };
  }

  function getWeatherMeta(w) {
    const Overlay = global.MegaDexOverlay;
    if (w === "shiny") return { icon: "✨", label: "异色团本" };
    const cfg = Overlay && Overlay.WEATHER_CONFIG && Overlay.WEATHER_CONFIG.TYPES && Overlay.WEATHER_CONFIG.TYPES[w];
    if (cfg) {
      return { icon: cfg.icon || WEATHER_ICONS[w] || "🌤️", label: cfg.nameZh || WHEN_LABELS[w] || w };
    }
    return { icon: WEATHER_ICONS[w] || "🌤️", label: WHEN_LABELS[w] || String(w || "") };
  }

  function formatLocalHHmm(ms) {
    const d = new Date(isValidNum(ms) ? Number(ms) : Date.now());
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function formatForecastLocalTime(startsAtMs, nowMs) {
    const startD = new Date(Number(startsAtMs));
    const nowD = new Date(isValidNum(nowMs) ? Number(nowMs) : Date.now());
    const startDay = new Date(startD.getFullYear(), startD.getMonth(), startD.getDate()).getTime();
    const nowDay = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()).getTime();
    const dayDiff = Math.round((startDay - nowDay) / 86400000);
    const hhmm = formatLocalHHmm(startsAtMs);
    if (dayDiff <= 0) return hhmm;
    if (dayDiff === 1) return `明日 ${hhmm}`;
    if (dayDiff === 2) return `后日 ${hhmm}`;
    return `${startD.getMonth() + 1}/${startD.getDate()} ${hhmm}`;
  }

  function formatCountdownMin(mins) {
    if (mins == null || !Number.isFinite(Number(mins))) return "";
    const m = Math.max(1, Math.round(Number(mins)));
    if (m < 60) return `${m}分后`;
    if (m < 1440) {
      const h = Math.floor(m / 60);
      const r = m % 60;
      return r > 0 ? `${h}h${String(r).padStart(2, "0")}m后` : `${h}h后`;
    }
    const d = Math.floor(m / 1440);
    const h = Math.floor((m % 1440) / 60);
    return h > 0 ? `${d}天${h}h后` : `${d}天后`;
  }

  const SINGLE_MEGA_TASK_KINDS = new Set([
    "mega_wait_pickup",
    "chapter_mega_raid",
    "golden_spot",
    "timed_wild_mega",
    "wild_mega_base",
    "mega_rank5",
    "mega_tower",
    "mega_casino"
  ]);

  function getTaskPrefTarget(task) {
    if (!task) return "";
    if (SINGLE_MEGA_TASK_KINDS.has(task.kind) && task.targetKey) {
      return String(task.targetKey);
    }
    if (
      (task.kind === "tuesday_legend_raid" ||
        task.kind === "timed_missing_dex" ||
        task.kind === "roamer_hunt" ||
        task.kind === "rare_missing_dex") &&
      task.targetId != null
    ) {
      return String(task.targetId);
    }
    return String(task.id || task.targetKey || task.targetId || "");
  }

  function getMegaPrefTarget(m) {
    if (!m) return "";
    return m.key ? String(m.key) : String(m.megaId);
  }

  function collectTaskMatchedKeys(task, keyList) {
    const keySet = new Set(keyList || []);
    const matched = [];
    const check = (k) => {
      if (k != null && keySet.has(String(k)) && !matched.includes(String(k))) {
        matched.push(String(k));
      }
    };
    if (!task) return matched;
    check(getTaskPrefTarget(task));
    check(task.id);
    check(task.targetKey);
    if (task.targetId != null) check(String(task.targetId));
    if (Array.isArray(task.meta?.wildMegaKeys)) {
      for (const mk of task.meta.wildMegaKeys) check(mk);
    }
    if (Array.isArray(task.meta?.stones)) {
      for (const st of task.meta.stones) if (st?.key) check(st.key);
    }
    if (Array.isArray(task.meta?.megas)) {
      for (const mg of task.meta.megas) if (mg?.key) check(mg.key);
    }
    return matched;
  }

  function extractActiveRaids(plan) {
    const Overlay = global.MegaDexOverlay;
    const raw = plan && plan.world ? plan.world.activeRaids : null;
    if (!raw) return [];
    const fallbackRem = plan && plan.world ? plan.world.remainingMinInSlot : null;
    const list = [];
    const pushKey = (key, entry) => {
      const k = String(key || (entry && entry.key) || "");
      if (!k) return;
      const def = (Overlay && Overlay.MEGAS_BY_KEY && Overlay.MEGAS_BY_KEY[k]) || null;
      const raidMeta = (Overlay && Overlay.MEGA_CHAPTER_BY_KEY && Overlay.MEGA_CHAPTER_BY_KEY[k]) || null;
      const mRec = (plan && plan.megas && plan.megas.byKey && plan.megas.byKey[k]) || null;
      list.push({
        key: k,
        megaId: entry?.megaId ?? def?.megaId ?? raidMeta?.megaId ?? null,
        name: (mRec && mRec.name) || (def && def.name) || k,
        stoneName: (mRec && mRec.stoneName) || (def && def.stoneName) || k,
        chapter: entry?.chapter ?? raidMeta?.chapter ?? (Array.isArray(def?.chapter) ? def.chapter[0] : def?.chapter) ?? null,
        when: entry?.when !== undefined ? entry.when : (raidMeta ? raidMeta.when : (def ? def.when : null)),
        shinyOnly: Boolean(entry?.shinyOnly || raidMeta?.shinyOnly),
        remainingMin: entry?.remainingMin ?? fallbackRem,
        routeZh: entry?.routeZh || (mRec && mRec.routeZh) || (def && def.routeZh) || "",
        status: mRec ? mRec.status : "open",
        normalOwned: Boolean(mRec && mRec.normalOwned),
        shinyOwned: Boolean(mRec && mRec.shinyOwned)
      });
    };

    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (typeof item === "string") pushKey(item, null);
        else if (item && typeof item === "object" && item.active !== false) pushKey(item.key, item);
      }
    } else if (typeof raw === "object") {
      for (const [k, v] of Object.entries(raw)) {
        if (!v) continue;
        if (v === true) pushKey(k, null);
        else if (typeof v === "object" && v.active !== false) pushKey(k, v);
      }
    }
    return list;
  }

  function filterUpcomingForecastWindows(plan) {
    const raw = (plan && plan.world && Array.isArray(plan.world.upcomingWindows))
      ? plan.world.upcomingWindows
      : [];
    const allowedKinds = new Set(["mega_raid", "raid", "story_raid", "spot_mega", "wild_mega", "dex_weather"]);
    return raw.filter((w) => {
      if (!w || !allowedKinds.has(w.kind)) return false;
      if (w.completed || w.locked) return false;
      const mRec = (w.key && plan.megas?.byKey?.[w.key]) || (w.megaId && plan.megas?.byId?.[w.megaId]) || null;
      if (mRec) {
        if (mRec.status === "done" || mRec.status === "locked") return false;
        if (mRec.category === "story_raid" && mRec.shinyOwned) return false;
      }
      return true;
    });
  }

  function matchesDexSearchQuery(x, rawQuery) {
    const q = String(rawQuery || "").trim().toLowerCase();
    if (!q) return true;
    if (/^#\d+$/.test(q)) {
      const numStr = q.slice(1);
      return [x.id, x.targetId, x.needsBaseId].some((v) => v != null && String(v) === numStr);
    }
    const idTokens = [x.id, x.targetId, x.needsBaseId]
      .filter((v) => v != null && v !== "")
      .flatMap((v) => [String(v), `#${v}`]);
    const hay = [
      ...idTokens,
      x.name, x.fromName, x.needsBaseName, x.region,
      x.route?.routeKey, x.note, x.itemZh, x.item, x.missingItem, x.badge
    ].filter(Boolean).join(" ").toLowerCase();
    return hay.includes(q);
  }

  function getFilteredNeedXpEvo(plan, regionFilter, queryFilter) {
    if (!plan || !plan.dex) return [];
    const all = Array.isArray(plan.dex.missing?.needXpEvo) ? plan.dex.missing.needXpEvo : [];
    const byReg = regionFilter ? all.filter((e) => e.region === regionFilter) : all;
    return queryFilter ? byReg.filter((e) => matchesDexSearchQuery(e, queryFilter)) : byReg;
  }

  function buildAutoUpClipboardText(plan, regionFilter, queryFilter) {
    if (!plan || !plan.dex) return "";
    const list = getFilteredNeedXpEvo(plan, regionFilter, queryFilter);
    if (list.length === 0) return "";
    const regName = regionFilter ? (plan.dex.regions?.[regionFilter]?.name || regionFilter) : "全国";
    const qTrim = String(queryFilter || "").trim();
    const scope = qTrim ? `${regName} · 搜索「${qTrim}」` : regName;
    const lines = [`Poke'Catch 待升级进化 Auto-up 队列（${scope} · 共 ${list.length} 只）`];
    list.forEach((e, idx) => {
      const uidTxt = e.uid ? e.uid : "-";
      lines.push(
        `${idx + 1}. #${e.id} ${e.fromName} Lv.${e.curLv} → Lv.${e.goalLv}（进化 #${e.targetId} ${e.name} · 差 ${e.levelsNeeded} 级）| UID: ${uidTxt}`
      );
    });
    return lines.join("\n");
  }

  function buildPriorityClipboardText(plan) {
    if (!plan) return "";
    const paris = plan.paris;
    const wk = paris ? (WEEKDAY_ZH[paris.weekday] || paris.weekday) : "";
    const pTime = paris
      ? `巴黎 ${wk} ${String(paris.hour).padStart(2, "0")}:${String(paris.minute).padStart(2, "0")}`
      : "";
    const megaSum = plan.megas?.summary;
    const dexSum = plan.dex?.summary;
    const headerMeta = [
      pTime,
      megaSum ? `Mega ${megaSum.fullDoneCount}/${megaSum.total}` : "",
      dexSum ? `图鉴 ${dexSum.owned}/${dexSum.total}` : ""
    ].filter(Boolean).join(" · ");

    const nonIgnored = (plan.tasks || []).filter((t) => !t.ignored);
    const pinned = nonIgnored.filter((t) => t.pinned);
    const otherActionable = nonIgnored
      .filter((t) => !t.pinned && (t.tier === "P0" || t.tier === "P1" || t.tier === "P2"))
      .slice(0, Math.max(5, 15 - pinned.length));
    const combined = pinned.concat(otherActionable);
    const chosen = combined.length > 0
      ? combined.sort((a, b) => {
          const aPickup = a.kind === "mega_wait_pickup" ? 1 : 0;
          const bPickup = b.kind === "mega_wait_pickup" ? 1 : 0;
          if (aPickup !== bPickup) return bPickup - aPickup;
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.score - a.score;
        })
      : nonIgnored.slice(0, 10);

    const lines = [`Poke'Catch 今日优先行动（${headerMeta}）`];
    if (chosen.length === 0) {
      lines.push("- 当前暂无待办行动，50 Mega 与 721 图鉴已达成或全部忽略。");
      return lines.join("\n");
    }
    chosen.forEach((t, idx) => {
      const pinPrefix = t.pinned ? "[置顶] " : "";
      const routePart = t.routeZh ? ` | ${t.routeZh}` : "";
      const remPart = t.remainingMin != null ? ` | 剩 ${t.remainingMin} 分` : "";
      lines.push(`${idx + 1}. [${t.tier}] ${pinPrefix}${t.title}${routePart}${remPart}`);
    });
    return lines.join("\n");
  }

  function buildSaveExportText(live) {
    if (!live || typeof live.saveRaw !== "string") return "";
    return live.saveRaw;
  }

  function renderGuideQuickLaunchCardHtml(state) {
    const expanded = state.quickLaunchExpanded !== false;
    const hasSave = Boolean(state.live && state.live.saveRaw);
    const tilesHtml = GUIDE_MODULES.map((mod) => {
      const builtinKey = PREDICT_VIEWER_BY_ROUTE[mod.route];
      if (builtinKey) {
        return `
      <button
        type="button"
        class="guide-tile"
        data-predict-open="${escHtml(builtinKey)}"
        title="在侧边栏内置预测面板打开「${escHtml(mod.label)}」"
      >
        <span class="guide-tile-ico" aria-hidden="true">${escHtml(mod.icon)}</span>
        <span class="guide-tile-label">${escHtml(mod.shortLabel || mod.label)}</span>
        <span class="guide-tile-arrow" aria-hidden="true">→</span>
      </button>
    `;
      }
      if (mod.route === "view-underground") {
        return `
      <button
        type="button"
        class="guide-tile"
        data-action="goto-underground"
        title="切换到侧边栏内置「洞窟」每日规划标签页"
      >
        <span class="guide-tile-ico" aria-hidden="true">${escHtml(mod.icon)}</span>
        <span class="guide-tile-label">${escHtml(mod.shortLabel || mod.label)}</span>
        <span class="guide-tile-arrow" aria-hidden="true">→</span>
      </button>
    `;
      }
      return `
      <button
        type="button"
        class="guide-tile"
        data-guide-route="${escHtml(mod.route)}"
        title="在在线攻略站打开「${escHtml(mod.label)}」"
      >
        <span class="guide-tile-ico" aria-hidden="true">${escHtml(mod.icon)}</span>
        <span class="guide-tile-label">${escHtml(mod.shortLabel || mod.label)}</span>
        <span class="guide-tile-arrow" aria-hidden="true">↗</span>
      </button>
    `;
    }).join("");

    return `
      <div class="card card-cobalt" id="guideQuickLaunchCard">
        <div class="card-title-row">
          <h2 class="card-title">预测与攻略站</h2>
          <div class="utility-group">
            ${hasSave ? `<button type="button" class="card-action-btn" data-action="copy-save-json" title="复制当前存档 JSON">复制 JSON</button>` : ""}
            <button type="button" class="card-action-btn" data-action="toggle-quick-launch">${expanded ? "收起" : "展开"}</button>
          </div>
        </div>
        ${expanded ? `<div class="guide-grid">${tilesHtml}</div>` : ""}
      </div>
    `;
  }

  function getPinnedTargetActiveKeys(runtime) {
    const out = new Set();
    const rt = runtime && typeof runtime === "object" ? runtime : null;
    if (!rt) return out;
    const pSum = rt.pinnedSummary && typeof rt.pinnedSummary === "object" ? rt.pinnedSummary : null;
    if (pSum && pSum.activeKey != null && String(pSum.activeKey).trim() !== "") {
      out.add(String(pSum.activeKey).trim());
    }
    if (rt.session && rt.session.activeTargetKey != null && String(rt.session.activeTargetKey).trim() !== "") {
      out.add(String(rt.session.activeTargetKey).trim());
    }
    const act = rt.session && rt.session.activeTarget && typeof rt.session.activeTarget === "object"
      ? rt.session.activeTarget
      : null;
    if (act) {
      if (act.targetKey != null && String(act.targetKey).trim() !== "") out.add(String(act.targetKey).trim());
      if (act.key != null && String(act.key).trim() !== "") out.add(String(act.key).trim());
      if (act.id != null && String(act.id).trim() !== "") out.add(String(act.id).trim());
      if (act.targetId != null && String(act.targetId).trim() !== "") out.add(String(act.targetId).trim());
      if (act.meta && act.meta.key != null && String(act.meta.key).trim() !== "") out.add(String(act.meta.key).trim());
    }
    return out;
  }

  function classifyPinnedTargetClient(rawKey, stateObj, opts) {
    const key = String(rawKey == null ? "" : rawKey).trim();
    const st = stateObj && typeof stateObj === "object" ? stateObj : state;
    const opt = opts && typeof opts === "object" ? opts : {};
    const plan = st && st.plan ? st.plan : null;
    const rt = (st && st.addonRuntime) || defaultAddonRuntime();
    const cfg = rt && rt.cfg && typeof rt.cfg === "object" ? rt.cfg : {};
    const isRunning = isPinnedQueueRunning(rt);
    const wantShinyMega = cfg.farmShinyMega !== false;
    const rank = Number.isInteger(opt.rank) ? opt.rank : -1;

    const liveItems = Array.isArray(rt?.pinnedSummary?.items) ? rt.pinnedSummary.items : [];
    const liveItem = opt.liveItemMap instanceof Map
      ? (opt.liveItemMap.get(key) || null)
      : (liveItems.find((it) => it && String(it.key) === key) || null);
    const activeKeys = opt.activeKeys instanceof Set ? opt.activeKeys : getPinnedTargetActiveKeys(rt);

    const Overlay = global.MegaDexOverlay;
    const allMegasByKey = (plan && plan.megas && plan.megas.byKey) || {};
    const allMegasById = (plan && plan.megas && plan.megas.byId) || {};
    const missingByKey = opt.missingByKey instanceof Map ? opt.missingByKey : null;
    const miss = missingByKey ? (missingByKey.get(key) || null) : null;
    const numKey = /^\d+$/.test(key) ? Number(key) : NaN;
    const mRef = miss || allMegasByKey[key] || (Number.isFinite(numKey) ? allMegasById[numKey] : null) ||
      (Overlay && Overlay.MEGAS_BY_KEY ? Overlay.MEGAS_BY_KEY[key] : null) || null;

    if (mRef) {
      const stoneName = String(mRef.stoneName || mRef.name || key);
      const megaId = mRef.megaId || 0;
      const category = String(mRef.category || "");
      const routeZh = String(mRef.routeZh || "");
      const titleHtml = `${escHtml(stoneName)}${megaId ? ` <span class="dex-id">#${escHtml(megaId)}</span>` : ""}`;
      const prngHtml = plan ? `<div class="pc-prng-row">${formatCompactPrngText(miss || mRef)}</div>` : "";
      const farmable = AUTO_FARMABLE_MEGA_CATEGORIES.has(category);
      const isShinyOnlyRaid = Boolean(mRef.key === "lucarionite" || category === "story_raid" || mRef.shinyOnlyRaid);
      const doubleDone = mRef.status === "done" || (Boolean(mRef.normalOwned) && Boolean(mRef.shinyOwned));
      const shinyRaidDone = isShinyOnlyRaid && Boolean(mRef.shinyOwned);
      const normalOnlyDone = !isShinyOnlyRaid && Boolean(mRef.normalOwned) && !wantShinyMega;
      const isActive = isRunning && (
        (liveItem && liveItem.status === "running") ||
        activeKeys.has(key) ||
        (mRef.key && activeKeys.has(String(mRef.key))) ||
        (megaId && activeKeys.has(String(megaId)))
      );

      let status = "manual";
      let statusLabel = "";
      let statusCls = "";
      let reason = "";

      if (doubleDone) {
        status = "completed";
        statusLabel = "已双毕业";
        statusCls = "chip-teal";
      } else if (shinyRaidDone) {
        status = "completed";
        statusLabel = "已毕业";
        statusCls = "chip-teal";
      } else if (normalOnlyDone) {
        status = "completed";
        statusLabel = "普通已齐";
        statusCls = "chip-teal";
        reason = "已关闭「刷至异色石双全」";
      } else if (!farmable) {
        const av = miss
          ? { availability: miss.availability, availabilityLabel: miss.availabilityLabel }
          : (plan ? deriveMegaAvailability(mRef, plan) : { availability: category, availabilityLabel: CATEGORY_ZH[category] || "仅手动" });
        const chipMeta = getAvailabilityChipMeta(av.availability, av.availabilityLabel);
        status = "manual";
        statusLabel = av.availabilityLabel || CATEGORY_ZH[category] || "仅手动渠道";
        statusCls = chipMeta.cls || "chip-purple";
        reason = liveItem?.reason || statusLabel;
      } else if (isActive) {
        status = "running";
        statusLabel = "刷取中";
        statusCls = "chip-red";
        reason = liveItem?.reason || "正在执行刷取";
      } else {
        const av = miss
          ? { availability: miss.availability, availabilityLabel: miss.availabilityLabel }
          : (plan ? deriveMegaAvailability(mRef, plan) : { availability: "wait_weather", availabilityLabel: "待同步存档" });
        if (liveItem && (rt.connected || rt.simulated) && liveItem.status && liveItem.status !== "running") {
          if (liveItem.status === "completed") {
            status = "completed";
            statusLabel = doubleDone ? "已双毕业" : "普通已齐";
            statusCls = "chip-teal";
            reason = liveItem.reason || "";
          } else if (liveItem.status === "runnable") {
            status = "runnable";
            statusLabel = av.availability === "pickup" ? (av.availabilityLabel || "待拾取") : "可立即刷";
            statusCls = av.availability === "pickup" ? "chip-red" : "chip-teal";
            reason = liveItem.reason || "";
          } else if (liveItem.status === "waiting") {
            status = "waiting";
            statusLabel = av.availabilityLabel || liveItem.reason || "等天气/时段";
            statusCls = av.availability === "cooldown" || av.availability === "need_party" ? "chip-gold" : "chip-cobalt";
            reason = liveItem.reason || av.availabilityLabel || "";
          } else {
            status = "manual";
            statusLabel = liveItem.reason || av.availabilityLabel || "仅手动提醒";
            statusCls = "chip-purple";
            reason = liveItem.reason || "";
          }
        } else if (av.availability === "pickup") {
          status = "runnable";
          statusLabel = av.availabilityLabel || "待拾取";
          statusCls = "chip-red";
        } else if (av.availability === "now") {
          status = "runnable";
          statusLabel = "可立即刷";
          statusCls = "chip-teal";
        } else if (av.availability === "cooldown") {
          status = "waiting";
          statusLabel = av.availabilityLabel || "冷却中";
          statusCls = "chip-gold";
          reason = statusLabel;
        } else if (av.availability === "need_party") {
          status = "waiting";
          statusLabel = av.availabilityLabel || "缺携带队员";
          statusCls = "chip-gold";
          reason = statusLabel;
        } else if (av.availability === "locked") {
          status = "waiting";
          statusLabel = "未解锁";
          statusCls = "";
          reason = "未解锁对应章节/进度";
        } else {
          status = "waiting";
          statusLabel = av.availabilityLabel || "等天气/时段";
          statusCls = "chip-cobalt";
          reason = statusLabel;
        }
      }

      return {
        key,
        rank,
        kind: category || "mega",
        category,
        label: stoneName,
        titleHtml,
        routeZh,
        farmable,
        capabilityLabel: farmable ? "可自动刷" : "仅手动提醒",
        status,
        statusLabel,
        statusCls,
        reason,
        mRef,
        prngHtml
      };
    }

    // Quest progress entries (always manual-only)
    const questMap = plan && plan.dex && plan.dex.questProgress && typeof plan.dex.questProgress === "object"
      ? plan.dex.questProgress
      : null;
    if (questMap && questMap[key]) {
      const qp = questMap[key];
      const qLabel = `支线 · ${qp.name || key}`;
      return {
        key,
        rank,
        kind: "quest_chain",
        category: "quest",
        label: qLabel,
        titleHtml: escHtml(qLabel),
        routeZh: "",
        farmable: false,
        capabilityLabel: "仅手动提醒",
        status: qp.done ? "completed" : "manual",
        statusLabel: qp.done ? "已完成" : (qp.readyToTrigger ? "可手动触发" : "支线进行中"),
        statusCls: qp.done ? "chip-teal" : "chip-gold",
        reason: qp.done ? "" : "支线任务仅支持手动推进",
        mRef: null,
        prngHtml: ""
      };
    }

    // Active planner tasks
    const tasks = plan && Array.isArray(plan.tasks) ? plan.tasks : [];
    const task = tasks.find((t) => getTaskPrefTarget(t) === key || t.id === key || String(t.targetId) === key) || null;
    if (task) {
      const kind = String(task.kind || "");
      const farmable = !MANUAL_ONLY_TASK_KINDS.has(kind) &&
        AUTO_FARMABLE_TASK_KINDS.has(kind) &&
        task.advisoryOnly !== true &&
        task.autoAllowed !== false &&
        (kind !== "roamer_hunt" || task.autoAllowed === true);
      const isActive = isRunning && (
        (liveItem && liveItem.status === "running") ||
        activeKeys.has(key) ||
        activeKeys.has(String(task.id || "")) ||
        (task.targetKey && activeKeys.has(String(task.targetKey)))
      );
      let status = farmable ? (isActive ? "running" : "runnable") : "manual";
      let statusLabel = farmable ? (isActive ? "刷取中" : "可立即刷") : (task.advisoryOnly ? "仅手动建议" : "仅手动渠道");
      let statusCls = farmable ? (isActive ? "chip-red" : "chip-teal") : "chip-purple";
      if (farmable && !isActive && liveItem && liveItem.status === "waiting") {
        status = "waiting";
        statusLabel = liveItem.reason || "等天气/时段";
        statusCls = "chip-cobalt";
      }
      return {
        key,
        rank,
        kind,
        category: kind,
        label: String(task.title || key),
        titleHtml: escHtml(task.title || key),
        routeZh: String(task.routeZh || ""),
        farmable,
        capabilityLabel: farmable ? "可自动刷" : "仅手动提醒",
        status,
        statusLabel,
        statusCls,
        reason: liveItem?.reason || "",
        mRef: null,
        prngHtml: ""
      };
    }

    // Missing Pokédex species entries
    const missingDex = plan && plan.dex && plan.dex.missing ? plan.dex.missing : null;
    const dexEntry = missingDex && Array.isArray(missingDex.all)
      ? (missingDex.all.find((d) => String(d.id) === key) || null)
      : null;
    if (dexEntry) {
      const idStr = String(dexEntry.id);
      const inWildNow = Array.isArray(missingDex.wildNow) && missingDex.wildNow.some((x) => String(x.id) === idStr);
      const inWildTimed = Array.isArray(missingDex.wildTimed) && missingDex.wildTimed.some((x) => String(x.id) === idStr);
      const roamerHit = Array.isArray(missingDex.roamer) ? missingDex.roamer.find((x) => String(x.id) === idStr) : null;
      const farmable = Boolean(inWildNow || inWildTimed || (roamerHit && roamerHit.badgeOwned));
      const isActive = isRunning && ((liveItem && liveItem.status === "running") || activeKeys.has(key) || activeKeys.has(idStr));
      const openNow = Boolean(dexEntry.openNow || inWildNow || (roamerHit && roamerHit.badgeOwned));
      let status = "manual";
      let statusLabel = dexEntry.note || "非野外渠道";
      let statusCls = "chip-purple";
      if (farmable) {
        if (isActive) {
          status = "running";
          statusLabel = "刷取中";
          statusCls = "chip-red";
        } else if (openNow) {
          status = "runnable";
          statusLabel = "可立即刷";
          statusCls = "chip-teal";
        } else {
          status = "waiting";
          statusLabel = dexEntry.when ? `等${formatWhen(dexEntry.when)}` : "等天气/时段";
          statusCls = "chip-cobalt";
        }
      }
      const spLabel = `#${dexEntry.id} ${dexEntry.name || ""}`.trim();
      return {
        key,
        rank,
        kind: roamerHit ? "roamer_hunt" : "rare_missing_dex",
        category: "dex",
        label: spLabel,
        titleHtml: escHtml(spLabel),
        routeZh: String(dexEntry.route?.routeKey || dexEntry.note || "缺失图鉴"),
        farmable,
        capabilityLabel: farmable ? "可自动刷" : "仅手动提醒",
        status,
        statusLabel,
        statusCls,
        reason: liveItem?.reason || (status === "waiting" ? statusLabel : ""),
        mRef: null,
        prngHtml: ""
      };
    }

    // Already-owned numeric species ID
    if (plan && Number.isInteger(numKey) && numKey >= 1 && numKey <= 721) {
      const spName = Overlay && typeof Overlay.speciesName === "function" ? Overlay.speciesName(numKey) : `#${numKey}`;
      const spLabel = `#${numKey} ${spName}`;
      return {
        key,
        rank,
        kind: "dex_owned",
        category: "dex",
        label: spLabel,
        titleHtml: escHtml(spLabel),
        routeZh: "",
        farmable: true,
        capabilityLabel: "可自动刷",
        status: "completed",
        statusLabel: "图鉴已齐",
        statusCls: "chip-teal",
        reason: "",
        mRef: null,
        prngHtml: ""
      };
    }

    // Generic fallback
    const liveFarmable = liveItem ? Boolean(liveItem.farmable) : false;
    const liveStatus = liveItem && liveItem.status ? String(liveItem.status) : "manual";
    return {
      key,
      rank,
      kind: liveItem?.kind || "unknown",
      category: "",
      label: key,
      titleHtml: escHtml(key),
      routeZh: "",
      farmable: liveFarmable,
      capabilityLabel: liveFarmable ? "可自动刷" : "仅手动提醒",
      status: liveFarmable ? (liveStatus === "running" && !isRunning ? "waiting" : liveStatus) : "manual",
      statusLabel: liveItem?.reason || (plan ? "仅手动提醒" : "待同步存档"),
      statusCls: liveFarmable ? "chip-cobalt" : "",
      reason: liveItem?.reason || "",
      mRef: null,
      prngHtml: ""
    };
  }

  function summarizePinnedQueueClient(stateObj, missingMegas) {
    const st = stateObj && typeof stateObj === "object" ? stateObj : state;
    const prefs = normalizeUserPrefs(st.userPrefs);
    const pinned = prefs.pinnedTargets || [];
    const rt = st.addonRuntime || defaultAddonRuntime();
    const missingList = Array.isArray(missingMegas)
      ? missingMegas
      : (st.plan ? resolveAllMissingMegas(st.plan, prefs) : []);
    const missingByKey = new Map();
    for (const m of missingList) {
      missingByKey.set(m.key, m);
      if (m.megaId) missingByKey.set(String(m.megaId), m);
    }
    const liveItemMap = new Map();
    if (Array.isArray(rt?.pinnedSummary?.items)) {
      for (const it of rt.pinnedSummary.items) {
        if (it && it.key != null) liveItemMap.set(String(it.key), it);
      }
    }
    const activeKeys = getPinnedTargetActiveKeys(rt);

    const items = pinned.map((key, idx) => classifyPinnedTargetClient(key, st, {
      missingByKey,
      liveItemMap,
      activeKeys,
      rank: idx
    }));

    // Enforce at most ONE item marked 'running' at any time (strictly prefer explicit runtime activeTargetKey)
    const runningItems = items.filter((it) => it && it.status === "running");
    if (runningItems.length > 1) {
      const preferred = runningItems.find((it) => activeKeys.has(it.key) || (it.mRef?.megaId != null && activeKeys.has(String(it.mRef.megaId)))) || runningItems[0];
      for (const it of runningItems) {
        if (it !== preferred) {
          it.status = "runnable";
          it.statusLabel = it.kind === "mega_wait_pickup" ? "待拾取" : "可立即刷";
          it.statusCls = "chip-teal";
        }
      }
    }

    let autoFarmable = 0;
    let runnableNow = 0;
    let waiting = 0;
    let completed = 0;
    let manualOnly = 0;
    let activeItem = null;
    let firstRunnable = null;
    let firstWaiting = null;

    for (const item of items) {
      if (item.farmable) {
        autoFarmable++;
        if (item.status === "completed") {
          completed++;
        } else if (item.status === "running") {
          runnableNow++;
          if (!activeItem) activeItem = item;
          if (!firstRunnable) firstRunnable = item;
        } else if (item.status === "runnable") {
          runnableNow++;
          if (!firstRunnable) firstRunnable = item;
        } else {
          waiting++;
          if (!firstWaiting) firstWaiting = item;
        }
      } else {
        manualOnly++;
      }
    }

    const incompleteFarmable = Math.max(0, autoFarmable - completed);
    const allCompleted = autoFarmable > 0 && completed === autoFarmable;
    return {
      total: items.length,
      autoFarmable,
      runnableNow,
      waiting,
      completed,
      incompleteFarmable,
      manualOnly,
      activeItem,
      firstRunnable,
      firstWaiting,
      allCompleted,
      items
    };
  }

  function buildPinnedQueueStatusView(stateObj, summary) {
    const st = stateObj && typeof stateObj === "object" ? stateObj : state;
    const rt = st.addonRuntime || defaultAddonRuntime();
    const breaker = rt.breaker || { consecutiveErrors: 0, tripped: false, reason: "" };
    const budget = rt.budget || { switches: 0, elapsedMin: 0, maxSwitches: 0, maxMinutes: 0, exceeded: false, reason: "" };
    const isConnected = Boolean(rt.connected);
    const isSimulated = Boolean(rt.simulated);
    const isRunning = isPinnedQueueRunning(rt);
    const pSum = rt.pinnedSummary && typeof rt.pinnedSummary === "object" ? rt.pinnedSummary : null;
    const sessionStatus = String(rt.session?.status || "").trim();

    if (breaker.tripped) {
      return {
        tone: "is-danger",
        line: `熔断已触发 · 连续 ${breaker.consecutiveErrors || 3} 次异常：${breaker.reason || "操作未完成"}`,
        sub: "点击「解除熔断」恢复安全状态，必要时先还原原队快照。"
      };
    }
    if (!isConnected && !isSimulated) {
      if (rt.tabFound && rt.needsReload) {
        return {
          tone: "is-warn",
          line: "需刷新游戏页连接 · 连接断开期间不可启动刷取",
          sub: "点击「刷新游戏页重连」或按 F5 重载游戏页后即可按队列开刷。"
        };
      }
      return {
        tone: "is-idle",
        line: "未检测到游戏页 · 请先打开游戏页再点「按队列开刷」",
        sub: "离线编辑置顶队列仅保存在本地，绝不会自动开刷。"
      };
    }
    if (budget.exceeded && isRunning) {
      return {
        tone: "is-warn",
        line: `已达本轮护栏上限 · ${budget.reason || "请点「立即检测」或调整护栏上限"}`,
        sub: "可在「挂机」页将上限设为 0 表示不限。"
      };
    }
    if (isRunning) {
      if (pSum?.allCompleted || (summary.total > 0 && summary.allCompleted)) {
        return {
          tone: "is-done",
          line: "✅ 置顶队列已全部刷完",
          sub: sessionStatus || "可刷取目标均已达成。"
        };
      }
      if (summary.activeItem) {
        const extra = sessionStatus && !sessionStatus.includes(summary.activeItem.label) ? ` · ${sessionStatus}` : "";
        return {
          tone: "is-running",
          line: `运行中 · 当前刷取 #${summary.activeItem.rank + 1} ${summary.activeItem.label}${extra}`,
          sub: isSimulated ? "本地预览模式（严格按置顶队列 #1→#N）" : "严格按置顶队列顺序执行；让位于地下洞窟，先于 Auto-up。"
        };
      }
      if (pSum?.activeLabel) {
        return {
          tone: "is-running",
          line: `运行中 · 当前刷取 ${pSum.activeLabel}`,
          sub: sessionStatus || "严格按置顶队列顺序执行中。"
        };
      }
      if (pSum?.waitingReason) {
        return {
          tone: "is-waiting",
          line: `等待窗口 · ${pSum.waitingReason}`,
          sub: "仅守候置顶队列，不会顺刷未置顶目标或冷却期散刷。"
        };
      }
      if (summary.firstRunnable) {
        return {
          tone: "is-running",
          line: `运行中 · ${sessionStatus || `准备刷取 #${summary.firstRunnable.rank + 1} ${summary.firstRunnable.label}`}`,
          sub: "严格按置顶队列顺序执行中。"
        };
      }
      if (summary.firstWaiting) {
        return {
          tone: "is-waiting",
          line: `等待窗口 · #${summary.firstWaiting.rank + 1} ${summary.firstWaiting.label}（${summary.firstWaiting.statusLabel}）`,
          sub: "窗口开启后自动切入，绝不顺刷未置顶目标。"
        };
      }
      return {
        tone: "is-running",
        line: `运行中 · ${sessionStatus || "监测置顶队列窗口中…"}`,
        sub: "严格按置顶队列顺序执行中。"
      };
    }

    if (sessionStatus.includes("已全部刷完") || (summary.total > 0 && summary.allCompleted)) {
      return {
        tone: "is-done",
        line: "✅ 置顶队列已全部刷完",
        sub: sessionStatus || "队列中所有可自动刷取的目标均已达成，可继续在下方添加新目标。"
      };
    }
    if (summary.total === 0) {
      return {
        tone: "is-idle",
        line: "待机 · 置顶队列为空（在下方点 ★ 加入优先后点「按队列开刷」）",
        sub: "编辑置顶列表不会自动开刷，由你显式点击启动。"
      };
    }
    if (summary.autoFarmable === 0) {
      return {
        tone: "is-warn",
        line: `待机 · 当前 ${summary.total} 项均为「仅手动提醒」，无可自动刷取目标`,
        sub: "野外 / 金色据点 / 章节天气团本 Mega 石支持自动按队列刷取。"
      };
    }
    if (summary.runnableNow > 0 && summary.firstRunnable) {
      return {
        tone: "is-idle",
        line: `待机 · ${summary.runnableNow}/${summary.incompleteFarmable} 项可立即刷（首项 #${summary.firstRunnable.rank + 1} ${summary.firstRunnable.label}）`,
        sub: "点击「▶ 按队列开刷」开始严格按 #1→#N 顺序刷取。"
      };
    }
    if (summary.firstWaiting) {
      return {
        tone: "is-idle",
        line: `待机 · ${summary.incompleteFarmable} 项待窗口（首项 #${summary.firstWaiting.rank + 1} ${summary.firstWaiting.label} · ${summary.firstWaiting.statusLabel}）`,
        sub: "点「▶ 按队列开刷」可先启动守候，窗口一开即按序刷取。"
      };
    }
    return {
      tone: "is-idle",
      line: "待机 · 点「▶ 按队列开刷」按置顶队列顺序开始刷取",
      sub: "严格按「优先 → ② 预约置顶队列」#1→#N 顺序执行。"
    };
  }

  function renderMegaSnapshotCardHtml(stateObj, opts) {
    const st = stateObj || state;
    const o = opts && typeof opts === "object" ? opts : {};
    const rt = st.addonRuntime || defaultAddonRuntime();
    const snap = rt.snapshot || null;
    if (!snap) {
      if (o.compact) return "";
      return `
        <div class="snap-mgr-card is-empty" id="megaSnapshotCard">
          <div class="snap-mgr-head">
            <span class="snap-mgr-title">📸 原队与章节快照（未记录）</span>
            <button type="button" class="btn btn-sm" data-action="addon-update-snapshot">记录当前队/章</button>
          </div>
          <div class="card-sub">开刷前会自动记录当前冒险队与章节；随时可手动更新或清除，不会被锁死。</div>
        </div>
      `;
    }
    const members = Array.isArray(snap.teamMembers) && snap.teamMembers.length > 0
      ? snap.teamMembers
      : (Array.isArray(snap.team) ? snap.team.map((u) => ({ uid: String(u), name: "#" + String(u).slice(0, 6), level: 0, shiny: false, missing: false, awayReason: "" })) : []);
    const missingCount = members.filter((m) => m && m.missing).length;
    const chapterLabel = snap.chapterName ? String(snap.chapterName) : `第 ${(snap.chapter ?? 0) + 1} 章`;
    const memberCount = members.length || Number(snap.teamCount ?? 0);
    const chipsHtml = members.length > 0
      ? `<div class="snap-member-chips">${members.map((m) => `
          <span class="snap-member-chip ${m.missing ? "is-missing" : ""}" title="${escHtml(m.missing ? (m.awayReason || "暂不在电脑中") : `${m.name} Lv.${m.level || "?"}`)}">
            <span>${m.shiny ? "★ " : ""}${escHtml(m.name || m.uid)}</span>
            ${m.missing ? `<small>${escHtml(m.awayTag || "不在电脑")}</small>` : (m.level ? `<small class="num">Lv.${m.level}</small>` : "")}
          </span>
        `).join("")}</div>`
      : "";

    return `
      <div class="snap-mgr-card" id="${o.compact ? "prioritySnapshotCard" : "megaSnapshotCard"}">
        <div class="snap-mgr-head">
          <span class="snap-mgr-title">📸 原队快照 · ${escHtml(chapterLabel)}</span>
          <span class="chip ${missingCount > 0 ? "chip-red" : "chip-gold"} num">${memberCount} 只${missingCount > 0 ? ` · ${missingCount} 离队` : ""}</span>
        </div>
        ${chipsHtml}
        ${missingCount > 0 ? `<div class="snap-missing-warn">⚠️ 有 ${missingCount} 只快照队员暂不在电脑中（探险/寄放中），可直接点「设为当前队/章」解锁更新。</div>` : ""}
        <div class="btn-row">
          <button type="button" class="btn btn-sm btn-teal" data-action="addon-update-snapshot" title="将原队快照更新为当前游戏中的冒险队与章节">🔄 设为当前队/章</button>
          <button type="button" class="btn btn-sm btn-gold" data-action="addon-restore-snapshot">↩️ 还原快照</button>
          <button type="button" class="btn btn-sm" data-action="addon-clear-snapshot">🗑 清除</button>
        </div>
      </div>
    `;
  }

  const parisDayFormat = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit"
  });

  function parisDayOf(ms) {
    const parts = {};
    for (const { type, value } of parisDayFormat.formatToParts(ms)) parts[type] = value;
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function undergroundDayContext(st) {
    const ug = normalizeUgPlan(st.ugPlan);
    const nowMs = isValidNum(st.nowOverride) ? Number(st.nowOverride)
      : isValidNum(st.nowMs) ? Number(st.nowMs)
      : isValidNum(st.now) ? Number(st.now) : Date.now();
    const parisDayToday = parisDayOf(nowMs);
    const ugAutoInfo = st.pilotConfig?.ugAuto;
    const dayPerDay = Number(ugAutoInfo?.dayPerDay || ug.projection.perDay || 10) || 10;
    const fetchedAt = isValidNum(st.pilotConfig?._fetchedAt) ? Number(st.pilotConfig._fetchedAt) : null;
    const ugAutoFresh = Boolean(
      ugAutoInfo && isValidNum(ugAutoInfo.daySent) &&
      (ugAutoInfo.day
        ? ugAutoInfo.day === parisDayToday
        : (fetchedAt == null || parisDayOf(fetchedAt) === parisDayToday))
    );
    let sent = ugAutoFresh ? ugAutoInfo.daySent : null;
    // 游戏在巴黎午夜后可能尚未刷新存档，且缓存中的 ugAuto.daySent 也可能属于昨日；统一校验巴黎日期。
    if (!isValidNum(sent)) {
      const under = st.save?.under;
      const useSave = isValidNum(under?.sent);
      const day = useSave ? under.day : ug.day;
      sent = useSave ? under.sent : ug.projection.sentToday;
      if (day && isValidNum(sent)) {
        if (day !== parisDayToday) sent = 0;
      } else if (!isValidNum(sent) && ugAutoInfo && isValidNum(ugAutoInfo.daySent)) {
        sent = 0;
      }
    }
    const daySent = isValidNum(sent) ? Math.max(0, Math.floor(Number(sent))) : null;
    return { ug, nowMs, daySent, dayPerDay };
  }

  function renderUndergroundAutoCardHtml(stateObj, opts) {
    const st = stateObj || state;
    const o = opts && typeof opts === "object" ? opts : {};
    const pc = st.pilotConfig || null;
    const rt = st.addonRuntime || defaultAddonRuntime();
    const pSum = rt.pilotSummary || null;
    const ugAuto = pc?.ugAuto || null;
    const rtCheckedAt = Number(rt?.checkedAt) || 0;
    const pcFetchedAt = Number(pc?._fetchedAt) || 0;
    const useFreshPSum = Boolean(pSum && rtCheckedAt > 0 && rtCheckedAt >= pcFetchedAt);
    const disabledSet = new Set(normalizeUserPrefs(st.userPrefs).disabledActions || []);
    const disabledByOrder = Boolean(
      useFreshPSum
        ? (pSum.ugDisabledByOrder ?? disabledSet.has("underground"))
        : (ugAuto ? ugAuto.disabledByOrder : (pSum?.ugDisabledByOrder || disabledSet.has("underground")))
    );
    const take = Boolean(useFreshPSum ? pSum.take : (ugAuto ? ugAuto.take : (pc?.cfg?.take ?? pSum?.take)));
    const send = Boolean(useFreshPSum ? pSum.send : (ugAuto ? ugAuto.send : (pc?.cfg?.send ?? pSum?.send)));
    const dress70 = Boolean(useFreshPSum ? pSum.dress70 : (ugAuto ? ugAuto.dress70 : (pc?.cfg?.dress70 ?? pSum?.dress70)));
    const capturePopup = Boolean(useFreshPSum ? pSum.capturePopup : (ugAuto ? ugAuto.capturePopup : (pc?.cfg?.capturePopup ?? pSum?.capturePopup)));
    const gemPopup = Boolean(useFreshPSum ? pSum.gemPopup : (ugAuto ? ugAuto.gemPopup : (pc?.cfg?.gemPopup ?? pSum?.gemPopup)));
    const autoNoticesOn = Boolean(capturePopup && gemPopup);
    const tripCap = Number(useFreshPSum ? pSum.tripCap : (ugAuto ? ugAuto.tripCap : (pc?.cfg?.tripCap ?? pSum?.tripCap ?? 0))) || 0;
    const { ug, nowMs, daySent, dayPerDay } = o.dayContext || undergroundDayContext(st);
    const cadence81 = String(ugAuto?.cadence81 || ug.config?.cadence81 || "free");
    const pilotActive = Boolean(useFreshPSum ? pSum.active : (ugAuto ? ugAuto.active : (pc?.active ?? pSum?.active ?? rt.pilotActive)));
    const running = Boolean(useFreshPSum ? (pSum.ugRunning ?? (pilotActive && (take || send) && !disabledByOrder)) : (ugAuto ? ugAuto.running : (pilotActive && (take || send) && !disabledByOrder)));
    const sessionSent = Number(useFreshPSum ? pSum.sessionSent : (ugAuto?.sessionSent ?? pSum?.sessionSent ?? 0)) || 0;
    const sessionTake = Number(useFreshPSum ? pSum.sessionTake : (ugAuto?.sessionTake ?? pSum?.sessionTake ?? 0)) || 0;
    const dayLeft = daySent != null ? Math.max(0, dayPerDay - daySent) : null;

    // Derive live claimable/active counts directly from st.save.under.slots so counts stay 100% in sync with 当前挖矿实况!
    const liveSlots = Array.isArray(st.save?.under?.slots) ? st.save.under.slots : null;
    let readyClaimCount = Number(ugAuto?.readyClaimCount || 0);
    let activeRunsCount = Number(ugAuto?.activeRunsCount || 0);
    if (liveSlots) {
      let liveReady = 0;
      let liveActive = 0;
      for (const sl of liveSlots) {
        if (!sl) continue;
        const done = Boolean(sl.recalledAt || (isValidNum(sl.end) && Number(sl.end) <= nowMs));
        if (done) liveReady++;
        else liveActive++;
      }
      readyClaimCount = liveReady;
      activeRunsCount = liveActive;
    }
    const freeBaysCount = liveSlots
      ? Math.max(0, 4 - liveSlots.length)
      : Number(ugAuto?.freeBaysCount || 0);
    const batchSlots = Array.isArray(ugAuto?.batchSlots) ? ugAuto.batchSlots : [];
    const statusText = String(pSum?.status || ugAuto?.status || pc?.status || "未启动");
    const blockedByModal = /等待处理游戏弹窗/.test(statusText);

    const badgeHtml = disabledByOrder
      ? `<span class="chip chip-red">优先页已停用</span>`
      : running
        ? `<span class="chip chip-teal">⛏️ 全自动运行中</span>`
        : (take || send)
          ? `<span class="chip chip-gold">已勾选 · 待启动</span>`
          : `<span class="chip">未开启</span>`;

    const cardId = o.inAutofarm ? "ugAutoConsoleCard" : "ugAutoTopCard";
    const batchPreviewHtml = batchSlots.length > 0
      ? `<div class="chip-row">${batchSlots.map((sl, i) => `<span class="chip ${i < (ugAuto?.batchNext || 0) ? "chip-teal" : "chip-cobalt"} num">洞${sl.bay + 1} · ${sl.from}F</span>`).join("")}</div>`
      : "";

    return `
      <div class="card ${running ? "card-teal" : "card-cobalt"} ug-auto-card ${running ? "is-running" : ""}" id="${cardId}">
        <div class="card-title-row">
          <h2 class="card-title">⛏️ 地下洞窟完全自动化</h2>
          <div class="utility-group">
            ${badgeHtml}
            ${!pc && hasExtensionRuntime() ? `<button type="button" class="card-action-btn" data-action="refresh-pilot-config">同步</button>` : ""}
          </div>
        </div>
        <p class="card-sub">自动领取完成探险 → 自动按当前策略计算今日最优规划 → 自动按序出发，全程享最高互斥优先级，计算期间自动冻结 Mega 刷取与 Auto-up 换队。</p>

        ${disabledByOrder ? `
          <div class="addon-status-banner is-warn">
            <div class="addon-banner-title">首页「① 行动大类顺位」已取消勾选地下自动领回/派遣</div>
            <div class="btn-row mt-6">
              <button type="button" class="btn btn-sm btn-teal" data-action="enable-ug-order">恢复启用地下自动化</button>
            </div>
          </div>
        ` : ""}

        <div class="btn-row">
          ${running ? `
            <button type="button" class="btn btn-sm btn-danger" data-action="ug-auto-stop">⏹ 暂停地下全自动</button>
          ` : `
            <button type="button" class="btn btn-sm btn-teal" data-action="ug-auto-start">▶ 开启地下全自动（自动领+算+派）</button>
          `}
          ${o.inAutofarm
            ? `<button type="button" class="btn btn-sm" data-action="goto-underground">查看洞窟实况与明细 →</button>`
            : `<button type="button" class="btn btn-sm" data-action="goto-autofarm-ugauto">挂机调度台 ›</button>`}
        </div>

        <div class="chip-row">
          ${daySent != null ? `<span class="chip chip-cobalt num">今日已派 ${daySent}/${dayPerDay}（剩 ${dayLeft}）</span>` : ""}
          ${readyClaimCount > 0 ? `<span class="chip chip-gold num">可领取 ${readyClaimCount} 洞</span>` : ""}
          ${activeRunsCount > 0 ? `<span class="chip num">在途 ${activeRunsCount} 洞</span>` : ""}
          ${freeBaysCount > 0 ? `<span class="chip num">空洞 ${freeBaysCount}</span>` : ""}
          ${(sessionTake > 0 || sessionSent > 0) ? `<span class="chip chip-teal num">本轮 领${sessionTake} / 派${sessionSent}</span>` : ""}
        </div>

        <div class="ug-auto-status-line" role="status">
          状态：${escHtml(statusText)}${ugAuto?.wait80Label ? `（暂缓：${escHtml(ugAuto.wait80Label)}）` : ""}
        </div>
        ${blockedByModal && !autoNoticesOn ? `
          <div class="addon-status-banner is-warn">
            <div class="addon-banner-title">⚠️ 游戏弹出新捕获/异色/超级石祝贺卡片阻塞了自动领取</div>
            <div class="btn-row mt-6">
              <button type="button" class="btn btn-sm btn-teal" data-action="enable-pilot-notices">一键开启弹窗自动确认并继续</button>
            </div>
          </div>
        ` : ""}
        ${batchPreviewHtml}

        <div class="toggle-row">
          <div class="toggle-info">
            <div class="toggle-title">自动领取完成探险（按化石优序）</div>
            <div class="toggle-desc">自动识别已结束洞位并确认付费/普通领取弹窗。</div>
          </div>
          <label class="switch"><input type="checkbox" data-pilot-bool="take" data-pilot-autostart="1" ${take ? "checked" : ""}><span class="slider"></span></label>
        </div>
        <div class="toggle-row">
          <div class="toggle-info">
            <div class="toggle-title">自动计算最优规划并按序出发</div>
            <div class="toggle-desc">自动避开保留队员与 Mega 原队快照，自动确认战斗中队员提醒。</div>
          </div>
          <label class="switch"><input type="checkbox" data-pilot-bool="send" data-pilot-autostart="1" ${send ? "checked" : ""}><span class="slider"></span></label>
        </div>
        <div class="toggle-row">
          <div class="toggle-info">
            <div class="toggle-title">自动装备背包闲置超级石</div>
            <div class="toggle-desc">仅装配背包未使用的超级石，绝不从其他宝可梦身上拆石。</div>
          </div>
          <label class="switch"><input type="checkbox" data-pilot-bool="dress70" ${dress70 ? "checked" : ""}><span class="slider"></span></label>
        </div>
        <div class="toggle-row">
          <div class="toggle-info">
            <div class="toggle-title">自动确认新捕获/超级石提示弹窗</div>
            <div class="toggle-desc">自动点掉异色/新图鉴及超级石单按钮祝贺卡（「太棒了！」），避免阻塞自动领回。</div>
          </div>
          <label class="switch"><input type="checkbox" data-pilot-notice="1" ${autoNoticesOn ? "checked" : ""}><span class="slider"></span></label>
        </div>

        <div class="ug-auto-param-row">
          <label class="guard-param-item">
            <span class="guard-param-label">每日自动上限（0=不限）</span>
            <input type="number" class="guard-param-input num" min="0" max="10" step="1" data-pilot-num="tripCap" value="${tripCap}">
          </label>
          <label class="guard-param-item">
            <span class="guard-param-label">补派节奏</span>
            <select class="qol-select" data-pilot-select="cadence81" aria-label="地下自动补派节奏">
              <option value="free" ${cadence81 === "free" ? "selected" : ""}>有空洞即补派</option>
              <option value="smart" ${cadence81 === "smart" ? "selected" : ""}>智能分组补派</option>
              <option value="together" ${cadence81 === "together" ? "selected" : ""}>全队领回后再派</option>
            </select>
          </label>
        </div>
      </div>
    `;
  }

  function renderAddonControlCardHtml(state) {
    const rt = state.addonRuntime || defaultAddonRuntime();
    const meta = getAddonStatusMeta(rt);
    const isConnected = Boolean(rt.connected);
    const isSimulated = Boolean(rt.simulated);
    const breaker = rt.breaker || { consecutiveErrors: 0, tripped: false, reason: "" };
    const snap = rt.snapshot || null;
    const budget = rt.budget || { switches: 0, elapsedMin: 0, maxSwitches: 0, maxMinutes: 0 };
    const cfg = rt.cfg && typeof rt.cfg === "object" ? rt.cfg : {};
    const isQueueRunning = isPinnedQueueRunning(rt);
    const summary = summarizePinnedQueueClient(state);
    const statusView = buildPinnedQueueStatusView(state, summary);
    const canStart = summary.incompleteFarmable > 0 && !breaker.tripped;

    const bannerCls = statusView.tone === "is-danger"
      ? "is-danger"
      : (statusView.tone === "is-warn" ? "is-warn" : (statusView.tone === "is-done" ? "is-done" : (statusView.tone === "is-running" ? "is-running" : "")));

    const queuePreviewHtml = summary.items.length === 0
      ? `<div class="muted-empty pc-pin-empty">当前置顶队列为空，请前往「优先 → ③ 可选行动池」将想刷的 Mega 石加入优先队列。</div>`
      : `<div class="addon-pin-preview-list">${summary.items.map((item) => `
          <div class="addon-pin-preview-row ${item.status === "running" ? "is-running-pin" : ""} ${!item.farmable ? "is-manual-pin" : ""}">
            <span class="pc-rank-badge is-gold num">#${item.rank + 1}</span>
            <div class="addon-pin-preview-main">
              <div class="addon-pin-preview-title">${item.titleHtml}</div>
              ${item.routeZh ? `<div class="addon-pin-preview-sub">📍 ${escHtml(item.routeZh)}</div>` : ""}
            </div>
            <div class="addon-pin-preview-chips">
              <span class="chip ${item.farmable ? "chip-cobalt" : "chip-purple"}">${escHtml(item.capabilityLabel)}</span>
              <span class="chip ${item.statusCls}">${item.status === "running" ? "▶ " : (item.status === "completed" ? "✅ " : "")}${escHtml(item.statusLabel)}</span>
            </div>
          </div>
        `).join("")}</div>`;

    const auxSwitchesHtml = AUTO_FARM_SWITCHES.map((sw) => {
      const checked = resolveAutoFarmSwitchChecked(cfg, sw);
      return `
        <label class="addon-farm-item ${checked ? "is-enabled" : ""}">
          <div class="toggle-info">
            <div class="toggle-title">${escHtml(sw.label)}</div>
            <div class="toggle-desc">${escHtml(sw.desc)}</div>
          </div>
          <span class="switch">
            <input type="checkbox" data-addon-cfg="${escHtml(sw.key)}" ${checked ? "checked" : ""}>
            <span class="slider"></span>
          </span>
        </label>
      `;
    }).join("");

    const guardParamsHtml = AUTO_FARM_GUARD_PARAMS.map((g) => {
      const rawVal = cfg[g.key];
      const val = isValidNum(rawVal) ? Math.round(Number(rawVal)) : g.def;
      return `
        <label class="guard-param-item">
          <span class="guard-param-label">${escHtml(g.label)}</span>
          <span class="guard-param-sub">${escHtml(g.sub)}</span>
          <input
            type="number"
            class="guard-param-input"
            data-addon-guard="${escHtml(g.key)}"
            min="${g.min}"
            max="${g.max}"
            step="1"
            value="${val}"
          >
        </label>
      `;
    }).join("");

    const maxSwLabel = Number(budget.maxSwitches) > 0 ? String(budget.maxSwitches) : "不限";
    const maxMinLabel = Number(budget.maxMinutes) > 0 ? `${budget.maxMinutes} 分` : "不限";

    return `
      <div class="card" id="addonControlCard">
        <div class="card-title-row">
          <h2 class="card-title">自动挂机实时状态</h2>
          <span class="chip ${meta.chipCls}">${escHtml(meta.label)}</span>
        </div>

        <div class="addon-status-banner ${bannerCls}">
          <div class="addon-banner-title">${escHtml(statusView.line)}</div>
          <div class="card-sub">${escHtml(statusView.sub)}</div>
          <div class="chip-row">
            <span class="chip ${summary.incompleteFarmable > 0 ? "chip-gold" : ""} num">置顶可刷 ${summary.incompleteFarmable}/${summary.total}</span>
            <span class="chip num">切图 ${escHtml(budget.switches ?? 0)}/${escHtml(maxSwLabel)}</span>
            <span class="chip num">时长 ${escHtml(Math.floor(budget.elapsedMin ?? 0))}/${escHtml(maxMinLabel)}</span>
          </div>
          <div class="btn-row mt-8">
            ${isQueueRunning ? `
              <button type="button" class="btn btn-sm btn-danger" data-action="pinned-queue-stop">⏹ 停止刷取</button>
              <button type="button" class="btn btn-sm btn-primary" data-action="addon-run-once">立即检测</button>
            ` : `
              <button type="button" class="btn btn-sm btn-teal pc-queue-start-btn ${canStart ? "" : "is-muted"}" data-action="pinned-queue-start" aria-disabled="${canStart ? "false" : "true"}">▶ 按队列开刷</button>
            `}
            ${snap ? `
              <button type="button" class="btn btn-sm btn-gold" data-action="addon-restore-snapshot">还原原队快照</button>
            ` : ""}
            ${breaker.tripped ? `
              <button type="button" class="btn btn-sm btn-danger" data-action="addon-reset-breaker">解除熔断</button>
            ` : ""}
            ${!isConnected && !isSimulated && rt.tabFound ? `
              <button type="button" class="btn btn-sm btn-primary" data-action="reload-game-tab">刷新游戏页重连</button>
            ` : ""}
            <button type="button" class="btn btn-sm" data-action="refresh-addon-runtime">刷新连接状态</button>
          </div>
        </div>

        ${renderMegaSnapshotCardHtml(state, { compact: false })}

        ${Array.isArray(rt.session?.log) && rt.session.log.length > 0 ? `
          <div class="hardban-box" style="margin-top:8px;">
            <div class="hardban-title">最近执行记录（共 ${rt.session.log.length} 条）</div>
            <ul class="hardban-list" style="max-height:150px;overflow-y:auto;padding-right:4px;">
              ${rt.session.log.slice(0, 12).map((item) => `<li><span class="num">${escHtml(item.t || "")}</span> · ${escHtml(item.msg || "")}</li>`).join("")}
            </ul>
          </div>
        ` : ""}

        <div class="addon-farm-box addon-pin-overview-box" id="addonPinnedQueueOverview">
          <div class="addon-farm-head">
            <span class="addon-farm-title">置顶队列联动总览（仅按优先队列顺序刷取）</span>
            <div class="farm-head-actions">
              <span class="chip ${summary.incompleteFarmable > 0 ? "chip-gold" : ""} num">可自动刷 ${summary.autoFarmable}/${summary.total}</span>
            </div>
          </div>
          <p class="card-sub addon-pin-overview-desc">已取消大类散刷与冷却顺刷，仅严格按「优先 → 预约置顶队列」#1→#N 顺序刷取可自动获取的 Mega 石。</p>
          ${queuePreviewHtml}
          <div class="btn-row mt-8">
            ${isQueueRunning ? `
              <button type="button" class="btn btn-sm btn-danger" data-action="pinned-queue-stop">⏹ 停止刷取</button>
            ` : `
              <button type="button" class="btn btn-sm btn-teal pc-queue-start-btn ${canStart ? "" : "is-muted"}" data-action="pinned-queue-start" aria-disabled="${canStart ? "false" : "true"}">▶ 按队列开刷</button>
            `}
            <button type="button" class="btn btn-sm" data-action="goto-priority">前往优先页管理队列 →</button>
          </div>
        </div>

        <div class="addon-farm-box addon-aux-box">
          <div class="addon-farm-head">
            <span class="addon-farm-title">辅助保护</span>
          </div>
          <div class="addon-farm-grid">
            ${auxSwitchesHtml}
          </div>
        </div>

        <div class="mt-8">
          <div class="addon-farm-head">
            <span class="addon-farm-title">安全护栏</span>
          </div>
          <div class="guard-params-grid">
            ${guardParamsHtml}
          </div>
        </div>

        <details class="hardban-box" data-keep-open="addon-hardban">
          <summary class="hardban-title" style="cursor:pointer;">安全禁区（硬编码保护）</summary>
          <ul class="hardban-list" style="margin-top:6px;">
            <li>不自动拆装超级石、不放生精灵</li>
            <li>不自动购买或使用进化石、糖果、树果</li>
            <li>不自动操作周二传说团本、世界首领或交易</li>
          </ul>
        </details>
      </div>
    `;
  }

  const UP_PICKER_FILTERS = Object.freeze([
    { key: "train", label: "未满级" },
    { key: "all", label: "全部" },
    { key: "team", label: "冒险队" },
    { key: "pc", label: "仅电脑" },
    { key: "shiny", label: "★ 异色" },
    { key: "rank", label: "已升星" },
    { key: "rankedLow", label: "升阶未满级" },
    { key: "tasted", label: "已开口味" },
    { key: "unfed", label: "五阶未口味" }
  ]);

  const UP_PICKER_ORDERS = Object.freeze([
    { key: "auto", label: "综合优先级" },
    { key: "low", label: "低等级优先" },
    { key: "high", label: "高等级优先" },
    { key: "base", label: "种族值高到低" },
    { key: "shiny", label: "异色优先" },
    { key: "dex", label: "图鉴编号" }
  ]);

  const SNACK_AHEAD_OPTIONS = Object.freeze([
    [0, "到期再吃"],
    [1, "提前 1 分钟"],
    [2, "提前 2 分钟"],
    [5, "提前 5 分钟"],
    [10, "提前 10 分钟"]
  ]);

  function filterAndSortUpPickerMons(pc, stateObj) {
    const st = stateObj || state;
    const cfg = pc && pc.cfg ? pc.cfg : {};
    const tab = st.upPickerTab === "upLeads" ? "upLeads" : "upList";
    const filter = st.upPickerFilter || "train";
    const order = st.upPickerOrder || "auto";
    const query = String(st.upPickerQuery || "").trim().toLowerCase();
    const goalDef = Math.max(1, Math.min(100, Math.floor(Number(cfg.upGoal) || 100)));
    const upListSet = new Set((cfg.upList || []).map((x) => String(x?.uid ?? x)));
    const leadsArr = (cfg.upLeads || []).map((x) => String(x?.uid ?? x));
    const leadsSet = new Set(leadsArr);
    const markedSet = tab === "upLeads" ? leadsSet : upListSet;
    const otherSet = tab === "upLeads" ? upListSet : leadsSet;
    const otherLabel = tab === "upLeads" ? "练级队列" : "带练主力";
    const list = [];

    for (const m of (pc && Array.isArray(pc.pcMons) ? pc.pcMons : [])) {
      if (!m || !m.uid || markedSet.has(m.uid)) continue;
      if (filter === "train" && m.level >= 100) continue;
      if (filter === "team" && !m.inTeam) continue;
      if (filter === "pc" && !m.inPc) continue;
      if (filter === "shiny" && !m.shiny) continue;
      if (filter === "rank" && !(m.rank > 0)) continue;
      if (filter === "rankedLow" && !(m.rank > 0 && m.level < 100)) continue;
      if (filter === "tasted" && !m.tasted) continue;
      if (filter === "unfed" && (!(m.rank >= 5) || m.tasted)) continue;
      if (query) {
        const hay = `${m.name || ""} ${m.num || ""} #${m.id || ""} ${(m.types || []).join(" ")} ${m.status || ""}`.toLowerCase();
        if (!hay.includes(query)) continue;
      }
      let reason = "";
      if (otherSet.has(m.uid)) reason = `已在${otherLabel}`;
      else if (tab === "upList" && m.level >= goalDef) reason = m.level >= 100 ? "已满级" : "已达目标";
      else if (tab === "upLeads" && leadsArr.length >= 2) reason = "主力已满 2 名";
      const place = m.inTeam && order === "auto" && (filter === "team" || tab === "upLeads")
        ? m.teamSlot - 10
        : (!m.inPc && !m.inTeam ? 1 : 0);
      list.push({ mon: m, reason, place });
    }

    list.sort((a, b) => {
      if (Boolean(a.reason) !== Boolean(b.reason)) return a.reason ? 1 : -1;
      if (a.place !== b.place) return a.place - b.place;
      const x = a.mon;
      const y = b.mon;
      if (order === "low") return x.level - y.level || (y.rank - x.rank);
      if (order === "high") return y.level - x.level || (y.rank - x.rank);
      if (order === "dex") return (x.num || x.id) - (y.num || y.id);
      if (order === "base") return (y.bst || 0) - (x.bst || 0) || (y.level - x.level);
      if (order === "shiny") return Number(y.shiny) - Number(x.shiny) || (y.level - x.level);
      return (y.rank - x.rank) || ((y.bst || 0) - (x.bst || 0)) || (y.level - x.level);
    });
    return list;
  }

  function renderPilotMasterBarHtml(stateObj) {
    const st = stateObj || state;
    const pc = st.pilotConfig;
    const rt = st.addonRuntime || defaultAddonRuntime();
    const pSum = rt.pilotSummary || null;
    const active = Boolean(pc ? pc.active : (pSum?.active ?? rt.pilotActive));
    const statusText = String(pc?.status || pSum?.status || rt.pilotStatus || (active ? "运行中" : "未启动"));
    const sess = pc?.session || { snacks: pSum?.sessionSnacks || 0, candies: pSum?.sessionCandies || 0, sent: 0, take: 0 };
    const connected = Boolean(pc || rt.connected);

    if (!connected && !st.pilotLoading) {
      return `
        <div class="card card-gold pilot-master-bar">
          <div class="card-title-row">
            <h2 class="card-title">自动调度器未连接</h2>
            <span class="chip">离线</span>
          </div>
          <p class="card-sub">请先打开游戏标签页（或按 F5 刷新游戏页），即可在此直接配置树果自动续吃与 Auto-up 选精灵。</p>
          <div class="btn-row mt-8">
            <button type="button" class="btn btn-sm btn-primary" data-action="refresh-pilot-config">🔄 连接游戏页</button>
            ${rt.tabFound ? `<button type="button" class="btn btn-sm" data-action="reload-game-tab">刷新游戏页重连</button>` : ""}
          </div>
        </div>
      `;
    }

    return `
      <div class="card ${active ? "card-teal" : ""} pilot-master-bar">
        <div class="card-title-row">
          <div class="pilot-bar-head-l">
            <span class="pilot-live-dot ${active ? "is-on" : ""}" aria-hidden="true"></span>
            <h2 class="card-title">挂机总调度 · ${active ? "运行中" : "已暂停"}</h2>
          </div>
          <div class="utility-group">
            ${active
              ? `<button type="button" class="btn btn-sm btn-danger" data-action="pilot-stop">⏹ 暂停全部</button>`
              : `<button type="button" class="btn btn-sm btn-teal" data-action="pilot-start">▶ 启动自动化</button>`}
            <button type="button" class="btn btn-sm" data-action="refresh-pilot-config" title="刷新实时状态">↻</button>
          </div>
        </div>
        <div class="pilot-bar-status">${escHtml(statusText)}</div>
        <div class="chip-row mt-6">
          <span class="chip ${sess.snacks > 0 ? "chip-teal" : ""} num">🍇 续吃 ${sess.snacks || 0}</span>
          <span class="chip ${sess.candies > 0 ? "chip-cobalt" : ""} num">🍬 用糖 ${sess.candies || 0}</span>
          <span class="chip num">⛏️ 派遣 ${sess.sent || 0} / 领回 ${sess.take || 0}</span>
        </div>
      </div>
    `;
  }

  function renderSnacksConsoleHtml(stateObj) {
    const st = stateObj || state;
    const pc = st.pilotConfig;
    const masterHtml = renderPilotMasterBarHtml(st);
    if (!pc) {
      return `${masterHtml}${st.pilotLoading ? `<div class="card muted-empty">正在读取游戏内树果与增益状态…</div>` : ""}`;
    }

    const cfg = pc.cfg || {};
    const rawSnacks = Array.isArray(pc.snacks) ? pc.snacks : [];
    const enhanced = Boolean(normalizeQolPrefs(st.qolPrefs).enhancedBerry);
    // Normalize displayed selection cleanly against live enhancedBerry toggle
    // (when enhancedBerry is turned OFF, only the last selected rare berry stays active in normal mode).
    const activeRareKey = !enhanced
      ? [...(Array.isArray(cfg.snackList) ? cfg.snackList : [])].reverse().find((k) => {
          const item = rawSnacks.find((b) => b.key === k);
          return item && item.family === "rare";
        }) || null
      : null;
    const snacks = rawSnacks.map((b) => {
      if (!enhanced && b.family === "rare" && b.selected && activeRareKey && b.key !== activeRareKey) {
        return Object.assign({}, b, { selected: false, ready: false });
      }
      return b;
    });
    const selectedList = snacks.filter((b) => b.selected);
    const faultItems = snacks.filter((b) => b.fault);
    const nowMs = pc.now || st.now || Date.now();

    const warnBanners = [];
    if (pc.snacksDisabledByOrder) {
      warnBanners.push(`
        <div class="addon-status-banner is-warn">
          <div class="addon-banner-title">⚠️ 首页优先排程已停用「冒险树果自动续吃」</div>
          <div class="card-sub">当前不会自动吃果，点击下方按钮立即恢复启用。</div>
          <div class="btn-row mt-6">
            <button type="button" class="btn btn-sm btn-teal" data-action="enable-snacks-order">恢复启用树果续吃</button>
          </div>
        </div>
      `);
    }
    if (faultItems.length > 0) {
      warnBanners.push(`
        <div class="addon-status-banner is-danger">
          <div class="addon-banner-title">⚠️ ${faultItems.map((x) => x.name).join("、")} 上次消耗回执不明已暂停</div>
          <div class="btn-row mt-6">
            <button type="button" class="btn btn-sm btn-gold" data-action="snack-clear-fault">核对完毕，清除异常重试</button>
          </div>
        </div>
      `);
    }
    if (cfg.snackOn && selectedList.length > 0 && !pc.active) {
      warnBanners.push(`
        <div class="addon-status-banner is-warn">
          <div class="addon-banner-title">树果自动续吃已勾选，但挂机总调度尚未启动</div>
          <div class="btn-row mt-6">
            <button type="button" class="btn btn-sm btn-teal" data-action="pilot-start">▶ 立即启动自动续吃</button>
          </div>
        </div>
      `);
    }

    const setupCard = `
      <div class="card ${cfg.snackOn && selectedList.length > 0 ? "card-teal" : ""}" id="snacksControlCard">
        <div class="card-title-row">
          <h2 class="card-title">🍇 冒险树果自动续吃</h2>
          <span class="chip ${cfg.snackOn && selectedList.length > 0 ? "chip-teal" : ""} num">已选 ${selectedList.length} 种</span>
        </div>
        ${warnBanners.join("")}
        <div class="toggle-row">
          <div class="toggle-info">
            <div class="toggle-title">自动续吃增益树果</div>
            <div class="toggle-desc">开启后会自动在冒险页消耗品栏补吃已选树果；达到留存量自动停吃，绝不购买。</div>
          </div>
          <label class="switch">
            <input type="checkbox" data-pilot-bool="snackOn" data-pilot-autostart="1" ${cfg.snackOn ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>
        <div class="toggle-row">
          <div class="toggle-info">
            <div class="toggle-title">未生效时也自动吃首颗</div>
            <div class="toggle-desc">关闭后需先手动吃一颗，助手仅接续同种树果。</div>
          </div>
          <label class="switch">
            <input type="checkbox" data-pilot-bool="snackFirst" ${cfg.snackFirst !== false ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>
        <div class="toggle-row">
          <div class="toggle-info">
            <div class="toggle-title">增强吃果模式</div>
            <div class="toggle-desc">允许同时多选稀有度树果自动匹配闪光目标，且余时 &lt; 7h 自动叠满 8h。</div>
          </div>
          <label class="switch">
            <input type="checkbox" data-qol-pref="enhancedBerry" ${enhanced ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>
        <div class="snack-settings-grid mt-8">
          <label class="guard-param-item">
            <span class="guard-param-label">续吃时机</span>
            <select class="qol-select" data-pilot-select="snackAhead">
              ${SNACK_AHEAD_OPTIONS.map(([val, lbl]) => `<option value="${val}" ${Number(cfg.snackAhead || 0) === val ? "selected" : ""}>${escHtml(lbl)}</option>`).join("")}
            </select>
          </label>
          <label class="guard-param-item">
            <span class="guard-param-label">本次总限额（0 = 不限）</span>
            <input type="number" class="guard-param-input" min="0" max="9999" step="1" data-pilot-num="snackMax" value="${Number(cfg.snackMax || 0)}">
          </label>
        </div>
        ${pc.snacksNext && pc.snacksNext.text ? `<div class="card-sub mt-6">当前判定：${escHtml(pc.snacksNext.text)}</div>` : ""}
      </div>
    `;

    // Group berries by family
    const grouped = new Map();
    for (const b of snacks) {
      if (!grouped.has(b.family)) grouped.set(b.family, { label: b.groupLabel || b.family, items: [] });
      grouped.get(b.family).items.push(b);
    }

    const groupsHtml = [...grouped.entries()].map(([fam, grp]) => {
      const multiNote = grp.items.length > 1
        ? (enhanced && fam === "rare" ? "增强模式可多选" : "同组单选")
        : "";
      const cards = grp.items.map((b) => {
        const iconUrl = resolveUgIconUrl(b.key, st);
        const leftMs = b.live && b.until > nowMs ? b.until - nowMs : 0;
        const leftText = leftMs > 0 ? `生效中 · 剩 ${formatUgDuration(leftMs)}` : "";
        const statusTone = b.fault
          ? "is-err"
          : (b.ready ? "is-ready" : (b.live ? "is-live" : (b.stock <= b.hold ? "is-low" : "")));
        const stateText = [leftText, (b.text && !(b.live && b.text === "效果生效中")) ? b.text : ""].filter(Boolean).join(" · ");
        return `
          <div class="snack-card ${b.selected ? "is-selected" : ""} ${statusTone}">
            <div class="snack-card-top">
              <label class="snack-check-area">
                <input type="checkbox" data-snack-toggle="${escHtml(b.key)}" ${b.selected ? "checked" : ""}>
                <span class="snack-icon-box"><img src="${escHtml(iconUrl)}" alt="" loading="lazy"></span>
                <span class="snack-info">
                  <span class="snack-name">${escHtml(b.name)}</span>
                  <span class="snack-effect">${escHtml(b.effect)}</span>
                </span>
              </label>
              <span class="chip ${b.stock > b.hold ? "chip-cobalt" : "chip-red"} num">剩 ${b.stock}</span>
            </div>
            <div class="snack-card-foot">
              <span class="snack-state-text">${escHtml(stateText || (b.selected ? "已加入续吃清单" : "点击勾选启用自动续吃"))}</span>
              <label class="snack-hold-label" title="库存低于或等于该数量时停止续吃">
                <span>留</span>
                <input type="number" class="snack-hold-input num" min="0" max="9999" step="1" data-snack-hold="${escHtml(b.key)}" value="${Number(b.hold || 0)}">
              </label>
            </div>
          </div>
        `;
      }).join("");
      return `
        <div class="card snack-group-card">
          <div class="card-title-row">
            <h3 class="card-title">${escHtml(grp.label)}</h3>
            ${multiNote ? `<span class="chip">${escHtml(multiNote)}</span>` : ""}
          </div>
          <div class="snack-grid">${cards}</div>
        </div>
      `;
    }).join("");

    return `${masterHtml}${setupCard}${groupsHtml}`;
  }

  function renderAutoUpConsoleHtml(stateObj) {
    const st = stateObj || state;
    const pc = st.pilotConfig;
    const masterHtml = renderPilotMasterBarHtml(st);
    if (!pc) {
      return `${masterHtml}${st.pilotLoading ? `<div class="card muted-empty">正在读取 Auto-up 队列与电脑精灵列表…</div>` : ""}`;
    }

    const cfg = pc.cfg || {};
    const upList = Array.isArray(cfg.upList) ? cfg.upList : [];
    const upLeads = Array.isArray(cfg.upLeads) ? cfg.upLeads : [];
    const upGoal = Math.max(1, Math.min(100, Math.floor(Number(cfg.upGoal) || 100)));
    const monByUid = new Map((pc.pcMons || []).map((m) => [m.uid, m]));
    const needXpCount = st.plan?.dex?.missing?.needXpEvo?.length ?? 0;
    const upPlan = pc.upPlan || null;
    const upTab = st.upPickerTab === "upLeads" ? "upLeads" : "upList";
    const candidates = filterAndSortUpPickerMons(pc, st);
    const availableCount = candidates.filter((x) => !x.reason).length;
    const displayLimit = Math.max(18, Number(st.upPickerLimit) || 24);
    const upListSet = new Set(upList.map((x) => String(x.uid)));
    const upLeadsSet = new Set(upLeads.map(String));

    // Preview box
    let previewHtml = "";
    if (upPlan) {
      if (upPlan.pending) {
        previewHtml = `<div class="addon-status-banner is-running mt-8"><div class="addon-banner-title">⏳ ${escHtml(upPlan.progress || "正在试算最佳练级阵容与章节…")}</div><div class="btn-row mt-6"><button type="button" class="btn btn-sm btn-danger" data-action="up-preview-cancel">停止试算</button></div></div>`;
      } else if (upPlan.reason && !upPlan.ok) {
        previewHtml = `<div class="addon-status-banner is-warn mt-8"><div class="addon-banner-title">${escHtml(upPlan.reason)}</div></div>`;
      } else if (upPlan.ok && Array.isArray(upPlan.party) && upPlan.party.length > 0) {
        const stopByUid = new Map((upPlan.rows || []).map((r) => [r.uid, r.stop]));
        const carrierSet = new Set(upPlan.carriers || []);
        const trainSet = new Set(upPlan.train || []);
        previewHtml = `
          <div class="up-preview-box mt-8">
            <div class="up-preview-head">
              <strong>🎯 ${escHtml(upPlan.travel ? upPlan.travel.chapter : "沿用当前路线")}</strong>
              <span class="chip chip-teal num">${carrierSet.size} 带练 · ${trainSet.size} 学员</span>
            </div>
            <div class="up-preview-party">
              ${upPlan.party.map((m) => {
                const roleTag = carrierSet.has(m.uid)
                  ? "带练"
                  : (trainSet.has(m.uid) ? `练至 ${stopByUid.get(m.uid) || upGoal} 级` : "补位");
                const buddyTag = cfg.upBuddy && upPlan.buddy === m.uid ? " · 伙伴" : "";
                return `
                  <div class="up-preview-mon">
                    ${renderMonAvatarHtml(m.id, { shiny: m.shiny, name: m.name, size: "sm", state: st })}
                    <div class="up-preview-mon-meta">
                      <span class="up-preview-mon-name">${m.shiny ? "★ " : ""}${escHtml(m.name)}</span>
                      <span class="up-preview-mon-sub num">Lv.${m.level} · ${escHtml(roleTag + buddyTag)}</span>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            ${Array.isArray(upPlan.paths) && upPlan.paths.length > 0 ? `
              <details class="compact-details mt-6" data-keep-open="up-paths">
                <summary>查看候选章节收益（${upPlan.paths.length} 章）</summary>
                <div class="up-paths-list">
                  ${upPlan.paths.map((p) => `
                    <div class="up-path-row">
                      <span>${escHtml(`${(p.ch ?? 0) + 1} · ${p.chapter || ""}`)}</span>
                      <span class="num">${p.ok ? `约 ${Math.round(p.perHour).toLocaleString()} XP/h` : escHtml(p.blocked || (p.loss ? "有战败" : "未入围"))}</span>
                    </div>
                  `).join("")}
                </div>
              </details>
            ` : ""}
          </div>
        `;
      }
    }

    const needStartBanner = cfg.up && upList.length > 0 && !pc.active
      ? `<div class="addon-status-banner is-warn mb-6"><div class="addon-banner-title">Auto-up 已开启，点击下方按钮立即启动挂机总调度</div><div class="btn-row mt-6"><button type="button" class="btn btn-sm btn-teal" data-action="pilot-start">▶ 立即启动自动练级</button></div></div>`
      : "";

    const controlCard = `
      <div class="card ${cfg.up ? "card-teal" : ""}" id="autoUpControlCard">
        <div class="card-title-row">
          <h2 class="card-title">⬆️ Auto-up 自动练级</h2>
          <span class="chip ${upList.length > 0 ? "chip-cobalt" : ""} num">队列 ${upList.length} · 主力 ${upLeads.length}/2</span>
        </div>
        ${needStartBanner}
        ${pc.upWhy && !pc.upWhy.startsWith("Auto-up") ? `<div class="addon-status-banner is-warn mb-6"><div class="card-sub">${escHtml(pc.upWhy)}</div></div>` : ""}
        <div class="toggle-row">
          <div class="toggle-info">
            <div class="toggle-title">启用 Auto-up 自动换队练级</div>
            <div class="toggle-desc">按下方队列自动上阵练级，达标自动轮换；可自选 1–2 名主力带练或自动选带练。</div>
          </div>
          <label class="switch">
            <input type="checkbox" data-pilot-bool="up" data-pilot-autostart="1" ${cfg.up ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>
        <div class="snack-settings-grid mt-8">
          <label class="guard-param-item">
            <span class="guard-param-label">默认目标等级 (1–100)</span>
            <input type="number" class="guard-param-input num" min="1" max="100" step="1" data-pilot-num="upGoal" value="${upGoal}">
          </label>
          <label class="guard-param-item">
            <span class="guard-param-label">练级路线</span>
            <select class="qol-select" data-pilot-select="upRoute">
              <option value="smart" ${cfg.upRoute === "smart" ? "selected" : ""}>智能比较最佳章节</option>
              <option value="current" ${cfg.upRoute === "current" ? "selected" : ""}>沿用当前冒险</option>
              <option value="fixed" ${cfg.upRoute === "fixed" ? "selected" : ""}>指定章节</option>
            </select>
          </label>
        </div>
        ${cfg.upRoute === "fixed" ? `
          <div class="mt-6">
            <select class="qol-select" style="width:100%;" data-pilot-select="upCh" aria-label="指定练级章节">
              <option value="-1">选择已开放章节…</option>
              ${(pc.chapters || []).map((c) => `<option value="${c.ch}" ${Number(cfg.upCh) === c.ch ? "selected" : ""}>${escHtml(c.name)}</option>`).join("")}
            </select>
          </div>
        ` : ""}
        <div class="btn-row mt-8">
          <button type="button" class="btn btn-sm btn-primary" data-action="up-preview-run" ${upPlan?.pending || !upList.length ? "disabled" : ""}>${upPlan?.pending ? "⏳ 试算中…" : "🎯 试算阵容与路线"}</button>
          ${needXpCount > 0 ? `<button type="button" class="btn btn-sm btn-teal" data-action="push-autoup" data-push-scope="all">📥 推入图鉴待进化 (${needXpCount})</button>` : ""}
          ${upList.length > 0 ? `<button type="button" class="btn btn-sm" data-action="up-sync-goal">同步目标至全队</button>` : ""}
          ${upList.length > 0 ? `<button type="button" class="btn btn-sm" data-action="up-clean-done">移出已达标</button>` : ""}
        </div>
        ${previewHtml}
      </div>
    `;

    // Card 1: Current Adventure Party quick-assign
    const partyCard = Array.isArray(pc.party) && pc.party.length > 0 ? `
      <div class="card" id="autoUpPartyCard">
        <div class="card-title-row">
          <h3 class="card-title">当前冒险队快捷指定</h3>
          <span class="chip num">主力 ${upLeads.length}/2</span>
        </div>
        <div class="up-party-grid">
          ${pc.party.map((m) => {
            const isLead = upLeadsSet.has(m.uid);
            const isTrain = upListSet.has(m.uid);
            const leadDisabled = !isLead && upLeads.length >= 2;
            const trainDisabled = !isTrain && m.level >= upGoal;
            return `
              <div class="up-party-cell ${isLead ? "is-lead" : (isTrain ? "is-train" : "")}">
                ${renderMonAvatarHtml(m.id, { shiny: m.shiny, name: m.name, size: "sm", state: st })}
                <div class="up-party-meta">
                  <div class="up-party-name">${m.shiny ? "★ " : ""}${escHtml(m.name)}</div>
                  <div class="up-party-sub num">Lv.${m.level}${m.rank > 0 ? ` · R${m.rank}` : ""}</div>
                </div>
                <div class="up-party-ops">
                  <button type="button" class="card-action-btn ${isLead ? "is-pinned" : ""}" data-up-role="upLeads" data-uid="${escHtml(m.uid)}" ${leadDisabled || m.missing ? "disabled" : ""}>${isLead ? "主力×" : "主力"}</button>
                  <button type="button" class="card-action-btn ${isTrain ? "is-pinned" : ""}" data-up-role="upList" data-uid="${escHtml(m.uid)}" ${trainDisabled || m.missing ? "disabled" : ""}>${isTrain ? "练级×" : "练级"}</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    ` : "";

    // Card 2: Selected Queue / Leads Editor
    const activeItems = upTab === "upLeads"
      ? upLeads.map((uid) => ({ uid, goal: null }))
      : upList;
    const queueListHtml = activeItems.length === 0
      ? `<div class="muted-empty">当前「${upTab === "upLeads" ? "带练主力" : "练级队列"}」为空，请直接在下方精灵列表中点 <strong>＋ 加入</strong>。</div>`
      : `<div class="up-queue-list">${activeItems.map((entry, idx) => {
          const m = monByUid.get(entry.uid);
          const mName = m ? `${m.shiny ? "★ " : ""}${m.name}` : `UID ${entry.uid.slice(0, 8)}`;
          const mSub = m ? `Lv.${m.level}${m.rank > 0 ? ` · R${m.rank}` : ""} · ${m.status}` : "暂不在盒子中";
          return `
            <div class="up-queue-row">
              <span class="pc-rank-badge is-gold num">#${idx + 1}</span>
              ${renderMonAvatarHtml(m ? m.id : 0, { shiny: m?.shiny, name: mName, size: "sm", state: st })}
              <div class="up-queue-meta">
                <div class="up-queue-name">${escHtml(mName)}</div>
                <div class="up-queue-sub num">${escHtml(mSub)}</div>
              </div>
              <div class="up-queue-ops">
                ${upTab === "upList" ? `<input type="number" class="up-goal-input num" min="1" max="100" step="1" title="单只目标等级" aria-label="目标等级" data-up-item-goal="${escHtml(entry.uid)}" value="${Number(entry.goal || upGoal)}">` : ""}
                <button type="button" class="pc-move-btn" data-up-move="-1" data-up-key="${upTab}" data-uid="${escHtml(entry.uid)}" title="上移" ${idx === 0 ? "disabled" : ""}>▲</button>
                <button type="button" class="pc-move-btn" data-up-move="1" data-up-key="${upTab}" data-uid="${escHtml(entry.uid)}" title="下移" ${idx + 1 >= activeItems.length ? "disabled" : ""}>▼</button>
                <button type="button" class="pc-move-btn is-remove" data-up-remove="${upTab}" data-uid="${escHtml(entry.uid)}" title="移出">✕</button>
              </div>
            </div>
          `;
        }).join("")}</div>`;

    const queueCollapsed = Boolean(st.upQueueCollapsed);
    const queueCard = `
      <div class="card" id="autoUpQueueCard">
        <div class="card-title-row">
          <div class="filter-bar" style="margin:0;">
            <button type="button" class="filter-pill filter-pill-sm ${upTab === "upList" ? "active" : ""}" data-up-tab="upList">
              <span>练级队列</span><span class="count">${upList.length}</span>
            </button>
            <button type="button" class="filter-pill filter-pill-sm ${upTab === "upLeads" ? "active" : ""}" data-up-tab="upLeads">
              <span>带练主力</span><span class="count">${upLeads.length}/2</span>
            </button>
          </div>
          <div class="utility-group">
            ${activeItems.length > 0 ? `<button type="button" class="card-action-btn" data-action="up-toggle-queue-collapse">${queueCollapsed ? "展开" : "收起"}</button>` : ""}
            ${activeItems.length > 0 ? `<button type="button" class="card-action-btn" data-action="up-clear-tab">清空</button>` : ""}
          </div>
        </div>
        <p class="card-sub mt-4">${upTab === "upLeads" ? "指定 1 名主力可带 5 名学员，2 名主力可带 4 名；不指定则自动挑带练。" : "右侧数字可单独设定每只的目标等级，达标或触及当前徽章等级上限后自动轮换（队列超 4 只时自动滚动，不顶跑下方列表）。"}</p>
        ${queueCollapsed ? "" : `<div class="mt-6">${queueListHtml}</div>`}
      </div>
    `;

    // Card 3: Visual Pokémon Picker (Search + Filter Pills + Sort + Sprite Cards!)
    const pickerRows = candidates.slice(0, displayLimit);
    const pickerCard = `
      <div class="card" id="autoUpPickerCard">
        <div class="card-title-row">
          <h3 class="card-title">选择精灵加入「${upTab === "upLeads" ? "带练主力" : "练级队列"}」</h3>
          <span class="chip chip-teal num">可选 ${availableCount}</span>
        </div>
        <input
          type="search"
          class="search-input mt-6"
          id="upPickerSearchInput"
          placeholder="搜索精灵名、#编号、属性（如 火 / 龙）…"
          value="${escHtml(st.upPickerQuery || "")}"
        >
        <div class="filter-bar mt-6" role="group" aria-label="精灵筛选">
          ${UP_PICKER_FILTERS.map((f) => `
            <button type="button" class="filter-pill filter-pill-sm ${(st.upPickerFilter || "train") === f.key ? "active" : ""}" data-up-filter="${f.key}">
              <span>${escHtml(f.label)}</span>
            </button>
          `).join("")}
        </div>
        <div class="qol-inline-row mt-6">
          <select id="upPickerOrderSelect" class="qol-select" style="flex:1;" aria-label="精灵排序">
            ${UP_PICKER_ORDERS.map((o) => `<option value="${o.key}" ${(st.upPickerOrder || "auto") === o.key ? "selected" : ""}>排序：${escHtml(o.label)}</option>`).join("")}
          </select>
          ${upTab === "upList" ? `<button type="button" class="btn btn-sm btn-teal" data-action="up-add-top5" ${availableCount === 0 ? "disabled" : ""}>＋ 加前 5 名</button>` : ""}
        </div>
        ${pickerRows.length === 0
          ? `<div class="muted-empty mt-8">当前筛选条件下没有可选精灵，可切换上方筛选或清空搜索词。</div>`
          : `<div class="up-picker-list mt-8">${pickerRows.map(({ mon, reason }) => `
              <div class="up-picker-row ${reason ? "is-blocked" : ""}">
                ${renderMonAvatarHtml(mon.id, { shiny: mon.shiny, name: mon.name, size: "sm", state: st })}
                <div class="up-picker-meta">
                  <div class="up-picker-name">
                    <span>${mon.shiny ? "★ " : ""}${escHtml(mon.name)}</span>
                    <span class="dex-id num">#${mon.num || mon.id}</span>
                    ${mon.rank > 0 ? `<span class="chip chip-gold num">R${mon.rank}</span>` : ""}
                  </div>
                  <div class="up-picker-sub num">Lv.${mon.level} · 种族 ${mon.bst || 0} · ${escHtml(mon.status)}</div>
                </div>
                ${reason
                  ? `<span class="chip">${escHtml(reason)}</span>`
                  : `<button type="button" class="btn btn-sm ${upTab === "upLeads" ? "btn-gold" : "btn-teal"}" data-up-add="${upTab}" data-uid="${escHtml(mon.uid)}">${upTab === "upLeads" ? "★ 主力" : "＋ 练级"}</button>`}
              </div>
            `).join("")}</div>`}
        ${candidates.length > displayLimit ? `
          <div class="btn-row mt-8">
            <button type="button" class="btn btn-sm" data-action="up-picker-more">再显示 30 只（剩余 ${candidates.length - displayLimit} 只）</button>
          </div>
        ` : ""}
      </div>
    `;

    const upBackupBannerCard = pc.upBackup ? (() => {
      const bTeam = Array.isArray(pc.upBackup.team) ? pc.upBackup.team : [];
      const bMissing = bTeam.filter((x) => x && x.missing).length;
      return `
        <div class="card" id="autoUpBackupWrapCard">
          <div class="snap-mgr-card" id="autoUpBackupCard" style="margin-top:0;">
            <div class="snap-mgr-head">
              <span class="snap-mgr-title">📸 练级原队快照 · ${escHtml(pc.upBackup.chapterName || "未记录章节")}</span>
              <span class="chip ${bMissing > 0 ? "chip-red" : "chip-gold"} num">${bTeam.length} 只${bMissing > 0 ? ` · ${bMissing} 离队` : ""}</span>
            </div>
            <div class="snap-member-chips">
              ${bTeam.map((x) => `<span class="snap-member-chip ${x.missing ? "is-missing" : ""}" title="${escHtml(x.missing ? (x.awayReason || "暂不在电脑中") : `${x.name} Lv.${x.level || "?"}`)}"><span>${x.shiny ? "★ " : ""}${escHtml(x.name || x.uid)}</span>${x.missing ? `<small>不在电脑</small>` : (x.level ? `<small class="num">Lv.${x.level}</small>` : "")}</span>`).join("")}
            </div>
            ${bMissing > 0 ? `<div class="snap-missing-warn">⚠️ 有 ${bMissing} 只快照队员暂不在电脑中，可点「设为当前队/章」解锁更新。</div>` : ""}
            <div class="btn-row">
              <button type="button" class="btn btn-sm btn-teal" data-action="up-update-backup">🔄 设为当前队/章</button>
              <button type="button" class="btn btn-sm btn-gold" data-action="up-toggle-restore">${cfg.upRestore ? "取消还原安排" : "↩️ 还原原队与伙伴"}</button>
              <button type="button" class="btn btn-sm" data-action="up-clear-backup">🗑 清除</button>
            </div>
          </div>
        </div>
      `;
    })() : "";

    // Card 4: Advanced Settings (Buddy, Candy, Restore)
    const advCard = `
      <div class="card">
        <details class="compact-details" data-keep-open="up-adv">
          <summary>进阶设置（伙伴 · 练级用糖 · 完成后还原）</summary>
          <div class="mt-8">
            <div class="toggle-row">
              <div class="toggle-info">
                <div class="toggle-title">将未达标成员设为伙伴</div>
                <div class="toggle-desc">换伙伴会重置游戏内的伙伴击倒计数。</div>
              </div>
              <label class="switch"><input type="checkbox" data-pilot-bool="upBuddy" ${cfg.upBuddy ? "checked" : ""}><span class="slider"></span></label>
            </div>
            <div class="toggle-row">
              <div class="toggle-info">
                <div class="toggle-title">等待等级上限提高</div>
                <div class="toggle-desc">全队触及当前徽章上限时保持待机，拿到新徽章后自动复查。</div>
              </div>
              <label class="switch"><input type="checkbox" data-pilot-bool="upWait73" ${cfg.upWait73 ? "checked" : ""}><span class="slider"></span></label>
            </div>
            <div class="toggle-row">
              <div class="toggle-info">
                <div class="toggle-title">允许使用现有经验糖果</div>
                <div class="toggle-desc">默认关闭；仅喂给本批学员，绝不购买。</div>
              </div>
              <label class="switch"><input type="checkbox" data-pilot-bool="upBag" ${cfg.upBag ? "checked" : ""}><span class="slider"></span></label>
            </div>
            <div class="toggle-row">
              <div class="toggle-info">
                <div class="toggle-title">允许使用神奇糖果</div>
                <div class="toggle-desc">与经验糖共享本次限额（默认 95 级起用）。</div>
              </div>
              <label class="switch"><input type="checkbox" data-pilot-bool="upRare" ${cfg.upRare ? "checked" : ""}><span class="slider"></span></label>
            </div>
            ${cfg.upBag || cfg.upRare ? `
              <div class="snack-settings-grid mt-6">
                <label class="guard-param-item"><span class="guard-param-label">用糖总限额</span><input type="number" class="guard-param-input num" min="0" max="999" data-pilot-num="upLimit" value="${Number.isFinite(Number(cfg.upLimit)) ? Math.max(0, Math.floor(Number(cfg.upLimit))) : 10}"></label>
                ${cfg.upBag ? `<label class="guard-param-item"><span class="guard-param-label">经验糖留存</span><input type="number" class="guard-param-input num" min="0" max="9999" data-pilot-num="upKeep" value="${Number.isFinite(Number(cfg.upKeep)) ? Math.max(0, Math.floor(Number(cfg.upKeep))) : 1}"></label>` : ""}
                ${cfg.upRare ? `<label class="guard-param-item"><span class="guard-param-label">神奇糖起用等级</span><input type="number" class="guard-param-input num" min="1" max="100" data-pilot-num="upRareFrom" value="${Number.isFinite(Number(cfg.upRareFrom)) ? Math.max(1, Math.min(100, Math.floor(Number(cfg.upRareFrom)))) : 95}"></label>` : ""}
                ${cfg.upRare ? `<label class="guard-param-item"><span class="guard-param-label">神奇糖留存</span><input type="number" class="guard-param-input num" min="0" max="9999" data-pilot-num="upRareKeep" value="${Number.isFinite(Number(cfg.upRareKeep)) ? Math.max(0, Math.floor(Number(cfg.upRareKeep))) : 3}"></label>` : ""}
              </div>
            ` : ""}
            <div class="toggle-row mt-6">
              <div class="toggle-info"><div class="toggle-title">队列完成后恢复原冒险队</div></div>
              <label class="switch"><input type="checkbox" data-pilot-bool="upBack" ${cfg.upBack !== false ? "checked" : ""}><span class="slider"></span></label>
            </div>
            <div class="toggle-row">
              <div class="toggle-info"><div class="toggle-title">队列完成后恢复原伙伴</div></div>
              <label class="switch"><input type="checkbox" data-pilot-bool="upBuddyBack" ${cfg.upBuddyBack !== false ? "checked" : ""}><span class="slider"></span></label>
            </div>
            <div class="toggle-row">
              <div class="toggle-info"><div class="toggle-title">队列完成后回到原章节</div></div>
              <label class="switch"><input type="checkbox" data-pilot-bool="upMapBack" ${cfg.upMapBack ? "checked" : ""}><span class="slider"></span></label>
            </div>
            ${!pc.upBackup ? `
              <div class="snap-mgr-card is-empty mt-8" id="autoUpBackupCard">
                <div class="snap-mgr-head">
                  <span class="snap-mgr-title">📸 练级原队快照（未记录）</span>
                  <button type="button" class="btn btn-sm" data-action="up-update-backup">记录当前队/章</button>
                </div>
              </div>
            ` : ""}
          </div>
        </details>
      </div>
    `;

    return `${masterHtml}${controlCard}${upBackupBannerCard}${partyCard}${queueCard}${pickerCard}${advCard}`;
  }

  function renderLiteAutoStatusCardHtml(stateObj) {
    const st = stateObj || state;
    const friends = st.friendsSummary && typeof st.friendsSummary === "object" ? st.friendsSummary : null;
    const friendCount = Number(friends?.count ?? friends?.total ?? (Array.isArray(friends?.list) ? friends.list.length : 0)) || 0;
    const lendReady = Number(friends?.lendableCount ?? friends?.vRankCount ?? friendCount) || 0;
    const needXpCount = st.plan?.dex?.missing?.needXpEvo?.length ?? 0;
    const rt = st.addonRuntime || defaultAddonRuntime();
    const pSum = rt.pilotSummary || null;
    const pc = st.pilotConfig || null;
    const isConnected = Boolean(rt.connected || pc);
    const snackOn = Boolean(pc ? pc.cfg?.snackOn : pSum?.snackOn);
    const snackCount = Number(pc ? (pc.cfg?.snackList?.length || 0) : (pSum?.snackCount || 0));
    const upOn = Boolean(pc ? pc.cfg?.up : pSum?.upOn);
    const upCount = Number(pc ? (pc.cfg?.upList?.length || 0) : (pSum?.upListCount ?? rt.autoUpCount ?? 0));
    const pilotActive = Boolean(pc ? pc.active : (pSum?.active ?? rt.pilotActive));

    return `
      <div class="card card-cobalt" id="liteAutoStatusCard">
        <div class="card-title-row">
          <h2 class="card-title">树果续吃 · Auto-up · 地下助战</h2>
          <span class="chip ${pilotActive ? "chip-teal" : (isConnected ? "chip-cobalt" : "")}">${pilotActive ? "调度运行中" : (isConnected ? "已连接" : "未连接")}</span>
        </div>
        <div class="chip-row mt-6">
          <span class="chip ${snackOn && snackCount > 0 ? "chip-teal" : ""} num">🍇 树果续吃 ${snackOn && snackCount > 0 ? `开·${snackCount}种` : `已选 ${snackCount}`}</span>
          <span class="chip ${upOn && upCount > 0 ? "chip-teal" : "chip-cobalt"} num">⬆️ Auto-up ${upCount} 只</span>
          <span class="chip ${friendCount > 0 ? "chip-teal" : ""} num">好友助战 ${friendCount > 0 ? `${lendReady} 只` : "待同步"}</span>
        </div>
        <div class="btn-row mt-8">
          <button type="button" class="btn btn-sm btn-teal" data-autofarm-sub="snacks">🍇 配置树果续吃</button>
          <button type="button" class="btn btn-sm btn-primary" data-autofarm-sub="autoup">⬆️ Auto-up 选精灵</button>
          <button type="button" class="btn btn-sm btn-gold" data-autofarm-sub="ugauto">⛏️ 地下全自动</button>
          ${needXpCount > 0 ? `<button type="button" class="btn btn-sm" data-action="push-autoup">推入待进化 (${needXpCount})</button>` : ""}
        </div>
      </div>
    `;
  }

  function renderAutoFarmTabHtml(stateObj) {
    const st = stateObj || state;
    const sub = ["pinned", "snacks", "autoup", "ugauto"].includes(st.autofarmSubTab) ? st.autofarmSubTab : "pinned";
    const rt = st.addonRuntime || defaultAddonRuntime();
    const pSum = rt.pilotSummary || null;
    const pc = st.pilotConfig || null;
    const summary = summarizePinnedQueueClient(st);
    const snackOn = Boolean(pc ? pc.cfg?.snackOn : pSum?.snackOn);
    const snackCnt = Number(pc ? (pc.cfg?.snackList?.length || 0) : (pSum?.snackCount || 0));
    const upOn = Boolean(pc ? pc.cfg?.up : pSum?.upOn);
    const upCnt = Number(pc ? (pc.cfg?.upList?.length || 0) : (pSum?.upListCount ?? rt.autoUpCount ?? 0));
    const ugRunning = Boolean(pc?.ugAuto ? pc.ugAuto.running : pSum?.ugRunning);
    const ugEnabled = Boolean(pc?.ugAuto ? (pc.ugAuto.take || pc.ugAuto.send) : (pSum?.take || pSum?.send));

    const subBar = `
      <div class="autofarm-subbar" role="tablist" aria-label="自动挂机功能分区">
        <button type="button" class="autofarm-subpill ${sub === "pinned" ? "active" : ""}" role="tab" aria-selected="${sub === "pinned"}" data-autofarm-sub="pinned">
          <span>⭐ 置顶队列</span>
          ${summary.incompleteFarmable > 0 ? `<span class="count num">${summary.incompleteFarmable}</span>` : ""}
        </button>
        <button type="button" class="autofarm-subpill ${sub === "snacks" ? "active" : ""}" role="tab" aria-selected="${sub === "snacks"}" data-autofarm-sub="snacks">
          <span>🍇 树果续吃</span>
          ${snackCnt > 0 ? `<span class="count ${snackOn ? "is-live" : ""} num">${snackCnt}</span>` : ""}
        </button>
        <button type="button" class="autofarm-subpill ${sub === "autoup" ? "active" : ""}" role="tab" aria-selected="${sub === "autoup"}" data-autofarm-sub="autoup">
          <span>⬆️ Auto-up</span>
          ${upCnt > 0 ? `<span class="count ${upOn ? "is-live" : ""} num">${upCnt}</span>` : ""}
        </button>
        <button type="button" class="autofarm-subpill ${sub === "ugauto" ? "active" : ""}" role="tab" aria-selected="${sub === "ugauto"}" data-autofarm-sub="ugauto">
          <span>⛏️ 地下全自动</span>
          ${ugRunning ? `<span class="count is-live">开</span>` : (ugEnabled ? `<span class="count">待</span>` : "")}
        </button>
      </div>
    `;

    let bodyHtml = "";
    if (sub === "snacks") {
      bodyHtml = renderSnacksConsoleHtml(st);
    } else if (sub === "autoup") {
      bodyHtml = renderAutoUpConsoleHtml(st);
    } else if (sub === "ugauto") {
      bodyHtml = renderUndergroundAutoCardHtml(st, { inAutofarm: true });
    } else {
      bodyHtml = `${renderLiteAutoStatusCardHtml(st)}${renderAddonControlCardHtml(st)}`;
    }

    return `<div class="section-stack">${subBar}${bodyHtml}</div>`;
  }

  function sortPriorityTasksForDisplay(tasks) {
    return (Array.isArray(tasks) ? tasks : []).slice().sort((a, b) => {
      if (Boolean(a.ignored) !== Boolean(b.ignored)) return a.ignored ? 1 : -1;
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (a.pinned && b.pinned) {
        const ar = Number.isInteger(a.pinRank) && a.pinRank >= 0 ? a.pinRank : 999999;
        const br = Number.isInteger(b.pinRank) && b.pinRank >= 0 ? b.pinRank : 999999;
        if (ar !== br) return ar - br;
      }
      const aPickup = a.kind === "mega_wait_pickup" ? 1 : 0;
      const bPickup = b.kind === "mega_wait_pickup" ? 1 : 0;
      if (aPickup !== bPickup) return bPickup - aPickup;
      return 0;
    });
  }

  function renderLineupBanDiffCardHtml(state) {
    const validPreviewMode = LINEUP_PREVIEW_MODES.some((m) => m.key === state.lineupPreviewMode)
      ? state.lineupPreviewMode
      : "legend";
    const previewMode = validPreviewMode;
    const preview = state.lastLineupPreview || null;
    const activeModeMeta = LINEUP_PREVIEW_MODES.find((m) => m.key === previewMode) || LINEUP_PREVIEW_MODES[0];
    const modeOptions = LINEUP_PREVIEW_MODES.map((m) => `
      <option value="${escHtml(m.key)}" ${previewMode === m.key ? "selected" : ""}>${escHtml(m.label)}</option>
    `).join("");

    // Context-specific target controls so PCG_SOLVE_BATTLE_TEAM receives real bossId / theme / reg / tier
    const targetControls = [];
    if (previewMode === "legend" || previewMode === "megaraid" || previewMode === "megachapter" || previewMode === "shiny_raid" || previewMode === "bloc") {
      const bossOpts = getLineupPreviewBossOptions(previewMode, state.save);
      const curBossVal = previewMode === "megaraid"
        ? Number(state.lineupPreviewMegaRaidId) || Number(state.save && state.save.megaRaid && state.save.megaRaid.pick) || (bossOpts[0] && bossOpts[0].id) || 71501
        : previewMode === "megachapter"
          ? Number(state.lineupPreviewMegaChapterId) || (bossOpts[0] && bossOpts[0].id) || 70801
          : previewMode === "shiny_raid"
            ? Number(state.lineupPreviewShinyRaidBossId) || 150
            : previewMode === "bloc"
              ? (state.lineupPreviewBlocBossId ? Number(state.lineupPreviewBlocBossId) : "")
              : (Number(state.lineupPreviewBossId) || 150);
      targetControls.push(`
        <select id="lineupPreviewBoss" class="qol-select" aria-label="选择目标首领" style="flex:1;min-width:140px;">
          ${bossOpts.map((o) => `<option value="${escHtml(String(o.id))}" ${String(o.id) === String(curBossVal) ? "selected" : ""}>${escHtml(o.label)}</option>`).join("")}
        </select>
      `);
    }
    if (previewMode === "league") {
      const curReg = LINEUP_PREVIEW_REGIONS.some((r) => r.key === state.lineupPreviewReg) ? state.lineupPreviewReg : "kanto";
      targetControls.push(`
        <select id="lineupPreviewReg" class="qol-select" aria-label="选择联盟地区" style="flex:1;min-width:110px;">
          ${LINEUP_PREVIEW_REGIONS.map((r) => `<option value="${escHtml(r.key)}" ${curReg === r.key ? "selected" : ""}>${escHtml(r.label)}联盟</option>`).join("")}
        </select>
      `);
    }
    if (previewMode === "legend" || previewMode === "megaraid" || previewMode === "league") {
      const allowedTiers = previewMode === "megaraid"
        ? LINEUP_PREVIEW_TIERS.filter((t) => t.value >= 0 && t.value <= 6)
        : previewMode === "league"
          ? LINEUP_PREVIEW_TIERS.filter((t) => t.value >= 0 && t.value <= 5).map((t) => (t.value === 0 ? { value: 0, label: "普通联盟" } : t))
          : LINEUP_PREVIEW_TIERS;
      const rawTier = Number.isFinite(Number(state.lineupPreviewTier)) ? Math.floor(Number(state.lineupPreviewTier)) : 5;
      const curTier = allowedTiers.some((t) => t.value === rawTier) ? rawTier : allowedTiers[allowedTiers.length - 1].value;
      targetControls.push(`
        <select id="lineupPreviewTier" class="qol-select" aria-label="选择挑战等阶" style="width:auto;min-width:105px;">
          ${allowedTiers.map((t) => `<option value="${t.value}" ${curTier === t.value ? "selected" : ""}>${escHtml(t.label)}</option>`).join("")}
        </select>
      `);
    }
    if (previewMode === "underground") {
      const curTheme = resolveDefaultUndergroundPreviewTheme(state);
      targetControls.push(`
        <select id="lineupPreviewTheme" class="qol-select" aria-label="选择地下洞窟主题" style="flex:1;min-width:150px;">
          ${LINEUP_PREVIEW_THEMES.map((t) => `<option value="${escHtml(t.key)}" ${curTheme === t.key ? "selected" : ""}>${escHtml(t.label)}</option>`).join("")}
        </select>
      `);
    }
    if (previewMode === "wb") {
      const curWb = LINEUP_PREVIEW_WB_SUBMODES.some((w) => w.key === state.lineupPreviewWbMode)
        ? state.lineupPreviewWbMode
        : "wb_capture";
      targetControls.push(`
        <select id="lineupPreviewWbMode" class="qol-select" aria-label="选择世界首领子模式" style="flex:1;min-width:150px;">
          ${LINEUP_PREVIEW_WB_SUBMODES.map((w) => `<option value="${escHtml(w.key)}" ${curWb === w.key ? "selected" : ""}>${escHtml(w.label)}</option>`).join("")}
        </select>
      `);
    }

    const targetRowHtml = targetControls.length > 0
      ? `<div class="qol-inline-row">${targetControls.join("")}</div>`
      : "";

    let bodyHtml = `<p class="card-sub mt-6">选择模式与具体目标后点击预览推荐阵容与禁招差异。</p>`;
    if (preview) {
      if (!preview.ok) {
        bodyHtml = `<div class="muted-empty">${escHtml(preview.error || "求解失败，请先同步存档")}</div>`;
      } else {
        const slots = Array.isArray(preview.slots) ? preview.slots : [];
        const banDiffs = Array.isArray(preview.statusBanDiff)
          ? preview.statusBanDiff
          : (Array.isArray(preview.bannedMoves) ? preview.bannedMoves : (Array.isArray(preview.diff) ? preview.diff : []));
        const targetChipHtml = preview._targetLabel
          ? `<div class="chip-row mt-6"><span class="chip">${escHtml(preview._targetLabel)}</span></div>`
          : "";
        const slotsHtml = slots.length > 0
          ? `<div class="chip-row mt-6">${slots.map((s, i) => `<span class="chip chip-cobalt num">#${i + 1} ${s.shiny ? "★ " : ""}${escHtml(s.name || s.speciesName || s.uid || "精灵")}</span>`).join("")}</div>`
          : "";
        const diffHtml = banDiffs.length > 0
          ? `<div class="ban-diff-list">${banDiffs.map((d) => {
              if (typeof d === "string") {
                return `
                  <div class="ban-diff-item">
                    <div class="ban-diff-head">${escHtml(d)}</div>
                  </div>
                `;
              }
              const title = d.nameZh || d.monName || d.name || d.uid || "队伍成员";
              const toBan = formatBanMoveList(d.toBan);
              const toUnban = formatBanMoveList(d.toUnban);
              const toUnbanDamaging = formatBanMoveList(d.toUnbanDamaging);
              const toBanDamagingBloc = formatBanMoveList(d.toBanDamagingBloc);
              const hasStructuredDiff = Boolean(toBan || toUnban || toUnbanDamaging || toBanDamagingBloc);
              const legacyBanned = !hasStructuredDiff ? (formatBanMoveList(d.banned) || d.move || d.reason || "") : "";
              const legacyKept = !hasStructuredDiff ? formatBanMoveList(d.kept) : "";
              return `
                <div class="ban-diff-item">
                  <div class="ban-diff-head">${escHtml(title)}</div>
                  ${toBan ? `<div class="card-sub">🚫 需禁用变化技：${escHtml(toBan)}</div>` : ""}
                  ${toUnban ? `<div class="card-sub">✅ 需解禁变化技：${escHtml(toUnban)}</div>` : ""}
                  ${toUnbanDamaging ? `<div class="card-sub">⚔️ 需解禁攻击技：${escHtml(toUnbanDamaging)}</div>` : ""}
                  ${toBanDamagingBloc ? `<div class="card-sub">🧊 方块需禁攻击技：${escHtml(toBanDamagingBloc)}</div>` : ""}
                  ${legacyBanned ? `<div class="card-sub">禁用招式：${escHtml(legacyBanned)}</div>` : ""}
                  ${legacyKept ? `<div class="card-sub">保留招式：${escHtml(legacyKept)}</div>` : ""}
                </div>
              `;
            }).join("")}</div>`
          : `<div class="chip-row mt-6"><span class="chip chip-teal">当前推荐阵容无禁招冲突（与存档一致）</span></div>`;
        bodyHtml = `
          ${targetChipHtml}
          ${preview.summary ? `<p class="card-sub mt-6">${escHtml(preview.summary)}</p>` : ""}
          ${slotsHtml}
          ${diffHtml}
        `;
      }
    }

    return `
      <div class="card" id="lineupBanDiffCard">
        <div class="card-title-row">
          <h2 class="card-title">变化技禁招 Diff 预览</h2>
        </div>
        <div class="qol-inline-row lineup-mode-row">
          <select id="lineupPreviewMode" class="qol-select" aria-label="选择配队预览模式" style="flex:1 1 220px;min-width:0;">
            ${modeOptions}
          </select>
          <button type="button" class="btn btn-sm btn-primary" data-action="preview-lineup-diff">求解 &amp; 预览禁招</button>
        </div>
        ${activeModeMeta?.desc ? `<div class="card-sub mt-4">${escHtml(activeModeMeta.label)} · ${escHtml(activeModeMeta.desc)}</div>` : ""}
        ${targetRowHtml}
        ${bodyHtml}
      </div>
    `;
  }

  function renderAutoLineupTabHtml(state) {
    return `
      <div class="section-stack">
        ${renderAutoLineupCardHtml(state)}
        ${renderLineupBanDiffCardHtml(state)}
      </div>
    `;
  }

  function normalizeBackupList(raw) {
    if (!raw) return [];
    const arr = Array.isArray(raw)
      ? raw
      : (typeof raw === "object" ? Object.entries(raw).map(([k, v]) => Object.assign({ key: k }, v || {})) : []);
    return arr
      .filter((item) => item && typeof item === "object")
      .map((item, idx) => {
        const key = String(item.key || item.id || item.slotKey || item.accountKey || `slot-${idx}`);
        const metrics = item.metrics && typeof item.metrics === "object" ? item.metrics : item;
        return {
          key,
          trainerName: String(item.trainerName || item.name || item.who || key),
          shortId: String(item.shortId || item.trainerId || ""),
          savedAt: Number(item.savedAt || item.updatedAt || item.at || 0) || 0,
          dexCount: Number(metrics.dexCount ?? metrics.dex ?? 0) || 0,
          shinyDexCount: Number(metrics.shinyDexCount ?? metrics.shiny ?? 0) || 0,
          badges: Number(metrics.badges ?? 0) || 0,
          battles: Number(metrics.battles ?? 0) || 0,
          megaCount: Number(metrics.megaCount ?? metrics.megas ?? 0) || 0,
          saveRaw: typeof item.rawJson === "string" ? item.rawJson : typeof item.saveRaw === "string" ? item.saveRaw : (typeof item.raw === "string" ? item.raw : (typeof item.json === "string" ? item.json : ""))
        };
      })
      .sort((a, b) => b.savedAt - a.savedAt);
  }

  function renderToolsTabHtml(state) {
    const qol = normalizeQolPrefs(state.qolPrefs);
    const backups = normalizeBackupList(state.backups);
    const hasSave = Boolean(state.live && state.live.saveRaw);

    const backupRowsHtml = backups.length === 0
      ? `<div class="muted-empty">暂无备份，运行游戏页后自动生成。</div>`
      : `<div class="backup-list">${backups.map((b) => `
          <div class="backup-slot-item">
            <div class="backup-slot-info">
              <div class="backup-slot-title">
                <span>${escHtml(b.trainerName)}</span>
                ${b.shortId ? `<span class="chip num">#${escHtml(b.shortId)}</span>` : ""}
                ${b.savedAt ? `<span class="card-sub">${escHtml(formatRelTime(b.savedAt, state.now))}</span>` : ""}
              </div>
              <div class="backup-slot-meta num">
                图鉴 ${b.dexCount} · 闪光 ${b.shinyDexCount} · Mega ${b.megaCount} · 徽章 ${b.badges} · 战斗 ${b.battles}
              </div>
            </div>
            <div class="backup-slot-actions">
              <button type="button" class="btn btn-sm btn-primary" data-backup-copy="${escHtml(b.key)}">复制 JSON</button>
              <button type="button" class="btn btn-sm btn-danger" data-backup-delete="${escHtml(b.key)}">删除</button>
            </div>
          </div>
        `).join("")}</div>`;

    const siteCardsHtml = GUIDE_MODULES.map((mod) => {
      const builtinKey = PREDICT_VIEWER_BY_ROUTE[mod.route];
      if (builtinKey) {
        return `
      <button
        type="button"
        class="workbench-card"
        data-predict-open="${escHtml(builtinKey)}"
        title="在侧边栏内置预测面板打开「${escHtml(mod.label)}」"
      >
        <div class="workbench-card-head">
          <div class="workbench-card-left">
            <span class="workbench-card-ico" aria-hidden="true">${escHtml(mod.icon)}</span>
            <span class="workbench-card-title">${escHtml(mod.label)}</span>
          </div>
          <span class="workbench-card-arrow" aria-hidden="true">内置 →</span>
        </div>
        <div class="workbench-card-desc">${escHtml(mod.desc || "")}</div>
      </button>
    `;
      }
      if (mod.route === "view-underground") {
        return `
      <button
        type="button"
        class="workbench-card"
        data-action="goto-underground"
        title="切换到侧边栏内置「洞窟」每日规划标签页"
      >
        <div class="workbench-card-head">
          <div class="workbench-card-left">
            <span class="workbench-card-ico" aria-hidden="true">${escHtml(mod.icon)}</span>
            <span class="workbench-card-title">${escHtml(mod.label)}</span>
          </div>
          <span class="workbench-card-arrow" aria-hidden="true">内置 →</span>
        </div>
        <div class="workbench-card-desc">${escHtml(mod.desc || "")}</div>
      </button>
    `;
      }
      return `
      <button
        type="button"
        class="workbench-card"
        data-guide-route="${escHtml(mod.route)}"
        title="前往在线攻略站「${escHtml(mod.label)}」"
      >
        <div class="workbench-card-head">
          <div class="workbench-card-left">
            <span class="workbench-card-ico" aria-hidden="true">${escHtml(mod.icon)}</span>
            <span class="workbench-card-title">${escHtml(mod.label)}</span>
          </div>
          <span class="workbench-card-arrow" aria-hidden="true">前往 ↗</span>
        </div>
        <div class="workbench-card-desc">${escHtml(mod.desc || "")}</div>
      </button>
    `;
    }).join("");

    return `
      <div class="section-stack">
        <!-- 1. Multi-Account Anti-Wipe Backup Manager -->
        <div class="card card-teal" id="backupManagerCard">
          <div class="card-title-row">
            <h2 class="card-title">多账号备份</h2>
            <div class="utility-group">
              <span class="chip ${qol.backupEnabled ? "chip-teal" : ""} num">${qol.backupEnabled ? "已开启" : "已关闭"} · ${backups.length}/12</span>
              <button type="button" class="card-action-btn" data-action="backup-now">立即备份</button>
              <button type="button" class="card-action-btn" data-action="backup-refresh">刷新</button>
            </div>
          </div>
          ${backupRowsHtml}
        </div>

        <!-- 2. One-Click Page QoL Actions -->
        <div class="card" id="qolQuickActionsCard">
          <div class="card-title-row">
            <h2 class="card-title">快捷动作</h2>
            <span class="chip">需打开游戏页</span>
          </div>
          <div class="btn-row mt-8">
            <button type="button" class="btn btn-sm btn-gold" data-action="qol-polish-badges">✨ 一键擦徽章</button>
            <button type="button" class="btn btn-sm btn-cobalt btn-primary" data-action="qol-export-markdown-box">📋 导出 BOX</button>
          </div>
        </div>

        <!-- 3. Casino Strategy AUTO-SLOT -->
        <div class="card" id="casinoAutoSlotCard">
          <div class="card-title-row">
            <h2 class="card-title">游戏城 AUTO-SLOT</h2>
            <span class="chip ${qol.casinoAuto ? "chip-gold" : ""}">${qol.casinoAuto ? "已开启" : "未开启"}</span>
          </div>
          <div class="toggle-row">
            <div class="toggle-info">
              <div class="toggle-title">启用自动老虎机</div>
              <div class="toggle-desc">高于底金自动运行，主挂机忙碌时让位</div>
            </div>
            <label class="switch">
              <input type="checkbox" data-qol-pref="casinoAuto" ${qol.casinoAuto ? "checked" : ""}>
              <span class="slider"></span>
            </label>
          </div>
          <div class="qol-inline-row">
            <label class="qol-field">
              <span class="qol-field-label">保留底金</span>
              <input type="number" class="qol-num-input" data-qol-num="casinoReserveCoins" min="0" step="100000" value="${qol.casinoReserveCoins}">
            </label>
          </div>
          <div class="btn-row mt-8">
            <button type="button" class="btn btn-sm btn-primary" data-action="qol-start-auto-slot">启动</button>
            <button type="button" class="btn btn-sm btn-danger" data-action="qol-stop-auto-slot">停止</button>
          </div>
        </div>

        <!-- 4. Hosted Website & Built-in Predictors Quick Launch -->
        <div class="card card-cobalt" id="websiteHubCard">
          <div class="card-title-row">
            <h2 class="card-title">功能直达与攻略站</h2>
            <div class="utility-group">
              <button type="button" class="btn btn-sm btn-teal" data-action="copy-save-json" ${hasSave ? "" : "disabled"}>复制 JSON</button>
              <button type="button" class="btn btn-sm btn-primary" data-action="open-guide-tab">攻略站 ↗</button>
            </div>
          </div>
          <div class="workbench-grid mt-8">
            ${siteCardsHtml}
          </div>
        </div>
      </div>
    `;
  }

  const UG_STEP_MS = 2800;
  const UG_GUARD_EVERY = 10;
  const UG_MAX_FLOORS = 1000;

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
    fire: "火球石板",
    water: "水滴石板",
    electric: "雷电石板",
    grass: "碧绿石板",
    ice: "冰柱石板",
    fighting: "拳头石板",
    poison: "剧毒石板",
    ground: "大地石板",
    flying: "蓝天石板",
    psychic: "神奇石板",
    bug: "玉虫石板",
    rock: "岩石石板",
    ghost: "妖怪石板",
    dragon: "龙之石板",
    dark: "恶颜石板",
    steel: "钢铁石板",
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
    "geode-common": "普通晶洞",
    "geode-uncommon": "罕见晶洞",
    "geode-rare": "稀有晶洞",
    "geode-legendary": "传说晶洞",
    "geode-mega": "至尊晶洞",
    "event-shard": "活动碎片",
    "rare-candy": "神奇糖果",
    "exp-candy-big": "特大经验糖果",
    "exp-candy-xl": "经验糖果 XL",
    "exp-candy-m": "经验糖果 M",
    "exp-candy-s": "经验糖果 S",
    "fire-stone": "火之石",
    "water-stone": "水之石",
    "thunder-stone": "雷之石",
    "leaf-stone": "叶之石",
    "moon-stone": "月之石",
    "sun-stone": "日之石",
    "shiny-stone": "光之石",
    "dusk-stone": "暗之石",
    "dawn-stone": "觉醒之石",
    "ice-stone": "冰之石",
    "kings-rock": "王者之证",
    "metal-coat": "金属膜",
    "dragon-scale": "龙之鳞片",
    "prism-scale": "美丽鳞片",
    "deep-sea-tooth": "深海之牙",
    "deep-sea-scale": "深海鳞片",
    "oval-stone": "浑圆之石",
    "protector": "护具",
    "electirizer": "电力增幅器",
    "magmarizer": "熔岩增幅器",
    "reaper-cloth": "灵界之布",
    "razor-claw": "锐利之爪",
    "razor-fang": "锐利之牙",
    "cheri-berry": "樱子果",
    "pinap-berry": "凰梨果",
    "lansat-berry": "兰萨果",
    "golden-razz-berry": "金色蔓莓果",
    "nanab-berry": "蕉香果",
    "enigma-berry": "谜芝果",
    "bluk-berry": "墨莓果",
    "starf-berry": "星桃果",
    "aerodactylite": "化石翼龙进化石",
    "sablenite": "勾魂眼进化石",
    "steelixite": "大钢蛇进化石"
  });

  const UG_BUNDLED_ICONS = new Set([
    ...UG_GEODE_META.map((g) => g.icon),
    "event-shard",
    ...Object.values(UG_FOSSIL_META).map((f) => f.icon),
    ...UG_ITEM_ORDER,
    ...Object.keys(UG_PLATE_NAME_ZH).map((t) => `plate-${t}`),
    "aerodactylite", "sablenite", "steelixite"
  ]);

  const UG_LIVE_THEME_META = Object.freeze({
    flooded:   { key: "flooded", label: "洪泛", tone: "cobalt" },
    volcanic:  { key: "volcanic", label: "火山", tone: "red" },
    crystal:   { key: "crystal", label: "结晶", tone: "purple" },
    shadowy:   { key: "shadowy", label: "幽暗", tone: "slate" },
    dark:      { key: "shadowy", label: "幽暗", tone: "slate" },
    ancient:   { key: "ancient", label: "远古", tone: "gold" },
    tunnels:   { key: "tunnels", label: "隧道", tone: "teal" },
    lush: { key: "lush", label: "繁茂", tone: "teal" },
    industrial: { key: "industrial", label: "工业", tone: "teal" },
    frozen: { key: "frozen", label: "冰封", tone: "teal" },
    ossuary: { key: "ossuary", label: "骸骨", tone: "teal" },
    hideout: { key: "hideout", label: "巢穴", tone: "teal" },
    meteor: { key: "meteor", label: "陨石", tone: "teal" },
    galleries: { key: "tunnels", label: "隧道", tone: "teal" }
  });

  function resolveUgLiveHost(st) {
    const raw = st && st.live && st.live.host ? String(st.live.host).trim() : "";
    const cleaned = raw.replace(/^https?:\/\//i, "").replace(/\/.*$/, "").trim();
    return cleaned || "pokecatch-online.app";
  }

  function resolveUgIconUrl(iconId, st) {
    const key = String(iconId || "").trim().toLowerCase();
    if (!key) return "";
    if (UG_BUNDLED_ICONS.has(key)) return `icons/ug/${key}.png`;
    return `https://${resolveUgLiveHost(st)}/assets/items/${encodeURIComponent(key)}.png`;
  }

  function resolveMonSpriteUrl(id, shiny, st) {
    const n = Math.trunc(Number(id));
    if (!Number.isFinite(n) || n <= 0) return "";
    return `https://${resolveUgLiveHost(st || state)}/assets/pokemon/${shiny ? "shiny/" : ""}${encodeURIComponent(String(n))}.png`;
  }

  function renderMonAvatarHtml(id, opts) {
    const o = opts || {};
    const n = Math.trunc(Number(id));
    const shiny = Boolean(o.shiny);
    const sizeCls = o.size === "sm" ? " is-sm" : (o.size === "lg" ? " is-lg" : "");
    const label = escHtml(o.name || (n > 0 ? `#${n}` : "精灵"));
    const url = resolveMonSpriteUrl(n, shiny, o.state || state);
    if (!url) {
      return `<span class="mon-av mon-av-fb${sizeCls}" title="${label}">#${n > 0 ? n : "?"}</span>`;
    }
    return `<span class="mon-av${shiny ? " is-shiny" : ""}${sizeCls}" title="${label}"><img src="${escHtml(url)}" data-mon-id="${n}" data-mon-shiny="${shiny ? "1" : "0"}" alt="${label}" loading="lazy" decoding="async"></span>`;
  }

  function resolveUgSpeciesName(id) {
    const n = Number(id);
    const Overlay = global.MegaDexOverlay;
    if (Overlay && typeof Overlay.speciesName === "function" && Number.isFinite(n) && n > 0) {
      return Overlay.speciesName(n);
    }
    if (UG_FOSSIL_META[n]) return UG_FOSSIL_META[n].name;
    return Number.isFinite(n) && n > 0 ? `#${n}` : "宝可梦";
  }

  function formatCommaInt(val) {
    const n = Math.round(Number(val) || 0);
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function formatUgDuration(ms) {
    if (!isValidNum(ms) || Number(ms) <= 0) return "0m";
    const rawMs = Number(ms);
    if (rawMs < 60000) return "<1m";
    const totalMin = Math.ceil(rawMs / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
    return `${m}m`;
  }

  function formatUgEtaClock(endMs, nowMs) {
    if (!isValidNum(endMs) || Number(endMs) <= 0) return "";
    const endD = new Date(Number(endMs));
    const nowD = new Date(isValidNum(nowMs) ? Number(nowMs) : Date.now());
    const endDay = new Date(endD.getFullYear(), endD.getMonth(), endD.getDate()).getTime();
    const nowDay = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()).getTime();
    const dayDiff = Math.round((endDay - nowDay) / 86400000);
    const hh = String(endD.getHours()).padStart(2, "0");
    const mm = String(endD.getMinutes()).padStart(2, "0");
    const hhmm = `${hh}:${mm}`;
    if (dayDiff === 0) return hhmm;
    if (dayDiff === 1) return `明日 ${hhmm}`;
    const mon = String(endD.getMonth() + 1).padStart(2, "0");
    const day = String(endD.getDate()).padStart(2, "0");
    return `${mon}/${day} ${hhmm}`;
  }

  function renderUgLootTileHtml(opts) {
    const iconUrl = String(opts.iconUrl || "");
    const nameCn = String(opts.nameCn || "");
    const countText = String(opts.countText ?? "0");
    const tooltip = String(opts.tooltip || (nameCn ? `${nameCn} ×${countText}` : `×${countText}`));
    const toneCls = String(opts.toneCls || "").trim();
    const cls = toneCls ? `ug-loot-tile ${toneCls}` : "ug-loot-tile";
    return `<span class="${cls}" title="${escHtml(tooltip)}"><img class="ug-loot-img" src="${escHtml(iconUrl)}" alt="${escHtml(nameCn)}" loading="lazy" /><b class="ug-loot-cnt num">×${escHtml(countText)}</b></span>`;
  }

  function extractUgOwnedPlates(save) {
    const raw = save && save.under && save.under.plates;
    if (!raw) return [];
    if (Array.isArray(raw)) {
      return raw.map((x) => String(x || "").trim().toLowerCase()).filter(Boolean);
    }
    if (typeof raw === "object") {
      return Object.keys(raw).filter((k) => Boolean(raw[k])).map((k) => String(k).trim().toLowerCase());
    }
    return [];
  }

  function computeUgLiveFloor(slot, nowMs) {
    const res = slot && slot.res;
    const fromFloor = Math.max(1, Math.floor(Number(slot && slot.from) || 1));
    const startMs = Math.max(0, Number(slot && slot.start) || 0);
    const endMs = Math.max(0, Number(slot && slot.end) || 0);
    const recalledAt = (typeof slot?.recalledAt === "number" && Number.isFinite(slot.recalledAt) && slot.recalledAt > 0)
      ? slot.recalledAt
      : ((typeof slot?.recalled === "number" && Number.isFinite(slot.recalled) && slot.recalled > 0) ? slot.recalled : null);
    const recalled = Boolean(slot?.recalled || recalledAt !== null);
    const refMs = recalledAt !== null ? recalledAt : nowMs;
    const doneByTime = endMs > 0 && refMs >= endMs;
    const done = recalled || doneByTime;

    if (!res || typeof res !== "object" || !Number.isFinite(Number(res.floors)) || !Array.isArray(res.loot)) {
      return {
        hasRes: false,
        fromFloor,
        startMs,
        endMs,
        recalled,
        recalledAt,
        refMs,
        doneByTime,
        done,
        currentFloor: fromFloor,
        finalFloor: null,
        effectiveFloor: null
      };
    }

    const finalFloor = Math.max(0, Math.min(UG_MAX_FLOORS, Math.floor(Number(res.floors) || 0)));
    const at = Array.isArray(res.at) ? res.at : [];
    let currentFloor = 0;
    if (at.length > 0 && startMs > 0) {
      const step = (refMs - startMs) / UG_STEP_MS;
      if (step < 0) {
        currentFloor = Math.min(finalFloor, Math.max(0, fromFloor - 1));
      } else {
        while (currentFloor < at.length && at[currentFloor] <= step) currentFloor++;
        if (done && !recalled) {
          currentFloor = finalFloor;
        } else {
          currentFloor = Math.min(currentFloor, finalFloor);
        }
      }
    } else {
      currentFloor = done ? finalFloor : Math.min(finalFloor, Math.max(0, fromFloor - 1));
    }
    const effectiveFloor = recalled ? currentFloor : finalFloor;
    return {
      hasRes: true,
      fromFloor,
      startMs,
      endMs,
      recalled,
      recalledAt,
      refMs,
      doneByTime,
      done,
      currentFloor,
      finalFloor,
      effectiveFloor
    };
  }

  function summarizeLiveUndergroundSlot(slot, save, nowMsInput) {
    if (!slot || typeof slot !== "object") return null;
    const nowMs = isValidNum(nowMsInput) ? Number(nowMsInput) : Date.now();
    const fl = computeUgLiveFloor(slot, nowMs);
    const bay = isValidNum(slot.bay) ? Math.trunc(Number(slot.bay)) : null;
    const bay1 = bay != null ? bay + 1 : null;
    const rawTheme = String(slot.theme || "").trim().toLowerCase();
    const themeMeta = UG_LIVE_THEME_META[rawTheme] || { key: rawTheme || "unknown", label: rawTheme || "未知", tone: "slate" };
    const status = fl.recalled ? "recalled" : (fl.doneByTime ? "ready" : "mining");

    const res = slot.res;
    let totalMs = fl.endMs > fl.startMs ? (fl.endMs - fl.startMs) : 0;
    if (totalMs <= 0 && fl.hasRes && Number.isFinite(Number(res.end)) && Number(res.end) > 0) {
      totalMs = Math.round((Number(res.end) + 1) * UG_STEP_MS);
    }
    const elapsedMs = fl.startMs > 0 ? Math.max(0, fl.refMs - fl.startMs) : 0;
    const remainingMs = fl.done ? 0 : (fl.endMs > 0 ? Math.max(0, fl.endMs - nowMs) : 0);
    const progressPct = fl.done
      ? 100
      : (totalMs > 0 ? Math.max(0, Math.min(99, Math.round((elapsedMs / totalMs) * 100))) : 0);

    let durMs = 0;
    if (fl.recalled && fl.recalledAt && fl.startMs > 0) {
      durMs = Math.max(60000, fl.recalledAt - fl.startMs);
    } else if (fl.endMs > fl.startMs) {
      durMs = fl.endMs - fl.startMs;
    } else if (fl.hasRes && Number.isFinite(Number(res.end)) && Number(res.end) > 0) {
      durMs = (Number(res.end) + 1) * UG_STEP_MS;
    }
    const durationMin = durMs > 0 ? Math.max(1, Math.round(durMs / 60000)) : null;

    const rawMons = Array.isArray(slot.mons) ? slot.mons : [];
    const team = rawMons.slice(0, 3).map((m) => {
      const id = Number(m && m.id);
      const level = isValidNum(m && m.level) ? Math.max(1, Math.floor(Number(m.level))) : null;
      const rank = isValidNum(m && m.rank) ? Math.max(0, Math.floor(Number(m.rank))) : 0;
      const shiny = Boolean(m && m.shiny);
      const lent = m && m.lent ? m.lent : null;
      return {
        id: Number.isFinite(id) ? id : 0,
        name: resolveUgSpeciesName(id),
        level,
        rank,
        shiny,
        isMega: Boolean(global.MegaDexOverlay?.isMegaId?.(id)),
        lent
      };
    });

    const out = {
      bay,
      bay1,
      rawTheme,
      themeKey: themeMeta.key,
      themeLabel: themeMeta.label,
      themeTone: themeMeta.tone,
      fromFloor: fl.fromFloor,
      startMs: fl.startMs,
      endMs: fl.endMs,
      recalled: fl.recalled,
      recalledAt: fl.recalledAt,
      done: fl.done,
      doneByTime: fl.doneByTime,
      status,
      totalMs,
      elapsedMs,
      remainingMs,
      progressPct,
      durationMin,
      etaClock: fl.endMs > 0 ? formatUgEtaClock(fl.endMs, nowMs) : "",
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
      dupPlates: [],
      dupPlatesByTier: [0, 0, 0, 0, 0],
      fossils: [],
      rawItems: {},
      sortedRawItems: [],
      lost: null,
      lostFloor: null,
      lostFoeId: null,
      lostFoeName: "",
      lostLabel: ""
    };

    if (!fl.hasRes) return out;

    const cap = Math.max(0, Math.min(fl.effectiveFloor, res.loot.length));
    let money = 0;
    let directShards = 0;
    const geodes = [0, 0, 0, 0, 0];
    const dupPlatesByTier = [0, 0, 0, 0, 0];
    const rawItems = {};
    const newPlates = [];
    const dupPlates = [];
    const fossilMap = new Map();
    const seenPlates = new Set(extractUgOwnedPlates(save));

    for (let i = 0; i < cap; i++) {
      const floorNum = i + 1;
      if (floorNum < fl.fromFloor) continue;
      const floorEntries = res.loot[i];
      if (!Array.isArray(floorEntries)) continue;
      for (let j = 0; j < floorEntries.length; j++) {
        const entry = floorEntries[j];
        if (!entry || typeof entry !== "object") continue;
        const k = entry.k;
        if (k === "money") {
          money += Math.max(0, Number(entry.n) || 0);
        } else if (k === "shards") {
          directShards += Math.max(0, Number(entry.n) || 0);
        } else if (k === "geode") {
          const tier = Math.max(0, Math.min(4, Math.floor(Number(entry.t) || 0)));
          geodes[tier]++;
        } else if (k === "plate") {
          const pType = String(entry.type || "").trim().toLowerCase();
          const pTier = Math.max(0, Math.min(4, Math.floor(Number(entry.t) || 0)));
          if (!pType) continue;
          if (seenPlates.has(pType)) {
            geodes[pTier]++;
            dupPlatesByTier[pTier]++;
            dupPlates.push({ floor: floorNum, type: pType, convertedGeodeTier: pTier, guard: Boolean(entry.guard) });
          } else {
            seenPlates.add(pType);
            newPlates.push({ floor: floorNum, type: pType, tier: pTier, guard: Boolean(entry.guard) });
          }
        } else if (k === "fossil") {
          const fid = Number(entry.id);
          if (Number.isInteger(fid) && fid > 0) {
            let agg = fossilMap.get(fid);
            if (!agg) {
              agg = { id: fid, count: 0, floors: [] };
              fossilMap.set(fid, agg);
            }
            agg.count++;
            agg.floors.push(floorNum);
          }
        } else if (k === "item") {
          const itemId = String(entry.id || "").trim();
          if (!itemId) continue;
          rawItems[itemId] = (rawItems[itemId] || 0) + 1;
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
    const lostFoeName = lostFoeId ? resolveUgSpeciesName(lostFoeId) : "";
    const lostLabel = fl.recalled
      ? "提前召回结算"
      : (lost === "guard"
        ? `止步 ${lostFloor}F 守卫`
        : (lost === "wild"
          ? `止步 ${lostFloor}F`
          : (fl.finalFloor >= UG_MAX_FLOORS ? `登顶 ${UG_MAX_FLOORS}F` : `完成 ${fl.finalFloor}F`)));

    const fossils = Array.from(fossilMap.values()).sort((a, b) => (b.count - a.count) || (a.id - b.id));
    const sortedRawItems = Object.entries(rawItems)
      .filter(([, cnt]) => cnt > 0)
      .sort(([idA], [idB]) => {
        const rA = UG_ITEM_RANK.has(idA) ? UG_ITEM_RANK.get(idA) : 9999;
        const rB = UG_ITEM_RANK.has(idB) ? UG_ITEM_RANK.get(idB) : 9999;
        if (rA !== rB) return rA - rB;
        return idA.localeCompare(idB);
      })
      .map(([id, count]) => ({ id, count }));

    out.guards = guards;
    out.money = Math.round(money);
    out.directShards = Math.round(directShards);
    out.geodes = geodes;
    out.newPlates = newPlates;
    out.dupPlates = dupPlates;
    out.dupPlatesByTier = dupPlatesByTier;
    out.fossils = fossils;
    out.rawItems = rawItems;
    out.sortedRawItems = sortedRawItems;
    out.lost = lost;
    out.lostFloor = lostFloor;
    out.lostFoeId = lostFoeId;
    out.lostFoeName = lostFoeName;
    out.lostLabel = lostLabel;
    return out;
  }

  function resolveUgItemTone(itemId) {
    if (itemId === "rare-candy") return "is-candy";
    if (itemId.startsWith("exp-candy-")) return "is-exp";
    if (itemId.endsWith("-stone")) return "is-stone";
    if (itemId.endsWith("-berry")) return "is-berry";
    return "is-item";
  }

  function renderLiveUndergroundSectionHtml(state, nowMs) {
    const rawSlots = Array.isArray(state && state.save && state.save.under && state.save.under.slots)
      ? state.save.under.slots
      : [];
    const ug = normalizeUgPlan(state && state.ugPlan);
    const claimOrder = ug.claimOrder;
    const hasClaimOrderWarn = Boolean(
      claimOrder && claimOrder.orderMatters && Array.isArray(claimOrder.takeOrder) && claimOrder.takeOrder.length > 0
    );
    if (rawSlots.length === 0 && !hasClaimOrderWarn) return "";

    const indexed = rawSlots
      .map((slot, slotIdx) => ({ slotIdx, info: summarizeLiveUndergroundSlot(slot, state.save, nowMs) }))
      .filter((x) => x.info)
      .sort((a, b) => {
        const bayA = a.info.bay != null ? a.info.bay : 99 + a.slotIdx;
        const bayB = b.info.bay != null ? b.info.bay : 99 + b.slotIdx;
        return bayA - bayB;
      });
    if (indexed.length === 0 && !hasClaimOrderWarn) return "";

    const claimSeqText = hasClaimOrderWarn
      ? claimOrder.takeOrder.map((entry) => {
          const bNum = entry.bay1 ?? entry.bayDisplay ?? (entry.bay + 1);
          return `洞${bNum}`;
        }).join(" → ")
      : "";
    const claimOrderBannerHtml = hasClaimOrderWarn ? `
      <div class="ug-claim-order-banner" id="ugClaimOrderBanner" role="alert">
        <div class="ug-claim-order-title">✨ 领取顺序影响化石闪光！</div>
        <div class="ug-claim-order-seq num">${escHtml(claimSeqText)}</div>
        <p class="ug-claim-order-desc">请严格按此顺序依次领取已完成的探险洞位，避免打乱化石计数并改变化石闪光判定结果。</p>
      </div>
    ` : "";

    const readyCount = indexed.filter((x) => x.info.status === "ready").length;
    const recalledCount = indexed.filter((x) => x.info.status === "recalled").length;
    const miningCount = indexed.length - readyCount - recalledCount;
    const headerChips = [];
    if (readyCount > 0) headerChips.push(`<span class="chip chip-teal num">✅ 可收取 ${readyCount}</span>`);
    if (miningCount > 0) headerChips.push(`<span class="chip chip-cobalt num">⛏️ 挖矿中 ${miningCount}</span>`);
    if (recalledCount > 0) headerChips.push(`<span class="chip chip-gold num">↩ 已召回 ${recalledCount}</span>`);

    const cardsHtml = indexed.map(({ slotIdx, info }) => {
      const bayNum = info.bay1 != null ? info.bay1 : (slotIdx + 1);
      const statusChipText = info.status === "ready"
        ? "✅ 可收取"
        : (info.status === "recalled" ? "↩ 已召回" : "⛏️ 挖矿中");
      const remText = info.status === "ready"
        ? "✅ 已完成"
        : (info.status === "recalled"
          ? "↩ 已召回"
          : (info.endMs > 0 ? `⏱ 剩 ${formatUgDuration(info.remainingMs)}` : "⏱ 进行中"));
      const etaText = info.status === "ready"
        ? "已可收取"
        : (info.status === "recalled"
          ? "已召回待结算"
          : (info.etaClock ? `预计 ${info.etaClock} 完成` : "完成时间未知"));
      const floorText = info.hasRes
        ? `${info.currentFloor}F → ${info.effectiveFloor}F`
        : `起点 ${info.fromFloor}F`;

      // Team chips (compact single flex row)
      const teamRowHtml = info.team.length > 0 ? `
        <div class="ug-live-team-row">
          ${info.team.map((m) => {
            const meta = [];
            if (m.level != null) meta.push(`Lv${m.level}`);
            if (m.rank > 0) meta.push(`R${m.rank}`);
            if (m.lent) meta.push("助");
            return `
              <span class="ug-live-mon-chip${m.shiny ? " is-shiny" : ""}${m.isMega ? " is-mega" : ""}" title="${escHtml(`${m.shiny ? "★ " : ""}${m.name}${meta.length ? ` (${meta.join(" · ")})` : ""}`)}">
                ${m.shiny ? `<span class="ug-live-mon-star" aria-hidden="true">★</span>` : ""}
                <span class="ug-live-mon-name">${escHtml(m.name)}</span>
                ${meta.length > 0 ? `<span class="ug-live-mon-meta num">${escHtml(meta.join(" "))}</span>` : ""}
              </span>
            `;
          }).join("")}
        </div>
      ` : "";

      // Summary strip (money + guards + stop reason)
      const stopTitle = info.lostFoeName
        ? `${info.lostLabel} (${info.lost === "guard" ? "守卫" : "野生"} · ${info.lostFoeName})`
        : info.lostLabel;
      const metaStripHtml = info.hasRes ? `
        <div class="ug-live-meta-strip">
          <span class="ug-live-money-guards num">₽${escHtml(formatCommaInt(info.money))} · ${info.guards}守卫</span>
          ${info.lostLabel ? `<span class="ug-live-stop-reason num" title="${escHtml(stopTitle)}">${escHtml(info.lostLabel)}</span>` : ""}
        </div>
      ` : "";

      // Exact Reward Icon Wall (STRICTLY image + count ONLY, NO visible text!)
      let lootWallHtml = "";
      if (!info.hasRes) {
        lootWallHtml = `<div class="ug-live-no-res">同步含 slot.res 的存档后将显示精确掉落奖励</div>`;
      } else {
        const tiles = [];

        // 1. New Arceus plates
        for (const p of info.newPlates) {
          const pName = UG_PLATE_NAME_ZH[p.type] || `${p.type}石板`;
          tiles.push(renderUgLootTileHtml({
            iconUrl: resolveUgIconUrl(`plate-${p.type}`, state),
            nameCn: pName,
            countText: "1",
            tooltip: `${pName} (新石板 @${p.floor}F)`,
            toneCls: "is-plate"
          }));
        }

        // 2. Geodes tier 4 -> 0
        for (let tier = 4; tier >= 0; tier--) {
          const cnt = info.geodes[tier] || 0;
          if (cnt <= 0) continue;
          const gm = UG_GEODE_META[tier];
          const dupCnt = info.dupPlatesByTier[tier] || 0;
          const tip = dupCnt > 0
            ? `${gm.name} ×${cnt}（含 ${dupCnt} 重复石板转化）`
            : `${gm.name} ×${cnt}`;
          tiles.push(renderUgLootTileHtml({
            iconUrl: resolveUgIconUrl(gm.icon, state),
            nameCn: gm.name,
            countText: String(cnt),
            tooltip: tip,
            toneCls: gm.tone
          }));
        }

        // 3. Direct event shards
        if (info.directShards > 0) {
          tiles.push(renderUgLootTileHtml({
            iconUrl: resolveUgIconUrl("event-shard", state),
            nameCn: UG_ITEM_NAME_ZH["event-shard"],
            countText: String(info.directShards),
            tooltip: `${UG_ITEM_NAME_ZH["event-shard"]} ×${info.directShards}`,
            toneCls: "is-shard"
          }));
        }

        // 4. Aggregated fossils (species ID -> count + floors in tooltip)
        for (const f of info.fossils) {
          const fm = UG_FOSSIL_META[f.id];
          const iconStem = fm ? fm.icon : "helix-fossil";
          const monName = fm ? fm.name : resolveUgSpeciesName(f.id);
          const floorsStr = f.floors.map((flNum) => `@${flNum}F`).join(", ");
          tiles.push(renderUgLootTileHtml({
            iconUrl: resolveUgIconUrl(iconStem, state),
            nameCn: monName,
            countText: String(f.count),
            tooltip: `${monName} ×${f.count} (${floorsStr})`,
            toneCls: "is-fossil"
          }));
        }

        // 5. All concrete rawItems in canonical order
        for (const it of info.sortedRawItems) {
          const nameCn = UG_ITEM_NAME_ZH[it.id] || it.id;
          tiles.push(renderUgLootTileHtml({
            iconUrl: resolveUgIconUrl(it.id, state),
            nameCn,
            countText: String(it.count),
            tooltip: `${nameCn} ×${it.count}`,
            toneCls: resolveUgItemTone(it.id)
          }));
        }

        lootWallHtml = tiles.length > 0
          ? `<div class="ug-loot-wall">${tiles.join("")}</div>`
          : `<div class="ug-live-no-res">本趟暂无掉落明细</div>`;
      }

      return `
        <article
          class="ug-live-card is-${info.status}"
          data-ug-live-card="1"
          data-ug-live-slot-idx="${slotIdx}"
          data-ug-live-bay="${info.bay != null ? info.bay : ""}"
          data-ug-live-start="${info.startMs}"
          data-ug-live-end="${info.endMs}"
          data-ug-live-recalled="${info.recalled ? "1" : "0"}"
        >
          <div class="ug-live-head">
            <div class="ug-live-head-left">
              <span class="ug-bay-pill num">洞 #${bayNum}</span>
              <span class="ug-live-status-chip is-${info.status}" data-ug-live-status-chip>${escHtml(statusChipText)}</span>
              <span class="ug-theme-badge tone-${escHtml(info.themeTone)}">${escHtml(info.themeLabel)}</span>
            </div>
            <span class="ug-live-floor-pill num" data-ug-live-floor>${escHtml(floorText)}</span>
          </div>

          <div class="ug-live-eta-box">
            <div class="ug-live-eta-row">
              <span class="ug-live-rem num" data-ug-live-rem="${info.endMs}">${escHtml(remText)}</span>
              <strong class="ug-live-eta-clock num" data-ug-live-eta="${info.endMs}">${escHtml(etaText)}</strong>
              ${info.durationMin != null ? `<span class="ug-live-dur num">共 ${info.durationMin}m</span>` : ""}
            </div>
            <div class="ug-live-prog-row">
              <span class="ug-live-prog-cap num">起点 ${info.fromFloor}F</span>
              <div class="ug-live-prog-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${info.progressPct}">
                <div class="ug-live-prog-fill" data-ug-live-bar style="width:${info.progressPct}%"></div>
              </div>
              <span class="ug-live-prog-cap num" data-ug-live-pct>${info.progressPct}%</span>
            </div>
          </div>

          ${metaStripHtml}
          ${teamRowHtml}
          ${lootWallHtml}
        </article>
      `;
    }).join("");

    return `
      <section class="ug-live-section" id="ugLiveBaysSection" aria-label="当前挖矿实况">
        <div class="ug-live-section-head">
          <div class="ug-live-section-title-wrap">
            <h2 class="card-title">当前挖矿实况</h2>
            ${indexed.length > 0 ? `<span class="chip num">${indexed.length} 洞</span>` : ""}
          </div>
          <div class="utility-group">${headerChips.join("")}</div>
        </div>
        ${claimOrderBannerHtml}
        ${indexed.length > 0 ? `<div class="ug-live-grid">${cardsHtml}</div>` : ""}
      </section>
    `;
  }

  const UG_GOAL_OPTIONS = Object.freeze([
    { key: "supreme", label: "至尊晶洞优先" },
    { key: "legend", label: "传说晶洞优先" },
    { key: "high81", label: "传说＋至尊合计" },
    { key: "rare", label: "稀有晶洞优先" },
    { key: "balanced", label: "综合晶洞" },
    { key: "candy", label: "神奇糖果" }
  ]);

  const UG_PRECISION_OPTIONS = Object.freeze([
    { key: "standard", label: "⚖️ 标准（完整顺序优化 · 约 20–90 秒）" },
    { key: "fast", label: "⚡ 极速（跳过顺序精排 · 约 3–10 秒）" },
    { key: "precise", label: "🎯 精算（192次抽样复核 · 较慢）" }
  ]);
  const UG_PRECISION_SET = new Set(UG_PRECISION_OPTIONS.map((x) => x.key));
  const UG_PRECISION_DEFAULTS = Object.freeze({
    standard: Object.freeze({ budget: 240, reviewCount: 16, stableDay: true, skipConfirm80: false }),
    fast:     Object.freeze({ budget: 160, reviewCount: 12, stableDay: false, skipConfirm80: true }),
    precise:  Object.freeze({ budget: 240, reviewCount: 192, stableDay: true, skipConfirm80: false })
  });

  const UG_FLOOR_MODE_OPTIONS = Object.freeze([
    { key: "auto", label: "自动检测" },
    { key: "local", label: "本地精确序号" },
    { key: "mean", label: "多次随机期望" }
  ]);
  const UG_FLOOR_MODE_SET = new Set(UG_FLOOR_MODE_OPTIONS.map((x) => x.key));

  const UG_CADENCE_OPTIONS = Object.freeze([
    { key: "free", label: "有空就派" },
    { key: "smart", label: "智能等齐" },
    { key: "together", label: "全部领回再派" }
  ]);
  const UG_CADENCE_SET = new Set(UG_CADENCE_OPTIONS.map((x) => x.key));

  const UG_RESERVE_MODE_OPTIONS = Object.freeze([
    { key: "adaptive", label: "全日择优（推荐）" },
    { key: "auto", label: "随目标调整" },
    { key: "day", label: "多留主力" },
    { key: "current", label: "兼顾后续" },
    { key: "visible", label: "只看本轮收益" }
  ]);
  const UG_RESERVE_MODE_SET = new Set(UG_RESERVE_MODE_OPTIONS.map((x) => x.key));

  const UG_THEME_MODE_OPTIONS = Object.freeze([
    { key: "auto", label: "自动判断" },
    { key: "open", label: "照常参选" },
    { key: "skip", label: "始终排除" }
  ]);
  const UG_THEME_MODE_SET = new Set(UG_THEME_MODE_OPTIONS.map((x) => x.key));

  function normalizeUgGeodes(raw) {
    if (Array.isArray(raw)) {
      return {
        common: Number(raw[0]) || 0,
        uncommon: Number(raw[1]) || 0,
        rare: Number(raw[2]) || 0,
        legend: Number(raw[3]) || 0,
        supreme: Number(raw[4]) || 0
      };
    }
    const obj = raw && typeof raw === "object" ? raw : {};
    return {
      common: Number(obj.common ?? obj[0]) || 0,
      uncommon: Number(obj.uncommon ?? obj[1]) || 0,
      rare: Number(obj.rare ?? obj[2]) || 0,
      legend: Number(obj.legend ?? obj[3]) || 0,
      supreme: Number(obj.supreme ?? obj[4]) || 0
    };
  }

  function formatUgNum(val, decimals) {
    const n = Number(val);
    if (!Number.isFinite(n)) return "0";
    const d = decimals != null ? decimals : 2;
    if (Math.abs(n - Math.round(n)) < 0.005) return String(Math.round(n));
    return n.toFixed(d).replace(/\.?0+$/, "");
  }

  function defaultUgPlan() {
    return {
      day: "",
      running: false,
      progress: null,
      progressInfo: null,
      error: "",
      valid: false,
      staging: false,
      goal: "legend",
      precision: "standard",
      useFriends: false,
      friends: null,
      online: null,
      n0: null,
      planOnline: false,
      config: {
        goal: "legend",
        useFriends: false,
        precision: "standard",
        budget: 240,
        reviewCount: 16,
        stableDay: true,
        skipConfirm80: false,
        floorMode: "auto",
        cadence81: "free",
        reserveMode: "adaptive",
        ancientMode: "auto",
        darkMode: "auto",
        effectiveOnline: false,
        solo: true
      },
      pendingOrder: null,
      sequenceUsed: 0,
      auto80Held: null,
      teamPass: null,
      day82: null,
      claimOrder: {
        orderMatters: false,
        takeOrder: []
      },
      elapsedMs: null,
      dispatchStatus: null,
      slots: [],
      projection: {
        geodes: { common: 0, uncommon: 0, rare: 0, legend: 0, supreme: 0 },
        candy: 0,
        remainingRuns: 0,
        sentToday: null,
        collectedToday: 0,
        perDay: null,
        todayEarned: null,
        fullDayTotal: null,
        orderList: []
      },
      megaConflicts: [],
      updatedAt: 0
    };
  }

  function normalizeUgPlan(raw) {
    const base = defaultUgPlan();
    if (!raw || typeof raw !== "object") return base;

    const rawCfg = raw.config && typeof raw.config === "object" ? raw.config : {};
    const pickCfg = (key) => (rawCfg[key] !== undefined ? rawCfg[key] : raw[key]);

    const rawPrecision = String(pickCfg("precision") ?? "standard");
    const precision = UG_PRECISION_SET.has(rawPrecision) ? rawPrecision : "standard";
    const presetDef = UG_PRECISION_DEFAULTS[precision] || UG_PRECISION_DEFAULTS.standard;
    const goal = String(pickCfg("goal") || "legend");
    const useFriends = Boolean(rawCfg.useFriends ?? rawCfg.considerFriends ?? raw.useFriends ?? raw.considerFriends);
    const budgetRaw = pickCfg("budget");
    const budget = isValidNum(budgetRaw) ? Math.max(60, Math.min(900, Math.round(Number(budgetRaw)))) : presetDef.budget;
    const reviewCountRaw = pickCfg("reviewCount");
    const reviewCount = isValidNum(reviewCountRaw) ? Math.max(1, Math.round(Number(reviewCountRaw))) : presetDef.reviewCount;
    const stableDayRaw = pickCfg("stableDay");
    const stableDay = typeof stableDayRaw === "boolean" ? stableDayRaw : presetDef.stableDay;
    const skipConfirm80Raw = pickCfg("skipConfirm80");
    const skipConfirm80 = typeof skipConfirm80Raw === "boolean" ? skipConfirm80Raw : !stableDay;
    const rawFloorMode = String(pickCfg("floorMode") || "auto");
    const floorMode = UG_FLOOR_MODE_SET.has(rawFloorMode) ? rawFloorMode : "auto";
    const rawCadence = String(pickCfg("cadence81") || "free");
    const cadence81 = UG_CADENCE_SET.has(rawCadence) ? rawCadence : "free";
    const rawReserveMode = String(pickCfg("reserveMode") || "adaptive");
    const reserveMode = UG_RESERVE_MODE_SET.has(rawReserveMode) ? rawReserveMode : "adaptive";
    const rawAncientMode = String(pickCfg("ancientMode") || "auto");
    const ancientMode = UG_THEME_MODE_SET.has(rawAncientMode) ? rawAncientMode : "auto";
    const rawDarkMode = String(pickCfg("darkMode") || "auto");
    const darkMode = UG_THEME_MODE_SET.has(rawDarkMode) ? rawDarkMode : "auto";
    const soloRaw = pickCfg("solo");
    const solo = typeof soloRaw === "boolean" ? soloRaw : true;
    const effOnlineRaw = pickCfg("effectiveOnline");
    const effectiveOnline = typeof effOnlineRaw === "boolean"
      ? effOnlineRaw
      : (floorMode === "mean"
        ? true
        : (floorMode === "local"
          ? false
          : (raw.planOnline !== undefined
            ? Boolean(raw.planOnline)
            : (typeof raw.online === "boolean" ? raw.online : !solo))));
    const planOnline = raw.planOnline !== undefined
      ? Boolean(raw.planOnline)
      : (typeof raw.online === "boolean" ? raw.online : effectiveOnline);
    const n0 = isValidNum(raw.n0)
      ? Math.round(Number(raw.n0))
      : (isValidNum(raw.plan?.n0) ? Math.round(Number(raw.plan.n0)) : null);

    const config = {
      goal,
      useFriends,
      precision,
      budget,
      reviewCount,
      stableDay,
      skipConfirm80,
      floorMode,
      cadence81,
      reserveMode,
      ancientMode,
      darkMode,
      effectiveOnline,
      solo
    };

    const rawSlots = Array.isArray(raw.slots)
      ? raw.slots
      : (Array.isArray(raw.plan?.slots) ? raw.plan.slots : (Array.isArray(raw.out?.slots) ? raw.out.slots : []));
    const slots = rawSlots.map((sl, idx) => {
      const bay0 = sl.bay != null && Number.isFinite(Number(sl.bay)) ? Number(sl.bay) : idx;
      const bay1 = sl.bay1 != null && Number.isFinite(Number(sl.bay1)) ? Number(sl.bay1) : (bay0 + 1);
      const fromFloor = sl.from != null && Number.isFinite(Number(sl.from))
        ? Math.round(Number(sl.from))
        : (sl.startFloor != null && Number.isFinite(Number(sl.startFloor)) ? Math.round(Number(sl.startFloor)) : null);
      const floors = isValidNum(sl.floors) ? Number(sl.floors) : null;
      const meanFloors = isValidNum(sl.meanFloors) ? Number(sl.meanFloors)
        : (isValidNum(sl.expectedFloors) ? Number(sl.expectedFloors)
          : (isValidNum(sl.mean) ? Number(sl.mean)
            : (isValidNum(sl.expected?.meanFloors) ? Number(sl.expected.meanFloors) : floors)));
      const p20Floors = isValidNum(sl.p20Floors) ? Number(sl.p20Floors)
        : (isValidNum(sl.p20) ? Number(sl.p20) : (isValidNum(sl.expected?.p20Floors) ? Number(sl.expected.p20Floors) : null));
      const tripMin = isValidNum(sl.tripMin) ? Number(sl.tripMin)
        : (isValidNum(sl.tripMs ?? sl.ms) && Number(sl.tripMs ?? sl.ms) > 0 ? Math.max(1, Math.round(Number(sl.tripMs ?? sl.ms) / 60000)) : null);
      const geodes = normalizeUgGeodes(sl.geodes ?? sl.geodesArr ?? sl.expected?.geodes ?? sl.exact?.geodes);
      const geodesArr = Array.isArray(sl.geodesArr) && sl.geodesArr.length >= 5
        ? [0, 1, 2, 3, 4].map((i) => Number(sl.geodesArr[i]) || 0)
        : [geodes.common, geodes.uncommon, geodes.rare, geodes.legend, geodes.supreme];
      const candy = Number(sl.candy ?? sl.expected?.candy ?? sl.exact?.candy ?? 0) || 0;
      const high81 = Array.isArray(sl.high81)
        ? sl.high81
            .filter((x) => x && typeof x === "object")
            .map((x) => ({
              floor: isValidNum(x.floor) ? Math.round(Number(x.floor)) : null,
              t: isValidNum(x.t ?? x.tier) ? Math.round(Number(x.t ?? x.tier)) : 3
            }))
        : [];
      const plates72 = Array.isArray(sl.plates72)
        ? sl.plates72
            .filter((x) => x && typeof x === "object")
            .map((x) => {
              const pType = String(x.type || "").trim().toLowerCase();
              return {
                floor: isValidNum(x.floor) ? Math.round(Number(x.floor)) : null,
                type: pType,
                name: String(x.name || UG_PLATE_NAME_ZH[pType] || pType || "石板")
              };
            })
        : (isValidNum(sl.plates72) && Number(sl.plates72) > 0 ? Math.round(Number(sl.plates72)) : []);
      const fossils72 = Array.isArray(sl.fossils72)
        ? sl.fossils72
            .filter((x) => x && typeof x === "object")
            .map((x) => {
              const fid = isValidNum(x.id) ? Math.round(Number(x.id)) : null;
              return {
                floor: isValidNum(x.floor) ? Math.round(Number(x.floor)) : null,
                id: fid,
                name: String(x.name || (fid != null ? resolveUgSpeciesName(fid) : "化石"))
              };
            })
        : (isValidNum(sl.fossils72) && Number(sl.fossils72) > 0 ? Math.round(Number(sl.fossils72)) : []);
      const nextHighFloor = isValidNum(sl.nextHighFloor) && Number(sl.nextHighFloor) > 0
        ? Math.round(Number(sl.nextHighFloor))
        : null;
      const alternatives = Array.isArray(sl.alternatives)
        ? sl.alternatives
            .filter((a) => a && typeof a === "object")
            .map((a) => {
              const aGeodes = a.geodes != null
                ? normalizeUgGeodes(a.geodes)
                : { common: 0, uncommon: 0, rare: 0, legend: Number(a.leg) || 0, supreme: Number(a.sup) || 0 };
              const aFloors = isValidNum(a.floors) ? Number(a.floors) : null;
              const aMean = isValidNum(a.meanFloors) ? Number(a.meanFloors) : aFloors;
              const aTripMin = isValidNum(a.tripMin)
                ? Math.max(1, Math.round(Number(a.tripMin)))
                : (isValidNum(a.tripMs ?? a.ms) && Number(a.tripMs ?? a.ms) > 0
                  ? Math.max(1, Math.round(Number(a.tripMs ?? a.ms) / 60000))
                  : null);
              return {
                from: isValidNum(a.from) ? Math.round(Number(a.from)) : null,
                floors: aFloors,
                meanFloors: aMean,
                p20Floors: isValidNum(a.p20Floors) ? Math.round(Number(a.p20Floors)) : null,
                score: isValidNum(a.score) ? Number(a.score) : null,
                geodes: aGeodes,
                leg: isValidNum(a.leg) ? Number(a.leg) : aGeodes.legend,
                sup: isValidNum(a.sup) ? Number(a.sup) : aGeodes.supreme,
                candy: isValidNum(a.candy) ? Number(a.candy) : 0,
                tripMin: aTripMin,
                selected: Boolean(a.selected)
              };
            })
        : [];
      const team = Array.isArray(sl.team) ? sl.team.map((m) => ({
        uid: String(m.uid ?? ""),
        id: m.id ?? null,
        name: String(m.name || m.speciesName || m.uid || "宝可梦"),
        shiny: Boolean(m.shiny),
        level: isValidNum(m.level) ? Math.round(Number(m.level)) : null,
        rank: isValidNum(m.rank) ? Math.floor(Number(m.rank)) : 0,
        lent: m.lent || null,
        tastePct: isValidNum(m.tastePct) ? Number(m.tastePct) : null,
        tasteText: typeof m.tasteText === "string" ? m.tasteText : "",
        isMega: Boolean(m.isMega || m.megaKey),
        baseId: m.baseId ?? null,
        megaKey: m.megaKey ? String(m.megaKey) : "",
        friendBonus: isValidNum(m.friendBonus) ? Number(m.friendBonus) : 0
      })) : [];
      return {
        order: isValidNum(sl.order) ? Math.round(Number(sl.order)) : (idx + 1),
        bay: bay0,
        bay1,
        runN: isValidNum(sl.runN) ? Math.round(Number(sl.runN)) : null,
        theme: String(sl.theme || ""),
        themeName: String(sl.themeName || sl.theme || `洞 ${bay1}`),
        from: fromFloor,
        floors,
        meanFloors,
        p20Floors,
        tripMin,
        geodes,
        geodesArr,
        candy,
        score: isValidNum(sl.score) ? Number(sl.score) : 0,
        friendBonus: isValidNum(sl.friendBonus) ? Number(sl.friendBonus) : 0,
        exact: sl.exact !== undefined ? Boolean(sl.exact) : !planOnline,
        high81,
        plates72,
        fossils72,
        nextHighFloor,
        alternatives,
        changes: Array.isArray(sl.changes) ? sl.changes.slice() : [],
        team
      };
    });

    const rawProj = raw.projection && typeof raw.projection === "object" ? raw.projection : {};
    // Always prefer strictly remaining-run projection so already-collected runs today are never double-counted
    const rawRemProj = (rawProj.remainingProjection && typeof rawProj.remainingProjection === "object")
      ? rawProj.remainingProjection
      : ((raw.remainingProjection && typeof raw.remainingProjection === "object") ? raw.remainingProjection : null);
    const remSrc = rawRemProj || rawProj;
    const hasProjGeodes = remSrc.geodes != null || remSrc.geodesByTier != null;
    const projGeodes = hasProjGeodes
      ? normalizeUgGeodes(remSrc.geodes ?? remSrc.geodesByTier)
      : slots.reduce((acc, sl) => {
          acc.common += sl.geodes.common;
          acc.uncommon += sl.geodes.uncommon;
          acc.rare += sl.geodes.rare;
          acc.legend += sl.geodes.legend;
          acc.supreme += sl.geodes.supreme;
          return acc;
        }, { common: 0, uncommon: 0, rare: 0, legend: 0, supreme: 0 });
    const projCandy = isValidNum(remSrc.candy ?? remSrc.totalCandy)
      ? Number(remSrc.candy ?? remSrc.totalCandy)
      : slots.reduce((sum, sl) => sum + sl.candy, 0);
    const remainingRuns = isValidNum(rawProj.remainingRuns ?? rawProj.runsLeft ?? raw.remainingRuns)
      ? Math.round(Number(rawProj.remainingRuns ?? rawProj.runsLeft ?? raw.remainingRuns))
      : slots.length;
    const sentToday = isValidNum(rawProj.sentToday ?? raw.sentToday)
      ? Math.round(Number(rawProj.sentToday ?? raw.sentToday))
      : null;
    const rawTodayEarned = (rawProj.todayEarned && typeof rawProj.todayEarned === "object")
      ? rawProj.todayEarned
      : ((raw.todayEarned && typeof raw.todayEarned === "object") ? raw.todayEarned : null);
    const collectedToday = isValidNum(rawProj.collectedToday ?? rawTodayEarned?.runs ?? raw.collectedToday)
      ? Math.max(0, Math.round(Number(rawProj.collectedToday ?? rawTodayEarned?.runs ?? raw.collectedToday)))
      : 0;
    const todayEarned = rawTodayEarned ? {
      runs: collectedToday,
      geodes: normalizeUgGeodes(rawTodayEarned.geodes ?? rawTodayEarned.geodesByTier),
      candy: isValidNum(rawTodayEarned.candy ?? rawTodayEarned.totalCandy) ? Number(rawTodayEarned.candy ?? rawTodayEarned.totalCandy) : 0
    } : null;
    const rawFullDay = (rawProj.fullDayTotal && typeof rawProj.fullDayTotal === "object")
      ? rawProj.fullDayTotal
      : ((raw.fullDayTotal && typeof raw.fullDayTotal === "object") ? raw.fullDayTotal : null);
    const fullDayTotal = rawFullDay ? {
      geodes: normalizeUgGeodes(rawFullDay.geodes ?? rawFullDay.geodesByTier),
      candy: isValidNum(rawFullDay.candy ?? rawFullDay.totalCandy) ? Number(rawFullDay.candy ?? rawFullDay.totalCandy) : 0
    } : null;
    const perDay = isValidNum(rawProj.perDay ?? raw.perDay)
      ? Math.round(Number(rawProj.perDay ?? raw.perDay))
      : null;

    const rawOrderList = Array.isArray(rawProj.orderList)
      ? rawProj.orderList
      : (Array.isArray(raw.orderList) ? raw.orderList : []);
    const validOrderRows = rawOrderList.filter((item) => item && typeof item === "object");
    const bestOrderRaw = validOrderRows[0] || null;
    const bestOrderScore = bestOrderRaw && isValidNum(bestOrderRaw.score) ? Number(bestOrderRaw.score) : null;
    const bestOrderFloors = bestOrderRaw && isValidNum(bestOrderRaw.floors) ? Number(bestOrderRaw.floors) : null;
    const orderList = validOrderRows.map((item, idx) => {
      const bays = Array.isArray(item.bays)
        ? item.bays.map((b) => Math.round(Number(b))).filter((b) => Number.isFinite(b))
        : [];
      const starts = Array.isArray(item.starts)
        ? item.starts.map((st) => Math.round(Number(st))).filter((st) => Number.isFinite(st))
        : [];
      const score = isValidNum(item.score) ? Number(item.score) : null;
      const floors = isValidNum(item.floors) ? Number(item.floors) : null;
      const geodes = item.geodes != null ? normalizeUgGeodes(item.geodes) : null;
      const candy = isValidNum(item.candy) ? Number(item.candy) : null;
      const localTie = isValidNum(item.localTie)
        ? Number(item.localTie)
        : (typeof item.localTie === "boolean" ? item.localTie : null);
      const isBest = item.isBest !== undefined
        ? Boolean(item.isBest)
        : Boolean(item.selected || item.recommended || idx === 0);
      const deltaScore = isValidNum(item.deltaScore)
        ? Number(item.deltaScore)
        : (score != null && bestOrderScore != null ? Math.round((score - bestOrderScore) * 100) / 100 : null);
      const deltaFloors = isValidNum(item.deltaFloors)
        ? Number(item.deltaFloors)
        : (floors != null && bestOrderFloors != null ? Math.round((floors - bestOrderFloors) * 100) / 100 : null);
      return {
        rank: isValidNum(item.rank) ? Math.round(Number(item.rank)) : (idx + 1),
        label: typeof item.label === "string" ? item.label : "",
        text: typeof item.text === "string" ? item.text : "",
        bays,
        starts,
        score,
        floors,
        geodes,
        candy,
        localTie,
        isBest,
        deltaScore,
        deltaFloors
      };
    });

    const rawPo = raw.pendingOrder && typeof raw.pendingOrder === "object" ? raw.pendingOrder : null;
    const pendingOrder = rawPo ? {
      outOfOrder: Boolean(rawPo.outOfOrder),
      reason: String(rawPo.reason || ""),
      expectedRunN: isValidNum(rawPo.expectedRunN)
        ? Math.round(Number(rawPo.expectedRunN))
        : (isValidNum(rawPo.next?.runN) ? Math.round(Number(rawPo.next.runN)) : null),
      actualRunN: isValidNum(rawPo.actualRunN) ? Math.round(Number(rawPo.actualRunN)) : null,
      next: rawPo.next && typeof rawPo.next === "object"
        ? {
            idx: isValidNum(rawPo.next.idx) ? Math.round(Number(rawPo.next.idx)) : null,
            bay: isValidNum(rawPo.next.bay) ? Math.round(Number(rawPo.next.bay)) : null,
            bay1: isValidNum(rawPo.next.bay1)
              ? Math.round(Number(rawPo.next.bay1))
              : (isValidNum(rawPo.next.bay) ? Math.round(Number(rawPo.next.bay)) + 1 : null),
            runN: isValidNum(rawPo.next.runN) ? Math.round(Number(rawPo.next.runN)) : null,
            from: isValidNum(rawPo.next.from) ? Math.round(Number(rawPo.next.from)) : null
          }
        : (isValidNum(rawPo.next)
          ? { idx: null, bay: Math.round(Number(rawPo.next)), bay1: Math.round(Number(rawPo.next)) + 1, runN: null, from: null }
          : null),
      remainingBays: Array.isArray(rawPo.remainingBays)
        ? rawPo.remainingBays.map((b) => Math.round(Number(b))).filter((b) => Number.isFinite(b))
        : []
    } : null;

    const sequenceUsed = typeof raw.sequenceUsed === "number" && Number.isFinite(raw.sequenceUsed)
      ? Math.max(0, Math.round(raw.sequenceUsed))
      : Boolean(raw.sequenceUsed);
    const auto80HeldRaw = raw.auto80Held !== undefined ? raw.auto80Held : (raw.auto80 ? raw.auto80.held : null);
    const auto80Held = auto80HeldRaw !== undefined ? auto80HeldRaw : null;
    const teamPass = raw.teamPass && typeof raw.teamPass === "object" ? Object.assign({}, raw.teamPass) : null;
    const day82 = raw.day82 && typeof raw.day82 === "object" ? Object.assign({}, raw.day82) : null;

    const rawCo = raw.claimOrder && typeof raw.claimOrder === "object" ? raw.claimOrder : null;
    const claimOrder = rawCo ? {
      orderMatters: Boolean(rawCo.orderMatters),
      takeOrder: Array.isArray(rawCo.takeOrder)
        ? rawCo.takeOrder.map((entry) => {
            if (typeof entry === "number" && Number.isFinite(entry)) {
              const b0 = Math.trunc(entry);
              return { bay: b0, bay1: b0 + 1, bayDisplay: b0 + 1, theme: "", fossilCount: 0, shinyCount: 0, freshShinyCount: 0 };
            }
            if (!entry || typeof entry !== "object") return null;
            const b0 = isValidNum(entry.bay) ? Math.trunc(Number(entry.bay)) : null;
            const b1 = isValidNum(entry.bay1)
              ? Math.trunc(Number(entry.bay1))
              : (isValidNum(entry.bayDisplay) ? Math.trunc(Number(entry.bayDisplay)) : (b0 != null ? b0 + 1 : null));
            if (b1 == null) return null;
            return {
              bay: b0 != null ? b0 : (b1 - 1),
              bay1: b1,
              bayDisplay: b1,
              theme: String(entry.theme || ""),
              fossilCount: isValidNum(entry.fossilCount ?? entry.fossils) ? Math.max(0, Math.round(Number(entry.fossilCount ?? entry.fossils))) : 0,
              shinyCount: isValidNum(entry.shinyCount) ? Math.max(0, Math.round(Number(entry.shinyCount))) : 0,
              freshShinyCount: isValidNum(entry.freshShinyCount) ? Math.max(0, Math.round(Number(entry.freshShinyCount))) : 0
            };
          }).filter(Boolean)
        : []
    } : { orderMatters: false, takeOrder: [] };

    const rawConflicts = Array.isArray(raw.megaConflicts)
      ? raw.megaConflicts
      : (Array.isArray(raw.conflicts) ? raw.conflicts : []);
    const megaConflicts = rawConflicts.map((c) => ({
      status: String(c.status || "ready"),
      megaKey: String(c.megaKey || c.key || ""),
      stoneName: String(c.stoneName || c.megaName || c.megaKey || "Mega 石"),
      monName: String(c.monName || c.targetName || c.name || "规划队员"),
      targetUid: String(c.targetUid || c.uid || ""),
      holderUid: String(c.holderUid || ""),
      holderName: String(c.holderName || "其他宝可梦"),
      holderId: c.holderId ?? null,
      holderWhere: String(c.holderWhere || ""),
      canAutoUnmega: c.canAutoUnmega !== undefined ? Boolean(c.canAutoUnmega) : true,
      holderBusyReason: String(c.holderBusyReason || ""),
      shiny: Boolean(c.shiny),
      bay: c.bay != null ? Number(c.bay) : null,
      order: c.order != null ? Number(c.order) : null
    }));

    const rawDs = raw.dispatchStatus && typeof raw.dispatchStatus === "object" ? raw.dispatchStatus : null;
    const dispatchStatus = rawDs ? {
      active: Boolean(rawDs.active),
      mode: String(rawDs.mode || ""),
      step: isValidNum(rawDs.step) ? Math.max(0, Math.round(Number(rawDs.step))) : 0,
      total: isValidNum(rawDs.total) ? Math.max(0, Math.round(Number(rawDs.total))) : slots.length,
      currentBay: isValidNum(rawDs.currentBay) ? Math.round(Number(rawDs.currentBay)) : null,
      message: String(rawDs.message || ""),
      done: Boolean(rawDs.done),
      error: String(rawDs.error || ""),
      stoppedByReceiptMismatch: Boolean(rawDs.stoppedByReceiptMismatch),
      updatedAt: Number(rawDs.updatedAt || 0) || 0
    } : null;

    const rawPi = raw.progressInfo && typeof raw.progressInfo === "object" ? raw.progressInfo : null;
    const progressInfo = rawPi ? {
      stage: String(rawPi.stage || ""),
      used: isValidNum(rawPi.used) ? Math.max(0, Math.round(Number(rawPi.used))) : 0,
      total: isValidNum(rawPi.total) ? Math.max(0, Math.round(Number(rawPi.total))) : 0,
      pct: isValidNum(rawPi.pct) ? Math.max(0, Math.min(100, Math.round(Number(rawPi.pct)))) : 0,
      parallel: isValidNum(rawPi.parallel) ? Math.max(0, Math.round(Number(rawPi.parallel))) : 0,
      beganAt: isValidNum(rawPi.beganAt) ? Number(rawPi.beganAt) : 0
    } : null;

    return {
      day: String(raw.day || ""),
      running: Boolean(raw.running),
      progress: raw.progress ?? null,
      progressInfo,
      error: String(raw.error || ""),
      valid: raw.valid !== undefined ? Boolean(raw.valid) : slots.length > 0,
      staging: Boolean(raw.staging),
      goal,
      precision,
      useFriends,
      friends: raw.friends !== undefined ? raw.friends : null,
      online: raw.online !== undefined ? (raw.online === null ? null : Boolean(raw.online)) : (raw.planOnline !== undefined ? Boolean(raw.planOnline) : null),
      n0,
      planOnline,
      config,
      pendingOrder,
      sequenceUsed,
      auto80Held,
      teamPass,
      day82,
      claimOrder,
      elapsedMs: isValidNum(raw.elapsedMs) ? Number(raw.elapsedMs) : null,
      dispatchStatus,
      slots,
      projection: {
        geodes: projGeodes,
        candy: projCandy,
        remainingRuns,
        sentToday,
        collectedToday,
        perDay,
        todayEarned,
        fullDayTotal,
        orderList
      },
      megaConflicts,
      updatedAt: Number(raw.updatedAt || raw.ts || 0) || 0
    };
  }

  function renderUndergroundTabHtml(state) {
    const dayContext = undergroundDayContext(state);
    const { ug, nowMs, daySent: ugSentToday, dayPerDay: ugPerDay } = dayContext;
    const qol = normalizeQolPrefs(state.qolPrefs);
    const autoUnmega = Boolean(qol.autoUnmegaForUnderground);
    const hasPlan = ug.valid && ug.slots.length > 0;
    const liveBaysHtml = renderLiveUndergroundSectionHtml(state, nowMs);
    const hasLiveBays = Boolean(liveBaysHtml);
    const unresolvedConflicts = ug.megaConflicts.filter((c) => c.status === "blocked_by_other" || c.status === "need_equip");
    const blockedConflicts = ug.megaConflicts.filter((c) => c.status === "blocked_by_other");

    const goalOptionKeys = new Set(UG_GOAL_OPTIONS.map((g) => g.key));
    const goalOptionsHtml = UG_GOAL_OPTIONS.map((g) => `
      <option value="${escHtml(g.key)}" ${ug.goal === g.key ? "selected" : ""}>${escHtml(g.label)}</option>
    `).join("") + (!goalOptionKeys.has(ug.goal) && ug.goal ? `<option value="${escHtml(ug.goal)}" selected>${escHtml(ug.goal)}</option>` : "");

    const precisionOptionsHtml = UG_PRECISION_OPTIONS.map((p) => `
      <option value="${escHtml(p.key)}" ${ug.precision === p.key ? "selected" : ""}>${escHtml(p.label)}</option>
    `).join("");

    let progressText = "正在准备并行计算引擎…";
    let progressPct = 0;
    let progressIndeterminate = true;
    const pi = ug.progressInfo;
    if (pi && (pi.total > 0 || pi.stage)) {
      const stageLabel = pi.stage || "规划计算中";
      const parTag = pi.parallel >= 2 ? ` · ${pi.parallel}线程` : "";
      const secTag = pi.beganAt > 0 ? ` · ${Math.max(0, Math.round((Date.now() - pi.beganAt) / 1000))}s` : "";
      if (pi.total > 0 && pi.used > 0) {
        progressPct = Math.max(1, Math.min(100, Math.round((pi.used / pi.total) * 100)));
        progressIndeterminate = false;
        progressText = `${stageLabel} ${pi.used} / ${pi.total}${parTag}${secTag}`;
      } else {
        progressPct = 12;
        progressIndeterminate = true;
        progressText = `${stageLabel}${parTag}${secTag}`;
      }
    } else if (typeof ug.progress === "string" && ug.progress.trim()) {
      progressText = ug.progress.trim();
      const fracMatch = progressText.match(/(\d+)\s*\/\s*(\d+)/);
      if (fracMatch) {
        const done = Number(fracMatch[1]);
        const tot = Number(fracMatch[2]);
        if (tot > 0 && done > 0) {
          progressPct = Math.max(1, Math.min(100, Math.round((done / tot) * 100)));
          progressIndeterminate = false;
        } else {
          progressPct = 12;
          progressIndeterminate = true;
        }
      } else {
        progressPct = 12;
        progressIndeterminate = true;
      }
    } else if (typeof ug.progress === "number" && Number.isFinite(ug.progress)) {
      progressPct = Math.max(1, Math.min(100, Math.round(ug.progress <= 1 ? ug.progress * 100 : ug.progress)));
      progressIndeterminate = false;
      progressText = `正在计算地下规划… ${progressPct}%`;
    } else if (ug.progress && typeof ug.progress === "object") {
      if (ug.progress.text || ug.progress.stage) progressText = String(ug.progress.text || ug.progress.stage);
      if (isValidNum(ug.progress.pct)) {
        progressPct = Math.max(1, Math.min(100, Math.round(Number(ug.progress.pct))));
        progressIndeterminate = false;
      } else if (isValidNum(ug.progress.done) && isValidNum(ug.progress.total) && Number(ug.progress.total) > 0) {
        progressPct = Math.max(1, Math.min(100, Math.round((Number(ug.progress.done) / Number(ug.progress.total)) * 100)));
        progressIndeterminate = false;
        if (!ug.progress.text) progressText = `${ug.progress.stage || "规划计算中"} (${ug.progress.done}/${ug.progress.total})`;
      }
    }

    const ugDayExhausted = ugSentToday != null && ugPerDay > 0 && ugSentToday >= ugPerDay;

    const statusChipHtml = ug.running
      ? `<span class="chip chip-cobalt">计算中…</span>`
      : (hasPlan
          ? `<span class="chip chip-teal num">已就绪 · ${ug.slots.length} 洞</span>`
          : (ugDayExhausted
              ? `<span class="chip chip-teal num">今日已派满 ${ugSentToday}/${ugPerDay}</span>`
              : `<span class="chip">待生成</span>`));

    const displayN0 = ug.n0 != null
      ? ug.n0
      : (isValidNum(state && state.save && state.save.under && state.save.under.n)
        ? Math.trunc(Number(state.save.under.n))
        : null);
    const modePillHtml = ug.config.effectiveOnline
      ? `<span class="ug-mode-pill is-online">多次随机期望</span>`
      : `<span class="ug-mode-pill is-local num">本地精确序号${displayN0 != null ? ` #${displayN0}` : ""}</span>`;

    const fastOrUnstableWarnHtml = (ug.config.precision === "fast" || ug.config.stableDay === false) ? `
      <div class="ug-order-warn is-amber" id="ugFastOrderWarn">
        <div>⚠️ 当前已关闭完整派遣顺序与跨洞优化（${ug.config.precision === "fast" ? "极速档" : "未开启全天优化"}），预计层数与晶洞奖励未做顺序精排。</div>
        <button type="button" class="btn btn-sm" data-action="ug-enable-standard" ${ug.running ? "disabled" : ""}>切回标准档</button>
      </div>
    ` : "";

    const renderSelectOpts = (options, selectedKey) => options.map((opt) => `
      <option value="${escHtml(opt.key)}" ${selectedKey === opt.key ? "selected" : ""}>${escHtml(opt.label)}</option>
    `).join("");

    const advDrawerHtml = `
      <details class="ug-adv-drawer" data-ug-keep="adv-drawer">
        <summary class="ug-adv-summary">⚙️ 高级策略</summary>
        <div class="ug-adv-grid">
          <label class="ug-adv-check">
            <input type="checkbox" id="ugStableDayToggle" ${ug.config.stableDay ? "checked" : ""} ${ug.running ? "disabled" : ""}>
            <span>全天顺序与跨洞优化</span>
          </label>
          <label class="ug-adv-field">
            <span>模拟模式</span>
            <select id="ugFloorModeSelect" aria-label="地下模拟模式" ${ug.running ? "disabled" : ""}>
              ${renderSelectOpts(UG_FLOOR_MODE_OPTIONS, ug.config.floorMode)}
            </select>
          </label>
          <label class="ug-adv-field">
            <span>补派节奏</span>
            <select id="ugCadenceSelect" aria-label="地下补派节奏" ${ug.running ? "disabled" : ""}>
              ${renderSelectOpts(UG_CADENCE_OPTIONS, ug.config.cadence81)}
            </select>
          </label>
          <label class="ug-adv-field">
            <span>后续预留</span>
            <select id="ugReserveModeSelect" aria-label="地下后续预留策略" ${ug.running ? "disabled" : ""}>
              ${renderSelectOpts(UG_RESERVE_MODE_OPTIONS, ug.config.reserveMode)}
            </select>
          </label>
          <label class="ug-adv-field">
            <span>远古洞穴</span>
            <select id="ugAncientModeSelect" aria-label="远古洞穴派遣策略" ${ug.running ? "disabled" : ""}>
              ${renderSelectOpts(UG_THEME_MODE_OPTIONS, ug.config.ancientMode)}
            </select>
          </label>
          <label class="ug-adv-field">
            <span>幽暗洞穴</span>
            <select id="ugDarkModeSelect" aria-label="幽暗洞穴派遣策略" ${ug.running ? "disabled" : ""}>
              ${renderSelectOpts(UG_THEME_MODE_OPTIONS, ug.config.darkMode)}
            </select>
          </label>
        </div>
      </details>
    `;

    // Card 1: Control Bar + Explicit Opt-in Auto-Unmega Switch Box
    const card1Html = `
      <div class="card" id="ugControlCard">
        <div class="card-title-row">
          <h2 class="card-title">每日规划</h2>
          <div class="utility-group">
            ${modePillHtml}
            ${statusChipHtml}
          </div>
        </div>
        <div class="ug-controls-grid">
          <label class="qol-field">
            <span class="qol-field-label">规划目标</span>
            <select id="ugGoalSelect" class="qol-select" aria-label="地下洞窟规划目标" ${ug.running ? "disabled" : ""}>
              ${goalOptionsHtml}
            </select>
          </label>
          <div class="ug-friend-toggle-wrap">
            <span class="ug-friend-toggle-label">好友助战</span>
            <label class="switch">
              <input type="checkbox" id="ugUseFriendsToggle" ${ug.useFriends ? "checked" : ""} ${ug.running ? "disabled" : ""}>
              <span class="slider"></span>
            </label>
          </div>
        </div>
        <div class="ug-precision-row">
          <label class="qol-field">
            <span class="qol-field-label">计算精度</span>
            <select id="ugPrecisionSelect" class="qol-select" aria-label="地下洞窟规划精度" ${ug.running ? "disabled" : ""}>
              ${precisionOptionsHtml}
            </select>
          </label>
        </div>
        ${fastOrUnstableWarnHtml}
        <div class="ug-run-row">
          <button type="button" class="ug-run-btn" data-action="ug-plan-run" ${ug.running ? "disabled" : ""}>
            ${ug.running ? "⏳ 计算中…" : "⚡ 生成今日规划"}
          </button>
          ${ug.running ? `<button type="button" class="btn btn-sm btn-danger" data-action="ug-plan-cancel" title="中止计算">⏹ 停止</button>` : ""}
          <button type="button" class="btn btn-sm" data-action="ug-plan-refresh" title="同步游戏页状态">🔄 同步</button>
        </div>
        ${advDrawerHtml}

        ${ug.running ? `
          <div class="ug-progress-box">
            <div class="ug-progress-head">
              <span>${escHtml(progressText)}</span>
              <span class="num">${progressIndeterminate ? "预热中" : `${progressPct}%`}</span>
            </div>
            <div class="ug-progress-track">
              <div class="ug-progress-fill${progressIndeterminate ? " is-indeterminate" : ""}" style="width:${progressPct}%"></div>
            </div>
          </div>
        ` : ""}

        ${ug.error ? `<div class="ug-error-box">⚠️ ${escHtml(ug.error)}</div>` : ""}

        <div class="ug-optin-box ${autoUnmega ? "is-enabled" : ""}" id="ugAutoUnmegaBox">
          <div class="ug-optin-head">
            <div class="ug-optin-title-wrap">
              <span class="ug-optin-title">出发前自动拆装 Mega 石</span>
              <span class="chip ${autoUnmega ? "chip-gold" : ""}">${autoUnmega ? "已开启" : "关闭"}</span>
            </div>
            <label class="switch">
              <input type="checkbox" id="ugAutoUnmegaToggle" data-qol-pref="autoUnmegaForUnderground" ${autoUnmega ? "checked" : ""}>
              <span class="slider"></span>
            </label>
          </div>
          <p class="ug-optin-copy">
            ${autoUnmega
              ? "开启：出发前自动备份并拆装冲突 Mega 石。"
              : "关闭：仅列出冲突清单，手动装好后再出发。"}
          </p>
        </div>
      </div>
    `;

    const ugAutoTopHtml = renderUndergroundAutoCardHtml(state, { inAutofarm: false, dayContext });

    // Empty State (Live Bays STILL render right below Card 1!)
    if (!hasPlan) {
      return `
        <div class="section-stack">
          ${ugAutoTopHtml}
          ${card1Html}
          ${liveBaysHtml}
          ${ug.running ? "" : (ugDayExhausted ? `
            <div class="ug-empty-compact" id="ugEmptyCard">
              <span class="ug-empty-compact-text">✅ 今日 ${ugSentToday}/${ugPerDay} 趟地下探险已全部派出 — 等待游戏日重置（巴黎午夜）后开启下一日规划</span>
            </div>
          ` : (hasLiveBays ? `
            <div class="ug-empty-compact" id="ugEmptyCard">
              <span class="ug-empty-compact-text">⛏️ 尚未生成今日规划 — 可随时点击上方「生成今日规划」计算下一轮最优方案</span>
            </div>
          ` : `
            <div class="card ug-empty-card" id="ugEmptyCard">
              <div class="ug-empty-ico" aria-hidden="true">⛏️</div>
              <h3 class="ug-empty-title">尚未生成今日规划</h3>
              <p class="ug-empty-desc">自动计算最优起点层数、晶洞收益与出发顺序。</p>
              <button type="button" class="ug-run-btn" data-action="ug-plan-run">⚡ 生成今日规划</button>
            </div>
          `))}
        </div>
      `;
    }

    // Card 2: Daily Reward Summary & Recommended Dispatch Order
    const g = ug.projection.geodes;
    const orderStepsHtml = ug.slots.map((sl, i) => `
      ${i > 0 ? `<span class="ug-order-arrow" aria-hidden="true">→</span>` : ""}
      <span class="ug-order-step num">
        <span class="ug-order-step-idx">#${sl.order}</span>
        <span>洞${sl.bay1}</span>
        <span class="ug-order-step-floor">(从 ${sl.from != null ? `${sl.from} 层` : "最优层"})</span>
      </span>
    `).join("");

    const po = ug.pendingOrder;
    let outOfOrderWarnHtml = "";
    if (po?.outOfOrder && !ugDayExhausted && ug.projection.remainingRuns > 0) {
      const nextPart = po.next && po.next.bay1 != null
        ? `洞${po.next.bay1}${po.expectedRunN != null ? ` (#${po.expectedRunN})` : ""}`
        : (po.expectedRunN != null ? `序号 #${po.expectedRunN}` : "计划队列首洞");
      const actualPart = po.actualRunN != null ? `当前序号 #${po.actualRunN}` : "";
      const reasonPart = po.reason === "runN" ? "序号已漂移" : "已失序";
      const warnCopy = actualPart
        ? `计划下一洞为 ${nextPart}，${actualPart} / ${reasonPart}，层数与奖励预测将变化。`
        : `计划下一洞为 ${nextPart}，${reasonPart}，层数与奖励预测将变化。`;
      outOfOrderWarnHtml = `
        <div class="ug-order-warn is-danger" id="ugOutOfOrderWarn" role="alert">
          <div>⚠️ ${escHtml(warnCopy)}</div>
          <button type="button" class="btn btn-sm" data-action="ug-plan-run" ${ug.running ? "disabled" : ""}>重新规划</button>
        </div>
      `;
    }

    const seqPills = [];
    if (typeof ug.sequenceUsed === "number" && ug.sequenceUsed > 0) {
      seqPills.push(`<span class="ug-seq-pill num">🧩 已校正在途共享石板 ×${ug.sequenceUsed}</span>`);
    } else if (ug.sequenceUsed === true) {
      seqPills.push(`<span class="ug-seq-pill">🧩 已校正在途共享石板</span>`);
    }
    const auto80Count = typeof ug.auto80Held === "number"
      ? ug.auto80Held
      : (ug.auto80Held && typeof ug.auto80Held === "object" && isValidNum(ug.auto80Held.held)
        ? Math.round(Number(ug.auto80Held.held))
        : (ug.auto80Held === true ? 1 : 0));
    if (auto80Count > 0) {
      seqPills.push(`<span class="ug-seq-pill num">⏸ 远古/幽暗暂缓 ${auto80Count} 队</span>`);
    }
    if (ug.teamPass && ug.teamPass.changed) {
      const gainStr = isValidNum(ug.teamPass.gain) && Number(ug.teamPass.gain) > 0
        ? ` +${formatUgNum(ug.teamPass.gain, 1)}分`
        : "";
      seqPills.push(`<span class="ug-seq-pill num">🔄 跨洞换队优化${escHtml(gainStr)}</span>`);
    }
    if (ug.day82 && ug.day82.changed) {
      seqPills.push(`<span class="ug-seq-pill">📅 全日序号重排</span>`);
    }
    const seqMetaRowHtml = seqPills.length > 0
      ? `<div class="ug-seq-meta-row">${seqPills.join("")}</div>`
      : "";

    const orderModeNoteText = ug.planOnline
      ? "多次随机期望模式：同队各起点期望分不随本地序号变化，相同期望下按本地模拟掉落排定先后。"
      : `本地精确序号模式：派遣顺序直接决定每洞分配的种子 ${displayN0 != null ? `#${displayN0}/#${displayN0 + 1}…` : "#n0/#n0+1…"}，从而改变层数、最优起点与奖励。`;

    const orderListHtml = ug.projection.orderList.length > 0 ? `
      <details class="ug-order-compare" data-ug-keep="order-compare">
        <summary>查看出发顺序对比（共 ${ug.projection.orderList.length} 种排序方案）</summary>
        <div class="ug-order-note">${escHtml(orderModeNoteText)}</div>
        <div class="ug-order-compare-list">
          ${ug.projection.orderList.map((item, idx) => {
            const isBest = Boolean(item.isBest || idx === 0);
            const baysLabel = item.bays.length > 0
              ? item.bays.map((b, bi) => {
                  const st = item.starts[bi];
                  return st != null ? `洞${b}(${st}F)` : `洞${b}`;
                }).join(" → ")
              : (item.label || item.text || `方案 #${idx + 1}`);
            const summaryParts = [];
            if (item.score != null) summaryParts.push(`${formatUgNum(item.score, 1)}分`);
            if (item.floors != null) summaryParts.push(`${formatUgNum(item.floors, 1)}层`);
            if (item.geodes) {
              if (item.geodes.supreme > 0) summaryParts.push(`至尊 ${formatUgNum(item.geodes.supreme)}`);
              if (item.geodes.legend > 0) summaryParts.push(`传说 ${formatUgNum(item.geodes.legend)}`);
              if (item.geodes.rare > 0) summaryParts.push(`稀有 ${formatUgNum(item.geodes.rare)}`);
            }
            if (item.candy != null && item.candy > 0) summaryParts.push(`糖果 ${formatUgNum(item.candy)}`);

            let deltaHtml = "";
            if (!isBest) {
              const deltaParts = [];
              if (item.deltaScore != null && Math.abs(item.deltaScore) >= 0.05) {
                deltaParts.push(`${item.deltaScore > 0 ? "+" : ""}${formatUgNum(item.deltaScore, 1)}分`);
              }
              if (item.deltaFloors != null && Math.abs(item.deltaFloors) >= 0.05) {
                deltaParts.push(`${item.deltaFloors > 0 ? "+" : ""}${formatUgNum(item.deltaFloors, 1)}层`);
              }
              if (deltaParts.length > 0) {
                const negCls = (item.deltaScore != null && item.deltaScore < -0.05) || (item.deltaScore == null && item.deltaFloors != null && item.deltaFloors < -0.05)
                  ? " is-neg"
                  : ((item.deltaScore != null && item.deltaScore > 0.05) ? " is-pos" : "");
                deltaHtml = `<span class="ug-order-delta${negCls} num">${escHtml(deltaParts.join(" / "))}</span>`;
              } else if (item.deltaScore === 0) {
                deltaHtml = `<span class="ug-order-delta num">同分</span>`;
              }
            }

            const hasLocalTie = (typeof item.localTie === "number" && item.localTie > 0) || item.localTie === true;
            const tieBadgeHtml = hasLocalTie
              ? `<span class="ug-order-tie-badge num">${typeof item.localTie === "number" ? `本地打平 ${formatUgNum(item.localTie, 1)}` : "本地打平"}</span>`
              : "";

            return `
              <div class="ug-order-row ${isBest ? "is-best" : ""}">
                <div class="ug-order-bays num">${isBest ? "★ " : ""}${escHtml(baysLabel)}</div>
                <div class="ug-order-metrics num">
                  <span>${escHtml(summaryParts.join(" · ") || "—")}</span>
                  ${deltaHtml}
                  ${tieBadgeHtml}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </details>
    ` : "";

    const projRemRuns = ug.projection.remainingRuns > 0 ? ug.projection.remainingRuns : ug.slots.length;
    const isMultiRoundProj = projRemRuns > ug.slots.length;
    const collectedRuns = Math.max(0, Number(ug.projection.collectedToday) || 0);
    const projMetaChips = [
      `<span class="chip chip-cobalt num">本轮规划 ${ug.slots.length} 洞</span>`,
      `<span class="chip ${isMultiRoundProj ? "chip-gold" : "chip-teal"} num">今日余 ${projRemRuns} 趟预计</span>`
    ];
    if (ugSentToday != null) {
      projMetaChips.push(`<span class="chip num">今日已派 ${ugSentToday}/${ugPerDay}</span>`);
    }
    if (ug.updatedAt) {
      projMetaChips.push(`<span class="chip">${escHtml(formatRelTime(ug.updatedAt, state.now))}</span>`);
    }

    const summaryTilesHtml = [
      { icon: "geode-mega", name: "至尊晶洞", val: g.supreme, tone: "is-supreme" },
      { icon: "geode-legendary", name: "传说晶洞", val: g.legend, tone: "is-legend" },
      { icon: "geode-rare", name: "稀有晶洞", val: g.rare, tone: "is-rare" },
      { icon: "geode-uncommon", name: "罕见晶洞", val: g.uncommon, tone: "is-uncommon" },
      { icon: "geode-common", name: "普通晶洞", val: g.common, tone: "is-common" },
      { icon: "rare-candy", name: "神奇糖果", val: ug.projection.candy, tone: "is-candy" }
    ].map((item) => {
      const cntTxt = formatUgNum(item.val);
      const isZero = Number(item.val) <= 0;
      return renderUgLootTileHtml({
        iconUrl: resolveUgIconUrl(item.icon, state),
        nameCn: item.name,
        countText: cntTxt,
        tooltip: `${item.name} ×${cntTxt}`,
        toneCls: `is-summary ${item.tone}${isZero ? " is-zero" : ""}`
      });
    }).join("");

    let projSubHtml = "";
    if (isMultiRoundProj) {
      projSubHtml = `<p class="card-sub">以下为今日余 ${projRemRuns} 趟预计${collectedRuns > 0 ? `（不含已领 ${collectedRuns} 趟）` : ""}（本轮先发 ${ug.slots.length} 洞）。</p>`;
    } else if (collectedRuns > 0) {
      projSubHtml = `<p class="card-sub">以下仅统计今日余 ${projRemRuns} 趟预计（不含今日已领 ${collectedRuns} 趟）。</p>`;
    }

    const fd = ug.projection.fullDayTotal;
    const fullDayNoteHtml = fd && collectedRuns > 0
      ? `<p class="card-sub num mt-6">全天合计（已领 ${collectedRuns} 趟 + 余 ${projRemRuns} 趟预计）：至尊 ${formatUgNum(fd.geodes.supreme)} · 传说 ${formatUgNum(fd.geodes.legend)} · 稀有 ${formatUgNum(fd.geodes.rare)} · 糖果 ${formatUgNum(fd.candy)}</p>`
      : "";

    const card2Html = `
      <div class="card card-cobalt" id="ugSummaryCard">
        <div class="card-title-row">
          <h2 class="card-title">今日收益与出发顺序</h2>
          <div class="utility-group">${projMetaChips.join("")}</div>
        </div>
        ${outOfOrderWarnHtml}
        ${projSubHtml}
        <div class="ug-reward-grid">${summaryTilesHtml}</div>
        ${fullDayNoteHtml}
        ${seqMetaRowHtml}
        <div class="ug-order-section">
          <div class="ug-order-heading">推荐出发顺序</div>
          <div class="ug-order-track">${orderStepsHtml}</div>
          ${orderListHtml}
        </div>
      </div>
    `;

    // Card 3: Mega Stone Readiness Check & One-Click Dispatch
    const unautoableConflicts = blockedConflicts.filter((c) => c.canAutoUnmega === false);
    const hasUnautoableConflict = unautoableConflicts.length > 0;
    const ds = ug.dispatchStatus;
    const dsActive = Boolean(ds && ds.active);
    const dsStep = ds ? Math.max(1, ds.step || 1) : 1;
    const dsTotal = ds ? Math.max(dsStep, ds.total || ug.slots.length || 1) : (ug.slots.length || 1);
    const dsPct = dsActive ? Math.max(10, Math.min(100, Math.round((dsStep / dsTotal) * 100))) : 0;

    const liveDispatchBannerHtml = dsActive ? `
      <div class="ug-live-dispatch-banner" id="ugLiveDispatchBanner">
        <div class="ug-progress-head">
          <span>🚀 正在按序派发第 ${dsStep}/${dsTotal} 洞${ds.message ? `：${escHtml(ds.message)}` : "…"}</span>
          <span class="num">${dsPct}%</span>
        </div>
        <div class="ug-progress-track">
          <div class="ug-progress-fill" style="width:${dsPct}%"></div>
        </div>
      </div>
    ` : (ds && ds.error ? `
      <div class="ug-error-box">⚠️ 派发中断：${escHtml(ds.error)}</div>
    ` : "");

    let megaListHtml = "";
    if (ug.megaConflicts.length > 0) {
      megaListHtml = `
        <div class="ug-mega-list">
          ${ug.megaConflicts.map((c) => {
            const cls = c.status === "ready" ? "is-ready" : (c.status === "need_equip" ? "is-need-equip" : "is-blocked");
            const isBusyBlocked = c.status === "blocked_by_other" && c.canAutoUnmega === false;
            const statusText = c.status === "ready"
              ? "✅ 已就绪"
              : (c.status === "need_equip"
                  ? "⚡ 库存待装备"
                  : `⚠️ 正装在 [${c.holderName || "其他宝可梦"}] 身上${c.holderWhere && c.holderWhere !== "pc" ? `（${c.holderWhere}）` : ""}`);
            const slotRef = c.order != null ? `#${c.order}${c.bay != null ? ` 洞${c.bay + 1}` : ""}` : (c.bay != null ? `洞${c.bay + 1}` : "");
            const busyReason = c.holderBusyReason || (isBusyBlocked ? "持有者当前处于忙碌/远征状态，无法自动卸下超级石。" : "");
            return `
              <div class="ug-mega-item ${cls}${isBusyBlocked ? " is-unautoable" : ""}">
                <div class="ug-mega-main">
                  <div class="ug-mega-name">${c.shiny ? "★ " : ""}${escHtml(c.stoneName)} → ${escHtml(c.monName)}</div>
                  ${slotRef ? `<div class="ug-mega-sub">需求位置：${escHtml(slotRef)}</div>` : ""}
                  ${isBusyBlocked && busyReason ? `<div class="ug-busy-badge">🚫 ${escHtml(busyReason)}</div>` : ""}
                </div>
                <span class="ug-mega-status">${escHtml(statusText)}</span>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else {
      megaListHtml = `
        <div class="chip-row mt-6">
          <span class="chip chip-teal">✅ Mega 石已就绪</span>
        </div>
      `;
    }

    const dispatchNoticeHtml = state.ugDispatchNotice ? `
      <div class="ug-dispatch-notice">
        <div><strong>⚠️ ${escHtml(state.ugDispatchNotice)}</strong></div>
        <div class="btn-row mt-6">
          <button type="button" class="btn btn-sm btn-primary" data-action="ug-plan-refresh">🔄 我已装好，重新检查</button>
          <button type="button" class="btn btn-sm" data-action="ug-dismiss-notice">知道了</button>
        </div>
      </div>
    ` : "";

    const dispatchConfirmHtml = state.ugPendingConfirm ? `
      <div class="ug-dispatch-confirm">
        <div><strong>${hasUnautoableConflict ? "⚠️ 存在无法自动拆卸的远征中持有者" : "确认自动拆卸并出发？"}</strong></div>
        <div class="card-sub mt-4">
          ${hasUnautoableConflict
            ? `${unautoableConflicts.length} 颗超级石由远征中宝可梦持有，请先领回后再出发。`
            : `${unresolvedConflicts.length} 颗未就绪 Mega 石将先备份存档，再自动拆装并出发。`}
        </div>
        <div class="btn-row mt-8">
          <button type="button" class="btn btn-sm btn-danger" data-action="ug-dispatch-confirm-depart" ${hasUnautoableConflict ? "disabled" : ""}>确认备份、拆卸并出发</button>
          <button type="button" class="btn btn-sm" data-action="ug-dispatch-cancel-confirm">取消</button>
        </div>
      </div>
    ` : "";

    const isDispatchBusy = Boolean(state.ugDispatching || dsActive || ug.running);
    const card3Html = `
      <div class="card ${unresolvedConflicts.length > 0 ? "card-gold" : "card-teal"}" id="ugDispatchCard">
        <div class="card-title-row">
          <h2 class="card-title">Mega 石就绪检查 &amp; 一键出发</h2>
          <span class="chip ${dsActive ? "chip-cobalt" : (unresolvedConflicts.length > 0 ? "chip-gold" : "chip-teal")} num">
            ${dsActive ? `派发中 ${dsStep}/${dsTotal}` : (unresolvedConflicts.length > 0 ? `待处理 ${unresolvedConflicts.length} 颗` : "全部就绪")}
          </span>
        </div>
        ${liveDispatchBannerHtml}
        ${megaListHtml}
        ${dispatchNoticeHtml}
        ${dispatchConfirmHtml}
        <div class="ug-dispatch-actions">
          <button type="button" class="btn btn-sm btn-primary" data-action="ug-dispatch-depart" ${isDispatchBusy ? "disabled" : ""}>
            ${dsActive ? `⏳ 正在派发第 ${dsStep}/${dsTotal} 洞…` : (state.ugDispatching ? "⏳ 正在派发…" : "🚀 一键上阵并出发（按序）")}
          </button>
          <button type="button" class="btn btn-sm" data-action="ug-dispatch-stage" ${isDispatchBusy ? "disabled" : ""}>
            📋 仅一键上阵（不出发）
          </button>
          <button type="button" class="btn btn-sm" data-action="ug-plan-refresh" ${ug.running ? "disabled" : ""}>
            🔄 检查 Mega 状态
          </button>
        </div>
      </div>
    `;

    // Card 4: Per-Slot Detailed Plan Cards (in exact dispatch order #1, #2, #3...)
    const slotCardsHtml = ug.slots.map((sl) => {
      const rewardTiles = [];
      const planGeodeDefs = [
        { key: "supreme",  icon: "geode-mega",      name: "至尊晶洞", tone: "is-supreme" },
        { key: "legend",   icon: "geode-legendary", name: "传说晶洞", tone: "is-legend" },
        { key: "rare",     icon: "geode-rare",      name: "稀有晶洞", tone: "is-rare" },
        { key: "uncommon", icon: "geode-uncommon",  name: "罕见晶洞", tone: "is-uncommon" },
        { key: "common",   icon: "geode-common",    name: "普通晶洞", tone: "is-common" }
      ];
      for (const gd of planGeodeDefs) {
        const val = sl.geodes[gd.key];
        if (val > 0) {
          const cntTxt = formatUgNum(val);
          rewardTiles.push(renderUgLootTileHtml({
            iconUrl: resolveUgIconUrl(gd.icon, state),
            nameCn: gd.name,
            countText: cntTxt,
            tooltip: `${gd.name} ×${cntTxt}`,
            toneCls: gd.tone
          }));
        }
      }
      if (sl.candy > 0) {
        const cntTxt = formatUgNum(sl.candy);
        rewardTiles.push(renderUgLootTileHtml({
          iconUrl: resolveUgIconUrl("rare-candy", state),
          nameCn: "神奇糖果",
          countText: cntTxt,
          tooltip: `神奇糖果 ×${cntTxt}`,
          toneCls: "is-candy"
        }));
      }

      const tripMinRounded = sl.tripMin != null ? Math.max(1, Math.round(sl.tripMin)) : null;
      const planEtaClock = tripMinRounded != null ? formatUgEtaClock(nowMs + tripMinRounded * 60000, nowMs) : "";

      const teamHtml = sl.team.map((m, idx) => {
        const lentName = m.lent && typeof m.lent === "object" ? (m.lent.name || "好友") : (m.lent ? "好友" : "");
        const metaParts = [];
        if (m.level != null) metaParts.push(`Lv.${m.level}`);
        if (m.rank > 0) metaParts.push(`${m.rank}阶`);
        if (m.tasteText && m.tasteText.trim()) {
          metaParts.push(`口味 ${m.tasteText.trim()}`);
        } else if (m.tastePct != null && m.tastePct !== 0) {
          const sign = m.tastePct > 0 ? "+" : "";
          metaParts.push(`口味 ${sign}${formatUgNum(m.tastePct, 1)}%`);
        }
        return `
          <div class="ug-team-member">
            <div class="ug-member-left">
              <span class="ug-member-idx num">${idx + 1}</span>
              <div class="ug-member-info">
                <div class="ug-member-name">
                  <span>${m.shiny ? "★ " : ""}${escHtml(m.name)}</span>
                </div>
                ${metaParts.length > 0 ? `<div class="ug-member-meta">${escHtml(metaParts.join(" · "))}</div>` : ""}
              </div>
            </div>
            <div class="ug-member-tags">
              ${m.isMega ? `<span class="chip chip-purple">Mega</span>` : ""}
              ${m.shiny ? `<span class="chip chip-gold">闪光</span>` : ""}
              ${lentName ? `<span class="chip chip-teal">助战·${escHtml(lentName)}</span>` : ""}
            </div>
          </div>
        `;
      }).join("");

      const runBadgeHtml = !ug.planOnline && Number.isFinite(sl.runN)
        ? `<span class="ug-run-badge num">#${sl.runN}</span>`
        : "";
      const estFloors = (!ug.planOnline && sl.floors != null)
        ? sl.floors
        : (sl.meanFloors != null ? sl.meanFloors : sl.floors);

      const slotMetaPills = [];
      if (Array.isArray(sl.high81) && sl.high81.length > 0) {
        for (const hItem of sl.high81) {
          const tierLabel = hItem.t === 4 ? "至尊" : "传说";
          const floorSuffix = hItem.floor != null ? ` ${hItem.floor}F` : "";
          slotMetaPills.push(`<span class="ug-slot-pill is-high num">💎 ${tierLabel}${escHtml(floorSuffix)}</span>`);
        }
      }
      if (Array.isArray(sl.plates72) && sl.plates72.length > 0) {
        for (const pItem of sl.plates72) {
          const floorSuffix = pItem.floor != null ? ` ${pItem.floor}F` : "";
          slotMetaPills.push(`<span class="ug-slot-pill is-plate num">🪨 ${escHtml(pItem.name)}${escHtml(floorSuffix)}</span>`);
        }
      } else if (typeof sl.plates72 === "number" && sl.plates72 > 0) {
        slotMetaPills.push(`<span class="ug-slot-pill is-plate num">🪨 石板 ×${sl.plates72}</span>`);
      }
      if (Array.isArray(sl.fossils72) && sl.fossils72.length > 0) {
        for (const fItem of sl.fossils72) {
          const floorSuffix = fItem.floor != null ? ` ${fItem.floor}F` : "";
          slotMetaPills.push(`<span class="ug-slot-pill is-fossil num">🦴 ${escHtml(fItem.name)}${escHtml(floorSuffix)}</span>`);
        }
      } else if (typeof sl.fossils72 === "number" && sl.fossils72 > 0) {
        slotMetaPills.push(`<span class="ug-slot-pill is-fossil num">🦴 化石 ×${sl.fossils72}</span>`);
      }
      if (sl.nextHighFloor != null && Number.isFinite(sl.nextHighFloor) && sl.nextHighFloor > 0) {
        const gapTxt = (estFloors != null && sl.nextHighFloor > estFloors)
          ? `（差 ${Math.max(1, Math.round(sl.nextHighFloor - estFloors))} 层）`
          : "";
        slotMetaPills.push(`<span class="ug-slot-pill is-next num">🎯 下颗高阶 ${sl.nextHighFloor}F${escHtml(gapTxt)}</span>`);
      }
      const slotMetaPillsHtml = slotMetaPills.length > 0
        ? `<div class="ug-slot-meta-pills">${slotMetaPills.join("")}</div>`
        : "";

      const slotAltsHtml = Array.isArray(sl.alternatives) && sl.alternatives.length > 0 ? `
        <details class="ug-slot-alts" data-ug-keep="slot-alts-${sl.bay}">
          <summary>起点层对照（${sl.alternatives.length} 档）</summary>
          <div>
            <table class="ug-slot-alts-table">
              <thead>
                <tr>
                  <th>起点层</th>
                  <th>预计层数</th>
                  <th>评分</th>
                  <th>耗时</th>
                </tr>
              </thead>
              <tbody>
                ${sl.alternatives.map((alt) => {
                  const isSel = Boolean(alt.selected) || (sl.from != null && alt.from != null && Number(alt.from) === Number(sl.from));
                  const flVal = alt.floors != null ? alt.floors : alt.meanFloors;
                  const flText = flVal == null
                    ? "—"
                    : ((alt.from != null && flVal < alt.from) ? "未过" : `${formatUgNum(flVal, 1)}F`);
                  const scoreText = alt.score != null ? formatUgNum(alt.score, 1) : "—";
                  const tripText = alt.tripMin != null ? `${alt.tripMin}m` : "—";
                  const tipParts = [];
                  if (alt.sup > 0) tipParts.push(`至尊 ×${formatUgNum(alt.sup)}`);
                  if (alt.leg > 0) tipParts.push(`传说 ×${formatUgNum(alt.leg)}`);
                  if (alt.candy > 0) tipParts.push(`糖果 ×${formatUgNum(alt.candy)}`);
                  const rowTitle = tipParts.length ? ` title="${escHtml(tipParts.join(" · "))}"` : "";
                  return `
                    <tr class="${isSel ? "is-selected" : ""}"${rowTitle}>
                      <td class="num">${isSel ? "★ " : ""}${alt.from != null ? `${alt.from}F` : "—"}</td>
                      <td class="num">${escHtml(flText)}</td>
                      <td class="num">${escHtml(scoreText)}</td>
                      <td class="num">${escHtml(tripText)}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </details>
      ` : "";

      return `
        <div class="ug-slot-card" data-ug-order="${sl.order}" data-ug-bay="${sl.bay}">
          <div class="ug-slot-head">
            <div class="ug-slot-title-group">
              <span class="ug-order-badge">#${sl.order}</span>
              ${runBadgeHtml}
              <span class="ug-bay-pill num">洞 ${sl.bay1}</span>
              <span class="ug-theme-name">${escHtml(sl.themeName)}</span>
            </div>
            <div class="chip-row">
              ${sl.friendBonus > 0 ? `<span class="chip chip-teal num">好友 +${Math.round(sl.friendBonus * 100)}%</span>` : ""}
              ${sl.exact ? `<span class="chip chip-teal">精确模拟</span>` : ""}
            </div>
          </div>

          <div class="ug-floor-hero">
            <span class="ug-from-badge">从 ${sl.from != null ? `${sl.from} 层` : "推荐层"}出发</span>
            <div class="ug-floor-metrics">
              <span>预计到达 <strong>${estFloors != null ? `${formatUgNum(estFloors, 1)} 层` : "—"}</strong>${sl.p20Floors != null ? ` (P20: ${Math.round(sl.p20Floors)})` : ""}</span>
              <span>${tripMinRounded != null
                ? `耗时 <strong class="num">${tripMinRounded}m</strong> · <strong class="ug-plan-eta num" data-ug-plan-trip-min="${tripMinRounded}" data-ug-plan-eta="1">预计 ${escHtml(planEtaClock)} 完成</strong>`
                : `耗时 <strong>—</strong>`
              }</span>
            </div>
          </div>

          ${slotMetaPillsHtml}

          ${rewardTiles.length > 0
            ? `<div class="ug-slot-rewards ug-loot-wall is-planned">${rewardTiles.join("")}</div>`
            : `<div class="ug-live-no-res">晶洞明细待计算</div>`}

          <div class="ug-team-list">${teamHtml}</div>
          ${slotAltsHtml}
        </div>
      `;
    }).join("");

    return `
      <div class="section-stack">
        ${ugAutoTopHtml}
        ${card1Html}
        ${liveBaysHtml}
        ${card2Html}
        ${card3Html}
        <div class="ug-slots-stack" id="ugSlotsList">
          ${slotCardsHtml}
        </div>
      </div>
    `;
  }

  function renderAutoLineupCardHtml(state) {
    const prefs = normalizeAutoLineupPrefs(state.autoLineupPrefs);
    const totalModes = AUTO_LINEUP_MODES.length;
    const enabledCount = countEnabledAutoLineupModes(prefs);
    const badgeHtml = prefs.enabled
      ? `<span class="chip ${enabledCount > 0 ? "chip-teal" : ""} num">已开启 · ${enabledCount}/${totalModes} 模式</span>`
      : `<span class="chip">仅按钮手动触发</span>`;

    const modeItemsHtml = AUTO_LINEUP_MODES.map((m) => {
      const checked = Boolean(prefs.modes[m.key]);
      const disabledAttr = prefs.enabled ? "" : "disabled";
      const cls = `autolineup-mode-item${checked ? " is-checked" : ""}${prefs.enabled ? "" : " is-disabled"}`;
      return `
        <label class="${cls}">
          <input
            type="checkbox"
            class="autolineup-mode-cb"
            data-autolineup-mode="${escHtml(m.key)}"
            ${checked ? "checked" : ""}
            ${disabledAttr}
          >
          <span class="autolineup-mode-text">
            <span class="autolineup-mode-label">${escHtml(m.label)}</span>
            <span class="autolineup-mode-desc">${escHtml(m.desc)}</span>
          </span>
        </label>
      `;
    }).join("");

    return `
      <div class="card ${prefs.enabled ? "card-teal" : ""}" id="autoLineupCard">
        <div class="card-title-row">
          <h2 class="card-title">开战自动选队</h2>
          ${badgeHtml}
        </div>
        <div class="toggle-row autolineup-master-row">
          <div class="toggle-info">
            <div class="toggle-title">自动选队上阵</div>
            <div class="toggle-desc">仅自动选人，不自动开战、不改超级石，手点即退让。</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="autoLineupMasterToggle" data-autolineup-master="1" ${prefs.enabled ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="autolineup-modes-box ${prefs.enabled ? "" : "is-disabled"}">
          <div class="autolineup-modes-head">
            <span class="autolineup-modes-title">适用场景（${totalModes} 类）</span>
            <div class="utility-group">
              <button type="button" class="card-action-btn" data-action="autolineup-select-all" ${prefs.enabled ? "" : "disabled"}>全选</button>
              <button type="button" class="card-action-btn" data-action="autolineup-select-none" ${prefs.enabled ? "" : "disabled"}>全不选</button>
            </div>
          </div>
          <div class="autolineup-modes-grid">
            ${modeItemsHtml}
          </div>
        </div>
      </div>
    `;
  }

  const gameMeta = () => global.MegaDexOverlay?.META || { version: "0.6.422", bundle: "app.6dc1e3bcd9.js", build: "fee7176d66" };

  function renderLiveWorldStripHtml(plan, save) {
    const world = plan && plan.world;
    if (!world) return "";

    const paris = plan.paris;
    const wk = WEEKDAY_ZH[paris.weekday] || paris.weekday;
    const localPhase = plan.phase || (plan.localTime && plan.localTime.phase) || paris.phase;
    const localClock = `本地 ${formatLocalHHmm(plan.now)} · ${localPhase === "night" ? "夜晚" : "白天"}`;
    const pClock = `巴黎 ${wk} ${String(paris.hour).padStart(2, "0")}:${String(paris.minute).padStart(2, "0")}`;
    const slotRem = world.remainingMinInSlot != null ? world.remainingMinInSlot : paris.remainingMinInHour;
    const isOverride = Boolean(world.manualWeatherOverride);
    const overrideMeta = isOverride && typeof world.weather === "string" ? getWeatherMeta(world.weather) : null;

    const activeRaids = extractActiveRaids(plan);
    const cardCls = activeRaids.length > 0
      ? "card world-strip has-active-raid"
      : (isOverride ? "card world-strip is-override" : "card world-strip");

    const modeChipHtml = isOverride
      ? `<span class="chip chip-gold">手动模拟：${escHtml(overrideMeta.icon)} ${escHtml(overrideMeta.label)}</span>
         <button type="button" class="card-action-btn" data-action="clear-weather-override">恢复自动</button>`
      : (world.isDeterministic
          ? `<span class="chip chip-teal">自动演算 (v${escHtml(gameMeta().version)})</span>`
          : `<span class="chip">离线模式</span>`);

    const wxChips = [];
    if (!isOverride && world.weather && typeof world.weather === "object") {
      const curCh = save && save.adv && save.adv.chapter != null ? Math.floor(Number(save.adv.chapter)) : null;
      if (curCh != null && Number.isInteger(curCh) && world.weather[curCh]) {
        const curMeta = getWeatherMeta(world.weather[curCh]);
        wxChips.push(`<span class="chip chip-cobalt num">当前 Ch.${curCh}：${escHtml(curMeta.icon)} ${escHtml(curMeta.label)}</span>`);
      }
      const openWeatherMegas = (plan.megas?.items || []).filter(
        (m) => (m.category === "wild" || m.category === "spot") &&
          m.when && m.when !== "day" && m.when !== "night" &&
          m.windowOpenNow && m.status !== "done" && m.status !== "locked"
      );
      for (const m of openWeatherMegas.slice(0, 3)) {
        const wm = getWeatherMeta(m.when);
        wxChips.push(`<span class="chip chip-teal">${escHtml(wm.icon)} ${escHtml(m.stoneName)}开放</span>`);
      }
      if (wxChips.length === 0) {
        const wxCounts = {};
        for (const w of Object.values(world.weather)) {
          if (typeof w === "string" && w) wxCounts[w] = (wxCounts[w] || 0) + 1;
        }
        const topWx = Object.entries(wxCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
        for (const [wKey, cnt] of topWx) {
          const wm = getWeatherMeta(wKey);
          wxChips.push(`<span class="chip num">${escHtml(wm.icon)} ${escHtml(wm.label)} ${cnt}章</span>`);
        }
      }
    }

    let raidSectionHtml = "";
    if (activeRaids.length > 0) {
      const itemsHtml = activeRaids.map((r) => {
        const wm = getWeatherMeta(r.shinyOnly ? "shiny" : r.when);
        return `
          <div class="world-raid-item">
            <div>
              <div class="world-raid-name">${escHtml(wm.icon)} ${escHtml(r.stoneName)} <span class="chip num">Ch.${escHtml(r.chapter)}</span></div>
              <div class="world-raid-sub">${escHtml(r.routeZh || r.name)} · ${escHtml(wm.label)}${r.status === "done" ? " · 已双毕业" : ""}</div>
            </div>
            <span class="chip chip-red num">剩 ${escHtml(r.remainingMin)} 分</span>
          </div>
        `;
      }).join("");
      raidSectionHtml = `
        <div class="world-raid-banner">
          <div class="world-raid-banner-head">
            <span>🔥 正在活跃的章节 Mega 团本（${activeRaids.length}）</span>
            <span class="num">本时段剩 ${escHtml(slotRem)} 分</span>
          </div>
          <div class="world-raid-list">${itemsHtml}</div>
        </div>
      `;
    } else {
      const nextRaid = filterUpcomingForecastWindows(plan).find((w) => w.kind === "mega_raid" || w.kind === "raid" || w.kind === "story_raid");
      const nextHint = nextRaid
        ? `下一场：${escHtml(nextRaid.title)}（${escHtml(formatForecastLocalTime(nextRaid.startsAt, plan.now))} · ${escHtml(formatCountdownMin(Math.max(1, Math.ceil((nextRaid.startsAt - plan.now) / 60000))))}）`
        : "未来 72h 暂无未毕业章节团本";
      raidSectionHtml = `
        <div class="world-idle-row">
          <span>当前时段无活跃章节 Mega 团本</span>
          <span class="num">${nextHint}</span>
        </div>
      `;
    }

    return `
      <div class="${cardCls}" id="liveWorldStrip">
        <div class="world-clock-row">
          <div class="world-clocks">
            <span class="chip num">${escHtml(pClock)}</span>
            <span class="chip num">${escHtml(localClock)}</span>
            <span class="chip chip-cobalt num">本时段剩 ${escHtml(slotRem)} 分</span>
          </div>
          <div class="utility-group">
            ${modeChipHtml}
          </div>
        </div>
        ${wxChips.length ? `<div class="chip-row">${wxChips.join("")}</div>` : ""}
        ${raidSectionHtml}
      </div>
    `;
  }

  function renderForecast72hCardHtml(plan, state) {
    if (!plan || !plan.world) return "";
    const filtered = filterUpcomingForecastWindows(plan);
    const expanded = state.forecastExpanded !== false;
    const showAll = Boolean(state.forecastShowAll);
    const visible = showAll ? filtered : filtered.slice(0, 8);

    const rowsHtml = visible.length === 0
      ? `<div class="muted-empty">未来 72 小时内暂无未完成的限时团本或天气窗口。</div>`
      : `
        <div class="forecast-list">
          ${visible.map((w) => {
            const inMin = w.startsAt != null
              ? Math.max(1, Math.ceil((Number(w.startsAt) - plan.now) / 60000))
              : Number(w.inMin || 1);
            const isSoon = inMin <= 10;
            const localTimeStr = formatForecastLocalTime(w.startsAt, plan.now);
            const countdownStr = formatCountdownMin(inMin);
            const wxMeta = getWeatherMeta(w.when);
            const kindMeta = FORECAST_KIND_META[w.kind] || { label: "限时窗口", chipCls: "" };
            const durHours = (w.endsAt && w.startsAt) ? Math.max(1, Math.round((w.endsAt - w.startsAt) / 3600000)) : 1;
            return `
              <div class="forecast-row ${isSoon ? "is-soon" : ""}">
                <div class="forecast-time-col">
                  <span class="forecast-time">${escHtml(localTimeStr)}</span>
                  <span class="forecast-countdown">${isSoon ? `即将开启 · ${inMin}分` : escHtml(countdownStr)}</span>
                </div>
                <div class="forecast-body">
                  <div class="forecast-title">${escHtml(w.title || w.key)}</div>
                  <div class="forecast-meta">
                    <span class="chip ${kindMeta.chipCls}">${escHtml(kindMeta.label)}</span>
                    <span class="chip">${escHtml(wxMeta.icon)} ${escHtml(wxMeta.label)}</span>
                    ${w.chapter != null ? `<span class="chip num">Ch.${escHtml(w.chapter)}</span>` : ""}
                    ${durHours > 1 ? `<span class="chip num">持续 ${durHours}h</span>` : ""}
                    ${w.routeZh ? `<span class="card-sub">${escHtml(w.routeZh)}</span>` : ""}
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
        ${filtered.length > 8 ? `
          <div class="forecast-footer">
            <span class="num">展示 ${visible.length} / ${filtered.length} 个未完成限时窗口</span>
            <button type="button" class="card-action-btn" data-action="toggle-forecast-all">${showAll ? "仅看前 8 个" : `展开全部 (${filtered.length})`}</button>
          </div>
        ` : ""}
      `;

    return `
      <div class="card" id="forecast72hCard">
        <div class="card-title-row">
          <h2 class="card-title">72h 窗口预告</h2>
          <div class="utility-group">
            <span class="chip chip-cobalt num">${filtered.length} 项</span>
            <button type="button" class="card-action-btn" data-action="toggle-forecast">${expanded ? "收起" : "展开"}</button>
          </div>
        </div>
        ${expanded ? rowsHtml : ""}
      </div>
    `;
  }

  function getStonePrng(m) {
    if (!m || typeof m !== "object") {
      return {
        predictable: false,
        nextRollsNeeded: null,
        nextDropShiny: null,
        normalRollsNeeded: null,
        shinyRollsNeeded: null,
        dryCurrent: 0,
        curRate: null,
        pityCapDry: null
      };
    }
    const raw = (m.prng && typeof m.prng === "object") ? m.prng : null;
    const pred = (m.pityPrediction && typeof m.pityPrediction === "object") ? m.pityPrediction : null;
    const src = raw || pred || {};
    const normalOwned = Boolean(m.normalOwned);
    const shinyOwned = Boolean(m.shinyOwned);

    const nextRollsRaw = src.nextRollsNeeded ?? src.rollsNeeded ?? m.rollsNeeded;
    const nextRollsNeeded = isValidNum(nextRollsRaw) ? Math.max(0, Math.round(Number(nextRollsRaw))) : null;
    const nextDropShiny = src.nextDropShiny != null
      ? Boolean(src.nextDropShiny)
      : (m.nextDropShiny != null ? Boolean(m.nextDropShiny) : null);

    let normalRollsNeeded = normalOwned ? 0 : null;
    if (!normalOwned) {
      if (isValidNum(src.normalRollsNeeded)) {
        normalRollsNeeded = Math.max(0, Math.round(Number(src.normalRollsNeeded)));
      } else if (!raw && pred && nextRollsNeeded != null && nextDropShiny === false) {
        normalRollsNeeded = nextRollsNeeded;
      }
    }

    let shinyRollsNeeded = shinyOwned ? 0 : null;
    if (!shinyOwned) {
      if (isValidNum(src.shinyRollsNeeded)) {
        shinyRollsNeeded = Math.max(0, Math.round(Number(src.shinyRollsNeeded)));
      } else if (!raw && pred && nextRollsNeeded != null && nextDropShiny === true) {
        shinyRollsNeeded = nextRollsNeeded;
      }
    }

    const predictable = raw
      ? Boolean(raw.predictable)
      : Boolean(pred && (pred.predictable ?? (nextRollsNeeded != null || normalRollsNeeded != null || shinyRollsNeeded != null)));

    const dryCurrent = isValidNum(src.dryCurrent)
      ? Math.max(0, Math.floor(Number(src.dryCurrent)))
      : Math.max(0, Math.floor(Number(m.pityCurrent) || 0));
    const curRate = isValidNum(src.curRate)
      ? Number(src.curRate)
      : (isValidNum(m.currentRate) ? Number(m.currentRate) : null);
    const pityCapDry = isValidNum(src.pityCapDry)
      ? Math.max(0, Math.floor(Number(src.pityCapDry)))
      : (isValidNum(m.pityMax) ? Math.max(0, Math.floor(Number(m.pityMax))) : null);

    return {
      predictable,
      nextRollsNeeded,
      nextDropShiny,
      normalRollsNeeded,
      shinyRollsNeeded,
      dryCurrent,
      curRate,
      pityCapDry
    };
  }

  function resolveMegaRollStats(plan, stateObj) {
    const items = (plan && plan.megas && Array.isArray(plan.megas.items)) ? plan.megas.items : [];
    const byKey = (plan && plan.megas && plan.megas.byKey) ? plan.megas.byKey : {};
    const raw = (plan && plan.megaRollStats)
      || (plan && plan.megas && plan.megas.megaRollStats)
      || (plan && plan.megas && plan.megas.summary && plan.megas.summary.megaRollStats)
      || (stateObj && stateObj.summary && stateObj.summary.megaRollStats)
      || null;

    const PRNG_ELIGIBLE_CATS = new Set(["wild", "spot", "raid", "story_raid"]);
    const countNonPrngRemaining = (isShiny) => {
      let c = 0;
      for (const m of items) {
        const owned = isShiny ? Boolean(m.shinyOwned) : Boolean(m.normalOwned);
        if (owned) continue;
        if (!PRNG_ELIGIBLE_CATS.has(m.category) || (!isShiny && m.category === "story_raid" && m.storyGift)) {
          c++;
        }
      }
      return c;
    };

    const normBucket = (b, fallbackTotal, isShiny) => {
      const src = b && typeof b === "object" ? b : {};
      const byCat = src.byCategory && typeof src.byCategory === "object" ? src.byCategory : {};
      const owned = Math.max(0, Math.floor(Number(src.owned) || 0));
      const total = Math.max(owned, Math.floor(Number(src.total ?? fallbackTotal) || 0));
      const remaining = src.remaining != null ? Math.max(0, Math.floor(Number(src.remaining) || 0)) : Math.max(0, total - owned);
      const predictable = Math.max(0, Math.floor(Number(src.predictable) || 0));
      const nonPrngRemaining = items.length > 0
        ? countNonPrngRemaining(isShiny)
        : Math.max(0, remaining - predictable);
      return {
        owned,
        total,
        remaining,
        predictable,
        nonPrngRemaining,
        totalRolls: Math.max(0, Math.round(Number(src.totalRolls) || 0)),
        byCategory: {
          wild: Math.max(0, Math.round(Number(byCat.wild) || 0)),
          spot: Math.max(0, Math.round(Number(byCat.spot) || 0)),
          raid: Math.max(0, Math.round(Number(byCat.raid) || 0))
        }
      };
    };

    if (raw && typeof raw === "object" && raw.normal && raw.shiny) {
      const nearestDrops = Array.isArray(raw.nearestDrops)
        ? raw.nearestDrops
          .filter((d) => d && isValidNum(d.nextRollsNeeded) && Number(d.nextRollsNeeded) > 0)
          .map((d) => {
            const ref = d.key ? byKey[d.key] : null;
            return {
              key: d.key || "",
              name: d.name || (ref && ref.name) || d.key || "",
              stoneName: d.stoneName || (ref && ref.stoneName) || d.name || d.key || "",
              category: d.category || (ref && ref.category) || "",
              nextRollsNeeded: Math.max(1, Math.round(Number(d.nextRollsNeeded))),
              nextDropShiny: Boolean(d.nextDropShiny),
              normalRollsNeeded: isValidNum(d.normalRollsNeeded) ? Math.max(0, Math.round(Number(d.normalRollsNeeded))) : null,
              shinyRollsNeeded: isValidNum(d.shinyRollsNeeded) ? Math.max(0, Math.round(Number(d.shinyRollsNeeded))) : null
            };
          })
        : [];
      return {
        hasSeed: Boolean(raw.hasSeed),
        normal: normBucket(raw.normal, items.length, false),
        shiny: normBucket(raw.shiny, items.length, true),
        nearestDrops
      };
    }

    // Safe fallback aggregation directly from per-stone prng / pityPrediction (deduping shared wild pityTag pools like charizardite-x/y)
    const normalWildPoolMax = new Map();
    const shinyWildPoolMax = new Map();
    const normal = {
      owned: 0,
      total: items.length,
      remaining: 0,
      predictable: 0,
      nonPrngRemaining: 0,
      totalRolls: 0,
      byCategory: { wild: 0, spot: 0, raid: 0 }
    };
    const shiny = {
      owned: 0,
      total: items.length,
      remaining: 0,
      predictable: 0,
      nonPrngRemaining: 0,
      totalRolls: 0,
      byCategory: { wild: 0, spot: 0, raid: 0 }
    };
    let hasSeed = false;
    const nearest = [];

    for (const m of items) {
      const prng = getStonePrng(m);
      if (prng.predictable) hasSeed = true;
      const cat = (m.category === "raid" || m.category === "story_raid")
        ? "raid"
        : (m.category === "wild" || m.category === "spot" ? m.category : null);
      const poolTag = m.pityTag || m.key || String(m.megaId);

      if (m.normalOwned) {
        normal.owned++;
      } else {
        normal.remaining++;
        if (!PRNG_ELIGIBLE_CATS.has(m.category) || (m.category === "story_raid" && m.storyGift)) {
          normal.nonPrngRemaining++;
        }
        if (prng.predictable && isValidNum(prng.normalRollsNeeded) && prng.normalRollsNeeded > 0) {
          normal.predictable++;
          if (cat === "wild") {
            const prev = normalWildPoolMax.get(poolTag) || 0;
            if (prng.normalRollsNeeded > prev) normalWildPoolMax.set(poolTag, prng.normalRollsNeeded);
          } else if (cat === "spot" || cat === "raid") {
            normal.byCategory[cat] += prng.normalRollsNeeded;
          }
        }
      }

      if (m.shinyOwned) {
        shiny.owned++;
      } else {
        shiny.remaining++;
        if (!PRNG_ELIGIBLE_CATS.has(m.category)) {
          shiny.nonPrngRemaining++;
        }
        if (prng.predictable && isValidNum(prng.shinyRollsNeeded) && prng.shinyRollsNeeded > 0) {
          shiny.predictable++;
          if (cat === "wild") {
            const prev = shinyWildPoolMax.get(poolTag) || 0;
            if (prng.shinyRollsNeeded > prev) shinyWildPoolMax.set(poolTag, prng.shinyRollsNeeded);
          } else if (cat === "spot" || cat === "raid") {
            shiny.byCategory[cat] += prng.shinyRollsNeeded;
          }
        }
      }

      if (!(m.normalOwned && m.shinyOwned) && prng.predictable && isValidNum(prng.nextRollsNeeded) && prng.nextRollsNeeded > 0) {
        nearest.push({
          key: m.key || String(m.megaId),
          name: m.name || m.stoneName || m.key || "",
          stoneName: m.stoneName || m.name || m.key || "",
          category: m.category || "",
          nextRollsNeeded: prng.nextRollsNeeded,
          nextDropShiny: Boolean(prng.nextDropShiny),
          normalRollsNeeded: prng.normalRollsNeeded,
          shinyRollsNeeded: prng.shinyRollsNeeded
        });
      }
    }

    for (const v of normalWildPoolMax.values()) normal.byCategory.wild += v;
    for (const v of shinyWildPoolMax.values()) shiny.byCategory.wild += v;
    normal.totalRolls = normal.byCategory.wild + normal.byCategory.spot + normal.byCategory.raid;
    shiny.totalRolls = shiny.byCategory.wild + shiny.byCategory.spot + shiny.byCategory.raid;

    nearest.sort((a, b) => a.nextRollsNeeded - b.nextRollsNeeded || String(a.key).localeCompare(String(b.key)));

    return {
      hasSeed,
      normal,
      shiny,
      nearestDrops: nearest.slice(0, 6)
    };
  }

  function filterMegaItems(items, filterKey, query, variantKey) {
    const q = (query || "").trim().toLowerCase();
    const vKey = variantKey || "all";
    return (items || []).filter((m) => {
      if (filterKey === "miss_normal" && m.normalOwned) return false;
      else if (filterKey === "miss_shiny" && m.shinyOwned) return false;
      else if (filterKey === "wild" && m.category !== "wild") return false;
      else if (filterKey === "spot" && m.category !== "spot") return false;
      else if (filterKey === "raid" && m.category !== "raid" && m.category !== "story_raid") return false;
      else if (filterKey === "geode" && m.category !== "geode") return false;
      else if (filterKey === "other" && !["rank5", "nursery", "tower", "casino"].includes(m.category)) return false;
      else if (filterKey === "legend_raid" && m.category !== "legend_raid") return false;

      if (vKey === "incomplete" && m.normalOwned && m.shinyOwned) return false;
      else if (vKey === "miss_normal" && m.normalOwned) return false;
      else if (vKey === "miss_shiny" && m.shinyOwned) return false;
      else if (vKey === "done" && !(m.normalOwned && m.shinyOwned)) return false;

      if (q) {
        const hay = `${m.megaId} ${m.baseId} ${m.name} ${m.stoneName} ${m.routeZh || ""} ${m.key || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function sortMegaItems(items, sortKey, isMegaPinned, isMegaIgnored) {
    const list = (items || []).slice();
    const mode = sortKey || "prng_asc";
    const getSortScore = (m) => {
      const done = Boolean(m.normalOwned && m.shinyOwned);
      const prng = getStonePrng(m);
      if (mode === "normal_asc") {
        if (m.normalOwned) return 2e9;
        if (m.pendingPickup && m.pendingPickupVariant !== "shiny") return 0;
        if (prng.predictable && isValidNum(prng.normalRollsNeeded) && prng.normalRollsNeeded > 0) return prng.normalRollsNeeded;
        return 1e9;
      }
      if (mode === "shiny_asc") {
        if (m.shinyOwned) return 2e9;
        if (m.pendingPickup && m.pendingPickupVariant === "shiny") return 0;
        if (prng.predictable && isValidNum(prng.shinyRollsNeeded) && prng.shinyRollsNeeded > 0) return prng.shinyRollsNeeded;
        return 1e9;
      }
      if (mode === "prng_asc") {
        if (done) return 2e9;
        if (m.pendingPickup) return 0;
        if (prng.predictable && isValidNum(prng.nextRollsNeeded) && prng.nextRollsNeeded > 0) return prng.nextRollsNeeded;
        return 1e9;
      }
      return 0;
    };

    list.sort((a, b) => {
      const aIg = isMegaIgnored && isMegaIgnored(a) ? 1 : 0;
      const bIg = isMegaIgnored && isMegaIgnored(b) ? 1 : 0;
      if (aIg !== bIg) return aIg - bIg;
      const aPin = isMegaPinned && isMegaPinned(a) ? 1 : 0;
      const bPin = isMegaPinned && isMegaPinned(b) ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;
      if (mode !== "default") {
        const sa = getSortScore(a);
        const sb = getSortScore(b);
        if (sa !== sb) return sa - sb;
      }
      return (Number(a.megaId) || 0) - (Number(b.megaId) || 0);
    });
    return list;
  }

  function buildBerryChipsHtml(berryRec) {
    if (!berryRec || !Array.isArray(berryRec.picks) || berryRec.picks.length === 0) return "";
    const chips = berryRec.picks.map((b) => {
      const cls = b.key === "enigma-berry"
        ? "chip-purple"
        : (b.key === "golden-razz-berry" || b.key === "razz-berry")
          ? "chip-gold"
          : (b.key === "nanab-berry" || b.key === "bluk-berry")
            ? "chip-cobalt"
            : "chip-teal";
      return `<span class="chip ${cls}" title="${escHtml(b.reason || "")}">${escHtml(b.name)} ×${escHtml(b.mult)} <span class="num">包×${escHtml(b.inBag ?? 0)}</span></span>`;
    });
    if (berryRec.combinedSpawnMultiplier > 1) {
      chips.unshift(`<span class="chip chip-teal num">遭遇叠加 ×${escHtml(berryRec.combinedSpawnMultiplier)}</span>`);
    }
    return `<div class="chip-row">${chips.join("")}</div>`;
  }

  function renderEmptyStateHtml(state) {
    const mirrorsHtml = MIRRORS.map(
      (m) => `<a class="mirror-chip" href="${escHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escHtml(m.label)} ↗</a>`
    ).join("");
    return `
      <div class="section-stack">
        <div class="card empty-hero">
          <h2>等待同步存档</h2>
          <p>打开任意游戏页自动同步：</p>
          <div class="mirror-list">${mirrorsHtml}</div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" data-action="goto-import">导入本地 JSON</button>
            <button type="button" class="btn" data-action="open-guide-tab">在线攻略站 ↗</button>
          </div>
        </div>
        ${renderGuideQuickLaunchCardHtml(state)}
      </div>
    `;
  }

  const PRIORITY_MEGA_FILTERS = Object.freeze([
    { key: "all", label: "全部" },
    { key: "now", label: "🟢 可立即刷" },
    { key: "wait", label: "⏳ 等天气·冷却·周二" },
    { key: "other", label: "💎 晶洞·塔·培育·推币" }
  ]);

  function deriveMegaAvailability(m, plan) {
    if (!m) return { availability: "locked", availabilityLabel: "未解锁" };
    if (m.availability && m.availabilityLabel) {
      return { availability: String(m.availability), availabilityLabel: String(m.availabilityLabel) };
    }
    if (m.pendingPickup) {
      return {
        availability: "pickup",
        availabilityLabel: `待拾取（${m.pendingPickupVariant === "shiny" ? "闪光" : "普通"}）`
      };
    }
    if (m.status === "locked") {
      return { availability: "locked", availabilityLabel: "未解锁" };
    }
    if (m.category === "legend_raid") {
      if (plan && plan.paris && plan.paris.isTuesday) {
        return { availability: "tuesday_raid", availabilityLabel: "周二团本开放中" };
      }
      return { availability: "tuesday_raid", availabilityLabel: "周二传说团本" };
    }
    if (m.category === "geode") {
      const stock = Number(m.extra?.geodeStock ?? 0);
      return { availability: "geode", availabilityLabel: stock > 0 ? `至尊晶洞 (库存×${stock})` : "地下至尊晶洞" };
    }
    if (m.category === "nursery") {
      return { availability: "nursery", availabilityLabel: "培育屋" };
    }
    if (m.category === "tower") {
      const top = Number(m.extra?.towerTop ?? m.pityCurrent ?? 0);
      const target = m.normalOwned ? 200 : 165;
      return { availability: "tower", availabilityLabel: `对战塔 ${top}/${target}` };
    }
    if (m.category === "casino") {
      const mc = Number(m.extra?.mc ?? m.pityCurrent ?? 0);
      const target = Number(m.extra?.pusherTarget ?? 3300);
      return { availability: "casino", availabilityLabel: `推币机 ${mc}/${target}` };
    }
    if (m.category === "rank5") {
      const rn = Number(m.extra?.maxNormalRank ?? 0);
      const rs = Number(m.extra?.maxShinyRank ?? 0);
      return { availability: "rank5", availabilityLabel: `地下 R5 (${m.normalOwned ? rs : rn}/5)` };
    }
    if (m.category === "spot") {
      if (m.priorSpotBlocker) return { availability: "need_party", availabilityLabel: "前置据点阻塞" };
      if (Array.isArray(m.partyMissing) && m.partyMissing.length > 0) return { availability: "need_party", availabilityLabel: "缺携带队员" };
      if (Number(m.cooldownLeft) > 0) return { availability: "cooldown", availabilityLabel: `冷却中 · 剩${m.cooldownLeft}战` };
      if (m.windowOpenNow) return { availability: "now", availabilityLabel: "可立即刷" };
      return { availability: "wait_weather", availabilityLabel: `等${formatWhen(m.when)}` };
    }
    if (m.windowOpenNow) {
      return { availability: "now", availabilityLabel: "可立即刷" };
    }
    const nextWin = plan && Array.isArray(plan.world?.upcomingWindows)
      ? plan.world.upcomingWindows.find((w) => w && (w.key === m.key || w.megaId === m.megaId))
      : null;
    if (nextWin && nextWin.startsAt != null && plan.now != null) {
      const inMin = Math.max(1, Math.ceil((Number(nextWin.startsAt) - plan.now) / 60000));
      return { availability: "wait_weather", availabilityLabel: `等天气 · ${formatCountdownMin(inMin)}` };
    }
    return { availability: "wait_weather", availabilityLabel: `等${formatWhen(m.when)}` };
  }

  function resolveAllMissingMegas(plan, userPrefs) {
    if (!plan) return [];
    const prefs = normalizeUserPrefs(userPrefs);
    const pinIndex = new Map();
    prefs.pinnedTargets.forEach((k, i) => {
      if (!pinIndex.has(k)) pinIndex.set(k, i);
    });
    const ignoredSet = new Set(prefs.ignoredTargets);
    const byKey = (plan.megas && plan.megas.byKey) || {};
    const rawList = Array.isArray(plan.allMissingMegas) && plan.allMissingMegas.length > 0
      ? plan.allMissingMegas
      : ((plan.megas && Array.isArray(plan.megas.items))
          ? plan.megas.items.filter((m) => m && m.status !== "done")
          : []);

    const normalized = rawList.map((raw) => {
      const ref = (raw.key && byKey[raw.key]) || raw;
      const key = String(raw.key || ref.key || raw.megaId || "");
      const prng = getStonePrng(raw.prng ? Object.assign({}, ref, { prng: raw.prng }) : ref);
      const av = deriveMegaAvailability(Object.assign({}, ref, raw), plan);
      const ignored = ignoredSet.has(key) || ignoredSet.has(String(raw.megaId ?? ref.megaId ?? ""));
      const pinRank = ignored ? -1 : (pinIndex.has(key) ? pinIndex.get(key) : (pinIndex.has(String(raw.megaId ?? ref.megaId ?? "")) ? pinIndex.get(String(raw.megaId ?? ref.megaId ?? "")) : -1));
      return {
        key,
        megaId: raw.megaId ?? ref.megaId ?? 0,
        baseId: raw.baseId ?? ref.baseId ?? 0,
        name: String(raw.name || ref.name || key),
        stoneName: String(raw.stoneName || ref.stoneName || raw.name || key),
        category: String(raw.category || ref.category || ""),
        routeZh: String(raw.routeZh || ref.routeZh || ""),
        when: raw.when !== undefined ? raw.when : ref.when,
        normalOwned: Boolean(raw.normalOwned ?? ref.normalOwned),
        shinyOwned: Boolean(raw.shinyOwned ?? ref.shinyOwned),
        status: String(raw.status || ref.status || "open"),
        pendingPickup: Boolean(raw.pendingPickup ?? ref.pendingPickup),
        pendingPickupVariant: raw.pendingPickupVariant ?? ref.pendingPickupVariant ?? null,
        availability: av.availability,
        availabilityLabel: av.availabilityLabel,
        prng,
        pityCurrent: raw.pityCurrent ?? ref.pityCurrent ?? 0,
        pityMax: raw.pityMax ?? ref.pityMax ?? null,
        cooldownLeft: Number(raw.cooldownLeft ?? ref.cooldownLeft ?? 0) || 0,
        pinned: pinRank >= 0,
        pinRank,
        ignored
      };
    });

    normalized.sort((a, b) => {
      if (a.ignored !== b.ignored) return a.ignored ? 1 : -1;
      const aScore = a.availability === "pickup"
        ? 0
        : (a.prng.predictable && isValidNum(a.prng.nextRollsNeeded) && a.prng.nextRollsNeeded > 0 ? a.prng.nextRollsNeeded : 1e9);
      const bScore = b.availability === "pickup"
        ? 0
        : (b.prng.predictable && isValidNum(b.prng.nextRollsNeeded) && b.prng.nextRollsNeeded > 0 ? b.prng.nextRollsNeeded : 1e9);
      if (aScore !== bScore) return aScore - bScore;
      return (Number(a.megaId) || 0) - (Number(b.megaId) || 0);
    });
    return normalized;
  }

  function getAvailabilityChipMeta(av, label) {
    if (av === "pickup") return { cls: "chip-red", text: `✨ ${label || "待拾取"}` };
    if (av === "now") return { cls: "chip-teal", text: `🟢 ${label || "可立即刷"}` };
    if (av === "cooldown") return { cls: "chip-gold", text: `🕒 ${label || "冷却中"}` };
    if (av === "wait_weather" || av === "tuesday_raid" || av === "need_party") {
      return { cls: "chip-cobalt", text: `⏳ ${label || "预约等天气"}` };
    }
    if (av === "geode" || av === "rank5") return { cls: "chip-purple", text: `💎 ${label || "地下晶洞"}` };
    if (av === "tower" || av === "nursery" || av === "casino") return { cls: "chip-gold", text: `🎯 ${label || "长期渠道"}` };
    return { cls: "", text: label || "未解锁" };
  }

  function formatCompactPrngText(m) {
    const prng = m.prng || getStonePrng(m);
    const nPart = m.normalOwned
      ? `<span class="pc-prng-tag is-done">普通 ✓</span>`
      : (prng.predictable && isValidNum(prng.normalRollsNeeded) && prng.normalRollsNeeded > 0
          ? `<span class="pc-prng-tag is-normal num">普通还需 <strong>${prng.normalRollsNeeded.toLocaleString()}</strong> 次</span>`
          : `<span class="pc-prng-tag is-muted">普通 ${m.pityMax ? `${m.pityCurrent}/${m.pityMax}` : "未获"}</span>`);
    const sPart = m.shinyOwned
      ? `<span class="pc-prng-tag is-done-shiny">闪光 ✓</span>`
      : (prng.predictable && isValidNum(prng.shinyRollsNeeded) && prng.shinyRollsNeeded > 0
          ? `<span class="pc-prng-tag is-shiny num">闪光还需 <strong>${prng.shinyRollsNeeded.toLocaleString()}</strong> 次</span>`
          : `<span class="pc-prng-tag is-muted">闪光 ${m.pityMax ? `${m.pityCurrent}/${m.pityMax}` : "未获"}</span>`);
    return `${nPart}${sPart}`;
  }

  function getGlobalActionStatusChip(catKey, state, missingMegas) {
    const plan = state.plan;
    const save = state.save;
    if (catKey === "underground") {
      const disabledSet = new Set(state.userPrefs?.disabledActions || []);
      if (disabledSet.has("underground")) {
        return { cls: "", text: "已停用" };
      }
      const ugAuto = state.pilotConfig?.ugAuto || null;
      const pSum = state.addonRuntime?.pilotSummary || null;
      if (ugAuto ? ugAuto.running : pSum?.ugRunning) {
        return { cls: "chip-teal", text: "全自动运行中" };
      }
      if (ugAuto ? (ugAuto.take || ugAuto.send) : (pSum?.take || pSum?.send)) {
        return { cls: "chip-gold", text: "全自动待启动" };
      }
      const ug = state.ugPlan;
      if (ug && ug.dispatchStatus && ug.dispatchStatus.active) {
        return { cls: "chip-teal", text: "自动派遣中" };
      }
      if (ug && ug.valid && Array.isArray(ug.slots) && ug.slots.length > 0) {
        return { cls: "chip-teal", text: `已规划 ${ug.slots.length} 洞` };
      }
      const activeSlots = Array.isArray(save?.under?.slots) ? save.under.slots.length : 0;
      return { cls: activeSlots > 0 ? "chip-cobalt" : "", text: activeSlots > 0 ? `${activeSlots} 洞远征中` : "待规划" };
    }
    if (catKey === "shiny_steer") {
      const disabledSet = new Set(state.userPrefs?.disabledActions || []);
      if (disabledSet.has("shiny_steer")) {
        return { cls: "", text: "已停用" };
      }
      const qol = normalizeQolPrefs(state.qolPrefs);
      if (qol.globalPause) {
        return { cls: "", text: "全局暂停" };
      }
      const t = save?.trainer;
      const account = t?.id ? `${t.id}/${t.since}` : "";
      if (!save || !account) {
        return { cls: "", text: "未加载存档" };
      }
      const ownerMatch = !qol.huntOwner || !account || qol.huntOwner === account;
      const idsCount = ownerMatch && Array.isArray(qol.huntIds) ? qol.huntIds.length : 0;
      const shinyAuto = Boolean(ownerMatch && qol.shinyAuto);
      const mode = ownerMatch ? (qol.huntMode || "pilot") : "pilot";
      const modeLabels = {
        queue: "队列追捕",
        elite: "精英追捕",
        chapter: "章节追捕",
        items: "道具追捕",
        steps: "步数重开"
      };
      if (shinyAuto && idsCount > 0) {
        return { cls: "chip-purple", text: `领航中 · ${idsCount}目标` };
      }
      if (mode !== "pilot") {
        if (mode === "steps" || mode === "items" || idsCount > 0) {
          return { cls: "chip-cobalt", text: modeLabels[mode] || `追捕 · ${mode}` };
        }
        return { cls: "", text: "待选目标" };
      }
      if (idsCount > 0) {
        return { cls: "chip-gold", text: `已选 ${idsCount} 目标` };
      }
      return { cls: "", text: "待机" };
    }
    if (catKey === "snacks") {
      const disabledSet = new Set(state.userPrefs?.disabledActions || []);
      if (disabledSet.has("snacks")) return { cls: "", text: "已停用" };
      const pSum = state.pilotConfig
        ? { active: state.pilotConfig.active, snackOn: state.pilotConfig.cfg?.snackOn, snackCount: state.pilotConfig.cfg?.snackList?.length || 0 }
        : state.addonRuntime?.pilotSummary;
      if (pSum?.snackOn && pSum.snackCount > 0) {
        return pSum.active
          ? { cls: "chip-teal", text: `续吃中 · ${pSum.snackCount}果` }
          : { cls: "chip-gold", text: `已选 ${pSum.snackCount}果 · 待启动` };
      }
      const now = state.nowOverride ?? plan?.now ?? state.now ?? Date.now();
      const legacyAway = !save?.link?.stash?.buffs && save?.link?.side === "to";
      const buffs = Object.values(save?.buffs || {}).filter((b) =>
        b?.until > now && !(legacyAway && b.side === "from")).length;
      return { cls: buffs > 0 ? "chip-cobalt" : "", text: buffs > 0 ? `${buffs} 增益生效` : "未配置" };
    }
    if (catKey === "mega_pickup") {
      const cnt = missingMegas.filter((m) => m.availability === "pickup").length;
      return { cls: cnt > 0 ? "chip-red" : "", text: cnt > 0 ? `${cnt} 待拾取` : "无待拾取" };
    }
    if (catKey === "mega_raid") {
      const cnt = missingMegas.filter((m) => (m.category === "raid" || m.category === "story_raid") && m.availability === "now").length;
      return { cls: cnt > 0 ? "chip-red" : "", text: cnt > 0 ? `${cnt} 开放中` : "等窗口" };
    }
    if (catKey === "golden_spot") {
      const cnt = missingMegas.filter((m) => m.category === "spot" && m.availability === "now").length;
      return { cls: cnt > 0 ? "chip-gold" : "", text: cnt > 0 ? `${cnt} 就绪` : "冷却/等窗口" };
    }
    if (catKey === "timed_wild_mega") {
      const cnt = missingMegas.filter((m) => m.category === "wild" && m.when && m.when !== "base" && m.availability === "now").length;
      return { cls: cnt > 0 ? "chip-teal" : "", text: cnt > 0 ? `${cnt} 开放中` : "等天气" };
    }
    if (catKey === "wild_mega_base") {
      const cnt = missingMegas.filter((m) => m.category === "wild" && (!m.when || m.when === "base")).length;
      return { cls: cnt > 0 ? "chip-cobalt" : "chip-teal", text: cnt > 0 ? `未齐 ${cnt} 颗` : "已毕业" };
    }
    if (catKey === "roamer_dex") {
      const cnt = (plan?.dex?.missing?.roamer?.filter((r) => r.badgeOwned)?.length || 0) + (plan?.dex?.missing?.wildNow?.length || 0);
      return { cls: cnt > 0 ? "chip-cobalt" : "chip-teal", text: cnt > 0 ? `${cnt} 可抓` : "已齐" };
    }
    if (catKey === "auto_up") {
      const pSum = state.pilotConfig
        ? { active: state.pilotConfig.active, upOn: state.pilotConfig.cfg?.up, upListCount: state.pilotConfig.cfg?.upList?.length || 0 }
        : state.addonRuntime?.pilotSummary;
      if (pSum?.upOn && pSum.upListCount > 0) {
        return pSum.active
          ? { cls: "chip-teal", text: `练级中 · ${pSum.upListCount}只` }
          : { cls: "chip-gold", text: `排队 ${pSum.upListCount}只 · 待启动` };
      }
      if (pSum && pSum.upListCount > 0) {
        return { cls: "chip-cobalt", text: `已选 ${pSum.upListCount}只` };
      }
      const cnt = plan?.dex?.missing?.needXpEvo?.length || 0;
      return { cls: cnt > 0 ? "chip-cobalt" : "", text: cnt > 0 ? `${cnt} 只待练` : "队列空" };
    }
    if (catKey === "casino_auto") {
      const on = Boolean(normalizeQolPrefs(state.qolPrefs).casinoAuto);
      return { cls: on ? "chip-gold" : "", text: on ? "策略开启" : "待机" };
    }
    if (catKey === "daily_modes") {
      return { cls: "", text: "日常待打" };
    }
    return { cls: "", text: "" };
  }

  function renderPrioritySection1Html(state, userPrefs, missingMegas) {
    const normPrefs = normalizeUserPrefs(userPrefs);
    const expanded = state.actionOrderExpanded !== false;
    const order = normalizeActionOrder(normPrefs.actionOrder);
    const disabledSet = new Set(normPrefs.disabledActions || []);
    const stateForChip = Object.assign({}, state, { userPrefs: normPrefs });
    const catByKey = Object.fromEntries(GLOBAL_ACTION_CATEGORIES.map((c) => [c.key, c]));
    const isCustom = order.some((k, i) => k !== DEFAULT_ACTION_ORDER[i]) || disabledSet.size > 0;
    const enabledCount = order.length - disabledSet.size;

    const rowsHtml = order.map((key, idx) => {
      const meta = catByKey[key];
      if (!meta) return "";
      const enabled = !disabledSet.has(key);
      const isTopPriority = enabled && key === "underground";
      const statusChip = getGlobalActionStatusChip(key, stateForChip, missingMegas);
      const jumpBtnHtml = key === "underground"
        ? `<button type="button" class="pc-order-jump-btn" data-action="goto-autofarm-ugauto" title="打开地下洞窟全自动领回与派遣面板">全自动</button>`
        : key === "shiny_steer"
          ? `<button type="button" class="pc-order-jump-btn" data-action="goto-shiny-steer" title="前往路闪与闪光领航面板">领航页</button>`
          : key === "snacks"
            ? `<button type="button" class="pc-order-jump-btn" data-action="goto-autofarm-snacks" title="配置冒险树果自动续吃">配树果</button>`
            : key === "auto_up"
              ? `<button type="button" class="pc-order-jump-btn" data-action="goto-autofarm-autoup" title="打开 Auto-up 选择练级精灵与主力">选精灵</button>`
              : "";
      return `
        <div class="pc-order-row ${enabled ? "is-enabled" : "is-disabled"}${isTopPriority ? " is-top-priority" : ""}" data-action-order-row="${escHtml(key)}">
          <span class="pc-rank-badge num ${enabled ? "is-active" : ""}">#${idx + 1}</span>
          <label class="pc-order-check">
            <input type="checkbox" data-action-cat-toggle="${escHtml(key)}" ${enabled ? "checked" : ""}>
            <span class="pc-order-label-wrap">
              <span class="pc-order-label">${escHtml(meta.label)}</span>
              <span class="pc-layer-tag${isTopPriority ? " is-top-priority" : ""}">${escHtml(meta.layer)}</span>
            </span>
          </label>
          <div class="pc-order-right">
            ${statusChip.text ? `<span class="chip ${statusChip.cls} num">${escHtml(statusChip.text)}</span>` : ""}
            ${jumpBtnHtml}
            <div class="pc-move-btns">
              <button type="button" class="pc-move-btn" data-action-order-move="up" data-action-order-key="${escHtml(key)}" title="上移顺位" ${idx === 0 ? "disabled" : ""}>▲</button>
              <button type="button" class="pc-move-btn" data-action-order-move="down" data-action-order-key="${escHtml(key)}" title="下移顺位" ${idx === order.length - 1 ? "disabled" : ""}>▼</button>
            </div>
          </div>
        </div>
      `;
    }).join("");

    return `
      <section class="card pc-section-card" id="prioritySection1">
        <div class="card-title-row">
          <h2 class="card-title">① 行动大类顺位</h2>
          <div class="utility-group">
            <span class="chip chip-cobalt num">${enabledCount}/${order.length}</span>
            ${isCustom ? `<button type="button" class="card-action-btn" data-action="reset-action-order">默认</button>` : ""}
            <button type="button" class="card-action-btn" data-action="toggle-action-order-panel">${expanded ? "收起" : "展开"}</button>
          </div>
        </div>
        <p class="card-sub pc-section-hint">自动化执行时，已启用的「地下洞窟自动领回/派遣」拥有最高优先级；取消勾选可实时停用地下自动化或「闪光领航」并自由调整展示顺位；Mega 超级石刷取严格按下方「② 预约置顶队列」#1→#N 顺序执行。</p>
        ${expanded ? `<div class="pc-order-list">${rowsHtml}</div>` : ""}
      </section>
    `;
  }

  function renderPrioritySection2Html(state, userPrefs, missingMegas) {
    const rt = state.addonRuntime || defaultAddonRuntime();
    const breaker = rt.breaker || { consecutiveErrors: 0, tripped: false, reason: "" };
    const snap = rt.snapshot || null;
    const isConnected = Boolean(rt.connected);
    const isSimulated = Boolean(rt.simulated);
    const isQueueRunning = isPinnedQueueRunning(rt);
    const stateForSummary = Object.assign({}, state, { userPrefs: normalizeUserPrefs(userPrefs) });
    const summary = summarizePinnedQueueClient(stateForSummary, missingMegas);
    const statusView = buildPinnedQueueStatusView(stateForSummary, summary);
    const pinned = summary.items;
    const canStart = summary.incompleteFarmable > 0 && !breaker.tripped;

    const recoveryBtns = [];
    if (breaker.tripped) {
      recoveryBtns.push(`<button type="button" class="btn btn-sm btn-danger" data-action="addon-reset-breaker">解除熔断</button>`);
    }
    if (!isConnected && !isSimulated && rt.tabFound) {
      recoveryBtns.push(`<button type="button" class="btn btn-sm btn-primary" data-action="reload-game-tab">刷新游戏页重连</button>`);
    }
    const snapCompactHtml = snap ? renderMegaSnapshotCardHtml(state, { compact: true }) : "";

    const queueBarHtml = `
      <div class="pc-queue-bar ${statusView.tone}" id="priorityQueueControlBar">
        <div class="pc-queue-actions">
          <div class="pc-queue-btn-group">
            ${isQueueRunning ? `
              <button type="button" class="btn btn-sm btn-danger" data-action="pinned-queue-stop">⏹ 停止刷取</button>
              <button type="button" class="btn btn-sm btn-primary" data-action="addon-run-once">立即检测</button>
            ` : `
              <button type="button" class="btn btn-sm btn-teal pc-queue-start-btn ${canStart ? "" : "is-muted"}" data-action="pinned-queue-start" aria-disabled="${canStart ? "false" : "true"}">▶ 按队列开刷</button>
            `}
          </div>
          <div class="pc-queue-meta-chips">
            ${summary.total > 0 ? `<span class="chip ${summary.incompleteFarmable > 0 ? "chip-cobalt" : ""} num">可自动刷 ${summary.autoFarmable}</span>` : ""}
            ${summary.manualOnly > 0 ? `<span class="chip chip-purple num">仅手动 ${summary.manualOnly}</span>` : ""}
          </div>
        </div>
        <div class="pc-queue-status-strip ${statusView.tone}" role="status" aria-live="polite">
          <span class="pc-queue-status-dot" aria-hidden="true"></span>
          <span class="pc-queue-status-text">${escHtml(statusView.line)}</span>
        </div>
        ${recoveryBtns.length > 0 ? `<div class="pc-queue-recovery btn-row">${recoveryBtns.join("")}</div>` : ""}
        ${snapCompactHtml}
      </div>
    `;

    let bodyHtml = "";
    if (pinned.length === 0) {
      bodyHtml = `
        <div class="muted-empty pc-pin-empty">
          暂无置顶目标，可在下方点 <strong>★ 加入优先</strong> 预约；编排完成后点上方 <strong>▶ 按队列开刷</strong> 开始严格按序刷取。
        </div>
      `;
    } else {
      bodyHtml = `<div class="pc-pin-list">${pinned.map((item, idx) => {
        const capChipHtml = `<span class="chip ${item.farmable ? "chip-cobalt" : "chip-purple"} pc-cap-chip">${escHtml(item.capabilityLabel)}</span>`;
        const statusPrefix = item.status === "running"
          ? "▶ "
          : (item.status === "completed" ? "✅ " : (item.status === "runnable" && !String(item.statusLabel).includes("待拾取") ? "🟢 " : ""));
        const badgeHtml = `<span class="chip ${item.statusCls}">${statusPrefix}${escHtml(item.statusLabel)}</span>`;
        const rowCls = [
          "pc-pin-row",
          item.status === "running" ? "is-running-pin" : "",
          !item.farmable ? "is-manual-pin" : ""
        ].filter(Boolean).join(" ");

        return `
          <div class="${rowCls}" draggable="true" data-pin-key="${escHtml(item.key)}" data-pin-index="${idx}" data-pinned-key="${escHtml(item.key)}">
            <span class="pin-drag-handle" title="拖动调整排序" aria-label="拖动排序">⠿</span>
            <span class="pc-rank-badge ${item.status === "running" ? "is-active" : "is-gold"} num">#${idx + 1}</span>
            <div class="pc-pin-main">
              <div class="pc-pin-head">
                <span class="pc-pin-title">${item.titleHtml}</span>
                ${capChipHtml}
                ${badgeHtml}
              </div>
              ${item.routeZh ? `<div class="pc-pin-sub">📍 ${escHtml(item.routeZh)}</div>` : ""}
              ${item.prngHtml}
            </div>
            <div class="pc-pin-controls">
              <button type="button" class="pc-move-btn" data-pin-move="up" data-pin-key="${escHtml(item.key)}" title="上移置顶顺位" ${idx === 0 ? "disabled" : ""}>▲</button>
              <button type="button" class="pc-move-btn" data-pin-move="down" data-pin-key="${escHtml(item.key)}" title="下移置顶顺位" ${idx === pinned.length - 1 ? "disabled" : ""}>▼</button>
              <button type="button" class="pc-move-btn is-remove" data-pin-target="${escHtml(item.key)}" title="移出优先队列">✕</button>
            </div>
          </div>
        `;
      }).join("")}</div>`;
    }

    return `
      <section class="card card-gold pc-section-card" id="prioritySection2">
        <div class="card-title-row">
          <h2 class="card-title">② 预约置顶队列</h2>
          <div class="utility-group">
            <span class="chip ${isQueueRunning ? "chip-red" : "chip-gold"} num">${isQueueRunning ? "刷取中 · " : ""}已置顶 ${pinned.length}</span>
            ${pinned.length > 0 ? `<button type="button" class="card-action-btn" data-action="reset-task-pins">清空</button>` : ""}
          </div>
        </div>
        ${queueBarHtml}
        ${bodyHtml}
      </section>
    `;
  }

  function renderPriorityPoolMegasHtml(state, missingMegas) {
    const megaFilter = state.priorityMegaFilter || "all";
    const matchFilter = (m, fKey) => {
      if (fKey === "now") return m.availability === "pickup" || m.availability === "now";
      if (fKey === "wait") return ["wait_weather", "cooldown", "need_party", "tuesday_raid", "locked"].includes(m.availability);
      if (fKey === "other") return ["geode", "tower", "nursery", "casino", "rank5"].includes(m.availability);
      return true;
    };

    const visiblePool = state.showIgnored ? missingMegas : missingMegas.filter((m) => !m.ignored);
    const filtered = visiblePool.filter((m) => matchFilter(m, megaFilter));

    const filterPillsHtml = `
      <div class="filter-bar mt-6" role="group" aria-label="未齐超级石筛选">
        ${PRIORITY_MEGA_FILTERS.map((f) => {
          const cnt = visiblePool.filter((m) => matchFilter(m, f.key)).length;
          return `
            <button type="button" class="filter-pill filter-pill-sm ${megaFilter === f.key ? "active" : ""}" data-priority-mega-filter="${f.key}">
              <span>${escHtml(f.label)}</span>
              <span class="count">${cnt}</span>
            </button>
          `;
        }).join("")}
      </div>
    `;

    if (filtered.length === 0) {
      return `${filterPillsHtml}<div class="muted-empty mt-6">${missingMegas.length === 0 ? "恭喜！全 50 颗超级石均已双形态毕业 🎉" : "当前筛选分类下暂无未齐超级石。"}</div>`;
    }

    const rowsHtml = filtered.map((m) => {
      const chipMeta = getAvailabilityChipMeta(m.availability, m.availabilityLabel);
      const pinBtnLabel = m.pinned ? `★ 已置顶 #${m.pinRank + 1}` : "★ 加入优先";
      const ignoreBtnLabel = m.ignored ? "恢复" : "✕ 忽略";
      return `
        <div class="pc-mega-row ${m.pinned ? "is-pinned" : ""} ${m.ignored ? "is-ignored" : ""}" data-pool-mega-key="${escHtml(m.key)}">
          <div class="pc-mega-main">
            <div class="pc-mega-head">
              <span class="pc-mega-title">${escHtml(m.stoneName)} <span class="dex-id">#${m.megaId} ${escHtml(m.name)}</span></span>
              <span class="chip ${chipMeta.cls}">${escHtml(chipMeta.text)}</span>
            </div>
            <div class="pc-mega-sub">
              <span>${escHtml(CATEGORY_ZH[m.category] || m.category)}${m.routeZh ? ` · ${escHtml(m.routeZh)}` : ""}</span>
            </div>
            <div class="pc-prng-row">${formatCompactPrngText(m)}</div>
          </div>
          <div class="pc-mega-actions">
            <button type="button" class="card-action-btn ${m.pinned ? "is-pinned" : ""}" data-pin-target="${escHtml(m.key)}">${escHtml(pinBtnLabel)}</button>
            <button type="button" class="card-action-btn ${m.ignored ? "is-ignored-btn" : ""}" data-ignore-target="${escHtml(m.key)}">${escHtml(ignoreBtnLabel)}</button>
          </div>
        </div>
      `;
    }).join("");

    return `
      ${filterPillsHtml}
      <div class="pc-mega-pool-list" id="priorityMegaPoolList">${rowsHtml}</div>
    `;
  }

  function renderPriorityPoolTasksHtml(state, plan) {
    const Overlay = global.MegaDexOverlay;
    const visOf = (arr) => (state.showIgnored ? arr : arr.filter((t) => !t.ignored));
    const tierDefs = [
      { key: "ALL", label: "全部", count: visOf(plan.tasks).length },
      { key: "P0", label: "P0 紧急", count: visOf(plan.byTier.P0).length },
      { key: "P1", label: "P1 限时/据点", count: visOf(plan.byTier.P1).length },
      { key: "P2", label: "P2 合刷路线", count: visOf(plan.byTier.P2).length },
      { key: "P3", label: "P3 进化", count: visOf(plan.byTier.P3).length },
      { key: "P4", label: "P4 长期", count: visOf(plan.byTier.P4).length }
    ];
    const tierBarHtml = `
      <div class="filter-bar mt-6" role="group" aria-label="优先级筛选">
        ${tierDefs.map((t) => `
          <button type="button" class="filter-pill filter-pill-sm ${state.priorityTier === t.key ? "active" : ""}" data-priority-tier="${t.key}">
            <span>${escHtml(t.label)}</span>
            <span class="count">${t.count}</span>
          </button>
        `).join("")}
      </div>
    `;

    const rawTierTasks = state.priorityTier === "ALL"
      ? plan.tasks
      : (plan.byTier[state.priorityTier] || []);
    const activeTierTasks = sortPriorityTasksForDisplay(rawTierTasks.filter((t) => !t.ignored));
    const ignoredTierTasks = state.showIgnored ? rawTierTasks.filter((t) => t.ignored) : [];
    const visibleTasks = state.showIgnored ? activeTierTasks.slice(0, 40).concat(ignoredTierTasks) : activeTierTasks.slice(0, 40);

    if (visibleTasks.length === 0) {
      return `${tierBarHtml}<div class="muted-empty mt-6">当前档位下暂无可行动任务。</div>`;
    }

    const cardsHtml = visibleTasks.map((task) => {
      const prefTarget = getTaskPrefTarget(task);
      const chips = [];
      if (task.pinned) {
        const pinNum = Number.isInteger(task.pinRank) && task.pinRank >= 0 ? ` #${task.pinRank + 1}` : "";
        chips.push(`<span class="chip chip-gold num">📌 优先${pinNum}</span>`);
      }
      if (task.ignored) chips.push(`<span class="chip">已忽略</span>`);
      if (task.advisoryOnly) chips.push(`<span class="chip chip-purple">仅建议/手动配队</span>`);
      if (task.remainingMin != null) chips.push(`<span class="chip chip-red num">剩余 ${escHtml(task.remainingMin)} 分</span>`);
      if (task.chapter != null) {
        const chText = Array.isArray(task.chapter) ? task.chapter.map((c) => `Ch.${c}`).join("/") : `Ch.${task.chapter}`;
        chips.push(`<span class="chip num">${escHtml(chText)}</span>`);
      }
      if (task.meta && task.meta.variantHint) {
        chips.push(`<span class="chip ${task.meta.normalOwned || task.meta.shinyOwned ? "chip-teal" : "chip-gold"}">${escHtml(task.meta.variantHint)}</span>`);
      }

      let extraBody = "";
      if (task.kind === "need_xp_evo_batch" && task.meta && Array.isArray(task.meta.autoUpQueue)) {
        extraBody += `<div class="btn-row mt-6">
          <button type="button" class="btn btn-sm btn-teal" data-action="push-autoup">一键推入 Auto-up (${task.meta.autoUpQueue.length})</button>
          <button type="button" class="btn btn-sm" data-goto-dex="needXpEvo">查看全部</button>
        </div>`;
      } else if (task.kind === "ready_evo_batch" && task.meta && Array.isArray(task.meta.entries)) {
        extraBody += `<div class="btn-row mt-6"><button type="button" class="btn btn-sm" data-goto-dex="readyEvo">查看立即可进化 (${task.meta.entries.length})</button></div>`;
      } else if (task.kind === "cofarm_route" && task.meta) {
        const dexChips = (task.meta.missingDexIds || []).slice(0, 5).map(
          (id) => `<span class="chip">#${id} ${escHtml(Overlay.speciesName(id))}</span>`
        );
        const megaChips = (task.meta.wildMegaKeys || []).map((k) => {
          const def = Overlay.MEGAS_BY_KEY[k];
          return `<span class="chip chip-gold">✦ ${escHtml(def ? def.stoneName : k)}</span>`;
        });
        if (megaChips.length || dexChips.length) {
          extraBody += `<div class="chip-row">${megaChips.join("")}${dexChips.join("")}</div>`;
        }
      }

      const stateCls = `${task.pinned ? "is-pinned" : ""} ${task.ignored ? "is-ignored" : ""}`.trim();
      return `
        <article class="card task-card tier-${escHtml(task.tier)} ${stateCls}" data-task-pref-key="${escHtml(prefTarget)}" data-task-id="${escHtml(task.id)}">
          <div class="task-head">
            <div class="task-head-left">
              <span class="tier-pill tier-pill-${escHtml(task.tier)}">${escHtml(task.tier)}</span>
              <div class="task-title">${escHtml(task.title)}</div>
            </div>
            <span class="score-pill">${escHtml(task.score)}</span>
          </div>
          <div class="task-meta">
            ${task.routeZh ? `<span>📍 ${escHtml(task.routeZh)}</span>` : ""}
            ${chips.join("")}
          </div>
          ${extraBody}
          <div class="card-actions">
            <button type="button" class="card-action-btn ${task.pinned ? "is-pinned" : ""}" data-pin-target="${escHtml(prefTarget)}" data-task-id="${escHtml(task.id)}">${task.pinned ? "★ 已置顶" : "★ 加入优先"}</button>
            <button type="button" class="card-action-btn ${task.ignored ? "is-ignored-btn" : ""}" data-ignore-target="${escHtml(prefTarget)}" data-task-id="${escHtml(task.id)}">${task.ignored ? "恢复" : "✕ 忽略"}</button>
          </div>
        </article>
      `;
    }).join("");

    return `${tierBarHtml}<div class="cards-grid task-list mt-6">${cardsHtml}</div>`;
  }

  function renderPriorityPoolDexHtml(plan, userPrefs) {
    const dex = plan.dex;
    const pinnedSet = new Set(userPrefs.pinnedTargets || []);
    const ignoredSet = new Set(userPrefs.ignoredTargets || []);
    const summaryTiles = [
      { key: "readyEvo", label: "立即可进化", count: dex.missing.readyEvo.length, cls: "chip-teal" },
      { key: "needXpEvo", label: "待练级 Auto-up", count: dex.missing.needXpEvo.length, cls: "chip-cobalt" },
      { key: "wildNow", label: "当前野外可抓", count: dex.missing.wildNow.length, cls: "chip-teal" },
      { key: "wildTimed", label: "限时天气", count: dex.missing.wildTimed.length, cls: "chip-gold" },
      { key: "casino_roamer", label: "游走与游戏城", count: dex.missing.roamer.length + dex.missing.casino.length, cls: "chip-purple" },
      { key: "breed_fossil", label: "培育与化石", count: dex.missing.nursery.length + dex.missing.fossil.length, cls: "" }
    ];

    const quickRows = [];
    for (const [qKey, qp] of Object.entries(dex.questProgress || {})) {
      if (qp.done) continue;
      const pinned = pinnedSet.has(qKey);
      const ignored = ignoredSet.has(qKey);
      quickRows.push(`
        <div class="pc-mega-row ${pinned ? "is-pinned" : ""} ${ignored ? "is-ignored" : ""}">
          <div class="pc-mega-main">
            <div class="pc-mega-head">
              <span class="pc-mega-title">支线 · ${escHtml(qp.name)}</span>
              <span class="chip ${qp.readyToTrigger ? "chip-teal" : "chip-gold"}">${qp.readyToTrigger ? "可立即触发" : "进行中"}</span>
            </div>
          </div>
          <div class="pc-mega-actions">
            <button type="button" class="card-action-btn ${pinned ? "is-pinned" : ""}" data-pin-target="${escHtml(qKey)}">${pinned ? "★ 已置顶" : "★ 加入优先"}</button>
            <button type="button" class="card-action-btn" data-goto-dex="quest">详情 →</button>
          </div>
        </div>
      `);
    }
    for (const sp of (dex.missing.wildNow || []).slice(0, 12)) {
      const k = String(sp.id);
      const pinned = pinnedSet.has(k);
      const ignored = ignoredSet.has(k);
      quickRows.push(`
        <div class="pc-mega-row ${pinned ? "is-pinned" : ""} ${ignored ? "is-ignored" : ""}">
          <div class="pc-mega-main">
            <div class="pc-mega-head">
              <span class="pc-mega-title">#${sp.id} ${escHtml(sp.name)}</span>
              <span class="chip chip-teal">🟢 野外可抓</span>
            </div>
            <div class="pc-mega-sub">📍 ${escHtml(sp.route?.routeKey || "野外")} · ${escHtml(formatWhen(sp.when))}</div>
          </div>
          <div class="pc-mega-actions">
            <button type="button" class="card-action-btn ${pinned ? "is-pinned" : ""}" data-pin-target="${escHtml(k)}">${pinned ? "★ 已置顶" : "★ 加入优先"}</button>
            <button type="button" class="card-action-btn ${ignored ? "is-ignored-btn" : ""}" data-ignore-target="${escHtml(k)}">${ignored ? "恢复" : "✕ 忽略"}</button>
          </div>
        </div>
      `);
    }

    return `
      <div class="pc-dex-quick-grid mt-6">
        ${summaryTiles.map((t) => `
          <button type="button" class="pc-dex-tile" data-goto-dex="${escHtml(t.key)}">
            <span class="pc-dex-tile-label">${escHtml(t.label)}</span>
            <span class="chip ${t.cls} num">${t.count}</span>
          </button>
        `).join("")}
      </div>
      ${dex.missing.needXpEvo.length > 0 ? `
        <div class="btn-row mt-8">
          <button type="button" class="btn btn-sm btn-teal" data-action="push-autoup">一键推入 Auto-up (${dex.missing.needXpEvo.length} 只)</button>
          <button type="button" class="btn btn-sm" data-goto-dex="readyEvo">前往 721 图鉴 →</button>
        </div>
      ` : ""}
      <div class="pc-mega-pool-list mt-8">
        ${quickRows.length > 0 ? quickRows.join("") : `<div class="muted-empty">721 图鉴与支线任务已全部达成！</div>`}
      </div>
    `;
  }

  function renderPrioritySection3Html(state, plan, userPrefs, missingMegas) {
    const poolTab = state.priorityPoolTab || "megas";
    const activeTasksCount = (plan.tasks || []).filter((t) => !t.ignored).length;
    const missingDexCount = (plan.dex?.summary?.missing ?? 0);

    let poolBodyHtml = "";
    if (poolTab === "tasks") {
      poolBodyHtml = renderPriorityPoolTasksHtml(state, plan);
    } else if (poolTab === "dex") {
      poolBodyHtml = renderPriorityPoolDexHtml(plan, userPrefs);
    } else {
      poolBodyHtml = renderPriorityPoolMegasHtml(state, missingMegas);
    }

    return `
      <section class="card pc-section-card" id="prioritySection3">
        <div class="card-title-row">
          <h2 class="card-title">③ 可选行动池</h2>
          <span class="chip chip-cobalt num">未齐 ${missingMegas.length} 石</span>
        </div>
        <div class="pc-pool-switcher" role="tablist" aria-label="行动池分类">
          <button type="button" class="pc-pool-pill ${poolTab === "megas" ? "active" : ""}" role="tab" aria-selected="${poolTab === "megas"}" data-priority-pool="megas">
            <span>全部未齐超级石</span>
            <span class="count num">${missingMegas.length}</span>
          </button>
          <button type="button" class="pc-pool-pill ${poolTab === "tasks" ? "active" : ""}" role="tab" aria-selected="${poolTab === "tasks"}" data-priority-pool="tasks">
            <span>当前可行动任务</span>
            <span class="count num">${activeTasksCount}</span>
          </button>
          <button type="button" class="pc-pool-pill ${poolTab === "dex" ? "active" : ""}" role="tab" aria-selected="${poolTab === "dex"}" data-priority-pool="dex">
            <span>缺失图鉴与支线</span>
            <span class="count num">${missingDexCount}</span>
          </button>
        </div>
        ${poolBodyHtml}
      </section>
    `;
  }

  function renderPriorityTabHtml(state) {
    const plan = state.plan;
    if (!plan || !state.save) {
      return renderEmptyStateHtml(state);
    }

    const Overlay = global.MegaDexOverlay;
    const parts = [];
    const userPrefs = normalizeUserPrefs(state.userPrefs);
    const pinnedCount = userPrefs.pinnedTargets.length;
    const ignoredCount = userPrefs.ignoredTargets.length;
    const missingMegas = resolveAllMissingMegas(plan, userPrefs);

    // 0. Live World Strip
    const worldHtml = renderLiveWorldStripHtml(plan, state.save);
    if (worldHtml) parts.push(worldHtml);

    // 1. Golden Spot Pending Pickup & Ready Spotlight
    const pickups = plan.megas.items.filter((m) => m.pendingPickup);
    const readySpots = plan.megas.items.filter(
      (m) => m.category === "spot" && !m.pendingPickup && m.status !== "done" && m.status !== "locked" &&
        m.cooldownLeft === 0 && m.partyMissing.length === 0 && !m.priorSpotBlocker && m.windowOpenNow
    );

    if (pickups.length > 0 || readySpots.length > 0) {
      const rows = [];
      for (const p of pickups) {
        rows.push(`
          <div class="dex-row">
            <div>
              <span class="chip chip-red">零消耗待拾取 · ${p.pendingPickupVariant === "shiny" ? "闪光" : "普通"}</span>
              <span class="dex-name"> ${escHtml(p.stoneName)}</span>
              <div class="dex-detail">${escHtml(p.routeZh)} — 前往即可直接领取</div>
            </div>
          </div>
        `);
      }
      for (const sp of readySpots) {
        const partyNames = (sp.partyRequired || []).map((id) => `#${id} ${Overlay.speciesName(id)}`).join(" + ");
        rows.push(`
          <div class="dex-row">
            <div>
              <span class="chip chip-gold">据点冷却归零</span>
              <span class="dex-name"> ${escHtml(sp.stoneName)}</span>
              <div class="dex-detail">${escHtml(sp.routeZh)} · 携带 ${escHtml(partyNames)} · 保底 <span class="num">${sp.pityCurrent}/${sp.pityMax}</span> (<span class="num">${formatPct(sp.currentRate)}</span>)</div>
            </div>
          </div>
        `);
      }
      parts.push(`
        <div class="card ${pickups.length > 0 ? "card-accent" : "card-gold"}">
          <div class="card-title-row">
            <h2 class="card-title">金色据点即时提醒</h2>
            <span class="chip ${pickups.length > 0 ? "chip-red" : "chip-gold"} num">${pickups.length} 拾取 · ${readySpots.length} 就绪</span>
          </div>
          <div class="dex-rows-grid">${rows.join("")}</div>
        </div>
      `);
    }

    // 2. 72h Forecast Card (compact)
    const forecastHtml = renderForecast72hCardHtml(plan, state);
    if (forecastHtml) parts.push(forecastHtml);

    // 3. Utility Bar
    const autoLineup = normalizeAutoLineupPrefs(state.autoLineupPrefs);
    const autoLineupOnCount = countEnabledAutoLineupModes(autoLineup);
    const autoLineupChipLabel = autoLineup.enabled
      ? `⚔ 自动选队 ${autoLineupOnCount}/${AUTO_LINEUP_MODES.length}`
      : "⚔ 自动选队 · 手动";
    parts.push(`
      <div class="utility-bar">
        <div class="utility-group">
          <button type="button" class="btn btn-sm btn-primary" data-action="copy-priority-plan">复制今日优先行动</button>
          <button
            type="button"
            class="card-action-btn ${autoLineup.enabled && autoLineupOnCount > 0 ? "is-autolineup-on" : ""}"
            data-action="goto-autolineup-control"
            title="切换到「自动配队」标签页管理开战自动选队上阵"
          >${escHtml(autoLineupChipLabel)}</button>
          ${pinnedCount > 0 ? `<span class="chip chip-gold num">已置顶 ${pinnedCount}</span>` : ""}
        </div>
        <div class="utility-group">
          ${(ignoredCount > 0 || state.showIgnored) ? `
            <button type="button" class="filter-pill ${state.showIgnored ? "active" : ""}" data-action="toggle-show-ignored">
              <span>显示已忽略 (${ignoredCount})</span>
            </button>
          ` : ""}
          ${(pinnedCount > 0 || ignoredCount > 0) ? `
            <button type="button" class="btn btn-sm btn-danger" data-action="clear-prefs">清空置顶/忽略</button>
          ` : ""}
        </div>
      </div>
    `);

    // Section ①: Global Action Category Order
    parts.push(renderPrioritySection1Html(state, userPrefs, missingMegas));

    // Section ②: My Reserved Pinned Priority Queue
    parts.push(renderPrioritySection2Html(state, userPrefs, missingMegas));

    // Section ③: Full Selectable Action Pool (0 Hidden!)
    parts.push(renderPrioritySection3Html(state, plan, userPrefs, missingMegas));

    return `<div class="section-stack">${parts.join("")}</div>`;
  }

  function renderMegaPitySection(m, save) {
    const Overlay = global.MegaDexOverlay;

    if (m.category === "legend_raid") {
      const elite = (save && save.elite && save.elite[m.megaId]) || {};
      const mcTries = Number(m.extra?.mcTries ?? elite.mc?.tries ?? elite.mc?.t ?? 0) || 0;
      const chromaTries = Number(m.extra?.chromaTries ?? elite.cx?.tries ?? elite.chroma?.tries ?? elite.cx?.t ?? elite.chroma?.t ?? 0) || 0;
      const eliteBest = Number(m.extra?.eliteBest ?? elite.r?.t ?? elite.t ?? elite.best ?? 0) || 0;
      const chromaUnlocked = Boolean(m.extra?.chromaUnlocked || eliteBest >= 5);
      const baseName = Overlay.speciesName(m.baseId);
      return `
        <div class="legend-grid">
          <div class="legend-cell">
            <div class="legend-cell-k">普通 (mc)</div>
            <div class="legend-cell-v">${m.normalOwned ? "✓ 已捕获" : "未捕获"} · ${mcTries} 战</div>
          </div>
          <div class="legend-cell">
            <div class="legend-cell-k">精英阶位 (best)</div>
            <div class="legend-cell-v">Elite ${eliteBest} / 5</div>
          </div>
          <div class="legend-cell">
            <div class="legend-cell-k">异色 (chroma)</div>
            <div class="legend-cell-v">${m.shinyOwned ? "✓ 已捕获" : (chromaUnlocked ? `已解锁 · ${chromaTries} 战` : "需精英 V")}</div>
          </div>
        </div>
        <div class="chip-row">
          <span class="chip ${m.extra?.hasBaseMon ? "chip-teal" : "chip-red"}">本体 #${m.baseId} ${escHtml(baseName)} ${m.extra?.hasBaseMon ? "✓" : "缺失"}</span>
          <span class="chip chip-purple">巴黎周二轮换 · 仅手动配队</span>
        </div>
      `;
    }

    if (m.category === "casino") {
      const mc = Number(m.extra?.mc ?? m.pityCurrent ?? 0);
      const target = Number(m.extra?.pusherTarget ?? 3300);
      const rem = Number(m.extra?.remainingBalls ?? Math.max(0, target - mc));
      const pct = Math.min(100, Math.round((mc / target) * 100));
      return `
        <div class="bar-wrap">
          <div class="bar-label-row num">
            <span>推币机计数 (mc) ${mc} / ${target}</span>
            <span>还差 ${rem} 球 (${pct}%)</span>
          </div>
          <div class="bar-track"><div class="bar-fill fill-gold" style="width:${pct}%"></div></div>
        </div>
      `;
    }

    if (m.category === "nursery") {
      if (m.key === "audinite") {
        const auN = Number(m.extra?.auNormal ?? 0);
        const auS = Number(m.extra?.auShiny ?? 0);
        const target = Number(m.extra?.targetHatches ?? 25);
        const cur = m.normalOwned ? auS : auN;
        const pct = Math.min(100, Math.round((cur / target) * 100));
        return `
          <div class="bar-wrap">
            <div class="bar-label-row num">
              <span>培育屋照看 (au): 普通 ${auN}/${target} · 闪光 ${auS}/${target}</span>
              <span>${pct}%</span>
            </div>
            <div class="bar-track"><div class="bar-fill fill-teal" style="width:${pct}%"></div></div>
          </div>
        `;
      }
      return `<div class="chip-row"><span class="chip">培育屋孵出袋兽即可获得（异色需孵出异色袋兽）</span></div>`;
    }

    if (m.category === "tower") {
      const top = Number(m.extra?.towerTop ?? m.pityCurrent ?? 0);
      const target = m.normalOwned ? 200 : 165;
      const pct = Math.min(100, Math.round((top / target) * 100));
      return `
        <div class="bar-wrap">
          <div class="bar-label-row num">
            <span>对战塔最高层 ${top} / ${target}（165 普通 · 200 闪光）</span>
            <span>${pct}%</span>
          </div>
          <div class="bar-track"><div class="bar-fill fill-cobalt" style="width:${pct}%"></div></div>
        </div>
      `;
    }

    if (m.category === "rank5") {
      const rn = Number(m.extra?.maxNormalRank ?? 0);
      const rs = Number(m.extra?.maxShinyRank ?? 0);
      const cur = m.normalOwned ? rs : rn;
      const pct = Math.min(100, Math.round((cur / 5) * 100));
      return `
        <div class="bar-wrap">
          <div class="bar-label-row num">
            <span>最高阶位：普通 R${rn}/5 · 异色 R${rs}/5</span>
            <span>${pct}%</span>
          </div>
          <div class="bar-track"><div class="bar-fill fill-purple" style="width:${pct}%"></div></div>
        </div>
      `;
    }

    if (m.category === "story_raid") {
      return `
        <div class="chip-row">
          <span class="chip ${m.normalOwned ? "chip-teal" : "chip-gold"}">Ch.88 剧情赠普通石</span>
          <span class="chip ${m.shinyOwned ? "chip-teal" : "chip-cobalt"}">Ch.89 异色团本 100% 必掉</span>
        </div>
      `;
    }

    const prng = getStonePrng(m);
    const cap = prng.pityCapDry != null ? prng.pityCapDry : (m.pityMax || null);
    const dry = prng.dryCurrent;
    const rateTxt = formatPct(prng.curRate != null ? prng.curRate : m.currentRate);
    const extraChips = [];

    if (m.category === "wild" && m.pityTag === "charizardite") {
      extraChips.push(`<span class="chip">X/Y 共享保底池</span>`);
    } else if (m.category === "spot") {
      extraChips.push(
        m.cooldownLeft > 0
          ? `<span class="chip chip-gold num">qb 冷却：还需 ${m.cooldownLeft} 战</span>`
          : `<span class="chip chip-teal num">qb 冷却归零</span>`
      );
      for (const reqId of (m.partyRequired || [])) {
        const has = (m.partyOwned || []).includes(reqId);
        extraChips.push(`<span class="chip ${has ? "chip-teal" : "chip-red"}">队伍 #${reqId} ${escHtml(Overlay.speciesName(reqId))} ${has ? "✓" : "缺"}</span>`);
      }
      if (m.priorSpotBlocker) {
        const blocker = Overlay.MEGAS_BY_KEY[m.priorSpotBlocker];
        extraChips.push(`<span class="chip chip-red">前置阻塞：被 ${escHtml(blocker ? blocker.stoneName : m.priorSpotBlocker)} 优先占用</span>`);
      }
    } else if (m.category === "raid") {
      extraChips.push(`<span class="chip num">累计胜场 r=${escHtml(m.extra?.wins ?? 0)}</span>`);
    } else if (m.category === "geode") {
      extraChips.push(`<span class="chip chip-cobalt num">至尊晶洞库存 ×${escHtml(m.extra?.geodeStock ?? 0)}</span>`);
    }

    const normalPillHtml = m.normalOwned
      ? `<span class="mega-prng-pill is-done">普通 ✅</span>`
      : (prng.predictable && isValidNum(prng.normalRollsNeeded) && prng.normalRollsNeeded > 0
          ? `<span class="mega-prng-pill is-normal num">普通 <strong>${prng.normalRollsNeeded.toLocaleString()}</strong> 次</span>`
          : `<span class="mega-prng-pill is-muted">${m.category === "geode" ? "普通 · 晶洞随机" : "普通 · 待种子"}</span>`);

    const shinyPillHtml = m.shinyOwned
      ? `<span class="mega-prng-pill is-done-shiny">闪光 ✅</span>`
      : (prng.predictable && isValidNum(prng.shinyRollsNeeded) && prng.shinyRollsNeeded > 0
          ? `<span class="mega-prng-pill is-shiny num">闪光 <strong>${prng.shinyRollsNeeded.toLocaleString()}</strong> 次</span>`
          : `<span class="mega-prng-pill is-muted">${m.category === "geode" ? "闪光 · 晶洞随机" : "闪光 · 待种子"}</span>`);

    let nextDropHtml = "";
    if (m.pendingPickup) {
      nextDropHtml = `
        <div class="mega-next-drop-row">
          <span class="mega-next-drop-pill is-pickup">✨ 待拾取（${m.pendingPickupVariant === "shiny" ? "闪光" : "普通"}）</span>
        </div>
      `;
    } else if (!(m.normalOwned && m.shinyOwned) && prng.predictable && isValidNum(prng.nextRollsNeeded) && prng.nextRollsNeeded > 0) {
      const isNextShiny = Boolean(prng.nextDropShiny);
      nextDropHtml = `
        <div class="mega-next-drop-row">
          <span class="mega-next-drop-pill ${isNextShiny ? "is-shiny" : "is-normal"} num">⚡ 下出第 <strong>${prng.nextRollsNeeded.toLocaleString()}</strong> 次（${isNextShiny ? "闪光" : "普通"}）</span>
        </div>
      `;
    }

    const capTxt = cap != null ? `上限 ${cap}` : "无上限";
    const metaLineHtml = `
      <div class="mega-prng-meta num">
        连黑 ${dry} · 概率 ${escHtml(rateTxt)}（${escHtml(capTxt)}）
      </div>
    `;

    return `
      <div class="mega-prng-block">
        <div class="mega-prng-pills">
          ${normalPillHtml}
          ${shinyPillHtml}
        </div>
        ${nextDropHtml}
        ${metaLineHtml}
      </div>
      ${extraChips.length ? `<div class="chip-row">${extraChips.join("")}</div>` : ""}
    `;
  }

  function renderMegaPrngHeroHtml(plan, stats) {
    const summary = plan.megas.summary;
    const n = stats.normal;
    const s = stats.shiny;
    const nearest = (stats.nearestDrops || []).slice(0, 5);

    const renderStatBox = (bucket, opts) => {
      const isShiny = Boolean(opts && opts.isShiny);
      const boxCls = isShiny ? "is-shiny" : "is-normal";
      const title = isShiny ? "闪光超级石" : "普通超级石";
      const otherCount = stats.hasSeed
        ? Math.max(0, bucket.remaining - bucket.predictable)
        : Math.max(0, Number(bucket.nonPrngRemaining) || 0);
      const pendingPrngCount = Math.max(0, bucket.remaining - otherCount);

      let mainHtml = "";
      let subHtml = "";

      if (bucket.remaining <= 0) {
        mainHtml = `<span class="mega-stat-box-k">全部 ${bucket.total} 颗已毕业 🎉</span>`;
        subHtml = `野外 0 战 · 据点 0 次 · 团本 0 场`;
      } else if (!stats.hasSeed && bucket.predictable === 0) {
        mainHtml = `<span class="mega-stat-box-k">待同步 PRNG 种子（可预测石 ${pendingPrngCount} 颗）</span>`;
        subHtml = otherCount > 0
          ? `另有 ${otherCount} 颗为晶洞/团本/游戏城/培育屋来源（不计入抽次）`
          : `同步存档后显示野外/据点/团本精确剩余抽次`;
      } else if (bucket.predictable === 0) {
        mainHtml = `<span class="mega-stat-box-k">可预测超级石已全部集齐</span>`;
        subHtml = `已统计 0 颗可预测石 · 另有 ${otherCount} 颗为晶洞/团本/游戏城/培育屋来源`;
      } else {
        const wildVal = bucket.byCategory.wild.toLocaleString();
        const spotVal = bucket.byCategory.spot.toLocaleString();
        const raidVal = bucket.byCategory.raid.toLocaleString();
        mainHtml = `
          <span><span class="mega-stat-box-k">野外</span> <strong class="mega-stat-box-val" style="font-size:15px;">${wildVal}</strong> <span class="mega-stat-box-unit">战</span></span>
          <span class="mega-stat-box-k">·</span>
          <span><span class="mega-stat-box-k">据点</span> <strong class="mega-stat-box-val" style="font-size:15px;">${spotVal}</strong> <span class="mega-stat-box-unit">次</span></span>
          <span class="mega-stat-box-k">·</span>
          <span><span class="mega-stat-box-k">团本</span> <strong class="mega-stat-box-val" style="font-size:15px;">${raidVal}</strong> <span class="mega-stat-box-unit">场</span></span>
        `;
        const scopeParts = [
          otherCount > 0
            ? `已统计 ${bucket.predictable} 颗可预测石 · 另有 ${otherCount} 颗为晶洞/团本/游戏城/培育屋来源`
            : `已统计全部 ${bucket.predictable} 颗剩余可预测石`
        ];
        if (bucket.byCategory.spot > 0) {
          scopeParts.push(`据点每次约 15 战冷却`);
        }
        if (isShiny) {
          scopeParts.push(`含普通阶段累计`);
        }
        subHtml = scopeParts.join(" · ");
      }

      return `
        <div class="mega-stat-box ${boxCls}">
          <div class="mega-stat-box-head">
            <span class="mega-stat-box-title">${title}</span>
            <span class="mega-stat-box-progress num">已得 ${bucket.owned}/${bucket.total} · 剩余 ${bucket.remaining} 颗</span>
          </div>
          <div class="mega-stat-box-main num" style="flex-wrap:wrap;gap:4px 8px;align-items:baseline;">
            ${mainHtml}
          </div>
          <div class="mega-stat-box-sub num" style="white-space:normal;overflow:visible;text-overflow:clip;line-height:1.45;">
            ${escHtml(subHtml)}
          </div>
        </div>
      `;
    };

    const nearestHtml = nearest.length > 0
      ? nearest.map((d) => {
          const label = d.stoneName || d.name || d.key;
          const isShiny = Boolean(d.nextDropShiny);
          const unit = d.category === "wild" ? "战" : (d.category === "raid" || d.category === "story_raid" ? "场" : "次");
          return `
            <button type="button" class="mega-nearest-chip ${isShiny ? "is-shiny" : "is-normal"} num" data-mega-quick-search="${escHtml(label)}" title="点击快速筛选 ${escHtml(label)}">
              <span class="mega-nearest-name">${escHtml(label)}</span>
              <span class="mega-nearest-dot">·</span>
              <span class="mega-nearest-draws">${d.nextRollsNeeded}${unit}出${isShiny ? "闪" : "普通"}</span>
            </button>
          `;
        }).join("")
      : `<span class="mega-nearest-empty">${stats.hasSeed ? "全部可推演超级石已毕业 🎉" : "当前存档暂无可推演 PRNG 种子"}</span>`;

    return `
      <section class="card mega-prng-hero" id="megaPrngHero">
        <div class="mega-prng-hero-head">
          <div class="mega-prng-hero-title-wrap">
            <h3 class="mega-prng-hero-title">可预测超级石剩余抽次</h3>
          </div>
          <div class="mega-prng-hero-badges">
            <span class="chip ${stats.hasSeed ? "chip-teal" : "chip-gold"}">${stats.hasSeed ? "精确推演" : "待种子"}</span>
            ${summary.pendingPickupCount > 0 ? `<span class="chip chip-red num">待拾取 ${summary.pendingPickupCount}</span>` : ""}
          </div>
        </div>

        <div class="mega-stat-compare-grid">
          ${renderStatBox(n, { isShiny: false })}
          ${renderStatBox(s, { isShiny: true })}
        </div>

        <div class="mega-nearest-bar">
          <div class="mega-nearest-label">⚡ 即将出货（最近 5 颗）</div>
          <div class="mega-nearest-chips">${nearestHtml}</div>
        </div>
      </section>
    `;
  }

  function renderMegaStandbyCountdownHtml(plan) {
    if (!plan || !plan.world) return "";
    const openTimedMegas = (plan.megas?.items || []).filter(
      (m) => m.status !== "done" && m.status !== "locked" && m.windowOpenNow && (m.category === "raid" || m.category === "story_raid" || (m.when && m.when !== "base"))
    );
    const upcoming24h = filterUpcomingForecastWindows(plan).filter((w) => {
      if (w.kind === "dex_weather") return false;
      const inMin = w.startsAt != null ? Math.ceil((Number(w.startsAt) - plan.now) / 60000) : Number(w.inMin || 9999);
      return inMin > 0 && inMin <= 1440;
    });
    const nextWin = upcoming24h[0] || null;
    const nextInMin = nextWin
      ? (nextWin.startsAt != null ? Math.max(1, Math.ceil((Number(nextWin.startsAt) - plan.now) / 60000)) : Number(nextWin.inMin || 1))
      : null;

    return `
      <div class="standby-banner" id="megaStandbyBanner">
        <div>
          <div class="standby-banner-title">⏱ 24h 窗口倒计时</div>
          <div class="standby-banner-sub">
            ${nextWin
              ? `下一窗口：${escHtml(nextWin.title || nextWin.key)}（${escHtml(formatForecastLocalTime(nextWin.startsAt, plan.now))} · ${escHtml(formatCountdownMin(nextInMin))}）`
              : "24h 内无新限时窗口"}
          </div>
        </div>
        <div class="utility-group">
          <span class="chip ${openTimedMegas.length > 0 ? "chip-teal" : "chip-cobalt"} num">开放 ${openTimedMegas.length}</span>
          <span class="chip chip-gold num">24h ${upcoming24h.length}</span>
        </div>
      </div>
    `;
  }

  function renderMegasTabHtml(state) {
    const plan = state.plan;
    if (!plan || !state.save) {
      return renderEmptyStateHtml(state);
    }
    const megaRollStats = resolveMegaRollStats(plan, state);
    const userPrefs = normalizeUserPrefs(state.userPrefs);
    const pinnedSet = new Set(userPrefs.pinnedTargets);
    const ignoredSet = new Set(userPrefs.ignoredTargets);
    const isMegaPinned = (m) => {
      const target = getMegaPrefTarget(m);
      return !ignoredSet.has(target) && (pinnedSet.has(target) || pinnedSet.has(String(m.megaId)));
    };
    const isMegaIgnored = (m) => {
      const target = getMegaPrefTarget(m);
      return ignoredSet.has(target) || ignoredSet.has(String(m.megaId));
    };

    const variantFilter = state.megaVariantFilter || "all";
    const megaSort = state.megaSort || "prng_asc";
    const baseFiltered = filterMegaItems(plan.megas.items, state.megaFilter, state.megaQuery, variantFilter);
    const visibleFiltered = sortMegaItems(
      state.showIgnored ? baseFiltered : baseFiltered.filter((m) => !isMegaIgnored(m)),
      megaSort,
      isMegaPinned,
      isMegaIgnored
    );

    const pinnedCount = userPrefs.pinnedTargets.length;
    const ignoredCount = userPrefs.ignoredTargets.length;

    const heroHtml = renderMegaPrngHeroHtml(plan, megaRollStats);

    const prefsBarHtml = (pinnedCount > 0 || ignoredCount > 0 || state.showIgnored) ? `
      <div class="utility-bar">
        <div class="utility-group">
          ${pinnedCount > 0 ? `<span class="chip chip-gold num">📌 已置顶 ${pinnedCount}</span>` : ""}
        </div>
        <div class="utility-group">
          ${(ignoredCount > 0 || state.showIgnored) ? `
            <button type="button" class="filter-pill ${state.showIgnored ? "active" : ""}" data-action="toggle-show-ignored">
              <span>显示已忽略 (${ignoredCount})</span>
            </button>
          ` : ""}
          ${(pinnedCount > 0 || ignoredCount > 0) ? `
            <button type="button" class="btn btn-sm btn-danger" data-action="clear-prefs">清空置顶/忽略</button>
          ` : ""}
        </div>
      </div>
    ` : "";

    const filtersHtml = `
      <div class="mega-controls-panel">
        <div class="filter-bar" role="group" aria-label="Mega 石分类筛选">
          ${MEGA_FILTERS.map((f) => {
            const cnt = filterMegaItems(plan.megas.items, f.key, "", variantFilter).length;
            return `
              <button type="button" class="filter-pill ${state.megaFilter === f.key ? "active" : ""}" data-mega-filter="${f.key}">
                <span>${escHtml(f.label)}</span>
                <span class="count">${cnt}</span>
              </button>
            `;
          }).join("")}
        </div>
        <div class="mega-controls-subrow">
          <div class="filter-bar mega-variant-bar" role="group" aria-label="Mega 石形态筛选">
            ${MEGA_VARIANT_FILTERS.map((vf) => {
              const cnt = filterMegaItems(plan.megas.items, state.megaFilter, "", vf.key).length;
              return `
                <button type="button" class="filter-pill filter-pill-sm ${variantFilter === vf.key ? "active" : ""}" data-mega-variant-filter="${vf.key}">
                  <span>${escHtml(vf.label)}</span>
                  <span class="count">${cnt}</span>
                </button>
              `;
            }).join("")}
          </div>
          <label class="mega-sort-wrap" for="megaSortSelect">
            <span class="mega-sort-label">排序</span>
            <select id="megaSortSelect" class="mega-sort-select" aria-label="超级石排序方式">
              ${MEGA_SORT_OPTIONS.map((opt) => `
                <option value="${opt.key}" ${megaSort === opt.key ? "selected" : ""}>${escHtml(opt.label)}</option>
              `).join("")}
            </select>
          </label>
        </div>
        <input
          type="search"
          class="search-input"
          id="megaSearchInput"
          placeholder="搜索 Mega 名称、进化石、路线或编号..."
          value="${escHtml(state.megaQuery)}"
        >
      </div>
    `;

    const cardsHtml = visibleFiltered.length === 0
      ? `<div class="card muted-empty">${baseFiltered.length > 0 && !state.showIgnored ? "当前筛选条件下的 Mega 项均已忽略，可点击上方“显示已忽略”恢复。" : "没有符合当前筛选条件的 Mega 项。"}</div>`
      : `<div class="cards-grid mega-list">${visibleFiltered.map((m) => {
          const megaTarget = getMegaPrefTarget(m);
          const pinned = isMegaPinned(m);
          const ignored = isMegaIgnored(m);
          const statusChips = [];
          if (pinned) statusChips.push(`<span class="chip chip-gold">📌 已置顶</span>`);
          if (ignored) statusChips.push(`<span class="chip">已忽略</span>`);
          statusChips.push(`<span class="chip">${escHtml(CATEGORY_ZH[m.category] || m.category)}</span>`);
          if (m.when) statusChips.push(`<span class="chip chip-cobalt">${escHtml(formatWhen(m.when))}</span>`);
          if (m.pendingPickup) {
            statusChips.push(`<span class="chip chip-red">待拾取（${m.pendingPickupVariant === "shiny" ? "闪光" : "普通"}）</span>`);
          } else if (m.status === "done") {
            statusChips.push(`<span class="chip chip-teal">双形态毕业</span>`);
          } else if (m.status === "locked") {
            statusChips.push(`<span class="chip">未解锁</span>`);
          } else if (m.windowOpenNow) {
            statusChips.push(`<span class="chip chip-teal">窗口开启中</span>`);
          }

          const cardCls = [
            "card",
            "mega-card",
            m.pendingPickup ? "card-accent" : "",
            pinned ? "is-pinned" : "",
            ignored ? "is-ignored" : ""
          ].filter(Boolean).join(" ");

          return `
            <article class="${cardCls}">
              <div class="mega-card-head">
                <div class="mega-title-group">
                  <div class="mega-name"><span class="dex-id">#${m.megaId}</span> ${escHtml(m.name)}</div>
                  <div class="mega-stone">${escHtml(m.stoneName)} · ${escHtml(m.routeZh || "")}</div>
                </div>
                <div class="owned-pair">
                  <span class="own-tag ${m.normalOwned ? "is-owned" : ""}">普通 ${m.normalOwned ? "✓" : "✗"}</span>
                  <span class="own-tag ${m.shinyOwned ? "is-shiny-owned" : ""}">闪光 ${m.shinyOwned ? "✓" : "✗"}</span>
                </div>
              </div>
              <div class="chip-row">${statusChips.join("")}</div>
              ${renderMegaPitySection(m, state.save)}
              <div class="card-actions">
                <button type="button" class="card-action-btn ${pinned ? "is-pinned" : ""}" data-pin-target="${escHtml(megaTarget)}">${pinned ? "取消置顶" : "置顶"}</button>
                <button type="button" class="card-action-btn ${ignored ? "is-ignored-btn" : ""}" data-ignore-target="${escHtml(megaTarget)}">${ignored ? "恢复" : "忽略"}</button>
              </div>
            </article>
          `;
        }).join("")}</div>`;

    return `<div class="section-stack">${heroHtml}${renderMegaStandbyCountdownHtml(plan)}${prefsBarHtml}${filtersHtml}${cardsHtml}</div>`;
  }

  function getFilteredQuestEntries(dex, rawQuery) {
    const qp = dex.questProgress;
    const entries = [
      { key: "spiritomb", id: 442, name: "花岩怪", region: "sinnoh", hay: "#442 442 花岩怪 神奥 灵魂之塔 幽灵 灵魂 夜晚", data: qp.spiritomb },
      { key: "rotom", id: 479, name: "洛托姆", region: "sinnoh", hay: `#479 479 洛托姆 神奥 森之洋馆 电视 家电 ${(qp.rotom?.appliances || []).map((a) => `${a.name} ${a.routeZh || ""}`).join(" ")}`, data: qp.rotom },
      { key: "axew", id: 610, name: "牙牙", region: "unova", hay: "#610 610 牙牙 合众 吹寄洞穴 牙牙之牙", data: qp.axew },
      { key: "larvesta", id: 636, name: "燃烧虫", region: "unova", hay: "#636 636 燃烧虫 合众 荒野名胜区 晴天 赠蛋", data: qp.larvesta },
      { key: "manaphy", id: 490, name: "玛纳霏", region: "sinnoh", hay: "#490 490 #489 489 玛纳霏 霏欧纳 神奥 水路 孵蛋", data: qp.manaphy },
      { key: "zygarde", id: 718, name: "基格尔德", region: "kalos", hay: "#718 718 #716 716 #717 717 基格尔德 卡洛斯 终结洞窟 哲尔尼亚斯 伊裴尔塔尔 细胞", data: qp.zygarde }
    ];
    const q = String(rawQuery || "").trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => {
      if (e.hay.toLowerCase().includes(q)) return true;
      if (/^#\d+$/.test(q) && String(e.id) === q.slice(1)) return true;
      return false;
    });
  }

  function renderQuestsHtml(dex, stateObj, queryFilter) {
    const st = stateObj || state;
    const matched = getFilteredQuestEntries(dex, queryFilter);
    if (matched.length === 0) {
      return `<div class="card muted-empty">没有匹配搜索词的支线任务</div>`;
    }
    const cards = [];

    for (const entry of matched) {
      if (entry.key === "spiritomb") {
        const sp = entry.data;
        cards.push(`
          <div class="quest-card ${sp.done ? "is-done" : (sp.readyToTrigger ? "is-ready" : "")}">
            <div class="quest-card-top">
              ${renderMonAvatarHtml(442, { name: "花岩怪", state: st })}
              <div class="quest-card-head">
                <div class="card-title-row">
                  <div class="card-title">#442 花岩怪</div>
                  <span class="chip ${sp.done ? "chip-teal" : (sp.readyToTrigger ? "chip-teal" : "chip-gold")}">
                    ${sp.done ? "已完成" : (sp.readyToTrigger ? "可立即触发！" : "进行中")}
                  </span>
                </div>
                <div class="dex-detail">神奥 · 灵魂之塔（夜晚触发）</div>
              </div>
            </div>
            <div class="chip-row mt-6">
              <span class="chip ${sp.ghostsOwned >= sp.ghostsNeed ? "chip-teal" : ""} num">幽灵图鉴 ${sp.ghostsOwned}/${sp.ghostsNeed}</span>
              <span class="chip ${sp.soulsOwned >= sp.soulsNeed ? "chip-teal" : ""} num">灵魂道具 ${sp.soulsOwned}/${sp.soulsNeed}</span>
            </div>
          </div>
        `);
      } else if (entry.key === "rotom") {
        const rt = entry.data;
        cards.push(`
          <div class="quest-card ${rt.done ? "is-done" : (rt.readyToTrigger ? "is-ready" : "")}">
            <div class="quest-card-top">
              ${renderMonAvatarHtml(479, { name: "洛托姆", state: st })}
              <div class="quest-card-head">
                <div class="card-title-row">
                  <div class="card-title">#479 洛托姆</div>
                  <span class="chip ${rt.done ? "chip-teal" : "chip-cobalt"} num">
                    本体 ${rt.baseDone ? "✓" : "✗"} · 家电 ${rt.appliancesDone}/${rt.appliancesTotal}
                  </span>
                </div>
                <div class="dex-detail">神奥 · 森之洋馆（夜晚触发电视）后解锁 5 家电形态</div>
              </div>
            </div>
            <div class="chip-row mt-6">
              ${rt.appliances.map((ap) => `
                <span class="chip ${ap.done ? "chip-teal" : ""}" title="${escHtml(ap.routeZh)} (${escHtml(formatWhen(ap.when))})">
                  ${escHtml(ap.name)} ${ap.done ? "✓" : "✗"}
                </span>
              `).join("")}
            </div>
          </div>
        `);
      } else if (entry.key === "axew") {
        const ax = entry.data;
        cards.push(`
          <div class="quest-card ${ax.done ? "is-done" : (ax.readyToTrigger ? "is-ready" : "")}">
            <div class="quest-card-top">
              ${renderMonAvatarHtml(610, { name: "牙牙", state: st })}
              <div class="quest-card-head">
                <div class="card-title-row">
                  <div class="card-title">#610 牙牙</div>
                  <span class="chip ${ax.done ? "chip-teal" : (ax.readyToTrigger ? "chip-teal" : "chip-gold")} num">
                    ${ax.done ? "已完成" : `牙牙之牙 ${ax.fangsOwned}/${ax.fangsNeed}`}
                  </span>
                </div>
                <div class="dex-detail">合众 · 吹寄洞穴（10% 掉落牙牙之牙，集齐 10 颗触发）</div>
              </div>
            </div>
          </div>
        `);
      } else if (entry.key === "larvesta") {
        const lv = entry.data;
        cards.push(`
          <div class="quest-card ${lv.done ? "is-done" : (lv.readyToTrigger ? "is-ready" : "")}">
            <div class="quest-card-top">
              ${renderMonAvatarHtml(636, { name: "燃烧虫", state: st })}
              <div class="quest-card-head">
                <div class="card-title-row">
                  <div class="card-title">#636 燃烧虫</div>
                  <span class="chip ${lv.done ? "chip-teal" : (lv.readyToTrigger ? "chip-teal" : "chip-gold")}">
                    ${lv.done ? "已完成" : (lv.readyToTrigger ? "晴天可触发！" : (lv.unovaChampion ? "等待荒野名胜区晴天" : "需合众冠军徽章"))}
                  </span>
                </div>
                <div class="dex-detail">合众 · 荒野名胜区（晴天触发赠蛋）</div>
              </div>
            </div>
          </div>
        `);
      } else if (entry.key === "manaphy") {
        const mn = entry.data;
        cards.push(`
          <div class="quest-card ${mn.done ? "is-done" : (mn.readyToTrigger ? "is-ready" : "")}">
            <div class="quest-card-top">
              ${renderMonAvatarHtml(490, { name: "玛纳霏", state: st })}
              <div class="quest-card-head">
                <div class="card-title-row">
                  <div class="card-title">#490 玛纳霏</div>
                  <span class="chip ${mn.done ? "chip-teal" : (mn.readyToTrigger ? "chip-teal" : "chip-gold")} num">
                    ${mn.done ? "已完成" : `孵蛋 ${mn.hatchesCount}/${mn.hatchesNeed}`}
                  </span>
                </div>
                <div class="dex-detail">神奥 · 220/223/226 号水路 · 神奥冠军 ${mn.sinnohChampion ? "✓" : "✗"}（获得后培育屋可孵 #489 霏欧纳）</div>
              </div>
            </div>
          </div>
        `);
      } else if (entry.key === "zygarde") {
        const zy = entry.data;
        const zyPct = Math.min(100, Math.round((zy.cellsOwned / zy.cellsNeed) * 100));
        cards.push(`
          <div class="quest-card ${zy.done ? "is-done" : (zy.readyToTrigger ? "is-ready" : "")}">
            <div class="quest-card-top">
              ${renderMonAvatarHtml(718, { name: "基格尔德", state: st })}
              <div class="quest-card-head">
                <div class="card-title-row">
                  <div class="card-title">#718 基格尔德</div>
                  <span class="chip ${zy.done ? "chip-teal" : (zy.readyToTrigger ? "chip-teal" : "chip-purple")} num">
                    ${zy.done ? "已完成" : `细胞 ${zy.cellsOwned}/${zy.cellsNeed}`}
                  </span>
                </div>
                <div class="dex-detail">卡洛斯 · 终结洞窟（需哲尔尼亚斯 + 伊裴尔塔尔 + 100 细胞）</div>
              </div>
            </div>
            <div class="chip-row mt-6">
              <span class="chip ${zy.hasXerneas ? "chip-teal" : "chip-red"}">#716 哲尔尼亚斯 ${zy.hasXerneas ? "✓" : "✗"}</span>
              <span class="chip ${zy.hasYveltal ? "chip-teal" : "chip-red"}">#717 伊裴尔塔尔 ${zy.hasYveltal ? "✓" : "✗"}</span>
            </div>
            <div class="bar-wrap mt-6">
              <div class="bar-track"><div class="bar-fill fill-purple" style="width:${zyPct}%"></div></div>
            </div>
          </div>
        `);
      }
    }

    return `<div class="cards-grid quest-list">${cards.join("")}</div>`;
  }

  function renderDexTabHtml(state) {
    const plan = state.plan;
    if (!plan || !state.save) {
      return renderEmptyStateHtml(state);
    }

    const Overlay = global.MegaDexOverlay;
    const dex = plan.dex;
    const overallPct = (dex.summary.pct * 100).toFixed(1);
    const hasUnown = dex.dexOwnedSet.has(201);
    const regFilter = state.dexRegion;
    const q = String(state.dexQuery || "").trim().toLowerCase();
    const byRegion = (arr) => (!regFilter ? arr : arr.filter((x) => x.region === regFilter));
    const filterList = (arr) => byRegion(arr).filter((x) => matchesDexSearchQuery(x, q));

    const readyAllCount = byRegion(dex.missing.readyEvo).length;
    const xpAllCount = byRegion(dex.missing.needXpEvo).length;
    const wildAllCount = byRegion(dex.missing.wildNow).length;

    const headerCard = `
      <div class="card dex-hero-card">
        <div class="card-title-row">
          <h2 class="card-title">721 全国图鉴总进度</h2>
          <span class="chip chip-cobalt num">${dex.summary.owned} / ${dex.summary.total} (${overallPct}%)</span>
        </div>
        <div class="bar-wrap mt-6">
          <div class="bar-track"><div class="bar-fill fill-teal" style="width:${overallPct}%"></div></div>
        </div>
        <div class="dex-kpi-strip mt-8">
          <button type="button" class="dex-kpi-cell is-btn" data-action="dex-reset-filters" title="清除地区与搜索筛选并回到图鉴缺口总览">
            <span class="dex-kpi-v num">${dex.summary.missing}</span>
            <span class="dex-kpi-k">总缺口</span>
          </button>
          <button type="button" class="dex-kpi-cell is-btn" data-dex-sub="readyEvo">
            <span class="dex-kpi-v num is-teal">${readyAllCount}</span>
            <span class="dex-kpi-k">立即可进化</span>
          </button>
          <button type="button" class="dex-kpi-cell is-btn" data-dex-sub="needXpEvo">
            <span class="dex-kpi-v num is-cobalt">${xpAllCount}</span>
            <span class="dex-kpi-k">待练级进化</span>
          </button>
          <button type="button" class="dex-kpi-cell is-btn" data-dex-sub="wildNow">
            <span class="dex-kpi-v num is-gold">${wildAllCount}</span>
            <span class="dex-kpi-k">野外可抓</span>
          </button>
        </div>
        <div class="chip-row mt-8">
          <span class="chip ${hasUnown ? "chip-teal" : "chip-gold"}">
            ${hasUnown ? "#201 未知图腾已计入城都" : "#201 未知图腾（27 字母任一均计入城都）"}
          </span>
          ${regFilter ? `<button type="button" class="chip chip-cobalt" data-dex-region="">地区: ${escHtml(dex.regions[regFilter]?.name || regFilter)} ×</button>` : ""}
        </div>
        <div class="dex-search-row mt-8">
          <input
            type="search"
            class="search-input"
            id="dexSearchInput"
            placeholder="搜索图鉴缺口精灵名、#编号、地区或路线…"
            value="${escHtml(state.dexQuery || "")}"
          >
          ${q ? `<button type="button" class="btn btn-sm" data-action="dex-clear-query">清除</button>` : ""}
        </div>
      </div>
    `;

    const regionsHtml = `
      <div class="region-grid">
        ${dex.regionList.map((r) => {
          const rPct = Math.round(r.pct * 100);
          const selected = regFilter === r.key;
          return `
            <button type="button" class="region-card ${selected ? "selected" : ""}" data-dex-region="${r.key}">
              <div class="region-top">
                <span>${escHtml(r.name)}</span>
                <span class="num">${r.owned}/${r.total}</span>
              </div>
              <div class="bar-wrap">
                <div class="bar-track"><div class="bar-fill ${r.complete ? "fill-teal" : (r.nearDone ? "fill-gold" : "fill-cobalt")}" style="width:${rPct}%"></div></div>
              </div>
              <div class="region-sub num">
                <span>${r.complete ? "✓ 满图鉴" : (r.nearDone ? `近满 · 差 ${r.missingCount}` : `差 ${r.missingCount}`)}</span>
                <span>闪 +${(r.shinyBonus * 100).toFixed(0)}%</span>
              </div>
            </button>
          `;
        }).join("")}
      </div>
    `;

    const subCounts = {
      readyEvo: filterList(dex.missing.readyEvo).length,
      needXpEvo: filterList(dex.missing.needXpEvo).length,
      wildNow: filterList(dex.missing.wildNow).length,
      wildTimed: filterList(dex.missing.wildTimed).length,
      breed_fossil: filterList(dex.missing.nursery).length + filterList(dex.missing.fossil).length,
      quest: getFilteredQuestEntries(dex, q).length,
      casino_roamer: filterList(dex.missing.casino).length + filterList(dex.missing.roamer).length
    };

    const subFilterBar = `
      <div class="filter-bar" role="group" aria-label="图鉴缺口分类">
        ${DEX_SUBFILTERS.map((sf) => `
          <button type="button" class="filter-pill ${state.dexSubFilter === sf.key ? "active" : ""}" data-dex-sub="${sf.key}">
            <span>${escHtml(sf.label)}</span>
            <span class="count">${subCounts[sf.key] ?? 0}</span>
          </button>
        `).join("")}
      </div>
    `;

    let bodyHtml = "";
    const sub = state.dexSubFilter;

    if (sub === "readyEvo") {
      const list = filterList(dex.missing.readyEvo);
      const waitList = filterList(dex.missing.waitingEvo);
      const itemList = filterList(dex.missing.needItemEvo);
      bodyHtml = `
        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">立即可进化（${list.length}）</h3>
          </div>
          ${list.length === 0 ? `<div class="muted-empty">${q ? "没有匹配搜索词的可进化精灵" : "暂无可进化缺口"}</div>` : `<div class="dex-rows-grid">${list.slice(0, 60).map((e) => {
            const tags = [];
            if (e.method === "level") tags.push(`<span class="chip chip-teal num">Lv.${e.curLv} ≥ ${e.goalLv}</span>`);
            if (e.method === "item") tags.push(`<span class="chip chip-cobalt">道具: ${escHtml(e.itemZh || e.item)}</span>`);
            if (e.flipRequired) tags.push(`<span class="chip chip-gold">需翻转设备</span>`);
            if (e.partyNeeded) tags.push(`<span class="chip chip-gold">同队需 #${e.partyNeeded} ${escHtml(Overlay.speciesName(e.partyNeeded))}</span>`);
            if (e.shedinja) tags.push(`<span class="chip chip-purple">脱壳忍者</span>`);
            return `
              <div class="dex-row dex-card-row">
                <div class="dex-evo-pair">
                  ${renderMonAvatarHtml(e.id, { name: e.fromName, size: "sm", state })}
                  <span class="dex-evo-arrow" aria-hidden="true">→</span>
                  ${renderMonAvatarHtml(e.targetId, { name: e.name, state })}
                </div>
                <div class="dex-row-main">
                  <div class="dex-row-title"><span class="dex-id num">#${e.targetId}</span> <span class="dex-name">${escHtml(e.name)}</span></div>
                  <div class="dex-detail">由 #${e.id} ${escHtml(e.fromName)} 进化</div>
                  <div class="chip-row mt-4">${tags.join("")}</div>
                </div>
              </div>
            `;
          }).join("")}</div>`}
        </div>
        ${(waitList.length > 0 || itemList.length > 0) ? `
          <div class="card">
            <details class="compact-details">
              <summary>条件等待 (${waitList.length}) / 缺道具进化 (${itemList.length})</summary>
              <div class="dex-rows-grid mt-6">
                ${waitList.slice(0, 30).map((e) => `
                  <div class="dex-row dex-card-row">
                    ${renderMonAvatarHtml(e.targetId, { name: e.name, size: "sm", state })}
                    <div class="dex-row-main">
                      <div class="dex-row-title"><span class="dex-id num">#${e.targetId}</span> <span class="dex-name">${escHtml(e.name)}</span></div>
                      <div class="dex-detail">由 ${escHtml(e.fromName)} · 等待: ${escHtml((e.waitingFor || []).join(", "))}</div>
                    </div>
                  </div>
                `).join("")}
                ${itemList.slice(0, 30).map((e) => `
                  <div class="dex-row dex-card-row">
                    ${renderMonAvatarHtml(e.targetId, { name: e.name, size: "sm", state })}
                    <div class="dex-row-main">
                      <div class="dex-row-title"><span class="dex-id num">#${e.targetId}</span> <span class="dex-name">${escHtml(e.name)}</span></div>
                      <div class="dex-detail">由 ${escHtml(e.fromName)} · 缺道具: ${escHtml(e.itemZh || e.missingItem)}</div>
                    </div>
                  </div>
                `).join("")}
              </div>
            </details>
          </div>
        ` : ""}
      `;
    } else if (sub === "needXpEvo") {
      const list = filterList(dex.missing.needXpEvo);
      const upUidSet = new Set((state.pilotConfig?.cfg?.upList || []).map((x) => String(x?.uid ?? x)));
      bodyHtml = `
        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">待升级进化 · Auto-up 队列（${list.length}）</h3>
            <button type="button" class="card-action-btn" data-action="goto-autofarm-autoup">选精灵面板 ›</button>
          </div>
          ${list.length > 0 ? `
            <div class="dex-autoup-actions">
              <button type="button" class="btn btn-sm btn-teal" data-action="push-autoup">一键推入 Auto-up (${list.length})</button>
              <button type="button" class="btn btn-sm btn-primary" data-action="copy-autoup">复制队列</button>
            </div>
          ` : ""}
          ${list.length === 0 ? `<div class="muted-empty">${q ? "没有匹配搜索词的待练级精灵" : "暂无待练级进化"}</div>` : `<div class="dex-rows-grid">${list.slice(0, 60).map((e) => {
            const pct = e.goalLv > 0 ? Math.min(100, Math.round((e.curLv / e.goalLv) * 100)) : 0;
            const queued = Boolean(e.uid && upUidSet.has(String(e.uid)));
            return `
              <div class="dex-row dex-card-row">
                <div class="dex-evo-pair">
                  ${renderMonAvatarHtml(e.id, { name: e.fromName, size: "sm", state })}
                  <span class="dex-evo-arrow" aria-hidden="true">→</span>
                  ${renderMonAvatarHtml(e.targetId, { name: e.name, state })}
                </div>
                <div class="dex-row-main">
                  <div class="dex-row-title"><span class="dex-id num">#${e.targetId}</span> <span class="dex-name">${escHtml(e.name)}</span></div>
                  <div class="dex-detail num">#${e.id} ${escHtml(e.fromName)} · Lv.${e.curLv} → Lv.${e.goalLv}（差 ${e.levelsNeeded} 级）</div>
                  <div class="dex-mini-bar"><i style="width:${pct}%"></i></div>
                </div>
                <div class="dex-row-side">
                  ${e.uid
                    ? `<button type="button" class="card-action-btn ${queued ? "is-pinned" : ""}" data-action="up-add-single" data-uid="${escHtml(String(e.uid))}" data-goal="${e.goalLv}">${queued ? "已在队列" : "＋ 练级"}</button>`
                    : `<span class="chip ${e.levelsNeeded <= 5 ? "chip-teal" : "chip-cobalt"} num">差 ${e.levelsNeeded} 级</span>`}
                </div>
              </div>
            `;
          }).join("")}</div>`}
        </div>
      `;
    } else if (sub === "wildNow") {
      const list = filterList(dex.missing.wildNow);
      bodyHtml = `
        ${buildBerryChipsHtml(dex.berryRec) ? `<div class="card"><div class="card-title-row"><div class="card-title">推荐抓捕树果</div><button type="button" class="card-action-btn" data-action="goto-autofarm-snacks">去配自动续吃 ›</button></div>${buildBerryChipsHtml(dex.berryRec)}</div>` : ""}
        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">当前野外可抓（${list.length}）</h3>
          </div>
          ${list.length === 0 ? `<div class="muted-empty">${q ? "没有匹配搜索词的野外缺口" : "当前无可抓缺口"}</div>` : `<div class="dex-rows-grid">${list.slice(0, 60).map((sp) => `
            <div class="dex-row dex-card-row">
              ${renderMonAvatarHtml(sp.id, { name: sp.name, state })}
              <div class="dex-row-main">
                <div class="dex-row-title">
                  <span class="dex-id num">#${sp.id}</span>
                  <span class="dex-name">${escHtml(sp.name)}</span>
                  ${sp.needsBaseName ? `<span class="chip">抓 ${escHtml(sp.needsBaseName)}</span>` : ""}
                </div>
                <div class="dex-detail">📍 ${escHtml(sp.route?.routeKey || "野外")} · ${escHtml(formatWhen(sp.when))} · 捕获度 <span class="num">${sp.captureRate}</span></div>
              </div>
              <span class="chip ${sp.tier >= 2 ? "chip-gold" : ""} num">T${sp.tier}</span>
            </div>
          `).join("")}</div>`}
          ${list.length > 60 ? `<div class="muted-empty num">已展示前 60 只（共 ${list.length} 只，可点击上方地区卡片或搜索缩小范围）</div>` : ""}
        </div>
      `;
    } else if (sub === "wildTimed") {
      const list = filterList(dex.missing.wildTimed);
      bodyHtml = `
        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">限时天气 / 特殊（${list.length}）</h3>
          </div>
          ${list.length === 0 ? `<div class="muted-empty">${q ? "没有匹配搜索词的限时缺口" : "暂无限时缺失图鉴"}</div>` : `<div class="dex-rows-grid">${list.slice(0, 60).map((sp) => `
            <div class="dex-row dex-card-row">
              ${renderMonAvatarHtml(sp.id, { name: sp.name, state })}
              <div class="dex-row-main">
                <div class="dex-row-title"><span class="dex-id num">#${sp.id}</span> <span class="dex-name">${escHtml(sp.name)}</span></div>
                <div class="dex-detail">
                  ${sp.route ? `📍 ${escHtml(sp.route.routeKey)}` : escHtml(sp.note || "特殊来源")}
                  ${sp.needsBaseName ? ` · 抓 #${sp.needsBaseId} ${escHtml(sp.needsBaseName)}` : ""}
                </div>
              </div>
              <span class="chip chip-cobalt">${escHtml(sp.when ? formatWhen(sp.when) : (sp.source || "特殊"))}</span>
            </div>
          `).join("")}</div>`}
        </div>
      `;
    } else if (sub === "breed_fossil") {
      const babies = filterList(dex.missing.nursery);
      const fossils = filterList(dex.missing.fossil);
      bodyHtml = `
        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">培育屋幼年 & 霏欧纳（${babies.length}）</h3>
          </div>
          ${babies.length === 0 ? `<div class="muted-empty">${q ? "无匹配项" : "培育屋专属幼年图鉴已全部收集！"}</div>` : `<div class="dex-rows-grid">${babies.map((b) => `
            <div class="dex-row dex-card-row">
              ${renderMonAvatarHtml(b.id, { name: b.name, state })}
              <div class="dex-row-main">
                <div class="dex-row-title"><span class="dex-id num">#${b.id}</span> <span class="dex-name">${escHtml(b.name)}</span></div>
                <div class="dex-detail">${b.isPhione ? (b.needsManaphy ? "需先完成 #490 玛纳霏任务后孵蛋" : "将 #490 玛纳霏放入培育屋孵蛋") : (b.needsBaseName ? `孵出 #${b.needsBaseId} ${escHtml(b.needsBaseName)} 后进化` : "培育屋孵蛋获得")}</div>
              </div>
              <span class="chip chip-teal">培育屋</span>
            </div>
          `).join("")}</div>`}
        </div>
        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">地下化石复活（${fossils.length}）</h3>
          </div>
          ${fossils.length === 0 ? `<div class="muted-empty">${q ? "无匹配项" : "全部 11 支化石系图鉴已收集！"}</div>` : `<div class="dex-rows-grid">${fossils.map((f) => `
            <div class="dex-row dex-card-row">
              ${renderMonAvatarHtml(f.id, { name: f.name, state })}
              <div class="dex-row-main">
                <div class="dex-row-title"><span class="dex-id num">#${f.id}</span> <span class="dex-name">${escHtml(f.name)}</span></div>
                ${f.needsBaseName ? `<div class="dex-detail">复活 #${f.needsBaseId} ${escHtml(f.needsBaseName)} 后进化</div>` : `<div class="dex-detail">地下通道挖矿获得化石复活</div>`}
              </div>
              <span class="chip chip-gold">地下化石</span>
            </div>
          `).join("")}</div>`}
        </div>
      `;
    } else if (sub === "quest") {
      bodyHtml = renderQuestsHtml(dex, state, q);
    } else if (sub === "casino_roamer") {
      const casinoList = filterList(dex.missing.casino);
      const roamers = filterList(dex.missing.roamer);
      const legendaries = filterList(dex.missing.legendary);
      bodyHtml = `
        <div class="card card-gold">
          <div class="card-title-row">
            <h3 class="card-title">游戏城专属（#474 / #707 重点防坑）</h3>
            <span class="chip chip-gold num">缺 ${casinoList.length}</span>
          </div>
          ${casinoList.length === 0
            ? `<div class="muted-empty">${q ? "无匹配项" : "游戏城专属图鉴（#474 多边兽乙型 / #707 钥圈儿 / #137 多边兽）已全部拥有！"}</div>`
            : `<div class="dex-rows-grid">${casinoList.map((c) => {
                const isExclusive = c.id === 474 || c.id === 707 || c.casinoOnly;
                return `
                  <div class="dex-row dex-card-row">
                    ${renderMonAvatarHtml(c.id, { name: c.name, state })}
                    <div class="dex-row-main">
                      <div class="dex-row-title">
                        <span class="dex-id num">#${c.id}</span>
                        <span class="dex-name">${escHtml(c.name)}</span>
                        <span class="chip ${isExclusive ? "chip-red" : "chip-gold"}">${isExclusive ? "仅游戏城" : "游戏城/赠礼"}</span>
                      </div>
                      <div class="dex-detail">${escHtml(c.note || (c.casino ? `${c.casino} ${c.cost} 代币` : "游戏城兑换"))}</div>
                    </div>
                    ${c.cost ? `<span class="chip num">${c.cost} 币</span>` : ""}
                  </div>
                `;
              }).join("")}</div>`}
        </div>
        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">8 只地区游走神兽（15 分钟轮换）</h3>
            <span class="chip chip-purple num">缺 ${roamers.length}</span>
          </div>
          ${roamers.length === 0
            ? `<div class="muted-empty">${q ? "无匹配项" : "8 只游走神兽已全部收入图鉴！"}</div>`
            : `<div class="dex-rows-grid">${roamers.map((r) => `
              <div class="dex-row dex-card-row">
                ${renderMonAvatarHtml(r.id, { name: r.name, state })}
                <div class="dex-row-main">
                  <div class="dex-row-title"><span class="dex-id num">#${r.id}</span> <span class="dex-name">${escHtml(r.name)}</span></div>
                  <div class="dex-detail">地区: ${escHtml(dex.regions[r.region]?.name || r.region)} · 天气: ${escHtml(formatWhen(r.when))} · 徽章: ${escHtml(r.badge)} ${r.badgeOwned ? "✓" : "未解锁"}</div>
                </div>
                <span class="chip ${r.badgeOwned ? "chip-teal" : "chip-red"}">${r.badgeOwned ? "可遇" : "未解锁"}</span>
              </div>
            `).join("")}</div>`}
        </div>
        ${legendaries.length > 0 ? `
          <div class="card">
            <details class="compact-details">
              <summary>其他定点传说与幻兽（缺 ${legendaries.length} 只）</summary>
              <div class="dex-legend-grid mt-8">
                ${legendaries.map((l) => `
                  <div class="dex-legend-tile" title="#${l.id} ${escHtml(l.name)}">
                    ${renderMonAvatarHtml(l.id, { name: l.name, size: "sm", state })}
                    <span class="dex-legend-name">${escHtml(l.name)}</span>
                    <span class="dex-id num">#${l.id}</span>
                  </div>
                `).join("")}
              </div>
            </details>
          </div>
        ` : ""}
      `;
    }

    return `<div class="section-stack">${headerCard}${regionsHtml}${subFilterBar}${bodyHtml}</div>`;
  }

  function normalizeDexUiPrefs(raw) {
    const src = (raw && typeof raw === "object") ? raw : {};
    const theme = ["jour", "nuit", "auto"].includes(src.theme) ? src.theme : DEFAULT_DEX_UI_PREFS.theme;
    const wall = DEX_WALL_SET.has(src.wall) ? src.wall : DEFAULT_DEX_UI_PREFS.wall;
    return {
      theme,
      wall,
      lcd: src.lcd !== undefined ? Boolean(src.lcd) : DEFAULT_DEX_UI_PREFS.lcd,
      calm: Boolean(src.calm)
    };
  }

  function resolveDexTheme(dexUiPrefs) {
    const ui = normalizeDexUiPrefs(dexUiPrefs);
    if (ui.theme === "jour" || ui.theme === "nuit") return ui.theme;
    const livePhase = state.plan && (state.plan.phase || (state.plan.localTime && state.plan.localTime.phase) || (state.plan.paris && state.plan.paris.phase));
    if (livePhase) {
      return livePhase === "night" ? "nuit" : "jour";
    }
    try {
      if (global.matchMedia && global.matchMedia("(prefers-color-scheme: dark)").matches) {
        return "nuit";
      }
    } catch (err) {
      // Ignore matchMedia errors
    }
    return "jour";
  }

  function renderSettingsTabHtml(state) {
    const prefs = state.alertPrefs || DEFAULT_ALERT_PREFS;
    const ui = normalizeDexUiPrefs(state.dexUi);
    const resolvedTheme = resolveDexTheme(ui);
    const live = state.live;
    const alertState = state.alertState;
    const firedCount = alertState && alertState.firedMap ? Object.keys(alertState.firedMap).length : 0;
    const lastChecked = alertState && alertState.lastCheckedAt ? formatRelTime(alertState.lastCheckedAt, state.now) : "尚未检测";
    const meta = gameMeta();
    const curWeather = state.manualContext?.weather || "";
    const weatherOptions = [
      { v: "", l: `自动演算 (v${meta.version})` },
      { v: "sun", l: "模拟：烈日 (sun)" },
      { v: "rain", l: "模拟：雨天 (rain)" },
      { v: "storm", l: "模拟：雷暴 (storm)" },
      { v: "gale", l: "模拟：狂风 (gale)" },
      { v: "fog", l: "模拟：浓雾 (fog)" },
      { v: "snow", l: "模拟：降雪 (snow)" },
      { v: "blizzard", l: "模拟：暴风雪 (blizzard)" },
      { v: "sand", l: "模拟：沙暴 (sand)" },
      { v: "ash", l: "模拟：火山灰 (ash)" },
      { v: "breeze", l: "模拟：微风 (breeze)" }
    ];

    return `
      <div class="settings-grid">
        <div class="card" id="dexAppearanceCard">
          <div class="card-title-row">
            <h2 class="card-title">外观</h2>
            <span class="chip ${resolvedTheme === "nuit" ? "chip-purple" : "chip-red"}">${resolvedTheme === "nuit" ? "夜间" : "日间"}${ui.lcd ? " · LCD" : ""}</span>
          </div>
          <div class="pd-opt-h">主题</div>
          <div class="pd-seg">
            ${[
              ["jour", "日间红壳"],
              ["nuit", "夜间紫壳"],
              ["auto", "自动"]
            ].map(([k, l]) => `
              <button type="button" class="${ui.theme === k ? "on" : ""}" data-dex-theme="${k}" aria-pressed="${ui.theme === k}">${l}</button>
            `).join("")}
          </div>
          <div class="pd-opt-h">底纹</div>
          <div class="pd-wall-grid">
            ${DEX_WALLS.map((w) => `
              <button type="button" class="pd-wall-card${ui.wall === w.key ? " on" : ""}" data-dex-wall="${w.key}" aria-pressed="${ui.wall === w.key}">
                <span class="pd-wall-pv w-${w.key}" aria-hidden="true"></span>
                <span class="pd-wall-nm">${w.label}</span>
              </button>
            `).join("")}
          </div>
          <div class="toggle-row mt-8">
            <div class="toggle-info">
              <div class="toggle-title">LCD 点阵网格</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="dexLcdToggle" ${ui.lcd ? "checked" : ""}>
              <span class="slider"></span>
            </label>
          </div>
          <div class="toggle-row">
            <div class="toggle-info">
              <div class="toggle-title">减少动效</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="dexCalmToggle" ${ui.calm ? "checked" : ""}>
              <span class="slider"></span>
            </label>
          </div>
        </div>

        <div class="card">
          <div class="card-title-row">
            <h2 class="card-title">桌面提醒</h2>
            <span class="chip ${prefs.enabled ? "chip-teal" : ""}">${prefs.enabled ? "已开启" : "已关闭"}</span>
          </div>
          <div class="toggle-row">
            <div class="toggle-info">
              <div class="toggle-title">总开关</div>
              <div class="toggle-desc">每分钟后台检测，自动去重</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="alertMasterToggle" ${prefs.enabled ? "checked" : ""}>
              <span class="slider"></span>
            </label>
          </div>
          ${ALERT_CATEGORY_META.map((cat) => `
            <div class="toggle-row">
              <div class="toggle-info">
                <div class="toggle-title">${escHtml(cat.label)}</div>
                <div class="toggle-desc">${escHtml(cat.desc)}</div>
              </div>
              <label class="switch">
                <input type="checkbox" data-alert-cat="${cat.key}" ${prefs.categories[cat.key] ? "checked" : ""} ${prefs.enabled ? "" : "disabled"}>
                <span class="slider"></span>
              </label>
            </div>
          `).join("")}
          <div class="chip-row mt-8">
            <span class="chip num">已提醒 ${firedCount}</span>
            <span class="chip">上次 ${escHtml(lastChecked)}</span>
          </div>
          <div class="btn-row mt-8">
            <button type="button" class="btn btn-sm btn-primary" data-action="eval-alerts-now">立即检测</button>
            <button type="button" class="btn btn-sm" data-action="reset-alerts">重置记录</button>
          </div>
        </div>

        <div class="card">
          <div class="card-title-row">
            <h2 class="card-title">存档同步与导入</h2>
            <span class="chip">${live ? (live.source === "manual" ? "离线" : "同步中") : "无缓存"}</span>
          </div>
          <div class="btn-row mb-8">
            ${hasExtensionRuntime() ? `<button type="button" class="btn btn-sm btn-primary" data-action="pull-save-now">拉取存档</button>` : ""}
            <button type="button" class="btn btn-sm" data-action="refresh-addon-runtime">刷新连接</button>
          </div>
          <div class="dropzone" id="jsonDropzone">
            <div class="dropzone-title">拖放 JSON 文件或点击选择</div>
            <input type="file" id="jsonFileInput" accept=".json,.txt,application/json" hidden>
            <button type="button" class="btn btn-sm btn-primary" data-action="pick-json-file">选择文件</button>
          </div>
          <textarea
            id="jsonPasteInput"
            class="json-textarea"
            placeholder="或粘贴存档 JSON..."
          ></textarea>
          <div class="btn-row mt-8">
            <button type="button" class="btn btn-sm btn-primary" data-action="import-pasted-json">导入粘贴</button>
            ${live && live.saveRaw ? `<button type="button" class="btn btn-sm" data-action="copy-save-json">复制 JSON</button>` : ""}
            ${live ? `<button type="button" class="btn btn-sm btn-danger" data-action="clear-save">清除缓存</button>` : ""}
          </div>
          ${live ? (() => {
            const penSum = summarizePensionSave(state.save);
            const arcTier = Math.max(0, Math.trunc(Number(state.save?.elite?.[493]?.t) || 0));
            const wbTwo = Boolean(state.save?.wb?.two);
            const mrPick = Number(state.save?.megaRaid?.pick) || 0;
            return `
            <div class="chip-row mt-8">
              <span class="chip">${escHtml(live.host || live.origin || "本地")}</span>
              <span class="chip">${escHtml(live.who || "default")}</span>
              <span class="chip num">战斗 ${escHtml(state.save?.stats?.battles ?? 0)}</span>
              ${penSum ? `<span class="chip num">培育 Lv.${penSum.level} · 客位 ${penSum.guests.length} · 支援 ${penSum.supports.length}${penSum.lay ? " · 百变怪专位" : ""}</span>` : ""}
              ${(wbTwo || arcTier > 0) ? `<span class="chip chip-gold num">阿尔宙斯精英 ${arcTier}/5</span>` : ""}
              ${mrPick ? `<span class="chip chip-cobalt num">周二目标 #${mrPick}</span>` : ""}
            </div>
          `;
          })() : ""}
        </div>

        <div class="card">
          <div class="card-title-row">
            <h2 class="card-title">页内悬浮条</h2>
            <span class="chip ${state.hudEnabled ? "chip-cobalt" : ""}">${state.hudEnabled ? "已开启" : "关闭"}</span>
          </div>
          <div class="toggle-row">
            <div class="toggle-info">
              <div class="toggle-title">右下角迷你悬浮条</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="hudEnabledToggle" ${state.hudEnabled ? "checked" : ""}>
              <span class="slider"></span>
            </label>
          </div>
        </div>

        <div class="card">
          <div class="card-title-row">
            <h2 class="card-title">天气模拟</h2>
            <span class="chip ${curWeather ? "chip-gold" : "chip-teal"}">${curWeather ? `模拟：${escHtml(curWeather)}` : "自动"}</span>
          </div>
          <div class="btn-row">
            <label class="weather-picker">
              <select id="settingsWeatherSelect" aria-label="手动天气模拟器">
                ${weatherOptions.map((o) => `<option value="${escHtml(o.v)}" ${curWeather === o.v ? "selected" : ""}>${escHtml(o.l)}</option>`).join("")}
              </select>
            </label>
            ${curWeather ? `<button type="button" class="btn btn-sm" data-action="clear-weather-override">恢复自动</button>` : ""}
          </div>
        </div>

        <div class="card" id="qolSwitchesCard">
          <div class="card-title-row">
            <h2 class="card-title">QoL 增强</h2>
            <span class="chip chip-teal">实时生效</span>
          </div>
          ${(() => {
            const qol = normalizeQolPrefs(state.qolPrefs);
            return QOL_SETTINGS_META.map((item) => `
              <div class="toggle-row">
                <div class="toggle-info">
                  <div class="toggle-title">${escHtml(item.label)}</div>
                  <div class="toggle-desc">${escHtml(item.desc)}</div>
                </div>
                <label class="switch">
                  <input type="checkbox" data-qol-pref="${escHtml(item.key)}" ${qol[item.key] ? "checked" : ""}>
                  <span class="slider"></span>
                </label>
              </div>
            `).join("");
          })()}
        </div>

        <div class="card f21">
          <strong>融合设置 · v${escHtml(EXTENSION_VERSION)}</strong>
          ${[['enhancedBerry','增强吃果 · 遵循挂机果单与留存'],['ugAllRanks','允许全阶好友助战'],['titleForecast','标题页离线观星']].map(([k,t])=>`<label class="toggle-row">${t}<input type="checkbox" data-qol-pref="${k}" ${normalizeQolPrefs(state.qolPrefs)[k]?'checked':''}></label>`).join('')}
          <p>感谢 SeaL773 提供 PokeCatch 工具箱 v6.16.10（MIT）。许可全文见 THIRD_PARTY_NOTICES.md。</p>
          <button type="button" id="fusionDiag">复制脱敏诊断</button>
        </div>
        <div class="card card-danger-zone" id="experimentalDangerCard">
          <div class="card-title-row">
            <h2 class="card-title">⚠️ 实验功能</h2>
            <span class="chip chip-red">默认关闭</span>
          </div>
          <div class="danger-zone-banner">
            ⚠️ 涉及改写存档或加速动画，开启前请先确认已有备份。
          </div>
          ${(() => {
            const qol = normalizeQolPrefs(state.qolPrefs);
            const animEnabled = Boolean(qol.expAnimSpeed);
            return `
              <div class="toggle-row">
                <div class="toggle-info">
                  <div class="toggle-title">极速直写 · 仅领航转场</div>
                  <div class="toggle-desc">实验功能，可能影响存档。默认使用页面点击。</div>
                </div>
                <label class="switch"><input type="checkbox" data-qol-pref="fastWrite" ${qol.fastWrite?"checked":""}><span class="slider"></span></label>
              </div>
              <div class="toggle-row">
                <div class="toggle-info">
                  <div class="toggle-title">卸下超级石</div>
                  <div class="toggle-desc">宝可梦详情页显示卸下按钮（会重载页面）</div>
                </div>
                <label class="switch">
                  <input type="checkbox" data-qol-pref="expUnmega" ${qol.expUnmega ? "checked" : ""}>
                  <span class="slider"></span>
                </label>
              </div>
              <div class="toggle-row">
                <div class="toggle-info">
                  <div class="toggle-title">动画加速</div>
                  <div class="toggle-desc">减少界面过渡延迟，关闭即还原</div>
                </div>
                <label class="switch">
                  <input type="checkbox" data-qol-pref="expAnimSpeed" ${animEnabled ? "checked" : ""}>
                  <span class="slider"></span>
                </label>
              </div>
              <div class="exp-sub-group ${animEnabled ? "" : "is-disabled"}">
                ${EXP_ANIM_SUB_META.map((sub) => `
                  <div class="toggle-row">
                    <div class="toggle-info">
                      <div class="toggle-title">${escHtml(sub.label)}</div>
                      <div class="toggle-desc">${escHtml(sub.desc)}</div>
                    </div>
                    <label class="switch">
                      <input type="checkbox" data-qol-pref="${escHtml(sub.key)}" ${qol[sub.key] ? "checked" : ""} ${animEnabled ? "" : "disabled"}>
                      <span class="slider"></span>
                    </label>
                  </div>
                `).join("")}
              </div>
            `;
          })()}
        </div>

        <div class="card">
          <div class="card-title-row">
            <h2 class="card-title">版本信息</h2>
            <button type="button" class="btn btn-sm btn-primary" data-action="open-guide-tab">攻略站 ↗</button>
          </div>
          ${(() => {
            const verInfo = getExtensionVersionInfo();
            return `
              <p class="card-sub">
                插件 <code>v${escHtml(verInfo.version)}</code> · 规则库 <code>v${escHtml(meta.version)}</code>
              </p>
            `;
          })()}
        </div>
      </div>
    `;
  }

  // Controller State
  const state = {
    lastGuideRoute: "",
    predictView: "wild",
    predictLoadedSrc: "",
    predictLastTheme: "",
    quickLaunchExpanded: true,
    activeTab: "priority",
    priorityTier: "ALL",
    priorityPoolTab: "megas",
    priorityMegaFilter: "all",
    actionOrderExpanded: true,
    megaFilter: "all",
    megaVariantFilter: "all",
    megaSort: "prng_asc",
    megaQuery: "",
    dexRegion: "",
    dexSubFilter: "readyEvo",
    dexQuery: "",
    autofarmSubTab: "pinned",
    pilotConfig: null,
    pilotLoading: false,
    pilotError: "",
    upPickerTab: "upList",
    upPickerQuery: "",
    upPickerFilter: "train",
    upPickerOrder: "auto",
    upPickerLimit: 24,
    forecastExpanded: false,
    forecastShowAll: false,
    showIgnored: false,
    pendingAssistConfirm: false,
    dismissedBadges: { priority: false, autofarm: false },
    badgeHighlight: null,
    live: null,
    save: null,
    plan: null,
    alertPrefs: JSON.parse(JSON.stringify(DEFAULT_ALERT_PREFS)),
    autoLineupPrefs: normalizeAutoLineupPrefs(null),
    qolPrefs: normalizeQolPrefs(null),
    ugPlan: defaultUgPlan(),
    ugDispatchNotice: "",
    ugPendingConfirm: false,
    ugDispatching: false,
    backups: [],
    friendsSummary: null,
    lineupPreviewMode: "legend",
    lineupPreviewBossId: 150,
    lineupPreviewMegaRaidId: 71501,
    lineupPreviewMegaChapterId: 70801,
    lineupPreviewBlocBossId: "",
    lineupPreviewWbMode: "wb_capture",
    lineupPreviewShinyRaidBossId: 150,
    lineupPreviewTier: 5,
    lineupPreviewReg: "kanto",
    lineupPreviewTheme: "flooded",
    lastLineupPreview: null,
    dexUi: normalizeDexUiPrefs(null),
    userPrefs: normalizeUserPrefs(null),
    hudEnabled: false,
    manualContext: { weather: "", activeRaids: [] },
    alertState: null,
    addonRuntime: defaultAddonRuntime(),
    isPinDragging: false,
    now: Date.now(),
    nowOverride: null
  };

  let toastTimer = null;
  const panelAwake = () => (typeof document === "undefined" || !document.hidden) &&
    (global.__PCC_PERF__?.isPanelVisible() ?? true);
  const panelDelay = ms => global.__PCC_PERF__?.scaleDelay(ms) ?? ms;
  let clockTimer = null;
  let ugLiveTicker = null;
  let addonRuntimeRefreshing = false;

  function showToast(msg) {
    if (typeof document === "undefined") return;
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  function hasExtensionRuntime() {
    return typeof chrome !== "undefined" && Boolean(chrome.runtime && typeof chrome.runtime.sendMessage === "function");
  }

  function getChromeStorage(keys) {
    return new Promise((resolve) => {
      if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local) {
        resolve({});
        return;
      }
      try {
        chrome.storage.local.get(keys, (res) => resolve(res || {}));
      } catch (err) {
        resolve({});
      }
    });
  }

  function setChromeStorage(patch) {
    return new Promise((resolve) => {
      if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local) {
        resolve(false);
        return;
      }
      try {
        chrome.storage.local.set(patch, () => resolve(true));
      } catch (err) {
        resolve(false);
      }
    });
  }

  function sendRuntimeMessage(msg) {
    return new Promise((resolve) => {
      if (!hasExtensionRuntime()) {
        resolve({ ok: false, offline: true });
        return;
      }
      try {
        chrome.runtime.sendMessage(msg, (res) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            resolve({ ok: false, error: chrome.runtime.lastError.message });
            return;
          }
          resolve(res || { ok: false });
        });
      } catch (err) {
        resolve({ ok: false, error: String(err) });
      }
    });
  }

  function persistLocalPreviewState() {
    if (hasExtensionRuntime() || typeof localStorage === "undefined") return;
    try {
      if (state.live && state.live.saveRaw) {
        localStorage.setItem(LOCAL_PREVIEW_KEYS.LIVE, JSON.stringify(state.live));
      } else {
        localStorage.removeItem(LOCAL_PREVIEW_KEYS.LIVE);
      }
      localStorage.setItem(LOCAL_PREVIEW_KEYS.PREFS, JSON.stringify(normalizeUserPrefs(state.userPrefs)));
      localStorage.setItem(LOCAL_PREVIEW_KEYS.GUIDE_PREFS, JSON.stringify({
        lastRoute: state.lastGuideRoute
      }));
      localStorage.setItem(LOCAL_PREVIEW_KEYS.QOL_PREFS, JSON.stringify(normalizeQolPrefs(state.qolPrefs)));
    } catch (err) {
      // Ignore storage quota/sandbox errors in local preview
    }
  }

  function loadLocalPreviewState() {
    if (hasExtensionRuntime() || typeof localStorage === "undefined") return;
    try {
      const liveStr = localStorage.getItem(LOCAL_PREVIEW_KEYS.LIVE);
      if (liveStr) {
        const parsed = JSON.parse(liveStr);
        if (parsed && typeof parsed.saveRaw === "string") {
          state.live = parsed;
        }
      }
      const prefsStr = localStorage.getItem(LOCAL_PREVIEW_KEYS.PREFS);
      if (prefsStr) {
        state.userPrefs = normalizeUserPrefs(JSON.parse(prefsStr));
      }
      const gPrefsStr = localStorage.getItem(LOCAL_PREVIEW_KEYS.GUIDE_PREFS);
      if (gPrefsStr) {
        const gp = JSON.parse(gPrefsStr);
        if (gp && gp.lastRoute) state.lastGuideRoute = sanitizeGuideRoute(gp.lastRoute);
      }
      const autoLineupStr = localStorage.getItem(LOCAL_PREVIEW_KEYS.AUTO_LINEUP);
      if (autoLineupStr) {
        state.autoLineupPrefs = normalizeAutoLineupPrefs(JSON.parse(autoLineupStr));
      }
      const qolStr = localStorage.getItem(LOCAL_PREVIEW_KEYS.QOL_PREFS);
      if (qolStr) {
        state.qolPrefs = normalizeQolPrefs(JSON.parse(qolStr));
      }
    } catch (err) {
      // Ignore corrupt local preview cache
    }
  }

  function deriveLocalWhoKey(save, fallbackName) {
    let raw = null;
    if (save && typeof save === "object") {
      const tr = save.trainer;
      if (tr && typeof tr === "object") {
        if (tr.since != null && tr.id != null) raw = `${tr.since}-${tr.id}`;
        else if (tr.id != null) raw = `trainer-${tr.id}`;
        else if (tr.name) raw = tr.name;
      }
      if (!raw) {
        raw = save.uid || save.id || save.playerId || (save.player && (save.player.id || save.player.name)) || save.name || null;
      }
    }
    if (!raw) raw = fallbackName || "offline";
    const clean = String(raw).trim().replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 48);
    return clean || "offline";
  }

  function isLocalAlertIgnored(alert, ignoredSet) {
    if (!alert || !ignoredSet || ignoredSet.size === 0) return false;
    if (alert.targetKey && ignoredSet.has(String(alert.targetKey))) return true;
    if (Array.isArray(alert.targetIds) && alert.targetIds.length > 0) {
      return alert.targetIds.every((id) => ignoredSet.has(String(id)));
    }
    if (alert.targetId != null && ignoredSet.has(String(alert.targetId))) return true;
    return false;
  }

  function recomputePlan() {
    state.now = isValidNum(state.nowOverride) ? Number(state.nowOverride) : Date.now();
    const Overlay = global.MegaDexOverlay;
    const Planner = global.MegaDexPlanner;
    if (!Overlay || !Planner || !state.live || !state.live.saveRaw) {
      state.save = null;
      state.plan = null;
      return;
    }
    const unpacked = Overlay.unpackSave(state.live.saveRaw);
    if (!unpacked) {
      state.save = null;
      state.plan = null;
      return;
    }
    state.save = unpacked;
    if (Number(unpacked?.megaRaid?.pick) > 0) {
      state.lineupPreviewMegaRaidId = Number(unpacked.megaRaid.pick);
    }
    const ctx = {};
    const freshClockRaw = getFreshClockRaw(state.live, state.now);
    if (freshClockRaw != null) ctx.clockRaw = freshClockRaw;
    if (isValidNum(state.nowOverride)) ctx.now = Number(state.nowOverride);
    if (state.manualContext && state.manualContext.weather) ctx.weather = state.manualContext.weather;
    if (state.manualContext && Array.isArray(state.manualContext.activeRaids) && state.manualContext.activeRaids.length) {
      ctx.activeRaids = state.manualContext.activeRaids;
    }
    ctx.prefs = normalizeUserPrefs(state.userPrefs);
    state.plan = Planner.buildPriorityPlan(unpacked, ctx);
  }

  function persistGuidePrefs() {
    const prefs = { lastRoute: state.lastGuideRoute };
    if (hasExtensionRuntime()) {
      const patch = {};
      patch[STORAGE_KEYS.GUIDE_PREFS] = prefs;
      setChromeStorage(patch);
    } else {
      persistLocalPreviewState();
    }
  }

  async function openGuideTab(route, forceNewTab) {
    const targetRoute = sanitizeGuideRoute(route !== undefined ? route : state.lastGuideRoute);
    state.lastGuideRoute = targetRoute;
    persistGuidePrefs();
    const targetUrl = buildGuideUrl(targetRoute);

    if (hasExtensionRuntime()) {
      const res = await sendRuntimeMessage({
        type: "PCG_OPEN_GUIDE",
        route: targetRoute,
        forceNewTab: Boolean(forceNewTab)
      });
      if (res && res.ok) return res;
      if (typeof global.open === "function") {
        global.open(targetUrl, "_blank", "noopener");
        return { ok: true, fallback: true, url: targetUrl };
      }
      return res || { ok: false };
    }

    persistLocalPreviewState();
    if (typeof global.open === "function") {
      global.open(targetUrl, "_blank", "noopener");
    }
    return { ok: true, local: true, url: targetUrl };
  }

  function renderHeader() {
    if (!panelAwake()) return;
    if (typeof document === "undefined") return;
    const Overlay = global.MegaDexOverlay;
    const verInfo = getExtensionVersionInfo();
    const versionPill = document.getElementById("coreVersionPill");
    if (versionPill) {
      versionPill.textContent = verInfo.version ? `v${verInfo.version}` : "v--";
      versionPill.title = Overlay
        ? `${verInfo.versionName || `全能伴侣 v${verInfo.version}`} · 游戏规则 v${Overlay.META.version} (${Overlay.META.bundle})`
        : (verInfo.versionName || `全能伴侣 v${verInfo.version}`);
    }

    const addonBadge = document.getElementById("headerAddonBadge");
    if (addonBadge) {
      const meta = getAddonStatusMeta(state.addonRuntime);
      addonBadge.textContent = meta.label;
      addonBadge.className = `addon-status-badge ${meta.cls}`;
      if (meta.title) addonBadge.title = meta.title;
    }

    applyDexUi();

    const syncDot = document.getElementById("syncDot");
    const syncText = document.getElementById("syncText");
    if (syncDot && syncText) {
      if (!state.live || !state.save) {
        syncDot.className = "status-dot dot-idle";
        syncText.textContent = "未同步存档 · 可导入 JSON";
      } else if (state.live.source === "manual") {
        syncDot.className = "status-dot dot-manual";
        syncText.textContent = `离线存档 · ${state.live.fileName || "手动导入"}`;
      } else {
        syncDot.className = "status-dot dot-live";
        syncText.textContent = `实时同步 · ${state.live.host || "pokecatch"} · ${formatRelTime(state.live.syncedAt, state.now)}`;
      }
    }

    const clockEl = document.getElementById("parisClock");
    if (clockEl && Overlay) {
      const freshClockRaw = getFreshClockRaw(state.live, state.now);
      const clockInfo = Overlay.parseClockOffset(freshClockRaw, state.now);
      const paris = state.plan ? state.plan.paris : Overlay.getParisTimeInfo(clockInfo.gameNow);
      const localT = (state.plan && state.plan.localTime) || (typeof Overlay.getLocalTimeInfo === "function" ? Overlay.getLocalTimeInfo(clockInfo.gameNow) : paris);
      const lhh = String(localT.hour).padStart(2, "0");
      const lmm = String(localT.minute).padStart(2, "0");
      const phaseZh = localT.phase === "night" ? "夜晚" : "白天";
      const flipStr = formatDurationMin(localT.nextPhaseChangeMin);
      const phh = String(paris.hour).padStart(2, "0");
      const wk = WEEKDAY_ZH[paris.weekday] || paris.weekday;
      clockEl.textContent = `本地 ${lhh}:${lmm} ${phaseZh}(${flipStr}) · 巴黎${wk}${phh}时`;
      clockEl.classList.toggle("is-tuesday", Boolean(paris.isTuesday));
    }

    const badgeAutofarm = document.getElementById("badgeAutofarm");
    if (badgeAutofarm) {
      const runningQueue = isPinnedQueueRunning(state.addonRuntime);
      const qSummary = runningQueue ? summarizePinnedQueueClient(state) : null;
      const activeCnt = runningQueue ? Math.max(1, qSummary ? qSummary.incompleteFarmable : 1) : 0;
      badgeAutofarm.hidden = Boolean(state.dismissedBadges?.autofarm) || !runningQueue;
      badgeAutofarm.textContent = activeCnt > 0 ? String(activeCnt) : "";
    }

    const badgeUnderground = document.getElementById("badgeUnderground");
    if (badgeUnderground) {
      const ugPlanCount = state.ugPlan && state.ugPlan.valid && Array.isArray(state.ugPlan.slots)
        ? state.ugPlan.slots.length
        : 0;
      const ugLiveCount = Array.isArray(state.save?.under?.slots) ? state.save.under.slots.length : 0;
      const ugBadgeCount = ugPlanCount > 0 ? ugPlanCount : ugLiveCount;
      badgeUnderground.hidden = ugBadgeCount <= 0;
      badgeUnderground.textContent = String(ugBadgeCount);
    }

    const kpiMega = document.getElementById("kpiMega");
    const kpiDex = document.getElementById("kpiDex");
    const kpiPickupWrap = document.getElementById("kpiPickupWrap");
    const kpiPickup = document.getElementById("kpiPickup");
    const badgePriority = document.getElementById("badgePriority");
    if (state.plan) {
      if (kpiMega) kpiMega.textContent = `${state.plan.megas.summary.fullDoneCount}/${state.plan.megas.summary.total}`;
      if (kpiDex) kpiDex.textContent = `${state.plan.dex.summary.owned}/${state.plan.dex.summary.total}`;
      const pickups = state.plan.megas.summary.pendingPickupCount;
      if (kpiPickupWrap && kpiPickup) {
        kpiPickupWrap.hidden = pickups <= 0;
        kpiPickup.textContent = String(pickups);
      }
      const urgentCount = state.plan.byTier.P0.filter((t) => !t.ignored).length +
        state.plan.byTier.P1.filter((t) => !t.ignored).length;
      if (badgePriority) {
        badgePriority.hidden = Boolean(state.dismissedBadges?.priority) || urgentCount <= 0;
        badgePriority.textContent = String(urgentCount);
      }
    } else {
      if (kpiMega) kpiMega.textContent = "0/50";
      if (kpiDex) kpiDex.textContent = "0/721";
      if (kpiPickupWrap) kpiPickupWrap.hidden = true;
      if (badgePriority) badgePriority.hidden = true;
    }

    const weatherSelect = document.getElementById("weatherSelect");
    if (weatherSelect && weatherSelect.value !== (state.manualContext?.weather || "")) {
      weatherSelect.value = state.manualContext?.weather || "";
    }
  }

  function applyDexUi() {
    if (typeof document === "undefined") return;
    const ui = normalizeDexUiPrefs(state.dexUi);
    const resolved = resolveDexTheme(ui);
    const shell = document.getElementById("appShell");
    const prevTheme = shell ? shell.getAttribute("data-theme") : "";
    if (shell) {
      shell.setAttribute("data-theme", resolved);
      shell.setAttribute("data-wall", ui.wall);
      if (ui.lcd) shell.setAttribute("data-lcd", "");
      else shell.removeAttribute("data-lcd");
      if (ui.calm) shell.setAttribute("data-calm", "1");
      else shell.removeAttribute("data-calm");
    }
    try {
      if (global.localStorage) {
        global.localStorage.setItem("pcg_viewer_theme", resolved);
      }
    } catch (_) {
      // Ignore storage errors
    }
    const predictFrame = document.getElementById("predictViewerFrame");
    if (predictFrame) {
      predictFrame.style.colorScheme = resolved === "nuit" ? "dark" : "light";
      predictFrame.style.backgroundColor = resolved === "nuit" ? "#0f172a" : "";
    }
    if (prevTheme !== resolved || (state.predictLoadedSrc && state.predictLastTheme !== resolved)) {
      postThemeToPredictViewer(resolved);
    }
    const quickThemeBtn = document.getElementById("quickThemeBtn");
    if (quickThemeBtn) {
      quickThemeBtn.setAttribute("aria-checked", resolved === "nuit" ? "true" : "false");
    }
    const visor = document.getElementById("pdVisor");
    if (visor) {
      const rt = state.addonRuntime || {};
      const isActing = Boolean(rt.connected && (rt.standaloneActive || rt.running || (rt.pilotActive && rt.mode === "assist")));
      const vState = isActing ? "act" : (state.save ? "on" : "off");
      visor.setAttribute("data-state", vState);
      visor.title = vState === "act"
        ? "图鉴机状态：自动挂机执行中"
        : vState === "on"
          ? "图鉴机状态：存档已同步"
          : "图鉴机状态：待同步存档";
    }
  }

  async function saveDexUiPrefs(nextRaw) {
    state.dexUi = normalizeDexUiPrefs(nextRaw);
    applyDexUi();
    if (hasExtensionRuntime()) {
      await setChromeStorage({ [STORAGE_KEYS.DEX_UI]: state.dexUi });
    } else {
      try {
        if (global.localStorage) {
          global.localStorage.setItem(LOCAL_PREVIEW_KEYS.DEX_UI, JSON.stringify(state.dexUi));
        }
      } catch (err) {
        // Ignore storage error
      }
    }
    if (state.activeTab === "settings") {
      renderActiveTab();
    }
  }

  let badgeHighlightTimer = null;

  function applyBadgeReasonHighlight(tabKey) {
    if (typeof document === "undefined") return;
    const panel = document.getElementById("panel-" + tabKey);
    if (!panel) return;
    const hl = state.badgeHighlight;
    if (!hl || hl.tab !== tabKey || Date.now() > hl.until) return;

    const existing = panel.querySelector(".badge-reason-banner");
    if (existing) existing.remove();
    const banner = document.createElement("div");
    banner.className = "badge-reason-banner";
    banner.textContent = hl.text;
    const stack = panel.querySelector(".section-stack") || panel;
    stack.insertBefore(banner, stack.firstChild);

    let targets = [];
    if (tabKey === "priority") {
      targets = Array.from(panel.querySelectorAll(".task-card.tier-P0:not(.is-ignored), .task-card.tier-P1:not(.is-ignored)"));
    } else if (tabKey === "autofarm") {
      targets = Array.from(panel.querySelectorAll("#addonPinnedQueueOverview, #addonControlCard .addon-status-banner"));
    }
    targets.forEach((el) => el.classList.add("is-reason-highlight"));
    if (targets[0] && typeof targets[0].scrollIntoView === "function") {
      try { targets[0].scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) { /* noop */ }
    }
    if (badgeHighlightTimer) clearTimeout(badgeHighlightTimer);
    badgeHighlightTimer = setTimeout(() => {
      state.badgeHighlight = null;
      targets.forEach((el) => el.classList.remove("is-reason-highlight"));
      if (banner.isConnected) banner.remove();
    }, Math.max(400, hl.until - Date.now()));
  }

  function dismissTabBadgeAndHighlight(tabKey) {
    if (!state.dismissedBadges || (tabKey !== "priority" && tabKey !== "autofarm")) return;
    if (state.dismissedBadges[tabKey]) return;
    if (tabKey === "priority") {
      const urgentCount = state.plan
        ? state.plan.byTier.P0.filter((t) => !t.ignored).length + state.plan.byTier.P1.filter((t) => !t.ignored).length
        : 0;
      if (urgentCount <= 0) return;
      state.dismissedBadges.priority = true;
      state.badgeHighlight = {
        tab: "priority",
        until: Date.now() + 3800,
        text: `💡 提醒原因：当前有 ${urgentCount} 项 P0/P1 紧急待办（已高亮标出），本次不再重复提醒，刷新页面后恢复`
      };
      const badgeEl = document.getElementById("badgePriority");
      if (badgeEl) badgeEl.hidden = true;
    } else if (tabKey === "autofarm") {
      if (!isPinnedQueueRunning(state.addonRuntime)) return;
      const qSummary = summarizePinnedQueueClient(state);
      state.dismissedBadges.autofarm = true;
      state.badgeHighlight = {
        tab: "autofarm",
        until: Date.now() + 3800,
        text: `💡 提醒原因：当前置顶队列正在刷取中（${qSummary.incompleteFarmable} 项未毕业可自动刷），本次不再重复提醒，刷新页面后恢复`
      };
      const badgeEl = document.getElementById("badgeAutofarm");
      if (badgeEl) badgeEl.hidden = true;
    }
  }

  function switchTab(tabKey) {
    const resolvedTab = ALL_PANEL_TABS.includes(tabKey) ? tabKey : "priority";
    state.activeTab = resolvedTab;
    if (typeof document === "undefined") return;
    syncUgLiveTicker();
    dismissTabBadgeAndHighlight(resolvedTab);
    let activeBtn = null;
    for (const key of ALL_PANEL_TABS) {
      const btn = document.getElementById("tab-btn-" + key);
      const panel = document.getElementById("panel-" + key);
      const active = key === resolvedTab;
      if (btn) {
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
        if (active) {
          btn.setAttribute("aria-current", "page");
          activeBtn = btn;
        } else {
          btn.removeAttribute("aria-current");
        }
      }
      if (panel) {
        panel.classList.toggle("active", active);
        panel.hidden = !active;
      }
    }
    activeBtn?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    const meta = TAB_META[resolvedTab] || TAB_META.priority;
    const appbar = document.getElementById("pdAppbar");
    if (appbar) appbar.setAttribute("data-fam", meta.fam);
    const titleEl = document.getElementById("topTabTitle");
    if (titleEl) titleEl.textContent = meta.title;
    const subEl = document.getElementById("topTabSub");
    if (subEl) subEl.textContent = meta.sub;
    const tileEl = document.getElementById("pdAppTile");
    if (tileEl && activeBtn && typeof activeBtn.querySelector === "function") {
      const svg = activeBtn.querySelector(".pd-pill svg");
      if (svg && typeof svg.outerHTML === "string") {
        tileEl.innerHTML = svg.outerHTML;
      }
    }
    renderActiveTab();
    applyBadgeReasonHighlight(resolvedTab);
    if (resolvedTab === "tools" && hasExtensionRuntime()) {
      refreshBackups();
    } else if (resolvedTab === "underground" && hasExtensionRuntime()) {
      refreshUgPlan(false);
      refreshPilotConfig(true);
    } else if (resolvedTab === "autofarm" && hasExtensionRuntime()) {
      refreshPilotConfig(true);
    }
  }

  const lastRenderedTabHtml = Object.create(null);
  const KEEP_SCROLL_SELECTORS = Object.freeze([".up-picker-list", ".up-queue-list", ".pc-pin-list"]);

  function focusNoScroll(el, start, end) {
    if (!el || typeof el.focus !== "function") return;
    try {
      el.focus({ preventScroll: true });
    } catch (_) {
      el.focus();
    }
    if (start != null && typeof el.setSelectionRange === "function") {
      try { el.setSelectionRange(start, end ?? start); } catch (_) { /* ignore */ }
    }
  }

  function patchTabRootHtml(root, html, opts) {
    if (!root) return false;
    const o = opts || {};
    const rootKey = root.id || "";
    const hasLiveChildren = Boolean(root.childNodes && root.childNodes.length > 0);
    if (!o.force && rootKey && hasLiveChildren && lastRenderedTabHtml[rootKey] === html) {
      return false;
    }

    const mainEl = typeof document !== "undefined" && typeof document.getElementById === "function"
      ? document.getElementById("cockpitMain")
      : null;
    const savedMainScroll = mainEl && Number.isFinite(mainEl.scrollTop) ? mainEl.scrollTop : null;
    const anchorSel = typeof o.anchorSelector === "string" && o.anchorSelector ? o.anchorSelector : "";
    const anchorElBefore = anchorSel && typeof root.querySelector === "function" ? root.querySelector(anchorSel) : null;
    const beforeAnchorTop = anchorElBefore && typeof anchorElBefore.getBoundingClientRect === "function"
      ? anchorElBefore.getBoundingClientRect().top
      : null;
    const resetSet = new Set(Array.isArray(o.resetInnerScroll) ? o.resetInnerScroll : []);

    const savedInnerScrolls = [];
    if (typeof root.querySelector === "function") {
      for (const sel of KEEP_SCROLL_SELECTORS) {
        if (resetSet.has(sel)) continue;
        const box = root.querySelector(sel);
        if (box && Number.isFinite(box.scrollTop) && box.scrollTop > 0) {
          savedInnerScrolls.push([sel, box.scrollTop]);
        }
      }
    }

    const openDetailsKeys = new Set();
    if (typeof root.querySelectorAll === "function") {
      root.querySelectorAll("details[data-keep-open], details[data-ug-keep]").forEach((det) => {
        if (!det.open) return;
        const k = det.getAttribute("data-keep-open") || det.getAttribute("data-ug-keep");
        if (k) openDetailsKeys.add(k);
      });
    }

    root.innerHTML = html;
    if (rootKey) lastRenderedTabHtml[rootKey] = html;

    if (openDetailsKeys.size > 0 && typeof root.querySelectorAll === "function") {
      root.querySelectorAll("details[data-keep-open], details[data-ug-keep]").forEach((det) => {
        const k = det.getAttribute("data-keep-open") || det.getAttribute("data-ug-keep");
        if (k && openDetailsKeys.has(k)) det.open = true;
      });
    }

    if (savedInnerScrolls.length > 0 && typeof root.querySelector === "function") {
      for (const [sel, top] of savedInnerScrolls) {
        const box = root.querySelector(sel);
        if (box) box.scrollTop = top;
      }
    }

    if (typeof o.scrollBottomSelector === "string" && o.scrollBottomSelector && typeof root.querySelector === "function") {
      const targetBox = root.querySelector(o.scrollBottomSelector);
      if (targetBox && Number.isFinite(targetBox.scrollHeight)) {
        targetBox.scrollTop = targetBox.scrollHeight;
      }
    }

    if (mainEl && savedMainScroll !== null && !o.resetMainScroll) {
      mainEl.scrollTop = savedMainScroll;
      if (beforeAnchorTop !== null && anchorSel && typeof root.querySelector === "function") {
        const anchorElAfter = root.querySelector(anchorSel);
        if (anchorElAfter && typeof anchorElAfter.getBoundingClientRect === "function") {
          const delta = anchorElAfter.getBoundingClientRect().top - beforeAnchorTop;
          if (Number.isFinite(delta) && Math.abs(delta) > 0.5) {
            mainEl.scrollTop = Math.max(0, mainEl.scrollTop + delta);
          }
        }
      }
    }
    return true;
  }

  function renderActiveTab() {
    if (!panelAwake()) return;
    if (typeof document === "undefined") return;
    const anchorSelector = state._pendingAnchorSelector || "";
    const scrollBottomSelector = state._pendingScrollBottomSelector || "";
    state._pendingAnchorSelector = "";
    state._pendingScrollBottomSelector = "";
    if (state.activeTab === "priority") {
      const root = document.getElementById("priorityRoot");
      if (root) {
        patchTabRootHtml(root, renderPriorityTabHtml(state), {
          anchorSelector,
          scrollBottomSelector
        });
      }
    } else if (state.activeTab === "autofarm") {
      const root = document.getElementById("autofarmRoot");
      if (root) {
        const activeEl = document.activeElement;
        const focusMeta = (() => {
          if (!activeEl) return null;
          if (activeEl.id === "upPickerSearchInput") {
            return { sel: "#upPickerSearchInput", val: activeEl.value, start: activeEl.selectionStart };
          }
          if (activeEl.matches && activeEl.matches("input[data-addon-guard]")) {
            return { sel: `input[data-addon-guard="${activeEl.getAttribute("data-addon-guard")}"]`, val: activeEl.value, start: activeEl.selectionStart };
          }
          return null;
        })();
        const resetPicker = Boolean(state._resetUpPickerScroll);
        state._resetUpPickerScroll = false;
        const changed = patchTabRootHtml(root, renderAutoFarmTabHtml(state), {
          resetInnerScroll: resetPicker ? [".up-picker-list"] : null,
          anchorSelector,
          scrollBottomSelector
        });
        if (changed && focusMeta) {
          const nextInput = root.querySelector(focusMeta.sel);
          if (nextInput) {
            if (focusMeta.val != null && nextInput.value !== focusMeta.val) nextInput.value = focusMeta.val;
            focusNoScroll(nextInput, focusMeta.start);
          }
        }
      }
    } else if (state.activeTab === "underground") {
      if (!isValidNum(state.nowOverride)) state.now = Date.now();
      const root = document.getElementById("undergroundRoot");
      if (root) patchTabRootHtml(root, renderUndergroundTabHtml(state));
    } else if (state.activeTab === "autolineup") {
      const root = document.getElementById("autolineupRoot");
      if (root) patchTabRootHtml(root, renderAutoLineupTabHtml(state));
    } else if (state.activeTab === "predict") {
      selectPredictViewer(state.predictView);
    } else if (state.activeTab === "tools") {
      const root = document.getElementById("toolsRoot");
      if (root) patchTabRootHtml(root, renderToolsTabHtml(state));
    } else if (state.activeTab === "megas") {
      const root = document.getElementById("megasRoot");
      if (root) {
        const hadFocus = document.activeElement && document.activeElement.id === "megaSearchInput";
        const selStart = hadFocus ? document.activeElement.selectionStart : null;
        const changed = patchTabRootHtml(root, renderMegasTabHtml(state));
        if (changed && hadFocus) {
          focusNoScroll(document.getElementById("megaSearchInput"), selStart);
        }
      }
    } else if (state.activeTab === "dex") {
      const root = document.getElementById("dexRoot");
      if (root) {
        const activeEl = typeof document !== "undefined" ? document.activeElement : null;
        const hadDexFocus = Boolean(activeEl && activeEl.id === "dexSearchInput");
        const selStart = hadDexFocus ? activeEl.selectionStart : null;
        const changed = patchTabRootHtml(root, renderDexTabHtml(state));
        if (changed && hadDexFocus && typeof document.getElementById === "function") {
          focusNoScroll(document.getElementById("dexSearchInput"), selStart);
        }
      }
    } else if (state.activeTab === "settings") {
      const root = document.getElementById("settingsRoot");
      if (root) {
        const prevPaste = document.getElementById("jsonPasteInput");
        const savedPasteText = prevPaste ? prevPaste.value : "";
        const hadPasteFocus = Boolean(prevPaste && document.activeElement === prevPaste);
        const selStart = hadPasteFocus ? prevPaste.selectionStart : null;
        const selEnd = hadPasteFocus ? prevPaste.selectionEnd : null;
        const changed = patchTabRootHtml(root, renderSettingsTabHtml(state));
        if (changed && (savedPasteText || hadPasteFocus)) {
          const nextPaste = document.getElementById("jsonPasteInput");
          if (nextPaste) {
            if (savedPasteText) nextPaste.value = savedPasteText;
            if (hadPasteFocus) {
              focusNoScroll(nextPaste, selStart, selEnd);
            }
          }
        }
      }
    }
  }

  function extractPredictSaveRaw() {
    if (state.live) {
      if (typeof state.live.raw === "string" && state.live.raw) return state.live.raw;
      if (typeof state.live.saveRaw === "string" && state.live.saveRaw) return state.live.saveRaw;
      if (state.live.save && typeof state.live.save === "object") {
        try { return JSON.stringify(state.live.save); } catch (_) { /* ignore */ }
      }
    }
    if (state.save && typeof state.save === "object") {
      try { return JSON.stringify(state.save); } catch (_) { /* ignore */ }
    }
    return "";
  }

  function buildPredictViewerSrc(baseSrc, theme) {
    const src = String(baseSrc || "");
    if (!src) return "";
    const resolved = theme === "nuit" ? "nuit" : "jour";
    const hashIdx = src.indexOf("#");
    const pathAndQuery = hashIdx >= 0 ? src.slice(0, hashIdx) : src;
    const hash = hashIdx >= 0 ? src.slice(hashIdx) : "";
    const qIdx = pathAndQuery.indexOf("?");
    if (qIdx < 0) {
      return `${pathAndQuery}?theme=${encodeURIComponent(resolved)}${hash}`;
    }
    const path = pathAndQuery.slice(0, qIdx);
    const params = new URLSearchParams(pathAndQuery.slice(qIdx + 1));
    params.set("theme", resolved);
    return `${path}?${params.toString()}${hash}`;
  }

  function postThemeToPredictViewer(themeOverride) {
    if (typeof document === "undefined") return false;
    const frame = document.getElementById("predictViewerFrame");
    if (!frame || !frame.contentWindow) return false;
    const resolved = (themeOverride === "nuit" || themeOverride === "jour")
      ? themeOverride
      : resolveDexTheme(state.dexUi);
    const targetOrigin = (typeof global.location !== "undefined" && global.location.origin && global.location.origin !== "null")
      ? global.location.origin
      : "*";
    try {
      frame.contentWindow.postMessage({ type: "pokecatch-theme-sync", theme: resolved }, targetOrigin);
      state.predictLastTheme = resolved;
      return true;
    } catch (_) {
      return false;
    }
  }

  let lastPredictSync = { src: "", raw: undefined, at: 0 };

  function syncPredictViewerSave(opts) {
    if (typeof document === "undefined") return false;
    const frame = document.getElementById("predictViewerFrame");
    if (!frame || !frame.contentWindow) return false;
    const raw = extractPredictSaveRaw();
    const curSrc = String(state.predictLoadedSrc || "");
    const force = Boolean(opts && opts.force);
    const now = Date.now();
    if (!force && lastPredictSync.src === curSrc && lastPredictSync.raw === raw && (now - lastPredictSync.at) < 400) {
      return false;
    }
    const targetOrigin = (typeof global.location !== "undefined" && global.location.origin && global.location.origin !== "null")
      ? global.location.origin
      : "*";
    try {
      if (raw) {
        frame.contentWindow.postMessage({ type: "pokecatch-save-sync", raw }, targetOrigin);
      } else {
        frame.contentWindow.postMessage({ type: "pokecatch-save-clear" }, targetOrigin);
      }
      lastPredictSync = { src: curSrc, raw, at: now };
      return true;
    } catch (_) {
      return false;
    }
  }

  function selectPredictViewer(viewKey) {
    const resolvedKey = PREDICT_VIEWER_BY_KEY[viewKey] ? viewKey : "wild";
    const viewer = PREDICT_VIEWER_BY_KEY[resolvedKey];
    state.predictView = resolvedKey;
    if (typeof document === "undefined") return;
    const panel = document.getElementById("panel-predict");
    if (panel) {
      const pills = panel.querySelectorAll("[data-predict-view]");
      pills.forEach((btn) => {
        const isActive = btn.getAttribute("data-predict-view") === resolvedKey;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", isActive ? "true" : "false");
      });
    }
    const frame = document.getElementById("predictViewerFrame");
    if (!frame) return;
    const currentTheme = resolveDexTheme(state.dexUi);
    frame.style.colorScheme = currentTheme === "nuit" ? "dark" : "light";
    frame.style.backgroundColor = currentTheme === "nuit" ? "#0f172a" : "";
    if (state.predictLoadedSrc !== viewer.src) {
      state.predictLoadedSrc = viewer.src;
      state.predictLastTheme = "";
      lastPredictSync = { src: "", raw: undefined, at: 0 };
      frame.setAttribute("src", buildPredictViewerSrc(viewer.src, currentTheme));
    } else {
      postThemeToPredictViewer(currentTheme);
      syncPredictViewerSave();
    }
  }

  function openPredictView(viewKey) {
    const resolvedKey = PREDICT_VIEWER_BY_KEY[viewKey] ? viewKey : "wild";
    state.predictView = resolvedKey;
    switchTab("predict");
  }

  function tickUndergroundLiveDom() {
    if (typeof document === "undefined" || state.activeTab !== "underground") return;
    const root = document.getElementById("undergroundRoot");
    if (!root) return;
    const nowMs = isValidNum(state.nowOverride) ? Number(state.nowOverride) : Date.now();
    const rawSlots = Array.isArray(state.save?.under?.slots) ? state.save.under.slots : [];

    const cards = root.querySelectorAll("[data-ug-live-card]");
    cards.forEach((card) => {
      const slotIdx = Number(card.getAttribute("data-ug-live-slot-idx"));
      const slot = Number.isInteger(slotIdx) && slotIdx >= 0 ? rawSlots[slotIdx] : null;
      const startMs = slot ? (Number(slot.start) || 0) : (Number(card.getAttribute("data-ug-live-start")) || 0);
      const endMs = slot ? (Number(slot.end) || 0) : (Number(card.getAttribute("data-ug-live-end")) || 0);
      const recalled = slot
        ? Boolean(slot.recalled || (typeof slot.recalledAt === "number" && slot.recalledAt > 0))
        : card.getAttribute("data-ug-live-recalled") === "1";
      const doneByTime = endMs > 0 && nowMs >= endMs;
      const done = recalled || doneByTime;
      const totalMs = endMs > startMs ? (endMs - startMs) : 0;
      const elapsedMs = startMs > 0 ? Math.max(0, nowMs - startMs) : 0;
      const progressPct = done
        ? 100
        : (totalMs > 0 ? Math.max(0, Math.min(99, Math.round((elapsedMs / totalMs) * 100))) : 0);

      const remEl = card.querySelector("[data-ug-live-rem]");
      if (remEl) {
        const nextRem = recalled
          ? "↩ 已召回"
          : (done ? "✅ 已完成" : (endMs > 0 ? `⏱ 剩 ${formatUgDuration(endMs - nowMs)}` : "⏱ 进行中"));
        if (remEl.textContent !== nextRem) remEl.textContent = nextRem;
      }

      const etaEl = card.querySelector("[data-ug-live-eta]");
      if (etaEl) {
        const nextEta = recalled
          ? "已召回待结算"
          : (done ? "已可收取" : (endMs > 0 ? `预计 ${formatUgEtaClock(endMs, nowMs)} 完成` : "完成时间未知"));
        if (etaEl.textContent !== nextEta) etaEl.textContent = nextEta;
      }

      const barEl = card.querySelector("[data-ug-live-bar]");
      if (barEl) {
        const w = `${progressPct}%`;
        if (barEl.style.width !== w) barEl.style.width = w;
        const track = barEl.parentElement;
        if (track) track.setAttribute("aria-valuenow", String(progressPct));
      }

      const pctEl = card.querySelector("[data-ug-live-pct]");
      if (pctEl) {
        const nextPct = `${progressPct}%`;
        if (pctEl.textContent !== nextPct) pctEl.textContent = nextPct;
      }

      if (slot) {
        const floorEl = card.querySelector("[data-ug-live-floor]");
        if (floorEl) {
          const fl = computeUgLiveFloor(slot, nowMs);
          if (fl.hasRes) {
            const nextFloor = `${fl.currentFloor}F → ${fl.effectiveFloor}F`;
            if (floorEl.textContent !== nextFloor) floorEl.textContent = nextFloor;
          }
        }
      }

      if (!recalled && doneByTime && !card.classList.contains("is-ready")) {
        card.classList.remove("is-mining");
        card.classList.add("is-ready");
        const statusEl = card.querySelector("[data-ug-live-status-chip]");
        if (statusEl) {
          statusEl.textContent = "✅ 可收取";
          statusEl.className = "ug-live-status-chip is-ready";
        }
      }
    });

    const planEtaEls = root.querySelectorAll("[data-ug-plan-eta]");
    planEtaEls.forEach((el) => {
      const tripMin = Number(el.getAttribute("data-ug-plan-trip-min"));
      if (Number.isFinite(tripMin) && tripMin > 0) {
        const nextText = `预计 ${formatUgEtaClock(nowMs + tripMin * 60000, nowMs)} 完成`;
        if (el.textContent !== nextText) el.textContent = nextText;
      }
    });
  }

  function renderAll() {
    if (!panelAwake()) return;
    recomputePlan();
    renderHeader();
    renderActiveTab();
    if (state.predictLoadedSrc) {
      syncPredictViewerSave();
    }
  }

  function normalizeAddonRuntimePayload(data, connected) {
    const src = data && typeof data === "object" ? data : {};
    const cfg = src.cfg && typeof src.cfg === "object" ? src.cfg : null;
    const mode = src.mode || (cfg && cfg.mode) || "off";
    const breaker = src.breaker && typeof src.breaker === "object"
      ? {
          consecutiveErrors: Number(src.breaker.consecutiveErrors) || 0,
          tripped: Boolean(src.breaker.tripped),
          reason: String(src.breaker.reason || "")
        }
      : { consecutiveErrors: 0, tripped: false, reason: "" };
    const snap = src.snapshot || src.snap || null;
    const session = src.session && typeof src.session === "object"
      ? src.session
      : {
          status: String(src.status || ""),
          holding: Boolean(src.holding),
          activeTarget: src.activeTarget || null,
          switches: Number(src.switches) || 0,
          startedAt: Number(src.startedAt) || 0
        };
    const rawMaxSw = src.budget?.maxSwitches ?? cfg?.maxSwitches;
    const rawMaxMin = src.budget?.maxMinutes ?? cfg?.maxMinutes;
    const normMaxSw = isValidNum(rawMaxSw) ? Math.max(0, Math.floor(Number(rawMaxSw))) : 0;
    const normMaxMin = isValidNum(rawMaxMin) ? Math.max(0, Math.floor(Number(rawMaxMin))) : 0;
    const budget = src.budget && typeof src.budget === "object"
      ? {
          switches: Number(src.budget.switches) || 0,
          elapsedMin: Number(src.budget.elapsedMin) || 0,
          maxSwitches: normMaxSw,
          maxMinutes: normMaxMin,
          exceeded: Boolean(src.budget.exceeded),
          reason: String(src.budget.reason || "")
        }
      : {
          switches: Number(session.switches) || 0,
          elapsedMin: Number(src.elapsedMin) || 0,
          maxSwitches: normMaxSw,
          maxMinutes: normMaxMin,
          exceeded: false,
          reason: ""
        };
    const standaloneActive = Boolean(src.standaloneActive || session.standaloneActive);
    const pilotActive = Boolean(src.pilotActive);
    const running = Boolean(src.running || pilotActive || standaloneActive);
    const paused = Boolean(src.paused || session.paused);
    const pinnedOnly = src.pinnedOnly !== undefined ? Boolean(src.pinnedOnly) : (cfg?.pinnedOnly !== false);
    const pinnedSummary = src.pinnedSummary && typeof src.pinnedSummary === "object" ? src.pinnedSummary : null;
    return {
      connected: Boolean(connected),
      offline: !connected,
      tabFound: Boolean(connected || src.tabFound),
      needsReload: Boolean(!connected && src.needsReload),
      simulated: false,
      who: String(src.who || ""),
      mode,
      pinnedOnly,
      pinnedSummary,
      cfg,
      breaker,
      snapshot: snap,
      session,
      budget,
      pilotActive,
      pilotSummary: src.pilotSummary && typeof src.pilotSummary === "object" ? src.pilotSummary : null,
      standaloneActive,
      running,
      paused,
      checkedAt: Date.now()
    };
  }

  function sendAddonRpc(action, params) {
    const args = params && typeof params === "object" ? params : {};
    return sendRuntimeMessage({
      type: "PCG_ADDON_RPC",
      method: action,
      args,
      payload: Object.assign({ action, method: action, args }, args)
    });
  }

  function extractAddonRpcRuntime(res) {
    if (!res || typeof res !== "object") return null;
    if (res.runtime && typeof res.runtime === "object") return res.runtime;
    if (res.data && typeof res.data === "object") {
      if (res.data.runtime && typeof res.data.runtime === "object") return res.data.runtime;
      if ("mode" in res.data || "cfg" in res.data || "running" in res.data || "session" in res.data || "pinnedSummary" in res.data) {
        return res.data;
      }
    }
    return null;
  }

  async function refreshAddonRuntime() {
    if (!panelAwake()) return state.addonRuntime;
    if (!hasExtensionRuntime()) {
      renderHeader();
      if (state.activeTab === "autofarm" || state.activeTab === "settings" || (state.activeTab === "priority" && !state.isPinDragging)) {
        renderActiveTab();
      }
      return state.addonRuntime;
    }

    addonRuntimeRefreshing = true;
    try {
      const res = await sendAddonRpc("getRuntime", {});
      const rawRt = extractAddonRpcRuntime(res);

      if (res && res.ok && !res.offline && rawRt) {
        state.addonRuntime = normalizeAddonRuntimePayload(rawRt, true);
      } else if (res && res.offline && rawRt) {
        state.addonRuntime = normalizeAddonRuntimePayload(
          Object.assign({}, rawRt, { tabFound: Boolean(res.tabFound), needsReload: Boolean(res.needsReload) }),
          false
        );
      } else {
        // Fallback: observe persisted addon state from chrome.storage.local (strictly read-only!)
        const who = (state.live && state.live.who) || "";
        let persisted = defaultAddonRuntime();
        if (who) {
          const cKey = STORAGE_KEYS.ADDON_CFG_PREFIX + who;
          const bKey = STORAGE_KEYS.ADDON_BREAKER_PREFIX + who;
          const sKey = STORAGE_KEYS.ADDON_SNAP_PREFIX + who;
          const stored = await getChromeStorage([cKey, bKey, sKey]);
          persisted = normalizeAddonRuntimePayload({
            who,
            cfg: stored[cKey] || null,
            mode: stored[cKey]?.mode || "off",
            pinnedOnly: stored[cKey]?.pinnedOnly !== false,
            breaker: stored[bKey] || null,
            snapshot: stored[sKey] || null,
            tabFound: Boolean(res && res.tabFound),
            needsReload: Boolean(res && res.needsReload)
          }, false);
        } else {
          persisted.tabFound = Boolean(res && res.tabFound);
          persisted.needsReload = Boolean(res && res.needsReload);
        }
        state.addonRuntime = persisted;
      }
    } finally {
      addonRuntimeRefreshing = false;
    }

    renderHeader();
    if (
      state.activeTab === "autofarm"
      || state.activeTab === "underground"
      || state.activeTab === "settings"
      || (state.activeTab === "priority" && !state.isPinDragging)
    ) {
      renderActiveTab();
    }
    return state.addonRuntime;
  }

  async function requestSetAddonMode(targetMode, confirmed) {
    if (!["off", "guide", "assist"].includes(targetMode)) return { ok: false };
    state.pendingAssistConfirm = false;

    if (!hasExtensionRuntime()) {
      state.addonRuntime = Object.assign({}, state.addonRuntime, {
        simulated: true,
        connected: false,
        offline: false,
        mode: targetMode,
        breaker: targetMode === "assist" ? { consecutiveErrors: 0, tripped: false, reason: "" } : state.addonRuntime.breaker,
        checkedAt: Date.now()
      });
      renderHeader();
      renderActiveTab();
      showToast(`本地预览：已切换为 ${getAddonStatusMeta(state.addonRuntime).label}`);
      return { ok: true, simulated: true, mode: targetMode };
    }

    const res = await sendRuntimeMessage({
      type: "PCG_ADDON_RPC",
      method: "setMode",
      args: { mode: targetMode, confirmed: Boolean(confirmed || targetMode === "assist") }
    });

    if (res && res.ok && !res.offline) {
      await refreshAddonRuntime();
      showToast(`已切换为 ${getAddonStatusMeta(state.addonRuntime).label}`);
      return res;
    }

    if (targetMode === "assist") {
      showToast("未检测到活跃游戏页，打开游戏页后将自动按勾选配置启动挂机");
      await refreshAddonRuntime();
      return { ok: false, offline: true };
    }

    const who = (state.live && state.live.who) || "";
    if (who) {
      const cKey = STORAGE_KEYS.ADDON_CFG_PREFIX + who;
      const stored = await getChromeStorage([cKey]);
      const existing = stored[cKey];
      if (existing || targetMode === "guide") {
        const nextCfg = Object.assign({}, existing || {}, {
          mode: targetMode,
          pinnedTargets: existing?.pinnedTargets || normalizeUserPrefs(state.userPrefs).pinnedTargets,
          excludedTargets: existing?.excludedTargets || normalizeUserPrefs(state.userPrefs).ignoredTargets
        });
        await setChromeStorage({ [cKey]: nextCfg });
      }
    }
    await refreshAddonRuntime();
    showToast(targetMode === "guide" ? "已保存据点保护配置，打开游戏页后自动生效" : "已保存待机状态，打开游戏页后保持静默");
    return { ok: true, offlineSynced: true, mode: targetMode };
  }

  async function startPinnedQueue() {
    const rt = state.addonRuntime || defaultAddonRuntime();
    if (rt.breaker && rt.breaker.tripped) {
      showToast("熔断已触发，请先点击「解除熔断」后再启动队列刷取");
      return { ok: false, code: "BREAKER_TRIPPED" };
    }

    const prefs = normalizeUserPrefs(state.userPrefs);
    const summary = summarizePinnedQueueClient(state);
    if (prefs.pinnedTargets.length === 0) {
      showToast("置顶队列为空，请先在下方「③ 可选行动池」点 ★ 加入优先");
      return { ok: false, code: "NO_FARMABLE_PINS" };
    }
    if (summary.autoFarmable === 0) {
      showToast("置顶队列中没有可自动刷取的目标（仅手动提醒项无法自动刷）");
      return { ok: false, code: "NO_FARMABLE_PINS" };
    }
    if (summary.incompleteFarmable === 0) {
      const wantShiny = resolveAutoFarmSwitchChecked(rt.cfg, { key: "farmShinyMega" });
      showToast(wantShiny
        ? "置顶队列中的可自动刷取目标均已双形态毕业"
        : "置顶队列中的可自动刷取目标普通石已齐（如需继续刷异色石请在「挂机」页开启刷至异色石双全）");
      return { ok: false, code: "ALL_COMPLETED" };
    }

    const prevCfg = rt.cfg && typeof rt.cfg === "object" ? rt.cfg : {};
    const farmShinyMega = resolveAutoFarmSwitchChecked(prevCfg, { key: "farmShinyMega" });
    const autoRestartAfterRange = resolveAutoFarmSwitchChecked(prevCfg, { key: "autoRestartAfterRange" });
    const rpcArgs = {
      pinnedTargets: prefs.pinnedTargets.slice(),
      excludedTargets: prefs.ignoredTargets.slice(),
      farmShinyMega,
      autoRestartAfterRange
    };

    if (!hasExtensionRuntime()) {
      const firstActive = summary.firstRunnable || null;
      const firstWait = summary.firstWaiting || null;
      const simItems = summary.items.map((it) => ({
        key: it.key,
        rank: it.rank,
        kind: it.kind,
        farmable: it.farmable,
        status: firstActive && it.key === firstActive.key ? "running" : it.status,
        reason: it.reason || it.statusLabel
      }));
      state.addonRuntime = Object.assign({}, rt, {
        simulated: true,
        connected: false,
        offline: false,
        mode: "assist",
        pinnedOnly: true,
        running: true,
        standaloneActive: true,
        paused: false,
        cfg: Object.assign({}, prevCfg, {
          mode: "assist",
          pinnedOnly: true,
          autoCooldownBurn: false,
          resumeAfterReload: true,
          pinnedTargets: rpcArgs.pinnedTargets,
          excludedTargets: rpcArgs.excludedTargets,
          farmShinyMega,
          autoRestartAfterRange
        }),
        session: Object.assign({}, rt.session || {}, {
          paused: false,
          standaloneActive: true,
          status: firstActive
            ? `正在刷取 #${firstActive.rank + 1} ${firstActive.label}`
            : (firstWait ? `等待 #${firstWait.rank + 1} ${firstWait.label}（${firstWait.statusLabel}）` : "按置顶队列运行中")
        }),
        pinnedSummary: {
          total: summary.total,
          autoFarmable: summary.autoFarmable,
          runnableNow: summary.runnableNow,
          waiting: summary.waiting,
          completed: summary.completed,
          manualOnly: summary.manualOnly,
          activeKey: firstActive ? firstActive.key : null,
          activeLabel: firstActive ? firstActive.label : "",
          waitingReason: !firstActive && firstWait ? `#${firstWait.rank + 1} ${firstWait.label}（${firstWait.statusLabel}）` : "",
          allCompleted: false,
          items: simItems
        },
        checkedAt: Date.now()
      });
      renderHeader();
      renderActiveTab();
      showToast("本地预览：已按置顶队列开始刷取");
      return { ok: true, simulated: true, runtime: state.addonRuntime };
    }

    const res = await sendAddonRpc("startPinnedQueue", rpcArgs);
    const rawRt = extractAddonRpcRuntime(res);
    if (res && res.ok && !res.offline) {
      if (rawRt) {
        state.addonRuntime = normalizeAddonRuntimePayload(rawRt, true);
        renderHeader();
        renderActiveTab();
      } else {
        await refreshAddonRuntime();
      }
      showToast(res.note || res.data?.note || "已按置顶队列开始刷取（严格按 #1→#N 顺序）");
      return res;
    }

    if (res && res.offline) {
      state.addonRuntime = Object.assign({}, state.addonRuntime, {
        connected: false,
        offline: true,
        tabFound: Boolean(res.tabFound),
        needsReload: Boolean(res.needsReload)
      });
      renderHeader();
      renderActiveTab();
      showToast(
        res.error ||
        (res.tabFound ? "请先刷新游戏页重新连接，再启动置顶队列刷取" : "未检测到打开的游戏页，请先打开游戏页后再开刷")
      );
      return res;
    }

    const errCode = res?.code || res?.data?.code || "";
    if (errCode === "NO_FARMABLE_PINS") {
      showToast(res?.error || "置顶队列中没有可自动刷取的 Mega 石（仅手动提醒或已双毕业项无法自动刷）");
      return res || { ok: false, code: "NO_FARMABLE_PINS" };
    }

    await refreshAddonRuntime();
    showToast((res && res.error) || "启动置顶队列刷取失败");
    return res || { ok: false };
  }

  async function stopPinnedQueue(reason) {
    const stopReason = String(reason || "侧边栏手动停止");
    const rt = state.addonRuntime || defaultAddonRuntime();
    const prevCfg = rt.cfg && typeof rt.cfg === "object" ? rt.cfg : {};

    if (!hasExtensionRuntime()) {
      state.addonRuntime = Object.assign({}, rt, {
        simulated: true,
        mode: "off",
        running: false,
        standaloneActive: false,
        pilotActive: false,
        paused: false,
        cfg: Object.assign({}, prevCfg, { mode: "off", resumeAfterReload: false }),
        session: Object.assign({}, rt.session || {}, {
          paused: false,
          standaloneActive: false,
          activeTarget: null,
          status: stopReason
        }),
        pinnedSummary: rt.pinnedSummary
          ? Object.assign({}, rt.pinnedSummary, { activeKey: null, activeLabel: "" })
          : null,
        checkedAt: Date.now()
      });
      renderHeader();
      renderActiveTab();
      showToast("本地预览：已停止置顶队列刷取");
      return { ok: true, simulated: true, runtime: state.addonRuntime };
    }

    const res = await sendAddonRpc("stopPinnedQueue", { reason: stopReason });
    const rawRt = extractAddonRpcRuntime(res);
    if (rawRt) {
      state.addonRuntime = normalizeAddonRuntimePayload(rawRt, !res?.offline);
    } else {
      state.addonRuntime = Object.assign({}, state.addonRuntime, {
        mode: "off",
        running: false,
        standaloneActive: false,
        paused: false,
        cfg: Object.assign({}, prevCfg, { mode: "off", resumeAfterReload: false })
      });
    }
    renderHeader();
    renderActiveTab();
    if (!rawRt) {
      await refreshAddonRuntime();
    }
    showToast(res?.note || res?.data?.note || "已停止置顶队列刷取");
    return res || { ok: true };
  }

  async function syncPinnedTargetsToEngine() {
    const rt = state.addonRuntime || defaultAddonRuntime();
    if (!isPinnedQueueRunning(rt)) {
      return { ok: true, skipped: true };
    }
    const prefs = normalizeUserPrefs(state.userPrefs);
    if (prefs.pinnedTargets.length === 0) {
      return await stopPinnedQueue("置顶队列已清空，自动停止刷取");
    }

    const rpcArgs = {
      pinnedTargets: prefs.pinnedTargets.slice(),
      excludedTargets: prefs.ignoredTargets.slice()
    };

    if (!hasExtensionRuntime()) {
      const prevCfg = rt.cfg && typeof rt.cfg === "object" ? rt.cfg : {};
      state.addonRuntime.cfg = Object.assign({}, prevCfg, rpcArgs);
      renderHeader();
      renderActiveTab();
      return { ok: true, simulated: true };
    }

    const res = await sendAddonRpc("syncPinnedTargets", rpcArgs);
    const rawRt = extractAddonRpcRuntime(res);
    if (rawRt) {
      state.addonRuntime = normalizeAddonRuntimePayload(rawRt, !res?.offline);
      renderHeader();
      renderActiveTab();
    }
    return res || { ok: false };
  }

  async function updateAddonCfgSwitch(key, checked) {
    if (!AUTO_FARM_KEYS.has(key)) {
      return { ok: false, error: `不支持的辅助保护开关：${String(key)}` };
    }
    const val = Boolean(checked);
    const sw = AUTO_FARM_SWITCHES.find((x) => x.key === key);
    const prevCfg = state.addonRuntime.cfg && typeof state.addonRuntime.cfg === "object"
      ? state.addonRuntime.cfg
      : { mode: state.addonRuntime.mode || "off" };

    // Strict pinned-queue-only: auxiliary switches NEVER auto-start farming and NEVER stop an active queue!
    const buildSwitchPatch = (baseCfg) => {
      const p = { [key]: val };
      if (key === "protectSpotMons" && baseCfg?.mode !== "assist") {
        p.mode = val ? "guide" : "off";
      }
      return p;
    };

    const patch = buildSwitchPatch(prevCfg);
    const nextLocalCfg = Object.assign({}, prevCfg, patch);
    state.addonRuntime.cfg = nextLocalCfg;
    if (patch.mode) {
      state.addonRuntime.mode = patch.mode;
    }

    if (!hasExtensionRuntime()) {
      state.addonRuntime.simulated = true;
      renderHeader();
      renderActiveTab();
      showToast(`本地预览：已${val ? "开启" : "关闭"}「${sw ? sw.label : key}」`);
      return { ok: true, simulated: true, key, value: val };
    }

    const res = await sendAddonRpc("putCfg", patch);
    const rawRt = extractAddonRpcRuntime(res);

    if (res && res.ok && !res.offline) {
      if (rawRt) {
        state.addonRuntime = normalizeAddonRuntimePayload(rawRt, true);
      } else if (res.data && res.data.cfg) {
        state.addonRuntime.cfg = res.data.cfg;
        if (res.data.cfg.mode) state.addonRuntime.mode = res.data.cfg.mode;
      }
      renderHeader();
      renderActiveTab();
      showToast(`已${val ? "开启" : "关闭"}：${sw ? sw.label : key}`);
      return res;
    }

    if (res && res.ok && res.offline && res.data && res.data.cfg) {
      if (rawRt) {
        state.addonRuntime = normalizeAddonRuntimePayload(rawRt, false);
        state.addonRuntime.cfg = res.data.cfg;
      } else {
        state.addonRuntime.cfg = res.data.cfg;
        if (res.data.cfg.mode) state.addonRuntime.mode = res.data.cfg.mode;
      }
      renderHeader();
      renderActiveTab();
      showToast(`游戏页离线，已保存「${sw ? sw.label : key}」配置，打开游戏页自动生效`);
      return Object.assign({ ok: true, offline: true, offlineSynced: true, key, value: val }, res);
    }

    const who = (state.live && state.live.who) || state.addonRuntime.who || "";
    if (who) {
      const cKey = STORAGE_KEYS.ADDON_CFG_PREFIX + who;
      const stored = await getChromeStorage([cKey]);
      const existing = (stored[cKey] && typeof stored[cKey] === "object") ? stored[cKey] : {};
      const offlinePatch = buildSwitchPatch(existing);
      const nextCfg = Object.assign({}, existing, offlinePatch);
      await setChromeStorage({ [cKey]: nextCfg });
      state.addonRuntime.cfg = nextCfg;
      if (nextCfg.mode) state.addonRuntime.mode = nextCfg.mode;
      renderHeader();
      renderActiveTab();
      showToast(`游戏页离线，已保存「${sw ? sw.label : key}」配置，打开游戏页自动生效`);
      return { ok: true, offlineSynced: true, key, value: val, cfg: nextCfg };
    }

    await refreshAddonRuntime();
    showToast((res && res.error) || "未检测到活跃游戏页与存档档案，无法保存开关");
    return { ok: false, offline: true };
  }

  async function updateAddonGuardParam(key, rawValue) {
    if (!AUTO_FARM_GUARD_KEYS.has(key)) {
      return { ok: false, error: `不支持的护栏参数：${String(key)}` };
    }
    const meta = AUTO_FARM_GUARD_PARAMS.find((g) => g.key === key);
    const parsed = isValidNum(rawValue) ? Math.round(Number(rawValue)) : meta.def;
    const clamped = Math.max(meta.min, Math.min(meta.max, parsed));
    const prevCfg = state.addonRuntime.cfg && typeof state.addonRuntime.cfg === "object" ? state.addonRuntime.cfg : {};
    const patch = { [key]: clamped };
    state.addonRuntime.cfg = Object.assign({}, prevCfg, patch);

    if (!hasExtensionRuntime()) {
      state.addonRuntime.simulated = true;
      renderActiveTab();
      showToast(`本地预览：已更新「${meta.label}」为 ${clamped}`);
      return { ok: true, simulated: true, key, value: clamped };
    }

    const res = await sendAddonRpc("putCfg", patch);
    const rawRt = extractAddonRpcRuntime(res);
    if (res && res.ok) {
      if (rawRt) {
        state.addonRuntime = normalizeAddonRuntimePayload(rawRt, !res.offline);
      } else if (res.data && res.data.cfg) {
        state.addonRuntime.cfg = res.data.cfg;
      }
      renderHeader();
      renderActiveTab();
      showToast(`已保存「${meta.label}」= ${clamped}`);
      return res;
    }

    const who = (state.live && state.live.who) || state.addonRuntime.who || "";
    if (who) {
      const cKey = STORAGE_KEYS.ADDON_CFG_PREFIX + who;
      const stored = await getChromeStorage([cKey]);
      const existing = (stored[cKey] && typeof stored[cKey] === "object") ? stored[cKey] : {};
      const nextCfg = Object.assign({}, existing, patch);
      await setChromeStorage({ [cKey]: nextCfg });
      state.addonRuntime.cfg = nextCfg;
      renderActiveTab();
      showToast(`已离线保存「${meta.label}」= ${clamped}`);
      return { ok: true, offlineSynced: true, key, value: clamped };
    }
    return { ok: false };
  }

  async function callAddonActionRpc(method, successMsg, offlineMsg) {
    if (!hasExtensionRuntime()) {
      if (method === "resetBreaker") {
        state.addonRuntime.breaker = { consecutiveErrors: 0, tripped: false, reason: "" };
      } else if (method === "restoreSnapshot" || method === "clearSnapshot") {
        state.addonRuntime.snapshot = null;
      } else if (method === "updateSnapshot") {
        const curTeam = Array.isArray(state.save?.team) ? state.save.team.map(String) : [];
        const curCh = Number.isInteger(state.save?.adv?.chapter) ? state.save.adv.chapter : 0;
        state.addonRuntime.snapshot = { chapter: curCh, chapterName: `第 ${curCh + 1} 章`, teamCount: curTeam.length, team: curTeam, teamMembers: [], at: Date.now() };
      } else if (method === "startPilot" || method === "startStandalone") {
        state.addonRuntime.standaloneActive = true;
        state.addonRuntime.running = true;
        state.addonRuntime.paused = false;
      } else if (method === "stopPilot" || method === "stopStandalone") {
        state.addonRuntime.pilotActive = false;
        state.addonRuntime.standaloneActive = false;
        state.addonRuntime.running = false;
        state.addonRuntime.paused = true;
      } else if (method === "runOnceNow") {
        state.addonRuntime.running = true;
        state.addonRuntime.paused = false;
      }
      renderHeader();
      renderActiveTab();
      showToast(`本地预览：${successMsg}`);
      return { ok: true, simulated: true };
    }
    const res = await sendAddonRpc(method, {});
    const rawRt = extractAddonRpcRuntime(res);
    if (res && res.ok && !res.offline && rawRt) {
      state.addonRuntime = normalizeAddonRuntimePayload(rawRt, true);
      renderHeader();
      if (state.activeTab === "autofarm" || state.activeTab === "settings" || (state.activeTab === "priority" && !state.isPinDragging)) {
        renderActiveTab();
      }
    } else {
      await refreshAddonRuntime();
    }
    if (res && res.ok && !res.offline) {
      showToast(res.note || res.data?.note || successMsg);
    } else {
      showToast((res && res.error) || offlineMsg || "未检测到活跃游戏页");
    }
    return res;
  }

  function setPilotConfigState(raw) {
    state.pilotConfig = raw && typeof raw === "object"
      ? Object.assign({}, raw, { _fetchedAt: Date.now() })
      : raw;
    return state.pilotConfig;
  }

  async function refreshPilotConfig(silent = true) {
    if (!hasExtensionRuntime()) return state.pilotConfig;
    const isSilent = (typeof silent === "object" && silent !== null) ? silent.silent !== false : silent !== false;
    state.pilotLoading = true;
    if (!isSilent && state.activeTab === "autofarm") renderActiveTab();
    try {
      const res = await sendAddonRpc("getPilotConfig", {});
      const rawRt = extractAddonRpcRuntime(res);
      if (rawRt && res && res.ok && !res.offline) {
        state.addonRuntime = normalizeAddonRuntimePayload(rawRt, true);
      }
      if (res && res.ok && (res.pilot || res.data)) {
        setPilotConfigState(res.pilot || res.data);
        state.pilotError = "";
      } else {
        state.pilotError = String((res && res.error) || "未连接到活跃游戏页");
        if (!isSilent) showToast(state.pilotError);
      }
    } catch (err) {
      state.pilotError = String((err && err.message) || err);
    } finally {
      state.pilotLoading = false;
      renderHeader();
      if (state.activeTab === "autofarm" || state.activeTab === "priority" || state.activeTab === "underground") {
        renderActiveTab();
      }
    }
    return state.pilotConfig;
  }

  async function savePilotConfigPatch(patch, opts = {}) {
    if (!hasExtensionRuntime()) {
      showToast("请在已连接的扩展侧边栏中修改自动化配置");
      return { ok: false };
    }
    const payload = Object.assign({ patch: patch || {} }, opts.autoStart ? { autoStart: true } : {}, opts.clearSnackFault ? { clearSnackFault: opts.clearSnackFault } : {});
    const res = await sendAddonRpc("putPilotConfig", payload);
    const rawRt = extractAddonRpcRuntime(res);
    if (rawRt && res && res.ok && !res.offline) {
      state.addonRuntime = normalizeAddonRuntimePayload(rawRt, true);
    }
    if (res && res.ok && (res.pilot || res.data)) {
      setPilotConfigState(res.pilot || res.data);
      state.pilotError = "";
      if (opts.anchorSelector) state._pendingAnchorSelector = opts.anchorSelector;
      if (opts.scrollBottomSelector) state._pendingScrollBottomSelector = opts.scrollBottomSelector;
      renderHeader();
      renderActiveTab();
      if (res.startError) {
        showToast(res.startError);
      } else if (opts.toast) {
        showToast(opts.toast);
      }
    } else {
      showToast((res && res.error) || "保存自动化配置失败，请检查游戏页连接");
    }
    return res;
  }

  async function togglePilotRunning(wantStart) {
    if (!hasExtensionRuntime()) {
      showToast("未检测到活跃游戏页");
      return { ok: false };
    }
    const res = await sendAddonRpc(wantStart ? "startPilot" : "stopPilot", {});
    const rawRt = extractAddonRpcRuntime(res);
    if (rawRt) {
      state.addonRuntime = normalizeAddonRuntimePayload(rawRt, Boolean(res && !res.offline));
    }
    if (res && res.pilot) {
      setPilotConfigState(res.pilot);
    } else {
      await refreshPilotConfig(true);
    }
    if (res && res.ok) {
      showToast(wantStart ? "已启动挂机总调度（自动执行已勾选的树果续吃 / Auto-up / 地下任务）" : "已暂停全部挂机调度任务");
    } else {
      showToast((res && res.error) || (wantStart ? "启动失败，请确认已勾选至少一项任务" : "暂停失败"));
    }
    renderHeader();
    renderActiveTab();
    return res;
  }

  async function runAutoUpPreview() {
    if (!hasExtensionRuntime()) return;
    if (state.pilotConfig && state.pilotConfig.upPlan) {
      state.pilotConfig.upPlan.pending = true;
      state.pilotConfig.upPlan.progress = "正在启动试算…";
      renderActiveTab();
    }
    const res = await sendAddonRpc("previewAutoUp", {});
    if (res && (res.pilot || res.data)) {
      setPilotConfigState(res.pilot || res.data);
    }
    if (!res || !res.ok) {
      showToast((res && res.error) || "Auto-up 试算失败");
    }
    renderActiveTab();
  }

  async function addSingleMonToAutoUp(uid, goal) {
    const cleanUid = String(uid || "").trim();
    if (!cleanUid) return;
    if (!state.pilotConfig) await refreshPilotConfig(true);
    const curList = Array.isArray(state.pilotConfig?.cfg?.upList) ? state.pilotConfig.cfg.upList.slice() : [];
    const defGoal = Math.max(1, Math.min(100, Math.floor(Number(goal || state.pilotConfig?.cfg?.upGoal) || 100)));
    const idx = curList.findIndex((x) => String(x?.uid ?? x) === cleanUid);
    if (idx >= 0) {
      curList[idx] = { uid: cleanUid, goal: Math.max(defGoal, Number(curList[idx].goal || defGoal)) };
    } else {
      curList.push({ uid: cleanUid, goal: defGoal });
    }
    await savePilotConfigPatch({ upList: curList }, { toast: idx >= 0 ? "已更新该精灵 Auto-up 目标等级" : `已加入 Auto-up 队列（共 ${curList.length} 只）` });
  }

  async function pushAutoUpQueue(opts) {
    if (!state.plan || !state.plan.dex) {
      showToast("当前暂无已同步存档");
      return { ok: false };
    }
    const useAll = Boolean(opts && opts.scope === "all");
    const reg = useAll ? "" : state.dexRegion;
    const query = useAll ? "" : state.dexQuery;
    const list = getFilteredNeedXpEvo(state.plan, reg, query);
    if (list.length === 0) {
      showToast("当前筛选范围内暂无待升级进化体");
      return { ok: false, empty: true };
    }
    const uids = list.map((e) => String(e.uid || "")).filter(Boolean);

    if (hasExtensionRuntime()) {
      const res = await sendRuntimeMessage({
        type: "PCG_ADDON_RPC",
        method: "enqueueAutoUp",
        args: { uids, region: reg || "" }
      });
      if (res && res.ok && !res.offline) {
        const addedCount = Array.isArray(res.data?.added) ? res.data.added.length : Number(res.data?.addedCount || 0);
        const totalCount = Number(res.data?.total ?? addedCount);
        const skippedCount = Number(res.data?.skipped || 0);
        if (addedCount > 0) {
          showToast(`已推入 ${addedCount} 只到 Auto-up（队列共 ${totalCount} 只，跳过 ${skippedCount} 只）`);
        } else {
          showToast(`全部 ${list.length} 只均已在游戏内 Auto-up 队列或主力中`);
        }
        refreshPilotConfig(true);
        return res;
      }
    }

    // Graceful fallback to clipboard copy when no live game tab is open (or local preview)
    const clipText = buildAutoUpClipboardText(state.plan, reg, query);
    const copied = await copyTextToClipboard(clipText);
    if (copied) {
      showToast(`未检测到活跃游戏页，已自动复制 ${list.length} 只 Auto-up 队列到剪贴板`);
    } else {
      showToast("未检测到活跃游戏页，且剪贴板不可用");
    }
    return { ok: false, offline: true, fallbackCopied: copied };
  }

  async function loadQolPrefs() {
    if (!hasExtensionRuntime()) {
      return state.qolPrefs;
    }
    const res = await sendRuntimeMessage({ type: "PCG_GET_QOL_PREFS" });
    if (res && res.ok && res.prefs && typeof res.prefs === "object") {
      state.qolPrefs = normalizeQolPrefs(res.prefs);
      return state.qolPrefs;
    }
    const stored = await getChromeStorage([STORAGE_KEYS.QOL_PREFS]);
    if (stored[STORAGE_KEYS.QOL_PREFS] && typeof stored[STORAGE_KEYS.QOL_PREFS] === "object") {
      state.qolPrefs = normalizeQolPrefs(stored[STORAGE_KEYS.QOL_PREFS]);
    }
    return state.qolPrefs;
  }

  async function saveQolPrefs(patch, toastMsg) {
    const prevEnhanced = Boolean(normalizeQolPrefs(state.qolPrefs).enhancedBerry);
    const merged = normalizeQolPrefs(Object.assign({}, state.qolPrefs, patch || {}));
    const enhancedChanged = Object.prototype.hasOwnProperty.call(patch || {}, "enhancedBerry") && prevEnhanced !== Boolean(merged.enhancedBerry);
    state.qolPrefs = merged;
    if (enhancedChanged && state.pilotConfig && typeof state.pilotConfig === "object") {
      state.pilotConfig = Object.assign({}, state.pilotConfig, { enhancedBerry: Boolean(merged.enhancedBerry) });
    }
    if (!hasExtensionRuntime()) {
      persistLocalPreviewState();
      renderActiveTab();
      if (toastMsg) showToast(toastMsg);
      return { ok: true, local: true, prefs: merged };
    }
    renderActiveTab();
    const res = await sendRuntimeMessage({
      type: "PCG_SET_QOL_PREFS",
      prefs: merged
    });
    if (res && res.ok && res.prefs && typeof res.prefs === "object") {
      state.qolPrefs = normalizeQolPrefs(res.prefs);
    } else {
      await setChromeStorage({ [STORAGE_KEYS.QOL_PREFS]: state.qolPrefs });
    }
    if (enhancedChanged) {
      await refreshPilotConfig(true);
    } else {
      renderActiveTab();
    }
    if (toastMsg) showToast(toastMsg);
    return { ok: true, prefs: state.qolPrefs };
  }

  const QOL_ACTION_ERROR_HINTS = Object.freeze({
    tab_hidden: "游戏标签页未处于前台，请切回游戏页后重试",
    already_running: "操作正在执行中，请稍候",
    pilot_busy: "自动挂机/配队正在占用控制权，请稍后重试",
    mutex_busy: "其他自动化功能正在执行，请稍后重试",
    modal_blocking: "请先关闭游戏页当前弹窗后重试",
    no_trainer_btn: "未在游戏页找到训练家名片入口",
    card_timeout: "打开训练家名片超时，请切回游戏页重试",
    no_save: "未读取到游戏存档，请确认游戏页已加载",
    locked: "需解锁神奥地区后才能擦拭徽章",
    not_on_slots: "请先进入游戏城「老虎机」页面再启动 AUTO",
    destroyed: "游戏页脚本已更新，请刷新游戏页后重试"
  });

  function formatQolActionError(action, res) {
    const inner = res && res.response && typeof res.response === "object" ? res.response : null;
    const statusText =
      (res && res.status) ||
      (inner && (inner.status || inner.message)) ||
      (res && res.message) ||
      "";
    if (statusText) return statusText;
    const innerErr = inner && typeof inner.error === "string" ? inner.error : "";
    const outerErr = res && typeof res.error === "string" ? res.error : "";
    if (innerErr && QOL_ACTION_ERROR_HINTS[innerErr]) return QOL_ACTION_ERROR_HINTS[innerErr];
    if (outerErr && QOL_ACTION_ERROR_HINTS[outerErr]) return QOL_ACTION_ERROR_HINTS[outerErr];
    if (action === "exportMarkdownBox" && inner && inner.ok === false && !innerErr) {
      return "复制失败：请切回游戏页获得焦点或检查剪贴板权限";
    }
    return outerErr || innerErr || "未检测到活跃游戏标签页，请打开游戏页后重试";
  }

  async function triggerQolAction(action, extra, successMsg) {
    if (!hasExtensionRuntime()) {
      renderActiveTab();
      showToast(`本地预览：${successMsg || action}`);
      return { ok: true, simulated: true };
    }
    const payload = Object.assign({ type: "PCG_QOL_ACTION", action }, extra || {});
    const res = await sendRuntimeMessage(payload);
    const innerOk = !(res && res.response && typeof res.response === "object" && res.response.ok === false);
    if (res && res.ok && innerOk) {
      renderActiveTab();
      const inner = res.response && typeof res.response === "object" ? res.response : null;
      showToast(
        res.message ||
        res.note ||
        (inner && (inner.message || inner.status)) ||
        res.status ||
        successMsg ||
        "已向游戏页派发动作"
      );
      return res;
    }
    showToast(formatQolActionError(action, res));
    if (res && typeof res === "object") {
      return res.ok ? Object.assign({}, res, { ok: false }) : res;
    }
    return { ok: false };
  }

  async function refreshBackups() {
    if (!hasExtensionRuntime()) {
      return state.backups;
    }
    const res = await sendRuntimeMessage({ type: "PCG_BACKUP_LIST" });
    if (res && res.ok) {
      const list = res.backups ?? res.list ?? res.slots ?? res.data ?? [];
      state.backups = normalizeBackupList(list);
    } else {
      const stored = await getChromeStorage([STORAGE_KEYS.BACKUPS]);
      if (stored[STORAGE_KEYS.BACKUPS]) {
        state.backups = normalizeBackupList(stored[STORAGE_KEYS.BACKUPS]);
      }
    }
    if (state.activeTab === "tools") {
      renderActiveTab();
    }
    return state.backups;
  }

  async function copyBackupSlot(key) {
    const slot = normalizeBackupList(state.backups).find((b) => b.key === key);
    if (!slot || !slot.saveRaw) {
      showToast("该备份槽位暂无可复制的存档 JSON");
      return false;
    }
    const ok = await copyTextToClipboard(slot.saveRaw);
    showToast(ok ? `已复制「${slot.trainerName}」的防清档备份 JSON` : "复制失败，请检查剪贴板权限");
    return ok;
  }

  async function deleteBackupSlot(key) {
    if (!key) return { ok: false };
    if (!hasExtensionRuntime()) {
      state.backups = normalizeBackupList(state.backups).filter((b) => b.key !== key);
      renderActiveTab();
      showToast("本地预览：已删除备份槽位");
      return { ok: true, local: true };
    }
    const res = await sendRuntimeMessage({ type: "PCG_BACKUP_DELETE", key, id: key });
    await refreshBackups();
    if (res && res.ok) {
      showToast("已删除该账号备份槽位");
      return res;
    }
    showToast((res && res.error) || "删除备份槽位失败");
    return res || { ok: false };
  }

  let lineupPreviewSeq = 0;

  async function previewLineupWithBans(modeKey) {
    const reqSeq = ++lineupPreviewSeq;
    const mode = modeKey || state.lineupPreviewMode || "legend";
    state.lineupPreviewMode = mode;

    // Sync any currently rendered target selectors before building the solver request
    if (typeof document !== "undefined") {
      const bossEl = document.getElementById("lineupPreviewBoss");
      const tierEl = document.getElementById("lineupPreviewTier");
      const regEl = document.getElementById("lineupPreviewReg");
      const themeEl = document.getElementById("lineupPreviewTheme");
      const wbEl = document.getElementById("lineupPreviewWbMode");
      if (bossEl) {
        if (mode === "megaraid") state.lineupPreviewMegaRaidId = Number(bossEl.value) || 71501;
        else if (mode === "megachapter") state.lineupPreviewMegaChapterId = Number(bossEl.value) || 70801;
        else if (mode === "shiny_raid") state.lineupPreviewShinyRaidBossId = Number(bossEl.value) || 150;
        else if (mode === "bloc") state.lineupPreviewBlocBossId = bossEl.value || "";
        else state.lineupPreviewBossId = Number(bossEl.value) || 150;
      }
      if (tierEl && tierEl.value !== "") {
        const parsedTier = Number(tierEl.value);
        if (Number.isFinite(parsedTier)) state.lineupPreviewTier = Math.floor(parsedTier);
      }
      if (regEl && regEl.value) {
        state.lineupPreviewReg = regEl.value;
      }
      if (themeEl && themeEl.value) {
        state.lineupPreviewTheme = themeEl.value;
      }
      if (wbEl && wbEl.value) {
        state.lineupPreviewWbMode = wbEl.value;
      }
    }

    const built = buildLineupPreviewRequest(state, mode);
    if (!hasExtensionRuntime()) {
      if (reqSeq !== lineupPreviewSeq) return state.lastLineupPreview;
      state.lastLineupPreview = {
        ok: false,
        _targetLabel: built.targetLabel,
        error: "本地预览模式无后台求解器，请在扩展环境中点击预览"
      };
      renderActiveTab();
      return state.lastLineupPreview;
    }
    const res = await sendRuntimeMessage({
      type: "PCG_SOLVE_BATTLE_TEAM",
      req: built.req
    });
    if (reqSeq !== lineupPreviewSeq) return state.lastLineupPreview;
    state.lastLineupPreview = res && typeof res === "object"
      ? Object.assign({}, res, { _targetLabel: built.targetLabel })
      : { ok: false, _targetLabel: built.targetLabel, error: "求解器无响应" };
    renderActiveTab();
    if (res && res.ok) {
      showToast(`已生成「${built.targetLabel}」推荐阵容与禁招预览`);
    } else {
      showToast((res && res.error) || "求解失败，请确认已同步存档");
    }
    return state.lastLineupPreview;
  }

  async function refreshUgPlan(showFeedback) {
    if (!hasExtensionRuntime()) {
      if (showFeedback) showToast("本地预览模式无法连接游戏页地下规划");
      renderHeader();
      if (state.activeTab === "underground") renderActiveTab();
      return { ok: false, offline: true };
    }
    const res = await sendRuntimeMessage({ type: "PCG_UG_PLAN_GET" });
    const incoming = res && (res.plan || res.ugPlan || (res.data && (res.data.plan || res.data.ugPlan)));
    if (incoming && typeof incoming === "object") {
      state.ugPlan = normalizeUgPlan(incoming);
      const unresolved = state.ugPlan.megaConflicts.filter((c) => c.status === "blocked_by_other" || c.status === "need_equip");
      if (unresolved.length === 0) {
        state.ugDispatchNotice = "";
        state.ugPendingConfirm = false;
      }
    }
    renderHeader();
    if (state.activeTab === "underground") renderActiveTab();
    if (showFeedback) {
      if (res && res.ok) {
        const unresolved = state.ugPlan.megaConflicts.filter((c) => c.status === "blocked_by_other" || c.status === "need_equip");
        showToast(unresolved.length > 0 ? `已刷新状态：仍有 ${unresolved.length} 颗 Mega 石待处理` : "已刷新地下规划与 Mega 状态");
      } else {
        showToast((res && res.error) || "未检测到活跃游戏页，已显示最近缓存规划");
      }
    }
    return res || { ok: false };
  }

  async function updateUgPlanConfig(patch) {
    const cleanPatch = patch && typeof patch === "object" ? Object.assign({}, patch) : {};
    const cur = normalizeUgPlan(state.ugPlan);
    const nextCfg = Object.assign({}, cur.config);
    if (typeof cleanPatch.precision === "string" && UG_PRECISION_SET.has(cleanPatch.precision)) {
      const pDef = UG_PRECISION_DEFAULTS[cleanPatch.precision] || UG_PRECISION_DEFAULTS.standard;
      nextCfg.precision = cleanPatch.precision;
      nextCfg.budget = pDef.budget;
      nextCfg.reviewCount = pDef.reviewCount;
      nextCfg.stableDay = pDef.stableDay;
      nextCfg.skipConfirm80 = pDef.skipConfirm80;
    }
    if (typeof cleanPatch.goal === "string" && cleanPatch.goal) nextCfg.goal = cleanPatch.goal;
    if (typeof cleanPatch.useFriends === "boolean") nextCfg.useFriends = cleanPatch.useFriends;
    else if (typeof cleanPatch.considerFriends === "boolean") nextCfg.useFriends = cleanPatch.considerFriends;
    if (typeof cleanPatch.stableDay === "boolean") {
      nextCfg.stableDay = cleanPatch.stableDay;
      if (typeof cleanPatch.skipConfirm80 !== "boolean") nextCfg.skipConfirm80 = !cleanPatch.stableDay;
    }
    if (typeof cleanPatch.skipConfirm80 === "boolean") nextCfg.skipConfirm80 = cleanPatch.skipConfirm80;
    if (isValidNum(cleanPatch.budget)) nextCfg.budget = Math.max(60, Math.min(900, Math.round(Number(cleanPatch.budget))));
    if (isValidNum(cleanPatch.reviewCount)) nextCfg.reviewCount = Math.max(1, Math.round(Number(cleanPatch.reviewCount)));
    if (typeof cleanPatch.floorMode === "string" && UG_FLOOR_MODE_SET.has(cleanPatch.floorMode)) {
      nextCfg.floorMode = cleanPatch.floorMode;
      nextCfg.effectiveOnline = cleanPatch.floorMode === "mean"
        ? true
        : (cleanPatch.floorMode === "local" ? false : !nextCfg.solo);
    }
    if (typeof cleanPatch.cadence81 === "string" && UG_CADENCE_SET.has(cleanPatch.cadence81)) nextCfg.cadence81 = cleanPatch.cadence81;
    if (typeof cleanPatch.reserveMode === "string" && UG_RESERVE_MODE_SET.has(cleanPatch.reserveMode)) nextCfg.reserveMode = cleanPatch.reserveMode;
    if (typeof cleanPatch.ancientMode === "string" && UG_THEME_MODE_SET.has(cleanPatch.ancientMode)) nextCfg.ancientMode = cleanPatch.ancientMode;
    if (typeof cleanPatch.darkMode === "string" && UG_THEME_MODE_SET.has(cleanPatch.darkMode)) nextCfg.darkMode = cleanPatch.darkMode;

    state.ugPlan = normalizeUgPlan(Object.assign({}, cur, cleanPatch, {
      goal: nextCfg.goal,
      precision: nextCfg.precision,
      useFriends: nextCfg.useFriends,
      config: nextCfg
    }));
    if (state.activeTab === "underground") renderActiveTab();
    if (!hasExtensionRuntime()) {
      showToast("本地预览：已更新地下规划配置");
      return { ok: true, local: true };
    }
    const res = await sendRuntimeMessage({ type: "PCG_UG_PLAN_CONFIG", patch: cleanPatch });
    const incoming = res && (res.plan || res.ugPlan);
    if (incoming && typeof incoming === "object") {
      state.ugPlan = normalizeUgPlan(incoming);
    }
    if (state.activeTab === "underground") renderActiveTab();
    if (!res || !res.ok) {
      showToast((res && res.error) || "已保存本地选项（未检测到活跃游戏页）");
    }
    return res || { ok: false };
  }

  let ugWatchdogTimer = 0;
  let lastUgSyncAt = 0;

  function ensureUgRunningWatchdog() {
    if (typeof global.setInterval !== "function") return;
    if (!panelAwake() || ugWatchdogTimer) return;
    ugWatchdogTimer = global.setInterval(() => {
      if (!state.ugPlan || !state.ugPlan.running) {
        if (ugWatchdogTimer) {
          global.clearInterval(ugWatchdogTimer);
          ugWatchdogTimer = 0;
        }
        return;
      }
      // Refresh elapsed timer text while running
      if (state.activeTab === "underground") renderActiveTab();
      // Auto-recover if no PCG_UG_PLAN_SYNC arrived for > 6 seconds (e.g. tab reloaded or SW slept)
      if (hasExtensionRuntime() && Date.now() - lastUgSyncAt >= 6000) {
        lastUgSyncAt = Date.now();
        refreshUgPlan(false).catch(() => {});
      }
    }, panelDelay(2000));
  }

  async function runUgPlan() {
    const ug = normalizeUgPlan(state.ugPlan);
    const goalEl = typeof document !== "undefined" ? document.getElementById("ugGoalSelect") : null;
    const precEl = typeof document !== "undefined" ? document.getElementById("ugPrecisionSelect") : null;
    const friendEl = typeof document !== "undefined" ? document.getElementById("ugUseFriendsToggle") : null;
    const floorModeEl = typeof document !== "undefined" ? document.getElementById("ugFloorModeSelect") : null;
    const stableDayEl = typeof document !== "undefined" ? document.getElementById("ugStableDayToggle") : null;
    const cadenceEl = typeof document !== "undefined" ? document.getElementById("ugCadenceSelect") : null;
    const reserveEl = typeof document !== "undefined" ? document.getElementById("ugReserveModeSelect") : null;
    const ancientEl = typeof document !== "undefined" ? document.getElementById("ugAncientModeSelect") : null;
    const darkEl = typeof document !== "undefined" ? document.getElementById("ugDarkModeSelect") : null;

    const goal = goalEl ? goalEl.value : ug.goal;
    const precision = precEl && UG_PRECISION_SET.has(precEl.value) ? precEl.value : ug.precision;
    const useFriends = friendEl ? Boolean(friendEl.checked) : ug.useFriends;
    const floorMode = floorModeEl && UG_FLOOR_MODE_SET.has(floorModeEl.value) ? floorModeEl.value : ug.config.floorMode;
    const stableDay = stableDayEl ? Boolean(stableDayEl.checked) : ug.config.stableDay;
    const cadence81 = cadenceEl && UG_CADENCE_SET.has(cadenceEl.value) ? cadenceEl.value : ug.config.cadence81;
    const reserveMode = reserveEl && UG_RESERVE_MODE_SET.has(reserveEl.value) ? reserveEl.value : ug.config.reserveMode;
    const ancientMode = ancientEl && UG_THEME_MODE_SET.has(ancientEl.value) ? ancientEl.value : ug.config.ancientMode;
    const darkMode = darkEl && UG_THEME_MODE_SET.has(darkEl.value) ? darkEl.value : ug.config.darkMode;

    const nextConfig = Object.assign({}, ug.config, {
      goal,
      precision,
      useFriends,
      floorMode,
      stableDay,
      cadence81,
      reserveMode,
      ancientMode,
      darkMode
    });

    state.ugDispatchNotice = "";
    state.ugPendingConfirm = false;
    lastUgSyncAt = Date.now();
    state.ugPlan = Object.assign({}, ug, {
      running: true,
      error: "",
      goal,
      precision,
      useFriends,
      config: nextConfig,
      progress: "正在连接游戏页启动今日地下规划…",
      progressInfo: { stage: "正在连接游戏页…", used: 0, total: 0, pct: 0, parallel: 0, beganAt: Date.now() }
    });
    if (state.activeTab === "underground") renderActiveTab();

    if (!hasExtensionRuntime()) {
      state.ugPlan.running = false;
      state.ugPlan.error = "本地预览模式无法连接游戏页，请在 Chrome 扩展中打开游戏页后生成规划";
      if (state.activeTab === "underground") renderActiveTab();
      return { ok: false, offline: true };
    }

    const res = await sendRuntimeMessage({
      type: "PCG_UG_PLAN_RUN",
      opts: {
        goal,
        precision,
        useFriends,
        considerFriends: useFriends,
        floorMode,
        stableDay,
        cadence81,
        reserveMode,
        ancientMode,
        darkMode
      }
    });
    const incoming = res && (res.plan || res.ugPlan);
    if (incoming && typeof incoming === "object") {
      state.ugPlan = normalizeUgPlan(incoming);
      lastUgSyncAt = Date.now();
    } else if (!res || !res.ok) {
      state.ugPlan.running = false;
      state.ugPlan.error = (res && res.error) || "未检测到活跃游戏标签页，请打开 Poke'Catch 游戏页后重试";
    }
    if (state.ugPlan.running) ensureUgRunningWatchdog();
    renderHeader();
    if (state.activeTab === "underground") renderActiveTab();
    if (res && res.ok) {
      showToast("已启动今日地下洞窟规划计算");
    } else {
      showToast(state.ugPlan.error || "启动地下规划失败");
    }
    return res || { ok: false };
  }

  async function cancelUgPlan() {
    if (!hasExtensionRuntime()) {
      state.ugPlan = normalizeUgPlan(Object.assign({}, state.ugPlan, { running: false, progress: "", progressInfo: null }));
      if (state.activeTab === "underground") renderActiveTab();
      return { ok: true, local: true };
    }
    const res = await sendRuntimeMessage({ type: "PCG_UG_PLAN_CANCEL" });
    const incoming = res && (res.plan || res.ugPlan);
    if (incoming && typeof incoming === "object") {
      state.ugPlan = normalizeUgPlan(incoming);
    } else {
      state.ugPlan = normalizeUgPlan(Object.assign({}, state.ugPlan, { running: false, progress: "", progressInfo: null }));
    }
    lastUgSyncAt = Date.now();
    renderHeader();
    if (state.activeTab === "underground") renderActiveTab();
    showToast(res && res.ok ? "已停止当前地下规划计算" : ((res && res.error) || "已重置规划状态"));
    return res || { ok: false };
  }

  async function dispatchUgPlan(mode, opts) {
    const ug = normalizeUgPlan(state.ugPlan);
    const qol = normalizeQolPrefs(state.qolPrefs);
    const autoUnmega = Boolean(qol.autoUnmegaForUnderground);
    const unresolved = ug.megaConflicts.filter((c) => c.status === "blocked_by_other" || c.status === "need_equip");
    const unautoable = ug.megaConflicts.filter((c) => c.status === "blocked_by_other" && c.canAutoUnmega === false);
    const confirmed = Boolean(opts && opts.confirmed);

    if (mode === "stageAndDepart" && unresolved.length > 0) {
      if (unautoable.length > 0) {
        state.ugPendingConfirm = false;
        state.ugDispatchNotice = unautoable[0].holderBusyReason || "存在远征中/忙碌的 Mega 石持有者，无法自动卸下超级石，请先领回后再出发。";
        if (state.activeTab === "underground") renderActiveTab();
        showToast("存在远征中持有者，无法自动拆卸 Mega 石");
        return { ok: false, waitingForMega: true, unautoable: true };
      }
      if (!autoUnmega) {
        state.ugPendingConfirm = false;
        state.ugDispatchNotice = "检测到未就绪 Mega 石，请先装好后点击重试，或开启上方自动拆卸开关";
        if (state.activeTab === "underground") renderActiveTab();
        showToast("检测到未就绪 Mega 石，规划已保留");
        return { ok: false, waitingForMega: true };
      }
      if (!confirmed) {
        state.ugDispatchNotice = "";
        state.ugPendingConfirm = true;
        if (state.activeTab === "underground") renderActiveTab();
        return { ok: false, pendingConfirm: true };
      }
    }

    state.ugPendingConfirm = false;
    state.ugDispatchNotice = "";
    state.ugDispatching = true;
    if (state.activeTab === "underground") renderActiveTab();

    if (!hasExtensionRuntime()) {
      state.ugDispatching = false;
      if (state.activeTab === "underground") renderActiveTab();
      showToast("本地预览模式无法派发游戏操作");
      return { ok: false, offline: true };
    }

    let res;
    try {
      res = await sendRuntimeMessage({
        type: "PCG_UG_DISPATCH",
        mode,
        confirmed,
        autoUnmega
      });
    } finally {
      state.ugDispatching = false;
    }

    if (res && Array.isArray(res.conflicts)) {
      state.ugPlan = normalizeUgPlan(Object.assign({}, state.ugPlan, { megaConflicts: res.conflicts }));
    }
    if (res && res.plan) {
      state.ugPlan = normalizeUgPlan(res.plan);
    }
    if (res && res.started) {
      state.ugPlan = normalizeUgPlan(Object.assign({}, state.ugPlan, {
        dispatchStatus: {
          active: true,
          mode,
          step: 1,
          total: Number(res.totalBays) || state.ugPlan.slots.length || 1,
          currentBay: state.ugPlan.slots[0]?.bay ?? null,
          message: res.message || (mode === "stageOnly" ? "正在一键上阵…" : "正在按序上阵并出发…"),
          done: false,
          error: "",
          updatedAt: Date.now()
        }
      }));
    }

    if (res && res.waitingForMega) {
      state.ugDispatchNotice = res.error || "检测到未就绪 Mega 石，请先装好后点击重试，或开启上方自动拆卸开关";
      if (state.activeTab === "underground") renderActiveTab();
      showToast("检测到未就绪 Mega 石，规划已保留");
      return res;
    }

    if (state.activeTab === "underground") renderActiveTab();
    if (res && res.ok) {
      showToast(res.message || (mode === "stageOnly" ? "已按推荐方案一键上阵（未出发）" : "已开始按序一键上阵并出发"));
    } else {
      showToast((res && res.error) || "派发失败，请确认游戏标签页已打开");
    }
    return res || { ok: false };
  }

  let bootAutoPulled = false;

  async function refreshStateFromBackground(opts) {
    if (!hasExtensionRuntime()) return;
    const res = await sendRuntimeMessage({ type: "PCG_GET_STATE" });
    if (panelAwake() && res && res.ok) {
      state.live = res.live || null;
      // On first boot with no cached save yet, automatically pull from any open game tab
      // (which also auto-injects into already-open tabs after install/update).
      if (!state.live && !bootAutoPulled && !(opts && opts.skipAutoPull)) {
        bootAutoPulled = true;
        const pulled = await sendRuntimeMessage({ type: "PCG_PULL_SAVE_NOW" });
        if (pulled && pulled.ok && pulled.live) {
          return refreshStateFromBackground({ skipAutoPull: true });
        }
      }
      state.alertPrefs = res.alertPrefs || JSON.parse(JSON.stringify(DEFAULT_ALERT_PREFS));
      const incomingUserPrefsTs = Number(res.userPrefs && res.userPrefs.updatedAt) || 0;
      if (userPrefsPendingWrites === 0 && (incomingUserPrefsTs === 0 || incomingUserPrefsTs >= lastLocalUserPrefsTs)) {
        state.userPrefs = normalizeUserPrefs(res.userPrefs);
      }
      state.hudEnabled = res.hudEnabled === true;
      state.manualContext = res.manualContext || { weather: "", activeRaids: [] };
      state.alertState = res.alertState || null;
      if (res.ugPlan && typeof res.ugPlan === "object") {
        state.ugPlan = normalizeUgPlan(res.ugPlan);
      }
      if (res.friendsSummary && typeof res.friendsSummary === "object") {
        state.friendsSummary = res.friendsSummary;
      }
      if (res.backupsSummary && Array.isArray(res.backupsSummary)) {
        state.backups = normalizeBackupList(res.backupsSummary);
      }
      const gStored = await getChromeStorage([STORAGE_KEYS.GUIDE_PREFS, STORAGE_KEYS.AUTO_LINEUP, STORAGE_KEYS.QOL_PREFS, STORAGE_KEYS.DEX_UI]);
      if (!panelAwake()) return;
      state.dexUi = normalizeDexUiPrefs(gStored[STORAGE_KEYS.DEX_UI]);
      applyDexUi();
      if (state.ugPlan?.running) ensureUgRunningWatchdog();
      if (gStored[STORAGE_KEYS.GUIDE_PREFS]?.lastRoute) {
        state.lastGuideRoute = sanitizeGuideRoute(gStored[STORAGE_KEYS.GUIDE_PREFS].lastRoute);
      }
      if (res.autoLineupPrefs && typeof res.autoLineupPrefs === "object") {
        state.autoLineupPrefs = normalizeAutoLineupPrefs(res.autoLineupPrefs);
      } else if (gStored[STORAGE_KEYS.AUTO_LINEUP] && typeof gStored[STORAGE_KEYS.AUTO_LINEUP] === "object") {
        state.autoLineupPrefs = normalizeAutoLineupPrefs(gStored[STORAGE_KEYS.AUTO_LINEUP]);
      } else {
        const alRes = await sendRuntimeMessage({ type: "PCG_GET_AUTO_LINEUP_PREFS" });
        if (alRes && alRes.ok && alRes.prefs) {
          state.autoLineupPrefs = normalizeAutoLineupPrefs(alRes.prefs);
        }
      }
      if (res.qolPrefs && typeof res.qolPrefs === "object") {
        state.qolPrefs = normalizeQolPrefs(res.qolPrefs);
      } else if (gStored[STORAGE_KEYS.QOL_PREFS] && typeof gStored[STORAGE_KEYS.QOL_PREFS] === "object") {
        state.qolPrefs = normalizeQolPrefs(gStored[STORAGE_KEYS.QOL_PREFS]);
      } else {
        await loadQolPrefs();
      }
      renderAll();
      await refreshAddonRuntime();
      if (state.activeTab === "tools") {
        await refreshBackups();
      }
    }
  }

  async function reloadGameTabAndReconnect() {
    if (!hasExtensionRuntime()) return { ok: false };
    const res = await sendRuntimeMessage({ type: "PCG_RELOAD_GAME_TAB", payload: { focus: false } });
    if (res && res.ok) {
      showToast("正在刷新游戏标签页，约 3 秒后自动重连…");
      setTimeout(async () => {
        await sendRuntimeMessage({ type: "PCG_PULL_SAVE_NOW" });
        await refreshStateFromBackground({ skipAutoPull: true });
      }, 3000);
    } else {
      showToast((res && res.error) || "未检测到打开的 Poke'Catch 游戏标签页");
    }
    return res;
  }

  async function pullSaveFromGameTab() {
    if (!hasExtensionRuntime()) {
      showToast("本地预览模式请使用下方 JSON 导入");
      return { ok: false, offline: true };
    }
    const res = await sendRuntimeMessage({ type: "PCG_PULL_SAVE_NOW" });
    await refreshStateFromBackground();
    if (res && res.ok) {
      if (res.offline || (res.cached && !res.fresh)) {
        showToast("未检测到活跃游戏页，已加载最近缓存存档");
      } else {
        showToast("已从游戏页拉取最新存档");
      }
    } else {
      showToast((res && res.error) || "未检测到打开的 Poke'Catch 游戏标签页");
    }
    return res;
  }

  async function importJsonText(text, fileName, opts) {
    const stayOnTab = Boolean(opts && opts.stayOnTab);
    const trimmed = String(text || "").trim();
    if (!trimmed) {
      showToast("请先选择文件或粘贴 JSON 存档内容");
      return { ok: false, error: "Empty JSON" };
    }
    if (!hasExtensionRuntime()) {
      const Overlay = global.MegaDexOverlay;
      const unpacked = Overlay ? Overlay.unpackSave(trimmed) : null;
      if (!unpacked) {
        showToast("无法解析该存档 JSON，请检查格式（支持原始 JSON 与 fmt:2 压缩格式）");
        return { ok: false, error: "Invalid save JSON" };
      }
      const nowMs = isValidNum(state.nowOverride) ? Number(state.nowOverride) : Date.now();
      const fname = fileName || "manual-save.json";
      state.live = {
        saveRaw: trimmed,
        clockRaw: null,
        url: "manual://import",
        origin: "manual",
        host: fname,
        source: "manual",
        fileName: fname,
        syncedAt: nowMs,
        who: deriveLocalWhoKey(unpacked, fname),
        saveSerial: unpacked.lastTick ?? nowMs
      };
      persistLocalPreviewState();
      renderAll();
      showToast("存档导入成功");
      if (!stayOnTab) switchTab("priority");
      return { ok: true, who: state.live.who };
    }
    const res = await sendRuntimeMessage({
      type: "PCG_IMPORT_MANUAL",
      payload: {
        saveRaw: trimmed,
        fileName: fileName || "manual-save.json",
        syncedAt: Date.now()
      }
    });
    if (res && res.ok) {
      await refreshStateFromBackground();
      showToast("存档导入成功");
      if (!stayOnTab) switchTab("priority");
      return res;
    }
    showToast((res && res.error) || "存档导入失败，请确认 JSON 格式正确");
    return res || { ok: false };
  }

  async function saveAlertPrefs() {
    if (!hasExtensionRuntime()) {
      renderActiveTab();
      return { ok: true, local: true };
    }
    const patch = {};
    patch[STORAGE_KEYS.ALERT_PREFS] = state.alertPrefs;
    await setChromeStorage(patch);
    await sendRuntimeMessage({ type: "PCG_EVALUATE_NOW" });
    await refreshStateFromBackground();
    return { ok: true };
  }

  async function saveAutoLineupPrefs(nextPrefs) {
    const normalized = normalizeAutoLineupPrefs(nextPrefs !== undefined ? nextPrefs : state.autoLineupPrefs);
    state.autoLineupPrefs = normalized;

    if (!hasExtensionRuntime()) {
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(LOCAL_PREVIEW_KEYS.AUTO_LINEUP, JSON.stringify(normalized));
        }
      } catch (err) {
        // Ignore storage quota/sandbox errors in local preview
      }
      renderActiveTab();
      return { ok: true, local: true, prefs: normalized };
    }

    renderActiveTab();
    const res = await sendRuntimeMessage({
      type: "PCG_SET_AUTO_LINEUP_PREFS",
      prefs: normalized
    });
    if (res && res.ok && res.prefs && typeof res.prefs === "object") {
      state.autoLineupPrefs = normalizeAutoLineupPrefs(res.prefs);
    } else {
      await setChromeStorage({ [STORAGE_KEYS.AUTO_LINEUP]: state.autoLineupPrefs });
    }
    renderActiveTab();
    return { ok: true, prefs: state.autoLineupPrefs };
  }

  async function setAutoLineupMaster(enabled) {
    const next = normalizeAutoLineupPrefs(state.autoLineupPrefs);
    next.enabled = Boolean(enabled);
    const res = await saveAutoLineupPrefs(next);
    showToast(next.enabled ? "已开启开战自动选队上阵（绝不自动开打）" : "已切换为仅按钮手动触发");
    return res;
  }

  async function setAutoLineupMode(modeKey, enabled) {
    if (!AUTO_LINEUP_MODE_KEYS.includes(modeKey)) {
      return { ok: false, error: `Unsupported auto-lineup mode: ${String(modeKey)}` };
    }
    const next = normalizeAutoLineupPrefs(state.autoLineupPrefs);
    next.modes[modeKey] = Boolean(enabled);
    return await saveAutoLineupPrefs(next);
  }

  async function clearSave() {
    if (!hasExtensionRuntime()) {
      state.live = null;
      state.save = null;
      state.plan = null;
      state.alertState = null;
      persistLocalPreviewState();
      renderAll();
      showToast("已清除本地缓存存档");
      return { ok: true, local: true };
    }
    await sendRuntimeMessage({ type: "PCG_CLEAR_SAVE" });
    await refreshStateFromBackground();
    showToast("已清除本地缓存存档");
    return { ok: true };
  }

  async function evaluateAlertsNow() {
    if (!hasExtensionRuntime()) {
      recomputePlan();
      const Watcher = global.MegaDexWatcher;
      if (!state.plan || !Watcher) {
        renderActiveTab();
        showToast("当前暂无存档，无法检测事件");
        return { ok: true, local: true, alerts: [] };
      }
      const prevState = Watcher.createState(state.alertState);
      const watchRes = Watcher.collectAlerts(state.plan, prevState, { now: state.plan.now });
      const ignoredSet = new Set(normalizeUserPrefs(state.userPrefs).ignoredTargets);
      const activeAlerts = watchRes.alerts.filter((a) => !isLocalAlertIgnored(a, ignoredSet));
      state.alertState = Object.assign({}, watchRes.nextState, {
        lastCheckedAt: state.now,
        lastReason: "manual_check"
      });
      renderActiveTab();
      showToast(`检测完成：发现 ${activeAlerts.length} 条活跃事件`);
      return { ok: true, local: true, alerts: activeAlerts };
    }
    const res = await sendRuntimeMessage({ type: "PCG_EVALUATE_NOW" });
    await refreshStateFromBackground();
    const count = res && Array.isArray(res.alerts) ? res.alerts.length : 0;
    showToast(`检测完成：发现 ${count} 条活跃事件`);
    return res;
  }

  async function resetAlertsNow() {
    if (!hasExtensionRuntime()) {
      const Watcher = global.MegaDexWatcher;
      state.alertState = Watcher ? Watcher.createState() : { firedMap: {} };
      renderActiveTab();
      showToast("已重置本档案去重记录");
      return { ok: true, local: true };
    }
    await sendRuntimeMessage({ type: "PCG_RESET_ALERTS" });
    await refreshStateFromBackground();
    showToast("已重置本档案去重记录");
    return { ok: true };
  }

  async function saveHudEnabled(enabled) {
    state.hudEnabled = Boolean(enabled);
    const patch = {};
    patch[STORAGE_KEYS.HUD_ENABLED] = state.hudEnabled;
    await setChromeStorage(patch);
    renderActiveTab();
    showToast(state.hudEnabled ? "已开启游戏内悬浮迷你条" : "已关闭游戏内悬浮迷你条");
  }

  async function saveManualWeather(weather) {
    state.manualContext = Object.assign({}, state.manualContext, { weather: weather || "" });
    const patch = {};
    patch[STORAGE_KEYS.MANUAL_CONTEXT] = state.manualContext;
    await setChromeStorage(patch);
    renderAll();
    sendRuntimeMessage({ type: "PCG_EVALUATE_NOW" });
  }

  let userPrefsWriteChain = Promise.resolve();
  let userPrefsPendingWrites = 0;
  let lastLocalUserPrefsTs = 0;

  async function persistUserPrefs() {
    const snap = normalizeUserPrefs(state.userPrefs);
    state.userPrefs = snap;
    const who = (state.live && state.live.who) || "default";
    const ts = Math.max(Date.now(), lastLocalUserPrefsTs + 1);
    lastLocalUserPrefsTs = ts;
    const payloadPrefs = Object.assign({}, snap, { updatedAt: ts });
    if (hasExtensionRuntime()) {
      renderAll();
      userPrefsPendingWrites++;
      const op = userPrefsWriteChain.then(async () => {
        try {
          const patch = {};
          patch[prefsStorageKey(who)] = payloadPrefs;
          await setChromeStorage(patch);
          await sendRuntimeMessage({
            type: "PCG_SET_USER_PREFS",
            payload: { who, prefs: payloadPrefs, updatedAt: ts }
          });
        } finally {
          userPrefsPendingWrites = Math.max(0, userPrefsPendingWrites - 1);
        }
      });
      userPrefsWriteChain = op.catch(() => {});
      await op;
    } else {
      persistLocalPreviewState();
      renderAll();
    }
  }

  async function togglePinTarget(targetKey, taskId) {
    const key = String(targetKey || "").trim();
    if (!key) return;
    const prefs = normalizeUserPrefs(state.userPrefs);
    const task = taskId && state.plan ? (state.plan.tasks || []).find((t) => t.id === taskId) : null;
    const isCurrentlyPinned = prefs.pinnedTargets.includes(key) || Boolean(task && task.pinned);
    const wasRunning = isPinnedQueueRunning(state.addonRuntime);

    if (isCurrentlyPinned) {
      const toRemove = new Set([key]);
      if (task && !prefs.pinnedTargets.includes(key)) {
        for (const mk of collectTaskMatchedKeys(task, prefs.pinnedTargets)) toRemove.add(mk);
      }
      prefs.pinnedTargets = prefs.pinnedTargets.filter((k) => !toRemove.has(k));
      state.userPrefs = prefs;
      await persistUserPrefs();
      if (wasRunning) {
        if (prefs.pinnedTargets.length === 0) {
          await stopPinnedQueue("置顶队列已清空，自动停止刷取");
          showToast("已移出最后一个置顶目标，已自动停止刷取");
        } else {
          await syncPinnedTargetsToEngine();
          showToast("已移出置顶队列（运行中队列已同步更新）");
        }
      } else {
        showToast("已移出置顶队列");
      }
    } else {
      prefs.ignoredTargets = prefs.ignoredTargets.filter((k) => k !== key);
      if (!prefs.pinnedTargets.includes(key)) prefs.pinnedTargets.push(key);
      state.userPrefs = prefs;
      await persistUserPrefs();
      if (wasRunning) {
        await syncPinnedTargetsToEngine();
        showToast("已加入置顶队列（已实时同步至运行中队列）");
      } else {
        showToast("已加入置顶队列（点上方「按队列开刷」开始按序刷取）");
      }
    }
  }

  async function toggleIgnoreTarget(targetKey, taskId) {
    const key = String(targetKey || "").trim();
    if (!key) return;
    const prefs = normalizeUserPrefs(state.userPrefs);
    const task = taskId && state.plan ? (state.plan.tasks || []).find((t) => t.id === taskId) : null;
    const isCurrentlyIgnored = prefs.ignoredTargets.includes(key) || Boolean(task && task.ignored);
    const wasRunning = isPinnedQueueRunning(state.addonRuntime);

    if (isCurrentlyIgnored) {
      const toRemove = new Set([key]);
      if (task && !prefs.ignoredTargets.includes(key)) {
        for (const mk of collectTaskMatchedKeys(task, prefs.ignoredTargets)) toRemove.add(mk);
      }
      prefs.ignoredTargets = prefs.ignoredTargets.filter((k) => !toRemove.has(k));
      state.userPrefs = prefs;
      await persistUserPrefs();
      if (wasRunning) await syncPinnedTargetsToEngine();
      showToast("已恢复该目标");
    } else {
      prefs.pinnedTargets = prefs.pinnedTargets.filter((k) => k !== key);
      if (!prefs.ignoredTargets.includes(key)) prefs.ignoredTargets.push(key);
      state.userPrefs = prefs;
      await persistUserPrefs();
      if (wasRunning) {
        if (prefs.pinnedTargets.length === 0) {
          await stopPinnedQueue("置顶队列已清空，自动停止刷取");
          showToast("已忽略该目标并自动停止空队列刷取");
        } else {
          await syncPinnedTargetsToEngine();
          showToast("已忽略该目标（运行中队列已同步更新）");
        }
      } else {
        showToast("已忽略该目标");
      }
    }
  }

  async function reorderPriorityTaskCards(srcKey, targetKey) {
    const sKey = String(srcKey || "").trim();
    const tKey = String(targetKey || "").trim();
    if (!sKey || !tKey || sKey === tKey || !state.plan || !Array.isArray(state.plan.tasks)) return;

    const rawTierTasks = state.priorityTier === "ALL"
      ? state.plan.tasks
      : (state.plan.byTier?.[state.priorityTier] || state.plan.tasks.filter((t) => t.tier === state.priorityTier));
    const visibleNonIgnored = sortPriorityTasksForDisplay(rawTierTasks.filter((t) => !t.ignored));

    const orderedKeys = [];
    const seen = new Set();
    const keyToTask = new Map();
    for (const t of visibleNonIgnored) {
      const k = getTaskPrefTarget(t);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      orderedKeys.push(k);
      keyToTask.set(k, t);
    }

    const fromIdx = orderedKeys.indexOf(sKey);
    const toIdx = orderedKeys.indexOf(tKey);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

    const moved = orderedKeys.splice(fromIdx, 1)[0];
    orderedKeys.splice(toIdx, 0, moved);

    const prefs = normalizeUserPrefs(state.userPrefs);
    // Find last pinned card index in the newly ordered visible list so all preceding cards hold exact order
    let lastPinnedIdx = toIdx;
    for (let i = 0; i < orderedKeys.length; i++) {
      const k = orderedKeys[i];
      const task = keyToTask.get(k);
      if (prefs.pinnedTargets.includes(k) || Boolean(task && task.pinned)) {
        if (i > lastPinnedIdx) lastPinnedIdx = i;
      }
    }

    const visiblePinnedPrefix = orderedKeys.slice(0, lastPinnedIdx + 1);
    const visibleSet = new Set(orderedKeys);
    // Preserve pinned targets belonging to other hidden tiers at the end
    const otherTierPins = prefs.pinnedTargets.filter((k) => !visibleSet.has(k));
    const nextPinned = Array.from(new Set(visiblePinnedPrefix.concat(otherTierPins)));
    const nextPinnedSet = new Set(nextPinned);

    const wasRunning = isPinnedQueueRunning(state.addonRuntime);
    prefs.pinnedTargets = nextPinned;
    prefs.ignoredTargets = prefs.ignoredTargets.filter((k) => !nextPinnedSet.has(k));
    state.userPrefs = prefs;
    await persistUserPrefs();
    if (wasRunning) {
      await syncPinnedTargetsToEngine();
      showToast(`已调整至第 #${toIdx + 1} 优先（运行中队列已同步更新）`);
    } else {
      showToast(`已调整至第 #${toIdx + 1} 优先（点上方「按队列开刷」按序刷取）`);
    }
  }

  async function resetTaskPinsOnly() {
    const wasRunning = isPinnedQueueRunning(state.addonRuntime);
    const prefs = normalizeUserPrefs(state.userPrefs);
    prefs.pinnedTargets = [];
    state.userPrefs = prefs;
    await persistUserPrefs();
    if (wasRunning) {
      await stopPinnedQueue("置顶队列已清空，自动停止刷取");
      showToast("已清空置顶队列并停止刷取");
    } else {
      showToast("已清空置顶队列");
    }
  }

  async function moveActionOrder(catKey, direction) {
    const key = String(catKey || "").trim();
    if (!ACTION_CATEGORY_SET.has(key)) return;
    const prefs = normalizeUserPrefs(state.userPrefs);
    const order = normalizeActionOrder(prefs.actionOrder);
    const idx = order.indexOf(key);
    if (idx < 0) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= order.length) return;
    const next = order.slice();
    const moved = next.splice(idx, 1)[0];
    next.splice(targetIdx, 0, moved);
    prefs.actionOrder = next;
    state.userPrefs = prefs;
    await persistUserPrefs();
    const meta = GLOBAL_ACTION_CATEGORIES.find((c) => c.key === key);
    showToast(`已将「${meta ? meta.label : key}」移至第 #${targetIdx + 1} 顺位`);
  }

  async function toggleActionCategory(catKey, enabled) {
    const key = String(catKey || "").trim();
    if (!ACTION_CATEGORY_SET.has(key)) return;
    const prefs = normalizeUserPrefs(state.userPrefs);
    const disabledSet = new Set(prefs.disabledActions || []);
    if (enabled) disabledSet.delete(key);
    else disabledSet.add(key);
    prefs.disabledActions = Array.from(disabledSet);
    state.userPrefs = prefs;
    await persistUserPrefs();
    const meta = GLOBAL_ACTION_CATEGORIES.find((c) => c.key === key);
    showToast(`已${enabled ? "启用" : "停用"}「${meta ? meta.label : key}」`);
  }

  async function resetActionOrder() {
    const prefs = normalizeUserPrefs(state.userPrefs);
    prefs.actionOrder = DEFAULT_ACTION_ORDER.slice();
    prefs.disabledActions = [];
    state.userPrefs = prefs;
    await persistUserPrefs();
    showToast("已恢复全局行动大类默认顺位");
  }

  function computeReorderedPinnedTargets(list, srcKey, targetKey, position) {
    const arr = Array.isArray(list) ? list.slice() : [];
    const sKey = String(srcKey || "").trim();
    const tKey = String(targetKey || "").trim();
    if (!sKey || !tKey || sKey === tKey) {
      return { changed: false, list: arr, fromIndex: -1, toIndex: -1 };
    }
    const fromIndex = arr.indexOf(sKey);
    const origTargetIndex = arr.indexOf(tKey);
    if (fromIndex < 0 || origTargetIndex < 0) {
      return { changed: false, list: arr, fromIndex, toIndex: -1 };
    }

    const pos = (position === "before" || position === "after")
      ? position
      : (fromIndex < origTargetIndex ? "after" : "before");

    const next = arr.slice();
    const moved = next.splice(fromIndex, 1)[0];
    const targetIdxAfterRemove = next.indexOf(tKey);
    if (targetIdxAfterRemove < 0) {
      return { changed: false, list: arr, fromIndex, toIndex: -1 };
    }
    const insertIdx = pos === "after" ? targetIdxAfterRemove + 1 : targetIdxAfterRemove;
    next.splice(insertIdx, 0, moved);

    if (insertIdx === fromIndex) {
      return { changed: false, list: arr, fromIndex, toIndex: insertIdx };
    }
    return { changed: true, list: next, fromIndex, toIndex: insertIdx };
  }

  async function reorderPinnedTarget(srcKey, targetKey, position) {
    const prefs = normalizeUserPrefs(state.userPrefs);
    const res = computeReorderedPinnedTargets(prefs.pinnedTargets, srcKey, targetKey, position);
    if (!res.changed) return false;
    const wasRunning = isPinnedQueueRunning(state.addonRuntime);
    prefs.pinnedTargets = res.list;
    state.userPrefs = prefs;
    await persistUserPrefs();
    if (wasRunning) {
      await syncPinnedTargetsToEngine();
      showToast(`已拖动调整置顶顺位至 #${res.toIndex + 1}（运行中队列已实时切换）`);
    } else {
      showToast(`已拖动调整置顶顺位至 #${res.toIndex + 1}（点上方「按队列开刷」按新顺序刷取）`);
    }
    return true;
  }

  async function movePinnedTarget(targetKey, direction) {
    const key = String(targetKey || "").trim();
    if (!key) return;
    const prefs = normalizeUserPrefs(state.userPrefs);
    const list = prefs.pinnedTargets.slice();
    const idx = list.indexOf(key);
    if (idx < 0) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const moved = list.splice(idx, 1)[0];
    list.splice(targetIdx, 0, moved);
    const wasRunning = isPinnedQueueRunning(state.addonRuntime);
    prefs.pinnedTargets = list;
    state.userPrefs = prefs;
    await persistUserPrefs();
    if (wasRunning) {
      await syncPinnedTargetsToEngine();
      showToast(`已调整置顶顺位至 #${targetIdx + 1}（运行中队列已实时切换）`);
    } else {
      showToast(`已调整置顶顺位至 #${targetIdx + 1}（点上方「按队列开刷」按新顺序刷取）`);
    }
  }

  async function clearUserPrefs() {
    const wasRunning = isPinnedQueueRunning(state.addonRuntime);
    const prefs = normalizeUserPrefs(state.userPrefs);
    state.userPrefs = normalizeUserPrefs({
      pinnedTargets: [],
      ignoredTargets: [],
      actionOrder: prefs.actionOrder,
      disabledActions: prefs.disabledActions
    });
    state.showIgnored = false;
    await persistUserPrefs();
    if (wasRunning) {
      await stopPinnedQueue("置顶队列已清空，自动停止刷取");
      showToast("已清空所有置顶与忽略设置并停止刷取");
    } else {
      showToast("已清空所有置顶与忽略设置");
    }
  }

  async function copyTextToClipboard(text) {
    if (!text) return false;
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        // Fallback below
      }
    }
    if (typeof document !== "undefined" && document.body && typeof document.createElement === "function") {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "readonly");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        const ok = typeof document.execCommand === "function" ? document.execCommand("copy") : false;
        document.body.removeChild(ta);
        return Boolean(ok);
      } catch (err) {
        return false;
      }
    }
    return false;
  }

  function bindEvents() {
    const handleChromeNavClick = async (ev) => {
      const tabBtn = ev.target.closest("[data-tab]");
      if (tabBtn) {
        switchTab(tabBtn.getAttribute("data-tab"));
        return;
      }
      const actEl = ev.target.closest("[data-action]");
      if (!actEl) return;
      const action = actEl.getAttribute("data-action");
      if (action === "open-guide-tab") {
        await openGuideTab(state.lastGuideRoute);
      } else if (action === "goto-autofarm" || action === "goto-addon-control") {
        switchTab("autofarm");
        await refreshAddonRuntime();
      } else if (action === "goto-priority") {
        switchTab("priority");
      } else if (action === "cycle-dex-theme") {
        const curResolved = resolveDexTheme(state.dexUi);
        const nextTheme = curResolved === "nuit" ? "jour" : "nuit";
        await saveDexUiPrefs(Object.assign({}, state.dexUi, { theme: nextTheme }));
        showToast(nextTheme === "nuit" ? "已切换至夜间紫壳模式" : "已切换至日间红壳模式");
      }
    };

    const header = document.querySelector(".top-header");
    if (header) {
      header.addEventListener("click", handleChromeNavClick);
    }
    const rail = document.getElementById("cockpitRail");
    if (rail && rail !== header) {
      rail.addEventListener("click", handleChromeNavClick);
      // A shorter window can move the current tab below the rail's fold.
      if (typeof global.ResizeObserver === "function") {
        new global.ResizeObserver(() => {
          if (rail.scrollHeight <= rail.clientHeight) return;
          const current = rail.querySelector("button:focus-visible") || rail.querySelector("[aria-current]");
          current?.scrollIntoView({ block: "nearest", inline: "nearest" });
        }).observe(rail);
      }
    }
    const appbar = document.getElementById("pdAppbar");
    if (appbar) {
      appbar.addEventListener("click", handleChromeNavClick);
    }
    const homeBar = document.getElementById("pdHomeBar");
    if (homeBar) {
      homeBar.addEventListener("click", handleChromeNavClick);
    }

    const weatherSelect = document.getElementById("weatherSelect");
    if (weatherSelect) {
      weatherSelect.addEventListener("change", () => {
        saveManualWeather(weatherSelect.value);
      });
    }

    // Predict viewer iframe load + postMessage bridge
    const predictFrame = document.getElementById("predictViewerFrame");
    if (predictFrame) {
      predictFrame.addEventListener("load", () => {
        postThemeToPredictViewer();
        syncPredictViewerSave({ force: true });
      });
    }
    if (typeof global.addEventListener === "function") {
      global.addEventListener("message", async (ev) => {
        const frame = document.getElementById("predictViewerFrame");
        if (!frame || !frame.contentWindow || ev.source !== frame.contentWindow) return;
        const ownOrigin = global.location && global.location.origin;
        if (ownOrigin && ownOrigin !== "null" && ev.origin !== ownOrigin) return;
        const msg = ev.data;
        if (!msg || typeof msg !== "object") return;
        if (msg.type === "pokecatch-viewer-ready") {
          postThemeToPredictViewer();
          syncPredictViewerSave({ force: true });
        } else if (msg.type === "pokecatch-viewer-action") {
          if (msg.action === "sync") {
            await pullSaveFromGameTab();
            syncPredictViewerSave({ force: true });
          } else if (msg.action === "overview") {
            switchTab("priority");
          }
        } else if (msg.type === "pokecatch-viewer-save-import" && msg.raw) {
          const rawStr = typeof msg.raw === "string" ? msg.raw : JSON.stringify(msg.raw);
          await importJsonText(rawStr, msg.fileName || "viewer-import.json", { stayOnTab: true });
          syncPredictViewerSave({ force: true });
        }
      });
    }

    // Main Cockpit panel delegated events
    const main = document.getElementById("cockpitMain");
    if (main) {
      // MV3-CSP-safe delegated sprite & item icon fallback (zero inline onerror)
      main.addEventListener("error", (ev) => {
        const img = ev.target;
        if (!img || img.tagName !== "IMG") return;
        const wrap = img.closest(".mon-av");
        if (wrap) {
          const mid = Number(img.getAttribute("data-mon-id") || 0);
          const wasShiny = img.getAttribute("data-mon-shiny") === "1";
          if (wasShiny && mid > 0 && img.getAttribute("data-fb-tried") !== "1") {
            img.setAttribute("data-fb-tried", "1");
            img.setAttribute("data-mon-shiny", "0");
            wrap.classList.remove("is-shiny");
            img.src = resolveMonSpriteUrl(mid, false, state);
          } else {
            wrap.classList.add("mon-av-fb");
            wrap.textContent = mid > 0 ? `#${mid}` : "?";
          }
          return;
        }
        if (img.closest(".snack-icon-box")) {
          img.hidden = true;
        }
      }, true);
      let suppressNextPinClickUntil = 0;
      let lastPinPointerDownInteractive = false;

      main.addEventListener("click", async (ev) => {
        lastPinPointerDownInteractive = false;
        if (suppressNextPinClickUntil && Date.now() < suppressNextPinClickUntil) {
          suppressNextPinClickUntil = 0;
          if (
            ev.target &&
            typeof ev.target.closest === "function" &&
            ev.target.closest(".pc-pin-row") &&
            !ev.target.closest("button, a, input, select, textarea, .pc-pin-controls")
          ) {
            ev.preventDefault();
            ev.stopPropagation();
            return;
          }
        }
        const el = ev.target.closest(
          "[data-autofarm-sub], [data-up-tab], [data-up-filter], [data-up-role], [data-up-add], [data-up-move], [data-up-remove], [data-action-order-move], [data-pin-move], [data-priority-pool], [data-priority-mega-filter], [data-mega-variant-filter], [data-mega-quick-search], [data-predict-view], [data-predict-open], [data-dex-theme], [data-dex-wall], [data-backup-copy], [data-backup-delete], [data-guide-route], [data-addon-mode], [data-pin-target], [data-ignore-target], [data-priority-tier], [data-mega-filter], [data-dex-sub], [data-dex-region], [data-goto-dex], [data-action]"
        );
        if (!el) return;

        if (el.hasAttribute("data-autofarm-sub")) {
          const nextSub = el.getAttribute("data-autofarm-sub") || "pinned";
          state.autofarmSubTab = ["pinned", "snacks", "autoup", "ugauto"].includes(nextSub) ? nextSub : "pinned";
          if (state.activeTab !== "autofarm") switchTab("autofarm");
          else {
            renderActiveTab();
            if (state.autofarmSubTab !== "pinned" && hasExtensionRuntime()) refreshPilotConfig(true);
          }
          return;
        }
        if (el.hasAttribute("data-up-tab")) {
          state.upPickerTab = el.getAttribute("data-up-tab") === "upLeads" ? "upLeads" : "upList";
          state.upPickerLimit = 24;
          state._resetUpPickerScroll = true;
          renderActiveTab();
          return;
        }
        if (el.hasAttribute("data-up-filter")) {
          state.upPickerFilter = el.getAttribute("data-up-filter") || "train";
          state.upPickerLimit = 24;
          state._resetUpPickerScroll = true;
          renderActiveTab();
          return;
        }
        if (el.hasAttribute("data-up-role")) {
          const key = el.getAttribute("data-up-role");
          const uid = String(el.getAttribute("data-uid") || "");
          const cfg = state.pilotConfig?.cfg;
          if (!cfg || !uid || !["upList", "upLeads"].includes(key)) return;
          const upList = (cfg.upList || []).slice();
          const upLeads = (cfg.upLeads || []).slice();
          const inList = upList.some((x) => String(x.uid) === uid);
          const inLeads = upLeads.includes(uid);
          const patch = {};
          if (key === "upLeads") {
            if (inLeads) patch.upLeads = upLeads.filter((u) => u !== uid);
            else {
              patch.upLeads = [...upLeads, uid].slice(0, 2);
              if (inList) patch.upList = upList.filter((x) => String(x.uid) !== uid);
            }
          } else {
            if (inList) patch.upList = upList.filter((x) => String(x.uid) !== uid);
            else {
              patch.upList = [...upList, { uid, goal: Number(cfg.upGoal || 100) }];
              if (inLeads) patch.upLeads = upLeads.filter((u) => u !== uid);
            }
          }
          await savePilotConfigPatch(patch);
          return;
        }
        if (el.hasAttribute("data-up-add")) {
          const key = el.getAttribute("data-up-add");
          const uid = String(el.getAttribute("data-uid") || "");
          const cfg = state.pilotConfig?.cfg;
          if (!cfg || !uid) return;
          const anchorOpts = { anchorSelector: "#autoUpPickerCard", scrollBottomSelector: ".up-queue-list" };
          if (key === "upLeads") {
            const leads = (cfg.upLeads || []).slice();
            if (!leads.includes(uid) && leads.length < 2) {
              leads.push(uid);
              await savePilotConfigPatch({ upLeads: leads }, Object.assign({ toast: `已设为带练主力（${leads.length}/2）` }, anchorOpts));
            }
          } else {
            const list = (cfg.upList || []).slice();
            if (!list.some((x) => String(x.uid) === uid)) {
              list.push({ uid, goal: Number(cfg.upGoal || 100) });
              await savePilotConfigPatch({ upList: list }, Object.assign({ toast: `已加入练级队列（共 ${list.length} 只）` }, anchorOpts));
            }
          }
          return;
        }
        if (el.hasAttribute("data-up-move")) {
          const dir = Number(el.getAttribute("data-up-move") || 0);
          const key = el.getAttribute("data-up-key");
          const uid = String(el.getAttribute("data-uid") || "");
          const cfg = state.pilotConfig?.cfg;
          if (!cfg || !uid || !["upList", "upLeads"].includes(key)) return;
          const arr = (cfg[key] || []).slice();
          const i = arr.findIndex((x) => String(x?.uid ?? x) === uid);
          const j = i + dir;
          if (i >= 0 && j >= 0 && j < arr.length) {
            [arr[i], arr[j]] = [arr[j], arr[i]];
            await savePilotConfigPatch({ [key]: arr });
          }
          return;
        }
        if (el.hasAttribute("data-up-remove")) {
          const key = el.getAttribute("data-up-remove");
          const uid = String(el.getAttribute("data-uid") || "");
          const cfg = state.pilotConfig?.cfg;
          if (!cfg || !uid || !["upList", "upLeads"].includes(key)) return;
          const arr = (cfg[key] || []).filter((x) => String(x?.uid ?? x) !== uid);
          await savePilotConfigPatch({ [key]: arr });
          return;
        }

        if (el.hasAttribute("data-action-order-move")) {
          ev.preventDefault();
          await moveActionOrder(el.getAttribute("data-action-order-key"), el.getAttribute("data-action-order-move"));
          return;
        }
        if (el.hasAttribute("data-pin-move")) {
          ev.preventDefault();
          await movePinnedTarget(el.getAttribute("data-pin-key"), el.getAttribute("data-pin-move"));
          return;
        }
        if (el.hasAttribute("data-priority-pool")) {
          state.priorityPoolTab = el.getAttribute("data-priority-pool") || "megas";
          renderActiveTab();
          return;
        }
        if (el.hasAttribute("data-priority-mega-filter")) {
          state.priorityMegaFilter = el.getAttribute("data-priority-mega-filter") || "all";
          renderActiveTab();
          return;
        }

        if (el.hasAttribute("data-predict-view")) {
          selectPredictViewer(el.getAttribute("data-predict-view"));
          return;
        }
        if (el.hasAttribute("data-predict-open")) {
          openPredictView(el.getAttribute("data-predict-open"));
          return;
        }

        if (el.hasAttribute("data-backup-copy")) {
          await copyBackupSlot(el.getAttribute("data-backup-copy"));
          return;
        }
        if (el.hasAttribute("data-backup-delete")) {
          await deleteBackupSlot(el.getAttribute("data-backup-delete"));
          return;
        }

        if (el.hasAttribute("data-dex-theme")) {
          await saveDexUiPrefs(Object.assign({}, state.dexUi, { theme: el.getAttribute("data-dex-theme") }));
          return;
        }
        if (el.hasAttribute("data-dex-wall")) {
          await saveDexUiPrefs(Object.assign({}, state.dexUi, { wall: el.getAttribute("data-dex-wall") }));
          return;
        }

        if (el.hasAttribute("data-guide-route")) {
          await openGuideTab(el.getAttribute("data-guide-route"));
          return;
        }
        if (el.hasAttribute("data-addon-mode")) {
          await requestSetAddonMode(el.getAttribute("data-addon-mode"), false);
          return;
        }
        if (el.hasAttribute("data-pin-target")) {
          if (typeof el.closest === "function" && el.closest("#prioritySection3")) {
            state._pendingAnchorSelector = "#prioritySection3";
            state._pendingScrollBottomSelector = ".pc-pin-list";
          }
          await togglePinTarget(el.getAttribute("data-pin-target"), el.getAttribute("data-task-id"));
          return;
        }
        if (el.hasAttribute("data-ignore-target")) {
          await toggleIgnoreTarget(el.getAttribute("data-ignore-target"), el.getAttribute("data-task-id"));
          return;
        }
        if (el.hasAttribute("data-priority-tier")) {
          state.priorityTier = el.getAttribute("data-priority-tier");
          renderActiveTab();
          return;
        }
        if (el.hasAttribute("data-mega-filter")) {
          state.megaFilter = el.getAttribute("data-mega-filter");
          renderActiveTab();
          return;
        }
        if (el.hasAttribute("data-mega-variant-filter")) {
          state.megaVariantFilter = el.getAttribute("data-mega-variant-filter");
          renderActiveTab();
          return;
        }
        if (el.hasAttribute("data-mega-quick-search")) {
          const nextQ = el.getAttribute("data-mega-quick-search") || "";
          state.megaFilter = "all";
          state.megaVariantFilter = "all";
          state.megaQuery = state.megaQuery === nextQ ? "" : nextQ;
          renderActiveTab();
          return;
        }
        if (el.hasAttribute("data-dex-sub")) {
          state.dexSubFilter = el.getAttribute("data-dex-sub");
          renderActiveTab();
          return;
        }
        if (el.hasAttribute("data-dex-region")) {
          const targetReg = el.getAttribute("data-dex-region");
          state.dexRegion = state.dexRegion === targetReg ? "" : targetReg;
          renderActiveTab();
          return;
        }
        if (el.hasAttribute("data-goto-dex")) {
          state.dexSubFilter = el.getAttribute("data-goto-dex");
          switchTab("dex");
          return;
        }

        const action = el.getAttribute("data-action");
        if (action === "open-guide-tab") {
          await openGuideTab(state.lastGuideRoute);
        } else if (action === "predict-sync-save") {
          await pullSaveFromGameTab();
          syncPredictViewerSave({ force: true });
        } else if (action === "toggle-quick-launch") {
          state.quickLaunchExpanded = !state.quickLaunchExpanded;
          renderActiveTab();
        } else if (action === "confirm-addon-assist") {
          await requestSetAddonMode("assist", true);
        } else if (action === "cancel-addon-assist") {
          state.pendingAssistConfirm = false;
          renderActiveTab();
        } else if (action === "refresh-addon-runtime") {
          await sendRuntimeMessage({ type: "PCG_PULL_SAVE_NOW" });
          await refreshStateFromBackground({ skipAutoPull: true });
          showToast(`当前状态：${getAddonStatusMeta(state.addonRuntime).label}`);
        } else if (action === "reload-game-tab") {
          await reloadGameTabAndReconnect();
        } else if (action === "pull-save-now") {
          await pullSaveFromGameTab();
        } else if (action === "addon-reset-breaker") {
          await callAddonActionRpc("resetBreaker", "已解除扩展熔断状态", "未检测到活跃游戏页，无法解除熔断");
        } else if (action === "addon-restore-snapshot") {
          await callAddonActionRpc("restoreSnapshot", "已提交还原原队与原章节请求", "未检测到活跃游戏页，无法还原快照");
        } else if (action === "addon-update-snapshot") {
          await callAddonActionRpc("updateSnapshot", "已将原队与章节快照更新为当前队伍", "未检测到活跃游戏页，无法更新快照");
        } else if (action === "addon-clear-snapshot") {
          await callAddonActionRpc("clearSnapshot", "已清除原队与章节快照", "未检测到活跃游戏页，无法清除快照");
        } else if (action === "up-update-backup") {
          const res = await sendAddonRpc("updateUpBackup", {});
          if (res && res.ok) {
            if (res.pilot || res.data) setPilotConfigState(res.pilot || res.data);
            renderHeader();
            renderActiveTab();
            showToast("已将练级原队快照更新为当前队伍与章节");
          } else {
            showToast((res && res.error) || "未检测到活跃游戏页，无法更新练级快照");
          }
        } else if (action === "up-clear-backup") {
          const res = await sendAddonRpc("clearUpBackup", {});
          if (res && res.ok) {
            if (res.pilot || res.data) setPilotConfigState(res.pilot || res.data);
            renderHeader();
            renderActiveTab();
            showToast("已清除练级原队快照");
          } else {
            showToast((res && res.error) || "未检测到活跃游戏页，无法清除练级快照");
          }
        } else if (action === "up-toggle-queue-collapse") {
          state.upQueueCollapsed = !state.upQueueCollapsed;
          renderActiveTab();
        } else if (action === "ug-auto-start") {
          const disabledSet = new Set(normalizeUserPrefs(state.userPrefs).disabledActions || []);
          if (disabledSet.has("underground")) {
            await toggleActionCategory("underground", true);
          }
          await savePilotConfigPatch(
            { take: true, send: true, capturePopup: true, gemPopup: true },
            { autoStart: true, toast: "已开启地下洞窟完全自动化（自动领取 + 计算 + 出发 + 自动确认祝贺弹窗）" }
          );
        } else if (action === "enable-pilot-notices") {
          await savePilotConfigPatch(
            { capturePopup: true, gemPopup: true },
            { toast: "已开启新捕获与超级石提示弹窗自动确认" }
          );
        } else if (action === "ug-auto-stop") {
          await savePilotConfigPatch({ take: false, send: false }, { toast: "已暂停地下洞窟自动领取与自动出发" });
        } else if (action === "enable-ug-order") {
          await toggleActionCategory("underground", true);
          await refreshPilotConfig(true);
        } else if (action === "pinned-queue-start") {
          await startPinnedQueue();
        } else if (action === "pinned-queue-stop") {
          await stopPinnedQueue("侧边栏手动停止");
        } else if (action === "addon-run-once") {
          await callAddonActionRpc("runOnceNow", "已触发立即检测一次", "未检测到活跃游戏页");
        } else if (action === "goto-priority") {
          switchTab("priority");
        } else if (action === "goto-import") {
          switchTab("settings");
        } else if (action === "goto-underground") {
          switchTab("underground");
        } else if (action === "goto-autofarm-snacks") {
          state.autofarmSubTab = "snacks";
          switchTab("autofarm");
        } else if (action === "goto-autofarm-autoup") {
          state.autofarmSubTab = "autoup";
          switchTab("autofarm");
        } else if (action === "goto-autofarm-ugauto") {
          state.autofarmSubTab = "ugauto";
          switchTab("autofarm");
        } else if (action === "refresh-pilot-config") {
          await refreshPilotConfig(false);
        } else if (action === "pilot-start") {
          await togglePilotRunning(true);
        } else if (action === "pilot-stop") {
          await togglePilotRunning(false);
        } else if (action === "enable-snacks-order") {
          await toggleActionCategory("snacks", true);
          await refreshPilotConfig(true);
        } else if (action === "snack-clear-fault") {
          await savePilotConfigPatch({}, { clearSnackFault: true, toast: "已清除树果异常标记，将重新尝试续吃" });
        } else if (action === "up-preview-run") {
          await runAutoUpPreview();
        } else if (action === "up-preview-cancel") {
          const res = await sendAddonRpc("cancelAutoUpPreview", {});
          if (res && (res.pilot || res.data)) setPilotConfigState(res.pilot || res.data);
          renderActiveTab();
        } else if (action === "up-sync-goal") {
          const cfg = state.pilotConfig?.cfg;
          if (cfg && Array.isArray(cfg.upList)) {
            const g = Math.max(1, Math.min(100, Math.floor(Number(cfg.upGoal) || 100)));
            await savePilotConfigPatch({ upList: cfg.upList.map((x) => ({ uid: String(x.uid), goal: g })) }, { toast: `已将全部 ${cfg.upList.length} 只目标等级同步为 Lv.${g}` });
          }
        } else if (action === "up-clean-done") {
          const pc = state.pilotConfig;
          if (pc && pc.cfg && Array.isArray(pc.cfg.upList)) {
            const byUid = new Map((pc.pcMons || []).map((m) => [m.uid, m]));
            const gDef = Number(pc.cfg.upGoal || 100);
            const next = pc.cfg.upList.filter((x) => {
              const m = byUid.get(String(x.uid));
              return !m || m.level < Number(x.goal || gDef);
            });
            const removed = pc.cfg.upList.length - next.length;
            await savePilotConfigPatch({ upList: next }, { toast: removed > 0 ? `已移出 ${removed} 只已达标精灵` : "暂无已达标精灵" });
          }
        } else if (action === "up-clear-tab") {
          const key = state.upPickerTab === "upLeads" ? "upLeads" : "upList";
          await savePilotConfigPatch({ [key]: [] }, { toast: key === "upLeads" ? "已清空带练主力" : "已清空练级队列" });
        } else if (action === "up-add-top5") {
          const pc = state.pilotConfig;
          if (pc && pc.cfg) {
            const top5 = filterAndSortUpPickerMons(pc, state).filter((x) => !x.reason).slice(0, 5);
            if (top5.length > 0) {
              const g = Number(pc.cfg.upGoal || 100);
              const next = [...(pc.cfg.upList || []), ...top5.map((x) => ({ uid: x.mon.uid, goal: g }))];
              await savePilotConfigPatch(
                { upList: next },
                {
                  toast: `已批量加入 ${top5.length} 只到练级队列`,
                  anchorSelector: "#autoUpPickerCard",
                  scrollBottomSelector: ".up-queue-list"
                }
              );
            }
          }
        } else if (action === "up-picker-more") {
          state.upPickerLimit = (Number(state.upPickerLimit) || 24) + 30;
          renderActiveTab();
        } else if (action === "up-toggle-restore") {
          const cur = Boolean(state.pilotConfig?.cfg?.upRestore);
          await savePilotConfigPatch({ upRestore: !cur }, { autoStart: !cur, toast: !cur ? "已安排还原原队与伙伴" : "已取消还原安排" });
        } else if (action === "up-add-single") {
          await addSingleMonToAutoUp(el.getAttribute("data-uid"), el.getAttribute("data-goal"));
        } else if (action === "dex-clear-query") {
          state.dexQuery = "";
          renderActiveTab();
        } else if (action === "dex-reset-filters") {
          state.dexRegion = "";
          state.dexQuery = "";
          state.dexSubFilter = "readyEvo";
          renderActiveTab();
          showToast("已重置地区与搜索筛选");
        } else if (action === "goto-shiny-steer") {
          const shinyNavBtn = typeof document !== "undefined"
            ? Array.from(document.querySelectorAll("#panel-dex .fnav button")).find((b) => String(b.textContent || "").includes("异色图鉴"))
            : null;
          if (shinyNavBtn) {
            shinyNavBtn.click();
            if (state.activeTab !== "dex") switchTab("dex");
          } else {
            openPredictView("wild");
          }
        } else if (action === "ug-plan-run") {
          await runUgPlan();
        } else if (action === "ug-enable-standard") {
          await updateUgPlanConfig({ precision: "standard", stableDay: true });
          showToast("已切换至标准档（开启完整顺序与跨洞优化）");
        } else if (action === "ug-plan-cancel") {
          await cancelUgPlan();
        } else if (action === "ug-plan-refresh") {
          await refreshUgPlan(true);
        } else if (action === "ug-dispatch-depart") {
          await dispatchUgPlan("stageAndDepart", { confirmed: false });
        } else if (action === "ug-dispatch-confirm-depart") {
          await dispatchUgPlan("stageAndDepart", { confirmed: true });
        } else if (action === "ug-dispatch-cancel-confirm") {
          state.ugPendingConfirm = false;
          renderActiveTab();
        } else if (action === "ug-dispatch-stage") {
          await dispatchUgPlan("stageOnly", { confirmed: false });
        } else if (action === "ug-dismiss-notice") {
          state.ugDispatchNotice = "";
          renderActiveTab();
        } else if (action === "goto-autolineup-control") {
          switchTab("autolineup");
        } else if (action === "autolineup-select-all" || action === "autolineup-select-none") {
          const next = normalizeAutoLineupPrefs(state.autoLineupPrefs);
          if (!next.enabled) return;
          const allOn = action === "autolineup-select-all";
          for (const key of AUTO_LINEUP_MODE_KEYS) next.modes[key] = allOn;
          await saveAutoLineupPrefs(next);
          showToast(allOn ? `已勾选全部 ${AUTO_LINEUP_MODES.length} 类战斗自动选队模式` : "已清空全部自动选队模式");
        } else if (action === "toggle-action-order-panel") {
          state.actionOrderExpanded = state.actionOrderExpanded === false;
          renderActiveTab();
        } else if (action === "reset-action-order") {
          await resetActionOrder();
        } else if (action === "toggle-forecast") {
          state.forecastExpanded = !state.forecastExpanded;
          renderActiveTab();
        } else if (action === "toggle-forecast-all") {
          state.forecastShowAll = !state.forecastShowAll;
          renderActiveTab();
        } else if (action === "clear-weather-override") {
          await saveManualWeather("");
          showToast(`已恢复 v${gameMeta().version} 自动天气演算`);
        } else if (action === "toggle-show-ignored") {
          state.showIgnored = !state.showIgnored;
          renderActiveTab();
        } else if (action === "clear-prefs") {
          await clearUserPrefs();
        } else if (action === "reset-task-pins") {
          await resetTaskPinsOnly();
        } else if (action === "pick-json-file") {
          const input = document.getElementById("jsonFileInput");
          if (input) input.click();
        } else if (action === "import-pasted-json") {
          const ta = document.getElementById("jsonPasteInput");
          await importJsonText(ta ? ta.value : "", "pasted-save.json");
        } else if (action === "clear-save") {
          await clearSave();
        } else if (action === "eval-alerts-now") {
          await evaluateAlertsNow();
        } else if (action === "reset-alerts") {
          await resetAlertsNow();
        } else if (action === "push-autoup") {
          const scope = el.getAttribute("data-push-scope") || "filtered";
          await pushAutoUpQueue({ scope });
        } else if (action === "copy-autoup") {
          const filtered = getFilteredNeedXpEvo(state.plan, state.dexRegion, state.dexQuery);
          const text = buildAutoUpClipboardText(state.plan, state.dexRegion, state.dexQuery);
          if (!text) {
            showToast("当前筛选范围内暂无待升级 Auto-up 队列");
          } else {
            const ok = await copyTextToClipboard(text);
            showToast(ok ? `已复制 ${filtered.length} 只待升级 Auto-up 队列` : "复制失败，请检查剪贴板权限");
          }
        } else if (action === "copy-priority-plan") {
          const text = buildPriorityClipboardText(state.plan);
          if (!text) {
            showToast("暂无可复制的优先行动清单");
          } else {
            const ok = await copyTextToClipboard(text);
            showToast(ok ? "已复制今日优先行动清单" : "复制失败，请检查剪贴板权限");
          }
        } else if (action === "copy-save-json") {
          const text = buildSaveExportText(state.live);
          if (!text) {
            showToast("暂无已同步的存档 JSON");
          } else {
            const ok = await copyTextToClipboard(text);
            showToast(ok ? "已复制当前存档 JSON" : "复制失败，请检查剪贴板权限");
          }
        } else if (action === "backup-now") {
          const res = await triggerQolAction("backupNow", {}, "");
          await refreshBackups();
          if (res && res.ok) {
            const payload = res.response && typeof res.response === "object" ? res.response : res;
            const reason = String(payload.reason || "");
            if (payload.saved || payload.triggered) {
              showToast(`已创建新备份（共 ${normalizeBackupList(state.backups).length} 个槽位）`);
            } else if (reason === "unchanged") {
              showToast("当前存档与最近一次备份完全一致，无需重复写入");
            } else if (reason === "empty_save" || reason === "regressed" || reason === "protected") {
              showToast(`防误覆盖护栏已拦截备份（${reason}）`);
            } else if (payload.message || payload.status) {
              showToast(String(payload.message || payload.status));
            } else {
              showToast(`已完成备份检查（共 ${normalizeBackupList(state.backups).length} 个槽位）`);
            }
          }
        } else if (action === "backup-refresh") {
          await refreshBackups();
          showToast(`已刷新多账号备份列表（共 ${normalizeBackupList(state.backups).length} 个槽位）`);
        } else if (action === "qol-polish-badges") {
          await triggerQolAction("polishBadges", {}, "已触发游戏页一键擦拭全部徽章");
        } else if (action === "qol-export-markdown-box") {
          await triggerQolAction("exportMarkdownBox", {}, "已触发导出 Markdown BOX 到剪贴板");
        } else if (action === "qol-start-auto-slot") {
          const reserveCoins = normalizeQolPrefs(state.qolPrefs).casinoReserveCoins;
          await triggerQolAction("startAutoSlot", { reserveCoins }, `已启动策略 AUTO-SLOT（底金门槛 ${reserveCoins.toLocaleString()}）`);
        } else if (action === "qol-stop-auto-slot") {
          await triggerQolAction("stopAutoSlot", {}, "已停止策略 AUTO-SLOT");
        } else if (action === "preview-lineup-diff") {
          const sel = document.getElementById("lineupPreviewMode");
          await previewLineupWithBans(sel ? sel.value : state.lineupPreviewMode);
        }
      });

      main.addEventListener("input", (ev) => {
        if (ev.target && ev.target.id === "megaSearchInput") {
          state.megaQuery = ev.target.value || "";
          renderActiveTab();
        } else if (ev.target && ev.target.id === "upPickerSearchInput") {
          state.upPickerQuery = ev.target.value || "";
          state.upPickerLimit = 24;
          state._resetUpPickerScroll = true;
          renderActiveTab();
        } else if (ev.target && ev.target.id === "dexSearchInput") {
          state.dexQuery = ev.target.value || "";
          renderActiveTab();
        }
      });

      main.addEventListener("change", async (ev) => {
        const t = ev.target;
        if (!t) return;
        if (t.id === "alertMasterToggle") {
          state.alertPrefs.enabled = Boolean(t.checked);
          await saveAlertPrefs();
          showToast(state.alertPrefs.enabled ? "已开启桌面事件提醒" : "已关闭桌面事件提醒");
        } else if (t.hasAttribute("data-alert-cat")) {
          const cat = t.getAttribute("data-alert-cat");
          state.alertPrefs.categories[cat] = Boolean(t.checked);
          await saveAlertPrefs();
        } else if (t.hasAttribute("data-action-cat-toggle")) {
          await toggleActionCategory(t.getAttribute("data-action-cat-toggle"), Boolean(t.checked));
        } else if (t.hasAttribute("data-qol-pref")) {
          const qKey = t.getAttribute("data-qol-pref");
          const checked = Boolean(t.checked);
          const patch = { [qKey]: checked };
          if (qKey === "expAnimSpeed" && !checked) {
            patch.expAnimSkipCutscene = false;
            patch.expAnimAutoSlotStop = false;
            patch.expAnimAutoConfirm = false;
          }
          await saveQolPrefs(patch, `已${checked ? "开启" : "关闭"} ${qKey}`);
        } else if (t.hasAttribute("data-qol-num")) {
          const qKey = t.getAttribute("data-qol-num");
          const numVal = Math.max(0, Math.floor(Number(t.value) || 0));
          await saveQolPrefs({ [qKey]: numVal }, `已更新保留底金门槛为 ${numVal.toLocaleString()}`);
        } else if (t.id === "upPickerOrderSelect") {
          state.upPickerOrder = t.value || "auto";
          state.upPickerLimit = 24;
          state._resetUpPickerScroll = true;
          renderActiveTab();
        } else if (t.hasAttribute("data-pilot-notice")) {
          const checked = Boolean(t.checked);
          await savePilotConfigPatch(
            { capturePopup: checked, gemPopup: checked },
            { toast: checked ? "已开启新捕获/超级石提示弹窗自动确认" : "已关闭提示弹窗自动确认" }
          );
        } else if (t.hasAttribute("data-pilot-bool")) {
          const pKey = t.getAttribute("data-pilot-bool");
          const checked = Boolean(t.checked);
          const wantAutoStart = checked && t.getAttribute("data-pilot-autostart") === "1";
          const cfg = state.pilotConfig?.cfg || {};
          const canAutoStart = wantAutoStart && (
            (pKey === "snackOn" && Array.isArray(cfg.snackList) && cfg.snackList.length > 0) ||
            (pKey === "up" && Array.isArray(cfg.upList) && cfg.upList.length > 0) ||
            pKey === "take" ||
            pKey === "send"
          );
          const msg = pKey === "snackOn"
            ? (checked ? (canAutoStart ? "已开启树果自动续吃并启动调度" : "已开启树果续吃，请在下方勾选要续吃的树果") : "已关闭树果自动续吃")
            : pKey === "up"
              ? (checked ? (canAutoStart ? "已开启 Auto-up 自动练级并启动调度" : "已开启 Auto-up，请先在下方添加练级精灵") : "已关闭 Auto-up 自动练级")
              : pKey === "take"
                ? (checked ? "已开启地下自动领取并启动调度" : "已关闭地下自动领取")
                : pKey === "send"
                  ? (checked ? "已开启地下自动计算并出发" : "已关闭地下自动出发")
                  : pKey === "dress70"
                    ? (checked ? "已开启地下出发前自动装备闲置超级石" : "已关闭自动装备超级石")
                    : "";
          await savePilotConfigPatch({ [pKey]: checked }, { autoStart: canAutoStart, toast: msg });
        } else if (t.hasAttribute("data-pilot-select")) {
          const pKey = t.getAttribute("data-pilot-select");
          const val = ["snackAhead", "upCh"].includes(pKey) ? Number(t.value) : String(t.value || "");
          await savePilotConfigPatch({ [pKey]: val });
        } else if (t.hasAttribute("data-pilot-num")) {
          const pKey = t.getAttribute("data-pilot-num");
          await savePilotConfigPatch({ [pKey]: Math.floor(Number(t.value) || 0) });
        } else if (t.hasAttribute("data-snack-toggle")) {
          const bKey = String(t.getAttribute("data-snack-toggle") || "");
          const checked = Boolean(t.checked);
          const pc = state.pilotConfig;
          if (pc && bKey) {
            const curList = Array.isArray(pc.cfg?.snackList) ? pc.cfg.snackList.slice() : [];
            const meta = (pc.snacks || []).find((x) => x.key === bKey);
            const fam = meta ? meta.family : "";
            const multiRare = Boolean(normalizeQolPrefs(state.qolPrefs).enhancedBerry && fam === "rare");
            const famByKey = new Map((pc.snacks || []).map((x) => [x.key, x.family]));
            const nextList = curList.filter((k) => checked ? (multiRare ? k !== bKey : famByKey.get(k) !== fam) : k !== bKey);
            if (checked) nextList.push(bKey);
            const shouldAutoStart = checked && Boolean(pc.cfg?.snackOn) && !pc.active && nextList.length > 0;
            await savePilotConfigPatch({ snackList: nextList }, { autoStart: shouldAutoStart, toast: checked ? `已加入续吃清单：${meta?.name || bKey}` : `已移出续吃清单：${meta?.name || bKey}` });
          }
        } else if (t.hasAttribute("data-snack-hold")) {
          const bKey = String(t.getAttribute("data-snack-hold") || "");
          if (bKey) {
            await savePilotConfigPatch({ snackHold: { [bKey]: Math.max(0, Math.floor(Number(t.value) || 0)) } });
          }
        } else if (t.hasAttribute("data-up-item-goal")) {
          const uid = String(t.getAttribute("data-up-item-goal") || "");
          const curList = Array.isArray(state.pilotConfig?.cfg?.upList) ? state.pilotConfig.cfg.upList : [];
          const nextGoal = Math.max(1, Math.min(100, Math.floor(Number(t.value) || 100)));
          const nextList = curList.map((x) => String(x.uid) === uid ? { uid: String(x.uid), goal: nextGoal } : x);
          await savePilotConfigPatch({ upList: nextList });
        } else if (t.id === "megaSortSelect") {
          state.megaSort = t.value || "prng_asc";
          renderActiveTab();
        } else if (t.id === "lineupPreviewMode") {
          lineupPreviewSeq++;
          state.lineupPreviewMode = t.value || "legend";
          state.lastLineupPreview = null;
          renderActiveTab();
        } else if (t.id === "lineupPreviewBoss") {
          lineupPreviewSeq++;
          const m = state.lineupPreviewMode || "legend";
          if (m === "megaraid") state.lineupPreviewMegaRaidId = Number(t.value) || 71501;
          else if (m === "megachapter") state.lineupPreviewMegaChapterId = Number(t.value) || 70801;
          else if (m === "shiny_raid") state.lineupPreviewShinyRaidBossId = Number(t.value) || 150;
          else if (m === "bloc") state.lineupPreviewBlocBossId = t.value || "";
          else state.lineupPreviewBossId = Number(t.value) || 150;
          state.lastLineupPreview = null;
          renderActiveTab();
        } else if (t.id === "lineupPreviewTier") {
          lineupPreviewSeq++;
          const parsedTier = Number(t.value);
          if (Number.isFinite(parsedTier)) state.lineupPreviewTier = Math.floor(parsedTier);
          state.lastLineupPreview = null;
          renderActiveTab();
        } else if (t.id === "lineupPreviewReg") {
          lineupPreviewSeq++;
          state.lineupPreviewReg = t.value || "kanto";
          state.lastLineupPreview = null;
          renderActiveTab();
        } else if (t.id === "lineupPreviewTheme") {
          lineupPreviewSeq++;
          state.lineupPreviewTheme = t.value || "flooded";
          state.lastLineupPreview = null;
          renderActiveTab();
        } else if (t.id === "lineupPreviewWbMode") {
          lineupPreviewSeq++;
          state.lineupPreviewWbMode = LINEUP_PREVIEW_WB_SUBMODES.some((w) => w.key === t.value) ? t.value : "wb_capture";
          state.lastLineupPreview = null;
          renderActiveTab();
        } else if (t.id === "ugGoalSelect") {
          await updateUgPlanConfig({ goal: t.value || "legend" });
        } else if (t.id === "ugPrecisionSelect") {
          await updateUgPlanConfig({ precision: t.value || "standard" });
        } else if (t.id === "ugUseFriendsToggle") {
          const checked = Boolean(t.checked);
          await updateUgPlanConfig({ useFriends: checked, considerFriends: checked });
        } else if (t.id === "ugFloorModeSelect") {
          await updateUgPlanConfig({ floorMode: t.value || "auto" });
        } else if (t.id === "ugStableDayToggle") {
          await updateUgPlanConfig({ stableDay: Boolean(t.checked) });
        } else if (t.id === "ugCadenceSelect") {
          await updateUgPlanConfig({ cadence81: t.value || "free" });
        } else if (t.id === "ugReserveModeSelect") {
          await updateUgPlanConfig({ reserveMode: t.value || "adaptive" });
        } else if (t.id === "ugAncientModeSelect") {
          await updateUgPlanConfig({ ancientMode: t.value || "auto" });
        } else if (t.id === "ugDarkModeSelect") {
          await updateUgPlanConfig({ darkMode: t.value || "auto" });
        } else if (t.hasAttribute("data-addon-cfg")) {
          await updateAddonCfgSwitch(t.getAttribute("data-addon-cfg"), Boolean(t.checked));
        } else if (t.hasAttribute("data-addon-guard")) {
          await updateAddonGuardParam(t.getAttribute("data-addon-guard"), t.value);
        } else if (t.id === "settingsWeatherSelect") {
          await saveManualWeather(t.value);
        } else if (t.hasAttribute("data-autolineup-master")) {
          await setAutoLineupMaster(Boolean(t.checked));
        } else if (t.hasAttribute("data-autolineup-mode")) {
          await setAutoLineupMode(t.getAttribute("data-autolineup-mode"), Boolean(t.checked));
        } else if (t.id === "hudEnabledToggle") {
          await saveHudEnabled(Boolean(t.checked));
        } else if (t.id === "dexLcdToggle") {
          await saveDexUiPrefs(Object.assign({}, state.dexUi, { lcd: Boolean(t.checked) }));
        } else if (t.id === "dexCalmToggle") {
          await saveDexUiPrefs(Object.assign({}, state.dexUi, { calm: Boolean(t.checked) }));
        } else if (t.id === "jsonFileInput" && t.files && t.files[0]) {
          const file = t.files[0];
          const text = await file.text();
          await importJsonText(text, file.name);
        }
      });

      let draggingTaskPrefKey = "";
      let draggingPinKey = "";
      let draggingPinRow = null;
      let draggingPinTargetKey = "";
      let draggingPinPosition = "";
      let pinPointerState = null;

      const isInteractivePinControl = (target) => Boolean(
        target && typeof target.closest === "function" &&
        target.closest("button, a, input, select, textarea, .pc-pin-controls")
      );

      const getPinRowKey = (row) => (
        row ? String(row.getAttribute("data-pin-key") || row.getAttribute("data-pinned-key") || "").trim() : ""
      );

      const clearPinDropIndicators = (scope) => {
        const root = scope || main;
        if (!root || typeof root.querySelectorAll !== "function") return;
        root.querySelectorAll(".pc-pin-row.is-drop-before, .pc-pin-row.is-drop-after").forEach((el) => {
          el.classList.remove("is-drop-before", "is-drop-after");
        });
      };

      const setPinDropIndicator = (pinList, targetRow, position) => {
        clearPinDropIndicators(pinList);
        if (!targetRow || (position !== "before" && position !== "after")) return;
        targetRow.classList.add(position === "before" ? "is-drop-before" : "is-drop-after");
      };

      const resolvePinDropPositionForRow = (targetRow, clientY, srcRow) => {
        if (!targetRow) return "";
        const rect = typeof targetRow.getBoundingClientRect === "function"
          ? targetRow.getBoundingClientRect()
          : null;
        if (rect && Number.isFinite(rect.height) && rect.height > 0 && Number.isFinite(clientY)) {
          const midY = rect.top + rect.height / 2;
          return clientY < midY ? "before" : "after";
        }
        const srcIdx = srcRow ? Number(srcRow.getAttribute("data-pin-index")) : -1;
        const dstIdx = Number(targetRow.getAttribute("data-pin-index"));
        if (Number.isInteger(srcIdx) && srcIdx >= 0 && Number.isInteger(dstIdx) && dstIdx >= 0) {
          return srcIdx > dstIdx ? "before" : "after";
        }
        return "before";
      };

      const hasUsableDropClientY = (ev, row) => {
        if (!ev || !Number.isFinite(ev.clientY)) return false;
        if (ev.clientY !== 0) return true;
        const rect = row && typeof row.getBoundingClientRect === "function" ? row.getBoundingClientRect() : null;
        return Boolean(rect && Number.isFinite(rect.height) && rect.height > 0 && rect.top <= 0 && rect.bottom >= 0);
      };

      const resolvePinDropTargetByClientY = (pinList, clientY, srcKey, eventTarget, srcRow) => {
        if (!pinList || typeof pinList.querySelectorAll !== "function") return null;
        const rows = Array.from(pinList.querySelectorAll(".pc-pin-row[draggable='true']"));
        if (!rows.length) return null;

        const measured = [];
        for (const row of rows) {
          const rect = typeof row.getBoundingClientRect === "function" ? row.getBoundingClientRect() : null;
          if (rect && Number.isFinite(rect.height) && rect.height > 0) {
            measured.push({ row, rect, key: getPinRowKey(row) });
          }
        }

        if (measured.length > 0 && Number.isFinite(clientY)) {
          for (const item of measured) {
            if (clientY >= item.rect.top && clientY <= item.rect.bottom) {
              if (!item.key || item.key === srcKey) return null;
              const midY = item.rect.top + item.rect.height / 2;
              return {
                row: item.row,
                targetKey: item.key,
                position: clientY < midY ? "before" : "after"
              };
            }
          }
          const first = measured[0];
          if (clientY < first.rect.top) {
            if (!first.key || first.key === srcKey) return null;
            return { row: first.row, targetKey: first.key, position: "before" };
          }
          const last = measured[measured.length - 1];
          if (clientY > last.rect.bottom) {
            if (!last.key || last.key === srcKey) return null;
            return { row: last.row, targetKey: last.key, position: "after" };
          }
          let best = null;
          let bestDist = Infinity;
          for (const item of measured) {
            const midY = item.rect.top + item.rect.height / 2;
            const dist = Math.abs(clientY - midY);
            if (dist < bestDist) {
              bestDist = dist;
              best = item;
            }
          }
          if (best && best.key && best.key !== srcKey) {
            const midY = best.rect.top + best.rect.height / 2;
            return {
              row: best.row,
              targetKey: best.key,
              position: clientY < midY ? "before" : "after"
            };
          }
          return null;
        }

        const directRow = eventTarget && typeof eventTarget.closest === "function"
          ? eventTarget.closest(".pc-pin-row[draggable='true']")
          : null;
        if (directRow) {
          const key = getPinRowKey(directRow);
          if (key && key !== srcKey) {
            return {
              row: directRow,
              targetKey: key,
              position: resolvePinDropPositionForRow(directRow, clientY, srcRow)
            };
          }
        }
        return null;
      };

      const pointerDocTarget = (typeof document !== "undefined" && typeof document.addEventListener === "function")
        ? document
        : (typeof global.addEventListener === "function" ? global : null);

      const cancelPinPointerDrag = () => {
        const cur = pinPointerState;
        pinPointerState = null;
        state.isPinDragging = false;
        if (pointerDocTarget && typeof pointerDocTarget.removeEventListener === "function") {
          pointerDocTarget.removeEventListener("pointermove", onPinPointerMove);
          pointerDocTarget.removeEventListener("pointerup", onPinPointerUp);
          pointerDocTarget.removeEventListener("pointercancel", onPinPointerCancel);
        }
        if (cur) {
          if (cur.srcRow && cur.srcRow.classList) {
            cur.srcRow.classList.remove("is-dragging");
          }
          if (cur.srcRow && typeof cur.srcRow.releasePointerCapture === "function" && cur.pointerId != null) {
            try { cur.srcRow.releasePointerCapture(cur.pointerId); } catch (_) { /* noop */ }
          }
          clearPinDropIndicators(cur.pinList || main);
        }
      };

      const onPinPointerMove = (ev) => {
        if (!pinPointerState) return;
        if (draggingPinKey) {
          cancelPinPointerDrag();
          return;
        }
        if (pinPointerState.pointerId != null && ev.pointerId != null && ev.pointerId !== pinPointerState.pointerId) {
          return;
        }
        const cx = Number.isFinite(ev.clientX) ? ev.clientX : pinPointerState.startX;
        const cy = Number.isFinite(ev.clientY) ? ev.clientY : pinPointerState.startY;
        if (!pinPointerState.started) {
          const dist = Math.hypot(cx - pinPointerState.startX, cy - pinPointerState.startY);
          const threshold = pinPointerState.fromHandle ? 4 : 6;
          if (dist < threshold) return;
          pinPointerState.started = true;
          state.isPinDragging = true;
          if (pinPointerState.srcRow && pinPointerState.srcRow.classList) {
            pinPointerState.srcRow.classList.add("is-dragging");
          }
        }
        if (typeof ev.preventDefault === "function" && ev.cancelable !== false) {
          ev.preventDefault();
        }
        if (main && typeof main.getBoundingClientRect === "function" && main.scrollHeight > main.clientHeight) {
          const mRect = main.getBoundingClientRect();
          if (mRect && Number.isFinite(mRect.height) && mRect.height > 0) {
            const edge = 28;
            if (cy < mRect.top + edge) main.scrollTop = Math.max(0, main.scrollTop - 10);
            else if (cy > mRect.bottom - edge) main.scrollTop = Math.min(main.scrollHeight, main.scrollTop + 10);
          }
        }
        const hit = resolvePinDropTargetByClientY(
          pinPointerState.pinList,
          cy,
          pinPointerState.srcKey,
          ev.target,
          pinPointerState.srcRow
        );
        if (hit && hit.row && hit.targetKey) {
          setPinDropIndicator(pinPointerState.pinList, hit.row, hit.position);
          pinPointerState.targetKey = hit.targetKey;
          pinPointerState.position = hit.position;
        } else {
          clearPinDropIndicators(pinPointerState.pinList);
          pinPointerState.targetKey = "";
          pinPointerState.position = "";
        }
      };

      const onPinPointerUp = async (ev) => {
        if (!pinPointerState) return;
        if (pinPointerState.pointerId != null && ev.pointerId != null && ev.pointerId !== pinPointerState.pointerId) {
          return;
        }
        const snapshot = Object.assign({}, pinPointerState);
        if (snapshot.started && Number.isFinite(ev.clientY)) {
          const hit = resolvePinDropTargetByClientY(
            snapshot.pinList,
            ev.clientY,
            snapshot.srcKey,
            ev.target,
            snapshot.srcRow
          );
          if (hit && hit.targetKey) {
            snapshot.targetKey = hit.targetKey;
            snapshot.position = hit.position;
          }
        }
        cancelPinPointerDrag();
        lastPinPointerDownInteractive = false;
        if (snapshot.started) {
          suppressNextPinClickUntil = Date.now() + 250;
          if (snapshot.srcKey && snapshot.targetKey && snapshot.srcKey !== snapshot.targetKey) {
            await reorderPinnedTarget(snapshot.srcKey, snapshot.targetKey, snapshot.position);
          }
        }
      };

      const onPinPointerCancel = () => {
        cancelPinPointerDrag();
        lastPinPointerDownInteractive = false;
      };

      main.addEventListener("pointerdown", (ev) => {
        lastPinPointerDownInteractive = false;
        const pinRow = ev.target && typeof ev.target.closest === "function"
          ? ev.target.closest(".pc-pin-row[draggable='true']")
          : null;
        if (!pinRow) return;
        if (isInteractivePinControl(ev.target)) {
          lastPinPointerDownInteractive = true;
          return;
        }
        if (typeof ev.button === "number" && ev.button !== 0) return;
        const pinList = typeof pinRow.closest === "function" ? pinRow.closest(".pc-pin-list") : null;
        const srcKey = getPinRowKey(pinRow);
        if (!pinList || !srcKey) return;
        if (typeof pinList.querySelectorAll === "function" && pinList.querySelectorAll(".pc-pin-row[draggable='true']").length < 2) {
          return;
        }
        const fromHandle = Boolean(ev.target && typeof ev.target.closest === "function" && ev.target.closest(".pin-drag-handle"));
        cancelPinPointerDrag();
        if (fromHandle) {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          if (typeof pinRow.setPointerCapture === "function" && ev.pointerId != null) {
            try { pinRow.setPointerCapture(ev.pointerId); } catch (_) { /* noop */ }
          }
        }
        pinPointerState = {
          pointerId: ev.pointerId,
          srcKey,
          srcRow: pinRow,
          pinList,
          fromHandle,
          startX: Number.isFinite(ev.clientX) ? ev.clientX : 0,
          startY: Number.isFinite(ev.clientY) ? ev.clientY : 0,
          started: false,
          targetKey: "",
          position: ""
        };
        if (pointerDocTarget && typeof pointerDocTarget.addEventListener === "function") {
          pointerDocTarget.addEventListener("pointermove", onPinPointerMove);
          pointerDocTarget.addEventListener("pointerup", onPinPointerUp);
          pointerDocTarget.addEventListener("pointercancel", onPinPointerCancel);
        }
      });

      main.addEventListener("dragstart", (ev) => {
        const pinRow = ev.target && typeof ev.target.closest === "function"
          ? ev.target.closest(".pc-pin-row[draggable='true']")
          : null;
        if (pinRow) {
          if (lastPinPointerDownInteractive || isInteractivePinControl(ev.target)) {
            lastPinPointerDownInteractive = false;
            if (typeof ev.preventDefault === "function") ev.preventDefault();
            return;
          }
          cancelPinPointerDrag();
          const key = getPinRowKey(pinRow);
          if (!key) return;
          draggingPinKey = key;
          draggingPinRow = pinRow;
          draggingPinTargetKey = "";
          draggingPinPosition = "";
          state.isPinDragging = true;
          pinRow.classList.add("is-dragging");
          if (ev.dataTransfer) {
            ev.dataTransfer.effectAllowed = "move";
            try { ev.dataTransfer.setData("text/plain", key); } catch (e) { /* noop */ }
          }
          return;
        }
        const taskCard = ev.target.closest(".task-card[draggable='true']");
        if (taskCard) {
          draggingTaskPrefKey = taskCard.getAttribute("data-task-pref-key") || "";
          taskCard.classList.add("is-dragging");
          if (ev.dataTransfer) {
            ev.dataTransfer.effectAllowed = "move";
            try { ev.dataTransfer.setData("text/plain", draggingTaskPrefKey); } catch (e) { /* noop */ }
          }
          return;
        }
      });

      main.addEventListener("dragend", () => {
        draggingTaskPrefKey = "";
        draggingPinKey = "";
        draggingPinRow = null;
        draggingPinTargetKey = "";
        draggingPinPosition = "";
        lastPinPointerDownInteractive = false;
        state.isPinDragging = false;
        main.querySelectorAll(".is-dragging, .is-drag-over, .is-drop-before, .is-drop-after").forEach((el) => {
          el.classList.remove("is-dragging", "is-drag-over", "is-drop-before", "is-drop-after");
        });
      });

      main.addEventListener("dragover", (ev) => {
        if (draggingPinKey) {
          const pinList = ev.target && typeof ev.target.closest === "function"
            ? ev.target.closest(".pc-pin-list")
            : null;
          if (pinList) {
            ev.preventDefault();
            if (ev.dataTransfer) ev.dataTransfer.dropEffect = "move";
            const directRow = ev.target.closest(".pc-pin-row[draggable='true']");
            if (directRow) {
              const dKey = getPinRowKey(directRow);
              if (dKey && dKey !== draggingPinKey) {
                const pos = resolvePinDropPositionForRow(directRow, ev.clientY, draggingPinRow);
                setPinDropIndicator(pinList, directRow, pos);
                draggingPinTargetKey = dKey;
                draggingPinPosition = pos;
              } else {
                clearPinDropIndicators(pinList);
                draggingPinTargetKey = "";
                draggingPinPosition = "";
              }
            } else {
              const hit = resolvePinDropTargetByClientY(pinList, ev.clientY, draggingPinKey, ev.target, draggingPinRow);
              if (hit && hit.row && hit.targetKey) {
                setPinDropIndicator(pinList, hit.row, hit.position);
                draggingPinTargetKey = hit.targetKey;
                draggingPinPosition = hit.position;
              } else {
                clearPinDropIndicators(pinList);
                draggingPinTargetKey = "";
                draggingPinPosition = "";
              }
            }
            return;
          }
        }
        const taskCard = ev.target.closest(".task-card[draggable='true']");
        if (taskCard && draggingTaskPrefKey) {
          ev.preventDefault();
          if (ev.dataTransfer) ev.dataTransfer.dropEffect = "move";
          if (taskCard.getAttribute("data-task-pref-key") !== draggingTaskPrefKey) {
            taskCard.classList.add("is-drag-over");
          }
          return;
        }
        const dz = ev.target.closest("#jsonDropzone");
        if (!dz) return;
        ev.preventDefault();
        dz.classList.add("drag-over");
      });
      main.addEventListener("dragleave", (ev) => {
        if (draggingPinKey) {
          const pinRow = ev.target && typeof ev.target.closest === "function"
            ? ev.target.closest(".pc-pin-row[draggable='true']")
            : null;
          if (pinRow && (!ev.relatedTarget || (typeof pinRow.contains === "function" && !pinRow.contains(ev.relatedTarget)))) {
            pinRow.classList.remove("is-drop-before", "is-drop-after");
          }
          const pinList = ev.target && typeof ev.target.closest === "function"
            ? ev.target.closest(".pc-pin-list")
            : null;
          if (pinList && (!ev.relatedTarget || (typeof pinList.contains === "function" && !pinList.contains(ev.relatedTarget)))) {
            clearPinDropIndicators(pinList);
          }
          if (pinRow || pinList) return;
        }
        const taskCard = ev.target.closest(".task-card[draggable='true']");
        if (taskCard) {
          taskCard.classList.remove("is-drag-over");
        }
        const dz = ev.target.closest("#jsonDropzone");
        if (!dz) return;
        dz.classList.remove("drag-over");
      });
      main.addEventListener("drop", async (ev) => {
        const pinList = ev.target && typeof ev.target.closest === "function"
          ? ev.target.closest(".pc-pin-list")
          : null;
        if (pinList && (draggingPinKey || (ev.dataTransfer && typeof ev.dataTransfer.getData === "function"))) {
          let dtKey = "";
          if (!draggingPinKey && ev.dataTransfer && typeof ev.dataTransfer.getData === "function") {
            try { dtKey = String(ev.dataTransfer.getData("text/plain") || "").trim(); } catch (_) { dtKey = ""; }
          }
          const srcKey = draggingPinKey || dtKey;
          if (srcKey) {
            ev.preventDefault();
            if (typeof ev.stopPropagation === "function") ev.stopPropagation();
            const directRow = ev.target.closest(".pc-pin-row[draggable='true']");
            let targetKey = "";
            let position = "";
            if (directRow) {
              const dKey = getPinRowKey(directRow);
              if (dKey && dKey !== srcKey) {
                targetKey = dKey;
                if (hasUsableDropClientY(ev, directRow)) {
                  position = resolvePinDropPositionForRow(directRow, ev.clientY, draggingPinRow);
                } else if (draggingPinTargetKey === dKey && (draggingPinPosition === "before" || draggingPinPosition === "after")) {
                  position = draggingPinPosition;
                } else if (directRow.classList && directRow.classList.contains("is-drop-before")) {
                  position = "before";
                } else if (directRow.classList && directRow.classList.contains("is-drop-after")) {
                  position = "after";
                } else {
                  position = resolvePinDropPositionForRow(directRow, ev.clientY, draggingPinRow);
                }
              }
            } else {
              const hit = Number.isFinite(ev.clientY) && ev.clientY !== 0
                ? resolvePinDropTargetByClientY(pinList, ev.clientY, srcKey, ev.target, draggingPinRow)
                : null;
              if (hit && hit.targetKey) {
                targetKey = hit.targetKey;
                position = hit.position;
              } else if (draggingPinTargetKey) {
                targetKey = draggingPinTargetKey;
                position = draggingPinPosition;
              }
            }
            draggingPinKey = "";
            draggingPinRow = null;
            draggingPinTargetKey = "";
            draggingPinPosition = "";
            lastPinPointerDownInteractive = false;
            state.isPinDragging = false;
            main.querySelectorAll(".is-dragging, .is-drag-over, .is-drop-before, .is-drop-after").forEach((el) => {
              el.classList.remove("is-dragging", "is-drag-over", "is-drop-before", "is-drop-after");
            });
            if (targetKey && targetKey !== srcKey) {
              await reorderPinnedTarget(srcKey, targetKey, position);
            }
            return;
          }
        }
        const taskCard = ev.target.closest(".task-card[draggable='true']");
        if (taskCard && draggingTaskPrefKey) {
          ev.preventDefault();
          const targetKey = taskCard.getAttribute("data-task-pref-key") || "";
          const srcKey = draggingTaskPrefKey;
          draggingTaskPrefKey = "";
          main.querySelectorAll(".is-dragging, .is-drag-over").forEach((el) => {
            el.classList.remove("is-dragging", "is-drag-over");
          });
          if (srcKey && targetKey && srcKey !== targetKey) {
            await reorderPriorityTaskCards(srcKey, targetKey);
          }
          return;
        }
        const dz = ev.target.closest("#jsonDropzone");
        if (!dz) return;
        ev.preventDefault();
        dz.classList.remove("drag-over");
        const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
        if (file) {
          const text = await file.text();
          await importJsonText(text, file.name);
        }
      });
    }

    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((msg) => {
        if (!panelAwake() || !msg || typeof msg !== "object") return;
        if (msg.type === "PCG_UG_PLAN_SYNC" && (msg.plan || msg.ugPlan)) {
          state.ugPlan = normalizeUgPlan(msg.plan || msg.ugPlan);
          lastUgSyncAt = Date.now();
          if (state.ugPlan.running) ensureUgRunningWatchdog();
          const unresolved = state.ugPlan.megaConflicts.filter((c) => c.status === "blocked_by_other" || c.status === "need_equip");
          if (unresolved.length === 0) {
            state.ugDispatchNotice = "";
            state.ugPendingConfirm = false;
          }
          renderHeader();
          if (state.activeTab === "underground" || (state.activeTab === "priority" && !state.isPinDragging)) renderActiveTab();
        }
      });
    }

    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (!panelAwake() || !changes) return;
        const keys = Object.keys(changes);
        if (areaName === "local") {
          if (Object.prototype.hasOwnProperty.call(changes, STORAGE_KEYS.AUTO_LINEUP)) {
            const nv = changes[STORAGE_KEYS.AUTO_LINEUP].newValue;
            state.autoLineupPrefs = normalizeAutoLineupPrefs(nv);
            renderActiveTab();
          }
          if (Object.prototype.hasOwnProperty.call(changes, STORAGE_KEYS.QOL_PREFS)) {
            const prevEnh = Boolean(normalizeQolPrefs(state.qolPrefs).enhancedBerry);
            state.qolPrefs = normalizeQolPrefs(changes[STORAGE_KEYS.QOL_PREFS].newValue);
            const nextEnh = Boolean(state.qolPrefs.enhancedBerry);
            if (prevEnh !== nextEnh && state.pilotConfig) {
              state.pilotConfig = Object.assign({}, state.pilotConfig, { enhancedBerry: nextEnh });
              if (state.activeTab === "autofarm") refreshPilotConfig(true);
            }
            if (
              state.activeTab === "settings"
              || state.activeTab === "tools"
              || state.activeTab === "autofarm"
              || state.activeTab === "underground"
              || (state.activeTab === "priority" && !state.isPinDragging)
            ) {
              renderActiveTab();
            }
          }
          if (Object.prototype.hasOwnProperty.call(changes, STORAGE_KEYS.BACKUPS)) {
            state.backups = normalizeBackupList(changes[STORAGE_KEYS.BACKUPS].newValue);
            if (state.activeTab === "tools") renderActiveTab();
          }
          if (Object.prototype.hasOwnProperty.call(changes, STORAGE_KEYS.DEX_UI)) {
            state.dexUi = normalizeDexUiPrefs(changes[STORAGE_KEYS.DEX_UI].newValue);
            applyDexUi();
            if (state.activeTab === "settings") renderActiveTab();
          }
          const changedCompKeys = keys.filter((k) => k.startsWith("pcgComp.") && k !== STORAGE_KEYS.AUTO_LINEUP && k !== STORAGE_KEYS.DEX_UI && k !== STORAGE_KEYS.QOL_PREFS && k !== STORAGE_KEYS.BACKUPS);
          if (changedCompKeys.length > 0) {
            const onlyOwnPrefsEcho = userPrefsPendingWrites > 0 && changedCompKeys.every((k) => k.startsWith("pcgComp.prefs."));
            if (!onlyOwnPrefsEcho) refreshStateFromBackground();
          }
          if (keys.some((k) => k.startsWith("pcc.mdAddon."))) {
            refreshAddonRuntime();
          }
        } else if (areaName === "session") {
          if (Object.prototype.hasOwnProperty.call(changes, "pcgComp.ugPlan")) {
            state.ugPlan = normalizeUgPlan(changes["pcgComp.ugPlan"].newValue);
            lastUgSyncAt = Date.now();
            if (state.ugPlan.running) ensureUgRunningWatchdog();
            renderHeader();
            if (state.activeTab === "underground" || (state.activeTab === "priority" && !state.isPinDragging)) renderActiveTab();
          }
          if (!addonRuntimeRefreshing && keys.some((k) => k.startsWith("pcc.mdAddon.runtime."))) {
            refreshAddonRuntime();
          }
        }
      });
    } else if (typeof global.addEventListener === "function") {
      global.addEventListener("storage", (ev) => {
        if (ev && ev.key === LOCAL_PREVIEW_KEYS.AUTO_LINEUP) {
          try {
            state.autoLineupPrefs = normalizeAutoLineupPrefs(ev.newValue ? JSON.parse(ev.newValue) : null);
            renderActiveTab();
          } catch (err) {
            // Ignore malformed storage payload
          }
        }
      });
    }
  }

  function boot() {
    if (typeof document === "undefined") return;
    if (hasExtensionRuntime()) {
      getChromeStorage([STORAGE_KEYS.DEX_UI]).then((res) => {
        if (res && res[STORAGE_KEYS.DEX_UI]) {
          state.dexUi = normalizeDexUiPrefs(res[STORAGE_KEYS.DEX_UI]);
          applyDexUi();
          if (state.activeTab === "settings") renderActiveTab();
        }
      });
    } else {
      try {
        const raw = global.localStorage && global.localStorage.getItem(LOCAL_PREVIEW_KEYS.DEX_UI);
        if (raw) state.dexUi = normalizeDexUiPrefs(JSON.parse(raw));
      } catch (err) {
        // Ignore malformed local dexUi prefs
      }
    }
    loadLocalPreviewState();
    applyDexUi();
    bindEvents();
    document.addEventListener("visibilitychange", syncPanelTimers);
    global.addEventListener("pcc-panel-visibility", syncPanelTimers);
    syncPanelTimers();
  }

  function syncUgLiveTicker() {
    if (panelAwake() && state.activeTab === "underground") {
      if (ugLiveTicker === null) ugLiveTicker = setInterval(tickUndergroundLiveDom, panelDelay(5000));
    } else if (ugLiveTicker !== null) {
      global.clearInterval(ugLiveTicker);
      ugLiveTicker = null;
    }
  }

  function syncPanelTimers() {
    syncUgLiveTicker();
    if (!panelAwake()) {
      global.clearInterval(clockTimer);
      global.clearInterval(ugWatchdogTimer);
      clockTimer = null;
      ugWatchdogTimer = 0;
      return;
    }
    if (clockTimer !== null) return;
    state.now = Date.now();
    renderAll();
    if (hasExtensionRuntime()) refreshStateFromBackground();
    if (state.ugPlan?.running) ensureUgRunningWatchdog();
    clockTimer = setInterval(() => {
      state.now = Date.now();
      const prevSlot = state.plan && state.plan.world ? state.plan.world.slot : null;
      const curSlot = Math.floor(state.now / 3600000);
      if (state.plan && ((state.activeTab === "priority" && !state.isPinDragging) || (prevSlot != null && curSlot !== prevSlot))) {
        renderAll();
      } else {
        renderHeader();
      }
      if (hasExtensionRuntime()) {
        refreshAddonRuntime();
        if (
          state.activeTab === "underground" ||
          state.activeTab === "priority" ||
          (state.activeTab === "autofarm" && state.autofarmSubTab !== "pinned")
        ) {
          refreshPilotConfig(true);
        }
      }
    }, panelDelay(30000));
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
  }

  // Export clean hooks for automated tests & inspection
  global.PcgSidePanel = Object.freeze({
    WEBSITE_BASE_URL,
    EXTENSION_VERSION,
    getExtensionVersionInfo,
    GUIDE_MODULES,
    PREDICT_VIEWERS,
    STORAGE_KEYS,
    LOCAL_PREVIEW_KEYS,
    DEFAULT_QOL_PREFS,
    AUTO_LINEUP_MODES,
    DEFAULT_AUTO_LINEUP_PREFS,
    AUTO_FARM_SWITCHES,
    AUTO_FARM_GUARD_PARAMS,
    PHASE3_FARM_SWITCHES,
    GLOBAL_ACTION_CATEGORIES,
    DEFAULT_ACTION_ORDER,
    UG_GOAL_OPTIONS,
    UG_PRECISION_OPTIONS,
    UG_FLOOR_MODE_OPTIONS,
    UG_CADENCE_OPTIONS,
    UG_RESERVE_MODE_OPTIONS,
    UG_THEME_MODE_OPTIONS,
    state,
    MEGA_FILTERS,
    MEGA_VARIANT_FILTERS,
    MEGA_SORT_OPTIONS,
    DEX_SUBFILTERS,
    ALERT_CATEGORY_META,
    isValidNum,
    getStonePrng,
    resolveMegaRollStats,
    resolveAllMissingMegas,
    sortMegaItems,
    moveActionOrder,
    toggleActionCategory,
    resetActionOrder,
    computeReorderedPinnedTargets,
    reorderPinnedTarget,
    movePinnedTarget,
    renderPrioritySection1Html,
    renderPrioritySection2Html,
    getGlobalActionStatusChip,
    renderMegaPrngHeroHtml,
    renderMegaPitySection,
    getFreshClockRaw,
    sanitizeGuideRoute,
    buildGuideUrl,
    prefsStorageKey,
    normalizeActionOrder,
    normalizeUserPrefs,
    normalizeAutoLineupPrefs,
    normalizeQolPrefs,
    normalizeBackupList,
    countEnabledAutoLineupModes,
    defaultAddonRuntime,
    isPinnedQueueRunning,
    classifyPinnedTargetClient,
    summarizePinnedQueueClient,
    getAddonStatusMeta,
    getWeatherMeta,
    formatLocalHHmm,
    formatForecastLocalTime,
    formatCountdownMin,
    getTaskPrefTarget,
    getMegaPrefTarget,
    extractActiveRaids,
    filterUpcomingForecastWindows,
    matchesDexSearchQuery,
    getFilteredNeedXpEvo,
    buildAutoUpClipboardText,
    buildPriorityClipboardText,
    buildSaveExportText,
    filterMegaItems,
    renderGuideQuickLaunchCardHtml,
    renderMegaSnapshotCardHtml,
    renderUndergroundAutoCardHtml,
    renderAddonControlCardHtml,
    renderAutoFarmTabHtml,
    renderSnacksConsoleHtml,
    renderAutoUpConsoleHtml,
    patchTabRootHtml,
    filterAndSortUpPickerMons,
    resolveMonSpriteUrl,
    renderMonAvatarHtml,
    refreshPilotConfig,
    savePilotConfigPatch,
    togglePilotRunning,
    renderAutoLineupCardHtml,
    renderAutoLineupTabHtml,
    renderToolsTabHtml,
    renderUndergroundTabHtml,
    renderLiveUndergroundSectionHtml,
    renderUgLootTileHtml,
    resolveUgIconUrl,
    formatUgDuration,
    formatUgEtaClock,
    summarizeLiveUndergroundSlot,
    tickUndergroundLiveDom,
    defaultUgPlan,
    normalizeUgPlan,
    refreshUgPlan,
    runUgPlan,
    updateUgPlanConfig,
    dispatchUgPlan,
    renderLiveWorldStripHtml,
    renderForecast72hCardHtml,
    renderPriorityTabHtml,
    renderMegasTabHtml,
    renderDexTabHtml,
    renderSettingsTabHtml,
    hasExtensionRuntime,
    openGuideTab,
    loadQolPrefs,
    saveQolPrefs,
    triggerQolAction,
    refreshBackups,
    copyBackupSlot,
    deleteBackupSlot,
    previewLineupWithBans,
    refreshAddonRuntime,
    requestSetAddonMode,
    startPinnedQueue,
    stopPinnedQueue,
    syncPinnedTargetsToEngine,
    updateAddonCfgSwitch,
    updateAddonGuardParam,
    pushAutoUpQueue,
    pullSaveFromGameTab,
    importJsonText,
    saveAlertPrefs,
    saveAutoLineupPrefs,
    setAutoLineupMaster,
    setAutoLineupMode,
    clearSave,
    evaluateAlertsNow,
    resetAlertsNow,
    togglePinTarget,
    toggleIgnoreTarget,
    clearUserPrefs,
    recomputePlan,
    renderAll,
    renderActiveTab,
    switchTab,
    syncPredictViewerSave,
    selectPredictViewer,
    openPredictView
  });
})(typeof window !== "undefined" ? window : globalThis);
