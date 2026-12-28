/* PokeCatch小助手 —— 宝可方块 / 彩虹宝可方块精确预测与喂食成本规划。
 * 纯计算模块，只读存档，复用 core.js 里的 PCC.rng.roll（即游戏 Game.fixedRoll）。
 * 核心算法 100% 对齐游戏源码 a.TASTES（eff / finv / feed / draw / mult / valid）与 Game.useMystery / Game.feedTaste。
 */
(function (root) {
  'use strict';
  const PCC = root.PCC = root.PCC || {};
  const rng = PCC.rng;
  const { arr } = PCC.util;

  const ORDER = ['atk', 'def', 'spa', 'spd', 'spe'];
  const CFG = {
    MAX: 25,
    CAP: 0.2,
    LIN: 0.4,
    LIKE0: 0.1,
    DIS0: 0.2,
    RAISED: 2,
    BP_COLOR: 20,
    BP_RAINBOW: 150,
  };

  const META = {
    atk: { stat: 'atk', name: '攻击', short: '攻', flavor: '辣味', item: 'taste-spicy',  block: '红色宝可方块', color: '#e5534b' },
    def: { stat: 'def', name: '防御', short: '防', flavor: '酸味', item: 'taste-sour',   block: '黄色宝可方块', color: '#d4a72c' },
    spa: { stat: 'spa', name: '特攻', short: '特攻', flavor: '涩味', item: 'taste-dry',    block: '蓝色宝可方块', color: '#3b8fe8' },
    spd: { stat: 'spd', name: '特防', short: '特防', flavor: '苦味', item: 'taste-bitter', block: '绿色宝可方块', color: '#3fb950' },
    spe: { stat: 'spe', name: '速度', short: '速', flavor: '甜味', item: 'taste-sweet',  block: '粉红色宝可方块', color: '#db61a2' },
  };
  const RAINBOW_ITEM = 'mystery-candy';

  const NATURE = {
    atk: { def: '怕寂寞', spa: '固执', spd: '顽皮', spe: '勇敢' },
    def: { atk: '大胆', spa: '淘气', spd: '乐天', spe: '悠闲' },
    spa: { atk: '内敛', def: '慢吞吞', spd: '马虎', spe: '冷静' },
    spd: { atk: '温和', def: '温顺', spa: '慎重', spe: '自大' },
    spe: { atk: '胆小', def: '急躁', spa: '爽朗', spe: '天真' },
  };

  /* ---------- 与游戏 a.TASTES 逐行等价的纯数学函数 ---------- */
  function eff(lv) {
    const m = Math.min(Math.max(+lv || 0, 0), CFG.MAX) / CFG.MAX;
    return CFG.CAP * ((1 - CFG.LIN) * (1 - (1 - m) ** 2) + CFG.LIN * m);
  }

  function finv(target) {
    let lo = 0, hi = CFG.MAX;
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (eff(mid) < target) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  const BASE = finv(CFG.LIKE0);

  function ups(taste) {
    if (!taste || !taste.up) return [];
    return ORDER.filter((k) => taste.up[k] > 0).sort((a, b) => taste.up[b] - taste.up[a]);
  }

  function mult(taste, stat) {
    if (!taste || !META[stat]) return 1;
    return 1 + eff((taste.up && taste.up[stat]) || 0) - (stat === taste.h ? CFG.DIS0 : 0);
  }

  function natureOf(taste) {
    if (!taste || !taste.h) return null;
    const list = ups(taste);
    const up = list[0] || null;
    return up
      ? { key: up + taste.h, name: (NATURE[up] && NATURE[up][taste.h]) || '', up, dn: taste.h, ups: list }
      : { key: 'none', name: null, up: null, dn: taste.h, ups: [] };
  }

  function valid(taste) {
    if (!taste || typeof taste !== 'object' || !META[taste.h]) return false;
    const up = taste.up || {};
    const keys = Object.keys(up);
    if (keys.some((k) => !META[k] || k === taste.h || !(up[k] > 0) || up[k] > CFG.MAX + 1e-6)) return false;
    return keys.length <= CFG.RAISED && Number.isFinite(+(taste.n || 0));
  }

  /* 对应游戏 a.TASTES.feed(taste, stat) */
  function feed(taste, stat) {
    if (!taste || !taste.h) return { no: 'none' };
    if (!META[stat]) return { no: 'bad' };
    if (stat === taste.h) return { no: 'hate' };
    const up = Object.assign({}, taste.up);
    const sw = Object.assign({}, taste.sw);
    let reset = null;
    const curUps = ups(taste);
    if (!(up[stat] > 0) && curUps.length >= CFG.RAISED) {
      reset = curUps[curUps.length - 1];
      up[reset] = 0;
      delete sw[reset];
    }
    const other = ORDER.filter((k) => k !== stat && up[k] > 0).sort((a, b) => up[b] - up[a])[0];
    if (other) {
      const w = sw[other] || { e0: eff(up[other]), n: Math.max(1, Math.ceil(up[other] - 1e-9)), i: 0 };
      const nextI = w.i + 1;
      if (nextI >= w.n) {
        up[other] = 0;
        delete sw[other];
      } else {
        sw[other] = Object.assign({}, w, { i: nextI });
        up[other] = finv(w.e0 * (1 - nextI / w.n) ** 2);
      }
      const remCap = CFG.CAP - ORDER.filter((k) => k !== stat).reduce((acc, k) => acc + eff(up[k] || 0), 0);
      up[stat] = Math.min(CFG.MAX, (up[stat] || 0) + 1, finv(Math.max(0, remCap)));
    } else {
      if ((up[stat] || 0) >= CFG.MAX - 1e-9) return { no: 'max' };
      up[stat] = Math.min(CFG.MAX, (up[stat] || 0) + 1);
    }
    delete sw[stat];
    for (const k of ORDER) {
      if (up[k] > 1e-9) up[k] = Math.round(up[k] * 1e6) / 1e6;
      else delete up[k];
    }
    return { t: { h: taste.h, up, sw, n: (taste.n || 0) + 1 }, reset };
  }

  /* 对应游戏 a.TASTES.draw(prevTaste, rngFn) */
  function draw(prevTaste, rngFn) {
    const prevHate = prevTaste && prevTaste.h;
    const hatePool = ORDER.filter((k) => k !== prevHate);
    const r0 = rngFn();
    const hate = hatePool[Math.min(hatePool.length - 1, Math.floor(r0 * hatePool.length))];
    const likePool = ORDER.filter((k) => k !== hate);
    const r1 = rngFn();
    const like = likePool[Math.min(likePool.length - 1, Math.floor(r1 * likePool.length))];
    return {
      h: hate,
      up: { [like]: Math.round(BASE * 1e6) / 1e6 },
      sw: {},
      n: 0,
    };
  }

  /* 构造一个合法的自定义 taste 对象（供自选模拟自定义口味使用） */
  function makeTaste(like, hate, pct) {
    if (!hate || !META[hate]) return null;
    const up = {};
    if (like && META[like] && like !== hate) {
      const p = Math.max(0, Math.min(20, +(pct == null ? 20 : pct)));
      if (p > 0) {
        const lv = p >= 20 ? CFG.MAX : Math.round(finv(p / 100) * 1e6) / 1e6;
        if (lv > 0) up[like] = lv;
      }
    }
    return { h: hate, up, sw: {}, n: 0 };
  }

  /* 简短口味描述，如「固执 (+20% 攻 / -20% 特攻)」或「未开口味 (???)」 */
  function formatTaste(taste, short) {
    if (!taste || !taste.h) return short ? '未开' : '未开口味 (???)';
    const nat = natureOf(taste);
    const upParts = ups(taste).map((k) => '+' + Math.round(eff(taste.up[k]) * 1000) / 10 + '%' + (short ? META[k].short : META[k].name));
    const dnPart = '-20%' + (short ? META[taste.h].short : META[taste.h].name);
    const detail = (upParts.length ? upParts.join(' ') + ' / ' : '') + dnPart;
    return (nat && nat.name ? nat.name + ' ' : '') + '(' + detail + ')';
  }

  /* ---------- 彩虹方块确定性预测 ---------- */
  function tdOf(mon) {
    const v = Math.floor(+(mon && mon.td) || 0);
    return Number.isFinite(v) && v >= 0 ? v : 0;
  }

  /* 链式预测未来 count 颗彩虹宝可方块的结果 */
  function forecast(s, mon, count) {
    if (!s || !mon || !mon.uid || !rng.hasTrainer(s)) return [];
    const n = Math.max(1, Math.min(500, Math.floor(count || 10)));
    const td0 = tdOf(mon);
    let cur = mon.taste && valid(mon.taste) ? mon.taste : null;
    const rows = [];
    for (let i = 0; i < n; i++) {
      const td = td0 + i;
      let sub = 0;
      let r0 = 0, r1 = 0;
      const next = draw(cur, () => {
        const r = rng.roll(s, 'taste', mon.uid + ':' + td, sub);
        if (sub === 0) r0 = r; else if (sub === 1) r1 = r;
        sub++;
        return r;
      });
      const like = ups(next)[0];
      const nat = natureOf(next);
      rows.push({
        step: i + 1,
        td,
        hate: next.h,
        like,
        nature: nat ? nat.name : '',
        taste: next,
        r0,
        r1,
      });
      cur = next;
    }
    return rows;
  }

  /* 规则匹配：
   * rule = { mode: 'exact' | 'hate', like: 'atk' | '', hates: ['spa', ...] }
   * - exact: 同时匹配喜欢的口味（若指定）和讨厌的口味（若指定）
   * - hate:  实用模式：只需讨厌项落在 hates 中，且讨厌项不是目标 like（喜欢项可吃彩色方块转）
   */
  function matches(row, rule) {
    if (!row || !rule) return false;
    const hates = arr(rule.hates).filter((k) => !!META[k]);
    const like = rule.like && META[rule.like] ? rule.like : '';
    if (hates.length && hates.indexOf(row.hate) < 0) return false;
    if (like && row.hate === like) return false;
    if (rule.mode === 'exact' && like && row.like !== like) return false;
    return true;
  }

  function findMatches(s, mon, rule, limit, maxHits) {
    const cap = Math.max(1, Math.min(500, Math.floor(limit || 200)));
    const want = Math.max(1, Math.min(20, Math.floor(maxHits || 5)));
    const rows = forecast(s, mon, cap);
    const hits = [];
    for (const r of rows) {
      if (matches(r, rule)) {
        hits.push(r);
        if (hits.length >= want) break;
      }
    }
    return { hits, scanned: rows.length, rows };
  }

  /* ---------- 彩色方块喂食与转口味模拟 ---------- */
  function planFeed(taste, targetStat) {
    if (!META[targetStat]) return { ok: false, no: 'bad', steps: 0, bp: 0, curve: [], milestones: {} };
    if (!taste || !taste.h) return { ok: false, no: 'none', steps: 0, bp: 0, curve: [], milestones: {} };
    if (taste.h === targetStat) return { ok: false, no: 'hate', steps: 0, bp: 0, curve: [], milestones: {} };
    let cur = taste;
    const startPct = eff((cur.up && cur.up[targetStat]) || 0) * 100;
    const curve = [];
    const milestones = { p15: startPct >= 15 - 1e-6 ? 0 : null, p18: startPct >= 18 - 1e-6 ? 0 : null, p20: startPct >= 20 - 1e-6 ? 0 : null };
    let step = 0;
    let prevPct = startPct;
    while (step < 80) {
      const r = feed(cur, targetStat);
      if (r.no) break;
      step++;
      cur = r.t;
      const pct = eff((cur.up && cur.up[targetStat]) || 0) * 100;
      const others = ups(cur).filter((k) => k !== targetStat).map((k) => ({ stat: k, pct: eff(cur.up[k]) * 100 }));
      curve.push({
        step,
        pct: Math.round(pct * 100) / 100,
        delta: Math.round((pct - prevPct) * 100) / 100,
        mult: mult(cur, targetStat),
        others,
        reset: r.reset || null,
      });
      if (milestones.p15 == null && pct >= 15 - 1e-6) milestones.p15 = step;
      if (milestones.p18 == null && pct >= 18 - 1e-6) milestones.p18 = step;
      if (milestones.p20 == null && pct >= 20 - 1e-6) milestones.p20 = step;
      prevPct = pct;
    }
    return {
      ok: true,
      no: null,
      startPct: Math.round(startPct * 100) / 100,
      endPct: Math.round(prevPct * 100) / 100,
      steps: step,
      bp: step * CFG.BP_COLOR,
      curve,
      milestones,
      finalTaste: cur,
    };
  }

  /* 综合对比「当前直接喂/转口味」vs「先吃 k 颗彩虹再喂满目标能力」的总 BP 与消耗 */
  function comparePlans(s, mon, targetStat, acceptHates, scanLimit) {
    if (!META[targetStat]) return { direct: null, bestBp: null, bestExact: null, bestFewRainbow: null, candidates: [] };
    const hates = arr(acceptHates).filter((k) => !!META[k] && k !== targetStat);
    const hateOk = (h) => h !== targetStat && (!hates.length || hates.indexOf(h) >= 0);

    let direct = null;
    if (mon && mon.taste && valid(mon.taste) && hateOk(mon.taste.h)) {
      const pf = planFeed(mon.taste, targetStat);
      if (pf.ok) {
        direct = {
          kind: 'direct',
          rainbow: 0,
          color: pf.steps,
          totalBp: pf.bp,
          hate: mon.taste.h,
          like: ups(mon.taste)[0] || targetStat,
          nature: (natureOf(mon.taste) || {}).name || '',
          exact: ups(mon.taste)[0] === targetStat,
          milestones: pf.milestones,
          feed: pf,
        };
      }
    }

    const rows = forecast(s, mon, scanLimit || 60);
    const candidates = [];
    for (const r of rows) {
      if (!hateOk(r.hate)) continue;
      const pf = planFeed(r.taste, targetStat);
      if (!pf.ok) continue;
      const totalBp = r.step * CFG.BP_RAINBOW + pf.bp;
      candidates.push({
        kind: 'rainbow',
        step: r.step,
        td: r.td,
        rainbow: r.step,
        color: pf.steps,
        totalBp,
        hate: r.hate,
        like: r.like,
        nature: r.nature,
        exact: r.like === targetStat,
        milestones: pf.milestones,
        taste: r.taste,
      });
    }

    const all = (direct ? [direct] : []).concat(candidates);
    const bestBp = all.length ? all.reduce((a, b) => (b.totalBp < a.totalBp || (b.totalBp === a.totalBp && b.rainbow < a.rainbow) ? b : a)) : null;
    const inv=inventory(s);
    for(const plan of all){
      plan.needBp=Math.max(0,plan.rainbow-inv.rainbow)*CFG.BP_RAINBOW+
        Math.max(0,plan.color-(inv.colors[targetStat]||0))*CFG.BP_COLOR;
    }
    // 优先压低需要补的战斗点，总价值和消耗的彩虹数量用作同分条件。
    const bestNow=all.slice().sort((a,b)=>a.needBp-b.needBp||a.totalBp-b.totalBp||a.rainbow-b.rainbow)[0]||null;
    const bestExact = candidates.find((c) => c.exact) || null;
    const bestFewRainbow = candidates[0] || null;
    return { direct,bestBp,bestNow,bestExact,bestFewRainbow,candidates: candidates.slice(0, 8) };
  }

  /* 背包库存统计 */
  function inventory(s) {
    const items = (s && s.items) || {};
    const n = (k) => Math.max(0, Math.floor(+items[k] || 0));
    const colors = {};
    for (const k of ORDER) colors[k] = n(META[k].item);
    return {
      rainbow: n(RAINBOW_ITEM),
      colors,
      bp: Math.max(0, Math.floor(+((s && s.tower && s.tower.bp) || (s && s.bp) || 0))),
    };
  }

  /* 按宝可梦种族倾向推荐默认目标（简化启发：供用户一键预选，可随时手改） */
  // SeaL773 · MIT. Guide roles are in descending order of preferred attack.
  const tasteGuide=new Map("P1:10,11,13,14,16,17,19,27,28,29,30,31,32,33,34,46,47,62,66,67,74,75,76,79,84,88,90,95,98,99,104,105,108,109,110,111,112,118,127,140,141,158,159,160,167,168,185,190,194,195,204,205,206,207,208,209,210,211,212,213,216,217,220,221,227,231,232,236,246,247,248,258,259,260,261,262,263,265,266,268,274,276,286,287,290,292,293,294,296,297,300,302,303,304,305,306,307,308,316,317,318,327,328,329,336,338,341,342,347,348,353,354,355,356,359,369,371,372,374,376,377,389,396,397,399,400,401,402,403,404,405,408,409,410,412,418,430,431,434,435,438,442,443,444,447,449,450,451,454,455,463,464,473,477,498,499,500,504,505,506,507,508,509,519,520,522,524,525,526,531,532,533,534,538,539,543,544,551,552,554,557,558,559,560,564,565,566,568,569,572,585,588,589,594,597,598,599,600,602,610,611,614,619,621,622,623,624,625,626,627,628,629,630,633,634,636,650,651,652,659,660,661,662,664,674,675,679,680,686,687,688,689,696,697,710,711,712,713,41201,41202,58501,58502,58503,71001,71002,71003,71102,71103,72081,72121,72141,72481,72601,73021,73031,73061 P3:15,21,23,24,39,41,48,56,68,83,89,106,107,119,130,133,136,143,147,148,149,161,197,214,234,235,237,313,349,352,427,446,475,529,530,708,709,71301,73541 P4:18,20,22,42,50,51,52,53,57,61,77,78,85,115,123,128,142,162,169,215,241,244,250,264,277,288,289,291,301,330,335,373,383,398,419,424,428,432,445,452,461,466,470,472,486,494,510,521,523,542,545,550,553,555,567,573,586,601,612,620,632,638,639,644,663,676,701,717,718,52101,55001,58601,58602,58603,64501,64601,64801,67601,67602,67603,67604,67605,67606,67607,67608,67609,70151,71101,71151,71271,71421,71501,72571,73081,73591,73731,74281,74451,74751 S1:80,81,82,102,103,114,116,117,120,129,138,139,175,177,183,184,191,201,202,203,218,219,222,223,224,245,267,278,279,285,299,309,320,321,324,331,332,360,361,362,363,364,365,366,368,415,416,433,436,437,462,465,471,481,485,489,495,496,501,502,503,511,513,515,527,535,536,546,548,556,562,563,570,595,604,605,607,608,609,613,631,666,667,684,703,719,721,20101,20102,20103,20104,20105,20106,20107,20108,20109,20110,20111,20112,20113,20114,20115,20116,20117,20118,20119,20120,20121,20122,20123,20124,20125,20126,20127,35101,35102,35103,41302,47901,47902,47903,47904,47905,55501,66601,66602,66603,66604,66605,66606,66607,66608,66609,66610,66611,66612,66613,66614,66615,66616,66617,66618,66619,70031,70091,70801,75311 S3:1,2,3,4,5,12,35,36,37,43,44,45,54,55,72,86,92,96,97,113,131,134,137,155,156,163,164,165,166,170,171,173,174,176,179,180,181,182,186,187,188,192,199,200,226,228,238,242,252,255,270,271,272,280,281,282,283,284,314,315,322,323,325,326,337,344,345,346,350,357,358,378,393,394,395,406,413,420,421,422,423,439,440,456,458,467,468,476,488,517,518,574,575,576,577,578,579,582,583,584,590,591,592,593,606,618,653,654,656,669,670,671,672,673,677,682,683,691,692,693,694,698,699,700,704,705,706,714,720,42101,42201,42301,59201,59301,66901,66902,66903,66904,67001,67002,67003,67004,67101,67102,67103,67104,71811,72001,73231 S4:6,25,26,38,49,63,64,65,93,94,100,101,121,122,124,125,135,145,146,150,151,157,178,189,193,196,229,239,243,253,254,310,311,312,370,380,381,382,385,386,407,417,429,441,457,469,474,479,480,482,483,484,490,491,492,493,497,512,514,516,528,547,549,561,571,587,596,615,617,635,637,641,642,643,647,648,655,657,658,668,678,695,702,715,38601,38602,38603,49201,49301,49302,49303,49304,49305,49306,49307,49308,49309,49310,49311,49312,49313,49314,49315,49316,64101,64201,64602,66801,67801,70062,70181,70651,70941,71502,72291,72541,72821,73101,73621,73801,73811,73821,77191,90025,90225 m1:132,379,453 m4:640 p1:7,8,69,257,275,298,351,375,387,388,537,580,685,690,707 p3:9,40,87,144,240,333,334,343 p4:59,198,319,478,581,645,73191,73761,73831,74481 s1:70,91,152,153,154,225,230,256,273,339,340,367,390,391,411,414,540,541,603,616,665,681,41301,68101,73341,74601 s3:58,71,172,233,269,295,425,426,459,460,17201 s4:60,73,126,249,251,384,392,448,487,646,649,716,48701,64901,64902,64903,64904,70061,73841".split(' ').flatMap(g=>{
    const [code,ids]=g.split(':');return ids.split(',').map(id=>[+id,'Ppm'.includes(code[0])?'atk':'spa']);
  }));
  function defaultTargetFor(mon) {
    // 若已有明确正向口味且未到 20%，沿用其主攻项；否则默认「攻击」+ 避开「-特攻」或通用物理倾向
    const curUp = mon && mon.taste && ups(mon.taste)[0];
    if (curUp) {
      const hate = curUp === 'spa' ? 'atk' : curUp === 'atk' ? 'spa' : 'spa';
      return { like: curUp, hates: [hate === curUp ? 'def' : hate] };
    }
    const [atk,spa]=root.POKECATCH_MODEL?.attackPair?.[mon?.id]||[mon?.stats?.atk,mon?.stats?.spa];
    const prefer=tasteGuide.get(+mon?.id)??tasteGuide.get(root.POKECATCH_MODEL?.baseOf?.[mon?.id]);
    return (prefer?prefer==='spa':spa>atk) ? { like:'spa', hates:['atk'] } : { like:'atk', hates:['spa'] };
  }

  /* 全盒/主力扫描：找出未来 maxSteps 颗彩虹内能出「目标精准」或「可用讨厌项」的宝可梦 */
  function scanRoster(s, mons, opts) {
    if (!s || !rng.hasTrainer(s)) return [];
    opts = opts || {};
    const maxSteps = Math.max(1, Math.min(20, Math.floor(opts.maxSteps || 3)));
    const like = opts.like && META[opts.like] ? opts.like : '';
    const hates = arr(opts.hates).filter((k) => !!META[k]);
    const mode = opts.mode === 'hate' ? 'hate' : 'exact';
    const onlyUnopened = !!opts.onlyUnopened;
    const out = [];
    for (const m of arr(mons)) {
      if (!m || !m.uid) continue;
      if (onlyUnopened && m.taste && m.taste.h) continue;
      const rows = forecast(s, m, maxSteps);
      const hit = rows.find((r) => matches(r, { mode, like, hates }));
      if (hit) out.push({ mon: m, hit, td: tdOf(m) });
    }
    out.sort((a, b) => (a.hit.step - b.hit.step) || ((b.mon.level || 0) - (a.mon.level || 0)) || ((b.mon.rank || 0) - (a.mon.rank || 0)));
    return out;
  }

  PCC.pokeblock = {
    ORDER,
    CFG,
    META,
    NATURE,
    RAINBOW_ITEM,
    BASE,
    eff,
    finv,
    ups,
    mult,
    natureOf,
    valid,
    feed,
    draw,
    makeTaste,
    formatTaste,
    tdOf,
    forecast,
    matches,
    findMatches,
    planFeed,
    comparePlans,
    inventory,
    defaultTargetFor,
    scanRoster,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
