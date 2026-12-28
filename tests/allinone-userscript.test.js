const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const { webcrypto } = require('node:crypto');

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
