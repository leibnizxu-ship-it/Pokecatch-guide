const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8').replace(/\r\n/g, '\n');
const run = (ctx, rel) => vm.runInContext(read(rel), ctx, { filename: rel });
const plain = (val) => JSON.parse(JSON.stringify(val));
const tick = () => new Promise((resolve) => setImmediate(resolve));
const noop = () => {};

function createMemoryChrome(initialLocal = {}, sendMessageImpl = async () => ({ granted: true })) {
  const store = new Map(Object.entries(initialLocal).map(([k, v]) => [k, structuredClone(v)]));
  const changeListeners = new Set();

  function emitChanges(changes) {
    if (!Object.keys(changes).length) return;
    for (const fn of [...changeListeners]) {
      fn(structuredClone(changes), 'local');
    }
  }

  const local = {
    get(keys, cb) {
      const out = {};
      if (keys == null) {
        for (const [k, v] of store.entries()) out[k] = structuredClone(v);
      } else if (typeof keys === 'string') {
        if (store.has(keys)) out[keys] = structuredClone(store.get(keys));
      } else if (Array.isArray(keys)) {
        for (const k of keys) {
          if (store.has(k)) out[k] = structuredClone(store.get(k));
        }
      } else if (typeof keys === 'object') {
        for (const [k, defVal] of Object.entries(keys)) {
          out[k] = store.has(k) ? structuredClone(store.get(k)) : structuredClone(defVal);
        }
      }
      if (typeof cb === 'function') {
        cb(out);
        return;
      }
      return Promise.resolve(out);
    },
    set(items, cb) {
      const changes = {};
      for (const [k, v] of Object.entries(items || {})) {
        const oldValue = store.has(k) ? structuredClone(store.get(k)) : undefined;
        const newValue = structuredClone(v);
        store.set(k, newValue);
        changes[k] = { oldValue, newValue };
      }
      emitChanges(changes);
      if (typeof cb === 'function') {
        cb();
        return;
      }
      return Promise.resolve();
    },
    remove(keys, cb) {
      const list = Array.isArray(keys) ? keys : [keys];
      const changes = {};
      for (const k of list) {
        if (store.has(k)) {
          changes[k] = { oldValue: structuredClone(store.get(k)), newValue: undefined };
          store.delete(k);
        }
      }
      emitChanges(changes);
      if (typeof cb === 'function') {
        cb();
        return;
      }
      return Promise.resolve();
    }
  };

  return {
    store,
    chrome: {
      runtime: {
        id: 'test-ext-id',
        lastError: null,
        sendMessage: sendMessageImpl
      },
      storage: {
        local,
        onChanged: {
          addListener(fn) { changeListeners.add(fn); },
          removeListener(fn) { changeListeners.delete(fn); }
        }
      }
    }
  };
}

function createQolSandbox(opts = {}) {
  let nowMs = opts.now ?? Date.parse('2026-12-29T12:00:00Z');
  class MockDate extends Date {
    constructor(...args) {
      super(...(args.length ? args : [nowMs]));
    }
    static now() {
      return nowMs;
    }
  }

  const ls = new Map();
  if (opts.save) {
    ls.set('gachamon-save-v1', JSON.stringify(opts.save));
  }
  const localStorage = {
    getItem: (k) => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => ls.set(k, String(v)),
    removeItem: (k) => ls.delete(k)
  };

  const initialChrome = Object.assign({}, opts.chromeStorage || {});
  if (opts.qolPrefs) {
    initialChrome['pcgComp.qolPrefs'] = opts.qolPrefs;
  }
  const { chrome, store } = createMemoryChrome(initialChrome, opts.sendMessage);

  const docListeners = new Map();
  const winListeners = new Map();
  const makeTarget = (map) => ({
    addEventListener(type, fn, options) {
      const list = map.get(type) || [];
      list.push({ fn, once: Boolean(options && options.once) });
      map.set(type, list);
    },
    removeEventListener(type, fn) {
      const list = map.get(type);
      if (!list) return;
      map.set(type, list.filter((entry) => entry.fn !== fn));
    },
    dispatchEvent(evt) {
      const list = (map.get(evt.type) || []).slice();
      for (const entry of list) {
        if (entry.once) {
          const cur = map.get(evt.type) || [];
          map.set(evt.type, cur.filter((x) => x !== entry));
        }
        entry.fn(evt);
      }
      return true;
    }
  });

  const docTarget = makeTarget(docListeners);
  const winTarget = makeTarget(winListeners);

  const document = {
    readyState: 'complete',
    hidden: false,
    body: { classList: { contains: () => false } },
    querySelector: (sel) => (sel === '#app #tabs' ? {} : null),
    querySelectorAll: () => [],
    createElement: () => ({ style: {}, dataset: {}, append: noop, remove: noop }),
    ...docTarget
  };

  const ctx = vm.createContext({
    console,
    Date: MockDate,
    URL,
    URLSearchParams,
    Event,
    CustomEvent,
    structuredClone,
    localStorage,
    document,
    chrome,
    navigator: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0.0.0' },
    location: new URL('https://pokecatch-online.app/play'),
    setTimeout: () => 0,
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop,
    ...winTarget
  });
  ctx.window = ctx.self = ctx.top = ctx.parent = ctx;
  ctx.PCC = {};

  run(ctx, 'allinone/companion/qol/qol-core.js');

  return {
    w: ctx,
    chrome,
    chromeStore: store,
    localStorageMap: ls,
    setSave(save) {
      ls.set('gachamon-save-v1', JSON.stringify(save));
    },
    getNow: () => nowMs,
    advanceNow: (ms) => { nowMs += ms; return nowMs; }
  };
}

function loadSidepanelExports() {
  const ctx = vm.createContext({
    console,
    URL,
    URLSearchParams,
    setTimeout: () => 0,
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop
  });
  ctx.window = ctx.self = ctx;
  run(ctx, 'allinone/companion/sidepanel.js');
  return ctx.PcgSidePanel;
}

function loadAddonStateExports() {
  const ctx = vm.createContext({ console, Date });
  ctx.window = ctx.self = ctx;
  ctx.PCC = {};
  run(ctx, 'allinone/src/mega-dex-addon/addon-state.js');
  return ctx.PCC.mdAddon.state;
}

// ============================================================================
// 1. qol-core.js Priority Arbitration (VM-loaded)
// ============================================================================

test('qol-core: isUndergroundOwner classifies underground vs non-underground owners accurately', () => {
  const { w } = createQolSandbox();
  const Q = w.PCG_QOL;

  for (const ugOwner of ['ug-dispatch', 'stagePlan', 'ug-embed-stage', 'pilot-ug', '  pilot-ug  ']) {
    assert.equal(Q.isUndergroundOwner(ugOwner), true, `${ugOwner} should be an underground owner`);
  }

  for (const nonUg of ['shiny-steer', 'hunt-queue', 'pilot', 'casino-auto', 'auto-lineup', '', null, undefined, 123]) {
    assert.equal(Q.isUndergroundOwner(nonUg), false, `${String(nonUg)} should NOT be an underground owner`);
  }
});

test('qol-core: when PCC.fusion.blocked() is true, underground owners acquire mutex while lower-priority owners are blocked', () => {
  const { w } = createQolSandbox();
  const mutex = w.__PCC_MUTEX__;
  w.PCC.fusion = { blocked: () => true };

  // Underground owners bypass fusion.blocked()
  for (const ugOwner of ['ug-dispatch', 'stagePlan', 'ug-embed-stage', 'pilot-ug']) {
    assert.equal(mutex.isHeldByOther(ugOwner), false, `${ugOwner} must not see mutex held by other`);
    assert.equal(mutex.acquire(ugOwner, 10000), true, `${ugOwner} must acquire mutex despite fusion.blocked()`);
    assert.equal(mutex.owner(), ugOwner);
    assert.equal(mutex.release(ugOwner), true);
  }

  // Lower-priority owners are blocked by fusion.blocked()
  for (const lowOwner of ['pilot', 'casino-auto', 'auto-lineup']) {
    assert.equal(mutex.isHeldByOther(lowOwner), true, `${lowOwner} must see mutex blocked`);
    assert.equal(mutex.acquire(lowOwner, 10000), false, `${lowOwner} must NOT acquire mutex when fusion.blocked()`);
  }

  // shiny-steer / hunt-queue themselves still acquire when UG is not active
  for (const shinyOwner of ['shiny-steer', 'hunt-queue']) {
    assert.equal(mutex.isHeldByOther(shinyOwner), false);
    assert.equal(mutex.acquire(shinyOwner, 10000), true);
    assert.equal(mutex.release(shinyOwner), true);
  }
});

test('qol-core: isUndergroundPriorityActive blocks shiny-steer & hunt-queue across all 4 triggers and restores immediately on release', () => {
  const { w } = createQolSandbox();
  const Q = w.PCG_QOL;
  const mutex = w.__PCC_MUTEX__;

  const scenarios = [
    {
      name: 'PCC.underPlan.staging',
      activate: () => { w.PCC.underPlan = { staging: true }; },
      deactivate: () => { w.PCC.underPlan.staging = false; }
    },
    {
      name: 'PCG_UG_DISPATCH.isDispatching()',
      activate: () => { w.PCG_UG_DISPATCH = { isDispatching: () => true }; },
      deactivate: () => { w.PCG_UG_DISPATCH = { isDispatching: () => false }; }
    },
    {
      name: 'PCC.pilot.isUndergroundUrgent()',
      activate: () => { w.PCC.pilot = { state: { busy: false, task: '' }, isUndergroundUrgent: () => true }; },
      deactivate: () => { w.PCC.pilot = { state: { busy: false, task: '' }, isUndergroundUrgent: () => false }; }
    },
    {
      name: 'mutex held by ug-dispatch',
      activate: () => { assert.equal(mutex.acquire('ug-dispatch', 15000), true); },
      deactivate: () => { assert.equal(mutex.release('ug-dispatch'), true); }
    },
    {
      name: 'mutex held by pilot-ug',
      activate: () => { assert.equal(mutex.acquire('pilot-ug', 15000), true); },
      deactivate: () => { assert.equal(mutex.release('pilot-ug'), true); }
    }
  ];

  for (const sc of scenarios) {
    assert.equal(Q.isUndergroundPriorityActive(), false, `baseline before ${sc.name}`);
    sc.activate();

    assert.equal(Q.isUndergroundPriorityActive(), true, `${sc.name} must activate underground priority`);
    for (const owner of ['shiny-steer', 'hunt-queue']) {
      assert.equal(mutex.acquire(owner, 10000), false, `${owner} cannot acquire during ${sc.name}`);
      assert.equal(mutex.isHeldByOther(owner), true, `isHeldByOther(${owner}) must be true during ${sc.name}`);
      assert.equal(Q.canAutomate(owner), false, `canAutomate(${owner}) must be false during ${sc.name}`);
    }

    sc.deactivate();

    assert.equal(Q.isUndergroundPriorityActive(), false, `${sc.name} cleared`);
    assert.equal(mutex.isHeldByOther('shiny-steer'), false, `shiny-steer unblocked after ${sc.name}`);
    assert.equal(Q.canAutomate('shiny-steer'), true, `canAutomate(shiny-steer) restored after ${sc.name}`);
    assert.equal(mutex.acquire('shiny-steer', 10000), true, `shiny-steer immediately acquires after ${sc.name}`);
    assert.equal(mutex.release('shiny-steer'), true);
  }
});

test('qol-core: globalPause blocks ALL owners including underground owners', async () => {
  const { w } = createQolSandbox();
  const Q = w.PCG_QOL;
  const mutex = w.__PCC_MUTEX__;

  await Q.setPrefs({ globalPause: true });
  assert.equal(Q.isPilotBusy(), true);

  for (const owner of ['ug-dispatch', 'stagePlan', 'ug-embed-stage', 'pilot-ug', 'shiny-steer', 'hunt-queue', 'pilot', 'casino-auto', 'auto-lineup']) {
    assert.equal(mutex.acquire(owner, 10000), false, `${owner} must be blocked under globalPause`);
    assert.equal(mutex.isHeldByOther(owner), true, `isHeldByOther(${owner}) must be true under globalPause`);
    assert.equal(Q.canAutomate(owner), false, `canAutomate(${owner}) must be false under globalPause`);
  }

  await Q.setPrefs({ globalPause: false });
  assert.equal(mutex.acquire('ug-dispatch', 10000), true);
  assert.equal(mutex.release('ug-dispatch'), true);
});

test('qol-core (P1-1 & P2-4): pilot holding mutex does not self-abort on isUndergroundUrgent, globalPause still blocks pilot, and canAutomate allows ug owners when free', async () => {
  const { w, advanceNow } = createQolSandbox();
  const Q = w.PCG_QOL;
  const mutex = w.__PCC_MUTEX__;

  // P1-1: Acquire 'pilot' mutex, then flip PCC.pilot.isUndergroundUrgent -> true mid-step
  assert.equal(mutex.acquire('pilot', 10000), true);
  assert.equal(mutex.owner(), 'pilot');

  w.PCC.pilot = {
    state: { active: true, busy: true, task: 'snack' },
    isUndergroundUrgent: () => true
  };
  assert.equal(Q.isUndergroundPriorityActive(), true);

  // Pilot currently holding its own mutex must NOT self-abort its atomic step
  assert.equal(mutex.isHeldByOther('pilot'), false, 'pilot holding mutex must not self-abort when isUndergroundUrgent flips true');
  // Other non-underground owners MUST still see mutex held by other
  assert.equal(mutex.isHeldByOther('shiny-steer'), true, 'shiny-steer must be blocked while pilot holds mutex + ug urgent');
  assert.equal(mutex.isHeldByOther('hunt-queue'), true, 'hunt-queue must be blocked');
  assert.equal(mutex.isHeldByOther('casino-auto'), true, 'casino-auto must be blocked');

  // globalPause: true STILL forces isHeldByOther('pilot') === true even while pilot owns mutex
  await Q.setPrefs({ globalPause: true });
  assert.equal(mutex.isHeldByOther('pilot'), true, 'globalPause must still block pilot even when pilot holds mutex');
  await Q.setPrefs({ globalPause: false });
  assert.equal(mutex.isHeldByOther('pilot'), false);

  // Once pilot's mutex TTL expires, pruneIfExpired() runs first so pilot no longer owns it and is blocked by ug priority
  advanceNow(15000);
  assert.equal(mutex.owner(), null);
  assert.equal(mutex.isHeldByOther('pilot'), true, 'after TTL expiry, pilot no longer holds mutex and sees ug priority');
  assert.equal(mutex.acquire('pilot', 10000), false, 'pilot cannot acquire non-ug mutex while isUndergroundUrgent is true');

  // P2-4: canAutomate allows underground owners when mutex is free (even while pilot is active / ug priority is active)
  for (const ugOwner of ['ug-dispatch', 'stagePlan', 'ug-embed-stage', 'pilot-ug']) {
    assert.equal(Q.canAutomate(ugOwner), true, `canAutomate(${ugOwner}) must be true when free`);
  }
  // While another module holds the mutex, canAutomate('ug-dispatch') is false
  w.PCC.pilot.isUndergroundUrgent = () => false;
  w.PCC.pilot.state.active = false;
  w.PCC.pilot.state.busy = false;
  assert.equal(mutex.acquire('casino-auto', 10000), true);
  assert.equal(Q.canAutomate('ug-dispatch'), false, 'canAutomate(ug-dispatch) must be false while casino-auto holds mutex');
  assert.equal(mutex.release('casino-auto'), true);
  assert.equal(Q.canAutomate('ug-dispatch'), true);

  // Under globalPause, canAutomate('ug-dispatch') is false
  await Q.setPrefs({ globalPause: true });
  assert.equal(Q.canAutomate('ug-dispatch'), false, 'canAutomate(ug-dispatch) must be false under globalPause');
  await Q.setPrefs({ globalPause: false });
  assert.equal(Q.canAutomate('ug-dispatch'), true);
});

test('qol-core (P2-5): chrome.storage.onChanged arriving during in-flight chrome.storage.local.get is not overwritten when get resolves', async () => {
  const save = { trainer: { id: 'tr1', since: 100 } };
  const prefsKey = 'pcgComp.prefs.100-tr1';
  const { w, chrome } = createQolSandbox({ save });
  const Q = w.PCG_QOL;

  const origGet = chrome.storage.local.get.bind(chrome.storage.local);
  const deferredGets = [];
  chrome.storage.local.get = (keys, cb) => {
    const list = Array.isArray(keys) ? keys : [keys];
    if (list.includes(prefsKey) && typeof cb === 'function') {
      deferredGets.push({ keys: list, cb });
      return;
    }
    return origGet(keys, cb);
  };

  // 1. Kick off initial load (stale value on disk would have disabledActions: [])
  assert.equal(Q.isActionDisabledByOrder('underground', save), false);
  assert.equal(deferredGets.length, 1, 'initial load must issue an async chrome.storage.local.get');

  // 2. Before initial get resolves, user disables 'underground' via storage.set -> fires onChanged
  await chrome.storage.local.set({ [prefsKey]: { disabledActions: ['underground'] } });
  assert.equal(Q.isActionDisabledByOrder('underground', save), true);

  // 3. Stale initial get resolves with empty disabledActions -> MUST NOT clobber onChanged!
  deferredGets.shift().cb({ [prefsKey]: { disabledActions: [] } });
  assert.equal(Q.isActionDisabledByOrder('underground', save), true, 'stale get callback must not overwrite newer onChanged disable');

  // 4. Reverse direction on a second account: stale get has ['underground'], onChanged removes key before get resolves
  const save2 = { trainer: { id: 'tr2', since: 200 } };
  const prefsKey2 = 'pcgComp.prefs.200-tr2';
  chrome.storage.local.get = (keys, cb) => {
    const list = Array.isArray(keys) ? keys : [keys];
    if (list.includes(prefsKey2) && typeof cb === 'function') {
      deferredGets.push({ keys: list, cb });
      return;
    }
    return origGet(keys, cb);
  };

  assert.equal(Q.isActionDisabledByOrder('underground', save2), false);
  assert.equal(deferredGets.length, 1);

  await chrome.storage.local.set({ [prefsKey2]: { disabledActions: ['underground'] } });
  assert.equal(Q.isActionDisabledByOrder('underground', save2), true);
  await chrome.storage.local.remove(prefsKey2);
  assert.equal(Q.isActionDisabledByOrder('underground', save2), false);

  // Stale get resolves with ['underground'] -> MUST NOT re-disable after onChanged removal!
  deferredGets.shift().cb({ [prefsKey2]: { disabledActions: ['underground'] } });
  assert.equal(Q.isActionDisabledByOrder('underground', save2), false, 'stale get callback must not overwrite newer onChanged removal');
});

// ============================================================================
// 2. ns-client.js, shiny-steer.js, pilot.js, addon-exec.js Behavior Checks
// ============================================================================

test('ns-client: F.blocked() yields to underground priority (unless globalPause) and F.exclusive throws ugPreempted', async () => {
  const save = { trainer: { id: 'tr1', since: 100 } };
  const { w, getNow } = createQolSandbox({
    save,
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25], huntMode: 'pilot', globalPause: false }
  });
  run(w, 'allinone/src/ns-client.js');
  await w.PCG_QOL.ready();

  const F = w.PCC.fusion;
  F.leader = true;
  F.intercept = true;
  F.until = getNow() + 60000;

  // Baseline: shiny-steer intercepting blocks non-UG automation
  assert.equal(F.blocked(), true);

  // Underground priority active -> F.blocked() returns false
  w.PCC.underPlan = { staging: true };
  assert.equal(F.blocked(), false);

  // globalPause still forces F.blocked() === true even when underground priority is active
  await w.PCG_QOL.setPrefs({ globalPause: true });
  assert.equal(F.blocked(), true);
  await w.PCG_QOL.setPrefs({ globalPause: false });
  assert.equal(F.blocked(), false);

  // F.exclusive bails before mutex acquisition while underground priority is active
  let actCalls = 0;
  const skipped = await F.exclusive('shiny-steer', async () => { actCalls++; return 'ran'; });
  assert.equal(skipped, undefined);
  assert.equal(actCalls, 0);
  assert.equal(w.__PCC_MUTEX__.owner(), null);

  // F.exclusive preempts mid-flight when underground priority turns on during check()
  w.PCC.underPlan.staging = false;
  let caughtErr = null;
  let observedOwner = null;
  let observedPending = false;
  try {
    await F.exclusive('shiny-steer', async (check) => {
      actCalls++;
      observedOwner = w.__PCC_MUTEX__.owner();
      observedPending = F.pending;
      w.PCG_UG_DISPATCH = { isDispatching: () => true };
      check();
    });
  } catch (err) {
    caughtErr = err;
  }

  assert.equal(actCalls, 1);
  assert.equal(observedOwner, 'shiny-steer');
  assert.equal(observedPending, true);
  assert.ok(caughtErr && typeof caughtErr.message === 'string', 'preemption should throw an Error-like object');
  assert.match(caughtErr.message, /地下洞窟/);
  assert.equal(caughtErr.ugPreempted, true);
  assert.equal(F.intercept, false, 'F.intercept must be cleared immediately on ugPreempted');
  assert.equal(F.pending, false, 'F.pending must be cleared in finally');
  assert.equal(w.__PCC_MUTEX__.owner(), null, 'mutex must be released after ugPreempted');

  // F.exclusive also clears F.intercept immediately when ugPreempted triggers on entry check() before act() runs
  w.PCG_UG_DISPATCH = { isDispatching: () => false };
  F.intercept = true;
  const origMtx = w.__PCC_MUTEX__;
  w.__PCC_MUTEX__ = Object.assign({}, origMtx, {
    acquire(ownerName, ttl) {
      const ok = origMtx.acquire(ownerName, ttl);
      if (ok && ownerName === 'shiny-steer') {
        w.PCG_UG_DISPATCH = { isDispatching: () => true };
      }
      return ok;
    }
  });
  let preActCalls = 0;
  let preActErr = null;
  try {
    await F.exclusive('shiny-steer', async () => { preActCalls++; });
  } catch (err) {
    preActErr = err;
  } finally {
    w.__PCC_MUTEX__ = origMtx;
    w.PCG_UG_DISPATCH = { isDispatching: () => false };
  }
  assert.equal(preActCalls, 0);
  assert.equal(preActErr && preActErr.ugPreempted, true);
  assert.equal(F.intercept, false, 'F.intercept must be cleared immediately even when entry check() throws ugPreempted');
  assert.equal(F.pending, false);
  assert.equal(w.__PCC_MUTEX__.owner(), null);
});

test('ns-client discards delayed cross-tab grants and aborts after a failed mutex renewal', async () => {
  const save = { trainer: { id: 'tr1', since: 100 } };
  let grant;
  const { w, getNow, advanceNow } = createQolSandbox({
    save, sendMessage: () => new Promise(resolve => { grant = resolve; })
  });
  run(w, 'allinone/src/ns-client.js');
  await tick();
  const F = w.PCC.fusion;
  advanceNow(5001);
  F.intercept = true;
  grant({ granted: true });
  await tick();
  assert.equal(F.leader, false);
  assert.equal(F.intercept, false);
  F.leader = true;
  F.until = getNow() + 4500;
  w.__PCC_MUTEX__ = { ...w.__PCC_MUTEX__, touch: () => false };
  let attempts = 0;
  await assert.rejects(F.exclusive('shiny-steer', () => { attempts++; }), /操作权变化/);
  assert.equal(attempts, 0);
  assert.equal(F.pending, false);
  assert.equal(w.__PCC_MUTEX__.owner(), null);
});

test('shiny-engine isolates sequence lookups from the live road and landing cache', async () => {
  const { w, chrome, getNow } = createQolSandbox();
  chrome.runtime.onMessage = { addListener: noop };
  const F = w.PCC.fusion = {
    Q: w.PCG_QOL, poll: noop, account: 'tr1/100', ids: [25],
    save: { wildN: 50, adv: { chapter: 1, node: 2 } },
    prefs: { huntMode: 'pilot', shinyAuto: true },
    call: async (op, a) => {
      const n = a.n ?? F.save.wildN;
      return op === 'road' ? { n, plan: { n } } : { n };
    }
  };
  w.PCC.now = getNow;
  run(w, 'allinone/src/shiny-engine.js');
  const live = await F.predict();
  assert.equal((await F.predict('road', { n: 99 })).n, 99);
  assert.equal(F.road, live);
  assert.equal(await F.predict('land'), live.plan);
  assert.equal((await F.predict('land', { n: 77 })).n, 77);
  assert.equal(await F.predict('land'), live.plan);
  const stale = F.predict();
  F.save.wildN++;
  await stale;
  assert.equal(F.road, live);
  assert.equal((await F.predict('land')).n, 51);
});

test('shiny-engine: config controls pruning without changing queue ownership or reusing a stale prediction', async () => {
  const { w, chrome } = createQolSandbox({
    save: { trainer: { id: 'tr1', since: 100 }, adv: { chapter: 1 } },
    qolPrefs: { huntOwner: 'tr1/100', huntIds: [104] }
  });
  let listener;
  chrome.runtime.onMessage = { addListener: fn => { listener = fn; } };
  chrome.runtime.getManifest = () => ({ version: 'test' });
  w.PCC.engine = {};
  w.PCC.now = Date.now;
  run(w, 'allinone/src/ns-client.js');
  const F = w.PCC.fusion;
  F.poll = noop;
  F.call = async (op, args) => op === 'road' ? { plan: args } : args;
  run(w, 'allinone/src/shiny-engine.js');
  await F.Q.ready();
  const config = autoPruneShiny => new Promise(resolve => {
    listener({ type: 'PCC21', op: 'config', args: { autoPruneShiny } }, { id: chrome.runtime.id }, resolve);
  });
  const initial = await F.predict('road');
  assert.equal(initial.plan.autoPruneShiny, true);
  assert.equal(await F.predict('land'), initial.plan);
  for (const enabled of [false, true]) {
    const reply = await config(enabled);
    assert.equal(reply.ok, true);
    assert.equal(reply.data.prefs.huntOwner, 'tr1/100');
    assert.deepEqual(plain(reply.data.ids), [104]);
    assert.equal((await F.predict('land')).autoPruneShiny, enabled);
    assert.equal((await F.predict('road')).plan.autoPruneShiny, enabled);
  }
});

test('shiny-steer: yields on underground priority or disabledActions, then backs off only for real failures', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    wildN: 50,
    adv: { chapter: 1, node: 2, nodes: [0, 1, 2, 3, 4, 5], league: false, paused: false, pending: false }
  };
  const { w, chrome, getNow, advanceNow, setSave } = createQolSandbox({
    save,
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25], huntMode: 'pilot', globalPause: false }
  });
  run(w, 'allinone/src/ns-client.js');
  await w.PCG_QOL.ready();

  const F = w.PCC.fusion;
  let shinyTick = null;
  F.poll = (fn) => {
    shinyTick = fn;
    return noop;
  };

  let predictCalls = 0;
  let predictHook = null;
  F.predict = async () => {
    predictCalls++;
    if (predictHook) predictHook();
    return { n: 55, kind: 'move', dest: { ch: 5, cx: 1 }, here: { ch: 1, cx: 0 } };
  };

  const updateCalls = [];
  F.update = async (patch) => {
    updateCalls.push(structuredClone(patch));
    await w.PCG_QOL.setPrefs(patch);
  };

  let travelCalls = 0;
  let travelHandler = async (check) => {
    check();
    return false;
  };

  w.PCC.pilotSteps = {
    modal: () => null,
    read: () => save,
    actions: (check) => ({
      travel: async (target, restart, flag, valid) => {
        travelCalls++;
        return await travelHandler(check, target, restart, valid);
      }
    })
  };

  run(w, 'allinone/src/shiny-steer.js');
  assert.equal(typeof shinyTick, 'function');

  F.leader = true;
  F.until = getNow() + 600000;

  // Tick 1 hydrates loadedOwner from storage
  await shinyTick();
  assert.equal(predictCalls, 0);

  // A. Underground priority active before predict -> immediate yield
  F.intercept = true;
  w.PCC.underPlan = { staging: true };
  await shinyTick();
  assert.equal(F.intercept, false);
  assert.match(F.note, /地下洞窟/);
  assert.equal(predictCalls, 0);
  assert.equal(travelCalls, 0);

  // B. Underground priority activates during await F.predict('land') -> yield before exclusive/travel
  w.PCC.underPlan.staging = false;
  F.intercept = true;
  predictHook = () => { w.PCC.underPlan.staging = true; };
  await shinyTick();
  predictHook = null;
  assert.equal(F.intercept, false);
  assert.match(F.note, /地下洞窟/);
  assert.equal(predictCalls, 1);
  assert.equal(travelCalls, 0);

  // C. shiny_steer disabled via homepage priority order (chrome.storage.local['pcgComp.prefs.<who>'])
  w.PCC.underPlan.staging = false;
  await chrome.storage.local.set({ 'pcgComp.prefs.100-tr1': { disabledActions: ['shiny_steer'] } });
  F.intercept = true;
  await shinyTick();
  assert.equal(F.intercept, false);
  assert.match(F.note, /已停用闪光领航/);
  assert.equal(travelCalls, 0);

  // Re-enable shiny_steer via storage onChanged
  await chrome.storage.local.set({ 'pcgComp.prefs.100-tr1': { disabledActions: [] } });

  // The saved route or target queue can change while the engine predicts a move.
  predictHook = () => { void w.PCG_QOL.setPrefs({ huntIds: [4] }); };
  F.intercept = true;
  await shinyTick();
  assert.equal(F.intercept, false);
  await w.PCG_QOL.setPrefs({ huntIds: [25] });
  predictHook = () => setSave({ ...save, adv: { ...save.adv, node: 3 } });
  F.intercept = true;
  await shinyTick();
  assert.equal(F.intercept, false);
  assert.equal(travelCalls, 0);
  setSave(save);
  predictHook = null;

  // D. Mid-flight ugPreempted must clear F.intercept and NOT increment tries (even after 4+ consecutive preemptions)
  travelHandler = async (check) => {
    w.PCC.underPlan.staging = true;
    check(); // throws { ugPreempted: true }
    return false;
  };

  for (let i = 0; i < 4; i++) {
    w.PCC.underPlan.staging = false;
    F.until = getNow() + 600000;
    let err = null;
    try {
      await shinyTick();
    } catch (e) {
      err = e;
    }
    assert.ok(err && err.ugPreempted === true, `attempt ${i + 1} should throw ugPreempted`);
    assert.equal(F.intercept, false, `attempt ${i + 1} should clear F.intercept`);
    advanceNow(5000);
  }
  assert.equal(travelCalls, 4);
  assert.equal(updateCalls.length, 0);
  assert.equal(w.PCG_QOL.getPrefs().shinyAuto, true);

  // E. Three failed moves for the same signature trigger a cooldown on the fourth poll.
  w.PCC.underPlan.staging = false;
  travelHandler = async (check) => {
    check();
    return false;
  };
  for (let i = 0; i < 3; i++) {
    F.until = getNow() + 600000;
    await shinyTick();
    advanceNow(5000);
  }
  assert.equal(updateCalls.length, 0);
  F.until = getNow() + 600000;
  await shinyTick();
  assert.equal(travelCalls, 7);
  assert.deepEqual(updateCalls, []);
  assert.equal(F.prefs.shinyAuto, true);
  assert.equal(F.intercept, false);
  assert.equal(F.note, '领航暂遇阻，60 秒后自动重试');
  const park = 'pcc.park21.tr1/100';
  assert.equal((await chrome.storage.local.get(park))[park], null);
  advanceNow(59999);
  await shinyTick();
  assert.equal(travelCalls, 7);
  assert.equal(F.intercept, false);
  assert.equal(F.note, '领航暂遇阻，60 秒后自动重试');
  assert.equal((await chrome.storage.local.get(park))[park], null);
  advanceNow(1);
  await shinyTick();
  assert.equal(travelCalls, 8);
  assert.equal(F.prefs.shinyAuto, true);
  assert.equal(F.intercept, true);
});

async function steering({ prefs = {}, dex = {}, hold = null } = {}) {
  const owner = 'tr1/100', park = 'pcc.park21.' + owner;
  const save = { trainer: { id: 'tr1', since: 100 }, wildN: 50, adv: { chapter: 1, node: 0 }, dex };
  const env = createQolSandbox({
    save, chromeStorage: { [park]: hold },
    qolPrefs: { huntOwner: owner, shinyAuto: true, huntIds: [104], huntMode: 'pilot', ...prefs }
  });
  const { w } = env;
  run(w, 'allinone/src/ns-client.js');
  await tick();
  const F = w.PCC.fusion;
  const sim = {
    ...env, F, save, park, travels: [], predictions: [],
    plan: { n: 55, kind: 'move', dest: { ch: 5 }, here: { ch: 1 } },
    travel: async () => false
  };
  F.poll = fn => { sim.poll = fn; };
  F.predict = async () => { sim.predictions.push(plain(F.ids)); return sim.plan; };
  F.leader = true;
  F.until = env.getNow() + 600000;
  w.PCC.pilotSteps = {
    modal: () => sim.modal,
    actions(check) {
      sim.beforeMove?.();
      return { travel(target, restart, optimize, valid) {
        sim.travels.push([target.ch, restart]);
        return sim.travel(check, valid);
      } };
    }
  };
  w.PCC.returnScreen = { interrupted: () => sim.interrupted };
  run(w, 'allinone/src/shiny-steer.js');
  await sim.poll(); // Load this owner's parked route.
  return sim;
}

test('shiny-steer: invalidation after taking the lock and in-flight interruptions cost no retries or throttle', async () => {
  const sim = await steering();
  const { w, F, save, setSave, poll, travels, chrome } = sim;
  sim.beforeMove = () => setSave({ ...save, wildN: 51 });
  for (let i = 0; i < 4; i++) {
    await poll();
    setSave(save);
    sim.advanceNow(5000);
  }
  assert.equal(travels.length, 0);
  sim.beforeMove = null;
  const order = 'pcgComp.prefs.100-tr1';
  const setOrder = disabled => chrome.storage.local.set({ [order]: { disabledActions: disabled ? ['shiny_steer'] : [] } });
  const setPilot = busy => { w.PCC.pilot = { state: { busy } }; };
  const setConfig = changed => F.Q.setPrefs({ autoPruneShiny: !changed });
  const setLease = lost => { F.leader = !lost; };
  // No time elapses between interruptions. An accidental attempted() blocks the very next poll.
  for (const [interrupt, error] of [
    [setLease, /操作权变化/], [setOrder, /已停用闪光领航/], [setConfig, /配置已更改/],
    [setPilot], [value => { sim.modal = value; }], [value => { sim.interrupted = value; }]
  ]) {
    const count = travels.length;
    sim.travel = async check => {
      await interrupt(true);
      if (error) check();
      return false;
    };
    if (error) await assert.rejects(poll, error);
    else await poll();
    assert.equal(travels.length, count + 1);
    assert.equal(F.intercept, false);
    await interrupt(false);
  }
  sim.travel = async () => true;
  await poll();
  assert.equal(travels.length, 7);
  assert.equal(F.prefs.shinyAuto, true);
});

test('shiny-steer: map confirmation can be interrupted without charging a retry', async () => {
  const sim = await steering();
  sim.travel = async (check, valid) => {
    sim.setSave({ ...sim.save, adv: { ...sim.save.adv, paused: true } });
    assert.equal(valid(), false);
    sim.setSave(sim.save);
  };
  for (let i = 0; i < 4; i++) await sim.poll();
  assert.equal(sim.travels.length, 4);
  assert.equal(sim.F.intercept, false);
});

test('shiny-steer: never fast-write after a modal, user input or a new shiny during prediction', async () => {
  const sim = await steering({ prefs: { fastWrite: true } });
  let writes = 0;
  sim.chrome.runtime.sendMessage = async () => { writes++; return true; };
  for (const interrupt of [
    () => { sim.modal = true; },
    () => { sim.interrupted = true; },
    () => sim.setSave({ ...sim.save, dex: { 104: { shiny: true } } })
  ]) {
    sim.F.predict = async () => { interrupt(); return sim.plan; };
    await sim.poll();
    sim.modal = sim.interrupted = false;
    assert.equal(sim.F.intercept, false);
  }
  assert.equal(writes, 0);
  await sim.poll();
  assert.deepEqual(plain(sim.F.ids), []);
});

test('shiny-steer: same-chapter node 0 restart resets failures through either fast write or map fallback', async () => {
  const sim = await steering({ prefs: { fastWrite: true } });
  sim.plan.dest = { ch: 1 };
  let fastCalls = 0;
  for (const result of [false, false, 'map', false, false, 'fast', false, false, 'map']) {
    sim.chrome.runtime.sendMessage = async m => {
      assert.equal(m.type, 'PCC21_FAST');
      assert.equal(m.restart, true);
      fastCalls++;
      return result === 'fast';
    };
    sim.travel = async () => result === 'map';
    await sim.poll();
    assert.equal(sim.F.intercept, true);
    sim.advanceNow(4000);
  }
  assert.equal(fastCalls, 9);
  assert.deepEqual(sim.travels, Array(8).fill([1, true]));
});

test('shiny-steer: stuck custom routes fall back to pilot and preserve the existing auto switch', async () => {
  for (const shinyAuto of [true, false]) {
    const sim = await steering({ prefs: { huntMode: 'queue', shinyAuto } });
    sim.plan = { pick: { ch: 3 } };
    for (let n = 0; n < 4; n++) {
      await sim.poll();
      sim.advanceNow(5000);
    }
    assert.equal(sim.travels.length, 3);
    assert.equal(sim.F.prefs.huntMode, 'pilot');
    assert.equal(sim.F.prefs.shinyAuto, shinyAuto);
    assert.match(sim.F.note, shinyAuto ? /60 秒/ : /自定义追捕/);
    assert.equal(sim.F.intercept, false);
  }
});

test('shiny-steer: prune direct entries, registered forms and Unown only, then predict from the remaining queue', async () => {
  const shiny = { shiny: 1 };
  const sim = await steering({
    prefs: { huntIds: [104, 25, 201, 479, 6, 700, 133] },
    dex: { 104: shiny, 25: { caught: 1 }, 2501: shiny, 20127: shiny, 47905: shiny, 70061: shiny }
  });
  run(sim.w, 'allinone/src/data.js');
  sim.w.PCC.data = sim.w.PCC_DATA;
  await sim.poll();
  assert.deepEqual(plain(sim.F.ids), [25, 700, 133]);
  assert.equal(sim.F.prefs.shinyAuto, true);
  assert.match(sim.F.note, /已闪自动移出 4 个目标/);
  assert.equal(sim.predictions.length, 0);
  await sim.poll();
  assert.deepEqual(sim.predictions, [[25, 700, 133]]);
});

test('shiny-steer: pruning the last or an intermediate target preserves the parked return trip', async () => {
  const hold = { owner: 'tr1/100', n: 49, landHome: { ch: 7 } };
  for (const remaining of [[], [25]]) {
    const sim = await steering({
      prefs: { huntMode: 'queue', huntIds: [201, ...remaining] }, dex: { 20101: { shiny: true } }, hold
    });
    sim.travel = async () => true;
    sim.F.predict = async () => { throw Error('返程不依赖下一个目标的预测'); };
    await sim.poll();
    assert.deepEqual(sim.chromeStore.get(sim.park), hold);
    assert.equal(sim.travels.length, 0);
    assert.deepEqual(plain(sim.F.ids), remaining);
    assert.equal(sim.F.prefs.shinyAuto, !!remaining.length);
    assert.equal(sim.F.prefs.huntMode, remaining.length ? 'queue' : 'pilot');
    assert.match(sim.F.note, remaining.length ? /已闪自动移出 #201/ : /全部异色/);
    await sim.poll();
    assert.deepEqual(sim.travels, [[7, false]]);
    assert.equal(sim.chromeStore.get(sim.park), null);
  }
});

test('shiny-steer: pruning is opt-out, works while idle and never prunes another owner', async () => {
  for (const prefs of [{ autoPruneShiny: false }, { huntOwner: 'other/200' }, { shinyAuto: false }]) {
    const sim = await steering({ prefs, dex: { 104: { shiny: true } } });
    await sim.poll();
    const expected = prefs.shinyAuto === false ? [] : [104];
    assert.deepEqual(plain(sim.F.prefs.huntIds), expected);
    assert.equal(sim.F.prefs.huntOwner, prefs.huntOwner || 'tr1/100');
  }
});

test('shiny-steer: a newer owner, queue or opt-out in storage wins before onChanged arrives', async () => {
  for (const patch of [{ huntOwner: 'other/200' }, { huntIds: [6, 25] }, { autoPruneShiny: false }]) {
    const sim = await steering({ prefs: { huntIds: [104, 25] }, dex: { 104: { shiny: true } } });
    const key = sim.F.Q.PREFS_STORAGE_KEY;
    const newer = { ...sim.chromeStore.get(key), ...patch };
    sim.chromeStore.set(key, newer);
    await sim.poll();
    assert.deepEqual(sim.chromeStore.get(key), newer);
    assert.doesNotMatch(sim.F.note, /已闪自动移出/);
    assert.equal(sim.travels.length, 0);
  }
});

function shinyQueueRpc({ w, F, chrome }) {
  let listener;
  chrome.runtime.onMessage = { addListener: fn => { listener = fn; } };
  chrome.runtime.getManifest = () => ({ version: 'test' });
  w.PCC.engine = {};
  F.poll = noop;
  run(w, 'allinone/src/shiny-engine.js');
  async function request(op, args, queueBase) {
    const reply = await new Promise(resolve => {
      listener({ type: 'PCC21', op, args, queueBase }, { id: chrome.runtime.id }, resolve);
    });
    assert.equal(reply.ok, true, reply.error);
    return plain(reply.data);
  }
  return {
    async read() {
      const { account, ids, prefs } = await request('info');
      return { account, ids, owner: prefs.huntOwner || '' };
    },
    write: (queueBase, huntIds) => request('config', { huntIds }, queueBase)
  };
}

test('shiny-engine: queue edits reject changes before onChanged and recover on a fresh read', async () => {
  const sim = await steering({ prefs: { huntIds: [104, 25, 42] } });
  const { read, write } = shinyQueueRpc(sim);
  const key = sim.F.Q.PREFS_STORAGE_KEY;
  const before = await read();
  const pruned = { ...sim.chromeStore.get(key), huntIds: [25, 42] };
  sim.chromeStore.set(key, pruned); // Storage is ahead of the tab's in-memory prefs.
  assert.deepEqual(await write(before, [42, 104, 25]), { queueConflict: true });
  assert.deepEqual(await write({ ...before, ids: pruned.huntIds }, [42, 25]), { queueConflict: true });
  assert.deepEqual(sim.chromeStore.get(key), pruned);
  await sim.chrome.storage.local.set({ [key]: pruned });
  const fresh = await read();
  for (const change of [{ owner: 'other' }, { account: 'other' }, { ids: [42, 25] }]) {
    assert.deepEqual(await write({ ...fresh, ...change }, [42, 25]), { queueConflict: true });
  }
  assert.deepEqual((await write(fresh, [42, 25])).ids, [42, 25]);
  assert.deepEqual(sim.chromeStore.get(key).huntIds, [42, 25]);
});

test('shiny-engine: a queue edit waits for an in-flight shiny-steer prune and rejects its old base', async () => {
  const sim = await steering({ prefs: { huntIds: [104, 25, 42] }, dex: { 104: { shiny: true } } });
  const { read, write } = shinyQueueRpc(sim);
  const before = await read();
  const local = sim.chrome.storage.local, set = local.set;
  let release;
  const blocked = new Promise(resolve => { release = resolve; });
  local.set = async items => {
    local.set = set;
    await blocked;
    return set(items);
  };
  const pruning = sim.poll();
  await tick();
  const editing = write(before, [42, 104, 25]);
  await tick();
  release();
  await pruning;
  assert.deepEqual(await editing, { queueConflict: true });
  assert.deepEqual((await read()).ids, [25, 42]);
});

test('shiny-steer (P2-5): chrome.storage.onChanged during in-flight storage.get is not overwritten (both promise and callback paths)', async () => {
  // Part A: Promise-based get([k, pk]) during initial owner !== loadedOwner hydration
  const save = {
    trainer: { id: 'tr1', since: 100 },
    wildN: 50,
    adv: { chapter: 1, node: 2, nodes: [0, 1, 2, 3, 4, 5], league: false, paused: false, pending: false }
  };
  const prefsKey = 'pcgComp.prefs.100-tr1';
  const { w, chrome, getNow } = createQolSandbox({
    save,
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25], huntMode: 'pilot', globalPause: false }
  });
  run(w, 'allinone/src/ns-client.js');
  await w.PCG_QOL.ready();

  const F = w.PCC.fusion;
  let shinyTick = null;
  F.poll = (fn) => { shinyTick = fn; return noop; };
  let predictCalls = 0;
  F.predict = async () => {
    predictCalls++;
    return { n: 55, kind: 'move', dest: { ch: 5, cx: 1 }, here: { ch: 1, cx: 0 } };
  };
  F.update = async (patch) => { await w.PCG_QOL.setPrefs(patch); };
  w.PCC.pilotSteps = {
    modal: () => null,
    read: () => save,
    actions: () => ({ travel: async () => false })
  };

  run(w, 'allinone/src/shiny-steer.js');
  F.leader = true;
  F.until = getNow() + 600000;

  const origGet = chrome.storage.local.get.bind(chrome.storage.local);
  let resolvePromiseGet = null;
  const pendingCbGets = [];
  chrome.storage.local.get = (keys, cb) => {
    const list = Array.isArray(keys) ? keys : [keys];
    if (list.includes(prefsKey)) {
      if (typeof cb === 'function') {
        pendingCbGets.push(cb);
        return;
      }
      return new Promise((resolve) => { resolvePromiseGet = resolve; });
    }
    return origGet(keys, cb);
  };

  // Start tick 1 (fires callback ensureOrderDisabledLoaded AND promise get([parkKey, prefsKey]))
  const tick1Promise = shinyTick();
  await tick();
  assert.equal(typeof resolvePromiseGet, 'function', 'initial hydration must await chrome.storage.local.get([k, pk])');
  assert.ok(pendingCbGets.length >= 1, 'ensureOrderDisabledLoaded must issue callback-based chrome.storage.local.get([pk], cb)');

  // While BOTH in-flight gets are pending, user disables shiny_steer -> fires onChanged
  await chrome.storage.local.set({ [prefsKey]: { disabledActions: ['shiny_steer'] } });

  // Both stale gets (callback AND promise) resolve with disabledActions: [] -> MUST NOT overwrite onChanged!
  for (const cb of pendingCbGets) cb({ [prefsKey]: { disabledActions: [] } });
  resolvePromiseGet({ [prefsKey]: { disabledActions: [] } });
  await tick1Promise;

  // Next tick must honor disabledActions: ['shiny_steer'] and yield without calling predict
  F.intercept = true;
  await shinyTick();
  assert.equal(F.intercept, false);
  assert.match(F.note, /已停用闪光领航/);
  assert.equal(predictCalls, 0);

  // Part B: Reverse race on a second account (200-tr2):
  // stale callback & promise gets return ['shiny_steer'], while onChanged removes the key before gets resolve
  const save2 = {
    trainer: { id: 'tr2', since: 200 },
    wildN: 50,
    adv: { chapter: 1, node: 2, nodes: [0, 1, 2, 3, 4, 5], league: false, paused: false, pending: false }
  };
  const prefsKey2 = 'pcgComp.prefs.200-tr2';
  const { w: w2, chrome: chrome2, getNow: getNow2 } = createQolSandbox({
    save: save2,
    qolPrefs: { huntOwner: 'tr2/200', shinyAuto: true, huntIds: [25], huntMode: 'pilot', globalPause: false }
  });
  run(w2, 'allinone/src/ns-client.js');
  await w2.PCG_QOL.ready();

  const F2 = w2.PCC.fusion;
  let shinyTick2 = null;
  F2.poll = (fn) => { shinyTick2 = fn; return noop; };
  let predictCalls2 = 0;
  F2.predict = async () => {
    predictCalls2++;
    return { n: 55, kind: 'move', dest: { ch: 5, cx: 1 }, here: { ch: 1, cx: 0 } };
  };
  F2.update = async (patch) => { await w2.PCG_QOL.setPrefs(patch); };
  w2.PCC.pilotSteps = {
    modal: () => null,
    read: () => save2,
    actions: () => ({ travel: async () => false })
  };

  run(w2, 'allinone/src/shiny-steer.js');
  F2.leader = true;
  F2.until = getNow2() + 600000;

  const origGet2 = chrome2.storage.local.get.bind(chrome2.storage.local);
  let resolvePromiseGet2 = null;
  const pendingCbGets2 = [];
  chrome2.storage.local.get = (keys, cb) => {
    const list = Array.isArray(keys) ? keys : [keys];
    if (list.includes(prefsKey2)) {
      if (typeof cb === 'function') {
        pendingCbGets2.push(cb);
        return;
      }
      return new Promise((resolve) => { resolvePromiseGet2 = resolve; });
    }
    return origGet2(keys, cb);
  };

  const t2Init = shinyTick2();
  await tick();
  assert.equal(typeof resolvePromiseGet2, 'function');
  assert.ok(pendingCbGets2.length >= 1);

  // Fire onChanged setting disabled, then removing key (newValue: undefined -> false, not null)
  await chrome2.storage.local.set({ [prefsKey2]: { disabledActions: ['shiny_steer'] } });
  await chrome2.storage.local.remove(prefsKey2);

  // Both stale gets now resolve with disabledActions: ['shiny_steer'] -> MUST NOT re-disable!
  for (const cb of pendingCbGets2) cb({ [prefsKey2]: { disabledActions: ['shiny_steer'] } });
  resolvePromiseGet2({ [prefsKey2]: { disabledActions: ['shiny_steer'] } });
  await t2Init;

  // Next tick must proceed to predict (shiny_steer remains enabled!)
  await shinyTick2();
  assert.equal(predictCalls2, 1, 'stale gets must not overwrite onChanged removal of disabledActions');
});

test('pilot: exports isUndergroundUrgent, executes take/send with pilot-ug while fusion.blocked() is true, and stops before snacks/addons/autoUp', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    adv: { unlocked: 50, badges: [], battle: null },
    mons: [
      { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
      { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false },
      { uid: 'm3', id: 7, level: 100, rank: 5, shiny: false }
    ],
    under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
  };

  const { w, getNow } = createQolSandbox({ save });
  const P = w.PCC;

  const kv = new Map();
  let analyzeState = {
    ready: true,
    unlocked: true,
    quota: { left: 10, sent: 0, perDay: 12, used: {}, starts: [1, 30, 60], resetAt: getNow() + 3600000 },
    runs: [{ id: 'run1', bay: 0, theme: 'lush', from: 1, finalFloor: 140, ready: true, done: true, start: getNow() - 60000, lootFinal: { geodes: [0, 0, 0, 1, 0], items: {} } }],
    bays: [{ bay: 0, run: null, next: 'lush' }],
    takeOrder: [0]
  };
  let groupWait = null;

  const calls = {
    take: [],
    depart: [],
    snacks: 0,
    addon: 0,
    autoUp: 0
  };

  P.now = () => getNow();
  P.parisDay = () => '2026-12-29';
  P.util = { esc: (x) => String(x), arr: (x) => (Array.isArray(x) ? x : []) };
  P.data = {
    solo: false,
    under: { themes: [{ key: 'lush', name: '繁茂溶洞' }, { key: 'frozen', name: '冰封溶洞' }] }
  };
  P.app = { verifiedBundle: 'app.test.js', dataState: 'ok', faults59: {}, save };
  P.page = { state: 'ok' };
  P.store = {
    ready: Promise.resolve(),
    get: (k, def) => (kv.has(k) ? kv.get(k) : def),
    set: (k, v) => kv.set(k, v)
  };
  P.ui = { el: null, onChange: noop, invalidate: noop, scheduleRender: noop, render: noop, toast: noop };
  P.dex = { isMega: () => false, baseOf: (id) => id };
  P.engine = {
    bundleName: () => 'app.test.js',
    ensure: async () => {},
    sync: async () => {},
    info: { bundle: 'app.test.js', seedsOk: true }
  };
  P.rotation = { ids: () => [] };
  P.floorReview = { match: () => null, count: () => 0, logView: () => '', actualTag: () => '' };
  P.returnScreen = { interrupted: () => false, begin: noop, clear: noop, idle: async () => {} };
  P.recovery = { suspended: () => false, save: noop, clear: noop, changed: noop, started: noop, recoverable: () => false };
  P.underground = { analyze: () => analyzeState, quota: () => analyzeState.quota };
  P.planner = {
    busy: false,
    result: null,
    cancel: noop,
    boardKey: () => 'bk-1',
    settingsKey: () => 'sk-1',
    loadout77: () => 'lo-1',
    startMatches: () => true,
    skipped: () => [],
    needsBoard: () => false,
    reserveIds: () => [],
    kept: () => false,
    groupDecision: () => groupWait,
    freeList: (info) => info.bays.filter((b) => !b.run && b.next),
    holdKey80: () => 'hk-1',
    current: () => null,
    validPlan: () => true,
    prepare: async () => ({ ok: true, slots: [] })
  };
  P.snacks = {
    defaults: { snackOn: false, snackList: [] },
    selection: () => [],
    enabled: (c) => Boolean(c.snackOn),
    step: async () => { calls.snacks++; return { acted: false, why: 'snack' }; }
  };
  P.autoUp = {
    defaults: { up: false, upRestore: false, upList: [], upLeads: [], upRoute: 'best', upCh: 0 },
    info: { out: null, pending: false },
    invalidate: noop,
    step: async () => { calls.autoUp++; return { acted: false, why: 'up' }; }
  };
  P.addons = {
    pilotSlots: [{
      tab: 'megadex',
      hasJob: () => true,
      pilotStep: async () => { calls.addon++; return { acted: false }; }
    }]
  };
  P.pilotSteps = {
    read: () => save,
    modal: () => null,
    getScreen: () => 'adventure',
    select: () => null,
    clearNotice: async () => false,
    actions: (check) => ({
      take: async (r) => {
        check();
        calls.take.push({ bay: r.bay, lockOwner: w.__PCC_MUTEX__.owner() });
      },
      depart: async (row, assertFn) => {
        check();
        assertFn(false);
        calls.depart.push({ bay: row.bay, lockOwner: w.__PCC_MUTEX__.owner() });
        save.under.n += 1;
        return { res: null };
      },
      underground: async () => { check(); },
      click: async () => { check(); }
    })
  };
  P.fusion = {
    intercept: true,
    leader: true,
    until: getNow() + 600000,
    prefs: { huntOwner: 'tr1/100' },
    account: 'tr1/100',
    blocked: () => true
  };

  run(w, 'allinone/src/pilot.js');
  await tick();

  assert.equal(typeof P.pilot.isUndergroundUrgent, 'function');
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'inactive pilot is not underground urgent');

  // Activate pilot with take + snacks + up enabled
  P.pilot.put('take', true);
  P.pilot.put('snackOn', true);
  P.pilot.put('up', true);
  Object.assign(P.pilot.state, {
    active: true,
    owner: '100-tr1',
    day: '2026-12-29',
    tickAt: 0,
    busy: false,
    generation: 1
  });

  // A. Urgent take runs with 'pilot-ug' even though P.fusion.blocked() returns true
  assert.equal(P.pilot.isUndergroundUrgent(), true);
  await P.pilot.tick();
  assert.equal(calls.take.length, 1);
  assert.equal(calls.take[0].lockOwner, 'pilot-ug');
  assert.equal(P.pilot.state.sessionTake, 1);
  assert.equal(w.__PCC_MUTEX__.owner(), null, 'pilot-ug mutex released after tick');
  assert.equal(calls.snacks, 0);
  assert.equal(calls.addon, 0);
  assert.equal(calls.autoUp, 0);

  // B. Urgent send runs with 'pilot-ug' even though P.fusion.blocked() returns true
  analyzeState.runs = [];
  P.pilot.put('send', true);
  P.pilot.state.tickAt = 0;
  P.pilot.state.batch = {
    day: '2026-12-29',
    settingsKey: 'sk-1',
    sent: 0,
    next: 0,
    slots: [{
      idx: 0,
      runN: 0,
      bay: 0,
      theme: 'lush',
      from: 1,
      loadout77: 'lo-1',
      changes: [],
      team: save.mons.map((m) => ({ ...m }))
    }]
  };

  assert.equal(P.pilot.isUndergroundUrgent(), true);
  await P.pilot.tick();
  assert.equal(calls.depart.length, 1);
  assert.equal(calls.depart[0].lockOwner, 'pilot-ug');
  assert.equal(w.__PCC_MUTEX__.owner(), null, 'pilot-ug mutex released after depart');
  assert.equal(calls.snacks, 0);
  assert.equal(calls.addon, 0);
  assert.equal(calls.autoUp, 0);

  // C. Handback before snacks/addons/autoUp when fusion wants control:
  // Suppose ugUrgent was true on entry, but inside tick() underground ends up waiting (e.g. groupWait kicks in).
  // Pilot must NOT fall through into snacks, L3 addons, or autoUp while fusion wants control.
  P.pilot.state.batch = null;
  P.pilot.state.tickAt = 0;
  let analyzeCalls = 0;
  P.underground.analyze = () => {
    analyzeCalls++;
    // First call is isUndergroundUrgent() -> looks ready; second call inside tick() -> group wait
    groupWait = analyzeCalls >= 2 ? { wait: true, message: '等待凑齐分组' } : null;
    return analyzeState;
  };
  await P.pilot.tick();
  assert.equal(calls.snacks, 0, 'must stop before snacks when fusion wants control');
  assert.equal(calls.addon, 0, 'must stop before L3 addons when fusion wants control');
  assert.equal(calls.autoUp, 0, 'must stop before autoUp when fusion wants control');
  assert.equal(w.__PCC_MUTEX__.owner(), null);

  // D. When underground is NOT urgent and fusion.blocked() is true, tick returns immediately
  P.pilot.put('take', false);
  P.pilot.put('send', false);
  P.pilot.state.tickAt = 0;
  assert.equal(P.pilot.isUndergroundUrgent(), false);
  await P.pilot.tick();
  assert.equal(calls.snacks, 0);
  assert.equal(calls.addon, 0);
  assert.equal(calls.autoUp, 0);
});

test('pilot: isUndergroundUrgent returns false during planner.busy (without batch), #evt-pick.open/cutscene, or !live() while idle', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    adv: { unlocked: 50, badges: [], battle: null },
    mons: [
      { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
      { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false },
      { uid: 'm3', id: 7, level: 100, rank: 5, shiny: false }
    ],
    under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
  };

  const { w, getNow } = createQolSandbox({ save });
  const P = w.PCC;
  const kv = new Map();
  let evtPickOpen = false;
  let captureFxOpen = false;
  let currentScreen = 'adventure';
  let isTitled = false;

  w.document.querySelector = (sel) => {
    if (sel === '#app #tabs') return {};
    if (sel === '#evt-pick.open,.lk-fx,.rc-fx,.capture-fx,.evo-fx') {
      return (evtPickOpen || captureFxOpen) ? {} : null;
    }
    return null;
  };
  w.document.body = { classList: { contains: (cls) => cls === 'titled' && isTitled } };

  const analyzeState = {
    ready: true,
    unlocked: true,
    quota: { left: 10, sent: 0, perDay: 12, used: {}, starts: [1, 30, 60], resetAt: getNow() + 3600000 },
    runs: [],
    bays: [{ bay: 0, run: null, next: 'lush' }],
    takeOrder: [0]
  };

  P.now = () => getNow();
  P.parisDay = () => '2026-12-29';
  P.util = { esc: (x) => String(x), arr: (x) => (Array.isArray(x) ? x : []) };
  P.data = { solo: false, under: { themes: [{ key: 'lush', name: '繁茂溶洞' }] } };
  P.app = { verifiedBundle: 'app.test.js', dataState: 'ok', faults59: {}, save };
  P.page = { state: 'ok' };
  P.store = { ready: Promise.resolve(), get: (k, def) => (kv.has(k) ? kv.get(k) : def), set: (k, v) => kv.set(k, v) };
  P.ui = { el: null, onChange: noop, invalidate: noop, scheduleRender: noop, render: noop, toast: noop };
  P.dex = { isMega: () => false, baseOf: (id) => id };
  P.engine = { bundleName: () => 'app.test.js', ensure: async () => {}, sync: async () => {}, info: { bundle: 'app.test.js', seedsOk: true } };
  P.rotation = { ids: () => [] };
  P.floorReview = { match: () => null, count: () => 0, logView: () => '', actualTag: () => '' };
  P.returnScreen = { interrupted: () => false, begin: noop, clear: noop, idle: async () => {} };
  P.recovery = { suspended: () => false, save: noop, clear: noop, changed: noop, started: noop, recoverable: () => false };
  P.underground = { analyze: () => analyzeState, quota: () => analyzeState.quota };
  P.planner = {
    busy: false,
    result: null,
    cancel: noop,
    boardKey: () => 'bk-1',
    settingsKey: () => 'sk-1',
    loadout77: () => 'lo-1',
    startMatches: () => true,
    skipped: () => [],
    needsBoard: () => false,
    reserveIds: () => [],
    kept: () => false,
    groupDecision: () => null,
    freeList: (info) => info.bays.filter((b) => !b.run && b.next),
    holdKey80: () => 'hk-1',
    current: () => null,
    validPlan: () => true,
    prepare: async () => ({ ok: true, slots: [] })
  };
  P.snacks = { defaults: { snackOn: false, snackList: [] }, selection: () => [], enabled: () => false, step: async () => ({ acted: false }) };
  P.autoUp = { defaults: { up: false, upRestore: false, upList: [], upLeads: [], upRoute: 'best', upCh: 0 }, info: { out: null, pending: false }, invalidate: noop, step: async () => ({ acted: false }) };
  P.pilotSteps = { read: () => save, modal: () => null, getScreen: () => currentScreen, select: () => null, clearNotice: async () => false, actions: () => ({}) };

  run(w, 'allinone/src/pilot.js');
  await tick();

  P.pilot.put('send', true);
  Object.assign(P.pilot.state, { active: true, owner: '100-tr1', day: '2026-12-29', tickAt: 0, busy: false, task: '', batch: null, generation: 1 });

  // Baseline: ready to send -> urgent
  assert.equal(P.pilot.isUndergroundUrgent(), true);

  // 1. Background planning (planner.busy === true without state.batch) -> NOT urgent
  P.planner.busy = true;
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'must not starve shiny-steer/offline-reroll while planner.busy without batch');

  // With a ready batch, still urgent even if planner.busy flipped
  P.pilot.state.batch = { day: '2026-12-29', settingsKey: 'sk-1', sent: 0, next: 0, slots: [] };
  assert.equal(P.pilot.isUndergroundUrgent(), true);
  P.pilot.state.batch = null;
  P.planner.busy = false;
  assert.equal(P.pilot.isUndergroundUrgent(), true);

  // 2. Team picker (#evt-pick.open) or cutscene (.capture-fx) while !state.busy -> NOT urgent
  evtPickOpen = true;
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'must not starve auto-lineup while #evt-pick.open is active');
  evtPickOpen = false;
  captureFxOpen = true;
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'must not be urgent during capture cutscene while idle');
  captureFxOpen = false;
  assert.equal(P.pilot.isUndergroundUrgent(), true);

  // 3. Not live (titled screen or no screen) while !state.busy -> NOT urgent
  isTitled = true;
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'must not be urgent on title screen');
  isTitled = false;
  currentScreen = '';
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'must not be urgent when getScreen() is empty');
  currentScreen = 'adventure';
  assert.equal(P.pilot.isUndergroundUrgent(), true);

  // 4. While actively executing a send/take/planning step (state.busy === true), stays urgent
  evtPickOpen = true;
  P.pilot.state.busy = true;
  P.pilot.state.task = 'send';
  assert.equal(P.pilot.isUndergroundUrgent(), true);
});

async function createPilotSandbox(opts = {}) {
  const save = opts.save || {
    trainer: { id: 'tr1', since: 100 },
    adv: { unlocked: 50, badges: [], battle: null },
    mons: [
      { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
      { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false },
      { uid: 'm3', id: 7, level: 100, rank: 5, shiny: false }
    ],
    under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
  };

  const sandbox = createQolSandbox({ save, chromeStorage: opts.chromeStorage, qolPrefs: opts.qolPrefs });
  const { w, getNow } = sandbox;
  const P = w.PCC;
  const kv = new Map();

  let currentModal = null;
  let clModalOpen = false;
  let sleepFxOpen = false;
  const analyzeState = opts.analyzeState || {
    ready: true,
    unlocked: true,
    quota: { left: 10, sent: 0, perDay: 12, used: {}, starts: [1, 30, 60], resetAt: getNow() + 3600000 },
    runs: [],
    bays: [{ bay: 0, run: null, next: 'lush' }],
    takeOrder: [0]
  };

  w.document.querySelector = (sel) => {
    if (sel === '#app #tabs') return {};
    if (sel === '#modal-root .cl-modal,.sleep-fx') {
      return (clModalOpen || sleepFxOpen) ? {} : null;
    }
    return null;
  };
  w.getComputedStyle = (el) => ({ visibility: el && el._hidden ? 'hidden' : 'visible' });

  const calls = { take: 0, depart: 0 };

  P.now = () => getNow();
  P.parisDay = () => '2026-12-29';
  P.util = { esc: (x) => String(x), arr: (x) => (Array.isArray(x) ? x : []) };
  P.data = { solo: false, under: { themes: [{ key: 'lush', name: '繁茂溶洞' }] } };
  P.app = { verifiedBundle: 'app.test.js', dataState: 'ok', faults59: {}, save };
  P.page = { state: 'ok' };
  P.store = { ready: Promise.resolve(), get: (k, def) => (kv.has(k) ? kv.get(k) : def), set: (k, v) => kv.set(k, v) };
  P.ui = { el: null, onChange: noop, invalidate: noop, scheduleRender: noop, render: noop, toast: noop };
  P.dex = { isMega: () => false, baseOf: (id) => id };
  P.engine = { bundleName: () => 'app.test.js', ensure: async () => {}, sync: async () => {}, info: { bundle: 'app.test.js', seedsOk: true } };
  P.rotation = { ids: () => [] };
  P.floorReview = { match: () => null, count: () => 0, logView: () => '', actualTag: () => '' };
  P.returnScreen = { interrupted: () => false, begin: noop, clear: noop, idle: async () => {} };
  P.recovery = { suspended: () => false, save: noop, clear: noop, changed: noop, started: noop, recoverable: () => false };
  P.underground = { analyze: () => analyzeState, quota: () => analyzeState.quota };
  P.planner = {
    busy: false,
    result: null,
    cancel: noop,
    boardKey: () => 'bk-1',
    settingsKey: () => 'sk-1',
    loadout77: () => 'lo-1',
    startMatches: () => true,
    skipped: () => [],
    needsBoard: () => false,
    reserveIds: () => [],
    kept: () => false,
    groupDecision: () => null,
    freeList: (info) => info.bays.filter((b) => !b.run && b.next),
    holdKey80: () => 'hk-1',
    current: () => null,
    validPlan: () => true,
    prepare: async () => ({ ok: true, slots: [] })
  };
  P.snacks = { defaults: { snackOn: false, snackList: [] }, selection: () => [], enabled: () => false, step: async () => ({ acted: false }) };
  P.autoUp = { defaults: { up: false, upRestore: false, upList: [], upLeads: [], upRoute: 'best', upCh: 0 }, info: { out: null, pending: false }, invalidate: noop, step: async () => ({ acted: false }) };
  P.pilotSteps = {
    read: () => save,
    modal: () => currentModal,
    getScreen: () => 'adventure',
    select: () => null,
    clearNotice: async () => false,
    actions: (check) => ({
      take: async () => { check(); calls.take++; },
      depart: async (_row, assertFn) => { check(); if (assertFn) assertFn(false); calls.depart++; save.under.n += 1; return { res: null }; },
      underground: async () => { check(); },
      click: async () => { check(); }
    })
  };

  run(w, 'allinone/src/pilot.js');
  await tick();

  Object.assign(P.pilot.state, {
    active: true,
    owner: '100-tr1',
    day: '2026-12-29',
    tickAt: 0,
    busy: false,
    task: '',
    batch: null,
    tail81: null,
    generation: 1
  });

  return {
    ...sandbox,
    P,
    save,
    analyzeState,
    calls,
    setModal: (m) => { currentModal = m; },
    setClModalOpen: (v) => { clModalOpen = Boolean(v); },
    setSleepFxOpen: (v) => { sleepFxOpen = Boolean(v); }
  };
}

test('content-sync retries interrupted saves and ignores stale push, pull and HUD replies', async () => {
  const replies = [];
  const { w, chrome, setSave } = createQolSandbox({
    save: { lastTick: 1 },
    sendMessage: (m, cb) => { if (m.type === 'PCG_SYNC_SAVE') replies.push(cb); }
  });
  let handle, hudReply;
  chrome.runtime.onMessage = { addListener: fn => { handle = fn; } };
  const get = chrome.storage.local.get;
  chrome.storage.local.get = (keys, cb) => {
    if (Array.isArray(keys) && keys.includes('pcgComp.hudEnabled')) hudReply = cb;
    else return get(keys, cb);
  };
  run(w, 'allinone/companion/content-sync.js');
  const { syncIfChanged } = w.PcgContentSync;
  assert.equal(replies.length, 1);
  assert.equal(syncIfChanged(), false);
  chrome.runtime.lastError = { message: 'The message port closed before a response was received.' };
  replies[0]();
  chrome.runtime.lastError = null;
  assert.equal(syncIfChanged(), true);
  setSave({ lastTick: 2 });
  assert.equal(syncIfChanged(), true);
  replies[1]();
  assert.equal(syncIfChanged(), false);
  handle({ type: 'PCG_FORCE_READ_SAVE' }, {}, noop);
  replies[2]();
  assert.equal(syncIfChanged(), false);
  await chrome.storage.local.set({ 'pcgComp.hudEnabled': false });
  w.document.createElement = () => assert.fail('HUD was disabled during initial read');
  hudReply({ 'pcgComp.hudEnabled': true });
});

test('invalidated watchdog and content-sync leave no timers or listeners running', () => {
  const { w, chrome } = createQolSandbox({ save: { lastTick: 1 } });
  const timers = new Set();
  w.setInterval = fn => { timers.add(fn); return fn; };
  w.clearInterval = fn => { timers.delete(fn); };
  let sends = 0;
  chrome.runtime.sendMessage = (_m, cb) => {
    sends++;
    chrome.runtime.lastError = { message: 'Extension context invalidated.' };
    cb();
    chrome.runtime.lastError = null;
  };
  run(w, 'allinone/src/watchdog.js');
  run(w, 'allinone/companion/content-sync.js');
  assert.equal(w.PcgContentSync.isAlive(), false);
  assert.equal(timers.size, 0);
  assert.equal(sends, 2);
  w.dispatchEvent(new Event('online'));
  w.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(sends, 2);
  assert.equal(timers.size, 0);
});

test('companion tab lookup and injection probe accept only matching HTTPS game domains', async () => {
  const { w, chrome } = createQolSandbox();
  chrome.runtime.onMessage = { addListener: noop };
  chrome.scripting = { executeScript: async ({ func, args }) => [{ result: func(...args) }] };
  run(w, 'allinone/companion/bg-companion.js');
  const bg = w.PcgCompanionBackground;
  for (const [url, match] of [
    ['https://pokecatch-online.app/', true],
    ['https://a.b.pokecatch-online.netlify.app/', true],
    ['https://a.b.pokecatch-online.pages.dev/', true],
    ['https://a.pokecatch-online.app.example.org/', false],
    ['http://a.pokecatch-online.app/', false]
  ]) {
    w.location = new URL(url);
    assert.equal(bg.isGameTabUrl(url), match);
    assert.equal((await bg.probeTabRuntimeState(1)).notGameUrl, !match);
  }
});

test('addon and auto-lineup ignore stale preference reads after storage changes', async () => {
  const { w, P, save, chrome } = await createPilotSandbox();
  run(w, 'allinone/src/mega-dex-addon/addon-state.js');
  await tick();
  const deferred = [];
  chrome.storage.local.get = (_keys, cb) => deferred.push(cb);
  run(w, 'allinone/companion/addon-bridge.js');
  run(w, 'allinone/companion/auto-lineup.js');
  await tick();
  const { bridge, state } = P.mdAddon;
  state.putCfg(save, { mode: 'guide' });
  const prefs = (enabled, pin) => ({
    'pcgComp.alertPrefs': { enabled },
    'pcgComp.autoLineup': { enabled },
    'pcgComp.prefs.100-tr1': { pinnedTargets: [pin] }
  });
  await chrome.storage.local.set(prefs(false, 'new'));
  assert.ok(deferred.length >= 3);
  for (const cb of deferred) cb(prefs(true, 'old'));
  assert.equal(w.__PCG_AUTO_LINEUP__.getState().prefs.enabled, false);
  assert.equal(bridge.isCompanionAlertsEnabled(), false);
  assert.equal(bridge.getAutoLineupPrefs().enabled, false);
  assert.deepEqual(plain(state.getCfg(save).pinnedTargets), ['new']);
});

test('daily59 invalidates candy estimates after stopping, XP changes and candy tower entry', async () => {
  const { w, P, save } = await createPilotSandbox();
  P.queues = { choice: () => '', btn: () => '' };
  P.ui.actions = {};
  P.views = {};
  P.titles = {};
  P.dex.itemName = key => key;
  P.engine.call = async (_op, args) => ({ planned: [], spent: { candy: args.limit } });
  P.pilot.state.active = false;
  const cfg = P.pilot.load(save);
  Object.assign(cfg, { upPolicy: 'economy', upList: [{ uid: 'm1' }], upLimit: 5 });
  Object.assign(P.pilot.state, { active: true, sessionCandies: 2 });
  save.mons[0].level = 20;
  run(w, 'allinone/src/daily59.js');
  const preview = () => P.daily59.sweets(cfg);
  await P.ui.actions.budget59();
  assert.match(preview(), /candy ×3/);
  P.pilot.halt();
  assert.doesNotMatch(preview(), /candy ×/);
  await P.ui.actions.budget59();
  assert.match(preview(), /candy ×5/);
  save.mons[0].xp = 20;
  assert.doesNotMatch(preview(), /candy ×/);
  await P.ui.actions.budget59();
  save.candy = { run: { mons: [{ src: 'm1' }] } };
  assert.doesNotMatch(preview(), /candy ×/);
  let finish;
  const call = P.engine.call;
  P.engine.call = () => new Promise(resolve => { finish = resolve; });
  const stale = P.ui.actions.budget59();
  await tick();
  cfg.upLimit = 8;
  P.engine.call = call;
  await P.ui.actions.budget59();
  finish({ planned: [], spent: { candy: 5 } });
  await stale;
  assert.match(preview(), /candy ×8/);
});

test('recovery keeps the userscript binding across a reload but rejects a copied opener token', async () => {
  const session = new Map();
  let seq = 0;
  async function load(nav) {
    const { w, P, save, chrome } = await createPilotSandbox();
    P.pilot.state.active = false;
    P.ops = {};
    P.save = { read: () => save };
    chrome.runtime.id = 'pcc-allinone-userscript';
    chrome.runtime.sendMessage = (_m, cb) => cb({ token: 'transient-' + ++seq });
    w.crypto = { randomUUID: () => 'tab-' + ++seq };
    w.performance = { getEntriesByType: () => [{ type: nav }] };
    w.sessionStorage = { getItem: k => session.get(k), setItem: (k,v) => session.set(k,v) };
    run(w, 'allinone/src/recovery.js');
    await P.recovery.tab;
    return P.recovery.ctx.binding;
  }
  const first = await load('navigate');
  assert.ok(first);
  assert.equal(await load('reload'), first);
  assert.notEqual(await load('navigate'), first);
});

test('recovery releases tab protection even if stopped while the hold request is pending', async () => {
  const { w, P, save, chrome } = await createPilotSandbox();
  P.pilot.state.active = false;
  P.ops = {};
  P.save = { read: () => save };
  const holds = [];
  let grant;
  chrome.runtime.sendMessage = (m, cb) => {
    if (m.op === 'identify') return cb({ token: 'tab-1' });
    holds.push(m.on);
    if (m.on) grant = () => cb({ held: true });
    else cb({ held: false });
  };
  run(w, 'allinone/src/recovery.js');
  await tick();
  P.pilot.put('keepPage', true);
  P.pilot.state.active = true;
  P.recovery.started(null);
  await tick();
  assert.deepEqual(holds, [true]);
  P.pilot.state.active = false;
  P.recovery.clear();
  await tick();
  grant();
  await tick();
  assert.deepEqual(holds, [true, false]);
  assert.equal(P.recovery.ctx.held, false);
});

test('pilot discards cancelled lock requests and releases a late grant before allowing a fresh start', async () => {
  const {w,P} = await createPilotSandbox();
  const pilot=P.pilot;
  pilot.halt();
  pilot.put('take',true);
  let grant;
  w.navigator.locks={request:(_key,_opts,cb)=>new Promise(resolve=>{grant=()=>resolve(cb({}));})};
  const pending=pilot.start();
  await new Promise(setImmediate); // start waits for store.ready before requesting the lock
  assert.equal(typeof grant, 'function');
  pilot.detach();
  grant();
  await pending;
  assert.equal(pilot.state.active,false);
  w.navigator.locks.request=()=>{throw Error('storage denied');};
  await pilot.start();
  assert.equal(pilot.state.active,false);
  w.navigator.locks.request=(_key,_opts,cb)=>cb({});
  await pilot.start();
  assert.equal(pilot.state.active,true);
  pilot.halt();
  P.recovery.tab=Promise.resolve();
  const early=pilot.start();
  pilot.halt();
  await early;
  assert.equal(pilot.state.active,false);
});

test('pilot releases its mutex on setup errors and skips mutations after a lease expires', async () => {
  const {w,P,advanceNow,calls,analyzeState} = await createPilotSandbox();
  P.pilot.put('take',true);
  analyzeState.runs=[{id:'r',ready:true,done:true,lootFinal:{geodes:[]}}];
  P.engine.ensure=async()=>advanceNow(61000);
  await P.pilot.tick();
  assert.equal(calls.take,0);
  assert.equal(P.pilot.state.busy,false);
  advanceNow(1000);
  P.returnScreen.begin=()=>{throw Error('setup failed');};
  await P.pilot.tick();
  assert.equal(P.pilot.state.busy,false);
  assert.equal(w.__PCC_MUTEX__.owner(),null);
  assert.match(P.pilot.state.status,/setup failed/);
});

test('pilot (P1-2): isUndergroundUrgent returns false when usable mons < need even with state.batch or tail81 set', async () => {
  const { P, save, analyzeState } = await createPilotSandbox({
    save: {
      trainer: { id: 'tr1', since: 100 },
      adv: { unlocked: 50, badges: [], battle: null },
      mons: [
        { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
        { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false }
      ],
      under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
    }
  });

  P.pilot.put('send', true);

  // 1. state.batch non-null + only 2 usable mons (no friend offers -> need = 3) -> false (prevents starvation!)
  P.pilot.state.batch = {
    day: '2026-12-29',
    settingsKey: 'sk-1',
    sent: 0,
    next: 0,
    slots: [{ idx: 0, runN: 0, bay: 0, theme: 'lush', from: 1, loadout77: 'lo-1', changes: [], team: [] }]
  };
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'batch non-null with only 2 usable mons must return false');

  // 2. tail81 non-null + only 2 usable mons (no friend offers -> need = 3) -> false
  P.pilot.state.batch = null;
  P.pilot.state.tail81 = { key: 'bk-1', rows: [{ runN: 0, bay: 0, theme: 'lush' }] };
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'tail81 non-null with only 2 usable mons must return false');

  // 3. Adding a usable friend offer drops need from 3 to 2 -> both batch and tail81 become urgent
  P.friends = { offers: () => [{ uid: 'f1' }], reason: () => null };
  assert.equal(P.pilot.isUndergroundUrgent(), true, 'tail81 with 2 usable mons + friend offer (need=2) must return true');
  P.pilot.state.batch = { day: '2026-12-29', settingsKey: 'sk-1', sent: 0, next: 0, slots: [] };
  assert.equal(P.pilot.isUndergroundUrgent(), true, 'batch with 2 usable mons + friend offer (need=2) must return true');

  // 4. Remove friend offer (need=3) and add 3rd usable mon -> true for both batch and tail81
  P.friends = { offers: () => [], reason: () => null };
  save.mons.push({ uid: 'm3', id: 7, level: 100, rank: 5, shiny: false });
  assert.equal(P.pilot.isUndergroundUrgent(), true, 'batch with 3 usable mons must return true');

  P.pilot.state.batch = null;
  assert.equal(P.pilot.isUndergroundUrgent(), true, 'tail81 with 3 usable mons and !planner.busy must return true');

  // 5. tail81 gated on !(planner.busy || computing)
  P.planner.busy = true;
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'tail81 while planner.busy must return false');
  P.planner.busy = false;

  // 6. Used or reserved mon reducing usableCount below 3 -> false even with state.batch set
  P.pilot.state.batch = { day: '2026-12-29', settingsKey: 'sk-1', sent: 0, next: 0, slots: [] };
  analyzeState.quota.used = { m1: true };
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'quota.used reducing usableCount to 2 must return false');
  analyzeState.quota.used = {};
  P.planner.reserveIds = () => ['m2'];
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'reserveIds reducing usableCount to 2 must return false');
  P.planner.reserveIds = () => [];
  assert.equal(P.pilot.isUndergroundUrgent(), true);
});

test('pilot (P1-3): isUndergroundUrgent prevents modal deadlocks with .oc-modal, .gf-modal, #modal-root .cl-modal, and .sleep-fx', async () => {
  const { P, setModal, setClModalOpen, setSleepFxOpen } = await createPilotSandbox();
  P.pilot.put('send', true);
  P.pilot.put('capturePopup', false);
  P.pilot.put('gemPopup', false);

  const makeBtn = (opts = {}) => ({
    disabled: Boolean(opts.disabled),
    isConnected: opts.isConnected !== false,
    _hidden: Boolean(opts.hidden),
    getAttribute: (attr) => (attr === 'aria-disabled' && opts.ariaDisabled ? 'true' : null),
    matches: (sel) => {
      if (sel === '.gold:not(.danger)') return opts.gold !== false && !opts.danger;
      return false;
    },
    getClientRects: () => (opts.zeroRect ? [] : [{ width: 40, height: 20 }])
  });

  const makeModal = (opts = {}) => {
    const classes = new Set(opts.classes || ['modal', 'dexcard-modal', 'oc-modal']);
    const buttons = opts.buttons || [makeBtn()];
    return {
      classList: { contains: (c) => classes.has(c) },
      matches: (sel) => {
        if (sel === '#modal-root .modal.dexcard-modal:not(.mon-modal):not(.up-modal):not(.ev-modal):not(.dev-modal)') {
          return classes.has('modal') && classes.has('dexcard-modal') && !classes.has('mon-modal') && !classes.has('up-modal') && !classes.has('ev-modal') && !classes.has('dev-modal');
        }
        return false;
      },
      querySelectorAll: (sel) => (sel === '.modal-actions button' ? buttons : []),
      querySelector: (sel) => (opts.hasDisallowedChild && sel.includes('.rel-btn') ? {} : null)
    };
  };

  // Baseline: no modal -> urgent
  assert.equal(P.pilot.isUndergroundUrgent(), true);

  // 1. .oc-modal dexcard modal with cfg.capturePopup: false -> false (no deadlock with offline-reroll!)
  setModal(makeModal({ classes: ['modal', 'dexcard-modal', 'oc-modal'] }));
  assert.equal(P.pilot.isUndergroundUrgent(), false, '.oc-modal with capturePopup:false must return false');

  // 2. With cfg.capturePopup: true and single visible .gold:not(.danger) button -> true (clearNotice can dismiss)
  P.pilot.put('capturePopup', true);
  assert.equal(P.pilot.isUndergroundUrgent(), true, '.oc-modal with capturePopup:true and dismissible gold button must return true');

  // 3. Non-dismissible variants remain false even with capturePopup: true
  setModal(makeModal({ classes: ['modal', 'oc-modal'] })); // not .dexcard-modal
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'plain .oc-modal not matching .dexcard-modal must return false');

  setModal(makeModal({ buttons: [makeBtn({ danger: true })] }));
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'modal with .danger button must return false');

  setModal(makeModal({ buttons: [makeBtn({ zeroRect: true })] }));
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'modal with hidden/zero-rect button must return false');

  setModal(makeModal({ hasDisallowedChild: true }));
  assert.equal(P.pilot.isUndergroundUrgent(), false, 'modal containing disallowed controls (.rel-btn/input/etc.) must return false');

  // 4. .gf-modal checks cfg.gemPopup instead of cfg.capturePopup
  setModal(makeModal({ classes: ['modal', 'dexcard-modal', 'gf-modal'] }));
  assert.equal(P.pilot.isUndergroundUrgent(), false, '.gf-modal with gemPopup:false must return false');
  P.pilot.put('gemPopup', true);
  assert.equal(P.pilot.isUndergroundUrgent(), true, '.gf-modal with gemPopup:true must return true');

  // 5. #modal-root .cl-modal or .sleep-fx present -> false even when modal() is null
  setModal(null);
  assert.equal(P.pilot.isUndergroundUrgent(), true);
  setClModalOpen(true);
  assert.equal(P.pilot.isUndergroundUrgent(), false, '#modal-root .cl-modal must force isUndergroundUrgent() === false');
  setClModalOpen(false);
  setSleepFxOpen(true);
  assert.equal(P.pilot.isUndergroundUrgent(), false, '.sleep-fx must force isUndergroundUrgent() === false');
  setSleepFxOpen(false);
  assert.equal(P.pilot.isUndergroundUrgent(), true);
});

test('qol-core + pilot (P1-6): disabling underground in pcgComp.prefs.<who> disables isUndergroundUrgent and skips take/send in pilot.tick()', async () => {
  const { w, chrome, P, save, analyzeState, calls, getNow } = await createPilotSandbox({
    chromeStorage: {
      'pcgComp.prefs.100-tr1': { disabledActions: ['underground'] }
    }
  });

  // Ready run for take + ready batch for send
  analyzeState.runs = [{
    id: 'run1',
    bay: 0,
    theme: 'lush',
    from: 1,
    finalFloor: 140,
    ready: true,
    done: true,
    start: getNow() - 60000,
    lootFinal: { geodes: [0, 0, 0, 1, 0], items: {} }
  }];
  P.pilot.put('take', true);
  P.pilot.put('send', true);

  // 1. qol-core reports underground disabled by homepage priority order
  assert.equal(w.PCG_QOL.isActionDisabledByOrder('underground', save), true);
  assert.equal(w.PCG_QOL.isActionDisabledByOrder('shiny_steer', save), false);

  // 2. pilot.isUndergroundUrgent(save) returns false
  assert.equal(P.pilot.isUndergroundUrgent(save), false, 'isUndergroundUrgent must return false when underground is disabled');

  // 3. pilot.tick() skips both take and send, does NOT invoke act.take / act.depart, and sets waitMsg mentioning 停用
  await P.pilot.tick();
  assert.equal(calls.take, 0, 'act.take must be skipped when underground is disabled');
  assert.equal(calls.depart, 0, 'act.depart must be skipped when underground is disabled');
  assert.match(P.pilot.state.status, /停用/, `expected waitMsg/status to mention 停用, got: ${P.pilot.state.status}`);

  // Also verify with a pre-built send batch and no runs
  analyzeState.runs = [];
  P.pilot.state.tickAt = 0;
  P.pilot.state.batch = {
    day: '2026-12-29',
    settingsKey: 'sk-1',
    sent: 0,
    next: 0,
    slots: [{ idx: 0, runN: 0, bay: 0, theme: 'lush', from: 1, loadout77: 'lo-1', changes: [], team: save.mons.map((m) => ({ ...m })) }]
  };
  assert.equal(P.pilot.isUndergroundUrgent(save), false);
  await P.pilot.tick();
  assert.equal(calls.depart, 0, 'act.depart must be skipped even with batch ready when underground is disabled');
  assert.match(P.pilot.state.status, /停用/);

  // 4. Re-enabling underground via chrome.storage.local.set restores urgency and executes depart
  await chrome.storage.local.set({ 'pcgComp.prefs.100-tr1': { disabledActions: [] } });
  assert.equal(w.PCG_QOL.isActionDisabledByOrder('underground', save), false);
  assert.equal(P.pilot.isUndergroundUrgent(save), true);
  P.pilot.state.tickAt = 0;
  await P.pilot.tick();
  assert.equal(calls.depart, 1, 're-enabling underground must allow act.depart to execute');
});

test('v0.6.42 underground staging accepts a missing start selector only for an existing 1F-only bay', async () => {
  const mons = [1, 4, 7].map(id => ({ uid: 'm' + id, id, level: 100 }));
  const save = {
    trainer: { id: 'tr1', since: 100 }, mons, items: {}, under: { slots: [], next: ['lush'] },
    eventTeams: { 'under:0': mons.map(m => m.uid) }
  };
  const { w } = createQolSandbox({ save });
  const slot = { bay: 0, from: 1, theme: 'lush', team: mons, changes: [] };
  const starts = [1];
  const nodes = new Map([['#ug-root .ug', {}], ['#ug-root .ug-bay[data-bay="0"]', {}]]);
  w.document.querySelector = sel => nodes.get(sel) || null;
  w.PCC.save = { read: () => save };
  w.PCC.underground = { quota: () => ({ starts }) };
  w.PCC.planner = {
    getState: () => ({ out: { ok: true, slots: [slot] }, valid: true }),
    getConfig: () => ({}), stagePlan: async () => {}
  };
  run(w, 'allinone/companion/qol/qol-underground-dispatch.js');
  const dispatch = w.PCG_UG_DISPATCH;
  async function stage() {
    const result = await dispatch.handleDispatch({ mode: 'stageOnly' });
    assert.equal(result.ok, true, result.error);
    await tick();
    const status = dispatch.getDispatchStatus();
    assert.equal(status.done, true);
    return status.error;
  }
  assert.equal(await stage(), '');
  nodes.delete('#ug-root .ug-bay[data-bay="0"]');
  assert.match(await stage(), /出发层控件/);
  nodes.set('#ug-root .ug-bay[data-bay="0"]', {});
  starts.push(25);
  assert.match(await stage(), /出发层控件/);
  nodes.set('#ug-root select[data-ug-from="0"]', { tagName: 'SELECT', value: '25' });
  assert.match(await stage(), /出发层未更新/);
  slot.from = 25;
  assert.equal(await stage(), '');
});

test('qol-underground-dispatch: preempts shiny-steer via isDispatching() within 1600ms, lets stageOnly reach stagePlan, and rejects non-preemptable/timeout cleanly', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    mons: [
      { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
      { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false },
      { uid: 'm3', id: 7, level: 100, rank: 5, shiny: false }
    ],
    items: {},
    eventTeams: {},
    under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
  };

  const { w, advanceNow } = createQolSandbox({ save });
  const mutex = w.__PCC_MUTEX__;

  // Fast virtual timer so preemption polling completes immediately without real sleeps
  let timeoutSeq = 0;
  let onPollTick = null;
  w.setTimeout = (fn, ms = 0) => {
    const id = ++timeoutSeq;
    // Ignore the boot sync timer (1200ms) and toast timers; drive preemption poll timers (120ms)
    if (ms === 120) {
      setImmediate(() => {
        advanceNow(ms);
        if (onPollTick) onPollTick();
        fn();
      });
    }
    return id;
  };
  w.sessionStorage = {
    _m: new Map(),
    getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
    setItem(k, v) { this._m.set(k, String(v)); },
    removeItem(k) { this._m.delete(k); }
  };

  const plan = {
    ok: true,
    online: false,
    day: '2026-12-29',
    n0: 0,
    slots: [{
      bay: 0,
      from: 1,
      theme: 'lush',
      runN: 0,
      floors: 120,
      changes: [],
      team: save.mons.map((m) => ({ ...m }))
    }]
  };

  let stagePlanCalls = 0;
  let stagePlanSawDispatching = false;
  let departCalls = 0;
  let departOwner = null;

  w.PCC.save = { read: () => save };
  w.PCC.pilot = { state: { active: false, busy: false } };
  w.PCC.dex = { isMega: () => false, baseOf: (id) => id, name: (id) => `Mon#${id}` };
  w.PCC.planner = {
    getState: () => ({ out: plan, valid: true }),
    getConfig: () => ({}),
    stagePlan: async () => {
      stagePlanCalls++;
      stagePlanSawDispatching = Boolean(w.PCG_UG_DISPATCH.isDispatching());
      mutex.release('shiny-steer');
    }
  };
  w.PCC.pilotSteps = {
    modal: () => null,
    dismissOfflineRecap: async () => {},
    same: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    actions: () => ({
      underground: async () => {},
      editBay: async () => {},
      depart: async () => {
        departCalls++;
        departOwner = mutex.owner();
        save.under.n += 1;
        save.under.slots.push({ bay: 0 });
        return { res: null };
      }
    })
  };

  run(w, 'allinone/companion/qol/qol-underground-dispatch.js');
  const D = w.PCG_UG_DISPATCH;
  assert.ok(D && typeof D.handleDispatch === 'function');

  // 1. stageAndDepart preempts shiny-steer: signals isDispatching() -> shiny-steer releases -> acquires ug-dispatch
  assert.equal(mutex.acquire('shiny-steer', 20000), true);
  let pollsObserved = 0;
  let sawDispatchingDuringWait = false;
  let sawUgPriorityDuringWait = false;
  onPollTick = () => {
    pollsObserved++;
    if (D.isDispatching()) sawDispatchingDuringWait = true;
    if (w.PCG_QOL.isUndergroundPriorityActive()) sawUgPriorityDuringWait = true;
    if (pollsObserved === 2) {
      mutex.release('shiny-steer');
    }
  };

  const res = await D.handleDispatch({ mode: 'stageAndDepart' });
  onPollTick = null;

  assert.equal(res.ok, true, `expected preemption to succeed, got ${JSON.stringify(res)}`);
  assert.equal(res.started, true);
  assert.equal(sawDispatchingDuringWait, true, 'must signal isDispatching() while preempting shiny-steer');
  assert.equal(sawUgPriorityDuringWait, true, 'must activate PCG_QOL.isUndergroundPriorityActive() while preempting');
  assert.equal(mutex.owner(), 'ug-dispatch', 'must hold ug-dispatch mutex immediately after preemption succeeds');

  // Let queued executeSequentialDepart microtask finish and release lock
  await tick();
  await tick();
  assert.equal(departCalls, 1);
  assert.equal(departOwner, 'ug-dispatch');
  assert.equal(D.isDispatching(), false);
  assert.equal(mutex.owner(), null);

  // Reset bay state for stageOnly test
  save.under.slots = [];
  save.under.n = 0;

  // 2. stageOnly does NOT reject prematurely when shiny-steer holds mutex; reaches planner.stagePlan()
  assert.equal(mutex.acquire('shiny-steer', 20000), true);
  const stageRes = await D.handleDispatch({ mode: 'stageOnly' });
  assert.equal(stageRes.ok, true, `stageOnly must not reject prematurely on shiny-steer: ${JSON.stringify(stageRes)}`);
  await tick();
  await tick();
  assert.equal(stagePlanCalls, 1);
  assert.equal(stagePlanSawDispatching, true);
  assert.equal(D.isDispatching(), false);

  // 3. Non-preemptable holder (e.g. casino-auto) rejects immediately without waiting or leaking dispatching
  assert.equal(mutex.acquire('casino-auto', 20000), true);
  let nonPreemptPolls = 0;
  onPollTick = () => { nonPreemptPolls++; };
  const blockedRes = await D.handleDispatch({ mode: 'stageAndDepart' });
  onPollTick = null;
  assert.equal(blockedRes.ok, false);
  assert.match(blockedRes.error, /casino-auto/);
  assert.equal(nonPreemptPolls, 0, 'non-preemptable holder should reject immediately without polling');
  assert.equal(D.isDispatching(), false);
  mutex.release('casino-auto');

  // 4. Preemptable holder (offline-reroll) that never yields times out cleanly and restores isDispatching() === false
  assert.equal(mutex.acquire('offline-reroll', 20000), true);
  let timeoutPolls = 0;
  onPollTick = () => { timeoutPolls++; };
  const timeoutRes = await D.handleDispatch({ mode: 'stageAndDepart' });
  onPollTick = null;
  assert.equal(timeoutRes.ok, false);
  assert.match(timeoutRes.error, /offline-reroll/);
  assert.ok(timeoutPolls >= 10, `expected polling up to 1600ms, saw ${timeoutPolls} polls`);
  assert.equal(D.isDispatching(), false, 'dispatching flag must be restored to false on preemption timeout');
  mutex.release('offline-reroll');
});

test('qol-underground-dispatch (P1-4 & P2-4a): rejects overlapping handleDispatch during async storage get, avoids isDispatching leak, and handles resume assertPilotIdle cleanly', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    mons: [
      { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
      { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false },
      { uid: 'm3', id: 7, level: 100, rank: 5, shiny: false }
    ],
    items: {},
    eventTeams: {},
    under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
  };

  const { w, chrome, getNow, advanceNow } = createQolSandbox({ save });
  const mutex = w.__PCC_MUTEX__;

  let timeoutSeq = 0;
  let onPollTick = null;
  w.setTimeout = (fn, ms = 0) => {
    const id = ++timeoutSeq;
    if (ms === 120) {
      setImmediate(() => {
        advanceNow(ms);
        if (onPollTick) onPollTick();
        fn();
      });
    }
    return id;
  };
  w.sessionStorage = {
    _m: new Map(),
    getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
    setItem(k, v) { this._m.set(k, String(v)); },
    removeItem(k) { this._m.delete(k); }
  };

  const plan = {
    ok: true,
    online: false,
    day: '2026-12-29',
    n0: 0,
    slots: [{
      bay: 0,
      from: 1,
      theme: 'lush',
      runN: 0,
      floors: 120,
      changes: [],
      team: save.mons.map((m) => ({ ...m }))
    }]
  };

  let departCalls = 0;
  w.PCC.parisDay = () => '2026-12-29';
  w.PCC.now = () => getNow();
  w.PCC.save = { read: () => save };
  w.PCC.pilot = { state: { active: false, busy: false } };
  w.PCC.dex = { isMega: () => false, baseOf: (id) => id, name: (id) => `Mon#${id}` };
  w.PCC.planner = {
    getState: () => ({ out: plan, valid: true }),
    getConfig: () => ({})
  };
  w.PCC.pilotSteps = {
    modal: () => null,
    dismissOfflineRecap: async () => {},
    same: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    actions: () => ({
      underground: async () => {},
      editBay: async () => {},
      depart: async () => {
        departCalls++;
        save.under.n += 1;
        save.under.slots.push({ bay: 0 });
        return { res: null };
      }
    })
  };

  run(w, 'allinone/companion/qol/qol-underground-dispatch.js');
  const D = w.PCG_UG_DISPATCH;

  // 1. Intercept chrome.storage.local.get so first handleDispatch pauses inside readAutoUnmegaPref()
  const origGet = chrome.storage.local.get.bind(chrome.storage.local);
  let holdNextPrefGet = true;
  let releasePrefGet = null;
  chrome.storage.local.get = (keys, cb) => {
    if (holdNextPrefGet) {
      holdNextPrefGet = false;
      if (typeof cb === 'function') {
        releasePrefGet = () => cb({});
        return;
      }
      return new Promise((resolve) => {
        releasePrefGet = () => resolve({});
      });
    }
    return origGet(keys, cb);
  };

  const p1 = D.handleDispatch({ mode: 'stageAndDepart' });
  await tick();
  assert.equal(typeof releasePrefGet, 'function', 'first handleDispatch should be awaiting chrome.storage.local.get');

  // Second overlapping handleDispatch MUST immediately reject via dispatchStarting guard
  const res2 = await D.handleDispatch({ mode: 'stageAndDepart' });
  assert.equal(res2.ok, false);
  assert.match(res2.error, /正在进行/, `expected concurrent dispatch rejection, got ${JSON.stringify(res2)}`);

  // Release storage get -> first dispatch completes cleanly and restores isDispatching() === false
  releasePrefGet();
  const res1 = await p1;
  assert.equal(res1.ok, true);
  assert.equal(res1.started, true);
  await tick();
  await tick();
  assert.equal(departCalls, 1);
  assert.equal(D.isDispatching(), false, 'isDispatching() must return false after completion');
  assert.equal(mutex.owner(), null);

  // 2. Preemption timeout via preemptWaiters does NOT leak isDispatching() === true
  save.under.slots = [];
  save.under.n = 0;
  assert.equal(mutex.acquire('shiny-steer', 20000), true);
  let sawTrueDuringPreempt = false;
  onPollTick = () => {
    if (D.isDispatching()) sawTrueDuringPreempt = true;
  };
  const timeoutRes = await D.handleDispatch({ mode: 'stageAndDepart' });
  onPollTick = null;
  assert.equal(timeoutRes.ok, false);
  assert.equal(sawTrueDuringPreempt, true, 'isDispatching() must be true while preemptWaiters > 0');
  assert.equal(D.isDispatching(), false, 'isDispatching() must not permanently leak true after preemption timeout');
  mutex.release('shiny-steer');

  // 3. P2-4a: executeSequentialDepart with mutexAlreadyAcquired: false (via checkDispatchResumeOnBoot)
  // handles assertPilotIdle() failure cleanly without throwing an unhandled rejection
  w.PCC.pilot.state.busy = true;
  w.PCC.pilot.state.task = 'send';
  w.sessionStorage.setItem(D.RESUME_STORAGE_KEY, JSON.stringify({
    ts: getNow(),
    owner: JSON.stringify(['tr1', 100]),
    day: '2026-12-29',
    planOnline: false,
    needEquipAfterReload: [],
    bayOrder: [{
      bay: 0,
      from: 1,
      theme: 'lush',
      runN: 0,
      floors: 120,
      team: save.mons.map((m) => ({ uid: m.uid, sp: m.id, lvl: m.level, rank: m.rank }))
    }]
  }));

  await assert.doesNotReject(
    () => D.checkDispatchResumeOnBoot(),
    'executeSequentialDepart (mutexAlreadyAcquired:false) must catch assertPilotIdle() cleanly'
  );
  assert.equal(D.isDispatching(), false, 'isDispatching() must remain false after assertPilotIdle failure');
  assert.equal(mutex.owner(), null, 'mutex must remain free after assertPilotIdle failure');
  const st = D.getDispatchStatus();
  assert.equal(st.active, false);
  assert.equal(st.done, true);
  assert.match(st.error, /游戏内自动化正在执行操作/, `expected pilot busy error status, got ${JSON.stringify(st)}`);
  assert.equal(departCalls, 1, 'depart must not execute when assertPilotIdle fails');
});

test('qol-offline-reroll (P1-5 & P2-4c): releases mutex before runOfflineSim, waits for underground priority before reload, and finally does not clobber newer activeRun', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    lastTick: Date.parse('2026-12-29T12:00:00Z'),
    adv: {
      zone: { id: 150, foe: 150, name: '超梦定点' }
    }
  };

  const { w, advanceNow } = createQolSandbox({
    save,
    qolPrefs: { offlineReroll: true, globalPause: false }
  });
  const Q = w.PCG_QOL;
  const mutex = w.__PCC_MUTEX__;

  // Controllable virtual timers for sleep(ms <= 1000); ignore long sim timeout (90000) and health poll (2000)
  let timerSeq = 0;
  const pendingTimers = new Map();
  w.setTimeout = (fn, ms = 0) => {
    const id = ++timerSeq;
    if (ms <= 1000) {
      pendingTimers.set(id, { fn, ms });
    }
    return id;
  };
  w.clearTimeout = (id) => {
    pendingTimers.delete(id);
  };
  const flushTimers = async (rounds = 1) => {
    for (let r = 0; r < rounds; r++) {
      const batch = Array.from(pendingTimers.entries());
      pendingTimers.clear();
      for (const [, entry] of batch) {
        advanceNow(entry.ms);
        entry.fn();
      }
      await tick();
      await tick();
    }
  };

  w.sessionStorage = {
    _m: new Map(),
    getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
    setItem(k, v) { this._m.set(k, String(v)); },
    removeItem(k) { this._m.delete(k); }
  };
  w.document.documentElement = {
    dataset: {},
    classList: { contains: () => false },
    getAttribute: () => '',
    appendChild: noop
  };
  w.document.body = { classList: { contains: () => false }, appendChild: noop };
  const makeMockEl = () => ({
    id: '',
    className: '',
    innerHTML: '',
    textContent: '',
    hidden: false,
    style: {},
    dataset: {},
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    setAttribute: noop,
    getAttribute: () => null,
    removeAttribute: noop,
    toggleAttribute: noop,
    addEventListener: noop,
    removeEventListener: noop,
    appendChild: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
    remove: noop,
    attachShadow: () => ({
      innerHTML: '',
      appendChild: noop,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: noop
    })
  });
  w.document.createElement = () => makeMockEl();
  let reloadCount = 0;
  let ownerAtReload = null;
  let ugActiveAtReload = null;
  w.location = {
    href: 'https://pokecatch-online.app/play',
    reload: () => {
      reloadCount++;
      ownerAtReload = mutex.owner();
      ugActiveAtReload = Q.isUndergroundPriorityActive();
    }
  };

  const simCalls = [];
  w.PCC.dex = { name: () => '超梦' };
  w.PCC.engine = {
    ensure: async () => {},
    cancelAll: noop,
    call: (cmd, payload) => {
      const entry = {
        cmd,
        payload,
        ownerAtStart: mutex.owner(),
        resolve: null
      };
      simCalls.push(entry);
      return new Promise((resolve) => {
        entry.resolve = resolve;
      });
    }
  };

  run(w, 'allinone/companion/qol/qol-offline-reroll.js');
  await Q.ready();
  await tick();

  assert.ok(Q.offlineReroll && typeof Q.offlineReroll.start === 'function');

  // --- Part A (P1-5): Mutex released BEFORE runOfflineSim; ug-dispatch acquires mid-sim; post-sim waitVisibleAndIdle blocks reload until UG clears ---
  const startRes = Q.offlineReroll.start(30, 'legend');
  assert.equal(startRes.ok, true);
  await tick();
  await tick();

  assert.equal(simCalls.length, 1, 'runOfflineSim should have invoked PCC.engine.call("offlinePredict")');
  assert.equal(simCalls[0].ownerAtStart, null, 'MUTEX_OWNER ("offline-reroll") must be released BEFORE runOfflineSim executes');

  // ug-dispatch can freely acquire mutex mid-sim!
  assert.equal(mutex.acquire('ug-dispatch', 60000), true, 'ug-dispatch must be able to acquire mutex during offline sim');
  assert.equal(Q.isUndergroundPriorityActive(), true);

  // Sim finishes with overTarget (would normally continueAndReload) while ug-dispatch STILL holds mutex
  simCalls[0].resolve({ ok: true, kind: 'overTarget', elapsed: 45 * 60000, foeName: '超梦' });
  await tick();
  await tick();

  // Drive several waitVisibleAndIdle sleep(600) ticks while ug-dispatch is still active
  await flushTimers(3);
  assert.equal(reloadCount, 0, 'must NOT continue/reload while isUndergroundPriorityActive() is true');
  assert.match(Q.offlineReroll.getState().phase, /地下洞窟优先执行中/);

  // Release ug-dispatch -> waitVisibleAndIdle wakes up, reacquires 'offline-reroll', and proceeds to reload!
  assert.equal(mutex.release('ug-dispatch'), true);
  assert.equal(Q.isUndergroundPriorityActive(), false);
  await flushTimers(6);

  assert.equal(reloadCount, 1, 'must reload once underground priority clears');
  assert.equal(ownerAtReload, 'offline-reroll', 'must reacquire offline-reroll mutex before reloading');
  assert.equal(ugActiveAtReload, false);

  // --- Part B (P2-4c): finally of superseded run1 must NOT clobber newer activeRun (run2) ---
  Q.offlineReroll.dismiss();
  await tick();

  const r1 = Q.offlineReroll.start(30, 'legend');
  assert.equal(r1.ok, true);
  await tick();
  await tick();
  assert.equal(simCalls.length, 2, 'run1 should be suspended inside runOfflineSim');

  // Dismiss run1 (sets activeRun = null and schedules run1 unwind via simCancelCb), then IMMEDIATELY start run2 synchronously
  Q.offlineReroll.dismiss();
  const r2 = Q.offlineReroll.start(30, 'legend');
  assert.equal(r2.ok, true, 'run2 must start immediately after dismiss');

  // Drain microtasks so run1's finally runs AFTER run2 has become activeRun
  await tick();
  await tick();
  await tick();

  // Verify run1's finally did NOT clobber run2's activeRun!
  const dupAttempt = Q.offlineReroll.start(30, 'legend');
  assert.equal(dupAttempt.ok, false);
  assert.equal(dupAttempt.error, 'already_running', 'run2 must still be activeRun (not clobbered by run1 finally)');
  assert.equal(Q.offlineReroll.getState().running, true);

  // Clean up run2
  Q.offlineReroll.destroy();
});

test('under-plan (P2-4b): stagePlan() preempts shiny-steer within 1600ms and immediately rejects casino-auto / globalPause without waiting', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    adv: { badges: [] },
    mons: [
      { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
      { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false },
      { uid: 'm3', id: 7, level: 100, rank: 5, shiny: false }
    ],
    items: {},
    eventTeams: {},
    under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
  };

  const { w, getNow, advanceNow } = createQolSandbox({ save });
  const P = w.PCC;
  const mutex = w.__PCC_MUTEX__;

  let pollTicks = 0;
  let onPoll = null;
  let timerSeq = 0;
  w.setTimeout = (fn, ms = 0) => {
    const id = ++timerSeq;
    if (ms === 120) {
      setImmediate(() => {
        pollTicks++;
        advanceNow(ms);
        if (onPoll) onPoll(pollTicks);
        fn();
      });
    }
    return id;
  };

  const kv = new Map();
  const analyzeState = {
    ready: true,
    unlocked: true,
    quota: { left: 10, sent: 0, perDay: 12, used: {}, starts: [1, 30, 60], resetAt: getNow() + 3600000 },
    runs: [],
    bays: [{ bay: 0, run: null, next: { key: 'lush', name: '繁茂溶洞' } }],
    takeOrder: [0]
  };

  P.now = () => getNow();
  P.parisDay = () => '2026-12-29';
  P.dayPhase = () => 'day';
  P.util = { esc: (x) => String(x), num: (x) => String(x) };
  P.html = {};
  P.views = {};
  P.data = { solo: false, regions: [], under: { themes: [{ key: 'lush', name: '繁茂溶洞' }, { key: 'frozen', name: '冰封溶洞' }, { key: 'crystal', name: '水晶溶洞' }] } };
  P.app = { save };
  P.save = { read: () => save };
  P.store = { ready: Promise.resolve(), get: (k, def) => (kv.has(k) ? kv.get(k) : def), set: (k, v) => kv.set(k, v) };
  P.ui = { actions: {}, onChange: noop, render: noop, invalidate: noop, setOpen: noop, toast: noop };
  P.dex = { isMega: () => false, baseOf: (id) => id, name: (id) => `Mon#${id}`, megaKey: () => null };
  P.floorReview = {
    mode: () => true, // online mode skips localDay82 prizeMap82
    getMode: () => 'mean',
    setMode: (v) => v,
    workers: () => 1,
    timeRule: () => ({})
  };
  P.underground = {
    analyze: () => analyzeState,
    quota: () => analyzeState.quota,
    nextRunIndex: () => 0,
    memberReason: () => null
  };
  P.rotation = { reserved: () => [] };
  P.pilot = { state: { active: false, busy: false }, config: { dress70: false }, load: () => ({}), record: noop };

  const reviewObj = { from: 1, n: 1, day: '2026-12-29', mean: 120, levels: [120] };
  const plannedSlot = {
    idx: 0,
    bay: 0,
    theme: 'lush',
    from: 1,
    runN: 0,
    floors: 120,
    score: 100,
    review: reviewObj,
    reviews: [reviewObj],
    alternatives: [{ from: 1, trials: 1, avg: 120, score: 100, rawScore: 100 }],
    changes: [],
    team: save.mons.map((m) => ({ uid: m.uid, id: m.id, level: m.level, rank: m.rank }))
  };
  P.engine = {
    supported: true,
    ensure: async () => {},
    sync: async () => {},
    call: async (cmd) => {
      if (cmd === 'underPlan') {
        return {
          ok: true,
          online: true,
          day: '2026-12-29',
          phase: null,
          n0: 0,
          sent: 0,
          runs: 1,
          reviewN: 1,
          starts: [1],
          orderList: [{ starts: [1], bays: [1] }],
          slots: [plannedSlot],
          forecast: []
        };
      }
      return { ok: true };
    }
  };

  let stageBayCalls = 0;
  let ownerDuringStageBay = null;
  P.pilotSteps = {
    modal: () => null,
    dismissOfflineRecap: async () => {},
    same: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    actions: () => ({
      underground: async () => {},
      editBay: async () => {},
      stageBay: async (row) => {
        stageBayCalls++;
        ownerDuringStageBay = mutex.owner();
        save.eventTeams['under:' + row.bay] = row.team.map((m) => m.uid);
      }
    })
  };

  run(w, 'allinone/src/under-plan.js');
  await tick();

  // Compute plan to populate st.out cleanly
  const out = await P.planner.compute();
  assert.equal(Boolean(out && out.ok), true, `compute() must produce a valid plan, error=${P.planner.error}`);

  // 1. Preempts 'shiny-steer' within 1600ms and completes stagePlan()
  assert.equal(mutex.acquire('shiny-steer', 20000), true);
  pollTicks = 0;
  let sawStagingTrueDuringWait = false;
  onPoll = (n) => {
    if (P.underPlan?.staging && w.PCG_QOL.isUndergroundPriorityActive()) sawStagingTrueDuringWait = true;
    if (n === 2) mutex.release('shiny-steer');
  };
  const stageRes = await P.planner.stagePlan();
  onPoll = null;
  assert.deepEqual(plain(stageRes), { ok: true, completed: 1, total: 1 });
  assert.equal(sawStagingTrueDuringWait, true, 'stagePlan must expose PCC.underPlan.staging while preempting');
  assert.equal(stageBayCalls, 1);
  assert.equal(ownerDuringStageBay, 'stagePlan');
  assert.equal(P.underPlan.staging, false);
  assert.equal(mutex.owner(), null);

  // 2. Non-preemptable holder ('casino-auto') rejects IMMEDIATELY with 0 polls (does not wait 1600ms)
  assert.equal(mutex.acquire('casino-auto', 20000), true);
  pollTicks = 0;
  onPoll = null;
  await assert.rejects(() => P.planner.stagePlan(), /当前有其他自动操作正在进行/);
  assert.equal(pollTicks, 0, 'non-preemptable holder casino-auto must reject immediately without 1600ms polling');
  assert.equal(P.underPlan.staging, false);
  assert.equal(mutex.owner(), 'casino-auto', 'must not release another owner mutex');
  mutex.release('casino-auto');

  // 3. globalPause rejects IMMEDIATELY with 0 polls (even when shiny-steer holds mutex)
  assert.equal(mutex.acquire('shiny-steer', 20000), true);
  await w.PCG_QOL.setPrefs({ globalPause: true });
  pollTicks = 0;
  await assert.rejects(() => P.planner.stagePlan(), /当前有其他自动操作正在进行/);
  assert.equal(pollTicks, 0, 'globalPause must reject immediately without 1600ms polling');
  assert.equal(P.underPlan.staging, false);
  await w.PCG_QOL.setPrefs({ globalPause: false });
  mutex.release('shiny-steer');

  for (const interrupt of [
    () => w.PCG_QOL.setPrefs({globalPause:true}),
    () => { advanceNow(120001); assert.equal(mutex.acquire('ug-dispatch', 10000),true); }
  ]) {
    P.pilotSteps.dismissOfflineRecap = async () => interrupt();
    await assert.rejects(P.planner.stagePlan(),/暂停或控制权/);
    assert.equal(stageBayCalls,1);
    assert.equal(P.underPlan.staging,false);
    await w.PCG_QOL.setPrefs({globalPause:false});
  }
  assert.equal(mutex.owner(),'ug-dispatch');
  const [a,b]=save.mons;
  a.id=49300;
  b.id=493;
  assert.match(P.planner.planIssue({ok:true,slots:[{team:[a,b]}]},save),/多只阿尔宙斯/);
});

test('qol-embed-underground (P2-4b): uses PCG_EMBED_UG_STAGING checked by qol-core without clobbering PCC.underPlan.staging', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    mons: [
      { uid: 'm1', id: 1, level: 100, rank: 5, shiny: false },
      { uid: 'm2', id: 4, level: 100, rank: 5, shiny: false },
      { uid: 'm3', id: 7, level: 100, rank: 5, shiny: false }
    ],
    items: {},
    eventTeams: {},
    under: { day: '2026-12-29', n: 0, used: {}, slots: [], next: ['lush', 'frozen', 'crystal'] }
  };

  const { w, advanceNow } = createQolSandbox({
    save,
    qolPrefs: { pageEmbeds: true, globalPause: false }
  });
  const Q = w.PCG_QOL;
  const mutex = w.__PCC_MUTEX__;

  let timerSeq = 0;
  let onPoll = null;
  w.setTimeout = (fn, ms = 0) => {
    const id = ++timerSeq;
    if (ms === 120) {
      setImmediate(() => {
        advanceNow(ms);
        if (onPoll) onPoll();
        fn();
      });
    }
    return id;
  };
  w.requestAnimationFrame = (fn) => { fn(); return 1; };
  w.cancelAnimationFrame = noop;

  let shadowClickHandler = null;
  const shadowWrap = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  const fakeShadow = {
    innerHTML: '',
    getElementById: (id) => (id === 'ug-wrap' ? shadowWrap : null),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: (type, fn) => {
      if (type === 'click') shadowClickHandler = fn;
    }
  };
  const fakeScr = {
    id: 'screen-underground',
    classList: { contains: () => true },
    insertBefore: (child) => { child.parentNode = fakeScr; child.isConnected = true; }
  };
  const fakeUgRoot = {
    id: 'ug-root',
    parentNode: fakeScr,
    querySelector: () => null,
    querySelectorAll: () => []
  };
  const attrs = new Map();
  w.document.documentElement = {
    dataset: {},
    classList: { contains: () => false },
    getAttribute: () => '',
    setAttribute: noop
  };
  w.document.getElementById = (id) => {
    if (id === 'screen-underground') return fakeScr;
    if (id === 'ug-root') return fakeUgRoot;
    return null;
  };
  w.document.createElement = () => ({
    id: '',
    style: {},
    dataset: {},
    isConnected: false,
    parentNode: null,
    nextSibling: fakeUgRoot,
    shadowRoot: null,
    setAttribute: (k, v) => attrs.set(k, v),
    getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
    removeAttribute: (k) => attrs.delete(k),
    toggleAttribute: (k, force) => {
      const next = force === undefined ? !attrs.has(k) : Boolean(force);
      if (next) attrs.set(k, '');
      else attrs.delete(k);
      return next;
    },
    remove: noop,
    attachShadow: function () { this.shadowRoot = fakeShadow; return fakeShadow; }
  });

  const planSnap = {
    valid: true,
    slots: [{
      bay: 0,
      bay1: 1,
      from: 1,
      theme: 'lush',
      team: save.mons.map((m) => ({ uid: m.uid, id: m.id, name: `Mon#${m.id}` }))
    }]
  };

  let stageBayCalls = 0;
  let ownerDuringStage = null;
  w.PCG_UG_DISPATCH = {
    isDispatching: () => false,
    buildUgPlanSnapshot: () => planSnap,
    buildClaimOrderSnapshot: () => ({ order: [] }),
    detectMegaConflicts: () => []
  };
  w.PCC.underPlan = { staging: false };
  w.PCC.save = { read: () => save };
  w.PCC.pilot = { state: { active: false, busy: false } };
  w.PCC.dex = { isMega: () => false, baseOf: (id) => id, name: (id) => `Mon#${id}` };
  w.PCC.pilotSteps = {
    modal: () => null,
    dismissOfflineRecap: async () => {},
    actions: () => ({
      underground: async () => {},
      editBay: async () => {},
      stageBay: async (row) => {
        stageBayCalls++;
        ownerDuringStage = mutex.owner();
        save.eventTeams['under:' + row.bay] = row.team.map((m) => m.uid);
      }
    })
  };

  run(w, 'allinone/companion/qol/qol-embed-underground.js');
  await Q.ready();
  await tick();

  assert.equal(typeof shadowClickHandler, 'function', 'qol-embed-underground must mount and bind shadow click handler');

  // 1. Preempt 'shiny-steer' while PCC.underPlan.staging starts false:
  //    PCG_EMBED_UG_STAGING becomes true -> qol-core isUndergroundPriorityActive() === true -> PCC.underPlan.staging stays false!
  assert.equal(mutex.acquire('shiny-steer', 20000), true);
  let polls = 0;
  let sawEmbedFlag = false;
  let sawQolActive = false;
  let sawUnderPlanStagingClobbered = false;
  onPoll = () => {
    polls++;
    if (w.PCG_EMBED_UG_STAGING === true) sawEmbedFlag = true;
    if (Q.isUndergroundPriorityActive()) sawQolActive = true;
    if (w.PCC.underPlan.staging !== false) sawUnderPlanStagingClobbered = true;
    if (polls === 2) mutex.release('shiny-steer');
  };

  shadowClickHandler({
    stopPropagation: noop,
    target: {
      closest: (sel) => (sel === '[data-act]' ? { dataset: { act: 'stage-bay', bay: '0' } } : null)
    }
  });

  // Drain async preemption & staging
  for (let i = 0; i < 12; i++) await tick();
  onPoll = null;

  assert.equal(sawEmbedFlag, true, 'must set root.PCG_EMBED_UG_STAGING = true while preempting');
  assert.equal(sawQolActive, true, 'qol-core isUndergroundPriorityActive() must detect PCG_EMBED_UG_STAGING');
  assert.equal(sawUnderPlanStagingClobbered, false, 'must NOT set or clobber PCC.underPlan.staging');
  assert.equal(stageBayCalls, 1);
  assert.equal(ownerDuringStage, 'ug-embed-stage');
  assert.equal(w.PCG_EMBED_UG_STAGING, false, 'PCG_EMBED_UG_STAGING must reset to false after preemption');
  assert.equal(mutex.owner(), null);

  // 2. When PCC.underPlan.staging becomes externally true mid-preemption, embed staging + teardown must NEVER clobber it to false
  assert.equal(mutex.acquire('shiny-steer', 20000), true);
  w.PCC.underPlan.staging = true;
  polls = 0;
  onPoll = () => {
    polls++;
    if (polls === 1) mutex.release('shiny-steer');
  };
  shadowClickHandler({
    stopPropagation: noop,
    target: {
      closest: (sel) => (sel === '[data-act]' ? { dataset: { act: 'stage-bay', bay: '0' } } : null)
    }
  });
  for (let i = 0; i < 12; i++) await tick();
  onPoll = null;

  assert.equal(w.PCG_EMBED_UG_STAGING, false);
  assert.equal(w.PCC.underPlan.staging, true, 'popEmbedStagingFlag must NOT clobber external PCC.underPlan.staging === true');
  w.PCG_EMBED_UG.destroy();
  assert.equal(w.PCC.underPlan.staging, true, 'teardown must NOT clobber external PCC.underPlan.staging === true');
});

test('Mega/Dex hosted restore borrows the pilot lock, standalone restore respects intervening pause and expiry', async () => {
  const {w,P,save,advanceNow}=await createPilotSandbox();
  run(w,'allinone/src/mega-dex-addon/addon-state.js');
  run(w,'allinone/src/mega-dex-addon/addon-exec.js');
  await tick();
  const {state,exec}=P.mdAddon, mutex=w.__PCC_MUTEX__;
  state.putCfg(save,{mode:'assist',pinnedOnly:false,autoSpot:true});
  save.adv.chapter=1;
  state.saveSnapshot(save);
  save.adv.chapter=2;
  state.session.pendingRestore=true;
  P.pilot.state.busy=true;
  assert.ok(mutex.acquire('pilot',60000));
  let moved=0;
  const result=await exec.step({s:save,state:P.pilot.state,c:{},note:noop,check:noop,
    read:()=>save,act:{travel:async dest=>{
      assert.equal(mutex.owner(),'pilot');
      assert.equal(dest.ch,1);
      moved++;
      return true;
    }}});
  assert.equal(result.acted,true,result.why);
  assert.equal(moved,1);
  assert.equal(P.pilot.state.pending,null);
  assert.equal(mutex.owner(),'pilot');
  mutex.release('pilot');
  Object.assign(P.pilot.state,{busy:false,active:false});
  for(const interrupt of [()=>w.PCG_QOL.setPrefs({globalPause:true}),()=>advanceNow(15001)]){
    P.pilotSteps.actions=check=>({travel:async()=>{
      assert.equal(mutex.owner(),'mega-dex');
      await interrupt();
      check();
      moved++;
    }});
    const stopped=await exec.runOnceNow(save);
    assert.match(stopped.why,/操作权/);
    assert.equal(moved,1);
    assert.equal(mutex.owner(),null);
    await w.PCG_QOL.setPrefs({globalPause:false});
  }
});

test('addon-exec: yields in checkSafetyGuards, standaloneTick, and buildStandaloneCtx check() with positive and negative runtime controls', async () => {
  const save = {
    trainer: { id: 'tr1', since: 100 },
    adv: { chapter: 5, node: 1, zone: null, tower: null, league: false, event: null, pending: false, paused: false, battle: null },
    mons: [],
    items: {}
  };

  const { w, getNow } = createQolSandbox({ save });
  const kv = new Map();
  w.PCC.store = {
    ready: Promise.resolve(),
    get: (k, def) => (kv.has(k) ? kv.get(k) : def),
    set: (k, v) => kv.set(k, v)
  };
  w.PCC.save = { read: () => save };

  // Track real runtime invocations of buildStandaloneCtx (via pilotSteps.actions) and exercise live check()
  let actionsCalls = 0;
  let liveCheckAssertionsRan = false;
  w.PCC.pilotSteps = {
    read: () => save,
    modal: () => null,
    actions: (check, note) => {
      actionsCalls++;
      // Exercise buildStandaloneCtx's live check() while standalonePilotState.active === true
      // Positive control: both idle -> check() does not throw
      assert.doesNotThrow(() => check(), 'buildStandaloneCtx check() must pass when underground is idle');

      // Negative control 1: PCG_UG_DISPATCH.isDispatching() === true -> throws deferred underground yield error
      const prevDispatch = w.PCG_UG_DISPATCH;
      w.PCG_UG_DISPATCH = { isDispatching: () => true };
      assert.throws(
        () => check(),
        (err) => Boolean(err && err.deferred === true && /地下洞窟/.test(err.message)),
        'buildStandaloneCtx check() must throw deferred error when isDispatching() is true'
      );
      w.PCG_UG_DISPATCH = prevDispatch;

      // Negative control 2: PCG_QOL.isUndergroundPriorityActive() === true (via PCG_EMBED_UG_STAGING) -> throws deferred error
      w.PCG_EMBED_UG_STAGING = true;
      assert.throws(
        () => check(),
        (err) => Boolean(err && err.deferred === true && /地下洞窟/.test(err.message)),
        'buildStandaloneCtx check() must throw deferred error when isUndergroundPriorityActive() is true'
      );
      w.PCG_EMBED_UG_STAGING = false;

      // Positive control restored
      assert.doesNotThrow(() => check(), 'buildStandaloneCtx check() must pass again after underground clears');
      liveCheckAssertionsRan = true;
      return { check, note };
    }
  };

  run(w, 'allinone/src/mega-dex-addon/addon-state.js');
  run(w, 'allinone/src/mega-dex-addon/addon-exec.js');

  const exec = w.PCC.mdAddon.exec;
  const stateApi = w.PCC.mdAddon.state;
  const ctx = { s: save, now: getNow(), c: { stopShiny: false } };
  const mdCfg = { stopBeforeShiny: 0, minFreeBoxSlots: 0 };

  // 1. Positive control for checkSafetyGuards: both isDispatching and isUndergroundPriorityActive are false -> ok: true
  w.PCG_UG_DISPATCH = { isDispatching: () => false };
  w.PCC.pilot = { state: { active: false, busy: false }, isUndergroundUrgent: () => false };
  assert.equal(w.PCG_QOL.isUndergroundPriorityActive(), false);
  assert.deepEqual(plain(exec.checkSafetyGuards(ctx, mdCfg)), { ok: true });

  // 2. Negative control A: isUndergroundPriorityActive() === true (via pilot.isUndergroundUrgent) -> ok: false mentioning underground
  w.PCC.pilot = { state: { active: false, busy: false }, isUndergroundUrgent: () => true };
  let guardRes = exec.checkSafetyGuards(ctx, mdCfg);
  assert.equal(guardRes.ok, false);
  assert.match(guardRes.why, /地下洞窟/);
  w.PCC.pilot = { state: { active: false, busy: false }, isUndergroundUrgent: () => false };
  assert.deepEqual(plain(exec.checkSafetyGuards(ctx, mdCfg)), { ok: true });

  // 3. Negative control B: isDispatching() === true -> ok: false mentioning underground
  w.PCG_UG_DISPATCH = { isDispatching: () => true };
  guardRes = exec.checkSafetyGuards(ctx, mdCfg);
  assert.equal(guardRes.ok, false);
  assert.match(guardRes.why, /地下洞窟/);

  // 4. Runtime verification of standaloneTick (via runOnceNow):
  //    - Negative control A: isDispatching() === true -> returns early BEFORE buildStandaloneCtx (actionsCalls stays 0)
  stateApi.putCfg(save, { mode: 'assist', pinnedOnly: false, autoSpot: true });
  let runRes = await exec.runOnceNow(save, { now: getNow() });
  assert.equal(runRes.ok, false);
  assert.equal(runRes.acted, false);
  assert.equal(actionsCalls, 0, 'standaloneTick must bail before buildStandaloneCtx when isDispatching() is true');

  //    - Negative control B: isDispatching() === false, isUndergroundPriorityActive() === true -> actionsCalls STILL 0
  w.PCG_UG_DISPATCH = { isDispatching: () => false };
  w.PCC.underPlan = { staging: true };
  assert.equal(w.PCG_QOL.isUndergroundPriorityActive(), true);
  runRes = await exec.runOnceNow(save, { now: getNow() });
  assert.equal(runRes.ok, false);
  assert.equal(actionsCalls, 0, 'standaloneTick must bail before buildStandaloneCtx when isUndergroundPriorityActive() is true');

  //    - Positive control: BOTH false -> standaloneTick DOES invoke buildStandaloneCtx & runs live check() assertions!
  w.PCC.underPlan.staging = false;
  assert.equal(w.PCG_QOL.isUndergroundPriorityActive(), false);
  await exec.runOnceNow(save, { now: getNow() });
  assert.equal(actionsCalls, 1, 'positive control: standaloneTick must invoke buildStandaloneCtx when underground is idle');
  assert.equal(liveCheckAssertionsRan, true, 'live buildStandaloneCtx check() runtime assertions must have executed');
});

// ============================================================================
// 3. Homepage Priority Ordering UI (sidepanel.js, addon-state.js)
// ============================================================================

test('sidepanel: DEFAULT_ACTION_ORDER and GLOBAL_ACTION_CATEGORIES place underground (#1 最高) and shiny_steer (#2 闪光领航)', () => {
  const sp = loadSidepanelExports();

  assert.equal(sp.DEFAULT_ACTION_ORDER.length, 12);
  assert.equal(sp.DEFAULT_ACTION_ORDER[0], 'underground');
  assert.equal(sp.DEFAULT_ACTION_ORDER[1], 'shiny_steer');

  assert.equal(sp.GLOBAL_ACTION_CATEGORIES[0].key, 'underground');
  assert.equal(sp.GLOBAL_ACTION_CATEGORIES[0].layer, '最高');

  const shinyMeta = sp.GLOBAL_ACTION_CATEGORIES.find((c) => c.key === 'shiny_steer');
  assert.ok(shinyMeta, 'shiny_steer must exist in GLOBAL_ACTION_CATEGORIES');
  assert.ok(shinyMeta.label.includes('闪光领航'), `expected shiny_steer label to contain 闪光领航, got ${shinyMeta.label}`);
});

test('sidepanel: normalizeActionOrder migrates legacy 11-item order and preserves custom shiny_steer index', () => {
  const sp = loadSidepanelExports();

  // Legacy 11-item saved order (without shiny_steer), with custom user ordering
  const legacyCustom = [
    'snacks',
    'mega_pickup',
    'underground',
    'mega_raid',
    'golden_spot',
    'timed_wild_mega',
    'wild_mega_base',
    'roamer_dex',
    'auto_up',
    'casino_auto',
    'daily_modes'
  ];
  const migrated = plain(sp.normalizeActionOrder(legacyCustom));
  assert.equal(migrated.length, 12);
  assert.deepEqual(migrated, [
    'snacks',
    'mega_pickup',
    'underground',
    'shiny_steer',
    'mega_raid',
    'golden_spot',
    'timed_wild_mega',
    'wild_mega_base',
    'roamer_dex',
    'auto_up',
    'casino_auto',
    'daily_modes'
  ]);

  // Legacy 11-item default order -> inserts shiny_steer right after underground (index 1)
  const legacyDefault = plain(sp.DEFAULT_ACTION_ORDER).filter((k) => k !== 'shiny_steer');
  assert.equal(legacyDefault.length, 11);
  assert.deepEqual(plain(sp.normalizeActionOrder(legacyDefault)), plain(sp.DEFAULT_ACTION_ORDER));

  // Custom order that ALREADY contains shiny_steer preserves user's chosen index
  const customWithShiny = [
    'underground',
    'snacks',
    'mega_pickup',
    'mega_raid',
    'golden_spot',
    'shiny_steer',
    'timed_wild_mega',
    'wild_mega_base',
    'roamer_dex',
    'auto_up',
    'casino_auto',
    'daily_modes'
  ];
  const preserved = plain(sp.normalizeActionOrder(customWithShiny));
  assert.deepEqual(preserved, customWithShiny);
  assert.equal(preserved.indexOf('shiny_steer'), 5);
});

test('sidepanel (P2-2): getGlobalActionStatusChip("shiny_steer", ...) handles disabled, globalPause, unloaded save, active shinyAuto, targetless huntModes, steps/items, selected huntIds, and idle', () => {
  const sp = loadSidepanelExports();
  const baseSave = { trainer: { id: 'tr1', since: 100 } };

  // 1. Disabled takes precedence over globalPause and active shinyAuto
  const disabledChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: ['shiny_steer'] },
    qolPrefs: { globalPause: true, huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25, 133], huntMode: 'pilot' }
  }, []);
  assert.equal(disabledChip.text, '已停用');

  // 2. globalPause takes precedence over active shinyAuto & unloaded save
  const pausedChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: [] },
    qolPrefs: { globalPause: true, huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25, 133], huntMode: 'pilot' }
  }, []);
  assert.deepEqual(plain(pausedChip), { cls: '', text: '全局暂停' });

  // 3. Unloaded save (null save or missing trainer.id) -> 未加载存档
  const noSaveChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: null,
    userPrefs: { disabledActions: [] },
    qolPrefs: { globalPause: false, huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25], huntMode: 'pilot' }
  }, []);
  assert.deepEqual(plain(noSaveChip), { cls: '', text: '未加载存档' });

  const noTrainerChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: {},
    userPrefs: { disabledActions: [] },
    qolPrefs: { globalPause: false, huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25], huntMode: 'pilot' }
  }, []);
  assert.deepEqual(plain(noTrainerChip), { cls: '', text: '未加载存档' });

  // 4. Active shinyAuto with selected huntIds -> 领航中 · N目标
  const activeChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: [] },
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25, 133], huntMode: 'pilot' }
  }, []);
  assert.equal(activeChip.cls, 'chip-purple');
  assert.equal(activeChip.text, '领航中 · 2目标');

  // 5. Custom huntModes WITH selected targets (> 0) -> mode label (chip-cobalt)
  for (const [mode, expectedLabel] of [
    ['queue', '队列追捕'],
    ['elite', '精英追捕'],
    ['chapter', '章节追捕'],
    ['items', '道具追捕'],
    ['steps', '步数重开']
  ]) {
    const modeChip = sp.getGlobalActionStatusChip('shiny_steer', {
      save: baseSave,
      userPrefs: { disabledActions: [] },
      qolPrefs: { huntOwner: 'tr1/100', shinyAuto: false, huntIds: [25], huntMode: mode }
    }, []);
    assert.equal(modeChip.cls, 'chip-cobalt', `huntMode=${mode} with targets should use chip-cobalt`);
    assert.equal(modeChip.text, expectedLabel);
  }

  // 6. Target-requiring huntModes (queue/elite/chapter) with 0 targets -> 待选目标
  for (const mode of ['queue', 'elite', 'chapter']) {
    const needTargetChip = sp.getGlobalActionStatusChip('shiny_steer', {
      save: baseSave,
      userPrefs: { disabledActions: [] },
      qolPrefs: { huntOwner: 'tr1/100', shinyAuto: false, huntIds: [], huntMode: mode }
    }, []);
    assert.deepEqual(plain(needTargetChip), { cls: '', text: '待选目标' }, `huntMode=${mode} with 0 targets must show 待选目标`);
  }

  // 7. Targetless huntModes (steps/items) with 0 targets -> 步数重开 / 道具追捕 (chip-cobalt)
  for (const [mode, expectedLabel] of [
    ['steps', '步数重开'],
    ['items', '道具追捕']
  ]) {
    const modeChip = sp.getGlobalActionStatusChip('shiny_steer', {
      save: baseSave,
      userPrefs: { disabledActions: [] },
      qolPrefs: { huntOwner: 'tr1/100', shinyAuto: false, huntIds: [], huntMode: mode }
    }, []);
    assert.deepEqual(plain(modeChip), { cls: 'chip-cobalt', text: expectedLabel }, `huntMode=${mode} with 0 targets must show ${expectedLabel}`);
  }

  // 8. Selected huntIds (pilot mode, shinyAuto off) -> 已选 N 目标
  const selectedChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: [] },
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: false, huntIds: [6, 150, 384], huntMode: 'pilot' }
  }, []);
  assert.equal(selectedChip.cls, 'chip-gold');
  assert.equal(selectedChip.text, '已选 3 目标');

  // 9. Idle (no shinyAuto, pilot mode, empty huntIds) -> 待机
  const idleChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: [] },
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: false, huntIds: [], huntMode: 'pilot' }
  }, []);
  assert.equal(idleChip.text, '待机');

  // 10. Owner mismatch falls back to 待机
  const mismatchChip = sp.getGlobalActionStatusChip('shiny_steer', {
    save: baseSave,
    userPrefs: { disabledActions: [] },
    qolPrefs: { huntOwner: 'other/999', shinyAuto: true, huntIds: [25], huntMode: 'queue' }
  }, []);
  assert.equal(mismatchChip.text, '待机');
});

test('sidepanel (P1-6): underground status chip and renderPrioritySection1Html reflect enabled vs disabled state with interactive controls', () => {
  const sp = loadSidepanelExports();
  const baseSave = { trainer: { id: 'tr1', since: 100 }, under: { slots: [] } };

  // 1. getGlobalActionStatusChip('underground', ...) when disabled vs enabled + dispatching
  const ugDisabledChip = sp.getGlobalActionStatusChip('underground', {
    save: baseSave,
    userPrefs: { disabledActions: ['underground'] },
    ugPlan: { dispatchStatus: { active: true } }
  }, []);
  assert.deepEqual(plain(ugDisabledChip), { cls: '', text: '已停用' });

  const ugDispatchingChip = sp.getGlobalActionStatusChip('underground', {
    save: baseSave,
    userPrefs: { disabledActions: [] },
    ugPlan: { dispatchStatus: { active: true } }
  }, []);
  assert.deepEqual(plain(ugDispatchingChip), { cls: 'chip-teal', text: '自动派遣中' });

  const state = {
    save: baseSave,
    qolPrefs: { huntOwner: 'tr1/100', shinyAuto: true, huntIds: [25], huntMode: 'pilot' },
    actionOrderExpanded: true,
    plan: { dex: { missing: { roamer: [], wildNow: [], needXpEvo: [] } } },
    ugPlan: { dispatchStatus: { active: true } }
  };

  // 2. Enabled underground renders is-top-priority on row & layer tag, checked checkbox, and interactive move buttons
  const html = sp.renderPrioritySection1Html(state, {}, []);
  assert.match(html, /class="pc-order-row is-enabled is-top-priority" data-action-order-row="underground"/);
  assert.match(html, /<span class="pc-layer-tag is-top-priority">最高<\/span>/);
  assert.match(html, /<input type="checkbox" data-action-cat-toggle="underground" checked>/);
  assert.match(html, /data-action-order-move="down" data-action-order-key="underground" title="下移顺位" >/);
  assert.match(html, /data-action-order-row="shiny_steer"/);
  assert.match(html, /data-action="goto-shiny-steer"/);
  assert.match(html, /闪光领航/);
  assert.match(html, /12\/12/);
  assert.match(html, /自动派遣中/);

  // Verify underground appears before shiny_steer in default order
  const ugPos = html.indexOf('data-action-order-row="underground"');
  const shinyPos = html.indexOf('data-action-order-row="shiny_steer"');
  assert.ok(ugPos > 0 && shinyPos > ugPos, 'underground row must render before shiny_steer row');

  // 3. Disabled underground omits is-top-priority on row & layer tag, shows 已停用, and keeps checkbox + move buttons interactive
  const ugDisabledHtml = sp.renderPrioritySection1Html(state, { disabledActions: ['underground'] }, []);
  assert.match(ugDisabledHtml, /11\/12/);
  assert.match(ugDisabledHtml, /class="pc-order-row is-disabled" data-action-order-row="underground"/);
  assert.doesNotMatch(ugDisabledHtml, /is-top-priority" data-action-order-row="underground"/);
  assert.match(ugDisabledHtml, /<span class="pc-layer-tag">最高<\/span>/);
  assert.match(ugDisabledHtml, /<input type="checkbox" data-action-cat-toggle="underground" >/);
  assert.match(ugDisabledHtml, /data-action-order-move="down" data-action-order-key="underground" title="下移顺位" >/);
  assert.match(ugDisabledHtml, /已停用/);

  // When moved to index 1 (e.g. after shiny_steer), BOTH up and down move buttons are interactive (neither disabled)
  const movedOrder = plain(sp.DEFAULT_ACTION_ORDER);
  movedOrder[0] = 'shiny_steer';
  movedOrder[1] = 'underground';
  const movedHtml = sp.renderPrioritySection1Html(state, { actionOrder: movedOrder, disabledActions: ['underground'] }, []);
  assert.match(movedHtml, /data-action-order-move="up" data-action-order-key="underground" title="上移顺位" >/);
  assert.match(movedHtml, /data-action-order-move="down" data-action-order-key="underground" title="下移顺位" >/);

  // 4. When shiny_steer is disabled, chip reflects 11/12 and row has is-disabled + 已停用
  const disabledHtml = sp.renderPrioritySection1Html(state, { disabledActions: ['shiny_steer'] }, []);
  assert.match(disabledHtml, /11\/12/);
  assert.match(disabledHtml, /class="pc-order-row is-disabled" data-action-order-row="shiny_steer"/);
  assert.match(disabledHtml, /已停用/);
});

test('sidepanel (P1-7): goto-shiny-steer calls shinyNavBtn.click() before switchTab("dex") with zero duplicate render, skips redundant switchTab on dex, and falls back to openPredictView("wild")', async () => {
  let mainClickListener = null;
  let dexRenderCount = 0;
  let panelDexSwitchCount = 0;
  let currentShinyNavBtn = null;

  const makePanel = (id) => {
    const classes = new Set();
    return {
      id,
      hidden: true,
      classList: {
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        contains: (c) => classes.has(c),
        toggle: (c, force) => {
          const next = force === undefined ? !classes.has(c) : Boolean(force);
          if (next) classes.add(c);
          else classes.delete(c);
          if (id === 'panel-dex' && c === 'active' && next) {
            panelDexSwitchCount++;
          }
          return next;
        }
      },
      setAttribute: noop,
      removeAttribute: noop,
      getAttribute: () => null,
      querySelector: () => null,
      querySelectorAll: () => []
    };
  };

  const panels = new Map([
    ['panel-priority', makePanel('panel-priority')],
    ['panel-dex', makePanel('panel-dex')],
    ['panel-predict', makePanel('panel-predict')]
  ]);
  const cockpitMain = {
    addEventListener(type, fn) {
      if (type === 'click') mainClickListener = fn;
    },
    querySelector: () => null,
    querySelectorAll: () => []
  };
  const dexRoot = {
    _html: '',
    get innerHTML() { return this._html; },
    set innerHTML(v) {
      this._html = String(v);
      dexRenderCount++;
    },
    querySelector: () => null,
    querySelectorAll: () => []
  };

  const document = {
    readyState: 'complete',
    hidden: false,
    documentElement: { setAttribute: noop, dataset: {}, classList: { add: noop, remove: noop, toggle: noop } },
    body: { setAttribute: noop, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false } },
    getElementById(id) {
      if (id === 'cockpitMain') return cockpitMain;
      if (id === 'dexRoot') return dexRoot;
      if (panels.has(id)) return panels.get(id);
      return null;
    },
    querySelector: () => null,
    querySelectorAll(sel) {
      if (sel === '#panel-dex .fnav button') {
        return currentShinyNavBtn ? [currentShinyNavBtn] : [];
      }
      return [];
    },
    addEventListener: noop,
    removeEventListener: noop
  };

  const ctx = vm.createContext({
    console,
    URL,
    URLSearchParams,
    document,
    setTimeout: () => 0,
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop,
    addEventListener: noop,
    removeEventListener: noop
  });
  ctx.window = ctx.self = ctx;
  run(ctx, 'allinone/companion/sidepanel.js');

  const sp = ctx.PcgSidePanel;
  assert.equal(typeof mainClickListener, 'function', 'sidepanel boot must bind delegated click handler on #cockpitMain');

  const makeGotoClickEvent = () => {
    const btn = {
      hasAttribute: (name) => name === 'data-action',
      getAttribute: (name) => (name === 'data-action' ? 'goto-shiny-steer' : null),
      closest: () => btn
    };
    return { target: btn, preventDefault: noop, stopPropagation: noop };
  };

  // Case 1: Starting on 'priority' tab, shinyNavBtn.click() runs BEFORE switchTab('dex') (and triggers exactly 1 dex render)
  const callOrder1 = [];
  sp.state.activeTab = 'priority';
  dexRenderCount = 0;
  panelDexSwitchCount = 0;
  currentShinyNavBtn = {
    textContent: '异色图鉴',
    click() {
      callOrder1.push(`shinyNavBtn.click@tab=${sp.state.activeTab}`);
      assert.equal(sp.state.activeTab, 'priority', 'shinyNavBtn.click() must execute BEFORE switchTab("dex")');
    }
  };
  await mainClickListener(makeGotoClickEvent());
  assert.deepEqual(callOrder1, ['shinyNavBtn.click@tab=priority']);
  assert.equal(sp.state.activeTab, 'dex');
  assert.equal(panelDexSwitchCount, 1, 'switchTab("dex") must run exactly once');
  assert.equal(dexRenderCount, 1, 'dexRoot must render exactly once (zero duplicate render)');

  // Case 2: If shinyNavBtn.click() itself switches to 'dex', handler must NOT re-call switchTab('dex')
  sp.state.activeTab = 'priority';
  dexRenderCount = 0;
  panelDexSwitchCount = 0;
  let navClicks2 = 0;
  currentShinyNavBtn = {
    textContent: '异色图鉴',
    click() {
      navClicks2++;
      assert.equal(sp.state.activeTab, 'priority');
      sp.switchTab('dex');
    }
  };
  await mainClickListener(makeGotoClickEvent());
  assert.equal(navClicks2, 1);
  assert.equal(sp.state.activeTab, 'dex');
  assert.equal(panelDexSwitchCount, 1, 'must NOT call switchTab("dex") a second time when shinyNavBtn.click() already switched');
  assert.equal(dexRenderCount, 1, 'zero duplicate render when shinyNavBtn.click() already switched to dex');

  // Case 3: Already on 'dex' tab -> calls shinyNavBtn.click() and does NOT re-call switchTab('dex')
  sp.state.activeTab = 'dex';
  dexRenderCount = 0;
  panelDexSwitchCount = 0;
  let navClicks3 = 0;
  currentShinyNavBtn = {
    textContent: '✨ 异色图鉴',
    click() {
      navClicks3++;
    }
  };
  await mainClickListener(makeGotoClickEvent());
  assert.equal(navClicks3, 1);
  assert.equal(sp.state.activeTab, 'dex');
  assert.equal(panelDexSwitchCount, 0, 'must NOT re-call switchTab("dex") when already on dex');
  assert.equal(dexRenderCount, 0);

  // Case 4: No shinyNavBtn found -> falls back to openPredictView("wild")
  sp.state.activeTab = 'priority';
  sp.state.predictView = 'other';
  currentShinyNavBtn = null;
  await mainClickListener(makeGotoClickEvent());
  assert.equal(sp.state.activeTab, 'predict', 'fallback must open predict tab');
  assert.equal(sp.state.predictView, 'wild', 'fallback must select wild predict viewer');
});

test('addon-state: sanitizeDisabledActions preserves both shiny_steer and underground', () => {
  const stateApi = loadAddonStateExports();

  assert.deepEqual(
    plain(stateApi.sanitizeDisabledActions(['shiny_steer', 'underground'])),
    ['shiny_steer', 'underground']
  );

  // Deduplication, trimming, and sidepanel-to-action mapping coexist cleanly
  assert.deepEqual(
    plain(stateApi.sanitizeDisabledActions([' shiny_steer ', 'underground', 'shiny_steer', '', null, 'mega_raid'])),
    ['shiny_steer', 'underground', 'autoMegaRaid']
  );
});
