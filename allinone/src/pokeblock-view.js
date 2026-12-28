/* PokeCatch小助手 —— 宝可方块 / 彩虹方块预测与喂食规划界面（只读不改游戏）。 */
(function (root) {
  'use strict';
  const PCC = root.PCC = root.PCC || {};
  const { arr, esc, money } = PCC.util;
  const dex = PCC.dex, ui = PCC.ui, H = PCC.html, PB = PCC.pokeblock;
  const { tag, empty, itemImg, spr } = H;

  PCC.titles = PCC.titles || {};
  PCC.titles.pokeblock = '宝可方块';

  const PRESETS = [
    { key: 'phys',     label: '物攻',     target: 'atk', hates: ['spa'] },
    { key: 'spec',     label: '特攻',     target: 'spa', hates: ['atk'] },
    { key: 'spd-phys', label: '高速物攻', target: 'spe', hates: ['spa'] },
    { key: 'spd-spec', label: '高速特攻', target: 'spe', hates: ['atk'] },
  ];

  const st = {
    sub: 'single',         // 'single' | 'scan'
    uid: '',               // 当前选中的宝可梦 uid
    pickOpen: false,       // 顶部切换宝可梦抽屉是否展开
    filter: 'all',         // 'all' | 'team' | 'unopened' | 'opened'
    count: 20,             // 预测未来几颗彩虹方块
    onlyHits: false,       // 未来彩虹序列仅看命中
    mode: 'hate',          // 'hate' (实用模式) | 'exact' (精确模式)
    target: 'atk',         // 目标能力
    hates: ['spa'],        // 允许的讨厌项（空 = 除目标外均可）
    scanScope: 'unopened', // 'unopened' | 'team' | 'all'
    scanShiny: false,      // 全盒扫描：仅看闪光（异色）
    scanLegend: false,     // 全盒扫描：仅看传说/幻之宝可梦
    scanSteps: 3,          // 批量扫描步数
  };

  const save = () => PCC.app && PCC.app.save;

  function statBadge(stat, prefix, extra, isDown) {
    const m = PB.META[stat];
    if (!m) return '';
    return '<span class="pb-st' + (isDown ? ' dn' : '') + '" style="--c:' + m.color + '">' +
      esc((prefix || '') + m.short + (extra || '')) + '</span>';
  }

  function ownedMons(s) {
    const list = arr(PCC.world(s).ownedMons()).filter((m) => m && m.uid && dex.has(m.id));
    list.sort((a, b) => ((b.level || 0) - (a.level || 0)) || ((b.rank || 0) - (a.rank || 0)) || (dex.num(a.id) - dex.num(b.id)));
    return list;
  }

  function teamUidSet(s) {
    const set = new Set();
    arr(s && s.team).forEach((u) => set.add(u));
    const et = (s && s.eventTeams) || {};
    for (const k of Object.keys(et)) arr(et[k]).forEach((u) => set.add(u));
    return set;
  }

  function openForUid(uid) {
    st.sub = 'single';
    st.pickOpen = false;
    if (uid) st.uid = String(uid);
    ui.setTab('pokeblock', true);
  }

  function openForSpecies(id) {
    const s = save();
    if (s) {
      const hit = ownedMons(s).find((m) => m.id === +id);
      if (hit) st.uid = hit.uid;
    }
    st.sub = 'single';
    st.pickOpen = false;
    ui.setTab('pokeblock', true);
  }

  /* 顶部 6 格紧凑库存网格 + 当前 BP 余额 */
  function inventoryBar(s) {
    const inv = PB.inventory(s);
    const items = [
      '<div class="pb-ic' + (inv.rainbow > 0 ? ' has' : '') + '" title="彩虹宝可方块（150 BP）">' +
        itemImg(PB.RAINBOW_ITEM) + '<span class="pn">彩虹</span><span class="pv">×' + inv.rainbow + '</span></div>',
    ];
    for (const k of PB.ORDER) {
      const m = PB.META[k];
      const n = inv.colors[k] || 0;
      items.push('<div class="pb-ic' + (n > 0 ? ' has' : '') + '" title="' + esc(m.block + '（' + m.flavor + ' → ' + m.name + ' · 20 BP）') + '">' +
        itemImg(m.item) + '<span class="pn" style="color:' + m.color + '">' + esc(m.short) + '</span><span class="pv">×' + n + '</span></div>');
    }
    return '<div class="pb-inv-h"><span>方块库存</span><span>对战点数 <b>' + money(inv.bp) + ' BP</b></span></div>' +
      '<div class="pb-inv">' + items.join('') + '</div>';
  }

  /* 判断当前规则是否正好匹配某个预设 */
  function activePresetKey(hates) {
    for (const p of PRESETS) {
      if (p.target === st.target && hates.length === p.hates.length && p.hates.every((x) => hates.indexOf(x) >= 0)) {
        return p.key;
      }
    }
    return '';
  }

  /* 紧凑规则配置卡：预设胶囊 + 五维色块按钮 + 分段模式开关 */
  function ruleCard() {
    const hates = arr(st.hates).filter((k) => k !== st.target && PB.META[k]);
    const actPre = activePresetKey(hates);
    return '<div class="card">' +
      '<div class="pb-presets">' +
        PRESETS.map((p) => '<button type="button" class="pb-pill' + (actPre === p.key ? ' on' : '') + '" data-act="pb-preset" data-preset="' + p.key + '">' + esc(p.label) + '</button>').join('') +
      '</div>' +
      '<div class="pb-row-cfg"><span class="lb">目标主属性</span><div class="pb-pills">' +
        PB.ORDER.map((k) => {
          const m = PB.META[k];
          return '<button type="button" class="pb-pill' + (st.target === k ? ' on' : '') + '" style="--c:' + m.color + '" data-act="pb-target" data-stat="' + k + '" title="' + esc(m.name + ' · ' + m.block) + '">' + esc(m.short) + '</button>';
        }).join('') +
      '</div></div>' +
      '<div class="pb-row-cfg"><span class="lb">可接受讨厌</span><div class="pb-pills">' +
        PB.ORDER.filter((k) => k !== st.target).map((k) => {
          const m = PB.META[k];
          const on = hates.indexOf(k) >= 0;
          return '<button type="button" class="pb-pill' + (on ? ' on' : '') + '" style="--c:' + m.color + '" data-act="pb-hate" data-stat="' + k + '">-' + esc(m.short) + '</button>';
        }).join('') +
        '<button type="button" class="pb-pill' + (!hates.length ? ' on' : '') + '" data-act="pb-hate-any" title="除目标属性外，任何讨厌项都接受">不限</button>' +
      '</div></div>' +
      '<div class="pb-row-cfg"><span class="lb">匹配模式</span>' +
        '<div class="seg compact" style="margin:0;flex:1;max-width:240px">' +
          '<button type="button" class="' + (st.mode === 'hate' ? 'on' : '') + '" data-act="pb-mode" data-v="hate" title="讨厌项达标即可，喜欢项可吃彩块转">实用 (可转)</button>' +
          '<button type="button" class="' + (st.mode === 'exact' ? 'on' : '') + '" data-act="pb-mode" data-v="exact" title="必须直接抽到喜欢目标属性">精确 (直出)</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* 扣除背包现有库存后的实际缺口计算 */
  function shortageInfo(p, inv, targetStat) {
    const missR = Math.max(0, (p.rainbow || 0) - (inv.rainbow || 0));
    const missC = Math.max(0, (p.color || 0) - ((inv.colors && inv.colors[targetStat]) || 0));
    const needBp = missR * PB.CFG.BP_RAINBOW + missC * PB.CFG.BP_COLOR;
    return { missR, missC, needBp, ok: missR === 0 && missC === 0 };
  }

  /* 方案对比卡片（取代挤成两行的 .line） */
  function planCard(label, p, inv, isBest, emptyReason) {
    if (!p) {
      return '<div class="pb-plan"><div class="pb-plan-h"><b>' + esc(label) + '</b><small class="dim">' + esc(emptyReason || '扫描范围内未命中') + '</small></div></div>';
    }
    const m = PB.META[st.target];
    const parts = [];
    if (p.rainbow > 0) parts.push('彩虹 ×' + p.rainbow + '（#' + p.step + '）');
    else parts.push('沿用当前');
    if (p.color > 0) parts.push(m.block.replace('宝可方块', '块') + ' ×' + p.color);
    else parts.push('已满 +20%');

    const sh = shortageInfo(p, inv, st.target);
    let stockTag;
    if (sh.ok) {
      stockTag = tag('库存够', 'ok');
    } else {
      const lacks = [];
      if (sh.missR) lacks.push('彩虹缺' + sh.missR);
      if (sh.missC) lacks.push(m.short + '块缺' + sh.missC);
      const canBuy = inv.bp >= sh.needBp;
      stockTag = tag('补 ' + money(sh.needBp) + ' BP', canBuy ? 'warn' : 'bad');
    }

    const ms = p.milestones || {};
    const msHtml = p.color > 0
      ? '<span class="pb-ms">+15% 需 ' + (ms.p15 == null ? '-' : ms.p15) + '</span>' +
        '<span class="pb-ms">+18% 需 ' + (ms.p18 == null ? '-' : ms.p18) + '</span>' +
        '<span class="pb-ms">+20% 需 ' + p.color + '</span>'
      : '';

    return '<div class="pb-plan' + (isBest ? ' win' : '') + '">' +
      '<div class="pb-plan-h">' +
        '<span><b>' + esc(label) + '</b>' + (isBest ? ' ' + tag('最省', 'ok') : '') + '</span>' +
        stockTag +
      '</div>' +
      '<div class="pb-plan-m">' +
        '<span class="cost">' + esc(parts.join(' + ')) + '</span>' +
        '<span class="bp">总值 ' + money(p.totalBp) + ' BP</span>' +
      '</div>' +
      '<div class="pb-plan-f">' +
        (p.nature ? '<span>' + esc(p.nature) + '</span>' : '') +
        statBadge(p.like, '+', '', false) +
        statBadge(p.hate, '-', '', true) +
        msHtml +
      '</div>' +
    '</div>';
  }

  /* 顶部宝可梦头卡：可视化口味状态 + 右上角切换按钮 */
  function heroCard(mon, td) {
    const t = mon.taste;
    const hasTaste = !!(t && t.h);
    let tasteHtml = '';
    if (!hasTaste) {
      tasteHtml = '<div class="pb-taste">' + tag('未开口味 ???', '') + '</div>' +
        '<div class="meta" style="margin:4px 0 0">已用彩虹 <b>' + td + '</b> 次 · 首次抽取 5 项均可能讨厌</div>';
    } else {
      const nat = PB.natureOf(t);
      const ups = PB.ups(t);
      const badges = [];
      if (nat && nat.name) badges.push('<b>' + esc(nat.name) + '</b>');
      for (const k of ups) {
        const pct = Math.round(PB.eff(t.up[k]) * 1000) / 10;
        badges.push(statBadge(k, '+', ' ' + pct + '%', false));
      }
      badges.push(statBadge(t.h, '-', ' 20%', true));
      const mainUp = ups[0];
      const mainPct = mainUp ? Math.round(PB.eff(t.up[mainUp]) * 1000) / 10 : 0;
      const barPct = Math.min(100, Math.round((mainPct / 20) * 100));
      tasteHtml = '<div class="pb-taste">' + badges.join('') + '</div>' +
        (mainUp ? '<div class="pb-tbar"><span>' + esc(PB.META[mainUp].short) + ' +' + mainPct + '% / 20%</span><div class="bar' + (barPct >= 100 ? ' done' : '') + '"><i style="width:' + barPct + '%;background:' + PB.META[mainUp].color + '"></i></div></div>' : '') +
        '<div class="meta" style="margin:4px 0 0">已用彩虹 <b>' + td + '</b> 次 · 下一抽排除讨厌「' + esc(PB.META[t.h].name) + '」</div>';
    }

    return '<div class="card">' +
      '<div class="pb-hero">' +
        '<span class="pic"><img alt="" loading="lazy" decoding="async" src="' + esc(ui.sprite(mon.id, mon.shiny)) + '"></span>' +
        '<div class="pb-hero-m">' +
          '<div class="pb-hero-top">' +
            '<b>' + (mon.shiny ? '✨' : '') + esc(dex.name(mon.id)) + '</b>' +
            '<small class="dim">Lv' + mon.level + (mon.rank ? ' · ★' + Math.floor(mon.rank) : '') + '</small>' +
            '<button type="button" class="btn small' + (st.pickOpen ? ' main' : '') + '" data-act="pb-pick-toggle">' + (st.pickOpen ? '收起' : '切换') + '</button>' +
          '</div>' +
          tasteHtml +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* 顶部可展开的宝可梦切换器 */
  function pickerDrawer(s, mons) {
    if (!st.pickOpen) return '';
    const q = PCC.pick.q('pb');
    const teamSet = teamUidSet(s);
    const filtered = mons.filter((m) => {
      if (!PCC.pick.match(m.id, q)) return false;
      if (st.filter === 'team' && !teamSet.has(m.uid)) return false;
      if (st.filter === 'unopened' && m.taste && m.taste.h) return false;
      if (st.filter === 'opened' && !(m.taste && m.taste.h)) return false;
      return true;
    }).sort((a, b) => (PCC.pick.rank(a.id, q) - PCC.pick.rank(b.id, q)) || ((b.level || 0) - (a.level || 0)) || ((b.rank || 0) - (a.rank || 0)));

    return '<div class="pb-picker">' +
      '<div class="seg compact" style="margin:0 0 6px">' +
        [['all', '全部'], ['team', '队伍中'], ['unopened', '未开口味'], ['opened', '已开口味']].map((x) =>
          '<button type="button" class="' + (st.filter === x[0] ? 'on' : '') + '" data-act="pb-filter" data-v="' + x[0] + '">' + x[1] + '</button>').join('') +
      '</div>' +
      PCC.pick.input('pb', '搜宝可梦名字或图鉴号（共 ' + filtered.length + ' 只）') +
      H.picks(filtered.map((m) => H.pick({
        act: 'data-act="pb-pick" data-uid="' + esc(m.uid) + '"',
        on: m.uid === st.uid,
        img: spr(m.id, m.shiny),
        name: (m.shiny ? '✨' : '') + esc(dex.name(m.id)),
        sub: 'Lv' + m.level + (m.rank ? ' · ★' + Math.floor(m.rank) : '') + ' · ' + esc(PB.formatTaste(m.taste, true)),
      })), false, '没有符合条件的宝可梦。') +
    '</div>';
  }

  function singleView(s, mons) {
    if (!mons.length) return empty('还没有宝可梦。');
    const by = new Map(mons.map((m) => [m.uid, m]));
    if (!st.uid || !by.has(st.uid)) {
      const teamSet = teamUidSet(s);
      const first = mons.find((m) => teamSet.has(m.uid)) || mons[0];
      st.uid = first.uid;
    }
    const mon = by.get(st.uid);
    const canPredict = PCC.rng.hasTrainer(s);
    const inv = PB.inventory(s);
    const td = PB.tdOf(mon);
    const hates = arr(st.hates).filter((k) => k !== st.target && PB.META[k]);

    let h = heroCard(mon, td);
    h += pickerDrawer(s, mons);
    h += ruleCard();

    if (!canPredict) {
      h += '<div class="note warn">存档缺少训练家编号（trainer.id / trainer.since），暂时无法进行彩虹方块确定性预测。</div>';
      return h;
    }

    // 成本对比
    const cmp = PB.comparePlans(s, mon, st.target, hates, Math.max(60, st.count));
    const tMeta = PB.META[st.target];
    h += '<h2>喂食规划<small>目标：' + esc(tMeta.name) + ' +20%</small></h2><div class="card">';
    if (cmp.bestBp) {
      const b = cmp.bestNow||cmp.bestBp;
      const sh = shortageInfo(b, inv, st.target);
      const buyHint = sh.ok ? '（背包库存足够）' : '（扣库存后还需补 ' + money(sh.needBp) + ' BP）';
      h += '<div class="pb-best"><b>优先少补 BP</b> · ' +
        (b.kind === 'direct'
          ? (b.color > 0
              ? '不洗彩虹，直接喂 <b>' + b.color + '</b> 颗' + esc(tMeta.block) + '（总值 <b>' + money(b.totalBp) + ' BP</b>）'
              : '已达成目标，无需再喂方块')
          : '先吃 <b>' + b.rainbow + '</b> 颗彩虹（#' + b.step + ' ' + esc(b.nature || '') + ' +' + esc(PB.META[b.like].short) + '/-' + esc(PB.META[b.hate].short) + '），再喂 <b>' + b.color + '</b> 颗' + esc(tMeta.block) + '（总值 <b>' + money(b.totalBp) + ' BP</b>）') +
        ' <small class="dim">' + esc(buyHint) + '</small></div>';
    }
    const isSamePlan = (a, b) => a && b && a.kind === b.kind && a.rainbow === b.rainbow && a.color === b.color;
    const directEmpty = mon.taste && mon.taste.h
      ? '当前讨厌 ' + PB.META[mon.taste.h].name + ' 不符合条件'
      : '尚未开口味，需先吃 1 颗彩虹';
    if(cmp.bestNow&&cmp.bestBp&&!isSamePlan(cmp.bestNow,cmp.bestBp)){
      h+='<div class="meta">按库存分配可少补 '+money(cmp.bestBp.needBp-cmp.bestNow.needBp)+' BP。若要保留已有方块，也可看下面的总价值方案。</div>'+
        '<div class="pb-plans">'+planCard('消耗总价值最低',cmp.bestBp,inv,false,'')+'</div>';
    }
    h += '<div class="pb-plans">' +
      planCard('当前直接喂满', cmp.direct, inv, isSamePlan(cmp.direct, cmp.bestNow), directEmpty) +
      planCard('最少彩虹方案', cmp.bestFewRainbow, inv, isSamePlan(cmp.bestFewRainbow, cmp.bestNow), '前 ' + Math.max(60, st.count) + ' 颗内未命中') +
      planCard('精确喜欢目标', cmp.bestExact, inv, isSamePlan(cmp.bestExact, cmp.bestNow), '前 ' + Math.max(60, st.count) + ' 颗内未命中') +
    '</div></div>';

    // 逐颗喂食边际收益表（当前有口味且不讨厌目标时）
    const pf = PB.planFeed(mon.taste, st.target);
    if (pf.ok && pf.curve.length) {
      h += '<details data-keep="pb-curve"><summary>当前直接喂「' + esc(tMeta.block) + '」逐颗收益（共 ' + pf.steps + ' 颗，' + pf.startPct + '% → ' + pf.endPct + '%）</summary>' +
        '<div class="card flat"><div class="pb-list"><ul class="rows">' +
        pf.curve.map((c) => '<li><span class="n">第 ' + c.step + ' 颗</span><span class="m"><b>+' + c.pct.toFixed(2) + '%</b> <small>(+' + c.delta.toFixed(2) + '%)</small>' +
          (c.others.length ? ' · <small class="dim">旧项 ' + c.others.map((o) => PB.META[o.stat].short + ' +' + o.pct.toFixed(1) + '%').join(' ') + '</small>' : '') +
          '</span><span class="num">' + (c.step * PB.CFG.BP_COLOR) + ' BP</span></li>').join('') +
        '</ul></div></div></details>';
    }

    // 未来彩虹序列预测（限高滚动 + 仅看命中）
    const rule = { mode: st.mode, like: st.target, hates };
    const scan = PB.findMatches(s, mon, rule, Math.max(200, st.count), 5);
    const rawRows = scan.rows.slice(0, st.count);
    const firstExact = PB.findMatches(s, mon, { mode: 'exact', like: st.target, hates }, 200, 1).hits[0];
    const firstHate = PB.findMatches(s, mon, { mode: 'hate', like: st.target, hates }, 200, 1).hits[0];

    const shownRows = rawRows.filter((r) => {
      if (!st.onlyHits) return true;
      return PB.matches(r, rule);
    });

    h += '<h2>未来彩虹序列<small>td=' + td + ' 起 · 精确 ' + (firstExact ? '#' + firstExact.step : '>200') + ' · 可用 ' + (firstHate ? '#' + firstHate.step : '>200') + '</small></h2>' +
      '<div class="card">' +
        '<div class="pb-ctrl">' +
          '<div class="seg compact">' + [10, 20, 50].map((n) => '<button type="button" class="' + (st.count === n ? 'on' : '') + '" data-act="pb-count" data-v="' + n + '">前 ' + n + ' 颗</button>').join('') + '</div>' +
          '<label><input type="checkbox" data-act="pb-only-hits"' + (st.onlyHits ? ' checked' : '') + '>仅看命中</label>' +
        '</div>';

    if (!shownRows.length) {
      h += '<div class="empty" style="padding:12px 6px">前 ' + st.count + ' 颗内没有命中当前条件的结果。</div>';
    } else {
      h += '<div class="pb-list"><ul class="pb-seq">' + shownRows.map((r) => {
        const isExact = PB.matches(r, { mode: 'exact', like: st.target, hates });
        const isHate = PB.matches(r, { mode: 'hate', like: st.target, hates });
        const needColor = r.hate === st.target ? null : PB.planFeed(r.taste, st.target).steps;
        const cls = isExact ? 'exact' : isHate ? 'ok' : 'dimmed';
        const badge = isExact ? tag('精确', 'gold') : isHate ? tag('可用', 'ok') : '';
        const right = needColor != null
          ? '<b>+' + needColor + ' 彩块</b><br>' + money(r.step * PB.CFG.BP_RAINBOW + needColor * PB.CFG.BP_COLOR) + ' BP'
          : '<span class="dim">讨厌目标</span>';
        return '<li class="' + cls + '">' +
          '<span class="sn">#' + r.step + '</span>' +
          '<span class="sm"><b>' + esc(r.nature || '—') + '</b>' +
            statBadge(r.like, '+', '10%', false) +
            statBadge(r.hate, '-', '20%', true) +
            badge +
          '</span>' +
          '<span class="sr">' + right + '</span>' +
        '</li>';
      }).join('') + '</ul></div>';
    }
    h += '</div>';
    return h;
  }

  function scanView(s, mons) {
    if (!PCC.rng.hasTrainer(s)) return '<div class="note warn">存档缺少训练家编号，无法扫描彩虹序列。</div>';
    let h = ruleCard();
    h += '<div class="card">' +
      '<div class="pb-row-cfg"><span class="lb">扫描范围</span>' +
        '<div class="seg compact" style="margin:0;flex:1;max-width:250px">' +
          [['unopened', '未开口味'], ['team', '队伍中'], ['all', '全部']].map((x) =>
            '<button type="button" class="' + (st.scanScope === x[0] ? 'on' : '') + '" data-act="pb-scan-scope" data-v="' + x[0] + '">' + x[1] + '</button>').join('') +
        '</div>' +
      '</div>' +
      '<div class="pb-swgrid">' +
        '<label class="pb-sw' + (st.scanShiny ? ' on' : '') + '" data-act="pb-scan-shiny"><span>✨ 仅闪光</span><input type="checkbox"' + (st.scanShiny ? ' checked' : '') + '></label>' +
        '<label class="pb-sw' + (st.scanLegend ? ' on' : '') + '" data-act="pb-scan-legend"><span>★ 仅传说</span><input type="checkbox"' + (st.scanLegend ? ' checked' : '') + '></label>' +
      '</div>' +
      '<div class="pb-row-cfg"><span class="lb">最多看未来</span>' +
        '<div class="seg compact" style="margin:0;flex:1;max-width:250px">' +
          [1, 2, 3, 5].map((n) => '<button type="button" class="' + (st.scanSteps === n ? 'on' : '') + '" data-act="pb-scan-steps" data-v="' + n + '">' + n + ' 颗</button>').join('') +
        '</div>' +
      '</div>' +
    '</div>';

    const teamSet = teamUidSet(s);
    const pool = mons.filter((m) => {
      if (st.scanScope === 'team' && !teamSet.has(m.uid)) return false;
      if (st.scanShiny && !m.shiny) return false;
      if (st.scanLegend && !dex.isLegend(m.id)) return false;
      return true;
    });
    const hates = arr(st.hates).filter((k) => k !== st.target && PB.META[k]);
    const hits = PB.scanRoster(s, pool, {
      maxSteps: st.scanSteps,
      mode: st.mode,
      like: st.target,
      hates,
      onlyUnopened: st.scanScope === 'unopened',
    });

    h += '<h2>命中列表<small>' + hits.length + ' 只（点击查看详情）</small></h2>';
    if (!hits.length) {
      h += empty('当前筛选条件下，前 ' + st.scanSteps + ' 颗彩虹方块内没有命中的宝可梦，可放宽条件或增加颗数。');
    } else {
      h += H.picks(hits.slice(0, 60).map((x) => {
        const m = x.mon, r = x.hit;
        const isExact = r.like === st.target;
        const pf = PB.planFeed(r.taste, st.target);
        const totalBp = r.step * PB.CFG.BP_RAINBOW + (pf.ok ? pf.bp : 0);
        const tags = (r.step === 1 ? tag('1 颗出货', 'gold') : tag('#' + r.step + ' 颗', 'ok')) +
          ' ' + (isExact ? tag('精确', 'gold') : tag('可用', ''));
        return H.pick({
          act: 'data-act="pb-pick-go" data-uid="' + esc(m.uid) + '"',
          go: true,
          img: spr(m.id, m.shiny),
          name: (m.shiny ? '✨' : '') + esc(dex.name(m.id)) + ' <small>Lv' + m.level + '</small>',
          sub: '第 #' + r.step + ' 颗 ' + esc(r.nature || '') + ' (+' + esc(PB.META[r.like].short) + '/-' + esc(PB.META[r.hate].short) + ') · 满' + esc(PB.META[st.target].short) + '再喂 ' + (pf.ok ? pf.steps : '-') + ' 块（合 ' + money(totalBp) + ' BP）',
          tags,
        });
      }), 'wide', '');
    }
    return h;
  }

  PCC.views.pokeblock = function () {
    const s = save();
    if (!s) return H.noSave();
    const mons = ownedMons(s);
    let h = inventoryBar(s);
    if(!PCC.world(s).regionUnlocked('unova'))h+='<div class="note warn">合众地区尚未开放。当前只能预览，解锁后才能在游戏中喂方块。</div>';
    h += '<div class="seg" style="margin:0 0 8px">' +
      '<button type="button" class="' + (st.sub === 'single' ? 'on' : '') + '" data-act="pb-sub" data-v="single">单只预测与规划</button>' +
      '<button type="button" class="' + (st.sub === 'scan' ? 'on' : '') + '" data-act="pb-sub" data-v="scan">全盒潜力扫描</button>' +
      '</div>';
    h += st.sub === 'scan' ? scanView(s, mons) : singleView(s, mons);
    return h;
  };

  Object.assign(ui.actions, {
    'pb-sub': (d) => { st.sub = d.v === 'scan' ? 'scan' : 'single'; ui.render(true); },
    'pb-pick-toggle': () => { st.pickOpen = !st.pickOpen; ui.render(true); },
    'pb-pick': (d) => { st.uid = String(d.uid || ''); st.pickOpen = false; ui.render(true); },
    'pb-pick-go': (d) => { st.uid = String(d.uid || ''); st.sub = 'single'; st.pickOpen = false; ui.render(true); },
    'pb-open-species': (d) => openForSpecies(d.id),
    'pb-open-uid': (d) => openForUid(d.uid),
    'pb-filter': (d) => { st.filter = d.v || 'all'; ui.render(true); },
    'pb-count': (d) => { st.count = Math.max(5, Math.min(200, +d.v || 20)); ui.render(true); },
    'pb-only-hits': () => { st.onlyHits = !st.onlyHits; ui.render(true); },
    'pb-scan-scope': (d) => { st.scanScope = d.v || 'unopened'; ui.render(true); },
    'pb-scan-shiny': () => { st.scanShiny = !st.scanShiny; ui.render(true); },
    'pb-scan-legend': () => { st.scanLegend = !st.scanLegend; ui.render(true); },
    'pb-scan-steps': (d) => { st.scanSteps = Math.max(1, Math.min(20, +d.v || 3)); ui.render(true); },
    'pb-mode': (d) => { st.mode = d.v === 'exact' ? 'exact' : 'hate'; ui.render(true); },
    'pb-target': (d) => {
      const k = d.stat;
      if (!PB.META[k]) return;
      st.target = k;
      st.hates = arr(st.hates).filter((x) => x !== st.target);
      ui.render(true);
    },
    'pb-hate': (d) => {
      const k = d.stat;
      if (!PB.META[k] || k === st.target) return;
      const cur = arr(st.hates).filter((x) => x !== st.target);
      const i = cur.indexOf(k);
      if (i >= 0) cur.splice(i, 1); else cur.push(k);
      st.hates = cur;
      ui.render(true);
    },
    'pb-hate-any': () => { st.hates = []; ui.render(true); },
    'pb-preset': (d) => {
      const p = PRESETS.find((x) => x.key === d.preset);
      if (!p) return;
      st.target = p.target;
      st.hates = p.hates.slice();
      ui.render(true);
    },
  });

  PCC.pokeblockView = { openForUid, openForSpecies, state: st };
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* 游戏个体详情中的只读口味预览 */
((P)=>{
  const selector='.mon-modal .mon-card button.gt-tile[data-gt]',pb=P.pokeblock;
  // 图鉴大全 2026-12-14，仅保留明确给出嫌弃口味的形态编号。
  const dislikes=new Map();
  for(const id of [1,2,3,4,5,6,12,25,26,35,36,37,38,43,44,45,49,54,55,58,60,63,64,65,70,71,72,73,80,81,82,86,91,92,93,94,96,97,100,101,102,103,113,114,116,117,120,121,122,124,125,126,129,131,134,135,137,138,139,145,146,150,151,152,153,154,155,156,157,163,164,165,166,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,186,187,188,189,191,192,193,196,199,200,201,202,203,218,219,222,223,224,225,226,228,229,230,233,238,239,242,243,245,249,251,252,253,254,255,256,267,269,270,271,272,273,278,279,280,281,282,283,284,285,295,299,309,310,311,312,314,315,320,321,322,323,324,325,326,331,332,337,339,340,344,345,346,350,357,358,360,361,362,363,364,365,366,367,368,370,378,380,381,382,384,385,386,390,391,392,393,394,395,406,407,411,413,414,415,416,417,420,421,422,423,425,426,429,433,436,437,439,440,441,448,456,457,458,459,460,462,465,467,468,469,471,474,476,479,480,481,482,483,484,485,487,488,489,490,491,492,493,495,496,497,501,502,503,511,512,513,514,515,516,517,518,527,528,535,536,540,541,546,547,548,549,556,561,562,563,570,571,574,575,576,577,578,579,582,583,584,587,590,591,592,593,595,596,603,604,605,606,607,608,609,613,615,616,617,618,631,635,637,641,642,643,646,647,648,649,653,654,655,656,657,658,665,666,667,668,669,670,671,672,673,677,678,681,682,683,684,691,692,693,694,695,698,699,700,702,703,704,705,706,714,715,716,719,720,721,20101,20102,20103,20104,20105,20106,20107,20108,20109,20110,20111,20112,20113,20114,20115,20116,20117,20118,20119,20120,20121,20122,20123,20124,20125,20126,20127,90025,90225,35101,35102,35103,38601,38602,38603,41301,41302,42201,42301,47901,47902,47903,47904,47905,48701,49201,49301,49302,49303,49304,49305,49306,49307,49308,49309,49310,49311,49312,49313,49314,49315,49316,64602,64101,64201,64901,64902,64903,64904,72001,59201,59301,66801,67801,66901,67001,67101,66902,67002,67102,66903,67003,67103,66904,67004,67104,66601,66602,66603,66604,66605,66606,66607,66608,66609,66610,66611,66612,66613,66614,66615,66616,66617,66618,66619,17201,42101,55501,68101,70031,70061,70062,70091,70181,70651,70801,70941,71502,71811,72291,72541,72821,73101,73231,73341,73621,73801,73811,73821,73841,74601,75311,77191])dislikes.set(id,'atk');
  for(const id of [7,8,9,10,11,13,14,15,16,17,18,19,20,21,22,23,24,27,28,29,30,31,32,33,34,39,40,41,42,46,47,48,50,51,52,53,56,57,59,61,62,66,67,68,69,74,75,76,77,78,79,83,84,85,87,88,89,90,95,98,99,104,105,106,107,108,109,110,111,112,115,118,119,123,127,128,130,132,133,136,140,141,142,143,144,147,148,149,158,159,160,161,162,167,168,169,185,190,194,195,197,198,204,205,206,207,208,209,210,211,212,213,214,215,216,217,220,221,227,231,232,234,235,236,237,240,241,244,246,247,248,250,257,258,259,260,261,262,263,264,265,266,268,274,275,276,277,286,287,288,289,290,291,292,293,294,296,297,298,300,301,302,303,304,305,306,307,308,313,316,317,318,319,327,328,329,330,333,334,335,336,338,341,342,343,347,348,349,351,352,353,354,355,356,359,369,371,372,373,374,375,376,377,379,383,387,388,389,396,397,398,399,400,401,402,403,404,405,408,409,410,412,418,419,424,427,428,430,431,432,434,435,438,442,443,444,445,446,447,449,450,451,452,453,454,455,461,463,464,466,470,472,473,475,477,478,486,494,498,499,500,504,505,506,507,508,509,510,519,520,521,522,523,524,525,526,529,530,531,532,533,534,537,538,539,542,543,544,545,550,551,552,553,554,555,557,558,559,560,564,565,566,567,568,569,572,573,580,581,585,586,588,589,594,597,598,599,600,601,602,610,611,612,614,619,620,621,622,623,624,625,626,627,628,629,630,632,633,634,636,638,639,640,644,645,650,651,652,659,660,661,662,663,664,674,675,676,679,680,685,686,687,688,689,690,696,697,701,707,708,709,710,711,712,713,717,718,41201,41202,64601,64501,64801,58501,58601,58502,58602,58503,58603,52101,71001,71101,71002,71102,71003,71103,67601,67602,67603,67604,67605,67606,67607,67608,67609,55001,70151,71151,71271,71301,71421,71501,72081,72121,72141,72481,72571,72601,73021,73031,73061,73081,73191,73541,73591,73731,73761,73831,74281,74451,74481,74751])dislikes.set(id,'spa');
  let chosen=null,tip=null,anchor=null,watch=null,positionTimer=null;
  function close(){
    clearInterval(watch);watch=null;
    clearTimeout(positionTimer);positionTimer=null;
    if(tip)tip.hidden=true;
    anchor=null;
  }
  document.addEventListener('click',e=>{
    const cell=e.target.closest?.('[data-uid],[data-team-uid]');
    if(cell)chosen=cell.dataset.uid||cell.dataset.teamUid;
    else if(!e.target.closest?.('.mon-modal')||e.target.closest('.dc-nav,.dc-x'))chosen=null;
    close();
  },true);
  function resolve(s,card){
    const url=card.querySelector('.dc-hero img.art')?.getAttribute('src')||'';
    const id=Number(url.match(/\/(\d+)\.(?:gif|webp|png)/)?.[1]);
    const shiny=!!card.querySelector('.dc-head h2 .shiny-mk');
    const level=parseInt(card.querySelector('.lvl')?.textContent.replace(/\D/g,''),10);
    const list=(s?.mons||[]).filter(m=>m.id===id&&!!m.shiny===shiny&&m.level===level);
    return list.length===1?list[0]:list.find(m=>String(m.uid)===chosen);
  }
  function show(el){
    const s=P.save.read(),m=resolve(s,el.closest('.mon-card'));
    const rows=m?pb.forecast(s,m,10):[];
    if(!tip){
      tip=document.createElement('div');tip.id='pcc-taste63';tip.setAttribute('role','tooltip');
      tip.style.cssText='position:fixed;pointer-events:none;z-index:2147483647;width:min(334px,calc(100vw - 16px));box-sizing:border-box;padding:12px 15px;background:#191f31;color:#eef3ff;border:1px solid #566380;border-radius:14px;box-shadow:0 10px 34px #0006;font:14px/1.5 system-ui,sans-serif;text-align:left';
      document.body.append(tip);
    }
    anchor=el;tip.hidden=false;
    const label=m?.taste?.h?'下次重抽起':'含首次揭晓';
    const hate=dislikes.get(+m?.id),hit=rows.find(r=>r.hate===hate);
    const advice=!hate?'图鉴暂无建议':m?.taste?.h===hate?'当前已符合 · 可保留':hit?'第 '+hit.step+' 次命中':'10 次内未命中';
    const stat=k=>pb.META[k].flavor[0]+' · '+(k==='atk'?'物攻':pb.META[k].name);
    tip.innerHTML=rows.length?'<div style="font-weight:700;font-size:16px">'+P.util.esc(P.dex.name(m.id))+' · 未来 10 次彩虹方块</div>'+
      '<div style="color:#ffda80;margin:7px 0 9px;font-weight:bold">'+(hate?'建议嫌弃 '+stat(hate)+'　':'')+advice+'</div>'+
      '<div style="display:grid;grid-template-columns:38px 1fr 1fr;font-size:13px;color:#bac6e1;margin-bottom:4px"><span>次序</span><span>嫌弃 −20%</span><span>喜欢</span></div>'+
      rows.map(r=>'<div data-step="'+r.step+'" style="display:grid;grid-template-columns:38px 1fr 1fr;line-height:clamp(18px,4.5vh,27px);border-top:1px solid #ffffff14;'+(r.hate===hate?'background:#ffcf5420;color:#ffda80;font-weight:bold':'color:#ffc0c7')+'"><span style="color:#acbbd6">'+r.step+'</span><span>'+stat(r.hate)+(r.hate===hate?' ✓':'')+'</span><span style="color:#88dec7">'+stat(r.like)+'</span></div>').join('')+
      '<div style="font-size:12px;color:#abbad7;margin-top:6px">'+label+' · 喜欢可后补 · 仅预览，不消耗</div>':
      m?'缺少预测数据，暂时无法显示。':'无法确认个体，请从队伍或电脑重新点开。';
    const position=()=>{
    if(anchor!==el)return;
    const b=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
    const side=b.right+w+12<innerWidth?b.right+10:b.left>w+12?b.left-w-10:Math.max(8,Math.min(innerWidth-w-8,b.right-w));
    tip.style.left=side+'px';
    tip.style.top=Math.max(6,Math.min(innerHeight-h-6,side<b.right&&side+w>b.left?b.bottom+6:b.top-12))+'px';
    };
    position();clearTimeout(positionTimer);positionTimer=setTimeout(position,240);
    if(watch===null)watch=setInterval(()=>{if(!anchor?.isConnected)close();},250);
  }
  document.addEventListener('mouseover',e=>{const el=e.target.closest?.(selector);if(el&&el!==anchor)show(el);},true);
  document.addEventListener('mouseout',e=>{if(anchor&&anchor.contains(e.target)&&!anchor.contains(e.relatedTarget))close();},true);
  document.addEventListener('keydown',e=>{if(['Escape','ArrowLeft','ArrowRight'].includes(e.key)){close();chosen=null;}},true);
  window.addEventListener('scroll',close,true);
  window.addEventListener('resize',close);
  window.addEventListener('blur',close);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)close()});
})(globalThis.PCC);

