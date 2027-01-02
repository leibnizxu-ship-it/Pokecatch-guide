/* Mega-Dex Core — Live v0.6.422 (app.6dc1e3bcd9.js) Static Overlay & Pure Calculators
 * Zero-DOM, UMD (Node CommonJS + Browser global window.MegaDexOverlay).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MegaDexOverlay = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const CORE_VERSION = "1.2.0";

  const META = Object.freeze({
    version: "0.6.422",
    coreVersion: CORE_VERSION,
    bundle: "app.6dc1e3bcd9.js",
    schema: 1,
    build: "fee7176d66",
    changelogDate: "2027-01-02",
    sha256: "6dc1e3bcd9477f01dd188061a403e3ed79e237fbc571fe642c99ec2cfa0d425e"
  });

  const PITY_CONSTANTS = Object.freeze({
    SHINY_FIRST: 0.1,
    WILD_STEP: 0.005,
    WILD_FROM: Object.freeze({ "0.03": 50, "0.015": 75, "0.01": 100 }),
    WILD_HORDE_ROLLS: 5,
    SPOT_RATE: 0.01,
    SPOT_GAP: 15,
    SPOT_FROM: 35,
    SPOT_STEP: 0.005,
    RAID_RATE: 0.03,
    RAID_EVENT: 0.075,
    RAID_SHINY_FIRST: 0.1,
    RAID_FROM: 30,
    RAID_STEP: 0.005,
    RAID_SHINY_FROM: 10,
    RAID_SHINY_STEP: 0.01,
    ROWAP_EXTEND_SLOTS: 1,
    BUFF_MIN: 60,
    BUFF_STACK: 8,
    GEODE_RATE: 0.1,
    GEODE_FROM: 10,
    GEODE_STEP: 0.025,
    CASINO_PUSHER_TARGET: 3300,
    CASINO_COINS_PER_BALL: 10,
    CASINO_COOLDOWN_MS: 1400,
    AUDINO_HATCHES: 25,
    TOWER_NORMAL: 165,
    TOWER_SHINY: 200,
    RANK5_TARGET: 5
  });

  // GF 609205 & v0.6.332 parity: unified Mega pity & world weather config (zero-DOM)
  const MEGA_PITY_CONFIG = Object.freeze({
    slotMs: 3600000,
    dayMs: 86400000,
    wxChance: 0.54,
    eventChance: 0.075,
    trialGemRate: 0.03,
    trialShinyRate: 0.1,
    trialPityFrom: 30,
    trialPityStep: 0.005,
    trialShinyPityFrom: 10,
    trialShinyPityStep: 0.01,
    rowapExtendSlots: 1,
    buffMin: 60,
    buffStack: 8,
    wildPityStep: 0.005,
    wildPityFromMap: Object.freeze({ "0.01": 100, "0.015": 75, "0.03": 50 }),
    hordeRolls: 5,
    spotRate: 0.01,
    spotPityFrom: 35,
    spotPityStep: 0.005,
    spotGap: 15,
    shinyFirst: 0.1,
    calmMap: Object.freeze({ storm: "rain", blizzard: "snow" })
  });

  const REGIONS = Object.freeze([
    Object.freeze({ key: "kanto",  name: "关都",   start: 1,   end: 151, badge: "Maître" }),
    Object.freeze({ key: "johto",  name: "城都",   start: 152, end: 251, badge: "Maître Johto" }),
    Object.freeze({ key: "hoenn",  name: "丰缘",   start: 252, end: 386, badge: "Maître Hoenn" }),
    Object.freeze({ key: "sinnoh", name: "神奥",   start: 387, end: 493, badge: "Maître Sinnoh" }),
    Object.freeze({ key: "unova",  name: "合众",   start: 494, end: 649, badge: "Maître Unys" }),
    Object.freeze({ key: "kalos",  name: "卡洛斯", start: 650, end: 721, badge: "Maître Kalos" })
  ]);

  const REGION_NAME_TO_KEY = Object.freeze({
    "关都": "kanto",
    "城都": "johto",
    "丰缘": "hoenn",
    "神奥": "sinnoh",
    "合众": "unova",
    "卡洛斯": "kalos"
  });

  // =========================================================================
  // Complete 50 Mega Catalog (42 Mega Stones + 8 Tuesday Legendary Mega Raids)
  // =========================================================================
  const MEGA_STONES = Object.freeze([
    // --- 16 Wild Drops (15 drop pools; Charizard X/Y share pityTag "charizardite") ---
    { key: "venusaurite",     megaId: 70031, baseId: 3,   name: "超级妙蛙花",     stoneName: "妙蛙花进化石",     category: "wild", family: [1, 2, 3],       route: ["kanto:Forêt de Jade"],                                routeZh: "关都 · 常磐森林",                     chapter: [0],      when: null,    party: null, pityTag: "venusaurite",   baseRate: 0.01,  pityFrom: 100, pityStep: 0.005, shinyFrom: null, shinyStep: null, storyGift: "gem-kanto-kalos", storyChapter: 85 },
    { key: "charizardite-x",  megaId: 70061, baseId: 6,   name: "超级喷火龙X",    stoneName: "喷火龙进化石X",    category: "wild", family: [4, 5, 6],       route: ["kanto:Route 3", "kanto:Route 9"],                     routeZh: "关都 · 3号道路 / 9号道路",            chapter: [1, 3],   when: "night", party: null, pityTag: "charizardite",  baseRate: 0.01,  pityFrom: 100, pityStep: 0.005, shinyFrom: null, shinyStep: null, storyGift: "gem-kanto-kalos", storyChapter: 85 },
    { key: "charizardite-y",  megaId: 70062, baseId: 6,   name: "超级喷火龙Y",    stoneName: "喷火龙进化石Y",    category: "wild", family: [4, 5, 6],       route: ["kanto:Route 3", "kanto:Route 9"],                     routeZh: "关都 · 3号道路 / 9号道路",            chapter: [1, 3],   when: "night", party: null, pityTag: "charizardite",  baseRate: 0.01,  pityFrom: 100, pityStep: 0.005, shinyFrom: null, shinyStep: null, storyGift: "gem-kanto-kalos", storyChapter: 85 },
    { key: "blastoisinite",   megaId: 70091, baseId: 9,   name: "超级水箭龟",     stoneName: "水箭龟进化石",     category: "wild", family: [7, 8, 9],       route: ["kanto:Route 1", "kanto:Pont Pépite"],                 routeZh: "关都 · 1号道路 / 金球大桥",           chapter: [0, 1],   when: "rain",  party: null, pityTag: "blastoisinite", baseRate: 0.01,  pityFrom: 100, pityStep: 0.005, shinyFrom: null, shinyStep: null, storyGift: "gem-kanto-kalos", storyChapter: 85 },
    { key: "beedrillite",     megaId: 70151, baseId: 15,  name: "超级大针蜂",     stoneName: "大针蜂进化石",     category: "wild", family: [13, 14, 15],    route: ["kanto:Forêt de Jade"],                                routeZh: "关都 · 常磐森林",                     chapter: [0],      when: "day",   party: null, pityTag: "beedrillite",   baseRate: 0.01,  pityFrom: 100, pityStep: 0.005, shinyFrom: null, shinyStep: null },
    { key: "sceptilite",      megaId: 72541, baseId: 254, name: "超级蜥蜴王",     stoneName: "蜥蜴王进化石",     category: "wild", family: [252, 253, 254], route: ["hoenn:Route 101", "hoenn:Route 119"],                 routeZh: "丰缘 · 101号道路 / 119号道路",        chapter: [31, 37], when: null,    party: null, pityTag: "sceptilite",    baseRate: 0.01,  pityFrom: 100, pityStep: 0.005, shinyFrom: null, shinyStep: null },
    { key: "blazikenite",     megaId: 72571, baseId: 257, name: "超级火焰鸡",     stoneName: "火焰鸡进化石",     category: "wild", family: [255, 256, 257], route: ["hoenn:Routes 102-103"],                               routeZh: "丰缘 · 102-103号道路",                chapter: [31],     when: "night", party: null, pityTag: "blazikenite",   baseRate: 0.01,  pityFrom: 100, pityStep: 0.005, shinyFrom: null, shinyStep: null },
    { key: "swampertite",     megaId: 72601, baseId: 260, name: "超级巨沼怪",     stoneName: "巨沼怪进化石",     category: "wild", family: [258, 259, 260], route: ["hoenn:Route 104"],                                    routeZh: "丰缘 · 104号道路",                    chapter: [31],     when: "rain",  party: null, pityTag: "swampertite",   baseRate: 0.01,  pityFrom: 100, pityStep: 0.005, shinyFrom: null, shinyStep: null },
    { key: "aggronite",       megaId: 73061, baseId: 306, name: "超级波士可多拉", stoneName: "波士可多拉进化石", category: "wild", family: [304, 305, 306], route: ["hoenn:Grotte Granite"],                               routeZh: "丰缘 · 石之洞窟",                     chapter: [32],     when: null,    party: null, pityTag: "aggronite",     baseRate: 0.01,  pityFrom: 100, pityStep: 0.005, shinyFrom: null, shinyStep: null },
    { key: "lopunnite",       megaId: 74281, baseId: 428, name: "超级长耳兔",     stoneName: "长耳兔进化石",     category: "wild", family: [427, 428],      route: ["sinnoh:Square Paisible", "sinnoh:Pré de Floraville"], routeZh: "神奥 · 互动广场 / 花苑花田",          chapter: [50, 49], when: null,    party: null, pityTag: "lopunnite",     baseRate: 0.01,  pityFrom: 100, pityStep: 0.005, shinyFrom: null, shinyStep: null },
    { key: "houndoominite",   megaId: 72291, baseId: 229, name: "超级黑鲁加",     stoneName: "黑鲁加进化石",     category: "wild", family: [228, 229],      route: null,                                                   routeZh: "任意栖息地（含室内夜间 · 戴鲁比/黑鲁加家族）", chapter: null,     when: "night", inside: true, party: null, pityTag: "houndoominite", baseRate: 0.015, pityFrom: 75,  pityStep: 0.005, shinyFrom: null, shinyStep: null },
    { key: "pinsirite",       megaId: 71271, baseId: 127, name: "超级凯罗斯",     stoneName: "凯罗斯进化石",     category: "wild", family: [127],           route: ["johto:Parc Naturel", "Parc Safari"],                  routeZh: "城都 · 自然公园 / 任意狩猎地带",      chapter: [17, 4],  when: "day",   party: null, pityTag: "pinsirite",     baseRate: 0.03,  pityFrom: 50,  pityStep: 0.005, shinyFrom: null, shinyStep: null },
    { key: "scizorite",       megaId: 72121, baseId: 212, name: "超级巨钳螳螂",   stoneName: "巨钳螳螂进化石",   category: "wild", family: [123, 212],      route: ["johto:Parc Naturel"],                                 routeZh: "城都 · 自然公园",                     chapter: [17],     when: "day",   party: null, pityTag: "scizorite",     baseRate: 0.03,  pityFrom: 50,  pityStep: 0.005, shinyFrom: null, shinyStep: null },
    { key: "heracronite",     megaId: 72141, baseId: 214, name: "超级赫拉克罗斯", stoneName: "赫拉克罗斯进化石", category: "wild", family: [214],           route: ["johto:Route 33", "johto:Route 42"],                   routeZh: "城都 · 33号道路 / 42号道路",          chapter: [15, 20], when: "day",   party: null, pityTag: "heracronite",   baseRate: 0.03,  pityFrom: 50,  pityStep: 0.005, shinyFrom: null, shinyStep: null },
    { key: "tyranitarite",    megaId: 72481, baseId: 248, name: "超级班基拉斯",   stoneName: "班基拉斯进化石",   category: "wild", family: [246, 247, 248], route: null,                                                   routeZh: "任意栖息地（主线 Ch.95 必得普通石）", chapter: [95],     when: null,    party: null, pityTag: "tyranitarite",  baseRate: 0.03,  pityFrom: 50,  pityStep: 0.005, shinyFrom: null, shinyStep: null, storyGift: "gem-tyranitar", storyChapter: 95 },
    { key: "mawilite",        megaId: 73031, baseId: 303, name: "超级大嘴娃",     stoneName: "大嘴娃进化石",     category: "wild", family: [303],           route: null,                                                   routeZh: "任意栖息地（主线 Ch.86 必得普通石）", chapter: [86],     when: null,    party: null, pityTag: "mawilite",      baseRate: 0.03,  pityFrom: 50,  pityStep: 0.005, shinyFrom: null, shinyStep: null, storyGift: "gem-mawile",    storyChapter: 86 },

    // --- 6 Golden Spot Party-Triggers (exact Mega.SPOTS priority order) ---
    { key: "gengarite",       megaId: 70941, baseId: 94,  name: "超级耿鬼",       stoneName: "耿鬼进化石",       category: "spot", route: "kanto:Tour Pokémon",             routeZh: "关都 · 宝可梦塔",   chapter: 4,  when: null,    party: [94],       pityTag: "gengarite",   baseRate: 0.01, pityFrom: 35, pityStep: 0.005, shinyFrom: null, shinyStep: null, spotGap: 15, spotOrder: 0 },
    { key: "ampharosite",     megaId: 71811, baseId: 181, name: "超级电龙",       stoneName: "电龙进化石",       category: "spot", route: "johto:Phare d'Oliville",         routeZh: "城都 · 浅葱灯塔",   chapter: 19, when: null,    party: [181],      pityTag: "ampharosite", baseRate: 0.01, pityFrom: 35, pityStep: 0.005, shinyFrom: null, shinyStep: null, spotGap: 15, spotOrder: 1 },
    { key: "medichamite",     megaId: 73081, baseId: 308, name: "超级恰雷姆",     stoneName: "恰雷姆进化石",     category: "spot", route: "hoenn:Sommet du Mont Mémoria",   routeZh: "丰缘 · 送神山山顶", chapter: 38, when: "fog",   party: [308],      pityTag: "medichamite", baseRate: 0.01, pityFrom: 35, pityStep: 0.005, shinyFrom: null, shinyStep: null, spotGap: 15, spotOrder: 2 },
    { key: "cameruptite",     megaId: 73231, baseId: 323, name: "超级喷火驼",     stoneName: "喷火驼进化石",     category: "spot", route: "hoenn:Route 112",                routeZh: "丰缘 · 112号道路",  chapter: 34, when: "sun",   party: [323],      pityTag: "cameruptite", baseRate: 0.01, pityFrom: 35, pityStep: 0.005, shinyFrom: null, shinyStep: null, spotGap: 15, spotOrder: 3 },
    { key: "banettite",       megaId: 73541, baseId: 354, name: "超级诅咒娃娃",   stoneName: "诅咒娃娃进化石",   category: "spot", route: "hoenn:Sommet du Mont Mémoria",   routeZh: "丰缘 · 送神山山顶", chapter: 38, when: "night", party: [354],      pityTag: "banettite",   baseRate: 0.01, pityFrom: 35, pityStep: 0.005, shinyFrom: null, shinyStep: null, spotGap: 15, spotOrder: 4 },
    { key: "galladite",       megaId: 74751, baseId: 475, name: "超级艾路雷朵",   stoneName: "艾路雷朵进化石",   category: "spot", route: "sinnoh:Route 209",               routeZh: "神奥 · 209号道路",  chapter: 51, when: null,    party: [475, 282], pityTag: "galladite",   baseRate: 0.01, pityFrom: 35, pityStep: 0.005, shinyFrom: null, shinyStep: null, spotGap: 15, spotOrder: 5 },

    // --- 9 Chapter Weather Mega Raids (7.5% hourly slot) ---
    { key: "pidgeotite",      megaId: 70181, baseId: 18,  name: "超级大比鸟",     stoneName: "大比鸟进化石",     category: "raid", route: ["kanto:Route 1", "kanto:Route 2"],       routeZh: "关都 · 灰色徽章 (1/2号道路)",   chapter: 0,  when: "gale",     party: null, pityTag: "pidgeotite",   baseRate: 0.03, eventRate: 0.075, pityFrom: 30, pityStep: 0.005, shinyFrom: 10, shinyStep: 0.01 },
    { key: "slowbronite",     megaId: 70801, baseId: 80,  name: "超级呆壳兽",     stoneName: "呆壳兽进化石",     category: "raid", route: ["kanto:Route 12-13"],                    routeZh: "关都 · 粉红徽章 (12-13号道路)", chapter: 4,  when: "rain",     party: null, pityTag: "slowbronite",  baseRate: 0.03, eventRate: 0.075, pityFrom: 30, pityStep: 0.005, shinyFrom: 10, shinyStep: 0.01 },
    { key: "gyaradosite",     megaId: 71301, baseId: 130, name: "超级暴鲤龙",     stoneName: "暴鲤龙进化石",     category: "raid", route: ["johto:Lac Colère"],                     routeZh: "城都 · 愤怒之湖",               chapter: 20, when: "storm",    party: null, pityTag: "gyaradosite",  baseRate: 0.03, eventRate: 0.075, pityFrom: 30, pityStep: 0.005, shinyFrom: 10, shinyStep: 0.01 },
    { key: "manectite",       megaId: 73101, baseId: 310, name: "超级雷电兽",     stoneName: "雷电兽进化石",     category: "raid", route: ["hoenn:Route 110"],                      routeZh: "丰缘 · 发电徽章 (110号道路)",   chapter: 33, when: "storm",    party: null, pityTag: "manectite",    baseRate: 0.03, eventRate: 0.075, pityFrom: 30, pityStep: 0.005, shinyFrom: 10, shinyStep: 0.01 },
    { key: "altarianite",     megaId: 73341, baseId: 334, name: "超级七夕青鸟",   stoneName: "七夕青鸟进化石",   category: "raid", route: ["hoenn:Route 114"],                      routeZh: "丰缘 · 烟囱山 (114号道路)",     chapter: 35, when: "gale",     party: null, pityTag: "altarianite",  baseRate: 0.03, eventRate: 0.075, pityFrom: 30, pityStep: 0.005, shinyFrom: 10, shinyStep: 0.01 },
    { key: "absolite",        megaId: 73591, baseId: 359, name: "超级阿勃梭鲁",   stoneName: "阿勃梭鲁进化石",   category: "raid", route: ["hoenn:Route 120"],                      routeZh: "丰缘 · 羽毛徽章 (120号道路)",   chapter: 37, when: "storm",    party: null, pityTag: "absolite",     baseRate: 0.03, eventRate: 0.075, pityFrom: 30, pityStep: 0.005, shinyFrom: 10, shinyStep: 0.01 },
    { key: "glalitite",       megaId: 73621, baseId: 362, name: "超级冰鬼护",     stoneName: "冰鬼护进化石",     category: "raid", route: ["hoenn:Sommet du Mont Mémoria"],         routeZh: "丰缘 · 送神山 (送神山山顶)",    chapter: 38, when: "snow",     party: null, pityTag: "glalitite",    baseRate: 0.03, eventRate: 0.075, pityFrom: 30, pityStep: 0.005, shinyFrom: 10, shinyStep: 0.01 },
    { key: "sharpedonite",    megaId: 73191, baseId: 319, name: "超级巨牙鲨",     stoneName: "巨牙鲨进化石",     category: "raid", route: ["hoenn:Route 124"],                      routeZh: "丰缘 · 心灵徽章 (124号道路)",   chapter: 39, when: "rain",     party: null, pityTag: "sharpedonite", baseRate: 0.03, eventRate: 0.075, pityFrom: 30, pityStep: 0.005, shinyFrom: 10, shinyStep: 0.01 },
    { key: "abomasite",       megaId: 74601, baseId: 460, name: "超级暴雪王",     stoneName: "暴雪王进化石",     category: "raid", route: ["sinnoh:Route 216", "sinnoh:Route 217"], routeZh: "神奥 · 冰河徽章 (216/217号道路)", chapter: 55, when: "blizzard", party: null, pityTag: "abomasite",    baseRate: 0.03, eventRate: 0.075, pityFrom: 30, pityStep: 0.005, shinyFrom: 10, shinyStep: 0.01 },

    // --- 1 Story Normal + Chapter Shiny Raid (Lucarionite) ---
    { key: "lucarionite",     megaId: 74481, baseId: 448, name: "超级路卡利欧",   stoneName: "路卡利欧进化石",   category: "story_raid", route: "kalos:Tour Maîtrise", routeZh: "卡洛斯 · 精通塔 (Ch.88 赠普通 / Ch.89 异色团本 100%)", chapter: 89, storyChapter: 88, storyGift: "gem-lucario", when: null, party: null, pityTag: "lucarionite", baseRate: 1.0, eventRate: 0.075, shinyOnlyRaid: true, trainer: "Cornélia", pityFrom: null, pityStep: 0, shinyFrom: null, shinyStep: 0 },

    // --- 3 Underground Supreme Geode (shared pool, pity FROM 10, STEP 0.025) ---
    { key: "aerodactylite",   megaId: 71421, baseId: 142, name: "超级化石翼龙",   stoneName: "化石翼龙进化石",   category: "geode", route: "underground:supreme-geode", routeZh: "地下探险 · 至尊晶洞", chapter: null, when: null, party: null, pityTag: "under.stoneDry", baseRate: 0.1, pityFrom: 10, pityStep: 0.025, shinyFrom: null, shinyStep: null },
    { key: "steelixite",      megaId: 72081, baseId: 208, name: "超级大钢蛇",     stoneName: "大钢蛇进化石",     category: "geode", route: "underground:supreme-geode", routeZh: "地下探险 · 至尊晶洞", chapter: null, when: null, party: null, pityTag: "under.stoneDry", baseRate: 0.1, pityFrom: 10, pityStep: 0.025, shinyFrom: null, shinyStep: null },
    { key: "sablenite",       megaId: 73021, baseId: 302, name: "超级勾魂眼",     stoneName: "勾魂眼进化石",     category: "geode", route: "underground:supreme-geode", routeZh: "地下探险 · 至尊晶洞", chapter: null, when: null, party: null, pityTag: "under.stoneDry", baseRate: 0.1, pityFrom: 10, pityStep: 0.025, shinyFrom: null, shinyStep: null },

    // --- 3 Rank 5 Mastery ---
    { key: "gardevoirite",    megaId: 72821, baseId: 282, name: "超级沙奈朵",     stoneName: "沙奈朵进化石",     category: "rank5", route: "underground:rank5", routeZh: "地下升阶 · 满阶 R5", chapter: null, when: null, party: null, pityTag: null, baseRate: null, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, targetRank: 5 },
    { key: "salamencite",     megaId: 73731, baseId: 373, name: "超级暴飞龙",     stoneName: "暴飞龙进化石",     category: "rank5", route: "underground:rank5", routeZh: "地下升阶 · 满阶 R5", chapter: null, when: null, party: null, pityTag: null, baseRate: null, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, targetRank: 5 },
    { key: "garchompite",     megaId: 74451, baseId: 445, name: "超级烈咬陆鲨",   stoneName: "烈咬陆鲨进化石",   category: "rank5", route: "underground:rank5", routeZh: "地下升阶 · 满阶 R5", chapter: null, when: null, party: null, pityTag: null, baseRate: null, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, targetRank: 5 },

    // --- 2 Day Care / Nursery ---
    { key: "kangaskhanite",   megaId: 71151, baseId: 115, name: "超级袋兽",       stoneName: "袋兽进化石",       category: "nursery", route: "nursery:hatch",   routeZh: "培育屋 · 孵出袋兽",           chapter: null, when: null, party: null, pityTag: null, baseRate: null, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, nurseryKind: "hatch",   targetHatches: 1 },
    { key: "audinite",        megaId: 75311, baseId: 531, name: "超级差不多娃娃", stoneName: "差不多娃娃进化石", category: "nursery", route: "nursery:witness", routeZh: "培育屋 · 差不多娃娃照看 25 蛋", chapter: null, when: null, party: null, pityTag: null, baseRate: null, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, nurseryKind: "witness", targetHatches: 25 },

    // --- 1 Battle Tower ---
    { key: "metagrossite",    megaId: 73761, baseId: 376, name: "超级巨金怪",     stoneName: "巨金怪进化石",     category: "tower", route: "tower:climb", routeZh: "对战塔 · 165层(普通) / 200层(闪光)", chapter: null, when: null, party: null, pityTag: null, baseRate: null, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, normalFloor: 165, shinyFloor: 200 },

    // --- 1 Casino Coin Pusher (3,300 balls in live v0.6.292!) ---
    { key: "alakazite",       megaId: 70651, baseId: 65,  name: "超级胡地",       stoneName: "胡地进化石",       category: "casino", route: "casino:pusher", routeZh: "游戏城推币机 · 每 3,300 球保底刷新", chapter: null, when: null, party: null, pityTag: "casino.push.mc", baseRate: null, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, pusherTarget: 3300, coinsPerBall: 10, cooldownMs: 1400 }
  ].map(Object.freeze));

  // --- 8 Tuesday Legendary Mega Raids (NO Mega Stone; Paris Tuesday only) ---
  const MEGA_LEGEND_RAIDS = Object.freeze([
    { key: null, megaId: 71501, baseId: 150, name: "超级超梦X",     stoneName: "周二传说Mega团本", category: "legend_raid", isLegendRaid: true, route: "event:tuesday-mega-raid", routeZh: "巴黎周二 · 传说 Mega 团本", chapter: null, when: "tuesday", party: [150], pityTag: null, baseRate: 0.01, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, eliteUnlockShiny: 5, rotationIndex: 0 },
    { key: null, megaId: 71502, baseId: 150, name: "超级超梦Y",     stoneName: "周二传说Mega团本", category: "legend_raid", isLegendRaid: true, route: "event:tuesday-mega-raid", routeZh: "巴黎周二 · 传说 Mega 团本", chapter: null, when: "tuesday", party: [150], pityTag: null, baseRate: 0.01, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, eliteUnlockShiny: 5, rotationIndex: 4 },
    { key: null, megaId: 73801, baseId: 380, name: "超级拉帝亚斯",  stoneName: "周二传说Mega团本", category: "legend_raid", isLegendRaid: true, route: "event:tuesday-mega-raid", routeZh: "巴黎周二 · 传说 Mega 团本", chapter: null, when: "tuesday", party: [380], pityTag: null, baseRate: 0.01, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, eliteUnlockShiny: 5, rotationIndex: 1 },
    { key: null, megaId: 73811, baseId: 381, name: "超级拉帝欧斯",  stoneName: "周二传说Mega团本", category: "legend_raid", isLegendRaid: true, route: "event:tuesday-mega-raid", routeZh: "巴黎周二 · 传说 Mega 团本", chapter: null, when: "tuesday", party: [381], pityTag: null, baseRate: 0.01, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, eliteUnlockShiny: 5, rotationIndex: 6 },
    { key: null, megaId: 73821, baseId: 382, name: "原始盖欧卡",    stoneName: "周二传说Mega团本", category: "legend_raid", isLegendRaid: true, route: "event:tuesday-mega-raid", routeZh: "巴黎周二 · 传说 Mega 团本", chapter: null, when: "tuesday", party: [382], pityTag: null, baseRate: 0.01, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, eliteUnlockShiny: 5, rotationIndex: 2 },
    { key: null, megaId: 73831, baseId: 383, name: "原始固拉多",    stoneName: "周二传说Mega团本", category: "legend_raid", isLegendRaid: true, route: "event:tuesday-mega-raid", routeZh: "巴黎周二 · 传说 Mega 团本", chapter: null, when: "tuesday", party: [383], pityTag: null, baseRate: 0.01, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, eliteUnlockShiny: 5, rotationIndex: 7 },
    { key: null, megaId: 73841, baseId: 384, name: "超级烈空坐",    stoneName: "周二传说Mega团本", category: "legend_raid", isLegendRaid: true, route: "event:tuesday-mega-raid", routeZh: "巴黎周二 · 传说 Mega 团本", chapter: null, when: "tuesday", party: [384], pityTag: null, baseRate: 0.01, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, eliteUnlockShiny: 5, rotationIndex: 5 },
    { key: null, megaId: 77191, baseId: 719, name: "超级蒂安希",    stoneName: "周二传说Mega团本", category: "legend_raid", isLegendRaid: true, route: "event:tuesday-mega-raid", routeZh: "巴黎周二 · 传说 Mega 团本", chapter: null, when: "tuesday", party: [719], pityTag: null, baseRate: 0.01, pityFrom: null, pityStep: null, shinyFrom: null, shinyStep: null, eliteUnlockShiny: 5, rotationIndex: 3 }
  ].map(Object.freeze));

  const MEGAS = Object.freeze([...MEGA_STONES, ...MEGA_LEGEND_RAIDS]);
  const GEODE_KEYS = Object.freeze(MEGA_STONES.filter(m => m.category === "geode").map(m => m.key));
  const MEGAS_BY_KEY = Object.freeze(Object.fromEntries(MEGA_STONES.map(m => [m.key, m])));
  const MEGAS_BY_ID = Object.freeze(Object.fromEntries(MEGAS.map(m => [m.megaId, m])));
  const MEGA_ID_SET = new Set(MEGAS.map(m => m.megaId));
  const SUPREME_MEGA_IDS = Object.freeze(MEGA_LEGEND_RAIDS.map(m => m.megaId));
  const TUESDAY_RAID_ROTATION = Object.freeze([71501, 73801, 73821, 77191, 71502, 73841, 73811, 73831]);

  // =========================================================================
  // Exact Live v0.6.292 Pity Calculators
  // Formula across wild / spot / raid / geode:
  //   min(1, baseRate + max(0, dry + 2 - FROM) * STEP)
  // =========================================================================
  function sanitizeCount(v) {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.floor(n);
  }

  function wildPityFrom(baseRate) {
    if (baseRate >= 0.03) return 50;
    if (baseRate >= 0.015) return 75;
    return 100;
  }

  function wildPityRate(baseRate, dry, pityFrom) {
    const rate = Number(baseRate);
    if (!(rate > 0)) return 0;
    const from = pityFrom != null ? pityFrom : wildPityFrom(rate);
    const d = sanitizeCount(dry);
    return Math.min(1, rate + Math.max(0, d + 2 - from) * PITY_CONSTANTS.WILD_STEP);
  }

  // Exact v0.6.332 Horde Mega.drop(id, name, reg, conds, l.horde ? l.enemies.length : 1):
  // Executes up to `count` (default 5) sequential Mega.drop rolls, incrementing dry on each miss until a drop hits.
  function wildHordeDropRate(baseRate, dry, pityFrom, count) {
    const rolls = count != null && Number.isFinite(Number(count))
      ? Math.max(1, Math.floor(Number(count)))
      : PITY_CONSTANTS.WILD_HORDE_ROLLS;
    const rate = Number(baseRate);
    if (!(rate > 0)) return 0;
    const d0 = sanitizeCount(dry);
    let missProb = 1;
    for (let k = 0; k < rolls; k++) {
      const p = wildPityRate(rate, d0 + k, pityFrom);
      missProb *= Math.max(0, 1 - p);
      if (missProb <= 0) return 1;
    }
    return Math.min(1, Math.max(0, 1 - missProb));
  }

  // Exact v0.6.332 Mega wild-drop condition M(je, He):
  //   !def.when || condSet.has(def.when) || (def.inside && !condSet.has("day") && dayPhase === def.when)
  // Allows houndoominite (when:"night", inside:true) to drop indoors at night.
  function canWildMegaDropNow(defOrKey, conds, dayPhase) {
    const def = typeof defOrKey === "string" ? MEGAS_BY_KEY[defOrKey] : defOrKey;
    if (!def || def.category !== "wild") return false;
    if (!def.when) return true;
    const condSet = conds instanceof Set ? conds : new Set(Array.isArray(conds) ? conds : []);
    if (condSet.has(def.when)) return true;
    if (def.inside && !condSet.has("day") && dayPhase === def.when) return true;
    return false;
  }

  function spotPityRate(qd) {
    const d = sanitizeCount(qd);
    return Math.min(1, PITY_CONSTANTS.SPOT_RATE + Math.max(0, d + 2 - PITY_CONSTANTS.SPOT_FROM) * PITY_CONSTANTS.SPOT_STEP);
  }

  function spotCooldownLeft(totalBattles, lastSpotBattle) {
    if (lastSpotBattle == null || !Number.isFinite(Number(lastSpotBattle))) return 0;
    const battles = sanitizeCount(totalBattles);
    const last = sanitizeCount(lastSpotBattle);
    const ago = battles - last;
    if (ago >= 0 && ago < PITY_CONSTANTS.SPOT_GAP) {
      return PITY_CONSTANTS.SPOT_GAP - ago;
    }
    return 0;
  }

  function raidPityRate(dry, isShiny, baseRate) {
    const rate = baseRate != null ? Number(baseRate) : PITY_CONSTANTS.RAID_RATE;
    if (rate >= 1) return 1;
    const shiny = Boolean(isShiny);
    const from = shiny ? PITY_CONSTANTS.RAID_SHINY_FROM : PITY_CONSTANTS.RAID_FROM;
    const step = shiny ? PITY_CONSTANTS.RAID_SHINY_STEP : PITY_CONSTANTS.RAID_STEP;
    const d = sanitizeCount(dry);
    return Math.min(1, rate + Math.max(0, d + 2 - from) * step);
  }

  function geodePityRate(stoneDry) {
    const d = sanitizeCount(stoneDry);
    return Math.min(1, PITY_CONSTANTS.GEODE_RATE + Math.max(0, d + 2 - PITY_CONSTANTS.GEODE_FROM) * PITY_CONSTANTS.GEODE_STEP);
  }

  function casinoPusherRemaining(mc) {
    return Math.max(0, PITY_CONSTANTS.CASINO_PUSHER_TARGET - sanitizeCount(mc));
  }

  function pityCapDry(baseRate, from, step) {
    if (!(step > 0) || baseRate == null || from == null) return null;
    if (baseRate >= 1) return 0;
    return Math.ceil((1 - baseRate) / step) + from - 2;
  }

  // =========================================================================
  // Precise Deterministic Mega Pity Draw Prediction (Wild / Spot / Trial)
  // Exact PRNG parity with live v0.6.292 & GF 609205 (Zero-DOM)
  // =========================================================================
  const FIXED_ROLL_H1 = 1779033703 ^ ((24348 << 16) | 41597);
  const FIXED_ROLL_H2 = (3144134277 | 0) ^ ((15337 << 16) | 49222);
  const WILD_ROLL_SCAN_LIMIT = 15000;
  const TRIAL_ROLL_SCAN_LIMIT = 30000;

  function fixedRoll(seed, domain, key, subIndex) {
    const inputText = `${seed}|${domain}|${key}|${subIndex || 0}`;
    let h1 = FIXED_ROLL_H1;
    let h2 = FIXED_ROLL_H2;
    for (let i = 0; i < inputText.length; i++) {
      const ch = inputText.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)) / 9007199254740992;
  }

  function resolveSaveSeed(save) {
    if (!save || typeof save !== "object") return "";
    if (save.seed) return String(save.seed);
    if (save.trainer && (save.trainer.since != null || save.trainer.id != null)) {
      return `${save.trainer.since ?? ""}:${save.trainer.id ?? ""}`;
    }
    return "";
  }

  function hasStoneInPair(pair) {
    if (!pair) return false;
    if (Array.isArray(pair)) return (Number(pair[0]) || 0) + (Number(pair[1]) || 0) > 0;
    if (typeof pair === "number") return pair > 0;
    if (typeof pair === "object") return (Number(pair.ready ?? pair.r ?? 0) || 0) + (Number(pair.used ?? pair.u ?? 0) || 0) > 0;
    return pair === true;
  }

  function megaStoneOwned(save, stoneKey, isShiny) {
    const map = isShiny ? save?.mega?.s : save?.mega?.g;
    if (!map || !stoneKey) return false;
    if (hasStoneInPair(map[stoneKey])) return true;
    if (stoneKey === "charizardite-x" && hasStoneInPair(map.charizarditeX)) return true;
    if (stoneKey === "charizardite-y" && hasStoneInPair(map.charizarditeY)) return true;
    return false;
  }

  function resolveGeodeDry(save) {
    if (save?.under?.stoneDry != null) return sanitizeCount(save.under.stoneDry);
    if (GEODE_KEYS.some(k => megaStoneOwned(save, k, false) || megaStoneOwned(save, k, true))) return 0;
    // openGeode increments opened[4] before the client subtracts one. Here the next roll is still pending.
    return sanitizeCount(save?.under?.opened?.[4]);
  }

  function resolveWildDry(save, tag, anyFound, startIndex) {
    const mega = save?.mega;
    if (mega?.nd && Object.prototype.hasOwnProperty.call(mega.nd, tag)) {
      return sanitizeCount(mega.nd[tag]);
    }
    const poolKeys = tag === "charizardite" ? ["charizardite-x", "charizardite-y"] : [tag];
    const found = anyFound != null
      ? Boolean(anyFound)
      : poolKeys.some(k => megaStoneOwned(save, k, false) || megaStoneOwned(save, k, true));
    if (found) return 0;
    return sanitizeCount(startIndex != null ? startIndex : mega?.n?.[tag]);
  }

  function resolveSpotDry(save, stoneKey, startIndex, normalFound, shinyFound) {
    const mega = save?.mega;
    if (mega?.qd && Object.prototype.hasOwnProperty.call(mega.qd, stoneKey)) {
      return sanitizeCount(mega.qd[stoneKey]);
    }
    const nOwn = normalFound != null ? Boolean(normalFound) : megaStoneOwned(save, stoneKey, false);
    const sOwn = shinyFound != null ? Boolean(shinyFound) : megaStoneOwned(save, stoneKey, true);
    if (nOwn || sOwn) return 0;
    return sanitizeCount(startIndex != null ? startIndex : mega?.q?.[stoneKey]);
  }

  function resolveTrialDry(save, stoneKey, startIndex) {
    const mega = save?.mega;
    const wins = sanitizeCount(startIndex != null ? startIndex : mega?.r?.[stoneKey]);
    const entry = mega?.dry?.[stoneKey];
    const n = (entry && entry.n != null && Number.isFinite(Number(entry.n)))
      ? sanitizeCount(entry.n)
      : wins;
    const s = (entry && entry.s != null && Number.isFinite(Number(entry.s)))
      ? sanitizeCount(entry.s)
      : Math.floor(wins * MEGA_PITY_CONFIG.trialShinyRate);
    return { n, s };
  }

  function predictNextWildRoll(save, defOrKey, opts) {
    const def = typeof defOrKey === "string" ? MEGAS_BY_KEY[defOrKey] : defOrKey;
    if (!def || def.category !== "wild") return null;
    const onlyNormal = Boolean(opts?.onlyNormal);
    const tag = def.pityTag || def.key;
    const gems = tag === "charizardite" ? ["charizardite-x", "charizardite-y"] : [def.key];
    const foundMap = {};
    let anyFound = false;
    for (const g of gems) {
      const nOwn = megaStoneOwned(save, g, false);
      const sOwn = megaStoneOwned(save, g, true);
      foundMap[g] = [nOwn, sOwn];
      if (nOwn || sOwn) anyFound = true;
    }
    const startIndex = sanitizeCount(save?.mega?.n?.[tag]);
    const initialDry = resolveWildDry(save, tag, anyFound, startIndex);
    const baseRate = Number(def.baseRate) || 0.01;
    const pityFrom = def.pityFrom != null ? def.pityFrom : wildPityFrom(baseRate);
    const pityCap = pityCapDry(baseRate, pityFrom, def.pityStep || MEGA_PITY_CONFIG.wildPityStep);
    const curRate = wildPityRate(baseRate, initialDry, pityFrom);
    const hordeRolls = PITY_CONSTANTS.WILD_HORDE_ROLLS;
    const curHordeRate = wildHordeDropRate(baseRate, initialDry, pityFrom, hordeRolls);
    const remainingToPityCap = pityCap != null ? Math.max(0, pityCap - initialDry) : null;
    const baseOut = {
      kind: "wild",
      dry: initialDry,
      curRate,
      curHordeRate,
      hordeRolls,
      baseRate,
      pityFrom,
      pityCap,
      remainingToPityCap,
      deterministic: false
    };
    const remInit = gems.filter(g => !(foundMap[g][0] && foundMap[g][1]));
    if (!remInit.length) return Object.assign({ rollsNeeded: Infinity, hordeBattlesNeeded: Infinity, nextDropShiny: false, pickedGem: null }, baseOut);
    if (onlyNormal && gems.every(g => foundMap[g][0])) {
      return Object.assign({ rollsNeeded: Infinity, hordeBattlesNeeded: Infinity, nextDropShiny: true, pickedGem: null }, baseOut);
    }
    const seed = resolveSaveSeed(save);
    if (!seed) return Object.assign({ rollsNeeded: Infinity, hordeBattlesNeeded: Infinity, nextDropShiny: false, pickedGem: null }, baseOut);

    const domain = `gem:${tag}`;
    const intervals=[]; let previous=0;
    let dryCount = initialDry;
    for (let k = 0; k < WILD_ROLL_SCAN_LIMIT; k++) {
      const remGems = gems.filter(g => !(foundMap[g][0] && foundMap[g][1]));
      if (!remGems.length) break;
      const rollIndex = startIndex + k;
      const chance = wildPityRate(baseRate, dryCount, pityFrom);
      if (fixedRoll(seed, domain, rollIndex, 0) >= chance) {
        dryCount++;
        continue;
      }
      dryCount = 0;
      const pickedGem = remGems[Math.min(remGems.length - 1, Math.floor(fixedRoll(seed, domain, rollIndex, 1) * remGems.length))];
      const isShiny = foundMap[pickedGem][0]
        ? true
        : foundMap[pickedGem][1]
          ? false
          : fixedRoll(seed, domain, rollIndex, 2) < MEGA_PITY_CONFIG.shinyFirst;
      if (isShiny) foundMap[pickedGem][1] = true;
      else foundMap[pickedGem][0] = true;
      intervals.push(k+1-previous); previous=k+1;
      if (onlyNormal && isShiny) continue;
      const rollsNeeded = k + 1;
      return Object.assign({
        rollsNeeded,
        hordeBattlesNeeded: dropWins(intervals,1,hordeRolls),
        expectedWins: dropWins(intervals,opts?.hordeChance,hordeRolls),
        nextDropShiny: isShiny,
        pickedGem
      }, baseOut, { deterministic: true });
    }
    return Object.assign({ rollsNeeded: Infinity, hordeBattlesNeeded: Infinity, nextDropShiny: false, pickedGem: null }, baseOut, { deterministic: true });
  }

  // SeaL773 · MIT · group rolls stop at the first success of each battle.
  function dropWins(runs, p, size) {
    if (!runs.length) return 0;
    const w=[0], top=Math.max(...runs);
    p=Math.max(0,Math.min(1,Number(p)||0));
    for(let i=1;i<=top;i++) w[i]=1+(1-p)*w[i-1]+p*w[Math.max(0,i-size)];
    return runs.reduce((sum,n)=>sum+w[n],0);
  }
  const waitingStone=(s,k)=>Object.hasOwn(s?.mega?.wait||{},k)?!!s.mega.wait[k]:s?.mega?.spot?.key===k?!!s.mega.spot.shiny:undefined;
  function predictNextSpotRoll(save, defOrKey, opts) {
    const def = typeof defOrKey === "string" ? MEGAS_BY_KEY[defOrKey] : defOrKey;
    const spotKey = def ? def.key : String(defOrKey || "");
    if (!spotKey) return null;
    const onlyNormal = Boolean(opts?.onlyNormal);
    const normalFound = megaStoneOwned(save, spotKey, false);
    let shinyFound = megaStoneOwned(save, spotKey, true);
    const startIndex = sanitizeCount(save?.mega?.q?.[spotKey]);
    const initialDry = resolveSpotDry(save, spotKey, startIndex, normalFound, shinyFound);
    const curRate = spotPityRate(initialDry);
    const pityCap = pityCapDry(MEGA_PITY_CONFIG.spotRate, MEGA_PITY_CONFIG.spotPityFrom, MEGA_PITY_CONFIG.spotPityStep);
    const remainingToPityCap = pityCap != null ? Math.max(0, pityCap - initialDry) : null;
    const baseOut = {
      kind: "spot",
      dry: initialDry,
      curRate,
      baseRate: MEGA_PITY_CONFIG.spotRate,
      pityFrom: MEGA_PITY_CONFIG.spotPityFrom,
      pityCap,
      remainingToPityCap,
      deterministic: false
    };
    const waiting=waitingStone(save,spotKey);
    if(waiting!==undefined && (!onlyNormal || !waiting))return {...baseOut,waiting:true,deterministic:true,rollsNeeded:0,nextDropShiny:waiting};
    if(waiting)shinyFound=true;
    if (normalFound && shinyFound) {
      return Object.assign({ rollsNeeded: Infinity, nextDropShiny: false }, baseOut);
    }
    if (onlyNormal && normalFound) {
      return Object.assign({ rollsNeeded: Infinity, nextDropShiny: true }, baseOut);
    }
    const seed = resolveSaveSeed(save);
    if (!seed) return Object.assign({ rollsNeeded: Infinity, nextDropShiny: false }, baseOut);

    const domain = `spot:${spotKey}`;
    let dryCount = initialDry;
    for (let k = 0; k < WILD_ROLL_SCAN_LIMIT; k++) {
      const rollIndex = startIndex + k;
      const chance = spotPityRate(dryCount);
      if (fixedRoll(seed, domain, rollIndex, 0) >= chance) {
        dryCount++;
        continue;
      }
      dryCount = 0;
      const isShiny = normalFound
        ? true
        : shinyFound
          ? false
          : fixedRoll(seed, domain, rollIndex, 1) < MEGA_PITY_CONFIG.shinyFirst;
      if (isShiny) shinyFound = true;
      if (onlyNormal && isShiny) continue;
      return Object.assign({ rollsNeeded: k + 1, nextDropShiny: isShiny }, baseOut, { deterministic: true });
    }
    return Object.assign({ rollsNeeded: Infinity, nextDropShiny: false }, baseOut, { deterministic: true });
  }

  function predictNextTrialRoll(save, defOrKey, opts) {
    const def = typeof defOrKey === "string" ? MEGAS_BY_KEY[defOrKey] : defOrKey;
    if (!def || (def.category !== "raid" && def.category !== "story_raid")) return null;
    const onlyNormal = Boolean(opts?.onlyNormal);
    const alwaysShiny = Boolean(def.shinyOnlyRaid || def.category === "story_raid");
    let normalFound = megaStoneOwned(save, def.key, false);
    let shinyFound = megaStoneOwned(save, def.key, true);
    const startIndex = sanitizeCount(save?.mega?.r?.[def.key]);
    const initialDry = resolveTrialDry(save, def.key, startIndex);
    const gemRate = def.baseRate != null ? Number(def.baseRate) : MEGA_PITY_CONFIG.trialGemRate;
    const fixedGem = alwaysShiny || gemRate >= 1;
    const seed = resolveSaveSeed(save);
    const domain = `mraid:${def.key}`;
    const guaranteedShiny = alwaysShiny || normalFound;
    const nextBossShiny = guaranteedShiny || (seed ? fixedRoll(seed, domain, startIndex, 0) < MEGA_PITY_CONFIG.trialShinyRate : false);
    const curNormRate = fixedGem ? 1 : raidPityRate(initialDry.n, false, gemRate);
    const curShinyRate = fixedGem ? 1 : raidPityRate(initialDry.s, true, gemRate);
    const activeDry = guaranteedShiny ? initialDry.s : initialDry.n;
    const pityFrom = guaranteedShiny ? MEGA_PITY_CONFIG.trialShinyPityFrom : MEGA_PITY_CONFIG.trialPityFrom;
    const pityStep = guaranteedShiny ? MEGA_PITY_CONFIG.trialShinyPityStep : MEGA_PITY_CONFIG.trialPityStep;
    const pityCap = fixedGem ? 1 : pityCapDry(gemRate, pityFrom, pityStep);
    const remainingToPityCap = fixedGem
      ? (shinyFound ? 0 : 1)
      : (pityCap != null ? Math.max(0, pityCap - activeDry) : null);

    const baseOut = {
      kind: "trial",
      dry: activeDry,
      dryN: initialDry.n,
      dryS: initialDry.s,
      curRate: nextBossShiny ? curShinyRate : curNormRate,
      curNormRate,
      curShinyRate,
      guaranteedShiny,
      nextBossShiny,
      pityFrom: fixedGem ? null : pityFrom,
      pityCap,
      remainingToPityCap,
      deterministic: false
    };

    if (normalFound && shinyFound) return Object.assign({ rollsNeeded: Infinity, nextDropShiny: false }, baseOut);
    if (onlyNormal && normalFound) return Object.assign({ rollsNeeded: Infinity, nextDropShiny: guaranteedShiny }, baseOut);
    if (alwaysShiny && (shinyFound || onlyNormal)) return Object.assign({ rollsNeeded: Infinity, nextDropShiny: true }, baseOut);
    if (fixedGem && !shinyFound) return Object.assign({ rollsNeeded: 1, nextDropShiny: true }, baseOut, { deterministic: true });
    if (!seed) return Object.assign({ rollsNeeded: Infinity, nextDropShiny: guaranteedShiny }, baseOut);

    let dryNormal = initialDry.n;
    let dryShiny = initialDry.s;
    for (let k = 0; k < TRIAL_ROLL_SCAN_LIMIT; k++) {
      const rollIndex = startIndex + k;
      const bossShiny = alwaysShiny || normalFound || fixedRoll(seed, domain, rollIndex, 0) < MEGA_PITY_CONFIG.trialShinyRate;
      const chance = fixedGem ? 1 : raidPityRate(bossShiny ? dryShiny : dryNormal, bossShiny, gemRate);
      const isHit = fixedRoll(seed, domain, rollIndex, 1) < chance;
      if (bossShiny) {
        if (!shinyFound) {
          if (isHit) {
            shinyFound = true;
            dryShiny = 0;
            if (!onlyNormal) {
              return Object.assign({ rollsNeeded: k + 1, nextDropShiny: true }, baseOut, { deterministic: true });
            }
          } else {
            dryShiny++;
          }
        }
      } else if (!normalFound) {
        if (isHit) {
          normalFound = true;
          dryNormal = 0;
          return Object.assign({ rollsNeeded: k + 1, nextDropShiny: false }, baseOut, { deterministic: true });
        } else {
          dryNormal++;
        }
      }
    }
    return Object.assign({ rollsNeeded: Infinity, nextDropShiny: guaranteedShiny }, baseOut, { deterministic: true });
  }

  function predictStoneExactRolls(save, defOrKey, ctx) {
    const def = typeof defOrKey === "string" ? MEGAS_BY_KEY[defOrKey] : defOrKey;
    if (!def) return null;

    const normalOwnedInit = !def.isLegendRaid && def.key ? megaStoneOwned(save, def.key, false) : false;
    const shinyOwnedInit = !def.isLegendRaid && def.key ? megaStoneOwned(save, def.key, true) : false;

    if (def.category === "wild") {
      const tag = def.pityTag || def.key;
      const gems = tag === "charizardite" ? ["charizardite-x", "charizardite-y"] : [def.key];
      const foundMap = {};
      let anyFound = false;
      for (const g of gems) {
        const nOwn = megaStoneOwned(save, g, false);
        const sOwn = megaStoneOwned(save, g, true);
        foundMap[g] = [nOwn, sOwn];
        if (nOwn || sOwn) anyFound = true;
      }
      const startIndex = sanitizeCount(save?.mega?.n?.[tag]);
      const initialDry = resolveWildDry(save, tag, anyFound, startIndex);
      const baseRate = Number(def.baseRate) || 0.01;
      const pityFrom = def.pityFrom != null ? def.pityFrom : wildPityFrom(baseRate);
      const cap = pityCapDry(baseRate, pityFrom, def.pityStep || MEGA_PITY_CONFIG.wildPityStep);
      const curRate = wildPityRate(baseRate, initialDry, pityFrom);
      const hordeRolls = PITY_CONSTANTS.WILD_HORDE_ROLLS;
      const curHordeRate = wildHordeDropRate(baseRate, initialDry, pityFrom, hordeRolls);
      const seed = resolveSaveSeed(save);

      let normalRollsNeeded = foundMap[def.key][0] ? 0 : null;
      let shinyRollsNeeded = foundMap[def.key][1] ? 0 : null;
      let nextRollsNeeded = null;
      let nextDropShiny = null;

      if (!seed) {
        return {
          predictable: false,
          nextRollsNeeded: null,
          nextHordeBattlesNeeded: null,
          nextDropShiny: null,
          normalRollsNeeded,
          shinyRollsNeeded,
          dryCurrent: initialDry,
          curRate,
          curHordeRate,
          hordeRolls,
          pityCapDry: cap
        };
      }

      if (!(foundMap[def.key][0] && foundMap[def.key][1])) {
        const domain = `gem:${tag}`;
        const scanLimit = Number.isFinite(Number(ctx?.wildScanLimit)) ? Math.floor(Number(ctx.wildScanLimit)) : WILD_ROLL_SCAN_LIMIT;
        let dryCount = initialDry;
        for (let k = 0; k < scanLimit; k++) {
          if (foundMap[def.key][0] && foundMap[def.key][1]) break;
          const remGems = gems.filter(g => !(foundMap[g][0] && foundMap[g][1]));
          if (!remGems.length) break;
          const rollIndex = startIndex + k;
          const chance = wildPityRate(baseRate, dryCount, pityFrom);
          if (fixedRoll(seed, domain, rollIndex, 0) >= chance) {
            dryCount++;
            continue;
          }
          dryCount = 0;
          const pickedGem = remGems[Math.min(remGems.length - 1, Math.floor(fixedRoll(seed, domain, rollIndex, 1) * remGems.length))];
          const isShiny = foundMap[pickedGem][0]
            ? true
            : foundMap[pickedGem][1]
              ? false
              : fixedRoll(seed, domain, rollIndex, 2) < MEGA_PITY_CONFIG.shinyFirst;
          if (isShiny) foundMap[pickedGem][1] = true;
          else foundMap[pickedGem][0] = true;

          if (pickedGem === def.key) {
            const draws = k + 1;
            if (nextRollsNeeded === null) {
              nextRollsNeeded = draws;
              nextDropShiny = isShiny;
            }
            if (!isShiny && normalRollsNeeded === null) normalRollsNeeded = draws;
            if (isShiny && shinyRollsNeeded === null) shinyRollsNeeded = draws;
          }
        }
      }

      return {
        predictable: true,
        nextRollsNeeded,
        nextHordeBattlesNeeded: nextRollsNeeded != null ? Math.ceil(nextRollsNeeded / hordeRolls) : null,
        nextDropShiny,
        normalRollsNeeded,
        shinyRollsNeeded,
        dryCurrent: initialDry,
        curRate,
        curHordeRate,
        hordeRolls,
        pityCapDry: cap
      };
    }

    if (def.category === "spot") {
      const spotKey = def.key;
      let normalFound = normalOwnedInit;
      let shinyFound = shinyOwnedInit;
      const waiting=waitingStone(save,spotKey);
      if(waiting===false)normalFound=true;
      if(waiting===true)shinyFound=true;
      const startIndex = sanitizeCount(save?.mega?.q?.[spotKey]);
      const initialDry = resolveSpotDry(save, spotKey, startIndex, normalFound, shinyFound);
      const curRate = spotPityRate(initialDry);
      const cap = pityCapDry(MEGA_PITY_CONFIG.spotRate, MEGA_PITY_CONFIG.spotPityFrom, MEGA_PITY_CONFIG.spotPityStep);
      const seed = resolveSaveSeed(save);

      let normalRollsNeeded = normalFound ? 0 : null;
      let shinyRollsNeeded = shinyFound ? 0 : null;
      let nextRollsNeeded = waiting===undefined?null:0;
      let nextDropShiny = waiting??null;

      if (!seed) {
        return {
          predictable: false,
          nextRollsNeeded: null,
          nextDropShiny: null,
          normalRollsNeeded,
          shinyRollsNeeded,
          dryCurrent: initialDry,
          curRate,
          pityCapDry: cap
        };
      }

      if (!(normalFound && shinyFound)) {
        const domain = `spot:${spotKey}`;
        const scanLimit = Number.isFinite(Number(ctx?.wildScanLimit)) ? Math.floor(Number(ctx.wildScanLimit)) : WILD_ROLL_SCAN_LIMIT;
        let dryCount = initialDry;
        for (let k = 0; k < scanLimit; k++) {
          if (normalFound && shinyFound) break;
          const rollIndex = startIndex + k;
          const chance = spotPityRate(dryCount);
          if (fixedRoll(seed, domain, rollIndex, 0) >= chance) {
            dryCount++;
            continue;
          }
          dryCount = 0;
          const isShiny = normalFound
            ? true
            : shinyFound
              ? false
              : fixedRoll(seed, domain, rollIndex, 1) < MEGA_PITY_CONFIG.shinyFirst;
          if (isShiny) shinyFound = true;
          else normalFound = true;

          const draws = k + 1;
          if (nextRollsNeeded === null) {
            nextRollsNeeded = draws;
            nextDropShiny = isShiny;
          }
          if (!isShiny && normalRollsNeeded === null) normalRollsNeeded = draws;
          if (isShiny && shinyRollsNeeded === null) shinyRollsNeeded = draws;
        }
      }

      return {
        predictable: true,
        nextRollsNeeded,
        nextDropShiny,
        normalRollsNeeded,
        shinyRollsNeeded,
        dryCurrent: initialDry,
        curRate,
        pityCapDry: cap
      };
    }

    if (def.category === "raid" || def.category === "story_raid") {
      const alwaysShiny = Boolean(def.shinyOnlyRaid || def.category === "story_raid");
      let normalFound = normalOwnedInit;
      let shinyFound = shinyOwnedInit;
      const startIndex = sanitizeCount(save?.mega?.r?.[def.key]);
      const initialDry = resolveTrialDry(save, def.key, startIndex);
      const gemRate = def.baseRate != null ? Number(def.baseRate) : MEGA_PITY_CONFIG.trialGemRate;
      const fixedGem = alwaysShiny || gemRate >= 1;
      const seed = resolveSaveSeed(save);
      const domain = `mraid:${def.key}`;
      const guaranteedShiny = alwaysShiny || normalFound;
      const nextBossShiny = guaranteedShiny || (seed ? fixedRoll(seed, domain, startIndex, 0) < MEGA_PITY_CONFIG.trialShinyRate : false);
      const curNormRate = fixedGem ? 1 : raidPityRate(initialDry.n, false, gemRate);
      const curShinyRate = fixedGem ? 1 : raidPityRate(initialDry.s, true, gemRate);
      const activeDry = guaranteedShiny ? initialDry.s : initialDry.n;
      const pityFrom = guaranteedShiny ? MEGA_PITY_CONFIG.trialShinyPityFrom : MEGA_PITY_CONFIG.trialPityFrom;
      const pityStep = guaranteedShiny ? MEGA_PITY_CONFIG.trialShinyPityStep : MEGA_PITY_CONFIG.trialPityStep;
      const cap = fixedGem ? 1 : pityCapDry(gemRate, pityFrom, pityStep);
      const curRate = nextBossShiny ? curShinyRate : curNormRate;

      let normalRollsNeeded = normalFound ? 0 : null;
      let shinyRollsNeeded = shinyFound ? 0 : null;
      let nextRollsNeeded = null;
      let nextDropShiny = null;

      if (alwaysShiny) {
        if (!shinyFound) {
          shinyRollsNeeded = 1;
          nextRollsNeeded = 1;
          nextDropShiny = true;
        }
        return {
          predictable: true,
          nextRollsNeeded,
          nextDropShiny,
          normalRollsNeeded,
          shinyRollsNeeded,
          dryCurrent: activeDry,
          dryN: initialDry.n,
          dryS: initialDry.s,
          curRate,
          pityCapDry: cap
        };
      }

      if (!seed) {
        return {
          predictable: false,
          nextRollsNeeded: null,
          nextDropShiny: null,
          normalRollsNeeded,
          shinyRollsNeeded,
          dryCurrent: activeDry,
          dryN: initialDry.n,
          dryS: initialDry.s,
          curRate,
          pityCapDry: cap
        };
      }

      if (!(normalFound && shinyFound)) {
        const scanLimit = Number.isFinite(Number(ctx?.trialScanLimit)) ? Math.floor(Number(ctx.trialScanLimit)) : TRIAL_ROLL_SCAN_LIMIT;
        let dryNormal = initialDry.n;
        let dryShiny = initialDry.s;
        for (let k = 0; k < scanLimit; k++) {
          if (normalFound && shinyFound) break;
          const rollIndex = startIndex + k;
          const bossShiny = alwaysShiny || normalFound || fixedRoll(seed, domain, rollIndex, 0) < MEGA_PITY_CONFIG.trialShinyRate;
          const chance = fixedGem ? 1 : raidPityRate(bossShiny ? dryShiny : dryNormal, bossShiny, gemRate);
          const isHit = fixedRoll(seed, domain, rollIndex, 1) < chance;
          if (bossShiny) {
            if (!shinyFound) {
              if (isHit) {
                shinyFound = true;
                dryShiny = 0;
                const draws = k + 1;
                if (nextRollsNeeded === null) {
                  nextRollsNeeded = draws;
                  nextDropShiny = true;
                }
                if (shinyRollsNeeded === null) shinyRollsNeeded = draws;
              } else {
                dryShiny++;
              }
            }
          } else if (!normalFound) {
            if (isHit) {
              normalFound = true;
              dryNormal = 0;
              const draws = k + 1;
              if (nextRollsNeeded === null) {
                nextRollsNeeded = draws;
                nextDropShiny = false;
              }
              if (normalRollsNeeded === null) normalRollsNeeded = draws;
            } else {
              dryNormal++;
            }
          }
        }
      }

      return {
        predictable: true,
        nextRollsNeeded,
        nextDropShiny,
        normalRollsNeeded,
        shinyRollsNeeded,
        dryCurrent: activeDry,
        dryN: initialDry.n,
        dryS: initialDry.s,
        curRate,
        pityCapDry: cap
      };
    }

    if (def.category === "geode") {
      const dry = resolveGeodeDry(save);
      const curRate = geodePityRate(dry);
      const cap = pityCapDry(PITY_CONSTANTS.GEODE_RATE, PITY_CONSTANTS.GEODE_FROM, PITY_CONSTANTS.GEODE_STEP);
      return {
        predictable: false,
        nextRollsNeeded: null,
        nextDropShiny: null,
        normalRollsNeeded: normalOwnedInit ? 0 : null,
        shinyRollsNeeded: shinyOwnedInit ? 0 : null,
        dryCurrent: dry,
        curRate,
        pityCapDry: cap
      };
    }

    return {
      predictable: false,
      nextRollsNeeded: null,
      nextDropShiny: null,
      normalRollsNeeded: normalOwnedInit ? 0 : null,
      shinyRollsNeeded: shinyOwnedInit ? 0 : null,
      dryCurrent: 0,
      curRate: def.baseRate != null ? Number(def.baseRate) : 0,
      pityCapDry: null
    };
  }

  function predictMegaPity(save, defOrKey, opts) {
    const def = typeof defOrKey === "string" ? MEGAS_BY_KEY[defOrKey] : defOrKey;
    if (!def) return null;
    if (def.category === "wild") return predictNextWildRoll(save, def, opts);
    if (def.category === "spot") return predictNextSpotRoll(save, def, opts);
    if (def.category === "raid" || def.category === "story_raid") return predictNextTrialRoll(save, def, opts);
    if (def.category === "geode") {
      const dry = resolveGeodeDry(save);
      const curRate = geodePityRate(dry);
      const pityCap = pityCapDry(PITY_CONSTANTS.GEODE_RATE, PITY_CONSTANTS.GEODE_FROM, PITY_CONSTANTS.GEODE_STEP);
      return {
        kind: "geode",
        dry,
        curRate,
        pityFrom: PITY_CONSTANTS.GEODE_FROM,
        pityCap,
        remainingToPityCap: pityCap != null ? Math.max(0, pityCap - dry) : null,
        rollsNeeded: Infinity,
        nextDropShiny: false,
        deterministic: false
      };
    }
    return null;
  }

  // 24h Standby Window Countdown: finds the soonest upcoming Mega window within maxHours (default 24h),
  // covering weather raids, weather wild/spot stones, AND day/night phase-gated wild/spot stones.
  function computeStandbyCountdown(save, worldInfo, nowMs, opts) {
    const o = (opts && typeof opts === "object") ? opts : {};
    const maxHours = Number.isFinite(Number(o.maxHours)) && Number(o.maxHours) > 0 ? Math.floor(Number(o.maxHours)) : 24;
    const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    const maxMs = maxHours * MEGA_PITY_CONFIG.slotMs;
    const badges = Array.isArray(save?.adv?.badges) ? save.adv.badges : [];
    const unlockedRaw = save?.adv?.unlocked != null ? Number(save.adv.unlocked) : NaN;
    const isChampion = o.isChampion != null
      ? Boolean(o.isChampion)
      : (badges.includes("Maître Kalos") || (Number.isFinite(unlockedRaw) && unlockedRaw >= 101));
    if (!isChampion) {
      return {
        nextWindowMs: null,
        inMin: null,
        nextTargetKey: null,
        nextTargetLabel: "",
        nextReason: "未通关卡洛斯联盟",
        within24h: false,
        standbyWindows: []
      };
    }
    const onlyNormal = Boolean(o.onlyNormal);
    const windows = [];

    // 1. Weather/Raid upcoming windows from deterministic worldInfo
    const upcoming = Array.isArray(worldInfo?.upcomingWindows) ? worldInfo.upcomingWindows : [];
    for (const w of upcoming) {
      if (!w || w.completed || w.locked) continue;
      if (w.kind !== "mega_raid" && w.kind !== "spot_mega" && w.kind !== "wild_mega") continue;
      if (w.startsAt == null || w.startsAt <= now || (w.startsAt - now) > maxMs) continue;
      if (onlyNormal && w.key) {
        const def = MEGAS_BY_KEY[w.key];
        if (def && (def.shinyOnlyRaid || megaStoneOwned(save, w.key, false))) continue;
      }
      const inMin = Math.max(1, Math.ceil((w.startsAt - now) / 60000));
      windows.push({
        startsAt: w.startsAt,
        inMin,
        kind: w.kind,
        key: w.key || null,
        label: w.title || w.key || "",
        routeZh: w.routeZh || "",
        reason: w.kind === "mega_raid" ? "道路天气超级战" : w.kind === "spot_mega" ? "金色据点天气窗口" : "野外天气窗口"
      });
    }

    // 2. Day / Night phase-gated Wild & Spot Mega Stones (next phase flip within maxHours)
    const timeInfo = o.localTime || o.paris || getParisTimeInfo(now);
    const curPhase = timeInfo.phase === "night" ? "night" : "day";
    const nextPhase = curPhase === "night" ? "day" : "night";
    const nextPhaseMin = Number.isFinite(Number(timeInfo.nextPhaseChangeMin)) && timeInfo.nextPhaseChangeMin > 0
      ? Number(timeInfo.nextPhaseChangeMin)
      : null;
    if (nextPhaseMin != null && nextPhaseMin <= maxHours * 60) {
      const phaseStartsAt = now + nextPhaseMin * 60000;
      for (const def of MEGA_STONES) {
        if (def.category !== "wild" && def.category !== "spot") continue;
        if (def.when !== nextPhase) continue;
        const nOwn = megaStoneOwned(save, def.key, false);
        const sOwn = megaStoneOwned(save, def.key, true);
        if (nOwn && sOwn) continue;
        if (onlyNormal && nOwn) continue;
        windows.push({
          startsAt: phaseStartsAt,
          inMin: nextPhaseMin,
          kind: def.category === "spot" ? "spot_mega" : "wild_mega",
          key: def.key,
          label: `${def.stoneName}（${nextPhase === "night" ? "夜晚" : "白天"}${def.category === "spot" ? "据点" : "野外"}）`,
          routeZh: def.routeZh || "",
          reason: nextPhase === "night" ? "夜晚时段窗口" : "白天时段窗口"
        });
      }
    }

    const KIND_RANK = { mega_raid: 0, spot_mega: 1, wild_mega: 2 };
    windows.sort((a, b) =>
      a.startsAt - b.startsAt ||
      ((KIND_RANK[a.kind] ?? 9) - (KIND_RANK[b.kind] ?? 9)) ||
      String(a.key || "").localeCompare(String(b.key || ""))
    );

    const first = windows[0] || null;
    return {
      nextWindowMs: first ? first.startsAt : null,
      inMin: first ? first.inMin : null,
      nextTargetKey: first ? first.key : null,
      nextTargetLabel: first ? (first.label + (first.routeZh ? ` · ${first.routeZh}` : "")) : "",
      nextReason: first ? first.reason : `${maxHours} 小时内暂无可用超级石窗口`,
      within24h: Boolean(first),
      standbyWindows: windows.slice(0, 12)
    };
  }

  // =========================================================================
  // Complete 721 Pokédex Taxonomy Overlay (v0.6.292)
  // =========================================================================
  const UNOWN_FORM_IDS = Object.freeze(Array.from({ length: 27 }, (_, i) => 20101 + i));
  const UNOWN_FORM_SET = new Set(UNOWN_FORM_IDS);

  const CASINO_ONLY_IDS = Object.freeze([474, 707, 137]);
  const CASINO_SPECS = Object.freeze({
    474: Object.freeze({ id: 474, name: "多边兽乙型", casino: "帷幕市游戏城", cost: 3000, casinoOnly: true,  noEgg: true,  note: "v0.6.292 无 233→474 进化，仅游戏城兑换且不可孵蛋" }),
    707: Object.freeze({ id: 707, name: "钥圈儿",     casino: "密阿雷市游戏城", cost: 1200, casinoOnly: true,  noEgg: true,  note: "仅密阿雷游戏城兑换且不可孵蛋" }),
    137: Object.freeze({ id: 137, name: "多边兽",     casino: "玉虹市游戏城", cost: 600,  casinoOnly: false, noEgg: true,  note: "游戏城兑换或赠送，不可孵蛋" })
  });

  const SPECIAL_BASE_SPECS = Object.freeze({
    474: Object.freeze({ id: 474, source: "casino",    note: "帷幕市游戏城 3,000 代币（不可进化/不可孵蛋）" }),
    707: Object.freeze({ id: 707, source: "casino",    note: "密阿雷市游戏城 1,200 代币（不可孵蛋）" }),
    137: Object.freeze({ id: 137, source: "casino",    note: "玉虹市游戏城 600 代币 / 主线赠礼（不可孵蛋）" }),
    351: Object.freeze({ id: 351, source: "gift",      note: "丰缘天气研究所赠礼（可孵蛋）" }),
    349: Object.freeze({ id: 349, source: "daily",     note: "每日钓点（丰缘 R114/R117-120 或天冠山 1%）" }),
    420: Object.freeze({ id: 420, source: "daily",     note: "神奥甜甜蜜树每日刷新 15%（晴天刷出晴天形态樱花儿）" }),
    374: Object.freeze({ id: 374, source: "safari",    note: "绿岭市赠礼 / 紫堇游戏城 2,500 / 朋友狩猎(雨天)" }),
    529: Object.freeze({ id: 529, source: "phenomena", note: "合众尘土云现象 / 朋友狩猎(雨天)" }),
    556: Object.freeze({ id: 556, source: "safari",    note: "雷文市游戏城 1,000 / 朋友狩猎(基础)（不可孵蛋）" })
  });

  const NO_EGG_IDS = Object.freeze([137, 442, 474, 479, 47901, 47902, 47903, 47904, 47905, 556, 707]);
  const QUEST_EGG_IDS = Object.freeze([442, 479, 47901, 47902, 47903, 47904, 47905]);
  const NO_EGG_FORM_IDS = Object.freeze([17201]);

  const FOSSIL_IDS = Object.freeze([138, 140, 142, 345, 347, 408, 410, 564, 566, 696, 698]);
  const PURE_BABY_IDS = Object.freeze([172, 173, 174, 175, 236, 238, 239, 240, 298, 360, 406, 433, 438, 439, 440, 446, 447, 458]);
  const BABY_IDS = Object.freeze([...PURE_BABY_IDS, 489]);

  const ROAMER_SPECS = Object.freeze([
    Object.freeze({ id: 243, name: "雷公",     region: "johto",  badge: "Maître Johto",  when: "storm",  minLevel: 100, catchRate: 0.04, stayMin: 15 }),
    Object.freeze({ id: 244, name: "炎帝",     region: "johto",  badge: "Maître Johto",  when: "sun",    minLevel: 100, catchRate: 0.04, stayMin: 15 }),
    Object.freeze({ id: 245, name: "水君",     region: "johto",  badge: "Maître Johto",  when: "rain",   minLevel: 100, catchRate: 0.04, stayMin: 15 }),
    Object.freeze({ id: 380, name: "拉帝亚斯", region: "hoenn",  badge: "Maître Hoenn",  when: "breeze", minLevel: 100, catchRate: 0.04, stayMin: 15 }),
    Object.freeze({ id: 381, name: "拉帝欧斯", region: "hoenn",  badge: "Maître Hoenn",  when: "breeze", minLevel: 100, catchRate: 0.04, stayMin: 15 }),
    Object.freeze({ id: 481, name: "艾姆利多", region: "sinnoh", badge: "Maître Sinnoh", when: null,     minLevel: 100, catchRate: 0.04, stayMin: 15 }),
    Object.freeze({ id: 641, name: "龙卷云",   region: "unova",  badge: "Maître Unys",   when: "gale",   minLevel: 100, catchRate: 0.04, stayMin: 15 }),
    Object.freeze({ id: 642, name: "雷电云",   region: "unova",  badge: "Maître Unys",   when: "storm",  minLevel: 100, catchRate: 0.04, stayMin: 15 })
  ]);
  const ROAMER_BY_ID = Object.freeze(Object.fromEntries(ROAMER_SPECS.map(r => [r.id, r])));

  const STATIC_LEGEND_IDS = Object.freeze([
    144, 145, 146, 150, 249, 250,
    377, 378, 379, 382, 383, 384,
    480, 482, 483, 484, 485, 486, 487, 488,
    638, 639, 640, 643, 644, 645, 646,
    716, 717, 718
  ]);
  const STATIC_MYTHICAL_IDS = Object.freeze([
    151, 251, 385, 386,
    491, 492, 493, 494,
    647, 648, 649,
    719, 720, 721
  ]);
  const LEGEND_IDS = Object.freeze(
    [...STATIC_LEGEND_IDS, ...STATIC_MYTHICAL_IDS, ...ROAMER_SPECS.map(r => r.id), 489, 490].sort((a, b) => a - b)
  );
  const QUEST_SPECIES_IDS = Object.freeze([442, 479, 490, 610, 636]);

  const QUEST_CHAINS = Object.freeze({
    spiritomb: Object.freeze({
      id: 442,
      name: "花岩怪",
      giftKey: "spiritomb",
      ghostsNeed: 16,
      soulsItem: "soul",
      soulsNeed: 108,
      soulsDropRate: 0.2,
      region: "sinnoh",
      chapter: 51,
      route: "sinnoh:Tour Sacrée",
      routeZh: "神奥 · 灵魂之塔",
      when: "night"
    }),
    rotom: Object.freeze({
      id: 479,
      name: "洛托姆",
      giftKey: "rotom-tv",
      region: "sinnoh",
      chapter: 49,
      route: "sinnoh:Vieux Château",
      routeZh: "神奥 · 森之洋馆",
      when: "night",
      appliances: Object.freeze([
        Object.freeze({ id: 47901, key: "rotom-heat",  name: "加热洛托姆", route: "sinnoh:Route 227",       routeZh: "神奥 · 227号道路",   when: ["sun", "ash"] }),
        Object.freeze({ id: 47902, key: "rotom-wash",  name: "清洗洛托姆", route: "sinnoh:Route 213",       routeZh: "神奥 · 213号道路",   when: ["rain", "storm"] }),
        Object.freeze({ id: 47903, key: "rotom-frost", name: "结冰洛托姆", route: "sinnoh:Route 217",       routeZh: "神奥 · 217号道路",   when: ["blizzard", "night"] }),
        Object.freeze({ id: 47904, key: "rotom-fan",   name: "旋转洛托姆", route: "sinnoh:Les Éoliennes",   routeZh: "神奥 · 山谷发电厂",  when: ["storm"] }),
        Object.freeze({ id: 47905, key: "rotom-mow",   name: "切割洛托姆", route: "sinnoh:Jardin Trophée",  routeZh: "神奥 · 自豪的后院",  when: ["day"] })
      ])
    }),
    axew: Object.freeze({
      id: 610,
      name: "牙牙",
      giftKey: "axew-nest",
      itemKey: "axew-fang",
      need: 10,
      dropRate: 0.1,
      region: "unova",
      route: "unova:Grotte Parsemille",
      routeZh: "合众 · 吹寄洞穴"
    }),
    larvesta: Object.freeze({
      id: 636,
      name: "燃烧虫",
      giftKey: "egg:636",
      region: "unova",
      badge: "Maître Unys",
      route: "unova:Désert Délassant",
      routeZh: "合众 · 荒野名胜区",
      when: "sun"
    }),
    manaphy: Object.freeze({
      id: 490,
      name: "玛纳霏",
      giftKey: "egg:490",
      region: "sinnoh",
      badge: "Maître Sinnoh",
      hatchesNeed: 20,
      routes: Object.freeze(["sinnoh:Chenal 220", "sinnoh:Chenal 223", "sinnoh:Chenal 226"]),
      routeZh: "神奥 · 220/223/226号水路"
    }),
    zygarde: Object.freeze({
      id: 718,
      name: "基格尔德",
      itemKey: "zygarde-cell",
      need: 100,
      dropRate: 0.05,
      requiresIds: Object.freeze([716, 717]),
      region: "kalos",
      route: "kalos:Grotte Coda",
      routeZh: "卡洛斯 · 终结洞窟"
    })
  });

  const BERRY_SYNERGY = Object.freeze({
    "enigma-berry":      Object.freeze({ key: "enigma-berry",      family: "dex",     mult: 3.0,  name: "谜芝果",   durationMin: 60, maxStackH: 8, desc: "未在本栖息地捕获的宝可梦出现权重 ×3" }),
    "bluk-berry":        Object.freeze({ key: "bluk-berry",        family: "rare",    mult: 2.0,  name: "墨莓果",   durationMin: 60, maxStackH: 8, tier: 1, desc: "罕见(Tier 1)宝可梦出现权重 ×2" }),
    "nanab-berry":       Object.freeze({ key: "nanab-berry",       family: "rare",    mult: 2.0,  name: "蕉香果",   durationMin: 60, maxStackH: 8, tier: 2, desc: "稀有(Tier 2)宝可梦出现权重 ×2" }),
    "cheri-berry":       Object.freeze({ key: "cheri-berry",       family: "rare",    mult: 1.0,  name: "樱子果",   durationMin: 60, maxStackH: 8, only: 0, desc: "屏蔽非普通宝可梦，仅出现 Tier 0" }),
    "razz-berry":        Object.freeze({ key: "razz-berry",        family: "capture", mult: 1.25, name: "蔓莓果",   durationMin: 60, maxStackH: 8, cap: 0.75, desc: "捕获率 ×1.25（上限 75%）" }),
    "golden-razz-berry": Object.freeze({ key: "golden-razz-berry", family: "capture", mult: 1.5,  name: "金色蔓莓果", durationMin: 60, maxStackH: 8, cap: 0.90, desc: "捕获率 ×1.5（上限 90%）" }),
    "starf-berry":       Object.freeze({ key: "starf-berry",       family: "shiny",   mult: 2.0,  name: "星桃果",   durationMin: 60, maxStackH: 8, desc: "野外异色概率 ×2" }),
    "rowap-berry":       Object.freeze({ key: "rowap-berry",       family: "roam",    mult: 2.0,  name: "嘉珍果",   durationMin: 60, maxStackH: 8, raidExtendHours: 2, desc: "游走神兽停留时长 ×2，且章节超级团本窗口延长至 2 小时" }),
    "pomeg-berry":       Object.freeze({ key: "pomeg-berry",       family: "horde",   mult: 2.0,  name: "榴石果",   durationMin: 60, maxStackH: 8, hordeRolls: 5, desc: "群聚战遭遇率 ×2（含小碎钻；群聚战击败触发 5 次野外超级石掉落判定）" }),
    "belue-berry":       Object.freeze({ key: "belue-berry",       family: "nursery", mult: 2.0,  name: "靛莓果",   maxCharges: 4, desc: "培育屋孵蛋异色概率 ×2（最多叠加 4 次）" })
  });

  const EVO_CONDS = Object.freeze({
    226: Object.freeze({ party: 223 }),
    589: Object.freeze({ party: 616 }),
    617: Object.freeze({ party: 588 }),
    706: Object.freeze({ weather: Object.freeze(["rain", "storm", "fog"]) }),
    687: Object.freeze({ flip: true }),
    292: Object.freeze({ shedinja: true, item: "shed-shell" }),
    196: Object.freeze({ time: "day" }),
    197: Object.freeze({ time: "night" }),
    461: Object.freeze({ time: "night" }),
    472: Object.freeze({ time: "night" }),
    113: Object.freeze({ time: "day" }),
    448: Object.freeze({ time: "day" }),
    315: Object.freeze({ time: "day" }),
    358: Object.freeze({ time: "night" }),
    413: Object.freeze({ time: "day" }),
    414: Object.freeze({ time: "night" }),
    697: Object.freeze({ time: "day" }),
    699: Object.freeze({ time: "night" }),
    675: Object.freeze({ time: "night" })
  });

  const SHINY_DEX_EXCLUDED = new Set([...LEGEND_IDS, 442, 479, 47901, 47902, 47903, 47904, 47905, 636, 637, 610, 611, 612, 17201]);

  // Verified static species tables from v0.6.292
  const SPECIES_NAMES = Object.freeze(["","妙蛙种子","妙蛙草","妙蛙花","小火龙","火恐龙","喷火龙","杰尼龟","卡咪龟","水箭龟","绿毛虫","铁甲蛹","巴大蝶","独角虫","铁壳蛹","大针蜂","波波","比比鸟","大比鸟","小拉达","拉达","烈雀","大嘴雀","阿柏蛇","阿柏怪","皮卡丘","雷丘","穿山鼠","穿山王","尼多兰","尼多娜","尼多后","尼多朗","尼多力诺","尼多王","皮皮","皮可西","六尾","九尾","胖丁","胖可丁","超音蝠","大嘴蝠","走路草","臭臭花","霸王花","派拉斯","派拉斯特","毛球","摩鲁蛾","地鼠","三地鼠","喵喵","猫老大","可达鸭","哥达鸭","猴怪","火暴猴","卡蒂狗","风速狗","蚊香蝌蚪","蚊香君","蚊香泳士","凯西","勇基拉","胡地","腕力","豪力","怪力","喇叭芽","口呆花","大食花","玛瑙水母","毒刺水母","小拳石","隆隆石","隆隆岩","小火马","烈焰马","呆呆兽","呆壳兽","小磁怪","三合一磁怪","大葱鸭","嘟嘟","嘟嘟利","小海狮","白海狮","臭泥","臭臭泥","大舌贝","刺甲贝","鬼斯","鬼斯通","耿鬼","大岩蛇","催眠貘","引梦貘人","大钳蟹","巨钳蟹","霹雳电球","顽皮雷弹","蛋蛋","椰蛋树","卡拉卡拉","嘎啦嘎啦","飞腿郎","快拳郎","大舌头","瓦斯弹","双弹瓦斯","独角犀牛","钻角犀兽","吉利蛋","蔓藤怪","袋兽","墨海马","海刺龙","角金鱼","金鱼王","海星星","宝石海星","魔墙人偶","飞天螳螂","迷唇姐","电击兽","鸭嘴火兽","凯罗斯","肯泰罗","鲤鱼王","暴鲤龙","拉普拉斯","百变怪","伊布","水伊布","雷伊布","火伊布","多边兽","菊石兽","多刺菊石兽","化石盔","镰刀盔","化石翼龙","卡比兽","急冻鸟","闪电鸟","火焰鸟","迷你龙","哈克龙","快龙","超梦","梦幻","菊草叶","月桂叶","大竺葵","火球鼠","火岩鼠","火暴兽","小锯鳄","蓝鳄","大力鳄","尾立","大尾立","咕咕","猫头夜鹰","芭瓢虫","安瓢虫","圆丝蛛","阿利多斯","叉字蝠","灯笼鱼","电灯怪","皮丘","皮宝宝","宝宝丁","波克比","波克基古","天然雀","天然鸟","咩利羊","茸茸羊","电龙","美丽花","玛力露","玛力露丽","树才怪","蚊香蛙皇","毽子草","毽子花","毽子棉","长尾怪手","向日种子","向日花怪","蜻蜻蜓","乌波","沼王","太阳伊布","月亮伊布","黑暗鸦","呆呆王","梦妖","未知图腾","果然翁","麒麟奇","榛果球","佛烈托斯","土龙弟弟","天蝎","大钢蛇","布鲁","布鲁皇","千针鱼","巨钳螳螂","壶壶","赫拉克罗斯","狃拉","熊宝宝","圈圈熊","熔岩虫","熔岩蜗牛","小山猪","长毛猪","太阳珊瑚","铁炮鱼","章鱼桶","信使鸟","巨翅飞鱼","盔甲鸟","戴鲁比","黑鲁加","刺龙王","小小象","顿甲","多边兽２型","惊角鹿","图图犬","无畏小子","战舞郎","迷唇娃","电击怪","鸭嘴宝宝","大奶罐","幸福蛋","雷公","炎帝","水君","幼基拉斯","沙基拉斯","班基拉斯","洛奇亚","凤王","时拉比","木守宫","森林蜥蜴","蜥蜴王","火稚鸡","力壮鸡","火焰鸡","水跃鱼","沼跃鱼","巨沼怪","土狼犬","大狼犬","蛇纹熊","直冲熊","刺尾虫","甲壳茧","狩猎凤蝶","盾甲茧","毒粉蛾","莲叶童子","莲帽小童","乐天河童","橡实果","长鼻叶","狡猾天狗","傲骨燕","大王燕","长翅鸥","大嘴鸥","拉鲁拉丝","奇鲁莉安","沙奈朵","溜溜糖球","雨翅蛾","蘑蘑菇","斗笠菇","懒人獭","过动猿","请假王","土居忍士","铁面忍者","脱壳忍者","咕妞妞","吼爆弹","爆音怪","幕下力士","铁掌力士","露力丽","朝北鼻","向尾喵","优雅猫","勾魂眼","大嘴娃","可可多拉","可多拉","波士可多拉","玛沙那","恰雷姆","落雷兽","雷电兽","正电拍拍","負电拍拍","电萤虫","甜甜萤","毒蔷薇","溶食兽","吞食兽","利牙鱼","巨牙鲨","吼吼鲸","吼鲸王","呆火驼","喷火驼","煤炭龟","跳跳猪","噗噗猪","晃晃斑","大颚蚁","超音波幼虫","沙漠蜻蜓","刺球仙人掌","梦歌仙人掌","青绵鸟","七夕青鸟","猫鼬斩","饭匙蛇","月石","太阳岩","泥泥鳅","鲶鱼王","龙虾小兵","铁螯龙虾","天秤偶","念力土偶","触手百合","摇篮百合","太古羽虫","太古盔甲","丑丑鱼","美纳斯","飘浮泡泡","变隐龙","怨影娃娃","诅咒娃娃","夜巡灵","彷徨夜灵","热带龙","风铃铃","阿勃梭鲁","小果然","雪童子","冰鬼护","海豹球","海魔狮","帝牙海狮","珍珠贝","猎斑鱼","樱花鱼","古空棘鱼","爱心鱼","宝贝龙","甲壳龙","暴飞龙","铁哑铃","金属怪","巨金怪","雷吉洛克","雷吉艾斯","雷吉斯奇鲁","拉帝亚斯","拉帝欧斯","盖欧卡","固拉多","烈空坐","基拉祈","代欧奇希斯","草苗龟","树林龟","土台龟","小火焰猴","猛火猴","烈焰猴","波加曼","波皇子","帝王拿波","姆克儿","姆克鸟","姆克鹰","大牙狸","大尾狸","圆法师","音箱蟀","小猫怪","勒克猫","伦琴猫","含羞苞","罗丝雷朵","头盖龙","战槌龙","盾甲龙","护城龙","结草儿","结草贵妇","绅士蛾","三蜜蜂","蜂女王","帕奇利兹","泳圈鼬","浮潜鼬","樱花宝","樱花儿","无壳海兔","海兔兽","双尾怪手","飘飘球","随风球","卷卷耳","长耳兔","梦妖魔","乌鸦头头","魅力喵","东施喵","铃铛响","臭鼬噗","坦克臭鼬","铜镜怪","青铜钟","盆才怪","魔尼尼","小福蛋","聒噪鸟","花岩怪","圆陆鲨","尖牙陆鲨","烈咬陆鲨","小卡比兽","利欧路","路卡利欧","沙河马","河马兽","钳尾蝎","龙王蝎","不良蛙","毒骷蛙","尖牙笼","荧光鱼","霓虹鱼","小球飞鱼","雪笠怪","暴雪王","玛狃拉","自爆磁怪","大舌舔","超甲狂犀","巨蔓藤","电击魔兽","鸭嘴炎兽","波克基斯","远古巨蜓","叶伊布","冰伊布","天蝎王","象牙猪","多边兽乙型","艾路雷朵","大朝北鼻","黑夜魔灵","雪妖女","洛托姆","由克希","艾姆利多","亚克诺姆","帝牙卢卡","帕路奇亚","席多蓝恩","雷吉奇卡斯","骑拉帝纳","克雷色利亚","霏欧纳","玛纳霏","达克莱伊","谢米","阿尔宙斯","比克提尼","藤藤蛇","青藤蛇","君主蛇","暖暖猪","炒炒猪","炎武王","水水獭","双刃丸","大剑鬼","探探鼠","步哨鼠","小约克","哈约克","长毛狗","扒手猫","酷豹","花椰猴","花椰猿","爆香猴","爆香猿","冷水猴","冷水猿","食梦梦","梦梦蚀","豆豆鸽","咕咕鸽","高傲雉鸡","斑斑马","雷电斑马","石丸子","地幔岩","庞岩怪","滚滚蝙蝠","心蝙蝠","螺钉地鼠","龙头地鼠","差不多娃娃","搬运小匠","铁骨土人","修建老匠","圆蝌蚪","蓝蟾蜍","蟾蜍王","投摔鬼","打击鬼","虫宝包","宝包茧","保姆虫","百足蜈蚣","车轮球","蜈蚣王","木棉球","风妖精","百合根娃娃","裙儿小姐","野蛮鲈鱼","黑眼鳄","混混鳄","流氓鳄","火红不倒翁","达摩狒狒","沙铃仙人掌","石居蟹","岩殿居蟹","滑滑小子","头巾混混","象征鸟","哭哭面具","迭失棺","原盖海龟","肋骨海龟","始祖小鸟","始祖大鸟","破破袋","灰尘山","索罗亚","索罗亚克","泡沫栗鼠","奇诺栗鼠","哥德宝宝","哥德小童","哥德小姐","单卵细胞球","双卵细胞球","人造细胞卵","鸭宝宝","舞天鹅","迷你冰","多多冰","双倍多多冰","四季鹿","萌芽鹿","电飞鼠","盖盖虫","骑士蜗牛","哎呀球菇","败露球菇","轻飘飘","胖嘟嘟","保姆曼波","电电虫","电蜘蛛","种子铁球","坚果哑铃","齿轮儿","齿轮组","齿轮怪","麻麻小鱼","麻麻鳗","麻麻鳗鱼王","小灰怪","大宇怪","烛光灵","灯火幽灵","水晶灯火灵","牙牙","斧牙龙","双斧战龙","喷嚏熊","冻原熊","几何雪花","小嘴蜗","敏捷虫","泥巴鱼","功夫鼬","师父鼬","赤面龙","泥偶小人","泥偶巨人","驹刀小兵","劈斩司令","爆炸头水牛","毛头小鹰","勇士雄鹰","秃鹰丫头","秃鹰娜","熔蚁兽","铁蚁","单首龙","双首暴龙","三首恶龙","燃烧虫","火神蛾","勾帕路翁","代拉基翁","毕力吉翁","龙卷云","雷电云","莱希拉姆","捷克罗姆","土地云","酋雷姆","凯路迪欧","美洛耶塔","盖诺赛克特","哈力栗","胖胖哈力","布里卡隆","火狐狸","长尾火狐","妖火红狐","呱呱泡蛙","呱头蛙","甲贺忍蛙","掘掘兔","掘地兔","小箭雀","火箭雀","烈箭鹰","粉蝶虫","粉蝶蛹","彩粉蝶","小狮狮","火炎狮","花蓓蓓","花叶蒂","花洁夫人","坐骑小羊","坐骑山羊","顽皮熊猫","霸道熊猫","多丽米亚","妙喵","超能妙喵","独剑鞘","双剑鞘","坚盾剑怪","粉香香","芳香精","绵绵泡芙","胖甜妮","好啦鱿","乌贼王","龟脚脚","龟足巨铠","垃垃藻","毒藻龙","铁臂枪虾","钢炮臂虾","伞电蜥","光电伞蜥","宝宝暴龙","怪颚龙","冰雪龙","冰雪巨龙","仙子伊布","摔角鹰人","咚咚鼠","小碎钻","黏黏宝","黏美儿","黏美龙","钥圈儿","小木灵","朽木妖","南瓜精","南瓜怪人","冰宝","冰岩怪","嗡蝠","音波龙","哲尔尼亚斯","伊裴尔塔尔","基格尔德","蒂安希","胡帕","波尔凯尼恩"]);
  const GHOST_SPECIES_IDS = Object.freeze([92,93,94,200,292,302,353,354,355,356,425,426,429,442,477,478,479,487,562,563,592,593,607,608,609,622,623,679,680,681,708,709,710,711,720]);
  const KALOS_FIRE_WATER_IDS = Object.freeze([653,654,655,656,657,658,662,663,667,668,688,689,690,692,693,721]);
  const LEVEL_EVOS = Object.freeze({"2":[1,16],"3":[2,32],"5":[4,16],"6":[5,36],"8":[7,16],"9":[8,36],"11":[10,7],"12":[11,10],"14":[13,7],"15":[14,10],"17":[16,18],"18":[17,36],"20":[19,20],"22":[21,20],"24":[23,22],"28":[27,22],"30":[29,16],"33":[32,16],"42":[41,22],"44":[43,21],"47":[46,24],"49":[48,31],"51":[50,26],"53":[52,28],"55":[54,33],"57":[56,28],"61":[60,25],"64":[63,16],"67":[66,28],"70":[69,21],"73":[72,30],"75":[74,25],"78":[77,40],"80":[79,37],"82":[81,30],"85":[84,31],"87":[86,34],"89":[88,38],"93":[92,25],"97":[96,26],"99":[98,28],"101":[100,30],"105":[104,28],"106":[236,20],"107":[236,20],"110":[109,35],"112":[111,42],"117":[116,32],"119":[118,33],"122":[439,18],"124":[238,30],"125":[239,30],"126":[240,30],"130":[129,20],"139":[138,40],"141":[140,40],"148":[147,30],"149":[148,55],"153":[152,16],"154":[153,32],"156":[155,14],"157":[156,36],"159":[158,18],"160":[159,30],"162":[161,15],"164":[163,20],"166":[165,18],"168":[167,22],"171":[170,27],"178":[177,25],"180":[179,15],"181":[180,30],"184":[183,18],"185":[438,17],"188":[187,18],"189":[188,27],"195":[194,20],"202":[360,15],"205":[204,31],"210":[209,23],"217":[216,30],"219":[218,38],"221":[220,33],"224":[223,25],"226":[458,1],"229":[228,24],"232":[231,25],"237":[236,20],"247":[246,30],"248":[247,55],"253":[252,16],"254":[253,36],"256":[255,16],"257":[256,36],"259":[258,16],"260":[259,36],"262":[261,18],"264":[263,20],"266":[265,7],"267":[266,10],"268":[265,7],"269":[268,10],"271":[270,14],"274":[273,14],"277":[276,22],"279":[278,25],"281":[280,20],"282":[281,30],"284":[283,22],"286":[285,23],"288":[287,18],"289":[288,36],"291":[290,20],"294":[293,20],"295":[294,40],"297":[296,24],"305":[304,32],"306":[305,42],"308":[307,37],"310":[309,26],"317":[316,26],"319":[318,30],"321":[320,40],"323":[322,33],"326":[325,32],"329":[328,35],"330":[329,45],"332":[331,32],"334":[333,35],"340":[339,30],"342":[341,30],"344":[343,36],"346":[345,40],"348":[347,40],"354":[353,37],"356":[355,37],"362":[361,42],"364":[363,32],"365":[364,44],"372":[371,30],"373":[372,50],"375":[374,20],"376":[375,45],"388":[387,18],"389":[388,32],"391":[390,14],"392":[391,36],"394":[393,16],"395":[394,36],"397":[396,14],"398":[397,34],"400":[399,15],"402":[401,10],"404":[403,15],"405":[404,30],"409":[408,30],"411":[410,30],"413":[412,20],"414":[412,20],"416":[415,21],"419":[418,26],"421":[420,25],"423":[422,30],"424":[190,32],"426":[425,28],"432":[431,38],"435":[434,34],"437":[436,33],"444":[443,24],"445":[444,48],"450":[449,34],"452":[451,40],"454":[453,37],"457":[456,31],"460":[459,40],"463":[108,33],"465":[114,33],"469":[193,33],"473":[221,40],"496":[495,17],"497":[496,36],"499":[498,17],"500":[499,36],"502":[501,17],"503":[502,36],"505":[504,20],"507":[506,16],"508":[507,32],"510":[509,20],"520":[519,21],"521":[520,32],"523":[522,27],"525":[524,25],"530":[529,31],"533":[532,25],"536":[535,25],"537":[536,36],"541":[540,20],"544":[543,22],"545":[544,30],"552":[551,29],"553":[552,40],"555":[554,35],"558":[557,34],"560":[559,39],"563":[562,34],"565":[564,37],"567":[566,37],"569":[568,36],"571":[570,30],"575":[574,32],"576":[575,41],"578":[577,32],"579":[578,41],"581":[580,35],"583":[582,35],"584":[583,47],"586":[585,34],"589":[588,1],"591":[590,39],"593":[592,40],"596":[595,36],"598":[597,40],"600":[599,38],"601":[600,49],"603":[602,39],"606":[605,42],"608":[607,41],"611":[610,38],"612":[611,48],"614":[613,37],"617":[616,1],"620":[619,50],"623":[622,43],"625":[624,52],"628":[627,54],"630":[629,54],"634":[633,50],"635":[634,64],"637":[636,59],"651":[650,16],"652":[651,36],"654":[653,16],"655":[654,36],"657":[656,16],"658":[657,36],"660":[659,20],"662":[661,17],"663":[662,35],"665":[664,9],"666":[665,12],"668":[667,35],"670":[669,19],"673":[672,32],"675":[674,32],"678":[677,25],"680":[679,35],"687":[686,30],"689":[688,39],"691":[690,48],"693":[692,37],"697":[696,39],"699":[698,39],"705":[704,40],"706":[705,50],"713":[712,37],"715":[714,48]});
  const ITEM_EVOS = Object.freeze({"25":[172,"soothe-bell","安抚之铃"],"26":[25,"thunder-stone","雷之石"],"31":[30,"moon-stone","月之石"],"34":[33,"moon-stone","月之石"],"35":[173,"soothe-bell","安抚之铃"],"36":[35,"moon-stone","月之石"],"38":[37,"fire-stone","火之石"],"39":[174,"soothe-bell","安抚之铃"],"40":[39,"moon-stone","月之石"],"45":[44,"leaf-stone","叶之石"],"59":[58,"fire-stone","火之石"],"62":[61,"water-stone","水之石"],"65":[64,"link-cable","连接线"],"68":[67,"link-cable","连接线"],"71":[70,"leaf-stone","叶之石"],"76":[75,"link-cable","连接线"],"91":[90,"water-stone","水之石"],"94":[93,"link-cable","连接线"],"103":[102,"leaf-stone","叶之石"],"113":[440,"oval-stone","浑圆之石"],"121":[120,"water-stone","水之石"],"134":[133,"water-stone","水之石"],"135":[133,"thunder-stone","雷之石"],"136":[133,"fire-stone","火之石"],"143":[446,"soothe-bell","安抚之铃"],"169":[42,"soothe-bell","安抚之铃"],"176":[175,"soothe-bell","安抚之铃"],"182":[44,"sun-stone","日之石"],"183":[298,"soothe-bell","安抚之铃"],"186":[61,"kings-rock","王者之证"],"192":[191,"sun-stone","日之石"],"196":[133,"soothe-bell","安抚之铃"],"197":[133,"soothe-bell","安抚之铃"],"199":[79,"kings-rock","王者之证"],"208":[95,"metal-coat","金属膜"],"212":[123,"metal-coat","金属膜"],"230":[117,"dragon-scale","龙之鳞片"],"233":[137,"up-grade","升级数据"],"242":[113,"soothe-bell","安抚之铃"],"272":[271,"water-stone","水之石"],"275":[274,"leaf-stone","叶之石"],"292":[290,"shed-shell","美丽空壳"],"301":[300,"moon-stone","月之石"],"315":[406,"soothe-bell","安抚之铃"],"350":[349,"prism-scale","美丽鳞片"],"358":[433,"soothe-bell","安抚之铃"],"367":[366,"deep-sea-tooth","深海之牙"],"368":[366,"deep-sea-scale","深海鳞片"],"407":[315,"shiny-stone","光之石"],"428":[427,"soothe-bell","安抚之铃"],"429":[200,"dusk-stone","暗之石"],"430":[198,"dusk-stone","暗之石"],"448":[447,"soothe-bell","安抚之铃"],"461":[215,"razor-claw","锐利之爪"],"462":[82,"thunder-stone","雷之石"],"464":[112,"protector","护具"],"466":[125,"electirizer","电力增幅器"],"467":[126,"magmarizer","熔岩增幅器"],"468":[176,"shiny-stone","光之石"],"470":[133,"leaf-stone","叶之石"],"471":[133,"ice-stone","冰之石"],"472":[207,"razor-fang","锐利之牙"],"475":[281,"dawn-stone","觉醒之石"],"476":[299,"thunder-stone","雷之石"],"477":[356,"reaper-cloth","灵界之布"],"478":[361,"dawn-stone","觉醒之石"],"512":[511,"leaf-stone","叶之石"],"514":[513,"fire-stone","火之石"],"516":[515,"water-stone","水之石"],"518":[517,"moon-stone","月之石"],"526":[525,"link-cable","连接线"],"528":[527,"soothe-bell","安抚之铃"],"534":[533,"link-cable","连接线"],"542":[541,"soothe-bell","安抚之铃"],"547":[546,"sun-stone","日之石"],"549":[548,"sun-stone","日之石"],"573":[572,"shiny-stone","光之石"],"604":[603,"thunder-stone","雷之石"],"609":[608,"dusk-stone","暗之石"],"671":[670,"shiny-stone","光之石"],"681":[680,"dusk-stone","暗之石"],"683":[682,"sachet","香袋"],"685":[684,"whipped-dream","泡沫奶油"],"695":[694,"sun-stone","日之石"],"700":[133,"shiny-stone","光之石"],"709":[708,"link-cable","连接线"],"711":[710,"link-cable","连接线"]});
  const SPECIES_ROUTES = Object.freeze({"1":["关都","常青森林","base"],"2":["卡洛斯","朋友狩猎","rain"],"4":["关都","3号道路","night"],"5":["卡洛斯","朋友狩猎","night"],"6":["关都","宝可梦屋","base"],"7":["关都","1号道路","rain"],"8":["卡洛斯","朋友狩猎","base"],"9":["关都","19-20号道路","rain"],"10":["关都","常青森林","base"],"11":["关都","常青森林","base"],"12":["城都","自然公园","base"],"13":["关都","常青森林","base"],"14":["关都","常青森林","base"],"15":["城都","自然公园","base"],"16":["关都","1号道路","base"],"17":["关都","21号道路","base"],"19":["关都","1号道路","night"],"20":["关都","自行车道","night"],"21":["关都","3号道路","base"],"22":["合众","15号道路","base"],"23":["城都","33号道路","base"],"24":["关都","23号道路","night"],"25":["关都","常青森林","night"],"26":["关都","Centrale","base"],"27":["丰缘","幻影之塔","base"],"28":["关都","23号道路","night"],"29":["城都","36号道路","storm"],"30":["关都","狩猎地带","base"],"32":["城都","36号道路","storm"],"33":["关都","狩猎地带","base"],"35":["关都","互动广场","night"],"37":["丰缘","送神山山顶","base"],"38":["卡洛斯","朋友狩猎","night"],"39":["关都","3号道路","night"],"41":["丰缘","觉醒祠堂","base"],"42":["城都","冰之小径","base"],"43":["关都","5号道路","night"],"44":["关都","14-15号道路","night"],"46":["城都","自然公园","night"],"47":["关都","狩猎地带","base"],"48":["关都","常青森林","night"],"49":["关都","14-15号道路","night"],"50":["关都","地鼠洞穴","base"],"51":["神奥","228号道路","sand"],"52":["关都","5号道路","night"],"53":["关都","地下室","base"],"54":["卡洛斯","22号道路","storm"],"55":["神奥","送行之泉","rain"],"56":["城都","42号道路","night"],"58":["关都","宝可梦屋","base"],"60":["卡洛斯","香薰市","day"],"61":["卡洛斯","香薰市","day"],"62":["卡洛斯","冠军之路","night"],"63":["关都","金球大桥","night"],"64":["神奥","冠军之路","base"],"66":["神奥","207号道路","storm"],"67":["神奥","积雪的天冠山","base"],"69":["卡洛斯","14号道路","base"],"70":["城都","44号道路","base"],"72":["丰缘","Épave","base"],"73":["神奥","223号水路","night"],"74":["神奥","遗迹迷隧道","base"],"75":["神奥","钢铁岛","base"],"77":["神奥","206号道路","sun"],"78":["合众","12号道路","night"],"79":["城都","呆呆兽之井","base"],"80":["关都","23号道路","rain"],"81":["丰缘","新紫堇","base"],"82":["神奥","冠军之路","base"],"83":["城都","39号道路","base"],"84":["城都","27号道路","base"],"85":["城都","26号道路","base"],"86":["关都","双子岛","base"],"87":["卡洛斯","朋友狩猎","night"],"88":["关都","Doublonville","rain"],"89":["关都","宝可梦屋","base"],"90":["关都","19-20号道路","rain"],"91":["卡洛斯","朋友狩猎","night"],"92":["神奥","森之洋馆","base"],"93":["关都","宝可梦塔","base"],"95":["关都","白银山","base"],"96":["关都","11号道路","night"],"98":["城都","漩涡列岛","base"],"99":["城都","漩涡列岛","base"],"100":["关都","Centrale","base"],"101":["城都","火箭队基地","base"],"102":["城都","38号道路","base"],"104":["关都","宝可梦塔","base"],"105":["合众","15号道路","base"],"108":["神奥","215号道路","night"],"109":["城都","烧焦塔","base"],"110":["神奥","227号道路","base"],"111":["丰缘","狩猎地带","night"],"112":["神奥","227号道路","base"],"113":["神奥","210号道路（南）","storm"],"114":["城都","44号道路","night"],"115":["合众","15号道路","base"],"116":["丰缘","132-134号道路","rain"],"117":["城都","漩涡列岛","base"],"118":["卡洛斯","巴尔法姆香殿","sun"],"119":["卡洛斯","巴尔法姆香殿","rain"],"120":["关都","19-20号道路","night"],"121":["卡洛斯","8号道路","storm"],"122":["神奥","218号道路","night"],"123":["城都","自然公园","night"],"124":["卡洛斯","冰结洞窟","base"],"125":["神奥","222号道路","night"],"126":["城都","烧焦塔","base"],"127":["城都","自然公园","night"],"128":["城都","39号道路","base"],"129":["城都","龙之洞","base"],"130":["城都","愤怒之湖","storm"],"131":["卡洛斯","朋友狩猎","night"],"132":["关都","14-15号道路","base"],"133":["卡洛斯","10号道路","night"],"147":["关都","狩猎地带","storm"],"148":["城都","龙之洞","base"],"152":["城都","桐树林","base"],"154":["关都","22号道路","base"],"155":["城都","29号道路","night"],"158":["城都","30-31号道路","rain"],"161":["城都","29号道路","base"],"162":["城都","43号道路","base"],"163":["城都","29号道路","night"],"164":["城都","44号道路","night"],"165":["卡洛斯","4号道路","base"],"167":["城都","30-31号道路","night"],"168":["卡洛斯","终结洞窟","base"],"170":["丰缘","海底","base"],"171":["城都","40-41号道路","storm"],"172":["卡洛斯","2号道路","storm"],"177":["关都","阿露福遗迹","base"],"178":["卡洛斯","朋友狩猎","night"],"179":["城都","32号道路","storm"],"180":["城都","43号道路","storm"],"182":["关都","22号道路","base"],"183":["丰缘","120号道路","rain"],"184":["神奥","冠军之路","base"],"185":["神奥","214号道路","base"],"186":["卡洛斯","19号道路","rain"],"187":["城都","33号道路","base"],"190":["城都","33号道路","base"],"191":["合众","12号道路","night"],"193":["卡洛斯","10号道路","base"],"194":["神奥","大湿地","rain"],"195":["关都","白银山","base"],"198":["卡洛斯","16号道路","day"],"200":["神奥","森之洋馆","night"],"201":["关都","阿露福遗迹","base"],"202":["卡洛斯","镜穴","base"],"203":["城都","43号道路","base"],"204":["城都","愤怒之湖","base"],"205":["卡洛斯","朋友狩猎","night"],"206":["城都","30-31号道路","night"],"207":["卡洛斯","19号道路","snow"],"208":["神奥","钢铁岛","base"],"209":["城都","38号道路","base"],"211":["卡洛斯","古香镇","night"],"213":["合众","14号道路","day"],"214":["丰缘","狩猎地带","sun"],"215":["关都","Sommet","snow"],"216":["关都","28号道路","snow"],"217":["关都","28号道路","night"],"218":["卡洛斯","13号道路","sun"],"219":["神奥","严酷山","base"],"220":["城都","冰之小径","base"],"221":["合众","巨人洞窟","day"],"222":["城都","34号道路","storm"],"223":["卡洛斯","Yantreizh","sun"],"224":["卡洛斯","Yantreizh","base"],"225":["卡洛斯","17号道路","blizzard"],"226":["城都","40-41号道路","rain"],"227":["丰缘","113号道路","base"],"228":["神奥","立志湖畔","night"],"231":["关都","28号道路","snow"],"232":["城都","冠军之路","base"],"234":["城都","37号道路","storm"],"235":["关都","阿露福遗迹","base"],"241":["城都","39号道路","base"],"246":["关都","白银山","base"],"247":["合众","15号道路","base"],"252":["丰缘","101号道路","base"],"254":["丰缘","120号道路","base"],"255":["丰缘","102-103号道路","night"],"257":["丰缘","冠军之路","base"],"258":["丰缘","104号道路","rain"],"260":["丰缘","127号道路","rain"],"261":["丰缘","101号道路","night"],"262":["卡洛斯","15号道路","night"],"263":["丰缘","101号道路","night"],"265":["神奥","百代森林","base"],"266":["神奥","百代森林","base"],"267":["神奥","花苑花田","base"],"268":["神奥","百代森林","base"],"269":["神奥","花苑花田","night"],"270":["卡洛斯","Mozheim","sun"],"271":["卡洛斯","Mozheim","sun"],"273":["丰缘","114号道路","sun"],"274":["卡洛斯","朋友狩猎","night"],"276":["丰缘","116号道路","base"],"277":["合众","13号道路","base"],"278":["合众","涟漪湾","base"],"279":["神奥","223号水路","base"],"280":["卡洛斯","4号道路","night"],"281":["神奥","212号道路（北）","night"],"283":["卡洛斯","3号道路","storm"],"284":["卡洛斯","3号道路","sun"],"285":["丰缘","橙华森林","night"],"286":["卡洛斯","朋友狩猎","night"],"287":["丰缘","橙华森林","night"],"290":["丰缘","116号道路","night"],"293":["丰缘","卡绿隧道","base"],"294":["卡洛斯","朋友狩猎","sun"],"296":["丰缘","石之洞窟","base"],"297":["卡洛斯","11号道路","base"],"299":["卡洛斯","10号道路","night"],"300":["卡洛斯","4号道路","night"],"302":["丰缘","觉醒祠堂","base"],"303":["丰缘","觉醒祠堂","base"],"304":["丰缘","石之洞窟","base"],"305":["卡洛斯","终结洞窟","base"],"307":["丰缘","送神山山顶","base"],"308":["神奥","积雪的天冠山","fog"],"309":["丰缘","118号道路","storm"],"310":["卡洛斯","朋友狩猎","night"],"311":["丰缘","110号道路","storm"],"312":["丰缘","110号道路","storm"],"313":["卡洛斯","7号道路","base"],"314":["卡洛斯","7号道路","base"],"315":["神奥","自豪的后院","night"],"316":["卡洛斯","5号道路","night"],"317":["卡洛斯","朋友狩猎","base"],"318":["丰缘","118号道路","rain"],"319":["卡洛斯","22号道路","rain"],"320":["丰缘","129-131号道路","rain"],"322":["丰缘","112号道路","sun"],"323":["神奥","227号道路","ash"],"324":["丰缘","熔岩队基地","base"],"325":["丰缘","凹凸山道","base"],"326":["卡洛斯","朋友狩猎","night"],"327":["丰缘","113号道路","ash"],"328":["丰缘","幻影之塔","sand"],"331":["丰缘","111号道路沙漠","sun"],"332":["神奥","228号道路","night"],"333":["神奥","210号道路（北）","base"],"334":["合众","14号道路","day"],"335":["卡洛斯","8号道路","base"],"336":["卡洛斯","8号道路","base"],"337":["丰缘","流星瀑布","night"],"338":["丰缘","流星瀑布","day"],"339":["丰缘","流星瀑布","rain"],"340":["卡洛斯","14号道路","rain"],"341":["丰缘","109号道路","night"],"342":["卡洛斯","巴尔法姆香殿","night"],"343":["丰缘","111号道路沙漠","night"],"352":["丰缘","119号道路","base"],"353":["丰缘","送神山","base"],"354":["神奥","226号水路","night"],"355":["丰缘","送神山","base"],"356":["卡洛斯","朋友狩猎","night"],"357":["丰缘","119号道路","sun"],"358":["神奥","积雪的天冠山","base"],"359":["丰缘","120号道路","storm"],"361":["丰缘","冰之间","base"],"363":["丰缘","冰之间","base"],"366":["丰缘","海底","base"],"367":["卡洛斯","12号道路","rain"],"368":["卡洛斯","12号道路","rain"],"369":["卡洛斯","古香镇","base"],"370":["卡洛斯","Yantreizh","sun"],"371":["丰缘","流星瀑布","night"],"372":["卡洛斯","朋友狩猎","night"],"374":["卡洛斯","朋友狩猎","rain"],"375":["合众","巨人洞窟","day"],"387":["神奥","201号道路","base"],"389":["神奥","221号道路","sun"],"390":["神奥","201号道路","night"],"392":["神奥","222号道路","night"],"393":["神奥","心齐湖","rain"],"395":["神奥","223号水路","rain"],"396":["神奥","201号道路","base"],"397":["神奥","210号道路（南）","storm"],"399":["神奥","201号道路","night"],"400":["神奥","立志湖畔","rain"],"401":["神奥","201号道路","night"],"402":["神奥","自豪的后院","night"],"403":["神奥","202号道路","storm"],"404":["神奥","222号道路","storm"],"412":["卡洛斯","7号道路","base"],"415":["卡洛斯","4号道路","sun"],"417":["神奥","山谷发电厂","storm"],"418":["神奥","213号道路","night"],"419":["神奥","218号道路","night"],"421":["合众","12号道路","night"],"422":["神奥","205号道路（南）","base"],"423":["神奥","222号道路","rain"],"425":["神奥","山谷发电厂","storm"],"426":["合众","13号道路","base"],"427":["关都","互动广场","base"],"431":["神奥","222号道路","base"],"434":["神奥","206号道路","night"],"435":["神奥","225号道路","night"],"436":["神奥","随意遗迹","base"],"437":["神奥","天冠山","base"],"441":["神奥","213号道路","sun"],"442":["卡洛斯","朋友狩猎","night"],"443":["卡洛斯","13号道路","sand"],"444":["卡洛斯","朋友狩猎","night"],"449":["卡洛斯","9号道路","sand"],"450":["神奥","228号道路","sand"],"451":["卡洛斯","14号道路","night"],"452":["卡洛斯","19号道路","night"],"453":["神奥","大湿地","rain"],"454":["神奥","大湿地","base"],"455":["神奥","大湿地","base"],"456":["神奥","218号道路","rain"],"457":["神奥","219号道路","night"],"458":["合众","涟漪湾","base"],"459":["神奥","216号道路","snow"],"460":["神奥","积雪的天冠山","snow"],"478":["神奥","睿智湖","blizzard"],"479":["神奥","213号道路","storm"],"495":["合众","矢车森林","day"],"497":["合众","冠军之路","day"],"498":["合众","荒野名胜区","sun"],"500":["合众","冠军之路","day"],"501":["合众","3号道路","rain"],"503":["合众","冠军之路","day"],"504":["合众","梦的遗址","fog"],"505":["合众","7号道路","snow"],"506":["合众","2号道路","base"],"507":["合众","冷冻仓库","base"],"509":["合众","梦的遗址","fog"],"510":["合众","5号道路","day"],"511":["卡洛斯","白檀森林","night"],"513":["卡洛斯","白檀森林","sun"],"515":["卡洛斯","白檀森林","rain"],"517":["合众","梦的遗址","spring"],"519":["合众","3号道路","day"],"520":["合众","7号道路","snow"],"522":["合众","3号道路","summer"],"523":["合众","7号道路","summer"],"524":["卡洛斯","镜穴","base"],"525":["合众","吹寄洞穴","base"],"527":["卡洛斯","闪耀洞窟","base"],"529":["卡洛斯","朋友狩猎","rain"],"530":["卡洛斯","朋友狩猎","rain"],"531":["卡洛斯","6号道路","base"],"532":["合众","冷冻仓库","base"],"533":["合众","罗斯山","base"],"535":["合众","矢车森林","night"],"536":["合众","雪花湿地","rain"],"538":["合众","15号道路","base"],"539":["合众","15号道路","base"],"540":["合众","矢车森林","spring"],"541":["合众","迷幻森林","day"],"543":["卡洛斯","6号道路","base"],"544":["合众","矢车森林","spring"],"546":["合众","迷幻森林","night"],"548":["合众","迷幻森林","day"],"550":["合众","1号道路","day"],"551":["卡洛斯","9号道路","sand"],"552":["合众","古代城","base"],"554":["合众","荒野名胜区","base"],"555":["合众","荒野名胜区","sand"],"556":["卡洛斯","朋友狩猎","base"],"557":["卡洛斯","古香镇","sun"],"559":["卡洛斯","5号道路","night"],"561":["合众","荒野名胜区","summer"],"562":["合众","古代城","base"],"563":["合众","古代城","base"],"568":["卡洛斯","荒废酒店","rain"],"569":["卡洛斯","宝可梦村","base"],"570":["卡洛斯","宝可梦村","night"],"571":["卡洛斯","宝可梦村","night"],"572":["合众","5号道路","day"],"574":["合众","5号道路","night"],"575":["合众","9号道路","night"],"577":["合众","5号道路","day"],"578":["合众","9号道路","day"],"580":["卡洛斯","7号道路","rain"],"581":["卡洛斯","朋友狩猎","sun"],"582":["卡洛斯","冰结洞窟","base"],"583":["合众","龙螺旋之塔","day"],"585":["合众","7号道路","spring"],"586":["合众","龙螺旋之塔","spring"],"587":["卡洛斯","10号道路","storm"],"588":["合众","6号道路","day"],"590":["卡洛斯","20号道路","rain"],"591":["合众","10号道路","autumn"],"592":["合众","4号道路","sun"],"594":["卡洛斯","蔚蓝湾","storm"],"595":["合众","电气石洞穴","base"],"596":["卡洛斯","朋友狩猎","sun"],"597":["合众","电气石洞穴","base"],"599":["合众","电气石洞穴","base"],"600":["卡洛斯","朋友狩猎","night"],"602":["合众","电气石洞穴","base"],"605":["合众","天堂之塔","base"],"606":["合众","14号道路","day"],"607":["合众","天堂之塔","base"],"608":["卡洛斯","朋友狩猎","sun"],"610":["卡洛斯","串连地洞","base"],"611":["卡洛斯","朋友狩猎","sun"],"613":["合众","7号道路","base"],"614":["合众","龙螺旋之塔","day"],"615":["合众","罗斯山","base"],"616":["合众","雪花湿地","rain"],"618":["合众","8号道路","rain"],"619":["合众","龙螺旋之塔","day"],"620":["合众","14号道路","day"],"621":["合众","龙螺旋之塔","day"],"622":["合众","龙螺旋之塔","day"],"623":["卡洛斯","朋友狩猎","rain"],"624":["合众","9号道路","day"],"625":["合众","11号道路","night"],"626":["合众","10号道路","night"],"627":["合众","冠军之路","day"],"628":["合众","11号道路","day"],"629":["合众","冠军之路","day"],"630":["合众","11号道路","night"],"631":["合众","冠军之路","day"],"632":["卡洛斯","18号道路","storm"],"633":["合众","冠军之路","day"],"634":["卡洛斯","冠军之路","night"],"635":["卡洛斯","冠军之路","night"],"636":["合众","荒野名胜区","sun"],"650":["卡洛斯","2号道路","day"],"651":["卡洛斯","朋友狩猎","sun"],"653":["卡洛斯","白檀森林","sun"],"654":["卡洛斯","朋友狩猎","rain"],"656":["卡洛斯","朋友狩猎","night"],"657":["卡洛斯","朋友狩猎","base"],"659":["卡洛斯","2号道路","night"],"660":["卡洛斯","22号道路","sun"],"661":["卡洛斯","白檀森林","base"],"662":["卡洛斯","朋友狩猎","rain"],"664":["卡洛斯","白檀森林","night"],"665":["卡洛斯","7号道路","base"],"666":["卡洛斯","朋友狩猎","base"],"667":["卡洛斯","22号道路","sun"],"668":["卡洛斯","朋友狩猎","night"],"669":["卡洛斯","4号道路","night"],"670":["卡洛斯","朋友狩猎","rain"],"672":["卡洛斯","5号道路","sun"],"673":["卡洛斯","朋友狩猎","night"],"674":["卡洛斯","5号道路","night"],"676":["卡洛斯","5号道路","night"],"677":["卡洛斯","6号道路","night"],"679":["卡洛斯","6号道路","night"],"682":["卡洛斯","7号道路","base"],"684":["卡洛斯","7号道路","base"],"686":["卡洛斯","蔚蓝湾","night"],"688":["卡洛斯","古香镇","base"],"689":["卡洛斯","朋友狩猎","night"],"690":["卡洛斯","古香镇","storm"],"691":["卡洛斯","古香镇","storm"],"692":["卡洛斯","古香镇","storm"],"693":["卡洛斯","古香镇","storm"],"694":["卡洛斯","9号道路","sun"],"701":["卡洛斯","10号道路","night"],"702":["卡洛斯","11号道路","storm"],"703":["卡洛斯","镜穴","base"],"704":["卡洛斯","14号道路","fog"],"705":["卡洛斯","19号道路","fog"],"708":["卡洛斯","20号道路","fog"],"709":["卡洛斯","20号道路","fog"],"710":["卡洛斯","16号道路","night"],"712":["卡洛斯","冰结洞窟","base"],"714":["卡洛斯","冠军之路","night"]});
  const SPECIES_CAPTURE = Object.freeze([0,45,45,45,45,45,45,45,45,45,255,120,45,255,120,45,255,120,45,255,127,255,90,255,90,190,75,255,90,235,120,45,235,120,45,150,25,190,75,170,50,255,90,255,120,45,190,75,190,75,255,50,255,90,190,75,190,75,190,75,255,120,45,200,100,50,180,90,45,255,120,45,190,60,255,120,45,190,60,190,75,190,60,45,190,45,190,75,190,75,190,60,190,90,45,45,190,75,225,60,190,60,90,45,190,75,45,45,45,190,60,120,60,30,45,45,225,75,225,60,225,60,45,45,45,45,45,45,45,255,45,45,35,45,45,45,45,45,45,45,45,45,45,25,3,3,3,45,45,45,3,45,45,45,45,45,45,45,45,45,45,255,90,255,90,255,90,255,90,90,190,75,190,150,170,190,75,190,75,235,120,45,45,190,75,65,45,255,120,45,45,235,120,75,255,90,45,45,30,70,45,225,45,60,190,75,190,60,25,190,75,45,25,190,45,60,120,60,190,75,225,75,60,190,75,45,25,25,120,45,45,120,60,45,45,45,75,45,45,45,45,45,30,3,3,3,45,45,45,3,3,45,45,45,45,45,45,45,45,45,45,255,127,255,90,255,120,45,120,45,255,120,45,255,120,45,200,45,190,45,235,120,45,200,75,255,90,255,120,45,255,120,45,190,120,45,180,200,150,255,255,60,45,45,180,90,45,180,90,120,45,200,200,150,150,150,225,75,225,60,125,60,255,150,90,255,60,255,255,120,45,190,60,255,45,90,90,45,45,190,75,205,155,255,90,45,45,45,45,255,60,45,200,225,45,190,90,200,45,30,125,190,75,255,120,45,255,60,60,25,225,45,45,45,3,3,3,3,3,3,3,3,3,3,45,3,3,45,45,45,45,45,45,45,45,45,255,120,45,255,127,255,45,235,120,45,255,75,45,45,45,45,120,45,45,120,45,200,190,75,190,75,190,75,45,125,60,190,60,45,30,190,75,120,225,60,255,90,255,145,130,30,100,45,45,45,50,75,45,140,60,120,45,140,75,200,190,75,25,120,60,45,30,30,30,30,30,30,30,30,45,45,30,50,30,45,60,45,75,45,3,3,3,3,3,3,3,3,3,30,3,3,45,3,3,45,45,45,45,45,45,45,45,45,255,255,255,120,45,255,90,190,75,190,75,190,75,190,75,255,120,45,190,75,255,120,45,190,45,120,60,255,180,90,45,255,120,45,45,45,255,120,45,255,120,45,190,75,190,75,25,180,90,45,120,60,255,190,75,180,90,45,190,90,45,45,45,45,190,60,75,45,255,60,200,100,50,200,100,50,190,45,255,120,45,190,75,200,200,75,190,75,190,60,75,190,75,255,90,130,60,30,190,60,30,255,90,190,90,45,75,60,45,120,60,25,200,75,75,180,45,45,190,90,120,45,45,190,60,190,60,90,90,45,45,45,45,15,3,3,3,3,3,3,3,3,3,3,3,3,45,45,45,45,45,45,45,45,45,255,127,255,120,45,255,120,45,220,65,225,120,45,200,45,220,65,160,190,75,180,90,45,200,140,200,140,190,80,120,45,225,55,225,55,190,75,45,45,45,45,45,100,180,60,45,45,45,75,120,60,120,60,190,55,190,45,45,45,3,3,3,3]);
  const SPECIES_TIERS = Object.freeze({"1":2,"2":2,"3":2,"4":2,"5":2,"6":2,"7":2,"8":2,"9":2,"10":0,"11":1,"12":1,"13":0,"14":1,"15":1,"16":0,"17":1,"18":1,"19":0,"20":1,"21":0,"22":1,"23":0,"24":1,"25":0,"26":1,"27":0,"28":1,"29":0,"30":1,"31":1,"32":0,"33":1,"34":1,"35":0,"36":1,"37":0,"38":1,"39":0,"40":1,"41":0,"42":1,"43":0,"44":1,"45":1,"46":0,"47":1,"48":0,"49":1,"50":0,"51":1,"52":0,"53":1,"54":0,"55":1,"56":0,"57":1,"58":0,"59":1,"60":0,"61":1,"62":1,"63":0,"64":1,"65":2,"66":0,"67":1,"68":1,"69":0,"70":1,"71":1,"72":0,"73":1,"74":0,"75":1,"76":1,"77":0,"78":1,"79":0,"80":1,"81":0,"82":1,"83":0,"84":0,"85":1,"86":0,"87":1,"88":0,"89":1,"90":1,"91":2,"92":0,"93":1,"94":2,"95":0,"96":0,"97":1,"98":0,"99":1,"100":0,"101":1,"102":0,"103":1,"104":0,"105":1,"106":2,"107":2,"108":1,"109":0,"110":1,"111":1,"112":1,"113":2,"114":0,"115":1,"116":0,"117":1,"118":0,"119":1,"120":0,"121":1,"122":1,"123":2,"124":2,"125":2,"126":2,"127":2,"128":1,"129":0,"130":2,"131":2,"132":2,"133":1,"134":2,"135":2,"136":2,"137":2,"138":2,"139":2,"140":2,"141":2,"142":2,"143":2,"144":3,"145":3,"146":3,"147":2,"148":2,"149":2,"150":3,"151":3,"152":2,"153":2,"154":2,"155":2,"156":2,"157":2,"158":2,"159":2,"160":2,"161":0,"162":1,"163":0,"164":1,"165":0,"166":1,"167":0,"168":1,"169":1,"170":0,"171":1,"172":0,"173":0,"174":0,"175":0,"176":2,"177":0,"178":1,"179":0,"180":1,"181":2,"182":1,"183":0,"184":1,"185":1,"186":1,"187":0,"188":1,"189":1,"190":0,"191":0,"192":1,"193":0,"194":0,"195":1,"196":2,"197":2,"198":0,"199":1,"200":0,"201":0,"202":1,"203":0,"204":0,"205":1,"206":2,"207":0,"208":2,"209":0,"210":1,"211":1,"212":2,"213":2,"214":2,"215":0,"216":0,"217":1,"218":0,"219":1,"220":0,"221":1,"222":1,"223":0,"224":1,"225":0,"226":2,"227":1,"228":0,"229":2,"230":1,"231":0,"232":1,"233":2,"234":0,"235":0,"236":1,"237":2,"238":2,"239":2,"240":2,"241":0,"242":2,"243":3,"244":3,"245":3,"246":2,"247":2,"248":2,"249":3,"250":3,"251":3,"252":2,"253":2,"254":2,"255":2,"256":2,"257":2,"258":2,"259":2,"260":2,"261":0,"262":1,"263":0,"264":1,"265":0,"266":1,"267":1,"268":1,"269":1,"270":0,"271":1,"272":1,"273":0,"274":1,"275":1,"276":0,"277":1,"278":0,"279":1,"280":1,"281":1,"282":2,"283":1,"284":1,"285":0,"286":1,"287":1,"288":1,"289":2,"290":0,"291":1,"292":1,"293":0,"294":1,"295":1,"296":0,"297":1,"298":0,"299":0,"300":0,"301":1,"302":1,"303":1,"304":0,"305":1,"306":2,"307":0,"308":1,"309":0,"310":1,"311":1,"312":1,"313":1,"314":1,"315":0,"316":0,"317":1,"318":0,"319":1,"320":0,"321":1,"322":0,"323":1,"324":0,"325":0,"326":1,"327":0,"328":0,"329":1,"330":1,"331":0,"332":1,"333":0,"334":1,"335":0,"336":0,"337":1,"338":1,"339":0,"340":1,"341":0,"342":1,"343":0,"344":1,"345":2,"346":2,"347":2,"348":2,"349":2,"350":2,"351":2,"352":1,"353":0,"354":1,"355":0,"356":1,"357":1,"358":1,"359":1,"360":0,"361":0,"362":1,"363":0,"364":1,"365":1,"366":0,"367":1,"368":1,"369":1,"370":0,"371":2,"372":2,"373":2,"374":2,"375":2,"376":2,"377":3,"378":3,"379":3,"380":3,"381":3,"382":3,"383":3,"384":3,"385":3,"386":3,"387":2,"388":2,"389":2,"390":2,"391":2,"392":2,"393":2,"394":2,"395":2,"396":0,"397":1,"398":1,"399":0,"400":1,"401":0,"402":1,"403":0,"404":1,"405":1,"406":0,"407":1,"408":2,"409":2,"410":2,"411":2,"412":0,"413":1,"414":1,"415":0,"416":1,"417":0,"418":0,"419":1,"420":1,"421":1,"422":0,"423":1,"424":1,"425":0,"426":1,"427":0,"428":1,"429":1,"430":1,"431":0,"432":1,"433":1,"434":0,"435":1,"436":0,"437":1,"438":0,"439":0,"440":0,"441":1,"442":2,"443":2,"444":2,"445":2,"446":1,"447":1,"448":2,"449":0,"450":1,"451":0,"452":1,"453":0,"454":1,"455":1,"456":0,"457":1,"458":2,"459":0,"460":1,"461":1,"462":1,"463":2,"464":1,"465":1,"466":2,"467":2,"468":2,"469":1,"470":2,"471":2,"472":1,"473":1,"474":2,"475":2,"476":1,"477":1,"478":1,"479":2,"480":3,"481":3,"482":3,"483":3,"484":3,"485":3,"486":3,"487":3,"488":3,"489":3,"490":3,"491":3,"492":3,"493":4,"494":3,"495":2,"496":2,"497":2,"498":2,"499":2,"500":2,"501":2,"502":2,"503":2,"504":0,"505":1,"506":0,"507":1,"508":1,"509":0,"510":1,"511":1,"512":2,"513":1,"514":2,"515":1,"516":2,"517":0,"518":1,"519":0,"520":1,"521":1,"522":0,"523":1,"524":0,"525":1,"526":1,"527":0,"528":1,"529":2,"530":2,"531":2,"532":0,"533":1,"534":1,"535":1,"536":1,"537":1,"538":1,"539":1,"540":1,"541":1,"542":1,"543":0,"544":1,"545":1,"546":0,"547":1,"548":0,"549":1,"550":0,"551":0,"552":1,"553":1,"554":0,"555":1,"556":2,"557":0,"558":1,"559":0,"560":1,"561":0,"562":0,"563":1,"564":2,"565":2,"566":2,"567":2,"568":0,"569":1,"570":2,"571":2,"572":0,"573":1,"574":0,"575":1,"576":1,"577":0,"578":1,"579":1,"580":2,"581":2,"582":0,"583":1,"584":1,"585":0,"586":1,"587":2,"588":0,"589":1,"590":0,"591":1,"592":0,"593":1,"594":2,"595":0,"596":1,"597":0,"598":1,"599":0,"600":1,"601":1,"602":1,"603":1,"604":2,"605":0,"606":1,"607":0,"608":1,"609":1,"610":2,"611":2,"612":2,"613":0,"614":1,"615":2,"616":0,"617":1,"618":0,"619":1,"620":2,"621":1,"622":0,"623":1,"624":0,"625":1,"626":2,"627":1,"628":2,"629":1,"630":2,"631":1,"632":0,"633":2,"634":2,"635":2,"636":2,"637":2,"638":3,"639":3,"640":3,"641":3,"642":3,"643":3,"644":3,"645":3,"646":3,"647":3,"648":3,"649":3,"650":2,"651":2,"652":2,"653":2,"654":2,"655":2,"656":2,"657":2,"658":2,"659":0,"660":1,"661":0,"662":1,"663":1,"664":0,"665":1,"666":1,"667":1,"668":2,"669":1,"670":1,"671":2,"672":1,"673":2,"674":0,"675":1,"676":1,"677":0,"678":1,"679":1,"680":1,"681":2,"682":2,"683":2,"684":2,"685":2,"686":1,"687":2,"688":1,"689":2,"690":0,"691":1,"692":1,"693":2,"694":0,"695":1,"696":2,"697":2,"698":2,"699":2,"700":2,"701":2,"702":2,"703":2,"704":2,"705":2,"706":2,"707":2,"708":0,"709":1,"710":1,"711":2,"712":1,"713":2,"714":1,"715":2,"716":3,"717":3,"718":3,"719":3,"720":3,"721":3,"70031":2,"70061":2,"70062":2,"70091":2,"70151":1,"70181":1,"70651":2,"70801":1,"70941":2,"71151":1,"71271":2,"71301":2,"71421":2,"71501":4,"71502":4,"71811":2,"72081":2,"72121":2,"72141":2,"72291":2,"72481":2,"72541":2,"72571":2,"72601":2,"72821":2,"73021":1,"73031":1,"73061":2,"73081":1,"73101":1,"73191":1,"73231":1,"73341":1,"73541":1,"73591":1,"73621":1,"73731":2,"73761":2,"73801":4,"73811":4,"73821":4,"73831":4,"73841":4,"74281":1,"74451":2,"74481":2,"74601":1,"74751":2,"75311":2,"77191":4});

  // Complete v0.6.332 non-Mega alternate form names (cross-checked against src/data.js & viewer/assets/pokemon.js)
  const FORM_NAMES = Object.freeze({
    17201: "刺刺耳皮丘",
    20101: "未知图腾 B",
    20102: "未知图腾 C",
    20103: "未知图腾 D",
    20104: "未知图腾 E",
    20105: "未知图腾 F",
    20106: "未知图腾 G",
    20107: "未知图腾 H",
    20108: "未知图腾 I",
    20109: "未知图腾 J",
    20110: "未知图腾 K",
    20111: "未知图腾 L",
    20112: "未知图腾 M",
    20113: "未知图腾 N",
    20114: "未知图腾 O",
    20115: "未知图腾 P",
    20116: "未知图腾 Q",
    20117: "未知图腾 R",
    20118: "未知图腾 S",
    20119: "未知图腾 T",
    20120: "未知图腾 U",
    20121: "未知图腾 V",
    20122: "未知图腾 W",
    20123: "未知图腾 X",
    20124: "未知图腾 Y",
    20125: "未知图腾 Z",
    20126: "未知图腾 !",
    20127: "未知图腾 ?",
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
    66601: "彩粉蝶 (群岛花纹)",
    66602: "彩粉蝶 (大陆花纹)",
    66603: "彩粉蝶 (高雅花纹)",
    66604: "彩粉蝶 (幻彩花纹)",
    66605: "彩粉蝶 (庭园花纹)",
    66606: "彩粉蝶 (荒野花纹)",
    66607: "彩粉蝶 (冰雪花纹)",
    66608: "彩粉蝶 (热带雨林花纹)",
    66609: "彩粉蝶 (大海花纹)",
    66610: "彩粉蝶 (摩登花纹)",
    66611: "彩粉蝶 (骤雨花纹)",
    66612: "彩粉蝶 (大洋花纹)",
    66613: "彩粉蝶 (球球花纹)",
    66614: "彩粉蝶 (雪国花纹)",
    66615: "彩粉蝶 (大河花纹)",
    66616: "彩粉蝶 (沙尘花纹)",
    66617: "彩粉蝶 (热带草原花纹)",
    66618: "彩粉蝶 (太阳花纹)",
    66619: "彩粉蝶 (雪原花纹)",
    66801: "火炎狮 (雌性的样子)",
    66901: "花蓓蓓 (黄花)",
    66902: "花蓓蓓 (橙花)",
    66903: "花蓓蓓 (蓝花)",
    66904: "花蓓蓓 (白花)",
    67001: "花叶蒂 (黄花)",
    67002: "花叶蒂 (橙花)",
    67003: "花叶蒂 (蓝花)",
    67004: "花叶蒂 (白花)",
    67101: "花洁夫人 (黄花)",
    67102: "花洁夫人 (橙花)",
    67103: "花洁夫人 (蓝花)",
    67104: "花洁夫人 (白花)",
    67601: "多丽米亚 (心形造型)",
    67602: "多丽米亚 (星形造型)",
    67603: "多丽米亚 (菱形造型)",
    67604: "多丽米亚 (淑女造型)",
    67605: "多丽米亚 (贵妇造型)",
    67606: "多丽米亚 (绅士造型)",
    67607: "多丽米亚 (女王造型)",
    67608: "多丽米亚 (歌舞伎造型)",
    67609: "多丽米亚 (国王造型)",
    67801: "超能妙喵 (雌性的样子)",
    68101: "坚盾剑怪 (刀剑形态)",
    71001: "南瓜精 (小尺寸)",
    71002: "南瓜精 (大尺寸)",
    71003: "南瓜精 (特大尺寸)",
    71101: "南瓜怪人 (小尺寸)",
    71102: "南瓜怪人 (大尺寸)",
    71103: "南瓜怪人 (特大尺寸)",
    72001: "解放胡帕",
    90025: "皮卡丘 (特别个体)",
    90125: "圣诞皮卡丘",
    90225: "插画家皮卡丘"
  });

  // =========================================================================
  // Species / Tier / Save / Clock Helpers
  // =========================================================================
  function isUnownFormId(id) {
    const n = Number(id);
    return Number.isInteger(n) && n >= 20101 && n <= 20127;
  }

  function isMegaId(id) {
    return MEGA_ID_SET.has(Number(id));
  }

  function baseSpeciesId(id) {
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0) return 0;
    if (MEGA_ID_SET.has(n)) return Math.floor((n - 70000) / 10);
    if (n >= 90000 && n < 100000) return 25;
    if (isUnownFormId(n)) return 201;
    if (n > 1000) return Math.floor(n / 100);
    return n;
  }

  function speciesName(id) {
    const n = Number(id);
    if (Number.isInteger(n)) {
      if (MEGAS_BY_ID[n]?.name) return MEGAS_BY_ID[n].name;
      if (Object.prototype.hasOwnProperty.call(FORM_NAMES, n)) return FORM_NAMES[n];
      if (n >= 1 && n <= 721 && SPECIES_NAMES[n]) return SPECIES_NAMES[n];
      const base = baseSpeciesId(n);
      if (base >= 1 && base <= 721 && SPECIES_NAMES[base]) return SPECIES_NAMES[base];
    }
    return "#" + n;
  }

  function regionOfSpecies(id) {
    const base = baseSpeciesId(id);
    for (const r of REGIONS) {
      if (base >= r.start && base <= r.end) return r;
    }
    return null;
  }

  // PokeCatch-精简版 src/data.js maps Supreme tier to 5; model-data.js uses 0..4 (4 = 至尊)
  function normalizeTier(tierFromLite) {
    const t = Number(tierFromLite);
    if (!Number.isFinite(t)) return 0;
    if (t === 5) return 4;
    if (t < 0) return 0;
    if (t > 4) return 4;
    return Math.floor(t);
  }

  function isCompatibleBundle(bundleName) {
    if (!bundleName || typeof bundleName !== "string") return false;
    return bundleName.trim() === META.bundle;
  }

  // Unpacks raw JSON string, unpacked save object, or fmt:2 compressed save (GuideModels.unpack compatible)
  function unpackSave(raw) {
    if (raw == null) return null;
    let obj = raw;
    if (typeof obj === "string") {
      try { obj = JSON.parse(obj); } catch (e) { return null; }
      if (typeof obj === "string") {
        try { obj = JSON.parse(obj); } catch (e) { return null; }
      }
    }
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
    if (obj.fmt !== 2 || !obj.mz || !Array.isArray(obj.mz.m)) {
      return obj;
    }
    const { m, r, w, dx, s, o } = obj.mz;
    const regs = Array.isArray(r) ? r : [];
    const wheres = Array.isArray(w) ? w : [];
    const mons = m.map(row => {
      if (!Array.isArray(row)) return row;
      const [uid, id, level, xp, regionIdx, whereIdx, dt, extra] = row;
      const mon = {
        uid,
        id,
        level,
        xp,
        reg: regionIdx != null ? regs[regionIdx] : undefined,
        shiny: false
      };
      if (whereIdx != null && wheres[whereIdx] != null) mon.where = wheres[whereIdx];
      if (Number.isSafeInteger(dt) && typeof uid === "string" && /^[0-9a-z]{8}/.test(uid)) {
        mon.caughtAt = parseInt(uid.slice(0, 8), 36) + dt;
      }
      if (extra && typeof extra === "object") Object.assign(mon, extra);
      return mon;
    });
    const dex = {};
    for (const [id, value] of Object.entries(obj.dex || {})) {
      if (dx === 1 && Array.isArray(value)) {
        const entry = {};
        if (value[0] != null) entry.caught = value[0];
        if (value[1] != null) entry.firstAt = value[1];
        if (Number.isSafeInteger(value[2]) && value[2] >= 0) {
          const mask = value[2];
          const entryRegs = {};
          for (let i = 0; i < regs.length; i++) {
            if (mask & (1 << i)) entryRegs[regs[i]] = 1;
          }
          entry.regs = entryRegs;
        }
        if (value[3] != null) entry.shiny = value[3];
        if (value[4] != null) entry.n = value[4];
        dex[id] = entry;
      } else {
        dex[id] = value;
      }
    }
    const seen = Object.assign({}, obj.seen || {});
    if (Array.isArray(s)) {
      for (const id of s) seen[id] = true;
    }
    for (const id of Object.keys(dex)) seen[id] = true;
    const out = Object.assign({}, obj, { mons, dex, seen });
    if (Array.isArray(o)) {
      out.pcOrder = o.map(i => (Number.isSafeInteger(i) ? mons[i]?.uid : i)).filter(Boolean);
    }
    delete out.fmt;
    delete out.mz;
    return out;
  }

  const isValidNum = (v) => v != null && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v));

  // Parse localStorage["pokecatch.clock"] (epoch ms written every 5s by game) or explicit offset
  function parseClockOffset(rawClock, nowMs) {
    const now = isValidNum(nowMs) ? Number(nowMs) : Date.now();
    if (rawClock == null || rawClock === "") {
      return { offset: 0, gameNow: now, rawTs: null, valid: false };
    }
    let parsed = rawClock;
    if (typeof parsed === "string") {
      const trimmed = parsed.trim();
      if (!trimmed) return { offset: 0, gameNow: now, rawTs: null, valid: false };
      if (trimmed.startsWith("{")) {
        try { parsed = JSON.parse(trimmed); } catch (e) { return { offset: 0, gameNow: now, rawTs: null, valid: false }; }
      } else {
        parsed = Number(trimmed);
      }
    }
    if (typeof parsed === "number" && Number.isFinite(parsed)) {
      if (Math.abs(parsed) > 1e11) {
        const diff = Math.round(parsed - now);
        const offset = Math.abs(diff) < 1000 ? 0 : diff;
        return { offset, gameNow: now + offset, rawTs: Math.round(parsed), valid: true };
      }
      const offset = Math.round(parsed);
      return { offset, gameNow: now + offset, rawTs: null, valid: true };
    }
    if (parsed && typeof parsed === "object") {
      if (isValidNum(parsed.offset)) {
        const offset = Math.round(Number(parsed.offset));
        return { offset, gameNow: now + offset, rawTs: isValidNum(parsed.ts) ? Number(parsed.ts) : null, valid: true };
      }
      const rawObjTs = parsed.clock ?? parsed.now ?? parsed.ts;
      const ts = isValidNum(rawObjTs) ? Number(rawObjTs) : NaN;
      if (Number.isFinite(ts) && ts > 1e11) {
        const diff = Math.round(ts - now);
        const offset = Math.abs(diff) < 1000 ? 0 : diff;
        return { offset, gameNow: now + offset, rawTs: Math.round(ts), valid: true };
      }
    }
    return { offset: 0, gameNow: now, rawTs: null, valid: false };
  }

  const PARIS_FMT = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Paris",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });

  function getLocalTimeInfo(gameNowMs) {
    const ms = isValidNum(gameNowMs) ? Number(gameNowMs) : Date.now();
    const d = new Date(ms);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const hour = d.getHours();
    const minute = d.getMinutes();
    const second = d.getSeconds();
    const rawPhase = hour >= 20 || hour < 8 ? "night" : (hour < 10 ? "morning" : "day");
    const phase = rawPhase === "morning" ? "day" : rawPhase;
    const nextPhaseChangeMin = phase === "night"
      ? (hour >= 20 ? (24 - hour + 8) * 60 - minute : (8 - hour) * 60 - minute)
      : (20 - hour) * 60 - minute;
    return { ms, year, month, day, hour, minute, second, rawPhase, phase, nextPhaseChangeMin };
  }

  function getParisTimeInfo(gameNowMs) {
    const ms = isValidNum(gameNowMs) ? Number(gameNowMs) : Date.now();
    const parts = PARIS_FMT.formatToParts(new Date(ms));
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    const year = Number(map.year);
    const month = Number(map.month);
    const day = Number(map.day);
    let hour = Number(map.hour);
    if (hour === 24) hour = 0;
    const minute = Number(map.minute);
    const second = Number(map.second);
    const weekday = map.weekday || "";
    const isTuesday = weekday === "Tue";
    const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const hourKey = Math.floor(ms / 3600000);
    const rawPhase = hour >= 20 || hour < 8 ? "night" : (hour < 10 ? "morning" : "day");
    const phase = rawPhase === "morning" ? "day" : rawPhase;
    const season = month >= 3 && month <= 5 ? "spring" : month >= 6 && month <= 8 ? "summer" : month >= 9 && month <= 11 ? "autumn" : "winter";
    const msIntoHour = (minute * 60 + second) * 1000 + (ms % 1000 + 1000) % 1000;
    const msUntilNextHour = Math.max(0, 3600000 - msIntoHour);
    const remainingMinInHour = Math.ceil(msUntilNextHour / 60000);
    const remainingMinInDay = Math.max(0, (23 - hour) * 60 + (60 - minute));
    const nextPhaseChangeMin = phase === "night"
      ? (hour >= 20 ? (24 - hour + 8) * 60 - minute : (8 - hour) * 60 - minute)
      : (20 - hour) * 60 - minute;
    return {
      ms,
      year,
      month,
      day,
      hour,
      minute,
      second,
      weekday,
      isTuesday,
      dateKey,
      hourKey,
      rawPhase,
      phase,
      season,
      msUntilNextHour,
      remainingMinInHour,
      remainingMinInDay,
      nextPhaseChangeMin
    };
  }


  // =========================================================================
  // Live v0.6.422 Deterministic Weather, Mega Chapter Raid & 72h Forecast Engine
  // Extracted 1:1 from app.6dc1e3bcd9.js (a.CONFIG.WEATHER, a.CONFIG.MEGA_CHAPTER,
  // a.WEATHER, a.MegaChapters, a.DAYTIME, a.STORY.CHAPTERS, a.SCENES)
  // =========================================================================
  const WEATHER_CONFIG = Object.freeze({
    SLOT_MS: 3600000,
    CHANCE: 0.54,
    MEGA_CHAPTER_EVENT: 0.075,
    CALM_MAP: Object.freeze({ storm: "rain", blizzard: "snow" }),
    CLIMATES: Object.freeze({
      prairie:  Object.freeze({ rain: 2, sun: 2, storm: 0.5 }),
      town:     Object.freeze({ rain: 2, sun: 1 }),
      forest:   Object.freeze({ rain: 3, sun: 1, storm: 0.5 }),
      lake:     Object.freeze({ rain: 3, sun: 1, storm: 1 }),
      pier:     Object.freeze({ rain: 3, sun: 1, storm: 1 }),
      beach:    Object.freeze({ sun: 3, rain: 1, storm: 0.5 }),
      mountain: Object.freeze({ rain: 2, sun: 1, snow: 1, storm: 0.5 })
    }),
    REGION_OFF: Object.freeze({
      kanto: Object.freeze(["sun"]),
      johto: Object.freeze(["sun"])
    }),
    REGION_WEIGHTS: Object.freeze({
      sinnoh: Object.freeze({
        all: Object.freeze({ sun: 0.5 }),
        mountain: Object.freeze({ snow: 2 })
      })
    }),
    TRANSLATE: Object.freeze({
      rain:     Object.freeze(["snow"]),
      storm:    Object.freeze(["rain", "snow"]),
      snow:     Object.freeze(["rain", "blizzard"]),
      sun:      Object.freeze([]),
      sand:     Object.freeze([]),
      ash:      Object.freeze([]),
      fog:      Object.freeze([]),
      blizzard: Object.freeze(["snow", "rain"]),
      breeze:   Object.freeze([]),
      gale:     Object.freeze([]),
      psyche:   Object.freeze([])
    }),
    TYPES: Object.freeze({
      rain:     Object.freeze({ name: "Pluie",            nameZh: "雨天",   icon: "🌧️", daylight: false, encounters: Object.freeze({ water: 1.6, electric: 1.2, fire: 0.6 }), damage: Object.freeze({ water: 1.1, fire: 0.9 }) }),
      storm:    Object.freeze({ name: "Orage",            nameZh: "雷暴",   icon: "⛈️", daylight: false, encounters: Object.freeze({ electric: 1.8, water: 1.4, fire: 0.5 }), damage: Object.freeze({ water: 1.1, electric: 1.1, fire: 0.9 }) }),
      sun:      Object.freeze({ name: "Soleil ardent",    nameZh: "烈日",   icon: "🔆", daylight: true,  encounters: Object.freeze({ fire: 1.6, grass: 1.3, water: 0.7 }), damage: Object.freeze({ fire: 1.1, water: 0.9 }) }),
      sand:     Object.freeze({ name: "Tempête de sable", nameZh: "沙暴",   icon: "🌪️", daylight: false, encounters: Object.freeze({ ground: 1.6, rock: 1.6, steel: 1.4, grass: 0.7 }) }),
      snow:     Object.freeze({ name: "Neige",            nameZh: "降雪",   icon: "❄️", daylight: false, encounters: Object.freeze({ ice: 2, water: 1.2, fire: 0.6, grass: 0.7 }) }),
      ash:      Object.freeze({ name: "Cendres",          nameZh: "火山灰", icon: "🌋", daylight: false, encounters: Object.freeze({ fire: 1.4, ground: 1.2, grass: 0.6, water: 0.7 }) }),
      fog:      Object.freeze({ name: "Brouillard",       nameZh: "浓雾",   icon: "🌫️", daylight: false, encounters: Object.freeze({ ghost: 1.8, psychic: 1.3, flying: 0.6 }), damage: Object.freeze({ ghost: 1.1 }) }),
      blizzard: Object.freeze({ name: "Blizzard",         nameZh: "暴风雪", icon: "🌨️", daylight: false, encounters: Object.freeze({ ice: 2.6, water: 1.1, fire: 0.25, grass: 0.5, bug: 0.5 }), damage: Object.freeze({ ice: 1.1, fire: 0.9 }) }),
      breeze:   Object.freeze({ name: "Vent léger",       nameZh: "微风",   icon: "🍃", daylight: false, encounters: Object.freeze({ flying: 1.5, dragon: 1.2 }) }),
      gale:     Object.freeze({ name: "Bourrasque",       nameZh: "狂风",   icon: "🌬️", daylight: false, encounters: Object.freeze({ flying: 1.8, dragon: 1.2, bug: 0.6 }), damage: Object.freeze({ flying: 1.1 }) }),
      psyche:   Object.freeze({ name: "Champ Psychique",  nameZh: "精神场地", icon: "🔮", daylight: false, encounters: Object.freeze({ psychic: 1.6 }), damage: Object.freeze({ psychic: 1.1 }) })
    })
  });

  const MEGA_CHAPTER_RAIDS = Object.freeze([{"key":"slowbronite","megaId":70801,"reg":"kanto","chapter":4,"at":["Route 12-13"],"when":"rain","shinyOnly":false,"trainer":null},{"key":"gyaradosite","megaId":71301,"reg":"johto","chapter":20,"at":["Lac Colère"],"when":"storm","shinyOnly":false,"trainer":null},{"key":"absolite","megaId":73591,"reg":"hoenn","chapter":37,"at":["Route 120"],"when":"storm","shinyOnly":false,"trainer":null},{"key":"abomasite","megaId":74601,"reg":"sinnoh","chapter":55,"at":["Route 216","Route 217"],"when":"blizzard","shinyOnly":false,"trainer":null},{"key":"pidgeotite","megaId":70181,"reg":"kanto","chapter":0,"at":["Route 1","Route 2"],"when":"gale","shinyOnly":false,"trainer":null},{"key":"manectite","megaId":73101,"reg":"hoenn","chapter":33,"at":["Route 110"],"when":"storm","shinyOnly":false,"trainer":null},{"key":"altarianite","megaId":73341,"reg":"hoenn","chapter":35,"at":["Route 114"],"when":"gale","shinyOnly":false,"trainer":null},{"key":"glalitite","megaId":73621,"reg":"hoenn","chapter":38,"at":["Sommet du Mont Mémoria"],"when":"snow","shinyOnly":false,"trainer":null},{"key":"sharpedonite","megaId":73191,"reg":"hoenn","chapter":39,"at":["Route 124"],"when":"rain","shinyOnly":false,"trainer":null},{"key":"lucarionite","megaId":74481,"reg":"kalos","chapter":89,"at":["Tour Maîtrise"],"when":null,"shinyOnly":true,"trainer":"Cornélia"}].map(r => Object.freeze(Object.assign({}, r, { at: Object.freeze(r.at) }))));
  const MEGA_CHAPTER_BY_KEY = Object.freeze(Object.fromEntries(MEGA_CHAPTER_RAIDS.map(r => [r.key, r])));
  const MEGA_CHAPTER_BY_CHAPTER = Object.freeze(Object.fromEntries(MEGA_CHAPTER_RAIDS.map(r => [r.chapter, r])));

  // Compact weather profiles for all 102 chapters (0..101)
  const CHAPTER_WEATHER_PROFILES = Object.freeze([{"ch":0,"reg":"kanto","name":"Badge Roche","weather":null,"agg":{"rain":7,"storm":1.5},"routes":[{"name":"Route 1","bg":"prairie"},{"name":"Route 2","bg":"prairie"},{"name":"Forêt de Jade","bg":"forest"}]},{"ch":1,"reg":"kanto","name":"Badge Cascade","weather":null,"agg":{"rain":7,"snow":1,"storm":2},"routes":[{"name":"Route 3","bg":"mountain"},{"name":"Mont Sélénite","bg":"cave","indoor":true},{"name":"Route 4","bg":"prairie"},{"name":"Pont Pépite","bg":"lake"}]},{"ch":2,"reg":"kanto","name":"Badge Foudre","weather":null,"agg":{"rain":9,"storm":2.5},"routes":[{"name":"Route 5","bg":"prairie"},{"name":"Route 6","bg":"prairie"},{"name":"Océane","bg":"pier","indoor":true},{"name":"Route 11","bg":"prairie"},{"name":"Grotte Taupiqueur","bg":"cave","indoor":true}]},{"ch":3,"reg":"kanto","name":"Badge Prisme","weather":null,"agg":{"rain":8,"snow":2,"storm":2},"routes":[{"name":"Route 9","bg":"mountain"},{"name":"Route 10","bg":"mountain"},{"name":"Grotte","bg":"cave","indoor":true},{"name":"Route 8","bg":"prairie"},{"name":"Route 7","bg":"prairie"}]},{"ch":4,"reg":"kanto","name":"Badge Âme","weather":null,"agg":{"rain":8,"storm":2},"routes":[{"name":"Tour Pokémon","bg":"cave","indoor":true},{"name":"Route 12-13","bg":"lake"},{"name":"Route 14-15","bg":"prairie"},{"name":"Parc Safari","bg":"forest"}]},{"ch":5,"reg":"kanto","name":"Badge Marais","weather":null,"agg":{"rain":7,"storm":1.5},"routes":[{"name":"Piste Cyclable","bg":"pier"},{"name":"Repaire Rocket","bg":"cave","indoor":true},{"name":"Routes 7-8","bg":"prairie"},{"name":"Sylphe SARL","bg":"town","indoor":true}]},{"ch":6,"reg":"kanto","name":"Badge Volcan","weather":null,"agg":{"rain":6,"storm":2},"routes":[{"name":"Routes 19-20","bg":"pier"},{"name":"Centrale","bg":"cave","indoor":true},{"name":"Îles Écume","bg":"cave","climate":{"rain":3,"storm":1},"indoor":true},{"name":"Manoir Pokémon","bg":"cave","indoor":true}]},{"ch":7,"reg":"kanto","name":"Badge Terre","weather":null,"agg":{"rain":10,"storm":2.5},"routes":[{"name":"Route 21","bg":"pier"},{"name":"Route 1","bg":"prairie"},{"name":"Forêt de Jade","bg":"forest"},{"name":"Route 22","bg":"prairie"}]},{"ch":8,"reg":"kanto","name":"Route Victoire","weather":null,"agg":{"rain":2,"snow":1,"storm":0.5},"routes":[{"name":"Route 23","bg":"mountain"},{"name":"Route Victoire","bg":"cave","indoor":true}]},{"ch":9,"reg":"kanto","name":"Conseil 4 : Olga","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-water","indoor":true}]},{"ch":10,"reg":"kanto","name":"Conseil 4 : Aldo","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-rock","indoor":true}]},{"ch":11,"reg":"kanto","name":"Conseil 4 : Agatha","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-poison","indoor":true}]},{"ch":12,"reg":"kanto","name":"Conseil 4 : Peter","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-psychic","indoor":true}]},{"ch":13,"reg":"kanto","name":"Maître de la Ligue","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-psychic","indoor":true}]},{"ch":14,"reg":"johto","name":"Badge Zéphyr","weather":null,"agg":{"rain":4,"storm":1},"routes":[{"name":"Route 29","bg":"prairie"},{"name":"Routes 30-31","bg":"prairie"},{"name":"Tour Chétiflor","bg":"cave","indoor":true}]},{"ch":15,"reg":"johto","name":"Badge Essaim","weather":null,"agg":{"rain":6,"storm":1.5},"routes":[{"name":"Route 32","bg":"prairie"},{"name":"Ruines d'Alpha","bg":"cave","climate":"prairie"},{"name":"Caves Jumelles","bg":"cave","indoor":true},{"name":"Route 33","bg":"prairie"},{"name":"Puits Ramoloss","bg":"cave","indoor":true}]},{"ch":16,"reg":"johto","name":"Badge Plaine","weather":null,"agg":{"rain":7,"storm":1.5},"routes":[{"name":"Bois aux Chênes","bg":"forest"},{"name":"Route 34","bg":"prairie"},{"name":"Route 35","bg":"prairie"}]},{"ch":17,"reg":"johto","name":"Badge Brume","weather":null,"agg":{"rain":7,"storm":1.5},"routes":[{"name":"Parc Naturel","bg":"forest"},{"name":"Route 36","bg":"prairie"},{"name":"Route 37","bg":"prairie"},{"name":"Tour Cendrée","bg":"cave","indoor":true}]},{"ch":18,"reg":"johto","name":"Badge Choc","weather":null,"agg":{"rain":7,"storm":2},"routes":[{"name":"Route 38","bg":"prairie"},{"name":"Route 39","bg":"prairie"},{"name":"Routes 40-41","bg":"pier"}]},{"ch":19,"reg":"johto","name":"Badge Minéral","weather":null,"agg":{"rain":2,"storm":0.5},"routes":[{"name":"Îles Tourbillon","bg":"cave","indoor":true},{"name":"Route 39","bg":"prairie"},{"name":"Phare d'Oliville","bg":"town","indoor":true}]},{"ch":20,"reg":"johto","name":"Lac Colère","weather":null,"agg":{"rain":7,"snow":1,"storm":2},"routes":[{"name":"Route 42","bg":"mountain"},{"name":"Mont Creuset","bg":"cave","indoor":true},{"name":"Route 43","bg":"prairie"},{"name":"Lac Colère","bg":"lake"}]},{"ch":21,"reg":"johto","name":"Badge Glacier","weather":null,"agg":{"rain":2,"storm":0.5},"routes":[{"name":"Route 43","bg":"prairie"},{"name":"Repaire Rocket","bg":"cave","indoor":true},{"name":"Repaire Rocket B2","bg":"cave","indoor":true}]},{"ch":22,"reg":"johto","name":"Tour Radio","weather":null,"agg":{"rain":2},"routes":[{"name":"Doublonville","bg":"town"},{"name":"Sous-sol","bg":"cave","indoor":true},{"name":"Tour Radio","bg":"town","indoor":true}]},{"ch":23,"reg":"johto","name":"Badge Lever","weather":null,"agg":{"rain":7,"snow":2,"storm":2},"routes":[{"name":"Route 44","bg":"mountain"},{"name":"Route de Glace","bg":"cave","indoor":true},{"name":"Routes 45-46","bg":"mountain"},{"name":"Antre du Dragon","bg":"lake","indoor":true}]},{"ch":24,"reg":"johto","name":"Route Victoire","weather":null,"agg":{"rain":4,"snow":2,"storm":1},"routes":[{"name":"Route 26","bg":"mountain"},{"name":"Route 27","bg":"mountain"},{"name":"Route Victoire","bg":"cave","indoor":true}]},{"ch":25,"reg":"johto","name":"Conseil 4 : Clément","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-psychic","indoor":true}]},{"ch":26,"reg":"johto","name":"Conseil 4 : Koga","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-poison","indoor":true}]},{"ch":27,"reg":"johto","name":"Conseil 4 : Aldo","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-rock","indoor":true}]},{"ch":28,"reg":"johto","name":"Conseil 4 : Marion","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-ghost","indoor":true}]},{"ch":29,"reg":"johto","name":"Maître de la Ligue","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-psychic","indoor":true}]},{"ch":30,"reg":"johto","name":"Mont Argenté","weather":null,"agg":{"rain":4,"storm":1.5,"snow":4},"routes":[{"name":"Route 22","bg":"prairie"},{"name":"Route 28","bg":"mountain"},{"name":"Mont Argenté","bg":"cave","indoor":true},{"name":"Sommet","bg":"mountain","climate":{"snow":3,"storm":0.5}}]},{"ch":31,"reg":"hoenn","name":"Badge Roche (Hoenn)","weather":null,"agg":{"rain":8,"sun":8,"storm":2},"routes":[{"name":"Route 101","bg":"prairie"},{"name":"Routes 102-103","bg":"prairie"},{"name":"Route 104","bg":"beach"},{"name":"Bois Clémenti","bg":"forest"}]},{"ch":32,"reg":"hoenn","name":"Badge Poing","weather":null,"agg":{"rain":5,"sun":3,"storm":1.5},"routes":[{"name":"Route 116","bg":"prairie"},{"name":"Tunnel Mérazon","bg":"cave","indoor":true},{"name":"Routes 105-106","bg":"pier"},{"name":"Grotte Granite","bg":"cave","indoor":true}]},{"ch":33,"reg":"hoenn","name":"Badge Dynamo","weather":null,"agg":{"rain":6,"sun":6,"storm":2},"routes":[{"name":"Routes 107-108","bg":"pier"},{"name":"Épave","bg":"cave","indoor":true},{"name":"Route 109","bg":"beach"},{"name":"Route 110","bg":"prairie"}]},{"ch":34,"reg":"hoenn","name":"Badge Chaleur","weather":null,"agg":{"rain":4,"sun":7,"storm":1.5,"ash":4},"routes":[{"name":"Route 117","bg":"prairie"},{"name":"Route 112","bg":"mountain","climate":{"sun":2,"rain":1,"storm":0.5}},{"name":"Chemin Ardent","bg":"cave","indoor":true},{"name":"Route 113","bg":"mountain","climate":{"ash":4,"sun":1}},{"name":"Sentier Sinuroc","bg":"mountain","climate":{"sun":2,"rain":1,"storm":0.5}}]},{"ch":35,"reg":"hoenn","name":"Mont Chimnée","weather":null,"agg":{"sun":3,"rain":5,"storm":1.5},"routes":[{"name":"Route 114","bg":"mountain","climate":{"sun":1,"rain":2,"storm":0.5}},{"name":"Chutes Météore","bg":"cave","climate":{"rain":3,"storm":0.5}},{"name":"Mont Chimnée","bg":"mountain","climate":{"sun":2,"storm":0.5}}]},{"ch":36,"reg":"hoenn","name":"Badge Balance","weather":null,"agg":{"sand":6,"sun":7,"rain":1,"storm":0.5},"routes":[{"name":"Désert de la Route 111","bg":"mountain","climate":{"sand":3,"sun":2}},{"name":"Tour Mirage","bg":"mountain","climate":{"sand":3,"sun":2}},{"name":"New Lavandia","bg":"cave","indoor":true},{"name":"Tunnel Mérazon","bg":"cave","indoor":true},{"name":"Route 104","bg":"beach"}]},{"ch":37,"reg":"hoenn","name":"Badge Plume","weather":null,"agg":{"rain":15,"sun":5,"storm":4.5},"routes":[{"name":"Route 118","bg":"lake"},{"name":"Route 123","bg":"prairie"},{"name":"Route 119","bg":"forest","climate":{"rain":4,"storm":1.5,"sun":0.5}},{"name":"Institut Météo","bg":"town","indoor":true},{"name":"Route 120","bg":"forest","climate":{"rain":4,"storm":1.5,"sun":0.5}}]},{"ch":38,"reg":"hoenn","name":"Mont Mémoria","weather":null,"agg":{"rain":8,"sun":5,"storm":2,"fog":3,"snow":1},"routes":[{"name":"Route 121","bg":"prairie"},{"name":"Parc Safari","bg":"prairie"},{"name":"Route 122","bg":"pier"},{"name":"Mont Mémoria","bg":"cave","indoor":true},{"name":"Sommet du Mont Mémoria","bg":"mountain","climate":{"fog":3,"rain":1,"snow":1}},{"name":"Planque Aqua","bg":"cave","indoor":true}]},{"ch":39,"reg":"hoenn","name":"Badge Esprit","weather":null,"agg":{"rain":6,"sun":5,"storm":1.5},"routes":[{"name":"Route 124","bg":"pier"},{"name":"Route 125","bg":"beach"},{"name":"Grotte Tréfonds","bg":"cave","indoor":true},{"name":"Salle de glace","bg":"cave","indoor":true},{"name":"Centre Spatial","bg":"town","indoor":true}]},{"ch":40,"reg":"hoenn","name":"La crise","weather":["storm","sun"],"agg":{"rain":3,"sun":1,"storm":1},"routes":[{"name":"Planque Magma","bg":"cave","indoor":true},{"name":"Route 128","bg":"pier"},{"name":"Fonds marins","bg":"cave","indoor":true},{"name":"Caverne Fondmer","bg":"cave","indoor":true}]},{"ch":41,"reg":"hoenn","name":"Badge Pluie","weather":null,"agg":{"rain":12,"sun":4,"storm":4},"routes":[{"name":"Route 126","bg":"pier"},{"name":"Grotte Origine","bg":"cave","indoor":true},{"name":"Route 127","bg":"pier"},{"name":"Routes 129-131","bg":"pier"},{"name":"Routes 132-134","bg":"pier"}]},{"ch":42,"reg":"hoenn","name":"Route Victoire","weather":null,"agg":{"sun":3,"rain":1,"storm":0.5},"routes":[{"name":"Éternara","bg":"beach"},{"name":"Route Victoire","bg":"cave","indoor":true}]},{"ch":43,"reg":"hoenn","name":"Conseil 4 : Damien","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-psychic","indoor":true}]},{"ch":44,"reg":"hoenn","name":"Conseil 4 : Spectra","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-ghost","indoor":true}]},{"ch":45,"reg":"hoenn","name":"Conseil 4 : Glacia","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-ice","indoor":true}]},{"ch":46,"reg":"hoenn","name":"Conseil 4 : Aragon","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-dragon","indoor":true}]},{"ch":47,"reg":"hoenn","name":"Maître de la Ligue","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-steel","indoor":true}]},{"ch":48,"reg":"sinnoh","name":"Badge Charbon","weather":null,"agg":{"rain":9,"sun":3.5,"storm":2.5},"routes":[{"name":"Route 201","bg":"prairie"},{"name":"Lac Vérité","bg":"lake"},{"name":"Route 202","bg":"prairie"},{"name":"Route 203","bg":"prairie"},{"name":"Entrée de Charbourg","bg":"cave","indoor":true},{"name":"Mine de Charbourg","bg":"cave","indoor":true}]},{"ch":49,"reg":"sinnoh","name":"Badge Forêt","weather":null,"agg":{"rain":16,"sun":4.75,"storm":5},"routes":[{"name":"Route 204","bg":"prairie"},{"name":"Pré de Floraville","bg":"prairie"},{"name":"Route 205 (sud)","bg":"prairie"},{"name":"Les Éoliennes","bg":"prairie","climate":{"storm":2,"rain":2,"sun":0.5}},{"name":"Forêt Vestigion","bg":"forest"},{"name":"Vieux Château","bg":"cave"},{"name":"Route 205 (est)","bg":"lake"},{"name":"Bâtiment Galaxie de Vestigion","bg":"town","indoor":true}]},{"ch":50,"reg":"sinnoh","name":"Badge Fantôme","weather":null,"agg":{"rain":8,"sun":2.5,"snow":4,"storm":1.5},"routes":[{"name":"Route 206","bg":"mountain"},{"name":"Grotte Revêche","bg":"cave","indoor":true},{"name":"Route 207","bg":"mountain"},{"name":"Mont Couronné","bg":"cave","indoor":true},{"name":"Route 208","bg":"prairie"},{"name":"Square Paisible","bg":"town"}]},{"ch":51,"reg":"sinnoh","name":"Badge Pavé","weather":null,"agg":{"rain":12,"sun":3,"storm":1.5,"fog":1},"routes":[{"name":"Route 209","bg":"prairie"},{"name":"Tour Perdue","bg":"cave","indoor":true},{"name":"Ruines de Bonville","bg":"cave","climate":"prairie"},{"name":"Route 210 (sud)","bg":"prairie"},{"name":"Route 215","bg":"prairie","climate":{"rain":6,"fog":1}}]},{"ch":52,"reg":"sinnoh","name":"Badge Palustre","weather":null,"agg":{"rain":20,"sun":5.5,"storm":3,"fog":2},"routes":[{"name":"Hangar Galaxie","bg":"town","indoor":true},{"name":"Route 214","bg":"prairie"},{"name":"Tunnel du Ruinemaniac","bg":"cave","indoor":true},{"name":"Rive du Lac Courage","bg":"lake"},{"name":"Route 213","bg":"beach"},{"name":"Grand Marais","bg":"lake","climate":{"rain":4,"fog":1}},{"name":"Route 212 (sud)","bg":"lake","climate":{"rain":4,"fog":1}},{"name":"Jardin Trophée","bg":"prairie"},{"name":"Route 212 (nord)","bg":"prairie"}]},{"ch":53,"reg":"sinnoh","name":"Badge Mine","weather":null,"agg":{"fog":6,"rain":6,"sun":1,"snow":2,"storm":1.5},"routes":[{"name":"Route 210 (nord)","bg":"mountain","climate":{"fog":6,"rain":1}},{"name":"Route 211","bg":"mountain"},{"name":"Mont Couronné (Route 211)","bg":"cave","indoor":true},{"name":"Route 218","bg":"pier"}]},{"ch":54,"reg":"sinnoh","name":"Les Lacs","weather":null,"agg":{"sun":2.5,"rain":7,"storm":2.5},"routes":[{"name":"Rivage de l'Île de Fer","bg":"beach"},{"name":"Île de Fer","bg":"cave","indoor":true},{"name":"Lac Courage asséché","bg":"lake"},{"name":"Lac Vérité","bg":"lake"}]},{"ch":55,"reg":"sinnoh","name":"Badge Glaçon","weather":null,"agg":{"snow":16,"blizzard":17},"routes":[{"name":"Mont Couronné (Route 216)","bg":"cave","indoor":true},{"name":"Route 216","bg":"mountain","climate":{"snow":4,"blizzard":1}},{"name":"Route 217","bg":"mountain","climate":{"blizzard":6,"snow":1}},{"name":"Rive du Lac Savoir","bg":"mountain","climate":{"blizzard":4,"snow":2}},{"name":"Lac Savoir","bg":"mountain","climate":{"blizzard":6,"snow":1}}]},{"ch":56,"reg":"sinnoh","name":"QG Galaxie","weather":null,"agg":{"rain":2,"sun":0.5},"routes":[{"name":"QG Galaxie","bg":"town","indoor":true}]},{"ch":57,"reg":"sinnoh","name":"Monde Distorsion","weather":null,"agg":{"snow":8,"blizzard":1,"fog":1,"rain":3,"sun":0.5,"storm":1},"routes":[{"name":"Mont Couronné","bg":"cave","indoor":true},{"name":"Mont Couronné enneigé","bg":"mountain","climate":{"snow":4,"blizzard":1,"fog":1}},{"name":"Source Adieu","bg":"lake"}]},{"ch":58,"reg":"sinnoh","name":"Badge Phare","weather":null,"agg":{"sun":5,"rain":6,"storm":2.5},"routes":[{"name":"Route 219","bg":"beach"},{"name":"Chenal 220","bg":"pier"},{"name":"Route 221","bg":"beach"},{"name":"Route 222","bg":"beach"}]},{"ch":59,"reg":"sinnoh","name":"Route Victoire","weather":null,"agg":{"rain":3,"sun":0.5,"storm":1},"routes":[{"name":"Chenal 223","bg":"pier"},{"name":"Route Victoire","bg":"cave","indoor":true}]},{"ch":60,"reg":"sinnoh","name":"Conseil 4 : Aaron","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-bug","indoor":true}]},{"ch":61,"reg":"sinnoh","name":"Conseil 4 : Terry","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-ground","indoor":true}]},{"ch":62,"reg":"sinnoh","name":"Conseil 4 : Adrien","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-fire","indoor":true}]},{"ch":63,"reg":"sinnoh","name":"Conseil 4 : Lucio","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-psychic","indoor":true}]},{"ch":64,"reg":"sinnoh","name":"Maître de la Ligue","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-dragon","indoor":true}]},{"ch":65,"reg":"sinnoh","name":"Mont Abrupt","weather":null,"agg":{"rain":5,"sun":2.5,"snow":2,"storm":1.5,"ash":3,"sand":4},"routes":[{"name":"Route 225","bg":"mountain"},{"name":"Chenal 226","bg":"pier"},{"name":"Route 227","bg":"mountain","climate":{"ash":3,"sun":1}},{"name":"Route 228","bg":"mountain","climate":{"sand":4,"sun":2}},{"name":"Mont Abrupt","bg":"cave","indoor":true}]},{"ch":66,"reg":"unova","name":"Badge Triple","weather":null,"agg":{"rain":7,"sun":6,"storm":1,"fog":4},"routes":[{"name":"Route 1","bg":"prairie"},{"name":"Route 2","bg":"prairie"},{"name":"Ogoesse","bg":"town"},{"name":"Vestiges du Rêve","bg":"forest","climate":{"fog":4,"rain":1,"sun":1}}]},{"ch":67,"reg":"unova","name":"Badge Basique","weather":null,"agg":{"rain":6,"sun":5,"storm":1},"routes":[{"name":"Route 3","bg":"prairie"},{"name":"Veine Souterraine","bg":"cave","indoor":true},{"name":"Route 3 (est)","bg":"prairie"},{"name":"Maillard","bg":"town"}]},{"ch":68,"reg":"unova","name":"Badge Élytre","weather":null,"agg":{"rain":10,"sun":3,"storm":2},"routes":[{"name":"Forêt d'Empoigne","bg":"forest"},{"name":"Forêt d'Empoigne (est)","bg":"forest"},{"name":"Pont Sagiciel","bg":"pier","climate":{"rain":2,"storm":1}},{"name":"Volucité","bg":"town"}]},{"ch":69,"reg":"unova","name":"Château Enfoui","weather":null,"agg":{"sand":9,"sun":2},"routes":[{"name":"Route 4","bg":"prairie","climate":{"sand":4,"sun":1}},{"name":"Désert Délassant","bg":"prairie","climate":{"sand":5,"sun":1}},{"name":"Château Enfoui","bg":"cave","indoor":true}]},{"ch":70,"reg":"unova","name":"Badge Volt","weather":null,"agg":{"sand":4,"sun":6,"rain":6,"storm":1},"routes":[{"name":"Route 4 (nord)","bg":"prairie","climate":{"sand":4,"sun":1}},{"name":"Méanville","bg":"town"},{"name":"Route 16","bg":"prairie"},{"name":"Route 5","bg":"prairie"}]},{"ch":71,"reg":"unova","name":"Badge Sismique","weather":null,"agg":{"rain":4,"storm":1,"sun":1},"routes":[{"name":"Pont Yoneuve","bg":"pier","climate":{"rain":2,"storm":1}},{"name":"Port Yoneuve","bg":"town"},{"name":"Hangar Frigorifique","bg":"cave","indoor":true}]},{"ch":72,"reg":"unova","name":"Badge Jet","weather":null,"agg":{"rain":4,"sun":4,"storm":1},"routes":[{"name":"Route 6","bg":"prairie"},{"name":"Route 6 (nord)","bg":"prairie"},{"name":"Grotte Électrolithe","bg":"cave","indoor":true},{"name":"Grotte Parsemille","bg":"cave","indoor":true}]},{"ch":73,"reg":"unova","name":"Badge Stalactite","weather":null,"agg":{"snow":6,"rain":6,"blizzard":0.6,"sun":1},"routes":[{"name":"Route 7","bg":"mountain","climate":{"snow":3,"rain":2,"blizzard":0.3}},{"name":"Tour des Cieux","bg":"cave","indoor":true},{"name":"Route 7 (nord)","bg":"mountain","climate":{"snow":3,"rain":2,"blizzard":0.3}},{"name":"Mont Foré","bg":"cave","indoor":true},{"name":"Flocombe","bg":"town"}]},{"ch":74,"reg":"unova","name":"Tour Dragospire","weather":null,"agg":{"rain":14,"fog":2,"snow":4,"blizzard":0.3,"sun":1,"storm":0.5},"routes":[{"name":"Tourbière Flocombe","bg":"lake","climate":{"rain":5,"fog":1}},{"name":"Route 8","bg":"lake","climate":{"rain":5,"fog":1}},{"name":"Tour Dragospire","bg":"mountain","climate":{"snow":3,"rain":2,"blizzard":0.3},"indoor":true},{"name":"Tour Dragospire","bg":"mountain"}]},{"ch":75,"reg":"unova","name":"Badge Mythe","weather":null,"agg":{"rain":6,"sun":5,"storm":1},"routes":[{"name":"Route 9","bg":"prairie"},{"name":"Route 9 (est)","bg":"prairie"},{"name":"Janusia","bg":"town"}]},{"ch":76,"reg":"unova","name":"Route Victoire","weather":null,"agg":{"rain":2,"sun":2,"storm":0.5},"routes":[{"name":"Route 10","bg":"prairie"},{"name":"Route Victoire","bg":"cave","indoor":true},{"name":"Route Victoire","bg":"cave","indoor":true}]},{"ch":77,"reg":"unova","name":"Conseil 4 : Anis","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-ghost","indoor":true}]},{"ch":78,"reg":"unova","name":"Conseil 4 : Pieris","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-dark","indoor":true}]},{"ch":79,"reg":"unova","name":"Conseil 4 : Percila","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-psychic","indoor":true}]},{"ch":80,"reg":"unova","name":"Conseil 4 : Kunz","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-fighting","indoor":true}]},{"ch":81,"reg":"unova","name":"Palais de N","weather":null,"agg":null,"routes":[{"name":"Palais de N","bg":"cave","indoor":true}]},{"ch":82,"reg":"unova","name":"Ghetis","weather":null,"agg":null,"routes":[{"name":"Palais de N","bg":"cave","indoor":true}]},{"ch":83,"reg":"unova","name":"Grotte Cyclopéenne","weather":null,"agg":{"rain":19,"sun":19,"storm":5,"fog":4},"routes":[{"name":"Route 11","bg":"prairie"},{"name":"Pont du Hameau","bg":"pier","climate":{"rain":2,"storm":1}},{"name":"Route 12","bg":"prairie"},{"name":"Route 13","bg":"beach"},{"name":"Baie Vaguelone","bg":"beach"},{"name":"Route 14","bg":"beach"},{"name":"Route 15","bg":"prairie"},{"name":"Forêt Blanche","bg":"forest"},{"name":"Ville Noire","bg":"town"},{"name":"Route 16","bg":"prairie"},{"name":"Bois des Illusions","bg":"forest","climate":{"fog":4,"rain":1}},{"name":"Grotte Cyclopéenne","bg":"cave","indoor":true}]},{"ch":84,"reg":"kalos","name":"Badge Coléoptère","weather":null,"agg":{"rain":9,"sun":7,"storm":2},"routes":[{"name":"Route 2","bg":"prairie"},{"name":"Forêt de Neuvartault","bg":"forest"},{"name":"Route 3","bg":"prairie"},{"name":"Route 22","bg":"prairie"}]},{"ch":85,"reg":"kalos","name":"Illumis","weather":null,"agg":{"rain":8,"sun":5,"storm":0.5},"routes":[{"name":"Route 4","bg":"prairie"},{"name":"Illumis","bg":"town"},{"name":"Illumis (Avenue)","bg":"town"},{"name":"Illumis (Tour Prismatique)","bg":"town"}]},{"ch":86,"reg":"kalos","name":"Palais Chaydeuvre","weather":null,"agg":{"rain":11,"sun":8,"storm":2.5},"routes":[{"name":"Route 5","bg":"prairie"},{"name":"Fort-Vanitas","bg":"town"},{"name":"Route 6","bg":"prairie"},{"name":"Palais Chaydeuvre","bg":"lake"},{"name":"Route 7","bg":"prairie"},{"name":"Cave Connecterre","bg":"cave","indoor":true}]},{"ch":87,"reg":"kalos","name":"Badge Mur","weather":null,"agg":{"sun":6,"rain":7,"storm":2.5,"sand":4},"routes":[{"name":"Route 8","bg":"beach"},{"name":"Roche-sur-Gliffe","bg":"pier"},{"name":"Route 9","bg":"prairie","climate":{"sand":4,"sun":1}},{"name":"Grotte Étincelante","bg":"cave","indoor":true},{"name":"Relifac-le-Haut","bg":"pier"}]},{"ch":88,"reg":"kalos","name":"Badge Lutte","weather":null,"agg":{"rain":7,"sun":5,"storm":2},"routes":[{"name":"Route 10","bg":"prairie"},{"name":"Route 11","bg":"prairie"},{"name":"Grotte Miroitante","bg":"cave","indoor":true},{"name":"Yantreizh","bg":"pier"}]},{"ch":89,"reg":"kalos","name":"Badge Végétal","weather":null,"agg":{"sun":7,"rain":4,"storm":1},"routes":[{"name":"Route 12","bg":"beach"},{"name":"Baie Azur","bg":"beach"},{"name":"Port Tempères","bg":"town"}]},{"ch":90,"reg":"kalos","name":"Badge Tension","weather":null,"agg":{"sand":10,"sun":4,"rain":4},"routes":[{"name":"Route 13","bg":"prairie","climate":{"sand":5,"sun":1}},{"name":"Illumis","bg":"town"},{"name":"Route 13 (nord)","bg":"prairie","climate":{"sand":5,"sun":1}},{"name":"Centrale de Kalos","bg":"town","indoor":true},{"name":"Illumis (Tour Prismatique)","bg":"town"}]},{"ch":91,"reg":"kalos","name":"Badge Nymphe","weather":null,"agg":{"rain":7,"fog":2,"storm":2,"sun":1},"routes":[{"name":"Route 14","bg":"lake","climate":{"rain":4,"fog":2,"storm":1}},{"name":"Romant-sous-Bois","bg":"pier"},{"name":"Usine de Poké Balls","bg":"town","indoor":true}]},{"ch":92,"reg":"kalos","name":"Badge Psychisme","weather":null,"agg":{"rain":9,"sun":5,"storm":1,"snow":4,"blizzard":1},"routes":[{"name":"Route 15","bg":"forest"},{"name":"Route 16","bg":"prairie"},{"name":"Hôtel Désolation","bg":"town","indoor":true},{"name":"La Frescale","bg":"town"},{"name":"Caverne Gelée","bg":"cave","indoor":true},{"name":"Route 17","bg":"mountain","climate":{"snow":4,"blizzard":1}},{"name":"Flusselles","bg":"town"}]},{"ch":93,"reg":"kalos","name":"Team Flare","weather":null,"agg":{"rain":4,"sun":2},"routes":[{"name":"Illumis","bg":"town"},{"name":"Labos Lysandre","bg":"town","indoor":true},{"name":"Cromlac’h","bg":"town"},{"name":"Repaire Team Flare","bg":"cave","indoor":true},{"name":"Repaire Team Flare (fond)","bg":"cave","indoor":true}]},{"ch":94,"reg":"kalos","name":"Badge Iceberg","weather":null,"agg":{"rain":13,"sun":3,"snow":3,"storm":1.5,"fog":4},"routes":[{"name":"Route 18","bg":"mountain"},{"name":"Mozheim","bg":"pier"},{"name":"Route 19","bg":"lake","climate":{"rain":3,"fog":2,"snow":1}},{"name":"Route 19 (ouest)","bg":"lake","climate":{"rain":3,"fog":2,"snow":1}},{"name":"Auffrac-les-Congères","bg":"town"}]},{"ch":95,"reg":"kalos","name":"Route Victoire","weather":null,"agg":{"fog":3,"rain":6,"sun":3,"storm":1},"routes":[{"name":"Route 20","bg":"forest","climate":{"fog":3,"rain":1}},{"name":"Village Pokémon","bg":"forest"},{"name":"Route 21","bg":"prairie"},{"name":"Route Victoire","bg":"cave","indoor":true},{"name":"Route Victoire (sommet)","bg":"cave","indoor":true}]},{"ch":96,"reg":"kalos","name":"Conseil 4 : Malva","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-fire","indoor":true}]},{"ch":97,"reg":"kalos","name":"Conseil 4 : Narcisse","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-water","indoor":true}]},{"ch":98,"reg":"kalos","name":"Conseil 4 : Thyméo","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-steel","indoor":true}]},{"ch":99,"reg":"kalos","name":"Conseil 4 : Dracéna","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-dragon","indoor":true}]},{"ch":100,"reg":"kalos","name":"Maître de la Ligue","weather":null,"agg":null,"routes":[{"name":"Salle","bg":"gym-fairy","indoor":true}]},{"ch":101,"reg":"kalos","name":"Après la Ligue","weather":null,"agg":{"rain":4,"sun":3,"storm":0.5},"routes":[{"name":"Batisques","bg":"town"},{"name":"Maison de Combat","bg":"town","indoor":true},{"name":"Safari des Amis","bg":"prairie"},{"name":"Grotte Coda","bg":"cave","indoor":true},{"name":"Grotte Coda (fond)","bg":"cave","indoor":true}]}].map(p => Object.freeze({
    ch: p.ch,
    reg: p.reg,
    name: p.name,
    weather: Array.isArray(p.weather) ? Object.freeze(p.weather) : p.weather,
    agg: p.agg ? Object.freeze(p.agg) : null,
    routes: Object.freeze(p.routes.map(r => Object.freeze(
      r.climate && typeof r.climate === "object"
        ? Object.assign({}, r, { climate: Object.freeze(r.climate) })
        : r
    )))
  })));

  // Exact mapping from SPECIES_ROUTES Chinese routeKey ("地区 · 地点") to [chapter, frRouteName]
  const ZH_ROUTE_WEATHER_MAP = Object.freeze({"卡洛斯 · 朋友狩猎":[101,"Safari des Amis"],"关都 · 1号道路":[0,"Route 1"],"关都 · 19-20号道路":[6,"Routes 19-20"],"城都 · 36号道路":[17,"Route 36"],"神奥 · 228号道路":[65,"Route 228"],"卡洛斯 · 22号道路":[84,"Route 22"],"神奥 · 送行之泉":[57,"Source Adieu"],"神奥 · 207号道路":[50,"Route 207"],"神奥 · 206号道路":[50,"Route 206"],"关都 · 23号道路":[8,"Route 23"],"关都 · Doublonville":[22,"Doublonville"],"神奥 · 210号道路（南）":[51,"Route 210 (sud)"],"丰缘 · 132-134号道路":[41,"Routes 132-134"],"卡洛斯 · 巴尔法姆香殿":[86,"Palais Chaydeuvre"],"卡洛斯 · 8号道路":[87,"Route 8"],"城都 · 愤怒之湖":[20,"Lac Colère"],"关都 · 狩猎地带":[4,"Parc Safari"],"城都 · 30-31号道路":[14,"Routes 30-31"],"城都 · 40-41号道路":[18,"Routes 40-41"],"卡洛斯 · 2号道路":[84,"Route 2"],"城都 · 32号道路":[15,"Route 32"],"城都 · 43号道路":[20,"Route 43"],"丰缘 · 120号道路":[37,"Route 120"],"卡洛斯 · 19号道路":[94,"Route 19"],"神奥 · 大湿地":[52,"Grand Marais"],"丰缘 · 狩猎地带":[38,"Parc Safari"],"关都 · Sommet":[30,"Sommet"],"关都 · 28号道路":[30,"Route 28"],"卡洛斯 · 13号道路":[90,"Route 13"],"城都 · 34号道路":[16,"Route 34"],"卡洛斯 · Yantreizh":[88,"Yantreizh"],"卡洛斯 · 17号道路":[92,"Route 17"],"城都 · 37号道路":[17,"Route 37"],"丰缘 · 104号道路":[31,"Route 104"],"丰缘 · 127号道路":[41,"Route 127"],"卡洛斯 · Mozheim":[94,"Mozheim"],"丰缘 · 114号道路":[35,"Route 114"],"卡洛斯 · 3号道路":[84,"Route 3"],"神奥 · 积雪的天冠山":[57,"Mont Couronné enneigé"],"丰缘 · 118号道路":[37,"Route 118"],"丰缘 · 110号道路":[33,"Route 110"],"丰缘 · 129-131号道路":[41,"Routes 129-131"],"丰缘 · 112号道路":[34,"Route 112"],"神奥 · 227号道路":[65,"Route 227"],"丰缘 · 113号道路":[34,"Route 113"],"丰缘 · 幻影之塔":[36,"Tour Mirage"],"丰缘 · 111号道路沙漠":[36,"Désert de la Route 111"],"丰缘 · 流星瀑布":[35,"Chutes Météore"],"卡洛斯 · 14号道路":[91,"Route 14"],"丰缘 · 119号道路":[37,"Route 119"],"卡洛斯 · 12号道路":[89,"Route 12"],"神奥 · 221号道路":[58,"Route 221"],"神奥 · 心齐湖":[48,"Lac Vérité"],"神奥 · 223号水路":[59,"Chenal 223"],"神奥 · 立志湖畔":[52,"Rive du Lac Courage"],"神奥 · 202号道路":[48,"Route 202"],"神奥 · 222号道路":[58,"Route 222"],"卡洛斯 · 4号道路":[85,"Route 4"],"神奥 · 山谷发电厂":[49,"Les Éoliennes"],"神奥 · 213号道路":[52,"Route 213"],"卡洛斯 · 9号道路":[87,"Route 9"],"神奥 · 218号道路":[53,"Route 218"],"神奥 · 216号道路":[55,"Route 216"],"神奥 · 睿智湖":[55,"Lac Savoir"],"合众 · 荒野名胜区":[69,"Désert Délassant"],"合众 · 3号道路":[67,"Route 3"],"合众 · 梦的遗址":[66,"Vestiges du Rêve"],"合众 · 7号道路":[73,"Route 7"],"卡洛斯 · 白檀森林":[84,"Forêt de Neuvartault"],"合众 · 雪花湿地":[74,"Tourbière Flocombe"],"卡洛斯 · 古香镇":[87,"Roche-sur-Gliffe"],"卡洛斯 · 荒废酒店":[92,"Hôtel Désolation"],"卡洛斯 · 7号道路":[86,"Route 7"],"卡洛斯 · 10号道路":[88,"Route 10"],"卡洛斯 · 20号道路":[95,"Route 20"],"合众 · 4号道路":[69,"Route 4"],"卡洛斯 · 蔚蓝湾":[89,"Baie Azur"],"合众 · 8号道路":[74,"Route 8"],"卡洛斯 · 18号道路":[94,"Route 18"],"卡洛斯 · 5号道路":[86,"Route 5"],"卡洛斯 · 11号道路":[88,"Route 11"]});

  // Exact FNV-1a + Murmur finalizer V from a.WEATHER
  function weatherHash(str) {
    const s = String(str);
    let h = 2166136261;
    for (const ch of s) {
      h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    }
    h ^= h >>> 16;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  // Natural weather types that also activate matching Mega Chapter Raids in v0.6.332 (Ot = ["rain", "snow"])
  // Applies to slowbronite (rain), sharpedonite (rain), glalitite (snow).
  const MEGA_CHAPTER_NATURAL_WEATHERS = Object.freeze(["rain", "snow"]);

  // Exact a.MegaChapters random hourly slot parity check m(b, X): D % 2 === 1, max lookback 16
  function isMegaChapterRaidBaseRoll(key, slot) {
    if (!key || !isValidNum(slot)) return false;
    const sl = Math.floor(Number(slot));
    const prefix = "mraid:" + key + "|";
    let d = 0;
    while (d < 16 && weatherHash(prefix + (sl - d)) < WEATHER_CONFIG.MEGA_CHAPTER_EVENT) {
      d++;
    }
    return d % 2 === 1;
  }

  // Exact a.WEATHER climateOf (oa)
  function climateOfRoute(route, reg) {
    if (!route) return null;
    const base = (typeof route.climate === "string"
      ? WEATHER_CONFIG.CLIMATES[route.climate]
      : route.climate) || WEATHER_CONFIG.CLIMATES[route.bg];
    if (!base) return null;
    const off = WEATHER_CONFIG.REGION_OFF[reg];
    const weights = WEATHER_CONFIG.REGION_WEIGHTS[reg];
    if (!off && !weights) return base;
    const out = Object.assign({}, base);
    if (off) {
      for (const w of off) delete out[w];
    }
    if (weights) {
      for (const grp of [weights.all, weights[route.bg]]) {
        if (!grp) continue;
        for (const [k, mult] of Object.entries(grp)) {
          if (out[k]) out[k] *= mult;
        }
      }
    }
    return Object.keys(out).length ? out : null;
  }

  // Exact a.DAYTIME.indexAt(new Date(slot * SLOT_MS)) === 2 check
  function isNightSlot(slot) {
    const h = new Date(Math.floor(Number(slot)) * WEATHER_CONFIG.SLOT_MS).getHours();
    return h >= 20 || h < 8;
  }

  // Exact a.WEATHER.roll(node, slot) (Fe + De) without MegaChapters.weatherAt / calm overrides
  function rollNaturalChapterWeather(ch, slot, opts) {
    if (!isValidNum(ch) || !isValidNum(slot)) return null;
    const chIdx = Number(ch);
    if (!Number.isInteger(chIdx) || chIdx < 0 || chIdx >= CHAPTER_WEATHER_PROFILES.length) return null;
    const profile = CHAPTER_WEATHER_PROFILES[chIdx];
    const sl = Math.floor(Number(slot));
    const o = (opts && typeof opts === "object") ? opts : {};

    let route = null;
    if (o.routeIndex != null) {
      route = profile.routes[o.routeIndex] || null;
    } else if (typeof o.route === "string") {
      const rn = o.route.includes(":") ? o.route.split(":").slice(1).join(":") : o.route;
      route = profile.routes.find(r => !r.indoor && r.name === rn) ||
              profile.routes.find(r => r.name === rn) || null;
    } else if (o.route && typeof o.route === "object") {
      route = o.route;
    } else {
      route = resolvePrimaryOutdoorRoute(profile, chIdx);
    }

    if (!route || route.indoor) return null;
    const R = climateOfRoute(route, profile.reg);
    if (!R) return null;

    const me = route.name === "Parc de la pension" ? route.name : ("ch" + chIdx);
    const A = me === route.name ? R : (profile.agg || R);
    const prefix = me + "|";
    let k = 0;
    while (k < 64 && weatherHash(prefix + (sl - k)) < WEATHER_CONFIG.CHANCE) k++;
    if (k % 2 === 0) return null;

    const night = o.isNight != null
      ? Boolean(o.isNight)
      : (o.useParisDaylight ? getParisTimeInfo(sl * WEATHER_CONFIG.SLOT_MS).phase === "night" : isNightSlot(sl));
    const entries = Object.entries(A).filter(([w]) => !(night && WEATHER_CONFIG.TYPES[w]?.daylight));
    if (!entries.length) return null;

    let total = 0;
    for (let i = 0; i < entries.length; i++) total += entries[i][1];
    let q = weatherHash(sl + "|" + me) * total;
    let picked = entries[0][0];
    for (let i = 0; i < entries.length; i++) {
      q -= entries[i][1];
      if (q <= 0) { picked = entries[i][0]; break; }
    }

    const canUse = w => Boolean(R[w]) && !(night && WEATHER_CONFIG.TYPES[w]?.daylight);
    return canUse(picked)
      ? picked
      : ((WEATHER_CONFIG.TRANSLATE[picked] || []).find(canUse) || null);
  }

  // Exact v0.6.332 a.MegaChapters natural rain/snow WEATHER.roll activation zt(b, X)
  // Activates slowbronite (rain), sharpedonite (rain), and glalitite (snow) whenever natural weather matches.
  function isMegaChapterNaturalWeatherSlot(keyOrRaid, slot, opts) {
    const raid = typeof keyOrRaid === "string" ? MEGA_CHAPTER_BY_KEY[keyOrRaid] : keyOrRaid;
    if (!raid || !raid.when || !MEGA_CHAPTER_NATURAL_WEATHERS.includes(raid.when) || !isValidNum(slot)) return false;
    const profile = CHAPTER_WEATHER_PROFILES[raid.chapter];
    if (!profile) return false;
    const route = profile.routes.find(r => !r.indoor && raid.at.includes(r.name)) || null;
    if (!route) return false;
    return rollNaturalChapterWeather(raid.chapter, slot, {
      route,
      isNight: opts?.isNight,
      useParisDaylight: Boolean(opts?.useParisDaylight)
    }) === raid.when;
  }

  // Exact v0.6.332 a.MegaChapters core activation he(b, X) = m(b, X) || zt(b, X)
  function isMegaChapterRaidCoreSlot(keyOrRaid, slot, opts) {
    const raid = typeof keyOrRaid === "string" ? MEGA_CHAPTER_BY_KEY[keyOrRaid] : keyOrRaid;
    const key = raid ? raid.key : (typeof keyOrRaid === "string" ? keyOrRaid : null);
    if (!key || !isValidNum(slot)) return false;
    return isMegaChapterRaidBaseRoll(key, slot) || Boolean(raid && isMegaChapterNaturalWeatherSlot(raid, slot, opts));
  }

  // Exact v0.6.332 a.MegaChapters Rowap Berry (save.buffs.roam) slot overlap check B(b):
  // Any active/previous Rowap Berry interval overlapping slot [b*SLOT_MS, (b+1)*SLOT_MS) extends a raid starting in slot b into slot b+1 (2h window).
  function hasRowapRoamAtSlot(save, slot) {
    if (!save || !isValidNum(slot)) return false;
    const roam = save.buffs?.roam;
    if (!roam) return false;
    if (!save.link?.stash?.buffs && roam.side === "from" && save.link?.side === "to") return false;
    const sl = Math.floor(Number(slot));
    const slotMs = WEATHER_CONFIG.SLOT_MS;
    const slotStart = sl * slotMs;
    const slotEnd = slotStart + slotMs;
    const defaultSpanMs = PITY_CONSTANTS.BUFF_STACK * PITY_CONSTANTS.BUFF_MIN * 60000;
    const primaryStart = isValidNum(roam.at)
      ? Number(roam.at)
      : (isValidNum(roam.until) ? Number(roam.until) - defaultSpanMs : NaN);
    const primaryEnd = isValidNum(roam.until) ? Number(roam.until) : NaN;
    const intervals = [
      Number.isFinite(primaryStart) && Number.isFinite(primaryEnd) ? [primaryStart, primaryEnd] : null,
      Array.isArray(roam.was) && roam.was.length >= 2 ? [Number(roam.was[0]), Number(roam.was[1])] : null
    ];
    return intervals.some(iv => iv && Number.isFinite(iv[0]) && Number.isFinite(iv[1]) && iv[0] < slotEnd && iv[1] > slotStart);
  }

  // Exact v0.6.332 a.MegaChapters activation i(b, X) = he(b, X) || (he(b, X - 1) && B(X - 1))
  function isMegaChapterRaidSlot(key, slot, opts) {
    if (!key || !isValidNum(slot)) return false;
    const sl = Math.floor(Number(slot));
    const raid = MEGA_CHAPTER_BY_KEY[key] || null;
    const o = (opts && typeof opts === "object") ? opts : null;
    if (isMegaChapterRaidCoreSlot(raid || key, sl, o)) return true;
    const save = o?.save || null;
    if (!save || !hasRowapRoamAtSlot(save, sl - 1)) return false;
    // Do not reuse slot sl's explicit isNight override for sl - 1 (different hour boundary)
    return isMegaChapterRaidCoreSlot(raid || key, sl - 1, {
      useParisDaylight: Boolean(o?.useParisDaylight)
    });
  }

  function hasKalosChampion(save) {
    const badges = Array.isArray(save?.adv?.badges) ? save.adv.badges : [];
    return badges.includes("Maître Kalos");
  }

  function resolveUnlockedChapter(save, isChampion) {
    if (isValidNum(save?.adv?.unlocked)) {
      return Math.floor(Number(save.adv.unlocked));
    }
    if (isChampion) return CHAPTER_WEATHER_PROFILES.length - 1;
    if (isValidNum(save?.adv?.chapter)) {
      return Math.floor(Number(save.adv.chapter));
    }
    return -1;
  }

  function ownMegaStoneFlag(bagMap, key) {
    const pair = bagMap?.[key];
    if (!pair) return false;
    if (Array.isArray(pair)) return (Number(pair[0]) || 0) + (Number(pair[1]) || 0) > 0;
    if (typeof pair === "number") return pair > 0;
    if (typeof pair === "object") return (Number(pair.ready ?? pair.r ?? 0) || 0) + (Number(pair.used ?? pair.u ?? 0) || 0) > 0;
    return pair === true;
  }

  function resolvePrimaryOutdoorRoute(profile, ch) {
    const raid = MEGA_CHAPTER_BY_CHAPTER[ch];
    if (raid && raid.when) {
      const raidRoute = profile.routes.find(r => !r.indoor && raid.at.includes(r.name));
      if (raidRoute) return raidRoute;
    }
    return profile.routes.find(r => !r.indoor && climateOfRoute(r, profile.reg)) || null;
  }

  // Exact a.WEATHER.current + a.MegaChapters.weatherAt / calm pure implementation
  function computeChapterWeather(ch, slot, opts) {
    if (!isValidNum(ch)) return null;
    const chIdx = Number(ch);
    if (!Number.isInteger(chIdx) || chIdx < 0 || chIdx >= CHAPTER_WEATHER_PROFILES.length) return null;
    if (!isValidNum(slot)) return null;
    const profile = CHAPTER_WEATHER_PROFILES[chIdx];
    const sl = Math.floor(Number(slot));
    const o = (opts && typeof opts === "object") ? opts : {};

    let route = null;
    if (o.routeIndex != null) {
      route = profile.routes[o.routeIndex] || null;
    } else if (typeof o.route === "string") {
      const rn = o.route.includes(":") ? o.route.split(":").slice(1).join(":") : o.route;
      route = profile.routes.find(r => !r.indoor && r.name === rn) ||
              profile.routes.find(r => r.name === rn) || null;
    } else if (o.route && typeof o.route === "object") {
      route = o.route;
    } else {
      route = resolvePrimaryOutdoorRoute(profile, chIdx);
    }

    if (!route || route.indoor) return null;
    if (route.weather !== undefined && route.weather !== null) return route.weather;

    // 1. Fixed chapter weather P(node, slot) (e.g. Hoenn ch 40 ["storm", "sun"])
    if (profile.weather != null && route.name !== "Parc de la pension") {
      const fw = profile.weather;
      return Array.isArray(fw) ? fw[((sl % fw.length) + fw.length) % fw.length] : fw;
    }

    const save = o.save ? unpackSave(o.save) : null;
    const isChampion = o.isChampion != null
      ? Boolean(o.isChampion)
      : (save ? hasKalosChampion(save) : true);
    const unlocked = o.unlocked != null
      ? Math.floor(Number(o.unlocked))
      : (save ? resolveUnlockedChapter(save, isChampion) : (isChampion ? CHAPTER_WEATHER_PROFILES.length - 1 : -1));
    const megaOpen = o.megaOpen !== false;
    const canRaid = o.ignoreLocks ? true : (megaOpen && isChampion && chIdx <= unlocked);
    const raid = MEGA_CHAPTER_BY_CHAPTER[chIdx] || null;

    // 2. MegaChapters.weatherAt override it(node, slot) (includes natural rain/snow & Rowap 2h extension)
    const raidSlotOpts = {
      save,
      isNight: o.isNight,
      useParisDaylight: Boolean(o.useParisDaylight)
    };
    if (raid && raid.when && raid.at.includes(route.name) && canRaid && isMegaChapterRaidSlot(raid.key, sl, raidSlotOpts)) {
      return raid.when;
    }

    // 3. Natural deterministic chapter weather WEATHER.roll (Fe + De)
    let wx = rollNaturalChapterWeather(chIdx, sl, {
      route,
      isNight: o.isNight,
      useParisDaylight: Boolean(o.useParisDaylight)
    });

    // 4. MegaChapters.calm demotion (storm -> rain, blizzard -> snow)
    if (wx && Object.prototype.hasOwnProperty.call(WEATHER_CONFIG.CALM_MAP, wx)) {
      const shinyDone = Boolean(
        raid?.shinyOnly && (o.foundShiny?.[raid.key] || (save && ownMegaStoneFlag(save.mega?.s, raid.key)))
      );
      if (raid && raid.when === wx && raid.at.includes(route.name) && !shinyDone && canRaid) {
        wx = WEATHER_CONFIG.CALM_MAP[wx];
      }
    }
    return wx;
  }

  function buildDexOwnedSetFast(save) {
    const owned = new Set();
    for (const [k, entry] of Object.entries(save?.dex || {})) {
      const id = Number(k);
      if (!entry || !Number.isInteger(id)) continue;
      if ((entry.caught ?? 1) <= 0) continue;
      owned.add(id);
      if (isUnownFormId(id)) {
        owned.add(201);
        continue;
      }
      if (id >= 90000) continue;
      const base = baseSpeciesId(id);
      if (!isMegaId(id)) owned.add(base);
    }
    return owned;
  }

  function weatherLabelZh(w) {
    return WEATHER_CONFIG.TYPES[w]?.nameZh || w || "";
  }

  // Deterministic live world snapshot + 72-hour forecast engine
  function computeLiveWorld(rawSave, now, opts) {
    const save = unpackSave(rawSave) || {};
    const o = (opts && typeof opts === "object") ? opts : {};
    const nowMs = isValidNum(now) ? Number(now) : Date.now();
    const slotMs = WEATHER_CONFIG.SLOT_MS;
    const slot = Math.floor(nowMs / slotMs);
    const slotEndsAt = (slot + 1) * slotMs;
    const remainingMinInSlot = Math.max(0, Math.ceil((slotEndsAt - nowMs) / 60000));
    const forecastHours = isValidNum(o.forecastHours)
      ? Math.max(0, Math.min(168, Math.floor(Number(o.forecastHours))))
      : 72;
    const ignoreLocks = Boolean(o.ignoreLocks);
    const isChampion = o.isChampion != null ? Boolean(o.isChampion) : hasKalosChampion(save);
    const unlocked = o.unlocked != null ? Math.floor(Number(o.unlocked)) : resolveUnlockedChapter(save, isChampion);
    const gMap = save.mega?.g || {};
    const sMap = save.mega?.s || {};
    const foundShiny = {};
    for (const r of MEGA_CHAPTER_RAIDS) {
      if (ownMegaStoneFlag(sMap, r.key)) foundShiny[r.key] = true;
    }

    const commonOpts = {
      save,
      isChampion,
      unlocked,
      ignoreLocks,
      foundShiny,
      useParisDaylight: Boolean(o.useParisDaylight)
    };
    const raidSlotOpts = {
      save,
      useParisDaylight: Boolean(o.useParisDaylight)
    };

    // 1. Current-slot chapter weather map ({ [ch]: weatherKey }) & per-route weather map ({ "reg:frName": weatherKey })
    const weather = {};
    const routeWeather = {};
    for (let ch = 0; ch < CHAPTER_WEATHER_PROFILES.length; ch++) {
      const profile = CHAPTER_WEATHER_PROFILES[ch];
      const chWx = computeChapterWeather(ch, slot, commonOpts);
      if (chWx) weather[ch] = chWx;
      for (let ri = 0; ri < profile.routes.length; ri++) {
        const r = profile.routes[ri];
        if (r.indoor) continue;
        const rWx = computeChapterWeather(ch, slot, Object.assign({}, commonOpts, { routeIndex: ri }));
        if (rWx) {
          routeWeather[profile.reg + ":" + r.name] = rWx;
        }
      }
    }

    // 2. Current-slot active Mega Chapter Raids (all 10; v0.6.332 natural rain/snow + Rowap Berry 2h extension)
    const activeRaids = {};
    for (const raid of MEGA_CHAPTER_RAIDS) {
      const locked = !ignoreLocks && !(isChampion && raid.chapter <= unlocked);
      const shinySuppressed = !ignoreLocks && raid.shinyOnly && Boolean(foundShiny[raid.key]);
      if (locked || shinySuppressed) continue;
      if (isMegaChapterRaidSlot(raid.key, slot, raidSlotOpts)) {
        const def = MEGAS_BY_KEY[raid.key];
        const baseRollNow = isMegaChapterRaidBaseRoll(raid.key, slot);
        const naturalNow = isMegaChapterNaturalWeatherSlot(raid, slot, raidSlotOpts);
        const coreNow = baseRollNow || naturalNow;
        let extraSlots = 0;
        while (extraSlots < 12 && isMegaChapterRaidSlot(raid.key, slot + extraSlots + 1, raidSlotOpts)) {
          extraSlots++;
        }
        const raidUntil = (slot + 1 + extraSlots) * slotMs;
        const raidRemainingMin = Math.max(0, Math.ceil((raidUntil - nowMs) / 60000));
        activeRaids[raid.key] = {
          active: true,
          key: raid.key,
          megaId: raid.megaId,
          chapter: raid.chapter,
          when: raid.when,
          until: raidUntil,
          remainingMin: raidRemainingMin,
          shinyOnly: raid.shinyOnly,
          viaNaturalWeather: !baseRollNow && naturalNow,
          extendedByRowap: !coreNow,
          route: raid.at,
          routeZh: def ? def.routeZh : ""
        };
      }
    }

    // 3. 72-hour upcomingWindows forecast (scanning slot + 1 .. slot + forecastHours)
    const upcomingWindows = [];
    const maxSlot = slot + forecastHours;
    const isWeatherType = w => Boolean(w && Object.prototype.hasOwnProperty.call(WEATHER_CONFIG.TYPES, w));

    if (forecastHours > 0) {
      // (a) All 10 Mega Chapter Raids (lucarionite shiny & 9 weather raids, incl. natural rain/snow & Rowap 2h extension)
      for (const raid of MEGA_CHAPTER_RAIDS) {
        const def = MEGAS_BY_KEY[raid.key];
        const normalOwned = ownMegaStoneFlag(gMap, raid.key);
        const shinyOwned = Boolean(foundShiny[raid.key]);
        const completed = raid.shinyOnly ? shinyOwned : (normalOwned && shinyOwned);
        const locked = !ignoreLocks && !(isChampion && raid.chapter <= unlocked);
        let prevOpen = isMegaChapterRaidSlot(raid.key, slot, raidSlotOpts);
        for (let s = slot + 1; s <= maxSlot; s++) {
          const openNow = isMegaChapterRaidSlot(raid.key, s, raidSlotOpts);
          if (openNow && !prevOpen) {
            let endSlot = s + 1;
            while (endSlot <= maxSlot + 1 && isMegaChapterRaidSlot(raid.key, endSlot, raidSlotOpts)) {
              endSlot++;
            }
            const startsAt = s * slotMs;
            const endsAt = endSlot * slotMs;
            const inMin = Math.max(1, Math.ceil((startsAt - nowMs) / 60000));
            const whenLabel = raid.when ? (weatherLabelZh(raid.when) + "团本") : "异色团本";
            upcomingWindows.push({
              startsAt,
              endsAt,
              inMin,
              slot: s,
              kind: "mega_raid",
              key: raid.key,
              megaId: raid.megaId,
              chapter: raid.chapter,
              when: raid.when || "shiny",
              title: def ? (def.stoneName + "（" + whenLabel + "）") : raid.key,
              routeZh: def ? def.routeZh : "",
              route: raid.at,
              completed,
              locked
            });
            break;
          }
          prevOpen = openNow;
        }
      }

      // (b) Weather-gated Wild & Spot Mega Stones (any Mega in MEGA_STONES with a weather 'when')
      for (const def of MEGA_STONES) {
        if (def.category !== "wild" && def.category !== "spot") continue;
        if (!isWeatherType(def.when)) continue;

        const targets = [];
        const chArr = Array.isArray(def.chapter) ? def.chapter : (def.chapter != null ? [def.chapter] : []);
        const rtArr = Array.isArray(def.route) ? def.route : (def.route ? [def.route] : []);
        for (let i = 0; i < Math.max(chArr.length, rtArr.length); i++) {
          const chNum = chArr[i] ?? chArr[0];
          const rtStr = rtArr[i] ?? null;
          if (chNum != null) targets.push({ ch: chNum, route: rtStr });
        }
        if (!targets.length) continue;

        const matchAtSlot = (s) => {
          for (const t of targets) {
            const w = computeChapterWeather(t.ch, s, t.route ? Object.assign({}, commonOpts, { route: t.route }) : commonOpts);
            if (w === def.when) return t.ch;
          }
          return null;
        };

        let prevOpen = matchAtSlot(slot) !== null;
        const normalOwned = ownMegaStoneFlag(gMap, def.key);
        const shinyOwned = ownMegaStoneFlag(sMap, def.key);
        const completed = normalOwned && shinyOwned;
        const locked = !ignoreLocks && !isChampion;

        for (let s = slot + 1; s <= maxSlot; s++) {
          const matchedCh = matchAtSlot(s);
          const openNow = matchedCh !== null;
          if (openNow && !prevOpen) {
            let endSlot = s + 1;
            while (endSlot <= maxSlot + 1 && matchAtSlot(endSlot) !== null) endSlot++;
            const startsAt = s * slotMs;
            const endsAt = endSlot * slotMs;
            const inMin = Math.max(1, Math.ceil((startsAt - nowMs) / 60000));
            upcomingWindows.push({
              startsAt,
              endsAt,
              inMin,
              slot: s,
              kind: def.category === "spot" ? "spot_mega" : "wild_mega",
              key: def.key,
              megaId: def.megaId,
              chapter: matchedCh,
              when: def.when,
              title: def.stoneName + "（" + weatherLabelZh(def.when) + (def.category === "spot" ? "据点" : "野外") + "）",
              routeZh: def.routeZh,
              route: def.route,
              completed,
              locked
            });
            break;
          }
          prevOpen = openNow;
        }
      }

      // (c) Weather-gated Missing Dex chapters (top upcoming weather shifts relevant to missing dex in save)
      const maxDexWindows = o.maxDexWindows != null && Number.isFinite(Number(o.maxDexWindows))
        ? Math.max(0, Math.floor(Number(o.maxDexWindows)))
        : 12;
      if (maxDexWindows > 0) {
        const dexOwnedSet = buildDexOwnedSetFast(save);
        const dexGroups = new Map(); // ch|frName|when -> { ch, frName, reg, when, routeZh, speciesIds }
        for (const [idStr, tup] of Object.entries(SPECIES_ROUTES)) {
          const id = Number(idStr);
          if (dexOwnedSet.has(id)) continue;
          const [regZh, placeZh, when] = tup;
          if (!isWeatherType(when)) continue;
          const rk = regZh + " · " + placeZh;
          const mapped = ZH_ROUTE_WEATHER_MAP[rk];
          if (!mapped) continue;
          const [chNum, frName] = mapped;
          const profile = CHAPTER_WEATHER_PROFILES[chNum];
          const routeEntry = profile?.routes?.find(r => !r.indoor && r.name === frName);
          if (!routeEntry) continue;
          const gk = chNum + "|" + frName + "|" + when;
          if (!dexGroups.has(gk)) {
            dexGroups.set(gk, {
              ch: chNum,
              frName,
              reg: profile.reg,
              when,
              routeZh: rk,
              speciesIds: []
            });
          }
          dexGroups.get(gk).speciesIds.push(id);
        }

        const dexWindows = [];
        for (const grp of dexGroups.values()) {
          const rOpts = Object.assign({}, commonOpts, { route: grp.frName });
          let prevOpen = computeChapterWeather(grp.ch, slot, rOpts) === grp.when;
          for (let s = slot + 1; s <= maxSlot; s++) {
            const openNow = computeChapterWeather(grp.ch, s, rOpts) === grp.when;
            if (openNow && !prevOpen) {
              let endSlot = s + 1;
              while (endSlot <= maxSlot + 1 && computeChapterWeather(grp.ch, endSlot, rOpts) === grp.when) endSlot++;
              const startsAt = s * slotMs;
              const endsAt = endSlot * slotMs;
              const inMin = Math.max(1, Math.ceil((startsAt - nowMs) / 60000));
              const previewNames = grp.speciesIds.slice(0, 3).map(speciesName).join("、");
              const extraTxt = grp.speciesIds.length > 3 ? (" 等" + grp.speciesIds.length + "只") : "";
              dexWindows.push({
                startsAt,
                endsAt,
                inMin,
                slot: s,
                kind: "dex_weather",
                key: "dex:" + grp.ch + ":" + grp.frName + ":" + grp.when,
                megaId: null,
                chapter: grp.ch,
                when: grp.when,
                title: "图鉴天气（" + weatherLabelZh(grp.when) + "）：" + previewNames + extraTxt,
                routeZh: grp.routeZh,
                route: grp.reg + ":" + grp.frName,
                speciesIds: grp.speciesIds,
                missingCount: grp.speciesIds.length,
                completed: false,
                locked: !ignoreLocks && grp.ch > unlocked
              });
              break;
            }
            prevOpen = openNow;
          }
        }
        dexWindows.sort((a, b) =>
          a.startsAt - b.startsAt ||
          b.missingCount - a.missingCount ||
          a.chapter - b.chapter ||
          String(a.key).localeCompare(String(b.key))
        );
        for (const dw of dexWindows.slice(0, maxDexWindows)) {
          upcomingWindows.push(dw);
        }
      }
    }

    const KIND_RANK = { mega_raid: 0, spot_mega: 1, wild_mega: 2, dex_weather: 3 };
    upcomingWindows.sort((a, b) =>
      a.startsAt - b.startsAt ||
      a.inMin - b.inMin ||
      ((KIND_RANK[a.kind] ?? 9) - (KIND_RANK[b.kind] ?? 9)) ||
      String(a.key).localeCompare(String(b.key))
    );

    return {
      slot,
      slotEndsAt,
      remainingMinInSlot,
      generatedAt: nowMs,
      isDeterministic: true,
      forecastHours,
      weather,
      routeWeather,
      activeRaids,
      upcomingWindows
    };
  }

  return Object.freeze({
    CORE_VERSION,
    META,
    version: META.version,
    coreVersion: CORE_VERSION,
    bundle: META.bundle,
    schema: META.schema,
    PITY_CONSTANTS,
    MEGA_PITY_CONFIG,
    REGIONS,
    REGION_NAME_TO_KEY,
    MEGAS,
    MEGA_STONES,
    MEGA_LEGEND_RAIDS,
    MEGAS_BY_KEY,
    MEGAS_BY_ID,
    MEGA_ID_SET,
    SUPREME_MEGA_IDS,
    TUESDAY_RAID_ROTATION,
    wildPityFrom,
    wildPityRate,
    dropWins,
    wildHordeDropRate,
    canWildMegaDropNow,
    spotPityRate,
    spotCooldownLeft,
    raidPityRate,
    GEODE_KEYS,
    resolveGeodeDry,
    geodePityRate,
    casinoPusherRemaining,
    pityCapDry,
    fixedRoll,
    resolveSaveSeed,
    resolveWildDry,
    resolveSpotDry,
    resolveTrialDry,
    predictNextWildRoll,
    predictNextSpotRoll,
    predictNextTrialRoll,
    predictStoneExactRolls,
    predictMegaPity,
    computeStandbyCountdown,
    UNOWN_FORM_IDS,
    UNOWN_FORM_SET,
    CASINO_ONLY_IDS,
    CASINO_SPECS,
    SPECIAL_BASE_SPECS,
    NO_EGG_IDS,
    QUEST_EGG_IDS,
    NO_EGG_FORM_IDS,
    ROAMER_SPECS,
    ROAMER_BY_ID,
    STATIC_LEGEND_IDS,
    STATIC_MYTHICAL_IDS,
    LEGEND_IDS,
    QUEST_SPECIES_IDS,
    QUEST_CHAINS,
    BERRY_SYNERGY,
    EVO_CONDS,
    FOSSIL_IDS,
    PURE_BABY_IDS,
    BABY_IDS,
    SHINY_DEX_EXCLUDED,
    SPECIES_NAMES,
    FORM_NAMES,
    GHOST_SPECIES_IDS,
    KALOS_FIRE_WATER_IDS,
    LEVEL_EVOS,
    ITEM_EVOS,
    SPECIES_ROUTES,
    SPECIES_CAPTURE,
    SPECIES_TIERS,
    isUnownFormId,
    isMegaId,
    baseSpeciesId,
    speciesName,
    regionOfSpecies,
    normalizeTier,
    isCompatibleBundle,
    unpackSave,
    parseClockOffset,
    getLocalTimeInfo,
    getParisTimeInfo,
    WEATHER_CONFIG,
    MEGA_CHAPTER_NATURAL_WEATHERS,
    MEGA_CHAPTER_RAIDS,
    MEGA_CHAPTER_BY_KEY,
    MEGA_CHAPTER_BY_CHAPTER,
    CHAPTER_WEATHER_PROFILES,
    ZH_ROUTE_WEATHER_MAP,
    weatherHash,
    isMegaChapterRaidBaseRoll,
    rollNaturalChapterWeather,
    isMegaChapterNaturalWeatherSlot,
    isMegaChapterRaidCoreSlot,
    hasRowapRoamAtSlot,
    isMegaChapterRaidSlot,
    climateOfRoute,
    isNightSlot,
    computeChapterWeather,
    computeLiveWorld
  });
});
