/* PokeCatch传说精英 · 超级进化。存档只读，进化条件由游戏副本核对。 */
(function (root) {
  'use strict';
  const P = root.PCC;
  if (!P || !P.util || !P.dex) return;
  const { esc, arr } = P.util, dex = P.dex, H = P.html || {};
  const inventory = (s, key, shiny) => {
    // v0.6.231 正常色和异色分属两张表，每项为 [可用数, 镶嵌数]。
    const pair = s?.mega?.[shiny ? 's' : 'g']?.[key];
    const count = i => Math.max(0, Math.floor(Number(pair?.[i]) || 0));
    return { ready: count(0), used: count(1) };
  };
  const keyOf = (uid, stone) => String(uid) + '/' + stone;
  const config = () => P.data?.mega || {};
  const stones = () => arr(config().stones);
  const nameOf = key => (typeof dex.itemName === 'function' ? dex.itemName(key) : String(key));
  let report = null, pending = false;

  // 不把上一个存档的检查结果套到新个体上。只在打开本页时启动核对。
  function check(s) {
    if (pending || !P.engine?.supported || !P.save?.raw || P.ui?.tab !== 'mega' ||
        (report?.save === s && report.data === P.data)) return;
    const serial = P.save.serial, data = P.data;
    pending = true;
    P.engine.sync().then(() => P.engine.call('megaCheck')).then(rows => {
      if (!Array.isArray(rows)) throw new Error('此版本未提供超级进化条件');
      if (serial === P.save.serial && data === P.data) {
        report = { save: s, data, rules: new Map(rows.map(([uid, key, reason]) => [keyOf(uid, key), reason])) };
      }
    }).catch(() => {
      if (serial === P.save.serial) report = { save: s, data, rules: null };
    }).finally(() => {
      pending = false;
      if (P.ui?.tab === 'mega' && report?.save === s) P.ui.invalidate?.();
    });
  }

  function analyze(s) {
    const W = typeof P.world === 'function' ? P.world(s) : null;
    const all = new Map(), byBase = new Map(), byMega = new Map();
    for (const [key, target, base, region] of stones()) {
      const row = { key, target, base, region };
      if (!byBase.has(base)) byBase.set(base, []);
      byBase.get(base).push(row);
      byMega.set(target, row);
    }
    function add(mon, where) {
      if (!mon || mon.uid == null) return;
      all.set(String(mon.uid), { mon, where });
    }
    arr(s?.mons).forEach(m => add(m, ''));
    arr(s?.pension?.mons).forEach(x => add(x?.mon, '寄养中'));
    arr(s?.under?.slots).forEach(sl => arr(sl?.mons).forEach(m => add(m, '探险中')));
    if (W && typeof W.tradingMons === 'function') W.tradingMons().forEach(m => add(m, '交换中'));
    const ready = [], missing = [], occupied = [], evolved = [];
    const rules = report?.save === s && report.data === P.data ? report.rules : null;
    for (const { mon: m, where } of all.values()) {
      const id = +m.id, shiny = !!m.shiny;
      if (dex.isMega?.(id)) {
        const st = byMega.get(id);
        const reason = where || (st ? rules?.get(keyOf(m.uid, 'back')) : '');
        const used = st && inventory(s, st.key, shiny).used;
        evolved.push({ m, st, reason, used, checked: rules?.has(keyOf(m.uid, 'back')) });
        continue;
      }
      for (const st of byBase.get(id) || []) {
        const inv = inventory(s, st.key, shiny);
        const k = keyOf(m.uid, st.key);
        const regionBlock = !!(s?.link && W?.groupOf && W.groupOf(m.reg) !== W.groupOf(st.region));
        const reason = where || (rules?.has(k) ? rules.get(k) : (regionBlock ? '当前分区限制' : ''));
        const entry = { m, st, reason, checked: rules?.has(k) };
        if (!inv.ready) missing.push(entry);
        else if (reason) occupied.push(entry);
        else ready.push(entry);
      }
    }
    const gems = Object.entries(s?.under?.gems || {}).filter(([k, v]) => k.endsWith(':4') && +v > 0);
    return { ready, missing, occupied, evolved, gems, checked: !!rules };
  }
  function summary(s) {
    const a = analyze(s);
    const count = new Set(a.ready.map(x => x.m.uid)).size;
    return count ? { hot: true, text: count + ' 只石头匹配' } :
      { text: '已有 ' + a.evolved.length + ' 只超级形态' };
  }
  function grid(s, list, shiny) {
    const entries = list.map(([key]) => [key, inventory(s, key, shiny)]);
    return '<div class="mega-inv"><span>' + (shiny ? '异色超级石' : '普通超级石') +
      '</span><span>可用</span><span>使用中</span>' + entries.map(([k, v]) =>
        '<span>' + esc(nameOf(k)) + '</span><span>' + v.ready + '</span><span>' + v.used + '</span>'
      ).join('') + '</div>';
  }
  function monLine(x, label, kind, sub) {
    const monHtml = typeof H.mon === 'function' ? H.mon(x.m) : esc(dex.name(x.m.id));
    const tagHtml = typeof H.tag === 'function' ? H.tag(label, kind) : esc(label);
    return '<div class="mega-line"><span>' + monHtml +
      '<div class="meta">' + esc(sub) + '</div></span>' + tagHtml + '</div>';
  }
  function group(title, rows, make, fold) {
    if (!rows.length) return '';
    const name = esc(title) + '（' + rows.length + '）';
    const body = '<div>' + rows.map(make).join('') + '</div>';
    return '<div class="card">' + (fold ? '<details data-keep="mega-' + esc(fold) + '"><summary>' +
      name + '</summary>' + body + '</details>' : '<div class="title">' + name + '</div>' + body) + '</div>';
  }
  const stoneName = x => (x.m.shiny ? '异色' : '普通') + ' · ' + nameOf(x.st.key);
  function view() {
    const s = P.app?.save;
    if (!s) return typeof H.noSave === 'function' ? H.noSave() : '';
    check(s);
    const a = analyze(s), held = stones().filter(([key]) => [true, false].some(shiny => {
      const v = inventory(s, key, shiny);
      return v.ready || v.used;
    }));
    const n = new Set(a.ready.map(x => x.m.uid)).size;
    const tagHtml = (label, kind) => (typeof H.tag === 'function' ? H.tag(label, kind) : esc(label));
    const tierNames = P.data?.tierNames || [];
    let h = '<div class="card"><div class="title">超级进化<span class="sp"></span>' +
      tagHtml('只读', 'ok') + '</div><div class="up-sum"><span>石头匹配 <b>' + n + ' 只</b></span>' +
      '<span>已进化 <b>' + a.evolved.length + ' 只</b></span><span>收集 <b>' + held.length + ' / ' + stones().length +
      '</b></span></div><div class="meta">安装后无法手动取回超级石。等级和星级保留。普通和异色超级石分别统计，喷火龙 X、Y 分开列出。</div>';
    if (!a.checked) h += '<div class="meta">' + (pending ? '正在用游戏引擎核对进化条件…' :
      '仅核对了库存和位置，是否可以进化请以游戏内提示为准。') + '</div>';
    h += '</div>';
    h += group('匹配的进化方案', a.ready, x => monLine(x, x.checked ? '可进化' : '石头匹配', 'ok',
      stoneName(x) + ' → ' + dex.name(x.st.target)));
    if (!a.ready.length) h += '<div class="card">当前没有可用的进化组合。<div class="meta">请核对个体颜色、所在位置和下方库存。</div></div>';
    h += group('暂时无法进化', a.occupied, x => monLine(x, x.reason, 'warn', stoneName(x)));
    h += group('已有的超级形态', a.evolved, x => monLine(x,
      !x.st ? '无石可取' : (x.reason || (x.used ? (x.checked ? '已装备' : '石头使用中') : '无石可取')),
      x.reason ? 'warn' : 'ok', (x.st ? stoneName(x) : '传说或原始形态') + ' · 升星用' +
      (dex.gemTier?.(x.m.id) === 4 ? '至尊' : (tierNames[dex.tier?.(x.m.id)] || '')) + '宝石'));
    h += '<div class="card"><div class="title">至尊宝石<span class="sp"></span><small>共 ' +
      a.gems.reduce((sum, [, n]) => sum + (+n || 0), 0) + ' 颗</small></div>' +
      (a.gems.length ? '<div class="up-sum">' + a.gems.map(([key, n]) => (typeof H.gem === 'function' ? H.gem(key, +n) : esc(key + ' ×' + n))).join('') + '</div>' :
        '<div class="meta">暂无至尊宝石。</div>') + '<div class="meta">' + arr(config().supreme).length +
      ' 种至尊 Mega 和阿尔宙斯全部 18 种形态使用至尊宝石。普通超级形态按自身稀有度升星。可在「培养目标」查看缺口。</div>' +
      '<details data-keep="mega-supreme"><summary>需要至尊宝石的 Mega 形态</summary>' +
      arr(config().supreme).map(id => '<div class="mega-line"><span>' + esc(dex.name(id)) + '</span><span>' + (dex.types?.(id) || []).map(t => (typeof H.typeChip === 'function' ? H.typeChip(t) : esc(t))).join(' ') + '</span></div>').join('') + '</details></div>';
    h += '<div class="card"><div class="title">超级石库存</div>';
    if (!held.length) h += '<div class="meta">暂未收集到超级石。</div>';
    for (const shiny of [false, true]) {
      const list = held.filter(([key]) => { const v = inventory(s, key, shiny); return v.ready || v.used; });
      if (list.length) h += grid(s, list, shiny);
    }
    h += '<details data-keep="mega-all"><summary>查看全部 ' + stones().length + ' 种超级石</summary>' +
      grid(s, stones(), false) + grid(s, stones(), true) + '</details></div>';
    h += '<div class="card"><details data-keep="mega-sources"><summary>超级石获取提示</summary>' +
      '<div class="meta">卡洛斯的剧情会提供部分超级石。留意密阿雷市的御三家、连接洞穴的大嘴娃、大师之塔的路卡利欧和冠军之路的班基拉斯。</div>' +
      '<div class="meta">通关卡洛斯联盟后，开启至尊晶洞还有机会获得化石翼龙、大钢蛇或勾魂眼的进化石。具体条件在游戏的超级石盒中查看。</div></details></div>';
    h += group('缺少对应超级石', a.missing, x => monLine(x, '缺石', 'warn', stoneName(x)), 'missing');
    return h;
  }
  if (P.views) P.views.mega = view;
  P.mega = { view, analyze, inventory, summary };
})(typeof globalThis !== 'undefined' ? globalThis : window);
