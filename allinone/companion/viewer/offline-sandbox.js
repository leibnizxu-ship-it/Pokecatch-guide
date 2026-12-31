/* Poke'Catch Unified MV3 — Isolated Offline Prediction Sandbox
 * Runs inside manifest sandbox.pages ("companion/viewer/offline-sandbox.html") under strict CSP:
 *   sandbox allow-scripts; default-src 'none'; script-src 'self' 'unsafe-eval'; worker-src blob:
 *
 * Protocol (aligned with offline-predictor.js):
 *   Host -> Sandbox:
 *     - { type: "OFFPRED_SANDBOX_PING" }
 *     - { type: "OFFPRED_SANDBOX_RUN", reqId, appCode, langCode, saveJson, opts }
 *     - { type: "OFFPRED_SANDBOX_CANCEL", reqId }
 *   Sandbox -> Host:
 *     - { type: "OFFPRED_SANDBOX_READY" }
 *     - { type: "OFFPRED_SANDBOX_PROGRESS", reqId, progress, steps }
 *     - { type: "OFFPRED_SANDBOX_RESULT", reqId, ok, result, error }
 */
(function (root) {
  "use strict";

  const GAME_SAVE_KEY = "gachamon-save-v1";
  const GAME_LANG_KEY = "pokecatch.lang";
  const DEFAULT_HORIZON_MS = 8 * 3600 * 1000;
  const DEFAULT_MAX_STEPS = 200005;
  const DEFAULT_YIELD_SLICE_MS = 24;
  const UNOWN_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ!?";

  const LEGEND_DEX = [
    144, 145, 146, 150, 151, 243, 244, 245, 249, 250, 251, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
    480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649,
    716, 717, 718, 719, 720, 721, 772, 773, 785, 786, 787, 788, 789, 790, 791, 792, 793, 794, 795, 796, 797, 798, 799, 800, 801, 802, 803, 804, 805, 806, 807, 808, 809,
    888, 889, 890, 891, 892, 893, 894, 895, 896, 897, 898
  ];

  const LEGEND_NAMES = [
    "超梦", "梦幻", "急冻鸟", "闪电鸟", "火焰鸟", "雷公", "炎帝", "水君", "洛奇亚", "凤王", "时拉比",
    "雷吉洛克", "雷吉艾斯", "雷吉斯奇鲁", "拉帝亚斯", "拉帝欧斯", "盖欧卡", "固拉多", "烈空坐", "基拉祈", "代欧奇希斯",
    "帝牙卢卡", "帕路奇亚", "帕路奇犽", "席多蓝恩", "雷吉奇卡斯", "骑拉帝纳", "基拉帝纳", "克雷色利亚", "霏欧纳", "玛纳霏", "达克莱伊", "谢米", "阿尔宙斯",
    "比克提尼", "勾帕路翁", "代拉基翁", "毕力吉翁", "龙卷云", "雷电云", "莱希拉姆", "捷克罗姆", "土地云", "酋雷姆", "凯路迪欧", "美洛耶塔", "盖诺赛克特",
    "哲尔尼亚斯", "伊裴尔塔尔", "基格尔德", "蒂安希", "胡帕", "波尔凯尼恩", "科斯莫古", "科斯莫姆", "索尔迦雷欧", "露奈雅拉",
    "虚吾伊德", "爆肌蚊", "费洛美螂", "电束木", "铁火辉夜", "纸御剑", "恶食大王", "奈克洛兹玛", "玛机雅娜", "玛夏多",
    "毒贝比", "四颚针龙", "垒磊石", "砰头小丑", "捷拉奥拉", "美录坦", "美录梅塔",
    "卡璞", "苍响", "藏玛然特", "无极汰那", "熊徒弟", "武道熊师", "雷吉艾勒奇", "雷吉铎拉戈", "雪暴马", "灵幽马", "蕾冠王", "诡角鹿", "萨戮德"
  ];

  const FORM_MAP = {
    649: { 1: "水流卡带", 2: "闪电卡带", 3: "火焰卡带", 4: "冰冻卡带" },
    641: { 1: "灵兽形态", 2: "化身形态" },
    642: { 1: "灵兽形态", 2: "化身形态" },
    645: { 1: "灵兽形态", 2: "化身形态" },
    646: { 1: "暗黑", 2: "焰白" },
    648: { 1: "舞步形态", 2: "咏唱形态" },
    555: { 1: "达摩模式" },
    710: { 1: "小尺寸", 2: "大尺寸", 3: "特大尺寸" },
    711: { 1: "小尺寸", 2: "大尺寸", 3: "特大尺寸" },
    720: { 1: "解放" }
  };

  const SPECIAL_NAMES = {
    17201: "刺刺耳皮丘",
    90025: "皮卡丘（特别个体）",
    90125: "圣诞皮卡丘",
    90225: "插画家皮卡丘"
  };

  const WHERE_FALLBACK_MAP = {
    raid: "团体战",
    "raid boss": "团体战",
    "shiny raid": "异色团体战",
    "raid chromatique": "异色团体战",
    "mega raid": "超级团体战",
    "méga-raid": "超级团体战",
    "legendary mega raid": "传说超级团体战",
    "méga-raid légendaire": "传说超级团体战",
    "mega legendary raid": "传说超级团体战",
    "legendary zone": "传说区域",
    "zone légendaire": "传说区域",
    wild: "野外",
    sauvage: "野外",
    gift: "赠送",
    cadeau: "赠送"
  };

  const NULL_PROPS = new Set([
    "nextSibling", "previousSibling", "parentNode", "parentElement",
    "firstChild", "lastChild", "firstElementChild", "lastElementChild",
    "nextElementSibling", "previousElementSibling", "offsetParent"
  ]);
  const NULL_CALLS = new Set(["nextNode", "previousNode", "closest"]);

  const BUILTINS = [
    "Object", "Function", "Array", "Number", "Boolean", "String", "Symbol", "Promise", "RegExp", "Error",
    "TypeError", "RangeError", "SyntaxError", "EvalError", "ReferenceError", "URIError", "JSON", "Intl",
    "ArrayBuffer", "Uint8Array", "Uint8ClampedArray", "Int8Array", "Uint16Array", "Int16Array",
    "Uint32Array", "Int32Array", "Float32Array", "Float64Array", "BigInt", "DataView",
    "Map", "Set", "WeakMap", "WeakSet", "WeakRef", "Reflect",
    "parseInt", "parseFloat", "isNaN", "isFinite", "encodeURIComponent", "decodeURIComponent",
    "encodeURI", "decodeURI", "escape", "unescape", "URL", "URLSearchParams",
    "TextEncoder", "TextDecoder", "AbortController", "AbortSignal", "Blob", "Headers", "Response",
    "MessageChannel", "EventTarget", "structuredClone", "atob", "btoa", "crypto", "Infinity", "NaN"
  ];

  // Fast macrotask yield without 4ms/1000ms timer clamping in hidden iframes
  const yieldChannel = typeof MessageChannel === "function" ? new MessageChannel() : null;
  let yieldQueue = [];
  if (yieldChannel) {
    yieldChannel.port1.onmessage = () => {
      const fns = yieldQueue;
      yieldQueue = [];
      for (let i = 0; i < fns.length; i++) fns[i]();
    };
  }
  function yieldTick() {
    if (!yieldChannel) {
      return new Promise((resolve) => setTimeout(resolve, 0));
    }
    return new Promise((resolve) => {
      yieldQueue.push(resolve);
      if (yieldQueue.length === 1) yieldChannel.port2.postMessage(0);
    });
  }

  function perfNow() {
    return root.performance && typeof root.performance.now === "function"
      ? root.performance.now()
      : Date.now();
  }

  function formatWhereLabel(where) {
    const raw = String(where || "").trim();
    if (!raw || raw === "-") return "未知来源";
    const lower = raw.toLowerCase();
    if (WHERE_FALLBACK_MAP[lower]) return WHERE_FALLBACK_MAP[lower];
    return raw;
  }

  function tr(w, text) {
    const s = String(text || "");
    if (!s) return "";
    try {
      const dict = w && w.I18N && (w.I18N["zh-Hans"] || w.I18N["zh-Hant"]);
      if (dict && typeof dict[s] === "string" && dict[s]) return dict[s];
    } catch (_) {}
    try {
      const fn = (w && w.__pcgA && w.__pcgA._t) || (w && w._t);
      if (typeof fn === "function") {
        const out = fn(s);
        if (out && typeof out === "string") return out;
      }
    } catch (_) {}
    return s;
  }

  function isMegaId(w, id) {
    const n = +id;
    if (!Number.isFinite(n) || n < 70000 || n >= 90000) return false;
    try {
      const F = w && w.__pcgA && w.__pcgA.FORMS;
      if (F && typeof F.isMega === "function") return !!F.isMega(n);
    } catch (_) {}
    if (n === 72001) return false;
    if ((n >= 71001 && n <= 71009) || (n >= 71101 && n <= 71109) || (n >= 72001 && n <= 72009)) return false;
    return true;
  }

  function baseSpeciesOf(w, id) {
    const n = +id;
    if (!Number.isFinite(n) || n <= 0) return n;
    if (n > 20100 && n < 20100 + UNOWN_LETTERS.length) return 201;
    if (n >= 90000 && n < 91000) {
      const sp3 = n % 1000;
      if (sp3 >= 1 && sp3 <= 721) return sp3;
      const sp2 = n % 100;
      if (sp2 >= 1 && sp2 <= 721) return sp2;
      return n;
    }
    try {
      const F = w && w.__pcgA && w.__pcgA.FORMS;
      if (F && typeof F.baseOf === "function") {
        const b = +F.baseOf(n);
        if (b && b !== n) return b;
      }
    } catch (_) {}
    if ((n >= 71001 && n <= 71009) || (n >= 71101 && n <= 71109) || (n >= 72001 && n <= 72009)) {
      return Math.floor(n / 100);
    }
    if (n >= 70000 && n < 90000) {
      const b = Math.floor((n - 70000) / 10);
      if (b >= 1 && b <= 999) return b;
    }
    if (n > 1000) {
      const b = Math.floor(n / 100);
      if (b >= 1 && b <= 999) return b;
    }
    return n;
  }

  function monName(w, id) {
    id = +id;
    if (SPECIAL_NAMES[id]) return SPECIAL_NAMES[id];
    let tab = null;
    try {
      const D = (w && w.I18N_DATA) || {};
      const order = ["zh-Hans", "zh-Hant", "en"];
      for (let oi = 0; oi < order.length && !tab; oi++) {
        if (D[order[oi]] && D[order[oi]].pokemon) tab = D[order[oi]].pokemon;
      }
      if (!tab) {
        for (const k in D) {
          if (D[k] && D[k].pokemon) {
            tab = D[k].pokemon;
            break;
          }
        }
      }
    } catch (_) {
      tab = null;
    }
    let F = null;
    try {
      F = w && w.__pcgA && w.__pcgA.FORMS;
    } catch (_) {
      F = null;
    }
    function pick(n) {
      try {
        if (tab && tab[n] && tab[n][0]) return tab[n][0];
      } catch (_) {}
      try {
        const G2 = w && w.__pcgA && w.__pcgA.Game;
        if (G2 && G2.DEX && G2.DEX[n] && G2.DEX[n].name) return tr(w, G2.DEX[n].name);
      } catch (_) {}
      return "#" + n;
    }

    if (id > 20100 && id < 20100 + UNOWN_LETTERS.length) {
      const letter = UNOWN_LETTERS[id - 20100];
      return pick(201) + (letter ? "·" + letter : "");
    }

    const base = baseSpeciesOf(w, id);
    const bn = pick(base);
    if (id === base) return bn;

    if (isMegaId(w, id)) {
      let mTag = "";
      try {
        if (F && typeof F.tagOf === "function") mTag = String(F.tagOf(id) || "");
      } catch (_) {
        mTag = "";
      }
      if (mTag === "P" || base === 382 || base === 383) return "原始" + bn;
      let xy = "";
      if (mTag.length > 1) {
        xy = mTag.slice(1);
      } else if (base === 6 || base === 150) {
        const rem = id % 10;
        if (rem === 1) xy = "X";
        else if (rem === 2) xy = "Y";
      }
      return "超级" + bn + xy;
    }

    const code = id % 100;
    if (FORM_MAP[base] && FORM_MAP[base][code]) {
      const sfx = FORM_MAP[base][code];
      return base === 646 || base === 720 ? sfx + bn : bn + "·" + sfx;
    }
    let lbl = "";
    try {
      if (F && typeof F.label === "function") lbl = tr(w, String(F.label(id) || ""));
    } catch (_) {
      lbl = "";
    }
    if (lbl) {
      return lbl === bn || lbl.indexOf(bn) >= 0 ? lbl : bn + "·" + lbl;
    }
    return bn;
  }

  function itemName(w, key, megaId) {
    const k = String(key || "");
    if (!k) return "";
    try {
      const zhItems = w && w.I18N_DATA && w.I18N_DATA["zh-Hans"] && w.I18N_DATA["zh-Hans"].items;
      if (zhItems && zhItems[k]) return String(zhItems[k]);
    } catch (_) {}
    try {
      const names = w && w.__pcgA && w.__pcgA.ITEM_NAMES;
      if (names && names[k]) return tr(w, names[k]);
    } catch (_) {}
    if (megaId) {
      return monName(w, megaId) + "进化石";
    }
    return tr(w, k);
  }

  function isLegendName(nm) {
    const n = String(nm || "");
    for (let q = 0; q < LEGEND_NAMES.length; q++) {
      if (n.indexOf(LEGEND_NAMES[q]) >= 0) return true;
    }
    return false;
  }

  function tagOf(c, nm, isLg, w) {
    const id = +(c && c.id);
    const base = baseSpeciesOf(w, id);
    const wh = String((c && c.where) || "");
    if (isLg && (isLg(id) || (base !== id && isLg(base)))) return "legend";
    if (isLegendName(nm)) return "legend";
    if (/l[eé]gend|神兽|传说/i.test(wh)) return "legend";
    if (/raid|boss|团体战/i.test(wh)) return "raid";
    if (LEGEND_DEX.indexOf(id) >= 0 || LEGEND_DEX.indexOf(base) >= 0) return "legend";
    if (isMegaId(w, id)) return "mega";
    return "rare";
  }

  function interesting(c, isLg, w) {
    const id = +(c && c.id);
    const base = baseSpeciesOf(w, id);
    const wh = String((c && c.where) || "");
    if (isLg && (isLg(id) || (base !== id && isLg(base)))) return true;
    if (LEGEND_DEX.indexOf(id) >= 0 || LEGEND_DEX.indexOf(base) >= 0) return true;
    return !!(c && c.shiny) || isMegaId(w, id) || /Raid|l[eé]gend|legend|团体战|神兽/i.test(wh);
  }

  // ---------- Isolated Game Environment Builder (modeled on Lite engine-core.js) ----------
  function makeStub() {
    const nil = () => null;
    const stub = new Proxy(function () {}, {
      get(t, k) {
        if (k === Symbol.toPrimitive) return () => "";
        if (k === "then" || k === "catch" || k === "finally") return undefined;
        if (k === Symbol.iterator) return function* () {};
        if (k === "length" || k === "size") return 0;
        if (k === "hidden") return true;
        if (k === "matches") return false;
        if (k === "toString" || k === "valueOf") return () => "";
        if (k === "querySelector") {
          return () =>
            new Proxy(stub, {
              get(el, prop) {
                return prop === "parentNode" ? stub : el[prop];
              }
            });
        }
        if (k === "createElement") {
          return (name) => (name === "template" ? { content: { firstElementChild: stub } } : stub);
        }
        if (NULL_PROPS.has(k)) return null;
        if (NULL_CALLS.has(k)) return nil;
        return stub;
      },
      apply() { return stub; },
      construct() { return stub; },
      set() { return true; },
      has() { return true; },
      deleteProperty() { return true; }
    });
    return stub;
  }

  function makeSyntheticEnv(real, initialNowMs) {
    const stub = makeStub();
    const store = new Map();
    const sessStore = new Map();
    const noop = () => 0;
    const ctor = function () { return stub; };
    const clockState = { now: initialNowMs };
    const proxyHandlers = [];

    const makeStorage = (map) => ({
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => { map.set(k, String(v)); },
      removeItem: (k) => { map.delete(k); },
      clear: () => map.clear(),
      key: (i) => [...map.keys()][i] ?? null,
      get length() { return map.size; }
    });

    const g = {};
    for (let i = 0; i < BUILTINS.length; i++) {
      const k = BUILTINS[i];
      if (real[k] !== undefined) g[k] = real[k];
    }

    // Isolated Math so Object.freeze(Math) inside bundle never touches sandbox global Math
    g.Math = Object.create(real.Math, {
      random: { value: () => real.Math.random() }
    });

    // Wrapped Date with controllable Date.now()
    const RealDate = real.Date;
    g.Date = new Proxy(RealDate, {
      get(target, prop, receiver) {
        if (prop === "now") return () => clockState.now;
        return Reflect.get(target, prop, receiver);
      },
      construct(target, args, newTarget) {
        return Reflect.construct(target, args, RealDate);
      },
      apply(target, thisArg, args) {
        return Reflect.apply(target, thisArg, args);
      }
    });

    // Hooked Proxy constructor (captures module table handlers just like offline-predictor.js)
    const RealProxy = real.Proxy;
    g.Proxy = new RealProxy(RealProxy, {
      construct(target, args) {
        const p = Reflect.construct(target, args);
        try {
          const h = args && args[1];
          if (h && typeof h.get === "function") proxyHandlers.push(h);
        } catch (_) {}
        return p;
      }
    });

    const fakeFetch = (u) => {
      const s = typeof u === "string" ? u : (u && u.url) || "";
      if (s.indexOf("?clock=") >= 0) {
        const dateHeader = new RealDate(clockState.now).toUTCString();
        if (typeof real.Response === "function") {
          return Promise.resolve(new real.Response("", { status: 200, headers: { Date: dateHeader } }));
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: (name) => (String(name || "").toLowerCase() === "date" ? dateHeader : null) },
          text: () => Promise.resolve("")
        });
      }
      return new Promise(() => {});
    };

    Object.assign(g, {
      console: {
        log: noop, info: noop, debug: noop, warn: noop, error: noop,
        table: noop, group: noop, groupEnd: noop, trace: noop
      },
      document: stub,
      localStorage: makeStorage(store),
      sessionStorage: makeStorage(sessStore),
      navigator: {
        language: "zh-CN",
        languages: ["zh-CN"],
        userAgent: "PcgOfflineSandbox",
        onLine: false,
        maxTouchPoints: 0,
        clipboard: stub
      },
      location: {
        origin: "https://pokecatch-online.app",
        href: "https://pokecatch-online.app/",
        protocol: "https:",
        host: "pokecatch-online.app",
        hostname: "pokecatch-online.app",
        pathname: "/",
        hash: "",
        search: "",
        reload: noop,
        replace: noop,
        assign: noop
      },
      history: stub,
      screen: { width: 1280, height: 800, orientation: stub },
      innerWidth: 1280,
      innerHeight: 800,
      devicePixelRatio: 1,
      setTimeout: noop,
      clearTimeout: noop,
      setInterval: noop,
      clearInterval: noop,
      requestAnimationFrame: noop,
      cancelAnimationFrame: noop,
      requestIdleCallback: noop,
      cancelIdleCallback: noop,
      queueMicrotask: (fn) => Promise.resolve().then(fn),
      performance: {
        now: () => perfNow(),
        mark: noop,
        measure: noop,
        getEntriesByType: () => []
      },
      matchMedia: () => ({
        matches: false,
        media: "",
        addEventListener: noop,
        removeEventListener: noop,
        addListener: noop,
        removeListener: noop
      }),
      addEventListener: noop,
      removeEventListener: noop,
      dispatchEvent: noop,
      postMessage: noop,
      fetch: fakeFetch,
      XMLHttpRequest: ctor,
      WebSocket: ctor,
      EventSource: ctor,
      BroadcastChannel: ctor,
      Worker: undefined,
      SharedWorker: undefined,
      indexedDB: undefined,
      caches: undefined,
      Notification: undefined,
      visualViewport: undefined,
      alert: noop,
      confirm: () => false,
      prompt: () => null,
      open: noop,
      close: noop,
      focus: noop,
      blur: noop,
      scrollTo: noop,
      scroll: noop,
      scrollBy: noop,
      print: noop,
      getComputedStyle: () => stub,
      getSelection: () => stub,
      Image: ctor,
      Audio: ctor,
      AudioContext: undefined,
      webkitAudioContext: undefined,
      OffscreenCanvas: undefined,
      Path2D: ctor,
      ResizeObserver: ctor,
      MutationObserver: ctor,
      IntersectionObserver: ctor,
      PerformanceObserver: ctor,
      FileReader: ctor,
      DOMParser: ctor,
      XMLSerializer: ctor,
      FontFace: ctor,
      Node: function Node() {},
      Element: function Element() {},
      HTMLElement: function HTMLElement() {},
      HTMLImageElement: function HTMLImageElement() {},
      HTMLCanvasElement: function HTMLCanvasElement() {},
      SVGElement: function SVGElement() {},
      Event: function Event() {},
      CustomEvent: function CustomEvent() {},
      KeyboardEvent: function KeyboardEvent() {},
      PointerEvent: function PointerEvent() {},
      File: function File() {},
      NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 },
      CSS: { escape: (s) => String(s), supports: () => false },
      supabase: stub,
      onbeforeunload: null,
      isSecureContext: true,
      LANG_PICK: {
        pref: "zh-Hans",
        lang: "zh-Hans",
        LANGS: ["fr", "en", "es", "de", "zh-Hans", "zh-Hant", "ko", "ja"]
      },
      LANG_FILES: {},
      ADMIN_FILES: [],
      I18N: {},
      I18N_DATA: {},
      CDN: "https://pokecatch-online.app/",
      BUILD: "offline-sandbox",
      ONLINE: 0,
      SPREAD: 0,
      LEAVE: 0,
      SW_REG: undefined,
      BOOT_FAIL: noop,
      GAME_INTRO: "",
      Theme: { PREFS: ["dark", "light", "auto"], pref: "dark", resolved: () => "dark", set: noop }
    });

    g.window = g.self = g.top = g.parent = g.frames = g.globalThis = g;

    return { g, store, clockState, proxyHandlers };
  }

  function evalInEnv(env, code, extra) {
    const names = Object.keys(env.g);
    const fn = new Function(...names, "__pccEnv", code); // eslint-disable-line no-new-func
    return fn(...names.map((k) => env.g[k]), extra);
  }

  function instrumentAppCode(src) {
    let code = String(src || "");
    // Hook 1: intercept __seal (proven mechanism from Lite engine-core.js)
    // Only the isolated game copy needs mutable rules. Capture the proxy itself, not its handler.
    code = code.replace(/if\(([\w$]+)===["']__seal["']\)return [\w$]+;/, (_, key) => {
      return 'if('+key+'==="__seal")return function(){__pccEnv.ns=this};';
    });
    code = code.replace(/__seal\s*:\s*function\s*\(\s*\)\s*\{/, () => "__seal:function(){__pccEnv.ns=this;return;");
    // Hook 2: early capture right before =globalThis, in case boot throws before __seal
    const anchor = code.indexOf("get Adventure(){") >= 0
      ? code.indexOf("get Adventure(){")
      : code.indexOf("get Game(){");
    if (anchor >= 0) {
      const head = code.slice(Math.max(0, anchor - 16384), anchor);
      let nsName = null;
      let m;
      const re = /([A-Za-z_$][\w$]*)=\{get [A-Za-z_$][\w$]*\(\)\{/g;
      while ((m = re.exec(head))) nsName = m[1];
      if (nsName) {
        const tail = code.slice(anchor, anchor + 32768);
        const gt = /,([A-Za-z_$][\w$]*)=globalThis,/.exec(tail);
        if (gt) {
          const pos = anchor + gt.index;
          code =
            code.slice(0, pos) +
            "," +
            gt[1] +
            "=(__pccEnv.ns=" +
            nsName +
            ",globalThis)," +
            code.slice(pos + gt[0].length);
        }
      }
    }
    return code;
  }

  function resolveModuleApi(slot, env) {
    if (slot.ns && slot.ns.Game && slot.ns.Adventure && typeof slot.ns.Adventure.offline === "function") {
      return {
        Game: slot.ns.Game,
        Adventure: slot.ns.Adventure,
        Clock: slot.ns.Clock || null,
        LegendZones: slot.ns.LegendZones || null,
        FORMS: slot.ns.FORMS || null,
        Mega: slot.ns.Mega || null,
        ITEM_NAMES: slot.ns.ITEM_NAMES || null,
        CONFIG: slot.ns.CONFIG || null,
        _t: typeof slot.ns._t === "function" ? slot.ns._t : null
      };
    }

    // Hook 3 fallback: inspect captured Proxy handlers (identical to offline-predictor.js)
    for (let j = 0; j < env.proxyHandlers.length; j++) {
      try {
        const h = env.proxyHandlers[j];
        const adv0 = h.get({}, "Adventure");
        if (adv0 && typeof adv0.offline === "function") {
          const safeGet = (prop) => {
            try { return h.get({}, prop); } catch (_) { return null; }
          };
          return {
            Game: safeGet("Game"),
            Adventure: adv0,
            Clock: safeGet("Clock"),
            LegendZones: safeGet("LegendZones"),
            FORMS: safeGet("FORMS"),
            Mega: safeGet("Mega"),
            ITEM_NAMES: safeGet("ITEM_NAMES"),
            CONFIG: safeGet("CONFIG"),
            _t: safeGet("_t")
          };
        }
      } catch (_) {}
    }

    return null;
  }

  // ---------- Main Offline Prediction Execution ----------
  let activeJob = null;

  async function runOfflineSimulation(req, postMsg) {
    const reqId = req.reqId;
    const opts = req.opts && typeof req.opts === "object" ? req.opts : {};
    const horizonMs =
      Number.isFinite(+opts.horizonMs) && +opts.horizonMs > 0 ? Math.min(DEFAULT_HORIZON_MS, +opts.horizonMs) : DEFAULT_HORIZON_MS;
    const maxSteps =
      Number.isFinite(+opts.maxSteps) && +opts.maxSteps >= 1 ? Math.min(DEFAULT_MAX_STEPS, Math.floor(+opts.maxSteps)) : DEFAULT_MAX_STEPS;
    const fastMode = opts.fastMode !== undefined ? Boolean(opts.fastMode) : true;
    const yieldSliceMs =
      Number.isFinite(+opts.yieldSliceMs) && +opts.yieldSliceMs > 0 ? +opts.yieldSliceMs : DEFAULT_YIELD_SLICE_MS;

    if (!req.appCode || typeof req.appCode !== "string") {
      throw new Error("缺少游戏引擎源码（appCode）");
    }
    if (!req.saveJson || typeof req.saveJson !== "string") {
      throw new Error("缺少存档内容（saveJson）");
    }

    const job = { reqId, aborted: false };
    if (activeJob) activeJob.aborted = true;
    activeJob = job;
    try {
      return await simulate(job, req, postMsg, {horizonMs, maxSteps, fastMode, yieldSliceMs});
    } finally {
      if (activeJob === job) activeJob = null;
    }
  }

  async function simulate(job, req, postMsg, {horizonMs, maxSteps, fastMode, yieldSliceMs}) {
    const reqId = req.reqId, opts = req.opts || {};
    const emitProgress = (progress, steps) => {
      postMsg({
        type: "OFFPRED_SANDBOX_PROGRESS",
        reqId,
        progress,
        steps: Number(steps) || 0
      });
    };

    emitProgress(-1, 0);
    await yieldTick();
    if (job.aborted) throw new Error("aborted");

    const future = JSON.parse(req.saveJson);
    const OLD = Number.isFinite(+opts.tick) && +opts.tick > 0 ? +opts.tick : (+future.lastTick || Date.now());
    const targetNow = OLD + horizonMs;
    future.lastTick = targetNow + 3600 * 1000;
    const futureJson = JSON.stringify(future);

    const env = makeSyntheticEnv(root, targetNow);
    env.store.set(GAME_LANG_KEY, "zh-Hans");
    env.store.set(GAME_SAVE_KEY, futureJson);

    const slot = { ns: null };
    if (req.langCode && typeof req.langCode === "string" && req.langCode.trim()) {
      try {
        evalInEnv(env, req.langCode, slot);
      } catch (_) {
        // Fallback cleanly if language bundle fails
      }
    }

    const instrumented = instrumentAppCode(req.appCode);
    let bootErr = null;
    try {
      evalInEnv(env, instrumented, slot);
    } catch (e) {
      bootErr = e;
    }

    const A = resolveModuleApi(slot, env);
    if (!A || !A.Game || !A.Adventure || typeof A.Adventure.offline !== "function") {
      throw new Error("游戏引擎没能在离线沙盒内加载" + (bootErr ? "：" + (bootErr.message || bootErr) : ""));
    }

    const w = env.g;
    w.__pcgA = A;

    const G = A.Game;
    const saveKey = (A.CONFIG && A.CONFIG.SAVE_KEY) || GAME_SAVE_KEY;
    if (saveKey !== GAME_SAVE_KEY) {
      env.store.set(saveKey, futureJson);
    }
    if (typeof G.load === "function" && (!G.S || !G.S.lastTick || G.S.lastTick !== future.lastTick)) {
      env.store.set(saveKey, futureJson);
      G.load();
    }

    if (!G.S) {
      throw new Error("游戏引擎未能载入存档状态");
    }

    try {
      if (A.Clock && typeof A.Clock.ready === "function") {
        await Promise.race([
          A.Clock.ready().catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 200))
        ]);
      }
    } catch (_) {}

    if (job.aborted) throw new Error("aborted");

    const S = G.S;
    const t0 = perfNow();
    emitProgress(0, 0);

    try {
      if (A.Adventure && typeof A.Adventure.ensure === "function") {
        A.Adventure.ensure();
      }
    } catch (_) {}

    let teamLen = 1;
    try {
      if (typeof G.teamMons === "function") {
        const tm = G.teamMons();
        if (Array.isArray(tm)) teamLen = tm.length;
      }
    } catch (_) {}

    if (teamLen === 0) {
      return {
        emptyTeam: true,
        elapsed: 0,
        done: true,
        steps: 0,
        battles: 0,
        captures: 0,
        early: false,
        eliteFreeze: false,
        eliteFreezeKind: "",
        events: [],
        shinies: [],
        legends: [],
        allCaps: [],
        gems: [],
        shinyFled: 0,
        shinyFull: 0,
        firstFledAt: null,
        firstFullAt: null,
        raid: null,
        legendZone: null,
        tower: null,
        pension: null,
        zones: [],
        caughtAt: null,
        wallMs: Math.round(perfNow() - t0)
      };
    }

    const isLg = (id) => {
      try {
        return !!G.isLegend(id);
      } catch (_) {
        return false;
      }
    };

    const advState = S.adv || {};
    const hasChromaOrMcap = !!(advState.zone && (advState.zone.chroma >= 1 || advState.zone.mcap));
    const eliteFreeze = !!(advState.league || (advState.zone && advState.zone.elite && !hasChromaOrMcap));
    const eliteFreezeKind = advState.league ? "league" : eliteFreeze ? "elite" : "";

    let zones = [];
    try {
      const LZ = A.LegendZones;
      const zs = (LZ && LZ.ZONES) || [];
      for (let zi = 0; zi < zs.length; zi++) {
        const z0 = zs[zi];
        let canE = false;
        let att = 0;
        try {
          canE = !!LZ.eliteCan(z0);
        } catch (_) {}
        try {
          att = +((S.elite && S.elite[z0.id] && S.elite[z0.id].t) || 0);
        } catch (_) {}
        if (!canE && !att) continue;
        zones.push({
          id: z0.id,
          name: monName(w, z0.id),
          zone: tr(w, String(z0.zone || "")),
          reg: String(z0.region || ""),
          can: canE,
          tries: att
        });
      }
      zones.sort((x, y) => (y.can ? 1 : 0) - (x.can ? 1 : 0) || y.tries - x.tries);
      zones = zones.slice(0, 3);
    } catch (_) {
      zones = [];
    }

    S.lastTick = OLD;
    const skew = (A.Clock && A.Clock.skew) || 0;
    env.clockState.now = targetNow - skew;
    if (A.Clock && typeof A.Clock.now === "function") {
      try {
        A.Clock.now = () => targetNow;
      } catch (_) {}
    }

    const adv = A.Adventure.offline(horizonMs);
    const events = [];
    const shinies = [];
    const legends = [];
    const allCaps = [];
    const gems = [];
    let prevLen = (adv.sum.captures || []).length;
    let prevGemsLen = (adv.sum.gems || []).length;
    let prevFled = +(adv.sum.shinyFled || 0);
    let prevFull = +(adv.sum.shinyFull || 0);
    let firstFledAt = null;
    let firstFullAt = null;
    let raidCaughtAt = null;
    const zid = S.adv && S.adv.zone ? S.adv.zone.id : null;
    let caughtAt = null;
    let n = 0;
    let lastYield = perfNow();

    while (!adv.done && n < maxSteps) {
      adv.run(w.performance.now());
      n++;
      const at = Math.round(horizonMs * adv.progress);

      const cp = adv.sum.captures || [];
      if (cp.length > prevLen) {
        for (let q = prevLen; q < cp.length; q++) {
          const c = cp[q] || {};
          const nm = monName(w, c.id);
          const tg = tagOf(c, nm, isLg, w);
          const whereZh = formatWhereLabel(tr(w, String(c.where || "")));
          allCaps.push({
            at,
            id: c.id,
            name: nm,
            shiny: !!c.shiny,
            where: whereZh,
            tag: tg
          });
          if (tg === "legend" || tg === "raid") {
            legends.push({ at, id: c.id, shiny: !!c.shiny, name: nm, tag: tg });
          }
          if (c.shiny) {
            shinies.push({ at, id: c.id, name: nm, tag: tg });
          }
          if (interesting(c, isLg, w)) {
            events.push({ at, id: c.id, shiny: !!c.shiny, name: nm, tag: tg });
          }
        }
        prevLen = cp.length;
      }

      const gm = adv.sum.gems || [];
      if (gm.length > prevGemsLen) {
        for (let gq = prevGemsLen; gq < gm.length; gq++) {
          const g0 = gm[gq] || {};
          const megaMonId =
            (A.Mega && A.Mega.byKey && A.Mega.byKey[g0.key] && A.Mega.byKey[g0.key].mega) || g0.id;
          gems.push({
            at,
            key: String(g0.key || ""),
            name: itemName(w, g0.key, megaMonId),
            shiny: !!g0.shiny,
            id: g0.id
          });
        }
        prevGemsLen = gm.length;
      }

      const curFled = +(adv.sum.shinyFled || 0);
      if (curFled > prevFled) {
        if (firstFledAt == null) firstFledAt = at;
        prevFled = curFled;
      }
      const curFull = +(adv.sum.shinyFull || 0);
      if (curFull > prevFull) {
        if (firstFullAt == null) firstFullAt = at;
        prevFull = curFull;
      }

      if (raidCaughtAt == null && adv.sum.raid && adv.sum.raid.caught) {
        raidCaughtAt = at;
      }
      if (caughtAt == null) {
        if (adv.sum.legend && adv.sum.legend.caught) {
          caughtAt = at;
        } else if (zid != null) {
          const zn = S.adv && S.adv.zone;
          const mc = S.elite && S.elite[zid] && S.elite[zid].mc;
          if ((zn && zn.won) || (mc && mc.caught)) caughtAt = at;
        }
      }

      if (fastMode && (legends.length > 0 || raidCaughtAt != null || (adv.sum.legend && adv.sum.legend.caught))) {
        break;
      }

      if ((n & 63) === 0) {
        if (job.aborted) throw new Error("aborted");
        const nowPerf = perfNow();
        if (nowPerf - lastYield >= yieldSliceMs) {
          lastYield = nowPerf;
          emitProgress(Math.round(adv.progress * 100), adv.sum.steps || n);
          await yieldTick();
          if (job.aborted) throw new Error("aborted");
        }
      }
    }

    if (job.aborted) throw new Error("aborted");

    const elapsed = Math.round(horizonMs * adv.progress);

    let pension = null;
    try {
      if (typeof G.pensionTick === "function") {
        const C = A.CONFIG || {};
        const shinyLock = Array.isArray(C.PENSION && C.PENSION.SHINY_LOCK) ? C.PENSION.SHINY_LOCK : [490];
        const penEvs = G.pensionTick() || [];
        const candies = penEvs
          .filter((x) => x && x.type === "candy")
          .reduce((acc, x) => acc + (+x.n || 0), 0);
        const laidEggs = penEvs
          .filter((x) => x && x.type === "egg")
          .map((x) => x.egg)
          .filter(Boolean);
        const checkEggShiny = (item) => {
          if (!item || typeof item !== "object") return false;
          const locked = shinyLock.includes(+item.id);
          if (!locked && Number.isInteger(item.so)) return item.so === 1;
          if ("shiny" in item && item.shiny != null) return !!item.shiny;
          if (locked) return false;
          if (typeof G.eggRate === "function" && typeof G.fixedRoll === "function" && Number.isInteger(item.k)) {
            return G.fixedRoll("egg", item.k) < G.eggRate(item);
          }
          return false;
        };
        let totalEggs = 0;
        let twinEggs = 0;
        let shinyEggs = 0;
        const eggNames = [];
        for (let ei = 0; ei < laidEggs.length; ei++) {
          const eg = laidEggs[ei];
          totalEggs++;
          const egShiny = checkEggShiny(eg);
          if (egShiny) shinyEggs++;
          if (eg.id) eggNames.push(monName(w, eg.id) + (egShiny ? "闪" : ""));
          if (eg.two && typeof eg.two === "object") {
            totalEggs++;
            twinEggs++;
            const { two, so, sg, sig, bx, shiny, ...baseEg } = eg;
            const twEg = { ...baseEg, ...two };
            const twShiny = checkEggShiny(twEg);
            if (twShiny) shinyEggs++;
            const twId = twEg.id || eg.id;
            if (twId) eggNames.push(monName(w, twId) + (twShiny ? "闪" : "") + "(双)");
          }
        }
        const supBerries = {};
        const supFed = {};
        const supSweets = {};
        const supGeodes = {};
        let supMoney = 0;
        for (let pei = 0; pei < penEvs.length; pei++) {
          const ev0 = penEvs[pei];
          if (!ev0 || typeof ev0 !== "object") continue;
          if (ev0.type === "berry" && ev0.key) {
            supBerries[ev0.key] = (supBerries[ev0.key] || 0) + (+ev0.n || 1);
          } else if (ev0.type === "fed" && ev0.key) {
            supFed[ev0.key] = (supFed[ev0.key] || 0) + (+ev0.n || 1);
          } else if (ev0.type === "money" && +ev0.n > 0) {
            supMoney += +ev0.n;
          } else if (ev0.type === "sweet" && ev0.key) {
            supSweets[ev0.key] = (supSweets[ev0.key] || 0) + (+ev0.n || 1);
          } else if (ev0.type === "geode" && Number.isInteger(ev0.t)) {
            supGeodes[ev0.t] = (supGeodes[ev0.t] || 0) + (+ev0.n || 1);
          }
        }
        const supports = [];
        const geodeTierNames = ["普通晶洞", "罕见晶洞", "稀有晶洞", "传说晶洞", "至尊晶洞"];
        for (const [bk, bn] of Object.entries(supBerries)) {
          supports.push("采果 " + itemName(w, bk) + "×" + bn);
        }
        for (const [fk, fn] of Object.entries(supFed)) {
          supports.push("自动喂 " + itemName(w, fk) + "×" + fn);
        }
        for (const [sk, sn] of Object.entries(supSweets)) {
          supports.push(itemName(w, sk) + "×" + sn);
        }
        for (const [gt, gn] of Object.entries(supGeodes)) {
          supports.push((geodeTierNames[+gt] || ("T" + gt + "晶洞")) + "×" + gn);
        }
        if (supMoney > 0) {
          supports.push("+" + Math.round(supMoney).toLocaleString("en-US") + "₽");
        }
        if (candies > 0 || totalEggs > 0 || supports.length > 0) {
          pension = { candies, eggs: totalEggs, twinEggs, shinyEggs, eggNames, supports };
        }
      }
    } catch (_) {
      pension = null;
    }

    let raid = null;
    if (adv.sum.raid) {
      raid = {
        id: adv.sum.raid.id,
        name: monName(w, adv.sum.raid.id),
        caught: !!adv.sum.raid.caught,
        at: raidCaughtAt != null ? raidCaughtAt : elapsed
      };
    }

    let legendZone = null;
    if (adv.sum.legend) {
      legendZone = {
        id: adv.sum.legend.id,
        zone: adv.sum.legend.zone,
        name: monName(w, adv.sum.legend.id),
        caught: !!adv.sum.legend.caught,
        mch: !!adv.sum.legend.mch,
        over: !!adv.sum.legend.over,
        at: caughtAt != null ? caughtAt : elapsed
      };
    }

    let tower = null;
    if (adv.sum.tower) {
      const twGot = [];
      for (const [k, v] of Object.entries(adv.sum.tower.got || {})) {
        if (typeof v === "number" && v > 0) {
          twGot.push({ key: k, name: itemName(w, k), n: v });
        }
      }
      tower = {
        kind: adv.sum.tower.kind || "tower",
        floors: adv.sum.tower.floors || 0,
        floor: adv.sum.tower.floor || 0,
        ended: !!adv.sum.tower.ended,
        week: !!adv.sum.tower.week,
        got: twGot
      };
    }

    const hitFastStop = !!(
      fastMode &&
      (legends.length > 0 || raidCaughtAt != null || (adv.sum.legend && adv.sum.legend.caught)) &&
      !adv.done
    );

    return {
      elapsed,
      done: !!adv.done,
      steps: adv.sum.steps || 0,
      battles: adv.sum.battles || 0,
      captures: (adv.sum.captures || []).length,
      early: hitFastStop,
      eliteFreeze,
      eliteFreezeKind,
      events,
      shinies,
      legends,
      allCaps,
      gems,
      shinyFled: +(adv.sum.shinyFled || 0),
      shinyFull: +(adv.sum.shinyFull || 0),
      firstFledAt,
      firstFullAt,
      raid,
      legendZone,
      door: adv.sum.door || null,
      tower,
      pension,
      zones,
      caughtAt,
      wallMs: Math.round(perfNow() - t0)
    };
  }

  function postToHost(target, msg) {
    try {
      const dest = target || (root.parent && root.parent !== root ? root.parent : null);
      if (dest && typeof dest.postMessage === "function") {
        dest.postMessage(msg, "*");
      }
    } catch (_) {
      // Ignore postMessage failure if parent closed
    }
  }

  function handleMessage(event) {
    if (!event || root.parent === root || !root.parent || event.source !== root.parent) return;
    const data = event && event.data;
    if (!data || typeof data !== "object" || typeof data.type !== "string") return;
    const replyTarget = root.parent;

    if (data.type === "OFFPRED_SANDBOX_PING") {
      postToHost(replyTarget, { type: "OFFPRED_SANDBOX_READY" });
      return;
    }

    if (data.type === "OFFPRED_SANDBOX_CANCEL") {
      if (activeJob && (!data.reqId || activeJob.reqId === data.reqId)) {
        activeJob.aborted = true;
        activeJob = null;
      }
      return;
    }

    if (data.type === "OFFPRED_SANDBOX_RUN") {
      const reqId = data.reqId;
      runOfflineSimulation(data, (msg) => postToHost(replyTarget, msg))
        .then((result) => {
          postToHost(replyTarget, {
            type: "OFFPRED_SANDBOX_RESULT",
            reqId,
            ok: true,
            result
          });
        })
        .catch((err) => {
          const msg = String((err && err.message) || err || "离线预测运行异常");
          if (msg === "aborted") return;
          postToHost(replyTarget, {
            type: "OFFPRED_SANDBOX_RESULT",
            reqId,
            ok: false,
            error: msg
          });
        });
    }
  }

  if (typeof root.addEventListener === "function") {
    root.addEventListener("message", handleMessage);
  }

  // Signal readiness immediately on boot
  postToHost(root.parent, { type: "OFFPRED_SANDBOX_READY" });

  // Export for Node/VM verification tests
  root.PcgOfflineSandbox = Object.freeze({
    runOfflineSimulation,
    makeSyntheticEnv,
    instrumentAppCode,
    monName,
    itemName,
    tagOf,
    interesting
  });
})(typeof window !== "undefined" ? window : globalThis);
