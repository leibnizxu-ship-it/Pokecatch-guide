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
    154: "大竺葵", 157: "火暴兽", 160: "大力鳄", 169: "叉字蝠", 171: "电灯怪",
    181: "电龙", 195: "沼王", 197: "月亮伊布", 208: "大钢蛇", 212: "巨钳螳螂",
    213: "壶壶", 214: "赫拉克罗斯", 215: "狃拉", 217: "圈圈熊", 219: "熔岩蜗牛",
    226: "巨翅飞鱼", 227: "盔甲鸟", 229: "黑鲁加", 230: "刺龙王", 232: "顿甲",
    233: "多边兽２型", 242: "幸福蛋", 243: "雷公", 244: "炎帝", 245: "水君",
    246: "幼基拉斯", 247: "沙基拉斯", 248: "班基拉斯", 249: "洛奇亚", 250: "凤王", 251: "时拉比",
    254: "蜥蜴王", 257: "火焰鸡", 260: "巨沼怪", 279: "大嘴鸥", 282: "沙奈朵",
    288: "过动猿", 289: "请假王", 306: "波士可多拉", 317: "吞食兽", 319: "巨牙鲨",
    323: "喷火驼", 324: "煤炭龟", 330: "沙漠蜻蜓", 332: "梦歌仙人掌", 334: "七夕青鸟",
    342: "铁螯龙虾", 348: "太古盔甲", 350: "美纳斯", 357: "热带龙", 359: "阿勃梭鲁",
    365: "帝牙海狮", 369: "古空棘鱼", 373: "暴飞龙", 376: "巨金怪", 377: "雷吉洛克",
    378: "雷吉艾斯", 379: "雷吉斯奇鲁", 380: "拉帝亚斯", 381: "拉帝欧斯",
    382: "盖欧卡", 383: "固拉多", 384: "烈空坐", 385: "基拉祈", 386: "代欧奇希斯",
    392: "烈焰猴", 395: "帝王拿波", 398: "姆克鹰", 407: "罗丝雷朵", 409: "战槌龙", 411: "护城龙",
    426: "随风球", 429: "梦妖魔", 430: "乌鸦头头", 435: "坦克臭鼬", 437: "青铜钟",
    442: "花岩怪", 445: "烈咬陆鲨", 448: "路卡利欧", 450: "河马兽", 452: "龙王蝎",
    460: "暴雪王", 461: "玛狃拉", 462: "自爆磁怪", 464: "超甲狂犀", 465: "巨蔓藤",
    468: "波克基斯", 471: "冰伊布", 473: "象牙猪", 475: "艾路雷朵", 479: "洛托姆",
    480: "由克希", 481: "艾姆利多", 482: "亚克诺姆", 483: "帝牙卢卡", 484: "帕路奇亚",
    485: "席多蓝恩", 486: "雷吉奇卡斯", 487: "骑拉帝纳", 488: "克雷色利亚",
    490: "玛纳霏", 491: "达克莱伊", 492: "谢米", 493: "阿尔宙斯",
    497: "君主蛇", 500: "炎武王", 503: "大剑鬼", 510: "酷豹", 518: "梦梦蚀",
    521: "高傲雉鸡", 526: "庞岩怪", 530: "龙头地鼠", 534: "修建老匠",
    549: "裙儿小姐", 553: "流氓鳄", 555: "达摩狒狒", 560: "头巾混混", 567: "始祖大鸟",
    569: "灰尘山", 571: "索罗亚克", 586: "萌芽鹿", 589: "骑士蜗牛", 591: "败露球菇",
    593: "胖嘟嘟", 598: "坚果哑铃", 609: "水晶灯火灵", 612: "双斧战龙", 618: "泥巴鱼",
    620: "师父鼬", 623: "泥偶巨人", 628: "勇士雄鹰", 635: "三首恶龙", 637: "火神蛾",
    638: "勾帕路翁", 639: "代拉基翁", 640: "毕力吉翁", 641: "龙卷云", 642: "雷电云",
    643: "莱希拉姆", 644: "捷克罗姆", 645: "土地云", 646: "酋雷姆", 647: "凯路迪欧",
    648: "美洛耶塔", 649: "盖诺赛克特", 199: "呆呆王", 210: "布鲁皇",
    700: "仙子伊布", 716: "哲尔尼亚斯", 717: "伊裴尔塔尔", 718: "基格尔德", 719: "蒂安希", 720: "胡帕", 721: "波尔凯尼恩",
    49317: "阿尔宙斯（妖精）",
    49303: "阿尔宙斯（草）", 49304: "阿尔宙斯（电）", 49305: "阿尔宙斯（冰）", 49306: "阿尔宙斯（格斗）", 49307: "阿尔宙斯（毒）", 49308: "阿尔宙斯（地面）", 49311: "阿尔宙斯（虫）", 49312: "阿尔宙斯（岩石）", 49313: "阿尔宙斯（幽灵）", 49315: "阿尔宙斯（恶）"
  },

  // Base Stats Reference (HP, Atk, Def, SpA, SpD, Spe, BST)
  baseStatsList: [
    { id: 493, name: "阿尔宙斯", tier: "至尊", types: ["一般", "石板可变"], hp: 120, atk: 120, def: 120, spa: 120, spd: 120, spe: 120, bst: 720, taste: "按主攻端选", role: "全能石板王者：地下洞窟与全属性升阶 S 档统治级" },
    { id: 64602, name: "焰白酋雷姆", tier: "传说", types: ["龙", "冰"], hp: 125, atk: 120, def: 90, spa: 170, spd: 100, spe: 95, bst: 700, taste: "Dry(特攻) / Sweet(速)", role: "170 超高特攻炮台，水淹/幽暗/隧道地下洞窟第一名" },
    { id: 64601, name: "暗黑酋雷姆", tier: "传说", types: ["龙", "冰"], hp: 125, atk: 170, def: 100, spa: 120, spd: 90, spe: 95, bst: 700, taste: "Spicy(物攻) / Sweet(速)", role: "170 超高物攻输出，冰/龙系顶级爆发" },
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
    },
    {
      id: "kalos",
      name: "卡洛斯地区",
      en: "KALOS",
      note: "卡洛斯解锁 Mega 进化与朋友狩猎。已升阶个体可进行 Mega 进化并保留阶数。通关联盟后，解锁每日糖果工厂 +1 趟与能量方块 Boss +1 次攻击，并可在巴黎时间周二挑战服务器选定的传说 Mega。",
      gyms: [
        { title: "道馆 1 · 紫罗兰", focus: "虫系", tip: "火 / 飞行 / 岩石速推" },
        { title: "道馆 2 · 查克洛", focus: "岩石系", tip: "水 / 草 / 格斗 / 钢" },
        { title: "道馆 3 · 可尔妮", focus: "格斗系", tip: "超能 / 飞行 / 妖精；精通塔剧情必得普通路卡利欧石" },
        { title: "道馆 4 · 福爷", focus: "草系", tip: "火 / 飞行 / 冰 / 毒" },
        { title: "道馆 5 · 希特隆", focus: "电系", tip: "地面系压制" },
        { title: "道馆 6 · 玛绣", focus: "妖精系", tip: "钢 / 毒系（超级路卡利欧主力）" },
        { title: "道馆 7 · 葛吉花", focus: "超能力系", tip: "恶 / 幽灵 / 虫系" },
        { title: "道馆 8 · 得抚", focus: "冰系", tip: "火 / 格斗 / 钢 / 岩石" }
      ],
      team: [
        { name: "超级路卡利欧", role: "625 种族 · 剧情免费 Mega 石" },
        { name: "甲贺忍蛙", role: "高速水/恶多面手" },
        { name: "坚盾剑怪", role: "钢/幽灵 · 联盟泛用王牌" },
        { name: "黏美龙", role: "600 准神 · 高特防龙系" },
        { name: "烈箭鹰", role: "火/飞行 · 推图清道夫" },
        { name: "怪颚龙 / 冰雪巨龙", role: "卡洛斯化石双核" }
      ]
    }
  ],

  generalRankUp: {
    legendary: [
      {
        typeId: "normal",
        id: 486,
        name: "雷吉奇卡斯",
        alt: "美洛耶塔（舞步形态） / 阿尔宙斯 / 美洛耶塔",
        gems: "一般",
        ug: 30.6,
        boss: 33.7,
        elite: 33.7,
        tower: 86.8,
        candy: 86.8,
        avg: 51.5,
        days15: 42,
        gemCost15: 15000,
        reason: "v0.6.292 首选 雷吉奇卡斯（传说宝石 1000碎片/颗，综合 51.5）；出场：神兽/精英2场 / 地下0主题 / 联盟0区 / 糖果8系 / 方块1场；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 雷吉奇卡斯（传说宝石 1000碎片/颗，综合 51.5）；出场：神兽/精英2场 / 地下0主题 / 联盟0区 / 糖果8系 / 方块1场；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":486,"name":"雷吉奇卡斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":51.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"一般","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":8,"shieldRank":23,"blocCnt":1,"modes":["神兽2","糖果8","破盾#23"],"role":"重装物攻","note":"破盾18人主力(#23) · 重装物攻·BST 670"},
          {"id":64801,"name":"美洛耶塔（舞步形态）","batch":1,"tier":"T0","tierLabel":"T0 核心","score":34.6,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"一般 / 格斗","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽3","方块3"],"role":"高速物攻","note":"方块3首领 · 高速物攻·BST 600 · 一般 / 格斗双系灵活吃石"},
          {"id":493,"name":"阿尔宙斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.5,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"gems":"一般","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族720"],"role":"重装特攻","note":"重装特攻·BST 720"},
          {"id":648,"name":"美洛耶塔","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.1,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"一般 / 超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族600"],"role":"特攻手","note":"特攻手·BST 600 · 一般 / 超能力双系灵活吃石"}
        ]
      },
      {
        typeId: "fire",
        id: 250,
        name: "凤王",
        alt: "原始固拉多 / 莱希拉姆 / 席多蓝恩 / 炎帝 / 比克提尼",
        gems: "火 / 飞行",
        ug: 84.1,
        boss: 92.9,
        elite: 92.9,
        tower: 97.7,
        candy: 97.7,
        avg: 92.9,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 凤王（传说宝石 1000碎片/颗，综合 92.9）；出场：神兽/精英33场 / 地下3主题 / 联盟1区 / 糖果9系 / 方块4场；同系至尊 Mega：原始固拉多（需至尊宝石，不抢传说宝石）；本系共收录 8 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 凤王（传说宝石 1000碎片/颗，综合 92.9）；出场：神兽/精英33场 / 地下3主题 / 联盟1区 / 糖果9系 / 方块4场；同系至尊 Mega：原始固拉多（需至尊宝石，不抢传说宝石）；本系共收录 8 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":73831,"name":"原始固拉多","batch":1,"tier":"T0","tierLabel":"T0 核心","score":96.6,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"地面 / 火","flavor":"辣(物攻)","bossCnt":16,"caveCnt":6,"leagueCnt":1,"candyCnt":10,"shieldRank":6,"blocCnt":4,"modes":["神兽16","洞窟6/6","联盟1/6","糖果10","破盾#6","方块4"],"role":"双刀输出","note":"至尊宝石(晶洞/团本专属) · 洞窟6主题(最高F371) · 神兽/精英16场"},
          {"id":250,"name":"凤王","batch":1,"tier":"T0","tierLabel":"T0 核心","score":92.9,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"火 / 飞行","flavor":"辣(物攻)","bossCnt":33,"caveCnt":3,"leagueCnt":1,"candyCnt":9,"shieldRank":80,"blocCnt":4,"modes":["神兽33","洞窟3/6","联盟1/6","糖果9","方块4"],"role":"物攻手","note":"洞窟3主题(最高F370) · 神兽/精英33场 · 方块4首领"},
          {"id":643,"name":"莱希拉姆","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":87.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 火","flavor":"涩(特攻)","bossCnt":15,"caveCnt":4,"leagueCnt":0,"candyCnt":8,"shieldRank":32,"blocCnt":2,"modes":["神兽15","洞窟4/6","糖果8","破盾#32","方块2"],"role":"爆发特攻","note":"洞窟4主题(最高F363) · 神兽/精英15场 · 破盾18人主力(#32)"},
          {"id":485,"name":"席多蓝恩","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":67.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"火 / 钢","flavor":"涩(特攻)","bossCnt":9,"caveCnt":3,"leagueCnt":0,"candyCnt":5,"shieldRank":null,"blocCnt":3,"modes":["神兽9","洞窟3/6","糖果5","方块3"],"role":"特攻手","note":"洞窟3主题(最高F363) · 神兽/精英9场 · 方块3首领"},
          {"id":244,"name":"炎帝","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":51.8,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"火","flavor":"辣(物攻)","bossCnt":13,"caveCnt":0,"leagueCnt":0,"candyCnt":3,"shieldRank":null,"blocCnt":1,"modes":["神兽13","糖果3"],"role":"物攻手","note":"神兽/精英13场 · 物攻手·BST 580"},
          {"id":494,"name":"比克提尼","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":46.9,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力 / 火","flavor":"辣(物攻)","bossCnt":4,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":1,"modes":["神兽4","洞窟1/6","糖果2"],"role":"物攻手","note":"洞窟1主题 · 物攻手·BST 600 · 超能力 / 火双系灵活吃石"},
          {"id":721,"name":"波尔凯尼恩","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":43.8,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"火 / 水","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":4,"modes":["神兽2","糖果2","方块4"],"role":"特攻手","note":"方块4首领 · 特攻手·BST 600 · 火 / 水双系灵活吃石"},
          {"id":146,"name":"火焰鸟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":41.7,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"火 / 飞行","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":4,"shieldRank":null,"blocCnt":1,"modes":["神兽2","糖果4"],"role":"特攻手","note":"特攻手·BST 580 · 火 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "water",
        id: 382,
        name: "盖欧卡",
        alt: "原始盖欧卡 / 帕路奇亚 / 凯路迪欧 / 波尔凯尼恩 / 水君",
        gems: "水",
        ug: 75.5,
        boss: 48.9,
        elite: 48.9,
        tower: 99,
        candy: 99,
        avg: 80,
        days15: 42,
        gemCost15: 15000,
        reason: "v0.6.292 首选 盖欧卡（传说宝石 1000碎片/颗，综合 80）；出场：神兽/精英7场 / 地下4主题 / 联盟2区 / 糖果10系 / 方块5场；同系至尊 Mega：原始盖欧卡（需至尊宝石，不抢传说宝石）；本系共收录 8 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 盖欧卡（传说宝石 1000碎片/颗，综合 80）；出场：神兽/精英7场 / 地下4主题 / 联盟2区 / 糖果10系 / 方块5场；同系至尊 Mega：原始盖欧卡（需至尊宝石，不抢传说宝石）；本系共收录 8 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":73821,"name":"原始盖欧卡","batch":1,"tier":"T0","tierLabel":"T0 核心","score":99.5,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"水","flavor":"涩(特攻)","bossCnt":13,"caveCnt":5,"leagueCnt":4,"candyCnt":9,"shieldRank":5,"blocCnt":4,"modes":["神兽13","洞窟5/6","联盟4/6","糖果9","破盾#5","方块4"],"role":"爆发特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟5主题(最高F371) · 神兽/精英13场"},
          {"id":382,"name":"盖欧卡","batch":1,"tier":"T0","tierLabel":"T0 核心","score":80,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"水","flavor":"涩(特攻)","bossCnt":7,"caveCnt":4,"leagueCnt":2,"candyCnt":10,"shieldRank":34,"blocCnt":5,"modes":["神兽7","洞窟4/6","联盟2/6","糖果10","破盾#34","方块5"],"role":"爆发特攻","note":"洞窟4主题(最高F371) · 神兽/精英7场 · 联盟2区"},
          {"id":484,"name":"帕路奇亚","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":64.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"水 / 龙","flavor":"涩(特攻)","bossCnt":5,"caveCnt":2,"leagueCnt":0,"candyCnt":8,"shieldRank":31,"blocCnt":4,"modes":["神兽5","洞窟2/6","糖果8","破盾#31","方块4"],"role":"爆发特攻","note":"洞窟2主题(最高F357) · 神兽/精英5场 · 破盾18人主力(#31)"},
          {"id":647,"name":"凯路迪欧","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":53,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"水 / 格斗","flavor":"涩(特攻)","bossCnt":9,"caveCnt":1,"leagueCnt":0,"candyCnt":3,"shieldRank":null,"blocCnt":6,"modes":["神兽9","洞窟1/6","糖果3","方块6"],"role":"特攻手","note":"洞窟1主题 · 神兽/精英9场 · 方块6首领"},
          {"id":721,"name":"波尔凯尼恩","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.8,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"火 / 水","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":4,"modes":["神兽2","糖果2","方块4"],"role":"特攻手","note":"方块4首领 · 特攻手·BST 600 · 火 / 水双系灵活吃石"},
          {"id":245,"name":"水君","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.1,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"水","flavor":"涩(特攻)","bossCnt":0,"caveCnt":1,"leagueCnt":0,"candyCnt":3,"shieldRank":null,"blocCnt":0,"modes":["洞窟1/6","糖果3"],"role":"双防铁壁","note":"洞窟1主题 · 双防铁壁·BST 580"},
          {"id":490,"name":"玛纳霏","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":28.6,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"水","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["种族600"],"role":"特攻手","note":"特攻手·BST 600"},
          {"id":489,"name":"霏欧纳","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":18.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"水","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族480"],"role":"特攻手","note":"特攻手·BST 480"}
        ]
      },
      {
        typeId: "electric",
        id: 644,
        name: "捷克罗姆",
        alt: "闪电鸟 / 阿尔宙斯（电） / 雷电云（灵兽形态） / 雷公 / 雷电云",
        gems: "龙 / 电",
        ug: 54.6,
        boss: 75.7,
        elite: 75.7,
        tower: 70.2,
        candy: 70.2,
        avg: 71.4,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 捷克罗姆（传说宝石 1000碎片/颗，综合 71.4）；出场：神兽/精英13场 / 地下2主题 / 联盟0区 / 糖果5系 / 方块2场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 捷克罗姆（传说宝石 1000碎片/颗，综合 71.4）；出场：神兽/精英13场 / 地下2主题 / 联盟0区 / 糖果5系 / 方块2场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":644,"name":"捷克罗姆","batch":1,"tier":"T0","tierLabel":"T0 核心","score":71.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 电","flavor":"辣(物攻)","bossCnt":13,"caveCnt":2,"leagueCnt":0,"candyCnt":5,"shieldRank":33,"blocCnt":2,"modes":["神兽13","洞窟2/6","糖果5","方块2"],"role":"爆发物攻","note":"洞窟2主题(最高F363) · 神兽/精英13场"},
          {"id":145,"name":"闪电鸟","batch":1,"tier":"T0","tierLabel":"T0 核心","score":43.7,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"电 / 飞行","flavor":"涩(特攻)","bossCnt":4,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":2,"modes":["神兽4","糖果2","方块2"],"role":"特攻手","note":"特攻手·BST 580 · 电 / 飞行双系灵活吃石"},
          {"id":49304,"name":"阿尔宙斯（电）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":39,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"isPlate":true,"gems":"电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族720"],"role":"重装特攻","note":"阿尔宙斯石板切换·可消耗本系至尊宝石 · 重装特攻·BST 720"},
          {"id":64201,"name":"雷电云（灵兽形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":36.3,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"电 / 飞行","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":48,"blocCnt":2,"modes":["神兽3","方块2"],"role":"爆发特攻","note":"爆发特攻·BST 580 · 电 / 飞行双系灵活吃石"},
          {"id":243,"name":"雷公","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":31.8,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"电","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["方块2"],"role":"高速特攻","note":"高速特攻·BST 580"},
          {"id":642,"name":"雷电云","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.7,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"电 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["方块2"],"role":"高速特攻","note":"高速特攻·BST 580 · 电 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "grass",
        id: 251,
        name: "时拉比",
        alt: "阿尔宙斯（草） / 谢米（天空形态） / 谢米 / 毕力吉翁",
        gems: "超能力 / 草",
        ug: 18.3,
        boss: 27.5,
        elite: 27.5,
        tower: 40.3,
        candy: 40.3,
        avg: 32.9,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 时拉比（传说宝石 1000碎片/颗，综合 32.9）；出场：神兽/精英1场 / 地下0主题 / 联盟0区 / 糖果2系 / 方块0场；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 时拉比（传说宝石 1000碎片/颗，综合 32.9）；出场：神兽/精英1场 / 地下0主题 / 联盟0区 / 糖果2系 / 方块0场；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":49303,"name":"阿尔宙斯（草）","batch":1,"tier":"T0","tierLabel":"T0 核心","score":34.7,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"isPlate":true,"gems":"草","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族720"],"role":"重装特攻","note":"阿尔宙斯石板切换·可消耗本系至尊宝石 · 重装特攻·BST 720"},
          {"id":251,"name":"时拉比","batch":1,"tier":"T0","tierLabel":"T0 核心","score":32.9,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力 / 草","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["糖果2"],"role":"双刀输出","note":"双刀输出·BST 600 · 超能力 / 草双系灵活吃石"},
          {"id":49201,"name":"谢米（天空形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":30.6,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"草 / 飞行","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["方块3"],"role":"高速特攻","note":"方块3首领 · 高速特攻·BST 600 · 草 / 飞行双系灵活吃石"},
          {"id":492,"name":"谢米","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":28.2,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"草","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["糖果2"],"role":"特攻手","note":"特攻手·BST 600"},
          {"id":640,"name":"毕力吉翁","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"草 / 格斗","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族580"],"role":"双刀输出","note":"双刀输出·BST 580 · 草 / 格斗双系灵活吃石"}
        ]
      },
      {
        typeId: "ice",
        id: 64602,
        name: "焰白酋雷姆",
        alt: "暗黑酋雷姆 / 酋雷姆 / 阿尔宙斯（冰） / 急冻鸟 / 雷吉艾斯",
        gems: "龙 / 冰",
        ug: 71.7,
        boss: 94.2,
        elite: 94.2,
        tower: 82.6,
        candy: 82.6,
        avg: 89.6,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 焰白酋雷姆（传说宝石 1000碎片/颗，综合 89.6）；出场：神兽/精英29场 / 地下3主题 / 联盟2区 / 糖果8系 / 方块2场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 焰白酋雷姆（传说宝石 1000碎片/颗，综合 89.6）；出场：神兽/精英29场 / 地下3主题 / 联盟2区 / 糖果8系 / 方块2场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":64602,"name":"焰白酋雷姆","batch":1,"tier":"T0","tierLabel":"T0 核心","score":89.6,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 冰","flavor":"涩(特攻)","bossCnt":29,"caveCnt":3,"leagueCnt":2,"candyCnt":8,"shieldRank":10,"blocCnt":2,"modes":["神兽29","洞窟3/6","联盟2/6","糖果8","破盾#10","方块2"],"role":"重装特攻","note":"洞窟3主题(最高F372) · 神兽/精英29场 · 联盟2区"},
          {"id":64601,"name":"暗黑酋雷姆","batch":1,"tier":"T0","tierLabel":"T0 核心","score":83.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 冰","flavor":"辣(物攻)","bossCnt":26,"caveCnt":1,"leagueCnt":1,"candyCnt":10,"shieldRank":9,"blocCnt":4,"modes":["神兽26","洞窟1/6","联盟1/6","糖果10","破盾#9","方块4"],"role":"重装物攻","note":"洞窟1主题 · 神兽/精英26场 · 破盾18人主力(#9)"},
          {"id":646,"name":"酋雷姆","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":40.6,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 冰","flavor":"涩(特攻)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽6"],"role":"双刀输出","note":"神兽/精英6场 · 双刀输出·BST 660 · 龙 / 冰双系灵活吃石"},
          {"id":49305,"name":"阿尔宙斯（冰）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37.9,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"isPlate":true,"gems":"冰","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族720"],"role":"重装特攻","note":"阿尔宙斯石板切换·可消耗本系至尊宝石 · 重装特攻·BST 720"},
          {"id":144,"name":"急冻鸟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"冰 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["种族580"],"role":"双刀输出","note":"双刀输出·BST 580 · 冰 / 飞行双系灵活吃石"},
          {"id":378,"name":"雷吉艾斯","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"冰","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族580"],"role":"特攻手","note":"特攻手·BST 580"}
        ]
      },
      {
        typeId: "fighting",
        id: 647,
        name: "凯路迪欧",
        alt: "超级超梦X / 代拉基翁 / 美洛耶塔（舞步形态） / 勾帕路翁 / 毕力吉翁",
        gems: "水 / 格斗",
        ug: 30.9,
        boss: 46.2,
        elite: 46.2,
        tower: 54.7,
        candy: 54.7,
        avg: 53,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 凯路迪欧（传说宝石 1000碎片/颗，综合 53）；出场：神兽/精英9场 / 地下1主题 / 联盟0区 / 糖果3系 / 方块6场；同系至尊 Mega：超级超梦X（需至尊宝石，不抢传说宝石）；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 凯路迪欧（传说宝石 1000碎片/颗，综合 53）；出场：神兽/精英9场 / 地下1主题 / 联盟0区 / 糖果3系 / 方块6场；同系至尊 Mega：超级超梦X（需至尊宝石，不抢传说宝石）；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":71501,"name":"超级超梦X","batch":1,"tier":"T0","tierLabel":"T0 核心","score":85.5,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"超能力 / 格斗","flavor":"辣(物攻)","bossCnt":14,"caveCnt":5,"leagueCnt":0,"candyCnt":8,"shieldRank":2,"blocCnt":3,"modes":["神兽14","洞窟5/6","糖果8","破盾#2","方块3"],"role":"高速物攻","note":"至尊宝石(晶洞/团本专属) · 洞窟5主题(最高F365) · 神兽/精英14场"},
          {"id":647,"name":"凯路迪欧","batch":1,"tier":"T0","tierLabel":"T0 核心","score":53,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"水 / 格斗","flavor":"涩(特攻)","bossCnt":9,"caveCnt":1,"leagueCnt":0,"candyCnt":3,"shieldRank":null,"blocCnt":6,"modes":["神兽9","洞窟1/6","糖果3","方块6"],"role":"特攻手","note":"洞窟1主题 · 神兽/精英9场 · 方块6首领"},
          {"id":639,"name":"代拉基翁","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":45.1,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"岩石 / 格斗","flavor":"辣(物攻)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["神兽6","方块3"],"role":"物攻手","note":"神兽/精英6场 · 方块3首领"},
          {"id":64801,"name":"美洛耶塔（舞步形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":34.6,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"一般 / 格斗","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽3","方块3"],"role":"高速物攻","note":"方块3首领 · 高速物攻·BST 600 · 一般 / 格斗双系灵活吃石"},
          {"id":638,"name":"勾帕路翁","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":30.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"钢 / 格斗","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["种族580"],"role":"物攻手","note":"物攻手·BST 580 · 钢 / 格斗双系灵活吃石"},
          {"id":640,"name":"毕力吉翁","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"草 / 格斗","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族580"],"role":"双刀输出","note":"双刀输出·BST 580 · 草 / 格斗双系灵活吃石"}
        ]
      },
      {
        typeId: "poison",
        id: 49307,
        name: "阿尔宙斯（毒）",
        alt: "",
        gems: "毒",
        ug: 30.4,
        boss: 22,
        elite: 22,
        tower: 40.2,
        candy: 40.2,
        avg: 36.7,
        days15: null,
        gemCost15: null,
        reason: "v0.6.422 首选 阿尔宙斯（毒）（至尊宝石，柜台不售，综合 36.7）；出场：神兽/精英0场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块0场。",
        note: "v0.6.422 首选 阿尔宙斯（毒）（至尊宝石，柜台不售，综合 36.7）；出场：神兽/精英0场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块0场。",
        candidates: [
          {"id":49307,"name":"阿尔宙斯（毒）","batch":1,"tier":"T0","tierLabel":"T0 核心","score":36.7,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"isPlate":true,"gems":"毒","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族720"],"role":"重装特攻","note":"阿尔宙斯石板切换·可消耗本系至尊宝石 · 重装特攻·BST 720"}
        ]
      },
      {
        typeId: "ground",
        id: 383,
        name: "固拉多",
        alt: "原始固拉多 / 土地云（灵兽形态） / 土地云 / 阿尔宙斯（地面） / 基格尔德",
        gems: "地面",
        ug: 39.1,
        boss: 41.4,
        elite: 41.4,
        tower: 77.7,
        candy: 77.7,
        avg: 59.1,
        days15: 42,
        gemCost15: 15000,
        reason: "v0.6.292 首选 固拉多（传说宝石 1000碎片/颗，综合 59.1）；出场：神兽/精英5场 / 地下0主题 / 联盟0区 / 糖果5系 / 方块4场；同系至尊 Mega：原始固拉多（需至尊宝石，不抢传说宝石）；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 固拉多（传说宝石 1000碎片/颗，综合 59.1）；出场：神兽/精英5场 / 地下0主题 / 联盟0区 / 糖果5系 / 方块4场；同系至尊 Mega：原始固拉多（需至尊宝石，不抢传说宝石）；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":73831,"name":"原始固拉多","batch":1,"tier":"T0","tierLabel":"T0 核心","score":96.6,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"地面 / 火","flavor":"辣(物攻)","bossCnt":16,"caveCnt":6,"leagueCnt":1,"candyCnt":10,"shieldRank":6,"blocCnt":4,"modes":["神兽16","洞窟6/6","联盟1/6","糖果10","破盾#6","方块4"],"role":"双刀输出","note":"至尊宝石(晶洞/团本专属) · 洞窟6主题(最高F371) · 神兽/精英16场"},
          {"id":383,"name":"固拉多","batch":1,"tier":"T0","tierLabel":"T0 核心","score":59.1,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"地面","flavor":"辣(物攻)","bossCnt":5,"caveCnt":0,"leagueCnt":0,"candyCnt":5,"shieldRank":35,"blocCnt":4,"modes":["神兽5","糖果5","破盾#35","方块4"],"role":"爆发物攻","note":"神兽/精英5场 · 破盾18人主力(#35) · 方块4首领"},
          {"id":64501,"name":"土地云（灵兽形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":47.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"地面 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":3,"shieldRank":47,"blocCnt":5,"modes":["洞窟1/6","糖果3","方块5"],"role":"爆发物攻","note":"洞窟1主题 · 方块5首领"},
          {"id":645,"name":"土地云","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":36.8,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"地面 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":2,"modes":["糖果2","方块2"],"role":"双刀输出","note":"双刀输出·BST 600 · 地面 / 飞行双系灵活吃石"},
          {"id":49308,"name":"阿尔宙斯（地面）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":36.2,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"isPlate":true,"gems":"地面","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族720"],"role":"重装特攻","note":"阿尔宙斯石板切换·可消耗本系至尊宝石 · 重装特攻·BST 720"},
          {"id":718,"name":"基格尔德","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 地面","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["种族600"],"role":"物攻手","note":"物攻手·BST 600 · 龙 / 地面双系灵活吃石"}
        ]
      },
      {
        typeId: "flying",
        id: 250,
        name: "凤王",
        alt: "超级烈空坐 / 伊裴尔塔尔 / 烈空坐 / 土地云（灵兽形态） / 洛奇亚",
        gems: "火 / 飞行",
        ug: 84.1,
        boss: 92.9,
        elite: 92.9,
        tower: 97.7,
        candy: 97.7,
        avg: 92.9,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 凤王（传说宝石 1000碎片/颗，综合 92.9）；出场：神兽/精英33场 / 地下3主题 / 联盟1区 / 糖果9系 / 方块4场；同系至尊 Mega：超级烈空坐（需至尊宝石，不抢传说宝石）；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 凤王（传说宝石 1000碎片/颗，综合 92.9）；出场：神兽/精英33场 / 地下3主题 / 联盟1区 / 糖果9系 / 方块4场；同系至尊 Mega：超级烈空坐（需至尊宝石，不抢传说宝石）；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":250,"name":"凤王","batch":1,"tier":"T0","tierLabel":"T0 核心","score":92.9,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"火 / 飞行","flavor":"辣(物攻)","bossCnt":33,"caveCnt":3,"leagueCnt":1,"candyCnt":9,"shieldRank":80,"blocCnt":4,"modes":["神兽33","洞窟3/6","联盟1/6","糖果9","方块4"],"role":"物攻手","note":"洞窟3主题(最高F370) · 神兽/精英33场 · 方块4首领"},
          {"id":73841,"name":"超级烈空坐","batch":1,"tier":"T0","tierLabel":"T0 核心","score":77.2,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 飞行","flavor":"涩(特攻)","bossCnt":10,"caveCnt":5,"leagueCnt":0,"candyCnt":5,"shieldRank":4,"blocCnt":0,"modes":["神兽10","洞窟5/6","糖果5","破盾#4"],"role":"双刀输出","note":"至尊宝石(晶洞/团本专属) · 洞窟5主题(最高F365) · 神兽/精英10场"},
          {"id":717,"name":"伊裴尔塔尔","batch":1,"tier":"T0","tierLabel":"T0 核心","score":76.7,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"恶 / 飞行","flavor":"辣(物攻)","bossCnt":11,"caveCnt":2,"leagueCnt":2,"candyCnt":8,"shieldRank":79,"blocCnt":5,"modes":["神兽11","洞窟2/6","联盟2/6","糖果8","方块5"],"role":"物攻手","note":"洞窟2主题(最高F350) · 神兽/精英11场 · 联盟2区"},
          {"id":384,"name":"烈空坐","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":50.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 飞行","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":4,"shieldRank":29,"blocCnt":1,"modes":["神兽2","糖果4","破盾#29"],"role":"双刀输出","note":"破盾18人主力(#29) · 双刀输出·BST 680 · 龙 / 飞行双系灵活吃石"},
          {"id":64501,"name":"土地云（灵兽形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":47.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"地面 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":3,"shieldRank":47,"blocCnt":5,"modes":["洞窟1/6","糖果3","方块5"],"role":"爆发物攻","note":"洞窟1主题 · 方块5首领"},
          {"id":249,"name":"洛奇亚","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":46.1,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力 / 飞行","flavor":"涩(特攻)","bossCnt":2,"caveCnt":1,"leagueCnt":0,"candyCnt":4,"shieldRank":null,"blocCnt":0,"modes":["神兽2","洞窟1/6","糖果4"],"role":"双刀输出","note":"洞窟1主题 · 双刀输出·BST 680 · 超能力 / 飞行双系灵活吃石"},
          {"id":145,"name":"闪电鸟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.7,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"电 / 飞行","flavor":"涩(特攻)","bossCnt":4,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":2,"modes":["神兽4","糖果2","方块2"],"role":"特攻手","note":"特攻手·BST 580 · 电 / 飞行双系灵活吃石"},
          {"id":146,"name":"火焰鸟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":41.7,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"火 / 飞行","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":4,"shieldRank":null,"blocCnt":1,"modes":["神兽2","糖果4"],"role":"特攻手","note":"特攻手·BST 580 · 火 / 飞行双系灵活吃石"},
          {"id":645,"name":"土地云","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":36.8,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"地面 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":2,"modes":["糖果2","方块2"],"role":"双刀输出","note":"双刀输出·BST 600 · 地面 / 飞行双系灵活吃石"},
          {"id":64201,"name":"雷电云（灵兽形态）","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":36.3,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"电 / 飞行","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":48,"blocCnt":2,"modes":["神兽3","方块2"],"role":"爆发特攻","note":"爆发特攻·BST 580 · 电 / 飞行双系灵活吃石"},
          {"id":144,"name":"急冻鸟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"冰 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["种族580"],"role":"双刀输出","note":"双刀输出·BST 580 · 冰 / 飞行双系灵活吃石"},
          {"id":642,"name":"雷电云","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.7,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"电 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["方块2"],"role":"高速特攻","note":"高速特攻·BST 580 · 电 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "psychic",
        id: 72001,
        name: "解放胡帕",
        alt: "超级超梦X / 超级超梦Y / 比克提尼 / 洛奇亚 / 超梦",
        gems: "超能力 / 恶",
        ug: 16,
        boss: 41.1,
        elite: 41.1,
        tower: 37.4,
        candy: 37.4,
        avg: 47.2,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 解放胡帕（传说宝石 1000碎片/颗，综合 47.2）；出场：神兽/精英5场 / 地下0主题 / 联盟0区 / 糖果1系 / 方块5场；同系至尊 Mega：超级超梦X、超级超梦Y、超级拉帝欧斯、超级拉帝亚斯（需至尊宝石，不抢传说宝石）；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 解放胡帕（传说宝石 1000碎片/颗，综合 47.2）；出场：神兽/精英5场 / 地下0主题 / 联盟0区 / 糖果1系 / 方块5场；同系至尊 Mega：超级超梦X、超级超梦Y、超级拉帝欧斯、超级拉帝亚斯（需至尊宝石，不抢传说宝石）；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":71501,"name":"超级超梦X","batch":1,"tier":"T0","tierLabel":"T0 核心","score":85.5,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"超能力 / 格斗","flavor":"辣(物攻)","bossCnt":14,"caveCnt":5,"leagueCnt":0,"candyCnt":8,"shieldRank":2,"blocCnt":3,"modes":["神兽14","洞窟5/6","糖果8","破盾#2","方块3"],"role":"高速物攻","note":"至尊宝石(晶洞/团本专属) · 洞窟5主题(最高F365) · 神兽/精英14场"},
          {"id":71502,"name":"超级超梦Y","batch":1,"tier":"T0","tierLabel":"T0 核心","score":57.9,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"超能力","flavor":"涩(特攻)","bossCnt":4,"caveCnt":2,"leagueCnt":0,"candyCnt":0,"shieldRank":1,"blocCnt":4,"modes":["神兽4","洞窟2/6","破盾#1","方块4"],"role":"高速特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟2主题(最高F353) · 破盾18人主力(#1)"},
          {"id":72001,"name":"解放胡帕","batch":1,"tier":"T0","tierLabel":"T0 核心","score":47.2,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力 / 恶","flavor":"涩(特攻)","bossCnt":5,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":12,"blocCnt":5,"modes":["神兽5","破盾#12","方块5"],"role":"爆发特攻","note":"神兽/精英5场 · 破盾18人主力(#12) · 方块5首领"},
          {"id":494,"name":"比克提尼","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":46.9,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力 / 火","flavor":"辣(物攻)","bossCnt":4,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":1,"modes":["神兽4","洞窟1/6","糖果2"],"role":"物攻手","note":"洞窟1主题 · 物攻手·BST 600 · 超能力 / 火双系灵活吃石"},
          {"id":249,"name":"洛奇亚","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":46.1,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力 / 飞行","flavor":"涩(特攻)","bossCnt":2,"caveCnt":1,"leagueCnt":0,"candyCnt":4,"shieldRank":null,"blocCnt":0,"modes":["神兽2","洞窟1/6","糖果4"],"role":"双刀输出","note":"洞窟1主题 · 双刀输出·BST 680 · 超能力 / 飞行双系灵活吃石"},
          {"id":150,"name":"超梦","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":45.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":28,"blocCnt":5,"modes":["破盾#28","方块5"],"role":"高速特攻","note":"破盾18人主力(#28) · 方块5首领"},
          {"id":73811,"name":"超级拉帝欧斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":44.8,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 超能力","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":20,"blocCnt":0,"modes":["神兽3","洞窟1/6","破盾#20"],"role":"高速特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题"},
          {"id":385,"name":"基拉祈","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":44.6,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"钢 / 超能力","flavor":"涩(特攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":3,"shieldRank":null,"blocCnt":0,"modes":["神兽7","糖果3"],"role":"特攻手","note":"神兽/精英7场 · 特攻手·BST 600 · 钢 / 超能力双系灵活吃石"},
          {"id":73801,"name":"超级拉帝亚斯","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":43.8,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":51,"blocCnt":0,"modes":["洞窟1/6"],"role":"双防铁壁","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题"},
          {"id":381,"name":"拉帝欧斯","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":36.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":4,"modes":["方块4"],"role":"高速特攻","note":"方块4首领 · 高速特攻·BST 600 · 龙 / 超能力双系灵活吃石"},
          {"id":720,"name":"胡帕","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":36.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力 / 幽灵","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":38,"blocCnt":4,"modes":["神兽3","方块4"],"role":"爆发特攻","note":"方块4首领 · 爆发特攻·BST 600 · 超能力 / 幽灵双系灵活吃石"},
          {"id":251,"name":"时拉比","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.9,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力 / 草","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["糖果2"],"role":"双刀输出","note":"双刀输出·BST 600 · 超能力 / 草双系灵活吃石"}
        ]
      },
      {
        typeId: "bug",
        id: 649,
        name: "盖诺赛克特",
        alt: "阿尔宙斯（虫）",
        gems: "虫 / 钢",
        ug: 20.2,
        boss: 34.5,
        elite: 34.5,
        tower: 34.6,
        candy: 34.6,
        avg: 36.1,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 盖诺赛克特（传说宝石 1000碎片/颗，综合 36.1）；出场：神兽/精英3场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块1场。",
        note: "v0.6.292 首选 盖诺赛克特（传说宝石 1000碎片/颗，综合 36.1）；出场：神兽/精英3场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块1场。",
        candidates: [
          {"id":49311,"name":"阿尔宙斯（虫）","batch":1,"tier":"T0","tierLabel":"T0 核心","score":37.7,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"isPlate":true,"gems":"虫","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族720"],"role":"重装特攻","note":"阿尔宙斯石板切换·可消耗本系至尊宝石 · 重装特攻·BST 720"},
          {"id":649,"name":"盖诺赛克特","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":36.1,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"虫 / 钢","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽3"],"role":"双刀输出","note":"双刀输出·BST 600 · 虫 / 钢双系灵活吃石"}
        ]
      },
      {
        typeId: "rock",
        id: 639,
        name: "代拉基翁",
        alt: "超级蒂安希 / 阿尔宙斯（岩石） / 蒂安希 / 雷吉洛克",
        gems: "岩石 / 格斗",
        ug: 24.5,
        boss: 42.9,
        elite: 42.9,
        tower: 41.3,
        candy: 41.3,
        avg: 45.1,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 代拉基翁（传说宝石 1000碎片/颗，综合 45.1）；出场：神兽/精英6场 / 地下0主题 / 联盟0区 / 糖果1系 / 方块3场；同系至尊 Mega：超级蒂安希（需至尊宝石，不抢传说宝石）；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 代拉基翁（传说宝石 1000碎片/颗，综合 45.1）；出场：神兽/精英6场 / 地下0主题 / 联盟0区 / 糖果1系 / 方块3场；同系至尊 Mega：超级蒂安希（需至尊宝石，不抢传说宝石）；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":77191,"name":"超级蒂安希","batch":1,"tier":"T0","tierLabel":"T0 核心","score":56.1,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"岩石 / 妖精","flavor":"涩(特攻)","bossCnt":8,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":21,"blocCnt":0,"modes":["神兽8","洞窟1/6","破盾#21"],"role":"高速特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题 · 神兽/精英8场"},
          {"id":639,"name":"代拉基翁","batch":1,"tier":"T0","tierLabel":"T0 核心","score":45.1,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"岩石 / 格斗","flavor":"辣(物攻)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["神兽6","方块3"],"role":"物攻手","note":"神兽/精英6场 · 方块3首领"},
          {"id":49312,"name":"阿尔宙斯（岩石）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":39.2,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"isPlate":true,"gems":"岩石","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族720"],"role":"重装特攻","note":"阿尔宙斯石板切换·可消耗本系至尊宝石 · 重装特攻·BST 720"},
          {"id":719,"name":"蒂安希","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":36.7,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"岩石 / 妖精","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族600"],"role":"双防铁壁","note":"双防铁壁·BST 600 · 岩石 / 妖精双系灵活吃石"},
          {"id":377,"name":"雷吉洛克","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.3,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"岩石","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族580"],"role":"物攻手","note":"物攻手·BST 580"}
        ]
      },
      {
        typeId: "ghost",
        id: 48701,
        name: "骑拉帝纳（起源形态）",
        alt: "骑拉帝纳 / 阿尔宙斯（幽灵） / 胡帕",
        gems: "幽灵 / 龙",
        ug: 34.8,
        boss: 31.1,
        elite: 31.1,
        tower: 54.1,
        candy: 54.1,
        avg: 44.9,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 骑拉帝纳（起源形态）（传说宝石 1000碎片/颗，综合 44.9）；出场：神兽/精英1场 / 地下1主题 / 联盟0区 / 糖果2系 / 方块2场；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 骑拉帝纳（起源形态）（传说宝石 1000碎片/颗，综合 44.9）；出场：神兽/精英1场 / 地下1主题 / 联盟0区 / 糖果2系 / 方块2场；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":48701,"name":"骑拉帝纳（起源形态）","batch":1,"tier":"T0","tierLabel":"T0 核心","score":44.9,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"幽灵 / 龙","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":2,"modes":["洞窟1/6","糖果2","方块2"],"role":"双刀输出","note":"洞窟1主题 · 双刀输出·BST 680 · 幽灵 / 龙双系灵活吃石"},
          {"id":487,"name":"骑拉帝纳","batch":1,"tier":"T0","tierLabel":"T0 核心","score":44,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"幽灵 / 龙","flavor":"涩(特攻)","bossCnt":0,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["洞窟1/6"],"role":"双刀输出","note":"洞窟1主题 · 双刀输出·BST 680 · 幽灵 / 龙双系灵活吃石"},
          {"id":49313,"name":"阿尔宙斯（幽灵）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37.9,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"isPlate":true,"gems":"幽灵","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族720"],"role":"重装特攻","note":"阿尔宙斯石板切换·可消耗本系至尊宝石 · 重装特攻·BST 720"},
          {"id":720,"name":"胡帕","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":36.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力 / 幽灵","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":38,"blocCnt":4,"modes":["神兽3","方块4"],"role":"爆发特攻","note":"方块4首领 · 爆发特攻·BST 600 · 超能力 / 幽灵双系灵活吃石"}
        ]
      },
      {
        typeId: "dragon",
        id: 483,
        name: "帝牙卢卡",
        alt: "焰白酋雷姆 / 莱希拉姆 / 暗黑酋雷姆 / 超级烈空坐 / 捷克罗姆",
        gems: "钢 / 龙",
        ug: 85.2,
        boss: 71,
        elite: 71,
        tower: 99.8,
        candy: 99.8,
        avg: 93,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 帝牙卢卡（传说宝石 1000碎片/颗，综合 93）；出场：神兽/精英16场 / 地下4主题 / 联盟4区 / 糖果12系 / 方块1场；同系至尊 Mega：超级烈空坐、超级拉帝欧斯、超级拉帝亚斯（需至尊宝石，不抢传说宝石）；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 帝牙卢卡（传说宝石 1000碎片/颗，综合 93）；出场：神兽/精英16场 / 地下4主题 / 联盟4区 / 糖果12系 / 方块1场；同系至尊 Mega：超级烈空坐、超级拉帝欧斯、超级拉帝亚斯（需至尊宝石，不抢传说宝石）；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":483,"name":"帝牙卢卡","batch":1,"tier":"T0","tierLabel":"T0 核心","score":93,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"钢 / 龙","flavor":"涩(特攻)","bossCnt":16,"caveCnt":4,"leagueCnt":4,"candyCnt":12,"shieldRank":30,"blocCnt":1,"modes":["神兽16","洞窟4/6","联盟4/6","糖果12","破盾#30"],"role":"爆发特攻","note":"洞窟4主题(最高F369) · 神兽/精英16场 · 联盟4区"},
          {"id":64602,"name":"焰白酋雷姆","batch":1,"tier":"T0","tierLabel":"T0 核心","score":89.6,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 冰","flavor":"涩(特攻)","bossCnt":29,"caveCnt":3,"leagueCnt":2,"candyCnt":8,"shieldRank":10,"blocCnt":2,"modes":["神兽29","洞窟3/6","联盟2/6","糖果8","破盾#10","方块2"],"role":"重装特攻","note":"洞窟3主题(最高F372) · 神兽/精英29场 · 联盟2区"},
          {"id":643,"name":"莱希拉姆","batch":1,"tier":"T0","tierLabel":"T0 核心","score":87.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 火","flavor":"涩(特攻)","bossCnt":15,"caveCnt":4,"leagueCnt":0,"candyCnt":8,"shieldRank":32,"blocCnt":2,"modes":["神兽15","洞窟4/6","糖果8","破盾#32","方块2"],"role":"爆发特攻","note":"洞窟4主题(最高F363) · 神兽/精英15场 · 破盾18人主力(#32)"},
          {"id":64601,"name":"暗黑酋雷姆","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":83.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 冰","flavor":"辣(物攻)","bossCnt":26,"caveCnt":1,"leagueCnt":1,"candyCnt":10,"shieldRank":9,"blocCnt":4,"modes":["神兽26","洞窟1/6","联盟1/6","糖果10","破盾#9","方块4"],"role":"重装物攻","note":"洞窟1主题 · 神兽/精英26场 · 破盾18人主力(#9)"},
          {"id":73841,"name":"超级烈空坐","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":77.2,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 飞行","flavor":"涩(特攻)","bossCnt":10,"caveCnt":5,"leagueCnt":0,"candyCnt":5,"shieldRank":4,"blocCnt":0,"modes":["神兽10","洞窟5/6","糖果5","破盾#4"],"role":"双刀输出","note":"至尊宝石(晶洞/团本专属) · 洞窟5主题(最高F365) · 神兽/精英10场"},
          {"id":644,"name":"捷克罗姆","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":71.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 电","flavor":"辣(物攻)","bossCnt":13,"caveCnt":2,"leagueCnt":0,"candyCnt":5,"shieldRank":33,"blocCnt":2,"modes":["神兽13","洞窟2/6","糖果5","方块2"],"role":"爆发物攻","note":"洞窟2主题(最高F363) · 神兽/精英13场"},
          {"id":484,"name":"帕路奇亚","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":64.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"水 / 龙","flavor":"涩(特攻)","bossCnt":5,"caveCnt":2,"leagueCnt":0,"candyCnt":8,"shieldRank":31,"blocCnt":4,"modes":["神兽5","洞窟2/6","糖果8","破盾#31","方块4"],"role":"爆发特攻","note":"洞窟2主题(最高F357) · 神兽/精英5场 · 破盾18人主力(#31)"},
          {"id":384,"name":"烈空坐","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":50.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"龙 / 飞行","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":4,"shieldRank":29,"blocCnt":1,"modes":["神兽2","糖果4","破盾#29"],"role":"双刀输出","note":"破盾18人主力(#29) · 双刀输出·BST 680 · 龙 / 飞行双系灵活吃石"},
          {"id":48701,"name":"骑拉帝纳（起源形态）","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":44.9,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"幽灵 / 龙","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":2,"modes":["洞窟1/6","糖果2","方块2"],"role":"双刀输出","note":"洞窟1主题 · 双刀输出·BST 680 · 幽灵 / 龙双系灵活吃石"},
          {"id":73811,"name":"超级拉帝欧斯","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":44.8,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 超能力","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":20,"blocCnt":0,"modes":["神兽3","洞窟1/6","破盾#20"],"role":"高速特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题"},
          {"id":487,"name":"骑拉帝纳","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":44,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"幽灵 / 龙","flavor":"涩(特攻)","bossCnt":0,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["洞窟1/6"],"role":"双刀输出","note":"洞窟1主题 · 双刀输出·BST 680 · 幽灵 / 龙双系灵活吃石"},
          {"id":73801,"name":"超级拉帝亚斯","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":43.8,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":51,"blocCnt":0,"modes":["洞窟1/6"],"role":"双防铁壁","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题"}
        ]
      },
      {
        typeId: "dark",
        id: 717,
        name: "伊裴尔塔尔",
        alt: "解放胡帕 / 阿尔宙斯（恶） / 达克莱伊",
        gems: "恶 / 飞行",
        ug: 56.7,
        boss: 61.3,
        elite: 61.3,
        tower: 98.2,
        candy: 98.2,
        avg: 76.7,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 伊裴尔塔尔（传说宝石 1000碎片/颗，综合 76.7）；出场：神兽/精英11场 / 地下2主题 / 联盟2区 / 糖果8系 / 方块5场；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 伊裴尔塔尔（传说宝石 1000碎片/颗，综合 76.7）；出场：神兽/精英11场 / 地下2主题 / 联盟2区 / 糖果8系 / 方块5场；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":717,"name":"伊裴尔塔尔","batch":1,"tier":"T0","tierLabel":"T0 核心","score":76.7,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"恶 / 飞行","flavor":"辣(物攻)","bossCnt":11,"caveCnt":2,"leagueCnt":2,"candyCnt":8,"shieldRank":79,"blocCnt":5,"modes":["神兽11","洞窟2/6","联盟2/6","糖果8","方块5"],"role":"物攻手","note":"洞窟2主题(最高F350) · 神兽/精英11场 · 联盟2区"},
          {"id":72001,"name":"解放胡帕","batch":1,"tier":"T0","tierLabel":"T0 核心","score":47.2,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"超能力 / 恶","flavor":"涩(特攻)","bossCnt":5,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":12,"blocCnt":5,"modes":["神兽5","破盾#12","方块5"],"role":"爆发特攻","note":"神兽/精英5场 · 破盾18人主力(#12) · 方块5首领"},
          {"id":49315,"name":"阿尔宙斯（恶）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37.3,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"isPlate":true,"gems":"恶","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族720"],"role":"重装特攻","note":"阿尔宙斯石板切换·可消耗本系至尊宝石 · 重装特攻·BST 720"},
          {"id":491,"name":"达克莱伊","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.1,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"恶","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":66,"blocCnt":0,"modes":["种族600"],"role":"高速特攻","note":"高速特攻·BST 600"}
        ]
      },
      {
        typeId: "steel",
        id: 483,
        name: "帝牙卢卡",
        alt: "席多蓝恩 / 基拉祈 / 盖诺赛克特 / 勾帕路翁 / 雷吉斯奇鲁",
        gems: "钢 / 龙",
        ug: 85.2,
        boss: 71,
        elite: 71,
        tower: 99.8,
        candy: 99.8,
        avg: 93,
        days15: 29,
        gemCost15: 15000,
        reason: "v0.6.292 首选 帝牙卢卡（传说宝石 1000碎片/颗，综合 93）；出场：神兽/精英16场 / 地下4主题 / 联盟4区 / 糖果12系 / 方块1场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 帝牙卢卡（传说宝石 1000碎片/颗，综合 93）；出场：神兽/精英16场 / 地下4主题 / 联盟4区 / 糖果12系 / 方块1场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":483,"name":"帝牙卢卡","batch":1,"tier":"T0","tierLabel":"T0 核心","score":93,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"钢 / 龙","flavor":"涩(特攻)","bossCnt":16,"caveCnt":4,"leagueCnt":4,"candyCnt":12,"shieldRank":30,"blocCnt":1,"modes":["神兽16","洞窟4/6","联盟4/6","糖果12","破盾#30"],"role":"爆发特攻","note":"洞窟4主题(最高F369) · 神兽/精英16场 · 联盟4区"},
          {"id":485,"name":"席多蓝恩","batch":1,"tier":"T0","tierLabel":"T0 核心","score":67.5,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"火 / 钢","flavor":"涩(特攻)","bossCnt":9,"caveCnt":3,"leagueCnt":0,"candyCnt":5,"shieldRank":null,"blocCnt":3,"modes":["神兽9","洞窟3/6","糖果5","方块3"],"role":"特攻手","note":"洞窟3主题(最高F363) · 神兽/精英9场 · 方块3首领"},
          {"id":385,"name":"基拉祈","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":44.6,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"钢 / 超能力","flavor":"涩(特攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":3,"shieldRank":null,"blocCnt":0,"modes":["神兽7","糖果3"],"role":"特攻手","note":"神兽/精英7场 · 特攻手·BST 600 · 钢 / 超能力双系灵活吃石"},
          {"id":649,"name":"盖诺赛克特","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":36.1,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"虫 / 钢","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽3"],"role":"双刀输出","note":"双刀输出·BST 600 · 虫 / 钢双系灵活吃石"},
          {"id":638,"name":"勾帕路翁","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":30.4,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"钢 / 格斗","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["种族580"],"role":"物攻手","note":"物攻手·BST 580 · 钢 / 格斗双系灵活吃石"},
          {"id":379,"name":"雷吉斯奇鲁","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.8,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"钢","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族580"],"role":"双刀输出","note":"双刀输出·BST 580"}
        ]
      },
      {
        typeId: "fairy",
        id: 716,
        name: "哲尔尼亚斯",
        alt: "超级蒂安希 / 阿尔宙斯（妖精） / 蒂安希",
        gems: "妖精",
        ug: 28.7,
        boss: 39.8,
        elite: 39.8,
        tower: 64.4,
        candy: 64.4,
        avg: 46.8,
        days15: 42,
        gemCost15: 15000,
        reason: "v0.6.292 首选 哲尔尼亚斯（传说宝石 1000碎片/颗，综合 46.8）；出场：神兽/精英3场 / 地下0主题 / 联盟1区 / 糖果3系 / 方块0场；同系至尊 Mega：超级蒂安希（需至尊宝石，不抢传说宝石）；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 哲尔尼亚斯（传说宝石 1000碎片/颗，综合 46.8）；出场：神兽/精英3场 / 地下0主题 / 联盟1区 / 糖果3系 / 方块0场；同系至尊 Mega：超级蒂安希（需至尊宝石，不抢传说宝石）；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":77191,"name":"超级蒂安希","batch":1,"tier":"T0","tierLabel":"T0 核心","score":56.1,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"岩石 / 妖精","flavor":"涩(特攻)","bossCnt":8,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":21,"blocCnt":0,"modes":["神兽8","洞窟1/6","破盾#21"],"role":"高速特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题 · 神兽/精英8场"},
          {"id":716,"name":"哲尔尼亚斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":46.8,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"妖精","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":1,"candyCnt":3,"shieldRank":78,"blocCnt":0,"modes":["神兽3","联盟1/6","糖果3"],"role":"双刀输出","note":"双刀输出·BST 680"},
          {"id":49317,"name":"阿尔宙斯（妖精）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":42.1,"rarity":4,"isSupreme":true,"rarityName":"至尊","isMega":false,"isLegend":true,"isPlate":true,"gems":"妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族720"],"role":"重装特攻","note":"阿尔宙斯石板切换·可消耗本系至尊宝石 · 重装特攻·BST 720"},
          {"id":719,"name":"蒂安希","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":36.7,"rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"gems":"岩石 / 妖精","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族600"],"role":"双防铁壁","note":"双防铁壁·BST 600 · 岩石 / 妖精双系灵活吃石"}
        ]
      }
    ],
    rare: [
      {
        typeId: "normal",
        id: 289,
        name: "请假王",
        alt: "勇士雄鹰 / 卡比兽 / 多边兽乙型 / 爆炸头水牛 / 火炎狮",
        gems: "一般",
        ug: 74.5,
        boss: 33.2,
        elite: 33.2,
        tower: 99.8,
        candy: 99.8,
        avg: 74.2,
        days15: 13.5,
        gemCost15: 5100,
        reason: "v0.6.292 首选 请假王（稀有宝石 340碎片/颗，综合 74.2）；出场：神兽/精英0场 / 地下5主题 / 联盟6区 / 糖果8系 / 方块0场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 请假王（稀有宝石 340碎片/颗，综合 74.2）；出场：神兽/精英0场 / 地下5主题 / 联盟6区 / 糖果8系 / 方块0场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":289,"name":"请假王","batch":1,"tier":"T0","tierLabel":"T0 核心","score":74.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":5,"leagueCnt":6,"candyCnt":8,"shieldRank":22,"blocCnt":0,"modes":["洞窟5/6","联盟6/6","糖果8","破盾#22"],"role":"重装物攻","note":"洞窟5主题(最高F328) · 联盟6区 · 破盾18人主力(#22)"},
          {"id":628,"name":"勇士雄鹰","batch":1,"tier":"T0","tierLabel":"T0 核心","score":49.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般 / 飞行","flavor":"辣(物攻)","bossCnt":2,"caveCnt":2,"leagueCnt":1,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["神兽2","洞窟2/6","联盟1/6"],"role":"物攻手","note":"洞窟2主题(最高F287) · 物攻手·BST 510 · 一般 / 飞行双系灵活吃石"},
          {"id":143,"name":"卡比兽","batch":1,"tier":"T0","tierLabel":"T0 核心","score":42.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":2,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["洞窟2/6","联盟1/6"],"role":"重装物攻","note":"洞窟2主题(最高F331) · 重装物攻·BST 540"},
          {"id":474,"name":"多边兽乙型","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":31.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":70,"blocCnt":1,"modes":["种族535"],"role":"爆发特攻","note":"爆发特攻·BST 535"},
          {"id":626,"name":"爆炸头水牛","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":30.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"物攻手","note":"物攻手·BST 490"},
          {"id":668,"name":"火炎狮","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":30.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 一般","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族507"],"role":"特攻手","note":"特攻手·BST 507 · 火 / 一般双系灵活吃石"},
          {"id":463,"name":"大舌舔","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":25.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族515"],"role":"物攻手","note":"物攻手·BST 515"},
          {"id":233,"name":"多边兽２型","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族515"],"role":"双刀输出","note":"双刀输出·BST 515"},
          {"id":137,"name":"多边兽","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":17.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族395"],"role":"双刀输出","note":"双刀输出·BST 395"},
          {"id":206,"name":"土龙弟弟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":16.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族415"],"role":"物攻手","note":"物攻手·BST 415"},
          {"id":531,"name":"差不多娃娃","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":15.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族445"],"role":"物攻手","note":"物攻手·BST 445"},
          {"id":351,"name":"飘浮泡泡","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":15.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族420"],"role":"双刀输出","note":"双刀输出·BST 420"}
        ]
      },
      {
        typeId: "fire",
        id: 637,
        name: "火神蛾",
        alt: "炎武王 / 火暴兽 / 鸭嘴炎兽 / 妖火红狐 / 喷火龙",
        gems: "虫 / 火",
        ug: 43.9,
        boss: 87.5,
        elite: 87.5,
        tower: 42.9,
        candy: 42.9,
        avg: 71.5,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 火神蛾（稀有宝石 340碎片/颗，综合 71.5）；出场：神兽/精英17场 / 地下2主题 / 联盟1区 / 糖果1系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 火神蛾（稀有宝石 340碎片/颗，综合 71.5）；出场：神兽/精英17场 / 地下2主题 / 联盟1区 / 糖果1系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":637,"name":"火神蛾","batch":1,"tier":"T0","tierLabel":"T0 核心","score":71.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"虫 / 火","flavor":"涩(特攻)","bossCnt":17,"caveCnt":2,"leagueCnt":1,"candyCnt":1,"shieldRank":69,"blocCnt":2,"modes":["神兽17","洞窟2/6","联盟1/6","方块2"],"role":"爆发特攻","note":"洞窟2主题(最高F322) · 神兽/精英17场"},
          {"id":500,"name":"炎武王","batch":1,"tier":"T0","tierLabel":"T0 核心","score":55.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 格斗","flavor":"辣(物攻)","bossCnt":7,"caveCnt":1,"leagueCnt":1,"candyCnt":3,"shieldRank":null,"blocCnt":3,"modes":["神兽7","洞窟1/6","联盟1/6","糖果3","方块3"],"role":"物攻手","note":"洞窟1主题 · 神兽/精英7场 · 方块3首领"},
          {"id":157,"name":"火暴兽","batch":1,"tier":"T0","tierLabel":"T0 核心","score":48,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火","flavor":"涩(特攻)","bossCnt":11,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":2,"modes":["神兽11","方块2"],"role":"特攻手","note":"神兽/精英11场 · 特攻手·BST 534"},
          {"id":467,"name":"鸭嘴炎兽","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":47.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火","flavor":"涩(特攻)","bossCnt":11,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽11","方块2"],"role":"特攻手","note":"神兽/精英11场 · 特攻手·BST 540"},
          {"id":655,"name":"妖火红狐","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":45.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 超能力","flavor":"涩(特攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽7","方块2"],"role":"特攻手","note":"神兽/精英7场 · 特攻手·BST 534 · 火 / 超能力双系灵活吃石"},
          {"id":6,"name":"喷火龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":41.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 飞行","flavor":"涩(特攻)","bossCnt":4,"caveCnt":0,"leagueCnt":1,"candyCnt":3,"shieldRank":null,"blocCnt":0,"modes":["神兽4","联盟1/6","糖果3"],"role":"特攻手","note":"特攻手·BST 534 · 火 / 飞行双系灵活吃石"},
          {"id":47901,"name":"洛托姆（加热形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":40,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 火","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽3","洞窟1/6"],"role":"特攻手","note":"洞窟1主题 · 特攻手·BST 520 · 电 / 火双系灵活吃石"},
          {"id":136,"name":"火伊布","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":39.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火","flavor":"辣(物攻)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽6"],"role":"物攻手","note":"神兽/精英6场 · 物攻手·BST 525"},
          {"id":257,"name":"火焰鸡","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":38.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 格斗","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["方块3"],"role":"双刀输出","note":"方块3首领 · 双刀输出·BST 530 · 火 / 格斗双系灵活吃石"},
          {"id":392,"name":"烈焰猴","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 格斗","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族534"],"role":"双刀输出","note":"双刀输出·BST 534 · 火 / 格斗双系灵活吃石"},
          {"id":668,"name":"火炎狮","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 一般","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族507"],"role":"特攻手","note":"特攻手·BST 507 · 火 / 一般双系灵活吃石"},
          {"id":229,"name":"黑鲁加","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":29.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"恶 / 火","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"特攻手","note":"特攻手·BST 500 · 恶 / 火双系灵活吃石"}
        ]
      },
      {
        typeId: "water",
        id: 130,
        name: "暴鲤龙",
        alt: "帝王拿波 / 巨沼怪 / 钢炮臂虾 / 洛托姆（清洗形态） / 拉普拉斯",
        gems: "水 / 飞行",
        ug: 44.6,
        boss: 29.2,
        elite: 29.2,
        tower: 62.4,
        candy: 62.4,
        avg: 51.2,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 暴鲤龙（稀有宝石 340碎片/颗，综合 51.2）；出场：神兽/精英0场 / 地下2主题 / 联盟2区 / 糖果2系 / 方块0场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 暴鲤龙（稀有宝石 340碎片/颗，综合 51.2）；出场：神兽/精英0场 / 地下2主题 / 联盟2区 / 糖果2系 / 方块0场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":130,"name":"暴鲤龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":51.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":2,"leagueCnt":2,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["洞窟2/6","联盟2/6","糖果2"],"role":"物攻手","note":"洞窟2主题(最高F316) · 联盟2区"},
          {"id":395,"name":"帝王拿波","batch":1,"tier":"T0","tierLabel":"T0 核心","score":48.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 钢","flavor":"涩(特攻)","bossCnt":4,"caveCnt":1,"leagueCnt":2,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["神兽4","洞窟1/6","联盟2/6"],"role":"特攻手","note":"洞窟1主题 · 联盟2区"},
          {"id":260,"name":"巨沼怪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":43.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 地面","flavor":"辣(物攻)","bossCnt":2,"caveCnt":2,"leagueCnt":0,"candyCnt":3,"shieldRank":null,"blocCnt":1,"modes":["神兽2","洞窟2/6","糖果3"],"role":"物攻手","note":"洞窟2主题(最高F304) · 物攻手·BST 535 · 水 / 地面双系灵活吃石"},
          {"id":693,"name":"钢炮臂虾","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":38.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水","flavor":"涩(特攻)","bossCnt":2,"caveCnt":1,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽2","洞窟1/6","联盟1/6","方块2"],"role":"特攻手","note":"洞窟1主题 · 特攻手·BST 500"},
          {"id":47902,"name":"洛托姆（清洗形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":38.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 水","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":1,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["神兽2","联盟1/6","糖果2"],"role":"特攻手","note":"特攻手·BST 520 · 电 / 水双系灵活吃石"},
          {"id":131,"name":"拉普拉斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 冰","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["神兽3","洞窟1/6","糖果2"],"role":"特攻手","note":"洞窟1主题 · 特攻手·BST 535 · 水 / 冰双系灵活吃石"},
          {"id":134,"name":"水伊布","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":36.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水","flavor":"涩(特攻)","bossCnt":2,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽2","洞窟1/6"],"role":"特攻手","note":"洞窟1主题 · 特攻手·BST 525"},
          {"id":689,"name":"龟足巨铠","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":34.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 水","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["联盟1/6"],"role":"物攻手","note":"物攻手·BST 500 · 岩石 / 水双系灵活吃石"},
          {"id":350,"name":"美纳斯","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":34.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["洞窟1/6"],"role":"特攻手","note":"洞窟1主题 · 特攻手·BST 540"},
          {"id":139,"name":"多刺菊石兽","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":33.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 水","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽2","联盟1/6"],"role":"特攻手","note":"特攻手·BST 495 · 岩石 / 水双系灵活吃石"},
          {"id":141,"name":"镰刀盔","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 水","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2","联盟1/6"],"role":"物攻手","note":"物攻手·BST 495 · 岩石 / 水双系灵活吃石"},
          {"id":565,"name":"肋骨海龟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 岩石","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["联盟1/6"],"role":"物攻手","note":"物攻手·BST 495 · 水 / 岩石双系灵活吃石"}
        ]
      },
      {
        typeId: "electric",
        id: 181,
        name: "电龙",
        alt: "洛托姆（加热形态） / 洛托姆（清洗形态） / 洛托姆（结冰形态） / 洛托姆（切割形态） / 麻麻鳗鱼王",
        gems: "电",
        ug: 19.5,
        boss: 38.3,
        elite: 38.3,
        tower: 43.9,
        candy: 43.9,
        avg: 42.8,
        days15: 13.5,
        gemCost15: 5100,
        reason: "v0.6.292 首选 电龙（稀有宝石 340碎片/颗，综合 42.8）；出场：神兽/精英3场 / 地下0主题 / 联盟1区 / 糖果1系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 电龙（稀有宝石 340碎片/颗，综合 42.8）；出场：神兽/精英3场 / 地下0主题 / 联盟1区 / 糖果1系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":181,"name":"电龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":42.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":1,"candyCnt":1,"shieldRank":null,"blocCnt":2,"modes":["神兽3","联盟1/6","方块2"],"role":"特攻手","note":"特攻手·BST 510"},
          {"id":47901,"name":"洛托姆（加热形态）","batch":1,"tier":"T0","tierLabel":"T0 核心","score":40,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 火","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽3","洞窟1/6"],"role":"特攻手","note":"洞窟1主题 · 特攻手·BST 520 · 电 / 火双系灵活吃石"},
          {"id":47902,"name":"洛托姆（清洗形态）","batch":1,"tier":"T0","tierLabel":"T0 核心","score":38.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 水","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":1,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["神兽2","联盟1/6","糖果2"],"role":"特攻手","note":"特攻手·BST 520 · 电 / 水双系灵活吃石"},
          {"id":47903,"name":"洛托姆（结冰形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 冰","flavor":"涩(特攻)","bossCnt":4,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽4","联盟1/6"],"role":"特攻手","note":"特攻手·BST 520 · 电 / 冰双系灵活吃石"},
          {"id":47905,"name":"洛托姆（切割形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 草","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["种族520"],"role":"特攻手","note":"特攻手·BST 520 · 电 / 草双系灵活吃石"},
          {"id":604,"name":"麻麻鳗鱼王","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族515"],"role":"特攻手","note":"特攻手·BST 515"},
          {"id":47904,"name":"洛托姆（旋转形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":31.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族520"],"role":"特攻手","note":"特攻手·BST 520 · 电 / 飞行双系灵活吃石"},
          {"id":135,"name":"雷伊布","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族525"],"role":"高速特攻","note":"高速特攻·BST 525"},
          {"id":466,"name":"电击魔兽","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族540"],"role":"物攻手","note":"物攻手·BST 540"},
          {"id":479,"name":"洛托姆","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":23.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 幽灵","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族440"],"role":"特攻手","note":"特攻手·BST 440 · 电 / 幽灵双系灵活吃石"},
          {"id":702,"name":"咚咚鼠","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族431"],"role":"特攻手","note":"特攻手·BST 431 · 电 / 妖精双系灵活吃石"},
          {"id":587,"name":"电飞鼠","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":18.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族428"],"role":"特攻手","note":"特攻手·BST 428 · 电 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "grass",
        id: 652,
        name: "布里卡隆",
        alt: "土台龟 / 妙蛙花 / 叶伊布 / 洛托姆（切割形态） / 坐骑山羊",
        gems: "草 / 格斗",
        ug: 19.6,
        boss: 36.4,
        elite: 36.4,
        tower: 39.9,
        candy: 39.9,
        avg: 43.7,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 布里卡隆（稀有宝石 340碎片/颗，综合 43.7）；出场：神兽/精英2场 / 地下0主题 / 联盟2区 / 糖果1系 / 方块3场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 布里卡隆（稀有宝石 340碎片/颗，综合 43.7）；出场：神兽/精英2场 / 地下0主题 / 联盟2区 / 糖果1系 / 方块3场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":652,"name":"布里卡隆","batch":1,"tier":"T0","tierLabel":"T0 核心","score":43.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草 / 格斗","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":2,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["神兽2","联盟2/6","方块3"],"role":"物攻手","note":"联盟2区 · 方块3首领"},
          {"id":389,"name":"土台龟","batch":1,"tier":"T0","tierLabel":"T0 核心","score":42.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草 / 地面","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":1,"candyCnt":2,"shieldRank":null,"blocCnt":3,"modes":["神兽3","联盟1/6","糖果2","方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 525 · 草 / 地面双系灵活吃石"},
          {"id":3,"name":"妙蛙花","batch":1,"tier":"T0","tierLabel":"T0 核心","score":36.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":1,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["联盟1/6"],"role":"特攻手","note":"特攻手·BST 525 · 草 / 毒双系灵活吃石"},
          {"id":470,"name":"叶伊布","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":33,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草","flavor":"辣(物攻)","bossCnt":4,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["神兽4"],"role":"物攻手","note":"物攻手·BST 525"},
          {"id":47905,"name":"洛托姆（切割形态）","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 草","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["种族520"],"role":"特攻手","note":"特攻手·BST 520 · 电 / 草双系灵活吃石"},
          {"id":673,"name":"坐骑山羊","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":29.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"特攻手","note":"特攻手·BST 531"},
          {"id":154,"name":"大竺葵","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":28.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"双刀输出","note":"双刀输出·BST 525"},
          {"id":254,"name":"蜥蜴王","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["方块2"],"role":"高速特攻","note":"高速特攻·BST 530"},
          {"id":556,"name":"沙铃仙人掌","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["方块2"],"role":"特攻手","note":"特攻手·BST 461"},
          {"id":346,"name":"摇篮百合","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 草","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族495"],"role":"特攻手","note":"特攻手·BST 495 · 岩石 / 草双系灵活吃石"},
          {"id":711,"name":"南瓜怪人","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":24.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"幽灵 / 草","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族494"],"role":"物攻手","note":"物攻手·BST 494 · 幽灵 / 草双系灵活吃石"},
          {"id":512,"name":"花椰猿","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族498"],"role":"特攻手","note":"特攻手·BST 498"}
        ]
      },
      {
        typeId: "ice",
        id: 471,
        name: "冰伊布",
        alt: "拉普拉斯 / 洛托姆（结冰形态） / 冰雪巨龙 / 冰岩怪 / 迷唇姐",
        gems: "冰",
        ug: 24.1,
        boss: 77.5,
        elite: 77.5,
        tower: 40.5,
        candy: 40.5,
        avg: 57.9,
        days15: 13.5,
        gemCost15: 5100,
        reason: "v0.6.292 首选 冰伊布（稀有宝石 340碎片/颗，综合 57.9）；出场：神兽/精英14场 / 地下1主题 / 联盟2区 / 糖果1系 / 方块1场；本系共收录 9 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 冰伊布（稀有宝石 340碎片/颗，综合 57.9）；出场：神兽/精英14场 / 地下1主题 / 联盟2区 / 糖果1系 / 方块1场；本系共收录 9 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":471,"name":"冰伊布","batch":1,"tier":"T0","tierLabel":"T0 核心","score":57.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"冰","flavor":"涩(特攻)","bossCnt":14,"caveCnt":1,"leagueCnt":2,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["神兽14","洞窟1/6","联盟2/6"],"role":"特攻手","note":"洞窟1主题 · 神兽/精英14场 · 联盟2区"},
          {"id":131,"name":"拉普拉斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":37.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 冰","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["神兽3","洞窟1/6","糖果2"],"role":"特攻手","note":"洞窟1主题 · 特攻手·BST 535 · 水 / 冰双系灵活吃石"},
          {"id":47903,"name":"洛托姆（结冰形态）","batch":1,"tier":"T0","tierLabel":"T0 核心","score":37.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 冰","flavor":"涩(特攻)","bossCnt":4,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽4","联盟1/6"],"role":"特攻手","note":"特攻手·BST 520 · 电 / 冰双系灵活吃石"},
          {"id":699,"name":"冰雪巨龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 冰","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"特攻手","note":"特攻手·BST 521 · 岩石 / 冰双系灵活吃石"},
          {"id":713,"name":"冰岩怪","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":29.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"冰","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2","联盟1/6"],"role":"物攻手","note":"物攻手·BST 514"},
          {"id":124,"name":"迷唇姐","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":25.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"冰 / 超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族455"],"role":"特攻手","note":"特攻手·BST 455 · 冰 / 超能力双系灵活吃石"},
          {"id":615,"name":"几何雪花","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":25.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"冰","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族515"],"role":"特攻手","note":"特攻手·BST 515"},
          {"id":91,"name":"刺甲贝","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":23.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 冰","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族525"],"role":"双刀输出","note":"双刀输出·BST 525 · 水 / 冰双系灵活吃石"},
          {"id":35103,"name":"飘浮泡泡（雪云的样子）","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":19.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"冰","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族420"],"role":"特攻手","note":"特攻手·BST 420"}
        ]
      },
      {
        typeId: "fighting",
        id: 500,
        name: "炎武王",
        alt: "赫拉克罗斯 / 路卡利欧 / 艾路雷朵 / 布里卡隆 / 火焰鸡",
        gems: "火 / 格斗",
        ug: 38.6,
        boss: 51.6,
        elite: 51.6,
        tower: 58.3,
        candy: 58.3,
        avg: 55.9,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 炎武王（稀有宝石 340碎片/颗，综合 55.9）；出场：神兽/精英7场 / 地下1主题 / 联盟1区 / 糖果3系 / 方块3场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 炎武王（稀有宝石 340碎片/颗，综合 55.9）；出场：神兽/精英7场 / 地下1主题 / 联盟1区 / 糖果3系 / 方块3场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":500,"name":"炎武王","batch":1,"tier":"T0","tierLabel":"T0 核心","score":55.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 格斗","flavor":"辣(物攻)","bossCnt":7,"caveCnt":1,"leagueCnt":1,"candyCnt":3,"shieldRank":null,"blocCnt":3,"modes":["神兽7","洞窟1/6","联盟1/6","糖果3","方块3"],"role":"物攻手","note":"洞窟1主题 · 神兽/精英7场 · 方块3首领"},
          {"id":214,"name":"赫拉克罗斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":53.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"虫 / 格斗","flavor":"辣(物攻)","bossCnt":11,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":4,"modes":["神兽11","方块4"],"role":"物攻手","note":"神兽/精英11场 · 方块4首领"},
          {"id":448,"name":"路卡利欧","batch":1,"tier":"T0","tierLabel":"T0 核心","score":49.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"格斗 / 钢","flavor":"涩(特攻)","bossCnt":7,"caveCnt":0,"leagueCnt":1,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["神兽7","联盟1/6","方块3"],"role":"双刀输出","note":"神兽/精英7场 · 方块3首领"},
          {"id":475,"name":"艾路雷朵","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":44.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"超能力 / 格斗","flavor":"辣(物攻)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽6","方块3"],"role":"物攻手","note":"神兽/精英6场 · 方块3首领"},
          {"id":652,"name":"布里卡隆","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草 / 格斗","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":2,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["神兽2","联盟2/6","方块3"],"role":"物攻手","note":"联盟2区 · 方块3首领"},
          {"id":257,"name":"火焰鸡","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":38.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 格斗","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["方块3"],"role":"双刀输出","note":"方块3首领 · 双刀输出·BST 530 · 火 / 格斗双系灵活吃石"},
          {"id":106,"name":"飞腿郎","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":36.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"格斗","flavor":"辣(物攻)","bossCnt":4,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽4","方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 455"},
          {"id":620,"name":"师父鼬","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":35.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"格斗","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽2","方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 510"},
          {"id":701,"name":"摔角鹰人","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"格斗 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族500"],"role":"高速物攻","note":"高速物攻·BST 500 · 格斗 / 飞行双系灵活吃石"},
          {"id":392,"name":"烈焰猴","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 格斗","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族534"],"role":"双刀输出","note":"双刀输出·BST 534 · 火 / 格斗双系灵活吃石"},
          {"id":107,"name":"快拳郎","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"格斗","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族455"],"role":"物攻手","note":"物攻手·BST 455"},
          {"id":237,"name":"战舞郎","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"格斗","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族455"],"role":"物攻手","note":"物攻手·BST 455"}
        ]
      },
      {
        typeId: "poison",
        id: 3,
        name: "妙蛙花",
        alt: "耿鬼",
        gems: "草 / 毒",
        ug: 17.4,
        boss: 35.2,
        elite: 35.2,
        tower: 37.8,
        candy: 37.8,
        avg: 36.3,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 妙蛙花（稀有宝石 340碎片/颗，综合 36.3）；出场：神兽/精英1场 / 地下0主题 / 联盟1区 / 糖果1系 / 方块0场。",
        note: "v0.6.292 首选 妙蛙花（稀有宝石 340碎片/颗，综合 36.3）；出场：神兽/精英1场 / 地下0主题 / 联盟1区 / 糖果1系 / 方块0场。",
        candidates: [
          {"id":3,"name":"妙蛙花","batch":1,"tier":"T0","tierLabel":"T0 核心","score":36.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":1,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["联盟1/6"],"role":"特攻手","note":"特攻手·BST 525 · 草 / 毒双系灵活吃石"},
          {"id":94,"name":"耿鬼","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":26.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"幽灵 / 毒","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"高速特攻","note":"高速特攻·BST 500 · 幽灵 / 毒双系灵活吃石"}
        ]
      },
      {
        typeId: "ground",
        id: 445,
        name: "烈咬陆鲨",
        alt: "龙头地鼠 / 巨沼怪 / 土台龟 / 大钢蛇",
        gems: "龙 / 地面",
        ug: 49.9,
        boss: 84,
        elite: 84,
        tower: 97.8,
        candy: 97.8,
        avg: 81.1,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 烈咬陆鲨（稀有宝石 340碎片/颗，综合 81.1）；出场：神兽/精英14场 / 地下4主题 / 联盟2区 / 糖果7系 / 方块2场；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 烈咬陆鲨（稀有宝石 340碎片/颗，综合 81.1）；出场：神兽/精英14场 / 地下4主题 / 联盟2区 / 糖果7系 / 方块2场；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":445,"name":"烈咬陆鲨","batch":1,"tier":"T0","tierLabel":"T0 核心","score":81.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"龙 / 地面","flavor":"辣(物攻)","bossCnt":14,"caveCnt":4,"leagueCnt":2,"candyCnt":7,"shieldRank":null,"blocCnt":2,"modes":["神兽14","洞窟4/6","联盟2/6","糖果7","方块2"],"role":"物攻手","note":"洞窟4主题(最高F330) · 神兽/精英14场 · 联盟2区"},
          {"id":530,"name":"龙头地鼠","batch":1,"tier":"T0","tierLabel":"T0 核心","score":57.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"地面 / 钢","flavor":"辣(物攻)","bossCnt":7,"caveCnt":0,"leagueCnt":2,"candyCnt":2,"shieldRank":72,"blocCnt":4,"modes":["神兽7","联盟2/6","糖果2","方块4"],"role":"爆发物攻","note":"神兽/精英7场 · 联盟2区 · 方块4首领"},
          {"id":260,"name":"巨沼怪","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 地面","flavor":"辣(物攻)","bossCnt":2,"caveCnt":2,"leagueCnt":0,"candyCnt":3,"shieldRank":null,"blocCnt":1,"modes":["神兽2","洞窟2/6","糖果3"],"role":"物攻手","note":"洞窟2主题(最高F304) · 物攻手·BST 535 · 水 / 地面双系灵活吃石"},
          {"id":389,"name":"土台龟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":42.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"草 / 地面","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":1,"candyCnt":2,"shieldRank":null,"blocCnt":3,"modes":["神兽3","联盟1/6","糖果2","方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 525 · 草 / 地面双系灵活吃石"},
          {"id":208,"name":"大钢蛇","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 地面","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3"],"role":"物攻手","note":"物攻手·BST 510 · 钢 / 地面双系灵活吃石"}
        ]
      },
      {
        typeId: "flying",
        id: 149,
        name: "快龙",
        alt: "暴飞龙 / 暴鲤龙 / 勇士雄鹰 / 始祖大鸟 / 喷火龙",
        gems: "龙 / 飞行",
        ug: 58.2,
        boss: 61.6,
        elite: 61.6,
        tower: 72.3,
        candy: 72.3,
        avg: 65.3,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 快龙（稀有宝石 340碎片/颗，综合 65.3）；出场：神兽/精英8场 / 地下4主题 / 联盟2区 / 糖果4系 / 方块1场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 快龙（稀有宝石 340碎片/颗，综合 65.3）；出场：神兽/精英8场 / 地下4主题 / 联盟2区 / 糖果4系 / 方块1场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":149,"name":"快龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":65.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"龙 / 飞行","flavor":"辣(物攻)","bossCnt":8,"caveCnt":4,"leagueCnt":2,"candyCnt":4,"shieldRank":75,"blocCnt":1,"modes":["神兽8","洞窟4/6","联盟2/6","糖果4"],"role":"物攻手","note":"洞窟4主题(最高F330) · 神兽/精英8场 · 联盟2区"},
          {"id":373,"name":"暴飞龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":53.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"龙 / 飞行","flavor":"辣(物攻)","bossCnt":10,"caveCnt":0,"leagueCnt":0,"candyCnt":3,"shieldRank":64,"blocCnt":1,"modes":["神兽10","糖果3"],"role":"爆发物攻","note":"神兽/精英10场 · 爆发物攻·BST 600 · 龙 / 飞行双系灵活吃石"},
          {"id":130,"name":"暴鲤龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":51.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":2,"leagueCnt":2,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["洞窟2/6","联盟2/6","糖果2"],"role":"物攻手","note":"洞窟2主题(最高F316) · 联盟2区"},
          {"id":628,"name":"勇士雄鹰","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":49.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"一般 / 飞行","flavor":"辣(物攻)","bossCnt":2,"caveCnt":2,"leagueCnt":1,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["神兽2","洞窟2/6","联盟1/6"],"role":"物攻手","note":"洞窟2主题(最高F287) · 物攻手·BST 510 · 一般 / 飞行双系灵活吃石"},
          {"id":567,"name":"始祖大鸟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":48.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 飞行","flavor":"辣(物攻)","bossCnt":9,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":54,"blocCnt":2,"modes":["神兽9","方块2"],"role":"高速物攻","note":"神兽/精英9场 · 高速物攻·BST 567 · 岩石 / 飞行双系灵活吃石"},
          {"id":6,"name":"喷火龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":41.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 飞行","flavor":"涩(特攻)","bossCnt":4,"caveCnt":0,"leagueCnt":1,"candyCnt":3,"shieldRank":null,"blocCnt":0,"modes":["神兽4","联盟1/6","糖果3"],"role":"特攻手","note":"特攻手·BST 534 · 火 / 飞行双系灵活吃石"},
          {"id":142,"name":"化石翼龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 飞行","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽2","方块2"],"role":"高速物攻","note":"高速物攻·BST 515 · 岩石 / 飞行双系灵活吃石"},
          {"id":468,"name":"波克基斯","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":36.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"妖精 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":3,"shieldRank":null,"blocCnt":0,"modes":["糖果3"],"role":"特攻手","note":"特攻手·BST 545 · 妖精 / 飞行双系灵活吃石"},
          {"id":701,"name":"摔角鹰人","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"格斗 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族500"],"role":"高速物攻","note":"高速物攻·BST 500 · 格斗 / 飞行双系灵活吃石"},
          {"id":47904,"name":"洛托姆（旋转形态）","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族520"],"role":"特攻手","note":"特攻手·BST 520 · 电 / 飞行双系灵活吃石"},
          {"id":715,"name":"音波龙","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"飞行 / 龙","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族535"],"role":"高速特攻","note":"高速特攻·BST 535 · 飞行 / 龙双系灵活吃石"},
          {"id":226,"name":"巨翅飞鱼","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":28.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族485"],"role":"特攻手","note":"特攻手·BST 485 · 水 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "psychic",
        id: 376,
        name: "巨金怪",
        alt: "妖火红狐 / 艾路雷朵 / 沙奈朵 / 胡地 / 太阳伊布",
        gems: "钢 / 超能力",
        ug: 52.8,
        boss: 62,
        elite: 62,
        tower: 94,
        candy: 94,
        avg: 73.7,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 巨金怪（稀有宝石 340碎片/颗，综合 73.7）；出场：神兽/精英7场 / 地下3主题 / 联盟5区 / 糖果5系 / 方块0场；本系共收录 8 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 巨金怪（稀有宝石 340碎片/颗，综合 73.7）；出场：神兽/精英7场 / 地下3主题 / 联盟5区 / 糖果5系 / 方块0场；本系共收录 8 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":376,"name":"巨金怪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":73.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 超能力","flavor":"辣(物攻)","bossCnt":7,"caveCnt":3,"leagueCnt":5,"candyCnt":5,"shieldRank":65,"blocCnt":0,"modes":["神兽7","洞窟3/6","联盟5/6","糖果5"],"role":"爆发物攻","note":"洞窟3主题(最高F332) · 神兽/精英7场 · 联盟5区"},
          {"id":655,"name":"妖火红狐","batch":1,"tier":"T0","tierLabel":"T0 核心","score":45.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"火 / 超能力","flavor":"涩(特攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽7","方块2"],"role":"特攻手","note":"神兽/精英7场 · 特攻手·BST 534 · 火 / 超能力双系灵活吃石"},
          {"id":475,"name":"艾路雷朵","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":44.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"超能力 / 格斗","flavor":"辣(物攻)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽6","方块3"],"role":"物攻手","note":"神兽/精英6场 · 方块3首领"},
          {"id":282,"name":"沙奈朵","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":42.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"超能力 / 妖精","flavor":"涩(特攻)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽6","方块2"],"role":"特攻手","note":"神兽/精英6场 · 特攻手·BST 518 · 超能力 / 妖精双系灵活吃石"},
          {"id":65,"name":"胡地","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":73,"blocCnt":4,"modes":["方块4"],"role":"高速特攻","note":"方块4首领 · 高速特攻·BST 500"},
          {"id":196,"name":"太阳伊布","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"超能力","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽2","方块2"],"role":"高速特攻","note":"高速特攻·BST 525"},
          {"id":687,"name":"乌贼王","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":28,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"恶 / 超能力","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3"],"role":"双刀输出","note":"双刀输出·BST 482 · 恶 / 超能力双系灵活吃石"},
          {"id":124,"name":"迷唇姐","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"冰 / 超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族455"],"role":"特攻手","note":"特攻手·BST 455 · 冰 / 超能力双系灵活吃石"}
        ]
      },
      {
        typeId: "bug",
        id: 637,
        name: "火神蛾",
        alt: "巨钳螳螂 / 赫拉克罗斯 / 太古盔甲 / 凯罗斯 / 壶壶",
        gems: "虫 / 火",
        ug: 43.9,
        boss: 87.5,
        elite: 87.5,
        tower: 42.9,
        candy: 42.9,
        avg: 71.5,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 火神蛾（稀有宝石 340碎片/颗，综合 71.5）；出场：神兽/精英17场 / 地下2主题 / 联盟1区 / 糖果1系 / 方块2场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 火神蛾（稀有宝石 340碎片/颗，综合 71.5）；出场：神兽/精英17场 / 地下2主题 / 联盟1区 / 糖果1系 / 方块2场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":637,"name":"火神蛾","batch":1,"tier":"T0","tierLabel":"T0 核心","score":71.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"虫 / 火","flavor":"涩(特攻)","bossCnt":17,"caveCnt":2,"leagueCnt":1,"candyCnt":1,"shieldRank":69,"blocCnt":2,"modes":["神兽17","洞窟2/6","联盟1/6","方块2"],"role":"爆发特攻","note":"洞窟2主题(最高F322) · 神兽/精英17场"},
          {"id":212,"name":"巨钳螳螂","batch":1,"tier":"T0","tierLabel":"T0 核心","score":54.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"虫 / 钢","flavor":"辣(物攻)","bossCnt":12,"caveCnt":1,"leagueCnt":1,"candyCnt":3,"shieldRank":null,"blocCnt":0,"modes":["神兽12","洞窟1/6","联盟1/6","糖果3"],"role":"物攻手","note":"洞窟1主题 · 神兽/精英12场"},
          {"id":214,"name":"赫拉克罗斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":53.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"虫 / 格斗","flavor":"辣(物攻)","bossCnt":11,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":4,"modes":["神兽11","方块4"],"role":"物攻手","note":"神兽/精英11场 · 方块4首领"},
          {"id":348,"name":"太古盔甲","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":34.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 虫","flavor":"辣(物攻)","bossCnt":4,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽4"],"role":"物攻手","note":"物攻手·BST 495 · 岩石 / 虫双系灵活吃石"},
          {"id":127,"name":"凯罗斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":27.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"虫","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"物攻手","note":"物攻手·BST 500"},
          {"id":213,"name":"壶壶","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":4.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"虫 / 岩石","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族505"],"role":"双防铁壁","note":"双防铁壁·BST 505 · 虫 / 岩石双系灵活吃石"}
        ]
      },
      {
        typeId: "rock",
        id: 248,
        name: "班基拉斯",
        alt: "战槌龙 / 怪颚龙 / 始祖大鸟 / 波士可多拉 / 化石翼龙",
        gems: "岩石 / 恶",
        ug: 45.6,
        boss: 91.7,
        elite: 91.7,
        tower: 53.6,
        candy: 53.6,
        avg: 76.8,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 班基拉斯（稀有宝石 340碎片/颗，综合 76.8）；出场：神兽/精英32场 / 地下1主题 / 联盟4区 / 糖果2系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 班基拉斯（稀有宝石 340碎片/颗，综合 76.8）；出场：神兽/精英32场 / 地下1主题 / 联盟4区 / 糖果2系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":248,"name":"班基拉斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":76.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 恶","flavor":"辣(物攻)","bossCnt":32,"caveCnt":1,"leagueCnt":4,"candyCnt":2,"shieldRank":76,"blocCnt":2,"modes":["神兽32","洞窟1/6","联盟4/6","糖果2","方块2"],"role":"物攻手","note":"洞窟1主题 · 神兽/精英32场 · 联盟4区"},
          {"id":409,"name":"战槌龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":68,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石","flavor":"辣(物攻)","bossCnt":21,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":18,"blocCnt":4,"modes":["神兽21","联盟1/6","破盾#18","方块4"],"role":"爆发物攻","note":"神兽/精英21场 · 破盾18人主力(#18) · 方块4首领"},
          {"id":697,"name":"怪颚龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":62.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 龙","flavor":"辣(物攻)","bossCnt":13,"caveCnt":2,"leagueCnt":1,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["神兽13","洞窟2/6","联盟1/6"],"role":"物攻手","note":"洞窟2主题(最高F298) · 神兽/精英13场"},
          {"id":567,"name":"始祖大鸟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":48.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 飞行","flavor":"辣(物攻)","bossCnt":9,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":54,"blocCnt":2,"modes":["神兽9","方块2"],"role":"高速物攻","note":"神兽/精英9场 · 高速物攻·BST 567 · 岩石 / 飞行双系灵活吃石"},
          {"id":306,"name":"波士可多拉","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":41.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 岩石","flavor":"辣(物攻)","bossCnt":3,"caveCnt":1,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3","洞窟1/6","联盟1/6"],"role":"物攻手","note":"洞窟1主题 · 物攻手·BST 530 · 钢 / 岩石双系灵活吃石"},
          {"id":142,"name":"化石翼龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 飞行","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽2","方块2"],"role":"高速物攻","note":"高速物攻·BST 515 · 岩石 / 飞行双系灵活吃石"},
          {"id":689,"name":"龟足巨铠","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":34.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 水","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["联盟1/6"],"role":"物攻手","note":"物攻手·BST 500 · 岩石 / 水双系灵活吃石"},
          {"id":348,"name":"太古盔甲","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":34.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 虫","flavor":"辣(物攻)","bossCnt":4,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽4"],"role":"物攻手","note":"物攻手·BST 495 · 岩石 / 虫双系灵活吃石"},
          {"id":139,"name":"多刺菊石兽","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":33.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 水","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽2","联盟1/6"],"role":"特攻手","note":"特攻手·BST 495 · 岩石 / 水双系灵活吃石"},
          {"id":699,"name":"冰雪巨龙","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 冰","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"特攻手","note":"特攻手·BST 521 · 岩石 / 冰双系灵活吃石"},
          {"id":141,"name":"镰刀盔","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 水","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2","联盟1/6"],"role":"物攻手","note":"物攻手·BST 495 · 岩石 / 水双系灵活吃石"},
          {"id":565,"name":"肋骨海龟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 岩石","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["联盟1/6"],"role":"物攻手","note":"物攻手·BST 495 · 水 / 岩石双系灵活吃石"}
        ]
      },
      {
        typeId: "ghost",
        id: 442,
        name: "花岩怪",
        alt: "坚盾剑怪 (刀剑形态) / 耿鬼 / 南瓜怪人 / 洛托姆 / 坚盾剑怪",
        gems: "幽灵 / 恶",
        ug: 17.1,
        boss: 49.9,
        elite: 49.9,
        tower: 34,
        candy: 34,
        avg: 36.7,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 花岩怪（稀有宝石 340碎片/颗，综合 36.7）；出场：神兽/精英9场 / 地下0主题 / 联盟0区 / 糖果1系 / 方块0场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 花岩怪（稀有宝石 340碎片/颗，综合 36.7）；出场：神兽/精英9场 / 地下0主题 / 联盟0区 / 糖果1系 / 方块0场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":442,"name":"花岩怪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":36.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"幽灵 / 恶","flavor":"辣(物攻)","bossCnt":9,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽9"],"role":"物攻手","note":"神兽/精英9场 · 物攻手·BST 485 · 幽灵 / 恶双系灵活吃石"},
          {"id":68101,"name":"坚盾剑怪 (刀剑形态)","batch":1,"tier":"T0","tierLabel":"T0 核心","score":30.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 幽灵","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":59,"blocCnt":0,"modes":["种族500"],"role":"双刀输出","note":"双刀输出·BST 500 · 钢 / 幽灵双系灵活吃石"},
          {"id":94,"name":"耿鬼","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":26.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"幽灵 / 毒","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"高速特攻","note":"高速特攻·BST 500 · 幽灵 / 毒双系灵活吃石"},
          {"id":711,"name":"南瓜怪人","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":24.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"幽灵 / 草","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族494"],"role":"物攻手","note":"物攻手·BST 494 · 幽灵 / 草双系灵活吃石"},
          {"id":479,"name":"洛托姆","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":23.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 幽灵","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族440"],"role":"特攻手","note":"特攻手·BST 440 · 电 / 幽灵双系灵活吃石"},
          {"id":681,"name":"坚盾剑怪","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":19.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 幽灵","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"双刀输出","note":"双刀输出·BST 500 · 钢 / 幽灵双系灵活吃石"}
        ]
      },
      {
        typeId: "dragon",
        id: 445,
        name: "烈咬陆鲨",
        alt: "快龙 / 怪颚龙 / 三首恶龙 / 暴飞龙 / 双斧战龙",
        gems: "龙 / 地面",
        ug: 49.9,
        boss: 84,
        elite: 84,
        tower: 97.8,
        candy: 97.8,
        avg: 81.1,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 烈咬陆鲨（稀有宝石 340碎片/颗，综合 81.1）；出场：神兽/精英14场 / 地下4主题 / 联盟2区 / 糖果7系 / 方块2场；本系共收录 8 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 烈咬陆鲨（稀有宝石 340碎片/颗，综合 81.1）；出场：神兽/精英14场 / 地下4主题 / 联盟2区 / 糖果7系 / 方块2场；本系共收录 8 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":445,"name":"烈咬陆鲨","batch":1,"tier":"T0","tierLabel":"T0 核心","score":81.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"龙 / 地面","flavor":"辣(物攻)","bossCnt":14,"caveCnt":4,"leagueCnt":2,"candyCnt":7,"shieldRank":null,"blocCnt":2,"modes":["神兽14","洞窟4/6","联盟2/6","糖果7","方块2"],"role":"物攻手","note":"洞窟4主题(最高F330) · 神兽/精英14场 · 联盟2区"},
          {"id":149,"name":"快龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":65.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"龙 / 飞行","flavor":"辣(物攻)","bossCnt":8,"caveCnt":4,"leagueCnt":2,"candyCnt":4,"shieldRank":75,"blocCnt":1,"modes":["神兽8","洞窟4/6","联盟2/6","糖果4"],"role":"物攻手","note":"洞窟4主题(最高F330) · 神兽/精英8场 · 联盟2区"},
          {"id":697,"name":"怪颚龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":62.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 龙","flavor":"辣(物攻)","bossCnt":13,"caveCnt":2,"leagueCnt":1,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["神兽13","洞窟2/6","联盟1/6"],"role":"物攻手","note":"洞窟2主题(最高F298) · 神兽/精英13场"},
          {"id":635,"name":"三首恶龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":58.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"恶 / 龙","flavor":"涩(特攻)","bossCnt":14,"caveCnt":1,"leagueCnt":4,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["神兽14","洞窟1/6","联盟4/6","糖果2"],"role":"特攻手","note":"洞窟1主题 · 神兽/精英14场 · 联盟4区"},
          {"id":373,"name":"暴飞龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":53.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"龙 / 飞行","flavor":"辣(物攻)","bossCnt":10,"caveCnt":0,"leagueCnt":0,"candyCnt":3,"shieldRank":64,"blocCnt":1,"modes":["神兽10","糖果3"],"role":"爆发物攻","note":"神兽/精英10场 · 爆发物攻·BST 600 · 龙 / 飞行双系灵活吃石"},
          {"id":612,"name":"双斧战龙","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":41.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"龙","flavor":"辣(物攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":42,"blocCnt":0,"modes":["神兽7"],"role":"爆发物攻","note":"神兽/精英7场 · 爆发物攻·BST 540"},
          {"id":706,"name":"黏美龙","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":33.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"龙","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"特攻手","note":"特攻手·BST 600"},
          {"id":715,"name":"音波龙","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"飞行 / 龙","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族535"],"role":"高速特攻","note":"高速特攻·BST 535 · 飞行 / 龙双系灵活吃石"}
        ]
      },
      {
        typeId: "dark",
        id: 248,
        name: "班基拉斯",
        alt: "三首恶龙 / 花岩怪 / 黑鲁加 / 乌贼王 / 秃鹰娜",
        gems: "岩石 / 恶",
        ug: 45.6,
        boss: 91.7,
        elite: 91.7,
        tower: 53.6,
        candy: 53.6,
        avg: 76.8,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 班基拉斯（稀有宝石 340碎片/颗，综合 76.8）；出场：神兽/精英32场 / 地下1主题 / 联盟4区 / 糖果2系 / 方块2场；本系共收录 9 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 班基拉斯（稀有宝石 340碎片/颗，综合 76.8）；出场：神兽/精英32场 / 地下1主题 / 联盟4区 / 糖果2系 / 方块2场；本系共收录 9 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":248,"name":"班基拉斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":76.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 恶","flavor":"辣(物攻)","bossCnt":32,"caveCnt":1,"leagueCnt":4,"candyCnt":2,"shieldRank":76,"blocCnt":2,"modes":["神兽32","洞窟1/6","联盟4/6","糖果2","方块2"],"role":"物攻手","note":"洞窟1主题 · 神兽/精英32场 · 联盟4区"},
          {"id":635,"name":"三首恶龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":58.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"恶 / 龙","flavor":"涩(特攻)","bossCnt":14,"caveCnt":1,"leagueCnt":4,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["神兽14","洞窟1/6","联盟4/6","糖果2"],"role":"特攻手","note":"洞窟1主题 · 神兽/精英14场 · 联盟4区"},
          {"id":442,"name":"花岩怪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":36.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"幽灵 / 恶","flavor":"辣(物攻)","bossCnt":9,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽9"],"role":"物攻手","note":"神兽/精英9场 · 物攻手·BST 485 · 幽灵 / 恶双系灵活吃石"},
          {"id":229,"name":"黑鲁加","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":29.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"恶 / 火","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"特攻手","note":"特攻手·BST 500 · 恶 / 火双系灵活吃石"},
          {"id":687,"name":"乌贼王","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":28,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"恶 / 超能力","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3"],"role":"双刀输出","note":"双刀输出·BST 482 · 恶 / 超能力双系灵活吃石"},
          {"id":630,"name":"秃鹰娜","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":27.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"恶 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族510"],"role":"重装物攻","note":"重装物攻·BST 510 · 恶 / 飞行双系灵活吃石"},
          {"id":658,"name":"甲贺忍蛙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":26.3,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 恶","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族530"],"role":"高速特攻","note":"高速特攻·BST 530 · 水 / 恶双系灵活吃石"},
          {"id":197,"name":"月亮伊布","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":22.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"恶","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族525"],"role":"物攻手","note":"物攻手·BST 525"},
          {"id":571,"name":"索罗亚克","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"恶","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族510"],"role":"特攻手","note":"特攻手·BST 510"}
        ]
      },
      {
        typeId: "steel",
        id: 376,
        name: "巨金怪",
        alt: "龙头地鼠 / 巨钳螳螂 / 路卡利欧 / 帝王拿波 / 波士可多拉",
        gems: "钢 / 超能力",
        ug: 52.8,
        boss: 62,
        elite: 62,
        tower: 94,
        candy: 94,
        avg: 73.7,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 巨金怪（稀有宝石 340碎片/颗，综合 73.7）；出场：神兽/精英7场 / 地下3主题 / 联盟5区 / 糖果5系 / 方块0场；本系共收录 11 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 巨金怪（稀有宝石 340碎片/颗，综合 73.7）；出场：神兽/精英7场 / 地下3主题 / 联盟5区 / 糖果5系 / 方块0场；本系共收录 11 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":376,"name":"巨金怪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":73.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 超能力","flavor":"辣(物攻)","bossCnt":7,"caveCnt":3,"leagueCnt":5,"candyCnt":5,"shieldRank":65,"blocCnt":0,"modes":["神兽7","洞窟3/6","联盟5/6","糖果5"],"role":"爆发物攻","note":"洞窟3主题(最高F332) · 神兽/精英7场 · 联盟5区"},
          {"id":530,"name":"龙头地鼠","batch":1,"tier":"T0","tierLabel":"T0 核心","score":57.8,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"地面 / 钢","flavor":"辣(物攻)","bossCnt":7,"caveCnt":0,"leagueCnt":2,"candyCnt":2,"shieldRank":72,"blocCnt":4,"modes":["神兽7","联盟2/6","糖果2","方块4"],"role":"爆发物攻","note":"神兽/精英7场 · 联盟2区 · 方块4首领"},
          {"id":212,"name":"巨钳螳螂","batch":1,"tier":"T0","tierLabel":"T0 核心","score":54.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"虫 / 钢","flavor":"辣(物攻)","bossCnt":12,"caveCnt":1,"leagueCnt":1,"candyCnt":3,"shieldRank":null,"blocCnt":0,"modes":["神兽12","洞窟1/6","联盟1/6","糖果3"],"role":"物攻手","note":"洞窟1主题 · 神兽/精英12场"},
          {"id":448,"name":"路卡利欧","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":49.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"格斗 / 钢","flavor":"涩(特攻)","bossCnt":7,"caveCnt":0,"leagueCnt":1,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["神兽7","联盟1/6","方块3"],"role":"双刀输出","note":"神兽/精英7场 · 方块3首领"},
          {"id":395,"name":"帝王拿波","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":48.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"水 / 钢","flavor":"涩(特攻)","bossCnt":4,"caveCnt":1,"leagueCnt":2,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["神兽4","洞窟1/6","联盟2/6"],"role":"特攻手","note":"洞窟1主题 · 联盟2区"},
          {"id":306,"name":"波士可多拉","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":41.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 岩石","flavor":"辣(物攻)","bossCnt":3,"caveCnt":1,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3","洞窟1/6","联盟1/6"],"role":"物攻手","note":"洞窟1主题 · 物攻手·BST 530 · 钢 / 岩石双系灵活吃石"},
          {"id":208,"name":"大钢蛇","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 地面","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3"],"role":"物攻手","note":"物攻手·BST 510 · 钢 / 地面双系灵活吃石"},
          {"id":68101,"name":"坚盾剑怪 (刀剑形态)","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 幽灵","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":59,"blocCnt":0,"modes":["种族500"],"role":"双刀输出","note":"双刀输出·BST 500 · 钢 / 幽灵双系灵活吃石"},
          {"id":707,"name":"钥圈儿","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 妖精","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族470"],"role":"双刀输出","note":"双刀输出·BST 470 · 钢 / 妖精双系灵活吃石"},
          {"id":411,"name":"护城龙","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":22.7,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 钢","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族495"],"role":"双刀输出","note":"双刀输出·BST 495 · 岩石 / 钢双系灵活吃石"},
          {"id":681,"name":"坚盾剑怪","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":19.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 幽灵","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"双刀输出","note":"双刀输出·BST 500 · 钢 / 幽灵双系灵活吃石"}
        ]
      },
      {
        typeId: "fairy",
        id: 282,
        name: "沙奈朵",
        alt: "波克基斯 / 花洁夫人 / 仙子伊布 / 芳香精 / 钥圈儿",
        gems: "超能力 / 妖精",
        ug: 18,
        boss: 47.3,
        elite: 47.3,
        tower: 32.6,
        candy: 32.6,
        avg: 42.9,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 沙奈朵（稀有宝石 340碎片/颗，综合 42.9）；出场：神兽/精英6场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块2场；本系共收录 9 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 沙奈朵（稀有宝石 340碎片/颗，综合 42.9）；出场：神兽/精英6场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块2场；本系共收录 9 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":282,"name":"沙奈朵","batch":1,"tier":"T0","tierLabel":"T0 核心","score":42.9,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"超能力 / 妖精","flavor":"涩(特攻)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽6","方块2"],"role":"特攻手","note":"神兽/精英6场 · 特攻手·BST 518 · 超能力 / 妖精双系灵活吃石"},
          {"id":468,"name":"波克基斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":36.5,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"妖精 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":3,"shieldRank":null,"blocCnt":0,"modes":["糖果3"],"role":"特攻手","note":"特攻手·BST 545 · 妖精 / 飞行双系灵活吃石"},
          {"id":671,"name":"花洁夫人","batch":1,"tier":"T0","tierLabel":"T0 核心","score":32.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"妖精","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族552"],"role":"特攻手","note":"特攻手·BST 552"},
          {"id":700,"name":"仙子伊布","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":31.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["联盟1/6"],"role":"特攻手","note":"特攻手·BST 525"},
          {"id":683,"name":"芳香精","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":28.2,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族462"],"role":"特攻手","note":"特攻手·BST 462"},
          {"id":707,"name":"钥圈儿","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":25.1,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"钢 / 妖精","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族470"],"role":"双刀输出","note":"双刀输出·BST 470 · 钢 / 妖精双系灵活吃石"},
          {"id":703,"name":"小碎钻","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":22.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"岩石 / 妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"双防铁壁","note":"双防铁壁·BST 500 · 岩石 / 妖精双系灵活吃石"},
          {"id":685,"name":"胖甜妮","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":22.6,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"妖精","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族480"],"role":"双刀输出","note":"双刀输出·BST 480"},
          {"id":702,"name":"咚咚鼠","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21.4,"rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"gems":"电 / 妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族431"],"role":"特攻手","note":"特攻手·BST 431 · 电 / 妖精双系灵活吃石"}
        ]
      }
    ],
    common: [
      {
        typeId: "normal",
        id: 521,
        name: "高傲雉鸡",
        alt: "姆克鹰 / 嘟嘟利 / 圈圈熊 / 光电伞蜥 / 袋兽",
        gems: "一般 / 飞行",
        ug: 20.6,
        boss: 27.2,
        elite: 27.2,
        tower: 30.8,
        candy: 30.8,
        avg: 37.8,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 高傲雉鸡（罕见宝石 170碎片/颗，综合 37.8）；出场：神兽/精英2场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块3场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 高傲雉鸡（罕见宝石 170碎片/颗，综合 37.8）；出场：神兽/精英2场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块3场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":521,"name":"高傲雉鸡","batch":1,"tier":"T0","tierLabel":"T0 核心","score":37.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般 / 飞行","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽2","方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 488 · 一般 / 飞行双系灵活吃石"},
          {"id":398,"name":"姆克鹰","batch":1,"tier":"T0","tierLabel":"T0 核心","score":34.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族485"],"role":"物攻手","note":"物攻手·BST 485 · 一般 / 飞行双系灵活吃石"},
          {"id":85,"name":"嘟嘟利","batch":1,"tier":"T0","tierLabel":"T0 核心","score":32.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["方块3"],"role":"高速物攻","note":"方块3首领 · 高速物攻·BST 470 · 一般 / 飞行双系灵活吃石"},
          {"id":217,"name":"圈圈熊","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":31,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"物攻手","note":"物攻手·BST 500"},
          {"id":695,"name":"光电伞蜥","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":26.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电 / 一般","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族481"],"role":"特攻手","note":"特攻手·BST 481 · 电 / 一般双系灵活吃石"},
          {"id":115,"name":"袋兽","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":26.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族490"],"role":"物攻手","note":"物攻手·BST 490"},
          {"id":18,"name":"大比鸟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":25.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族479"],"role":"物攻手","note":"物攻手·BST 479 · 一般 / 飞行双系灵活吃石"},
          {"id":22,"name":"大嘴雀","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族442"],"role":"物攻手","note":"物攻手·BST 442 · 一般 / 飞行双系灵活吃石"},
          {"id":508,"name":"长毛狗","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"物攻手","note":"物攻手·BST 500"},
          {"id":335,"name":"猫鼬斩","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":24.4,"rarity":0,"rarityName":"普通","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族458"],"role":"物攻手","note":"物攻手·BST 458"},
          {"id":128,"name":"肯泰罗","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":23.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族490"],"role":"高速物攻","note":"高速物攻·BST 490"},
          {"id":586,"name":"萌芽鹿","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":23,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般 / 草","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族475"],"role":"物攻手","note":"物攻手·BST 475 · 一般 / 草双系灵活吃石"}
        ]
      },
      {
        typeId: "fire",
        id: 55501,
        name: "达摩狒狒 (达摩模式)",
        alt: "水晶灯火灵 / 达摩狒狒 / 风速狗 / 喷火驼 / 熔蚁兽",
        gems: "火 / 超能力",
        ug: 86.8,
        boss: 91.5,
        elite: 91.5,
        tower: 99,
        candy: 99,
        avg: 98.8,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 达摩狒狒 (达摩模式)（罕见宝石 170碎片/颗，综合 98.8）；出场：神兽/精英16场 / 地下4主题 / 联盟4区 / 糖果7系 / 方块2场；本系共收录 11 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 达摩狒狒 (达摩模式)（罕见宝石 170碎片/颗，综合 98.8）；出场：神兽/精英16场 / 地下4主题 / 联盟4区 / 糖果7系 / 方块2场；本系共收录 11 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"tier":"T0","tierLabel":"T0 核心","score":98.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火 / 超能力","flavor":"涩(特攻)","bossCnt":16,"caveCnt":4,"leagueCnt":4,"candyCnt":7,"shieldRank":56,"blocCnt":2,"modes":["神兽16","洞窟4/6","联盟4/6","糖果7","方块2"],"role":"爆发特攻","note":"洞窟4主题(最高F364) · 神兽/精英16场 · 联盟4区"},
          {"id":609,"name":"水晶灯火灵","batch":1,"tier":"T0","tierLabel":"T0 核心","score":68.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"幽灵 / 火","flavor":"涩(特攻)","bossCnt":14,"caveCnt":2,"leagueCnt":0,"candyCnt":1,"shieldRank":50,"blocCnt":2,"modes":["神兽14","洞窟2/6","方块2"],"role":"爆发特攻","note":"洞窟2主题(最高F322) · 神兽/精英14场"},
          {"id":555,"name":"达摩狒狒","batch":1,"tier":"T0","tierLabel":"T0 核心","score":49.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火","flavor":"辣(物攻)","bossCnt":11,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":60,"blocCnt":1,"modes":["神兽11"],"role":"爆发物攻","note":"神兽/精英11场 · 爆发物攻·BST 480"},
          {"id":59,"name":"风速狗","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["种族555"],"role":"双刀输出","note":"双刀输出·BST 555"},
          {"id":323,"name":"喷火驼","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":34.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火 / 地面","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽2"],"role":"特攻手","note":"特攻手·BST 460 · 火 / 地面双系灵活吃石"},
          {"id":631,"name":"熔蚁兽","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":29.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族484"],"role":"特攻手","note":"特攻手·BST 484"},
          {"id":324,"name":"煤炭龟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":29.1,"rarity":0,"rarityName":"普通","isMega":false,"isLegend":false,"gems":"火","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族470"],"role":"特攻手","note":"特攻手·BST 470"},
          {"id":38,"name":"九尾","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族505"],"role":"特攻手","note":"特攻手·BST 505"},
          {"id":78,"name":"烈焰马","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"物攻手","note":"物攻手·BST 500"},
          {"id":219,"name":"熔岩蜗牛","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火 / 岩石","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族430"],"role":"特攻手","note":"特攻手·BST 430 · 火 / 岩石双系灵活吃石"},
          {"id":663,"name":"烈箭鹰","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族499"],"role":"高速物攻","note":"高速物攻·BST 499 · 火 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "water",
        id: 369,
        name: "古空棘鱼",
        alt: "帝牙海狮 / 呆壳兽 / 呆呆王 / 胖嘟嘟 / 乐天河童",
        gems: "水 / 岩石",
        ug: 24.8,
        boss: 46.9,
        elite: 46.9,
        tower: 34.8,
        candy: 34.8,
        avg: 49.5,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 古空棘鱼（罕见宝石 170碎片/颗，综合 49.5）；出场：神兽/精英5场 / 地下0主题 / 联盟2区 / 糖果0系 / 方块1场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 古空棘鱼（罕见宝石 170碎片/颗，综合 49.5）；出场：神兽/精英5场 / 地下0主题 / 联盟2区 / 糖果0系 / 方块1场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":369,"name":"古空棘鱼","batch":1,"tier":"T0","tierLabel":"T0 核心","score":49.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 岩石","flavor":"辣(物攻)","bossCnt":5,"caveCnt":0,"leagueCnt":2,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽5","联盟2/6"],"role":"物攻手","note":"神兽/精英5场 · 联盟2区"},
          {"id":365,"name":"帝牙海狮","batch":1,"tier":"T0","tierLabel":"T0 核心","score":42.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"冰 / 水","flavor":"涩(特攻)","bossCnt":5,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["神兽5","洞窟1/6","糖果2"],"role":"特攻手","note":"洞窟1主题 · 神兽/精英5场"},
          {"id":80,"name":"呆壳兽","batch":1,"tier":"T0","tierLabel":"T0 核心","score":39.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 超能力","flavor":"涩(特攻)","bossCnt":3,"caveCnt":2,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3","洞窟2/6"],"role":"特攻手","note":"洞窟2主题(最高F291) · 特攻手·BST 490 · 水 / 超能力双系灵活吃石"},
          {"id":199,"name":"呆呆王","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":36.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":2,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["洞窟2/6"],"role":"特攻手","note":"洞窟2主题 · 特攻手·BST 490 · 水 / 超能力双系灵活吃石"},
          {"id":593,"name":"胖嘟嘟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":35.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 幽灵","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["洞窟1/6"],"role":"特攻手","note":"洞窟1主题 · 特攻手·BST 480 · 水 / 幽灵双系灵活吃石"},
          {"id":272,"name":"乐天河童","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":33.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 草","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2","联盟1/6"],"role":"特攻手","note":"特攻手·BST 480 · 水 / 草双系灵活吃石"},
          {"id":230,"name":"刺龙王","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 龙","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"双刀输出","note":"双刀输出·BST 540 · 水 / 龙双系灵活吃石"},
          {"id":321,"name":"吼鲸王","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["方块2"],"role":"特攻手","note":"特攻手·BST 500"},
          {"id":62,"name":"蚊香泳士","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 格斗","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["种族510"],"role":"物攻手","note":"物攻手·BST 510 · 水 / 格斗双系灵活吃石"},
          {"id":423,"name":"海兔兽","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 地面","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族475"],"role":"特攻手","note":"特攻手·BST 475 · 水 / 地面双系灵活吃石"},
          {"id":368,"name":"樱花鱼","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族485"],"role":"特攻手","note":"特攻手·BST 485"},
          {"id":537,"name":"蟾蜍王","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":29.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 地面","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族509"],"role":"双刀输出","note":"双刀输出·BST 509 · 水 / 地面双系灵活吃石"}
        ]
      },
      {
        typeId: "electric",
        id: 462,
        name: "自爆磁怪",
        alt: "伦琴猫 / 泥巴鱼 / 电灯怪 / 光电伞蜥 / 电蜘蛛",
        gems: "电 / 钢",
        ug: 54.1,
        boss: 85.4,
        elite: 85.4,
        tower: 68.8,
        candy: 68.8,
        avg: 79.9,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 自爆磁怪（罕见宝石 170碎片/颗，综合 79.9）；出场：神兽/精英14场 / 地下2主题 / 联盟5区 / 糖果4系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 自爆磁怪（罕见宝石 170碎片/颗，综合 79.9）；出场：神兽/精英14场 / 地下2主题 / 联盟5区 / 糖果4系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":462,"name":"自爆磁怪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":79.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电 / 钢","flavor":"涩(特攻)","bossCnt":14,"caveCnt":2,"leagueCnt":5,"candyCnt":4,"shieldRank":null,"blocCnt":2,"modes":["神兽14","洞窟2/6","联盟5/6","糖果4","方块2"],"role":"特攻手","note":"洞窟2主题(最高F356) · 神兽/精英14场 · 联盟5区"},
          {"id":405,"name":"伦琴猫","batch":1,"tier":"T0","tierLabel":"T0 核心","score":30.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["联盟1/6"],"role":"物攻手","note":"物攻手·BST 523"},
          {"id":618,"name":"泥巴鱼","batch":1,"tier":"T0","tierLabel":"T0 核心","score":28.7,"rarity":0,"rarityName":"普通","isMega":false,"isLegend":false,"gems":"地面 / 电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族471"],"role":"特攻手","note":"特攻手·BST 471 · 地面 / 电双系灵活吃石"},
          {"id":171,"name":"电灯怪","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":27.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 电","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族460"],"role":"特攻手","note":"特攻手·BST 460 · 水 / 电双系灵活吃石"},
          {"id":695,"name":"光电伞蜥","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":26.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电 / 一般","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族481"],"role":"特攻手","note":"特攻手·BST 481 · 电 / 一般双系灵活吃石"},
          {"id":596,"name":"电蜘蛛","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":24.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族472"],"role":"特攻手","note":"特攻手·BST 472 · 虫 / 电双系灵活吃石"},
          {"id":310,"name":"雷电兽","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":24.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族475"],"role":"特攻手","note":"特攻手·BST 475"},
          {"id":523,"name":"雷电斑马","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":23.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族497"],"role":"高速物攻","note":"高速物攻·BST 497"},
          {"id":26,"name":"雷丘","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":22.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族485"],"role":"高速特攻","note":"高速特攻·BST 485"},
          {"id":101,"name":"顽皮雷弹","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族490"],"role":"高速特攻","note":"高速特攻·BST 490"},
          {"id":311,"name":"正电拍拍","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":17.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族405"],"role":"特攻手","note":"特攻手·BST 405"},
          {"id":312,"name":"負电拍拍","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":17,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族405"],"role":"特攻手","note":"特攻手·BST 405"}
        ]
      },
      {
        typeId: "grass",
        id: 103,
        name: "椰蛋树",
        alt: "罗丝雷朵 / 巨蔓藤 / 坚果哑铃 / 霸王花 / 朽木妖",
        gems: "草 / 超能力",
        ug: 27.2,
        boss: 70.1,
        elite: 70.1,
        tower: 48.2,
        candy: 48.2,
        avg: 63.9,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 椰蛋树（罕见宝石 170碎片/颗，综合 63.9）；出场：神兽/精英8场 / 地下1主题 / 联盟2区 / 糖果2系 / 方块5场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 椰蛋树（罕见宝石 170碎片/颗，综合 63.9）；出场：神兽/精英8场 / 地下1主题 / 联盟2区 / 糖果2系 / 方块5场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":103,"name":"椰蛋树","batch":1,"tier":"T0","tierLabel":"T0 核心","score":63.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 超能力","flavor":"涩(特攻)","bossCnt":8,"caveCnt":1,"leagueCnt":2,"candyCnt":2,"shieldRank":null,"blocCnt":5,"modes":["神兽8","洞窟1/6","联盟2/6","糖果2","方块5"],"role":"特攻手","note":"洞窟1主题 · 神兽/精英8场 · 联盟2区"},
          {"id":407,"name":"罗丝雷朵","batch":1,"tier":"T0","tierLabel":"T0 核心","score":47.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":9,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽9","方块3"],"role":"特攻手","note":"神兽/精英9场 · 方块3首领"},
          {"id":465,"name":"巨蔓藤","batch":1,"tier":"T0","tierLabel":"T0 核心","score":47.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":2,"candyCnt":2,"shieldRank":null,"blocCnt":2,"modes":["神兽3","联盟2/6","糖果2","方块2"],"role":"特攻手","note":"联盟2区 · 特攻手·BST 535"},
          {"id":598,"name":"坚果哑铃","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":45,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 钢","flavor":"辣(物攻)","bossCnt":4,"caveCnt":1,"leagueCnt":2,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽4","洞窟1/6","联盟2/6"],"role":"双防铁壁","note":"洞窟1主题 · 联盟2区"},
          {"id":45,"name":"霸王花","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":41,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":5,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽5","方块2"],"role":"特攻手","note":"神兽/精英5场 · 特攻手·BST 490 · 草 / 毒双系灵活吃石"},
          {"id":709,"name":"朽木妖","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":40.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"幽灵 / 草","flavor":"辣(物攻)","bossCnt":4,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽4","联盟1/6"],"role":"物攻手","note":"物攻手·BST 474 · 幽灵 / 草双系灵活吃石"},
          {"id":286,"name":"斗笠菇","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":35.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 格斗","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽3","方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 460 · 草 / 格斗双系灵活吃石"},
          {"id":460,"name":"暴雪王","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":35.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 冰","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3","洞窟1/6","联盟1/6"],"role":"双刀输出","note":"洞窟1主题 · 双刀输出·BST 494 · 草 / 冰双系灵活吃石"},
          {"id":332,"name":"梦歌仙人掌","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":33.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 恶","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽2","方块3"],"role":"特攻手","note":"方块3首领 · 特攻手·BST 475 · 草 / 恶双系灵活吃石"},
          {"id":272,"name":"乐天河童","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":33.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 草","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2","联盟1/6"],"role":"特攻手","note":"特攻手·BST 480 · 水 / 草双系灵活吃石"},
          {"id":71,"name":"大食花","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":28.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族490"],"role":"双刀输出","note":"双刀输出·BST 490 · 草 / 毒双系灵活吃石"},
          {"id":549,"name":"裙儿小姐","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":28.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["方块2"],"role":"特攻手","note":"特攻手·BST 480"}
        ]
      },
      {
        typeId: "ice",
        id: 461,
        name: "玛狃拉",
        alt: "象牙猪 / 帝牙海狮 / 双倍多多冰 / 冻原熊 / 暴雪王",
        gems: "恶 / 冰",
        ug: 16.1,
        boss: 79.4,
        elite: 79.4,
        tower: 26.1,
        candy: 26.1,
        avg: 47.5,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 玛狃拉（罕见宝石 170碎片/颗，综合 47.5）；出场：神兽/精英18场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块1场；本系共收录 10 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 玛狃拉（罕见宝石 170碎片/颗，综合 47.5）；出场：神兽/精英18场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块1场；本系共收录 10 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":461,"name":"玛狃拉","batch":1,"tier":"T0","tierLabel":"T0 核心","score":47.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"恶 / 冰","flavor":"辣(物攻)","bossCnt":18,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽18"],"role":"高速物攻","note":"神兽/精英18场 · 高速物攻·BST 510 · 恶 / 冰双系灵活吃石"},
          {"id":473,"name":"象牙猪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":43.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"冰 / 地面","flavor":"辣(物攻)","bossCnt":6,"caveCnt":0,"leagueCnt":1,"candyCnt":2,"shieldRank":null,"blocCnt":2,"modes":["神兽6","联盟1/6","糖果2","方块2"],"role":"物攻手","note":"神兽/精英6场 · 物攻手·BST 530 · 冰 / 地面双系灵活吃石"},
          {"id":365,"name":"帝牙海狮","batch":1,"tier":"T0","tierLabel":"T0 核心","score":42.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"冰 / 水","flavor":"涩(特攻)","bossCnt":5,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["神兽5","洞窟1/6","糖果2"],"role":"特攻手","note":"洞窟1主题 · 神兽/精英5场"},
          {"id":584,"name":"双倍多多冰","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"冰","flavor":"涩(特攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽7"],"role":"特攻手","note":"神兽/精英7场 · 特攻手·BST 535"},
          {"id":614,"name":"冻原熊","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":36.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"冰","flavor":"辣(物攻)","bossCnt":5,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽5"],"role":"物攻手","note":"神兽/精英5场 · 物攻手·BST 505"},
          {"id":460,"name":"暴雪王","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":35.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 冰","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3","洞窟1/6","联盟1/6"],"role":"双刀输出","note":"洞窟1主题 · 双刀输出·BST 494 · 草 / 冰双系灵活吃石"},
          {"id":478,"name":"雪妖女","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":26.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"冰 / 幽灵","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"双刀输出","note":"双刀输出·BST 480 · 冰 / 幽灵双系灵活吃石"},
          {"id":87,"name":"白海狮","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":24,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 冰","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族475"],"role":"双刀输出","note":"双刀输出·BST 475 · 水 / 冰双系灵活吃石"},
          {"id":362,"name":"冰鬼护","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":22.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"冰","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族480"],"role":"特攻手","note":"特攻手·BST 480"},
          {"id":225,"name":"信使鸟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":13.1,"rarity":0,"rarityName":"普通","isMega":false,"isLegend":false,"gems":"冰 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族330"],"role":"双刀输出","note":"双刀输出·BST 330 · 冰 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "fighting",
        id: 675,
        name: "霸道熊猫",
        alt: "修建老匠 / 怪力 / 头巾混混 / 铁掌力士 / 打击鬼",
        gems: "格斗 / 恶",
        ug: 29.7,
        boss: 77.5,
        elite: 77.5,
        tower: 42.2,
        candy: 42.2,
        avg: 64.8,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 霸道熊猫（罕见宝石 170碎片/颗，综合 64.8）；出场：神兽/精英15场 / 地下1主题 / 联盟2区 / 糖果1系 / 方块4场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 霸道熊猫（罕见宝石 170碎片/颗，综合 64.8）；出场：神兽/精英15场 / 地下1主题 / 联盟2区 / 糖果1系 / 方块4场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":675,"name":"霸道熊猫","batch":1,"tier":"T0","tierLabel":"T0 核心","score":64.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"格斗 / 恶","flavor":"辣(物攻)","bossCnt":15,"caveCnt":1,"leagueCnt":2,"candyCnt":1,"shieldRank":null,"blocCnt":4,"modes":["神兽15","洞窟1/6","联盟2/6","方块4"],"role":"物攻手","note":"洞窟1主题 · 神兽/精英15场 · 联盟2区"},
          {"id":534,"name":"修建老匠","batch":1,"tier":"T0","tierLabel":"T0 核心","score":64.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"格斗","flavor":"辣(物攻)","bossCnt":13,"caveCnt":1,"leagueCnt":1,"candyCnt":3,"shieldRank":58,"blocCnt":3,"modes":["神兽13","洞窟1/6","联盟1/6","糖果3","方块3"],"role":"爆发物攻","note":"洞窟1主题 · 神兽/精英13场 · 方块3首领"},
          {"id":68,"name":"怪力","batch":1,"tier":"T0","tierLabel":"T0 核心","score":50.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"格斗","flavor":"辣(物攻)","bossCnt":10,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽10","方块3"],"role":"物攻手","note":"神兽/精英10场 · 方块3首领"},
          {"id":560,"name":"头巾混混","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"恶 / 格斗","flavor":"辣(物攻)","bossCnt":2,"caveCnt":1,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2","洞窟1/6","联盟1/6"],"role":"双防铁壁","note":"洞窟1主题 · 双防铁壁·BST 488 · 恶 / 格斗双系灵活吃石"},
          {"id":297,"name":"铁掌力士","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"格斗","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["神兽2","方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 474"},
          {"id":539,"name":"打击鬼","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":35.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"格斗","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽3","方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 465"},
          {"id":286,"name":"斗笠菇","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":35.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 格斗","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽3","方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 460 · 草 / 格斗双系灵活吃石"},
          {"id":454,"name":"毒骷蛙","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 格斗","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 490 · 毒 / 格斗双系灵活吃石"},
          {"id":62,"name":"蚊香泳士","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 格斗","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["种族510"],"role":"物攻手","note":"物攻手·BST 510 · 水 / 格斗双系灵活吃石"},
          {"id":538,"name":"投摔鬼","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"格斗","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族465"],"role":"物攻手","note":"物攻手·BST 465"},
          {"id":57,"name":"火暴猴","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"格斗","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族455"],"role":"物攻手","note":"物攻手·BST 455"},
          {"id":308,"name":"恰雷姆","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":17.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"格斗 / 超能力","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族410"],"role":"物攻手","note":"物攻手·BST 410 · 格斗 / 超能力双系灵活吃石"}
        ]
      },
      {
        typeId: "poison",
        id: 407,
        name: "罗丝雷朵",
        alt: "霸王花 / 坦克臭鼬 / 臭臭泥 / 毒藻龙 / 毒骷蛙",
        gems: "草 / 毒",
        ug: 15.4,
        boss: 65.4,
        elite: 65.4,
        tower: 28,
        candy: 28,
        avg: 47.5,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 罗丝雷朵（罕见宝石 170碎片/颗，综合 47.5）；出场：神兽/精英9场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块3场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 罗丝雷朵（罕见宝石 170碎片/颗，综合 47.5）；出场：神兽/精英9场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块3场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":407,"name":"罗丝雷朵","batch":1,"tier":"T0","tierLabel":"T0 核心","score":47.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":9,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽9","方块3"],"role":"特攻手","note":"神兽/精英9场 · 方块3首领"},
          {"id":45,"name":"霸王花","batch":1,"tier":"T0","tierLabel":"T0 核心","score":41,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":5,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽5","方块2"],"role":"特攻手","note":"神兽/精英5场 · 特攻手·BST 490 · 草 / 毒双系灵活吃石"},
          {"id":435,"name":"坦克臭鼬","batch":1,"tier":"T0","tierLabel":"T0 核心","score":38,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 恶","flavor":"辣(物攻)","bossCnt":8,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽8"],"role":"物攻手","note":"神兽/精英8场 · 物攻手·BST 479 · 毒 / 恶双系灵活吃石"},
          {"id":89,"name":"臭臭泥","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":35,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽3"],"role":"物攻手","note":"物攻手·BST 500"},
          {"id":691,"name":"毒藻龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":33,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 龙","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3"],"role":"特攻手","note":"特攻手·BST 494 · 毒 / 龙双系灵活吃石"},
          {"id":454,"name":"毒骷蛙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 格斗","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 490 · 毒 / 格斗双系灵活吃石"},
          {"id":169,"name":"叉字蝠","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":30.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族535"],"role":"高速物攻","note":"高速物攻·BST 535 · 毒 / 飞行双系灵活吃石"},
          {"id":31,"name":"尼多后","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":29.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 地面","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族505"],"role":"物攻手","note":"物攻手·BST 505 · 毒 / 地面双系灵活吃石"},
          {"id":34,"name":"尼多王","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":28.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 地面","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族505"],"role":"物攻手","note":"物攻手·BST 505 · 毒 / 地面双系灵活吃石"},
          {"id":71,"name":"大食花","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":28.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族490"],"role":"双刀输出","note":"双刀输出·BST 490 · 草 / 毒双系灵活吃石"},
          {"id":591,"name":"败露球菇","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族464"],"role":"特攻手","note":"特攻手·BST 464 · 草 / 毒双系灵活吃石"},
          {"id":569,"name":"灰尘山","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族474"],"role":"物攻手","note":"物攻手·BST 474"}
        ]
      },
      {
        typeId: "ground",
        id: 464,
        name: "超甲狂犀",
        alt: "泥偶巨人 / 象牙猪 / 隆隆岩 / 流氓鳄 / 喷火驼",
        gems: "地面 / 岩石",
        ug: 46.1,
        boss: 86.7,
        elite: 86.7,
        tower: 43.4,
        candy: 43.4,
        avg: 76.6,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 超甲狂犀（罕见宝石 170碎片/颗，综合 76.6）；出场：神兽/精英16场 / 地下2主题 / 联盟2区 / 糖果1系 / 方块5场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超甲狂犀（罕见宝石 170碎片/颗，综合 76.6）；出场：神兽/精英16场 / 地下2主题 / 联盟2区 / 糖果1系 / 方块5场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":464,"name":"超甲狂犀","batch":1,"tier":"T0","tierLabel":"T0 核心","score":76.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面 / 岩石","flavor":"辣(物攻)","bossCnt":16,"caveCnt":2,"leagueCnt":2,"candyCnt":1,"shieldRank":57,"blocCnt":5,"modes":["神兽16","洞窟2/6","联盟2/6","方块5"],"role":"重装物攻","note":"洞窟2主题(最高F316) · 神兽/精英16场 · 联盟2区"},
          {"id":623,"name":"泥偶巨人","batch":1,"tier":"T0","tierLabel":"T0 核心","score":54.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面 / 幽灵","flavor":"辣(物攻)","bossCnt":10,"caveCnt":2,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["神兽10","洞窟2/6","方块3"],"role":"物攻手","note":"洞窟2主题(最高F304) · 神兽/精英10场 · 方块3首领"},
          {"id":473,"name":"象牙猪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":43.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"冰 / 地面","flavor":"辣(物攻)","bossCnt":6,"caveCnt":0,"leagueCnt":1,"candyCnt":2,"shieldRank":null,"blocCnt":2,"modes":["神兽6","联盟1/6","糖果2","方块2"],"role":"物攻手","note":"神兽/精英6场 · 物攻手·BST 530 · 冰 / 地面双系灵活吃石"},
          {"id":76,"name":"隆隆岩","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":42.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"岩石 / 地面","flavor":"辣(物攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽7","方块2"],"role":"物攻手","note":"神兽/精英7场 · 物攻手·BST 495 · 岩石 / 地面双系灵活吃石"},
          {"id":553,"name":"流氓鳄","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":39.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面 / 恶","flavor":"辣(物攻)","bossCnt":11,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽11"],"role":"物攻手","note":"神兽/精英11场 · 物攻手·BST 519 · 地面 / 恶双系灵活吃石"},
          {"id":323,"name":"喷火驼","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":34.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火 / 地面","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽2"],"role":"特攻手","note":"特攻手·BST 460 · 火 / 地面双系灵活吃石"},
          {"id":450,"name":"河马兽","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":33,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽3"],"role":"物攻手","note":"物攻手·BST 525"},
          {"id":232,"name":"顿甲","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["方块2"],"role":"物攻手","note":"物攻手·BST 500"},
          {"id":423,"name":"海兔兽","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":31.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 地面","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族475"],"role":"特攻手","note":"特攻手·BST 475 · 水 / 地面双系灵活吃石"},
          {"id":472,"name":"天蝎王","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["种族510"],"role":"物攻手","note":"物攻手·BST 510 · 地面 / 飞行双系灵活吃石"},
          {"id":330,"name":"沙漠蜻蜓","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面 / 龙","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族520"],"role":"物攻手","note":"物攻手·BST 520 · 地面 / 龙双系灵活吃石"},
          {"id":537,"name":"蟾蜍王","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":29.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 地面","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族509"],"role":"双刀输出","note":"双刀输出·BST 509 · 水 / 地面双系灵活吃石"}
        ]
      },
      {
        typeId: "flying",
        id: 430,
        name: "乌鸦头头",
        alt: "高傲雉鸡 / 姆克鹰 / 嘟嘟利 / 盔甲鸟 / 叉字蝠",
        gems: "恶 / 飞行",
        ug: 18.8,
        boss: 26.5,
        elite: 26.5,
        tower: 30.5,
        candy: 30.5,
        avg: 37.8,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 乌鸦头头（罕见宝石 170碎片/颗，综合 37.8）；出场：神兽/精英1场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块4场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 乌鸦头头（罕见宝石 170碎片/颗，综合 37.8）；出场：神兽/精英1场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块4场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":430,"name":"乌鸦头头","batch":1,"tier":"T0","tierLabel":"T0 核心","score":37.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"恶 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":4,"modes":["方块4"],"role":"物攻手","note":"方块4首领 · 物攻手·BST 505 · 恶 / 飞行双系灵活吃石"},
          {"id":521,"name":"高傲雉鸡","batch":1,"tier":"T0","tierLabel":"T0 核心","score":37.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般 / 飞行","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽2","方块3"],"role":"物攻手","note":"方块3首领 · 物攻手·BST 488 · 一般 / 飞行双系灵活吃石"},
          {"id":398,"name":"姆克鹰","batch":1,"tier":"T0","tierLabel":"T0 核心","score":34.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族485"],"role":"物攻手","note":"物攻手·BST 485 · 一般 / 飞行双系灵活吃石"},
          {"id":85,"name":"嘟嘟利","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["方块3"],"role":"高速物攻","note":"方块3首领 · 高速物攻·BST 470 · 一般 / 飞行双系灵活吃石"},
          {"id":227,"name":"盔甲鸟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":31.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"钢 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["洞窟1/6"],"role":"物攻手","note":"洞窟1主题 · 物攻手·BST 465 · 钢 / 飞行双系灵活吃石"},
          {"id":169,"name":"叉字蝠","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":30.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族535"],"role":"高速物攻","note":"高速物攻·BST 535 · 毒 / 飞行双系灵活吃石"},
          {"id":472,"name":"天蝎王","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":30.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["种族510"],"role":"物攻手","note":"物攻手·BST 510 · 地面 / 飞行双系灵活吃石"},
          {"id":279,"name":"大嘴鸥","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族440"],"role":"特攻手","note":"特攻手·BST 440 · 水 / 飞行双系灵活吃石"},
          {"id":334,"name":"七夕青鸟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"龙 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族490"],"role":"双刀输出","note":"双刀输出·BST 490 · 龙 / 飞行双系灵活吃石"},
          {"id":663,"name":"烈箭鹰","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族499"],"role":"高速物攻","note":"高速物攻·BST 499 · 火 / 飞行双系灵活吃石"},
          {"id":561,"name":"象征鸟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.6,"rarity":0,"rarityName":"普通","isMega":false,"isLegend":false,"gems":"超能力 / 飞行","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族490"],"role":"特攻手","note":"特攻手·BST 490 · 超能力 / 飞行双系灵活吃石"},
          {"id":416,"name":"蜂女王","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族474"],"role":"特攻手","note":"特攻手·BST 474 · 虫 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "psychic",
        id: 55501,
        name: "达摩狒狒 (达摩模式)",
        alt: "椰蛋树 / 呆壳兽 / 人造细胞卵 / 呆呆王 / 大宇怪",
        gems: "火 / 超能力",
        ug: 86.8,
        boss: 91.5,
        elite: 91.5,
        tower: 99,
        candy: 99,
        avg: 98.8,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 达摩狒狒 (达摩模式)（罕见宝石 170碎片/颗，综合 98.8）；出场：神兽/精英16场 / 地下4主题 / 联盟4区 / 糖果7系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 达摩狒狒 (达摩模式)（罕见宝石 170碎片/颗，综合 98.8）；出场：神兽/精英16场 / 地下4主题 / 联盟4区 / 糖果7系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"tier":"T0","tierLabel":"T0 核心","score":98.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火 / 超能力","flavor":"涩(特攻)","bossCnt":16,"caveCnt":4,"leagueCnt":4,"candyCnt":7,"shieldRank":56,"blocCnt":2,"modes":["神兽16","洞窟4/6","联盟4/6","糖果7","方块2"],"role":"爆发特攻","note":"洞窟4主题(最高F364) · 神兽/精英16场 · 联盟4区"},
          {"id":103,"name":"椰蛋树","batch":1,"tier":"T0","tierLabel":"T0 核心","score":63.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 超能力","flavor":"涩(特攻)","bossCnt":8,"caveCnt":1,"leagueCnt":2,"candyCnt":2,"shieldRank":null,"blocCnt":5,"modes":["神兽8","洞窟1/6","联盟2/6","糖果2","方块5"],"role":"特攻手","note":"洞窟1主题 · 神兽/精英8场 · 联盟2区"},
          {"id":80,"name":"呆壳兽","batch":1,"tier":"T0","tierLabel":"T0 核心","score":39.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 超能力","flavor":"涩(特攻)","bossCnt":3,"caveCnt":2,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3","洞窟2/6"],"role":"特攻手","note":"洞窟2主题(最高F291) · 特攻手·BST 490 · 水 / 超能力双系灵活吃石"},
          {"id":579,"name":"人造细胞卵","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":39,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"超能力","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽3","洞窟1/6","方块2"],"role":"特攻手","note":"洞窟1主题 · 特攻手·BST 490"},
          {"id":199,"name":"呆呆王","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":36.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":2,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["洞窟2/6"],"role":"特攻手","note":"洞窟2主题 · 特攻手·BST 490 · 水 / 超能力双系灵活吃石"},
          {"id":606,"name":"大宇怪","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":31.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["方块2"],"role":"特攻手","note":"特攻手·BST 485"},
          {"id":518,"name":"梦梦蚀","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":31.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族487"],"role":"特攻手","note":"特攻手·BST 487"},
          {"id":437,"name":"青铜钟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"钢 / 超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"双防铁壁","note":"双防铁壁·BST 500 · 钢 / 超能力双系灵活吃石"},
          {"id":561,"name":"象征鸟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.6,"rarity":0,"rarityName":"普通","isMega":false,"isLegend":false,"gems":"超能力 / 飞行","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族490"],"role":"特攻手","note":"特攻手·BST 490 · 超能力 / 飞行双系灵活吃石"},
          {"id":121,"name":"宝石海星","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族520"],"role":"高速特攻","note":"高速特攻·BST 520 · 水 / 超能力双系灵活吃石"},
          {"id":338,"name":"太阳岩","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"岩石 / 超能力","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族460"],"role":"物攻手","note":"物攻手·BST 460 · 岩石 / 超能力双系灵活吃石"},
          {"id":576,"name":"哥德小姐","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":24.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族490"],"role":"特攻手","note":"特攻手·BST 490"}
        ]
      },
      {
        typeId: "bug",
        id: 589,
        name: "骑士蜗牛",
        alt: "岩殿居蟹 / 蜂女王 / 蜈蚣王 / 铁蚁 / 远古巨蜓",
        gems: "虫 / 钢",
        ug: 51.4,
        boss: 91.3,
        elite: 91.3,
        tower: 41.9,
        candy: 41.9,
        avg: 77.6,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 骑士蜗牛（罕见宝石 170碎片/颗，综合 77.6）；出场：神兽/精英24场 / 地下2主题 / 联盟4区 / 糖果1系 / 方块1场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 骑士蜗牛（罕见宝石 170碎片/颗，综合 77.6）；出场：神兽/精英24场 / 地下2主题 / 联盟4区 / 糖果1系 / 方块1场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":589,"name":"骑士蜗牛","batch":1,"tier":"T0","tierLabel":"T0 核心","score":77.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 钢","flavor":"辣(物攻)","bossCnt":24,"caveCnt":2,"leagueCnt":4,"candyCnt":1,"shieldRank":74,"blocCnt":1,"modes":["神兽24","洞窟2/6","联盟4/6"],"role":"爆发物攻","note":"洞窟2主题(最高F330) · 神兽/精英24场 · 联盟4区"},
          {"id":558,"name":"岩殿居蟹","batch":1,"tier":"T0","tierLabel":"T0 核心","score":28.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 岩石","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族485"],"role":"物攻手","note":"物攻手·BST 485 · 虫 / 岩石双系灵活吃石"},
          {"id":416,"name":"蜂女王","batch":1,"tier":"T0","tierLabel":"T0 核心","score":26.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族474"],"role":"特攻手","note":"特攻手·BST 474 · 虫 / 飞行双系灵活吃石"},
          {"id":545,"name":"蜈蚣王","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":26.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 毒","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族485"],"role":"高速物攻","note":"高速物攻·BST 485 · 虫 / 毒双系灵活吃石"},
          {"id":632,"name":"铁蚁","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":26.1,"rarity":0,"rarityName":"普通","isMega":false,"isLegend":false,"gems":"虫 / 钢","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"物攻手","note":"物攻手·BST 484 · 虫 / 钢双系灵活吃石"},
          {"id":469,"name":"远古巨蜓","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":25.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族515"],"role":"特攻手","note":"特攻手·BST 515 · 虫 / 飞行双系灵活吃石"},
          {"id":284,"name":"雨翅蛾","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":25.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族454"],"role":"特攻手","note":"特攻手·BST 454 · 虫 / 飞行双系灵活吃石"},
          {"id":205,"name":"佛烈托斯","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":24.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 钢","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族465"],"role":"物攻手","note":"物攻手·BST 465 · 虫 / 钢双系灵活吃石"},
          {"id":596,"name":"电蜘蛛","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":24.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族472"],"role":"特攻手","note":"特攻手·BST 472 · 虫 / 电双系灵活吃石"},
          {"id":12,"name":"巴大蝶","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族395"],"role":"特攻手","note":"特攻手·BST 395 · 虫 / 飞行双系灵活吃石"},
          {"id":542,"name":"保姆虫","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 草","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"物攻手","note":"物攻手·BST 500 · 虫 / 草双系灵活吃石"},
          {"id":49,"name":"摩鲁蛾","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":20.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 毒","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族450"],"role":"特攻手","note":"特攻手·BST 450 · 虫 / 毒双系灵活吃石"}
        ]
      },
      {
        typeId: "rock",
        id: 464,
        name: "超甲狂犀",
        alt: "庞岩怪 / 古空棘鱼 / 隆隆岩 / 大朝北鼻 / 树才怪",
        gems: "地面 / 岩石",
        ug: 46.1,
        boss: 86.7,
        elite: 86.7,
        tower: 43.4,
        candy: 43.4,
        avg: 76.6,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 超甲狂犀（罕见宝石 170碎片/颗，综合 76.6）；出场：神兽/精英16场 / 地下2主题 / 联盟2区 / 糖果1系 / 方块5场；本系共收录 11 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超甲狂犀（罕见宝石 170碎片/颗，综合 76.6）；出场：神兽/精英16场 / 地下2主题 / 联盟2区 / 糖果1系 / 方块5场；本系共收录 11 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":464,"name":"超甲狂犀","batch":1,"tier":"T0","tierLabel":"T0 核心","score":76.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面 / 岩石","flavor":"辣(物攻)","bossCnt":16,"caveCnt":2,"leagueCnt":2,"candyCnt":1,"shieldRank":57,"blocCnt":5,"modes":["神兽16","洞窟2/6","联盟2/6","方块5"],"role":"重装物攻","note":"洞窟2主题(最高F316) · 神兽/精英16场 · 联盟2区"},
          {"id":526,"name":"庞岩怪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":59.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"岩石","flavor":"辣(物攻)","bossCnt":14,"caveCnt":1,"leagueCnt":2,"candyCnt":0,"shieldRank":71,"blocCnt":1,"modes":["神兽14","洞窟1/6","联盟2/6"],"role":"爆发物攻","note":"洞窟1主题 · 神兽/精英14场 · 联盟2区"},
          {"id":369,"name":"古空棘鱼","batch":1,"tier":"T0","tierLabel":"T0 核心","score":49.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 岩石","flavor":"辣(物攻)","bossCnt":5,"caveCnt":0,"leagueCnt":2,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽5","联盟2/6"],"role":"物攻手","note":"神兽/精英5场 · 联盟2区"},
          {"id":76,"name":"隆隆岩","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":42.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"岩石 / 地面","flavor":"辣(物攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":2,"modes":["神兽7","方块2"],"role":"物攻手","note":"神兽/精英7场 · 物攻手·BST 495 · 岩石 / 地面双系灵活吃石"},
          {"id":476,"name":"大朝北鼻","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":41.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"岩石 / 钢","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["洞窟1/6","联盟1/6"],"role":"双防铁壁","note":"洞窟1主题 · 双防铁壁·BST 525 · 岩石 / 钢双系灵活吃石"},
          {"id":185,"name":"树才怪","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":39.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"岩石","flavor":"辣(物攻)","bossCnt":9,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽9"],"role":"物攻手","note":"神兽/精英9场 · 物攻手·BST 410"},
          {"id":558,"name":"岩殿居蟹","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":28.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 岩石","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族485"],"role":"物攻手","note":"物攻手·BST 485 · 虫 / 岩石双系灵活吃石"},
          {"id":219,"name":"熔岩蜗牛","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"火 / 岩石","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族430"],"role":"特攻手","note":"特攻手·BST 430 · 火 / 岩石双系灵活吃石"},
          {"id":338,"name":"太阳岩","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"岩石 / 超能力","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族460"],"role":"物攻手","note":"物攻手·BST 460 · 岩石 / 超能力双系灵活吃石"},
          {"id":337,"name":"月石","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":24.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"岩石 / 超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族460"],"role":"特攻手","note":"特攻手·BST 460 · 岩石 / 超能力双系灵活吃石"},
          {"id":222,"name":"太阳珊瑚","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":19.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 岩石","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族410"],"role":"特攻手","note":"特攻手·BST 410 · 水 / 岩石双系灵活吃石"}
        ]
      },
      {
        typeId: "ghost",
        id: 609,
        name: "水晶灯火灵",
        alt: "泥偶巨人 / 朽木妖 / 胖嘟嘟 / 黑夜魔灵 / 诅咒娃娃",
        gems: "幽灵 / 火",
        ug: 43.4,
        boss: 90.5,
        elite: 90.5,
        tower: 43.3,
        candy: 43.3,
        avg: 68.4,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 水晶灯火灵（罕见宝石 170碎片/颗，综合 68.4）；出场：神兽/精英14场 / 地下2主题 / 联盟0区 / 糖果1系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 水晶灯火灵（罕见宝石 170碎片/颗，综合 68.4）；出场：神兽/精英14场 / 地下2主题 / 联盟0区 / 糖果1系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":609,"name":"水晶灯火灵","batch":1,"tier":"T0","tierLabel":"T0 核心","score":68.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"幽灵 / 火","flavor":"涩(特攻)","bossCnt":14,"caveCnt":2,"leagueCnt":0,"candyCnt":1,"shieldRank":50,"blocCnt":2,"modes":["神兽14","洞窟2/6","方块2"],"role":"爆发特攻","note":"洞窟2主题(最高F322) · 神兽/精英14场"},
          {"id":623,"name":"泥偶巨人","batch":1,"tier":"T0","tierLabel":"T0 核心","score":54.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面 / 幽灵","flavor":"辣(物攻)","bossCnt":10,"caveCnt":2,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":3,"modes":["神兽10","洞窟2/6","方块3"],"role":"物攻手","note":"洞窟2主题(最高F304) · 神兽/精英10场 · 方块3首领"},
          {"id":709,"name":"朽木妖","batch":1,"tier":"T0","tierLabel":"T0 核心","score":40.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"幽灵 / 草","flavor":"辣(物攻)","bossCnt":4,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽4","联盟1/6"],"role":"物攻手","note":"物攻手·BST 474 · 幽灵 / 草双系灵活吃石"},
          {"id":593,"name":"胖嘟嘟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":35.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 幽灵","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["洞窟1/6"],"role":"特攻手","note":"洞窟1主题 · 特攻手·BST 480 · 水 / 幽灵双系灵活吃石"},
          {"id":477,"name":"黑夜魔灵","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":33.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"幽灵","flavor":"辣(物攻)","bossCnt":5,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽5"],"role":"双防铁壁","note":"神兽/精英5场 · 双防铁壁·BST 525"},
          {"id":354,"name":"诅咒娃娃","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":27.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"幽灵","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["种族455"],"role":"物攻手","note":"物攻手·BST 455"},
          {"id":478,"name":"雪妖女","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":26.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"冰 / 幽灵","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"双刀输出","note":"双刀输出·BST 480 · 冰 / 幽灵双系灵活吃石"},
          {"id":563,"name":"迭失棺","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":23.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"幽灵","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族483"],"role":"特攻手","note":"特攻手·BST 483"},
          {"id":426,"name":"随风球","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"幽灵 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族498"],"role":"双刀输出","note":"双刀输出·BST 498 · 幽灵 / 飞行双系灵活吃石"},
          {"id":429,"name":"梦妖魔","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"幽灵","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族495"],"role":"特攻手","note":"特攻手·BST 495"},
          {"id":302,"name":"勾魂眼","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":19.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"恶 / 幽灵","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族380"],"role":"物攻手","note":"物攻手·BST 380 · 恶 / 幽灵双系灵活吃石"},
          {"id":292,"name":"脱壳忍者","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":10.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 幽灵","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族236"],"role":"物攻手","note":"物攻手·BST 236 · 虫 / 幽灵双系灵活吃石"}
        ]
      },
      {
        typeId: "dragon",
        id: 621,
        name: "赤面龙",
        alt: "毒藻龙 / 刺龙王 / 沙漠蜻蜓 / 七夕青鸟",
        gems: "龙",
        ug: 16.4,
        boss: 30.2,
        elite: 30.2,
        tower: 36.9,
        candy: 36.9,
        avg: 33.9,
        days15: 7.5,
        gemCost15: 2550,
        reason: "v0.6.292 首选 赤面龙（罕见宝石 170碎片/颗，综合 33.9）；出场：神兽/精英2场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块0场；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 赤面龙（罕见宝石 170碎片/颗，综合 33.9）；出场：神兽/精英2场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块0场；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":621,"name":"赤面龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":33.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"龙","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"物攻手","note":"物攻手·BST 485"},
          {"id":691,"name":"毒藻龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":33,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 龙","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽3"],"role":"特攻手","note":"特攻手·BST 494 · 毒 / 龙双系灵活吃石"},
          {"id":230,"name":"刺龙王","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 龙","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"双刀输出","note":"双刀输出·BST 540 · 水 / 龙双系灵活吃石"},
          {"id":330,"name":"沙漠蜻蜓","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面 / 龙","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族520"],"role":"物攻手","note":"物攻手·BST 520 · 地面 / 龙双系灵活吃石"},
          {"id":334,"name":"七夕青鸟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"龙 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族490"],"role":"双刀输出","note":"双刀输出·BST 490 · 龙 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "dark",
        id: 675,
        name: "霸道熊猫",
        alt: "劈斩司令 / 玛狃拉 / 头巾混混 / 流氓鳄 / 坦克臭鼬",
        gems: "格斗 / 恶",
        ug: 29.7,
        boss: 77.5,
        elite: 77.5,
        tower: 42.2,
        candy: 42.2,
        avg: 64.8,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 霸道熊猫（罕见宝石 170碎片/颗，综合 64.8）；出场：神兽/精英15场 / 地下1主题 / 联盟2区 / 糖果1系 / 方块4场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 霸道熊猫（罕见宝石 170碎片/颗，综合 64.8）；出场：神兽/精英15场 / 地下1主题 / 联盟2区 / 糖果1系 / 方块4场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":675,"name":"霸道熊猫","batch":1,"tier":"T0","tierLabel":"T0 核心","score":64.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"格斗 / 恶","flavor":"辣(物攻)","bossCnt":15,"caveCnt":1,"leagueCnt":2,"candyCnt":1,"shieldRank":null,"blocCnt":4,"modes":["神兽15","洞窟1/6","联盟2/6","方块4"],"role":"物攻手","note":"洞窟1主题 · 神兽/精英15场 · 联盟2区"},
          {"id":625,"name":"劈斩司令","batch":1,"tier":"T0","tierLabel":"T0 核心","score":49.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"恶 / 钢","flavor":"辣(物攻)","bossCnt":12,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["神兽12","洞窟1/6"],"role":"物攻手","note":"洞窟1主题 · 神兽/精英12场"},
          {"id":461,"name":"玛狃拉","batch":1,"tier":"T0","tierLabel":"T0 核心","score":47.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"恶 / 冰","flavor":"辣(物攻)","bossCnt":18,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽18"],"role":"高速物攻","note":"神兽/精英18场 · 高速物攻·BST 510 · 恶 / 冰双系灵活吃石"},
          {"id":560,"name":"头巾混混","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"恶 / 格斗","flavor":"辣(物攻)","bossCnt":2,"caveCnt":1,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2","洞窟1/6","联盟1/6"],"role":"双防铁壁","note":"洞窟1主题 · 双防铁壁·BST 488 · 恶 / 格斗双系灵活吃石"},
          {"id":553,"name":"流氓鳄","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":39.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"地面 / 恶","flavor":"辣(物攻)","bossCnt":11,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽11"],"role":"物攻手","note":"神兽/精英11场 · 物攻手·BST 519 · 地面 / 恶双系灵活吃石"},
          {"id":435,"name":"坦克臭鼬","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":38,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 恶","flavor":"辣(物攻)","bossCnt":8,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽8"],"role":"物攻手","note":"神兽/精英8场 · 物攻手·BST 479 · 毒 / 恶双系灵活吃石"},
          {"id":430,"name":"乌鸦头头","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":37.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"恶 / 飞行","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":4,"modes":["方块4"],"role":"物攻手","note":"方块4首领 · 物攻手·BST 505 · 恶 / 飞行双系灵活吃石"},
          {"id":332,"name":"梦歌仙人掌","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":33.3,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 恶","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":3,"modes":["神兽2","方块3"],"role":"特攻手","note":"方块3首领 · 特攻手·BST 475 · 草 / 恶双系灵活吃石"},
          {"id":275,"name":"狡猾天狗","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 恶","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"双刀输出","note":"双刀输出·BST 480 · 草 / 恶双系灵活吃石"},
          {"id":359,"name":"阿勃梭鲁","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.5,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"恶","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":1,"modes":["神兽2"],"role":"物攻手","note":"物攻手·BST 465"},
          {"id":452,"name":"龙王蝎","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"毒 / 恶","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"物攻手","note":"物攻手·BST 500 · 毒 / 恶双系灵活吃石"},
          {"id":342,"name":"铁螯龙虾","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 恶","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族468"],"role":"物攻手","note":"物攻手·BST 468 · 水 / 恶双系灵活吃石"}
        ]
      },
      {
        typeId: "steel",
        id: 462,
        name: "自爆磁怪",
        alt: "骑士蜗牛 / 劈斩司令 / 坚果哑铃 / 大朝北鼻 / 盔甲鸟",
        gems: "电 / 钢",
        ug: 54.1,
        boss: 85.4,
        elite: 85.4,
        tower: 68.8,
        candy: 68.8,
        avg: 79.9,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 自爆磁怪（罕见宝石 170碎片/颗，综合 79.9）；出场：神兽/精英14场 / 地下2主题 / 联盟5区 / 糖果4系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 自爆磁怪（罕见宝石 170碎片/颗，综合 79.9）；出场：神兽/精英14场 / 地下2主题 / 联盟5区 / 糖果4系 / 方块2场；本系共收录 12 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":462,"name":"自爆磁怪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":79.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"电 / 钢","flavor":"涩(特攻)","bossCnt":14,"caveCnt":2,"leagueCnt":5,"candyCnt":4,"shieldRank":null,"blocCnt":2,"modes":["神兽14","洞窟2/6","联盟5/6","糖果4","方块2"],"role":"特攻手","note":"洞窟2主题(最高F356) · 神兽/精英14场 · 联盟5区"},
          {"id":589,"name":"骑士蜗牛","batch":1,"tier":"T0","tierLabel":"T0 核心","score":77.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 钢","flavor":"辣(物攻)","bossCnt":24,"caveCnt":2,"leagueCnt":4,"candyCnt":1,"shieldRank":74,"blocCnt":1,"modes":["神兽24","洞窟2/6","联盟4/6"],"role":"爆发物攻","note":"洞窟2主题(最高F330) · 神兽/精英24场 · 联盟4区"},
          {"id":625,"name":"劈斩司令","batch":1,"tier":"T0","tierLabel":"T0 核心","score":49.1,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"恶 / 钢","flavor":"辣(物攻)","bossCnt":12,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":1,"modes":["神兽12","洞窟1/6"],"role":"物攻手","note":"洞窟1主题 · 神兽/精英12场"},
          {"id":598,"name":"坚果哑铃","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":45,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 钢","flavor":"辣(物攻)","bossCnt":4,"caveCnt":1,"leagueCnt":2,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽4","洞窟1/6","联盟2/6"],"role":"双防铁壁","note":"洞窟1主题 · 联盟2区"},
          {"id":476,"name":"大朝北鼻","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":41.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"岩石 / 钢","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":1,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["洞窟1/6","联盟1/6"],"role":"双防铁壁","note":"洞窟1主题 · 双防铁壁·BST 525 · 岩石 / 钢双系灵活吃石"},
          {"id":227,"name":"盔甲鸟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":31.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"钢 / 飞行","flavor":"辣(物攻)","bossCnt":0,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["洞窟1/6"],"role":"物攻手","note":"洞窟1主题 · 物攻手·BST 465 · 钢 / 飞行双系灵活吃石"},
          {"id":601,"name":"齿轮怪","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":31,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"钢","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"物攻手","note":"物攻手·BST 520"},
          {"id":437,"name":"青铜钟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"钢 / 超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族500"],"role":"双防铁壁","note":"双防铁壁·BST 500 · 钢 / 超能力双系灵活吃石"},
          {"id":632,"name":"铁蚁","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":26.1,"rarity":0,"rarityName":"普通","isMega":false,"isLegend":false,"gems":"虫 / 钢","flavor":"辣(物攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"物攻手","note":"物攻手·BST 484 · 虫 / 钢双系灵活吃石"},
          {"id":205,"name":"佛烈托斯","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":24.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 钢","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族465"],"role":"物攻手","note":"物攻手·BST 465 · 虫 / 钢双系灵活吃石"},
          {"id":303,"name":"大嘴娃","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":22.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"钢 / 妖精","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族380"],"role":"物攻手","note":"物攻手·BST 380 · 钢 / 妖精双系灵活吃石"},
          {"id":41302,"name":"结草贵妇（垃圾蓑衣）","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":20.6,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"虫 / 钢","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族424"],"role":"特攻手","note":"特攻手·BST 424 · 虫 / 钢双系灵活吃石"}
        ]
      },
      {
        typeId: "fairy",
        id: 210,
        name: "布鲁皇",
        alt: "皮可西 / 风妖精 / 魔墙人偶 / 大嘴娃 / 玛力露丽",
        gems: "妖精",
        ug: 16.5,
        boss: 27.2,
        elite: 27.2,
        tower: 30.5,
        candy: 30.5,
        avg: 30.4,
        days15: 7.5,
        gemCost15: 2550,
        reason: "v0.6.292 首选 布鲁皇（罕见宝石 170碎片/颗，综合 30.4）；出场：神兽/精英1场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块0场；本系共收录 7 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 布鲁皇（罕见宝石 170碎片/颗，综合 30.4）；出场：神兽/精英1场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块0场；本系共收录 7 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":210,"name":"布鲁皇","batch":1,"tier":"T0","tierLabel":"T0 核心","score":30.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"妖精","flavor":"辣(物攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族450"],"role":"物攻手","note":"物攻手·BST 450"},
          {"id":36,"name":"皮可西","batch":1,"tier":"T0","tierLabel":"T0 核心","score":26.9,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族483"],"role":"特攻手","note":"特攻手·BST 483"},
          {"id":547,"name":"风妖精","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":25.7,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"草 / 妖精","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族480"],"role":"高速特攻","note":"高速特攻·BST 480 · 草 / 妖精双系灵活吃石"},
          {"id":122,"name":"魔墙人偶","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":24.2,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"超能力 / 妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族460"],"role":"特攻手","note":"特攻手·BST 460 · 超能力 / 妖精双系灵活吃石"},
          {"id":303,"name":"大嘴娃","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":22.4,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"钢 / 妖精","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族380"],"role":"物攻手","note":"物攻手·BST 380 · 钢 / 妖精双系灵活吃石"},
          {"id":184,"name":"玛力露丽","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"水 / 妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族420"],"role":"特攻手","note":"特攻手·BST 420 · 水 / 妖精双系灵活吃石"},
          {"id":40,"name":"胖可丁","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":20.8,"rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"gems":"一般 / 妖精","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族435"],"role":"双刀输出","note":"双刀输出·BST 435 · 一般 / 妖精双系灵活吃石"}
        ]
      }
    ],
    mega: [
      {
        typeId: "normal",
        id: 74281,
        name: "超级长耳兔",
        alt: "超级袋兽 / 超级大比鸟 / 超级差不多娃娃",
        gems: "一般 / 格斗",
        ug: 17.9,
        boss: 26.5,
        elite: 26.5,
        tower: 31.2,
        candy: 31.2,
        avg: 30.5,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 超级长耳兔（罕见宝石 170碎片/颗，综合 30.5）；出场：神兽/精英0场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块0场；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超级长耳兔（罕见宝石 170碎片/颗，综合 30.5）；出场：神兽/精英0场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块0场；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":74281,"name":"超级长耳兔","batch":1,"tier":"T0","tierLabel":"T0 核心","score":30.5,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"一般 / 格斗","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":61,"blocCnt":0,"modes":["种族580"],"role":"高速物攻","note":"Mega(罕见宝石) · 高速物攻·BST 580 · 一般 / 格斗双系灵活吃石"},
          {"id":71151,"name":"超级袋兽","batch":1,"tier":"T0","tierLabel":"T0 核心","score":30,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"一般","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族590"],"role":"物攻手","note":"Mega(罕见宝石) · 物攻手·BST 590"},
          {"id":70181,"name":"超级大比鸟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":27.9,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"一般 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":67,"blocCnt":0,"modes":["种族579"],"role":"高速特攻","note":"Mega(罕见宝石) · 高速特攻·BST 579 · 一般 / 飞行双系灵活吃石"},
          {"id":75311,"name":"超级差不多娃娃","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":24,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"一般 / 妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族545"],"role":"双防铁壁","note":"Mega(稀有宝石) · 双防铁壁·BST 545 · 一般 / 妖精双系灵活吃石"}
        ]
      },
      {
        typeId: "fire",
        id: 73831,
        name: "原始固拉多",
        alt: "超级喷火龙Y / 超级喷火驼 / 超级火焰鸡 / 超级喷火龙X / 超级黑鲁加",
        gems: "地面 / 火",
        ug: 94.6,
        boss: 92.3,
        elite: 92.3,
        tower: 99.8,
        candy: 99.8,
        avg: 92.5,
        days15: null,
        gemCost15: null,
        reason: "v0.6.292 首选 原始固拉多（至尊宝石(晶洞/团本)，综合 92.5）；出场：神兽/精英16场 / 地下6主题 / 联盟1区 / 糖果10系 / 方块4场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 原始固拉多（至尊宝石(晶洞/团本)，综合 92.5）；出场：神兽/精英16场 / 地下6主题 / 联盟1区 / 糖果10系 / 方块4场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":73831,"name":"原始固拉多","batch":1,"tier":"T0","tierLabel":"T0 核心","score":92.5,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"地面 / 火","flavor":"辣(物攻)","bossCnt":16,"caveCnt":6,"leagueCnt":1,"candyCnt":10,"shieldRank":6,"blocCnt":4,"modes":["神兽16","洞窟6/6","联盟1/6","糖果10","破盾#6","方块4"],"role":"双刀输出","note":"至尊宝石(晶洞/团本专属) · 洞窟6主题(最高F371) · 神兽/精英16场"},
          {"id":70062,"name":"超级喷火龙Y","batch":1,"tier":"T0","tierLabel":"T0 核心","score":54.4,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"火 / 飞行","flavor":"涩(特攻)","bossCnt":6,"caveCnt":1,"leagueCnt":1,"candyCnt":1,"shieldRank":25,"blocCnt":0,"modes":["神兽6","洞窟1/6","联盟1/6","破盾#25"],"role":"爆发特攻","note":"Mega(稀有宝石) · 洞窟1主题 · 神兽/精英6场"},
          {"id":73231,"name":"超级喷火驼","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":51.1,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"火 / 地面","flavor":"涩(特攻)","bossCnt":7,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":49,"blocCnt":3,"modes":["神兽7","洞窟1/6","方块3"],"role":"爆发特攻","note":"Mega(罕见宝石) · 洞窟1主题 · 神兽/精英7场"},
          {"id":72571,"name":"超级火焰鸡","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":49.7,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"火 / 格斗","flavor":"辣(物攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":24,"blocCnt":0,"modes":["神兽7","破盾#24"],"role":"爆发物攻","note":"Mega(稀有宝石) · 神兽/精英7场"},
          {"id":70061,"name":"超级喷火龙X","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":38.4,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"火 / 龙","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"双刀输出","note":"Mega(稀有宝石) · 双刀输出·BST 634 · 火 / 龙双系灵活吃石"},
          {"id":72291,"name":"超级黑鲁加","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":38.4,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"恶 / 火","flavor":"涩(特攻)","bossCnt":2,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":53,"blocCnt":0,"modes":["神兽2","洞窟1/6"],"role":"高速特攻","note":"Mega(稀有宝石) · 洞窟1主题"}
        ]
      },
      {
        typeId: "water",
        id: 73821,
        name: "原始盖欧卡",
        alt: "超级暴鲤龙 / 超级巨沼怪 / 超级呆壳兽 / 超级水箭龟 / 超级巨牙鲨",
        gems: "水",
        ug: 92.9,
        boss: 93.3,
        elite: 93.3,
        tower: 99.8,
        candy: 99.8,
        avg: 98.8,
        days15: null,
        gemCost15: null,
        reason: "v0.6.292 首选 原始盖欧卡（至尊宝石(晶洞/团本)，综合 98.8）；出场：神兽/精英13场 / 地下5主题 / 联盟4区 / 糖果9系 / 方块4场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 原始盖欧卡（至尊宝石(晶洞/团本)，综合 98.8）；出场：神兽/精英13场 / 地下5主题 / 联盟4区 / 糖果9系 / 方块4场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":73821,"name":"原始盖欧卡","batch":1,"tier":"T0","tierLabel":"T0 核心","score":98.8,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"水","flavor":"涩(特攻)","bossCnt":13,"caveCnt":5,"leagueCnt":4,"candyCnt":9,"shieldRank":5,"blocCnt":4,"modes":["神兽13","洞窟5/6","联盟4/6","糖果9","破盾#5","方块4"],"role":"爆发特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟5主题(最高F371) · 神兽/精英13场"},
          {"id":71301,"name":"超级暴鲤龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":65,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"水 / 恶","flavor":"辣(物攻)","bossCnt":10,"caveCnt":2,"leagueCnt":3,"candyCnt":3,"shieldRank":26,"blocCnt":0,"modes":["神兽10","洞窟2/6","联盟3/6","糖果3","破盾#26"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟2主题(最高F358) · 神兽/精英10场"},
          {"id":72601,"name":"超级巨沼怪","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":50.5,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"水 / 地面","flavor":"辣(物攻)","bossCnt":4,"caveCnt":2,"leagueCnt":0,"candyCnt":4,"shieldRank":36,"blocCnt":0,"modes":["神兽4","洞窟2/6","糖果4"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟2主题(最高F365)"},
          {"id":70801,"name":"超级呆壳兽","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":46.4,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"水 / 超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":2,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["洞窟2/6"],"role":"特攻手","note":"Mega(罕见宝石) · 洞窟2主题(最高F366)"},
          {"id":70091,"name":"超级水箭龟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":35,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"水","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":62,"blocCnt":0,"modes":["洞窟1/6"],"role":"双防铁壁","note":"Mega(稀有宝石) · 洞窟1主题"},
          {"id":73191,"name":"超级巨牙鲨","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":25.6,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"水 / 恶","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":55,"blocCnt":0,"modes":["种族560"],"role":"双刀输出","note":"Mega(罕见宝石) · 双刀输出·BST 560 · 水 / 恶双系灵活吃石"}
        ]
      },
      {
        typeId: "electric",
        id: 71811,
        name: "超级电龙",
        alt: "超级雷电兽",
        gems: "电 / 龙",
        ug: 56.5,
        boss: 82.1,
        elite: 82.1,
        tower: 61.5,
        candy: 61.5,
        avg: 69.1,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 超级电龙（稀有宝石 340碎片/颗，综合 69.1）；出场：神兽/精英11场 / 地下3主题 / 联盟1区 / 糖果3系 / 方块2场。",
        note: "v0.6.292 首选 超级电龙（稀有宝石 340碎片/颗，综合 69.1）；出场：神兽/精英11场 / 地下3主题 / 联盟1区 / 糖果3系 / 方块2场。",
        candidates: [
          {"id":71811,"name":"超级电龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":69.1,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"电 / 龙","flavor":"涩(特攻)","bossCnt":11,"caveCnt":3,"leagueCnt":1,"candyCnt":3,"shieldRank":16,"blocCnt":2,"modes":["神兽11","洞窟3/6","联盟1/6","糖果3","破盾#16","方块2"],"role":"爆发特攻","note":"Mega(稀有宝石) · 洞窟3主题(最高F370) · 神兽/精英11场"},
          {"id":73101,"name":"超级雷电兽","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":27.1,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"电","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":68,"blocCnt":1,"modes":["种族575"],"role":"高速特攻","note":"Mega(罕见宝石) · 高速特攻·BST 575"}
        ]
      },
      {
        typeId: "grass",
        id: 74601,
        name: "超级暴雪王",
        alt: "超级妙蛙花 / 超级蜥蜴王",
        gems: "草 / 冰",
        ug: 30.9,
        boss: 77.2,
        elite: 77.2,
        tower: 31,
        candy: 31,
        avg: 50.2,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 超级暴雪王（罕见宝石 170碎片/颗，综合 50.2）；出场：神兽/精英15场 / 地下1主题 / 联盟0区 / 糖果0系 / 方块0场。",
        note: "v0.6.292 首选 超级暴雪王（罕见宝石 170碎片/颗，综合 50.2）；出场：神兽/精英15场 / 地下1主题 / 联盟0区 / 糖果0系 / 方块0场。",
        candidates: [
          {"id":74601,"name":"超级暴雪王","batch":1,"tier":"T0","tierLabel":"T0 核心","score":50.2,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"草 / 冰","flavor":"涩(特攻)","bossCnt":15,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":77,"blocCnt":0,"modes":["神兽15","洞窟1/6"],"role":"双刀输出","note":"Mega(罕见宝石) · 洞窟1主题 · 神兽/精英15场"},
          {"id":70031,"name":"超级妙蛙花","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.3,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["神兽7","糖果2"],"role":"双防铁壁","note":"Mega(稀有宝石) · 神兽/精英7场"},
          {"id":72541,"name":"超级蜥蜴王","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.8,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"草 / 龙","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":45,"blocCnt":2,"modes":["神兽3","方块2"],"role":"高速特攻","note":"Mega(稀有宝石) · 高速特攻·BST 630 · 草 / 龙双系灵活吃石"}
        ]
      },
      {
        typeId: "ice",
        id: 74601,
        name: "超级暴雪王",
        alt: "超级冰鬼护",
        gems: "草 / 冰",
        ug: 30.9,
        boss: 77.2,
        elite: 77.2,
        tower: 31,
        candy: 31,
        avg: 50.2,
        days15: 6,
        gemCost15: 2550,
        reason: "v0.6.292 首选 超级暴雪王（罕见宝石 170碎片/颗，综合 50.2）；出场：神兽/精英15场 / 地下1主题 / 联盟0区 / 糖果0系 / 方块0场。",
        note: "v0.6.292 首选 超级暴雪王（罕见宝石 170碎片/颗，综合 50.2）；出场：神兽/精英15场 / 地下1主题 / 联盟0区 / 糖果0系 / 方块0场。",
        candidates: [
          {"id":74601,"name":"超级暴雪王","batch":1,"tier":"T0","tierLabel":"T0 核心","score":50.2,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"草 / 冰","flavor":"涩(特攻)","bossCnt":15,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":77,"blocCnt":0,"modes":["神兽15","洞窟1/6"],"role":"双刀输出","note":"Mega(罕见宝石) · 洞窟1主题 · 神兽/精英15场"},
          {"id":73621,"name":"超级冰鬼护","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":30,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"冰","flavor":"涩(特攻)","bossCnt":5,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽5"],"role":"特攻手","note":"Mega(罕见宝石) · 神兽/精英5场"}
        ]
      },
      {
        typeId: "fighting",
        id: 71501,
        name: "超级超梦X",
        alt: "超级赫拉克罗斯 / 超级火焰鸡 / 超级艾路雷朵 / 超级路卡利欧 / 超级长耳兔",
        gems: "超能力 / 格斗",
        ug: 86.7,
        boss: 90.2,
        elite: 90.2,
        tower: 98,
        candy: 98,
        avg: 87.8,
        days15: null,
        gemCost15: null,
        reason: "v0.6.292 首选 超级超梦X（至尊宝石(晶洞/团本)，综合 87.8）；出场：神兽/精英14场 / 地下5主题 / 联盟0区 / 糖果8系 / 方块3场；本系共收录 7 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超级超梦X（至尊宝石(晶洞/团本)，综合 87.8）；出场：神兽/精英14场 / 地下5主题 / 联盟0区 / 糖果8系 / 方块3场；本系共收录 7 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":71501,"name":"超级超梦X","batch":1,"tier":"T0","tierLabel":"T0 核心","score":87.8,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"超能力 / 格斗","flavor":"辣(物攻)","bossCnt":14,"caveCnt":5,"leagueCnt":0,"candyCnt":8,"shieldRank":2,"blocCnt":3,"modes":["神兽14","洞窟5/6","糖果8","破盾#2","方块3"],"role":"高速物攻","note":"至尊宝石(晶洞/团本专属) · 洞窟5主题(最高F365) · 神兽/精英14场"},
          {"id":72141,"name":"超级赫拉克罗斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":73.4,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"虫 / 格斗","flavor":"辣(物攻)","bossCnt":20,"caveCnt":2,"leagueCnt":1,"candyCnt":2,"shieldRank":3,"blocCnt":4,"modes":["神兽20","洞窟2/6","联盟1/6","糖果2","破盾#3","方块4"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟2主题(最高F364) · 神兽/精英20场"},
          {"id":72571,"name":"超级火焰鸡","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":49.7,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"火 / 格斗","flavor":"辣(物攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":24,"blocCnt":0,"modes":["神兽7","破盾#24"],"role":"爆发物攻","note":"Mega(稀有宝石) · 神兽/精英7场"},
          {"id":74751,"name":"超级艾路雷朵","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":44.5,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"超能力 / 格斗","flavor":"辣(物攻)","bossCnt":6,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":15,"blocCnt":0,"modes":["神兽6","洞窟1/6","破盾#15"],"role":"高速物攻","note":"Mega(稀有宝石) · 洞窟1主题 · 神兽/精英6场"},
          {"id":74481,"name":"超级路卡利欧","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":41.5,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"格斗 / 钢","flavor":"辣(物攻)","bossCnt":8,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":46,"blocCnt":0,"modes":["神兽8","联盟1/6"],"role":"双刀输出","note":"Mega(稀有宝石) · 神兽/精英8场"},
          {"id":74281,"name":"超级长耳兔","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30.5,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"一般 / 格斗","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":61,"blocCnt":0,"modes":["种族580"],"role":"高速物攻","note":"Mega(罕见宝石) · 高速物攻·BST 580 · 一般 / 格斗双系灵活吃石"},
          {"id":73081,"name":"超级恰雷姆","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":22.8,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"格斗 / 超能力","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族510"],"role":"物攻手","note":"Mega(罕见宝石) · 物攻手·BST 510 · 格斗 / 超能力双系灵活吃石"}
        ]
      },
      {
        typeId: "poison",
        id: 70031,
        name: "超级妙蛙花",
        alt: "超级耿鬼 / 超级大针蜂",
        gems: "草 / 毒",
        ug: 30.2,
        boss: 51.4,
        elite: 51.4,
        tower: 52,
        candy: 52,
        avg: 43.3,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 超级妙蛙花（稀有宝石 340碎片/颗，综合 43.3）；出场：神兽/精英7场 / 地下0主题 / 联盟0区 / 糖果2系 / 方块0场。",
        note: "v0.6.292 首选 超级妙蛙花（稀有宝石 340碎片/颗，综合 43.3）；出场：神兽/精英7场 / 地下0主题 / 联盟0区 / 糖果2系 / 方块0场。",
        candidates: [
          {"id":70031,"name":"超级妙蛙花","batch":1,"tier":"T0","tierLabel":"T0 核心","score":43.3,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"草 / 毒","flavor":"涩(特攻)","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"shieldRank":null,"blocCnt":0,"modes":["神兽7","糖果2"],"role":"双防铁壁","note":"Mega(稀有宝石) · 神兽/精英7场"},
          {"id":70941,"name":"超级耿鬼","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.3,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"幽灵 / 毒","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":13,"blocCnt":0,"modes":["破盾#13"],"role":"高速特攻","note":"Mega(稀有宝石) · 高速特攻·BST 600 · 幽灵 / 毒双系灵活吃石"},
          {"id":70151,"name":"超级大针蜂","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":21.5,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"虫 / 毒","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":41,"blocCnt":0,"modes":["种族495"],"role":"高速物攻","note":"Mega(罕见宝石) · 高速物攻·BST 495 · 虫 / 毒双系灵活吃石"}
        ]
      },
      {
        typeId: "ground",
        id: 73831,
        name: "原始固拉多",
        alt: "超级烈咬陆鲨 / 超级大钢蛇 / 超级喷火驼 / 超级巨沼怪",
        gems: "地面 / 火",
        ug: 94.6,
        boss: 92.3,
        elite: 92.3,
        tower: 99.8,
        candy: 99.8,
        avg: 92.5,
        days15: null,
        gemCost15: null,
        reason: "v0.6.292 首选 原始固拉多（至尊宝石(晶洞/团本)，综合 92.5）；出场：神兽/精英16场 / 地下6主题 / 联盟1区 / 糖果10系 / 方块4场；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 原始固拉多（至尊宝石(晶洞/团本)，综合 92.5）；出场：神兽/精英16场 / 地下6主题 / 联盟1区 / 糖果10系 / 方块4场；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":73831,"name":"原始固拉多","batch":1,"tier":"T0","tierLabel":"T0 核心","score":92.5,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"地面 / 火","flavor":"辣(物攻)","bossCnt":16,"caveCnt":6,"leagueCnt":1,"candyCnt":10,"shieldRank":6,"blocCnt":4,"modes":["神兽16","洞窟6/6","联盟1/6","糖果10","破盾#6","方块4"],"role":"双刀输出","note":"至尊宝石(晶洞/团本专属) · 洞窟6主题(最高F371) · 神兽/精英16场"},
          {"id":74451,"name":"超级烈咬陆鲨","batch":1,"tier":"T0","tierLabel":"T0 核心","score":72,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"龙 / 地面","flavor":"辣(物攻)","bossCnt":12,"caveCnt":3,"leagueCnt":1,"candyCnt":7,"shieldRank":11,"blocCnt":1,"modes":["神兽12","洞窟3/6","联盟1/6","糖果7","破盾#11"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟3主题(最高F366) · 神兽/精英12场"},
          {"id":72081,"name":"超级大钢蛇","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":52,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"钢 / 地面","flavor":"辣(物攻)","bossCnt":5,"caveCnt":3,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽5","洞窟3/6"],"role":"物攻手","note":"Mega(稀有宝石) · 洞窟3主题(最高F363) · 神兽/精英5场"},
          {"id":73231,"name":"超级喷火驼","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":51.1,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"火 / 地面","flavor":"涩(特攻)","bossCnt":7,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":49,"blocCnt":3,"modes":["神兽7","洞窟1/6","方块3"],"role":"爆发特攻","note":"Mega(罕见宝石) · 洞窟1主题 · 神兽/精英7场"},
          {"id":72601,"name":"超级巨沼怪","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":50.5,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"水 / 地面","flavor":"辣(物攻)","bossCnt":4,"caveCnt":2,"leagueCnt":0,"candyCnt":4,"shieldRank":36,"blocCnt":0,"modes":["神兽4","洞窟2/6","糖果4"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟2主题(最高F365)"}
        ]
      },
      {
        typeId: "flying",
        id: 73841,
        name: "超级烈空坐",
        alt: "超级喷火龙Y / 超级暴飞龙 / 超级化石翼龙 / 超级凯罗斯 / 超级大比鸟",
        gems: "龙 / 飞行",
        ug: 94.5,
        boss: 70.4,
        elite: 70.4,
        tower: 87.5,
        candy: 87.5,
        avg: 78.3,
        days15: null,
        gemCost15: null,
        reason: "v0.6.292 首选 超级烈空坐（至尊宝石(晶洞/团本)，综合 78.3）；出场：神兽/精英10场 / 地下5主题 / 联盟0区 / 糖果5系 / 方块0场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超级烈空坐（至尊宝石(晶洞/团本)，综合 78.3）；出场：神兽/精英10场 / 地下5主题 / 联盟0区 / 糖果5系 / 方块0场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":73841,"name":"超级烈空坐","batch":1,"tier":"T0","tierLabel":"T0 核心","score":78.3,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 飞行","flavor":"涩(特攻)","bossCnt":10,"caveCnt":5,"leagueCnt":0,"candyCnt":5,"shieldRank":4,"blocCnt":0,"modes":["神兽10","洞窟5/6","糖果5","破盾#4"],"role":"双刀输出","note":"至尊宝石(晶洞/团本专属) · 洞窟5主题(最高F365) · 神兽/精英10场"},
          {"id":70062,"name":"超级喷火龙Y","batch":1,"tier":"T0","tierLabel":"T0 核心","score":54.4,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"火 / 飞行","flavor":"涩(特攻)","bossCnt":6,"caveCnt":1,"leagueCnt":1,"candyCnt":1,"shieldRank":25,"blocCnt":0,"modes":["神兽6","洞窟1/6","联盟1/6","破盾#25"],"role":"爆发特攻","note":"Mega(稀有宝石) · 洞窟1主题 · 神兽/精英6场"},
          {"id":73731,"name":"超级暴飞龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":45.8,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"龙 / 飞行","flavor":"辣(物攻)","bossCnt":3,"caveCnt":3,"leagueCnt":0,"candyCnt":3,"shieldRank":43,"blocCnt":0,"modes":["神兽3","洞窟3/6","糖果3"],"role":"高速物攻","note":"Mega(稀有宝石) · 洞窟3主题(最高F353)"},
          {"id":71421,"name":"超级化石翼龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":44.7,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"岩石 / 飞行","flavor":"辣(物攻)","bossCnt":4,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":63,"blocCnt":1,"modes":["神兽4"],"role":"高速物攻","note":"Mega(稀有宝石) · 高速物攻·BST 615 · 岩石 / 飞行双系灵活吃石"},
          {"id":71271,"name":"超级凯罗斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":40.2,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"虫 / 飞行","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":27,"blocCnt":1,"modes":["神兽3","破盾#27"],"role":"爆发物攻","note":"Mega(稀有宝石) · 爆发物攻·BST 600 · 虫 / 飞行双系灵活吃石"},
          {"id":70181,"name":"超级大比鸟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.9,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"一般 / 飞行","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":67,"blocCnt":0,"modes":["种族579"],"role":"高速特攻","note":"Mega(罕见宝石) · 高速特攻·BST 579 · 一般 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "psychic",
        id: 71501,
        name: "超级超梦X",
        alt: "超级巨金怪 / 超级超梦Y / 超级呆壳兽 / 超级艾路雷朵 / 超级拉帝亚斯",
        gems: "超能力 / 格斗",
        ug: 86.7,
        boss: 90.2,
        elite: 90.2,
        tower: 98,
        candy: 98,
        avg: 87.8,
        days15: null,
        gemCost15: null,
        reason: "v0.6.292 首选 超级超梦X（至尊宝石(晶洞/团本)，综合 87.8）；出场：神兽/精英14场 / 地下5主题 / 联盟0区 / 糖果8系 / 方块3场；本系共收录 10 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超级超梦X（至尊宝石(晶洞/团本)，综合 87.8）；出场：神兽/精英14场 / 地下5主题 / 联盟0区 / 糖果8系 / 方块3场；本系共收录 10 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":71501,"name":"超级超梦X","batch":1,"tier":"T0","tierLabel":"T0 核心","score":87.8,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"超能力 / 格斗","flavor":"辣(物攻)","bossCnt":14,"caveCnt":5,"leagueCnt":0,"candyCnt":8,"shieldRank":2,"blocCnt":3,"modes":["神兽14","洞窟5/6","糖果8","破盾#2","方块3"],"role":"高速物攻","note":"至尊宝石(晶洞/团本专属) · 洞窟5主题(最高F365) · 神兽/精英14场"},
          {"id":73761,"name":"超级巨金怪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":57.8,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"钢 / 超能力","flavor":"辣(物攻)","bossCnt":6,"caveCnt":1,"leagueCnt":3,"candyCnt":3,"shieldRank":44,"blocCnt":0,"modes":["神兽6","洞窟1/6","联盟3/6","糖果3"],"role":"双刀输出","note":"Mega(稀有宝石) · 洞窟1主题 · 神兽/精英6场"},
          {"id":71502,"name":"超级超梦Y","batch":1,"tier":"T0","tierLabel":"T0 核心","score":57.1,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"超能力","flavor":"涩(特攻)","bossCnt":4,"caveCnt":2,"leagueCnt":0,"candyCnt":0,"shieldRank":1,"blocCnt":4,"modes":["神兽4","洞窟2/6","破盾#1","方块4"],"role":"高速特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟2主题(最高F353) · 破盾18人主力(#1)"},
          {"id":70801,"name":"超级呆壳兽","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":46.4,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"水 / 超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":2,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["洞窟2/6"],"role":"特攻手","note":"Mega(罕见宝石) · 洞窟2主题(最高F366)"},
          {"id":74751,"name":"超级艾路雷朵","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":44.5,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"超能力 / 格斗","flavor":"辣(物攻)","bossCnt":6,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":15,"blocCnt":0,"modes":["神兽6","洞窟1/6","破盾#15"],"role":"高速物攻","note":"Mega(稀有宝石) · 洞窟1主题 · 神兽/精英6场"},
          {"id":73801,"name":"超级拉帝亚斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.8,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":51,"blocCnt":0,"modes":["洞窟1/6"],"role":"双防铁壁","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题"},
          {"id":73811,"name":"超级拉帝欧斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.7,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 超能力","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":20,"blocCnt":0,"modes":["神兽3","洞窟1/6","破盾#20"],"role":"高速特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题"},
          {"id":72821,"name":"超级沙奈朵","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":41.4,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"超能力 / 妖精","flavor":"涩(特攻)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":14,"blocCnt":0,"modes":["神兽6","破盾#14"],"role":"爆发特攻","note":"Mega(稀有宝石) · 神兽/精英6场"},
          {"id":70651,"name":"超级胡地","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":30,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"超能力","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":8,"blocCnt":1,"modes":["破盾#8"],"role":"高速特攻","note":"Mega(稀有宝石) · 高速特攻·BST 600"},
          {"id":73081,"name":"超级恰雷姆","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":22.8,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"格斗 / 超能力","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族510"],"role":"物攻手","note":"Mega(罕见宝石) · 物攻手·BST 510 · 格斗 / 超能力双系灵活吃石"}
        ]
      },
      {
        typeId: "bug",
        id: 72141,
        name: "超级赫拉克罗斯",
        alt: "超级巨钳螳螂 / 超级凯罗斯 / 超级大针蜂",
        gems: "虫 / 格斗",
        ug: 57.8,
        boss: 88.7,
        elite: 88.7,
        tower: 49.6,
        candy: 49.6,
        avg: 73.4,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 超级赫拉克罗斯（稀有宝石 340碎片/颗，综合 73.4）；出场：神兽/精英20场 / 地下2主题 / 联盟1区 / 糖果2系 / 方块4场；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超级赫拉克罗斯（稀有宝石 340碎片/颗，综合 73.4）；出场：神兽/精英20场 / 地下2主题 / 联盟1区 / 糖果2系 / 方块4场；本系共收录 4 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":72141,"name":"超级赫拉克罗斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":73.4,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"虫 / 格斗","flavor":"辣(物攻)","bossCnt":20,"caveCnt":2,"leagueCnt":1,"candyCnt":2,"shieldRank":3,"blocCnt":4,"modes":["神兽20","洞窟2/6","联盟1/6","糖果2","破盾#3","方块4"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟2主题(最高F364) · 神兽/精英20场"},
          {"id":72121,"name":"超级巨钳螳螂","batch":1,"tier":"T0","tierLabel":"T0 核心","score":52.8,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"虫 / 钢","flavor":"辣(物攻)","bossCnt":9,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"shieldRank":39,"blocCnt":0,"modes":["神兽9","洞窟1/6","糖果2"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟1主题 · 神兽/精英9场"},
          {"id":71271,"name":"超级凯罗斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":40.2,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"虫 / 飞行","flavor":"辣(物攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":27,"blocCnt":1,"modes":["神兽3","破盾#27"],"role":"爆发物攻","note":"Mega(稀有宝石) · 爆发物攻·BST 600 · 虫 / 飞行双系灵活吃石"},
          {"id":70151,"name":"超级大针蜂","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":21.5,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"虫 / 毒","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":41,"blocCnt":0,"modes":["种族495"],"role":"高速物攻","note":"Mega(罕见宝石) · 高速物攻·BST 495 · 虫 / 毒双系灵活吃石"}
        ]
      },
      {
        typeId: "rock",
        id: 72481,
        name: "超级班基拉斯",
        alt: "超级蒂安希 / 超级化石翼龙",
        gems: "岩石 / 恶",
        ug: 64.6,
        boss: 93.4,
        elite: 93.4,
        tower: 59.8,
        candy: 59.8,
        avg: 76.3,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 超级班基拉斯（稀有宝石 340碎片/颗，综合 76.3）；出场：神兽/精英29场 / 地下2主题 / 联盟2区 / 糖果3系 / 方块0场。",
        note: "v0.6.292 首选 超级班基拉斯（稀有宝石 340碎片/颗，综合 76.3）；出场：神兽/精英29场 / 地下2主题 / 联盟2区 / 糖果3系 / 方块0场。",
        candidates: [
          {"id":72481,"name":"超级班基拉斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":76.3,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"岩石 / 恶","flavor":"辣(物攻)","bossCnt":29,"caveCnt":2,"leagueCnt":2,"candyCnt":3,"shieldRank":19,"blocCnt":0,"modes":["神兽29","洞窟2/6","联盟2/6","糖果3","破盾#19"],"role":"双防铁壁","note":"Mega(稀有宝石) · 洞窟2主题(最高F363) · 神兽/精英29场"},
          {"id":77191,"name":"超级蒂安希","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":59.3,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"岩石 / 妖精","flavor":"涩(特攻)","bossCnt":8,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":21,"blocCnt":0,"modes":["神兽8","洞窟1/6","破盾#21"],"role":"高速特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题 · 神兽/精英8场"},
          {"id":71421,"name":"超级化石翼龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":44.7,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"岩石 / 飞行","flavor":"辣(物攻)","bossCnt":4,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":63,"blocCnt":1,"modes":["神兽4"],"role":"高速物攻","note":"Mega(稀有宝石) · 高速物攻·BST 615 · 岩石 / 飞行双系灵活吃石"}
        ]
      },
      {
        typeId: "ghost",
        id: 73541,
        name: "超级诅咒娃娃",
        alt: "超级耿鬼 / 超级勾魂眼",
        gems: "幽灵",
        ug: 16.8,
        boss: 59.4,
        elite: 59.4,
        tower: 28.7,
        candy: 28.7,
        avg: 41.3,
        days15: 7.5,
        gemCost15: 2550,
        reason: "v0.6.292 首选 超级诅咒娃娃（罕见宝石 170碎片/颗，综合 41.3）；出场：神兽/精英9场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块1场。",
        note: "v0.6.292 首选 超级诅咒娃娃（罕见宝石 170碎片/颗，综合 41.3）；出场：神兽/精英9场 / 地下0主题 / 联盟0区 / 糖果0系 / 方块1场。",
        candidates: [
          {"id":73541,"name":"超级诅咒娃娃","batch":1,"tier":"T0","tierLabel":"T0 核心","score":41.3,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"幽灵","flavor":"辣(物攻)","bossCnt":9,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":17,"blocCnt":1,"modes":["神兽9","破盾#17"],"role":"爆发物攻","note":"Mega(罕见宝石) · 神兽/精英9场"},
          {"id":70941,"name":"超级耿鬼","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":32.3,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"幽灵 / 毒","flavor":"涩(特攻)","bossCnt":1,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":13,"blocCnt":0,"modes":["破盾#13"],"role":"高速特攻","note":"Mega(稀有宝石) · 高速特攻·BST 600 · 幽灵 / 毒双系灵活吃石"},
          {"id":73021,"name":"超级勾魂眼","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":23.2,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"恶 / 幽灵","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族480"],"role":"双防铁壁","note":"Mega(罕见宝石) · 双防铁壁·BST 480 · 恶 / 幽灵双系灵活吃石"}
        ]
      },
      {
        typeId: "dragon",
        id: 73841,
        name: "超级烈空坐",
        alt: "超级烈咬陆鲨 / 超级电龙 / 超级暴飞龙 / 超级拉帝亚斯 / 超级拉帝欧斯",
        gems: "龙 / 飞行",
        ug: 94.5,
        boss: 70.4,
        elite: 70.4,
        tower: 87.5,
        candy: 87.5,
        avg: 78.3,
        days15: null,
        gemCost15: null,
        reason: "v0.6.292 首选 超级烈空坐（至尊宝石(晶洞/团本)，综合 78.3）；出场：神兽/精英10场 / 地下5主题 / 联盟0区 / 糖果5系 / 方块0场；本系共收录 9 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超级烈空坐（至尊宝石(晶洞/团本)，综合 78.3）；出场：神兽/精英10场 / 地下5主题 / 联盟0区 / 糖果5系 / 方块0场；本系共收录 9 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":73841,"name":"超级烈空坐","batch":1,"tier":"T0","tierLabel":"T0 核心","score":78.3,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 飞行","flavor":"涩(特攻)","bossCnt":10,"caveCnt":5,"leagueCnt":0,"candyCnt":5,"shieldRank":4,"blocCnt":0,"modes":["神兽10","洞窟5/6","糖果5","破盾#4"],"role":"双刀输出","note":"至尊宝石(晶洞/团本专属) · 洞窟5主题(最高F365) · 神兽/精英10场"},
          {"id":74451,"name":"超级烈咬陆鲨","batch":1,"tier":"T0","tierLabel":"T0 核心","score":72,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"龙 / 地面","flavor":"辣(物攻)","bossCnt":12,"caveCnt":3,"leagueCnt":1,"candyCnt":7,"shieldRank":11,"blocCnt":1,"modes":["神兽12","洞窟3/6","联盟1/6","糖果7","破盾#11"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟3主题(最高F366) · 神兽/精英12场"},
          {"id":71811,"name":"超级电龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":69.1,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"电 / 龙","flavor":"涩(特攻)","bossCnt":11,"caveCnt":3,"leagueCnt":1,"candyCnt":3,"shieldRank":16,"blocCnt":2,"modes":["神兽11","洞窟3/6","联盟1/6","糖果3","破盾#16","方块2"],"role":"爆发特攻","note":"Mega(稀有宝石) · 洞窟3主题(最高F370) · 神兽/精英11场"},
          {"id":73731,"name":"超级暴飞龙","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":45.8,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"龙 / 飞行","flavor":"辣(物攻)","bossCnt":3,"caveCnt":3,"leagueCnt":0,"candyCnt":3,"shieldRank":43,"blocCnt":0,"modes":["神兽3","洞窟3/6","糖果3"],"role":"高速物攻","note":"Mega(稀有宝石) · 洞窟3主题(最高F353)"},
          {"id":73801,"name":"超级拉帝亚斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.8,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 超能力","flavor":"涩(特攻)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":51,"blocCnt":0,"modes":["洞窟1/6"],"role":"双防铁壁","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题"},
          {"id":73811,"name":"超级拉帝欧斯","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":43.7,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"龙 / 超能力","flavor":"涩(特攻)","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":20,"blocCnt":0,"modes":["神兽3","洞窟1/6","破盾#20"],"role":"高速特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题"},
          {"id":70061,"name":"超级喷火龙X","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":38.4,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"火 / 龙","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"双刀输出","note":"Mega(稀有宝石) · 双刀输出·BST 634 · 火 / 龙双系灵活吃石"},
          {"id":73341,"name":"超级七夕青鸟","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":35.9,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"龙 / 妖精","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"双刀输出","note":"Mega(罕见宝石) · 双刀输出·BST 590 · 龙 / 妖精双系灵活吃石"},
          {"id":72541,"name":"超级蜥蜴王","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":32.8,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"草 / 龙","flavor":"涩(特攻)","bossCnt":3,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":45,"blocCnt":2,"modes":["神兽3","方块2"],"role":"高速特攻","note":"Mega(稀有宝石) · 高速特攻·BST 630 · 草 / 龙双系灵活吃石"}
        ]
      },
      {
        typeId: "dark",
        id: 72481,
        name: "超级班基拉斯",
        alt: "超级暴鲤龙 / 超级黑鲁加 / 超级巨牙鲨 / 超级阿勃梭鲁 / 超级勾魂眼",
        gems: "岩石 / 恶",
        ug: 64.6,
        boss: 93.4,
        elite: 93.4,
        tower: 59.8,
        candy: 59.8,
        avg: 76.3,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 超级班基拉斯（稀有宝石 340碎片/颗，综合 76.3）；出场：神兽/精英29场 / 地下2主题 / 联盟2区 / 糖果3系 / 方块0场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超级班基拉斯（稀有宝石 340碎片/颗，综合 76.3）；出场：神兽/精英29场 / 地下2主题 / 联盟2区 / 糖果3系 / 方块0场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":72481,"name":"超级班基拉斯","batch":1,"tier":"T0","tierLabel":"T0 核心","score":76.3,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"岩石 / 恶","flavor":"辣(物攻)","bossCnt":29,"caveCnt":2,"leagueCnt":2,"candyCnt":3,"shieldRank":19,"blocCnt":0,"modes":["神兽29","洞窟2/6","联盟2/6","糖果3","破盾#19"],"role":"双防铁壁","note":"Mega(稀有宝石) · 洞窟2主题(最高F363) · 神兽/精英29场"},
          {"id":71301,"name":"超级暴鲤龙","batch":1,"tier":"T0","tierLabel":"T0 核心","score":65,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"水 / 恶","flavor":"辣(物攻)","bossCnt":10,"caveCnt":2,"leagueCnt":3,"candyCnt":3,"shieldRank":26,"blocCnt":0,"modes":["神兽10","洞窟2/6","联盟3/6","糖果3","破盾#26"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟2主题(最高F358) · 神兽/精英10场"},
          {"id":72291,"name":"超级黑鲁加","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":38.4,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"恶 / 火","flavor":"涩(特攻)","bossCnt":2,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"shieldRank":53,"blocCnt":0,"modes":["神兽2","洞窟1/6"],"role":"高速特攻","note":"Mega(稀有宝石) · 洞窟1主题"},
          {"id":73191,"name":"超级巨牙鲨","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":25.6,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"水 / 恶","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":55,"blocCnt":0,"modes":["种族560"],"role":"双刀输出","note":"Mega(罕见宝石) · 双刀输出·BST 560 · 水 / 恶双系灵活吃石"},
          {"id":73591,"name":"超级阿勃梭鲁","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":23.9,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"恶","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":40,"blocCnt":0,"modes":["种族565"],"role":"高速物攻","note":"Mega(罕见宝石) · 高速物攻·BST 565"},
          {"id":73021,"name":"超级勾魂眼","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":23.2,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"恶 / 幽灵","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族480"],"role":"双防铁壁","note":"Mega(罕见宝石) · 双防铁壁·BST 480 · 恶 / 幽灵双系灵活吃石"}
        ]
      },
      {
        typeId: "steel",
        id: 73761,
        name: "超级巨金怪",
        alt: "超级巨钳螳螂 / 超级大钢蛇 / 超级波士可多拉 / 超级路卡利欧 / 超级大嘴娃",
        gems: "钢 / 超能力",
        ug: 49.2,
        boss: 54.7,
        elite: 54.7,
        tower: 62.4,
        candy: 62.4,
        avg: 57.8,
        days15: 9,
        gemCost15: 5100,
        reason: "v0.6.292 首选 超级巨金怪（稀有宝石 340碎片/颗，综合 57.8）；出场：神兽/精英6场 / 地下1主题 / 联盟3区 / 糖果3系 / 方块0场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超级巨金怪（稀有宝石 340碎片/颗，综合 57.8）；出场：神兽/精英6场 / 地下1主题 / 联盟3区 / 糖果3系 / 方块0场；本系共收录 6 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":73761,"name":"超级巨金怪","batch":1,"tier":"T0","tierLabel":"T0 核心","score":57.8,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"钢 / 超能力","flavor":"辣(物攻)","bossCnt":6,"caveCnt":1,"leagueCnt":3,"candyCnt":3,"shieldRank":44,"blocCnt":0,"modes":["神兽6","洞窟1/6","联盟3/6","糖果3"],"role":"双刀输出","note":"Mega(稀有宝石) · 洞窟1主题 · 神兽/精英6场"},
          {"id":72121,"name":"超级巨钳螳螂","batch":1,"tier":"T0","tierLabel":"T0 核心","score":52.8,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"虫 / 钢","flavor":"辣(物攻)","bossCnt":9,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"shieldRank":39,"blocCnt":0,"modes":["神兽9","洞窟1/6","糖果2"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟1主题 · 神兽/精英9场"},
          {"id":72081,"name":"超级大钢蛇","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":52,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"钢 / 地面","flavor":"辣(物攻)","bossCnt":5,"caveCnt":3,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["神兽5","洞窟3/6"],"role":"物攻手","note":"Mega(稀有宝石) · 洞窟3主题(最高F363) · 神兽/精英5场"},
          {"id":73061,"name":"超级波士可多拉","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":47.6,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"钢","flavor":"辣(物攻)","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":52,"blocCnt":0,"modes":["神兽3","洞窟1/6"],"role":"爆发物攻","note":"Mega(稀有宝石) · 洞窟1主题"},
          {"id":74481,"name":"超级路卡利欧","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":41.5,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"格斗 / 钢","flavor":"辣(物攻)","bossCnt":8,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"shieldRank":46,"blocCnt":0,"modes":["神兽8","联盟1/6"],"role":"双刀输出","note":"Mega(稀有宝石) · 神兽/精英8场"},
          {"id":73031,"name":"超级大嘴娃","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.7,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"钢 / 妖精","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族480"],"role":"物攻手","note":"Mega(罕见宝石) · 物攻手·BST 480 · 钢 / 妖精双系灵活吃石"}
        ]
      },
      {
        typeId: "fairy",
        id: 77191,
        name: "超级蒂安希",
        alt: "超级沙奈朵 / 超级七夕青鸟 / 超级大嘴娃 / 超级差不多娃娃",
        gems: "岩石 / 妖精",
        ug: 56.6,
        boss: 70.3,
        elite: 70.3,
        tower: 43.4,
        candy: 43.4,
        avg: 59.3,
        days15: null,
        gemCost15: null,
        reason: "v0.6.292 首选 超级蒂安希（至尊宝石(晶洞/团本)，综合 59.3）；出场：神兽/精英8场 / 地下1主题 / 联盟0区 / 糖果1系 / 方块0场；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        note: "v0.6.292 首选 超级蒂安希（至尊宝石(晶洞/团本)，综合 59.3）；出场：神兽/精英8场 / 地下1主题 / 联盟0区 / 糖果1系 / 方块0场；本系共收录 5 只分批养成候选（第1批核心 → 第2批多队扩充 → 第3批轮换补强）。",
        candidates: [
          {"id":77191,"name":"超级蒂安希","batch":1,"tier":"T0","tierLabel":"T0 核心","score":59.3,"rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"gems":"岩石 / 妖精","flavor":"涩(特攻)","bossCnt":8,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"shieldRank":21,"blocCnt":0,"modes":["神兽8","洞窟1/6","破盾#21"],"role":"高速特攻","note":"至尊宝石(晶洞/团本专属) · 洞窟1主题 · 神兽/精英8场"},
          {"id":72821,"name":"超级沙奈朵","batch":1,"tier":"T0","tierLabel":"T0 核心","score":41.4,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"超能力 / 妖精","flavor":"涩(特攻)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":14,"blocCnt":0,"modes":["神兽6","破盾#14"],"role":"爆发特攻","note":"Mega(稀有宝石) · 神兽/精英6场"},
          {"id":73341,"name":"超级七夕青鸟","batch":2,"tier":"T1","tierLabel":"T1 扩充","score":35.9,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"龙 / 妖精","flavor":"涩(特攻)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"shieldRank":null,"blocCnt":0,"modes":["神兽2"],"role":"双刀输出","note":"Mega(罕见宝石) · 双刀输出·BST 590 · 龙 / 妖精双系灵活吃石"},
          {"id":73031,"name":"超级大嘴娃","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":27.7,"rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"gems":"钢 / 妖精","flavor":"辣(物攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族480"],"role":"物攻手","note":"Mega(罕见宝石) · 物攻手·BST 480 · 钢 / 妖精双系灵活吃石"},
          {"id":75311,"name":"超级差不多娃娃","batch":3,"tier":"T2","tierLabel":"T2 轮换","score":24,"rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"gems":"一般 / 妖精","flavor":"涩(特攻)","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"shieldRank":null,"blocCnt":0,"modes":["种族545"],"role":"双防铁壁","note":"Mega(稀有宝石) · 双防铁壁·BST 545 · 一般 / 妖精双系灵活吃石"}
        ]
      }
    ],
    byType: [
      {
        typeId: "normal",
        type: "一般 Normal",
        leg: "雷吉奇卡斯 / 美洛耶塔（舞步形态） / 阿尔宙斯 / 美洛耶塔",
        mega: "超级长耳兔 / 超级袋兽 / 超级大比鸟",
        rare: "请假王 / 勇士雄鹰 / 卡比兽 / 多边兽乙型 / 爆炸头水牛",
        common: "高傲雉鸡 / 姆克鹰 / 嘟嘟利 / 圈圈熊",
        legendaryList: [
          {"id":486,"name":"雷吉奇卡斯","batch":1,"score":51.5,"rarity":3},
          {"id":64801,"name":"美洛耶塔（舞步形态）","batch":1,"score":34.6,"rarity":3},
          {"id":493,"name":"阿尔宙斯","batch":2,"score":32.5,"rarity":4,"isSupreme":true},
          {"id":648,"name":"美洛耶塔","batch":3,"score":27.1,"rarity":3}
        ],
        megaList: [
          {"id":74281,"name":"超级长耳兔","batch":1,"score":30.5,"rarity":1},
          {"id":71151,"name":"超级袋兽","batch":1,"score":30,"rarity":1},
          {"id":70181,"name":"超级大比鸟","batch":2,"score":27.9,"rarity":1}
        ],
        rareList: [
          {"id":289,"name":"请假王","batch":1,"score":74.2,"rarity":2},
          {"id":628,"name":"勇士雄鹰","batch":1,"score":49.7,"rarity":2},
          {"id":143,"name":"卡比兽","batch":1,"score":42.3,"rarity":2},
          {"id":474,"name":"多边兽乙型","batch":2,"score":31.1,"rarity":2},
          {"id":626,"name":"爆炸头水牛","batch":2,"score":30.8,"rarity":2}
        ],
        commonList: [
          {"id":521,"name":"高傲雉鸡","batch":1,"score":37.8,"rarity":1},
          {"id":398,"name":"姆克鹰","batch":1,"score":34.4,"rarity":1},
          {"id":85,"name":"嘟嘟利","batch":1,"score":32.3,"rarity":1},
          {"id":217,"name":"圈圈熊","batch":2,"score":31,"rarity":1}
        ]
      },
      {
        typeId: "fire",
        type: "火 Fire",
        leg: "原始固拉多 / 凤王 / 莱希拉姆 / 席多蓝恩",
        mega: "原始固拉多 / 超级喷火龙Y / 超级喷火驼",
        rare: "火神蛾 / 炎武王 / 火暴兽 / 鸭嘴炎兽 / 妖火红狐",
        common: "达摩狒狒 (达摩模式) / 水晶灯火灵 / 达摩狒狒 / 风速狗",
        legendaryList: [
          {"id":73831,"name":"原始固拉多","batch":1,"score":96.6,"rarity":4,"isSupreme":true},
          {"id":250,"name":"凤王","batch":1,"score":92.9,"rarity":3},
          {"id":643,"name":"莱希拉姆","batch":2,"score":87.5,"rarity":3},
          {"id":485,"name":"席多蓝恩","batch":2,"score":67.5,"rarity":3}
        ],
        megaList: [
          {"id":73831,"name":"原始固拉多","batch":1,"score":92.5,"rarity":4,"isSupreme":true},
          {"id":70062,"name":"超级喷火龙Y","batch":1,"score":54.4,"rarity":2},
          {"id":73231,"name":"超级喷火驼","batch":2,"score":51.1,"rarity":1}
        ],
        rareList: [
          {"id":637,"name":"火神蛾","batch":1,"score":71.5,"rarity":2},
          {"id":500,"name":"炎武王","batch":1,"score":55.9,"rarity":2},
          {"id":157,"name":"火暴兽","batch":1,"score":48,"rarity":2},
          {"id":467,"name":"鸭嘴炎兽","batch":2,"score":47.6,"rarity":2},
          {"id":655,"name":"妖火红狐","batch":2,"score":45.2,"rarity":2}
        ],
        commonList: [
          {"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"score":98.8,"rarity":1},
          {"id":609,"name":"水晶灯火灵","batch":1,"score":68.4,"rarity":1},
          {"id":555,"name":"达摩狒狒","batch":1,"score":49.3,"rarity":1},
          {"id":59,"name":"风速狗","batch":2,"score":37.2,"rarity":1}
        ]
      },
      {
        typeId: "water",
        type: "水 Water",
        leg: "原始盖欧卡 / 盖欧卡 / 帕路奇亚 / 凯路迪欧",
        mega: "原始盖欧卡 / 超级暴鲤龙 / 超级巨沼怪",
        rare: "暴鲤龙 / 帝王拿波 / 巨沼怪 / 钢炮臂虾 / 洛托姆（清洗形态）",
        common: "古空棘鱼 / 帝牙海狮 / 呆壳兽 / 呆呆王",
        legendaryList: [
          {"id":73821,"name":"原始盖欧卡","batch":1,"score":99.5,"rarity":4,"isSupreme":true},
          {"id":382,"name":"盖欧卡","batch":1,"score":80,"rarity":3},
          {"id":484,"name":"帕路奇亚","batch":2,"score":64.5,"rarity":3},
          {"id":647,"name":"凯路迪欧","batch":2,"score":53,"rarity":3}
        ],
        megaList: [
          {"id":73821,"name":"原始盖欧卡","batch":1,"score":98.8,"rarity":4,"isSupreme":true},
          {"id":71301,"name":"超级暴鲤龙","batch":1,"score":65,"rarity":2},
          {"id":72601,"name":"超级巨沼怪","batch":2,"score":50.5,"rarity":2}
        ],
        rareList: [
          {"id":130,"name":"暴鲤龙","batch":1,"score":51.2,"rarity":2},
          {"id":395,"name":"帝王拿波","batch":1,"score":48.4,"rarity":2},
          {"id":260,"name":"巨沼怪","batch":1,"score":43.9,"rarity":2},
          {"id":693,"name":"钢炮臂虾","batch":2,"score":38.7,"rarity":2},
          {"id":47902,"name":"洛托姆（清洗形态）","batch":2,"score":38.5,"rarity":2}
        ],
        commonList: [
          {"id":369,"name":"古空棘鱼","batch":1,"score":49.5,"rarity":1},
          {"id":365,"name":"帝牙海狮","batch":1,"score":42.8,"rarity":1},
          {"id":80,"name":"呆壳兽","batch":1,"score":39.2,"rarity":1},
          {"id":199,"name":"呆呆王","batch":2,"score":36.2,"rarity":1}
        ]
      },
      {
        typeId: "electric",
        type: "电 Electric",
        leg: "捷克罗姆 / 闪电鸟 / 阿尔宙斯（电） / 雷电云（灵兽形态）",
        mega: "超级电龙 / 超级雷电兽",
        rare: "电龙 / 洛托姆（加热形态） / 洛托姆（清洗形态） / 洛托姆（结冰形态） / 洛托姆（切割形态）",
        common: "自爆磁怪 / 伦琴猫 / 泥巴鱼 / 电灯怪",
        legendaryList: [
          {"id":644,"name":"捷克罗姆","batch":1,"score":71.4,"rarity":3},
          {"id":145,"name":"闪电鸟","batch":1,"score":43.7,"rarity":3},
          {"id":49304,"name":"阿尔宙斯（电）","batch":2,"score":39,"rarity":4,"isSupreme":true},
          {"id":64201,"name":"雷电云（灵兽形态）","batch":2,"score":36.3,"rarity":3}
        ],
        megaList: [
          {"id":71811,"name":"超级电龙","batch":1,"score":69.1,"rarity":2},
          {"id":73101,"name":"超级雷电兽","batch":2,"score":27.1,"rarity":1}
        ],
        rareList: [
          {"id":181,"name":"电龙","batch":1,"score":42.8,"rarity":2},
          {"id":47901,"name":"洛托姆（加热形态）","batch":1,"score":40,"rarity":2},
          {"id":47902,"name":"洛托姆（清洗形态）","batch":1,"score":38.5,"rarity":2},
          {"id":47903,"name":"洛托姆（结冰形态）","batch":2,"score":37.2,"rarity":2},
          {"id":47905,"name":"洛托姆（切割形态）","batch":2,"score":32.9,"rarity":2}
        ],
        commonList: [
          {"id":462,"name":"自爆磁怪","batch":1,"score":79.9,"rarity":1},
          {"id":405,"name":"伦琴猫","batch":1,"score":30.9,"rarity":1},
          {"id":618,"name":"泥巴鱼","batch":1,"score":28.7,"rarity":0},
          {"id":171,"name":"电灯怪","batch":2,"score":27.7,"rarity":1}
        ]
      },
      {
        typeId: "grass",
        type: "草 Grass",
        leg: "阿尔宙斯（草） / 时拉比 / 谢米（天空形态） / 谢米",
        mega: "超级暴雪王 / 超级妙蛙花 / 超级蜥蜴王",
        rare: "布里卡隆 / 土台龟 / 妙蛙花 / 叶伊布 / 洛托姆（切割形态）",
        common: "椰蛋树 / 罗丝雷朵 / 巨蔓藤 / 坚果哑铃",
        legendaryList: [
          {"id":49303,"name":"阿尔宙斯（草）","batch":1,"score":34.7,"rarity":4,"isSupreme":true},
          {"id":251,"name":"时拉比","batch":1,"score":32.9,"rarity":3},
          {"id":49201,"name":"谢米（天空形态）","batch":2,"score":30.6,"rarity":3},
          {"id":492,"name":"谢米","batch":3,"score":28.2,"rarity":3}
        ],
        megaList: [
          {"id":74601,"name":"超级暴雪王","batch":1,"score":50.2,"rarity":1},
          {"id":70031,"name":"超级妙蛙花","batch":2,"score":43.3,"rarity":2},
          {"id":72541,"name":"超级蜥蜴王","batch":2,"score":32.8,"rarity":2}
        ],
        rareList: [
          {"id":652,"name":"布里卡隆","batch":1,"score":43.7,"rarity":2},
          {"id":389,"name":"土台龟","batch":1,"score":42.4,"rarity":2},
          {"id":3,"name":"妙蛙花","batch":1,"score":36.3,"rarity":2},
          {"id":470,"name":"叶伊布","batch":2,"score":33,"rarity":2},
          {"id":47905,"name":"洛托姆（切割形态）","batch":2,"score":32.9,"rarity":2}
        ],
        commonList: [
          {"id":103,"name":"椰蛋树","batch":1,"score":63.9,"rarity":1},
          {"id":407,"name":"罗丝雷朵","batch":1,"score":47.5,"rarity":1},
          {"id":465,"name":"巨蔓藤","batch":1,"score":47.1,"rarity":1},
          {"id":598,"name":"坚果哑铃","batch":2,"score":45,"rarity":1}
        ]
      },
      {
        typeId: "ice",
        type: "冰 Ice",
        leg: "焰白酋雷姆 / 暗黑酋雷姆 / 酋雷姆 / 阿尔宙斯（冰）",
        mega: "超级暴雪王 / 超级冰鬼护",
        rare: "冰伊布 / 拉普拉斯 / 洛托姆（结冰形态） / 冰雪巨龙 / 冰岩怪",
        common: "玛狃拉 / 象牙猪 / 帝牙海狮 / 双倍多多冰",
        legendaryList: [
          {"id":64602,"name":"焰白酋雷姆","batch":1,"score":89.6,"rarity":3},
          {"id":64601,"name":"暗黑酋雷姆","batch":1,"score":83.5,"rarity":3},
          {"id":646,"name":"酋雷姆","batch":2,"score":40.6,"rarity":3},
          {"id":49305,"name":"阿尔宙斯（冰）","batch":2,"score":37.9,"rarity":4,"isSupreme":true}
        ],
        megaList: [
          {"id":74601,"name":"超级暴雪王","batch":1,"score":50.2,"rarity":1},
          {"id":73621,"name":"超级冰鬼护","batch":2,"score":30,"rarity":1}
        ],
        rareList: [
          {"id":471,"name":"冰伊布","batch":1,"score":57.9,"rarity":2},
          {"id":131,"name":"拉普拉斯","batch":1,"score":37.5,"rarity":2},
          {"id":47903,"name":"洛托姆（结冰形态）","batch":1,"score":37.2,"rarity":2},
          {"id":699,"name":"冰雪巨龙","batch":2,"score":32.4,"rarity":2},
          {"id":713,"name":"冰岩怪","batch":2,"score":29.5,"rarity":2}
        ],
        commonList: [
          {"id":461,"name":"玛狃拉","batch":1,"score":47.5,"rarity":1},
          {"id":473,"name":"象牙猪","batch":1,"score":43.5,"rarity":1},
          {"id":365,"name":"帝牙海狮","batch":1,"score":42.8,"rarity":1},
          {"id":584,"name":"双倍多多冰","batch":2,"score":37,"rarity":1}
        ]
      },
      {
        typeId: "fighting",
        type: "格斗 Fighting",
        leg: "超级超梦X / 凯路迪欧 / 代拉基翁 / 美洛耶塔（舞步形态）",
        mega: "超级超梦X / 超级赫拉克罗斯 / 超级火焰鸡",
        rare: "炎武王 / 赫拉克罗斯 / 路卡利欧 / 艾路雷朵 / 布里卡隆",
        common: "霸道熊猫 / 修建老匠 / 怪力 / 头巾混混",
        legendaryList: [
          {"id":71501,"name":"超级超梦X","batch":1,"score":85.5,"rarity":4,"isSupreme":true},
          {"id":647,"name":"凯路迪欧","batch":1,"score":53,"rarity":3},
          {"id":639,"name":"代拉基翁","batch":2,"score":45.1,"rarity":3},
          {"id":64801,"name":"美洛耶塔（舞步形态）","batch":2,"score":34.6,"rarity":3}
        ],
        megaList: [
          {"id":71501,"name":"超级超梦X","batch":1,"score":87.8,"rarity":4,"isSupreme":true},
          {"id":72141,"name":"超级赫拉克罗斯","batch":1,"score":73.4,"rarity":2},
          {"id":72571,"name":"超级火焰鸡","batch":2,"score":49.7,"rarity":2}
        ],
        rareList: [
          {"id":500,"name":"炎武王","batch":1,"score":55.9,"rarity":2},
          {"id":214,"name":"赫拉克罗斯","batch":1,"score":53.5,"rarity":2},
          {"id":448,"name":"路卡利欧","batch":1,"score":49.5,"rarity":2},
          {"id":475,"name":"艾路雷朵","batch":2,"score":44.4,"rarity":2},
          {"id":652,"name":"布里卡隆","batch":2,"score":43.7,"rarity":2}
        ],
        commonList: [
          {"id":675,"name":"霸道熊猫","batch":1,"score":64.8,"rarity":1},
          {"id":534,"name":"修建老匠","batch":1,"score":64.5,"rarity":1},
          {"id":68,"name":"怪力","batch":1,"score":50.6,"rarity":1},
          {"id":560,"name":"头巾混混","batch":2,"score":43.1,"rarity":1}
        ]
      },
      {
        typeId: "poison",
        type: "毒 Poison",
        leg: "阿尔宙斯（毒）",
        mega: "超级妙蛙花 / 超级耿鬼 / 超级大针蜂",
        rare: "妙蛙花 / 耿鬼",
        common: "罗丝雷朵 / 霸王花 / 坦克臭鼬 / 臭臭泥",
        legendaryList: [
          {"id":49307,"name":"阿尔宙斯（毒）","batch":1,"score":36.7,"rarity":4,"isSupreme":true}
        ],
        megaList: [
          {"id":70031,"name":"超级妙蛙花","batch":1,"score":43.3,"rarity":2},
          {"id":70941,"name":"超级耿鬼","batch":2,"score":32.3,"rarity":2},
          {"id":70151,"name":"超级大针蜂","batch":2,"score":21.5,"rarity":1}
        ],
        rareList: [
          {"id":3,"name":"妙蛙花","batch":1,"score":36.3,"rarity":2},
          {"id":94,"name":"耿鬼","batch":2,"score":26.6,"rarity":2}
        ],
        commonList: [
          {"id":407,"name":"罗丝雷朵","batch":1,"score":47.5,"rarity":1},
          {"id":45,"name":"霸王花","batch":1,"score":41,"rarity":1},
          {"id":435,"name":"坦克臭鼬","batch":1,"score":38,"rarity":1},
          {"id":89,"name":"臭臭泥","batch":2,"score":35,"rarity":1}
        ]
      },
      {
        typeId: "ground",
        type: "地面 Ground",
        leg: "原始固拉多 / 固拉多 / 土地云（灵兽形态） / 土地云",
        mega: "原始固拉多 / 超级烈咬陆鲨 / 超级大钢蛇",
        rare: "烈咬陆鲨 / 龙头地鼠 / 巨沼怪 / 土台龟 / 大钢蛇",
        common: "超甲狂犀 / 泥偶巨人 / 象牙猪 / 隆隆岩",
        legendaryList: [
          {"id":73831,"name":"原始固拉多","batch":1,"score":96.6,"rarity":4,"isSupreme":true},
          {"id":383,"name":"固拉多","batch":1,"score":59.1,"rarity":3},
          {"id":64501,"name":"土地云（灵兽形态）","batch":2,"score":47.5,"rarity":3},
          {"id":645,"name":"土地云","batch":2,"score":36.8,"rarity":3}
        ],
        megaList: [
          {"id":73831,"name":"原始固拉多","batch":1,"score":92.5,"rarity":4,"isSupreme":true},
          {"id":74451,"name":"超级烈咬陆鲨","batch":1,"score":72,"rarity":2},
          {"id":72081,"name":"超级大钢蛇","batch":2,"score":52,"rarity":2}
        ],
        rareList: [
          {"id":445,"name":"烈咬陆鲨","batch":1,"score":81.1,"rarity":2},
          {"id":530,"name":"龙头地鼠","batch":1,"score":57.8,"rarity":2},
          {"id":260,"name":"巨沼怪","batch":2,"score":43.9,"rarity":2},
          {"id":389,"name":"土台龟","batch":3,"score":42.4,"rarity":2},
          {"id":208,"name":"大钢蛇","batch":3,"score":32.2,"rarity":2}
        ],
        commonList: [
          {"id":464,"name":"超甲狂犀","batch":1,"score":76.6,"rarity":1},
          {"id":623,"name":"泥偶巨人","batch":1,"score":54.1,"rarity":1},
          {"id":473,"name":"象牙猪","batch":1,"score":43.5,"rarity":1},
          {"id":76,"name":"隆隆岩","batch":2,"score":42.2,"rarity":1}
        ]
      },
      {
        typeId: "flying",
        type: "飞行 Flying",
        leg: "凤王 / 超级烈空坐 / 伊裴尔塔尔 / 烈空坐",
        mega: "超级烈空坐 / 超级喷火龙Y / 超级暴飞龙",
        rare: "快龙 / 暴飞龙 / 暴鲤龙 / 勇士雄鹰 / 始祖大鸟",
        common: "乌鸦头头 / 高傲雉鸡 / 姆克鹰 / 嘟嘟利",
        legendaryList: [
          {"id":250,"name":"凤王","batch":1,"score":92.9,"rarity":3},
          {"id":73841,"name":"超级烈空坐","batch":1,"score":77.2,"rarity":4,"isSupreme":true},
          {"id":717,"name":"伊裴尔塔尔","batch":1,"score":76.7,"rarity":3},
          {"id":384,"name":"烈空坐","batch":2,"score":50.5,"rarity":3}
        ],
        megaList: [
          {"id":73841,"name":"超级烈空坐","batch":1,"score":78.3,"rarity":4,"isSupreme":true},
          {"id":70062,"name":"超级喷火龙Y","batch":1,"score":54.4,"rarity":2},
          {"id":73731,"name":"超级暴飞龙","batch":2,"score":45.8,"rarity":2}
        ],
        rareList: [
          {"id":149,"name":"快龙","batch":1,"score":65.3,"rarity":2},
          {"id":373,"name":"暴飞龙","batch":1,"score":53.2,"rarity":2},
          {"id":130,"name":"暴鲤龙","batch":1,"score":51.2,"rarity":2},
          {"id":628,"name":"勇士雄鹰","batch":2,"score":49.7,"rarity":2},
          {"id":567,"name":"始祖大鸟","batch":2,"score":48.5,"rarity":2}
        ],
        commonList: [
          {"id":430,"name":"乌鸦头头","batch":1,"score":37.8,"rarity":1},
          {"id":521,"name":"高傲雉鸡","batch":1,"score":37.8,"rarity":1},
          {"id":398,"name":"姆克鹰","batch":1,"score":34.4,"rarity":1},
          {"id":85,"name":"嘟嘟利","batch":2,"score":32.3,"rarity":1}
        ]
      },
      {
        typeId: "psychic",
        type: "超能力 Psychic",
        leg: "超级超梦X / 超级超梦Y / 解放胡帕 / 比克提尼",
        mega: "超级超梦X / 超级巨金怪 / 超级超梦Y",
        rare: "巨金怪 / 妖火红狐 / 艾路雷朵 / 沙奈朵 / 胡地",
        common: "达摩狒狒 (达摩模式) / 椰蛋树 / 呆壳兽 / 人造细胞卵",
        legendaryList: [
          {"id":71501,"name":"超级超梦X","batch":1,"score":85.5,"rarity":4,"isSupreme":true},
          {"id":71502,"name":"超级超梦Y","batch":1,"score":57.9,"rarity":4,"isSupreme":true},
          {"id":72001,"name":"解放胡帕","batch":1,"score":47.2,"rarity":3},
          {"id":494,"name":"比克提尼","batch":2,"score":46.9,"rarity":3}
        ],
        megaList: [
          {"id":71501,"name":"超级超梦X","batch":1,"score":87.8,"rarity":4,"isSupreme":true},
          {"id":73761,"name":"超级巨金怪","batch":1,"score":57.8,"rarity":2},
          {"id":71502,"name":"超级超梦Y","batch":1,"score":57.1,"rarity":4,"isSupreme":true}
        ],
        rareList: [
          {"id":376,"name":"巨金怪","batch":1,"score":73.7,"rarity":2},
          {"id":655,"name":"妖火红狐","batch":1,"score":45.2,"rarity":2},
          {"id":475,"name":"艾路雷朵","batch":2,"score":44.4,"rarity":2},
          {"id":282,"name":"沙奈朵","batch":2,"score":42.9,"rarity":2},
          {"id":65,"name":"胡地","batch":2,"score":32.7,"rarity":2}
        ],
        commonList: [
          {"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"score":98.8,"rarity":1},
          {"id":103,"name":"椰蛋树","batch":1,"score":63.9,"rarity":1},
          {"id":80,"name":"呆壳兽","batch":1,"score":39.2,"rarity":1},
          {"id":579,"name":"人造细胞卵","batch":2,"score":39,"rarity":1}
        ]
      },
      {
        typeId: "bug",
        type: "虫 Bug",
        leg: "阿尔宙斯（虫） / 盖诺赛克特",
        mega: "超级赫拉克罗斯 / 超级巨钳螳螂 / 超级凯罗斯",
        rare: "火神蛾 / 巨钳螳螂 / 赫拉克罗斯 / 太古盔甲 / 凯罗斯",
        common: "骑士蜗牛 / 岩殿居蟹 / 蜂女王 / 蜈蚣王",
        legendaryList: [
          {"id":49311,"name":"阿尔宙斯（虫）","batch":1,"score":37.7,"rarity":4,"isSupreme":true},
          {"id":649,"name":"盖诺赛克特","batch":2,"score":36.1,"rarity":3}
        ],
        megaList: [
          {"id":72141,"name":"超级赫拉克罗斯","batch":1,"score":73.4,"rarity":2},
          {"id":72121,"name":"超级巨钳螳螂","batch":1,"score":52.8,"rarity":2},
          {"id":71271,"name":"超级凯罗斯","batch":2,"score":40.2,"rarity":2}
        ],
        rareList: [
          {"id":637,"name":"火神蛾","batch":1,"score":71.5,"rarity":2},
          {"id":212,"name":"巨钳螳螂","batch":1,"score":54.2,"rarity":2},
          {"id":214,"name":"赫拉克罗斯","batch":2,"score":53.5,"rarity":2},
          {"id":348,"name":"太古盔甲","batch":2,"score":34.8,"rarity":2},
          {"id":127,"name":"凯罗斯","batch":2,"score":27.3,"rarity":2}
        ],
        commonList: [
          {"id":589,"name":"骑士蜗牛","batch":1,"score":77.6,"rarity":1},
          {"id":558,"name":"岩殿居蟹","batch":1,"score":28.1,"rarity":1},
          {"id":416,"name":"蜂女王","batch":1,"score":26.6,"rarity":1},
          {"id":545,"name":"蜈蚣王","batch":2,"score":26.2,"rarity":1}
        ]
      },
      {
        typeId: "rock",
        type: "岩石 Rock",
        leg: "超级蒂安希 / 代拉基翁 / 阿尔宙斯（岩石） / 蒂安希",
        mega: "超级班基拉斯 / 超级蒂安希 / 超级化石翼龙",
        rare: "班基拉斯 / 战槌龙 / 怪颚龙 / 始祖大鸟 / 波士可多拉",
        common: "超甲狂犀 / 庞岩怪 / 古空棘鱼 / 隆隆岩",
        legendaryList: [
          {"id":77191,"name":"超级蒂安希","batch":1,"score":56.1,"rarity":4,"isSupreme":true},
          {"id":639,"name":"代拉基翁","batch":1,"score":45.1,"rarity":3},
          {"id":49312,"name":"阿尔宙斯（岩石）","batch":2,"score":39.2,"rarity":4,"isSupreme":true},
          {"id":719,"name":"蒂安希","batch":3,"score":36.7,"rarity":3}
        ],
        megaList: [
          {"id":72481,"name":"超级班基拉斯","batch":1,"score":76.3,"rarity":2},
          {"id":77191,"name":"超级蒂安希","batch":2,"score":59.3,"rarity":4,"isSupreme":true},
          {"id":71421,"name":"超级化石翼龙","batch":2,"score":44.7,"rarity":2}
        ],
        rareList: [
          {"id":248,"name":"班基拉斯","batch":1,"score":76.8,"rarity":2},
          {"id":409,"name":"战槌龙","batch":1,"score":68,"rarity":2},
          {"id":697,"name":"怪颚龙","batch":1,"score":62.7,"rarity":2},
          {"id":567,"name":"始祖大鸟","batch":2,"score":48.5,"rarity":2},
          {"id":306,"name":"波士可多拉","batch":2,"score":41.6,"rarity":2}
        ],
        commonList: [
          {"id":464,"name":"超甲狂犀","batch":1,"score":76.6,"rarity":1},
          {"id":526,"name":"庞岩怪","batch":1,"score":59.4,"rarity":1},
          {"id":369,"name":"古空棘鱼","batch":1,"score":49.5,"rarity":1},
          {"id":76,"name":"隆隆岩","batch":2,"score":42.2,"rarity":1}
        ]
      },
      {
        typeId: "ghost",
        type: "幽灵 Ghost",
        leg: "骑拉帝纳（起源形态） / 骑拉帝纳 / 阿尔宙斯（幽灵） / 胡帕",
        mega: "超级诅咒娃娃 / 超级耿鬼 / 超级勾魂眼",
        rare: "花岩怪 / 坚盾剑怪 (刀剑形态) / 耿鬼 / 南瓜怪人 / 洛托姆",
        common: "水晶灯火灵 / 泥偶巨人 / 朽木妖 / 胖嘟嘟",
        legendaryList: [
          {"id":48701,"name":"骑拉帝纳（起源形态）","batch":1,"score":44.9,"rarity":3},
          {"id":487,"name":"骑拉帝纳","batch":1,"score":44,"rarity":3},
          {"id":49313,"name":"阿尔宙斯（幽灵）","batch":2,"score":37.9,"rarity":4,"isSupreme":true},
          {"id":720,"name":"胡帕","batch":3,"score":36.4,"rarity":3}
        ],
        megaList: [
          {"id":73541,"name":"超级诅咒娃娃","batch":1,"score":41.3,"rarity":1},
          {"id":70941,"name":"超级耿鬼","batch":2,"score":32.3,"rarity":2},
          {"id":73021,"name":"超级勾魂眼","batch":2,"score":23.2,"rarity":1}
        ],
        rareList: [
          {"id":442,"name":"花岩怪","batch":1,"score":36.7,"rarity":2},
          {"id":68101,"name":"坚盾剑怪 (刀剑形态)","batch":1,"score":30.5,"rarity":2},
          {"id":94,"name":"耿鬼","batch":2,"score":26.6,"rarity":2},
          {"id":711,"name":"南瓜怪人","batch":2,"score":24.8,"rarity":2},
          {"id":479,"name":"洛托姆","batch":2,"score":23.1,"rarity":2}
        ],
        commonList: [
          {"id":609,"name":"水晶灯火灵","batch":1,"score":68.4,"rarity":1},
          {"id":623,"name":"泥偶巨人","batch":1,"score":54.1,"rarity":1},
          {"id":709,"name":"朽木妖","batch":1,"score":40.2,"rarity":1},
          {"id":593,"name":"胖嘟嘟","batch":2,"score":35.7,"rarity":1}
        ]
      },
      {
        typeId: "dragon",
        type: "龙 Dragon",
        leg: "帝牙卢卡 / 焰白酋雷姆 / 莱希拉姆 / 暗黑酋雷姆",
        mega: "超级烈空坐 / 超级烈咬陆鲨 / 超级电龙",
        rare: "烈咬陆鲨 / 快龙 / 怪颚龙 / 三首恶龙 / 暴飞龙",
        common: "赤面龙 / 毒藻龙 / 刺龙王 / 沙漠蜻蜓",
        legendaryList: [
          {"id":483,"name":"帝牙卢卡","batch":1,"score":93,"rarity":3},
          {"id":64602,"name":"焰白酋雷姆","batch":1,"score":89.6,"rarity":3},
          {"id":643,"name":"莱希拉姆","batch":1,"score":87.5,"rarity":3},
          {"id":64601,"name":"暗黑酋雷姆","batch":2,"score":83.5,"rarity":3}
        ],
        megaList: [
          {"id":73841,"name":"超级烈空坐","batch":1,"score":78.3,"rarity":4,"isSupreme":true},
          {"id":74451,"name":"超级烈咬陆鲨","batch":1,"score":72,"rarity":2},
          {"id":71811,"name":"超级电龙","batch":1,"score":69.1,"rarity":2}
        ],
        rareList: [
          {"id":445,"name":"烈咬陆鲨","batch":1,"score":81.1,"rarity":2},
          {"id":149,"name":"快龙","batch":1,"score":65.3,"rarity":2},
          {"id":697,"name":"怪颚龙","batch":2,"score":62.7,"rarity":2},
          {"id":635,"name":"三首恶龙","batch":2,"score":58.8,"rarity":2},
          {"id":373,"name":"暴飞龙","batch":2,"score":53.2,"rarity":2}
        ],
        commonList: [
          {"id":621,"name":"赤面龙","batch":1,"score":33.9,"rarity":1},
          {"id":691,"name":"毒藻龙","batch":1,"score":33,"rarity":1},
          {"id":230,"name":"刺龙王","batch":2,"score":32.1,"rarity":1},
          {"id":330,"name":"沙漠蜻蜓","batch":3,"score":30.1,"rarity":1}
        ]
      },
      {
        typeId: "dark",
        type: "恶 Dark",
        leg: "伊裴尔塔尔 / 解放胡帕 / 阿尔宙斯（恶） / 达克莱伊",
        mega: "超级班基拉斯 / 超级暴鲤龙 / 超级黑鲁加",
        rare: "班基拉斯 / 三首恶龙 / 花岩怪 / 黑鲁加 / 乌贼王",
        common: "霸道熊猫 / 劈斩司令 / 玛狃拉 / 头巾混混",
        legendaryList: [
          {"id":717,"name":"伊裴尔塔尔","batch":1,"score":76.7,"rarity":3},
          {"id":72001,"name":"解放胡帕","batch":1,"score":47.2,"rarity":3},
          {"id":49315,"name":"阿尔宙斯（恶）","batch":2,"score":37.3,"rarity":4,"isSupreme":true},
          {"id":491,"name":"达克莱伊","batch":3,"score":25.1,"rarity":3}
        ],
        megaList: [
          {"id":72481,"name":"超级班基拉斯","batch":1,"score":76.3,"rarity":2},
          {"id":71301,"name":"超级暴鲤龙","batch":1,"score":65,"rarity":2},
          {"id":72291,"name":"超级黑鲁加","batch":2,"score":38.4,"rarity":2}
        ],
        rareList: [
          {"id":248,"name":"班基拉斯","batch":1,"score":76.8,"rarity":2},
          {"id":635,"name":"三首恶龙","batch":1,"score":58.8,"rarity":2},
          {"id":442,"name":"花岩怪","batch":1,"score":36.7,"rarity":2},
          {"id":229,"name":"黑鲁加","batch":2,"score":29.3,"rarity":2},
          {"id":687,"name":"乌贼王","batch":2,"score":28,"rarity":2}
        ],
        commonList: [
          {"id":675,"name":"霸道熊猫","batch":1,"score":64.8,"rarity":1},
          {"id":625,"name":"劈斩司令","batch":1,"score":49.1,"rarity":1},
          {"id":461,"name":"玛狃拉","batch":1,"score":47.5,"rarity":1},
          {"id":560,"name":"头巾混混","batch":2,"score":43.1,"rarity":1}
        ]
      },
      {
        typeId: "steel",
        type: "钢 Steel",
        leg: "帝牙卢卡 / 席多蓝恩 / 基拉祈 / 盖诺赛克特",
        mega: "超级巨金怪 / 超级巨钳螳螂 / 超级大钢蛇",
        rare: "巨金怪 / 龙头地鼠 / 巨钳螳螂 / 路卡利欧 / 帝王拿波",
        common: "自爆磁怪 / 骑士蜗牛 / 劈斩司令 / 坚果哑铃",
        legendaryList: [
          {"id":483,"name":"帝牙卢卡","batch":1,"score":93,"rarity":3},
          {"id":485,"name":"席多蓝恩","batch":1,"score":67.5,"rarity":3},
          {"id":385,"name":"基拉祈","batch":2,"score":44.6,"rarity":3},
          {"id":649,"name":"盖诺赛克特","batch":2,"score":36.1,"rarity":3}
        ],
        megaList: [
          {"id":73761,"name":"超级巨金怪","batch":1,"score":57.8,"rarity":2},
          {"id":72121,"name":"超级巨钳螳螂","batch":1,"score":52.8,"rarity":2},
          {"id":72081,"name":"超级大钢蛇","batch":2,"score":52,"rarity":2}
        ],
        rareList: [
          {"id":376,"name":"巨金怪","batch":1,"score":73.7,"rarity":2},
          {"id":530,"name":"龙头地鼠","batch":1,"score":57.8,"rarity":2},
          {"id":212,"name":"巨钳螳螂","batch":1,"score":54.2,"rarity":2},
          {"id":448,"name":"路卡利欧","batch":2,"score":49.5,"rarity":2},
          {"id":395,"name":"帝王拿波","batch":2,"score":48.4,"rarity":2}
        ],
        commonList: [
          {"id":462,"name":"自爆磁怪","batch":1,"score":79.9,"rarity":1},
          {"id":589,"name":"骑士蜗牛","batch":1,"score":77.6,"rarity":1},
          {"id":625,"name":"劈斩司令","batch":1,"score":49.1,"rarity":1},
          {"id":598,"name":"坚果哑铃","batch":2,"score":45,"rarity":1}
        ]
      },
      {
        typeId: "fairy",
        type: "妖精 Fairy",
        leg: "超级蒂安希 / 哲尔尼亚斯 / 阿尔宙斯（妖精） / 蒂安希",
        mega: "超级蒂安希 / 超级沙奈朵 / 超级七夕青鸟",
        rare: "沙奈朵 / 波克基斯 / 花洁夫人 / 仙子伊布 / 芳香精",
        common: "布鲁皇 / 皮可西 / 风妖精 / 魔墙人偶",
        legendaryList: [
          {"id":77191,"name":"超级蒂安希","batch":1,"score":56.1,"rarity":4,"isSupreme":true},
          {"id":716,"name":"哲尔尼亚斯","batch":1,"score":46.8,"rarity":3},
          {"id":49317,"name":"阿尔宙斯（妖精）","batch":2,"score":42.1,"rarity":4,"isSupreme":true},
          {"id":719,"name":"蒂安希","batch":3,"score":36.7,"rarity":3}
        ],
        megaList: [
          {"id":77191,"name":"超级蒂安希","batch":1,"score":59.3,"rarity":4,"isSupreme":true},
          {"id":72821,"name":"超级沙奈朵","batch":1,"score":41.4,"rarity":2},
          {"id":73341,"name":"超级七夕青鸟","batch":2,"score":35.9,"rarity":1}
        ],
        rareList: [
          {"id":282,"name":"沙奈朵","batch":1,"score":42.9,"rarity":2},
          {"id":468,"name":"波克基斯","batch":1,"score":36.5,"rarity":2},
          {"id":671,"name":"花洁夫人","batch":1,"score":32.2,"rarity":2},
          {"id":700,"name":"仙子伊布","batch":2,"score":31.1,"rarity":2},
          {"id":683,"name":"芳香精","batch":2,"score":28.2,"rarity":2}
        ],
        commonList: [
          {"id":210,"name":"布鲁皇","batch":1,"score":30.4,"rarity":1},
          {"id":36,"name":"皮可西","batch":1,"score":26.9,"rarity":1},
          {"id":547,"name":"风妖精","batch":2,"score":25.7,"rarity":1},
          {"id":122,"name":"魔墙人偶","batch":2,"score":24.2,"rarity":1}
        ]
      }
    ]
  },
  gemTypeOverview: [
    {
      typeId: "normal",
      type: "一般 Normal",
      legendary: [
        {"id":486,"name":"雷吉奇卡斯","batch":1,"score":51.5,"rarity":3},
        {"id":64801,"name":"美洛耶塔（舞步形态）","batch":1,"score":34.6,"rarity":3},
        {"id":493,"name":"阿尔宙斯","batch":2,"score":32.5,"rarity":4,"isSupreme":true},
        {"id":648,"name":"美洛耶塔","batch":3,"score":27.1,"rarity":3}
      ],
      mega: [
        {"id":74281,"name":"超级长耳兔","batch":1,"score":30.5,"rarity":1},
        {"id":71151,"name":"超级袋兽","batch":1,"score":30,"rarity":1},
        {"id":70181,"name":"超级大比鸟","batch":2,"score":27.9,"rarity":1}
      ],
      rare: [
        {"id":289,"name":"请假王","batch":1,"score":74.2,"rarity":2},
        {"id":628,"name":"勇士雄鹰","batch":1,"score":49.7,"rarity":2},
        {"id":143,"name":"卡比兽","batch":1,"score":42.3,"rarity":2},
        {"id":474,"name":"多边兽乙型","batch":2,"score":31.1,"rarity":2},
        {"id":626,"name":"爆炸头水牛","batch":2,"score":30.8,"rarity":2}
      ],
      common: [
        {"id":521,"name":"高傲雉鸡","batch":1,"score":37.8,"rarity":1},
        {"id":398,"name":"姆克鹰","batch":1,"score":34.4,"rarity":1},
        {"id":85,"name":"嘟嘟利","batch":1,"score":32.3,"rarity":1},
        {"id":217,"name":"圈圈熊","batch":2,"score":31,"rarity":1}
      ]
    },
    {
      typeId: "fire",
      type: "火 Fire",
      legendary: [
        {"id":73831,"name":"原始固拉多","batch":1,"score":96.6,"rarity":4,"isSupreme":true},
        {"id":250,"name":"凤王","batch":1,"score":92.9,"rarity":3},
        {"id":643,"name":"莱希拉姆","batch":2,"score":87.5,"rarity":3},
        {"id":485,"name":"席多蓝恩","batch":2,"score":67.5,"rarity":3}
      ],
      mega: [
        {"id":73831,"name":"原始固拉多","batch":1,"score":92.5,"rarity":4,"isSupreme":true},
        {"id":70062,"name":"超级喷火龙Y","batch":1,"score":54.4,"rarity":2},
        {"id":73231,"name":"超级喷火驼","batch":2,"score":51.1,"rarity":1}
      ],
      rare: [
        {"id":637,"name":"火神蛾","batch":1,"score":71.5,"rarity":2},
        {"id":500,"name":"炎武王","batch":1,"score":55.9,"rarity":2},
        {"id":157,"name":"火暴兽","batch":1,"score":48,"rarity":2},
        {"id":467,"name":"鸭嘴炎兽","batch":2,"score":47.6,"rarity":2},
        {"id":655,"name":"妖火红狐","batch":2,"score":45.2,"rarity":2}
      ],
      common: [
        {"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"score":98.8,"rarity":1},
        {"id":609,"name":"水晶灯火灵","batch":1,"score":68.4,"rarity":1},
        {"id":555,"name":"达摩狒狒","batch":1,"score":49.3,"rarity":1},
        {"id":59,"name":"风速狗","batch":2,"score":37.2,"rarity":1}
      ]
    },
    {
      typeId: "water",
      type: "水 Water",
      legendary: [
        {"id":73821,"name":"原始盖欧卡","batch":1,"score":99.5,"rarity":4,"isSupreme":true},
        {"id":382,"name":"盖欧卡","batch":1,"score":80,"rarity":3},
        {"id":484,"name":"帕路奇亚","batch":2,"score":64.5,"rarity":3},
        {"id":647,"name":"凯路迪欧","batch":2,"score":53,"rarity":3}
      ],
      mega: [
        {"id":73821,"name":"原始盖欧卡","batch":1,"score":98.8,"rarity":4,"isSupreme":true},
        {"id":71301,"name":"超级暴鲤龙","batch":1,"score":65,"rarity":2},
        {"id":72601,"name":"超级巨沼怪","batch":2,"score":50.5,"rarity":2}
      ],
      rare: [
        {"id":130,"name":"暴鲤龙","batch":1,"score":51.2,"rarity":2},
        {"id":395,"name":"帝王拿波","batch":1,"score":48.4,"rarity":2},
        {"id":260,"name":"巨沼怪","batch":1,"score":43.9,"rarity":2},
        {"id":693,"name":"钢炮臂虾","batch":2,"score":38.7,"rarity":2},
        {"id":47902,"name":"洛托姆（清洗形态）","batch":2,"score":38.5,"rarity":2}
      ],
      common: [
        {"id":369,"name":"古空棘鱼","batch":1,"score":49.5,"rarity":1},
        {"id":365,"name":"帝牙海狮","batch":1,"score":42.8,"rarity":1},
        {"id":80,"name":"呆壳兽","batch":1,"score":39.2,"rarity":1},
        {"id":199,"name":"呆呆王","batch":2,"score":36.2,"rarity":1}
      ]
    },
    {
      typeId: "electric",
      type: "电 Electric",
      legendary: [
        {"id":644,"name":"捷克罗姆","batch":1,"score":71.4,"rarity":3},
        {"id":145,"name":"闪电鸟","batch":1,"score":43.7,"rarity":3},
        {"id":49304,"name":"阿尔宙斯（电）","batch":2,"score":39,"rarity":4,"isSupreme":true},
        {"id":64201,"name":"雷电云（灵兽形态）","batch":2,"score":36.3,"rarity":3}
      ],
      mega: [
        {"id":71811,"name":"超级电龙","batch":1,"score":69.1,"rarity":2},
        {"id":73101,"name":"超级雷电兽","batch":2,"score":27.1,"rarity":1}
      ],
      rare: [
        {"id":181,"name":"电龙","batch":1,"score":42.8,"rarity":2},
        {"id":47901,"name":"洛托姆（加热形态）","batch":1,"score":40,"rarity":2},
        {"id":47902,"name":"洛托姆（清洗形态）","batch":1,"score":38.5,"rarity":2},
        {"id":47903,"name":"洛托姆（结冰形态）","batch":2,"score":37.2,"rarity":2},
        {"id":47905,"name":"洛托姆（切割形态）","batch":2,"score":32.9,"rarity":2}
      ],
      common: [
        {"id":462,"name":"自爆磁怪","batch":1,"score":79.9,"rarity":1},
        {"id":405,"name":"伦琴猫","batch":1,"score":30.9,"rarity":1},
        {"id":618,"name":"泥巴鱼","batch":1,"score":28.7,"rarity":0},
        {"id":171,"name":"电灯怪","batch":2,"score":27.7,"rarity":1}
      ]
    },
    {
      typeId: "grass",
      type: "草 Grass",
      legendary: [
        {"id":49303,"name":"阿尔宙斯（草）","batch":1,"score":34.7,"rarity":4,"isSupreme":true},
        {"id":251,"name":"时拉比","batch":1,"score":32.9,"rarity":3},
        {"id":49201,"name":"谢米（天空形态）","batch":2,"score":30.6,"rarity":3},
        {"id":492,"name":"谢米","batch":3,"score":28.2,"rarity":3}
      ],
      mega: [
        {"id":74601,"name":"超级暴雪王","batch":1,"score":50.2,"rarity":1},
        {"id":70031,"name":"超级妙蛙花","batch":2,"score":43.3,"rarity":2},
        {"id":72541,"name":"超级蜥蜴王","batch":2,"score":32.8,"rarity":2}
      ],
      rare: [
        {"id":652,"name":"布里卡隆","batch":1,"score":43.7,"rarity":2},
        {"id":389,"name":"土台龟","batch":1,"score":42.4,"rarity":2},
        {"id":3,"name":"妙蛙花","batch":1,"score":36.3,"rarity":2},
        {"id":470,"name":"叶伊布","batch":2,"score":33,"rarity":2},
        {"id":47905,"name":"洛托姆（切割形态）","batch":2,"score":32.9,"rarity":2}
      ],
      common: [
        {"id":103,"name":"椰蛋树","batch":1,"score":63.9,"rarity":1},
        {"id":407,"name":"罗丝雷朵","batch":1,"score":47.5,"rarity":1},
        {"id":465,"name":"巨蔓藤","batch":1,"score":47.1,"rarity":1},
        {"id":598,"name":"坚果哑铃","batch":2,"score":45,"rarity":1}
      ]
    },
    {
      typeId: "ice",
      type: "冰 Ice",
      legendary: [
        {"id":64602,"name":"焰白酋雷姆","batch":1,"score":89.6,"rarity":3},
        {"id":64601,"name":"暗黑酋雷姆","batch":1,"score":83.5,"rarity":3},
        {"id":646,"name":"酋雷姆","batch":2,"score":40.6,"rarity":3},
        {"id":49305,"name":"阿尔宙斯（冰）","batch":2,"score":37.9,"rarity":4,"isSupreme":true}
      ],
      mega: [
        {"id":74601,"name":"超级暴雪王","batch":1,"score":50.2,"rarity":1},
        {"id":73621,"name":"超级冰鬼护","batch":2,"score":30,"rarity":1}
      ],
      rare: [
        {"id":471,"name":"冰伊布","batch":1,"score":57.9,"rarity":2},
        {"id":131,"name":"拉普拉斯","batch":1,"score":37.5,"rarity":2},
        {"id":47903,"name":"洛托姆（结冰形态）","batch":1,"score":37.2,"rarity":2},
        {"id":699,"name":"冰雪巨龙","batch":2,"score":32.4,"rarity":2},
        {"id":713,"name":"冰岩怪","batch":2,"score":29.5,"rarity":2}
      ],
      common: [
        {"id":461,"name":"玛狃拉","batch":1,"score":47.5,"rarity":1},
        {"id":473,"name":"象牙猪","batch":1,"score":43.5,"rarity":1},
        {"id":365,"name":"帝牙海狮","batch":1,"score":42.8,"rarity":1},
        {"id":584,"name":"双倍多多冰","batch":2,"score":37,"rarity":1}
      ]
    },
    {
      typeId: "fighting",
      type: "格斗 Fighting",
      legendary: [
        {"id":71501,"name":"超级超梦X","batch":1,"score":85.5,"rarity":4,"isSupreme":true},
        {"id":647,"name":"凯路迪欧","batch":1,"score":53,"rarity":3},
        {"id":639,"name":"代拉基翁","batch":2,"score":45.1,"rarity":3},
        {"id":64801,"name":"美洛耶塔（舞步形态）","batch":2,"score":34.6,"rarity":3}
      ],
      mega: [
        {"id":71501,"name":"超级超梦X","batch":1,"score":87.8,"rarity":4,"isSupreme":true},
        {"id":72141,"name":"超级赫拉克罗斯","batch":1,"score":73.4,"rarity":2},
        {"id":72571,"name":"超级火焰鸡","batch":2,"score":49.7,"rarity":2}
      ],
      rare: [
        {"id":500,"name":"炎武王","batch":1,"score":55.9,"rarity":2},
        {"id":214,"name":"赫拉克罗斯","batch":1,"score":53.5,"rarity":2},
        {"id":448,"name":"路卡利欧","batch":1,"score":49.5,"rarity":2},
        {"id":475,"name":"艾路雷朵","batch":2,"score":44.4,"rarity":2},
        {"id":652,"name":"布里卡隆","batch":2,"score":43.7,"rarity":2}
      ],
      common: [
        {"id":675,"name":"霸道熊猫","batch":1,"score":64.8,"rarity":1},
        {"id":534,"name":"修建老匠","batch":1,"score":64.5,"rarity":1},
        {"id":68,"name":"怪力","batch":1,"score":50.6,"rarity":1},
        {"id":560,"name":"头巾混混","batch":2,"score":43.1,"rarity":1}
      ]
    },
    {
      typeId: "poison",
      type: "毒 Poison",
      legendary: [
        {"id":49307,"name":"阿尔宙斯（毒）","batch":1,"score":36.7,"rarity":4,"isSupreme":true}
      ],
      mega: [
        {"id":70031,"name":"超级妙蛙花","batch":1,"score":43.3,"rarity":2},
        {"id":70941,"name":"超级耿鬼","batch":2,"score":32.3,"rarity":2},
        {"id":70151,"name":"超级大针蜂","batch":2,"score":21.5,"rarity":1}
      ],
      rare: [
        {"id":3,"name":"妙蛙花","batch":1,"score":36.3,"rarity":2},
        {"id":94,"name":"耿鬼","batch":2,"score":26.6,"rarity":2}
      ],
      common: [
        {"id":407,"name":"罗丝雷朵","batch":1,"score":47.5,"rarity":1},
        {"id":45,"name":"霸王花","batch":1,"score":41,"rarity":1},
        {"id":435,"name":"坦克臭鼬","batch":1,"score":38,"rarity":1},
        {"id":89,"name":"臭臭泥","batch":2,"score":35,"rarity":1}
      ]
    },
    {
      typeId: "ground",
      type: "地面 Ground",
      legendary: [
        {"id":73831,"name":"原始固拉多","batch":1,"score":96.6,"rarity":4,"isSupreme":true},
        {"id":383,"name":"固拉多","batch":1,"score":59.1,"rarity":3},
        {"id":64501,"name":"土地云（灵兽形态）","batch":2,"score":47.5,"rarity":3},
        {"id":645,"name":"土地云","batch":2,"score":36.8,"rarity":3}
      ],
      mega: [
        {"id":73831,"name":"原始固拉多","batch":1,"score":92.5,"rarity":4,"isSupreme":true},
        {"id":74451,"name":"超级烈咬陆鲨","batch":1,"score":72,"rarity":2},
        {"id":72081,"name":"超级大钢蛇","batch":2,"score":52,"rarity":2}
      ],
      rare: [
        {"id":445,"name":"烈咬陆鲨","batch":1,"score":81.1,"rarity":2},
        {"id":530,"name":"龙头地鼠","batch":1,"score":57.8,"rarity":2},
        {"id":260,"name":"巨沼怪","batch":2,"score":43.9,"rarity":2},
        {"id":389,"name":"土台龟","batch":3,"score":42.4,"rarity":2},
        {"id":208,"name":"大钢蛇","batch":3,"score":32.2,"rarity":2}
      ],
      common: [
        {"id":464,"name":"超甲狂犀","batch":1,"score":76.6,"rarity":1},
        {"id":623,"name":"泥偶巨人","batch":1,"score":54.1,"rarity":1},
        {"id":473,"name":"象牙猪","batch":1,"score":43.5,"rarity":1},
        {"id":76,"name":"隆隆岩","batch":2,"score":42.2,"rarity":1}
      ]
    },
    {
      typeId: "flying",
      type: "飞行 Flying",
      legendary: [
        {"id":250,"name":"凤王","batch":1,"score":92.9,"rarity":3},
        {"id":73841,"name":"超级烈空坐","batch":1,"score":77.2,"rarity":4,"isSupreme":true},
        {"id":717,"name":"伊裴尔塔尔","batch":1,"score":76.7,"rarity":3},
        {"id":384,"name":"烈空坐","batch":2,"score":50.5,"rarity":3}
      ],
      mega: [
        {"id":73841,"name":"超级烈空坐","batch":1,"score":78.3,"rarity":4,"isSupreme":true},
        {"id":70062,"name":"超级喷火龙Y","batch":1,"score":54.4,"rarity":2},
        {"id":73731,"name":"超级暴飞龙","batch":2,"score":45.8,"rarity":2}
      ],
      rare: [
        {"id":149,"name":"快龙","batch":1,"score":65.3,"rarity":2},
        {"id":373,"name":"暴飞龙","batch":1,"score":53.2,"rarity":2},
        {"id":130,"name":"暴鲤龙","batch":1,"score":51.2,"rarity":2},
        {"id":628,"name":"勇士雄鹰","batch":2,"score":49.7,"rarity":2},
        {"id":567,"name":"始祖大鸟","batch":2,"score":48.5,"rarity":2}
      ],
      common: [
        {"id":430,"name":"乌鸦头头","batch":1,"score":37.8,"rarity":1},
        {"id":521,"name":"高傲雉鸡","batch":1,"score":37.8,"rarity":1},
        {"id":398,"name":"姆克鹰","batch":1,"score":34.4,"rarity":1},
        {"id":85,"name":"嘟嘟利","batch":2,"score":32.3,"rarity":1}
      ]
    },
    {
      typeId: "psychic",
      type: "超能力 Psychic",
      legendary: [
        {"id":71501,"name":"超级超梦X","batch":1,"score":85.5,"rarity":4,"isSupreme":true},
        {"id":71502,"name":"超级超梦Y","batch":1,"score":57.9,"rarity":4,"isSupreme":true},
        {"id":72001,"name":"解放胡帕","batch":1,"score":47.2,"rarity":3},
        {"id":494,"name":"比克提尼","batch":2,"score":46.9,"rarity":3}
      ],
      mega: [
        {"id":71501,"name":"超级超梦X","batch":1,"score":87.8,"rarity":4,"isSupreme":true},
        {"id":73761,"name":"超级巨金怪","batch":1,"score":57.8,"rarity":2},
        {"id":71502,"name":"超级超梦Y","batch":1,"score":57.1,"rarity":4,"isSupreme":true}
      ],
      rare: [
        {"id":376,"name":"巨金怪","batch":1,"score":73.7,"rarity":2},
        {"id":655,"name":"妖火红狐","batch":1,"score":45.2,"rarity":2},
        {"id":475,"name":"艾路雷朵","batch":2,"score":44.4,"rarity":2},
        {"id":282,"name":"沙奈朵","batch":2,"score":42.9,"rarity":2},
        {"id":65,"name":"胡地","batch":2,"score":32.7,"rarity":2}
      ],
      common: [
        {"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"score":98.8,"rarity":1},
        {"id":103,"name":"椰蛋树","batch":1,"score":63.9,"rarity":1},
        {"id":80,"name":"呆壳兽","batch":1,"score":39.2,"rarity":1},
        {"id":579,"name":"人造细胞卵","batch":2,"score":39,"rarity":1}
      ]
    },
    {
      typeId: "bug",
      type: "虫 Bug",
      legendary: [
        {"id":49311,"name":"阿尔宙斯（虫）","batch":1,"score":37.7,"rarity":4,"isSupreme":true},
        {"id":649,"name":"盖诺赛克特","batch":2,"score":36.1,"rarity":3}
      ],
      mega: [
        {"id":72141,"name":"超级赫拉克罗斯","batch":1,"score":73.4,"rarity":2},
        {"id":72121,"name":"超级巨钳螳螂","batch":1,"score":52.8,"rarity":2},
        {"id":71271,"name":"超级凯罗斯","batch":2,"score":40.2,"rarity":2}
      ],
      rare: [
        {"id":637,"name":"火神蛾","batch":1,"score":71.5,"rarity":2},
        {"id":212,"name":"巨钳螳螂","batch":1,"score":54.2,"rarity":2},
        {"id":214,"name":"赫拉克罗斯","batch":2,"score":53.5,"rarity":2},
        {"id":348,"name":"太古盔甲","batch":2,"score":34.8,"rarity":2},
        {"id":127,"name":"凯罗斯","batch":2,"score":27.3,"rarity":2}
      ],
      common: [
        {"id":589,"name":"骑士蜗牛","batch":1,"score":77.6,"rarity":1},
        {"id":558,"name":"岩殿居蟹","batch":1,"score":28.1,"rarity":1},
        {"id":416,"name":"蜂女王","batch":1,"score":26.6,"rarity":1},
        {"id":545,"name":"蜈蚣王","batch":2,"score":26.2,"rarity":1}
      ]
    },
    {
      typeId: "rock",
      type: "岩石 Rock",
      legendary: [
        {"id":77191,"name":"超级蒂安希","batch":1,"score":56.1,"rarity":4,"isSupreme":true},
        {"id":639,"name":"代拉基翁","batch":1,"score":45.1,"rarity":3},
        {"id":49312,"name":"阿尔宙斯（岩石）","batch":2,"score":39.2,"rarity":4,"isSupreme":true},
        {"id":719,"name":"蒂安希","batch":3,"score":36.7,"rarity":3}
      ],
      mega: [
        {"id":72481,"name":"超级班基拉斯","batch":1,"score":76.3,"rarity":2},
        {"id":77191,"name":"超级蒂安希","batch":2,"score":59.3,"rarity":4,"isSupreme":true},
        {"id":71421,"name":"超级化石翼龙","batch":2,"score":44.7,"rarity":2}
      ],
      rare: [
        {"id":248,"name":"班基拉斯","batch":1,"score":76.8,"rarity":2},
        {"id":409,"name":"战槌龙","batch":1,"score":68,"rarity":2},
        {"id":697,"name":"怪颚龙","batch":1,"score":62.7,"rarity":2},
        {"id":567,"name":"始祖大鸟","batch":2,"score":48.5,"rarity":2},
        {"id":306,"name":"波士可多拉","batch":2,"score":41.6,"rarity":2}
      ],
      common: [
        {"id":464,"name":"超甲狂犀","batch":1,"score":76.6,"rarity":1},
        {"id":526,"name":"庞岩怪","batch":1,"score":59.4,"rarity":1},
        {"id":369,"name":"古空棘鱼","batch":1,"score":49.5,"rarity":1},
        {"id":76,"name":"隆隆岩","batch":2,"score":42.2,"rarity":1}
      ]
    },
    {
      typeId: "ghost",
      type: "幽灵 Ghost",
      legendary: [
        {"id":48701,"name":"骑拉帝纳（起源形态）","batch":1,"score":44.9,"rarity":3},
        {"id":487,"name":"骑拉帝纳","batch":1,"score":44,"rarity":3},
        {"id":49313,"name":"阿尔宙斯（幽灵）","batch":2,"score":37.9,"rarity":4,"isSupreme":true},
        {"id":720,"name":"胡帕","batch":3,"score":36.4,"rarity":3}
      ],
      mega: [
        {"id":73541,"name":"超级诅咒娃娃","batch":1,"score":41.3,"rarity":1},
        {"id":70941,"name":"超级耿鬼","batch":2,"score":32.3,"rarity":2},
        {"id":73021,"name":"超级勾魂眼","batch":2,"score":23.2,"rarity":1}
      ],
      rare: [
        {"id":442,"name":"花岩怪","batch":1,"score":36.7,"rarity":2},
        {"id":68101,"name":"坚盾剑怪 (刀剑形态)","batch":1,"score":30.5,"rarity":2},
        {"id":94,"name":"耿鬼","batch":2,"score":26.6,"rarity":2},
        {"id":711,"name":"南瓜怪人","batch":2,"score":24.8,"rarity":2},
        {"id":479,"name":"洛托姆","batch":2,"score":23.1,"rarity":2}
      ],
      common: [
        {"id":609,"name":"水晶灯火灵","batch":1,"score":68.4,"rarity":1},
        {"id":623,"name":"泥偶巨人","batch":1,"score":54.1,"rarity":1},
        {"id":709,"name":"朽木妖","batch":1,"score":40.2,"rarity":1},
        {"id":593,"name":"胖嘟嘟","batch":2,"score":35.7,"rarity":1}
      ]
    },
    {
      typeId: "dragon",
      type: "龙 Dragon",
      legendary: [
        {"id":483,"name":"帝牙卢卡","batch":1,"score":93,"rarity":3},
        {"id":64602,"name":"焰白酋雷姆","batch":1,"score":89.6,"rarity":3},
        {"id":643,"name":"莱希拉姆","batch":1,"score":87.5,"rarity":3},
        {"id":64601,"name":"暗黑酋雷姆","batch":2,"score":83.5,"rarity":3}
      ],
      mega: [
        {"id":73841,"name":"超级烈空坐","batch":1,"score":78.3,"rarity":4,"isSupreme":true},
        {"id":74451,"name":"超级烈咬陆鲨","batch":1,"score":72,"rarity":2},
        {"id":71811,"name":"超级电龙","batch":1,"score":69.1,"rarity":2}
      ],
      rare: [
        {"id":445,"name":"烈咬陆鲨","batch":1,"score":81.1,"rarity":2},
        {"id":149,"name":"快龙","batch":1,"score":65.3,"rarity":2},
        {"id":697,"name":"怪颚龙","batch":2,"score":62.7,"rarity":2},
        {"id":635,"name":"三首恶龙","batch":2,"score":58.8,"rarity":2},
        {"id":373,"name":"暴飞龙","batch":2,"score":53.2,"rarity":2}
      ],
      common: [
        {"id":621,"name":"赤面龙","batch":1,"score":33.9,"rarity":1},
        {"id":691,"name":"毒藻龙","batch":1,"score":33,"rarity":1},
        {"id":230,"name":"刺龙王","batch":2,"score":32.1,"rarity":1},
        {"id":330,"name":"沙漠蜻蜓","batch":3,"score":30.1,"rarity":1}
      ]
    },
    {
      typeId: "dark",
      type: "恶 Dark",
      legendary: [
        {"id":717,"name":"伊裴尔塔尔","batch":1,"score":76.7,"rarity":3},
        {"id":72001,"name":"解放胡帕","batch":1,"score":47.2,"rarity":3},
        {"id":49315,"name":"阿尔宙斯（恶）","batch":2,"score":37.3,"rarity":4,"isSupreme":true},
        {"id":491,"name":"达克莱伊","batch":3,"score":25.1,"rarity":3}
      ],
      mega: [
        {"id":72481,"name":"超级班基拉斯","batch":1,"score":76.3,"rarity":2},
        {"id":71301,"name":"超级暴鲤龙","batch":1,"score":65,"rarity":2},
        {"id":72291,"name":"超级黑鲁加","batch":2,"score":38.4,"rarity":2}
      ],
      rare: [
        {"id":248,"name":"班基拉斯","batch":1,"score":76.8,"rarity":2},
        {"id":635,"name":"三首恶龙","batch":1,"score":58.8,"rarity":2},
        {"id":442,"name":"花岩怪","batch":1,"score":36.7,"rarity":2},
        {"id":229,"name":"黑鲁加","batch":2,"score":29.3,"rarity":2},
        {"id":687,"name":"乌贼王","batch":2,"score":28,"rarity":2}
      ],
      common: [
        {"id":675,"name":"霸道熊猫","batch":1,"score":64.8,"rarity":1},
        {"id":625,"name":"劈斩司令","batch":1,"score":49.1,"rarity":1},
        {"id":461,"name":"玛狃拉","batch":1,"score":47.5,"rarity":1},
        {"id":560,"name":"头巾混混","batch":2,"score":43.1,"rarity":1}
      ]
    },
    {
      typeId: "steel",
      type: "钢 Steel",
      legendary: [
        {"id":483,"name":"帝牙卢卡","batch":1,"score":93,"rarity":3},
        {"id":485,"name":"席多蓝恩","batch":1,"score":67.5,"rarity":3},
        {"id":385,"name":"基拉祈","batch":2,"score":44.6,"rarity":3},
        {"id":649,"name":"盖诺赛克特","batch":2,"score":36.1,"rarity":3}
      ],
      mega: [
        {"id":73761,"name":"超级巨金怪","batch":1,"score":57.8,"rarity":2},
        {"id":72121,"name":"超级巨钳螳螂","batch":1,"score":52.8,"rarity":2},
        {"id":72081,"name":"超级大钢蛇","batch":2,"score":52,"rarity":2}
      ],
      rare: [
        {"id":376,"name":"巨金怪","batch":1,"score":73.7,"rarity":2},
        {"id":530,"name":"龙头地鼠","batch":1,"score":57.8,"rarity":2},
        {"id":212,"name":"巨钳螳螂","batch":1,"score":54.2,"rarity":2},
        {"id":448,"name":"路卡利欧","batch":2,"score":49.5,"rarity":2},
        {"id":395,"name":"帝王拿波","batch":2,"score":48.4,"rarity":2}
      ],
      common: [
        {"id":462,"name":"自爆磁怪","batch":1,"score":79.9,"rarity":1},
        {"id":589,"name":"骑士蜗牛","batch":1,"score":77.6,"rarity":1},
        {"id":625,"name":"劈斩司令","batch":1,"score":49.1,"rarity":1},
        {"id":598,"name":"坚果哑铃","batch":2,"score":45,"rarity":1}
      ]
    },
    {
      typeId: "fairy",
      type: "妖精 Fairy",
      legendary: [
        {"id":77191,"name":"超级蒂安希","batch":1,"score":56.1,"rarity":4,"isSupreme":true},
        {"id":716,"name":"哲尔尼亚斯","batch":1,"score":46.8,"rarity":3},
        {"id":49317,"name":"阿尔宙斯（妖精）","batch":2,"score":42.1,"rarity":4,"isSupreme":true},
        {"id":719,"name":"蒂安希","batch":3,"score":36.7,"rarity":3}
      ],
      mega: [
        {"id":77191,"name":"超级蒂安希","batch":1,"score":59.3,"rarity":4,"isSupreme":true},
        {"id":72821,"name":"超级沙奈朵","batch":1,"score":41.4,"rarity":2},
        {"id":73341,"name":"超级七夕青鸟","batch":2,"score":35.9,"rarity":1}
      ],
      rare: [
        {"id":282,"name":"沙奈朵","batch":1,"score":42.9,"rarity":2},
        {"id":468,"name":"波克基斯","batch":1,"score":36.5,"rarity":2},
        {"id":671,"name":"花洁夫人","batch":1,"score":32.2,"rarity":2},
        {"id":700,"name":"仙子伊布","batch":2,"score":31.1,"rarity":2},
        {"id":683,"name":"芳香精","batch":2,"score":28.2,"rarity":2}
      ],
      common: [
        {"id":210,"name":"布鲁皇","batch":1,"score":30.4,"rarity":1},
        {"id":36,"name":"皮可西","batch":1,"score":26.9,"rarity":1},
        {"id":547,"name":"风妖精","batch":2,"score":25.7,"rarity":1},
        {"id":122,"name":"魔墙人偶","batch":2,"score":24.2,"rarity":1}
      ]
    }
  ],
  otherSystems: [
    {
      id: "mega",
      name: "Mega 进化与团本",
      cards: [
        {
          title: "核心规则与避坑（v0.6.422）",
          bullets: [
            "普通 Mega 进化保留等级、阶数、口味和异色状态。Mega 可接收培育屋同家族经验，无法提供支援效果。v0.6.24 起已移除「取回超级石」按钮，仅放生 Mega 宝可梦时返还其超级石。",
            "普通 Mega 按自身稀有度升阶，最低为罕见。只有传说 Mega、原始回归与 v0.6.40 升格为至尊稀有度的<strong>阿尔宙斯（全 18 形态）</strong>使用至尊宝石。",
            "<strong>每队限带 1 只 Mega（+ 最多 1 只传说）</strong>：精英战与章节 Mega 团本实机校验每队最多上场 <strong>1 只 Mega + 1 只传说</strong>；上场传说 Mega 将同时占用 1 个 Mega 位与 1 个传说位。",
            "<strong>普通石 / 闪光石分离与递增保底</strong>：首次掉落 10% 为闪光石；重复掉落普通石且缺闪光石时自动转为闪光石。野外（3%/1.5%/1%）自第 50/75/100 战起每次 +0.5%（喷火龙 X/Y 共享计数）；金色据点（1%，内置 15 场冷却）自第 35 次起 +0.5%；章节 Mega 团本（整点 7.5% 刷新，3% 掉石）自第 30 胜起 +0.5%（普通石到手后 Boss 必闪，闪光石第 10 胜起 +1%，双石齐备自动退出）；地下至尊晶洞（10%）自第 10 颗起 +2.5%（三石共享计数）；游乐厅推币机（10 代币/球）累计投 3,300 球保底必掉胡地石。"
          ]
        },
        {
          title: "42 颗 Mega 石、地下 v0.6.422 掉落与周二多首领 Mega 团本",
          bullets: [
            "<strong>地下探险（v0.6.40 重做）</strong>：每日基础 8 趟，买槽后依次增至 9、10、10 趟；<strong>移除树果掉落</strong>，改为提高 20–30% 糖果与 +15% 晶洞/金币；新增 <strong>F250+ 第 8 档（Band 8）</strong>，至尊晶洞权重跃升至 <strong>0.45（墙面）/ 0.57（守卫）</strong>，且守卫层启用独立权重表（<code>g</code>）；同异色态阿尔宙斯全 18 形态共享每日 1 趟与在途槽位锁（普通与异色分开计算）。至尊晶洞可开出全部 18 系至尊宝石，无需先持有对应的阿尔宙斯形态。传说 Mega 团本与阿尔宙斯精英也可获得至尊宝石，柜台不售。",
            "差不多娃娃石需要在培育屋照看 25 次孵化（支援位差不多娃娃同样计次）。地下至尊晶洞以 <strong>10% 基础概率</strong>（第 10 颗起每颗 +2.5% 保底，三石共享计数）产出化石翼龙石、大钢蛇石或勾魂眼石。",
            "<strong>周二多首领传说 Mega 团本 & 保底（v0.6.422）</strong>：巴黎时间周二按 4 组同场开放（<code>超梦 X/Y</code>、<code>蒂安希</code>、<code>拉帝亚斯/拉帝欧斯</code>、<code>盖欧卡/固拉多/烈空坐</code>），可自由切换挑战；无需进化石，基础 <strong>1%/球</strong> 捕获（支持离线续捕），<strong>普通与异色各自累计失败满 250 次后，下一次起每次 +0.1%，进度跨周二保留</strong>。捕获后开启精英 I–V（I/II/IV/V 共赠 4 颗至尊宝石，III 赠限定边框），解锁精英 V 后直接开启异色捕获。",
            "朋友狩猎按 18 种属性轮换（全属性日均含雷暴物种）。天气 Mega 团本每小时整点 7.5% 概率激活（不连刷；非团本时段雷暴/暴风雪降级为雨/雪），击败后基础掉石率 3%；Ch.89 精通塔可尔妮闪光路卡利欧石同属整点 7.5% 章节团本（无天气限制、击败 100% 必掉）。"
          ]
        }
      ]
    },
    {
      id: "tower",
      name: "战斗塔 (Battle Tower)",
      cards: [
        {
          title: "核心规则与入场门槛",
          bullets: [
            "每周轮替挑战：仅限已连通地区的宝可梦出战，且每轮同物种最多带 1 只。",
            "淘汰机制：若出战宝可梦等级落后当前层数对手超过 10 级，会直接退场。",
            "敌方从 Lv.50 开始，每层增加 1.5 级并向下取整，上限 Lv.100。35 层后使用阶数曲线，每 10 层出现首领；v0.6.40 起 <strong>201 / 211 / 221 层</strong>及以上敌方前 1 / 2 / 3 只必为异色并附带 <strong>+15% 属性</strong>。"
          ]
        },
        {
          title: "里程碑与 BP 商店优先级（v0.6.1 历史快照价）",
          bullets: [
            "每 10 层结算 BP（110 层后收益大幅提升），80 / 150 / 200 层必送闪光蛋（优先孵化未拥有闪光家族，闪光 Mega 亦计入所属家族）。",
            "50 / 90 / 100 / 150 层可解锁专属头像框与外观；v0.6.24 起异色图鉴加成在战斗塔与糖果工厂同步生效。",
            "BP 必买顺序：75 层解锁的 Starf Berry（325 BP，闪光 ×2）＞ Belue Berry（250 BP，孵蛋闪率翻倍）＞ Golden Razz / Enigma / Nanab（40 BP）＞ 彩色能量方块（20 BP）。"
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
            "当日首领以游戏内显示为准。巴黎时间跨日后，各地区的捕获保底分别重置。",
            "Boss 若处于自身本系天气，招式伤害额外 ×1.2。"
          ]
        },
        {
          title: "6v1 战斗与 150 次捕获保底",
          bullets: [
            "你上场 2 只主力，搭配 2 名各带 2 只非神兽的 AI 队友共 6v1 围殴（v0.6.24 起推荐队友取消属性减益，自带 I–III 阶并按训练家职业匹配属性）。",
            "击败 Boss 后每次投球固定 1% 捕获率（可无限投球，捕获后固定为 Lv.5）。",
            "同日同区连续失败 149 次，下一球保底。成功后清零，特殊活动单独结算。"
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
            "每天可派 10 只宝可梦共同攻击 Boss 1 次（v0.6.24 起通关卡洛斯联盟后每日 +1 次，共 2 次）；Boss 当日对应口味的属性 +20%。",
            "按伤害阶段掉落当日口味的彩色能量方块与彩虹方块：平日 14 阶共 30 颗彩色 + 3 颗彩虹方块（Rank V 额外给 3 颗彩虹方块，R6–R10 每阶 2 颗）；周末 18 阶共 36 颗彩色 + 5 颗彩虹方块。",
            "Boss 共有 I～X 阶成长，建议挑自己 10 只最高阶、高爆发输出集火。"
          ]
        }
      ]
    },
    {
      id: "candy",
      name: "糖果工厂 · 精英模式 & 世界首领",
      cards: [
        {
          title: "糖果工厂 (Candy Factory)",
          bullets: [
            "通关丰缘联盟后解锁，每日基础 1 次（v0.6.24 起通关卡洛斯联盟后每日 +1 趟，共 2 趟），携带 6 只宝可梦出战；选队界面支持一键「优化」且享受异色图鉴加成。",
            "内部按 Lv.80 → Lv.100 → 带阶数递增，每 5 层有休息营地回血。",
            "核心收益：稳定产出 XL / Big 经验糖果；v0.6.24 起<strong>取消每日神奇糖果上限</strong>，v0.6.242 调整为：30 层内每 10 层奖励 5 颗（10/20/30 层共 15 颗），之后每 20 层奖励 5 颗（50/70/90 层…）。"
          ]
        },
        {
          title: "精英模式 I–V & 阿尔宙斯二阶段（v0.6.422）",
          bullets: [
            "针对已通关区域与联盟开启 I～V 阶高难挑战，敌人均为 Lv.100 带升阶（每队限 <strong>1 传说 + 1 Mega</strong>）。v0.6.41 下调了精英 V 与异色对战难度。重复使用同一队伍不会额外提高难度。异色首领的全属性仍有 +15% 加成，盖诺赛克特的水流卡带形态有独立的异色对战系数。",
            "常规神兽与联盟精英 <strong>I–IV 阶全奖励传说宝石</strong>，仅 <strong>V 阶奖励专属头像框</strong>；胡帕精英 I 掉落惩戒之壶。解锁精英 V 即开启 <strong>1% 异色捕获（Chroma）</strong>并支持离线挂机。",
            "<strong>世界首领阿尔宙斯二阶段 & 精英 I–V（v0.6.40 新增）</strong>：首捕阿尔宙斯后触发二阶段 3 条护盾（3 个隐藏属性依次揭示，克制属性破盾伤害 <strong>×1.5</strong>，每日 3 次；阿尔宙斯本人禁入破盾与首领战）。破盾完成后团本延长 24 小时并开启<strong>阿尔宙斯精英 I–V</strong>：每周轮换 3 种属性（6 周轮遍 18 系），战斗中随机变系换场；I–IV 阶自选本周 1 颗对应系<strong>至尊宝石</strong>，V 阶开启 <strong>1% 异色阿尔宙斯</strong>三选一捕获。挑战阿尔宙斯不可借用好友宝可梦。",
            "入队时阿尔宙斯自动变身为最优石板形态。普通与异色阿尔宙斯各自独立统计 R5 形态，每种全属性 +1%，集齐同色 18 种后为 <strong>+20%</strong>。「众神之神」边框的收集进度可合并普通与异色形态。"
          ]
        }
      ]
    },
    {
      id: "pension",
      name: "培育屋孵蛋 & 刷闪指南（v0.6.422）",
      cards: [
        {
          title: "培育屋 Lv.1–Lv.8、百变怪专位与孵蛋效率",
          bullets: [
            "<strong>等级解锁取代金币买槽</strong>：通过寄放经验跳点（+1 分/只）、喂加速树果（分钟×4）与孵蛋（+250 分）累积积分，按 <code>60 / 800 / 2,500 / 6,000 / 13,000 / 25,000 / 44,000</code>（Lv.1–Lv.8）依次解锁最多 <strong>4 寄放位（客位）+ 4 孵化巢 + 2 支援位</strong>（历史孵蛋按 500 分/枚自动折算继承）。",
            "<strong>配对专位</strong>可放普通百变怪，不占客位或支援位。异色百变怪仍放在支援位。两者任一在场即可让符合条件的住客每 4 小时产蛋一次，同时放入仍享受异色蛋加成。",
            "<strong>孵化支援</strong>（吉利蛋、小福蛋或幸福蛋）将孵蛋时间从 270 分钟缩短到 210–260 分钟，并提供 <strong>10%–25% 双胞胎概率</strong>。双胞胎消耗 2 个序号与最多 2 颗靛莓果。比克提尼可让另一支援的有效阶位 +1。",
            "<strong>支援更换</strong>：异色百变怪、孵化支援、等级支援、比克提尼和蒂安希需停留 4 小时。其他支援可以随时换下，正在进行的搜寻会重置。Mega 无法提供支援。",
            "<strong>基拉祈每日心愿</strong>独立于培育屋。拥有基拉祈后，每天点击飞过屏幕的基拉祈可获得随机奖励，奖励随其阶位提升。",
            "<strong>经验与彩蛋调整</strong>：寄放客位每 5 分钟提供同家族经验（闪光亲代倍率 <strong>×5</strong>，v0.6.40 由 ×10 调整；重复孵出返还 <strong>30 颗</strong>同家族糖果）；探索培育屋场景全部 <strong>50 处互动彩蛋</strong>解锁 <code>penfun</code> 边框；皮卡丘/雷丘仍有 1% 概率孵出刺刺耳皮丘（#17201）；玛纳霏（#490）蛋锁闪，多边兽/沙铃仙人掌/钥圈儿不可孵蛋。"
          ]
        },
        {
          title: "全途径闪光概率总表（v0.6.422）",
          bullets: [
            "野外异色基础概率为 1/2048。地区图鉴集齐后升至 1/1024，叠加 Starf Berry 可达 1/512。异色图鉴每完成一成，该地区本人异色个体属性增加 2%，最高 20%。",
            "培育屋孵蛋基础：1/512；使用闪光亲代直接升至 1/16；预喂 Belue Berry（靛莓果，最多排队 4 颗）再 ×2 达 1/8。",
            "<strong>闪光百变怪支援加成（<code>egg.sd</code>）</strong>：将闪光百变怪放入支援位，按阶位 R0–R5 额外乘以 <strong>×1.05 / ×1.08 / ×1.10 / ×1.15 / ×1.20 / ×1.25</strong>，搭配比克提尼（#494）+1 阶最高 <strong>×1.30</strong>（闪亲 + 靛莓果 + ×1.30 单枚可达 <strong>16.25%</strong>）。"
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
            "单颗树果持续 1 小时（同种可叠加至 <strong>8 小时</strong>，离线照常生效；不同效果可并存）：Razz(×1.25 捕率)、Golden Razz(×1.5 捕率)、Nanab(×2 稀有度)、Enigma(×3 未捕获物种)、Starf(×2 闪率)、Pinap(+25% 经验)、Lansat(+25% 金币)、Bluk/Rowap/Pomeg(×2)、Cheri(×1)。",
            "离线进度最多结算 8 小时，团本、神兽区、Mega 团本、精英异色团本与战斗塔离线至少按 ×3 推进，保留全部经验和掉落。单次离线没有额外升级上限，仍受下一位训练家的等级限制。"
          ]
        },
        {
          title: "好友礼物、彩粉蝶花纹与每日团本",
          bullets: [
            "<strong>彩粉蝶·球球花纹（#66613）</strong>通关卡洛斯联盟后，每次开启好友礼物有 0.5% 概率获得，第 300 份礼物必得，礼物途径限 1 次。",
            "<strong>彩粉蝶·幻彩花纹（#66604）</strong>集齐其余 18 种常规花纹图鉴后自动解锁，无需球球花纹。球球花纹和幻彩花纹也都可能出现在卡洛斯每日团本。",
            "每日团本借用的好友宝可梦在捕获头目后才占用至次日。"
          ]
        },
        {
          title: "游戏厅 (Casino) · 商店与交换",
          bullets: [
            "老虎机 2,500 ₽/次（5 线同时判定，7-7-7 赔 220 币）；关都联盟后开放柏青哥，累计 25,000 / 50,000 / 100,000 / 150,000 / 200,000 币依次必得闪光多边兽 / 多边兽２型 / 多边兽乙型 / 沙铃仙人掌 / 钥圈儿；通关卡洛斯联盟后开放推币机（10 代币/球，累计投 <strong>3,300 球</strong>保底必掉胡地石，首次 10% 闪光石；v0.6.251 起掉落频率提高且两侧绿色中奖格加宽）。",
            "商店在野外捡过对应进化石后即永久解锁 100,000 ₽ 购买；连接绳（Link Cable，500,000 ₽）可直接替代通讯进化。多余道具按原价 25% 回收。",
            "<strong>世界训练家交换（v0.6.24–0.6.292 单人模式）</strong>：无需登录即可与世界训练家交换（最多挂 3 单，心愿单支持 5 普通 + 5 闪光且细分形态如彩粉蝶/洛托姆；任务限定种捕获后可换）。v0.6.28 新增<strong>每小时全球统一市场氛围</strong>（平静/正常/热闹/高峰）；v0.6.29 起热门物种提供双倍挂单并优化高需求闪单成交速度（高需求闪单 30 分钟内必成），流拍退回宝可梦与手续费且不占每日闪光额度。v0.6.292 修复单人/联网模式重复捕获经验异常。"
          ]
        }
      ]
    }
  ],

  // Formula-Driven Optimizer Roster (101 core Legendaries, Pseudo-Legendaries, Standard & Budget Pokémon)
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
    { id: 493, name: "阿尔宙斯", tier: "至尊", types: ["normal"], base: [120, 120, 120, 120, 120, 120], moves: [["normal", "spa", 100, "制裁光砾"], ["ground", "spa", 85, "大地之力"], ["ice", "spa", 85, "冰冻光束"]] },
    { id: 485, name: "席多兰恩", tier: "传说", types: ["fire", "steel"], base: [91, 90, 106, 130, 106, 77], moves: [["fire", "spa", 100, "熔岩风暴"], ["steel", "spa", 85, "加农光炮"], ["ground", "spa", 85, "大地之力"]] },
    { id: 645, name: "土地云", tier: "传说", types: ["ground", "flying"], base: [89, 125, 90, 115, 80, 101], moves: [["ground", "atk", 95, "地震"], ["flying", "atk", 85, "飞翔"], ["rock", "atk", 85, "尖石攻击"]] },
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

  // Complete Legend Challenge Boss Profiles (75 Total / 68 Elite, incl. Gen 6 Kalos 7 + 8 Legend Megas; baseline v0.5.191)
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
    { id: 488, gen: 4, name: "克雷色利亚 (#488 · 超能力)", types: ["psychic"], base: [120, 70, 110, 75, 120, 85], moves: [["psychic", "spa", 90], ["ice", "spa", 85]] },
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
    { id: 64904, gen: 5, hasElite: false, name: "盖诺赛克特·冰冻卡带 (#649 · 仅普通)", types: ["bug", "steel"], base: [71, 120, 95, 120, 95, 99], moves: [["ice", "spa", 95], ["bug", "spa", 90]] },
    // Gen 6 卡洛斯神兽 (7只)
    { id: 716, gen: 6, name: "哲尔尼亚斯 (#716 · 妖精 · 白天)", types: ["fairy"], base: [126, 131, 95, 131, 98, 99], moves: [["fairy", "spa", 95], ["normal", "atk", 90]] },
    { id: 717, gen: 6, name: "伊裴尔塔尔 (#717 · 恶/飞行 · 夜晚)", types: ["dark", "flying"], base: [126, 131, 95, 131, 98, 99], moves: [["flying", "spa", 80], ["dark", "spa", 90]] },
    { id: 718, gen: 6, name: "基格尔德 (#718 · 龙/地面)", types: ["dragon", "ground"], base: [108, 100, 121, 81, 95, 95], moves: [["ground", "atk", 90], ["dragon", "atk", 90]] },
    { id: 719, gen: 6, name: "蒂安希 (#719 · 岩石/妖精)", types: ["rock", "fairy"], base: [50, 100, 150, 100, 150, 50], moves: [["rock", "atk", 100], ["fairy", "spa", 95]] },
    { id: 720, gen: 6, name: "惩戒胡帕 (#720 · 超能力/幽灵)", types: ["psychic", "ghost"], base: [80, 110, 60, 150, 130, 70], moves: [["psychic", "spa", 80], ["ghost", "spa", 80]] },
    { id: 72001, gen: 6, name: "解放胡帕 (#720 · 超能力/恶)", types: ["psychic", "dark"], base: [80, 160, 60, 170, 130, 80], moves: [["dark", "atk", 100], ["psychic", "spa", 90]] },
    { id: 721, gen: 6, name: "波尔凯尼恩 (#721 · 火/水 · 雪天)", types: ["fire", "water"], base: [80, 110, 120, 130, 90, 70], moves: [["water", "spa", 110], ["fire", "spa", 110]] },
    // 传说 Mega 团本 (8只)
    { id: 71501, gen: 6, name: "超级超梦X (Mega团本 · 超能力/格斗)", types: ["psychic", "fighting"], base: [106, 190, 100, 154, 100, 130], moves: [["psychic", "spa", 130], ["fighting", "atk", 120]] },
    { id: 71502, gen: 6, name: "超级超梦Y (Mega团本 · 超能力)", types: ["psychic"], base: [106, 150, 70, 194, 120, 140], moves: [["psychic", "spa", 130], ["fighting", "spa", 80]] },
    { id: 73801, gen: 6, name: "超级拉帝亚斯 (Mega团本 · 龙/超能力)", types: ["dragon", "psychic"], base: [80, 100, 120, 140, 150, 110], moves: [["psychic", "spa", 95], ["dragon", "spa", 90]] },
    { id: 73811, gen: 6, name: "超级拉帝欧斯 (Mega团本 · 龙/超能力)", types: ["dragon", "psychic"], base: [80, 130, 100, 160, 120, 110], moves: [["psychic", "spa", 95], ["dragon", "spa", 90]] },
    { id: 73821, gen: 6, name: "原始盖欧卡 (Mega团本 · 水)", types: ["water"], base: [100, 150, 90, 180, 160, 90], moves: [["water", "spa", 110], ["ice", "spa", 90]] },
    { id: 73831, gen: 6, name: "原始固拉多 (Mega团本 · 地面/火)", types: ["ground", "fire"], base: [100, 180, 160, 150, 90, 90], moves: [["ground", "atk", 120], ["fire", "atk", 100]] },
    { id: 73841, gen: 6, name: "超级烈空坐 (Mega团本 · 龙/飞行)", types: ["dragon", "flying"], base: [105, 180, 100, 180, 100, 115], moves: [["flying", "atk", 120], ["dragon", "atk", 120]] },
    { id: 77191, gen: 6, name: "超级蒂安希 (Mega团本 · 岩石/妖精)", types: ["rock", "fairy"], base: [50, 160, 110, 160, 110, 110], moves: [["rock", "atk", 100], ["fairy", "spa", 95]] }
  ],

  // v0.5.191 二维养成优先级矩阵（50% 终局 + 50% 资源）与终局实测基准
  rarityChangesV61: [
    {
      "id": 464,
      "name": "超甲狂犀",
      "types": "地面/岩石",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 64.4,
      "newCombo": 78.6,
      "dir": "down"
    },
    {
      "id": 462,
      "name": "自爆磁怪",
      "types": "电/钢",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 55.3,
      "newCombo": 77,
      "dir": "down"
    },
    {
      "id": 609,
      "name": "水晶灯火灵",
      "types": "幽灵/火",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 54.8,
      "newCombo": 75,
      "dir": "down"
    },
    {
      "id": 365,
      "name": "帝牙海狮",
      "types": "冰/水",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 53.5,
      "newCombo": 73,
      "dir": "down"
    },
    {
      "id": 130,
      "name": "暴鲤龙",
      "types": "水/飞行",
      "oldTier": "稀有",
      "newTier": "稀有",
      "oldPrice": 340,
      "newPrice": 340,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 44.7,
      "newCombo": 69.2,
      "dir": "down",
      "note": "v0.6.1 曾列为罕见；v0.6.292 实机 tiers[130]=2（稀有）"
    },
    {
      "id": 45,
      "name": "霸王花",
      "types": "草/毒",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 40.9,
      "newCombo": 65,
      "dir": "down"
    },
    {
      "id": 103,
      "name": "椰蛋树",
      "types": "草/超能力",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 43.9,
      "newCombo": 64.5,
      "dir": "down"
    },
    {
      "id": 534,
      "name": "修建老匠",
      "types": "格斗",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 14.4,
      "newDays": 10.7,
      "end": 41.3,
      "newCombo": 56.1,
      "dir": "down"
    },
    {
      "id": 465,
      "name": "巨蔓藤",
      "types": "草",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 14.4,
      "newDays": 10.7,
      "end": 32.9,
      "newCombo": 50.4,
      "dir": "down"
    },
    {
      "id": 68,
      "name": "怪力",
      "types": "格斗",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 14.4,
      "newDays": 10.7,
      "end": 35.3,
      "newCombo": 49.5,
      "dir": "down"
    },
    {
      "id": 59,
      "name": "风速狗",
      "types": "火",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 14.4,
      "newDays": 10.7,
      "end": 30.1,
      "newCombo": 49.1,
      "dir": "down"
    },
    {
      "id": 473,
      "name": "象牙猪",
      "types": "冰/地面",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 17.3,
      "newCombo": 43.3,
      "dir": "down"
    },
    {
      "id": 369,
      "name": "古空棘鱼",
      "types": "水/岩石",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 21.1,
      "newCombo": 43,
      "dir": "down"
    },
    {
      "id": 521,
      "name": "高傲雉鸡",
      "types": "一般/飞行",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 15.8,
      "newCombo": 42.1,
      "dir": "down"
    },
    {
      "id": 625,
      "name": "劈斩司令",
      "types": "恶/钢",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 21.3,
      "newCombo": 39.4,
      "dir": "down"
    },
    {
      "id": 76,
      "name": "隆隆岩",
      "types": "岩石/地面",
      "oldTier": "稀有",
      "newTier": "罕见",
      "oldPrice": 340,
      "newPrice": 170,
      "oldDays": 9.3,
      "newDays": 8.2,
      "end": 17.3,
      "newCombo": 39.4,
      "dir": "down"
    }
  ],

  priority2D: {
    version: "v0.6.292 (全模型多批次 Box 扩充)",
    shinyTop5: [
      {"id":55501,"name":"达摩狒狒 (达摩模式)","score":"98.8","note":"罕见主力 · 神兽16场 · 洞窟4/6主题 · 联盟4区"},
      {"id":445,"name":"烈咬陆鲨","score":"81.1","note":"稀有主力 · 神兽14场 · 洞窟4/6主题 · 联盟2区"},
      {"id":462,"name":"自爆磁怪","score":"79.9","note":"罕见主力 · 神兽14场 · 洞窟2/6主题 · 联盟5区"},
      {"id":589,"name":"骑士蜗牛","score":"77.6","note":"罕见主力 · 神兽24场 · 洞窟2/6主题 · 联盟4区"},
      {"id":248,"name":"班基拉斯","score":"76.8","note":"稀有主力 · 神兽32场 · 洞窟1/6主题 · 联盟4区"}
    ],
    tasteTop5: [
      {"id":73821,"name":"原始盖欧卡","score":"99.5","note":"涩(特攻) · 神兽13场 · 洞窟5/6主题"},
      {"id":73831,"name":"原始固拉多","score":"96.6","note":"辣(物攻) · 神兽16场 · 洞窟6/6主题"},
      {"id":250,"name":"凤王","score":"95.6","note":"辣(物攻) · 神兽33场 · 洞窟3/6主题"},
      {"id":483,"name":"帝牙卢卡","score":"92.0","note":"涩(特攻) · 神兽16场 · 洞窟4/6主题"},
      {"id":64602,"name":"焰白酋雷姆","score":"88.0","note":"涩(特攻) · 神兽29场 · 洞窟3/6主题"}
    ],
    rankTop5: [
      {"id":73821,"name":"原始盖欧卡","score":"99.5","days15":"晶洞/团本","note":"至尊 · 神兽13场 · 洞窟5/6主题 · 联盟4区"},
      {"id":73831,"name":"原始固拉多","score":"96.6","days15":"晶洞/团本","note":"至尊 · 神兽16场 · 洞窟6/6主题 · 联盟1区"},
      {"id":483,"name":"帝牙卢卡","score":"93.0","days15":"29天","note":"传说 · 神兽16场 · 洞窟4/6主题 · 联盟4区"},
      {"id":250,"name":"凤王","score":"92.9","days15":"29天","note":"传说 · 神兽33场 · 洞窟3/6主题 · 联盟1区"},
      {"id":64602,"name":"焰白酋雷姆","score":"89.6","days15":"29天","note":"传说 · 神兽29场 · 洞窟3/6主题 · 联盟2区"}
    ],
    scenarios: {
      overall: {
        key: "overall",
        name: "全场景综合 Box 扩充路线",
        shortName: "全场景综合",
        desc: "综合神兽/精英（28%）、地下洞窟多队（28%）、联盟精英（14%）、方块首领（12%）、糖果工厂（10%）与阿尔宙斯破盾（8%）实机模型，按第 1 批核心 → 第 2 批多队扩充 → 第 3 批深度补强系统搭建 Box。",
        pools: {
          all: [
            {"rank":1,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99.5,"metric":"神兽13场 · 洞窟5/6主题 · 联盟4区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":2,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":96.6,"metric":"神兽16场 · 洞窟6/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":3,"id":483,"name":"帝牙卢卡","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":93,"metric":"神兽16场 · 洞窟4/6主题 · 联盟4区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 钢 / 龙系宝石升阶"},
            {"rank":4,"id":250,"name":"凤王","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.9,"metric":"神兽33场 · 洞窟3/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 推荐辣(物攻) · 火 / 飞行系宝石升阶"},
            {"rank":5,"id":64602,"name":"焰白酋雷姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":89.6,"metric":"神兽29场 · 洞窟3/6主题 · 联盟2区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻120/特攻170/速95） · 推荐涩(特攻) · 龙 / 冰系宝石升阶"},
            {"rank":6,"id":643,"name":"莱希拉姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":87.5,"metric":"神兽15场 · 洞窟4/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 龙 / 火系宝石升阶"},
            {"rank":7,"id":71501,"name":"超级超梦X","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":85.5,"metric":"神兽14场 · 洞窟5/6主题 · 联盟0区","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":8,"id":64601,"name":"暗黑酋雷姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":83.5,"metric":"神兽26场 · 洞窟1/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻170/特攻120/速95） · 推荐辣(物攻) · 龙 / 冰系宝石升阶"},
            {"rank":9,"id":382,"name":"盖欧卡","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":80,"metric":"神兽7场 · 洞窟4/6主题 · 联盟2区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP100/攻100/特攻150/速90） · 推荐涩(特攻) · 水系宝石升阶"},
            {"rank":10,"id":72481,"name":"超级班基拉斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":77.3,"metric":"神兽29场 · 洞窟2/6主题 · 联盟2区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP100/攻164/特攻95/速71） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":11,"id":73841,"name":"超级烈空坐","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":77.2,"metric":"神兽10场 · 洞窟5/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 推荐涩(特攻) · 龙 / 飞行系至尊宝石升阶"},
            {"rank":12,"id":717,"name":"伊裴尔塔尔","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":76.7,"metric":"神兽11场 · 洞窟2/6主题 · 联盟2区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 推荐辣(物攻) · 恶 / 飞行系宝石升阶"},
            {"rank":13,"id":72141,"name":"超级赫拉克罗斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":74.5,"metric":"神兽20场 · 洞窟2/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 600（HP80/攻185/特攻40/速75） · 推荐辣(物攻) · 虫 / 格斗系宝石升阶"},
            {"rank":14,"id":55501,"name":"达摩狒狒 (达摩模式)","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":71.9,"metric":"神兽16场 · 洞窟4/6主题 · 联盟4区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 540（HP105/攻30/特攻140/速55） · 推荐涩(特攻) · 火 / 超能力系宝石升阶"},
            {"rank":15,"id":644,"name":"捷克罗姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":71.4,"metric":"神兽13场 · 洞窟2/6主题 · 联盟0区","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 680（HP100/攻150/特攻120/速90） · 推荐辣(物攻) · 龙 / 电系宝石升阶"},
            {"rank":16,"id":485,"name":"席多蓝恩","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":67.5,"metric":"神兽9场 · 洞窟3/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 600（HP91/攻90/特攻130/速77） · 推荐涩(特攻) · 火 / 钢系宝石升阶"},
            {"rank":17,"id":74451,"name":"超级烈咬陆鲨","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":65.9,"metric":"神兽12场 · 洞窟3/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP108/攻170/特攻120/速92） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"},
            {"rank":18,"id":248,"name":"班基拉斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":65.9,"metric":"神兽32场 · 洞窟1/6主题 · 联盟4区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP100/攻134/特攻95/速61） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"}
          ],
          mega: [
            {"rank":1,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":98.8,"metric":"神兽13场 · 洞窟5/6主题 · 联盟4区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":2,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.5,"metric":"神兽16场 · 洞窟6/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":3,"id":71501,"name":"超级超梦X","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":87.8,"metric":"神兽14场 · 洞窟5/6主题 · 联盟0区","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":4,"id":73841,"name":"超级烈空坐","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":78.3,"metric":"神兽10场 · 洞窟5/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 推荐涩(特攻) · 龙 / 飞行系至尊宝石升阶"},
            {"rank":5,"id":72481,"name":"超级班基拉斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":76.3,"metric":"神兽29场 · 洞窟2/6主题 · 联盟2区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP100/攻164/特攻95/速71） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":6,"id":72141,"name":"超级赫拉克罗斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":73.4,"metric":"神兽20场 · 洞窟2/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 600（HP80/攻185/特攻40/速75） · 推荐辣(物攻) · 虫 / 格斗系宝石升阶"},
            {"rank":7,"id":74451,"name":"超级烈咬陆鲨","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":72,"metric":"神兽12场 · 洞窟3/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP108/攻170/特攻120/速92） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"},
            {"rank":8,"id":71811,"name":"超级电龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":69.1,"metric":"神兽11场 · 洞窟3/6主题 · 联盟1区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 610（HP90/攻95/特攻165/速45） · 推荐涩(特攻) · 电 / 龙系宝石升阶"},
            {"rank":9,"id":71301,"name":"超级暴鲤龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":65,"metric":"神兽10场 · 洞窟2/6主题 · 联盟3区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 640（HP95/攻155/特攻70/速81） · 推荐辣(物攻) · 水 / 恶系宝石升阶"},
            {"rank":10,"id":77191,"name":"超级蒂安希","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":59.3,"metric":"神兽8场 · 洞窟1/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 700（HP50/攻160/特攻160/速110） · 推荐涩(特攻) · 岩石 / 妖精系至尊宝石升阶"},
            {"rank":11,"id":73761,"name":"超级巨金怪","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":57.8,"metric":"神兽6场 · 洞窟1/6主题 · 联盟3区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 700（HP80/攻145/特攻105/速110） · 推荐辣(物攻) · 钢 / 超能力系宝石升阶"},
            {"rank":12,"id":71502,"name":"超级超梦Y","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":57.1,"metric":"神兽4场 · 洞窟2/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"BST 780（HP106/攻150/特攻194/速140） · 推荐涩(特攻) · 超能力系至尊宝石升阶"},
            {"rank":13,"id":70062,"name":"超级喷火龙Y","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":54.4,"metric":"神兽6场 · 洞窟1/6主题 · 联盟1区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","破盾"],"detail":"BST 634（HP78/攻104/特攻159/速100） · 推荐涩(特攻) · 火 / 飞行系宝石升阶"},
            {"rank":14,"id":72121,"name":"超级巨钳螳螂","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":52.8,"metric":"神兽9场 · 洞窟1/6主题 · 联盟0区","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 600（HP70/攻150/特攻65/速75） · 推荐辣(物攻) · 虫 / 钢系宝石升阶"},
            {"rank":15,"id":72081,"name":"超级大钢蛇","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":52,"metric":"神兽5场 · 洞窟3/6主题 · 联盟0区","flavor":"辣(物攻)","roles":["神兽","洞窟"],"detail":"BST 610（HP75/攻125/特攻55/速30） · 推荐辣(物攻) · 钢 / 地面系宝石升阶"},
            {"rank":16,"id":73231,"name":"超级喷火驼","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"score":51.1,"metric":"神兽7场 · 洞窟1/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","方块"],"detail":"BST 560（HP70/攻120/特攻145/速20） · 推荐涩(特攻) · 火 / 地面系宝石升阶"},
            {"rank":17,"id":72601,"name":"超级巨沼怪","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":50.5,"metric":"神兽4场 · 洞窟2/6主题 · 联盟0区","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 635（HP100/攻150/特攻95/速70） · 推荐辣(物攻) · 水 / 地面系宝石升阶"},
            {"rank":18,"id":74601,"name":"超级暴雪王","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"score":50.2,"metric":"神兽15场 · 洞窟1/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟"],"detail":"BST 594（HP90/攻132/特攻132/速30） · 推荐涩(特攻) · 草 / 冰系宝石升阶"}
          ],
          legend: [
            {"rank":1,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99.5,"metric":"神兽13场 · 洞窟5/6主题 · 联盟4区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":2,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":96.6,"metric":"神兽16场 · 洞窟6/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":3,"id":483,"name":"帝牙卢卡","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":93,"metric":"神兽16场 · 洞窟4/6主题 · 联盟4区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 钢 / 龙系宝石升阶"},
            {"rank":4,"id":250,"name":"凤王","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.9,"metric":"神兽33场 · 洞窟3/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 推荐辣(物攻) · 火 / 飞行系宝石升阶"},
            {"rank":5,"id":64602,"name":"焰白酋雷姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":89.6,"metric":"神兽29场 · 洞窟3/6主题 · 联盟2区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻120/特攻170/速95） · 推荐涩(特攻) · 龙 / 冰系宝石升阶"},
            {"rank":6,"id":643,"name":"莱希拉姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":87.5,"metric":"神兽15场 · 洞窟4/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 龙 / 火系宝石升阶"},
            {"rank":7,"id":71501,"name":"超级超梦X","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":85.5,"metric":"神兽14场 · 洞窟5/6主题 · 联盟0区","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":8,"id":64601,"name":"暗黑酋雷姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":83.5,"metric":"神兽26场 · 洞窟1/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻170/特攻120/速95） · 推荐辣(物攻) · 龙 / 冰系宝石升阶"},
            {"rank":9,"id":382,"name":"盖欧卡","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":80,"metric":"神兽7场 · 洞窟4/6主题 · 联盟2区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP100/攻100/特攻150/速90） · 推荐涩(特攻) · 水系宝石升阶"},
            {"rank":10,"id":73841,"name":"超级烈空坐","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":77.2,"metric":"神兽10场 · 洞窟5/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 推荐涩(特攻) · 龙 / 飞行系至尊宝石升阶"},
            {"rank":11,"id":717,"name":"伊裴尔塔尔","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":76.7,"metric":"神兽11场 · 洞窟2/6主题 · 联盟2区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 推荐辣(物攻) · 恶 / 飞行系宝石升阶"},
            {"rank":12,"id":644,"name":"捷克罗姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":71.4,"metric":"神兽13场 · 洞窟2/6主题 · 联盟0区","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 680（HP100/攻150/特攻120/速90） · 推荐辣(物攻) · 龙 / 电系宝石升阶"},
            {"rank":13,"id":485,"name":"席多蓝恩","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":67.5,"metric":"神兽9场 · 洞窟3/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 600（HP91/攻90/特攻130/速77） · 推荐涩(特攻) · 火 / 钢系宝石升阶"},
            {"rank":14,"id":484,"name":"帕路奇亚","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":64.5,"metric":"神兽5场 · 洞窟2/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP90/攻120/特攻150/速100） · 推荐涩(特攻) · 水 / 龙系宝石升阶"},
            {"rank":15,"id":383,"name":"固拉多","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":59.1,"metric":"神兽5场 · 洞窟0/6主题 · 联盟0区","flavor":"辣(物攻)","roles":["神兽","糖果","破盾","方块"],"detail":"BST 670（HP100/攻150/特攻100/速90） · 推荐辣(物攻) · 地面系宝石升阶"},
            {"rank":16,"id":71502,"name":"超级超梦Y","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":57.9,"metric":"神兽4场 · 洞窟2/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"BST 780（HP106/攻150/特攻194/速140） · 推荐涩(特攻) · 超能力系至尊宝石升阶"},
            {"rank":17,"id":77191,"name":"超级蒂安希","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":56.1,"metric":"神兽8场 · 洞窟1/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 700（HP50/攻160/特攻160/速110） · 推荐涩(特攻) · 岩石 / 妖精系至尊宝石升阶"},
            {"rank":18,"id":647,"name":"凯路迪欧","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":53,"metric":"神兽9场 · 洞窟1/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 580（HP91/攻72/特攻129/速108） · 推荐涩(特攻) · 水 / 格斗系宝石升阶"}
          ],
          nonLegend: [
            {"rank":1,"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":98.8,"metric":"神兽16场 · 洞窟4/6主题 · 联盟4区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 540（HP105/攻30/特攻140/速55） · 推荐涩(特攻) · 火 / 超能力系宝石升阶"},
            {"rank":2,"id":445,"name":"烈咬陆鲨","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":81.1,"metric":"神兽14场 · 洞窟4/6主题 · 联盟2区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP108/攻130/特攻80/速102） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"},
            {"rank":3,"id":462,"name":"自爆磁怪","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":79.9,"metric":"神兽14场 · 洞窟2/6主题 · 联盟5区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 535（HP70/攻70/特攻130/速60） · 推荐涩(特攻) · 电 / 钢系宝石升阶"},
            {"rank":4,"id":589,"name":"骑士蜗牛","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":77.6,"metric":"神兽24场 · 洞窟2/6主题 · 联盟4区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 495（HP70/攻135/特攻60/速20） · 推荐辣(物攻) · 虫 / 钢系宝石升阶"},
            {"rank":5,"id":248,"name":"班基拉斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":76.8,"metric":"神兽32场 · 洞窟1/6主题 · 联盟4区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP100/攻134/特攻95/速61） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":6,"id":464,"name":"超甲狂犀","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":76.6,"metric":"神兽16场 · 洞窟2/6主题 · 联盟2区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 535（HP115/攻140/特攻55/速40） · 推荐辣(物攻) · 地面 / 岩石系宝石升阶"},
            {"rank":7,"id":289,"name":"请假王","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":74.2,"metric":"神兽0场 · 洞窟5/6主题 · 联盟6区","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP150/攻160/特攻95/速100） · 推荐辣(物攻) · 一般系宝石升阶"},
            {"rank":8,"id":376,"name":"巨金怪","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":73.7,"metric":"神兽7场 · 洞窟3/6主题 · 联盟5区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP80/攻135/特攻95/速70） · 推荐辣(物攻) · 钢 / 超能力系宝石升阶"},
            {"rank":9,"id":637,"name":"火神蛾","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":71.5,"metric":"神兽17场 · 洞窟2/6主题 · 联盟1区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 550（HP85/攻60/特攻135/速100） · 推荐涩(特攻) · 虫 / 火系宝石升阶"},
            {"rank":10,"id":609,"name":"水晶灯火灵","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":68.4,"metric":"神兽14场 · 洞窟2/6主题 · 联盟0区","flavor":"涩(特攻)","roles":["神兽","洞窟","方块"],"detail":"BST 520（HP60/攻55/特攻145/速80） · 推荐涩(特攻) · 幽灵 / 火系宝石升阶"},
            {"rank":11,"id":409,"name":"战槌龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":68,"metric":"神兽21场 · 洞窟0/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","联盟","破盾","方块"],"detail":"BST 495（HP97/攻165/特攻65/速58） · 推荐辣(物攻) · 岩石系宝石升阶"},
            {"rank":12,"id":149,"name":"快龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":65.3,"metric":"神兽8场 · 洞窟4/6主题 · 联盟2区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP91/攻134/特攻100/速80） · 推荐辣(物攻) · 龙 / 飞行系宝石升阶"},
            {"rank":13,"id":675,"name":"霸道熊猫","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":64.8,"metric":"神兽15场 · 洞窟1/6主题 · 联盟2区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 495（HP95/攻124/特攻69/速58） · 推荐辣(物攻) · 格斗 / 恶系宝石升阶"},
            {"rank":14,"id":534,"name":"修建老匠","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":64.5,"metric":"神兽13场 · 洞窟1/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 505（HP105/攻140/特攻55/速45） · 推荐辣(物攻) · 格斗系宝石升阶"},
            {"rank":15,"id":103,"name":"椰蛋树","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":63.9,"metric":"神兽8场 · 洞窟1/6主题 · 联盟2区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 530（HP95/攻95/特攻125/速55） · 推荐涩(特攻) · 草 / 超能力系宝石升阶"},
            {"rank":16,"id":697,"name":"怪颚龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":62.7,"metric":"神兽13场 · 洞窟2/6主题 · 联盟1区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 521（HP82/攻121/特攻69/速71） · 推荐辣(物攻) · 岩石 / 龙系宝石升阶"},
            {"rank":17,"id":526,"name":"庞岩怪","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":59.4,"metric":"神兽14场 · 洞窟1/6主题 · 联盟2区","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 515（HP85/攻135/特攻60/速25） · 推荐辣(物攻) · 岩石系宝石升阶"},
            {"rank":18,"id":635,"name":"三首恶龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":58.8,"metric":"神兽14场 · 洞窟1/6主题 · 联盟4区","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP92/攻105/特攻125/速98） · 推荐涩(特攻) · 恶 / 龙系宝石升阶"}
          ]
        }
      },
      boss: {
        key: "boss",
        name: "神兽 / 精英挑战 (86 Boss)",
        shortName: "神兽/精英",
        desc: "基于 75 个精英 V 挑战（限 1 传说 + 1 Mega）与 11 个普通首领/天气 Mega 团本实机配队与全图鉴打分，兼顾最优 1 队、第 2 批替代克制与非传说 4 人主力位。",
        pools: {
          all: [
            {"rank":1,"id":64602,"name":"焰白酋雷姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":94.2,"metric":"神兽/精英29场（最优1/2队27 · 常驻Top6 25）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻120/特攻170/速95） · 推荐涩(特攻) · 龙 / 冰系宝石升阶"},
            {"rank":2,"id":250,"name":"凤王","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.9,"metric":"神兽/精英33场（最优1/2队32 · 常驻Top6 21）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 推荐辣(物攻) · 火 / 飞行系宝石升阶"},
            {"rank":3,"id":72481,"name":"超级班基拉斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":92.6,"metric":"神兽/精英29场（最优1/2队23 · 常驻Top6 23）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP100/攻164/特攻95/速71） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":4,"id":64601,"name":"暗黑酋雷姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.4,"metric":"神兽/精英26场（最优1/2队25 · 常驻Top6 25）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻170/特攻120/速95） · 推荐辣(物攻) · 龙 / 冰系宝石升阶"},
            {"rank":5,"id":589,"name":"骑士蜗牛","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":88.3,"metric":"神兽/精英24场（最优1/2队23 · 常驻Top6 17）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 495（HP70/攻135/特攻60/速20） · 推荐辣(物攻) · 虫 / 钢系宝石升阶"},
            {"rank":6,"id":72141,"name":"超级赫拉克罗斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":87.2,"metric":"神兽/精英20场（最优1/2队18 · 常驻Top6 14）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 600（HP80/攻185/特攻40/速75） · 推荐辣(物攻) · 虫 / 格斗系宝石升阶"},
            {"rank":7,"id":643,"name":"莱希拉姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":85.6,"metric":"神兽/精英15场（最优1/2队11 · 常驻Top6 14）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 龙 / 火系宝石升阶"},
            {"rank":8,"id":248,"name":"班基拉斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":81.9,"metric":"神兽/精英32场（最优1/2队32 · 常驻Top6 10）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP100/攻134/特攻95/速61） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":9,"id":71501,"name":"超级超梦X","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":81.2,"metric":"神兽/精英14场（最优1/2队10 · 常驻Top6 14）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":10,"id":409,"name":"战槌龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":81,"metric":"神兽/精英21场（最优1/2队20 · 常驻Top6 6）","flavor":"辣(物攻)","roles":["神兽","联盟","破盾","方块"],"detail":"BST 495（HP97/攻165/特攻65/速58） · 推荐辣(物攻) · 岩石系宝石升阶"},
            {"rank":11,"id":73831,"name":"原始固拉多","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":79.4,"metric":"神兽/精英16场（最优1/2队7 · 常驻Top6 16）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":12,"id":644,"name":"捷克罗姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":75.7,"metric":"神兽/精英13场（最优1/2队7 · 常驻Top6 12）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 680（HP100/攻150/特攻120/速90） · 推荐辣(物攻) · 龙 / 电系宝石升阶"},
            {"rank":13,"id":73821,"name":"原始盖欧卡","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":75.4,"metric":"神兽/精英13场（最优1/2队7 · 常驻Top6 13）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":14,"id":483,"name":"帝牙卢卡","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":71,"metric":"神兽/精英16场（最优1/2队8 · 常驻Top6 12）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 钢 / 龙系宝石升阶"},
            {"rank":15,"id":55501,"name":"达摩狒狒 (达摩模式)","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":69,"metric":"神兽/精英16场（最优1/2队16 · 常驻Top6 3）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 540（HP105/攻30/特攻140/速55） · 推荐涩(特攻) · 火 / 超能力系宝石升阶"},
            {"rank":16,"id":71811,"name":"超级电龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":69,"metric":"神兽/精英11场（最优1/2队7 · 常驻Top6 11）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 610（HP90/攻95/特攻165/速45） · 推荐涩(特攻) · 电 / 龙系宝石升阶"},
            {"rank":17,"id":464,"name":"超甲狂犀","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":66.9,"metric":"神兽/精英16场（最优1/2队16 · 常驻Top6 5）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 535（HP115/攻140/特攻55/速40） · 推荐辣(物攻) · 地面 / 岩石系宝石升阶"},
            {"rank":18,"id":74451,"name":"超级烈咬陆鲨","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":65.3,"metric":"神兽/精英12场（最优1/2队11 · 常驻Top6 8）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP108/攻170/特攻120/速92） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"}
          ],
          mega: [
            {"rank":1,"id":72481,"name":"超级班基拉斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":93.4,"metric":"神兽/精英29场（最优1/2队23 · 常驻Top6 23）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP100/攻164/特攻95/速71） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":2,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":93.3,"metric":"神兽/精英13场（最优1/2队7 · 常驻Top6 13）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":3,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.3,"metric":"神兽/精英16场（最优1/2队7 · 常驻Top6 16）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":4,"id":71501,"name":"超级超梦X","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":90.2,"metric":"神兽/精英14场（最优1/2队10 · 常驻Top6 14）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":5,"id":72141,"name":"超级赫拉克罗斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":88.7,"metric":"神兽/精英20场（最优1/2队18 · 常驻Top6 14）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 600（HP80/攻185/特攻40/速75） · 推荐辣(物攻) · 虫 / 格斗系宝石升阶"},
            {"rank":6,"id":71811,"name":"超级电龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":82.1,"metric":"神兽/精英11场（最优1/2队7 · 常驻Top6 11）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 610（HP90/攻95/特攻165/速45） · 推荐涩(特攻) · 电 / 龙系宝石升阶"},
            {"rank":7,"id":74601,"name":"超级暴雪王","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"score":77.2,"metric":"神兽/精英15场（最优1/2队12 · 常驻Top6 9）","flavor":"涩(特攻)","roles":["神兽","洞窟"],"detail":"BST 594（HP90/攻132/特攻132/速30） · 推荐涩(特攻) · 草 / 冰系宝石升阶"},
            {"rank":8,"id":74451,"name":"超级烈咬陆鲨","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":73.1,"metric":"神兽/精英12场（最优1/2队11 · 常驻Top6 8）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP108/攻170/特攻120/速92） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"},
            {"rank":9,"id":73841,"name":"超级烈空坐","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":70.4,"metric":"神兽/精英10场（最优1/2队3 · 常驻Top6 10）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 推荐涩(特攻) · 龙 / 飞行系至尊宝石升阶"},
            {"rank":10,"id":77191,"name":"超级蒂安希","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":70.3,"metric":"神兽/精英8场（最优1/2队3 · 常驻Top6 8）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 700（HP50/攻160/特攻160/速110） · 推荐涩(特攻) · 岩石 / 妖精系至尊宝石升阶"},
            {"rank":11,"id":71301,"name":"超级暴鲤龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":67.2,"metric":"神兽/精英10场（最优1/2队8 · 常驻Top6 9）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 640（HP95/攻155/特攻70/速81） · 推荐辣(物攻) · 水 / 恶系宝石升阶"},
            {"rank":12,"id":72121,"name":"超级巨钳螳螂","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":66,"metric":"神兽/精英9场（最优1/2队5 · 常驻Top6 8）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 600（HP70/攻150/特攻65/速75） · 推荐辣(物攻) · 虫 / 钢系宝石升阶"},
            {"rank":13,"id":70062,"name":"超级喷火龙Y","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":61.9,"metric":"神兽/精英6场（最优1/2队6 · 常驻Top6 5）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","破盾"],"detail":"BST 634（HP78/攻104/特攻159/速100） · 推荐涩(特攻) · 火 / 飞行系宝石升阶"},
            {"rank":14,"id":72571,"name":"超级火焰鸡","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":61,"metric":"神兽/精英7场（最优1/2队6 · 常驻Top6 4）","flavor":"辣(物攻)","roles":["神兽","破盾"],"detail":"BST 630（HP80/攻160/特攻130/速100） · 推荐辣(物攻) · 火 / 格斗系宝石升阶"},
            {"rank":15,"id":73231,"name":"超级喷火驼","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"score":60.6,"metric":"神兽/精英7场（最优1/2队7 · 常驻Top6 4）","flavor":"涩(特攻)","roles":["神兽","洞窟","方块"],"detail":"BST 560（HP70/攻120/特攻145/速20） · 推荐涩(特攻) · 火 / 地面系宝石升阶"},
            {"rank":16,"id":73541,"name":"超级诅咒娃娃","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"score":59.4,"metric":"神兽/精英9场（最优1/2队5 · 常驻Top6 7）","flavor":"辣(物攻)","roles":["神兽","破盾"],"detail":"BST 555（HP64/攻165/特攻93/速75） · 推荐辣(物攻) · 幽灵系宝石升阶"},
            {"rank":17,"id":73761,"name":"超级巨金怪","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":54.7,"metric":"神兽/精英6场（最优1/2队3 · 常驻Top6 6）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 700（HP80/攻145/特攻105/速110） · 推荐辣(物攻) · 钢 / 超能力系宝石升阶"},
            {"rank":18,"id":72081,"name":"超级大钢蛇","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":52,"metric":"神兽/精英5场（最优1/2队3 · 常驻Top6 5）","flavor":"辣(物攻)","roles":["神兽","洞窟"],"detail":"BST 610（HP75/攻125/特攻55/速30） · 推荐辣(物攻) · 钢 / 地面系宝石升阶"}
          ],
          legend: [
            {"rank":1,"id":64602,"name":"焰白酋雷姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":94.2,"metric":"神兽/精英29场（最优1/2队27 · 常驻Top6 25）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻120/特攻170/速95） · 推荐涩(特攻) · 龙 / 冰系宝石升阶"},
            {"rank":2,"id":250,"name":"凤王","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.9,"metric":"神兽/精英33场（最优1/2队32 · 常驻Top6 21）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 推荐辣(物攻) · 火 / 飞行系宝石升阶"},
            {"rank":3,"id":64601,"name":"暗黑酋雷姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.4,"metric":"神兽/精英26场（最优1/2队25 · 常驻Top6 25）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻170/特攻120/速95） · 推荐辣(物攻) · 龙 / 冰系宝石升阶"},
            {"rank":4,"id":643,"name":"莱希拉姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":85.6,"metric":"神兽/精英15场（最优1/2队11 · 常驻Top6 14）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 龙 / 火系宝石升阶"},
            {"rank":5,"id":71501,"name":"超级超梦X","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":81.2,"metric":"神兽/精英14场（最优1/2队10 · 常驻Top6 14）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":6,"id":73831,"name":"原始固拉多","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":79.4,"metric":"神兽/精英16场（最优1/2队7 · 常驻Top6 16）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":7,"id":644,"name":"捷克罗姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":75.7,"metric":"神兽/精英13场（最优1/2队7 · 常驻Top6 12）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 680（HP100/攻150/特攻120/速90） · 推荐辣(物攻) · 龙 / 电系宝石升阶"},
            {"rank":8,"id":73821,"name":"原始盖欧卡","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":75.4,"metric":"神兽/精英13场（最优1/2队7 · 常驻Top6 13）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":9,"id":483,"name":"帝牙卢卡","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":71,"metric":"神兽/精英16场（最优1/2队8 · 常驻Top6 12）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 钢 / 龙系宝石升阶"},
            {"rank":10,"id":717,"name":"伊裴尔塔尔","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":61.3,"metric":"神兽/精英11场（最优1/2队6 · 常驻Top6 11）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 推荐辣(物攻) · 恶 / 飞行系宝石升阶"},
            {"rank":11,"id":244,"name":"炎帝","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":60.9,"metric":"神兽/精英13场（最优1/2队5 · 常驻Top6 12）","flavor":"辣(物攻)","roles":["神兽","糖果"],"detail":"BST 580（HP115/攻115/特攻90/速100） · 推荐辣(物攻) · 火系宝石升阶"},
            {"rank":12,"id":73841,"name":"超级烈空坐","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":58.5,"metric":"神兽/精英10场（最优1/2队3 · 常驻Top6 10）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 推荐涩(特攻) · 龙 / 飞行系至尊宝石升阶"},
            {"rank":13,"id":485,"name":"席多蓝恩","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":55.6,"metric":"神兽/精英9场（最优1/2队3 · 常驻Top6 9）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 600（HP91/攻90/特攻130/速77） · 推荐涩(特攻) · 火 / 钢系宝石升阶"},
            {"rank":14,"id":77191,"name":"超级蒂安希","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":54,"metric":"神兽/精英8场（最优1/2队3 · 常驻Top6 8）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 700（HP50/攻160/特攻160/速110） · 推荐涩(特攻) · 岩石 / 妖精系至尊宝石升阶"},
            {"rank":15,"id":385,"name":"基拉祈","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":49.5,"metric":"神兽/精英7场（最优1/2队4 · 常驻Top6 6）","flavor":"涩(特攻)","roles":["神兽","糖果"],"detail":"BST 600（HP100/攻100/特攻100/速100） · 推荐涩(特攻) · 钢 / 超能力系宝石升阶"},
            {"rank":16,"id":382,"name":"盖欧卡","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":48.9,"metric":"神兽/精英7场（最优1/2队3 · 常驻Top6 7）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP100/攻100/特攻150/速90） · 推荐涩(特攻) · 水系宝石升阶"},
            {"rank":17,"id":647,"name":"凯路迪欧","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":46.2,"metric":"神兽/精英9场（最优1/2队6 · 常驻Top6 4）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 580（HP91/攻72/特攻129/速108） · 推荐涩(特攻) · 水 / 格斗系宝石升阶"},
            {"rank":18,"id":639,"name":"代拉基翁","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":42.9,"metric":"神兽/精英6场（最优1/2队5 · 常驻Top6 3）","flavor":"辣(物攻)","roles":["神兽","方块"],"detail":"BST 580（HP91/攻129/特攻72/速108） · 推荐辣(物攻) · 岩石 / 格斗系宝石升阶"}
          ],
          nonLegend: [
            {"rank":1,"id":248,"name":"班基拉斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":91.7,"metric":"神兽/精英32场（最优1/2队32 · 常驻Top6 10）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP100/攻134/特攻95/速61） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":2,"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":91.5,"metric":"神兽/精英16场（最优1/2队16 · 常驻Top6 3）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 540（HP105/攻30/特攻140/速55） · 推荐涩(特攻) · 火 / 超能力系宝石升阶"},
            {"rank":3,"id":589,"name":"骑士蜗牛","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":91.3,"metric":"神兽/精英24场（最优1/2队23 · 常驻Top6 17）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 495（HP70/攻135/特攻60/速20） · 推荐辣(物攻) · 虫 / 钢系宝石升阶"},
            {"rank":4,"id":409,"name":"战槌龙","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":90.6,"metric":"神兽/精英21场（最优1/2队20 · 常驻Top6 6）","flavor":"辣(物攻)","roles":["神兽","联盟","破盾","方块"],"detail":"BST 495（HP97/攻165/特攻65/速58） · 推荐辣(物攻) · 岩石系宝石升阶"},
            {"rank":5,"id":609,"name":"水晶灯火灵","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":90.5,"metric":"神兽/精英14场（最优1/2队13 · 常驻Top6 3）","flavor":"涩(特攻)","roles":["神兽","洞窟","方块"],"detail":"BST 520（HP60/攻55/特攻145/速80） · 推荐涩(特攻) · 幽灵 / 火系宝石升阶"},
            {"rank":6,"id":637,"name":"火神蛾","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":87.5,"metric":"神兽/精英17场（最优1/2队17 · 常驻Top6 0）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 550（HP85/攻60/特攻135/速100） · 推荐涩(特攻) · 虫 / 火系宝石升阶"},
            {"rank":7,"id":464,"name":"超甲狂犀","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":86.7,"metric":"神兽/精英16场（最优1/2队16 · 常驻Top6 5）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 535（HP115/攻140/特攻55/速40） · 推荐辣(物攻) · 地面 / 岩石系宝石升阶"},
            {"rank":8,"id":697,"name":"怪颚龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":86.7,"metric":"神兽/精英13场（最优1/2队13 · 常驻Top6 5）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 521（HP82/攻121/特攻69/速71） · 推荐辣(物攻) · 岩石 / 龙系宝石升阶"},
            {"rank":9,"id":462,"name":"自爆磁怪","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":85.4,"metric":"神兽/精英14场（最优1/2队14 · 常驻Top6 2）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 535（HP70/攻70/特攻130/速60） · 推荐涩(特攻) · 电 / 钢系宝石升阶"},
            {"rank":10,"id":445,"name":"烈咬陆鲨","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":84,"metric":"神兽/精英14场（最优1/2队14 · 常驻Top6 1）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP108/攻130/特攻80/速102） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"},
            {"rank":11,"id":461,"name":"玛狃拉","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":79.4,"metric":"神兽/精英18场（最优1/2队18 · 常驻Top6 0）","flavor":"辣(物攻)","roles":["神兽"],"detail":"BST 510（HP70/攻120/特攻45/速125） · 推荐辣(物攻) · 恶 / 冰系宝石升阶"},
            {"rank":12,"id":534,"name":"修建老匠","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":78.6,"metric":"神兽/精英13场（最优1/2队12 · 常驻Top6 1）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 505（HP105/攻140/特攻55/速45） · 推荐辣(物攻) · 格斗系宝石升阶"},
            {"rank":13,"id":675,"name":"霸道熊猫","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":77.5,"metric":"神兽/精英15场（最优1/2队15 · 常驻Top6 3）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 495（HP95/攻124/特攻69/速58） · 推荐辣(物攻) · 格斗 / 恶系宝石升阶"},
            {"rank":14,"id":471,"name":"冰伊布","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":77.5,"metric":"神兽/精英14场（最优1/2队14 · 常驻Top6 5）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 525（HP65/攻60/特攻130/速65） · 推荐涩(特攻) · 冰系宝石升阶"},
            {"rank":15,"id":625,"name":"劈斩司令","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":74.4,"metric":"神兽/精英12场（最优1/2队11 · 常驻Top6 5）","flavor":"辣(物攻)","roles":["神兽","洞窟"],"detail":"BST 490（HP65/攻125/特攻60/速70） · 推荐辣(物攻) · 恶 / 钢系宝石升阶"},
            {"rank":16,"id":526,"name":"庞岩怪","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":71.8,"metric":"神兽/精英14场（最优1/2队14 · 常驻Top6 0）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 515（HP85/攻135/特攻60/速25） · 推荐辣(物攻) · 岩石系宝石升阶"},
            {"rank":17,"id":103,"name":"椰蛋树","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":70.1,"metric":"神兽/精英8场（最优1/2队7 · 常驻Top6 2）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 530（HP95/攻95/特攻125/速55） · 推荐涩(特攻) · 草 / 超能力系宝石升阶"},
            {"rank":18,"id":212,"name":"巨钳螳螂","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":67.4,"metric":"神兽/精英12场（最优1/2队10 · 常驻Top6 1）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 500（HP70/攻130/特攻55/速65） · 推荐辣(物攻) · 虫 / 钢系宝石升阶"}
          ]
        }
      },
      cave: {
        key: "cave",
        name: "地下洞窟 · 多队扩充 (6 主题 × 多队)",
        shortName: "地下洞窟·多队",
        desc: "基于水淹/火山/水晶/幽暗/古迹/隧道全部 6 大主题 F150+ 多队（第 1–6 队）无重复物种连续求解；地下洞窟不限传说数量（单队限 1 只 Mega，4 槽可各带 1 只 Mega，支持同种 1 普通 + 1 异色同队），深度 Box 收益最大。",
        pools: {
          all: [
            {"rank":1,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":94.6,"metric":"覆盖6/6主题 · 最高F371（水淹/火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":2,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.9,"metric":"覆盖5/6主题 · 最高F371（水淹/火山/水晶）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":3,"id":73841,"name":"超级烈空坐","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":89.3,"metric":"覆盖5/6主题 · 最高F365（水淹/火山/幽暗）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":4,"id":483,"name":"帝牙卢卡","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":85.2,"metric":"覆盖4/6主题 · 最高F369（水淹/水晶/幽暗）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":5,"id":250,"name":"凤王","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":84.1,"metric":"覆盖3/6主题 · 最高F370（水淹/水晶/幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":6,"id":643,"name":"莱希拉姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":78.5,"metric":"覆盖4/6主题 · 最高F363（水淹/水晶/幽暗）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":7,"id":382,"name":"盖欧卡","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":75.5,"metric":"覆盖4/6主题 · 最高F371（火山/水晶/古迹）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP100/攻100/特攻150/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":8,"id":71501,"name":"超级超梦X","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":74.2,"metric":"覆盖5/6主题 · 最高F365（水淹/火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":9,"id":64602,"name":"焰白酋雷姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":71.7,"metric":"覆盖3/6主题 · 最高F372（水淹/火山/隧道）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻120/特攻170/速95） · 闪光传说+20%全图鉴加成"},
            {"rank":10,"id":485,"name":"席多蓝恩","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":68.5,"metric":"覆盖3/6主题 · 最高F363（水淹/幽暗/隧道）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 600（HP91/攻90/特攻130/速77） · 闪光传说+20%全图鉴加成"},
            {"rank":11,"id":717,"name":"伊裴尔塔尔","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":56.7,"metric":"覆盖2/6主题 · 最高F350（水淹/火山/幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 闪光传说+20%全图鉴加成"},
            {"rank":12,"id":644,"name":"捷克罗姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":54.6,"metric":"覆盖2/6主题 · 最高F363（水淹/水晶/幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 680（HP100/攻150/特攻120/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":13,"id":72481,"name":"超级班基拉斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":51.6,"metric":"覆盖2/6主题 · 最高F363（幽暗/隧道）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP100/攻164/特攻95/速71） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":14,"id":484,"name":"帕路奇亚","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":48.1,"metric":"覆盖2/6主题 · 最高F357（水淹/火山/水晶）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP90/攻120/特攻150/速100） · 闪光传说+20%全图鉴加成"},
            {"rank":15,"id":77191,"name":"超级蒂安希","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":47.9,"metric":"覆盖1/6主题 · 最高F372（隧道）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 700（HP50/攻160/特攻160/速110） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":16,"id":73061,"name":"超级波士可多拉","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":47.8,"metric":"覆盖1/6主题 · 最高F372（幽暗/隧道）","flavor":"辣(物攻)","roles":["神兽","洞窟"],"detail":"BST 630（HP70/攻140/特攻60/速50） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":17,"id":55501,"name":"达摩狒狒 (达摩模式)","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":47.2,"metric":"覆盖4/6主题 · 最高F364（水淹/水晶/古迹）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 540（HP105/攻30/特攻140/速55） · 罕见池高性价比多队主力"},
            {"rank":18,"id":74451,"name":"超级烈咬陆鲨","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":46.3,"metric":"覆盖3/6主题 · 最高F366（水淹/火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP108/攻170/特攻120/速92） · 单队限1只Mega · 4槽可分别带Mega冲层"}
          ],
          mega: [
            {"rank":1,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":94.6,"metric":"覆盖6/6主题 · 最高F371（水淹/火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":2,"id":73841,"name":"超级烈空坐","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":94.5,"metric":"覆盖5/6主题 · 最高F365（水淹/火山/幽暗）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":3,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.9,"metric":"覆盖5/6主题 · 最高F371（水淹/火山/水晶）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":4,"id":71501,"name":"超级超梦X","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":86.7,"metric":"覆盖5/6主题 · 最高F365（水淹/火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":5,"id":74451,"name":"超级烈咬陆鲨","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":65.4,"metric":"覆盖3/6主题 · 最高F366（水淹/火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP108/攻170/特攻120/速92） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":6,"id":72481,"name":"超级班基拉斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":64.6,"metric":"覆盖2/6主题 · 最高F363（幽暗/隧道）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP100/攻164/特攻95/速71） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":7,"id":72081,"name":"超级大钢蛇","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":61,"metric":"覆盖3/6主题 · 最高F363（水晶/幽暗/古迹）","flavor":"辣(物攻)","roles":["神兽","洞窟"],"detail":"BST 610（HP75/攻125/特攻55/速30） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":8,"id":70801,"name":"超级呆壳兽","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"score":60.8,"metric":"覆盖2/6主题 · 最高F366（火山/古迹）","flavor":"涩(特攻)","roles":["洞窟"],"detail":"BST 590（HP95/攻75/特攻130/速30） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":9,"id":72141,"name":"超级赫拉克罗斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":57.8,"metric":"覆盖2/6主题 · 最高F364（水淹/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 600（HP80/攻185/特攻40/速75） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":10,"id":71301,"name":"超级暴鲤龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":57.2,"metric":"覆盖2/6主题 · 最高F358（火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 640（HP95/攻155/特攻70/速81） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":11,"id":77191,"name":"超级蒂安希","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":56.6,"metric":"覆盖1/6主题 · 最高F372（隧道）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 700（HP50/攻160/特攻160/速110） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":12,"id":71811,"name":"超级电龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":56.5,"metric":"覆盖3/6主题 · 最高F370（水淹/水晶/幽暗）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 610（HP90/攻95/特攻165/速45） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":13,"id":73061,"name":"超级波士可多拉","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":55.1,"metric":"覆盖1/6主题 · 最高F372（幽暗/隧道）","flavor":"辣(物攻)","roles":["神兽","洞窟"],"detail":"BST 630（HP70/攻140/特攻60/速50） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":14,"id":72601,"name":"超级巨沼怪","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":54,"metric":"覆盖2/6主题 · 最高F365（火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 635（HP100/攻150/特攻95/速70） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":15,"id":71502,"name":"超级超梦Y","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":51.6,"metric":"覆盖2/6主题 · 最高F353（水淹/古迹/隧道）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"BST 780（HP106/攻150/特攻194/速140） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":16,"id":73761,"name":"超级巨金怪","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":49.2,"metric":"覆盖1/6主题 · 最高F351（古迹）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 700（HP80/攻145/特攻105/速110） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":17,"id":70062,"name":"超级喷火龙Y","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":44.5,"metric":"覆盖1/6主题 · 最高F343（水淹/水晶/古迹）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","破盾"],"detail":"BST 634（HP78/攻104/特攻159/速100） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":18,"id":72121,"name":"超级巨钳螳螂","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":44.3,"metric":"覆盖1/6主题 · 最高F343（幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 600（HP70/攻150/特攻65/速75） · 单队限1只Mega · 4槽可分别带Mega冲层"}
          ],
          legend: [
            {"rank":1,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":94.6,"metric":"覆盖6/6主题 · 最高F371（水淹/火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":2,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.9,"metric":"覆盖5/6主题 · 最高F371（水淹/火山/水晶）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":3,"id":73841,"name":"超级烈空坐","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":89.3,"metric":"覆盖5/6主题 · 最高F365（水淹/火山/幽暗）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":4,"id":483,"name":"帝牙卢卡","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":85.2,"metric":"覆盖4/6主题 · 最高F369（水淹/水晶/幽暗）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":5,"id":250,"name":"凤王","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":84.1,"metric":"覆盖3/6主题 · 最高F370（水淹/水晶/幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":6,"id":643,"name":"莱希拉姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":78.5,"metric":"覆盖4/6主题 · 最高F363（水淹/水晶/幽暗）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":7,"id":382,"name":"盖欧卡","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":75.5,"metric":"覆盖4/6主题 · 最高F371（火山/水晶/古迹）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP100/攻100/特攻150/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":8,"id":71501,"name":"超级超梦X","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":74.2,"metric":"覆盖5/6主题 · 最高F365（水淹/火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":9,"id":64602,"name":"焰白酋雷姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":71.7,"metric":"覆盖3/6主题 · 最高F372（水淹/火山/隧道）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻120/特攻170/速95） · 闪光传说+20%全图鉴加成"},
            {"rank":10,"id":485,"name":"席多蓝恩","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":68.5,"metric":"覆盖3/6主题 · 最高F363（水淹/幽暗/隧道）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 600（HP91/攻90/特攻130/速77） · 闪光传说+20%全图鉴加成"},
            {"rank":11,"id":717,"name":"伊裴尔塔尔","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":56.7,"metric":"覆盖2/6主题 · 最高F350（水淹/火山/幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 闪光传说+20%全图鉴加成"},
            {"rank":12,"id":644,"name":"捷克罗姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":54.6,"metric":"覆盖2/6主题 · 最高F363（水淹/水晶/幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 680（HP100/攻150/特攻120/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":13,"id":484,"name":"帕路奇亚","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":48.1,"metric":"覆盖2/6主题 · 最高F357（水淹/火山/水晶）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP90/攻120/特攻150/速100） · 闪光传说+20%全图鉴加成"},
            {"rank":14,"id":77191,"name":"超级蒂安希","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":47.9,"metric":"覆盖1/6主题 · 最高F372（隧道）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 700（HP50/攻160/特攻160/速110） · 单队限1只Mega · 4槽可分别带Mega冲层"},
            {"rank":15,"id":487,"name":"骑拉帝纳","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":45.3,"metric":"覆盖1/6主题 · 最高F364（水晶/古迹/隧道）","flavor":"涩(特攻)","roles":["洞窟"],"detail":"BST 680（HP150/攻100/特攻100/速90） · 闪光传说+20%全图鉴加成"},
            {"rank":16,"id":64601,"name":"暗黑酋雷姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":45.1,"metric":"覆盖1/6主题 · 最高F334（幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻170/特攻120/速95） · 闪光传说+20%全图鉴加成"},
            {"rank":17,"id":249,"name":"洛奇亚","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":44.4,"metric":"覆盖1/6主题 · 最高F345（古迹）","flavor":"涩(特攻)","roles":["洞窟","糖果"],"detail":"BST 680（HP106/攻90/特攻90/速110） · 闪光传说+20%全图鉴加成"},
            {"rank":18,"id":494,"name":"比克提尼","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":41.7,"metric":"覆盖1/6主题 · 最高F350（水晶/古迹）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 600（HP100/攻100/特攻100/速100） · 闪光传说+20%全图鉴加成"}
          ],
          nonLegend: [
            {"rank":1,"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":86.8,"metric":"覆盖4/6主题 · 最高F364（水淹/水晶/古迹）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 540（HP105/攻30/特攻140/速55） · 罕见池高性价比多队主力"},
            {"rank":2,"id":289,"name":"请假王","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":74.5,"metric":"覆盖5/6主题 · 最高F328（水淹/水晶/幽暗）","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP150/攻160/特攻95/速100） · 稀有池高性价比多队主力"},
            {"rank":3,"id":149,"name":"快龙","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":58.2,"metric":"覆盖4/6主题 · 最高F330（水淹/幽暗/古迹）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP91/攻134/特攻100/速80） · 稀有池高性价比多队主力"},
            {"rank":4,"id":462,"name":"自爆磁怪","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":54.1,"metric":"覆盖2/6主题 · 最高F356（幽暗/隧道）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 535（HP70/攻70/特攻130/速60） · 罕见池高性价比多队主力"},
            {"rank":5,"id":376,"name":"巨金怪","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":52.8,"metric":"覆盖3/6主题 · 最高F332（水晶/古迹/隧道）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP80/攻135/特攻95/速70） · 稀有池高性价比多队主力"},
            {"rank":6,"id":589,"name":"骑士蜗牛","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":51.4,"metric":"覆盖2/6主题 · 最高F330（水淹/幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 495（HP70/攻135/特攻60/速20） · 罕见池高性价比多队主力"},
            {"rank":7,"id":445,"name":"烈咬陆鲨","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":49.9,"metric":"覆盖4/6主题 · 最高F330（水淹/火山/水晶）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP108/攻130/特攻80/速102） · 稀有池高性价比多队主力"},
            {"rank":8,"id":464,"name":"超甲狂犀","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":46.1,"metric":"覆盖2/6主题 · 最高F316（幽暗/隧道）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 535（HP115/攻140/特攻55/速40） · 罕见池高性价比多队主力"},
            {"rank":9,"id":248,"name":"班基拉斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":45.6,"metric":"覆盖1/6主题 · 最高F320（幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP100/攻134/特攻95/速61） · 稀有池高性价比多队主力"},
            {"rank":10,"id":130,"name":"暴鲤龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":44.6,"metric":"覆盖2/6主题 · 最高F316（火山/古迹）","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果"],"detail":"BST 540（HP95/攻125/特攻60/速81） · 稀有池高性价比多队主力"},
            {"rank":11,"id":637,"name":"火神蛾","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":43.9,"metric":"覆盖2/6主题 · 最高F322（水淹/水晶）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 550（HP85/攻60/特攻135/速100） · 稀有池高性价比多队主力"},
            {"rank":12,"id":609,"name":"水晶灯火灵","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":43.4,"metric":"覆盖2/6主题 · 最高F322（水淹/水晶）","flavor":"涩(特攻)","roles":["神兽","洞窟","方块"],"detail":"BST 520（HP60/攻55/特攻145/速80） · 罕见池高性价比多队主力"},
            {"rank":13,"id":628,"name":"勇士雄鹰","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":41.4,"metric":"覆盖2/6主题 · 最高F287（幽暗/古迹）","flavor":"辣(物攻)","roles":["洞窟","联盟"],"detail":"BST 510（HP100/攻123/特攻57/速80） · 稀有池高性价比多队主力"},
            {"rank":14,"id":143,"name":"卡比兽","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":40.2,"metric":"覆盖2/6主题 · 最高F331（水晶/幽暗）","flavor":"辣(物攻)","roles":["洞窟","联盟"],"detail":"BST 540（HP160/攻110/特攻65/速30） · 稀有池高性价比多队主力"},
            {"rank":15,"id":476,"name":"大朝北鼻","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":39.5,"metric":"覆盖1/6主题 · 最高F316（隧道）","flavor":"涩(特攻)","roles":["洞窟","联盟"],"detail":"BST 525（HP60/攻55/特攻75/速40） · 罕见池高性价比多队主力"},
            {"rank":16,"id":500,"name":"炎武王","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":38.6,"metric":"覆盖1/6主题 · 最高F301（幽暗）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 528（HP110/攻123/特攻100/速65） · 稀有池高性价比多队主力"},
            {"rank":17,"id":697,"name":"怪颚龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":36.8,"metric":"覆盖2/6主题 · 最高F298（幽暗/隧道）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 521（HP82/攻121/特攻69/速71） · 稀有池高性价比多队主力"},
            {"rank":18,"id":80,"name":"呆壳兽","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":34.6,"metric":"覆盖2/6主题 · 最高F291（火山/古迹）","flavor":"涩(特攻)","roles":["神兽","洞窟"],"detail":"BST 490（HP95/攻75/特攻100/速30） · 罕见池高性价比多队主力"}
          ]
        }
      },
      league: {
        key: "league",
        name: "联盟精英 (6 地区 Elite V)",
        shortName: "联盟精英",
        desc: "基于关都至卡洛斯 6 大联盟精英 V 连续多批实机配队与自动换人 Oa 覆盖率，筛选全区泛用核心与克制补位。",
        pools: {
          all: [
            {"rank":1,"id":483,"name":"帝牙卢卡","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":99.8,"metric":"入围4/6地区精英V（关都/城都/丰缘）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 钢 / 龙系宝石升阶"},
            {"rank":2,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99,"metric":"入围4/6地区精英V（丰缘/神奥/合众）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":3,"id":289,"name":"请假王","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":98.6,"metric":"入围6/6地区精英V（关都/城都/丰缘）","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP150/攻160/特攻95/速100） · 推荐辣(物攻) · 一般系宝石升阶"},
            {"rank":4,"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":95.2,"metric":"入围4/6地区精英V（关都/丰缘/合众）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 540（HP105/攻30/特攻140/速55） · 推荐涩(特攻) · 火 / 超能力系宝石升阶"},
            {"rank":5,"id":376,"name":"巨金怪","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":91.7,"metric":"入围5/6地区精英V（城都/丰缘/神奥）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP80/攻135/特攻95/速70） · 推荐辣(物攻) · 钢 / 超能力系宝石升阶"},
            {"rank":6,"id":589,"name":"骑士蜗牛","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":90.9,"metric":"入围4/6地区精英V（关都/神奥/合众）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 495（HP70/攻135/特攻60/速20） · 推荐辣(物攻) · 虫 / 钢系宝石升阶"},
            {"rank":7,"id":248,"name":"班基拉斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":90.4,"metric":"入围4/6地区精英V（关都/城都/神奥）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP100/攻134/特攻95/速61） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":8,"id":462,"name":"自爆磁怪","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":85.8,"metric":"入围5/6地区精英V（关都/城都/丰缘）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 535（HP70/攻70/特攻130/速60） · 推荐涩(特攻) · 电 / 钢系宝石升阶"},
            {"rank":9,"id":72481,"name":"超级班基拉斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":77.9,"metric":"入围2/6地区精英V（关都/城都）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP100/攻164/特攻95/速71） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":10,"id":73761,"name":"超级巨金怪","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":73.7,"metric":"入围3/6地区精英V（城都/神奥/卡洛斯）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 700（HP80/攻145/特攻105/速110） · 推荐辣(物攻) · 钢 / 超能力系宝石升阶"},
            {"rank":11,"id":395,"name":"帝王拿波","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":71.6,"metric":"入围2/6地区精英V（丰缘/卡洛斯）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 530（HP84/攻86/特攻111/速60） · 推荐涩(特攻) · 水 / 钢系宝石升阶"},
            {"rank":12,"id":71301,"name":"超级暴鲤龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":70.8,"metric":"入围3/6地区精英V（关都/城都/合众）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 640（HP95/攻155/特攻70/速81） · 推荐辣(物攻) · 水 / 恶系宝石升阶"},
            {"rank":13,"id":369,"name":"古空棘鱼","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":70.8,"metric":"入围2/6地区精英V（关都/城都）","flavor":"辣(物攻)","roles":["神兽","联盟"],"detail":"BST 485（HP100/攻90/特攻45/速55） · 推荐辣(物攻) · 水 / 岩石系宝石升阶"},
            {"rank":14,"id":717,"name":"伊裴尔塔尔","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":69.8,"metric":"入围2/6地区精英V（关都/合众）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 推荐辣(物攻) · 恶 / 飞行系宝石升阶"},
            {"rank":15,"id":445,"name":"烈咬陆鲨","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":68.6,"metric":"入围2/6地区精英V（合众/卡洛斯）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP108/攻130/特攻80/速102） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"},
            {"rank":16,"id":64601,"name":"暗黑酋雷姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":64.6,"metric":"入围1/6地区精英V（城都）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻170/特攻120/速95） · 推荐辣(物攻) · 龙 / 冰系宝石升阶"},
            {"rank":17,"id":73831,"name":"原始固拉多","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":64.5,"metric":"入围1/6地区精英V（卡洛斯）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":18,"id":675,"name":"霸道熊猫","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":62.9,"metric":"入围2/6地区精英V（丰缘/合众）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 495（HP95/攻124/特攻69/速58） · 推荐辣(物攻) · 格斗 / 恶系宝石升阶"}
          ],
          mega: [
            {"rank":1,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99,"metric":"入围4/6地区精英V（丰缘/神奥/合众）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":2,"id":72481,"name":"超级班基拉斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":77.9,"metric":"入围2/6地区精英V（关都/城都）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP100/攻164/特攻95/速71） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":3,"id":73761,"name":"超级巨金怪","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":73.7,"metric":"入围3/6地区精英V（城都/神奥/卡洛斯）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 700（HP80/攻145/特攻105/速110） · 推荐辣(物攻) · 钢 / 超能力系宝石升阶"},
            {"rank":4,"id":71301,"name":"超级暴鲤龙","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":70.8,"metric":"入围3/6地区精英V（关都/城都/合众）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 640（HP95/攻155/特攻70/速81） · 推荐辣(物攻) · 水 / 恶系宝石升阶"},
            {"rank":5,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":64.5,"metric":"入围1/6地区精英V（卡洛斯）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":6,"id":74451,"name":"超级烈咬陆鲨","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":58.8,"metric":"入围1/6地区精英V（关都）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP108/攻170/特攻120/速92） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"},
            {"rank":7,"id":72141,"name":"超级赫拉克罗斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":54.2,"metric":"入围1/6地区精英V（合众）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 600（HP80/攻185/特攻40/速75） · 推荐辣(物攻) · 虫 / 格斗系宝石升阶"},
            {"rank":8,"id":74481,"name":"超级路卡利欧","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":53,"metric":"入围1/6地区精英V（丰缘）","flavor":"辣(物攻)","roles":["神兽","联盟"],"detail":"BST 625（HP70/攻145/特攻140/速112） · 推荐辣(物攻) · 格斗 / 钢系宝石升阶"},
            {"rank":9,"id":71811,"name":"超级电龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":52.8,"metric":"入围1/6地区精英V（丰缘）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 610（HP90/攻95/特攻165/速45） · 推荐涩(特攻) · 电 / 龙系宝石升阶"},
            {"rank":10,"id":70062,"name":"超级喷火龙Y","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":47.2,"metric":"入围1/6地区精英V（神奥）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","破盾"],"detail":"BST 634（HP78/攻104/特攻159/速100） · 推荐涩(特攻) · 火 / 飞行系宝石升阶"},
            {"rank":11,"id":73841,"name":"超级烈空坐","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":47.1,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 推荐涩(特攻) · 龙 / 飞行系至尊宝石升阶"},
            {"rank":12,"id":72601,"name":"超级巨沼怪","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":47,"metric":"入围0/6地区精英V","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 635（HP100/攻150/特攻95/速70） · 推荐辣(物攻) · 水 / 地面系宝石升阶"},
            {"rank":13,"id":71501,"name":"超级超梦X","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":46.6,"metric":"入围0/6地区精英V","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":14,"id":71502,"name":"超级超梦Y","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":45.6,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"BST 780（HP106/攻150/特攻194/速140） · 推荐涩(特攻) · 超能力系至尊宝石升阶"},
            {"rank":15,"id":70801,"name":"超级呆壳兽","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"score":45.5,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["洞窟"],"detail":"BST 590（HP95/攻75/特攻130/速30） · 推荐涩(特攻) · 水 / 超能力系宝石升阶"},
            {"rank":16,"id":73801,"name":"超级拉帝亚斯","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":45.1,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["洞窟"],"detail":"BST 700（HP80/攻100/特攻140/速110） · 推荐涩(特攻) · 龙 / 超能力系至尊宝石升阶"},
            {"rank":17,"id":73731,"name":"超级暴飞龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":43.6,"metric":"入围0/6地区精英V","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 700（HP95/攻145/特攻120/速120） · 推荐辣(物攻) · 龙 / 飞行系宝石升阶"},
            {"rank":18,"id":73811,"name":"超级拉帝欧斯","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":43.6,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 700（HP80/攻130/特攻160/速110） · 推荐涩(特攻) · 龙 / 超能力系至尊宝石升阶"}
          ],
          legend: [
            {"rank":1,"id":483,"name":"帝牙卢卡","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":99.8,"metric":"入围4/6地区精英V（关都/城都/丰缘）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 钢 / 龙系宝石升阶"},
            {"rank":2,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99,"metric":"入围4/6地区精英V（丰缘/神奥/合众）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":3,"id":717,"name":"伊裴尔塔尔","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":69.8,"metric":"入围2/6地区精英V（关都/合众）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 推荐辣(物攻) · 恶 / 飞行系宝石升阶"},
            {"rank":4,"id":64601,"name":"暗黑酋雷姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":64.6,"metric":"入围1/6地区精英V（城都）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻170/特攻120/速95） · 推荐辣(物攻) · 龙 / 冰系宝石升阶"},
            {"rank":5,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":64.5,"metric":"入围1/6地区精英V（卡洛斯）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":6,"id":64602,"name":"焰白酋雷姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":61.5,"metric":"入围2/6地区精英V（城都/神奥）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻120/特攻170/速95） · 推荐涩(特攻) · 龙 / 冰系宝石升阶"},
            {"rank":7,"id":382,"name":"盖欧卡","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":61.5,"metric":"入围2/6地区精英V（关都/丰缘）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP100/攻100/特攻150/速90） · 推荐涩(特攻) · 水系宝石升阶"},
            {"rank":8,"id":250,"name":"凤王","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":56.8,"metric":"入围1/6地区精英V（神奥）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 推荐辣(物攻) · 火 / 飞行系宝石升阶"},
            {"rank":9,"id":716,"name":"哲尔尼亚斯","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":51.7,"metric":"入围1/6地区精英V（合众）","flavor":"涩(特攻)","roles":["神兽","联盟","糖果"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 推荐涩(特攻) · 妖精系宝石升阶"},
            {"rank":10,"id":644,"name":"捷克罗姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":48,"metric":"入围0/6地区精英V","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 680（HP100/攻150/特攻120/速90） · 推荐辣(物攻) · 龙 / 电系宝石升阶"},
            {"rank":11,"id":484,"name":"帕路奇亚","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":48,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP90/攻120/特攻150/速100） · 推荐涩(特攻) · 水 / 龙系宝石升阶"},
            {"rank":12,"id":48701,"name":"骑拉帝纳（起源形态）","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":48,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["洞窟","糖果","方块"],"detail":"BST 680（HP150/攻120/特攻120/速90） · 推荐涩(特攻) · 幽灵 / 龙系宝石升阶"},
            {"rank":13,"id":486,"name":"雷吉奇卡斯","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":47.6,"metric":"入围0/6地区精英V","flavor":"辣(物攻)","roles":["糖果","破盾"],"detail":"BST 670（HP110/攻160/特攻80/速100） · 推荐辣(物攻) · 一般系宝石升阶"},
            {"rank":14,"id":643,"name":"莱希拉姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":47.2,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 龙 / 火系宝石升阶"},
            {"rank":15,"id":73841,"name":"超级烈空坐","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":47.1,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 推荐涩(特攻) · 龙 / 飞行系至尊宝石升阶"},
            {"rank":16,"id":71501,"name":"超级超梦X","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":46.6,"metric":"入围0/6地区精英V","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":17,"id":249,"name":"洛奇亚","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":45.8,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["洞窟","糖果"],"detail":"BST 680（HP106/攻90/特攻90/速110） · 推荐涩(特攻) · 超能力 / 飞行系宝石升阶"},
            {"rank":18,"id":71502,"name":"超级超梦Y","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":45.6,"metric":"入围0/6地区精英V","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"BST 780（HP106/攻150/特攻194/速140） · 推荐涩(特攻) · 超能力系至尊宝石升阶"}
          ],
          nonLegend: [
            {"rank":1,"id":289,"name":"请假王","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":99.8,"metric":"入围6/6地区精英V（关都/城都/丰缘）","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP150/攻160/特攻95/速100） · 推荐辣(物攻) · 一般系宝石升阶"},
            {"rank":2,"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":99.4,"metric":"入围4/6地区精英V（关都/丰缘/合众）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 540（HP105/攻30/特攻140/速55） · 推荐涩(特攻) · 火 / 超能力系宝石升阶"},
            {"rank":3,"id":376,"name":"巨金怪","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":96.7,"metric":"入围5/6地区精英V（城都/丰缘/神奥）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP80/攻135/特攻95/速70） · 推荐辣(物攻) · 钢 / 超能力系宝石升阶"},
            {"rank":4,"id":462,"name":"自爆磁怪","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":94.9,"metric":"入围5/6地区精英V（关都/城都/丰缘）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 535（HP70/攻70/特攻130/速60） · 推荐涩(特攻) · 电 / 钢系宝石升阶"},
            {"rank":5,"id":589,"name":"骑士蜗牛","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":94.7,"metric":"入围4/6地区精英V（关都/神奥/合众）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 495（HP70/攻135/特攻60/速20） · 推荐辣(物攻) · 虫 / 钢系宝石升阶"},
            {"rank":6,"id":248,"name":"班基拉斯","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":94.1,"metric":"入围4/6地区精英V（关都/城都/神奥）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP100/攻134/特攻95/速61） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":7,"id":635,"name":"三首恶龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":93.9,"metric":"入围4/6地区精英V（关都/丰缘/神奥）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP92/攻105/特攻125/速98） · 推荐涩(特攻) · 恶 / 龙系宝石升阶"},
            {"rank":8,"id":395,"name":"帝王拿波","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":93.5,"metric":"入围2/6地区精英V（丰缘/卡洛斯）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 530（HP84/攻86/特攻111/速60） · 推荐涩(特攻) · 水 / 钢系宝石升阶"},
            {"rank":9,"id":369,"name":"古空棘鱼","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":92.6,"metric":"入围2/6地区精英V（关都/城都）","flavor":"辣(物攻)","roles":["神兽","联盟"],"detail":"BST 485（HP100/攻90/特攻45/速55） · 推荐辣(物攻) · 水 / 岩石系宝石升阶"},
            {"rank":10,"id":445,"name":"烈咬陆鲨","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":90.8,"metric":"入围2/6地区精英V（合众/卡洛斯）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP108/攻130/特攻80/速102） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"},
            {"rank":11,"id":598,"name":"坚果哑铃","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":80.6,"metric":"入围2/6地区精英V（关都/神奥）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 489（HP74/攻94/特攻54/速20） · 推荐辣(物攻) · 草 / 钢系宝石升阶"},
            {"rank":12,"id":675,"name":"霸道熊猫","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":79.9,"metric":"入围2/6地区精英V（丰缘/合众）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 495（HP95/攻124/特攻69/速58） · 推荐辣(物攻) · 格斗 / 恶系宝石升阶"},
            {"rank":13,"id":652,"name":"布里卡隆","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":76.2,"metric":"入围2/6地区精英V（关都/合众）","flavor":"辣(物攻)","roles":["联盟","方块"],"detail":"BST 530（HP88/攻107/特攻74/速64） · 推荐辣(物攻) · 草 / 格斗系宝石升阶"},
            {"rank":14,"id":130,"name":"暴鲤龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":75.4,"metric":"入围2/6地区精英V（神奥/卡洛斯）","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果"],"detail":"BST 540（HP95/攻125/特攻60/速81） · 推荐辣(物攻) · 水 / 飞行系宝石升阶"},
            {"rank":15,"id":465,"name":"巨蔓藤","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":72.8,"metric":"入围2/6地区精英V（关都/合众）","flavor":"涩(特攻)","roles":["神兽","联盟","糖果","方块"],"detail":"BST 535（HP100/攻100/特攻110/速50） · 推荐涩(特攻) · 草系宝石升阶"},
            {"rank":16,"id":464,"name":"超甲狂犀","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":71.5,"metric":"入围2/6地区精英V（城都/合众）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 535（HP115/攻140/特攻55/速40） · 推荐辣(物攻) · 地面 / 岩石系宝石升阶"},
            {"rank":17,"id":526,"name":"庞岩怪","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":70.7,"metric":"入围2/6地区精英V（关都/城都）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 515（HP85/攻135/特攻60/速25） · 推荐辣(物攻) · 岩石系宝石升阶"},
            {"rank":18,"id":471,"name":"冰伊布","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":69.6,"metric":"入围2/6地区精英V（城都/神奥）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟"],"detail":"BST 525（HP65/攻60/特攻130/速65） · 推荐涩(特攻) · 冰系宝石升阶"}
          ]
        }
      },
      candy: {
        key: "candy",
        name: "糖果工厂 (18 属性高层)",
        shortName: "糖果工厂",
        desc: "覆盖全部 18 属性 F49–F89 高压层多日期实机采样，兼顾高速先手清层与多回合低损续航，适合每日 2 趟冲高层攒神奇糖。",
        pools: {
          all: [
            {"rank":1,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99.8,"metric":"覆盖10/18属性高层Top6 · 速度90","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":2,"id":483,"name":"帝牙卢卡","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":99.8,"metric":"覆盖12/18属性高层Top6 · 速度90","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 钢 / 龙系宝石升阶"},
            {"rank":3,"id":382,"name":"盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":99,"metric":"覆盖10/18属性高层Top6 · 速度90","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP100/攻100/特攻150/速90） · 推荐涩(特攻) · 水系宝石升阶"},
            {"rank":4,"id":64601,"name":"暗黑酋雷姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":98.7,"metric":"覆盖10/18属性高层Top6 · 速度95","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻170/特攻120/速95） · 推荐辣(物攻) · 龙 / 冰系宝石升阶"},
            {"rank":5,"id":717,"name":"伊裴尔塔尔","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":98.2,"metric":"覆盖8/18属性高层Top6 · 速度99","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 推荐辣(物攻) · 恶 / 飞行系宝石升阶"},
            {"rank":6,"id":250,"name":"凤王","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":97.7,"metric":"覆盖9/18属性高层Top6 · 速度90","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 推荐辣(物攻) · 火 / 飞行系宝石升阶"},
            {"rank":7,"id":643,"name":"莱希拉姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":95.1,"metric":"覆盖8/18属性高层Top6 · 速度90","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 龙 / 火系宝石升阶"},
            {"rank":8,"id":484,"name":"帕路奇亚","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":90.4,"metric":"覆盖8/18属性高层Top6 · 速度100","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP90/攻120/特攻150/速100） · 推荐涩(特攻) · 水 / 龙系宝石升阶"},
            {"rank":9,"id":486,"name":"雷吉奇卡斯","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":86.8,"metric":"覆盖8/18属性高层Top6 · 速度100","flavor":"辣(物攻)","roles":["糖果","破盾"],"detail":"BST 670（HP110/攻160/特攻80/速100） · 推荐辣(物攻) · 一般系宝石升阶"},
            {"rank":10,"id":64602,"name":"焰白酋雷姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":82.6,"metric":"覆盖8/18属性高层Top6 · 速度95","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻120/特攻170/速95） · 推荐涩(特攻) · 龙 / 冰系宝石升阶"},
            {"rank":11,"id":73821,"name":"原始盖欧卡","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":81.5,"metric":"覆盖9/18属性高层Top6 · 速度90","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":12,"id":383,"name":"固拉多","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":77.7,"metric":"覆盖5/18属性高层Top6 · 速度90","flavor":"辣(物攻)","roles":["神兽","糖果","破盾","方块"],"detail":"BST 670（HP100/攻150/特攻100/速90） · 推荐辣(物攻) · 地面系宝石升阶"},
            {"rank":13,"id":485,"name":"席多蓝恩","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":74.4,"metric":"覆盖5/18属性高层Top6 · 速度77","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 600（HP91/攻90/特攻130/速77） · 推荐涩(特攻) · 火 / 钢系宝石升阶"},
            {"rank":14,"id":71501,"name":"超级超梦X","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":73.1,"metric":"覆盖8/18属性高层Top6 · 速度130","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":15,"id":644,"name":"捷克罗姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":70.2,"metric":"覆盖5/18属性高层Top6 · 速度90","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 680（HP100/攻150/特攻120/速90） · 推荐辣(物攻) · 龙 / 电系宝石升阶"},
            {"rank":16,"id":289,"name":"请假王","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":66.1,"metric":"覆盖8/18属性高层Top6 · 速度100","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP150/攻160/特攻95/速100） · 推荐辣(物攻) · 一般系宝石升阶"},
            {"rank":17,"id":73841,"name":"超级烈空坐","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":64.9,"metric":"覆盖5/18属性高层Top6 · 速度115","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 推荐涩(特攻) · 龙 / 飞行系至尊宝石升阶"},
            {"rank":18,"id":716,"name":"哲尔尼亚斯","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":64.4,"metric":"覆盖3/18属性高层Top6 · 速度99","flavor":"涩(特攻)","roles":["神兽","联盟","糖果"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 推荐涩(特攻) · 妖精系宝石升阶"}
          ],
          mega: [
            {"rank":1,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99.8,"metric":"覆盖9/18属性高层Top6 · 速度90","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":2,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99.8,"metric":"覆盖10/18属性高层Top6 · 速度90","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":3,"id":71501,"name":"超级超梦X","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":98,"metric":"覆盖8/18属性高层Top6 · 速度130","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":4,"id":74451,"name":"超级烈咬陆鲨","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":89.6,"metric":"覆盖7/18属性高层Top6 · 速度92","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP108/攻170/特攻120/速92） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"},
            {"rank":5,"id":73841,"name":"超级烈空坐","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":87.5,"metric":"覆盖5/18属性高层Top6 · 速度115","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 推荐涩(特攻) · 龙 / 飞行系至尊宝石升阶"},
            {"rank":6,"id":71301,"name":"超级暴鲤龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":65.6,"metric":"覆盖3/18属性高层Top6 · 速度81","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 640（HP95/攻155/特攻70/速81） · 推荐辣(物攻) · 水 / 恶系宝石升阶"},
            {"rank":7,"id":72601,"name":"超级巨沼怪","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":62.5,"metric":"覆盖4/18属性高层Top6 · 速度70","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 635（HP100/攻150/特攻95/速70） · 推荐辣(物攻) · 水 / 地面系宝石升阶"},
            {"rank":8,"id":73761,"name":"超级巨金怪","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":62.4,"metric":"覆盖3/18属性高层Top6 · 速度110","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 700（HP80/攻145/特攻105/速110） · 推荐辣(物攻) · 钢 / 超能力系宝石升阶"},
            {"rank":9,"id":73731,"name":"超级暴飞龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":62.1,"metric":"覆盖3/18属性高层Top6 · 速度120","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 700（HP95/攻145/特攻120/速120） · 推荐辣(物攻) · 龙 / 飞行系宝石升阶"},
            {"rank":10,"id":71811,"name":"超级电龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":61.5,"metric":"覆盖3/18属性高层Top6 · 速度45","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 610（HP90/攻95/特攻165/速45） · 推荐涩(特攻) · 电 / 龙系宝石升阶"},
            {"rank":11,"id":72481,"name":"超级班基拉斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":59.8,"metric":"覆盖3/18属性高层Top6 · 速度71","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP100/攻164/特攻95/速71） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":12,"id":70031,"name":"超级妙蛙花","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":52,"metric":"覆盖2/18属性高层Top6 · 速度80","flavor":"涩(特攻)","roles":["神兽","糖果"],"detail":"BST 625（HP80/攻100/特攻122/速80） · 推荐涩(特攻) · 草 / 毒系宝石升阶"},
            {"rank":13,"id":72141,"name":"超级赫拉克罗斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":49.6,"metric":"覆盖2/18属性高层Top6 · 速度75","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 600（HP80/攻185/特攻40/速75） · 推荐辣(物攻) · 虫 / 格斗系宝石升阶"},
            {"rank":14,"id":73341,"name":"超级七夕青鸟","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"score":48.2,"metric":"覆盖1/18属性高层Top6 · 速度80","flavor":"涩(特攻)","roles":["双刀输出"],"detail":"BST 590（HP75/攻110/特攻110/速80） · 推荐涩(特攻) · 龙 / 妖精系宝石升阶"},
            {"rank":15,"id":72121,"name":"超级巨钳螳螂","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":47.5,"metric":"覆盖2/18属性高层Top6 · 速度75","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 600（HP70/攻150/特攻65/速75） · 推荐辣(物攻) · 虫 / 钢系宝石升阶"},
            {"rank":16,"id":77191,"name":"超级蒂安希","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":43.4,"metric":"覆盖1/18属性高层Top6 · 速度110","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 700（HP50/攻160/特攻160/速110） · 推荐涩(特攻) · 岩石 / 妖精系至尊宝石升阶"},
            {"rank":17,"id":70061,"name":"超级喷火龙X","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":43,"metric":"覆盖1/18属性高层Top6 · 速度100","flavor":"涩(特攻)","roles":["双刀输出"],"detail":"BST 634（HP78/攻130/特攻130/速100） · 推荐涩(特攻) · 火 / 龙系宝石升阶"},
            {"rank":18,"id":70062,"name":"超级喷火龙Y","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":41.9,"metric":"覆盖1/18属性高层Top6 · 速度100","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","破盾"],"detail":"BST 634（HP78/攻104/特攻159/速100） · 推荐涩(特攻) · 火 / 飞行系宝石升阶"}
          ],
          legend: [
            {"rank":1,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99.8,"metric":"覆盖10/18属性高层Top6 · 速度90","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 推荐辣(物攻) · 地面 / 火系至尊宝石升阶"},
            {"rank":2,"id":483,"name":"帝牙卢卡","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":99.8,"metric":"覆盖12/18属性高层Top6 · 速度90","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 钢 / 龙系宝石升阶"},
            {"rank":3,"id":382,"name":"盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":99,"metric":"覆盖10/18属性高层Top6 · 速度90","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP100/攻100/特攻150/速90） · 推荐涩(特攻) · 水系宝石升阶"},
            {"rank":4,"id":64601,"name":"暗黑酋雷姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":98.7,"metric":"覆盖10/18属性高层Top6 · 速度95","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻170/特攻120/速95） · 推荐辣(物攻) · 龙 / 冰系宝石升阶"},
            {"rank":5,"id":717,"name":"伊裴尔塔尔","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":98.2,"metric":"覆盖8/18属性高层Top6 · 速度99","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 推荐辣(物攻) · 恶 / 飞行系宝石升阶"},
            {"rank":6,"id":250,"name":"凤王","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":97.7,"metric":"覆盖9/18属性高层Top6 · 速度90","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 推荐辣(物攻) · 火 / 飞行系宝石升阶"},
            {"rank":7,"id":643,"name":"莱希拉姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":95.1,"metric":"覆盖8/18属性高层Top6 · 速度90","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP100/攻120/特攻150/速90） · 推荐涩(特攻) · 龙 / 火系宝石升阶"},
            {"rank":8,"id":484,"name":"帕路奇亚","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":90.4,"metric":"覆盖8/18属性高层Top6 · 速度100","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP90/攻120/特攻150/速100） · 推荐涩(特攻) · 水 / 龙系宝石升阶"},
            {"rank":9,"id":486,"name":"雷吉奇卡斯","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":86.8,"metric":"覆盖8/18属性高层Top6 · 速度100","flavor":"辣(物攻)","roles":["糖果","破盾"],"detail":"BST 670（HP110/攻160/特攻80/速100） · 推荐辣(物攻) · 一般系宝石升阶"},
            {"rank":10,"id":64602,"name":"焰白酋雷姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":82.6,"metric":"覆盖8/18属性高层Top6 · 速度95","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻120/特攻170/速95） · 推荐涩(特攻) · 龙 / 冰系宝石升阶"},
            {"rank":11,"id":73821,"name":"原始盖欧卡","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":81.5,"metric":"覆盖9/18属性高层Top6 · 速度90","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 推荐涩(特攻) · 水系至尊宝石升阶"},
            {"rank":12,"id":383,"name":"固拉多","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":77.7,"metric":"覆盖5/18属性高层Top6 · 速度90","flavor":"辣(物攻)","roles":["神兽","糖果","破盾","方块"],"detail":"BST 670（HP100/攻150/特攻100/速90） · 推荐辣(物攻) · 地面系宝石升阶"},
            {"rank":13,"id":485,"name":"席多蓝恩","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":74.4,"metric":"覆盖5/18属性高层Top6 · 速度77","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 600（HP91/攻90/特攻130/速77） · 推荐涩(特攻) · 火 / 钢系宝石升阶"},
            {"rank":14,"id":71501,"name":"超级超梦X","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":73.1,"metric":"覆盖8/18属性高层Top6 · 速度130","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 推荐辣(物攻) · 超能力 / 格斗系至尊宝石升阶"},
            {"rank":15,"id":644,"name":"捷克罗姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":70.2,"metric":"覆盖5/18属性高层Top6 · 速度90","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 680（HP100/攻150/特攻120/速90） · 推荐辣(物攻) · 龙 / 电系宝石升阶"},
            {"rank":16,"id":73841,"name":"超级烈空坐","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":64.9,"metric":"覆盖5/18属性高层Top6 · 速度115","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 推荐涩(特攻) · 龙 / 飞行系至尊宝石升阶"},
            {"rank":17,"id":716,"name":"哲尔尼亚斯","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":64.4,"metric":"覆盖3/18属性高层Top6 · 速度99","flavor":"涩(特攻)","roles":["神兽","联盟","糖果"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 推荐涩(特攻) · 妖精系宝石升阶"},
            {"rank":18,"id":384,"name":"烈空坐","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":63.3,"metric":"覆盖4/18属性高层Top6 · 速度95","flavor":"涩(特攻)","roles":["糖果","破盾"],"detail":"BST 680（HP105/攻150/特攻150/速95） · 推荐涩(特攻) · 龙 / 飞行系宝石升阶"}
          ],
          nonLegend: [
            {"rank":1,"id":289,"name":"请假王","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":99.8,"metric":"覆盖8/18属性高层Top6 · 速度100","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP150/攻160/特攻95/速100） · 推荐辣(物攻) · 一般系宝石升阶"},
            {"rank":2,"id":55501,"name":"达摩狒狒 (达摩模式)","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":99,"metric":"覆盖7/18属性高层Top6 · 速度55","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 540（HP105/攻30/特攻140/速55） · 推荐涩(特攻) · 火 / 超能力系宝石升阶"},
            {"rank":3,"id":445,"name":"烈咬陆鲨","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":97.8,"metric":"覆盖7/18属性高层Top6 · 速度102","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP108/攻130/特攻80/速102） · 推荐辣(物攻) · 龙 / 地面系宝石升阶"},
            {"rank":4,"id":376,"name":"巨金怪","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":94,"metric":"覆盖5/18属性高层Top6 · 速度70","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP80/攻135/特攻95/速70） · 推荐辣(物攻) · 钢 / 超能力系宝石升阶"},
            {"rank":5,"id":149,"name":"快龙","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":72.3,"metric":"覆盖4/18属性高层Top6 · 速度80","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP91/攻134/特攻100/速80） · 推荐辣(物攻) · 龙 / 飞行系宝石升阶"},
            {"rank":6,"id":462,"name":"自爆磁怪","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":68.8,"metric":"覆盖4/18属性高层Top6 · 速度60","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 535（HP70/攻70/特攻130/速60） · 推荐涩(特攻) · 电 / 钢系宝石升阶"},
            {"rank":7,"id":260,"name":"巨沼怪","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":68,"metric":"覆盖3/18属性高层Top6 · 速度60","flavor":"辣(物攻)","roles":["洞窟","糖果"],"detail":"BST 535（HP100/攻110/特攻85/速60） · 推荐辣(物攻) · 水 / 地面系宝石升阶"},
            {"rank":8,"id":530,"name":"龙头地鼠","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":66.5,"metric":"覆盖2/18属性高层Top6 · 速度88","flavor":"辣(物攻)","roles":["神兽","联盟","糖果","方块"],"detail":"BST 508（HP110/攻135/特攻50/速88） · 推荐辣(物攻) · 地面 / 钢系宝石升阶"},
            {"rank":9,"id":130,"name":"暴鲤龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":62.4,"metric":"覆盖2/18属性高层Top6 · 速度81","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果"],"detail":"BST 540（HP95/攻125/特攻60/速81） · 推荐辣(物攻) · 水 / 飞行系宝石升阶"},
            {"rank":10,"id":373,"name":"暴飞龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":60,"metric":"覆盖3/18属性高层Top6 · 速度100","flavor":"辣(物攻)","roles":["神兽","糖果"],"detail":"BST 600（HP95/攻135/特攻110/速100） · 推荐辣(物攻) · 龙 / 飞行系宝石升阶"},
            {"rank":11,"id":500,"name":"炎武王","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":58.3,"metric":"覆盖3/18属性高层Top6 · 速度65","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 528（HP110/攻123/特攻100/速65） · 推荐辣(物攻) · 火 / 格斗系宝石升阶"},
            {"rank":12,"id":468,"name":"波克基斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":57.9,"metric":"覆盖3/18属性高层Top6 · 速度80","flavor":"涩(特攻)","roles":["糖果"],"detail":"BST 545（HP85/攻50/特攻120/速80） · 推荐涩(特攻) · 妖精 / 飞行系宝石升阶"},
            {"rank":13,"id":635,"name":"三首恶龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":57.8,"metric":"覆盖2/18属性高层Top6 · 速度98","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 600（HP92/攻105/特攻125/速98） · 推荐涩(特攻) · 恶 / 龙系宝石升阶"},
            {"rank":14,"id":534,"name":"修建老匠","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":57.6,"metric":"覆盖3/18属性高层Top6 · 速度45","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 505（HP105/攻140/特攻55/速45） · 推荐辣(物攻) · 格斗系宝石升阶"},
            {"rank":15,"id":212,"name":"巨钳螳螂","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":56.9,"metric":"覆盖3/18属性高层Top6 · 速度65","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"BST 500（HP70/攻130/特攻55/速65） · 推荐辣(物攻) · 虫 / 钢系宝石升阶"},
            {"rank":16,"id":6,"name":"喷火龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":55.3,"metric":"覆盖3/18属性高层Top6 · 速度100","flavor":"涩(特攻)","roles":["神兽","联盟","糖果"],"detail":"BST 534（HP78/攻84/特攻109/速100） · 推荐涩(特攻) · 火 / 飞行系宝石升阶"},
            {"rank":17,"id":248,"name":"班基拉斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":53.6,"metric":"覆盖2/18属性高层Top6 · 速度61","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 600（HP100/攻134/特攻95/速61） · 推荐辣(物攻) · 岩石 / 恶系宝石升阶"},
            {"rank":18,"id":365,"name":"帝牙海狮","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":51.6,"metric":"覆盖2/18属性高层Top6 · 速度65","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果"],"detail":"BST 530（HP110/攻80/特攻95/速65） · 推荐涩(特攻) · 冰 / 水系宝石升阶"}
          ]
        }
      },
      world: {
        key: "world",
        name: "阿尔宙斯破盾 (18 人 3 队 · 固定 +10% 闪)",
        shortName: "阿尔宙斯破盾",
        desc: "严格按 raid-model.js shieldPower（取物攻/特攻较高值，所有可闪种固定 +10%，无视口味与闪光图鉴）与 3 队 × 6 人分组（每队限 1 Mega，总计最多 3 只 Mega，其余 15 位由高攻非 Mega 撑满）。",
        pools: {
          all: [
            {"rank":1,"id":71502,"name":"超级超梦Y","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99.8,"metric":"R5闪光破盾战力 869（全图鉴#1 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"最高攻击端 194 · 占每队1个Mega位（3队共3只） · 超能力"},
            {"rank":2,"id":71501,"name":"超级超梦X","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":98.3,"metric":"R5闪光破盾战力 851（全图鉴#2 · 18人3队主力）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"最高攻击端 190 · 占每队1个Mega位（3队共3只） · 超能力 / 格斗"},
            {"rank":3,"id":72141,"name":"超级赫拉克罗斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":96.2,"metric":"R5闪光破盾战力 829（全图鉴#3 · 18人3队主力）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 185 · 占每队1个Mega位（3队共3只） · 虫 / 格斗"},
            {"rank":4,"id":38601,"name":"代欧奇希斯（攻击形态）","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":94.1,"metric":"R5闪光破盾战力 807（全图鉴#7 · 18人3队主力）","flavor":"涩(特攻)","roles":["破盾","方块"],"detail":"最高攻击端 180 · 不占Mega位，可直接填满15个非Mega主力槽 · 超能力"},
            {"rank":5,"id":64601,"name":"暗黑酋雷姆","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":90,"metric":"R5闪光破盾战力 763（全图鉴#9 · 18人3队主力）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 170 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙 / 冰"},
            {"rank":6,"id":64602,"name":"焰白酋雷姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":90,"metric":"R5闪光破盾战力 763（全图鉴#10 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 170 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙 / 冰"},
            {"rank":7,"id":72001,"name":"解放胡帕","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":90,"metric":"R5闪光破盾战力 763（全图鉴#12 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","破盾","方块"],"detail":"最高攻击端 170 · 不占Mega位，可直接填满15个非Mega主力槽 · 超能力 / 恶"},
            {"rank":8,"id":409,"name":"战槌龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":87.9,"metric":"R5闪光破盾战力 741（全图鉴#18 · 18人3队主力）","flavor":"辣(物攻)","roles":["神兽","联盟","破盾","方块"],"detail":"最高攻击端 165 · 不占Mega位，可直接填满15个非Mega主力槽 · 岩石"},
            {"rank":9,"id":289,"name":"请假王","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":85.8,"metric":"R5闪光破盾战力 719（全图鉴#22 · 18人3队主力）","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 160 · 不占Mega位，可直接填满15个非Mega主力槽 · 一般"},
            {"rank":10,"id":486,"name":"雷吉奇卡斯","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":85.8,"metric":"R5闪光破盾战力 719（全图鉴#23 · 18人3队主力）","flavor":"辣(物攻)","roles":["糖果","破盾"],"detail":"最高攻击端 160 · 不占Mega位，可直接填满15个非Mega主力槽 · 一般"},
            {"rank":11,"id":150,"name":"超梦","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":83.3,"metric":"R5闪光破盾战力 692（全图鉴#28 · 18人3队主力）","flavor":"涩(特攻)","roles":["破盾","方块"],"detail":"最高攻击端 154 · 不占Mega位，可直接填满15个非Mega主力槽 · 超能力"},
            {"rank":12,"id":384,"name":"烈空坐","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.6,"metric":"R5闪光破盾战力 674（全图鉴#29 · 18人3队主力）","flavor":"涩(特攻)","roles":["糖果","破盾"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙 / 飞行"},
            {"rank":13,"id":483,"name":"帝牙卢卡","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.6,"metric":"R5闪光破盾战力 674（全图鉴#30 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 钢 / 龙"},
            {"rank":14,"id":484,"name":"帕路奇亚","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.6,"metric":"R5闪光破盾战力 674（全图鉴#31 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 水 / 龙"},
            {"rank":15,"id":643,"name":"莱希拉姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.6,"metric":"R5闪光破盾战力 674（全图鉴#32 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙 / 火"},
            {"rank":16,"id":382,"name":"盖欧卡","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.6,"metric":"R5闪光破盾战力 674（全图鉴#34 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 水"},
            {"rank":17,"id":383,"name":"固拉多","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.6,"metric":"R5闪光破盾战力 674（全图鉴#35 · 18人3队主力）","flavor":"辣(物攻)","roles":["神兽","糖果","破盾","方块"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 地面"},
            {"rank":18,"id":386,"name":"代欧奇希斯","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.6,"metric":"R5闪光破盾战力 674（全图鉴#37 · 18人3队主力）","flavor":"涩(特攻)","roles":["破盾","方块"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 超能力"}
          ],
          mega: [
            {"rank":1,"id":71502,"name":"超级超梦Y","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99.5,"metric":"R5闪光破盾战力 869（全图鉴#1 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"最高攻击端 194 · 占每队1个Mega位（3队共3只） · 超能力"},
            {"rank":2,"id":71501,"name":"超级超梦X","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":97.4,"metric":"R5闪光破盾战力 851（全图鉴#2 · 18人3队主力）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"最高攻击端 190 · 占每队1个Mega位（3队共3只） · 超能力 / 格斗"},
            {"rank":3,"id":72141,"name":"超级赫拉克罗斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":94.9,"metric":"R5闪光破盾战力 829（全图鉴#3 · 18人3队主力）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 185 · 占每队1个Mega位（3队共3只） · 虫 / 格斗"},
            {"rank":4,"id":73841,"name":"超级烈空坐","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.4,"metric":"R5闪光破盾战力 807（全图鉴#4）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"最高攻击端 180 · 占每队1个Mega位（3队共3只） · 龙 / 飞行"},
            {"rank":5,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.4,"metric":"R5闪光破盾战力 807（全图鉴#5）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 180 · 占每队1个Mega位（3队共3只） · 水"},
            {"rank":6,"id":73831,"name":"原始固拉多","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.4,"metric":"R5闪光破盾战力 807（全图鉴#6）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 180 · 占每队1个Mega位（3队共3只） · 地面 / 火"},
            {"rank":7,"id":70651,"name":"超级胡地","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":89.9,"metric":"R5闪光破盾战力 785（全图鉴#8）","flavor":"涩(特攻)","roles":["破盾"],"detail":"最高攻击端 175 · 占每队1个Mega位（3队共3只） · 超能力"},
            {"rank":8,"id":74451,"name":"超级烈咬陆鲨","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":87.4,"metric":"R5闪光破盾战力 763（全图鉴#11）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 170 · 占每队1个Mega位（3队共3只） · 龙 / 地面"},
            {"rank":9,"id":70941,"name":"超级耿鬼","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":87.4,"metric":"R5闪光破盾战力 763（全图鉴#13）","flavor":"涩(特攻)","roles":["破盾"],"detail":"最高攻击端 170 · 占每队1个Mega位（3队共3只） · 幽灵 / 毒"},
            {"rank":10,"id":72821,"name":"超级沙奈朵","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":84.8,"metric":"R5闪光破盾战力 741（全图鉴#14）","flavor":"涩(特攻)","roles":["神兽","破盾"],"detail":"最高攻击端 165 · 占每队1个Mega位（3队共3只） · 超能力 / 妖精"},
            {"rank":11,"id":74751,"name":"超级艾路雷朵","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":84.8,"metric":"R5闪光破盾战力 741（全图鉴#15）","flavor":"辣(物攻)","roles":["神兽","洞窟","破盾"],"detail":"最高攻击端 165 · 占每队1个Mega位（3队共3只） · 超能力 / 格斗"},
            {"rank":12,"id":71811,"name":"超级电龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":84.8,"metric":"R5闪光破盾战力 741（全图鉴#16）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 165 · 占每队1个Mega位（3队共3只） · 电 / 龙"},
            {"rank":13,"id":73541,"name":"超级诅咒娃娃","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"score":84.8,"metric":"R5闪光破盾战力 741（全图鉴#17）","flavor":"辣(物攻)","roles":["神兽","破盾"],"detail":"最高攻击端 165 · 占每队1个Mega位（3队共3只） · 幽灵"},
            {"rank":14,"id":72481,"name":"超级班基拉斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":84.3,"metric":"R5闪光破盾战力 736（全图鉴#19）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 164 · 占每队1个Mega位（3队共3只） · 岩石 / 恶"},
            {"rank":15,"id":73811,"name":"超级拉帝欧斯","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":82.3,"metric":"R5闪光破盾战力 719（全图鉴#20）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"最高攻击端 160 · 占每队1个Mega位（3队共3只） · 龙 / 超能力"},
            {"rank":16,"id":77191,"name":"超级蒂安希","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":82.3,"metric":"R5闪光破盾战力 719（全图鉴#21）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"最高攻击端 160 · 占每队1个Mega位（3队共3只） · 岩石 / 妖精"},
            {"rank":17,"id":72571,"name":"超级火焰鸡","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":82.3,"metric":"R5闪光破盾战力 719（全图鉴#24）","flavor":"辣(物攻)","roles":["神兽","破盾"],"detail":"最高攻击端 160 · 占每队1个Mega位（3队共3只） · 火 / 格斗"},
            {"rank":18,"id":70062,"name":"超级喷火龙Y","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":81.8,"metric":"R5闪光破盾战力 714（全图鉴#25）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","破盾"],"detail":"最高攻击端 159 · 占每队1个Mega位（3队共3只） · 火 / 飞行"}
          ],
          legend: [
            {"rank":1,"id":71502,"name":"超级超梦Y","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":99.5,"metric":"R5闪光破盾战力 869（全图鉴#1 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"最高攻击端 194 · 占每队1个Mega位（3队共3只） · 超能力"},
            {"rank":2,"id":71501,"name":"超级超梦X","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":97.4,"metric":"R5闪光破盾战力 851（全图鉴#2 · 18人3队主力）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"最高攻击端 190 · 占每队1个Mega位（3队共3只） · 超能力 / 格斗"},
            {"rank":3,"id":73841,"name":"超级烈空坐","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.4,"metric":"R5闪光破盾战力 807（全图鉴#4）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"最高攻击端 180 · 占每队1个Mega位（3队共3只） · 龙 / 飞行"},
            {"rank":4,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.4,"metric":"R5闪光破盾战力 807（全图鉴#5）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 180 · 占每队1个Mega位（3队共3只） · 水"},
            {"rank":5,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":92.4,"metric":"R5闪光破盾战力 807（全图鉴#6）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 180 · 占每队1个Mega位（3队共3只） · 地面 / 火"},
            {"rank":6,"id":38601,"name":"代欧奇希斯（攻击形态）","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.4,"metric":"R5闪光破盾战力 807（全图鉴#7 · 18人3队主力）","flavor":"涩(特攻)","roles":["破盾","方块"],"detail":"最高攻击端 180 · 不占Mega位，可直接填满15个非Mega主力槽 · 超能力"},
            {"rank":7,"id":64601,"name":"暗黑酋雷姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":87.4,"metric":"R5闪光破盾战力 763（全图鉴#9 · 18人3队主力）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 170 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙 / 冰"},
            {"rank":8,"id":64602,"name":"焰白酋雷姆","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":87.4,"metric":"R5闪光破盾战力 763（全图鉴#10 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 170 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙 / 冰"},
            {"rank":9,"id":72001,"name":"解放胡帕","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":87.4,"metric":"R5闪光破盾战力 763（全图鉴#12 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","破盾","方块"],"detail":"最高攻击端 170 · 不占Mega位，可直接填满15个非Mega主力槽 · 超能力 / 恶"},
            {"rank":10,"id":73811,"name":"超级拉帝欧斯","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":82.3,"metric":"R5闪光破盾战力 719（全图鉴#20）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"最高攻击端 160 · 占每队1个Mega位（3队共3只） · 龙 / 超能力"},
            {"rank":11,"id":77191,"name":"超级蒂安希","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":82.3,"metric":"R5闪光破盾战力 719（全图鉴#21）","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"最高攻击端 160 · 占每队1个Mega位（3队共3只） · 岩石 / 妖精"},
            {"rank":12,"id":486,"name":"雷吉奇卡斯","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":82.3,"metric":"R5闪光破盾战力 719（全图鉴#23 · 18人3队主力）","flavor":"辣(物攻)","roles":["糖果","破盾"],"detail":"最高攻击端 160 · 不占Mega位，可直接填满15个非Mega主力槽 · 一般"},
            {"rank":13,"id":150,"name":"超梦","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":79.2,"metric":"R5闪光破盾战力 692（全图鉴#28 · 18人3队主力）","flavor":"涩(特攻)","roles":["破盾","方块"],"detail":"最高攻击端 154 · 不占Mega位，可直接填满15个非Mega主力槽 · 超能力"},
            {"rank":14,"id":384,"name":"烈空坐","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":77.2,"metric":"R5闪光破盾战力 674（全图鉴#29 · 18人3队主力）","flavor":"涩(特攻)","roles":["糖果","破盾"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙 / 飞行"},
            {"rank":15,"id":483,"name":"帝牙卢卡","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":77.2,"metric":"R5闪光破盾战力 674（全图鉴#30 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 钢 / 龙"},
            {"rank":16,"id":484,"name":"帕路奇亚","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":77.2,"metric":"R5闪光破盾战力 674（全图鉴#31 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 水 / 龙"},
            {"rank":17,"id":643,"name":"莱希拉姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":77.2,"metric":"R5闪光破盾战力 674（全图鉴#32 · 18人3队主力）","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙 / 火"},
            {"rank":18,"id":644,"name":"捷克罗姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":77.2,"metric":"R5闪光破盾战力 674（全图鉴#33）","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"最高攻击端 150 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙 / 电"}
          ],
          nonLegend: [
            {"rank":1,"id":409,"name":"战槌龙","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":99.5,"metric":"R5闪光破盾战力 741（全图鉴#18 · 18人3队主力）","flavor":"辣(物攻)","roles":["神兽","联盟","破盾","方块"],"detail":"最高攻击端 165 · 不占Mega位，可直接填满15个非Mega主力槽 · 岩石"},
            {"rank":2,"id":289,"name":"请假王","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":96.5,"metric":"R5闪光破盾战力 719（全图鉴#22 · 18人3队主力）","flavor":"辣(物攻)","roles":["洞窟","联盟","糖果","破盾"],"detail":"最高攻击端 160 · 不占Mega位，可直接填满15个非Mega主力槽 · 一般"},
            {"rank":3,"id":612,"name":"双斧战龙","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":88.8,"metric":"R5闪光破盾战力 661（全图鉴#42）","flavor":"辣(物攻)","roles":["神兽"],"detail":"最高攻击端 147 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙"},
            {"rank":4,"id":609,"name":"水晶灯火灵","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":87.5,"metric":"R5闪光破盾战力 652（全图鉴#50）","flavor":"涩(特攻)","roles":["神兽","洞窟","方块"],"detail":"最高攻击端 145 · 不占Mega位，可直接填满15个非Mega主力槽 · 幽灵 / 火"},
            {"rank":5,"id":567,"name":"始祖大鸟","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":84.6,"metric":"R5闪光破盾战力 630（全图鉴#54）","flavor":"辣(物攻)","roles":["神兽","方块"],"detail":"最高攻击端 140 · 不占Mega位，可直接填满15个非Mega主力槽 · 岩石 / 飞行"},
            {"rank":6,"id":55501,"name":"达摩狒狒 (达摩模式)","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":84.6,"metric":"R5闪光破盾战力 630（全图鉴#56）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"最高攻击端 140 · 不占Mega位，可直接填满15个非Mega主力槽 · 火 / 超能力"},
            {"rank":7,"id":464,"name":"超甲狂犀","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":84.6,"metric":"R5闪光破盾战力 630（全图鉴#57）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"最高攻击端 140 · 不占Mega位，可直接填满15个非Mega主力槽 · 地面 / 岩石"},
            {"rank":8,"id":534,"name":"修建老匠","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":84.6,"metric":"R5闪光破盾战力 630（全图鉴#58）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"最高攻击端 140 · 不占Mega位，可直接填满15个非Mega主力槽 · 格斗"},
            {"rank":9,"id":68101,"name":"坚盾剑怪 (刀剑形态)","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":84.6,"metric":"R5闪光破盾战力 630（全图鉴#59）","flavor":"涩(特攻)","roles":["双刀输出"],"detail":"最高攻击端 140 · 不占Mega位，可直接填满15个非Mega主力槽 · 钢 / 幽灵"},
            {"rank":10,"id":555,"name":"达摩狒狒","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":84.6,"metric":"R5闪光破盾战力 630（全图鉴#60）","flavor":"辣(物攻)","roles":["神兽"],"detail":"最高攻击端 140 · 不占Mega位，可直接填满15个非Mega主力槽 · 火"},
            {"rank":11,"id":373,"name":"暴飞龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":81.6,"metric":"R5闪光破盾战力 608（全图鉴#64）","flavor":"辣(物攻)","roles":["神兽","糖果"],"detail":"最高攻击端 135 · 不占Mega位，可直接填满15个非Mega主力槽 · 龙 / 飞行"},
            {"rank":12,"id":376,"name":"巨金怪","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":81.6,"metric":"R5闪光破盾战力 608（全图鉴#65）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果"],"detail":"最高攻击端 135 · 不占Mega位，可直接填满15个非Mega主力槽 · 钢 / 超能力"},
            {"rank":13,"id":637,"name":"火神蛾","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":81.6,"metric":"R5闪光破盾战力 608（全图鉴#69）","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"最高攻击端 135 · 不占Mega位，可直接填满15个非Mega主力槽 · 虫 / 火"},
            {"rank":14,"id":474,"name":"多边兽乙型","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":81.6,"metric":"R5闪光破盾战力 608（全图鉴#70）","flavor":"涩(特攻)","roles":["爆发特攻"],"detail":"最高攻击端 135 · 不占Mega位，可直接填满15个非Mega主力槽 · 一般"},
            {"rank":15,"id":526,"name":"庞岩怪","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":81.6,"metric":"R5闪光破盾战力 608（全图鉴#71）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"最高攻击端 135 · 不占Mega位，可直接填满15个非Mega主力槽 · 岩石"},
            {"rank":16,"id":530,"name":"龙头地鼠","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":81.6,"metric":"R5闪光破盾战力 608（全图鉴#72）","flavor":"辣(物攻)","roles":["神兽","联盟","糖果","方块"],"detail":"最高攻击端 135 · 不占Mega位，可直接填满15个非Mega主力槽 · 地面 / 钢"},
            {"rank":17,"id":65,"name":"胡地","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":81.6,"metric":"R5闪光破盾战力 608（全图鉴#73）","flavor":"涩(特攻)","roles":["方块"],"detail":"最高攻击端 135 · 不占Mega位，可直接填满15个非Mega主力槽 · 超能力"},
            {"rank":18,"id":589,"name":"骑士蜗牛","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":81.6,"metric":"R5闪光破盾战力 608（全图鉴#74）","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟"],"detail":"最高攻击端 135 · 不占Mega位，可直接填满15个非Mega主力槽 · 虫 / 钢"}
          ]
        }
      },
      bloc: {
        key: "bloc",
        name: "宝可方块首领 (10 人队 · 16 首领)",
        shortName: "宝可方块",
        desc: "基于 16 位方块首领 150 秒实战模型（固定 1.1s 普攻 / 12s 大招完全不吃速度，每队限 1 Mega），筛出高单发倍率且能扛住群攻的 10 人核心与多批替换位。",
        pools: {
          all: [
            {"rank":1,"id":38601,"name":"代欧奇希斯（攻击形态）","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":98.5,"metric":"入围5/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["破盾","方块"],"detail":"BST 600（HP50/攻180/特攻180/速150） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":2,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":96.9,"metric":"入围4/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":3,"id":72001,"name":"解放胡帕","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":96.8,"metric":"入围5/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","破盾","方块"],"detail":"BST 680（HP80/攻160/特攻170/速80） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":4,"id":647,"name":"凯路迪欧","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":96.5,"metric":"入围6/16位方块首领10人队 · 特攻手","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 580（HP91/攻72/特攻129/速108） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":5,"id":150,"name":"超梦","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":95.7,"metric":"入围5/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["破盾","方块"],"detail":"BST 680（HP106/攻110/特攻154/速130） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":6,"id":717,"name":"伊裴尔塔尔","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.9,"metric":"入围5/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":7,"id":382,"name":"盖欧卡","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.8,"metric":"入围5/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP100/攻100/特攻150/速90） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":8,"id":71502,"name":"超级超梦Y","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":90.6,"metric":"入围4/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"BST 780（HP106/攻150/特攻194/速140） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":9,"id":71501,"name":"超级超梦X","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":83.7,"metric":"入围3/16位方块首领10人队 · 高速物攻","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":10,"id":73831,"name":"原始固拉多","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":83,"metric":"入围4/16位方块首领10人队 · 双刀输出","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":11,"id":484,"name":"帕路奇亚","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.9,"metric":"入围4/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP90/攻120/特攻150/速100） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":12,"id":383,"name":"固拉多","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.7,"metric":"入围4/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽","糖果","破盾","方块"],"detail":"BST 670（HP100/攻150/特攻100/速90） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":13,"id":64501,"name":"土地云（灵兽形态）","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.3,"metric":"入围5/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["洞窟","糖果","方块"],"detail":"BST 600（HP89/攻145/特攻105/速91） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":14,"id":103,"name":"椰蛋树","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":80.6,"metric":"入围5/16位方块首领10人队 · 特攻手","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 530（HP95/攻95/特攻125/速55） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":15,"id":250,"name":"凤王","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":79.7,"metric":"入围4/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":16,"id":214,"name":"赫拉克罗斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":75.7,"metric":"入围4/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","方块"],"detail":"BST 500（HP80/攻125/特攻40/速85） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":17,"id":72141,"name":"超级赫拉克罗斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":74.6,"metric":"入围4/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 600（HP80/攻185/特攻40/速75） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":18,"id":409,"name":"战槌龙","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":72.4,"metric":"入围4/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽","联盟","破盾","方块"],"detail":"BST 495（HP97/攻165/特攻65/速58） · 不吃速度，优先堆满红方块(辣)提升单发爆发"}
          ],
          mega: [
            {"rank":1,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":98.5,"metric":"入围4/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":2,"id":71502,"name":"超级超梦Y","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":91.7,"metric":"入围4/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"BST 780（HP106/攻150/特攻194/速140） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":3,"id":71501,"name":"超级超梦X","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":84.5,"metric":"入围3/16位方块首领10人队 · 高速物攻","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":4,"id":73831,"name":"原始固拉多","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":83.7,"metric":"入围4/16位方块首领10人队 · 双刀输出","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":5,"id":72141,"name":"超级赫拉克罗斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":75,"metric":"入围4/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 600（HP80/攻185/特攻40/速75） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":6,"id":71811,"name":"超级电龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":59,"metric":"入围2/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 610（HP90/攻95/特攻165/速45） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":7,"id":73231,"name":"超级喷火驼","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"score":58.1,"metric":"入围3/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","方块"],"detail":"BST 560（HP70/攻120/特攻145/速20） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":8,"id":71421,"name":"超级化石翼龙","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":50.2,"metric":"入围1/16位方块首领10人队 · 高速物攻","flavor":"辣(物攻)","roles":["神兽"],"detail":"BST 615（HP80/攻135/特攻70/速150） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":9,"id":70651,"name":"超级胡地","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":47.6,"metric":"入围1/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["破盾"],"detail":"BST 600（HP55/攻50/特攻175/速150） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":10,"id":72541,"name":"超级蜥蜴王","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":47.1,"metric":"入围2/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["神兽","方块"],"detail":"BST 630（HP70/攻110/特攻145/速145） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":11,"id":71271,"name":"超级凯罗斯","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":46.7,"metric":"入围1/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽"],"detail":"BST 600（HP65/攻155/特攻65/速105） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":12,"id":74451,"name":"超级烈咬陆鲨","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":45.3,"metric":"入围1/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP108/攻170/特攻120/速92） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":13,"id":72571,"name":"超级火焰鸡","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":45.2,"metric":"入围0/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽","破盾"],"detail":"BST 630（HP80/攻160/特攻130/速100） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":14,"id":73841,"name":"超级烈空坐","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":43.7,"metric":"入围0/16位方块首领10人队 · 双刀输出","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾"],"detail":"BST 780（HP105/攻180/特攻180/速115） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":15,"id":74751,"name":"超级艾路雷朵","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":43.7,"metric":"入围0/16位方块首领10人队 · 高速物攻","flavor":"辣(物攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 618（HP68/攻165/特攻65/速110） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":16,"id":73811,"name":"超级拉帝欧斯","batch":3,"tierLabel":"第3批·补强","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":42.8,"metric":"入围0/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾"],"detail":"BST 700（HP80/攻130/特攻160/速110） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":17,"id":70062,"name":"超级喷火龙Y","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":41.1,"metric":"入围0/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","破盾"],"detail":"BST 634（HP78/攻104/特攻159/速100） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":18,"id":72821,"name":"超级沙奈朵","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"score":40.2,"metric":"入围0/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","破盾"],"detail":"BST 618（HP68/攻85/特攻165/速100） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"}
          ],
          legend: [
            {"rank":1,"id":38601,"name":"代欧奇希斯（攻击形态）","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":98.5,"metric":"入围5/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["破盾","方块"],"detail":"BST 600（HP50/攻180/特攻180/速150） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":2,"id":73821,"name":"原始盖欧卡","batch":1,"tierLabel":"第1批·核心","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":96.9,"metric":"入围4/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻150/特攻180/速90） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":3,"id":72001,"name":"解放胡帕","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":96.8,"metric":"入围5/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","破盾","方块"],"detail":"BST 680（HP80/攻160/特攻170/速80） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":4,"id":647,"name":"凯路迪欧","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":96.5,"metric":"入围6/16位方块首领10人队 · 特攻手","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","方块"],"detail":"BST 580（HP91/攻72/特攻129/速108） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":5,"id":150,"name":"超梦","batch":1,"tierLabel":"第1批·核心","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":95.7,"metric":"入围5/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["破盾","方块"],"detail":"BST 680（HP106/攻110/特攻154/速130） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":6,"id":717,"name":"伊裴尔塔尔","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.9,"metric":"入围5/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP126/攻131/特攻131/速99） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":7,"id":382,"name":"盖欧卡","batch":2,"tierLabel":"第2批·扩充","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":92.8,"metric":"入围5/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 670（HP100/攻100/特攻150/速90） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":8,"id":71502,"name":"超级超梦Y","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":90.6,"metric":"入围4/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","破盾","方块"],"detail":"BST 780（HP106/攻150/特攻194/速140） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":9,"id":71501,"name":"超级超梦X","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":83.7,"metric":"入围3/16位方块首领10人队 · 高速物攻","flavor":"辣(物攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 780（HP106/攻190/特攻154/速130） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":10,"id":73831,"name":"原始固拉多","batch":2,"tierLabel":"第2批·扩充","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"score":83,"metric":"入围4/16位方块首领10人队 · 双刀输出","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 770（HP100/攻180/特攻150/速90） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":11,"id":484,"name":"帕路奇亚","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.9,"metric":"入围4/16位方块首领10人队 · 爆发特攻","flavor":"涩(特攻)","roles":["神兽","洞窟","糖果","破盾","方块"],"detail":"BST 680（HP90/攻120/特攻150/速100） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":12,"id":383,"name":"固拉多","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.7,"metric":"入围4/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽","糖果","破盾","方块"],"detail":"BST 670（HP100/攻150/特攻100/速90） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":13,"id":64501,"name":"土地云（灵兽形态）","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":81.3,"metric":"入围5/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["洞窟","糖果","方块"],"detail":"BST 600（HP89/攻145/特攻105/速91） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":14,"id":250,"name":"凤王","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":79.7,"metric":"入围4/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 680（HP106/攻130/特攻110/速90） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":15,"id":64601,"name":"暗黑酋雷姆","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":68.7,"metric":"入围4/16位方块首领10人队 · 重装物攻","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","破盾"],"detail":"BST 700（HP125/攻170/特攻120/速95） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":16,"id":639,"name":"代拉基翁","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":67.3,"metric":"入围3/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","方块"],"detail":"BST 580（HP91/攻129/特攻72/速108） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":17,"id":381,"name":"拉帝欧斯","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":66.7,"metric":"入围4/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["方块"],"detail":"BST 600（HP80/攻90/特攻130/速110） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":18,"id":721,"name":"波尔凯尼恩","batch":3,"tierLabel":"第3批·补强","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"score":65.1,"metric":"入围4/16位方块首领10人队 · 特攻手","flavor":"涩(特攻)","roles":["糖果","方块"],"detail":"BST 600（HP80/攻110/特攻130/速70） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"}
          ],
          nonLegend: [
            {"rank":1,"id":103,"name":"椰蛋树","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":88,"metric":"入围5/16位方块首领10人队 · 特攻手","flavor":"涩(特攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 530（HP95/攻95/特攻125/速55） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":2,"id":214,"name":"赫拉克罗斯","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":80.7,"metric":"入围4/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","方块"],"detail":"BST 500（HP80/攻125/特攻40/速85） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":3,"id":409,"name":"战槌龙","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":79.6,"metric":"入围4/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽","联盟","破盾","方块"],"detail":"BST 495（HP97/攻165/特攻65/速58） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":4,"id":464,"name":"超甲狂犀","batch":1,"tierLabel":"第1批·核心","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":76.5,"metric":"入围5/16位方块首领10人队 · 重装物攻","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","方块"],"detail":"BST 535（HP115/攻140/特攻55/速40） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":5,"id":65,"name":"胡地","batch":1,"tierLabel":"第1批·核心","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":70.7,"metric":"入围4/16位方块首领10人队 · 高速特攻","flavor":"涩(特攻)","roles":["方块"],"detail":"BST 500（HP55/攻50/特攻135/速120） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":6,"id":620,"name":"师父鼬","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":67.5,"metric":"入围3/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["方块"],"detail":"BST 510（HP65/攻125/特攻95/速105） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":7,"id":534,"name":"修建老匠","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":67.2,"metric":"入围3/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 505（HP105/攻140/特攻55/速45） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":8,"id":530,"name":"龙头地鼠","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":67.1,"metric":"入围4/16位方块首领10人队 · 爆发物攻","flavor":"辣(物攻)","roles":["神兽","联盟","糖果","方块"],"detail":"BST 508（HP110/攻135/特攻50/速88） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":9,"id":106,"name":"飞腿郎","batch":2,"tierLabel":"第2批·扩充","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":66.1,"metric":"入围3/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","方块"],"detail":"BST 455（HP50/攻120/特攻35/速87） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":10,"id":68,"name":"怪力","batch":2,"tierLabel":"第2批·扩充","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":65.8,"metric":"入围3/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","方块"],"detail":"BST 505（HP90/攻130/特攻65/速55） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":11,"id":286,"name":"斗笠菇","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":65.5,"metric":"入围3/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","方块"],"detail":"BST 460（HP60/攻130/特攻60/速70） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":12,"id":430,"name":"乌鸦头头","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":64.4,"metric":"入围4/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["方块"],"detail":"BST 505（HP100/攻125/特攻105/速71） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":13,"id":521,"name":"高傲雉鸡","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":63,"metric":"入围3/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["方块"],"detail":"BST 488（HP80/攻115/特攻65/速93） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":14,"id":623,"name":"泥偶巨人","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":62.8,"metric":"入围3/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","洞窟","方块"],"detail":"BST 483（HP89/攻124/特攻55/速55） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":15,"id":407,"name":"罗丝雷朵","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":61,"metric":"入围3/16位方块首领10人队 · 特攻手","flavor":"涩(特攻)","roles":["神兽","方块"],"detail":"BST 515（HP60/攻70/特攻125/速90） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":16,"id":475,"name":"艾路雷朵","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":60.9,"metric":"入围3/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","方块"],"detail":"BST 518（HP68/攻125/特攻65/速80） · 不吃速度，优先堆满红方块(辣)提升单发爆发"},
            {"rank":17,"id":332,"name":"梦歌仙人掌","batch":3,"tierLabel":"第3批·补强","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"score":59.8,"metric":"入围3/16位方块首领10人队 · 特攻手","flavor":"涩(特攻)","roles":["方块"],"detail":"BST 475（HP70/攻115/特攻115/速55） · 不吃速度，优先堆满蓝方块(涩)提升单发爆发"},
            {"rank":18,"id":500,"name":"炎武王","batch":3,"tierLabel":"第3批·补强","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"score":58.1,"metric":"入围3/16位方块首领10人队 · 物攻手","flavor":"辣(物攻)","roles":["神兽","洞窟","联盟","糖果","方块"],"detail":"BST 528（HP110/攻123/特攻100/速65） · 不吃速度，优先堆满红方块(辣)提升单发爆发"}
          ]
        }
      }
    }
  },
  tastePriorityV2: {
    version: "v0.6.292",
    summary: "基于 v0.6.292 全部 5 项吃口味玩法（神兽/精英、地下洞窟多队、联盟精英、方块首领、糖果工厂；已剔除不吃口味的阿尔宙斯破盾）实机演算，按「传说 28 只 / Mega 28 只 / 非传说 30 只」拆分为 3 批推进。",
    stepsNote: "用彩虹方块洗出「喜欢主攻 +10% / 嫌弃废攻 -20%」即得起步收益，再喂单色方块补满 25 颗（+20%）；红（辣·物攻）与蓝（涩·特攻）互不抢库存，优先按第 1 批 S+ → 第 2 批 S → 第 3 批 A 分批喂满整个 Box（双刀手尽量避开嫌弃物攻或特攻）。",
    legend: [
      {"rank":1,"batch":1,"tier":"S+","score":98.8,"id":483,"name":"帝牙卢卡","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":16,"caveCnt":4,"leagueCnt":4,"candyCnt":12,"blocCnt":1,"scenes":["神兽/精英 16 场","地下洞窟 4/6 主题(F369)","联盟精英 4/6 区","方块首领 1/16 场","糖果工厂 12/18 系"]},
      {"rank":2,"batch":1,"tier":"S+","score":97.2,"id":250,"name":"凤王","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"辣（物攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":33,"caveCnt":3,"leagueCnt":1,"candyCnt":9,"blocCnt":4,"scenes":["神兽/精英 33 场","地下洞窟 3/6 主题(F370)","联盟精英 1/6 区","方块首领 4/16 场","糖果工厂 9/18 系"]},
      {"rank":3,"batch":1,"tier":"S+","score":90.6,"id":643,"name":"莱希拉姆","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":15,"caveCnt":4,"leagueCnt":0,"candyCnt":8,"blocCnt":2,"scenes":["神兽/精英 15 场","地下洞窟 4/6 主题(F363)","方块首领 2/16 场","糖果工厂 8/18 系"]},
      {"rank":4,"batch":1,"tier":"S+","score":89.6,"id":64602,"name":"焰白酋雷姆","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"重装特攻","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":29,"caveCnt":3,"leagueCnt":2,"candyCnt":8,"blocCnt":2,"scenes":["神兽/精英 29 场","地下洞窟 3/6 主题(F372)","联盟精英 2/6 区","方块首领 2/16 场","糖果工厂 8/18 系"]},
      {"rank":5,"batch":1,"tier":"S+","score":85.5,"id":717,"name":"伊裴尔塔尔","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"辣（物攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":11,"caveCnt":2,"leagueCnt":2,"candyCnt":8,"blocCnt":5,"scenes":["神兽/精英 11 场","地下洞窟 2/6 主题(F350)","联盟精英 2/6 区","方块首领 5/16 场","糖果工厂 8/18 系"]},
      {"rank":6,"batch":1,"tier":"S+","score":84.7,"id":382,"name":"盖欧卡","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":7,"caveCnt":4,"leagueCnt":2,"candyCnt":10,"blocCnt":5,"scenes":["神兽/精英 7 场","地下洞窟 4/6 主题(F371)","联盟精英 2/6 区","方块首领 5/16 场","糖果工厂 10/18 系"]},
      {"rank":7,"batch":1,"tier":"S+","score":82.8,"id":64601,"name":"暗黑酋雷姆","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"重装物攻","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":26,"caveCnt":1,"leagueCnt":1,"candyCnt":10,"blocCnt":4,"scenes":["神兽/精英 26 场","地下洞窟 1/6 主题(F334)","联盟精英 1/6 区","方块首领 4/16 场","糖果工厂 10/18 系"]},
      {"rank":8,"batch":1,"tier":"S+","score":77.2,"id":644,"name":"捷克罗姆","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":13,"caveCnt":2,"leagueCnt":0,"candyCnt":5,"blocCnt":2,"scenes":["神兽/精英 13 场","地下洞窟 2/6 主题(F363)","方块首领 2/16 场","糖果工厂 5/18 系"]},
      {"rank":9,"batch":2,"tier":"S","score":71,"id":485,"name":"席多蓝恩","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":9,"caveCnt":3,"leagueCnt":0,"candyCnt":5,"blocCnt":3,"scenes":["神兽/精英 9 场","地下洞窟 3/6 主题(F363)","方块首领 3/16 场","糖果工厂 5/18 系"]},
      {"rank":10,"batch":2,"tier":"S","score":66.1,"id":484,"name":"帕路奇亚","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":5,"caveCnt":2,"leagueCnt":0,"candyCnt":8,"blocCnt":4,"scenes":["神兽/精英 5 场","地下洞窟 2/6 主题(F357)","方块首领 4/16 场","糖果工厂 8/18 系"]},
      {"rank":11,"batch":2,"tier":"S","score":61.6,"id":383,"name":"固拉多","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":5,"caveCnt":0,"leagueCnt":0,"candyCnt":5,"blocCnt":4,"scenes":["神兽/精英 5 场","方块首领 4/16 场","糖果工厂 5/18 系"]},
      {"rank":12,"batch":2,"tier":"S","score":57.4,"id":647,"name":"凯路迪欧","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":9,"caveCnt":1,"leagueCnt":0,"candyCnt":3,"blocCnt":6,"scenes":["神兽/精英 9 场","地下洞窟 1/6 主题(F331)","方块首领 6/16 场","糖果工厂 3/18 系"]},
      {"rank":13,"batch":2,"tier":"S","score":55.7,"id":244,"name":"炎帝","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"辣（物攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":13,"caveCnt":0,"leagueCnt":0,"candyCnt":3,"blocCnt":1,"scenes":["神兽/精英 13 场","方块首领 1/16 场","糖果工厂 3/18 系"]},
      {"rank":14,"batch":2,"tier":"S","score":49.6,"id":72001,"name":"解放胡帕","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":5,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"blocCnt":5,"scenes":["神兽/精英 5 场","方块首领 5/16 场","糖果工厂 1/18 系"]},
      {"rank":15,"batch":2,"tier":"S","score":49.3,"id":486,"name":"雷吉奇卡斯","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"重装物攻","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":8,"blocCnt":1,"scenes":["神兽/精英 2 场","方块首领 1/16 场","糖果工厂 8/18 系"]},
      {"rank":16,"batch":2,"tier":"S","score":48.7,"id":384,"name":"烈空坐","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"酸（物防 -20%）","role":"双刀输出","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":4,"blocCnt":1,"scenes":["神兽/精英 2 场","方块首领 1/16 场","糖果工厂 4/18 系"]},
      {"rank":17,"batch":2,"tier":"S","score":48.7,"id":64501,"name":"土地云（灵兽形态）","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":3,"blocCnt":5,"scenes":["神兽/精英 1 场","地下洞窟 1/6 主题(F308)","方块首领 5/16 场","糖果工厂 3/18 系"]},
      {"rank":18,"batch":2,"tier":"S","score":48.7,"id":639,"name":"代拉基翁","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"辣（物攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"blocCnt":3,"scenes":["神兽/精英 6 场","方块首领 3/16 场","糖果工厂 1/18 系"]},
      {"rank":19,"batch":3,"tier":"A","score":48.1,"id":249,"name":"洛奇亚","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"酸（物防 -20%）","role":"双刀输出","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":2,"caveCnt":1,"leagueCnt":0,"candyCnt":4,"blocCnt":0,"scenes":["神兽/精英 2 场","地下洞窟 1/6 主题(F345)","糖果工厂 4/18 系"]},
      {"rank":20,"batch":3,"tier":"A","score":48,"id":494,"name":"比克提尼","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"辣（物攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":4,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"blocCnt":1,"scenes":["神兽/精英 4 场","地下洞窟 1/6 主题(F350)","方块首领 1/16 场","糖果工厂 2/18 系"]},
      {"rank":21,"batch":3,"tier":"A","score":47.5,"id":385,"name":"基拉祈","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":3,"blocCnt":0,"scenes":["神兽/精英 7 场","糖果工厂 3/18 系"]},
      {"rank":22,"batch":3,"tier":"A","score":47.1,"id":716,"name":"哲尔尼亚斯","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"酸（物防 -20%）","role":"双刀输出","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":3,"caveCnt":0,"leagueCnt":1,"candyCnt":3,"blocCnt":0,"scenes":["神兽/精英 3 场","联盟精英 1/6 区","糖果工厂 3/18 系"]},
      {"rank":23,"batch":3,"tier":"A","score":45.4,"id":48701,"name":"骑拉帝纳（起源形态）","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"酸（物防 -20%）","role":"双刀输出","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"blocCnt":2,"scenes":["神兽/精英 1 场","地下洞窟 1/6 主题(F346)","方块首领 2/16 场","糖果工厂 2/18 系"]},
      {"rank":24,"batch":3,"tier":"A","score":44.3,"id":150,"name":"超梦","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"辣（物攻 -20%）","role":"高速特攻","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":0,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"blocCnt":5,"scenes":["方块首领 5/16 场","糖果工厂 1/18 系"]},
      {"rank":25,"batch":3,"tier":"A","score":44.1,"id":721,"name":"波尔凯尼恩","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"blocCnt":4,"scenes":["神兽/精英 2 场","方块首领 4/16 场","糖果工厂 2/18 系"]},
      {"rank":26,"batch":3,"tier":"A","score":43.2,"id":145,"name":"闪电鸟","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":4,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"blocCnt":2,"scenes":["神兽/精英 4 场","方块首领 2/16 场","糖果工厂 2/18 系"]},
      {"rank":27,"batch":3,"tier":"A","score":41,"id":146,"name":"火焰鸟","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":2,"caveCnt":0,"leagueCnt":0,"candyCnt":4,"blocCnt":1,"scenes":["神兽/精英 2 场","方块首领 1/16 场","糖果工厂 4/18 系"]},
      {"rank":28,"batch":3,"tier":"A","score":38.9,"id":646,"name":"酋雷姆","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"酸（物防 -20%）","role":"双刀输出","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":6,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"blocCnt":0,"scenes":["神兽/精英 6 场"]}
    ],
    mega: [
      {"rank":1,"batch":1,"tier":"S+","score":98.8,"id":73821,"name":"原始盖欧卡","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":13,"caveCnt":5,"leagueCnt":4,"candyCnt":9,"blocCnt":4,"scenes":["神兽/精英 13 场","地下洞窟 5/6 主题(F371)","联盟精英 4/6 区","方块首领 4/16 场","糖果工厂 9/18 系"]},
      {"rank":2,"batch":1,"tier":"S+","score":92.2,"id":73831,"name":"原始固拉多","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"苦（特防 -20%）","role":"双刀输出","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":16,"caveCnt":6,"leagueCnt":1,"candyCnt":10,"blocCnt":4,"scenes":["神兽/精英 16 场","地下洞窟 6/6 主题(F371)","联盟精英 1/6 区","方块首领 4/16 场","糖果工厂 10/18 系"]},
      {"rank":3,"batch":1,"tier":"S+","score":86,"id":71501,"name":"超级超梦X","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"main":"辣（物攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"涩（特攻 -20%）","role":"高速物攻","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":14,"caveCnt":5,"leagueCnt":0,"candyCnt":8,"blocCnt":3,"scenes":["神兽/精英 14 场","地下洞窟 5/6 主题(F365)","方块首领 3/16 场","糖果工厂 8/18 系"]},
      {"rank":4,"batch":1,"tier":"S+","score":76.5,"id":73841,"name":"超级烈空坐","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"main":"涩（特攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"酸（物防 -20%）","role":"双刀输出","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":10,"caveCnt":5,"leagueCnt":0,"candyCnt":5,"blocCnt":0,"scenes":["神兽/精英 10 场","地下洞窟 5/6 主题(F365)","糖果工厂 5/18 系"]},
      {"rank":5,"batch":1,"tier":"S+","score":74.4,"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"双防铁壁","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":29,"caveCnt":2,"leagueCnt":2,"candyCnt":3,"blocCnt":0,"scenes":["神兽/精英 29 场","地下洞窟 2/6 主题(F363)","联盟精英 2/6 区","糖果工厂 3/18 系"]},
      {"rank":6,"batch":1,"tier":"S+","score":70.4,"id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":20,"caveCnt":2,"leagueCnt":1,"candyCnt":2,"blocCnt":4,"scenes":["神兽/精英 20 场","地下洞窟 2/6 主题(F364)","联盟精英 1/6 区","方块首领 4/16 场","糖果工厂 2/18 系"]},
      {"rank":7,"batch":1,"tier":"S+","score":70,"id":74451,"name":"超级烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":12,"caveCnt":3,"leagueCnt":1,"candyCnt":7,"blocCnt":1,"scenes":["神兽/精英 12 场","地下洞窟 3/6 主题(F366)","联盟精英 1/6 区","方块首领 1/16 场","糖果工厂 7/18 系"]},
      {"rank":8,"batch":1,"tier":"S+","score":67.3,"id":71811,"name":"超级电龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":11,"caveCnt":3,"leagueCnt":1,"candyCnt":3,"blocCnt":2,"scenes":["神兽/精英 11 场","地下洞窟 3/6 主题(F370)","联盟精英 1/6 区","方块首领 2/16 场","糖果工厂 3/18 系"]},
      {"rank":9,"batch":2,"tier":"S","score":62.6,"id":71301,"name":"超级暴鲤龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":10,"caveCnt":2,"leagueCnt":3,"candyCnt":3,"blocCnt":0,"scenes":["神兽/精英 10 场","地下洞窟 2/6 主题(F358)","联盟精英 3/6 区","糖果工厂 3/18 系"]},
      {"rank":10,"batch":2,"tier":"S","score":56.7,"id":77191,"name":"超级蒂安希","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"main":"涩（特攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"辣（物攻 -20%）","role":"高速特攻","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":8,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"blocCnt":0,"scenes":["神兽/精英 8 场","地下洞窟 1/6 主题(F372)","糖果工厂 1/18 系"]},
      {"rank":11,"batch":2,"tier":"S","score":56.1,"id":73761,"name":"超级巨金怪","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"苦（特防 -20%）","role":"双刀输出","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":6,"caveCnt":1,"leagueCnt":3,"candyCnt":3,"blocCnt":0,"scenes":["神兽/精英 6 场","地下洞窟 1/6 主题(F351)","联盟精英 3/6 区","糖果工厂 3/18 系"]},
      {"rank":12,"batch":2,"tier":"S","score":52.9,"id":71502,"name":"超级超梦Y","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"main":"涩（特攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"辣（物攻 -20%）","role":"高速特攻","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":4,"caveCnt":2,"leagueCnt":0,"candyCnt":0,"blocCnt":4,"scenes":["神兽/精英 4 场","地下洞窟 2/6 主题(F353)","方块首领 4/16 场"]},
      {"rank":13,"batch":2,"tier":"S","score":51.5,"id":70062,"name":"超级喷火龙Y","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":6,"caveCnt":1,"leagueCnt":1,"candyCnt":1,"blocCnt":0,"scenes":["神兽/精英 6 场","地下洞窟 1/6 主题(F343)","联盟精英 1/6 区","糖果工厂 1/18 系"]},
      {"rank":14,"batch":2,"tier":"S","score":50.8,"id":72081,"name":"超级大钢蛇","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":5,"caveCnt":3,"leagueCnt":0,"candyCnt":0,"blocCnt":0,"scenes":["神兽/精英 5 场","地下洞窟 3/6 主题(F363)"]},
      {"rank":15,"batch":2,"tier":"S","score":50.7,"id":72121,"name":"超级巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":9,"caveCnt":1,"leagueCnt":0,"candyCnt":2,"blocCnt":0,"scenes":["神兽/精英 9 场","地下洞窟 1/6 主题(F343)","糖果工厂 2/18 系"]},
      {"rank":16,"batch":2,"tier":"S","score":49.6,"id":73231,"name":"超级喷火驼","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":7,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"blocCnt":3,"scenes":["神兽/精英 7 场","地下洞窟 1/6 主题(F343)","方块首领 3/16 场"]},
      {"rank":17,"batch":2,"tier":"S","score":48.7,"id":74601,"name":"超级暴雪王","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"甜（速度 -20%）","role":"双刀输出","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":15,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"blocCnt":0,"scenes":["神兽/精英 15 场","地下洞窟 1/6 主题(F343)"]},
      {"rank":18,"batch":2,"tier":"S","score":48.4,"id":72601,"name":"超级巨沼怪","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":4,"caveCnt":2,"leagueCnt":0,"candyCnt":4,"blocCnt":0,"scenes":["神兽/精英 4 场","地下洞窟 2/6 主题(F365)","糖果工厂 4/18 系"]},
      {"rank":19,"batch":3,"tier":"A","score":46.6,"id":72571,"name":"超级火焰鸡","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"blocCnt":0,"scenes":["神兽/精英 7 场","糖果工厂 1/18 系"]},
      {"rank":20,"batch":3,"tier":"A","score":45.5,"id":73061,"name":"超级波士可多拉","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":1,"blocCnt":0,"scenes":["神兽/精英 3 场","地下洞窟 1/6 主题(F372)","糖果工厂 1/18 系"]},
      {"rank":21,"batch":3,"tier":"A","score":44.7,"id":70801,"name":"超级呆壳兽","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":1,"caveCnt":2,"leagueCnt":0,"candyCnt":0,"blocCnt":0,"scenes":["神兽/精英 1 场","地下洞窟 2/6 主题(F366)"]},
      {"rank":22,"batch":3,"tier":"A","score":43.5,"id":73731,"name":"超级暴飞龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"高速物攻","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":3,"caveCnt":3,"leagueCnt":0,"candyCnt":3,"blocCnt":0,"scenes":["神兽/精英 3 场","地下洞窟 3/6 主题(F353)","糖果工厂 3/18 系"]},
      {"rank":23,"batch":3,"tier":"A","score":43,"id":71421,"name":"超级化石翼龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"涩（特攻 -20%）","role":"高速物攻","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":4,"caveCnt":0,"leagueCnt":0,"candyCnt":1,"blocCnt":1,"scenes":["神兽/精英 4 场","方块首领 1/16 场","糖果工厂 1/18 系"]},
      {"rank":24,"batch":3,"tier":"A","score":41.8,"id":70031,"name":"超级妙蛙花","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"双防铁壁","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":7,"caveCnt":0,"leagueCnt":0,"candyCnt":2,"blocCnt":0,"scenes":["神兽/精英 7 场","糖果工厂 2/18 系"]},
      {"rank":25,"batch":3,"tier":"A","score":41.6,"id":73801,"name":"超级拉帝亚斯","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"双防铁壁","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":1,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"blocCnt":0,"scenes":["神兽/精英 1 场","地下洞窟 1/6 主题(F340)"]},
      {"rank":26,"batch":3,"tier":"A","score":40.8,"id":74751,"name":"超级艾路雷朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"涩（特攻 -20%）","role":"高速物攻","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":6,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"blocCnt":0,"scenes":["神兽/精英 6 场","地下洞窟 1/6 主题(F352)"]},
      {"rank":27,"batch":3,"tier":"A","score":40,"id":73811,"name":"超级拉帝欧斯","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"高速特攻","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":3,"caveCnt":1,"leagueCnt":0,"candyCnt":0,"blocCnt":0,"scenes":["神兽/精英 3 场","地下洞窟 1/6 主题(F348)"]},
      {"rank":28,"batch":3,"tier":"A","score":38.8,"id":74481,"name":"超级路卡利欧","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"main":"辣（物攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"苦（特防 -20%）","role":"双刀输出","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":8,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"blocCnt":0,"scenes":["神兽/精英 8 场","联盟精英 1/6 区"]}
    ],
    nonLegend: [
      {"rank":1,"batch":1,"tier":"S+","score":98.8,"id":55501,"name":"达摩狒狒 (达摩模式)","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":16,"caveCnt":4,"leagueCnt":4,"candyCnt":7,"blocCnt":2,"scenes":["神兽/精英 16 场","地下洞窟 4/6 主题(F364)","联盟精英 4/6 区","方块首领 2/16 场","糖果工厂 7/18 系"]},
      {"rank":2,"batch":1,"tier":"S+","score":81.9,"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":14,"caveCnt":4,"leagueCnt":2,"candyCnt":7,"blocCnt":2,"scenes":["神兽/精英 14 场","地下洞窟 4/6 主题(F330)","联盟精英 2/6 区","方块首领 2/16 场","糖果工厂 7/18 系"]},
      {"rank":3,"batch":1,"tier":"S+","score":80.5,"id":462,"name":"自爆磁怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":14,"caveCnt":2,"leagueCnt":5,"candyCnt":4,"blocCnt":2,"scenes":["神兽/精英 14 场","地下洞窟 2/6 主题(F356)","联盟精英 5/6 区","方块首领 2/16 场","糖果工厂 4/18 系"]},
      {"rank":4,"batch":1,"tier":"S+","score":76.7,"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":32,"caveCnt":1,"leagueCnt":4,"candyCnt":2,"blocCnt":2,"scenes":["神兽/精英 32 场","地下洞窟 1/6 主题(F320)","联盟精英 4/6 区","方块首领 2/16 场","糖果工厂 2/18 系"]},
      {"rank":5,"batch":1,"tier":"S+","score":75.5,"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"重装物攻","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":16,"caveCnt":2,"leagueCnt":2,"candyCnt":1,"blocCnt":5,"scenes":["神兽/精英 16 场","地下洞窟 2/6 主题(F316)","联盟精英 2/6 区","方块首领 5/16 场","糖果工厂 1/18 系"]},
      {"rank":6,"batch":1,"tier":"S+","score":75.5,"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":24,"caveCnt":2,"leagueCnt":4,"candyCnt":1,"blocCnt":1,"scenes":["神兽/精英 24 场","地下洞窟 2/6 主题(F330)","联盟精英 4/6 区","方块首领 1/16 场","糖果工厂 1/18 系"]},
      {"rank":7,"batch":1,"tier":"S+","score":71.2,"id":376,"name":"巨金怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":7,"caveCnt":3,"leagueCnt":5,"candyCnt":5,"blocCnt":0,"scenes":["神兽/精英 7 场","地下洞窟 3/6 主题(F332)","联盟精英 5/6 区","糖果工厂 5/18 系"]},
      {"rank":8,"batch":1,"tier":"S+","score":70.6,"id":289,"name":"请假王","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"涩（特攻 -20%）","role":"重装物攻","target":"直接喂满 25 颗红方块(辣)（+20%）","bossCnt":0,"caveCnt":5,"leagueCnt":6,"candyCnt":8,"blocCnt":0,"scenes":["地下洞窟 5/6 主题(F328)","联盟精英 6/6 区","糖果工厂 8/18 系"]},
      {"rank":9,"batch":1,"tier":"S+","score":69.7,"id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"涩（特攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":17,"caveCnt":2,"leagueCnt":1,"candyCnt":1,"blocCnt":2,"scenes":["神兽/精英 17 场","地下洞窟 2/6 主题(F322)","联盟精英 1/6 区","方块首领 2/16 场","糖果工厂 1/18 系"]},
      {"rank":10,"batch":1,"tier":"S+","score":66.2,"id":609,"name":"水晶灯火灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"爆发特攻","target":"直接喂满 25 颗蓝方块(涩)（+20%）","bossCnt":14,"caveCnt":2,"leagueCnt":0,"candyCnt":1,"blocCnt":2,"scenes":["神兽/精英 14 场","地下洞窟 2/6 主题(F322)","方块首领 2/16 场","糖果工厂 1/18 系"]},
      {"rank":11,"batch":2,"tier":"S","score":65.2,"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":21,"caveCnt":0,"leagueCnt":1,"candyCnt":0,"blocCnt":4,"scenes":["神兽/精英 21 场","联盟精英 1/6 区","方块首领 4/16 场"]},
      {"rank":12,"batch":2,"tier":"S","score":64.6,"id":103,"name":"椰蛋树","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":8,"caveCnt":1,"leagueCnt":2,"candyCnt":2,"blocCnt":5,"scenes":["神兽/精英 8 场","地下洞窟 1/6 主题(F277)","联盟精英 2/6 区","方块首领 5/16 场","糖果工厂 2/18 系"]},
      {"rank":13,"batch":2,"tier":"S","score":64.6,"id":675,"name":"霸道熊猫","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":15,"caveCnt":1,"leagueCnt":2,"candyCnt":1,"blocCnt":4,"scenes":["神兽/精英 15 场","地下洞窟 1/6 主题(F322)","联盟精英 2/6 区","方块首领 4/16 场","糖果工厂 1/18 系"]},
      {"rank":14,"batch":2,"tier":"S","score":64.4,"id":149,"name":"快龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":8,"caveCnt":4,"leagueCnt":2,"candyCnt":4,"blocCnt":1,"scenes":["神兽/精英 8 场","地下洞窟 4/6 主题(F330)","联盟精英 2/6 区","方块首领 1/16 场","糖果工厂 4/18 系"]},
      {"rank":15,"batch":2,"tier":"S","score":62.5,"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":13,"caveCnt":2,"leagueCnt":1,"candyCnt":1,"blocCnt":1,"scenes":["神兽/精英 13 场","地下洞窟 2/6 主题(F298)","联盟精英 1/6 区","方块首领 1/16 场","糖果工厂 1/18 系"]},
      {"rank":16,"batch":2,"tier":"S","score":62.5,"id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":13,"caveCnt":1,"leagueCnt":1,"candyCnt":3,"blocCnt":3,"scenes":["神兽/精英 13 场","地下洞窟 1/6 主题(F283)","联盟精英 1/6 区","方块首领 3/16 场","糖果工厂 3/18 系"]},
      {"rank":17,"batch":2,"tier":"S","score":57.2,"id":635,"name":"三首恶龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":14,"caveCnt":1,"leagueCnt":4,"candyCnt":2,"blocCnt":0,"scenes":["神兽/精英 14 场","地下洞窟 1/6 主题(F254)","联盟精英 4/6 区","糖果工厂 2/18 系"]},
      {"rank":18,"batch":2,"tier":"S","score":56.4,"id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"辣（物攻 -20%）","role":"特攻手","target":"洗出喜欢主攻后喂至 16~25 颗蓝方块(涩)","bossCnt":14,"caveCnt":1,"leagueCnt":2,"candyCnt":1,"blocCnt":1,"scenes":["神兽/精英 14 场","地下洞窟 1/6 主题(F326)","联盟精英 2/6 区","方块首领 1/16 场","糖果工厂 1/18 系"]},
      {"rank":19,"batch":2,"tier":"S","score":55.9,"id":526,"name":"庞岩怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":14,"caveCnt":1,"leagueCnt":2,"candyCnt":0,"blocCnt":1,"scenes":["神兽/精英 14 场","地下洞窟 1/6 主题(F326)","联盟精英 2/6 区","方块首领 1/16 场"]},
      {"rank":20,"batch":2,"tier":"S","score":55.5,"id":500,"name":"炎武王","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"洗出喜欢主攻后喂至 16~25 颗红方块(辣)","bossCnt":7,"caveCnt":1,"leagueCnt":1,"candyCnt":3,"blocCnt":3,"scenes":["神兽/精英 7 场","地下洞窟 1/6 主题(F301)","联盟精英 1/6 区","方块首领 3/16 场","糖果工厂 3/18 系"]},
      {"rank":21,"batch":3,"tier":"A","score":55.4,"id":530,"name":"龙头地鼠","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":7,"caveCnt":0,"leagueCnt":2,"candyCnt":2,"blocCnt":4,"scenes":["神兽/精英 7 场","联盟精英 2/6 区","方块首领 4/16 场","糖果工厂 2/18 系"]},
      {"rank":22,"batch":3,"tier":"A","score":53.7,"id":623,"name":"泥偶巨人","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":10,"caveCnt":2,"leagueCnt":0,"candyCnt":1,"blocCnt":3,"scenes":["神兽/精英 10 场","地下洞窟 2/6 主题(F304)","方块首领 3/16 场","糖果工厂 1/18 系"]},
      {"rank":23,"batch":3,"tier":"A","score":53.4,"id":214,"name":"赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":11,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"blocCnt":4,"scenes":["神兽/精英 11 场","方块首领 4/16 场"]},
      {"rank":24,"batch":3,"tier":"A","score":52.3,"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":12,"caveCnt":1,"leagueCnt":1,"candyCnt":3,"blocCnt":0,"scenes":["神兽/精英 12 场","地下洞窟 1/6 主题(F285)","联盟精英 1/6 区","糖果工厂 3/18 系"]},
      {"rank":25,"batch":3,"tier":"A","score":49.7,"id":68,"name":"怪力","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":10,"caveCnt":0,"leagueCnt":0,"candyCnt":0,"blocCnt":3,"scenes":["神兽/精英 10 场","方块首领 3/16 场"]},
      {"rank":26,"batch":3,"tier":"A","score":49.6,"id":373,"name":"暴飞龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"甜（速度 +10%~20%）","hate":"涩（特攻 -20%）","role":"爆发物攻","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":10,"caveCnt":0,"leagueCnt":0,"candyCnt":3,"blocCnt":1,"scenes":["神兽/精英 10 场","方块首领 1/16 场","糖果工厂 3/18 系"]},
      {"rank":27,"batch":3,"tier":"A","score":49.2,"id":130,"name":"暴鲤龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"苦（特防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":0,"caveCnt":2,"leagueCnt":2,"candyCnt":2,"blocCnt":0,"scenes":["地下洞窟 2/6 主题(F316)","联盟精英 2/6 区","糖果工厂 2/18 系"]},
      {"rank":28,"batch":3,"tier":"A","score":48.9,"id":369,"name":"古空棘鱼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":5,"caveCnt":0,"leagueCnt":2,"candyCnt":0,"blocCnt":1,"scenes":["神兽/精英 5 场","联盟精英 2/6 区","方块首领 1/16 场"]},
      {"rank":29,"batch":3,"tier":"A","score":48.5,"id":448,"name":"路卡利欧","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"涩（特攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"酸（物防 -20%）","role":"双刀输出","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":7,"caveCnt":0,"leagueCnt":1,"candyCnt":1,"blocCnt":3,"scenes":["神兽/精英 7 场","联盟精英 1/6 区","方块首领 3/16 场","糖果工厂 1/18 系"]},
      {"rank":30,"batch":3,"tier":"A","score":48.3,"id":628,"name":"勇士雄鹰","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"main":"辣（物攻 +20%）","sub":"酸（物防 +10%~20%）","hate":"涩（特攻 -20%）","role":"物攻手","target":"先用彩虹方块洗出喜欢主攻（+10%），余料再补满","bossCnt":2,"caveCnt":2,"leagueCnt":1,"candyCnt":1,"blocCnt":1,"scenes":["神兽/精英 2 场","地下洞窟 2/6 主题(F287)","联盟精英 1/6 区","方块首领 1/16 场","糖果工厂 1/18 系"]}
    ]
  },
  endgameBenchmarks: {
    snowball: [
      {"name":"方案 A（最小起步 · 4 只裸 R0）","mons":"骑士蜗牛 / 劈斩司令 / 班基拉斯 / 超甲狂犀","stat":"11 波通关 53 只常规神兽 + 7 特殊形态（不含世界首领阿尔宙斯）· 均胜 97.3%（最低 86%）"},
      {"name":"方案 B（全季节常驻 · 无骑士蜗牛）","mons":"班基拉斯 / 劈斩司令 / 超甲狂犀 / 巨钳螳螂","stat":"排除所有季节/任务限定 · 同路线均胜 98.0%（最低 85%）"}
    ],
    worldBoss: {
      shieldTop5: "超级超梦Y(571/869) · 超级超梦X(560/851) · 超级赫拉克罗斯(545/829) · 超级烈空坐(530/807) · 原始盖欧卡(530/807)",
      speedCapture: "艾路雷朵 / 赫拉克罗斯 / 路卡利欧 / 怪力 / 火焰鸡 / 战舞郎（格斗输出参考，胜率见配队页模拟）",
      budgetCapture: "艾路雷朵 / 黑夜魔灵 / 迭失棺 / 胖嘟嘟 / 花岩怪 / 水晶灯火灵（零宝石参考，胜率见配队页模拟）",
      phase2Elite: "v0.6.422 二阶段 3 条隐藏属性护盾（克制 ×1.5，禁止阿尔宙斯和好友借入宝可梦上场）；破盾后延长 24h 并开放阿尔宙斯精英 I–V（每周 3 属性轮换，I–IV 自选对应系至尊宝石，V 开启 1% 异色阿尔宙斯三选一）"
    },
    candyF50: "原始盖欧卡 / 原始固拉多 / 帝牙卢卡 / 凤王 / 焰白酋雷姆 / 请假王（v0.6.292 18系高层高频泛用核心；30层内每10层5颗神奇糖、其后每20层5颗，无每日上限）",
    blocBoss: "10人队150秒 · 固定1.1s普攻/12s大招完全不吃速度 · v0.6.292 R5全闪通用队平日均10.32阶(3.00彩虹)/周末14.31阶(5.00彩虹) · 高频王牌：原始盖欧卡 / 盖欧卡 / 代欧奇希斯（攻击形态） / 凤王 / 超梦"
  }
};

  /* GROWTH_PROGRESSION_V06292_START */
  window.POKECATCH_GUIDE_DATA.growthProgression = {"version":"v0.6.292","bossPriority":[{"rank":1,"id":73831,"name":"原始固拉多","isMegaBoss":true,"types":["ground","fire"],"ownUsage":{"caves":["flooded","volcanic","crystal","shadowy","ancient","tunnels"],"candies":["fire","electric","grass","ice","poison","bug","rock","ghost","steel","fairy"],"leagues":["kalos"],"shieldRank":6,"blocs":2},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 6/6 主题(水淹/火山/水晶/幽暗/远古/隧道) · 糖果 10 系 · 联盟 1 区 · 破盾 #6 · 方块 2 场 · 至尊宝石 & Mega 异色团本","deferNote":"核心传说 Mega 团本：产出至尊宝石并可刷 1% 异色，建议优先打通精英 I–V 与 ★ 异色抓取","topCounters":[{"id":70801,"name":"超级呆壳兽","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5","C6"]},{"id":693,"name":"钢炮臂虾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":368,"name":"樱花鱼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":503,"name":"大剑鬼","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":134,"name":"水伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":593,"name":"胖嘟嘟","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]}],"chromaCounters":[{"id":70801,"name":"超级呆壳兽","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false},{"id":693,"name":"钢炮臂虾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":368,"name":"樱花鱼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false},{"id":503,"name":"大剑鬼","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":134,"name":"水伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":593,"name":"胖嘟嘟","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false}]},{"rank":2,"id":383,"name":"固拉多","isMegaBoss":false,"types":["ground"],"ownUsage":{"caves":["flooded","volcanic","crystal","shadowy","ancient","tunnels"],"candies":["fire","electric","grass","ice","poison","bug","rock","ghost","steel","fairy"],"leagues":["kalos"],"shieldRank":6,"blocs":4},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 6/6 主题(水淹/火山/水晶/幽暗/远古/隧道) · 糖果 10 系 · 联盟 1 区 · 破盾 #6 · 方块 4 场","deferNote":"高价值核心靶标（含形态/Mega：原始固拉多）：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":72541,"name":"超级蜥蜴王","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":103,"name":"椰蛋树","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":154,"name":"大竺葵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":254,"name":"蜥蜴王","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":556,"name":"沙铃仙人掌","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":465,"name":"巨蔓藤","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":3,"id":73821,"name":"原始盖欧卡","isMegaBoss":true,"types":["water"],"ownUsage":{"caves":["volcanic","crystal","ancient","tunnels"],"candies":["fire","ground","rock"],"leagues":["hoenn","sinnoh","unova"],"shieldRank":5,"blocs":4},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 4/6 主题(火山/水晶/远古/隧道) · 糖果 3 系 · 联盟 3 区 · 破盾 #5 · 方块 4 场 · 至尊宝石 & Mega 异色团本","deferNote":"核心传说 Mega 团本：产出至尊宝石并可刷 1% 异色，建议优先打通精英 I–V 与 ★ 异色抓取","topCounters":[{"id":74601,"name":"超级暴雪王","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5","C6"]},{"id":709,"name":"朽木妖","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":598,"name":"坚果哑铃","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":652,"name":"布里卡隆","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":460,"name":"暴雪王","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":71103,"name":"南瓜怪人 (特大尺寸)","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]}],"chromaCounters":[{"id":74601,"name":"超级暴雪王","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false},{"id":709,"name":"朽木妖","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false},{"id":598,"name":"坚果哑铃","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false},{"id":652,"name":"布里卡隆","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":460,"name":"暴雪王","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false},{"id":407,"name":"罗丝雷朵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false}]},{"rank":4,"id":646,"name":"酋雷姆","isMegaBoss":false,"types":["dragon","ice"],"ownUsage":{"caves":["flooded","volcanic","shadowy","ancient","tunnels"],"candies":["grass","ground","flying","dragon"],"leagues":["johto"],"shieldRank":9,"blocs":2},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 5/6 主题(水淹/火山/幽暗/远古/隧道) · 糖果 4 系 · 联盟 1 区 · 破盾 #9 · 方块 2 场","deferNote":"高价值核心靶标（含形态/Mega：暗黑酋雷姆 / 焰白酋雷姆）：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":448,"name":"路卡利欧","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":68,"name":"怪力","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":214,"name":"赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":5,"id":382,"name":"盖欧卡","isMegaBoss":false,"types":["water"],"ownUsage":{"caves":["volcanic","crystal","ancient","tunnels"],"candies":["fire","ground","rock"],"leagues":["hoenn","sinnoh","unova"],"shieldRank":5,"blocs":4},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 4/6 主题(火山/水晶/远古/隧道) · 糖果 3 系 · 联盟 3 区 · 破盾 #5 · 方块 4 场","deferNote":"高价值核心靶标（含形态/Mega：原始盖欧卡）：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":74601,"name":"超级暴雪王","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5"]},{"id":709,"name":"朽木妖","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":598,"name":"坚果哑铃","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":652,"name":"布里卡隆","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":460,"name":"暴雪王","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":455,"name":"尖牙笼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":6,"id":71501,"name":"超级超梦X","isMegaBoss":true,"types":["psychic","fighting"],"ownUsage":{"caves":["flooded","crystal","shadowy","ancient","tunnels"],"candies":["normal","ice","fighting","poison","rock","dark","steel"],"leagues":[],"shieldRank":2,"blocs":3},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 5/6 主题(水淹/水晶/幽暗/远古/隧道) · 糖果 7 系 · 破盾 #2 · 方块 3 场 · 至尊宝石 & Mega 异色团本","deferNote":"核心传说 Mega 团本：产出至尊宝石并可刷 1% 异色，建议优先打通精英 I–V 与 ★ 异色抓取","topCounters":[{"id":72821,"name":"超级沙奈朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5","C6"]},{"id":282,"name":"沙奈朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":628,"name":"勇士雄鹰","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":442,"name":"花岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":671,"name":"花洁夫人","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":521,"name":"高傲雉鸡","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}],"chromaCounters":[{"id":72821,"name":"超级沙奈朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false},{"id":655,"name":"妖火红狐","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":282,"name":"沙奈朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":442,"name":"花岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":628,"name":"勇士雄鹰","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":671,"name":"花洁夫人","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false}]},{"rank":7,"id":150,"name":"超梦","isMegaBoss":false,"types":["psychic"],"ownUsage":{"caves":["flooded","crystal","shadowy","ancient","tunnels"],"candies":["normal","ice","fighting","poison","rock","dark","steel"],"leagues":[],"shieldRank":1,"blocs":7},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 5/6 主题(水淹/水晶/幽暗/远古/隧道) · 糖果 7 系 · 破盾 #1 · 方块 7 场","deferNote":"高价值核心靶标（含形态/Mega：超级超梦X / 超级超梦Y）：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":72121,"name":"超级巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":442,"name":"花岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":435,"name":"坦克臭鼬","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":8,"id":64601,"name":"暗黑酋雷姆","isMegaBoss":false,"types":["dragon","ice"],"ownUsage":{"caves":["flooded","volcanic","shadowy","ancient","tunnels"],"candies":["grass","ground","flying","dragon"],"leagues":["johto"],"shieldRank":9,"blocs":1},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 5/6 主题(水淹/火山/幽暗/远古/隧道) · 糖果 4 系 · 联盟 1 区 · 破盾 #9 · 方块 1 场","deferNote":"高价值核心靶标：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":73761,"name":"超级巨金怪","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":448,"name":"路卡利欧","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":132,"name":"百变怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":9,"id":64602,"name":"焰白酋雷姆","isMegaBoss":false,"types":["dragon","ice"],"ownUsage":{"caves":["flooded","volcanic","shadowy","ancient","tunnels"],"candies":[],"leagues":[],"shieldRank":10,"blocs":1},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 5/6 主题(水淹/火山/幽暗/远古/隧道) · 破盾 #10 · 方块 1 场","deferNote":"高价值核心靶标：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":475,"name":"艾路雷朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":106,"name":"飞腿郎","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":214,"name":"赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":10,"id":73841,"name":"超级烈空坐","isMegaBoss":true,"types":["dragon","flying"],"ownUsage":{"caves":["flooded","ancient","tunnels"],"candies":["grass","fighting","ground","bug","dragon"],"leagues":[],"shieldRank":7,"blocs":1},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 3/6 主题(水淹/远古/隧道) · 糖果 5 系 · 破盾 #7 · 方块 1 场 · 至尊宝石 & Mega 异色团本","deferNote":"核心传说 Mega 团本：产出至尊宝石并可刷 1% 异色，建议优先打通精英 I–V 与 ★ 异色抓取","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5","C6"]},{"id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":461,"name":"玛狃拉","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":47903,"name":"洛托姆（结冰形态）","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":699,"name":"冰雪巨龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":584,"name":"双倍多多冰","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]}],"chromaCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false},{"id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":461,"name":"玛狃拉","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false},{"id":47903,"name":"洛托姆（结冰形态）","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":699,"name":"冰雪巨龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":584,"name":"双倍多多冰","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false}]},{"rank":11,"id":483,"name":"帝牙卢卡","isMegaBoss":false,"types":["steel","dragon"],"ownUsage":{"caves":["flooded","shadowy","tunnels"],"candies":[],"leagues":["kanto"],"shieldRank":33,"blocs":1},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 3/6 主题(水淹/幽暗/隧道) · 联盟 1 区 · 破盾 #33 · 方块 1 场","deferNote":"高价值核心靶标：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":448,"name":"路卡利欧","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":530,"name":"龙头地鼠","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":475,"name":"艾路雷朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":214,"name":"赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":12,"id":250,"name":"凤王","isMegaBoss":false,"types":["fire","flying"],"ownUsage":{"caves":["crystal","shadowy","ancient"],"candies":["grass","ice","fighting","ground","bug","steel"],"leagues":[],"shieldRank":null,"blocs":3},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 3/6 主题(水晶/幽暗/远古) · 糖果 6 系 · 方块 3 场","deferNote":"高价值核心靶标：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":369,"name":"古空棘鱼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":13,"id":644,"name":"捷克罗姆","isMegaBoss":false,"types":["dragon","electric"],"ownUsage":{"caves":["flooded","crystal","tunnels"],"candies":["water","flying"],"leagues":[],"shieldRank":36,"blocs":2},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 3/6 主题(水淹/水晶/隧道) · 糖果 2 系 · 破盾 #36 · 方块 2 场","deferNote":"高价值核心靶标：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":74451,"name":"超级烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":72081,"name":"超级大钢蛇","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":635,"name":"三首恶龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":530,"name":"龙头地鼠","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":14,"id":384,"name":"烈空坐","isMegaBoss":false,"types":["dragon","flying"],"ownUsage":{"caves":["flooded","ancient","tunnels"],"candies":["grass","fighting","ground","bug","dragon"],"leagues":[],"shieldRank":7,"blocs":2},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 3/6 主题(水淹/远古/隧道) · 糖果 5 系 · 破盾 #7 · 方块 2 场","deferNote":"高价值核心靶标（含形态/Mega：超级烈空坐）：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":461,"name":"玛狃拉","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":47903,"name":"洛托姆（结冰形态）","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":699,"name":"冰雪巨龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":584,"name":"双倍多多冰","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":15,"id":643,"name":"莱希拉姆","isMegaBoss":false,"types":["dragon","fire"],"ownUsage":{"caves":["flooded","crystal","shadowy"],"candies":[],"leagues":[],"shieldRank":35,"blocs":2},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 3/6 主题(水淹/水晶/幽暗) · 破盾 #35 · 方块 2 场","deferNote":"高价值核心靶标：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":149,"name":"快龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":612,"name":"双斧战龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":373,"name":"暴飞龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":16,"id":717,"name":"伊裴尔塔尔","isMegaBoss":false,"types":["dark","flying"],"ownUsage":{"caves":["crystal","shadowy"],"candies":["grass","psychic","ghost"],"leagues":[],"shieldRank":null,"blocs":5},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"洞窟 2/6 主题(水晶/幽暗) · 糖果 3 系 · 方块 5 场","deferNote":"高价值核心靶标：建议优先打满精英 I–V 并开启 1% 闪光","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":71811,"name":"超级电龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":567,"name":"始祖大鸟","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":526,"name":"庞岩怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":17,"id":71502,"name":"超级超梦Y","isMegaBoss":true,"types":["psychic"],"ownUsage":{"caves":[],"candies":["fighting"],"leagues":[],"shieldRank":1,"blocs":3},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"糖果 1 系 · 破盾 #1 · 方块 3 场 · 至尊宝石 & Mega 异色团本","deferNote":"核心传说 Mega 团本：产出至尊宝石并可刷 1% 异色，建议优先打通精英 I–V 与 ★ 异色抓取","topCounters":[{"id":72121,"name":"超级巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5","C6"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":623,"name":"泥偶巨人","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":442,"name":"花岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":435,"name":"坦克臭鼬","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]}],"chromaCounters":[{"id":72121,"name":"超级巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false},{"id":442,"name":"花岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":623,"name":"泥偶巨人","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false},{"id":435,"name":"坦克臭鼬","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false}]},{"rank":18,"id":77191,"name":"超级蒂安希","isMegaBoss":true,"types":["rock","fairy"],"ownUsage":{"caves":[],"candies":["fire","flying","bug","dragon"],"leagues":[],"shieldRank":24,"blocs":0},"tier":"T0","tierLabel":"T0 必刷必闪","usageHeadline":"糖果 4 系 · 破盾 #24 · 至尊宝石 & Mega 异色团本","deferNote":"核心传说 Mega 团本：产出至尊宝石并可刷 1% 异色，建议优先打通精英 I–V 与 ★ 异色抓取","topCounters":[{"id":73761,"name":"超级巨金怪","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5","C6"]},{"id":72081,"name":"超级大钢蛇","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5","C6"]},{"id":376,"name":"巨金怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":530,"name":"龙头地鼠","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":306,"name":"波士可多拉","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":462,"name":"自爆磁怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]}],"chromaCounters":[{"id":73761,"name":"超级巨金怪","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false},{"id":72081,"name":"超级大钢蛇","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false},{"id":376,"name":"巨金怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":530,"name":"龙头地鼠","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":306,"name":"波士可多拉","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":462,"name":"自爆磁怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false}]},{"rank":19,"id":487,"name":"骑拉帝纳","isMegaBoss":false,"types":["ghost","dragon"],"ownUsage":{"caves":["flooded","crystal"],"candies":[],"leagues":[],"shieldRank":null,"blocs":1},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"洞窟 2/6 主题(水淹/水晶) · 方块 1 场","deferNote":"中坚拓展靶标（含形态/Mega：骑拉帝纳（起源形态））：核心 T0 成型后按需跟进","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":635,"name":"三首恶龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":461,"name":"玛狃拉","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":612,"name":"双斧战龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":20,"id":484,"name":"帕路奇亚","isMegaBoss":false,"types":["water","dragon"],"ownUsage":{"caves":["volcanic"],"candies":[],"leagues":[],"shieldRank":34,"blocs":4},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"洞窟 1/6 主题(火山) · 破盾 #34 · 方块 4 场","deferNote":"中坚拓展靶标：核心 T0 成型后按需跟进","topCounters":[{"id":73341,"name":"超级七夕青鸟","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5"]},{"id":89,"name":"臭臭泥","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":373,"name":"暴飞龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":612,"name":"双斧战龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":149,"name":"快龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":21,"id":48701,"name":"骑拉帝纳（起源形态）","isMegaBoss":false,"types":["ghost","dragon"],"ownUsage":{"caves":["flooded","crystal"],"candies":[],"leagues":[],"shieldRank":null,"blocs":1},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"洞窟 2/6 主题(水淹/水晶) · 方块 1 场","deferNote":"中坚拓展靶标：核心 T0 成型后按需跟进","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":635,"name":"三首恶龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":149,"name":"快龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":612,"name":"双斧战龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":22,"id":386,"name":"代欧奇希斯","isMegaBoss":false,"types":["psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":4,"blocs":4},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"破盾 #4 · 方块 4 场","deferNote":"中坚拓展靶标（含形态/Mega：代欧奇希斯（攻击形态） / 代欧奇希斯（防御形态） / 代欧奇希斯（速度形态））：核心 T0 成型后按需跟进","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":625,"name":"劈斩司令","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":675,"name":"霸道熊猫","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":435,"name":"坦克臭鼬","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":23,"id":720,"name":"胡帕","isMegaBoss":false,"types":["psychic","ghost"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":12,"blocs":4},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"破盾 #12 · 方块 4 场","deferNote":"中坚拓展靶标（含形态/Mega：解放胡帕）：核心 T0 成型后按需跟进","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":435,"name":"坦克臭鼬","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":675,"name":"霸道熊猫","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":461,"name":"玛狃拉","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":553,"name":"流氓鳄","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":24,"id":72001,"name":"解放胡帕","isMegaBoss":false,"types":["psychic","dark"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":12,"blocs":4},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"破盾 #12 · 方块 4 场","deferNote":"中坚拓展靶标：核心 T0 成型后按需跟进","topCounters":[{"id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":72121,"name":"超级巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":214,"name":"赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":25,"id":73811,"name":"超级拉帝欧斯","isMegaBoss":true,"types":["dragon","psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":23,"blocs":0},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"破盾 #23 · 至尊宝石 & Mega 异色团本","deferNote":"进阶传说 Mega 团本：产出至尊宝石与 Mega 异色，核心 T0 成型后按需推进精英与 ★ 异色抓取","topCounters":[{"id":72821,"name":"超级沙奈朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5","C6"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":477,"name":"黑夜魔灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":282,"name":"沙奈朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]}],"chromaCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false},{"id":72821,"name":"超级沙奈朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false},{"id":282,"name":"沙奈朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false}]},{"rank":26,"id":486,"name":"雷吉奇卡斯","isMegaBoss":false,"types":["normal"],"ownUsage":{"caves":["volcanic"],"candies":[],"leagues":[],"shieldRank":21,"blocs":0},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"洞窟 1/6 主题(火山) · 破盾 #21","deferNote":"中坚拓展靶标：核心 T0 成型后按需跟进","topCounters":[{"id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":68,"name":"怪力","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":214,"name":"赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":448,"name":"路卡利欧","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":539,"name":"打击鬼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":27,"id":719,"name":"蒂安希","isMegaBoss":false,"types":["rock","fairy"],"ownUsage":{"caves":[],"candies":["fire","flying","bug","dragon"],"leagues":[],"shieldRank":24,"blocs":0},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"糖果 4 系 · 破盾 #24","deferNote":"中坚拓展靶标（含形态/Mega：超级蒂安希）：核心 T0 成型后按需跟进","topCounters":[{"id":73061,"name":"超级波士可多拉","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":72081,"name":"超级大钢蛇","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":376,"name":"巨金怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":530,"name":"龙头地鼠","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":306,"name":"波士可多拉","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":462,"name":"自爆磁怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":28,"id":249,"name":"洛奇亚","isMegaBoss":false,"types":["psychic","flying"],"ownUsage":{"caves":["ancient"],"candies":["fighting"],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"洞窟 1/6 主题(远古) · 糖果 1 系","deferNote":"中坚拓展靶标：核心 T0 成型后按需跟进","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":526,"name":"庞岩怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":185,"name":"树才怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":29,"id":73801,"name":"超级拉帝亚斯","isMegaBoss":true,"types":["dragon","psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"至尊宝石 & Mega 异色团本","deferNote":"进阶传说 Mega 团本：产出至尊宝石与 Mega 异色，核心 T0 成型后按需推进精英与 ★ 异色抓取","topCounters":[{"id":74451,"name":"超级烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5","C6"]},{"id":72821,"name":"超级沙奈朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5","C6"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":373,"name":"暴飞龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5","C6"]},{"id":477,"name":"黑夜魔灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5","C6"]}],"chromaCounters":[{"id":74451,"name":"超级烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false},{"id":72821,"name":"超级沙奈朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false},{"id":282,"name":"沙奈朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false}]},{"rank":30,"id":485,"name":"席多蓝恩","isMegaBoss":false,"types":["fire","steel"],"ownUsage":{"caves":["shadowy"],"candies":[],"leagues":[],"shieldRank":null,"blocs":1},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"洞窟 1/6 主题(幽暗) · 方块 1 场","deferNote":"中坚拓展靶标：核心 T0 成型后按需跟进","topCounters":[{"id":72601,"name":"超级巨沼怪","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":260,"name":"巨沼怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":623,"name":"泥偶巨人","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":537,"name":"蟾蜍王","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":31,"id":639,"name":"代拉基翁","isMegaBoss":false,"types":["rock","fighting"],"ownUsage":{"caves":[],"candies":["normal","dark"],"leagues":[],"shieldRank":null,"blocs":3},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"糖果 2 系 · 方块 3 场","deferNote":"中坚拓展靶标：核心 T0 成型后按需跟进","topCounters":[{"id":74751,"name":"超级艾路雷朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":103,"name":"椰蛋树","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":579,"name":"人造细胞卵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":475,"name":"艾路雷朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":407,"name":"罗丝雷朵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":32,"id":244,"name":"炎帝","isMegaBoss":false,"types":["fire"],"ownUsage":{"caves":[],"candies":["ice","bug","steel"],"leagues":[],"shieldRank":null,"blocs":1},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"糖果 3 系 · 方块 1 场","deferNote":"中坚拓展靶标：核心 T0 成型后按需跟进","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":33,"id":647,"name":"凯路迪欧","isMegaBoss":false,"types":["water","fighting"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":5},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"方块 5 场","deferNote":"中坚拓展靶标：核心 T0 成型后按需跟进","topCounters":[{"id":70031,"name":"超级妙蛙花","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":407,"name":"罗丝雷朵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":103,"name":"椰蛋树","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":199,"name":"呆呆王","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":149,"name":"快龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":45,"name":"霸王花","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":34,"id":381,"name":"拉帝欧斯","isMegaBoss":false,"types":["dragon","psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":23,"blocs":2},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"破盾 #23 · 方块 2 场","deferNote":"中坚拓展靶标（含形态/Mega：超级拉帝欧斯）：核心 T0 成型后按需跟进","topCounters":[{"id":74451,"name":"超级烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":72821,"name":"超级沙奈朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":625,"name":"劈斩司令","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":35,"id":645,"name":"土地云","isMegaBoss":false,"types":["ground","flying"],"ownUsage":{"caves":[],"candies":["electric"],"leagues":[],"shieldRank":null,"blocs":3},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"糖果 1 系 · 方块 3 场","deferNote":"中坚拓展靶标（含形态/Mega：土地云（灵兽形态））：核心 T0 成型后按需跟进","topCounters":[{"id":74601,"name":"超级暴雪王","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5"]},{"id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":365,"name":"帝牙海狮","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":584,"name":"双倍多多冰","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":614,"name":"冻原熊","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":473,"name":"象牙猪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":36,"id":64501,"name":"土地云（灵兽形态）","isMegaBoss":false,"types":["ground","flying"],"ownUsage":{"caves":[],"candies":["electric"],"leagues":[],"shieldRank":null,"blocs":3},"tier":"T1","tierLabel":"T1 推荐刷取","usageHeadline":"糖果 1 系 · 方块 3 场","deferNote":"中坚拓展靶标：核心 T0 成型后按需跟进","topCounters":[{"id":74601,"name":"超级暴雪王","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5"]},{"id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":584,"name":"双倍多多冰","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":365,"name":"帝牙海狮","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":473,"name":"象牙猪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":478,"name":"雪妖女","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":37,"id":494,"name":"比克提尼","isMegaBoss":false,"types":["psychic","fire"],"ownUsage":{"caves":[],"candies":["ice","steel"],"leagues":[],"shieldRank":null,"blocs":1},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"糖果 2 系 · 方块 1 场","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":567,"name":"始祖大鸟","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":38,"id":492,"name":"谢米","isMegaBoss":false,"types":["grass"],"ownUsage":{"caves":[],"candies":["water"],"leagues":[],"shieldRank":null,"blocs":2},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"糖果 1 系 · 方块 2 场","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":70062,"name":"超级喷火龙Y","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":6,"name":"喷火龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":55501,"name":"达摩狒狒 (达摩模式)","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":609,"name":"水晶灯火灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":39,"id":648,"name":"美洛耶塔","isMegaBoss":false,"types":["normal","psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":3},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"方块 3 场","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":72121,"name":"超级巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":442,"name":"花岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":40,"id":64801,"name":"美洛耶塔（舞步形态）","isMegaBoss":false,"types":["normal","fighting"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":3},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"方块 3 场","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72821,"name":"超级沙奈朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":55501,"name":"达摩狒狒 (达摩模式)","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":282,"name":"沙奈朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":579,"name":"人造细胞卵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":655,"name":"妖火红狐","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":196,"name":"太阳伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":41,"id":385,"name":"基拉祈","isMegaBoss":false,"types":["steel","psychic"],"ownUsage":{"caves":[],"candies":["poison","fairy"],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"糖果 2 系","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":70062,"name":"超级喷火龙Y","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":55501,"name":"达摩狒狒 (达摩模式)","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":609,"name":"水晶灯火灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":467,"name":"鸭嘴炎兽","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":555,"name":"达摩狒狒","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":42,"id":145,"name":"闪电鸟","isMegaBoss":false,"types":["electric","flying"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":2},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"方块 2 场","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":76,"name":"隆隆岩","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":112,"name":"钻角犀兽","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":43,"id":642,"name":"雷电云","isMegaBoss":false,"types":["electric","flying"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":2},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"方块 2 场","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":112,"name":"钻角犀兽","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":76,"name":"隆隆岩","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":44,"id":721,"name":"波尔凯尼恩","isMegaBoss":false,"types":["fire","water"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":2},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"方块 2 场","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":71811,"name":"超级电龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":462,"name":"自爆磁怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":47902,"name":"洛托姆（清洗形态）","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":181,"name":"电龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":691,"name":"毒藻龙","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":45,"id":49201,"name":"谢米（天空形态）","isMegaBoss":false,"types":["grass","flying"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":2},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"方块 2 场","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":74601,"name":"超级暴雪王","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5"]},{"id":70062,"name":"超级喷火龙Y","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":461,"name":"玛狃拉","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":584,"name":"双倍多多冰","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":124,"name":"迷唇姐","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":46,"id":64201,"name":"雷电云（灵兽形态）","isMegaBoss":false,"types":["electric","flying"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":2},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"方块 2 场","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":76,"name":"隆隆岩","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":112,"name":"钻角犀兽","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":47,"id":251,"name":"时拉比","isMegaBoss":false,"types":["psychic","grass"],"ownUsage":{"caves":[],"candies":["water"],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"糖果 1 系","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":72121,"name":"超级巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":214,"name":"赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":48,"id":716,"name":"哲尔尼亚斯","isMegaBoss":false,"types":["fairy"],"ownUsage":{"caves":[],"candies":["dragon"],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"糖果 1 系","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":73761,"name":"超级巨金怪","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":89,"name":"臭臭泥","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":376,"name":"巨金怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":569,"name":"灰尘山","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":407,"name":"罗丝雷朵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":49,"id":243,"name":"雷公","isMegaBoss":false,"types":["electric"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":1},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"方块 1 场","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":74451,"name":"超级烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":530,"name":"龙头地鼠","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":389,"name":"土台龟","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":473,"name":"象牙猪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":50,"id":144,"name":"急冻鸟","isMegaBoss":false,"types":["ice","flying"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":369,"name":"古空棘鱼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":689,"name":"龟足巨铠","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":51,"id":146,"name":"火焰鸟","isMegaBoss":false,"types":["fire","flying"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":567,"name":"始祖大鸟","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":526,"name":"庞岩怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":52,"id":151,"name":"梦幻","isMegaBoss":false,"types":["psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72121,"name":"超级巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":442,"name":"花岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":435,"name":"坦克臭鼬","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":675,"name":"霸道熊猫","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":53,"id":245,"name":"水君","isMegaBoss":false,"types":["water"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":71811,"name":"超级电龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":74601,"name":"超级暴雪王","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5"]},{"id":407,"name":"罗丝雷朵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":462,"name":"自爆磁怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":103,"name":"椰蛋树","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":47902,"name":"洛托姆（清洗形态）","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":54,"id":377,"name":"雷吉洛克","isMegaBoss":false,"types":["rock"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":74481,"name":"超级路卡利欧","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":103,"name":"椰蛋树","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":465,"name":"巨蔓藤","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":448,"name":"路卡利欧","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":407,"name":"罗丝雷朵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":395,"name":"帝王拿波","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":55,"id":378,"name":"雷吉艾斯","isMegaBoss":false,"types":["ice"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72571,"name":"超级火焰鸡","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":136,"name":"火伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":555,"name":"达摩狒狒","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":500,"name":"炎武王","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":56,"id":379,"name":"雷吉斯奇鲁","isMegaBoss":false,"types":["steel"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":73231,"name":"超级喷火驼","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5"]},{"id":55501,"name":"达摩狒狒 (达摩模式)","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":609,"name":"水晶灯火灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":157,"name":"火暴兽","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":555,"name":"达摩狒狒","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":57,"id":380,"name":"拉帝亚斯","isMegaBoss":false,"types":["dragon","psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":73541,"name":"超级诅咒娃娃","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5"]},{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":625,"name":"劈斩司令","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":58,"id":480,"name":"由克希","isMegaBoss":false,"types":["psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":625,"name":"劈斩司令","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":635,"name":"三首恶龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":655,"name":"妖火红狐","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":59,"id":481,"name":"艾姆利多","isMegaBoss":false,"types":["psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":625,"name":"劈斩司令","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":635,"name":"三首恶龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":435,"name":"坦克臭鼬","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":60,"id":482,"name":"亚克诺姆","isMegaBoss":false,"types":["psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":625,"name":"劈斩司令","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":442,"name":"花岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":61,"id":488,"name":"克雷色利亚","isMegaBoss":false,"types":["psychic"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":72121,"name":"超级巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":623,"name":"泥偶巨人","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":62,"id":491,"name":"达克莱伊","isMegaBoss":false,"types":["dark"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":675,"name":"霸道熊猫","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":560,"name":"头巾混混","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":68,"name":"怪力","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":286,"name":"斗笠菇","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":63,"id":638,"name":"勾帕路翁","isMegaBoss":false,"types":["steel","fighting"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":70062,"name":"超级喷火龙Y","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":609,"name":"水晶灯火灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":55501,"name":"达摩狒狒 (达摩模式)","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":655,"name":"妖火红狐","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":6,"name":"喷火龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":64,"id":640,"name":"毕力吉翁","isMegaBoss":false,"types":["grass","fighting"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":71271,"name":"超级凯罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":169,"name":"叉字蝠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":373,"name":"暴飞龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":521,"name":"高傲雉鸡","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":701,"name":"摔角鹰人","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":628,"name":"勇士雄鹰","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":65,"id":641,"name":"龙卷云","isMegaBoss":false,"types":["flying"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":71811,"name":"超级电龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":567,"name":"始祖大鸟","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":526,"name":"庞岩怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":66,"id":649,"name":"盖诺赛克特","isMegaBoss":false,"types":["bug","steel"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":73231,"name":"超级喷火驼","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5"]},{"id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":609,"name":"水晶灯火灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":55501,"name":"达摩狒狒 (达摩模式)","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":467,"name":"鸭嘴炎兽","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":157,"name":"火暴兽","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":67,"id":718,"name":"基格尔德","isMegaBoss":false,"types":["dragon","ground"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":74601,"name":"超级暴雪王","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"modes":["E5"]},{"id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":584,"name":"双倍多多冰","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":365,"name":"帝牙海狮","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":713,"name":"冰岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":473,"name":"象牙猪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]},{"rank":68,"id":64101,"name":"龙卷云（灵兽形态）","isMegaBoss":false,"types":["flying"],"ownUsage":{"caves":[],"candies":[],"leagues":[],"shieldRank":null,"blocs":0},"tier":"T2","tierLabel":"T2 可暂缓","usageHeadline":"终局常规出场较少，偏向图鉴收藏","deferNote":"多模式就业面偏窄：资源紧张时可先暂缓，不必急着专门练克制队","topCounters":[{"id":71811,"name":"超级电龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"modes":["E5"]},{"id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]},{"id":567,"name":"始祖大鸟","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"modes":["E5"]},{"id":526,"name":"庞岩怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"modes":["E5"]}]}],"unifiedPools":{"nonLegend":[{"rank":1,"tier":"T0","tierLabel":"T0 核心必练","id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","dark"],"gemTypes":["rock","dark"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×3 · T0×4/T1×9） · 洞窟（幽暗） · 联盟 2 区","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":3,"t0BossCount":4,"t1BossCount":9,"t2BossCount":9,"caveThemes":["shadowy"],"candyTypes":["flying","psychic","ghost"],"leagueRegions":["kanto","johto"],"shieldRank":null,"blocCount":1},{"rank":2,"tier":"T0","tierLabel":"T0 核心必练","id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock"],"gemTypes":["rock"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×7/T1×2） · 糖果塔 4 系 · 破盾主力 #14","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":721,"name":"波尔凯尼恩","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":378,"name":"雷吉艾斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":7,"t1BossCount":2,"t2BossCount":10,"caveThemes":[],"candyTypes":["fire","ice","flying","bug"],"leagueRegions":[],"shieldRank":14,"blocCount":2},{"rank":3,"tier":"T0","tierLabel":"T0 核心必练","id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["bug","steel"],"gemTypes":["bug","steel"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×3 · T0×3/T1×5） · 联盟 3 区","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":716,"name":"哲尔尼亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":3,"t0BossCount":3,"t1BossCount":5,"t2BossCount":10,"caveThemes":[],"candyTypes":["grass","psychic"],"leagueRegions":["kanto","sinnoh","kalos"],"shieldRank":null,"blocCount":1},{"rank":4,"tier":"T0","tierLabel":"T0 核心必练","id":376,"name":"巨金怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["steel","psychic"],"gemTypes":["steel","psychic"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×3/T1×1） · 洞窟（远古） · 联盟 4 区","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":716,"name":"哲尔尼亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":3,"t1BossCount":1,"t2BossCount":1,"caveThemes":["ancient"],"candyTypes":["fairy"],"leagueRegions":["johto","hoenn","sinnoh","kalos"],"shieldRank":null,"blocCount":0},{"rank":5,"tier":"T0","tierLabel":"T0 核心必练","id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ground","rock"],"gemTypes":["ground","rock"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×4/T1×3） · 糖果塔 3 系","bossTargets":[{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":485,"name":"席多蓝恩","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":4,"t1BossCount":3,"t2BossCount":6,"caveThemes":[],"candyTypes":["electric","poison","flying"],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":6,"tier":"T0","tierLabel":"T0 核心必练","id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["ice"],"gemTypes":["ice"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×4/T1×2） · 洞窟（隧道） · 联盟 1 区","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":645,"name":"土地云","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64501,"name":"土地云（灵兽形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":4,"t1BossCount":2,"t2BossCount":2,"caveThemes":["tunnels"],"candyTypes":[],"leagueRegions":["sinnoh"],"shieldRank":null,"blocCount":0},{"rank":7,"tier":"T0","tierLabel":"T0 核心必练","id":214,"name":"赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["bug","fighting"],"gemTypes":["bug","fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×4/T1×2） · 方块首领 4 场","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":4,"t1BossCount":2,"t2BossCount":3,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":4},{"rank":8,"tier":"T0","tierLabel":"T0 核心必练","id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting"],"gemTypes":["fighting"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×4/T1×2） · 方块首领 3 场","bossTargets":[{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":378,"name":"雷吉艾斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":4,"t1BossCount":2,"t2BossCount":3,"caveThemes":[],"candyTypes":["normal","dark"],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":9,"tier":"T0","tierLabel":"T0 核心必练","id":462,"name":"自爆磁怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["electric","steel"],"gemTypes":["electric","steel"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×1） · 洞窟（隧道） · 联盟 3 区","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":721,"name":"波尔凯尼恩","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":1,"t2BossCount":2,"caveThemes":["tunnels"],"candyTypes":[],"leagueRegions":["johto","hoenn","kalos"],"shieldRank":null,"blocCount":2},{"rank":10,"tier":"T0","tierLabel":"T0 核心必练","id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dragon","ground"],"gemTypes":["dragon","ground"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T1×7） · 洞窟（水淹） · 联盟 1 区","bossTargets":[{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":485,"name":"席多蓝恩","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":0,"t1BossCount":7,"t2BossCount":2,"caveThemes":["flooded"],"candyTypes":["electric"],"leagueRegions":["unova"],"shieldRank":null,"blocCount":1},{"rank":11,"tier":"T0","tierLabel":"T0 核心必练","id":55501,"name":"达摩狒狒 (达摩模式)","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["fire","psychic"],"gemTypes":["fire","psychic"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（T0×1） · 洞窟（水晶/远古） · 联盟 3 区","bossTargets":[{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":385,"name":"基拉祈","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":379,"name":"雷吉斯奇鲁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":649,"name":"盖诺赛克特","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":8,"caveThemes":["crystal","ancient"],"candyTypes":[],"leagueRegions":["hoenn","unova","kalos"],"shieldRank":null,"blocCount":1},{"rank":12,"tier":"T0","tierLabel":"T0 核心必练","id":289,"name":"请假王","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["normal"],"gemTypes":["normal"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"league","sceneSummary":"主攻：洞窟（幽暗/隧道） · 联盟 5 区","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["shadowy","tunnels"],"candyTypes":["ghost"],"leagueRegions":["johto","hoenn","sinnoh","unova","kalos"],"shieldRank":20,"blocCount":0},{"rank":13,"tier":"T1","tierLabel":"T1 多队扩充","id":623,"name":"泥偶巨人","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ground","ghost"],"gemTypes":["ground","ghost"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×3/T1×2）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":485,"name":"席多蓝恩","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":3,"t1BossCount":2,"t2BossCount":4,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":14,"tier":"T1","tierLabel":"T1 多队扩充","id":526,"name":"庞岩怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock"],"gemTypes":["rock"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×3/T1×2） · 联盟 1 区","bossTargets":[{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":3,"t1BossCount":2,"t2BossCount":6,"caveThemes":[],"candyTypes":[],"leagueRegions":["johto"],"shieldRank":null,"blocCount":0},{"rank":15,"tier":"T1","tierLabel":"T1 多队扩充","id":461,"name":"玛狃拉","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["dark","ice"],"gemTypes":["dark","ice"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×4）","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":4,"t2BossCount":5,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":16,"tier":"T1","tierLabel":"T1 多队扩充","id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","dragon"],"gemTypes":["rock","dragon"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×2/T1×2）","bossTargets":[{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":2,"t1BossCount":2,"t2BossCount":8,"caveThemes":[],"candyTypes":["fire","flying"],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":17,"tier":"T1","tierLabel":"T1 多队扩充","id":530,"name":"龙头地鼠","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["ground","steel"],"gemTypes":["ground","steel"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×3/T1×1）","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":3,"t1BossCount":1,"t2BossCount":1,"caveThemes":[],"candyTypes":["poison"],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":18,"tier":"T1","tierLabel":"T1 多队扩充","id":598,"name":"坚果哑铃","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","steel"],"gemTypes":["grass","steel"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×3） · 联盟 1 区","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":3,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":["kanto"],"shieldRank":null,"blocCount":0},{"rank":19,"tier":"T1","tierLabel":"T1 多队扩充","id":68,"name":"怪力","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting"],"gemTypes":["fighting"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×3/T1×1） · 方块首领 3 场","bossTargets":[{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":3,"t1BossCount":1,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":20,"tier":"T1","tierLabel":"T1 多队扩充","id":407,"name":"罗丝雷朵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","poison"],"gemTypes":["grass","poison"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":716,"name":"哲尔尼亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":4,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":21,"tier":"T1","tierLabel":"T1 多队扩充","id":442,"name":"花岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["ghost","dark"],"gemTypes":["ghost","dark"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×3）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":3,"t1BossCount":0,"t2BossCount":3,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":22,"tier":"T1","tierLabel":"T1 多队扩充","id":373,"name":"暴飞龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dragon","flying"],"gemTypes":["dragon","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×1/T1×5）","bossTargets":[{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":1,"t1BossCount":5,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":23,"tier":"T1","tierLabel":"T1 多队扩充","id":103,"name":"椰蛋树","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","psychic"],"gemTypes":["grass","psychic"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2） · 方块首领 3 场","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":2,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":24,"tier":"T1","tierLabel":"T1 多队扩充","id":475,"name":"艾路雷朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["psychic","fighting"],"gemTypes":["psychic","fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×3/T1×1）","bossTargets":[{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":3,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":["fighting"],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":25,"tier":"T1","tierLabel":"T1 多队扩充","id":612,"name":"双斧战龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dragon"],"gemTypes":["dragon"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×1/T1×5）","bossTargets":[{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":1,"t1BossCount":5,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":26,"tier":"T1","tierLabel":"T1 多队扩充","id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["bug","steel"],"gemTypes":["bug","steel"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2）","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":5,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":27,"tier":"T2","tierLabel":"T2 针对补强","id":448,"name":"路卡利欧","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting","steel"],"gemTypes":["fighting","steel"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×3/T1×1）","bossTargets":[{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":3,"t1BossCount":1,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":28,"tier":"T2","tierLabel":"T2 针对补强","id":435,"name":"坦克臭鼬","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["poison","dark"],"gemTypes":["poison","dark"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2）","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":3,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":29,"tier":"T2","tierLabel":"T2 针对补强","id":282,"name":"沙奈朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["psychic","fairy"],"gemTypes":["psychic","fairy"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×3 · T0×1/T1×3）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":3,"t0BossCount":1,"t1BossCount":3,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":30,"tier":"T2","tierLabel":"T2 针对补强","id":584,"name":"双倍多多冰","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ice"],"gemTypes":["ice"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2）","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":645,"name":"土地云","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64501,"name":"土地云（灵兽形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":2,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":31,"tier":"T2","tierLabel":"T2 针对补强","id":625,"name":"劈斩司令","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["dark","steel"],"gemTypes":["dark","steel"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T1×5）","bossTargets":[{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["C6"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":0,"t1BossCount":5,"t2BossCount":5,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":32,"tier":"T2","tierLabel":"T2 针对补强","id":149,"name":"快龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dragon","flying"],"gemTypes":["dragon","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1/T1×4）","bossTargets":[{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":4,"t2BossCount":1,"caveThemes":[],"candyTypes":["grass","fighting"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":33,"tier":"T2","tierLabel":"T2 针对补强","id":477,"name":"黑夜魔灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ghost"],"gemTypes":["ghost"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×3 · T0×1/T1×3）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":3,"t0BossCount":1,"t1BossCount":3,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":34,"tier":"T2","tierLabel":"T2 针对补强","id":365,"name":"帝牙海狮","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ice","water"],"gemTypes":["ice","water"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":645,"name":"土地云","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64501,"name":"土地云（灵兽形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":35,"tier":"T2","tierLabel":"T2 针对补强","id":652,"name":"布里卡隆","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","fighting"],"gemTypes":["grass","fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2） · 联盟 1 区","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["water","ground"],"leagueRegions":["unova"],"shieldRank":null,"blocCount":0},{"rank":36,"tier":"T2","tierLabel":"T2 针对补强","id":635,"name":"三首恶龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dark","dragon"],"gemTypes":["dark","dragon"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1/T1×3） · 联盟 1 区","bossTargets":[{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":3,"t2BossCount":2,"caveThemes":[],"candyTypes":[],"leagueRegions":["kalos"],"shieldRank":null,"blocCount":0},{"rank":37,"tier":"T2","tierLabel":"T2 针对补强","id":709,"name":"朽木妖","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ghost","grass"],"gemTypes":["ghost","grass"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×1）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":["water"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":38,"tier":"T2","tierLabel":"T2 针对补强","id":567,"name":"始祖大鸟","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","flying"],"gemTypes":["rock","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×2/T1×1）","bossTargets":[{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":2,"t1BossCount":1,"t2BossCount":4,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":39,"tier":"T2","tierLabel":"T2 针对补强","id":369,"name":"古空棘鱼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["water","rock"],"gemTypes":["water","rock"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1/T1×1） · 联盟 2 区","bossTargets":[{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":1,"t2BossCount":1,"caveThemes":[],"candyTypes":["fire"],"leagueRegions":["kanto","johto"],"shieldRank":null,"blocCount":0},{"rank":40,"tier":"T2","tierLabel":"T2 针对补强","id":470,"name":"叶伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["water","ground"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":41,"tier":"T2","tierLabel":"T2 针对补强","id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["bug","fire"],"gemTypes":["bug","fire"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1） · 联盟 1 区","bossTargets":[{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":385,"name":"基拉祈","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":379,"name":"雷吉斯奇鲁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":649,"name":"盖诺赛克特","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":9,"caveThemes":[],"candyTypes":[],"leagueRegions":["sinnoh"],"shieldRank":null,"blocCount":1},{"rank":42,"tier":"T2","tierLabel":"T2 针对补强","id":675,"name":"霸道熊猫","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting","dark"],"gemTypes":["fighting","dark"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T1×2） · 联盟 1 区 · 糖果塔 3 系","bossTargets":[{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":2,"t2BossCount":3,"caveThemes":[],"candyTypes":["psychic","ghost","dark"],"leagueRegions":["unova"],"shieldRank":null,"blocCount":0},{"rank":43,"tier":"T2","tierLabel":"T2 针对补强","id":460,"name":"暴雪王","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","ice"],"gemTypes":["grass","ice"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":44,"tier":"T2","tierLabel":"T2 针对补强","id":699,"name":"冰雪巨龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","ice"],"gemTypes":["rock","ice"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2）","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":45,"tier":"T3","tierLabel":"T3 深度替补","id":47903,"name":"洛托姆（结冰形态）","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["electric","ice"],"gemTypes":["electric","ice"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2）","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":46,"tier":"T3","tierLabel":"T3 深度替补","id":609,"name":"水晶灯火灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ghost","fire"],"gemTypes":["ghost","fire"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":385,"name":"基拉祈","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":379,"name":"雷吉斯奇鲁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":649,"name":"盖诺赛克特","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":7,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":47,"tier":"T3","tierLabel":"T3 深度替补","id":465,"name":"巨蔓藤","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1） · 联盟 1 区","bossTargets":[{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":["kanto"],"shieldRank":null,"blocCount":2},{"rank":48,"tier":"T3","tierLabel":"T3 深度替补","id":272,"name":"乐天河童","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["water","grass"],"gemTypes":["water","grass"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1） · 联盟 1 区","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":["sinnoh"],"shieldRank":null,"blocCount":0},{"rank":49,"tier":"T3","tierLabel":"T3 深度替补","id":286,"name":"斗笠菇","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","fighting"],"gemTypes":["grass","fighting"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1） · 方块首领 3 场","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":50,"tier":"T3","tierLabel":"T3 深度替补","id":655,"name":"妖火红狐","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["fire","psychic"],"gemTypes":["fire","psychic"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":4,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":51,"tier":"T3","tierLabel":"T3 深度替补","id":673,"name":"坐骑山羊","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["water","ground"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":52,"tier":"T3","tierLabel":"T3 深度替补","id":208,"name":"大钢蛇","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["steel","ground"],"gemTypes":["steel","ground"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1/T1×1）","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":53,"tier":"T3","tierLabel":"T3 深度替补","id":306,"name":"波士可多拉","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["steel","rock"],"gemTypes":["steel","rock"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1/T1×1）","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":54,"tier":"T3","tierLabel":"T3 深度替补","id":601,"name":"齿轮怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["steel"],"gemTypes":["steel"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1/T1×1）","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":55,"tier":"T3","tierLabel":"T3 深度替补","id":521,"name":"高傲雉鸡","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["normal","flying"],"gemTypes":["normal","flying"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":56,"tier":"T3","tierLabel":"T3 深度替补","id":112,"name":"钻角犀兽","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ground","rock"],"gemTypes":["ground","rock"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":3,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":57,"tier":"T3","tierLabel":"T3 深度替补","id":628,"name":"勇士雄鹰","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["normal","flying"],"gemTypes":["normal","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":58,"tier":"T3","tierLabel":"T3 深度替补","id":106,"name":"飞腿郎","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting"],"gemTypes":["fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1） · 方块首领 3 场","bossTargets":[{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":59,"tier":"T3","tierLabel":"T3 深度替补","id":142,"name":"化石翼龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","flying"],"gemTypes":["rock","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":60,"tier":"T3","tierLabel":"T3 深度替补","id":687,"name":"乌贼王","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dark","psychic"],"gemTypes":["dark","psychic"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":61,"tier":"T3","tierLabel":"T3 深度替补","id":76,"name":"隆隆岩","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","ground"],"gemTypes":["rock","ground"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":3,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":62,"tier":"T3","tierLabel":"T3 深度替补","id":80,"name":"呆壳兽","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["water","psychic"],"gemTypes":["water","psychic"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":63,"tier":"T3","tierLabel":"T3 深度替补","id":134,"name":"水伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["water"],"gemTypes":["water"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":64,"tier":"T3","tierLabel":"T3 深度替补","id":368,"name":"樱花鱼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["water"],"gemTypes":["water"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0}],"rare":[{"rank":1,"tier":"T0","tierLabel":"T0 核心必练","id":248,"name":"班基拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","dark"],"gemTypes":["rock","dark"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×3 · T0×4/T1×9） · 洞窟（幽暗） · 联盟 2 区","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":3,"t0BossCount":4,"t1BossCount":9,"t2BossCount":9,"caveThemes":["shadowy"],"candyTypes":["flying","psychic","ghost"],"leagueRegions":["kanto","johto"],"shieldRank":null,"blocCount":1},{"rank":2,"tier":"T0","tierLabel":"T0 核心必练","id":409,"name":"战槌龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock"],"gemTypes":["rock"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×7/T1×2） · 糖果塔 4 系 · 破盾主力 #14","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":721,"name":"波尔凯尼恩","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":378,"name":"雷吉艾斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":7,"t1BossCount":2,"t2BossCount":10,"caveThemes":[],"candyTypes":["fire","ice","flying","bug"],"leagueRegions":[],"shieldRank":14,"blocCount":2},{"rank":3,"tier":"T0","tierLabel":"T0 核心必练","id":376,"name":"巨金怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["steel","psychic"],"gemTypes":["steel","psychic"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×3/T1×1） · 洞窟（远古） · 联盟 4 区","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":716,"name":"哲尔尼亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":3,"t1BossCount":1,"t2BossCount":1,"caveThemes":["ancient"],"candyTypes":["fairy"],"leagueRegions":["johto","hoenn","sinnoh","kalos"],"shieldRank":null,"blocCount":0},{"rank":4,"tier":"T0","tierLabel":"T0 核心必练","id":471,"name":"冰伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["ice"],"gemTypes":["ice"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×4/T1×2） · 洞窟（隧道） · 联盟 1 区","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":645,"name":"土地云","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64501,"name":"土地云（灵兽形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":4,"t1BossCount":2,"t2BossCount":2,"caveThemes":["tunnels"],"candyTypes":[],"leagueRegions":["sinnoh"],"shieldRank":null,"blocCount":0},{"rank":5,"tier":"T0","tierLabel":"T0 核心必练","id":214,"name":"赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["bug","fighting"],"gemTypes":["bug","fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×4/T1×2） · 方块首领 4 场","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":4,"t1BossCount":2,"t2BossCount":3,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":4},{"rank":6,"tier":"T0","tierLabel":"T0 核心必练","id":445,"name":"烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dragon","ground"],"gemTypes":["dragon","ground"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T1×7） · 洞窟（水淹） · 联盟 1 区","bossTargets":[{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":485,"name":"席多蓝恩","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":0,"t1BossCount":7,"t2BossCount":2,"caveThemes":["flooded"],"candyTypes":["electric"],"leagueRegions":["unova"],"shieldRank":null,"blocCount":1},{"rank":7,"tier":"T0","tierLabel":"T0 核心必练","id":289,"name":"请假王","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["normal"],"gemTypes":["normal"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"league","sceneSummary":"主攻：洞窟（幽暗/隧道） · 联盟 5 区","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["shadowy","tunnels"],"candyTypes":["ghost"],"leagueRegions":["johto","hoenn","sinnoh","unova","kalos"],"shieldRank":20,"blocCount":0},{"rank":8,"tier":"T0","tierLabel":"T0 核心必练","id":697,"name":"怪颚龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","dragon"],"gemTypes":["rock","dragon"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×2/T1×2）","bossTargets":[{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":2,"t1BossCount":2,"t2BossCount":8,"caveThemes":[],"candyTypes":["fire","flying"],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":9,"tier":"T0","tierLabel":"T0 核心必练","id":530,"name":"龙头地鼠","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["ground","steel"],"gemTypes":["ground","steel"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×3/T1×1）","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":3,"t1BossCount":1,"t2BossCount":1,"caveThemes":[],"candyTypes":["poison"],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":10,"tier":"T0","tierLabel":"T0 核心必练","id":442,"name":"花岩怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["ghost","dark"],"gemTypes":["ghost","dark"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×3）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":3,"t1BossCount":0,"t2BossCount":3,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":11,"tier":"T1","tierLabel":"T1 多队扩充","id":373,"name":"暴飞龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dragon","flying"],"gemTypes":["dragon","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×1/T1×5）","bossTargets":[{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":1,"t1BossCount":5,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":12,"tier":"T1","tierLabel":"T1 多队扩充","id":475,"name":"艾路雷朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["psychic","fighting"],"gemTypes":["psychic","fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×3/T1×1）","bossTargets":[{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":3,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":["fighting"],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":13,"tier":"T1","tierLabel":"T1 多队扩充","id":612,"name":"双斧战龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dragon"],"gemTypes":["dragon"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×1/T1×5）","bossTargets":[{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":1,"t1BossCount":5,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":14,"tier":"T1","tierLabel":"T1 多队扩充","id":212,"name":"巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["bug","steel"],"gemTypes":["bug","steel"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2）","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":5,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":15,"tier":"T1","tierLabel":"T1 多队扩充","id":448,"name":"路卡利欧","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting","steel"],"gemTypes":["fighting","steel"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×3/T1×1）","bossTargets":[{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":3,"t1BossCount":1,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":16,"tier":"T1","tierLabel":"T1 多队扩充","id":282,"name":"沙奈朵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["psychic","fairy"],"gemTypes":["psychic","fairy"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×3 · T0×1/T1×3）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":3,"t0BossCount":1,"t1BossCount":3,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":17,"tier":"T1","tierLabel":"T1 多队扩充","id":149,"name":"快龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dragon","flying"],"gemTypes":["dragon","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1/T1×4）","bossTargets":[{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":4,"t2BossCount":1,"caveThemes":[],"candyTypes":["grass","fighting"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":18,"tier":"T1","tierLabel":"T1 多队扩充","id":652,"name":"布里卡隆","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","fighting"],"gemTypes":["grass","fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2） · 联盟 1 区","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["water","ground"],"leagueRegions":["unova"],"shieldRank":null,"blocCount":0},{"rank":19,"tier":"T1","tierLabel":"T1 多队扩充","id":635,"name":"三首恶龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dark","dragon"],"gemTypes":["dark","dragon"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1/T1×3） · 联盟 1 区","bossTargets":[{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":3,"t2BossCount":2,"caveThemes":[],"candyTypes":[],"leagueRegions":["kalos"],"shieldRank":null,"blocCount":0},{"rank":20,"tier":"T1","tierLabel":"T1 多队扩充","id":567,"name":"始祖大鸟","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","flying"],"gemTypes":["rock","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×2/T1×1）","bossTargets":[{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":2,"t1BossCount":1,"t2BossCount":4,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":21,"tier":"T1","tierLabel":"T1 多队扩充","id":470,"name":"叶伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["water","ground"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":22,"tier":"T1","tierLabel":"T1 多队扩充","id":637,"name":"火神蛾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["bug","fire"],"gemTypes":["bug","fire"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1） · 联盟 1 区","bossTargets":[{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":385,"name":"基拉祈","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":379,"name":"雷吉斯奇鲁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":649,"name":"盖诺赛克特","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":9,"caveThemes":[],"candyTypes":[],"leagueRegions":["sinnoh"],"shieldRank":null,"blocCount":1},{"rank":23,"tier":"T1","tierLabel":"T1 多队扩充","id":699,"name":"冰雪巨龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","ice"],"gemTypes":["rock","ice"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2）","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":24,"tier":"T2","tierLabel":"T2 针对补强","id":47903,"name":"洛托姆（结冰形态）","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["electric","ice"],"gemTypes":["electric","ice"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2）","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":25,"tier":"T2","tierLabel":"T2 针对补强","id":655,"name":"妖火红狐","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["fire","psychic"],"gemTypes":["fire","psychic"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":4,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":26,"tier":"T2","tierLabel":"T2 针对补强","id":673,"name":"坐骑山羊","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["water","ground"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":27,"tier":"T2","tierLabel":"T2 针对补强","id":208,"name":"大钢蛇","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["steel","ground"],"gemTypes":["steel","ground"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1/T1×1）","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":28,"tier":"T2","tierLabel":"T2 针对补强","id":306,"name":"波士可多拉","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["steel","rock"],"gemTypes":["steel","rock"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1/T1×1）","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":29,"tier":"T2","tierLabel":"T2 针对补强","id":628,"name":"勇士雄鹰","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["normal","flying"],"gemTypes":["normal","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":30,"tier":"T2","tierLabel":"T2 针对补强","id":106,"name":"飞腿郎","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting"],"gemTypes":["fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1） · 方块首领 3 场","bossTargets":[{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":31,"tier":"T2","tierLabel":"T2 针对补强","id":142,"name":"化石翼龙","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","flying"],"gemTypes":["rock","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":32,"tier":"T2","tierLabel":"T2 针对补强","id":687,"name":"乌贼王","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["dark","psychic"],"gemTypes":["dark","psychic"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":33,"tier":"T2","tierLabel":"T2 针对补强","id":134,"name":"水伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["water"],"gemTypes":["water"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":34,"tier":"T2","tierLabel":"T2 针对补强","id":503,"name":"大剑鬼","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["water"],"gemTypes":["water"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":35,"tier":"T2","tierLabel":"T2 针对补强","id":671,"name":"花洁夫人","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["fairy"],"gemTypes":["fairy"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":36,"tier":"T2","tierLabel":"T2 针对补强","id":693,"name":"钢炮臂虾","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["water"],"gemTypes":["water"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":37,"tier":"T2","tierLabel":"T2 针对补强","id":67102,"name":"花洁夫人 (橙花)","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["fairy"],"gemTypes":["fairy"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":38,"tier":"T3","tierLabel":"T3 深度替补","id":71103,"name":"南瓜怪人 (特大尺寸)","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["ghost","grass"],"gemTypes":["ghost","grass"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":39,"tier":"T3","tierLabel":"T3 深度替补","id":395,"name":"帝王拿波","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["water","steel"],"gemTypes":["water","steel"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"league","sceneSummary":"主攻：打神兽 1 只 · 联盟 2 区","bossTargets":[{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":["hoenn","kalos"],"shieldRank":null,"blocCount":0},{"rank":40,"tier":"T3","tierLabel":"T3 深度替补","id":132,"name":"百变怪","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["normal"],"gemTypes":["normal"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":41,"tier":"T3","tierLabel":"T3 深度替补","id":154,"name":"大竺葵","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":42,"tier":"T3","tierLabel":"T3 深度替补","id":254,"name":"蜥蜴王","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":43,"tier":"T3","tierLabel":"T3 深度替补","id":556,"name":"沙铃仙人掌","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":44,"tier":"T3","tierLabel":"T3 深度替补","id":620,"name":"师父鼬","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting"],"gemTypes":["fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"raid","sceneSummary":"主攻：打高优神兽（T1×1） · 方块首领 3 场","bossTargets":[{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":45,"tier":"T3","tierLabel":"T3 深度替补","id":389,"name":"土台龟","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","ground"],"gemTypes":["grass","ground"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：打神兽 1 只","bossTargets":[{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":["electric","ground"],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":46,"tier":"T3","tierLabel":"T3 深度替补","id":196,"name":"太阳伊布","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["psychic"],"gemTypes":["psychic"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T1×1）","bossTargets":[{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":47,"tier":"T3","tierLabel":"T3 深度替补","id":157,"name":"火暴兽","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["fire"],"gemTypes":["fire"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打神兽 4 只","bossTargets":[{"id":385,"name":"基拉祈","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":379,"name":"雷吉斯奇鲁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":649,"name":"盖诺赛克特","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":4,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":48,"tier":"T3","tierLabel":"T3 深度替补","id":131,"name":"拉普拉斯","rarity":2,"rarityName":"稀有","isMega":false,"isLegend":false,"isSupreme":false,"types":["water","ice"],"gemTypes":["water","ice"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T1×1）","bossTargets":[{"id":645,"name":"土地云","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0}],"common":[{"rank":1,"tier":"T0","tierLabel":"T0 核心必练","id":589,"name":"骑士蜗牛","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["bug","steel"],"gemTypes":["bug","steel"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×3 · T0×3/T1×5） · 联盟 3 区","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":716,"name":"哲尔尼亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":3,"t0BossCount":3,"t1BossCount":5,"t2BossCount":10,"caveThemes":[],"candyTypes":["grass","psychic"],"leagueRegions":["kanto","sinnoh","kalos"],"shieldRank":null,"blocCount":1},{"rank":2,"tier":"T0","tierLabel":"T0 核心必练","id":464,"name":"超甲狂犀","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ground","rock"],"gemTypes":["ground","rock"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×4/T1×3） · 糖果塔 3 系","bossTargets":[{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":485,"name":"席多蓝恩","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":4,"t1BossCount":3,"t2BossCount":6,"caveThemes":[],"candyTypes":["electric","poison","flying"],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":3,"tier":"T0","tierLabel":"T0 核心必练","id":534,"name":"修建老匠","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting"],"gemTypes":["fighting"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×4/T1×2） · 方块首领 3 场","bossTargets":[{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":378,"name":"雷吉艾斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":4,"t1BossCount":2,"t2BossCount":3,"caveThemes":[],"candyTypes":["normal","dark"],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":4,"tier":"T0","tierLabel":"T0 核心必练","id":462,"name":"自爆磁怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["electric","steel"],"gemTypes":["electric","steel"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×1） · 洞窟（隧道） · 联盟 3 区","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":721,"name":"波尔凯尼恩","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":1,"t2BossCount":2,"caveThemes":["tunnels"],"candyTypes":[],"leagueRegions":["johto","hoenn","kalos"],"shieldRank":null,"blocCount":2},{"rank":5,"tier":"T0","tierLabel":"T0 核心必练","id":55501,"name":"达摩狒狒 (达摩模式)","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["fire","psychic"],"gemTypes":["fire","psychic"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（T0×1） · 洞窟（水晶/远古） · 联盟 3 区","bossTargets":[{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":385,"name":"基拉祈","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":379,"name":"雷吉斯奇鲁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":649,"name":"盖诺赛克特","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":8,"caveThemes":["crystal","ancient"],"candyTypes":[],"leagueRegions":["hoenn","unova","kalos"],"shieldRank":null,"blocCount":1},{"rank":6,"tier":"T0","tierLabel":"T0 核心必练","id":623,"name":"泥偶巨人","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ground","ghost"],"gemTypes":["ground","ghost"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×3/T1×2）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":485,"name":"席多蓝恩","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":3,"t1BossCount":2,"t2BossCount":4,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":7,"tier":"T0","tierLabel":"T0 核心必练","id":526,"name":"庞岩怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock"],"gemTypes":["rock"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×3/T1×2） · 联盟 1 区","bossTargets":[{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":3,"t1BossCount":2,"t2BossCount":6,"caveThemes":[],"candyTypes":[],"leagueRegions":["johto"],"shieldRank":null,"blocCount":0},{"rank":8,"tier":"T1","tierLabel":"T1 多队扩充","id":461,"name":"玛狃拉","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["dark","ice"],"gemTypes":["dark","ice"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×4）","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":4,"t2BossCount":5,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":9,"tier":"T1","tierLabel":"T1 多队扩充","id":598,"name":"坚果哑铃","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","steel"],"gemTypes":["grass","steel"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×3） · 联盟 1 区","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":3,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":["kanto"],"shieldRank":null,"blocCount":0},{"rank":10,"tier":"T1","tierLabel":"T1 多队扩充","id":68,"name":"怪力","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting"],"gemTypes":["fighting"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×3/T1×1） · 方块首领 3 场","bossTargets":[{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":3,"t1BossCount":1,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":11,"tier":"T1","tierLabel":"T1 多队扩充","id":407,"name":"罗丝雷朵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","poison"],"gemTypes":["grass","poison"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":716,"name":"哲尔尼亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":4,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":12,"tier":"T1","tierLabel":"T1 多队扩充","id":103,"name":"椰蛋树","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","psychic"],"gemTypes":["grass","psychic"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2） · 方块首领 3 场","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":2,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":13,"tier":"T1","tierLabel":"T1 多队扩充","id":435,"name":"坦克臭鼬","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["poison","dark"],"gemTypes":["poison","dark"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2）","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":3,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":14,"tier":"T1","tierLabel":"T1 多队扩充","id":584,"name":"双倍多多冰","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ice"],"gemTypes":["ice"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2）","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":645,"name":"土地云","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64501,"name":"土地云（灵兽形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":2,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":15,"tier":"T1","tierLabel":"T1 多队扩充","id":625,"name":"劈斩司令","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["dark","steel"],"gemTypes":["dark","steel"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T1×5）","bossTargets":[{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["C6"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":0,"t1BossCount":5,"t2BossCount":5,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":16,"tier":"T1","tierLabel":"T1 多队扩充","id":477,"name":"黑夜魔灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ghost"],"gemTypes":["ghost"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×3 · T0×1/T1×3）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":3,"t0BossCount":1,"t1BossCount":3,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":17,"tier":"T1","tierLabel":"T1 多队扩充","id":365,"name":"帝牙海狮","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ice","water"],"gemTypes":["ice","water"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":645,"name":"土地云","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64501,"name":"土地云（灵兽形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":18,"tier":"T2","tierLabel":"T2 针对补强","id":709,"name":"朽木妖","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ghost","grass"],"gemTypes":["ghost","grass"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×1）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":["water"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":19,"tier":"T2","tierLabel":"T2 针对补强","id":369,"name":"古空棘鱼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["water","rock"],"gemTypes":["water","rock"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1/T1×1） · 联盟 2 区","bossTargets":[{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":1,"t2BossCount":1,"caveThemes":[],"candyTypes":["fire"],"leagueRegions":["kanto","johto"],"shieldRank":null,"blocCount":0},{"rank":20,"tier":"T2","tierLabel":"T2 针对补强","id":675,"name":"霸道熊猫","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["fighting","dark"],"gemTypes":["fighting","dark"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T1×2） · 联盟 1 区 · 糖果塔 3 系","bossTargets":[{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":2,"t2BossCount":3,"caveThemes":[],"candyTypes":["psychic","ghost","dark"],"leagueRegions":["unova"],"shieldRank":null,"blocCount":0},{"rank":21,"tier":"T2","tierLabel":"T2 针对补强","id":460,"name":"暴雪王","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","ice"],"gemTypes":["grass","ice"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":22,"tier":"T2","tierLabel":"T2 针对补强","id":609,"name":"水晶灯火灵","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ghost","fire"],"gemTypes":["ghost","fire"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":385,"name":"基拉祈","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":379,"name":"雷吉斯奇鲁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":649,"name":"盖诺赛克特","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":7,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":23,"tier":"T2","tierLabel":"T2 针对补强","id":465,"name":"巨蔓藤","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1） · 联盟 1 区","bossTargets":[{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":["kanto"],"shieldRank":null,"blocCount":2},{"rank":24,"tier":"T2","tierLabel":"T2 针对补强","id":272,"name":"乐天河童","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["water","grass"],"gemTypes":["water","grass"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1） · 联盟 1 区","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":["sinnoh"],"shieldRank":null,"blocCount":0},{"rank":25,"tier":"T2","tierLabel":"T2 针对补强","id":286,"name":"斗笠菇","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass","fighting"],"gemTypes":["grass","fighting"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1） · 方块首领 3 场","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":26,"tier":"T2","tierLabel":"T2 针对补强","id":601,"name":"齿轮怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["steel"],"gemTypes":["steel"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1/T1×1）","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":27,"tier":"T2","tierLabel":"T2 针对补强","id":521,"name":"高傲雉鸡","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["normal","flying"],"gemTypes":["normal","flying"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":28,"tier":"T2","tierLabel":"T2 针对补强","id":112,"name":"钻角犀兽","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ground","rock"],"gemTypes":["ground","rock"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":3,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":29,"tier":"T3","tierLabel":"T3 深度替补","id":76,"name":"隆隆岩","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock","ground"],"gemTypes":["rock","ground"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":3,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":30,"tier":"T3","tierLabel":"T3 深度替补","id":80,"name":"呆壳兽","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["water","psychic"],"gemTypes":["water","psychic"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":31,"tier":"T3","tierLabel":"T3 深度替补","id":368,"name":"樱花鱼","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["water"],"gemTypes":["water"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":32,"tier":"T3","tierLabel":"T3 深度替补","id":593,"name":"胖嘟嘟","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["water","ghost"],"gemTypes":["water","ghost"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":33,"tier":"T3","tierLabel":"T3 深度替补","id":59301,"name":"胖嘟嘟 (雌性的样子)","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["water","ghost"],"gemTypes":["water","ghost"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":34,"tier":"T3","tierLabel":"T3 深度替补","id":473,"name":"象牙猪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["ice","ground"],"gemTypes":["ice","ground"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T1×2）","bossTargets":[{"id":645,"name":"土地云","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64501,"name":"土地云（灵兽形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":2,"t2BossCount":2,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":35,"tier":"T3","tierLabel":"T3 深度替补","id":185,"name":"树才怪","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["rock"],"gemTypes":["rock"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T1×1）","bossTargets":[{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":3,"caveThemes":[],"candyTypes":["flying"],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":36,"tier":"T3","tierLabel":"T3 深度替补","id":549,"name":"裙儿小姐","rarity":1,"rarityName":"罕见","isMega":false,"isLegend":false,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1}],"legendary":[{"rank":1,"tier":"T0","tierLabel":"T0 核心必练","id":73831,"name":"原始固拉多","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["ground","fire"],"gemTypes":["ground","fire"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（T0×2/T1×1） · 洞窟（水淹/火山/水晶 等6主题） · 联盟 1 区","bossTargets":[{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":485,"name":"席多蓝恩","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":2,"t1BossCount":1,"t2BossCount":1,"caveThemes":["flooded","volcanic","crystal","shadowy","ancient","tunnels"],"candyTypes":["fire","electric","grass","ice","poison","bug","rock","ghost","steel","fairy"],"leagueRegions":["kalos"],"shieldRank":6,"blocCount":2},{"rank":2,"tier":"T0","tierLabel":"T0 核心必练","id":73821,"name":"原始盖欧卡","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["water"],"gemTypes":["water"],"gemTier":4,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1/T1×2） · 洞窟（火山/水晶/远古 等4主题） · 联盟 3 区","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":2,"t2BossCount":2,"caveThemes":["volcanic","crystal","ancient","tunnels"],"candyTypes":["fire","ground","rock"],"leagueRegions":["hoenn","sinnoh","unova"],"shieldRank":5,"blocCount":4},{"rank":3,"tier":"T0","tierLabel":"T0 核心必练","id":64602,"name":"焰白酋雷姆","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["dragon","ice"],"gemTypes":["dragon","ice"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×3/T1×7） · 洞窟（水淹/火山/幽暗 等5主题） · 破盾主力 #10","bossTargets":[{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["C6"]},{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":645,"name":"土地云","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64501,"name":"土地云（灵兽形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":3,"t1BossCount":7,"t2BossCount":6,"caveThemes":["flooded","volcanic","shadowy","ancient","tunnels"],"candyTypes":[],"leagueRegions":[],"shieldRank":10,"blocCount":1},{"rank":4,"tier":"T0","tierLabel":"T0 核心必练","id":64601,"name":"暗黑酋雷姆","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["dragon","ice"],"gemTypes":["dragon","ice"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×3 · T0×2/T1×3） · 洞窟（水淹/火山/幽暗 等5主题） · 联盟 1 区","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":3,"t0BossCount":2,"t1BossCount":3,"t2BossCount":4,"caveThemes":["flooded","volcanic","shadowy","ancient","tunnels"],"candyTypes":["grass","ground","flying","dragon"],"leagueRegions":["johto"],"shieldRank":9,"blocCount":1},{"rank":5,"tier":"T0","tierLabel":"T0 核心必练","id":71501,"name":"超级超梦X","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["psychic","fighting"],"gemTypes":["psychic","fighting"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（T0×1/T1×1） · 洞窟（水淹/水晶/幽暗 等5主题） · 糖果塔 7 系","bossTargets":[{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":1,"t2BossCount":0,"caveThemes":["flooded","crystal","shadowy","ancient","tunnels"],"candyTypes":["normal","ice","fighting","poison","rock","dark","steel"],"leagueRegions":[],"shieldRank":2,"blocCount":3},{"rank":6,"tier":"T0","tierLabel":"T0 核心必练","id":250,"name":"凤王","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["fire","flying"],"gemTypes":["fire","flying"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×3/T1×1） · 洞窟（水晶/幽暗/远古） · 糖果塔 6 系","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":385,"name":"基拉祈","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":716,"name":"哲尔尼亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":378,"name":"雷吉艾斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":379,"name":"雷吉斯奇鲁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":3,"t1BossCount":1,"t2BossCount":12,"caveThemes":["crystal","shadowy","ancient"],"candyTypes":["grass","ice","fighting","ground","bug","steel"],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":7,"tier":"T0","tierLabel":"T0 核心必练","id":483,"name":"帝牙卢卡","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["steel","dragon"],"gemTypes":["steel","dragon"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2） · 洞窟（水淹/幽暗/隧道） · 联盟 1 区","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":0,"caveThemes":["flooded","shadowy","tunnels"],"candyTypes":[],"leagueRegions":["kanto"],"shieldRank":33,"blocCount":1},{"rank":8,"tier":"T0","tierLabel":"T0 核心必练","id":644,"name":"捷克罗姆","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["dragon","electric"],"gemTypes":["dragon","electric"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2） · 洞窟（水淹/水晶/隧道）","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":721,"name":"波尔凯尼恩","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":2,"caveThemes":["flooded","crystal","tunnels"],"candyTypes":["water","flying"],"leagueRegions":[],"shieldRank":36,"blocCount":2},{"rank":9,"tier":"T0","tierLabel":"T0 核心必练","id":73841,"name":"超级烈空坐","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["dragon","flying"],"gemTypes":["dragon","flying"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1/T1×1） · 洞窟（水淹/远古/隧道） · 糖果塔 5 系","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":1,"t2BossCount":1,"caveThemes":["flooded","ancient","tunnels"],"candyTypes":["grass","fighting","ground","bug","dragon"],"leagueRegions":[],"shieldRank":7,"blocCount":1},{"rank":10,"tier":"T0","tierLabel":"T0 核心必练","id":643,"name":"莱希拉姆","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["dragon","fire"],"gemTypes":["dragon","fire"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：打神兽 2 只 · 洞窟（水淹/水晶/幽暗）","bossTargets":[{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":649,"name":"盖诺赛克特","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":2,"caveThemes":["flooded","crystal","shadowy"],"candyTypes":[],"leagueRegions":[],"shieldRank":35,"blocCount":2},{"rank":11,"tier":"T0","tierLabel":"T0 核心必练","id":382,"name":"盖欧卡","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["water"],"gemTypes":["water"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（火山/隧道） · 方块首领 4 场","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["volcanic","tunnels"],"candyTypes":[],"leagueRegions":[],"shieldRank":29,"blocCount":4},{"rank":12,"tier":"T1","tierLabel":"T1 多队扩充","id":383,"name":"固拉多","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["ground"],"gemTypes":["ground"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（火山/远古） · 糖果塔 3 系 · 方块首领 4 场","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["volcanic","ancient"],"candyTypes":["electric","poison","rock"],"leagueRegions":[],"shieldRank":30,"blocCount":4},{"rank":13,"tier":"T1","tierLabel":"T1 多队扩充","id":717,"name":"伊裴尔塔尔","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["dark","flying"],"gemTypes":["dark","flying"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（T1×1） · 洞窟（水晶/幽暗） · 糖果塔 3 系","bossTargets":[{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":0,"caveThemes":["crystal","shadowy"],"candyTypes":["grass","psychic","ghost"],"leagueRegions":[],"shieldRank":null,"blocCount":5},{"rank":14,"tier":"T1","tierLabel":"T1 多队扩充","id":48701,"name":"骑拉帝纳（起源形态）","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["ghost","dragon"],"gemTypes":["ghost","dragon"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1） · 洞窟（水淹/水晶）","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":["flooded","crystal"],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":15,"tier":"T1","tierLabel":"T1 多队扩充","id":71502,"name":"超级超梦Y","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["psychic"],"gemTypes":["psychic"],"gemTier":4,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"主攻：打神兽 1 只 · 破盾主力 #1","bossTargets":[{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":["fighting"],"leagueRegions":[],"shieldRank":1,"blocCount":3},{"rank":16,"tier":"T1","tierLabel":"T1 多队扩充","id":484,"name":"帕路奇亚","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["water","dragon"],"gemTypes":["water","dragon"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"主攻：洞窟（火山） · 方块首领 4 场","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["volcanic"],"candyTypes":[],"leagueRegions":[],"shieldRank":34,"blocCount":4},{"rank":17,"tier":"T1","tierLabel":"T1 多队扩充","id":38601,"name":"代欧奇希斯（攻击形态）","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["psychic"],"gemTypes":["psychic"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"raid","sceneSummary":"主攻：破盾主力 #4","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":4,"blocCount":4},{"rank":18,"tier":"T1","tierLabel":"T1 多队扩充","id":49317,"name":"阿尔宙斯（妖精）","rarity":4,"rarityName":"至尊","isMega":false,"isLegend":true,"isSupreme":true,"types":["fairy"],"gemTypes":["fairy"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（远古）","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["ancient"],"candyTypes":["dragon"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":19,"tier":"T1","tierLabel":"T1 多队扩充","id":72001,"name":"解放胡帕","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["psychic","dark"],"gemTypes":["psychic","dark"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"主攻：破盾主力 #12","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":12,"blocCount":4},{"rank":20,"tier":"T1","tierLabel":"T1 多队扩充","id":486,"name":"雷吉奇卡斯","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["normal"],"gemTypes":["normal"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（火山）","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["volcanic"],"candyTypes":[],"leagueRegions":[],"shieldRank":21,"blocCount":0},{"rank":21,"tier":"T1","tierLabel":"T1 多队扩充","id":384,"name":"烈空坐","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["dragon","flying"],"gemTypes":["dragon","flying"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"raid","sceneSummary":"主攻：糖果塔 3 系","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["grass","fighting","bug"],"leagueRegions":[],"shieldRank":31,"blocCount":2},{"rank":22,"tier":"T1","tierLabel":"T1 多队扩充","id":77191,"name":"超级蒂安希","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["rock","fairy"],"gemTypes":["rock","fairy"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：糖果塔 4 系","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["fire","flying","bug","dragon"],"leagueRegions":[],"shieldRank":24,"blocCount":0},{"rank":23,"tier":"T1","tierLabel":"T1 多队扩充","id":249,"name":"洛奇亚","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["psychic","flying"],"gemTypes":["psychic","flying"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（远古）","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["ancient"],"candyTypes":["fighting"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":24,"tier":"T1","tierLabel":"T1 多队扩充","id":485,"name":"席多蓝恩","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["fire","steel"],"gemTypes":["fire","steel"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（幽暗）","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["shadowy"],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":25,"tier":"T1","tierLabel":"T1 多队扩充","id":49305,"name":"阿尔宙斯（冰）","rarity":4,"rarityName":"至尊","isMega":false,"isLegend":true,"isSupreme":true,"types":["ice"],"gemTypes":["ice"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（远古）","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["ancient"],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":26,"tier":"T1","tierLabel":"T1 多队扩充","id":487,"name":"骑拉帝纳","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["ghost","dragon"],"gemTypes":["ghost","dragon"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（水晶）","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["crystal"],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":27,"tier":"T2","tierLabel":"T2 针对补强","id":646,"name":"酋雷姆","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["dragon","ice"],"gemTypes":["dragon","ice"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（水淹）","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["flooded"],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":28,"tier":"T2","tierLabel":"T2 针对补强","id":150,"name":"超梦","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["psychic"],"gemTypes":["psychic"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"主攻：方块首领 4 场","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":28,"blocCount":4},{"rank":29,"tier":"T2","tierLabel":"T2 针对补强","id":639,"name":"代拉基翁","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["rock","fighting"],"gemTypes":["rock","fighting"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"raid","sceneSummary":"主攻：打神兽 1 只 · 方块首领 3 场","bossTargets":[{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":["normal","dark"],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":30,"tier":"T2","tierLabel":"T2 针对补强","id":244,"name":"炎帝","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["fire"],"gemTypes":["fire"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：糖果塔 3 系","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["ice","bug","steel"],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":31,"tier":"T2","tierLabel":"T2 针对补强","id":647,"name":"凯路迪欧","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["water","fighting"],"gemTypes":["water","fighting"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"主攻：方块首领 5 场","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":5},{"rank":32,"tier":"T2","tierLabel":"T2 针对补强","id":64501,"name":"土地云（灵兽形态）","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["ground","flying"],"gemTypes":["ground","flying"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"raid","sceneSummary":"主攻：方块首领 3 场","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["electric"],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":33,"tier":"T2","tierLabel":"T2 针对补强","id":494,"name":"比克提尼","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["psychic","fire"],"gemTypes":["psychic","fire"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["ice","steel"],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":34,"tier":"T2","tierLabel":"T2 针对补强","id":385,"name":"基拉祈","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["steel","psychic"],"gemTypes":["steel","psychic"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["poison","fairy"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":35,"tier":"T2","tierLabel":"T2 针对补强","id":49303,"name":"阿尔宙斯（草）","rarity":4,"rarityName":"至尊","isMega":false,"isLegend":true,"isSupreme":true,"types":["grass"],"gemTypes":["grass"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["water","ground"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":36,"tier":"T2","tierLabel":"T2 针对补强","id":49315,"name":"阿尔宙斯（恶）","rarity":4,"rarityName":"至尊","isMega":false,"isLegend":true,"isSupreme":true,"types":["dark"],"gemTypes":["dark"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["psychic","ghost"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":37,"tier":"T2","tierLabel":"T2 针对补强","id":64801,"name":"美洛耶塔（舞步形态）","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["normal","fighting"],"gemTypes":["normal","fighting"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"raid","sceneSummary":"主攻：方块首领 3 场","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":3},{"rank":38,"tier":"T2","tierLabel":"T2 针对补强","id":386,"name":"代欧奇希斯","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["psychic"],"gemTypes":["psychic"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"raid","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":32,"blocCount":0},{"rank":39,"tier":"T2","tierLabel":"T2 针对补强","id":73811,"name":"超级拉帝欧斯","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["dragon","psychic"],"gemTypes":["dragon","psychic"],"gemTier":4,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"高耐久至尊 Mega 神兽 · 洞窟 / 糖果塔替补位","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":23,"blocCount":0},{"rank":40,"tier":"T2","tierLabel":"T2 针对补强","id":145,"name":"闪电鸟","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["electric","flying"],"gemTypes":["electric","flying"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":41,"tier":"T2","tierLabel":"T2 针对补强","id":381,"name":"拉帝欧斯","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["dragon","psychic"],"gemTypes":["dragon","psychic"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":42,"tier":"T2","tierLabel":"T2 针对补强","id":721,"name":"波尔凯尼恩","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["fire","water"],"gemTypes":["fire","water"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":43,"tier":"T2","tierLabel":"T2 针对补强","id":49201,"name":"谢米（天空形态）","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["grass","flying"],"gemTypes":["grass","flying"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":44,"tier":"T2","tierLabel":"T2 针对补强","id":64201,"name":"雷电云（灵兽形态）","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["electric","flying"],"gemTypes":["electric","flying"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":2},{"rank":45,"tier":"T3","tierLabel":"T3 深度替补","id":251,"name":"时拉比","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["psychic","grass"],"gemTypes":["psychic","grass"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["water"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":46,"tier":"T3","tierLabel":"T3 深度替补","id":492,"name":"谢米","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["grass"],"gemTypes":["grass"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["water"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":47,"tier":"T3","tierLabel":"T3 深度替补","id":716,"name":"哲尔尼亚斯","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["fairy"],"gemTypes":["fairy"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["dragon"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":48,"tier":"T3","tierLabel":"T3 深度替补","id":719,"name":"蒂安希","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["rock","fairy"],"gemTypes":["rock","fairy"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["dragon"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":49,"tier":"T3","tierLabel":"T3 深度替补","id":49307,"name":"阿尔宙斯（毒）","rarity":4,"rarityName":"至尊","isMega":false,"isLegend":true,"isSupreme":true,"types":["poison"],"gemTypes":["poison"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["fairy"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":50,"tier":"T3","tierLabel":"T3 深度替补","id":49308,"name":"阿尔宙斯（地面）","rarity":4,"rarityName":"至尊","isMega":false,"isLegend":true,"isSupreme":true,"types":["ground"],"gemTypes":["ground"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["electric"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":51,"tier":"T3","tierLabel":"T3 深度替补","id":49310,"name":"阿尔宙斯（超能力）","rarity":4,"rarityName":"至尊","isMega":false,"isLegend":true,"isSupreme":true,"types":["psychic"],"gemTypes":["psychic"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["fighting"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":52,"tier":"T3","tierLabel":"T3 深度替补","id":49316,"name":"阿尔宙斯（钢）","rarity":4,"rarityName":"至尊","isMega":false,"isLegend":true,"isSupreme":true,"types":["steel"],"gemTypes":["steel"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["fairy"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":53,"tier":"T3","tierLabel":"T3 深度替补","id":649,"name":"盖诺赛克特","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["bug","steel"],"gemTypes":["bug","steel"],"gemTier":3,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T1×1）","bossTargets":[{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":54,"tier":"T3","tierLabel":"T3 深度替补","id":243,"name":"雷公","rarity":3,"rarityName":"传说","isMega":false,"isLegend":true,"isSupreme":false,"types":["electric"],"gemTypes":["electric"],"gemTier":3,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":55,"tier":"T3","tierLabel":"T3 深度替补","id":49306,"name":"阿尔宙斯（格斗）","rarity":4,"rarityName":"至尊","isMega":false,"isLegend":true,"isSupreme":true,"types":["fighting"],"gemTypes":["fighting"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"raid","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":1},{"rank":56,"tier":"T3","tierLabel":"T3 深度替补","id":73801,"name":"超级拉帝亚斯","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["dragon","psychic"],"gemTypes":["dragon","psychic"],"gemTier":4,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"高耐久至尊 Mega 神兽 · 洞窟 / 糖果塔替补位","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0}],"mega":[{"rank":1,"tier":"T0","tierLabel":"T0 核心必练","id":73831,"name":"原始固拉多","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["ground","fire"],"gemTypes":["ground","fire"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（T0×2/T1×1） · 洞窟（水淹/火山/水晶 等6主题） · 联盟 1 区","bossTargets":[{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":485,"name":"席多蓝恩","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":2,"t1BossCount":1,"t2BossCount":1,"caveThemes":["flooded","volcanic","crystal","shadowy","ancient","tunnels"],"candyTypes":["fire","electric","grass","ice","poison","bug","rock","ghost","steel","fairy"],"leagueRegions":["kalos"],"shieldRank":6,"blocCount":2},{"rank":2,"tier":"T0","tierLabel":"T0 核心必练","id":72481,"name":"超级班基拉斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["rock","dark"],"gemTypes":["rock","dark"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×5/T1×7） · 洞窟（幽暗） · 联盟 2 区","bossTargets":[{"id":73841,"name":"超级烈空坐","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["C6"]},{"id":250,"name":"凤王","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":384,"name":"烈空坐","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":643,"name":"莱希拉姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":487,"name":"骑拉帝纳","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":48701,"name":"骑拉帝纳（起源形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":386,"name":"代欧奇希斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":720,"name":"胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":249,"name":"洛奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":145,"name":"闪电鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":642,"name":"雷电云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64201,"name":"雷电云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":144,"name":"急冻鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":146,"name":"火焰鸟","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":480,"name":"由克希","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":481,"name":"艾姆利多","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":482,"name":"亚克诺姆","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":5,"t1BossCount":7,"t2BossCount":11,"caveThemes":["shadowy"],"candyTypes":["fire","flying","psychic","ghost"],"leagueRegions":["kanto","johto"],"shieldRank":19,"blocCount":0},{"rank":3,"tier":"T0","tierLabel":"T0 核心必练","id":72141,"name":"超级赫拉克罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["bug","fighting"],"gemTypes":["bug","fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×5/T1×2） · 洞窟（水淹/火山/水晶） · 联盟 1 区","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":64602,"name":"焰白酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":483,"name":"帝牙卢卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":491,"name":"达克莱伊","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":5,"t1BossCount":2,"t2BossCount":3,"caveThemes":["flooded","volcanic","crystal"],"candyTypes":["normal","grass","ice","rock","dark","steel"],"leagueRegions":["unova"],"shieldRank":3,"blocCount":1},{"rank":4,"tier":"T0","tierLabel":"T0 核心必练","id":73821,"name":"原始盖欧卡","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["water"],"gemTypes":["water"],"gemTier":4,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1/T1×2） · 洞窟（火山/水晶/远古 等4主题） · 联盟 3 区","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":244,"name":"炎帝","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":494,"name":"比克提尼","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":2,"t2BossCount":2,"caveThemes":["volcanic","crystal","ancient","tunnels"],"candyTypes":["fire","ground","rock"],"leagueRegions":["hoenn","sinnoh","unova"],"shieldRank":5,"blocCount":4},{"rank":5,"tier":"T0","tierLabel":"T0 核心必练","id":71501,"name":"超级超梦X","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["psychic","fighting"],"gemTypes":["psychic","fighting"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（T0×1/T1×1） · 洞窟（水淹/水晶/幽暗 等5主题） · 糖果塔 7 系","bossTargets":[{"id":646,"name":"酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":486,"name":"雷吉奇卡斯","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":1,"t2BossCount":0,"caveThemes":["flooded","crystal","shadowy","ancient","tunnels"],"candyTypes":["normal","ice","fighting","poison","rock","dark","steel"],"leagueRegions":[],"shieldRank":2,"blocCount":3},{"rank":6,"tier":"T0","tierLabel":"T0 核心必练","id":74451,"name":"超级烈咬陆鲨","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["dragon","ground"],"gemTypes":["dragon","ground"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×2 · T0×1/T1×3） · 洞窟（水淹/火山/水晶 等4主题） · 联盟 1 区","bossTargets":[{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":243,"name":"雷公","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":2,"t0BossCount":1,"t1BossCount":3,"t2BossCount":1,"caveThemes":["flooded","volcanic","crystal","shadowy"],"candyTypes":["fire","electric","poison","rock","dragon"],"leagueRegions":["sinnoh"],"shieldRank":13,"blocCount":0},{"rank":7,"tier":"T0","tierLabel":"T0 核心必练","id":73761,"name":"超级巨金怪","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["steel","psychic"],"gemTypes":["steel","psychic"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2） · 洞窟（水淹/幽暗/远古 等4主题） · 联盟 1 区","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":64601,"name":"暗黑酋雷姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":716,"name":"哲尔尼亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":0,"t2BossCount":1,"caveThemes":["flooded","shadowy","ancient","tunnels"],"candyTypes":["fighting","poison","fairy"],"leagueRegions":["kalos"],"shieldRank":null,"blocCount":0},{"rank":8,"tier":"T0","tierLabel":"T0 核心必练","id":74601,"name":"超级暴雪王","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"isSupreme":false,"types":["grass","ice"],"gemTypes":["grass","ice"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×2） · 洞窟（水淹/火山/远古） · 糖果塔 3 系","bossTargets":[{"id":73821,"name":"原始盖欧卡","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":382,"name":"盖欧卡","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":645,"name":"土地云","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64501,"name":"土地云（灵兽形态）","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":718,"name":"基格尔德","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":2,"t2BossCount":3,"caveThemes":["flooded","volcanic","ancient"],"candyTypes":["water","ground","dragon"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":9,"tier":"T1","tierLabel":"T1 多队扩充","id":73841,"name":"超级烈空坐","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["dragon","flying"],"gemTypes":["dragon","flying"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1/T1×1） · 洞窟（水淹/远古/隧道） · 糖果塔 5 系","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5"]},{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":1,"t2BossCount":1,"caveThemes":["flooded","ancient","tunnels"],"candyTypes":["grass","fighting","ground","bug","dragon"],"leagueRegions":[],"shieldRank":7,"blocCount":1},{"rank":10,"tier":"T1","tierLabel":"T1 多队扩充","id":71811,"name":"超级电龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["electric","dragon"],"gemTypes":["electric","dragon"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（T0×1） · 洞窟（水淹/隧道） · 破盾主力 #15","bossTargets":[{"id":717,"name":"伊裴尔塔尔","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":721,"name":"波尔凯尼恩","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":245,"name":"水君","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":641,"name":"龙卷云","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":64101,"name":"龙卷云（灵兽形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":4,"caveThemes":["flooded","tunnels"],"candyTypes":[],"leagueRegions":[],"shieldRank":15,"blocCount":2},{"rank":11,"tier":"T1","tierLabel":"T1 多队扩充","id":70801,"name":"超级呆壳兽","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"isSupreme":false,"types":["water","psychic"],"gemTypes":["water","psychic"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×1） · 洞窟（火山/远古/隧道）","bossTargets":[{"id":73831,"name":"原始固拉多","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]}],"megaBossCount":1,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":["volcanic","ancient","tunnels"],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":12,"tier":"T1","tierLabel":"T1 多队扩充","id":72121,"name":"超级巨钳螳螂","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["bug","steel"],"gemTypes":["bug","steel"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×1） · 洞窟（幽暗）","bossTargets":[{"id":71502,"name":"超级超梦Y","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":150,"name":"超梦","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":72001,"name":"解放胡帕","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":648,"name":"美洛耶塔","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":251,"name":"时拉比","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":151,"name":"梦幻","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":488,"name":"克雷色利亚","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":1,"t2BossCount":4,"caveThemes":["shadowy"],"candyTypes":["fairy"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":13,"tier":"T1","tierLabel":"T1 多队扩充","id":72821,"name":"超级沙奈朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["psychic","fairy"],"gemTypes":["psychic","fairy"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×3 · T0×1/T1×3） · 破盾主力 #16","bossTargets":[{"id":71501,"name":"超级超梦X","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":73811,"name":"超级拉帝欧斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":73801,"name":"超级拉帝亚斯","prio":"T1","isMegaBoss":true,"modes":["E5","C6"]},{"id":381,"name":"拉帝欧斯","prio":"T1","isMegaBoss":false,"modes":["E5"]},{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":3,"t0BossCount":1,"t1BossCount":3,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":16,"blocCount":0},{"rank":14,"tier":"T1","tierLabel":"T1 多队扩充","id":72081,"name":"超级大钢蛇","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["steel","ground"],"gemTypes":["steel","ground"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（含 Mega×1 · T0×2/T1×1） · 糖果塔 4 系","bossTargets":[{"id":77191,"name":"超级蒂安希","prio":"T0","isMegaBoss":true,"modes":["E5","C6"]},{"id":644,"name":"捷克罗姆","prio":"T0","isMegaBoss":false,"modes":["E5"]},{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":1,"t0BossCount":2,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":["electric","poison","rock","fairy"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":15,"tier":"T1","tierLabel":"T1 多队扩充","id":74751,"name":"超级艾路雷朵","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["psychic","fighting"],"gemTypes":["psychic","fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（T1×1） · 洞窟（水晶） · 糖果塔 4 系","bossTargets":[{"id":639,"name":"代拉基翁","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":0,"caveThemes":["crystal"],"candyTypes":["normal","ice","rock","steel"],"leagueRegions":[],"shieldRank":18,"blocCount":0},{"rank":16,"tier":"T1","tierLabel":"T1 多队扩充","id":71301,"name":"超级暴鲤龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["water","dark"],"gemTypes":["water","dark"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（火山/水晶） · 糖果塔 3 系","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["volcanic","crystal"],"candyTypes":["psychic","ghost","dragon"],"leagueRegions":[],"shieldRank":27,"blocCount":0},{"rank":17,"tier":"T1","tierLabel":"T1 多队扩充","id":71502,"name":"超级超梦Y","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["psychic"],"gemTypes":["psychic"],"gemTier":4,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"主攻：打神兽 1 只 · 破盾主力 #1","bossTargets":[{"id":64801,"name":"美洛耶塔（舞步形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":["fighting"],"leagueRegions":[],"shieldRank":1,"blocCount":3},{"rank":18,"tier":"T1","tierLabel":"T1 多队扩充","id":70062,"name":"超级喷火龙Y","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["fire","flying"],"gemTypes":["fire","flying"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：打神兽 4 只 · 洞窟（水晶）","bossTargets":[{"id":492,"name":"谢米","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":385,"name":"基拉祈","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":49201,"name":"谢米（天空形态）","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":638,"name":"勾帕路翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":4,"caveThemes":["crystal"],"candyTypes":[],"leagueRegions":[],"shieldRank":25,"blocCount":0},{"rank":19,"tier":"T1","tierLabel":"T1 多队扩充","id":72571,"name":"超级火焰鸡","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["fire","fighting"],"gemTypes":["fire","fighting"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：打神兽 1 只 · 糖果塔 6 系","bossTargets":[{"id":378,"name":"雷吉艾斯","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":["normal","grass","ice","bug","dark","steel"],"leagueRegions":[],"shieldRank":22,"blocCount":0},{"rank":20,"tier":"T2","tierLabel":"T2 针对补强","id":74481,"name":"超级路卡利欧","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["fighting","steel"],"gemTypes":["fighting","steel"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：打神兽 1 只 · 联盟 1 区 · 糖果塔 5 系","bossTargets":[{"id":377,"name":"雷吉洛克","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":["normal","ice","rock","dark","steel"],"leagueRegions":["hoenn"],"shieldRank":null,"blocCount":0},{"rank":21,"tier":"T2","tierLabel":"T2 针对补强","id":77191,"name":"超级蒂安希","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["rock","fairy"],"gemTypes":["rock","fairy"],"gemTier":4,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：糖果塔 4 系","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["fire","flying","bug","dragon"],"leagueRegions":[],"shieldRank":24,"blocCount":0},{"rank":22,"tier":"T2","tierLabel":"T2 针对补强","id":70031,"name":"超级妙蛙花","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["grass","poison"],"gemTypes":["grass","poison"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：打高优神兽（T1×1） · 洞窟（水淹）","bossTargets":[{"id":647,"name":"凯路迪欧","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":0,"caveThemes":["flooded"],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":23,"tier":"T2","tierLabel":"T2 针对补强","id":72601,"name":"超级巨沼怪","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["water","ground"],"gemTypes":["water","ground"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：打高优神兽（T1×1） · 糖果塔 4 系","bossTargets":[{"id":485,"name":"席多蓝恩","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":["fire","electric","poison","steel"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":24,"tier":"T2","tierLabel":"T2 针对补强","id":73731,"name":"超级暴飞龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["dragon","flying"],"gemTypes":["dragon","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（远古）","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["ancient"],"candyTypes":["fighting"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":25,"tier":"T2","tierLabel":"T2 针对补强","id":72541,"name":"超级蜥蜴王","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["grass","dragon"],"gemTypes":["grass","dragon"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T0×1）","bossTargets":[{"id":383,"name":"固拉多","prio":"T0","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":1,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["water"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":26,"tier":"T2","tierLabel":"T2 针对补强","id":71271,"name":"超级凯罗斯","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["bug","flying"],"gemTypes":["bug","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：打神兽 1 只 · 糖果塔 3 系","bossTargets":[{"id":640,"name":"毕力吉翁","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":["grass","fighting","bug"],"leagueRegions":[],"shieldRank":26,"blocCount":0},{"rank":27,"tier":"T2","tierLabel":"T2 针对补强","id":70091,"name":"超级水箭龟","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["water"],"gemTypes":["water"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"cave","sceneSummary":"主攻：洞窟（火山）","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":["volcanic"],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":28,"tier":"T2","tierLabel":"T2 针对补强","id":73541,"name":"超级诅咒娃娃","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"isSupreme":false,"types":["ghost"],"gemTypes":["ghost"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"raid","sceneSummary":"主攻：打神兽 1 只 · 破盾主力 #17","bossTargets":[{"id":380,"name":"拉帝亚斯","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":1,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":17,"blocCount":0},{"rank":29,"tier":"T2","tierLabel":"T2 针对补强","id":70651,"name":"超级胡地","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["psychic"],"gemTypes":["psychic"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"主攻：破盾主力 #8","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":8,"blocCount":0},{"rank":30,"tier":"T2","tierLabel":"T2 针对补强","id":70941,"name":"超级耿鬼","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["ghost","poison"],"gemTypes":["ghost","poison"],"gemTier":2,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"主攻：破盾主力 #11","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":11,"blocCount":0},{"rank":31,"tier":"T2","tierLabel":"T2 针对补强","id":73061,"name":"超级波士可多拉","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["steel"],"gemTypes":["steel"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：打高优神兽（T1×1）","bossTargets":[{"id":719,"name":"蒂安希","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":["ice","fairy"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":32,"tier":"T3","tierLabel":"T3 深度替补","id":70061,"name":"超级喷火龙X","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["fire","dragon"],"gemTypes":["fire","dragon"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：糖果塔 3 系","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["grass","bug","steel"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":33,"tier":"T3","tierLabel":"T3 深度替补","id":74281,"name":"超级长耳兔","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"isSupreme":false,"types":["normal","fighting"],"gemTypes":["normal","fighting"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"主攻：糖果塔 3 系","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["normal","rock","dark"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":34,"tier":"T3","tierLabel":"T3 深度替补","id":73341,"name":"超级七夕青鸟","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"isSupreme":false,"types":["dragon","fairy"],"gemTypes":["dragon","fairy"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"boss","sceneSummary":"主攻：打高优神兽（T1×1）","bossTargets":[{"id":484,"name":"帕路奇亚","prio":"T1","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":1,"t2BossCount":0,"caveThemes":[],"candyTypes":["dragon"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":35,"tier":"T3","tierLabel":"T3 深度替补","id":71421,"name":"超级化石翼龙","rarity":2,"rarityName":"稀有","isMega":true,"isLegend":false,"isSupreme":false,"types":["rock","flying"],"gemTypes":["rock","flying"],"gemTier":2,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["fighting","bug"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":36,"tier":"T3","tierLabel":"T3 深度替补","id":73591,"name":"超级阿勃梭鲁","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"isSupreme":false,"types":["dark"],"gemTypes":["dark"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["psychic","ghost"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":37,"tier":"T3","tierLabel":"T3 深度替补","id":73811,"name":"超级拉帝欧斯","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["dragon","psychic"],"gemTypes":["dragon","psychic"],"gemTier":4,"flavor":"涩(特攻)","primaryFocus":"raid","sceneSummary":"高耐久至尊 Mega 神兽 · 洞窟 / 糖果塔替补位","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":23,"blocCount":0},{"rank":38,"tier":"T3","tierLabel":"T3 深度替补","id":73231,"name":"超级喷火驼","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"isSupreme":false,"types":["fire","ground"],"gemTypes":["fire","ground"],"gemTier":1,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"主攻：打神兽 2 只","bossTargets":[{"id":379,"name":"雷吉斯奇鲁","prio":"T2","isMegaBoss":false,"modes":["E5"]},{"id":649,"name":"盖诺赛克特","prio":"T2","isMegaBoss":false,"modes":["E5"]}],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":2,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":39,"tier":"T3","tierLabel":"T3 深度替补","id":73031,"name":"超级大嘴娃","rarity":1,"rarityName":"罕见","isMega":true,"isLegend":false,"isSupreme":false,"types":["steel","fairy"],"gemTypes":["steel","fairy"],"gemTier":1,"flavor":"辣(物攻)","primaryFocus":"candy","sceneSummary":"泛用补位主力","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":["dragon"],"leagueRegions":[],"shieldRank":null,"blocCount":0},{"rank":40,"tier":"T3","tierLabel":"T3 深度替补","id":73801,"name":"超级拉帝亚斯","rarity":4,"rarityName":"至尊","isMega":true,"isLegend":true,"isSupreme":true,"types":["dragon","psychic"],"gemTypes":["dragon","psychic"],"gemTier":4,"flavor":"涩(特攻)","primaryFocus":"boss","sceneSummary":"高耐久至尊 Mega 神兽 · 洞窟 / 糖果塔替补位","bossTargets":[],"megaBossCount":0,"t0BossCount":0,"t1BossCount":0,"t2BossCount":0,"caveThemes":[],"candyTypes":[],"leagueRegions":[],"shieldRank":null,"blocCount":0}]}};
  /* GROWTH_PROGRESSION_V06292_END */
