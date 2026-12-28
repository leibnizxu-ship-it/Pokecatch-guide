/* Poke'Catch Unified MV3 — Clean Zero-Prototype-Pollution Live Pace HUD
 * Controlled by window.PCG_QOL pref: pacePanel (default: false).
 * - Strictly 0 prototype hooks (NO Array.prototype.some, NO Function/Timer monkey-patching).
 * - Computes XP/min, Money/min, Battles/min, and Lv100 ETA purely via periodic
 *   read-only localStorage ('gachamon-save-v1') save-diff polling.
 * - Draggable compact HUD pill; 0 DOM and 0 timers when disabled.
 */
/* global chrome */

(function (root) {
  "use strict";

  if (typeof root.__PCG_PACE_TEARDOWN__ === "function") {
    try {
      root.__PCG_PACE_TEARDOWN__();
    } catch (_) {
      // Ignore prior teardown errors
    }
  }

  let disposed = false;

  const PANEL_ID = "pcg-pace-hud";
  const STYLE_ID = "pcg-pace-hud-style";
  const POS_STORAGE_KEY = "pcg_pace_hud_pos_v1";
  const COLLAPSED_STORAGE_KEY = "pcg_pace_hud_collapsed_v1";
  const GEN_DATASET_KEY = "pcgPaceGen";
  const GEN_ATTR_NAME = "data-pcg-pace-gen";
  const MY_GEN = `pace_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const DRAG_THRESHOLD_PX = 5;
  const POLL_INTERVAL_MS = 2000;
  const WINDOW_MS = 10 * 60 * 1000; // 10-minute rolling window for smooth rate

  const hadChromeRuntime = (() => {
    try {
      return Boolean(typeof chrome !== "undefined" && chrome && chrome.runtime && chrome.runtime.id);
    } catch (_) {
      return false;
    }
  })();

  function isSuperseded() {
    const docEl = root.document && root.document.documentElement;
    if (!docEl || !docEl.dataset) return false;
    const cur = docEl.dataset[GEN_DATASET_KEY];
    return Boolean(cur && cur !== MY_GEN);
  }

  function isExtensionContextInvalidated() {
    try {
      if (typeof chrome !== "undefined" && chrome && chrome.runtime) {
        return !chrome.runtime.id;
      }
      if (hadChromeRuntime) return true;
    } catch (_) {
      return true;
    }
    return false;
  }

  function isContextDead() {
    return disposed || isExtensionContextInvalidated() || isSuperseded();
  }

  function claimGeneration() {
    const doc = root.document;
    const docEl = doc && doc.documentElement;
    if (docEl && docEl.dataset) {
      docEl.dataset[GEN_DATASET_KEY] = MY_GEN;
    }
    // Remove any orphaned elements left behind by an earlier extension reload
    try {
      doc?.querySelectorAll?.(`#${PANEL_ID}, #${STYLE_ID}`)?.forEach((el) => {
        if (el.getAttribute("data-pcg-gen") !== MY_GEN) el.remove();
      });
    } catch (_) {}
  }

  const REGION_XP_MULT = { kanto: 1, johto: 1.25, hoenn: 1.25, sinnoh: 1.35, unova: 1.35, kalos: 1.35 };
  const XP_STEP_GROWTH = Math.pow(Math.pow(40, 1 / 13), 1 / 8);

  const UI_FONT_FAMILY =
    (root.PCG_QOL && root.PCG_QOL.UI_FONT_FAMILY) ||
    '"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';

  const PACE_CSS = `
#${PANEL_ID}, #${PANEL_ID} * {
  box-sizing: border-box;
}
#${PANEL_ID} {
  --ph-bg: rgba(17, 24, 39, 0.95);
  --ph-border: #2d3b52;
  --ph-shadow: 0 10px 26px rgba(2, 6, 23, 0.48), 0 2px 8px rgba(2, 6, 23, 0.30);
  --ph-text: #e2e8f0;
  --ph-title: #f1f5f9;
  --ph-muted: #94a3b8;
  --ph-btn-bg: #1e293b;
  --ph-btn-bd: #334155;
  --ph-btn-text: #cbd5e1;
  --ph-btn-hover: #273549;
  --ph-btn-hover-bd: #475569;
  --ph-close-hover-bg: rgba(248, 113, 113, 0.18);
  --ph-close-hover-bd: rgba(248, 113, 113, 0.55);
  --ph-close-hover-fg: #fca5a5;
  --ph-ok: #34d399;
  --ph-gold: #fbbf24;
  --ph-eta: #60a5fa;
  color-scheme: dark;
  position: fixed;
  z-index: 2147483000;
  right: 14px;
  bottom: 14px;
  min-width: 268px;
  max-width: min(360px, calc(100vw - 24px));
  border-radius: 15px;
  background: var(--ph-bg);
  border: 1px solid var(--ph-border);
  box-shadow: var(--ph-shadow);
  color: var(--ph-text);
  font-family: ${UI_FONT_FAMILY};
  font-size: 13.5px;
  line-height: 1.45;
  user-select: none;
  backdrop-filter: blur(10px);
}
#${PANEL_ID}.is-collapsed {
  min-width: auto;
  max-width: calc(100vw - 16px);
  border-radius: 999px;
}
#${PANEL_ID}.is-dragging {
  opacity: 0.94;
}
:root[data-theme="light"] #${PANEL_ID} {
  --ph-bg: rgba(255, 255, 255, 0.96);
  --ph-border: #d8e0ec;
  --ph-shadow: 0 10px 26px rgba(15, 23, 42, 0.10), 0 2px 6px rgba(15, 23, 42, 0.05);
  --ph-text: #161e2e;
  --ph-title: #0f172a;
  --ph-muted: #475569;
  --ph-btn-bg: #f1f5f9;
  --ph-btn-bd: #cbd5e1;
  --ph-btn-text: #334155;
  --ph-btn-hover: #e2e8f0;
  --ph-btn-hover-bd: #94a3b8;
  --ph-close-hover-bg: rgba(220, 38, 38, 0.12);
  --ph-close-hover-bd: rgba(220, 38, 38, 0.45);
  --ph-close-hover-fg: #b91c1c;
  --ph-ok: #15803d;
  --ph-gold: #b45309;
  --ph-eta: #1d4ed8;
  color-scheme: light;
}
html.sleeping #${PANEL_ID} { display: none !important; }
#${PANEL_ID} .pcg-ph-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  cursor: grab;
  touch-action: none;
  border-bottom: 1px solid var(--ph-border);
  font-weight: 800;
  font-size: 14.5px;
  line-height: 1.35;
  color: var(--ph-title);
}
#${PANEL_ID}.is-collapsed .pcg-ph-head {
  border-bottom: none;
  padding: 7px 10px 7px 12px;
}
#${PANEL_ID} .pcg-ph-head:active,
#${PANEL_ID}.is-dragging .pcg-ph-head { cursor: grabbing; }
#${PANEL_ID} .pcg-ph-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
#${PANEL_ID} .pcg-ph-grip {
  opacity: 0.62;
  font-size: 13px;
  line-height: 1;
}
#${PANEL_ID} .pcg-ph-btns { display: inline-flex; align-items: center; gap: 5px; flex: none; }
#${PANEL_ID} .pcg-ph-btn {
  appearance: none;
  border: 1px solid var(--ph-btn-bd);
  background: var(--ph-btn-bg);
  color: var(--ph-btn-text);
  border-radius: 8px;
  padding: 1px 9px;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  line-height: 24px;
  cursor: pointer;
  white-space: nowrap;
  transition: background .15s, color .15s, border-color .15s;
}
#${PANEL_ID} .pcg-ph-btn:hover { background: var(--ph-btn-hover); border-color: var(--ph-btn-hover-bd); color: var(--ph-title); }
#${PANEL_ID} .pcg-ph-btn-close {
  padding: 1px 8px;
  font-size: 14px;
}
#${PANEL_ID} .pcg-ph-btn-close:hover {
  background: var(--ph-close-hover-bg);
  border-color: var(--ph-close-hover-bd);
  color: var(--ph-close-hover-fg);
}
#${PANEL_ID}.is-collapsed .pcg-ph-btn-reset { display: none; }
#${PANEL_ID} .pcg-ph-body {
  padding: 10px 12px 11px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
}
#${PANEL_ID}.is-collapsed .pcg-ph-body { display: none; }
#${PANEL_ID} .pcg-ph-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
#${PANEL_ID} .pcg-ph-k { color: var(--ph-muted); font-size: 13.5px; white-space: nowrap; }
#${PANEL_ID} .pcg-ph-v { font-weight: 700; font-size: 14px; color: var(--ph-title); white-space: nowrap; }
#${PANEL_ID} .pcg-ph-v.ok { color: var(--ph-ok); }
#${PANEL_ID} .pcg-ph-v.gold { color: var(--ph-gold); }
#${PANEL_ID} .pcg-ph-eta {
  margin-top: 3px;
  padding-top: 6px;
  border-top: 1px dashed var(--ph-border);
  font-size: 12.5px;
  line-height: 1.4;
  font-weight: 600;
  color: var(--ph-eta);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
`;

  function activeEconomyRegionMult(saveState) {
    const linkFrom = saveState?.link?.side === "from" ? saveState.link.from : null;
    if (linkFrom && Object.prototype.hasOwnProperty.call(REGION_XP_MULT, linkFrom)) {
      return REGION_XP_MULT[linkFrom];
    }
    const unlocked = Math.max(0, Math.floor(Number(saveState?.adv?.unlocked) || 0));
    if (Array.isArray(saveState?.travel?.to)) {
      const open = new Set(["kanto", ...saveState.travel.to]);
      if (unlocked >= 84 && open.has("kalos")) return 1.35;
      if (unlocked >= 66 && open.has("unova")) return 1.35;
      if (unlocked >= 48 && open.has("sinnoh")) return 1.35;
      if (unlocked >= 31 && open.has("hoenn")) return 1.25;
      if (unlocked >= 14 && open.has("johto")) return 1.25;
      return 1;
    }
    if (unlocked >= 48) return 1.35;
    if (unlocked >= 14) return 1.25;
    return 1;
  }

  function xpForNextLevel(level, rank, regionMult) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    const baseReq = Math.floor(0.8 * Math.pow(lv, 2.4) + 10);
    const growth = lv > 10 ? Math.pow(XP_STEP_GROWTH, lv - 10) : 1;
    const rk = Math.min(5, Math.max(0, Math.floor(Number(rank) || 0)));
    const mult = Number.isFinite(regionMult) && regionMult > 0 ? regionMult : 1;
    return Math.floor(baseReq * growth * 3 * mult * Math.pow(1.5, rk));
  }

  function computeMonXpDelta(prev, cur, regionMult) {
    if (!prev || !cur || prev.rank !== cur.rank) return 0;
    if (prev.level >= 100) return 0;
    if (cur.level === prev.level) {
      return cur.xp > prev.xp ? cur.xp - prev.xp : 0;
    }
    if (cur.level > prev.level && cur.level <= 100) {
      let total = Math.max(0, xpForNextLevel(prev.level, cur.rank, regionMult) - prev.xp);
      for (let lv = prev.level + 1; lv < cur.level; lv++) {
        total += xpForNextLevel(lv, cur.rank, regionMult);
      }
      total += Math.max(0, cur.xp);
      return total;
    }
    return 0;
  }

  function computeRemainingXpToMax(level, curXp, rank, regionMult) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    if (lv >= 100) return 0;
    const rk = Math.min(5, Math.max(0, Math.floor(Number(rank) || 0)));
    const xp = Math.max(0, Math.floor(Number(curXp) || 0));
    let rem = Math.max(0, xpForNextLevel(lv, rk, regionMult) - xp);
    for (let cursor = lv + 1; cursor < 100; cursor++) {
      rem += xpForNextLevel(cursor, rk, regionMult);
    }
    return rem;
  }

  function fmtCompact(n) {
    const v = Number(n) || 0;
    if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(2)}M`;
    if (Math.abs(v) >= 1e4) return `${(v / 1e4).toFixed(2)}万`;
    return Math.round(v).toLocaleString("en-US");
  }

  function fmtEta(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return "—";
    const totalSec = Math.min(999 * 3600 + 3599, Math.max(1, Math.ceil(ms / 1000)));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}h${m}m`;
    if (m > 0) return `${m}m${s}s`;
    return `${s}s`;
  }

  function resolveMonName(speciesId) {
    const n = Number(speciesId);
    if (Number.isFinite(n) && n > 0) {
      try {
        const dex = root.PCC?.dex;
        let dexFallback = "";
        if (dex && typeof dex.name === "function") {
          const dn = dex.name(n);
          if (dn && dn !== `#${n}` && dn !== String(n)) {
            if (typeof dex.has !== "function" || dex.has(n)) return dn;
            dexFallback = dn;
          }
        }
        const ov = root.MegaDexOverlay?.speciesName?.(n);
        if (ov && ov !== `#${n}` && ov !== String(n)) return ov;
        if (dexFallback) return dexFallback;
      } catch (_) {}
    }
    return (
      (root.I18N_DATA &&
        root.I18N_DATA["zh-Hans"] &&
        root.I18N_DATA["zh-Hans"].pokemon &&
        root.I18N_DATA["zh-Hans"].pokemon[speciesId] &&
        root.I18N_DATA["zh-Hans"].pokemon[speciesId][0]) ||
      `#${speciesId}`
    );
  }

  // ---------------------------------------------------------------------------
  // State & Pure Save-Diff Polling
  // ---------------------------------------------------------------------------
  function readSavedCollapsed() {
    try {
      const raw = root.localStorage?.getItem(COLLAPSED_STORAGE_KEY);
      if (raw === "0" || raw === "false") return false;
      if (raw === "1" || raw === "true") return true;
    } catch (_) {}
    return true; // Default collapsed when no saved user preference says expanded
  }

  function writeSavedCollapsed(val) {
    try {
      root.localStorage?.setItem(COLLAPSED_STORAGE_KEY, val ? "1" : "0");
    } catch (_) {}
  }

  let enabled = false;
  let collapsed = readSavedCollapsed();
  let userClosed = false;
  let pollTimer = 0;
  let panelEl = null;
  let prevSample = null;
  let events = []; // { ts, xpDelta, moneyDelta, battlesDelta, perMonXp: Map<uid, number> }
  let sessionStartTs = 0;
  let dragCleanup = null;
  let genObs = null;

  function readSave() {
    if (root.PCG_QOL && typeof root.PCG_QOL.readSave === "function") {
      return root.PCG_QOL.readSave();
    }
    try {
      const raw = root.localStorage?.getItem("gachamon-save-v1");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function snapshotSave(saveState) {
    if (!saveState || typeof saveState !== "object") return null;
    const monsMap = new Map();
    const mons = Array.isArray(saveState.mons) ? saveState.mons : [];
    for (const m of mons) {
      if (!m || m.uid == null) continue;
      monsMap.set(String(m.uid), {
        uid: String(m.uid),
        id: Number(m.id) || 0,
        level: Math.max(1, Math.floor(+m.level || 1)),
        xp: Math.max(0, Math.floor(+m.xp || 0)),
        rank: Math.min(5, Math.max(0, Math.floor(+m.rank || 0)))
      });
    }
    const teamUids = Array.isArray(saveState.team) ? saveState.team.map((u) => String(u)) : [];
    const trainerKey = `${saveState.trainer?.id || ""}:${saveState.trainer?.since || ""}`;
    return {
      ts: Date.now(),
      trainerKey,
      money: Math.max(0, Math.floor(+saveState.money || 0)),
      battles: Math.max(0, Math.floor(+saveState.stats?.battles || 0)),
      regionMult: activeEconomyRegionMult(saveState),
      monsMap,
      teamUids
    };
  }

  function resetStats() {
    prevSample = null;
    events = [];
    sessionStartTs = Date.now();
    pollOnce();
  }

  function pollOnce() {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (!enabled || userClosed) return;
    if (!panelEl || !panelEl.isConnected) {
      mountHud();
    } else {
      dedupHostNodes();
    }
    const saveState = readSave();
    const cur = snapshotSave(saveState);
    if (!cur) {
      renderHud(null);
      return;
    }

    if (!prevSample || prevSample.trainerKey !== cur.trainerKey || cur.battles < prevSample.battles) {
      prevSample = cur;
      events = [];
      sessionStartTs = cur.ts;
      renderHud(cur);
      return;
    }

    const dt = cur.ts - prevSample.ts;
    if (dt >= 500) {
      let xpDelta = 0;
      const perMonXp = new Map();
      for (const [uid, mCur] of cur.monsMap.entries()) {
        const mPrev = prevSample.monsMap.get(uid);
        if (!mPrev) continue;
        const d = computeMonXpDelta(mPrev, mCur, cur.regionMult);
        if (d > 0) {
          xpDelta += d;
          perMonXp.set(uid, d);
        }
      }
      const rawMoneyDelta = cur.money - prevSample.money;
      // Ignore huge negative spends (shopping/casino) so farming Money/min stays informative
      const moneyDelta = rawMoneyDelta > 0 ? rawMoneyDelta : 0;
      const battlesDelta = Math.max(0, cur.battles - prevSample.battles);

      if (xpDelta > 0 || moneyDelta > 0 || battlesDelta > 0) {
        events.push({ ts: cur.ts, xpDelta, moneyDelta, battlesDelta, perMonXp });
      }
      const cutoff = cur.ts - WINDOW_MS;
      while (events.length > 0 && events[0].ts < cutoff) {
        events.shift();
      }
      prevSample = cur;
    }

    renderHud(cur);
  }

  function computeMetrics(cur) {
    const now = cur ? cur.ts : Date.now();
    const firstTs = events.length > 0 ? Math.min(sessionStartTs || events[0].ts, events[0].ts) : sessionStartTs || now;
    const spanMs = Math.max(1000, Math.min(WINDOW_MS, now - firstTs));
    const spanMin = spanMs / 60000;

    let totalXp = 0;
    let totalMoney = 0;
    let totalBattles = 0;
    const monXpSum = new Map();

    for (const ev of events) {
      totalXp += ev.xpDelta;
      totalMoney += ev.moneyDelta;
      totalBattles += ev.battlesDelta;
      for (const [uid, d] of ev.perMonXp.entries()) {
        monXpSum.set(uid, (monXpSum.get(uid) || 0) + d);
      }
    }

    const xpPerMin = totalXp / spanMin;
    const moneyPerMin = totalMoney / spanMin;
    const battlesPerMin = totalBattles / spanMin;

    // Pick lowest-remaining-time (or first active) team mon below Lv100 for Lv100 ETA
    let etaText = "队伍均已满级或等待经验样本…";
    if (cur) {
      let bestTarget = null;
      for (const uid of cur.teamUids) {
        const mon = cur.monsMap.get(uid);
        if (!mon || mon.level >= 100) continue;
        const remXp = computeRemainingXpToMax(mon.level, mon.xp, mon.rank, cur.regionMult);
        const monRate = (monXpSum.get(uid) || 0) / spanMin;
        if (!bestTarget || (monRate > 0 && (!bestTarget.rate || remXp / monRate < bestTarget.remXp / bestTarget.rate))) {
          bestTarget = { mon, remXp, rate: monRate };
        }
      }
      if (bestTarget) {
        const name = resolveMonName(bestTarget.mon.id);
        if (bestTarget.rate > 0) {
          const etaMs = (bestTarget.remXp / bestTarget.rate) * 60000;
          etaText = `${name} Lv.${bestTarget.mon.level}→100: ${fmtEta(etaMs)}`;
        } else {
          etaText = `${name} Lv.${bestTarget.mon.level} (差 ${fmtCompact(bestTarget.remXp)} XP)`;
        }
      }
    }

    return { xpPerMin, moneyPerMin, battlesPerMin, etaText, sampleSec: Math.round(spanMs / 1000) };
  }

  // ---------------------------------------------------------------------------
  // Draggable HUD DOM
  // ---------------------------------------------------------------------------
  let ownStyleEl = null;

  function dedupHostNodes() {
    const doc = root.document;
    if (!doc) return;
    doc.querySelectorAll(`#${PANEL_ID}`).forEach((el) => {
      if (el !== panelEl) el.remove();
    });
  }

  function ensureStyle() {
    if (isContextDead()) {
      teardown();
      return;
    }
    const doc = root.document;
    if (!doc) return;
    if (ownStyleEl && ownStyleEl.isConnected) {
      doc.querySelectorAll(`#${STYLE_ID}`).forEach((el) => {
        if (el !== ownStyleEl) el.remove();
      });
      return;
    }
    doc.querySelectorAll(`#${STYLE_ID}`).forEach((el) => el.remove());
    const st = doc.createElement("style");
    st.id = STYLE_ID;
    st.setAttribute("data-pcg-own", "1");
    st.setAttribute("data-pcg-gen", MY_GEN);
    st.textContent = PACE_CSS;
    (doc.head || doc.documentElement).appendChild(st);
    ownStyleEl = st;
  }

  function clampPosition(el, left, top) {
    const vw = Math.max(240, Number(root.innerWidth) || 1200);
    const vh = Math.max(160, Number(root.innerHeight) || 800);
    const rect = el && typeof el.getBoundingClientRect === "function" ? el.getBoundingClientRect() : null;
    const w = Math.max((el && el.offsetWidth) || 0, (rect && rect.width) || 0, 140);
    const h = Math.max((el && el.offsetHeight) || 0, (rect && rect.height) || 0, 40);
    const pad = 8;
    const maxLeft = Math.max(pad, vw - w - pad);
    const maxTop = Math.max(pad, vh - h - pad);
    return {
      left: Math.round(Math.max(pad, Math.min(maxLeft, left))),
      top: Math.round(Math.max(pad, Math.min(maxTop, top)))
    };
  }

  function clampPanelIntoViewport(el, persist) {
    if (!el || !el.style || !el.style.left || el.style.left === "auto") return;
    const curLeft = parseFloat(el.style.left);
    const curTop = parseFloat(el.style.top);
    if (!Number.isFinite(curLeft) || !Number.isFinite(curTop)) return;
    const clamped = clampPosition(el, curLeft, curTop);
    el.style.left = `${clamped.left}px`;
    el.style.top = `${clamped.top}px`;
    el.style.right = "auto";
    el.style.bottom = "auto";
    if (persist) {
      try {
        root.localStorage?.setItem(POS_STORAGE_KEY, JSON.stringify(clamped));
      } catch (_) {}
    }
  }

  function applySavedPosition(el) {
    try {
      const raw = root.localStorage?.getItem(POS_STORAGE_KEY);
      if (!raw) return;
      const pos = JSON.parse(raw);
      if (Number.isFinite(pos?.left) && Number.isFinite(pos?.top)) {
        const clamped = clampPosition(el, pos.left, pos.top);
        el.style.left = `${clamped.left}px`;
        el.style.top = `${clamped.top}px`;
        el.style.right = "auto";
        el.style.bottom = "auto";
      }
    } catch {
      // Ignore storage error
    }
  }

  function makeDraggable(el, handle) {
    let pending = false;
    let dragging = false;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;
    let lastPos = null;
    let suppressClickUntil = 0;

    function onPointerDown(ev) {
      if (isContextDead()) {
        teardown();
        return;
      }
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      if (ev.target && typeof ev.target.closest === "function" && ev.target.closest("button")) return;
      const rect = typeof el.getBoundingClientRect === "function"
        ? el.getBoundingClientRect()
        : { left: parseFloat(el.style.left) || 8, top: parseFloat(el.style.top) || 8 };
      pending = true;
      dragging = false;
      activePointerId = ev.pointerId != null ? ev.pointerId : null;
      startX = Number(ev.clientX) || 0;
      startY = Number(ev.clientY) || 0;
      origLeft = Number.isFinite(rect.left) ? rect.left : 8;
      origTop = Number.isFinite(rect.top) ? rect.top : 8;
      lastPos = null;
    }

    function onPointerMove(ev) {
      if (!pending && !dragging) return;
      if (isContextDead()) {
        teardown();
        return;
      }
      if (activePointerId != null && ev.pointerId != null && ev.pointerId !== activePointerId) return;
      const dx = (Number(ev.clientX) || 0) - startX;
      const dy = (Number(ev.clientY) || 0) - startY;
      if (!dragging) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        dragging = true;
        el.classList.add("is-dragging");
        try {
          if (activePointerId != null && typeof handle.setPointerCapture === "function") {
            handle.setPointerCapture(activePointerId);
          }
        } catch (_) {}
      }
      const clamped = clampPosition(el, origLeft + dx, origTop + dy);
      lastPos = clamped;
      el.style.left = `${clamped.left}px`;
      el.style.top = `${clamped.top}px`;
      el.style.right = "auto";
      el.style.bottom = "auto";
    }

    function finishDrag(ev) {
      if (!pending && !dragging) return;
      if (activePointerId != null && ev && ev.pointerId != null && ev.pointerId !== activePointerId) return;
      const wasDragging = dragging;
      const capturedId = activePointerId;
      pending = false;
      dragging = false;
      activePointerId = null;
      el.classList.remove("is-dragging");
      try {
        if (capturedId != null && typeof handle.releasePointerCapture === "function") {
          handle.releasePointerCapture(capturedId);
        }
      } catch (_) {}
      if (wasDragging) {
        suppressClickUntil = Date.now() + 250;
        const pos = lastPos || clampPosition(el, parseFloat(el.style.left) || origLeft, parseFloat(el.style.top) || origTop);
        try {
          root.localStorage?.setItem(POS_STORAGE_KEY, JSON.stringify(pos));
        } catch (_) {}
      }
      lastPos = null;
    }

    handle.addEventListener("pointerdown", onPointerDown);
    handle.addEventListener("pointermove", onPointerMove);
    handle.addEventListener("pointerup", finishDrag);
    handle.addEventListener("pointercancel", finishDrag);
    root.addEventListener?.("pointermove", onPointerMove);
    root.addEventListener?.("pointerup", finishDrag);
    root.addEventListener?.("pointercancel", finishDrag);

    return {
      isClickSuppressed: () => Date.now() < suppressClickUntil,
      cleanup: () => {
        try {
          handle.removeEventListener("pointerdown", onPointerDown);
          handle.removeEventListener("pointermove", onPointerMove);
          handle.removeEventListener("pointerup", finishDrag);
          handle.removeEventListener("pointercancel", finishDrag);
          root.removeEventListener?.("pointermove", onPointerMove);
          root.removeEventListener?.("pointerup", finishDrag);
          root.removeEventListener?.("pointercancel", finishDrag);
        } catch (_) {}
      }
    };
  }

  function applyCollapsedState() {
    if (!panelEl) return;
    panelEl.classList.toggle("is-collapsed", collapsed);
    const foldBtn = panelEl.querySelector('[data-act="fold"]');
    if (foldBtn) {
      foldBtn.textContent = collapsed ? "展开" : "收起";
      foldBtn.title = collapsed ? "展开收益速率面板" : "收起面板";
      foldBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
    }
    clampPanelIntoViewport(panelEl, false);
  }

  function setCollapsed(next, persist) {
    collapsed = Boolean(next);
    if (persist !== false) {
      writeSavedCollapsed(collapsed);
    }
    applyCollapsedState();
  }

  function closeHud() {
    userClosed = true;
    enabled = false;
    unmountHud();
    if (root.PCG_QOL && typeof root.PCG_QOL.setPrefs === "function") {
      try {
        root.PCG_QOL.setPrefs({ pacePanel: false });
      } catch (_) {}
    }
  }

  function onWindowResize() {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (panelEl && panelEl.isConnected) {
      clampPanelIntoViewport(panelEl, false);
    }
  }

  function mountHud() {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (userClosed) return;
    const doc = root.document;
    if (!doc || (!doc.body && !doc.documentElement)) return;
    if (panelEl && panelEl.isConnected) {
      dedupHostNodes();
      applyCollapsedState();
      return;
    }
    doc.querySelectorAll(`#${PANEL_ID}`).forEach((el) => el.remove());
    ensureStyle();
    collapsed = readSavedCollapsed();
    panelEl = doc.createElement("div");
    panelEl.id = PANEL_ID;
    panelEl.setAttribute("data-pcg-own", "1");
    panelEl.setAttribute("data-pcg-gen", MY_GEN);
    panelEl.innerHTML = `
      <div class="pcg-ph-head">
        <span class="pcg-ph-title" title="拖动调整位置"><span class="pcg-ph-grip">⠿</span><span>⏱ 收益速率</span></span>
        <span class="pcg-ph-btns">
          <button type="button" class="pcg-ph-btn pcg-ph-btn-reset" data-act="reset" title="重置统计">重置</button>
          <button type="button" class="pcg-ph-btn" data-act="fold" title="展开收益速率面板" aria-expanded="false">展开</button>
          <button type="button" class="pcg-ph-btn pcg-ph-btn-close" data-act="close" title="关闭收益速率浮窗" aria-label="关闭">×</button>
        </span>
      </div>
      <div class="pcg-ph-body">
        <div class="pcg-ph-row"><span class="pcg-ph-k">经验速率</span><span class="pcg-ph-v ok" data-k="xp">0 /分</span></div>
        <div class="pcg-ph-row"><span class="pcg-ph-k">金钱速率</span><span class="pcg-ph-v gold" data-k="money">0 ₽/分</span></div>
        <div class="pcg-ph-row"><span class="pcg-ph-k">战斗速率</span><span class="pcg-ph-v" data-k="battles">0.0 场/分</span></div>
        <div class="pcg-ph-eta" data-k="eta">等待存档变化…</div>
      </div>
    `;
    (doc.body || doc.documentElement).appendChild(panelEl);
    applyCollapsedState();
    applySavedPosition(panelEl);
    const head = panelEl.querySelector(".pcg-ph-head");
    const dragCtrl = makeDraggable(panelEl, head);
    dragCleanup = dragCtrl.cleanup;

    panelEl.querySelector('[data-act="reset"]').addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (isContextDead()) {
        teardown();
        return;
      }
      resetStats();
    });
    panelEl.querySelector('[data-act="fold"]').addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (isContextDead()) {
        teardown();
        return;
      }
      setCollapsed(!collapsed, true);
    });
    panelEl.querySelector('[data-act="close"]').addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (isContextDead()) {
        teardown();
        return;
      }
      closeHud();
    });
  }

  function unmountHud() {
    if (pollTimer) {
      pollTimer();
      pollTimer = 0;
    }
    if (typeof dragCleanup === "function") {
      try {
        dragCleanup();
      } catch (_) {}
      dragCleanup = null;
    }
    const superseded = isSuperseded();
    const doc = root.document;
    if (superseded) {
      if (panelEl && panelEl.getAttribute?.("data-pcg-gen") === MY_GEN) {
        panelEl.remove();
      }
      if (ownStyleEl && ownStyleEl.getAttribute?.("data-pcg-gen") === MY_GEN) {
        ownStyleEl.remove();
      }
      doc?.querySelectorAll?.(`#${PANEL_ID}[data-pcg-gen="${MY_GEN}"], #${STYLE_ID}[data-pcg-gen="${MY_GEN}"]`)?.forEach((el) => el.remove());
    } else {
      doc?.querySelectorAll?.(`#${PANEL_ID}`)?.forEach((el) => el.remove());
      doc?.querySelectorAll?.(`#${STYLE_ID}`)?.forEach((el) => el.remove());
    }
    panelEl = null;
    ownStyleEl = null;
    prevSample = null;
    events = [];
  }

  function renderHud(cur) {
    if (isContextDead()) {
      teardown();
      return;
    }
    if (!enabled || userClosed || !panelEl) return;
    const m = computeMetrics(cur);
    const xpEl = panelEl.querySelector('[data-k="xp"]');
    const moneyEl = panelEl.querySelector('[data-k="money"]');
    const batEl = panelEl.querySelector('[data-k="battles"]');
    const etaEl = panelEl.querySelector('[data-k="eta"]');
    if (xpEl) xpEl.textContent = `${fmtCompact(m.xpPerMin)} /分`;
    if (moneyEl) moneyEl.textContent = `${fmtCompact(m.moneyPerMin)} ₽/分`;
    if (batEl) batEl.textContent = `${m.battlesPerMin.toFixed(1)} 场/分`;
    if (etaEl) {
      etaEl.textContent = m.etaText;
      etaEl.title = m.etaText;
    }
  }

  function setEnabled(next) {
    if (isContextDead() && next) {
      teardown();
      return;
    }
    const flag = Boolean(next);
    if (flag) {
      userClosed = false;
    }
    if (flag === enabled) return;
    enabled = flag;
    if (enabled) {
      mountHud();
      resetStats();
      pollTimer = root.PCG_QOL.pollUI(pollOnce, POLL_INTERVAL_MS);
    } else {
      unmountHud();
    }
  }

  let unsubPrefs = null;

  function teardown() {
    if (disposed) return;
    disposed = true;
    if (genObs) {
      try {
        genObs.disconnect();
      } catch (_) {}
      genObs = null;
    }
    try {
      root.removeEventListener?.("resize", onWindowResize);
    } catch (_) {}
    try {
      if (typeof unsubPrefs === "function") unsubPrefs();
    } catch (_) {}
    unsubPrefs = null;
    enabled = false;
    unmountHud();
  }

  root.__PCG_PACE_TEARDOWN__ = teardown;

  function init() {
    claimGeneration();
    const docEl = root.document && root.document.documentElement;
    if (docEl && typeof MutationObserver === "function") {
      try {
        genObs = new MutationObserver(() => {
          if (isContextDead()) teardown();
        });
        genObs.observe(docEl, { attributes: true, attributeFilter: [GEN_ATTR_NAME] });
      } catch (_) {}
    }
    try {
      root.addEventListener?.("resize", onWindowResize);
    } catch (_) {}
    const q = root.PCG_QOL;
    if (q) {
      unsubPrefs = q.onPrefsChange((prefs, changedKeys) => {
        if (isContextDead()) {
          teardown();
          return;
        }
        if (changedKeys && !changedKeys.includes("pacePanel")) return;
        setEnabled(Boolean(prefs && prefs.pacePanel));
      });
      q.ready().then((prefs) => {
        if (isContextDead()) {
          teardown();
          return;
        }
        if (!userClosed) {
          setEnabled(Boolean(prefs && prefs.pacePanel));
        }
      });
    }
  }

  init();

  root.PCG_QOL_PACE = {
    __initialized: true,
    setEnabled,
    setCollapsed,
    close: closeHud,
    resetStats,
    isEnabled: () => enabled,
    isCollapsed: () => collapsed,
    getGen: () => MY_GEN,
    xpForNextLevel,
    computeRemainingXpToMax,
    destroy: teardown
  };
})(typeof window !== "undefined" ? window : globalThis);
