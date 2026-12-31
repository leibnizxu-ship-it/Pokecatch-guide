const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SCRIPT_PATH = path.join(__dirname, "..", "pokecatch-guide-sync.user.js");
const SCRIPT_SRC = fs.readFileSync(SCRIPT_PATH, "utf8");

function createSharedGmEnv(opts = {}) {
  const store = new Map();
  const listeners = new Map();
  let failNextStorageWrite = Boolean(opts.failNextStorageWrite);
  const storageWriteDelayMs = Number(opts.storageWriteDelayMs || 0);
  const staleSyncCache = Boolean(opts.staleSyncCache);
  const writeOrder = [];

  function emit(key, oldVal, newVal) {
    const fns = listeners.get(key) || [];
    for (const fn of fns) fn(key, oldVal, newVal, true);
  }

  return {
    store,
    writeOrder,
    setFailNextStorageWrite(v) {
      failNextStorageWrite = Boolean(v);
    },
    apiForTab() {
      return {
        GM_getValue(key, fallback) {
          if (staleSyncCache && key === "pokecatch_guide_synced_save_v1") return fallback;
          return store.has(key) ? store.get(key) : fallback;
        },
        GM_setValue(key, value) {
          const oldVal = store.get(key);
          store.set(key, value);
          writeOrder.push(key);
          emit(key, oldVal, value);
        },
        GM_addValueChangeListener(key, fn) {
          if (!listeners.has(key)) listeners.set(key, []);
          listeners.get(key).push(fn);
          return key + ":" + listeners.get(key).length;
        },
        GM: {
          async getValue(key, fallback) {
            return store.has(key) ? store.get(key) : fallback;
          },
          async setValue(key, value) {
            if (key === "pokecatch_guide_synced_save_v1" && failNextStorageWrite) {
              failNextStorageWrite = false;
              throw new Error("QuotaExceededError: simulated storage full");
            }
            if (key === "pokecatch_guide_synced_save_v1" && storageWriteDelayMs > 0) {
              await new Promise((r) => setTimeout(r, storageWriteDelayMs));
            }
            const oldVal = store.get(key);
            store.set(key, value);
            writeOrder.push(key);
            emit(key, oldVal, value);
          }
        }
      };
    }
  };
}

function mountUserscriptTab({ url, gmEnv, localStorageData = {}, hasGuideBtn = false, viewerPage, hasViewerBtn = false }) {
  const parsedUrl = new URL(url);
  const ls = new Map(Object.entries(localStorageData));
  const winListeners = new Map();
  const docListeners = new Map();
  const postedMessages = [];
  const timers = [];
  const intervals = [];
  const appendedNodes = [];

  const body = {
    dataset: { page: viewerPage },
    appendChild(node) {
      appendedNodes.push(node);
      return node;
    }
  };

  const documentElement = { dataset: {} };

  const document = {
    title: hasGuideBtn ? "Poke'Catch 攻略百科" : hasViewerBtn ? "功能入口 · Pokecatch 查看器" : "Poke'Catch",
    visibilityState: "visible",
    documentElement,
    body,
    getElementById(id) {
      if (hasGuideBtn && id === "header-refresh-save-btn") return { id };
      if (hasViewerBtn && id === "importBtn") return { id };
      return appendedNodes.find((n) => n.id === id) || null;
    },
    createElement(tag) {
      return {
        tagName: tag.toUpperCase(),
        style: {},
        listeners: {},
        addEventListener(ev, fn) {
          this.listeners[ev] = fn;
        }
      };
    },
    addEventListener(ev, fn) {
      if (!docListeners.has(ev)) docListeners.set(ev, []);
      docListeners.get(ev).push(fn);
    }
  };

  const origin = parsedUrl.protocol === "file:" ? "null" : parsedUrl.origin;

  const win = {
    location: {
      href: parsedUrl.href,
      hostname: parsedUrl.hostname,
      pathname: parsedUrl.pathname,
      origin,
      protocol: parsedUrl.protocol
    },
    localStorage: {
      getItem: (k) => (ls.has(k) ? ls.get(k) : null),
      setItem: (k, v) => ls.set(k, String(v)),
      removeItem: (k) => ls.delete(k)
    },
    postMessage(data, targetOrigin) {
      postedMessages.push({ data, targetOrigin });
    },
    addEventListener(ev, fn) {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    },
    open() {
      return null;
    },
    document
  };

  const gmApi = gmEnv.apiForTab();
  const sandbox = {
    window: win,
    self: win,
    location: win.location,
    localStorage: win.localStorage,
    document,
    console: { log() {}, warn() {}, error() {} },
    URL,
    Date,
    Promise,
    String,
    Boolean,
    Number,
    Object,
    Array,
    setTimeout(fn, ms) {
      const t = setTimeout(fn, ms);
      timers.push(t);
      return t;
    },
    clearTimeout(t) {
      clearTimeout(t);
    },
    setInterval(fn, ms) {
      const iv = setInterval(fn, ms);
      intervals.push(iv);
      return iv;
    },
    clearInterval(iv) {
      clearInterval(iv);
    },
    ...gmApi
  };

  vm.createContext(sandbox);
  vm.runInContext(SCRIPT_SRC, sandbox, { filename: "pokecatch-guide-sync.user.js" });

  return {
    postedMessages,
    documentElement,
    localStorage: ls,
    dispatchWindowEvent(type) {
      for (const fn of winListeners.get(type) || []) fn();
    },
    setVisibility(state) {
      document.visibilityState = state;
      for (const fn of docListeners.get("visibilitychange") || []) fn();
    },
    dispatchPageMessage(data, msgOrigin = origin) {
      const fns = winListeners.get("message") || [];
      for (const fn of fns) fn({ origin: msgOrigin, data, source: {} });
    },
    cleanup() {
      for (const t of timers) clearTimeout(t);
      for (const iv of intervals) clearInterval(iv);
    }
  };
}

test("userscript v1.3.0 header includes MV3 async GM grants, update URLs, and broad match patterns", () => {
  assert.match(SCRIPT_SRC, /@version\s+1\.3\.0/);
  assert.match(SCRIPT_SRC, /@match\s+https:\/\/pokecatch-online\.app\/\*/);
  assert.match(SCRIPT_SRC, /@match\s+https:\/\/www\.pokecatch-online\.app\/\*/);
  assert.match(SCRIPT_SRC, /@match\s+https:\/\/\*\.pokecatch-online\.pages\.dev\/\*/);
  assert.match(SCRIPT_SRC, /@match\s+file:\/\/\/\*/);
  assert.match(SCRIPT_SRC, /@grant\s+GM\.getValue/);
  assert.match(SCRIPT_SRC, /@grant\s+GM\.setValue/);
  assert.match(SCRIPT_SRC, /@updateURL\s+https:\/\/leibnizxu-ship-it\.github\.io\/Pokecatch-guide\/pokecatch-guide-sync\.user\.js/);
  assert.match(SCRIPT_SRC, /@downloadURL\s+https:\/\/leibnizxu-ship-it\.github\.io\/Pokecatch-guide\/pokecatch-guide-sync\.user\.js/);
});

test("sync metadata and actual game-side storage cover every MV3 host pattern", async (t) => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "allinone", "manifest.json"), "utf8"));
  const matches = new Set(Array.from(SCRIPT_SRC.matchAll(/@match\s+(\S+)/g), m => m[1]));
  for (const pattern of manifest.host_permissions) {
    assert.ok(matches.has(pattern), pattern);
    const gmEnv = createSharedGmEnv();
    const url = pattern.replace("*.", "preview.").replace("/*", "/play");
    const tab = mountUserscriptTab({ url, gmEnv, localStorageData: { "gachamon-save-v1": "save" } });
    t.after(() => tab.cleanup());
    await new Promise(setImmediate);
    assert.equal(gmEnv.store.get("pokecatch_guide_synced_save_v1"), "save", url);
  }
});

test("generic local pages do not receive a save by filename or data-page, real standalone viewers still do", async (t) => {
  const gmEnv = createSharedGmEnv();
  const tabs = [
    { url: "file:///tmp/Pokecatch-notes.html" },
    { url: "http://localhost:5173/", viewerPage: "home" },
    { url: "file:///tmp/viewer/home.html", viewerPage: "home", hasViewerBtn: true }
  ].map(opts => mountUserscriptTab({ ...opts, gmEnv }));
  t.after(() => tabs.forEach(tab => tab.cleanup()));
  gmEnv.apiForTab().GM_setValue("pokecatch_guide_synced_save_v1", "save");
  await new Promise(setImmediate);
  assert.deepEqual(tabs.map(tab => tab.localStorage.get("pokecatch_guide_cached_save_v1")), [undefined, undefined, "save"]);
  assert.deepEqual(tabs.map(tab => tab.postedMessages.some(m => m.data.type === "pokecatch-save-sync")), [false, false, true]);
  assert.equal(tabs[2].postedMessages.at(-1).data.reqId, "");
});

test("only the active request ACK can force a sync despite old write failures and unrelated background saves", async (t) => {
  const gmEnv = createSharedGmEnv();
  const api = gmEnv.apiForTab();
  let reject;
  const promise = new Promise((_, fail) => { reject = fail; });
  const set = api.GM.setValue;
  api.GM.setValue = (key, value) => value === "old" ? promise : set(key, value);
  const guide = mountUserscriptTab({ url: "http://localhost/", gmEnv: { apiForTab: () => api }, hasGuideBtn: true });
  t.after(() => guide.cleanup());
  for (const reqId of ["old", "new"]) guide.dispatchPageMessage({ type: "pokecatch-request-sync", reqId });
  reject(new Error("Delayed failure"));
  await new Promise(setImmediate);
  api.GM_setValue("pokecatch_guide_synced_save_v1", "unrelated");
  api.GM_setValue("pokecatch_guide_pull_ack_v1", "old:ok");
  api.GM_setValue("pokecatch_guide_pull_ack_v1", "new:empty");
  await new Promise(setImmediate);
  assert.ok(!guide.postedMessages.some(m => m.data.reqId));
  api.GM_setValue("pokecatch_guide_synced_save_v1", "fresh");
  api.GM_setValue("pokecatch_guide_pull_ack_v1", "new:ok:2026-12-31T01:23:45Z");
  await new Promise(setImmediate);
  const [sync] = guide.postedMessages.filter(m => m.data.reqId);
  assert.equal(sync.data.reqId, "new");
  assert.equal(sync.data.saveJson, "fresh");
  assert.equal(sync.data.syncedAt, "2026-12-31T01:23:45Z");
  assert.equal(sync.data.force, true);
});

test("a restored game tab retries a failed pagehide write", async (t) => {
  const gmEnv = createSharedGmEnv();
  const api = gmEnv.apiForTab();
  api.GM_setValue = () => { throw new Error("Quota exceeded"); };
  const tab = mountUserscriptTab({
    url: "https://pokecatch-online.app/",
    gmEnv: { apiForTab: () => api },
    localStorageData: { "gachamon-save-v1": "original" }
  });
  t.after(() => tab.cleanup());
  await new Promise(setImmediate);
  tab.localStorage.set("gachamon-save-v1", "new");
  tab.dispatchWindowEvent("pagehide");
  assert.equal(gmEnv.store.get("pokecatch_guide_synced_save_v1"), "original");
  tab.setVisibility("visible");
  await new Promise(setImmediate);
  assert.equal(gmEnv.store.get("pokecatch_guide_synced_save_v1"), "new");
});

test("slow focus reads cannot post an older save after a new live notification", async (t) => {
  const gmEnv = createSharedGmEnv();
  const api = gmEnv.apiForTab();
  let resolveRead;
  api.GM.getValue = () => new Promise(resolve => { resolveRead = resolve; });
  const tab = mountUserscriptTab({ url: "http://localhost/", gmEnv: { apiForTab: () => api }, hasGuideBtn: true });
  t.after(() => tab.cleanup());
  tab.dispatchWindowEvent("focus");
  api.GM_setValue("pokecatch_guide_synced_save_v1", "fresh");
  resolveRead("stale");
  await new Promise(setImmediate);
  assert.deepEqual(tab.postedMessages.filter(m => m.data.type === "pokecatch-save-sync").map(m => m.data.saveJson), ["fresh"]);
});

test("game tab awaits STORAGE_KEY commit before PULL_ACK_KEY and delivers fresh save even when sync GM_getValue is stale", async () => {
  const saveJson = JSON.stringify({ trainer: { name: "Red", tag: "1234" }, mons: [{ id: 25, level: 50 }] });
  const gmEnv = createSharedGmEnv({ storageWriteDelayMs: 60, staleSyncCache: true });

  const gameTab = mountUserscriptTab({
    url: "https://pokecatch-online.app/",
    gmEnv,
    localStorageData: { "gachamon-save-v1": saveJson }
  });
  const guideTab = mountUserscriptTab({
    url: "https://leibnizxu-ship-it.github.io/Pokecatch-guide/",
    gmEnv,
    hasGuideBtn: true
  });

  try {
    assert.equal(guideTab.documentElement.dataset.pokecatchUserscript, "1.3.0");
    await new Promise((r) => setTimeout(r, 100));

    // Update save in game tab and request live pull from guide tab
    const updatedSave = JSON.stringify({ trainer: { name: "Red", tag: "1234" }, mons: [{ id: 25, level: 99 }] });
    gameTab.localStorage.set("gachamon-save-v1", updatedSave);
    gmEnv.writeOrder.length = 0;

    guideTab.dispatchPageMessage({ type: "pokecatch-request-sync", reqId: "req_race_1" });
    await new Promise((r) => setTimeout(r, 150));

    // Verify STORAGE_KEY committed before PULL_ACK_KEY
    const idxStorage = gmEnv.writeOrder.indexOf("pokecatch_guide_synced_save_v1");
    const idxAck = gmEnv.writeOrder.indexOf("pokecatch_guide_pull_ack_v1");
    assert.ok(idxStorage !== -1 && idxAck !== -1 && idxStorage < idxAck, "STORAGE_KEY must commit before PULL_ACK_KEY");

    const syncMsg = guideTab.postedMessages.find(
      (m) => m.data.type === "pokecatch-save-sync" && m.data.reqId === "req_race_1"
    );
    assert.ok(syncMsg, "guide tab must receive pokecatch-save-sync for req_race_1");
    assert.equal(syncMsg.data.saveJson, updatedSave);
    assert.equal(syncMsg.data.live, true);
  } finally {
    gameTab.cleanup();
    guideTab.cleanup();
  }
});

test("storage write error reports pokecatch-sync-error and does not poison lastRaw for retry", async () => {
  const saveJson = JSON.stringify({ trainer: { name: "Ash", tag: "0001" }, mons: [{ id: 6, level: 80 }] });
  const gmEnv = createSharedGmEnv({ failNextStorageWrite: true });

  const gameTab = mountUserscriptTab({
    url: "https://www.pokecatch-online.app/",
    gmEnv,
    localStorageData: { "gachamon-save-v1": saveJson }
  });
  const guideTab = mountUserscriptTab({
    url: "file:///C:/Users/demo/Pokecatch-guide/index.html",
    gmEnv,
    hasGuideBtn: true
  });

  try {
    await new Promise((r) => setTimeout(r, 60));

    // First pull fails due to simulated storage quota error
    gmEnv.setFailNextStorageWrite(true);
    guideTab.dispatchPageMessage({ type: "pokecatch-request-sync", reqId: "req_err_1" }, "null");
    await new Promise((r) => setTimeout(r, 60));

    const errMsg = guideTab.postedMessages.find(
      (m) => m.data.type === "pokecatch-sync-error" && m.data.reqId === "req_err_1"
    );
    assert.ok(errMsg, "guide tab must receive pokecatch-sync-error on write failure");
    assert.match(errMsg.data.message, /QuotaExceededError/);
    assert.equal(gmEnv.store.has("pokecatch_guide_synced_at_v1"), false, "failed save must not advance the cache timestamp");

    // Subsequent pull with same save succeeds because lastRaw was not poisoned
    guideTab.dispatchPageMessage({ type: "pokecatch-request-sync", reqId: "req_ok_2" }, "null");
    await new Promise((r) => setTimeout(r, 60));

    const okMsg = guideTab.postedMessages.find(
      (m) => m.data.type === "pokecatch-save-sync" && m.data.reqId === "req_ok_2"
    );
    assert.ok(okMsg, "retry pull must succeed after transient storage error");
    assert.equal(okMsg.data.saveJson, saveJson);
  } finally {
    gameTab.cleanup();
    guideTab.cleanup();
  }
});
