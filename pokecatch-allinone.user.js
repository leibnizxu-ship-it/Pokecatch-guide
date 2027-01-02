// ==UserScript==
// @name         Poke'Catch 全能助手 AllInOne
// @namespace    https://github.com/leibnizxu-ship-it/Pokecatch-guide
// @description  PokeCatch 侧边栏与页内助手，支持优先排程、自动挂机、地下洞窟规划、自动配队、超级石预测、图鉴补齐与离线模拟。刷种仅重随战斗，神兽投球按 bossN 固定序列判定。
// @author       Chtholly & Unified · SeaL773 (MIT)
// @license      MIT
// @version      2.2.19
// @updateURL    https://leibnizxu-ship-it.github.io/Pokecatch-guide/pokecatch-allinone.user.js
// @downloadURL  https://leibnizxu-ship-it.github.io/Pokecatch-guide/pokecatch-allinone.user.js
// @require      https://leibnizxu-ship-it.github.io/Pokecatch-guide/allinone/runtime-us.js?v=2.2.19&h=d3c22ffa
// @match        https://pokecatch-online.app/*
// @match        https://*.pokecatch-online.app/*
// @match        https://pokecatch-online.netlify.app/*
// @match        https://*.pokecatch-online.netlify.app/*
// @match        https://pokecatch-online.pages.dev/*
// @match        https://*.pokecatch-online.pages.dev/*
// @run-at       document-start
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_xmlhttpRequest
// @grant        GM_openInTab
// @grant        GM_notification
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @connect      leibnizxu-ship-it.github.io
// @connect      pokecatch-online.app
// @connect      pokecatch-online.netlify.app
// @connect      pokecatch-online.pages.dev
// ==/UserScript==

/*
# 第三方声明

本扩展的异色、地下洞窟、战斗、离线、交易与游戏城模块参考或改编自 [SeaL773 / pokecatch-tools](https://github.com/SeaL773/pokecatch-tools)，版本 v6.16.10，提交 f900276。以下许可适用于这些上游代码。原版 AllInOne 与游戏资源的权利归各自权利人。

MIT License

Copyright (c) 2026 SeaL773

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
(() => {
'use strict';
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

bootAllInOne("try {\n/* MAIN world: observe only friend lists already requested by the game. No extra requests. */\n(() => {\n  'use strict';\n  if (window.__PCC_FRIENDS_BRIDGE_INSTALLED__) return;\n  window.__PCC_FRIENDS_BRIDGE_INSTALLED__ = true;\n  const channel='pcc-friend-lend-v1';\n  let snapshot=null, generation=0;\n  const emit=()=>window.postMessage({channel,kind:'snapshot',snapshot},location.origin);\n  const cleanMon=m=>{\n    const out={u:m.u,id:m.id,level:m.level,rank:m.rank,shiny:!!m.shiny,taste:m.taste};\n    if(m&&m.sb!=null&&m.sb!==''&&Number.isFinite(Number(m.sb))&&Number(m.sb)>=0)out.sb=Number(m.sb);\n    return out;\n  };\n  const clean=list=>list.filter(f=>f?.status==='accepted'&&typeof f.uid==='string'&&f.uid.trim()).map(f=>({\n    uid:f.uid,name:String(f.name||''),status:'accepted',since:f.since,pts:+f.pts||0,fpIn:f.fpIn,\n    lend:(Array.isArray(f.lend)?f.lend:[]).filter(m=>m?.u!=null&&String(m.u).trim()&&Number.isInteger(m.id)&&m.id>0).slice(0,3).map(cleanMon)\n  }));\n  window.addEventListener('message',ev=>{\n    // A cache miss must not invalidate a live namespace snapshot. Logout still emits null.\n    if(snapshot&&ev.source===window&&ev.origin===location.origin&&ev.data?.channel===channel&&ev.data.kind==='read')\n      window.postMessage({channel,kind:'snapshot',snapshot,replay:true},location.origin);\n  });\n  const original=window.fetch;\n  window.fetch=function(...args){\n    const result=Reflect.apply(original,this,args);\n    let path='';\n    try{path=new URL(typeof args[0]==='string'?args[0]:args[0]?.url,location.href).pathname;}catch{}\n    if(/\\/auth\\/v1\\/logout$/.test(path)){generation++;snapshot=null;emit();return result;}\n    if(!/\\/rest\\/v1\\/rpc\\/(?:cloud_load|cloud_save|friends_list|friend_request|friend_respond|friend_remove|friend_gift|friend_gift_open|friends_clear)$/.test(path))return result;\n    const ticket=generation;\n    result.then(async res=>{\n      if(!res.ok)return;\n      const data=await res.clone().json();\n      if(ticket!==generation)return;\n      const list=Array.isArray(data)&&! /cloud_(?:load|save)$/.test(path)?data:Array.isArray(data?.friends)?data.friends:data?.list;\n      if(!Array.isArray(list))return;\n      // Read after the game's response handler has had an opportunity to load its save.\n      setTimeout(()=>{\n        if(ticket!==generation)return;\n        let raw;\n        try{raw=localStorage.getItem('gachamon-save-v1');}catch{return;}\n        snapshot={list:clean(list),raw,at:Date.now()};emit();\n      },0);\n    }).catch(()=>{});\n    return result;\n  };\n  // Invalidate lists on account/session changes without reading or publishing credentials.\n  window.addEventListener('storage',ev=>{\n    if(ev.key&&/auth-token$/.test(ev.key)){generation++;snapshot=null;emit();}\n  });\n})();\n\n} catch (error) { console.error(\"[PCC] src/friends-bridge.js\", error); }\ntry {\n/* MAIN world bridge ONLY for opt-in experimental features:\n *  1) 'pcg-exp-unmega': safe unmega save update + local backup + installSaveWriteBlocker before reload\n *  2) 'pcg-exp-unmega-batch': atomic batch unmega save update + single backup + installSaveWriteBlocker + single reload\n *  3) 'pcg-exp-anim-speed': lazy prefers-reduced-motion matchMedia override when toggled ON\n *\n * STRICT INVARIANT: 100% NO-OP at startup when features are OFF.\n * Does NOT patch window.matchMedia, Storage.prototype, or JSON.stringify unless\n * explicitly triggered by user opt-in CustomEvents from companion/qol/qol-experimental.js\n * or companion/qol/qol-underground-dispatch.js.\n */\n(() => {\n  \"use strict\";\n\n  if (window.__PCG_EXP_BRIDGE_INSTALLED__) return;\n  window.__PCG_EXP_BRIDGE_INSTALLED__ = true;\n\n  const SAVE_KEY = \"gachamon-save-v1\";\n  const BACKUP_STORAGE_KEY = \"pkc_unmega_backup_v1\";\n  const MAX_BACKUPS = 3;\n  const REDUCED_MOTION_RE = /prefers-reduced-motion\\s*:\\s*reduce/i;\n\n  const REGULAR_MEGA_GEMS = [\n    [\"venusaurite\",70031,3],[\"charizardite-x\",70061,6],[\"charizardite-y\",70062,6],[\"blastoisinite\",70091,9],\n    [\"beedrillite\",70151,15],[\"pidgeotite\",70181,18],[\"alakazite\",70651,65],[\"slowbronite\",70801,80],\n    [\"gengarite\",70941,94],[\"kangaskhanite\",71151,115],[\"pinsirite\",71271,127],[\"gyaradosite\",71301,130],\n    [\"aerodactylite\",71421,142],[\"ampharosite\",71811,181],[\"steelixite\",72081,208],[\"scizorite\",72121,212],\n    [\"heracronite\",72141,214],[\"houndoominite\",72291,229],[\"tyranitarite\",72481,248],[\"sceptilite\",72541,254],\n    [\"blazikenite\",72571,257],[\"swampertite\",72601,260],[\"gardevoirite\",72821,282],[\"sablenite\",73021,302],\n    [\"mawilite\",73031,303],[\"aggronite\",73061,306],[\"medichamite\",73081,308],[\"manectite\",73101,310],\n    [\"sharpedonite\",73191,319],[\"cameruptite\",73231,323],[\"altarianite\",73341,334],[\"banettite\",73541,354],\n    [\"absolite\",73591,359],[\"glalitite\",73621,362],[\"salamencite\",73731,373],[\"metagrossite\",73761,376],\n    [\"lopunnite\",74281,428],[\"garchompite\",74451,445],[\"lucarionite\",74481,448],[\"abomasite\",74601,460],\n    [\"galladite\",74751,475],[\"audinite\",75311,531]\n  ];\n  const REGULAR_MEGA_BY_ID = Object.fromEntries(\n    REGULAR_MEGA_GEMS.map(([key, megaId, baseId]) => [megaId, { key, megaId, baseId }])\n  );\n\n  // ===========================================================================\n  // 1. Lazy prefers-reduced-motion matchMedia proxy (only installed when enabled)\n  // ===========================================================================\n  let reducedMotionEnabled = false;\n  let matchMediaPatched = false;\n  const reducedProxyEntries = new Map();\n\n  function installMatchMediaProxy() {\n    if (matchMediaPatched || typeof window.matchMedia !== \"function\") return;\n    matchMediaPatched = true;\n    const originalMatchMedia = window.matchMedia.bind(window);\n\n    function computeMatches(nativeMql) {\n      return Boolean(reducedMotionEnabled || (nativeMql && nativeMql.matches));\n    }\n\n    function getOrCreateProxy(query, nativeMql) {\n      const key = String((nativeMql && nativeMql.media) || query);\n      const existing = reducedProxyEntries.get(key);\n      if (existing) return existing.proxy;\n\n      const listenerMap = new Map();\n      const legacyListeners = new Set();\n      let onchangeHandler = null;\n      let lastMatches = computeMatches(nativeMql);\n\n      const dispatchChange = () => {\n        const next = computeMatches(nativeMql);\n        if (next === lastMatches) return;\n        lastMatches = next;\n        const ev = { type: \"change\", matches: next, media: key, target: proxy, currentTarget: proxy };\n        if (typeof onchangeHandler === \"function\") {\n          try { onchangeHandler.call(proxy, ev); } catch {}\n        }\n        for (const [fn, meta] of [...listenerMap.entries()]) {\n          try {\n            if (typeof fn === \"function\") fn.call(proxy, ev);\n            else if (fn && typeof fn.handleEvent === \"function\") fn.handleEvent(ev);\n          } catch {}\n          if (meta && meta.once) listenerMap.delete(fn);\n        }\n        for (const fn of [...legacyListeners]) {\n          try { fn.call(proxy, ev); } catch {}\n        }\n      };\n\n      if (nativeMql && typeof nativeMql.addEventListener === \"function\") {\n        try { nativeMql.addEventListener(\"change\", dispatchChange); } catch {}\n      } else if (nativeMql && typeof nativeMql.addListener === \"function\") {\n        try { nativeMql.addListener(dispatchChange); } catch {}\n      }\n\n      const proxy = {\n        get matches() { return computeMatches(nativeMql); },\n        get media() { return key; },\n        get onchange() { return onchangeHandler; },\n        set onchange(fn) { onchangeHandler = typeof fn === \"function\" ? fn : null; },\n        addEventListener(type, fn, opts) {\n          if (type !== \"change\" || (!fn && typeof fn !== \"object\")) return;\n          if (!listenerMap.has(fn)) listenerMap.set(fn, { once: Boolean(opts && opts.once) });\n        },\n        removeEventListener(type, fn) {\n          if (type === \"change\") listenerMap.delete(fn);\n        },\n        addListener(fn) {\n          if (typeof fn === \"function\") legacyListeners.add(fn);\n        },\n        removeListener(fn) {\n          legacyListeners.delete(fn);\n        },\n        dispatchEvent(ev) {\n          if (ev && ev.type === \"change\") {\n            if (typeof onchangeHandler === \"function\") onchangeHandler.call(proxy, ev);\n            for (const fn of [...listenerMap.keys()]) {\n              if (typeof fn === \"function\") fn.call(proxy, ev);\n              else if (fn && typeof fn.handleEvent === \"function\") fn.handleEvent(ev);\n            }\n            for (const fn of [...legacyListeners]) fn.call(proxy, ev);\n          }\n          return true;\n        }\n      };\n\n      reducedProxyEntries.set(key, { proxy, dispatchChange, getLast: () => lastMatches });\n      return proxy;\n    }\n\n    window.matchMedia = function (query) {\n      const nativeMql = originalMatchMedia(query);\n      if (typeof query === \"string\" && REDUCED_MOTION_RE.test(query)) {\n        return getOrCreateProxy(query, nativeMql);\n      }\n      return nativeMql;\n    };\n  }\n\n  function notifyReducedMotion() {\n    let changed = false;\n    for (const entry of reducedProxyEntries.values()) {\n      const prev = entry.getLast();\n      entry.dispatchChange();\n      if (entry.getLast() !== prev) changed = true;\n    }\n    if (changed) {\n      try {\n        window.dispatchEvent(new Event(\"calm\"));\n        window.dispatchEvent(new Event(\"perf\"));\n      } catch {}\n    }\n  }\n\n  window.addEventListener(\"pcg-exp-anim-speed\", (ev) => {\n    const enabled = Boolean(ev && ev.detail && ev.detail.enabled);\n    if (enabled) {\n      installMatchMediaProxy();\n      reducedMotionEnabled = true;\n      notifyReducedMotion();\n    } else if (matchMediaPatched) {\n      reducedMotionEnabled = false;\n      notifyReducedMotion();\n    }\n  });\n\n  // ===========================================================================\n  // 2. Unmega Save-Write Coordination & installSaveWriteBlocker\n  // ===========================================================================\n  const DEX_PACK_KEYS = new Set([\"caught\", \"firstAt\", \"regs\", \"shiny\", \"n\"]);\n\n  function isSafeInt(v) {\n    return Number.isSafeInteger(v);\n  }\n\n  function isPlainObject(v) {\n    return Boolean(v && typeof v === \"object\" && !Array.isArray(v));\n  }\n\n  function isSaveWireV2Object(v) {\n    return Boolean(isPlainObject(v) && v.fmt === 2 && isPlainObject(v.mz));\n  }\n\n  function uidBase(uid) {\n    return typeof uid === \"string\" && /^[0-9a-z]{8}/.test(uid) ? parseInt(uid.slice(0, 8), 36) : NaN;\n  }\n\n  function makeStringTable(initial) {\n    const list = Array.isArray(initial) ? [...initial] : [];\n    const indexByVal = new Map();\n    list.forEach((val, idx) => {\n      if (!indexByVal.has(val)) indexByVal.set(val, idx);\n    });\n    return {\n      list,\n      at(val) {\n        let idx = indexByVal.get(val);\n        if (idx === undefined) {\n          idx = list.length;\n          list.push(val);\n          indexByVal.set(val, idx);\n        }\n        return idx;\n      }\n    };\n  }\n\n  function trimTrailingNulls(arr) {\n    while (arr.length && arr[arr.length - 1] === null) arr.pop();\n    return arr;\n  }\n\n  function packMon(mon, regTable, whereTable) {\n    if (!isPlainObject(mon)) return mon;\n    const row = [null, null, null, null, null, null, null];\n    const extra = {};\n    let hasExtra = false;\n    const base = uidBase(mon.uid);\n    for (const k of Object.keys(mon)) {\n      const val = mon[k];\n      if (k === \"uid\" && typeof val === \"string\") row[0] = val;\n      else if (k === \"id\" && isSafeInt(val)) row[1] = val;\n      else if (k === \"level\" && isSafeInt(val)) row[2] = val;\n      else if (k === \"xp\" && isSafeInt(val)) row[3] = val;\n      else if (k === \"reg\" && typeof val === \"string\") row[4] = regTable.at(val);\n      else if (k === \"where\" && typeof val === \"string\") row[5] = whereTable.at(val);\n      else if (\n        k === \"caughtAt\" &&\n        isSafeInt(val) &&\n        isSafeInt(base) &&\n        isSafeInt(val - base) &&\n        Math.abs(val - base) < 1e15\n      ) {\n        row[6] = val - base;\n      } else {\n        if (k === \"shiny\" && val === false) continue;\n        if (val !== undefined) {\n          extra[k] = val;\n          hasExtra = true;\n        }\n      }\n    }\n    if (hasExtra) row.push(extra);\n    return trimTrailingNulls(row);\n  }\n\n  function unpackMon(v, regs, wheres) {\n    if (!Array.isArray(v)) return v;\n    const m = { shiny: false };\n    if (v[0] != null) m.uid = v[0];\n    if (v[1] != null) m.id = v[1];\n    if (v[2] != null) m.level = v[2];\n    if (v[3] != null) m.xp = v[3];\n    if (v[4] != null) m.reg = regs[v[4]];\n    if (v[5] != null) m.where = wheres[v[5]];\n    if (isSafeInt(v[6]) && Math.abs(v[6]) < 1e15) {\n      const base = uidBase(v[0]);\n      if (isSafeInt(base)) m.caughtAt = base + v[6];\n    }\n    if (isPlainObject(v[7])) Object.assign(m, v[7]);\n    return m;\n  }\n\n  function packDexEntry(entry, regTable) {\n    if (!isPlainObject(entry)) return entry;\n    for (const k of Object.keys(entry)) {\n      if (!DEX_PACK_KEYS.has(k)) return entry;\n    }\n    if (\n      (entry.caught !== undefined && !isSafeInt(entry.caught)) ||\n      (entry.firstAt !== undefined && !isSafeInt(entry.firstAt)) ||\n      entry.shiny === null ||\n      entry.n === null\n    ) {\n      return entry;\n    }\n    let regMask = null;\n    if (entry.regs !== undefined) {\n      if (!isPlainObject(entry.regs)) return entry;\n      regMask = 0;\n      for (const [rk, rv] of Object.entries(entry.regs)) {\n        if (rv !== 1) return entry;\n        const idx = regTable.at(rk);\n        if (idx > 30) return entry;\n        regMask |= 1 << idx;\n      }\n    }\n    return trimTrailingNulls([\n      entry.caught ?? null,\n      entry.firstAt ?? null,\n      regMask,\n      entry.shiny ?? null,\n      entry.n ?? null\n    ]);\n  }\n\n  function unpackDexEntry(v, regs) {\n    if (!Array.isArray(v)) return v;\n    const entry = {};\n    if (isSafeInt(v[2]) && v[2] >= 0) {\n      entry.regs = {};\n      const limit = Math.min(regs.length, 31);\n      for (let i = 0; i < limit; i++) {\n        if (v[2] & (1 << i)) entry.regs[regs[i]] = 1;\n      }\n    }\n    if (v[0] != null) entry.caught = v[0];\n    if (v[1] != null) entry.firstAt = v[1];\n    if (v.length > 3 && v[3] != null) entry.shiny = v[3];\n    if (v.length > 4 && v[4] != null) entry.n = v[4];\n    return entry;\n  }\n\n  function packSaveWireV2(v, seed) {\n    if (\n      !isPlainObject(v) ||\n      v.fmt !== undefined ||\n      v.mz !== undefined ||\n      !Array.isArray(v.mons) ||\n      v.mons.some(Array.isArray)\n    ) {\n      return v;\n    }\n    const isStringArray = (arr) => Array.isArray(arr) && arr.every((x) => typeof x === \"string\");\n    const out = Object.assign({}, v);\n    const regTable = makeStringTable(isStringArray(seed && seed.r) && seed.r.length <= 31 ? seed.r : []);\n    const whereTable = makeStringTable(isStringArray(seed && seed.w) ? seed.w : []);\n    const mons = v.mons;\n    const z = { m: mons.map((m) => packMon(m, regTable, whereTable)) };\n    delete out.mons;\n\n    if (isPlainObject(v.dex) && Object.values(v.dex).every(isPlainObject)) {\n      out.dex = {};\n      for (const k of Object.keys(v.dex)) {\n        out.dex[k] = packDexEntry(v.dex[k], regTable);\n      }\n      z.dx = 1;\n    }\n\n    if (isPlainObject(v.seen)) {\n      const seenKeys = Object.keys(v.seen);\n      const dexObj = isPlainObject(v.dex) ? v.dex : {};\n      if (\n        seenKeys.every((k) => v.seen[k] === true && /^[1-9]\\d{0,5}$/.test(k)) &&\n        Object.keys(dexObj).every((k) => v.seen[k] === true)\n      ) {\n        z.s = seenKeys.filter((k) => !(k in dexObj)).map(Number);\n        delete out.seen;\n      }\n    }\n\n    if (Array.isArray(v.pcOrder) && v.pcOrder.every((x) => typeof x === \"string\")) {\n      const uidToIdx = new Map();\n      mons.forEach((m, idx) => {\n        if (m && typeof m.uid === \"string\" && !uidToIdx.has(m.uid)) uidToIdx.set(m.uid, idx);\n      });\n      z.o = v.pcOrder.map((uid) => (uidToIdx.has(uid) ? uidToIdx.get(uid) : uid));\n      delete out.pcOrder;\n    }\n\n    z.r = regTable.list;\n    z.w = whereTable.list;\n    out.mz = z;\n    out.fmt = 2;\n    return out;\n  }\n\n  function unpackSaveWireV2(v) {\n    if (!isSaveWireV2Object(v)) return v;\n    const z = v.mz;\n    const out = Object.assign({}, v);\n    const regs = Array.isArray(z.r) ? z.r : [];\n    const wheres = Array.isArray(z.w) ? z.w : [];\n    delete out.mz;\n    delete out.fmt;\n    out.mons = Array.isArray(z.m) ? z.m.map((m) => unpackMon(m, regs, wheres)) : [];\n    if (z.dx === 1 && isPlainObject(v.dex)) {\n      out.dex = {};\n      for (const k of Object.keys(v.dex)) {\n        out.dex[k] = unpackDexEntry(v.dex[k], regs);\n      }\n    }\n    if (Array.isArray(z.s)) {\n      out.seen = {};\n      for (const k of [...Object.keys(isPlainObject(out.dex) ? out.dex : {}), ...z.s]) {\n        out.seen[k] = true;\n      }\n    }\n    if (Array.isArray(z.o)) {\n      out.pcOrder = z.o.map((x) => (isSafeInt(x) ? (out.mons[x] || {}).uid : x));\n    }\n    return out;\n  }\n\n  function isQuotaError(err) {\n    if (!err) return false;\n    const name = String(err.name || \"\");\n    const msg = String(err.message || \"\");\n    return (\n      name === \"QuotaExceededError\" ||\n      name === \"NS_ERROR_DOM_QUOTA_REACHED\" ||\n      err.code === 22 ||\n      err.code === 1014 ||\n      /quota/i.test(name) ||\n      /quota/i.test(msg)\n    );\n  }\n\n  function writeSaveToStorage(saveObj, preferPackedV2) {\n    if (preferPackedV2) {\n      const packed = packSaveWireV2(saveObj);\n      window.localStorage.setItem(SAVE_KEY, JSON.stringify(packed));\n      return { packed: isSaveWireV2Object(packed) };\n    }\n    try {\n      window.localStorage.setItem(SAVE_KEY, JSON.stringify(saveObj));\n      return { packed: false };\n    } catch (err) {\n      if (!isQuotaError(err)) throw err;\n      const packed = packSaveWireV2(saveObj);\n      window.localStorage.setItem(SAVE_KEY, JSON.stringify(packed));\n      return { packed: isSaveWireV2Object(packed) };\n    }\n  }\n\n  function readStonePair(saveState, stoneKey, isShiny) {\n    const bucket = isShiny ? saveState?.mega?.s : saveState?.mega?.g;\n    const pair = bucket && bucket[stoneKey];\n    if (!Array.isArray(pair)) return [0, 0];\n    return [Math.max(0, Math.floor(+pair[0] || 0)), Math.max(0, Math.floor(+pair[1] || 0))];\n  }\n\n  function hasUid(list, uidStr) {\n    return Array.isArray(list) && list.some((m) => m && m.uid != null && String(m.uid) === uidStr);\n  }\n\n  function checkUnmegaWhy(saveState, mon) {\n    if (!saveState || !mon) return \"无法读取宝可梦信息。\";\n    const entry = REGULAR_MEGA_BY_ID[mon.id];\n    if (!entry) return \"该宝可梦不属于可卸下的常规超级进化形态。\";\n    const [, used] = readStonePair(saveState, entry.key, Boolean(mon.shiny));\n    if (used <= 0) return \"该超级进化没有可取回的超级石记录。\";\n    const uidStr = mon.uid != null ? String(mon.uid) : \"\";\n    if (!uidStr) return \"缺少个体 UID，无法定位唯一宝可梦。\";\n    const penMons = Array.isArray(saveState.pension?.mons) ? saveState.pension.mons.map((e) => e?.mon) : [];\n    if (hasUid(penMons, uidStr)) return \"该宝可梦正在培育屋中，无法卸下超级石。\";\n    const ugMons = Array.isArray(saveState.under?.slots)\n      ? saveState.under.slots.flatMap((s) => (Array.isArray(s?.mons) ? s.mons : []))\n      : [];\n    if (hasUid(ugMons, uidStr)) return \"该宝可梦正在地下通道远征中，无法卸下超级石。\";\n    const tradeMons = [\n      saveState.tradeOut?.mon,\n      ...(Array.isArray(saveState.worldOuts) ? saveState.worldOuts.map((e) => e?.mon) : []),\n      saveState.tradeIn?.mon,\n      ...(Array.isArray(saveState.mktOut) ? saveState.mktOut.map((e) => e?.mon) : [])\n    ];\n    if (hasUid(tradeMons, uidStr)) return \"该宝可梦正在交易或寄售中，无法卸下超级石。\";\n    return null;\n  }\n\n  function applyUnmegaInPlace(saveState, uid) {\n    if (!saveState || !Array.isArray(saveState.mons)) {\n      return { ok: false, reason: \"无法解析存档中的宝可梦列表。\" };\n    }\n    const uidStr = String(uid ?? \"\");\n    const mon = saveState.mons.find((c) => c && c.uid != null && String(c.uid) === uidStr);\n    if (!mon) return { ok: false, reason: \"未在当前存档中找到该宝可梦。\" };\n    const why = checkUnmegaWhy(saveState, mon);\n    if (why) return { ok: false, reason: why };\n\n    const entry = REGULAR_MEGA_BY_ID[mon.id];\n    const fromId = mon.id;\n    const hadMega = Boolean(saveState.mega && typeof saveState.mega === \"object\");\n    if (!hadMega) saveState.mega = { g: {}, s: {} };\n    const bucketKey = mon.shiny ? \"s\" : \"g\";\n    const hadBucket = Boolean(saveState.mega[bucketKey] && typeof saveState.mega[bucketKey] === \"object\");\n    const bucket = hadBucket ? saveState.mega[bucketKey] : (saveState.mega[bucketKey] = {});\n    const prevPair = bucket[entry.key];\n    const prevUpdatedAt = saveState.updatedAt;\n    const [ready, used] = readStonePair(saveState, entry.key, Boolean(mon.shiny));\n    mon.id = entry.baseId;\n    bucket[entry.key] = [ready + 1, Math.max(0, used - 1)];\n    saveState.updatedAt = Date.now();\n    const revert = () => {\n      mon.id = fromId;\n      if (prevPair === undefined) delete bucket[entry.key];\n      else bucket[entry.key] = prevPair;\n      if (!hadBucket) delete saveState.mega[bucketKey];\n      if (!hadMega) delete saveState.mega;\n      saveState.updatedAt = prevUpdatedAt;\n    };\n    return { ok: true, saveObj: saveState, uid: uidStr, from: fromId, to: entry.baseId, key: entry.key, revert };\n  }\n\n  function captureLiveSaveObject(meta) {\n    if (!window.JSON || typeof window.JSON.stringify !== \"function\") return null;\n    const orig = window.JSON.stringify;\n    let captured = null;\n    let capturedPacked = null;\n    let capturedPackedJson = \"\";\n    window.JSON.stringify = function (value) {\n      const result = orig.apply(this, arguments);\n      if (\n        !captured &&\n        isPlainObject(value) &&\n        Array.isArray(value.team) &&\n        isPlainObject(value.adv)\n      ) {\n        if (Array.isArray(value.mons)) {\n          captured = value;\n        } else if (!capturedPacked && isSaveWireV2Object(value) && Array.isArray(value.mz.m)) {\n          capturedPacked = value;\n          if (typeof result === \"string\") capturedPackedJson = result;\n        }\n      }\n      return result;\n    };\n    try {\n      window.dispatchEvent(new Event(\"beforeunload\"));\n    } catch {\n    } finally {\n      window.JSON.stringify = orig;\n    }\n    if (captured) {\n      if (meta && typeof meta === \"object\") {\n        meta.wasPackedV2 = false;\n        meta.packedJson = \"\";\n      }\n      return captured;\n    }\n    if (capturedPacked) {\n      if (meta && typeof meta === \"object\") {\n        meta.wasPackedV2 = true;\n        meta.packedJson = capturedPackedJson;\n      }\n      if (capturedPackedJson) {\n        try {\n          return unpackSaveWireV2(JSON.parse(capturedPackedJson));\n        } catch {}\n      }\n      return unpackSaveWireV2(capturedPacked);\n    }\n    return null;\n  }\n\n  function backupBeforeUnmega(rawJson, meta) {\n    if (typeof rawJson !== \"string\" || !rawJson.trim()) {\n      return { ok: false, reason: \"无法读取待备份的原始存档字符串。\" };\n    }\n    let prev = [];\n    try {\n      const parsed = JSON.parse(window.localStorage.getItem(BACKUP_STORAGE_KEY) || \"[]\");\n      if (Array.isArray(parsed)) prev = parsed.filter((e) => e && typeof e.raw === \"string\");\n    } catch {}\n    const entry = {\n      ts: Date.now(),\n      uid: String(meta.uid || \"\"),\n      from: Number(meta.from) || 0,\n      to: Number(meta.to) || 0,\n      key: String(meta.key || \"\"),\n      raw: rawJson\n    };\n    const next = [entry, ...prev].slice(0, MAX_BACKUPS);\n    try {\n      window.localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(next));\n      return { ok: true };\n    } catch {\n      try {\n        window.localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify([entry]));\n        return { ok: true };\n      } catch {\n        return { ok: false, reason: \"localStorage 空间不足，无法写入安全备份。\" };\n      }\n    }\n  }\n\n  let activeSaveBlocker = null;\n  function installSaveWriteBlocker(saveKey) {\n    if (activeSaveBlocker && activeSaveBlocker.saveKey === saveKey) {\n      if (typeof clearTimeout === \"function\") clearTimeout(activeSaveBlocker.timer);\n      activeSaveBlocker.timer = setTimeout(activeSaveBlocker.cleanup, 5000);\n      return;\n    }\n    if (activeSaveBlocker) activeSaveBlocker.cleanup();\n    const previousUnload = window.onbeforeunload;\n    try { window.onbeforeunload = null; } catch {}\n    const seen = new Set();\n    const restore = [];\n    const protos = [window.Storage && window.Storage.prototype, Object.getPrototypeOf(window.localStorage)];\n    for (const proto of protos) {\n      if (!proto || seen.has(proto) || typeof proto.setItem !== \"function\") continue;\n      seen.add(proto);\n      if (proto.setItem.__pkcSaveBlocker) continue;\n      const origSetItem = proto.setItem;\n      const wrapped = function (k, v) {\n        if (this === window.localStorage && String(k) === saveKey) return;\n        return origSetItem.call(this, k, v);\n      };\n      wrapped.__pkcSaveBlocker = true;\n      proto.setItem = wrapped;\n      restore.push(() => { if (proto.setItem === wrapped) proto.setItem = origSetItem; });\n    }\n    // Navigation may be cancelled. Never disable normal saving for the rest of the tab's lifetime.\n    const cleanup = () => {\n      if (activeSaveBlocker && activeSaveBlocker.cleanup === cleanup) {\n        if (typeof clearTimeout === \"function\") clearTimeout(activeSaveBlocker.timer);\n        activeSaveBlocker = null;\n      }\n      for (const undo of restore) undo();\n      try { if (window.onbeforeunload === null) window.onbeforeunload = previousUnload; } catch {}\n    };\n    const timer = setTimeout(cleanup, 5000);\n    activeSaveBlocker = { saveKey, timer, cleanup };\n  }\n\n  window.addEventListener(\"pcg-exp-unmega\", (ev) => {\n    const detail = ev && ev.detail ? ev.detail : {};\n    const requestId = detail.requestId || \"\";\n    const uid = detail.uid;\n    const reply = (payload) => {\n      window.dispatchEvent(new CustomEvent(\"pcg-exp-unmega-result\", { detail: Object.assign({ requestId }, payload) }));\n    };\n\n    try {\n      const captureMeta = { wasPackedV2: false, packedJson: \"\" };\n      const liveSave = captureLiveSaveObject(captureMeta);\n      let rawJson = window.localStorage.getItem(SAVE_KEY) || \"\";\n      if (!rawJson && liveSave) {\n        rawJson = captureMeta.packedJson || JSON.stringify(captureMeta.wasPackedV2 ? packSaveWireV2(liveSave) : liveSave);\n      }\n      if (!rawJson) return reply({ ok: false, reason: \"无法读取本地存档。\" });\n\n      const rawParsed = JSON.parse(rawJson);\n      const wasPackedV2 = isSaveWireV2Object(rawParsed) || captureMeta.wasPackedV2;\n      const parsedClone = unpackSaveWireV2(rawParsed);\n      const dryRun = applyUnmegaInPlace(parsedClone, uid);\n      if (!dryRun.ok) return reply(dryRun);\n\n      const bk = backupBeforeUnmega(rawJson, dryRun);\n      if (!bk.ok) return reply(bk);\n\n      if (liveSave) {\n        const applied = applyUnmegaInPlace(liveSave, uid);\n        if (!applied.ok) return reply(applied);\n        try {\n          writeSaveToStorage(liveSave, wasPackedV2);\n        } catch (writeErr) {\n          try { applied.revert(); } catch {}\n          throw writeErr;\n        }\n      } else {\n        writeSaveToStorage(dryRun.saveObj, wasPackedV2);\n      }\n\n      const shouldReload = detail.reload !== false;\n      if (shouldReload) installSaveWriteBlocker(SAVE_KEY);\n      reply({ ok: true, uid: dryRun.uid, from: dryRun.from, to: dryRun.to, key: dryRun.key, reloading: shouldReload });\n      if (shouldReload) {\n        setTimeout(() => window.location.reload(), 120);\n      }\n    } catch (err) {\n      reply({ ok: false, reason: String((err && err.message) || err) });\n    }\n  });\n\n  // ===========================================================================\n  // 3. Atomic Batch Unmega (strictly NO-OP unless targets.length > 0)\n  // ===========================================================================\n  window.addEventListener(\"pcg-exp-unmega-batch\", (ev) => {\n    const detail = ev && ev.detail ? ev.detail : {};\n    const requestId = detail.requestId || \"\";\n    const resumeKey = typeof detail.resumeKey === \"string\" ? detail.resumeKey : \"\";\n    const rawTargets = Array.isArray(detail.targets) ? detail.targets : [];\n    const reply = (payload) => {\n      window.dispatchEvent(\n        new CustomEvent(\"pcg-exp-unmega-batch-result\", {\n          detail: Object.assign({ requestId, resumeKey }, payload)\n        })\n      );\n    };\n\n    // Strictly NO-OP unless invoked with explicit targets.length > 0\n    if (rawTargets.length === 0) {\n      if (requestId) reply({ ok: false, reason: \"未指定待卸下的超级石目标。\" });\n      return;\n    }\n\n    // Deduplicate targets by uid while preserving order\n    const targets = [];\n    const seenUids = new Set();\n    for (const t of rawTargets) {\n      if (!t || t.uid == null || String(t.uid).trim() === \"\") continue;\n      const uidStr = String(t.uid);\n      if (seenUids.has(uidStr)) continue;\n      seenUids.add(uidStr);\n      targets.push({\n        uid: uidStr,\n        monId: t.monId != null ? Number(t.monId) : null,\n        megaKey: typeof t.megaKey === \"string\" && t.megaKey ? t.megaKey : \"\"\n      });\n    }\n\n    if (targets.length === 0) {\n      if (requestId) reply({ ok: false, reason: \"目标列表中没有有效的个体 UID。\" });\n      return;\n    }\n\n    try {\n      const captureMeta = { wasPackedV2: false, packedJson: \"\" };\n      const liveSave = captureLiveSaveObject(captureMeta);\n      let rawJson = window.localStorage.getItem(SAVE_KEY) || \"\";\n      if (!rawJson && liveSave) {\n        rawJson = captureMeta.packedJson || JSON.stringify(captureMeta.wasPackedV2 ? packSaveWireV2(liveSave) : liveSave);\n      }\n      if (!rawJson) return reply({ ok: false, reason: \"无法读取本地存档。\" });\n\n      const rawParsed = JSON.parse(rawJson);\n      const wasPackedV2 = isSaveWireV2Object(rawParsed) || captureMeta.wasPackedV2;\n      const parsedClone = unpackSaveWireV2(rawParsed);\n      if (!parsedClone || !Array.isArray(parsedClone.mons)) {\n        return reply({ ok: false, reason: \"无法解析存档中的宝可梦列表。\" });\n      }\n\n      // Atomic dry-run across ALL targets before any backup/write\n      const dryResults = [];\n      for (const target of targets) {\n        const mon = parsedClone.mons.find((c) => c && c.uid != null && String(c.uid) === target.uid);\n        if (!mon) {\n          return reply({ ok: false, failedUid: target.uid, reason: `未在当前存档中找到个体 ${target.uid}。` });\n        }\n        if (target.monId != null && Number.isFinite(target.monId) && Number(mon.id) !== target.monId) {\n          return reply({ ok: false, failedUid: target.uid, reason: `个体 ${target.uid} 当前形态已变化，已中止批量卸石。` });\n        }\n        const entry = REGULAR_MEGA_BY_ID[mon.id];\n        if (!entry) {\n          return reply({ ok: false, failedUid: target.uid, reason: `个体 ${target.uid} 不属于可卸下的常规超级进化形态。` });\n        }\n        if (target.megaKey && entry.key !== target.megaKey) {\n          return reply({ ok: false, failedUid: target.uid, reason: `个体 ${target.uid} 携带的超级石与预期不符。` });\n        }\n        const step = applyUnmegaInPlace(parsedClone, target.uid);\n        if (!step.ok) {\n          return reply({ ok: false, failedUid: target.uid, reason: step.reason });\n        }\n        dryResults.push({ uid: step.uid, from: step.from, to: step.to, key: step.key });\n      }\n\n      const bk = backupBeforeUnmega(rawJson, {\n        uid: dryResults.map((r) => r.uid).join(\",\"),\n        from: dryResults[0].from,\n        to: dryResults[0].to,\n        key: dryResults.map((r) => r.key).join(\",\")\n      });\n      if (!bk.ok) return reply(bk);\n\n      if (liveSave) {\n        const appliedSteps = [];\n        try {\n          for (const r of dryResults) {\n            const applied = applyUnmegaInPlace(liveSave, r.uid);\n            if (!applied.ok) {\n              for (let i = appliedSteps.length - 1; i >= 0; i--) {\n                try { appliedSteps[i].revert(); } catch {}\n              }\n              return reply({ ok: false, failedUid: r.uid, reason: applied.reason });\n            }\n            appliedSteps.push(applied);\n          }\n          writeSaveToStorage(liveSave, wasPackedV2);\n        } catch (writeErr) {\n          for (let i = appliedSteps.length - 1; i >= 0; i--) {\n            try { appliedSteps[i].revert(); } catch {}\n          }\n          throw writeErr;\n        }\n      } else {\n        writeSaveToStorage(parsedClone, wasPackedV2);\n      }\n\n      const shouldReload = detail.reload !== false;\n      if (shouldReload) installSaveWriteBlocker(SAVE_KEY);\n      reply({\n        ok: true,\n        count: dryResults.length,\n        results: dryResults,\n        reloading: shouldReload\n      });\n      if (shouldReload) {\n        setTimeout(() => window.location.reload(), 120);\n      }\n    } catch (err) {\n      reply({ ok: false, reason: String((err && err.message) || err) });\n    }\n  });\n})();\n\n} catch (error) { console.error(\"[PCC] src/exp-bridge.js\", error); }\ntry {\n/* Poke'Catch Unified MV3 — MAIN-World Filter Bridge for PC / Event Box Grids\n * Bridges isolated-world companion/qol/qol-pokeblock-filter.js filter state\n * (extended PC/Event filters + Taste King filter) to MAIN-world Array.prototype.filter.\n *\n * STRICT INVARIANTS:\n *  - Zero-overhead fast path when inactive: Array.prototype.filter is NOT patched\n *    at startup until an active filter payload arrives via 'pcg-pbf-filter-sync'.\n *  - When all filters clear (or pageEmbeds / pokeblockFilter turn off), delegate is\n *    immediately nulled so native filter returns straight away.\n *  - Scoped strictly to #screen-team / #pc-grid (.famHit + .tierOf callback) and\n *    open #evt-pick box arrays; Taste King UID set is NEVER applied when .pc-sticky\n *    is mounted inside #screen-pension (Nursery).\n */\n\n(() => {\n  \"use strict\";\n\n  if (window.__PCG_PBF_MAIN_BRIDGE__) return;\n  window.__PCG_PBF_MAIN_BRIDGE__ = true;\n\n  const SYNC_EVENT = \"pcg-pbf-filter-sync\";\n  const READY_EVENT = \"pcg-pbf-bridge-ready\";\n  const SYNC_ATTR = \"data-pcg-pbf-sync\";\n  const PATCH_SYMBOL = Symbol.for(\"pokecatch.pbfMainBridge.arrayFilterPatched\");\n\n  const state = {\n    active: false,\n    pcExtActive: false,\n    pcExtSet: null,\n    pcTkActive: false,\n    pcTkSet: null,\n    evtActive: false,\n    evtSet: null\n  };\n\n  let origFilter = null;\n  let patched = false;\n\n  function toUidSet(arr) {\n    if (!Array.isArray(arr)) return null;\n    const set = new Set();\n    for (let i = 0; i < arr.length; i++) {\n      const v = arr[i];\n      if (v != null) set.add(String(v));\n    }\n    return set;\n  }\n\n  function isEventPickerOpen() {\n    const el = document.getElementById(\"evt-pick\");\n    return Boolean(el && el.classList && el.classList.contains(\"open\"));\n  }\n\n  function isStickyInPension() {\n    const sticky = document.querySelector(\".pc-sticky\");\n    return Boolean(sticky && sticky.closest && sticky.closest(\"#screen-pension\"));\n  }\n\n  function installArrayFilterPatch() {\n    if (patched) return;\n    const proto = Array.prototype;\n    if (typeof proto.filter !== \"function\") return;\n    if (proto.filter[PATCH_SYMBOL]) {\n      patched = true;\n      return;\n    }\n\n    origFilter = proto.filter;\n    const wrapped = function (cb, thisArg) {\n      if (!state.active || !Array.isArray(this) || this.length === 0 || typeof cb !== \"function\") {\n        return origFilter.apply(this, arguments);\n      }\n\n      const first = this[0];\n      if (!first || first.lent || typeof first !== \"object\" || typeof first.uid !== \"string\" || !Number.isInteger(first.id)) {\n        return origFilter.apply(this, arguments);\n      }\n\n      const hasPc = state.pcExtActive || state.pcTkActive;\n      const hasEvt = state.evtActive;\n      if (!hasPc && !hasEvt) {\n        return origFilter.apply(this, arguments);\n      }\n\n      let cbSrc = \"\";\n      try {\n        cbSrc = Function.prototype.toString.call(cb);\n      } catch (err) {\n        return origFilter.apply(this, arguments);\n      }\n\n      if (hasPc && cbSrc.includes(\".famHit(\") && cbSrc.includes(\".tierOf(\")) {\n        const useExt = state.pcExtActive && state.pcExtSet !== null;\n        const useTk = state.pcTkActive && state.pcTkSet !== null && !isStickyInPension();\n        if (!useExt && !useTk) {\n          return origFilter.apply(this, arguments);\n        }\n        const extSet = useExt ? state.pcExtSet : null;\n        const tkSet = useTk ? state.pcTkSet : null;\n        return origFilter.call(this, function (mon, idx, arr) {\n          if (!cb.call(thisArg, mon, idx, arr)) return false;\n          const uid = mon && mon.uid != null ? String(mon.uid) : \"\";\n          if (extSet && !extSet.has(uid)) return false;\n          if (tkSet && !tkSet.has(uid)) return false;\n          return true;\n        });\n      }\n\n      if (hasEvt && state.evtSet !== null && isEventPickerOpen()) {\n        // Native picker excludes selected ids, then runs eligibility and the active filters.\n        const isEvtGrid = /^([\\w$]+)=>![\\w$]+\\.includes\\(\\1\\.uid\\)&&[\\w$]+\\(\\1\\)&&[\\w$]+\\(\\1\\)$/.test(cbSrc);\n        const isEvtCount = /^([\\w$]+)=>[\\w$]+\\(\\1\\)&&\\(![\\w$]+\\|\\|[\\w$]+\\(\\1\\)>0\\)$/.test(cbSrc);\n        if (isEvtGrid || isEvtCount) {\n          const evtSet = state.evtSet;\n          return origFilter.call(this, function (mon, idx, arr) {\n            if (!cb.call(thisArg, mon, idx, arr)) return false;\n            const uid = mon && mon.uid != null ? String(mon.uid) : \"\";\n            return evtSet.has(uid);\n          });\n        }\n      }\n\n      return origFilter.apply(this, arguments);\n    };\n\n    try {\n      Object.defineProperty(wrapped, PATCH_SYMBOL, { value: true, configurable: true });\n    } catch (err) {\n      wrapped[PATCH_SYMBOL] = true;\n    }\n    proto.filter = wrapped;\n    patched = true;\n  }\n\n  function parseSyncPayload(ev) {\n    let raw = ev && ev.detail;\n    if (raw == null || raw === \"\") {\n      try {\n        raw = document.documentElement && document.documentElement.getAttribute(SYNC_ATTR);\n      } catch (err) {\n        raw = null;\n      }\n    }\n    if (typeof raw === \"string\") {\n      try {\n        return JSON.parse(raw);\n      } catch (err) {\n        return null;\n      }\n    }\n    return raw && typeof raw === \"object\" ? raw : null;\n  }\n\n  window.addEventListener(SYNC_EVENT, (ev) => {\n    const d = parseSyncPayload(ev);\n    if (!d) return;\n\n    state.pcExtActive = Boolean(d.pcExtActive);\n    state.pcExtSet = state.pcExtActive ? toUidSet(d.pcExtUids) : null;\n    state.pcTkActive = Boolean(d.pcTkActive);\n    state.pcTkSet = state.pcTkActive ? toUidSet(d.pcTkUids) : null;\n    state.evtActive = Boolean(d.evtActive);\n    state.evtSet = state.evtActive ? toUidSet(d.evtUids) : null;\n\n    const anyActive = Boolean(state.pcExtActive || state.pcTkActive || state.evtActive);\n    if (anyActive && !patched) {\n      installArrayFilterPatch();\n    }\n    state.active = anyActive;\n  });\n\n  try {\n    window.dispatchEvent(new Event(READY_EVENT));\n  } catch (err) {\n    // Ignore\n  }\n})();\n\n} catch (error) { console.error(\"[PCC] companion/qol/qol-pbf-main-bridge.js\", error); }\ntry {\n/* Adapted from PokeCatch Tools v6.16.10 · https://github.com/SeaL773/pokecatch-tools\nMIT License\n\nCopyright (c) 2026 SeaL773\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n*/\n(() => {\n  'use strict';\n  let ns,physics;\n  const freeze=Object.freeze;\n  Object.freeze=new Proxy(freeze,{apply(target,receiver,args){\n    const o=Reflect.apply(target,receiver,args);\n    try{\n      if(!ns&&o&&typeof o==='object'&&'Game' in o&&'STORY' in o&&'Adventure' in o&&'WEATHER' in o){\n        ns=o;\n        if(Object.freeze===hook)Object.freeze=freeze;\n        setTimeout(readFriends,0);\n      }\n    }catch{}\n    return o;\n  }});\n  const hook=Object.freeze;\n  addEventListener('load',()=>{if(Object.freeze===hook)Object.freeze=freeze},{once:true});\n  // Copy only the fields used by the loan simulator, never the live Cloud/user objects.\n  function readFriends(){\n    if(!ns)return;\n    try{\n      const raw=localStorage.getItem('gachamon-save-v1');\n      if(!raw)return;\n      const friends=new Map();\n      const add=(f,m,u)=>{\n        if(!m||!(typeof u==='string'||Number.isInteger(u))||!String(u).trim()||!Number.isInteger(m.id)||m.id<=0||\n           f.lend.length>=3||f.lend.some(x=>String(x.u)===String(u)))return;\n        const mon={u,id:m.id,level:+m.level||1,rank:+m.rank||0,shiny:!!m.shiny};\n        if(m.taste&&typeof m.taste==='object'){\n          const stats=['atk','def','spa','spd','spe'],up=m.taste.up||m.taste;\n          const values=Object.fromEntries(stats.filter(k=>Number.isFinite(up[k])).map(k=>[k,up[k]]));\n          mon.taste=m.taste.up?{up:values}:values;\n          if(stats.includes(m.taste.h))mon.taste.h=m.taste.h;\n        }\n        if(m.sb!=null&&m.sb!==''&&Number.isFinite(+m.sb)&&+m.sb>=0)mon.sb=+m.sb;\n        f.lend.push(mon);\n      };\n      for(const source of [ns.Cloud?.friends,ns.Friends]){\n        const list=[source,source?.accepted,source?.list,source?.friends].find(v=>Array.isArray(v)&&v.length);\n        if(!list)continue;\n        for(const f of list){\n          if(!f||typeof f.uid!=='string'||!f.uid.trim()||\n             !(f.status==='accepted'||(list===source.accepted&&f.status==null)))continue;\n          const row={uid:f.uid,name:String(f.name||''),status:'accepted',pts:+f.pts||0,\n            since:+f.since||0,fpIn:Array.isArray(f.fpIn)?f.fpIn.slice(0,2).map(Number):+f.fpIn||0,lend:[]};\n          if(Array.isArray(f.lend))for(const m of f.lend)add(row,m,m?.u);\n          friends.set(f.uid,row);\n        }\n        if(friends.size)break;\n      }\n      if(!friends.size){\n        for(const m of ns.FriendLend?.offers?.()||[]){\n          const lent=m?.lent,uid=lent?.from;\n          if(typeof uid!=='string'||!uid.trim())continue;\n          const prefix='f:'+uid+':';\n          const u=lent.u??m.u??(typeof m.uid==='string'&&m.uid.startsWith(prefix)?m.uid.slice(prefix.length):m.uid);\n          const row=friends.get(uid)||{uid,name:String(lent.name||''),status:'accepted',pts:+lent.pts||0,lend:[]};\n          add(row,m,u);\n          if(row.lend.length)friends.set(uid,row);\n        }\n      }\n      // An uninitialized namespace is not evidence that an existing list was withdrawn.\n      if(friends.size)window.postMessage({channel:'pcc-friend-lend-v1',kind:'snapshot',live:true,\n        snapshot:{list:[...friends.values()],raw,at:Date.now()}},location.origin);\n    }catch{/* The namespace or save may still be initializing. */}\n  }\n  document.addEventListener('pcc:friends-read',readFriends);\n  // Only selected scalar data crosses worlds. No incoming event can execute game commands.\n  document.addEventListener('pcc:probe',event=>{\n    try{\n      const d=ns?.DayFile?.file;\n      const detail=JSON.stringify({ready:!!ns,lost:!!ns?.TabLock?.lost,build:String(window.BUILD||'').slice(0,32),\n        daily:d?.raids?.seed?{day:d.day,seed:d.raids.seed}:null,server:!!(ns&&!ns.CONFIG?.SOLO&&ns.Cloud?.user),\n        table:event.detail==='push'?physics?.()||null:null});\n      document.dispatchEvent(new CustomEvent('pcc:status',{detail}));\n    }catch{}\n  });\n  // The optional fast path is invoked from the extension worker via chrome.scripting.\n  const travelDescriptor=Object.getOwnPropertyDescriptor(window,'__pccTravel21');\n  if(travelDescriptor?.configurable!==false)Object.defineProperty(window,'__pccTravel21',{configurable:false,value(ch,restart,expected){\n    const adv=ns?.Game?.S?.adv;\n    if(!adv||ns.TabLock?.lost||!Number.isInteger(ch)||ch<0||!(ch<=adv.unlocked)||adv.chapter!==expected||\n       adv.paused||adv.pending||adv.zone||adv.tower||adv.league||adv.event||document.hidden)return false;\n    if(restart?ch!==expected:ch===expected)return false;\n    const node=adv.node,nodes=adv.nodes,battle=adv.battle;\n    const screen=ns.Screens?.adventure;\n    if(ns.App?.current==='adventure'&&screen){\n      const fn=restart?screen.restartChapter:screen.goChapter;\n      if(typeof fn!=='function')return false;\n      fn.call(screen,ch);\n    }else{\n      if(restart||typeof ns.Adventure?.setChapter!=='function')return false;\n      ns.Adventure.setChapter(ch);\n    }\n    const after=ns.Game.S?.adv;\n    return after?.chapter===ch&&(!restart||after.node!==node||after.nodes!==nodes||after.battle!==battle);\n  }});\n  addEventListener('pcc:physics-ready',()=>{\n    if(typeof window.__pccPhysics21==='function')physics=window.__pccPhysics21(()=>ns);\n  },{once:true});\n})();\n\n} catch (error) { console.error(\"[PCC] src/ns-bridge.js\", error); }\ntry {\n/* Adapted from PokeCatch Tools v6.16.10 · https://github.com/SeaL773/pokecatch-tools\nMIT License\n\nCopyright (c) 2026 SeaL773\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n*/\n(() => {\n  'use strict';\n  window.__pccPhysics21=getNS=>{\n    let NS, manualUntil=0;\n    const store={get:(k,d)=>d}, pushHopeless=()=>null, pushOtherInput=()=>{manualUntil=Date.now()+2500};\nlet pushGoals = [...new Set([].concat(store.get('pushGoal', null) ?? []).filter((k) => typeof k === 'string' && k))];\nconst PUSH_MEGA = { gem: 'alakazite', every: 3300 };\nconst PUSH_QTY = [1, 5, 10, 50, 100];\nconst pushCP = () => { const CP = window.CoinPusher; return CP && ['create', 'path', 'rng', 'step'].every((k) => typeof CP[k] === 'function') ? CP : null; };\nconst pushEl = (sel) => document.getElementById('screen-casino')?.querySelector(sel) ?? null;\nfunction pushTable() {\n    try {\n      if (NS.App?.current !== 'casino' || document.getElementById('screen-casino')?.dataset.tab !== 'push' || document.getElementById('cs-root')?.hidden !== false) return null;\n      const tb = NS.Screens?.casino?.pushT?.();\n      return tb && tb.P && Array.isArray(tb.coins) && Array.isArray(tb.air) && Number.isFinite(tb.t) ? tb : null;\n    } catch { return null; }\n  }\nconst pushPeriod = (qty) => (qty >= 100 ? 1.6 : 3.2);\nfunction pushGameQty() { const m = /×\\s*(\\d+)/.exec(pushEl('.cs-uqty')?.textContent || ''); return m ? +m[1] : 10; }\nlet pushClock = null;\nlet pushBase = null;\nlet pushRng = null;\nlet pushRaf = 0, watchUntil = 0;\nfunction pushSync(tb) {\n    if (!tb) {\n      pushClock = null; pushRng = null; pushTap = null; pushOther = null; pushLands = null;\n      try { const s = NS.Game.S.casino?.push?.tb; pushBase = { had: !!s, t: +s?.t || 0, gg: +s?.gg || 0 }; } catch { pushBase = null; }\n      return;\n    }\n    // A table made before this page's script saw the save has an unknown phase and draws. The launcher starts half a\n    // step past the save's time, give or take a step or so, till a landing tells.\n    if (pushClock?.tb !== tb) {\n      const rate = 1 / pushPeriod(pushGameQty());\n      pushClock = pushBase == null ? { tb, lost: true } : { tb, at: pushBase.t + tb.P.DT / 2, acc: 0, rate, rate0: rate };\n    }\n    if (pushRng?.tb !== tb) pushRngStart(tb);\n  }\nconst pushPhase = (c, t) => (((c.acc + (t - c.at) * c.rate) % 1) + 1) % 1;\nconst pushAimAt = (P, u) => { const e = P.R + 2; return e + (P.W - 2 * e) * (u < 0.5 ? u * 2 : 2 - u * 2); };\nfunction pushClick(e) {\n    try {\n      if (e.target?.closest?.('#screen-casino .cs-ulaunch, #screen-casino .cs-uauto')) pushOtherInput();\n      if (!e.target?.closest?.('#screen-casino .cs-uqty')) return;\n      const tb = pushTable();\n      if (!tb || (pushClock?.tb !== tb && !watching())) return;\n      pushSync(tb);\n      const c = pushClock;\n      if (!c || c.lost) return;\n      const next = PUSH_QTY[(PUSH_QTY.indexOf(pushGameQty()) + 1) % PUSH_QTY.length];\n      c.acc += (c.tb.t - c.at) * c.rate; c.at = c.tb.t; c.rate = 1 / pushPeriod(next);\n    } catch {}\n  }\nconst pushDraw = (s, i) => { while (s.buf.length <= i) s.buf.push(s.gen()); return s.buf[i]; };\nfunction pushPath(P, x0, d, gauge, need) {\n    let n = 0;\n    const tb = { P, gauge, need, rand: () => d(n++) };\n    const p = pushCP().path(tb, x0);\n    return { x: p.x, y: p.y, rain: p.rain ? Math.max(0, Math.round(+p.rain.n) || 0) : 0, n, gauge: tb.gauge };\n  }\nconst pushLandAt = (P, x0) => pushPath(P, x0, (i) => pushDraw(pushRng, i), pushRng.gauge, pushRng.need).x;\nconst pushExact = (tb) => !!(pushRng && pushRng.ok && pushRng.tb === tb);\nconst PUSH_HISTORY = 2048;\nconst PUSH_FLIGHT = 760;\nfunction pushAt(s, k) {\n    const tape = s.tape, i = k - tape.start;\n    while (tape.draws.length <= i) tape.draws.push(tape.gen());\n    return tape.draws[i];\n  }\nfunction pushSeek(s, k) {\n    if (k > s.k) pushDraw(s, k - s.k - 1);\n    const used = s.buf.splice(0, k - s.k);\n    s.ahead = Math.max(s.ahead, k); s.k = k;\n    const trim = k - PUSH_HISTORY - s.tape.start;\n    if (trim >= 256) { pushAt(s, k - 1); s.tape.draws.splice(0, trim); s.tape.start += trim; }\n    return used;\n  }\nfunction pushLose(s) {\n    s.ok = false; s.witness = null; s.checks.length = 0;\n    s.recover = !!(s.gen && pushClock?.tb === s.tb && !pushClock.lost);\n  }\nfunction pushGap(s, frame) {\n    pushLose(s); s.log.length = 0; s.pend.length = 0; s.ignoreUntil = frame + PUSH_FLIGHT;\n  }\nfunction pushRngStart(tb) {\n    const seen = new WeakSet(tb.coins);\n    for (const o of tb.air) seen.add(o);\n    const s = pushRng = { tb, ok: false, recover: false, gauge: tb.gauge, need: tb.need, t: tb.t, pend: [], seen,\n      checks: [], log: [], shower: 0, rains: 0, rainGuardUntil: -Infinity, drops: 0, lastDrop: -Infinity, lastSky: tb.t,\n      mc: NS.Game.S.casino?.push?.mc || 0, fixed: false, miss: 0, fits: 0, prev: pushRiders(tb) };\n    const CP = pushCP(), base = pushBase;\n    if (!CP || !base || !Number.isFinite(tb.seed)) return;\n    const next = CP.create(base.had ? { FILL: 0 } : {}, tb.seed).rand(), gen = CP.rng(tb.seed), past = [];\n    for (let k = 0; k < 4096; k++) {\n      const v = gen();\n      if (v !== next) { past.push(v); continue; }\n      past.push(next);\n      Object.assign(s, { tape: { gen, draws: past, start: 0 }, gen: () => pushAt(s, s.ahead++), ahead: k + 1,\n        buf: [next], k, ok: (base.had ? base.gg : 0) === tb.gauge });\n      if (!s.ok) pushLose(s);\n      return;\n    }\n  }\nconst pushRiders = (tb) => ({ t: tb.t, yp: tb.yp, wall: tb.wallUntil, air: tb.air.map((o) => ({ ...o })) });\nfunction pushFollow(tb, stamp) {\n    const s = pushRng, P = tb.P, frame = Number.isFinite(stamp) ? stamp : tb.t * 1000;\n    if (pushClock?.lost && (s.ok || s.recover)) pushLose(s);\n    if (s.frame === undefined && !s.ok) s.ignoreUntil = frame + PUSH_FLIGHT;\n    // An observed drop which was already due on the previous game frame cannot own a new\n    // coordinate now. It may have left the field before we saw it. Check both possible RAF orders.\n    const age = (d, late) => Number.isFinite(stamp) ? (late ? s.frame - d.before : frame - d.at) : (tb.t - d.t) * 1000;\n    const wasDue = (d) => Number.isFinite(stamp) ? s.frame - d.at >= PUSH_FLIGHT && s.olderFrame - d.before >= PUSH_FLIGHT : (s.t - d.t) * 1000 >= PUSH_FLIGHT;\n    while (s.pend.length && wasDue(s.pend[0])) s.pend.shift();\n    if (tb.gauge !== s.gauge) {\n      const d = { t: s.t, at: frame, before: s.frame, k: s.k, gauge: s.gauge, need: s.need,\n        rains: s.rains, id: ++s.drops, u: pushClock && !pushClock.lost ? pushPhase(pushClock, s.t) : NaN };\n      pushSawTap(tb, s.t);\n      s.lastDrop = s.t;\n      const mc = NS.Game.S.casino?.push?.mc || 0;\n      if (tb.gauge < s.gauge || (s.mc && !mc)) s.lastSky = s.t;\n      s.mc = mc;\n      if (!s.gen && tb.gauge !== s.gauge + 1 && !(tb.gauge === 0 && s.gauge + 1 >= (s.need || P.SKY.every))) {\n        pushGap(s, frame);\n      } else if (s.gen) {\n        const r = pushPath(P, P.W / 2, (i) => pushDraw(s, i), s.gauge, s.need);\n        d.draws = pushSeek(s, s.k + r.n);\n        if (r.gauge !== tb.gauge) {\n          // Missed launches: neither their clock phases nor the ownership of their medals are known.\n          pushGap(s, frame);\n        } else {\n          s.pend.push(d); s.log.push(d); if (s.log.length > 80) s.log.shift();\n          if (s.ok) s.shower += r.rain;\n        }\n      } else s.pend.push(d);\n      s.gauge = tb.gauge;\n    }\n    s.need = tb.need;\n    const air = [], field = [];\n    let newRider = false;\n    for (const o of tb.air) if (!s.seen.has(o)) {\n      s.seen.add(o);\n      if (o.k === 'c') air.push(o); else newRider = true;\n    }\n    for (const o of tb.coins) if (!s.seen.has(o)) {\n      s.seen.add(o);\n      if (o.k === 'c') field.push(o);\n    }\n    // A medal pushed off the plate on its first frame is in the coins already. Rain goes straight into the coins\n    // before the step moves riders there; riders keep their identity. The page's frame order can put this watcher on\n    // either side of the game's: when the two possible game times disagree on what is due during a shower, no medal\n    // is credited.\n    let direct = 0, ambiguous = false;\n    if (field.length && s.pend.length) {\n      const due = (late) => {\n        let n = 0;\n        for (const d of s.pend) {\n          if (!(age(d, late) + 1e-6 >= PUSH_FLIGHT)) break;\n          n++;\n        }\n        return Math.min(field.length, Math.max(0, n - air.length));\n      };\n      const a = due(false), b = due(true);\n      // Rain is added first, so the last direct new coin is the (single) due medal.\n      if (a !== b && (!s.ok || s.shower || tb.t <= s.rainGuardUntil)) ambiguous = true;\n      else direct = Math.max(a, b);\n    }\n    if (ambiguous || s.pend.length > 64) {\n      pushGap(s, frame);\n    } else {\n      const n = air.length + direct;\n      for (let i = 0; i < n; i++) {\n        const d = s.pend[0];\n        if (!d || frame <= s.ignoreUntil) break;\n        if (!(age(d, false) + 1e-6 >= PUSH_FLIGHT || age(d, true) + 1e-6 >= PUSH_FLIGHT)) break;\n        s.pend.shift();\n        // Several arrivals in one frame don't identify the source of each observed coordinate.\n        if (n !== 1) { s.witness = null; continue; }\n        const o = air[0] || field[field.length - 1];\n        // Field physics includes the whole pile. Its position is observable, but the riders-only\n        // replay can't verify it. A simultaneous new sky rider also changes the collision order.\n        if (air.length && !newRider && Number.isFinite(d.u)) pushCheck(d, o, tb);\n        else s.witness = null;\n      }\n      const rain = field.length - direct;\n      if (rain && s.gen) {\n        s.rains += rain; s.shower = Math.max(0, s.shower - rain);\n        pushSeek(s, s.k + 2 * rain);\n      }\n    }\n    s.prev = pushRiders(tb); s.t = tb.t; s.olderFrame = s.frame; s.frame = frame;\n    if (s.recover && s.checks.length) pushRecover(s);\n  }\nfunction pushFits(s, obs, k, dv) {\n    const { d, prev, n, x } = obs, P = s.tb.P;\n    const u = ((d.u + dv) % 1 + 1) % 1;\n    const p = pushPath(P, pushAimAt(P, u), s.ok && d.draws ? (i) => d.draws[i] : (i) => pushAt(s, k + i), d.gauge, d.need);\n    if (n && (prev.air.length || s.ok)) {\n      const cp = pushCP(), ride = obs.ride ||= cp.create({ FILL: 0 }, 1);\n      const m = { x: p.x, y: p.y, k: 'c', r: P.R };\n      Object.assign(ride, { P, t: prev.t, yp: prev.yp, wallUntil: prev.wall, air: [...prev.air.map((o) => ({ ...o })), m] });\n      ride.coins.length = 0; ride.out.length = 0;\n      for (let i = 0; i < n; i++) cp.step(ride);\n      if (!ride.air.includes(m)) return null;\n      p.x = m.x;\n    }\n    return Math.abs(p.x - x) < 1e-6 ? p : null;\n  }\nfunction pushFixPhase(s, dv) {\n    pushClock.acc += dv; s.fixed = true;\n    for (const d of s.pend) d.u += dv;\n  }\nconst pushPhases = (s) => s.fixed ? [0] : [-1, 0, 1, 2, 3, 4].map((j) => (0.5 - j) * s.tb.P.DT * pushClock.rate0);\nfunction pushCheck(d, o, tb) {\n    const s = pushRng, n = Math.round((tb.t - s.prev.t) / tb.P.DT);\n    if ((!s.ok && !s.recover) || n < 0 || n > 8 || !Number.isFinite(o.x)) return;\n    const obs = { d, x: o.x, prev: s.prev, n };\n    if (s.recover) {\n      if (s.checks.length >= 12) { s.checks.length = 0; s.witness = null; }\n      s.checks.push(obs);\n      return;\n    }\n    const ok = pushPhases(s).filter((dv) => pushFits(s, obs, d.k, dv));\n    if (!ok.length) { if (++s.miss >= 3) pushLose(s); return; }\n    s.miss = 0;\n    if (ok.length === 1) { pushFixPhase(s, ok[0]); s.fits++; }\n  }\nfunction pushRelock(s, d, k, dv) {\n    const drops = s.log.filter((p) => p.id >= d.id);\n    if (drops[0] !== d || drops.length !== s.drops - d.id + 1 || k < s.tape.start) return false;\n    let rains = d.rains, shower = 0;\n    for (const p of drops) {\n      k += 2 * (p.rains - rains); shower = Math.max(0, shower - (p.rains - rains));\n      p.k = k; p.draws = null; rains = p.rains;\n      const r = pushPath(s.tb.P, s.tb.P.W / 2, (i) => pushAt(s, k + i), p.gauge, p.need);\n      k += r.n; shower += r.rain;\n    }\n    s.buf.length = 0; s.ahead = s.k = k + 2 * (s.rains - rains);\n    s.shower = Math.max(0, shower - (s.rains - rains)); s.rainGuardUntil = s.tb.t + 3.6;\n    s.ok = true; s.recover = false; s.miss = 0; s.fits += 2;\n    s.checks.length = 0; s.witness = null; pushFixPhase(s, dv);\n    pushLands = null;\n    return true;\n  }\nfunction pushRecover(s) {\n    const now = () => globalThis.performance?.now() ?? Date.now(), until = now() + 3;\n    for (let work = 0; s.checks.length && work < 64 && now() <= until; work++) {\n      const o = s.checks[0], d = o.d;\n      if (!o.hits) {\n        const w = s.witness;\n        o.proofs = w?.d.id === d.id - 1 ? w.hits : null;\n        o.rainGap = w ? 2 * (d.rains - w.d.rains) : 0;\n        o.hits = []; o.phases = pushPhases(s); o.j = 0;\n        o.start = Math.max(s.tape.start, d.k - 50); o.end = d.k + 300;\n      }\n      let k, dv;\n      if (o.proofs && o.j < o.proofs.length) {\n        const p = o.proofs[o.j++]; k = p.next + o.rainGap; dv = p.dv;\n      } else if (!o.proofs && o.start + Math.floor(o.j / o.phases.length) <= o.end) {\n        k = o.start + Math.floor(o.j / o.phases.length); dv = o.phases[o.j++ % o.phases.length];\n      } else {\n        if (o.proofs && o.hits.length === 1 && pushRelock(s, d, o.hits[0].k, o.hits[0].dv)) return;\n        if (o.proofs && !o.hits.length) { o.proofs = null; o.j = 0; continue; }\n        s.witness = o.hits.length ? { d, hits: o.hits } : null;\n        s.checks.shift(); continue;\n      }\n      if (k < s.tape.start) continue;\n      const p = pushFits(s, o, k, dv);\n      if (p) o.hits.push({ k, dv, next: k + p.n });\n    }\n  }\nfunction pushWatch(stamp) {\n    pushRaf = 0;\n    const tb = watching() && pushTable();\n    if (!tb) return;\n    try {\n      pushSync(tb);\n      if (pushRng) pushFollow(tb, stamp);\n    } catch {\n      const s = pushRng;\n      if (s) {\n        pushGap(s, Number.isFinite(stamp) ? stamp : s.tb.t * 1000);\n        s.t = s.tb.t; s.gauge = s.tb.gauge; s.need = s.tb.need;\n      }\n    }\n    pushRaf = requestAnimationFrame(pushWatch);\n  }\nfunction watching() { return !document.hidden && Date.now() < watchUntil; }\nconst PUSH_BAND = 23;\nconst PUSH_NUDGE = 18;\nconst PUSH_NUDGE_TURNS = 10;\nfunction pushLanes(P) {\n    const out = [];\n    let at = 0;\n    for (const b of Array.isArray(P.BINS) ? P.BINS : []) { if (b.k !== 'lost') out.push(at + b.w / 2); at += b.w; }\n    return out;\n  }\nlet pushTurn = 0;\nfunction pushSteer(tb, { lanes = pushLanes(tb.P), turn = pushTurn, goals = pushGoals, skip = pushHopeless(tb) } = {}) {\n    const P = tb.P, mid = P.W / 2, fence = pushFenceY(P);\n    if (!lanes.length) return { x: mid, o: null, all: [] };\n    let all = [], rank = 3;\n    for (const it of tb.coins.concat(tb.air)) {\n      if (it.k !== 'it' || !(it.y < fence) || skip?.has(it)) continue;\n      const p = pushPrizeFrom(it.item, it.g), r = goals.includes(pushKey(p)) ? 0 : pushTop(p) ? 1 : 2;\n      if (r < rank) { all = [it]; rank = r; } else if (r === rank) all.push(it);\n    }\n    all.sort((a, b) => b.y - a.y);\n    if (rank === 0) {\n      const seen = new Set();\n      all = all.filter((it) => { const k = pushKey(pushPrizeFrom(it.item, it.g)); if (seen.has(k)) return false; seen.add(k); return true; });\n    }\n    if (!all.length) return { x: mid, o: null, all };\n    const o = all[turn % all.length];\n    const c = lanes.reduce((a, b) => (Math.abs(b - o.x) < Math.abs(a - o.x) ? b : a));\n    const x = Math.abs(o.x - c) <= PUSH_BAND ? o.x : o.x + Math.sign(o.x - c) * (all.length > 1 ? PUSH_NUDGE_TURNS : PUSH_NUDGE);\n    return { x: Math.min(P.W - P.R - 2, Math.max(P.R + 2, x)), o, all };\n  }\nlet pushLands = null;\nlet pushTap = null;\nlet pushOther = null;\nfunction pushSawTap(tb, t) {\n    if (pushTap?.tb === tb && pushTap.t === t) pushTap.observed = true;\n  }\nconst PUSH_EVO = ['kings-rock', 'metal-coat', 'dragon-scale', 'prism-scale', 'deep-sea-tooth', 'deep-sea-scale'];\nconst pushTop = (p) => (p.id === 'gem' ? p.tier >= 2 : p.id === PUSH_MEGA.gem || PUSH_EVO.includes(p.id));\nconst pushKey = (p) => (p.id === 'gem' ? `gem-${p.type}:${p.tier}` : p.id);\nfunction pushPrizeFrom(item, g) {\n    if (item === 'gem') { const [type, t] = String(g || 'normal').split('.'); return { id: 'gem', type, tier: Math.max(0, Math.min(3, Math.floor(+t) || 0)) }; }\n    return { id: item === 'mega' ? g || PUSH_MEGA.gem : String(item) };\n  }\nfunction pushFenceY(P) {\n    const ys = (Array.isArray(P.FENCES) ? P.FENCES : []).filter(([x0, , x1]) => x0 === x1).map(([, y0]) => y0);\n    return ys.length ? Math.min(...ys) : Infinity;\n  }\nfunction pushFate(P, o) {\n    if (!(o.y >= pushFenceY(P)) || !Array.isArray(P.BINS)) return null;\n    let at = 0, bin = P.BINS.length - 1;\n    for (let i = 0; i < P.BINS.length; i++) if (o.x < (at += P.BINS[i].w)) { bin = i; break; }\n    return P.BINS[bin].k === 'lost' ? 'lose' : 'win';\n  }\n    function tick(){\n      NS=getNS();\n      if(!NS)return;\n      // 进推币页之前记录存档基线。普通探测和其他游戏城页签不启动逐帧跟踪。\n      if(!pushTable()&&(pushClock||!pushBase))pushSync(null);\n    }\n    document.addEventListener('click',pushClick,true);\n    document.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.target.closest?.('#screen-casino'))pushOtherInput()},true);\n    // MAIN runs before the isolated userscript shim.\n    const mobile=window.matchMedia?.('(pointer: coarse)')?.matches ||\n      (window.navigator?.maxTouchPoints>0 && window.innerWidth<=820) ||\n      /Android|Mobile|iPhone|iPad|iPod/i.test(window.navigator?.userAgent);\n    let timer,screen,observer;\n    function visibility(){\n      clearTimeout(timer);\n      if(document.hidden)return;\n      try{tick()}catch{}\n      if(mobile && !screen?.isConnected){\n        observer?.disconnect();\n        screen=document.getElementById('screen-casino');\n        if(screen && typeof MutationObserver==='function'){\n          observer=new MutationObserver(visibility);\n          observer.observe(screen,{attributes:true,attributeFilter:['class','hidden','data-tab']});\n        }\n      }\n      const casino=NS?.App?.current==='casino'||(screen?.classList.contains('active')&&!screen.hidden);\n      timer=setTimeout(visibility,!mobile?750:casino?1500:5000);\n    }\n    if(mobile && document.readyState==='loading')document.addEventListener('DOMContentLoaded',visibility,{once:true});\n    if(mobile)document.addEventListener('click',e=>{\n      if(!screen?.isConnected && e.target?.closest?.('#tabs [data-screen=\"casino\"]'))queueMicrotask(visibility);\n    },true);\n    document.addEventListener('visibilitychange',visibility);\n    visibility();\n    return ()=>{\n      try{\n        NS=getNS();\n        const tb=pushTable();if(!tb||document.hidden)return null;\n        // 仅自动投币轮询或显式预览续期，离开推币页下一帧即停。\n        watchUntil=Date.now()+2500;\n        if(!pushRaf)pushRaf=requestAnimationFrame(pushWatch);\n        pushSync(tb);\n        const items=tb.coins.concat(tb.air).filter(x=>x.k==='it').map(x=>({id:x.item,state:pushFate(tb.P,x)}));\n        if(!pushClock||pushClock.lost||!pushExact(tb))return {locked:false,items};\n        const aim=pushAimAt(tb.P,pushPhase(pushClock,tb.t)),landing=pushLandAt(tb.P,aim),goal=pushSteer(tb);\n        const coins=NS.Game.itemCount('coin')-tb.P.COIN;\n        return {locked:true,items,gauge:tb.gauge,landing,target:goal.x,coins,go:!!goal.o&&Date.now()>manualUntil&&\n          pushEl('.cs-uauto')?.getAttribute('aria-pressed')!=='true'&&Math.abs(landing-goal.x)<8};\n      }catch{return null}\n    };\n  };\n  dispatchEvent(new Event('pcc:physics-ready'));\n  delete window.__pccPhysics21;\n})();\n\n} catch (error) { console.error(\"[PCC] companion/qol/pusher-physics.js\", error); }", {"manifest_version":3,"name":"PokeCatch 全能助手 v2.2","short_name":"PokeCatch全能助手","version":"2.2.19","version_name":"2.2.19 · 内核 1.38.4.68","description":"PokeCatch 侧边栏与页内助手，支持优先排程、自动挂机、地下洞窟规划、自动配队、超级石预测、图鉴补齐与离线模拟。刷种仅重随战斗，神兽投球按 bossN 固定序列判定。","minimum_chrome_version":"114","icons":{"16":"companion/icons/icon16.png","32":"companion/icons/icon32.png","48":"companion/icons/icon48.png","128":"companion/icons/icon128.png"},"action":{"default_title":"打开 Poke'Catch 全能侧边栏","default_icon":{"16":"companion/icons/icon16.png","32":"companion/icons/icon32.png","48":"companion/icons/icon48.png","128":"companion/icons/icon128.png"}},"side_panel":{"default_path":"companion/sidepanel.html"},"permissions":["storage","notifications","alarms","sidePanel","tabs","scripting"],"host_permissions":["https://pokecatch-online.app/*","https://*.pokecatch-online.app/*","https://pokecatch-online.netlify.app/*","https://*.pokecatch-online.netlify.app/*","https://pokecatch-online.pages.dev/*","https://*.pokecatch-online.pages.dev/*"],"background":{"service_worker":"background.js"},"content_scripts":[{"matches":["https://pokecatch-online.app/*","https://*.pokecatch-online.app/*","https://pokecatch-online.netlify.app/*","https://*.pokecatch-online.netlify.app/*","https://pokecatch-online.pages.dev/*","https://*.pokecatch-online.pages.dev/*"],"js":["src/friends-bridge.js","src/exp-bridge.js","companion/qol/qol-pbf-main-bridge.js","src/ns-bridge.js","companion/qol/pusher-physics.js"],"world":"MAIN","run_at":"document_start","all_frames":false},{"matches":["https://pokecatch-online.app/*","https://*.pokecatch-online.app/*","https://pokecatch-online.netlify.app/*","https://*.pokecatch-online.netlify.app/*","https://pokecatch-online.pages.dev/*","https://*.pokecatch-online.pages.dev/*"],"js":["companion/qol/qol-core.js","companion/engine/model-data.js","src/data.js","src/core.js","src/pokeblock.js","src/store.js","src/friends.js","src/record.js","src/underground.js","src/nursery.js","src/engine-client.js","src/ui-style.js","src/ui.js","src/views.js","src/page.js","src/world.js","src/pokeblock-view.js","sandbox/trip-time.js","src/floor-review.js","src/sim.js","src/under-plan.js","src/watchdog.js","src/field.js","src/split.js","src/rotation.js","src/snack.js","src/auto-up.js","src/mega.js","src/pilot-steps.js","src/return-screen.js","src/pilot.js","src/pilot-view.js","src/routine.js","src/queues.js","src/up-view.js","src/recovery.js","src/daily59.js","src/mega-dex-addon/overlay-v06292.js","src/mega-dex-addon/planner.js","src/mega-dex-addon/watcher.js","src/mega-dex-addon/addon-state.js","src/mega-dex-addon/addon-exec.js","src/mega-dex-addon/addon-view.js","companion/addon-bridge.js","src/main.js","companion/content-sync.js","companion/auto-lineup.js","companion/qol/qol-save-backup.js","companion/qol/qol-pokeblock-filter.js","companion/qol/qol-badge-polish.js","src/ns-client.js","companion/qol/qol-offline-reroll.js","companion/qol/qol-casino-auto.js","companion/qol/qol-overlays.js","companion/qol/qol-pace-panel.js","companion/qol/qol-experimental.js","companion/qol/qol-underground-dispatch.js","companion/qol/qol-embed-underground.js","companion/qol/qol-embed-nursery.js","companion/qol/qol-embed-adventure.js","companion/qol/qol-embed-trade.js","src/shiny-engine.js","src/shiny-steer.js","src/ug-ledger-odds.js","src/ug-geodes-ahead.js","companion/qol/qol-pusher-pachi.js","companion/qol/qol-dex-queue-btn.js","companion/qol/qol-candy-slider.js","companion/qol/qol-trade-preask.js"],"run_at":"document_idle","all_frames":false}],"sandbox":{"pages":["sandbox/engine.html","companion/viewer/offline-sandbox.html"]},"content_security_policy":{"extension_pages":"script-src 'self'; object-src 'self';","sandbox":"sandbox allow-scripts; default-src 'none'; script-src 'self' 'unsafe-eval'; worker-src blob:"},"web_accessible_resources":[{"resources":["icons/avatar.jpg","sandbox/engine.html","sandbox/engine-core.js","sandbox/engine-world.js","sandbox/engine-tasks.js","sandbox/engine.js","sandbox/trip-time.js","companion/icons/ug/*.png","sandbox/battle-port-adapter.js","sandbox/training-custom-sim.js"],"matches":["https://pokecatch-online.app/*","https://*.pokecatch-online.app/*","https://pokecatch-online.netlify.app/*","https://*.pokecatch-online.netlify.app/*","https://pokecatch-online.pages.dev/*","https://*.pokecatch-online.pages.dev/*"]}],"author":"Chtholly & Unified · SeaL773 (MIT)"}, "d3c22ffa9cfddb1225dce61ba93a28d427e9111297f8c98036ccf4666182f18f", "916e34b7ed6c974d8a0522543866fa9b12e16b5cecd17bc33595d61d29383e05", "2c6a452aab9fc864", function(window, self, globalThis, Object, Array, Function, JSON, Storage, addEventListener, removeEventListener, dispatchEvent) {
try {
/* MAIN world: observe only friend lists already requested by the game. No extra requests. */
(() => {
  'use strict';
  if (window.__PCC_FRIENDS_BRIDGE_INSTALLED__) return;
  window.__PCC_FRIENDS_BRIDGE_INSTALLED__ = true;
  const channel='pcc-friend-lend-v1';
  let snapshot=null, generation=0;
  const emit=()=>window.postMessage({channel,kind:'snapshot',snapshot},location.origin);
  const cleanMon=m=>{
    const out={u:m.u,id:m.id,level:m.level,rank:m.rank,shiny:!!m.shiny,taste:m.taste};
    if(m&&m.sb!=null&&m.sb!==''&&Number.isFinite(Number(m.sb))&&Number(m.sb)>=0)out.sb=Number(m.sb);
    return out;
  };
  const clean=list=>list.filter(f=>f?.status==='accepted'&&typeof f.uid==='string'&&f.uid.trim()).map(f=>({
    uid:f.uid,name:String(f.name||''),status:'accepted',since:f.since,pts:+f.pts||0,fpIn:f.fpIn,
    lend:(Array.isArray(f.lend)?f.lend:[]).filter(m=>m?.u!=null&&String(m.u).trim()&&Number.isInteger(m.id)&&m.id>0).slice(0,3).map(cleanMon)
  }));
  window.addEventListener('message',ev=>{
    // A cache miss must not invalidate a live namespace snapshot. Logout still emits null.
    if(snapshot&&ev.source===window&&ev.origin===location.origin&&ev.data?.channel===channel&&ev.data.kind==='read')
      window.postMessage({channel,kind:'snapshot',snapshot,replay:true},location.origin);
  });
  const original=window.fetch;
  window.fetch=function(...args){
    const result=Reflect.apply(original,this,args);
    let path='';
    try{path=new URL(typeof args[0]==='string'?args[0]:args[0]?.url,location.href).pathname;}catch{}
    if(/\/auth\/v1\/logout$/.test(path)){generation++;snapshot=null;emit();return result;}
    if(!/\/rest\/v1\/rpc\/(?:cloud_load|cloud_save|friends_list|friend_request|friend_respond|friend_remove|friend_gift|friend_gift_open|friends_clear)$/.test(path))return result;
    const ticket=generation;
    result.then(async res=>{
      if(!res.ok)return;
      const data=await res.clone().json();
      if(ticket!==generation)return;
      const list=Array.isArray(data)&&! /cloud_(?:load|save)$/.test(path)?data:Array.isArray(data?.friends)?data.friends:data?.list;
      if(!Array.isArray(list))return;
      // Read after the game's response handler has had an opportunity to load its save.
      setTimeout(()=>{
        if(ticket!==generation)return;
        let raw;
        try{raw=localStorage.getItem('gachamon-save-v1');}catch{return;}
        snapshot={list:clean(list),raw,at:Date.now()};emit();
      },0);
    }).catch(()=>{});
    return result;
  };
  // Invalidate lists on account/session changes without reading or publishing credentials.
  window.addEventListener('storage',ev=>{
    if(ev.key&&/auth-token$/.test(ev.key)){generation++;snapshot=null;emit();}
  });
})();

} catch (error) { console.error("[PCC] src/friends-bridge.js", error); }
try {
/* MAIN world bridge ONLY for opt-in experimental features:
 *  1) 'pcg-exp-unmega': safe unmega save update + local backup + installSaveWriteBlocker before reload
 *  2) 'pcg-exp-unmega-batch': atomic batch unmega save update + single backup + installSaveWriteBlocker + single reload
 *  3) 'pcg-exp-anim-speed': lazy prefers-reduced-motion matchMedia override when toggled ON
 *
 * STRICT INVARIANT: 100% NO-OP at startup when features are OFF.
 * Does NOT patch window.matchMedia, Storage.prototype, or JSON.stringify unless
 * explicitly triggered by user opt-in CustomEvents from companion/qol/qol-experimental.js
 * or companion/qol/qol-underground-dispatch.js.
 */
(() => {
  "use strict";

  if (window.__PCG_EXP_BRIDGE_INSTALLED__) return;
  window.__PCG_EXP_BRIDGE_INSTALLED__ = true;

  const SAVE_KEY = "gachamon-save-v1";
  const BACKUP_STORAGE_KEY = "pkc_unmega_backup_v1";
  const MAX_BACKUPS = 3;
  const REDUCED_MOTION_RE = /prefers-reduced-motion\s*:\s*reduce/i;

  const REGULAR_MEGA_GEMS = [
    ["venusaurite",70031,3],["charizardite-x",70061,6],["charizardite-y",70062,6],["blastoisinite",70091,9],
    ["beedrillite",70151,15],["pidgeotite",70181,18],["alakazite",70651,65],["slowbronite",70801,80],
    ["gengarite",70941,94],["kangaskhanite",71151,115],["pinsirite",71271,127],["gyaradosite",71301,130],
    ["aerodactylite",71421,142],["ampharosite",71811,181],["steelixite",72081,208],["scizorite",72121,212],
    ["heracronite",72141,214],["houndoominite",72291,229],["tyranitarite",72481,248],["sceptilite",72541,254],
    ["blazikenite",72571,257],["swampertite",72601,260],["gardevoirite",72821,282],["sablenite",73021,302],
    ["mawilite",73031,303],["aggronite",73061,306],["medichamite",73081,308],["manectite",73101,310],
    ["sharpedonite",73191,319],["cameruptite",73231,323],["altarianite",73341,334],["banettite",73541,354],
    ["absolite",73591,359],["glalitite",73621,362],["salamencite",73731,373],["metagrossite",73761,376],
    ["lopunnite",74281,428],["garchompite",74451,445],["lucarionite",74481,448],["abomasite",74601,460],
    ["galladite",74751,475],["audinite",75311,531]
  ];
  const REGULAR_MEGA_BY_ID = Object.fromEntries(
    REGULAR_MEGA_GEMS.map(([key, megaId, baseId]) => [megaId, { key, megaId, baseId }])
  );

  // ===========================================================================
  // 1. Lazy prefers-reduced-motion matchMedia proxy (only installed when enabled)
  // ===========================================================================
  let reducedMotionEnabled = false;
  let matchMediaPatched = false;
  const reducedProxyEntries = new Map();

  function installMatchMediaProxy() {
    if (matchMediaPatched || typeof window.matchMedia !== "function") return;
    matchMediaPatched = true;
    const originalMatchMedia = window.matchMedia.bind(window);

    function computeMatches(nativeMql) {
      return Boolean(reducedMotionEnabled || (nativeMql && nativeMql.matches));
    }

    function getOrCreateProxy(query, nativeMql) {
      const key = String((nativeMql && nativeMql.media) || query);
      const existing = reducedProxyEntries.get(key);
      if (existing) return existing.proxy;

      const listenerMap = new Map();
      const legacyListeners = new Set();
      let onchangeHandler = null;
      let lastMatches = computeMatches(nativeMql);

      const dispatchChange = () => {
        const next = computeMatches(nativeMql);
        if (next === lastMatches) return;
        lastMatches = next;
        const ev = { type: "change", matches: next, media: key, target: proxy, currentTarget: proxy };
        if (typeof onchangeHandler === "function") {
          try { onchangeHandler.call(proxy, ev); } catch {}
        }
        for (const [fn, meta] of [...listenerMap.entries()]) {
          try {
            if (typeof fn === "function") fn.call(proxy, ev);
            else if (fn && typeof fn.handleEvent === "function") fn.handleEvent(ev);
          } catch {}
          if (meta && meta.once) listenerMap.delete(fn);
        }
        for (const fn of [...legacyListeners]) {
          try { fn.call(proxy, ev); } catch {}
        }
      };

      if (nativeMql && typeof nativeMql.addEventListener === "function") {
        try { nativeMql.addEventListener("change", dispatchChange); } catch {}
      } else if (nativeMql && typeof nativeMql.addListener === "function") {
        try { nativeMql.addListener(dispatchChange); } catch {}
      }

      const proxy = {
        get matches() { return computeMatches(nativeMql); },
        get media() { return key; },
        get onchange() { return onchangeHandler; },
        set onchange(fn) { onchangeHandler = typeof fn === "function" ? fn : null; },
        addEventListener(type, fn, opts) {
          if (type !== "change" || (!fn && typeof fn !== "object")) return;
          if (!listenerMap.has(fn)) listenerMap.set(fn, { once: Boolean(opts && opts.once) });
        },
        removeEventListener(type, fn) {
          if (type === "change") listenerMap.delete(fn);
        },
        addListener(fn) {
          if (typeof fn === "function") legacyListeners.add(fn);
        },
        removeListener(fn) {
          legacyListeners.delete(fn);
        },
        dispatchEvent(ev) {
          if (ev && ev.type === "change") {
            if (typeof onchangeHandler === "function") onchangeHandler.call(proxy, ev);
            for (const fn of [...listenerMap.keys()]) {
              if (typeof fn === "function") fn.call(proxy, ev);
              else if (fn && typeof fn.handleEvent === "function") fn.handleEvent(ev);
            }
            for (const fn of [...legacyListeners]) fn.call(proxy, ev);
          }
          return true;
        }
      };

      reducedProxyEntries.set(key, { proxy, dispatchChange, getLast: () => lastMatches });
      return proxy;
    }

    window.matchMedia = function (query) {
      const nativeMql = originalMatchMedia(query);
      if (typeof query === "string" && REDUCED_MOTION_RE.test(query)) {
        return getOrCreateProxy(query, nativeMql);
      }
      return nativeMql;
    };
  }

  function notifyReducedMotion() {
    let changed = false;
    for (const entry of reducedProxyEntries.values()) {
      const prev = entry.getLast();
      entry.dispatchChange();
      if (entry.getLast() !== prev) changed = true;
    }
    if (changed) {
      try {
        window.dispatchEvent(new Event("calm"));
        window.dispatchEvent(new Event("perf"));
      } catch {}
    }
  }

  window.addEventListener("pcg-exp-anim-speed", (ev) => {
    const enabled = Boolean(ev && ev.detail && ev.detail.enabled);
    if (enabled) {
      installMatchMediaProxy();
      reducedMotionEnabled = true;
      notifyReducedMotion();
    } else if (matchMediaPatched) {
      reducedMotionEnabled = false;
      notifyReducedMotion();
    }
  });

  // ===========================================================================
  // 2. Unmega Save-Write Coordination & installSaveWriteBlocker
  // ===========================================================================
  const DEX_PACK_KEYS = new Set(["caught", "firstAt", "regs", "shiny", "n"]);

  function isSafeInt(v) {
    return Number.isSafeInteger(v);
  }

  function isPlainObject(v) {
    return Boolean(v && typeof v === "object" && !Array.isArray(v));
  }

  function isSaveWireV2Object(v) {
    return Boolean(isPlainObject(v) && v.fmt === 2 && isPlainObject(v.mz));
  }

  function uidBase(uid) {
    return typeof uid === "string" && /^[0-9a-z]{8}/.test(uid) ? parseInt(uid.slice(0, 8), 36) : NaN;
  }

  function makeStringTable(initial) {
    const list = Array.isArray(initial) ? [...initial] : [];
    const indexByVal = new Map();
    list.forEach((val, idx) => {
      if (!indexByVal.has(val)) indexByVal.set(val, idx);
    });
    return {
      list,
      at(val) {
        let idx = indexByVal.get(val);
        if (idx === undefined) {
          idx = list.length;
          list.push(val);
          indexByVal.set(val, idx);
        }
        return idx;
      }
    };
  }

  function trimTrailingNulls(arr) {
    while (arr.length && arr[arr.length - 1] === null) arr.pop();
    return arr;
  }

  function packMon(mon, regTable, whereTable) {
    if (!isPlainObject(mon)) return mon;
    const row = [null, null, null, null, null, null, null];
    const extra = {};
    let hasExtra = false;
    const base = uidBase(mon.uid);
    for (const k of Object.keys(mon)) {
      const val = mon[k];
      if (k === "uid" && typeof val === "string") row[0] = val;
      else if (k === "id" && isSafeInt(val)) row[1] = val;
      else if (k === "level" && isSafeInt(val)) row[2] = val;
      else if (k === "xp" && isSafeInt(val)) row[3] = val;
      else if (k === "reg" && typeof val === "string") row[4] = regTable.at(val);
      else if (k === "where" && typeof val === "string") row[5] = whereTable.at(val);
      else if (
        k === "caughtAt" &&
        isSafeInt(val) &&
        isSafeInt(base) &&
        isSafeInt(val - base) &&
        Math.abs(val - base) < 1e15
      ) {
        row[6] = val - base;
      } else {
        if (k === "shiny" && val === false) continue;
        if (val !== undefined) {
          extra[k] = val;
          hasExtra = true;
        }
      }
    }
    if (hasExtra) row.push(extra);
    return trimTrailingNulls(row);
  }

  function unpackMon(v, regs, wheres) {
    if (!Array.isArray(v)) return v;
    const m = { shiny: false };
    if (v[0] != null) m.uid = v[0];
    if (v[1] != null) m.id = v[1];
    if (v[2] != null) m.level = v[2];
    if (v[3] != null) m.xp = v[3];
    if (v[4] != null) m.reg = regs[v[4]];
    if (v[5] != null) m.where = wheres[v[5]];
    if (isSafeInt(v[6]) && Math.abs(v[6]) < 1e15) {
      const base = uidBase(v[0]);
      if (isSafeInt(base)) m.caughtAt = base + v[6];
    }
    if (isPlainObject(v[7])) Object.assign(m, v[7]);
    return m;
  }

  function packDexEntry(entry, regTable) {
    if (!isPlainObject(entry)) return entry;
    for (const k of Object.keys(entry)) {
      if (!DEX_PACK_KEYS.has(k)) return entry;
    }
    if (
      (entry.caught !== undefined && !isSafeInt(entry.caught)) ||
      (entry.firstAt !== undefined && !isSafeInt(entry.firstAt)) ||
      entry.shiny === null ||
      entry.n === null
    ) {
      return entry;
    }
    let regMask = null;
    if (entry.regs !== undefined) {
      if (!isPlainObject(entry.regs)) return entry;
      regMask = 0;
      for (const [rk, rv] of Object.entries(entry.regs)) {
        if (rv !== 1) return entry;
        const idx = regTable.at(rk);
        if (idx > 30) return entry;
        regMask |= 1 << idx;
      }
    }
    return trimTrailingNulls([
      entry.caught ?? null,
      entry.firstAt ?? null,
      regMask,
      entry.shiny ?? null,
      entry.n ?? null
    ]);
  }

  function unpackDexEntry(v, regs) {
    if (!Array.isArray(v)) return v;
    const entry = {};
    if (isSafeInt(v[2]) && v[2] >= 0) {
      entry.regs = {};
      const limit = Math.min(regs.length, 31);
      for (let i = 0; i < limit; i++) {
        if (v[2] & (1 << i)) entry.regs[regs[i]] = 1;
      }
    }
    if (v[0] != null) entry.caught = v[0];
    if (v[1] != null) entry.firstAt = v[1];
    if (v.length > 3 && v[3] != null) entry.shiny = v[3];
    if (v.length > 4 && v[4] != null) entry.n = v[4];
    return entry;
  }

  function packSaveWireV2(v, seed) {
    if (
      !isPlainObject(v) ||
      v.fmt !== undefined ||
      v.mz !== undefined ||
      !Array.isArray(v.mons) ||
      v.mons.some(Array.isArray)
    ) {
      return v;
    }
    const isStringArray = (arr) => Array.isArray(arr) && arr.every((x) => typeof x === "string");
    const out = Object.assign({}, v);
    const regTable = makeStringTable(isStringArray(seed && seed.r) && seed.r.length <= 31 ? seed.r : []);
    const whereTable = makeStringTable(isStringArray(seed && seed.w) ? seed.w : []);
    const mons = v.mons;
    const z = { m: mons.map((m) => packMon(m, regTable, whereTable)) };
    delete out.mons;

    if (isPlainObject(v.dex) && Object.values(v.dex).every(isPlainObject)) {
      out.dex = {};
      for (const k of Object.keys(v.dex)) {
        out.dex[k] = packDexEntry(v.dex[k], regTable);
      }
      z.dx = 1;
    }

    if (isPlainObject(v.seen)) {
      const seenKeys = Object.keys(v.seen);
      const dexObj = isPlainObject(v.dex) ? v.dex : {};
      if (
        seenKeys.every((k) => v.seen[k] === true && /^[1-9]\d{0,5}$/.test(k)) &&
        Object.keys(dexObj).every((k) => v.seen[k] === true)
      ) {
        z.s = seenKeys.filter((k) => !(k in dexObj)).map(Number);
        delete out.seen;
      }
    }

    if (Array.isArray(v.pcOrder) && v.pcOrder.every((x) => typeof x === "string")) {
      const uidToIdx = new Map();
      mons.forEach((m, idx) => {
        if (m && typeof m.uid === "string" && !uidToIdx.has(m.uid)) uidToIdx.set(m.uid, idx);
      });
      z.o = v.pcOrder.map((uid) => (uidToIdx.has(uid) ? uidToIdx.get(uid) : uid));
      delete out.pcOrder;
    }

    z.r = regTable.list;
    z.w = whereTable.list;
    out.mz = z;
    out.fmt = 2;
    return out;
  }

  function unpackSaveWireV2(v) {
    if (!isSaveWireV2Object(v)) return v;
    const z = v.mz;
    const out = Object.assign({}, v);
    const regs = Array.isArray(z.r) ? z.r : [];
    const wheres = Array.isArray(z.w) ? z.w : [];
    delete out.mz;
    delete out.fmt;
    out.mons = Array.isArray(z.m) ? z.m.map((m) => unpackMon(m, regs, wheres)) : [];
    if (z.dx === 1 && isPlainObject(v.dex)) {
      out.dex = {};
      for (const k of Object.keys(v.dex)) {
        out.dex[k] = unpackDexEntry(v.dex[k], regs);
      }
    }
    if (Array.isArray(z.s)) {
      out.seen = {};
      for (const k of [...Object.keys(isPlainObject(out.dex) ? out.dex : {}), ...z.s]) {
        out.seen[k] = true;
      }
    }
    if (Array.isArray(z.o)) {
      out.pcOrder = z.o.map((x) => (isSafeInt(x) ? (out.mons[x] || {}).uid : x));
    }
    return out;
  }

  function isQuotaError(err) {
    if (!err) return false;
    const name = String(err.name || "");
    const msg = String(err.message || "");
    return (
      name === "QuotaExceededError" ||
      name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      err.code === 22 ||
      err.code === 1014 ||
      /quota/i.test(name) ||
      /quota/i.test(msg)
    );
  }

  function writeSaveToStorage(saveObj, preferPackedV2) {
    if (preferPackedV2) {
      const packed = packSaveWireV2(saveObj);
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(packed));
      return { packed: isSaveWireV2Object(packed) };
    }
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(saveObj));
      return { packed: false };
    } catch (err) {
      if (!isQuotaError(err)) throw err;
      const packed = packSaveWireV2(saveObj);
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(packed));
      return { packed: isSaveWireV2Object(packed) };
    }
  }

  function readStonePair(saveState, stoneKey, isShiny) {
    const bucket = isShiny ? saveState?.mega?.s : saveState?.mega?.g;
    const pair = bucket && bucket[stoneKey];
    if (!Array.isArray(pair)) return [0, 0];
    return [Math.max(0, Math.floor(+pair[0] || 0)), Math.max(0, Math.floor(+pair[1] || 0))];
  }

  function hasUid(list, uidStr) {
    return Array.isArray(list) && list.some((m) => m && m.uid != null && String(m.uid) === uidStr);
  }

  function checkUnmegaWhy(saveState, mon) {
    if (!saveState || !mon) return "无法读取宝可梦信息。";
    const entry = REGULAR_MEGA_BY_ID[mon.id];
    if (!entry) return "该宝可梦不属于可卸下的常规超级进化形态。";
    const [, used] = readStonePair(saveState, entry.key, Boolean(mon.shiny));
    if (used <= 0) return "该超级进化没有可取回的超级石记录。";
    const uidStr = mon.uid != null ? String(mon.uid) : "";
    if (!uidStr) return "缺少个体 UID，无法定位唯一宝可梦。";
    const penMons = Array.isArray(saveState.pension?.mons) ? saveState.pension.mons.map((e) => e?.mon) : [];
    if (hasUid(penMons, uidStr)) return "该宝可梦正在培育屋中，无法卸下超级石。";
    const ugMons = Array.isArray(saveState.under?.slots)
      ? saveState.under.slots.flatMap((s) => (Array.isArray(s?.mons) ? s.mons : []))
      : [];
    if (hasUid(ugMons, uidStr)) return "该宝可梦正在地下通道远征中，无法卸下超级石。";
    const tradeMons = [
      saveState.tradeOut?.mon,
      ...(Array.isArray(saveState.worldOuts) ? saveState.worldOuts.map((e) => e?.mon) : []),
      saveState.tradeIn?.mon,
      ...(Array.isArray(saveState.mktOut) ? saveState.mktOut.map((e) => e?.mon) : [])
    ];
    if (hasUid(tradeMons, uidStr)) return "该宝可梦正在交易或寄售中，无法卸下超级石。";
    return null;
  }

  function applyUnmegaInPlace(saveState, uid) {
    if (!saveState || !Array.isArray(saveState.mons)) {
      return { ok: false, reason: "无法解析存档中的宝可梦列表。" };
    }
    const uidStr = String(uid ?? "");
    const mon = saveState.mons.find((c) => c && c.uid != null && String(c.uid) === uidStr);
    if (!mon) return { ok: false, reason: "未在当前存档中找到该宝可梦。" };
    const why = checkUnmegaWhy(saveState, mon);
    if (why) return { ok: false, reason: why };

    const entry = REGULAR_MEGA_BY_ID[mon.id];
    const fromId = mon.id;
    const hadMega = Boolean(saveState.mega && typeof saveState.mega === "object");
    if (!hadMega) saveState.mega = { g: {}, s: {} };
    const bucketKey = mon.shiny ? "s" : "g";
    const hadBucket = Boolean(saveState.mega[bucketKey] && typeof saveState.mega[bucketKey] === "object");
    const bucket = hadBucket ? saveState.mega[bucketKey] : (saveState.mega[bucketKey] = {});
    const prevPair = bucket[entry.key];
    const prevUpdatedAt = saveState.updatedAt;
    const [ready, used] = readStonePair(saveState, entry.key, Boolean(mon.shiny));
    mon.id = entry.baseId;
    bucket[entry.key] = [ready + 1, Math.max(0, used - 1)];
    saveState.updatedAt = Date.now();
    const revert = () => {
      mon.id = fromId;
      if (prevPair === undefined) delete bucket[entry.key];
      else bucket[entry.key] = prevPair;
      if (!hadBucket) delete saveState.mega[bucketKey];
      if (!hadMega) delete saveState.mega;
      saveState.updatedAt = prevUpdatedAt;
    };
    return { ok: true, saveObj: saveState, uid: uidStr, from: fromId, to: entry.baseId, key: entry.key, revert };
  }

  function captureLiveSaveObject(meta) {
    if (!window.JSON || typeof window.JSON.stringify !== "function") return null;
    const orig = window.JSON.stringify;
    let captured = null;
    let capturedPacked = null;
    let capturedPackedJson = "";
    window.JSON.stringify = function (value) {
      const result = orig.apply(this, arguments);
      if (
        !captured &&
        isPlainObject(value) &&
        Array.isArray(value.team) &&
        isPlainObject(value.adv)
      ) {
        if (Array.isArray(value.mons)) {
          captured = value;
        } else if (!capturedPacked && isSaveWireV2Object(value) && Array.isArray(value.mz.m)) {
          capturedPacked = value;
          if (typeof result === "string") capturedPackedJson = result;
        }
      }
      return result;
    };
    try {
      window.dispatchEvent(new Event("beforeunload"));
    } catch {
    } finally {
      window.JSON.stringify = orig;
    }
    if (captured) {
      if (meta && typeof meta === "object") {
        meta.wasPackedV2 = false;
        meta.packedJson = "";
      }
      return captured;
    }
    if (capturedPacked) {
      if (meta && typeof meta === "object") {
        meta.wasPackedV2 = true;
        meta.packedJson = capturedPackedJson;
      }
      if (capturedPackedJson) {
        try {
          return unpackSaveWireV2(JSON.parse(capturedPackedJson));
        } catch {}
      }
      return unpackSaveWireV2(capturedPacked);
    }
    return null;
  }

  function backupBeforeUnmega(rawJson, meta) {
    if (typeof rawJson !== "string" || !rawJson.trim()) {
      return { ok: false, reason: "无法读取待备份的原始存档字符串。" };
    }
    let prev = [];
    try {
      const parsed = JSON.parse(window.localStorage.getItem(BACKUP_STORAGE_KEY) || "[]");
      if (Array.isArray(parsed)) prev = parsed.filter((e) => e && typeof e.raw === "string");
    } catch {}
    const entry = {
      ts: Date.now(),
      uid: String(meta.uid || ""),
      from: Number(meta.from) || 0,
      to: Number(meta.to) || 0,
      key: String(meta.key || ""),
      raw: rawJson
    };
    const next = [entry, ...prev].slice(0, MAX_BACKUPS);
    try {
      window.localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(next));
      return { ok: true };
    } catch {
      try {
        window.localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify([entry]));
        return { ok: true };
      } catch {
        return { ok: false, reason: "localStorage 空间不足，无法写入安全备份。" };
      }
    }
  }

  let activeSaveBlocker = null;
  function installSaveWriteBlocker(saveKey) {
    if (activeSaveBlocker && activeSaveBlocker.saveKey === saveKey) {
      if (typeof clearTimeout === "function") clearTimeout(activeSaveBlocker.timer);
      activeSaveBlocker.timer = setTimeout(activeSaveBlocker.cleanup, 5000);
      return;
    }
    if (activeSaveBlocker) activeSaveBlocker.cleanup();
    const previousUnload = window.onbeforeunload;
    try { window.onbeforeunload = null; } catch {}
    const seen = new Set();
    const restore = [];
    const protos = [window.Storage && window.Storage.prototype, Object.getPrototypeOf(window.localStorage)];
    for (const proto of protos) {
      if (!proto || seen.has(proto) || typeof proto.setItem !== "function") continue;
      seen.add(proto);
      if (proto.setItem.__pkcSaveBlocker) continue;
      const origSetItem = proto.setItem;
      const wrapped = function (k, v) {
        if (this === window.localStorage && String(k) === saveKey) return;
        return origSetItem.call(this, k, v);
      };
      wrapped.__pkcSaveBlocker = true;
      proto.setItem = wrapped;
      restore.push(() => { if (proto.setItem === wrapped) proto.setItem = origSetItem; });
    }
    // Navigation may be cancelled. Never disable normal saving for the rest of the tab's lifetime.
    const cleanup = () => {
      if (activeSaveBlocker && activeSaveBlocker.cleanup === cleanup) {
        if (typeof clearTimeout === "function") clearTimeout(activeSaveBlocker.timer);
        activeSaveBlocker = null;
      }
      for (const undo of restore) undo();
      try { if (window.onbeforeunload === null) window.onbeforeunload = previousUnload; } catch {}
    };
    const timer = setTimeout(cleanup, 5000);
    activeSaveBlocker = { saveKey, timer, cleanup };
  }

  window.addEventListener("pcg-exp-unmega", (ev) => {
    const detail = ev && ev.detail ? ev.detail : {};
    const requestId = detail.requestId || "";
    const uid = detail.uid;
    const reply = (payload) => {
      window.dispatchEvent(new CustomEvent("pcg-exp-unmega-result", { detail: Object.assign({ requestId }, payload) }));
    };

    try {
      const captureMeta = { wasPackedV2: false, packedJson: "" };
      const liveSave = captureLiveSaveObject(captureMeta);
      let rawJson = window.localStorage.getItem(SAVE_KEY) || "";
      if (!rawJson && liveSave) {
        rawJson = captureMeta.packedJson || JSON.stringify(captureMeta.wasPackedV2 ? packSaveWireV2(liveSave) : liveSave);
      }
      if (!rawJson) return reply({ ok: false, reason: "无法读取本地存档。" });

      const rawParsed = JSON.parse(rawJson);
      const wasPackedV2 = isSaveWireV2Object(rawParsed) || captureMeta.wasPackedV2;
      const parsedClone = unpackSaveWireV2(rawParsed);
      const dryRun = applyUnmegaInPlace(parsedClone, uid);
      if (!dryRun.ok) return reply(dryRun);

      const bk = backupBeforeUnmega(rawJson, dryRun);
      if (!bk.ok) return reply(bk);

      if (liveSave) {
        const applied = applyUnmegaInPlace(liveSave, uid);
        if (!applied.ok) return reply(applied);
        try {
          writeSaveToStorage(liveSave, wasPackedV2);
        } catch (writeErr) {
          try { applied.revert(); } catch {}
          throw writeErr;
        }
      } else {
        writeSaveToStorage(dryRun.saveObj, wasPackedV2);
      }

      const shouldReload = detail.reload !== false;
      if (shouldReload) installSaveWriteBlocker(SAVE_KEY);
      reply({ ok: true, uid: dryRun.uid, from: dryRun.from, to: dryRun.to, key: dryRun.key, reloading: shouldReload });
      if (shouldReload) {
        setTimeout(() => window.location.reload(), 120);
      }
    } catch (err) {
      reply({ ok: false, reason: String((err && err.message) || err) });
    }
  });

  // ===========================================================================
  // 3. Atomic Batch Unmega (strictly NO-OP unless targets.length > 0)
  // ===========================================================================
  window.addEventListener("pcg-exp-unmega-batch", (ev) => {
    const detail = ev && ev.detail ? ev.detail : {};
    const requestId = detail.requestId || "";
    const resumeKey = typeof detail.resumeKey === "string" ? detail.resumeKey : "";
    const rawTargets = Array.isArray(detail.targets) ? detail.targets : [];
    const reply = (payload) => {
      window.dispatchEvent(
        new CustomEvent("pcg-exp-unmega-batch-result", {
          detail: Object.assign({ requestId, resumeKey }, payload)
        })
      );
    };

    // Strictly NO-OP unless invoked with explicit targets.length > 0
    if (rawTargets.length === 0) {
      if (requestId) reply({ ok: false, reason: "未指定待卸下的超级石目标。" });
      return;
    }

    // Deduplicate targets by uid while preserving order
    const targets = [];
    const seenUids = new Set();
    for (const t of rawTargets) {
      if (!t || t.uid == null || String(t.uid).trim() === "") continue;
      const uidStr = String(t.uid);
      if (seenUids.has(uidStr)) continue;
      seenUids.add(uidStr);
      targets.push({
        uid: uidStr,
        monId: t.monId != null ? Number(t.monId) : null,
        megaKey: typeof t.megaKey === "string" && t.megaKey ? t.megaKey : ""
      });
    }

    if (targets.length === 0) {
      if (requestId) reply({ ok: false, reason: "目标列表中没有有效的个体 UID。" });
      return;
    }

    try {
      const captureMeta = { wasPackedV2: false, packedJson: "" };
      const liveSave = captureLiveSaveObject(captureMeta);
      let rawJson = window.localStorage.getItem(SAVE_KEY) || "";
      if (!rawJson && liveSave) {
        rawJson = captureMeta.packedJson || JSON.stringify(captureMeta.wasPackedV2 ? packSaveWireV2(liveSave) : liveSave);
      }
      if (!rawJson) return reply({ ok: false, reason: "无法读取本地存档。" });

      const rawParsed = JSON.parse(rawJson);
      const wasPackedV2 = isSaveWireV2Object(rawParsed) || captureMeta.wasPackedV2;
      const parsedClone = unpackSaveWireV2(rawParsed);
      if (!parsedClone || !Array.isArray(parsedClone.mons)) {
        return reply({ ok: false, reason: "无法解析存档中的宝可梦列表。" });
      }

      // Atomic dry-run across ALL targets before any backup/write
      const dryResults = [];
      for (const target of targets) {
        const mon = parsedClone.mons.find((c) => c && c.uid != null && String(c.uid) === target.uid);
        if (!mon) {
          return reply({ ok: false, failedUid: target.uid, reason: `未在当前存档中找到个体 ${target.uid}。` });
        }
        if (target.monId != null && Number.isFinite(target.monId) && Number(mon.id) !== target.monId) {
          return reply({ ok: false, failedUid: target.uid, reason: `个体 ${target.uid} 当前形态已变化，已中止批量卸石。` });
        }
        const entry = REGULAR_MEGA_BY_ID[mon.id];
        if (!entry) {
          return reply({ ok: false, failedUid: target.uid, reason: `个体 ${target.uid} 不属于可卸下的常规超级进化形态。` });
        }
        if (target.megaKey && entry.key !== target.megaKey) {
          return reply({ ok: false, failedUid: target.uid, reason: `个体 ${target.uid} 携带的超级石与预期不符。` });
        }
        const step = applyUnmegaInPlace(parsedClone, target.uid);
        if (!step.ok) {
          return reply({ ok: false, failedUid: target.uid, reason: step.reason });
        }
        dryResults.push({ uid: step.uid, from: step.from, to: step.to, key: step.key });
      }

      const bk = backupBeforeUnmega(rawJson, {
        uid: dryResults.map((r) => r.uid).join(","),
        from: dryResults[0].from,
        to: dryResults[0].to,
        key: dryResults.map((r) => r.key).join(",")
      });
      if (!bk.ok) return reply(bk);

      if (liveSave) {
        const appliedSteps = [];
        try {
          for (const r of dryResults) {
            const applied = applyUnmegaInPlace(liveSave, r.uid);
            if (!applied.ok) {
              for (let i = appliedSteps.length - 1; i >= 0; i--) {
                try { appliedSteps[i].revert(); } catch {}
              }
              return reply({ ok: false, failedUid: r.uid, reason: applied.reason });
            }
            appliedSteps.push(applied);
          }
          writeSaveToStorage(liveSave, wasPackedV2);
        } catch (writeErr) {
          for (let i = appliedSteps.length - 1; i >= 0; i--) {
            try { appliedSteps[i].revert(); } catch {}
          }
          throw writeErr;
        }
      } else {
        writeSaveToStorage(parsedClone, wasPackedV2);
      }

      const shouldReload = detail.reload !== false;
      if (shouldReload) installSaveWriteBlocker(SAVE_KEY);
      reply({
        ok: true,
        count: dryResults.length,
        results: dryResults,
        reloading: shouldReload
      });
      if (shouldReload) {
        setTimeout(() => window.location.reload(), 120);
      }
    } catch (err) {
      reply({ ok: false, reason: String((err && err.message) || err) });
    }
  });
})();

} catch (error) { console.error("[PCC] src/exp-bridge.js", error); }
try {
/* Poke'Catch Unified MV3 — MAIN-World Filter Bridge for PC / Event Box Grids
 * Bridges isolated-world companion/qol/qol-pokeblock-filter.js filter state
 * (extended PC/Event filters + Taste King filter) to MAIN-world Array.prototype.filter.
 *
 * STRICT INVARIANTS:
 *  - Zero-overhead fast path when inactive: Array.prototype.filter is NOT patched
 *    at startup until an active filter payload arrives via 'pcg-pbf-filter-sync'.
 *  - When all filters clear (or pageEmbeds / pokeblockFilter turn off), delegate is
 *    immediately nulled so native filter returns straight away.
 *  - Scoped strictly to #screen-team / #pc-grid (.famHit + .tierOf callback) and
 *    open #evt-pick box arrays; Taste King UID set is NEVER applied when .pc-sticky
 *    is mounted inside #screen-pension (Nursery).
 */

(() => {
  "use strict";

  if (window.__PCG_PBF_MAIN_BRIDGE__) return;
  window.__PCG_PBF_MAIN_BRIDGE__ = true;

  const SYNC_EVENT = "pcg-pbf-filter-sync";
  const READY_EVENT = "pcg-pbf-bridge-ready";
  const SYNC_ATTR = "data-pcg-pbf-sync";
  const PATCH_SYMBOL = Symbol.for("pokecatch.pbfMainBridge.arrayFilterPatched");

  const state = {
    active: false,
    pcExtActive: false,
    pcExtSet: null,
    pcTkActive: false,
    pcTkSet: null,
    evtActive: false,
    evtSet: null
  };

  let origFilter = null;
  let patched = false;

  function toUidSet(arr) {
    if (!Array.isArray(arr)) return null;
    const set = new Set();
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v != null) set.add(String(v));
    }
    return set;
  }

  function isEventPickerOpen() {
    const el = document.getElementById("evt-pick");
    return Boolean(el && el.classList && el.classList.contains("open"));
  }

  function isStickyInPension() {
    const sticky = document.querySelector(".pc-sticky");
    return Boolean(sticky && sticky.closest && sticky.closest("#screen-pension"));
  }

  function installArrayFilterPatch() {
    if (patched) return;
    const proto = Array.prototype;
    if (typeof proto.filter !== "function") return;
    if (proto.filter[PATCH_SYMBOL]) {
      patched = true;
      return;
    }

    origFilter = proto.filter;
    const wrapped = function (cb, thisArg) {
      if (!state.active || !Array.isArray(this) || this.length === 0 || typeof cb !== "function") {
        return origFilter.apply(this, arguments);
      }

      const first = this[0];
      if (!first || first.lent || typeof first !== "object" || typeof first.uid !== "string" || !Number.isInteger(first.id)) {
        return origFilter.apply(this, arguments);
      }

      const hasPc = state.pcExtActive || state.pcTkActive;
      const hasEvt = state.evtActive;
      if (!hasPc && !hasEvt) {
        return origFilter.apply(this, arguments);
      }

      let cbSrc = "";
      try {
        cbSrc = Function.prototype.toString.call(cb);
      } catch (err) {
        return origFilter.apply(this, arguments);
      }

      if (hasPc && cbSrc.includes(".famHit(") && cbSrc.includes(".tierOf(")) {
        const useExt = state.pcExtActive && state.pcExtSet !== null;
        const useTk = state.pcTkActive && state.pcTkSet !== null && !isStickyInPension();
        if (!useExt && !useTk) {
          return origFilter.apply(this, arguments);
        }
        const extSet = useExt ? state.pcExtSet : null;
        const tkSet = useTk ? state.pcTkSet : null;
        return origFilter.call(this, function (mon, idx, arr) {
          if (!cb.call(thisArg, mon, idx, arr)) return false;
          const uid = mon && mon.uid != null ? String(mon.uid) : "";
          if (extSet && !extSet.has(uid)) return false;
          if (tkSet && !tkSet.has(uid)) return false;
          return true;
        });
      }

      if (hasEvt && state.evtSet !== null && isEventPickerOpen()) {
        // Native picker excludes selected ids, then runs eligibility and the active filters.
        const isEvtGrid = /^([\w$]+)=>![\w$]+\.includes\(\1\.uid\)&&[\w$]+\(\1\)&&[\w$]+\(\1\)$/.test(cbSrc);
        const isEvtCount = /^([\w$]+)=>[\w$]+\(\1\)&&\(![\w$]+\|\|[\w$]+\(\1\)>0\)$/.test(cbSrc);
        if (isEvtGrid || isEvtCount) {
          const evtSet = state.evtSet;
          return origFilter.call(this, function (mon, idx, arr) {
            if (!cb.call(thisArg, mon, idx, arr)) return false;
            const uid = mon && mon.uid != null ? String(mon.uid) : "";
            return evtSet.has(uid);
          });
        }
      }

      return origFilter.apply(this, arguments);
    };

    try {
      Object.defineProperty(wrapped, PATCH_SYMBOL, { value: true, configurable: true });
    } catch (err) {
      wrapped[PATCH_SYMBOL] = true;
    }
    proto.filter = wrapped;
    patched = true;
  }

  function parseSyncPayload(ev) {
    let raw = ev && ev.detail;
    if (raw == null || raw === "") {
      try {
        raw = document.documentElement && document.documentElement.getAttribute(SYNC_ATTR);
      } catch (err) {
        raw = null;
      }
    }
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw);
      } catch (err) {
        return null;
      }
    }
    return raw && typeof raw === "object" ? raw : null;
  }

  window.addEventListener(SYNC_EVENT, (ev) => {
    const d = parseSyncPayload(ev);
    if (!d) return;

    state.pcExtActive = Boolean(d.pcExtActive);
    state.pcExtSet = state.pcExtActive ? toUidSet(d.pcExtUids) : null;
    state.pcTkActive = Boolean(d.pcTkActive);
    state.pcTkSet = state.pcTkActive ? toUidSet(d.pcTkUids) : null;
    state.evtActive = Boolean(d.evtActive);
    state.evtSet = state.evtActive ? toUidSet(d.evtUids) : null;

    const anyActive = Boolean(state.pcExtActive || state.pcTkActive || state.evtActive);
    if (anyActive && !patched) {
      installArrayFilterPatch();
    }
    state.active = anyActive;
  });

  try {
    window.dispatchEvent(new Event(READY_EVENT));
  } catch (err) {
    // Ignore
  }
})();

} catch (error) { console.error("[PCC] companion/qol/qol-pbf-main-bridge.js", error); }
try {
/* Adapted from PokeCatch Tools v6.16.10 · https://github.com/SeaL773/pokecatch-tools
MIT License

Copyright (c) 2026 SeaL773

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(() => {
  'use strict';
  let ns,physics;
  const freeze=Object.freeze;
  Object.freeze=new Proxy(freeze,{apply(target,receiver,args){
    const o=Reflect.apply(target,receiver,args);
    try{
      if(!ns&&o&&typeof o==='object'&&'Game' in o&&'STORY' in o&&'Adventure' in o&&'WEATHER' in o){
        ns=o;
        if(Object.freeze===hook)Object.freeze=freeze;
        setTimeout(readFriends,0);
      }
    }catch{}
    return o;
  }});
  const hook=Object.freeze;
  addEventListener('load',()=>{if(Object.freeze===hook)Object.freeze=freeze},{once:true});
  // Copy only the fields used by the loan simulator, never the live Cloud/user objects.
  function readFriends(){
    if(!ns)return;
    try{
      const raw=localStorage.getItem('gachamon-save-v1');
      if(!raw)return;
      const friends=new Map();
      const add=(f,m,u)=>{
        if(!m||!(typeof u==='string'||Number.isInteger(u))||!String(u).trim()||!Number.isInteger(m.id)||m.id<=0||
           f.lend.length>=3||f.lend.some(x=>String(x.u)===String(u)))return;
        const mon={u,id:m.id,level:+m.level||1,rank:+m.rank||0,shiny:!!m.shiny};
        if(m.taste&&typeof m.taste==='object'){
          const stats=['atk','def','spa','spd','spe'],up=m.taste.up||m.taste;
          const values=Object.fromEntries(stats.filter(k=>Number.isFinite(up[k])).map(k=>[k,up[k]]));
          mon.taste=m.taste.up?{up:values}:values;
          if(stats.includes(m.taste.h))mon.taste.h=m.taste.h;
        }
        if(m.sb!=null&&m.sb!==''&&Number.isFinite(+m.sb)&&+m.sb>=0)mon.sb=+m.sb;
        f.lend.push(mon);
      };
      for(const source of [ns.Cloud?.friends,ns.Friends]){
        const list=[source,source?.accepted,source?.list,source?.friends].find(v=>Array.isArray(v)&&v.length);
        if(!list)continue;
        for(const f of list){
          if(!f||typeof f.uid!=='string'||!f.uid.trim()||
             !(f.status==='accepted'||(list===source.accepted&&f.status==null)))continue;
          const row={uid:f.uid,name:String(f.name||''),status:'accepted',pts:+f.pts||0,
            since:+f.since||0,fpIn:Array.isArray(f.fpIn)?f.fpIn.slice(0,2).map(Number):+f.fpIn||0,lend:[]};
          if(Array.isArray(f.lend))for(const m of f.lend)add(row,m,m?.u);
          friends.set(f.uid,row);
        }
        if(friends.size)break;
      }
      if(!friends.size){
        for(const m of ns.FriendLend?.offers?.()||[]){
          const lent=m?.lent,uid=lent?.from;
          if(typeof uid!=='string'||!uid.trim())continue;
          const prefix='f:'+uid+':';
          const u=lent.u??m.u??(typeof m.uid==='string'&&m.uid.startsWith(prefix)?m.uid.slice(prefix.length):m.uid);
          const row=friends.get(uid)||{uid,name:String(lent.name||''),status:'accepted',pts:+lent.pts||0,lend:[]};
          add(row,m,u);
          if(row.lend.length)friends.set(uid,row);
        }
      }
      // An uninitialized namespace is not evidence that an existing list was withdrawn.
      if(friends.size)window.postMessage({channel:'pcc-friend-lend-v1',kind:'snapshot',live:true,
        snapshot:{list:[...friends.values()],raw,at:Date.now()}},location.origin);
    }catch{/* The namespace or save may still be initializing. */}
  }
  document.addEventListener('pcc:friends-read',readFriends);
  // Only selected scalar data crosses worlds. No incoming event can execute game commands.
  document.addEventListener('pcc:probe',event=>{
    try{
      const d=ns?.DayFile?.file;
      const detail=JSON.stringify({ready:!!ns,lost:!!ns?.TabLock?.lost,build:String(window.BUILD||'').slice(0,32),
        daily:d?.raids?.seed?{day:d.day,seed:d.raids.seed}:null,server:!!(ns&&!ns.CONFIG?.SOLO&&ns.Cloud?.user),
        table:event.detail==='push'?physics?.()||null:null});
      document.dispatchEvent(new CustomEvent('pcc:status',{detail}));
    }catch{}
  });
  // The optional fast path is invoked from the extension worker via chrome.scripting.
  const travelDescriptor=Object.getOwnPropertyDescriptor(window,'__pccTravel21');
  if(travelDescriptor?.configurable!==false)Object.defineProperty(window,'__pccTravel21',{configurable:false,value(ch,restart,expected){
    const adv=ns?.Game?.S?.adv;
    if(!adv||ns.TabLock?.lost||!Number.isInteger(ch)||ch<0||!(ch<=adv.unlocked)||adv.chapter!==expected||
       adv.paused||adv.pending||adv.zone||adv.tower||adv.league||adv.event||document.hidden)return false;
    if(restart?ch!==expected:ch===expected)return false;
    const node=adv.node,nodes=adv.nodes,battle=adv.battle;
    const screen=ns.Screens?.adventure;
    if(ns.App?.current==='adventure'&&screen){
      const fn=restart?screen.restartChapter:screen.goChapter;
      if(typeof fn!=='function')return false;
      fn.call(screen,ch);
    }else{
      if(restart||typeof ns.Adventure?.setChapter!=='function')return false;
      ns.Adventure.setChapter(ch);
    }
    const after=ns.Game.S?.adv;
    return after?.chapter===ch&&(!restart||after.node!==node||after.nodes!==nodes||after.battle!==battle);
  }});
  addEventListener('pcc:physics-ready',()=>{
    if(typeof window.__pccPhysics21==='function')physics=window.__pccPhysics21(()=>ns);
  },{once:true});
})();

} catch (error) { console.error("[PCC] src/ns-bridge.js", error); }
try {
/* Adapted from PokeCatch Tools v6.16.10 · https://github.com/SeaL773/pokecatch-tools
MIT License

Copyright (c) 2026 SeaL773

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(() => {
  'use strict';
  window.__pccPhysics21=getNS=>{
    let NS, manualUntil=0;
    const store={get:(k,d)=>d}, pushHopeless=()=>null, pushOtherInput=()=>{manualUntil=Date.now()+2500};
let pushGoals = [...new Set([].concat(store.get('pushGoal', null) ?? []).filter((k) => typeof k === 'string' && k))];
const PUSH_MEGA = { gem: 'alakazite', every: 3300 };
const PUSH_QTY = [1, 5, 10, 50, 100];
const pushCP = () => { const CP = window.CoinPusher; return CP && ['create', 'path', 'rng', 'step'].every((k) => typeof CP[k] === 'function') ? CP : null; };
const pushEl = (sel) => document.getElementById('screen-casino')?.querySelector(sel) ?? null;
function pushTable() {
    try {
      if (NS.App?.current !== 'casino' || document.getElementById('screen-casino')?.dataset.tab !== 'push' || document.getElementById('cs-root')?.hidden !== false) return null;
      const tb = NS.Screens?.casino?.pushT?.();
      return tb && tb.P && Array.isArray(tb.coins) && Array.isArray(tb.air) && Number.isFinite(tb.t) ? tb : null;
    } catch { return null; }
  }
const pushPeriod = (qty) => (qty >= 100 ? 1.6 : 3.2);
function pushGameQty() { const m = /×\s*(\d+)/.exec(pushEl('.cs-uqty')?.textContent || ''); return m ? +m[1] : 10; }
let pushClock = null;
let pushBase = null;
let pushRng = null;
let pushRaf = 0, watchUntil = 0;
function pushSync(tb) {
    if (!tb) {
      pushClock = null; pushRng = null; pushTap = null; pushOther = null; pushLands = null;
      try { const s = NS.Game.S.casino?.push?.tb; pushBase = { had: !!s, t: +s?.t || 0, gg: +s?.gg || 0 }; } catch { pushBase = null; }
      return;
    }
    // A table made before this page's script saw the save has an unknown phase and draws. The launcher starts half a
    // step past the save's time, give or take a step or so, till a landing tells.
    if (pushClock?.tb !== tb) {
      const rate = 1 / pushPeriod(pushGameQty());
      pushClock = pushBase == null ? { tb, lost: true } : { tb, at: pushBase.t + tb.P.DT / 2, acc: 0, rate, rate0: rate };
    }
    if (pushRng?.tb !== tb) pushRngStart(tb);
  }
const pushPhase = (c, t) => (((c.acc + (t - c.at) * c.rate) % 1) + 1) % 1;
const pushAimAt = (P, u) => { const e = P.R + 2; return e + (P.W - 2 * e) * (u < 0.5 ? u * 2 : 2 - u * 2); };
function pushClick(e) {
    try {
      if (e.target?.closest?.('#screen-casino .cs-ulaunch, #screen-casino .cs-uauto')) pushOtherInput();
      if (!e.target?.closest?.('#screen-casino .cs-uqty')) return;
      const tb = pushTable();
      if (!tb || (pushClock?.tb !== tb && !watching())) return;
      pushSync(tb);
      const c = pushClock;
      if (!c || c.lost) return;
      const next = PUSH_QTY[(PUSH_QTY.indexOf(pushGameQty()) + 1) % PUSH_QTY.length];
      c.acc += (c.tb.t - c.at) * c.rate; c.at = c.tb.t; c.rate = 1 / pushPeriod(next);
    } catch {}
  }
const pushDraw = (s, i) => { while (s.buf.length <= i) s.buf.push(s.gen()); return s.buf[i]; };
function pushPath(P, x0, d, gauge, need) {
    let n = 0;
    const tb = { P, gauge, need, rand: () => d(n++) };
    const p = pushCP().path(tb, x0);
    return { x: p.x, y: p.y, rain: p.rain ? Math.max(0, Math.round(+p.rain.n) || 0) : 0, n, gauge: tb.gauge };
  }
const pushLandAt = (P, x0) => pushPath(P, x0, (i) => pushDraw(pushRng, i), pushRng.gauge, pushRng.need).x;
const pushExact = (tb) => !!(pushRng && pushRng.ok && pushRng.tb === tb);
const PUSH_HISTORY = 2048;
const PUSH_FLIGHT = 760;
function pushAt(s, k) {
    const tape = s.tape, i = k - tape.start;
    while (tape.draws.length <= i) tape.draws.push(tape.gen());
    return tape.draws[i];
  }
function pushSeek(s, k) {
    if (k > s.k) pushDraw(s, k - s.k - 1);
    const used = s.buf.splice(0, k - s.k);
    s.ahead = Math.max(s.ahead, k); s.k = k;
    const trim = k - PUSH_HISTORY - s.tape.start;
    if (trim >= 256) { pushAt(s, k - 1); s.tape.draws.splice(0, trim); s.tape.start += trim; }
    return used;
  }
function pushLose(s) {
    s.ok = false; s.witness = null; s.checks.length = 0;
    s.recover = !!(s.gen && pushClock?.tb === s.tb && !pushClock.lost);
  }
function pushGap(s, frame) {
    pushLose(s); s.log.length = 0; s.pend.length = 0; s.ignoreUntil = frame + PUSH_FLIGHT;
  }
function pushRngStart(tb) {
    const seen = new WeakSet(tb.coins);
    for (const o of tb.air) seen.add(o);
    const s = pushRng = { tb, ok: false, recover: false, gauge: tb.gauge, need: tb.need, t: tb.t, pend: [], seen,
      checks: [], log: [], shower: 0, rains: 0, rainGuardUntil: -Infinity, drops: 0, lastDrop: -Infinity, lastSky: tb.t,
      mc: NS.Game.S.casino?.push?.mc || 0, fixed: false, miss: 0, fits: 0, prev: pushRiders(tb) };
    const CP = pushCP(), base = pushBase;
    if (!CP || !base || !Number.isFinite(tb.seed)) return;
    const next = CP.create(base.had ? { FILL: 0 } : {}, tb.seed).rand(), gen = CP.rng(tb.seed), past = [];
    for (let k = 0; k < 4096; k++) {
      const v = gen();
      if (v !== next) { past.push(v); continue; }
      past.push(next);
      Object.assign(s, { tape: { gen, draws: past, start: 0 }, gen: () => pushAt(s, s.ahead++), ahead: k + 1,
        buf: [next], k, ok: (base.had ? base.gg : 0) === tb.gauge });
      if (!s.ok) pushLose(s);
      return;
    }
  }
const pushRiders = (tb) => ({ t: tb.t, yp: tb.yp, wall: tb.wallUntil, air: tb.air.map((o) => ({ ...o })) });
function pushFollow(tb, stamp) {
    const s = pushRng, P = tb.P, frame = Number.isFinite(stamp) ? stamp : tb.t * 1000;
    if (pushClock?.lost && (s.ok || s.recover)) pushLose(s);
    if (s.frame === undefined && !s.ok) s.ignoreUntil = frame + PUSH_FLIGHT;
    // An observed drop which was already due on the previous game frame cannot own a new
    // coordinate now. It may have left the field before we saw it. Check both possible RAF orders.
    const age = (d, late) => Number.isFinite(stamp) ? (late ? s.frame - d.before : frame - d.at) : (tb.t - d.t) * 1000;
    const wasDue = (d) => Number.isFinite(stamp) ? s.frame - d.at >= PUSH_FLIGHT && s.olderFrame - d.before >= PUSH_FLIGHT : (s.t - d.t) * 1000 >= PUSH_FLIGHT;
    while (s.pend.length && wasDue(s.pend[0])) s.pend.shift();
    if (tb.gauge !== s.gauge) {
      const d = { t: s.t, at: frame, before: s.frame, k: s.k, gauge: s.gauge, need: s.need,
        rains: s.rains, id: ++s.drops, u: pushClock && !pushClock.lost ? pushPhase(pushClock, s.t) : NaN };
      pushSawTap(tb, s.t);
      s.lastDrop = s.t;
      const mc = NS.Game.S.casino?.push?.mc || 0;
      if (tb.gauge < s.gauge || (s.mc && !mc)) s.lastSky = s.t;
      s.mc = mc;
      if (!s.gen && tb.gauge !== s.gauge + 1 && !(tb.gauge === 0 && s.gauge + 1 >= (s.need || P.SKY.every))) {
        pushGap(s, frame);
      } else if (s.gen) {
        const r = pushPath(P, P.W / 2, (i) => pushDraw(s, i), s.gauge, s.need);
        d.draws = pushSeek(s, s.k + r.n);
        if (r.gauge !== tb.gauge) {
          // Missed launches: neither their clock phases nor the ownership of their medals are known.
          pushGap(s, frame);
        } else {
          s.pend.push(d); s.log.push(d); if (s.log.length > 80) s.log.shift();
          if (s.ok) s.shower += r.rain;
        }
      } else s.pend.push(d);
      s.gauge = tb.gauge;
    }
    s.need = tb.need;
    const air = [], field = [];
    let newRider = false;
    for (const o of tb.air) if (!s.seen.has(o)) {
      s.seen.add(o);
      if (o.k === 'c') air.push(o); else newRider = true;
    }
    for (const o of tb.coins) if (!s.seen.has(o)) {
      s.seen.add(o);
      if (o.k === 'c') field.push(o);
    }
    // A medal pushed off the plate on its first frame is in the coins already. Rain goes straight into the coins
    // before the step moves riders there; riders keep their identity. The page's frame order can put this watcher on
    // either side of the game's: when the two possible game times disagree on what is due during a shower, no medal
    // is credited.
    let direct = 0, ambiguous = false;
    if (field.length && s.pend.length) {
      const due = (late) => {
        let n = 0;
        for (const d of s.pend) {
          if (!(age(d, late) + 1e-6 >= PUSH_FLIGHT)) break;
          n++;
        }
        return Math.min(field.length, Math.max(0, n - air.length));
      };
      const a = due(false), b = due(true);
      // Rain is added first, so the last direct new coin is the (single) due medal.
      if (a !== b && (!s.ok || s.shower || tb.t <= s.rainGuardUntil)) ambiguous = true;
      else direct = Math.max(a, b);
    }
    if (ambiguous || s.pend.length > 64) {
      pushGap(s, frame);
    } else {
      const n = air.length + direct;
      for (let i = 0; i < n; i++) {
        const d = s.pend[0];
        if (!d || frame <= s.ignoreUntil) break;
        if (!(age(d, false) + 1e-6 >= PUSH_FLIGHT || age(d, true) + 1e-6 >= PUSH_FLIGHT)) break;
        s.pend.shift();
        // Several arrivals in one frame don't identify the source of each observed coordinate.
        if (n !== 1) { s.witness = null; continue; }
        const o = air[0] || field[field.length - 1];
        // Field physics includes the whole pile. Its position is observable, but the riders-only
        // replay can't verify it. A simultaneous new sky rider also changes the collision order.
        if (air.length && !newRider && Number.isFinite(d.u)) pushCheck(d, o, tb);
        else s.witness = null;
      }
      const rain = field.length - direct;
      if (rain && s.gen) {
        s.rains += rain; s.shower = Math.max(0, s.shower - rain);
        pushSeek(s, s.k + 2 * rain);
      }
    }
    s.prev = pushRiders(tb); s.t = tb.t; s.olderFrame = s.frame; s.frame = frame;
    if (s.recover && s.checks.length) pushRecover(s);
  }
function pushFits(s, obs, k, dv) {
    const { d, prev, n, x } = obs, P = s.tb.P;
    const u = ((d.u + dv) % 1 + 1) % 1;
    const p = pushPath(P, pushAimAt(P, u), s.ok && d.draws ? (i) => d.draws[i] : (i) => pushAt(s, k + i), d.gauge, d.need);
    if (n && (prev.air.length || s.ok)) {
      const cp = pushCP(), ride = obs.ride ||= cp.create({ FILL: 0 }, 1);
      const m = { x: p.x, y: p.y, k: 'c', r: P.R };
      Object.assign(ride, { P, t: prev.t, yp: prev.yp, wallUntil: prev.wall, air: [...prev.air.map((o) => ({ ...o })), m] });
      ride.coins.length = 0; ride.out.length = 0;
      for (let i = 0; i < n; i++) cp.step(ride);
      if (!ride.air.includes(m)) return null;
      p.x = m.x;
    }
    return Math.abs(p.x - x) < 1e-6 ? p : null;
  }
function pushFixPhase(s, dv) {
    pushClock.acc += dv; s.fixed = true;
    for (const d of s.pend) d.u += dv;
  }
const pushPhases = (s) => s.fixed ? [0] : [-1, 0, 1, 2, 3, 4].map((j) => (0.5 - j) * s.tb.P.DT * pushClock.rate0);
function pushCheck(d, o, tb) {
    const s = pushRng, n = Math.round((tb.t - s.prev.t) / tb.P.DT);
    if ((!s.ok && !s.recover) || n < 0 || n > 8 || !Number.isFinite(o.x)) return;
    const obs = { d, x: o.x, prev: s.prev, n };
    if (s.recover) {
      if (s.checks.length >= 12) { s.checks.length = 0; s.witness = null; }
      s.checks.push(obs);
      return;
    }
    const ok = pushPhases(s).filter((dv) => pushFits(s, obs, d.k, dv));
    if (!ok.length) { if (++s.miss >= 3) pushLose(s); return; }
    s.miss = 0;
    if (ok.length === 1) { pushFixPhase(s, ok[0]); s.fits++; }
  }
function pushRelock(s, d, k, dv) {
    const drops = s.log.filter((p) => p.id >= d.id);
    if (drops[0] !== d || drops.length !== s.drops - d.id + 1 || k < s.tape.start) return false;
    let rains = d.rains, shower = 0;
    for (const p of drops) {
      k += 2 * (p.rains - rains); shower = Math.max(0, shower - (p.rains - rains));
      p.k = k; p.draws = null; rains = p.rains;
      const r = pushPath(s.tb.P, s.tb.P.W / 2, (i) => pushAt(s, k + i), p.gauge, p.need);
      k += r.n; shower += r.rain;
    }
    s.buf.length = 0; s.ahead = s.k = k + 2 * (s.rains - rains);
    s.shower = Math.max(0, shower - (s.rains - rains)); s.rainGuardUntil = s.tb.t + 3.6;
    s.ok = true; s.recover = false; s.miss = 0; s.fits += 2;
    s.checks.length = 0; s.witness = null; pushFixPhase(s, dv);
    pushLands = null;
    return true;
  }
function pushRecover(s) {
    const now = () => globalThis.performance?.now() ?? Date.now(), until = now() + 3;
    for (let work = 0; s.checks.length && work < 64 && now() <= until; work++) {
      const o = s.checks[0], d = o.d;
      if (!o.hits) {
        const w = s.witness;
        o.proofs = w?.d.id === d.id - 1 ? w.hits : null;
        o.rainGap = w ? 2 * (d.rains - w.d.rains) : 0;
        o.hits = []; o.phases = pushPhases(s); o.j = 0;
        o.start = Math.max(s.tape.start, d.k - 50); o.end = d.k + 300;
      }
      let k, dv;
      if (o.proofs && o.j < o.proofs.length) {
        const p = o.proofs[o.j++]; k = p.next + o.rainGap; dv = p.dv;
      } else if (!o.proofs && o.start + Math.floor(o.j / o.phases.length) <= o.end) {
        k = o.start + Math.floor(o.j / o.phases.length); dv = o.phases[o.j++ % o.phases.length];
      } else {
        if (o.proofs && o.hits.length === 1 && pushRelock(s, d, o.hits[0].k, o.hits[0].dv)) return;
        if (o.proofs && !o.hits.length) { o.proofs = null; o.j = 0; continue; }
        s.witness = o.hits.length ? { d, hits: o.hits } : null;
        s.checks.shift(); continue;
      }
      if (k < s.tape.start) continue;
      const p = pushFits(s, o, k, dv);
      if (p) o.hits.push({ k, dv, next: k + p.n });
    }
  }
function pushWatch(stamp) {
    pushRaf = 0;
    const tb = watching() && pushTable();
    if (!tb) return;
    try {
      pushSync(tb);
      if (pushRng) pushFollow(tb, stamp);
    } catch {
      const s = pushRng;
      if (s) {
        pushGap(s, Number.isFinite(stamp) ? stamp : s.tb.t * 1000);
        s.t = s.tb.t; s.gauge = s.tb.gauge; s.need = s.tb.need;
      }
    }
    pushRaf = requestAnimationFrame(pushWatch);
  }
function watching() { return !document.hidden && Date.now() < watchUntil; }
const PUSH_BAND = 23;
const PUSH_NUDGE = 18;
const PUSH_NUDGE_TURNS = 10;
function pushLanes(P) {
    const out = [];
    let at = 0;
    for (const b of Array.isArray(P.BINS) ? P.BINS : []) { if (b.k !== 'lost') out.push(at + b.w / 2); at += b.w; }
    return out;
  }
let pushTurn = 0;
function pushSteer(tb, { lanes = pushLanes(tb.P), turn = pushTurn, goals = pushGoals, skip = pushHopeless(tb) } = {}) {
    const P = tb.P, mid = P.W / 2, fence = pushFenceY(P);
    if (!lanes.length) return { x: mid, o: null, all: [] };
    let all = [], rank = 3;
    for (const it of tb.coins.concat(tb.air)) {
      if (it.k !== 'it' || !(it.y < fence) || skip?.has(it)) continue;
      const p = pushPrizeFrom(it.item, it.g), r = goals.includes(pushKey(p)) ? 0 : pushTop(p) ? 1 : 2;
      if (r < rank) { all = [it]; rank = r; } else if (r === rank) all.push(it);
    }
    all.sort((a, b) => b.y - a.y);
    if (rank === 0) {
      const seen = new Set();
      all = all.filter((it) => { const k = pushKey(pushPrizeFrom(it.item, it.g)); if (seen.has(k)) return false; seen.add(k); return true; });
    }
    if (!all.length) return { x: mid, o: null, all };
    const o = all[turn % all.length];
    const c = lanes.reduce((a, b) => (Math.abs(b - o.x) < Math.abs(a - o.x) ? b : a));
    const x = Math.abs(o.x - c) <= PUSH_BAND ? o.x : o.x + Math.sign(o.x - c) * (all.length > 1 ? PUSH_NUDGE_TURNS : PUSH_NUDGE);
    return { x: Math.min(P.W - P.R - 2, Math.max(P.R + 2, x)), o, all };
  }
let pushLands = null;
let pushTap = null;
let pushOther = null;
function pushSawTap(tb, t) {
    if (pushTap?.tb === tb && pushTap.t === t) pushTap.observed = true;
  }
const PUSH_EVO = ['kings-rock', 'metal-coat', 'dragon-scale', 'prism-scale', 'deep-sea-tooth', 'deep-sea-scale'];
const pushTop = (p) => (p.id === 'gem' ? p.tier >= 2 : p.id === PUSH_MEGA.gem || PUSH_EVO.includes(p.id));
const pushKey = (p) => (p.id === 'gem' ? `gem-${p.type}:${p.tier}` : p.id);
function pushPrizeFrom(item, g) {
    if (item === 'gem') { const [type, t] = String(g || 'normal').split('.'); return { id: 'gem', type, tier: Math.max(0, Math.min(3, Math.floor(+t) || 0)) }; }
    return { id: item === 'mega' ? g || PUSH_MEGA.gem : String(item) };
  }
function pushFenceY(P) {
    const ys = (Array.isArray(P.FENCES) ? P.FENCES : []).filter(([x0, , x1]) => x0 === x1).map(([, y0]) => y0);
    return ys.length ? Math.min(...ys) : Infinity;
  }
function pushFate(P, o) {
    if (!(o.y >= pushFenceY(P)) || !Array.isArray(P.BINS)) return null;
    let at = 0, bin = P.BINS.length - 1;
    for (let i = 0; i < P.BINS.length; i++) if (o.x < (at += P.BINS[i].w)) { bin = i; break; }
    return P.BINS[bin].k === 'lost' ? 'lose' : 'win';
  }
    function tick(){
      NS=getNS();
      if(!NS)return;
      // 进推币页之前记录存档基线。普通探测和其他游戏城页签不启动逐帧跟踪。
      if(!pushTable()&&(pushClock||!pushBase))pushSync(null);
    }
    document.addEventListener('click',pushClick,true);
    document.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.target.closest?.('#screen-casino'))pushOtherInput()},true);
    // MAIN runs before the isolated userscript shim.
    const mobile=window.matchMedia?.('(pointer: coarse)')?.matches ||
      (window.navigator?.maxTouchPoints>0 && window.innerWidth<=820) ||
      /Android|Mobile|iPhone|iPad|iPod/i.test(window.navigator?.userAgent);
    let timer,screen,observer;
    function visibility(){
      clearTimeout(timer);
      if(document.hidden)return;
      try{tick()}catch{}
      if(mobile && !screen?.isConnected){
        observer?.disconnect();
        screen=document.getElementById('screen-casino');
        if(screen && typeof MutationObserver==='function'){
          observer=new MutationObserver(visibility);
          observer.observe(screen,{attributes:true,attributeFilter:['class','hidden','data-tab']});
        }
      }
      const casino=NS?.App?.current==='casino'||(screen?.classList.contains('active')&&!screen.hidden);
      timer=setTimeout(visibility,!mobile?750:casino?1500:5000);
    }
    if(mobile && document.readyState==='loading')document.addEventListener('DOMContentLoaded',visibility,{once:true});
    if(mobile)document.addEventListener('click',e=>{
      if(!screen?.isConnected && e.target?.closest?.('#tabs [data-screen="casino"]'))queueMicrotask(visibility);
    },true);
    document.addEventListener('visibilitychange',visibility);
    visibility();
    return ()=>{
      try{
        NS=getNS();
        const tb=pushTable();if(!tb||document.hidden)return null;
        // 仅自动投币轮询或显式预览续期，离开推币页下一帧即停。
        watchUntil=Date.now()+2500;
        if(!pushRaf)pushRaf=requestAnimationFrame(pushWatch);
        pushSync(tb);
        const items=tb.coins.concat(tb.air).filter(x=>x.k==='it').map(x=>({id:x.item,state:pushFate(tb.P,x)}));
        if(!pushClock||pushClock.lost||!pushExact(tb))return {locked:false,items};
        const aim=pushAimAt(tb.P,pushPhase(pushClock,tb.t)),landing=pushLandAt(tb.P,aim),goal=pushSteer(tb);
        const coins=NS.Game.itemCount('coin')-tb.P.COIN;
        return {locked:true,items,gauge:tb.gauge,landing,target:goal.x,coins,go:!!goal.o&&Date.now()>manualUntil&&
          pushEl('.cs-uauto')?.getAttribute('aria-pressed')!=='true'&&Math.abs(landing-goal.x)<8};
      }catch{return null}
    };
  };
  dispatchEvent(new Event('pcc:physics-ready'));
  delete window.__pccPhysics21;
})();

} catch (error) { console.error("[PCC] companion/qol/pusher-physics.js", error); }
}, "https://leibnizxu-ship-it.github.io/Pokecatch-guide/pokecatch-allinone.user.js");
})();
