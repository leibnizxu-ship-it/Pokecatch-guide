/* PokeCatch小助手 —— 界面外壳：悬浮按钮、面板、提醒条、确认条。
 * 全部画在一个 Shadow DOM 里，样式与游戏页面互不影响；内容由 views.js 等生成。
 *
 * 外形是关都的「宝可梦图鉴机」：
 *   · 红色机身，左上角的盖子高出一截、斜着收到右边；盖子上是带白圈的蓝色大镜头和红黄绿三颗小灯。
 *     这些只用在外壳（面板、悬浮按钮、提醒条的小图标）；屏幕里面一律素色，配色可选 自动（跟着游戏里的昼夜）/ 浅色 / 深色。
 *   · 镜头和小灯都是状态灯：正在游戏里操作时镜头闪；红灯 = 有要紧的事，黄灯 = 有自动操作在跑，绿灯 = 读到了存档。
 *   · 屏幕嵌在灰色边框里（上面两颗红点、左下角斜切）；边框下沿的红色圆钮回首页，右边是喇叭孔。
 *   · 宝可梦用游戏自己的像素图；列表能连成一片的就连成一片，不把每一行都装进卡片。
 */
(function (root) {
  'use strict';
  if (typeof root.__PCG_UI_TEARDOWN__ === 'function') {
    try { root.__PCG_UI_TEARDOWN__(); } catch (_) {}
  }
  const PCC = root.PCC = root.PCC || {};
  const doc = root.document;
  const { esc, span } = PCC.util;

  const HOME = 'home';
  const POS_STORAGE_KEY = 'pcc:ui-pos-v1';
  const DRAG_THRESHOLD = 5;
  const VIEWPORT_PAD = 8;
  const MY_GEN = 'pcc-ui-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  const onTitle = () => !!doc.body?.classList.contains('titled');
  // 弹窗默认收起：每次页面加载都以紧凑悬浮球形态启动，不自动从旧会话弹出大抽屉
  let isOpen = false;
  let isDisposed = false;
  let mountedGen = '';
  let hostEl = null;
  let guardTimer = 0;
  let cleanups = [];

  function isContextDead() {
    if (isDisposed) return true;
    try {
      if (root.chrome && root.chrome.runtime && !root.chrome.runtime.id) return true;
    } catch (_) {
      return true;
    }
    try {
      if (mountedGen && doc && doc.documentElement && doc.documentElement.dataset && doc.documentElement.dataset.pccUiGen !== mountedGen) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function addCleanListener(target, type, fn, opts) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(type, fn, opts);
    cleanups.push(() => {
      try { target.removeEventListener(type, fn, opts); } catch (_) {}
    });
  }

  function readPos() {
    try {
      const raw = root.localStorage && root.localStorage.getItem(POS_STORAGE_KEY);
      if (!raw) return {};
      const obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? obj : {};
    } catch (_) {
      return {};
    }
  }

  function writePos(patch) {
    try {
      if (!root.localStorage) return;
      const cur = readPos();
      const next = Object.assign({}, cur, patch);
      if (next.panel === null) delete next.panel;
      if (next.orb === null) delete next.orb;
      root.localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function syncHostTheme(host) {
    if (!host || !doc || !doc.documentElement) return;
    const isLight = !!(doc.documentElement.dataset && doc.documentElement.dataset.theme === 'light');
    host.setAttribute('data-theme', isLight ? 'light' : 'dark');
    if (typeof host.toggleAttribute === 'function') host.toggleAttribute('data-light', isLight);
    else if (isLight) host.setAttribute('data-light', '');
    else host.removeAttribute('data-light');
    const mode = PCC.store && PCC.store.settings ? PCC.store.settings.theme : 'auto';
    host.setAttribute('data-theme-mode', mode === 'light' || mode === 'dark' ? mode : 'auto');
  }

  function hasVisibleGameModal() {
    try {
      const m = doc.querySelector('#modal-root');
      if (!m || !m.children || !m.children.length) return false;
      return Array.from(m.children).some((c) => {
        if (c.hidden) return false;
        const cs = typeof root.getComputedStyle === 'function' ? root.getComputedStyle(c) : null;
        if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
        return true;
      });
    } catch (_) {
      return false;
    }
  }

  const panelOpen = () => !isDisposed && isOpen && !(PCC.store && PCC.store.settings && PCC.store.settings.hidden);
  const TOAST_MS = 10000;   // 提醒条最多留多久
  /* 图鉴机的小零件：镜头、三颗小灯（面板上的带 id，标题里写着亮的意思）、喇叭孔 */
  const LENS = '<span class="lens" aria-hidden="true"></span>';
  const LEDS = (ids) => '<span class="leds">' + ['r', 'y', 'g'].map((k) => '<i class="led ' + k + '"' + (ids ? ' id="led-' + k + '"' : '') + '></i>').join('') + '</span>';
  const GRILLE = '<span class="grille" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  /* 悬浮按钮和标题栏的头像（随扩展一起打包；用户脚本方式下没有） */
  const AVATAR = (() => { try { return root.chrome.runtime.getURL('icons/avatar.jpg'); } catch (e) { return (root.PCC_EMBED && root.PCC_EMBED.avatar) || ''; } })();
  /* 宝可梦的像素图：游戏页面自己用的那一套（assets/pokemon/<编号>.png，68×56） */
  const SPRITES = (() => { try { return new URL('assets/pokemon/', doc.baseURI).href; } catch (e) { return ''; } })();
  /* 应用的显示名：views.js 里的 PCC.nav 是导航表（分组 → 应用） */
  const appName = (id) => {
    for (const g of PCC.nav || []) for (const a of g.apps) if (a.id === id) return a.name;
    return (PCC.titles && PCC.titles[id]) || '';
  };
  const $ = (sel, el) => (el || ui.shadow)?.querySelector(sel) || null;
  const $$ = (sel, el) => Array.from((el || ui.shadow)?.querySelectorAll(sel) || []);
  const actions = {};
  const changeListeners = [];
  let rendered = { tab: '', html: '' };
  let asking = null;
  const trail=[],parts=new Map();
  let paneHistory=new Map();
  const bodyState=()=>({tab:ui.tab,part:parts.get(ui.tab),top:$('.body')?.scrollTop || 0,
    open:$$('.body details[data-keep]').map(x=>[x.dataset.keep,x.open]),
    scroll:$$('.body [data-keep-scroll]').map(x=>[x.dataset.keepScroll,x.scrollTop])});
  const restoreState=entry=>{
    const body=$('.body');
    if(!entry||!body)return;
    const opened=new Map(entry.open),scrolled=new Map(entry.scroll);
    for(const el of $$('.body details[data-keep]'))if(opened.has(el.dataset.keep))el.open=opened.get(el.dataset.keep);
    for(const el of $$('.body [data-keep-scroll]'))if(scrolled.has(el.dataset.keepScroll))el.scrollTop=scrolled.get(el.dataset.keepScroll);
    body.scrollTop=entry.top;
  };
  actions['pane60']=d=>ui.section(d.part);

  let composing = false;        // 中文输入法正在组字：这期间不能重画，否则打到一半的字会丢
  let dragging = null;          // 正在拖动排序的那一行：{ group, key }
  let dirty = true;             // 内容是否需要重算（脏标记：避免每秒无变化时重建整页 HTML）
  let schedTimer = 0;
  let themeTimer = 0;
  const queries = {};           // 各个搜索框里现在的字（不存盘）

  const ui = PCC.ui = {
    shadow: null, el: null, tab: HOME, actions, avatar: AVATAR,
    isOpen: () => panelOpen(),
    /* 释放当前实例的全部监听器、观察器、定时器与宿主节点（支持重载接管与死上下文自毁） */
    teardown(markDisposed = true) {
      const wasActiveGen = !!(mountedGen && doc && doc.documentElement && doc.documentElement.dataset && doc.documentElement.dataset.pccUiGen === mountedGen);
      if (markDisposed) isDisposed = true;
      isOpen = false;
      mountedGen = '';
      if (schedTimer) { root.clearTimeout(schedTimer); schedTimer = 0; }
      if (themeTimer) { root.clearTimeout(themeTimer); themeTimer = 0; }
      if (guardTimer) { guardTimer(); guardTimer = 0; }
      const list = cleanups;
      cleanups = [];
      for (const fn of list) { try { fn(); } catch (_) {} }
      if (ui.shadow) {
        try {
          $$('.toast').forEach((t) => { if (t._timer) root.clearTimeout(t._timer); });
        } catch (_) {}
      }
      if (hostEl) {
        try { hostEl.remove(); } catch (_) {}
        hostEl = null;
      }
      if (wasActiveGen && doc && doc.documentElement) {
        try { doc.documentElement.classList.remove('pcc-hidden'); } catch (_) {}
      }
      ui.shadow = null;
      ui.el = null;
      rendered = { tab: '', html: '' };
      themeKey = '';
      lampText = null;
      asking = null;
    },
    /* 标记当前页需要重绘（由主循环下一拍或 scheduleRender 统一执行） */
    invalidate() { dirty = true; },
    /* 注册 Shadow DOM 内通用 change 监听（供 sim.js 等模块免 monkey-patch 接入） */
    onChange(fn) { if (typeof fn === 'function' && changeListeners.indexOf(fn) < 0) changeListeners.push(fn); },
    /* 节流重绘：合并同一时间窗口内的多次刷新请求 */
    scheduleRender(ms) {
      dirty = true;
      if (schedTimer || isContextDead()) return;
      schedTimer = root.setTimeout(() => { schedTimer = 0; ui.render(); }, ms || 120);
    },
    /* 某个搜索框里现在的字 */
    query: (name) => queries[name] || '',
    /* 某只宝可梦的像素图地址 */
    sprite: (id, shiny) => (SPRITES ? SPRITES + (shiny ? 'shiny/' : '') + encodeURIComponent(String(id)) + '.png' : ''),
    /* 某种道具的图（游戏的 assets/items/） */
    itemSprite: (key) => (SPRITES ? SPRITES.replace(/pokemon\/$/, 'items/') + encodeURIComponent(key) + '.png' : ''),

    mount() {
      if (hostEl || cleanups.length) ui.teardown(false);
      isDisposed = false;
      if (isContextDead()) return;
      // 默认收起：每次页面加载或重新挂载均强制折叠为悬浮球
      isOpen = false;
      if (PCC.store && PCC.store.settings) PCC.store.settings.open = false;
      try {
        Array.from(doc.querySelectorAll('#pcc-root')).forEach((el) => el.remove());
      } catch (_) {}

      const host = doc.createElement('div');
      host.id = 'pcc-root';
      mountedGen = MY_GEN;
      host.dataset.pccUiGen = MY_GEN;
      if (doc.documentElement && doc.documentElement.dataset) {
        doc.documentElement.dataset.pccUiGen = MY_GEN;
      }
      syncHostTheme(host);
      hostEl = host;
      ui.shadow = host.attachShadow({ mode: 'open' });
      const activeCss = PCC.uiStyle || '';
      ui.shadow.innerHTML = '<style>' + activeCss + '</style><div class="root">' +
        '<button class="launcher" type="button" title="PokeCatch传说精英（点击展开，可自由拖动）" aria-label="PokeCatch传说精英">' + LENS + LEDS(false) +
          (AVATAR ? '<img alt="" draggable="false" src="' + AVATAR + '">' : '<span class="ph">助</span>') + '<i class="dot"></i></button>' +
        '<section class="panel" role="dialog" aria-label="PokeCatch传说精英">' +
          '<div class="head">' + LENS + LEDS(true) + '<button class="icon back" data-tab="' + HOME + '" type="button" aria-label="返回首页" title="返回首页">‹</button>' +
            '<h1><span id="title">PokeCatch传说精英</span><small id="ver"></small></h1>' +
            '<button type="button" class="icon find-button60" data-act="find-open" aria-label="找功能" title="找功能"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10" cy="10" r="7"></circle><path d="m15.5 15.5 6 6"></path></svg></button>'+
          '<button class="icon theme" data-act="theme" type="button"></button>' +
            '<button class="icon close-btn" data-act="close" type="button" aria-label="收起面板" title="收起面板（Esc）">✕</button></div>' +
          '<div class="screen"><div class="display">' +
            '<div class="opbar" role="status"><span><b id="op-label"></b><small id="op-step"></small></span><button class="btn small" data-act="op-stop" type="button">停止</button></div>' +
            '<div class="askbar" role="alertdialog"><span><b id="ask-title"></b><small id="ask-text"></small></span><div class="acts"><button class="btn small main" data-act="ask-yes" type="button" id="ask-yes">确认</button><button class="btn small" data-act="ask-no" type="button">取消</button></div></div>' +
            '<div class="body"></div></div>' +
            '<div class="base"><button class="homekey" type="button" data-tab="' + HOME + '" aria-label="回到首页" title="回到首页"></button>' + GRILLE + '</div></div></section>' +
        '<div class="toasts" aria-live="polite"></div>' +
        '<button class="restore" type="button" aria-label="显示 PokeCatch传说精英"></button></div>';
      ui.el = $('.root');
      doc.documentElement.appendChild(host);

      const panel = $('.panel');
      const head = $('.head');
      const closeBtn = $('.close-btn');
      if (closeBtn) {
        closeBtn.addEventListener('pointerdown', (event) => { event.stopPropagation(); });
        closeBtn.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          if (isContextDead()) { ui.teardown(); return; }
          ui.setOpen(false);
        });
      }
      if (head) {
        head.addEventListener('pointerdown', (event) => {
          if (event.target && event.target.closest && event.target.closest('button')) event.stopPropagation();
        });
      }
      let pkDrag = null, pkSwallow = 0;
      panel.addEventListener('click', (event) => {
        if (isContextDead()) { ui.teardown(); return; }
        const closeTarget = event.target && event.target.closest && event.target.closest('[data-act="close"]');
        if (closeTarget) { event.preventDefault(); ui.setOpen(false); return; }
        if (pkSwallow && Date.now() < pkSwallow) { event.preventDefault(); event.stopPropagation(); return; }
        const stepBtn = event.target.closest('[data-pk-step], [data-pk-go]');
        if (stepBtn) {
          event.preventDefault();
          const box = stepBtn.closest('.pkbox'), track = box && box.querySelector('.pkbox-track');
          if (!track) return;
          const n = +box.dataset.pages || 1, stride = (track.clientWidth || 1) + 8;
          const cur = Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / stride)));
          const next = stepBtn.dataset.pkGo != null ? +stepBtn.dataset.pkGo : cur + (+stepBtn.dataset.pkStep || 0);
          const clamped = Math.max(0, Math.min(n - 1, next));
          track.scrollTo({ left: clamped * stride, behavior: 'smooth' });
          syncPkbox(track, clamped);
          return;
        }
        const el = event.target.closest('[data-act]');
        if (el && actions[el.dataset.act]) { event.preventDefault(); actions[el.dataset.act](el.dataset, el); return; }
        const tab = event.target.closest('[data-tab]');
        if(tab?.classList.contains('back'))ui.back();
        else if(tab)ui.go(tab.dataset.tab,tab.dataset.part);
      });
      // 横向滑页定框：滑动时 rAF 合并同步圆点与页码；桌面端支持鼠标按住左右拖翻页
      let pkScrollRaf = 0, pkScrollTarget = null;
      panel.addEventListener('scroll', (event) => {
        const t = event.target;
        if (t && t.classList && t.classList.contains('pkbox-track')) {
          pkScrollTarget = t;
          if (!pkScrollRaf) pkScrollRaf = root.requestAnimationFrame(() => { pkScrollRaf = 0; if (pkScrollTarget) syncPkbox(pkScrollTarget); });
        }
      }, { capture: true, passive: true });
      panel.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button > 0) return;
        const track = event.target.closest && event.target.closest('.pkbox-track');
        if (!track) return;
        pkDrag = { track, x: event.clientX, left: track.scrollLeft, moved: false };
      });
      panel.addEventListener('pointermove', (event) => {
        if (!pkDrag) return;
        const dx = event.clientX - pkDrag.x;
        if (!pkDrag.moved && Math.abs(dx) < 8) return;
        if (!pkDrag.moved) { pkDrag.moved = true; pkDrag.track.classList.add('dragging'); }
        pkDrag.track.scrollLeft = pkDrag.left - dx;
      });
      const endPkDrag = () => {
        if (!pkDrag) return;
        const { track, moved } = pkDrag;
        pkDrag = null;
        track.classList.remove('dragging');
        if (moved) {
          pkSwallow = Date.now() + 180;
          const box = track.closest('.pkbox'), n = (box && +box.dataset.pages) || 1;
          const stride = (track.clientWidth || 1) + 8;
          const p = Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / stride)));
          track.scrollTo({ left: p * stride, behavior: 'smooth' });
          syncPkbox(track, p);
        }
      };
      panel.addEventListener('pointerup', endPkDrag);
      panel.addEventListener('pointercancel', endPkDrag);
      panel.addEventListener('change', (event) => {
        for (const fn of changeListeners) { try { fn(event); } catch (e) { /* ignore */ } }
        const el = event.target.closest('[data-set]');
        if (!el) return;
        let value = el.type === 'checkbox' ? el.checked : el.value;
        if (el.dataset.num != null) value = +value;
        PCC.store.put(el.dataset.set, value);
        if(el.dataset.set==='panelSize')PCC.store.putMany({winWidth59:0,winHeight59:0});
        if (['panelSize','panelContent'].includes(el.dataset.set)) ui.applyLayout();
        if (actions.changed) actions.changed(el.dataset.set, value);
        ui.render(true);
      });
      // 搜索框：边输入边筛选（120ms 防抖避免大列表逐字全量重建）。组字期间不动，等这个字打完
      let typeTimer = null;
      const typed = (el) => {
        queries[el.dataset.input] = el.value;
        root.clearTimeout(typeTimer);
        typeTimer = root.setTimeout(() => { typeTimer = null; ui.render(true); }, 120);
      };
      panel.addEventListener('keydown',ev=>{
        if(ev.key==='Enter'&&!composing&&!ev.isComposing&&ev.target?.dataset?.input==='finder60'){
          ev.preventDefault();queries.finder60=ev.target.value;ui.render(true);$('.body .menu60 button')?.click();
        }
      });
      panel.addEventListener('compositionstart', () => { composing = true; });
      panel.addEventListener('compositionend', (event) => { composing = false; const el = event.target.closest && event.target.closest('[data-input]'); if (el) typed(el); });
      panel.addEventListener('input', (event) => { const el = event.target.closest && event.target.closest('[data-input]'); if (el && !composing && !event.isComposing) typed(el); });
      panel.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') return;
        if (event.target.closest && event.target.closest('input, select, textarea')) event.stopPropagation();
      });
      // 图片卡片（li role=button）用回车 / 空格也能选
      panel.addEventListener('keydown', (event) => {
        const t = event.target;
        if ((event.key === 'Enter' || event.key === ' ') && t.matches && t.matches('li[role="button"][data-act]')) { event.preventDefault(); t.click(); }
      });
      // 拖动排序：带 data-drag 的行可以拖到同一组的另一行上，放下时调用 actions['drag:<组名>']({ key, target, after })
      const rowAt = (event) => { const li = event.target.closest && event.target.closest('[data-drag]'); return li && dragging && li.dataset.drag === dragging.group ? li : null; };
      const unmark = () => $$('.over', panel).forEach((x) => x.classList.remove('over', 'after'));
      panel.addEventListener('dragstart', (event) => {
        const li = event.target.closest && event.target.closest('[data-drag]');
        if (!li) return;
        dragging = { group: li.dataset.drag, key: li.dataset.key };
        li.classList.add('dragging');
        try { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', li.dataset.key); } catch (e) { /* 合成事件没有 dataTransfer */ }
      });
      panel.addEventListener('dragover', (event) => {
        const li = rowAt(event);
        if (!li) return;
        event.preventDefault();
        const r = li.getBoundingClientRect(), after = event.clientY > r.top + r.height / 2;
        if (!li.classList.contains('over') || li.classList.contains('after') !== after) { unmark(); li.classList.add('over'); li.classList.toggle('after', after); }
      });
      panel.addEventListener('drop', (event) => {
        const li = rowAt(event), d = dragging;
        if (!li || !d) return;
        event.preventDefault();
        const r = li.getBoundingClientRect(), after = event.clientY > r.top + r.height / 2;
        dragging = null;
        unmark();
        if (li.dataset.key !== d.key && actions['drag:' + d.group]) actions['drag:' + d.group]({ key: d.key, target: li.dataset.key, after });
        else ui.render(true);
      });
      panel.addEventListener('dragend', () => { dragging = null; unmark(); $$('.dragging', panel).forEach((x) => x.classList.remove('dragging')); ui.render(true); });
      // 像素图加载失败（游戏里没有这个形态的图）时不留破图
      ui.shadow.addEventListener('error', (event) => { const t = event.target; if (t && t.tagName === 'IMG' && t.classList.contains('spr')) t.classList.add('gone'); }, true);
      $('.toasts').addEventListener('click', (event) => {
        const t = event.target.closest('.toast');
        if (t && event.target.closest('button')) {
          if (t._timer) root.clearTimeout(t._timer);
          t.remove();
        }
      });
      $('.restore').addEventListener('click', () => {
        if (isContextDead()) { ui.teardown(); return; }
        ui.setHidden(false);
      });
      dragLauncher($('.launcher'));
      dragPanel(panel);
      if (doc.body && root.MutationObserver) {
        let title = onTitle();
        const titleObs = new root.MutationObserver(() => {
          if (isContextDead()) { ui.teardown(); return; }
          const next = onTitle();
          if (next === title) return;
          title = next;
          // 切入标题页时自动收起，离开标题页时保持当前收起状态不自动弹出
          if (next && isOpen) isOpen = false;
          ui.applyLayout();
          if (panelOpen()) ui.render(true);
        });
        titleObs.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
        cleanups.push(() => { try { titleObs.disconnect(); } catch (_) {} });
      }
      if (doc.documentElement && root.MutationObserver) {
        const genObs = new root.MutationObserver(() => {
          if (isContextDead()) ui.teardown();
        });
        genObs.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-pcc-ui-gen'] });
        cleanups.push(() => { try { genObs.disconnect(); } catch (_) {} });
      }
      guardTimer = root.PCG_QOL.pollUI(() => {
        if (isContextDead()) ui.teardown();
      }, 2500);
      // 转屏 / 窗口变大小：悬浮球与面板都重新夹回视口边界内
      addCleanListener(root, 'resize', () => {
        if (isContextDead()) { ui.teardown(); return; }
        ui.applyLayout();
      });
      // 手机端底部抽屉打开时，点面板外部区域自动收起
      addCleanListener(doc, 'pointerdown', (event) => {
        if (isContextDead()) { ui.teardown(); return; }
        if (!panelOpen() || !isPhone()) return;
        const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
        if (hostEl && (path.includes(hostEl) || event.target === hostEl)) return;
        ui.setOpen(false);
      }, true);
      // 正在设快捷键：下一次按下的组合键归它（先于游戏和页面拿到）；Esc 取消
      addCleanListener(root, 'keydown', (event) => {
        if (isContextDead()) { ui.teardown(); return; }
        if (!ui.keyRec) return;
        event.preventDefault(); event.stopPropagation();
        if (event.key === 'Escape') { ui.keyRec = false; ui.render(true); return; }
        const k = keyOf(event);
        if (!k) return;
        ui.keyRec = false;
        PCC.store.put('hideKey', k);
        ui.render(true);
      }, true);
      addCleanListener(root, 'keydown', (event) => {
        if (isContextDead()) { ui.teardown(); return; }
        if (ui.keyRec) return;
        if (keyOf(event) === (PCC.store.settings.hideKey || DEFAULT_KEY)) {
          event.preventDefault();
          ui.setHidden(!PCC.store.settings.hidden);
        } else if (event.key === 'Escape' && panelOpen()) {
          const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
          const inPanel = !!(hostEl && (path.includes(hostEl) || (ui.shadow && ui.shadow.activeElement)));
          if (inPanel || !hasVisibleGameModal()) {
            event.preventDefault();
            ui.setOpen(false);
          }
        }
      });
      applyTheme();

      actions.close = () => ui.setOpen(false);
      actions['key-rec'] = () => { ui.keyRec = !ui.keyRec; ui.render(true); };
      actions['key-reset'] = () => { ui.keyRec = false; PCC.store.put('hideKey', DEFAULT_KEY); ui.render(true); };
      // 配色：标题栏的按钮依次切换 自动 → 浅色 → 深色；设置页里直接选
      actions.theme = () => { PCC.store.put('theme', THEMES[(THEMES.indexOf(PCC.store.settings.theme) + 1) % THEMES.length]); applyTheme(); ui.render(true); };
      actions['theme-set'] = (d) => { PCC.store.put('theme', d.v); applyTheme(); ui.render(true); };
      actions['op-stop'] = () => { if (PCC.ops) PCC.ops.stop(); };
      actions['ask-yes'] = () => { const o = asking; ui.ask(null); if (o && o.run) o.run(); };
      actions['ask-no'] = () => ui.ask(null);
      ui.applyLayout();
    },

    /* 设置 › 显示 里的快捷键一行：现在的组合键、「改」（按下新的组合键）、「恢复默认」 */
    keyRow() {
      const k = PCC.store.settings.hideKey || DEFAULT_KEY;
      return '<div class="opt"><span>隐藏 / 显示全部界面 <b>' + PCC.util.esc(ui.keyRec ? '请按下新的组合键…（Esc 取消）' : ui.keyText(k)) + '</b></span>' +
        '<button class="btn small" data-act="key-rec" type="button">' + (ui.keyRec ? '取消' : '改') + '</button>' +
        (k !== DEFAULT_KEY && !ui.keyRec ? '<button class="btn small" data-act="key-reset" type="button">恢复默认</button>' : '') + '</div>';
    },
    keyText(k) {
      const mac = /Mac|iPhone|iPad/.test((root.navigator && root.navigator.platform) || '');
      const MOD = { ctrl: 'Ctrl', alt: mac ? 'Option' : 'Alt', shift: 'Shift', meta: mac ? 'Cmd' : 'Win' };
      return String(k || DEFAULT_KEY).split('+').map((p) => MOD[p] || p.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, '小键盘 ')).join(' + ');
    },

    applyLayout() {
      if (isContextDead()) { ui.teardown(); return; }
      if (!ui.shadow || !ui.el) return;
      const st = PCC.store.settings;
      const launcher = $('.launcher'), panel = $('.panel');
      if (!launcher || !panel) return;
      fitPanel(st);
      placeLauncher(launcher);
      for (const el of [launcher, panel]) { el.classList.toggle('right', st.side !== 'left'); el.classList.toggle('left', st.side === 'left'); }
      ui.el.classList.toggle('hidden', !!st.hidden);
      // 面板开着时，提醒条挪到面板旁边的空处，不盖住面板
      const openNow = panelOpen();
      ui.el.classList.toggle('open', openNow);
      ui.el.classList.toggle('at-left', st.side === 'left');
      panel.classList.toggle('open', openNow);
      launcher.classList.toggle('on', openNow);
      doc.documentElement.classList.toggle('pcc-hidden', !!st.hidden);
      placePanel(panel);
    },
    setOpen(open) {
      if (isContextDead()) { ui.teardown(); return; }
      isOpen = !!open;
      try { if (PCC.store && PCC.store.settings) PCC.store.settings.open = false; } catch (_) {}
      if (ui.shadow && ui.el) {
        const panel = $('.panel'), launcher = $('.launcher');
        ui.el.classList.toggle('open', isOpen);
        if (panel) panel.classList.toggle('open', isOpen);
        if (launcher) launcher.classList.toggle('on', isOpen);
      }
      try { ui.applyLayout(); } catch (_) {}
      if (isOpen) {
        try { ui.render(true); } catch (_) {}
      }
    },
    setHidden(hidden) {
      if (isContextDead()) { ui.teardown(); return; }
      PCC.store.settings.hidden = !!hidden;
      if (hidden) { isOpen = false; PCC.store.settings.open = false; }
      try { PCC.store.save(); } catch (_) {}
      ui.applyLayout();
    },
    panes(items,initial){
      const chosen=items.find(x=>x[0]===parts.get(ui.tab))||items.find(x=>x[0]===initial)||items[0];
      parts.set(ui.tab,chosen[0]);
      const html=typeof chosen[2]==='function'?chosen[2]():chosen[2];
      return '<div class="p60-tabs" role="group" aria-label="功能分组">'+items.map(([key,name,,dot])=>
        '<button type="button" data-act="pane60" data-part="'+key+'" aria-pressed="'+(chosen[0]===key)+'">'+PCC.util.esc(name)+(dot?'<i aria-label="已选"></i>':'')+'</button>').join('')+'</div><div class="p60-page" data-pane="'+chosen[0]+'">'+html+'</div>';
    },
    section(part,fresh=false){
      if(!part)return;
      const body=$('.body');
      if(parts.get(ui.tab)===part){if(body)body.scrollTop=0;return;}
      const previous=parts.get(ui.tab);
      if(previous)paneHistory.set(previous,bodyState());
      const saved=!fresh&&paneHistory.get(part);
      parts.set(ui.tab,part);rendered.tab='';ui.render(true);
      if(body)body.scrollTop=0;
      restoreState(saved);
      $('.p60-tabs [aria-pressed=true]')?.focus({preventScroll:true});
    },
    go(tab,part){
      if(tab===ui.tab&&part){ui.section(part);return;}
      ui.setTab(tab,true,{part});
    },
    back(){
      const entry=trail.pop();
      ui.setTab(entry?.tab||HOME,true,{entry});
    },
    setTab(tab, byUser, how={}) {
      if (!PCC.views || !PCC.views[tab]) tab = HOME;
      const entry=how.entry;
      if(!entry&&ui.tab!==tab){
        if(tab===HOME)trail.length=0;
        else{
          const past=trail.findLastIndex(x=>x.tab===tab);
          if(past>=0&&!how.part){
            const target=trail[past];trail.length=past;
            return ui.setTab(tab,byUser,{entry:target});
          }
          trail.push({...bodyState(),panes:paneHistory});
          if(trail.length>18)trail.shift();
        }
      }
      if(tab===HOME)trail.length=0;
      paneHistory=entry?.panes||new Map();
      parts.set(tab,entry?.part||how.part||'');
      ui.tab = tab;
      if (byUser) PCC.store.put('tab', tab === HOME||tab==='find60' ? '' : tab);
      const body = $('.body');
      if (!body) return;
      const home = tab === HOME, back = $('.back'), to = trail.at(-1)?.tab||HOME;
      back.dataset.tab = to;
      back.title = to === HOME ? '返回首页' : '返回「' + appName(to) + '」';
      back.setAttribute('aria-label', back.title);
      $('.panel').classList.toggle('sub', !home);
      $('.find-button60').style.display=tab==='find60'?'none':'';
      body.dataset.page=tab;
      $('#title').textContent = home ? 'PokeCatch传说精英' : appName(tab) || 'PokeCatch传说精英';
      $('#ver').style.display = home ? '' : 'none';
      ui.render(true);
      body.scrollTop = 0;
      restoreState(entry);
    },
    /* 侧边按钮是否显示（只在相关页面显示时用） */
    setLauncherVisible(show) { if (!ui.shadow) return; const el = $('.launcher'); if (el) el.style.display = show ? '' : 'none'; },
    setAlert(on) { alertOn = !!on; if (!ui.shadow) return; const el = $('.launcher'); if (el) el.classList.toggle('alert', alertOn); lamps(); },
    setVersion(text) { if (!ui.shadow) return; const el = $('#ver'); if (el) el.textContent = text; },
    /* 正在游戏里操作时，面板顶部显示在做什么，并提供「停止」 */
    setOp(label, step) {
      if (!ui.shadow) return;
      $('.opbar').classList.toggle('on', !!label);
      // 镜头一闪一闪：面板收起时看悬浮按钮也知道正在操作
      $('.panel').classList.toggle('busy', !!label);
      $('.launcher').classList.toggle('busy', !!label);
      $('#op-label').textContent = label ? '正在游戏里操作：' + label : '';
      $('#op-step').textContent = step ? step + ' · 这期间请不要操作游戏' : '';
    },
    /* 动手之前的确认条：{ title, text, yes, run }；传 null 收起 */
    ask(o) {
      asking = o || null;
      if (!ui.shadow) return;
      $('.askbar').classList.toggle('on', !!asking);
      $('#ask-title').textContent = asking ? asking.title : '';
      $('#ask-text').textContent = asking ? asking.text || '' : '';
      $('#ask-yes').textContent = (asking && asking.yes) || '确认';
    },

    /* 主循环每秒心跳：脏了才整页重算，否则只跑轻量 tick（倒计时 / 状态灯 / 昼夜） */
    pulse() {
      if (isContextDead()) { ui.teardown(); return; }
      if (!ui.shadow) return;
      if (dirty && panelOpen() && !PCC.store.settings.hidden) {
        const expired = ui.render();
        if (expired === true) ui.render(true);
        return;
      }
      if (ui.tick()) ui.render(true);
    },
    /* 重画当前标签页。生成的 HTML 没变就不动 DOM（倒计时由 tick 单独刷新），
     * 这样每秒重算也不会打断滚动、下拉框和展开的折叠块。 */
    render(force, anchor) {
      if (isContextDead()) { ui.teardown(); return null; }
      if (!ui.shadow || !panelOpen() || PCC.store.settings.hidden || composing || dragging) return null;
      const body = $('.body');
      if (!body) return null;
      const act = ui.shadow.activeElement;
      // 后台自动刷新（!force）时，若玩家正在输入框打字或展开下拉框，不重建整页 DOM，避免清空输入/关闭下拉框
      if (!force && body && act && body.contains(act) && act.matches && act.matches('input:not([type="checkbox"]):not([type="radio"]):not([data-input]), select, textarea')) {
        return !!ui.tick();
      }
      const view = PCC.views && PCC.views[ui.tab];
      if (!view) return null;
      let html;
      try { html = view(); } catch (e) {
        try { console.error('[PCC] view error:', ui.tab, e); } catch (_) {}
        const stack = e && e.stack ? String(e.stack).split('\n').slice(0, 6).join('\n') : '';
        html = '<div class="note bad"><b>这一页显示出错了</b><br>' + esc(e && e.message) +
          (stack ? '<details style="margin-top:6px"><summary style="cursor:pointer">错误详情（截图可发作者）</summary><pre style="white-space:pre-wrap;font-size:12px;line-height:1.45;overflow:auto;max-height:180px">' + esc(stack) + '</pre></details>' : '') +
          (ui.tab === 'under' ? '<div class="acts" style="margin-top:8px"><button class="btn small" data-act="under-reset-tab" type="button">重置地下页标签并刷新</button></div>' : '') +
          '</div>';
      }
      // 页面白屏、游戏卡住、引擎起不来时，每一页顶上都有提示和「刷新页面」
      try { if (PCC.page) html = PCC.page.banner() + html; } catch (e) { /* ignore */ }
      dirty = false;
      // 内容没变就不动 DOM（force 只表示「现在就重算」）
      if (rendered.tab === ui.tab && rendered.html === html) return !!ui.tick();
      const top = body.scrollTop;
      // 加入名单会改变上方的内容高度。用候选区里不随选择消失的元素标记原位置。
      const samePage = rendered.tab === ui.tab&&rendered.part===parts.get(ui.tab);
      const offset = () => {
        const el = anchor && samePage && $(anchor, body);
        return el ? el.getBoundingClientRect().top - body.getBoundingClientRect().top : null;
      };
      const before = offset();
      const open = new Map($$('details[data-keep]', body).map(d => [d.dataset.keep, d.open]));
      const inner = new Map($$('[data-keep-scroll]', body).map(el => [el.dataset.keepScroll, el.scrollTop]));
      const sx = $$('.scroll-x', body).map((x) => x.scrollLeft);
      const px = $$('.pkbox-track', body).map((x) => { const w = (x.clientWidth || 0) + 8; return w > 8 ? Math.round(x.scrollLeft / w) : 0; });
      const sy = $$('.picked, .logbox, .up-list, .pb-list', body).map((x) => x.scrollTop);
      // 正在打字的搜索框：重画后把光标放回去
      const typing = act && act.dataset && act.dataset.input ? { name: act.dataset.input, a: act.selectionStart, b: act.selectionEnd } : null;
      body.innerHTML = html;
      if (samePage) {
        $$('details[data-keep]', body).forEach(d => { if (open.has(d.dataset.keep)) d.open = open.get(d.dataset.keep); });
        $$('[data-keep-scroll]', body).forEach(el => { if (inner.has(el.dataset.keepScroll)) el.scrollTop = inner.get(el.dataset.keepScroll); });
      }
      $$('.scroll-x', body).forEach((x, i) => { if (samePage&&sx[i]) x.scrollLeft = sx[i]; });
      $$('.pkbox-track', body).forEach((x, i) => {
        const box = x.closest('.pkbox'), n = (box && +box.dataset.pages) || 1;
        const p = Math.max(0, Math.min(n - 1, (samePage&&px[i]) || 0));
        if (p > 0) {
          x.style.scrollBehavior = 'auto';
          x.scrollLeft = p * ((x.clientWidth || 0) + 8);
          x.style.scrollBehavior = '';
        }
        syncPkbox(x, p);
      });
      $$('.picked, .logbox, .up-list, .pb-list', body).forEach((x, i) => { if (samePage&&sy[i]) x.scrollTop = sy[i]; });
      body.scrollTop = samePage?top:0;
      if (before !== null) {
        const after = offset();
        if (after !== null) body.scrollTop += (after - before) / innerScale;
      }
      const cssEsc = (v) => (root.CSS && typeof root.CSS.escape === 'function' ? root.CSS.escape(String(v)) : String(v).replace(/["\\]/g, '\\$&'));
      if (typing) { const el = $('[data-input="' + cssEsc(typing.name) + '"]', body); if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } try { el.setSelectionRange(typing.a, typing.b); } catch (e) { /* ignore */ } } }
      rendered = { tab: ui.tab, part:parts.get(ui.tab), html };
      return !!ui.tick();
    },
    /* 设置页「显示」里的配色选择 */
    themeSeg() {
      const cur = PCC.store.settings.theme, t = theme();
      return '<div class="theme-pick"><span>配色</span><div class="seg">' + THEMES.map((k) => '<button type="button" data-act="theme-set" data-v="' + k + '" class="' + (cur === k ? 'on' : '') + '">' +
        THEME_ICON[k] + THEME_NAME[k] + '</button>').join('') + '</div></div>' +
        '<small class="theme-now">' + (cur === 'auto' ? '跟着游戏里的昼夜：现在' + PHASE_NAME[t.phase] + '，用' + (t.light ? '浅色' : '深色') : '固定' + THEME_NAME[cur]) + '</small>';
    },
    /* 每秒刷新倒计时文字；有倒计时走完时返回 true（需要重算） */
    tick() {
      if (isContextDead()) { ui.teardown(); return false; }
      if (!ui.shadow) return false;
      const now = PCC.now();
      let expired = false;
      lamps();
      applyTheme();
      if (panelOpen() && !PCC.store.settings.hidden) {
        $$('[data-eta]').forEach((el) => {
          const at = +el.dataset.eta, left = at - now;
          if (left <= 0 && el.dataset.live !== '0') { expired = true; el.dataset.live = '0'; }
          let txt = left <= 0 ? (el.dataset.zero || '现在') : span(left, el.dataset.sec != null);
          if(left>0&&el.closest('.ms48')){
            const seconds=Math.ceil(left/1000);
            txt=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
          }
          if (el.textContent !== txt) el.textContent = txt;
        });
      }
      return expired;
    },

    /* 提醒条。同一个 key 只保留一条；最多留 10 秒（用户的要求：不再有一直留着的），ttl 更短的按 ttl。 */
    toast(o) {
      if (isContextDead() || !ui.shadow) return;
      const box = $('.toasts');
      if (!box) return;
      const key = o.key != null ? String(o.key) : '';
      let el = key ? $$('.toast', box).find((t) => t.dataset.key === key) : null;
      if (!el) {
        el = doc.createElement('div');
        el.className = 'toast';
        if (key) el.dataset.key = key;
        box.appendChild(el);
      }
      el.className = 'toast ' + (o.kind || '');
      el.innerHTML = '<div><b>' + esc(o.title) + '</b>' + esc(o.text || '') + '</div><button type="button" aria-label="关闭">✕</button>';
      root.clearTimeout(el._timer);
      el._timer = root.setTimeout(() => el.remove(), o.ttl ? Math.min(o.ttl, TOAST_MS) : TOAST_MS);
      ui.tick();
    },
    dismiss(key) { if (!ui.shadow) return; $$('.toast').forEach((t) => { if (t.dataset.key === key) { root.clearTimeout(t._timer); t.remove(); } }); },
  };

  /* 在游戏里动手的统一入口：先确认（「自动化」里可以关），做完用提醒条报结果。
   * o：{ title, text, yes, done, run }；run 返回 Promise，done 是成功后的标题（或 结果 → 标题）。 */
  PCC.act = function (o) {
    const go = async () => {
      try {
        const r = await o.run();
        const title = typeof o.done === 'function' ? o.done(r) : o.done;
        ui.toast({ key: 'act', kind: 'ok', title: title || '做好了', text: (r && r.note) || '', ttl: 7000 });
      } catch (e) {
        const stopped = PCC.ops && e instanceof PCC.ops.Stopped;
        ui.toast({ key: 'act', title: stopped ? '已停止' : '没有完成', text: stopped ? '可能只做了一部分，请在游戏里看一眼。' : String((e && e.message) || e) + '。', ttl: 16000 });
      }
      if (o.after) { try { o.after(); } catch (e) { /* ignore */ } }
      ui.render(true);
    };
    if (PCC.store.settings.automation.confirm) ui.ask({ title: o.title, text: o.text, yes: o.yes, run: go });
    else go();
  };

  /* 配色（settings.theme）：'auto' 跟着游戏里的时段 —— 夜晚深色，早晨和白天浅色（core.js › dayPhase，按游戏时钟）；
   * 'light' / 'dark' 固定。每秒随 tick 看一眼，只在变了时写 DOM。 */
  const THEMES = ['auto', 'light', 'dark'];
  const THEME_NAME = { auto: '自动', light: '浅色', dark: '深色' };
  const PHASE_NAME = { morning: '早晨', day: '白天', night: '夜晚' };
  const SVG = (body) => '<svg viewBox="0 0 16 16" aria-hidden="true">' + body + '</svg>';
  const THEME_ICON = {
    auto: SVG('<circle cx="8" cy="8" r="5.8"/><path d="M8 2.2a5.8 5.8 0 0 1 0 11.6z" fill="currentColor"/>'),
    light: SVG('<circle cx="8" cy="8" r="2.9"/><path d="M8 1.2v1.6M8 13.2v1.6M1.2 8h1.6M13.2 8h1.6M3.2 3.2l1.1 1.1M11.7 11.7l1.1 1.1M3.2 12.8l1.1-1.1M11.7 4.3l1.1-1.1"/>'),
    dark: SVG('<path d="M13.4 9.7A5.7 5.7 0 1 1 6.3 2.6a4.5 4.5 0 0 0 7.1 7.1z"/>'),
  };
  function theme() {
    const set = PCC.store.settings.theme, mode = THEMES.indexOf(set) >= 0 ? set : 'auto';
    const phase = PCC.dayPhase ? PCC.dayPhase(PCC.app && PCC.app.save, PCC.now()) : 'day';
    return { mode, phase, light: mode === 'auto' ? phase !== 'night' : mode === 'light' };
  }
  let themeKey = '';
  function applyTheme() {
    if (!ui.el) return;
    if (hostEl) syncHostTheme(hostEl);
    const t = theme(), key = t.mode + '|' + t.phase + '|' + t.light;
    if (key === themeKey) return;
    const first = !themeKey;
    themeKey = key;
    if (!first) {
      ui.el.classList.add('theming');
      root.clearTimeout(themeTimer);
      themeTimer = root.setTimeout(() => { if (ui.el) ui.el.classList.remove('theming'); }, 400);
    }
    ui.el.classList.toggle('light', t.light);
    const b = $('.head .theme');
    if (b) {
      b.innerHTML = THEME_ICON[t.mode];
      b.title = '配色：' + THEME_NAME[t.mode] + (t.mode === 'auto' ? '（游戏里' + PHASE_NAME[t.phase] + '）' : '') + ' · 点一下切换';
      b.setAttribute('aria-label', b.title);
    }
    if (!first && ui.tab === 'settings') ui.render(true);
  }
  ui.theme = theme;

  /* 三颗小灯（面板和悬浮按钮上的一起）：红 = 有要紧的事，黄 = 有自动操作在跑，绿 = 读到了存档。
   * 灯亮不亮由 .root 上的 l-r / l-y / l-g 决定；面板上的灯悬停能看到是什么意思。只在变了时写 DOM。 */
  let alertOn = false, lampText = null;
  function lamps() {
    if (!ui.el) return;
    const list = PCC.running ? PCC.running() : [], save = !!(PCC.app && PCC.app.save);
    const pilotOn=!!PCC.pilot?.state.active;
    const names = list.map((x) => x.name).concat(pilotOn?['每日助手']:[]).join('、');
    const text = (alertOn ? 1 : 0) + '|' + (save ? 1 : 0) + '|' + names;
    if (text === lampText) return;
    lampText = text;
    ui.el.classList.toggle('l-r', alertOn);
    ui.el.classList.toggle('l-y', pilotOn || list.length > 0);
    ui.el.classList.toggle('l-g', save);
    $('#led-r').title = alertOn ? '红灯：有要紧的事，看首页「现在可以做的事」' : '红灯：没有要紧的事';
    $('#led-y').title = (list.length || pilotOn) ? '黄灯：' + names + ' 正在运行' : '黄灯：没有自动操作在跑';
    $('#led-g').title = save ? '绿灯：已读到游戏存档' : '绿灯：还没读到游戏存档';
  }

  /* 同步横向滑页定框的圆点、页码与上一页 / 下一页按钮状态 */
  function syncPkbox(track, forcedPage) {
    const box = track && track.closest('.pkbox');
    if (!box) return;
    const n = +box.dataset.pages || 1;
    const stride = (track.clientWidth || 1) + 8;
    const p = forcedPage != null ? forcedPage : Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / stride)));
    if (forcedPage == null && track._pkPage === p) return;
    track._pkPage = p;
    $$('.pkbox-dot', box).forEach((d, idx) => d.classList.toggle('on', idx === p));
    const idxEl = $('.pkbox-idx', box);
    if (idxEl) idxEl.textContent = (p + 1) + ' / ' + n;
    const prev = $('[data-pk-step="-1"]', box), next = $('[data-pk-step="1"]', box);
    if (prev) prev.disabled = p <= 0;
    if (next) next.disabled = p >= n - 1;
    const foot = box.nextElementSibling;
    const stat = foot && foot.classList.contains('pkbox-n') ? $('.pkbox-stat', foot) : null;
    if (stat) stat.textContent = '第 ' + (p + 1) + ' / ' + n + ' 页 · 共 ' + (box.dataset.total || '') + ' 项';
  }

  /* 手机上悬浮按钮的上沿（px）：比例换成像素，夹在屏幕里（按钮约 76px 高） */
  function mobileTop(ratio) {
    const h = root.innerHeight;
    return Math.round(Math.max(8, Math.min(h - 84, ratio * h)));
  }

  /* 面板放到拖过去的位置（没拖过的用 CSS 的默认摆法）。整块夹在屏幕里；
   * 下沿离屏幕底不够时把面板的最大高度收短（至少 240px），不让它伸出屏幕。 */
  const PANEL_MIN_H = 240;
  // 外框始终使用视口坐标，内屏文字和控件一起缩放，拖动后仍可按可见区域限制位置。
  let innerScale=1;
  function fitPanel(st){
    const w=root.innerWidth,h=root.innerHeight;
    const base=st.panelSize==='classic'||w<=640;
    const auto=Math.min(1.32,Math.max(1,Math.min(1+(w-740)/4100,1+(h-480)/2150)));
    const request=base?1:st.panelSize==='large'?1.35:st.panelSize==='roomy'?1.16:auto;
    innerScale=Math.round(100*Math.max(1,Math.min(request,(w-104)/460,(h-30)/425)))/100;
    let width=base?452:Math.round(Math.min(683,452*innerScale+Math.min(74,Math.max(0,w-760)*.068)));
    let height=base?Math.min(h*.80,680):Math.min(h*.90,Math.round(680*innerScale+Math.min(134,Math.max(0,h-670)*.24)));
    if(w>640&&st.winWidth59&&st.winHeight59){
      width=Math.min(w-98,Math.max(410,st.winWidth59));height=Math.min(h-22,Math.max(400,st.winHeight59));
      innerScale=Math.min(innerScale,width/445);
    }
    ui.el.style.setProperty('--opacity59',String(Math.max(.1,Math.min(1,(st.opacity59||100)/100))));
    const frameScale=innerScale,grow=w>640&&st.panelContent!=='standard';
    if(grow){
      const amount=st.panelContent==='max'?1.19:1.095;
      innerScale=Math.max(frameScale,Math.floor(100*Math.min(frameScale*amount,(width-20)/400,(h-45)/450))/100);
    }
    ui.el.classList.toggle('enlarge',grow);
    const style=ui.el.style;
    style.setProperty('--p48-frame',String(frameScale));
    style.setProperty('--p48-scale',String(innerScale));
    style.setProperty('--p48-width',width+'px');
    style.setProperty('--p48-height',Math.round(height)+'px');
  }
  const isPhone = () => !!(root.matchMedia && root.matchMedia('(max-width:640px)').matches);
  function clampOrbPos(x, y, el) {
    const W = root.innerWidth || 1024;
    const H = root.innerHeight || 768;
    const w = (el && el.offsetWidth) || 48;
    const h = (el && el.offsetHeight) || 48;
    const maxX = Math.max(VIEWPORT_PAD, W - w - VIEWPORT_PAD);
    const maxY = Math.max(VIEWPORT_PAD, H - h - VIEWPORT_PAD);
    return {
      x: Math.round(Math.max(VIEWPORT_PAD, Math.min(maxX, Number(x) || 0))),
      y: Math.round(Math.max(VIEWPORT_PAD, Math.min(maxY, Number(y) || 0))),
    };
  }
  function clampPanelPos(x, y, panel) {
    const W = root.innerWidth || 1024;
    const H = root.innerHeight || 768;
    const rect = panel && typeof panel.getBoundingClientRect === 'function' ? panel.getBoundingClientRect() : null;
    const w = (panel && panel.offsetWidth) || (rect && rect.width) || 452;
    const maxX = Math.max(VIEWPORT_PAD, W - w - VIEWPORT_PAD);
    const maxY = Math.max(VIEWPORT_PAD, H - PANEL_MIN_H - VIEWPORT_PAD);
    return {
      x: Math.round(Math.max(VIEWPORT_PAD, Math.min(maxX, Number(x) || 0))),
      y: Math.round(Math.max(VIEWPORT_PAD, Math.min(maxY, Number(y) || 0))),
    };
  }
  function placeLauncher(launcher) {
    const st = PCC.store.settings;
    const saved = readPos().orb;
    if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
      const pos = clampOrbPos(saved.x, saved.y, launcher);
      launcher.classList.add('free');
      launcher.style.left = pos.x + 'px';
      launcher.style.top = pos.y + 'px';
      launcher.style.right = 'auto';
      launcher.style.bottom = 'auto';
      const W = root.innerWidth || 1024;
      const w = launcher.offsetWidth || 48;
      st.side = (pos.x + w / 2 < W / 2) ? 'left' : 'right';
      return pos;
    }
    launcher.classList.remove('free');
    launcher.style.left = '';
    launcher.style.right = '';
    if (!isPhone()) {
      launcher.style.top = Math.round(Math.max(0.08, Math.min(0.92, st.top)) * 100) + '%';
      launcher.style.bottom = '';
    } else if (st.mTop >= 0) {
      launcher.style.top = mobileTop(st.mTop) + 'px';
      launcher.style.bottom = 'auto';
    } else {
      launcher.style.top = '';
      launcher.style.bottom = '';
    }
    return null;
  }
  function placePanel(panel) {
    const st = PCC.store.settings, s = panel.style, W = root.innerWidth || 1024, H = root.innerHeight || 768;
    const saved = readPos().panel;
    const clear = () => { s.left = s.right = s.top = s.bottom = s.maxHeight = ''; ui.el.classList.remove('moved'); };
    ui.el.classList.add('moved');
    if (isPhone()) {
      const mTop = saved && Number.isFinite(saved.mTop) && saved.mTop >= 0 ? saved.mTop : st.mPanelTop;
      if (!(mTop >= 0)) return clear();
      const top = Math.round(Math.max(VIEWPORT_PAD, Math.min(Math.max(VIEWPORT_PAD, H - PANEL_MIN_H), mTop * H)));
      s.left = s.right = ''; s.top = top + 'px'; s.bottom = 'auto'; s.maxHeight = Math.max(PANEL_MIN_H, H - top) + 'px';
      return { top };
    }
    const rawX = saved && Number.isFinite(saved.x) && saved.x >= 0 ? saved.x : st.panelX;
    const rawY = saved && Number.isFinite(saved.y) && saved.y >= 0 ? saved.y : st.panelY;
    if (!(rawX >= 0 && rawY >= 0)) return clear();
    const pos = clampPanelPos(rawX, rawY, panel);
    s.left = pos.x + 'px'; s.right = 'auto'; s.top = pos.y + 'px'; s.bottom = 'auto';
    s.maxHeight = 'min(var(--ph), ' + Math.max(PANEL_MIN_H, H - pos.y - VIEWPORT_PAD) + 'px)';
    return pos;
  }
  /* 按住顶栏（按钮以外的地方）拖动面板，松手就停在那里并持久化至 localStorage；双击顶栏回到默认位置。
   * 手机上面板占满宽度，支持上下拖动。拖动期间走 GPU transform，松手一次性提交夹取后的视口坐标。 */
  function dragPanel(panel) {
    const head = panel.querySelector('.head');
    if (!head) return;
    let start = null, raf = 0;
    const onMove = (event) => {
      if (!start) return;
      if (start.id != null && event.pointerId != null && event.pointerId !== start.id) return;
      const rawDx = event.clientX - start.x;
      const rawDy = event.clientY - start.y;
      if (!start.moved && Math.hypot(rawDx, rawDy) < DRAG_THRESHOLD) return;
      if (!start.moved) {
        start.moved = true;
        panel.classList.add('dragging-shell');
        if (!start.phone) {
          panel.style.left = Math.round(start.left) + 'px';
          panel.style.right = 'auto';
          panel.style.top = Math.round(start.top) + 'px';
          panel.style.bottom = 'auto';
        }
      }
      let nx = start.left;
      let ny = start.top;
      if (start.phone) {
        ny = Math.max(VIEWPORT_PAD, Math.min(Math.max(VIEWPORT_PAD, start.H - PANEL_MIN_H), start.top + rawDy));
      } else {
        const clamped = clampPanelPos(start.left + rawDx, start.top + rawDy, panel);
        nx = clamped.x;
        ny = clamped.y;
      }
      start.dx = Math.round(nx - start.left);
      start.dy = Math.round(ny - start.top);
      const applyTransform = () => {
        raf = 0;
        if (start) panel.style.transform = 'translate3d(' + start.dx + 'px,' + start.dy + 'px,0)';
      };
      if (typeof root.requestAnimationFrame === 'function') {
        if (!raf) raf = root.requestAnimationFrame(applyTransform);
      } else {
        applyTransform();
      }
    };
    const end = (event) => {
      if (!start) return;
      if (event && start.id != null && event.pointerId != null && event.pointerId !== start.id) return;
      if (raf) { root.cancelAnimationFrame(raf); raf = 0; }
      const s0 = start;
      start = null;
      try { if (s0.id != null && head.releasePointerCapture) head.releasePointerCapture(s0.id); } catch (_) {}
      panel.classList.remove('dragging-shell');
      panel.style.transform = '';
      if (!s0.moved) return;
      const st = PCC.store.settings;
      if (s0.phone) {
        const clampedTop = Math.max(VIEWPORT_PAD, Math.min(Math.max(VIEWPORT_PAD, (s0.H || root.innerHeight || 768) - PANEL_MIN_H), s0.top + s0.dy));
        st.mPanelTop = clampedTop / (s0.H || root.innerHeight || 768);
        writePos({ panel: { x: -1, y: -1, mTop: st.mPanelTop } });
      } else {
        const pos = clampPanelPos(s0.left + s0.dx, s0.top + s0.dy, panel);
        st.panelX = pos.x;
        st.panelY = pos.y;
        writePos({ panel: { x: pos.x, y: pos.y } });
      }
      const p = placePanel(panel) || {};
      if (s0.phone) {
        if (p.top != null) {
          st.mPanelTop = p.top / (root.innerHeight || 768);
          writePos({ panel: { x: -1, y: -1, mTop: st.mPanelTop } });
        }
      } else if (p.x != null) {
        st.panelX = p.x;
        st.panelY = p.y;
        writePos({ panel: { x: p.x, y: p.y } });
      }
      try { PCC.store.save(); } catch (_) {}
    };
    const cancel = (event) => {
      if (!start) return;
      if (event && start.id != null && event.pointerId != null && event.pointerId !== start.id) return;
      if (raf) { root.cancelAnimationFrame(raf); raf = 0; }
      const s0 = start;
      start = null;
      try { if (s0.id != null && head.releasePointerCapture) head.releasePointerCapture(s0.id); } catch (_) {}
      panel.classList.remove('dragging-shell');
      panel.style.transform = '';
      placePanel(panel);
    };
    head.addEventListener('pointerdown', (event) => {
      if (isContextDead()) { ui.teardown(); return; }
      if (event.button > 0 || (event.target && event.target.closest && event.target.closest('button, a, input, select'))) return;
      const rect = typeof panel.getBoundingClientRect === 'function' ? panel.getBoundingClientRect() : null;
      const cs = typeof root.getComputedStyle === 'function' ? root.getComputedStyle(panel) : null;
      const W = root.innerWidth || 1024, H = root.innerHeight || 768;
      const w = panel.offsetWidth || (rect && rect.width) || 452;
      const parsedLeft = cs ? parseFloat(cs.left) : NaN;
      const parsedTop = cs ? parseFloat(cs.top) : NaN;
      const left = (rect && (rect.width > 0 || rect.left > 0)) ? rect.left : (Number.isFinite(parsedLeft) ? parsedLeft : (PCC.store.settings.side === 'left' ? 74 : Math.max(VIEWPORT_PAD, W - w - 74)));
      const top = (rect && (rect.height > 0 || rect.top > 0)) ? rect.top : (Number.isFinite(parsedTop) ? parsedTop : Math.max(VIEWPORT_PAD, Math.round((H - 600) / 2)));
      start = {
        id: event.pointerId,
        x: event.clientX, y: event.clientY,
        left, top, w, W, H, phone: isPhone(),
        dx: 0, dy: 0, moved: false,
      };
      try { if (event.pointerId != null && head.setPointerCapture) head.setPointerCapture(event.pointerId); } catch (_) {}
    });
    head.addEventListener('pointermove', onMove);
    head.addEventListener('pointerup', end);
    head.addEventListener('pointercancel', cancel);
    addCleanListener(root, 'pointermove', onMove);
    addCleanListener(root, 'pointerup', end);
    addCleanListener(root, 'pointercancel', cancel);
    cleanups.push(() => { if (raf) { root.cancelAnimationFrame(raf); raf = 0; } start = null; });
    head.addEventListener('dblclick', (event) => {
      if (event.target && event.target.closest && event.target.closest('button, a, input, select')) return;
      const st = PCC.store.settings;
      if (isPhone()) st.mPanelTop = -1; else st.panelX = st.panelY = -1;
      writePos({ panel: null });
      try { PCC.store.save(); } catch (_) {}
      placePanel(panel);
    });
  }

  /* 隐藏 / 显示全部界面的快捷键。keyOf(event) = 'ctrl+shift+KeyU' 这样的写法；
   * 只按了修饰键、或者没有 Ctrl / Alt / Cmd（只带 Shift 的字母会打进输入框）的不算，F1–F12 除外 */
  const DEFAULT_KEY = 'ctrl+shift+KeyU';
  function keyOf(event) {
    const code = event.code || '';
    if (!code || /^(Control|Shift|Alt|Meta|OS)(Left|Right)?$/.test(code)) return '';
    if (!event.ctrlKey && !event.altKey && !event.metaKey && !/^F\d+$/.test(code)) return '';
    return ['ctrl', 'alt', 'shift', 'meta'].filter((m) => event[m + 'Key']).concat([code]).join('+');
  }
  /* 悬浮球：轻点展开/收起面板，按住超过 5px 即可在视口内自由拖动，位置实时夹取并持久化到 localStorage。 */
  function dragLauncher(el) {
    if (!el) return;
    let start = null, raf = 0, lastDragAt = 0, pointerToggledAt = 0;
    const onMove = (event) => {
      if (!start) return;
      if (start.id != null && event.pointerId != null && event.pointerId !== start.id) return;
      const rawDx = event.clientX - start.x;
      const rawDy = event.clientY - start.y;
      if (!start.moved && Math.hypot(rawDx, rawDy) < DRAG_THRESHOLD) return;
      if (!start.moved) {
        start.moved = true;
        el.classList.add('dragging-shell', 'free');
        el.style.left = Math.round(start.left) + 'px';
        el.style.top = Math.round(start.top) + 'px';
        el.style.right = 'auto';
        el.style.bottom = 'auto';
      }
      const clamped = clampOrbPos(start.left + rawDx, start.top + rawDy, el);
      start.dx = Math.round(clamped.x - start.left);
      start.dy = Math.round(clamped.y - start.top);
      const applyTransform = () => {
        raf = 0;
        if (!start) return;
        el.style.transform = 'translate3d(' + start.dx + 'px,' + start.dy + 'px,0)';
      };
      if (typeof root.requestAnimationFrame === 'function') {
        if (!raf) raf = root.requestAnimationFrame(applyTransform);
      } else {
        applyTransform();
      }
    };
    const end = (event) => {
      if (!start) return;
      if (event && start.id != null && event.pointerId != null && event.pointerId !== start.id) return;
      if (raf) { root.cancelAnimationFrame(raf); raf = 0; }
      const s0 = start;
      start = null;
      try { if (s0.id != null && el.releasePointerCapture) el.releasePointerCapture(s0.id); } catch (_) {}
      el.classList.remove('dragging-shell');
      el.style.transform = '';
      if (s0.moved) {
        lastDragAt = Date.now();
        const pos = clampOrbPos(s0.left + s0.dx, s0.top + s0.dy, el);
        el.classList.add('free');
        el.style.left = pos.x + 'px';
        el.style.top = pos.y + 'px';
        el.style.right = 'auto';
        el.style.bottom = 'auto';
        writePos({ orb: pos });
        const st = PCC.store.settings;
        const W = s0.W || root.innerWidth || 1024;
        const H = s0.H || root.innerHeight || 768;
        st.side = (pos.x + s0.w / 2 < W / 2) ? 'left' : 'right';
        if (s0.phone) st.mTop = pos.y / H;
        else st.top = (pos.y + s0.h / 2) / H;
        ui.applyLayout();
        try { PCC.store.save(); } catch (_) {}
      } else {
        pointerToggledAt = Date.now();
        ui.setOpen(!panelOpen());
      }
    };
    const cancel = (event) => {
      if (!start) return;
      if (event && start.id != null && event.pointerId != null && event.pointerId !== start.id) return;
      if (raf) { root.cancelAnimationFrame(raf); raf = 0; }
      const s0 = start;
      start = null;
      try { if (s0.id != null && el.releasePointerCapture) el.releasePointerCapture(s0.id); } catch (_) {}
      el.classList.remove('dragging-shell');
      el.style.transform = '';
      placeLauncher(el);
    };
    el.addEventListener('pointerdown', (event) => {
      if (isContextDead()) { ui.teardown(); return; }
      if (event.button > 0) return;
      const phone = isPhone();
      const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
      const cs = typeof root.getComputedStyle === 'function' ? root.getComputedStyle(el) : null;
      const W = root.innerWidth || 1024, H = root.innerHeight || 768;
      const w = el.offsetWidth || (rect && rect.width) || 48;
      const h = el.offsetHeight || (rect && rect.height) || 48;
      const parsedLeft = cs ? parseFloat(cs.left) : NaN;
      const parsedTop = cs ? parseFloat(cs.top) : NaN;
      const defaultLeft = PCC.store.settings.side === 'left' ? 14 : Math.max(VIEWPORT_PAD, W - w - 14);
      const defaultTop = Math.round(Math.max(VIEWPORT_PAD, Math.min(H - h - VIEWPORT_PAD, H * (PCC.store.settings.top || 0.56) - h / 2)));
      const left = (rect && (rect.width > 0 || rect.left > 0)) ? rect.left : (Number.isFinite(parsedLeft) ? parsedLeft : defaultLeft);
      const top = (rect && (rect.height > 0 || rect.top > 0)) ? rect.top : (Number.isFinite(parsedTop) ? parsedTop : defaultTop);
      start = {
        id: event.pointerId,
        x: event.clientX, y: event.clientY,
        left, top, w, h, W, H, phone,
        dx: 0, dy: 0, moved: false,
      };
      try { if (event.pointerId != null && el.setPointerCapture) el.setPointerCapture(event.pointerId); } catch (_) {}
    });
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', cancel);
    addCleanListener(root, 'pointermove', onMove);
    addCleanListener(root, 'pointerup', end);
    addCleanListener(root, 'pointercancel', cancel);
    cleanups.push(() => { if (raf) { root.cancelAnimationFrame(raf); raf = 0; } start = null; });
    // 键盘（回车 / 空格）或程序调用 .click() 触发的点击
    el.addEventListener('click', (event) => {
      if (isContextDead()) { ui.teardown(); return; }
      const now = Date.now();
      if (now - lastDragAt < 400 || now - pointerToggledAt < 400) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      ui.setOpen(!panelOpen());
    });
  }

  root.__PCG_UI_TEARDOWN__ = () => ui.teardown();
})(typeof globalThis !== 'undefined' ? globalThis : this);
