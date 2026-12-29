/*
 * Poke'Catch Underground Web Worker Client (ug-worker-client.js)
 * Exposes `window.POKECATCH_UG_WORKER` (browser) and `module.exports` (CommonJS).
 *
 * Features:
 *   - Async Web Worker offload for optimizeUndergroundBatch / optimizeUndergroundSquad / simulateUndergroundSquad
 *   - Latest-wins race protection per channel (rapidly switching theme/objective/slots drops stale reqId results)
 *   - Client-side LRU cache with automatic spec `_item` rehydration (0 ms instant return on hit)
 *   - Seamless safe fallback to `window.POKECATCH_SIM_ENGINE` when Worker is unavailable (Node/JSDOM),
 *     blocked on `file://` (SecurityError), or encounters a runtime/load error
 *
 * === 最小接线方式（3 行）===
 * 1. index.html（紧接 sim-engine.js 之后加载）：
 *    <script src="ug-worker-client.js?v=20261225"></script>
 * 2. app.js（异步调用地下洞窟优化，内置 latest-wins 防抖与安全降级）：
 *    window.POKECATCH_UG_WORKER.optimizeBatchAsync(specs, opts, { cacheKey, onPending })
 *      .then((res) => { if (!res || res.stale || !res.ok) return; renderBatch(res.result); });
 * 3. app.js（导入/刷新存档时清理缓存，可选）：
 *    window.POKECATCH_UG_WORKER?.clearCache();
 */
(function (root) {
  "use strict";

  const DEFAULT_CACHE_MAX = 64;
  const DEFAULT_TIMEOUT_MS = 30000;

  function nowMs() {
    if (typeof performance !== "undefined" && typeof performance.now === "function") {
      return performance.now();
    }
    return Date.now();
  }

  function serializeError(err) {
    if (!err) return { name: "Error", message: "Unknown error" };
    if (typeof err === "string") return { name: "Error", message: err };
    return {
      name: err.name || "Error",
      message: err.message || String(err),
      stack: typeof err.stack === "string" ? err.stack : undefined
    };
  }

  function detectDefaultWorkerUrl() {
    try {
      if (typeof document !== "undefined" && document.currentScript && document.currentScript.src) {
        const src = String(document.currentScript.src);
        const url = new URL(src);
        const query = url.search || "";
        const workerHref = new URL(`ug-worker.js${query}`, url.href).href;
        return workerHref;
      }
    } catch (_) {
      // Fallback to relative path
    }
    return "ug-worker.js";
  }

  /**
   * Deterministic serializer for cache keys (handles Set, Map, sorted object keys, circular refs).
   */
  function stableStringify(value, seen) {
    if (value === null) return "null";
    const t = typeof value;
    if (t === "undefined") return "undefined";
    if (t === "number") return Number.isFinite(value) ? String(value) : `"${String(value)}"`;
    if (t === "boolean" || t === "string") return JSON.stringify(value);
    if (t === "bigint") return `${value.toString()}n`;
    if (t === "function" || t === "symbol") return "undefined";

    const visited = seen || new Set();
    if (visited.has(value)) return '"[Circular]"';
    visited.add(value);

    try {
      if (Array.isArray(value)) {
        const parts = new Array(value.length);
        for (let i = 0; i < value.length; i++) {
          parts[i] = stableStringify(value[i], visited);
        }
        return `[${parts.join(",")}]`;
      }
      if (value instanceof Set) {
        const items = [];
        value.forEach((item) => items.push(stableStringify(item, visited)));
        items.sort();
        return `Set[${items.join(",")}]`;
      }
      if (value instanceof Map) {
        const entries = [];
        value.forEach((v, k) => {
          entries.push(`${stableStringify(k, visited)}:${stableStringify(v, visited)}`);
        });
        entries.sort();
        return `Map{${entries.join(",")}}`;
      }
      if (typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView(value)) {
        return `Typed[${Array.prototype.join.call(value, ",")}]`;
      }
      if (value instanceof Date) {
        return `Date(${value.getTime()})`;
      }
      const keys = Object.keys(value).sort();
      const pairs = [];
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === "_item" || k === "_ugSpecIdx") continue;
        const v = value[k];
        if (v === undefined || typeof v === "function" || typeof v === "symbol") continue;
        pairs.push(`${JSON.stringify(k)}:${stableStringify(v, visited)}`);
      }
      return `{${pairs.join(",")}}`;
    } finally {
      visited.delete(value);
    }
  }

  class LRUCache {
    constructor(maxEntries) {
      this.maxEntries = Math.max(1, Math.floor(Number(maxEntries) || DEFAULT_CACHE_MAX));
      this._map = new Map();
    }

    get(key) {
      if (!this._map.has(key)) return { hit: false, value: undefined };
      const value = this._map.get(key);
      this._map.delete(key);
      this._map.set(key, value);
      return { hit: true, value };
    }

    set(key, value) {
      if (this._map.has(key)) {
        this._map.delete(key);
      }
      this._map.set(key, value);
      while (this._map.size > this.maxEntries) {
        const oldestKey = this._map.keys().next().value;
        this._map.delete(oldestKey);
      }
    }

    has(key) {
      return this._map.has(key);
    }

    clear() {
      this._map.clear();
    }

    get size() {
      return this._map.size;
    }
  }

  /**
   * Strips non-cloneable / bulky UI fields (like `_item` or functions) from spec objects
   * and stamps `_ugSpecIdx` so original spec references can be cleanly rehydrated after worker round-trip.
   */
  function sanitizeSpecs(specs) {
    if (!Array.isArray(specs)) return [];
    const clean = new Array(specs.length);
    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      if (!sp || typeof sp !== "object") {
        clean[i] = sp;
        continue;
      }
      const copy = { _ugSpecIdx: i };
      const keys = Object.keys(sp);
      for (let j = 0; j < keys.length; j++) {
        const k = keys[j];
        if (k === "_item") continue;
        const v = sp[k];
        if (typeof v === "function" || typeof v === "symbol") continue;
        copy[k] = v instanceof Set ? Array.from(v).sort() : v;
      }
      clean[i] = copy;
    }
    return clean;
  }

  /**
   * Converts Set fields (notably `opts.excludeUids`) to sorted arrays and strips functions
   * for structured-clone compatibility and deterministic cache keys.
   */
  function sanitizeOpts(opts) {
    if (!opts || typeof opts !== "object") return {};
    const copy = {};
    const keys = Object.keys(opts);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = opts[k];
      if (typeof v === "function" || typeof v === "symbol") continue;
      if (v instanceof Set) {
        copy[k] = Array.from(v).map(String).sort();
      } else {
        copy[k] = v;
      }
    }
    return copy;
  }

  function rehydrateSpec(sp, originalSpecs) {
    if (!sp || typeof sp !== "object" || !Array.isArray(originalSpecs)) return sp;
    if (
      Number.isInteger(sp._ugSpecIdx) &&
      sp._ugSpecIdx >= 0 &&
      sp._ugSpecIdx < originalSpecs.length
    ) {
      const candidate = originalSpecs[sp._ugSpecIdx];
      if (candidate && candidate.id === sp.id) {
        return candidate;
      }
    }
    if (sp._instanceKey) {
      const byInst = originalSpecs.find((o) => o && o._instanceKey === sp._instanceKey);
      if (byInst) return byInst;
    }
    if (sp.uid) {
      const byUid = originalSpecs.find((o) => o && o.uid === sp.uid);
      if (byUid) return byUid;
    }
    return sp;
  }

  function rehydrateResult(type, rawResult, originalSpecs) {
    if (!rawResult || typeof rawResult !== "object" || !Array.isArray(originalSpecs)) {
      return rawResult;
    }
    if (type === "optimizeSquad") {
      return {
        ...rawResult,
        squad: Array.isArray(rawResult.squad)
          ? rawResult.squad.map((s) => rehydrateSpec(s, originalSpecs))
          : rawResult.squad,
        ranked: Array.isArray(rawResult.ranked)
          ? rawResult.ranked.map((r) => (r && r.spec ? { ...r, spec: rehydrateSpec(r.spec, originalSpecs) } : r))
          : rawResult.ranked
      };
    }
    if (type === "optimizeBatch") {
      return {
        ...rawResult,
        squads: Array.isArray(rawResult.squads)
          ? rawResult.squads.map((sq) =>
              sq
                ? {
                    ...sq,
                    squad: Array.isArray(sq.squad)
                      ? sq.squad.map((s) => rehydrateSpec(s, originalSpecs))
                      : sq.squad
                  }
                : sq
            )
          : rawResult.squads,
        bench: Array.isArray(rawResult.bench)
          ? rawResult.bench.map((b) => (b && b.spec ? { ...b, spec: rehydrateSpec(b.spec, originalSpecs) } : b))
          : rawResult.bench,
        nextWavePreview: rawResult.nextWavePreview
          ? rehydrateResult("optimizeBatch", rawResult.nextWavePreview, originalSpecs)
          : rawResult.nextWavePreview
      };
    }
    return rawResult;
  }

  function createUndergroundWorkerClient(config) {
    const cfg = config || {};
    const workerUrl = typeof cfg.workerUrl === "string" && cfg.workerUrl ? cfg.workerUrl : detectDefaultWorkerUrl();
    const getWorkerCtor = () => {
      if (cfg.WorkerCtor !== undefined) return cfg.WorkerCtor;
      return root && typeof root.Worker === "function" ? root.Worker : null;
    };
    const getLocation = () => {
      if (cfg.location !== undefined) return cfg.location;
      return root && root.location ? root.location : null;
    };
    const getSimEngine = typeof cfg.getSimEngine === "function"
      ? cfg.getSimEngine
      : () => (root && root.POKECATCH_SIM_ENGINE) || null;
    const defaultTimeoutMs = cfg.timeoutMs !== undefined ? Math.max(0, Number(cfg.timeoutMs) || 0) : DEFAULT_TIMEOUT_MS;
    const allowFileProtocol = Boolean(cfg.allowFileProtocol);

    const cache = new LRUCache(cfg.cacheMax || DEFAULT_CACHE_MAX);
    const pendingByReqId = new Map();
    const latestByChannel = new Map();

    let worker = null;
    let workerDisabled = false;
    let fallbackReason = null;
    let nextReqId = 0;

    const stats = {
      workerCalls: 0,
      fallbackCalls: 0,
      cacheHits: 0,
      cacheMisses: 0,
      staleDropped: 0,
      workerErrors: 0
    };

    function isWorkerSupported() {
      if (workerDisabled) return false;
      const WorkerCtor = getWorkerCtor();
      if (typeof WorkerCtor !== "function") return false;
      const loc = getLocation();
      if (!allowFileProtocol && loc && loc.protocol === "file:") return false;
      return true;
    }

    function isStale(channel, reqId) {
      if (channel === null || channel === undefined) return false;
      return latestByChannel.get(channel) !== reqId;
    }

    function safeCall(fn, ...args) {
      if (typeof fn !== "function") return;
      try {
        fn(...args);
      } catch (_) {
        // Isolate user callback errors from worker scheduling state
      }
    }

    function resolveStale(entry) {
      if (!entry || entry.settled) return;
      entry.settled = true;
      if (entry.timer) clearTimeout(entry.timer);
      pendingByReqId.delete(entry.reqId);
      stats.staleDropped++;
      entry.resolve({
        ok: false,
        stale: true,
        result: null,
        elapsedMs: 0,
        cached: false,
        reqId: entry.reqId,
        via: "stale"
      });
    }

    function supersedeChannel(channel, newReqId) {
      if (channel === null || channel === undefined) return;
      latestByChannel.set(channel, newReqId);
      const toDrop = [];
      pendingByReqId.forEach((entry) => {
        if (entry.channel === channel && entry.reqId !== newReqId) {
          toDrop.push(entry);
        }
      });
      for (let i = 0; i < toDrop.length; i++) {
        resolveStale(toDrop[i]);
      }
    }

    function disableWorker(reason) {
      workerDisabled = true;
      fallbackReason = reason || "Worker unavailable";
      if (worker) {
        try {
          if (typeof worker.terminate === "function") worker.terminate();
        } catch (_) {
          // Ignore terminate error
        }
        worker = null;
      }
    }

    function runFallbackEntry(entry) {
      if (!entry || entry.settled) return;
      stats.fallbackCalls++;

      Promise.resolve().then(() => {
        if (entry.settled) return;
        if (isStale(entry.channel, entry.reqId)) {
          resolveStale(entry);
          return;
        }

        if (entry.timer) clearTimeout(entry.timer);
        pendingByReqId.delete(entry.reqId);

        const sim = getSimEngine();
        if (entry.type === "ping") {
          entry.settled = true;
          const ready = Boolean(sim && typeof sim.optimizeUndergroundBatch === "function");
          entry.resolve({
            ok: ready,
            stale: false,
            result: { ready, mode: "fallback", fallbackReason },
            elapsedMs: 0,
            cached: false,
            reqId: entry.reqId,
            via: "fallback"
          });
          return;
        }

        const t0 = nowMs();
        try {
          if (!sim) {
            throw new Error("POKECATCH_SIM_ENGINE is not available for fallback execution");
          }
          let rawResult;
          if (entry.type === "optimizeBatch") {
            rawResult = sim.optimizeUndergroundBatch(entry.cleanArgs[0], entry.cleanArgs[1]);
          } else if (entry.type === "optimizeSquad") {
            rawResult = sim.optimizeUndergroundSquad(entry.cleanArgs[0], entry.cleanArgs[1], entry.cleanArgs[2]);
          } else if (entry.type === "simulateSquad") {
            rawResult = sim.simulateUndergroundSquad(
              entry.cleanArgs[0],
              entry.cleanArgs[1],
              entry.cleanArgs[2],
              entry.cleanArgs[3]
            );
          } else {
            throw new Error(`Unsupported operation type: ${entry.type}`);
          }

          const elapsedMs = Math.max(0, Math.round((nowMs() - t0) * 100) / 100);
          if (isStale(entry.channel, entry.reqId)) {
            resolveStale(entry);
            return;
          }

          if (!entry.noCache && entry.fullCacheKey) {
            cache.set(entry.fullCacheKey, rawResult);
          }

          const result = rehydrateResult(entry.type, rawResult, entry.originalSpecs);
          entry.settled = true;
          const payload = {
            ok: true,
            stale: false,
            result,
            elapsedMs,
            cached: false,
            reqId: entry.reqId,
            via: "fallback"
          };
          safeCall(entry.onResult, result, payload);
          entry.resolve(payload);
        } catch (err) {
          const elapsedMs = Math.max(0, Math.round((nowMs() - t0) * 100) / 100);
          entry.settled = true;
          const payload = {
            ok: false,
            stale: false,
            result: null,
            error: serializeError(err),
            elapsedMs,
            cached: false,
            reqId: entry.reqId,
            via: "fallback"
          };
          safeCall(entry.onError, payload.error, payload);
          entry.resolve(payload);
        }
      });
    }

    function handleWorkerError(errEv) {
      stats.workerErrors++;
      const reason =
        (errEv && (errEv.message || (errEv.error && errEv.error.message))) ||
        "Worker runtime/load error";
      disableWorker(reason);

      // Transparently rescue all in-flight non-stale requests via SIM fallback
      const inFlight = Array.from(pendingByReqId.values());
      for (let i = 0; i < inFlight.length; i++) {
        const entry = inFlight[i];
        if (entry.settled) continue;
        if (entry.timer) {
          clearTimeout(entry.timer);
          entry.timer = null;
        }
        if (isStale(entry.channel, entry.reqId)) {
          resolveStale(entry);
        } else {
          runFallbackEntry(entry);
        }
      }
    }

    function handleWorkerMessage(ev) {
      const msg = ev && ev.data !== undefined ? ev.data : ev;
      if (!msg || typeof msg !== "object") return;
      const entry = pendingByReqId.get(msg.reqId);
      if (!entry) {
        // Late response for an already-superseded or timed-out reqId: discard silently
        return;
      }

      if (entry.settled) {
        pendingByReqId.delete(msg.reqId);
        return;
      }

      if (isStale(entry.channel, entry.reqId)) {
        resolveStale(entry);
        return;
      }

      // If the worker failed to boot scripts, disable it and seamlessly fall back to SIM
      if (!msg.ok && msg.bootError) {
        if (entry.timer) {
          clearTimeout(entry.timer);
          entry.timer = null;
        }
        stats.workerErrors++;
        disableWorker((msg.error && msg.error.message) || "Worker boot error");
        runFallbackEntry(entry);
        return;
      }

      if (entry.timer) clearTimeout(entry.timer);
      pendingByReqId.delete(msg.reqId);
      entry.settled = true;

      if (msg.ok) {
        if (!entry.noCache && entry.fullCacheKey && entry.type !== "ping") {
          cache.set(entry.fullCacheKey, msg.result);
        }
        const result = rehydrateResult(entry.type, msg.result, entry.originalSpecs);
        const payload = {
          ok: true,
          stale: false,
          result,
          elapsedMs: typeof msg.elapsedMs === "number" ? msg.elapsedMs : 0,
          cached: Boolean(msg.cached),
          reqId: entry.reqId,
          via: "worker"
        };
        safeCall(entry.onResult, result, payload);
        entry.resolve(payload);
      } else {
        const payload = {
          ok: false,
          stale: false,
          result: null,
          error: serializeError(msg.error),
          elapsedMs: typeof msg.elapsedMs === "number" ? msg.elapsedMs : 0,
          cached: false,
          reqId: entry.reqId,
          via: "worker"
        };
        safeCall(entry.onError, payload.error, payload);
        entry.resolve(payload);
      }
    }

    function ensureWorker() {
      if (worker) return worker;
      if (!isWorkerSupported()) {
        if (!fallbackReason) {
          const loc = getLocation();
          if (loc && loc.protocol === "file:" && !allowFileProtocol) {
            fallbackReason = "file:// protocol disables Web Worker";
          } else {
            fallbackReason = "Worker constructor not available";
          }
        }
        return null;
      }
      const WorkerCtor = getWorkerCtor();
      try {
        const w = new WorkerCtor(workerUrl);
        w.onmessage = handleWorkerMessage;
        w.onerror = handleWorkerError;
        worker = w;
        return worker;
      } catch (err) {
        stats.workerErrors++;
        disableWorker(`${(err && err.name) || "Error"}: ${(err && err.message) || String(err)}`);
        return null;
      }
    }

    function dispatch(type, cleanArgs, originalSpecs, callOpts) {
      const cOpts = callOpts && typeof callOpts === "object" ? callOpts : {};
      const useLatestWins = cOpts.latestWins !== false;
      const channel = useLatestWins
        ? (cOpts.channel !== undefined ? cOpts.channel : type)
        : null;
      const noCache = Boolean(cOpts.noCache);
      const reqId = ++nextReqId;

      if (channel !== null) {
        supersedeChannel(channel, reqId);
      }

      let fullCacheKey = null;
      if (type !== "ping") {
        const keyBody = cOpts.cacheKey !== undefined && cOpts.cacheKey !== null && cOpts.cacheKey !== ""
          ? String(cOpts.cacheKey)
          : stableStringify(cleanArgs);
        fullCacheKey = `${type}::${keyBody}`;

        if (!noCache) {
          const hit = cache.get(fullCacheKey);
          if (hit.hit) {
            stats.cacheHits++;
            const result = rehydrateResult(type, hit.value, originalSpecs);
            const payload = {
              ok: true,
              stale: false,
              result,
              elapsedMs: 0,
              cached: true,
              reqId,
              via: "cache"
            };
            safeCall(cOpts.onResult, result, payload);
            return Promise.resolve(payload);
          }
          stats.cacheMisses++;
        }
      }

      return new Promise((resolve) => {
        const entry = {
          reqId,
          type,
          channel,
          cleanArgs,
          originalSpecs,
          fullCacheKey,
          noCache,
          onResult: cOpts.onResult,
          onError: cOpts.onError,
          resolve,
          settled: false,
          timer: null
        };

        pendingByReqId.set(reqId, entry);

        const activeWorker = ensureWorker();
        if (activeWorker) {
          stats.workerCalls++;
          safeCall(cOpts.onPending, { reqId, channel, type, via: "worker" });

          const timeoutMs = cOpts.timeoutMs !== undefined ? Math.max(0, Number(cOpts.timeoutMs) || 0) : defaultTimeoutMs;
          if (timeoutMs > 0) {
            entry.timer = setTimeout(() => {
              if (entry.settled) return;
              stats.workerErrors++;
              disableWorker(`Worker request timed out after ${timeoutMs}ms`);
              runFallbackEntry(entry);
            }, timeoutMs);
            if (entry.timer && typeof entry.timer.unref === "function") {
              entry.timer.unref();
            }
          }

          try {
            activeWorker.postMessage({
              reqId,
              type,
              args: cleanArgs,
              cacheKey: cOpts.cacheKey !== undefined && cOpts.cacheKey !== null ? String(cOpts.cacheKey) : undefined,
              noCache
            });
          } catch (postErr) {
            if (entry.timer) clearTimeout(entry.timer);
            stats.workerErrors++;
            disableWorker(`${(postErr && postErr.name) || "Error"}: ${(postErr && postErr.message) || String(postErr)}`);
            runFallbackEntry(entry);
          }
        } else {
          safeCall(cOpts.onPending, { reqId, channel, type, via: "fallback" });
          runFallbackEntry(entry);
        }
      });
    }

    function optimizeBatchAsync(specs, opts, callOpts) {
      const cleanSpecs = sanitizeSpecs(specs);
      const cleanOpts = sanitizeOpts(opts);
      return dispatch("optimizeBatch", [cleanSpecs, cleanOpts], Array.isArray(specs) ? specs : null, callOpts);
    }

    function optimizeSquadAsync(themeKey, specs, opts, callOpts) {
      const cleanSpecs = sanitizeSpecs(specs);
      const cleanOpts = sanitizeOpts(opts);
      return dispatch("optimizeSquad", [themeKey, cleanSpecs, cleanOpts], Array.isArray(specs) ? specs : null, callOpts);
    }

    function simulateSquadAsync(themeKey, squadSpecs, runs, opts, callOpts) {
      const cleanSpecs = sanitizeSpecs(squadSpecs);
      const cleanOpts = sanitizeOpts(opts);
      return dispatch(
        "simulateSquad",
        [themeKey, cleanSpecs, runs, cleanOpts],
        Array.isArray(squadSpecs) ? squadSpecs : null,
        callOpts
      );
    }

    function ping(timeoutMs) {
      return dispatch("ping", [], null, {
        channel: null,
        latestWins: false,
        noCache: true,
        timeoutMs: timeoutMs !== undefined ? timeoutMs : 5000
      });
    }

    function clearCache() {
      cache.clear();
      if (worker && !workerDisabled) {
        try {
          worker.postMessage({ reqId: null, type: "clearCache", args: [] });
        } catch (_) {
          // Ignore worker post errors on cache clear
        }
      }
    }

    function terminate() {
      const inFlight = Array.from(pendingByReqId.values());
      for (let i = 0; i < inFlight.length; i++) {
        resolveStale(inFlight[i]);
      }
      pendingByReqId.clear();
      latestByChannel.clear();
      if (worker) {
        try {
          if (typeof worker.terminate === "function") worker.terminate();
        } catch (_) {
          // Ignore
        }
        worker = null;
      }
    }

    function getStats() {
      return {
        ...stats,
        mode: isWorkerSupported() ? "worker" : "fallback",
        workerActive: Boolean(worker),
        workerDisabled,
        fallbackReason,
        cacheSize: cache.size,
        pendingCount: pendingByReqId.size,
        workerUrl
      };
    }

    return {
      optimizeBatchAsync,
      optimizeSquadAsync,
      simulateSquadAsync,
      ping,
      isWorkerSupported,
      clearCache,
      terminate,
      getStats
    };
  }

  const defaultClient = createUndergroundWorkerClient();
  const api = {
    ...defaultClient,
    createUndergroundWorkerClient,
    LRUCache,
    stableStringify,
    sanitizeSpecs,
    sanitizeOpts,
    rehydrateResult
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.POKECATCH_UG_WORKER = api;
  }
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this);
