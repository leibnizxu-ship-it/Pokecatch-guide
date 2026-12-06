window.POKECATCH_GUIDE_DATA = {
  types: [
    { id: "normal", name: "一般" },
    { id: "fire", name: "火" },
    { id: "water", name: "水" },
    { id: "electric", name: "电" },
    { id: "grass", name: "草" },
    { id: "ice", name: "冰" },
    { id: "fighting", name: "格斗" },
    { id: "poison", name: "毒" },
    { id: "ground", name: "地面" },
    { id: "flying", name: "飞行" },
    { id: "psychic", name: "超能力" },
    { id: "bug", name: "虫" },
    { id: "rock", name: "岩石" },
    { id: "ghost", name: "幽灵" },
    { id: "dragon", name: "龙" },
    { id: "dark", name: "恶" },
    { id: "steel", name: "钢" },
    { id: "fairy", name: "妖精" }
  ],

  // 18x18 Attack -> Defense effectiveness (omitted entries = 1)
  typeChart: {
    normal: { rock: 0.5, ghost: 0, steel: 0.5 },
    fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
    water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
    electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
    grass: { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
    ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
    fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
    poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
    ground: { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
    flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
    psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
    bug: { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
    rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
    ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
    dragon: { dragon: 2, steel: 0.5, fairy: 0 },
    dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
    steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
    fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 }
  },

  // Pokémon National Dex ID -> Chinese Name (covers guide, legendaries, starters, and common save entries)
  pokemonNames: {
    1: "妙蛙种子", 2: "妙蛙草", 3: "妙蛙花", 4: "小火龙", 5: "火恐龙", 6: "喷火龙",
    7: "杰尼龟", 8: "卡咪龟", 9: "水箭龟", 12: "巴大蝶", 18: "大比鸟", 25: "皮卡丘",
    26: "雷丘", 31: "尼多后", 34: "尼多王", 36: "皮可西", 38: "九尾", 45: "霸王花",
    51: "三地鼠", 55: "哥达鸭", 59: "风速狗", 65: "胡地", 68: "怪力", 76: "隆隆岩",
    78: "烈焰马", 80: "呆壳兽", 82: "三合一磁怪", 89: "臭臭泥", 94: "耿鬼", 95: "大岩蛇",
    103: "椰蛋树", 110: "双弹瓦斯", 112: "钻角犀兽", 115: "袋兽", 121: "宝石海星",
    123: "飞天螳螂", 125: "电击兽", 126: "鸭嘴火兽", 127: "凯罗斯", 130: "暴鲤龙",
    131: "拉普拉斯", 132: "百变怪", 134: "水伊布", 135: "雷伊布", 136: "火伊布",
    137: "多边兽", 139: "多刺菊石兽", 141: "镰刀盔", 142: "化石翼龙", 143: "卡比兽",
    144: "急冻鸟", 145: "闪电鸟", 146: "火焰鸟", 149: "快龙", 150: "超梦", 151: "梦幻",
    154: "大竺葵", 157: "火爆兽", 160: "大力鳄", 169: "叉字蝠", 171: "电灯怪",
    181: "电龙", 195: "沼王", 197: "月亮伊布", 208: "大钢蛇", 212: "巨钳螳螂",
    213: "壶壶", 214: "赫拉克罗斯", 215: "狃拉", 217: "圈圈熊", 219: "熔岩蜗牛",
    226: "巨翅飞鱼", 227: "盔甲鸟", 229: "黑鲁加", 230: "刺龙王", 232: "顿甲",
    233: "多边兽2", 242: "幸福蛋", 243: "雷公", 244: "炎帝", 245: "水君",
    246: "幼基拉斯", 247: "沙基拉斯", 248: "班基拉斯", 249: "洛奇亚", 250: "凤王", 251: "时拉比",
    254: "蜥蜴王", 257: "火焰鸡", 260: "巨沼怪", 279: "大嘴鸥", 282: "沙奈朵",
    288: "过动猿", 289: "请假王", 306: "波士可多拉", 317: "吞食兽", 319: "巨牙鲨",
    323: "喷火驼", 324: "煤炭龟", 330: "沙漠蜻蜓", 332: "梦歌仙人掌", 334: "七夕青鸟",
    342: "铁螯龙虾", 348: "太古盔甲", 350: "美纳斯", 357: "热带龙", 359: "阿勃梭鲁",
    365: "帝牙海狮", 369: "古空鱼", 373: "暴飞龙", 376: "巨金怪", 377: "雷吉洛克",
    378: "雷吉艾斯", 379: "雷吉斯奇鲁", 380: "拉帝亚斯", 381: "拉帝欧斯",
    382: "盖欧卡", 383: "固拉多", 384: "裂空座", 385: "基拉祈", 386: "代欧奇希斯",
    392: "烈焰猴", 395: "帝王拿波", 398: "姆克鹰", 407: "罗丝雷朵", 409: "战槌龙", 411: "护城龙",
    426: "随风球", 429: "梦妖魔", 430: "乌鸦头头", 435: "坦克臭鼬", 437: "青铜钟",
    442: "花岩怪", 445: "烈咬陆鲨", 448: "路卡利欧", 450: "河马兽", 452: "龙王蝎",
    460: "暴雪王", 461: "玛狃拉", 462: "自爆磁怪", 464: "超甲狂犀", 465: "巨蔓藤",
    468: "波克基斯", 471: "冰伊布", 473: "象牙猪", 475: "艾路雷朵", 479: "洛托姆",
    480: "由克希", 481: "艾姆利多", 482: "亚克诺姆", 483: "帝牙卢卡", 484: "帕路奇犽",
    485: "席多兰恩", 486: "雷吉奇卡斯", 487: "骑拉帝纳", 488: "克雷色利亚",
    490: "玛纳霏", 491: "达克莱伊", 492: "谢米", 493: "阿尔宙斯",
    497: "君主蛇", 500: "炎武王", 503: "大剑鬼", 510: "酷豹", 518: "梦梦蚀",
    521: "高傲雉鸡", 526: "庞岩怪", 530: "龙头地鼠", 534: "修建老匠",
    549: "裙儿小姐", 553: "流氓鳄", 555: "达摩狒狒", 560: "头巾混混", 567: "始祖大鸟",
    569: "灰尘山", 571: "索罗亚克", 586: "萌芽鹿", 589: "骑士蜗牛", 591: "败露球菇",
    593: "胖嘟嘟", 598: "坚果哑铃", 609: "水晶灯火灵", 612: "双斧战龙", 618: "泥巴鱼",
    620: "师父鼬", 623: "泥偶巨人", 628: "勇士雄鹰", 635: "三首恶龙", 637: "火神蛾",
    638: "勾帕路翁", 639: "代拉基翁", 640: "毕力吉翁", 641: "龙卷云", 642: "雷电云",
    643: "莱希拉姆", 644: "捷克罗姆", 645: "土地云", 646: "酋雷姆", 647: "凯路迪欧",
    648: "美洛耶塔", 649: "盖诺赛克特", 199: "呆呆王", 210: "布鲁皇"
  },

  // Base Stats Reference (HP, Atk, Def, SpA, SpD, Spe, BST)
  baseStatsList: [
    { id: 493, name: "阿尔宙斯", tier: "传说", types: ["一般", "石板可变"], hp: 120, atk: 120, def: 120, spa: 120, spd: 120, spe: 120, bst: 720, taste: "按主攻端选", role: "全能石板王者：地下洞窟与全属性升阶 S 档统治级" },
    { id: 646, name: "焰白酋雷姆", tier: "传说", types: ["龙", "冰"], hp: 125, atk: 120, def: 90, spa: 170, spd: 100, spe: 95, bst: 700, taste: "Dry(特攻) / Sweet(速)", role: "170 超高特攻炮台，水淹/幽暗/隧道地下洞窟第一名" },
    { id: 646, name: "暗黑酋雷姆", tier: "传说", types: ["龙", "冰"], hp: 125, atk: 170, def: 100, spa: 120, spd: 90, spe: 95, bst: 700, taste: "Spicy(物攻) / Sweet(速)", role: "170 超高物攻输出，冰/龙系顶级爆发" },
    { id: 150, name: "超梦", tier: "传说", types: ["超能力"], hp: 106, atk: 110, def: 90, spa: 154, spd: 90, spe: 130, bst: 680, taste: "Dry(特攻) / Sweet(速)", role: "高速高特攻经典炮台，前期获得后主线/战斗塔极强" },
    { id: 382, name: "盖欧卡", tier: "传说", types: ["水"], hp: 100, atk: 100, def: 90, spa: 150, spd: 140, spe: 90, bst: 670, taste: "Dry(特攻) / Bitter(特防)", role: "火山主题 111 层冠军，水系最稳特攻神兽" },
    { id: 383, name: "固拉多", tier: "传说", types: ["地面"], hp: 100, atk: 150, def: 140, spa: 100, spd: 90, spe: 90, bst: 670, taste: "Spicy(物攻) / Sour(防)", role: "多组神兽对策核心与全洞窟前 8 常客，高物防物攻" },
    { id: 384, name: "裂空座", tier: "传说", types: ["龙", "飞行"], hp: 105, atk: 150, def: 90, spa: 150, spd: 90, spe: 95, bst: 680, taste: "Spicy / Dry", role: "双刀 150，古迹主题前 8 与神兽谢米对策" },
    { id: 483, name: "帝牙卢卡", tier: "传说", types: ["钢", "龙"], hp: 100, atk: 120, def: 120, spa: 150, spd: 100, spe: 90, bst: 680, taste: "Dry(特攻) / Sour(防)", role: "钢/龙抗性极佳，水淹/幽暗/水晶/隧道全面高排名" },
    { id: 484, name: "帕路奇犽", tier: "传说", types: ["水", "龙"], hp: 90, atk: 120, def: 100, spa: 150, spd: 120, spe: 100, bst: 680, taste: "Dry(特攻) / Sweet(速)", role: "水/龙抗火极强，火山洞窟 108 层 & 席多兰恩对策" },
    { id: 487, name: "骑拉帝纳", tier: "传说", types: ["幽灵", "龙"], hp: 150, atk: 100, def: 120, spa: 100, spd: 120, spe: 90, bst: 680, taste: "Sour / Bitter", role: "150 超高 HP 配合游戏 +10% HP 与耐打优势，全主题通吃" },
    { id: 249, name: "洛奇亚", tier: "传说", types: ["超能力", "飞行"], hp: 106, atk: 90, def: 130, spa: 90, spd: 154, spe: 110, bst: 680, taste: "Bitter / Sour / Sweet", role: "古迹主题 105 层第一，超高双防续航能力极强" },
    { id: 250, name: "凤王", tier: "传说", types: ["火", "飞行"], hp: 106, atk: 130, def: 90, spa: 110, spd: 154, spe: 90, bst: 680, taste: "Spicy(物攻) / Bitter(特防)", role: "神兽挑战出场率最高的火系主力，耐打且免疫烧伤" },
    { id: 643, name: "莱希拉姆", tier: "传说", types: ["龙", "火"], hp: 100, atk: 120, def: 100, spa: 150, spd: 120, spe: 90, bst: 680, taste: "Dry(特攻)", role: "水淹/水晶/幽暗表现出色，火系 S 档" },
    { id: 644, name: "捷克罗姆", tier: "传说", types: ["龙", "电"], hp: 100, atk: 150, def: 120, spa: 120, spd: 100, spe: 90, bst: 680, taste: "Spicy(物攻)", role: "电系最强神兽，隧道主题 107 层第二" },
    { id: 486, name: "雷吉奇卡斯", tier: "传说", types: ["一般"], hp: 110, atk: 160, def: 110, spa: 80, spd: 110, spe: 100, bst: 670, taste: "Spicy(物攻)", role: "无负面特性拖累后 160 物攻 + 高耐久极其暴力，水晶榜首" },
    { id: 289, name: "请假王", tier: "平民核心", types: ["一般"], hp: 150, atk: 160, def: 100, spa: 95, spd: 65, spe: 100, bst: 670, taste: "Spicy(物攻)", role: "非神兽第一战神：150 HP + 160 物攻，几乎所有洞窟非神兽榜首" },
    { id: 248, name: "班基拉斯", tier: "准神", types: ["岩石", "恶"], hp: 100, atk: 134, def: 110, spa: 95, spd: 100, spe: 61, bst: 600, taste: "Spicy(物攻)", role: "超梦/水都/三蘑菇/三圣鸟核心克星，夜晚恶系 ×1.1 加成" },
    { id: 376, name: "巨金怪", tier: "准神", types: ["钢", "超能力"], hp: 80, atk: 135, def: 130, spa: 95, spd: 90, spe: 70, bst: 600, taste: "Spicy(物攻) / Sour(防)", role: "钢/超双系常规 S 档，免毒且泛用性极高" },
    { id: 445, name: "烈咬陆鲨", tier: "准神", types: ["龙", "地面"], hp: 108, atk: 130, def: 95, spa: 80, spd: 85, spe: 102, bst: 600, taste: "Spicy(物攻) / Sweet(速)", role: "主线、地下洞窟火山/古迹/水淹全面强力地面输出" },
    { id: 149, name: "快龙", tier: "准神", types: ["龙", "飞行"], hp: 91, atk: 134, def: 95, spa: 100, spd: 100, spe: 80, bst: 600, taste: "Spicy(物攻)", role: "常规龙/飞 S 档，关都后期即可成形" },
    { id: 373, name: "暴飞龙", tier: "准神", types: ["龙", "飞行"], hp: 95, atk: 135, def: 80, spa: 110, spd: 80, spe: 100, bst: 600, taste: "Spicy(物攻) / Sweet(速)", role: "高速物攻龙，水淹/古迹非神兽前排" },
    { id: 635, name: "三首恶龙", tier: "准神", types: ["恶", "龙"], hp: 92, atk: 105, def: 90, spa: 125, spd: 90, spe: 98, bst: 600, taste: "Dry(特攻) / Sweet(速)", role: "合众核心与幽暗洞窟主力，免超能力攻击" },
    { id: 59, name: "风速狗", tier: "平民核心", types: ["火"], hp: 90, atk: 110, def: 80, spa: 100, spd: 80, spe: 95, bst: 555, taste: "Spicy(物攻)", role: "555 高种族非准神火系一哥，水晶/幽暗/冰神柱主力" },
    { id: 130, name: "暴鲤龙", tier: "平民核心", types: ["水", "飞行"], hp: 95, atk: 125, def: 79, spa: 60, spd: 100, spe: 81, bst: 540, taste: "Spicy(物攻)", role: "最易获取的全时期推图王牌，古迹非神兽 101 层第一" },
    { id: 143, name: "卡比兽", tier: "平民核心", types: ["一般"], hp: 160, atk: 110, def: 65, spa: 65, spd: 110, spe: 30, bst: 540, taste: "Spicy(物攻) / Bitter(特防)", role: "160 超高 HP 配合固定点，对策帕路奇犽/骑拉帝纳稳定抗压" },
    { id: 462, name: "自爆磁怪", tier: "平民核心", types: ["电", "钢"], hp: 70, atk: 70, def: 115, spa: 130, spd: 90, spe: 60, bst: 535, taste: "Dry(特攻)", role: "抗性极多的电/钢炮台，隧道非神兽 103 层第一" },
    { id: 464, name: "超甲狂犀", tier: "平民核心", types: ["地面", "岩石"], hp: 115, atk: 140, def: 130, spa: 55, spd: 55, spe: 40, bst: 535, taste: "Spicy(物攻)", role: "神兽对策常青树，对闪电鸟/火焰鸟/凤王/裂空座极佳" },
    { id: 260, name: "巨沼怪", tier: "平民核心", types: ["水", "地面"], hp: 100, atk: 110, def: 90, spa: 85, spd: 90, spe: 60, bst: 535, taste: "Spicy(物攻)", role: "仅弱草系的水/地极佳抗性，常规水系 S 档" },
    { id: 609, name: "水晶灯火灵", tier: "平民核心", types: ["幽灵", "火"], hp: 60, atk: 55, def: 90, spa: 145, spd: 90, spe: 80, bst: 520, taste: "Dry(特攻)", role: "145 超高特攻，合众主力与常规幽灵系 S 档" },
    { id: 3, name: "妙蛙花", tier: "平民核心", types: ["草", "毒"], hp: 80, atk: 82, def: 83, spa: 100, spd: 100, spe: 80, bst: 525, taste: "Dry(特攻)", role: "水淹洞窟与盖欧卡对策核心，吸取类技能配合高续航" },
    { id: 473, name: "象牙猪", tier: "平民核心", types: ["冰", "地面"], hp: 110, atk: 130, def: 80, spa: 70, spd: 60, spe: 80, bst: 530, taste: "Spicy(物攻)", role: "神奥与裂空座特攻手，冰/地打击面极广" },
    { id: 598, name: "坚果哑铃", tier: "平民核心", types: ["草", "钢"], hp: 74, atk: 94, def: 131, spa: 54, spd: 116, spe: 20, bst: 489, taste: "Sour(防) / Bitter(特防)", role: "双防极高抗性极多，水淹洞窟非神兽 100 层亚军" }
  ],

  regions: [
    {
      id: "kanto",
      name: "关都地区",
      en: "KANTO",
      note: "新手起步阶段：游戏每场战斗约 2.8 秒，未击败下一位道馆馆主前宝可梦等级受道馆等级上限限制。优先围绕属性克制推图，并提前培育暴鲤龙、卡比兽、钻角犀兽/隆隆岩、妙蛙花、胡地。",
      gyms: [
        { title: "道馆 1 · 小刚", focus: "岩石系", tip: "草 / 水系轻松破防" },
        { title: "道馆 2 · 小霞", focus: "水系", tip: "草 / 电系主力输出" },
        { title: "道馆 3 · 马志士", focus: "电系", tip: "地面系免疫电属性（×0）" },
        { title: "道馆 4 · 莉佳", focus: "草系", tip: "火 / 飞行 / 冰系克制" },
        { title: "道馆 5 · 阿桔", focus: "毒系", tip: "地面 / 超能力系处理" },
        { title: "道馆 6 · 娜姿", focus: "超能力系", tip: "夜晚恶/幽灵 ×1.1 或高物攻" },
        { title: "道馆 7 · 夏伯", focus: "火系", tip: "水 / 地面 / 岩石系输出" },
        { title: "道馆 8 · 坂木", focus: "地面系", tip: "水 / 草 / 冰系收官" }
      ],
      team: [
        { name: "暴鲤龙", role: "540 种族 · 水/飞主力" },
        { name: "卡比兽", role: "160 HP · 高耐久通用位" },
        { name: "钻角犀兽", role: "地面/岩石 · 后期可进化" },
        { name: "隆隆岩", role: "岩石推图与早期神兽常客" },
        { name: "妙蛙花", role: "草/毒 · 续航与水系对策" },
        { name: "胡地", role: "高特攻高速度超能力炮台" }
      ]
    },
    {
      id: "johto",
      name: "城都地区",
      en: "JOHTO",
      note: "进入新地区时背包与资金独立，未通关联盟前只能使用本地区捕获的新宝可梦战斗！建议先抓够地区主力通关联盟，通关后两边会自动合并资金、道具与重复图鉴。",
      gyms: [
        { title: "道馆 1 · 阿速", focus: "飞行系", tip: "电 / 岩石 / 冰系克制" },
        { title: "道馆 2 · 阿笔", focus: "虫系", tip: "火 / 飞行 / 岩石系" },
        { title: "道馆 3 · 小茜", focus: "一般系", tip: "格斗系稳定突破大奶罐" },
        { title: "道馆 4 · 松叶", focus: "幽灵系", tip: "恶 / 幽灵系先手压制" },
        { title: "道馆 5 · 阿四", focus: "格斗系", tip: "超能力 / 飞行系" },
        { title: "道馆 6 · 阿蜜", focus: "钢系", tip: "火 / 地面 / 格斗系" },
        { title: "道馆 7 · 柳伯", focus: "冰系", tip: "火 / 格斗 / 岩石 / 钢" },
        { title: "道馆 8 · 小椿", focus: "龙系", tip: "冰 / 龙系收尾" }
      ],
      team: [
        { name: "暴鲤龙", role: "愤怒之湖保底获取" },
        { name: "电龙", role: "电系稳定特攻手" },
        { name: "班基拉斯", role: "600 准神 · 岩石/恶" },
        { name: "赫拉克罗斯", role: "500 种族 · 虫/格斗" },
        { name: "胡地", role: "高速特攻推图" },
        { name: "妙蛙花", role: "草系补充" }
      ]
    },
    {
      id: "hoenn",
      name: "丰缘地区",
      en: "HOENN",
      note: "丰缘地区拥有非神兽第一面板怪「请假王（670 种族）」以及巨金怪、沙奈朵、波士可多拉、暴飞龙，既是推图主力，也是后期地下洞窟/神兽战的核心胚子。",
      gyms: [
        { title: "道馆 1 · 杜娟", focus: "岩石系", tip: "水 / 草 / 格斗 / 地面" },
        { title: "道馆 2 · 藤树", focus: "格斗系", tip: "超能力 / 飞行系" },
        { title: "道馆 3 · 铁旋", focus: "电系", tip: "地面系核心破局" },
        { title: "道馆 4 · 亚莎", focus: "火系", tip: "水 / 地面 / 岩石" },
        { title: "道馆 5 · 千里", focus: "一般系", tip: "格斗系集中突破" },
        { title: "道馆 6 · 娜琪", focus: "飞行系", tip: "电 / 冰 / 岩石系" },
        { title: "道馆 7 · 枫与南", focus: "超能力系", tip: "恶 / 幽灵 / 虫系" },
        { title: "道馆 8 · 亚当", focus: "水系", tip: "电 / 草系输出" }
      ],
      team: [
        { name: "请假王", role: "670 种族 · 地下冲层王牌" },
        { name: "暴鲤龙", role: "跨区高性价比输出" },
        { name: "自爆磁怪", role: "电/钢 · 抗性极多" },
        { name: "沙奈朵", role: "超能/妖精 · 特攻手" },
        { name: "波士可多拉", role: "钢/岩 · 物防前排" },
        { name: "巨金怪", role: "600 准神 · 钢/超能" }
      ]
    },
    {
      id: "sinnoh",
      name: "神奥地区",
      en: "SINNOH",
      note: "神奥第 2 徽章解锁「地下洞窟（Underground）」与宝石升阶系统！推图推荐配置烈咬陆鲨、象牙猪、罗丝雷朵、自爆磁怪与烈焰猴，打击面覆盖四天王与竹兰。",
      gyms: [
        { title: "道馆 1 · 瓢太", focus: "岩石系", tip: "水 / 草 / 地面 / 格斗" },
        { title: "道馆 2 · 菜种", focus: "草系", tip: "通关后解锁地下洞窟" },
        { title: "道馆 3 · 阿李", focus: "格斗系", tip: "超能力 / 飞行" },
        { title: "道馆 4 · 吉宪", focus: "水系", tip: "草 / 电系输出" },
        { title: "道馆 5 · 梅丽莎", focus: "幽灵系", tip: "恶 / 幽灵系压制" },
        { title: "道馆 6 · 东瓜", focus: "钢系", tip: "火 / 地面 / 格斗" },
        { title: "道馆 7 · 小菘", focus: "冰系", tip: "火 / 格斗 / 岩石 / 钢" },
        { title: "道馆 8 · 电次", focus: "电系", tip: "地面系稳吃" }
      ],
      team: [
        { name: "暴鲤龙", role: "水/飞主力" },
        { name: "罗丝雷朵", role: "草/毒高特攻" },
        { name: "烈咬陆鲨", role: "600 准神 · 龙/地" },
        { name: "象牙猪", role: "冰/地 · 专克龙与电" },
        { name: "自爆磁怪", role: "电/钢 · 130 特攻" },
        { name: "烈焰猴", role: "火/格斗高速破盾" }
      ]
    },
    {
      id: "unova",
      name: "合众地区",
      en: "UNOVA",
      note: "合众地区逐步开放「口味（Tastes）」与「能量方块 Boss」终局玩法。建议培养水晶灯火灵、三首恶龙、龙头地鼠、修建老匠与坚果哑铃应对高强度联盟与后期洞窟。",
      gyms: [
        { title: "道馆 1 · 三曜道馆", focus: "草/火/水", tip: "按首发克制灵活换阵" },
        { title: "道馆 2 · 芦荟", focus: "一般系", tip: "格斗系快速击破" },
        { title: "道馆 3 · 亚堤", focus: "虫系", tip: "火 / 飞行 / 岩石" },
        { title: "道馆 4 · 小菊儿", focus: "电系", tip: "地面系针对电飞鼠" },
        { title: "道馆 5 · 菊老大", focus: "地面系", tip: "水 / 草 / 冰系" },
        { title: "道馆 6 · 风露", focus: "飞行系", tip: "电 / 冰 / 岩石" },
        { title: "道馆 7 · 哈奇库", focus: "冰系", tip: "火 / 格斗 / 岩石 / 钢" },
        { title: "道馆 8 · 夏卡 / 艾莉丝", focus: "龙系", tip: "冰 / 龙 / 妖精收官" }
      ],
      team: [
        { name: "水晶灯火灵", role: "145 特攻 · 幽灵/火" },
        { name: "三首恶龙", role: "600 准神 · 恶/龙" },
        { name: "土地云", role: "高爆发地面神兽" },
        { name: "龙头地鼠", role: "135 物攻 · 地面/钢" },
        { name: "修建老匠", role: "140 物攻 · 格斗" },
        { name: "坚果哑铃", role: "双防高 · 草/钢" }
      ]
    }
  ],

  caveThemes: [
    {
      id: "flooded",
      name: "水淹",
      en: "Flooded",
      enemyTypes: ["水", "草", "电"],
      overall: [
        { id: 646, name: "焰白酋雷姆★", floor: "113 层" },
        { id: 483, name: "帝牙卢卡★", floor: "109 层" },
        { id: 643, name: "莱希拉姆★", floor: "107 层" },
        { id: 493, name: "阿尔宙斯★（剧毒石板）", floor: "105 层" },
        { id: 487, name: "骑拉帝纳★（起源形态）", floor: "104 层" },
        { id: 486, name: "雷吉奇卡斯★", floor: "104 层" },
        { id: 649, name: "盖诺赛克特★（火焰卡带）", floor: "104 层" },
        { id: 644, name: "捷克罗姆★", floor: "103 层" }
      ],
      nonLegendary: [
        { id: 289, name: "请假王", floor: "101 层" },
        { id: 598, name: "坚果哑铃", floor: "100 层" },
        { id: 3, name: "妙蛙花", floor: "100 层" },
        { id: 45, name: "霸王花", floor: "100 层" },
        { id: 373, name: "暴飞龙", floor: "99 层" },
        { id: 445, name: "烈咬陆鲨", floor: "99 层" },
        { id: 591, name: "败露球菇", floor: "99 层" },
        { id: 149, name: "快龙", floor: "99 层" }
      ]
    },
    {
      id: "volcanic",
      name: "火山",
      en: "Volcanic",
      enemyTypes: ["火", "岩石", "地面"],
      overall: [
        { id: 382, name: "盖欧卡★", floor: "111 层" },
        { id: 493, name: "阿尔宙斯★（水滴石板）", floor: "109 层" },
        { id: 484, name: "帕路奇亚★", floor: "108 层" },
        { id: 383, name: "固拉多★", floor: "104 层" },
        { id: 487, name: "骑拉帝纳★", floor: "103 层" },
        { id: 647, name: "凯路迪欧★", floor: "102 层" },
        { id: 245, name: "水君★", floor: "102 层" },
        { id: 646, name: "焰白酋雷姆★", floor: "102 层" }
      ],
      nonLegendary: [
        { id: 445, name: "烈咬陆鲨", floor: "100 层" },
        { id: 289, name: "请假王", floor: "100 层" },
        { id: 365, name: "帝牙海狮", floor: "99 层" },
        { id: 134, name: "水伊布", floor: "99 层" },
        { id: 230, name: "刺龙王", floor: "99 层" },
        { id: 160, name: "大力鳄", floor: "98 层" },
        { id: 350, name: "美纳斯", floor: "98 层" },
        { id: 9, name: "水箭龟", floor: "98 层" }
      ]
    },
    {
      id: "crystal",
      name: "水晶",
      en: "Crystal",
      enemyTypes: ["冰", "超能力", "钢"],
      overall: [
        { id: 486, name: "雷吉奇卡斯★", floor: "105 层" },
        { id: 487, name: "骑拉帝纳★", floor: "105 层" },
        { id: 643, name: "莱希拉姆★", floor: "104 层" },
        { id: 483, name: "帝牙卢卡★", floor: "104 层" },
        { id: 493, name: "阿尔宙斯★（妖精石板）", floor: "104 层" },
        { id: 484, name: "帕路奇亚★", floor: "104 层" },
        { id: 383, name: "固拉多★", floor: "104 层" },
        { id: 382, name: "盖欧卡★", floor: "103 层" }
      ],
      nonLegendary: [
        { id: 289, name: "请假王", floor: "102 层" },
        { id: 376, name: "巨金怪", floor: "100 层" },
        { id: 609, name: "水晶灯火灵", floor: "98 层" },
        { id: 59, name: "风速狗", floor: "98 层" },
        { id: 637, name: "火神蛾", floor: "98 层" },
        { id: 143, name: "卡比兽", floor: "98 层" },
        { id: 555, name: "达摩狒狒", floor: "98 层" },
        { id: 475, name: "艾路雷朵", floor: "98 层" }
      ]
    },
    {
      id: "shadowy",
      name: "幽暗",
      en: "Shadowy",
      enemyTypes: ["幽灵", "恶", "毒"],
      overall: [
        { id: 646, name: "焰白酋雷姆★", floor: "111 层" },
        { id: 483, name: "帝牙卢卡★", floor: "106 层" },
        { id: 493, name: "阿尔宙斯★（钢铁石板）", floor: "106 层" },
        { id: 644, name: "捷克罗姆★", floor: "105 层" },
        { id: 643, name: "莱希拉姆★", floor: "104 层" },
        { id: 289, name: "请假王", floor: "103 层" },
        { id: 250, name: "凤王★", floor: "102 层" },
        { id: 383, name: "固拉多★", floor: "102 层" }
      ],
      nonLegendary: [
        { id: 289, name: "请假王", floor: "103 层" },
        { id: 555, name: "达摩狒狒", floor: "100 层" },
        { id: 59, name: "风速狗", floor: "100 层" },
        { id: 248, name: "班基拉斯", floor: "100 层" },
        { id: 500, name: "炎武王", floor: "99 层" },
        { id: 635, name: "三首恶龙", floor: "99 层" },
        { id: 130, name: "暴鲤龙", floor: "98 层" },
        { id: 628, name: "勇士雄鹰", floor: "98 层" }
      ]
    },
    {
      id: "ancient",
      name: "古迹",
      en: "Ancient",
      enemyTypes: ["龙", "格斗"],
      overall: [
        { id: 249, name: "洛奇亚★", floor: "105 层" },
        { id: 493, name: "阿尔宙斯★（神奇石板）", floor: "105 层" },
        { id: 250, name: "凤王★", floor: "105 层" },
        { id: 645, name: "土地云★（灵兽形态）", floor: "104 层" },
        { id: 384, name: "烈空坐★", floor: "103 层" },
        { id: 150, name: "超梦★", floor: "103 层" },
        { id: 487, name: "骑拉帝纳★", floor: "103 层" },
        { id: 383, name: "固拉多★", floor: "102 层" }
      ],
      nonLegendary: [
        { id: 130, name: "暴鲤龙", floor: "101 层" },
        { id: 445, name: "烈咬陆鲨", floor: "100 层" },
        { id: 373, name: "暴飞龙", floor: "100 层" },
        { id: 518, name: "梦梦蚀", floor: "99 层" },
        { id: 6, name: "喷火龙", floor: "99 层" },
        { id: 149, name: "快龙", floor: "99 层" },
        { id: 80, name: "呆壳兽", floor: "99 层" },
        { id: 289, name: "请假王", floor: "98 层" }
      ]
    },
    {
      id: "tunnels",
      name: "隧道",
      en: "Tunnels",
      enemyTypes: ["一般", "虫", "飞行"],
      overall: [
        { id: 646, name: "焰白酋雷姆★", floor: "118 层" },
        { id: 644, name: "捷克罗姆★", floor: "107 层" },
        { id: 486, name: "雷吉奇卡斯★", floor: "106 层" },
        { id: 487, name: "骑拉帝纳★（起源形态）", floor: "106 层" },
        { id: 483, name: "帝牙卢卡★", floor: "106 层" },
        { id: 493, name: "阿尔宙斯★（岩石石板）", floor: "105 层" },
        { id: 145, name: "闪电鸟★", floor: "105 层" },
        { id: 382, name: "盖欧卡★", floor: "104 层" }
      ],
      nonLegendary: [
        { id: 462, name: "自爆磁怪", floor: "103 层" },
        { id: 289, name: "请假王", floor: "102 层" },
        { id: 464, name: "超甲狂犀", floor: "101 层" },
        { id: 526, name: "庞岩怪", floor: "101 层" },
        { id: 348, name: "太古盔甲", floor: "100 层" },
        { id: 409, name: "战槌龙", floor: "100 层" },
        { id: 181, name: "电龙", floor: "100 层" },
        { id: 471, name: "冰伊布", floor: "100 层" }
      ]
    }
  ],

  gemModeImages: [
    {
      id: "underground",
      label: "地下洞窟榜",
      title: "地下洞窟宝石升阶推荐（Underground · 50/55/51 分档评分）",
      src: "images/地下洞窟宝石升阶推荐.png",
      caption: "侧重连续多层的综合耐久与站场输出（盖欧卡 100、请假王 89.99、骑士蜗牛 80.02 分别领跑三档）。"
    },
    {
      id: "boss",
      label: "周常神兽战榜",
      title: "周常神兽战宝石升阶推荐（Boss · 单体高爆发与抗压）",
      src: "images/周常神兽战宝石升阶推荐.png",
      caption: "侧重高伤害爆发与神兽区无 +10% HP 下的生存（凤王 100、请假王 93.81、水晶灯火灵 90.62、骑士蜗牛 84.12）。"
    },
    {
      id: "tower",
      label: "对战塔榜",
      title: "对战塔宝石升阶推荐（Tower · 高层冲塔与速度压制）",
      src: "images/对战塔宝石升阶推荐.png",
      caption: "侧重 100–200 层冲塔稳定性与先手压制（焰白酋雷姆 100、请假王 98.36、烈咬陆鲨 87.56、骑士蜗牛 77.2）。"
    },
    {
      id: "legacy",
      label: "旧版属性总图",
      title: "宝石升阶推荐（旧版全属性合图 · 2160×2287）",
      src: "images/宝石升阶推荐.jpeg",
      caption: "保留早期高分辨率全属性合图供对比查表。"
    }
  ],

  generalRankUp: {
    legendary: [
      { typeId: "normal", id: 486, name: "雷吉奇卡斯", alt: "阿尔宙斯 / 美洛耶塔", gems: "一般", ug: 81.54, boss: 82.77, tower: 85.26, avg: 83.19, reason: "无负面特性拖累的 160 物攻 + 110 HP 面板怪，一般系传说三榜第一。" },
      { typeId: "fire", id: 250, name: "凤王", alt: "莱希拉姆 / 席多兰恩 / 炎帝", gems: "火 / 飞行", ug: 93.87, boss: 100.0, tower: 97.11, avg: 96.99, reason: "周常神兽战满分第一，火/飞行双系三榜全 S；免烧伤且 154 特防极耐打，神兽池必升。" },
      { typeId: "water", id: 382, name: "盖欧卡", alt: "帕路奇犽 / 水君 / 凯路迪欧", gems: "水", ug: 100.0, boss: 94.33, tower: 92.91, avg: 95.75, reason: "地下洞窟满分第一，水系三榜断档唯一 S；150 特攻 + 140 特防无明显短板。" },
      { typeId: "grass", id: 493, name: "阿尔宙斯(草)", alt: "谢米(天空) / 时拉比 / 毕力吉翁", gems: "草", ug: 77.37, boss: 76.82, tower: 80.31, avg: 78.17, reason: "草系传说三榜 S 档，全 120 面板稳定；若无草石板可优先养天空谢米或时拉比。" },
      { typeId: "electric", id: 644, name: "捷克罗姆", alt: "闪电鸟 / 雷公 / 雷电云", gems: "电 / 龙", ug: 86.04, boss: 88.39, tower: 90.22, avg: 88.22, reason: "电系传说三榜唯一 S，可纯喂电宝石毕业不抢龙宝石，150 物攻爆发高。" },
      { typeId: "ice", id: 646, name: "焰白酋雷姆", alt: "暗黑酋雷姆 / 急冻鸟 / 雷吉艾斯", gems: "冰 / 龙", ug: 93.46, boss: 98.48, tower: 100.0, avg: 97.31, reason: "三榜总均分第一！170 特攻配合 Rank V ×2.0 与本系 ×1.5，冰/龙宝石唯一 T0。" },
      { typeId: "fighting", id: 647, name: "凯路迪欧", alt: "阿尔宙斯(格斗) / 代拉基翁 / 勾帕路翁", gems: "格斗 / 水", ug: null, boss: null, tower: null, avg: null, reason: "129 特攻 + 108 速度水/格斗双本，格斗传说宝石首选（次选代拉基翁或格斗阿尔宙斯）。" },
      { typeId: "poison", id: 493, name: "阿尔宙斯(毒)", alt: "（1–5 世代无其他原生毒系传说）", gems: "毒", ug: 77.37, boss: 76.82, tower: 80.31, avg: 78.17, reason: "1–5 世代毒系传说唯一 S 档，纯吃毒系传说宝石不与其他属性冲突。" },
      { typeId: "ground", id: 383, name: "固拉多", alt: "土地云", gems: "地面", ug: 85.21, boss: 86.77, tower: 86.93, avg: 86.30, reason: "地面系传说三榜唯一 S，150 攻 + 140 防，神兽战与洞窟全能主力。" },
      { typeId: "flying", id: 250, name: "凤王", alt: "裂空座 / 洛奇亚 / 龙卷云", gems: "飞行 / 火", ug: 93.87, boss: 100.0, tower: 97.11, avg: 96.99, reason: "飞行系传说三榜第一；若凤王已用火宝石升满，飞行宝石可喂双攻 150 的裂空座。" },
      { typeId: "psychic", id: 249, name: "洛奇亚", alt: "超梦 / 拉帝欧斯 / 克雷色利亚", gems: "超能力 / 飞行", ug: 86.33, boss: 85.40, tower: 88.45, avg: 86.73, reason: "超能力系传说三榜第一（超越超梦），超高双防极度契合连战耐久机制。" },
      { typeId: "bug", id: 493, name: "阿尔宙斯(虫)", alt: "盖诺赛克特", gems: "虫", ug: 77.37, boss: 76.82, tower: 80.31, avg: 78.17, reason: "虫系传说三榜 S 档；次选盖诺赛克特（120 双攻 + 钢系优良抗性）。" },
      { typeId: "rock", id: 493, name: "阿尔宙斯(岩)", alt: "代拉基翁 / 雷吉洛克", gems: "岩石", ug: 77.37, boss: 76.82, tower: 80.31, avg: 78.17, reason: "岩石系传说三榜 S 档；高爆发替代选代拉基翁（129 攻 + 108 速）。" },
      { typeId: "ghost", id: 487, name: "骑拉帝纳", alt: "阿尔宙斯(幽灵)", gems: "幽灵 / 龙", ug: 86.23, boss: 86.71, tower: 88.16, avg: 87.03, reason: "150 HP 完美吃满满级 2.75× HP 膨胀公式，幽灵系传说三榜第一，且吃夜晚 ×1.1。" },
      { typeId: "dragon", id: 646, name: "焰白酋雷姆", alt: "帝牙卢卡 / 捷克罗姆 / 裂空座", gems: "龙 / 冰", ug: 93.46, boss: 98.48, tower: 100.0, avg: 97.31, reason: "龙系传说断档 T0；次选暗黑酋雷姆（96.02）或双系兼顾的帝牙卢卡（90.09）。" },
      { typeId: "dark", id: 493, name: "阿尔宙斯(恶)", alt: "达克莱伊", gems: "恶", ug: 77.37, boss: 76.82, tower: 80.31, avg: 78.17, reason: "恶系传说三榜 S 档；喜欢高速特攻爆发可选达克莱伊（135 特攻 + 125 速 + 夜晚 ×1.1）。" },
      { typeId: "steel", id: 483, name: "帝牙卢卡", alt: "席多兰恩 / 基拉祈 / 盖诺赛克特", gems: "钢 / 龙", ug: 88.02, boss: 92.37, tower: 89.87, avg: 90.09, reason: "钢系三榜绝对第一！可纯喂钢宝石不与酋雷姆抢龙宝石，抗性极佳且免中毒。" },
      { typeId: "fairy", id: 493, name: "阿尔宙斯(妖精)", alt: "（1–5 世代无原生妖精传说，宝石留给常规池）", gems: "妖精", ug: 77.37, boss: 76.82, tower: 80.31, avg: 78.17, reason: "1–5 世代原生传说暂缺妖精系，除妖精石板阿尔宙斯外，妖精宝石直接喂沙奈朵/波克基斯。" }
    ],
    rare: [
      { typeId: "normal", id: 289, name: "请假王", alt: "卡比兽 / 幸福蛋", gems: "一般", ug: 89.99, boss: 93.81, tower: 98.36, avg: 94.05, reason: "非神兽全游第一真神 T0！三榜常规池全部第一，150 HP + 160 物攻无特性负面，一般宝石闭眼喂满 Rank V。" },
      { typeId: "fire", id: 609, name: "水晶灯火灵", alt: "火神蛾 / 喷火龙 / 风速狗", gems: "火 / 幽灵", ug: 81.66, boss: 90.62, tower: 75.08, avg: 82.45, reason: "周常神兽战高达 90.62（常规第二），145 特攻极限炮台；偏冲塔/洞窟也可选火神蛾（81.84）。" },
      { typeId: "water", id: 130, name: "暴鲤龙", alt: "巨沼怪 / 帝王拿波 / 刺龙王", gems: "水 / 飞行", ug: 74.84, boss: 71.70, tower: 76.63, avg: 74.39, reason: "水系常规首选：暴鲤龙塔榜 S 且最易得，巨沼怪地下 S（75.41）仅弱草系，按库存任选。" },
      { typeId: "grass", id: 103, name: "椰蛋树", alt: "妙蛙花 / 罗丝雷朵 / 巨蔓藤", gems: "草 / 超能力", ug: 74.57, boss: 76.42, tower: 73.64, avg: 74.88, reason: "草系常规池三榜唯一 S，高特攻高 HP 完美适配游戏满级 HP 膨胀公式。" },
      { typeId: "electric", id: 462, name: "自爆磁怪", alt: "电击魔兽 / 雷伊布", gems: "电 / 钢", ug: 79.85, boss: 83.59, tower: 75.34, avg: 79.59, reason: "电系常规池三榜唯一 S，Boss 榜兼任钢系 S，抗性极多且免中毒。" },
      { typeId: "ice", id: 473, name: "象牙猪", alt: "玛狃拉 / 冰伊布 / 拉普拉斯", gems: "冰 / 地面", ug: null, boss: null, tower: null, avg: null, reason: "110 HP + 130 物攻冰/地双强本，非神兽冰系最稳输出；追求高速恶/冰爆发选玛狃拉。" },
      { typeId: "fighting", id: 534, name: "修建老匠", alt: "赫拉克罗斯 / 路卡利欧 / 怪力", gems: "格斗", ug: null, boss: null, tower: null, avg: null, reason: "105 HP + 140 物攻非神兽格斗天花板，打一般/岩/钢/冰/恶神兽主力；备选赫拉克罗斯。" },
      { typeId: "poison", id: 407, name: "罗丝雷朵", alt: "妙蛙花 / 霸王花 / 尼多王", gems: "毒 / 草", ug: null, boss: null, tower: null, avg: null, reason: "125 特攻 + 105 特防毒系常规首选，兼顾毒/草双本；偏向耐久可选妙蛙花。" },
      { typeId: "ground", id: 445, name: "烈咬陆鲨", alt: "超甲狂犀 / 龙头地鼠", gems: "地面 / 龙", ug: 82.67, boss: 84.79, tower: 87.56, avg: 85.01, reason: "地面/龙双系三榜全能 T0，108 HP + 130 物攻 + 102 高速；偏地下洞窟可选超甲狂犀（87.38）。" },
      { typeId: "flying", id: 149, name: "快龙", alt: "暴飞龙 / 波克基斯", gems: "飞行 / 龙", ug: 82.19, boss: 84.95, tower: 85.14, avg: 84.09, reason: "飞行系常规池三榜唯一 S，可纯吃飞行宝石毕业，不与烈咬陆鲨抢龙宝石。" },
      { typeId: "psychic", id: 376, name: "巨金怪", alt: "沙奈朵 / 胡地 / 太阳伊布", gems: "超能力 / 钢", ug: 81.35, boss: 78.19, tower: 80.70, avg: 80.08, reason: "钢/超能力双系全模式顶级，免毒且 130 高物防，钢/超宝石混搭升阶极快。" },
      { typeId: "bug", id: 637, name: "火神蛾", alt: "巨钳螳螂 / 赫拉克罗斯", gems: "虫 / 火", ug: 83.12, boss: 80.81, tower: 81.60, avg: 81.84, reason: "虫系三榜唯一 S、火系地下+塔双 S，特攻与特防兼备，虫/火宝石最佳归宿。" },
      { typeId: "rock", id: 248, name: "班基拉斯", alt: "超甲狂犀 / 始祖大鸟", gems: "岩石 / 恶", ug: 86.00, boss: 83.73, tower: 86.32, avg: 85.35, reason: "岩系 Boss+塔第一、恶系三榜第一；v0.5.21 支持岩/恶宝石混搭升阶，极度保值。" },
      { typeId: "ghost", id: 609, name: "水晶灯火灵", alt: "耿鬼 / 死神棺", gems: "幽灵 / 火", ug: 81.66, boss: 90.62, tower: 75.08, avg: 82.45, reason: "幽灵系三榜唯一 S，145 特攻叠加夜晚幽灵 ×1.1，打超能/幽灵神兽一绝。" },
      { typeId: "dragon", id: 445, name: "烈咬陆鲨", alt: "快龙 / 三首恶龙 / 双斧战龙", gems: "龙 / 地面", ug: 82.67, boss: 84.79, tower: 87.56, avg: 85.01, reason: "龙系常规三榜综合第一（85.01），对战塔仅次于请假王；次选快龙或三首恶龙。" },
      { typeId: "dark", id: 248, name: "班基拉斯", alt: "三首恶龙 / 玛狃拉 / 乌鸦头头", gems: "恶 / 岩石", ug: 86.00, boss: 83.73, tower: 86.32, avg: 85.35, reason: "恶系常规三榜绝对第一，100 HP + 134 攻 + 110 防且吃夜晚恶系 ×1.1。" },
      { typeId: "steel", id: 376, name: "巨金怪", alt: "自爆磁怪 / 巨钳螳螂 / 龙头地鼠", gems: "钢 / 超能力", ug: 81.35, boss: 78.19, tower: 80.70, avg: 80.08, reason: "钢系常规首选（80.08），与自爆磁怪（79.59）并列双核，一个物攻一个特攻完美互补。" },
      { typeId: "fairy", id: 282, name: "沙奈朵", alt: "波克基斯 / 皮可西", gems: "妖精 / 超能力", ug: 81.94, boss: 74.02, tower: 71.98, avg: 75.98, reason: "妖精系常规双雄：沙奈朵 Boss+塔双 S，波克基斯地下 S（81.99），按已有高练度选其一。" }
    ],
    common: [
      { typeId: "normal", id: 586, name: "萌芽鹿", alt: "长毛狗 / 圈圈熊", gems: "一般 / 草", ug: null, boss: null, tower: null, avg: null, reason: "平民池一般系过渡主力（更建议把一般宝石攒给常规池请假王）。" },
      { typeId: "fire", id: 555, name: "达摩狒狒", alt: "煤炭龟 / 九尾", gems: "火", ug: 66.21, boss: 71.08, tower: 70.25, avg: 69.18, reason: "火系平民双优：达摩狒狒对战塔 S（70.25）140 高攻，煤炭龟地下+Boss 双 S。" },
      { typeId: "water", id: 80, name: "呆壳兽", alt: "胖嘟嘟 / 沼王", gems: "水 / 超能力", ug: 72.83, boss: 70.49, tower: 64.42, avg: 69.25, reason: "水系平民双核心：呆壳兽地下+塔双 S，胖嘟嘟地下+Boss 幽灵双 S（72.14 / 72.07）。" },
      { typeId: "grass", id: 598, name: "坚果哑铃", alt: "败露球菇 / 热带龙", gems: "草 / 钢", ug: 77.77, boss: 75.70, tower: 68.76, avg: 74.08, reason: "草系平民池三榜全 S，双防极高抗性多，水淹地下洞窟常驻前排。" },
      { typeId: "electric", id: 181, name: "电龙", alt: "泥巴鱼 / 电灯怪", gems: "电", ug: null, boss: null, tower: null, avg: null, reason: "完全体平民电系重炮（避免升阶三合一磁怪锁进化），115 特攻且双防均衡。" },
      { typeId: "ice", id: 460, name: "暴雪王", alt: "刺甲贝 / 白海狮", gems: "冰 / 草", ug: 62.45, boss: 63.55, tower: 58.77, avg: 61.59, reason: "冰系平民池三榜全 S，水君 / 盖欧卡常用低成本对策位。" },
      { typeId: "fighting", id: 297, name: "铁掌力士", alt: "头巾混混 / 投摔鬼", gems: "格斗", ug: 75.51, boss: 74.20, tower: 69.80, avg: 73.17, reason: "Edison 罕见池第 5 名（20 分）！144 超高血量 + 120 物攻，完全体平民主力。" },
      { typeId: "poison", id: 591, name: "败露球菇", alt: "毒骷蛙 / 臭臭泥 / 双弹瓦斯", gems: "毒 / 草", ug: null, boss: null, tower: null, avg: null, reason: "114 超高 HP 耐久拉满，平民毒系前排首选；偏物攻输出选毒骷蛙。" },
      { typeId: "ground", id: 623, name: "泥偶巨人", alt: "河马兽 / 顿甲 / 隆隆岩", gems: "地面 / 幽灵", ug: 75.20, boss: 74.80, tower: 72.44, avg: 74.15, reason: "Edison 罕见池第 3 名（25 分）！124 物攻完全体，避免升阶钻角犀兽锁进化。" },
      { typeId: "flying", id: 357, name: "热带龙", alt: "雨翅蛾 / 大嘴鸥 / 姆克鹰", gems: "飞行 / 草", ug: null, boss: null, tower: null, avg: null, reason: "99 HP 耐久向平民飞行首选；偏高速物理爆发可选姆克鹰。" },
      { typeId: "psychic", id: 80, name: "呆壳兽", alt: "梦梦蚀 / 青铜钟", gems: "超能力 / 水", ug: 73.50, boss: 72.80, tower: 70.10, avg: 72.13, reason: "Edison 罕见池第 4 名（21 分）！高物防 + 水/超能双系，熔岩与远古洞窟多面手。" },
      { typeId: "bug", id: 589, name: "骑士蜗牛", alt: "凯罗斯", gems: "虫 / 钢", ug: 80.02, boss: 84.12, tower: 77.20, avg: 80.45, reason: "Edison 罕见池断档第一（100 分）！仅需 8.2 天 R5，精英首通王（66 次）。" },
      { typeId: "rock", id: 369, name: "古空棘鱼", alt: "庞岩怪 / 肋骨海龟 / 隆隆岩", gems: "岩石 / 水", ug: 74.20, boss: 82.10, tower: 72.30, avg: 76.20, reason: "Edison 急冻鸟/凤王精英 I–V 核心低成本岩系，完全体不锁进化且耐久极高。" },
      { typeId: "ghost", id: 623, name: "泥偶巨人", alt: "胖嘟嘟 / 迭失棺", gems: "幽灵 / 地面", ug: 75.20, boss: 74.80, tower: 72.44, avg: 74.15, reason: "Edison 罕见池第 3 名（25 分），124 高物攻 + 高血量；偏特防续航选胖嘟嘟。" },
      { typeId: "dragon", id: 330, name: "沙漠蜻蜓", alt: "赤面龙", gems: "龙 / 地面", ug: null, boss: null, tower: null, avg: null, reason: "平民龙系极少，沙漠蜻蜓可过渡（多余龙宝石更建议留给常规池烈咬陆鲨/快龙）。" },
      { typeId: "dark", id: 560, name: "头巾混混", alt: "铁螯龙虾 / 坦克臭鼬", gems: "恶 / 格斗", ug: 75.51, boss: 71.23, tower: 68.69, avg: 71.81, reason: "恶系平民池三榜全 S，打超能力系神兽低成本前排，吃夜晚恶系 ×1.1。" },
      { typeId: "steel", id: 589, name: "骑士蜗牛", alt: "坚果哑铃 / 青铜钟", gems: "钢 / 虫", ug: 80.02, boss: 84.12, tower: 77.20, avg: 80.45, reason: "Edison 罕见池第一（100 分），与第 2 名坚果哑铃（28 分）为平民钢系绝对双核心。" },
      { typeId: "fairy", id: 210, name: "布鲁皇", alt: "胖可丁", gems: "妖精", ug: null, boss: null, tower: null, avg: null, reason: "妖精系平民池三榜 S，90 HP + 120 高物攻，平民池打龙/恶系最稳选择。" }
    ],
    byType: [
      { typeId: "normal", type: "一般 Normal", leg: "雷吉奇卡斯", rare: "请假王 (R5 14.4天)", common: "萌芽鹿 / 爆炸头水牛" },
      { typeId: "fire", type: "火 Fire", leg: "凤王 (传说#1) / 莱希拉姆", rare: "水晶灯火灵 (稀有#2) / 火神蛾", common: "达摩狒狒 (罕见#6)" },
      { typeId: "water", type: "水 Water", leg: "盖欧卡 (二维#1) / 帕路奇亚", rare: "暴鲤龙 / 巨沼怪 / 帝王拿波", common: "呆壳兽 (罕见#4) / 胖嘟嘟" },
      { typeId: "grass", type: "草 Grass", leg: "谢米(天) / 时拉比", rare: "椰蛋树 / 罗丝雷朵", common: "坚果哑铃 (罕见#2)" },
      { typeId: "electric", type: "电 Electric", leg: "捷克罗姆 / 雷公", rare: "自爆磁怪", common: "电龙 / 泥巴鱼" },
      { typeId: "ice", type: "冰 Ice", leg: "焰白/暗黑酋雷姆 (T0)", rare: "冰伊布 / 象牙猪 / 玛狃拉", common: "暴雪王 / 刺甲贝" },
      { typeId: "fighting", type: "格斗 Fighting", leg: "凯路迪欧 / 代拉基翁", rare: "艾路雷朵 / 修建老匠 / 赫拉克罗斯", common: "铁掌力士 (罕见#5) / 头巾混混" },
      { typeId: "poison", type: "毒 Poison", leg: "—", rare: "罗丝雷朵 / 妙蛙花 / 霸王花", common: "败露球菇 / 臭臭泥" },
      { typeId: "ground", type: "地面 Ground", leg: "固拉多 (T0) / 土地云", rare: "超甲狂犀 (稀有#1) / 龙头地鼠", common: "泥偶巨人 (罕见#3) / 河马兽" },
      { typeId: "flying", type: "飞行 Flying", leg: "凤王 (传说#1) / 裂空座", rare: "快龙 / 暴飞龙", common: "姆克鹰 / 热带龙" },
      { typeId: "psychic", type: "超能力 Psychic", leg: "超梦 / 洛奇亚", rare: "巨金怪 / 沙奈朵", common: "呆壳兽 (罕见#4) / 梦梦蚀" },
      { typeId: "bug", type: "虫 Bug", leg: "盖诺赛克特", rare: "火神蛾 / 巨钳螳螂", common: "骑士蜗牛 (罕见#1)" },
      { typeId: "rock", type: "岩石 Rock", leg: "代拉基翁 / 雷吉洛克", rare: "超甲狂犀 (稀有#1) / 班基拉斯 / 战槌龙", common: "古空棘鱼 / 庞岩怪 / 隆隆岩" },
      { typeId: "ghost", type: "幽灵 Ghost", leg: "骑拉帝纳 (T0)", rare: "水晶灯火灵 (稀有#2) / 花岩怪", common: "泥偶巨人 (罕见#3) / 迭失棺" },
      { typeId: "dragon", type: "龙 Dragon", leg: "焰白/暗黑酋雷姆 / 帕路奇亚", rare: "烈咬陆鲨 / 快龙 / 双斧战龙", common: "沙漠蜻蜓 / 赤面龙" },
      { typeId: "dark", type: "恶 Dark", leg: "达克莱伊", rare: "劈斩司令 (稀有#3) / 班基拉斯", common: "头巾混混 / 坦克臭鼬" },
      { typeId: "steel", type: "钢 Steel", leg: "帝牙卢卡 / 席多兰恩", rare: "巨金怪 / 劈斩司令 / 自爆磁怪", common: "骑士蜗牛 (罕见#1) / 坚果哑铃" },
      { typeId: "fairy", type: "妖精 Fairy", leg: "—", rare: "沙奈朵 / 波克基斯", common: "布鲁皇 / 胖可丁" }
    ]
  },

  legendaries: [
    { id: 1, bossId: 244, boss: "炎帝", team: [{ id: 112, name: "钻角犀兽" }, { id: 232, name: "顿甲" }, { id: 248, name: "班基拉斯" }, { id: 369, name: "古空鱼" }, { id: 76, name: "隆隆岩" }, { id: 34, name: "尼多王" }] },
    { id: 2, bossId: 243, boss: "雷公", team: [{ id: 112, name: "钻角犀兽" }, { id: 232, name: "顿甲" }, { id: 248, name: "班基拉斯" }, { id: 330, name: "沙漠蜻蜓" }, { id: 76, name: "隆隆岩" }, { id: 34, name: "尼多王" }] },
    { id: 3, bossId: 245, boss: "水君", team: [{ id: 154, name: "大竺葵" }, { id: 243, name: "雷公" }, { id: 460, name: "暴雪王" }, { id: 462, name: "自爆磁怪" }, { id: 82, name: "三合一磁怪" }, { id: 407, name: "罗丝雷朵" }] },
    { id: 4, bossId: 146, boss: "火焰鸟", team: [{ id: 112, name: "钻角犀兽" }, { id: 464, name: "超甲狂犀" }, { id: 248, name: "班基拉斯" }, { id: 369, name: "古空鱼" }, { id: 76, name: "隆隆岩" }, { id: 34, name: "尼多王" }] },
    { id: 5, bossId: 144, boss: "急冻鸟", team: [{ id: 112, name: "钻角犀兽" }, { id: 244, name: "炎帝" }, { id: 248, name: "班基拉斯" }, { id: 369, name: "古空鱼" }, { id: 76, name: "隆隆岩" }, { id: 6, name: "喷火龙" }] },
    { id: 6, bossId: 150, boss: "超梦", team: [{ id: 248, name: "班基拉斯" }, { id: 461, name: "玛狃拉" }, { id: 430, name: "乌鸦头头" }, { id: 435, name: "坦克臭鼬" }, { id: 342, name: "铁螯龙虾" }, { id: 332, name: "梦歌仙人掌" }] },
    { id: 7, bossId: 250, boss: "凤王", team: [{ id: 112, name: "钻角犀兽" }, { id: 464, name: "超甲狂犀" }, { id: 248, name: "班基拉斯" }, { id: 369, name: "古空鱼" }, { id: 76, name: "隆隆岩" }, { id: 214, name: "赫拉克罗斯" }] },
    { id: 8, bossId: 383, boss: "固拉多", team: [{ id: 250, name: "凤王" }, { id: 6, name: "喷火龙" }, { id: 146, name: "火焰鸟" }, { id: 130, name: "暴鲤龙" }, { id: 149, name: "快龙" }, { id: 144, name: "急冻鸟" }] },
    { id: 9, bossId: 379, boss: "钢神柱（雷吉斯奇鲁）", team: [{ id: 250, name: "凤王" }, { id: 6, name: "喷火龙" }, { id: 146, name: "火焰鸟" }, { id: 6, name: "喷火龙" }, { id: 157, name: "火爆兽" }, { id: 383, name: "固拉多" }] },
    { id: 10, bossId: 377, boss: "岩神柱（雷吉洛克）", team: [{ id: 383, name: "固拉多" }, { id: 379, name: "雷吉斯奇鲁" }, { id: 154, name: "大竺葵" }, { id: 31, name: "尼多后" }, { id: 376, name: "巨金怪" }, { id: 68, name: "怪力" }] },
    { id: 11, bossId: 378, boss: "冰神柱（雷吉艾斯）", team: [{ id: 379, name: "雷吉斯奇鲁" }, { id: 376, name: "巨金怪" }, { id: 437, name: "青铜钟" }, { id: 250, name: "凤王" }, { id: 157, name: "火爆兽" }, { id: 59, name: "风速狗" }] },
    { id: 12, bossId: 145, boss: "闪电鸟", team: [{ id: 112, name: "钻角犀兽" }, { id: 464, name: "超甲狂犀" }, { id: 232, name: "顿甲" }, { id: 6, name: "喷火龙" }, { id: 76, name: "隆隆岩" }, { id: 383, name: "固拉多" }] },
    { id: 13, bossId: 249, boss: "洛奇亚", team: [{ id: 34, name: "尼多王" }, { id: 31, name: "尼多后" }, { id: 437, name: "青铜钟" }, { id: 248, name: "班基拉斯" }, { id: 377, name: "雷吉洛克" }, { id: 378, name: "雷吉艾斯" }] },
    { id: 14, bossIds: [380, 381, 480, 481, 482, 386], boss: "水都、三蘑菇、代欧奇希斯", team: [{ id: 248, name: "班基拉斯" }, { id: 249, name: "洛奇亚" }, { id: 435, name: "坦克臭鼬" }, { id: 342, name: "铁螯龙虾" }, { id: 430, name: "乌鸦头头" }, { id: 452, name: "龙王蝎" }] },
    { id: 15, bossId: 251, boss: "雪拉比（时拉比）", team: [{ id: 249, name: "洛奇亚" }, { id: 250, name: "凤王" }, { id: 6, name: "喷火龙" }, { id: 380, name: "拉帝亚斯" }, { id: 480, name: "由克希" }, { id: 212, name: "巨钳螳螂" }] },
    { id: 16, bossId: 382, boss: "盖欧卡", team: [{ id: 3, name: "妙蛙花" }, { id: 154, name: "大竺葵" }, { id: 251, name: "时拉比" }, { id: 407, name: "罗丝雷朵" }, { id: 460, name: "暴雪王" }, { id: 249, name: "洛奇亚" }] },
    { id: 17, bossId: 385, boss: "基拉祈", team: [{ id: 6, name: "喷火龙" }, { id: 250, name: "凤王" }, { id: 244, name: "炎帝" }, { id: 383, name: "固拉多" }, { id: 382, name: "盖欧卡" }, { id: 304, name: "可可多拉" }] },
    { id: 18, bossId: 486, boss: "雷吉奇卡斯", team: [{ id: 6, name: "喷火龙" }, { id: 377, name: "雷吉洛克" }, { id: 379, name: "雷吉斯奇鲁" }, { id: 464, name: "超甲狂犀" }, { id: 383, name: "固拉多" }, { id: 208, name: "大钢蛇" }] },
    { id: 19, bossId: 484, boss: "帕路奇犽", team: [{ id: 282, name: "沙奈朵" }, { id: 143, name: "卡比兽" }, { id: 379, name: "雷吉斯奇鲁" }, { id: 486, name: "雷吉奇卡斯" }, { id: 34, name: "尼多王" }, { id: 110, name: "双弹瓦斯" }] },
    { id: 20, bossId: 384, boss: "裂空座", team: [{ id: 144, name: "急冻鸟" }, { id: 378, name: "雷吉艾斯" }, { id: 365, name: "帝牙海狮" }, { id: 473, name: "象牙猪" }, { id: 409, name: "战槌龙" }, { id: 464, name: "超甲狂犀" }] },
    { id: 21, bossId: 485, boss: "席多兰恩", team: [{ id: 484, name: "帕路奇犽" }, { id: 445, name: "烈咬陆鲨" }, { id: 464, name: "超甲狂犀" }, { id: 383, name: "固拉多" }, { id: 246, name: "幼基拉斯" }, { id: 458, name: "小球飞鱼" }] },
    { id: 22, bossId: 483, boss: "帝牙卢卡", team: [{ id: 6, name: "喷火龙" }, { id: 383, name: "固拉多" }, { id: 376, name: "巨金怪" }, { id: 379, name: "雷吉斯奇鲁" }, { id: 448, name: "路卡利欧" }, { id: 485, name: "席多兰恩" }] },
    { id: 23, bossId: 487, boss: "骑拉帝纳", team: [{ id: 143, name: "卡比兽" }, { id: 486, name: "雷吉奇卡斯" }, { id: 288, name: "过动猿" }, { id: 452, name: "龙王蝎" }, { id: 110, name: "双弹瓦斯" }, { id: 246, name: "幼基拉斯" }] },
    { id: 24, bossId: 488, boss: "克雷色利亚", team: [{ id: 6, name: "喷火龙" }, { id: 382, name: "盖欧卡" }, { id: 250, name: "凤王" }, { id: 485, name: "席多兰恩" }, { id: 249, name: "洛奇亚" }, { id: 385, name: "基拉祈" }] },
    { id: 25, bossId: 151, boss: "梦幻", team: [{ id: 385, name: "基拉祈" }, { id: 249, name: "洛奇亚" }, { id: 6, name: "喷火龙" }, { id: 250, name: "凤王" }, { id: 437, name: "青铜钟" }, { id: 376, name: "巨金怪" }] },
    { id: 26, bossId: 492, boss: "谢米", team: [{ id: 6, name: "喷火龙" }, { id: 146, name: "火焰鸟" }, { id: 384, name: "裂空座" }, { id: 483, name: "帝牙卢卡" }, { id: 250, name: "凤王" }] }
  ],

  otherSystems: [
    {
      id: "tower",
      name: "战斗塔 (Battle Tower)",
      cards: [
        {
          title: "核心规则与入场门槛",
          bullets: [
            "每周轮替挑战：仅限已连通地区的宝可梦出战，且每轮同物种最多带 1 只。",
            "淘汰机制：若出战宝可梦等级落后当前层数对手超过 10 级，会直接退场。",
            "100 层以后敌方开始带升阶（Rank），85 层后难度增速放缓，上限可达 200+ 层。"
          ]
        },
        {
          title: "里程碑与 BP 商店优先级",
          bullets: [
            "每 10 层结算 BP（110 层后收益大幅提升），80 / 150 / 200 层必送闪光蛋（优先孵化未拥有闪光家族）。",
            "50 / 90 / 100 / 150 层可解锁专属头像框与外观。",
            "BP 必买顺序：75 层解锁的 Starf Berry（400 BP，闪光 ×2）＞ Golden Razz / Enigma / Nanab（75 BP）＞ 彩色能量方块（20 BP）。"
          ]
        }
      ]
    },
    {
      id: "raids",
      name: "闪光团本 (Shiny Raids)",
      cards: [
        {
          title: "每日刷新与稀有度排期",
          bullets: [
            "关都联盟通关后解锁；巴黎时间每日 0 点每大区刷新 1 只，通关 2 个联盟后每日可免费重随 1 次。",
            "每周排期固定：周一/二/四为普通（Common），周三/五为少见（Uncommon），周六为稀有（Rare），周日为高人气稀有。",
            "Boss 若处于自身本系天气，招式伤害额外 ×1.2。"
          ]
        },
        {
          title: "6v1 战斗与 200 抽大师球保底",
          bullets: [
            "你上场 2 只主力，搭配 2 名各带 2 只非神兽的 AI 队友（Lv.97~100，属性 ×0.9）共 6v1 围殴。",
            "击败 Boss 后每次投球固定 1% 捕获率（可无限投球，捕获后固定为 Lv.5）。",
            "每个地区独立计算大师球保底条：第 200 次尝试必出大师球稳抓（特殊活动降至 150 次）。"
          ]
        }
      ]
    },
    {
      id: "pokeblock",
      name: "口味与能量方块 Boss",
      cards: [
        {
          title: "口味系统 (Tastes) 属性增减",
          bullets: [
            "合众地区解锁：未喂食前显示 ???，喂食 1 颗彩虹能量方块解锁真实口味。",
            "喜欢属性 +10%（喂同色方块最高叠到 +20%，最多强化 2 项属性），厌恶属性 -20%；HP 不受口味影响。",
            "对应关系：Spicy=攻击、Sour=防御、Dry=特攻、Bitter=特防、Sweet=速度。交换宝可梦后会重置为 ???。"
          ]
        },
        {
          title: "能量方块 Boss (每日必打)",
          bullets: [
            "每天可派 10 只宝可梦共同攻击 Boss 1 次；Boss 当日对应口味的属性 +20%。",
            "按伤害阶段掉落当日口味的彩色能量方块（每日最多 15 颗），Rank V 额外掉落 1 颗彩虹方块。",
            "Boss 共有 I～X 阶成长，建议挑自己 10 只最高阶、高爆发输出集火。"
          ]
        }
      ]
    },
    {
      id: "candy",
      name: "糖果工厂 & 精英模式",
      cards: [
        {
          title: "糖果工厂 (Candy Factory)",
          bullets: [
            "通关第 3 个地区联盟后解锁，每日可挑战 1 次，携带 6 只宝可梦镜像出战。",
            "内部按 Lv.80 → Lv.100 → 带阶数递增，每 5 层有休息营地回血。",
            "核心收益：稳定产出 XL / Big 经验糖果，且每过 10 层奖励 5 颗神奇糖果（每日上限 25 颗）。"
          ]
        },
        {
          title: "精英模式 (Elite Mode I–V)",
          bullets: [
            "针对已通关区域与联盟开启 I～V 阶高难挑战，敌人均为 Lv.100 带升阶。",
            "限制条件：每支队伍最多上阵 1 只传说宝可梦，强迫你培养高阶准神或请假王/暴鲤龙等非神兽主力。",
            "核心奖励：I / II / IV 阶奖励传说宝石（用于神兽升阶），III / V 阶奖励像素头像框。"
          ]
        }
      ]
    },
    {
      id: "pension",
      name: "培育屋孵蛋 & 刷闪指南",
      cards: [
        {
          title: "百变怪双槽位与孵蛋效率",
          bullets: [
            "放入百变怪即可每 4 小时产蛋 1 枚，孵化器同样 4 小时孵出 Lv.5 初始形态（离线时间计入）。",
            "v0.5.20 起百变怪固定拥有 2 个位置：第 1 位负责繁殖，第 2 位作为普通寄放每 5 分钟提供家族经验。",
            "普通寄放每 5 分钟给同进化家族共享经验；闪光寄放提供的经验为普通的 ×10。"
          ]
        },
        {
          title: "全途径闪光概率总表",
          bullets: [
            "野外遇敌基础：约 1/2,000（完成该地区全图鉴 ×2 → 1/1,000；叠加 Starf Berry 再 ×2 → 1/500）。",
            "培育屋孵蛋基础：1/512；使用非百变怪的闪光亲代直接飙升至 1/16！",
            "闪光亲代 + 给百变怪喂食 Belue Berry（蓝莓果，最多排队 4 颗）：高达 1/8（注意闪光百变怪不增加闪率）。"
          ]
        }
      ]
    },
    {
      id: "economy",
      name: "树果 · 游戏厅 · 离线与时间",
      cards: [
        {
          title: "增益树果 & 离线挂机规则",
          bullets: [
            "单颗树果持续 1 小时（同种可叠加至 4–8 小时，离线照常生效；不同效果可并存）：Razz(×1.25 捕率)、Golden Razz(×1.5 捕率)、Nanab(×2 稀有度)、Enigma(×3 未捕获物种)、Starf(×2 闪率)、Pinap(+25% 经验)、Lansat(+25% 金币)。",
            "离线挂机最多累计 8 小时：50% 战斗经验、50% 掉落率（进化石全保留）、单宠最多升 12 级；游走神兽（4% 捕率/15 分钟）与神兽区域仅在线活跃时生效。"
          ]
        },
        {
          title: "游戏厅 (Casino) · 商店与交换",
          bullets: [
            "老虎机 2,500 ₽/次（5 线同时判定，7-7-7 赔 220 币）；关都联盟后开放柏青哥，累计 25,000 币必得闪光多边兽，50,000 币必得闪光多边兽2。",
            "商店在野外捡过对应进化石后即永久解锁 100,000 ₽ 购买；连接绳（Link Cable，500,000 ₽）可直接替代通讯进化。多余道具按原价 25% 回收。",
            "跨玩家交换按稀有度收费并平摊；闪光每日限换 1–3 次且交易后重置口味并清空升阶。"
          ]
        }
      ]
    }
  ],

  // Formula-Driven Optimizer Roster (54 core Legendaries, Pseudo-Legendaries, Standard & Budget Pokémon)
  // moves: [type, cat ('atk'|'spa'), power, label]
  optimizerRoster: [
    // Legendaries / Mythicals
    { id: 646, name: "酋雷姆", tier: "传说", types: ["dragon", "ice"], base: [125, 130, 90, 130, 90, 95], moves: [["ice", "spa", 95, "冰冻世界"], ["dragon", "spa", 95, "龙之波动"], ["dragon", "atk", 90, "逆鳞"]] },
    { id: 64602, name: "焰白酋雷姆", tier: "传说", types: ["dragon", "ice"], base: [125, 120, 90, 170, 100, 95], moves: [["ice", "spa", 100, "极寒冷焰"], ["dragon", "spa", 100, "流星群"], ["fire", "spa", 90, "交错火焰"]] },
    { id: 64601, name: "暗黑酋雷姆", tier: "传说", types: ["dragon", "ice"], base: [125, 170, 100, 120, 90, 95], moves: [["ice", "atk", 100, "冰冻伏特"], ["dragon", "atk", 100, "逆鳞"], ["electric", "atk", 90, "交错闪电"]] },
    { id: 250, name: "凤王", tier: "传说", types: ["fire", "flying"], base: [106, 130, 90, 110, 154, 90], moves: [["fire", "atk", 100, "神圣之火"], ["flying", "atk", 90, "勇鸟猛攻"], ["ground", "atk", 85, "地震"]] },
    { id: 382, name: "盖欧卡", tier: "传说", types: ["water"], base: [100, 100, 90, 150, 140, 90], moves: [["water", "spa", 100, "根源波动"], ["ice", "spa", 90, "冰冻光束"], ["electric", "spa", 85, "打雷"]] },
    { id: 383, name: "固拉多", tier: "传说", types: ["ground"], base: [100, 150, 140, 100, 90, 90], moves: [["ground", "atk", 100, "断崖之剑"], ["rock", "atk", 85, "尖石攻击"], ["fire", "atk", 85, "火焰拳"]] },
    { id: 384, name: "裂空座", tier: "传说", types: ["dragon", "flying"], base: [105, 150, 90, 150, 90, 95], moves: [["flying", "atk", 100, "画龙点睛"], ["dragon", "atk", 95, "逆鳞"], ["fire", "spa", 90, "喷射火焰"]] },
    { id: 483, name: "帝牙卢卡", tier: "传说", types: ["steel", "dragon"], base: [100, 120, 120, 150, 100, 90], moves: [["dragon", "spa", 100, "时光咆哮"], ["steel", "spa", 90, "加农光炮"], ["ground", "spa", 85, "大地之力"]] },
    { id: 484, name: "帕路奇犽", tier: "传说", types: ["water", "dragon"], base: [90, 120, 100, 150, 120, 100], moves: [["dragon", "spa", 100, "亚空裂斩"], ["water", "spa", 95, "水炮"], ["fire", "spa", 85, "喷射火焰"]] },
    { id: 487, name: "骑拉帝纳", tier: "传说", types: ["ghost", "dragon"], base: [150, 100, 120, 100, 120, 90], moves: [["ghost", "atk", 95, "暗影潜袭"], ["dragon", "atk", 95, "龙爪"], ["ground", "atk", 85, "地震"]] },
    { id: 249, name: "洛奇亚", tier: "传说", types: ["psychic", "flying"], base: [106, 90, 130, 90, 154, 110], moves: [["flying", "spa", 100, "气旋攻击"], ["psychic", "spa", 90, "精神强念"], ["water", "spa", 85, "水炮"]] },
    { id: 643, name: "莱希拉姆", tier: "传说", types: ["dragon", "fire"], base: [100, 120, 100, 150, 120, 90], moves: [["fire", "spa", 100, "青焰"], ["dragon", "spa", 95, "龙之波动"], ["ground", "spa", 85, "大地之力"]] },
    { id: 644, name: "捷克罗姆", tier: "传说", types: ["dragon", "electric"], base: [100, 150, 120, 120, 100, 90], moves: [["electric", "atk", 100, "雷击"], ["dragon", "atk", 95, "逆鳞"], ["fighting", "atk", 85, "真气弹"]] },
    { id: 486, name: "雷吉奇卡斯", tier: "传说", types: ["normal"], base: [110, 160, 110, 80, 110, 100], moves: [["normal", "atk", 95, "终极冲击"], ["fighting", "atk", 85, "吸收拳"], ["rock", "atk", 85, "尖石攻击"]] },
    { id: 150, name: "超梦", tier: "传说", types: ["psychic"], base: [106, 110, 90, 154, 90, 130], moves: [["psychic", "spa", 100, "精神击破"], ["fighting", "spa", 85, "波导弹"], ["ice", "spa", 85, "冰冻光束"]] },
    { id: 493, name: "阿尔宙斯", tier: "传说", types: ["normal"], base: [120, 120, 120, 120, 120, 120], moves: [["normal", "spa", 100, "制裁光砾"], ["ground", "spa", 85, "大地之力"], ["ice", "spa", 85, "冰冻光束"]] },
    { id: 485, name: "席多兰恩", tier: "传说", types: ["fire", "steel"], base: [91, 90, 106, 130, 106, 77], moves: [["fire", "spa", 100, "熔岩风暴"], ["steel", "spa", 85, "加农光炮"], ["ground", "spa", 85, "大地之力"]] },
    { id: 645, name: "土地云", tier: "传说", types: ["ground", "flying"], base: [89, 145, 90, 105, 80, 91], moves: [["ground", "atk", 95, "地震"], ["flying", "atk", 85, "飞翔"], ["rock", "atk", 85, "尖石攻击"]] },
    { id: 243, name: "雷公", tier: "传说", types: ["electric"], base: [90, 85, 75, 115, 100, 115], moves: [["electric", "spa", 90, "十万伏特"], ["dark", "spa", 80, "暗影球"]] },
    { id: 244, name: "炎帝", tier: "传说", types: ["fire"], base: [115, 115, 85, 90, 75, 100], moves: [["fire", "atk", 95, "神圣之火"], ["rock", "atk", 80, "尖石攻击"]] },
    { id: 245, name: "水君", tier: "传说", types: ["water"], base: [100, 75, 115, 90, 115, 85], moves: [["water", "spa", 90, "冲浪"], ["ice", "spa", 85, "冰冻光束"]] },
    { id: 144, name: "急冻鸟", tier: "传说", types: ["ice", "flying"], base: [90, 85, 100, 95, 125, 85], moves: [["ice", "spa", 90, "冰冻光束"], ["flying", "spa", 85, "暴风"]] },
    { id: 145, name: "闪电鸟", tier: "传说", types: ["electric", "flying"], base: [90, 90, 85, 125, 90, 100], moves: [["electric", "spa", 90, "十万伏特"], ["flying", "spa", 85, "钻啄"]] },
    { id: 146, name: "火焰鸟", tier: "传说", types: ["fire", "flying"], base: [90, 100, 90, 125, 85, 90], moves: [["fire", "spa", 95, "大字爆炎"], ["flying", "spa", 85, "暴风"]] },
    { id: 377, name: "雷吉洛克", tier: "传说", types: ["rock"], base: [80, 100, 200, 50, 100, 50], moves: [["rock", "atk", 90, "尖石攻击"], ["fighting", "atk", 85, "臂锤"]] },
    { id: 378, name: "雷吉艾斯", tier: "传说", types: ["ice"], base: [80, 50, 100, 100, 200, 50], moves: [["ice", "spa", 90, "冰冻光束"], ["electric", "spa", 85, "十万伏特"]] },
    { id: 379, name: "雷吉斯奇鲁", tier: "传说", types: ["steel"], base: [80, 75, 150, 75, 150, 50], moves: [["steel", "atk", 85, "铁头"], ["fighting", "atk", 85, "臂锤"]] },
    { id: 251, name: "时拉比", tier: "传说", types: ["psychic", "grass"], base: [100, 100, 100, 100, 100, 100], moves: [["grass", "spa", 90, "能量球"], ["psychic", "spa", 90, "精神强念"]] },
    { id: 385, name: "基拉祈", tier: "传说", types: ["steel", "psychic"], base: [100, 100, 100, 100, 100, 100], moves: [["steel", "atk", 90, "铁头"], ["psychic", "spa", 90, "精神强念"]] },
    // Standard / Pseudo-Legendaries / Non-Legendary Core
    { id: 289, name: "请假王", tier: "常规", types: ["normal"], base: [150, 160, 100, 95, 65, 100], moves: [["normal", "atk", 95, "终极冲击"], ["dark", "atk", 80, "暗袭要害"], ["ground", "atk", 85, "地震"]] },
    { id: 248, name: "班基拉斯", tier: "常规", types: ["rock", "dark"], base: [100, 134, 110, 95, 100, 61], moves: [["rock", "atk", 90, "尖石攻击"], ["dark", "atk", 85, "咬碎"], ["ground", "atk", 85, "地震"]] },
    { id: 445, name: "烈咬陆鲨", tier: "常规", types: ["dragon", "ground"], base: [108, 130, 95, 80, 85, 102], moves: [["ground", "atk", 95, "地震"], ["dragon", "atk", 90, "龙爪"], ["rock", "atk", 80, "岩崩"]] },
    { id: 464, name: "超甲狂犀", tier: "常规", types: ["ground", "rock"], base: [115, 140, 130, 55, 55, 40], moves: [["rock", "atk", 100, "岩石炮"], ["ground", "atk", 95, "地震"], ["bug", "atk", 85, "超级角击"]] },
    { id: 149, name: "快龙", tier: "常规", types: ["dragon", "flying"], base: [91, 134, 95, 100, 100, 80], moves: [["dragon", "atk", 95, "逆鳞"], ["flying", "atk", 85, "暴风"], ["fire", "atk", 80, "火焰拳"]] },
    { id: 373, name: "暴飞龙", tier: "常规", types: ["dragon", "flying"], base: [95, 135, 80, 110, 80, 100], moves: [["dragon", "atk", 95, "逆鳞"], ["flying", "atk", 85, "飞翔"], ["fire", "spa", 85, "喷射火焰"]] },
    { id: 376, name: "巨金怪", tier: "常规", types: ["steel", "psychic"], base: [80, 135, 130, 95, 90, 70], moves: [["steel", "atk", 90, "彗星拳"], ["psychic", "atk", 85, "意念头锤"], ["ground", "atk", 85, "地震"]] },
    { id: 635, name: "三首恶龙", tier: "常规", types: ["dark", "dragon"], base: [92, 105, 90, 125, 90, 98], moves: [["dragon", "spa", 95, "龙之波动"], ["dark", "spa", 85, "恶之波动"], ["fire", "spa", 85, "喷射火焰"]] },
    { id: 609, name: "水晶灯火灵", tier: "常规", types: ["ghost", "fire"], base: [60, 55, 90, 145, 90, 80], moves: [["fire", "spa", 95, "大字爆炎"], ["ghost", "spa", 85, "暗影球"], ["grass", "spa", 80, "能量球"]] },
    { id: 637, name: "火神蛾", tier: "常规", types: ["bug", "fire"], base: [85, 60, 65, 135, 105, 100], moves: [["fire", "spa", 95, "火之舞"], ["bug", "spa", 90, "虫鸣"]] },
    { id: 462, name: "自爆磁怪", tier: "常规", types: ["electric", "steel"], base: [70, 70, 115, 130, 90, 60], moves: [["electric", "spa", 90, "十万伏特"], ["steel", "spa", 85, "加农光炮"]] },
    { id: 130, name: "暴鲤龙", tier: "常规", types: ["water", "flying"], base: [95, 125, 79, 60, 100, 81], moves: [["water", "atk", 90, "攀瀑"], ["dark", "atk", 80, "咬碎"], ["ice", "atk", 75, "冰冻牙"]] },
    { id: 143, name: "卡比兽", tier: "常规", types: ["normal"], base: [160, 110, 65, 65, 110, 30], moves: [["normal", "atk", 90, "泰山压顶"], ["dark", "atk", 80, "咬碎"], ["ground", "atk", 85, "地震"]] },
    { id: 260, name: "巨沼怪", tier: "常规", types: ["water", "ground"], base: [100, 110, 90, 85, 90, 60], moves: [["ground", "atk", 95, "地震"], ["water", "atk", 90, "攀瀑"], ["ice", "atk", 75, "冰冻拳"]] },
    { id: 282, name: "沙奈朵", tier: "常规", types: ["psychic", "fairy"], base: [68, 65, 65, 125, 115, 80], moves: [["fairy", "spa", 95, "月亮之力"], ["psychic", "spa", 90, "精神强念"]] },
    { id: 468, name: "波克基斯", tier: "常规", types: ["fairy", "flying"], base: [85, 50, 95, 120, 115, 80], moves: [["fairy", "spa", 90, "魔法闪耀"], ["flying", "spa", 85, "空气斩"]] },
    { id: 473, name: "象牙猪", tier: "常规", types: ["ice", "ground"], base: [110, 130, 80, 70, 60, 80], moves: [["ground", "atk", 95, "地震"], ["ice", "atk", 85, "冰柱坠击"]] },
    { id: 461, name: "玛狃拉", tier: "常规", types: ["dark", "ice"], base: [70, 120, 65, 45, 85, 125], moves: [["ice", "atk", 85, "冰柱坠击"], ["dark", "atk", 85, "暗袭要害"]] },
    { id: 59, name: "风速狗", tier: "常规", types: ["fire"], base: [90, 110, 80, 100, 80, 95], moves: [["fire", "atk", 95, "闪焰冲锋"], ["dark", "atk", 80, "咬碎"]] },
    { id: 6, name: "喷火龙", tier: "常规", types: ["fire", "flying"], base: [78, 84, 78, 109, 85, 100], moves: [["fire", "spa", 95, "喷射火焰"], ["flying", "spa", 85, "空气斩"], ["dragon", "spa", 85, "龙之波动"]] },
    { id: 3, name: "妙蛙花", tier: "常规", types: ["grass", "poison"], base: [80, 82, 83, 100, 100, 80], moves: [["grass", "spa", 90, "能量球"], ["poison", "spa", 90, "污泥炸弹"]] },
    { id: 103, name: "椰蛋树", tier: "常规", types: ["grass", "psychic"], base: [95, 95, 85, 125, 75, 55], moves: [["grass", "spa", 95, "飞叶风暴"], ["psychic", "spa", 90, "精神强念"]] },
    { id: 212, name: "巨钳螳螂", tier: "常规", types: ["bug", "steel"], base: [70, 130, 100, 55, 80, 65], moves: [["bug", "atk", 85, "十字剪"], ["steel", "atk", 85, "铁头"]] },
    { id: 534, name: "修建老匠", tier: "常规", types: ["fighting"], base: [105, 140, 95, 55, 65, 45], moves: [["fighting", "atk", 95, "臂锤"], ["rock", "atk", 80, "尖石攻击"]] },
    { id: 553, name: "流氓鳄", tier: "常规", types: ["ground", "dark"], base: [95, 117, 80, 65, 70, 92], moves: [["ground", "atk", 95, "地震"], ["dark", "atk", 85, "咬碎"]] },
    { id: 407, name: "罗丝雷朵", tier: "常规", types: ["grass", "poison"], base: [60, 70, 65, 125, 105, 90], moves: [["grass", "spa", 90, "能量球"], ["poison", "spa", 90, "污泥炸弹"]] },
    // Common / Budget stars
    { id: 589, name: "骑士蜗牛", tier: "平民", types: ["bug", "steel"], base: [70, 135, 105, 60, 105, 20], moves: [["bug", "atk", 90, "超级角击"], ["steel", "atk", 85, "铁头"]] },
    { id: 598, name: "坚果哑铃", tier: "平民", types: ["grass", "steel"], base: [74, 94, 131, 54, 116, 20], moves: [["grass", "atk", 90, "强力鞭打"], ["steel", "atk", 85, "铁头"]] },
    { id: 560, name: "头巾混混", tier: "平民", types: ["dark", "fighting"], base: [65, 90, 115, 45, 115, 58], moves: [["dark", "atk", 85, "咬碎"], ["fighting", "atk", 90, "飞膝踢"]] },
    { id: 76, name: "隆隆岩", tier: "平民", types: ["rock", "ground"], base: [80, 120, 130, 55, 65, 45], moves: [["ground", "atk", 95, "地震"], ["rock", "atk", 85, "尖石攻击"]] },
    { id: 34, name: "尼多王", tier: "平民", types: ["poison", "ground"], base: [81, 102, 77, 85, 75, 85], moves: [["ground", "atk", 95, "地震"], ["poison", "atk", 85, "毒击"]], status: "poison" },
    { id: 460, name: "暴雪王", tier: "平民", types: ["grass", "ice"], base: [90, 92, 75, 92, 85, 60], moves: [["ice", "spa", 90, "暴风雪"], ["grass", "spa", 85, "能量球"]] },
    // Status Specialists (中毒/剧毒 & 灼烧变化技主力)
    { id: 89, name: "臭臭泥", tier: "平民", types: ["poison"], base: [105, 105, 75, 65, 100, 50], moves: [["poison", "atk", 90, "垃圾射击"], ["dark", "atk", 80, "咬碎"]], status: "poison" },
    { id: 110, name: "双弹瓦斯", tier: "平民", types: ["poison"], base: [65, 90, 120, 85, 70, 60], moves: [["poison", "spa", 90, "污泥炸弹"], ["fire", "spa", 85, "喷射火焰"]], status: "poison" },
    { id: 591, name: "败露球菇", tier: "平民", types: ["grass", "poison"], base: [114, 85, 70, 85, 80, 30], moves: [["poison", "spa", 90, "污泥炸弹"], ["grass", "spa", 90, "能量球"]], status: "poison" },
    { id: 94, name: "耿鬼", tier: "常规", types: ["ghost", "poison"], base: [60, 65, 60, 130, 75, 110], moves: [["ghost", "spa", 90, "暗影球"], ["poison", "spa", 90, "污泥炸弹"]], status: "poison" },
    { id: 435, name: "坦克臭鼬", tier: "平民", types: ["poison", "dark"], base: [103, 93, 67, 71, 61, 84], moves: [["dark", "atk", 85, "暗袭要害"], ["poison", "atk", 85, "毒击"]], status: "poison" },
    { id: 452, name: "龙王蝎", tier: "常规", types: ["poison", "dark"], base: [70, 90, 110, 60, 75, 95], moves: [["dark", "atk", 85, "咬碎"], ["poison", "atk", 85, "十字毒刃"]], status: "poison" },
    { id: 324, name: "煤炭龟", tier: "平民", types: ["fire"], base: [70, 85, 140, 85, 70, 20], moves: [["fire", "spa", 95, "喷烟"], ["ground", "spa", 85, "大地之力"]], status: "burn" },
    { id: 555, name: "达摩狒狒", tier: "平民", types: ["fire"], base: [105, 140, 55, 30, 55, 95], moves: [["fire", "atk", 95, "闪焰冲锋"], ["fighting", "atk", 90, "蛮力"]], status: "burn" },
    // v0.5.191 高频终局/精英/世界首领核心补全 (16只)
    { id: 647, name: "凯路迪欧", tier: "传说", types: ["water", "fighting"], base: [91, 72, 90, 129, 90, 108], moves: [["water", "spa", 95, "水炮"], ["fighting", "spa", 90, "神秘之剑"], ["ice", "spa", 85, "冰冻之风"]] },
    { id: 409, name: "战槌龙", tier: "常规", types: ["rock"], base: [97, 165, 60, 65, 50, 58], moves: [["rock", "atk", 100, "双刃头锤"], ["ground", "atk", 90, "地震"], ["dark", "atk", 80, "咬碎"]] },
    { id: 625, name: "劈斩司令", tier: "常规", types: ["dark", "steel"], base: [65, 125, 100, 60, 70, 70], moves: [["dark", "atk", 85, "暗袭要害"], ["steel", "atk", 85, "铁头"], ["fighting", "atk", 85, "劈瓦"]] },
    { id: 471, name: "冰伊布", tier: "常规", types: ["ice"], base: [65, 60, 110, 130, 95, 65], moves: [["ice", "spa", 95, "暴风雪"], ["ice", "spa", 90, "冰冻光束"], ["ghost", "spa", 80, "暗影球"]] },
    { id: 442, name: "花岩怪", tier: "常规", types: ["ghost", "dark"], base: [50, 92, 108, 92, 108, 35], moves: [["ghost", "spa", 85, "暗影球"], ["dark", "spa", 85, "恶之波动"]], status: "burn" },
    { id: 475, name: "艾路雷朵", tier: "常规", types: ["psychic", "fighting"], base: [68, 125, 65, 65, 115, 80], moves: [["fighting", "atk", 100, "近身战"], ["psychic", "atk", 85, "精神利刃"], ["dark", "atk", 80, "暗袭要害"]] },
    { id: 214, name: "赫拉克罗斯", tier: "常规", types: ["bug", "fighting"], base: [80, 125, 75, 40, 95, 85], moves: [["bug", "atk", 100, "超级角击"], ["fighting", "atk", 100, "近身战"], ["rock", "atk", 85, "尖石攻击"]] },
    { id: 448, name: "路卡利欧", tier: "常规", types: ["fighting", "steel"], base: [70, 110, 70, 115, 70, 90], moves: [["fighting", "atk", 100, "近身战"], ["steel", "atk", 85, "彗星拳"], ["fighting", "spa", 90, "波导弹"]] },
    { id: 68, name: "怪力", tier: "常规", types: ["fighting"], base: [90, 130, 80, 65, 85, 55], moves: [["fighting", "atk", 95, "爆裂拳"], ["rock", "atk", 85, "尖石攻击"], ["dark", "atk", 80, "以牙还牙"]] },
    { id: 257, name: "火焰鸡", tier: "常规", types: ["fire", "fighting"], base: [80, 120, 70, 110, 70, 80], moves: [["fighting", "atk", 100, "飞膝踢"], ["fire", "atk", 95, "闪焰冲锋"], ["rock", "atk", 85, "尖石攻击"]], status: "burn" },
    { id: 237, name: "战舞郎", tier: "常规", types: ["fighting"], base: [50, 95, 95, 35, 110, 70], moves: [["fighting", "atk", 100, "近身战"], ["ground", "atk", 85, "地震"]] },
    { id: 477, name: "黑夜魔灵", tier: "常规", types: ["ghost"], base: [45, 100, 135, 65, 135, 45], moves: [["ghost", "atk", 85, "暗影拳"], ["ice", "atk", 75, "冰冻拳"]], status: "burn" },
    { id: 563, name: "迭失棺", tier: "平民", types: ["ghost"], base: [58, 50, 145, 95, 105, 30], moves: [["ghost", "spa", 85, "暗影球"], ["psychic", "spa", 85, "精神强念"]], status: "burn" },
    { id: 593, name: "胖嘟嘟", tier: "平民", types: ["water", "ghost"], base: [100, 60, 70, 85, 105, 60], moves: [["water", "spa", 90, "热水"], ["ghost", "spa", 85, "暗影球"], ["ice", "spa", 85, "冰冻光束"]], status: "burn" },
    { id: 612, name: "双斧战龙", tier: "常规", types: ["dragon"], base: [76, 147, 90, 60, 70, 97], moves: [["dragon", "atk", 100, "逆鳞"], ["ground", "atk", 95, "地震"], ["fighting", "atk", 90, "蛮力"]] },
    { id: 530, name: "龙头地鼠", tier: "常规", types: ["ground", "steel"], base: [110, 135, 60, 50, 65, 88], moves: [["ground", "atk", 95, "地震"], ["steel", "atk", 85, "铁头"], ["rock", "atk", 80, "岩崩"]] },
    // Edison v0.5.191 精英低成本特化主力补全 (16只)
    { id: 369, name: "古空棘鱼", tier: "平民", types: ["water", "rock"], base: [100, 90, 130, 45, 65, 55], moves: [["rock", "atk", 100, "双刃头锤"], ["water", "atk", 85, "攀瀑"]] },
    { id: 565, name: "肋骨海龟", tier: "平民", types: ["water", "rock"], base: [74, 108, 133, 83, 65, 32], moves: [["rock", "atk", 85, "尖石攻击"], ["water", "atk", 85, "水流尾"]] },
    { id: 141, name: "镰刀盔", tier: "常规", types: ["rock", "water"], base: [60, 115, 105, 65, 70, 80], moves: [["rock", "atk", 85, "尖石攻击"], ["water", "atk", 85, "攀瀑"]] },
    { id: 476, name: "大朝北鼻", tier: "平民", types: ["rock", "steel"], base: [60, 55, 145, 75, 150, 40], moves: [["rock", "spa", 85, "力量宝石"], ["steel", "spa", 85, "加农光炮"]] },
    { id: 306, name: "波士可多拉", tier: "常规", types: ["steel", "rock"], base: [70, 110, 180, 60, 60, 50], moves: [["rock", "atk", 100, "双刃头锤"], ["steel", "atk", 85, "铁头"]] },
    { id: 558, name: "岩殿居蟹", tier: "平民", types: ["bug", "rock"], base: [70, 105, 125, 65, 75, 45], moves: [["rock", "atk", 85, "岩石炮"], ["bug", "atk", 85, "十字剪"]] },
    { id: 185, name: "树才怪", tier: "平民", types: ["rock"], base: [70, 100, 115, 30, 65, 30], moves: [["rock", "atk", 100, "双刃头锤"], ["ground", "atk", 85, "地震"]] },
    { id: 272, name: "乐天河童", tier: "平民", types: ["water", "grass"], base: [80, 70, 70, 90, 100, 70], moves: [["water", "spa", 95, "水炮"], ["grass", "spa", 90, "能量球"], ["ice", "spa", 85, "冰冻光束"]] },
    { id: 91, name: "刺甲贝", tier: "平民", types: ["water", "ice"], base: [50, 95, 180, 85, 45, 70], moves: [["ice", "atk", 90, "冰柱坠击"], ["water", "atk", 85, "贝壳刃"]] },
    { id: 208, name: "大钢蛇", tier: "常规", types: ["steel", "ground"], base: [75, 85, 200, 55, 65, 30], moves: [["ground", "atk", 95, "地震"], ["steel", "atk", 85, "铁尾"]] },
    { id: 450, name: "河马兽", tier: "平民", types: ["ground"], base: [108, 112, 118, 68, 72, 47], moves: [["ground", "atk", 95, "地震"], ["rock", "atk", 85, "尖石攻击"]] },
    { id: 106, name: "飞腿郎", tier: "常规", types: ["fighting"], base: [50, 120, 53, 35, 110, 87], moves: [["fighting", "atk", 100, "飞膝踢"], ["rock", "atk", 85, "尖石攻击"]] },
    { id: 623, name: "泥偶巨人", tier: "平民", types: ["ground", "ghost"], base: [89, 124, 80, 55, 80, 55], moves: [["ground", "atk", 95, "地震"], ["ghost", "atk", 85, "暗影拳"]] },
    { id: 80, name: "呆壳兽", tier: "平民", types: ["water", "psychic"], base: [95, 75, 110, 100, 80, 30], moves: [["water", "spa", 90, "冲浪"], ["psychic", "spa", 90, "精神强念"], ["ice", "spa", 85, "冰冻光束"]] },
    { id: 297, name: "铁掌力士", tier: "平民", types: ["fighting"], base: [144, 120, 60, 40, 60, 50], moves: [["fighting", "atk", 100, "近身战"], ["rock", "atk", 85, "尖石攻击"]] },
    { id: 526, name: "庞岩怪", tier: "平民", types: ["rock"], base: [85, 135, 130, 60, 80, 25], moves: [["rock", "atk", 95, "尖石攻击"], ["ground", "atk", 90, "地震"]] }
  ],

  // Complete Edison v0.5.191 Legend Challenge Boss Profiles (60 Normal / 53 Elite)
  bossProfiles: [
    // Gen 1 · 关都 (5)
    { id: 144, gen: 1, name: "急冻鸟 (#144 · 冰/飞行)", types: ["ice", "flying"], base: [90, 85, 100, 95, 125, 85], moves: [["ice", "spa", 95], ["flying", "spa", 85]] },
    { id: 145, gen: 1, name: "闪电鸟 (#145 · 电/飞行)", types: ["electric", "flying"], base: [90, 90, 85, 125, 90, 100], moves: [["electric", "spa", 95], ["flying", "spa", 85]] },
    { id: 146, gen: 1, name: "火焰鸟 (#146 · 火/飞行)", types: ["fire", "flying"], base: [90, 100, 90, 125, 85, 90], moves: [["fire", "spa", 95], ["flying", "spa", 85]] },
    { id: 150, gen: 1, name: "超梦 (#150 · 超能力)", types: ["psychic"], base: [106, 110, 90, 154, 90, 130], moves: [["psychic", "spa", 100], ["fighting", "spa", 85]] },
    { id: 151, gen: 1, name: "梦幻 (#151 · 超能力)", types: ["psychic"], base: [100, 100, 100, 100, 100, 100], moves: [["psychic", "spa", 90], ["fire", "spa", 85]] },
    // Gen 2 · 城都 (6)
    { id: 243, gen: 2, name: "雷公 (#243 · 电)", types: ["electric"], base: [90, 85, 75, 115, 100, 115], moves: [["electric", "spa", 95], ["dark", "spa", 80]] },
    { id: 244, gen: 2, name: "炎帝 (#244 · 火)", types: ["fire"], base: [115, 115, 85, 90, 75, 100], moves: [["fire", "atk", 100], ["rock", "atk", 80]] },
    { id: 245, gen: 2, name: "水君 (#245 · 水)", types: ["water"], base: [100, 75, 115, 90, 115, 85], moves: [["water", "spa", 95], ["ice", "spa", 85]] },
    { id: 249, gen: 2, name: "洛奇亚 (#249 · 超能力/飞行)", types: ["psychic", "flying"], base: [106, 90, 130, 90, 154, 110], moves: [["flying", "spa", 100], ["psychic", "spa", 90]] },
    { id: 250, gen: 2, name: "凤王 (#250 · 火/飞行)", types: ["fire", "flying"], base: [106, 130, 90, 110, 154, 90], moves: [["fire", "atk", 100], ["flying", "atk", 90]] },
    { id: 251, gen: 2, name: "时拉比 (#251 · 超能力/草)", types: ["psychic", "grass"], base: [100, 100, 100, 100, 100, 100], moves: [["grass", "spa", 90], ["psychic", "spa", 90]] },
    // Gen 3 · 丰缘 (10 + 3 代欧奇希斯形态)
    { id: 377, gen: 3, name: "雷吉洛克 (#377 · 岩石)", types: ["rock"], base: [80, 100, 200, 50, 100, 50], moves: [["rock", "atk", 95], ["fighting", "atk", 85]] },
    { id: 378, gen: 3, name: "雷吉艾斯 (#378 · 冰)", types: ["ice"], base: [80, 50, 100, 100, 200, 50], moves: [["ice", "spa", 95], ["electric", "spa", 85]] },
    { id: 379, gen: 3, name: "雷吉斯奇鲁 (#379 · 钢)", types: ["steel"], base: [80, 75, 150, 75, 150, 50], moves: [["steel", "atk", 90], ["fighting", "atk", 85]] },
    { id: 380, gen: 3, name: "拉帝亚斯 (#380 · 龙/超能力)", types: ["dragon", "psychic"], base: [80, 80, 90, 110, 130, 110], moves: [["psychic", "spa", 95], ["dragon", "spa", 90]] },
    { id: 381, gen: 3, name: "拉帝欧斯 (#381 · 龙/超能力)", types: ["dragon", "psychic"], base: [80, 90, 80, 130, 110, 110], moves: [["psychic", "spa", 95], ["dragon", "spa", 95]] },
    { id: 382, gen: 3, name: "盖欧卡 (#382 · 水)", types: ["water"], base: [100, 100, 90, 150, 140, 90], moves: [["water", "spa", 100], ["ice", "spa", 90]] },
    { id: 383, gen: 3, name: "固拉多 (#383 · 地面)", types: ["ground"], base: [100, 150, 140, 100, 90, 90], moves: [["ground", "atk", 100], ["fire", "atk", 85]] },
    { id: 384, gen: 3, name: "裂空座 (#384 · 龙/飞行)", types: ["dragon", "flying"], base: [105, 150, 90, 150, 90, 95], moves: [["flying", "atk", 100], ["dragon", "atk", 95]] },
    { id: 385, gen: 3, name: "基拉祈 (#385 · 钢/超能力)", types: ["steel", "psychic"], base: [100, 100, 100, 100, 100, 100], moves: [["steel", "atk", 95], ["psychic", "spa", 90]] },
    { id: 386, gen: 3, name: "代欧奇希斯 (#386 · 超能力)", types: ["psychic"], base: [50, 150, 50, 150, 50, 150], moves: [["psychic", "spa", 100], ["fighting", "atk", 90]] },
    { id: 38601, gen: 3, hasElite: false, name: "代欧奇希斯·攻击 (#386 · 仅普通)", types: ["psychic"], base: [50, 180, 20, 180, 20, 150], moves: [["psychic", "spa", 100], ["fighting", "atk", 90]] },
    { id: 38602, gen: 3, hasElite: false, name: "代欧奇希斯·防御 (#386 · 仅普通)", types: ["psychic"], base: [50, 70, 160, 70, 160, 90], moves: [["psychic", "spa", 90], ["fighting", "atk", 80]] },
    { id: 38603, gen: 3, hasElite: false, name: "代欧奇希斯·速度 (#386 · 仅普通)", types: ["psychic"], base: [50, 95, 90, 95, 90, 180], moves: [["psychic", "spa", 95], ["fighting", "atk", 85]] },
    // Gen 4 · 神奥 (11 + 2 特殊形态；霏欧纳/玛纳霏为生蛋，阿尔宙斯为世界首领)
    { id: 480, gen: 4, name: "由克希 (#480 · 超能力)", types: ["psychic"], base: [75, 75, 130, 75, 130, 95], moves: [["psychic", "spa", 90], ["electric", "spa", 80]] },
    { id: 481, gen: 4, name: "艾姆利多 (#481 · 超能力)", types: ["psychic"], base: [80, 105, 105, 105, 105, 80], moves: [["psychic", "spa", 90], ["ice", "spa", 85]] },
    { id: 482, gen: 4, name: "亚克诺姆 (#482 · 超能力)", types: ["psychic"], base: [75, 125, 70, 125, 70, 115], moves: [["psychic", "spa", 95], ["fire", "spa", 85]] },
    { id: 483, gen: 4, name: "帝牙卢卡 (#483 · 钢/龙)", types: ["steel", "dragon"], base: [100, 120, 120, 150, 100, 90], moves: [["dragon", "spa", 100], ["steel", "spa", 90]] },
    { id: 484, gen: 4, name: "帕路奇亚 (#484 · 水/龙)", types: ["water", "dragon"], base: [90, 120, 100, 150, 120, 100], moves: [["dragon", "spa", 100], ["water", "spa", 95]] },
    { id: 485, gen: 4, name: "席多兰恩 (#485 · 火/钢)", types: ["fire", "steel"], base: [91, 90, 106, 130, 106, 77], moves: [["fire", "spa", 100], ["steel", "spa", 85]] },
    { id: 486, gen: 4, name: "雷吉奇卡斯 (#486 · 一般)", types: ["normal"], base: [110, 160, 110, 80, 110, 100], moves: [["normal", "atk", 100], ["rock", "atk", 85]] },
    { id: 487, gen: 4, name: "骑拉帝纳·别种 (#487 · 幽灵/龙)", types: ["ghost", "dragon"], base: [150, 100, 120, 100, 120, 90], moves: [["ghost", "atk", 95], ["dragon", "atk", 95]] },
    { id: 48701, gen: 4, name: "骑拉帝纳·起源 (#487 · 幽灵/龙)", types: ["ghost", "dragon"], base: [150, 120, 100, 120, 100, 90], moves: [["ghost", "atk", 100], ["dragon", "spa", 95]] },
    { id: 488, gen: 4, name: "克雷色利亚 (#488 · 超能力)", types: ["psychic"], base: [120, 70, 120, 75, 130, 85], moves: [["psychic", "spa", 90], ["ice", "spa", 85]] },
    { id: 491, gen: 4, name: "达克莱伊 (#491 · 恶)", types: ["dark"], base: [70, 90, 90, 135, 90, 125], moves: [["dark", "spa", 95], ["ghost", "spa", 85]] },
    { id: 492, gen: 4, name: "谢米·陆上 (#492 · 草)", types: ["grass"], base: [100, 100, 100, 100, 100, 100], moves: [["grass", "spa", 100], ["ground", "spa", 85]] },
    { id: 49201, gen: 4, name: "谢米·天空 (#492 · 草/飞行)", types: ["grass", "flying"], base: [100, 103, 75, 120, 75, 127], moves: [["grass", "spa", 100], ["flying", "spa", 85]] },
    // Gen 5 · 合众 (13 + 10 特殊形态)
    { id: 494, gen: 5, name: "比克提尼 (#494 · 超能力/火)", types: ["psychic", "fire"], base: [100, 100, 100, 100, 100, 100], moves: [["fire", "atk", 100], ["psychic", "spa", 90]] },
    { id: 638, gen: 5, name: "勾帕路翁 (#638 · 钢/格斗)", types: ["steel", "fighting"], base: [91, 90, 129, 90, 72, 108], moves: [["fighting", "atk", 90], ["steel", "atk", 85]] },
    { id: 639, gen: 5, name: "代拉基翁 (#639 · 岩石/格斗)", types: ["rock", "fighting"], base: [91, 129, 90, 72, 90, 108], moves: [["rock", "atk", 100], ["fighting", "atk", 95]] },
    { id: 640, gen: 5, name: "毕力吉翁 (#640 · 草/格斗)", types: ["grass", "fighting"], base: [91, 90, 72, 90, 129, 108], moves: [["grass", "atk", 90], ["fighting", "atk", 90]] },
    { id: 641, gen: 5, name: "龙卷云·化身 (#641 · 飞行)", types: ["flying"], base: [79, 115, 70, 125, 80, 111], moves: [["flying", "spa", 100], ["dark", "atk", 85]] },
    { id: 64101, gen: 5, name: "龙卷云·灵兽 (#641 · 飞行)", types: ["flying"], base: [79, 100, 80, 110, 90, 121], moves: [["flying", "spa", 100], ["dark", "spa", 85]] },
    { id: 642, gen: 5, name: "雷电云·化身 (#642 · 电/飞行)", types: ["electric", "flying"], base: [79, 115, 70, 125, 80, 111], moves: [["electric", "spa", 95], ["dark", "spa", 85]] },
    { id: 64201, gen: 5, name: "雷电云·灵兽 (#642 · 电/飞行)", types: ["electric", "flying"], base: [79, 105, 70, 145, 80, 101], moves: [["electric", "spa", 100], ["dark", "spa", 85]] },
    { id: 643, gen: 5, name: "莱希拉姆 (#643 · 龙/火)", types: ["dragon", "fire"], base: [100, 120, 100, 150, 120, 90], moves: [["fire", "spa", 100], ["dragon", "spa", 95]] },
    { id: 644, gen: 5, name: "捷克罗姆 (#644 · 龙/电)", types: ["dragon", "electric"], base: [100, 150, 120, 120, 100, 90], moves: [["electric", "atk", 100], ["dragon", "atk", 95]] },
    { id: 645, gen: 5, name: "土地云·化身 (#645 · 地面/飞行)", types: ["ground", "flying"], base: [89, 125, 90, 115, 80, 101], moves: [["ground", "atk", 100], ["rock", "atk", 90]] },
    { id: 64501, gen: 5, name: "土地云·灵兽 (#645 · 地面/飞行)", types: ["ground", "flying"], base: [89, 145, 90, 105, 80, 91], moves: [["ground", "atk", 100], ["rock", "atk", 90]] },
    { id: 646, gen: 5, name: "酋雷姆 (#646 · 龙/冰)", types: ["dragon", "ice"], base: [125, 130, 90, 130, 90, 95], moves: [["ice", "spa", 95], ["dragon", "spa", 95]] },
    { id: 64602, gen: 5, name: "焰白酋雷姆 (#646 · 龙/冰)", types: ["dragon", "ice"], base: [125, 120, 90, 170, 100, 95], moves: [["ice", "spa", 100], ["dragon", "spa", 100], ["fire", "spa", 95]] },
    { id: 64601, gen: 5, name: "暗黑酋雷姆 (#646 · 龙/冰)", types: ["dragon", "ice"], base: [125, 170, 100, 120, 90, 95], moves: [["dragon", "atk", 100], ["ice", "atk", 95], ["electric", "atk", 95]] },
    { id: 647, gen: 5, name: "凯路迪欧 (#647 · 水/格斗)", types: ["water", "fighting"], base: [91, 72, 90, 129, 90, 108], moves: [["water", "spa", 95], ["fighting", "spa", 90]] },
    { id: 648, gen: 5, name: "美洛耶塔·歌声 (#648 · 一般/超能力)", types: ["normal", "psychic"], base: [100, 77, 77, 128, 128, 90], moves: [["psychic", "spa", 95], ["normal", "spa", 90]] },
    { id: 64801, gen: 5, name: "美洛耶塔·舞步 (#648 · 一般/格斗)", types: ["normal", "fighting"], base: [100, 128, 90, 77, 77, 128], moves: [["fighting", "atk", 95], ["normal", "atk", 90]] },
    { id: 649, gen: 5, name: "盖诺赛克特 (#649 · 虫/钢)", types: ["bug", "steel"], base: [71, 120, 95, 120, 95, 99], moves: [["bug", "spa", 90], ["steel", "spa", 90]] },
    { id: 64901, gen: 5, hasElite: false, name: "盖诺赛克特·水流卡带 (#649 · 仅普通)", types: ["bug", "steel"], base: [71, 120, 95, 120, 95, 99], moves: [["water", "spa", 95], ["bug", "spa", 90]] },
    { id: 64902, gen: 5, hasElite: false, name: "盖诺赛克特·闪电卡带 (#649 · 仅普通)", types: ["bug", "steel"], base: [71, 120, 95, 120, 95, 99], moves: [["electric", "spa", 95], ["bug", "spa", 90]] },
    { id: 64903, gen: 5, hasElite: false, name: "盖诺赛克特·火焰卡带 (#649 · 仅普通)", types: ["bug", "steel"], base: [71, 120, 95, 120, 95, 99], moves: [["fire", "spa", 95], ["bug", "spa", 90]] },
    { id: 64904, gen: 5, hasElite: false, name: "盖诺赛克特·冰冻卡带 (#649 · 仅普通)", types: ["bug", "steel"], base: [71, 120, 95, 120, 95, 99], moves: [["ice", "spa", 95], ["bug", "spa", 90]] }
  ],

  // v0.5.191 二维养成优先级矩阵（50% 终局 + 50% 资源）与终局实测基准
  priority2D: {
    version: "v0.5.191",
    shinyTop5: [
      { name: "请假王", score: "98.9", note: "314非传说第1 · 护盾/糖果/地下通吃" },
      { name: "骑士蜗牛", score: "83.3", note: "精英首通王(66次) · 罕见池断档" },
      { name: "龙头地鼠", score: "80.0", note: "地/钢双系全能 · 开荒终局俱佳" },
      { name: "艾路雷朵", score: "77.4", note: "阿尔宙斯速刷/低成本捕获双核心" },
      { name: "超甲狂犀", score: "68.5", note: "岩石系高出场 · 精英/方块主力" }
    ],
    tasteTop5: [
      { name: "盖欧卡", score: "100.0", note: "涩(特攻) · 水系绝对泛用王" },
      { name: "帕路奇亚", score: "96.3", note: "涩(特攻) · 水/龙双系高覆盖" },
      { name: "凤王", score: "92.5", note: "辣(物攻) · 耐久爆发兼备" },
      { name: "固拉多", score: "87.0", note: "辣(物攻) · 地面系终局基石" },
      { name: "凯路迪欧", score: "80.8", note: "涩(特攻) · 方块首领高频王牌" }
    ],
    rankTop5: [
      { name: "盖欧卡", score: "96.9", days15: "48.9天", note: "终局+资源综合第1" },
      { name: "帕路奇亚", score: "95.7", days15: "33.3天", note: "双宝石攒满更快" },
      { name: "凤王", score: "92.4", days15: "33.3天", note: "火/飞泛用+方块王牌" },
      { name: "骑士蜗牛", score: "90.0", days15: "8.2天", note: "仅需8.2天R5 · 性价比之王" },
      { name: "请假王", score: "87.6", days15: "14.4天", note: "14.4天R5 · 护盾/糖果通吃" }
    ]
  },
  endgameBenchmarks: {
    snowball: [
      { name: "方案 A（最小起步 · 4只裸R0）", mons: "骑士蜗牛 / 劈斩司令 / 班基拉斯 / 超甲狂犀", stat: "11波收服全53+7神兽 · 均胜 97.3%（最低86%）" },
      { name: "方案 B（全季节常驻 · 无骑士蜗牛）", mons: "班基拉斯 / 劈斩司令 / 超甲狂犀 / 巨钳螳螂", stat: "排除所有季节/任务限定 · 均胜 98.0%（最低85%）" }
    ],
    worldBoss: {
      shieldTop5: "战槌龙(487/741) · 攻代欧奇希斯(482/734) · 请假王(472/719) · 暗黑酋雷姆(456/693) · 双斧战龙(434/661)",
      speedCapture: "艾路雷朵 / 赫拉克罗斯 / 路卡利欧 / 怪力 / 火焰鸡 / 战舞郎（闪R2 100%/6.1回 · 闪R5 100%/4.1回）",
      budgetCapture: "艾路雷朵 / 黑夜魔灵 / 迭失棺 / 胖嘟嘟 / 花岩怪 / 水晶灯火灵（0宝石·4闪·6满味 成本5,496即100%）"
    },
    candyF50: "请假王 / 帝牙卢卡 / 盖欧卡 / 超梦 / 巨金怪 / 烈咬陆鲨（3传说+3常规裸R0即 18/18 属性稳过 F50 拿满25神奇糖）",
    blocBoss: "10人队150秒 · 固定1.1s普攻/12s大招完全不吃速度 · 专属R2平日均9.59阶(2.96彩虹)/周末5彩虹全满 · 高频王牌：超梦/椰蛋树/修建老匠/赫拉克罗斯"
  }
};

