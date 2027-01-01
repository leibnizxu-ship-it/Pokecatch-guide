'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const read = (file) => readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
const plain = (v) => JSON.parse(JSON.stringify(v));

const ENGINE_CLIENT_SRC = read('allinone/src/engine-client.js');
const BACKGROUND_SRC = read('allinone/background.js');

const APP_ORIGIN = 'https://pokecatch-online.app';
const PAGES_ORIGIN = 'https://pokecatch-online.pages.dev';
const NETLIFY_ORIGIN = 'https://pokecatch-online.netlify.app';
const APP_PATH = '/bundle/app.abcd1234.js';
const LANG_PATH = '/bundle/lang-zh-Hans.5678ef90.js';
const APP_URL = APP_ORIGIN + APP_PATH;
const LANG_URL = APP_ORIGIN + LANG_PATH;

const FAKE_BUNDLE = 'const ns={get Adventure(){return {}},get Game(){return {}}};';
const FAKE_INLINE_ENGINE = `
if (typeof __PCC_INLINE_PORT__ !== 'undefined') {
  __PCC_INLINE_PORT__.onmessage = (event) => {
    const msg = event.data || {};
    if (msg.cmd === 'boot') {
      __PCC_INLINE_PORT__.postMessage({
        id: msg.id,
        ok: true,
        result: { version: 'inline-ok', bundle: msg.args.bundle, srcLen: msg.args.src.length },
      });
    }
  };
  __PCC_INLINE_PORT__.postMessage({ hello: 1 });
}
`;

function attachEvents(target) {
  const listeners = new Map();
  target.addEventListener = (type, fn) => {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type).add(fn);
  };
  target.removeEventListener = (type, fn) => listeners.get(type)?.delete(fn);
  target.dispatchEvent = (event) => {
    for (const fn of [...(listeners.get(event.type) || [])]) fn(event);
  };
}

function makeResponse({
  ok = true,
  status = ok ? 200 : 500,
  body = '',
  url = '',
  contentType = 'application/javascript; charset=utf-8',
} = {}) {
  const headers = new Map([['content-type', contentType]]);
  return {
    ok,
    status,
    url,
    headers: {
      get: (k) => headers.get(String(k).toLowerCase()) || '',
    },
    text: async () => body,
  };
}

function createEngineEnv(t, {
  pageUrl = APP_ORIGIN + '/play',
  scripts = [{ src: APP_URL }, { src: LANG_URL }],
  innerWidth = 1440,
  navigator = { userAgent: 'Mozilla/5.0 Desktop', maxTouchPoints: 0 },
  runtimeGetURL = (file) => 'chrome-extension://test-ext-id/' + file,
  sendMessage = null,
  useBrowserRuntimeOnly = false,
  userscriptLoader = null,
  panelEngine = null,
  fetchImpl = null,
  onCommand = null,
  succeedTransport = 'iframe',
  workerShouldThrow = true,
  iframeError = false,
  srcdocError = false,
} = {}) {
  const fetchCalls = [];
  const sendCalls = [];
  const transportAttempts = [];
  const workerCalls = [];
  const channels = [];
  const timers = new Set();

  class TrackedChannel extends MessageChannel {
    constructor() {
      super();
      channels.push(this);
    }
  }

  function respondOnPort(port2, transportTag) {
    port2.onmessage = (event) => {
      const msg = event.data || {};
      if (msg.cmd === 'boot') {
        port2.postMessage({
          id: msg.id,
          ok: true,
          result: {
            version: 'test-' + transportTag,
            bundle: msg.args.bundle,
            srcLen: msg.args.src.length,
            lang: msg.args.lang,
          },
        });
      } else if (onCommand) {
        port2.postMessage({ id: msg.id, ok: true, result: onCommand(msg) });
      }
    };
    port2.postMessage({ hello: 1 });
  }

  class FakeWorker {
    constructor(url) {
      workerCalls.push(url);
      transportAttempts.push('worker');
      if (workerShouldThrow || succeedTransport !== 'worker') {
        throw new Error('Refused to create a worker from blob: (CSP)');
      }
    }
    postMessage(_hello, ports) {
      respondOnPort(ports[0], 'worker');
    }
    terminate() {
      this.terminated = true;
    }
  }

  const document = {
    scripts,
    hidden: false,
    documentElement: {
      appendChild(host) {
        const frame = host.child;
        const kind = frame.srcdoc ? 'srcdoc' : 'iframe';
        transportAttempts.push(kind);
        const shouldFail =
          (kind === 'iframe' && (iframeError || succeedTransport !== 'iframe')) ||
          (kind === 'srcdoc' && (srcdocError || succeedTransport !== 'srcdoc'));
        if (shouldFail) {
          frame.dispatchEvent({ type: 'error' });
          return;
        }
        frame.contentWindow = {
          postMessage(_hello, _origin, ports) {
            respondOnPort(ports[0], kind);
          },
        };
        frame.dispatchEvent({ type: 'load' });
      },
    },
    createElement() {
      const el = {
        style: {},
        setAttribute(k, v) { this[k] = v; },
        remove() { this.removed = true; },
        attachShadow() {
          return {
            appendChild(child) { el.child = child; },
          };
        },
      };
      attachEvents(el);
      return el;
    },
  };
  attachEvents(document);

  const runtimeObj = {
    getURL: runtimeGetURL,
    lastError: null,
  };
  if (sendMessage) {
    runtimeObj.sendMessage = (payload, cb) => {
      sendCalls.push(payload);
      return sendMessage(payload, cb, runtimeObj);
    };
  }

  const trackedSetTimeout = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const trackedClearTimeout = (id) => {
    timers.delete(id);
    clearTimeout(id);
  };

  const w = {
    document,
    location: new URL(pageUrl),
    navigator,
    innerWidth,
    screen: { width: innerWidth, height: 900 },
    performance: { now: () => Date.now(), getEntriesByType: () => [] },
    console,
    crypto: webcrypto,
    URL,
    URLSearchParams,
    Blob,
    AbortController,
    AbortSignal,
    EventTarget,
    TextEncoder,
    TextDecoder,
    MessageChannel: TrackedChannel,
    Worker: FakeWorker,
    setTimeout: trackedSetTimeout,
    clearTimeout: trackedClearTimeout,
    setInterval,
    clearInterval,
    queueMicrotask,
    structuredClone,
    atob,
    btoa,
    fetch: async (url, opts = {}) => {
      fetchCalls.push({ url: String(url), opts: { ...opts } });
      if (fetchImpl) return fetchImpl(String(url), opts);
      if (String(url).includes('/sandbox/')) {
        return makeResponse({
          ok: true,
          url: String(url),
          body: String(url).endsWith('/engine.js') ? FAKE_INLINE_ENGINE : '/* ext */',
        });
      }
      if (String(url).includes('/app.')) {
        return makeResponse({ ok: true, url: String(url), body: FAKE_BUNDLE });
      }
      return makeResponse({ ok: true, url: String(url), body: '/* lang */' });
    },
  };

  if (useBrowserRuntimeOnly) {
    w.browser = { runtime: runtimeObj };
  } else {
    w.chrome = { runtime: runtimeObj };
  }
  if (userscriptLoader) {
    w.__PCC_US_ENGINE_LOADER__ = userscriptLoader;
  }
  if (panelEngine) {
    w.__PCC_US_PANEL_ENGINE__ = panelEngine;
  }
  w.window = w.self = w.globalThis = w;

  vm.runInNewContext(ENGINE_CLIENT_SRC, w);
  const engine = w.PCC.engine;

  t.after(() => {
    engine.dispose();
    for (const id of timers) clearTimeout(id);
    timers.clear();
    for (const c of channels) {
      c.port1.close();
      c.port2.close();
    }
  });

  return { w, engine, fetchCalls, sendCalls, transportAttempts, workerCalls, runtimeObj };
}

function createBackgroundEnv(t, { fetchImpl, timeoutMsOverride = null } = {}) {
  const messageListeners = [];
  const updated = [], removed = [];
  const fetchCalls = [];
  const activeTimers = new Map();
  let nextTimerId = 1;
  let clearedTimerCount = 0;

  const chrome = {
    runtime: {
      id: 'test-ext-id',
      lastError: null,
      getURL: (p) => 'chrome-extension://test-ext-id/' + p,
      onMessage: {
        addListener: (fn) => messageListeners.push(fn),
      },
      onStartup: { addListener: () => {} },
      onInstalled: { addListener: () => {} },
    },
    notifications: {
      create: () => {},
      clear: () => {},
      onClicked: { addListener: () => {} },
    },
    alarms: {
      create: () => {},
      onAlarm: { addListener: () => {} },
    },
    tabs: {
      query: async () => [],
      reload: async () => {},
      get: async () => ({ autoDiscardable: true }),
      update: async () => {},
      onUpdated: { addListener: fn => updated.push(fn) },
      onRemoved: { addListener: fn => removed.push(fn) },
    },
    windows: {
      update: () => {},
    },
    storage: {
      local: { get: async () => ({}), set: async () => {} },
      session: { get: async () => ({}), set: async () => {} },
    },
  };

  const sandbox = {
    chrome,
    URL,
    AbortController,
    crypto: webcrypto,
    console,
    importScripts: () => {},
    setTimeout: (fn, ms) => {
      const id = nextTimerId++;
      const delay = timeoutMsOverride != null && ms === 20000 ? timeoutMsOverride : ms;
      const handle = setTimeout(() => {
        activeTimers.delete(id);
        fn();
      }, delay);
      activeTimers.set(id, handle);
      return id;
    },
    clearTimeout: (id) => {
      const handle = activeTimers.get(id);
      if (handle) {
        clearTimeout(handle);
        activeTimers.delete(id);
        clearedTimerCount++;
      }
    },
    fetch: async (url, opts = {}) => {
      fetchCalls.push({ url: String(url), opts: { ...opts } });
      if (fetchImpl) return fetchImpl(String(url), opts);
      return makeResponse({ ok: true, url: String(url), body: FAKE_BUNDLE });
    },
  };
  sandbox.self = sandbox.globalThis = sandbox;

  vm.runInNewContext(BACKGROUND_SRC, sandbox);

  t.after(() => {
    for (const handle of activeTimers.values()) clearTimeout(handle);
    activeTimers.clear();
  });

  function dispatchMessage(msg, sender) {
    return new Promise((resolve, reject) => {
      let handled = false;
      let returnedTrue = false;
      for (const listener of messageListeners) {
        const ret = listener(msg, sender, (response) => {
          resolve({ response, returnedTrue });
        });
        if (ret === true) {
          handled = true;
          returnedTrue = true;
          break;
        }
      }
      if (!handled) {
        reject(new Error('No async listener handled message: ' + JSON.stringify(msg)));
      }
    });
  }

  return {
    chrome,
    updated, removed, sandbox,
    messageListeners,
    fetchCalls,
    dispatchMessage,
    getActiveTimerCount: () => activeTimers.size,
    getClearedTimerCount: () => clearedTimerCount,
  };
}

test('background tab cleanup releases held pages and runs after pending writes without leaving null records', async (t) => {
  const { chrome, updated, removed, dispatchMessage, sandbox } = createBackgroundEnv(t);
  const store = new Map(), updates = [];
  chrome.storage.session.get = async key => ({ [key]:store.get(key) });
  chrome.storage.session.set = async items => Object.entries(items).forEach(([key, value]) => store.set(key,value));
  chrome.storage.session.remove = async key => store.delete(key);
  chrome.tabs.update = async (id, opts) => updates.push([id, opts.autoDiscardable]);
  const sender = { id: chrome.runtime.id, frameId: 0, tab: { id: 4, url: APP_ORIGIN } };
  const hold = () => dispatchMessage({ type:'pcc-session46', op:'hold', on:true }, sender);
  await hold();
  // Malformed change.url must be ignored without throwing or releasing an active hold.
  assert.doesNotThrow(() => {
    for (const listener of updated) listener(4, { url: 'not-a-valid-url' });
  });
  await new Promise(setImmediate);
  assert.equal(store.size, 1);
  for (const listener of updated) listener(4, { url:'about:blank' });
  await new Promise(setImmediate);
  assert.deepEqual(updates, [[4,false],[4,true]]);
  assert.equal(store.size, 0);
  const inflight = hold();
  for (const listener of removed) listener(4);
  await inflight;
  await new Promise(setImmediate);
  assert.equal(store.size, 0);
  assert.equal(vm.runInContext('tabSerial.size', sandbox), 0);
});

test('watchdog gives a thawed tab a full heartbeat window before reloading', async (t) => {
  const { chrome, sandbox } = createBackgroundEnv(t);
  let now = 1000, frozen = false, reloads = 0;
  sandbox.Date = { now: () => now };
  chrome.tabs.query = async () => [{ id: 2, url: APP_ORIGIN, frozen }];
  chrome.tabs.reload = async () => ++reloads;
  const check = () => vm.runInContext('check()', sandbox);
  await check();
  frozen = true;
  now += 30000;
  await check();
  frozen = false;
  now += 600000;
  await check();
  assert.equal(reloads, 0);
  now += 180001;
  await check();
  assert.equal(reloads, 1);
});

/* ============================================================================
 * 1. force-cache first try
 * ============================================================================ */
test('1. engine.ensure() passes cache: "force-cache" on first appUrl fetch with 0 fallback requests', async (t) => {
  const { engine, fetchCalls, sendCalls } = createEngineEnv(t, {
    sendMessage: (_msg, cb) => cb({ ok: false, error: 'should not be called' }),
  });

  const info = await engine.ensure();
  assert.equal(info.version, 'test-iframe');
  assert.equal(info.bundle, 'app.abcd1234.js');
  assert.equal(engine.status, 'ready');

  const appCalls = fetchCalls.filter((c) => c.url.includes('/app.'));
  const langCalls = fetchCalls.filter((c) => c.url.includes('/lang-zh-Hans.'));

  assert.equal(appCalls.length, 1, 'should hit cache on first fetch without extra network retries');
  assert.equal(appCalls[0].url, APP_URL);
  assert.equal(appCalls[0].opts.cache, 'force-cache');
  assert.equal(appCalls[0].opts.credentials, 'same-origin');

  assert.equal(langCalls.length, 1);
  assert.equal(langCalls[0].opts.cache, 'force-cache');
  assert.equal(sendCalls.length, 0, 'should not invoke SW fallback when force-cache succeeds');
});

/* ============================================================================
 * 2. CORS-broken netlify.app excluded from cross-origin fetch candidates
 * ============================================================================ */
test('2a. on pokecatch-online.app, candidates try .app (force-cache, default, bust/no-store) then .pages.dev (no-store) and NEVER netlify.app', async (t) => {
  const { engine, fetchCalls, sendCalls } = createEngineEnv(t, {
    pageUrl: APP_ORIGIN + '/play',
    scripts: [{ src: APP_URL }, { src: LANG_URL }],
    sendMessage: (_msg, cb) => cb({ ok: false, error: 'sw-unavailable' }),
    fetchImpl: async (url) => {
      if (url.includes('/lang-zh-Hans.')) return makeResponse({ ok: true, url, body: '/* lang */' });
      if (url.startsWith(PAGES_ORIGIN + APP_PATH)) {
        return makeResponse({ ok: true, url, body: FAKE_BUNDLE });
      }
      throw new TypeError('Failed to fetch');
    },
  });

  const info = await engine.ensure();
  assert.equal(info.version, 'test-iframe');

  const appCalls = fetchCalls.filter((c) => c.url.includes('/app.'));
  assert.equal(appCalls.length, 4);

  assert.equal(appCalls[0].url, APP_URL);
  assert.equal(appCalls[0].opts.cache, 'force-cache');
  assert.equal(appCalls[0].opts.credentials, 'same-origin');

  assert.equal(appCalls[1].url, APP_URL);
  assert.equal(appCalls[1].opts.cache, undefined, 'default cache mode omits opts.cache');
  assert.equal(appCalls[1].opts.credentials, 'same-origin');

  assert.match(appCalls[2].url, /^https:\/\/pokecatch-online\.app\/bundle\/app\.abcd1234\.js\?pcc=\d+$/);
  assert.equal(appCalls[2].opts.cache, 'no-store');
  assert.equal(appCalls[2].opts.credentials, 'same-origin');

  assert.equal(appCalls[3].url, PAGES_ORIGIN + APP_PATH);
  assert.equal(appCalls[3].opts.cache, 'no-store');
  assert.equal(appCalls[3].opts.credentials, 'omit');

  assert.equal(
    fetchCalls.some((c) => c.url.includes('pokecatch-online.netlify.app')),
    false,
    'must NEVER request CORS-broken pokecatch-online.netlify.app cross-origin'
  );
  assert.equal(
    sendCalls.some((m) => String(m.url || '').includes('pokecatch-online.netlify.app')),
    false,
    'must NEVER pass pokecatch-online.netlify.app cross-origin to SW fallback either'
  );
});

test('2b. even when ALL candidates fail on pokecatch-online.app, netlify.app is never tried; same-origin netlify.app stays trusted', async (t) => {
  const { engine, fetchCalls } = createEngineEnv(t, {
    pageUrl: APP_ORIGIN + '/play',
    scripts: [{ src: APP_URL }, { src: LANG_URL }],
    fetchImpl: async (url) => {
      if (url.includes('/lang-zh-Hans.')) return makeResponse({ ok: true, url, body: '/* lang */' });
      throw new TypeError('Failed to fetch');
    },
  });

  await assert.rejects(() => engine.ensure());
  const appUrls = fetchCalls.filter((c) => c.url.includes('/app.')).map((c) => c.url);
  assert.equal(appUrls.length, 4);
  assert.ok(appUrls.every((u) => !u.includes('netlify.app')));

  // Visiting netlify.app directly: same-origin bundle still passes trustedGameUrl!
  const netlifyBundle = NETLIFY_ORIGIN + APP_PATH;
  const envNetlify = createEngineEnv(t, {
    pageUrl: NETLIFY_ORIGIN + '/play',
    scripts: [{ src: netlifyBundle }, { src: NETLIFY_ORIGIN + LANG_PATH }],
  });
  const info = await envNetlify.engine.ensure();
  assert.equal(info.bundle, 'app.abcd1234.js');
  assert.equal(envNetlify.fetchCalls.filter((c) => c.url.includes('/app.'))[0].url, netlifyBundle);
});

test('2c. specific primary error is preserved and not masked by mirror generic Failed to fetch', async (t) => {
  const { engine } = createEngineEnv(t, {
    pageUrl: APP_ORIGIN + '/play',
    scripts: [{ src: APP_URL }, { src: LANG_URL }],
    fetchImpl: async (url) => {
      if (url.includes('/lang-zh-Hans.')) return makeResponse({ ok: true, url, body: '/* lang */' });
      if (url.startsWith(APP_ORIGIN)) {
        return makeResponse({ ok: false, status: 503, url, body: 'Service Unavailable' });
      }
      throw new TypeError('Failed to fetch');
    },
  });

  await assert.rejects(
    () => engine.ensure(),
    (err) => {
      assert.match(err.message, /HTTP 503/);
      return true;
    }
  );
});

/* ============================================================================
 * 3. MV3 Service Worker pcc-fetch-game fallback (engine-client.js + background.js)
 * ============================================================================ */
test('3a. engine-client.js falls back to chrome.runtime.sendMessage({ type: "pcc-fetch-game" }) when root.fetch throws Failed to fetch', async (t) => {
  const { engine, fetchCalls, sendCalls } = createEngineEnv(t, {
    fetchImpl: async (url) => {
      if (url.includes('/lang-zh-Hans.')) return makeResponse({ ok: true, url, body: '/* lang */' });
      throw new TypeError('Failed to fetch');
    },
    sendMessage: (msg, cb) => {
      assert.equal(msg.type, 'pcc-fetch-game');
      cb({ ok: true, body: FAKE_BUNDLE });
    },
  });

  const info = await engine.ensure();
  assert.equal(info.version, 'test-iframe');
  assert.equal(info.srcLen, FAKE_BUNDLE.length);
  assert.equal(engine.status, 'ready');

  const appFetchCalls = fetchCalls.filter((c) => c.url.includes('/app.'));
  assert.equal(appFetchCalls.length, 1);
  assert.equal(sendCalls.length, 1);
  assert.deepEqual(plain(sendCalls[0]), {
    type: 'pcc-fetch-game',
    url: APP_URL,
    noStore: false,
  });
});

test('3b. engine-client.js supports Promise-based runtime.sendMessage, rejects HTML from SW, and forwards noStore: true on no-store retries', async (t) => {
  let attempt = 0;
  const { engine, sendCalls } = createEngineEnv(t, {
    useBrowserRuntimeOnly: true,
    fetchImpl: async (url) => {
      if (url.includes('/lang-zh-Hans.')) return makeResponse({ ok: true, url, body: '/* lang */' });
      throw new TypeError('Failed to fetch');
    },
    sendMessage: async (msg) => {
      attempt++;
      if (attempt === 1) return { ok: true, body: '<!doctype html><html>CF challenge</html>' };
      if (attempt === 2) return { ok: false, error: 'HTTP 502' };
      return { ok: true, body: FAKE_BUNDLE };
    },
  });

  const info = await engine.ensure();
  assert.equal(info.version, 'test-iframe');
  assert.equal(sendCalls.length, 3);
  assert.equal(sendCalls[0].noStore, false);
  assert.equal(sendCalls[1].noStore, false);
  assert.equal(sendCalls[2].noStore, true);
  assert.match(sendCalls[2].url, /\?pcc=\d+$/);
});

test('3c. end-to-end: engine-client.js -> background.js pcc-fetch-game succeeds when page fetch fails', async (t) => {
  const bg = createBackgroundEnv(t, {
    fetchImpl: async (url) => makeResponse({ ok: true, url, body: FAKE_BUNDLE }),
  });

  const { engine, sendCalls } = createEngineEnv(t, {
    fetchImpl: async (url) => {
      if (url.includes('/lang-zh-Hans.')) return makeResponse({ ok: true, url, body: '/* lang */' });
      throw new TypeError('Failed to fetch');
    },
    sendMessage: (msg, cb) => {
      bg.dispatchMessage(msg, {
        id: 'test-ext-id',
        tab: { id: 7, url: APP_ORIGIN + '/play' },
      }).then(({ response }) => cb(response));
    },
  });

  const info = await engine.ensure();
  assert.equal(info.version, 'test-iframe');
  assert.equal(sendCalls.length, 1);
  assert.equal(bg.fetchCalls.length, 1);
  assert.equal(bg.fetchCalls[0].url, APP_URL);
  assert.equal(bg.fetchCalls[0].opts.credentials, 'omit');
  assert.equal(bg.fetchCalls[0].opts.cache, 'force-cache');
  assert.equal(bg.getActiveTimerCount(), 0);
});

test('3d. background.js pcc-fetch-game accepts allowed game tabs & valid bundle URLs (force-cache and no-store)', async (t) => {
  const bg = createBackgroundEnv(t, {
    fetchImpl: async (url) => makeResponse({ ok: true, url, body: FAKE_BUNDLE }),
  });

  const validTabs = [
    APP_ORIGIN + '/play',
    PAGES_ORIGIN + '/',
    'https://preview.us.pokecatch-online.app/game',
  ];
  const validUrls = [
    { url: APP_URL, noStore: false, expectedCache: 'force-cache' },
    { url: PAGES_ORIGIN + LANG_PATH, noStore: true, expectedCache: 'no-store' },
    { url: APP_ORIGIN + '/boot.js', noStore: undefined, expectedCache: 'force-cache' },
  ];

  for (let i = 0; i < validUrls.length; i++) {
    const { url, noStore, expectedCache } = validUrls[i];
    const { response, returnedTrue } = await bg.dispatchMessage(
      { type: 'pcc-fetch-game', url, noStore },
      { id: 'test-ext-id', tab: { id: i + 1, url: validTabs[i] } }
    );
    assert.equal(returnedTrue, true, 'must return true to keep async sendResponse channel open');
    assert.deepEqual(plain(response), { ok: true, body: FAKE_BUNDLE });

    const call = bg.fetchCalls[i];
    assert.equal(call.url, url);
    assert.equal(call.opts.credentials, 'omit');
    assert.equal(call.opts.cache, expectedCache);
    assert.ok(call.opts.signal instanceof AbortSignal);
  }
  assert.equal(bg.getActiveTimerCount(), 0, 'timeout timer must be cleared after fetch completes');
  assert.equal(bg.getClearedTimerCount(), validUrls.length);
});

test('3e. background.js pcc-fetch-game rejects non-game sender tabs without calling fetch', async (t) => {
  const bg = createBackgroundEnv(t);
  const badSenders = [
    {},
    { tab: { id: 1, url: APP_ORIGIN } },
    { id: 'test-ext-id', frameId: 5, tab: { id: 1, url: APP_ORIGIN } },
    { id: 'test-ext-id', origin: 'https://example.org', tab: { id: 1, url: APP_ORIGIN } },
    { id: 'test-ext-id', url: 'https://example.org/game', tab: { id: 1, url: APP_ORIGIN } },
    { id: 'test-ext-id', tab: null },
    { id: 'test-ext-id', tab: { id: 1, url: '' } },
    { id: 'test-ext-id', tab: { id: 2, url: 'https://evil.example/play' } },
    { id: 'test-ext-id', tab: { id: 3, url: 'https://pokecatch-online.app.evil.example/play' } },
    { id: 'test-ext-id', tab: { id: 4, url: 'chrome://extensions/' } },
    { id: 'other-ext-id', tab: { id: 5, url: APP_ORIGIN + '/play' } },
  ];

  for (const sender of badSenders) {
    const { response, returnedTrue } = await bg.dispatchMessage(
      { type: 'pcc-fetch-game', url: APP_URL },
      sender
    );
    assert.equal(returnedTrue, true);
    assert.equal(response.ok, false, 'expected rejection for sender: ' + JSON.stringify(sender));
    assert.ok(response.error);
  }
  assert.equal(bg.fetchCalls.length, 0, 'rejected senders must never trigger fetch');
});

test('3f. background.js pcc-fetch-game rejects disallowed origins and non-bundle paths without calling fetch', async (t) => {
  const bg = createBackgroundEnv(t);
  const validSender = { id: 'test-ext-id', tab: { id: 10, url: APP_ORIGIN + '/play' } };
  const badUrls = [
    '',
    null,
    'not-a-url',
    'https://evil.example/bundle/app.abcd1234.js',
    'https://pokecatch-online.app.evil.example/bundle/app.abcd1234.js',
    'http://pokecatch-online.app/bundle/app.abcd1234.js',
    'https://pokecatch-online.app:8443/bundle/app.abcd1234.js',
    'https://user:pass@pokecatch-online.app/bundle/app.abcd1234.js',
    'https://pokecatch-online.app/',
    'https://pokecatch-online.app/index.html',
    'https://pokecatch-online.app/bundle/other.abcd1234.js',
    'https://pokecatch-online.app/bundle/app.zzzz.js',
    'https://pokecatch-online.app/bundle/app.abcd1234.js/extra',
    'https://pokecatch-online.app/api/save.json',
  ];

  for (const url of badUrls) {
    const { response } = await bg.dispatchMessage({ type: 'pcc-fetch-game', url }, validSender);
    assert.equal(response.ok, false, 'expected rejection for URL: ' + String(url));
    assert.ok(response.error);
  }
  assert.equal(bg.fetchCalls.length, 0, 'disallowed URLs must never trigger fetch');
});

test('3g. background.js pcc-fetch-game rejects HTML responses, bad redirects, non-OK HTTP, and timeouts', async (t) => {
  const validSender = { id: 'test-ext-id', tab: { id: 11, url: APP_ORIGIN + '/play' } };

  // HTML via Content-Type header
  const bgHtmlCt = createBackgroundEnv(t, {
    fetchImpl: async (url) => makeResponse({
      ok: true,
      url,
      contentType: 'text/html; charset=utf-8',
      body: FAKE_BUNDLE,
    }),
  });
  const resHtmlCt = (await bgHtmlCt.dispatchMessage({ type: 'pcc-fetch-game', url: APP_URL }, validSender)).response;
  assert.equal(resHtmlCt.ok, false);
  assert.match(resHtmlCt.error, /网页|不是游戏脚本/);

  // HTML via <!doctype html> body despite JS content-type
  const bgHtmlDoctype = createBackgroundEnv(t, {
    fetchImpl: async (url) => makeResponse({
      ok: true,
      url,
      contentType: 'application/javascript',
      body: '  <!DOCTYPE html><html><body>challenge</body></html>',
    }),
  });
  const resHtmlDoctype = (await bgHtmlDoctype.dispatchMessage({ type: 'pcc-fetch-game', url: APP_URL }, validSender)).response;
  assert.equal(resHtmlDoctype.ok, false);
  assert.match(resHtmlDoctype.error, /网页|不是游戏脚本/);

  // HTML via <html> body
  const bgHtmlTag = createBackgroundEnv(t, {
    fetchImpl: async (url) => makeResponse({
      ok: true,
      url,
      contentType: 'text/plain',
      body: '<html><body>error</body></html>',
    }),
  });
  const resHtmlTag = (await bgHtmlTag.dispatchMessage({ type: 'pcc-fetch-game', url: APP_URL }, validSender)).response;
  assert.equal(resHtmlTag.ok, false);

  // Disallowed post-redirect res.url (evil origin)
  const bgBadRedirectOrigin = createBackgroundEnv(t, {
    fetchImpl: async () => makeResponse({
      ok: true,
      url: 'https://evil.example/bundle/app.abcd1234.js',
      body: FAKE_BUNDLE,
    }),
  });
  const resBadOrigin = (await bgBadRedirectOrigin.dispatchMessage({ type: 'pcc-fetch-game', url: APP_URL }, validSender)).response;
  assert.equal(resBadOrigin.ok, false);
  assert.match(resBadOrigin.error, /重定向/);

  // Disallowed post-redirect res.url (same origin non-bundle path)
  const bgBadRedirectPath = createBackgroundEnv(t, {
    fetchImpl: async () => makeResponse({
      ok: true,
      url: APP_ORIGIN + '/login',
      body: FAKE_BUNDLE,
    }),
  });
  const resBadPath = (await bgBadRedirectPath.dispatchMessage({ type: 'pcc-fetch-game', url: APP_URL }, validSender)).response;
  assert.equal(resBadPath.ok, false);
  assert.match(resBadPath.error, /重定向/);

  // Non-OK HTTP status
  const bgHttpErr = createBackgroundEnv(t, {
    fetchImpl: async (url) => makeResponse({ ok: false, status: 502, url, body: 'Bad Gateway' }),
  });
  const resHttpErr = (await bgHttpErr.dispatchMessage({ type: 'pcc-fetch-game', url: APP_URL }, validSender)).response;
  assert.deepEqual(plain(resHttpErr), { ok: false, error: 'HTTP 502' });

  // Timeout via AbortController
  const bgTimeout = createBackgroundEnv(t, {
    timeoutMsOverride: 5,
    fetchImpl: (_url, opts) => new Promise((_resolve, reject) => {
      opts.signal.addEventListener('abort', () => {
        const err = new Error('The operation was aborted.');
        err.name = 'AbortError';
        reject(err);
      });
    }),
  });
  const resTimeout = (await bgTimeout.dispatchMessage({ type: 'pcc-fetch-game', url: APP_URL }, validSender)).response;
  assert.deepEqual(plain(resTimeout), { ok: false, error: '下载超时' });
});

/* ============================================================================
 * 4. Friendly Chinese error instead of raw Failed to fetch + invalidated ext
 * ============================================================================ */
test('4a. all fetches & SW fallback failing with raw network errors reject with friendly Chinese message (never bare Failed to fetch)', async (t) => {
  const rawErrors = [
    () => new TypeError('Failed to fetch'),
    () => new TypeError('NetworkError when attempting to fetch resource.'),
    () => new TypeError('Load failed'),
  ];

  for (const makeErr of rawErrors) {
    const { engine } = createEngineEnv(t, {
      sendMessage: (_msg, cb) => cb({ ok: false, error: 'Failed to fetch' }),
      fetchImpl: async (url) => {
        if (url.includes('/lang-zh-Hans.')) return makeResponse({ ok: true, url, body: '/* lang */' });
        throw makeErr();
      },
    });

    await assert.rejects(
      () => engine.ensure(),
      (err) => {
        assert.notEqual(err.message, 'Failed to fetch');
        assert.doesNotMatch(err.message, /^(?:Failed to fetch|NetworkError|Load failed)$/i);
        assert.match(err.message, /读取游戏脚本失败/);
        assert.match(err.message, /[\u4e00-\u9fff]/);
        return true;
      }
    );
    assert.equal(engine.status, 'failed');
    assert.match(engine.error, /读取游戏脚本失败/);
  }
});

test('4b. runtime.getURL returning chrome-extension://invalid/sandbox/trip-time.js throws clear Chinese reload error', async (t) => {
  // Scenario 1: iframe fails, then loadExtensionSources() calls runtime.getURL('sandbox/trip-time.js') -> invalid
  const envLoadSources = createEngineEnv(t, {
    iframeError: true,
    runtimeGetURL: (file) =>
      file === 'sandbox/engine.html'
        ? 'chrome-extension://test-ext-id/sandbox/engine.html'
        : 'chrome-extension://invalid/' + file,
  });

  await assert.rejects(
    () => envLoadSources.engine.ensure(),
    (err) => {
      assert.match(err.message, /请刷新游戏页面/);
      return true;
    }
  );
  assert.equal(envLoadSources.engine.status, 'failed');
  assert.match(envLoadSources.engine.error, /请刷新游戏页面/);

  // Scenario 2: runtime.getURL('sandbox/engine.html') itself is chrome-extension://invalid/...
  const envIframeInvalid = createEngineEnv(t, {
    runtimeGetURL: (file) => 'chrome-extension://invalid/' + file,
  });

  await assert.rejects(
    () => envIframeInvalid.engine.ensure(),
    (err) => {
      assert.match(err.message, /请刷新游戏页面/);
      return true;
    }
  );
  assert.equal(envIframeInvalid.workerCalls.length, 0, 'fatal reload error should short-circuit without falling through to worker');

  // Scenario 3: loadExtensionSources() hits TypeError('Failed to fetch') on chrome-extension:// URL
  const envExtFetchFailed = createEngineEnv(t, {
    iframeError: true,
    fetchImpl: async (url) => {
      if (url.includes('/sandbox/')) throw new TypeError('Failed to fetch');
      if (url.includes('/app.')) return makeResponse({ ok: true, url, body: FAKE_BUNDLE });
      return makeResponse({ ok: true, url, body: '/* lang */' });
    },
  });

  await assert.rejects(
    () => envExtFetchFailed.engine.ensure(),
    (err) => {
      assert.match(err.message, /请刷新游戏页面/);
      return true;
    }
  );
});

test('4c. Extension context invalidated during SW fallback immediately throws Chinese reload error', async (t) => {
  const { engine, fetchCalls } = createEngineEnv(t, {
    fetchImpl: async (url) => {
      if (url.includes('/lang-zh-Hans.')) return makeResponse({ ok: true, url, body: '/* lang */' });
      throw new TypeError('Failed to fetch');
    },
    sendMessage: (_msg, cb, runtimeObj) => {
      runtimeObj.lastError = { message: 'Extension context invalidated.' };
      cb(undefined);
      runtimeObj.lastError = null;
    },
  });

  await assert.rejects(
    () => engine.ensure(),
    (err) => {
      assert.match(err.message, /请刷新游戏页面/);
      return true;
    }
  );
  // Short-circuits after the first candidate instead of trying all 4 candidates
  assert.equal(fetchCalls.filter((c) => c.url.includes('/app.')).length, 1);
});

test('script discovery ignores third-party resources and query-string lookalikes, even when listed last', async (t) => {
  const { engine, fetchCalls } = createEngineEnv(t, {
    scripts: [
      { src: APP_URL }, { src: LANG_URL },
      { src: 'https://example.org/bundle/app.f00.js' },
      { src: LANG_URL + '?next=/bundle/app.baad.js' },
      { src: 'https://user@pokecatch-online.app/bundle/app.f00d.js' },
    ],
  });
  const info = await engine.ensure();
  assert.equal(info.bundle, 'app.abcd1234.js');
  assert.equal(engine.bundleName(), info.bundle);
  assert.equal(fetchCalls[0].url, APP_URL);
});

test('neither fetch nor SW may return another valid bundle under the requested filename', async (t) => {
  const fetchImpl = async url => makeResponse({
    url: url.includes('/app.') ? PAGES_ORIGIN + '/bundle/app.deadbeef.js' : url,
    body: FAKE_BUNDLE,
  });
  const { engine } = createEngineEnv(t, { fetchImpl });
  await assert.rejects(engine.ensure(), /重定向/);
  const bg = createBackgroundEnv(t, { fetchImpl });
  const { response } = await bg.dispatchMessage({ type: 'pcc-fetch-game', url: APP_URL },
    { id: bg.chrome.runtime.id, frameId: 0, origin: APP_ORIGIN, tab: { id: 1, url: APP_ORIGIN } });
  assert.equal(response.ok, false);
  assert.match(response.error, /重定向/);
});

test('context invalidation during optional language discovery is never swallowed', async (t) => {
  for (const scripts of [[{ src: APP_URL }], [{ src: APP_URL }, { src: LANG_URL }]]) {
    const { engine } = createEngineEnv(t, {
      scripts,
      fetchImpl: async url => {
        if (url === APP_URL) return makeResponse({ url, body: FAKE_BUNDLE });
        throw new TypeError('Failed to fetch');
      },
      sendMessage: () => { throw new Error('Extension context invalidated'); },
    });
    await assert.rejects(engine.ensure(), /请刷新游戏页面/);
  }
});

test('cancelled load and clock sync retry without poisoning the last successful save or clock', async (t) => {
  let loads = 0, clocks = 0, offset = 1000;
  const { engine, w } = createEngineEnv(t, {
    onCommand({ cmd }) {
      if (cmd === 'load') return { cancelled: ++loads === 1 };
      if (cmd === 'clock') return { cancelled: ++clocks === 1 };
      return {};
    },
  });
  w.PCC.save = { serial: 1, raw: '{"mons":[]}', read: () => ({ mons: [] }) };
  w.PCC.clockOffset = () => offset;
  await assert.rejects(engine.sync(), /取消/);
  await Promise.all([engine.sync(), engine.sync()]);
  await engine.sync();
  assert.equal(loads, 2);
  assert.equal(engine.clockSent, 1000);
  offset = 0;
  await assert.rejects(engine.sync(), /取消/);
  assert.equal(engine.clockSent, 1000);
  await engine.sync();
  await engine.sync();
  assert.equal(clocks, 2);
  assert.equal(engine.clockSent, 0);
  w.PCC.save.raw = null;
  await assert.rejects(engine.sync(), /存档/);
});

/* ============================================================================
 * 5. Chrome Extension mobile/narrow viewport prefers iframe before worker
 * ============================================================================ */
test('5a. Chrome Extension narrow/touch/mobile viewports prefer iframe before worker and avoid blob worker & local source fetches', async (t) => {
  const viewports = [
    {
      label: 'narrow window (innerWidth <= 820)',
      innerWidth: 720,
      navigator: { userAgent: 'Mozilla/5.0 Desktop', maxTouchPoints: 0 },
    },
    {
      label: 'touch device (maxTouchPoints > 0)',
      innerWidth: 1280,
      navigator: { userAgent: 'Mozilla/5.0 Desktop', maxTouchPoints: 5 },
    },
    {
      label: 'mobile phone (innerWidth <= 820 & maxTouchPoints > 0 & Mobile UA)',
      innerWidth: 390,
      navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile', maxTouchPoints: 5 },
    },
  ];

  for (const vp of viewports) {
    const { engine, transportAttempts, workerCalls, fetchCalls } = createEngineEnv(t, {
      innerWidth: vp.innerWidth,
      navigator: vp.navigator,
      succeedTransport: 'iframe',
    });

    const info = await engine.ensure();
    assert.equal(info.version, 'test-iframe', vp.label);
    assert.equal(engine.transport, 'iframe', vp.label);
    assert.deepEqual(transportAttempts, ['iframe'], vp.label + ' must try iframe first');
    assert.equal(workerCalls.length, 0, vp.label + ' must not touch CSP-blocked blob Worker');
    assert.equal(
      fetchCalls.filter((c) => c.url.includes('/sandbox/')).length,
      0,
      vp.label + ' must not fetch sandbox/*.js when native iframe succeeds'
    );
  }
});

test('5b. Chrome Extension mobile fallback order tries iframe -> worker -> srcdoc -> inline when earlier transports fail', async (t) => {
  const envSrcdoc = createEngineEnv(t, {
    innerWidth: 390,
    navigator: { userAgent: 'Android Mobile', maxTouchPoints: 5 },
    succeedTransport: 'srcdoc',
    workerShouldThrow: true,
  });
  const infoSrcdoc = await envSrcdoc.engine.ensure();
  assert.equal(infoSrcdoc.version, 'test-srcdoc');
  assert.equal(envSrcdoc.engine.transport, 'srcdoc');
  assert.deepEqual(envSrcdoc.transportAttempts, ['iframe', 'worker', 'srcdoc']);

  const envInline = createEngineEnv(t, {
    innerWidth: 390,
    navigator: { userAgent: 'Android Mobile', maxTouchPoints: 5 },
    succeedTransport: 'inline',
    workerShouldThrow: true,
    iframeError: true,
    srcdocError: true,
  });
  const infoInline = await envInline.engine.ensure();
  assert.equal(infoInline.version, 'inline-ok');
  assert.equal(envInline.engine.transport, 'inline');
  assert.deepEqual(envInline.transportAttempts, ['iframe', 'worker', 'srcdoc']);
});

test('5c. Userscript mode (with __PCC_US_ENGINE_LOADER__) preserves worker-first transport order', async (t) => {
  const { engine, transportAttempts } = createEngineEnv(t, {
    innerWidth: 390,
    navigator: { userAgent: 'Android Mobile', maxTouchPoints: 5 },
    userscriptLoader: async () => ['/* us engine */'],
    succeedTransport: 'worker',
    workerShouldThrow: false,
  });

  const info = await engine.ensure();
  assert.equal(info.version, 'test-worker');
  assert.equal(engine.transport, 'worker');
  assert.deepEqual(transportAttempts, ['worker']);
});

test('5d. Userscript under strict CSP boots via companion panel transport and auto-disposes on disconnect', async (t) => {
  let panelOpen = true;
  let disposedTokens = [];
  let triggerGone = null;
  const panelEngine = {
    available: () => panelOpen,
    connect(token, _mobile, sources, port2, onGone) {
      assert.ok(token);
      assert.deepEqual(sources, ['/* us engine */']);
      triggerGone = onGone;
      port2.onmessage = (event) => {
        const msg = event.data || {};
        if (msg.cmd === 'boot') {
          port2.postMessage({ id: msg.id, ok: true, result: { version: 'test-panel', bundle: msg.args.bundle } });
        }
      };
      port2.postMessage({ hello: 1 });
    },
    dispose(token) { disposedTokens.push(token); },
  };
  const { engine, transportAttempts } = createEngineEnv(t, {
    userscriptLoader: async () => ['/* us engine */'],
    panelEngine,
    succeedTransport: 'none',
    workerShouldThrow: true,
    srcdocError: true,
    iframeError: true,
  });

  const info = await engine.ensure();
  assert.equal(info.version, 'test-panel');
  assert.equal(engine.transport, 'panel');
  assert.deepEqual(transportAttempts, ['worker'], 'must switch to panel immediately after worker CSP block without trying srcdoc/iframe');

  // Closing the companion popup invalidates the active panel engine session cleanly.
  panelOpen = false;
  triggerGone(new Error('伴侣窗口已关闭'));
  assert.equal(engine.status, 'idle');
  assert.equal(engine.transport, '');
  assert.equal(disposedTokens.length, 1);
});

test('5e. Userscript strict CSP without open companion panel gives actionable popup guidance', async (t) => {
  const panelEngine = {
    available: () => false,
    connect() { throw new Error('should not connect when unavailable'); },
    dispose() {},
  };
  const env = createEngineEnv(t, {
    userscriptLoader: async () => ['throw new EvalError("unsafe-eval blocked by CSP");'],
    panelEngine,
    succeedTransport: 'none',
    workerShouldThrow: true,
    srcdocError: true,
    iframeError: true,
  });
  await assert.rejects(
    env.engine.ensure(),
    /当前游戏页 CSP 限制了页内引擎.*在新窗口打开全能助手/
  );
});

test('5f. Chrome Extension preserves real iframe error instead of masking behind CSP worker/srcdoc errors', async (t) => {
  const env = createEngineEnv(t, {
    succeedTransport: 'none',
    iframeError: true,
    workerShouldThrow: true,
    srcdocError: true,
  });
  const origAppend = env.w.document.documentElement.appendChild;
  env.w.document.documentElement.appendChild = (host) => {
    const frame = host.child;
    if (frame.srcdoc) {
      env.w.document.dispatchEvent({ type: 'securitypolicyviolation', effectiveDirective: 'script-src', blockedURI: 'inline' });
      return;
    }
    origAppend(host);
  };
  await assert.rejects(env.engine.ensure(), /引擎沙盒加载失败/);
});

test('5g. Manual underground planner.compute resets failed engine cooldown/maxTries before ensuring engine', async () => {
  const underPlanSrc = read('allinone/src/under-plan.js');
  let resetCalls = 0;
  let ensureCalls = 0;
  const fakeEngine = {
    supported: true,
    status: 'failed',
    tries: 4,
    maxTries: 4,
    retryAt: Date.now() + 600000,
    error: 'old transient error',
    reset() {
      resetCalls++;
      this.tries = 0;
      this.retryAt = 0;
      this.status = 'idle';
    },
    async ensure() {
      ensureCalls++;
      if (this.status === 'failed') throw new Error('locked in cooldown');
      this.status = 'ready';
      return { version: '0.6.41' };
    },
    async sync() {},
    async call() { return { ok: false, why: 'test-stop' }; },
  };
  const win = {
    PCC: {
      util: { arr: x => Array.isArray(x) ? x : [], num: (v, d) => (Number.isFinite(+v) ? +v : d), esc: s => String(s ?? ''), span: () => '1m' },
      data: { under: { themes: [], slots: 4, perDay: 10 }, species: {}, items: {}, plateNames: {} },
      dex: { name: id => '#' + id, baseOf: id => id },
      store: { get: (_k, d) => d, set() {}, putMany() {}, ready: Promise.resolve() },
      ui: { actions: {}, render() {}, section() {}, toast() {}, onChange() {}, onClick() {} },
      views: {},
      app: { save: { under: { slots: [], next: ['volcanic'], day: '2027-01-01', n: 0 }, mons: [] }, faults59: {} },
      save: { read: () => win.PCC.app.save },
      now: () => Date.now(),
      parisDay: () => '2027-01-01',
      engine: fakeEngine,
      floorReview: { mode: () => true, count: () => 4, workers: () => 1, timeRule: () => ({ mode: 'off' }) },
      underground: {
        analyze: () => ({ ready: true, bays: [{ bay: 0, theme: 'volcanic', status: 'free' }], quota: { perDay: 10, sent: 0, starts: [1], used: {}, resetAt: Date.now() + 3600000 } }),
        quota: () => ({ perDay: 10, sent: 0, starts: [1], used: {}, resetAt: Date.now() + 3600000 }),
        nextRunIndex: () => 0,
      },
      friends: { loaded: () => false, offers: () => [], reason: () => null },
      pilot: { state: { active: false }, config: {} },
    },
    dispatchEvent() {},
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    setTimeout,
    clearTimeout,
    Date,
    Math,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    Set,
    Map,
    Error,
    Promise,
  };
  win.window = win.self = win.globalThis = win;
  vm.runInNewContext(underPlanSrc, win);
  await win.PCC.planner.compute({ useFriends: false });
  assert.equal(resetCalls, 1, 'manual planner.compute must reset failed engine state');
  assert.equal(ensureCalls, 1);
  assert.equal(fakeEngine.status, 'ready');
});
