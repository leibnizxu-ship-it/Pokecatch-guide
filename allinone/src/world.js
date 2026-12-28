/* PokeCatch小助手 —— 冒险：「图鉴」「天气与时段」「收益」三个应用，以及首页的建议。
 * 数据全部来自沙盒里的游戏副本（engine-world.js）：出没表、天气、图鉴状态都是游戏自己的函数给的，
 * 收益是让游戏的冒险引擎在存档副本里真的走上十几分钟数出来的。
 * 这里只负责界面和调度；要在游戏里动手的（设循环、换章节）交给 ops.js。
 */
(function (root) {
  'use strict';
  const PCC = root.PCC = root.PCC || {};
  const { esc, span, clock, money, arr } = PCC.util;
  const dex = PCC.dex, engine = PCC.engine, store = PCC.store, ui = PCC.ui, H = PCC.html;
  const { tag, typeChip, eta, line, empty } = H;

  const st = {
    status: 'idle', error: '',
    atlas: null, atlasAt: 0, atlasSerial: -1,
    dex: {},              // 地区 → { data, at, serial, loading }
    here: null, hereAt: 0,
    mon: null, monId: 0, monFrom: 'dex',
    fc: {},               // 章节:小时数 → { data, slot, loading }
    loops: null,
    farm: { results: {}, running: false, done: 0, total: 0, error: '', at: 0 },
    tips: null, tipsAt: 0, tipsLoading: false,
  };
  let drawQueued = false;
  const redraw = () => { if (drawQueued) return; drawQueued = true; root.setTimeout(() => { drawQueued = false; ui.render(); }, 100); };

  /* ---------- 引擎 ---------- */
  /* 把当前存档交给引擎；存档没变、引擎也没重启过就不用再交 */
  const sync = () => engine.sync();
  const fail = (e) => String((e && e.message) || e);
  async function loadAtlas() {
    await sync();
    st.atlas = await engine.call('worldAtlas');
    st.atlasAt = Date.now();
    st.atlasSerial = PCC.save.serial;
  }
  function ensure() {
    if (!engine.supported) { st.status = 'failed'; st.error = '当前不是以浏览器扩展方式运行，没有实战引擎。'; return; }
    if (!PCC.app.save || st.status === 'loading') return;
    if (st.status === 'ready') {
      // 进度变了（换章节、抓到新的）隔一会儿刷新；整点也刷新（天气按小时变）
      const stale = (st.atlasSerial !== PCC.save.serial && Date.now() - st.atlasAt > 30000) || Math.floor(st.atlasAt / 3600000) !== Math.floor(Date.now() / 3600000);
      if (stale) { st.atlasAt = Date.now(); loadAtlas().then(redraw, () => {}); }
      return;
    }
    st.status = 'loading';
    st.error = '';
    loadAtlas().then(() => { st.status = 'ready'; }, (e) => { st.status = 'failed'; st.error = fail(e); }).then(() => ui.render(true));
  }
  function gate() {
    if (!PCC.app.save) return H.noSave();
    ensure();
    if (st.status === 'failed') return '<div class="note bad"><b>实战引擎没能启动</b>：' + esc(st.error) + '<div class="acts"><button class="btn small" data-act="world-retry" type="button">重试</button></div></div>';
    if (st.status !== 'ready' || !st.atlas) return '<div class="card">正在启动实战引擎…<br><small>第一次要等几秒。</small></div>';
    return '';
  }
  /* 取一份按「键」缓存的数据；过期了在后台重取，期间先显示旧的 */
  function cached(box, key, fresh, load) {
    let e = box[key];
    if (!e) e = box[key] = { data: null, at: 0, serial: -1, loading: false, error: '' };
    if (!e.loading && (!e.data || !fresh(e))) {
      e.loading = true;
      e.error = '';
      sync().then(load).then((data) => { e.data = data; e.at = Date.now(); e.serial = PCC.save.serial; }, (err) => { e.error = fail(err); e.at = Date.now(); })
        .then(() => { e.loading = false; redraw(); });
    }
    return e;
  }
  const hourOf = (ms) => Math.floor(ms / 3600000);
  /* 存档没变、没跨整点就算新鲜；变了也至少隔 45 秒再重算 */
  const freshEnough = (e) => hourOf(e.at) === hourOf(Date.now()) && (e.serial === PCC.save.serial || Date.now() - e.at < 45000) && !(e.error && Date.now() - e.at > 15000);

  /* ---------- 小部件 ---------- */
  const pctText = (x) => (x >= 0.995 ? '100%' : x >= 0.1 ? Math.round(x * 100) + '%' : x >= 0.01 ? (x * 100).toFixed(1) + '%' : x > 0 ? '<1%' : '0%');
  const hidden = (state) => state === 'unknown';
  const shownName = x => x.name || dex.name(x.id);
  const sprOf = (x, cls) => { const src = ui.sprite(x.id, false); return src ? '<img class="spr' + (hidden(x.state) ? ' dark' : '') + (cls ? ' ' + cls : '') + '" alt="" loading="lazy" decoding="async" src="' + src + '">' : ''; };
  const condText = (conds, keys) => keys.map((k) => { const c = conds[k]; return c ? (c.icon ? c.icon + ' ' : '') + c.name : k; }).join(' + ');
  const condIcons = (conds, keys) => keys.map((k) => (conds[k] && conds[k].icon) || '').join('');
  const STATE = { caught: ['已登记', 'ok'], lost: ['登记过，现在没有', 'warn'], seen: ['见过', ''], unknown: ['没见过', ''] };
  const regionPick = (setting, regions, value) => '<select data-set="' + setting + '">' + regions.map((r) => '<option value="' + r.key + '"' + (value === r.key ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select>';
  const seg = (setting, value, options) => '<div class="seg">' + options.map((o) => '<button type="button" data-act="world-set" data-path="' + setting + '" data-value="' + o[0] + '" class="' + (String(value) === String(o[0]) ? 'on' : '') + '">' + esc(o[1]) + '</button>').join('') + '</div>';

  /* ---------- 怎么拿到这一只 ---------- */
  function evoNeed(evo) {
    if (evo.ready) return '现在就能进化';
    if (evo.item) return '用「' + evo.itemName + '」进化' + (evo.have ? '（背包里有）' : '（还没有这个道具）');
    if (evo.level) return '升到 Lv' + evo.level + ' 进化' + (evo.best ? '（现在最高 Lv' + evo.best + '）' : '');
    return '进化';
  }
  function srcText(src, conds, now) {
    let t = src.place + '（' + src.chapter + '）占 ' + pctText(src.pct);
    if (src.on) t += src.battles ? '，约 ' + src.battles + ' 场野生遭遇抓到一只' : '';
    else t += '，只在' + condText(conds, src.when) + '出现' + (src.next ? '，下次 ' + clock(src.next, now) : src.open ? '，这几天没有合适的时段' : '');
    return t;
  }
  const ZONE_STATE = { open: '现在开放', sealed: '被封印，要先解谜', locked: '条件还没满足', closed: '现在不在开放时段', done: '已捕获', wait: '这周的形态已经抓过' };
  function howText(how, conds, now) {
    const o = how.other || {};
    switch (how.kind) {
      case 'evolve': return '由手里的' + how.evo.fromName + evoNeed(how.evo);
      case 'wild': return '野生：' + srcText(how.src, conds, now);
      case 'via': return '先拿到' + how.evo.fromName + '（' + howText(how.pre, conds, now) + '），再' + evoNeed(how.evo);
      case 'zone': return '传说区域：' + o.place + '，' + (ZONE_STATE[o.state] || o.state) + (o.when ? '（' + o.when + '）' : '');
      case 'roam': return o.ch != null ? '游走传说：现在在「' + o.chapter + '」' + (o.until ? '，待到 ' + clock(o.until, now) : '') + (o.free ? '' : '（还没解锁）') : '游走传说（还没解锁）';
      case 'gift': return '礼物：' + o.place + '（' + o.chapter + '）' + (o.pick ? '，几选一' : '') + (o.open ? '' : '，还没到那一章');
      case 'static': return '固定遭遇：' + o.place + '（' + o.chapter + '）' + (o.open ? '' : '，还没到那一章');
      case 'egg': return '蛋：' + o.place + '（' + o.chapter + '）会给一颗' + (o.open ? '' : '，还没到那一章');
      case 'fossil': return '化石复活：' + o.place + '（' + o.chapter + '），需要「' + o.itemName + '」' + (o.have ? '（背包里有）' : '（还没有）');
      case 'npc': return '和城镇里的人交换：在' + o.place + '用' + o.giveName + '换' + (o.have ? '（你有）' : '');
      case 'casino': return '游戏城的奖品：' + o.place + (o.open ? '' : '（还没开放）');
      case 'under': return '地下通道探险带回的化石' + (o.open ? '' : '（地下通道还没开放）');
      case 'phenomenon': return '只在合众的「现象」里出现' + (o.open ? '' : '（合众还没开放）');
      case 'routeEgg': return '路上偶尔捡到的蛋：' + o.place + '（' + o.chapter + '）' + (o.open ? '' : '，还没到那一章');
      case 'breed': return '培育屋：放入' + o.parentName + '和百变怪，生出来的蛋就是它' + (o.open ? '' : '（培育屋还没开放）');
      case 'breedVia': return (how.pre.kind === 'have' ? '把' + how.parentName : '先拿到' + how.parentName + '（' + howText(how.pre, conds, now) + '），再把它') + '和百变怪放进培育屋，生出来的蛋就是它';
      case 'later': return '以后才到得了：' + how.src.place + '（' + how.src.chapter + '）';
      case 'have': return '手里已经有';
      default: return '没有找到常规途径（可能来自团体战或活动）';
    }
  }
  /* 一个词的归类，用来给缺失列表分段 */
  function howGroup(how) {
    if (how.kind === 'evolve') return how.evo.ready ? 'evolve' : 'grow';
    if (how.kind === 'wild') return how.src.on ? 'now' : 'timed';
    if (how.kind === 'none' || how.kind === 'later' || how.score >= 2000) return 'far';
    return 'other';
  }
  const GROUPS = [['evolve', '现在进化就有'], ['now', '现在就能抓'], ['timed', '要等时段或天气'], ['grow', '手里有前一形态'], ['other', '别的途径'], ['far', '暂时拿不到']];

  /* ---------- 图鉴 ---------- */
  function hereHtml(now) {
    const e = cached(st, 'hereBox', freshEnough, () => engine.call('worldHere', {}));
    const d = e.data;
    if (!d) return e.error ? '<div class="note bad">' + esc(e.error) + '</div>' : '<div class="card">正在看这一章出什么…</div>';
    let h = '<div class="meta" style="margin:8px 2px 0">' + esc(d.chapter) + '</div>';
    if (!d.routes.length) return h + empty('这一章没有野生宝可梦。');
    h += d.routes.map((r) => {
      const on = r.list.filter((p) => p.on), off = r.list.filter((p) => !p.on);
      const chip = (p) => H.pick({ act: 'data-act="mon-open" data-id="' + p.id + '" data-from="dex"', go: true, img: sprOf(p), name: esc(shownName(p)), title: shownName(p),
        sub: p.on ? '占 ' + pctText(p.pct) : esc(condText(d.conds, p.when)) || '—', tags: p.state === 'caught' ? tag('已登记', 'ok') : p.on ? tag('现在会出', 'gold') : '' });
      return '<div class="card"><div class="title"><span>' + esc(r.place) + '</span><small>' + (r.indoor ? '室内' : r.weather ? r.weather.icon + ' ' + esc(r.weather.name) : '晴') + '</small><span class="sp"></span>' +
        (r.shut ? tag('现在潮位不对，进不去', 'warn') : '<small>野生 ' + r.wild + ' 场' + (r.trainers ? ' · 训练家 ' + r.trainers : '') + '</small>') + '</div>' +
        H.picks(on.map(chip), 'dense') +
        (off.length ? '<div class="meta">条件满足时才出：</div>' + H.picks(off.map(chip), 'dense') : '') + '</div>';
    }).join('');
    return h;
  }
  /* lost = 只列「登记过、现在手里没有」的；否则只列从没收集过的 */
  function missingHtml(d, now, lost) {
    const miss = d.list.filter((x) => (lost ? x.state === 'lost' : x.state !== 'caught' && x.state !== 'lost')).sort((a, b) => a.score - b.score);
    if (!miss.length) return lost ? '<div class="note ok"><b>这个地区没有「登记过、现在手里没有」的。</b></div>' : '<div class="note ok"><b>这个地区登记过的种类全了。</b>' + (d.list.some((x) => x.state === 'lost') ? '有些登记过、现在手里没有，看「登记过」。' : '') + '</div>';
    const by = {};
    miss.forEach((x) => { const g = howGroup(x.how); (by[g] = by[g] || []).push(x); });
    return GROUPS.filter((g) => by[g[0]]).map(([g, title]) => '<h2>' + title + '<small>' + by[g].length + ' 种</small></h2>' +
      H.picks(by[g].map((x) => H.pick({ act: 'data-act="mon-open" data-id="' + x.id + '" data-from="dex"', go: true, img: sprOf(x), name: '<span class="no">' + dex.no(x.id) + '</span> ' + esc(shownName(x)),
        sub: esc(howText(x.how, d.conds, now)), title: shownName(x), tags: (x.state === 'lost' ? tag('登记过、现在没有', 'warn') : tag('没收集过', 'ok')) + (x.legend ? tag('传说', 'gold') : '') })), true)).join('');
  }
  function gridHtml(d) {
    return H.picks(d.list.map((x) => {
      const g = x.how ? howGroup(x.how) : '';
      return H.pick({ act: 'data-act="mon-open" data-id="' + x.id + '" data-from="dex"', go: true, img: sprOf(x), name: esc(shownName(x)), sub: dex.no(x.id), title: shownName(x), dim: x.state === 'lost',
        tags: x.state === 'caught' ? '' : g === 'now' ? tag('现在能抓', 'ok') : g === 'evolve' ? tag('进化就有', 'gold') : x.state === 'lost' ? tag('登记过', 'warn') : '' });
    }), 'dense') + '<p class="meta" style="margin:4px 2px">灰的 = 登记过、现在没有 · 黑影 = 没见过</p>';
  }
  PCC.views.dex = function () {
    const g = gate();
    if (g) return g;
    const A = st.atlas, set = store.settings, now = PCC.now();
    const regions = A.regions.filter((r) => r.open && r.total);
    const region = regions.find((r) => r.key === set.dexRegion) || regions.find((r) => r.key === A.region) || regions[0];
    if (!region) return empty('还没有开放的地区。');
    const filter = ['missing', 'lost', 'here', 'all'].indexOf(set.dexFilter) >= 0 ? set.dexFilter : 'missing';
    const sv = PCC.app.save, seen = PCC.dexSeen(sv);
    let h = '<div class="card">' + line('图鉴', '<b>' + seen.n + '</b> / ' + seen.max + ' <small>登记过就算，放生了也算</small>') +
      line('拥有', '<b>' + PCC.dexCount(sv) + '</b> / ' + (PCC.data.dexTotal || '?') + ' <small>登记过、现在手里也有</small>') +
      '<div class="title" style="margin-top:6px"><span>' + regionPick('dexRegion', regions, region.key) + '</span><span class="sp"></span><span class="num"><b>' + region.have + '</b> / ' + region.total + '</span></div>' +
      '<div class="bar' + (region.have >= region.total ? ' done' : '') + '"><i style="width:' + Math.round(100 * region.have / Math.max(1, region.total)) + '%"></i></div>' +
      '<div class="meta" style="margin:0">' + esc(regions.map((r) => r.name + ' ' + r.have + '/' + r.total).join(' · ')) + '</div></div>';
    h += seg('dexFilter', filter, [['missing', '未收集'], ['lost', '登记过'], ['here', '这一章出什么'], ['all', '全部']]);
    if (filter === 'here') return h + hereHtml(now);
    const e = cached(st.dex, region.key, freshEnough, () => engine.call('worldDex', { region: region.key }));
    if (!e.data) return h + (e.error ? '<div class="note bad">' + esc(e.error) + '</div>' : '<div class="card">正在查这个地区的每一只去哪拿…</div>');
    if (filter !== 'all') {
      const L = e.data.list, never = L.filter((x) => x.state !== 'caught' && x.state !== 'lost').length, lost = L.filter((x) => x.state === 'lost').length;
      h += '<div class="meta" style="margin:0 2px 6px">' + (filter === 'lost' ? '<b>登记过</b>：放生或换走了，不算「拥有」。' + lost + ' 种。' : '<b>未收集</b>：从没登记过。' + never + ' 种' + (lost ? '；另有 ' + lost + ' 种在「登记过」里。' : '。')) + '</div>';
    }
    const q=String(ui.query('dexq')||'').trim().toLowerCase();
    h+='<input class="search guide-search" type="search" data-input="dexq" autocomplete="off" value="'+esc(ui.query('dexq'))+'" placeholder="在当前地区查名字、编号或属性">';
    const shown=q ? {...e.data, list:e.data.list.filter(x=>[x.name,dex.no(x.id),...dex.types(x.id).map(dex.typeName)].join(' ').toLowerCase().includes(q))}:e.data;
    const visible=shown.list.filter(x=>filter==='all'||(filter==='lost'?x.state==='lost':x.state!=='caught'&&x.state!=='lost'));
    h += q&&!visible.length ? empty('当前条件下没有匹配项，请尝试切换到「全部」。') : filter === 'all' ? gridHtml(shown) : missingHtml(shown, now, filter === 'lost');
    return h;
  };

  /* 一只宝可梦的详情 */
  function openMon(id, from) {
    st.monId = +id;
    st.mon = null;
    st.monFrom = from || 'dex';
    ui.setTab('mon');
    sync().then(() => engine.call('worldSpecies', { id: +id })).then((d) => { if (st.monId === +id) st.mon = d || { missing: true }; }, (e) => { if (st.monId === +id) st.mon = { error: fail(e) }; }).then(() => ui.render(true));
  }
  PCC.views.mon = function () {
    if (!st.monId) return empty('从「图鉴」里点一只宝可梦来看。');
    const d = st.mon, now = PCC.now();
    if (!d) return '<div class="card">正在查…</div>';
    if (d.error || d.missing) return '<div class="note bad">' + esc(d.error || '游戏里没有这个种类。') + '</div>';
    const stt = STATE[d.state] || [d.state, ''];
    const src = ui.sprite(d.id, false);
    let h = '<div class="card"><div class="big' + (hidden(d.state) ? ' unknown' : '') + '">' + (src ? '<span class="pic"><img alt="" src="' + esc(src) + '"></span>' : '') +
      '<div><div class="title"><span style="font-size:16px">' + esc(shownName(d)) + '</span></div><div class="meta">' + dex.no(d.id) + (hidden(d.state) ? '' : ' · ' + d.types.map(typeChip).join(' ')) + '</div>' +
      '<div>' + tag(stt[0], stt[1]) + (d.legend ? ' ' + tag('传说', 'gold') : '') + '</div>' +
      (d.catch ? '<div class="meta" style="margin:6px 0 0">每个球的捕获率 ' + pctText(d.catch) + '</div>' : '') + '</div></div>' +
      (d.how ? '<div class="note' + (howGroup(d.how) === 'now' || howGroup(d.how) === 'evolve' ? ' ok' : '') + '" style="margin-bottom:0"><b>最省事的办法</b><br>' + esc(howText(d.how, d.conds, now)) + '</div>' : '') +
      (d.state === 'caught' && PCC.pokeblockView ? '<div class="acts"><button class="btn small" data-act="pb-open-species" data-id="' + d.id + '" type="button">预测口味</button></div>' : '') + '</div>';
    if (d.wild.length || d.later.length) {
      h += '<h2>野生<small>' + (d.wild.length ? d.wild.length + ' 处' : '') + '</small></h2><div class="card flat"><ul class="rows">' +
        d.wild.map((s) => '<li><span class="n">' + pctText(s.pct) + '</span><span class="m">' + esc(s.place) + ' <small>' + esc(s.chapter) + ' · Lv' + s.min + (s.max > s.min ? '–' + s.max : '') + '</small><br><small>' +
          (s.on ? '<span class="good">现在会出</span>' + (s.battles ? ' · 约 ' + s.battles + ' 场抓到' : '') : '只在' + esc(condText(d.conds, s.when)) + '出现' + (s.next ? ' · 下次 ' + esc(clock(s.next, now)) : ' · 这几天没有')) +
          '</small></span></li>').join('') +
        d.later.map((s) => '<li class="dimmed"><span class="n">' + pctText(s.pct) + '</span><span class="m">' + esc(s.place) + ' <small>' + esc(s.chapter) + ' · 还没到这一章</small></span></li>').join('') + '</ul></div>';
    }
    const others = d.other.map((o) => howText({ kind: o.kind, other: o, score: 0 }, d.conds, now));
    if (d.evo) others.unshift('由' + d.evo.fromName + evoNeed(d.evo) + (d.evo.owned ? '（手里有）' : '（手里没有）'));
    if (others.length) h += '<h2>别的途径</h2><div class="card flat"><ul class="rows">' + others.map((t) => '<li><span class="m">' + esc(t) + '</span></li>').join('') + '</ul></div>';
    if (d.next.length && !hidden(d.state)) {
      h += '<h2>它能进化成</h2>' + H.picks(d.next.map((e) => H.pick({ act: 'data-act="mon-open" data-id="' + e.to + '" data-from="' + esc(st.monFrom) + '"', go: true, img: sprOf({ id: e.to, state: e.state }),
        name: esc(hidden(e.state) ? '???' : e.name), sub: dex.no(e.to) + (e.level ? ' · Lv' + e.level : e.item ? ' · 用「' + esc(e.item) + '」' : ''), tags: e.state === 'caught' ? tag('已登记', 'ok') : '' })), '');
    }
    if (!d.wild.length && !d.later.length && !others.length) h += '<div class="card"><span class="dim">没有找到常规的获取途径，可能来自团体战或活动。</span></div>';
    return h;
  };

  /* ---------- 天气与时段 ---------- */
  const MOON = { full: '🌕 满月', new: '🌑 新月', wane: '🌘 渐亏', wax: '🌒 渐盈' };
  function timeChips(now) {
    const T = st.atlas && st.atlas.time;
    if (!T) return '';
    const chip = (x, until, label) => (x ? '<span class="chip">' + (x.icon || '') + ' <b>' + esc(x.name) + '</b>' + (until ? ' <span>' + label + ' ' + eta(until, false, '现在') + '</span>' : '') + '</span>' : '');
    return chip(T.phase, T.phase && T.phase.until, '还有') + chip(T.season, T.season && T.season.until, '还有') + chip(T.tide, T.tide && T.tide.until, '还有') +
      (T.moon ? '<span class="chip"><b>' + (MOON[T.moon] || T.moon) + '</b></span>' : '');
  }
  PCC.views.weather = function () {
    const g = gate();
    if (g) return g;
    const A = st.atlas, set = store.settings, now = PCC.now();
    const chapters = [];
    A.regions.filter((r) => r.open).forEach((r) => r.chapters.forEach((c) => chapters.push({ ch: c.ch, name: r.name + ' · ' + c.name })));
    const ch = chapters.some((c) => c.ch === set.wxChapter) ? set.wxChapter : A.here;
    const hours = [12, 24, 48].indexOf(set.wxHours) >= 0 ? set.wxHours : 24;
    let h = '<div class="chips" style="margin:0 0 8px">' + timeChips(now) + '</div>';
    h += '<div class="card"><div class="line"><span>章节</span><span><select data-set="wxChapter" data-num><option value="-1"' + (set.wxChapter < 0 || ch === A.here ? ' selected' : '') + '>正在走的这一章（' + esc(A.hereName) + '）</option>' +
      chapters.filter((c) => c.ch !== A.here).map((c) => '<option value="' + c.ch + '"' + (c.ch === ch && ch !== A.here ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></span></div>' +
      '<div class="line"><span>看多久</span><span><select data-set="wxHours" data-num>' + [12, 24, 48].map((n) => '<option value="' + n + '"' + (n === hours ? ' selected' : '') + '>' + n + ' 小时</option>').join('') + '</select></span></div></div>';
    const e = cached(st.fc, ch + ':' + hours, (x) => hourOf(x.at) === hourOf(Date.now()) && !(x.error && Date.now() - x.at > 15000), () => engine.call('worldForecast', { ch, hours }));
    const d = e.data;
    if (!d) return h + (e.error ? '<div class="note bad">' + esc(e.error) + '</div>' : '<div class="card">正在取预报…</div>');
    const n = d.slots.length;
    const cls = (i, extra) => 'c' + (d.phases[i] === 'night' ? ' night' : '') + (i === 0 ? ' first' : '') + (i === n - 1 ? ' last' : '') + (extra || '');
    let grid = '<div class="tl" style="--n:' + n + '"><span class="lab"></span>' + d.slots.map((s, i) => '<span class="hr">' + (i % 3 === 0 ? new Date(s).getHours() + ':00' : '') + '</span>').join('');
    grid += '<span class="lab">昼夜</span>' + d.phases.map((k, i) => '<span class="' + cls(i) + '" title="' + esc((d.conds[k] || {}).name || '') + '">' + ((d.conds[k] || {}).icon || '') + '</span>').join('');
    if (d.tides) grid += '<span class="lab">潮汐</span>' + d.tides.map((k, i) => '<span class="' + cls(i) + '" title="' + esc((d.conds[k] || {}).name || '') + '">' + ((d.conds[k] || {}).icon || '') + '</span>').join('');
    d.routes.forEach((r) => {
      grid += '<span class="lab" title="' + esc(r.place) + '">' + esc(r.place) + '</span>' + (r.indoor
        ? '<span class="c in">室内，没有天气</span>'
        : r.keys.map((k, i) => '<span class="' + cls(i, k ? '' : ' dry') + '" title="' + esc(k ? ((d.conds[k] || {}).name || k) : '晴') + '">' + (k ? ((d.conds[k] || {}).icon || '') : '·') + '</span>').join(''));
    });
    grid += '</div>';
    h += '<h2>逐小时预报<small>' + esc(d.chapter) + '</small></h2><div class="card"><div class="scroll-x">' + grid + '</div>' +
      '<div class="meta" style="margin:8px 0 0">空白 = 晴。' + esc(Object.keys(d.conds).filter((k) => d.routes.some((r) => r.keys.indexOf(k) >= 0)).map((k) => d.conds[k].icon + ' ' + d.conds[k].name).join(' · ')) + '</div></div>';
    if (d.special.length) {
      h += '<h2>看条件才出的宝可梦<small>' + d.special.length + ' 种</small></h2>' + H.picks(d.special.map((x) => H.pick({ act: 'data-act="mon-open" data-id="' + x.id + '" data-from="weather"', go: true, img: sprOf(x),
        name: esc(shownName(x)), sub: esc(condText(d.conds, x.when)) + '<br>' + esc(x.places.join('、')) + ' · 占 ' + pctText(x.pct), title: shownName(x),
        tags: (x.on ? tag('现在会出', 'ok') : '') + (x.state === 'caught' ? '' : tag('没登记', 'gold')) })), true);
    }
    return h;
  };

  Object.assign(ui.actions, {
    'world-retry': () => { st.status = 'idle'; ensure(); ui.render(true); },
    'world-set': (d) => { store.put(d.path, d.value); ui.render(true); },
    'mon-open': (d) => openMon(d.id, d.from),
  });

  PCC.atlas = {
    state: st, sync,
    howLine: (d) => (d && d.how ? howText(d.how, d.conds || {}, PCC.now()) : ''),
    tips: () => null,
    tipsLink: () => '',
    chips: () => (st.atlas && hourOf(st.atlasAt) === hourOf(Date.now()) ? timeChips(PCC.now()) : ''),
    nowText() {
      const T = st.atlas && st.atlas.time;
      return T && T.phase ? [T.phase, T.season, T.tide].filter(Boolean).map((x) => x.name).join(' · ') : '';
    },
    tick() {},
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
