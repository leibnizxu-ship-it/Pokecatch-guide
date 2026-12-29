/*
 * Poke'Catch Underground Web Worker (ug-worker.js)
 *
 * Offloads heavy underground squad/batch Monte Carlo optimization from the main UI thread.
 * Loads data & engine scripts in the exact same order as index.html:
 *   data.js -> edison-data.js -> edison-extra-data.js -> kalos-data.js -> model-data.js -> sim-engine.js
 *
 * Message protocol:
 *   Request:  { reqId, type: "optimizeBatch" | "optimizeSquad" | "simulateSquad" | "ping" | "clearCache", args, cacheKey?, noCache? }
 *   Response: { reqId, ok: true, result, elapsedMs, cached }
 *          or { reqId, ok: false, error: { name, message, stack }, elapsedMs, bootError? }
 */
(function (root) {
  "use strict";

  // Script dependency order matching index.html (L1030-1038)
  const WORKER_SCRIPTS = [
    "data.js",
    "edison-data.js",
    "edison-extra-data.js",
    "kalos-data.js",
    "model-data.js",
    "sim-engine.js"
  ];

  const DEFAULT_CACHE_MAX = 64;

  function nowMs() {
    if (typeof performance !== "undefined" && typeof performance.now === "function") {
      return performance.now();
    }
    return Date.now();
  }

  function serializeError(err) {
    if (!err) return { name: "Error", message: "Unknown worker error" };
    if (typeof err === "string") return { name: "Error", message: err };
    return {
      name: err.name || "Error",
      message: err.message || String(err),
      stack: typeof err.stack === "string" ? err.stack : undefined
    };
  }

  /**
   * Resolves relative script paths while preserving the worker script's directory
   * and cache-busting query string (e.g. ug-worker.js?v=20261225 -> sim-engine.js?v=20261225).
   */
  function resolveScriptUrls(scripts, locationObj) {
    const list = Array.isArray(scripts) ? scripts : WORKER_SCRIPTS;
    const rawSearch = locationObj && typeof locationObj.search === "string" ? locationObj.search : "";
    const query = rawSearch && !rawSearch.startsWith("?") ? `?${rawSearch}` : rawSearch;
    const href = locationObj && typeof locationObj.href === "string" ? locationObj.href : "";

    return list.map((file) => {
      const target = query && !file.includes("?") ? `${file}${query}` : file;
      if (href && typeof URL === "function") {
        try {
          return new URL(target, href).href;
        } catch (_) {
          // Fall through to relative path
        }
      }
      return target.startsWith("./") || target.startsWith("/") ? target : `./${target}`;
    });
  }

  /**
   * Deterministic serializer for LRU cache keys.
   * Handles sorted object keys, Sets, Maps, TypedArrays, and circular references safely.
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
        if (k === "_item") continue;
        const v = value[k];
        if (v === undefined || typeof v === "function" || typeof v === "symbol") continue;
        pairs.push(`${JSON.stringify(k)}:${stableStringify(v, visited)}`);
      }
      return `{${pairs.join(",")}}`;
    } finally {
      visited.delete(value);
    }
  }

  /**
   * Compact O(1) LRU Cache backed by JS Map insertion order.
   */
  class LRUCache {
    constructor(maxEntries) {
      this.maxEntries = Math.max(1, Math.floor(Number(maxEntries) || DEFAULT_CACHE_MAX));
      this._map = new Map();
    }

    get(key) {
      if (!this._map.has(key)) return { hit: false, value: undefined };
      const value = this._map.get(key);
      // Refresh recency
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

  function normalizeArgs(type, args) {
    if (Array.isArray(args)) return args;
    if (!args || typeof args !== "object") return [];
    if (type === "optimizeBatch") {
      return [args.specs || args.candidateSpecs || [], args.opts || args.options || {}];
    }
    if (type === "optimizeSquad") {
      return [
        args.themeKey !== undefined ? args.themeKey : args.theme,
        args.specs || args.candidateSpecs || [],
        args.opts || args.options || {}
      ];
    }
    if (type === "simulateSquad") {
      return [
        args.themeKey !== undefined ? args.themeKey : args.theme,
        args.squadSpecs || args.squad || [],
        args.runs,
        args.opts || args.options || {}
      ];
    }
    return [];
  }

  function createWorkerHandler(options) {
    const opts = options || {};
    const getSimEngine = typeof opts.getSimEngine === "function"
      ? opts.getSimEngine
      : () => (root && root.POKECATCH_SIM_ENGINE) || null;
    const getBootError = typeof opts.getBootError === "function" ? opts.getBootError : () => null;
    const isScriptsLoaded = typeof opts.isScriptsLoaded === "function" ? opts.isScriptsLoaded : () => true;
    const cache = new LRUCache(opts.cacheMax || DEFAULT_CACHE_MAX);

    function handleMessage(msg) {
      const reqId = msg && msg.reqId !== undefined ? msg.reqId : null;
      const type = msg && typeof msg.type === "string" ? msg.type : "";
      const noCache = Boolean(msg && msg.noCache);

      if (type === "ping") {
        const bootErr = getBootError();
        const sim = getSimEngine();
        const ready = !bootErr && Boolean(sim && typeof sim.optimizeUndergroundBatch === "function");
        const resp = {
          reqId,
          ok: ready,
          result: {
            ready,
            scriptsLoaded: Boolean(isScriptsLoaded()),
            scripts: WORKER_SCRIPTS.slice(),
            cacheSize: cache.size
          },
          elapsedMs: 0,
          cached: false
        };
        if (bootErr) {
          resp.bootError = true;
          resp.error = serializeError(bootErr);
        } else if (!ready) {
          resp.bootError = true;
          resp.error = { name: "Error", message: "POKECATCH_SIM_ENGINE not initialized in worker" };
        }
        return resp;
      }

      if (type === "clearCache") {
        cache.clear();
        return {
          reqId,
          ok: true,
          result: { cleared: true, cacheSize: 0 },
          elapsedMs: 0,
          cached: false
        };
      }

      if (type !== "optimizeBatch" && type !== "optimizeSquad" && type !== "simulateSquad") {
        return {
          reqId,
          ok: false,
          error: { name: "Error", message: `Unsupported worker message type: ${String(type)}` },
          elapsedMs: 0,
          cached: false
        };
      }

      const bootErr = getBootError();
      if (bootErr) {
        return {
          reqId,
          ok: false,
          bootError: true,
          error: serializeError(bootErr),
          elapsedMs: 0,
          cached: false
        };
      }

      const sim = getSimEngine();
      if (!sim) {
        return {
          reqId,
          ok: false,
          bootError: true,
          error: { name: "Error", message: "POKECATCH_SIM_ENGINE is not available in worker" },
          elapsedMs: 0,
          cached: false
        };
      }

      const normArgs = normalizeArgs(type, msg ? msg.args : []);
      const keyBody = msg && msg.cacheKey !== undefined && msg.cacheKey !== null && msg.cacheKey !== ""
        ? String(msg.cacheKey)
        : stableStringify(normArgs);
      const fullKey = `${type}::${keyBody}`;

      if (!noCache) {
        const hit = cache.get(fullKey);
        if (hit.hit) {
          return {
            reqId,
            ok: true,
            result: hit.value,
            elapsedMs: 0,
            cached: true
          };
        }
      }

      const t0 = nowMs();
      try {
        let result;
        if (type === "optimizeBatch") {
          if (typeof sim.optimizeUndergroundBatch !== "function") {
            throw new Error("SIM.optimizeUndergroundBatch is not available");
          }
          result = sim.optimizeUndergroundBatch(normArgs[0], normArgs[1]);
        } else if (type === "optimizeSquad") {
          if (typeof sim.optimizeUndergroundSquad !== "function") {
            throw new Error("SIM.optimizeUndergroundSquad is not available");
          }
          result = sim.optimizeUndergroundSquad(normArgs[0], normArgs[1], normArgs[2]);
        } else if (type === "simulateSquad") {
          if (typeof sim.simulateUndergroundSquad !== "function") {
            throw new Error("SIM.simulateUndergroundSquad is not available");
          }
          result = sim.simulateUndergroundSquad(normArgs[0], normArgs[1], normArgs[2], normArgs[3]);
        }

        const elapsedMs = Math.max(0, Math.round((nowMs() - t0) * 100) / 100);
        if (!noCache) {
          cache.set(fullKey, result);
        }
        return {
          reqId,
          ok: true,
          result,
          elapsedMs,
          cached: false
        };
      } catch (err) {
        const elapsedMs = Math.max(0, Math.round((nowMs() - t0) * 100) / 100);
        return {
          reqId,
          ok: false,
          error: serializeError(err),
          elapsedMs,
          cached: false
        };
      }
    }

    return {
      handleMessage,
      cache,
      clearCache: () => cache.clear()
    };
  }

  // Browser Web Worker bootstrap
  const isWorkerGlobal =
    typeof self !== "undefined" &&
    typeof self.postMessage === "function" &&
    typeof importScripts === "function" &&
    typeof document === "undefined";

  if (isWorkerGlobal) {
    // data.js / kalos-data.js / edison-data.js / edison-extra-data.js attach globals onto `window`.
    if (typeof self.window === "undefined") {
      self.window = self;
    }
    if (typeof globalThis !== "undefined" && typeof globalThis.window === "undefined") {
      globalThis.window = self;
    }

    let scriptsLoaded = false;
    let bootError = null;
    try {
      const urls = resolveScriptUrls(WORKER_SCRIPTS, self.location);
      importScripts.apply(self, urls);
      scriptsLoaded = true;
    } catch (err) {
      bootError = err;
    }

    const handler = createWorkerHandler({
      getSimEngine: () => self.POKECATCH_SIM_ENGINE || (self.window && self.window.POKECATCH_SIM_ENGINE) || null,
      getBootError: () => bootError,
      isScriptsLoaded: () => scriptsLoaded,
      cacheMax: DEFAULT_CACHE_MAX
    });

    self.onmessage = function (ev) {
      const payload = ev && ev.data !== undefined ? ev.data : ev;
      const response = handler.handleMessage(payload);
      self.postMessage(response);
    };
  }

  // CommonJS export for Node.js unit testing
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      WORKER_SCRIPTS,
      DEFAULT_CACHE_MAX,
      resolveScriptUrls,
      stableStringify,
      LRUCache,
      normalizeArgs,
      createWorkerHandler
    };
  }
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this);
