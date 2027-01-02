/* Poke'Catch Unified MV3 — Service Worker All-Mode Battle Team Solver
 * Pure zero-DOM UMD / Service Worker module (globalThis.PcgTeamSolver).
 *
 * Consumes (loaded prior via importScripts in unified background.js):
 *  - globalThis.POKECATCH_MODEL       (companion/engine/model-data.js)
 *  - globalThis.POKECATCH_SIM_ENGINE  (companion/engine/sim-engine.js)
 *  - globalThis.GuideModels           (companion/engine/guide-models.js)
 *  - globalThis.POKECATCH_RAID_MODEL  (companion/engine/raid-model.js)
 *  - globalThis.MegaDexOverlay        (src/mega-dex-addon/overlay-v06292.js)
 *
 * Guarantees:
 *  - Zero window / document usage (100% MV3 Service Worker safe).
 *  - Strict pre-solve eligibility filtering BEFORE any (id, shiny) deduplication.
 *  - Exact UID preservation & post-solve legality verification for all 13 #evt-pick modes.
 *  - In-memory LRU cache (max 40 entries) for <2ms repeat solves.
 */
(function (root, factory) {
  "use strict";
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.PcgTeamSolver = api;
  }
})(typeof self !== "undefined" ? self : globalThis, function (root) {
  "use strict";

  const LRU_MAX = 40;

  // Exact 6-region tuples matching GuideModels.collection (expects `.id`, `.start`, `.end`)
  const REGIONS_6 = Object.freeze([
    Object.freeze({ id: "kanto",  start: 1,   end: 151 }),
    Object.freeze({ id: "johto",  start: 152, end: 251 }),
    Object.freeze({ id: "hoenn",  start: 252, end: 386 }),
    Object.freeze({ id: "sinnoh", start: 387, end: 493 }),
    Object.freeze({ id: "unova",  start: 494, end: 649 }),
    Object.freeze({ id: "kalos",  start: 650, end: 721 })
  ]);

  const REGION_ZH = Object.freeze({
    kanto: "关都",
    johto: "城都",
    hoenn: "丰缘",
    sinnoh: "神奥",
    unova: "合众",
    kalos: "卡洛斯"
  });

  const TYPE_ZH = Object.freeze({
    normal: "一般", fire: "火", water: "水", electric: "电", grass: "草", ice: "冰",
    fighting: "格斗", poison: "毒", ground: "地面", flying: "飞行", psychic: "超能力",
    bug: "虫", rock: "岩石", ghost: "幽灵", dragon: "龙", dark: "恶", steel: "钢", fairy: "妖精"
  });

  const THEME_ZH = Object.freeze({
    flooded: "淹水溶洞",
    volcanic: "火山溶洞",
    crystal: "水晶溶洞",
    shadowy: "幽暗溶洞",
    ancient: "远古遗迹",
    lush: "繁茂溶洞",
    industrial: "工业溶洞",
    frozen: "冰封溶洞",
    ossuary: "骸骨溶洞",
    hideout: "巢穴溶洞",
    meteor: "陨石溶洞",
    tunnels: "幽邃矿道"
  });

  const TASTE_ZH = Object.freeze({
    atk: "辣(物攻)",
    def: "酸(物防)",
    spa: "涩(特攻)",
    spd: "苦(特防)",
    spe: "甜(速度)",
    all: "全味"
  });

  const ROMAN = Object.freeze(["", "I", "II", "III", "IV", "V"]);

  // All 8 Tuesday Legendary Mega Raids belong to Kalos for cross-region link quarantine
  const TUESDAY_MEGA_IDS = Object.freeze([
    71501, 71502, 73801, 73811, 73821, 73831, 73841, 77191
  ]);
  const TUESDAY_MEGA_SET = new Set(TUESDAY_MEGA_IDS);

  // All 10 Chapter Weather Mega Raids -> exact chapter region (not always baseId's region!)
  const MEGA_CHAPTER_REG = Object.freeze({
    70181: "kanto",
    70801: "kanto",
    71301: "johto",
    73101: "hoenn",
    73191: "hoenn",
    73341: "hoenn",
    73591: "hoenn",
    73621: "hoenn",
    74601: "sinnoh",
    74481: "kalos"
  });

  // LegendZone forms with hasElite === false (only Normal tier 0 or Chroma ★ tier 6)
  const NO_ELITE_BOSS_SET = new Set([
    38601, 38602, 38603,
    64901, 64902, 64903, 64904
  ]);

  // All 16 Pokéblock Boss species IDs (matching raid-model.js rotation table)
  const ALL_BLOC_BOSS_IDS = Object.freeze([
    143, 217, 463, 631, 317, 89, 518, 321,
    71, 450, 306, 604, 473, 297, 214, 279
  ]);
  const BLOC_BOSS_SET = new Set(ALL_BLOC_BOSS_IDS);

  const ALT_FORM_NAMES = Object.freeze({
    17201: "刺刺耳皮丘",
    35101: "飘浮泡泡 (太阳的样子)",
    35102: "飘浮泡泡 (雨水的样子)",
    35103: "飘浮泡泡 (雪云的样子)",
    38601: "代欧奇希斯·攻击",
    38602: "代欧奇希斯·防御",
    38603: "代欧奇希斯·速度",
    41201: "结草儿 (砂土蓑衣)",
    41202: "结草儿 (垃圾蓑衣)",
    41301: "结草贵妇 (砂土蓑衣)",
    41302: "结草贵妇 (垃圾蓑衣)",
    42101: "樱花儿 (晴天形态)",
    42201: "无壳海兔 (东海)",
    42301: "海兔兽 (东海)",
    47901: "加热洛托姆",
    47902: "清洗洛托姆",
    47903: "结冰洛托姆",
    47904: "旋转洛托姆",
    47905: "切割洛托姆",
    48701: "骑拉帝纳·起源",
    49201: "谢米·天空",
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
    64101: "龙卷云·灵兽",
    64201: "雷电云·灵兽",
    64501: "土地云·灵兽",
    64601: "暗黑酋雷姆",
    64602: "焰白酋雷姆",
    64801: "美洛耶塔·舞步",
    64901: "盖诺赛克特·水流",
    64902: "盖诺赛克特·闪电",
    64903: "盖诺赛克特·火焰",
    64904: "盖诺赛克特·冰冻",
    66801: "火炎狮 (雌性的样子)",
    67801: "超能妙喵 (雌性的样子)",
    68101: "坚盾剑怪 (刀剑形态)",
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

  const MODE_ALIASES = Object.freeze({
    boss: "legend",
    cave: "underground",
    raid: "shiny_raid",
    world_shield: "wb_shield",
    world_capture: "wb_capture"
  });

  const TASTE_STATS = Object.freeze(["atk", "def", "spa", "spd", "spe"]);
  const WEEKDAY_TASTE_SET = new Set(TASTE_STATS);

  // Exact live v0.6.32 17 Arceus plate types mapped to form IDs 49301..49317
  const ARCEUS_PLATE_TYPES = Object.freeze([
    "fire", "water", "grass", "electric", "ice", "fighting", "poison", "ground",
    "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"
  ]);
  const ARCEUS_PLATE_TYPE_SET = new Set(ARCEUS_PLATE_TYPES);

  // Exact live v0.6.32 outdoor LegendZones (no explicit `weather` property and not indoor)
  const OUTDOOR_LEGEND_ZONES = Object.freeze({
    151:   Object.freeze({ zone: "Île Lointaine",   reg: "kanto",  bg: "forest" }),
    250:   Object.freeze({ zone: "Tour Carillon",   reg: "johto",  bg: "mountain" }),
    251:   Object.freeze({ zone: "Bois aux Chênes", reg: "johto",  bg: "forest" }),
    384:   Object.freeze({ zone: "Pilier Céleste",  reg: "hoenn",  bg: "mountain" }),
    386:   Object.freeze({ zone: "Île Aurore",      reg: "hoenn",  bg: "forest" }),
    38601: Object.freeze({ zone: "Île Aurore",      reg: "hoenn",  bg: "forest" }),
    38602: Object.freeze({ zone: "Île Aurore",      reg: "hoenn",  bg: "forest" }),
    38603: Object.freeze({ zone: "Île Aurore",      reg: "hoenn",  bg: "forest" }),
    483:   Object.freeze({ zone: "Colonnes Lances", reg: "sinnoh", bg: "mountain" }),
    484:   Object.freeze({ zone: "Colonnes Lances", reg: "sinnoh", bg: "mountain" }),
    492:   Object.freeze({ zone: "Paradis Fleuri",  reg: "sinnoh", bg: "forest" }),
    49201: Object.freeze({ zone: "Paradis Fleuri",  reg: "sinnoh", bg: "forest" }),
    494:   Object.freeze({ zone: "Île Liberté",     reg: "unova",  bg: "beach" }),
    640:   Object.freeze({ zone: "Forêt d'Empoigne",reg: "unova",  bg: "forest" }),
    643:   Object.freeze({ zone: "Tour Dragospire", reg: "unova",  bg: "mountain" }),
    644:   Object.freeze({ zone: "Tour Dragospire", reg: "unova",  bg: "mountain" }),
    645:   Object.freeze({ zone: "Autel Abondance", reg: "unova",  bg: "prairie" }),
    64501: Object.freeze({ zone: "Autel Abondance", reg: "unova",  bg: "prairie" })
  });

  // Exact live v0.6.32 CONFIG.WEATHER hourly schedule & type multipliers
  const WEATHER_SLOT_MS = 3600000;
  const WEATHER_CHANCE = 0.54;
  const WEATHER_CLIMATES = Object.freeze({
    prairie:  Object.freeze({ rain: 2, sun: 2, storm: 0.5 }),
    town:     Object.freeze({ rain: 2, sun: 1 }),
    forest:   Object.freeze({ rain: 3, sun: 1, storm: 0.5 }),
    lake:     Object.freeze({ rain: 3, sun: 1, storm: 1 }),
    pier:     Object.freeze({ rain: 3, sun: 1, storm: 1 }),
    beach:    Object.freeze({ sun: 3, rain: 1, storm: 0.5 }),
    mountain: Object.freeze({ rain: 2, sun: 1, snow: 1, storm: 0.5 })
  });
  const WEATHER_REGION_OFF = Object.freeze({
    kanto: Object.freeze(["sun"]),
    johto: Object.freeze(["sun"])
  });
  const WEATHER_REGION_WEIGHTS = Object.freeze({
    sinnoh: Object.freeze({
      all: Object.freeze({ sun: 0.5 }),
      mountain: Object.freeze({ snow: 2 })
    })
  });
  const WEATHER_DAYLIGHT_ONLY = new Set(["sun"]);
  const WEATHER_DMG_TABLE = Object.freeze({
    rain:     Object.freeze({ water: 1.1, fire: 0.9 }),
    storm:    Object.freeze({ water: 1.1, electric: 1.1, fire: 0.9 }),
    sun:      Object.freeze({ fire: 1.1, water: 0.9 }),
    fog:      Object.freeze({ ghost: 1.1 }),
    blizzard: Object.freeze({ ice: 1.1, fire: 0.9 }),
    psyche:   Object.freeze({ psychic: 1.1 }),
    gale:     Object.freeze({ flying: 1.1 })
  });
  const NIGHT_DMG_TYPES = new Set(["ghost", "dark"]);

  // Exact live v0.6.32 CONFIG.RAID.PLACES weather & CONFIG.RAID.BOSS.ADJ table
  const RAID_TYPE_WEATHER = Object.freeze({
    water: "rain",
    electric: "storm",
    fire: "sun",
    grass: "sun",
    ice: "snow",
    ground: "sand",
    rock: "sand",
    steel: "sand"
  });
  const RAID_BOSS_ADJ = Object.freeze({
    1: 0.88, 19: 0.9, 23: 0.83, 24: 0.86, 29: 0.79, 30: 0.84, 31: 0.77, 32: 0.79, 33: 0.79, 34: 0.79,
    39: 0.88, 40: 0.89, 43: 0.73, 44: 0.82, 45: 0.89, 56: 0.83, 57: 0.9, 66: 0.74, 67: 0.73, 68: 0.88,
    73: 0.84, 80: 0.89, 83: 0.87, 84: 0.87, 86: 0.81, 88: 0.66, 89: 0.85, 96: 0.74, 97: 0.77, 103: 0.86,
    107: 0.84, 108: 0.78, 115: 0.76, 118: 0.92, 122: 0.88, 128: 0.83, 130: 0.94, 133: 0.83, 143: 0.84,
    147: 0.88, 161: 0.71, 162: 0.87, 185: 0.68, 199: 0.89, 206: 0.8, 209: 0.83, 210: 0.85, 211: 0.86,
    216: 0.84, 217: 0.71, 218: 0.83, 220: 0.86, 221: 0.84, 224: 0.85, 230: 0.74, 236: 0.88, 241: 0.78,
    261: 0.76, 262: 0.89, 287: 0.76, 288: 0.9, 289: 0.76, 294: 0.92, 295: 0.89, 296: 0.79, 297: 0.87,
    300: 0.84, 302: 0.81, 327: 0.92, 328: 0.74, 335: 0.89, 338: 0.83, 348: 0.92, 355: 0.84, 356: 0.79,
    363: 0.89, 371: 0.91, 372: 0.95, 374: 0.91, 375: 0.93, 393: 0.82, 394: 0.86, 395: 0.88, 398: 0.84,
    399: 0.84, 438: 0.86, 442: 0.93, 452: 0.88, 463: 0.88, 473: 0.89, 477: 0.83, 499: 0.9, 506: 0.88,
    507: 0.94, 517: 0.86, 518: 0.91, 554: 0.79, 559: 0.81, 562: 0.78, 563: 0.86, 590: 0.93, 607: 0.73,
    608: 0.84, 609: 0.89, 610: 0.89, 618: 0.92, 621: 0.69, 622: 0.79, 626: 0.78, 628: 0.85, 674: 0.95,
    690: 0.65, 691: 0.93, 692: 0.92, 696: 0.78, 697: 0.84, 708: 0.81, 709: 0.81
  });

  const FRIEND_GIFT_LEVELS = Object.freeze([1, 15, 40, 80]);
  const FRIEND_STAT_BONUS = Object.freeze([1.03, 1.06, 1.1, 1.15]);
  const FRIEND_LOOT_BONUS = Object.freeze([0.03, 0.06, 0.1, 0.15]);
  const FRIEND_LEND_MAX_PER_FRIEND = 3;

  const SAFE_ROUND_CAP = 60.0;

  // In-memory LRU cache (insertion order via Map: oldest at head, newest at tail)
  const lruCache = new Map();
  let cacheHits = 0;
  let cacheMisses = 0;

  // Single-entry last-save parse/collection fast cache to avoid reparsing identical rawSave strings
  let lastRawSaveEntry = null;

  function getDeps() {
    const model = root.POKECATCH_MODEL || root.POKECATCH_MODEL_DATA || null;
    const sim = root.POKECATCH_SIM_ENGINE || null;
    const guide = root.GuideModels || null;
    const raid = root.POKECATCH_RAID_MODEL || null;
    const overlay = root.MegaDexOverlay || null;
    return { model, sim, guide, raid, overlay };
  }

  function groupOfReg(reg) {
    if (!reg || typeof reg !== "string") return "";
    return reg === "kanto2" ? "johto" : reg;
  }

  function isNonMega70kFormId(id) {
    const n = Number(id);
    return (n >= 71001 && n <= 71003) || (n >= 71101 && n <= 71103) || n === 72001;
  }

  function isMegaSpeciesId(id, model, sim) {
    const n = Number(id);
    if (!Number.isFinite(n) || n <= 0 || isNonMega70kFormId(n)) return false;
    if (sim && typeof sim.isMegaId === "function") return Boolean(sim.isMegaId(n));
    if (model && model.megaStats) return Boolean(model.megaStats[n]);
    const ov = root.MegaDexOverlay;
    if (ov && typeof ov.isMegaId === "function") return Boolean(ov.isMegaId(n));
    const gm = root.POKECATCH_MODEL || root.POKECATCH_MODEL_DATA;
    if (gm && gm.megaStats) return Boolean(gm.megaStats[n]);
    return false;
  }

  function baseOf(id, model, sim) {
    const n = Number(id);
    if (!Number.isFinite(n) || n <= 0) return 0;
    if (isMegaSpeciesId(n, model, sim)) return Math.floor((n - 70000) / 10);
    if (n >= 90000) return 25;
    if (n > 1000) return Math.floor(n / 100);
    return n;
  }

  function regionOfBaseId(baseId) {
    const b = Number(baseId);
    for (let i = 0; i < REGIONS_6.length; i++) {
      if (b >= REGIONS_6[i].start && b <= REGIONS_6[i].end) return REGIONS_6[i].id;
    }
    return "";
  }

  function getMonDisplayName(id, model, sim, overlay) {
    const n = Number(id);
    if (!Number.isFinite(n) || n <= 0) return "#0";
    if (ALT_FORM_NAMES[n]) return ALT_FORM_NAMES[n];
    if (overlay && overlay.MEGAS_BY_ID && overlay.MEGAS_BY_ID[n] && overlay.MEGAS_BY_ID[n].name) {
      return overlay.MEGAS_BY_ID[n].name;
    }
    if (overlay && typeof overlay.speciesName === "function") {
      const sp = String(overlay.speciesName(n) || "").trim();
      if (sp && !sp.startsWith("#")) return sp;
    }
    const base = baseOf(n, model, sim);
    if (base && base !== n && overlay && typeof overlay.speciesName === "function") {
      const spBase = String(overlay.speciesName(base) || "").trim();
      if (spBase && !spBase.startsWith("#")) return spBase;
    }
    return `#${n}`;
  }

  function tasteSumOf(taste) {
    if (!taste || typeof taste !== "object") return 0;
    const up = taste.up && typeof taste.up === "object" ? taste.up : taste;
    let sum = 0;
    for (let i = 0; i < TASTE_STATS.length; i++) {
      const v = Number(up[TASTE_STATS[i]]);
      if (Number.isFinite(v) && v > 0) sum += Math.min(25, v);
    }
    return sum;
  }

  function fnv1aUpdate(h, str) {
    let hash = h >>> 0;
    for (let i = 0; i < str.length; i++) {
      hash = Math.imul(hash ^ str.charCodeAt(i), 16777619) >>> 0;
    }
    return hash;
  }

  function hashStrings(arr) {
    if (!arr || !arr.length) return "0";
    const sorted = Array.from(new Set(arr.map((x) => String(x)).filter(Boolean))).sort();
    let h1 = 2166136261;
    let h2 = 33554467;
    for (let i = 0; i < sorted.length; i++) {
      const s = sorted[i];
      h1 = fnv1aUpdate(h1, s);
      h1 = fnv1aUpdate(h1, "|");
      h2 = fnv1aUpdate(h2, s + ":" + i);
    }
    return `${sorted.length}:${h1.toString(36)}_${h2.toString(36)}`;
  }

  function isValidNum(v) {
    return v != null && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v));
  }

  // Live v0.6.32 a.DAYTIME uses the player's LOCAL OS clock (20:00–07:59 = night)
  // and applies NIGHT_DMG (ghost/dark x1.1) even indoors.
  function getLocalIsNight(nowMs) {
    const ts = isValidNum(nowMs) ? Number(nowMs) : Date.now();
    const h = new Date(ts).getHours();
    return h >= 20 || h < 8;
  }

  function resolveIsNight(req, nowMs) {
    if (req && req.isNight !== undefined && req.isNight !== null) return Boolean(req.isNight);
    if (req && req.night !== undefined && req.night !== null) return Boolean(req.night);
    return getLocalIsNight(nowMs);
  }

  function shiftDateKeyDays(dateKey, deltaDays) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || "").trim());
    if (!m) return String(dateKey || "");
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaDays, 12, 0, 0));
    const y = d.getUTCFullYear();
    const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    return `${y}-${mo}-${day}`;
  }

  function isParisDateWeekend(dateKey) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || "").trim());
    if (!m) return false;
    const wd = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0)).getUTCDay();
    return wd === 0 || wd === 6;
  }

  // Keep Europe/Paris strictly for daily server resets (BlocBoss day/weekday, Candy day, UG day, WB 18:00 wbDay).
  function getParisInfo(nowMs, overlay) {
    const ts = isValidNum(nowMs) ? Number(nowMs) : Date.now();
    try {
      const fmt = new Intl.DateTimeFormat("en-US", {
        timeZone: "Europe/Paris",
        weekday: "short",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      });
      const parts = fmt.formatToParts(new Date(ts));
      const map = {};
      for (const p of parts) map[p.type] = p.value;
      const hour = Number(map.hour) === 24 ? 0 : Number(map.hour);
      const minute = Number(map.minute) || 0;
      const dateKey = `${map.year}-${map.month}-${map.day}`;
      const wbDayKey = hour >= 18 ? dateKey : shiftDateKeyDays(dateKey, -1);
      return {
        dateKey,
        year: Number(map.year),
        month: Number(map.month),
        day: Number(map.day),
        hour,
        minute,
        weekday: map.weekday,
        isWeekend: map.weekday === "Sat" || map.weekday === "Sun",
        wbDayKey,
        isNight: getLocalIsNight(ts)
      };
    } catch (_) {
      if (overlay && typeof overlay.getParisTimeInfo === "function") {
        const info = overlay.getParisTimeInfo(ts);
        const h = Number(info.hour) || 0;
        return {
          dateKey: info.dateKey,
          hour: h,
          minute: 0,
          weekday: info.weekday,
          isWeekend: info.weekday === "Sat" || info.weekday === "Sun",
          wbDayKey: h >= 18 ? info.dateKey : shiftDateKeyDays(info.dateKey, -1),
          isNight: getLocalIsNight(ts)
        };
      }
      const d = new Date(ts);
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, "0");
      const day = String(d.getUTCDate()).padStart(2, "0");
      const h = (d.getUTCHours() + 1) % 24;
      const wd = d.getUTCDay();
      const dateKey = `${y}-${m}-${day}`;
      return {
        dateKey,
        hour: h,
        minute: d.getUTCMinutes(),
        weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][wd],
        isWeekend: wd === 0 || wd === 6,
        wbDayKey: h >= 18 ? dateKey : shiftDateKeyDays(dateKey, -1),
        isNight: getLocalIsNight(ts)
      };
    }
  }

  // Exact live v0.6.32 Paris 18:00 timestamp helper (matching a.WorldBoss.Le / E / H)
  function parisOffsetMs(ts) {
    const info = getParisInfo(ts, null);
    if (!info || !info.year) return 3600000;
    return Date.UTC(info.year, info.month - 1, info.day, info.hour, info.minute) - Math.floor(ts / 60000) * 60000;
  }

  function parisAt18Ms(y, m, d) {
    const approx = Date.UTC(y, m - 1, d, 18, 0, 0);
    return approx - parisOffsetMs(approx - parisOffsetMs(approx));
  }

  function parisShift18Ms(ts, deltaDays) {
    const info = getParisInfo(ts, null);
    if (!info || !info.year) return ts + deltaDays * 86400000;
    const shifted = new Date(Date.UTC(info.year, info.month - 1, info.day + deltaDays, 12, 0, 0));
    return parisAt18Ms(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate());
  }

  function shieldContext(save, req, nowMs, paris, model) {
    const wb = save?.wb, second = wb?.s2;
    const current = second && typeof second === "object" &&
      (wb.ed == null || second.ed == null || Number(wb.ed) === Number(second.ed));
    const two = req.two ?? Boolean(wb?.two || current);
    const record = two ? (current ? second : wb?.two ? wb : null) : wb;
    const wbFresh = resolveWbFreshness(record, req, nowMs, paris, model, wb?.fight?.first);
    const type = req.bossType ?? (two ? record?.type ?? record?.bossType : null);
    const bossType = req.two !== false && !wbFresh.stale && (type === "normal" || ARCEUS_PLATE_TYPE_SET.has(type)) ? type : null;
    const rawBoost = req.boost ?? record?.boost;
    return { record, wbFresh, two, bossType, boost: isValidNum(rawBoost) && Number(rawBoost) > 0 ? Number(rawBoost) : 1 };
  }

  function resolveWbFreshness(wb, req, nowMs, paris, model, first) {
    const perDay = model?.WORLDBOSS?.PER_DAY || 3;
    const shieldDays = model?.WORLDBOSS?.SHIELD_DAYS || 3;
    const wbDayKey = typeof req?.wbDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.wbDay.trim())
      ? req.wbDay.trim()
      : paris.wbDayKey;

    let liveEd = null;
    let liveDay = null;
    let livePhase = null;
    const firstMs = Number(wb?.fight?.first ?? first) || 0;
    if (firstMs > 0 && nowMs >= firstMs) {
      let ed = 1 + Math.floor((nowMs - firstMs) / 604800000);
      while (parisShift18Ms(firstMs, 7 * ed) <= nowMs) ed++;
      while (ed > 1 && parisShift18Ms(firstMs, 7 * (ed - 1)) > nowMs) ed--;
      liveEd = ed;
      const startMs = parisShift18Ms(firstMs, 7 * (ed - 1));
      const shieldEndMs = parisShift18Ms(startMs, shieldDays);
      if (nowMs < shieldEndMs) {
        livePhase = "shield";
        let dIdx = 0;
        while (dIdx < shieldDays - 1 && parisShift18Ms(startMs, dIdx + 1) <= nowMs) dIdx++;
        liveDay = dIdx;
      } else {
        livePhase = "gone";
      }
    }

    let stale = false;
    if (wb) {
      if (req?.wbEd != null && wb.ed != null && Number(wb.ed) !== Number(req.wbEd)) {
        stale = true;
      }
      if (req?.wbDay != null && wb.day != null && String(wb.day) !== String(req.wbDay)) {
        stale = true;
      }
      if (typeof wb.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(wb.day.trim()) && wb.day.trim() !== wbDayKey) {
        stale = true;
      }
      if (typeof wb.wbDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(wb.wbDay.trim()) && wb.wbDay.trim() !== wbDayKey) {
        stale = true;
      }
      // Live Paris 18:00 shield day/edition boundary check (matching a.WorldBoss.T)
      if (!stale && req?.wbDay == null && req?.wbEd == null && livePhase === "shield") {
        if (wb.ed != null && Number(wb.ed) !== liveEd) {
          stale = true;
        } else if (isValidNum(wb.day) && Number(wb.day) !== liveDay) {
          stale = true;
        }
      }
    }

    const doneToday = stale || !wb
      ? 0
      : Math.max(0, Math.min(perDay, Math.floor(Number(wb.n) || 0)));

    return {
      stale,
      doneToday,
      wbDay: wbDayKey,
      liveEd,
      liveDay,
      livePhase
    };
  }

  // Exact live v0.6.32 a.WEATHER hourly outdoor schedule hash (FNV-1a + Murmur3 finalizer)
  function weatherHash01(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    }
    h ^= h >>> 16;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function resolveLiveHourlyWeather(zoneMeta, nowMs, isNight) {
    if (!zoneMeta || !zoneMeta.bg) return null;
    const baseClimate = WEATHER_CLIMATES[zoneMeta.bg];
    if (!baseClimate) return null;
    const weights = Object.assign({}, baseClimate);
    const reg = zoneMeta.reg || "";
    const offList = WEATHER_REGION_OFF[reg];
    if (offList) {
      for (let i = 0; i < offList.length; i++) delete weights[offList[i]];
    }
    const regWeights = WEATHER_REGION_WEIGHTS[reg];
    if (regWeights) {
      const layers = [regWeights.all, regWeights[zoneMeta.bg]];
      for (let li = 0; li < layers.length; li++) {
        const layer = layers[li];
        if (!layer) continue;
        for (const [wk, mult] of Object.entries(layer)) {
          if (weights[wk]) weights[wk] *= mult;
        }
      }
    }
    const entries = Object.entries(weights).filter(([wk, w]) => w > 0 && !(isNight && WEATHER_DAYLIGHT_ONLY.has(wk)));
    if (!entries.length) return null;

    const ts = isValidNum(nowMs) ? Number(nowMs) : Date.now();
    const slot = Math.floor(ts / WEATHER_SLOT_MS);
    const key = String(zoneMeta.zone || "");
    let streak = 0;
    while (streak < 64 && weatherHash01(`${key}|${slot - streak}`) < WEATHER_CHANCE) {
      streak++;
    }
    if (streak % 2 === 0) return null;

    let total = 0;
    for (let i = 0; i < entries.length; i++) total += entries[i][1];
    let r = weatherHash01(`${slot}|${key}`) * total;
    for (let i = 0; i < entries.length; i++) {
      r -= entries[i][1];
      if (r <= 0) return entries[i][0];
    }
    return entries[0][0];
  }

  function resolveBossWeather(bossId, zone, req, nowMs, isNight) {
    if (req && req.weather !== undefined) {
      const raw = req.weather;
      if (raw === null || raw === "") return null;
      const clean = String(raw).trim().toLowerCase();
      if (!clean || clean === "clear" || clean === "none") return null;
      return clean;
    }
    if (zone && typeof zone.weather === "string" && zone.weather.trim()) {
      return zone.weather.trim().toLowerCase();
    }
    const outdoorMeta = OUTDOOR_LEGEND_ZONES[bossId] || null;
    if (outdoorMeta || (zone && zone.weather === undefined)) {
      return resolveLiveHourlyWeather(outdoorMeta || { zone: String(bossId), reg: "", bg: "prairie" }, nowMs, isNight);
    }
    return null;
  }

  function withZoneWeather(sim, bossId, weather, fn) {
    const z = sim && typeof sim.zoneInfo === "function" ? sim.zoneInfo(bossId) : null;
    if (!z || Object.isFrozen(z) || z.weather === weather) {
      return fn();
    }
    const prevWeather = z.weather;
    const hadOwn = Object.prototype.hasOwnProperty.call(z, "weather");
    z.weather = weather;
    try {
      return fn();
    } finally {
      if (hadOwn) z.weather = prevWeather;
      else delete z.weather;
    }
  }

  function wilsonCi95(wins, runs) {
    const n = Math.max(0, Math.floor(Number(runs) || 0));
    if (n <= 0) return { low: 0, high: 0 };
    const k = Math.max(0, Math.min(n, Math.floor(Number(wins) || 0)));
    const p = k / n;
    const z = 1.959963984540054;
    const z2 = z * z;
    const denom = 1 + z2 / n;
    const center = (p + z2 / (2 * n)) / denom;
    const margin = (z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / denom;
    return {
      low: Number((Math.max(0, center - margin) * 100).toFixed(1)),
      high: Number((Math.min(1, center + margin) * 100).toFixed(1))
    };
  }

  function hasOwnedNormalMegaStone(save, stoneKey) {
    if (!save || !stoneKey) return false;
    const g = save.mega && typeof save.mega === "object" ? save.mega.g : null;
    if (!g || typeof g !== "object" || !(stoneKey in g)) return false;
    const entry = g[stoneKey];
    if (Array.isArray(entry)) {
      const ready = Math.max(0, Math.floor(Number(entry[0]) || 0));
      const used = Math.max(0, Math.floor(Number(entry[1]) || 0));
      return (ready + used) > 0;
    }
    return Boolean(entry);
  }

  function resolveChapterMegaShiny(bossId, zone, tier, save, req, model) {
    const isMch = Boolean(zone && zone.mch && tier === 0);
    if (!isMch) return { bossShiny: tier >= 6, bossShinyChance: tier >= 6 ? 1 : 0 };
    const mchMeta = model?.megaChapterRaids?.[bossId] || model?.megaChapterRaids?.[String(bossId)] || null;
    const stoneKey = mchMeta?.key || (typeof zone.mch === "string" ? zone.mch : null);
    const alwaysShiny = Number(bossId) === 74481 || Boolean(mchMeta?.shiny);
    const ownedNormal = hasOwnedNormalMegaStone(save, stoneKey);
    const defaultShiny = alwaysShiny || ownedNormal;
    const bossShiny = req && req.bossShiny !== undefined && req.bossShiny !== null
      ? Boolean(req.bossShiny)
      : defaultShiny;
    const bossShinyChance = defaultShiny ? 1 : (model?.MEGA_CHAPTER?.SHINY ?? 0.1);
    return { bossShiny, bossShinyChance };
  }

  // Exact live v0.6.32 Underground remaining Arceus plates:
  // 17 - owned plate items (save.under.plates) - owned Arceus plate forms (49301..49317) - in-flight slot plates
  function computeRemainingPlates(save) {
    const owned = new Set();
    const platesObj = save?.under?.plates;
    if (platesObj && typeof platesObj === "object") {
      for (const [k, v] of Object.entries(platesObj)) {
        if (v && ARCEUS_PLATE_TYPE_SET.has(k)) owned.add(k);
      }
    }
    const markMonId = (id) => {
      const n = Number(id);
      if (n >= 49301 && n <= 49317) {
        const t = ARCEUS_PLATE_TYPES[n - 49301];
        if (t) owned.add(t);
      }
    };
    const boxMons = Array.isArray(save?.mons) ? save.mons : [];
    for (let i = 0; i < boxMons.length; i++) if (boxMons[i]) markMonId(boxMons[i].id);
    const slots = Array.isArray(save?.under?.slots) ? save.under.slots : [];
    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i];
      if (!sl) continue;
      if (Array.isArray(sl.mons)) {
        for (let j = 0; j < sl.mons.length; j++) if (sl.mons[j]) markMonId(sl.mons[j].id);
      }
      const lootArr = Array.isArray(sl.res?.loot) ? sl.res.loot : [];
      for (let j = 0; j < lootArr.length; j++) {
        const row = lootArr[j];
        const items = Array.isArray(row) ? row : [row];
        for (let k = 0; k < items.length; k++) {
          const it = items[k];
          if (it && it.k === "plate" && typeof it.type === "string" && ARCEUS_PLATE_TYPE_SET.has(it.type)) {
            owned.add(it.type);
          }
        }
      }
    }
    const penMons = Array.isArray(save?.pension?.mons) ? save.pension.mons : [];
    for (let i = 0; i < penMons.length; i++) {
      const p = penMons[i];
      if (p) markMonId(p.mon?.id ?? p.id);
    }
    if (save?.tradeOut?.mon) markMonId(save.tradeOut.mon.id);
    if (save?.tradeIn?.mon) markMonId(save.tradeIn.mon.id);
    for (const e of (save?.worldOuts || [])) if (e?.mon) markMonId(e.mon.id);
    for (const e of (save?.mktOut || [])) if (e?.mon) markMonId(e.mon.id);
    return Math.max(0, ARCEUS_PLATE_TYPES.length - owned.size);
  }

  function resolveBlocTaste(req, blocMeta, dayKey, isWeekend) {
    const rawTaste = typeof req?.taste === "string" ? req.taste.trim().toLowerCase() : "";
    const savedTaste = typeof blocMeta?.taste === "string" ? blocMeta.taste.trim().toLowerCase() : "";
    if (isWeekend) {
      return WEEKDAY_TASTE_SET.has(rawTaste) ? rawTaste : "all";
    }
    // Weekday (Mon–Fri): NEVER default to "all"
    if (WEEKDAY_TASTE_SET.has(rawTaste)) return rawTaste;
    if (blocMeta && blocMeta.day === dayKey && WEEKDAY_TASTE_SET.has(savedTaste)) return savedTaste;
    return "atk";
  }

  function unpackRawSave(rawSave, guide) {
    if (!rawSave) return null;
    let obj = rawSave;
    if (typeof obj === "string") {
      const trimmed = obj.trim();
      if (!trimmed) return null;
      try {
        obj = JSON.parse(trimmed);
      } catch (_) {
        return null;
      }
    }
    if (!obj || typeof obj !== "object") return null;
    if (obj.localStorage && obj.localStorage["gachamon-save-v1"] != null) {
      const inner = obj.localStorage["gachamon-save-v1"];
      if (typeof inner === "string") {
        try {
          obj = JSON.parse(inner);
        } catch (_) {
          return null;
        }
      } else if (inner && typeof inner === "object") {
        obj = inner;
      }
    }
    const unpacked = guide && typeof guide.unpack === "function" ? guide.unpack(obj) : obj;
    if (!unpacked || typeof unpacked !== "object" || !Array.isArray(unpacked.mons)) {
      return null;
    }
    return unpacked;
  }

  function readTowerTopFloor(tower) {
    if (!tower || typeof tower !== "object") return 0;
    const raw = (tower.best && typeof tower.best === "object" ? tower.best.floor : tower.best)
      ?? tower.top
      ?? tower.maxFloor
      ?? 0;
    return Math.max(0, Math.floor(Number(raw) || 0));
  }

  function readBlocLastMeta(save) {
    const last = save?.bloc?.last && typeof save.bloc.last === "object" ? save.bloc.last : null;
    const legacy = save?.blocInfo && typeof save.blocInfo === "object" ? save.blocInfo : null;
    return {
      day: last?.day ?? legacy?.day ?? null,
      boss: last?.boss ?? legacy?.boss ?? null,
      taste: last?.taste ?? legacy?.taste ?? null
    };
  }

  function computeSaveSig(save) {
    let h1 = 2166136261;
    let h2 = 16777619;
    const feed = (s) => {
      h1 = fnv1aUpdate(h1, s);
      h2 = fnv1aUpdate(h2, s + ";");
    };
    const mons = Array.isArray(save.mons) ? save.mons : [];
    const badges = Array.isArray(save.adv?.badges) ? save.adv.badges : [];
    const arceusU = Boolean(save.wb?.live || save.seen?.[493] || save.dex?.[493] || (save.under?.plates && Object.keys(save.under.plates).length));
    const remPlates = computeRemainingPlates(save);
    feed(`n:${mons.length}|lk:${save.link?.to || ""}|bd:${badges.join(",")}|as:${save.autoSwitch === false ? 0 : 1}|ub:${Math.max(Number(save.under?.top) || 0, Number(save.under?.best) || 0)}|ut:${Number(save.under?.top) || 0}|sd:${save.under?.stoneDry || 0}|al:${arceusU ? 1 : 0}|rp:${remPlates}|cl:${save.candy?.last?.type || ""}`);

    if (save.mega?.g && typeof save.mega.g === "object") {
      feed("mg:" + JSON.stringify(save.mega.g));
    }
    if (save.fl?.fp && typeof save.fl.fp === "object") {
      feed("fp:" + JSON.stringify(save.fl.fp));
    }

    for (let i = 0; i < mons.length; i++) {
      const m = mons[i];
      if (!m) continue;
      const t = m.taste;
      const tSig = t ? JSON.stringify(t) : "";
      const bSig = Array.isArray(m.ban) && m.ban.length ? m.ban.join(",") : "";
      feed(`${m.uid || ""}:${m.id}:${m.level || 1}:${m.rank || 0}:${m.shiny ? 1 : 0}:${m.reg || ""}:${tSig}:${bSig}:${isBorrowedMon(m) ? 1 : 0}`);
    }

    // Borrowed members can change without affecting the player's own box.
    if (save.fl?.copies) feed("borrow:" + JSON.stringify(save.fl.copies));
    feed("loans:" + JSON.stringify([save.fl?.day, save.fl?.used, save._pccFriends]));
    feed("board:" + JSON.stringify([save.adv?.unlocked, save.under?.next, save.eventTeams]));

    // Include Battle Tower best floor and paused run state so tower solves never read stale cache.
    if (save.tower && typeof save.tower === "object") {
      const tBest = readTowerTopFloor(save.tower);
      const tRun = save.tower.run && typeof save.tower.run === "object" ? save.tower.run : null;
      const tRunMons = tRun && Array.isArray(tRun.mons)
        ? tRun.mons.map((m) => (m ? `${m.uid || ""}:${m.src || ""}:${m.id || 0}:${m.hp ?? ""}:${m.status || ""}:${Array.isArray(m.ban) ? m.ban.join(",") : ""}` : "")).join("|")
        : "";
      feed(`tw:${tBest}|${tRun ? `${tRun.week || ""}:${tRun.floor || 0}:${tRunMons}` : ""}`);
    }

    // Include exact shiny dex IDs (affects regional shinyBonus)
    const dex = save.dex || {};
    const dexKeys = Object.keys(dex);
    for (let i = 0; i < dexKeys.length; i++) {
      const k = dexKeys[i];
      if (dex[k]?.shiny && (dex[k].caught ?? 1) > 0) feed(`sx:${k}`);
    }

    // Include busy pools & daily cooldowns
    const ugSlots = Array.isArray(save.under?.slots) ? save.under.slots : [];
    for (let i = 0; i < ugSlots.length; i++) {
      const sl = ugSlots[i];
      if (Array.isArray(sl?.team)) feed("team:" + JSON.stringify(sl.team));
      if (!sl || !Array.isArray(sl.mons)) continue;
      for (let j = 0; j < sl.mons.length; j++) {
        const m = sl.mons[j];
        if (m) feed(`ug:${m.uid}:${m.id}:${m.rank || 0}:${m.shiny ? 1 : 0}`);
      }
    }
    const penMons = Array.isArray(save.pension?.mons) ? save.pension.mons : [];
    for (let i = 0; i < penMons.length; i++) {
      const m = penMons[i]?.mon || penMons[i];
      if (m) feed(`pn:${m.uid}:${m.id}:${m.rank || 0}`);
    }
    if (save.tradeOut?.mon?.uid) feed(`to:${save.tradeOut.mon.uid}`);
    if (save.tradeIn?.mon?.uid) feed(`ti:${save.tradeIn.mon.uid}`);
    for (const e of save.worldOuts || []) if (e?.mon?.uid) feed(`wo:${e.mon.uid}`);
    for (const e of save.mktOut || []) if (e?.mon?.uid) feed(`mk:${e.mon.uid}`);

    if (save.candy?.best != null) {
      feed(`cb:${typeof save.candy.best === "object" ? JSON.stringify(save.candy.best) : save.candy.best}`);
    }
    if (save.candy?.run) {
      feed(`cr:${save.candy.run.type || ""}:${save.candy.run.floor || 0}`);
      for (const cm of save.candy.run.mons || []) {
        if (cm?.src) feed(`cs:${cm.src}`);
      }
    }
    const blocMeta = readBlocLastMeta(save);
    if (blocMeta.day || blocMeta.taste || blocMeta.boss != null) {
      feed(`bl:${blocMeta.day || ""}:${blocMeta.boss ?? ""}:${blocMeta.taste || ""}`);
    }
    if (save.under?.used && typeof save.under.used === "object") {
      feed(`ud:${save.under.day || ""}:${hashStrings(Array.from(collectUsedKeys(save.under.used)))}`);
    }
    for (const wb of [save.wb, save.wb?.s2]) {
      if (!wb || typeof wb !== "object") continue;
      feed("wb:" + JSON.stringify([wb.ed, wb.day, wb.wbDay, wb.fight?.first, wb.n, wb.two, wb.type, wb.bossType, wb.boost, wb.used]));
    }
    return `${mons.length}_${h1.toString(36)}_${h2.toString(36)}`;
  }

  function prepareSave(rawSave, guide) {
    if (typeof rawSave === "string" && lastRawSaveEntry && lastRawSaveEntry.rawStr === rawSave) {
      return lastRawSaveEntry;
    }
    const save = unpackRawSave(rawSave, guide);
    if (!save) return null;
    const saveSig = computeSaveSig(save);
    if (lastRawSaveEntry && lastRawSaveEntry.saveSig === saveSig) {
      if (typeof rawSave === "string") lastRawSaveEntry.rawStr = rawSave;
      return lastRawSaveEntry;
    }
    const inBox = new Set();
    for (let i = 0; i < save.mons.length; i++) {
      const u = save.mons[i]?.uid;
      if (u != null && u !== "") inBox.add(String(u));
    }
    const entry = {
      rawStr: typeof rawSave === "string" ? rawSave : null,
      save,
      coll: null,
      saveSig,
      inBox,
      ensureCollection() {
        if (!this.coll) this.coll = guide.collection(this.save, REGIONS_6);
        return this.coll;
      }
    };
    lastRawSaveEntry = entry;
    return entry;
  }

  function resolveBossTargetReg(mode, bossId, req, model, sim) {
    if (req && typeof req.reg === "string" && req.reg.trim()) {
      return groupOfReg(req.reg.trim());
    }
    if (mode === "wb_capture") return "sinnoh";
    if (mode === "megaraid" || TUESDAY_MEGA_SET.has(bossId)) return "kalos";
    if (mode === "megachapter" || MEGA_CHAPTER_REG[bossId]) return MEGA_CHAPTER_REG[bossId] || "kalos";
    const base = baseOf(bossId, model, sim);
    return regionOfBaseId(base);
  }

  function collectUsedKeys(obj) {
    const out = new Set();
    if (!obj) return out;
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        if (obj[i] != null && obj[i] !== "") out.add(String(obj[i]));
      }
      return out;
    }
    if (typeof obj === "object") {
      const keys = Object.keys(obj);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = obj[k];
        if (v !== false && v !== 0 && v != null) out.add(String(k));
      }
    }
    return out;
  }

  function physUidOf(sp) {
    if (!sp) return "";
    const raw = sp.sourceUid != null && sp.sourceUid !== "" ? String(sp.sourceUid) : String(sp.uid || "");
    return raw.replace(/:unequip$/, "");
  }

  function isSpecBetter(a, b) {
    if (!b) return true;
    if (a.rank !== b.rank) return a.rank > b.rank;
    if (a.level !== b.level) return a.level > b.level;
    if (a.shinyBonus !== b.shinyBonus) return a.shinyBonus > b.shinyBonus;
    if (a._tasteSum !== b._tasteSum) return a._tasteSum > b._tasteSum;
    if (Boolean(a.unmegaNeeded) !== Boolean(b.unmegaNeeded)) return !a.unmegaNeeded;
    return false;
  }

  function arceusBanned(opts) {
    return opts.disallowArceus || opts.mode === "wb_capture" || opts.mode === "wb_shield";
  }

  function isArceusChallenge(req, mode = req.mode) {
    return mode === "wb_capture" || mode === "wb_shield" || req.key === "zone:493" ||
      Number(req.zoneId) === 493 || baseOf(req.bossId) === 493;
  }

  function isBorrowedMon(m) {
    return Boolean(m.isLent || m.is_lent || m.borrowed || m.lent || m._borrowed ||
      String(m.uid || "").startsWith("f:") || String(m.sourceUid || "").startsWith("f:"));
  }

  function isArceus(id) {
    const n = Number(id);
    return n === 493 || (Number.isInteger(n) && n >= 49300 && n <= 49317);
  }

  /**
   * Strict Pre-Solve Eligibility & UID-Preservation Pipeline
   * Filters BEFORE any (id, shiny) deduplication so a free duplicate's exact UID is never shadowed by a busy copy.
   */
  function buildEligibleSpecs(prepared, opts) {
    const { save, inBox } = prepared;
    const coll = typeof prepared.ensureCollection === "function" ? prepared.ensureCollection() : prepared.coll;
    const {
      mode,
      model,
      sim,
      targetReg,
      linkMode, // "match" | "exclude" | "none"
      dedupSingleTeam,
      allowUnequipMega,
      parisDay,
      wbUsedSet,
      lockedSet,
      excludeSet
    } = opts;
    const allowUnequip = Boolean(allowUnequipMega);

    const candyRunSrcSet = new Set();
    if (mode === "underground" && Array.isArray(save.candy?.run?.mons)) {
      for (let i = 0; i < save.candy.run.mons.length; i++) {
        const src = save.candy.run.mons[i]?.src;
        if (src != null && src !== "") candyRunSrcSet.add(String(src));
      }
    }

    const underUsedSet =
      mode === "underground" && save.under?.day === parisDay
        ? collectUsedKeys(save.under?.used)
        : new Set();
    // godRest applies across forms of the same colour. Only today's departed
    // box members and active bays count, never arbitrary user exclusions.
    const restingGods = new Set();
    if (mode === "underground") {
      for (const m of save.mons) {
        if (m && underUsedSet.has(String(m.uid)) && isArceus(m.id)) restingGods.add(Boolean(m.shiny));
      }
      const slots = Array.isArray(save.under?.slots) ? save.under.slots : [];
      for (const slot of slots) {
        if (!Array.isArray(slot?.mons)) continue;
        for (const m of slot.mons) if (isArceus(m?.id)) restingGods.add(Boolean(m.shiny));
      }
    }

    const linkTo =
      save.link && typeof save.link.to === "string" && save.link.to.trim()
        ? groupOfReg(save.link.to.trim())
        : "";

    const rawEligible = [];
    const seenUid = new Set();
    const collMons = Array.isArray(coll?.mons) ? coll.mons : [];

    for (let i = 0; i < collMons.length; i++) {
      const m = collMons[i];
      if (!m || m.uid == null || m.uid === "") continue;
      const uid = String(m.uid);
      if (seenUid.has(uid)) continue;
      if (!inBox.has(uid)) continue;
      if (m.activity) continue;
      if (lockedSet.has(uid) || excludeSet.has(uid)) continue;
      if (candyRunSrcSet.has(uid)) continue;
      if (underUsedSet.has(uid)) continue;
      if (wbUsedSet?.has(uid)) continue;

      const id = Number(m.id);
      if (!Number.isInteger(id) || !sim.monInfo(id)) continue;
      if (isArceus(id) && (arceusBanned(opts) || restingGods.has(Boolean(m.shiny)))) continue;

      if (linkTo) {
        const monReg = groupOfReg(m.reg);
        if (linkMode === "match" && targetReg) {
          if ((linkTo === targetReg) !== (monReg === linkTo)) continue;
        } else if (linkMode === "exclude") {
          if (monReg === linkTo) continue;
        }
      }

      const canShiny = typeof sim.canBeShiny === "function" ? sim.canBeShiny(id) : id !== 90225;
      const shiny = Boolean(m.shiny) && canShiny;
      const level = Math.max(1, Math.min(100, Math.floor(Number(m.level) || 1)));
      const rank = Math.max(0, Math.min(5, Math.floor(Number(m.rank) || 0)));
      const shinyBonus = shiny ? (Number.isFinite(Number(m.shinyBonus)) ? Number(m.shinyBonus) : 0.1) : 0;
      const taste = m.taste && typeof m.taste === "object" ? m.taste : null;
      const ban = Array.isArray(m.ban) && m.ban.length ? m.ban.slice() : null;

      seenUid.add(uid);
      const baseSpec = {
        uid,
        sourceUid: uid,
        id,
        level,
        rank,
        shiny,
        shinyBonus,
        godStat: m.godStat,
        taste,
        ban,
        reg: m.reg || "",
        unmegaNeeded: false,
        _tasteSum: tasteSumOf(taste),
        _instanceKey: "uid:" + uid
      };
      rawEligible.push(baseSpec);

      if (allowUnequip && isMegaSpeciesId(id, model, sim) && !TUESDAY_MEGA_SET.has(id)) {
        const baseId = baseOf(id, model, sim);
        if (baseId > 0 && baseId !== id && sim.monInfo(baseId)) {
          const baseCanShiny = typeof sim.canBeShiny === "function" ? sim.canBeShiny(baseId) : baseId !== 90225;
          rawEligible.push({
            ...baseSpec,
            uid: `${uid}:unequip`,
            sourceUid: uid,
            id: baseId,
            shiny: Boolean(m.shiny) && baseCanShiny,
            unmegaNeeded: true,
            _instanceKey: `uid:${uid}:unequip`
          });
        }
      }
    }

    if (!dedupSingleTeam) {
      return rawEligible;
    }

    // Single-team dedup by `${id}:${shiny?1:0}` keeping highest (rank, level, shinyBonus, tasteSum).
    // When allowUnequipMega is on, also retain a synthetic :unequip base variant if strictly stronger than any real base copy.
    const bestReal = new Map();
    const bestUnequip = new Map();
    for (let i = 0; i < rawEligible.length; i++) {
      const sp = rawEligible[i];
      const key = `${sp.id}:${sp.shiny ? 1 : 0}`;
      const bucket = sp.unmegaNeeded ? bestUnequip : bestReal;
      const prev = bucket.get(key);
      if (isSpecBetter(sp, prev)) {
        bucket.set(key, sp);
      }
    }
    if (!allowUnequip || !bestUnequip.size) {
      return Array.from(bestReal.values());
    }
    const out = Array.from(bestReal.values());
    for (const [key, sp] of bestUnequip.entries()) {
      const realCopy = bestReal.get(key);
      if (!realCopy || isSpecBetter(sp, realCopy)) {
        out.push(sp);
      }
    }
    return out;
  }

  function normalizeStrategy(_req) {
    return "safe";
  }

  function parseFriendFpEntry(rawVal, since) {
    if (Array.isArray(rawVal)) {
      const n = Number(rawVal[0]);
      if (!Number.isFinite(n) || n <= 0) return 0;
      const entrySince = rawVal.length >= 2 && rawVal[1] != null ? Number(rawVal[1]) : NaN;
      if (since > 0 && Number.isFinite(entrySince) && entrySince > 0 && entrySince !== since) {
        return 0;
      }
      return Math.floor(n);
    }
    const n = Number(rawVal);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  function computeFriendGiftLevel(totalPts, levels) {
    const lvls = Array.isArray(levels) && levels.length ? levels : FRIEND_GIFT_LEVELS;
    const pts = Math.max(0, Number(totalPts) || 0);
    let lvl = 0;
    for (let i = 0; i < lvls.length; i++) {
      if (pts >= lvls[i]) lvl = i + 1;
    }
    return lvl;
  }

  function normalizeFriendLendOffers(rawFriends, save, parisDay, deps, opts) {
    if (!rawFriends) return [];
    const { sim, model } = deps || getDeps();
    if (!sim) return [];
    const lockedSet = opts && opts.lockedSet ? opts.lockedSet : new Set();
    const excludeSet = opts && opts.excludeSet ? opts.excludeSet : new Set();
    const giftLevels = model?.FRIENDS?.LEVELS || FRIEND_GIFT_LEVELS;
    const statBonusTable = model?.FRIENDS?.BONUS || FRIEND_STAT_BONUS;
    const lootBonusTable = model?.FRIENDS?.LOOT || FRIEND_LOOT_BONUS;

    const flUsed =
      save && save.fl && typeof save.fl === "object" && (!save.fl.day || save.fl.day === parisDay) && save.fl.used && typeof save.fl.used === "object"
        ? save.fl.used
        : {};
    const saveFlFp =
      save && save.fl && typeof save.fl === "object" && save.fl.fp && typeof save.fl.fp === "object"
        ? save.fl.fp
        : {};
    const usedCountByFriend = Object.create(null);
    for (const [usedUid, flag] of Object.entries(flUsed)) {
      if (!flag || !String(usedUid).startsWith("f:")) continue;
      const secondColon = usedUid.indexOf(":", 2);
      const fUid = secondColon > 2 ? usedUid.slice(2, secondColon) : "";
      if (fUid) usedCountByFriend[fUid] = (usedCountByFriend[fUid] || 0) + 1;
    }

    const rawList = Array.isArray(rawFriends)
      ? rawFriends
      : Array.isArray(rawFriends.list)
        ? rawFriends.list
        : Array.isArray(rawFriends.friends)
          ? rawFriends.friends
          : Array.isArray(rawFriends.offers)
            ? rawFriends.offers
            : [];

    const offers = [];
    const seenUid = new Set();

    function pushOffer(rawMon, fromUid, friendName, statMult, lootBonus) {
      if (!rawMon || typeof rawMon !== "object") return;
      const id = Math.floor(Number(rawMon.id) || 0);
      const info = Number.isInteger(id) && id > 0 ? sim.monInfo(id) : null;
      if (!info) return;
      // Live v0.6.32 FriendLend forbids lending Legendaries / Mythicals
      if (info.l) return;
      const uid = rawMon.uid && String(rawMon.uid).startsWith("f:")
        ? String(rawMon.uid)
        : (fromUid && rawMon.u != null ? `f:${fromUid}:${rawMon.u}` : "");
      if (!uid || !/^f:[^:]+:.+/.test(uid) || seenUid.has(uid)) return;
      if (lockedSet.has(uid) || excludeSet.has(uid)) return;
      if (flUsed[uid]) return;
      if (fromUid && (usedCountByFriend[fromUid] || 0) >= FRIEND_LEND_MAX_PER_FRIEND) return;

      const canShiny = typeof sim.canBeShiny === "function" ? sim.canBeShiny(id) : (id !== 90225 && id !== 90125);
      const shiny = Boolean(rawMon.shiny) && canShiny;
      const level = Math.max(1, Math.min(100, Math.floor(Number(rawMon.level) || 1)));
      const rank = Math.max(0, Math.min(5, Math.floor(Number(rawMon.rank) || 0)));
      const maxShinyBonus = model?.combat?.SHINY_DEX?.MAX ?? model?.SHINY_DEX?.MAX ?? 0.2;
      const defaultShinyBonus = model?.combat?.SHINY_STAT_BONUS ?? model?.SHINY_STAT_BONUS ?? 0.1;
      const hasRawSb =
        rawMon.sb !== undefined &&
        rawMon.sb !== null &&
        rawMon.sb !== "" &&
        Number.isFinite(Number(rawMon.sb)) &&
        Number(rawMon.sb) >= 0;
      const rawSbNum = hasRawSb ? Number(rawMon.sb) : null;
      const hasExplicitShinyBonus =
        rawMon.shinyBonus !== undefined &&
        rawMon.shinyBonus !== null &&
        rawMon.shinyBonus !== "" &&
        Number.isFinite(Number(rawMon.shinyBonus));
      const shinyBonus = shiny
        ? (hasRawSb
            ? Math.min(maxShinyBonus, rawSbNum / 100)
            : (hasExplicitShinyBonus
                ? Math.max(0, Math.min(maxShinyBonus, Number(rawMon.shinyBonus)))
                : defaultShinyBonus))
        : 0;
      const taste = rawMon.taste && typeof rawMon.taste === "object" ? rawMon.taste : null;
      // Idempotent statMult: respect pre-computed statMult from content-sync/bg-companion without double-counting
      const rawMonStatMult = Number(rawMon.statMult ?? rawMon.stat_mult);
      const friendStatMult = Number(statMult);
      const effStatMult = Math.max(
        1,
        Number.isFinite(rawMonStatMult) && rawMonStatMult > 0 ? rawMonStatMult : 1,
        Number.isFinite(friendStatMult) && friendStatMult > 0 ? friendStatMult : 1
      );
      const rawMonLoot = Number(rawMon.lootBonus ?? rawMon.loot_bonus);
      const friendLoot = Number(lootBonus);
      const effLootBonus = Math.max(
        0,
        Number.isFinite(rawMonLoot) ? rawMonLoot : 0,
        Number.isFinite(friendLoot) ? friendLoot : 0
      );

      seenUid.add(uid);
      offers.push({
        uid,
        id,
        level,
        rank,
        shiny,
        ...(shiny && hasRawSb ? { sb: rawSbNum } : {}),
        shinyBonus,
        taste,
        ban: null,
        reg: regionOfBaseId(baseOf(id, model, sim)),
        isLent: true,
        lentFrom: fromUid || String(rawMon.lent?.from || rawMon.from || ""),
        lentName: friendName || String(rawMon.lent?.name || ""),
        statMult: effStatMult,
        lootBonus: effLootBonus,
        _tasteSum: tasteSumOf(taste),
        _instanceKey: "uid:" + uid
      });
    }

    for (let i = 0; i < rawList.length; i++) {
      const entry = rawList[i];
      if (!entry || typeof entry !== "object") continue;
      // Direct pre-normalized offer object
      if (entry.id != null && (String(entry.uid || "").startsWith("f:") || entry.isLent || entry.is_lent)) {
        const fromUid = String(entry.uid || "").split(":")[1] || String(entry.lentFrom || entry.from || entry.lent?.from || "");
        const since = Number(entry.since ?? entry.lent?.since) || 0;
        const fpOut = fromUid ? parseFriendFpEntry(saveFlFp[fromUid], since) : 0;
        let preMult = Number(entry.statMult ?? entry.stat_mult);
        if (!Number.isFinite(preMult) || preMult <= 0) preMult = 1;
        let preLoot = Number(entry.lootBonus ?? entry.loot_bonus);
        if (!Number.isFinite(preLoot) || preLoot < 0) preLoot = 0;
        if (entry.pts != null || entry.fpIn != null || entry.totalPts != null) {
          const basePts = Math.max(0, Math.floor(Number(entry.pts) || 0));
          const fpIn = parseFriendFpEntry(entry.fpIn, since);
          const mergedFpOut = entry.fpOut != null ? Math.max(parseFriendFpEntry(entry.fpOut, since), fpOut) : fpOut;
          const totalPts = entry.totalPts != null && Number.isFinite(Number(entry.totalPts))
            ? Math.max(Number(entry.totalPts), basePts + fpIn + mergedFpOut)
            : (basePts + fpIn + mergedFpOut);
          const lvl = computeFriendGiftLevel(totalPts, giftLevels);
          if (lvl > 0) {
            preMult = Math.max(preMult, statBonusTable[lvl - 1] || 1);
            preLoot = Math.max(preLoot, lootBonusTable[lvl - 1] || 0);
          }
        }
        pushOffer(entry, fromUid, String(entry.lentName || entry.lent?.name || ""), preMult, preLoot);
        continue;
      }
      // Accepted friend object with `.lend` array
      if (entry.status && entry.status !== "accepted") continue;
      const fromUid = String(entry.uid || "").trim();
      if (!fromUid) continue;
      const since = Number(entry.since) || 0;
      const basePts = Math.max(0, Math.floor(Number(entry.pts) || 0));
      const fpIn = parseFriendFpEntry(entry.fpIn, since);
      const fpOutSave = parseFriendFpEntry(saveFlFp[fromUid], since);
      const fpOut = entry.fpOut != null ? Math.max(parseFriendFpEntry(entry.fpOut, since), fpOutSave) : fpOutSave;
      const computedTotal = basePts + fpIn + fpOut;
      const totalPts = entry.totalPts != null && Number.isFinite(Number(entry.totalPts))
        ? Math.max(Number(entry.totalPts), computedTotal)
        : computedTotal;
      const lvl = computeFriendGiftLevel(totalPts, giftLevels);
      const computedStatMult = lvl > 0 ? (statBonusTable[lvl - 1] || 1) : 1;
      const computedLootBonus = lvl > 0 ? (lootBonusTable[lvl - 1] || 0) : 0;
      const preStatMult = Number(entry.statMult ?? entry.stat_mult);
      const preLootBonus = Number(entry.lootBonus ?? entry.loot_bonus);
      const statMult = Math.max(computedStatMult, Number.isFinite(preStatMult) && preStatMult > 0 ? preStatMult : 1);
      const lootBonus = Math.max(computedLootBonus, Number.isFinite(preLootBonus) && preLootBonus >= 0 ? preLootBonus : 0);
      const lendArr = Array.isArray(entry.lend) ? entry.lend : [];
      for (let j = 0; j < lendArr.length; j++) {
        pushOffer(lendArr[j], fromUid, String(entry.name || ""), statMult, lootBonus);
      }
    }

    return offers;
  }

  function computeStrategyScore(simMetrics, teamSize, _strategy) {
    const sm = simMetrics && typeof simMetrics === "object" ? simMetrics : {};
    let wr = Number(sm.winRate ?? sm.win_rate);
    if (!Number.isFinite(wr)) wr = 0;
    if (wr > 1) wr = wr / 100;
    wr = Math.max(0, Math.min(1, wr));

    const avgTurns = Math.max(0, Number(sm.avgTurns ?? sm.avg_rounds) || 0);
    const avgKOs = Math.max(0, Number(sm.avgKOs ?? sm.avgKOsPerTrainer) || 0);
    const avgBossHpLeft = Number.isFinite(Number(sm.avgBossHpLeft ?? sm.avg_enemy_remaining_hp_pct))
      ? Math.max(0, Math.min(1, Number(sm.avgBossHpLeft ?? sm.avg_enemy_remaining_hp_pct)))
      : (1 - wr);
    const stallRate = Math.max(0, Number(sm.stallRate ?? sm.stall_rate) || 0);
    const size = Math.max(1, Number(teamSize) || 6);
    const survivorRatio = Math.max(0, Math.min(1, (size - avgKOs) / size));

    let score = wr * 100.0 + 35.0 * (1.0 - avgBossHpLeft);
    score += 1.5 * survivorRatio;
    score -= 0.015 * Math.min(avgTurns, SAFE_ROUND_CAP) * wr;
    score -= 2.0 * stallRate;
    return score;
  }

  function diffTeamStatusBans(save, squad, deps, options) {
    const { model, sim, overlay } = deps || getDeps();
    const opts = options && typeof options === "object" ? options : {};
    const night = Boolean(opts.night);
    const isBloc = Boolean(opts.isBloc);
    const moveNames = (model && model.moveNames) || {};
    const labelMove = (k) => ({ key: k, nameZh: moveNames[k] || k });
    const liveBansByUid = Object.create(null);

    if (opts.liveBansByUid && typeof opts.liveBansByUid === "object") {
      for (const [k, v] of Object.entries(opts.liveBansByUid)) {
        liveBansByUid[String(k)] = Array.isArray(v) ? v.map(String).filter(Boolean) : [];
      }
    } else if (save && Array.isArray(save.mons)) {
      for (let i = 0; i < save.mons.length; i++) {
        const m = save.mons[i];
        if (!m || m.uid == null) continue;
        liveBansByUid[String(m.uid)] = Array.isArray(m.ban) ? m.ban.map(String).filter(Boolean) : [];
      }
    }

    const items = [];
    const liveByUid = Object.create(null);
    const optByUid = Object.create(null);

    for (let i = 0; i < (squad || []).length; i++) {
      const sp = squad[i];
      if (!sp || (sp.uid == null && sp.sourceUid == null)) continue;
      const uid = physUidOf(sp);
      if (!uid) continue;
      const isLent = Boolean(sp.isLent || sp.is_lent || uid.startsWith("f:"));
      if (isLent) {
        liveByUid[uid] = [];
        optByUid[uid] = [];
        continue;
      }

      const learnedStatusKeys = new Set();
      const learnedDamagingKeys = new Set();
      let poolLoaded = false;
      if (sim && typeof sim.buildMovePool === "function") {
        try {
          const fullPool = sim.buildMovePool(sp.id, sp.level || 100, null, night, null);
          if (fullPool && typeof fullPool === "object" && (Array.isArray(fullPool.sts) || Array.isArray(fullPool.dmg))) {
            poolLoaded = true;
            for (const mv of (fullPool.sts || [])) {
              const key = mv && (mv.key || mv.k) ? String(mv.key || mv.k).trim() : "";
              if (key) learnedStatusKeys.add(key);
            }
            for (const mv of (fullPool.dmg || [])) {
              const key = mv && (mv.key || mv.k) ? String(mv.key || mv.k).trim() : "";
              if (key) learnedDamagingKeys.add(key);
            }
          }
        } catch (_) {
          // Ignore move pool introspection errors
        }
      }

      const rawLiveBans = Array.isArray(liveBansByUid[uid]) ? liveBansByUid[uid] : [];
      const rawLiveSet = new Set(rawLiveBans);
      const recommendedBans = Array.isArray(sp.recommendedBan)
        ? sp.recommendedBan.map(String)
        : !isBloc && poolLoaded && learnedDamagingKeys.size && learnedStatusKeys.size
          ? Array.from(learnedStatusKeys)
          : Array.isArray(sp.ban) ? sp.ban.map(String) : [];

      const liveStatusSet = new Set(rawLiveBans.filter((k) => (poolLoaded ? learnedStatusKeys.has(k) : true)));
      const optStatusSet = new Set(recommendedBans.filter((k) => (poolLoaded ? learnedStatusKeys.has(k) : true)));
      const optDamagingSet = isBloc
        ? new Set(recommendedBans.filter((k) => learnedDamagingKeys.has(k)))
        : new Set();

      const toBan = Array.from(optStatusSet).filter((k) => !liveStatusSet.has(k)).sort();
      const toUnban = Array.from(liveStatusSet).filter((k) => !optStatusSet.has(k)).sort();
      const toUnbanDamaging = Array.from(
        new Set(rawLiveBans.filter((k) => learnedDamagingKeys.has(k) && !optStatusSet.has(k) && !optDamagingSet.has(k)))
      ).sort();
      const toBanDamagingBloc = isBloc
        ? Array.from(optDamagingSet).filter((k) => !rawLiveSet.has(k)).sort()
        : [];

      liveByUid[uid] = Array.from(rawLiveSet);
      optByUid[uid] = Array.from(new Set([...optStatusSet, ...optDamagingSet]));

      if (toBan.length || toUnban.length || toUnbanDamaging.length || toBanDamagingBloc.length) {
        items.push({
          uid,
          id: Number(sp.id),
          nameZh: getMonDisplayName(sp.id, model, sim, overlay),
          toBan: toBan.map(labelMove),
          toUnban: toUnban.map(labelMove),
          toUnbanDamaging: toUnbanDamaging.map(labelMove),
          toBanDamagingBloc: toBanDamagingBloc.map(labelMove)
        });
      }
    }

    return { items, liveByUid, optByUid };
  }

  function buildPausedTowerRunSpecFromSave(save, deps, opts) {
    const run = save && save.tower && typeof save.tower === "object" ? save.tower.run : null;
    if (!run || !Array.isArray(run.mons) || !run.mons.length) return null;
    const weekKey = opts && opts.weekKey ? String(opts.weekKey) : null;
    if (weekKey && run.week && String(run.week) !== weekKey) return null;

    const startFloor = Math.max(1, Math.trunc(Number(run.floor) || 1));
    if (startFloor <= 1 && !run.mons.some((m) => m && (m.hp != null || m.status))) {
      return null;
    }

    const { model, sim } = deps || getDeps();
    const seenBase = new Set();
    const box = [];
    for (let i = 0; i < run.mons.length; i++) {
      const mon = run.mons[i];
      if (!mon || typeof mon !== "object") continue;
      const speciesId = Math.trunc(Number(mon.id) || 0);
      if (!Number.isInteger(speciesId) || speciesId <= 0) continue;
      if (sim && typeof sim.monInfo === "function" && !sim.monInfo(speciesId)) continue;
      const groupKey = baseOf(speciesId, model, sim) || speciesId;
      if (seenBase.has(groupKey)) continue;
      seenBase.add(groupKey);

      const entry = {
        id: speciesId,
        level: Math.min(100, Math.max(1, Math.trunc(Number(mon.level) || 1))),
        rank: Math.max(0, Math.min(5, Math.trunc(Number(mon.rank) || 0))),
        shiny: Boolean(mon.shiny),
        taste: mon.taste && mon.taste.h ? { h: String(mon.taste.h), up: mon.taste.up ? Object.assign({}, mon.taste.up) : {} } : null,
        ban: Array.isArray(mon.ban) ? mon.ban.map(String).filter(Boolean) : [],
        uid: String(mon.uid || ""),
        sourceUid: String(mon.src || mon.uid || "")
      };
      if (mon.hp != null) entry.hp = Math.max(0, Math.trunc(Number(mon.hp) || 0));
      if (typeof mon.status === "string" && mon.status) {
        entry.status = mon.status;
        const sleepTurns = Math.trunc(Number(mon.sleep) || 0);
        const bitVal = Math.trunc(Number(mon.bit) || 0);
        const stCap = Math.trunc(Number(mon.stCap ?? mon.st_cap) || 0);
        if (sleepTurns > 0) entry.sleep = sleepTurns;
        if (bitVal > 0) entry.bit = bitVal;
        if (stCap > 0) entry.stCap = stCap;
      }
      box.push(entry);
    }

    if (!box.length) return null;
    const minLevel = Math.max(1, Math.min(100, 40 + startFloor * 2) - 10);
    return {
      week: run.week || null,
      startFloor,
      preserveFirstN: box.length,
      aliveCount: box.filter((e) => (e.hp == null || e.hp > 0) && e.level >= minLevel).length,
      totalCount: box.length,
      box
    };
  }

  /**
   * Post-solve legality double-check: verifies every UID is in box, unlocked, distinct,
   * and respects universal (max 1 Mega, SINGLE_FORMS, TEAM_APART) & Elite (maxLeg:1, no normal+shiny dup) rules.
   */
  function validateTeamLegality(specs, opts) {
    const { sim, inBox, lockedSet, excludeSet, elite, maxLeg, maxSize, maxFriends } = opts;
    const valid = [];
    const seenPhysUid = new Set();
    const effMaxLeg = maxLeg !== undefined ? maxLeg : (elite ? 1 : Infinity);
    const limit = maxSize > 0 ? maxSize : Infinity;
    const friendLimit = isArceusChallenge(opts) ? 0 : (maxFriends !== undefined ? maxFriends : 1);
    let friendCount = 0;

    for (let i = 0; i < (specs || []).length && valid.length < limit; i++) {
      const sp = specs[i];
      if (!sp || (sp.uid == null && sp.sourceUid == null)) continue;
      if (arceusBanned(opts) && isArceus(sp.id)) continue;
      const physUid = physUidOf(sp);
      if (!physUid) continue;
      if (seenPhysUid.has(physUid)) continue;
      const isLent = isBorrowedMon(sp);
      if (isLent) {
        if (friendCount >= friendLimit) continue;
      } else if (inBox && !inBox.has(physUid)) {
        continue;
      }
      if (lockedSet && (lockedSet.has(physUid) || (sp.uid != null && lockedSet.has(String(sp.uid))))) continue;
      if (excludeSet && (excludeSet.has(physUid) || (sp.uid != null && excludeSet.has(String(sp.uid))))) continue;
      if (
        sim &&
        typeof sim.isLegalAddition === "function" &&
        !sim.isLegalAddition(valid, sp, {
          elite: Boolean(elite),
          maxLeg: effMaxLeg,
          allowMultiMega: false,
          allowDupSpecies: false
        })
      ) {
        continue;
      }
      seenPhysUid.add(physUid);
      if (isLent) friendCount++;
      valid.push(sp);
    }
    return valid;
  }

  function toSlotDto(sp, model, sim, overlay, extra) {
    const id = Number(sp.id);
    const baseId = baseOf(id, model, sim);
    const physUid = physUidOf(sp);
    const canShiny = sim && typeof sim.canBeShiny === "function" ? sim.canBeShiny(id) : id !== 90225;
    const ext = extra && typeof extra === "object" ? extra : {};
    const rawDmgPct = ext.dmgPct;
    const dmgPct = rawDmgPct !== undefined && rawDmgPct !== null && Number.isFinite(Number(rawDmgPct))
      ? Math.max(0, Math.min(100, Math.round(Number(rawDmgPct))))
      : null;
    const banArr = Array.isArray(ext.ban)
      ? ext.ban.map(String).filter(Boolean)
      : Array.isArray(sp.recommendedBan)
        ? sp.recommendedBan.map(String).filter(Boolean)
        : Array.isArray(sp.ban)
          ? sp.ban.map(String).filter(Boolean)
          : [];
    const dto = {
      uid: physUid,
      sourceUid: physUid,
      id,
      baseId,
      name: getMonDisplayName(id, model, sim, overlay),
      level: Math.max(1, Math.min(100, Math.floor(Number(sp.level) || 1))),
      rank: Math.max(0, Math.min(5, Math.floor(Number(sp.rank) || 0))),
      shiny: Boolean(sp.shiny) && canShiny,
      dmgPct,
      unmegaNeeded: Boolean(sp.unmegaNeeded),
      ban: banArr
    };
    if (ext.wbPower !== undefined && ext.wbPower !== null && Number.isFinite(Number(ext.wbPower))) {
      dto.wbPower = Math.round(Number(ext.wbPower));
    }
    if (sp.isLent || sp.is_lent || physUid.startsWith("f:")) {
      dto.isLent = true;
      dto.lentFrom = String(sp.lentFrom || sp.from || "");
      dto.lentName = String(sp.lentName || "");
      dto.lootBonus = Number(sp.lootBonus) || 0;
      dto.statMult = Number(sp.statMult) || 1;
    }
    return dto;
  }

  function cloneSlotDto(s) {
    const copy = Object.assign({}, s);
    if (Array.isArray(s.ban)) copy.ban = s.ban.slice();
    return copy;
  }

  function cloneResultWithMeta(res, ms, cached) {
    const metaCopy = Object.assign({}, res.meta || {}, {
      ms: Number(ms.toFixed(2)),
      cached: Boolean(cached)
    });
    if (Array.isArray(metaCopy.waves)) {
      metaCopy.waves = metaCopy.waves.map((w) => Object.assign({}, w, {
        uids: Array.isArray(w.uids) ? w.uids.slice() : [],
        slots: Array.isArray(w.slots) ? w.slots.map(cloneSlotDto) : []
      }));
    }
    return {
      ok: Boolean(res.ok),
      mode: res.mode,
      size: res.size,
      uids: Array.isArray(res.uids) ? res.uids.slice() : [],
      slots: Array.isArray(res.slots) ? res.slots.map(cloneSlotDto) : [],
      summary: res.summary || "",
      meta: metaCopy,
      ...(Array.isArray(res.statusBanDiff) ? { statusBanDiff: res.statusBanDiff.slice() } : {}),
      ...(res.pausedTowerRun ? { pausedTowerRun: res.pausedTowerRun } : {}),
      ...(res.error ? { error: res.error } : {})
    };
  }

  function lruGet(key) {
    if (!lruCache.has(key)) return null;
    const val = lruCache.get(key);
    lruCache.delete(key);
    lruCache.set(key, val);
    return val;
  }

  function lruSet(key, val) {
    if (lruCache.has(key)) {
      lruCache.delete(key);
    } else if (lruCache.size >= LRU_MAX) {
      const oldestKey = lruCache.keys().next().value;
      if (oldestKey !== undefined) lruCache.delete(oldestKey);
    }
    lruCache.set(key, val);
  }

  function clearCache() {
    lruCache.clear();
    lastRawSaveEntry = null;
    cacheHits = 0;
    cacheMisses = 0;
  }

  function getCacheStats() {
    return { size: lruCache.size, max: LRU_MAX, hits: cacheHits, misses: cacheMisses };
  }

  // ============================================================================
  // Individual Battle Mode Solvers
  // ============================================================================

  // Verify candidate ban diffs via paired-seed simulation so we NEVER recommend
  // toBan / toUnban / toUnbanDamaging that hurts WR or floor.
  function cloneSquadWithMonBan(squad, targetPhysUid, newBanArr) {
    return squad.map((sp) => {
      if (physUidOf(sp) !== targetPhysUid) return sp;
      return Object.assign({}, sp, {
        ban: Array.isArray(newBanArr) && newBanArr.length ? newBanArr.slice() : null
      });
    });
  }

  function buildFilteredBanDiff(rawBanDiff, validSquad, evalWithSquad, isImproved) {
    if (!rawBanDiff || !Array.isArray(rawBanDiff.items) || !rawBanDiff.items.length) {
      return rawBanDiff || { items: [], liveByUid: Object.create(null), optByUid: Object.create(null) };
    }
    const keptItems = [];
    const optByUid = Object.assign(Object.create(null), rawBanDiff.optByUid || {});
    for (let i = 0; i < rawBanDiff.items.length; i++) {
      const item = rawBanDiff.items[i];
      const uid = String(item.uid || "");
      if (!uid) continue;
      const liveBan = Array.isArray(rawBanDiff.liveByUid?.[uid]) ? rawBanDiff.liveByUid[uid].slice() : [];
      const optBan = Array.isArray(rawBanDiff.optByUid?.[uid]) ? rawBanDiff.optByUid[uid].slice() : [];
      const trialSquad = cloneSquadWithMonBan(validSquad, uid, optBan);
      let trialMetric = null;
      try {
        trialMetric = evalWithSquad(trialSquad);
      } catch (_) {
        trialMetric = null;
      }
      if (trialMetric && isImproved(trialMetric)) {
        keptItems.push(item);
      } else {
        // Revert to live bans so slots[].ban and statusBanDiff never suggest a harmful change
        optByUid[uid] = liveBan;
      }
    }
    return {
      items: keptItems,
      liveByUid: rawBanDiff.liveByUid || Object.create(null),
      optByUid
    };
  }

  // The picker and optimizer must use the same target and difficulty.
  function resolveBossBattle(mode, req, { model, sim }) {
    const requestedId = Number(req.bossId);
    const worldForm = Number.isInteger(requestedId) && requestedId >= 49300 && requestedId <= 49317;
    const targetId = mode === "wb_capture" && !worldForm ? 493 : requestedId;
    // The normal plate alias has no separate dex entry in the live tables.
    const bossId = mode === "wb_capture" && targetId === 49300 && !sim.monInfo(targetId) ? 493 : targetId;
    if (!Number.isInteger(bossId) || !sim.monInfo(bossId)) {
      return { ok: false, mode, error: `无效的首领编号: ${req.bossId}` };
    }

    const zone = typeof sim.zoneInfo === "function" ? sim.zoneInfo(bossId) : null;
    const hasBoss = typeof sim.hasBoss === "function" ? sim.hasBoss(bossId) : Boolean(zone);
    if (mode !== "event" && !hasBoss) {
      const reason = `编号 #${bossId} 无可模拟的首领/章节Mega战斗区域（如游戏城/任务/满阶奖励获取）`;
      return {
        ok: false,
        unsupported: true,
        reason,
        mode,
        error: reason
      };
    }

    let effectiveMode = mode;
    if (mode === "legend" && (Number(req.zoneId) >= 9000000 || zone?.mch)) {
      effectiveMode = "megachapter";
    } else if (mode === "legend" && (TUESDAY_MEGA_SET.has(bossId) || zone?.mega)) {
      effectiveMode = "megaraid";
    }

    let tier = 0;
    let elite = false;
    let maxLeg = 6;
    let tierLabel = "普通捕获";

    if (effectiveMode === "megaraid") {
      const rawTier = req.rawTier != null ? Number(req.rawTier) : Number(req.tier ?? req.eliteTier);
      if (rawTier === 7) {
        tier = 1;
        tierLabel = "首捕 (精英 I)";
      } else if (rawTier >= 6) {
        tier = 6;
        tierLabel = "★ 异色捕获";
      } else if (rawTier >= 1 && rawTier <= 5) {
        tier = Math.floor(rawTier);
        tierLabel = `精英 ${ROMAN[tier]}`;
      } else {
        tier = 1;
        tierLabel = "精英 I";
      }
      elite = true;
      maxLeg = model.ELITE?.LEGENDS ?? 1;
    } else if (effectiveMode === "megachapter") {
      tier = 0;
      elite = false;
      maxLeg = 6;
      tierLabel = "章节天气 Mega";
    } else if (effectiveMode === "wb_capture") {
      const rawTier = Number(req.rawTier != null ? req.rawTier : (req.tier ?? req.eliteTier)) || 0;
      tier = rawTier >= 6 ? 6 : rawTier >= 1 ? Math.min(5, Math.floor(rawTier)) : 0;
      elite = tier > 0;
      maxLeg = elite ? (model.ELITE?.LEGENDS ?? 1) : 6;
      tierLabel = tier === 6 ? "★ 异色捕获" : elite ? "精英 " + ROMAN[tier] : "世界首领捕获";
    } else if (effectiveMode === "event") {
      tier = 0;
      elite = false;
      maxLeg = 6;
      tierLabel = "限时活动首领";
    } else {
      const rawTier = Number(req.tier ?? req.eliteTier) || 0;
      if (NO_ELITE_BOSS_SET.has(bossId) && rawTier >= 1 && rawTier <= 5) {
        tier = 0;
      } else if (rawTier >= 6) {
        tier = 6;
      } else {
        tier = Math.max(0, Math.min(5, Math.floor(rawTier)));
      }
      elite = tier >= 1;
      maxLeg = elite ? (model.ELITE?.LEGENDS ?? 1) : 6;
      tierLabel = tier === 0 ? "普通捕获" : tier === 6 ? "★ 异色捕获" : `精英 ${ROMAN[tier]}`;
    }

    const catchRatePct = tier === 6 ? 1
      : effectiveMode === "wb_capture" && tier === 0 ? Number(((model.WORLDBOSS?.CATCH ?? 0.01) * 100).toFixed(2))
      : null;
    return { bossId, targetId, effectiveMode, tier, elite, maxLeg, tierLabel, zone, catchRatePct };
  }

  function solveBossMode(mode, prepared, req, deps, ctx) {
    const { model, sim, overlay } = deps;
    const { lockedSet, excludeSet, night, parisDay, nowMs, autoSwitch, allowUnequipMega } = ctx;
    const battle = resolveBossBattle(mode, req, deps);
    if (battle.error || battle.unsupported) return battle;
    const { bossId, effectiveMode, tier, elite, maxLeg, tierLabel, zone } = battle;
    const linkMode =
      effectiveMode === "event" || (effectiveMode === "megachapter" && req.bypassLink === true)
        ? "none"
        : "match";
    const targetReg = resolveBossTargetReg(effectiveMode, bossId, req, model, sim);

    const specs = buildEligibleSpecs(prepared, {
      disallowArceus: req.disallowArceus,
      mode: effectiveMode,
      model,
      sim,
      targetReg,
      linkMode,
      dedupSingleTeam: true,
      allowUnequipMega,
      parisDay,
      lockedSet,
      excludeSet
    });

    if (!specs.length) {
      return { ok: false, mode, error: "当前没有符合地区与状态条件的可用宝可梦" };
    }

    const resolvedWeather = resolveBossWeather(bossId, zone, req, nowMs, night);
    const { bossShiny, bossShinyChance } = resolveChapterMegaShiny(bossId, zone, tier, prepared.save, req, model);
    const calRuns = Math.max(200, Math.min(500, Math.floor(Number(req.calRuns) || 200)));
    const BOSS_CAL_SEED_OFFSET = 100003;

    const runResult = withZoneWeather(sim, bossId, resolvedWeather, () => {
      const res = sim.optimizeBossSquad(bossId, tier, specs, {
        maxLeg,
        night,
        bossShiny,
        autoSwitch,
        useStatus: true
      });

      const rawSquad = res?.squad || [];
      const validSquad = validateTeamLegality(rawSquad, {
        mode: effectiveMode,
        bossId,
        key: req.key,
        zoneId: req.zoneId,
        disallowArceus: req.disallowArceus,
        sim,
        inBox: prepared.inBox,
        lockedSet,
        excludeSet,
        elite,
        maxLeg,
        maxSize: 6
      });

      if (!validSquad.length) {
        return { error: "未能组成合法的 6 人首领挑战队伍" };
      }

      // ALWAYS run independent fresh-seed Monte Carlo calibration (never bypass at WR >= 95%)
      let sm = res?.sim || {};
      if (typeof sim.simulateBossSquad === "function") {
        const calSim = sim.simulateBossSquad(bossId, tier, validSquad, calRuns, {
          night,
          bossShiny,
          autoSwitch,
          seedOffset: BOSS_CAL_SEED_OFFSET
        });
        if (calSim && calSim.valid) sm = calSim;
      }

      const rawBanDiff = diffTeamStatusBans(prepared.save, validSquad, deps, { night });
      const baseWr = Number.isFinite(Number(sm.exactWinRate)) ? Number(sm.exactWinRate) : (Number(sm.winRate) || 0);
      const baseBossHpLeft = Number.isFinite(Number(sm.avgBossHpLeft)) ? Number(sm.avgBossHpLeft) : 1;
      const banDiff = typeof sim.simulateBossSquad === "function" && rawBanDiff.items.length
        ? buildFilteredBanDiff(
            rawBanDiff,
            validSquad,
            (trialSquad) => sim.simulateBossSquad(bossId, tier, trialSquad, calRuns, {
              night,
              bossShiny,
              autoSwitch,
              seedOffset: BOSS_CAL_SEED_OFFSET
            }),
            (trial) => {
              if (!trial || !trial.valid) return false;
              const twr = Number.isFinite(Number(trial.exactWinRate)) ? Number(trial.exactWinRate) : (Number(trial.winRate) || 0);
              const tHp = Number.isFinite(Number(trial.avgBossHpLeft)) ? Number(trial.avgBossHpLeft) : 1;
              if (baseWr <= 0) return twr > 0 || tHp < baseBossHpLeft - 0.015;
              return twr > baseWr + 1.5;
            }
          )
        : rawBanDiff;

      return { validSquad, sm, banDiff };
    });

    if (runResult.error) {
      return { ok: false, mode, error: runResult.error };
    }

    const { validSquad, sm, banDiff } = runResult;
    const wins = Number.isInteger(sm.wins)
      ? sm.wins
      : Math.round(((Number(sm.exactWinRate ?? sm.winRate) || 0) / 100) * (Number(sm.runs) || calRuns));
    const runsUsed = Number.isInteger(sm.runs) && sm.runs > 0 ? sm.runs : calRuns;
    const exactWinRate = Number.isFinite(Number(sm.exactWinRate))
      ? Number(sm.exactWinRate)
      : Number(((wins / runsUsed) * 100).toFixed(2));
    const winRate = Math.round(exactWinRate);
    const ci = wilsonCi95(wins, runsUsed);
    const avgTurns = Number((Number(sm.avgTurns) || 0).toFixed(1));
    const avgKOs = Number((Number(sm.avgKOs) || 0).toFixed(1));
    const avgHpPct = Number((Number(sm.avgHpPct) || 0).toFixed(1));
    const dmgPcts = Array.isArray(sm.dmgPcts) ? sm.dmgPcts : [];
    const bossName = getMonDisplayName(bossId, model, sim, overlay);
    const { catchRatePct } = battle;
    const catchNote = catchRatePct != null ? ` (${catchRatePct}% 捕获率)` : "";
    const summary =
      winRate > 0
        ? `胜率 ${winRate}%${catchNote} · 均剩 HP ${Math.round(avgHpPct)}% · 均 ${avgTurns} 回`
        : `胜率 0% · 压血 ${Math.round((1 - (Number.isFinite(sm.avgBossHpLeft) ? sm.avgBossHpLeft : 1)) * 100)}%`;

    return {
      ok: true,
      mode,
      size: 6,
      uids: validSquad.map(physUidOf),
      slots: validSquad.map((s, idx) => toSlotDto(s, model, sim, overlay, {
        dmgPct: dmgPcts[idx] ?? null,
        ban: banDiff.optByUid[physUidOf(s)] || []
      })),
      summary,
      statusBanDiff: banDiff.items,
      meta: {
        bossId: battle.targetId,
        bossName,
        tier,
        tierLabel,
        elite,
        strategy: "safe",
        winRate,
        liveWinRate: winRate,
        exactWinRate,
        wins,
        calRuns: runsUsed,
        calibrated: true,
        winRateCiLow: ci.low,
        winRateCiHigh: ci.high,
        avgHpPct,
        avgTurns,
        avgKOs,
        weather: resolvedWeather,
        isNight: night,
        autoSwitch,
        bossShiny: Boolean(bossShiny),
        ...(bossShinyChance > 0 ? { bossShinyChance } : {}),
        ...(catchRatePct != null ? { catchRatePct } : {}),
        statusBanDiffCount: banDiff.items.length
      }
    };
  }

  function candyCanInflictOnType(status, targetTypes) {
    if (!status) return false;
    if (status === "confusion") return true;
    const ts = Array.isArray(targetTypes) ? targetTypes : [];
    if (status === "burn" && ts.includes("fire")) return false;
    if (status === "poison" && (ts.includes("poison") || ts.includes("steel"))) return false;
    if (status === "freeze" && ts.includes("ice")) return false;
    if (status === "paralysis" && ts.includes("electric")) return false;
    return true;
  }

  function solveCandyMode(prepared, req, deps, ctx) {
    const { model, sim, guide, overlay } = deps;
    const { lockedSet, excludeSet, night, parisDay, autoSwitch, allowUnequipMega } = ctx;
    const save = prepared.save;

    const rawType = req.typeKey || save.candy?.run?.type || save.candy?.last?.type || "electric";
    const typeKey = String(rawType).trim().toLowerCase();
    const badges = Array.isArray(save.adv?.badges) ? save.adv.badges : [];
    const cap = badges.includes("Maître Kalos")
      ? 721
      : badges.includes("Maître Unys")
        ? 649
        : badges.includes("Maître Sinnoh")
          ? 493
          : 386;

    const bestForType =
      save.candy?.best && typeof save.candy.best === "object"
        ? Number(save.candy.best[typeKey]) || 0
        : Number(save.candy?.best) || 0;
    const activeRunFloor = Number(save.candy?.run?.floor) || 0;
    // Actual simulation start floor: honor explicit req.fromFloor, else active mid-run floor, else 1.
    // Never mistake heuristic camp floor (`req.floor`) for a mid-run start floor when `save.candy.run == null`!
    const fromFloor = isValidNum(req.fromFloor) && Number(req.fromFloor) >= 1
      ? Math.min(1000, Math.floor(Number(req.fromFloor)))
      : (activeRunFloor >= 1 ? Math.min(1000, Math.floor(activeRunFloor)) : 1);
    const campStep = model.CANDY_RUN?.CAMP || 5;
    // High-floor heuristic reference (never Lv.80 R0 F1-F4 where every R5 mon saturates turnsToDie=45 -> 5310!)
    const refFloor = Math.max(
      fromFloor,
      Math.min(120, Math.max(60, Math.floor(Number(req.floor) || bestForType || 85)))
    );
    const camp = Math.min(1000, Math.floor(refFloor / campStep) * campStep + campStep);

    const hpBoost = model.combat?.HP_BOOST ?? 1.1;
    const foes = [];
    for (let floor = camp - (campStep - 1); floor < camp; floor++) {
      if (floor < 1) continue;
      const ids = guide.candyFloor(parisDay, typeKey, floor, cap);
      const stMeta = guide.candyStats(floor);
      for (let i = 0; i < ids.length; i++) {
        const fid = ids[i];
        const info = sim.monInfo(fid);
        if (!info) continue;
        foes.push({
          id: fid,
          level: stMeta.level,
          types: info.t,
          st: sim.computeStats({ id: fid, ...stMeta, hpMult: hpBoost }),
          pool: sim.buildMovePool(fid, stMeta.level, null, night)
        });
      }
    }

    if (!foes.length) {
      return { ok: false, mode: "candy", error: `无法生成糖果塔 ${typeKey} 属性敌方阵容` };
    }

    const specs = buildEligibleSpecs(prepared, {
      disallowArceus: req.disallowArceus,
      mode: "candy",
      model,
      sim,
      targetReg: "",
      linkMode: "exclude",
      dedupSingleTeam: true,
      allowUnequipMega,
      parisDay,
      lockedSet,
      excludeSet
    });

    if (!specs.length) {
      return { ok: false, mode: "candy", error: "没有可用于糖果塔的宝可梦" };
    }

    // Step 1: Fast heuristic pre-filter using mean multi-hit power (myMv.p) & status-turn tax
    const scored = [];
    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const info = sim.monInfo(sp.id);
      if (!info) continue;
      const ally = {
        id: sp.id,
        level: sp.level,
        rank: sp.rank,
        shiny: sp.shiny,
        shinyBonus: sp.shinyBonus,
        hpMult: hpBoost,
        taste: sp.taste,
        ban: sp.ban,
        isNight: night,
        types: info.t,
        st: sim.computeStats({
          id: sp.id,
          level: sp.level,
          rank: sp.rank,
          shiny: sp.shiny,
          shinyBonus: sp.shinyBonus,
          godStat: sp.godStat,
          hpMult: hpBoost,
          taste: sp.taste
        }),
        pool: sim.buildMovePool(sp.id, sp.level, null, night, sp.ban),
        status: null
      };

      const hasUnbannedStatus = Array.isArray(ally.pool?.sts) && ally.pool.sts.some((mv) =>
        candyCanInflictOnType(mv.status, [typeKey])
      );
      const statusDpsFactor = hasUnbannedStatus ? 0.82 : 1.0;

      let sumScore = 0;
      let sumDps = 0;
      let sumBulk = 0;
      for (let fi = 0; fi < foes.length; fi++) {
        const foe = foes[fi];
        const myMv = sim.bestMoveSingle(ally, foe);
        const myEff = myMv.typeless ? 1 : sim.typeEff(myMv.t, foe.types);
        const myDmg = myEff > 0
          ? sim.calcHit(ally, foe, myMv, myMv.p, myEff, false, 0.925) * (myMv.a / 100) * statusDpsFactor
          : 0;

        const foeMv = sim.bestMoveSingle(foe, ally);
        const foeEff = foeMv.typeless ? 1 : sim.typeEff(foeMv.t, ally.types);
        const rawFoeDmg = foeEff > 0
          ? sim.calcHit(foe, ally, foeMv, foeMv.p, foeEff, false, 0.925)
          : 0;
        const foeDmg = foeEff > 0
          ? Math.max(1, Math.round(rawFoeDmg * 0.9) * (foeMv.a / 100))
          : 0.01;

        const turnsToKill = myDmg > 0 ? Math.max(1, foe.st.hp / myDmg) : 999;
        const turnsToDie = Math.min(45, ally.st.hp / Math.max(0.01, foeDmg));
        const speBonus = ally.st.spe >= foe.st.spe ? 1.15 : 0.92;
        sumScore += (turnsToDie / turnsToKill) * speBonus;
        sumDps += myDmg;
        sumBulk += turnsToDie;
      }

      const avgScore = Math.round((sumScore / foes.length) * 100);
      scored.push({
        spec: sp,
        score: avgScore,
        avgHit: Math.round(sumDps / foes.length),
        avgBulk: sumBulk / foes.length,
        hasUnbannedStatus
      });
    }

    scored.sort(
      (a, b) =>
        b.score - a.score ||
        b.spec.rank - a.spec.rank ||
        b.spec.level - a.spec.level ||
        (b.spec.shiny ? 1 : 0) - (a.spec.shiny ? 1 : 0)
    );

    const legalOpts = { elite: false, maxLeg: Infinity, allowMultiMega: false, allowDupSpecies: false };
    const buildGreedy = (ordered) => {
      const team = [];
      for (let i = 0; i < ordered.length && team.length < 6; i++) {
        const sp = ordered[i].spec;
        if (!sim.isLegalAddition(team, sp, legalOpts)) continue;
        team.push(sp);
      }
      return team;
    };

    const topPool = scored.slice(0, 24);
    const byDps = topPool.slice().sort((a, b) => (b.avgHit * (b.spec.rank + 2)) - (a.avgHit * (a.spec.rank + 2)) || b.score - a.score);
    const byBulk = topPool.slice().sort((a, b) => (b.avgBulk * Math.sqrt(Math.max(1, b.avgHit))) - (a.avgBulk * Math.sqrt(Math.max(1, a.avgHit))) || b.score - a.score);
    const byCleanDps = topPool.slice().sort((a, b) => (b.score * (b.hasUnbannedStatus ? 0.85 : 1.0)) - (a.score * (a.hasUnbannedStatus ? 0.85 : 1.0)));

    const candidateSeeds = [];
    const seenSeedKeys = new Set();
    const pushSeed = (team) => {
      if (!team || !team.length) return;
      const k = team.map((s) => s.uid).slice().sort().join(",");
      if (!seenSeedKeys.has(k)) {
        seenSeedKeys.add(k);
        candidateSeeds.push(team);
      }
    };
    pushSeed(buildGreedy(scored));
    pushSeed(buildGreedy(byDps));
    pushSeed(buildGreedy(byBulk));
    pushSeed(buildGreedy(byCleanDps));

    // Step 2: Real Candy Tower physics optimization & fresh-seed calibration via sim.simulateCandyTower (#93)
    const CANDY_CAL_SEED_OFFSET = 300003;
    const CANDY_SEARCH_SEED_OFFSET = 7001;
    const calRuns = Math.max(12, Math.min(32, Math.floor(Number(req.calRuns) || 16)));
    const hasCandySim = typeof sim.simulateCandyTower === "function";

    let bestTeam = candidateSeeds[0] || [];
    if (hasCandySim && candidateSeeds.length > 0) {
      // Because every 5th floor is a 100% full-heal/revive camp, probing from a high post-camp floor
      // (e.g. F56 when the first seed survives well past F60) is Markov-identical for strong teams and 3x faster.
      let searchFrom = fromFloor;
      if (fromFloor < 56 && bestForType >= 65) {
        const probe56 = sim.simulateCandyTower(typeKey, bestTeam, 2, {
          fromFloor: 56,
          maxDex: cap,
          day: parisDay,
          autoSwitch,
          isNight: night,
          defaultShinyBonus: 0,
          seedOffset: CANDY_SEARCH_SEED_OFFSET
        });
        if (probe56 && probe56.valid && probe56.minFloor >= 62) {
          searchFrom = 56;
        }
      }

      const simCandySearch = (team, runs) => sim.simulateCandyTower(typeKey, team, runs, {
        fromFloor: searchFrom,
        maxDex: cap,
        day: parisDay,
        autoSwitch,
        isNight: night,
        defaultShinyBonus: 0,
        seedOffset: CANDY_SEARCH_SEED_OFFSET
      });
      const candyScoreOf = (r) => (r && r.valid ? (r.avgFloorExact * 10 + r.p20Floor * 1.5 + r.avgCandy * 0.2) : -1e9);

      let bestSim = simCandySearch(bestTeam, 4);
      let bestObj = candyScoreOf(bestSim);
      for (let si = 1; si < candidateSeeds.length; si++) {
        const r = simCandySearch(candidateSeeds[si], 4);
        const obj = candyScoreOf(r);
        if (obj > bestObj) {
          bestObj = obj;
          bestSim = r;
          bestTeam = candidateSeeds[si];
        }
      }

      // 1-pass greedy single-slot swap across top bench candidates using real Candy Tower sim
      if (bestTeam.length === 6 && topPool.length > 6) {
        const inTeam = new Set(bestTeam.map((s) => s.uid));
        const bench = [];
        for (let i = 0; i < topPool.length && bench.length < 8; i++) {
          if (!inTeam.has(topPool[i].spec.uid)) bench.push(topPool[i].spec);
        }
        bestSim = simCandySearch(bestTeam, 6);
        bestObj = candyScoreOf(bestSim);

        for (let slot = 0; slot < 6; slot++) {
          const cur = bestTeam[slot];
          const others = bestTeam.filter((_, j) => j !== slot);
          let bestSwap = null;
          let bestSwapSim = bestSim;
          let bestSwapObj = bestObj;
          for (let bi = 0; bi < bench.length; bi++) {
            const cand = bench[bi];
            if (inTeam.has(cand.uid)) continue;
            if (!sim.isLegalAddition(others, cand, legalOpts)) continue;
            const trial = others.concat([cand]);
            const probe = simCandySearch(trial, 4);
            if (candyScoreOf(probe) > bestSwapObj + 3.0) {
              const conf = simCandySearch(trial, 6);
              const confObj = candyScoreOf(conf);
              if (confObj > bestSwapObj + 3.0) {
                bestSwapObj = confObj;
                bestSwapSim = conf;
                bestSwap = cand;
              }
            }
          }
          if (bestSwap) {
            inTeam.delete(cur.uid);
            bestTeam = others.concat([bestSwap]);
            inTeam.add(bestSwap.uid);
            bestSim = bestSwapSim;
            bestObj = bestSwapObj;
          }
        }
      }
    }

    const validSquad = validateTeamLegality(bestTeam, {
      disallowArceus: req.disallowArceus,
      sim,
      inBox: prepared.inBox,
      lockedSet,
      excludeSet,
      elite: false,
      maxLeg: Infinity,
      maxSize: 6
    });

    if (!validSquad.length) {
      return { ok: false, mode: "candy", error: "未能组成合法的糖果塔队伍" };
    }

    // Step 3: Fresh-seed calibration from actual `fromFloor` with live `mon.ban`
    const calSim = hasCandySim
      ? sim.simulateCandyTower(typeKey, validSquad, calRuns, {
          fromFloor,
          maxDex: cap,
          day: parisDay,
          autoSwitch,
          isNight: night,
          defaultShinyBonus: 0,
          seedOffset: CANDY_CAL_SEED_OFFSET
        })
      : null;

    // Step 4: Guard `toUnbanDamaging` with simulation gain check (never suggest unbanning if it drops avgFloor)
    const rawBanDiff = diffTeamStatusBans(prepared.save, validSquad, deps, { night });
    const baseAvgFloorExact = calSim && calSim.valid ? Number(calSim.avgFloorExact ?? calSim.avgFloor) : 0;
    const banDiff = hasCandySim && calSim && calSim.valid && rawBanDiff.items.length
      ? buildFilteredBanDiff(
          rawBanDiff,
          validSquad,
          (trialSquad) => sim.simulateCandyTower(typeKey, trialSquad, Math.min(calRuns, 12), {
            fromFloor,
            maxDex: cap,
            day: parisDay,
            autoSwitch,
            isNight: night,
            defaultShinyBonus: 0,
            seedOffset: CANDY_CAL_SEED_OFFSET
          }),
          (trial) => Boolean(trial && trial.valid && Number(trial.avgFloorExact ?? trial.avgFloor) > baseAvgFloorExact + 1.0)
        )
      : rawBanDiff;

    const pickedHitMap = new Map(scored.map((x) => [x.spec.uid, x.avgHit]));
    const sumHit = validSquad.reduce((s, sp) => s + (pickedHitMap.get(sp.uid) || 0), 0);
    const avgFloorExact = calSim && calSim.valid ? Number(calSim.avgFloorExact ?? calSim.avgFloor) : 0;
    const avgFloor = calSim && calSim.valid ? Number(avgFloorExact.toFixed(1)) : 0;
    const p20Floor = calSim && calSim.valid ? Math.round(Number(calSim.p20Floor) || 0) : 0;
    const maxFloor = calSim && calSim.valid ? Math.round(Number(calSim.maxFloor) || 0) : 0;
    const minFloor = calSim && calSim.valid ? Math.round(Number(calSim.minFloor) || 0) : 0;
    const avgCandy = calSim && calSim.valid ? Number(calSim.avgCandy || 0) : 0;
    const typeName = TYPE_ZH[typeKey] || typeKey;

    const summary = calSim && calSim.valid
      ? `糖果塔 ${typeName}系 · 预计均 ${avgFloor}F (P20 ${p20Floor}F · 均 ${avgCandy} 糖)`
      : `糖果塔 ${typeName}系 ${validSquad.length} 人队`;

    return {
      ok: true,
      mode: "candy",
      size: 6,
      uids: validSquad.map(physUidOf),
      slots: validSquad.map((s) => toSlotDto(s, model, sim, overlay, {
        dmgPct: sumHit > 0 ? Math.round(((pickedHitMap.get(s.uid) || 0) / sumHit) * 100) : null,
        ban: banDiff.optByUid[physUidOf(s)] || []
      })),
      summary,
      statusBanDiff: banDiff.items,
      meta: {
        typeKey,
        typeName,
        fromFloor,
        avgFloor,
        avgFloorExact,
        p20Floor,
        maxFloor,
        minFloor,
        avgCandy,
        calRuns: calSim ? calSim.runs : 0,
        calibrated: Boolean(calSim && calSim.valid),
        autoSwitch,
        isNight: night,
        strategy: "safe",
        statusBanDiffCount: banDiff.items.length
      }
    };
  }

  function solveBlocMode(prepared, req, deps, ctx) {
    const { model, sim, raid, overlay } = deps;
    const { lockedSet, excludeSet, parisDay, allowUnequipMega } = ctx;
    const save = prepared.save;

    const effectiveBlocDay =
      typeof req.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.day.trim())
        ? req.day.trim()
        : parisDay;
    const blocIsWeekend = isParisDateWeekend(effectiveBlocDay);

    const blocMeta = readBlocLastMeta(save);
    const singleBossId = req.bossId != null && BLOC_BOSS_SET.has(Number(req.bossId)) ? Number(req.bossId) : null;
    let bossIds;
    if (singleBossId != null) {
      bossIds = [singleBossId];
    } else if (Array.isArray(req.bossIds) && req.bossIds.length) {
      const filtered = req.bossIds.map(Number).filter((id) => BLOC_BOSS_SET.has(id));
      bossIds = filtered.length ? filtered : ALL_BLOC_BOSS_IDS.slice();
    } else if (blocMeta.day === effectiveBlocDay && BLOC_BOSS_SET.has(Number(blocMeta.boss))) {
      bossIds = [Number(blocMeta.boss)];
    } else {
      bossIds = ALL_BLOC_BOSS_IDS.slice();
    }

    const taste = resolveBlocTaste(req, blocMeta, effectiveBlocDay, blocIsWeekend);
    const playedToday = save.bloc?.played === effectiveBlocDay || blocMeta.day === effectiveBlocDay;
    const defaultRun = playedToday ? Math.min(2, Math.max(1, (Number(save.bloc?.runs ?? save.bloc?.n) || 0) + 1)) : 1;
    const blocRun = isValidNum(req.run) && Number(req.run) >= 1
      ? Math.min(2, Math.max(1, Math.floor(Number(req.run))))
      : defaultRun;

    const linkTo =
      save.link && typeof save.link.to === "string" && save.link.to.trim()
        ? groupOfReg(save.link.to.trim())
        : null;

    const availMons = buildEligibleSpecs(prepared, {
      disallowArceus: req.disallowArceus,
      mode: "bloc",
      model,
      sim,
      targetReg: "",
      linkMode: "exclude",
      dedupSingleTeam: true,
      allowUnequipMega,
      parisDay: effectiveBlocDay,
      lockedSet,
      excludeSet
    });

    if (!availMons.length) {
      return { ok: false, mode: "bloc", error: "没有可用于方块首领的宝可梦" };
    }

    const team = raid.selectBlocTeam(availMons, bossIds, linkTo, taste);
    const validSquad = validateTeamLegality(team, {
      disallowArceus: req.disallowArceus,
      sim,
      inBox: prepared.inBox,
      lockedSet,
      excludeSet,
      elite: false,
      maxLeg: Infinity,
      maxSize: model.BLOC_BOSS?.TEAM || 10
    });

    if (!validSquad.length) {
      return { ok: false, mode: "bloc", error: "未能组成合法的方块首领队伍" };
    }

    let stats = null;
    if (bossIds.length === 1) {
      const seedSquad = validSquad.map((s) => (s.unmegaNeeded ? Object.assign({}, s, { uid: physUidOf(s) }) : s));
      if (typeof raid.blocSummaryStats === "function") {
        stats = raid.blocSummaryStats(validSquad, bossIds[0], taste, effectiveBlocDay, 16, {
          run: blocRun,
          seedTeam: seedSquad
        });
      } else if (typeof raid.simulateBloc === "function") {
        const seed = raid.blocSeed(effectiveBlocDay, seedSquad, blocRun);
        const r1 = raid.simulateBloc(validSquad, bossIds[0], taste, seed, effectiveBlocDay);
        const lbl = typeof raid.blocStepLabel === "function" ? raid.blocStepLabel(r1.step, taste === "all") : String(r1.step);
        stats = {
          runs: 1,
          isWeekend: taste === "all",
          meanStep: r1.step,
          stepLabel: lbl,
          p20Step: r1.step,
          p20StepLabel: lbl,
          minStep: r1.step,
          maxStep: r1.step,
          meanBlocks: r1.blocks,
          p20Blocks: r1.blocks,
          meanRainbow: r1.rainbow,
          p20Rainbow: r1.rainbow,
          meanDamage: r1.damage,
          meanSurvivors: r1.survivors,
          avgHpPct: r1.avgHpPct ?? null,
          dmgPcts: r1.dmgPcts || [],
          run1: r1
        };
      }
    }

    const dmgPcts = Array.isArray(stats?.dmgPcts) ? stats.dmgPcts : [];
    const avgHpPct = stats && Number.isFinite(Number(stats.avgHpPct)) ? Number(stats.avgHpPct) : null;
    const effectiveBossId = bossIds.length === 1 ? bossIds[0] : null;
    const bossName = effectiveBossId != null ? getMonDisplayName(effectiveBossId, model, sim, overlay) : "方块首领";
    const stepLabel = stats ? stats.stepLabel : null;
    const p20StepLabel = stats ? stats.p20StepLabel : null;
    const p20Note = p20StepLabel && p20StepLabel !== stepLabel ? ` · P20 ${p20StepLabel}` : "";
    const summary = stats
      ? `方块 ${validSquad.length} 人队 · 预计 ${stepLabel} (${Math.round(stats.meanBlocks)} 块 / ${Math.round(stats.meanRainbow)} 彩虹${p20Note})`
      : `方块最优 ${validSquad.length} 人队`;
    const banDiff = diffTeamStatusBans(prepared.save, validSquad, deps, { isBloc: true });

    return {
      ok: true,
      mode: "bloc",
      size: model.BLOC_BOSS?.TEAM || 10,
      uids: validSquad.map(physUidOf),
      slots: validSquad.map((s, idx) => toSlotDto(s, model, sim, overlay, {
        dmgPct: dmgPcts[idx] ?? null,
        ban: banDiff.optByUid[physUidOf(s)] || []
      })),
      summary,
      statusBanDiff: banDiff.items,
      meta: {
        bossId: effectiveBossId,
        bossName,
        day: effectiveBlocDay,
        run: blocRun,
        isWeekend: blocIsWeekend,
        taste,
        tasteLabel: TASTE_ZH[taste] || taste,
        stepLabel,
        p20Step: stats ? stats.p20Step : null,
        p20StepLabel,
        meanStep: stats ? stats.meanStep : null,
        meanBlocks: stats ? stats.meanBlocks : null,
        p20Blocks: stats ? stats.p20Blocks : null,
        meanRainbow: stats ? stats.meanRainbow : null,
        p20Rainbow: stats ? stats.p20Rainbow : null,
        run1: stats ? stats.run1 : null,
        dmgPcts,
        // Backward-compatible numeric fields derived from calibrated mean
        step: stats ? Math.round(stats.meanStep) : null,
        blocks: stats ? Math.round(stats.meanBlocks) : null,
        rainbow: stats ? Math.round(stats.meanRainbow) : null,
        survivors: stats ? stats.meanSurvivors : null,
        avgHpPct,
        statusBanDiffCount: banDiff.items.length
      }
    };
  }

  function solveWbShieldMode(prepared, req, deps, ctx) {
    const { model, sim, raid, overlay } = deps;
    const { lockedSet, excludeSet, parisDay, nowMs, paris, allowUnequipMega } = ctx;

    const { record, wbFresh, two, bossType, boost } = shieldContext(prepared.save, req, nowMs, paris, model);
    const teamSize = model.WORLDBOSS?.TEAM || 6;
    const perDay = model.WORLDBOSS?.PER_DAY || 3;
    const wbUsedSet = wbFresh.stale ? new Set() : collectUsedKeys(record?.used);
    const doneToday = wbFresh.doneToday;
    if (!wbFresh.stale && (doneToday >= perDay || (isValidNum(req.attacksLeft) && Number(req.attacksLeft) <= 0))) {
      return { ok: false, mode: "wb_shield", error: "今日破盾次数已用完" };
    }

    // Multi-team mode: preserve ALL eligible distinct-UID instances (no id:shiny dedup).
    // Stale wb.used across the Paris 18:00 boundary was reset above.
    const availMons = buildEligibleSpecs(prepared, {
      disallowArceus: req.disallowArceus,
      mode: "wb_shield",
      model,
      sim,
      targetReg: "",
      linkMode: "none",
      dedupSingleTeam: false,
      allowUnequipMega,
      parisDay,
      wbUsedSet,
      lockedSet,
      excludeSet
    });

    if (!availMons.length) {
      return { ok: false, mode: "wb_shield", error: "没有可用的世界首领破盾宝可梦（可能均已休息）" };
    }

    // Fix P0 double-offset bug: availMons ALREADY excludes wb.used when doneToday >= 1,
    // so plan only the remaining waves on the unused pool
    // and take wave 0 (NEVER also slice groups.slice(teamIndex)!).
    const requestedLeft = isValidNum(req.attacksLeft) && Number(req.attacksLeft) > 0
      ? Math.min(perDay, Math.max(1, Math.floor(Number(req.attacksLeft))))
      : null;
    const remainingWaves = wbFresh.stale
      ? perDay
      : Math.min(requestedLeft ?? perDay, perDay - doneToday);

    const plannedGroups = raid.shieldPlan(availMons, boost, remainingWaves, bossType);
    if (!plannedGroups || !plannedGroups.length) {
      return { ok: false, mode: "wb_shield", error: "无法生成世界首领破盾方案" };
    }

    // Only honor explicit preview teamIndex when 0 attacks have been done AND no mons are in wb.used AND attacksLeft wasn't narrowed.
    const canPreviewOffset = doneToday === 0 && wbUsedSet.size === 0 && requestedLeft == null && isValidNum(req.teamIndex) && Number(req.teamIndex) > 0;
    const previewStart = canPreviewOffset ? Math.min(Math.floor(Number(req.teamIndex)), plannedGroups.length - 1) : 0;
    const rawGroups = previewStart > 0 ? plannedGroups.slice(previewStart) : plannedGroups;

    const waves = [];
    const usedWavePhys = new Set();
    for (let wi = 0; wi < rawGroups.length; wi++) {
      const rawTeam = Array.isArray(rawGroups[wi]?.team) ? rawGroups[wi].team : [];
      const validWave = validateTeamLegality(rawTeam, {
        mode: "wb_shield",
        disallowArceus: req.disallowArceus,
        sim,
        inBox: prepared.inBox,
        lockedSet,
        excludeSet: new Set([...excludeSet, ...usedWavePhys]),
        elite: false,
        maxLeg: Infinity,
        maxSize: teamSize
      });
      if (!validWave.length) continue;
      for (let i = 0; i < validWave.length; i++) usedWavePhys.add(physUidOf(validWave[i]));
      const atkRes = raid.shieldAttack(validWave, boost, bossType);
      const wavePowers = Array.isArray(atkRes.powers) ? atkRes.powers : validWave.map((s) => raid.shieldPower(s));
      const power = Math.round(atkRes.power || 0);
      const duration = Number((atkRes.duration || 0).toFixed(1));
      const damage = Math.round(atkRes.damage || 0);
      const damageLow = Math.round(atkRes.low != null ? atkRes.low : damage * 0.9);
      const damageHigh = Math.round(atkRes.high != null ? atkRes.high : damage * 1.1);
      waves.push({
        waveIndex: doneToday + previewStart + wi,
        uids: validWave.map(physUidOf),
        slots: validWave.map((s, idx) => toSlotDto(s, model, sim, overlay, {
          dmgPct: null,
          wbPower: wavePowers[idx] ?? raid.shieldPower(s),
          ban: []
        })),
        power,
        duration,
        damage,
        damageLow,
        damageHigh,
        low: damageLow,
        high: damageHigh
      });
    }

    if (!waves.length) {
      return { ok: false, mode: "wb_shield", error: "未能组成合法的破盾队伍" };
    }

    const activeWave = waves[0];

    return {
      ok: true,
      mode: "wb_shield",
      size: teamSize,
      uids: activeWave.uids.slice(),
      slots: activeWave.slots.map(cloneSlotDto),
      summary: `破盾战力 ${activeWave.power} · ${activeWave.duration}s · 约 ${activeWave.damage} 伤 (${activeWave.damageLow}–${activeWave.damageHigh})`,
      statusBanDiff: [],
      meta: {
        bossId: 493,
        bossName: getMonDisplayName(493, model, sim, overlay),
        power: activeWave.power,
        duration: activeWave.duration,
        damage: activeWave.damage,
        damageLow: activeWave.damageLow,
        damageHigh: activeWave.damageHigh,
        low: activeWave.damageLow,
        high: activeWave.damageHigh,
        boost,
        two,
        bossType,
        doneToday,
        remainingWaves: waves.length,
        wbDay: wbFresh.wbDay,
        wbStaleReset: wbFresh.stale,
        plannedTeams: waves.length,
        waves
      }
    };
  }

  function resolveRaidBossWeather(bossInfo, req) {
    if (req && req.weather !== undefined) {
      const raw = req.weather;
      if (raw === null || raw === "") return null;
      const clean = String(raw).trim().toLowerCase();
      if (!clean || clean === "clear" || clean === "none") return null;
      return clean;
    }
    const types = Array.isArray(bossInfo?.t) ? bossInfo.t : [];
    for (let i = 0; i < types.length; i++) {
      if (RAID_TYPE_WEATHER[types[i]]) return RAID_TYPE_WEATHER[types[i]];
    }
    return null;
  }

  function raidMonAuraContribution(sp, model) {
    if (!sp || sp.isLent || sp.borrowed || String(sp.uid || "").startsWith("f:")) return 1;
    if (sp.shiny) return 1;
    const lv = Math.max(1, Math.min(100, Math.floor(Number(sp.level) || 100)));
    const rank = Math.max(0, Math.min(5, Math.floor(Number(sp.rank) || 0)));
    const rankStat = model?.UNDERGROUND?.RANK_STAT ?? 1.15;
    return Math.max(1, (lv / 100) * Math.pow(rankStat, rank));
  }

  function computeRaidBossModel(bossId, bossInfo, raidWeather, isNight, aura, model, sim) {
    const hpBoost = model.combat?.HP_BOOST ?? 1.1;
    const enemyShinyBonus = model.combat?.SHINY_STAT_BONUS ?? 0.1;
    const weatherBoost = model.RAID?.WEATHER_BOOST ?? 1.2;
    const bArr = Array.isArray(bossInfo.b) ? bossInfo.b : [80, 80, 80, 80, 80, 80];
    let bst = 0;
    for (let i = 0; i < bArr.length; i++) bst += Number(bArr[i]) || 0;
    if (bst <= 0) bst = 500;
    const ratio = 500 / bst;
    const adj = RAID_BOSS_ADJ[bossId] ?? 1;
    const hpPowerBase = 3.3 * Math.pow(ratio, 1.8) * adj;
    const bossPower = 0.7 * ratio * adj;
    const effAura = Math.max(1, Number(aura) || 1);
    const bossHpMult = 4.5 * hpPowerBase * effAura * hpBoost;

    const bossSt = sim.computeStats({
      id: bossId,
      level: 100,
      rank: 0,
      shiny: true,
      shinyBonus: enemyShinyBonus,
      hpMult: bossHpMult
    });
    const foe = {
      id: bossId,
      level: 100,
      types: bossInfo.t,
      weather: raidWeather,
      isNight,
      st: bossSt,
      pool: sim.buildMovePool(bossId, 100, raidWeather, isNight),
      status: null
    };
    return {
      foe,
      bst,
      adj,
      hpPowerBase,
      bossPower,
      bossHp: bossSt.hp,
      aura: effAura,
      weatherBoost: raidWeather ? weatherBoost : 1,
      hpBoost
    };
  }

  function scoreSingleRaidMember(sp, bossModel, raidWeather, isNight, model, sim) {
    const info = sim.monInfo(sp.id);
    if (!info) return null;
    const { foe, bossPower, weatherBoost, hpBoost } = bossModel;
    const baseSt = sim.computeStats({
      id: sp.id,
      level: sp.level,
      rank: sp.rank,
      shiny: sp.shiny,
      shinyBonus: sp.shinyBonus,
      godStat: sp.godStat,
      hpMult: hpBoost,
      taste: sp.taste
    });
    const statMult = (sp.isLent || sp.borrowed) && Number(sp.statMult) > 0 ? Number(sp.statMult) : 1;
    const st = statMult !== 1
      ? {
          hp: Math.round(baseSt.hp * statMult),
          atk: Math.round(baseSt.atk * statMult),
          def: Math.round(baseSt.def * statMult),
          spa: Math.round(baseSt.spa * statMult),
          spd: Math.round(baseSt.spd * statMult),
          spe: Math.round(baseSt.spe * statMult)
        }
      : baseSt;

    const ally = {
      id: sp.id,
      level: sp.level,
      rank: sp.rank,
      shiny: sp.shiny,
      shinyBonus: sp.shinyBonus,
      hpMult: hpBoost,
      taste: sp.taste,
      ban: sp.ban,
      weather: raidWeather,
      isNight,
      types: info.t,
      st,
      pool: sim.buildMovePool(sp.id, sp.level, raidWeather, isNight, sp.ban),
      status: null
    };

    const critMult = 1 + (model.combat?.CRIT_CHANCE ?? (1 / 24)) * ((model.combat?.CRIT_MULT ?? 1.5) - 1);
    const myMv = sim.bestMoveSingle(ally, foe);
    const myEff = myMv.typeless ? 1 : sim.typeEff(myMv.t, foe.types);
    // Live RAID.WEATHER_BOOST = 1.2 applies to all moves matching the boss's own types when Raid weather is active
    const myWeatherBoost = raidWeather && !myMv.typeless && foe.types.includes(myMv.t) ? weatherBoost : 1;
    // Use mean expected multi-hit power `myMv.p` (NEVER min 2-hit `myMv.mp`)
    const rawMyDps = myEff > 0
      ? sim.calcHit(ally, foe, myMv, myMv.p, myEff, false, 0.925) * myWeatherBoost * critMult * (myMv.a / 100)
      : 0;

    // Live STATUS_MOVE_CHANCE = 0.30 DPS tax when mon has unbanned status moves usable against the boss
    const usableSts = Array.isArray(ally.pool?.sts)
      ? ally.pool.sts.filter((mv) =>
          candyCanInflictOnType(mv.status, foe.types) &&
          sim.typeEff(mv.t, foe.types) !== 0
        )
      : [];
    const hasUsableStatus = usableSts.length > 0;
    const hasUsableConfusion = usableSts.some((mv) => mv.status === "confusion");
    const statusTaxMult = hasUsableConfusion ? 0.78 : hasUsableStatus ? 0.82 : 1.0;
    const effMyDps = rawMyDps * statusTaxMult;

    // Live Raid Boss damage: normal turn (bossPower/6) + COUNTER (0.30 * bossPower) + BURST (1.0 * bossPower * 6/8 AoE)
    const foeMv = sim.bestMoveSingle(foe, ally);
    const foeEff = foeMv.typeless ? 1 : sim.typeEff(foeMv.t, ally.types);
    const foeWeatherBoost = raidWeather && !foeMv.typeless && foe.types.includes(foeMv.t) ? weatherBoost : 1;
    const foeSingleHit = foeEff > 0
      ? sim.calcHit(foe, ally, foeMv, foeMv.p, foeEff, false, 0.925) * foeWeatherBoost * (foeMv.a / 100)
      : 0;
    const foeDps = Math.max(
      1,
      foeSingleHit * bossPower * (1 / 6 + 0.30 + 6 / 8)
    );

    const survTurns = Math.min(25, ally.st.hp / foeDps);
    const speBonus = ally.st.spe >= foe.st.spe ? 1.05 : 0.97;
    const auraContrib = raidMonAuraContribution(sp, model);
    // Individual ranking score (zero phantom friend lootMult!)
    const score = (effMyDps / (1 + (auraContrib - 1) / 6)) * Math.pow(Math.max(0.5, survTurns), 0.25) * speBonus;

    return {
      spec: sp,
      score,
      rawDps: Math.round(rawMyDps),
      dps: Math.round(effMyDps),
      eff: myEff,
      auraContrib,
      hasUsableStatus,
      statusTaxMult,
      survTurns: Number(survTurns.toFixed(1))
    };
  }

  function evaluateRaidSquadMetrics(bossId, bossInfo, squadItems, raidWeather, isNight, model, sim, fixedBotPerSlotDps) {
    const ownItems = squadItems.filter((x) => !x.spec.isLent && !x.spec.borrowed);
    const lentItems = squadItems.filter((x) => x.spec.isLent || x.spec.borrowed);
    let auraSum = 0;
    for (let i = 0; i < ownItems.length; i++) auraSum += ownItems[i].auraContrib;
    const botOrLentCount = Math.max(0, 6 - ownItems.length);
    const aura = (auraSum + botOrLentCount) / 6;
    const finalBoss = computeRaidBossModel(bossId, bossInfo, raidWeather, isNight, aura, model, sim);

    const ownDpsSum = ownItems.reduce((s, x) => s + x.dps, 0);
    const lentDpsSum = lentItems.reduce((s, x) => s + x.dps, 0);
    const avgOwnDps = ownItems.length > 0 ? ownDpsSum / ownItems.length : 0;
    const emptyBotSlots = Math.max(0, 6 - ownItems.length - lentItems.length);
    // Live NPC bots (Lv97-100 R1-R3 counters) contribute a FIXED boss-specific baseline DPS (~40-45% of 6-mon raid DPS),
    // independent of whether the player swaps in a non-shiny mon that inflates Boss HP via RAID.AURA = 1!
    const perBotDps = Number.isFinite(Number(fixedBotPerSlotDps)) && Number(fixedBotPerSlotDps) > 0
      ? Number(fixedBotPerSlotDps)
      : Math.max(250, avgOwnDps * 0.45);
    const estBotDps = emptyBotSlots > 0 ? emptyBotSlots * perBotDps : 0;
    const total6Dps = Math.max(1, ownDpsSum + lentDpsSum + estBotDps);
    const estTurns = Number(Math.max(1, finalBoss.bossHp / total6Dps).toFixed(1));
    const minSurv = squadItems.length ? Math.min(...squadItems.map((x) => x.survTurns)) : 1;
    const survPenalty = minSurv < estTurns ? Math.max(0.65, minSurv / Math.max(1, estTurns)) : 1;
    const teamClearScore = (total6Dps / finalBoss.bossHp) * 100000 * survPenalty;

    return {
      bossHp: finalBoss.bossHp,
      bossPower: Number(finalBoss.bossPower.toFixed(3)),
      aura: Number(aura.toFixed(4)),
      ownDpsSum: Math.round(ownDpsSum),
      total6Dps: Math.round(total6Dps),
      estTurns,
      teamClearScore
    };
  }

  function solveShinyRaidMode(mode, prepared, req, deps, ctx) {
    const { model, sim, overlay } = deps;
    const { lockedSet, excludeSet, night, parisDay, friendOffers, allowUnequipMega } = ctx;

    const bossId = Number(req.bossId);
    const bossInfo = Number.isInteger(bossId) ? sim.monInfo(bossId) : null;
    if (!bossInfo) {
      return { ok: false, mode, error: `无效的团本首领编号: ${req.bossId}` };
    }

    const isFete = mode === "fete15";
    const isSplitRaid = !isFete && req.splitRaid === true;
    const ownLimit = Number.isInteger(Number(req.maxOwn)) && Number(req.maxOwn) > 0
      ? Number(req.maxOwn)
      : (model.RAID?.MINE || 2);
    const defaultMaxFriends = isFete ? 0 : (isSplitRaid ? (model.RAID?.LENT || 4) : 1);
    const maxFriends = isFete || isArceusChallenge(req, mode)
      ? 0
      : (Number.isInteger(Number(req.maxFriends)) ? Math.max(0, Number(req.maxFriends)) : defaultMaxFriends);
    const teamSize = isSplitRaid ? (ownLimit + maxFriends) : ownLimit;

    // P0 Fix: Enforce live v0.6.32 CONFIG.RAID.LEGENDS = 1 for shiny_raid; keep maxLeg: 2 only for fete15!
    const maxLeg = isFete ? 2 : (model.RAID?.LEGENDS ?? 1);

    const ownSpecs = buildEligibleSpecs(prepared, {
      disallowArceus: req.disallowArceus,
      mode,
      model,
      sim,
      targetReg: "",
      linkMode: "none",
      dedupSingleTeam: true,
      allowUnequipMega,
      parisDay,
      lockedSet,
      excludeSet
    });

    const allowFriends = !isFete && req.includeFriends !== false && maxFriends > 0 && Array.isArray(friendOffers) && friendOffers.length > 0;
    const specs = allowFriends ? ownSpecs.concat(friendOffers) : ownSpecs;

    if (!specs.length) {
      return { ok: false, mode, error: "当前没有可用的团本参战宝可梦" };
    }

    const flUsed =
      prepared.save?.fl && typeof prepared.save.fl === "object" && (!prepared.save.fl.day || prepared.save.fl.day === parisDay) && prepared.save.fl.used && typeof prepared.save.fl.used === "object"
        ? prepared.save.fl.used
        : {};
    const usedCountByFriend = Object.create(null);
    for (const [usedUid, flag] of Object.entries(flUsed)) {
      if (!flag || !String(usedUid).startsWith("f:")) continue;
      const secondColon = usedUid.indexOf(":", 2);
      const fUid = secondColon > 2 ? usedUid.slice(2, secondColon) : "";
      if (fUid) usedCountByFriend[fUid] = (usedCountByFriend[fUid] || 0) + 1;
    }

    const raidWeather = resolveRaidBossWeather(bossInfo, req);
    const baseBossModel = computeRaidBossModel(bossId, bossInfo, raidWeather, night, 1.0, model, sim);

    const scored = [];
    for (let i = 0; i < specs.length; i++) {
      const item = scoreSingleRaidMember(specs[i], baseBossModel, raidWeather, night, model, sim);
      if (item) scored.push(item);
    }

    scored.sort(
      (a, b) =>
        b.score - a.score ||
        b.spec.rank - a.spec.rank ||
        b.spec.level - a.spec.level ||
        (b.spec.shiny ? 1 : 0) - (a.spec.shiny ? 1 : 0)
    );

    const raidLegalOpts = { elite: false, maxLeg, allowMultiMega: false, allowDupSpecies: false };
    // Compute fixed per-bot NPC baseline DPS ONCE for this boss so RAID.AURA comparisons aren't distorted by shifting bot DPS
    const topOwnRef = scored.filter((x) => !x.spec.isLent).slice(0, 2);
    const topOwnMeanDps = topOwnRef.length ? topOwnRef.reduce((s, x) => s + x.dps, 0) / topOwnRef.length : 600;
    const fixedBotPerSlotDps = Math.max(250, topOwnMeanDps * 0.48);
    let bestTeam = [];

    if (isSplitRaid) {
      const ownScored = scored.filter((x) => !x.spec.isLent);
      const lentScored = scored.filter((x) => x.spec.isLent);

      const fillLent = (ownItems) => {
        const picked = ownItems.slice();
        const pickedSpecs = picked.map((x) => x.spec);
        const perFriendCnt = Object.create(null);
        let lentAdded = 0;
        for (let i = 0; i < lentScored.length && lentAdded < maxFriends; i++) {
          const cand = lentScored[i];
          const fromUid = cand.spec.lentFrom || "";
          if (fromUid && (usedCountByFriend[fromUid] || 0) + (perFriendCnt[fromUid] || 0) >= FRIEND_LEND_MAX_PER_FRIEND) {
            continue;
          }
          if (!sim.isLegalAddition(pickedSpecs, cand.spec, raidLegalOpts)) continue;
          picked.push(cand);
          pickedSpecs.push(cand.spec);
          if (fromUid) perFriendCnt[fromUid] = (perFriendCnt[fromUid] || 0) + 1;
          lentAdded++;
        }
        return picked;
      };

      const ownCandidates = [];
      const ownTopK = Math.min(ownScored.length, 20);
      if (ownLimit === 2 && ownScored.length >= 2) {
        for (let i = 0; i < ownTopK; i++) {
          for (let j = i + 1; j < ownTopK; j++) {
            if (!sim.isLegalAddition([ownScored[i].spec], ownScored[j].spec, raidLegalOpts)) continue;
            ownCandidates.push([ownScored[i], ownScored[j]]);
          }
        }
        if (!ownCandidates.length) {
          const first = ownScored[0];
          const pair = [first];
          for (let i = 1; i < ownScored.length; i++) {
            if (sim.isLegalAddition([first.spec], ownScored[i].spec, raidLegalOpts)) {
              pair.push(ownScored[i]);
              break;
            }
          }
          ownCandidates.push(pair);
        }
      } else if (ownScored.length > 0) {
        const greedyOwn = [];
        for (let i = 0; i < ownScored.length && greedyOwn.length < ownLimit; i++) {
          if (sim.isLegalAddition(greedyOwn.map((x) => x.spec), ownScored[i].spec, raidLegalOpts)) {
            greedyOwn.push(ownScored[i]);
          }
        }
        if (greedyOwn.length) ownCandidates.push(greedyOwn);
      } else {
        ownCandidates.push([]);
      }

      let bestClear = -1;
      for (let ci = 0; ci < ownCandidates.length; ci++) {
        const full = fillLent(ownCandidates[ci]);
        const ev = evaluateRaidSquadMetrics(bossId, bossInfo, full, raidWeather, night, model, sim, fixedBotPerSlotDps);
        if (ev.teamClearScore > bestClear) {
          bestClear = ev.teamClearScore;
          bestTeam = full;
        }
      }
    } else {
      // Pick globally optimal legal pair among top 28 candidates using true RAID.AURA clear-speed objective
      let bestClear = -1;
      const topK = Math.min(scored.length, 28);

      if (scored.length === 1) {
        if (!scored[0].spec.isLent || maxFriends >= 1) bestTeam = [scored[0]];
      } else {
        for (let i = 0; i < topK; i++) {
          for (let j = i + 1; j < topK; j++) {
            const a = scored[i];
            const b = scored[j];
            const lentCnt = (a.spec.isLent ? 1 : 0) + (b.spec.isLent ? 1 : 0);
            if (lentCnt > maxFriends) continue;
            if (!sim.isLegalAddition([a.spec], b.spec, raidLegalOpts)) continue;
            const ev = evaluateRaidSquadMetrics(bossId, bossInfo, [a, b], raidWeather, night, model, sim, fixedBotPerSlotDps);
            if (ev.teamClearScore > bestClear) {
              bestClear = ev.teamClearScore;
              bestTeam = [a, b];
            }
          }
        }
        if (!bestTeam.length && scored.length) {
          const first = scored.find((x) => !x.spec.isLent || maxFriends >= 1) || scored[0];
          bestTeam = [first];
          for (let i = 0; i < scored.length; i++) {
            if (scored[i] === first) continue;
            const lentCnt = (first.spec.isLent ? 1 : 0) + (scored[i].spec.isLent ? 1 : 0);
            if (lentCnt > maxFriends) continue;
            if (sim.isLegalAddition([first.spec], scored[i].spec, raidLegalOpts)) {
              bestTeam.push(scored[i]);
              break;
            }
          }
        }
      }
      bestTeam.sort((a, b) => (a.spec.isLent ? 1 : 0) - (b.spec.isLent ? 1 : 0));
    }

    const validSquad = validateTeamLegality(bestTeam.map((x) => x.spec), {
      disallowArceus: req.disallowArceus,
      sim,
      inBox: prepared.inBox,
      lockedSet,
      excludeSet,
      elite: false,
      maxLeg,
      maxSize: teamSize,
      maxFriends
    });

    if (!validSquad.length) {
      return { ok: false, mode, error: `未能组成合法的 ${teamSize} 人团本队伍` };
    }

    // Ensure own slots precede lent slots
    validSquad.sort((a, b) => (a.isLent ? 1 : 0) - (b.isLent ? 1 : 0));

    const itemByUid = new Map(bestTeam.map((x) => [x.spec.uid, x]));
    const validItems = validSquad.map((sp) => itemByUid.get(sp.uid) || scoreSingleRaidMember(sp, baseBossModel, raidWeather, night, model, sim)).filter(Boolean);
    const raidMetrics = evaluateRaidSquadMetrics(bossId, bossInfo, validItems, raidWeather, night, model, sim, fixedBotPerSlotDps);

    // Guard toUnbanDamaging against DPS loss
    const rawBanDiff = diffTeamStatusBans(prepared.save, validSquad, deps, { night });
    const banDiff = rawBanDiff.items.length
      ? buildFilteredBanDiff(
          rawBanDiff,
          validSquad,
          (trialSquad) => {
            const items = trialSquad.map((sp) => scoreSingleRaidMember(sp, baseBossModel, raidWeather, night, model, sim)).filter(Boolean);
            return evaluateRaidSquadMetrics(bossId, bossInfo, items, raidWeather, night, model, sim, fixedBotPerSlotDps);
          },
          (trial) => Boolean(trial && trial.ownDpsSum > raidMetrics.ownDpsSum + 1)
        )
      : rawBanDiff;

    const dpsByUid = new Map(validItems.map((x) => [x.spec.uid, x.dps]));
    const effByUid = new Map(validItems.map((x) => [x.spec.uid, x.eff || 1]));
    const sumDps = validSquad.reduce((s, sp) => s + (dpsByUid.get(sp.uid) || 0), 0);
    const avgDps = Math.round(sumDps / Math.max(1, validSquad.length));
    const bestEff = Math.max(1, ...validSquad.map((sp) => effByUid.get(sp.uid) || 1));
    const bossName = getMonDisplayName(bossId, model, sim, overlay);
    const lentSlots = validSquad.filter((s) => s.isLent);
    const friendLendCount = lentSlots.length;
    // Live Shiny Raid has 0% friend loot bonus (never show phantom "+X%掉率"!)
    const summary = isSplitRaid
      ? `团本均伤 ${avgDps} · 约 ${raidMetrics.estTurns} 回${friendLendCount > 0 ? ` · 含 ${friendLendCount} 只好友助战` : ""}`
      : `${isFete ? "庆典团本" : "双人团本"} · 均伤 ${avgDps} · 约 ${raidMetrics.estTurns} 回${friendLendCount > 0 ? " · 含好友助战" : ""}`;

    return {
      ok: true,
      mode,
      size: teamSize,
      uids: validSquad.map(physUidOf),
      slots: validSquad.map((s) => toSlotDto(s, model, sim, overlay, {
        dmgPct: sumDps > 0 ? Math.round(((dpsByUid.get(s.uid) || 0) / sumDps) * 100) : null,
        ban: banDiff.optByUid[physUidOf(s)] || []
      })),
      summary,
      statusBanDiff: banDiff.items,
      meta: {
        bossId,
        bossName,
        reg: req.reg ? groupOfReg(req.reg) : "",
        strategy: "safe",
        splitRaid: isSplitRaid,
        maxLeg,
        avgDps,
        bestEff,
        bossHp: raidMetrics.bossHp,
        bossPower: raidMetrics.bossPower,
        aura: raidMetrics.aura,
        estTurns: raidMetrics.estTurns,
        weather: raidWeather,
        isNight: night,
        friendLendUsed: friendLendCount > 0,
        friendLendCount,
        friendLootBonus: 0,
        statusBanDiffCount: banDiff.items.length
      }
    };
  }

  function solveLeagueMode(prepared, req, deps, ctx) {
    const { model, sim, overlay } = deps;
    const { lockedSet, excludeSet, night, parisDay, autoSwitch, allowUnequipMega } = ctx;

    const reg = groupOfReg(req.reg || "kanto");
    if (!sim.LEAGUES || !sim.LEAGUES[reg]) {
      return { ok: false, mode: "league", error: `无效的联盟地区: ${req.reg}` };
    }

    const tier = Math.min(5, Math.max(0, Math.floor(Number(req.tier ?? req.eliteTier) || 0)));
    const isElite = tier >= 1;
    const maxLeg = isElite ? (model.ELITE?.LEGENDS ?? 1) : 6;

    const specs = buildEligibleSpecs(prepared, {
      disallowArceus: req.disallowArceus,
      mode: "league",
      model,
      sim,
      targetReg: reg,
      linkMode: "match",
      dedupSingleTeam: true,
      allowUnequipMega,
      parisDay,
      lockedSet,
      excludeSet
    });

    if (!specs.length) {
      return { ok: false, mode: "league", error: `没有可用于${REGION_ZH[reg] || reg}联盟的宝可梦` };
    }

    const LEAGUE_CAL_SEED_OFFSET = 200003;
    const calRuns = Math.max(200, Math.min(400, Math.floor(Number(req.calRuns) || 200)));

    const res = sim.optimizeLeagueSquad(reg, tier, specs, {
      maxLeg,
      night,
      autoSwitch
    });

    const rawSquad = res?.squad || [];
    const validSquad = validateTeamLegality(rawSquad, {
      disallowArceus: req.disallowArceus,
      sim,
      inBox: prepared.inBox,
      lockedSet,
      excludeSet,
      elite: isElite,
      maxLeg,
      maxSize: 6
    });

    if (!validSquad.length) {
      return { ok: false, mode: "league", error: "未能组成合法的 6 人精英联盟队伍" };
    }

    // ALWAYS run fresh-seed N = 200 calibration with current live mon.ban
    let liveSim = res?.sim || {};
    if (typeof sim.simulateLeagueSquad === "function") {
      const cal = sim.simulateLeagueSquad(reg, tier, validSquad, calRuns, {
        night,
        autoSwitch,
        seedOffset: LEAGUE_CAL_SEED_OFFSET
      });
      if (cal && cal.valid) liveSim = cal;
    }

    const liveRuns = Number.isInteger(liveSim.runs) && liveSim.runs > 0 ? liveSim.runs : calRuns;
    const liveWins = Number.isInteger(liveSim.wins)
      ? liveSim.wins
      : Math.round(((Number(liveSim.exactWinRate ?? liveSim.winRate) || 0) / 100) * liveRuns);
    const liveExactWinRate = Number.isFinite(Number(liveSim.exactWinRate))
      ? Number(liveSim.exactWinRate)
      : Number(((liveWins / liveRuns) * 100).toFixed(2));
    const liveWinRate = Math.round(liveExactWinRate);
    const liveCi = wilsonCi95(liveWins, liveRuns);

    // Evaluate candidate ban adjustments (banning harmful status moves / unbanning damaging moves)
    // Only recommend bans that genuinely improve verified League WR; expose BOTH liveWinRate and afterBanWinRate!
    const squadWithRecBans = validSquad.map((sp) => Object.assign({}, sp));
    let anyRecChanged = false;
    if (typeof sim.simulateLeagueSquad === "function" && typeof sim.buildMovePool === "function") {
      let curBestExact = liveExactWinRate;
      const shouldProbeStatusBans = liveExactWinRate < 99.5 || (Number(liveSim.avgKOsPerTrainer) || 0) > 0.6;
      const probeRuns = 80;

      for (let i = 0; i < squadWithRecBans.length; i++) {
        const sp = squadWithRecBans[i];
        const liveBanArr = Array.isArray(sp.ban) ? sp.ban.map(String).filter(Boolean) : [];
        const liveBanSet = new Set(liveBanArr);
        let fullPool = null;
        try {
          fullPool = sim.buildMovePool(sp.id, sp.level || 100, null, night, null);
        } catch (_) {
          fullPool = null;
        }
        if (!fullPool) continue;
        const statusKeys = (fullPool.sts || []).map((m) => String(m.key || m.k || "")).filter(Boolean);
        const dmgKeys = new Set((fullPool.dmg || []).map((m) => String(m.key || m.k || "")).filter(Boolean));
        const unbannedStatus = statusKeys.filter((k) => !liveBanSet.has(k));
        const bannedDmg = liveBanArr.filter((k) => dmgKeys.has(k));

        // Start from live bans as default recommendation (prevents blind toUnbanDamaging suggestions!)
        let bestBanForMon = liveBanArr.slice();
        const candidateBans = [];
        if (bannedDmg.length > 0) {
          candidateBans.push(liveBanArr.filter((k) => !dmgKeys.has(k)));
        }
        if (shouldProbeStatusBans && unbannedStatus.length > 0) {
          candidateBans.push(Array.from(new Set([...liveBanArr, ...unbannedStatus])));
          if (bannedDmg.length > 0) {
            candidateBans.push(Array.from(new Set([...liveBanArr.filter((k) => !dmgKeys.has(k)), ...unbannedStatus])));
          }
        }
        if (candidateBans.length > 0) {
          const baseProbe = sim.simulateLeagueSquad(reg, tier, squadWithRecBans, probeRuns, {
            night,
            autoSwitch,
            seedOffset: LEAGUE_CAL_SEED_OFFSET
          });
          let bestProbeWr = Number(baseProbe?.exactWinRate ?? baseProbe?.winRate ?? curBestExact);
          for (let ci = 0; ci < candidateBans.length; ci++) {
            const candBan = candidateBans[ci];
            const trialSquad = squadWithRecBans.map((m, idx) =>
              idx === i ? Object.assign({}, m, { ban: candBan.length ? candBan : null }) : m
            );
            const pr = sim.simulateLeagueSquad(reg, tier, trialSquad, probeRuns, {
              night,
              autoSwitch,
              seedOffset: LEAGUE_CAL_SEED_OFFSET
            });
            const pWr = Number(pr?.exactWinRate ?? pr?.winRate ?? 0);
            if (pr && pr.valid && pWr > bestProbeWr + 1.5) {
              bestProbeWr = pWr;
              bestBanForMon = candBan;
            }
          }
        }
        const changed =
          bestBanForMon.length !== liveBanArr.length ||
          bestBanForMon.some((k) => !liveBanSet.has(k));
        if (changed) {
          anyRecChanged = true;
          squadWithRecBans[i] = Object.assign({}, sp, {
            ban: bestBanForMon.length ? bestBanForMon : null,
            recommendedBan: bestBanForMon.slice()
          });
        } else {
          squadWithRecBans[i] = Object.assign({}, sp, { recommendedBan: liveBanArr.slice() });
        }
      }
    }

    let afterBanSim = null;
    if (anyRecChanged && typeof sim.simulateLeagueSquad === "function") {
      const verified = sim.simulateLeagueSquad(reg, tier, squadWithRecBans, calRuns, {
        night,
        autoSwitch,
        seedOffset: LEAGUE_CAL_SEED_OFFSET
      });
      const vWr = Number(verified?.exactWinRate ?? verified?.winRate ?? 0);
      if (verified && verified.valid && vWr > liveExactWinRate + 0.5) {
        afterBanSim = verified;
      } else {
        // Revert recommendations if full N=200 verification did not confirm genuine improvement
        anyRecChanged = false;
        for (let i = 0; i < squadWithRecBans.length; i++) {
          const origBan = Array.isArray(validSquad[i].ban) ? validSquad[i].ban.slice() : [];
          squadWithRecBans[i] = Object.assign({}, validSquad[i], { recommendedBan: origBan });
        }
      }
    }

    const activeSim = afterBanSim || liveSim;
    const afterRuns = afterBanSim ? (Number.isInteger(afterBanSim.runs) ? afterBanSim.runs : calRuns) : liveRuns;
    const afterWins = afterBanSim
      ? (Number.isInteger(afterBanSim.wins) ? afterBanSim.wins : Math.round(((Number(afterBanSim.exactWinRate ?? afterBanSim.winRate) || 0) / 100) * afterRuns))
      : liveWins;
    const afterExactWinRate = afterBanSim
      ? Number(afterBanSim.exactWinRate ?? ((afterWins / afterRuns) * 100).toFixed(2))
      : liveExactWinRate;
    const afterBanWinRate = afterBanSim ? Math.round(afterExactWinRate) : null;
    const winRate = afterBanWinRate != null ? afterBanWinRate : liveWinRate;
    const ci = afterBanSim ? wilsonCi95(afterWins, afterRuns) : liveCi;

    const avgTurns = Number((Number(activeSim.avgTurns) || 0).toFixed(1));
    const avgKOs = Number((Number(activeSim.avgKOs) || 0).toFixed(1));
    const avgHpPct = Number((Number(activeSim.avgHpPct) || 0).toFixed(1));
    const dmgPcts = Array.isArray(activeSim.dmgPcts) ? activeSim.dmgPcts : [];
    const tierLabel = tier > 0 ? `精英 ${ROMAN[tier]}` : "联盟挑战";
    const regName = REGION_ZH[reg] || reg;
    const banDiff = anyRecChanged
      ? diffTeamStatusBans(prepared.save, squadWithRecBans, deps, { night })
      : {
          items: [],
          liveByUid: Object.fromEntries(validSquad.map((s) => [physUidOf(s), Array.isArray(s.ban) ? s.ban.slice() : []])),
          optByUid: Object.fromEntries(validSquad.map((s) => [physUidOf(s), Array.isArray(s.ban) ? s.ban.slice() : []]))
        };

    const wrText = afterBanWinRate != null && afterBanWinRate !== liveWinRate
      ? `当前招式 ${liveWinRate}% → 调招后 ${afterBanWinRate}%`
      : `胜率 ${liveWinRate}%`;

    return {
      ok: true,
      mode: "league",
      size: 6,
      uids: validSquad.map(physUidOf),
      slots: validSquad.map((s, idx) => toSlotDto(s, model, sim, overlay, {
        dmgPct: dmgPcts[idx] ?? null,
        ban: banDiff.optByUid[physUidOf(s)] || []
      })),
      summary: `${regName}${tierLabel} · ${wrText} · 均剩 HP ${Math.round(avgHpPct)}% · 均 ${avgTurns} 回`,
      statusBanDiff: banDiff.items,
      meta: {
        reg,
        regName,
        tier,
        tierLabel,
        elite: isElite,
        strategy: "safe",
        winRate,
        liveWinRate,
        ...(afterBanWinRate != null ? { afterBanWinRate } : {}),
        exactWinRate: afterExactWinRate,
        liveExactWinRate,
        wins: afterWins,
        liveWins,
        calRuns: liveRuns,
        calibrated: true,
        winRateCiLow: ci.low,
        winRateCiHigh: ci.high,
        liveWinRateCiLow: liveCi.low,
        avgHpPct,
        avgTurns,
        avgKOs,
        autoSwitch,
        isNight: night,
        statusBanDiffCount: banDiff.items.length
      }
    };
  }

  function makeUgCalSeed(canonTheme, fromFloor, isNight) {
    let h = 2166136261;
    const str = `ugcal|${canonTheme}|${fromFloor}|${isNight ? 1 : 0}`;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
    }
    return (h ^ 0x517cc1b7) >>> 0;
  }

  function solveUndergroundMode(prepared, req, deps, ctx) {
    const { model, sim, overlay } = deps;
    const { lockedSet, excludeSet, night, parisDay, allowUnequipMega } = ctx;
    const save = prepared.save;

    const canonTheme =
      typeof sim.normalizeUndergroundTheme === "function"
        ? sim.normalizeUndergroundTheme(req.theme)
        : String(req.theme || "").trim().toLowerCase();

    if (!canonTheme || (typeof sim.hasUndergroundTheme === "function" && !sim.hasUndergroundTheme(canonTheme))) {
      return { ok: false, mode: "underground", error: `无效的地下洞窟主题: ${req.theme}` };
    }

    const bayIdx = req.bay != null && Number.isInteger(Number(req.bay)) && Number(req.bay) >= 0 && Number(req.bay) <= 3
      ? Number(req.bay)
      : null;
    const effectiveExcludeSet = new Set(excludeSet);
    for (const slot of Array.isArray(save.under?.slots) ? save.under.slots : []) {
      for (const uid of Array.isArray(slot?.team) ? slot.team : []) effectiveExcludeSet.add(String(uid));
      for (const mon of Array.isArray(slot?.mons) ? slot.mons : []) if (mon) effectiveExcludeSet.add(String(mon.uid));
    }
    if (save.under?.day === parisDay) {
      for (const uid of collectUsedKeys(save.under.used)) effectiveExcludeSet.add(uid);
    }
    if (bayIdx != null && req.ignoreEventTeams !== true && save.eventTeams && typeof save.eventTeams === "object") {
      const ownSaved = new Set(
        Array.isArray(save.eventTeams["under:" + bayIdx])
          ? save.eventTeams["under:" + bayIdx].map((u) => String(u || "").trim()).filter(Boolean)
          : []
      );
      for (let b = 0; b < 4; b++) {
        if (b === bayIdx) continue;
        const otherTeam = save.eventTeams["under:" + b];
        if (!Array.isArray(otherTeam)) continue;
        for (let i = 0; i < otherTeam.length; i++) {
          const u = String(otherTeam[i] || "").trim();
          if (u && (u.startsWith("f:") || !ownSaved.has(u))) effectiveExcludeSet.add(u);
        }
      }
    }

    // Multi-team mode: keep ALL eligible distinct-UID instances, then sort & cap top 90
    const allEligible = buildEligibleSpecs(prepared, {
      disallowArceus: req.disallowArceus,
      mode: "underground",
      model,
      sim,
      targetReg: "sinnoh",
      linkMode: "match",
      dedupSingleTeam: false,
      allowUnequipMega,
      parisDay,
      lockedSet,
      excludeSet: effectiveExcludeSet
    });

    // Same league gates as PCC.world.regionDone, including saves past the league chapter.
    const badges = Array.isArray(save.adv?.badges) ? save.adv.badges : [];
    const done = reg => {
      const i = REGIONS_6.findIndex(r => r.id === reg);
      return i >= 0 && (Number(save.adv?.unlocked) > [13,29,47,64,82,100][i] ||
        badges.includes(["Maître","Maître Johto","Maître Hoenn","Maître Sinnoh","Maître Unys","Maître Kalos"][i]));
    };
    if (done("sinnoh")) {
      for (const offer of ctx.friendOffers) {
        if (!effectiveExcludeSet.has(offer.uid) && done(offer.reg)) allEligible.push(offer);
      }
    }
    if (!allEligible.length) {
      return { ok: false, mode: "underground", error: "没有可派出地下探险的空闲宝可梦" };
    }

    const pwrScore = (sp) => {
      const b = sim.monInfo(sp.id)?.b || [];
      let bst = 0;
      for (let i = 0; i < b.length; i++) bst += Number(b[i]) || 0;
      return (
        (sp.level >= 100 ? 1e8 : 0) +
        sp.rank * 1e6 +
        sp.level * 5e3 +
        (sp.shiny ? 2000 : 0) +
        bst
      );
    };

    // A large friends list must leave room for owned teammates.
    const ranked = allEligible.sort((a, b) => pwrScore(b) - pwrScore(a));
    const own = new Set(ranked.filter(sp => !sp.isLent).slice(0, 60));
    const top90Specs = [...own, ...ranked.filter(sp => !own.has(sp)).slice(0, 90 - own.size)];

    const kalosDone = badges.includes("Maître Kalos");
    const maxWildDex = kalosDone
      ? 721
      : badges.includes("Maître Unys")
        ? 649
        : badges.includes("Maître Sinnoh")
          ? 493
          : 386;
    const arceusUnlocked = Boolean(
      save.wb?.live ||
      save.seen?.[493] ||
      save.dex?.[493] ||
      (save.under?.plates && Object.keys(save.under.plates).length)
    );
    const remainingPlates = computeRemainingPlates(save);
    const stoneDry = Number(save.under?.stoneDry) || 0;
    const startFloors = Array.isArray(model.UNDERGROUND?.START_FLOORS)
      ? model.UNDERGROUND.START_FLOORS
      : [25, 50, 75, 100, 150];
    const bestUnder = Math.max(Number(save.under?.top) || 0, Number(save.under?.best) || 0);
    let defaultFromFloor = 1;
    for (let i = 0; i < startFloors.length; i++) {
      if (bestUnder >= startFloors[i]) defaultFromFloor = startFloors[i];
    }
    const fromFloor = Number(req.fromFloor) > 0 ? Math.floor(Number(req.fromFloor)) : defaultFromFloor;
    const searchRuns = Math.max(6, Math.min(30, Math.floor(Number(req.runs) || 14)));
    const calRuns = Math.max(40, Math.min(100, Math.floor(Number(req.calRuns) || 40)));
    const ugCalSeed = makeUgCalSeed(canonTheme, fromFloor, night);

    const res = sim.optimizeUndergroundSquad(canonTheme, top90Specs, {
      fromFloor,
      runs: searchRuns,
      megaUnlocked: true,
      kalosDone,
      arceusUnlocked,
      remainingPlates,
      stoneDry,
      maxWildDex,
      isNight: night,
      defaultShinyBonus: 0,
      allowMultiMega: false,
      allowDupSpecies: false,
      trackStats: true
    });

    const rawSquad = res?.squad || [];
    const validSquad = validateTeamLegality(rawSquad, {
      disallowArceus: req.disallowArceus,
      sim,
      inBox: prepared.inBox,
      lockedSet,
      excludeSet: effectiveExcludeSet,
      elite: false,
      maxLeg: Infinity,
      maxSize: model.UNDERGROUND?.TEAM || 3
    });

    if (validSquad.length !== (model.UNDERGROUND?.TEAM || 3)) {
      return { ok: false, mode: "underground", error: "未能组成合法的 3 人地下探险队伍" };
    }

    // ALWAYS run independent fresh-seed calibration (N >= 40) to remove Winner's Curse & export p20Floor
    let sm = res?.sim || {};
    if (typeof sim.simulateUndergroundSquad === "function") {
      const calSim = sim.simulateUndergroundSquad(canonTheme, validSquad, calRuns, {
        fromFloor,
        megaUnlocked: true,
        kalosDone,
        arceusUnlocked,
        remainingPlates,
        stoneDry,
        maxWildDex,
        isNight: night,
        defaultShinyBonus: 0,
        seed: ugCalSeed,
        trackStats: true
      });
      if (calSim && calSim.valid) sm = calSim;
    }

    // Guard toUnbanDamaging with statistically significant paired-seed simulation gain check
    // (require genuine >= +3F & +2% shardEq gain across 2 independent seeds so single-seed RNG noise
    // never blindly recommends unbanning weak moves like Dialga #483!)
    const rawBanDiff = diffTeamStatusBans(prepared.save, validSquad, deps, { night });
    const baseFloor = Number(sm.avgFloor) || 0;
    const baseShardEq = Number(sm.shardEq) || 0;
    const ugGuardSeed2 = (ugCalSeed ^ 0x9e3779b9) >>> 0;
    let baseSim2 = null;
    const banDiff = typeof sim.simulateUndergroundSquad === "function" && rawBanDiff.items.length
      ? buildFilteredBanDiff(
          rawBanDiff,
          validSquad,
          (trialSquad) => {
            const t1 = sim.simulateUndergroundSquad(canonTheme, trialSquad, calRuns, {
              fromFloor,
              megaUnlocked: true,
              kalosDone,
              arceusUnlocked,
              remainingPlates,
              stoneDry,
              maxWildDex,
              isNight: night,
              defaultShinyBonus: 0,
              seed: ugCalSeed
            });
            if (!t1 || !t1.valid || Number(t1.avgFloor) < baseFloor + 2 || Number(t1.shardEq) < baseShardEq * 1.015) {
              return { pass: false };
            }
            if (!baseSim2) {
              baseSim2 = sim.simulateUndergroundSquad(canonTheme, validSquad, calRuns, {
                fromFloor,
                megaUnlocked: true,
                kalosDone,
                arceusUnlocked,
                remainingPlates,
                stoneDry,
                maxWildDex,
                isNight: night,
                defaultShinyBonus: 0,
                seed: ugGuardSeed2
              });
            }
            const t2 = sim.simulateUndergroundSquad(canonTheme, trialSquad, calRuns, {
              fromFloor,
              megaUnlocked: true,
              kalosDone,
              arceusUnlocked,
              remainingPlates,
              stoneDry,
              maxWildDex,
              isNight: night,
              defaultShinyBonus: 0,
              seed: ugGuardSeed2
            });
            if (!t2 || !t2.valid || !baseSim2 || !baseSim2.valid) return { pass: false };
            const meanDeltaFloor = ((Number(t1.avgFloor) - baseFloor) + (Number(t2.avgFloor) - Number(baseSim2.avgFloor))) * 0.5;
            const meanBaseShard = (baseShardEq + Number(baseSim2.shardEq)) * 0.5;
            const meanTrialShard = (Number(t1.shardEq) + Number(t2.shardEq)) * 0.5;
            return {
              pass: Number(t2.avgFloor) >= Number(baseSim2.avgFloor) &&
                meanDeltaFloor >= 3.0 &&
                meanTrialShard >= meanBaseShard * 1.02
            };
          },
          (trial) => Boolean(trial && trial.pass)
        )
      : rawBanDiff;

    const avgFloor = Math.round(Number(sm.avgFloor) || 0);
    const p20Floor = Math.round(Number(sm.p20) || 0);
    const shardEq = Math.round(Number(sm.shardEq) || 0);
    const sph = Math.round(Number(sm.sph) || 0);
    const plates = sm.loot && Number.isFinite(Number(sm.loot.plates)) ? Number(sm.loot.plates) : 0;
    const dmgPcts = Array.isArray(sm.dmgPcts) ? sm.dmgPcts : [];
    const themeName = THEME_ZH[canonTheme] || canonTheme;

    return {
      ok: true,
      mode: "underground",
      size: model.UNDERGROUND?.TEAM || 3,
      uids: validSquad.map(physUidOf),
      slots: validSquad.map((s, idx) => toSlotDto(s, model, sim, overlay, {
        dmgPct: dmgPcts[idx] ?? null,
        ban: banDiff.optByUid[physUidOf(s)] || []
      })),
      summary: `${themeName} · 预计均 ${avgFloor}F · P20 ${p20Floor}F`,
      statusBanDiff: banDiff.items,
      meta: {
        theme: canonTheme,
        themeName,
        bay: req.bay != null ? Number(req.bay) : null,
        fromFloor,
        avgFloor,
        p20Floor,
        p20: p20Floor,
        shardEq,
        sph,
        remainingPlates,
        plates,
        calRuns: Number.isInteger(sm.runs) ? sm.runs : calRuns,
        calibrated: true,
        isNight: night,
        statusBanDiffCount: banDiff.items.length
      }
    };
  }

  // ============================================================================
  // Main Entrypoint: solveBattleTeam(rawSave, req)
  // ============================================================================
  function solveBattleTeam(rawSave, rawReq) {
    const t0 = Date.now();
    const req = rawReq && typeof rawReq === "object" ? rawReq : {};
    const rawMode = String(req.mode || "").trim().toLowerCase();
    const mode = MODE_ALIASES[rawMode] || rawMode;

    const fail = (error, extra) => Object.assign({
      ok: false,
      mode,
      size: 0,
      uids: [],
      slots: [],
      summary: "",
      error: String(error || "求解失败"),
      meta: { ms: Number((Date.now() - t0).toFixed(2)), cached: false }
    }, extra && typeof extra === "object" ? extra : null);

    const deps = getDeps();
    if (!deps.model || !deps.sim || !deps.guide || !deps.raid) {
      return fail("战斗求解引擎依赖未完整加载");
    }

    const prepared = prepareSave(rawSave, deps.guide);
    if (!prepared) {
      return fail("无法解析有效存档数据");
    }

    const nowMs = isValidNum(req.now ?? req.nowMs) ? Number(req.now ?? req.nowMs) : Date.now();
    const paris = getParisInfo(nowMs, deps.overlay);
    const parisDay = typeof req.parisDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.parisDay.trim())
      ? req.parisDay.trim()
      : paris.dateKey;
    const night = resolveIsNight(req, nowMs);
    const autoSwitch = req.autoSwitch !== undefined && req.autoSwitch !== null
      ? Boolean(req.autoSwitch)
      : (prepared.save.autoSwitch !== false);

    const lockedArr = Array.isArray(req.lockedUids) ? req.lockedUids : [];
    const excludeArr = Array.isArray(req.excludeUids) ? req.excludeUids : [];
    const lockedSet = new Set(lockedArr.map((x) => String(x)).filter(Boolean));
    const excludeSet = new Set(excludeArr.map((x) => String(x)).filter(Boolean));
    // FriendLend forbids every loan against Arceus. Exclude before variant
    // deduplication so even a stronger borrowed copy cannot hide an owned one.
    const noFriends = isArceusChallenge(req, mode);
    if (noFriends) {
      for (const m of prepared.save.mons) {
        if (m && m.uid != null && isBorrowedMon(m)) excludeSet.add(String(m.uid));
      }
    }
    const lockedHash = hashStrings(lockedArr);
    const excludeHash = hashStrings(excludeArr);
    const strategy = normalizeStrategy(req);
    const allowUnequipMega = Boolean(req.allowUnequipMega);
    const ugFriendsOff = mode === "underground" && (req.considerFriends === false || req.useFriends === false ||
      req.includeFriends === false || req.maxFriends === 0 || req.friends === false);
    const source = mode === "underground" && (req.friends === true || (req.friends == null && (req.considerFriends || req.useFriends)))
      ? prepared.save._pccFriends : req.friends;
    const friendOffers = normalizeFriendLendOffers(noFriends || ugFriendsOff ? null : source, prepared.save, parisDay, deps, {
      lockedSet,
      excludeSet
    });
    const friendsHash = hashStrings(
      friendOffers.map(f => JSON.stringify(f))
    );

    const isBossLike = mode === "legend" || mode === "megachapter" || mode === "megaraid" || mode === "wb_capture" || mode === "event";
    const outdoorHourSlot = isBossLike && req.weather === undefined && OUTDOOR_LEGEND_ZONES[Number(req.bossId)]
      ? Math.floor(nowMs / WEATHER_SLOT_MS)
      : "";
    const wbKeySlot = mode === "wb_shield" ? (req.wbDay ?? paris.wbDayKey) : "";

    const cacheKey = [
      prepared.saveSig,
      mode,
      strategy,
      req.bossId ?? "",
      Array.isArray(req.bossIds) ? req.bossIds.map(Number).sort((a, b) => a - b).join(",") : "",
      req.zoneId ?? "",
      req.tier ?? req.eliteTier ?? "",
      req.rawTier ?? "",
      req.typeKey ?? "",
      req.floor ?? "",
      req.camp ?? "",
      req.taste ?? "",
      req.day ?? "",
      req.run ?? "",
      req.theme ?? "",
      req.bay ?? "",
      req.ignoreEventTeams === true ? 1 : 0,
      req.reg ?? "",
      req.fromFloor ?? "",
      req.runs ?? "",
      req.calRuns ?? "",
      req.attacksLeft ?? "",
      req.boost ?? "",
      req.teamIndex ?? "",
      req.wbEd ?? "",
      req.two ?? "",
      req.bossType ?? "",
      wbKeySlot,
      req.weather === undefined ? 1 : 0,
      req.weather ?? "",
      outdoorHourSlot,
      req.bossShiny == null ? "" : (req.bossShiny ? 1 : 0),
      req.bypassLink ? 1 : 0,
      req.disallowArceus ? 1 : 0,
      noFriends ? 1 : 0,
      req.includeFriends === false ? 0 : 1,
      req.maxFriends ?? "",
      req.splitRaid ? 1 : 0,
      req.maxOwn ?? "",
      allowUnequipMega ? 1 : 0,
      autoSwitch ? 1 : 0,
      night ? 1 : 0,
      parisDay,
      lockedHash,
      excludeHash,
      friendsHash
    ].join("|");

    if (!req.noCache) {
      const hit = lruGet(cacheKey);
      if (hit) {
        cacheHits++;
        return cloneResultWithMeta(hit, Date.now() - t0, true);
      }
    }
    cacheMisses++;

    const ctx = {
      lockedSet,
      excludeSet,
      night,
      nowMs,
      paris,
      parisDay,
      isWeekend: isParisDateWeekend(parisDay),
      autoSwitch,
      strategy,
      allowUnequipMega,
      friendOffers
    };

    let result;
    try {
      switch (mode) {
        case "legend":
        case "megachapter":
        case "megaraid":
        case "wb_capture":
        case "event":
          result = solveBossMode(mode, prepared, req, deps, ctx);
          break;
        case "candy":
          result = solveCandyMode(prepared, req, deps, ctx);
          break;
        case "bloc":
          result = solveBlocMode(prepared, req, deps, ctx);
          break;
        case "wb_shield":
          result = solveWbShieldMode(prepared, req, deps, ctx);
          break;
        case "shiny_raid":
        case "fete15":
          result = solveShinyRaidMode(mode, prepared, req, deps, ctx);
          break;
        case "league":
          result = solveLeagueMode(prepared, req, deps, ctx);
          break;
        case "underground":
          result = solveUndergroundMode(prepared, req, deps, ctx);
          break;
        default:
          return fail(`不支持的战斗模式: ${mode || "(empty)"}`);
      }
    } catch (err) {
      return fail(err && err.message ? err.message : String(err));
    }

    const elapsed = Date.now() - t0;
    if (result && result.ok) {
      lruSet(cacheKey, result);
      return cloneResultWithMeta(result, elapsed, false);
    }
    const extraFail = result && result.unsupported
      ? { unsupported: true, reason: result.reason || result.error || "不支持该目标" }
      : null;
    return fail(result && result.error ? result.error : "求解未返回有效队伍", extraFail);
  }

  function buildSpecsForTeamUids(prepared, teamUids, deps, offers = []) {
    const { sim } = deps;
    // Use the same regional shiny dex bonus as the optimizer (including 0).
    // Relax inBox restriction so saved team mons currently dispatched in Underground/Pension still evaluate cleanly!
    const rawMons = deps.guide?.collection ? prepared.ensureCollection().mons : prepared.save.mons;
    const byUid = new Map();
    for (let i = 0; i < rawMons.length; i++) {
      const m = rawMons[i];
      if (!m || m.uid == null) continue;
      const key = String(m.uid);
      const isInBox = prepared.inBox.has(key);
      if (!byUid.has(key) || isInBox) {
        byUid.set(key, isInBox ? m : Object.assign({ _busyInActivity: Boolean(m.activity || !isInBox) }, m));
      }
    }
    // The picker can already show a loan while its saved copy is still pending.
    for (const offer of offers) byUid.set(offer.uid, offer);
    // Also index FriendLend borrowed copies (save.fl.copies["f:<friendUid>:<monUid>"])
    const flCopies = prepared.save?.fl?.copies;
    if (flCopies && typeof flCopies === "object") {
      for (const [copyKey, copyMon] of Object.entries(flCopies)) {
        if (!copyMon || typeof copyMon !== "object") continue;
        const uid = copyMon.uid != null ? String(copyMon.uid) : String(copyKey);
        if (!byUid.has(uid)) {
          byUid.set(uid, Object.assign({ uid, _borrowed: true }, copyMon));
        }
      }
    }
    const lentSet = new Set(
      Array.isArray(prepared.save?.eventTeams?.lend)
        ? prepared.save.eventTeams.lend.map((x) => String(x || "")).filter(Boolean)
        : []
    );
    const specs = [];
    const rawMatched = [];
    let borrowedCount = 0;
    let lentCount = 0;
    let busyCount = 0;
    const seen = new Set();
    for (let i = 0; i < teamUids.length; i++) {
      const u = String(teamUids[i] || "").trim();
      if (!u || seen.has(u)) continue;
      seen.add(u);
      const m = byUid.get(u);
      if (!m) continue;
      const id = Number(m.id);
      if (!Number.isInteger(id) || !sim.monInfo(id)) continue;
      const isBorrowed = isBorrowedMon(m);
      if (isBorrowed) borrowedCount++;
      if (!isBorrowed && lentSet.has(u)) lentCount++;
      if (!isBorrowed && (m._busyInActivity || m.activity)) busyCount++;
      const canShiny = typeof sim.canBeShiny === "function" ? sim.canBeShiny(id) : (id !== 90225 && id !== 90125);
      const shiny = Boolean(m.shiny) && canShiny;
      const hasMonSb =
        m.sb !== undefined &&
        m.sb !== null &&
        m.sb !== "" &&
        Number.isFinite(Number(m.sb)) &&
        Number(m.sb) >= 0;
      const hasExplicitBonus =
        m.shinyBonus !== undefined &&
        m.shinyBonus !== null &&
        m.shinyBonus !== "" &&
        Number.isFinite(Number(m.shinyBonus));
      const maxShinyBonus = deps.model?.combat?.SHINY_DEX?.MAX ?? deps.model?.SHINY_DEX?.MAX ?? 0.2;
      const defaultShinyBonus = deps.model?.combat?.SHINY_STAT_BONUS ?? deps.model?.SHINY_STAT_BONUS ?? 0.1;
      const shinyBonus = shiny
        ? (isBorrowed
            ? (hasMonSb
                ? Math.min(maxShinyBonus, Number(m.sb) / 100)
                : (hasExplicitBonus ? Math.max(0, Math.min(maxShinyBonus, Number(m.shinyBonus))) : defaultShinyBonus))
            : (hasExplicitBonus ? Number(m.shinyBonus) : 0))
        : 0;
      specs.push({
        uid: u,
        id,
        level: Math.max(1, Math.min(100, Math.floor(Number(m.level) || 1))),
        rank: Math.max(0, Math.min(5, Math.floor(Number(m.rank) || 0))),
        shiny,
        ...(shiny && isBorrowed && hasMonSb ? { sb: Number(m.sb) } : {}),
        shinyBonus,
        godStat: isBorrowed ? 0 : m.godStat,
        taste: m.taste || null,
        ban: Array.isArray(m.ban) && m.ban.length ? m.ban.slice() : null,
        borrowed: isBorrowed,
        isLent: isBorrowed,
        lootBonus: isBorrowed ? Number(m.lootBonus ?? m.friendBonus) || 0 : 0,
        statMult: isBorrowed && Number(m.statMult) > 0 ? Number(m.statMult) : 1
      });
      rawMatched.push(m);
    }
    return { specs, rawMatched, borrowedCount, lentCount, busyCount };
  }

  function evaluateBattleTeam(rawSave, rawReq) {
    const t0 = Date.now();
    const deps = getDeps();
    const fail = (error, extra) => Object.assign({
      ok: false,
      mode: rawReq && rawReq.mode ? String(rawReq.mode) : "",
      teamCount: 0,
      winRate: null,
      headline: "",
      detail: "",
      tone: "idle",
      error: String(error || "评估失败"),
      meta: { ms: Date.now() - t0 }
    }, extra && typeof extra === "object" ? extra : null);

    if (!deps.model || !deps.sim) {
      return fail("缺少实机模型依赖");
    }
    const req = rawReq && typeof rawReq === "object" ? rawReq : {};
    const rawMode = String(req.mode || "").trim().toLowerCase();
    const mode = MODE_ALIASES[rawMode] || rawMode;
    const teamUids = Array.isArray(req.teamUids) ? req.teamUids.map((x) => String(x || "")).filter(Boolean) : [];

    if (teamUids.length === 0) {
      return {
        ok: true,
        mode,
        empty: true,
        teamCount: 0,
        winRate: null,
        headline: "未选择精灵",
        detail: "在左侧点选精灵后实时测算胜率",
        tone: "idle",
        meta: { ms: Date.now() - t0 }
      };
    }

    const prepared = prepareSave(rawSave, deps.guide);
    if (!prepared) return fail("存档不可用");

    const { model, sim, raid, overlay } = deps;
    const save = prepared.save || {};
    const nowMs = isValidNum(req.now ?? req.nowMs) ? Number(req.now ?? req.nowMs) : Date.now();
    const paris = getParisInfo(nowMs, overlay);
    const night = resolveIsNight(req, nowMs);
    const parisDay = typeof req.parisDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.parisDay.trim())
      ? req.parisDay.trim()
      : paris.dateKey;
    const offers = mode === "underground" ? normalizeFriendLendOffers(req.friends === true ? save._pccFriends : req.friends ?? save._pccFriends,
      save, parisDay, deps) : [];
    const { specs, rawMatched, borrowedCount, lentCount, busyCount } = buildSpecsForTeamUids(prepared, teamUids, deps, offers);
    if (isArceusChallenge(req, mode) && (borrowedCount || teamUids.some(uid => uid.startsWith("f:")))) {
      return fail("挑战阿尔宙斯不可借用好友宝可梦");
    }
    if (arceusBanned({mode, disallowArceus: req.disallowArceus}) && specs.some(sp => isArceus(sp.id))) {
      return fail("该模式禁止阿尔宙斯上阵");
    }
    if (mode === "underground" && borrowedCount > 1) return fail("每队最多使用一只好友助战");
    const borrowSuffix = borrowedCount > 0 ? ` · 含 ${borrowedCount} 只借入` : "";
    const busySuffix = busyCount > 0 ? ` · 含 ${busyCount} 只探险/忙碌中` : "";
    if (specs.length !== teamUids.length) {
      return {
        ok: true,
        mode,
        unsynced: true,
        teamCount: specs.length,
        winRate: null,
        headline: "队伍未同步",
        detail: `已匹配 ${specs.length}/${teamUids.length} 只，等待存档同步后重算`,
        tone: "idle",
        meta: { ms: Date.now() - t0 }
      };
    }

    const autoSwitch = req.autoSwitch !== undefined && req.autoSwitch !== null
      ? Boolean(req.autoSwitch)
      : (save.autoSwitch !== false);

    // sim.winRate is an integer percentage. Keep the exact sample fraction
    // separate so neither 1% nor a rounded 100% can be mistaken for certainty.
    function battleEstimate(result, targetLabel, extraMeta) {
      const { runs, avgTurns, avgKOs, avgKOsPerTrainer } = result || {};
      if (!result?.valid || !Number.isInteger(runs) || runs <= 0) {
        return fail("模拟结果不完整，暂时无法估算胜率");
      }
      let wins = result.wins;
      let winRate;
      if (Number.isInteger(wins) && wins >= 0 && wins <= runs) {
        winRate = wins / runs;
      } else {
        const rawRate = Number.isFinite(Number(result.exactWinRate))
          ? Number(result.exactWinRate)
          : Number.isFinite(Number(result.winRate))
            ? Number(result.winRate)
            : NaN;
        if (!Number.isFinite(rawRate) || rawRate < 0 || rawRate > 100) {
          return fail("模拟结果不完整，暂时无法估算胜率");
        }
        winRate = rawRate / 100;
        wins = Math.max(0, Math.min(runs, Math.round(winRate * runs)));
      }
      const pct = Number((winRate * 100).toFixed(2));
      const ci = wilsonCi95(wins, runs);
      const catchRatePct = extraMeta && extraMeta.catchRatePct != null ? extraMeta.catchRatePct : null;
      const catchTxt = catchRatePct != null ? ` (${catchRatePct}% 捕获率)` : "";
      const stats = mode === "league"
        ? `每位训练家平均倒下 ${(Number(avgKOsPerTrainer) || 0).toFixed(1)} 只`
        : `均 ${(Number(avgTurns) || 0).toFixed(1)} 回合 · 均倒 ${(Number(avgKOs) || 0).toFixed(1)} 只`;
      return {
        ok: true, mode, teamCount: specs.length, borrowedCount, lentCount, busyCount,
        winRate, winRatePct: pct, winRateCiLow: ci.low, winRateCiHigh: ci.high,
        targetLabel,
        headline: `模拟胜率 ${pct}%${catchTxt}`,
        detail: `${runs} 局 ${wins} 胜 (95%下限 ${ci.low}%) · ${specs.length} 人${borrowSuffix}${busySuffix} · ${stats}`,
        tone: pct >= 85 ? "ok" : pct >= 45 ? "warn" : "bad",
        meta: Object.assign({
          ms: Date.now() - t0,
          runs,
          wins,
          winRate: Math.round(pct),
          exactWinRate: pct,
          winRateCiLow: ci.low,
          winRateCiHigh: ci.high,
          isNight: night,
          autoSwitch
        }, extraMeta || null)
      };
    }

    try {
      if (mode === "legend" || mode === "megachapter" || mode === "megaraid" || mode === "wb_capture" || mode === "event") {
        const battle = resolveBossBattle(mode, req, deps);
        if (battle.unsupported) {
          return fail(battle.reason || battle.error, { unsupported: true, reason: battle.reason || battle.error });
        }
        if (battle.error) return fail(battle.error);
        const { bossId, effectiveMode, tier, tierLabel, zone } = battle;
        const bossName = getMonDisplayName(bossId, model, sim, overlay);
        const resolvedWeather = resolveBossWeather(bossId, zone, req, nowMs, night);
        const { bossShiny, bossShinyChance } = resolveChapterMegaShiny(bossId, zone, tier, save, req, model);
        const evalRuns = Math.max(200, Math.min(500, Math.floor(Number(req.calRuns) || 200)));
        const result = withZoneWeather(sim, bossId, resolvedWeather, () =>
          sim.simulateBossSquad(bossId, tier, specs, evalRuns, {
            night,
            bossShiny,
            autoSwitch,
            seedOffset: 100003
          })
        );
        const { catchRatePct } = battle;
        return battleEstimate(result, `${bossName} · ${tierLabel}`, {
          bossId: battle.targetId,
          tier,
          weather: resolvedWeather,
          bossShiny: Boolean(bossShiny),
          ...(bossShinyChance > 0 ? { bossShinyChance } : {}),
          ...(catchRatePct != null ? { catchRatePct } : {})
        });
      }

      if (mode === "league") {
        const reg = groupOfReg(String(req.reg || "").toLowerCase());
        if (!sim.LEAGUES || !sim.LEAGUES[reg]) return fail("未知联盟地区");
        const tier = clampTier(req.tier ?? req.eliteTier, 0, 5, 0);
        const tierLabel = tier ? `精英 ${ROMAN[tier]}` : "普通";
        const evalRuns = Math.max(200, Math.min(400, Math.floor(Number(req.calRuns) || 200)));
        const result = sim.simulateLeagueSquad(reg, tier, specs, evalRuns, {
          night,
          autoSwitch,
          seedOffset: 200003
        });
        return battleEstimate(result, `${REGION_ZH[reg] || reg}联盟 · ${tierLabel}`, {
          reg,
          tier
        });
      }

      if (mode === "underground") {
        const canonTheme = typeof sim.normalizeUndergroundTheme === "function"
          ? sim.normalizeUndergroundTheme(req.theme)
          : String(req.theme || "").toLowerCase();
        if (!canonTheme) return fail("未知洞窟主题");
        const fromFloor = Number.isFinite(Number(req.fromFloor)) ? Math.max(1, Math.floor(Number(req.fromFloor))) : 1;
        const badges = Array.isArray(save.adv?.badges) ? save.adv.badges : [];
        const kalosDone = badges.includes("Maître Kalos");
        const maxWildDex = kalosDone
          ? 721
          : badges.includes("Maître Unys")
            ? 649
            : badges.includes("Maître Sinnoh")
              ? 493
              : 386;
        const arceusUnlocked = Boolean(
          save.wb?.live ||
          save.seen?.[493] ||
          save.dex?.[493] ||
          (save.under?.plates && Object.keys(save.under.plates).length)
        );
        const remainingPlates = computeRemainingPlates(save);
        const stoneDry = Number(save.under?.stoneDry) || 0;
        const evalRuns = Math.max(40, Math.min(100, Math.floor(Number(req.calRuns) || 40)));
        const ugCalSeed = makeUgCalSeed(canonTheme, fromFloor, night);
        const simRes = sim.simulateUndergroundSquad(canonTheme, specs, evalRuns, {
          fromFloor,
          megaUnlocked: true,
          kalosDone,
          arceusUnlocked,
          remainingPlates,
          stoneDry,
          maxWildDex,
          isNight: night,
          defaultShinyBonus: 0,
          seed: ugCalSeed
        });
        const avgFloor = Math.round(Number(simRes?.avgFloor) || fromFloor);
        const p20Floor = Math.round(Number(simRes?.p20) || 0);
        const shardEq = Math.round(Number(simRes?.shardEq) || 0);
        const plates = simRes?.loot && Number.isFinite(Number(simRes.loot.plates)) ? Number(simRes.loot.plates) : 0;
        return {
          ok: true,
          mode,
          teamCount: specs.length,
          borrowedCount,
          lentCount,
          busyCount,
          winRate: null,
          avgFloor,
          p20Floor,
          targetLabel: `${THEME_ZH[canonTheme] || canonTheme}（起点 ${fromFloor}F）`,
          headline: `预计均 ${avgFloor}F · P20 ${p20Floor}F`,
          detail: `${specs.length} 人探险${borrowSuffix}${busySuffix} · ${evalRuns} 局实机模拟`,
          tone: avgFloor >= fromFloor + 80 ? "ok" : avgFloor >= fromFloor + 30 ? "warn" : "bad",
          meta: {
            ms: Date.now() - t0,
            runs: evalRuns,
            avgFloor,
            p20Floor,
            p20: p20Floor,
            shardEq,
            remainingPlates,
            plates,
            isNight: night
          }
        };
      }

      if (mode === "candy" && typeof sim.simulateCandyTower === "function") {
        const rawType = req.typeKey || save.candy?.run?.type || save.candy?.last?.type || "electric";
        const typeKey = String(rawType).trim().toLowerCase();
        const badges = Array.isArray(save.adv?.badges) ? save.adv.badges : [];
        const cap = badges.includes("Maître Kalos")
          ? 721
          : badges.includes("Maître Unys")
            ? 649
            : badges.includes("Maître Sinnoh")
              ? 493
              : 386;
        const activeRunFloor = Number(save.candy?.run?.floor) || 0;
        const fromFloor = isValidNum(req.fromFloor) && Number(req.fromFloor) >= 1
          ? Math.min(1000, Math.floor(Number(req.fromFloor)))
          : (activeRunFloor >= 1 ? Math.min(1000, Math.floor(activeRunFloor)) : 1);
        const evalRuns = Math.max(12, Math.min(32, Math.floor(Number(req.calRuns) || 16)));
        const simRes = sim.simulateCandyTower(typeKey, specs, evalRuns, {
          fromFloor,
          maxDex: cap,
          day: parisDay,
          autoSwitch,
          isNight: night,
          defaultShinyBonus: 0,
          seedOffset: 300003
        });
        if (!simRes || !simRes.valid) return fail("糖果塔模拟结果不可用");
        const typeName = TYPE_ZH[typeKey] || typeKey;
        return {
          ok: true,
          mode,
          teamCount: specs.length,
          borrowedCount,
          lentCount,
          busyCount,
          winRate: null,
          avgFloor: simRes.avgFloor,
          p20Floor: simRes.p20Floor,
          maxFloor: simRes.maxFloor,
          minFloor: simRes.minFloor,
          avgCandy: simRes.avgCandy,
          fromFloor,
          typeKey,
          targetLabel: `糖果塔 · ${typeName}系`,
          headline: `预计均 ${simRes.avgFloor}F (P20 ${simRes.p20Floor}F)`,
          detail: `${specs.length} 人${borrowSuffix}${busySuffix} · 均 ${simRes.avgCandy} 神奇糖果 · ${evalRuns} 局模拟`,
          tone: simRes.avgFloor >= 80 ? "ok" : simRes.avgFloor >= 50 ? "warn" : "bad",
          meta: {
            ms: Date.now() - t0,
            runs: evalRuns,
            typeKey,
            typeName,
            fromFloor,
            avgFloor: simRes.avgFloor,
            avgFloorExact: simRes.avgFloorExact,
            p20Floor: simRes.p20Floor,
            maxFloor: simRes.maxFloor,
            minFloor: simRes.minFloor,
            avgCandy: simRes.avgCandy,
            autoSwitch,
            isNight: night
          }
        };
      }

      if (mode === "bloc" && raid && (typeof raid.blocSummaryStats === "function" || typeof raid.simulateBloc === "function")) {
        const effectiveBlocDay =
          typeof req.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.day.trim())
            ? req.day.trim()
            : parisDay;
        const blocIsWeekend = isParisDateWeekend(effectiveBlocDay);
        const blocMeta = readBlocLastMeta(save);
        const bossId = Number(req.bossId ?? (blocMeta.day === effectiveBlocDay ? blocMeta.boss : NaN));
        const taste = resolveBlocTaste(req, blocMeta, effectiveBlocDay, blocIsWeekend);
        const playedToday = save.bloc?.played === effectiveBlocDay || blocMeta.day === effectiveBlocDay;
        const defaultRun = playedToday ? Math.min(2, Math.max(1, (Number(save.bloc?.runs ?? save.bloc?.n) || 0) + 1)) : 1;
        const blocRun = isValidNum(req.run) && Number(req.run) >= 1
          ? Math.min(2, Math.max(1, Math.floor(Number(req.run))))
          : defaultRun;

        if (Number.isInteger(bossId) && BLOC_BOSS_SET.has(bossId)) {
          const stats = typeof raid.blocSummaryStats === "function"
            ? raid.blocSummaryStats(rawMatched, bossId, taste, effectiveBlocDay, 16, { run: blocRun })
            : (() => {
                const seed = typeof raid.blocSeed === "function" ? raid.blocSeed(effectiveBlocDay, rawMatched, blocRun) : 1;
                const r1 = raid.simulateBloc(rawMatched, bossId, taste, seed, effectiveBlocDay);
                const lbl = typeof raid.blocStepLabel === "function" ? raid.blocStepLabel(r1.step, taste === "all") : String(r1.step);
                return {
                  runs: 1, isWeekend: taste === "all", meanStep: r1.step, stepLabel: lbl,
                  p20Step: r1.step, p20StepLabel: lbl, minStep: r1.step, maxStep: r1.step,
                  meanBlocks: r1.blocks, p20Blocks: r1.blocks, meanRainbow: r1.rainbow,
                  p20Rainbow: r1.rainbow, avgHpPct: r1.avgHpPct ?? null, dmgPcts: r1.dmgPcts || [], run1: r1
                };
              })();
          if (!stats || !Number.isFinite(Number(stats.meanStep))) return fail("方块首领模拟结果不可用");
          const bossName = getMonDisplayName(bossId, model, sim, overlay);
          const p20Txt = stats.p20StepLabel && stats.p20StepLabel !== stats.stepLabel ? ` · P20 ${stats.p20StepLabel}` : "";
          return {
            ok: true,
            mode,
            teamCount: specs.length,
            borrowedCount,
            lentCount,
            busyCount,
            winRate: null,
            stepLabel: stats.stepLabel,
            p20Step: stats.p20Step,
            p20StepLabel: stats.p20StepLabel,
            meanStep: stats.meanStep,
            meanBlocks: stats.meanBlocks,
            p20Blocks: stats.p20Blocks,
            meanRainbow: stats.meanRainbow,
            p20Rainbow: stats.p20Rainbow,
            run1: stats.run1,
            avgHpPct: stats.avgHpPct,
            dmgPcts: stats.dmgPcts,
            isWeekend: blocIsWeekend,
            taste,
            step: Math.round(stats.meanStep),
            blocks: Math.round(stats.meanBlocks),
            rainbow: Math.round(stats.meanRainbow),
            targetLabel: `方块首领 · ${bossName} (${TASTE_ZH[taste] || taste})`,
            headline: `预计 ${stats.stepLabel}${p20Txt}`,
            detail: `${specs.length} 人${borrowSuffix}${busySuffix} · 均 ${stats.meanBlocks} 方块 · ${stats.meanRainbow} 彩虹`,
            tone: "idle",
            meta: {
              ms: Date.now() - t0,
              bossId,
              bossName,
              day: effectiveBlocDay,
              run: blocRun,
              isWeekend: blocIsWeekend,
              taste,
              stepLabel: stats.stepLabel,
              p20Step: stats.p20Step,
              p20StepLabel: stats.p20StepLabel,
              meanStep: stats.meanStep,
              meanBlocks: stats.meanBlocks,
              p20Blocks: stats.p20Blocks,
              meanRainbow: stats.meanRainbow,
              p20Rainbow: stats.p20Rainbow,
              run1: stats.run1,
              avgHpPct: stats.avgHpPct,
              dmgPcts: stats.dmgPcts,
              step: Math.round(stats.meanStep),
              blocks: Math.round(stats.meanBlocks),
              rainbow: Math.round(stats.meanRainbow)
            }
          };
        }
      }

      if (mode === "wb_shield" && raid && typeof raid.shieldAttack === "function") {
        const { bossType, boost } = shieldContext(save, req, nowMs, paris, model);
        const atkRes = raid.shieldAttack(rawMatched, boost, bossType);
        const dmg = Math.round(Number(atkRes?.damage ?? atkRes?.dmg ?? atkRes?.total ?? atkRes) || 0);
        const damageLow = Math.round(Number(atkRes?.low ?? dmg * 0.9));
        const damageHigh = Math.round(Number(atkRes?.high ?? dmg * 1.1));
        const power = Math.round(Number(atkRes?.power) || 0);
        const duration = Number((Number(atkRes?.duration) || 0).toFixed(1));
        return {
          ok: true,
          mode,
          teamCount: specs.length,
          borrowedCount,
          lentCount,
          busyCount,
          winRate: null,
          damage: dmg,
          damageLow,
          damageHigh,
          targetLabel: "世界首领 · 护盾战",
          headline: `破盾伤害 ${dmg.toLocaleString("en-US")} (${damageLow.toLocaleString("en-US")}–${damageHigh.toLocaleString("en-US")})`,
          detail: `${specs.length} 人队${borrowSuffix}${busySuffix} · 战力 ${power} · ${duration}s${boost !== 1 ? ` · ×${boost}倍率` : ""}`,
          tone: dmg > 0 ? "ok" : "warn",
          meta: {
            ms: Date.now() - t0,
            power,
            duration,
            damage: dmg,
            damageLow,
            damageHigh,
            low: damageLow,
            high: damageHigh,
            boost
          }
        };
      }

      if (mode === "shiny_raid" || mode === "fete15") {
        const bossId = Number(req.bossId);
        const bossInfo = Number.isInteger(bossId) ? sim.monInfo(bossId) : null;
        if (bossInfo) {
          const isFete = mode === "fete15";
          const maxLeg = isFete ? 2 : (model.RAID?.LEGENDS ?? 1);
          const raidWeather = resolveRaidBossWeather(bossInfo, req);
          const baseBossModel = computeRaidBossModel(bossId, bossInfo, raidWeather, night, 1.0, model, sim);
          const items = specs.map((sp) => scoreSingleRaidMember(sp, baseBossModel, raidWeather, night, model, sim)).filter(Boolean);
          const ev = evaluateRaidSquadMetrics(bossId, bossInfo, items, raidWeather, night, model, sim);
          const ownLegs = specs.filter((sp) => !sp.isLent && !sp.borrowed && sim.monInfo(sp.id)?.l).length;
          const illegalLeg = ownLegs > maxLeg;
          const avgDps = Math.round(items.reduce((s, x) => s + x.dps, 0) / Math.max(1, items.length));
          const bossName = getMonDisplayName(bossId, model, sim, overlay);
          const statusTaxCount = items.filter((x) => x.hasUsableStatus).length;
          return {
            ok: true,
            mode,
            teamCount: specs.length,
            borrowedCount,
            lentCount,
            busyCount,
            winRate: null,
            avgDps,
            bossHp: ev.bossHp,
            estTurns: ev.estTurns,
            aura: ev.aura,
            illegalLegendaryCount: illegalLeg,
            targetLabel: `${isFete ? "庆典团本" : "异色团本"} · ${bossName}`,
            headline: illegalLeg
              ? `超神兽上限 (${ownLegs}/${maxLeg}) · 均伤 ${avgDps}`
              : `预计均伤 ${avgDps} · 约 ${ev.estTurns} 回`,
            detail: `Boss HP ${ev.bossHp.toLocaleString("en-US")} · 气场 ×${ev.aura.toFixed(2)}${raidWeather ? ` · 天气 ${raidWeather}` : ""}${statusTaxCount > 0 ? ` · ${statusTaxCount}只含状态招` : ""}${borrowSuffix}${busySuffix}`,
            tone: illegalLeg ? "bad" : ev.estTurns <= 5 ? "ok" : "warn",
            meta: {
              ms: Date.now() - t0,
              bossId,
              bossName,
              maxLeg,
              ownLegs,
              illegalLegendaryCount: illegalLeg,
              avgDps,
              bossHp: ev.bossHp,
              bossPower: ev.bossPower,
              aura: ev.aura,
              estTurns: ev.estTurns,
              weather: raidWeather,
              isNight: night,
              friendLootBonus: 0
            }
          };
        }
      }

      // Generic fallback if target ID is missing
      return {
        ok: true,
        mode,
        teamCount: specs.length,
        winRate: null,
        targetLabel: mode === "candy"
          ? `糖果塔 ${TYPE_ZH[req.typeKey] || req.typeKey || ""}`
          : "团体战编队",
        headline: `已选 ${specs.length} 只`,
        detail: "可点「一键上阵推荐队」对比最优解",
        tone: "idle",
        meta: { ms: Date.now() - t0 }
      };
    } catch (err) {
      return fail(err && err.message ? err.message : String(err));
    }
  }

  function clampTier(v, lo, hi, def) {
    const n = Number(v);
    if (!Number.isFinite(n)) return def;
    return Math.max(lo, Math.min(hi, Math.floor(n)));
  }

  function solveUndergroundBays(rawSave, rawReq) {
    const req = rawReq && typeof rawReq === "object" ? rawReq : {};
    const deps = getDeps();
    const prepared = prepareSave(rawSave, deps.guide);
    const save = prepared?.save;
    const nextMap = save?.under?.next;
    const bays = Array.isArray(req.bays) && req.bays.length
      ? req.bays
      : [0, 1, 2, 3]
          .map((bay) => ({
            bay,
            theme: Array.isArray(nextMap) ? nextMap[bay] : nextMap && typeof nextMap === "object" ? nextMap[bay] : null
          }))
          .filter((x) => x.theme);

    const usedUids = new Set(Array.isArray(req.excludeUids) ? req.excludeUids.map(String) : []);
    const now = req.now ?? req.nowMs ?? Date.now();
    const day = req.parisDay || getParisInfo(now, deps.overlay).dateKey;
    const used = { ...(!save?.fl?.day || save.fl.day === day ? save?.fl?.used : {}) };
    const departed = Object.fromEntries(Array.from(collectUsedKeys(save?.under?.day === day ? save.under.used : null), uid => [uid, 1]));
    const results = [];
    for (let i = 0; i < bays.length; i++) {
      const b = bays[i];
      const bayNum = b && typeof b === "object" ? b.bay : i;
      const theme = b && typeof b === "object" ? b.theme : b;
      // Reserve earlier trips in a private daily ledger. A rotated offer still costs one loan.
      const projected = save && { ...save, fl: { ...save.fl, day, used: { ...used } },
        under: { ...save.under, day, used: { ...departed } } };
      const res = solveBattleTeam(projected, Object.assign({}, req, {
        now,
        mode: "underground",
        bay: bayNum,
        theme,
        ignoreEventTeams: true,
        excludeUids: Array.from(usedUids)
      }));
      results.push(res);
      if (res && res.ok && Array.isArray(res.uids)) {
        for (const uid of res.uids) {
          usedUids.add(String(uid));
          departed[uid] = 1;
          if (String(uid).startsWith("f:")) used[uid] = 1;
        }
      }
    }
    return results;
  }

  return Object.freeze({
    LRU_MAX,
    REGIONS_6,
    TUESDAY_MEGA_IDS,
    MEGA_CHAPTER_REG,
    ALL_BLOC_BOSS_IDS,
    FRIEND_GIFT_LEVELS,
    FRIEND_STAT_BONUS,
    FRIEND_LOOT_BONUS,
    FRIEND_LEND_MAX_PER_FRIEND,
    groupOfReg,
    isMegaSpeciesId,
    baseOf,
    getMonDisplayName,
    getLocalIsNight,
    resolveLiveHourlyWeather,
    wilsonCi95,
    computeRemainingPlates,
    parseFriendFpEntry,
    computeSaveSig,
    normalizeStrategy,
    normalizeFriendLendOffers,
    computeStrategyScore,
    diffTeamStatusBans,
    buildPausedTowerRunSpecFromSave,
    validateTeamLegality,
    clearCache,
    getCacheStats,
    solveBattleTeam,
    solveUndergroundBays,
    evaluateBattleTeam
  });
});
