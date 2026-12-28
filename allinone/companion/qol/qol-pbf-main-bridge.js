/* Poke'Catch Unified MV3 — MAIN-World Filter Bridge for PC / Event Box Grids
 * Bridges isolated-world companion/qol/qol-pokeblock-filter.js filter state
 * (extended PC/Event filters + Taste King filter) to MAIN-world Array.prototype.filter.
 *
 * STRICT INVARIANTS:
 *  - Zero-overhead fast path when inactive: Array.prototype.filter is NOT patched
 *    at startup until an active filter payload arrives via 'pcg-pbf-filter-sync'.
 *  - When all filters clear (or pageEmbeds / pokeblockFilter turn off), delegate is
 *    immediately nulled so native filter returns straight away.
 *  - Scoped strictly to #screen-team / #pc-grid (.famHit + .tierOf callback) and
 *    open #evt-pick box arrays; Taste King UID set is NEVER applied when .pc-sticky
 *    is mounted inside #screen-pension (Nursery).
 */

(() => {
  "use strict";

  if (window.__PCG_PBF_MAIN_BRIDGE__) return;
  window.__PCG_PBF_MAIN_BRIDGE__ = true;

  const SYNC_EVENT = "pcg-pbf-filter-sync";
  const READY_EVENT = "pcg-pbf-bridge-ready";
  const SYNC_ATTR = "data-pcg-pbf-sync";
  const PATCH_SYMBOL = Symbol.for("pokecatch.pbfMainBridge.arrayFilterPatched");

  const state = {
    active: false,
    pcExtActive: false,
    pcExtSet: null,
    pcTkActive: false,
    pcTkSet: null,
    evtActive: false,
    evtSet: null
  };

  let origFilter = null;
  let patched = false;

  function toUidSet(arr) {
    if (!Array.isArray(arr)) return null;
    const set = new Set();
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v != null) set.add(String(v));
    }
    return set;
  }

  function isEventPickerOpen() {
    const el = document.getElementById("evt-pick");
    return Boolean(el && el.classList && el.classList.contains("open"));
  }

  function isStickyInPension() {
    const sticky = document.querySelector(".pc-sticky");
    return Boolean(sticky && sticky.closest && sticky.closest("#screen-pension"));
  }

  function installArrayFilterPatch() {
    if (patched) return;
    const proto = Array.prototype;
    if (typeof proto.filter !== "function") return;
    if (proto.filter[PATCH_SYMBOL]) {
      patched = true;
      return;
    }

    origFilter = proto.filter;
    const wrapped = function (cb, thisArg) {
      if (!state.active || !Array.isArray(this) || this.length === 0 || typeof cb !== "function") {
        return origFilter.apply(this, arguments);
      }

      const first = this[0];
      if (!first || first.lent || typeof first !== "object" || typeof first.uid !== "string" || !Number.isInteger(first.id)) {
        return origFilter.apply(this, arguments);
      }

      const hasPc = state.pcExtActive || state.pcTkActive;
      const hasEvt = state.evtActive;
      if (!hasPc && !hasEvt) {
        return origFilter.apply(this, arguments);
      }

      let cbSrc = "";
      try {
        cbSrc = Function.prototype.toString.call(cb);
      } catch (err) {
        return origFilter.apply(this, arguments);
      }

      if (hasPc && cbSrc.includes(".famHit(") && cbSrc.includes(".tierOf(")) {
        const useExt = state.pcExtActive && state.pcExtSet !== null;
        const useTk = state.pcTkActive && state.pcTkSet !== null && !isStickyInPension();
        if (!useExt && !useTk) {
          return origFilter.apply(this, arguments);
        }
        const extSet = useExt ? state.pcExtSet : null;
        const tkSet = useTk ? state.pcTkSet : null;
        return origFilter.call(this, function (mon, idx, arr) {
          if (!cb.call(thisArg, mon, idx, arr)) return false;
          const uid = mon && mon.uid != null ? String(mon.uid) : "";
          if (extSet && !extSet.has(uid)) return false;
          if (tkSet && !tkSet.has(uid)) return false;
          return true;
        });
      }

      if (hasEvt && state.evtSet !== null && isEventPickerOpen()) {
        // Native picker excludes selected ids, then runs eligibility and the active filters.
        const isEvtGrid = /^([\w$]+)=>![\w$]+\.includes\(\1\.uid\)&&[\w$]+\(\1\)&&[\w$]+\(\1\)$/.test(cbSrc);
        const isEvtCount = /^([\w$]+)=>[\w$]+\(\1\)&&\(![\w$]+\|\|[\w$]+\(\1\)>0\)$/.test(cbSrc);
        if (isEvtGrid || isEvtCount) {
          const evtSet = state.evtSet;
          return origFilter.call(this, function (mon, idx, arr) {
            if (!cb.call(thisArg, mon, idx, arr)) return false;
            const uid = mon && mon.uid != null ? String(mon.uid) : "";
            return evtSet.has(uid);
          });
        }
      }

      return origFilter.apply(this, arguments);
    };

    try {
      Object.defineProperty(wrapped, PATCH_SYMBOL, { value: true, configurable: true });
    } catch (err) {
      wrapped[PATCH_SYMBOL] = true;
    }
    proto.filter = wrapped;
    patched = true;
  }

  function parseSyncPayload(ev) {
    let raw = ev && ev.detail;
    if (raw == null || raw === "") {
      try {
        raw = document.documentElement && document.documentElement.getAttribute(SYNC_ATTR);
      } catch (err) {
        raw = null;
      }
    }
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw);
      } catch (err) {
        return null;
      }
    }
    return raw && typeof raw === "object" ? raw : null;
  }

  window.addEventListener(SYNC_EVENT, (ev) => {
    const d = parseSyncPayload(ev);
    if (!d) return;

    state.pcExtActive = Boolean(d.pcExtActive);
    state.pcExtSet = state.pcExtActive ? toUidSet(d.pcExtUids) : null;
    state.pcTkActive = Boolean(d.pcTkActive);
    state.pcTkSet = state.pcTkActive ? toUidSet(d.pcTkUids) : null;
    state.evtActive = Boolean(d.evtActive);
    state.evtSet = state.evtActive ? toUidSet(d.evtUids) : null;

    const anyActive = Boolean(state.pcExtActive || state.pcTkActive || state.evtActive);
    if (anyActive && !patched) {
      installArrayFilterPatch();
    }
    state.active = anyActive;
  });

  try {
    window.dispatchEvent(new Event(READY_EVENT));
  } catch (err) {
    // Ignore
  }
})();
