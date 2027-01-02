const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const { createHash, webcrypto } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const entry = 'pokecatch-allinone.user.js';
const build = 'scripts/build-allinone-userscript.mjs';
const shim = 'allinone/gm-chrome-shim.js';
const panel = 'allinone/companion/sidepanel-us.html';
const bundle = 'allinone/runtime-us.js';
const base = 'https://leibnizxu-ship-it.github.io/Pokecatch-guide/';
const game = 'https://test.pokecatch-online.pages.dev/play';
const plain = x => JSON.parse(JSON.stringify(x));
const manifest = () => JSON.parse(read('allinone/manifest.json'));
const metadata = (code, key) => [...code.split('// ==/UserScript==')[0]
  .matchAll(new RegExp('^// @' + key + '\\s+(.+)$', 'gm'))].map(m => m[1].trim());

test('release metadata, complete MAIN sources, panel loading order and syntax', () => {
  const code = read(entry);
  const version = manifest().version;
  for (const [key, value] of Object.entries({
    name: "Poke'Catch 全能助手 AllInOne", namespace: 'https://github.com/leibnizxu-ship-it/Pokecatch-guide',
    version, updateURL: base + entry, downloadURL: base + entry, 'run-at': 'document-start',
    description: manifest().description, author: manifest().author, license: 'MIT'
  })) assert.deepEqual(metadata(code, key), [value]);
  assert.deepEqual(metadata(code, 'connect'), ['leibnizxu-ship-it.github.io', 'pokecatch-online.app',
    'pokecatch-online.netlify.app', 'pokecatch-online.pages.dev']);
  assert.deepEqual(metadata(code, 'match'), ['app', 'netlify.app', 'pages.dev'].flatMap(domain =>
    ['https://pokecatch-online.' + domain + '/*', 'https://*.pokecatch-online.' + domain + '/*']));
  assert.deepEqual(metadata(code, 'grant').sort(), ['GM_getValue', 'GM_setValue', 'GM_deleteValue',
    'GM_listValues', 'GM_xmlhttpRequest', 'GM_openInTab', 'GM_notification',
    'GM_registerMenuCommand', 'unsafeWindow'].sort());
  assert.ok(code.includes('Copyright (c) 2026 SeaL773'));
  assert.ok(code.includes(read('allinone/THIRD_PARTY_NOTICES.md')));
  assert.match(Buffer.from(read(panel)).subarray(0, 1024).toString(),
    /<head>\s*<meta charset="UTF-8">\s*<script src="\.\.\/gm-chrome-shim\.js\?v=/);
  assert.ok(read(panel).includes('sidepanel.js?v=' + version));
  const scripts = [];
  const context = {
    console, URL, URLSearchParams, crypto: webcrypto, location: new URL(game),
    document: {
      readyState: 'loading', createElement: () => ({ dataset: {}, remove() {} }),
      documentElement: { appendChild(el) { scripts.push(el.textContent); el.dataset.pccRan = '1'; } },
      addEventListener() {}
    },
    addEventListener() {}, GM_registerMenuCommand() {},
    GM_xmlhttpRequest() { scripts.push('network'); }
  };
  context.window = context.top = context.self = context.unsafeWindow = context;
  vm.runInNewContext(code, context);
  const main = scripts.slice(0, scripts.indexOf('network')).join('\n');
  let index = -1;
  assert.equal(manifest().content_scripts[0].js.length, 5);
  for (const file of manifest().content_scripts[0].js) {
    const pos = main.indexOf(read('allinone/' + file).trim());
    assert.ok(pos > index, file + ' must run synchronously in manifest order');
    index = pos;
  }
  for (const file of [entry, build, shim, bundle, 'allinone/background.js', 'allinone/companion/bg-companion.js']) {
    execFileSync(process.execPath, ['--check', path.join(root, file)]);
  }
});

test('isolated rebuild is reproducible, preserves shim and bumps without changing source', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcc-build-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true, maxRetries: 5}));
  for (const file of [build, shim, 'scripts/allinone-loader.js']) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), {recursive: true});
    fs.copyFileSync(path.join(root, file), path.join(dir, file));
  }
  const run = (source, ...args) => execFileSync(process.execPath, [build, ...args], {
    cwd:dir, encoding:'utf8', stdio:'pipe', env:{...process.env, PCC_ALLINONE_SOURCE:source}
  });
  const get = file => fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n');
  const original = manifest().version;
  const external = path.join(root, 'allinone');
  const log = run('nonexistent', '--source', external, '--version', original);
  assert.ok(log.includes(fs.realpathSync(external)));
  for (const file of [entry, shim, bundle, panel, 'allinone/engine-us.js']) assert.ok(get(file) === read(file), file);
  assert.ok(run().includes(fs.realpathSync(path.join(dir, 'allinone'))));
  for (const file of [entry, shim, bundle, panel, 'allinone/engine-us.js']) assert.ok(get(file) === read(file), file);
  assert.ok(run(external, '--version', '12.3.4').includes(fs.realpathSync(external)));
  for (const [part, version] of [['patch', '12.3.5'], ['minor', '12.4.0'], ['major', '13.0.0']]) {
    run(undefined, '--bump', part);
    assert.deepEqual(metadata(get(entry), 'version'), [version]);
    assert.equal(JSON.parse(get('allinone/manifest.json')).version, version);
    assert.ok(get(panel).includes('gm-chrome-shim.js?v=' + version));
  }
  assert.throws(() => run(undefined, '--version', 'bad'));
  assert.equal(manifest().version, original);
});

function environment() {
  const store = new Map([['unrelated', 9]]);
  const token = 'ab'.repeat(16);
  const frames = [];
  const opened = [];
  function realm(url) {
    const handlers = {};
    const env = {
      URL, URLSearchParams, console, crypto: webcrypto, structuredClone, location: new URL(url),
      setTimeout, clearTimeout, setInterval, clearInterval, document: {},
      addEventListener(name, fn) {
        const previous = handlers[name];
        handlers[name] = previous ? e => { previous(e); fn(e); } : fn;
      },
      open(url) { opened.push(url); }, handlers
    };
    env.window = env.self = env.top = env.parent = env;
    return vm.createContext(env);
  }
  const host = realm(game);
  const child = realm(base + panel + '?v=' + manifest().version + '#token=' + token);
  child.parent = host;
  child.document.referrer = game;
  child.document.currentScript = {dataset: {manifest: encodeURIComponent(JSON.stringify(manifest()))}};
  for (const [to, from] of [[host, child], [child, host]]) {
    to.postMessage = (data, origin) => {
      assert.equal(origin, to.location.origin);
      const event = {source: from, origin: from.location.origin, data: structuredClone(data)};
      frames.push(event);
      queueMicrotask(() => to.handlers.message(event));
    };
  }
  Object.assign(host, {
    GM_getValue: k => structuredClone(store.get(k)), GM_setValue: (k,v) => store.set(k, structuredClone(v)),
    GM_deleteValue: k => store.delete(k), GM_listValues: () => [...store.keys()]
  });
  vm.runInContext(read(shim), host);
  const bridge = host.createPccChrome({manifest: manifest(), channelToken: token, frame: () => child});
  return {host, child, bridge, chrome: bridge.chrome, store, frames, opened,
    connect() { vm.runInContext(read(shim), child); return child.chrome; }};
}

test('GM storage isolates keys, supports defaults, callbacks, removal, clear and change events', async () => {
  const {chrome, store} = environment();
  const local = chrome.storage.local;
  const seen = [];
  const listener = (delta, area) => seen.push([delta, area]);
  chrome.storage.onChanged.addListener(listener);
  await new Promise(done => local.set({a: 1, b: false}, done));
  assert.equal(store.get('pcc_us_:a'), 1);
  assert.deepEqual(plain(await local.get({b:true, c:3})), {b:false, c:3});
  await local.set({a: 2});
  await local.remove(['a', 'absent']);
  assert.deepEqual(plain(await local.get(null)), {b:false});
  await local.clear();
  assert.deepEqual(plain(seen), [[{a:{newValue:1}, b:{newValue:false}},'local'],
    [{a:{oldValue:1,newValue:2}},'local'], [{a:{oldValue:2}},'local'], [{b:{oldValue:false}},'local']]);
  chrome.storage.onChanged.removeListener(listener);
  await chrome.storage.session.set({session: true});
  assert.equal((await chrome.storage.session.get('session')).session, true);
  assert.equal(seen.length, 4);
  assert.deepEqual([...store], [['unrelated', 9]]);
});

test('runtime and tab dispatch handle synchronous and delayed replies, Promise and lastError', async () => {
  const {chrome, opened} = environment();
  const {runtime, tabs} = chrome;
  runtime.onMessage.addListener((m, sender, reply) => {
    if (m === 'sync') reply(sender.id);
    if (m === 'async') { setTimeout(() => reply(sender.tab.id), 5); return true; }
    if (m === 'promise') return Promise.resolve(7);
  });
  assert.equal(await runtime.sendMessage('sync'), runtime.id);
  assert.equal(await runtime.sendMessage('async'), 1);
  assert.equal(await new Promise(done => tabs.sendMessage(1, 'promise', done)), 7);
  assert.deepEqual(plain(await tabs.query({active:true})), [{id:1, active:true, url:game, windowId:1}]);
  assert.equal(runtime.getURL('/icons/avatar.jpg'), base + 'allinone/icons/avatar.jpg?v=' + manifest().version);
  assert.equal(runtime.getManifest().content_scripts.length, 2);
  await tabs.create({url:base});
  assert.deepEqual(opened, [base]);
  const error = await new Promise(done => tabs.sendMessage(9, {}, () => done(runtime.lastError?.message)));
  assert.ok(error);
  assert.equal(runtime.lastError, undefined);
});

test('tab URL filters match the current game only and updates cannot silently navigate', async () => {
  const {chrome:{tabs}, host} = environment();
  assert.deepEqual(plain(await tabs.query({url:base + '*'})), []);
  assert.deepEqual(plain(await tabs.query({url:[]})), []);
  assert.equal((await tabs.query({url:[base + '*', '*://*.pokecatch-online.pages.dev/pl*y']}))[0].url, game);
  assert.equal((await tabs.query({url:game})).length, 1);
  assert.equal((await tabs.query({url:'*pokecatch-online*play'})).length, 1);
  assert.equal((await tabs.query({url:'*play*play'})).length, 0);
  assert.equal((await tabs.query({url:game.replace('test.', 'testX')})).length, 0);
  host.location = new URL('https://pokecatch-online.app/play?a=1+2');
  assert.equal((await tabs.query({url:'https://*.pokecatch-online.app/*'})).length, 1);
  assert.equal((await tabs.query({url:host.location.href})).length, 1);
  assert.equal((await tabs.query({url:'https://pokecatch-online.app/play?a=*+2'})).length, 1);
  assert.equal((await tabs.query({url:'https://pokecatch-online.app/play?a=1+2*2'})).length, 0);
  assert.equal((await tabs.update(1, {url:host.location.href})).id, 1);
  await assert.rejects(tabs.update(1, {url:base}), /url/i);
});

test('tab creation prefers GM, returns unique tab ids and falls back to window.open', async () => {
  const {host, connect, opened} = environment();
  const {tabs} = connect();
  const calls = [];
  host.GM_openInTab = (...args) => calls.push(args);
  const tab = await tabs.create({url:base, active:false});
  assert.deepEqual(plain(calls), [[base, {active:false}]]);
  assert.deepEqual(opened, []);
  assert.ok(Number.isInteger(tab.id) && tab.id !== 1);
  assert.equal(tab.url, base);
  assert.equal(tab.active, false);
  delete host.GM_openInTab;
  const fallback = await tabs.create({url:base});
  assert.deepEqual(opened, [base]);
  assert.equal(fallback.active, true);
  assert.notEqual(fallback.id, tab.id);
  await assert.rejects(tabs.create({url:'javascript:void(0)'}), /Invalid tab URL/);
});

test('tabs.sendMessage reports missing receivers only when no listener accepts the message', async () => {
  const {chrome:{runtime, tabs}, connect} = environment();
  const message = 'Could not establish connection. Receiving end does not exist.';
  await assert.rejects(tabs.sendMessage(1, 'none'), {message});
  runtime.onMessage.addListener(() => false);
  const side = connect();
  const error = await new Promise(done => side.tabs.sendMessage(1, 'ignored', () => done(side.runtime.lastError)));
  assert.deepEqual(plain(error), {message});
  assert.equal(side.runtime.lastError, undefined);
  runtime.onMessage.addListener((m, from, reply) => {
    if (m === 'sync') reply();
    if (m === 'delayed') { queueMicrotask(() => reply(42)); return true; }
    if (m === 'promise') return Promise.resolve();
  });
  assert.equal(await tabs.sendMessage(1, 'sync'), undefined);
  assert.equal(await tabs.sendMessage(1, 'delayed'), 42);
  assert.equal(await tabs.sendMessage(1, 'promise'), undefined);
});

test('notifications support both overloads, prefer GM and route clicks by id', async () => {
  const {host, chrome:{notifications}} = environment();
  const calls = [], clicks = [];
  host.Notification = class { static permission = 'granted'; };
  host.GM_notification = options => calls.push(options);
  notifications.onClicked.addListener(id => clicks.push(id));
  const opts = {title:'Test', message:'Body', iconUrl:base + 'icon.png'};
  assert.equal(await new Promise(done => notifications.create('one', opts, done)), 'one');
  const autoId = await new Promise(done => notifications.create(opts, done));
  assert.ok(typeof autoId === 'string' && autoId.length > 0);
  assert.notEqual(await notifications.create(opts), autoId);
  assert.equal(calls.length, 3);
  assert.deepEqual(plain(calls[0]), {title:'Test', text:'Body', image:opts.iconUrl});
  calls[0].onclick();
  calls[1].onclick();
  assert.deepEqual(clicks, ['one', autoId]);
});

test('notifications report unavailable permission and use native notifications when granted', async () => {
  const {host, chrome:{notifications, runtime}} = environment();
  const opts = {title:'Test', message:'Body'};
  await assert.rejects(notifications.create(opts), /notification/i);
  let note;
  host.Notification = class {
    static permission = 'denied';
    constructor(title, options) { note = {title, ...options}; }
    close() { note.closed = true; }
  };
  const error = await new Promise(done => notifications.create('test', opts, () => done(runtime.lastError)));
  assert.match(error.message, /notification/i);
  assert.equal(runtime.lastError, undefined);
  host.Notification.permission = 'granted';
  assert.equal(await notifications.create('test', opts), 'test');
  assert.equal(note.body, opts.message);
  assert.equal(note.tag, 'test');
  assert.equal(await notifications.clear('test'), true);
  assert.ok(note.closed);
});

test('game message listeners cannot learn the token or forge a reply, request or change', async () => {
  const {host, child, connect, chrome, frames} = environment();
  const observed = [], messages = [], changes = [];
  host.addEventListener('message', e => observed.push(e.data));
  const side = connect();
  side.runtime.onMessage.addListener((m, from, reply) => { messages.push(m); reply('ok'); });
  side.storage.onChanged.addListener(delta => changes.push(delta));
  await side.storage.local.set({safe: 1});
  assert.equal(await chrome.runtime.sendMessage('real'), 'ok');
  const pending = side.storage.local.get('safe');
  await Promise.resolve(); // Parent has seen the request, but the real reply is still queued.
  const seq = observed.at(-1).seq;
  const stolen = observed.find(p => p.channelToken)?.channelToken;
  for (const auth of [{}, {channelToken:stolen || '0'.repeat(32)}]) {
    for (const packet of [
      {kind:'reply', seq, value:{safe:0}},
      {kind:'request', seq:999, method:'message', args:['forged', {}]},
      {kind:'change', delta:{forged:{}}, area:'local'}
    ]) child.handlers.message({isTrusted:true, origin:host.location.origin, source:host, data:{...packet, ...auth}});
  }
  assert.deepEqual(plain(await pending), {safe:1});
  assert.deepEqual(messages, ['real']);
  assert.deepEqual(plain(changes), [{safe:{newValue:1}}]);
  assert.deepEqual([...new Set(observed.map(p => p.kind))].sort(), ['ready','reply','request']);
  const token = new URLSearchParams(child.location.hash.slice(1)).get('token');
  assert.ok(observed.every(p => !Object.hasOwn(p, 'channelToken') && !JSON.stringify(p).includes(token)));
  const change = frames.find(e => e.data.kind === 'change');
  assert.equal(change.data.channelToken, token);
  for (const invalid of [{source:{}}, {origin:'https://example.org'}, {isTrusted:false}]) {
    child.handlers.message({...change, ...invalid});
  }
  assert.equal(changes.length, 1);
});

test('iframe routes both ways, shares changes once, refuses forged origin, token and source', async () => {
  const {connect, chrome, host, frames, store} = environment();
  const side = connect();
  const seen = [], local = [];
  side.storage.onChanged.addListener(d => seen.push(d));
  chrome.storage.onChanged.addListener(d => local.push(d));
  await side.storage.local.set({n: 1});
  const request = frames.find(e => JSON.stringify(e.data).includes('"n":1'));
  assert.ok(request);
  await chrome.storage.local.set({n: 2});
  assert.equal((await side.storage.local.get('n')).n, 2);
  assert.deepEqual(plain(seen), [{n:{newValue:1}}, {n:{oldValue:1,newValue:2}}]);
  assert.deepEqual(plain(local), plain(seen));
  for (const change of [{origin:'https://example.org'}, {source:{}}, {isTrusted:false},
    {data:{...request.data, channelToken:'ab'.repeat(16)}},
    {data:{...request.data, channelToken:'incorrect'}}]) {
    host.handlers.message({...request, ...change});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(store.get('pcc_us_:n'), 2);
  }
  chrome.runtime.onMessage.addListener((m, sender, reply) => {
    if (m === 'ask') { setTimeout(() => reply('answer'), 1); return true; }
  });
  assert.equal(await side.runtime.sendMessage('ask'), 'answer');
  assert.equal(await side.tabs.sendMessage(1, 'ask'), 'answer');
  assert.equal((await side.tabs.query({}))[0].url, game);
  side.runtime.onMessage.addListener((m,s,reply) => reply('side:' + m));
  assert.equal(await chrome.runtime.sendMessage('reverse'), 'side:reverse');
});

test('real background and companion share worker modules and respond to game and side panel', async () => {
  const {bridge, chrome, host, connect, opened} = environment();
  const timers = [];
  host.setInterval = host.setTimeout = fn => timers.push(fn);
  const modules = vm.runInContext(read(bundle), host);
  const worker = bridge.startBackground(modules);
  assert.ok(worker.PcgTeamSolver && worker.PcgCompanionBackground);
  assert.equal(await chrome.runtime.sendMessage({type:'pcc-watchdog'}), true);
  const session = await chrome.runtime.sendMessage({type:'pcc-session46', op:'hold', on:true});
  assert.ok(session.token && session.held);
  const side = connect();
  const response = await side.runtime.sendMessage({type:'PCG_GET_QOL_PREFS'});
  assert.equal(response.ok, true);
  const guide = await side.runtime.sendMessage({type:'PCG_OPEN_GUIDE', payload:{route:'offline'}});
  assert.equal(guide.reused, false);
  assert.ok(guide.ok && guide.tabId !== 1);
  assert.deepEqual(opened, [base + '#offline']);
});

const {launch} = require('./allinone-launch');

test('complete MAIN, worker and idle startup, lazy panel, menu and Alt+P work together', {timeout:5000}, async () => {
  const env = launch();
  await Promise.resolve();
  assert.ok(env.drawer.hidden);
  assert.equal(env.drawer.children.length, 0);
  env.menu();
  await env.done;
  assert.deepEqual(env.failures, []);
  const [frame] = env.drawer.children;
  assert.ok(frame.src.startsWith(base + panel + '?v=' + manifest().version));
  assert.match(frame.src, /#token=[a-f0-9]{32}$/);
  assert.equal(env.win.chrome, undefined);
  assert.equal(env.win.PCC, undefined);
  env.win.dispatchEvent({type:'keydown', altKey:true, code:'KeyP', preventDefault() {}});
  assert.ok(env.drawer.hidden);
  env.menu();
  assert.equal(env.drawer.children[0], frame);
});

test('blocked MAIN fallback warns and still starts the worker, content and panel', {timeout:5000}, async () => {
  const env = launch({blockMain:true});
  env.menu();
  await env.done;
  assert.match(env.warnings.join(' '), /CSP blocked MAIN/);
  assert.deepEqual(env.failures, []);
  assert.match(env.drawer.children[0].src, /#token=[a-f0-9]{32}$/);
});

test('modified runtime fails closed before execution', async () => {
  const env = launch({corrupt:true});
  await env.done;
  assert.match(env.failures.join(' '), /资源版本不匹配/);
  assert.equal(env.drawer.children.length, 0);
});

function strictCspSandbox({preload = true, mutatePreload = null, gameUrl = 'https://pokecatch-online.app/play', separatePage = false} = {}) {
  const requests = [], events = {}, docEvents = {}, failures = [], warnings = [], store = new Map(), openedPopups = [];
  const noop = () => {};
  let menu, drawer, complete;
  const done = new Promise(resolve => { complete = resolve; });
  function element(tag) {
    const elEvents = {};
    const el = {
      tagName: tag, dataset: {}, children: [], style: {setProperty: noop, removeProperty: noop},
      classList: {toggle: noop, add: noop, remove: noop, contains: () => false},
      getAttribute: () => null, hasAttribute: () => false, setAttribute: noop, removeAttribute: noop,
      append(...args) { this.children.push(...args); },
      replaceChildren(...args) { this.children = args; if (tag === 'section') complete(); },
      appendChild(node) { this.append(node); return node; },
      attachShadow: () => element('shadow'), remove: noop,
      addEventListener(name, fn) { (elEvents[name] ??= []).push(fn); },
      removeEventListener: noop,
      dispatchEvent(e) { for (const fn of elEvents[e.type] || []) fn(e); },
      click() { this.dispatchEvent({type: 'click'}); },
      querySelector: () => tag === 'shadow' ? element('panel') : null, querySelectorAll: () => [],
      getElementById: () => null, matches: () => false, closest: () => null, contains: () => false
    };
    if (tag === 'section' && !drawer) drawer = el;
    return el;
  }
  const document = {
    ...element('document'), readyState: 'complete', head: element('head'), body: element('body'),
    documentElement: element('html'), createElement: element, createElementNS: (ns, t) => element(t),
    createTextNode: element, scripts: [],
    addEventListener(name, fn) { (docEvents[name] ??= []).push(fn); },
    dispatchEvent(e) { for (const fn of docEvents[e.type] || []) fn(e); }
  };
  // Strict CSP blocks all inline <script> elements.
  document.documentElement.appendChild = () => {};
  const storage = {getItem: () => null, setItem: noop};
  const pageEvents = {};
  const pageRealm = separatePage ? vm.createContext({
    document, location: new URL(gameUrl), URL, URLSearchParams, Event, CustomEvent, localStorage: storage,
    sessionStorage: storage, setTimeout, clearTimeout,
    fetch: async () => ({ok: true, clone: () => ({json: async () => []})}),
    postMessage: noop,
    addEventListener(name, fn) { (pageEvents[name] ??= []).push(fn); },
    removeEventListener: noop,
    dispatchEvent(e) { for (const fn of pageEvents[e.type] || []) fn(e); }
  }, {codeGeneration: {strings: false, wasm: false}}) : null;
  if (pageRealm) {
    vm.runInContext('window = self = top = parent = globalThis;', pageRealm);
  }
  const cspEvalError = () => new EvalError(
    "Evaluating a string as JavaScript violates the following Content Security Policy directive because 'unsafe-eval' is not an allowed source of script"
  );
  const win = {
    document, location: new URL(gameUrl), URL, URLSearchParams, crypto: webcrypto, TextEncoder, TextDecoder,
    Event, CustomEvent, structuredClone, performance, localStorage: storage, sessionStorage: storage,
    navigator: {language: 'zh-CN'}, matchMedia: () => ({matches: false, addEventListener: noop}),
    MutationObserver: class { observe() {} disconnect() {} }, getComputedStyle: () => ({}),
    setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    requestAnimationFrame: noop, cancelAnimationFrame: noop, postMessage: noop, removeEventListener: noop,
    addEventListener(name, fn) { (events[name] ??= []).push(fn); },
    dispatchEvent(e) { for (const fn of events[e.type] || []) fn(e); },
    open(url, name, features) {
      const popup = {url, name, features, closed: false, focused: false, messages: [],
        focus() { this.focused = true; },
        postMessage(data, origin) { this.messages.push({data, origin}); }
      };
      openedPopups.push(popup);
      return popup;
    },
    console: {...console, warn(...args) { warnings.push(args.join(' ')); },
      error(...args) { failures.push(args.join(' ')); complete(); }},
    GM_listValues: () => [...store.keys()], GM_setValue: (k, v) => store.set(k, v),
    GM_getValue: k => store.get(k), GM_deleteValue: k => store.delete(k),
    GM_registerMenuCommand: (label, fn) => { menu = fn; },
    GM_xmlhttpRequest(opts) {
      requests.push(opts.url);
      opts.onload({status: 200, responseText: read(bundle)});
    }
  };
  win.self = win.top = win.window = win.parent = win;
  win.unsafeWindow = pageRealm ? pageRealm.window : win;
  vm.createContext(win, {codeGeneration: {strings: false, wasm: false}});
  // Also override Function constructor explicitly to simulate browser CSP EvalError message while keeping genuine Function.prototype.
  const winFnProto = vm.runInContext('Function.prototype', win);
  win.Function = function() { throw cspEvalError(); };
  win.Function.prototype = winFnProto;
  if (pageRealm) {
    const pageFnProto = vm.runInContext('Function.prototype', pageRealm);
    pageRealm.window.Function = function() { throw cspEvalError(); };
    pageRealm.window.Function.prototype = pageFnProto;
  }
  if (preload) {
    vm.runInContext(read(bundle), win);
    if (mutatePreload) mutatePreload(win);
  }
  const code = read(entry)
    .replace('return {chrome, startBackground, startContent, setPanelVisible};',
      'window.testBridge = {chrome, get worker() { return worker; }, content}; return {chrome, startBackground, startContent, setPanelVisible};')
    .replace('bridge.startContent(modules);', 'bridge.startContent(modules); window.testStarted = true;');
  vm.runInContext(code, win);
  return {win, page: pageRealm ? pageRealm.window : win, pageRealm, document, done, requests, failures, warnings, openedPopups,
    menu, get drawer() { return drawer; }};
}

test('strict CSP zero-eval: @require metadata, precompiled cross-realm MAIN hooks, worker/content boot & executeScript', {timeout: 5000}, async () => {
  const code = read(entry);
  const version = manifest().version;
  const runtimeHash = createHash('sha256').update(read(bundle)).digest('hex');
  assert.deepEqual(metadata(code, 'require'), [base + bundle + '?v=' + version + '&h=' + runtimeHash.slice(0, 8)]);
  assert.ok(code.includes('"' + runtimeHash + '"'), 'loader must pin the complete runtime SHA-256');

  // Separate page realm verifies cross-realm Object.freeze & Array.prototype.filter hooks work under strict CSP.
  const env = strictCspSandbox({preload: true, separatePage: true});
  assert.notEqual(env.page.Object, env.win.window.Object, 'page realm must have a distinct Object');
  assert.notEqual(env.page.Array, env.win.window.Array, 'page realm must have a distinct Array');
  env.menu();
  await env.done;
  assert.deepEqual(env.failures, []);
  assert.deepEqual(env.warnings, []);
  assert.equal(env.requests.length, 0, '@require boot must perform zero GM_xmlhttpRequest calls');
  assert.equal(env.win.__PCC_US_RUNTIME__, undefined, 'temporary runtime global must be cleaned up');
  assert.equal(env.win.testStarted, true);

  // Verify MAIN hooks installed directly onto the separate page realm with zero eval / zero inline <script>.
  assert.equal(env.page.__PCC_FRIENDS_BRIDGE_INSTALLED__, true);
  assert.equal(env.page.__PCG_EXP_BRIDGE_INSTALLED__, true);
  assert.equal(env.page.__PCG_PBF_MAIN_BRIDGE__, true);
  assert.equal(typeof env.page.__pccTravel21, 'function');
  assert.equal(env.page.chrome, undefined);
  assert.equal(env.page.PCC, undefined);

  // Verify ns-bridge hooked page.Object.freeze (not sandbox Object.freeze).
  let probedStatus = null;
  env.document.addEventListener('pcc:status', e => { probedStatus = JSON.parse(e.detail); });
  vm.runInContext('Object.freeze({Game:{S:{}}, STORY:{}, Adventure:{}, WEATHER:{}, CONFIG:{SOLO:true}})', env.pageRealm);
  env.document.dispatchEvent(new CustomEvent('pcc:probe'));
  assert.equal(probedStatus?.ready, true);

  // Verify qol-pbf-main-bridge hooked page.Array.prototype.filter (not sandbox Array.prototype.filter).
  env.page.dispatchEvent({type: 'pcg-pbf-filter-sync', detail: {pcExtActive: true, pcExtUids: ['b']}});
  const filtered = vm.runInContext(
    'const pc = {famHit: () => true, tierOf: () => 1}; [{uid:"a",id:1},{uid:"b",id:4}].filter(m => pc.famHit(m) && pc.tierOf(m)).map(m => m.uid).join(",")',
    env.pageRealm
  );
  assert.equal(filtered, 'b');

  // Verify chrome.scripting.executeScript works under strict CSP without Function(),
  // forwarding worker lexical window proxy to content / MAIN page scope.
  const {chrome, worker, content} = env.win.testBridge;
  content.__PCC_STARTED__ = true;
  const probeFn = vm.runInContext('(function(flag) { return {started: Boolean(window.__PCC_STARTED__), flag}; })', env.win);
  // Simulate worker-scoped callback (like bg-companion.js probeContentRuntimeInTab & PCC21_FAST).
  const workerProbe = (function(window) {
    return () => ({started: Boolean(window.__PCC_STARTED__), sync: Boolean(window.PcgContentSync)});
  })(worker);
  const [{result: isoRes}] = await chrome.scripting.executeScript({target: {tabId: 1}, func: workerProbe});
  assert.equal(isoRes.started, true);
  assert.equal(isoRes.sync, true);
  assert.equal((await chrome.scripting.executeScript({target: {tabId: 1}, func: probeFn, args: ['ok']}))[0].result.flag, 'ok');

  let travelArgs = null;
  env.page.__pccTravel21Test = (ch, restart, from) => { travelArgs = [ch, restart, from]; return true; };
  const workerMain = (function(window) {
    return (ch, restart, from) => window.__pccTravel21Test?.(ch, restart, from) === true;
  })(worker);
  const [{result: mainRes}] = await chrome.scripting.executeScript({
    target: {tabId: 1}, world: 'MAIN', func: workerMain, args: [3, false, 2]
  });
  assert.equal(mainRes, true);
  assert.deepEqual(travelArgs, [3, false, 2]);
  // Worker proxy must not keep forwarding to page after executeScript finishes.
  assert.equal(worker.__pccTravel21Test, undefined);
});

test('strict CSP zero-eval: tampered @require tag/version or missing @require fails closed without executing poisoned modules', {timeout: 5000}, async () => {
  for (const kind of ['tag', 'version', 'missing']) {
    let poisonedRan = false;
    const env = strictCspSandbox({
      preload: kind !== 'missing',
      mutatePreload: kind === 'missing' ? null : w => {
        if (kind === 'tag') w.__PCC_US_RUNTIME__.tag = '0000000000000000';
        if (kind === 'version') w.__PCC_US_RUNTIME__.version = '0.0.1';
        w.__PCC_US_RUNTIME__.modules = {
          'background.js'() { poisonedRan = true; }
        };
      }
    });
    await env.done;
    assert.equal(poisonedRan, false, kind + ': tampered @require modules must never execute');
    assert.equal(env.win.__PCC_US_RUNTIME__, undefined, kind + ': stale runtime global must be deleted');
    assert.equal(env.win.testStarted, undefined, kind + ': must fail closed under strict CSP');
    assert.equal(env.drawer.children.length, 0);
    assert.match(env.failures.join(' '), /@require/);
  }
});

test('strict CSP frame-src fallback opens standalone window and bridges over window.opener', {timeout: 5000}, async () => {
  const env = strictCspSandbox({preload: true});
  env.menu();
  await env.done;
  assert.equal(env.drawer.children[0].tagName, 'iframe');

  // Simulate pokecatch-online.app CSP frame-src blocking github.io sidepanel iframe.
  env.document.dispatchEvent({
    type: 'securitypolicyviolation',
    effectiveDirective: 'frame-src',
    violatedDirective: 'frame-src',
    blockedURI: base + panel
  });
  const card = env.drawer.children[0];
  assert.equal(card.className, 'pcc-csp-card');
  const btn = card.children.find(c => c.tagName === 'button');
  assert.ok(btn);
  btn.click();
  assert.equal(env.openedPopups.length, 1);
  const popup = env.openedPopups[0];
  assert.equal(popup.name, '_blank', 'independent game tabs must not reuse a different opener');
  assert.ok(popup.url.startsWith(base + panel + '?v=' + manifest().version + '#token='));
  assert.ok(popup.url.includes('&origin=' + encodeURIComponent('https://pokecatch-online.app')));

  // Verify gm-chrome-shim.js inside standalone window connects via window.opener (even without document.referrer).
  const store = new Map();
  const hostHandlers = {};
  const host = vm.createContext({
    URL, URLSearchParams, console, crypto: webcrypto, structuredClone,
    location: new URL('https://pokecatch-online.app/play'),
    setTimeout, clearTimeout, document: {},
    addEventListener(name, fn) { (hostHandlers[name] ??= []).push(fn); },
    GM_getValue: k => structuredClone(store.get(k)),
    GM_setValue: (k, v) => store.set(k, structuredClone(v)),
    GM_deleteValue: k => store.delete(k),
    GM_listValues: () => [...store.keys()]
  });
  host.window = host.self = host.top = host.parent = host;

  const childHandlers = {};
  const child = vm.createContext({
    URL, URLSearchParams, console, crypto: webcrypto, structuredClone,
    location: new URL(popup.url),
    setTimeout, clearTimeout,
    document: {referrer: '', currentScript: {dataset: {manifest: encodeURIComponent(JSON.stringify(manifest()))}}},
    addEventListener(name, fn) { (childHandlers[name] ??= []).push(fn); }
  });
  child.window = child.self = child.top = child.parent = child;
  child.opener = host;

  host.postMessage = (data, origin) => {
    assert.equal(origin, host.location.origin);
    queueMicrotask(() => {
      for (const fn of hostHandlers.message || []) {
        fn({isTrusted: true, source: child, origin: child.location.origin, data: structuredClone(data)});
      }
    });
  };
  child.postMessage = (data, origin) => {
    assert.equal(origin, child.location.origin);
    queueMicrotask(() => {
      for (const fn of childHandlers.message || []) {
        fn({isTrusted: true, source: host, origin: host.location.origin, data: structuredClone(data)});
      }
    });
  };

  const token = new URLSearchParams(new URL(popup.url).hash.slice(1)).get('token');
  let readyFired = false;
  vm.runInContext(read(shim), host);
  const bridge = host.createPccChrome({
    manifest: manifest(), channelToken: token, frame: () => child, onPanelReady: () => { readyFired = true; }
  });
  vm.runInContext(read(shim), child);
  assert.ok(child.chrome, 'standalone window must initialize chrome shim via window.opener');
  await child.chrome.storage.local.set({cspOpenerOk: 42});
  assert.equal(readyFired, true);
  assert.equal((await bridge.chrome.storage.local.get('cspOpenerOk')).cspOpenerOk, 42);
  bridge.chrome.runtime.onMessage.addListener((m, from, reply) => { if (m === 'ping') reply('pong'); });
  assert.equal(await child.chrome.runtime.sendMessage('ping'), 'pong');
});

function updateCheckerSandbox({
  initialStore = {},
  remoteResponder = () => ({status: 200, responseText: '// ==UserScript==\n// @version      9.9.9\n// ==/UserScript==\n'}),
  hasGmOpenInTab = true,
  preload = true,
  corruptFetch = false,
  nowMs = 1_800_000_000_000
} = {}) {
  const store = new Map(Object.entries(initialStore));
  const updateRequests = [];
  const openedTabs = [];
  const windowOpened = [];
  const menus = new Map();
  const failures = [];
  const warnings = [];
  const timers = new Map();
  let timerSeq = 0;
  let now = nowMs;
  let shadowRoot = null;
  let drawer = null;
  const noop = () => {};

  function makeClassList(el) {
    const classes = new Set();
    const syncFromClassName = () => {
      classes.clear();
      for (const c of String(el._className || '').split(/\s+/)) if (c) classes.add(c);
    };
    const syncToClassName = () => { el._className = [...classes].join(' '); };
    return {
      add(...names) { syncFromClassName(); for (const n of names) if (n) classes.add(n); syncToClassName(); },
      remove(...names) { syncFromClassName(); for (const n of names) classes.delete(n); syncToClassName(); },
      toggle(name, force) {
        syncFromClassName();
        const next = force === undefined ? !classes.has(name) : Boolean(force);
        if (next) classes.add(name); else classes.delete(name);
        syncToClassName();
        return next;
      },
      contains(name) { syncFromClassName(); return classes.has(name); }
    };
  }

  function element(tag) {
    const elEvents = {};
    const el = {
      tagName: tag, _className: '', hidden: false, title: '', textContent: '', dataset: {}, children: [],
      style: {setProperty: noop, removeProperty: noop},
      get className() { return this._className; },
      set className(v) { this._className = String(v || ''); },
      getAttribute: () => null, hasAttribute: () => false, setAttribute: noop, removeAttribute: noop,
      append(...args) { this.children.push(...args); },
      replaceChildren(...args) { this.children = args; },
      appendChild(node) { this.append(node); return node; },
      attachShadow() {
        const sr = element('shadow');
        if (this.id === 'pcc-allinone-us-host') shadowRoot = sr;
        return sr;
      },
      remove: noop,
      addEventListener(name, fn) { (elEvents[name] ??= []).push(fn); },
      removeEventListener: noop,
      dispatchEvent(e) { for (const fn of elEvents[e.type] || []) fn(e); },
      click() { this.dispatchEvent({type: 'click'}); },
      querySelector: () => tag === 'shadow' ? element('panel') : null, querySelectorAll: () => [],
      getElementById: () => null, matches: () => false, closest: () => null, contains: () => false
    };
    el.classList = makeClassList(el);
    if (tag === 'section' && !drawer) drawer = el;
    return el;
  }

  function findByClass(node, cls) {
    if (!node) return null;
    if (node.classList?.contains(cls)) return node;
    for (const child of node.children || []) {
      const hit = findByClass(child, cls);
      if (hit) return hit;
    }
    return null;
  }

  const document = {
    ...element('document'), readyState: 'complete', head: element('head'), body: element('body'),
    documentElement: element('html'), createElement: element, createElementNS: (ns, t) => element(t),
    createTextNode: element, scripts: []
  };
  document.documentElement.appendChild = () => {};
  const storage = {getItem: () => null, setItem: noop};
  const FakeDate = class extends Date { static now() { return now; } };
  const events = {};
  const win = {
    document, location: new URL('https://pokecatch-online.app/play'), URL, URLSearchParams,
    crypto: webcrypto, TextEncoder, TextDecoder, Event, CustomEvent, structuredClone, performance,
    localStorage: storage, sessionStorage: storage, navigator: {language: 'zh-CN'},
    matchMedia: () => ({matches: false, addEventListener: noop}),
    MutationObserver: class { observe() {} disconnect() {} }, getComputedStyle: () => ({}),
    Date: FakeDate,
    setTimeout(fn, ms = 0) {
      const id = ++timerSeq;
      timers.set(id, {fn, at: now + Math.max(0, Number(ms) || 0), ms: Number(ms) || 0});
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    setInterval: noop, clearInterval: noop,
    requestAnimationFrame: noop, cancelAnimationFrame: noop, postMessage: noop, removeEventListener: noop,
    addEventListener(name, fn) { (events[name] ??= []).push(fn); },
    dispatchEvent(e) { for (const fn of events[e.type] || []) fn(e); },
    open(...args) { windowOpened.push(args); return null; },
    console: {...console, warn(...args) { warnings.push(args.join(' ')); },
      error(...args) { failures.push(args.join(' ')); }},
    GM_listValues: () => [...store.keys()],
    GM_setValue: (k, v) => store.set(k, structuredClone(v)),
    GM_getValue: k => structuredClone(store.get(k)),
    GM_deleteValue: k => store.delete(k),
    GM_registerMenuCommand: (label, fn) => { menus.set(label, fn); },
    GM_xmlhttpRequest(opts) {
      if (opts.url.includes(entry)) {
        updateRequests.push(opts.url);
        const res = remoteResponder(opts);
        if (res === 'error') { opts.onerror?.(); return; }
        if (res === 'timeout') { opts.ontimeout?.(); return; }
        opts.onload(res);
        return;
      }
      if (opts.url.includes('runtime-us.js')) {
        opts.onload({status: 200, responseText: read(bundle) + (corruptFetch ? '\n// corrupt' : '')});
        return;
      }
      opts.onerror?.();
    }
  };
  if (hasGmOpenInTab) {
    win.GM_openInTab = (...args) => openedTabs.push(args);
  }
  win.self = win.top = win.window = win.parent = win.unsafeWindow = win;
  vm.createContext(win, {codeGeneration: {strings: false, wasm: false}});
  if (preload) {
    vm.runInContext(read(bundle), win);
  }
  const code = read(entry).replace('bridge.startContent(modules);', 'bridge.startContent(modules); window.testStarted = true;');
  vm.runInContext(code, win);

  async function flushMicrotasks() {
    for (let i = 0; i < 8; i++) await Promise.resolve();
  }
  async function advance(ms) {
    await flushMicrotasks();
    const end = now + ms;
    while (true) {
      let next = null;
      for (const [id, t] of timers) {
        if (t.at <= end && (!next || t.at < next[1].at)) next = [id, t];
      }
      if (!next) break;
      const [id, t] = next;
      now = t.at;
      timers.delete(id);
      t.fn();
      await flushMicrotasks();
    }
    now = end;
    await flushMicrotasks();
  }

  return {
    win, store, updateRequests, openedTabs, windowOpened, menus, failures, warnings, timers,
    get shadow() { return shadowRoot; },
    get drawer() { return drawer; },
    find: cls => findByClass(shadowRoot, cls),
    advance, flushMicrotasks
  };
}

test('a silent iframe timeout while the drawer is hidden still offers standalone fallback on reopen', async () => {
  const env = updateCheckerSandbox();
  await env.flushMicrotasks();
  const toggle = env.menus.get('切换全能助手侧栏 (Alt+P)');
  toggle();
  assert.equal(env.drawer.children[0].tagName, 'iframe');
  toggle();
  await env.advance(3600);
  toggle();
  assert.ok(env.find('pcc-csp-btn'));
});

test('update checker semver comparison handles multi-digit segments and invalid inputs', () => {
  const ctx = {};
  vm.runInNewContext(read('scripts/allinone-loader.js'), ctx);
  assert.equal(ctx.isNewerVersion('2.2.10', '2.2.5'), true);
  assert.equal(ctx.isNewerVersion('2.3.0', '2.2.99'), true);
  assert.equal(ctx.isNewerVersion('3.0.0', '2.99.99'), true);
  assert.equal(ctx.isNewerVersion('2.2.5', '2.2.5'), false);
  assert.equal(ctx.isNewerVersion('2.2.4', '2.2.5'), false);
  assert.equal(ctx.isNewerVersion('1.9.99', '2.0.0'), false);
  assert.equal(ctx.isNewerVersion('invalid', '2.2.5'), false);
  assert.equal(ctx.isNewerVersion('', '2.2.5'), false);
  assert.equal(ctx.isNewerVersion(null, '2.2.5'), false);
});

test('update checker renders .pcc-update-bar and FAB .has-update on newer version, opens tab and persists dismiss', async () => {
  const cur = manifest().version;
  const env = updateCheckerSandbox({
    remoteResponder: () => ({status: 200, responseText: '// ==UserScript==\n// @version      9.8.7\n// ==/UserScript==\n'})
  });
  await env.flushMicrotasks();
  assert.equal(env.win.testStarted, true);
  assert.equal(env.updateRequests.length, 0, 'auto check waits for 1500ms delay');

  await env.advance(1500);
  assert.equal(env.updateRequests.length, 1);
  assert.ok(env.updateRequests[0].startsWith(base + entry + '?t='));

  const bar = env.find('pcc-update-bar');
  const msg = env.find('pcc-update-msg');
  const fab = env.find('pcc-fab');
  const nowBtn = env.find('pcc-update-now');
  const dismissBtn = env.find('pcc-update-dismiss');
  assert.ok(bar && msg && fab && nowBtn && dismissBtn);
  assert.equal(bar.hidden, false);
  assert.equal(msg.textContent, `发现新版 v9.8.7（当前 v${cur}）`);
  assert.equal(fab.classList.contains('has-update'), true);
  assert.ok(fab.title.includes('· 有新版 v9.8.7'));

  nowBtn.click();
  assert.deepEqual(plain(env.openedTabs), [[base + entry, {active: true}]]);

  dismissBtn.click();
  assert.equal(bar.hidden, true);
  assert.equal(fab.classList.contains('has-update'), false);
  assert.equal(fab.title.includes('有新版'), false);
  const saved = env.store.get('pcc_us_:update_check');
  assert.equal(saved.latestVersion, '9.8.7');
  assert.equal(saved.dismissedVersion, '9.8.7');
  assert.ok(Number.isFinite(saved.checkedAt) && saved.checkedAt > 0);
  assert.deepEqual(env.failures, []);

  // Fallback to window.open when GM_openInTab is absent.
  const fallbackEnv = updateCheckerSandbox({
    hasGmOpenInTab: false,
    initialStore: {'pcc_us_:update_check': {checkedAt: 1_800_000_000_000 - 1000, latestVersion: '9.8.7', dismissedVersion: ''}}
  });
  await fallbackEnv.flushMicrotasks();
  assert.equal(fallbackEnv.updateRequests.length, 0, 'cached newer version shows immediately without network');
  assert.equal(fallbackEnv.find('pcc-update-bar').hidden, false);
  fallbackEnv.find('pcc-update-now').click();
  assert.deepEqual(plain(fallbackEnv.windowOpened), [[base + entry, '_blank', 'noopener']]);
});

test('update checker enforces 6-hour throttle and ignores @version beyond first 4 KB', async () => {
  const nowMs = 1_800_000_000_000;
  // Within 6h window: zero timer scheduled and zero network request.
  const throttled = updateCheckerSandbox({
    nowMs,
    initialStore: {'pcc_us_:update_check': {checkedAt: nowMs - 2 * 3600 * 1000, latestVersion: manifest().version, dismissedVersion: ''}}
  });
  await throttled.flushMicrotasks();
  await throttled.advance(10000);
  assert.equal(throttled.updateRequests.length, 0);
  assert.equal(throttled.find('pcc-update-bar').hidden, true);

  // Past 6h window with @version only after 4 KB: safely ignored without error.
  const past4kb = updateCheckerSandbox({
    nowMs,
    initialStore: {'pcc_us_:update_check': {checkedAt: nowMs - 7 * 3600 * 1000, latestVersion: '', dismissedVersion: ''}},
    remoteResponder: () => ({status: 200, responseText: 'a'.repeat(4200) + '\n// @version      9.9.9\n'})
  });
  await past4kb.advance(1500);
  assert.equal(past4kb.updateRequests.length, 1);
  assert.equal(past4kb.find('pcc-update-bar').hidden, true);
  assert.deepEqual(past4kb.failures, []);
});

test('menu command 检查全能助手更新 bypasses throttle/dismiss and shows banner or 3s toast', async () => {
  const cur = manifest().version;
  const nowMs = 1_800_000_000_000;
  let mode = 'newer';
  const env = updateCheckerSandbox({
    nowMs,
    initialStore: {'pcc_us_:update_check': {checkedAt: nowMs - 60_000, latestVersion: '9.9.0', dismissedVersion: '9.9.0'}},
    remoteResponder: () => {
      if (mode === 'newer') return {status: 200, responseText: '// ==UserScript==\n// @version      9.9.0\n// ==/UserScript==\n'};
      if (mode === 'latest') return {status: 200, responseText: `// ==UserScript==\n// @version      ${cur}\n// ==/UserScript==\n`};
      return 'error';
    }
  });
  await env.flushMicrotasks();
  assert.equal(env.find('pcc-update-bar').hidden, true, 'dismissed version stays hidden on boot');
  assert.equal(env.drawer.hidden, true);
  const checkMenu = env.menus.get('检查全能助手更新');
  assert.equal(typeof checkMenu, 'function');

  // 1) Manual check finds newer version: bypasses 6h throttle & dismiss, opens drawer and shows bar.
  checkMenu();
  await env.flushMicrotasks();
  assert.equal(env.updateRequests.length, 1);
  assert.equal(env.find('pcc-update-bar').hidden, false);
  assert.equal(env.drawer.hidden, false);
  assert.equal(env.store.get('pcc_us_:update_check').dismissedVersion, '');

  // 2) Manual check sees already latest: hides bar and shows 3s toast.
  mode = 'latest';
  checkMenu();
  await env.flushMicrotasks();
  assert.equal(env.updateRequests.length, 2);
  assert.equal(env.find('pcc-update-bar').hidden, true);
  const toast = env.find('pcc-update-toast');
  assert.equal(toast.hidden, false);
  assert.equal(toast.textContent, `当前已是最新版本 v${cur}`);
  await env.advance(3000);
  assert.equal(toast.hidden, true);

  // 3) Manual check network failure: shows 3s failure toast.
  mode = 'fail';
  checkMenu();
  await env.flushMicrotasks();
  assert.equal(toast.hidden, false);
  assert.equal(toast.textContent, '检查更新失败，请稍后重试');
  await env.advance(3000);
  assert.equal(toast.hidden, true);
  assert.deepEqual(env.failures, []);
});

test('offline/HTML auto update check degrades silently and load failure includes 前往更新新版 button', async () => {
  for (const responder of [
    () => 'error',
    () => 'timeout',
    () => ({status: 503, responseText: 'unavailable'}),
    () => ({status: 200, responseHeaders: 'content-type: text/html; charset=utf-8', responseText: '<html>// @version 9.9.9</html>'}),
    () => ({status: 200, responseText: '<!DOCTYPE html><html>// @version 9.9.9</html>'})
  ]) {
    const env = updateCheckerSandbox({remoteResponder: responder});
    await env.advance(1500);
    assert.equal(env.win.testStarted, true);
    assert.deepEqual(env.failures, []);
    assert.equal(env.find('pcc-update-bar').hidden, true);
    assert.equal(env.find('pcc-update-toast').hidden, true);
  }

  // Load failure (corrupt runtime) renders clickable 前往更新新版 button targeting updateUrl.
  const failedEnv = updateCheckerSandbox({preload: false, corruptFetch: true});
  for (let i = 0; i < 60 && !failedEnv.find('pcc-error-update-btn'); i++) {
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  assert.ok(failedEnv.failures.length > 0);
  const errBtn = failedEnv.find('pcc-error-update-btn');
  assert.ok(errBtn, 'load failure must render 前往更新新版 button');
  assert.equal(errBtn.textContent, '前往更新新版');
  errBtn.click();
  assert.deepEqual(plain(failedEnv.openedTabs), [[base + entry, {active: true}]]);
});

test('panel engine transport transfers MessagePort across bridge, hosts Worker on Pages origin, and rejects forged messages', async () => {
  const store = new Map();
  const token = 'cd'.repeat(16);
  const createdWorkers = [];
  const revokedUrls = [];
  function makeRealm(url) {
    const handlers = {};
    const env = {
      URL: Object.assign(function(u, b) { return new URL(u, b); }, {
        createObjectURL: () => 'blob:https://leibnizxu-ship-it.github.io/test-worker',
        revokeObjectURL: u => revokedUrls.push(u)
      }),
      URLSearchParams, Blob, console, crypto: webcrypto, structuredClone, location: new URL(url),
      setTimeout, clearTimeout, setInterval, clearInterval, document: {},
      addEventListener(name, fn) {
        const prev = handlers[name];
        handlers[name] = prev ? e => { prev(e); fn(e); } : fn;
      },
      handlers
    };
    env.window = env.self = env.top = env.parent = env;
    return vm.createContext(env);
  }
  const host = makeRealm('https://pokecatch-online.app/');
  const child = makeRealm(base + panel + '?v=' + manifest().version + '#token=' + token);
  child.parent = host;
  child.document.referrer = 'https://pokecatch-online.app/';
  child.document.currentScript = {dataset: {manifest: encodeURIComponent(JSON.stringify(manifest()))}};
  child.Worker = class FakePanelWorker {
    constructor(u) {
      this.url = u;
      this.terminated = false;
      createdWorkers.push(this);
    }
    postMessage(msg, ports) {
      const p = ports && ports[0];
      assert.equal(msg.type, 'pcc-port');
      assert.ok(p);
      p.onmessage = (ev) => {
        if (ev.data?.cmd === 'ping') p.postMessage({id: ev.data.id, ok: true, result: 'pong-from-panel'});
      };
      p.postMessage({hello: 'panel-worker'});
    }
    terminate() { this.terminated = true; }
  };
  for (const [to, from] of [[host, child], [child, host]]) {
    to.postMessage = (data, targetOrigin, transfer) => {
      assert.equal(targetOrigin, to.location.origin);
      const ports = Array.isArray(transfer) ? transfer : [];
      const event = {source: from, origin: from.location.origin, data: structuredClone(data), ports};
      queueMicrotask(() => to.handlers.message(event));
    };
  }
  Object.assign(host, {
    GM_getValue: k => structuredClone(store.get(k)), GM_setValue: (k, v) => store.set(k, structuredClone(v)),
    GM_deleteValue: k => store.delete(k), GM_listValues: () => [...store.keys()]
  });
  vm.runInContext(read(shim), host);
  let engineResetCount = 0;
  const bridge = host.createPccChrome({manifest: manifest(), channelToken: token, frame: () => child});
  // Install a tiny module to grab content.__PCC_US_PANEL_ENGINE__ and simulate a failed PCC.engine
  let panelEngine = null;
  const modName = manifest().content_scripts[1].js[0];
  bridge.startContent(Object.fromEntries(manifest().content_scripts[1].js.map(f => [f, function() {
    if (f === modName) {
      panelEngine = this.__PCC_US_PANEL_ENGINE__;
      this.PCC = { engine: { status: 'failed', reset() { engineResetCount++; this.status = 'idle'; } } };
    }
  }])));
  assert.ok(panelEngine);
  assert.equal(panelEngine.available(), false);

  // Connect panel -> triggers ready -> resets previously failed engine!
  vm.runInContext(read(shim), child);
  await new Promise(r => setTimeout(r, 15));
  assert.equal(panelEngine.available(), true);
  assert.equal(engineResetCount, 1);

  // Forged engine-connect with wrong channelToken must be ignored.
  child.handlers.message({
    source: host, origin: host.location.origin,
    data: {kind: 'engine-connect', channelToken: '00'.repeat(16), token: 'bad', sources: ['x']},
    ports: []
  });
  assert.equal(createdWorkers.length, 0);

  // Genuine connect transfers port2 -> child spawns Worker -> hello + ping/pong over direct MessagePort!
  const ch = new MessageChannel();
  const helloP = new Promise(resolve => {
    ch.port1.onmessage = ev => resolve(ev.data);
  });
  panelEngine.connect('tok-1', false, ['/* engine */'], ch.port2, () => {});
  const hello = await helloP;
  assert.deepEqual(hello, {hello: 'panel-worker'});
  assert.equal(createdWorkers.length, 1);

  const pong = await new Promise(resolve => {
    ch.port1.onmessage = ev => resolve(ev.data);
    ch.port1.postMessage({id: 7, cmd: 'ping'});
  });
  assert.deepEqual(pong, {id: 7, ok: true, result: 'pong-from-panel'});

  // Dispose terminates remote Worker and revokes blob URL.
  panelEngine.dispose('tok-1');
  await new Promise(r => setTimeout(r, 15));
  assert.equal(createdWorkers[0].terminated, true);
  assert.equal(revokedUrls.length, 1);
  ch.port1.close();
});

