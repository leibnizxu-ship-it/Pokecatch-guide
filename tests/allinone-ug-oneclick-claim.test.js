const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ALLINONE_DIR = path.join(__dirname, "../allinone");
const readAllinone = (rel) => fs.readFileSync(path.join(ALLINONE_DIR, rel), "utf8");

function makeMockElement(tag, attrs = {}, textContent = "") {
  const listeners = new Map();
  const children = [];
  const classSet = new Set(String(attrs.class || "").split(/\s+/).filter(Boolean));
  const attrMap = new Map(Object.entries(attrs).map(([k, v]) => [k, String(v)]));
  const el = {
    tagName: String(tag || "div").toUpperCase(),
    nodeType: 1,
    isConnected: true,
    disabled: Boolean(attrs.disabled),
    hidden: false,
    textContent,
    style: {},
    dataset: {},
    parentNode: null,
    children,
    get id() { return attrMap.get("id") || ""; },
    set id(v) { attrMap.set("id", String(v)); },
    classList: {
      add(...cs) { cs.forEach((c) => classSet.add(c)); },
      remove(...cs) { cs.forEach((c) => classSet.delete(c)); },
      contains(c) { return classSet.has(c); }
    },
    getAttribute(k) { return attrMap.has(k) ? attrMap.get(k) : null; },
    setAttribute(k, v) {
      attrMap.set(k, String(v));
      if (k.startsWith("data-")) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        el.dataset[camel] = String(v);
      }
    },
    removeAttribute(k) { attrMap.delete(k); },
    appendChild(child) {
      child.parentNode = el;
      children.push(child);
      return child;
    },
    remove() {
      el.isConnected = false;
      if (el.parentNode && Array.isArray(el.parentNode.children)) {
        const i = el.parentNode.children.indexOf(el);
        if (i >= 0) el.parentNode.children.splice(i, 1);
      }
      el.parentNode = null;
    },
    getClientRects() { return el.hidden || !el.isConnected ? [] : [{ width: 40, height: 24 }]; },
    getBoundingClientRect() { return { left: 10, top: 10, width: 40, height: 24 }; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = listeners.get(type);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    dispatchEvent(ev) {
      ev.target = ev.target || el;
      for (const fn of [...(listeners.get(ev.type) || [])]) fn(ev);
      return true;
    },
    click() {
      if (typeof el.onclick === "function") el.onclick({ target: el });
      el.dispatchEvent({ type: "click", target: el });
    },
    matches(sel) {
      return matchesSimple(el, sel);
    },
    closest(sel) {
      let cur = el;
      while (cur) {
        if (matchesSimple(cur, sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    },
    querySelector(sel) {
      return queryAll(el, sel)[0] || null;
    },
    querySelectorAll(sel) {
      return queryAll(el, sel);
    }
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith("data-")) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
      el.dataset[camel] = String(v);
    }
  }
  return el;
}

function matchesPart(el, part) {
  if (!el || el.nodeType !== 1) return false;
  let rest = part.trim();
  if (!rest) return false;
  const tagM = /^[a-z0-9-]+/i.exec(rest);
  if (tagM) {
    if (el.tagName !== tagM[0].toUpperCase()) return false;
    rest = rest.slice(tagM[0].length);
  }
  while (rest.length) {
    if (rest[0] === "#") {
      const m = /^#([a-z0-9_-]+)/i.exec(rest);
      if (!m || el.getAttribute("id") !== m[1]) return false;
      rest = rest.slice(m[0].length);
    } else if (rest[0] === ".") {
      const m = /^\.([a-z0-9_-]+)/i.exec(rest);
      if (!m || !el.classList.contains(m[1])) return false;
      rest = rest.slice(m[0].length);
    } else if (rest[0] === "[") {
      const m = /^\[([a-z0-9_-]+)(?:="([^"]*)")?\]/i.exec(rest);
      if (!m) return false;
      const val = el.getAttribute(m[1]);
      if (m[2] !== undefined ? val !== m[2] : val === null) return false;
      rest = rest.slice(m[0].length);
    } else {
      return false;
    }
  }
  return true;
}

function matchesSimple(el, selector) {
  const groups = String(selector || "").split(",").map((s) => s.trim()).filter(Boolean);
  for (const grp of groups) {
    const parts = grp.split(/\s+/);
    if (!matchesPart(el, parts[parts.length - 1])) continue;
    let cur = el.parentNode;
    let ok = true;
    for (let i = parts.length - 2; i >= 0; i--) {
      let hit = false;
      while (cur) {
        if (matchesPart(cur, parts[i])) {
          hit = true;
          cur = cur.parentNode;
          break;
        }
        cur = cur.parentNode;
      }
      if (!hit) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}

function queryAll(rootNode, selector) {
  const out = [];
  const walk = (node) => {
    for (const child of node.children || []) {
      if (matchesSimple(child, selector)) out.push(child);
      walk(child);
    }
  };
  walk(rootNode);
  return out;
}

function createEmbedHarness(opts = {}) {
  const docListeners = new Map();
  const winListeners = new Map();
  const body = makeMockElement("body");
  const head = makeMockElement("head");
  const docEl = makeMockElement("html");
  docEl.appendChild(head);
  docEl.appendChild(body);

  const screenUg = makeMockElement("div", { id: "screen-underground", class: "screen active" });
  const ugRoot = makeMockElement("div", { id: "ug-root" });
  const ugWrap = makeMockElement("div", { class: "ug", "data-tab": "exp" });
  const ugBays = makeMockElement("div", { "data-ug-bays": "1" });
  const modalRoot = makeMockElement("div", { id: "modal-root" });
  ugWrap.appendChild(ugBays);
  ugRoot.appendChild(ugWrap);
  screenUg.appendChild(ugRoot);
  body.appendChild(screenUg);
  body.appendChild(modalRoot);

  const document = {
    documentElement: docEl,
    body,
    head,
    hidden: false,
    getElementById(id) {
      return queryAll(docEl, `#${id}`)[0] || null;
    },
    querySelector(sel) {
      return queryAll(docEl, sel)[0] || null;
    },
    querySelectorAll(sel) {
      return queryAll(docEl, sel);
    },
    createElement(tag) {
      return makeMockElement(tag);
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = docListeners.get(type);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    dispatchCaptureClick(target) {
      const ev = { type: "click", target, isTrusted: true };
      for (const fn of [...(docListeners.get("click") || [])]) fn(ev);
    }
  };

  let prefs = Object.assign({ pageEmbeds: false, ugOneClickClaim: true, globalPause: false }, opts.prefs || {});
  let pilotBusy = Boolean(opts.pilotBusy);
  const prefListeners = new Set();

  let save = opts.save || { under: { slots: [], n: 10 }, mons: [] };
  let analyzeResult = opts.analysis || { ready: true, orderMatters: false, takeOrder: [], runs: [] };

  const events = [];
  let activeObservers = 0;
  class FakeMutationObserver {
    constructor(cb) { this.cb = cb; this.connected = false; }
    observe() { if (!this.connected) { this.connected = true; activeObservers++; } }
    disconnect() { if (this.connected) { this.connected = false; activeObservers--; } }
  }

  function mountReadyBay(bay, bayOpts = {}) {
    const bayEl = makeMockElement("div", { class: "ug-bay done", "data-bay": String(bay) });
    const rc = makeMockElement("div", { class: "ug-rc" });
    const takeBtn = makeMockElement("button", { class: "btn gold", "data-ug-take": String(bay) }, "领取");
    takeBtn.onclick = () => {
      events.push(`take:${bay}`);
      save.under.slots = (save.under.slots || []).filter((s) => s.bay !== bay);
      // Simulate live game v0.6.41 Do(Dt): replaces data-ug-take with data-ug-paid + .ug-rc
      bayEl.children.length = 0;
      const paidRc = makeMockElement("div", { class: "ug-rc" });
      if (bayOpts.recordText) {
        const note = makeMockElement("div", { class: "ug-rc-n" });
        note.appendChild(makeMockElement("span", {}, bayOpts.recordText));
        paidRc.appendChild(note);
      }
      if (bayOpts.shinyFossil) {
        const mon = makeMockElement("span", { class: "ug-rc-i top mon", title: `${bayOpts.shinyFossil} · 新发现！` });
        mon.appendChild(makeMockElement("span", { class: "new" }, "NEW"));
        mon.appendChild(makeMockElement("i", { class: "shiny-ico" }));
        paidRc.appendChild(mon);
      }
      const paidBtn = makeMockElement("button", { class: "btn gold", "data-ug-paid": String(bay) }, "太棒了！");
      paidBtn.onclick = () => {
        events.push(`paid:${bay}`);
        bayEl.children.length = 0;
        bayEl.classList.remove("done");
        bayEl.classList.add("idle");
        bayEl.appendChild(makeMockElement("button", { class: "ug-slot plus", "data-ug-slot": `${bay}.0` }));
        if (bayOpts.spawnModalOnPaid) {
          const dlg = makeMockElement("div", { class: "modal evo-modal" });
          modalRoot.appendChild(dlg);
        }
      };
      paidRc.appendChild(paidBtn);
      bayEl.appendChild(paidRc);
    };
    rc.appendChild(takeBtn);
    bayEl.appendChild(rc);
    ugBays.appendChild(bayEl);
    return { bayEl, takeBtn };
  }

  const ctx = {
    document,
    MutationObserver: FakeMutationObserver,
    setTimeout,
    clearTimeout,
    CustomEvent: class CustomEvent { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = winListeners.get(type);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    PCG_QOL: {
      getPrefs: () => prefs,
      getPref: (k) => prefs[k],
      isPilotBusy: () => pilotBusy,
      readSave: () => save,
      readRawSave: () => JSON.stringify(save),
      pollUI: () => () => {},
      onPrefsChange: (fn) => { prefListeners.add(fn); return () => prefListeners.delete(fn); },
      ready: () => Promise.resolve(prefs)
    },
    PCC: {
      now: () => 2000,
      save: { read: () => save },
      underground: { analyze: () => analyzeResult }
    }
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;

  vm.runInNewContext(readAllinone("companion/qol/qol-embed-underground.js"), ctx);

  return {
    ctx,
    document,
    events,
    modalRoot,
    mountReadyBay,
    getActiveObservers: () => activeObservers,
    setPilotBusy: (v) => { pilotBusy = Boolean(v); },
    setPrefs: (patch) => {
      prefs = Object.assign({}, prefs, patch);
      for (const fn of prefListeners) fn(prefs, Object.keys(patch));
    },
    setSave: (s) => { save = s; },
    setAnalysis: (a) => { analyzeResult = a; }
  };
}

test("ugOneClickClaim defaults to true and can be opted out across qol-core, bg-companion and sidepanel", () => {
  const coreCtx = {
    document: { readyState: "loading", addEventListener() {} },
    addEventListener() {}
  };
  vm.runInNewContext(readAllinone("companion/qol/qol-core.js"), coreCtx);

  const bgCtx = { chrome: { runtime: { id: "t", onMessage: { addListener() {} } }, storage: { local: {} } } };
  vm.runInNewContext(readAllinone("companion/bg-companion.js"), bgCtx);

  const spCtx = { document: { readyState: "loading", addEventListener() {} }, addEventListener() {} };
  vm.runInNewContext(readAllinone("companion/sidepanel.js"), spCtx);

  for (const normalize of [
    coreCtx.PCG_QOL.normalizePrefs,
    bgCtx.PcgCompanionBackground.normalizeQolPrefs,
    spCtx.PcgSidePanel.normalizeQolPrefs
  ]) {
    assert.equal(normalize({}).ugOneClickClaim, true);
    assert.equal(normalize({ ugOneClickClaim: false }).ugOneClickClaim, false);
    assert.equal(normalize({ ugOneClickClaim: true }).ugOneClickClaim, true);
  }
});

test("native #ug-root [data-ug-take] click auto-confirms [data-ug-paid] in 1 click even when pageEmbeds is off", async () => {
  const h = createEmbedHarness({ prefs: { pageEmbeds: false, ugOneClickClaim: true } });
  await new Promise((r) => setTimeout(r, 10));

  const { takeBtn } = h.mountReadyBay(0, { shinyFossil: "化石翼龙", recordText: "新纪录！" });
  // Simulate a single user click on the game's native take button
  h.document.dispatchCaptureClick(takeBtn);
  takeBtn.click();

  await new Promise((r) => setTimeout(r, 160));
  assert.deepEqual(h.events, ["take:0", "paid:0"]);
  assert.ok(h.document.querySelector('#ug-root [data-ug-slot="0.0"]'), "bay immediately returned to idle");
  assert.equal(h.document.querySelector('#ug-root [data-ug-paid="0"]'), null);
  assert.equal(h.getActiveObservers(), 0, "observer disconnected with zero idle overhead");

  const toast = h.document.getElementById("pcg-ug-claim-toast");
  assert.ok(toast, "notable drops toast shown");
  assert.match(toast.textContent, /化石翼龙/);
  assert.match(toast.textContent, /新纪录/);

  h.ctx.PCG_EMBED_UG.destroy();
});

test("native auto-confirm respects ugOneClickClaim=false, globalPause and pilotBusy", async () => {
  for (const mode of ["optOut", "paused", "pilotBusy"]) {
    const h = createEmbedHarness({
      prefs: {
        pageEmbeds: false,
        ugOneClickClaim: mode !== "optOut",
        globalPause: mode === "paused"
      },
      pilotBusy: mode === "pilotBusy"
    });
    await new Promise((r) => setTimeout(r, 10));

    const { takeBtn } = h.mountReadyBay(1);
    h.document.dispatchCaptureClick(takeBtn);
    takeBtn.click();

    await new Promise((r) => setTimeout(r, 140));
    assert.deepEqual(h.events, ["take:1"], `mode=${mode} must not auto-click data-ug-paid`);
    assert.ok(h.document.querySelector('#ug-root [data-ug-paid="1"]'));
    h.ctx.PCG_EMBED_UG.destroy();
  }
});

test("claimAllReadyBays collects multiple bays strictly in shiny-fossil takeOrder and stops on blocking modal", async () => {
  const save = {
    under: {
      n: 20,
      slots: [
        { bay: 0, theme: "dark", start: 100, end: 1000, from: 1, mons: [] },
        { bay: 2, theme: "ossuary", start: 100, end: 1000, from: 1, mons: [] },
        { bay: 1, theme: "frozen", start: 100, end: 1000, from: 1, mons: [] }
      ]
    },
    mons: []
  };
  const analysis = {
    ready: true,
    orderMatters: true,
    takeOrder: [2, 0, 1],
    runs: [
      { bay: 0, ready: true, done: true, fossils: [] },
      { bay: 2, ready: true, done: true, fossils: [{ id: 142, shiny: true }] },
      { bay: 1, ready: true, done: true, fossils: [] }
    ]
  };
  const h = createEmbedHarness({ prefs: { pageEmbeds: false, ugOneClickClaim: true }, save, analysis });
  await new Promise((r) => setTimeout(r, 10));

  h.mountReadyBay(0, { spawnModalOnPaid: true });
  h.mountReadyBay(1);
  h.mountReadyBay(2, { shinyFossil: "化石翼龙" });

  await h.ctx.PCG_EMBED_UG.claimAllReadyBays();
  // Must claim bay 2 first, then bay 0 (which spawns an evolution modal), and stop before bay 1
  assert.deepEqual(h.events, ["take:2", "paid:2", "take:0", "paid:0"]);
  assert.ok(h.document.querySelector('#ug-root [data-ug-take="1"]'), "bay 1 left untouched after modal appeared");
  h.ctx.PCG_EMBED_UG.destroy();
});

test("pilot-steps take() and stageBay() dismiss v0.6.41 inline [data-ug-paid] as well as legacy .ug-back modal", async () => {
  for (const variant of ["inlinePaid", "legacyModal"]) {
    const docEl = makeMockElement("html");
    const body = makeMockElement("body");
    const screenUg = makeMockElement("div", { id: "screen-underground", class: "screen active" });
    const ugRoot = makeMockElement("div", { id: "ug-root" });
    const ug = makeMockElement("div", { class: "ug", "data-tab": "exp" });
    const modalRoot = makeMockElement("div", { id: "modal-root" });
    ugRoot.appendChild(ug);
    screenUg.appendChild(ugRoot);
    body.appendChild(screenUg);
    body.appendChild(modalRoot);
    docEl.appendChild(body);

    const slotObj = { id: "s1", bay: 0, start: 10, end: 50, theme: "ossuary", from: 1, mons: [] };
    const save = { under: { slots: [slotObj] }, eventTeams: { "under:0": ["u1", "u2", "u3"] }, mons: [] };
    const clicks = [];

    const takeBtn = makeMockElement("button", { class: "btn gold", "data-ug-take": "0" }, "领取");
    takeBtn.onclick = () => {
      clicks.push("take:0");
      save.under.slots = [];
      takeBtn.remove();
      if (variant === "inlinePaid") {
        const paidBtn = makeMockElement("button", { class: "btn gold", "data-ug-paid": "0" }, "太棒了！");
        paidBtn.onclick = () => {
          clicks.push("paid:0");
          paidBtn.remove();
          ug.appendChild(makeMockElement("button", { class: "ug-slot plus", "data-ug-slot": "0.0" }));
        };
        ug.appendChild(paidBtn);
      } else {
        const dlg = makeMockElement("div", { class: "modal ug-back" });
        const acts = makeMockElement("div", { class: "modal-actions" });
        const okBtn = makeMockElement("button", { class: "btn gold" }, "确定");
        okBtn.onclick = () => {
          clicks.push("legacy:0");
          dlg.remove();
        };
        acts.appendChild(okBtn);
        dlg.appendChild(acts);
        modalRoot.appendChild(dlg);
      }
    };
    ug.appendChild(takeBtn);

    const document = {
      documentElement: docEl,
      body,
      querySelector: (s) => queryAll(docEl, s)[0] || null,
      querySelectorAll: (s) => queryAll(docEl, s)
    };
    const ctx = {
      document,
      performance: { now: () => Date.now() },
      setTimeout,
      clearTimeout,
      getComputedStyle: () => ({ visibility: "visible", display: "block", opacity: "1" }),
      MouseEvent: class MouseEvent { constructor(t) { this.type = t; } },
      PointerEvent: class PointerEvent { constructor(t) { this.type = t; } },
      Event: class Event { constructor(t) { this.type = t; } },
      PCC: {
        now: () => 500,
        save: { read: () => save },
        pilot: { config: { minGap: 0, maxGap: 0, pace: "fast" }, state: { active: true } },
        returnScreen: { visit() {}, closeBag: async () => true, submit: (fn) => fn() }
      }
    };
    ctx.window = ctx;
    ctx.globalThis = ctx;

    vm.runInNewContext(readAllinone("src/pilot-steps.js"), ctx);
    const act = ctx.PCC.pilotSteps.actions(() => {}, () => {});
    await act.take({ id: "s1", bay: 0 });
    assert.deepEqual(clicks, variant === "inlinePaid" ? ["take:0", "paid:0"] : ["take:0", "legacy:0"]);

    if (variant === "inlinePaid") {
      // Also verify stageBay clears a lingering data-ug-paid before checking select[data-ug-from]
      const stalePaid = makeMockElement("button", { class: "btn gold", "data-ug-paid": "0" }, "太棒了！");
      stalePaid.onclick = () => {
        clicks.push("stale-paid:0");
        stalePaid.remove();
        const sel = makeMockElement("select", { "data-ug-from": "0" });
        sel.value = "1";
        sel.options = [{ value: "1", disabled: false }];
        ug.appendChild(sel);
      };
      ug.appendChild(stalePaid);
      await act.stageBay({ bay: 0, from: 1, team: [{ uid: "u1" }, { uid: "u2" }, { uid: "u3" }] });
      assert.deepEqual(clicks, ["take:0", "paid:0", "stale-paid:0"]);
    }
  }
});

test("embed clickClaimBay auto-confirms [data-ug-paid] in 1 click, preserves orderMatters guard, and handles lingering paid", async () => {
  const h = createEmbedHarness({ prefs: { pageEmbeds: false, ugOneClickClaim: true } });
  await new Promise((r) => setTimeout(r, 10));

  h.mountReadyBay(0);
  h.mountReadyBay(1);

  // Out-of-order click when orderMatters=true warns on 1st click, allows on 2nd click (and still auto-confirms paid!)
  const order = { orderMatters: true, takeOrder: [{ bay: 1 }, { bay: 0 }] };
  await h.ctx.PCG_EMBED_UG.clickClaimBay(0, order);
  assert.deepEqual(h.events, [], "out-of-order 1st click guarded");

  // Recommended bay claims + confirms paid in a single click
  await h.ctx.PCG_EMBED_UG.clickClaimBay(1, order);
  assert.deepEqual(h.events, ["take:1", "paid:1"]);
  assert.ok(h.document.querySelector('#ug-root [data-ug-slot="1.0"]'));

  // Calling clickClaimBay when data-ug-paid is already showing dismisses it directly
  const bay2 = makeMockElement("div", { class: "ug-bay done", "data-bay": "2" });
  const paid2 = makeMockElement("button", { class: "btn gold", "data-ug-paid": "2" }, "太棒了！");
  paid2.onclick = () => {
    h.events.push("direct-paid:2");
    paid2.remove();
  };
  bay2.appendChild(paid2);
  h.document.querySelector("#ug-root [data-ug-bays]").appendChild(bay2);

  await h.ctx.PCG_EMBED_UG.clickClaimBay(2, { orderMatters: false, takeOrder: [] });
  assert.deepEqual(h.events, ["take:1", "paid:1", "direct-paid:2"]);
  h.ctx.PCG_EMBED_UG.destroy();
});

