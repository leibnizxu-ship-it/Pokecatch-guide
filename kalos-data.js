/* Kalos (Gen 6) & Mega Evolution Data + Simulated Guides */
window.POKECATCH_KALOS_DATA = {
  "version": "v0.6.292 (34d9d7d808)",
  "summary": {
    "kalosDexCount": 72,
    "legendaryCount": 7,
    "megaTotal": 50,
    "megaStoneCount": 42,
    "megaRaidCount": 8
  },
  "megaRules": [
    {
      "title": "升阶后也能 Mega 进化（v0.6.24 已取消取回按钮）",
      "desc": "普通 Mega 进化保留原个体的等级、阶数、口味与异色状态；培育屋也会向已 Mega 的个体发放家族经验。v0.6.24 起已移除「取回超级石」功能，仅放生 Mega 宝可梦时返还其超级石。"
    },
    {
      "title": "至尊宝石只供 8 只至尊个体使用",
      "desc": "普通 Mega 按自身稀有度使用宝石（最低为罕见）。至尊宝石仅由地下至尊晶洞与传说 Mega 团本（精英 I 等）产出，不可由宝石合成获得（GEM_FUSE_TOP=2，最高仅支持合成至稀有宝石）。"
    },
    {
      "title": "普通石 / 闪光石分离与递增保底（v0.6.252+）",
      "desc": "每颗 Mega 石分普通/闪光两版（首次掉落 10% 为闪光石；重复掉落普通石且缺闪光石时自动转为闪光石）。未出石时触发递增保底：野外 3%/1.5%/1% 分别自第 50/75/100 战起每次 +0.5%（喷火龙 X/Y 共享计数）；金色据点（1%，内置 15 场冷却）自第 35 次起 +0.5%；章节 Mega 团本（整点 7.5% 刷新，3% 掉石）自第 30 胜起 +0.5%（普通石到手后 Boss 必闪，闪光石自第 10 胜起 +1%）；地下至尊晶洞（10%）自第 10 颗起 +2.5%（三石共享计数）；游乐厅推币机累计投 3,300 球保底掉落胡地石。"
    },
    {
      "title": "8 只传说 Mega 团本（v0.6.291 精英 V 直开异色）",
      "desc": "超级超梦 X/Y、超级拉帝亚斯/拉帝欧斯、原始盖欧卡/原始固拉多、超级烈空坐、超级蒂安希共 8 只，于巴黎时间每周二轮换开放（周三–周一 Event 页提前预告属性/招式/所需本体与 12 只推荐宝可梦，无本体则锁定）。无需进化石：先以每球 1% 捕获（离线可续），捕获后解锁精英 I–V（精英 I/II/IV/V 共赠 4 颗至尊宝石，精英 III 赠专属边框）；v0.6.291 起通关精英 V 后无需前置解锁战，首胜起即以每球 1% 捕获异色并支持离线挂机。"
    },
    {
      "title": "绝大多数 Mega 石需先通关卡洛斯联盟",
      "desc": "仅主线期间的 4 处剧情赠送可提前获得普通 Mega 石：Ch.85 密阿雷研究所关都御三家（1 颗）、Ch.86 地连洞窟剧情首领（普通大嘴娃石）、Ch.89 精通塔可尔妮（普通路卡利欧石）与 Ch.95 冠军之路剧情首领（普通班基拉斯石）；其余野外掉落、金色据点、章节 Mega 团本、地下至尊晶洞、游乐厅推币机、对战塔、培育屋与满阶奖励均需击败卡洛斯冠军卡露妮后激活。"
    }
  ],
  "legendaries": [
    {
      "id": 716,
      "name": "哲尔尼亚斯",
      "types": [
        "fairy"
      ],
      "stats": {
        "hp": 126,
        "atk": 131,
        "def": 95,
        "spa": 131,
        "spd": 98,
        "spe": 99
      },
      "bst": 680,
      "burst": "moonblast",
      "burstName": "月亮之力",
      "when": "白天",
      "weather": null,
      "k0": {
        "hp": 6.05,
        "power": 0.63
      },
      "k1": {
        "hp": 6,
        "power": 0.97
      },
      "k5": {
        "hp": 6,
        "power": 0.97
      },
      "unlock": {
        "summary": "通关卡洛斯联盟（获得卡洛斯冠军徽章）后，再累计孵化 50 颗蛋；仅限白天出现。",
        "steps": [
          "通关卡洛斯联盟（击败冠军卡露妮获得 Maître Kalos 徽章）",
          "在培育屋累计孵化 50 颗蛋（获得卡洛斯冠军徽章后开始计数）",
          "在白天时段前往卡洛斯神兽区「闪焰队秘密基地」触发挑战"
        ],
        "time": "白天",
        "weather": null
      },
      "countersE1": {
        "winRate": 0,
        "avgTurns": 17.7,
        "squad": [
          {
            "id": 385,
            "name": "基拉祈"
          },
          {
            "id": 89,
            "name": "臭臭泥"
          },
          {
            "id": 376,
            "name": "巨金怪"
          },
          {
            "id": 589,
            "name": "骑士蜗牛"
          },
          {
            "id": 94,
            "name": "耿鬼"
          },
          {
            "id": 407,
            "name": "罗丝雷朵"
          }
        ]
      },
      "countersE5": {
        "winRate": 0,
        "avgTurns": 20.4,
        "squad": [
          {
            "id": 70941,
            "name": "超级耿鬼"
          },
          {
            "id": 385,
            "name": "基拉祈"
          },
          {
            "id": 376,
            "name": "巨金怪"
          },
          {
            "id": 462,
            "name": "自爆磁怪"
          },
          {
            "id": 306,
            "name": "波士可多拉"
          },
          {
            "id": 601,
            "name": "齿轮怪"
          }
        ]
      }
    },
    {
      "id": 717,
      "name": "伊裴尔塔尔",
      "types": [
        "dark",
        "flying"
      ],
      "stats": {
        "hp": 126,
        "atk": 131,
        "def": 95,
        "spa": 131,
        "spd": 98,
        "spe": 99
      },
      "bst": 680,
      "burst": "oblivion-wing",
      "burstName": "归天之翼",
      "when": "夜晚",
      "weather": null,
      "k0": {
        "hp": 6.01,
        "power": 0.505
      },
      "k1": {
        "hp": 6,
        "power": 0.76
      },
      "k5": {
        "hp": 6,
        "power": 0.76
      },
      "unlock": {
        "summary": "通关卡洛斯联盟后，全存档累计击败 30,000 只宝可梦；仅限夜晚出现。",
        "steps": [
          "通关卡洛斯联盟（击败冠军卡露妮）",
          "全游戏累计击倒（KO）总数达到 30,000 只（历史累计有效）",
          "在夜晚时段前往卡洛斯神兽区「闪焰队秘密基地」触发挑战"
        ],
        "time": "夜晚",
        "weather": null
      },
      "countersE1": {
        "winRate": 100,
        "avgTurns": 12.3,
        "squad": [
          {
            "id": 64602,
            "name": "焰白酋雷姆"
          },
          {
            "id": 409,
            "name": "战槌龙"
          },
          {
            "id": 462,
            "name": "自爆磁怪"
          },
          {
            "id": 181,
            "name": "电龙"
          },
          {
            "id": 697,
            "name": "怪颚龙"
          },
          {
            "id": 526,
            "name": "庞岩怪"
          }
        ]
      },
      "countersE5": {
        "winRate": 0,
        "avgTurns": 22.3,
        "squad": [
          {
            "id": 64601,
            "name": "暗黑酋雷姆"
          },
          {
            "id": 72481,
            "name": "超级班基拉斯"
          },
          {
            "id": 462,
            "name": "自爆磁怪"
          },
          {
            "id": 697,
            "name": "怪颚龙"
          },
          {
            "id": 567,
            "name": "始祖大鸟"
          },
          {
            "id": 464,
            "name": "超甲狂犀"
          }
        ]
      }
    },
    {
      "id": 718,
      "name": "基格尔德",
      "types": [
        "dragon",
        "ground"
      ],
      "stats": {
        "hp": 108,
        "atk": 100,
        "def": 121,
        "spa": 81,
        "spd": 95,
        "spe": 95
      },
      "bst": 600,
      "burst": "thousand-arrows",
      "burstName": "千箭齐发",
      "when": "全天",
      "weather": null,
      "k0": {
        "hp": 10.31,
        "power": 0.582
      },
      "k1": {
        "hp": 6,
        "power": 1.64
      },
      "k5": {
        "hp": 6,
        "power": 1.64
      },
      "unlock": {
        "summary": "同时拥有哲尔尼亚斯（#716）与伊裴尔塔尔（#717），并在卡洛斯刷齐 100 个基格尔德细胞。",
        "steps": [
          "先捕获 #716 哲尔尼亚斯 与 #717 伊裴尔塔尔",
          "拥有双神后，在卡洛斯地区击败野生宝可梦有 5% 概率掉落「基格尔德细胞」",
          "累计集齐 100 个基格尔德细胞后，前往「终结洞窟」解锁挑战"
        ],
        "time": "全天",
        "weather": null
      },
      "countersE1": {
        "winRate": 61,
        "avgTurns": 8.4,
        "squad": [
          {
            "id": 64602,
            "name": "焰白酋雷姆"
          },
          {
            "id": 471,
            "name": "冰伊布"
          },
          {
            "id": 460,
            "name": "暴雪王"
          },
          {
            "id": 365,
            "name": "帝牙海狮"
          },
          {
            "id": 584,
            "name": "双倍多多冰"
          },
          {
            "id": 713,
            "name": "冰岩怪"
          }
        ]
      },
      "countersE5": {
        "winRate": 0,
        "avgTurns": 13.6,
        "squad": [
          {
            "id": 64602,
            "name": "焰白酋雷姆"
          },
          {
            "id": 74601,
            "name": "超级暴雪王"
          },
          {
            "id": 471,
            "name": "冰伊布"
          },
          {
            "id": 365,
            "name": "帝牙海狮"
          },
          {
            "id": 584,
            "name": "双倍多多冰"
          },
          {
            "id": 131,
            "name": "拉普拉斯"
          }
        ]
      }
    },
    {
      "id": 719,
      "name": "蒂安希",
      "types": [
        "rock",
        "fairy"
      ],
      "stats": {
        "hp": 50,
        "atk": 100,
        "def": 150,
        "spa": 100,
        "spd": 150,
        "spe": 50
      },
      "bst": 600,
      "burst": "diamond-storm",
      "burstName": "钻石风暴",
      "when": "全天",
      "weather": null,
      "k0": {
        "hp": 10.55,
        "power": 0.866
      },
      "k1": {
        "hp": 6,
        "power": 2.18
      },
      "k5": {
        "hp": 6,
        "power": 2.18
      },
      "unlock": {
        "summary": "捕获并拥有 #703 小碎钻（卡洛斯群聚战专属）即可在「映照洞窟」解锁，难度最亲民。",
        "steps": [
          "在卡洛斯野外触发群聚战（2.5% 概率，5 只 1 组），捕获 #703 小碎钻",
          "拥有小碎钻后直接前往「映照洞窟」解锁蒂安希挑战（击败格斗徽章后开放）",
          "推荐作为卡洛斯最早入手的神兽，且后续可在 Mega 团本获取 超级蒂安希"
        ],
        "time": "全天",
        "weather": null
      },
      "countersE1": {
        "winRate": 100,
        "avgTurns": 8.1,
        "squad": [
          {
            "id": 49316,
            "name": "阿尔宙斯 (钢)"
          },
          {
            "id": 376,
            "name": "巨金怪"
          },
          {
            "id": 530,
            "name": "龙头地鼠"
          },
          {
            "id": 306,
            "name": "波士可多拉"
          },
          {
            "id": 462,
            "name": "自爆磁怪"
          },
          {
            "id": 208,
            "name": "大钢蛇"
          }
        ]
      },
      "countersE5": {
        "winRate": 21,
        "avgTurns": 19.2,
        "squad": [
          {
            "id": 72081,
            "name": "超级大钢蛇"
          },
          {
            "id": 49316,
            "name": "阿尔宙斯 (钢)"
          },
          {
            "id": 376,
            "name": "巨金怪"
          },
          {
            "id": 306,
            "name": "波士可多拉"
          },
          {
            "id": 462,
            "name": "自爆磁怪"
          },
          {
            "id": 601,
            "name": "齿轮怪"
          }
        ]
      }
    },
    {
      "id": 720,
      "name": "胡帕",
      "types": [
        "psychic",
        "ghost"
      ],
      "stats": {
        "hp": 80,
        "atk": 110,
        "def": 60,
        "spa": 150,
        "spd": 130,
        "spe": 70
      },
      "bst": 600,
      "burst": "hyperspace-hole",
      "burstName": "异次元洞",
      "when": "全天",
      "weather": null,
      "k0": {
        "hp": 20.84,
        "power": 1.259
      },
      "k1": {
        "hp": 11.34,
        "power": 1.69
      },
      "k5": {
        "hp": 11.34,
        "power": 1.69
      },
      "unlock": {
        "summary": "完成卡洛斯地区图鉴（#650–#721 常规图鉴收集）后在「巴蒂斯克」解锁。",
        "steps": [
          "收集完成卡洛斯地区图鉴（不含未解锁幻兽）",
          "前往「巴蒂斯克」挑战惩戒胡帕（高特攻超能/幽灵双属性）",
          "通关胡帕精英 I 可获得「惩戒之壶」，用于解锁解放胡帕"
        ],
        "time": "全天",
        "weather": null
      },
      "countersE1": {
        "winRate": 100,
        "avgTurns": 7.7,
        "squad": [
          {
            "id": 717,
            "name": "伊裴尔塔尔"
          },
          {
            "id": 248,
            "name": "班基拉斯"
          },
          {
            "id": 675,
            "name": "霸道熊猫"
          },
          {
            "id": 461,
            "name": "玛狃拉"
          },
          {
            "id": 553,
            "name": "流氓鳄"
          },
          {
            "id": 625,
            "name": "劈斩司令"
          }
        ]
      },
      "countersE5": {
        "winRate": 5,
        "avgTurns": 18.9,
        "squad": [
          {
            "id": 72481,
            "name": "超级班基拉斯"
          },
          {
            "id": 717,
            "name": "伊裴尔塔尔"
          },
          {
            "id": 248,
            "name": "班基拉斯"
          },
          {
            "id": 635,
            "name": "三首恶龙"
          },
          {
            "id": 197,
            "name": "月亮伊布"
          },
          {
            "id": 477,
            "name": "黑夜魔灵"
          }
        ]
      }
    },
    {
      "id": 72001,
      "name": "解放胡帕",
      "types": [
        "psychic",
        "dark"
      ],
      "stats": {
        "hp": 80,
        "atk": 160,
        "def": 60,
        "spa": 170,
        "spd": 130,
        "spe": 80
      },
      "bst": 680,
      "burst": "hyperspace-hole",
      "burstName": "异次元洞",
      "when": "全天",
      "weather": null,
      "k0": {
        "hp": 18.41,
        "power": 0.256
      },
      "k1": {
        "hp": 6,
        "power": 1
      },
      "k5": {
        "hp": 6,
        "power": 1
      },
      "unlock": {
        "summary": "拥有 #720 惩戒胡帕，并击败胡帕精英 I 获得道具「惩戒之壶」后解锁。",
        "steps": [
          "先捕获 #720 惩戒胡帕",
          "挑战并击败 惩戒胡帕 · 精英 I，必得关键道具「惩戒之壶」",
          "持有惩戒之壶即可解锁 680 种族值（物攻 160 / 特攻 170）的解放胡帕"
        ],
        "time": "全天",
        "weather": null
      },
      "countersE1": {
        "winRate": 100,
        "avgTurns": 4.2,
        "squad": [
          {
            "id": 589,
            "name": "骑士蜗牛"
          },
          {
            "id": 649,
            "name": "盖诺赛克特"
          },
          {
            "id": 212,
            "name": "巨钳螳螂"
          },
          {
            "id": 214,
            "name": "赫拉克罗斯"
          },
          {
            "id": 348,
            "name": "太古盔甲"
          },
          {
            "id": 464,
            "name": "超甲狂犀"
          }
        ]
      },
      "countersE5": {
        "winRate": 62,
        "avgTurns": 17.6,
        "squad": [
          {
            "id": 72121,
            "name": "超级巨钳螳螂"
          },
          {
            "id": 649,
            "name": "盖诺赛克特"
          },
          {
            "id": 464,
            "name": "超甲狂犀"
          },
          {
            "id": 637,
            "name": "火神蛾"
          },
          {
            "id": 567,
            "name": "始祖大鸟"
          },
          {
            "id": 248,
            "name": "班基拉斯"
          }
        ]
      }
    },
    {
      "id": 721,
      "name": "波尔凯尼恩",
      "types": [
        "fire",
        "water"
      ],
      "stats": {
        "hp": 80,
        "atk": 110,
        "def": 120,
        "spa": 130,
        "spd": 90,
        "spe": 70
      },
      "bst": 600,
      "burst": "steam-eruption",
      "burstName": "蒸汽爆炸",
      "when": "全天",
      "weather": "下雪",
      "k0": {
        "hp": 6.72,
        "power": 0.332
      },
      "k1": {
        "hp": 6,
        "power": 0.95
      },
      "k5": {
        "hp": 6,
        "power": 0.95
      },
      "unlock": {
        "summary": "捕获卡洛斯地区全部火系与水系宝可梦；仅限下雪天气解锁挑战。",
        "steps": [
          "收齐卡洛斯图鉴（#650–#721）中所有火系与水系宝可梦",
          "等待或切换至下雪天气（Snow）",
          "前往波尔凯尼恩专属神兽区触发挑战（水+火双属性，无 4 倍弱点）"
        ],
        "time": "全天",
        "weather": "下雪"
      },
      "countersE1": {
        "winRate": 2,
        "avgTurns": 13.8,
        "squad": [
          {
            "id": 644,
            "name": "捷克罗姆"
          },
          {
            "id": 47902,
            "name": "洛托姆 (清洗形态)"
          },
          {
            "id": 181,
            "name": "电龙"
          },
          {
            "id": 47905,
            "name": "洛托姆 (切割形态)"
          },
          {
            "id": 462,
            "name": "自爆磁怪"
          },
          {
            "id": 135,
            "name": "雷伊布"
          }
        ]
      },
      "countersE5": {
        "winRate": 0,
        "avgTurns": 17,
        "squad": [
          {
            "id": 73821,
            "name": "原始盖欧卡"
          },
          {
            "id": 47902,
            "name": "洛托姆 (清洗形态)"
          },
          {
            "id": 47905,
            "name": "洛托姆 (切割形态)"
          },
          {
            "id": 462,
            "name": "自爆磁怪"
          },
          {
            "id": 135,
            "name": "雷伊布"
          },
          {
            "id": 47904,
            "name": "洛托姆 (旋转形态)"
          }
        ]
      }
    }
  ],
  "megas": [
    {
      "id": 71501,
      "baseId": 150,
      "baseName": "超梦",
      "name": "超级超梦X",
      "types": [
        "psychic",
        "fighting"
      ],
      "stats": {
        "hp": 106,
        "atk": 190,
        "def": 100,
        "spa": 154,
        "spd": 100,
        "spe": 130
      },
      "bst": 780,
      "bstDelta": 100,
      "tier": "EX",
      "isLegendRaid": true,
      "stoneKey": null,
      "stoneName": "周常团本捕获",
      "cat": "mega_raid",
      "catLabel": "Mega神兽团本",
      "obtain": "巴黎时间每周二轮换开放（周三–周一 Event 页预告，需持有本体，无需 Mega 石）；先以每球 1% 捕获（离线续捕），捕获后开启精英 I–V（精英 I/II/IV/V 共赠 4 颗至尊宝石，精英 III 奖励限定边框）；v0.6.291 起通关精英 V 后无需前置解锁战，首胜起即以每球 1% 捕获异色并支持离线挂机",
      "topMoves": [
        "精神击破(130)",
        "近身战(120)"
      ],
      "raidSim": {
        "burst": "psystrike",
        "burstName": "精神击破",
        "k1": {
          "hp": 3.6,
          "power": 0.95
        },
        "k5": {
          "hp": 3.6,
          "power": 0.95
        },
        "e1": {
          "winRate": 100,
          "avgTurns": 11.4,
          "squad": [
            {
              "id": 249,
              "name": "洛奇亚"
            },
            {
              "id": 282,
              "name": "沙奈朵"
            },
            {
              "id": 442,
              "name": "花岩怪"
            },
            {
              "id": 149,
              "name": "快龙"
            },
            {
              "id": 628,
              "name": "勇士雄鹰"
            },
            {
              "id": 671,
              "name": "花洁夫人"
            }
          ]
        },
        "e5": {
          "winRate": 0,
          "avgTurns": 12.8,
          "squad": [
            {
              "id": 73841,
              "name": "超级烈空坐"
            },
            {
              "id": 149,
              "name": "快龙"
            },
            {
              "id": 373,
              "name": "暴飞龙"
            },
            {
              "id": 671,
              "name": "花洁夫人"
            },
            {
              "id": 67101,
              "name": "花洁夫人 (黄花)"
            },
            {
              "id": 67102,
              "name": "花洁夫人 (橙花)"
            }
          ]
        }
      }
    },
    {
      "id": 71502,
      "baseId": 150,
      "baseName": "超梦",
      "name": "超级超梦Y",
      "types": [
        "psychic"
      ],
      "stats": {
        "hp": 106,
        "atk": 150,
        "def": 70,
        "spa": 194,
        "spd": 120,
        "spe": 140
      },
      "bst": 780,
      "bstDelta": 100,
      "tier": "EX",
      "isLegendRaid": true,
      "stoneKey": null,
      "stoneName": "周常团本捕获",
      "cat": "mega_raid",
      "catLabel": "Mega神兽团本",
      "obtain": "巴黎时间每周二轮换开放（周三–周一 Event 页预告，需持有本体，无需 Mega 石）；先以每球 1% 捕获（离线续捕），捕获后开启精英 I–V（精英 I/II/IV/V 共赠 4 颗至尊宝石，精英 III 奖励限定边框）；v0.6.291 起通关精英 V 后无需前置解锁战，首胜起即以每球 1% 捕获异色并支持离线挂机",
      "topMoves": [
        "精神击破(130)",
        "预知未来(120)"
      ],
      "raidSim": {
        "burst": "psystrike",
        "burstName": "精神击破",
        "k1": {
          "hp": 4.5,
          "power": 0.75
        },
        "k5": {
          "hp": 4.5,
          "power": 0.75
        },
        "e1": {
          "winRate": 100,
          "avgTurns": 8.6,
          "squad": [
            {
              "id": 589,
              "name": "骑士蜗牛"
            },
            {
              "id": 717,
              "name": "伊裴尔塔尔"
            },
            {
              "id": 442,
              "name": "花岩怪"
            },
            {
              "id": 212,
              "name": "巨钳螳螂"
            },
            {
              "id": 623,
              "name": "泥偶巨人"
            },
            {
              "id": 687,
              "name": "乌贼王"
            }
          ]
        },
        "e5": {
          "winRate": 0,
          "avgTurns": 12.7,
          "squad": [
            {
              "id": 72141,
              "name": "超级赫拉克罗斯"
            },
            {
              "id": 48701,
              "name": "骑拉帝纳 (起源形态)"
            },
            {
              "id": 248,
              "name": "班基拉斯"
            },
            {
              "id": 477,
              "name": "黑夜魔灵"
            },
            {
              "id": 464,
              "name": "超甲狂犀"
            },
            {
              "id": 289,
              "name": "请假王"
            }
          ]
        }
      }
    },
    {
      "id": 73841,
      "baseId": 384,
      "baseName": "烈空坐",
      "name": "超级烈空坐",
      "types": [
        "dragon",
        "flying"
      ],
      "stats": {
        "hp": 105,
        "atk": 180,
        "def": 100,
        "spa": 180,
        "spd": 100,
        "spe": 115
      },
      "bst": 780,
      "bstDelta": 100,
      "tier": "EX",
      "isLegendRaid": true,
      "stoneKey": null,
      "stoneName": "周常团本捕获",
      "cat": "mega_raid",
      "catLabel": "Mega神兽团本",
      "obtain": "巴黎时间每周二轮换开放（周三–周一 Event 页预告，需持有本体，无需 Mega 石）；先以每球 1% 捕获（离线续捕），捕获后开启精英 I–V（精英 I/II/IV/V 共赠 4 颗至尊宝石，精英 III 奖励限定边框）；v0.6.291 起通关精英 V 后无需前置解锁战，首胜起即以每球 1% 捕获异色并支持离线挂机",
      "topMoves": [
        "流星群(130)",
        "画龙点睛(120)"
      ],
      "raidSim": {
        "burst": "dragon-ascent",
        "burstName": "画龙点睛",
        "k1": {
          "hp": 4.5,
          "power": 0.68
        },
        "k5": {
          "hp": 4.5,
          "power": 0.68
        },
        "e1": {
          "winRate": 100,
          "avgTurns": 5.1,
          "squad": [
            {
              "id": 64601,
              "name": "暗黑酋雷姆"
            },
            {
              "id": 471,
              "name": "冰伊布"
            },
            {
              "id": 461,
              "name": "玛狃拉"
            },
            {
              "id": 47903,
              "name": "洛托姆 (结冰形态)"
            },
            {
              "id": 699,
              "name": "冰雪巨龙"
            },
            {
              "id": 584,
              "name": "双倍多多冰"
            }
          ]
        },
        "e5": {
          "winRate": 87,
          "avgTurns": 13,
          "squad": [
            {
              "id": 64601,
              "name": "暗黑酋雷姆"
            },
            {
              "id": 699,
              "name": "冰雪巨龙"
            },
            {
              "id": 471,
              "name": "冰伊布"
            },
            {
              "id": 47903,
              "name": "洛托姆 (结冰形态)"
            },
            {
              "id": 72481,
              "name": "超级班基拉斯"
            },
            {
              "id": 365,
              "name": "帝牙海狮"
            }
          ]
        }
      }
    },
    {
      "id": 73821,
      "baseId": 382,
      "baseName": "盖欧卡",
      "name": "原始盖欧卡",
      "types": [
        "water"
      ],
      "stats": {
        "hp": 100,
        "atk": 150,
        "def": 90,
        "spa": 180,
        "spd": 160,
        "spe": 90
      },
      "bst": 770,
      "bstDelta": 100,
      "tier": "EX",
      "isLegendRaid": true,
      "stoneKey": null,
      "stoneName": "周常团本捕获",
      "cat": "mega_raid",
      "catLabel": "Mega神兽团本",
      "obtain": "巴黎时间每周二轮换开放（周三–周一 Event 页预告，需持有本体，无需 Mega 石）；先以每球 1% 捕获（离线续捕），捕获后开启精英 I–V（精英 I/II/IV/V 共赠 4 颗至尊宝石，精英 III 奖励限定边框）；v0.6.291 起通关精英 V 后无需前置解锁战，首胜起即以每球 1% 捕获异色并支持离线挂机",
      "topMoves": [
        "根源波动(160)",
        "喷水(150)"
      ],
      "raidSim": {
        "burst": "origin-pulse",
        "burstName": "根源波动",
        "k1": {
          "hp": 4.5,
          "power": 0.71
        },
        "k5": {
          "hp": 4.5,
          "power": 0.71
        },
        "e1": {
          "winRate": 100,
          "avgTurns": 10.3,
          "squad": [
            {
              "id": 644,
              "name": "捷克罗姆"
            },
            {
              "id": 598,
              "name": "坚果哑铃"
            },
            {
              "id": 652,
              "name": "布里卡隆"
            },
            {
              "id": 460,
              "name": "暴雪王"
            },
            {
              "id": 154,
              "name": "大竺葵"
            },
            {
              "id": 706,
              "name": "黏美龙"
            }
          ]
        },
        "e5": {
          "winRate": 0,
          "avgTurns": 16.9,
          "squad": [
            {
              "id": 644,
              "name": "捷克罗姆"
            },
            {
              "id": 74601,
              "name": "超级暴雪王"
            },
            {
              "id": 652,
              "name": "布里卡隆"
            },
            {
              "id": 470,
              "name": "叶伊布"
            },
            {
              "id": 103,
              "name": "椰蛋树"
            },
            {
              "id": 154,
              "name": "大竺葵"
            }
          ]
        }
      }
    },
    {
      "id": 73831,
      "baseId": 383,
      "baseName": "固拉多",
      "name": "原始固拉多",
      "types": [
        "ground",
        "fire"
      ],
      "stats": {
        "hp": 100,
        "atk": 180,
        "def": 160,
        "spa": 150,
        "spd": 90,
        "spe": 90
      },
      "bst": 770,
      "bstDelta": 100,
      "tier": "EX",
      "isLegendRaid": true,
      "stoneKey": null,
      "stoneName": "周常团本捕获",
      "cat": "mega_raid",
      "catLabel": "Mega神兽团本",
      "obtain": "巴黎时间每周二轮换开放（周三–周一 Event 页预告，需持有本体，无需 Mega 石）；先以每球 1% 捕获（离线续捕），捕获后开启精英 I–V（精英 I/II/IV/V 共赠 4 颗至尊宝石，精英 III 奖励限定边框）；v0.6.291 起通关精英 V 后无需前置解锁战，首胜起即以每球 1% 捕获异色并支持离线挂机",
      "topMoves": [
        "喷火(150)",
        "断崖之剑(120)"
      ],
      "raidSim": {
        "burst": "precipice-blades",
        "burstName": "断崖之剑",
        "k1": {
          "hp": 4.5,
          "power": 0.79
        },
        "k5": {
          "hp": 4.5,
          "power": 0.79
        },
        "e1": {
          "winRate": 100,
          "avgTurns": 5.5,
          "squad": [
            {
              "id": 382,
              "name": "盖欧卡"
            },
            {
              "id": 226,
              "name": "巨翅飞鱼"
            },
            {
              "id": 80,
              "name": "呆壳兽"
            },
            {
              "id": 693,
              "name": "钢炮臂虾"
            },
            {
              "id": 272,
              "name": "乐天河童"
            },
            {
              "id": 503,
              "name": "大剑鬼"
            }
          ]
        },
        "e5": {
          "winRate": 3,
          "avgTurns": 10.7,
          "squad": [
            {
              "id": 73821,
              "name": "原始盖欧卡"
            },
            {
              "id": 503,
              "name": "大剑鬼"
            },
            {
              "id": 134,
              "name": "水伊布"
            },
            {
              "id": 365,
              "name": "帝牙海狮"
            },
            {
              "id": 350,
              "name": "美纳斯"
            },
            {
              "id": 121,
              "name": "宝石海星"
            }
          ]
        }
      }
    },
    {
      "id": 72481,
      "baseId": 248,
      "baseName": "班基拉斯",
      "name": "超级班基拉斯",
      "types": [
        "rock",
        "dark"
      ],
      "stats": {
        "hp": 100,
        "atk": 164,
        "def": 150,
        "spa": 95,
        "spd": 120,
        "spe": 71
      },
      "bst": 700,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": false,
      "stoneKey": "tyranitarite",
      "stoneName": "班基拉斯进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "卡洛斯主线 Ch.95「冠军之路」剧情首领「超级班基拉斯」击败必得普通石；通关卡洛斯联盟后野外任意栖息地击败幼基拉斯/沙基拉斯/班基拉斯家族有 3% 基础概率掉落（第 50 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "尖石攻击(100)",
        "欺诈(95)"
      ],
      "raidSim": null
    },
    {
      "id": 73731,
      "baseId": 373,
      "baseName": "暴飞龙",
      "name": "超级暴飞龙",
      "types": [
        "dragon",
        "flying"
      ],
      "stats": {
        "hp": 95,
        "atk": 145,
        "def": 130,
        "spa": 120,
        "spd": 90,
        "spe": 120
      },
      "bst": 700,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": false,
      "stoneKey": "salamencite",
      "stoneName": "暴飞龙进化石",
      "cat": "rank5",
      "catLabel": "满阶奖励",
      "obtain": "通关卡洛斯联盟后，将「暴飞龙」在地下洞窟升至满阶（Rank 5）直接解锁；普通满阶给普通石，闪光满阶给闪光石",
      "topMoves": [
        "逆鳞(120)",
        "飞翔(90)"
      ],
      "raidSim": null
    },
    {
      "id": 73761,
      "baseId": 376,
      "baseName": "巨金怪",
      "name": "超级巨金怪",
      "types": [
        "steel",
        "psychic"
      ],
      "stats": {
        "hp": 80,
        "atk": 145,
        "def": 150,
        "spa": 105,
        "spd": 110,
        "spe": 110
      },
      "bst": 700,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": false,
      "stoneKey": "metagrossite",
      "stoneName": "巨金怪进化石",
      "cat": "tower",
      "catLabel": "对战塔",
      "obtain": "通关卡洛斯联盟后，对战塔最高纪录达到 165 层解锁普通巨金怪石，达到 200 层解锁闪光巨金怪石",
      "topMoves": [
        "预知未来(120)",
        "彗星拳(90)"
      ],
      "raidSim": null
    },
    {
      "id": 73801,
      "baseId": 380,
      "baseName": "拉帝亚斯",
      "name": "超级拉帝亚斯",
      "types": [
        "dragon",
        "psychic"
      ],
      "stats": {
        "hp": 80,
        "atk": 100,
        "def": 120,
        "spa": 140,
        "spd": 150,
        "spe": 110
      },
      "bst": 700,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": true,
      "stoneKey": null,
      "stoneName": "周常团本捕获",
      "cat": "mega_raid",
      "catLabel": "Mega神兽团本",
      "obtain": "巴黎时间每周二轮换开放（周三–周一 Event 页预告，需持有本体，无需 Mega 石）；先以每球 1% 捕获（离线续捕），捕获后开启精英 I–V（精英 I/II/IV/V 共赠 4 颗至尊宝石，精英 III 奖励限定边框）；v0.6.291 起通关精英 V 后无需前置解锁战，首胜起即以每球 1% 捕获异色并支持离线挂机",
      "topMoves": [
        "薄雾球(130)",
        "流星群(130)"
      ],
      "raidSim": {
        "burst": "mist-ball",
        "burstName": "薄雾球",
        "k1": {
          "hp": 4.5,
          "power": 0.83
        },
        "k5": {
          "hp": 4.5,
          "power": 0.83
        },
        "e1": {
          "winRate": 100,
          "avgTurns": 11.2,
          "squad": [
            {
              "id": 483,
              "name": "帝牙卢卡"
            },
            {
              "id": 589,
              "name": "骑士蜗牛"
            },
            {
              "id": 149,
              "name": "快龙"
            },
            {
              "id": 282,
              "name": "沙奈朵"
            },
            {
              "id": 445,
              "name": "烈咬陆鲨"
            },
            {
              "id": 373,
              "name": "暴飞龙"
            }
          ]
        },
        "e5": {
          "winRate": 0,
          "avgTurns": 12.1,
          "squad": [
            {
              "id": 64601,
              "name": "暗黑酋雷姆"
            },
            {
              "id": 74451,
              "name": "超级烈咬陆鲨"
            },
            {
              "id": 149,
              "name": "快龙"
            },
            {
              "id": 612,
              "name": "双斧战龙"
            },
            {
              "id": 445,
              "name": "烈咬陆鲨"
            },
            {
              "id": 373,
              "name": "暴飞龙"
            }
          ]
        }
      }
    },
    {
      "id": 73811,
      "baseId": 381,
      "baseName": "拉帝欧斯",
      "name": "超级拉帝欧斯",
      "types": [
        "dragon",
        "psychic"
      ],
      "stats": {
        "hp": 80,
        "atk": 130,
        "def": 100,
        "spa": 160,
        "spd": 120,
        "spe": 110
      },
      "bst": 700,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": true,
      "stoneKey": null,
      "stoneName": "周常团本捕获",
      "cat": "mega_raid",
      "catLabel": "Mega神兽团本",
      "obtain": "巴黎时间每周二轮换开放（周三–周一 Event 页预告，需持有本体，无需 Mega 石）；先以每球 1% 捕获（离线续捕），捕获后开启精英 I–V（精英 I/II/IV/V 共赠 4 颗至尊宝石，精英 III 奖励限定边框）；v0.6.291 起通关精英 V 后无需前置解锁战，首胜起即以每球 1% 捕获异色并支持离线挂机",
      "topMoves": [
        "洁净光芒(130)",
        "流星群(130)"
      ],
      "raidSim": {
        "burst": "luster-purge",
        "burstName": "洁净光芒",
        "k1": {
          "hp": 4.5,
          "power": 0.87
        },
        "k5": {
          "hp": 4.5,
          "power": 0.87
        },
        "e1": {
          "winRate": 100,
          "avgTurns": 9.4,
          "squad": [
            {
              "id": 483,
              "name": "帝牙卢卡"
            },
            {
              "id": 589,
              "name": "骑士蜗牛"
            },
            {
              "id": 282,
              "name": "沙奈朵"
            },
            {
              "id": 149,
              "name": "快龙"
            },
            {
              "id": 445,
              "name": "烈咬陆鲨"
            },
            {
              "id": 373,
              "name": "暴飞龙"
            }
          ]
        },
        "e5": {
          "winRate": 0,
          "avgTurns": 10.9,
          "squad": [
            {
              "id": 64601,
              "name": "暗黑酋雷姆"
            },
            {
              "id": 74451,
              "name": "超级烈咬陆鲨"
            },
            {
              "id": 149,
              "name": "快龙"
            },
            {
              "id": 612,
              "name": "双斧战龙"
            },
            {
              "id": 445,
              "name": "烈咬陆鲨"
            },
            {
              "id": 373,
              "name": "暴飞龙"
            }
          ]
        }
      }
    },
    {
      "id": 74451,
      "baseId": 445,
      "baseName": "烈咬陆鲨",
      "name": "超级烈咬陆鲨",
      "types": [
        "dragon",
        "ground"
      ],
      "stats": {
        "hp": 108,
        "atk": 170,
        "def": 115,
        "spa": 120,
        "spd": 95,
        "spe": 92
      },
      "bst": 700,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": false,
      "stoneKey": "garchompite",
      "stoneName": "烈咬陆鲨进化石",
      "cat": "rank5",
      "catLabel": "满阶奖励",
      "obtain": "通关卡洛斯联盟后，将「烈咬陆鲨」在地下洞窟升至满阶（Rank 5）直接解锁；普通满阶给普通石，闪光满阶给闪光石",
      "topMoves": [
        "逆鳞(120)",
        "地震(100)"
      ],
      "raidSim": null
    },
    {
      "id": 77191,
      "baseId": 719,
      "baseName": "蒂安希",
      "name": "超级蒂安希",
      "types": [
        "rock",
        "fairy"
      ],
      "stats": {
        "hp": 50,
        "atk": 160,
        "def": 110,
        "spa": 160,
        "spd": 110,
        "spe": 110
      },
      "bst": 700,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": true,
      "stoneKey": null,
      "stoneName": "周常团本捕获",
      "cat": "mega_raid",
      "catLabel": "Mega神兽团本",
      "obtain": "巴黎时间每周二轮换开放（周三–周一 Event 页预告，需持有本体，无需 Mega 石）；先以每球 1% 捕获（离线续捕），捕获后开启精英 I–V（精英 I/II/IV/V 共赠 4 颗至尊宝石，精英 III 奖励限定边框）；v0.6.291 起通关精英 V 后无需前置解锁战，首胜起即以每球 1% 捕获异色并支持离线挂机",
      "topMoves": [
        "流星光束(120)",
        "钻石风暴(100)"
      ],
      "raidSim": {
        "burst": "diamond-storm",
        "burstName": "钻石风暴",
        "k1": {
          "hp": 6,
          "power": 1.68
        },
        "k5": {
          "hp": 6,
          "power": 1.68
        },
        "e1": {
          "winRate": 100,
          "avgTurns": 6.1,
          "squad": [
            {
              "id": 49316,
              "name": "阿尔宙斯 (钢)"
            },
            {
              "id": 376,
              "name": "巨金怪"
            },
            {
              "id": 530,
              "name": "龙头地鼠"
            },
            {
              "id": 306,
              "name": "波士可多拉"
            },
            {
              "id": 462,
              "name": "自爆磁怪"
            },
            {
              "id": 208,
              "name": "大钢蛇"
            }
          ]
        },
        "e5": {
          "winRate": 97,
          "avgTurns": 13.4,
          "squad": [
            {
              "id": 72081,
              "name": "超级大钢蛇"
            },
            {
              "id": 49316,
              "name": "阿尔宙斯 (钢)"
            },
            {
              "id": 376,
              "name": "巨金怪"
            },
            {
              "id": 306,
              "name": "波士可多拉"
            },
            {
              "id": 462,
              "name": "自爆磁怪"
            },
            {
              "id": 601,
              "name": "齿轮怪"
            }
          ]
        }
      }
    },
    {
      "id": 71301,
      "baseId": 130,
      "baseName": "暴鲤龙",
      "name": "超级暴鲤龙",
      "types": [
        "water",
        "dark"
      ],
      "stats": {
        "hp": 95,
        "atk": 155,
        "def": 109,
        "spa": 70,
        "spd": 130,
        "spe": 81
      },
      "bst": 640,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": false,
      "stoneKey": "gyaradosite",
      "stoneName": "暴鲤龙进化石",
      "cat": "weather_boss",
      "catLabel": "天气Mega遭遇",
      "obtain": "通关卡洛斯联盟后，在城都「愤怒之湖」的 愤怒之湖 趁【雷暴】每小时整点 7.5% 概率激活章节 Mega 团本（不连刷；非团本时段雷暴/暴风雪降级为雨/雪），击败首领后 3% 掉落 Mega 石，第 30 胜起每胜 +0.5% 保底；普通石到手后 Boss 必闪，闪光石第 10 胜起每胜 +1% 保底（首次 10% 闪光石）",
      "topMoves": [
        "水流尾(90)",
        "攀瀑(80)"
      ],
      "raidSim": null
    },
    {
      "id": 72601,
      "baseId": 260,
      "baseName": "巨沼怪",
      "name": "超级巨沼怪",
      "types": [
        "water",
        "ground"
      ],
      "stats": {
        "hp": 100,
        "atk": 150,
        "def": 110,
        "spa": 95,
        "spd": 110,
        "spe": 70
      },
      "bst": 635,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": false,
      "stoneKey": "swampertite",
      "stoneName": "巨沼怪进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 丰缘·104号道路（限雨天） 击败 水跃鱼/沼跃鱼/巨沼怪 家族有 1% 基础概率掉落（基础 1%，第 100 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "地震(100)",
        "十万马力(95)"
      ],
      "raidSim": null
    },
    {
      "id": 70061,
      "baseId": 6,
      "baseName": "喷火龙",
      "name": "超级喷火龙X",
      "types": [
        "fire",
        "dragon"
      ],
      "stats": {
        "hp": 78,
        "atk": 130,
        "def": 111,
        "spa": 130,
        "spd": 85,
        "spe": 100
      },
      "bst": 634,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "charizardite-x",
      "stoneName": "喷火龙进化石X",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 关都·3号道路 / 关都·9号道路（限夜晚） 击败 小火龙/火恐龙/喷火龙 家族有 1% 基础概率掉落（第 100 战起每次 +0.5% 保底，喷火龙 X/Y 共享保底计数；首次 10% 闪光石）；也可在卡洛斯研究所选择对应关都御三家时免费领 1 颗",
      "topMoves": [
        "过热(130)",
        "闪焰冲锋(120)"
      ],
      "raidSim": null
    },
    {
      "id": 70062,
      "baseId": 6,
      "baseName": "喷火龙",
      "name": "超级喷火龙Y",
      "types": [
        "fire",
        "flying"
      ],
      "stats": {
        "hp": 78,
        "atk": 104,
        "def": 78,
        "spa": 159,
        "spd": 115,
        "spe": 100
      },
      "bst": 634,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": false,
      "stoneKey": "charizardite-y",
      "stoneName": "喷火龙进化石Y",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 关都·3号道路 / 关都·9号道路（限夜晚） 击败 小火龙/火恐龙/喷火龙 家族有 1% 基础概率掉落（第 100 战起每次 +0.5% 保底，喷火龙 X/Y 共享保底计数；首次 10% 闪光石）；也可在卡洛斯研究所选择对应关都御三家时免费领 1 颗",
      "topMoves": [
        "过热(130)",
        "暴风(110)"
      ],
      "raidSim": null
    },
    {
      "id": 70091,
      "baseId": 9,
      "baseName": "水箭龟",
      "name": "超级水箭龟",
      "types": [
        "water"
      ],
      "stats": {
        "hp": 79,
        "atk": 103,
        "def": 120,
        "spa": 135,
        "spd": 115,
        "spe": 78
      },
      "bst": 630,
      "bstDelta": 100,
      "tier": "S",
      "isLegendRaid": false,
      "stoneKey": "blastoisinite",
      "stoneName": "水箭龟进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 关都·1号道路 / 关都·金珠大桥（限雨天） 击败 杰尼龟/卡咪龟/水箭龟 家族有 1% 基础概率掉落（基础 1%，第 100 战起每次 +0.5% 保底；首次 10% 闪光石）；也可在卡洛斯研究所选择对应关都御三家时免费领 1 颗",
      "topMoves": [
        "水炮(110)",
        "水流尾(90)"
      ],
      "raidSim": null
    },
    {
      "id": 72541,
      "baseId": 254,
      "baseName": "蜥蜴王",
      "name": "超级蜥蜴王",
      "types": [
        "grass",
        "dragon"
      ],
      "stats": {
        "hp": 70,
        "atk": 110,
        "def": 75,
        "spa": 145,
        "spd": 85,
        "spe": 145
      },
      "bst": 630,
      "bstDelta": 100,
      "tier": "S",
      "isLegendRaid": false,
      "stoneKey": "sceptilite",
      "stoneName": "蜥蜴王进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 丰缘·101号道路 / 丰缘·119号道路 击败 木守宫/森林蜥蜴/蜥蜴王 家族有 1% 基础概率掉落（基础 1%，第 100 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "飞叶风暴(130)",
        "流星群(130)"
      ],
      "raidSim": null
    },
    {
      "id": 72571,
      "baseId": 257,
      "baseName": "火焰鸡",
      "name": "超级火焰鸡",
      "types": [
        "fire",
        "fighting"
      ],
      "stats": {
        "hp": 80,
        "atk": 160,
        "def": 80,
        "spa": 130,
        "spd": 80,
        "spe": 100
      },
      "bst": 630,
      "bstDelta": 100,
      "tier": "S+",
      "isLegendRaid": false,
      "stoneKey": "blazikenite",
      "stoneName": "火焰鸡进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 丰缘·102-103号道路（限夜晚） 击败 火稚鸡/力壮鸡/火焰鸡 家族有 1% 基础概率掉落（基础 1%，第 100 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "过热(130)",
        "闪焰冲锋(120)"
      ],
      "raidSim": null
    },
    {
      "id": 73061,
      "baseId": 306,
      "baseName": "波士可多拉",
      "name": "超级波士可多拉",
      "types": [
        "steel"
      ],
      "stats": {
        "hp": 70,
        "atk": 140,
        "def": 230,
        "spa": 60,
        "spd": 80,
        "spe": 50
      },
      "bst": 630,
      "bstDelta": 100,
      "tier": "S",
      "isLegendRaid": false,
      "stoneKey": "aggronite",
      "stoneName": "波士可多拉进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 丰缘·石之洞窟 击败 可可多拉/可多拉/波士可多拉 家族有 1% 基础概率掉落（基础 1%，第 100 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "铁尾(100)",
        "铁头(80)"
      ],
      "raidSim": null
    },
    {
      "id": 70031,
      "baseId": 3,
      "baseName": "妙蛙花",
      "name": "超级妙蛙花",
      "types": [
        "grass",
        "poison"
      ],
      "stats": {
        "hp": 80,
        "atk": 100,
        "def": 123,
        "spa": 122,
        "spd": 120,
        "spe": 80
      },
      "bst": 625,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "venusaurite",
      "stoneName": "妙蛙花进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 关都·常磐森林 击败 妙蛙种子/妙蛙草/妙蛙花 家族有 1% 基础概率掉落（基础 1%，第 100 战起每次 +0.5% 保底；首次 10% 闪光石）；也可在卡洛斯研究所选择对应关都御三家时免费领 1 颗",
      "topMoves": [
        "飞叶风暴(130)",
        "强力鞭打(120)"
      ],
      "raidSim": null
    },
    {
      "id": 74481,
      "baseId": 448,
      "baseName": "路卡利欧",
      "name": "超级路卡利欧",
      "types": [
        "fighting",
        "steel"
      ],
      "stats": {
        "hp": 70,
        "atk": 145,
        "def": 88,
        "spa": 140,
        "spd": 70,
        "spe": 112
      },
      "bst": 625,
      "bstDelta": 100,
      "tier": "S",
      "isLegendRaid": false,
      "stoneKey": "lucarionite",
      "stoneName": "路卡利欧进化石",
      "cat": "story",
      "catLabel": "剧情必得",
      "obtain": "卡洛斯主线 Ch.89「植物徽章」精通塔剧情由可尔妮直接赠送普通路卡利欧石；通关卡洛斯联盟后，Ch.89 精通塔每小时整点 7.5% 概率刷新可尔妮章节团本（无天气限制、不连刷），击败必派出的闪光超级路卡利欧 100% 必得闪光路卡利欧石！",
      "topMoves": [
        "真气弹(120)",
        "近身战(120)"
      ],
      "raidSim": null
    },
    {
      "id": 72821,
      "baseId": 282,
      "baseName": "沙奈朵",
      "name": "超级沙奈朵",
      "types": [
        "psychic",
        "fairy"
      ],
      "stats": {
        "hp": 68,
        "atk": 85,
        "def": 65,
        "spa": 165,
        "spd": 135,
        "spe": 100
      },
      "bst": 618,
      "bstDelta": 100,
      "tier": "S",
      "isLegendRaid": false,
      "stoneKey": "gardevoirite",
      "stoneName": "沙奈朵进化石",
      "cat": "rank5",
      "catLabel": "满阶奖励",
      "obtain": "通关卡洛斯联盟后，将「沙奈朵」在地下洞窟升至满阶（Rank 5）直接解锁；普通满阶给普通石，闪光满阶给闪光石",
      "topMoves": [
        "预知未来(120)",
        "食梦(100)"
      ],
      "raidSim": null
    },
    {
      "id": 74751,
      "baseId": 475,
      "baseName": "艾路雷朵",
      "name": "超级艾路雷朵",
      "types": [
        "psychic",
        "fighting"
      ],
      "stats": {
        "hp": 68,
        "atk": 165,
        "def": 95,
        "spa": 65,
        "spd": 115,
        "spe": 110
      },
      "bst": 618,
      "bstDelta": 100,
      "tier": "S",
      "isLegendRaid": false,
      "stoneKey": "galladite",
      "stoneName": "艾路雷朵进化石",
      "cat": "spot",
      "catLabel": "隐藏据点",
      "obtain": "通关卡洛斯联盟后，队伍携带「艾路雷朵 + 沙奈朵」前往 神奥·209号道路 战斗，每次判定 1% 刷新金色据点拾取（内置 15 场冷却，第 35 次起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "近身战(120)",
        "食梦(100)"
      ],
      "raidSim": null
    },
    {
      "id": 71421,
      "baseId": 142,
      "baseName": "化石翼龙",
      "name": "超级化石翼龙",
      "types": [
        "rock",
        "flying"
      ],
      "stats": {
        "hp": 80,
        "atk": 135,
        "def": 85,
        "spa": 70,
        "spd": 95,
        "spe": 150
      },
      "bst": 615,
      "bstDelta": 100,
      "tier": "S",
      "isLegendRaid": false,
      "stoneKey": "aerodactylite",
      "stoneName": "化石翼龙进化石",
      "cat": "underground",
      "catLabel": "地下通道",
      "obtain": "通关卡洛斯联盟后，地下通道开启「至尊晶洞（Supreme Geode）」有 10% 基础概率产出，自第 10 颗未出起每颗 +2.5% 保底（化石翼龙石/大钢蛇石/勾魂眼石三者同池并共享保底计数，首次 10% 闪光石）",
      "topMoves": [
        "神鸟猛击(140)",
        "尖石攻击(100)"
      ],
      "raidSim": null
    },
    {
      "id": 71811,
      "baseId": 181,
      "baseName": "电龙",
      "name": "超级电龙",
      "types": [
        "electric",
        "dragon"
      ],
      "stats": {
        "hp": 90,
        "atk": 95,
        "def": 105,
        "spa": 165,
        "spd": 110,
        "spe": 45
      },
      "bst": 610,
      "bstDelta": 100,
      "tier": "S",
      "isLegendRaid": false,
      "stoneKey": "ampharosite",
      "stoneName": "电龙进化石",
      "cat": "spot",
      "catLabel": "隐藏据点",
      "obtain": "通关卡洛斯联盟后，队伍携带「电龙」前往 城都·浅葱灯塔 战斗，每次判定 1% 刷新金色据点拾取（内置 15 场冷却，第 35 次起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "电磁炮(120)",
        "打雷(110)"
      ],
      "raidSim": null
    },
    {
      "id": 72081,
      "baseId": 208,
      "baseName": "大钢蛇",
      "name": "超级大钢蛇",
      "types": [
        "steel",
        "ground"
      ],
      "stats": {
        "hp": 75,
        "atk": 125,
        "def": 230,
        "spa": 55,
        "spd": 95,
        "spe": 30
      },
      "bst": 610,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "steelixite",
      "stoneName": "大钢蛇进化石",
      "cat": "underground",
      "catLabel": "地下通道",
      "obtain": "通关卡洛斯联盟后，地下通道开启「至尊晶洞（Supreme Geode）」有 10% 基础概率产出，自第 10 颗未出起每颗 +2.5% 保底（化石翼龙石/大钢蛇石/勾魂眼石三者同池并共享保底计数，首次 10% 闪光石）",
      "topMoves": [
        "地震(100)",
        "铁尾(100)"
      ],
      "raidSim": null
    },
    {
      "id": 70651,
      "baseId": 65,
      "baseName": "胡地",
      "name": "超级胡地",
      "types": [
        "psychic"
      ],
      "stats": {
        "hp": 55,
        "atk": 50,
        "def": 65,
        "spa": 175,
        "spd": 105,
        "spe": 150
      },
      "bst": 600,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "alakazite",
      "stoneName": "胡地进化石",
      "cat": "casino",
      "catLabel": "游乐厅",
      "obtain": "通关卡洛斯联盟后解锁游乐厅推币机（10 代币/球，累计投 3,300 球保底从顶部中央槽掉落胡地石，落入侧洞/失球格会自动传送回顶部；首次 10% 为闪光石，重复普通石自动转闪光石）",
      "topMoves": [
        "预知未来(120)",
        "精神强念(90)"
      ],
      "raidSim": null
    },
    {
      "id": 70941,
      "baseId": 94,
      "baseName": "耿鬼",
      "name": "超级耿鬼",
      "types": [
        "ghost",
        "poison"
      ],
      "stats": {
        "hp": 60,
        "atk": 65,
        "def": 80,
        "spa": 170,
        "spd": 95,
        "spe": 130
      },
      "bst": 600,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "gengarite",
      "stoneName": "耿鬼进化石",
      "cat": "spot",
      "catLabel": "隐藏据点",
      "obtain": "通关卡洛斯联盟后，队伍携带「耿鬼」前往 关都·宝可梦塔 战斗，每次判定 1% 刷新金色据点拾取（内置 15 场冷却，第 35 次起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "污泥波(95)",
        "污泥炸弹(90)"
      ],
      "raidSim": null
    },
    {
      "id": 71271,
      "baseId": 127,
      "baseName": "凯罗斯",
      "name": "超级凯罗斯",
      "types": [
        "bug",
        "flying"
      ],
      "stats": {
        "hp": 65,
        "atk": 155,
        "def": 120,
        "spa": 65,
        "spd": 90,
        "spe": 105
      },
      "bst": 600,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "pinsirite",
      "stoneName": "凯罗斯进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 城都·自然公园 / 狩猎地带（限白天） 击败 凯罗斯 家族有 3% 基础概率掉落（基础 3%，第 50 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "勇鸟猛攻(120)",
        "十字剪(80)"
      ],
      "raidSim": null
    },
    {
      "id": 72121,
      "baseId": 212,
      "baseName": "巨钳螳螂",
      "name": "超级巨钳螳螂",
      "types": [
        "bug",
        "steel"
      ],
      "stats": {
        "hp": 70,
        "atk": 150,
        "def": 140,
        "spa": 65,
        "spd": 100,
        "spe": 75
      },
      "bst": 600,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "scizorite",
      "stoneName": "巨钳螳螂进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 城都·自然公园（限白天） 击败 飞天螳螂/巨钳螳螂 家族有 3% 基础概率掉落（基础 3%，第 50 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "猛扑(80)",
        "铁头(80)"
      ],
      "raidSim": null
    },
    {
      "id": 72141,
      "baseId": 214,
      "baseName": "赫拉克罗斯",
      "name": "超级赫拉克罗斯",
      "types": [
        "bug",
        "fighting"
      ],
      "stats": {
        "hp": 80,
        "atk": 185,
        "def": 115,
        "spa": 40,
        "spd": 105,
        "spe": 75
      },
      "bst": 600,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "heracronite",
      "stoneName": "赫拉克罗斯进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 城都·33号道路 / 城都·42号道路（限白天） 击败 赫拉克罗斯 家族有 3% 基础概率掉落（基础 3%，第 50 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "超级角击(120)",
        "近身战(120)"
      ],
      "raidSim": null
    },
    {
      "id": 72291,
      "baseId": 229,
      "baseName": "黑鲁加",
      "name": "超级黑鲁加",
      "types": [
        "dark",
        "fire"
      ],
      "stats": {
        "hp": 75,
        "atk": 90,
        "def": 90,
        "spa": 140,
        "spd": 90,
        "spe": 115
      },
      "bst": 600,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "houndoominite",
      "stoneName": "黑鲁加进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 对应栖息地任意地点（限夜晚） 击败 戴鲁比/黑鲁加 家族有 1.5% 基础概率掉落（基础 1.5%，第 75 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "过热(130)",
        "大字爆炎(110)"
      ],
      "raidSim": null
    },
    {
      "id": 74601,
      "baseId": 460,
      "baseName": "暴雪王",
      "name": "超级暴雪王",
      "types": [
        "grass",
        "ice"
      ],
      "stats": {
        "hp": 90,
        "atk": 132,
        "def": 105,
        "spa": 132,
        "spd": 105,
        "spe": 30
      },
      "bst": 594,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "abomasite",
      "stoneName": "暴雪王进化石",
      "cat": "weather_boss",
      "catLabel": "天气Mega遭遇",
      "obtain": "通关卡洛斯联盟后，在神奥「切锋道馆（冰河徽章）」的 216号道路/217号道路 趁【暴风雪】每小时整点 7.5% 概率激活章节 Mega 团本（不连刷；非团本时段雷暴/暴风雪降级为雨/雪），击败首领后 3% 掉落 Mega 石，第 30 胜起每胜 +0.5% 保底；普通石到手后 Boss 必闪，闪光石第 10 胜起每胜 +1% 保底（首次 10% 闪光石）",
      "topMoves": [
        "飞叶风暴(130)",
        "木槌(120)"
      ],
      "raidSim": null
    },
    {
      "id": 70801,
      "baseId": 80,
      "baseName": "呆壳兽",
      "name": "超级呆壳兽",
      "types": [
        "water",
        "psychic"
      ],
      "stats": {
        "hp": 95,
        "atk": 75,
        "def": 180,
        "spa": 130,
        "spd": 80,
        "spe": 30
      },
      "bst": 590,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "slowbronite",
      "stoneName": "呆壳兽进化石",
      "cat": "weather_boss",
      "catLabel": "天气Mega遭遇",
      "obtain": "通关卡洛斯联盟后，在关都「浅红道馆（粉红徽章）」的 12-13号道路 趁【雨天】每小时整点 7.5% 概率激活章节 Mega 团本（不连刷；非团本时段雷暴/暴风雪降级为雨/雪），击败首领后 3% 掉落 Mega 石，第 30 胜起每胜 +0.5% 保底；普通石到手后 Boss 必闪，闪光石第 10 胜起每胜 +1% 保底（首次 10% 闪光石）",
      "topMoves": [
        "预知未来(120)",
        "水炮(110)"
      ],
      "raidSim": null
    },
    {
      "id": 71151,
      "baseId": 115,
      "baseName": "袋兽",
      "name": "超级袋兽",
      "types": [
        "normal"
      ],
      "stats": {
        "hp": 105,
        "atk": 125,
        "def": 100,
        "spa": 60,
        "spd": 100,
        "spe": 100
      },
      "bst": 590,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "kangaskhanite",
      "stoneName": "袋兽进化石",
      "cat": "daycare",
      "catLabel": "培育屋",
      "obtain": "通关卡洛斯联盟后，在培育屋孵出 1 只「袋兽」即可直接获得（普通蛋给普通石，闪光蛋给闪光石）",
      "topMoves": [
        "珍藏(140)",
        "火箭头锤(130)"
      ],
      "raidSim": null
    },
    {
      "id": 73341,
      "baseId": 334,
      "baseName": "七夕青鸟",
      "name": "超级七夕青鸟",
      "types": [
        "dragon",
        "fairy"
      ],
      "stats": {
        "hp": 75,
        "atk": 110,
        "def": 110,
        "spa": 110,
        "spd": 105,
        "spe": 80
      },
      "bst": 590,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "altarianite",
      "stoneName": "七夕青鸟进化石",
      "cat": "weather_boss",
      "catLabel": "天气Mega遭遇",
      "obtain": "通关卡洛斯联盟后，在丰缘「烟囱山」的 114号道路 趁【狂风】每小时整点 7.5% 概率激活章节 Mega 团本（不连刷；非团本时段雷暴/暴风雪降级为雨/雪），击败首领后 3% 掉落 Mega 石，第 30 胜起每胜 +0.5% 保底；普通石到手后 Boss 必闪，闪光石第 10 胜起每胜 +1% 保底（首次 10% 闪光石）",
      "topMoves": [
        "流星群(130)",
        "逆鳞(120)"
      ],
      "raidSim": null
    },
    {
      "id": 73621,
      "baseId": 362,
      "baseName": "冰鬼护",
      "name": "超级冰鬼护",
      "types": [
        "ice"
      ],
      "stats": {
        "hp": 80,
        "atk": 120,
        "def": 80,
        "spa": 120,
        "spd": 80,
        "spe": 100
      },
      "bst": 580,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "glalitite",
      "stoneName": "冰鬼护进化石",
      "cat": "weather_boss",
      "catLabel": "天气Mega遭遇",
      "obtain": "通关卡洛斯联盟后，在丰缘「送神山」的 送神山山顶 趁【下雪】每小时整点 7.5% 概率激活章节 Mega 团本（不连刷；非团本时段雷暴/暴风雪降级为雨/雪），击败首领后 3% 掉落 Mega 石，第 30 胜起每胜 +0.5% 保底；普通石到手后 Boss 必闪，闪光石第 10 胜起每胜 +1% 保底（首次 10% 闪光石）",
      "topMoves": [
        "暴风雪(110)",
        "冰冻光束(90)"
      ],
      "raidSim": null
    },
    {
      "id": 74281,
      "baseId": 428,
      "baseName": "长耳兔",
      "name": "超级长耳兔",
      "types": [
        "normal",
        "fighting"
      ],
      "stats": {
        "hp": 65,
        "atk": 136,
        "def": 94,
        "spa": 54,
        "spd": 96,
        "spe": 135
      },
      "bst": 580,
      "bstDelta": 100,
      "tier": "A",
      "isLegendRaid": false,
      "stoneKey": "lopunnite",
      "stoneName": "长耳兔进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 神奥·互动广场 / 神奥·苑之花田 击败 卷卷耳/长耳兔 家族有 1% 基础概率掉落（基础 1%，第 100 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "飞膝踢(130)",
        "百万吨重踢(120)"
      ],
      "raidSim": null
    },
    {
      "id": 70181,
      "baseId": 18,
      "baseName": "大比鸟",
      "name": "超级大比鸟",
      "types": [
        "normal",
        "flying"
      ],
      "stats": {
        "hp": 83,
        "atk": 80,
        "def": 80,
        "spa": 135,
        "spd": 80,
        "spe": 121
      },
      "bst": 579,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "pidgeotite",
      "stoneName": "大比鸟进化石",
      "cat": "weather_boss",
      "catLabel": "天气Mega遭遇",
      "obtain": "通关卡洛斯联盟后，在关都「深灰道馆（灰色徽章）」的 1号道路/2号道路 趁【狂风】每小时整点 7.5% 概率激活章节 Mega 团本（不连刷；非团本时段雷暴/暴风雪降级为雨/雪），击败首领后 3% 掉落 Mega 石，第 30 胜起每胜 +0.5% 保底；普通石到手后 Boss 必闪，闪光石第 10 胜起每胜 +1% 保底（首次 10% 闪光石）",
      "topMoves": [
        "暴风(110)",
        "飞翔(90)"
      ],
      "raidSim": null
    },
    {
      "id": 73101,
      "baseId": 310,
      "baseName": "雷电兽",
      "name": "超级雷电兽",
      "types": [
        "electric"
      ],
      "stats": {
        "hp": 70,
        "atk": 75,
        "def": 80,
        "spa": 135,
        "spd": 80,
        "spe": 135
      },
      "bst": 575,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "manectite",
      "stoneName": "雷电兽进化石",
      "cat": "weather_boss",
      "catLabel": "天气Mega遭遇",
      "obtain": "通关卡洛斯联盟后，在丰缘「紫堇道馆（电力徽章）」的 110号道路 趁【雷暴】每小时整点 7.5% 概率激活章节 Mega 团本（不连刷；非团本时段雷暴/暴风雪降级为雨/雪），击败首领后 3% 掉落 Mega 石，第 30 胜起每胜 +0.5% 保底；普通石到手后 Boss 必闪，闪光石第 10 胜起每胜 +1% 保底（首次 10% 闪光石）",
      "topMoves": [
        "打雷(110)",
        "放电(80)"
      ],
      "raidSim": null
    },
    {
      "id": 73591,
      "baseId": 359,
      "baseName": "阿勃梭鲁",
      "name": "超级阿勃梭鲁",
      "types": [
        "dark"
      ],
      "stats": {
        "hp": 65,
        "atk": 150,
        "def": 60,
        "spa": 115,
        "spd": 60,
        "spe": 115
      },
      "bst": 565,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "absolite",
      "stoneName": "阿勃梭鲁进化石",
      "cat": "weather_boss",
      "catLabel": "天气Mega遭遇",
      "obtain": "通关卡洛斯联盟后，在丰缘「茵郁道馆（白羽徽章）」的 120号道路 趁【雷暴】每小时整点 7.5% 概率激活章节 Mega 团本（不连刷；非团本时段雷暴/暴风雪降级为雨/雪），击败首领后 3% 掉落 Mega 石，第 30 胜起每胜 +0.5% 保底；普通石到手后 Boss 必闪，闪光石第 10 胜起每胜 +1% 保底（首次 10% 闪光石）",
      "topMoves": [
        "欺诈(95)",
        "地狱突刺(80)"
      ],
      "raidSim": null
    },
    {
      "id": 73191,
      "baseId": 319,
      "baseName": "巨牙鲨",
      "name": "超级巨牙鲨",
      "types": [
        "water",
        "dark"
      ],
      "stats": {
        "hp": 70,
        "atk": 140,
        "def": 70,
        "spa": 110,
        "spd": 65,
        "spe": 105
      },
      "bst": 560,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "sharpedonite",
      "stoneName": "巨牙鲨进化石",
      "cat": "weather_boss",
      "catLabel": "天气Mega遭遇",
      "obtain": "通关卡洛斯联盟后，在丰缘「绿岭道馆（心灵徽章）」的 124号道路 趁【雨天】每小时整点 7.5% 概率激活章节 Mega 团本（不连刷；非团本时段雷暴/暴风雪降级为雨/雪），击败首领后 3% 掉落 Mega 石，第 30 胜起每胜 +0.5% 保底；普通石到手后 Boss 必闪，闪光石第 10 胜起每胜 +1% 保底（首次 10% 闪光石）",
      "topMoves": [
        "水炮(110)",
        "火箭头锤(130)"
      ],
      "raidSim": null
    },
    {
      "id": 73231,
      "baseId": 323,
      "baseName": "喷火驼",
      "name": "超级喷火驼",
      "types": [
        "fire",
        "ground"
      ],
      "stats": {
        "hp": 70,
        "atk": 120,
        "def": 100,
        "spa": 145,
        "spd": 105,
        "spe": 20
      },
      "bst": 560,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "cameruptite",
      "stoneName": "喷火驼进化石",
      "cat": "spot",
      "catLabel": "隐藏据点",
      "obtain": "通关卡洛斯联盟后，队伍携带「喷火驼」前往 丰缘·112号道路（限晴天） 战斗，每次判定 1% 刷新金色据点拾取（内置 15 场冷却，第 35 次起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "喷火(150)",
        "过热(130)"
      ],
      "raidSim": null
    },
    {
      "id": 73541,
      "baseId": 354,
      "baseName": "诅咒娃娃",
      "name": "超级诅咒娃娃",
      "types": [
        "ghost"
      ],
      "stats": {
        "hp": 64,
        "atk": 165,
        "def": 75,
        "spa": 93,
        "spd": 83,
        "spe": 75
      },
      "bst": 555,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "banettite",
      "stoneName": "诅咒娃娃进化石",
      "cat": "spot",
      "catLabel": "隐藏据点",
      "obtain": "通关卡洛斯联盟后，队伍携带「诅咒娃娃」前往 丰缘·送神山山顶（限夜晚） 战斗，每次判定 1% 刷新金色据点拾取（内置 15 场冷却，第 35 次起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "灵骚(110)",
        "潜灵奇袭(90)"
      ],
      "raidSim": null
    },
    {
      "id": 75311,
      "baseId": 531,
      "baseName": "差不多娃娃",
      "name": "超级差不多娃娃",
      "types": [
        "normal",
        "fairy"
      ],
      "stats": {
        "hp": 103,
        "atk": 60,
        "def": 126,
        "spa": 80,
        "spd": 126,
        "spe": 50
      },
      "bst": 545,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "audinite",
      "stoneName": "差不多娃娃进化石",
      "cat": "daycare",
      "catLabel": "培育屋",
      "obtain": "通关卡洛斯联盟后，将「差不多娃娃」放入培育屋并累计照看 25 次孵化即可获得（普通/闪光分别计数）",
      "topMoves": [
        "珍藏(140)",
        "月亮之力(95)"
      ],
      "raidSim": null
    },
    {
      "id": 73081,
      "baseId": 308,
      "baseName": "恰雷姆",
      "name": "超级恰雷姆",
      "types": [
        "fighting",
        "psychic"
      ],
      "stats": {
        "hp": 60,
        "atk": 100,
        "def": 85,
        "spa": 80,
        "spd": 85,
        "spe": 100
      },
      "bst": 510,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "medichamite",
      "stoneName": "恰雷姆进化石",
      "cat": "spot",
      "catLabel": "隐藏据点",
      "obtain": "通关卡洛斯联盟后，队伍携带「恰雷姆」前往 丰缘·送神山山顶（限大雾） 战斗，每次判定 1% 刷新金色据点拾取（内置 15 场冷却，第 35 次起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "飞膝踢(130)",
        "下压踢(120)"
      ],
      "raidSim": null
    },
    {
      "id": 70151,
      "baseId": 15,
      "baseName": "大针蜂",
      "name": "超级大针蜂",
      "types": [
        "bug",
        "poison"
      ],
      "stats": {
        "hp": 65,
        "atk": 150,
        "def": 40,
        "spa": 15,
        "spd": 80,
        "spe": 145
      },
      "bst": 495,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "beedrillite",
      "stoneName": "大针蜂进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "通关卡洛斯联盟后，在 关都·常磐森林（限白天） 击败 独角虫/铁壳蛹/大针蜂 家族有 1% 基础概率掉落（基础 1%，第 100 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "十字剪(80)",
        "毒击(80)"
      ],
      "raidSim": null
    },
    {
      "id": 73021,
      "baseId": 302,
      "baseName": "勾魂眼",
      "name": "超级勾魂眼",
      "types": [
        "dark",
        "ghost"
      ],
      "stats": {
        "hp": 50,
        "atk": 85,
        "def": 125,
        "spa": 85,
        "spd": 115,
        "spe": 20
      },
      "bst": 480,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "sablenite",
      "stoneName": "勾魂眼进化石",
      "cat": "underground",
      "catLabel": "地下通道",
      "obtain": "通关卡洛斯联盟后，地下通道开启「至尊晶洞（Supreme Geode）」有 10% 基础概率产出，自第 10 颗未出起每颗 +2.5% 保底（化石翼龙石/大钢蛇石/勾魂眼石三者同池并共享保底计数，首次 10% 闪光石）",
      "topMoves": [
        "灵骚(110)",
        "欺诈(95)"
      ],
      "raidSim": null
    },
    {
      "id": 73031,
      "baseId": 303,
      "baseName": "大嘴娃",
      "name": "超级大嘴娃",
      "types": [
        "steel",
        "fairy"
      ],
      "stats": {
        "hp": 50,
        "atk": 105,
        "def": 125,
        "spa": 55,
        "spd": 95,
        "spe": 50
      },
      "bst": 480,
      "bstDelta": 100,
      "tier": "B",
      "isLegendRaid": false,
      "stoneKey": "mawilite",
      "stoneName": "大嘴娃进化石",
      "cat": "wild_drop",
      "catLabel": "野外掉落",
      "obtain": "卡洛斯主线 Ch.86「地连洞窟」剧情首领「超级大嘴娃」击败必得普通石；通关卡洛斯联盟后野外任意栖息地击败大嘴娃家族有 3% 基础概率掉落（第 50 战起每次 +0.5% 保底；首次 10% 闪光石）",
      "topMoves": [
        "嬉闹(90)",
        "加农光炮(80)"
      ],
      "raidSim": null
    }
  ],
  "kalosLeague": {
    "region": "kalos",
    "name": "卡洛斯联盟（四天王 + 冠军卡露妮）",
    "note": "卡洛斯联盟最大特点是五位馆主/冠军的王牌全员均为 Mega 形态（超级黑鲁加、超级巨沼怪、超级巨钳螳螂、超级七夕青鸟、超级沙奈朵），难度显著高于合众联盟。",
    "trainers": [
      {
        "name": "帕琦拉（火）",
        "type": "fire",
        "power": 0.55,
        "ace": "超级黑鲁加",
        "team": [
          {
            "id": 668,
            "name": "火炎狮"
          },
          {
            "id": 324,
            "name": "煤炭龟"
          },
          {
            "id": 609,
            "name": "水晶灯火灵"
          },
          {
            "id": 663,
            "name": "烈箭鹰"
          },
          {
            "id": 72291,
            "name": "超级黑鲁加"
          }
        ]
      },
      {
        "name": "志糜（水）",
        "type": "water",
        "power": 0.48,
        "ace": "超级巨沼怪",
        "team": [
          {
            "id": 693,
            "name": "钢炮臂虾"
          },
          {
            "id": 130,
            "name": "暴鲤龙"
          },
          {
            "id": 121,
            "name": "宝石海星"
          },
          {
            "id": 689,
            "name": "龟足巨铠"
          },
          {
            "id": 72601,
            "name": "超级巨沼怪"
          }
        ]
      },
      {
        "name": "雁铠（钢）",
        "type": "steel",
        "power": 0.55,
        "ace": "超级巨钳螳螂",
        "team": [
          {
            "id": 707,
            "name": "钥圈儿"
          },
          {
            "id": 476,
            "name": "大朝北鼻"
          },
          {
            "id": 227,
            "name": "盔甲鸟"
          },
          {
            "id": 681,
            "name": "坚盾剑怪"
          },
          {
            "id": 72121,
            "name": "超级巨钳螳螂"
          }
        ]
      },
      {
        "name": "朵拉塞娜（龙）",
        "type": "dragon",
        "power": 0.55,
        "ace": "超级七夕青鸟",
        "team": [
          {
            "id": 691,
            "name": "毒藻龙"
          },
          {
            "id": 621,
            "name": "赤面龙"
          },
          {
            "id": 330,
            "name": "沙漠蜻蜓"
          },
          {
            "id": 715,
            "name": "音波龙"
          },
          {
            "id": 73341,
            "name": "超级七夕青鸟"
          }
        ]
      },
      {
        "name": "冠军·卡露妮（妖精）",
        "type": "fairy",
        "champion": true,
        "power": 1,
        "ace": "超级沙奈朵",
        "team": [
          {
            "id": 701,
            "name": "摔角鹰人"
          },
          {
            "id": 697,
            "name": "怪颚龙"
          },
          {
            "id": 699,
            "name": "冰雪巨龙"
          },
          {
            "id": 711,
            "name": "南瓜怪人"
          },
          {
            "id": 706,
            "name": "黏美龙"
          },
          {
            "id": 72821,
            "name": "超级沙奈朵"
          }
        ]
      }
    ],
    "simE1": {
      "winRate": 100,
      "squad": [
        {
          "id": 483,
          "name": "帝牙卢卡"
        },
        {
          "id": 376,
          "name": "巨金怪"
        },
        {
          "id": 289,
          "name": "请假王"
        },
        {
          "id": 589,
          "name": "骑士蜗牛"
        },
        {
          "id": 598,
          "name": "坚果哑铃"
        },
        {
          "id": 437,
          "name": "青铜钟"
        }
      ]
    },
    "simE5": {
      "winRate": 100,
      "squad": [
        {
          "id": 73831,
          "name": "原始固拉多"
        },
        {
          "id": 289,
          "name": "请假王"
        },
        {
          "id": 376,
          "name": "巨金怪"
        },
        {
          "id": 395,
          "name": "帝王拿波"
        },
        {
          "id": 462,
          "name": "自爆磁怪"
        },
        {
          "id": 143,
          "name": "卡比兽"
        }
      ]
    }
  },
  "progressionGuide": [
    {
      "step": "1. 推图与主线必拿福利",
      "tips": "主线期间共有 4 处免费普通 Mega 石：Ch.85 密阿雷研究所关都御三家（1 颗，推荐喷火龙或水箭龟）、Ch.86 地连洞窟首领（普通大嘴娃石）、Ch.89 精通塔可尔妮（普通路卡利欧石）以及 Ch.95 冠军之路首领（普通班基拉斯石）；超级路卡利欧（625 种族值，格斗/钢）是通关卡洛斯联盟的强力打手。"
    },
    {
      "step": "2. 优先拿 #719 蒂安希",
      "tips": "卡洛斯野外有 2.5% 概率触发 5 只一组的群聚战（目前卡洛斯专属为 #703 小碎钻）。抓到小碎钻后即可立刻在映照洞窟解锁蒂安希，零肝度。"
    },
    {
      "step": "3. 通关联盟解锁全部 Mega 收集",
      "tips": "击败冠军卡露妮后立刻开启：Ch.89 精通塔整点 7.5% 刷新复战可尔妮（无天气限制）击败 100% 必得「闪光路卡利欧石」；培育屋孵袋兽给袋兽石、挂差不多娃娃见证 25 次孵化给差不多娃娃石；地下通道至尊晶洞 10%（第 10 颗起 +2.5%/颗，三石共享保底）挖出化石翼龙/大钢蛇/勾魂眼石；游乐厅推币机 3,300 球保底掉落胡地石；把沙奈朵/暴飞龙/烈咬陆鲨升到 Rank 5 直接送对应 Mega 石。"
    },
    {
      "step": "4. 7 大神兽推荐攻略顺序",
      "tips": "蒂安希（最简单）→ 伊裴尔塔尔（历史累计 3 万 KO 往往直接满足，夜晚去打）→ 哲尔尼亚斯（联盟后孵 50 蛋，白天去打）→ 基格尔德（双神到手后在卡洛斯刷 100 个 5% 掉落细胞）→ 波尔凯尼恩（补齐卡洛斯水火图鉴+等雪天）→ 惩戒胡帕（卡洛斯全图鉴）→ 解放胡帕（打过胡帕精英 I 拿惩戒之壶）。"
    },
    {
      "step": "5. 传说 Mega 团本优先级",
      "tips": "巴黎时间每周二轮换的 8 只传说 Mega（周三–周一 Event 页预告，12 只推荐宝可梦）中，超级烈空坐（780 种族值，双攻 180）、超级超梦 Y（特攻 194）/ X（物攻 190）、原始固拉多（770，物攻 180）、原始盖欧卡（770，特攻 180）直接改写全游戏输出上限！需持有本体并先以 1%/球 捕获（支持离线续捕），随后解锁精英 I–V（精英 I/II/IV/V 共赠 4 颗至尊宝石，精英 III 赠边框）；v0.6.291 起通关精英 V 后无需前置解锁战，首胜起即以每球 1% 捕获异色并支持离线挂机。"
    }
  ],
  "topKalosMons": [
    {
      "id": 706,
      "name": "黏美龙",
      "types": [
        "dragon"
      ],
      "stats": {
        "hp": 90,
        "atk": 100,
        "def": 70,
        "spa": 110,
        "spd": 150,
        "spe": 80
      },
      "bst": 600
    },
    {
      "id": 671,
      "name": "花洁夫人",
      "types": [
        "fairy"
      ],
      "stats": {
        "hp": 78,
        "atk": 65,
        "def": 68,
        "spa": 112,
        "spd": 154,
        "spe": 75
      },
      "bst": 552
    },
    {
      "id": 715,
      "name": "音波龙",
      "types": [
        "flying",
        "dragon"
      ],
      "stats": {
        "hp": 85,
        "atk": 70,
        "def": 80,
        "spa": 97,
        "spd": 80,
        "spe": 123
      },
      "bst": 535
    },
    {
      "id": 655,
      "name": "妖火红狐",
      "types": [
        "fire",
        "psychic"
      ],
      "stats": {
        "hp": 75,
        "atk": 69,
        "def": 72,
        "spa": 114,
        "spd": 100,
        "spe": 104
      },
      "bst": 534
    },
    {
      "id": 673,
      "name": "坐骑山羊",
      "types": [
        "grass"
      ],
      "stats": {
        "hp": 123,
        "atk": 100,
        "def": 62,
        "spa": 97,
        "spd": 81,
        "spe": 68
      },
      "bst": 531
    },
    {
      "id": 652,
      "name": "布里卡隆",
      "types": [
        "grass",
        "fighting"
      ],
      "stats": {
        "hp": 88,
        "atk": 107,
        "def": 122,
        "spa": 74,
        "spd": 75,
        "spe": 64
      },
      "bst": 530
    },
    {
      "id": 658,
      "name": "甲贺忍蛙",
      "types": [
        "water",
        "dark"
      ],
      "stats": {
        "hp": 72,
        "atk": 95,
        "def": 67,
        "spa": 103,
        "spd": 71,
        "spe": 122
      },
      "bst": 530
    },
    {
      "id": 700,
      "name": "仙子伊布",
      "types": [
        "fairy"
      ],
      "stats": {
        "hp": 95,
        "atk": 65,
        "def": 65,
        "spa": 110,
        "spd": 130,
        "spe": 60
      },
      "bst": 525
    },
    {
      "id": 697,
      "name": "怪颚龙",
      "types": [
        "rock",
        "dragon"
      ],
      "stats": {
        "hp": 82,
        "atk": 121,
        "def": 119,
        "spa": 69,
        "spd": 59,
        "spe": 71
      },
      "bst": 521
    },
    {
      "id": 699,
      "name": "冰雪巨龙",
      "types": [
        "rock",
        "ice"
      ],
      "stats": {
        "hp": 123,
        "atk": 77,
        "def": 72,
        "spa": 99,
        "spd": 92,
        "spe": 58
      },
      "bst": 521
    },
    {
      "id": 713,
      "name": "冰岩怪",
      "types": [
        "ice"
      ],
      "stats": {
        "hp": 95,
        "atk": 117,
        "def": 184,
        "spa": 44,
        "spd": 46,
        "spe": 28
      },
      "bst": 514
    },
    {
      "id": 668,
      "name": "火炎狮",
      "types": [
        "fire",
        "normal"
      ],
      "stats": {
        "hp": 86,
        "atk": 68,
        "def": 72,
        "spa": 109,
        "spd": 66,
        "spe": 106
      },
      "bst": 507
    }
  ]
};
