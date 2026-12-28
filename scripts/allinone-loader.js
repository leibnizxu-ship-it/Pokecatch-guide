// Embedded by build-allinone-userscript.mjs. Keep all network/DOM readiness waits after MAIN.
function bootAllInOne(main, manifest, expectedDigest, engineDigest) {
  'use strict';
  const page = unsafeWindow;
  if (page.self !== page.top) return;
  function inject() {
    if (document.documentElement) {
      const script = document.createElement('script');
      try {
        script.textContent = "document.currentScript.dataset.pccRan = '1';\n" + main;
        document.documentElement.appendChild(script);
        if (script.dataset.pccRan) return;
      } catch (error) {
        console.warn('[PCC] MAIN script', error);
      } finally { script.remove(); }
    }
    // Some managers start before <html> exists, or the site disallows inline scripts.
    try {
      page.Function(main).call(page);
    } catch (error) {
      console.warn('[PCC] MAIN fallback unavailable', error);
    }
  }
  inject();

  const channelToken = Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  let iframe, drawer, handle, backdrop, sheetBar, sheetExpandBtn, expanded = false, visible = false, started = false;
  let fabSide = 'right', fabY = 0.72, idleTimer = 0, dragState = null, suppressClickUntil = 0;
  const FAB_POS_KEY = 'pcc_us_:fab_pos';
  const bridge = createPccChrome({manifest, channelToken, frame:() => iframe?.contentWindow, toggle, page,
    engineLoader, gameFetch});
  const {getURL} = bridge.chrome.runtime;
  const isMobileViewport = () => {
    try {
      return Boolean(matchMedia('(max-width: 768px), (pointer: coarse)').matches);
    } catch { return false; }
  };
  function loadFabPos() {
    try {
      const raw = GM_getValue(FAB_POS_KEY);
      if (raw && typeof raw === 'object') {
        if (raw.side === 'left' || raw.side === 'right') fabSide = raw.side;
        if (Number.isFinite(raw.y)) fabY = Math.min(0.88, Math.max(0.12, raw.y));
      }
    } catch {}
  }
  function saveFabPos() {
    try { GM_setValue(FAB_POS_KEY, {side:fabSide, y:Number(fabY.toFixed(3))}); } catch {}
  }
  function applyFabPos() {
    if (!handle) return;
    if (!isMobileViewport()) {
      handle.style.removeProperty('left');
      handle.style.removeProperty('right');
      handle.style.removeProperty('top');
      return;
    }
    const vh = (window.visualViewport?.height || window.innerHeight || 667);
    const topPx = Math.round(Math.min(vh - 68, Math.max(52, vh * fabY)));
    handle.style.top = topPx + 'px';
    if (fabSide === 'left') {
      handle.style.left = 'max(8px, env(safe-area-inset-left, 8px))';
      handle.style.right = 'auto';
    } else {
      handle.style.right = 'max(8px, env(safe-area-inset-right, 8px))';
      handle.style.left = 'auto';
    }
  }
  function armIdleDim() {
    if (!handle) return;
    clearTimeout(idleTimer);
    handle.classList.remove('dim');
    if (isMobileViewport() && !visible) {
      idleTimer = setTimeout(() => { if (!visible && handle) handle.classList.add('dim'); }, 3000);
    }
  }
  let lastMobileMode = null;
  function syncResponsiveChrome() {
    if (!drawer || !handle) return;
    const mobile = isMobileViewport();
    if (mobile === lastMobileMode) { applyFabPos(); return; }
    lastMobileMode = mobile;
    if (backdrop) backdrop.hidden = !(visible && mobile);
    if (sheetBar) sheetBar.hidden = !(visible && mobile);
    handle.textContent = mobile ? (visible ? '×' : '✦') : (visible ? '›' : '‹');
    applyFabPos();
  }
  function toggle(show = !visible) {
    visible = Boolean(show);
    bridge.setPanelVisible(visible);
    if (!drawer) return;
    const mobile = isMobileViewport();
    lastMobileMode = mobile;
    drawer.hidden = !visible;
    if (backdrop) backdrop.hidden = !(visible && mobile);
    if (sheetBar) sheetBar.hidden = !(visible && mobile);
    handle.setAttribute('aria-expanded', String(visible));
    handle.title = (visible ? '收起' : '打开') + '全能助手 (Alt+P)';
    handle.textContent = mobile ? (visible ? '×' : '✦') : (visible ? '›' : '‹');
    handle.classList.toggle('open', visible);
    armIdleDim();
    if (visible && started && !iframe) {
      iframe = document.createElement('iframe');
      iframe.title = "Poke'Catch 全能助手";
      iframe.referrerPolicy = 'origin';
      iframe.src = getURL('companion/sidepanel-us.html') + '#token=' + channelToken;
      drawer.replaceChildren(iframe);
    }
  }
  function setExpanded(next) {
    expanded = Boolean(next);
    if (drawer) drawer.classList.toggle('expanded', expanded);
    if (sheetBar) sheetBar.classList.toggle('expanded', expanded);
    if (sheetExpandBtn) sheetExpandBtn.textContent = expanded ? '半屏' : '全屏';
  }
  function mount() {
    loadFabPos();
    const host = document.createElement('div');
    host.id = 'pcc-allinone-us-host';
    host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important';
    const shadow = host.attachShadow({mode:'closed'});
    const style = document.createElement('style');
    style.textContent = [
      ':host{all:initial;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}',
      '.pcc-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.38);pointer-events:auto}',
      '.pcc-backdrop[hidden],.pcc-sheet-bar[hidden],section[hidden]{display:none!important}',
      'section{position:fixed;right:0;top:0;width:min(440px,calc(100vw - 26px));height:100vh;height:100dvh;background:#f8fafc;color:#274464;',
      'box-shadow:-4px 0 20px rgba(16,27,53,.22);font:14px/3 system-ui;text-align:center;pointer-events:auto;overflow:hidden}',
      'iframe{display:block;border:0;width:100%;height:100%;background:#f8fafc}',
      'button.pcc-fab{position:fixed;right:0;top:42vh;width:22px;height:50px;padding:0;border:1px solid rgba(255,255,255,.35);',
      'border-right:0;border-radius:12px 0 0 12px;background:rgba(22,48,82,.86);color:#fff;cursor:pointer;pointer-events:auto;',
      'font:24px/1 system-ui;box-shadow:-2px 2px 8px rgba(20,35,65,.18);transition:opacity .2s ease}',
      'button.pcc-fab.open{right:min(440px,calc(100vw - 26px))}',
      'button.pcc-fab:hover,button.pcc-fab:focus-visible{background:#165d98;outline:2px solid #8cd7ff}',
      '.pcc-sheet-bar{position:fixed;left:0;right:0;bottom:84vh;bottom:84dvh;height:36px;display:flex;align-items:center;justify-content:space-between;',
      'padding:0 12px;background:#163052;color:#fff;border-radius:16px 16px 0 0;pointer-events:auto;touch-action:none;user-select:none}',
      '.pcc-sheet-bar.expanded{bottom:94vh;bottom:94dvh}',
      '.pcc-grip{width:38px;height:4px;border-radius:999px;background:rgba(255,255,255,.55);margin:0 auto}',
      '.pcc-sheet-act{display:flex;gap:6px;align-items:center}',
      '.pcc-sheet-btn{border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.14);color:#fff;border-radius:999px;',
      'padding:3px 10px;font:600 12px/1.3 system-ui;cursor:pointer;min-height:26px}',
      '@media (max-width:768px),(pointer:coarse){',
      'section{left:0;right:0;top:auto;bottom:0;width:100vw;height:84vh;height:84dvh;padding-bottom:env(safe-area-inset-bottom,0px);',
      'box-sizing:border-box;box-shadow:0 -4px 18px rgba(15,23,42,.26)}',
      'section.expanded{height:94vh;height:94dvh}',
      'button.pcc-fab{width:48px;height:48px;border-radius:999px;border:2px solid rgba(255,255,255,.85);',
      'background:linear-gradient(145deg,#d94834 0%,#b33022 52%,#163052 54%,#1e4270 100%);font:700 20px/1 system-ui;',
      'box-shadow:0 4px 14px rgba(15,23,42,.32);touch-action:none;user-select:none}',
      'button.pcc-fab.dim{opacity:.74}',
      'button.pcc-fab.open{display:none!important}',
      '}'
    ].join('');
    backdrop = document.createElement('div');
    backdrop.className = 'pcc-backdrop';
    backdrop.hidden = true;
    backdrop.addEventListener('click', () => toggle(false));

    sheetBar = document.createElement('div');
    sheetBar.className = 'pcc-sheet-bar';
    sheetBar.hidden = true;
    const titleSpan = document.createElement('span');
    titleSpan.textContent = "Poke'Catch 伴侣";
    titleSpan.style.cssText = 'font:700 12px/1 system-ui;opacity:.92';
    const grip = document.createElement('span');
    grip.className = 'pcc-grip';
    const act = document.createElement('div');
    act.className = 'pcc-sheet-act';
    sheetExpandBtn = document.createElement('button');
    sheetExpandBtn.type = 'button';
    sheetExpandBtn.className = 'pcc-sheet-btn';
    sheetExpandBtn.textContent = '全屏';
    sheetExpandBtn.addEventListener('click', () => setExpanded(!expanded));
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'pcc-sheet-btn';
    closeBtn.textContent = '收起';
    closeBtn.addEventListener('click', () => toggle(false));
    act.append(sheetExpandBtn, closeBtn);
    sheetBar.append(titleSpan, grip, act);

    let swipeStart = null;
    sheetBar.addEventListener('pointerdown', e => {
      if (e.isPrimary === false || (e.button != null && e.button !== 0)) return;
      if (e.target.closest?.('button')) return;
      swipeStart = {id:e.pointerId, y:e.clientY};
      try { sheetBar.setPointerCapture(e.pointerId); } catch {}
    });
    const cancelSwipe = e => {
      if (!swipeStart || (e && swipeStart.id !== e.pointerId)) return;
      try { sheetBar.releasePointerCapture(swipeStart.id); } catch {}
      swipeStart = null;
    };
    sheetBar.addEventListener('pointerup', e => {
      if (!swipeStart || swipeStart.id !== e.pointerId) return;
      const dy = e.clientY - swipeStart.y;
      cancelSwipe(e);
      if (dy > 60) toggle(false);
      else if (dy < -45) setExpanded(true);
    });
    sheetBar.addEventListener('pointercancel', cancelSwipe);

    drawer = document.createElement('section');
    drawer.textContent = '正在载入全能助手…';
    handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'pcc-fab';
    handle.setAttribute('aria-label', '切换全能助手侧栏');
    const onMoveDrag = e => {
      if (!dragState || dragState.id !== e.pointerId) return;
      const dx = e.clientX - dragState.x0, dy = e.clientY - dragState.y0;
      if (!dragState.moved && Math.hypot(dx, dy) > 14) dragState.moved = true;
      if (!dragState.moved) return;
      const vw = window.visualViewport?.width || window.innerWidth || 390;
      const vh = window.visualViewport?.height || window.innerHeight || 667;
      const clampedX = Math.min(vw - 56, Math.max(8, e.clientX - 24));
      const clampedY = Math.min(vh - 68, Math.max(52, e.clientY - 24));
      handle.style.left = clampedX + 'px';
      handle.style.right = 'auto';
      handle.style.top = clampedY + 'px';
    };
    const finishDrag = e => {
      if (!dragState || dragState.id !== e.pointerId) return;
      const wasMoved = dragState.moved;
      const id = dragState.id;
      dragState = null;
      window.removeEventListener('pointermove', onMoveDrag);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      try { handle.releasePointerCapture(id); } catch {}
      if (!wasMoved) return;
      suppressClickUntil = Date.now() + 180;
      const vw = window.visualViewport?.width || window.innerWidth || 390;
      const vh = window.visualViewport?.height || window.innerHeight || 667;
      fabSide = e.clientX < vw / 2 ? 'left' : 'right';
      fabY = Math.min(0.88, Math.max(0.12, e.clientY / vh));
      applyFabPos();
      saveFabPos();
      armIdleDim();
    };
    handle.addEventListener('pointerdown', e => {
      if (!isMobileViewport() || e.isPrimary === false || (e.button != null && e.button !== 0)) return;
      armIdleDim();
      dragState = {id:e.pointerId, x0:e.clientX, y0:e.clientY, moved:false};
      try { handle.setPointerCapture(e.pointerId); } catch {}
      window.addEventListener('pointermove', onMoveDrag, {passive:true});
      window.addEventListener('pointerup', finishDrag);
      window.addEventListener('pointercancel', finishDrag);
    });
    handle.addEventListener('click', () => {
      if (Date.now() < suppressClickUntil) return;
      toggle();
    });
    shadow.append(style, backdrop, sheetBar, drawer, handle);
    (document.body || document.documentElement).appendChild(host);
    applyFabPos();
    window.addEventListener('resize', syncResponsiveChrome, {passive:true});
    try { window.visualViewport?.addEventListener?.('resize', syncResponsiveChrome, {passive:true}); } catch {}
    toggle(visible);
  }
  GM_registerMenuCommand('切换全能助手侧栏 (Alt+P)', () => toggle());
  const dom = new Promise(resolve => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => resolve(), {once:true});
    else resolve();
  });
  dom.then(mount);

  function download(url, timeout, anonymous = true) {
    return new Promise((resolve, reject) => GM_xmlhttpRequest({
      method:'GET', url, anonymous, timeout,
      onload: res => {
        try {
          if (res.finalUrl && new URL(res.finalUrl).origin !== new URL(url).origin) return reject(new Error('资源重定向无效'));
        } catch {
          return reject(new Error('资源重定向地址异常'));
        }
        if (res.status !== 200) return reject(new Error('HTTP ' + res.status));
        if (/^content-type:\s*text\/html/im.test(res.responseHeaders || '')) return reject(new Error('下载到网页'));
        resolve(res.responseText);
      },
      onabort: () => reject(new Error('资源下载已取消')),
      onerror: () => reject(new Error('资源下载失败')),
      ontimeout: () => reject(new Error('资源下载超时'))
    }));
  }
  function gameFetch(url, timeout = 25000) {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.port || !/^(?:[a-z0-9-]+\.)*pokecatch-online\.(?:app|netlify\.app|pages\.dev)$/i.test(u.hostname) ||
        !/^\/(?:boot|bundle\/(?:app|lang-zh-Hans)\.[0-9a-f]+)\.js$/.test(u.pathname)) {
      throw new Error('游戏脚本地址无效');
    }
    return download(u.href, timeout, u.origin !== location.origin);
  }
  async function verified(file, expected) {
    const code = (await download(getURL(file) + '&h=' + expected.slice(0, 8), 45000)).replace(/\r\n/g, '\n');
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
    const digest = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
    if (digest !== expected) throw new Error('资源版本不匹配，请检查油猴更新');
    return code;
  }
  let enginePromise;
  function engineLoader() {
    return enginePromise ||= verified('engine-us.js', engineDigest).then(code => {
      const sources = JSON.parse(code);
      if (sources.length !== 6 || !sources.every(s => typeof s === 'string' && s)) throw Error('引擎包无效');
      return Object.freeze(sources);
    }).catch(error => { enginePromise = null; throw error; });
  }
  async function load() {
    const code = await verified('runtime-us.js', expectedDigest);
    const modules = Function('"use strict"; return ' + code)();
    bridge.startBackground(modules);
    await dom;
    bridge.startContent(modules);
    started = true;
    toggle(visible);
  }
  load().catch(async error => {
    console.error('[PCC] 启动失败', error);
    await dom;
    drawer.textContent = '加载失败，请检查更新并刷新页面。' + error.message;
  });
}
