const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash, webcrypto} = require('node:crypto');
const {Worker} = require('node:worker_threads');
const {launch} = require('./allinone-launch');
const read = file => readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
const digest = s => createHash('sha256').update(s).digest('hex');
const pause = () => new Promise(resolve => setImmediate(resolve));
const mobile = {userAgent:'Android Mobile', deviceMemory:4, maxTouchPoints:5, hardwareConcurrency:12};

function clock() {
  let now = 0, seq = 0;
  const timers = new Map();
  function schedule(fn, delay, repeat) {
    const ms = Math.max(1, Number(delay) || 0);
    timers.set(++seq, {fn, at:now + ms, repeat:repeat ? ms : 0});
    return seq;
  }
  const clear = id => timers.delete(id);
  return {
    api:{setInterval:(fn, ms) => schedule(fn, ms, true), setTimeout:(fn, ms) => schedule(fn, ms, false),
      clearInterval:clear, clearTimeout:clear, Date:class extends Date { static now() { return 1800000000000 + now; } }},
    timers,
    async advance(ms) {
      const end = now + ms;
      let count = 0;
      while (true) {
        let next;
        for (const item of timers) if (item[1].at <= end && (!next || item[1].at < next[1].at)) next = item;
        if (!next) break;
        const [id, t] = next;
        now = t.at;
        if (t.repeat) t.at += t.repeat;
        else timers.delete(id);
        t.fn();
        await Promise.resolve();
        count++;
      }
      now = end;
      await pause();
      return count;
    }
  };
}

function events(target) {
  const listeners = new Map();
  target.addEventListener = (key, fn) => {
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key).add(fn);
  };
  target.removeEventListener = (key, fn) => listeners.get(key)?.delete(fn);
  target.dispatchEvent = e => { for (const fn of [...(listeners.get(e.type) || [])]) fn(e); };
}

async function benchmark(phone, hidden) {
  const c = clock();
  const env = launch({observe:true, setup(w) {
    events(w.document);
    Object.assign(w, c.api, {innerWidth:phone ? 390 : 1440, navigator:phone ? mobile : {}});
    w.document.hidden = false;
    // Even a newer game build must not trigger an automatic cold-start download.
    w.document.scripts = [{src:'https://pokecatch-online.app/bundle/app.abc000.js'}];
  }});
  const w = env.win;
  for (let i = 0; !w.testStarted && !env.failures.length && i < 500; i++) {
    await new Promise(resolve => setTimeout(resolve, 2));
  }
  assert.deepEqual(env.failures, []);
  assert.ok(w.testStarted);
  assert.equal(w.__PCC_PERF__.isMobile, phone);
  assert.equal(w.__PCC_PERF__.isPanelVisible(), false);
  const samples = [230,950,1100,1800,2000];
  assert.deepEqual(samples.map(w.__PCC_PERF__.scaleDelay), phone ? [700,2000,2600,3600,4500] : samples);
  await pause();
  await c.advance(5000);
  if (hidden) {
    w.document.hidden = true;
    w.document.dispatchEvent({type:'visibilitychange'});
    w.dispatchEvent({type:'visibilitychange'});
  }
  const wakeups = await c.advance(60000);
  assert.deepEqual(env.failures, []);
  assert.equal(w.testContent.PCC.engine.status, 'idle');
  assert.equal(env.drawer.children.length, 0);
  assert.equal(env.requests.filter(url => url.includes('engine-us.js')).length, 0);
  return {wakeups, timers:c.timers.size, engine:env.requests.filter(url => url.includes('engine-us.js')).length,
    tooltip:[...c.timers.values()].filter(t => t.repeat === 250).length};
}

test('60s · generated userscript idle timer wakeups, foreground and background', async () => {
  const desktop = await benchmark(false, false);
  const phone = await benchmark(true, false);
  const hidden = await benchmark(true, true);
  console.table({desktop, phone, hidden});
  assert.equal(desktop.tooltip, 0);
  assert.ok(phone.wakeups <= 250, 'mobile foreground exceeded 250 timer callbacks/min');
  assert.ok(phone.wakeups < desktop.wakeups * 0.65);
  assert.ok(hidden.wakeups < phone.wakeups * 0.5);
  assert.ok(hidden.timers < phone.timers);
});

// A miniature game bundle exercises the actual six scripts, save loader and fusion dispatcher.
const game = `
const G={buffMult:()=>1,buff:()=>null,DEX:{},now:()=>123,load(){this.S=JSON.parse(localStorage.getItem("s"))},allMons(){return this.S.mons},getMon(){return null}};
const ns={get Adventure(){return {}},get Game(){return G},TYPES:{},POKEDEX:[],FORMS:{LIST:[]},
  STORY:{CHAPTERS:[],REGIONS:[]},CONFIG:{SAVE_KEY:'s',VERSION:'mobile-test',PENSION:{BERRIES:{}},
  UNDERGROUND:{THEMES:[],LOOT:{PLATES:{},GEODES:[]}},ONLINE_TRADE:{},TIERS:[]},
  Underground:{gemName:x=>x,best:()=>42,starts:()=>[1],unlocked:()=>true},__seal:function(){}};
ns.__seal();`;
const gameOrigin = 'https://pokecatch-online.app';
const manifest = JSON.parse(read('allinone/manifest.json'));
const engineFiles = ['trip-time.js','engine-core.js','engine-world.js','engine-tasks.js',
  'battle-port-adapter.js','training-custom-sim.js','engine.js'];

test('native sandbox is one accessible page with all seven packaged dependencies', () => {
  assert.deepEqual(manifest.sandbox.pages, ['sandbox/engine.html','companion/viewer/offline-sandbox.html']);
  const html = read('allinone/sandbox/engine.html');
  assert.doesNotMatch(html, /<iframe/i);
  assert.deepEqual([...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]), engineFiles);
  for (const match of manifest.content_scripts[0].matches) {
    const files = manifest.web_accessible_resources.filter(g => g.matches.includes(match)).flatMap(g => g.resources);
    for (const file of ['engine.html', ...engineFiles]) assert.ok(files.includes('sandbox/' + file), file);
  }
});

function client(t, mode, failFetch = '', setup = () => {}) {
  const frames = [], revoked = [], downloads = [], workers = [];
  const scripts = ['app.abcd.js','lang-zh-Hans.123.js'].map(name =>
    ({src:'https://pokecatch-online.pages.dev/bundle/' + name}));
  const document = {scripts, hidden:false, documentElement:{appendChild(host) {
    const frame = host.child;
    frames.push(host);
    if (mode === 'inline' || mode === 'csp' || (frame.srcdoc && mode === 'iframe')) return frame.dispatchEvent({type:'error'});
    const realm = {parent:{}, location:new URL(frame.src || 'about:blank'), navigator:mobile, performance,
      setTimeout, clearTimeout, setInterval, clearInterval, URL, console, MessageChannel:QuietChannel};
    realm.self = realm;
    events(realm);
    vm.createContext(realm);
    if (frame.srcdoc) {
      for (const [,source] of frame.srcdoc.matchAll(/<script>([\s\S]*?)<\/script>/gi)) vm.runInContext(source, realm);
    } else {
      const html = read('allinone/sandbox/engine.html');
      for (const [,file] of html.matchAll(/<script src="(.*?)"/g)) vm.runInContext(read('allinone/sandbox/'+file),realm);
    }
    // Node VM contexts do not automatically discard iframe timers on removal.
    t.after(() => realm.PCCFusionSandbox?.release());
    frame.contentWindow = {postMessage(data, origin, ports) {
      frame.targetOrigin = origin;
      if (!frame.srcdoc && frame.sandbox && !frame.sandbox.includes('allow-same-origin')) throw Error('opaque origin');
      realm.dispatchEvent({type:'message', data, ports, source:realm.parent});
    }};
    frame.dispatchEvent({type:'load'});
  }}, createElement() {
    const el = {style:{}, setAttribute(k,v) { this[k] = v; }, remove() { this.removed = true; },
      attachShadow() { return {appendChild:child => { el.child = child; }}; }};
    events(el);
    return el;
  }};
  events(document);
  const channels = [];
  class QuietChannel extends MessageChannel {
    constructor() { super(); channels.push(this); }
  }
  class BlobWorker {
    constructor(url) {
      if (!['worker','timeout','worker-env'].includes(mode)) throw Error('CSP');
      workers.push(this);
      this.code = require('node:buffer').resolveObjectURL(url).text();
    }
    async postMessage(data, ports) {
      if (mode === 'timeout') return;
      if (mode === 'worker-env') {
        ports[0].onmessage = ({data}) => ports[0].postMessage({id:data.id,ok:false,error:'document is not defined'});
        ports[0].postMessage({hello:1});
        return;
      }
      this.thread = new Worker(`
        const {parentPort} = require('node:worker_threads');
        globalThis.self = globalThis;
        globalThis.addEventListener = (key, fn) => parentPort.on(key, ({data, ports}) => fn({data, ports, source:null}));
        globalThis.module = undefined;
        ${await this.code}
      `, {eval:true});
      this.thread.on('error', error => this.onerror?.(error));
      this.thread.postMessage({data, ports}, ports);
    }
    terminate() { this.terminated = true; this.thread?.terminate(); }
  }
  const w = {document, navigator:mobile, performance, location:new URL(gameOrigin), console,
    setInterval, clearInterval, clearTimeout, setTimeout:(fn,ms) => setTimeout(fn, ms === 12000 && mode === 'timeout' ? 5 : ms),
    crypto:webcrypto, Blob, URL:class extends URL { static revokeObjectURL(url) { revoked.push(url); URL.revokeObjectURL(url); } },
    MessageChannel:QuietChannel, Worker:BlobWorker, chrome:{runtime:{getURL:file=>'https://host.test/' + file}},
    fetch:async url => {
      if (failFetch === 'cors') throw new TypeError('CORS');
      return {ok:true, text:async () => failFetch ? '<!doctype html>' : url.includes('app.') ? game : ''};
    },
    __PCC_GM_FETCH__:async (url, ms) => { downloads.push({url,ms}); return url.includes('app.') ? game : '/* language */'; }};
  if (mode !== 'extension') w.__PCC_US_ENGINE_LOADER__ = async () => JSON.parse(read('allinone/engine-us.js'));
  else w.navigator = {userAgent:'Desktop'};
  w.window = w.self = w;
  setup(w);
  vm.runInNewContext(read('allinone/src/engine-client.js'), w,
    {contextCodeGeneration:{strings:mode !== 'csp'}});
  const engine = w.PCC.engine;
  t.after(() => {
    engine.dispose();
    for (const worker of workers) worker.terminate();
    for (const c of channels) { c.port1.close(); c.port2.close(); }
  });
  return {engine, frames, revoked, downloads, workers, channels, w};
}

for (const [label, mode, fallback] of [
  ['A · real dedicated thread', 'worker'], ['B · CSP worker rejected', 'srcdoc'],
  ['C · worker and both frames rejected', 'inline'], ['D · CORS', 'inline', 'cors'],
  ['HTML challenge', 'inline', 'html'], ['hosted frame fallback', 'iframe'],
  ['native extension', 'extension'], ['silent worker timeout', 'timeout'], ['worker environment error','worker-env']
]) test(label + ' · boot → load → fusion', {timeout:5000}, async t => {
  const {engine, frames, revoked, downloads, workers, w} = client(t, mode, fallback);
  const ready = engine.ensure();
  assert.equal(engine.ensure(), ready);
  assert.equal((await ready).version, 'mobile-test');
  assert.equal(engine.transport, ({extension:'iframe',timeout:'srcdoc','worker-env':'srcdoc'})[mode] || mode);
  const save = JSON.stringify({mons:[{id:1}],adv:{node:7,battle:{kind:'wild',wk:123,enemies:[{shiny:true}]}}});
  assert.equal((await engine.call('load',{save})).best, 42);
  assert.deepEqual(await engine.call('fusion',{op:'minimap'}), {step:{i:7,n:123}});
  assert.equal(w.PCCEngine, undefined);
  assert.equal(revoked.length, mode === 'extension' ? 0 : 1);
  if (mode === 'timeout') assert.ok(workers[0].terminated);
  if (mode === 'worker') assert.equal(frames.length, 0);
  if (mode === 'inline') assert.equal(frames.length, 2);
  for (const host of frames) {
    if (host.child.contentWindow) assert.equal(host.child.targetOrigin, host.child.srcdoc || mode === 'extension' ? '*' : 'https://host.test');
    for (const el of [host, host.child]) {
      assert.doesNotMatch(el.style.cssText, /display\s*:\s*none/);
      assert.match(el.style.cssText, /width:1px!important/);
      assert.match(el.style.cssText, /opacity:0!important/);
    }
    if (mode !== 'extension') assert.equal(host.child.sandbox,
      host.child.srcdoc ? 'allow-scripts' : 'allow-scripts allow-same-origin');
  }
  if (fallback) {
    assert.equal(downloads.length, 2);
    assert.ok(downloads.every(d => d.ms === 25000));
  }
  engine.dispose();
  assert.equal(engine.transport, '');
  assert.ok(frames.every(f => f.removed));
});

for (const [phone, target, expected] of [
  [true, 'iframe', ['iframe']],
  [true, 'worker', ['iframe','worker']],
  [true, 'srcdoc', ['iframe','worker','srcdoc']],
  [true, 'inline', ['iframe','worker','srcdoc','inline']],
  [false, 'iframe', ['iframe']],
  [false, 'worker', ['iframe','worker']],
  [false, 'srcdoc', ['iframe','worker','srcdoc']]
]) test('native ' + (phone ? 'iPhone' : 'desktop') + ' boots via ' + target, {timeout:5000}, async t => {
  const attempts = [], local = [];
  const {engine,frames,downloads} = client(t, target, '', w => {
    delete w.__PCC_US_ENGINE_LOADER__;
    w.navigator = {userAgent:phone ? 'iPhone Quetta' : 'Desktop'};
    const base = 'chrome-extension://sample/';
    w.chrome.runtime.getURL = file => base + file;
    const fetch = w.fetch, append = w.document.documentElement.appendChild;
    w.fetch = async url => {
      if (w.document.scripts.some(s => s.src === url)) return fetch(url);
      assert.ok(url.startsWith(base + 'sandbox/'), url);
      const name = url.slice(base.length);
      local.push(name);
      return {ok:true,text:async () => read('allinone/' + name)};
    };
    w.Worker = class extends w.Worker {
      constructor(url) { attempts.push('worker'); super(url); }
    };
    w.document.documentElement.appendChild = host => {
      const kind = host.child.srcdoc ? 'srcdoc' : 'iframe';
      attempts.push(kind);
      if (kind !== target) return host.child.dispatchEvent({type:'error'});
      append(host);
    };
  });
  assert.equal((await engine.ensure()).version,'mobile-test');
  if (engine.transport === 'inline') attempts.push('inline');
  assert.deepEqual(attempts, expected);
  assert.equal(engine.transport,target);
  assert.equal(downloads.length,0);
  assert.deepEqual(local, target === 'iframe' ? [] : engineFiles.map(f => 'sandbox/' + f));
  if (target === 'iframe') {
    assert.equal(frames[0].child.targetOrigin,'*');
    assert.match(frames[0].child.src, /engine\.html#[0-9a-f]{32}$/);
  }
  assert.equal((await engine.call('load',{save:'{"mons":[]}'})).best,42);
});

test('native silent iframe times out and is removed before srcdoc takes over', {timeout:5000}, async t => {
  let silent;
  const {engine} = client(t,'srcdoc','',w => {
    delete w.__PCC_US_ENGINE_LOADER__;
    const fetch = w.fetch, append = w.document.documentElement.appendChild;
    w.fetch = url => url.includes('/sandbox/') ? {ok:true,text:()=>read('allinone' + new URL(url).pathname)} : fetch(url);
    w.setTimeout = (fn,ms) => setTimeout(fn,ms===15000 ? 20 : ms);
    w.document.documentElement.appendChild = host => {
      if (host.child.srcdoc) {
        assert.ok(silent.removed);
        return append(host);
      }
      silent = host;
      host.child.contentWindow = {postMessage(_data,origin) { host.origin = origin; }};
      host.child.dispatchEvent({type:'load'});
    };
  });
  assert.equal((await engine.ensure()).version,'mobile-test');
  assert.equal(silent.origin,'*');
  assert.equal(engine.transport,'srcdoc');
});

test('inline has a null prototype, no manager, DOM or parent bindings and uses captured constructors', async t => {
  const {engine,w} = client(t,'inline','',w => {
    w.GM_getValue = w.GM_xmlhttpRequest = w.GM_other = () => 1;
    w.parent = w.unsafeWindow = w;
    const fetch = w.fetch;
    w.fetch = async url => url.includes('/app.') ? {ok:true,text:async()=>`
      if (Object.getPrototypeOf(self) !== null || window.parent || self.document || self.chrome ||
          self.GM_getValue || self.GM_xmlhttpRequest || typeof GM_other !== "undefined")
        throw Error("game leaked host bindings");
    ` + game} : fetch(url);
    const load = w.__PCC_US_ENGINE_LOADER__;
    w.__PCC_US_ENGINE_LOADER__ = async () => [
      `if (Object.getPrototypeOf(self) !== null || self !== window || self !== globalThis ||
        [self.GM_getValue,self.GM_xmlhttpRequest,self.chrome,self.document,self.unsafeWindow,
         window.parent,typeof GM_other === 'undefined' ? undefined : GM_other].some(x=>x!==undefined))
        throw Error('inline leaked host bindings');`, ...await load()];
  });
  w.MessageChannel = w.URL = class { constructor() { throw Error('late replacement'); } };
  assert.equal((await engine.ensure()).version,'mobile-test');
});

test('inline CSP failure is actionable and cleans up the handshake', async t => {
  const {engine,frames} = client(t,'csp');
  await assert.rejects(engine.ensure(),/CSP.*eval/i);
  assert.equal(engine.status,'failed');
  assert.ok(frames.every(f => f.removed));
});

test('a confirmed bundle structure change short-circuits fallback', async t => {
  const {engine,frames}=client(t,'worker','',w=>{
    const fetch=w.fetch;
    w.fetch=async url=>url.includes('/app.') ?
      {ok:true,text:async()=>game.replace('__seal:function','other:function')} : fetch(url);
  });
  await assert.rejects(engine.ensure(),/找不到模块表入口/);
  assert.equal(frames.length,0);
});

test('mobile pool limits include touch, narrow screen, iOS, explicit flag and low RAM', () => {
  for (const [nav, props, limit] of [
    [{}, {},8], [{deviceMemory:4},{},0], [mobile,{},0],
    [{...mobile,deviceMemory:8},{},1], [{userAgent:'iPhone',deviceMemory:8},{},0],
    [{maxTouchPoints:2},{},0], [{deviceMemory:8},{innerWidth:390},1], [{},{mobile:true},0]
  ]) {
    const w = {navigator:{hardwareConcurrency:16,...nav}, ...props, addEventListener() {}};
    w.self = w;
    vm.runInNewContext(read('allinone/sandbox/engine.js').replace('function ask(s, msg, ms)', 
      'self.capacity = poolSize(8); self.idle = POOL_IDLE; function ask(s, msg, ms)'), w);
    assert.equal(w.capacity, limit);
    assert.equal(w.idle, limit === 8 ? 300000 : 60000);
  }
});

test('loader verifies both hashes, caches the engine only on demand and retries corruption', async () => {
  const code = read('pokecatch-allinone.user.js');
  const engine = read('allinone/engine-us.js');
  const runtime = read('allinone/runtime-us.js');
  const requests = [];
  let bridge, corrupt = true;
  const w = {URL, crypto:webcrypto, TextEncoder, document:{readyState:'loading', addEventListener() {}},
    GM_registerMenuCommand(){}, location:new URL(gameOrigin),
    createPccChrome(options) {
      bridge = options;
      return {chrome:{runtime:{getURL:path => path + '?v=2'}}, startBackground() {}};
    },
    GM_xmlhttpRequest(opts) {
      requests.push(opts);
      const body = opts.url.startsWith('runtime') ? runtime : opts.url.startsWith('engine') ? engine + (corrupt ? ' ' : '') : game;
      opts.onload({status:200,responseText:body});
    }};
  w.unsafeWindow = {Function:()=>()=>{}};
  vm.runInNewContext(read('scripts/allinone-loader.js'), w);
  assert.ok(code.includes('"' + digest(runtime) + '", "' + digest(engine) + '"'));
  w.bootAllInOne('', manifest, digest(runtime), digest(engine));
  assert.deepEqual(requests.map(o=>o.url), ['runtime-us.js?v=2&h=' + digest(runtime).slice(0,8)]);
  await assert.rejects(bridge.engineLoader(), /版本不匹配/);
  corrupt = false;
  const pair = await Promise.all([bridge.engineLoader(), bridge.engineLoader()]);
  assert.equal(pair[0], pair[1]);
  assert.equal(pair[0].length, 6);
  assert.equal(await bridge.engineLoader(), pair[0]);
  assert.equal(requests.length, 3);
  assert.equal(requests[2].url, 'engine-us.js?v=2&h=' + digest(engine).slice(0,8));
  assert.equal(await bridge.gameFetch(gameOrigin + '/bundle/app.abcd.js'), game);
  assert.equal(requests.at(-1).timeout, 25000);
  assert.throws(() => bridge.gameFetch('https://invalid.test/bundle/app.abcd.js'));
  assert.throws(() => bridge.gameFetch('https://user@pokecatch-online.app/bundle/app.abcd.js'));
  w.GM_xmlhttpRequest = opts => opts.onload({status:200,responseText:game,finalUrl:gameOrigin + '/bundle/app.ffff.js'});
  await assert.rejects(bridge.gameFetch(gameOrigin + '/bundle/app.abcd.js'), /重定向/);
});

test('panel visibility stops both timer sources, ignores forged messages and refreshes on reopen', async () => {
  const c = clock(), parent = {}, token = 'ab'.repeat(16), sent = [];
  const document = {readyState:'complete', hidden:false, getElementById:()=>null, querySelector:()=>null,
    querySelectorAll:()=>[], documentElement:{style:{setProperty(){}},classList:{toggle(){}}}, body:{classList:{toggle(){}}}};
  const w = {document, parent, console, navigator:mobile, Event, URL, URLSearchParams, ...c.api, structuredClone,
    location:new URL('https://leibnizxu-ship-it.github.io/allinone/companion/sidepanel-us.html')};
  w.window = w.self = w;
  events(w); events(document);
  const send = (data, channelToken = token) => w.dispatchEvent({type:'message', origin:gameOrigin, source:parent,
    data:{...data, channelToken}});
  parent.postMessage = packet => {
    if (packet.kind !== 'request') return;
    sent.push(packet.args[0]?.type || packet.method);
    queueMicrotask(() => send({kind:'reply',seq:packet.seq,value:{}}));
  };
  vm.createContext(w);
  vm.runInContext(read('allinone/gm-chrome-shim.js'), w);
  w.chrome = w.createPccChrome({manifest,channelToken:token,parentOrigin:gameOrigin}).chrome;
  vm.runInContext(read('allinone/companion/sidepanel.js').replace('function switchTab(tabKey)',
    'global.switchForTest = switchTab; function switchTab(tabKey)'), w);
  await pause();
  const measure = async () => {
    const count = sent.length;
    const wakeups = await c.advance(60000);
    return {wakeups,timers:c.timers.size,requests:sent.length-count};
  };
  const viewer = {parent:w,document:{},...c.api};
  events(viewer);events(viewer.document);viewer.window=viewer;
  vm.runInNewContext(read('allinone/companion/viewer/assets/visible-poll.js'),viewer);
  let paints=0;
  const stop = viewer.pcgViewerPoll(()=>paints++,1000);
  await c.advance(2000);
  assert.equal(paints,1);
  send({kind:'panel-visibility',visible:false});
  await c.advance(2000);
  assert.equal(paints,1);
  send({kind:'panel-visibility',visible:true});
  assert.equal(paints,2);
  stop();
  await pause();
  const opened = await measure();
  assert.deepEqual([opened.wakeups,opened.timers],[1,1]);
  w.switchForTest('underground');
  await pause(); // let the one-shot refreshUgPlan request settle
  assert.equal(c.timers.size,2);
  w.switchForTest('priority');
  assert.equal(c.timers.size,1);
  send({kind:'panel-visibility',visible:false}, 'forged');
  assert.ok(w.__PCC_PERF__.isPanelVisible());
  send({kind:'panel-visibility',visible:false});
  const closed = await measure();
  console.table({opened, closed});
  assert.deepEqual(closed,{wakeups:0,timers:0,requests:0});
  const count = sent.length;
  send({kind:'panel-visibility',visible:true});
  await pause();
  assert.ok(sent.slice(count).includes('PCG_GET_STATE'));
  assert.equal(c.timers.size, opened.timers);
  document.hidden = true;
  document.dispatchEvent({type:'visibilitychange'});
  assert.equal(c.timers.size, 0);
});


test('generated entry → private GM loader → inline, cached across dispose and retry', {timeout:5000}, async t => {
  const env = launch({observe:true, setup(w) {
    Object.assign(w, {navigator:mobile, Blob, MessageChannel, fetch:async url => ({ok:true,
      text:async()=>url.includes('/app.') ? game : '/* language */'})});
    w.document.scripts = ['app.abcd.js','lang-zh-Hans.123.js'].map(name=>({src:gameOrigin + '/bundle/' + name}));
  }});
  while (!env.win.testStarted && !env.failures.length) await new Promise(resolve=>setTimeout(resolve,5));
  assert.deepEqual(env.failures, []);
  const w = env.win;
  const engine = w.testContent.PCC.engine;
  t.after(()=>engine.dispose());
  assert.equal(w.__PCC_GM_FETCH__, undefined);
  assert.equal(w.__PCC_US_ENGINE_LOADER__, undefined);
  assert.equal(env.requests.length, 1);
  w.document.documentElement.appendChild = () => { throw Error('WebView blocked frames'); };
  for (let i=0;i<2;i++) {
    assert.equal((await engine.ensure()).version,'mobile-test');
    assert.equal(engine.transport,'inline');
    assert.equal((await engine.call('load',{save:'{"mons":[]}'})).mons,0);
    engine.dispose();
  }
  assert.equal(env.requests.length,2);
  assert.ok(env.requests[1].endsWith('&h=' + digest(read('allinone/engine-us.js')).slice(0,8)));
  assert.equal(w.PCCEngine,undefined);
});

test('90s background pool release waits for the last job and cancels on return', async t => {
  const {engine,w,channels} = client(t,'inline');
  const c = clock();
  Object.assign(w,c.api);
  await engine.ensure();
  const setHidden = hidden => {
    w.document.hidden = hidden;
    w.document.dispatchEvent({type:'visibilitychange'});
  };
  const endpoint = channels.find(c => c.port1.onmessage && c.port2.onmessage).port1;
  const send = endpoint.postMessage.bind(endpoint);
  const idle = [];
  let delayed;
  endpoint.postMessage = packet => {
    if (packet.cmd==='clock') { delayed=packet; return; }
    if (packet.cmd==='cancel') idle.push(packet.args);
    send(packet);
  };
  setHidden(true);
  await c.advance(89999);
  setHidden(false);
  await c.advance(1000);
  assert.equal(idle.length,0);
  setHidden(true);
  const task=engine.call('clock',{offset:321});
  await pause();
  await c.advance(90000);
  assert.equal(idle.length,0);
  send(delayed);
  assert.equal(await task,321);
  assert.deepEqual(JSON.parse(JSON.stringify(idle)),[{idle:true}]);
  assert.equal(engine.status,'ready');
  setHidden(false);
  setHidden(true);
  await c.advance(90000);
  assert.equal(idle.length,2);
});

test('tooltip owns a single watch only while open and foreground jobs resume exactly once', async () => {
  const c = clock(), document = {hidden:false, body:{append(){}}, createElement:()=>({style:{},setAttribute(){}})};
  const w = {document, ...c.api, innerWidth:390, innerHeight:800, PCC:{save:{read:()=>null}}};
  events(w); events(document);
  w.window = w;
  vm.createContext(w);
  const preview = read('allinone/src/pokeblock-view.js').split('/* 游戏个体详情中的只读口味预览 */')[1];
  vm.runInContext(preview,w);
  const el={isConnected:true,closest:()=>({querySelector:()=>null}),getBoundingClientRect:()=>({})};
  const show=()=>document.dispatchEvent({type:'mouseover',target:{closest:()=>el}});
  assert.equal(c.timers.size,0);
  show();show();
  assert.equal([...c.timers.values()].filter(t=>t.repeat===250).length,1);
  document.dispatchEvent({type:'keydown',key:'Escape'});
  assert.equal(c.timers.size,0);
  show();
  el.isConnected=false;
  await c.advance(250);
  assert.equal(c.timers.size,0);
  vm.runInContext(read('allinone/companion/qol/qol-core.js'),w);
  let runs=0;
  const stop=w.PCG_QOL.pollUI(()=>runs++,1000);
  document.hidden=true;
  document.dispatchEvent({type:'visibilitychange'});
  assert.equal(await c.advance(60000),0);
  document.hidden=false;
  document.dispatchEvent({type:'visibilitychange'});
  document.dispatchEvent({type:'visibilitychange'});
  assert.equal(runs,1);
  stop();
  assert.equal(c.timers.size,0);
});

test('fusion jobs share one timer, preserve critical cadence and stop while hidden', async () => {
  const c = clock(), document = {hidden:false};
  const w = {document, ...c.api, PCC:{}, chrome:{runtime:{id:'test'}}, console,
    __PCC_PERF__:{isMobile:true,scaleDelay:ms=>ms*2}};
  events(w); events(document); w.window = w;
  vm.createContext(w);
  vm.runInContext(read('allinone/companion/qol/qol-core.js'), w);
  w.PCG_QOL.ready = () => Promise.resolve();
  w.PCG_QOL.readSave = () => ({trainer:{id:'a',since:1}});
  vm.runInContext(read('allinone/src/ns-client.js'), w);
  let fast=0, slow=0, busy=0, finish;
  const F=w.PCC.fusion;
  const cancel=F.poll(()=>fast++,130,true);
  F.poll(()=>slow++,1000);
  F.poll(()=>{busy++;return new Promise(resolve=>{finish=resolve})},750);
  await pause();
  assert.equal(c.timers.size,1);
  await c.advance(4000);
  assert.deepEqual([fast,slow,busy],[31,3,1]);
  cancel(); finish();
  document.hidden=true;
  document.dispatchEvent({type:'visibilitychange'});
  assert.equal(await c.advance(60000),0);
  document.hidden=false;
  document.dispatchEvent({type:'visibilitychange'});
  document.dispatchEvent({type:'visibilitychange'});
  await pause();
  assert.deepEqual([fast,slow,busy],[31,4,2]);
  w.dispatchEvent({type:'pagehide',persisted:false});
  assert.equal(c.timers.size,0);
});

test('mobile core polling keeps the active cadence and slows only idle work without the GM shim', async () => {
  const c=clock(), document={hidden:false};
  const w={document,...c.api,navigator:mobile,console};
  events(w); events(document); w.window=w;
  vm.runInNewContext(read('allinone/companion/qol/qol-core.js'),w);
  let active=false, main=0, recovery=0;
  w.PCG_QOL.pollCore(()=>main++,1000,()=>active,4000);
  w.PCG_QOL.pollCore(()=>recovery++,950,()=>active,4000);
  await c.advance(3999);
  assert.deepEqual([main,recovery],[0,0]);
  active=true;
  await c.advance(1);
  document.hidden=true;
  document.dispatchEvent({type:'visibilitychange'});
  await c.advance(3800);
  assert.deepEqual([main,recovery],[4,5]);
});

test('mobile casino screen changes immediately switch between 5s and 1.5s with one timer', async () => {
  const c=clock(), ns={App:{current:'adventure'},Game:{S:{}}};
  const screen={isConnected:true,classList:{contains:()=>ns.App.current==='casino'},dataset:{}};
  const document={hidden:false,getElementById:id=>id==='screen-casino'?screen:null};
  let change, reads=0;
  const w={document,...c.api,navigator:mobile,Event,MutationObserver:class {
    constructor(fn){change=fn}
    observe(el){assert.equal(el,screen)}
  }};
  events(w); events(document); w.window=w;
  w.addEventListener('pcc:physics-ready',()=>w.__pccPhysics21(()=>{reads++;return ns}));
  vm.runInNewContext(read('allinone/companion/qol/pusher-physics.js'),w);
  await c.advance(4999);
  assert.equal(reads,1);
  ns.App.current='casino';change();
  assert.equal(reads,2);
  await c.advance(3000);
  assert.equal(reads,4);
  ns.App.current='adventure';change();
  await c.advance(5000);
  assert.equal(reads,6);
  document.hidden=true;
  document.dispatchEvent({type:'visibilitychange'});
  assert.equal(c.timers.size,0);
});

test('mobile wild refresh requires the adventure screen, a mounted view and a wild node', async () => {
  const c=clock(), save={wildN:1,adv:{nodes:[]}};
  let adventure=false, mounted=false, renders=0;
  const document={hidden:false,querySelector:()=>adventure};
  const ui={actions:{},onChange(){},tab:'wild',el:{querySelector:()=>mounted},scheduleRender:()=>renders++};
  const w={document,...c.api,navigator:mobile,console,PCC:{util:{},html:{},views:{},app:{save},ui}};
  events(w); events(document); w.window=w;
  vm.createContext(w);
  vm.runInContext(read('allinone/companion/qol/qol-core.js'),w);
  vm.runInContext(read('allinone/src/field.js'),w);
  await c.advance(2500);
  adventure=true;
  await c.advance(2500);
  mounted=true;
  await c.advance(2500);
  save.adv.nodes.push({type:'wild'});
  await c.advance(2499);
  assert.equal(renders,0);
  await c.advance(1);
  assert.equal(renders,1);
  save.wildN++; adventure=false;
  await c.advance(2500);
  assert.equal(renders,1);
});

test('parent remembers a close before panel ready and suppresses sleeping storage traffic', async () => {
  const token = 'cd'.repeat(16), replies = [], frame = {postMessage:msg=>replies.push(msg)};
  const w = {document:{},URL,console,structuredClone,location:new URL(gameOrigin),setTimeout,clearTimeout};
  events(w);w.window = w;
  vm.runInNewContext(read('allinone/gm-chrome-shim.js'),w);
  const bridge = w.createPccChrome({manifest,channelToken:token,frame:()=>frame,toggle(){}});
  bridge.setPanelVisible(true);
  bridge.setPanelVisible(false);
  w.dispatchEvent({type:'message',source:frame,origin:'https://leibnizxu-ship-it.github.io',data:{kind:'ready'}});
  await bridge.chrome.storage.session.set({v:1});
  bridge.setPanelVisible(true);
  await bridge.chrome.storage.session.set({v:2});
  bridge.setPanelVisible(false);
  assert.deepEqual(replies.map(m=>m.kind),['panel-visibility','panel-visibility','change','panel-visibility']);
  assert.deepEqual(replies.filter(m=>m.kind==='panel-visibility').map(m=>m.visible),[false,true,false]);
  assert.ok(replies.every(m=>m.channelToken===token));
});

test('a disconnected panel cannot block storage changes or redirect delayed RPC replies into a new popup', async () => {
  const messages = [], frame = {postMessage:msg=>messages.push(msg)};
  const w = {document:{},URL,console,structuredClone,location:new URL(gameOrigin),setTimeout,clearTimeout};
  events(w); w.window = w;
  vm.runInNewContext(read('allinone/gm-chrome-shim.js'),w);
  let current = frame, reply;
  const bridge = w.createPccChrome({manifest,channelToken:'cd'.repeat(16),frame:()=>current,toggle(){}});
  const send = data => w.dispatchEvent({type:'message',source:current,origin:'https://leibnizxu-ship-it.github.io',data});
  bridge.chrome.runtime.onMessage.addListener((_, __, cb) => { reply = cb; return true; });
  bridge.setPanelVisible(true);
  send({kind:'ready'});
  send({kind:'request',method:'runtime.sendMessage',args:['slow'],seq:1});
  current = null;
  let changes = 0;
  bridge.chrome.storage.onChanged.addListener(() => ++changes);
  await bridge.chrome.storage.session.set({v:1});
  bridge.setPanelVisible(false);
  assert.equal(changes,1);
  current = {postMessage:msg=>messages.push(msg)};
  reply('old result');
  await new Promise(setImmediate);
  assert.deepEqual(messages.map(m=>m.kind),['panel-visibility']);
});

test('desktop fusion keeps the extra copy after 60s', async t => {
  const c=clock();
  const {engine}=client(t,'inline','',w=>Object.assign(w,c.api,{navigator:{}}));
  await engine.call('load',{save:'{"mons":[]}'});
  await engine.call('fusion',{op:'minimap'});
  assert.equal(await c.advance(61000),0);
  assert.deepEqual(await engine.call('fusion',{op:'minimap'}),{step:null});
});

test('mobile fusion releases 60s after the last job, retains primary save and cancels on dispose', async t => {
  const c = clock();
  const {engine} = client(t,'inline','',w => {
    Object.assign(w,c.api);
    const load = w.__PCC_US_ENGINE_LOADER__;
    w.__PCC_US_ENGINE_LOADER__ = async () => [...await load(),
      'const boot=self.PCCEngine.boot; self.PCCEngine.boot=(...args)=>{console.count();return boot(...args)}'];
    w.console = {...console,count:()=>copies++};
  });
  let copies = 0;
  await engine.call('load',{save:'{"mons":[]}'});
  const predict = () => engine.call('fusion',{op:'minimap'});
  await predict();
  await c.advance(59999);
  await predict();
  assert.equal(copies,2);
  await c.advance(59999);
  assert.equal([...c.timers.values()].filter(t=>t.at===119999).length,1);
  await c.advance(1);
  assert.deepEqual(await predict(),{step:null});
  assert.equal(copies,3);
  await engine.call('cancel',{idle:true});
  assert.deepEqual(await predict(),{step:null});
  assert.equal(copies,4);
  engine.dispose();
  assert.equal(c.timers.size,0);
});
