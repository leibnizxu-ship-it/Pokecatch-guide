const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const REPO_ROOT = path.resolve(__dirname, "..");
const WORKER_PATH = path.join(REPO_ROOT, "ug-worker.js");
const CLIENT_PATH = path.join(REPO_ROOT, "ug-worker-client.js");
const INDEX_PATH = path.join(REPO_ROOT, "index.html");

const workerMod = require("../ug-worker.js");
const clientMod = require("../ug-worker-client.js");
const SIM = require("../sim-engine.js");

test("a failed shared worker rescues every channel, including requests without a timeout", async () => {
  for (const failure of ["boot", "post", "timeout", "messageerror"]) {
    let worker;
    class FailingWorker {
      constructor() { worker = this; }
      postMessage(msg) {
        if (msg.reqId === 2 && failure === "post") throw new Error("post failed");
      }
      terminate() {}
    }
    const client = clientMod.createUndergroundWorkerClient({
      WorkerCtor: FailingWorker,
      timeoutMs: 0,
      getSimEngine: () => ({ optimizeUndergroundBatch: (_, o) => o.tag })
    });
    const first = client.optimizeBatchAsync([], { tag: 1 }, { channel: "a" });
    const second = client.optimizeBatchAsync([], { tag: 2 }, { channel: "b", timeoutMs: failure === "timeout" ? 5 : 0 });
    if (failure === "boot") worker.onmessage({ data: { reqId: 2, ok: false, bootError: true } });
    if (failure === "messageerror") worker.onmessageerror({});
    if (failure === "timeout") await new Promise(resolve => setTimeout(resolve, 15));
    // A late event from the dead worker must not race the queued fallback.
    worker.onmessage({ data: { reqId: 1, ok: true, result: "old" } });
    await Promise.resolve();
    assert.equal(client.getStats().pendingCount, 0, failure);
    assert.deepEqual((await Promise.all([first, second])).map(r => [r.via, r.result]), [["fallback", 1], ["fallback", 2]]);
  }
});

test("save invalidation drops worker replies and queued main-thread jobs without refilling the cache", async () => {
  let worker;
  class DeferredWorker {
    constructor() { worker = this; }
    postMessage() {}
  }
  for (const WorkerCtor of [DeferredWorker, null]) {
    const client = clientMod.createUndergroundWorkerClient({ WorkerCtor, getSimEngine: () => SIM });
    let rendered = false;
    const old = client.optimizeBatchAsync([], {}, { latestWins: false, onResult: () => { rendered = true; } });
    client.clearCache();
    if (WorkerCtor) worker.onmessage({ data: { reqId: 1, ok: true, result: {} } });
    assert.equal((await old).stale, true);
    assert.equal(rendered, false);
    assert.equal(client.getStats().cacheSize, 0);
  }
  const broken = clientMod.createUndergroundWorkerClient({ WorkerCtor: null, getSimEngine() { throw new Error("SIM unavailable"); } });
  assert.match((await broken.ping()).error.message, /SIM unavailable/);
});

function makeSampleSpecs() {
  const ids = [384, 383, 382, 150, 249, 250, 483, 484, 487];
  return ids.map((id, idx) => ({
    id,
    uid: `u_${id}_${idx}`,
    level: 100,
    rank: 5,
    shiny: idx % 2 === 0,
    shinyBonus: idx % 2 === 0 ? 0.1 : 0,
    tastePct: 0.2,
    tasteStat: "atk",
    _instanceKey: `uid:u_${id}_${idx}`,
    // Deliberately include a non-cloneable function inside _item to prove worker stripping + rehydration!
    _item: {
      mon: { id, uid: `u_${id}_${idx}` },
      label: `mon-${id}`,
      nonCloneableHelper: () => id
    }
  }));
}

test("syntax validation: ug-worker.js and ug-worker-client.js parse cleanly as valid JS", () => {
  const workerSrc = fs.readFileSync(WORKER_PATH, "utf8");
  const clientSrc = fs.readFileSync(CLIENT_PATH, "utf8");

  assert.doesNotThrow(() => new vm.Script(workerSrc, { filename: "ug-worker.js" }));
  assert.doesNotThrow(() => new vm.Script(clientSrc, { filename: "ug-worker-client.js" }));

  // Minimal 3-line wiring instructions documented in ug-worker-client.js
  assert.match(clientSrc, /ug-worker-client\.js/);
  assert.match(clientSrc, /POKECATCH_UG_WORKER/);
});

test("WORKER_SCRIPTS matches index.html script loading order and resolveScriptUrls preserves relative path & query", () => {
  const html = fs.readFileSync(INDEX_PATH, "utf8");
  const scriptSrcs = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map((m) => m[1].split("?")[0]);

  const positions = workerMod.WORKER_SCRIPTS.map((name) => scriptSrcs.indexOf(name));
  for (let i = 0; i < positions.length; i++) {
    assert.ok(positions[i] >= 0, `Expected ${workerMod.WORKER_SCRIPTS[i]} in index.html`);
    if (i > 0) {
      assert.ok(
        positions[i] > positions[i - 1],
        `${workerMod.WORKER_SCRIPTS[i]} must load after ${workerMod.WORKER_SCRIPTS[i - 1]} as in index.html`
      );
    }
  }

  const absUrls = workerMod.resolveScriptUrls(workerMod.WORKER_SCRIPTS, {
    href: "https://example.com/Pokecatch-guide/ug-worker.js?v=20261225",
    search: "?v=20261225"
  });
  assert.equal(absUrls[0], "https://example.com/Pokecatch-guide/data.js?v=20261225");
  assert.equal(absUrls[absUrls.length - 1], "https://example.com/Pokecatch-guide/sim-engine.js?v=20261225");

  const relUrls = workerMod.resolveScriptUrls(workerMod.WORKER_SCRIPTS, {
    search: "?v=cache123"
  });
  assert.equal(relUrls[0], "./data.js?v=cache123");
  assert.equal(relUrls[relUrls.length - 1], "./sim-engine.js?v=cache123");
});

test("LRUCache refreshes recency on get and evicts least-recently-used key", () => {
  const lru = new workerMod.LRUCache(2);
  lru.set("a", 1);
  lru.set("b", 2);
  assert.deepEqual(lru.get("a"), { hit: true, value: 1 }); // "a" is now most recent; "b" is oldest
  lru.set("c", 3); // evicts "b"
  assert.equal(lru.has("b"), false);
  assert.equal(lru.has("a"), true);
  assert.equal(lru.has("c"), true);
  assert.equal(lru.size, 2);
  lru.clear();
  assert.equal(lru.size, 0);
});

test("ug-worker.js boots in real Web Worker vm sandbox via importScripts, executes real SIM ops, and hits 0ms LRU cache", () => {
  const importedUrls = [];
  const postedMessages = [];

  const sandbox = {
    console,
    URL,
    performance,
    location: {
      href: "https://guide.local/Pokecatch-guide/ug-worker.js?v=20261225",
      search: "?v=20261225",
      protocol: "https:"
    },
    postMessage(msg) {
      // Enforce real structuredClone compatibility across the Worker boundary!
      postedMessages.push(structuredClone(msg));
    },
    importScripts(...urls) {
      for (const u of urls) {
        importedUrls.push(u);
        const fileName = path.basename(u.split("?")[0]);
        const fullPath = path.join(REPO_ROOT, fileName);
        const code = fs.readFileSync(fullPath, "utf8");
        vm.runInContext(code, ctx, { filename: fileName });
      }
    }
  };
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);
  const workerSrc = fs.readFileSync(WORKER_PATH, "utf8");
  vm.runInContext(workerSrc, ctx, { filename: "ug-worker.js" });

  // Verify window shim worked & all 6 scripts loaded in index.html order with ?v=20261225
  assert.ok(sandbox.window && sandbox.window.POKECATCH_SIM_ENGINE, "window shim must expose POKECATCH_SIM_ENGINE");
  assert.ok(sandbox.POKECATCH_GUIDE_DATA && sandbox.POKECATCH_MODEL && sandbox.POKECATCH_KALOS_DATA);
  assert.equal(importedUrls.length, 6);
  assert.deepEqual(
    importedUrls.map((u) => path.basename(u)),
    [
      "data.js?v=20261225",
      "edison-data.js?v=20261225",
      "edison-extra-data.js?v=20261225",
      "kalos-data.js?v=20261225",
      "model-data.js?v=20261225",
      "sim-engine.js?v=20261225"
    ]
  );
  assert.equal(typeof sandbox.onmessage, "function");

  // 1. ping
  sandbox.onmessage({ data: { reqId: 1, type: "ping", args: [] } });
  const pingResp = postedMessages.pop();
  assert.equal(pingResp.reqId, 1);
  assert.equal(pingResp.ok, true);
  assert.equal(pingResp.result.ready, true);
  assert.equal(pingResp.result.scriptsLoaded, true);
  assert.equal(pingResp.elapsedMs, 0);

  // 2. optimizeSquad (real simulation on canonical theme "volcanic")
  const cleanSpecs = clientMod.sanitizeSpecs(makeSampleSpecs().slice(0, 6));
  const sqOpts = { fromFloor: 100, runs: 6, maxWildDex: 721 };
  sandbox.onmessage({ data: { reqId: 2, type: "optimizeSquad", args: ["volcanic", cleanSpecs, sqOpts] } });
  const sqResp1 = postedMessages.pop();
  assert.equal(sqResp1.reqId, 2);
  assert.equal(sqResp1.ok, true);
  assert.equal(sqResp1.cached, false);
  assert.ok(Array.isArray(sqResp1.result.squad) && sqResp1.result.squad.length === 3);
  assert.ok(sqResp1.result.sim && sqResp1.result.sim.avgFloor >= 100);

  // 3. Same input hits built-in worker LRU cache in 0ms
  sandbox.onmessage({ data: { reqId: 3, type: "optimizeSquad", args: ["volcanic", cleanSpecs, sqOpts] } });
  const sqResp2 = postedMessages.pop();
  assert.equal(sqResp2.reqId, 3);
  assert.equal(sqResp2.ok, true);
  assert.equal(sqResp2.cached, true);
  assert.equal(sqResp2.elapsedMs, 0);
  assert.deepEqual(sqResp2.result.squad.map((s) => s.id), sqResp1.result.squad.map((s) => s.id));

  // 4. simulateSquad
  sandbox.onmessage({ data: { reqId: 4, type: "simulateSquad", args: ["volcanic", sqResp1.result.squad, 4, sqOpts] } });
  const simResp = postedMessages.pop();
  assert.equal(simResp.reqId, 4);
  assert.equal(simResp.ok, true);
  assert.ok(simResp.result.avgFloor >= 100);

  // 5. optimizeBatch
  sandbox.onmessage({
    data: {
      reqId: 5,
      type: "optimizeBatch",
      args: [cleanSpecs, { squadCount: 2, allowedThemes: ["volcanic", "frozen"], fromFloor: 100, runs: 6, maxWildDex: 721 }]
    }
  });
  const batchResp = postedMessages.pop();
  assert.equal(batchResp.reqId, 5);
  assert.equal(batchResp.ok, true);
  assert.equal(batchResp.result.squads.length, 2);

  // 6. clearCache
  sandbox.onmessage({ data: { reqId: 6, type: "clearCache", args: [] } });
  const clearResp = postedMessages.pop();
  assert.equal(clearResp.ok, true);
  assert.equal(clearResp.result.cacheSize, 0);

  // 7. Unknown message type returns error cleanly
  sandbox.onmessage({ data: { reqId: 7, type: "bogusOp", args: [] } });
  const errResp = postedMessages.pop();
  assert.equal(errResp.reqId, 7);
  assert.equal(errResp.ok, false);
  assert.match(errResp.error.message, /Unsupported worker message type/);
});

test("Mock Worker protocol round-trip: sanitizes _item + Set excludeUids and rehydrates original specs", async () => {
  const receivedPayloads = [];
  const handler = workerMod.createWorkerHandler({ getSimEngine: () => SIM });

  class MockWorker {
    constructor(url) {
      this.url = url;
      this.onmessage = null;
      this.onerror = null;
      this.terminated = false;
    }
    postMessage(msg) {
      // Proves payload contains zero functions / non-cloneables
      const cloned = structuredClone(msg);
      receivedPayloads.push(cloned);
      if (cloned.type === "clearCache") {
        handler.handleMessage(cloned);
        return;
      }
      const resp = handler.handleMessage(cloned);
      setTimeout(() => {
        if (!this.terminated && typeof this.onmessage === "function") {
          this.onmessage({ data: structuredClone(resp) });
        }
      }, 2);
    }
    terminate() {
      this.terminated = true;
    }
  }

  const client = clientMod.createUndergroundWorkerClient({
    WorkerCtor: MockWorker,
    workerUrl: "ug-worker.js?v=test",
    location: { protocol: "https:" },
    getSimEngine: () => SIM
  });

  assert.equal(client.isWorkerSupported(), true);

  const specs = makeSampleSpecs();
  const excludeSet = new Set([specs[0].uid]);
  let pendingCount = 0;

  const res = await client.optimizeBatchAsync(
    specs,
    {
      squadCount: 2,
      allowedThemes: ["volcanic", "frozen"],
      excludeUids: excludeSet,
      fromFloor: 100,
      runs: 6,
      maxWildDex: 721
    },
    {
      cacheKey: "batch-test-key",
      onPending: () => {
        pendingCount++;
      }
    }
  );

  assert.equal(pendingCount, 1);
  assert.equal(res.ok, true);
  assert.equal(res.stale, false);
  assert.equal(res.via, "worker");
  assert.equal(res.cached, false);
  assert.equal(res.result.squads.length, 2);

  // Verify excluded uid was honored (converted from Set -> Array across Worker boundary)
  const sentOpts = receivedPayloads[0].args[1];
  assert.deepEqual(sentOpts.excludeUids, [specs[0].uid]);
  const allAssignedUids = res.result.squads.flatMap((sq) => sq.squad.map((s) => s.uid));
  assert.equal(allAssignedUids.includes(specs[0].uid), false);

  // Verify _item (including its original function reference) was rehydrated onto returned specs!
  const firstMon = res.result.squads[0].squad[0];
  assert.ok(firstMon._item && typeof firstMon._item.nonCloneableHelper === "function");
  assert.equal(firstMon._item.nonCloneableHelper(), firstMon.id);

  // Second call with same cacheKey hits client LRU cache in 0ms without firing onPending or posting to worker
  const payloadsBefore = receivedPayloads.length;
  const cachedRes = await client.optimizeBatchAsync(
    specs,
    {
      squadCount: 2,
      allowedThemes: ["volcanic", "frozen"],
      excludeUids: excludeSet,
      fromFloor: 100,
      runs: 6,
      maxWildDex: 721
    },
    {
      cacheKey: "batch-test-key",
      onPending: () => {
        pendingCount++;
      }
    }
  );

  assert.equal(pendingCount, 1, "onPending must NOT fire on client cache hit");
  assert.equal(receivedPayloads.length, payloadsBefore, "Worker must NOT be called on client cache hit");
  assert.equal(cachedRes.ok, true);
  assert.equal(cachedRes.cached, true);
  assert.equal(cachedRes.elapsedMs, 0);
  assert.equal(cachedRes.via, "cache");
  assert.equal(cachedRes.result.squads[0].squad[0]._item.nonCloneableHelper(), firstMon.id);

  // clearCache clears both client LRU and notifies worker
  client.clearCache();
  assert.equal(client.getStats().cacheSize, 0);
  assert.equal(receivedPayloads[receivedPayloads.length - 1].type, "clearCache");

  client.terminate();
});

test("latest-wins race protection drops out-of-order stale reqIds and keeps only the latest request", async () => {
  const deliveries = [];

  class DelayedMockWorker {
    constructor() {
      this.onmessage = null;
      this.onerror = null;
    }
    postMessage(msg) {
      if (msg.type === "clearCache") return;
      // Deliberately invert latency: earlier reqIds finish MUCH slower than later reqIds!
      const delay = msg.reqId === 1 ? 50 : msg.reqId === 2 ? 30 : 5;
      const timer = setTimeout(() => {
        if (typeof this.onmessage === "function") {
          this.onmessage({
            data: {
              reqId: msg.reqId,
              ok: true,
              result: { squads: [], marker: msg.args[1].objective, reqTag: msg.reqId },
              elapsedMs: delay,
              cached: false
            }
          });
        }
      }, delay);
      deliveries.push(timer);
    }
    terminate() {
      deliveries.forEach((t) => clearTimeout(t));
    }
  }

  const client = clientMod.createUndergroundWorkerClient({
    WorkerCtor: DelayedMockWorker,
    location: { protocol: "https:" },
    getSimEngine: () => SIM
  });

  const rendered = [];
  const p1 = client.optimizeBatchAsync([], { objective: "floor" }, {
    cacheKey: "k-floor",
    onResult: (r) => rendered.push(r.marker)
  });
  const p2 = client.optimizeBatchAsync([], { objective: "shards" }, {
    cacheKey: "k-shards",
    onResult: (r) => rendered.push(r.marker)
  });
  const p3 = client.optimizeBatchAsync([], { objective: "sph" }, {
    cacheKey: "k-sph",
    onResult: (r) => rendered.push(r.marker)
  });

  // Independent channel (optimizeSquadAsync) must NOT be cancelled by optimizeBatchAsync!
  const pSquad = client.optimizeSquadAsync("volcanic", [], { objective: "squad-ok" }, {
    cacheKey: "k-squad-only"
  });

  const [r1, r2, r3, rSquad] = await Promise.all([p1, p2, p3, pSquad]);

  // Wait past the 50ms slow reqId=1 delivery to verify its late arrival is completely ignored!
  await new Promise((r) => setTimeout(r, 70));

  assert.equal(r1.stale, true);
  assert.equal(r1.ok, false);
  assert.equal(r1.result, null);

  assert.equal(r2.stale, true);
  assert.equal(r2.ok, false);
  assert.equal(r2.result, null);

  assert.equal(r3.stale, false);
  assert.equal(r3.ok, true);
  assert.equal(r3.result.marker, "sph");

  assert.equal(rSquad.stale, false);
  assert.equal(rSquad.ok, true);

  assert.deepEqual(rendered, ["sph"], "Only the latest request on the channel may invoke onResult");
  assert.equal(client.getStats().staleDropped, 2);

  // Cache hit on k-sph must also supersede a newly dispatched slow request on the same channel!
  const pSlow = client.optimizeBatchAsync([], { objective: "slow-new" }, { cacheKey: "k-slow-new" });
  const pCacheWin = client.optimizeBatchAsync([], { objective: "sph" }, { cacheKey: "k-sph" });
  const [rSlow, rCacheWin] = await Promise.all([pSlow, pCacheWin]);
  assert.equal(rSlow.stale, true);
  assert.equal(rCacheWin.stale, false);
  assert.equal(rCacheWin.cached, true);
  assert.equal(rCacheWin.result.marker, "sph");

  client.terminate();
});

test("safe fallback: works seamlessly when Worker is absent (Node env), on file://, on SecurityError, and on async worker onerror", async () => {
  const specs = makeSampleSpecs().slice(0, 6);

  // Case A: No Worker constructor (Node test environment like tests/ui.test.js)
  const noWorkerClient = clientMod.createUndergroundWorkerClient({
    WorkerCtor: null,
    getSimEngine: () => SIM
  });
  assert.equal(noWorkerClient.isWorkerSupported(), false);
  const resNoWorker = await noWorkerClient.optimizeSquadAsync("volcanic", specs, { fromFloor: 100, runs: 6, maxWildDex: 721 });
  assert.equal(resNoWorker.ok, true);
  assert.equal(resNoWorker.stale, false);
  assert.equal(resNoWorker.via, "fallback");
  assert.equal(resNoWorker.result.squad.length, 3);
  assert.ok(typeof resNoWorker.result.squad[0]._item.nonCloneableHelper === "function");

  // Case B: file:// protocol refuses to spawn Worker and falls back silently
  let fileCtorCalled = false;
  class FileSpyWorker {
    constructor() {
      fileCtorCalled = true;
    }
  }
  const fileClient = clientMod.createUndergroundWorkerClient({
    WorkerCtor: FileSpyWorker,
    location: { protocol: "file:" },
    getSimEngine: () => SIM
  });
  assert.equal(fileClient.isWorkerSupported(), false);
  const resFile = await fileClient.simulateSquadAsync("volcanic", specs.slice(0, 3), 4, { fromFloor: 100, maxWildDex: 721 });
  assert.equal(fileCtorCalled, false, "Must not invoke Worker constructor on file://");
  assert.equal(resFile.ok, true);
  assert.equal(resFile.via, "fallback");
  assert.ok(resFile.result.avgFloor >= 100);

  // Case C: Worker constructor throws SecurityError -> degrades cleanly with zero unhandled throws
  class SecurityErrorWorker {
    constructor() {
      const err = new Error("Failed to construct 'Worker': Script cannot be accessed from origin 'null'.");
      err.name = "SecurityError";
      throw err;
    }
  }
  const secClient = clientMod.createUndergroundWorkerClient({
    WorkerCtor: SecurityErrorWorker,
    location: { protocol: "https:" },
    getSimEngine: () => SIM
  });
  assert.equal(secClient.isWorkerSupported(), true);
  const resSec = await secClient.optimizeSquadAsync("crystal", specs, { fromFloor: 100, runs: 6, maxWildDex: 721 });
  assert.equal(resSec.ok, true);
  assert.equal(resSec.via, "fallback");
  assert.equal(secClient.isWorkerSupported(), false, "After SecurityError, worker is disabled for future calls");
  assert.match(secClient.getStats().fallbackReason, /SecurityError/);

  // Case D: Async worker onerror mid-flight rescues pending request via SIM fallback
  class CrashingWorker {
    constructor() {
      this.onmessage = null;
      this.onerror = null;
    }
    postMessage() {
      setTimeout(() => {
        if (typeof this.onerror === "function") {
          this.onerror({ message: "Failed to load ug-worker.js (404)" });
        }
      }, 2);
    }
    terminate() {}
  }
  const crashClient = clientMod.createUndergroundWorkerClient({
    WorkerCtor: CrashingWorker,
    location: { protocol: "https:" },
    getSimEngine: () => SIM
  });
  const resCrash = await crashClient.optimizeSquadAsync("frozen", specs, { fromFloor: 100, runs: 6, maxWildDex: 721 });
  assert.equal(resCrash.ok, true);
  assert.equal(resCrash.via, "fallback");
  assert.equal(resCrash.result.squad.length, 3);
  assert.equal(crashClient.isWorkerSupported(), false);

  // Case E: Fallback mode also honors latest-wins and skips redundant SIM invocations for superseded requests
  let simInvocations = 0;
  const countingSim = {
    optimizeUndergroundBatch(s, o) {
      simInvocations++;
      return { squads: [], tag: o.objective };
    }
  };
  const fbRaceClient = clientMod.createUndergroundWorkerClient({
    WorkerCtor: null,
    getSimEngine: () => countingSim
  });
  const fp1 = fbRaceClient.optimizeBatchAsync([], { objective: "a" });
  const fp2 = fbRaceClient.optimizeBatchAsync([], { objective: "b" });
  const fp3 = fbRaceClient.optimizeBatchAsync([], { objective: "c" });
  const [fr1, fr2, fr3] = await Promise.all([fp1, fp2, fp3]);
  assert.equal(fr1.stale, true);
  assert.equal(fr2.stale, true);
  assert.equal(fr3.stale, false);
  assert.equal(fr3.result.tag, "c");
  assert.equal(simInvocations, 1, "Superseded fallback microtasks must skip running SIM");
});
