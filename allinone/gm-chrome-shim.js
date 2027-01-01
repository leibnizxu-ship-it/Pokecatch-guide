// Shared by the userscript sandbox and the Pages side panel. Never install GM APIs on the game window.
'use strict';
function createPccChrome({manifest, channelToken, frame, parentOrigin, toggle, page = window, engineLoader, gameFetch, onPanelReady}) {
  const base = 'https://leibnizxu-ship-it.github.io/Pokecatch-guide/allinone/';
  const panel = Boolean(parentOrigin);
  const nav = window.navigator || {};
  const isMobile = !!(window.matchMedia?.('(pointer: coarse)').matches ||
    (nav.maxTouchPoints > 0 && window.innerWidth <= 820) || /Android|Mobile|iP(?:hone|ad|od)/i.test(nav.userAgent));
  const delays = new Map([[230,700],[950,2000],[1100,2600],[1800,3600],[2000,4500]]);
  let panelVisible = panel;
  const panelListening = () => ready && (!toggle || (panelVisible && !document.hidden)) && hasPeer();
  const perf = Object.freeze({
    isMobile, scaleDelay:ms => isMobile ? (delays.get(ms) || ms * 2) : ms,
    isHidden:() => !!document.hidden, isPanelVisible:() => panelVisible
  });
  window.__PCC_PERF__ = perf;
  function setPanelVisible(visible) {
    if (visible === panelVisible) return;
    panelVisible = visible;
    if (panel) window.dispatchEvent(new Event('pcc-panel-visibility'));
    else if (ready && hasPeer()) send({kind:'panel-visibility', visible});
  }
  const peer = panel ? () => (window.parent !== window ? window.parent : window.opener) : frame;
  const hasPeer = () => {
    const target = peer();
    return !!target && !target.closed;
  };
  const origin = parentOrigin || new URL(base).origin;
  const prefix = 'pcc_us_:';
  const session = new Map();
  const pending = new Map();
  const alarms = new Map();
  const notifications = new Map();
  const timeout = 60000;
  const id = 'pcc-allinone-userscript';
  const tab = () => ({id: 1, active: true, url: location.href, windowId: 1});
  let sequence = 0, ready = false, lastError, worker, content;
  let lastTabId = 1, notificationId = 0;
  const getURL = path => {
    const url = new URL(String(path).replace(/^\/+/, ''), base);
    if (!url.href.startsWith(base)) throw new Error('Invalid extension resource');
    url.searchParams.set('v', manifest.version);
    return url.href;
  };

  function event() {
    const listeners = new Set();
    return {
      addListener: fn => listeners.add(fn),
      removeListener: fn => listeners.delete(fn),
      hasListener: fn => listeners.has(fn),
      hasListeners: () => listeners.size > 0,
      emit(...args) {
        for (const fn of [...listeners]) {
          try { fn(...args); } catch (e) { console.error('[PCC]', e); }
        }
      },
      message(value, sender, requireReceiver = false) {
        return new Promise((resolve, reject) => {
          let answered = false, waiting = false, timer;
          const answer = result => { answered = true; clearTimeout(timer); resolve(result); };
          const fail = err => { answered = true; clearTimeout(timer); reject(err); };
          for (const fn of [...listeners]) {
            try {
              const result = fn(value, sender, answer);
              if (result === true) waiting = true;
              else if (result?.then) { waiting = true; result.then(answer, fail); }
            } catch (e) { fail(e); }
          }
          if (answered) return;
          if (!waiting && requireReceiver) fail(new Error('Could not establish connection. Receiving end does not exist.'));
          else if (!waiting) resolve();
          else timer = setTimeout(() => fail(new Error('Message response timed out')), timeout);
        });
      }
    };
  }
  const changed = event(), messages = event(), background = event(), clicked = event(), alarm = event();

  // Promise and callback forms share one error path. lastError exists only inside the callback.
  function api(fn) {
    return (...args) => {
      const callback = typeof args.at(-1) === 'function' ? args.pop() : null;
      let task;
      try { task = Promise.resolve(fn(...args)); } catch (e) { task = Promise.reject(e); }
      if (!callback) return task;
      task.then(value => callback(value), err => {
        lastError = {message: String(err?.message || err)};
        try { callback(); } finally { lastError = undefined; }
      });
    };
  }

  function send(packet, transfer) {
    const target = peer();
    if (!target || target.closed) throw new Error('Side panel unavailable');
    // MAIN can observe every message delivered to the parent window.
    const msg = panel ? packet : {...packet, channelToken};
    if (Array.isArray(transfer) && transfer.length) target.postMessage(msg, origin, transfer);
    else target.postMessage(msg, origin);
  }
  function request(method, args) {
    return new Promise((resolve, reject) => {
      const seq = ++sequence;
      const timer = setTimeout(() => {
        pending.delete(seq);
        reject(new Error('Bridge timeout: ' + method));
      }, timeout);
      pending.set(seq, {resolve, reject, timer});
      try { send({kind:'request', seq, method, args}); }
      catch (err) { clearTimeout(timer); pending.delete(seq); reject(err); }
    });
  }

  function storage(area, method, input) {
    const local = area === 'local';
    const keys = () => local ? GM_listValues().filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length))
      : [...session.keys()];
    const get = k => local ? GM_getValue(prefix + k) : structuredClone(session.get(k));
    if (method === 'get') {
      const defaults = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
      const names = input == null ? keys() : typeof input === 'string' ? [input]
        : Array.isArray(input) ? input : Object.keys(defaults);
      const result = new Map(Object.entries(defaults));
      for (const key of names) {
        const value = get(key);
        if (value !== undefined) result.set(key, value);
      }
      return Object.fromEntries(result);
    }
    const delta = Object.create(null);
    const set = method === 'set';
    const names = set ? Object.keys(input) : method === 'clear' ? keys() : [].concat(input);
    for (const key of names) {
      const before = get(key);
      const after = set ? input[key] : undefined;
      if (before === after || (typeof before === 'object' && JSON.stringify(before) === JSON.stringify(after))) continue;
      if (set) {
        if (local) GM_setValue(prefix + key, after);
        else session.set(key, structuredClone(after));
      } else if (local) GM_deleteValue(prefix + key);
      else session.delete(key);
      delta[key] = {};
      if (before !== undefined) delta[key].oldValue = before;
      if (set) delta[key].newValue = after;
    }
    if (Object.keys(delta).length) {
      if (panelListening()) send({kind:'change', delta, area});
      changed.emit(delta, area);
    }
  }

  function checkTab(tabId) {
    if (tabId !== 1) throw new Error('No such tab: ' + tabId);
    return tab();
  }
  // Match literal segments in order, without turning a caller's pattern into a RegExp.
  function matchesGlob(value, pattern) {
    const parts = pattern.split('*');
    if (parts.length === 1) return value === pattern;
    if (!value.startsWith(parts[0]) || !value.endsWith(parts.at(-1))) return false;
    let offset = parts[0].length;
    for (const part of parts.slice(1, -1)) {
      const index = value.indexOf(part, offset);
      if (index < 0) return false;
      offset = index + part.length;
    }
    return offset <= value.length - parts.at(-1).length;
  }
  function matchesTabURL(pattern) {
    if (typeof pattern !== 'string') return false;
    if (pattern === '<all_urls>') return true;
    // A Chrome wildcard host also includes the bare domain.
    const parts = /^(\*|https?):\/\/([^/]+)(\/.*)$/.exec(pattern);
    if (!parts) return matchesGlob(location.href, pattern);
    const [, scheme, host, path] = parts;
    if (scheme !== '*' && scheme + ':' !== location.protocol) return false;
    const wildcardHost = host.startsWith('*.') &&
      (location.hostname === host.slice(2) || location.hostname.endsWith(host.slice(1)));
    if (host !== '*' && host !== location.host && !wildcardHost) return false;
    return matchesGlob(location.href.slice(location.origin.length), path);
  }
  const sender = () => ({id, tab:tab(), frameId:0, url:location.href, origin:location.origin});
  const extensionSender = () => ({id, url:getURL('companion/sidepanel-us.html')});
  function deliver(message, from) {
    return (worker ? background : messages).message(message, from);
  }

  // Only these operations can be requested by the remote panel. Never accept code or GM method names.
  const handlers = new Map([
    ['runtime.sendMessage', message => deliver(message, extensionSender())],
    ['tabs.sendMessage', (tabId, message) => { checkTab(tabId); return messages.message(message, sender(), true); }],
    ['tabs.query', info => info?.url == null || [].concat(info.url).some(matchesTabURL) ? [tab()] : []],
    ['tabs.get', checkTab],
    ['tabs.update', (tabId, props) => {
      checkTab(tabId);
      if (props?.url !== undefined && props.url !== location.href) throw new Error('Cannot change the current tab URL');
      if (props?.active) window.focus();
      return {...tab(), autoDiscardable:props?.autoDiscardable};
    }],
    ['tabs.reload', (tabId = 1) => { checkTab(tabId); location.reload(); }],
    ['tabs.create', props => {
      const link = new URL(props.url);
      if (!['https:', 'http:'].includes(link.protocol)) throw new Error('Invalid tab URL');
      const active = props.active !== false;
      if (typeof GM_openInTab === 'function') GM_openInTab(link.href, {active});
      else window.open(link.href, '_blank', 'noopener,noreferrer');
      return {id:++lastTabId, url:link.href, active};
    }],
    ['windows.getCurrent', () => ({id:1, focused:true})],
    ['windows.update', () => { window.focus(); return {id:1, focused:true}; }],
    ['sidePanel.open', () => toggle?.(true)],
    ['sidePanel.toggle', () => toggle?.()]
  ]);
  function methods(group, names) {
    return Object.fromEntries(names.map(name => {
      const method = group + '.' + name;
      return [name, api((...args) => panel ? request(method, args) : handlers.get(method)(...args))];
    }));
  }
  function area(name) {
    const ops = ['get','set','remove','clear'];
    const group = 'storage.' + name;
    for (const op of ops) handlers.set(group + '.' + op, input => storage(name, op, input));
    return methods(group, ops);
  }
  let hostedEngine = null;
  function disposeHostedEngine(expectedToken) {
    if (!hostedEngine) return;
    if (expectedToken && hostedEngine.token !== expectedToken) return;
    const prev = hostedEngine;
    hostedEngine = null;
    try { prev.stop(); } catch {}
  }
  function startHostedEngine(token, isMobileEngine, sources, remotePort) {
    disposeHostedEngine();
    if (!remotePort || typeof token !== 'string' || !token ||
        !Array.isArray(sources) || !sources.length || !sources.every(s => typeof s === 'string')) {
      try { remotePort?.close?.(); } catch {}
      try { send({kind:'engine-error', token, error:'伴侣窗口引擎参数无效'}); } catch {}
      return;
    }
    const notifyErr = msg => {
      disposeHostedEngine(token);
      try { send({kind:'engine-error', token, error:msg}); } catch {}
    };
    if (typeof Worker === 'function' && typeof Blob === 'function' && URL?.createObjectURL) {
      let blobUrl = '';
      try {
        const prelude = 'self.__PCC_TOKEN=' + JSON.stringify(token) + ';self.__PCC_MOBILE__=' + Boolean(isMobileEngine) + ';';
        blobUrl = URL.createObjectURL(new Blob([prelude, sources.join('\n;\n')], {type:'text/javascript'}));
        const engWorker = new Worker(blobUrl);
        hostedEngine = {
          token,
          stop() {
            engWorker.onerror = null;
            try { engWorker.terminate(); } catch {}
            if (blobUrl) { try { URL.revokeObjectURL(blobUrl); } catch {} blobUrl = ''; }
          }
        };
        engWorker.onerror = () => notifyErr('伴侣窗口 Worker 启动失败');
        engWorker.postMessage({type:'pcc-port', token}, [remotePort]);
        return;
      } catch {
        if (blobUrl) { try { URL.revokeObjectURL(blobUrl); } catch {} blobUrl = ''; }
      }
    }
    if (typeof document === 'undefined' || !document.createElement) {
      try { remotePort.close?.(); } catch {}
      notifyErr('伴侣窗口不支持沙盒引擎');
      return;
    }
    try {
      const frame = document.createElement('iframe');
      frame.style.cssText = 'position:fixed!important;left:-9999px!important;top:-9999px!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important;border:0!important;';
      frame.setAttribute('aria-hidden', 'true');
      frame.tabIndex = -1;
      const frameUrl = new URL(getURL('sandbox/engine.html'));
      let transferred = false;
      hostedEngine = {
        token,
        stop() {
          if (!transferred) { try { remotePort.close?.(); } catch {} }
          try { frame.remove(); } catch {}
        }
      };
      frame.addEventListener('load', () => {
        if (!hostedEngine || hostedEngine.token !== token) return;
        try {
          transferred = true;
          frame.contentWindow.postMessage({type:'pcc-port', token}, frameUrl.origin, [remotePort]);
        } catch (err) {
          notifyErr('伴侣窗口沙盒握手失败：' + String(err?.message || err));
        }
      }, {once:true});
      frame.addEventListener('error', () => notifyErr('伴侣窗口沙盒加载失败'), {once:true});
      frame.src = frameUrl.href + '#' + token;
      (document.body || document.documentElement).appendChild(frame);
    } catch (err) {
      try { remotePort.close?.(); } catch {}
      notifyErr('伴侣窗口沙盒创建失败：' + String(err?.message || err));
    }
  }
  if (panel) {
    window.addEventListener('pagehide', () => {
      const tok = hostedEngine?.token;
      disposeHostedEngine();
      if (tok) { try { send({kind:'engine-error', token:tok, error:'伴侣窗口已关闭'}); } catch {} }
    });
  }

  let panelEngineToken = '';
  let panelEngineGone = null;
  let panelEngineWatch = 0;
  function clearPanelEngineWatch() {
    if (panelEngineWatch) { clearInterval(panelEngineWatch); panelEngineWatch = 0; }
  }
  const panelEngine = panel ? null : Object.freeze({
    available: () => Boolean(ready && hasPeer()),
    connect(token, isMobileEngine, sources, port2, onGone) {
      if (!(ready && hasPeer())) throw new Error('独立全能助手窗口未打开');
      clearPanelEngineWatch();
      panelEngineToken = String(token || '');
      panelEngineGone = typeof onGone === 'function' ? onGone : null;
      send({kind:'engine-connect', token:panelEngineToken, mobile:Boolean(isMobileEngine), sources}, [port2]);
      panelEngineWatch = setInterval(() => {
        if (!panelEngineToken) { clearPanelEngineWatch(); return; }
        if (!hasPeer()) {
          const cb = panelEngineGone;
          panelEngineToken = '';
          panelEngineGone = null;
          clearPanelEngineWatch();
          try { cb?.(new Error('伴侣窗口已关闭')); } catch {}
        }
      }, 1500);
    },
    dispose(token) {
      if (token && panelEngineToken && token !== panelEngineToken) return;
      const tok = token || panelEngineToken;
      panelEngineToken = '';
      panelEngineGone = null;
      clearPanelEngineWatch();
      if (tok && ready && hasPeer()) {
        try { send({kind:'engine-dispose', token:tok}); } catch {}
      }
    }
  });

  window.addEventListener('message', async e => {
    const packet = e.data;
    if (e.isTrusted === false || e.origin !== origin || !e.source || e.source !== peer() ||
        !packet || typeof packet !== 'object') return;
    if (panel ? packet.channelToken !== channelToken : Object.hasOwn(packet, 'channelToken')) return;
    const {kind, seq, method, args} = packet;
    if (kind === 'ready' && !panel) {
      ready = true;
      if (toggle) send({kind:'panel-visibility', visible:panelVisible});
      try { if (content?.PCC?.engine?.status === 'failed') content.PCC.engine.reset?.(); } catch {}
      onPanelReady?.();
    }
    if (kind === 'engine-connect' && panel) {
      startHostedEngine(packet.token, packet.mobile, packet.sources, e.ports?.[0]);
      return;
    }
    if (kind === 'engine-dispose' && panel) {
      disposeHostedEngine(packet.token);
      return;
    }
    if (kind === 'engine-error' && !panel && packet.token && packet.token === panelEngineToken) {
      const cb = panelEngineGone;
      panelEngineToken = '';
      panelEngineGone = null;
      clearPanelEngineWatch();
      try { cb?.(new Error(String(packet.error || '伴侣窗口实战引擎已断开'))); } catch {}
      return;
    }
    if (kind === 'panel-visibility' && panel && typeof packet.visible === 'boolean') setPanelVisible(packet.visible);
    if (kind === 'change' && panel) changed.emit(packet.delta, packet.area);
    if (kind === 'reply') {
      const job = pending.get(seq);
      if (!job) return;
      clearTimeout(job.timer);
      pending.delete(seq);
      if (packet.error) job.reject(new Error(packet.error));
      else job.resolve(packet.value);
    }
    if (kind !== 'request' || !Array.isArray(args)) return;
    let reply;
    try {
      const fn = panel ? (method === 'message' && ((value, from) => messages.message(value, from)))
        : handlers.get(method);
      if (!fn) throw new Error('Unknown bridge operation');
      reply = {kind:'reply', seq, value:await fn(...args)};
    } catch (e) { reply = {kind:'reply', seq, error:String(e.message || e)}; }
    // A closed popup may have been replaced while the handler was awaiting a result.
    if (e.source === peer() && !e.source.closed) send(reply);
  });

  function clearAlarm(name) {
    clearTimeout(alarms.get(name));
    return alarms.delete(name);
  }
  function createAlarm(name, info) {
    clearAlarm(name);
    const repeat = info.periodInMinutes * 60000;
    const delay = info.when != null ? info.when - Date.now() : (info.delayInMinutes ?? info.periodInMinutes ?? 0) * 60000;
    function fire() {
      if (repeat > 0) alarms.set(name, setTimeout(fire, repeat));
      else alarms.delete(name);
      alarm.emit({name, scheduledTime: Date.now(), periodInMinutes: info.periodInMinutes});
    }
    alarms.set(name, setTimeout(fire, Math.max(0, delay)));
  }

  let execScope = null;
  const noop = api(() => {});
  const chrome = {
    storage: {local:area('local'), session:area('session'), onChanged:changed},
    runtime: {
      id, getManifest: () => structuredClone(manifest), getURL,
      get lastError() { return lastError; },
      onMessage: messages, onStartup:event(), onInstalled:event(),
      sendMessage: api(async message => {
        if (panel) return request('runtime.sendMessage', [message]);
        const from = sender();
        const response = await deliver(message, from);
        if (response === undefined && panelListening()) return request('message', [message, from]);
        return response;
      })
    },
    tabs: {...methods('tabs', ['get','query','update','reload','create','sendMessage']), onRemoved:event(), onUpdated:event()},
    windows: methods('windows', ['getCurrent','update']),
    alarms: {create:api(createAlarm), clear:api(clearAlarm), onAlarm:alarm},
    notifications: {
      onClicked: clicked,
      create: api((key, opts) => {
        if (typeof key === 'object') { opts = key; key = undefined; }
        if (!key) key = 'pcc-notification-' + (++notificationId);
        const onclick = () => clicked.emit(key);
        if (typeof GM_notification === 'function') {
          GM_notification({title:opts.title, text:opts.message, image:opts.iconUrl, onclick});
        } else {
          if (window.Notification?.permission !== 'granted') throw new Error('Notification permission not granted');
          const note = new Notification(opts.title, {body:opts.message, icon:opts.iconUrl, tag:key});
          note.onclick = onclick;
          note.onclose = () => notifications.delete(key);
          notifications.set(key, note);
        }
        return key;
      }),
      clear: api(key => { notifications.get(key)?.close(); return notifications.delete(key); })
    },
    action: {setBadgeText:noop, setBadgeBackgroundColor:noop, onClicked:event()},
    sidePanel: {...methods('sidePanel', ['open']), setPanelBehavior:noop},
    scripting: {
      executeScript:api(async ({target, func, args = [], world, files}) => {
        checkTab(target.tabId);
        // Manifest files have already been installed by the loader. Do not duplicate timers or hooks.
        if (files) return [];
        const scope = world === 'MAIN' ? page : content;
        let run;
        try {
          run = Function('window', 'chrome', 'args', 'return (' + func.toString() + ')(...args)');
        } catch {
          // Strict CSP disallows Function(); forward worker window proxy to scope during sync invocation.
          const prev = execScope;
          let out;
          execScope = scope;
          try { out = func.apply(scope, args); } finally { execScope = prev; }
          return [{frameId:0, result: await out}];
        }
        return [{frameId:0, result: await run(scope, scope.chrome, args)}];
      })
    }
  };

  // Native methods require a real Window receiver. All extension globals stay in private scopes.
  function scopeFor(apiObject, forwardExec = false) {
    const target = Object.assign(Object.create(null), {chrome:apiObject});
    const scope = new Proxy(target, {
      get(obj, key) {
        if (forwardExec && execScope) {
          const v = execScope[key];
          return typeof v === 'function' && !v.prototype && execScope === page ? v.bind(page) : v;
        }
        if (key in obj) return obj[key];
        const value = window[key];
        return typeof value === 'function' && !value.prototype ? value.bind(window) : value;
      },
      set(obj, key, value) {
        if (forwardExec && execScope) {
          execScope[key] = value;
          return true;
        }
        obj[key] = value;
        return true;
      },
      deleteProperty(obj, key) {
        if (forwardExec && execScope) return delete execScope[key];
        return delete obj[key];
      }
    });
    target.globalThis = target.window = target.self = target.top = target.parent = scope;
    return scope;
  }
  content = scopeFor(chrome);
  // Never resolve privileged hooks via the page-facing proxy fallback.
  Object.assign(content, {__PCC_PERF__:perf, __PCC_US_ENGINE_LOADER__:engineLoader, __PCC_US_PANEL_ENGINE__:panelEngine, __PCC_GM_FETCH__:gameFetch});
  function startBackground(modules) {
    const runtime = Object.create(chrome.runtime);
    runtime.onMessage = background;
    runtime.sendMessage = api(message => panelListening() ? request('message', [message, {id}]) : undefined);
    worker = scopeFor({...chrome, runtime}, true);
    function importScripts(...paths) {
      for (const path of paths) {
        if (!Object.hasOwn(modules, path)) throw new Error('Missing import: ' + path);
        modules[path].call(worker, worker, worker, worker, worker.chrome, importScripts, undefined);
      }
    }
    importScripts(manifest.background.service_worker);
    return worker;
  }
  function startContent(modules) {
    for (const group of manifest.content_scripts) {
      if (group.world === 'MAIN') continue;
      for (const file of group.js) {
        try {
          modules[file].call(content, content, content, content, chrome, undefined, document, page,
            content.PCC_DATA, content.PCC);
        } catch (e) { console.error('[PCC] ' + file, e); }
      }
    }
  }
  function shortcut(e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.code !== 'KeyP') return;
    e.preventDefault();
    if (panel) request('sidePanel.toggle', []).catch(console.error);
    else toggle?.();
  }
  window.addEventListener('keydown', shortcut, true);
  if (panel) send({kind:'ready'});
  return {chrome, startBackground, startContent, setPanelVisible};
}

// Executed as the first blocking script in the generated sidepanel-us.html.
if (typeof document !== 'undefined' && document.currentScript?.dataset.manifest &&
    (window.parent !== window || (window.opener && window.opener !== window))) {
  const hashParams = new URLSearchParams(location.hash.slice(1));
  const channelToken = hashParams.get('token');
  let parentOrigin = location.ancestorOrigins?.[0] || (document.referrer && new URL(document.referrer).origin);
  if (!parentOrigin && window.opener && window.opener !== window) {
    try {
      const hinted = hashParams.get('origin');
      if (hinted) parentOrigin = new URL(hinted).origin;
    } catch {}
  }
  if (/^[a-f0-9]{32}$/.test(channelToken) &&
      /^https:\/\/(?:[a-z0-9-]+\.)*pokecatch-online\.(?:app|netlify\.app|pages\.dev)$/i.test(parentOrigin)) {
    const manifest = JSON.parse(decodeURIComponent(document.currentScript.dataset.manifest));
    const bridge = createPccChrome({manifest, channelToken, parentOrigin});
    window.chrome = bridge.chrome;
  }
}
