/* MAIN world bridge ONLY for opt-in experimental features:
 *  1) 'pcg-exp-unmega': safe unmega save update + local backup + installSaveWriteBlocker before reload
 *  2) 'pcg-exp-unmega-batch': atomic batch unmega save update + single backup + installSaveWriteBlocker + single reload
 *  3) 'pcg-exp-anim-speed': lazy prefers-reduced-motion matchMedia override when toggled ON
 *
 * STRICT INVARIANT: 100% NO-OP at startup when features are OFF.
 * Does NOT patch window.matchMedia, Storage.prototype, or JSON.stringify unless
 * explicitly triggered by user opt-in CustomEvents from companion/qol/qol-experimental.js
 * or companion/qol/qol-underground-dispatch.js.
 */
(() => {
  "use strict";

  if (window.__PCG_EXP_BRIDGE_INSTALLED__) return;
  window.__PCG_EXP_BRIDGE_INSTALLED__ = true;

  const SAVE_KEY = "gachamon-save-v1";
  const BACKUP_STORAGE_KEY = "pkc_unmega_backup_v1";
  const MAX_BACKUPS = 3;
  const REDUCED_MOTION_RE = /prefers-reduced-motion\s*:\s*reduce/i;

  const REGULAR_MEGA_GEMS = [
    ["venusaurite",70031,3],["charizardite-x",70061,6],["charizardite-y",70062,6],["blastoisinite",70091,9],
    ["beedrillite",70151,15],["pidgeotite",70181,18],["alakazite",70651,65],["slowbronite",70801,80],
    ["gengarite",70941,94],["kangaskhanite",71151,115],["pinsirite",71271,127],["gyaradosite",71301,130],
    ["aerodactylite",71421,142],["ampharosite",71811,181],["steelixite",72081,208],["scizorite",72121,212],
    ["heracronite",72141,214],["houndoominite",72291,229],["tyranitarite",72481,248],["sceptilite",72541,254],
    ["blazikenite",72571,257],["swampertite",72601,260],["gardevoirite",72821,282],["sablenite",73021,302],
    ["mawilite",73031,303],["aggronite",73061,306],["medichamite",73081,308],["manectite",73101,310],
    ["sharpedonite",73191,319],["cameruptite",73231,323],["altarianite",73341,334],["banettite",73541,354],
    ["absolite",73591,359],["glalitite",73621,362],["salamencite",73731,373],["metagrossite",73761,376],
    ["lopunnite",74281,428],["garchompite",74451,445],["lucarionite",74481,448],["abomasite",74601,460],
    ["galladite",74751,475],["audinite",75311,531]
  ];
  const REGULAR_MEGA_BY_ID = Object.fromEntries(
    REGULAR_MEGA_GEMS.map(([key, megaId, baseId]) => [megaId, { key, megaId, baseId }])
  );

  // ===========================================================================
  // 1. Lazy prefers-reduced-motion matchMedia proxy (only installed when enabled)
  // ===========================================================================
  let reducedMotionEnabled = false;
  let matchMediaPatched = false;
  const reducedProxyEntries = new Map();

  function installMatchMediaProxy() {
    if (matchMediaPatched || typeof window.matchMedia !== "function") return;
    matchMediaPatched = true;
    const originalMatchMedia = window.matchMedia.bind(window);

    function computeMatches(nativeMql) {
      return Boolean(reducedMotionEnabled || (nativeMql && nativeMql.matches));
    }

    function getOrCreateProxy(query, nativeMql) {
      const key = String((nativeMql && nativeMql.media) || query);
      const existing = reducedProxyEntries.get(key);
      if (existing) return existing.proxy;

      const listenerMap = new Map();
      const legacyListeners = new Set();
      let onchangeHandler = null;
      let lastMatches = computeMatches(nativeMql);

      const dispatchChange = () => {
        const next = computeMatches(nativeMql);
        if (next === lastMatches) return;
        lastMatches = next;
        const ev = { type: "change", matches: next, media: key, target: proxy, currentTarget: proxy };
        if (typeof onchangeHandler === "function") {
          try { onchangeHandler.call(proxy, ev); } catch {}
        }
        for (const [fn, meta] of [...listenerMap.entries()]) {
          try {
            if (typeof fn === "function") fn.call(proxy, ev);
            else if (fn && typeof fn.handleEvent === "function") fn.handleEvent(ev);
          } catch {}
          if (meta && meta.once) listenerMap.delete(fn);
        }
        for (const fn of [...legacyListeners]) {
          try { fn.call(proxy, ev); } catch {}
        }
      };

      if (nativeMql && typeof nativeMql.addEventListener === "function") {
        try { nativeMql.addEventListener("change", dispatchChange); } catch {}
      } else if (nativeMql && typeof nativeMql.addListener === "function") {
        try { nativeMql.addListener(dispatchChange); } catch {}
      }

      const proxy = {
        get matches() { return computeMatches(nativeMql); },
        get media() { return key; },
        get onchange() { return onchangeHandler; },
        set onchange(fn) { onchangeHandler = typeof fn === "function" ? fn : null; },
        addEventListener(type, fn, opts) {
          if (type !== "change" || (!fn && typeof fn !== "object")) return;
          if (!listenerMap.has(fn)) listenerMap.set(fn, { once: Boolean(opts && opts.once) });
        },
        removeEventListener(type, fn) {
          if (type === "change") listenerMap.delete(fn);
        },
        addListener(fn) {
          if (typeof fn === "function") legacyListeners.add(fn);
        },
        removeListener(fn) {
          legacyListeners.delete(fn);
        },
        dispatchEvent(ev) {
          if (ev && ev.type === "change") {
            if (typeof onchangeHandler === "function") onchangeHandler.call(proxy, ev);
            for (const fn of [...listenerMap.keys()]) {
              if (typeof fn === "function") fn.call(proxy, ev);
              else if (fn && typeof fn.handleEvent === "function") fn.handleEvent(ev);
            }
            for (const fn of [...legacyListeners]) fn.call(proxy, ev);
          }
          return true;
        }
      };

      reducedProxyEntries.set(key, { proxy, dispatchChange, getLast: () => lastMatches });
      return proxy;
    }

    window.matchMedia = function (query) {
      const nativeMql = originalMatchMedia(query);
      if (typeof query === "string" && REDUCED_MOTION_RE.test(query)) {
        return getOrCreateProxy(query, nativeMql);
      }
      return nativeMql;
    };
  }

  function notifyReducedMotion() {
    let changed = false;
    for (const entry of reducedProxyEntries.values()) {
      const prev = entry.getLast();
      entry.dispatchChange();
      if (entry.getLast() !== prev) changed = true;
    }
    if (changed) {
      try {
        window.dispatchEvent(new Event("calm"));
        window.dispatchEvent(new Event("perf"));
      } catch {}
    }
  }

  window.addEventListener("pcg-exp-anim-speed", (ev) => {
    const enabled = Boolean(ev && ev.detail && ev.detail.enabled);
    if (enabled) {
      installMatchMediaProxy();
      reducedMotionEnabled = true;
      notifyReducedMotion();
    } else if (matchMediaPatched) {
      reducedMotionEnabled = false;
      notifyReducedMotion();
    }
  });

  // ===========================================================================
  // 2. Unmega Save-Write Coordination & installSaveWriteBlocker
  // ===========================================================================
  const DEX_PACK_KEYS = new Set(["caught", "firstAt", "regs", "shiny", "n"]);

  function isSafeInt(v) {
    return Number.isSafeInteger(v);
  }

  function isPlainObject(v) {
    return Boolean(v && typeof v === "object" && !Array.isArray(v));
  }

  function isSaveWireV2Object(v) {
    return Boolean(isPlainObject(v) && v.fmt === 2 && isPlainObject(v.mz));
  }

  function uidBase(uid) {
    return typeof uid === "string" && /^[0-9a-z]{8}/.test(uid) ? parseInt(uid.slice(0, 8), 36) : NaN;
  }

  function makeStringTable(initial) {
    const list = Array.isArray(initial) ? [...initial] : [];
    const indexByVal = new Map();
    list.forEach((val, idx) => {
      if (!indexByVal.has(val)) indexByVal.set(val, idx);
    });
    return {
      list,
      at(val) {
        let idx = indexByVal.get(val);
        if (idx === undefined) {
          idx = list.length;
          list.push(val);
          indexByVal.set(val, idx);
        }
        return idx;
      }
    };
  }

  function trimTrailingNulls(arr) {
    while (arr.length && arr[arr.length - 1] === null) arr.pop();
    return arr;
  }

  function packMon(mon, regTable, whereTable) {
    if (!isPlainObject(mon)) return mon;
    const row = [null, null, null, null, null, null, null];
    const extra = {};
    let hasExtra = false;
    const base = uidBase(mon.uid);
    for (const k of Object.keys(mon)) {
      const val = mon[k];
      if (k === "uid" && typeof val === "string") row[0] = val;
      else if (k === "id" && isSafeInt(val)) row[1] = val;
      else if (k === "level" && isSafeInt(val)) row[2] = val;
      else if (k === "xp" && isSafeInt(val)) row[3] = val;
      else if (k === "reg" && typeof val === "string") row[4] = regTable.at(val);
      else if (k === "where" && typeof val === "string") row[5] = whereTable.at(val);
      else if (
        k === "caughtAt" &&
        isSafeInt(val) &&
        isSafeInt(base) &&
        isSafeInt(val - base) &&
        Math.abs(val - base) < 1e15
      ) {
        row[6] = val - base;
      } else {
        if (k === "shiny" && val === false) continue;
        if (val !== undefined) {
          extra[k] = val;
          hasExtra = true;
        }
      }
    }
    if (hasExtra) row.push(extra);
    return trimTrailingNulls(row);
  }

  function unpackMon(v, regs, wheres) {
    if (!Array.isArray(v)) return v;
    const m = { shiny: false };
    if (v[0] != null) m.uid = v[0];
    if (v[1] != null) m.id = v[1];
    if (v[2] != null) m.level = v[2];
    if (v[3] != null) m.xp = v[3];
    if (v[4] != null) m.reg = regs[v[4]];
    if (v[5] != null) m.where = wheres[v[5]];
    if (isSafeInt(v[6]) && Math.abs(v[6]) < 1e15) {
      const base = uidBase(v[0]);
      if (isSafeInt(base)) m.caughtAt = base + v[6];
    }
    if (isPlainObject(v[7])) Object.assign(m, v[7]);
    return m;
  }

  function packDexEntry(entry, regTable) {
    if (!isPlainObject(entry)) return entry;
    for (const k of Object.keys(entry)) {
      if (!DEX_PACK_KEYS.has(k)) return entry;
    }
    if (
      (entry.caught !== undefined && !isSafeInt(entry.caught)) ||
      (entry.firstAt !== undefined && !isSafeInt(entry.firstAt)) ||
      entry.shiny === null ||
      entry.n === null
    ) {
      return entry;
    }
    let regMask = null;
    if (entry.regs !== undefined) {
      if (!isPlainObject(entry.regs)) return entry;
      regMask = 0;
      for (const [rk, rv] of Object.entries(entry.regs)) {
        if (rv !== 1) return entry;
        const idx = regTable.at(rk);
        if (idx > 30) return entry;
        regMask |= 1 << idx;
      }
    }
    return trimTrailingNulls([
      entry.caught ?? null,
      entry.firstAt ?? null,
      regMask,
      entry.shiny ?? null,
      entry.n ?? null
    ]);
  }

  function unpackDexEntry(v, regs) {
    if (!Array.isArray(v)) return v;
    const entry = {};
    if (isSafeInt(v[2]) && v[2] >= 0) {
      entry.regs = {};
      const limit = Math.min(regs.length, 31);
      for (let i = 0; i < limit; i++) {
        if (v[2] & (1 << i)) entry.regs[regs[i]] = 1;
      }
    }
    if (v[0] != null) entry.caught = v[0];
    if (v[1] != null) entry.firstAt = v[1];
    if (v.length > 3 && v[3] != null) entry.shiny = v[3];
    if (v.length > 4 && v[4] != null) entry.n = v[4];
    return entry;
  }

  function packSaveWireV2(v, seed) {
    if (
      !isPlainObject(v) ||
      v.fmt !== undefined ||
      v.mz !== undefined ||
      !Array.isArray(v.mons) ||
      v.mons.some(Array.isArray)
    ) {
      return v;
    }
    const isStringArray = (arr) => Array.isArray(arr) && arr.every((x) => typeof x === "string");
    const out = Object.assign({}, v);
    const regTable = makeStringTable(isStringArray(seed && seed.r) && seed.r.length <= 31 ? seed.r : []);
    const whereTable = makeStringTable(isStringArray(seed && seed.w) ? seed.w : []);
    const mons = v.mons;
    const z = { m: mons.map((m) => packMon(m, regTable, whereTable)) };
    delete out.mons;

    if (isPlainObject(v.dex) && Object.values(v.dex).every(isPlainObject)) {
      out.dex = {};
      for (const k of Object.keys(v.dex)) {
        out.dex[k] = packDexEntry(v.dex[k], regTable);
      }
      z.dx = 1;
    }

    if (isPlainObject(v.seen)) {
      const seenKeys = Object.keys(v.seen);
      const dexObj = isPlainObject(v.dex) ? v.dex : {};
      if (
        seenKeys.every((k) => v.seen[k] === true && /^[1-9]\d{0,5}$/.test(k)) &&
        Object.keys(dexObj).every((k) => v.seen[k] === true)
      ) {
        z.s = seenKeys.filter((k) => !(k in dexObj)).map(Number);
        delete out.seen;
      }
    }

    if (Array.isArray(v.pcOrder) && v.pcOrder.every((x) => typeof x === "string")) {
      const uidToIdx = new Map();
      mons.forEach((m, idx) => {
        if (m && typeof m.uid === "string" && !uidToIdx.has(m.uid)) uidToIdx.set(m.uid, idx);
      });
      z.o = v.pcOrder.map((uid) => (uidToIdx.has(uid) ? uidToIdx.get(uid) : uid));
      delete out.pcOrder;
    }

    z.r = regTable.list;
    z.w = whereTable.list;
    out.mz = z;
    out.fmt = 2;
    return out;
  }

  function unpackSaveWireV2(v) {
    if (!isSaveWireV2Object(v)) return v;
    const z = v.mz;
    const out = Object.assign({}, v);
    const regs = Array.isArray(z.r) ? z.r : [];
    const wheres = Array.isArray(z.w) ? z.w : [];
    delete out.mz;
    delete out.fmt;
    out.mons = Array.isArray(z.m) ? z.m.map((m) => unpackMon(m, regs, wheres)) : [];
    if (z.dx === 1 && isPlainObject(v.dex)) {
      out.dex = {};
      for (const k of Object.keys(v.dex)) {
        out.dex[k] = unpackDexEntry(v.dex[k], regs);
      }
    }
    if (Array.isArray(z.s)) {
      out.seen = {};
      for (const k of [...Object.keys(isPlainObject(out.dex) ? out.dex : {}), ...z.s]) {
        out.seen[k] = true;
      }
    }
    if (Array.isArray(z.o)) {
      out.pcOrder = z.o.map((x) => (isSafeInt(x) ? (out.mons[x] || {}).uid : x));
    }
    return out;
  }

  function isQuotaError(err) {
    if (!err) return false;
    const name = String(err.name || "");
    const msg = String(err.message || "");
    return (
      name === "QuotaExceededError" ||
      name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      err.code === 22 ||
      err.code === 1014 ||
      /quota/i.test(name) ||
      /quota/i.test(msg)
    );
  }

  function writeSaveToStorage(saveObj, preferPackedV2) {
    if (preferPackedV2) {
      const packed = packSaveWireV2(saveObj);
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(packed));
      return { packed: isSaveWireV2Object(packed) };
    }
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(saveObj));
      return { packed: false };
    } catch (err) {
      if (!isQuotaError(err)) throw err;
      const packed = packSaveWireV2(saveObj);
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(packed));
      return { packed: isSaveWireV2Object(packed) };
    }
  }

  function readStonePair(saveState, stoneKey, isShiny) {
    const bucket = isShiny ? saveState?.mega?.s : saveState?.mega?.g;
    const pair = bucket && bucket[stoneKey];
    if (!Array.isArray(pair)) return [0, 0];
    return [Math.max(0, Math.floor(+pair[0] || 0)), Math.max(0, Math.floor(+pair[1] || 0))];
  }

  function hasUid(list, uidStr) {
    return Array.isArray(list) && list.some((m) => m && m.uid != null && String(m.uid) === uidStr);
  }

  function checkUnmegaWhy(saveState, mon) {
    if (!saveState || !mon) return "无法读取宝可梦信息。";
    const entry = REGULAR_MEGA_BY_ID[mon.id];
    if (!entry) return "该宝可梦不属于可卸下的常规超级进化形态。";
    const [, used] = readStonePair(saveState, entry.key, Boolean(mon.shiny));
    if (used <= 0) return "该超级进化没有可取回的超级石记录。";
    const uidStr = mon.uid != null ? String(mon.uid) : "";
    if (!uidStr) return "缺少个体 UID，无法定位唯一宝可梦。";
    const penMons = Array.isArray(saveState.pension?.mons) ? saveState.pension.mons.map((e) => e?.mon) : [];
    if (hasUid(penMons, uidStr)) return "该宝可梦正在培育屋中，无法卸下超级石。";
    const ugMons = Array.isArray(saveState.under?.slots)
      ? saveState.under.slots.flatMap((s) => (Array.isArray(s?.mons) ? s.mons : []))
      : [];
    if (hasUid(ugMons, uidStr)) return "该宝可梦正在地下通道远征中，无法卸下超级石。";
    const tradeMons = [
      saveState.tradeOut?.mon,
      ...(Array.isArray(saveState.worldOuts) ? saveState.worldOuts.map((e) => e?.mon) : []),
      saveState.tradeIn?.mon,
      ...(Array.isArray(saveState.mktOut) ? saveState.mktOut.map((e) => e?.mon) : [])
    ];
    if (hasUid(tradeMons, uidStr)) return "该宝可梦正在交易或寄售中，无法卸下超级石。";
    return null;
  }

  function applyUnmegaInPlace(saveState, uid) {
    if (!saveState || !Array.isArray(saveState.mons)) {
      return { ok: false, reason: "无法解析存档中的宝可梦列表。" };
    }
    const uidStr = String(uid ?? "");
    const mon = saveState.mons.find((c) => c && c.uid != null && String(c.uid) === uidStr);
    if (!mon) return { ok: false, reason: "未在当前存档中找到该宝可梦。" };
    const why = checkUnmegaWhy(saveState, mon);
    if (why) return { ok: false, reason: why };

    const entry = REGULAR_MEGA_BY_ID[mon.id];
    const fromId = mon.id;
    const hadMega = Boolean(saveState.mega && typeof saveState.mega === "object");
    if (!hadMega) saveState.mega = { g: {}, s: {} };
    const bucketKey = mon.shiny ? "s" : "g";
    const hadBucket = Boolean(saveState.mega[bucketKey] && typeof saveState.mega[bucketKey] === "object");
    const bucket = hadBucket ? saveState.mega[bucketKey] : (saveState.mega[bucketKey] = {});
    const prevPair = bucket[entry.key];
    const prevUpdatedAt = saveState.updatedAt;
    const [ready, used] = readStonePair(saveState, entry.key, Boolean(mon.shiny));
    mon.id = entry.baseId;
    bucket[entry.key] = [ready + 1, Math.max(0, used - 1)];
    saveState.updatedAt = Date.now();
    const revert = () => {
      mon.id = fromId;
      if (prevPair === undefined) delete bucket[entry.key];
      else bucket[entry.key] = prevPair;
      if (!hadBucket) delete saveState.mega[bucketKey];
      if (!hadMega) delete saveState.mega;
      saveState.updatedAt = prevUpdatedAt;
    };
    return { ok: true, saveObj: saveState, uid: uidStr, from: fromId, to: entry.baseId, key: entry.key, revert };
  }

  function captureLiveSaveObject(meta) {
    if (!window.JSON || typeof window.JSON.stringify !== "function") return null;
    const orig = window.JSON.stringify;
    let captured = null;
    let capturedPacked = null;
    let capturedPackedJson = "";
    window.JSON.stringify = function (value) {
      const result = orig.apply(this, arguments);
      if (
        !captured &&
        isPlainObject(value) &&
        Array.isArray(value.team) &&
        isPlainObject(value.adv)
      ) {
        if (Array.isArray(value.mons)) {
          captured = value;
        } else if (!capturedPacked && isSaveWireV2Object(value) && Array.isArray(value.mz.m)) {
          capturedPacked = value;
          if (typeof result === "string") capturedPackedJson = result;
        }
      }
      return result;
    };
    try {
      window.dispatchEvent(new Event("beforeunload"));
    } catch {
    } finally {
      window.JSON.stringify = orig;
    }
    if (captured) {
      if (meta && typeof meta === "object") {
        meta.wasPackedV2 = false;
        meta.packedJson = "";
      }
      return captured;
    }
    if (capturedPacked) {
      if (meta && typeof meta === "object") {
        meta.wasPackedV2 = true;
        meta.packedJson = capturedPackedJson;
      }
      if (capturedPackedJson) {
        try {
          return unpackSaveWireV2(JSON.parse(capturedPackedJson));
        } catch {}
      }
      return unpackSaveWireV2(capturedPacked);
    }
    return null;
  }

  function backupBeforeUnmega(rawJson, meta) {
    if (typeof rawJson !== "string" || !rawJson.trim()) {
      return { ok: false, reason: "无法读取待备份的原始存档字符串。" };
    }
    let prev = [];
    try {
      const parsed = JSON.parse(window.localStorage.getItem(BACKUP_STORAGE_KEY) || "[]");
      if (Array.isArray(parsed)) prev = parsed.filter((e) => e && typeof e.raw === "string");
    } catch {}
    const entry = {
      ts: Date.now(),
      uid: String(meta.uid || ""),
      from: Number(meta.from) || 0,
      to: Number(meta.to) || 0,
      key: String(meta.key || ""),
      raw: rawJson
    };
    const next = [entry, ...prev].slice(0, MAX_BACKUPS);
    try {
      window.localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(next));
      return { ok: true };
    } catch {
      try {
        window.localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify([entry]));
        return { ok: true };
      } catch {
        return { ok: false, reason: "localStorage 空间不足，无法写入安全备份。" };
      }
    }
  }

  let activeSaveBlocker = null;
  function installSaveWriteBlocker(saveKey) {
    if (activeSaveBlocker && activeSaveBlocker.saveKey === saveKey) {
      if (typeof clearTimeout === "function") clearTimeout(activeSaveBlocker.timer);
      activeSaveBlocker.timer = setTimeout(activeSaveBlocker.cleanup, 5000);
      return;
    }
    if (activeSaveBlocker) activeSaveBlocker.cleanup();
    const previousUnload = window.onbeforeunload;
    try { window.onbeforeunload = null; } catch {}
    const seen = new Set();
    const restore = [];
    const protos = [window.Storage && window.Storage.prototype, Object.getPrototypeOf(window.localStorage)];
    for (const proto of protos) {
      if (!proto || seen.has(proto) || typeof proto.setItem !== "function") continue;
      seen.add(proto);
      if (proto.setItem.__pkcSaveBlocker) continue;
      const origSetItem = proto.setItem;
      const wrapped = function (k, v) {
        if (this === window.localStorage && String(k) === saveKey) return;
        return origSetItem.call(this, k, v);
      };
      wrapped.__pkcSaveBlocker = true;
      proto.setItem = wrapped;
      restore.push(() => { if (proto.setItem === wrapped) proto.setItem = origSetItem; });
    }
    // Navigation may be cancelled. Never disable normal saving for the rest of the tab's lifetime.
    const cleanup = () => {
      if (activeSaveBlocker && activeSaveBlocker.cleanup === cleanup) {
        if (typeof clearTimeout === "function") clearTimeout(activeSaveBlocker.timer);
        activeSaveBlocker = null;
      }
      for (const undo of restore) undo();
      try { if (window.onbeforeunload === null) window.onbeforeunload = previousUnload; } catch {}
    };
    const timer = setTimeout(cleanup, 5000);
    activeSaveBlocker = { saveKey, timer, cleanup };
  }

  window.addEventListener("pcg-exp-unmega", (ev) => {
    const detail = ev && ev.detail ? ev.detail : {};
    const requestId = detail.requestId || "";
    const uid = detail.uid;
    const reply = (payload) => {
      window.dispatchEvent(new CustomEvent("pcg-exp-unmega-result", { detail: Object.assign({ requestId }, payload) }));
    };

    try {
      const captureMeta = { wasPackedV2: false, packedJson: "" };
      const liveSave = captureLiveSaveObject(captureMeta);
      let rawJson = window.localStorage.getItem(SAVE_KEY) || "";
      if (!rawJson && liveSave) {
        rawJson = captureMeta.packedJson || JSON.stringify(captureMeta.wasPackedV2 ? packSaveWireV2(liveSave) : liveSave);
      }
      if (!rawJson) return reply({ ok: false, reason: "无法读取本地存档。" });

      const rawParsed = JSON.parse(rawJson);
      const wasPackedV2 = isSaveWireV2Object(rawParsed) || captureMeta.wasPackedV2;
      const parsedClone = unpackSaveWireV2(rawParsed);
      const dryRun = applyUnmegaInPlace(parsedClone, uid);
      if (!dryRun.ok) return reply(dryRun);

      const bk = backupBeforeUnmega(rawJson, dryRun);
      if (!bk.ok) return reply(bk);

      if (liveSave) {
        const applied = applyUnmegaInPlace(liveSave, uid);
        if (!applied.ok) return reply(applied);
        try {
          writeSaveToStorage(liveSave, wasPackedV2);
        } catch (writeErr) {
          try { applied.revert(); } catch {}
          throw writeErr;
        }
      } else {
        writeSaveToStorage(dryRun.saveObj, wasPackedV2);
      }

      const shouldReload = detail.reload !== false;
      if (shouldReload) installSaveWriteBlocker(SAVE_KEY);
      reply({ ok: true, uid: dryRun.uid, from: dryRun.from, to: dryRun.to, key: dryRun.key, reloading: shouldReload });
      if (shouldReload) {
        setTimeout(() => window.location.reload(), 120);
      }
    } catch (err) {
      reply({ ok: false, reason: String((err && err.message) || err) });
    }
  });

  // ===========================================================================
  // 3. Atomic Batch Unmega (strictly NO-OP unless targets.length > 0)
  // ===========================================================================
  window.addEventListener("pcg-exp-unmega-batch", (ev) => {
    const detail = ev && ev.detail ? ev.detail : {};
    const requestId = detail.requestId || "";
    const resumeKey = typeof detail.resumeKey === "string" ? detail.resumeKey : "";
    const rawTargets = Array.isArray(detail.targets) ? detail.targets : [];
    const reply = (payload) => {
      window.dispatchEvent(
        new CustomEvent("pcg-exp-unmega-batch-result", {
          detail: Object.assign({ requestId, resumeKey }, payload)
        })
      );
    };

    // Strictly NO-OP unless invoked with explicit targets.length > 0
    if (rawTargets.length === 0) {
      if (requestId) reply({ ok: false, reason: "未指定待卸下的超级石目标。" });
      return;
    }

    // Deduplicate targets by uid while preserving order
    const targets = [];
    const seenUids = new Set();
    for (const t of rawTargets) {
      if (!t || t.uid == null || String(t.uid).trim() === "") continue;
      const uidStr = String(t.uid);
      if (seenUids.has(uidStr)) continue;
      seenUids.add(uidStr);
      targets.push({
        uid: uidStr,
        monId: t.monId != null ? Number(t.monId) : null,
        megaKey: typeof t.megaKey === "string" && t.megaKey ? t.megaKey : ""
      });
    }

    if (targets.length === 0) {
      if (requestId) reply({ ok: false, reason: "目标列表中没有有效的个体 UID。" });
      return;
    }

    try {
      const captureMeta = { wasPackedV2: false, packedJson: "" };
      const liveSave = captureLiveSaveObject(captureMeta);
      let rawJson = window.localStorage.getItem(SAVE_KEY) || "";
      if (!rawJson && liveSave) {
        rawJson = captureMeta.packedJson || JSON.stringify(captureMeta.wasPackedV2 ? packSaveWireV2(liveSave) : liveSave);
      }
      if (!rawJson) return reply({ ok: false, reason: "无法读取本地存档。" });

      const rawParsed = JSON.parse(rawJson);
      const wasPackedV2 = isSaveWireV2Object(rawParsed) || captureMeta.wasPackedV2;
      const parsedClone = unpackSaveWireV2(rawParsed);
      if (!parsedClone || !Array.isArray(parsedClone.mons)) {
        return reply({ ok: false, reason: "无法解析存档中的宝可梦列表。" });
      }

      // Atomic dry-run across ALL targets before any backup/write
      const dryResults = [];
      for (const target of targets) {
        const mon = parsedClone.mons.find((c) => c && c.uid != null && String(c.uid) === target.uid);
        if (!mon) {
          return reply({ ok: false, failedUid: target.uid, reason: `未在当前存档中找到个体 ${target.uid}。` });
        }
        if (target.monId != null && Number.isFinite(target.monId) && Number(mon.id) !== target.monId) {
          return reply({ ok: false, failedUid: target.uid, reason: `个体 ${target.uid} 当前形态已变化，已中止批量卸石。` });
        }
        const entry = REGULAR_MEGA_BY_ID[mon.id];
        if (!entry) {
          return reply({ ok: false, failedUid: target.uid, reason: `个体 ${target.uid} 不属于可卸下的常规超级进化形态。` });
        }
        if (target.megaKey && entry.key !== target.megaKey) {
          return reply({ ok: false, failedUid: target.uid, reason: `个体 ${target.uid} 携带的超级石与预期不符。` });
        }
        const step = applyUnmegaInPlace(parsedClone, target.uid);
        if (!step.ok) {
          return reply({ ok: false, failedUid: target.uid, reason: step.reason });
        }
        dryResults.push({ uid: step.uid, from: step.from, to: step.to, key: step.key });
      }

      const bk = backupBeforeUnmega(rawJson, {
        uid: dryResults.map((r) => r.uid).join(","),
        from: dryResults[0].from,
        to: dryResults[0].to,
        key: dryResults.map((r) => r.key).join(",")
      });
      if (!bk.ok) return reply(bk);

      if (liveSave) {
        const appliedSteps = [];
        try {
          for (const r of dryResults) {
            const applied = applyUnmegaInPlace(liveSave, r.uid);
            if (!applied.ok) {
              for (let i = appliedSteps.length - 1; i >= 0; i--) {
                try { appliedSteps[i].revert(); } catch {}
              }
              return reply({ ok: false, failedUid: r.uid, reason: applied.reason });
            }
            appliedSteps.push(applied);
          }
          writeSaveToStorage(liveSave, wasPackedV2);
        } catch (writeErr) {
          for (let i = appliedSteps.length - 1; i >= 0; i--) {
            try { appliedSteps[i].revert(); } catch {}
          }
          throw writeErr;
        }
      } else {
        writeSaveToStorage(parsedClone, wasPackedV2);
      }

      const shouldReload = detail.reload !== false;
      if (shouldReload) installSaveWriteBlocker(SAVE_KEY);
      reply({
        ok: true,
        count: dryResults.length,
        results: dryResults,
        reloading: shouldReload
      });
      if (shouldReload) {
        setTimeout(() => window.location.reload(), 120);
      }
    } catch (err) {
      reply({ ok: false, reason: String((err && err.message) || err) });
    }
  });
})();
