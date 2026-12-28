/* 精简版配置：仅保留自动练级、地下洞窟完整套件、只读观测工具与挂机/基础设置。 */
(function (root) {
  'use strict';
  const P = root.PCC;
  if (!P || !P.nav || !P.views || !P.ui || P.split) return;
  const NAME = 'PokeCatch 精简助手';
  P.split = { name: NAME, base: '1.38.4.41' };
  P.caps = { mutate: false, auto: false, casinoAuto: false, geode: true };

  /* ---------- 只读兜底：禁用旧版自动化入口 ---------- */
  const noop = () => {};
  const asyncNoop = async () => ({ changed: false, ordered: true, joined: [] });
  const FIND = { infoButton: 1, revealButton: 1, updateButton: 1, titleButton: 1, gemWindow: 1 };
  class Stopped extends Error {}
  const baseOps = { busy: false, label: '', step: '', stop: noop, blocker: () => '', foreign: () => false, clutter: () => false, Stopped };
  for (const k of Object.keys(FIND)) baseOps[k] = () => null;
  P.ops = new Proxy(baseOps, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? asyncNoop : undefined)) });

  const A = P.ui.actions || {};
  A['under-reset-tab'] = () => {
    try { P.store.set('underTab', 'runs'); } catch (e) {}
    try { P.ui.render(true); } catch (e) {}
  };

  P.runs = Object.assign(P.runs || {}, { cur: null, under: { status: '' }, buddy: { status: '' }, resume: noop, tick: noop, underStep: noop, buddyStep: noop, runCard: () => '', underCard: () => '', buddyCard: () => '', busy: () => false, blocked: () => '', tabOf: () => '', name: () => '' });
  P.host = Object.assign(P.host || {}, { on: false, resume: noop, tick: noop, homeCard: () => '' });
  const screenName = () => { const el = root.document && root.document.querySelector('.screen.active'); return el ? el.id.replace(/^screen-/, '') : ''; };
  P.auto = Object.assign(P.auto || {}, { step: noop, berryStep: noop, screenName, running: () => 0, casino: null, busy: () => false });
  P.hud = Object.assign(P.hud || {}, { tick: noop, reset: noop });
  P.running = () => [];
  if (P.html) P.html.hostNote = () => '';

  /* ---------- 首页导航 ---------- */
  const app = (id) => { for (const g of P.nav) for (const a of g.apps) if (a.id === id) return a; return { id }; };
  const tile = (id, name, desc) => Object.assign({}, app(id), { id, name, desc });
  P.nav = [
    { name: '地下洞窟', apps: [
      tile('under', '地下通道', '在途、本地预测、晶洞'),
      { id: 'plan', name: '每日规划', desc: '按坑洞分配队伍与复核', status(s, now) {
        if (!P.underground.unlocked(s)) return { text: '等待森林徽章' };
        const q = P.underground.quota(s, now);
        return { text: '剩 ' + q.left + ' 趟 · ' + q.slotsMax + ' 个洞' };
      } },
      { id: 'autounder', name: '地下派遣', desc: '按每日规划自动派遣与领取' },
    ] },
    { name: '自动练级', apps: [
      { id: 'up', name: '自动练级', desc: 'Auto-up 队列、路线与用糖' },
      { id: 'training', name: '练级配糖', desc: '单只经验糖果试算' },
    ] },
    { name: '观测工具', apps: [
      tile('nursery', '孵化进度', '蛋位、异色与亲本蛋预测'),
      tile('pokeblock', '宝可方块', '口味与彩虹方块预测'),
      tile('weather', '天气时段', '逐小时天气与潮汐预报'),
      { id: 'wild', name: '路闪候选', desc: '野外异色位与路线候选' },
      { id: 'stones', name: '超级石指南', desc: '地点、限时活动与推演' },
      tile('dex', '图鉴查缺', '地区缺口与获取途径'),
    ] },
    { name: '系统', apps: [
      { id: 'guard', name: '挂机设置', desc: '续跑、定时刷新与操作节奏' },
      tile('settings', '设置', '显示、提醒与数据自检'),
    ] },
  ];

  const ALLOW = new Set([
    'home', 'find60', 'automation', 'up', 'training', 'under', 'plan', 'autounder', 'sim',
    'nursery', 'pokeblock', 'weather', 'wild', 'stones', 'dex', 'mon', 'guard', 'settings',
  ]);
  /* 可选扩展注册钩子（无扩展启用时 100% 静默，不改动任何既有标签或分组） */
  P.allowTab = (id) => { if (typeof id === 'string' && id) ALLOW.add(id); };
  P.addons = P.addons || {
    reservedProviders: [],
    pilotSlots: [],
    register(spec) {
      if (!spec || typeof spec !== 'object') return;
      if (spec.tab) P.allowTab(spec.tab);
      if (typeof spec.reserved === 'function') this.reservedProviders.push(spec.reserved);
      if (typeof spec.pilotStep === 'function') this.pilotSlots.push(spec);
    },
  };
  const setTab = P.ui.setTab;
  P.ui.setTab = function () {
    const args = [].slice.call(arguments);
    if (!ALLOW.has(args[0])) args[0] = 'home';
    return setTab.apply(this, args);
  };

  /* ---------- 视图裁剪 ---------- */
  const wrap = (name, fn) => { const old = P.views[name]; if (typeof old === 'function') P.views[name] = function () { return fn(String(old.apply(this, arguments))); }; };
  wrap('home', (h) => h.replace(/<h2>现在可以做的事[\s\S]*?(?=<h2 class="grp")/, ''));
  const DROP_OPTS = ['markEggs', 'onlyOnScreens', 'hud\\.on'];
  const dropOpt = new RegExp('<label class="opt[^"]*"><input type="checkbox" data-set="(?:' + DROP_OPTS.join('|') + ')"[\\s\\S]*?</label>', 'g');
  wrap('settings', (h) => h.replace(dropOpt, ''));

  /* ---------- 启动 ---------- */
  P.store.ready.then(() => {
    const st = P.store.settings;
    const patch = {};
    for (const k of ['markEggs', 'markCooldown', 'markTradable', 'onlyOnScreens', 'buddyAuto', 'underAuto']) if (st[k]) patch[k] = false;
    if (st.hud && st.hud.on) patch['hud.on'] = false;
    if (st.auto && st.auto.on) patch['auto.on'] = false;
    if (Array.isArray(st.renew) && st.renew.length) patch.renew = [];
    if (Object.keys(patch).length) {
      if (P.store.putMany) P.store.putMany(patch);
      else for (const k of Object.keys(patch)) P.store.put(k, patch[k]);
    }
    Promise.resolve().then(() => {
      if (!ALLOW.has(P.ui.tab)) P.ui.setTab('home');
      P.ui.setVersion((P.app?.version || '') + ' · 精简助手');
      P.ui.render(true);
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
