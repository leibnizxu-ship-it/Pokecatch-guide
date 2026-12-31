// Embedded by build-allinone-userscript.mjs. Keep all network/DOM readiness waits after MAIN.
function isNewerVersion(remote, current) {
  const parse = v => {
    if (typeof v !== 'string') return null;
    const m = v.trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
  };
  const r = parse(remote), c = parse(current);
  if (!r || !c) return false;
  for (let i = 0; i < 3; i++) {
    if (r[i] !== c[i]) return r[i] > c[i];
  }
  return false;
}

function bootAllInOne(main, manifest, expectedDigest, engineDigest, expectedRuntimeTag, runMainDirect, updateUrl) {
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
    // Strict CSP disallows inline <script> and 'unsafe-eval'; run precompiled MAIN hooks directly on page window.
    if (typeof runMainDirect === 'function' && typeof page.addEventListener === 'function') {
      try {
        const pageStorage = typeof page.Storage === 'function' ? page.Storage
          : (typeof Storage === 'function' ? Storage : undefined);
        const pageRemove = typeof page.removeEventListener === 'function' ? page.removeEventListener.bind(page)
          : (typeof removeEventListener === 'function' ? removeEventListener : undefined);
        const pageDispatch = typeof page.dispatchEvent === 'function' ? page.dispatchEvent.bind(page)
          : (typeof dispatchEvent === 'function' ? dispatchEvent : undefined);
        runMainDirect.call(
          page,
          page,
          page,
          page,
          page.Object || Object,
          page.Array || Array,
          page.Function || Function,
          page.JSON || JSON,
          pageStorage,
          page.addEventListener.bind(page),
          pageRemove,
          pageDispatch
        );
        return;
      } catch (error) {
        console.warn('[PCC] MAIN direct fallback failed', error);
      }
    }
    // Some managers start before <html> exists, or the site disallows inline scripts.
    try {
      page.Function(main).call(page);
    } catch (error) {
      console.warn('[PCC] MAIN fallback unavailable', error);
    }
  }
  inject();

  const DEFAULT_UPDATE_URL = 'https://leibnizxu-ship-it.github.io/Pokecatch-guide/pokecatch-allinone.user.js';
  const resolvedUpdateUrl = (typeof updateUrl === 'string' && /^https:\/\//i.test(updateUrl))
    ? updateUrl : DEFAULT_UPDATE_URL;
  const UPDATE_CHECK_KEY = 'pcc_us_:update_check';
  const UPDATE_CHECK_INTERVAL_MS = 6 * 3600 * 1000;
  const channelToken = Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  let iframe, popupWin, drawerWrap, drawer, handle, backdrop, sheetBar, sheetExpandBtn;
  let updateBar, updateMsg, updateToast, toastTimer = 0, availableUpdateVersion = '', updateFetchPromise = null;
  let expanded = false, visible = false, started = false, frameBlocked = false, panelReady = false, frameProbeTimer = 0;
  let fabSide = 'right', fabY = 0.72, idleTimer = 0, dragState = null, suppressClickUntil = 0;
  const FAB_POS_KEY = 'pcc_us_:fab_pos';
  const bridge = createPccChrome({manifest, channelToken,
    frame:() => (popupWin && !popupWin.closed ? popupWin : iframe?.contentWindow),
    toggle, page, engineLoader, gameFetch,
    onPanelReady() {
      panelReady = true;
      clearTimeout(frameProbeTimer);
      if (frameBlocked && drawer) renderFrameBlockedUI();
    }});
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
  function openStandalonePanel() {
    const url = getURL('companion/sidepanel-us.html') + '#token=' + channelToken +
      '&origin=' + encodeURIComponent(location.origin);
    if (popupWin && !popupWin.closed) {
      try { popupWin.focus(); } catch {}
      bridge.setPanelVisible(true);
      renderFrameBlockedUI();
      return popupWin;
    }
    panelReady = false;
    try {
      popupWin = window.open(url, '_blank', 'width=460,height=860,resizable=yes,scrollbars=yes');
    } catch { popupWin = null; }
    if (popupWin) {
      bridge.setPanelVisible(true);
      renderFrameBlockedUI();
    } else if (drawer) {
      renderFrameBlockedUI('浏览器拦截了弹窗，请允许本站点弹出窗口后重试。');
    }
    return popupWin;
  }
  function renderFrameBlockedUI(note = '') {
    if (!drawer) return;
    const box = document.createElement('div');
    box.className = 'pcc-csp-card';
    const title = document.createElement('div');
    title.className = 'pcc-csp-title';
    title.textContent = "Poke'Catch 全能助手";
    const desc = document.createElement('p');
    desc.className = 'pcc-csp-desc';
    const connected = Boolean(popupWin && !popupWin.closed && panelReady);
    desc.textContent = connected
      ? '独立侧边栏窗口已连接并与当前游戏标签页实时同步。'
      : '当前站点安全策略 (CSP frame-src) 限制了页内嵌入侧栏，请在独立窗口打开全能助手（与当前页面自动实时同步）。';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pcc-csp-btn';
    btn.textContent = connected ? '切换到已打开的助手窗口' : '在新窗口打开全能助手';
    btn.addEventListener('click', openStandalonePanel);
    box.append(title, desc, btn);
    if (note) {
      const hint = document.createElement('p');
      hint.className = 'pcc-csp-note';
      hint.textContent = note;
      box.append(hint);
    }
    drawer.replaceChildren(box);
  }
  try {
    document.addEventListener('securitypolicyviolation', e => {
      const dir = String(e?.effectiveDirective || e?.violatedDirective || '');
      const uri = String(e?.blockedURI || '');
      const panelOrigin = new URL(getURL('companion/sidepanel-us.html')).origin;
      if (/^(?:frame|child|default)-src/i.test(dir) &&
          (uri.includes('sidepanel-us.html') || uri.includes(panelOrigin))) {
        frameBlocked = true;
        clearTimeout(frameProbeTimer);
        if (drawer && visible) renderFrameBlockedUI();
      }
    });
  } catch {}
  function openUpdatePage() {
    try {
      if (typeof GM_openInTab === 'function') {
        GM_openInTab(resolvedUpdateUrl, {active: true});
        return;
      }
    } catch {}
    try {
      window.open(resolvedUpdateUrl, '_blank', 'noopener');
    } catch {}
  }
  function readUpdateState() {
    try {
      if (typeof GM_getValue !== 'function') return {checkedAt: 0, latestVersion: '', dismissedVersion: ''};
      const raw = GM_getValue(UPDATE_CHECK_KEY);
      if (raw && typeof raw === 'object') {
        return {
          checkedAt: Number.isFinite(raw.checkedAt) ? raw.checkedAt : 0,
          latestVersion: typeof raw.latestVersion === 'string' ? raw.latestVersion : '',
          dismissedVersion: typeof raw.dismissedVersion === 'string' ? raw.dismissedVersion : ''
        };
      }
    } catch {}
    return {checkedAt: 0, latestVersion: '', dismissedVersion: ''};
  }
  function writeUpdateState(state) {
    try {
      if (typeof GM_setValue === 'function') {
        GM_setValue(UPDATE_CHECK_KEY, {
          checkedAt: Number.isFinite(state.checkedAt) ? state.checkedAt : 0,
          latestVersion: typeof state.latestVersion === 'string' ? state.latestVersion : '',
          dismissedVersion: typeof state.dismissedVersion === 'string' ? state.dismissedVersion : ''
        });
      }
    } catch {}
  }
  function syncHandleUpdateState() {
    if (!handle) return;
    const baseTitle = (visible ? '收起' : '打开') + '全能助手 (Alt+P)';
    handle.title = availableUpdateVersion ? (baseTitle + ' · 有新版 v' + availableUpdateVersion) : baseTitle;
    handle.classList.toggle('has-update', Boolean(availableUpdateVersion));
  }
  function showUpdateAvailable(remoteVersion) {
    availableUpdateVersion = remoteVersion;
    if (updateMsg) updateMsg.textContent = '发现新版 v' + remoteVersion + '（当前 v' + manifest.version + '）';
    if (updateBar) updateBar.hidden = false;
    syncHandleUpdateState();
  }
  function hideUpdateAvailable() {
    availableUpdateVersion = '';
    if (updateBar) updateBar.hidden = true;
    syncHandleUpdateState();
  }
  function dismissUpdate() {
    if (availableUpdateVersion) {
      const state = readUpdateState();
      writeUpdateState({
        checkedAt: state.checkedAt || Date.now(),
        latestVersion: state.latestVersion || availableUpdateVersion,
        dismissedVersion: availableUpdateVersion
      });
    }
    hideUpdateAvailable();
  }
  function showUpdateToast(message) {
    if (!updateToast) return;
    updateToast.textContent = message;
    updateToast.hidden = false;
    if (typeof clearTimeout === 'function') clearTimeout(toastTimer);
    if (typeof setTimeout === 'function') {
      toastTimer = setTimeout(() => {
        if (updateToast) updateToast.hidden = true;
      }, 3000);
    }
  }
  function fetchRemoteVersion() {
    if (updateFetchPromise) return updateFetchPromise;
    const sep = resolvedUpdateUrl.includes('?') ? '&' : '?';
    const url = resolvedUpdateUrl + sep + 't=' + Date.now();
    updateFetchPromise = download(url, 12000, true).then(text => {
      const head = String(text || '').slice(0, 4096);
      if (/^\s*</.test(head)) throw new Error('下载到网页');
      const match = head.match(/^\/\/\s*@version\s+([0-9]+\.[0-9]+\.[0-9]+)(?:\s|$)/m);
      if (!match) throw new Error('未找到版本号');
      return match[1];
    }).finally(() => {
      updateFetchPromise = null;
    });
    return updateFetchPromise;
  }
  async function checkForUpdate(manual = false) {
    const state = readUpdateState();
    const now = Date.now();
    if (!manual && state.checkedAt && now >= state.checkedAt && (now - state.checkedAt < UPDATE_CHECK_INTERVAL_MS)) {
      if (state.latestVersion && isNewerVersion(state.latestVersion, manifest.version) &&
          state.dismissedVersion !== state.latestVersion) {
        await dom;
        showUpdateAvailable(state.latestVersion);
      }
      return;
    }
    try {
      const remoteVersion = await fetchRemoteVersion();
      const latestState = readUpdateState();
      const newer = isNewerVersion(remoteVersion, manifest.version);
      const dismissedVersion = (manual && newer) ? '' : latestState.dismissedVersion;
      writeUpdateState({checkedAt: Date.now(), latestVersion: remoteVersion, dismissedVersion});
      await dom;
      if (newer) {
        if (manual || dismissedVersion !== remoteVersion) {
          showUpdateAvailable(remoteVersion);
          if (manual && !visible) toggle(true);
        }
      } else {
        hideUpdateAvailable();
        if (manual) showUpdateToast('当前已是最新版本 v' + manifest.version);
      }
    } catch {
      if (manual) {
        await dom;
        showUpdateToast('检查更新失败，请稍后重试');
      }
    }
  }
  function initUpdateCheck() {
    const state = readUpdateState();
    if (state.latestVersion && isNewerVersion(state.latestVersion, manifest.version) &&
        state.dismissedVersion !== state.latestVersion) {
      showUpdateAvailable(state.latestVersion);
    }
    const now = Date.now();
    if (!state.checkedAt || now < state.checkedAt || (now - state.checkedAt >= UPDATE_CHECK_INTERVAL_MS)) {
      if (typeof setTimeout === 'function') {
        setTimeout(() => { checkForUpdate(false); }, 1500);
      }
    }
  }
  function renderLoadErrorUI(error) {
    if (!drawer) return;
    const box = document.createElement('div');
    box.className = 'pcc-csp-card pcc-load-error';
    const desc = document.createElement('p');
    desc.className = 'pcc-csp-desc';
    desc.textContent = '加载失败，请检查更新并刷新页面。' + (error?.message || String(error || ''));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pcc-csp-btn pcc-error-update-btn';
    btn.textContent = '前往更新新版';
    btn.addEventListener('click', openUpdatePage);
    box.append(desc, btn);
    drawer.replaceChildren(box);
  }
  function toggle(show = !visible) {
    visible = Boolean(show);
    bridge.setPanelVisible(visible || Boolean(popupWin && !popupWin.closed));
    if (!drawer) return;
    const mobile = isMobileViewport();
    lastMobileMode = mobile;
    if (drawerWrap) drawerWrap.hidden = !visible;
    drawer.hidden = !visible;
    if (backdrop) backdrop.hidden = !(visible && mobile);
    if (sheetBar) sheetBar.hidden = !(visible && mobile);
    handle.setAttribute('aria-expanded', String(visible));
    handle.textContent = mobile ? (visible ? '×' : '✦') : (visible ? '›' : '‹');
    handle.classList.toggle('open', visible);
    syncHandleUpdateState();
    armIdleDim();
    if (visible && started) {
      if (frameBlocked) {
        renderFrameBlockedUI();
      } else if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.title = "Poke'Catch 全能助手";
        iframe.referrerPolicy = 'origin';
        iframe.src = getURL('companion/sidepanel-us.html') + '#token=' + channelToken;
        drawer.replaceChildren(iframe);
        clearTimeout(frameProbeTimer);
        frameProbeTimer = setTimeout(() => {
          if (!panelReady && iframe && !frameBlocked) {
            frameBlocked = true;
            renderFrameBlockedUI();
          }
        }, 3500);
      }
    }
  }
  function setExpanded(next) {
    expanded = Boolean(next);
    if (drawerWrap) drawerWrap.classList.toggle('expanded', expanded);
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
      '.pcc-backdrop[hidden],.pcc-sheet-bar[hidden],.pcc-drawer[hidden],.pcc-update-bar[hidden],.pcc-update-toast[hidden],section[hidden]{display:none!important}',
      '.pcc-drawer{position:fixed;right:0;top:0;width:min(440px,calc(100vw - 26px));height:100vh;height:100dvh;display:flex;flex-direction:column;',
      'background:#f8fafc;color:#274464;box-shadow:-4px 0 20px rgba(16,27,53,.22);pointer-events:auto;overflow:hidden}',
      '.pcc-update-bar{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;',
      'background:linear-gradient(90deg,#163052,#165d98);color:#fff;font:600 12px/1.4 system-ui;text-align:left;',
      'border-bottom:1px solid rgba(255,255,255,.16);box-sizing:border-box}',
      '.pcc-update-msg{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.pcc-update-actions{flex:0 0 auto;display:flex;align-items:center;gap:6px}',
      '.pcc-update-btn{border:1px solid rgba(255,255,255,.35);border-radius:6px;padding:3px 9px;font:600 12px/1.3 system-ui;cursor:pointer;white-space:nowrap}',
      '.pcc-update-now{background:#f59e0b;border-color:#fbbf24;color:#111827}',
      '.pcc-update-now:hover{background:#fbbf24}',
      '.pcc-update-dismiss{background:rgba(255,255,255,.14);color:#fff}',
      '.pcc-update-dismiss:hover{background:rgba(255,255,255,.24)}',
      '.pcc-update-toast{position:fixed;top:14px;left:50%;transform:translateX(-50%);padding:8px 16px;border-radius:999px;',
      'background:rgba(22,48,82,.94);color:#fff;font:600 13px/1.3 system-ui;box-shadow:0 6px 20px rgba(15,23,42,.28);',
      'pointer-events:auto;white-space:nowrap;max-width:calc(100vw - 32px);overflow:hidden;text-overflow:ellipsis}',
      'section{flex:1;min-height:0;width:100%;display:flex;flex-direction:column;background:#f8fafc;color:#274464;',
      'font:14px/3 system-ui;text-align:center;overflow:hidden}',
      'iframe{display:block;flex:1;min-height:0;border:0;width:100%;height:100%;background:#f8fafc}',
      '.pcc-csp-card{padding:28px 20px;line-height:1.6;text-align:center}',
      '.pcc-csp-title{font:700 17px/1.4 system-ui;color:#163052;margin-bottom:10px}',
      '.pcc-csp-desc{margin:0 0 18px;font:13px/1.6 system-ui;color:#475569}',
      '.pcc-csp-btn{border:0;border-radius:10px;background:#165d98;color:#fff;padding:10px 18px;font:600 14px/1.2 system-ui;cursor:pointer}',
      '.pcc-csp-btn:hover{background:#124b7c}',
      '.pcc-csp-note{margin:12px 0 0;font:12px/1.5 system-ui;color:#b91c1c}',
      'button.pcc-fab{position:fixed;right:0;top:42vh;width:22px;height:50px;padding:0;border:1px solid rgba(255,255,255,.35);',
      'border-right:0;border-radius:12px 0 0 12px;background:rgba(22,48,82,.86);color:#fff;cursor:pointer;pointer-events:auto;',
      'font:24px/1 system-ui;box-shadow:-2px 2px 8px rgba(20,35,65,.18);transition:opacity .2s ease}',
      'button.pcc-fab.has-update::after{content:"";position:absolute;top:4px;right:3px;width:8px;height:8px;border-radius:999px;',
      'background:#ef4444;border:1.5px solid #fff;box-shadow:0 0 0 1px rgba(15,23,42,.25);pointer-events:none}',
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
      '.pcc-drawer{left:0;right:0;top:auto;bottom:0;width:100vw;height:84vh;height:84dvh;padding-bottom:env(safe-area-inset-bottom,0px);',
      'box-sizing:border-box;box-shadow:0 -4px 18px rgba(15,23,42,.26)}',
      '.pcc-drawer.expanded{height:94vh;height:94dvh}',
      '.pcc-update-bar{flex-wrap:wrap;padding:8px 10px}',
      'button.pcc-fab{width:48px;height:48px;border-radius:999px;border:2px solid rgba(255,255,255,.85);',
      'background:linear-gradient(145deg,#d94834 0%,#b33022 52%,#163052 54%,#1e4270 100%);font:700 20px/1 system-ui;',
      'box-shadow:0 4px 14px rgba(15,23,42,.32);touch-action:none;user-select:none}',
      'button.pcc-fab.has-update::after{top:2px;right:2px;width:10px;height:10px}',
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

    drawerWrap = document.createElement('div');
    drawerWrap.className = 'pcc-drawer';
    drawerWrap.hidden = true;

    updateBar = document.createElement('div');
    updateBar.className = 'pcc-update-bar';
    updateBar.hidden = true;
    updateMsg = document.createElement('span');
    updateMsg.className = 'pcc-update-msg';
    const updateActions = document.createElement('div');
    updateActions.className = 'pcc-update-actions';
    const updateNowBtn = document.createElement('button');
    updateNowBtn.type = 'button';
    updateNowBtn.className = 'pcc-update-btn pcc-update-now';
    updateNowBtn.textContent = '立即更新';
    updateNowBtn.addEventListener('click', openUpdatePage);
    const updateDismissBtn = document.createElement('button');
    updateDismissBtn.type = 'button';
    updateDismissBtn.className = 'pcc-update-btn pcc-update-dismiss';
    updateDismissBtn.textContent = '暂不提示';
    updateDismissBtn.addEventListener('click', dismissUpdate);
    updateActions.append(updateNowBtn, updateDismissBtn);
    updateBar.append(updateMsg, updateActions);

    drawer = document.createElement('section');
    drawer.className = 'pcc-drawer-body';
    drawer.textContent = '正在载入全能助手…';
    drawerWrap.append(updateBar, drawer);

    updateToast = document.createElement('div');
    updateToast.className = 'pcc-update-toast';
    updateToast.setAttribute('role', 'status');
    updateToast.hidden = true;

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
    shadow.append(style, backdrop, sheetBar, drawerWrap, updateToast, handle);
    (document.body || document.documentElement).appendChild(host);
    applyFabPos();
    window.addEventListener('resize', syncResponsiveChrome, {passive:true});
    try { window.visualViewport?.addEventListener?.('resize', syncResponsiveChrome, {passive:true}); } catch {}
    toggle(visible);
  }
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('检查全能助手更新', () => { checkForUpdate(true); });
    GM_registerMenuCommand('切换全能助手侧栏 (Alt+P)', () => toggle());
  }
  const dom = new Promise(resolve => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => resolve(), {once:true});
    else resolve();
  });
  dom.then(() => {
    mount();
    initUpdateCheck();
  });

  function download(url, timeout, anonymous = true) {
    return new Promise((resolve, reject) => GM_xmlhttpRequest({
      method:'GET', url, anonymous, timeout,
      onload: res => {
        try {
          if (res.finalUrl) {
            const final = new URL(res.finalUrl), requested = new URL(url);
            if (final.origin !== requested.origin || final.pathname !== requested.pathname || final.username || final.password) {
              return reject(new Error('资源重定向无效'));
            }
          }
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
    if (u.protocol !== 'https:' || u.port || u.username || u.password || !/^(?:[a-z0-9-]+\.)*pokecatch-online\.(?:app|netlify\.app|pages\.dev)$/i.test(u.hostname) ||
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
  function clearPreloadedRuntime() {
    try { if (typeof window !== 'undefined' && '__PCC_US_RUNTIME__' in window) delete window.__PCC_US_RUNTIME__; } catch {}
    try { if (typeof globalThis !== 'undefined' && '__PCC_US_RUNTIME__' in globalThis) delete globalThis.__PCC_US_RUNTIME__; } catch {}
  }
  async function load() {
    let modules = null;
    let preloadedMismatch = false;
    const rt = (typeof window !== 'undefined' && window.__PCC_US_RUNTIME__) ||
      (typeof globalThis !== 'undefined' && globalThis.__PCC_US_RUNTIME__) || null;
    if (rt !== null) {
      clearPreloadedRuntime();
      if (
        typeof rt === 'object' &&
        expectedRuntimeTag &&
        rt.version === manifest.version &&
        rt.tag === expectedRuntimeTag &&
        rt.modules &&
        typeof rt.modules === 'object'
      ) {
        modules = rt.modules;
      } else {
        preloadedMismatch = true;
        console.warn('[PCC] Preloaded @require runtime version/tag mismatch; falling back to verified fetch');
      }
    }
    if (!modules) {
      const code = await verified('runtime-us.js', expectedDigest);
      try {
        modules = Function('"use strict"; return ' + code)();
      } catch (error) {
        const msg = String(error?.message || error || '');
        if (error?.name === 'EvalError' || /unsafe-eval|Content Security Policy/i.test(msg)) {
          throw new Error(preloadedMismatch
            ? '预加载运行库版本不匹配且当前站点禁止 eval，请通过最新 pokecatch-allinone.user.js 链接重新安装以更新 @require 依赖'
            : '当前站点 CSP 禁止动态执行脚本，请通过最新 pokecatch-allinone.user.js 链接重新安装以加载 @require 运行库');
        }
        throw error;
      } finally {
        clearPreloadedRuntime();
      }
    }
    bridge.startBackground(modules);
    await dom;
    bridge.startContent(modules);
    started = true;
    toggle(visible);
  }
  load().catch(async error => {
    console.error('[PCC] 启动失败', error);
    await dom;
    renderLoadErrorUI(error);
  });
}
