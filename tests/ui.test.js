const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const CSS = fs.readFileSync(path.join(ROOT, "styles.css"), "utf8");
const APP_SRC = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");

function createMiniDom(htmlSource) {
  const byId = new Map();
  const allElements = [];

  class FakeClassList {
    constructor(el) {
      this._el = el;
      this._set = new Set();
    }
    add(...cls) { cls.forEach((c) => { if (c) this._set.add(c); }); }
    remove(...cls) { cls.forEach((c) => this._set.delete(c)); }
    toggle(c, force) {
      if (force === undefined) {
        if (this._set.has(c)) { this._set.delete(c); return false; }
        this._set.add(c); return true;
      }
      if (force) this._set.add(c); else this._set.delete(c);
      return Boolean(force);
    }
    contains(c) { return this._set.has(c); }
    toString() { return [...this._set].join(" "); }
  }

  class FakeElement {
    constructor(tag = "div", id = "", attrs = {}, register = true) {
      this.tagName = tag.toUpperCase();
      this.id = id;
      this.attrs = { ...attrs };
      this.dataset = {};
      for (const [k, v] of Object.entries(attrs)) {
        if (k.startsWith("data-")) {
          const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
          this.dataset[camel] = v;
        }
      }
      this.classList = new FakeClassList(this);
      if (attrs.class) this.classList.add(...attrs.class.split(/\s+/).filter(Boolean));
      this.hidden = "hidden" in attrs;
      this.disabled = "disabled" in attrs;
      this.checked = "checked" in attrs;
      this.open = "open" in attrs;
      this.value = attrs.value || "";
      this.type = attrs.type || "";
      this.href = attrs.href || "";
      this.src = attrs.src || "";
      this.style = {};
      this.textContent = "";
      this._innerHTML = "";
      this._parsed = [];
      this.listeners = new Map();
      this.options = [];
      this.selectedIndex = 0;
      this.children = [];
      this.contentWindow = { postMessage() {} };
      if (id && (register || !byId.has(id))) byId.set(id, this);
      if (register) allElements.push(this);
    }
    set innerHTML(val) {
      this._innerHTML = String(val ?? "");
      this._parsed = [];
      const tagRe = /<([a-z][a-z0-9-]*)\b([^>]*)>/gi;
      let tm;
      while ((tm = tagRe.exec(this._innerHTML)) !== null) {
        const tag = tm[1].toLowerCase();
        const attrs = {};
        const attrRe = /([a-zA-Z0-9_-]+)(?:\s*=\s*"([^"]*)")?/g;
        let am;
        while ((am = attrRe.exec(tm[2])) !== null) {
          attrs[am[1]] = am[2] === undefined ? "" : am[2];
        }
        const child = new FakeElement(tag, attrs.id || "", attrs, false);
        this._parsed.push(child);
      }
      if (this.tagName === "SELECT") {
        this.options = this._parsed.filter((c) => c.tagName === "OPTION");
        if (this.options.length && !this.options.some((o) => o.value === this.value)) {
          const selOpt = this.options.find((o) => "selected" in o.attrs);
          this.value = selOpt ? selOpt.value : this.options[0].value;
        }
      }
      // Propagate selected option value into parsed <select> children
      for (let i = 0; i < this._parsed.length; i++) {
        if (this._parsed[i].tagName === "SELECT") {
          const selEl = this._parsed[i];
          const opts = [];
          for (let j = i + 1; j < this._parsed.length; j++) {
            if (this._parsed[j].tagName === "OPTION") opts.push(this._parsed[j]);
            else if (this._parsed[j].tagName === "SELECT") break;
          }
          selEl.options = opts;
          const chosen = opts.find((o) => "selected" in o.attrs) || opts[0];
          if (chosen) selEl.value = chosen.value;
        }
      }
    }
    get innerHTML() {
      return this._innerHTML;
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    removeEventListener(type, fn) {
      const list = this.listeners.get(type);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    }
    dispatchEvent(evt) {
      const e = evt || {};
      if (!e.target) e.target = this;
      if (!e.preventDefault) e.preventDefault = () => {};
      const list = this.listeners.get(e.type) || [];
      for (const fn of list) fn(e);
      return true;
    }
    setAttribute(k, v) {
      this.attrs[k] = String(v);
      if (k.startsWith("data-")) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        this.dataset[camel] = String(v);
      }
      if (k === "hidden") this.hidden = true;
    }
    getAttribute(k) { return this.attrs[k] ?? null; }
    removeAttribute(k) { delete this.attrs[k]; if (k === "hidden") this.hidden = false; }
    closest(sel) {
      if (sel.startsWith("[") && sel.endsWith("]")) {
        const attr = sel.slice(1, -1);
        if (attr in this.attrs) return this;
      }
      if (sel.startsWith(".") && this.classList.contains(sel.slice(1))) return this;
      return null;
    }
    querySelectorAll(sel) {
      const parsed = this._parsed || [];
      if (sel.startsWith("[") && sel.endsWith("]")) {
        const attr = sel.slice(1, -1);
        const inParsed = parsed.filter((el) => attr in el.attrs);
        if (inParsed.length) return inParsed;
        const camel = attr.startsWith("data-") ? attr.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase()) : null;
        return allElements.filter((el) => attr in el.attrs || (camel && camel in el.dataset));
      }
      if (sel.startsWith(".")) {
        const cls = sel.slice(1);
        const inParsed = parsed.filter((el) => el.classList.contains(cls));
        return inParsed.length ? inParsed : allElements.filter((el) => el.classList.contains(cls));
      }
      if (sel.startsWith("#")) {
        const el = byId.get(sel.slice(1));
        return el ? [el] : [];
      }
      if (/^[a-z][a-z0-9-]*$/i.test(sel)) {
        const upper = sel.toUpperCase();
        if (upper === "OPTION" && this.options.length) return this.options;
        const inParsed = parsed.filter((el) => el.tagName === upper);
        return inParsed.length ? inParsed : [];
      }
      return [];
    }
    querySelector(sel) {
      const list = this.querySelectorAll(sel);
      return list[0] || null;
    }
    focus() {}
    click() { this.dispatchEvent({ type: "click", target: this }); }
    checkValidity() { return true; }
    add(opt) {
      this.options.push(opt);
      if (!this.value && opt && opt.value !== undefined) this.value = String(opt.value);
    }
    getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 30 }; }
    scrollIntoView() {}
  }

  // Parse all static tags with id / class / data-* from index.html
  const tagRe = /<([a-z][a-z0-9-]*)\b([^>]*)>/gi;
  let m;
  while ((m = tagRe.exec(htmlSource)) !== null) {
    const tag = m[1].toLowerCase();
    if (["meta", "link", "script", "head", "html", "title", "br", "hr", "img", "span", "strong", "code", "li", "ul", "ol", "tr", "th", "td", "thead", "tbody", "p", "h1", "h2", "h3", "h4"].includes(tag) && !/\bid=|\bdata-/.test(m[2])) {
      continue;
    }
    const attrs = {};
    const attrRe = /([a-zA-Z0-9_-]+)(?:\s*=\s*"([^"]*)")?/g;
    let am;
    while ((am = attrRe.exec(m[2])) !== null) {
      attrs[am[1]] = am[2] === undefined ? "" : am[2];
    }
    if (attrs.id || Object.keys(attrs).some((k) => k.startsWith("data-")) || (attrs.class && /\b(ws-tab|workspace-view|guide-sub|gems-sub|shiny-sub|predict-sub)\b/.test(attrs.class))) {
      new FakeElement(tag, attrs.id || "", attrs);
    }
  }

  // Hydrate static child controls inside #forecast (used by guide-models.js)
  const forecastEl = byId.get("forecast");
  if (forecastEl) {
    const fMatch = htmlSource.match(/<[^>]+id="forecast"[^>]*>([\s\S]*?)<\/section>/i) || htmlSource.match(/<div[^>]+id="forecast"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
    if (fMatch) {
      forecastEl.innerHTML = fMatch[1];
    } else {
      forecastEl.innerHTML = '<select><option value="raid" selected>raid</option></select><label></label><input value="100" /><output></output><p></p>';
    }
  }

  const docListeners = new Map();
  const body = new FakeElement("body");
  const document = {
    body,
    activeElement: body,
    visibilityState: "visible",
    getElementById(id) {
      return byId.get(id) || null;
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    },
    querySelectorAll(sel) {
      if (sel === ".ws-tab") return allElements.filter((e) => e.classList.contains("ws-tab"));
      if (sel === ".workspace-view") return allElements.filter((e) => e.classList.contains("workspace-view"));
      if (sel === "[data-guide-sub]") return allElements.filter((e) => "guideSub" in e.dataset);
      if (sel === ".guide-sub-view") return allElements.filter((e) => e.classList.contains("guide-sub-view"));
      if (sel === "[data-gems-sub]") return allElements.filter((e) => "gemsSub" in e.dataset);
      if (sel === "[data-gems-panel]") return allElements.filter((e) => "gemsPanel" in e.dataset);
      if (sel === "[data-shiny-sub]") return allElements.filter((e) => "shinySub" in e.dataset);
      if (sel === "[data-predict-sub]") return allElements.filter((e) => "predictSub" in e.dataset);
      if (sel === "iframe[data-viewer-frame]" || sel === ".viewer-frame") return allElements.filter((e) => e.tagName === "IFRAME");
      return [];
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      for (const fn of docListeners.get(evt.type) || []) fn(evt);
    },
    createElement(tag) {
      return new FakeElement(tag);
    }
  };

  return { document, byId, FakeElement };
}

function bootAppSandbox(initialHash = "") {
  const { document, byId, FakeElement } = createMiniDom(HTML);
  const storage = new Map();
  const winListeners = new Map();
  const windowObj = {
    document,
    location: { href: `http://127.0.0.1:8090/${initialHash}`, hash: initialHash, origin: "http://127.0.0.1:8090" },
    history: { replaceState(_s, _t, url) { if (typeof url === "string" && url.startsWith("#")) windowObj.location.hash = url; } },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    },
    navigator: { clipboard: { writeText: async () => {}, readText: async () => "" } },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      for (const fn of winListeners.get(evt.type) || []) fn(evt);
    },
    postMessage() {},
    scrollTo() {},
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    Option: function Option(text = "", value = "") {
      return { textContent: String(text), value: String(value) };
    },
    Intl,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    Error,
    Promise,
    console
  };
  windowObj.window = windowObj;
  windowObj.self = windowObj;
  windowObj.globalThis = windowObj;

  const ctx = vm.createContext(windowObj);
  const scripts = [
    "data.js",
    "dex-data.js",
    "secrets-data.js",
    "edison-data.js",
    "edison-extra-data.js",
    "kalos-data.js",
    "model-data.js",
    "plugin-extra-data.js",
    "sim-engine.js",
    "guide-models.js",
    "raid-model.js",
    "app.js"
  ];
  for (const file of scripts) {
    const code = fs.readFileSync(path.join(ROOT, file), "utf8");
    vm.runInContext(code, ctx, { filename: file });
  }
  return { window: windowObj, document, byId, storage, FakeElement };
}

test("index.html uses v0.6.292 / 34d9d7d808 / v1.2 and unified ?v=20261222c cache-busting", () => {
  assert.doesNotMatch(HTML, /v0\.6\.28/);
  assert.doesNotMatch(HTML, /e3c578d23d/);
  assert.match(HTML, /v0\.6\.292/);
  assert.match(HTML, /34d9d7d808/);
  assert.match(HTML, /12 月 21 日/);
  assert.match(HTML, /油猴.*v1\.2/);
  assert.match(HTML, /href="styles\.css\?v=20261222c"/);

  const scriptSrcs = [...HTML.matchAll(/<script\s+src="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(scriptSrcs.length, 13);
  for (const src of scriptSrcs) {
    assert.ok(src.endsWith("?v=20261222c"), `Expected ?v=20261222c on ${src}`);
  }
});

test("styles.css defines missing UI utility classes & fixes desktop clipping breakpoints", () => {
  assert.match(CSS, /\.tag\.owned\b/);
  assert.match(CSS, /\.tag\.missing\b/);
  assert.match(CSS, /\.btn-ghost\b/);
  assert.match(CSS, /\.btn:disabled\b/);
  assert.match(CSS, /\.gr-alts\s*\{[^}]*minmax\(148px\s*,\s*1fr\)/);
  assert.match(CSS, /@media\s*\(max-width:\s*1460px\)\s*\{[\s\S]*?\.gr-row\s*\{/);
  assert.match(CSS, /\.sidebar-head\s+\.brand\s*\{[^}]*flex:\s*1;/);
});

test("app.js has zero undefined CSS variables and zero dead removed-calculator DOM queries", () => {
  const definedVars = new Set([...CSS.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)].map((m) => m[1]));
  const usedVars = [...APP_SRC.matchAll(/var\((--[a-zA-Z0-9_-]+)/g)].map((m) => m[1]);
  const undefinedVars = [...new Set(usedVars.filter((v) => !definedVars.has(v)))];
  assert.deepEqual(undefinedVars, []);

  for (const deadId of ["def-type-1", "dc-output", "stats-table-body", "type-tiers-grid"]) {
    assert.ok(!APP_SRC.includes(`"${deadId}"`), `Dead DOM ID ${deadId} should be removed from app.js`);
  }
  assert.ok(!APP_SRC.includes("CANDY_FAMILY_GROUPS"));
  assert.ok(!APP_SRC.includes("excludeBossBaseId"));
});

test("v0.6.292 isLegalTeamMember enforces exact game rules (no false candyFamily or boss-species bans)", () => {
  const { window } = bootAppSandbox();
  const { isLegalTeamMember } = window.__POKECATCH_UI_API;

  // Gardevoir (#282) + Gallade (#475) allowed (no fake candyFamily ban)
  assert.equal(isLegalTeamMember([{ id: 282, uid: "a" }], { id: 475, uid: "b" }, { isElite: true }), true);
  // Mega (#71502) + its own base (#150) allowed
  assert.equal(isLegalTeamMember([{ id: 71502, uid: "a" }], { id: 150, uid: "b" }, { isElite: true }), true);
  // Two Megas blocked in normal/elite, allowed in underground (allowMultiMega)
  assert.equal(isLegalTeamMember([{ id: 71502, uid: "a" }], { id: 73841, uid: "b" }, { isElite: false }), false);
  assert.equal(isLegalTeamMember([{ id: 71502, uid: "a" }], { id: 73841, uid: "b" }, { allowMultiMega: true }), true);
  // TEAM_APART pairs blocked
  assert.equal(isLegalTeamMember([{ id: 64601, uid: "a" }], { id: 644, uid: "b" }, { isElite: false }), false);
  assert.equal(isLegalTeamMember([{ id: 64602, uid: "a" }], { id: 643, uid: "b" }, { isElite: false }), false);
  // FORMS.single (e.g. Rotom 479 / 47901) blocked across forms
  assert.equal(isLegalTeamMember([{ id: 479, uid: "a" }], { id: 47901, uid: "b" }, { isElite: false }), false);
  // Non-single normal + shiny allowed in non-Elite, blocked in Elite
  assert.equal(isLegalTeamMember([{ id: 445, shiny: false, uid: "a" }], { id: 445, shiny: true, uid: "b" }, { isElite: false }), true);
  assert.equal(isLegalTeamMember([{ id: 445, shiny: false, uid: "a" }], { id: 445, shiny: true, uid: "b" }, { isElite: true }), false);
  // Two non-shiny copies of same species blocked in both
  assert.equal(isLegalTeamMember([{ id: 445, shiny: false, uid: "a" }], { id: 445, shiny: false, uid: "b" }, { isElite: false }), false);
});

test("save import supports fmt:2, object-wrapped localStorage, Ctrl+V paste, and blocks XSS payloads", () => {
  const { window, document, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;

  // 1) Object-wrapped localStorage + malicious XSS fields
  const maliciousSave = {
    localStorage: {
      "gachamon-save-v1": {
        trainer: { name: "<img src=x onerror=alert(1)>", tag: "1337" },
        money: "999999",
        stats: { playMs: 7200000 },
        mons: [
          { id: 150, uid: "u1", level: 100, rank: 2, shiny: false, reg: "kanto" },
          { id: 445, uid: "u2", level: 100, rank: 0, shiny: true, reg: "sinnoh" }
        ],
        team: ["u1"],
        adv: { badges: ["Maître", "Maître Kalos"], zone: { foe: "<img src=x onerror=alert(2)>" } },
        tower: { top: "<svg onload=alert(3)>", bp: "50" },
        under: {
          best: "<script>alert(4)</script>",
          plates: { fire: 1, dragon: 1 },
          slots: [{ theme: "ancient", from: "<img src=x>", end: Date.now() + 60000, mons: [{ id: 150, level: 100, rank: 0 }] }]
        }
      }
    }
  };

  api.applySaveText(JSON.stringify(maliciousSave), { source: "file" }, true, false, true);
  const summaryHtml = byId.get("save-summary").innerHTML;
  const gemInvHtml = byId.get("save-gem-inventory").innerHTML;
  assert.ok(!summaryHtml.includes("<img"), "Summary must not contain raw <img> XSS");
  assert.ok(!summaryHtml.includes("<svg"), "Summary must not contain raw <svg> XSS");
  assert.ok(!summaryHtml.includes("<script"), "Summary must not contain raw <script> XSS");
  assert.ok(summaryHtml.includes("&lt;img src=x onerror=alert(1)&gt;"));
  assert.ok(gemInvHtml.includes("火") && gemInvHtml.includes("龙"), "Plates should render in Chinese");
  assert.equal(api.getState().importedSave.currentFoeId, null);
  assert.equal(api.getState().importedSave.towerBest, 0);
  assert.equal(api.getState().importedSave.underBest, 0);
  assert.equal(api.getState().importedSave.kalosDone, true);

  // 2) fmt:2 compressed save via Ctrl+V paste handler
  const fmt2Save = {
    fmt: 2,
    trainer: { name: "Fmt2Tester", tag: "9999" },
    money: 12345,
    mz: {
      m: [["p1", 25, 80, 0, 0, 0, 0, null]],
      r: ["kanto"],
      w: ["Route 1"]
    },
    team: ["p1"],
    adv: { badges: ["Maître"] }
  };
  document.dispatchEvent({
    type: "paste",
    clipboardData: { getData: () => JSON.stringify(fmt2Save) }
  });
  assert.equal(api.getState().importedSave.trainerName, "Fmt2Tester#9999");
  assert.equal(api.getState().importedSave.mons.length, 1);
  assert.equal(api.getState().importedSave.mons[0].id, 25);
});

test("hash routes activate sub-modes, canonical caves dedup, Mega Boss clamps tier>=1, and Bloc taste syncs", () => {
  const { window, byId } = bootAppSandbox("#cave");
  const api = window.__POKECATCH_UI_API;

  assert.equal(api.getState().activeOptMode, "cave");

  // Deduplicated underground themes in search (even if legacy dark/galleries keys exist)
  window.POKECATCH_EDISON_DATA.underground.dark = { key: "dark", zh: "幽暗洞窟（旧别名）", typesZh: ["幽灵"] };
  window.POKECATCH_EDISON_DATA.underground.galleries = { key: "galleries", zh: "普通坑道（旧别名）", typesZh: ["一般"] };
  const darkHits = api.buildSearchMatches("幽暗");
  assert.equal(darkHits.filter((r) => r.badge === "地下洞窟").length, 1);
  const tunnelHits = api.buildSearchMatches("坑道");
  assert.equal(tunnelHits.filter((r) => r.badge === "地下洞窟").length, 1);

  // #world-boss, #bloc-boss, #elite, #legendary, #mega
  window.location.hash = "#world-boss";
  api.applyHashRoute();
  assert.equal(api.getState().activeOptMode, "world");

  window.location.hash = "#elite";
  api.applyHashRoute();
  assert.equal(api.getState().activeOptMode, "league");

  // Night league table switches to nightTeam when present (Unova N: Reshiram -> Zekrom)
  byId.get("opt-target").value = "unova";
  const nightEl = byId.get("opt-night");
  nightEl.checked = false;
  api.renderOptimizer();
  const dayTable = byId.get("opt-table-body").innerHTML;
  nightEl.checked = true;
  api.renderOptimizer();
  const nightTable = byId.get("opt-table-body").innerHTML;
  assert.notEqual(dayTable, nightTable, "League night mode should render nightTeam roster when available");
  assert.match(dayTable, /莱希拉姆/);
  assert.match(nightTable, /捷克罗姆/);
  nightEl.checked = false;

  // Mega Raid Boss clamps tier 0 -> 1 and disables Normal button
  window.location.hash = "#legendary";
  api.applyHashRoute();
  assert.equal(api.getState().activeOptMode, "boss");
  const targetEl = byId.get("opt-target");
  const tierEl = byId.get("opt-boss-tier");
  targetEl.value = "71502";
  tierEl.value = "0";
  api.renderOptimizer();
  assert.equal(tierEl.value, "1", "Mega Raid Boss must clamp tier 0 to 1");
  assert.match(byId.get("opt-tested-tiers").innerHTML, /无普通模式/);

  // Broadcast bloc taste change syncs into Bloc Boss optimizer
  window.location.hash = "#bloc-boss";
  api.applyHashRoute();
  assert.equal(api.getState().activeOptMode, "bloc");
  const fakeSel = { value: "spa", closest: (s) => (s === "[data-today-bloc-taste]" ? fakeSel : null) };
  byId.get("daily-broadcast").dispatchEvent({ type: "change", target: fakeSel });
  assert.match(byId.get("opt-summary").innerHTML, /涩·特攻/);

  // #mega switches to guides -> systems -> mega sub-tab
  window.location.hash = "#mega";
  api.applyHashRoute();
  assert.equal(api.getState().activeSysId, "mega");
});

test("all 6 optimizer modes use full-dex Lv.100 R5 Shiny (incl. Shiny Legendaries & Megas) in live mode with caching", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  const SIM = window.POKECATCH_SIM_ENGINE;

  // Unified full-dex R5 Shiny roster
  const liveRoster = api.getCandidateRoster("live");
  const allLiveRoster = api.getFullLiveRoster({ viableOnly: false });
  assert.ok(liveRoster.length >= 450, `Expected full viable combat dex, got ${liveRoster.length}`);
  assert.ok(allLiveRoster.length >= 800, `Expected full combat dex, got ${allLiveRoster.length}`);
  const megaMewtwoY = liveRoster.find((m) => m.id === 71502);
  const primalGroudon = liveRoster.find((m) => m.id === 73831);
  const fairyArceus = liveRoster.find((m) => m.id === 49317);
  const hoopaUnbound = liveRoster.find((m) => m.id === 72001);
  const pikaIllust = allLiveRoster.find((m) => m.id === 90225);
  assert.ok(megaMewtwoY && megaMewtwoY.rank === 5 && megaMewtwoY.shiny === true && megaMewtwoY.shinyBonus === 0.2 && megaMewtwoY.tier === "传说");
  assert.ok(primalGroudon && primalGroudon.rank === 5 && primalGroudon.shiny === true && primalGroudon.shinyBonus === 0.2);
  assert.ok(fairyArceus && fairyArceus.rank === 5 && fairyArceus.shiny === true);
  assert.ok(hoopaUnbound && hoopaUnbound.rank === 5 && hoopaUnbound.shiny === true);
  if (pikaIllust) {
    assert.equal(pikaIllust.shiny, false);
    assert.equal(pikaIllust.shinyBonus, 0);
  }

  const assertNoLegacyCopy = (label) => {
    const combined =
      byId.get("opt-summary").innerHTML +
      byId.get("opt-best-team").innerHTML +
      byId.get("opt-table-body").innerHTML +
      byId.get("opt-bottom-notes").innerHTML;
    assert.doesNotMatch(combined, /非传说按异色|非传说异色|可异色成员 \+10%/, `Legacy non-legendary shiny copy leaked in ${label}`);
  };

  // 1) Boss live mode
  api.switchWorkspace("optimizer", "boss", false);
  byId.get("opt-pool").value = "live";
  byId.get("opt-target").value = "150";
  byId.get("opt-boss-tier").value = "0";
  api.renderOptimizer();
  assert.match(byId.get("opt-best-team").innerHTML, /Lv\.100 R5 ★/);
  assert.match(byId.get("opt-best-team").innerHTML, /is-shiny/);
  assertNoLegacyCopy("boss");

  // 2) Cave live mode (ancient includes 妖精 subtitle + live cache)
  api.switchWorkspace("optimizer", "cave", false);
  byId.get("opt-target").value = "ancient";
  api.renderOptimizer();
  assert.match(byId.get("opt-summary").innerHTML, /妖精/);
  assert.match(byId.get("opt-best-team").innerHTML, /Lv\.100 R5 ★/);
  assert.ok(window._caveLiveCache && window._caveLiveCache.size >= 1, "Cave live mode should cache results");
  assertNoLegacyCopy("cave");

  // 3) Candy live mode
  api.switchWorkspace("optimizer", "candy", false);
  byId.get("opt-target").value = "electric";
  api.renderOptimizer();
  assert.match(byId.get("opt-best-team").innerHTML, /Lv\.100 R5 ★/);
  assert.ok(window._candyLiveCache && window._candyLiveCache.size >= 1, "Candy live mode should cache results");
  assertNoLegacyCopy("candy");

  // 4) World Shield (defaults to shield_r5, includes Shiny Legendaries & Megas, fixed +10%) & Capture Speed (R5 +20%)
  api.switchWorkspace("optimizer", "world", false);
  assert.equal(byId.get("opt-target").value, "shield_r5", "World Boss should default to shield_r5");
  assert.match(byId.get("opt-summary").innerHTML, /破盾固定 \+10%/);
  assert.match(byId.get("opt-best-team").innerHTML, /Lv\.100 R5 ★/);
  assert.match(byId.get("opt-best-team").innerHTML, /超梦Y|代欧奇希斯|酋雷姆|胡帕/);
  assertNoLegacyCopy("world-shield");

  byId.get("opt-target").value = "capture_speed";
  api.renderOptimizer();
  assert.match(byId.get("opt-summary").innerHTML, /Lv\.100 R5 全异色/);
  assert.match(byId.get("opt-best-team").innerHTML, /Lv\.100 R5 ★/);
  assertNoLegacyCopy("world-capture");

  // 5) Bloc live mode (defaults to r5, dynamic selectBlocTeam with Shiny Mega Legendaries)
  api.switchWorkspace("optimizer", "bloc", false);
  assert.match(byId.get("opt-summary").innerHTML, /R5 · 全异色/);
  assert.match(byId.get("opt-best-team").innerHTML, /Lv\.100 R5 ★/);
  assert.ok(window._blocLiveCache && window._blocLiveCache.size >= 1, "Bloc live mode should cache results");
  assertNoLegacyCopy("bloc");

  // 6) League live mode (defaults to r5)
  api.switchWorkspace("optimizer", "league", false);
  assert.match(byId.get("opt-summary").innerHTML, /全图鉴满配 闪·R5/);
  assert.match(byId.get("opt-best-team").innerHTML, /Lv\.100 R5 ★/);
  assertNoLegacyCopy("league");
  assert.equal(SIM.canBeShiny(90225), false);
});

test("save mode preserves Shiny Legendaries & Shiny Mega Legendaries in cave 72-mon shortlist and applies +20% vs +10% shield", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  const raid = window.POKECATCH_RAID_MODEL;

  // Build full Kanto (#1-151) & Hoenn (#252-386) shiny dex so Kanto/Hoenn shinyBonus === 0.20
  const dex = {};
  for (let id = 1; id <= 151; id++) dex[id] = { caught: 1, shiny: 1 };
  for (let id = 252; id <= 386; id++) dex[id] = { caught: 1, shiny: 1 };

  // Include 80 lower-rank soloMap mons + Shiny Legendaries / Shiny Mega Legendaries (absent from soloMap!) + 90225
  const edUg = window.POKECATCH_EDISON_DATA.underground.ancient;
  const soloIds = [...(edUg.nonLegPool || []), ...(edUg.legPool || [])].map((m) => m.id).filter((id) => id !== 150 && id !== 383);
  const mons = [
    { id: 71502, uid: "s_mmy", level: 100, rank: 5, shiny: true, reg: "kanto" },
    { id: 73831, uid: "s_pgd", level: 100, rank: 5, shiny: true, reg: "hoenn" },
    { id: 150, uid: "s_m2", level: 100, rank: 5, shiny: true, reg: "kanto" },
    { id: 90225, uid: "s_ill", level: 100, rank: 5, shiny: true, reg: "kanto" }
  ];
  for (let i = 0; i < 80; i++) {
    const fid = soloIds[i % soloIds.length] || 130;
    mons.push({ id: fid, uid: `filler_${i}`, level: 70, rank: 0, shiny: false, reg: "kanto" });
  }

  const save = {
    trainer: { name: "ShinyLegTester", tag: "2026" },
    money: 500000,
    stats: { playMs: 3600000 },
    dex,
    mons,
    team: ["s_mmy", "s_pgd", "s_m2"],
    adv: { badges: ["Maître", "Maître Johto", "Maître Hoenn", "Maître Sinnoh", "Maître Unys", "Maître Kalos"] },
    under: { best: 200 }
  };

  api.applySaveText(JSON.stringify(save), { source: "file" }, true, false, true);
  const sig1 = api.computeSaveSig();

  // Check shinyBonus (+20%) on Shiny Legendaries & noShiny guard on 90225
  const saveCands = api.getCandidateRoster("save");
  const mmy = saveCands.find((m) => m.id === 71502);
  const pgd = saveCands.find((m) => m.id === 73831);
  const m2 = saveCands.find((m) => m.id === 150);
  const ill = saveCands.find((m) => m.id === 90225);
  assert.equal(mmy.shiny, true);
  assert.equal(mmy.shinyBonus, 0.2);
  assert.equal(pgd.shiny, true);
  assert.equal(pgd.shinyBonus, 0.2);
  assert.equal(m2.shiny, true);
  assert.equal(m2.shinyBonus, 0.2);
  assert.equal(ill.shiny, false);
  assert.equal(ill.shinyBonus, 0);

  // Cave save mode: 71502★ & 73831★ MUST NOT be evicted by the 80 soloMap fillers
  api.switchWorkspace("optimizer", "cave", false);
  byId.get("opt-pool").value = "save";
  byId.get("opt-target").value = "ancient";
  api.renderOptimizer();
  const caveSquadHtml = byId.get("opt-best-team").innerHTML;
  assert.ok(
    caveSquadHtml.includes('data-qdex-id="71502"') || caveSquadHtml.includes('data-qdex-id="73831"') || caveSquadHtml.includes('data-qdex-id="150"'),
    "Shiny Legendaries / Shiny Mega Legendaries must be selected in Cave Squad 1 and never evicted by soloMap"
  );

  // World Shield save mode: Shiny Mega Mewtwo Y uses fixed +10% (ignoring +20% regional shinyDex)
  api.switchWorkspace("optimizer", "world", false);
  byId.get("opt-pool").value = "save";
  byId.get("opt-target").value = "shield_r5";
  api.renderOptimizer();
  const expectedMmyShield = raid.shieldPower({ id: 71502, level: 100, rank: 5, shiny: true });
  const mmyNormalShield = raid.shieldPower({ id: 71502, level: 100, rank: 5, shiny: false });
  assert.ok(expectedMmyShield > mmyNormalShield);
  assert.match(byId.get("opt-table-body").innerHTML, new RegExp(String(expectedMmyShield)));

  // Cache invalidation: ranking up or catching more shinies changes computeSaveSig()
  save.mons[4].rank = 3;
  api.applySaveText(JSON.stringify(save), { source: "file" }, false, false, true);
  const sig2 = api.computeSaveSig();
  assert.notEqual(sig1, sig2, "computeSaveSig must invalidate when mon rank changes");
});

test("boss tier ladder always displays monotonic enemy rank 敌 R0..R5 and v0.6.292 tier rules", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  api.switchWorkspace("optimizer", "boss", false);
  // Kyogre (#382) has historical Edison minTier = "R5" on Elite IV; ladder must show 敌 R4 and real v0.6.292 tier info
  byId.get("opt-target").value = "382";
  byId.get("opt-boss-tier").value = "4";
  api.renderOptimizer();
  const ladderHtml = byId.get("opt-tested-tiers").innerHTML;
  for (let idx = 0; idx <= 5; idx++) {
    assert.ok(
      ladderHtml.includes(`data-tier-step="${idx}"`),
      `tier ladder should include step ${idx}`
    );
    assert.ok(
      ladderHtml.includes(`<span class="tier-step-rank">敌 R${idx}</span>`),
      `tier ladder step ${idx} must display enemy rank 敌 R${idx}`
    );
  }
  assert.match(
    ladderHtml,
    /data-tier-step="4"[\s\S]*?<span class="tier-step-rank">敌 R4<\/span>\s*<span class="tier-step-sub">×1\.75 · 传说宝石<\/span>/,
    "Elite IV must display 敌 R4 and v0.6.292 ×1.75 · 传说宝石 (not stale minTier R5)"
  );
  assert.match(
    ladderHtml,
    /data-tier-step="5"[\s\S]*?<span class="tier-step-rank">敌 R5<\/span>\s*<span class="tier-step-sub">×2\.01 · 专属边框<\/span>/,
    "Elite V must display 敌 R5 and v0.6.292 ×2.01 · 专属边框"
  );
  assert.doesNotMatch(
    ladderHtml,
    /<span class="tier-step-sub">参考门槛/,
    "Stale v0.6.231 minTier must not appear on ladder cards"
  );
});

test("importing or syncing a save with an active boss battle does not override user's selected boss", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  api.switchWorkspace("optimizer", "boss", false);

  // User manually selects Rayquaza (#384)
  byId.get("opt-target").value = "384";
  api.renderOptimizer();
  assert.equal(byId.get("opt-target").value, "384");

  // Save has an active battle against Entei (#244) in adv.zone.foe
  const saveWithActiveBoss = {
    trainer: { name: "BossTester", tag: "9999" },
    money: 10000,
    stats: { playMs: 3600000 },
    dex: { 150: { caught: 1 } },
    mons: [{ id: 150, uid: "m1", level: 100, rank: 5, shiny: true, reg: "kanto" }],
    team: ["m1"],
    adv: { badges: ["Maître"], zone: { foe: 244 } }
  };

  api.applySaveText(JSON.stringify(saveWithActiveBoss), { source: "userscript", live: true }, true, false, true);
  assert.equal(api.getState().importedSave.currentFoeId, 244);
  assert.equal(
    byId.get("opt-target").value,
    "384",
    "Boss optimizer must keep user's chosen boss (#384) instead of jumping to save's active battle (#244)"
  );

  // Switching to live full-dex pool and receiving another live sync must also preserve user's pool & boss
  byId.get("opt-pool").value = "live";
  saveWithActiveBoss.adv.zone.foe = 382;
  api.applySaveText(JSON.stringify(saveWithActiveBoss), { source: "userscript", live: true }, true, false, true);
  assert.equal(byId.get("opt-target").value, "384");
  assert.equal(byId.get("opt-pool").value, "live");
});

test("shiny legendary in pension does not leak 培育中 badge onto PC normal legendary (Zekrom #644)", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;

  const save = {
    trainer: { name: "ZekromTester", tag: "6440" },
    money: 500000,
    stats: { playMs: 3600000 },
    dex: { 644: { caught: 2, shiny: 1 }, 382: { caught: 1 } },
    mons: [
      { id: 644, uid: "zek_norm", level: 100, rank: 4, shiny: false, reg: "unova" },
      { id: 462, uid: "mag_1", level: 100, rank: 4, shiny: false, reg: "sinnoh" },
      { id: 466, uid: "ele_1", level: 100, rank: 4, shiny: false, reg: "sinnoh" },
      { id: 407, uid: "ros_1", level: 100, rank: 4, shiny: false, reg: "sinnoh" },
      { id: 591, uid: "amo_1", level: 100, rank: 4, shiny: false, reg: "unova" },
      { id: 445, uid: "gar_1", level: 100, rank: 4, shiny: false, reg: "sinnoh" }
    ],
    pension: {
      mons: [
        { mon: { id: 644, uid: "zek_shiny", level: 100, rank: 5, shiny: true, reg: "unova" }, candy: 12 }
      ]
    },
    team: ["zek_norm"],
    adv: { badges: ["Maître", "Maître Johto", "Maître Hoenn", "Maître Sinnoh", "Maître Unys", "Maître Kalos"] }
  };

  api.applySaveText(JSON.stringify(save), { source: "file" }, true, false, true);
  const st = api.getState().importedSave;
  const normVar = st.ownedByVariant.get("644:0");
  const shinyVar = st.ownedByVariant.get("644:1");
  assert.ok(normVar && shinyVar, "ownedByVariant must separate normal (644:0) and shiny (644:1)");
  assert.equal(normVar.inPension, false);
  assert.equal(normVar.best.activity, undefined);
  assert.equal(shinyVar.inPension, true);
  assert.equal(shinyVar.best.activity, "pension");

  // Save mode Boss (#382 Kyogre): PC Normal Zekrom is selected and MUST NOT show 🥚 培育中 or shiny sprite
  api.switchWorkspace("optimizer", "boss", false);
  byId.get("opt-target").value = "382";
  byId.get("opt-boss-tier").value = "4";
  byId.get("opt-pool").value = "save";
  api.renderOptimizer();
  const saveTeamHtml = byId.get("opt-best-team").innerHTML;
  assert.ok(saveTeamHtml.includes('data-qdex-id="644"'), "Normal Zekrom should be in the Kyogre save team");
  assert.ok(!saveTeamHtml.includes("培育中"), "PC Normal Zekrom must NOT inherit Shiny Zekrom's 培育中 badge");
  assert.ok(!saveTeamHtml.includes("/sprites/pokemon/shiny/644.png"), "Normal Zekrom must use normal sprite");

  // Live mode Full-Dex R5★ Boss (#382 Kyogre): Shiny Zekrom IS shiny -> uses shiny sprite, ★ 闪光 tag, and matches 644:1 pension status
  byId.get("opt-pool").value = "live";
  api.renderOptimizer();
  const liveTeamHtml = byId.get("opt-best-team").innerHTML;
  assert.ok(liveTeamHtml.includes("★ 闪光"), "Full-dex shiny cards must display ★ 闪光 badge");
  assert.ok(liveTeamHtml.includes("/sprites/pokemon/shiny/"), "Full-dex shiny cards must use shiny sprite URL");
});
