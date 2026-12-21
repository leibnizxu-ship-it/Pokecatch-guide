// Supplemental static data extracted from Phase 1 plugin dumps (read-only sources).
// Authoritative core game tables remain in model-data.js (v0.6.292, build 34d9d7d808).
(function (root, factory) {
  "use strict";
  const data = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = data;
  if (root) root.PLUGIN_EXTRA_DATA = data;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  return {
  "meta": {
    "sourceAntiDisconnect": "伊布助手 v1.226 (build c8fb8b2e96 / underground app.73dc76a357.js v0.6.01)",
    "sourceHelper": "PokeCatch-Helper v2.6.4 (tracks up to v0.6.0 + live bundle reader)",
    "repoModelVersion": "0.6.292 (build 34d9d7d808, 2026-12-21)",
    "generatedNote": "Read-only supplemental reference extracted from Phase 1 plugin dumps + v0.6.292 Kalos fixes. Does NOT override authoritative repo model-data.js tables.",
    "excludedPluginBugs": [
      "AD/items-data.js itemFr leaked 2 non-item type keys (fr: \"Normal\", color: \"#A8A77A\") — excluded.",
      "AD/items-data.js SOUL mismatch: once=\"spiritomb\" (#442 花岩怪) vs mon=479 (Rotom/洛托姆) — excluded.",
      "AD/mega-data.js only covers 36 mega stones vs repo model-data.js 50 megas — repo table retained as authoritative."
    ]
  },
  "missingEvolutions": {
    "count": 90,
    "list": [
      {
        "from": 172,
        "fromName": "皮丘",
        "to": 25,
        "toName": "皮卡丘",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 25,
        "fromName": "皮卡丘",
        "to": 26,
        "toName": "雷丘",
        "level": 0,
        "item": "thunder-stone",
        "itemZh": "雷之石",
        "party": 0
      },
      {
        "from": 30,
        "fromName": "尼多娜",
        "to": 31,
        "toName": "尼多后",
        "level": 0,
        "item": "moon-stone",
        "itemZh": "月之石",
        "party": 0
      },
      {
        "from": 33,
        "fromName": "尼多力诺",
        "to": 34,
        "toName": "尼多王",
        "level": 0,
        "item": "moon-stone",
        "itemZh": "月之石",
        "party": 0
      },
      {
        "from": 173,
        "fromName": "皮宝宝",
        "to": 35,
        "toName": "皮皮",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 35,
        "fromName": "皮皮",
        "to": 36,
        "toName": "皮可西",
        "level": 0,
        "item": "moon-stone",
        "itemZh": "月之石",
        "party": 0
      },
      {
        "from": 37,
        "fromName": "六尾",
        "to": 38,
        "toName": "九尾",
        "level": 0,
        "item": "fire-stone",
        "itemZh": "火之石",
        "party": 0
      },
      {
        "from": 174,
        "fromName": "宝宝丁",
        "to": 39,
        "toName": "胖丁",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 39,
        "fromName": "胖丁",
        "to": 40,
        "toName": "胖可丁",
        "level": 0,
        "item": "moon-stone",
        "itemZh": "月之石",
        "party": 0
      },
      {
        "from": 44,
        "fromName": "臭臭花",
        "to": 45,
        "toName": "霸王花",
        "level": 0,
        "item": "leaf-stone",
        "itemZh": "叶之石",
        "party": 0
      },
      {
        "from": 58,
        "fromName": "卡蒂狗",
        "to": 59,
        "toName": "风速狗",
        "level": 0,
        "item": "fire-stone",
        "itemZh": "火之石",
        "party": 0
      },
      {
        "from": 61,
        "fromName": "蚊香君",
        "to": 62,
        "toName": "蚊香泳士",
        "level": 0,
        "item": "water-stone",
        "itemZh": "水之石",
        "party": 0
      },
      {
        "from": 64,
        "fromName": "勇基拉",
        "to": 65,
        "toName": "胡地",
        "level": 0,
        "item": "link-cable",
        "itemZh": "连接线",
        "party": 0
      },
      {
        "from": 67,
        "fromName": "豪力",
        "to": 68,
        "toName": "怪力",
        "level": 0,
        "item": "link-cable",
        "itemZh": "连接线",
        "party": 0
      },
      {
        "from": 70,
        "fromName": "口呆花",
        "to": 71,
        "toName": "大食花",
        "level": 0,
        "item": "leaf-stone",
        "itemZh": "叶之石",
        "party": 0
      },
      {
        "from": 75,
        "fromName": "隆隆石",
        "to": 76,
        "toName": "隆隆岩",
        "level": 0,
        "item": "link-cable",
        "itemZh": "连接线",
        "party": 0
      },
      {
        "from": 90,
        "fromName": "大舌贝",
        "to": 91,
        "toName": "刺甲贝",
        "level": 0,
        "item": "water-stone",
        "itemZh": "水之石",
        "party": 0
      },
      {
        "from": 93,
        "fromName": "鬼斯通",
        "to": 94,
        "toName": "耿鬼",
        "level": 0,
        "item": "link-cable",
        "itemZh": "连接线",
        "party": 0
      },
      {
        "from": 102,
        "fromName": "蛋蛋",
        "to": 103,
        "toName": "椰蛋树",
        "level": 0,
        "item": "leaf-stone",
        "itemZh": "叶之石",
        "party": 0
      },
      {
        "from": 440,
        "fromName": "小福蛋",
        "to": 113,
        "toName": "吉利蛋",
        "level": 0,
        "item": "oval-stone",
        "itemZh": "浑圆之石",
        "party": 0
      },
      {
        "from": 120,
        "fromName": "海星星",
        "to": 121,
        "toName": "宝石海星",
        "level": 0,
        "item": "water-stone",
        "itemZh": "水之石",
        "party": 0
      },
      {
        "from": 133,
        "fromName": "伊布",
        "to": 134,
        "toName": "水伊布",
        "level": 0,
        "item": "water-stone",
        "itemZh": "水之石",
        "party": 0
      },
      {
        "from": 133,
        "fromName": "伊布",
        "to": 135,
        "toName": "雷伊布",
        "level": 0,
        "item": "thunder-stone",
        "itemZh": "雷之石",
        "party": 0
      },
      {
        "from": 133,
        "fromName": "伊布",
        "to": 136,
        "toName": "火伊布",
        "level": 0,
        "item": "fire-stone",
        "itemZh": "火之石",
        "party": 0
      },
      {
        "from": 446,
        "fromName": "小卡比兽",
        "to": 143,
        "toName": "卡比兽",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 42,
        "fromName": "大嘴蝠",
        "to": 169,
        "toName": "叉字蝠",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 175,
        "fromName": "波克比",
        "to": 176,
        "toName": "波克基古",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 44,
        "fromName": "臭臭花",
        "to": 182,
        "toName": "美丽花",
        "level": 0,
        "item": "sun-stone",
        "itemZh": "日之石",
        "party": 0
      },
      {
        "from": 298,
        "fromName": "露力丽",
        "to": 183,
        "toName": "玛力露",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 61,
        "fromName": "蚊香君",
        "to": 186,
        "toName": "蚊香蛙皇",
        "level": 0,
        "item": "kings-rock",
        "itemZh": "王者之证",
        "party": 0
      },
      {
        "from": 191,
        "fromName": "向日种子",
        "to": 192,
        "toName": "向日花怪",
        "level": 0,
        "item": "sun-stone",
        "itemZh": "日之石",
        "party": 0
      },
      {
        "from": 133,
        "fromName": "伊布",
        "to": 196,
        "toName": "太阳伊布",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 133,
        "fromName": "伊布",
        "to": 197,
        "toName": "月亮伊布",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 79,
        "fromName": "呆呆兽",
        "to": 199,
        "toName": "呆呆王",
        "level": 0,
        "item": "kings-rock",
        "itemZh": "王者之证",
        "party": 0
      },
      {
        "from": 95,
        "fromName": "大岩蛇",
        "to": 208,
        "toName": "大钢蛇",
        "level": 0,
        "item": "metal-coat",
        "itemZh": "金属膜",
        "party": 0
      },
      {
        "from": 123,
        "fromName": "飞天螳螂",
        "to": 212,
        "toName": "巨钳螳螂",
        "level": 0,
        "item": "metal-coat",
        "itemZh": "金属膜",
        "party": 0
      },
      {
        "from": 458,
        "fromName": "小球飞鱼",
        "to": 226,
        "toName": "巨翅飞鱼",
        "level": 1,
        "item": null,
        "itemZh": null,
        "party": 223
      },
      {
        "from": 117,
        "fromName": "海刺龙",
        "to": 230,
        "toName": "刺龙王",
        "level": 0,
        "item": "dragon-scale",
        "itemZh": "龙之鳞片",
        "party": 0
      },
      {
        "from": 113,
        "fromName": "吉利蛋",
        "to": 242,
        "toName": "幸福蛋",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 271,
        "fromName": "莲帽小童",
        "to": 272,
        "toName": "乐天河童",
        "level": 0,
        "item": "water-stone",
        "itemZh": "水之石",
        "party": 0
      },
      {
        "from": 274,
        "fromName": "长鼻叶",
        "to": 275,
        "toName": "狡猾天狗",
        "level": 0,
        "item": "leaf-stone",
        "itemZh": "叶之石",
        "party": 0
      },
      {
        "from": 290,
        "fromName": "土居忍士",
        "to": 292,
        "toName": "脱壳忍者",
        "level": 0,
        "item": "shed-shell",
        "itemZh": "美丽空壳",
        "party": 0
      },
      {
        "from": 300,
        "fromName": "向尾喵",
        "to": 301,
        "toName": "优雅猫",
        "level": 0,
        "item": "moon-stone",
        "itemZh": "月之石",
        "party": 0
      },
      {
        "from": 406,
        "fromName": "含羞苞",
        "to": 315,
        "toName": "毒蔷薇",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 349,
        "fromName": "丑丑鱼",
        "to": 350,
        "toName": "美纳斯",
        "level": 0,
        "item": "prism-scale",
        "itemZh": "美丽鳞片",
        "party": 0
      },
      {
        "from": 433,
        "fromName": "铃铛响",
        "to": 358,
        "toName": "风铃铃",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 366,
        "fromName": "珍珠贝",
        "to": 367,
        "toName": "猎斑鱼",
        "level": 0,
        "item": "deep-sea-tooth",
        "itemZh": "深海之牙",
        "party": 0
      },
      {
        "from": 366,
        "fromName": "珍珠贝",
        "to": 368,
        "toName": "樱花鱼",
        "level": 0,
        "item": "deep-sea-scale",
        "itemZh": "深海鳞片",
        "party": 0
      },
      {
        "from": 315,
        "fromName": "毒蔷薇",
        "to": 407,
        "toName": "罗丝雷朵",
        "level": 0,
        "item": "shiny-stone",
        "itemZh": "光之石",
        "party": 0
      },
      {
        "from": 427,
        "fromName": "卷卷耳",
        "to": 428,
        "toName": "长耳兔",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 200,
        "fromName": "梦妖",
        "to": 429,
        "toName": "梦妖魔",
        "level": 0,
        "item": "dusk-stone",
        "itemZh": "暗之石",
        "party": 0
      },
      {
        "from": 198,
        "fromName": "黑暗鸦",
        "to": 430,
        "toName": "乌鸦头头",
        "level": 0,
        "item": "dusk-stone",
        "itemZh": "暗之石",
        "party": 0
      },
      {
        "from": 447,
        "fromName": "利欧路",
        "to": 448,
        "toName": "路卡利欧",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 215,
        "fromName": "狃拉",
        "to": 461,
        "toName": "玛狃拉",
        "level": 0,
        "item": "razor-claw",
        "itemZh": "锐利之爪",
        "party": 0
      },
      {
        "from": 82,
        "fromName": "三合一磁怪",
        "to": 462,
        "toName": "自爆磁怪",
        "level": 0,
        "item": "thunder-stone",
        "itemZh": "雷之石",
        "party": 0
      },
      {
        "from": 112,
        "fromName": "钻角犀兽",
        "to": 464,
        "toName": "超甲狂犀",
        "level": 0,
        "item": "protector",
        "itemZh": "护具",
        "party": 0
      },
      {
        "from": 125,
        "fromName": "电击兽",
        "to": 466,
        "toName": "电击魔兽",
        "level": 0,
        "item": "electirizer",
        "itemZh": "电力增幅器",
        "party": 0
      },
      {
        "from": 126,
        "fromName": "鸭嘴火兽",
        "to": 467,
        "toName": "鸭嘴炎兽",
        "level": 0,
        "item": "magmarizer",
        "itemZh": "熔岩增幅器",
        "party": 0
      },
      {
        "from": 176,
        "fromName": "波克基古",
        "to": 468,
        "toName": "波克基斯",
        "level": 0,
        "item": "shiny-stone",
        "itemZh": "光之石",
        "party": 0
      },
      {
        "from": 133,
        "fromName": "伊布",
        "to": 470,
        "toName": "叶伊布",
        "level": 0,
        "item": "leaf-stone",
        "itemZh": "叶之石",
        "party": 0
      },
      {
        "from": 133,
        "fromName": "伊布",
        "to": 471,
        "toName": "冰伊布",
        "level": 0,
        "item": "ice-stone",
        "itemZh": "冰之石",
        "party": 0
      },
      {
        "from": 207,
        "fromName": "天蝎",
        "to": 472,
        "toName": "天蝎王",
        "level": 0,
        "item": "razor-fang",
        "itemZh": "锐利之牙",
        "party": 0
      },
      {
        "from": 281,
        "fromName": "奇鲁莉安",
        "to": 475,
        "toName": "艾路雷朵",
        "level": 0,
        "item": "dawn-stone",
        "itemZh": "觉醒之石",
        "party": 0
      },
      {
        "from": 299,
        "fromName": "朝北鼻",
        "to": 476,
        "toName": "大朝北鼻",
        "level": 0,
        "item": "thunder-stone",
        "itemZh": "雷之石",
        "party": 0
      },
      {
        "from": 356,
        "fromName": "彷徨夜灵",
        "to": 477,
        "toName": "黑夜魔灵",
        "level": 0,
        "item": "reaper-cloth",
        "itemZh": "灵界之布",
        "party": 0
      },
      {
        "from": 361,
        "fromName": "雪童子",
        "to": 478,
        "toName": "雪妖女",
        "level": 0,
        "item": "dawn-stone",
        "itemZh": "觉醒之石",
        "party": 0
      },
      {
        "from": 511,
        "fromName": "花椰猴",
        "to": 512,
        "toName": "花椰猿",
        "level": 0,
        "item": "leaf-stone",
        "itemZh": "叶之石",
        "party": 0
      },
      {
        "from": 513,
        "fromName": "爆香猴",
        "to": 514,
        "toName": "爆香猿",
        "level": 0,
        "item": "fire-stone",
        "itemZh": "火之石",
        "party": 0
      },
      {
        "from": 515,
        "fromName": "冷水猴",
        "to": 516,
        "toName": "冷水猿",
        "level": 0,
        "item": "water-stone",
        "itemZh": "水之石",
        "party": 0
      },
      {
        "from": 517,
        "fromName": "食梦梦",
        "to": 518,
        "toName": "梦梦蚀",
        "level": 0,
        "item": "moon-stone",
        "itemZh": "月之石",
        "party": 0
      },
      {
        "from": 525,
        "fromName": "地幔岩",
        "to": 526,
        "toName": "庞岩怪",
        "level": 0,
        "item": "link-cable",
        "itemZh": "连接线",
        "party": 0
      },
      {
        "from": 527,
        "fromName": "滚滚蝙蝠",
        "to": 528,
        "toName": "心蝙蝠",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 533,
        "fromName": "铁骨土人",
        "to": 534,
        "toName": "修建老匠",
        "level": 0,
        "item": "link-cable",
        "itemZh": "连接线",
        "party": 0
      },
      {
        "from": 541,
        "fromName": "宝包茧",
        "to": 542,
        "toName": "保姆虫",
        "level": 0,
        "item": "soothe-bell",
        "itemZh": "安抚之铃",
        "party": 0
      },
      {
        "from": 546,
        "fromName": "木棉球",
        "to": 547,
        "toName": "风妖精",
        "level": 0,
        "item": "sun-stone",
        "itemZh": "日之石",
        "party": 0
      },
      {
        "from": 548,
        "fromName": "百合根娃娃",
        "to": 549,
        "toName": "裙儿小姐",
        "level": 0,
        "item": "sun-stone",
        "itemZh": "日之石",
        "party": 0
      },
      {
        "from": 572,
        "fromName": "泡沫栗鼠",
        "to": 573,
        "toName": "奇诺栗鼠",
        "level": 0,
        "item": "shiny-stone",
        "itemZh": "光之石",
        "party": 0
      },
      {
        "from": 588,
        "fromName": "盖盖虫",
        "to": 589,
        "toName": "骑士蜗牛",
        "level": 1,
        "item": null,
        "itemZh": null,
        "party": 616
      },
      {
        "from": 603,
        "fromName": "麻麻鳗",
        "to": 604,
        "toName": "麻麻鳗鱼王",
        "level": 0,
        "item": "thunder-stone",
        "itemZh": "雷之石",
        "party": 0
      },
      {
        "from": 608,
        "fromName": "灯火幽灵",
        "to": 609,
        "toName": "水晶灯火灵",
        "level": 0,
        "item": "dusk-stone",
        "itemZh": "暗之石",
        "party": 0
      },
      {
        "from": 616,
        "fromName": "小嘴蜗",
        "to": 617,
        "toName": "敏捷虫",
        "level": 1,
        "item": null,
        "itemZh": null,
        "party": 588
      },
      {
        "from": 670,
        "fromName": "花叶蒂",
        "to": 671,
        "toName": "花洁夫人",
        "level": 0,
        "item": "shiny-stone",
        "itemZh": "光之石",
        "party": 0
      },
      {
        "from": 680,
        "fromName": "双剑鞘",
        "to": 681,
        "toName": "坚盾剑怪",
        "level": 0,
        "item": "dusk-stone",
        "itemZh": "暗之石",
        "party": 0
      },
      {
        "from": 682,
        "fromName": "粉香香",
        "to": 683,
        "toName": "芳香精",
        "level": 0,
        "item": "sachet",
        "itemZh": "香袋",
        "party": 0
      },
      {
        "from": 684,
        "fromName": "绵绵泡芙",
        "to": 685,
        "toName": "胖甜妮",
        "level": 0,
        "item": "whipped-dream",
        "itemZh": "泡沫奶油",
        "party": 0
      },
      {
        "from": 694,
        "fromName": "伞电蜥",
        "to": 695,
        "toName": "光电伞蜥",
        "level": 0,
        "item": "sun-stone",
        "itemZh": "日之石",
        "party": 0
      },
      {
        "from": 133,
        "fromName": "伊布",
        "to": 700,
        "toName": "仙子伊布",
        "level": 0,
        "item": "shiny-stone",
        "itemZh": "光之石",
        "party": 0
      },
      {
        "from": 705,
        "fromName": "黏美儿",
        "to": 706,
        "toName": "黏美龙",
        "level": 50,
        "item": null,
        "itemZh": null,
        "party": 0
      },
      {
        "from": 708,
        "fromName": "小木灵",
        "to": 709,
        "toName": "朽木妖",
        "level": 0,
        "item": "link-cable",
        "itemZh": "连接线",
        "party": 0
      },
      {
        "from": 710,
        "fromName": "南瓜精",
        "to": 711,
        "toName": "南瓜怪人",
        "level": 0,
        "item": "link-cable",
        "itemZh": "连接线",
        "party": 0
      }
    ],
    "evoItemsCount": 34,
    "evoItems": {
      "thunder-stone": "雷之石",
      "moon-stone": "月之石",
      "fire-stone": "火之石",
      "soothe-bell": "安抚之铃",
      "leaf-stone": "叶之石",
      "sun-stone": "日之石",
      "water-stone": "水之石",
      "kings-rock": "王者之证",
      "link-cable": "连接线",
      "metal-coat": "金属膜",
      "protector": "护具",
      "dragon-scale": "龙之鳞片",
      "electirizer": "电力增幅器",
      "magmarizer": "熔岩增幅器",
      "ice-stone": "冰之石",
      "up-grade": "升级数据",
      "shiny-stone": "光之石",
      "dusk-stone": "暗之石",
      "razor-fang": "锐利之牙",
      "razor-claw": "锐利之爪",
      "dawn-stone": "觉醒之石",
      "shed-shell": "美丽空壳",
      "prism-scale": "美丽鳞片",
      "reaper-cloth": "灵界之布",
      "deep-sea-tooth": "深海之牙",
      "deep-sea-scale": "深海鳞片",
      "oval-stone": "浑圆之石",
      "poke-ball": "精灵球",
      "master-ball": "大师球",
      "great-ball": "超级球",
      "rare-candy": "神奇糖果",
      "ultra-ball": "高级球",
      "sachet": "香袋",
      "whipped-dream": "泡沫奶油"
    }
  },
  "missingRoutes": {
    "count": 84,
    "repoOnlyCount": 8,
    "repoOnlyIds": [
      172,
      182,
      458,
      479,
      555,
      666,
      691,
      693
    ],
    "list": [
      {
        "id": 3,
        "name": "妙蛙花",
        "rg": "kanto",
        "spawns": [
          {
            "ch": 7,
            "step": 3,
            "label": "常青森林",
            "pct": 0.0028,
            "min": 66,
            "max": 67
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 18,
        "name": "大比鸟",
        "rg": "kanto",
        "spawns": [
          {
            "ch": 3,
            "step": 4,
            "label": "8号道路",
            "pct": 0.0116,
            "min": 34,
            "max": 36
          },
          {
            "ch": 3,
            "step": 5,
            "label": "7号道路",
            "pct": 0.0138,
            "min": 36,
            "max": 37
          },
          {
            "ch": 4,
            "step": 4,
            "label": "12-13号道路",
            "pct": 0.0139,
            "min": 40,
            "max": 42
          },
          {
            "ch": 4,
            "step": 5,
            "label": "14-15号道路",
            "pct": 0.0362,
            "min": 42,
            "max": 43
          },
          {
            "ch": 5,
            "step": 4,
            "label": "7-8号道路",
            "pct": 0.0133,
            "min": 50,
            "max": 51
          },
          {
            "ch": 7,
            "step": 0,
            "label": "21号道路",
            "pct": 0.0313,
            "min": 62,
            "max": 64
          },
          {
            "ch": 7,
            "step": 2,
            "label": "1号道路",
            "pct": 0.0275,
            "min": 64,
            "max": 66
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0003,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 57,
        "name": "火暴猴",
        "rg": "kanto",
        "spawns": [
          {
            "ch": 3,
            "step": 4,
            "label": "8号道路",
            "pct": 0.049,
            "min": 34,
            "max": 36
          },
          {
            "ch": 3,
            "step": 5,
            "label": "7号道路",
            "pct": 0.0526,
            "min": 36,
            "max": 37
          },
          {
            "ch": 5,
            "step": 4,
            "label": "7-8号道路",
            "pct": 0.0507,
            "min": 50,
            "max": 51
          },
          {
            "ch": 20,
            "step": 0,
            "label": "42号道路",
            "pct": 0.0612,
            "min": 54,
            "max": 55
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 97,
        "name": "引梦貘人",
        "rg": "kanto",
        "spawns": [
          {
            "ch": 2,
            "step": 4,
            "label": "11号道路",
            "pct": 0.0765,
            "min": 27,
            "max": 28,
            "only": 1
          },
          {
            "ch": 16,
            "step": 1,
            "label": "34号道路",
            "pct": 0.0548,
            "min": 26,
            "max": 27,
            "only": 1
          },
          {
            "ch": 16,
            "step": 6,
            "label": "35号道路",
            "pct": 0.0416,
            "min": 27,
            "max": 29,
            "only": 1
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0007,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 149,
        "name": "快龙",
        "rg": "kanto",
        "spawns": [
          {
            "ch": 23,
            "step": 4,
            "label": "龙之洞",
            "pct": 0.0123,
            "min": 68,
            "max": 69
          },
          {
            "ch": 95,
            "step": 3,
            "label": "21号道路",
            "pct": 0.0017,
            "min": 69,
            "max": 72
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 153,
        "name": "月桂叶",
        "rg": "johto",
        "spawns": [
          {
            "ch": 16,
            "step": 0,
            "label": "桐树林",
            "pct": 0.0157,
            "min": 24,
            "max": 26
          },
          {
            "ch": 23,
            "step": 0,
            "label": "44号道路",
            "pct": 0.0019,
            "min": 66,
            "max": 67
          }
        ]
      },
      {
        "id": 159,
        "name": "蓝鳄",
        "rg": "johto",
        "spawns": [
          {
            "ch": 16,
            "step": 6,
            "label": "35号道路",
            "pct": 0.008,
            "min": 27,
            "max": 29,
            "only": 1
          }
        ]
      },
      {
        "id": 166,
        "name": "安瓢虫",
        "rg": "johto",
        "spawns": [
          {
            "ch": 16,
            "step": 6,
            "label": "35号道路",
            "pct": 0.0183,
            "min": 27,
            "max": 29
          },
          {
            "ch": 17,
            "step": 0,
            "label": "自然公园",
            "pct": 0.039,
            "min": 30,
            "max": 32
          },
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.0354,
            "min": 25,
            "max": 26
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 181,
        "name": "电龙",
        "rg": "johto",
        "spawns": [
          {
            "ch": 17,
            "step": 4,
            "label": "37号道路",
            "pct": 0.0046,
            "min": 34,
            "max": 35,
            "only": 1
          },
          {
            "ch": 20,
            "step": 0,
            "label": "42号道路",
            "pct": 0.007,
            "min": 54,
            "max": 55
          },
          {
            "ch": 20,
            "step": 6,
            "label": "43号道路",
            "pct": 0.0639,
            "min": 56,
            "max": 57
          },
          {
            "ch": 21,
            "step": 0,
            "label": "43号道路",
            "pct": 0.0639,
            "min": 58,
            "max": 59
          },
          {
            "ch": 23,
            "step": 0,
            "label": "44号道路",
            "pct": 0.0036,
            "min": 66,
            "max": 67,
            "only": 1
          },
          {
            "ch": 23,
            "step": 3,
            "label": "45-46号道路",
            "pct": 0.0034,
            "min": 68,
            "max": 69,
            "only": 1
          },
          {
            "ch": 89,
            "step": 4,
            "label": "12号道路",
            "pct": 0.0082,
            "min": 37,
            "max": 38
          }
        ]
      },
      {
        "id": 188,
        "name": "毽子花",
        "rg": "johto",
        "spawns": [
          {
            "ch": 15,
            "step": 3,
            "label": "33号道路",
            "pct": 0.0739,
            "min": 20,
            "max": 22
          },
          {
            "ch": 83,
            "step": 11,
            "label": "白森林",
            "pct": 0.02022654,
            "min": 95,
            "max": 96
          },
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.0212,
            "min": 25,
            "max": 26
          }
        ]
      },
      {
        "id": 189,
        "name": "毽子棉",
        "rg": "johto",
        "spawns": [
          {
            "ch": 83,
            "step": 11,
            "label": "白森林",
            "pct": 0.00404531,
            "min": 95,
            "max": 96
          }
        ]
      },
      {
        "id": 210,
        "name": "布鲁皇",
        "rg": "johto",
        "spawns": [
          {
            "ch": 18,
            "step": 0,
            "label": "38号道路",
            "pct": 0.0199,
            "min": 38,
            "max": 40
          },
          {
            "ch": 88,
            "step": 0,
            "label": "10号道路",
            "pct": 0.0176,
            "min": 32,
            "max": 33
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 229,
        "name": "黑鲁加",
        "rg": "johto",
        "spawns": [
          {
            "ch": 52,
            "step": 1,
            "label": "214号道路",
            "pct": 0.0321,
            "min": 32,
            "max": 33,
            "only": 1
          },
          {
            "ch": 52,
            "step": 4,
            "label": "立志湖畔",
            "pct": 0.0242,
            "min": 33,
            "max": 34
          },
          {
            "ch": 88,
            "step": 0,
            "label": "10号道路",
            "pct": 0.029,
            "min": 32,
            "max": 33
          },
          {
            "ch": 88,
            "step": 2,
            "label": "11号道路",
            "pct": 0.0131,
            "min": 33,
            "max": 34
          },
          {
            "ch": 90,
            "step": 0,
            "label": "13号道路",
            "pct": 0.0123,
            "min": 42,
            "max": 43
          },
          {
            "ch": 90,
            "step": 3,
            "label": "13号道路（北）",
            "pct": 0.0123,
            "min": 44,
            "max": 45
          },
          {
            "ch": 92,
            "step": 1,
            "label": "16号道路",
            "pct": 0.0158,
            "min": 53,
            "max": 54
          },
          {
            "ch": 95,
            "step": 3,
            "label": "21号道路",
            "pct": 0.0141,
            "min": 69,
            "max": 70
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0166,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 248,
        "name": "班基拉斯",
        "rg": "johto",
        "spawns": [
          {
            "ch": 22,
            "step": 0,
            "label": "满金市",
            "pct": 0.0009,
            "min": 62,
            "max": 63
          },
          {
            "ch": 22,
            "step": 1,
            "label": "地下室",
            "pct": 0.0009,
            "min": 63,
            "max": 64
          },
          {
            "ch": 22,
            "step": 2,
            "label": "广播塔",
            "pct": 0.0009,
            "min": 64,
            "max": 65
          },
          {
            "ch": 30,
            "step": 4,
            "label": "白银山",
            "pct": 0.0006,
            "min": 95,
            "max": 97
          },
          {
            "ch": 30,
            "step": 5,
            "label": "山顶",
            "pct": 0.0046,
            "min": 97,
            "max": 99
          },
          {
            "ch": 83,
            "step": 10,
            "label": "15号道路",
            "pct": 0.01475159,
            "min": 97,
            "max": 98
          },
          {
            "ch": 94,
            "step": 0,
            "label": "18号道路",
            "pct": 0.001,
            "min": 62,
            "max": 63
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0001,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 253,
        "name": "森林蜥蜴",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 37,
            "step": 2,
            "label": "119号道路",
            "pct": 0.0129,
            "min": 44,
            "max": 45
          }
        ]
      },
      {
        "id": 256,
        "name": "力壮鸡",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 34,
            "step": 3,
            "label": "火焰小径",
            "pct": 0.0081,
            "min": 29,
            "max": 30
          }
        ]
      },
      {
        "id": 259,
        "name": "沼跃鱼",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 36,
            "step": 8,
            "label": "104号道路",
            "pct": 0.012,
            "min": 40,
            "max": 41,
            "only": 1
          },
          {
            "ch": 37,
            "step": 6,
            "label": "120号道路",
            "pct": 0.0102,
            "min": 45,
            "max": 46,
            "only": 1
          },
          {
            "ch": 41,
            "step": 2,
            "label": "127号道路",
            "pct": 0.0045,
            "min": 64,
            "max": 65,
            "only": 1
          }
        ]
      },
      {
        "id": 264,
        "name": "直冲熊",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 33,
            "step": 5,
            "label": "110号道路",
            "pct": 0.0444,
            "min": 25,
            "max": 26
          },
          {
            "ch": 34,
            "step": 0,
            "label": "117号道路",
            "pct": 0.0541,
            "min": 27,
            "max": 28
          },
          {
            "ch": 36,
            "step": 8,
            "label": "104号道路",
            "pct": 0.0444,
            "min": 40,
            "max": 41
          },
          {
            "ch": 37,
            "step": 0,
            "label": "118号道路",
            "pct": 0.0519,
            "min": 42,
            "max": 43
          },
          {
            "ch": 37,
            "step": 1,
            "label": "123号道路",
            "pct": 0.0797,
            "min": 43,
            "max": 44
          },
          {
            "ch": 37,
            "step": 2,
            "label": "119号道路",
            "pct": 0.0907,
            "min": 44,
            "max": 45
          },
          {
            "ch": 37,
            "step": 6,
            "label": "120号道路",
            "pct": 0.0612,
            "min": 45,
            "max": 46
          },
          {
            "ch": 38,
            "step": 0,
            "label": "121号道路",
            "pct": 0.0607,
            "min": 47,
            "max": 48
          }
        ]
      },
      {
        "id": 282,
        "name": "沙奈朵",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 52,
            "step": 12,
            "label": "212号道路（北）",
            "pct": 0.0158,
            "min": 36,
            "max": 37
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 291,
        "name": "铁面忍者",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 86,
            "step": 3,
            "label": "6号道路",
            "pct": 0.0207,
            "min": 23,
            "max": 24
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 295,
        "name": "爆音怪",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 36,
            "step": 5,
            "label": "卡绿隧道",
            "pct": 0.04,
            "min": 39,
            "max": 40
          },
          {
            "ch": 42,
            "step": 2,
            "label": "冠军之路",
            "pct": 0.0042,
            "min": 69,
            "max": 71
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 306,
        "name": "波士可多拉",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 42,
            "step": 2,
            "label": "冠军之路",
            "pct": 0.0052,
            "min": 69,
            "max": 71
          },
          {
            "ch": 94,
            "step": 0,
            "label": "18号道路",
            "pct": 0.0052,
            "min": 64,
            "max": 65
          },
          {
            "ch": 101,
            "step": 4,
            "label": "终结洞窟",
            "pct": 0.013,
            "min": 95,
            "max": 99
          },
          {
            "ch": 101,
            "step": 6,
            "label": "终结洞窟（深处）",
            "pct": 0.013,
            "min": 97,
            "max": 100
          }
        ]
      },
      {
        "id": 321,
        "name": "吼鲸王",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 38,
            "step": 0,
            "label": "121号道路",
            "pct": 0.0162,
            "min": 47,
            "max": 48
          },
          {
            "ch": 38,
            "step": 3,
            "label": "122号道路",
            "pct": 0.0329,
            "min": 48,
            "max": 49
          },
          {
            "ch": 39,
            "step": 0,
            "label": "124号道路",
            "pct": 0.0329,
            "min": 52,
            "max": 53
          },
          {
            "ch": 39,
            "step": 3,
            "label": "125号道路",
            "pct": 0.0277,
            "min": 53,
            "max": 54
          },
          {
            "ch": 39,
            "step": 4,
            "label": "浅滩洞穴",
            "pct": 0.0184,
            "min": 54,
            "max": 55
          },
          {
            "ch": 40,
            "step": 2,
            "label": "128号道路",
            "pct": 0.0283,
            "min": 58,
            "max": 59
          },
          {
            "ch": 40,
            "step": 4,
            "label": "海底洞窟",
            "pct": 0.0219,
            "min": 60,
            "max": 61
          },
          {
            "ch": 41,
            "step": 0,
            "label": "126号道路",
            "pct": 0.0329,
            "min": 62,
            "max": 63
          },
          {
            "ch": 41,
            "step": 2,
            "label": "127号道路",
            "pct": 0.0329,
            "min": 64,
            "max": 65
          },
          {
            "ch": 41,
            "step": 3,
            "label": "129-131号道路",
            "pct": 0.0454,
            "min": 64,
            "max": 65
          },
          {
            "ch": 41,
            "step": 5,
            "label": "132-134号道路",
            "pct": 0.0299,
            "min": 65,
            "max": 66
          },
          {
            "ch": 42,
            "step": 0,
            "label": "彩幽市",
            "pct": 0.0283,
            "min": 67,
            "max": 69
          }
        ]
      },
      {
        "id": 329,
        "name": "超音波幼虫",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 36,
            "step": 0,
            "label": "111号道路沙漠",
            "pct": 0.0632,
            "min": 37,
            "max": 38
          },
          {
            "ch": 36,
            "step": 1,
            "label": "幻影之塔",
            "pct": 0.1316,
            "min": 38,
            "max": 39
          },
          {
            "ch": 90,
            "step": 0,
            "label": "13号道路",
            "pct": 0.1224,
            "min": 42,
            "max": 43
          },
          {
            "ch": 90,
            "step": 3,
            "label": "13号道路（北）",
            "pct": 0.1163,
            "min": 44,
            "max": 45
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0017,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 330,
        "name": "沙漠蜻蜓",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 90,
            "step": 3,
            "label": "13号道路（北）",
            "pct": 0.0233,
            "min": 44,
            "max": 45
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0003,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 344,
        "name": "念力土偶",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 36,
            "step": 0,
            "label": "111号道路沙漠",
            "pct": 0.0526,
            "min": 37,
            "max": 38
          }
        ]
      },
      {
        "id": 362,
        "name": "冰鬼护",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 38,
            "step": 5,
            "label": "送神山山顶",
            "pct": 0.0205,
            "min": 50,
            "max": 51,
            "only": 1
          },
          {
            "ch": 39,
            "step": 5,
            "label": "冰之间",
            "pct": 0.0921,
            "min": 54,
            "max": 55
          },
          {
            "ch": 55,
            "step": 1,
            "label": "216号道路",
            "pct": 0.0324,
            "min": 48,
            "max": 49,
            "only": 1
          },
          {
            "ch": 55,
            "step": 2,
            "label": "217号道路",
            "pct": 0.0343,
            "min": 49,
            "max": 50,
            "only": 1
          },
          {
            "ch": 55,
            "step": 5,
            "label": "睿智湖畔",
            "pct": 0.0222,
            "min": 49,
            "max": 50,
            "only": 1
          },
          {
            "ch": 55,
            "step": 6,
            "label": "睿智湖",
            "pct": 0.031,
            "min": 50,
            "max": 51,
            "only": 1
          },
          {
            "ch": 92,
            "step": 7,
            "label": "17号道路",
            "pct": 0.0239,
            "min": 55,
            "max": 56
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 364,
        "name": "海魔狮",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 39,
            "step": 4,
            "label": "浅滩洞穴",
            "pct": 0.0875,
            "min": 54,
            "max": 55
          },
          {
            "ch": 39,
            "step": 5,
            "label": "冰之间",
            "pct": 0.1,
            "min": 54,
            "max": 55
          },
          {
            "ch": 65,
            "step": 2,
            "label": "226号水路",
            "pct": 0.0291,
            "min": 92,
            "max": 94
          },
          {
            "ch": 83,
            "step": 7,
            "label": "涟漪湾",
            "pct": 0.05352798,
            "min": 93,
            "max": 94
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0163,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 365,
        "name": "帝牙海狮",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 39,
            "step": 4,
            "label": "浅滩洞穴",
            "pct": 0.0175,
            "min": 54,
            "max": 55
          },
          {
            "ch": 39,
            "step": 5,
            "label": "冰之间",
            "pct": 0.02,
            "min": 54,
            "max": 55
          },
          {
            "ch": 65,
            "step": 2,
            "label": "226号水路",
            "pct": 0.0058,
            "min": 92,
            "max": 94
          },
          {
            "ch": 83,
            "step": 7,
            "label": "涟漪湾",
            "pct": 0.0107056,
            "min": 93,
            "max": 94
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0033,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 373,
        "name": "暴飞龙",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 376,
        "name": "巨金怪",
        "rg": "hoenn",
        "spawns": [
          {
            "ch": 83,
            "step": 16,
            "label": "巨人洞窟",
            "pct": 0.00552079,
            "min": 100,
            "max": 100
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 391,
        "name": "猛火猴",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 49,
            "step": 0,
            "label": "204号道路",
            "pct": 0.0086,
            "min": 16,
            "max": 17,
            "only": 1
          }
        ]
      },
      {
        "id": 398,
        "name": "姆克鹰",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 52,
            "step": 4,
            "label": "立志湖畔",
            "pct": 0.0363,
            "min": 33,
            "max": 34
          },
          {
            "ch": 52,
            "step": 10,
            "label": "自豪的后院",
            "pct": 0.0569,
            "min": 35,
            "max": 36
          },
          {
            "ch": 52,
            "step": 12,
            "label": "212号道路（北）",
            "pct": 0.0305,
            "min": 36,
            "max": 37
          },
          {
            "ch": 54,
            "step": 5,
            "label": "干涸的立志湖",
            "pct": 0.0367,
            "min": 44,
            "max": 45
          },
          {
            "ch": 54,
            "step": 6,
            "label": "心齐湖",
            "pct": 0.014,
            "min": 45,
            "max": 46
          },
          {
            "ch": 57,
            "step": 5,
            "label": "送行之泉",
            "pct": 0.011,
            "min": 60,
            "max": 61
          },
          {
            "ch": 88,
            "step": 2,
            "label": "11号道路",
            "pct": 0.0154,
            "min": 33,
            "max": 36
          }
        ]
      },
      {
        "id": 405,
        "name": "伦琴猫",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 58,
            "step": 5,
            "label": "222号道路",
            "pct": 0.0201,
            "min": 65,
            "max": 66,
            "only": 1
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 413,
        "name": "结草贵妇",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.0354,
            "min": 25,
            "max": 26
          }
        ]
      },
      {
        "id": 416,
        "name": "蜂女王",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 83,
            "step": 4,
            "label": "12号道路",
            "pct": 0.05601587,
            "min": 92,
            "max": 93
          },
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.0354,
            "min": 25,
            "max": 26
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 424,
        "name": "双尾怪手",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 432,
        "name": "东施喵",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 53,
            "step": 4,
            "label": "218号道路",
            "pct": 0.0269,
            "min": 40,
            "max": 41
          },
          {
            "ch": 58,
            "step": 5,
            "label": "222号道路",
            "pct": 0.036,
            "min": 65,
            "max": 66
          }
        ]
      },
      {
        "id": 445,
        "name": "烈咬陆鲨",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 463,
        "name": "大舌舔",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 95,
            "step": 5,
            "label": "冠军之路",
            "pct": 0.0119,
            "min": 69,
            "max": 70
          },
          {
            "ch": 95,
            "step": 7,
            "label": "冠军之路（山顶）",
            "pct": 0.0119,
            "min": 70,
            "max": 71
          }
        ]
      },
      {
        "id": 465,
        "name": "巨蔓藤",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 52,
            "step": 8,
            "label": "大湿地",
            "pct": 0.0128,
            "min": 34,
            "max": 35
          },
          {
            "ch": 83,
            "step": 5,
            "label": "13号道路",
            "pct": 0.03450819,
            "min": 92,
            "max": 93
          },
          {
            "ch": 83,
            "step": 11,
            "label": "白森林",
            "pct": 0.02129109,
            "min": 95,
            "max": 96
          },
          {
            "ch": 83,
            "step": 16,
            "label": "巨人洞窟",
            "pct": 0.02182028,
            "min": 98,
            "max": 99
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 469,
        "name": "远古巨蜓",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 52,
            "step": 8,
            "label": "大湿地",
            "pct": 0.016,
            "min": 34,
            "max": 35
          },
          {
            "ch": 88,
            "step": 0,
            "label": "10号道路",
            "pct": 0.0618,
            "min": 32,
            "max": 33
          }
        ]
      },
      {
        "id": 473,
        "name": "象牙猪",
        "rg": "sinnoh",
        "spawns": [
          {
            "ch": 55,
            "step": 2,
            "label": "217号道路",
            "pct": 0.0122,
            "min": 49,
            "max": 50
          },
          {
            "ch": 55,
            "step": 5,
            "label": "睿智湖畔",
            "pct": 0.0105,
            "min": 49,
            "max": 50
          },
          {
            "ch": 83,
            "step": 16,
            "label": "巨人洞窟",
            "pct": 0.02182028,
            "min": 100,
            "max": 100
          },
          {
            "ch": 92,
            "step": 5,
            "label": "冰结洞窟",
            "pct": 0.0132,
            "min": 54,
            "max": 57
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 496,
        "name": "青藤蛇",
        "rg": "unova",
        "spawns": [
          {
            "ch": 68,
            "step": 0,
            "label": "矢车森林",
            "pct": 0.00289503,
            "min": 22,
            "max": 24,
            "off": [
              "night"
            ],
            "nightOff": 1
          }
        ]
      },
      {
        "id": 499,
        "name": "炒炒猪",
        "rg": "unova",
        "spawns": [
          {
            "ch": 69,
            "step": 2,
            "label": "荒野名胜区",
            "pct": 0.00388521,
            "min": 28,
            "max": 30,
            "conds": [
              "sun"
            ],
            "only": 1
          }
        ]
      },
      {
        "id": 502,
        "name": "双刃丸",
        "rg": "unova",
        "spawns": [
          {
            "ch": 67,
            "step": 0,
            "label": "3号道路",
            "pct": 0.00354342,
            "min": 16,
            "max": 19,
            "conds": [
              "rain"
            ],
            "only": 1
          }
        ]
      },
      {
        "id": 508,
        "name": "长毛狗",
        "rg": "unova",
        "spawns": [
          {
            "ch": 71,
            "step": 3,
            "label": "冷冻仓库",
            "pct": 0.08763158,
            "min": 42,
            "max": 44
          },
          {
            "ch": 76,
            "step": 0,
            "label": "10号道路",
            "pct": 0.02013385,
            "min": 65,
            "max": 68
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0003,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 521,
        "name": "高傲雉鸡",
        "rg": "unova",
        "spawns": [
          {
            "ch": 72,
            "step": 0,
            "label": "6号道路",
            "pct": 0.01367054,
            "min": 45,
            "max": 46
          },
          {
            "ch": 73,
            "step": 0,
            "label": "7号道路",
            "pct": 0.06184211,
            "min": 50,
            "max": 51
          },
          {
            "ch": 74,
            "step": 3,
            "label": "龙螺旋之塔",
            "pct": 0.02707818,
            "min": 58,
            "max": 59
          },
          {
            "ch": 83,
            "step": 4,
            "label": "12号道路",
            "pct": 0.02800794,
            "min": 94,
            "max": 95
          },
          {
            "ch": 83,
            "step": 14,
            "label": "迷幻森林",
            "pct": 0.02854275,
            "min": 100,
            "max": 100
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 537,
        "name": "蟾蜍王",
        "rg": "unova",
        "spawns": [
          {
            "ch": 72,
            "step": 0,
            "label": "6号道路",
            "pct": 0.00282752,
            "min": 43,
            "max": 44,
            "conds": [
              "rain"
            ],
            "only": 1
          },
          {
            "ch": 74,
            "step": 0,
            "label": "雪花湿地",
            "pct": 0.05263158,
            "min": 55,
            "max": 56
          },
          {
            "ch": 74,
            "step": 1,
            "label": "8号道路",
            "pct": 0.05263158,
            "min": 56,
            "max": 58
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0033,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 545,
        "name": "蜈蚣王",
        "rg": "unova",
        "spawns": [
          {
            "ch": 83,
            "step": 14,
            "label": "迷幻森林",
            "pct": 0.00542312,
            "min": 98,
            "max": 99
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 553,
        "name": "流氓鳄",
        "rg": "unova",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0033,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 558,
        "name": "岩殿居蟹",
        "rg": "unova",
        "spawns": [
          {
            "ch": 89,
            "step": 4,
            "label": "12号道路",
            "pct": 0.0154,
            "min": 37,
            "max": 38
          },
          {
            "ch": 89,
            "step": 6,
            "label": "蔚蓝湾",
            "pct": 0.0183,
            "min": 38,
            "max": 40
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 576,
        "name": "哥德小姐",
        "rg": "unova",
        "spawns": [
          {
            "ch": 75,
            "step": 0,
            "label": "9号道路",
            "pct": 0.07809847,
            "min": 58,
            "max": 64,
            "conds": [
              "night"
            ],
            "only": 1
          },
          {
            "ch": 83,
            "step": 13,
            "label": "16号道路",
            "pct": 0.01666667,
            "min": 97,
            "max": 98,
            "conds": [
              "night"
            ],
            "only": 1
          },
          {
            "ch": 95,
            "step": 0,
            "label": "20号道路",
            "pct": 0.0175,
            "min": 67,
            "max": 70
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 579,
        "name": "人造细胞卵",
        "rg": "unova",
        "spawns": [
          {
            "ch": 75,
            "step": 0,
            "label": "9号道路",
            "pct": 0.07809847,
            "min": 58,
            "max": 64,
            "off": [
              "night"
            ],
            "nightOff": 1
          },
          {
            "ch": 83,
            "step": 13,
            "label": "16号道路",
            "pct": 0.01666667,
            "min": 97,
            "max": 98,
            "off": [
              "night"
            ],
            "nightOff": 1
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 584,
        "name": "双倍多多冰",
        "rg": "unova",
        "spawns": [
          {
            "ch": 73,
            "step": 0,
            "label": "7号道路",
            "pct": 0.00507614,
            "min": 48,
            "max": 49,
            "conds": [
              "snow"
            ],
            "only": 1
          },
          {
            "ch": 74,
            "step": 3,
            "label": "龙螺旋之塔",
            "pct": 0.03899259,
            "min": 56,
            "max": 59
          },
          {
            "ch": 92,
            "step": 5,
            "label": "冰结洞窟",
            "pct": 0.0201,
            "min": 54,
            "max": 55
          }
        ]
      },
      {
        "id": 589,
        "name": "骑士蜗牛",
        "rg": "unova",
        "spawns": [
          {
            "ch": 72,
            "step": 0,
            "label": "6号道路",
            "pct": 0.02707818,
            "min": 43,
            "max": 44
          },
          {
            "ch": 83,
            "step": 1,
            "label": "11号道路",
            "pct": 0.00778766,
            "min": 90,
            "max": 91
          },
          {
            "ch": 94,
            "step": 3,
            "label": "19号道路",
            "pct": 0.0151,
            "min": 64,
            "max": 65
          },
          {
            "ch": 94,
            "step": 5,
            "label": "19号道路（西）",
            "pct": 0.0151,
            "min": 64,
            "max": 65
          }
        ]
      },
      {
        "id": 598,
        "name": "坚果哑铃",
        "rg": "unova",
        "spawns": [
          {
            "ch": 72,
            "step": 3,
            "label": "电气石洞穴",
            "pct": 0.04101162,
            "min": 44,
            "max": 46
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 601,
        "name": "齿轮怪",
        "rg": "unova",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 603,
        "name": "麻麻鳗",
        "rg": "unova",
        "spawns": [
          {
            "ch": 72,
            "step": 0,
            "label": "6号道路",
            "pct": 0.01011173,
            "min": 43,
            "max": 44,
            "conds": [
              "storm"
            ],
            "only": 1
          },
          {
            "ch": 72,
            "step": 3,
            "label": "电气石洞穴",
            "pct": 0.01656238,
            "min": 44,
            "max": 46
          }
        ]
      },
      {
        "id": 612,
        "name": "双斧战龙",
        "rg": "unova",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 617,
        "name": "敏捷虫",
        "rg": "unova",
        "spawns": [
          {
            "ch": 74,
            "step": 0,
            "label": "雪花湿地",
            "pct": 0.05263158,
            "min": 53,
            "max": 54
          },
          {
            "ch": 74,
            "step": 1,
            "label": "8号道路",
            "pct": 0.05263158,
            "min": 54,
            "max": 56
          },
          {
            "ch": 94,
            "step": 3,
            "label": "19号道路",
            "pct": 0.0151,
            "min": 64,
            "max": 65
          },
          {
            "ch": 94,
            "step": 5,
            "label": "19号道路（西）",
            "pct": 0.0151,
            "min": 64,
            "max": 65
          }
        ]
      },
      {
        "id": 637,
        "name": "火神蛾",
        "rg": "unova",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 652,
        "name": "布里卡隆",
        "rg": "kalos",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 655,
        "name": "妖火红狐",
        "rg": "kalos",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 658,
        "name": "甲贺忍蛙",
        "rg": "kalos",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0033,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 663,
        "name": "烈箭鹰",
        "rg": "kalos",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0029,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 675,
        "name": "霸道熊猫",
        "rg": "kalos",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 678,
        "name": "超能妙喵",
        "rg": "kalos",
        "spawns": [
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 687,
        "name": "乌贼王",
        "rg": "kalos",
        "spawns": [
          {
            "ch": 89,
            "step": 6,
            "label": "蔚蓝湾",
            "pct": 0.0139,
            "min": 38,
            "max": 40
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0172,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 706,
        "name": "黏美龙",
        "rg": "kalos",
        "spawns": [
          {
            "ch": 94,
            "step": 3,
            "label": "19号道路",
            "pct": 0.008,
            "min": 64,
            "max": 67
          },
          {
            "ch": 94,
            "step": 5,
            "label": "19号道路（西）",
            "pct": 0.008,
            "min": 64,
            "max": 67
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0011,
            "min": 94,
            "max": 97
          }
        ]
      },
      {
        "id": 713,
        "name": "冰岩怪",
        "rg": "kalos",
        "spawns": [
          {
            "ch": 92,
            "step": 5,
            "label": "冰结洞窟",
            "pct": 0.0141,
            "min": 54,
            "max": 55
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          }
        ]
      },
      {
        "id": 715,
        "name": "音波龙",
        "rg": "kalos",
        "spawns": [
          {
            "ch": 95,
            "step": 5,
            "label": "冠军之路",
            "pct": 0.0257,
            "min": 69,
            "max": 70
          },
          {
            "ch": 95,
            "step": 7,
            "label": "冠军之路（山顶）",
            "pct": 0.0257,
            "min": 70,
            "max": 71
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0018,
            "min": 94,
            "max": 95
          },
          {
            "ch": 101,
            "step": 4,
            "label": "终结洞窟",
            "pct": 0.0213,
            "min": 95,
            "max": 97
          },
          {
            "ch": 101,
            "step": 6,
            "label": "终结洞窟（深处）",
            "pct": 0.0213,
            "min": 97,
            "max": 99
          }
        ]
      },
      {
        "id": 55001,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 91,
            "step": 2,
            "label": "香薰市",
            "pct": 0.3333,
            "min": 48,
            "max": 50,
            "off": [
              "night"
            ],
            "nightOff": 1,
            "conds": [
              "rain",
              "storm",
              "sun"
            ]
          },
          {
            "ch": 92,
            "step": 0,
            "label": "15号道路",
            "pct": 0.0533,
            "min": 52,
            "max": 53,
            "off": [
              "night"
            ],
            "nightOff": 1,
            "conds": [
              "rain",
              "storm",
              "sun"
            ]
          },
          {
            "ch": 92,
            "step": 1,
            "label": "16号道路",
            "pct": 0.0571,
            "min": 53,
            "max": 54,
            "off": [
              "night"
            ],
            "nightOff": 1,
            "conds": [
              "rain",
              "storm",
              "sun"
            ]
          },
          {
            "ch": 94,
            "step": 2,
            "label": "风絮镇",
            "pct": 0.134,
            "min": 63,
            "max": 64,
            "off": [
              "night"
            ],
            "nightOff": 1,
            "conds": [
              "rain",
              "storm",
              "sun"
            ]
          },
          {
            "ch": 95,
            "step": 1,
            "label": "宝可梦村",
            "pct": 0.0985,
            "min": 68,
            "max": 69,
            "only": 1,
            "conds": [
              "rain"
            ]
          },
          {
            "ch": 95,
            "step": 3,
            "label": "21号道路",
            "pct": 0.0531,
            "min": 69,
            "max": 70,
            "off": [
              "night"
            ],
            "nightOff": 1,
            "conds": [
              "rain",
              "storm",
              "sun"
            ]
          }
        ]
      },
      {
        "id": 66603,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.0257,
            "min": 25,
            "max": 28
          },
          {
            "ch": 101,
            "step": 3,
            "label": "朋友狩猎",
            "pct": 0.0029,
            "min": 94,
            "max": 99
          }
        ]
      },
      {
        "id": 66901,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 85,
            "step": 0,
            "label": "4号道路",
            "pct": 0.1111,
            "min": 16,
            "max": 17
          }
        ]
      },
      {
        "id": 66902,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.0055,
            "min": 25,
            "max": 26
          }
        ]
      },
      {
        "id": 66903,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.004,
            "min": 25,
            "max": 26,
            "only": 1,
            "conds": [
              "rain"
            ]
          }
        ]
      },
      {
        "id": 66904,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.0055,
            "min": 25,
            "max": 26
          }
        ]
      },
      {
        "id": 67002,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.002,
            "min": 25,
            "max": 26
          }
        ]
      },
      {
        "id": 67003,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.0011,
            "min": 25,
            "max": 26
          }
        ]
      },
      {
        "id": 67004,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 86,
            "step": 6,
            "label": "7号道路",
            "pct": 0.002,
            "min": 25,
            "max": 26
          }
        ]
      },
      {
        "id": 71001,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 92,
            "step": 1,
            "label": "16号道路",
            "pct": 0.0107,
            "min": 53,
            "max": 54,
            "only": 1,
            "conds": [
              "night"
            ]
          }
        ]
      },
      {
        "id": 71002,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 92,
            "step": 1,
            "label": "16号道路",
            "pct": 0.0096,
            "min": 53,
            "max": 54,
            "only": 1,
            "conds": [
              "night"
            ]
          }
        ]
      },
      {
        "id": 71003,
        "name": "",
        "rg": "",
        "spawns": [
          {
            "ch": 92,
            "step": 1,
            "label": "16号道路",
            "pct": 0.0021,
            "min": 53,
            "max": 54,
            "only": 1,
            "conds": [
              "night"
            ]
          }
        ]
      }
    ]
  },
  "extraBerries": [
    {
      "id": "berry-oran",
      "zh": "橙橙果",
      "w": 18,
      "gate": 0,
      "buff": false
    },
    {
      "id": "berry-pecha",
      "zh": "桃桃果",
      "w": 8,
      "gate": 3,
      "buff": false
    },
    {
      "id": "berry-sitrus",
      "zh": "文柚果",
      "w": 3,
      "gate": 6,
      "buff": false
    },
    {
      "id": "belue-berry",
      "zh": "靛莓果",
      "w": 0,
      "gate": 8,
      "buff": false
    }
  ],
  "natures": {
    "count": 25,
    "statOrder": [
      "atk",
      "def",
      "spe",
      "spa",
      "spd"
    ],
    "tasteStats": [
      "atk",
      "def",
      "spa",
      "spd",
      "spe"
    ],
    "list": [
      {
        "id": 0,
        "fr": "Hardi",
        "en": "Hardy",
        "up": null,
        "down": null,
        "neutral": true,
        "statZh": "平衡",
        "taste": null
      },
      {
        "id": 1,
        "fr": "Solo",
        "en": "Lonely",
        "up": "atk",
        "down": "def",
        "neutral": false,
        "statZh": "+物攻 / -物防",
        "taste": "辣"
      },
      {
        "id": 2,
        "fr": "Brave",
        "en": "Brave",
        "up": "atk",
        "down": "spe",
        "neutral": false,
        "statZh": "+物攻 / -速度",
        "taste": "辣"
      },
      {
        "id": 3,
        "fr": "Rigide",
        "en": "Adamant",
        "up": "atk",
        "down": "spa",
        "neutral": false,
        "statZh": "+物攻 / -特攻",
        "taste": "辣"
      },
      {
        "id": 4,
        "fr": "Mauvais",
        "en": "Naughty",
        "up": "atk",
        "down": "spd",
        "neutral": false,
        "statZh": "+物攻 / -特防",
        "taste": "辣"
      },
      {
        "id": 5,
        "fr": "Assuré",
        "en": "Bold",
        "up": "def",
        "down": "atk",
        "neutral": false,
        "statZh": "+物防 / -物攻",
        "taste": "酸"
      },
      {
        "id": 6,
        "fr": "Docile",
        "en": "Docile",
        "up": null,
        "down": null,
        "neutral": true,
        "statZh": "平衡",
        "taste": null
      },
      {
        "id": 7,
        "fr": "Relax",
        "en": "Relaxed",
        "up": "def",
        "down": "spe",
        "neutral": false,
        "statZh": "+物防 / -速度",
        "taste": "酸"
      },
      {
        "id": 8,
        "fr": "Malin",
        "en": "Impish",
        "up": "def",
        "down": "spa",
        "neutral": false,
        "statZh": "+物防 / -特攻",
        "taste": "酸"
      },
      {
        "id": 9,
        "fr": "Lâche",
        "en": "Lax",
        "up": "def",
        "down": "spd",
        "neutral": false,
        "statZh": "+物防 / -特防",
        "taste": "酸"
      },
      {
        "id": 10,
        "fr": "Timide",
        "en": "Timid",
        "up": "spe",
        "down": "atk",
        "neutral": false,
        "statZh": "+速度 / -物攻",
        "taste": "甜"
      },
      {
        "id": 11,
        "fr": "Pressé",
        "en": "Hasty",
        "up": "spe",
        "down": "def",
        "neutral": false,
        "statZh": "+速度 / -物防",
        "taste": "甜"
      },
      {
        "id": 12,
        "fr": "Sérieux",
        "en": "Serious",
        "up": null,
        "down": null,
        "neutral": true,
        "statZh": "平衡",
        "taste": null
      },
      {
        "id": 13,
        "fr": "Jovial",
        "en": "Jolly",
        "up": "spe",
        "down": "spa",
        "neutral": false,
        "statZh": "+速度 / -特攻",
        "taste": "甜"
      },
      {
        "id": 14,
        "fr": "Naïf",
        "en": "Naive",
        "up": "spe",
        "down": "spd",
        "neutral": false,
        "statZh": "+速度 / -特防",
        "taste": "甜"
      },
      {
        "id": 15,
        "fr": "Modeste",
        "en": "Modest",
        "up": "spa",
        "down": "atk",
        "neutral": false,
        "statZh": "+特攻 / -物攻",
        "taste": "涩"
      },
      {
        "id": 16,
        "fr": "Doux",
        "en": "Mild",
        "up": "spa",
        "down": "def",
        "neutral": false,
        "statZh": "+特攻 / -物防",
        "taste": "涩"
      },
      {
        "id": 17,
        "fr": "Discret",
        "en": "Quiet",
        "up": "spa",
        "down": "spe",
        "neutral": false,
        "statZh": "+特攻 / -速度",
        "taste": "涩"
      },
      {
        "id": 18,
        "fr": "Pudique",
        "en": "Bashful",
        "up": null,
        "down": null,
        "neutral": true,
        "statZh": "平衡",
        "taste": null
      },
      {
        "id": 19,
        "fr": "Foufou",
        "en": "Rash",
        "up": "spa",
        "down": "spd",
        "neutral": false,
        "statZh": "+特攻 / -特防",
        "taste": "涩"
      },
      {
        "id": 20,
        "fr": "Calme",
        "en": "Calm",
        "up": "spd",
        "down": "atk",
        "neutral": false,
        "statZh": "+特防 / -物攻",
        "taste": "苦"
      },
      {
        "id": 21,
        "fr": "Gentil",
        "en": "Gentle",
        "up": "spd",
        "down": "def",
        "neutral": false,
        "statZh": "+特防 / -物防",
        "taste": "苦"
      },
      {
        "id": 22,
        "fr": "Malpoli",
        "en": "Sassy",
        "up": "spd",
        "down": "spe",
        "neutral": false,
        "statZh": "+特防 / -速度",
        "taste": "苦"
      },
      {
        "id": 23,
        "fr": "Prudent",
        "en": "Careful",
        "up": "spd",
        "down": "spa",
        "neutral": false,
        "statZh": "+特防 / -特攻",
        "taste": "苦"
      },
      {
        "id": 24,
        "fr": "Bizarre",
        "en": "Quirky",
        "up": null,
        "down": null,
        "neutral": true,
        "statZh": "平衡",
        "taste": null
      }
    ]
  },
  "chaptersMeta": {
    "chapterCount": 102,
    "totalSteps": 719,
    "byRegion": {
      "kanto": 14,
      "johto": 17,
      "hoenn": 17,
      "sinnoh": 18,
      "unova": 18,
      "kalos": 18
    },
    "stepKinds": {
      "gift": 29,
      "route": 336,
      "heal": 187,
      "find": 10,
      "gym": 97,
      "static": 17,
      "unlock": 2,
      "trade": 4,
      "egg": 4,
      "trainer": 33
    },
    "chapters": [
      [
        1,
        "kanto",
        "灰色徽章",
        8
      ],
      [
        2,
        "kanto",
        "蓝色徽章",
        9
      ],
      [
        3,
        "kanto",
        "橙色徽章",
        8
      ],
      [
        4,
        "kanto",
        "彩虹徽章",
        9
      ],
      [
        5,
        "kanto",
        "粉红徽章",
        10
      ],
      [
        6,
        "kanto",
        "金色徽章",
        11
      ],
      [
        7,
        "kanto",
        "深红徽章",
        9
      ],
      [
        8,
        "kanto",
        "绿色徽章",
        8
      ],
      [
        9,
        "kanto",
        "冠军之路",
        5
      ],
      [
        10,
        "kanto",
        "四天王：科拿",
        3
      ],
      [
        11,
        "kanto",
        "四天王：希巴",
        3
      ],
      [
        12,
        "kanto",
        "四天王：菊子",
        3
      ],
      [
        13,
        "kanto",
        "四天王：阿渡",
        3
      ],
      [
        14,
        "kanto",
        "联盟冠军",
        3
      ],
      [
        15,
        "johto",
        "飞翼徽章",
        10
      ],
      [
        16,
        "johto",
        "昆虫徽章",
        9
      ],
      [
        17,
        "johto",
        "平原徽章",
        9
      ],
      [
        18,
        "johto",
        "雾徽章",
        14
      ],
      [
        19,
        "johto",
        "冲击徽章",
        7
      ],
      [
        20,
        "johto",
        "钢铁徽章",
        7
      ],
      [
        21,
        "johto",
        "愤怒之湖",
        10
      ],
      [
        22,
        "johto",
        "冰河徽章",
        7
      ],
      [
        23,
        "johto",
        "广播塔",
        5
      ],
      [
        24,
        "johto",
        "升龙徽章",
        8
      ],
      [
        25,
        "johto",
        "冠军之路",
        6
      ],
      [
        26,
        "johto",
        "四天王：一树",
        3
      ],
      [
        27,
        "johto",
        "四天王：阿桔",
        3
      ],
      [
        28,
        "johto",
        "四天王：希巴",
        3
      ],
      [
        29,
        "johto",
        "四天王：梨花",
        3
      ],
      [
        30,
        "johto",
        "联盟冠军",
        3
      ],
      [
        31,
        "johto",
        "白银山",
        7
      ],
      [
        32,
        "hoenn",
        "原石徽章",
        10
      ],
      [
        33,
        "hoenn",
        "拳头徽章",
        7
      ],
      [
        34,
        "hoenn",
        "发电徽章",
        8
      ],
      [
        35,
        "hoenn",
        "热量徽章",
        9
      ],
      [
        36,
        "hoenn",
        "烟囱山",
        5
      ],
      [
        37,
        "hoenn",
        "平衡徽章",
        11
      ],
      [
        38,
        "hoenn",
        "羽毛徽章",
        9
      ],
      [
        39,
        "hoenn",
        "送神山",
        9
      ],
      [
        40,
        "hoenn",
        "心灵徽章",
        9
      ],
      [
        41,
        "hoenn",
        "危机",
        7
      ],
      [
        42,
        "hoenn",
        "雨滴徽章",
        8
      ],
      [
        43,
        "hoenn",
        "冠军之路",
        5
      ],
      [
        44,
        "hoenn",
        "四天王：花月",
        3
      ],
      [
        45,
        "hoenn",
        "四天王：芙蓉",
        3
      ],
      [
        46,
        "hoenn",
        "四天王：波妮",
        3
      ],
      [
        47,
        "hoenn",
        "四天王：源治",
        3
      ],
      [
        48,
        "hoenn",
        "联盟冠军",
        3
      ],
      [
        49,
        "sinnoh",
        "煤炭徽章",
        15
      ],
      [
        50,
        "sinnoh",
        "森林徽章",
        16
      ],
      [
        51,
        "sinnoh",
        "遗迹徽章",
        10
      ],
      [
        52,
        "sinnoh",
        "铺石徽章",
        10
      ],
      [
        53,
        "sinnoh",
        "湿地徽章",
        15
      ],
      [
        54,
        "sinnoh",
        "矿山徽章",
        8
      ],
      [
        55,
        "sinnoh",
        "三座湖",
        9
      ],
      [
        56,
        "sinnoh",
        "冰河徽章",
        10
      ],
      [
        57,
        "sinnoh",
        "银河队基地",
        4
      ],
      [
        58,
        "sinnoh",
        "毁坏的世界",
        8
      ],
      [
        59,
        "sinnoh",
        "灯塔徽章",
        8
      ],
      [
        60,
        "sinnoh",
        "冠军之路",
        5
      ],
      [
        61,
        "sinnoh",
        "四天王：阿柳",
        3
      ],
      [
        62,
        "sinnoh",
        "四天王：菊野",
        3
      ],
      [
        63,
        "sinnoh",
        "四天王：大叶",
        3
      ],
      [
        64,
        "sinnoh",
        "四天王：悟松",
        3
      ],
      [
        65,
        "sinnoh",
        "联盟冠军",
        3
      ],
      [
        66,
        "sinnoh",
        "严酷山",
        10
      ],
      [
        67,
        "unova",
        "三重徽章",
        11
      ],
      [
        68,
        "unova",
        "基础徽章",
        9
      ],
      [
        69,
        "unova",
        "飞翔徽章",
        7
      ],
      [
        70,
        "unova",
        "遗迹城堡",
        7
      ],
      [
        71,
        "unova",
        "雷电徽章",
        9
      ],
      [
        72,
        "unova",
        "地震徽章",
        6
      ],
      [
        73,
        "unova",
        "喷射徽章",
        9
      ],
      [
        74,
        "unova",
        "石笋徽章",
        8
      ],
      [
        75,
        "unova",
        "龙螺旋之塔",
        7
      ],
      [
        76,
        "unova",
        "神话徽章",
        7
      ],
      [
        77,
        "unova",
        "胜利之路",
        6
      ],
      [
        78,
        "unova",
        "四天王：阿洛",
        3
      ],
      [
        79,
        "unova",
        "四天王：梨佳",
        3
      ],
      [
        80,
        "unova",
        "四天王：越橘",
        3
      ],
      [
        81,
        "unova",
        "四天王：卡蒙",
        3
      ],
      [
        82,
        "unova",
        "N的城堡",
        3
      ],
      [
        83,
        "unova",
        "魁奇思",
        3
      ],
      [
        84,
        "unova",
        "巨人洞窟",
        18
      ],
      [
        85,
        "kalos",
        "虫虫徽章",
        10
      ],
      [
        86,
        "kalos",
        "密阿雷市",
        11
      ],
      [
        87,
        "kalos",
        "巴尔法姆香殿",
        10
      ],
      [
        88,
        "kalos",
        "岩壁徽章",
        10
      ],
      [
        89,
        "kalos",
        "战斗徽章",
        7
      ],
      [
        90,
        "kalos",
        "植物徽章",
        11
      ],
      [
        91,
        "kalos",
        "电压徽章",
        8
      ],
      [
        92,
        "kalos",
        "妖精徽章",
        7
      ],
      [
        93,
        "kalos",
        "超能徽章",
        11
      ],
      [
        94,
        "kalos",
        "闪焰队",
        9
      ],
      [
        95,
        "kalos",
        "冰山徽章",
        9
      ],
      [
        96,
        "kalos",
        "冠军之路",
        10
      ],
      [
        97,
        "kalos",
        "四天王：帕琦拉",
        3
      ],
      [
        98,
        "kalos",
        "四天王：志米",
        3
      ],
      [
        99,
        "kalos",
        "四天王：雁铠",
        3
      ],
      [
        100,
        "kalos",
        "四天王：朵拉塞娜",
        3
      ],
      [
        101,
        "kalos",
        "联盟冠军",
        3
      ],
      [
        102,
        "kalos",
        "打败联盟后",
        8
      ]
    ]
  },
  "undergroundExtra": {
    "OPEN_BADGE": "Forêt",
    "OFFER": 8,
    "OFFER_HOURS": 3,
    "REROLL": 5000,
    "RANK_MAX": 5,
    "RANK_STAT": 1.15,
    "RANK_XP": 1.5,
    "MILESTONES": [
      {
        "floor": 100,
        "geode": 3,
        "look": "roark"
      },
      {
        "floor": 150,
        "frame": "vein"
      },
      {
        "floor": 200,
        "geode": 3,
        "look": "byron"
      }
    ],
    "MEGA_STONES": {
      "KEYS": [
        "aerodactylite",
        "steelixite",
        "sablenite"
      ],
      "RATE": 0.1,
      "PITY": {
        "FROM": 10,
        "STEP": 0.025
      }
    },
    "FOSSILS": {
      "kanto": [
        [
          138,
          30
        ],
        [
          140,
          30
        ],
        [
          142,
          30
        ]
      ],
      "hoenn": [
        [
          345,
          38
        ],
        [
          347,
          38
        ]
      ],
      "sinnoh": [
        [
          408,
          15
        ],
        [
          410,
          15
        ]
      ],
      "unova": [
        [
          564,
          25
        ],
        [
          566,
          25
        ]
      ],
      "kalos": [
        [
          696,
          26
        ],
        [
          698,
          26
        ]
      ]
    },
    "FOSSIL_AFTER": [
      "unova",
      "kalos"
    ],
    "PLATES": {
      "fire": "Plaque Flamme",
      "water": "Plaque Hydro",
      "grass": "Plaque Herbe",
      "electric": "Plaque Volt",
      "ice": "Plaque Glace",
      "fighting": "Plaque Poing",
      "poison": "Plaque Toxique",
      "ground": "Plaque Terre",
      "flying": "Plaque Ciel",
      "psychic": "Plaque Esprit",
      "bug": "Plaque Insecte",
      "rock": "Plaque Roc",
      "ghost": "Plaque Fantôme",
      "dragon": "Plaque Draco",
      "dark": "Plaque Ombre",
      "steel": "Plaque Fer"
    },
    "plateForms": [
      49301,
      49302,
      49303,
      49304,
      49305,
      49306,
      49307,
      49308,
      49309,
      49310,
      49311,
      49312,
      49313,
      49314,
      49315,
      49316
    ],
    "LOOT_META": {
      "BANDS": [
        1,
        25,
        50,
        75,
        100,
        150,
        200
      ],
      "MONEY": [
        150,
        300,
        450,
        600,
        800,
        1000,
        1000
      ],
      "FIGHT": [
        100,
        150,
        200,
        250,
        300,
        350,
        350
      ],
      "SHARDS": [
        1,
        1,
        1,
        1,
        2,
        2,
        2
      ],
      "GUARD_SHARDS": [
        1,
        1,
        1,
        1,
        2,
        3,
        3
      ],
      "GUARD_MULT": 3,
      "WALL_ROLLS": 2,
      "GUARD_ROLLS": 2,
      "PLATE_THEME": 4
    },
    "LOOT_ITEMS": [
      {
        "id": "money",
        "kind": "money",
        "w": [
          800,
          765,
          730,
          709.5,
          653,
          617,
          617
        ]
      },
      {
        "id": "shards",
        "kind": "shards",
        "w": [
          20,
          20,
          20,
          20,
          20,
          20,
          20
        ]
      },
      {
        "id": "rare-candy",
        "kind": "item",
        "guard": true,
        "w": [
          2,
          2,
          6,
          6,
          12,
          12,
          12
        ]
      },
      {
        "id": "exp-candy-s",
        "kind": "item",
        "guard": true,
        "w": [
          30,
          15,
          5,
          0,
          0,
          0,
          0
        ]
      },
      {
        "id": "exp-candy-m",
        "kind": "item",
        "guard": true,
        "w": [
          0,
          15,
          15,
          10,
          5,
          0,
          0
        ]
      },
      {
        "id": "exp-candy-xl",
        "kind": "item",
        "guard": true,
        "w": [
          0,
          0,
          10,
          15,
          15,
          15,
          15
        ]
      },
      {
        "id": "exp-candy-big",
        "kind": "item",
        "guard": true,
        "w": [
          0,
          0,
          0,
          0,
          10,
          15,
          15
        ]
      },
      {
        "id": "stone",
        "kind": "item",
        "of": [
          "fire-stone",
          "water-stone",
          "thunder-stone",
          "leaf-stone",
          "moon-stone"
        ],
        "guard": true,
        "w": [
          3,
          3,
          1.5,
          1.5,
          0.5,
          0.5,
          0.5
        ]
      },
      {
        "id": "stone2",
        "kind": "item",
        "of": [
          "sun-stone",
          "shiny-stone",
          "dusk-stone",
          "dawn-stone",
          "ice-stone"
        ],
        "guard": true,
        "w": [
          0,
          2,
          2,
          2,
          0.7,
          0.7,
          0.7
        ]
      },
      {
        "id": "evo-item",
        "kind": "item",
        "of": [
          "kings-rock",
          "metal-coat",
          "dragon-scale",
          "prism-scale",
          "deep-sea-tooth",
          "deep-sea-scale"
        ],
        "guard": true,
        "w": [
          0,
          0,
          0.25,
          0.75,
          1,
          1,
          1
        ]
      },
      {
        "id": "evo-item-sinnoh",
        "kind": "item",
        "of": [
          "oval-stone",
          "protector",
          "electirizer",
          "magmarizer",
          "reaper-cloth",
          "razor-claw",
          "razor-fang"
        ],
        "guard": true,
        "w": [
          0,
          0.3,
          1.4,
          2.6,
          3,
          3,
          3
        ]
      },
      {
        "id": "berry",
        "kind": "item",
        "of": [
          "cheri-berry",
          "pinap-berry",
          "lansat-berry"
        ],
        "guard": true,
        "w": [
          8,
          8,
          8,
          4,
          4,
          2,
          2
        ]
      },
      {
        "id": "berry2",
        "kind": "item",
        "of": [
          "golden-razz-berry",
          "nanab-berry",
          "enigma-berry",
          "bluk-berry"
        ],
        "guard": true,
        "w": [
          0,
          5,
          10,
          10,
          20,
          20,
          20
        ]
      },
      {
        "id": "starf-berry",
        "kind": "item",
        "guard": true,
        "w": [
          0,
          0,
          0,
          0.75,
          3,
          4.5,
          4.5
        ]
      },
      {
        "id": "geode0",
        "kind": "geode",
        "tier": 0,
        "guard": true,
        "w": [
          3.2,
          2.8,
          2,
          2,
          1,
          1,
          1
        ]
      },
      {
        "id": "geode1",
        "kind": "geode",
        "tier": 1,
        "guard": true,
        "w": [
          0.6,
          2,
          2.8,
          3.2,
          2.8,
          2.8,
          2.8
        ]
      },
      {
        "id": "geode2",
        "kind": "geode",
        "tier": 2,
        "guard": true,
        "w": [
          0,
          0,
          1,
          1.6,
          2.8,
          3.4,
          3.4
        ]
      },
      {
        "id": "geode3",
        "kind": "geode",
        "tier": 3,
        "guard": true,
        "w": [
          0,
          0,
          0,
          0,
          0.9,
          2.4,
          2.4
        ]
      },
      {
        "id": "geode4",
        "kind": "geode",
        "tier": 4,
        "guard": true,
        "w": [
          0,
          0,
          0,
          0,
          0,
          0.4,
          1.2
        ]
      },
      {
        "id": "fossil",
        "kind": "fossil",
        "guard": true,
        "w": [
          0,
          0,
          0,
          2,
          3,
          4,
          4
        ]
      },
      {
        "id": "plate",
        "kind": "plate",
        "guard": true,
        "w": [
          0,
          0.15,
          0.6,
          0.6,
          1.2,
          1.2,
          1.2
        ]
      }
    ],
    "fossilShinyRule": {
      "baseRate": "1/2048",
      "completeDexRate": "1/1024",
      "completeDexMultiplier": 2,
      "formula": "fixedRoll(save, 'fossil', fossilN++) < (regionDexComplete ? 2 : 1) / 2048",
      "note": "Account-sequence kernel (v0.5.183+). Recall floor does not reroll fossil shininess; claiming consumes fossilN++."
    }
  },
  "endgameExtra": {
    "blocRotation16": {
      "bossIds": [
        143,
        217,
        463,
        631,
        317,
        89,
        518,
        321,
        71,
        450,
        306,
        604,
        473,
        297,
        214,
        279
      ],
      "spreadMoves": [
        "earthquake",
        "heat-wave",
        "hyper-voice",
        "water-spout"
      ],
      "unlock": "Beat Unova League"
    },
    "blocWeekdaySteps": [
      {
        "level": 50,
        "rank": 0,
        "hp": 45000,
        "blocks": 0,
        "rainbow": 0,
        "atk": 142,
        "def": 72,
        "spa": 72,
        "spd": 119,
        "spe": 36
      },
      {
        "level": 70,
        "rank": 0,
        "hp": 62400,
        "blocks": 1,
        "rainbow": 0,
        "atk": 196,
        "def": 99,
        "spa": 99,
        "spd": 164,
        "spe": 48
      },
      {
        "level": 85,
        "rank": 0,
        "hp": 75400,
        "blocks": 3,
        "rainbow": 0,
        "atk": 237,
        "def": 119,
        "spa": 119,
        "spd": 198,
        "spe": 57
      },
      {
        "level": 100,
        "rank": 0,
        "hp": 88200,
        "blocks": 5,
        "rainbow": 0,
        "atk": 279,
        "def": 139,
        "spa": 139,
        "spd": 233,
        "spe": 67
      },
      {
        "level": 100,
        "rank": 1,
        "hp": 101400,
        "blocks": 8,
        "rainbow": 0,
        "atk": 321,
        "def": 159,
        "spa": 159,
        "spd": 267,
        "spe": 77
      },
      {
        "level": 100,
        "rank": 2,
        "hp": 116600,
        "blocks": 11,
        "rainbow": 0,
        "atk": 369,
        "def": 183,
        "spa": 183,
        "spd": 308,
        "spe": 88
      },
      {
        "level": 100,
        "rank": 3,
        "hp": 134000,
        "blocks": 15,
        "rainbow": 0,
        "atk": 425,
        "def": 211,
        "spa": 211,
        "spd": 354,
        "spe": 101
      },
      {
        "level": 100,
        "rank": 4,
        "hp": 154200,
        "blocks": 20,
        "rainbow": 0,
        "atk": 489,
        "def": 243,
        "spa": 243,
        "spd": 407,
        "spe": 117
      },
      {
        "level": 100,
        "rank": 5,
        "hp": 177400,
        "blocks": 20,
        "rainbow": 3,
        "atk": 562,
        "def": 279,
        "spa": 279,
        "spd": 468,
        "spe": 134
      },
      {
        "level": 100,
        "rank": 6,
        "hp": 204000,
        "blocks": 22,
        "rainbow": 3,
        "atk": 646,
        "def": 321,
        "spa": 321,
        "spd": 538,
        "spe": 154
      },
      {
        "level": 100,
        "rank": 7,
        "hp": 234600,
        "blocks": 24,
        "rainbow": 3,
        "atk": 743,
        "def": 369,
        "spa": 369,
        "spd": 619,
        "spe": 178
      },
      {
        "level": 100,
        "rank": 8,
        "hp": 269800,
        "blocks": 26,
        "rainbow": 3,
        "atk": 855,
        "def": 425,
        "spa": 425,
        "spd": 712,
        "spe": 204
      },
      {
        "level": 100,
        "rank": 9,
        "hp": 310200,
        "blocks": 28,
        "rainbow": 3,
        "atk": 983,
        "def": 488,
        "spa": 488,
        "spd": 819,
        "spe": 235
      },
      {
        "level": 100,
        "rank": 10,
        "hp": 356800,
        "blocks": 30,
        "rainbow": 3,
        "atk": 1131,
        "def": 562,
        "spa": 562,
        "spd": 942,
        "spe": 271
      }
    ],
    "blocWeekendSteps": [
      {
        "level": 50,
        "rank": 0,
        "hp": 45000,
        "blocks": 0,
        "rainbow": 0,
        "atk": 119,
        "def": 72,
        "spa": 72,
        "spd": 119,
        "spe": 36
      },
      {
        "level": 70,
        "rank": 0,
        "hp": 62400,
        "blocks": 2,
        "rainbow": 0,
        "atk": 164,
        "def": 99,
        "spa": 99,
        "spd": 164,
        "spe": 48
      },
      {
        "level": 78,
        "rank": 0,
        "hp": 20760,
        "blocks": 2,
        "rainbow": 1,
        "atk": 182,
        "def": 110,
        "spa": 110,
        "spd": 182,
        "spe": 53
      },
      {
        "level": 85,
        "rank": 0,
        "hp": 75400,
        "blocks": 5,
        "rainbow": 1,
        "atk": 198,
        "def": 119,
        "spa": 119,
        "spd": 198,
        "spe": 57
      },
      {
        "level": 92,
        "rank": 0,
        "hp": 24420,
        "blocks": 5,
        "rainbow": 2,
        "atk": 214,
        "def": 129,
        "spa": 129,
        "spd": 214,
        "spe": 62
      },
      {
        "level": 100,
        "rank": 0,
        "hp": 88200,
        "blocks": 8,
        "rainbow": 2,
        "atk": 233,
        "def": 139,
        "spa": 139,
        "spd": 233,
        "spe": 67
      },
      {
        "level": 100,
        "rank": 1,
        "hp": 101400,
        "blocks": 12,
        "rainbow": 2,
        "atk": 267,
        "def": 159,
        "spa": 159,
        "spd": 267,
        "spe": 77
      },
      {
        "level": 100,
        "rank": 1.5,
        "hp": 32580,
        "blocks": 12,
        "rainbow": 3,
        "atk": 287,
        "def": 171,
        "spa": 171,
        "spd": 287,
        "spe": 82
      },
      {
        "level": 100,
        "rank": 2,
        "hp": 116600,
        "blocks": 16,
        "rainbow": 3,
        "atk": 308,
        "def": 183,
        "spa": 183,
        "spd": 308,
        "spe": 88
      },
      {
        "level": 100,
        "rank": 2.5,
        "hp": 37500,
        "blocks": 16,
        "rainbow": 4,
        "atk": 330,
        "def": 197,
        "spa": 197,
        "spd": 330,
        "spe": 95
      },
      {
        "level": 100,
        "rank": 3,
        "hp": 134000,
        "blocks": 21,
        "rainbow": 4,
        "atk": 354,
        "def": 211,
        "spa": 211,
        "spd": 354,
        "spe": 101
      },
      {
        "level": 100,
        "rank": 4,
        "hp": 154200,
        "blocks": 26,
        "rainbow": 4,
        "atk": 407,
        "def": 243,
        "spa": 243,
        "spd": 407,
        "spe": 117
      },
      {
        "level": 100,
        "rank": 5,
        "hp": 177400,
        "blocks": 26,
        "rainbow": 5,
        "atk": 468,
        "def": 279,
        "spa": 279,
        "spd": 468,
        "spe": 134
      },
      {
        "level": 100,
        "rank": 6,
        "hp": 204000,
        "blocks": 28,
        "rainbow": 5,
        "atk": 538,
        "def": 321,
        "spa": 321,
        "spd": 538,
        "spe": 154
      },
      {
        "level": 100,
        "rank": 7,
        "hp": 234600,
        "blocks": 30,
        "rainbow": 5,
        "atk": 619,
        "def": 369,
        "spa": 369,
        "spd": 619,
        "spe": 178
      },
      {
        "level": 100,
        "rank": 8,
        "hp": 269800,
        "blocks": 32,
        "rainbow": 5,
        "atk": 712,
        "def": 425,
        "spa": 425,
        "spd": 712,
        "spe": 204
      },
      {
        "level": 100,
        "rank": 9,
        "hp": 310200,
        "blocks": 34,
        "rainbow": 5,
        "atk": 819,
        "def": 488,
        "spa": 488,
        "spd": 819,
        "spe": 235
      },
      {
        "level": 100,
        "rank": 10,
        "hp": 356800,
        "blocks": 36,
        "rainbow": 5,
        "atk": 942,
        "def": 562,
        "spa": 562,
        "spd": 942,
        "spe": 271
      }
    ],
    "candyProgression": {
      "note": "Uses CR.CURVE piecewise-linear interpolation when exported by model-data; falls back to min(100, floor(80 + (n-1)*20/55)). Rank 1 starts at floor 60/61, R5 at floor 80, +4%/floor above 80. 5 Super Candies per 10 floors, cap 25/day at floor 50.",
      "fallbackCaps": [
        151,
        251,
        386,
        493
      ],
      "samples": [
        {
          "floor": 1,
          "isCamp": false,
          "level": 80,
          "rank": 0,
          "statMult": 1,
          "cumSuperCandy": 0
        },
        {
          "floor": 5,
          "isCamp": true,
          "level": 81,
          "rank": 0,
          "statMult": 1,
          "cumSuperCandy": 0
        },
        {
          "floor": 10,
          "isCamp": true,
          "level": 83,
          "rank": 0,
          "statMult": 1,
          "cumSuperCandy": 5
        },
        {
          "floor": 20,
          "isCamp": true,
          "level": 86,
          "rank": 0,
          "statMult": 1,
          "cumSuperCandy": 10
        },
        {
          "floor": 30,
          "isCamp": true,
          "level": 90,
          "rank": 0,
          "statMult": 1,
          "cumSuperCandy": 15
        },
        {
          "floor": 40,
          "isCamp": true,
          "level": 94,
          "rank": 0,
          "statMult": 1,
          "cumSuperCandy": 20
        },
        {
          "floor": 50,
          "isCamp": true,
          "level": 97,
          "rank": 0,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 55,
          "isCamp": true,
          "level": 99,
          "rank": 0,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 56,
          "isCamp": false,
          "level": 100,
          "rank": 0,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 59,
          "isCamp": false,
          "level": 100,
          "rank": 0,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 60,
          "isCamp": true,
          "level": 100,
          "rank": 1,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 61,
          "isCamp": false,
          "level": 100,
          "rank": 1,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 65,
          "isCamp": true,
          "level": 100,
          "rank": 2,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 66,
          "isCamp": false,
          "level": 100,
          "rank": 2,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 70,
          "isCamp": true,
          "level": 100,
          "rank": 3,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 71,
          "isCamp": false,
          "level": 100,
          "rank": 3,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 75,
          "isCamp": true,
          "level": 100,
          "rank": 4,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 76,
          "isCamp": false,
          "level": 100,
          "rank": 4,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 80,
          "isCamp": true,
          "level": 100,
          "rank": 5,
          "statMult": 1,
          "cumSuperCandy": 25
        },
        {
          "floor": 81,
          "isCamp": false,
          "level": 100,
          "rank": 5,
          "statMult": 1.04,
          "cumSuperCandy": 25
        },
        {
          "floor": 90,
          "isCamp": true,
          "level": 100,
          "rank": 5,
          "statMult": 1.4,
          "cumSuperCandy": 25
        },
        {
          "floor": 100,
          "isCamp": true,
          "level": 100,
          "rank": 5,
          "statMult": 1.8,
          "cumSuperCandy": 25
        },
        {
          "floor": 120,
          "isCamp": true,
          "level": 100,
          "rank": 5,
          "statMult": 2.6,
          "cumSuperCandy": 25
        },
        {
          "floor": 161,
          "isCamp": false,
          "level": 100,
          "rank": 5,
          "statMult": 4.24,
          "cumSuperCandy": 25
        }
      ]
    },
    "eliteLeaguePower": {
      "note": "Helper services.js applies optional ELITE.LEAGUE.POWER[tier] multiplier (default 1) to trainer power alongside rank=tier. Verify against live game build 0.6.231 before changing sim-engine.js.",
      "enforceOneSpecies": true,
      "enforceMaxLegends": 1,
      "frameTiersV061": [
        5
      ]
    },
    "chromaTier6Rule": {
      "tier": 6,
      "symbol": "✦",
      "captureRate": 0.01,
      "allowBerry": false,
      "allowGauge": false,
      "note": "Unlocked after Élite V (v0.6.0+): fight shiny R5 boss with ELITE_CHROMA multiplier, then raid capture at 1% per Ball, no berry, no gauge."
    }
  }
};
});
