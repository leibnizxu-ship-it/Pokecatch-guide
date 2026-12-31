const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Overlay = require("../allinone/src/mega-dex-addon/overlay-v06292.js");
const read = file => fs.readFileSync(path.join(__dirname, "../allinone/companion", file), "utf8");
const key = "pcgComp.backups";

function background() {
  const db = {};
  const runtime = { id: "test", onMessage: { addListener() {} } };
  const local = {
    get(keys, cb) {
      const snapshot = structuredClone(db);
      setImmediate(() => cb(snapshot));
    },
    set(values, cb) {
      setImmediate(() => {
        Object.assign(db, structuredClone(values));
        cb();
      });
    }
  };
  const ctx = { chrome: { runtime, storage: { local } }, MegaDexOverlay: Overlay };
  vm.runInNewContext(read("bg-companion.js"), ctx);
  return { bg: ctx.PcgCompanionBackground, db, runtime, local };
}

function payload(id, battles, time = 100) {
  return {
    accountKey: "cloud_" + id,
    trainerName: "同名",
    who: "legacy",
    shortId: "abcdefgh",
    isCloud: true,
    slotKey: "同名_abcdefgh",
    lastBackupAt: time,
    rawJson: JSON.stringify({
      fmt: 2, trainer: { name: "同名", id }, mz: { m: [["p1", 25, 10]], dx: 1 },
      dex: { 25: [1, 0, 0, 1] }, stats: { battles }
    })
  };
}

test("backup writes serialize, separate colliding cloud ids and reject stale progress against the latest copy", async () => {
  const { bg, db } = background();
  const a = payload("abcdefghA", 100);
  const b = payload("abcdefghB", 40);
  const [r1, r2, r3] = await Promise.all([
    bg.handleBackupSave(a), bg.handleBackupSave(b),
    bg.handleBackupSave({ ...payload("abcdefghA", 50, 101), metrics: { dexCount: 1, battles: 200 } })
  ]);
  assert.equal(r1.ok && r2.ok, true);
  assert.equal(r3.ok, false);
  assert.notEqual(r1.key, r2.key);
  assert.equal(db[key][r1.key].rawJson, a.rawJson);
  assert.equal(db[key][r2.key].rawJson, b.rawJson);
  assert.equal(db[key][r2.key].metrics.shinyDexCount, 1);
  assert.equal((await bg.handleBackupSave(payload("abcdefghB", 50, 110))).key, r2.key);
  assert.equal((await bg.handleBackupSave(payload("abcdefghA", 110, 99))).ok, false);
  assert.equal((await bg.handleBackupSave({ ...a, rawJson: "{}" })).ok, false);
  await Promise.all([bg.handleBackupDelete({ key: r1.key }), bg.handleBackupSave(payload("abcdefghB", 60, 150))]);
  assert.equal(Object.keys(db[key]).length, 1);
  assert.equal(Object.values(db[key])[0].metrics.battles, 60);
});

test("backup storage failures never report success, overwrite an unreadable map or poison subsequent writes", async () => {
  const { bg, db, local, runtime } = background();
  const a = payload("abcdefghA", 100);
  const { key: slot } = await bg.handleBackupSave(a);
  const fail = (_, cb) => {
    runtime.lastError = { message: "storage failure" };
    cb();
    delete runtime.lastError;
  };
  for (const op of ["get", "set"]) {
    const fn = local[op];
    local[op] = fail;
    assert.equal((await bg.handleBackupSave(payload("another", 110))).ok, false);
    assert.equal((await bg.handleBackupDelete({ key: slot })).ok, false);
    assert.equal((await bg.handleBackupDelete({ all: true })).ok, false);
    assert.equal(db[key][slot].rawJson, a.rawJson);
    local[op] = fn;
  }
  assert.equal((await bg.handleBackupDelete({ key: slot })).ok, true);
});

test("rescue and panel keep the correct account and raw JSON when a storage change bypasses the RPC", () => {
  const a = payload("abcdefghA", 100);
  const b = payload("abcdefghB", 50);
  const other = { ...a, key: a.slotKey };
  const ctx = {
    document: { readyState: "loading", addEventListener() {} },
    addEventListener() {},
    PCG_QOL: { getPref() {}, onPrefsChange() {}, onAction() {}, ready: () => new Promise(() => {}) }
  };
  vm.runInNewContext(read("qol/qol-save-backup.js"), ctx);
  const find = ctx.PCG_QOL.saveBackup.findPreviousEntry;
  assert.equal(find({ [a.slotKey]: other }, b), null);
  assert.equal(find({ [a.slotKey]: other, alt: b }, b), b);
  vm.runInNewContext(read("sidepanel.js"), ctx);
  assert.equal(ctx.PcgSidePanel.normalizeBackupList({ [a.slotKey]: other })[0].saveRaw, a.rawJson);
});

test("a late preference read cannot clear a live pause or reactivate experimental actions", async () => {
  let onChange, readDone;
  const ctx = {
    chrome: { storage: {
      local: { get(_, cb) { readDone = cb; } },
      onChanged: { addListener(fn) { onChange = fn; } }
    } },
    document: { readyState: "loading", addEventListener() {} },
    addEventListener() {}
  };
  vm.runInNewContext(read("qol/qol-core.js"), ctx);
  const q = ctx.PCG_QOL;
  const pref = q.PREFS_STORAGE_KEY;
  onChange({ [pref]: { newValue: { globalPause: true } } }, "local");
  readDone({ [pref]: { expUnmega: true } });
  assert.equal((await q.ready()).globalPause, true);
  assert.equal(q.mutex.acquire("pilot"), false);
  assert.equal(q.getPref("expUnmega"), false);
  vm.runInNewContext(read("sidepanel.js"), ctx);
  for (const normalize of [q.normalizePrefs, ctx.PcgSidePanel.normalizeQolPrefs, background().bg.normalizeQolPrefs]) {
    const v = normalize({ expUnmega: "false", expAnimSpeed: "0", expAnimAutoConfirm: true, autoUnmegaForUnderground: "false" });
    for (const k of ["expUnmega", "expAnimSpeed", "expAnimAutoConfirm", "autoUnmegaForUnderground"]) assert.equal(v[k], false, k);
    assert.equal(normalize({ expAnimSpeed: true, expAnimAutoConfirm: true }).expAnimAutoConfirm, true);
  }
});

function dispatchContext(save) {
  const ctx = {
    document: {}, addEventListener() {}, setInterval() {}, setTimeout() {}, clearTimeout() {},
    PCC: { save: { read: () => save } }
  };
  const src = read("qol/qol-underground-dispatch.js")
    .replace("    buildDepartValidator,", "    executeSequentialDepart, readAutoUnmegaPref, buildDepartValidator,");
  vm.runInNewContext(src, ctx);
  return ctx;
}

test("dispatch validator blocks the 49300 alias when its colour is already mining", () => {
  const mons = [49300, 25, 7].map((id, i) => ({ id, uid: "u"+i, level: 50 }));
  const ctx = dispatchContext({ mons, under: { slots: [{ bay: 1, mons: [{ id: 49317, uid: "busy" }] }] } });
  const validate = ctx.PCG_UG_DISPATCH.buildDepartValidator({ team: mons, bay: 0, from: 1 }, {});
  assert.throws(() => validate(false), /同色阿尔宙斯/);
});

test("underground dispatch checks the lease and pause after waiting and before another game action", async () => {
  for (const loseLock of [false, true]) {
    const ctx = dispatchContext({ mons: [], under: {} });
    let released = 0, paused = false, held = true, clicks = 0;
    ctx.PCG_QOL = { getPrefs: () => ({ globalPause: paused }) };
    ctx.chrome = { storage: { local: { get(keys, cb) { cb({ [keys[0]]: { autoUnmegaForUnderground: "false" } }); } } } };
    assert.equal(await ctx.PCG_UG_DISPATCH.readAutoUnmegaPref(), false);
    ctx.__PCC_MUTEX__ = { touch: () => held, release: () => released++ };
    ctx.PCC.pilotSteps = {
      actions: () => ({ underground() { clicks++; } }),
      async dismissOfflineRecap() { held = !loseLock; paused = !loseLock; }
    };
    const res = await ctx.PCG_UG_DISPATCH.executeSequentialDepart([], { mutexAlreadyAcquired: true });
    assert.equal(res.ok, false);
    assert.match(res.error, loseLock ? /互斥锁/ : /暂停/);
    assert.equal(clicks, 0);
    assert.equal(released, 1);
  }
});

test("single and batch unmega do not leave writes disabled after a skipped or failed reload", () => {
  for (const batch of [false, true]) for (const reload of [false, true]) {
    const handlers = new Map(), timers = new Map();
    class Storage {
      getItem(k) { return this[k] || null; }
      setItem(k, v) { this[k] = v; }
    }
    const localStorage = new Storage(), session = new Storage(), key = "gachamon-save-v1";
    const ctx = {
      Storage, localStorage, CustomEvent, onbeforeunload() {}, location: { reload() {} },
      addEventListener(type, fn) { handlers.set(type, fn); },
      dispatchEvent(event) { handlers.get(event.type)?.(event); },
      setTimeout(fn, ms) { timers.set(ms, fn); }
    };
    ctx.window = ctx;
    const original = Storage.prototype.setItem, unload = ctx.onbeforeunload;
    localStorage.setItem(key, JSON.stringify({ mons: [{ uid: "a", id: 70031 }], mega: { g: { venusaurite: [0,1] } } }));
    vm.runInNewContext(read("../src/exp-bridge.js"), ctx);
    assert.equal(Storage.prototype.setItem, original);
    const type = "pcg-exp-unmega" + (batch ? "-batch" : "");
    let response;
    handlers.set(type + "-result", ev => response = ev.detail);
    handlers.get(type)({ detail: { uid: "a", targets: [{ uid: "a" }], requestId: "test", reload } });
    assert.equal(response.ok, true, response.reason);
    assert.equal(JSON.parse(localStorage.getItem(key)).mons[0].id, 3);
    if (reload) {
      localStorage.setItem(key, "stale");
      session.setItem(key, "session");
      assert.equal(session.getItem(key), "session");
      assert.notEqual(localStorage.getItem(key), "stale");
      timers.get(120)();
      timers.get(5000)();
    }
    assert.equal(ctx.onbeforeunload, unload);
    assert.equal(Storage.prototype.setItem, original);
    localStorage.setItem(key, "new");
    assert.equal(localStorage.getItem(key), "new");
  }
});

test("a suspended pusher acknowledgement never changes automation preferences for the next account", async () => {
  let push, resume, changes = 0;
  const el = { getClientRects: () => [1], getBoundingClientRect: () => ({}), dispatchEvent() {} };
  const fusion = {
    prefs: { pushAuto: true, pushOwner: "a", casinoReserveCoins: 0 },
    account: "a", leader: true,
    Q: { onPrefsChange() {}, ready: async () => fusion.prefs },
    probe: () => ({ table: { locked: true, go: true, gauge: 20, coins: 50 } }),
    update: () => changes++,
    poll(fn) { push = fn; return () => {}; },
    exclusive(_, fn) { return fn(() => { if (fusion.account !== "a") throw Error("account changed"); }); }
  };
  vm.runInNewContext(read("qol/qol-pusher-pachi.js"), {
    PCC: { fusion }, document: { querySelector: s => s.includes("canvas") ? el : null },
    PointerEvent: class {}, setTimeout(fn) { resume = fn; }
  });
  await new Promise(setImmediate);
  const job = push();
  fusion.account = "b";
  resume();
  await assert.rejects(job, /account changed/);
  assert.equal(changes, 0);
});

test("a disabled or detached slot start button consumes neither the next roll nor the stake", () => {
  const casino = read("qol/qol-casino-auto.js");
  const tick = casino.slice(casino.indexOf("  function autoTick()"), casino.indexOf("  function startAuto("));
  let clicks = 0;
  const start = { click() { clicks++; }, disabled: true };
  const ctx = {
    autoRunning: true, document: {}, root: {}, guardAlive: () => true, isSlotsTabActive: () => true,
    isPilotBlocked: () => false, getMutex: () => null,
    screenEl: { querySelector: s => s.endsWith(".cs-start") ? start : s.endsWith(".cs-mult") ? {} : null },
    readSave: () => ({ money: 1000 }), syncSessionCounters() {}, syncLiveFromSave: () => ({ unpersistedSpent: 0 }),
    reserveCoinsPref: 0, SLOT_BET_UNIT: 10, parseMultText: () => 1, live: { liveSq: {}, persistedSq: {} },
    resolveAutoSlotAction: () => ({ mult: 1 }), syntheticClick: btn => btn.click(), renderPanel() {}, autoPendingSpinCost: 0
  };
  vm.runInNewContext(tick, ctx);
  ctx.autoTick();
  start.disabled = false;
  start.isConnected = false;
  ctx.autoTick();
  assert.equal(clicks, 0);
  assert.deepEqual(ctx.live.liveSq, {});
  assert.equal(ctx.autoPendingSpinCost, 0);
  start.isConnected = true;
  ctx.autoTick();
  assert.equal(clicks, 1);
  assert.equal(ctx.live.liveSq["1x3"], 1);
  assert.equal(ctx.autoPendingSpinCost, 10);
});

test("Mega/Dex overlay and displayed versions use the pinned model, including normalized rarity for all base species", () => {
  const model = require("../model-data.js");
  const companion = require("../allinone/companion/engine/model-data.js");
  const manifest = require("../allinone/manifest.json");
  assert.equal(Overlay.META.version, model.version);
  assert.equal(Overlay.META.build, model.build);
  assert.equal(Overlay.META.sha256, model.sha256);
  assert.equal(Overlay.isCompatibleBundle(path.basename(model.source)), true);
  for (let i = 1; i <= 721; i++) {
    assert.equal(Overlay.SPECIES_TIERS[i], model.tiers[i], "overlay #" + i);
    assert.equal(companion.tiers[i], model.tiers[i], "extension #" + i);
  }
  const ctx = { chrome: { runtime: { getManifest: () => manifest } }, MegaDexOverlay: Overlay };
  vm.runInNewContext(read("sidepanel.js"), ctx);
  const html = ctx.PcgSidePanel.renderSettingsTabHtml({ qolPrefs: {}, prefs: {} });
  assert.ok(html.includes("融合设置 · v" + manifest.version));
  assert.ok(html.includes(model.version));
  assert.ok(read("../src/mega-dex-addon/addon-view.js").includes("Overlay.META.version"));
});

test("repeated unmega write-blocker calls extend the 5s window and tolerate read-only onbeforeunload", () => {
  const handlers = new Map(), timers = [];
  const cleared = new Set();
  class Storage {
    getItem(k) { return this[k] || null; }
    setItem(k, v) { this[k] = v; }
  }
  const localStorage = new Storage(), key = "gachamon-save-v1";
  const ctx = {
    Storage, localStorage, CustomEvent, location: { reload() {} },
    addEventListener(type, fn) { handlers.set(type, fn); },
    dispatchEvent(event) { handlers.get(event.type)?.(event); },
    setTimeout(fn, ms) { const id = timers.length + 1; timers.push({ id, fn, ms }); return id; },
    clearTimeout(id) { cleared.add(id); }
  };
  Object.defineProperty(ctx, "onbeforeunload", { get: () => null, set() { throw new TypeError("readonly"); }, configurable: true });
  ctx.window = ctx;
  const original = Storage.prototype.setItem;
  const save = () => JSON.stringify({ mons: [{ uid: "a", id: 70031 }], mega: { g: { venusaurite: [0, 1] } } });
  localStorage.setItem(key, save());
  vm.runInNewContext(read("../src/exp-bridge.js"), ctx);
  handlers.get("pcg-exp-unmega")({ detail: { uid: "a", requestId: "r1", reload: true } });
  const firstCleanup = timers.find(t => t.ms === 5000);
  assert.ok(firstCleanup);
  localStorage[key] = save();
  handlers.get("pcg-exp-unmega")({ detail: { uid: "a", requestId: "r2", reload: true } });
  assert.ok(cleared.has(firstCleanup.id), "second unmega must clear and extend the first 5s blocker timer");
  const secondCleanup = timers.filter(t => t.ms === 5000).at(-1);
  assert.notEqual(secondCleanup.id, firstCleanup.id);
  assert.doesNotThrow(() => secondCleanup.fn());
  assert.equal(Storage.prototype.setItem, original);
});

test("pre-mutation backup hooks prefer canonical saveBackup.runOnce(true) to avoid duplicate bare slots", async () => {
  let runOnceCalls = 0, rawMsgCalls = 0;
  const ctx = {
    document: {}, addEventListener() {}, dispatchEvent() {}, setInterval() {}, setTimeout() {}, clearTimeout() {},
    PCC: { save: { read: () => ({ trainer: { id: 1 }, mons: [] }) } },
    PCG_QOL: {
      readRawSave: () => '{"trainer":{"id":1},"mons":[]}',
      saveBackup: { async runOnce(force) { assert.equal(force, true); runOnceCalls++; return { triggered: true }; } }
    },
    chrome: { runtime: { sendMessage() { rawMsgCalls++; } } }
  };
  const src = read("qol/qol-underground-dispatch.js")
    .replace("    buildDepartValidator,", "    triggerPreMutationBackup, buildDepartValidator,");
  vm.runInNewContext(src, ctx);
  await ctx.PCG_UG_DISPATCH.triggerPreMutationBackup("ug-auto-unmega");
  assert.equal(runOnceCalls, 1);
  assert.equal(rawMsgCalls, 0);
  assert.match(read("qol/qol-experimental.js"), /PCG_QOL\?\.saveBackup[\s\S]*?runOnce\(true\)/);
});
