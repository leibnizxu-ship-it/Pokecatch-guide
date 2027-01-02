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
      if (sel === "[data-gems-panel]" || sel === ".gems-subpanel") return allElements.filter((e) => "gemsPanel" in e.dataset || e.classList.contains("gems-subpanel"));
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

function bootAppSandbox(initialHash = "", initialSearch = "", extraWin = null) {
  const { document, byId, FakeElement } = createMiniDom(HTML);
  const storage = new Map();
  const winListeners = new Map();
  const windowObj = {
    document,
    location: {
      href: `http://127.0.0.1:8090/${initialSearch}${initialHash}`,
      search: initialSearch,
      hash: initialHash,
      origin: "http://127.0.0.1:8090",
      protocol: "http:"
    },
    URLSearchParams,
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
  if (extraWin && typeof extraWin === "object") {
    Object.assign(windowObj, extraWin);
  }
  windowObj.window = windowObj;
  windowObj.self = windowObj;
  windowObj.globalThis = windowObj;

  const ctx = vm.createContext(windowObj);
  if (!bootAppSandbox._compiledScripts) {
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
      "ug-worker-client.js",
      "guide-models.js",
      "raid-model.js",
      "training-planner.js",
      "gem-planner.js",
      "app.js"
    ];
    bootAppSandbox._compiledScripts = scripts.map((file) => {
      const code = fs.readFileSync(path.join(ROOT, file), "utf8");
      return new vm.Script(code, { filename: file });
    });
  }
  for (const script of bootAppSandbox._compiledScripts) {
    script.runInContext(ctx);
  }
  return { window: windowObj, document, byId, storage, FakeElement };
}

test("index.html uses v0.6.422 / fee7176d66 / v1.3, standalone Cave nav, eager viewer mounting, and unified ?v=20270102 cache-busting", () => {
  assert.doesNotMatch(HTML, /v0\.6\.28/);
  assert.doesNotMatch(HTML, /e3c578d23d/);
  assert.doesNotMatch(HTML, /一键安装 v1\.[12]/);
  assert.match(HTML, /v0\.6\.422\b/);
  assert.match(HTML, /fee7176d66/);
  assert.match(HTML, /app\.6dc1e3bcd9\.js/);
  assert.match(HTML, /1 月 2 日/);
  assert.match(HTML, /油猴.*v1\.3/);
  assert.match(HTML, /href="styles\.css\?v=20270102"/);
  assert.match(HTML, /id="overview-daily-cockpit"/);
  assert.match(HTML, /id="boss-scan-panel"/);
  assert.match(HTML, /id="offpred-alert-bar"/);
  assert.match(HTML, /id="opt-cave-custom-diag"/);
  assert.match(HTML, /id="opt-cave-start-compare"/);
  assert.match(HTML, /id="offpred-ug-rng"/);
  assert.match(HTML, /id="save-gem-planner"/);
  assert.match(HTML, /data-opt-mode="train"/);
  assert.match(HTML, /class="ws-tab"[^>]*data-ws="cave"/);
  assert.match(HTML, /data-ws-jump="cave"/);
  assert.doesNotMatch(HTML, /data-opt-mode="cave"/, "地下洞窟 should be a standalone top-level nav tab, not duplicated inside 公式配队 sub-tabs");
  assert.doesNotMatch(HTML, /id="(shiny|predict)-viewer-frame"[^>]*loading="lazy"/, "Viewer iframes inside hidden sections must not use loading='lazy' (causes blank origin='null' race)");

  const scriptSrcs = [...HTML.matchAll(/<script\s+src="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(scriptSrcs.length, 16);
  assert.ok(scriptSrcs.includes("ug-worker-client.js?v=20270102"), "index.html must load ug-worker-client.js?v=20270102");
  for (const src of scriptSrcs) {
    assert.ok(src.endsWith("?v=20270102"), `Expected ?v=20270102 on ${src}`);
  }
});

test("switching to #predict and #shiny immediately mounts their viewer iframe src without lazy-load delay", () => {
  const { window: win, byId } = bootAppSandbox("#predict");
  const predictFrame = byId.get("predict-viewer-frame");
  const shinyFrame = byId.get("shiny-viewer-frame");
  assert.equal(predictFrame.getAttribute("src"), "viewer/老虎机.html?v=20270102");
  assert.equal(shinyFrame.getAttribute("src"), null);
  const shinyTab = [...win.document.querySelectorAll(".ws-tab")].find((b) => b.dataset.ws === "shiny");
  shinyTab.click();
  assert.equal(shinyFrame.getAttribute("src"), "viewer/路闪与捕捉.html?v=20270102");
});

test("styles.css defines missing UI utility classes & fixes desktop clipping breakpoints", () => {
  assert.match(CSS, /\.tag\.owned\b/);
  assert.match(CSS, /\.tag\.missing\b/);
  assert.match(CSS, /\.btn-ghost\b/);
  assert.match(CSS, /\.btn:disabled\b/);
  assert.match(CSS, /\.gr-alts\s*\{[^}]*minmax\(148px\s*,\s*1fr\)/);
  assert.match(CSS, /@media\s*\(max-width:\s*1460px\)\s*\{[\s\S]*?\.gr-row\s*\{/);
  assert.match(CSS, /\.sidebar-head\s+\.brand\s*\{[^}]*flex:\s*1;/);
  assert.match(CSS, /\.cave-mu-chip\s*\{[^}]*white-space:\s*normal;[^}]*overflow-wrap:\s*anywhere;/);
  assert.match(CSS, /\.cave-custom-slot-grid\s*\{/);
  assert.match(CSS, /\.cave-milestone-grid\s*\{/);
  assert.match(CSS, /\.cave-killer-strip\s*\{/);
  const definedVars = new Set([...CSS.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)].map((m) => m[1]));
  const usedCssVars = [...CSS.matchAll(/var\((--[a-zA-Z0-9_-]+)\s*\)/g)].map((m) => m[1]);
  const undefinedCssVars = [...new Set(usedCssVars.filter((v) => !definedVars.has(v)))];
  assert.deepEqual(undefinedCssVars, [], "styles.css must have zero undefined CSS variables");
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
  const { window, byId } = bootAppSandbox("#optimizer/cave");
  const api = window.__POKECATCH_UI_API;

  assert.equal(api.getState().activeOptMode, "cave");
  assert.equal(byId.get("view-optimizer").hidden, false, "#optimizer/cave must activate #view-optimizer");
  for (const mode of ["boss", "cave", "candy", "world", "bloc", "league"]) {
    assert.deepEqual([...api.hashAliases[`optimizer/${mode}`]], ["optimizer", mode]);
  }

  // Deduplicated underground themes in search (even if legacy dark/galleries keys exist)
  window.POKECATCH_EDISON_DATA.underground.dark = { key: "dark", zh: "幽暗洞窟（旧别名）", typesZh: ["幽灵"] };
  window.POKECATCH_EDISON_DATA.underground.galleries = { key: "galleries", zh: "普通坑道（旧别名）", typesZh: ["一般"] };
  const darkHits = api.buildSearchMatches("幽暗");
  assert.equal(darkHits.filter((r) => r.badge === "地下洞窟").length, 1);
  const tunnelHits = api.buildSearchMatches("坑道");
  assert.equal(tunnelHits.filter((r) => r.badge === "地下洞窟").length, 1);

  // Global search: nicknames, English names, form/Mega/special IDs, cave themes, types, empty state & Enter key
  assert.ok(api.buildSearchMatches("白冰").some((r) => r.id === 64602), "白冰 must match White Kyurem #64602");
  assert.ok(api.buildSearchMatches("黑冰").some((r) => r.id === 64601), "黑冰 must match Black Kyurem #64601");
  assert.ok(api.buildSearchMatches("64602").some((r) => r.id === 64602), "Form ID 64602 must match");
  assert.ok(api.buildSearchMatches("火钢").some((r) => r.id === 485), "火钢 must match Heatran #485");
  assert.ok(api.buildSearchMatches("超烈咬").some((r) => r.id === 74451), "超烈咬 must match Mega Garchomp #74451");
  assert.ok(api.buildSearchMatches("Zekrom").some((r) => r.id === 644), "English name Zekrom must match #644");
  assert.ok(api.buildSearchMatches("90225").some((r) => r.id === 90225), "Special ID 90225 must match");
  assert.ok(api.buildSearchMatches("水淹").some((r) => r.badge === "地下洞窟"), "水淹 must match Flooded cave theme");
  assert.equal(api.CANONICAL_CAVE_IDS.size, 12, "v0.6.35 must expose all 12 canonical underground cave themes");
  for (const newCave of ["lush", "industrial", "frozen", "ossuary", "hideout", "meteor"]) {
    assert.ok(api.CANONICAL_CAVE_IDS.has(newCave), `CANONICAL_CAVE_IDS must include v0.6.35 theme ${newCave}`);
  }
  assert.ok(api.buildSearchMatches("繁茂").some((r) => r.badge === "地下洞窟"), "繁茂 must match Lush cave theme");
  assert.ok(api.buildSearchMatches("陨石").some((r) => r.badge === "地下洞窟"), "陨石 must match Meteor cave theme");
  assert.ok(api.buildSearchMatches("冰封").some((r) => r.badge === "地下洞窟"), "冰封 must match Frozen cave theme");
  assert.ok(api.buildSearchMatches("龙系").some((r) => r.badge === "属性配队" || r.badge === "宝石升阶"), "龙系 must match type shortcuts");

  const gsInput = byId.get("global-search-input");
  const gsResults = byId.get("global-search-results");
  gsInput.value = "白冰";
  gsInput.dispatchEvent({ type: "input" });
  assert.equal(gsResults.hidden, false);
  assert.match(gsResults.innerHTML, /焰白酋雷姆/);
  // Pressing Enter activates first match -> opens QuickDex with 升阶用石 info
  gsInput.dispatchEvent({ type: "keydown", key: "Enter", preventDefault() {} });
  assert.equal(byId.get("quickdex-modal").hidden, false);
  assert.match(byId.get("quickdex-dialog").innerHTML, /焰白酋雷姆/);
  assert.match(byId.get("quickdex-dialog").innerHTML, /升阶用石/);
  byId.get("quickdex-modal").hidden = true;
  // Unmatched query must show clear empty-state message instead of silent hidden dropdown
  gsInput.value = "不存在的xyz999";
  gsInput.dispatchEvent({ type: "input" });
  assert.equal(gsResults.hidden, false);
  assert.match(gsResults.innerHTML, /未找到/);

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

test("boss tier ladder always displays monotonic enemy rank 敌 R0..R5 and v0.6.41 tier rules", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  api.switchWorkspace("optimizer", "boss", false);
  // Kyogre (#382) has historical Edison minTier = "R5" on Elite IV; ladder must show 敌 R4 and real v0.6.41 tier info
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
    "Elite IV must display 敌 R4 and v0.6.41 ×1.75 · 传说宝石 (not stale minTier R5)"
  );
  assert.match(
    ladderHtml,
    /data-tier-step="5"[\s\S]*?<span class="tier-step-rank">敌 R5<\/span>\s*<span class="tier-step-sub">×2\.01 · 专属边框<\/span>/,
    "Elite V must display 敌 R5 and v0.6.41 ×2.01 · 专属边框 (while step 6 displays ★ 异色抓取)"
  );
  assert.match(
    ladderHtml,
    /data-tier-step="6"[\s\S]*?<span class="tier-step-rank">敌 R5 ★<\/span>\s*<span class="tier-step-sub">×2\.31 · 1%闪捕<\/span>/,
    "Regular Legendary ladder must include dedicated step 6 ★ 异色抓取"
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

test("boss optimizer displays shiny legendaries (pension, underground, PC 0%-bonus tie, Normal Aura) while isolating normal vs shiny badges", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;

  const baseSave = {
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

  api.applySaveText(JSON.stringify(baseSave), { source: "file" }, true, false, true);
  const st = api.getState().importedSave;
  const normVar = st.ownedByVariant.get("644:0");
  const shinyVar = st.ownedByVariant.get("644:1");
  assert.ok(normVar && shinyVar, "ownedByVariant must separate normal (644:0) and shiny (644:1)");
  assert.equal(normVar.inPension, false);
  assert.equal(normVar.best.activity, undefined);
  assert.equal(shinyVar.inPension, true);
  assert.equal(shinyVar.best.activity, "pension");

  // 1) Default bossIncludeBusy=true: Pension Shiny Zekrom R5★ IS included and beats PC Normal R4 in Elite IV (#382 Kyogre)
  api.switchWorkspace("optimizer", "boss", false);
  byId.get("opt-target").value = "382";
  byId.get("opt-boss-tier").value = "4";
  byId.get("opt-pool").value = "save";
  api.renderOptimizer();
  assert.equal(api.getState().bossIncludeBusy, true);
  const busyOnHtml = byId.get("opt-best-team").innerHTML;
  assert.ok(busyOnHtml.includes("/sprites/pokemon/shiny/644.png"), "Pension Shiny Zekrom R5★ must show up with shiny sprite when includeBusy is ON");
  assert.ok(busyOnHtml.includes("★ 闪光"), "Pension Shiny Zekrom must display ★ 闪光 badge");
  assert.ok(busyOnHtml.includes("培育中"), "Pension Shiny Zekrom itself should show 🥚 培育中 badge");
  assert.ok(byId.get("boss-sprite-grid").innerHTML.includes('data-boss-pick="644"') && byId.get("boss-sprite-grid").innerHTML.includes("boss-chip-shiny"), "Boss picker must mark owned shiny legendary");

  // 2) Normal Boss (tier 0) with bossIncludeBusy=true: BOTH Shiny Zekrom (培育中) and PC Normal Zekrom (no 培育中) appear cleanly separated
  byId.get("opt-boss-tier").value = "0";
  api.renderOptimizer();
  const tier0Html = byId.get("opt-best-team").innerHTML;
  const zekCards = [...tier0Html.matchAll(/<div class="opt-squad-card([^"]*)">[\s\S]*?data-qdex-id="644"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g)];
  assert.equal(zekCards.length, 2, "Normal Boss tier 0 should allow both Shiny Zekrom and Normal Zekrom");
  const shinyCardHtml = zekCards.find((m) => m[1].includes("is-shiny"))?.[0] || "";
  const normCardHtml = zekCards.find((m) => !m[1].includes("is-shiny"))?.[0] || "";
  assert.ok(shinyCardHtml.includes("培育中") && shinyCardHtml.includes("/sprites/pokemon/shiny/644.png"), "Shiny Zekrom card must show shiny sprite + 培育中");
  assert.ok(!normCardHtml.includes("培育中") && !normCardHtml.includes("/sprites/pokemon/shiny/644.png"), "PC Normal Zekrom card must NOT inherit Shiny Zekrom's 培育中 badge or shiny sprite");

  // 3) Toggle bossIncludeBusy -> false (仅电脑闲置): PC Normal Zekrom is selected with NO 培育中 and NO shiny sprite
  byId.get("opt-boss-tier").value = "4";
  const fakeBusyBtn = { dataset: { bossBusyToggle: "1" }, closest: (s) => (s === "[data-boss-busy-toggle]" ? fakeBusyBtn : null) };
  byId.get("boss-region-tabs").dispatchEvent({ type: "click", target: fakeBusyBtn });
  assert.equal(api.getState().bossIncludeBusy, false);
  const idleOnlyHtml = byId.get("opt-best-team").innerHTML;
  assert.ok(idleOnlyHtml.includes('data-qdex-id="644"'), "PC Normal Zekrom should be selected in idle-only mode");
  assert.ok(!idleOnlyHtml.includes("培育中"), "PC Normal Zekrom must NOT inherit Shiny Zekrom's 培育中 badge");
  assert.ok(!idleOnlyHtml.includes("/sprites/pokemon/shiny/644.png"), "PC Normal Zekrom must use normal sprite");

  // Toggle back ON for subsequent tests
  byId.get("boss-region-tabs").dispatchEvent({ type: "click", target: fakeBusyBtn });
  assert.equal(api.getState().bossIncludeBusy, true);

  // 4) Equal-rank PC Normal R4 vs PC Shiny R4 when regional shiny dex bonus is 0%: Shiny R4★ MUST beat Normal R4 in Elite V
  const tieSave = {
    ...baseSave,
    mons: [
      ...baseSave.mons,
      { id: 644, uid: "zek_shiny_pc", level: 100, rank: 4, shiny: true, reg: "unova" }
    ],
    pension: { mons: [] }
  };
  api.applySaveText(JSON.stringify(tieSave), { source: "file" }, true, false, true);
  byId.get("opt-target").value = "382";
  byId.get("opt-boss-tier").value = "5";
  byId.get("opt-pool").value = "save";
  api.renderOptimizer();
  const tieHtml = byId.get("opt-best-team").innerHTML;
  assert.ok(tieHtml.includes("/sprites/pokemon/shiny/644.png"), "Equal-rank Shiny Zekrom R4★ must beat Normal Zekrom R4 even when shinyBonus=0%");
  assert.ok(tieHtml.includes("★ 闪光"));

  // 5) PC Normal R4 vs Pension Shiny R0 in Elite IV: PC Normal R4 wins with NO 培育中 leak, while Pension Shiny R0★ still appears in table
  const r0PenSave = {
    ...baseSave,
    pension: {
      mons: [
        { mon: { id: 644, uid: "zek_shiny_r0", level: 100, rank: 0, shiny: true, reg: "unova" }, candy: 5 }
      ]
    }
  };
  api.applySaveText(JSON.stringify(r0PenSave), { source: "file" }, true, false, true);
  byId.get("opt-target").value = "382";
  byId.get("opt-boss-tier").value = "4";
  byId.get("opt-pool").value = "save";
  api.renderOptimizer();
  const r0TeamHtml = byId.get("opt-best-team").innerHTML;
  const r0TableHtml = byId.get("opt-table-body").innerHTML;
  assert.ok(r0TeamHtml.includes('data-qdex-id="644"') && !r0TeamHtml.includes("培育中") && !r0TeamHtml.includes("/sprites/pokemon/shiny/644.png"), "Stronger PC Normal R4 must win without leaking Pension Shiny R0's 培育中 badge");
  assert.ok(r0TableHtml.includes("捷克罗姆 ★") && r0TableHtml.includes("培育中"), "Pension Shiny Zekrom R0★ must still appear in the candidate table with 培育中");

  // 6) Underground mining Shiny Zekrom R5★ shows up with ⛏️ 挖矿中 when includeBusy is ON
  const ugShinySave = {
    ...baseSave,
    pension: { mons: [] },
    under: {
      slots: [
        { id: "ug1", theme: "flooded", from: 150, start: Date.now() - 1000, end: Date.now() + 60000, mons: [{ id: 644, uid: "zek_shiny_ug", level: 100, rank: 5, shiny: true, reg: "unova" }] }
      ]
    }
  };
  api.applySaveText(JSON.stringify(ugShinySave), { source: "file" }, true, false, true);
  byId.get("opt-target").value = "382";
  byId.get("opt-boss-tier").value = "5";
  byId.get("opt-pool").value = "save";
  api.renderOptimizer();
  const ugHtml = byId.get("opt-best-team").innerHTML;
  assert.ok(ugHtml.includes("/sprites/pokemon/shiny/644.png") && ugHtml.includes("挖矿中"), "Underground Shiny Zekrom R5★ must show up with shiny sprite and 挖矿中");

  // 7) Live mode Full-Dex R5★ Boss (#382 Kyogre): Shiny Zekrom IS shiny -> uses shiny sprite & ★ 闪光 tag
  byId.get("opt-pool").value = "live";
  api.renderOptimizer();
  const liveTeamHtml = byId.get("opt-best-team").innerHTML;
  assert.ok(liveTeamHtml.includes("★ 闪光"), "Full-dex shiny cards must display ★ 闪光 badge");
  assert.ok(liveTeamHtml.includes("/sprites/pokemon/shiny/"), "Full-dex shiny cards must use shiny sprite URL");
});

test("#view-gems Tab 1 (18系宝石升阶表): 5 pools, multi-batch lineups, filters, save Box progress & normal/shiny isolation", () => {
  const { window, byId } = bootAppSandbox("#gems");
  const api = window.__POKECATCH_UI_API;

  // Verify hash routing preserves #gems/priority and #gems/taste
  window.location.hash = "#gems/priority";
  api.applyHashRoute();
  assert.equal(byId.get("gems-sub-priority").hidden, false);
  assert.equal(byId.get("gems-sub-rankup").hidden, true);
  assert.match(HTML, /data-gems-sub="priority">神兽靶标与反推路线<\/button>/);

  window.location.hash = "#gems/taste";
  api.applyHashRoute();
  assert.equal(byId.get("gems-sub-taste").hidden, false);

  window.location.hash = "#gems/rankup";
  api.applyHashRoute();
  assert.equal(byId.get("gems-sub-rankup").hidden, false);

  // Pool tabs: 6 pools including nonLegend unified default, Mega & 18系清仓速查矩阵
  const tabsHtml = byId.get("gem-rankup-tabs").innerHTML;
  for (const pool of ["nonLegend", "rare", "common", "legendary", "mega", "byType"]) {
    assert.ok(tabsHtml.includes(`data-gem-rank-tab="${pool}"`), `Missing gem rank pool tab ${pool}`);
  }
  assert.match(tabsHtml, /Mega 超级进化池/);
  assert.match(tabsHtml, /18系清仓速查矩阵/);

  // Default unified nonLegend pool: deduplicated T0..T3 bands, zero abstract scores, dual-type shown ONCE
  const uniHtml = byId.get("gem-rankup-content").innerHTML;
  const uniCardCount = (uniHtml.match(/class="gr-unified-card /g) || []).length;
  assert.ok(uniCardCount >= 50, `Expected deep deduplicated nonLegend pool (>=50), got ${uniCardCount}`);
  assert.match(uniHtml, /T0 核心必练/);
  assert.match(uniHtml, /T1 多队扩充/);
  assert.match(uniHtml, /T2 针对补强/);
  assert.doesNotMatch(uniHtml, /class="gr-cand-score/, "Unified employment cards must NOT display abstract numeric scores");
  // Garchomp (#445, dragon+ground) appears ONCE with both gem types combined!
  assert.equal((uniHtml.match(/data-gem-mon-id="445"/g) || []).length, 1, "Dual-type Garchomp (#445) must appear ONCE (no 18-type split)");
  const garchompCard = uniHtml.match(/<article[^>]*data-gem-mon-id="445"[\s\S]*?<\/article>/);
  assert.ok(garchompCard, "Garchomp (#445) card should render in unified nonLegend pool");
  assert.match(garchompCard[0], /双系通用：龙 \+ 地面宝石/);
  assert.match(garchompCard[0], /data-gem-drill="445:boss"/, "Garchomp must have clickable boss drill-down button");

  // Clicking Garchomp's boss drill-down expands dedicated Mega 神兽团本 group + regular T1/T2 groups!
  const fakeDrillBoss = { dataset: { gemDrill: "445:boss" }, closest: (s) => (s === "[data-gem-drill]" ? fakeDrillBoss : null) };
  byId.get("gem-rankup-content").dispatchEvent({ type: "click", target: fakeDrillBoss });
  assert.equal(api.getState().openGemDrillKey, "445:boss");
  const drillHtml = byId.get("gem-rankup-content").innerHTML;
  assert.match(drillHtml, /data-drill-panel="boss"/, "Boss drill-down drawer must expand");
  assert.match(drillHtml, /🟣 Mega 神兽团本/, "Boss drill-down must display dedicated Mega Legendary Raid section");
  assert.match(drillHtml, /超级拉帝欧斯/, "Garchomp drill-down must include Mega Latios");
  assert.match(drillHtml, /E5\+★异色/, "Mega Legendary chip must show E5+★异色 mode badge");
  assert.match(drillHtml, /data-bench-jump="boss:\d+:[56]"/, "Boss chips inside drill-down must jump to boss optimizer with tier");

  // Scene filter -> megaBoss (🟣 打 Mega 神兽) filters to counters of the 8 Mega Legendaries
  const fakeSceneMegaBoss = { dataset: { gemSceneFilter: "megaBoss" }, closest: (s) => (s === "[data-gem-scene-filter]" ? fakeSceneMegaBoss : null) };
  byId.get("gem-rankup-content").dispatchEvent({ type: "click", target: fakeSceneMegaBoss });
  assert.equal(api.getState().activeGemSceneFilter, "megaBoss");
  assert.match(byId.get("gem-rankup-content").innerHTML, /含Mega×\d+/);
  // Reset scene filter back to all
  const fakeSceneAll = { dataset: { gemSceneFilter: "all" }, closest: (s) => (s === "[data-gem-scene-filter]" ? fakeSceneAll : null) };
  byId.get("gem-rankup-content").dispatchEvent({ type: "click", target: fakeSceneAll });

  // Clicking Rampardos (#409) boss drill-down shows BOTH 🟣 Mega 神兽团本 (超级烈空坐) AND 🔥 T0 必刷必闪!
  const fakeDrillRamp = { dataset: { gemDrill: "409:boss" }, closest: (s) => (s === "[data-gem-drill]" ? fakeDrillRamp : null) };
  byId.get("gem-rankup-content").dispatchEvent({ type: "click", target: fakeDrillRamp });
  const rampDrillHtml = byId.get("gem-rankup-content").innerHTML;
  assert.match(rampDrillHtml, /🟣 Mega 神兽团本/);
  assert.match(rampDrillHtml, /超级烈空坐/);
  assert.match(rampDrillHtml, /🔥 T0 必刷必闪/);

  // Tier filter to T0 only
  const fakeTierT0 = { dataset: { gemBatchFilter: "T0" }, closest: (s) => (s === "[data-gem-batch-filter]" ? fakeTierT0 : null) };
  byId.get("gem-rankup-content").dispatchEvent({ type: "click", target: fakeTierT0 });
  assert.equal(api.getState().activeGemBatchFilter, "T0");
  const t0Html = byId.get("gem-rankup-content").innerHTML;
  assert.match(t0Html, /data-gem-tier-band="T0"/);
  assert.doesNotMatch(t0Html, /data-gem-tier-band="T1"/);
  assert.doesNotMatch(t0Html, /data-gem-tier-band="T2"/);

  // Scene filter -> cave
  const fakeSceneCave = { dataset: { gemSceneFilter: "cave" }, closest: (s) => (s === "[data-gem-scene-filter]" ? fakeSceneCave : null) };
  byId.get("gem-rankup-content").dispatchEvent({ type: "click", target: fakeSceneCave });
  assert.equal(api.getState().activeGemSceneFilter, "cave");
  assert.match(byId.get("gem-rankup-content").innerHTML, /⛏️ 洞窟/);

  // Switch to Mega pool
  const fakeMegaTab = { dataset: { gemRankTab: "mega" }, closest: (s) => (s === "[data-gem-rank-tab]" ? fakeMegaTab : null) };
  byId.get("gem-rankup-tabs").dispatchEvent({ type: "click", target: fakeMegaTab });
  assert.equal(api.getState().activeGemRankTab, "mega");
  assert.equal(api.getState().activeGemBatchFilter, "all");
  const megaHtml = byId.get("gem-rankup-content").innerHTML;
  assert.ok(megaHtml.includes('data-gem-mon-id="71501"') || megaHtml.includes('data-gem-mon-id="73821"'), "Mega pool must render Mega/Primal mons");

  // Switch to 18系清仓速查矩阵 (byType) - zero numeric scores
  const fakeByTypeTab = { dataset: { gemRankTab: "byType" }, closest: (s) => (s === "[data-gem-rank-tab]" ? fakeByTypeTab : null) };
  byId.get("gem-rankup-tabs").dispatchEvent({ type: "click", target: fakeByTypeTab });
  const matrixHtml = byId.get("gem-rankup-content").innerHTML;
  assert.match(matrixHtml, /Mega 超级进化池/);
  assert.match(matrixHtml, /gr-matrix-chip/);
  assert.doesNotMatch(matrixHtml, /gr-matrix-score/, "Matrix chips must not show abstract numeric scores");

  // Import save with PC Normal Zekrom (#644 R4 idle) & Pension Shiny Zekrom (#644 R5 pension) + dual-type gem stock
  const fakeLegTab = { dataset: { gemRankTab: "legendary" }, closest: (s) => (s === "[data-gem-rank-tab]" ? fakeLegTab : null) };
  byId.get("gem-rankup-tabs").dispatchEvent({ type: "click", target: fakeLegTab });
  const legAllHtml = byId.get("gem-rankup-content").innerHTML;
  for (const mlId of [71501, 71502, 73801, 73811, 73821, 73831, 73841, 77191]) {
    assert.ok(legAllHtml.includes(`data-gem-mon-id="${mlId}"`), `传说/至尊池 must include Mega Legendary #${mlId}`);
  }

  const save = {
    trainer: { name: "GemsTester", tag: "2026" },
    money: 500000,
    stats: { playMs: 3600000 },
    dex: { 644: { caught: 2, shiny: 1 }, 73821: { caught: 1 }, 483: { caught: 1 }, 445: { caught: 1 } },
    mons: [
      { id: 644, uid: "z_norm", level: 100, rank: 4, shiny: false, reg: "unova", taste: { up: { atk: 10 } } },
      { id: 73821, uid: "pk_1", level: 100, rank: 5, shiny: false, reg: "hoenn", taste: { up: { spa: 25 } } },
      { id: 483, uid: "dia_1", level: 100, rank: 2, shiny: false, reg: "sinnoh", taste: { up: { spa: 5 }, h: "spa" } },
      { id: 445, uid: "gar_1", level: 100, rank: 0, shiny: false, reg: "sinnoh" }
    ],
    pension: {
      mons: [
        { mon: { id: 644, uid: "z_shiny", level: 100, rank: 5, shiny: true, reg: "unova", taste: { up: { atk: 25 } } }, candy: 5 }
      ]
    },
    under: { gems: { "electric:3": 12, "dragon:3": 4, "dragon:2": 10, "ground:2": 8, "water:4": 6 } },
    team: ["z_norm", "pk_1"],
    adv: { badges: ["Maître", "Maître Kalos"] }
  };
  api.applySaveText(JSON.stringify(save), { source: "file" }, true, false, true);

  // Filter legendary pool to electric so Zekrom #644 card is easy to inspect
  const fakeElecFilter = { dataset: { gemTypeFilter: "electric" }, closest: (s) => (s === "[data-gem-type-filter]" ? fakeElecFilter : null) };
  byId.get("gem-rankup-content").dispatchEvent({ type: "click", target: fakeElecFilter });
  const legElecHtml = byId.get("gem-rankup-content").innerHTML;
  assert.match(legElecHtml, /存档 Box 扩充进度/, "Save mode must render Box expansion progress strip");
  assert.match(legElecHtml, /下一推荐升阶/, "Save mode must highlight next rank-up targets");

  // Extract Zekrom (#644) card and verify strict normal vs shiny isolation
  const zMatch = legElecHtml.match(/<article[^>]*data-gem-mon-id="644"[\s\S]*?<\/article>/);
  assert.ok(zMatch, "Zekrom (#644) card must appear in legendary electric lineup");
  const zNormalSpan = zMatch[0].match(/<span class="gems-var-group is-normal"[^>]*>[\s\S]*?<\/span><\/span>/);
  const zShinySpan = zMatch[0].match(/<span class="gems-var-group is-shiny"[^>]*>[\s\S]*?<\/span><\/span>/);
  assert.ok(zNormalSpan && zShinySpan, "Zekrom card must separate normal and shiny variant groups");
  assert.match(zNormalSpan[0], /普通 Lv\.100 R4/);
  assert.doesNotMatch(zNormalSpan[0], /培育中/, "Normal PC Zekrom must NOT inherit shiny pension 培育中 badge");
  assert.match(zShinySpan[0], /★ Lv\.100 R5/);
  assert.match(zShinySpan[0], /培育中/, "Shiny Pension Zekrom MUST show 培育中 badge in its own variant group");

  // Dual-type combined gem stock on Garchomp (#445): dragon:2 (10) + ground:2 (8) = 18 >= 15 -> 可直升 R5 ✓
  const fakeNLTab = { dataset: { gemRankTab: "nonLegend" }, closest: (s) => (s === "[data-gem-rank-tab]" ? fakeNLTab : null) };
  byId.get("gem-rankup-tabs").dispatchEvent({ type: "click", target: fakeNLTab });
  const nlSaveHtml = byId.get("gem-rankup-content").innerHTML;
  const garchompSaveCard = nlSaveHtml.match(/<article[^>]*data-gem-mon-id="445"[\s\S]*?<\/article>/);
  assert.ok(garchompSaveCard, "Garchomp (#445) should appear in nonLegend save view");
  assert.match(garchompSaveCard[0], /龙\+地面稀有石合计 18 颗 · 可直升 R5 ✓/, "Dual-type card must sum BOTH gem types from save");

  // Mega pool next-targets must label owned base species (e.g. #383 Groudon R1) as 本体R1·待Mega, NOT 待获取
  save.mons.push({ id: 383, uid: "grd_base", level: 100, rank: 1, shiny: false, reg: "hoenn" });
  api.applySaveText(JSON.stringify(save), { source: "file" }, true, false, true);
  byId.get("gem-rankup-tabs").dispatchEvent({ type: "click", target: fakeMegaTab });
  const megaSaveHtml = byId.get("gem-rankup-content").innerHTML;
  const primalGrdNext = megaSaveHtml.match(/<button[^>]*class="gr-next-chip"[^>]*data-qdex-id="73831"[\s\S]*?<\/button>/);
  assert.ok(primalGrdNext, "Owned base Groudon should surface Primal Groudon (#73831) in Mega next-targets");
  assert.match(primalGrdNext[0], /本体R1·待Mega/, "Owned base mon in Mega next-targets must show 本体R#·待Mega instead of 待获取");
});

test("#view-gems Tab 2 (神兽靶标与反推路线 + 分场景扩充) & Tab 3 (口味与能量方块): zero scores, boss-counter loop, filters & shiny isolation", () => {
  const { window, byId } = bootAppSandbox("#gems/priority");
  const api = window.__POKECATCH_UI_API;

  // Tab 2 default view: Boss Priority -> Counter Reverse Progression Loop (T0/T1/T2)
  const p2dEl = byId.get("gems-priority-2d");
  const bossLoopHtml = p2dEl.innerHTML;
  assert.equal(api.getState().activeP2dView, "bossLoop");
  assert.match(bossLoopHtml, /神兽优先刷取与克制主力反推路线/);
  assert.match(bossLoopHtml, /data-boss-tier-section="T0"/);
  assert.match(bossLoopHtml, /data-boss-tier-section="T1"/);
  assert.match(bossLoopHtml, /data-boss-tier-section="T2"/);
  assert.match(bossLoopHtml, /反推推荐：打它精英 I–V 先练这些非传说 \/ Mega 主力/);
  assert.match(bossLoopHtml, /data-bench-jump="boss:64602:5"/);
  assert.match(bossLoopHtml, /data-bench-jump="boss:73841:6"/, "Mega Legendary card must expose direct ★ 异色抓取 jump (tier 6)");
  assert.match(bossLoopHtml, /p2d-chroma-row/, "Mega Legendary card must list Capture ✨ chroma counters");

  // Filter boss priority to Mega Legendaries only -> shows all 8 Mega Legendaries
  const fakeBossMega = { dataset: { p2dBossKind: "mega" }, closest: (s) => (s === "[data-p2d-boss-kind]" ? fakeBossMega : null) };
  p2dEl.dispatchEvent({ type: "click", target: fakeBossMega });
  assert.equal(api.getState().activeP2dBossKind, "mega");
  assert.equal((p2dEl.innerHTML.match(/data-boss-prio-id="/g) || []).length, 8, "Mega-only filter must show all 8 Mega Legendaries");
  // Reset back to all kinds
  const fakeBossKindAll = { dataset: { p2dBossKind: "all" }, closest: (s) => (s === "[data-p2d-boss-kind]" ? fakeBossKindAll : null) };
  p2dEl.dispatchEvent({ type: "click", target: fakeBossKindAll });

  // Filter boss priority to T0 only
  const fakeBossT0 = { dataset: { p2dBossTier: "T0" }, closest: (s) => (s === "[data-p2d-boss-tier]" ? fakeBossT0 : null) };
  p2dEl.dispatchEvent({ type: "click", target: fakeBossT0 });
  assert.equal(api.getState().activeP2dBossTier, "T0");
  assert.match(p2dEl.innerHTML, /data-boss-tier-section="T0"/);
  assert.doesNotMatch(p2dEl.innerHTML, /data-boss-tier-section="T2"/);

  // Clicking a Mega Legendary ★ 异色抓取 jump (boss:73841:6) opens Boss optimizer directly on tier 6!
  const fakeMegaJump6 = { dataset: { benchJump: "boss:73841:6" }, closest: (s) => (s === "[data-bench-jump]" ? fakeMegaJump6 : null) };
  window.document.dispatchEvent({ type: "click", target: fakeMegaJump6 });
  assert.equal(api.getState().activeOptMode, "boss");
  assert.equal(byId.get("opt-target").value, "73841");
  assert.equal(byId.get("opt-boss-tier").value, "6");
  window.location.hash = "#gems/priority";
  api.applyHashRoute();

  // Switch Tab 2 to 分场景多批次扩充 (scenarios) -> zero numeric scores/bars, 18 cards
  const fakeScView = { dataset: { p2dView: "scenarios" }, closest: (s) => (s === "[data-p2d-view]" ? fakeScView : null) };
  p2dEl.dispatchEvent({ type: "click", target: fakeScView });
  assert.equal(api.getState().activeP2dView, "scenarios");
  const initHtml = p2dEl.innerHTML;
  assert.match(initHtml, /分场景多批次 Box 养成梯队/);
  assert.match(initHtml, /第 1 批 · 核心开荒 \(#1–#5\)/);
  assert.match(initHtml, /第 2 批 · 多队扩充 \(#6–#10\)/);
  assert.match(initHtml, /第 3 批 · 深度补强 \(#11–#18\)/);
  assert.equal((initHtml.match(/class="p2d-tier-card"/g) || []).length, 18);
  assert.doesNotMatch(initHtml, /class="p2d-tier-score-col"/, "Scenario cards must not show abstract numeric scores");

  // Switch scenario -> cave, pool -> mega
  const fakeCave = { dataset: { p2dScenario: "cave" }, closest: (s) => (s === "[data-p2d-scenario]" ? fakeCave : null) };
  p2dEl.dispatchEvent({ type: "click", target: fakeCave });
  assert.equal(api.getState().activeP2dScenario, "cave");
  assert.match(p2dEl.innerHTML, /地下洞窟/);

  const fakePoolMega = { dataset: { p2dPool: "mega" }, closest: (s) => (s === "[data-p2d-pool]" ? fakePoolMega : null) };
  p2dEl.dispatchEvent({ type: "click", target: fakePoolMega });
  assert.equal(api.getState().activeP2dPool, "mega");
  assert.equal((p2dEl.innerHTML.match(/class="p2d-tier-card"/g) || []).length, 18);

  // Import save: Primal Kyogre (#73821) is R5 + maxed spa(25), Dialga (#483) is R2 + hated spa, Zekrom (#644) has PC normal R4 + Pension shiny R5
  const save = {
    trainer: { name: "TierTasteTester", tag: "7777" },
    money: 500000,
    stats: { playMs: 3600000 },
    dex: { 73821: { caught: 1 }, 483: { caught: 1 }, 644: { caught: 2, shiny: 1 } },
    mons: [
      { id: 73821, uid: "pk1", level: 100, rank: 5, shiny: false, reg: "hoenn", taste: { up: { spa: 25 } } },
      { id: 483, uid: "dia1", level: 100, rank: 2, shiny: false, reg: "sinnoh", taste: { up: { spa: 8 }, h: "spa" } },
      { id: 644, uid: "zn1", level: 100, rank: 4, shiny: false, reg: "unova", taste: { up: { atk: 12 } } }
    ],
    pension: {
      mons: [
        { mon: { id: 644, uid: "zs1", level: 100, rank: 5, shiny: true, reg: "unova", taste: { up: { atk: 25 } } }, candy: 3 }
      ]
    },
    team: ["pk1", "dia1"],
    adv: { badges: ["Maître", "Maître Kalos"] }
  };
  api.applySaveText(JSON.stringify(save), { source: "file" }, true, false, true);

  // Back to overall + all, toggle unmaxed only -> #73821 (R5) must be hidden while #483 (R2) stays
  const fakeOverall = { dataset: { p2dScenario: "overall" }, closest: (s) => (s === "[data-p2d-scenario]" ? fakeOverall : null) };
  const fakePoolAll = { dataset: { p2dPool: "all" }, closest: (s) => (s === "[data-p2d-pool]" ? fakePoolAll : null) };
  const fakeUnmaxed = { dataset: { p2dShow: "unmaxed" }, closest: (s) => (s === "[data-p2d-show]" ? fakeUnmaxed : null) };
  p2dEl.dispatchEvent({ type: "click", target: fakeOverall });
  p2dEl.dispatchEvent({ type: "click", target: fakePoolAll });
  assert.ok(p2dEl.innerHTML.includes('data-qdex-id="73821"'));
  p2dEl.dispatchEvent({ type: "click", target: fakeUnmaxed });
  assert.equal(api.getState().activeP2dShowMode, "unmaxed");
  const unmaxedTopHtml = p2dEl.innerHTML.split("p2d-bench-section")[0];
  assert.ok(!unmaxedTopHtml.includes('data-qdex-id="73821"'), "R5 Primal Kyogre must be hidden under 仅看未满阶待养成");
  assert.ok(unmaxedTopHtml.includes('data-qdex-id="483"'), "R2 Dialga must remain visible under 仅看未满阶待养成");

  // Tab 3: Taste Priority V2 (legend 28, mega 28, nonleg 30), zero abstract score, v2 sub & hate overrides
  const tasteEl = byId.get("gems-taste-section");
  const tLegHtml = tasteEl.innerHTML;
  assert.match(tLegHtml, /传说\/至尊 Top 28/);
  assert.match(tLegHtml, /Mega Top 28/);
  assert.match(tLegHtml, /非传说 Top 30/);
  assert.equal((tLegHtml.match(/class="opt-squad-card/g) || []).length, 28);
  assert.doesNotMatch(tLegHtml, /第\d批 [S+A]+ · \d+\.\d分/, "Taste cards must not display abstract numeric score");
  assert.match(tLegHtml, /⚠嫌主攻/, "Dialga hating recommended spa must display ⚠嫌主攻");
  const dialgaTasteCard = tLegHtml.split('<div class="opt-squad-card').find((chunk) => chunk.includes('data-qdex-id="483"'));
  assert.ok(dialgaTasteCard, "Dialga (#483) should appear in Taste legend Top 28");
  assert.match(dialgaTasteCard, /备选：酸（物防 \+10%~20%）/, "Tab 3 must render tastePriorityV2 item.sub instead of legacy pm.tr[2]");
  const yveltalTasteCard = tLegHtml.split('<div class="opt-squad-card').find((chunk) => chunk.includes('data-qdex-id="717"'));
  if (yveltalTasteCard) {
    assert.match(yveltalTasteCard, /备选：苦（特防 \+10%~20%）/, "Yveltal must render tastePriorityV2 sub flavor");
    assert.match(yveltalTasteCard, /避开：涩（特攻 -20%）/, "Yveltal must render tastePriorityV2 hate flavor");
  }

  // Verify Zekrom (#644) in Tab 3 legend list separates normal (主味 12/25, NO 培育中) vs shiny (满味✓ + 培育中)
  const zekTasteCard = tLegHtml.split('<div class="opt-squad-card').find((chunk) => chunk.includes('data-qdex-id="644"'));
  assert.ok(zekTasteCard, "Zekrom (#644) should appear in Taste legend Top 28");
  const ztNorm = zekTasteCard.match(/<span class="gems-var-group is-normal"[^>]*>[\s\S]*?<\/span><\/span>/);
  const ztShiny = zekTasteCard.match(/<span class="gems-var-group is-shiny"[^>]*>[\s\S]*?<\/span><\/span>/);
  assert.ok(ztNorm && ztShiny, "Tab 3 Zekrom card must separate normal and shiny variant groups");
  assert.match(ztNorm[0], /主味 12\/25/);
  assert.doesNotMatch(ztNorm[0], /培育中/, "Tab 3 normal PC Zekrom must NOT leak shiny pension 培育中 badge");
  assert.match(ztShiny[0], /满味✓/);
  assert.match(ztShiny[0], /培育中/);

  // Tab 3 batch filter -> Batch 1 (S+)
  const fakeTB1 = { dataset: { tasteBatch: "1" }, closest: (s) => (s === "[data-taste-batch]" ? fakeTB1 : null) };
  tasteEl.dispatchEvent({ type: "click", target: fakeTB1 });
  assert.equal(api.getState().activeTasteBatch, "1");
  assert.doesNotMatch(tasteEl.innerHTML, /第2批 S<\/span>/);

  // Reset batch to all, switch to Mega pool, then enable 仅看存档已有未满味/待培养
  const fakeTMega = { dataset: { tastePool: "mega" }, closest: (s) => (s === "[data-taste-pool]" ? fakeTMega : null) };
  tasteEl.dispatchEvent({ type: "click", target: fakeTMega });
  assert.equal(api.getState().activeTastePool, "mega");
  assert.equal((tasteEl.innerHTML.match(/class="opt-squad-card/g) || []).length, 28);

  // Primal Kyogre (#73821) is maxed (25/25 spa) -> unmaxed filter in mega pool should hide it
  const fakeUnmaxCb = { checked: true, closest: (s) => (s === "[data-taste-unmaxed]" ? fakeUnmaxCb : null) };
  tasteEl.dispatchEvent({ type: "change", target: fakeUnmaxCb });
  assert.equal(api.getState().tasteOnlyUnmaxed, true);
  assert.ok(!tasteEl.innerHTML.includes('data-qdex-id="73821"'), "Maxed-taste Primal Kyogre (25/25) must be filtered out by 仅看存档已有未满味");

  // Switch back to legend with unmaxed filter enabled: Dialga (#483 hated spa) & Zekrom (#644 normal 12/25) remain!
  const fakeTLeg = { dataset: { tastePool: "legend" }, closest: (s) => (s === "[data-taste-pool]" ? fakeTLeg : null) };
  tasteEl.dispatchEvent({ type: "click", target: fakeTLeg });
  assert.ok(tasteEl.innerHTML.includes('data-qdex-id="483"'), "Unmaxed/hated Dialga must stay under unmaxed filter");
  assert.ok(tasteEl.innerHTML.includes('data-qdex-id="644"'), "Zekrom with unmaxed normal copy (12/25) must stay under unmaxed filter");
});

test("Underground Cave global multi-squad coordinator (auto_batch): save mode, controls, theme exclusion, combined loot & shiny isolation", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;

  const todayParis = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(Date.now());

  // Realistic 18-mon Lv.100 save:
  // - Normal Zekrom (#644, idle in PC) + Shiny Zekrom (#644, in pension!) for normal-vs-shiny activity isolation
  // - 1 active mining bay (dark -> shadowy) + 1 today-cooldown mon (#149) + extra: 2 (3 unlocked bays, 10/day)
  const save = {
    trainer: { name: "CaveCoordTester", tag: "2026" },
    money: 800000,
    stats: { playMs: 7200000 },
    dex: { 644: { caught: 2, shiny: 1 }, 483: { caught: 1 }, 484: { caught: 1 }, 382: { caught: 1 }, 383: { caught: 1 } },
    mons: [
      { id: 644, uid: "pc_zek_norm", level: 100, rank: 4, shiny: false, reg: "unova" },
      { id: 483, uid: "pc_dia", level: 100, rank: 4, shiny: false, reg: "sinnoh" },
      { id: 484, uid: "pc_pal", level: 100, rank: 4, shiny: false, reg: "sinnoh" },
      { id: 382, uid: "pc_kyo", level: 100, rank: 4, shiny: true, reg: "hoenn" },
      { id: 383, uid: "pc_grd", level: 100, rank: 4, shiny: false, reg: "hoenn" },
      { id: 384, uid: "pc_ray", level: 100, rank: 4, shiny: false, reg: "hoenn" },
      { id: 150, uid: "pc_m2", level: 100, rank: 4, shiny: true, reg: "kanto" },
      { id: 248, uid: "pc_ttar", level: 100, rank: 4, shiny: false, reg: "johto" },
      { id: 376, uid: "pc_meta", level: 100, rank: 4, shiny: false, reg: "hoenn" },
      { id: 445, uid: "pc_garch", level: 100, rank: 4, shiny: false, reg: "sinnoh" },
      { id: 635, uid: "pc_hyd", level: 100, rank: 4, shiny: false, reg: "unova" },
      { id: 637, uid: "pc_volc", level: 100, rank: 4, shiny: false, reg: "unova" },
      { id: 130, uid: "pc_gyara", level: 100, rank: 3, shiny: false, reg: "kanto" },
      { id: 212, uid: "pc_sciz", level: 100, rank: 3, shiny: false, reg: "johto" },
      { id: 373, uid: "pc_sala", level: 100, rank: 3, shiny: false, reg: "hoenn" },
      { id: 464, uid: "pc_rhy", level: 100, rank: 3, shiny: false, reg: "sinnoh" },
      { id: 149, uid: "pc_cool_dnite", level: 100, rank: 5, shiny: true, reg: "kanto" }
    ],
    pension: {
      mons: [
        { mon: { id: 644, uid: "pen_zek_shiny", level: 100, rank: 5, shiny: true, reg: "unova" }, candy: 10 }
      ]
    },
    team: ["pc_zek_norm", "pc_dia"],
    adv: { badges: ["Maître", "Maître Johto", "Maître Hoenn", "Maître Sinnoh", "Maître Unys"] },
    under: {
      best: 120,
      extra: 2,
      day: todayParis,
      sent: 3,
      used: { pc_cool_dnite: 1 },
      next: { "0": "galleries", "1": "dark", "2": "volcanic" },
      plates: { fire: 1 },
      slots: [
        {
          theme: "dark",
          bay: 0,
          from: 100,
          end: Date.now() + 900000,
          mons: [
            { id: 249, uid: "mine_lugia", level: 100, rank: 4, shiny: false },
            { id: 250, uid: "mine_hooh", level: 100, rank: 4, shiny: false },
            { id: 381, uid: "mine_latios", level: 100, rank: 4, shiny: false }
          ]
        }
      ]
    }
  };

  api.applySaveText(JSON.stringify(save), { source: "file" }, true, false, true);
  assert.equal(api.getState().importedSave.maxWildDex, 649, "Maître Unys without Kalos should cap wild dex at 649");
  assert.equal(api.getState().importedSave.underNext["0"], "tunnels", "under.next galleries must normalize to tunnels");
  assert.equal(api.getState().importedSave.underNext["1"], "shadowy", "under.next dark must normalize to shadowy");

  // Switch to Cave -> defaults to live_bays when save has underNext/underActiveSlots, then switch to auto_batch
  api.switchWorkspace("optimizer", "cave", false);
  const targetEl = byId.get("opt-target");
  const ctrlEl = byId.get("opt-cave-controls");
  assert.equal(targetEl.value, "live_bays", "Cave mode with live save bays should default to live_bays");

  const fakeAutoBatch = { dataset: { caveTarget: "auto_batch" }, closest: (s) => (s === "[data-cave-target]" ? fakeAutoBatch : null) };
  ctrlEl.dispatchEvent({ type: "click", target: fakeAutoBatch });
  assert.equal(targetEl.value, "auto_batch", "Clicking 自由跨主题联排 pill must switch to auto_batch");
  assert.equal(api.getState().caveBatchAllowDupThemes, false, "Must default to v0.6.292 distinct-theme rule");

  // Controls panel shows live save status strip (3 bays, 2 idle, 1 active mining, 7/10 runs, 1 cooldown, normalized next)
  assert.equal(ctrlEl.hidden, false);
  assert.match(ctrlEl.innerHTML, /解锁槽位 <strong>3 槽<\/strong>（空闲 2 · 挖矿中 1）/);
  assert.match(ctrlEl.innerHTML, /今日剩余趟数 <strong>7\/10<\/strong>/);
  assert.match(ctrlEl.innerHTML, /已排除今日冷却 \(1 只\)/);
  assert.match(ctrlEl.innerHTML, /⛏️ 正在挖矿 · 槽#1 幽暗/);
  assert.match(ctrlEl.innerHTML, /槽1:隧道 · 槽2:幽暗 · 槽3:火山/);

  // Auto squad mode uses 2 idle bays -> 2 distinct-theme squad cards
  const multiEl = byId.get("opt-cave-multisquad");
  const lootEl = byId.get("opt-cave-loot");
  assert.equal(multiEl.hidden, false);
  assert.equal((multiEl.innerHTML.match(/class="cave-squad-card /g) || []).length, 2, "Auto mode should match 2 idle bays");
  assert.match(lootEl.innerHTML, /整批 2 队/);
  assert.match(lootEl.innerHTML, /整批总碎片等值/);

  // Switch to 4 squads -> 4 distinct-theme squads with 12 unique UIDs and zero cooldown/mining/pension leaks
  const fakeSq4 = { dataset: { caveSquads: "4" }, closest: (s) => (s === "[data-cave-squads]" ? fakeSq4 : null) };
  ctrlEl.dispatchEvent({ type: "click", target: fakeSq4 });
  assert.equal(api.getState().caveBatchSquadMode, 4);
  assert.equal((multiEl.innerHTML.match(/class="cave-squad-card /g) || []).length, 4);

  const cachedEntries = [...window._caveBatchCache.values()];
  const latestBatch = cachedEntries[cachedEntries.length - 1].batchRes;
  assert.equal(latestBatch.squads.length, 4);
  const allUids = latestBatch.squads.flatMap((sq) => sq.squad.map((sp) => sp.uid));
  assert.equal(new Set(allUids).size, 12, "All 4 squads (12 mons) must have strictly unique UIDs");
  assert.ok(!allUids.includes("pc_cool_dnite"), "Today's cooldown mon must be excluded by default");
  assert.ok(!allUids.includes("pen_zek_shiny"), "Pension shiny mon must be excluded");
  assert.ok(!allUids.includes("mine_lugia"), "Active mining mon must be excluded");
  const pickedThemes = latestBatch.squads.map((sq) => sq.theme);
  assert.equal(new Set(pickedThemes).size, 4, "Distinct-theme rule must assign 4 different themes");

  // Normal Zekrom (#644) if present in any squad MUST NOT leak shiny pension 培育中 badge or shiny sprite
  const zekSquadIdx = latestBatch.squads.findIndex((sq) => sq.squad.some((sp) => sp.uid === "pc_zek_norm"));
  if (zekSquadIdx >= 0) {
    const fakeCard = { dataset: { caveSquadIdx: String(zekSquadIdx) }, closest: (s) => (s === "[data-cave-squad-idx]" ? fakeCard : null) };
    multiEl.dispatchEvent({ type: "click", target: fakeCard });
    const teamHtml = byId.get("opt-best-team").innerHTML;
    assert.ok(teamHtml.includes('data-qdex-id="644"'));
    assert.ok(!teamHtml.includes("培育中"), "PC Normal Zekrom must NOT leak shiny pension 培育中 badge in Cave batch view");
    assert.ok(!teamHtml.includes("/sprites/pokemon/shiny/644.png"), "PC Normal Zekrom must use normal sprite");
  }

  // Preset: 一键跳过幽暗+远古 -> drops shadowy & ancient, leaving the remaining 10 v0.6.35 themes
  const fakeNoHard = { dataset: { cavePreset: "no_hard" }, closest: (s) => (s === "[data-cave-preset]" ? fakeNoHard : null) };
  ctrlEl.dispatchEvent({ type: "click", target: fakeNoHard });
  assert.deepEqual(
    [...api.getState().caveBatchAllowedThemes],
    ["flooded", "volcanic", "crystal", "tunnels", "lush", "industrial", "frozen", "ossuary", "hideout", "meteor"]
  );
  const noHardBatch = [...window._caveBatchCache.values()].at(-1).batchRes;
  for (const sq of noHardBatch.squads) {
    assert.ok(sq.theme !== "shadowy" && sq.theme !== "ancient", `Excluded theme ${sq.theme} must not be selected`);
  }
  assert.match(byId.get("opt-summary").innerHTML, /幽暗（手动排除）/);
  assert.match(byId.get("opt-summary").innerHTML, /古迹（手动排除）/);

  // Objective switching (floor -> loot -> sph -> balanced)
  for (const obj of ["floor", "loot", "sph", "balanced"]) {
    const fakeObj = { dataset: { caveObjective: obj }, closest: (s) => (s === "[data-cave-objective]" ? fakeObj : null) };
    ctrlEl.dispatchEvent({ type: "click", target: fakeObj });
    assert.equal(api.getState().caveBatchObjective, obj);
    assert.doesNotMatch(byId.get("opt-summary").innerHTML, /\bNaN\b|\bundefined\b/);
  }

  // Toggle loot view between batch combined and individual squad
  const fakeSquadLoot = { dataset: { caveLootView: "squad" }, closest: (s) => (s === "[data-cave-loot-view]" ? fakeSquadLoot : null) };
  lootEl.dispatchEvent({ type: "click", target: fakeSquadLoot });
  assert.equal(api.getState().caveBatchLootView, "squad");
  assert.match(lootEl.innerHTML, /单趟总碎片等值/);

  const fakeBatchLoot = { dataset: { caveLootView: "batch" }, closest: (s) => (s === "[data-cave-loot-view]" ? fakeBatchLoot : null) };
  lootEl.dispatchEvent({ type: "click", target: fakeBatchLoot });
  assert.equal(api.getState().caveBatchLootView, "batch");
  assert.match(lootEl.innerHTML, /整批总碎片等值/);

  // Toggle duplicate themes rule on -> off
  const fakeDupOn = { dataset: { caveDupThemes: "1" }, closest: (s) => (s === "[data-cave-dup-themes]" ? fakeDupOn : null) };
  ctrlEl.dispatchEvent({ type: "click", target: fakeDupOn });
  assert.equal(api.getState().caveBatchAllowDupThemes, true);
  assert.match(byId.get("opt-summary").innerHTML, /允许同主题多队/);

  const fakeDupOff = { dataset: { caveDupThemes: "0" }, closest: (s) => (s === "[data-cave-dup-themes]" ? fakeDupOff : null) };
  ctrlEl.dispatchEvent({ type: "click", target: fakeDupOff });
  assert.equal(api.getState().caveBatchAllowDupThemes, false);

  // Toggle cooldown inclusion (tomorrow planning) -> Dragonite (#149 R5★) enters pool
  const fakeUsedToggle = { dataset: { caveToggleUsed: "1" }, closest: (s) => (s === "[data-cave-toggle-used]" ? fakeUsedToggle : null) };
  ctrlEl.dispatchEvent({ type: "click", target: fakeUsedToggle });
  assert.equal(api.getState().caveBatchExcludeUsedToday, false);
  const tomorrowBatch = [...window._caveBatchCache.values()].at(-1).batchRes;
  const tomorrowUids = tomorrowBatch.squads.flatMap((sq) => sq.squad.map((sp) => sp.uid));
  assert.ok(tomorrowUids.includes("pc_cool_dnite"), "R5★ Dragonite should enter squad once cooldown exclusion is toggled off");

  // Switch to live 全图鉴 R5★ mode under auto_batch -> 4 full-dex squads, zero duplicate species, combined batch loot
  byId.get("opt-pool").value = "live";
  api.renderOptimizer();
  assert.equal(multiEl.hidden, false, "Live auto_batch must display 4-squad full-dex grid");
  assert.equal((multiEl.innerHTML.match(/class="cave-squad-card /g) || []).length, 4);
  assert.match(byId.get("opt-best-team").innerHTML, /Lv\.100 R5 ★/);
  assert.match(lootEl.innerHTML, /整批 4 队/);
  const liveBatch = [...window._caveBatchCache.values()].at(-1).batchRes;
  const liveIds = liveBatch.squads.flatMap((sq) => sq.squad.map((sp) => sp.id));
  assert.equal(new Set(liveIds).size, 12, "Live full-dex 4 squads must have 12 distinct species");

  // Clicking a single-theme pill switches cleanly back to single-theme mode
  const fakeSingleVolc = { dataset: { caveTarget: "volcanic" }, closest: (s) => (s === "[data-cave-target]" ? fakeSingleVolc : null) };
  ctrlEl.dispatchEvent({ type: "click", target: fakeSingleVolc });
  assert.equal(targetEl.value, "volcanic");
  assert.equal(multiEl.hidden, true, "Single-theme live mode should hide multi-squad grid");
  assert.match(byId.get("opt-summary").innerHTML, /熔岩洞窟|火山/);
});

test("Underground Cave live save-synced bay lifecycle: active mining -> bay returns -> auto-replan + transparent matchup chips", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;

  const todayParis = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(Date.now());
  const nowMs = Date.now();

  const miningMons = [
    { id: 384, uid: "mine_ray", level: 100, rank: 4, shiny: true, reg: "hoenn" },
    { id: 249, uid: "mine_lug", level: 100, rank: 4, shiny: false, reg: "johto" },
    { id: 250, uid: "mine_hooh", level: 100, rank: 4, shiny: false, reg: "johto" }
  ];
  const basePcMons = [
    // 3 already-used mons today (must be excluded in Step 1 AND Step 2)
    { id: 382, uid: "used_kyo", level: 100, rank: 5, shiny: true, reg: "hoenn" },
    { id: 150, uid: "used_m2", level: 100, rank: 5, shiny: true, reg: "kanto" },
    { id: 74451, uid: "used_mgarch", level: 100, rank: 5, shiny: true, reg: "sinnoh" },
    // Available strong roster for idle & next-wave optimization
    { id: 64602, uid: "pc_wkyu", level: 100, rank: 4, shiny: false, reg: "unova" },
    { id: 644, uid: "pc_zek_norm", level: 100, rank: 4, shiny: false, reg: "unova" },
    { id: 483, uid: "pc_dia", level: 100, rank: 4, shiny: false, reg: "sinnoh" },
    { id: 484, uid: "pc_pal", level: 100, rank: 4, shiny: false, reg: "sinnoh" },
    { id: 383, uid: "pc_grd", level: 100, rank: 4, shiny: false, reg: "hoenn" },
    { id: 248, uid: "pc_ttar", level: 100, rank: 4, shiny: false, reg: "johto" },
    { id: 376, uid: "pc_meta", level: 100, rank: 4, shiny: false, reg: "hoenn" },
    { id: 445, uid: "pc_garch", level: 100, rank: 4, shiny: false, reg: "sinnoh" },
    { id: 635, uid: "pc_hyd", level: 100, rank: 4, shiny: false, reg: "unova" },
    { id: 637, uid: "pc_volc", level: 100, rank: 4, shiny: false, reg: "unova" },
    { id: 149, uid: "pc_dnite", level: 100, rank: 3, shiny: false, reg: "kanto" },
    { id: 373, uid: "pc_sala", level: 100, rank: 3, shiny: false, reg: "hoenn" },
    { id: 130, uid: "pc_gyara", level: 100, rank: 3, shiny: false, reg: "kanto" },
    { id: 212, uid: "pc_sciz", level: 100, rank: 3, shiny: false, reg: "johto" },
    { id: 464, uid: "pc_rhy", level: 100, rank: 3, shiny: false, reg: "sinnoh" }
  ];

  // STEP 1: Bay 0 active (galleries -> tunnels, 3 mons mining, next[0] = volcanic) + Bay 1 idle (next[1] = flooded) + 3 mons in under.used
  const saveStep1 = {
    trainer: { name: "LiveBayTester", tag: "2026" },
    money: 900000,
    stats: { playMs: 7200000 },
    dex: { 644: { caught: 2, shiny: 1 }, 64602: { caught: 1 }, 483: { caught: 1 }, 384: { caught: 1, shiny: 1 } },
    mons: basePcMons.map((m) => ({ ...m })),
    pension: {
      mons: [
        { mon: { id: 644, uid: "pen_zek_shiny", level: 100, rank: 5, shiny: true, reg: "unova" }, candy: 8 }
      ]
    },
    team: ["pc_wkyu", "pc_zek_norm", "pc_dia"],
    adv: { badges: ["Maître", "Maître Johto", "Maître Hoenn", "Maître Sinnoh", "Maître Unys", "Maître Kalos"] },
    under: {
      best: 160,
      extra: 1, // 2 unlocked bays (Bay 0 & Bay 1)
      day: todayParis,
      sent: 2,
      used: { used_kyo: 1, used_m2: 1, used_mgarch: 1 },
      next: { "0": "volcanic", "1": "flooded" },
      plates: { water: 1 },
      slots: [
        {
          theme: "galleries",
          bay: 0,
          from: 100,
          start: nowMs - 600000,
          end: nowMs + 900000,
          mons: miningMons.map((m) => ({ ...m }))
        }
      ]
    }
  };

  api.applySaveText(JSON.stringify(saveStep1), { source: "userscript", live: true }, true, false, true);
  api.switchWorkspace("optimizer", "cave", false);

  const targetEl = byId.get("opt-target");
  const ctrlEl = byId.get("opt-cave-controls");
  const multiEl = byId.get("opt-cave-multisquad");
  const lootEl = byId.get("opt-cave-loot");
  const teamEl = byId.get("opt-best-team");
  const cmpEl = byId.get("opt-cave-compare");

  assert.equal(targetEl.value, "live_bays", "Must default to live_bays when save has underNext / underActiveSlots");
  assert.match(ctrlEl.innerHTML, /📡 实机槽位实况续配/);
  assert.match(ctrlEl.innerHTML, /🎯 自由跨主题联排/);
  assert.match(ctrlEl.innerHTML, /⏭️ 预演：收完当前在洞队伍后的下一批续配/);
  assert.match(ctrlEl.innerHTML, /🔄 刷新存档续配/);

  // Verify Bay 0 (active mining tunnels) & Bay 1 (idle flooded) cards render cleanly
  const multiHtml1 = multiEl.innerHTML;
  assert.equal((multiHtml1.match(/data-cave-live-bay="/g) || []).length, 2, "Must render exactly 2 bay cards (Bay 0 & Bay 1)");
  assert.equal((multiHtml1.match(/data-cave-bay-state="active"/g) || []).length, 1, "Bay 0 must be active");
  assert.equal((multiHtml1.match(/data-cave-bay-state="idle"/g) || []).length, 1, "Bay 1 must be idle");
  assert.match(multiHtml1, /⛏️ 挖矿中/);
  assert.match(multiHtml1, /🟢 空闲待派/);
  assert.match(multiHtml1, /data-cave-countdown-end="/);
  assert.match(multiHtml1, /烈空坐 ★/);
  assert.match(multiHtml1, /洛奇亚/);
  assert.match(multiHtml1, /凤王/);
  assert.match(multiHtml1, /本槽下波排队主题：<strong>火山/);
  assert.match(multiHtml1, /预计带回/);
  assert.match(multiHtml1, /cave-mu-chip/, "Squad cards must display transparent matchup chips");

  // Inspect live bays solver snapshot for Step 1: zero banned/duplicate UIDs!
  const snap1 = window._caveLiveBaysLast;
  assert.ok(snap1, "Live bays snapshot should be populated");
  const step1Banned = new Set(["used_kyo", "used_m2", "used_mgarch", "mine_ray", "mine_lug", "mine_hooh", "pen_zek_shiny"]);
  const bay1Sq = snap1.dispatchByBay.get(1);
  const bay0NextSq = snap1.nextWaveByBay.get(0);
  assert.ok(bay1Sq && bay1Sq.theme === "flooded" && bay1Sq.squad.length === 3, "Bay 1 idle squad must solve flooded with 3 mons");
  assert.ok(bay0NextSq && bay0NextSq.theme === "volcanic" && bay0NextSq.squad.length === 3, "Bay 0 next-wave preview must solve volcanic with 3 mons");
  const step1CombinedUids = [
    ...bay1Sq.squad.map((sp) => sp.uid),
    ...bay0NextSq.squad.map((sp) => sp.uid)
  ];
  assert.equal(new Set(step1CombinedUids).size, 6, "Bay 1 idle + Bay 0 next-wave preview must have 6/6 strictly unique UIDs");
  for (const uid of step1CombinedUids) {
    assert.ok(!step1Banned.has(uid), `UID ${uid} (used/mining/pension) must be excluded in Step 1`);
  }

  // Detail cards for default inspected Bay 1 (flooded) must show transparent matchup banner & no pension badge leak on normal Zekrom
  assert.match(teamEl.innerHTML, /对【水淹】属性防御与推荐依据/);
  assert.match(teamEl.innerHTML, /cave-mu-banner/);
  if (bay1Sq.squad.some((sp) => sp.uid === "pc_zek_norm")) {
    assert.ok(!teamEl.innerHTML.includes("培育中"), "PC Normal Zekrom in Bay 1 must NOT leak shiny pension 培育中 badge");
  }

  // Click Bay 0 active card -> details switch to active mining squad & show next-wave summary
  const fakeBay0Click = { dataset: { caveLiveBay: "0" }, closest: (s) => (s === "[data-cave-live-bay]" ? fakeBay0Click : null) };
  multiEl.dispatchEvent({ type: "click", target: fakeBay0Click });
  assert.equal(api.getState().caveLiveInspectBay, 0);
  assert.match(teamEl.innerHTML, /槽 #1（⛏️ 在洞挖矿中）→ 隧道/);
  assert.match(teamEl.innerHTML, /对【隧道】属性防御与推荐依据/);
  assert.match(teamEl.innerHTML, /本槽收完后下波推荐/);

  // Toggle next-wave preview ON -> jointly solves both Bay 0 (volcanic) and Bay 1 (flooded) excluding used + mining
  const fakePreviewBtn = { dataset: { caveLivePreview: "1" }, closest: (s) => (s === "[data-cave-live-preview]" ? fakePreviewBtn : null) };
  ctrlEl.dispatchEvent({ type: "click", target: fakePreviewBtn });
  assert.equal(api.getState().caveLivePreviewNext, true);
  assert.equal((multiEl.innerHTML.match(/data-cave-bay-state="preview"/g) || []).length, 2, "Preview mode must render both bays as next-wave previews");
  const prevSnap = window._caveLiveBaysLast;
  const prevUids = [...prevSnap.dispatchByBay.get(0).squad, ...prevSnap.dispatchByBay.get(1).squad].map((sp) => sp.uid);
  assert.equal(new Set(prevUids).size, 6, "Next-wave preview must assign 6 unique UIDs across Bay 0 & Bay 1");
  for (const uid of prevUids) assert.ok(!step1Banned.has(uid), `Preview UID ${uid} must exclude used & mining mons`);

  // Toggle preview back OFF
  ctrlEl.dispatchEvent({ type: "click", target: fakePreviewBtn });
  assert.equal(api.getState().caveLivePreviewNext, false);

  // Completed active bay (end in the past) must display ✅ 已完成可收取
  const saveReadyClaim = JSON.parse(JSON.stringify(saveStep1));
  saveReadyClaim.under.slots[0].end = nowMs - 5000;
  api.applySaveText(JSON.stringify(saveReadyClaim), { source: "userscript", live: true }, true, false, true);
  assert.match(multiEl.innerHTML, /✅ 已完成可收取/);

  // STEP 2: Bay 0 finishes & returns! Its 3 mons move back into save.mons AND into under.used; Bay 0 becomes idle with next[0]="volcanic"
  const saveStep2 = {
    ...saveStep1,
    mons: [...basePcMons.map((m) => ({ ...m })), ...miningMons.map((m) => ({ ...m }))],
    under: {
      best: 165,
      extra: 1,
      day: todayParis,
      sent: 3,
      used: {
        used_kyo: 1,
        used_m2: 1,
        used_mgarch: 1,
        mine_ray: 1,
        mine_lug: 1,
        mine_hooh: 1
      },
      next: { "0": "volcanic", "1": "flooded" },
      plates: { water: 1 },
      slots: []
    }
  };
  api.applySaveText(JSON.stringify(saveStep2), { source: "userscript", live: true }, true, false, true);

  assert.equal(targetEl.value, "live_bays", "Save refresh must stay on live_bays");
  const multiHtml2 = multiEl.innerHTML;
  assert.equal((multiHtml2.match(/data-cave-bay-state="active"/g) || []).length, 0, "Bay 0 must no longer be active after returning");
  assert.equal((multiHtml2.match(/data-cave-bay-state="idle"/g) || []).length, 2, "Both Bay 0 & Bay 1 must now be idle ready to dispatch");
  assert.match(ctrlEl.innerHTML, /已排除今日冷却 \(6 只\)/);
  assert.match(lootEl.innerHTML, /待派 2 槽/);

  const snap2 = window._caveLiveBaysLast;
  const s2Bay0 = snap2.dispatchByBay.get(0);
  const s2Bay1 = snap2.dispatchByBay.get(1);
  assert.ok(s2Bay0 && s2Bay0.theme === "volcanic" && s2Bay0.squad.length === 3, "Bay 0 must auto-plan brand-new optimal volcanic team");
  assert.ok(s2Bay1 && s2Bay1.theme === "flooded" && s2Bay1.squad.length === 3, "Bay 1 must jointly optimize flooded team");
  const step2AllUids = [...s2Bay0.squad, ...s2Bay1.squad].map((sp) => sp.uid);
  assert.equal(new Set(step2AllUids).size, 6, "Step 2 Bay 0 + Bay 1 must have 6/6 strictly unique UIDs");
  for (const uid of step2AllUids) {
    assert.ok(!step1Banned.has(uid), `Step 2 UID ${uid} must exclude all 6 used/returning mons + pension mon`);
  }
  assert.doesNotMatch(multiHtml2 + lootEl.innerHTML + teamEl.innerHTML, /\bNaN\b|\bundefined\b/);

  // STEP 3: Redundant bottom #opt-cave-compare is retired; 1-click handoff jumps cleanly into custom_sim with exact squad & theme
  assert.equal(cmpEl.hidden, true, "Old bottom #opt-cave-compare drawer should remain hidden");
  assert.match(teamEl.innerHTML, /🔬 载入此队去自选预测微调/);
  const fakeHandoffBtn = { dataset: { caveLoadCustom: "inspected" }, closest: (s) => (s === "[data-cave-load-custom]" ? fakeHandoffBtn : null) };
  teamEl.dispatchEvent({ type: "click", target: fakeHandoffBtn });
  assert.equal(targetEl.value, "custom_sim", "1-click handoff must switch #opt-target to custom_sim");
  assert.equal(api.getState().caveCustomSource, "save", "Handoff from live_bays must load into Save Mode");
  assert.equal(api.getState().caveCustomTheme, "volcanic", "Handoff from inspected Bay 0 must preserve exact theme volcanic");
  assert.ok(window._caveCustomLast?.pred?.valid, "Handoff into custom_sim must immediately run a valid prediction");
});

test("Underground Cave Custom Squad Predictor (custom_sim): full-dex tuning, search filter, legality warnings, save mode & cross-mode handoffs", () => {
  const { window, byId } = bootAppSandbox("#optimizer/cave");
  const api = window.__POKECATCH_UI_API;

  const targetEl = byId.get("opt-target");
  const fromEl = byId.get("opt-cave-from");
  const ctrlEl = byId.get("opt-cave-controls");
  const sumEl = byId.get("opt-summary");
  const diagEl = byId.get("opt-cave-custom-diag");
  const lootEl = byId.get("opt-cave-loot");
  const teamEl = byId.get("opt-best-team");

  const mkTarget = (dataset, extra = {}) => {
    const obj = {
      dataset,
      ...extra,
      closest: (sel) => {
        const m = sel.match(/^\[data-([a-z0-9-]+)\]$/);
        if (!m) return null;
        const camel = m[1].replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        return camel in dataset ? obj : null;
      }
    };
    return obj;
  };

  // 1) Entry points: #opt-target option + top mode strip pill
  assert.ok(
    targetEl.options.some((o) => o.value === "custom_sim"),
    "#opt-target cave options must include custom_sim"
  );
  assert.match(ctrlEl.innerHTML, /data-cave-target="custom_sim"/, "Top mode strip must render 🔬 自选配队预测 mode pill");
  assert.match(ctrlEl.innerHTML, /🔬 自选配队预测/);

  // Click mode pill -> enters custom_sim in Full-Dex mode (no save imported yet)
  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveTarget: "custom_sim" }) });
  assert.equal(targetEl.value, "custom_sim");
  assert.equal(api.getState().caveCustomTheme, "flooded");
  assert.equal(api.getState().caveCustomRuns, 50);

  // Default flooded 3-dragon squad [64602, 644, 483] Lv.100 R5★ +20% runs immediately
  const dragonsSnap = window._caveCustomLast;
  assert.ok(dragonsSnap?.pred?.valid, "Initial custom_sim flooded prediction must be valid");
  assert.ok(dragonsSnap.pred.avgFloorExact >= 360, `Expected flooded dragons >=360F, got ${dragonsSnap.pred.avgFloorExact}`);
  assert.ok(dragonsSnap.pred.milestones.length >= 4, "Milestones must be populated");
  for (let i = 1; i < dragonsSnap.pred.milestones.length; i++) {
    assert.ok(dragonsSnap.pred.milestones[i].pct <= dragonsSnap.pred.milestones[i - 1].pct, "Milestone pct must be monotonic");
  }
  assert.ok(dragonsSnap.pred.comparison?.sim?.valid, "CRN comparison against optimal squad must be active by default");

  // Verify Top 4 KPIs, Milestone bars, Top 5 killers, Brought-back loot, Rich cards
  assert.match(sumEl.innerHTML, /预测平均到达层数/);
  assert.match(sumEl.innerHTML, /稳定区间 P25–P75/);
  assert.match(sumEl.innerHTML, /单趟预计带回等效碎片/);
  assert.match(sumEl.innerHTML, /翻车归因统计/);
  assert.match(sumEl.innerHTML, /同种子对照/);
  assert.equal(diagEl.hidden, false);
  assert.match(diagEl.innerHTML, /cave-milestone-grid/);
  assert.match(diagEl.innerHTML, /cave-killer-strip/);
  assert.match(diagEl.innerHTML, /同种子对照/);
  assert.equal(lootEl.hidden, false);
  assert.match(lootEl.innerHTML, /自选配队 · 水淹/);
  assert.match(teamEl.innerHTML, /焰白酋雷姆/);
  assert.match(teamEl.innerHTML, /捷克罗姆/);
  assert.match(teamEl.innerHTML, /帝牙卢卡/);
  assert.match(teamEl.innerHTML, /cave-mu-banner/);

  // 2) Search filter in slot 1 ("烈咬") -> quick-pick 超级烈咬陆鲨 (74451) -> lower floor + 4×弱冰 + Guard killers
  ctrlEl.dispatchEvent({ type: "input", target: mkTarget({ caveCustomSearch: "1" }, { value: "烈咬" }) });
  assert.match(ctrlEl.innerHTML, /data-cave-custom-pick-val="74451"/, "Searching 烈咬 must surface 超级烈咬陆鲨 quick-pick chip");
  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveCustomPickSlot: "1", caveCustomPickVal: "74451" }) });

  const garchompSnap = window._caveCustomLast;
  assert.ok(garchompSnap?.pred?.valid);
  assert.ok(
    garchompSnap.pred.avgFloorExact < dragonsSnap.pred.avgFloorExact - 3,
    `Swapping Zekrom -> Mega Garchomp should drop flooded floor (${garchompSnap.pred.avgFloorExact} vs ${dragonsSnap.pred.avgFloorExact})`
  );
  assert.match(teamEl.innerHTML, /超级烈咬陆鲨/);
  assert.match(teamEl.innerHTML, /4×弱冰/);
  assert.ok(garchompSnap.pred.wipeStats.topKillers.length > 0, "Top killers must list wipe threats");
  assert.match(diagEl.innerHTML, /守卫 2×|野怪/);

  // 3) Custom Lv / R / Shiny / Taste inline controls in Full-Dex mode
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomLv: "0" }, { value: "75" }) });
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomRank: "0" }, { value: "0" }) });
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomShiny: "0" }, { checked: false }) });
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomTaste: "0" }, { value: "" }) });
  const weakenedSlot0 = api.getState().caveCustomSlots[0];
  assert.equal(weakenedSlot0.level, 75);
  assert.equal(weakenedSlot0.rank, 0);
  assert.equal(weakenedSlot0.shiny, false);
  assert.equal(weakenedSlot0.tasteStat, "");
  assert.ok(
    window._caveCustomLast.pred.avgFloorExact < garchompSnap.pred.avgFloorExact,
    "Lowering slot 0 to Lv.75 R0 non-shiny no-taste must lower predicted floor"
  );

  // 4) Limited forms with noShiny cannot be configured as shiny.
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomSelect: "2" }, { value: "90125" }) });
  assert.equal(api.getState().caveCustomSlots[2].id, 90125);
  assert.equal(api.getState().caveCustomSlots[2].shiny, false);
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomSelect: "2" }, { value: "90225" }) });
  assert.equal(api.getState().caveCustomSlots[2].shiny, false, "#90225 must force shiny=false");
  assert.match(ctrlEl.innerHTML, /不可闪光/);

  // 5) Legality warning: 暗黑酋雷姆 (64601) + 焰白酋雷姆 (64602) single-form conflict
  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveCustomQuick: "flooded_dragons" }) });
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomSelect: "1" }, { value: "64601" }) });
  assert.equal(window._caveCustomLast.pred.legality.valid, false, "64601 + 64602 must fail legality check");
  assert.equal(window._caveCustomLast.pred.valid, true, "Conflict squad must still simulate");
  assert.match(ctrlEl.innerHTML, /data-cave-legality-banner="1"/);
  assert.match(ctrlEl.innerHTML, /646/);

  // 6) Precision (30 / 100 runs) + #opt-cave-from sync
  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveCustomRuns: "30" }) });
  assert.equal(api.getState().caveCustomRuns, 30);
  assert.equal(window._caveCustomLast.pred.runs, 30);
  fromEl.value = "100";
  fromEl.dispatchEvent({ type: "change", target: fromEl });
  assert.equal(window._caveCustomLast.fromFloor, 100, "#opt-cave-from change must sync into custom_sim");

  // 7) Clear all 3 slots -> clean empty state (no NaN / undefined)
  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveCustomQuick: "clear" }) });
  assert.equal(window._caveCustomLast.pred.valid, false);
  assert.equal(diagEl.hidden, true);
  assert.equal(lootEl.hidden, true);
  assert.doesNotMatch(sumEl.innerHTML + teamEl.innerHTML + ctrlEl.innerHTML, /\bNaN\b|\bundefined\b/);

  // 8) Save Mode: normal vs shiny separation, busy badges (⛏️挖矿中 / 🥚培育中 / 今日已派), duplicate UID warning, active_save quick-fill
  const todayParis = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(Date.now());
  const nowMs = Date.now();
  const testSave = {
    trainer: { name: "SandboxSave", tag: "7777" },
    money: 500000,
    stats: { playMs: 3600000 },
    dex: { 644: { caught: 2, shiny: 1 }, 64602: { caught: 1 }, 483: { caught: 1 }, 384: { caught: 1, shiny: 1 }, 382: { caught: 1 } },
    mons: [
      { id: 64602, uid: "sv_wkyu", level: 100, rank: 4, shiny: false, reg: "unova", taste: { up: { spa: 25 }, h: "atk" } },
      { id: 644, uid: "sv_zek_norm", level: 100, rank: 4, shiny: false, reg: "unova", taste: { up: { atk: 25 } } },
      { id: 483, uid: "sv_dia", level: 100, rank: 3, shiny: false, reg: "sinnoh" },
      { id: 382, uid: "sv_used_kyo", level: 100, rank: 4, shiny: true, reg: "hoenn" },
      { id: 383, uid: "sv_grd", level: 100, rank: 4, shiny: false, reg: "hoenn" },
      { id: 248, uid: "sv_ttar", level: 100, rank: 3, shiny: false, reg: "johto" }
    ],
    pension: {
      mons: [
        { mon: { id: 644, uid: "sv_pen_zek_shiny", level: 100, rank: 5, shiny: true, reg: "unova", taste: { up: { atk: 25 } } }, candy: 5 }
      ]
    },
    team: ["sv_wkyu", "sv_zek_norm", "sv_dia"],
    adv: { badges: ["Maître", "Maître Johto", "Maître Hoenn", "Maître Sinnoh", "Maître Unys", "Maître Kalos"] },
    under: {
      best: 150,
      extra: 1,
      day: todayParis,
      sent: 1,
      used: { sv_used_kyo: 1 },
      next: { "0": "volcanic", "1": "flooded" },
      slots: [
        {
          theme: "volcanic",
          bay: 0,
          from: 100,
          start: nowMs - 300000,
          end: nowMs + 600000,
          mons: [
            { id: 384, uid: "sv_mine_ray", level: 100, rank: 4, shiny: true, reg: "hoenn" },
            { id: 249, uid: "sv_mine_lug", level: 100, rank: 3, shiny: false, reg: "johto" },
            { id: 250, uid: "sv_mine_hooh", level: 100, rank: 3, shiny: false, reg: "johto" }
          ]
        }
      ]
    }
  };
  api.applySaveText(JSON.stringify(testSave), { source: "file" }, true, false, true);
  // Switch into custom_sim and Save source
  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveTarget: "custom_sim" }) });
  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveCustomSource: "save" }) });
  assert.equal(api.getState().caveCustomSource, "save");
  // Verify picker includes BOTH normal Zekrom & shiny pension Zekrom separately, plus busy badges (挖矿中 / 培育中 / 今日已派)
  assert.match(ctrlEl.innerHTML, /uid:sv_zek_norm/);
  assert.match(ctrlEl.innerHTML, /uid:sv_pen_zek_shiny/);
  assert.match(ctrlEl.innerHTML, /⛏️挖矿中/);
  assert.match(ctrlEl.innerHTML, /🥚培育中/);
  assert.match(ctrlEl.innerHTML, /今日已派/);

  // Pick PC normal Zekrom + White Kyurem + Dialga -> NO 培育中 leakage onto PC normal Zekrom!
  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveCustomTheme: "flooded" }) });
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomSelect: "0" }, { value: "uid:sv_wkyu" }) });
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomSelect: "1" }, { value: "uid:sv_zek_norm" }) });
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomSelect: "2" }, { value: "uid:sv_dia" }) });
  assert.ok(!teamEl.innerHTML.includes("培育中"), "Normal PC Zekrom must NOT leak shiny pension 培育中 badge");
  assert.match(ctrlEl.innerHTML, /涩\+20%/, "Real save taste must be displayed on save slot");

  // Pick pension shiny Zekrom in slot 1 alongside PC normal Zekrom in slot 2 -> 100% LEGAL under v0.6.292 beingOf!
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomSelect: "1" }, { value: "uid:sv_pen_zek_shiny" }) });
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomSelect: "2" }, { value: "uid:sv_zek_norm" }) });
  assert.match(teamEl.innerHTML, /培育中/);
  assert.ok(window._caveCustomLast.pred.valid);
  assert.equal(window._caveCustomLast.pred.legality.valid, true, "Shiny Zekrom + Normal Zekrom must be legal together in Underground Cave");
  assert.equal(window._caveCustomLast.pred.legality.warnings.length, 0);
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomSelect: "2" }, { value: "uid:sv_dia" }) });

  // Duplicate UID check: pick uid:sv_wkyu in slot 1 as well -> legality warning banner
  ctrlEl.dispatchEvent({ type: "change", target: mkTarget({ caveCustomSelect: "1" }, { value: "uid:sv_wkyu" }) });
  assert.equal(window._caveCustomLast.pred.legality.valid, false, "Duplicate save UID must trigger legality warning");
  assert.match(ctrlEl.innerHTML, /重复个体/);

  // Quick-fill: 📥 载入存档在洞队
  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveCustomQuick: "active_save" }) });
  assert.equal(api.getState().caveCustomTheme, "volcanic");
  assert.equal(api.getState().caveCustomSlots[0].uid, "sv_mine_ray");

  // 9) Cross-mode handoff from single theme (volcanic) & auto_batch
  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveTarget: "volcanic" }) });
  assert.match(teamEl.innerHTML, /🔬 载入此队去自选预测微调/);
  teamEl.dispatchEvent({ type: "click", target: mkTarget({ caveLoadCustom: "inspected" }) });
  assert.equal(targetEl.value, "custom_sim");
  assert.equal(api.getState().caveCustomTheme, "volcanic");

  ctrlEl.dispatchEvent({ type: "click", target: mkTarget({ caveTarget: "auto_batch" }) });
  assert.match(teamEl.innerHTML, /🔬 载入此队去自选预测微调/);
  teamEl.dispatchEvent({ type: "click", target: mkTarget({ caveLoadCustom: "inspected" }) });
  assert.equal(targetEl.value, "custom_sim");
  assert.ok(window._caveCustomLast?.pred?.valid);
  assert.doesNotMatch(sumEl.innerHTML + diagEl.innerHTML + lootEl.innerHTML + teamEl.innerHTML + ctrlEl.innerHTML, /\bNaN\b|\bundefined\b/);
});

test("Standalone Underground Cave top-level nav (#cave) separates chrome cleanly from 公式配队 and verifies Shiny+Normal Zekrom legality across modes", () => {
  const { window, document, byId } = bootAppSandbox("#cave");
  const api = window.__POKECATCH_UI_API;
  const wsTabs = document.querySelectorAll(".ws-tab");
  const caveTab = wsTabs.find((t) => t.dataset.ws === "cave");
  const optTab = wsTabs.find((t) => t.dataset.ws === "optimizer");

  // 1) Initial #cave hash activates standalone 地下洞窟 sidebar tab & hides 公式配队 sub-tabs
  assert.ok(caveTab && optTab, "Sidebar must contain both cave and optimizer top-level tabs");
  assert.equal(caveTab.classList.contains("is-active"), true);
  assert.equal(caveTab.getAttribute("aria-selected"), "true");
  assert.equal(optTab.classList.contains("is-active"), false);
  assert.equal(byId.get("view-optimizer").hidden, false);
  assert.equal(byId.get("view-optimizer").dataset.optView, "cave");
  assert.equal(byId.get("opt-mode-tabs").hidden, true);
  assert.equal(byId.get("opt-night-pill").hidden, true);
  assert.equal(byId.get("opt-status-pill").hidden, true);
  assert.equal(byId.get("opt-view-kicker").textContent, "Underground Expedition");
  assert.match(byId.get("opt-view-title").textContent, /地下洞窟/);
  assert.equal(api.getState().activeOptMode, "cave");

  // 2) Switching to 公式配队 restores optimizer chrome & switches away from cave to boss
  api.switchWorkspace("optimizer");
  assert.equal(optTab.classList.contains("is-active"), true);
  assert.equal(caveTab.classList.contains("is-active"), false);
  assert.equal(byId.get("opt-mode-tabs").hidden, false);
  assert.equal(byId.get("opt-night-pill").hidden, false);
  assert.equal(byId.get("opt-status-pill").hidden, false);
  assert.equal(byId.get("view-optimizer").dataset.optView, "optimizer");
  assert.equal(byId.get("opt-view-title").textContent, "配队与战斗模拟");
  assert.equal(api.getState().activeOptMode, "boss");
  assert.equal(window.location.hash, "#optimizer");

  // Remember last non-cave mode (e.g. candy) when hopping to cave and back
  api.switchWorkspace("optimizer", "candy");
  assert.equal(api.getState().activeOptMode, "candy");
  api.switchWorkspace("cave");
  assert.equal(api.getState().activeOptMode, "cave");
  assert.equal(caveTab.classList.contains("is-active"), true);
  assert.equal(window.location.hash, "#cave");
  api.switchWorkspace("optimizer");
  assert.equal(api.getState().activeOptMode, "candy", "Returning to 公式配队 from 地下洞窟 should restore last non-cave mode");

  // 3) Global search cave theme click jumps straight into standalone 地下洞窟 nav tab
  const floodedMatch = api.buildSearchMatches("水淹").find((r) => r.badge === "地下洞窟");
  assert.ok(floodedMatch);
  floodedMatch.action();
  assert.equal(caveTab.classList.contains("is-active"), true);
  assert.equal(byId.get("opt-target").value, "flooded");
  assert.equal(window.location.hash, "#cave");

  // 4) Legacy #optimizer/cave route also activates standalone 地下洞窟 nav tab
  window.location.hash = "#overview";
  api.applyHashRoute();
  window.location.hash = "#optimizer/cave";
  api.applyHashRoute();
  assert.equal(caveTab.classList.contains("is-active"), true);
  assert.equal(byId.get("opt-mode-tabs").hidden, true);
  assert.equal(api.getState().activeOptMode, "cave");

  // 5) Shiny Zekrom (#644★) + Normal Zekrom (#644) mode-by-mode legality parity
  const normalZek = { id: 644, shiny: false, uid: "zek_norm" };
  const shinyZek = { id: 644, shiny: true, uid: "zek_shiny" };
  const normalZek2 = { id: 644, shiny: false, uid: "zek_norm_2" };
  assert.equal(api.isLegalTeamMember([normalZek], shinyZek, { isElite: false }), true, "Normal Boss / Underground / Candy: Shiny+Normal Zekrom ALLOWED");
  assert.equal(api.isLegalTeamMember([normalZek], normalZek2, { isElite: false }), false, "2 Normal Zekroms BLOCKED everywhere");
  assert.equal(api.isLegalTeamMember([normalZek], shinyZek, { isElite: true }), false, "Elite Boss / Elite League: Shiny+Normal Zekrom BLOCKED");
  assert.equal(window.POKECATCH_RAID_MODEL.fits([normalZek], shinyZek), true, "World Boss / Bloc Boss: Shiny+Normal Zekrom ALLOWED");
  assert.equal(window.POKECATCH_RAID_MODEL.fits([normalZek], normalZek2), false, "World Boss / Bloc Boss: 2 Normal Zekroms BLOCKED");
});

test("All Legendaries (Mega + Regular + Special Forms) support Shiny Capture (tier 6 / Capture ✨) with exact ELITE_CHROMA math, 7-step ladder, and save win-rate", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  const SIM = window.POKECATCH_SIM_ENGINE;

  // 1) Engine exact v0.6.41 math on Mega Mewtwo Y (#71502) & Regular Mewtwo (#150)
  const squad = [
    { id: 250, level: 100, rank: 5, shiny: true, shinyBonus: 0.2, tastePct: 0.2, tasteStat: "atk" },
    { id: 589, level: 100, rank: 5, shiny: true, shinyBonus: 0.2, tastePct: 0.2, tasteStat: "atk" },
    { id: 72121, level: 100, rank: 5, shiny: true, shinyBonus: 0.2, tastePct: 0.2, tasteStat: "atk" },
    { id: 442, level: 100, rank: 5, shiny: true, shinyBonus: 0.2, tastePct: 0.2, tasteStat: "atk" },
    { id: 212, level: 100, rank: 5, shiny: true, shinyBonus: 0.2, tastePct: 0.2, tasteStat: "atk" },
    { id: 623, level: 100, rank: 5, shiny: true, shinyBonus: 0.2, tastePct: 0.2, tasteStat: "atk" }
  ];
  const simE5 = SIM.simulateBossSquad(71502, 5, squad, 40);
  const simChroma = SIM.simulateBossSquad(71502, 6, squad, 40);
  assert.equal(simE5.bossHp, 24270, "Mega Mewtwo Y Elite V exact HP must be 24,270");
  assert.equal(simE5.bossStats.spe, 573, "Mega Mewtwo Y Elite V exact Spe must be 573");
  assert.equal(simE5.bossStats.spa, 790);
  assert.equal(simChroma.chroma, true);
  assert.equal(simChroma.bossHp, 21825, "Mega Mewtwo Y Shiny Capture exact HP must be 21,825 (v0.6.41 ELITE_CHROMA [0.782, 0.858])");
  assert.equal(simChroma.bossStats.spe, 659, "Mega Mewtwo Y Shiny Capture exact Spe must be 659 (+15%)");
  assert.equal(simChroma.bossStats.spa, 909, "Mega Mewtwo Y Shiny Capture exact SpA must be 909 (+15%)");
  assert.equal(simChroma.winRate, 100);

  // Regular Legendary (#150 Mewtwo) DOES apply ELITE_CHROMA[150] = [0.792, 0.861] + shiny +15%
  const mE5 = SIM.simulateBossSquad(150, 5, squad, 20);
  const mChroma = SIM.simulateBossSquad(150, 6, squad, 20);
  assert.ok(mChroma.bossHp < mE5.bossHp, "Regular Mewtwo chroma applies ELITE_CHROMA 0.792 HP adj (0.792 * 1.15 = 0.9108x)");
  assert.ok(mChroma.bossStats.spe > mE5.bossStats.spe, "Regular Mewtwo chroma still gets +15% speed");

  // 2) UI: Mega Raid Boss (#71502) shows 7-step ladder with ★ 异色抓取 (data-tier-step="6") & fixes Elite V subtext
  api.switchWorkspace("optimizer", "boss", false);
  byId.get("opt-pool").value = "live";
  byId.get("opt-target").value = "71502";
  byId.get("opt-boss-tier").value = "6";
  api.renderOptimizer();

  const testedHtml = byId.get("opt-tested-tiers").innerHTML;
  const sumHtml = byId.get("opt-summary").innerHTML;
  const teamHtml = byId.get("opt-best-team").innerHTML;
  const notesHtml = byId.get("opt-bottom-notes").innerHTML;

  assert.match(testedHtml, /tier-ladder-strip has-chroma/);
  assert.match(testedHtml, /data-tier-step="6"/);
  assert.match(testedHtml, /★ 异色抓取/);
  assert.match(testedHtml, /敌 R5 ★/);
  assert.match(testedHtml, /×2\.31 · 1%闪捕/);
  assert.match(testedHtml, /data-tier-step="5"[\s\S]*?<span class="tier-step-sub">×2\.01 · 至尊宝石<\/span>/, "Mega Raid Elite V should display 至尊宝石 (separate from tier 6 异色抓取)");
  assert.match(testedHtml, /data-chroma-farm="1"/, "Shiny Capture farming recommendation banner must render");
  assert.match(testedHtml, /24,270 → 21,825 HP/, "Banner must compare Elite V HP vs Shiny Capture exact v0.6.41 HP");
  assert.match(testedHtml, /573 → 659/, "Banner must compare Elite V Speed vs Shiny Capture exact Speed");
  assert.match(testedHtml, /(较精英 V 自动换阵|沿用精英 V 阵容)/, "Banner must report squad comparison vs Elite V");
  assert.doesNotMatch(testedHtml, /最脆位为[\s\S]*?存活 100%/, "Must never call a 100%-survival mon the most fragile slot");
  assert.match(sumHtml, /★ ×2\.31/);
  assert.match(sumHtml, /21,825 HP/);
  assert.match(sumHtml, /速度 659/);
  assert.match(notesHtml, /超级团体战 · 异色抓取实机机制（v0\.6\.422）/);
  assert.match(notesHtml, /普通与异色各自累计失败满 250 次后，下一次起每次 \+0\.1%/);
  assert.match(notesHtml, /血量 ×0\.782 \/ 威力 ×0\.858/, "Mega Raid notes must show exact v0.6.41 ELITE_CHROMA multiplier");
  assert.doesNotMatch(testedHtml + sumHtml + teamHtml + notesHtml, /\bNaN\b|\bundefined\b/);

  // 3) Save mode also computes live save win rate on tier 6 and keeps legality
  const saveForMega = {
    trainer: { name: "MegaChromaTester", tag: "7777" },
    money: 50000,
    stats: { playMs: 7200000 },
    mons: [
      { id: 250, uid: "m1", level: 100, rank: 5, shiny: true, reg: "johto" },
      { id: 589, uid: "m2", level: 100, rank: 5, shiny: true, reg: "unova" },
      { id: 72121, uid: "m3", level: 100, rank: 5, shiny: true, reg: "johto" },
      { id: 442, uid: "m4", level: 100, rank: 5, shiny: true, reg: "sinnoh" },
      { id: 212, uid: "m5", level: 100, rank: 5, shiny: true, reg: "johto" },
      { id: 623, uid: "m6", level: 100, rank: 5, shiny: true, reg: "unova" }
    ],
    team: ["m1", "m2", "m3", "m4", "m5", "m6"],
    adv: { badges: ["Maître", "Maître Kalos"] }
  };
  api.applySaveText(JSON.stringify(saveForMega), { source: "file" }, false, false, true);
  byId.get("opt-pool").value = "save";
  byId.get("opt-target").value = "71502";
  byId.get("opt-boss-tier").value = "6";
  api.renderOptimizer();
  const saveTestedHtml = byId.get("opt-tested-tiers").innerHTML;
  assert.match(saveTestedHtml, /data-tier-step="6"[\s\S]*?存档 \d+% · [\d.]+回/);
  assert.match(saveTestedHtml, /data-chroma-farm="1"/);
  assert.doesNotMatch(saveTestedHtml + byId.get("opt-summary").innerHTML, /\bNaN\b|\bundefined\b/);

  // 4) Switching from Mega Raid (tier 6) to Regular Legendary (#150 Mewtwo & #382 Kyogre) keeps tier 6 active with 7-step ladder, exact ELITE_CHROMA stats, and save win rate!
  byId.get("opt-target").value = "150";
  api.renderOptimizer();
  assert.equal(byId.get("opt-boss-tier").value, "6", "Switching from Mega Raid tier 6 to regular Legendary must keep tier 6 enabled");
  const mewtwoTierHtml = byId.get("opt-tested-tiers").innerHTML;
  const mewtwoSumHtml = byId.get("opt-summary").innerHTML;
  assert.match(mewtwoTierHtml, /tier-ladder-strip has-chroma/);
  assert.match(mewtwoTierHtml, /data-tier-step="6"[\s\S]*?存档 \d+% · [\d.]+回/);
  assert.match(mewtwoTierHtml, /data-chroma-farm="1"/);
  assert.match(mewtwoTierHtml, /14,110 → 12,851 HP/, "Mewtwo banner must compare exact Elite V vs ELITE_CHROMA [0.792, 0.861] HP");
  assert.match(mewtwoTierHtml, /血量 ×0\.792 \/ 威力 ×0\.861/, "Mewtwo banner must show exact ELITE_CHROMA multiplier");
  assert.match(mewtwoSumHtml, /12,851 HP/);
  assert.match(mewtwoSumHtml, /速度 612/);
  assert.match(byId.get("opt-bottom-notes").innerHTML, /神兽区域 · 异色抓取实机机制/);

  // Special forms (hasElite: false — e.g. #38601 Deoxys Attack & #64901 Genesect Douse): tiers 1-5 disabled, tier 0 & tier 6 BOTH enabled!
  byId.get("opt-target").value = "64901";
  byId.get("opt-boss-tier").value = "6";
  api.renderOptimizer();
  assert.equal(byId.get("opt-boss-tier").value, "6", "Genesect Drive #64901 must support tier 6 ★ 异色抓取");
  const driveHtml = byId.get("opt-tested-tiers").innerHTML;
  assert.match(driveHtml, /data-tier-step="0"/);
  assert.match(driveHtml, /data-tier-step="6"[\s\S]*?存档 \d+% · [\d.]+回/);
  assert.match(driveHtml, /无独立精英/);
  assert.match(driveHtml, /血量 ×0\.807 \/ 威力 ×0\.429/);
  assert.match(byId.get("opt-bottom-notes").innerHTML, /盖诺赛克特卡带 · 异色抓取实机机制.*该卡带专属.*威力 ×0\.429/);
  byId.get("opt-target").value = "64902";
  api.renderOptimizer();
  assert.match(byId.get("opt-bottom-notes").innerHTML, /继承本体.*威力 ×0\.809/);

  // Regular Legendary cards in #gems Tab 2 also expose direct ★ 异色抓取 ↗ jump (tier 6)
  api.switchWorkspace("gems", "priority", false);
  assert.match(byId.get("gems-priority-2d").innerHTML, /data-bench-jump="boss:64602:6"/, "Regular Legendary card in #gems must expose ★ 异色抓取 jump (tier 6)");

  // 5) Quick-jump button from #mega table jumps directly to target Mega Raid boss on tier 6 (★ 异色抓取) and updates hash
  window.location.hash = "#mega";
  api.applyHashRoute();
  assert.equal(api.getState().activeSysId, "mega");
  const fakeJumpBtn = {
    dataset: { kalosOptBoss: "73841", kalosOptTier: "6" },
    closest: (sel) => (sel === "[data-kalos-opt-boss]" ? fakeJumpBtn : null)
  };
  window.document.dispatchEvent({ type: "click", target: fakeJumpBtn });
  assert.equal(api.getState().activeOptMode, "boss");
  assert.equal(byId.get("opt-target").value, "73841", "#mega ★ 异色抓取 jump must select Mega Rayquaza #73841");
  assert.equal(byId.get("opt-boss-tier").value, "6", "#mega ★ 异色抓取 jump must activate tier 6");
  assert.match(byId.get("opt-tested-tiers").innerHTML, /data-chroma-farm="1"/);
  assert.equal(window.location.hash, "#optimizer");
});

test("Mega Raid tier 6 (71502) seeds from Elite V via extraSeeds, preserves ladder parity, and renders honest chroma-farm-banner copy for 0% and >0% WR", () => {
  assert.match(APP_SRC, /model\.combat\?\.SHINY_STAT_BONUS/, "app.js must read model.combat?.SHINY_STAT_BONUS");

  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  const SIM = window.POKECATCH_SIM_ENGINE;

  const extractStepMeta = (html, step) => {
    const m = html.match(new RegExp(`data-tier-step="${step}"[\\s\\S]*?<span class="tier-step-meta[^"]*">([^<]+)<\\/span>`));
    return m ? m[1] : null;
  };

  // 1) Realistic mid-roster save for 71502: verify E5 is solved before E6 and passed via opts.extraSeeds + ladder parity
  const saveRoster = {
    trainer: { name: "ChromaSeedTester", tag: "7152" },
    money: 50000,
    stats: { playMs: 7200000 },
    mons: [
      { id: 250, uid: "c1", level: 100, rank: 5, shiny: true, reg: "johto", taste: { up: { atk: 20 } } },
      { id: 72821, uid: "c2", level: 100, rank: 5, shiny: true, reg: "hoenn", taste: { up: { spa: 20 } } },
      { id: 376, uid: "c3", level: 100, rank: 5, shiny: true, reg: "hoenn", taste: { up: { atk: 20 } } },
      { id: 248, uid: "c4", level: 100, rank: 5, shiny: true, reg: "johto", taste: { up: { atk: 20 } } },
      { id: 635, uid: "c5", level: 100, rank: 5, shiny: true, reg: "unova", taste: { up: { spa: 20 } } },
      { id: 681, uid: "c6", level: 100, rank: 5, shiny: true, reg: "kalos", taste: { up: { atk: 20 } } },
      { id: 72481, uid: "c7", level: 100, rank: 5, shiny: true, reg: "johto", taste: { up: { atk: 20 } } },
      { id: 609, uid: "c8", level: 100, rank: 5, shiny: true, reg: "unova", taste: { up: { spa: 20 } } },
      { id: 716, uid: "c9", level: 100, rank: 5, shiny: true, reg: "kalos", taste: { up: { spa: 20 } } }
    ],
    team: ["c1", "c2", "c3", "c4", "c5", "c6"],
    adv: { badges: ["Maître", "Maître Kalos"] }
  };
  api.applySaveText(JSON.stringify(saveRoster), { source: "file" }, false, false, true);
  api.switchWorkspace("optimizer", "boss", false);
  byId.get("opt-pool").value = "save";
  byId.get("opt-target").value = "71502";

  const origOpt = SIM.optimizeBossSquad;
  const origSim = SIM.simulateBossSquad;
  const optCalls = [];
  SIM.optimizeBossSquad = function wrappedOpt(bossId, tier, specs, opts) {
    const res = origOpt.call(this, bossId, tier, specs, opts);
    optCalls.push({ bossId, tier, extraSeeds: opts?.extraSeeds, res });
    return res;
  };

  window._bossOptCache?.clear();
  window._bossSaveTierCache?.clear();
  byId.get("opt-boss-tier").value = "6";
  api.renderOptimizer();

  const e5Idx = optCalls.findIndex((c) => c.bossId === 71502 && c.tier === 5);
  const e6Idx = optCalls.findIndex((c) => c.bossId === 71502 && c.tier === 6);
  assert.ok(e5Idx >= 0 && e6Idx > e5Idx, "Tier 6 must resolve Elite V (tier 5) BEFORE calling optimizeBossSquad for tier 6");
  const e5Call = optCalls[e5Idx];
  const e6Call = optCalls[e6Idx];
  assert.ok(Array.isArray(e6Call.extraSeeds) && e6Call.extraSeeds.length === 1, "Tier 6 must pass Elite V winner via opts.extraSeeds");
  assert.deepEqual(
    e6Call.extraSeeds[0].map((s) => s.id),
    e5Call.res.squad.map((s) => s.id),
    "opts.extraSeeds[0] must match Elite V winner squad"
  );

  // Ladder parity: tier 6 & tier 5 ladder cells must match identically across views (tier 6 -> tier 5 -> tier 1)
  const tier6ViewHtml = byId.get("opt-tested-tiers").innerHTML;
  const step5FromT6 = extractStepMeta(tier6ViewHtml, 5);
  const step6FromT6 = extractStepMeta(tier6ViewHtml, 6);
  assert.ok(step5FromT6 && step6FromT6, "Both tier 5 and tier 6 ladder metas must render");

  byId.get("opt-boss-tier").value = "5";
  api.renderOptimizer();
  const tier5ViewHtml = byId.get("opt-tested-tiers").innerHTML;
  assert.equal(extractStepMeta(tier5ViewHtml, 5), step5FromT6, "Tier 5 ladder cell must match exact solved Elite V stats");
  assert.equal(extractStepMeta(tier5ViewHtml, 6), step6FromT6, "Tier 6 ladder cell from Elite V view must match exact solved Chroma stats");

  // Starting fresh from Elite I must ALSO display the exact solved tier-6 & tier-5 ladder stats (never stale Elite-I squad stats)
  window._bossOptCache?.clear();
  window._bossSaveTierCache?.clear();
  byId.get("opt-boss-tier").value = "1";
  api.renderOptimizer();
  const tier1ViewHtml = byId.get("opt-tested-tiers").innerHTML;
  assert.equal(extractStepMeta(tier1ViewHtml, 5), step5FromT6, "Tier 5 ladder cell from Elite I view must match exact solved Elite V stats");
  assert.equal(extractStepMeta(tier1ViewHtml, 6), step6FromT6, "Tier 6 ladder cell from Elite I view must match exact solved Chroma stats");

  // Verify _bossSaveTierCache keys include squad signature (at least 7 colon-separated parts)
  assert.ok(window._bossSaveTierCache && window._bossSaveTierCache.size > 0);
  for (const k of window._bossSaveTierCache.keys()) {
    assert.ok(k.includes("|") || k.split(":").length >= 7, `_bossSaveTierCache key must include squad signature: ${k}`);
  }

  // 2) Honest .chroma-farm-banner copy when curWr === 0 (even when squad differs from E5) + avgBossHpLeft display
  const weakSave = {
    trainer: { name: "WeakChromaTester", tag: "0000" },
    money: 10000,
    stats: { playMs: 3600000 },
    mons: [
      { id: 250, uid: "w1", level: 70, rank: 0, shiny: false, reg: "johto" },
      { id: 72821, uid: "w2", level: 70, rank: 0, shiny: false, reg: "hoenn" },
      { id: 376, uid: "w3", level: 70, rank: 0, shiny: false, reg: "hoenn" },
      { id: 248, uid: "w4", level: 70, rank: 0, shiny: false, reg: "johto" },
      { id: 635, uid: "w5", level: 70, rank: 0, shiny: false, reg: "unova" },
      { id: 681, uid: "w6", level: 70, rank: 0, shiny: false, reg: "kalos" },
      { id: 72481, uid: "w7", level: 70, rank: 0, shiny: false, reg: "johto" },
      { id: 609, uid: "w8", level: 70, rank: 0, shiny: false, reg: "unova" }
    ],
    team: ["w1", "w2", "w3", "w4", "w5", "w6"],
    adv: { badges: ["Maître", "Maître Kalos"] }
  };
  api.applySaveText(JSON.stringify(weakSave), { source: "file" }, false, false, true);

  // Stub a 0% WR swapped-squad result with avgBossHpLeft = 0.18 (18%) to verify honest copy even when E6 != E5
  SIM.optimizeBossSquad = function mockZeroOpt(bossId, tier, specs) {
    const byIdSpec = (id) => specs.find((s) => s.id === id);
    if (tier === 5) {
      return {
        squad: [250, 72821, 376, 248, 635, 681].map(byIdSpec).filter(Boolean),
        sim: { winRate: 45, avgTurns: 24.5, avgKOs: 4.1, avgBossHpLeft: 0.08, bossHp: 32754, bossStats: { spe: 573 }, runs: 100, valid: true }
      };
    }
    return {
      squad: [250, 72481, 376, 248, 635, 609].map(byIdSpec).filter(Boolean),
      sim: { winRate: 0, avgTurns: 26.2, avgKOs: 6.0, avgBossHpLeft: 0.18, bossHp: 36045, bossStats: { spe: 630 }, runs: 100, valid: true }
    };
  };
  SIM.simulateBossSquad = function mockZeroSim(bossId, tier, squad, runs) {
    if (tier === 6) {
      return { winRate: 0, avgTurns: 24.0, avgKOs: 6.0, avgBossHpLeft: 0.25, bossHp: 36045, bossStats: { spe: 630 }, runs: runs || 100, valid: true };
    }
    return origSim.call(this, bossId, tier, squad, runs);
  };

  window._bossOptCache?.clear();
  window._bossSaveTierCache?.clear();
  byId.get("opt-pool").value = "save";
  byId.get("opt-target").value = "71502";
  byId.get("opt-boss-tier").value = "6";
  api.renderOptimizer();

  const zeroTestedHtml = byId.get("opt-tested-tiers").innerHTML;
  const zeroSumHtml = byId.get("opt-summary").innerHTML;
  assert.match(zeroTestedHtml, /当前存档暂无法击破/);
  assert.match(zeroTestedHtml, /平均剩余首领血量约 <strong>18%<\/strong>/);
  assert.match(zeroTestedHtml, /均剩血 18%/, "Efficiency & variant summary must display 均剩血 X% when WR is 0%");
  assert.match(zeroSumHtml, /均剩血 18%/, "KPI verdict badge must display 均剩血 X% when WR is 0%");
  assert.match(zeroTestedHtml, /全图鉴 R5★ 方案/);
  assert.doesNotMatch(zeroTestedHtml, /以抗住异色首领/, "0% WR must NEVER claim the swap survives shiny boss damage/HP");
  assert.doesNotMatch(zeroTestedHtml, /较精英 V 自动换阵/, "0% WR must NEVER frame a losing squad as an automatic counter-swap");
  assert.doesNotMatch(zeroTestedHtml + zeroSumHtml, /\bNaN\b|\bundefined\b/);

  // Graceful handling when avgBossHpLeft is undefined at 0% WR
  SIM.optimizeBossSquad = function mockZeroNoHpOpt(bossId, tier, specs) {
    const byIdSpec = (id) => specs.find((s) => s.id === id);
    return {
      squad: [250, 72821, 376, 248, 635, 681].map(byIdSpec).filter(Boolean),
      sim: { winRate: 0, avgTurns: 22.0, avgKOs: 6.0, bossHp: 36045, bossStats: { spe: 630 }, runs: 100, valid: true }
    };
  };
  window._bossOptCache?.clear();
  window._bossSaveTierCache?.clear();
  api.renderOptimizer();
  const zeroNoHpHtml = byId.get("opt-tested-tiers").innerHTML;
  assert.match(zeroNoHpHtml, /当前存档暂无法击破/);
  assert.doesNotMatch(zeroNoHpHtml, /以抗住异色首领/);
  assert.doesNotMatch(zeroNoHpHtml, /\bNaN\b|\bundefined\b/);

  // 3) Honest .chroma-farm-banner copy when curWr > 0:
  // 3a) Swapped squad with WR improvement over Elite V on Chroma
  SIM.optimizeBossSquad = function mockPosSwapOpt(bossId, tier, specs) {
    const byIdSpec = (id) => specs.find((s) => s.id === id);
    if (tier === 5) {
      return {
        squad: [250, 72481, 376, 248, 635, 681].map(byIdSpec).filter(Boolean),
        sim: { winRate: 92, avgTurns: 19.8, avgKOs: 1.4, avgBossHpLeft: 0.01, bossHp: 32754, bossStats: { spe: 573 }, runs: 100, valid: true }
      };
    }
    return {
      squad: [250, 72821, 376, 248, 635, 681].map(byIdSpec).filter(Boolean),
      sim: { winRate: 54, avgTurns: 25.1, avgKOs: 3.2, avgBossHpLeft: 0.06, bossHp: 36045, bossStats: { spe: 630 }, runs: 100, valid: true }
    };
  };
  SIM.simulateBossSquad = function mockPosSwapSim(bossId, tier, squad, runs) {
    if (tier === 6) {
      return { winRate: 31, avgTurns: 27.4, avgKOs: 4.5, avgBossHpLeft: 0.12, bossHp: 36045, bossStats: { spe: 630 }, runs: runs || 100, valid: true };
    }
    return origSim.call(this, bossId, tier, squad, runs);
  };
  window._bossOptCache?.clear();
  window._bossSaveTierCache?.clear();
  api.renderOptimizer();
  const posSwapHtml = byId.get("opt-tested-tiers").innerHTML;
  assert.match(posSwapHtml, /较精英 V 自动换阵/);
  assert.match(posSwapHtml, /较精英 V 原阵提升 <strong>\+23% 胜率<\/strong>/);
  assert.doesNotMatch(posSwapHtml, /当前存档暂无法击破/);
  assert.doesNotMatch(posSwapHtml, /\bNaN\b|\bundefined\b/);

  // 3b) Identical squad to Elite V with curWr > 0
  SIM.optimizeBossSquad = function mockPosSameOpt(bossId, tier, specs) {
    const byIdSpec = (id) => specs.find((s) => s.id === id);
    return {
      squad: [250, 72821, 376, 248, 635, 681].map(byIdSpec).filter(Boolean),
      sim: { winRate: 88, avgTurns: 18.0, avgKOs: 1.2, avgBossHpLeft: 0.02, bossHp: tier === 6 ? 36045 : 32754, bossStats: { spe: tier === 6 ? 630 : 573 }, runs: 100, valid: true }
    };
  };
  window._bossOptCache?.clear();
  window._bossSaveTierCache?.clear();
  api.renderOptimizer();
  const posSameHtml = byId.get("opt-tested-tiers").innerHTML;
  assert.match(posSameHtml, /沿用精英 V 阵容即最优/);
  assert.doesNotMatch(posSameHtml, /较精英 V 自动换阵/);
  assert.doesNotMatch(posSameHtml, /\bNaN\b|\bundefined\b/);

  // Restore original engine functions
  SIM.optimizeBossSquad = origOpt;
  SIM.simulateBossSquad = origSim;
});

test("#view-offline explains battle rerolls and fixed throws in its workflow, glossary, rules and FAQ", () => {
  const offlineMatch = HTML.match(/<section id="view-offline"[\s\S]*?<\/section>\s*<\/div>\s*<\/main>/);
  assert.ok(offlineMatch, "#view-offline section must exist in index.html");
  const offlineHtml = offlineMatch[0];

  // A. Check the visible workflow independently of the collapsed explanations.
  assert.match(offlineHtml, /id="offpred-guide"/);
  assert.match(offlineHtml, /离线预测详细说明/);
  assert.match(offlineHtml, /4 步正确挂机与刷种子流程/);
  const guide = offlineHtml.slice(offlineHtml.indexOf('id="offpred-guide"')).replace(/<[^>]+>/g, "");
  assert.match(guide, /神兽投球按 bossN 固定序列/);
  const steps = [...offlineHtml.matchAll(/<li class="offpred-step-card">([\s\S]*?)<\/li>/g)]
    .map(m => m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " "));
  assert.equal(steps.length, 4);
  assert.match(steps[0], /卡在「继续」界面.*lastTick/);
  assert.match(steps[1], /同步.*现在就算/);
  assert.match(steps[2], /8 小时未命中.*bossN 固定序列.*刷新 lastTick 不改变第几球抓获/);
  assert.match(steps[2], /实战投球推进 bossN.*金色蔓莓果.*换目标重算/);
  assert.match(steps[2], /稳胜.*耗时.*「继续」.*刷新/);
  assert.match(steps[3], /立刻关闭游戏页面.*\+3 分钟缓冲/);
  assert.doesNotMatch(guide, /不出就点「继续」再刷新|随机序列由.*lastTick 唯一决定/);

  // B & C are collapsible <details> collapsed by default (no `open` attribute)
  assert.match(offlineHtml, /<details class="rule-notes-details offpred-section-details">\s*<summary><span class="offpred-block-tag">B<\/span>/);
  assert.match(offlineHtml, /<details class="rule-notes-details offpred-section-details">\s*<summary><span class="offpred-block-tag">C<\/span>/);
  assert.doesNotMatch(offlineHtml, /<details[^>]*offpred-(?:section|faq)-details[^>]*\bopen\b/, "Offline guide B/C/FAQ details must default to collapsed");

  // B. Result sample breakdown & metric glossary
  assert.match(offlineHtml, /超级拉帝亚斯闪\[传说超级团体战\]/);
  assert.match(offlineHtml, /2279 步/);
  assert.match(offlineHtml, /步数/);
  assert.match(offlineHtml, /200,000/);
  assert.match(offlineHtml, /场战斗/);
  assert.match(offlineHtml, /捕获只数/);
  assert.match(offlineHtml, /本机计算耗时/);
  assert.match(offlineHtml, /快速模式 vs 完整 8 小时/);
  const anchor = guide.slice(guide.indexOf("时间锚点与 +3 分钟缓冲"), guide.indexOf("快速模式 vs 完整 8 小时"));
  assert.match(anchor, /lastTick.*仅重随战斗与步进/);
  assert.match(anchor, /每日团本.*超级团本.*世界首领.*活动神兽.*游走神兽.*bossN.*bosscatch.*wildN/);

  // C. Rules matrix
  assert.match(offlineHtml, /v0\.6\.422\+ 各玩法离线结算生效规则对照/);
  assert.match(offlineHtml, /支持离线推进/);
  assert.match(offlineHtml, /Capture ✨/);
  assert.match(offlineHtml, /冻结 \/ 限制注意/);
  assert.match(guide, /刷种仅重随战斗.*S\.bossN.*500 轮.*bosscatch/);
  assert.match(offlineHtml, /≤15 分钟/);
  assert.match(offlineHtml, /单次离线结算封顶 8 小时/);
  assert.match(offlineHtml, /金色蔓莓果/);
  assert.match(offlineHtml, /PC 仓库/);

  // D. Collapsible FAQ using .rule-notes-details
  assert.match(offlineHtml, /<details class="rule-notes-details offpred-faq-details">/);
  assert.match(offlineHtml, /模拟没推进/);
  assert.match(offlineHtml, /纯本地零上传/);
  assert.match(guide, /为什么反复刷新 lastTick.*500 轮刷种.*神兽捕获场次几乎不变/);
  assert.match(guide, /稳胜队.*推进 bossN.*金色蔓莓果.*250 球保底/);

  // Stylesheet coverage & zero undefined CSS variables
  for (const cls of [
    /\.offpred-item-main\s*\{/,
    /\.offpred-item-sub\s*\{/,
    /\.offpred-guide\s*\{/,
    /\.offpred-steps-grid\s*\{/,
    /\.offpred-sample-box\s*\{/,
    /\.offpred-glossary-grid\s*\{/,
    /\.offpred-rules-grid\s*\{/
  ]) {
    assert.match(CSS, cls, `styles.css must style ${cls}`);
  }
  const definedVars = new Set([...CSS.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)].map((m) => m[1]));
  const usedCssVars = [...CSS.matchAll(/var\((--[a-zA-Z0-9_-]+)\s*\)/g)].map((m) => m[1]);
  const undefinedCssVars = [...new Set(usedCssVars.filter((v) => !definedVars.has(v)))];
  assert.deepEqual(undefinedCssVars, [], "styles.css must have zero undefined CSS variables");
});

test("offline guide and extension distinguish capture rates, pity counters and freeze limits by mode", () => {
  const viewer = fs.readFileSync(path.join(ROOT, "allinone/companion/viewer/离线模拟.html"), "utf8");
  const matrix = HTML.match(/<div class="offpred-rules-grid">[\s\S]*?<\/details>/)[0];
  const notes = viewer.match(/<div class="offpred-notes-body">[\s\S]*?<\/details>/)[0];
  for (const html of [matrix, notes]) {
    const rules = html.replace(/<[^>]+>/g, "");
    assert.match(rules, /常规神兽域普通捕获.*3\/255.*1\.18%.*失败满 250 球后.*下一球起每球 \+0\.1%.*60%.*金色蔓莓果.*×1\.5/);
    assert.match(rules, /异色抓取（Capture ✨）.*高级球固定 1%.*无 250 球递增保底/);
    assert.match(rules, /周二传说超级团体战(?=.*普通.*异色)(?=.*高级球.*1%).*失败满 250 次后.*下一次起每次 \+0\.1%.*跨周二保留/);
    assert.match(rules, /每日异色团体战.*1%.*第 150 次.*大师球必中.*跨日重置.*好友.*仅在捕获头目后.*占用至次日/);
    assert.match(rules, /世界首领.*固定 1%.*无递增保底/);
    assert.match(rules, /游走神兽(?=.*15 分钟换图).*4%.*树果.*大师球.*消耗 1 颗必抓/);
    assert.match(rules, /神兽精英 I–V.*联盟精英战.*≤15 分钟冻结.*超过 15 分钟自动退出.*野外路线结算/);
  }
  const header = viewer.match(/<div class="offpred-header-bar">[\s\S]*?<\/p>/)[0];
  const card = viewer.match(/<section id="offpred-reroll-card"[\s\S]*?<\/section>/)[0];
  for (const block of [header, card]) {
    assert.match(block, /bossN.*固定序列.*bosscatch.*仅重随战斗胜负.*耗时.*不改/);
  }
  assert.match(card, /实际投球.*金色蔓莓果.*保底/);
});

test("AllInOne reroll hints reach the game controls, settings and both side panels", () => {
  const companion = file => fs.readFileSync(path.join(ROOT, "allinone/companion", file), "utf8");
  const reroll = companion("qol/qol-offline-reroll.js");
  assert.match(reroll, /BOSS_CATCH_DETERMINISTIC_HINT\s*=\s*"[^"]*S\.bossN（bosscatch）.*lastTick.*仅重随战斗随机种子.*不改变第几球抓获/);
  const embed = companion("qol/qol-embed-adventure.js");
  assert.match(embed, /RR_HINT_TITLE = ".*bossN 固定序列.*仅重随战斗.*不改变第几球抓获/);
  assert.match(embed, /id="adv-rr-toggle-btn"[^>]*title="[^"]*RR_HINT_TITLE/);
  assert.match(embed, /data-act="toggle-fold" title="[^"]*500 轮刷种[^"]*RR_HINT_TITLE/);
  assert.match(embed, /class="rr-hint">[^<]*bossN.*仅重随战斗/);
  assert.match(companion("sidepanel.js"), /key: "offlineReroll".*仅重随战斗.*bossN.*不改变第几球抓获/);
  for (const file of ["sidepanel.html", "sidepanel-us.html"]) {
    assert.match(companion(file), /data-predict-view="offline" title="[^"]*500 轮自动刷种[^"]*bossN.*仅重随战斗.*不改变第几球抓获/);
  }
});

test("#cave live bays reads precomputed save.under.slots[i].res directly (exact final floor, live floor, plates/fossils/items & recall comparison)", () => {
  const { window, byId } = bootAppSandbox("#cave");
  const api = window.__POKECATCH_UI_API;
  const STEP_MS = 2800;
  const nowMs = Date.now();
  const startMs = nowMs - 20 * STEP_MS;
  const endMs = startMs + 60 * STEP_MS;
  const todayParis = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date(nowMs));

  const at = new Array(152).fill(0);
  at[149] = 10;
  at[150] = 25;
  at[151] = 45;
  const loot = Array.from({ length: 152 }, () => []);
  loot[149] = [
    { k: "money", n: 455 },
    { k: "shards", n: 4, guard: true },
    { k: "geode", t: 2, guard: true },
    { k: "item", id: "rare-candy", guard: true }
  ];
  loot[150] = [
    { k: "money", n: 455 },
    { k: "item", id: "razor-claw" }
  ];
  loot[151] = [
    { k: "money", n: 455 },
    { k: "shards", n: 3 },
    { k: "plate", type: "dragon", t: 2 },
    { k: "geode", t: 4 },
    { k: "fossil", id: 142, lv: 30, reg: "kanto" }
  ];

  const saveObj = {
    trainer: { name: "ExactTester", tag: "7777" },
    money: 50000,
    team: ["pc_m2"],
    dex: { 150: { caught: 1 }, 64602: { caught: 1 }, 644: { caught: 1 }, 483: { caught: 1 }, 493: { caught: 1 } },
    adv: { badges: ["Badge Forêt", "Maître Sinnoh", "Maître Unys", "Maître Kalos"] },
    mons: [
      { uid: "pc_m2", id: 150, level: 100, rank: 5, shiny: false },
      { uid: "pc_garch", id: 445, level: 100, rank: 4, shiny: false },
      { uid: "pc_kyo", id: 382, level: 100, rank: 4, shiny: false }
    ],
    under: {
      best: 220,
      extra: 0,
      day: todayParis,
      sent: 1,
      used: {},
      plates: { fire: 1 },
      next: { "0": "volcanic" },
      slots: [
        {
          id: "slot-exact-0",
          bay: 0,
          theme: "flooded",
          from: 150,
          start: startMs,
          end: endMs,
          lm: 1.2,
          mons: [
            { uid: "m_wk", id: 64602, level: 100, rank: 5, shiny: true },
            { uid: "m_zk", id: 644, level: 100, rank: 5, shiny: false },
            { uid: "m_di", id: 483, level: 100, rank: 5, shiny: false }
          ],
          res: {
            floors: 152,
            guards: 1,
            lost: "guard",
            gfoes: { 153: 460 },
            foes: new Array(153).fill(130),
            at,
            end: 59,
            steps: 55,
            loot
          }
        }
      ]
    }
  };

  api.applySaveText(JSON.stringify(saveObj), { source: "userscript", live: true }, true, false, true);
  window.location.hash = "#cave";
  api.applyHashRoute();

  const multiEl = byId.get("opt-cave-multisquad");
  const lootEl = byId.get("opt-cave-loot");
  const summaryEl = byId.get("opt-summary");
  const teamEl = byId.get("opt-best-team");

  // Bay 0 card shows exact direct readout + official game PNG icons for EVERY reward (geodes, plate, fossil, shard, items)
  assert.match(multiEl.innerHTML, /data-cave-live-floor="0">150F<\/span> → 最终 152F/);
  assert.match(multiEl.innerHTML, /🎯 确定带回/);
  assert.match(multiEl.innerHTML, /cave-loot-icon-grid/);
  assert.match(multiEl.innerHTML, /pokecatch-online\.app\/assets\/items\/plate-dragon\.png/);
  assert.match(multiEl.innerHTML, /pokecatch-online\.app\/assets\/ui\/underground\/geode-mega\.png/);
  assert.match(multiEl.innerHTML, /pokecatch-online\.app\/assets\/ui\/underground\/geode-rare\.png/);
  assert.match(multiEl.innerHTML, /pokecatch-online\.app\/assets\/items\/old-amber\.png/);
  assert.match(multiEl.innerHTML, /pokecatch-online\.app\/assets\/items\/rare-candy\.png/);
  assert.match(multiEl.innerHTML, /pokecatch-online\.app\/assets\/items\/razor-claw\.png/);
  assert.match(multiEl.innerHTML, /pokecatch-online\.app\/assets\/items\/event-shard\.png/);
  assert.match(multiEl.innerHTML, /龙系石板 @152F/);
  assert.match(multiEl.innerHTML, /至尊晶洞 ×1/);
  assert.match(multiEl.innerHTML, /稀有晶洞 ×1/);
  assert.match(multiEl.innerHTML, /化石翼龙 @152F/);
  assert.match(multiEl.innerHTML, /锐利之爪 ×1/);
  assert.match(multiEl.innerHTML, /前方待落袋/);
  assert.match(multiEl.innerHTML, /止步 153F 守卫·暴雪王/);

  // Click Bay 0 -> Loot panel switches to Bay 0 single-bay exact readout with recall comparison & itemized drops
  const fakeBay0 = { dataset: { caveLiveBay: "0" }, closest: (s) => (s === "[data-cave-live-bay]" ? fakeBay0 : null) };
  multiEl.dispatchEvent({ type: "click", target: fakeBay0 });
  assert.equal(api.getState().caveLiveInspectBay, 0);
  assert.equal(api.getState().caveLiveLootView, "bay");

  const lootHtml = lootEl.innerHTML;
  assert.match(lootHtml, /🎯 实机直读 · 100%确定/);
  assert.match(lootHtml, /直读存档 slot\.res/);
  assert.match(lootHtml, /此刻提前召回（150F 已落袋）/);
  assert.match(lootHtml, /等待打完（152F 确定带回）/);
  assert.match(lootHtml, /前方还有高价值掉落（切勿提前召回）/);
  assert.match(lootHtml, /龙系石板 @152F/);
  assert.match(lootHtml, /化石翼龙 Lv\.30 @152F/);
  assert.match(lootHtml, /锐利之爪 ×1/);
  assert.match(lootHtml, /神奇糖果 ×1/);
  assert.match(teamEl.innerHTML, /🎯 实机直读确定 152F/);
  assert.doesNotMatch(multiEl.innerHTML + lootHtml + summaryEl.innerHTML + teamEl.innerHTML, /\bNaN\b|\bundefined\b/);
});

test("#overview daily cockpit renders real save timers/progress and #optimizer batch boss scanner solves & jumps cleanly", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  const cockpitEl = byId.get("overview-daily-cockpit");
  assert.equal(cockpitEl.hidden, true, "Cockpit stays hidden before save import");

  const now = Date.now();
  const save = {
    trainer: { name: "CockpitTester", tag: "2026" },
    money: 250000,
    stats: { playMs: 14400000 },
    mons: [
      { id: 250, uid: "m1", level: 100, rank: 5, shiny: true, reg: "johto" },
      { id: 589, uid: "m2", level: 100, rank: 5, shiny: true, reg: "unova" },
      { id: 72121, uid: "m3", level: 100, rank: 5, shiny: true, reg: "johto" },
      { id: 442, uid: "m4", level: 100, rank: 5, shiny: true, reg: "sinnoh" },
      { id: 212, uid: "m5", level: 100, rank: 5, shiny: true, reg: "johto" },
      { id: 623, uid: "m6", level: 100, rank: 5, shiny: true, reg: "unova" }
    ],
    team: ["m1", "m2", "m3", "m4", "m5", "m6"],
    adv: { badges: ["Maître", "Maître Kalos"] },
    under: {
      extra: 2,
      best: 260,
      slots: [
        { theme: "volcanic", from: 150, start: now - 3600000, end: now - 1000, mons: [{ id: 248, uid: "u1", level: 100, rank: 5 }] },
        { theme: "flooded", from: 150, start: now - 600000, end: now + 1800000, mons: [{ id: 483, uid: "u2", level: 100, rank: 5 }] }
      ]
    },
    pension: {
      mons: [{ mon: { id: 644, uid: "p1", level: 100, rank: 5, shiny: true, reg: "unova" }, candy: 10 }],
      eggs: [{ id: 133, k: 100 }, { id: 133, k: 101 }],
      bx: 3
    },
    raids: { pity: { kanto: 88, unova: 134 } },
    elite: { 150: { t: 5, cx: { caught: true } }, 250: { t: 5 } },
    tradeOut: { id: "t1", ready: now + 900000, expires: now + 7200000, mon: { id: 25, shiny: true } },
    tower: { top: 82, bp: 450 }
  };
  api.applySaveText(JSON.stringify(save), { source: "file" }, true, false, true);

  // 1) Overview Daily Cockpit renders all 6 live cards accurately
  assert.equal(cockpitEl.hidden, false);
  const ckHtml = cockpitEl.innerHTML;
  assert.match(ckHtml, /今日待办与实时倒计时总控台/);
  assert.match(ckHtml, /✅ 1 槽已完成可收菜/);
  assert.match(ckHtml, /2\/3 槽/);
  assert.match(ckHtml, /异色 3\/75 · E5 2\/68/);
  assert.match(ckHtml, /最高团本保底 134 \/ 150|最高异色团本保底 134\/150/);
  assert.match(ckHtml, /1 寄养/);
  assert.match(ckHtml, /Lv\.1 · 客位 1 · 支援 0 · 蛋 2\/2/);
  assert.match(ckHtml, /蛋闪果 ×3/);
  assert.match(ckHtml, /data-cockpit-trade-end=/);
  assert.doesNotMatch(ckHtml, /\bNaN\b|\bundefined\b/);

  // 2) Clicking "⚡ 批量扫全神兽异色胜率 →" opens #optimizer Boss mode + batch scanner panel
  const fakeOpenScan = { dataset: { openBossScan: "1" }, closest: (s) => (s === "[data-open-boss-scan]" ? fakeOpenScan : null) };
  window.document.dispatchEvent({ type: "click", target: fakeOpenScan });
  assert.equal(api.getState().activeOptMode, "boss");
  const scanPanel = byId.get("boss-scan-panel");
  assert.equal(scanPanel.hidden, false);
  assert.match(scanPanel.innerHTML, /全神兽批量胜率体检/);
  assert.match(scanPanel.innerHTML, /仅未出闪/);

  // 3) Run synchronous batch scan (subset via switching to save + tier 6 unowned -> verifies grouping, caching, and jump)
  // Mark 71 bosses caught shiny so sync test scans 4 remaining bosses super fast (<150ms)
  for (const b of window.POKECATCH_GUIDE_DATA.bossProfiles.slice(4)) {
    save.elite[b.id] = { t: 5, cx: { caught: true } };
  }
  api.applySaveText(JSON.stringify(save), { source: "file" }, true, false, true);
  api.startBossBatchScan({ sync: true });
  const scannedHtml = scanPanel.innerHTML;
  assert.match(scannedHtml, /稳过可刷/);
  assert.match(scannedHtml, /data-scan-jump="144:6"/);
  assert.doesNotMatch(scannedHtml, /\bNaN\b|\bundefined\b/);

  // Clicking a scanned boss chip jumps straight to that boss on tier 6
  const fakeScanJump = { dataset: { scanJump: "144:6" }, closest: (s) => (s === "[data-scan-jump]" ? fakeScanJump : null) };
  scanPanel.dispatchEvent({ type: "click", target: fakeScanJump });
  assert.equal(byId.get("opt-target").value, "144");
  assert.equal(byId.get("opt-boss-tier").value, "6");
});

test("#mega renders real normal/shiny stone badges, live pity counters, pending pickups, and 8 Tuesday Mega Legend Raid statuses", () => {
  const { window, byId } = bootAppSandbox("#mega");
  const api = window.__POKECATCH_UI_API;
  assert.equal(api.getState().activeSysId, "mega");

  const save = {
    trainer: { name: "MegaStoneTester", tag: "6292" },
    stats: { playMs: 7200000, battles: 1010 },
    adv: { badges: ["Maître", "Maître Kalos"] },
    mons: [
      { id: 150, uid: "b150", level: 100, rank: 5 },
      { id: 382, uid: "b382", level: 100, rank: 5 },
      { id: 383, uid: "b383", level: 100, rank: 5 },
      { id: 384, uid: "b384", level: 100, rank: 5 },
      { id: 282, uid: "r5_282", level: 100, rank: 5, shiny: false },
      { id: 373, uid: "r4_373s", level: 100, rank: 4, shiny: true },
      { id: 73831, uid: "s_grd", level: 100, rank: 5, shiny: true }
    ],
    dex: { 73831: { caught: 1, shiny: 1 } },
    mega: {
      g: {
        venusaurite: [1, 0],
        "charizardite-x": [0, 1],
        aerodactylite: [0, 0], // [0,0] must NOT count as owned!
        gyaradosite: [0, 1],
        gardevoirite: [1, 0],
        lucarionite: [0, 1]
      },
      s: {
        venusaurite: [0, 1],
        lucarionite: [1, 0]
      },
      nd: { charizardite: 105, pinsirite: 52 },
      qd: { gengarite: 37, ampharosite: 10 },
      qb: { gengarite: 1004, ampharosite: 900 },
      wait: { gengarite: 1 },
      r: { gyaradosite: 22, pidgeotite: 34 },
      dry: { gyaradosite: { n: 0, s: 12 }, pidgeotite: { n: 32, s: 2 } },
      au: [14, 6]
    },
    casino: { push: { mc: 2850, k: 40 } },
    under: { geodes: [1, 2, 3, 4, 7], opened: [50, 40, 30, 20, 13] }, // 13 previously opened, none dropped a stone
    tower: { top: 172 },
    elite: {
      71502: { t: 5, r: { t: 5 }, mc: { caught: 1, tries: 19 }, cx: { caught: 1, tries: 88 } },
      73841: { t: 0, mc: { tries: 42 } },
      73821: { t: 5, got: { 1: "capture" }, chroma: { tries: 18 } },
      73831: { t: 5, mc: { caught: 1 } }
    }
  };

  api.applySaveText(JSON.stringify(save), { source: "file" }, true, false, true);
  const parsed = api.getState().importedSave;
  assert.equal(parsed.mega.g.aerodactylite.owned, false, "[0,0] pair must not count as owned");
  assert.equal(parsed.underFoundStones, 0, "[0,0] aerodactylite must not increment underFoundStones");
  assert.equal(parsed.underStoneDry, 13, "The client increments opened[4] before applying the -1 fallback");
  assert.equal(parsed.casinoPush.mc, 2850);

  const html = byId.get("sys-detail").innerHTML;
  // KPI strip counts real stone ownership (5 normal: venusaurite, charizardite-x, gyaradosite, gardevoirite, lucarionite; 2 shiny: venusaurite, lucarionite)
  assert.match(html, /42 颗 Mega 普通石[\s\S]*?5 \/ 42/);
  assert.match(html, /42 颗 Mega 闪光石[\s\S]*?2 \/ 42/);
  assert.match(html, /⚡待拾取 ×1/);

  // Venusaurite: normal ready + shiny used -> 双石齐备 ✓
  const venuRow = html.match(/data-mega-stone="venusaurite"[\s\S]*?<\/tr>/)[0];
  assert.match(venuRow, /普通石·可用/);
  assert.match(venuRow, /闪光石·已用/);
  assert.match(venuRow, /双石齐备 ✓/);

  // Charizardite X/Y: shared nd.charizardite=105 -> chance = 1% + (105+2-100)*0.5% = 4.5%
  const charXRow = html.match(/data-mega-stone="charizardite-x"[\s\S]*?<\/tr>/)[0];
  assert.match(charXRow, /普通石·已用/);
  assert.match(charXRow, /闪光石·未得/);
  assert.match(charXRow, /野外保底 105\/100 \(X\/Y共享\).*4\.5%/);

  // Pinsirite: nd=52 -> chance = 3% + (52+2-50)*0.5% = 5.0%
  const pinRow = html.match(/data-mega-stone="pinsirite"[\s\S]*?<\/tr>/)[0];
  assert.match(pinRow, /野外保底 52\/50.*5\.0%/);

  // Gengarite: qd=37 (chance 3.0%), qb=1004 vs battles=1010 -> 15-6=9 fights CD left, wait=1 shiny pickup!
  const gengRow = html.match(/data-mega-stone="gengarite"[\s\S]*?<\/tr>/)[0];
  assert.match(gengRow, /⚡待拾取\(闪光石\)!/);
  assert.match(gengRow, /据点保底 37\/35.*3\.0%.*冷却中\(余 9\/15 战\)/);

  // Gyaradosite (normal owned -> Boss必闪, dry.s=12 -> 3%+(12+2-10)*1% = 7.0%) & Pidgeotite (normal dry=32 -> 3%+(32+2-30)*0.5% = 5.0%)
  const gyaraRow = html.match(/data-mega-stone="gyaradosite"[\s\S]*?<\/tr>/)[0];
  assert.match(gyaraRow, /团本胜 22.*Boss必闪.*闪石保底 12\/10.*7\.0%/);
  const pidgRow = html.match(/data-mega-stone="pidgeotite"[\s\S]*?<\/tr>/)[0];
  assert.match(pidgRow, /团本胜 34.*普通保底 32\/30.*5\.0%/);

  // Underground Aerodactylite: [0,0] -> 未得, fallback stoneDry=13 -> 10% + (13+2-10)*2.5% = 22.5%
  const aeroRow = html.match(/data-mega-stone="aerodactylite"[\s\S]*?<\/tr>/)[0];
  assert.match(aeroRow, /普通石·未得/);
  assert.match(aeroRow, /至尊晶洞保底 13\/10.*22\.5%.*库存 7 \/ 已开 13/);

  // Alakazite Coin Pusher: 2,850 / 3,300 球 (还差 450 球)
  const alakRow = html.match(/data-mega-stone="alakazite"[\s\S]*?<\/tr>/)[0];
  assert.match(alakRow, /推币机保底 2,850 \/ 3,300 球（还差 450 球）/);

  // Audino nursery [14, 6], Metagrossite Tower 172F, Gardevoir/Salamence Rank 5
  assert.match(html.match(/data-mega-stone="audinite"[\s\S]*?<\/tr>/)[0], /普通 14\/25 · 异色 6\/25/);
  assert.match(html.match(/data-mega-stone="metagrossite"[\s\S]*?<\/tr>/)[0], /对战塔最高 172F（普通 165F \/ 闪光 200F）/);
  assert.match(html.match(/data-mega-stone="gardevoirite"[\s\S]*?<\/tr>/)[0], /普通 R5\/5 · 异色 R0\/5/);
  assert.match(html.match(/data-mega-stone="salamencite"[\s\S]*?<\/tr>/)[0], /普通 R0\/5 · 异色 R4\/5/);

  // 8 Tuesday Mega Legend Raids: normal capture (mc/got), Elite I-V (t/r.t), shiny capture (cx/chroma/ownedByVariant), missing base warning
  const mmyRaid = html.match(/data-mega-raid-id="71502"[\s\S]*?<\/tr>/)[0];
  assert.match(mmyRaid, /普通已捕[\s\S]*?精英 V\/V[\s\S]*?★异色已捕/);
  const rayRaid = html.match(/data-mega-raid-id="73841"[\s\S]*?<\/tr>/)[0];
  assert.match(rayRaid, /普通未捕\(42球\)[\s\S]*?精英 0\/V[\s\S]*?异色未开/);
  const kyoRaid = html.match(/data-mega-raid-id="73821"[\s\S]*?<\/tr>/)[0];
  assert.match(kyoRaid, /普通已捕[\s\S]*?精英 V\/V[\s\S]*?异色未捕\(18球\)/);
  const grdRaid = html.match(/data-mega-raid-id="73831"[\s\S]*?<\/tr>/)[0];
  assert.match(grdRaid, /★异色已捕/);
  const diaRaid = html.match(/data-mega-raid-id="77191"[\s\S]*?<\/tr>/)[0];
  assert.match(diaRaid, /缺本体#719/);

  assert.doesNotMatch(html, /\bNaN\b|\bundefined\b/);
});

test("#dex classifies #474 Porygon-Z & #707 Klefki under special Casino (not wild/evo/legendary) and counts Unown letters toward #201", () => {
  const { window, byId } = bootAppSandbox("#dex");
  const api = window.__POKECATCH_UI_API;

  // Own every species EXCEPT 474, 707, 556, and own 201 ONLY via Unown B (20101 shiny)
  const dex = {};
  for (let id = 1; id <= 721; id++) {
    if ([201, 474, 556, 707].includes(id)) continue;
    dex[id] = { caught: 1 };
  }
  dex[20101] = { caught: 1, shiny: 1 };

  api.applySaveText(JSON.stringify({ trainer: { name: "DexNuance", tag: "0201" }, dex, mons: [] }), { source: "file" }, true, false, true);

  // Johto #201 is satisfied by 20101 -> Johto should be 100/100 (已全图鉴 ×2闪), shiny 0/95!
  const progHtml = byId.get("dex-progress-strip").innerHTML;
  assert.match(progHtml, /718 \/ 721/);
  assert.match(progHtml, /城都地区 \(#152–251\)[\s\S]*?100 \/ 100[\s\S]*?已全图鉴 ×2闪/);
  assert.match(progHtml, /城都地区[\s\S]*?异色 0\//);

  // Wild, Instant, and Legendary tabs must all have 0 missing (474, 556, 707 belong in Special Casino!)
  const tabsText = [...byId.get("dex-cat-tabs").querySelectorAll("[data-dex-cat]")].map((b) => b.textContent).join(" | ");
  assert.match(tabsText, /野外刷图路线 \(0\)/);
  assert.match(tabsText, /进化 \/ 孵蛋立得 \(0\)/);
  assert.match(tabsText, /任务 \/ 化石 \/ 游乐厅 \(3\)/);
  assert.match(tabsText, /缺失神兽 \/ 游走 \(0\)/);

  // Click special tab -> verify 474, 556, 707 render as 游乐厅兑换 with accurate coin prices & noEgg notes
  const fakeSpecial = { dataset: { dexCat: "special" }, closest: (s) => (s === "[data-dex-cat]" ? fakeSpecial : null) };
  byId.get("dex-cat-tabs").dispatchEvent({ type: "click", target: fakeSpecial });
  const bodyHtml = byId.get("dex-planner-body").innerHTML;
  assert.match(bodyHtml, /#474[\s\S]*?多边兽乙型[\s\S]*?游乐厅兑换[\s\S]*?3,000 代币/);
  assert.match(bodyHtml, /#707[\s\S]*?钥圈儿[\s\S]*?游乐厅兑换[\s\S]*?1,200 代币/);
  assert.match(bodyHtml, /#556[\s\S]*?沙铃仙人掌[\s\S]*?游乐厅兑换[\s\S]*?1,000 代币/);
  assert.doesNotMatch(bodyHtml, /#201/);
  assert.doesNotMatch(bodyHtml, /\bNaN\b|\bundefined\b/);
});

test("MV3 strict CSP compliance: zero inline <script> blocks and zero inline HTML on*= attributes across index.html, app.js, and viewer/", () => {
  const viewerDir = path.join(ROOT, "viewer");
  const viewerHtmlFiles = fs.readdirSync(viewerDir).filter((f) => f.endsWith(".html"));
  const viewerAssetJsFiles = fs.readdirSync(path.join(viewerDir, "assets")).filter((f) => f.endsWith(".js"));

  const htmlTargets = [
    { name: "index.html", content: HTML },
    ...viewerHtmlFiles.map((f) => ({ name: `viewer/${f}`, content: fs.readFileSync(path.join(viewerDir, f), "utf8") }))
  ];

  for (const { name, content } of htmlTargets) {
    // Every <script> tag must have a src attribute and an empty body
    const scriptTags = [...content.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    for (const m of scriptTags) {
      assert.match(m[1], /\bsrc\s*=\s*"[^"]+"/i, `${name} contains <script> without src attribute`);
      assert.equal(m[2].trim(), "", `${name} contains non-empty inline <script> body`);
    }
    const inlineHandler = content.match(/<[^>]*\bon[a-z]+\s*=/i);
    assert.equal(inlineHandler, null, `${name} contains inline HTML event handler: ${inlineHandler && inlineHandler[0]}`);
  }

  const jsTargets = [
    { name: "app.js", content: APP_SRC },
    ...viewerAssetJsFiles.map((f) => ({ name: `viewer/assets/${f}`, content: fs.readFileSync(path.join(viewerDir, "assets", f), "utf8") }))
  ];
  // Match real HTML open tags with inline on*= attributes (including multiline tags & ${...} interpolations),
  // without false-matching JS `<` comparisons followed lines later by `.onclick =` property assignments.
  const htmlTagOnAttrRe = /<[a-z][a-z0-9-]*(?:\s+(?:[a-zA-Z0-9_:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?|\$\{[^}]*\}))*\s+on[a-z]+\s*=/i;
  const quotedOnAttrRe = /(?:^|[\s<])on[a-z]+\s*=\s*["']/i;
  assert.ok(htmlTagOnAttrRe.test('<img src="x" onerror="this.style.opacity=\'0.2\'" />'));
  assert.ok(htmlTagOnAttrRe.test('<img\n  src="${u}"\n  onerror="${e}" />'));
  assert.ok(quotedOnAttrRe.test('<button onclick="foo()">x</button>'));

  for (const { name, content } of jsTargets) {
    const tagHit = content.match(htmlTagOnAttrRe);
    assert.equal(tagHit, null, `${name} contains inline HTML event attribute in tag: ${tagHit && tagHit[0]}`);
    const quotedHit = content.match(quotedOnAttrRe);
    assert.equal(quotedHit, null, `${name} contains quoted inline HTML event attribute: ${quotedHit && quotedHit[0]}`);
  }
});

test("delegated capturing error listener handles data-img-err hide, dim, and shiny fallback cleanly", () => {
  const { document, FakeElement } = bootAppSandbox();

  const imgHide = new FakeElement("img", "", { "data-img-err": "hide" }, false);
  document.dispatchEvent({ type: "error", target: imgHide });
  assert.equal(imgHide.style.display, "none");

  const imgDim = new FakeElement("img", "", { "data-img-err": "dim" }, false);
  document.dispatchEvent({ type: "error", target: imgDim });
  assert.equal(imgDim.style.opacity, "0.2");

  const imgFallback = new FakeElement("img", "", {
    src: "https://example.test/shiny/150.png",
    "data-img-err": "fallback",
    "data-fallback-src": "https://example.test/normal/150.png"
  }, false);
  document.dispatchEvent({ type: "error", target: imgFallback });
  assert.equal(imgFallback.src, "https://example.test/normal/150.png");
  assert.equal(imgFallback.dataset.fbTried, "1");
  assert.equal(imgFallback.style.opacity, undefined);

  // Second error after fallback already tried -> dim to 0.2
  document.dispatchEvent({ type: "error", target: imgFallback });
  assert.equal(imgFallback.style.opacity, "0.2");
});

test("#underground hash route opens #cave cleanly and ?embed=sidepanel applies body.is-sidepanel compact CSS", () => {
  const { window, document, byId } = bootAppSandbox("#underground", "?embed=sidepanel");
  const api = window.__POKECATCH_UI_API;

  assert.equal(api.getState().activeOptMode, "cave");
  assert.equal(byId.get("view-optimizer").hidden, false);
  const caveTab = [...document.querySelectorAll(".ws-tab")].find((b) => b.dataset.ws === "cave");
  assert.equal(caveTab.classList.contains("is-active"), true);
  assert.equal(document.body.classList.contains("is-sidepanel"), true);

  // Default web boot (no ?embed=sidepanel) must NOT add is-sidepanel
  const normalBoot = bootAppSandbox("#overview", "");
  assert.equal(normalBoot.document.body.classList.contains("is-sidepanel"), false);

  // Sidepanel compact CSS rules present in styles.css
  assert.match(CSS, /body\.is-sidepanel\s*\{[^}]*overflow-x:\s*hidden;/);
  assert.match(CSS, /body\.is-sidepanel\s+\.site-header[^{]*\{[^}]*position:\s*static;/);
  assert.match(CSS, /body\.is-sidepanel\s+\.pk-stat-mini\s*\{[^}]*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(CSS, /body\.is-sidepanel\s+\.viewer-frame\s*\{[^}]*min-height:\s*460px;/);
  assert.match(CSS, /body\.is-sidepanel\s+#daily-broadcast/);
});

test("Underground Cave Web Worker wiring: Mock Worker async render, latest-wins stale drop, and applySaveText clearCache + epoch guard", async () => {
  // Default sandbox without Worker must keep synchronous fallback active
  const syncBoot = bootAppSandbox("#overview", "");
  assert.equal(syncBoot.window.POKECATCH_UG_WORKER.isWorkerSupported(), false);

  const workerInstances = [];
  class MockWorker {
    constructor(url) {
      this.url = url;
      this.posted = [];
      this.terminated = false;
      this.onmessage = null;
      this.onerror = null;
      workerInstances.push(this);
    }
    postMessage(msg) {
      this.posted.push(msg);
    }
    terminate() {
      this.terminated = true;
    }
    emitMessage(data) {
      if (typeof this.onmessage === "function") {
        this.onmessage({ data });
      }
    }
  }

  const flushMicrotasks = async () => {
    for (let i = 0; i < 6; i++) {
      await Promise.resolve();
    }
  };

  const buildMockBatchResult = (reqMsg, avgFloor, shardEq) => {
    const specs = reqMsg.args[0] || [];
    const opts = reqMsg.args[1] || {};
    const themes = ["flooded", "volcanic", "tunnels", "ice"];
    const squadCount = Math.min(4, Math.floor(specs.length / 3));
    const squads = [];
    for (let i = 0; i < squadCount; i++) {
      const members = specs.slice(i * 3, i * 3 + 3);
      const loot = {
        fromFloor: opts.fromFloor || 100,
        toFloor: avgFloor,
        avgFloor,
        floorsCleared: Math.max(10, avgFloor - (opts.fromFloor || 100)),
        guards: 12,
        mult: 1.2,
        money: 120000,
        directShards: 350,
        shardEq,
        geodes: [4, 3, 2, 1, 0.2],
        gemsNonSupreme: 10,
        items: { expCandyBig: 5, expCandyXL: 2 },
        plates: 0.3,
        fossils: 0.4,
        megaStone: 0.1
      };
      squads.push({
        theme: themes[i],
        squad: members,
        reason: `mock-${opts.objective || "floor"}-${i + 1}`,
        sim: {
          valid: true,
          avgFloor,
          avgFloorExact: avgFloor,
          maxFloor: avgFloor + 15,
          minFloor: avgFloor - 12,
          p20: avgFloor - 8,
          shardEq,
          sph: Math.round(shardEq * 2),
          durationMin: 30,
          fromFloor: opts.fromFloor || 100,
          loot
        }
      });
    }
    const totalShardEq = shardEq * squadCount;
    return {
      squads,
      totalLoot: {
        fromFloor: opts.fromFloor || 100,
        toFloor: avgFloor,
        avgFloor,
        floorsCleared: Math.max(10, avgFloor - (opts.fromFloor || 100)) * squadCount,
        guards: 12 * squadCount,
        mult: 1.2,
        money: 120000 * squadCount,
        directShards: 350 * squadCount,
        shardEq: totalShardEq,
        totalSph: totalShardEq * 2,
        avgDurationMin: 30,
        maxDurationMin: 34,
        geodes: [16, 12, 8, 4, 0.8],
        gemsNonSupreme: 40,
        items: { expCandyBig: 20, expCandyXL: 8 },
        plates: 1.2,
        fossils: 1.6,
        megaStone: 0.4
      },
      summary: {
        squadCount,
        requestedSquadCount: opts.squadCount || 4,
        totalMons: squadCount * 3,
        avgFloor,
        avgFloorExact: avgFloor,
        maxFloor: avgFloor + 15,
        minFloor: avgFloor - 12,
        totalShardEq,
        totalSph: totalShardEq * 2,
        avgDurationMin: 30,
        maxDurationMin: 34,
        fromFloor: opts.fromFloor || 100,
        selectedThemes: squads.map((s) => s.theme)
      },
      skippedThemes: [],
      bench: specs.slice(12, 15).map((sp) => ({ spec: sp, bestTheme: "flooded", margin: 12 })),
      baselineComparison: null
    };
  };

  const { window, byId } = bootAppSandbox("#overview", "", { Worker: MockWorker });
  const api = window.__POKECATCH_UI_API;
  assert.equal(window.POKECATCH_UG_WORKER.isWorkerSupported(), true);

  // 1) Switch to #cave (auto_batch): renders pending status immediately & dispatches reqId=1
  api.switchWorkspace("cave");
  assert.equal(workerInstances.length, 1, "MockWorker should be instantiated lazily on first cave solve");
  const w = workerInstances[0];
  assert.equal(w.posted.length, 1);
  const req1 = w.posted[0];
  assert.equal(req1.type, "optimizeBatch");
  assert.ok(Array.isArray(req1.args[0]) && req1.args[0].length >= 12);
  assert.equal(req1.args[0][0]._item, undefined, "Worker payload must strip non-cloneable _item");
  assert.equal(req1.args[0][0]._ugSpecIdx, 0, "Worker payload must stamp _ugSpecIdx for rehydration");

  const summaryEl = byId.get("opt-summary");
  const multiEl = byId.get("opt-cave-multisquad");
  const ctrlEl = byId.get("opt-cave-controls");
  assert.match(summaryEl.innerHTML, /cave-worker-pending/, "Initial async cave solve must render pending banner");
  assert.equal(window._caveBatchCache?.size || 0, 0, "Cache must remain empty while worker is in-flight");

  // 2) Rapidly switch objective floor -> loot before req1 returns: dispatches req2 on same channel
  const fakeLootObj = { dataset: { caveObjective: "loot" }, closest: (s) => (s === "[data-cave-objective]" ? fakeLootObj : null) };
  ctrlEl.dispatchEvent({ type: "click", target: fakeLootObj });
  assert.equal(w.posted.length, 2);
  const req2 = w.posted[1];
  assert.equal(req2.type, "optimizeBatch");
  assert.equal(req2.args[1].objective, "loot");

  // 3) Replay stale req1 response first -> latest-wins MUST drop it without updating DOM or cache
  w.emitMessage({ reqId: req1.reqId, ok: true, result: buildMockBatchResult(req1, 211, 1111), elapsedMs: 12, cached: false });
  await flushMicrotasks();
  assert.equal(window._caveBatchCache?.size || 0, 0, "Stale req1 result must NOT populate _caveBatchCache");
  assert.match(summaryEl.innerHTML, /cave-worker-pending/, "Stale req1 result must NOT replace pending state");

  // 4) Replay latest req2 response -> populates cache, rehydrates _item, and renders 4 full squad cards
  w.emitMessage({ reqId: req2.reqId, ok: true, result: buildMockBatchResult(req2, 345, 5678), elapsedMs: 18, cached: false });
  await flushMicrotasks();
  assert.equal(window._caveBatchCache?.size, 1, "Latest req2 result must populate _caveBatchCache");
  const cachedEntry = [...window._caveBatchCache.values()][0];
  assert.ok(cachedEntry.batchRes.squads[0].squad[0]._item, "_item must be rehydrated on squad specs after Worker round-trip");
  assert.doesNotMatch(summaryEl.innerHTML, /cave-worker-pending/, "Completed async render must remove pending banner");
  assert.equal((multiEl.innerHTML.match(/class="cave-squad-card /g) || []).length, 4, "Completed async render must display 4 squad cards");
  assert.equal(multiEl.style.opacity, "", "Pending opacity dimming must be cleared after completion");
  assert.match(summaryEl.innerHTML, /345F/);
  assert.doesNotMatch(summaryEl.innerHTML + multiEl.innerHTML, /\bNaN\b|\bundefined\b/);

  // 5) Trigger req3 (objective -> sph), navigate away to overview, then import a save via applySaveText:
  //    must post clearCache to Worker AND reject late req3 from old epoch!
  const fakeSphObj = { dataset: { caveObjective: "sph" }, closest: (s) => (s === "[data-cave-objective]" ? fakeSphObj : null) };
  ctrlEl.dispatchEvent({ type: "click", target: fakeSphObj });
  const req3 = w.posted.find((m) => m.type === "optimizeBatch" && m.args[1].objective === "sph");
  assert.ok(req3, "Switching objective to sph should dispatch req3");

  api.switchWorkspace("overview");
  const minimalSave = {
    trainer: { name: "WorkerEpochTester", tag: "9001" },
    money: 100000,
    stats: { playMs: 3600000 },
    mons: [{ id: 150, uid: "u_m2", level: 100, rank: 5, shiny: true, reg: "kanto" }],
    team: ["u_m2"],
    adv: { badges: ["Maître"] },
    under: { best: 120, extra: 0 }
  };
  api.applySaveText(JSON.stringify(minimalSave), { source: "file" }, true, false, true);

  assert.ok(
    w.posted.some((m) => m.type === "clearCache"),
    "applySaveText must invoke POKECATCH_UG_WORKER.clearCache() and post clearCache to Worker"
  );
  assert.equal(window._caveBatchCache?.size || 0, 0, "applySaveText must clear _caveBatchCache");

  // Late response for req3 (old epoch) arrives after save import -> must be discarded by ugWorkerEpoch guard
  w.emitMessage({ reqId: req3.reqId, ok: true, result: buildMockBatchResult(req3, 299, 4321), elapsedMs: 25, cached: false });
  await flushMicrotasks();
  assert.equal(window._caveBatchCache?.size || 0, 0, "Late old-epoch Worker response must NOT pollute new save cache");
});


test("v0.6.41 overview and companion show a separate Ditto slot alongside two supports", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  const save = { trainer: { name: "Demo" }, mons: [], pension: { pts: 2500, mons: [
    { mon: { id: 25, level: 20 } },
    { sup: 1, lay: 1, mon: { id: 132, shiny: false, level: 35 } },
    { sup: 1, mon: { id: 132, shiny: true, rank: 5, level: 50 } },
    { sup: 1, mon: { id: 494, level: 60 } }
  ] } };
  api.applySaveText(JSON.stringify(save), {}, true);
  const { pensionLay, pensionSupports } = api.getState().importedSave;
  assert.equal(pensionLay.shiny, false);
  assert.equal(pensionSupports.length, 2);
  assert.equal(pensionSupports[0].shiny, true);
  const overview = byId.get("overview-daily-cockpit").innerHTML;
  assert.match(overview, /4 寄养/);
  assert.match(overview, /客位 1 · 支援 2 · 百变怪专位/);
  assert.match(overview, /闪百变 ×1\.30/);
  const summary = byId.get("save-summary").innerHTML;
  assert.match(summary, /Lv\.35 · 配对专位/);
  assert.match(summary, /Lv\.50 R5 · 支援/);

  const panel = { chrome: { runtime: { getManifest: () => require("../allinone/manifest.json") } } };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "allinone/companion/sidepanel.js"), "utf8"), panel);
  const settings = panel.PcgSidePanel.renderSettingsTabHtml({ live: {}, save, qolPrefs: {}, prefs: {} });
  assert.match(settings, /培育 Lv\.4 · 客位 1 · 支援 2 · 百变怪专位/);
  assert.match(settings, /自动演算 \(v0\.6\.422\)/);

  save.pension.mons.splice(2);
  api.applySaveText(JSON.stringify(save), {}, true);
  const alone = byId.get("overview-daily-cockpit").innerHTML;
  assert.match(alone, /2 寄养/);
  assert.match(alone, /客位 1 · 支援 0 · 百变怪专位/);
  assert.doesNotMatch(alone, /闪百变/);
});

test("both manual egg preview menus match the seven shiny Ditto multipliers", () => {
  const { PENSION } = require("../model-data.js");
  for (const dir of ["viewer", "allinone/companion/viewer"]) {
    const html = fs.readFileSync(path.join(ROOT, dir, "蛋闪.html"), "utf8");
    const select = html.match(/<select id="eggDitto">([\s\S]*?)<\/select>/)[1];
    const values = [...select.matchAll(/value="([\d.]+)">闪光百变怪/g)].map(m => +m[1]);
    assert.deepEqual(values, PENSION.SUPPORTS.eggs.v);
    assert.match(html, /10%–25% 双胞胎概率/);
  }
});

test("nursery rows use normalized stats, preserve legacy guests and never render save HTML", () => {
  const { window, byId, storage } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  const attack = '<img src=x onerror=alert(42)>';
  const save = { trainer: { name: "Demo" }, mons: [], pension: { mons: [
    { id: 25, level: 20 },
    { sup: 1, mon: { id: 132, shiny: true, level: attack, rank: attack } },
    { mon: { id: attack, level: 1 } }
  ] } };
  api.applySaveText("\uFEFF" + JSON.stringify(save), {}, true);
  assert.deepEqual(JSON.parse(storage.get("pokecatch_guide_cached_save_v1")), save);
  api.applySaveText(JSON.stringify({ localStorage: { "gachamon-save-v1": "\uFEFF" + JSON.stringify(save) } }), {}, true, false, true);
  assert.deepEqual(JSON.parse(storage.get("pokecatch_guide_cached_save_v1")), save);
  const html = byId.get("save-summary").innerHTML;
  assert.ok(!html.includes(attack));
  assert.match(html, /客位 1 · 支援 1/);
  assert.match(html, /Lv\.1 · 支援/);
  assert.match(byId.get("overview-daily-cockpit").innerHTML, /1 \/ 1 槽空闲可派/);
  const before = api.getState().importedSave;
  const cached = [...storage];
  for (const damaged of ["{", "{}", '{"trainer":"x","mons":[]}', '{"trainer":{},"fmt":2,"mz":{"m":[[0,null]]}}',
    '{"trainer":{},"mons":[{"id":-1}]}', '{"trainer":{},"mons":[],"team":{}}']) {
    assert.throws(() => api.applySaveText(damaged, {}, true));
    assert.equal(api.getState().importedSave, before);
    assert.deepEqual([...storage], cached);
  }
});

test("file reads cannot resurrect a cleared save or replace a newer import, and reader errors surface", () => {
  const readers = [];
  class FileReader {
    readAsText(file) { this.result = file; readers.push(this); }
  }
  const { window, byId } = bootAppSandbox("", "", { FileReader });
  const api = window.__POKECATCH_UI_API;
  const input = byId.get("save-file-input");
  const load = name => input.dispatchEvent({ type: "change", target: { files: [JSON.stringify({ trainer: { name }, mons: [] })] } });
  load("old");
  load("new");
  readers[1].onload();
  readers[0].onload();
  assert.match(api.getState().importedSave.trainerName, /^new#/);
  load("late");
  byId.get("save-clear-btn").click();
  readers[2].onload();
  assert.equal(api.getState().importedSave, null);
  load("unreadable");
  readers[3].onerror();
  assert.equal(byId.get("save-error").hidden, false);
});

test("guide sync pins bookmarklet replies, accepts supported HTTPS hosts and ignores stale pull ids and timers", () => {
  const timers = [], requests = [];
  const { window, byId } = bootAppSandbox("", "", {
    setTimeout(fn, ms) { if (ms === 3500) timers.push(fn); return 1; },
    postMessage(msg) { if (msg.type === "pokecatch-request-sync") requests.push(msg.reqId); }
  });
  const state = () => window.__POKECATCH_UI_API.getState().importedSave;
  const send = (data, origin = window.location.origin, source = window) => window.dispatchEvent({ type: "message", data, origin, source });
  const sync = (name, reqId) => ({ type: "pokecatch-save-sync", reqId, saveJson: JSON.stringify({ trainer: { name }, mons: [] }) });
  for (const origin of ["https://pokecatch-online.app.evil.org", "http://pokecatch-online.app", "https://evilpokecatch-online.pages.dev"]) send(sync("bad"), origin);
  assert.equal(state(), null);
  for (const host of ["pokecatch-online.pages.dev", "pokecatch-online.netlify.app", "www.pokecatch-online.netlify.app", "x.pokecatch-online.app"]) {
    const ack = [];
    send(sync(host), "https://" + host, { postMessage(_, target) { ack.push(target); } });
    assert.equal(state().trainerName, host + "#0000");
    assert.deepEqual(ack, ["https://" + host]);
  }
  const posted = [];
  const bookmark = byId.get("bookmarklet-link").href.replace(/^javascript:/, "");
  vm.runInNewContext(bookmark, {
    localStorage: { getItem: () => "save" }, setInterval(fn) { fn(); return 1; }, setTimeout() {},
    window: { open: () => ({ postMessage(_, origin) { posted.push(origin); } }), addEventListener() {} }
  });
  assert.deepEqual(posted, [window.location.origin]);
  send({ type: "pokecatch-userscript-ready" });
  const btn = byId.get("header-refresh-save-btn");
  btn.click();
  send(sync("first", requests[0]));
  btn.click();
  timers[0]();
  send(sync("obsolete", requests[0]));
  assert.equal(state().trainerName, "first#0000");
  send(sync("second", requests[1]));
  assert.equal(state().trainerName, "second#0000");
  btn.click();
  byId.get("save-clear-btn").click();
  send(sync("cleared", requests[2]));
  assert.equal(state(), null);
});

test("cached JSON survives malformed display metadata and unvalidated text is never forwarded", () => {
  for (const valid of [true, false]) {
    const raw = valid ? '{"trainer":{"name":"Cached"},"mons":[]}' : '{"trainer":1}';
    const sent = [];
    const { window } = bootAppSandbox("", "", {
      localStorage: { getItem: k => k.includes("cached_save") ? raw : "{", setItem() {} },
      PokecatchOfflinePredictor: { syncSave: value => sent.push(value) }
    });
    window.__POKECATCH_UI_API.switchWorkspace("offline");
    assert.equal(sent.at(-1), valid ? raw : "");
  }
});

test("phase-two shields use their own cooldown, attack count, known type and Paris reset", () => {
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : [FixedDate.now()])); }
    static now() { return Date.parse("2026-12-31T16:59:00Z"); }
  }
  const { window, byId } = bootAppSandbox("", "", { Date: FixedDate });
  const api = window.__POKECATCH_UI_API;
  const save = { trainer: {}, mons: [{ id: 25, level: 100, uid: "a" }, { id: 26, level: 100, uid: "b" }],
    wb: { used: { a: true }, s2: { day: "2026-12-30", used: { b: 1 }, n: 2, type: "water" } } };
  const apply = () => api.applySaveText(JSON.stringify(save), {}, true, false, true);
  const table = () => byId.get("opt-table-body").innerHTML;
  apply();
  api.switchWorkspace("optimizer", "world", false);
  byId.get("opt-pool").value = "save";
  byId.get("opt-target").value = "shield_r5";
  api.renderOptimizer();
  const dmg = window.POKECATCH_RAID_MODEL.shieldAttack([save.mons[0]], 1, "water").damage;
  assert.ok(table().includes(dmg.toLocaleString("zh-CN")));
  assert.match(byId.get("opt-summary").innerHTML, /二阶段.*已计克制/);
  save.wb.s2.used.a = true;
  apply();
  assert.equal(table(), "");
  save.wb.s2.n = 3;
  apply();
  assert.match(byId.get("opt-summary").innerHTML, /次数已用完/);
  FixedDate.now = () => Date.parse("2026-12-31T17:00:00Z");
  api.renderOptimizer();
  assert.ok(table());
  assert.doesNotMatch(byId.get("opt-summary").innerHTML, /已计克制/);
});

test("cave shortlist carries Arceus stats and applies active, daily and same-colour rests before the solver", () => {
  const { window, byId } = bootAppSandbox();
  const api = window.__POKECATCH_UI_API;
  const sim = window.POKECATCH_SIM_ENGINE;
  const mons = [49301,49302,49303,49304,25,26,6,9].map((id, i) => ({ id, uid: "m"+i, shiny: i === 3, rank: 5, level: 100 }));
  const save = { trainer: {}, mons, under: { slots: [{ theme: "volcanic", mons: [{ id: 49300, uid: "away", rank: 5, level: 100 }] }] } };
  const apply = () => api.applySaveText(JSON.stringify(save), {}, false, false, true);
  apply();
  assert.equal(api.getCandidateRoster("save").find(m => m.id === 49301).godStat, 0.04);
  const calls = [];
  sim.optimizeUndergroundSquad = (_, specs) => {
    calls.push(specs);
    return { squad: [specs.find(m => sim.isArceusId(m.id)) || specs[0]], sim: null };
  };
  api.switchWorkspace("optimizer", "cave", false);
  const run = () => {
    byId.get("opt-pool").value = "save";
    byId.get("opt-target").value = "ancient";
    calls.length = 0;
    api.renderOptimizer();
    return calls.map(specs => specs.filter(m => sim.isArceusId(m.id)));
  };
  let waves = run();
  assert.equal(waves[0].length, 1);
  assert.equal(waves[0][0].godStat, 0.01);
  assert.equal(waves[0][0].shiny, true);
  save.under = { day: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date()), used: { m0: true } };
  apply();
  assert.equal(run()[0].length, 1);
  save.under.used = {};
  apply();
  waves = run();
  assert.equal(waves[0].length, 4);
  assert.equal(waves[1].length, 1);
  assert.equal(waves[2].length, 0);
});

test("daily Bloc target is never parsed as markup and supreme gem deficits are separate from purchasable shards", () => {
  const { window, byId } = bootAppSandbox();
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const save = { trainer: {}, mons: [{ id: 49317, level: 100, rank: 4, uid: "a" }],
    bloc: { played: day, last: { boss: '1"><img src=x onerror=alert(7)>' } } };
  window.__POKECATCH_UI_API.applySaveText(JSON.stringify(save), {}, true);
  assert.doesNotMatch(byId.get("daily-broadcast").innerHTML, /<img src=x/);
  assert.match(byId.get("daily-broadcast").innerHTML, /data-bloc-jump="universal"/);
  const budget = byId.get("save-gem-planner").innerHTML;
  assert.match(budget, /可购买部分 <strong>0<\/strong> 碎，另缺至尊 <strong>5<\/strong>/);
  assert.doesNotMatch(budget, /25,000|NaN|undefined/);
});

test("clearing the save invalidates a queued boss scan before it can repopulate the cache", () => {
  const queued = [];
  const { window, byId } = bootAppSandbox("", "", {
    setTimeout(fn, ms) { if (!ms) queued.push(fn); return queued.length; }
  });
  const api = window.__POKECATCH_UI_API;
  api.applySaveText(JSON.stringify({ trainer: {}, mons: [{ id: 25, level: 100, uid: "a" }] }), {}, true);
  const btn = { dataset: { openBossScan: "1" }, closest: s => s === "[data-open-boss-scan]" ? btn : null };
  window.document.dispatchEvent({ type: "click", target: btn });
  queued.length = 0;
  api.startBossBatchScan();
  assert.ok(queued.length);
  const oldStep = queued.pop();
  byId.get("save-clear-btn").click();
  oldStep();
  assert.equal(window._bossScanCache.size, 0);
  assert.doesNotMatch(byId.get("boss-scan-panel").innerHTML, /正在模拟实机对战|data-scan-jump=/);
});

test("changing accounts detaches the old JSON file and invalidates pending picker, file and clipboard reads", async () => {
  let picks = 0, reads = 0, finishPaste, finishPick, rejectRead;
  const save = name => JSON.stringify({ trainer: { name }, mons: [] });
  const handle = { getFile() {
    if (++reads === 1) return Promise.resolve(save("local"));
    return new Promise((_, reject) => { rejectRead = reject; });
  } };
  const { window, byId } = bootAppSandbox("", "", {
    FileReader: class { readAsText(file) { this.result = file; this.onload(); } },
    showOpenFilePicker() {
      if (++picks === 1) return Promise.resolve([handle]);
      return new Promise(resolve => { finishPick = resolve; });
    },
    navigator: { clipboard: { readText: () => new Promise(resolve => { finishPaste = resolve; }) } }
  });
  const tick = () => new Promise(resolve => setImmediate(resolve));
  const api = window.__POKECATCH_UI_API;
  const refresh = () => byId.get("header-refresh-save-btn").click();
  refresh();
  await tick();
  assert.match(api.getState().importedSave.trainerName, /^local#/);
  refresh();
  api.applySaveText(save("second"), { source: "clipboard" }, true);
  rejectRead(new Error("old handle unavailable"));
  await tick();
  assert.equal(picks, 1);
  refresh();
  assert.equal(picks, 2);
  assert.equal(reads, 2);
  byId.get("save-paste-btn").click();
  byId.get("save-clear-btn").click();
  finishPaste(save("late"));
  finishPick([handle]);
  await tick();
  assert.equal(reads, 2);
  assert.equal(api.getState().importedSave, null);
});

test("worldShieldState does not coerce empty day or edition strings to 0 and falsely mark active rounds stale", () => {
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : [FixedDate.now()])); }
    static now() { return Date.parse("2026-12-31T16:59:00Z"); }
  }
  const { window, byId } = bootAppSandbox("", "", { Date: FixedDate });
  const api = window.__POKECATCH_UI_API;
  // shieldDate = 2026-12-30, first = 2026-12-29 -> days = 1 (days % 7 === 1 < SHIELD_DAYS).
  // Previously Number("") === 0 !== 1 falsely marked s2 stale and ignored used/n/type.
  const save = {
    trainer: {},
    mons: [{ id: 25, level: 100, uid: "a" }, { id: 26, level: 100, uid: "b" }],
    wb: {
      fight: { first: Date.parse("2026-12-29T17:00:00Z") },
      s2: { ed: "", day: "", used: { b: 1 }, n: 2, type: "water" }
    }
  };
  api.applySaveText(JSON.stringify(save), {}, true, false, true);
  api.switchWorkspace("optimizer", "world", false);
  byId.get("opt-pool").value = "save";
  byId.get("opt-target").value = "shield_r5";
  api.renderOptimizer();
  assert.match(byId.get("opt-summary").innerHTML, /二阶段.*已计克制/);
  assert.match(byId.get("opt-summary").innerHTML, /1 队/);
  assert.equal(byId.get("opt-table-body").innerHTML.includes("雷丘"), false);
});

test("switching a saved Arceus between normal and shiny in a manual boss trial uses the correct bonus", () => {
  const { window, byId } = bootAppSandbox("#optimizer/boss");
  const api = window.__POKECATCH_UI_API;
  const mons = [493, 49301, 49302].map((id, i) => ({ id, uid: "a" + i, shiny: i === 2, rank: 5, level: 100 }));
  api.applySaveText(JSON.stringify({ trainer: {}, mons }), {}, true, false, true);
  const panel = byId.get("opt-boss-custom-diag");
  const original = window.POKECATCH_SIM_ENGINE;
  let slot;
  window.POKECATCH_SIM_ENGINE = {
    ...original,
    simulateBossSquad: (_id, _tier, squad) => {
      slot = squad[0];
      return { winRate: 25, avgTurns: 18, avgKOs: 4 };
    }
  };
  function change(name, props) {
    const target = { ...props, getAttribute: () => "0", closest: sel => sel === "[data-boss-custom-" + name + "]" ? target : null };
    panel.dispatchEvent({ type: "change", target });
  }
  change("select", { value: "u:a0" });
  assert.equal(slot.godStat, 0.02);
  change("shiny", { checked: true });
  assert.equal(slot.godStat, 0.01);
  change("shiny", { checked: false });
  assert.equal(slot.godStat, 0.02);
});

test("Arceus trials reject and clear loans while Mewtwo trials still simulate them", () => {
  const { window, byId } = bootAppSandbox("#optimizer/world");
  const api = window.__POKECATCH_UI_API;
  const save = {
    trainer: { name: "Arceus" }, adv: { unlocked: 105 }, dex: {},
    mons: [
      { uid: "own", id: 68, level: 100, rank: 2 },
      { uid: "copy", id: 68, level: 100, rank: 5, borrowed: true },
      { uid: "flag", id: 6, level: 100, _borrowed: true },
      { uid: "source", id: 9, level: 100, sourceUid: "f:c:z" },
      { uid: "f:a:x", id: 150, level: 100, rank: 5 },
      { uid: "lent", id: 445, level: 100, rank: 5, isLent: true }
    ],
    fl: { copies: { "f:b:y": { id: 25, level: 100 } } }
  };
  api.applySaveText(JSON.stringify(save), { source: "file" }, true, false, true);
  for (const bossId of [493, 49300, 49317]) {
    const roster = api.getCandidateRoster("save", { bossId });
    assert.deepEqual(Array.from(roster, m => m.uid), ["own"]);
  }
  const mewtwoRoster = api.getCandidateRoster("save", { bossId: 150 });
  assert.ok(mewtwoRoster.some(m => m.uid === "copy" && m.borrowed));

  const panel = byId.get("opt-boss-custom-diag");
  byId.get("opt-pool").value = "save";
  byId.get("opt-target").value = "shield_r5";
  api.renderOptimizer();
  assert.equal(panel.hidden, true);
  assert.match(byId.get("opt-summary").innerHTML, /1 队 · 1 只/);

  byId.get("opt-target").value = "capture_speed";
  api.renderOptimizer();
  const result = [...window._worldCaptureCache.values()].at(-1);
  assert.deepEqual(Array.from(result.squad, m => m.uid), ["own"]);
  assert.equal(panel.hidden, false);
  const loadRec = panel.querySelectorAll("[data-boss-custom-action]").find(btn => btn.dataset.bossCustomAction === "load-rec");
  panel.dispatchEvent({ type: "click", target: loadRec });
  assert.match(panel.innerHTML, /挑战阿尔宙斯不可借用好友宝可梦/);
  for (const slot of panel.querySelectorAll("[data-boss-custom-select]")) {
    assert.deepEqual(slot.options.map(o => o.value), ["", "u:own"]);
  }
  assert.doesNotMatch(panel.innerHTML, /借入|\(\+1借\)/);

  api.switchWorkspace("optimizer", "boss", false);
  byId.get("opt-target").value = "150";
  api.renderOptimizer();
  assert.doesNotMatch(panel.innerHTML, /挑战阿尔宙斯不可借用好友宝可梦/);
  const select = panel.querySelectorAll("[data-boss-custom-select]")[1];
  assert.ok(select.options.some(o => o.value === "b:f:b:y"));
  select.value = "b:f:b:y";
  const trials = [];
  const original = window.POKECATCH_SIM_ENGINE;
  window.POKECATCH_SIM_ENGINE = {
    ...original,
    simulateBossSquad: (id, tier, squad) => {
      trials.push([id, Array.from(squad, m => m.id)]);
      return { winRate: 31, avgTurns: 5, avgKOs: 1.2 };
    }
  };
  panel.dispatchEvent({ type: "change", target: select });
  assert.deepEqual(trials.pop(), [150, [68, 25]]);
  assert.match(panel.innerHTML, /含 1 只借入/);

  // Fix the cached recommendation so the difference is independent of simulation randomness.
  result.sim.winRate = 100;
  api.switchWorkspace("optimizer", "world", false);
  assert.equal(panel.hidden, true);
  byId.get("opt-target").value = "capture_speed";
  api.renderOptimizer();
  assert.deepEqual(trials.pop(), [493, [68]]);
  assert.match(panel.innerHTML, /#2 空槽位/);
  assert.match(panel.innerHTML, /挑战阿尔宙斯不可借用好友宝可梦/);
  assert.doesNotMatch(panel.innerHTML, /借入|b:f:b:y/);
  // Even a queued change event from the old dropdown must not reinsert its loan.
  panel.dispatchEvent({ type: "change", target: select });
  assert.deepEqual(trials.pop(), [493, [68]]);
  assert.match(panel.innerHTML, /#2 空槽位/);
  assert.match(panel.innerHTML, /胜率 31%/);
  assert.match(panel.innerHTML, /均倒 1\.2 只/);
  assert.match(panel.innerHTML, /比推荐队低 69%/);
  assert.doesNotMatch(panel.innerHTML, /比推荐队低\s*-/);
  window.POKECATCH_SIM_ENGINE = original;
  api.switchWorkspace("optimizer", "boss", false);
  assert.match(panel.innerHTML, /#2 空槽位/);
  assert.doesNotMatch(panel.innerHTML, /含 1 只借入/);
});
