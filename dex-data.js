// Complete Pokédex Completion Metadata (Gen 1-6: #1-#721) for Poke'Catch v0.6.292
// Covers: Chinese names, evolution/breeding chains, wild spawn maps, weather & time-of-day recommendations, quests/fossils/legendaries
window.POKECATCH_DEX_DATA = {
  regions: [
    { id: "kanto", name: "关都地区", start: 1, end: 151 },
    { id: "johto", name: "城都地区", start: 152, end: 251 },
    { id: "hoenn", name: "丰缘地区", start: 252, end: 386 },
    { id: "sinnoh", name: "神奥地区", start: 387, end: 493 },
    { id: "unova", name: "合众地区", start: 494, end: 649 },
    { id: "kalos", name: "卡洛斯地区", start: 650, end: 721 }
  ],

  // Special & detailed acquisition rules by Dex ID (used to give exact map, weather, time, or evo/breed instructions)
  // type: 'evo' | 'breed' | 'wild' | 'quest' | 'fossil' | 'casino' | 'legendary' | 'roam'
  entries: {
    137: { name: "多边兽", type: "casino", reg: "kanto", map: "关都 · 玉虹市游乐厅 (600 代币) / 神奥 · 帷幕市赠礼", weather: "全天气", time: "游乐厅兑换或剧情赠礼，不可孵蛋（柏青哥累计 25,000 币必得异色）" },
    201: { name: "未知图腾", type: "wild", reg: "johto", map: "城都·阿露福遗迹 / 神奥·随意遗迹（全 28 形态）", weather: "U–X 雨天/雷暴；Y/Z/!/? 雷暴专属", time: "A–O 基础（K–O 限白天），P–T 夜晚；v0.6.251 起任意字母均计入城都图鉴物种" },
    233: { name: "多边兽２型", type: "casino", reg: "johto", map: "城都 · 满金市游乐厅 (Casino de Doublonville · 2,400 代币兑换)", weather: "全天气", time: "游乐厅兑换（柏青哥累计 50,000 币必得异色）" },
    // --- Hoenn (#252-#386) ---
    276: { name: "傲骨燕", type: "wild", reg: "hoenn", map: "104号道路 / 橙华森林 (Route 104 / Bois Clémenti)", weather: "微风 (Light Breeze) 提升飞行系", time: "白天 / 早晨 (8:00–20:00)" },
    277: { name: "大王燕", type: "evo", reg: "hoenn", from: 276, method: "由 傲骨燕 (#276) Lv.22 进化（或 115号道路 野外遇敌）" },
    286: { name: "斗笠菇", type: "evo", reg: "hoenn", from: 285, method: "由 蘑蘑菇 (#285) Lv.23 升级进化" },
    291: { name: "铁面忍者", type: "evo", reg: "hoenn", from: 290, method: "由 土居忍士 (#290) Lv.20 升级进化" },
    292: { name: "脱壳忍者", type: "evo", reg: "hoenn", from: 290, method: "由 土居忍士 (#290) Lv.20 配合蜕壳 (shed-shell) 进化衍生获得" },
    298: { name: "露力丽", type: "breed", reg: "hoenn", from: 183, altFrom: 184, method: "将 玛力露 (#183) 或 玛力露丽 (#184) + 百变怪放入培育屋孵蛋" },
    326: { name: "噗噗猪", type: "evo", reg: "hoenn", from: 325, method: "由 跳跳猪 (#325) Lv.32 升级进化" },
    337: { name: "月石", type: "wild", reg: "hoenn", map: "流星瀑布 (Chutes Météore)", weather: "全天气（洞窟内不受天气影响）", time: "夜晚 (20:00–8:00) 概率更高 / 洞窟常驻" },
    360: { name: "小果然", type: "breed", reg: "hoenn", from: 202, method: "将 果然翁 (#202) + 百变怪放入培育屋孵蛋" },
    380: { name: "拉帝亚斯", type: "roam", reg: "hoenn", map: "丰缘游走神兽 / 丰缘神兽区", weather: "微风 (Light Breeze) 利好龙系", time: "仅在线活跃时刷新（游走 4% 捕率 / 15 分钟）" },
    381: { name: "拉帝欧斯", type: "roam", reg: "hoenn", map: "丰缘游走神兽 / 丰缘神兽区", weather: "微风 (Light Breeze) 利好龙系", time: "仅在线活跃时刷新（游走 4% 捕率 / 15 分钟）" },
    384: { name: "烈空坐", type: "legendary", reg: "hoenn", map: "天空之柱 / 丰缘神兽区", weather: "全天气", time: "在线挑战（攻略推荐冰/岩主力 6 人队）" },
    385: { name: "基拉祈", type: "legendary", reg: "hoenn", map: "丰缘幻之神兽区", weather: "全天气", time: "在线挑战（火/地面系主力）" },
    386: { name: "代欧奇希斯", type: "legendary", reg: "hoenn", map: "丰缘神兽区（诞生之岛，每周一 UTC 轮换形态）", weather: "全天气", time: "在线挑战（夜晚 20:00–8:00 恶系 ×1.1；通关精英 V 后每周开放当周形态异色团本）" },

    // --- Sinnoh (#387-#493) ---
    389: { name: "土台龟", type: "evo", reg: "sinnoh", from: 388, method: "由 树林龟 (#388) Lv.32 升级进化" },
    406: { name: "含羞苞", type: "breed", reg: "sinnoh", from: 315, altFrom: 407, method: "将 毒蔷薇 (#315) 或 罗丝雷朵 (#407) + 百变怪孵蛋（或 204号道路 白天刷）" },
    421: { name: "樱花儿", type: "evo", reg: "sinnoh", from: 420, method: "由 樱花宝 (#420) Lv.25 升级进化；晴天形态 (#42101) 于大晴天在神奥甜甜蜜树遭遇（v0.6.24）" },
    428: { name: "长耳兔", type: "evo", reg: "sinnoh", from: 427, method: "由 卷卷耳 (#427) 亲密度 / 升级进化（可喂安抚之铃或带队升级）" },
    433: { name: "铃铛响", type: "breed", reg: "sinnoh", from: 358, method: "将 风铃铃 (#358) + 百变怪放入培育屋孵蛋（或 天冠山 刷）" },
    439: { name: "魔尼尼", type: "breed", reg: "sinnoh", from: 122, method: "将 魔墙人偶 (#122) + 百变怪放入培育屋孵蛋" },
    442: {
      name: "花岩怪",
      type: "quest",
      reg: "sinnoh",
      map: "神奥 第52章「铺石徽章」· 灵魂之塔 (Tour Sacrée)",
      weather: "全天气",
      time: "夜晚 (20:00–08:00) 触发唯一遭遇（需先集齐 16 只幽灵系 + 108 颗灵魂）",
      reqGhostIds: [92, 93, 94, 200, 429, 302, 353, 354, 355, 356, 477, 292, 425, 426, 478, 479],
      steps: [
        "① 先将全部 16 只幽灵系宝可梦录入图鉴：鬼斯、鬼斯通、耿鬼、梦妖、梦妖魔、勾魂眼、怨影娃娃、诅咒娃娃、夜巡灵、彷徨夜灵、黑夜魔灵、脱壳忍者、飘飘球、随风球、雪妖女、洛托姆（必须先完成 #479 洛托姆）。",
        "② 集齐 16 只幽灵系后，在神奥地区击败野生幽灵系宝可梦有 20% 概率掉落道具「灵魂 (Âme)」，累计刷满 108 颗（推荐第 50 章森之洋馆或第 52 章迷失塔挂机速刷）。",
        "③ 凑齐 108 颗灵魂后，在夜晚 (20:00–08:00) 进入神奥第 52 章「铺石徽章 (Badge Pavé)」，通过迷失塔后即在「灵魂之塔 (Tour Sacrée)」触发 Lv.30 花岩怪唯一遭遇（捕获率 13，捕获后也可在培育屋孵蛋）。"
      ]
    },
    452: { name: "龙王蝎", type: "evo", reg: "sinnoh", from: 451, method: "由 钳尾蝎 (#451) Lv.40 升级进化" },
    466: { name: "电击魔兽", type: "evo", reg: "sinnoh", from: 125, method: "由 电击兽 (#125) 使用电力增幅器 (electirizer) 进化" },
    469: { name: "远古巨蜓", type: "evo", reg: "sinnoh", from: 193, method: "由 蜻蜻蜓 (#193) 升级进化" },
    474: { name: "多边兽乙型", type: "casino", reg: "sinnoh", map: "神奥 · 帷幕市游乐厅 (Casino de Voilaroc · 3,000 代币兑换)", weather: "全天气", time: "游乐厅限定，不可孵蛋（v0.6.292 无 233→474 进化路径；柏青哥累计 100,000 币必得异色）" },
    479: {
      name: "洛托姆",
      type: "quest",
      reg: "sinnoh",
      map: "神奥 第50章「森林徽章」· 森之洋馆电视机 (Télé du Vieux Château)",
      weather: "全天气",
      time: "夜晚 (20:00–08:00) 触发电视机唯一遭遇（同图夜晚野外也有 5% 权重）",
      steps: [
        "① 在夜晚 (20:00–08:00) 进入神奥第 50 章「森林徽章 (Badge Forêt)」，推进至「森之洋馆 (Vieux Château)」（夜晚野外池本身有 5% 权重遇敌洛托姆）。",
        "② 走完森之洋馆路线后自动触发静态节点「森之洋馆电视机 (Télé du Vieux Château)」，固定遭遇 Lv.20 洛托姆（捕获率 13，唯一事件；完成后白天森之洋馆也会保留 1% 极低遇敌权重）。",
        "③ 捕获本体后，可在以下章节顺手解锁 5 种家电形态：旋转(电/飞) 第50章山谷发电厂 · 清洗(电/水，推图/联盟主力) 第53章213号道路 · 切割(电/草) 第53章豪宅后院 · 结冰(电/冰，限夜晚) 第56章217号道路 · 加热(电/火) 第66章227号道路。"
      ]
    },
    480: { name: "由克希", type: "legendary", reg: "sinnoh", map: "睿智湖 / 神奥神兽区", weather: "全天气", time: "在线挑战（恶系免疫超能，夜晚 ×1.1）" },
    482: { name: "亚克诺姆", type: "legendary", reg: "sinnoh", map: "立志湖 / 神奥神兽区", weather: "全天气", time: "在线挑战（班基拉斯 + 三首恶龙核心，夜晚 ×1.1）" },
    483: { name: "帝牙卢卡", type: "legendary", reg: "sinnoh", map: "枪之柱 / 神奥神兽区", weather: "全天气", time: "仅限白天 (08:00–20:00) 开放（固拉多 + 凤王 + 巨金怪）" },
    484: { name: "帕路奇亚", type: "legendary", reg: "sinnoh", map: "枪之柱 / 神奥神兽区", weather: "全天气", time: "仅限夜晚 (20:00–08:00) 开放（沙奈朵 + 卡比兽 + 雷吉奇卡斯）" },
    485: { name: "席多蓝恩", type: "legendary", reg: "sinnoh", map: "严酷山 (Mont Abrupt) 神兽区", weather: "全天气", time: "在线挑战（地面系 ×4 弱点，固拉多/烈咬陆鲨/超甲狂犀）" },
    486: { name: "雷吉奇卡斯", type: "legendary", reg: "sinnoh", map: "雪峰神殿（需集齐三神柱开门）", weather: "全天气", time: "在线挑战（格斗/高物防岩石钢系）" },
    487: { name: "骑拉帝纳", type: "legendary", reg: "sinnoh", map: "毁坏的世界 / 送泉神兽区", weather: "全天气", time: "在线挑战（一般系免疫幽灵，卡比兽/雷吉奇卡斯）" },
    488: { name: "克雷色利亚", type: "legendary", reg: "sinnoh", map: "满月岛 / 神奥神兽区（非游走神兽）", weather: "全天气", time: "仅限「满月」夜晚 (20:00–08:00) 开放（恶/幽灵 ×1.1）" },
    489: { name: "霏欧纳", type: "breed", reg: "sinnoh", from: 490, method: "将 玛纳霏 (#490) + 百变怪放入培育屋直接孵蛋获得！" },
    491: { name: "达克莱伊", type: "legendary", reg: "sinnoh", map: "新月岛 / 神奥幻之神兽区", weather: "全天气", time: "仅限「新月」夜晚 (20:00–08:00) 开放（格斗/妖精/虫系克制）" },
    492: { name: "谢米", type: "legendary", reg: "sinnoh", map: "花之乐园 / 神奥神兽区", weather: "晴天 / 全天气", time: "陆上形态仅限夜晚 (20:00–08:00) / 天空形态仅限白天 (08:00–20:00)" },
    493: { name: "阿尔宙斯", type: "legendary", reg: "sinnoh", map: "创世神殿（世界 Boss · 每周五 18:00 巴黎时间破盾）", weather: "全天气", time: "破盾后 24 小时捕获窗口（1% 捕率；高阶主力 + 格斗系）" },

    // --- Unova (#494-#649) ---
    494: { name: "比克提尼", type: "legendary", reg: "unova", map: "自由庭园岛 / 合众幻之神兽区", weather: "全天气", time: "在线挑战（水/地/岩/恶系克制）" },
    497: { name: "君主蛇", type: "evo", reg: "unova", from: 496, method: "由 青藤蛇 (#496) Lv.36 升级进化" },
    499: { name: "炒炒猪", type: "evo", reg: "unova", from: 498, method: "由 暖暖猪 (#498) Lv.17 升级进化" },
    500: { name: "炎武王", type: "evo", reg: "unova", from: 499, method: "由 炒炒猪 (#499) Lv.36 升级进化" },
    501: { name: "水水獭", type: "breed", reg: "unova", from: 503, method: "将 大剑鬼 (#503) + 百变怪放入培育屋孵蛋获得！" },
    502: { name: "双刃丸", type: "evo", reg: "unova", from: 501, altFrom: 503, method: "先由 大剑鬼 (#503) 孵出 水水獭 (#501)，再升至 Lv.17 进化" },
    517: { name: "食梦梦", type: "wild", reg: "unova", map: "梦的遗址 (Vestiges du Rêve)", weather: "全天气", time: "夜晚 (20:00–8:00) 遇敌更佳，配合 Enigma Berry (×3 效果)" },
    518: { name: "梦梦蚀", type: "evo", reg: "unova", from: 517, method: "抓到 食梦梦 (#517) 后使用 月之石 (Moon Stone) 进化" },
    528: { name: "心蝙蝠", type: "evo", reg: "unova", from: 527, method: "由 滚滚蝙蝠 (#527) 亲密度 / 升级进化" },
    529: { name: "螺钉地鼠", type: "wild", reg: "unova", map: "地下水脉之穴 (Veine Souterraine)", weather: "全天气（室内洞窟）", time: "全时段（洞窟内不受时间影响，建议吃 Enigma Berry）" },
    530: { name: "龙头地鼠", type: "evo", reg: "unova", from: 529, method: "抓到 螺钉地鼠 (#529) 后 Lv.31 升级进化" },
    531: { name: "差不多娃娃", type: "wild", reg: "unova", map: "梦的遗址 / 矢车森林 / 合众草丛 (Route 1–3)", weather: "晴天 / 全天气（稀有遇敌）", time: "全时段（建议叠加 Enigma Berry (×3 效果) + Nanab Berry (×2 效果)）" },
    540: { name: "虫宝包", type: "wild", reg: "unova", map: "矢车森林 (Forêt d'Empoigne)", weather: "晴天 (Sun) 利好草/虫系", time: "白天 / 早晨 (8:00–20:00)" },
    541: { name: "宝包茧", type: "evo", reg: "unova", from: 540, method: "由 虫宝包 (#540) Lv.20 升级进化" },
    542: { name: "保姆虫", type: "evo", reg: "unova", from: 541, method: "由 宝包茧 (#541) 亲密度 / 升级进化" },
    543: { name: "百足蜈蚣", type: "wild", reg: "unova", map: "矢车森林 (Forêt d'Empoigne)", weather: "雨天 / 全天气", time: "全时段（与虫宝包同图可一起刷！）" },
    544: { name: "车轮球", type: "evo", reg: "unova", from: 543, method: "由 百足蜈蚣 (#543) Lv.22 升级进化" },
    545: { name: "蜈蚣王", type: "evo", reg: "unova", from: 544, method: "由 车轮球 (#544) Lv.30 升级进化" },
    550: { name: "野蛮鲈鱼", type: "wild", reg: "unova", map: "合众水域及洞窟水域（蓝条纹 / 红条纹双形态）", weather: "雨天提升水系（洞窟内亦按昼夜区分形态）", time: "白天 (08:00–20:00) 蓝条纹 / 夜晚 (20:00–08:00) 红条纹（v0.6.26 起洞窟同步生效）" },
    556: { name: "沙铃仙人掌", type: "casino", reg: "unova", map: "合众 · 雷文市游乐厅 (1,000 代币) / 卡洛斯 · 朋友狩猎 (草系日)", weather: "全天气（不可孵蛋）", time: "雷文市游乐厅随时可兑换；通关卡洛斯后朋友狩猎基础池亦可遭遇（柏青哥 150,000 币必得异色）" },
    558: { name: "岩殿居蟹", type: "evo", reg: "unova", from: 557, method: "由 石居蟹 (#557) Lv.34 升级进化" },
    564: { name: "原盖海龟", type: "fossil", reg: "unova", map: "古代城堡 / 七宝市博物馆 (Musée de Maillard)", weather: "全天气", time: "获取背盖化石 (Cover Fossil) 复活（或玩家交易）" },
    565: { name: "肋骨海龟", type: "evo", reg: "unova", from: 564, method: "由 原盖海龟 (#564) Lv.37 升级进化" },
    585: { name: "四季鹿", type: "wild", reg: "unova", map: "6号道路 / 7号道路 (Route 6 / Route 7)", weather: "晴天 / 全天气", time: "全时段（注意基础编号 #585 为春季形态，或通过孵蛋/6号道路刷取）" },
    586: { name: "萌芽鹿", type: "evo", reg: "unova", from: 585, method: "由 四季鹿 (#585) Lv.34 升级进化" },
    587: { name: "电飞鼠", type: "wild", reg: "unova", map: "5号道路 / 6号道路 / 7号道路 (Route 5–7)", weather: "雷暴 / 微风 (Thunderstorm / Light Breeze)", time: "全时段（稀有种，建议 Enigma + Nanab 树果）" },
    594: { name: "保姆曼波", type: "wild", reg: "unova", map: "17号水路 / 帆巴市 / 4号道路水域 (Route 4 / Entrelasque)", weather: "雨天 (Rain) 提升水系出现率", time: "全时段（配合 Enigma Berry (×3 效果)）" },
    601: { name: "齿轮怪", type: "evo", reg: "unova", from: 600, method: "由 齿轮组 (#600) Lv.49 升级进化" },
    610: { name: "牙牙", type: "wild", reg: "unova", map: "吹寄洞穴 / 6号道路北部 (Route 6 nord / Grotte Parsemille)", weather: "微风 / 室内洞窟", time: "全时段（建议 Enigma Berry (×3 效果)，进化双斧战龙很强）" },
    611: { name: "斧牙龙", type: "evo", reg: "unova", from: 610, method: "由 牙牙 (#610) Lv.38 升级进化" },
    612: { name: "双斧战龙", type: "evo", reg: "unova", from: 611, method: "由 斧牙龙 (#611) Lv.48 升级进化" },
    638: { name: "勾帕路翁", type: "legendary", reg: "unova", map: "吹寄洞穴 / 合众三剑客神兽区", weather: "全天气", time: "在线挑战（火/地/格斗克制）" },
    639: { name: "代拉基翁", type: "legendary", reg: "unova", map: "冠军之路 / 合众三剑客神兽区", weather: "全天气", time: "在线挑战（水/草/地/格斗/超/钢/妖精克制）" },
    640: { name: "毕力吉翁", type: "legendary", reg: "unova", map: "矢车森林 / 合众三剑客神兽区", weather: "全天气", time: "在线挑战（飞行系 ×4 弱点，凤王/洛奇亚/快龙秒杀）" },
    641: { name: "龙卷云", type: "roam", reg: "unova", map: "合众游走神兽 / 丰饶之社", weather: "雷暴 / 微风", time: "在线活跃游走（电/冰/岩克制）" },
    642: { name: "雷电云", type: "roam", reg: "unova", map: "合众游走神兽 / 丰饶之社", weather: "雷暴 (Thunderstorm)", time: "在线活跃游走（冰/岩石克制）" },
    643: { name: "莱希拉姆", type: "legendary", reg: "unova", map: "龙螺旋之塔 / 合众神兽区", weather: "全天气", time: "仅限白天 (08:00–20:00) 开放（地面/岩石/龙系克制）" },
    644: { name: "捷克罗姆", type: "legendary", reg: "unova", map: "龙螺旋之塔 / 合众神兽区", weather: "全天气", time: "仅限夜晚 (20:00–08:00) 开放（地面/冰/龙/妖精克制）" },
    645: { name: "土地云", type: "legendary", reg: "unova", map: "丰饶之社（需三云解锁）", weather: "全天气", time: "在线挑战（冰系 ×4 弱点，水/冰主力）" },
    646: { name: "酋雷姆", type: "legendary", reg: "unova", map: "巨人洞窟 (Grotte Cyclopéenne)", weather: "全天气", time: "在线挑战（钢/格斗/龙/岩/妖精克制）" },
    647: { name: "凯路迪欧", type: "legendary", reg: "unova", map: "合众幻之神兽区", weather: "全天气", time: "在线挑战（草/电/飞/超/妖精克制）" },
    648: { name: "美洛耶塔", type: "legendary", reg: "unova", map: "合众幻之神兽区（雷文市音乐剧场）", weather: "全天气", time: "歌声形态仅限白天 (08:00–20:00) / 舞步形态仅限夜晚 (20:00–08:00)" },
    649: { name: "盖诺赛克特", type: "legendary", reg: "unova", map: "合众幻之神兽区（P2 实验室 · 精英 I–IV 解锁 4 卡带）", weather: "全天气", time: "在线挑战（火系 ×4 弱点；解锁精英 V 后直接开放对应形态异色团本）" },
    // --- Kalos (#650-#721) ---
    700: { name: "仙子伊布", type: "evo", reg: "kalos", from: 133, method: "由 伊布 (#133) 使用 光之石 (shiny-stone) 进化" },
    707: { name: "钥圈儿", type: "casino", reg: "kalos", map: "卡洛斯 · 密阿雷市游乐厅 (Casino d'Illumis · 1,200 代币兑换)", weather: "全天气", time: "游乐厅限定，不可孵蛋（柏青哥累计 200,000 币必得异色）" }
  },

  // Generic weather & time-of-day spawn boosters in Poke'Catch v0.6.292
  weatherRules: [
    { weather: "☀️ 晴天 (Sun)", boost: "火系、草系、地面系野外遭遇率上升", tip: "适合刷 神奥甜甜蜜树(樱花儿·晴天形态)、矢车森林(虫宝包)、荒漠度假地(燃烧虫太阳蛋)" },
    { weather: "🌧️ 雨天 (Rain)", boost: "水系、虫系、部分电系遭遇率上升", tip: "适合刷 水域/4号道路(保姆曼波)、矢车森林(百足蜈蚣)；Mega 团本非开启时段雷暴/暴风雪降级为雨/雪" },
    { weather: "⛈️ 雷暴 (Thunderstorm)", boost: "电系、龙卷云/雷电云与朋友狩猎雷暴物种遭遇率上升", tip: "v0.6.233 起朋友狩猎全 18 属性日均含雷暴物种（含太阳珊瑚/拉鲁拉丝/幕下力士/烛光灵/花蓓蓓/黏美儿/嗡蝠等 15 种）" },
    { weather: "🍃 微风 (Light Breeze)", boost: "飞行系、龙系遭遇率上升（v0.3.13）", tip: "适合刷 104号道路(傲骨燕)、6号道路北(牙牙)、水都兄妹" },
    { weather: "🌙 夜晚 (20:00–8:00)", boost: "幽灵/恶系招式 ×1.1，夜晚限定/高概率物种出现", tip: "适合刷 森之洋馆(洛托姆)、梦的遗址(食梦梦)、流星瀑布(月石)、野蛮鲈鱼红条纹" },
    { weather: "🏠 室内洞窟 / 冠军之路", boost: "室内不受夜晚或雨天限定影响（列表不再误显）；野蛮鲈鱼洞窟内仍按昼夜区分蓝/红条纹", tip: "地下水脉之穴(螺钉地鼠)、吹寄洞穴(牙牙) 全天 24 小时可刷；v0.6.26 起章节天气「现在」仅在对应路线生效时标亮" }
  ]
};
