/* PokeCatch小助手 —— 游戏页面是不是真的能用。
 *
 * 所有自动流程动手之前都问一句 PCC.page.blocker()（ops.blocker 里就带着它）：页面白屏、游戏脚本卡住、
 * 存档好几分钟没变、标签页在后台……这些时候点什么都没用，宁可等。每秒判断一次（main.js › tick 调用 check）。
 *
 * 看的东西（都只读）：
 *   · 游戏的界面在不在：#tabs、.screen 这些元素有没有、看不看得见；标题画面、更新弹窗单独认；
 *   · 游戏脚本活着没有：游戏每 5 秒往 localStorage 的 pokecatch.clock 写一次时钟读数（core.js › gameClock）；
 *   · 存档：读得到吗、冒险进行中时多久没变了；
 *   · 网络：navigator.onLine（只影响要登录、要服务器的每日活动和世界首领）。
 *
 * 白屏的判断故意很严：页面打开满 60 秒、标签页在前台满 20 秒、文档里一个游戏界面元素都没有、
 * 没有标题画面也没有更新弹窗，而且这样连续 30 秒，才算白屏。小助手从不自己刷新页面——
 * 只在面板顶上提示，由你点「刷新页面」。游戏更新弹窗的「重新加载」（main.js › guard）另有次数上限。
 */
(function (root) {
  'use strict';
  const PCC = root.PCC = root.PCC || {};
  const doc = root.document;
  const { esc, span } = PCC.util;
  const q = (sel) => doc.querySelector(sel);

  const BOOT = Date.now();
  const BLANK_AFTER = 60000, BLANK_HOLD = 30000, VISIBLE_HOLD = 20000, BEAT_DEAD = 60000, SAVE_STALL = 5 * 60000;
  const NAMES = { ok: '正常', loading: '游戏还在加载', hidden: '标签页在后台', title: '停在标题画面', sleep: '游戏在休眠画面', update: '游戏有新版本', conflict: '发现两份存档', blank: '页面像是白屏', frozen: '游戏脚本没有在跑', stalled: '存档很久没变', nosave: '读不到存档' };

  const P = PCC.page = {
    state: 'loading', why: '', since: BOOT, net: true, visibleSince: doc.hidden ? 0 : BOOT, suspectSince: 0, log: [],
    /* 自动流程现在能不能动：返回理由，空串 = 能。net：这一步要连服务器（每日活动、世界首领） */
    blocker(net) {
      if (P.state === 'conflict' || P.state === 'blank' || P.state === 'frozen' || P.state === 'stalled' || P.state === 'nosave' || P.state === 'loading') return P.why;
      if (net && !P.net) return '浏览器显示没有联网，要连服务器的这一步先等等';
      return '';
    },
    usable() { return !P.blocker(); },
    name: (k) => NAMES[k] || k,
  };

  function visibleEl(sel) {
    const el = q(sel);
    if (!el) return false;
    if (typeof el.checkVisibility === 'function') return el.checkVisibility();
    if (el.offsetParent !== null) return true;
    const cs = root.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }
  function set(state, why) {
    if (P.state === state && P.why === why) return;
    if (P.state !== state) {
      P.log.unshift({ at: Date.now(), from: P.state, to: state, why });
      P.log.length = Math.min(P.log.length, 20);
      if (PCC.rec && state !== 'loading') PCC.rec.log('sys', '页面状态：' + (NAMES[P.state] || P.state) + ' → ' + (NAMES[state] || state) + (why ? '（' + why + '）' : ''), state === 'ok');
      P.since = Date.now();
    }
    P.state = state;
    P.why = why;
  }

  /* 每秒一次 */
  P.check = function () {
    const now = Date.now();
    if (doc.hidden) P.visibleSince = 0; else if (!P.visibleSince) P.visibleSince = now;
    P.net = root.navigator.onLine !== false;
    const ops = PCC.ops;
    const title = doc.body && doc.body.classList.contains('titled');
    const updateBtn = ops && ops.updateButton ? ops.updateButton() : null;
    P.updateBtn = updateBtn;
    const update = !!updateBtn;
    const clock = PCC.gameClock;
    const beatAge = clock && clock.changedAt ? now - clock.changedAt : now - BOOT;
    const visibleFor = P.visibleSince ? now - P.visibleSince : 0;
    if (update) return set('update', '游戏弹出了「有新版本！」');
    if (q('#modal-root > .modal.cl-modal')) return set('conflict', '游戏弹出了「发现两份存档」，请先手动选择要保留的存档');
    if (title) return set('title', '游戏还停在标题画面');
    if (doc.hidden) return set('hidden', '标签页在后台');
    const gameUi = !!(q('#tabs') || q('.screen')), screenOn = visibleEl('.screen.active') || visibleEl('#tabs');
    if (q('.sleep-fx') || doc.documentElement.classList.contains('sleeping')) return set('sleep', '游戏处于休眠画面');
    // 白屏：严格的几个条件同时满足、而且持续一阵才算（宁可漏报，不误报）
    const suspect = !gameUi && now - BOOT > BLANK_AFTER && visibleFor > VISIBLE_HOLD;
    if (suspect) { if (!P.suspectSince) P.suspectSince = now; } else P.suspectSince = 0;
    if (suspect && now - P.suspectSince >= BLANK_HOLD) return set('blank', '页面上找不到游戏的界面（白屏或者没加载出来），点「刷新页面」试试');
    if (!gameUi || !screenOn) return set('loading', '游戏还在加载');
    // 游戏脚本卡住：前台满 1 分钟以后，游戏的时钟读数 1 分钟以上没写过（含启动后从未写过）
    if (clock && visibleFor > BEAT_DEAD && beatAge > BEAT_DEAD) return set('frozen', '游戏的时钟 ' + span(beatAge) + ' 没有走（页面可能卡住了），点「刷新页面」试试');
    const s = PCC.save.read();
    if (!s) return set('nosave', '读不到游戏存档');
    // 存档停滞：冒险在走（有路线、没在等玩家选择）、标签页在前台，存档却 5 分钟没变
    const adv = s.adv || {}, moving = !adv.paused && Array.isArray(adv.nodes) && adv.nodes.length > 0 && !adv.pending && !(ops && ops.foreign && ops.foreign());
    const saveAge = now - (PCC.save.changedAt || now);
    if (moving && visibleFor > SAVE_STALL && saveAge > SAVE_STALL) return set('stalled', '冒险在进行，存档却 ' + span(saveAge) + ' 没有变化，自动操作先停下');
    set('ok', '');
  };

  /* 面板顶上的提示：页面有问题、引擎起不来时显示，带「刷新页面」「重试引擎」 */
  P.banner = function () {
    const e = PCC.engine, bad = P.state === 'blank' || P.state === 'frozen' || P.state === 'stalled';
    const conflict = P.state === 'conflict';
    const engineBad = e && e.supported && e.status === 'failed';
    const off = !P.net, reload = PCC.app && PCC.app.reloadNote;
    if (!bad && !conflict && !engineBad && !off && !reload) return '';
    let h = '<div class="note ' + (bad ? 'bad' : 'warn') + ' pagebar">';
    if (bad) h += '<b>' + esc(NAMES[P.state]) + '</b>：' + esc(P.why) + '。<br><small>自动流程都先停着；小助手不会自己刷新页面。</small>';
    else if (conflict) h += '<b>' + esc(NAMES.conflict) + '</b>：' + esc(P.why) + '。<br><small>已暂停所有自动操作，等你确认后再继续。</small>';
    else if (off) h += '<b>没有联网</b>：在线存档和每日阵容更新可能延后。';
    if (reload) h += (bad || conflict || off ? '<br>' : '') + esc(reload) + '。';
    if (engineBad) h += (bad || conflict || off ? '<br>' : '') + '<b>实战引擎没有起来</b>：' + esc(e.error || '原因不明') + (e.retryAt > Date.now() ? '，' + esc(span(e.retryAt - Date.now(), true)) + '后自动再试（第 ' + (e.tries + 1) + ' / ' + e.maxTries + ' 次）' : e.tries >= e.maxTries ? '，自动重试用完了' : '') + '。';
    h += '<div class="acts" style="margin-top:6px">' + (bad || engineBad ? '<button class="btn small" data-act="page-reload" type="button">刷新页面</button>' : '') +
      (engineBad ? '<button class="btn small" data-act="engine-retry" type="button">重试引擎</button>' : '') + '</div></div>';
    return h;
  };

  if (PCC.ui && PCC.ui.actions) {
    Object.assign(PCC.ui.actions, {
      // 你点的刷新：和按浏览器的刷新键一样
      'page-reload': () => { if (PCC.rec) { PCC.rec.log('sys', '你点了「刷新页面」', true); if (PCC.rec.flush) PCC.rec.flush(); } root.setTimeout(() => root.location.reload(), 300); },
      'engine-retry': () => { if (PCC.engine && PCC.engine.retry) PCC.engine.retry(); PCC.ui.render(true); },
    });
  }
  root.addEventListener('online', () => { P.net = true; });
  root.addEventListener('offline', () => { P.net = false; });
})(typeof globalThis !== 'undefined' ? globalThis : this);
