/* PokeCatch小助手 —— 实战引擎的页面一侧：把游戏 bundle 交给隔离引擎，再向它提问。
 * bundle 取的是页面正在运行的那一份（浏览器缓存里就有），语言包固定用简体中文。
 */
(function (root) {
  'use strict';
  const PCC = root.PCC = root.PCC || {};
  const doc = root.document;
  // Capture before the first async download. The userscript's root can proxy page globals.
  const {MessageChannel:Channel, URL, Blob, Worker, Function:Compile} = root;
  const makeURL = URL?.createObjectURL?.bind(URL), revokeURL = URL?.revokeObjectURL?.bind(URL);
  const builtins = Object.create(null);
  for (const name of [
    'Object','Array','Number','Boolean','String','Symbol','Date','Promise','RegExp','Error',
    'TypeError','RangeError','SyntaxError','EvalError','ReferenceError','URIError','JSON','Math','Intl',
    'ArrayBuffer','Uint8Array','Uint8ClampedArray','Int8Array','Uint16Array','Int16Array','Uint32Array',
    'Int32Array','Float32Array','Float64Array','BigInt','DataView','Map','Set','WeakMap','WeakSet',
    'WeakRef','Proxy','Reflect','parseInt','parseFloat','isNaN','isFinite','encodeURIComponent',
    'decodeURIComponent','encodeURI','decodeURI','escape','unescape','URL','URLSearchParams',
    'TextEncoder','TextDecoder','AbortController','AbortSignal','Blob','MessageChannel','EventTarget',
    'crypto','Infinity','NaN','console'
  ]) builtins[name] = root[name];
  for (const name of ['setTimeout','clearTimeout','setInterval','clearInterval','queueMicrotask','structuredClone','atob','btoa']) {
    builtins[name] = root[name]?.bind(root);
  }
  // Do not hand out live Location, Navigator or Screen objects.
  function snapshot(obj, keys) {
    const copy = Object.create(null);
    for (const key of keys) copy[key] = obj?.[key];
    return Object.freeze(copy);
  }
  builtins.navigator = snapshot(root.navigator, ['userAgent','language','maxTouchPoints','hardwareConcurrency','deviceMemory']);
  builtins.location = snapshot(root.location, ['origin','protocol','hostname','pathname']);
  builtins.screen = snapshot(root.screen, ['width','height']);
  builtins.performance = {now:root.performance?.now?.bind(root.performance) || Date.now};

  // Resolve even unqualified names against the allowlist. This limits accidental
  // access in the shared realm, it does not turn Function into a security boundary.
  function compileInline(scope, params, source) {
    const bindings = new Proxy(scope, {has:() => true});
    try {
      return Compile('scope', 'with(scope){return function(' + params.join(',') + '){\n' + source + '\n}}')(bindings);
    } catch (e) {
      if (e.name === 'EvalError' || /unsafe-eval|CSP|content security policy/i.test(e.message)) {
        const err = new Error('页面 CSP 禁止 eval，无法编译 inline 引擎', {cause:e});
        err.cspBlocked = true;
        throw err;
      }
      throw e;
    }
  }
  const BUNDLE_RE = /\/bundle\/(app\.[0-9a-f]+\.js)(?:[?#]|$)/;
  const LANG_RE = /\/bundle\/(lang-zh-Hans\.[0-9a-f]+\.js)(?:[?#]|$)/;

  const runtime = (() => {
    try {
      if (root.chrome?.runtime?.getURL) return root.chrome.runtime;
      if (root.browser?.runtime?.getURL) return root.browser.runtime;
    } catch (_) {}
    return null;
  })();
  // 兼容旧工具箱内嵌的引擎源码。
  const embed = (() => { try { return root.PCC_EMBED && Array.isArray(root.PCC_EMBED.engine) ? root.PCC_EMBED : null; } catch (e) { return null; } })();
  const loader = root.__PCC_US_ENGINE_LOADER__;
  const panelEngine = root.__PCC_US_PANEL_ENGINE__ || null;
  let interacted = !loader;
  const activate = () => { interacted = true; };
  if (loader) {
    doc?.addEventListener?.('pointerdown', activate, {once:true, capture:true});
    doc?.addEventListener?.('keydown', activate, {once:true, capture:true});
  }
  const nav = root.navigator || {};
  const mobile = !!(root.__PCC_PERF__?.isMobile || nav.maxTouchPoints > 0 || /Android|Mobile|iPhone|iPad|iPod/i.test(nav.userAgent) || root.innerWidth <= 820);
  let port = null, seq = 0, booting = null, bootSeq = 0, idleTimer = null, disconnect = null;
  const pending = new Map();
  const BOOT_TIMEOUT = 45000;
  function randToken() {
    const a = root.crypto.getRandomValues(new Uint32Array(4));
    return Array.from(a, (x) => x.toString(16).padStart(8, '0')).join('');
  }

  const RELOAD_EXT_MSG = '扩展已更新或重载，请刷新游戏页面（F5）后重试';
  const FRIENDLY_FETCH_ERR = '读取游戏脚本失败（网络或缓存受阻，请刷新游戏页或检查网络后重试）';
  const INVALIDATED_EXT_RE = /Extension context invalidated|context invalidated/i;
  function isGenericFetchError(err) {
    const msg = String((err && err.message) || err || '').trim();
    return !msg || /^(?:TypeError:\s*)?(?:Failed to fetch|NetworkError\b.*|Load failed|fetch failed)\.?$/i.test(msg);
  }
  function extensionUrl(path) {
    let extUrl = '';
    try {
      extUrl = runtime && typeof runtime.getURL === 'function' ? runtime.getURL(path) : '';
    } catch (e) {
      const msg = String((e && e.message) || e || '');
      if (INVALIDATED_EXT_RE.test(msg)) throw new Error(RELOAD_EXT_MSG, { cause: e });
      throw e;
    }
    if (!extUrl || extUrl.startsWith('chrome-extension://invalid/')) {
      throw new Error(RELOAD_EXT_MSG);
    }
    return extUrl;
  }

  function loadExtensionSources() {
    const files = ['trip-time.js','engine-core.js','engine-world.js','engine-tasks.js',
      'battle-port-adapter.js','training-custom-sim.js','engine.js'];
    return Promise.all(files.map(async file => {
      const extUrl = extensionUrl('sandbox/' + file);
      let res;
      try {
        res = await root.fetch(extUrl, {credentials:'omit', redirect:'error'});
      } catch (e) {
        if (isGenericFetchError(e) || INVALIDATED_EXT_RE.test(String((e && e.message) || e || ''))) {
          throw new Error(RELOAD_EXT_MSG, { cause: e });
        }
        throw e;
      }
      if (!res.ok) throw new Error('无法读取扩展引擎脚本 ' + file);
      return res.text();
    }));
  }

  function scriptUrl(re) {
    // 取最后一个匹配：游戏脚本第一次加载失败（CDN 返回了网页）时会带 ?r=… 再插一个，后面那个才是真正跑起来的
    const matches = url => re.test(url || '') && (!(loader || runtime) || trustedGameUrl(url, re));
    let last = '';
    for (const s of Array.from(doc.scripts || [])) if (matches(s.src)) last = s.src;
    if (last) return last;
    try {
      const entries = root.performance.getEntriesByType('resource');
      for (let i = entries.length - 1; i >= 0; i--) if (matches(entries[i].name)) return entries[i].name;
    } catch (e) { /* ignore */ }
    return '';
  }
  const MIRRORS = ['https://pokecatch-online.app', 'https://pokecatch-online.pages.dev', 'https://pokecatch-online.netlify.app'];
  const FETCH_MIRRORS = ['https://pokecatch-online.app', 'https://pokecatch-online.pages.dev'];
  function sameOrigin(url) {
    try { return !!(root.location && new URL(url, root.location.href).origin === root.location.origin); } catch (e) { return false; }
  }
  /* 有的 CDN 边缘会把游戏包的地址缓存成首页网页，或 credentials: 'omit' 丢掉 Cookie 被过盾拦成网页：
   * 先用 force-cache 命中浏览器已加载的不可变脚本缓存，失败时尝试默认缓存与动态时间戳 + no-store，
   * 仍不行则回退到支持 CORS 的官方镜像域名（排除无 ACAO 301 重定向的 netlify.app）。 */
  function bustUrl(url) {
    try { const u = new URL(url, root.location && root.location.href); u.searchParams.set('pcc', String(Date.now())); return u.href; }
    catch (e) { return url + (url.indexOf('?') < 0 ? '?' : '&') + 'pcc=' + Date.now(); }
  }
  function candidates(url) {
    const list = [
      { url, cacheMode: 'force-cache' },
      { url, cacheMode: 'default' },
      { url: bustUrl(url), cacheMode: 'no-store' },
    ];
    try {
      const u = new URL(url, root.location && root.location.href);
      const curOrigin = root.location && root.location.origin;
      const others = FETCH_MIRRORS.filter((o) => o !== u.origin);
      if (curOrigin && others.includes(curOrigin)) others.sort((a, b) => (a === curOrigin ? -1 : b === curOrigin ? 1 : 0));
      for (const origin of others) list.push({ url: origin + u.pathname, cacheMode: 'no-store', mirror: true });
    } catch (e) { /* ignore */ }
    return list;
  }
  const looksHtml = (res, body) => /text\/html/i.test((res.headers && res.headers.get('content-type')) || '') || /^\s*<(!doctype|html)/i.test(body);
  const FETCH_TIMEOUT = mobile ? 25000 : 15000;
  function trustedGameUrl(url, pathPattern) {
    try {
      const u = new URL(url);
      return u.protocol === 'https:' && !u.port && !u.username && !u.password &&
        (sameOrigin(u.href) || MIRRORS.includes(u.origin)) && (!pathPattern || pathPattern.test(u.pathname)) &&
        /^\/(?:boot|bundle\/(?:app|lang-zh-Hans)\.[0-9a-f]+)\.js$/.test(u.pathname);
    } catch (_) { return false; }
  }
  function sendRuntimeMessage(payload) {
    if (!runtime || typeof runtime.sendMessage !== 'function') return Promise.resolve(null);
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (ok, val) => {
        if (settled) return;
        settled = true;
        if (ok) resolve(val);
        else reject(val);
      };
      try {
        const isBrowserPromiseOnly = !!(root.browser?.runtime === runtime && root.chrome?.runtime !== runtime);
        const ret = isBrowserPromiseOnly
          ? runtime.sendMessage(payload)
          : runtime.sendMessage(payload, (res) => {
              const err = runtime.lastError;
              if (err) finish(false, new Error(err.message || String(err)));
              else finish(true, res);
            });
        if (ret && typeof ret.then === 'function') {
          ret.then((res) => finish(true, res), (err) => finish(false, err));
        }
      } catch (err) {
        finish(false, err);
      }
    });
  }
  async function fetchViaBackground(url, noStore) {
    if (!runtime || typeof runtime.sendMessage !== 'function') return null;
    let res;
    try {
      res = await sendRuntimeMessage({ type: 'pcc-fetch-game', url, noStore: !!noStore });
    } catch (err) {
      const msg = String((err && err.message) || err || '');
      if (INVALIDATED_EXT_RE.test(msg)) throw new Error(RELOAD_EXT_MSG, { cause: err });
      return null;
    }
    if (res && res.ok && typeof res.body === 'string' && !looksHtml({}, res.body)) {
      return res.body;
    }
    return null;
  }
  async function fetchOne(url, cacheMode) {
    // A script tag or a resource timing entry can be inserted by unrelated page scripts.
    if ((loader || runtime) && !trustedGameUrl(url)) throw new Error('游戏脚本地址无效');
    const mode = typeof cacheMode === 'string' ? cacheMode : (cacheMode ? 'no-store' : 'default');
    const opts = { credentials: sameOrigin(url) ? 'same-origin' : 'omit' };
    if (mode && mode !== 'default') opts.cache = mode;
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    if (ctrl) opts.signal = ctrl.signal;
    let timer = ctrl ? root.setTimeout(() => ctrl.abort(), FETCH_TIMEOUT) : 0;
    const clearTimer = () => { if (timer) { root.clearTimeout(timer); timer = 0; } };
    try {
      const res = await root.fetch(url, opts);
      if ((loader || runtime) && res.url &&
          (!trustedGameUrl(res.url) || new URL(res.url).pathname !== new URL(url).pathname)) throw new Error('游戏脚本重定向无效');
      if (!res.ok) throw new Error('下载失败（HTTP ' + res.status + '）');
      const body = await res.text();
      if (looksHtml(res, body)) throw new Error('下载到的不是游戏脚本（CDN 返回了网页）');
      return body;
    } catch (e) {
      if (root.__PCC_GM_FETCH__) {
        clearTimer();
        const body = await root.__PCC_GM_FETCH__(url, FETCH_TIMEOUT);
        if (!body || looksHtml({}, body)) throw new Error('下载到的不是游戏脚本');
        return body;
      }
      if (!loader && runtime && typeof runtime.sendMessage === 'function' && (!e || e.message !== '游戏脚本重定向无效')) {
        clearTimer();
        const bgBody = await fetchViaBackground(url, mode === 'no-store');
        if (bgBody != null) return bgBody;
      }
      if (e && e.name === 'AbortError') throw new Error('下载超时（' + url + '）');
      throw e;
    } finally {
      clearTimer();
    }
  }
  async function fetchWithFallback(url, validate) {
    let specificErr = null;
    let lastErr = null;
    for (const c of candidates(url)) {
      try {
        const body = await fetchOne(c.url, c.cacheMode);
        if (validate && !validate(body)) throw new Error('下载到的不是游戏脚本（' + body.length + ' 字符，' + c.url + '）');
        return body;
      } catch (e) {
        if (e && e.message === RELOAD_EXT_MSG) throw e;
        lastErr = e;
        if (!isGenericFetchError(e) && (!c.mirror || !specificErr)) specificErr = e;
      }
    }
    const err = specificErr || lastErr;
    if (!err) throw new Error('下载失败（' + url + '）');
    if (isGenericFetchError(err)) throw new Error(FRIENDLY_FETCH_ERR, { cause: err });
    throw err;
  }
  const text = (url) => fetchWithFallback(url);
  /* 游戏脚本里的固定标记（模块表里的核心 getter，不依赖排在第一位的模块名）。 */
  const BUNDLE_MARK = /\bget Adventure\(\)\{/;
  const BUNDLE_MARK2 = /\bget Game\(\)\{/;
  const bundleText = (url) => fetchWithFallback(url, (body) => (BUNDLE_MARK.test(body) && BUNDLE_MARK2.test(body)) ||
    (/new Proxy\(Object\.create\(null\)/.test(body) && /if\([\w$]+===["']__seal["']\)return [\w$]+;/.test(body) && body.includes('.Underground=')));

  const engine = PCC.engine = {
    supported: !!loader || !!runtime || !!embed,
    transport: '',
    get canPreview() { return interacted || !!root.__PCC_PERF__?.isPanelVisible() || engine.status === 'ready'; },
    status: 'idle',          // idle | loading | ready | failed
    error: '',
    info: null,
    /* 页面正在运行的游戏版本文件名，例如 app.bda39e5105.js；游戏脚本还没插入时返回空串 */
    bundleName() { const m = BUNDLE_RE.exec(scriptUrl(BUNDLE_RE)); return m ? m[1] : ''; },

    /* 启动失败后的有限自动重试：隔 15 秒、1 分钟、3 分钟、10 分钟各再试一次，之后等玩家点「重试引擎」。
     * 冷却期间调用会马上失败（说明几秒后再试），不会一次次地重新下载游戏脚本。 */
    tries: 0, maxTries: 4, retryAt: 0,
    /* 玩家手动点「重新同步」「重试引擎」时清掉失败状态和自动重试的计数 */
    reset() { engine.tries = 0; engine.retryAt = 0; if (engine.status === 'failed') engine.status = 'idle'; },
    retry() { if (engine.status === 'loading') engine.dispose(); engine.reset(); return engine.ensure().catch(() => null); },
    ensure() {
      if (!engine.supported) return Promise.reject(new Error('当前环境没有实战引擎'));
      if (engine.status === 'ready') {
        if (engine.transport === 'panel' && !panelEngine?.available?.()) {
          engine.dispose();
        } else {
          touch();
          return Promise.resolve(engine.info);
        }
      }
      if (booting) return booting;
      if (engine.status === 'failed' && (Date.now() < engine.retryAt || engine.tries >= engine.maxTries)) {
        return Promise.reject(new Error('实战引擎没有起来（' + engine.error + '）' + (engine.tries >= engine.maxTries ? '，自动重试用完了，在面板顶上点「重试引擎」' : '，' + Math.ceil((engine.retryAt - Date.now()) / 1000) + ' 秒后自动再试')));
      }
      engine.status = 'loading';
      engine.error = '';
      const myBoot = ++bootSeq;
      const run = (async () => {
        const appUrl = scriptUrl(BUNDLE_RE);
        if (!appUrl) throw new Error('还没找到游戏脚本，等游戏加载完再试');
        let langUrl = scriptUrl(LANG_RE);
        if (!langUrl) {
          // 游戏当前不是简体中文界面：从启动脚本里查语言包地址
          try {
            const boot = await text(new URL('../boot.js', appUrl).href);
            const m = /"zh-Hans":\["(https:\/\/[^"]+)"\]/.exec(boot);
            if (m && trustedGameUrl(m[1], LANG_RE)) langUrl = m[1];
          } catch (e) { if (e.message === RELOAD_EXT_MSG) throw e; }
        }
        const [src, lang, sources] = await Promise.all([
          bundleText(appUrl), langUrl ? text(langUrl).catch(e => {
            if (e.message === RELOAD_EXT_MSG) throw e;
            return '';
          }) : '', loader ? loader() : embed?.engine
        ]);
        if (myBoot !== bootSeq) throw new Error('引擎已关闭');
        const info = await startEngine(myBoot, sources, { src, lang, mobile, bundle: BUNDLE_RE.exec(appUrl)[1] });
        if (myBoot !== bootSeq) throw new Error('引擎已关闭');
        onVisibility();
        engine.info = info;
        engine.status = 'ready';
        engine.tries = 0;
        engine.retryAt = 0;
        touch();
        return info;
      })().catch((e) => {
        if (myBoot !== bootSeq) throw e;
        engine.status = 'failed';
        engine.error = String((e && e.message) || e);
        // 游戏脚本还没插进页面不算一次失败（页面还在加载），隔 5 秒再看
        const notYet = /还没找到游戏脚本/.test(engine.error);
        if (!notYet) engine.tries++;
        engine.retryAt = Date.now() + (notYet ? 5000 : [15000, 60000, 180000, 600000][Math.min(engine.tries - 1, 3)]);
        if (PCC.rec && !notYet) PCC.rec.log('sys', '实战引擎没有起来（第 ' + engine.tries + ' 次）：' + engine.error, false);
        closeFrame();
        throw e;
      }).finally(() => { if (booting === run) booting = null; });
      booting = run;
      return run;
    },
    async call(cmd, args, onProgress) {
      await engine.ensure();
      touch();
      // 载入存档时顺带把校准好的游戏时钟偏移交给副本
      if (cmd !== 'load' && cmd !== 'clock') return call(cmd, args, onProgress);
      if (cmd === 'load' && PCC.clockOffset) args = Object.assign({}, args, { clock: PCC.clockOffset() });
      const info = engine.info;
      const result = await call(cmd, args, onProgress);
      // A queued state change can be cancelled before the sandbox ever applies it.
      if (info !== engine.info || result?.cancelled) throw new Error('引擎同步已取消');
      engine.clockSent = cmd === 'load' ? args.clock : args.offset;
      return result;
    },
    /* 把当前存档同步给沙盒；存档没变、引擎也没重启过就跳过，并发调用共享同一次 in-flight load */
    async sync() {
      await engine.ensure();
      if (!PCC.save?.read() || !PCC.save.raw) throw new Error('还没读到有效存档');
      const saveSerial=PCC.save.serial,serial = saveSerial+':'+(PCC.friends?.revision||0);
      if (loadedFor === engine.info && loadedSerial === serial) {
        if (PCC.clockOffset && engine.clockSent !== PCC.clockOffset()) {
          await engine.call('clock', { offset: PCC.clockOffset() });
        }
        return;
      }
      if (syncing && syncing.serial === serial && syncing.info === engine.info) return syncing.p;
      const info = engine.info;
      const p = engine.call('load', { save: PCC.friends?.simulationSave(PCC.save.raw)||PCC.save.raw }).then(() => {
        loadedFor = info;
        loadedSerial = serial;
        // 拉取游戏真实宝石池，让地下预测与当前版本完全一致（失败则静默回退静态规则）
        engine.call('gemPools').then((pools) => {
          if (PCC.underground && PCC.underground.setLivePools) PCC.underground.setLivePools(pools, saveSerial);
        }).catch(() => {});
      }).finally(() => { if (syncing && syncing.p === p) syncing = null; });
      syncing = { serial, info, p };
      return p;
    },
    cancelAll() { if (port) { try { port.postMessage({ id: ++seq, cmd: 'cancel', args: { all: true } }); } catch (e) { /* ignore */ } } },
    dispose() { bootSeq++; booting = null; loadedFor = null; loadedSerial = -1; syncing = null; closeFrame(); if (engine.status !== 'failed') engine.status = 'idle'; engine.info = null; },
  };
  let loadedFor = null, loadedSerial = -1, syncing = null;

  const CALL_IDLE_MS = 180000;
  function call(cmd, args, onProgress) {
    return new Promise((resolve, reject) => {
      if (!port) { reject(new Error('引擎已关闭')); return; }
      const id = ++seq;
      const entry = { resolve, reject, onProgress, timer: null };
      const arm = () => {
        if (entry.timer) root.clearTimeout(entry.timer);
        if (cmd === 'boot' || cmd === 'cancel') return;
        entry.timer = root.setTimeout(() => {
          if (!pending.delete(id)) return;
          if (port) { try { port.postMessage({ id: ++seq, cmd: 'cancel', args: { job: id } }); } catch (e) { /* ignore */ } }
          releaseIfIdle();
          reject(new Error('引擎指令超时：' + cmd));
        }, CALL_IDLE_MS);
      };
      entry.arm = arm;
      arm();
      pending.set(id, entry);
      try {
        port.postMessage({ id, cmd, args });
      } catch (e) {
        if (entry.timer) root.clearTimeout(entry.timer);
        pending.delete(id);
        reject(e);
      }
    });
  }
  const OFFSCREEN = 'position:fixed!important;left:-9999px!important;top:-9999px!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important;border:0!important;';
  function receive(msg) {
    if (Array.isArray(msg.queuePulse)) {
      for (const id of msg.queuePulse) pending.get(id)?.arm();
      return;
    }
    const p = pending.get(msg.id);
    if (!p) return;
    if ('progress' in msg) {
      p.arm();
      try { p.onProgress?.(msg.progress); } catch (_) {}
      return;
    }
    root.clearTimeout(p.timer);
    pending.delete(msg.id);
    releaseIfIdle();
    if (msg.ok) p.resolve(msg.result);
    else p.reject(new Error(msg.error || '引擎出错'));
  }

  function connect(kind, sources) {
    const token = randToken();
    const channel = new Channel();
    let worker, host, url, inline, timer, panelToken = '', onCsp = null, settled = false;
    function revoke() {
      if (url) { revokeURL(url); url = ''; }
    }
    function detachCsp() {
      if (onCsp) {
        try { doc?.removeEventListener?.('securitypolicyviolation', onCsp); } catch (_) {}
        onCsp = null;
      }
    }
    return new Promise((resolve, reject) => {
      const fail = error => {
        if (settled) return;
        settled = true;
        detachCsp();
        reject(error);
      };
      const stop = disconnect = () => {
        fail(new Error('引擎已关闭'));
        root.clearTimeout(timer);
        detachCsp();
        channel.port1.onmessage = null;
        channel.port1.close();
        channel.port2.close();
        if (panelToken) {
          const tok = panelToken;
          panelToken = '';
          try { panelEngine?.dispose?.(tok); } catch (_) {}
        }
        if (worker) { worker.onerror = null; worker.terminate(); }
        inline?.__PCC_DISPOSE__?.();
        host?.remove();
        revoke();
      };
      channel.port1.onmessage = event => {
        if (disconnect !== stop) return;
        const msg = event.data || {};
        if (settled) { if (port === channel.port1) receive(msg); return; }
        if (!msg.hello) return;
        settled = true;
        root.clearTimeout(timer);
        detachCsp();
        revoke();
        port = channel.port1;
        engine.transport = kind;
        resolve();
      };
      const hello = {type:'pcc-port', token};
      timer = root.setTimeout(() => fail(new Error(kind + ' 握手超时')), loader ? 12000 : 15000);
      if (kind === 'panel') {
        if (!panelEngine || !panelEngine.available?.()) {
          fail(new Error('独立全能助手窗口未打开'));
          return;
        }
        panelToken = token;
        try {
          panelEngine.connect(token, mobile, sources, channel.port2, (err) => {
            if (disconnect !== stop) return;
            if (!settled) fail(err || new Error('伴侣窗口实战引擎启动失败'));
            else if (engine.status === 'loading') closeFrame();
            else engine.dispose();
          });
        } catch (err) {
          panelToken = '';
          fail(err);
        }
        return;
      }
      if (kind === 'inline') {
        // Only verified engine sources enter this private namespace. No page script injection.
        inline = Object.assign(Object.create(null), builtins, {
          __PCC_COMPILE__:compileInline,
          __PCC_INLINE_PORT__:channel.port2, __PCC_MOBILE__:mobile, PCCChallenges:null, PCCBattle:null
        });
        inline.self = inline.globalThis = inline.window = inline;
        for (const source of sources) {
          compileInline(inline, [], source).call(inline);
        }
        return;
      }
      if (kind === 'worker') {
        if (typeof doc?.addEventListener === 'function') {
          onCsp = (e) => {
            if (settled || disconnect !== stop) return;
            const dir = String(e?.effectiveDirective || e?.violatedDirective || '');
            const uri = String(e?.blockedURI || '');
            if (/^(?:worker|child|script|default)-src/i.test(dir) && (!uri || uri === 'blob' || uri.startsWith('blob:'))) {
              const err = new Error('页面 CSP 禁止 Worker（' + dir + '）');
              err.cspBlocked = true;
              fail(err);
            }
          };
          try { doc.addEventListener('securitypolicyviolation', onCsp); } catch (_) { onCsp = null; }
        }
        const prelude = 'self.__PCC_TOKEN=' + JSON.stringify(token) + ';self.__PCC_MOBILE__=' + mobile + ';';
        url = makeURL(new Blob([prelude, sources.join('\n;\n')], {type:'text/javascript'}));
        worker = new Worker(url);
        worker.onerror = event => {
          event.preventDefault?.();
          if (disconnect !== stop) return;
          if (!settled) fail(new Error('Worker 启动失败'));
          else if (engine.status === 'loading') closeFrame();
          else engine.dispose();
        };
        worker.postMessage(hello, [channel.port2]);
        return;
      }
      host = doc.createElement('div');
      host.id = 'pcc-engine';
      const shadow = host.attachShadow({mode:'closed'});
      const iframe = doc.createElement('iframe');
      host.style.cssText = iframe.style.cssText = OFFSCREEN;
      iframe.setAttribute('aria-hidden', 'true');
      iframe.tabIndex = -1;
      const frameURL = kind === 'iframe' ? new URL(loader ? runtime.getURL('sandbox/engine.html') : extensionUrl('sandbox/engine.html')) : null;
      if (typeof doc?.addEventListener === 'function') {
        onCsp = (e) => {
          if (settled || disconnect !== stop) return;
          const dir = String(e?.effectiveDirective || e?.violatedDirective || '');
          const uri = String(e?.blockedURI || '');
          if (frameURL && /^(?:frame|child|default)-src/i.test(dir) && (uri.includes(frameURL.origin) || uri.includes('engine.html'))) {
            const err = new Error('页面 CSP 禁止加载沙盒框架（' + dir + '）');
            err.cspBlocked = true;
            fail(err);
          } else if (!frameURL && /^(?:frame|child|script|default)-src/i.test(dir) && (!uri || uri === 'inline' || uri.includes('srcdoc'))) {
            const err = new Error('页面 CSP 禁止 srcdoc 沙盒（' + dir + '）');
            err.cspBlocked = true;
            fail(err);
          }
        };
        try { doc.addEventListener('securitypolicyviolation', onCsp); } catch (_) { onCsp = null; }
      }
      // MV3 sandbox pages and srcdoc have opaque origins. The engine checks parent + URL token.
      const targetOrigin = frameURL && loader ? frameURL.origin : '*';
      if (!frameURL) iframe.setAttribute('sandbox', 'allow-scripts');
      else if (loader) {
        if (targetOrigin === root.location.origin) throw new Error('托管引擎页必须跨源');
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      }
      if (frameURL) iframe.src = frameURL.href + '#' + token;
      else {
        iframe.srcdoc = '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'unsafe-eval\'; worker-src blob:"><script>self.__PCC_TOKEN=' + JSON.stringify(token) + ';</script>' +
          sources.map(src => '<script>' + src.replace(/<\/script/gi, '<\\/script') + '</script>').join('');
      }
      iframe.addEventListener('load', () => {
        if (disconnect !== stop || settled) return;
        try {
          iframe.contentWindow.postMessage(hello, targetOrigin, [channel.port2]);
          // Parser-blocking scripts inside srcdoc have already run by load; if CSP blocked inline scripts, fail fast.
          if (!frameURL && !settled) {
            root.clearTimeout(timer);
            timer = root.setTimeout(() => fail(new Error(kind + ' 握手超时')), 2500);
          }
        } catch (e) { fail(e); }
      }, {once:true});
      iframe.addEventListener('error', () => fail(new Error('引擎沙盒加载失败')), {once:true});
      shadow.appendChild(iframe);
      doc.documentElement.appendChild(host);
    });
  }

  async function startEngine(myBoot, sources, args) {
    const hasPanel = Boolean(loader && panelEngine?.available?.());
    const kinds = loader ? ['worker', ...(hasPanel ? ['panel'] : []), 'srcdoc', ...(runtime ? ['iframe'] : []), 'inline']
      : !runtime ? ['srcdoc']
      : mobile ? ['iframe','worker','srcdoc','inline'] : ['iframe','worker','srcdoc'];
    // Load once per boot, only if needed. A failed local read must not block the native frame.
    let localSources;
    let primaryErr = null;
    let sawCsp = false;
    for (const kind of kinds) {
      let timer;
      try {
        if (kind !== 'iframe' && !sources) {
          sources = await (localSources ??= loadExtensionSources());
          if (myBoot !== bootSeq) throw new Error('引擎已关闭');
        }
        await connect(kind, sources);
        if (myBoot !== bootSeq) throw new Error('引擎已关闭');
        return await Promise.race([
          call('boot', args),
          new Promise((_, reject) => {
            timer = root.setTimeout(() => reject(new Error('引擎启动超时')), BOOT_TIMEOUT);
          }),
        ]);
      } catch (error) {
        if (myBoot !== bootSeq) throw error;
        // A valid game error is independent of the transport. Avoid parsing a broken bundle four times.
        const gameError = port && /^这个版本的游戏结构变了：找不到模块表入口/.test(error.message);
        const fatalExt = error && error.message === RELOAD_EXT_MSG;
        const msg = String((error && error.message) || error || '');
        const isCspErr = Boolean(error && (error.cspBlocked || /CSP|Content Security Policy|unsafe-eval|violates/i.test(msg)));
        if (isCspErr) sawCsp = true;
        else if (!primaryErr && kind === 'iframe') primaryErr = error;
        closeFrame();
        if (gameError || fatalExt) throw error;
        if (kind === kinds.at(-1)) {
          if (loader && sawCsp && panelEngine && !panelEngine.available?.()) {
            throw new Error('当前游戏页 CSP 限制了页内引擎，请先点击右侧全能助手「在新窗口打开全能助手」后再试');
          }
          if (!loader && runtime && primaryErr && (isCspErr || /握手超时|Worker 启动失败/.test(msg))) {
            throw primaryErr;
          }
          throw error;
        }
      } finally { root.clearTimeout(timer); }
    }
  }

  function closeFrame() {
    releaseDue = false;
    root.clearTimeout(idleTimer);
    root.clearTimeout(hiddenTimer);
    const stop = disconnect;
    disconnect = port = null;
    engine.transport = '';
    stop?.();
    for (const p of pending.values()) {
      root.clearTimeout(p.timer);
      p.reject(new Error('引擎已关闭'));
    }
    pending.clear();
  }
  let hiddenTimer, releaseDue = false;
  function releaseIfIdle() {
    if (releaseDue && doc.hidden && port && !pending.size) {
      releaseDue = false;
      port.postMessage({id:++seq, cmd:'cancel', args:{idle:true}});
    }
  }
  function onVisibility() {
    root.clearTimeout(hiddenTimer);
    releaseDue = false;
    if (doc.hidden && port) hiddenTimer = root.setTimeout(() => {
      releaseDue = true;
      releaseIfIdle();
    }, 90000);
  }
  doc?.addEventListener?.('visibilitychange', onVisibility);
  /* 闲置 8 分钟后释放（那份游戏副本要占几十 MB 内存） */
  function touch() {
    root.clearTimeout(idleTimer);
    idleTimer = root.setTimeout(() => { if (!pending.size) engine.dispose(); else touch(); }, 8 * 60000);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
