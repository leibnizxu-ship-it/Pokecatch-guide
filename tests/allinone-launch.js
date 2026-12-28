const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash, webcrypto } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const entry = 'pokecatch-allinone.user.js';
const bundle = 'allinone/runtime-us.js';
const base = 'https://leibnizxu-ship-it.github.io/Pokecatch-guide/';
const game = 'https://test.pokecatch-online.pages.dev/play';
const manifest = () => JSON.parse(read('allinone/manifest.json'));
function launch({corrupt = false, blockMain = false, setup = () => {}, observe = false} = {}) {
  const requests = [], events = {}, failures = [], warnings = [], store = new Map();
  const noop = () => {};
  let menu, drawer, complete;
  const done = new Promise(resolve => { complete = resolve; });
  function element(tag) {
    const el = {
      tagName:tag, dataset:{}, children:[], style:{setProperty:noop, removeProperty:noop},
      classList:{toggle:noop, add:noop, remove:noop, contains:() => false},
      getAttribute:() => null, hasAttribute:() => false, setAttribute:noop, removeAttribute:noop,
      append(...args) { this.children.push(...args); },
      replaceChildren(...args) { this.children = args; if (tag === 'section') complete(); },
      appendChild(node) { this.append(node); return node; },
      attachShadow:() => element('shadow'), remove:noop, addEventListener:noop, removeEventListener:noop,
      querySelector:() => tag === 'shadow' ? element('panel') : null, querySelectorAll:() => [],
      getElementById:() => null, dispatchEvent:noop, matches:() => false, closest:() => null, contains:() => false
    };
    if (tag === 'section' && !drawer) drawer = el;
    return el;
  }
  const document = {...element('document'), readyState:'complete', head:element('head'), body:element('body'),
    documentElement:element('html'), createElement:element, createElementNS:(ns,t) => element(t),
    createTextNode:element, scripts:[]};
  const storage = {getItem:() => null, setItem:noop};
  const win = {
    document, location:new URL(game), URL, URLSearchParams, crypto:webcrypto, TextEncoder, TextDecoder,
    Event, CustomEvent, structuredClone, performance, localStorage:storage, sessionStorage:storage,
    navigator:{language:'zh-CN'}, matchMedia:() => ({matches:false, addEventListener:noop}),
    MutationObserver:class { observe() {} disconnect() {} }, getComputedStyle:() => ({}),
    setTimeout:noop, clearTimeout:noop, setInterval:noop, clearInterval:noop,
    requestAnimationFrame:noop, cancelAnimationFrame:noop, postMessage:noop, removeEventListener:noop,
    addEventListener(name,fn) { (events[name] ??= []).push(fn); },
    dispatchEvent(e) { for (const fn of events[e.type] || []) fn(e); },
    console:{...console, warn(...args) { warnings.push(args.join(' ')); },
      error(...args) { failures.push(args.join(' ')); complete(); }},
    GM_listValues:() => [...store.keys()], GM_setValue:(k,v) => store.set(k,v),
    GM_getValue:k => store.get(k), GM_deleteValue:k => store.delete(k),
    GM_registerMenuCommand:(label,fn) => { menu = fn; },
    GM_xmlhttpRequest(opts) {
      requests.push(opts.url);
      if (!blockMain) {
        assert.ok(win.__PCC_FRIENDS_BRIDGE_INSTALLED__ && win.__PCG_EXP_BRIDGE_INSTALLED__);
        assert.ok(win.__PCG_PBF_MAIN_BRIDGE__ && typeof win.__pccTravel21 === 'function');
      }
      if (opts.url.includes('/engine-us.js?')) {
        opts.onload({status:200, responseText:read('allinone/engine-us.js')});
        return;
      }
      const hash = createHash('sha256').update(read(bundle)).digest('hex').slice(0,8);
      assert.equal(opts.url, base + bundle + '?v=' + manifest().version + '&h=' + hash);
      opts.onload({status:200, responseText:read(bundle) + (corrupt ? '\nthrow Error("stale")' : '')});
    }
  };
  win.self = win.top = win.window = win.parent = win.unsafeWindow = win;
  setup(win);
  vm.createContext(win);
  document.documentElement.appendChild = script => {
    if (blockMain) return;
    document.currentScript = script;
    vm.runInContext(script.textContent, win);
    document.currentScript = null;
  };
  if (blockMain) win.unsafeWindow = {self:win, top:win, Function() { throw new Error('CSP blocked MAIN'); }};
  const code = read(entry);
  vm.runInContext(observe ? code.replace('return {chrome, startBackground, startContent, setPanelVisible};',
    'window.testContent = content; return {chrome, startBackground, startContent, setPanelVisible};')
    .replace('bridge.startContent(modules);', 'bridge.startContent(modules); window.testStarted = true;') : code, win);
  return {win, done, requests, failures, warnings, menu, get drawer() { return drawer; }};
}

module.exports = {launch};
