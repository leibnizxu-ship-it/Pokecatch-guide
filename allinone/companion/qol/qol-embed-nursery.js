/* Poke'Catch Unified MV3 — Pension / Nursery Screen Interactive Page Embed (#screen-pension)
 * Mounts open Shadow DOM host `#pcg-embed-nursery` (data-pcg-own="1", data-pcg-nursery-gen)
 * strictly as a direct child of `#screen-pension` OUTSIDE any `a.UI.morph` container:
 *   - Before `#pen-root` if present, else between `.pen-panel` and `#pen-pc`
 *   - 100% immune to `a.UI.morph` on `#pen-root` / `#pen-eggs` / `#pen-res`
 *   - 100% immune to `.pc-sticky` reparenting inside `#pen-pc`
 *   - Cross-reload generation takeover (`document.documentElement.dataset.pcgNurseryGen`) +
 *     dead-context self-teardown (`!chrome.runtime?.id`) + document-wide host deduplication
 *   - Keeps legacy fixed bottom-right `#pcc-egg-shiny-queue` hidden whenever `pageEmbeds` is on
 *   - Defaults to COLLAPSED (`默认收起`) unless user saved preference explicitly expands it
 * Controlled by `PCG_QOL.getPref("pageEmbeds") !== false`. Strictly read-only on game save.
 */
/* global chrome */

(function (root) {
  "use strict";

  const HAD_CHROME_RUNTIME = (() => {
    try {
      return typeof chrome !== "undefined" && Boolean(chrome && chrome.runtime && chrome.runtime.id);
    } catch {
      return false;
    }
  })();

  function isRuntimeInvalidated() {
    try {
      if (typeof chrome !== "undefined" && chrome && chrome.runtime) {
        return !chrome.runtime.id;
      }
    } catch {
      return true;
    }
    return HAD_CHROME_RUNTIME;
  }

  if (isRuntimeInvalidated()) {
    return;
  }

  try {
    if (typeof root.__PCG_EMBED_NURSERY_TEARDOWN__ === "function") {
      root.__PCG_EMBED_NURSERY_TEARDOWN__();
    }
  } catch {}

  const doc = root.document;
  if (!doc) return;

  const HOST_ID = "pcg-embed-nursery";
  const PAGE_STYLE_ID = "pcg-embed-nursery-page-style";
  const LEGACY_QUEUE_ID = "pcc-egg-shiny-queue";
  const FOLD_KEY = "pcg_nursery_embed_fold_v1";
  const BERRY_PREVIEW_KEY = "pcg_nursery_berry_preview_v1";
  const MUTEX_OWNER = "embed-nursery-action";
  const FORECAST_COUNT = 12;
  const FORECAST_SCAN = 20000;
  const MY_GEN = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

  function getDocGen() {
    const el = doc.documentElement;
    if (!el) return "";
    if (el.dataset && typeof el.dataset.pcgNurseryGen === "string") return el.dataset.pcgNurseryGen;
    if (typeof el.getAttribute === "function") return el.getAttribute("data-pcg-nursery-gen") || "";
    return "";
  }

  function setDocGen(gen) {
    const el = doc.documentElement;
    if (!el) return;
    if (el.dataset) el.dataset.pcgNurseryGen = gen;
    if (typeof el.getAttribute === "function" && typeof el.setAttribute === "function") {
      if (el.getAttribute("data-pcg-nursery-gen") !== gen) {
        el.setAttribute("data-pcg-nursery-gen", gen);
      }
    }
  }

  function getNodeGen(node) {
    if (!node) return "";
    if (node.dataset && typeof node.dataset.pcgNurseryGen === "string") return node.dataset.pcgNurseryGen;
    if (typeof node.getAttribute === "function") return node.getAttribute("data-pcg-nursery-gen") || "";
    return "";
  }

  function stampNodeGen(node) {
    if (!node) return;
    if (node.dataset) node.dataset.pcgNurseryGen = MY_GEN;
    if (typeof node.getAttribute === "function" && typeof node.setAttribute === "function") {
      if (node.getAttribute("data-pcg-nursery-gen") !== MY_GEN) {
        node.setAttribute("data-pcg-nursery-gen", MY_GEN);
      }
    }
  }

  // Immediately claim generation ownership so any pre-reload isolated world self-tears-down
  setDocGen(MY_GEN);

  const UI_FONT_FAMILY =
    (root.PCG_QOL && root.PCG_QOL.UI_FONT_FAMILY) ||
    "'Plus Jakarta Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";

  // ---------------------------------------------------------------------------
  // 1. Persisted Local UI State & Singleton Generation Guards
  // ---------------------------------------------------------------------------
  function readStorageFlag(key, fallback) {
    try {
      const v = root.localStorage && root.localStorage.getItem(key);
      if (v === "1") return true;
      if (v === "0") return false;
    } catch {
      // Ignore storage access errors
    }
    return fallback;
  }

  function writeStorageFlag(key, val) {
    try {
      if (root.localStorage) root.localStorage.setItem(key, val ? "1" : "0");
    } catch {
      // Ignore storage access errors
    }
  }

  let isDestroyed = false;
  let enabled = false;
  // Default to COLLAPSED (收起) unless saved user preference explicitly says expanded ("0")
  let folded = readStorageFlag(FOLD_KEY, true);
  let berryPreview = readStorageFlag(BERRY_PREVIEW_KEY, true);

  let host = null;
  let shadow = null;
  let pageStyleEl = null;
  let lastRenderKey = "";
  let toastTimer = 0;
  let tickTimer = 0;
  let rafId = 0;
  let quickRefreshTimers = [];
  let hlRestoreTimer = 0;
  let hlTargetEl = null;
  let hlPrevStyle = null;
  let unsubPrefs = null;
  let domReadyBound = false;

  let bootObs = null;
  let docAttrObs = null;
  let screenObs = null;
  let screenChildObs = null;
  let observedScreenEl = null;
  let pensionClickEl = null;

  function isTakenOver() {
    const cur = getDocGen();
    return Boolean(cur && cur !== MY_GEN);
  }

  function isSupersededOrDead() {
    if (isDestroyed) return true;
    if (isRuntimeInvalidated()) return true;
    const cur = getDocGen();
    if (cur && cur !== MY_GEN) return true;
    return false;
  }

  function checkAliveOrTeardown() {
    if (isSupersededOrDead()) {
      teardown();
      return false;
    }
    return true;
  }

  function dedupeById(id, keepEl) {
    try {
      const nodes = doc.querySelectorAll(`#${id}`);
      for (const n of nodes) {
        if (n !== keepEl) n.remove();
      }
    } catch {}
  }

  function dedupeNurseryHosts() {
    dedupeById(HOST_ID, host);
    dedupeById(PAGE_STYLE_ID, pageStyleEl);
    try {
      const stamped = doc.querySelectorAll("[data-pcg-nursery-gen]");
      for (const n of stamped) {
        if (n === doc.documentElement || n === host || n === pageStyleEl) continue;
        if (getNodeGen(n) !== MY_GEN) {
          n.remove();
        }
      }
    } catch {}
  }

  function ensureLegacyHideStyle() {
    if (!enabled || isSupersededOrDead()) return;
    if (pageStyleEl && pageStyleEl.isConnected) {
      dedupeById(PAGE_STYLE_ID, pageStyleEl);
      return;
    }
    const parent = doc.head || doc.documentElement || doc.body;
    if (!parent) return;
    dedupeById(PAGE_STYLE_ID, null);
    const st = doc.createElement("style");
    st.id = PAGE_STYLE_ID;
    st.setAttribute("data-pcg-own", "1");
    stampNodeGen(st);
    st.textContent = `#${LEGACY_QUEUE_ID}{display:none!important;}`;
    parent.appendChild(st);
    pageStyleEl = st;
  }

  function removeLegacyHideStyle(onlyOwn) {
    if (pageStyleEl) {
      try { pageStyleEl.remove(); } catch {}
      pageStyleEl = null;
    }
    try {
      const nodes = doc.querySelectorAll(`#${PAGE_STYLE_ID}`);
      for (const n of nodes) {
        if (!onlyOwn || getNodeGen(n) === MY_GEN) n.remove();
      }
    } catch {}
  }

  function hideLegacyShinyQueue() {
    if (!enabled || isSupersededOrDead()) return;
    ensureLegacyHideStyle();
    try {
      const nodes = doc.querySelectorAll(`#${LEGACY_QUEUE_ID}`);
      for (const n of nodes) {
        if (!n.hidden) n.hidden = true;
      }
    } catch {}
  }

  function isLightTheme() {
    const el = doc.documentElement;
    if (!el) return false;
    if (el.dataset && typeof el.dataset.theme === "string") {
      return el.dataset.theme === "light";
    }
    return typeof el.getAttribute === "function" && el.getAttribute("data-theme") === "light";
  }

  // Memoization for expensive PRNG scans so 1s countdown ticks are O(1)
  let forecastCache = { key: "", fc: null, normalNextNoBerry: null, normalNextBerry: null };

  // ---------------------------------------------------------------------------
  // 2. Shadow DOM Styles (Dark Default + :host([data-theme="light"]))
  // ---------------------------------------------------------------------------
  const SHADOW_CSS = `
:host {
  all: initial;
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  margin: 10px 0 12px;
  font-family: ${UI_FONT_FAMILY};
  color-scheme: dark;
  --pn-bg: linear-gradient(180deg, rgba(24, 30, 45, 0.97), rgba(18, 23, 35, 0.98));
  --pn-border: rgba(118, 140, 184, 0.28);
  --pn-shadow: 0 8px 24px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  --pn-ink: #eef2ff;
  --pn-sub: #a8b5cf;
  --pn-muted: #7e8ca8;
  --pn-head-bg: rgba(255, 255, 255, 0.03);
  --pn-divider: rgba(118, 140, 184, 0.2);
  --pn-card: rgba(31, 39, 58, 0.88);
  --pn-card-hover: rgba(41, 51, 74, 0.96);
  --pn-card-border: rgba(126, 148, 192, 0.24);
  --pn-pill-bg: rgba(148, 163, 184, 0.14);
  --pn-pill-border: rgba(148, 163, 184, 0.26);
  --pn-btn-bg: rgba(51, 65, 94, 0.72);
  --pn-btn-hover: rgba(66, 84, 120, 0.92);
  --pn-btn-border: rgba(148, 163, 184, 0.32);
  --pn-gold: #fbbf24;
  --pn-gold-ink: #fef3c7;
  --pn-gold-bg: linear-gradient(135deg, rgba(245, 158, 11, 0.24), rgba(251, 191, 36, 0.09) 55%, rgba(36, 33, 24, 0.92));
  --pn-gold-border: rgba(251, 191, 36, 0.82);
  --pn-gold-glow: 0 0 18px rgba(251, 191, 36, 0.24), inset 0 1px 0 rgba(254, 243, 199, 0.24);
  --pn-gold-pill-bg: rgba(245, 158, 11, 0.24);
  --pn-gold-pill-border: rgba(251, 191, 36, 0.56);
  --pn-green: #34d399;
  --pn-green-bg: rgba(16, 185, 129, 0.18);
  --pn-green-border: rgba(52, 211, 153, 0.48);
  --pn-berry: #a5b4fc;
  --pn-berry-strong: #818cf8;
  --pn-berry-bg: rgba(99, 102, 241, 0.2);
  --pn-berry-border: rgba(129, 140, 248, 0.52);
  --pn-cloud: #93c5fd;
  --pn-cloud-bg: rgba(59, 130, 246, 0.16);
  --pn-cloud-border: rgba(96, 165, 250, 0.4);
  --pn-warn: #fca5a5;
  --pn-warn-bg: rgba(239, 68, 68, 0.14);
  --pn-warn-border: rgba(248, 113, 113, 0.38);
  --pn-bar-bg: rgba(148, 163, 184, 0.18);
  --pn-toast-bg: rgba(15, 23, 42, 0.94);
  --pn-toast-border: rgba(251, 191, 36, 0.52);
}

:host([data-theme="light"]) {
  color-scheme: light;
  --pn-bg: rgba(255, 255, 255, 0.97);
  --pn-border: #dce4ef;
  --pn-shadow: 0 8px 24px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(15, 23, 42, 0.04);
  --pn-ink: #161e2e;
  --pn-sub: #4a586e;
  --pn-muted: #6c7a90;
  --pn-head-bg: #f8fafd;
  --pn-divider: #e4eaf3;
  --pn-card: #f6f8fc;
  --pn-card-hover: #edf2f9;
  --pn-card-border: #dce4ef;
  --pn-pill-bg: #eef2f7;
  --pn-pill-border: #d5dfec;
  --pn-btn-bg: #eef2f8;
  --pn-btn-hover: #e1e8f3;
  --pn-btn-border: #cbd6e6;
  --pn-gold: #b45309;
  --pn-gold-ink: #78350f;
  --pn-gold-bg: linear-gradient(135deg, #fffbeb, #fef3c7 58%, #fff8dc);
  --pn-gold-border: #f59e0b;
  --pn-gold-glow: 0 4px 16px rgba(245, 158, 11, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.85);
  --pn-gold-pill-bg: rgba(245, 158, 11, 0.16);
  --pn-gold-pill-border: rgba(217, 119, 6, 0.45);
  --pn-green: #15803d;
  --pn-green-bg: rgba(21, 128, 61, 0.11);
  --pn-green-border: rgba(21, 128, 61, 0.36);
  --pn-berry: #4338ca;
  --pn-berry-strong: #4f46e5;
  --pn-berry-bg: rgba(79, 70, 229, 0.11);
  --pn-berry-border: rgba(79, 70, 229, 0.36);
  --pn-cloud: #1d4ed8;
  --pn-cloud-bg: rgba(37, 99, 235, 0.1);
  --pn-cloud-border: rgba(37, 99, 235, 0.32);
  --pn-warn: #b91c1c;
  --pn-warn-bg: rgba(220, 38, 38, 0.08);
  --pn-warn-border: rgba(220, 38, 38, 0.28);
  --pn-bar-bg: #e2e8f0;
  --pn-toast-bg: rgba(255, 255, 255, 0.98);
  --pn-toast-border: #f59e0b;
}

:host([hidden]), [hidden] { display: none !important; }
*, *::before, *::after { box-sizing: border-box; }

.pn-wrap {
  position: relative;
  width: 100%;
  max-width: 100%;
  container-type: inline-size;
  border-radius: 14px;
  background: var(--pn-bg);
  border: 1px solid var(--pn-border);
  box-shadow: var(--pn-shadow);
  color: var(--pn-ink);
  font-size: 13.5px;
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
}

/* Header */
.pn-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 10px;
  padding: 10px 14px;
  background: var(--pn-head-bg);
  border-bottom: 1px solid var(--pn-divider);
}
.pn-wrap.is-folded .pn-head {
  border-bottom: 0;
}
.pn-head-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  min-width: 0;
}
.pn-title {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.01em;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.pn-head-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}

.pn-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.3;
  background: var(--pn-pill-bg);
  border: 1px solid var(--pn-pill-border);
  color: var(--pn-sub);
  white-space: nowrap;
}
.pn-pill.is-gold {
  background: var(--pn-gold-pill-bg);
  border-color: var(--pn-gold-pill-border);
  color: var(--pn-gold);
}
.pn-pill.is-green {
  background: var(--pn-green-bg);
  border-color: var(--pn-green-border);
  color: var(--pn-green);
}
.pn-pill.is-berry {
  background: var(--pn-berry-bg);
  border-color: var(--pn-berry-border);
  color: var(--pn-berry);
}
.pn-pill.is-cloud {
  background: var(--pn-cloud-bg);
  border-color: var(--pn-cloud-border);
  color: var(--pn-cloud);
}
.pn-pill.is-warn {
  background: var(--pn-warn-bg);
  border-color: var(--pn-warn-border);
  color: var(--pn-warn);
}

.pn-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 5px 11px;
  border-radius: 8px;
  border: 1px solid var(--pn-btn-border);
  background: var(--pn-btn-bg);
  color: var(--pn-ink);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.25;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s, border-color 0.14s, transform 0.1s, opacity 0.14s;
}
.pn-btn:hover:not(:disabled) {
  background: var(--pn-btn-hover);
}
.pn-btn:active:not(:disabled) {
  transform: translateY(0.5px);
}
.pn-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.pn-btn.is-berry-on {
  background: var(--pn-berry-bg);
  border-color: var(--pn-berry-border);
  color: var(--pn-berry);
}
.pn-btn.is-feed {
  background: linear-gradient(135deg, rgba(99, 102, 241, 0.28), rgba(139, 92, 246, 0.22));
  border-color: var(--pn-berry-border);
  color: var(--pn-ink);
}
:host([data-theme="light"]) .pn-btn.is-feed {
  background: linear-gradient(135deg, #eef2ff, #e0e7ff);
  color: #3730a3;
}
.pn-btn.is-feed:hover:not(:disabled) {
  border-color: var(--pn-berry-strong);
  filter: brightness(1.06);
}
.pn-btn.is-hatch {
  background: var(--pn-green-bg);
  border-color: var(--pn-green-border);
  color: var(--pn-green);
  padding: 4px 10px;
  font-size: 13px;
}
.pn-btn.is-hatch:hover:not(:disabled) {
  filter: brightness(1.1);
}
.pn-btn.is-clear {
  padding: 3px 9px;
  font-size: 13px;
  color: var(--pn-warn);
  border-color: var(--pn-warn-border);
  background: var(--pn-warn-bg);
}

/* Body & Sections */
.pn-body {
  padding: 12px 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 13px;
}
.pn-sec {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.pn-sec-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.pn-sec-title {
  font-size: 14.5px;
  font-weight: 800;
  color: var(--pn-ink);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.pn-sec-sub {
  font-size: 12.5px;
  color: var(--pn-sub);
}

/* Section A: Stored Eggs (Top Priority) */
.pn-egg-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr));
  gap: 9px;
}
.pn-egg-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 12px;
  border-radius: 11px;
  background: var(--pn-card);
  border: 1px solid var(--pn-card-border);
  cursor: pointer;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  transition: transform 0.14s, border-color 0.14s, background 0.14s, box-shadow 0.14s;
}
.pn-egg-card:hover {
  background: var(--pn-card-hover);
  transform: translateY(-1px);
}
.pn-egg-card.is-shiny {
  background: var(--pn-gold-bg);
  border: 1.5px solid var(--pn-gold-border);
  box-shadow: var(--pn-gold-glow);
}
.pn-egg-card.is-shiny:hover {
  box-shadow: 0 0 22px rgba(251, 191, 36, 0.36), inset 0 1px 0 rgba(254, 243, 199, 0.35);
}
.pn-egg-card.is-cloud {
  border-color: var(--pn-cloud-border);
}
.pn-egg-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.pn-egg-k {
  font-size: 12.5px;
  font-weight: 800;
  color: var(--pn-sub);
}
.pn-egg-card.is-shiny .pn-egg-k {
  color: var(--pn-gold);
}
.pn-egg-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
  line-height: 1.25;
  white-space: nowrap;
}
.pn-egg-badge.is-shiny {
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
  color: #1f1300;
  box-shadow: 0 1px 6px rgba(245, 158, 11, 0.45);
}
.pn-egg-badge.is-normal {
  background: var(--pn-pill-bg);
  border: 1px solid var(--pn-pill-border);
  color: var(--pn-muted);
}
.pn-egg-badge.is-cloud {
  background: var(--pn-cloud-bg);
  border: 1px solid var(--pn-cloud-border);
  color: var(--pn-cloud);
}
.pn-egg-mid {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}
.pn-spr-box {
  width: 46px;
  height: 46px;
  flex: none;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(148, 163, 184, 0.1);
  position: relative;
}
.pn-egg-card.is-shiny .pn-spr-box {
  background: radial-gradient(circle, rgba(251, 191, 36, 0.34), rgba(251, 191, 36, 0.06) 70%);
}
.pn-spr {
  width: 44px;
  height: 44px;
  object-fit: contain;
  image-rendering: pixelated;
  user-select: none;
}
.pn-spr-fb {
  font-size: 24px;
  line-height: 1;
}
.pn-egg-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.pn-egg-name {
  font-size: 14px;
  font-weight: 800;
  color: var(--pn-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pn-egg-meta {
  font-size: 12px;
  color: var(--pn-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pn-egg-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.pn-chip {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
  background: var(--pn-pill-bg);
  border: 1px solid var(--pn-pill-border);
  color: var(--pn-sub);
  white-space: nowrap;
}
.pn-chip.is-dup {
  color: var(--pn-gold);
  background: var(--pn-gold-pill-bg);
  border-color: var(--pn-gold-pill-border);
}
.pn-chip.is-bx {
  color: var(--pn-berry);
  background: var(--pn-berry-bg);
  border-color: var(--pn-berry-border);
}
.pn-egg-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding-top: 6px;
  border-top: 1px dashed var(--pn-divider);
}
.pn-cd {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--pn-sub);
}
.pn-ready-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12.5px;
  font-weight: 800;
  color: var(--pn-green);
}

.pn-empty {
  padding: 11px 13px;
  border-radius: 10px;
  background: var(--pn-card);
  border: 1px dashed var(--pn-card-border);
  color: var(--pn-muted);
  font-size: 13px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.pn-gifts-note {
  font-size: 12.5px;
  color: var(--pn-sub);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

/* Section B: Milestones + Berry Bar + Residents */
.pn-mile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}
.pn-kpi {
  padding: 10px 13px;
  border-radius: 10px;
  background: var(--pn-card);
  border: 1px solid var(--pn-card-border);
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}
.pn-kpi.is-shiny-parent {
  border-color: var(--pn-gold-pill-border);
}
.pn-kpi-label {
  font-size: 13px;
  font-weight: 700;
  color: var(--pn-sub);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.pn-kpi.is-shiny-parent .pn-kpi-label {
  color: var(--pn-gold);
}
.pn-kpi-main {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}
.pn-kpi-num {
  font-size: 18px;
  font-weight: 800;
  color: var(--pn-ink);
}
.pn-kpi-k {
  font-size: 13px;
  font-weight: 700;
  color: var(--pn-sub);
}
.pn-kpi-sub {
  font-size: 12px;
  color: var(--pn-muted);
}

.pn-berry-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 10px;
  padding: 9px 12px;
  border-radius: 10px;
  background: var(--pn-card);
  border: 1px solid var(--pn-card-border);
}
.pn-berry-info {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--pn-ink);
}
.pn-berry-icon {
  width: 20px;
  height: 20px;
  object-fit: contain;
  image-rendering: pixelated;
  vertical-align: middle;
}
.pn-pips {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.pn-pip {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  background: var(--pn-bar-bg);
  border: 1px solid var(--pn-pill-border);
}
.pn-pip.is-on {
  background: var(--pn-berry-strong);
  border-color: var(--pn-berry);
  box-shadow: 0 0 6px rgba(129, 140, 248, 0.55);
}
.pn-berry-acts {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.pn-res-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.pn-res-label {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--pn-muted);
  margin-right: 2px;
}
.pn-res-chip {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px 3px 6px;
  border-radius: 999px;
  border: 1px solid var(--pn-card-border);
  background: var(--pn-card);
  color: var(--pn-ink);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  max-width: 100%;
  transition: background 0.14s, border-color 0.14s;
}
.pn-res-chip:hover {
  background: var(--pn-card-hover);
  border-color: var(--pn-berry-border);
}
.pn-res-chip.is-shiny {
  border-color: var(--pn-gold-pill-border);
}
.pn-res-chip.is-blocked {
  opacity: 0.72;
  border-style: dashed;
}
.pn-res-chip img {
  width: 20px;
  height: 20px;
  object-fit: contain;
  image-rendering: pixelated;
}
.pn-res-tag {
  font-size: 12px;
  font-weight: 700;
  color: var(--pn-muted);
}
.pn-res-chip.is-shiny .pn-res-star {
  color: var(--pn-gold);
}

/* Section C: 12-Egg Forecast Grid */
.pn-q-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 7px;
}
.pn-q-cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 6px 9px;
  border-radius: 10px;
  background: var(--pn-card);
  border: 1px solid var(--pn-card-border);
  text-align: center;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  transition: transform 0.12s, border-color 0.12s, background 0.12s;
}
.pn-q-cell.is-clickable {
  cursor: pointer;
}
.pn-q-cell.is-clickable:hover {
  background: var(--pn-card-hover);
  transform: translateY(-1px);
}
.pn-q-cell.is-hit-gold {
  background: var(--pn-gold-bg);
  border: 1.5px solid var(--pn-gold-border);
  box-shadow: 0 0 12px rgba(251, 191, 36, 0.22);
}
.pn-q-cell.is-hit-berry {
  background: linear-gradient(150deg, rgba(99, 102, 241, 0.22), rgba(251, 191, 36, 0.1) 70%, rgba(30, 36, 56, 0.9));
  border: 1.5px solid var(--pn-berry-border);
  box-shadow: 0 0 10px rgba(129, 140, 248, 0.22);
}
:host([data-theme="light"]) .pn-q-cell.is-hit-berry {
  background: linear-gradient(150deg, #eef2ff, #fffbeb 75%);
}
.pn-q-cell.is-potential {
  border-style: dashed;
  border-color: var(--pn-gold-pill-border);
}
.pn-q-cell.is-dim-berry {
  border-style: dashed;
  border-color: var(--pn-berry-border);
  opacity: 0.78;
}
.pn-q-top {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 2px 4px;
  font-size: 12px;
  font-weight: 800;
  color: var(--pn-sub);
}
.pn-q-cell.is-hit-gold .pn-q-top {
  color: var(--pn-gold);
}
.pn-q-cov {
  font-size: 12px;
  font-weight: 800;
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--pn-berry-bg);
  border: 1px solid var(--pn-berry-border);
  color: var(--pn-berry);
  white-space: nowrap;
}
.pn-q-spr {
  width: 38px;
  height: 38px;
  object-fit: contain;
  image-rendering: pixelated;
  user-select: none;
}
.pn-q-spr-fb {
  width: 38px;
  height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  opacity: 0.7;
}
.pn-q-sp {
  max-width: 100%;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--pn-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pn-q-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 6px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
  line-height: 1.2;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pn-q-badge.t-nat {
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
  color: #1f1300;
}
.pn-q-badge.t-sp {
  background: var(--pn-gold-pill-bg);
  border: 1px solid var(--pn-gold-pill-border);
  color: var(--pn-gold);
}
.pn-q-badge.t-berry {
  background: var(--pn-berry-bg);
  border: 1px solid var(--pn-berry-border);
  color: var(--pn-berry);
}
.pn-q-badge.t-norm {
  color: var(--pn-muted);
  font-weight: 600;
}
.pn-q-badge.is-muted {
  opacity: 0.62;
}

/* Inline Toast */
.pn-toast {
  position: absolute;
  right: 12px;
  top: 48px;
  z-index: 5;
  padding: 6px 13px;
  border-radius: 999px;
  background: var(--pn-toast-bg);
  border: 1px solid var(--pn-toast-border);
  color: var(--pn-ink);
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
  pointer-events: none;
}

@container (max-width: 820px) {
  .pn-q-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
@container (max-width: 560px) {
  .pn-mile-grid {
    grid-template-columns: 1fr;
  }
  .pn-q-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .pn-egg-grid {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 175px), 1fr));
  }
}
@container (max-width: 400px) {
  .pn-q-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 900px) {
  .pn-q-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
@media (max-width: 600px) {
  .pn-mile-grid {
    grid-template-columns: 1fr;
  }
  .pn-q-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .pn-egg-grid {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 175px), 1fr));
  }
}
@media (max-width: 420px) {
  .pn-q-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
`;

  // ---------------------------------------------------------------------------
  // 3. Utility & Save Helpers
  // ---------------------------------------------------------------------------
  function esc(raw) {
    if (root.PCG_QOL && typeof root.PCG_QOL.escHtml === "function") {
      return root.PCG_QOL.escHtml(raw);
    }
    return String(raw == null ? "" : raw)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cssEsc(v) {
    const s = String(v == null ? "" : v);
    if (root.CSS && typeof root.CSS.escape === "function") return root.CSS.escape(s);
    return s.replace(/["\\]/g, "\\$&");
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function fmtCountdown(ms) {
    const clamped = Math.max(0, Number(ms) || 0);
    if (clamped <= 0) return "即将完成";
    const totalSec = Math.ceil(clamped / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (d > 0) return `${d}天 ${h}h ${pad2(m)}m`;
    if (h > 0) return `${h}h ${pad2(m)}m ${pad2(s)}s`;
    if (m > 0) return `${m}m ${pad2(s)}s`;
    return `${s}s`;
  }

  function fmtCompactSpan(ms) {
    const clamped = Math.max(0, Number(ms) || 0);
    if (clamped <= 0) return "马上";
    const totalMin = Math.ceil(clamped / 60000);
    const d = Math.floor(totalMin / 1440);
    const h = Math.floor((totalMin % 1440) / 60);
    const m = totalMin % 60;
    if (d > 0) return `${d}天${h ? h + "小时" : ""}`;
    if (h > 0) return `${h}小时${m ? pad2(m) + "分" : ""}`;
    return `${m}分`;
  }

  function fmtRate(p) {
    if (!(p > 0)) return "0%";
    const inv = Math.round(1 / p);
    const pct = p >= 0.1
      ? (p * 100).toFixed(1).replace(/\.0$/, "")
      : (p * 100).toFixed(2).replace(/0$/, "").replace(/\.0$/, "");
    return `1/${inv} (${pct}%)`;
  }

  function readSave() {
    try {
      if (root.PCC && root.PCC.save && typeof root.PCC.save.read === "function") {
        return root.PCC.save.read();
      }
    } catch {
      // Fallback below
    }
    if (root.PCG_QOL && typeof root.PCG_QOL.readSave === "function") {
      return root.PCG_QOL.readSave();
    }
    return null;
  }

  function nowMs() {
    if (root.PCC && typeof root.PCC.now === "function") return root.PCC.now();
    return Date.now();
  }

  function spriteUrl(id, shiny) {
    if (id == null) return "";
    if (root.PCC && root.PCC.ui && typeof root.PCC.ui.sprite === "function") {
      return root.PCC.ui.sprite(id, !!shiny);
    }
    return "";
  }

  function itemSpriteUrl(key) {
    if (!key) return "";
    if (root.PCC && root.PCC.ui && typeof root.PCC.ui.itemSprite === "function") {
      return root.PCC.ui.itemSprite(key);
    }
    return "";
  }

  function speciesName(id) {
    if (id == null) return "未知";
    if (root.PCC && root.PCC.dex && typeof root.PCC.dex.name === "function") {
      return root.PCC.dex.name(id);
    }
    return "#" + id;
  }

  function hasOpenModal() {
    return Boolean(doc.querySelector("#modal-root .modal, dialog[open]"));
  }

  function isPilotBusy() {
    return Boolean(root.PCG_QOL && typeof root.PCG_QOL.isPilotBusy === "function" && root.PCG_QOL.isPilotBusy());
  }

  function isMutexBlocked() {
    const m = root.__PCC_MUTEX__ || (root.PCG_QOL && root.PCG_QOL.mutex);
    return Boolean(m && typeof m.isHeldByOther === "function" && m.isHeldByOther(MUTEX_OWNER));
  }

  function isPensionScreenActive() {
    const scr = doc.getElementById("screen-pension");
    if (!scr || !scr.classList.contains("active") || scr.hidden) return false;
    if (doc.hidden) return false;
    if (doc.documentElement && doc.documentElement.classList.contains("sleeping")) return false;
    return true;
  }

  function syncThemeAttr() {
    if (!host) return;
    const isLight = isLightTheme();
    const want = isLight ? "light" : "dark";
    if (host.getAttribute("data-theme") !== want) {
      host.setAttribute("data-theme", want);
    }
    host.toggleAttribute("data-light", isLight);
  }

  function showToast(msg) {
    if (!msg || !shadow) return;
    const el = shadow.getElementById("pn-toast");
    if (el) {
      el.textContent = String(msg);
      el.hidden = false;
    }
    root.clearTimeout(toastTimer);
    toastTimer = root.setTimeout(() => {
      const node = shadow && shadow.getElementById("pn-toast");
      if (node) node.hidden = true;
    }, 2200);
  }

  function getPcSearchInput() {
    return (
      doc.querySelector("#pen-pc #pc-search") ||
      doc.querySelector("#pen-pc input[type='search']") ||
      doc.querySelector("#screen-pension #pc-search")
    );
  }

  function getPcSearchValue() {
    const inp = getPcSearchInput();
    return inp ? String(inp.value || "").trim() : "";
  }

  // ---------------------------------------------------------------------------
  // 4. Memoized Forecast + Normal-Parent Milestone Scanner
  // ---------------------------------------------------------------------------
  function getForecastData(s, a) {
    const N = root.PCC && root.PCC.nursery;
    if (!N || !a || !a.ready || !a.canPredict) {
      return { fc: { rows: [], next: {} }, normalNextNoBerry: null, normalNextBerry: null };
    }
    const startK = a.nextBreedK != null ? a.nextBreedK : a.nextK;
    const sd = a.dittoShinyMult || 1;
    const twinRate = a.twinRate || 0;
    const tKey = `${s?.trainer?.since ?? ""}:${s?.trainer?.id ?? ""}`;
    const layersSig = a.layers.map((r) => `${r.mon.id}:${r.shiny ? 1 : 0}`).join(",");
    const cacheKey = `${tKey}|${startK}|${a.bxCount}|${sd}|${twinRate}|${layersSig}|${a.serverEggs ? 1 : 0}`;
    if (forecastCache.key === cacheKey && forecastCache.fc) {
      return forecastCache;
    }

    const fc = N.forecast(a, FORECAST_COUNT, FORECAST_SCAN);
    const rNorm0 = N.rateOf(0, 0, sd);
    const rNorm1 = N.rateOf(0, 1, sd);
    let normalNextNoBerry = null;
    let normalNextBerry = null;

    let scanK = startK;
    for (let i = 0; i < FORECAST_SCAN; i++) {
      const row = i < fc.rows.length ? fc.rows[i] : null;
      const roll = row ? row.r0 : root.PCC.rng.roll(s, "egg", scanK, 0);
      if (!normalNextNoBerry && roll < rNorm0) normalNextNoBerry = { n: i + 1, k: scanK };
      if (!normalNextBerry && roll < rNorm1) normalNextBerry = { n: i + 1, k: scanK };
      let step = 1;
      if (twinRate > 0) {
        const isTwin = row ? Boolean(row.twin) : root.PCC.rng.roll(s, "two", scanK, 0) * 100 < twinRate;
        if (isTwin) {
          const k2 = scanK + 1;
          const roll2 = row && row.twin ? row.twin.r0 : root.PCC.rng.roll(s, "egg", k2, 0);
          if (!normalNextNoBerry && roll2 < rNorm0) normalNextNoBerry = { n: i + 1, k: k2 };
          if (!normalNextBerry && roll2 < rNorm1) normalNextBerry = { n: i + 1, k: k2 };
          step = 2;
        }
      }
      scanK += step;
      if (normalNextNoBerry && normalNextBerry) break;
    }

    forecastCache = { key: cacheKey, fc, normalNextNoBerry, normalNextBerry };
    return forecastCache;
  }

  // Classify each future egg row for Section C badge & visual state
  function classifyFutureRow(row, hasLayers, previewBerry) {
    const effectiveBerry = previewBerry || row.covered || Boolean(row.twin && row.twin.covered);
    const pickedShiny = row.sp === 2;
    const ifNormal0 = row.ifNormal[0] || Boolean(row.twin && row.twin.ifNormal[0]);
    const ifNormal1 = row.ifNormal[1] || Boolean(row.twin && row.twin.ifNormal[1]);
    const ifShiny0 = row.ifShiny[0] || Boolean(row.twin && row.twin.ifShiny[0]);
    const ifShiny1 = row.ifShiny[1] || Boolean(row.twin && row.twin.ifShiny[1]);

    // Guaranteed shiny regardless of parent & berry (r0 < rateOf(0, 0, sd))
    if (ifNormal0) {
      return {
        label: "✦ 自然闪",
        badgeCls: "t-nat",
        cellCls: "is-hit-gold",
        showShinySprite: true,
        tip: "普通/异色亲本不喂靛莓均必出闪光！"
      };
    }

    // Normal parent + berry shiny (rateOf(0,0,sd) <= r0 < rateOf(0,1,sd))
    // Also shiny for shiny parent without berry since rateOf(0,1,sd) < rateOf(2,0,sd)
    if (ifNormal1) {
      if (hasLayers && pickedShiny) {
        return {
          label: "✦ 闪亲必闪",
          badgeCls: "t-nat",
          cellCls: "is-hit-gold",
          showShinySprite: true,
          tip: "当前异色亲本不喂果也必闪（普通亲本喂靛莓也必闪）"
        };
      }
      return {
        label: "🫐 靛莓必闪",
        badgeCls: "t-berry" + (effectiveBerry ? "" : " is-muted"),
        cellCls: effectiveBerry ? "is-hit-berry" : "is-dim-berry",
        showShinySprite: effectiveBerry,
        tip: effectiveBerry
          ? "普通亲本配合靛莓必出闪光（换异色亲本可省果）"
          : "喂 1 颗靛莓即可让普通亲本必闪（当前预览未吃果）"
      };
    }

    // Shiny parent without berry (rateOf(0,1,sd) <= r0 < rateOf(2,0,sd))
    if (ifShiny0) {
      if (hasLayers && pickedShiny) {
        return {
          label: "✦ 闪亲必闪",
          badgeCls: "t-nat",
          cellCls: "is-hit-gold",
          showShinySprite: true,
          tip: "当前住客即为异色亲本，不喂果也必出闪光！"
        };
      }
      return {
        label: "✦ 闪亲必闪",
        badgeCls: "t-sp",
        cellCls: "is-potential",
        showShinySprite: false,
        tip: hasLayers
          ? "当前选中普通亲本；换成异色亲本即可自然出闪"
          : "放入异色亲本即可自然出闪"
      };
    }

    // Shiny parent + berry (rateOf(2,0,sd) <= r0 < rateOf(2,1,sd))
    if (ifShiny1) {
      const currentHit = hasLayers && pickedShiny && effectiveBerry;
      return {
        label: "🫐 闪亲+靛莓",
        badgeCls: "t-berry" + (effectiveBerry ? "" : " is-muted"),
        cellCls: currentHit ? "is-hit-berry" : effectiveBerry ? "is-potential" : "is-dim-berry",
        showShinySprite: currentHit,
        tip: currentHit
          ? "当前选中异色亲本 + 靛莓必出闪光！"
          : "需异色亲本 + 靛莓双加成才会出闪"
      };
    }

    return {
      label: "普通",
      badgeCls: "t-norm",
      cellCls: "",
      showShinySprite: false,
      tip: "普通蛋"
    };
  }

  // ---------------------------------------------------------------------------
  // 5. Rendering
  // ---------------------------------------------------------------------------
  function buildRenderKey(a, s, searchVal) {
    if (!a || !a.ready) {
      return `unready|${a?.why || ""}|${folded ? 1 : 0}`;
    }
    const eggsSig = a.eggs
      .map((e) => {
        const sh = e.shiny == null && !a.serverEggs ? root.PCC.nursery.eggShiny(s, e.egg) : e.shiny;
        const tw = e.two ? `${e.two.k ?? ""}:${e.two.bx ? 1 : 0}:${e.two.shiny === true ? 1 : e.two.shiny === false ? 0 : "?"}` : "";
        return `${e.uid}:${e.id}:${e.k ?? ""}:${sh === true ? 1 : sh === false ? 0 : "?"}:${e.ready ? 1 : 0}:${e.bx ? 1 : 0}:${e.sp}:${e.sd || 1}:${e.hl || 0}:${tw}:${e.dup === true ? 1 : 0}:${e.weather ? 1 : 0}:${e.parentId ?? ""}`;
      })
      .join(";");
    const resSig = a.residents
      .map((r) => `${r.mon.uid}:${r.mon.id}:${r.shiny ? 1 : 0}:${r.eggMaker ? 1 : 0}:${r.lays ? 1 : 0}:${r.why || ""}`)
      .join(";");
    const supSig = (a.supports || [])
      .map((r) => `${r.mon.uid}:${r.mon.id}:${r.shiny ? 1 : 0}:${r.rank || 0}`)
      .join(";");
    const giftsSig = (a.gifts || []).map((g) => `${g.k}:${g.id}:${g.shiny ? 1 : 0}`).join(",");
    return [
      folded ? 1 : 0,
      berryPreview ? 1 : 0,
      searchVal,
      a.serverEggs ? 1 : 0,
      a.canPredict ? 1 : 0,
      a.hasDitto ? 1 : 0,
      a.capacity,
      a.slotsOpen,
      a.supportOpen || 0,
      a.penLevel ? `${a.penLevel.lv}:${a.penLevel.pts}` : "",
      a.dittoShinyMult || 1,
      a.twinRate || 0,
      a.hatchLevel || 0,
      a.full ? 1 : 0,
      a.breeding ? 1 : 0,
      a.bxCount,
      a.bxMax,
      a.shinyBerry,
      a.nextK,
      a.nextBreedK,
      a.waitingEggs,
      eggsSig,
      resSig,
      supSig,
      giftsSig,
      a.why || ""
    ].join("|");
  }

  function renderHeader(a, s, now) {
    const titleHtml = `<span class="pn-title">🥚 培育屋闪光透视</span>`;
    let pillsHtml = "";
    if (a && a.ready) {
      const readyCount = a.eggs.filter((e) => e.ready).length;
      const shinyEggs = a.eggs.filter((e) => {
        const sh = e.shiny == null && !a.serverEggs ? root.PCC.nursery.eggShiny(s, e.egg) : e.shiny;
        return sh === true;
      }).length;

      if (a.penLevel && a.penLevel.lv > 0) {
        const lvTip = a.penLevel.next != null
          ? `培育屋 Lv.${a.penLevel.lv}（${a.penLevel.pts} / ${a.penLevel.next} 分）`
          : `培育屋 Lv.${a.penLevel.lv}（已满级 · ${a.penLevel.pts} 分）`;
        pillsHtml += `<span class="pn-pill" title="${esc(lvTip)}">Lv.${a.penLevel.lv}</span>`;
      }
      pillsHtml += `<span class="pn-pill">孵蛋箱 ${a.eggs.length}/${a.capacity}${a.waitingEggs ? ` (+${a.waitingEggs})` : ""}</span>`;
      if (a.dittoShinyMult > 1) {
        pillsHtml += `<span class="pn-pill is-gold" title="异色百变怪援助提升闪蛋概率">✦百变 ×${a.dittoShinyMult}</span>`;
      }
      if (a.twinRate > 0) {
        pillsHtml += `<span class="pn-pill is-berry" title="吉利蛋系援助触发双胞胎蛋概率">×2双蛋 ${a.twinRate}%</span>`;
      }
      if (a.hatchLevel > 0) {
        pillsHtml += `<span class="pn-pill" title="援助提升新蛋孵化等级">孵Lv${a.hatchLevel}</span>`;
      }
      if (shinyEggs > 0) {
        pillsHtml += `<span class="pn-pill is-gold">✦ 含 ${shinyEggs} 颗闪蛋</span>`;
      }
      if (readyCount > 0) {
        pillsHtml += `<span class="pn-pill is-green">✓ ${readyCount} 可孵化</span>`;
      }
      if (a.bxCount > 0) {
        pillsHtml += `<span class="pn-pill is-berry">🫐 已覆 ${a.bxCount} 颗</span>`;
      }
      if (a.breeding) {
        const pct = a.goal > 0 ? Math.min(100, Math.round((100 * a.progress) / a.goal)) : 0;
        const layText = a.full
          ? `满箱 · 新蛋 ${pct}%`
          : `下颗蛋 ${fmtCountdown(a.remaining)}`;
        pillsHtml += `<span class="pn-pill" data-lay-cd>${esc(layText)}</span>`;
      }
    } else if (a && a.why) {
      pillsHtml += `<span class="pn-pill">${esc(a.why)}</span>`;
    }

    return `<div class="pn-head-left">${titleHtml}${pillsHtml}</div>` +
      `<div class="pn-head-right">` +
      `<button type="button" class="pn-btn" data-act="toggle-fold" aria-expanded="${!folded}">${folded ? "展开 ▾" : "收起 ▴"}</button>` +
      `</div>`;
  }

  function renderSectionA(a, s, now) {
    const N = root.PCC.nursery;
    const resolvedEggs = a.eggs.map((e) => {
      const shiny = e.shiny != null ? e.shiny : (!a.serverEggs ? N.eggShiny(s, e.egg) : null);
      return Object.assign({}, e, { resolvedShiny: shiny });
    });
    const shinyCount = resolvedEggs.filter((e) => e.resolvedShiny === true).length;

    let subHtml = "";
    if (a.serverEggs) {
      subHtml = `<span class="pn-pill is-cloud">☁ 服务器判定（云端账号）</span>`;
    } else if (resolvedEggs.length > 0) {
      subHtml = shinyCount > 0
        ? `<span class="pn-pill is-gold">✦ 必出闪光 ${shinyCount} / ${resolvedEggs.length} 颗</span>`
        : `<span class="pn-sec-sub">共 ${resolvedEggs.length} 颗 · 暂无闪蛋</span>`;
    } else {
      subHtml = `<span class="pn-sec-sub">空位 ${a.capacity} 格</span>`;
    }

    let contentHtml = "";
    if (!resolvedEggs.length) {
      contentHtml = `<div class="pn-empty"><span>当前孵蛋箱暂无待孵化蛋</span>` +
        (!a.breeding && a.why ? `<span class="pn-pill is-warn">${esc(a.why)}</span>` : "") +
        `</div>`;
    } else {
      const cards = resolvedEggs.map((e) => {
        const isShiny = e.resolvedShiny === true;
        const isCloud = e.resolvedShiny == null;
        const cardCls = isShiny ? " is-shiny" : isCloud ? " is-cloud" : "";
        const badgeHtml = isShiny
          ? `<span class="pn-egg-badge is-shiny">✦ 必出闪光</span>`
          : isCloud
            ? `<span class="pn-egg-badge is-cloud">服务器判定</span>`
            : `<span class="pn-egg-badge is-normal">普通</span>`;
        const idxLabel = e.k != null
          ? (e.two && e.two.k != null ? `#${e.k}+#${e.two.k}` : `#${e.k}`)
          : `槽 #${e.slot}`;
        const spr = spriteUrl(e.id, isShiny);
        const sprHtml = spr
          ? `<img class="pn-spr" src="${esc(spr)}" alt="${esc(e.name)}" draggable="false">`
          : `<span class="pn-spr-fb">🥚</span>`;
        const parentStr = e.parentId ? `亲本: ${speciesName(e.parentId)}` : "";
        const metaParts = [];
        if (parentStr) metaParts.push(parentStr);
        if (e.weather) metaParts.push("形态待孵化");

        const chips = [];
        if (e.two) {
          const twinTip = e.two.shiny === true
            ? `双胞胎副蛋 #${e.two.k ?? "?"} 为异色！`
            : `双胞胎蛋（孵化后同巢再孵 #${e.two.k ?? "?"}）`;
          chips.push(`<span class="pn-chip${e.two.shiny === true ? " is-dup" : " is-bx"}" title="${esc(twinTip)}">×2${e.two.shiny === true ? " ✦" : ""}</span>`);
        }
        if (e.sd > 1) chips.push(`<span class="pn-chip is-dup" title="产蛋时受异色百变怪 ×${e.sd} 加成">百变×${e.sd}</span>`);
        if (e.hl > 0) chips.push(`<span class="pn-chip" title="援助提高孵化等级">Lv${e.hl}</span>`);
        if (e.dup === true) chips.push(`<span class="pn-chip is-dup" title="已有同款，孵化后转为经验">重复→经验</span>`);
        if (e.bx) chips.push(`<span class="pn-chip is-bx" title="产蛋时受靛莓果 ×2 加成">🫐 靛莓</span>`);
        if (e.sp) chips.push(`<span class="pn-chip" title="由异色亲本产下">✦ 闪亲</span>`);

        const footHtml = e.ready
          ? `<span class="pn-ready-tag">● 可立即孵化!</span>` +
            `<button type="button" class="pn-btn is-hatch" data-act="egg-hatch" data-uid="${esc(e.uid)}" title="点击直接孵化这颗蛋">立即孵化</button>`
          : `<span class="pn-cd" data-egg-cd="${esc(e.uid)}">⏱ 剩 ${esc(fmtCountdown(e.hatchAt - now))}</span>` +
            `<span class="pn-sec-sub">点此定位</span>`;

        return `<div class="pn-egg-card${cardCls}" data-act="egg-focus" data-uid="${esc(e.uid)}" title="点击切换至孵化器并定位此蛋">` +
          `<div class="pn-egg-top"><span class="pn-egg-k">${esc(idxLabel)}</span>${badgeHtml}</div>` +
          `<div class="pn-egg-mid">` +
            `<div class="pn-spr-box">${sprHtml}</div>` +
            `<div class="pn-egg-info">` +
              `<div class="pn-egg-name">${esc(e.name)}</div>` +
              (metaParts.length ? `<div class="pn-egg-meta">${esc(metaParts.join(" · "))}</div>` : "") +
              (chips.length ? `<div class="pn-egg-chips">${chips.join("")}</div>` : "") +
            `</div>` +
          `</div>` +
          `<div class="pn-egg-foot">${footHtml}</div>` +
        `</div>`;
      }).join("");
      contentHtml = `<div class="pn-egg-grid">${cards}</div>`;
    }

    let giftsHtml = "";
    if (a.waitingEggs > 0 && Array.isArray(a.gifts) && a.gifts.length) {
      const giftChips = a.gifts.map((g) => {
        const gName = speciesName(g.id);
        return `<span class="pn-pill${g.shiny ? " is-gold" : ""}">${g.shiny ? "✦ " : ""}#${g.k} ${esc(gName)}</span>`;
      }).join("");
      giftsHtml = `<div class="pn-gifts-note"><span>待入位赠送蛋 (${a.waitingEggs})：</span>${giftChips}</div>`;
    }

    return `<section class="pn-sec">` +
      `<div class="pn-sec-head">` +
        `<span class="pn-sec-title">存档已有蛋 · 孵蛋箱透视 <span class="pn-sec-sub">(${a.eggs.length}/${a.capacity})</span></span>` +
        subHtml +
      `</div>` +
      contentHtml +
      giftsHtml +
    `</section>`;
  }

  function renderSectionB(a, s, fcData, searchVal) {
    const N = root.PCC.nursery;
    const berryKey = (root.PCC.data && root.PCC.data.pension && root.PCC.data.pension.shinyBerry) || "belue-berry";
    const berryImg = itemSpriteUrl(berryKey);
    const sd = a.dittoShinyMult || 1;

    let mileHtml = "";
    if (a.serverEggs || !a.canPredict) {
      const msg = a.serverEggs
        ? "已绑定云端账号：未来新蛋异色由服务器判定，无法离线预知。"
        : "存档缺少训练家随机数数据，暂无法预测未来蛋序。";
      mileHtml = `<div class="pn-empty"><span>${esc(msg)}</span></div>`;
    } else {
      const shinyHit = berryPreview ? fcData.fc.next.shinyParentBerry : fcData.fc.next.shinyParent;
      const normalHit = berryPreview ? fcData.normalNextBerry : fcData.normalNextNoBerry;
      const shinyRate = N.rateOf(2, berryPreview ? 1 : 0, sd);
      const normalRate = N.rateOf(0, berryPreview ? 1 : 0, sd);

      const etaFor = (n) => {
        if (!a.breeding || !a.goal || !n) return "";
        const lead = !a.full ? a.remaining : a.goal;
        const total = lead + Math.max(0, n - 1) * a.goal;
        return ` · 约 ${fmtCompactSpan(total)}`;
      };

      const renderKpi = (title, isShinyKpi, hit, rate) => {
        const main = hit
          ? `<span class="pn-kpi-num">第 ${hit.n.toLocaleString("en-US")} 颗</span><span class="pn-kpi-k">#${hit.k}</span>`
          : `<span class="pn-kpi-num">&gt;${FORECAST_SCAN.toLocaleString("en-US")} 颗</span>`;
        const sdLabel = sd > 1 ? ` · 百变×${sd}` : "";
        const sub = `闪率 ${fmtRate(rate)}${sdLabel}${hit ? etaFor(hit.n) : ""}`;
        return `<div class="pn-kpi${isShinyKpi ? " is-shiny-parent" : ""}">` +
          `<div class="pn-kpi-label"><span>${title}</span><span>${berryPreview ? "🫐 含靛莓×2" : "不吃靛莓"}</span></div>` +
          `<div class="pn-kpi-main">${main}</div>` +
          `<div class="pn-kpi-sub">${esc(sub)}</div>` +
        `</div>`;
      };

      mileHtml = `<div class="pn-mile-grid">` +
        renderKpi("✦ 异色亲本下一闪", true, shinyHit, shinyRate) +
        renderKpi("普通亲本下一闪", false, normalHit, normalRate) +
      `</div>`;
    }

    // Indigo berry coverage pips + interactive toggle + native feed button
    const pips = Array.from({ length: Math.max(1, a.bxMax || 4) }, (_, i) =>
      `<i class="pn-pip${i < a.bxCount ? " is-on" : ""}"></i>`
    ).join("");

    // v0.6.40: ml() allows feeding Belue berry whenever Ditto is in Support and bxCount < bxMax
    const canFeed = a.hasDitto && a.shinyBerry > 0 && a.bxCount < a.bxMax;
    let feedTip = "点击向游戏内培育屋喂 1 颗靛莓果";
    if (!a.hasDitto) feedTip = "培育屋支援位里需要先放入百变怪";
    else if (a.shinyBerry <= 0) feedTip = "背包里没有靛莓果";
    else if (a.bxCount >= a.bxMax) feedTip = `靛莓覆盖已达上限 (${a.bxCount}/${a.bxMax})`;

    const berryBarHtml = `<div class="pn-berry-bar">` +
      `<div class="pn-berry-info">` +
        (berryImg ? `<img class="pn-berry-icon" src="${esc(berryImg)}" alt="靛莓果" draggable="false">` : `<span>🫐</span>`) +
        `<span>已覆盖 ${a.bxCount} 颗 · 背包剩余 ${a.shinyBerry} 颗</span>` +
        `<span class="pn-pips" title="靛莓覆盖槽位 ${a.bxCount}/${a.bxMax}">${pips}</span>` +
      `</div>` +
      `<div class="pn-berry-acts">` +
        `<button type="button" class="pn-btn${berryPreview ? " is-berry-on" : ""}" data-act="toggle-berry-preview" aria-pressed="${berryPreview}" title="切换里程碑与 12 蛋队列的靛莓预览效果">` +
          `${berryPreview ? "🫐 预览：吃靛莓 ×2" : "预览：不吃靛莓"}` +
        `</button>` +
        `<button type="button" class="pn-btn is-feed" data-act="feed-myrte"${canFeed ? "" : " disabled"} title="${esc(feedTip)}">喂 1 颗靛莓</button>` +
      `</div>` +
    `</div>`;

    // Supports & Residents quick-locate strip + clear search button
    let resHtml = "";
    const sups = a.supports || [];
    if (a.residents.length || sups.length || searchVal) {
      const supChips = sups.map((r) => {
        const spr = spriteUrl(r.mon.id, r.shiny);
        const roleTag = r.eggMaker ? (r.shiny && sd > 1 ? `援·×${sd}` : "援·配对") : "支援";
        const cls = r.shiny ? " is-shiny" : "";
        const tip = `${r.name}（支援位${r.lifted ? " · 比克提尼+1阶" : ""}）· 点击在下方电脑搜索同类`;
        return `<button type="button" class="pn-res-chip${cls}" data-act="search-species" data-name="${esc(r.name)}" title="${esc(tip)}">` +
          (spr ? `<img src="${esc(spr)}" alt="" draggable="false">` : "") +
          (r.shiny ? `<span class="pn-res-star">✦</span>` : "") +
          `<span>${esc(r.name)}</span>` +
          `<span class="pn-res-tag">${esc(roleTag)}</span>` +
        `</button>`;
      }).join("");
      const chips = a.residents.map((r) => {
        const spr = spriteUrl(r.mon.id, r.shiny);
        const layerIdx = r.lays ? a.layers.indexOf(r) + 1 : 0;
        const roleTag = r.lays ? `#${layerIdx}` : (r.why ? "不可产蛋" : "");
        const cls = (r.shiny ? " is-shiny" : "") + (!r.lays ? " is-blocked" : "");
        const tip = r.why
          ? `${r.name}（${r.why}）· 点击在下方电脑搜索同类`
          : `${r.name} · 点击在下方电脑搜索同类`;
        return `<button type="button" class="pn-res-chip${cls}" data-act="search-species" data-name="${esc(r.name)}" title="${esc(tip)}">` +
          (spr ? `<img src="${esc(spr)}" alt="" draggable="false">` : "") +
          (r.shiny ? `<span class="pn-res-star">✦</span>` : "") +
          `<span>${esc(r.name)}</span>` +
          (roleTag ? `<span class="pn-res-tag">${esc(roleTag)}</span>` : "") +
        `</button>`;
      }).join("");

      const clearBtn = searchVal
        ? `<button type="button" class="pn-btn is-clear" data-act="clear-search" title="清空下方培育屋电脑搜索框">✕ 清除搜索 (${esc(searchVal)})</button>`
        : "";

      resHtml = `<div class="pn-res-bar">` +
        `<span class="pn-res-label">住客/支援:</span>` +
        (supChips + chips || `<span class="pn-sec-sub">培育屋暂无成员</span>`) +
        clearBtn +
      `</div>`;
    }

    return `<section class="pn-sec">` +
      `<div class="pn-sec-head">` +
        `<span class="pn-sec-title">亲本闪光里程碑 &amp; 靛莓覆盖</span>` +
        `<span class="pn-sec-sub">起始蛋序 #${a.nextBreedK ?? a.nextK}${a.waitingEggs ? `（已跳过 ${a.waitingEggs} 颗赠蛋）` : ""}</span>` +
      `</div>` +
      mileHtml +
      berryBarHtml +
      resHtml +
    `</section>`;
  }

  function renderSectionC(a, fcData) {
    if (a.serverEggs || !a.canPredict || !fcData.fc.rows.length) {
      return "";
    }
    const hasLayers = a.layers.length > 0;
    const cells = fcData.fc.rows.map((row) => {
      const info = classifyFutureRow(row, hasLayers, berryPreview);
      const spName = row.eggId != null ? speciesName(row.eggId) : "";
      const spr = row.eggId != null ? spriteUrl(row.eggId, info.showShinySprite) : "";
      const sprHtml = spr
        ? `<img class="pn-q-spr" src="${esc(spr)}" alt="${esc(spName)}" draggable="false">`
        : `<span class="pn-q-spr-fb">🥚</span>`;
      const clickableAttr = spName
        ? ` data-act="search-species" data-name="${esc(spName)}"`
        : "";
      const cellCls = [info.cellCls, spName ? "is-clickable" : ""].filter(Boolean).join(" ");
      const kLabel = row.twin ? `#${row.k}+#${row.twin.k}` : `#${row.k}`;
      const twinNote = row.twin ? ` · 双胞胎 ×2（消耗 #${row.k} 与 #${row.twin.k}）` : "";
      const fullTip = `${kLabel}（未来第 ${row.n} 批）` +
        (spName ? ` · 预计 ${spName}` : "") +
        twinNote +
        (row.covered ? " · 已覆盖靛莓" : "") +
        ` · ${info.tip}` +
        (spName ? "（点击搜索此物种）" : "");

      return `<div class="pn-q-cell${cellCls ? " " + cellCls : ""}"${clickableAttr} title="${esc(fullTip)}">` +
        `<div class="pn-q-top">` +
          `<span>${esc(kLabel)}</span>` +
          (row.twin ? `<span class="pn-q-cov">×2</span>` : row.covered ? `<span class="pn-q-cov">✓已覆果</span>` : `<span>+${row.n}</span>`) +
        `</div>` +
        sprHtml +
        `<div class="pn-q-sp">${esc(spName || "待选亲本")}</div>` +
        `<span class="pn-q-badge ${info.badgeCls}">${esc(info.label)}</span>` +
      `</div>`;
    }).join("");

    const modeHint = hasLayers
      ? `按当前住客预测品种 · 点卡片可在电脑速查`
      : `在支援位放入百变怪与住客后可预测具体品种`;

    return `<section class="pn-sec">` +
      `<div class="pn-sec-head">` +
        `<span class="pn-sec-title">未来 ${FORECAST_COUNT} 颗蛋队列</span>` +
        `<span class="pn-sec-sub">${esc(modeHint)}</span>` +
      `</div>` +
      `<div class="pn-q-grid">${cells}</div>` +
    `</section>`;
  }

  function updateLiveCountdowns(a, now) {
    if (!shadow || !a || !a.ready) return;
    if (a.breeding) {
      const layEl = shadow.querySelector("[data-lay-cd]");
      if (layEl) {
        const pct = a.goal > 0 ? Math.min(100, Math.round((100 * a.progress) / a.goal)) : 0;
        const txt = a.full ? `满箱 · 新蛋 ${pct}%` : `下颗蛋 ${fmtCountdown(a.remaining)}`;
        if (layEl.textContent !== txt) layEl.textContent = txt;
      }
    }
    if (!folded) {
      for (const e of a.eggs) {
        if (e.ready) continue;
        const cdEl = shadow.querySelector(`[data-egg-cd="${cssEsc(e.uid)}"]`);
        if (cdEl) {
          const txt = `⏱ 剩 ${fmtCountdown(e.hatchAt - now)}`;
          if (cdEl.textContent !== txt) cdEl.textContent = txt;
        }
      }
    }
  }

  function render(force) {
    if (!checkAliveOrTeardown() || !enabled) return;
    hideLegacyShinyQueue();
    if (!ensureMounted()) return;
    syncThemeAttr();

    const active = isPensionScreenActive();
    if (!active && !force && (lastRenderKey || !folded)) return;

    const N = root.PCC && root.PCC.nursery;
    const wrap = shadow && shadow.getElementById("pn-wrap");
    const headEl = shadow && shadow.getElementById("pn-head");
    const bodyEl = shadow && shadow.getElementById("pn-body");
    if (!wrap || !headEl || !bodyEl) return;

    const s = readSave();
    const now = nowMs();
    const a = N && s ? N.analyze(s, now) : { ready: false, why: "等待读取游戏存档…" };

    const searchVal = getPcSearchValue();
    const key = buildRenderKey(a, s, searchVal);
    wrap.classList.toggle("is-folded", folded);
    bodyEl.hidden = folded;

    if (!force && key === lastRenderKey) {
      updateLiveCountdowns(a, now);
      return;
    }
    lastRenderKey = key;

    headEl.innerHTML = renderHeader(a, s, now);
    if (folded) return;

    if (!a || !a.ready) {
      bodyEl.innerHTML = `<div class="pn-empty"><span>${esc((a && a.why) || "等待读取培育屋数据…")}</span></div>`;
      return;
    }

    const fcData = getForecastData(s, a);
    bodyEl.innerHTML =
      renderSectionA(a, s, now) +
      renderSectionB(a, s, fcData, searchVal) +
      renderSectionC(a, fcData);
  }

  // ---------------------------------------------------------------------------
  // 6. Native Game Click Linkages
  // ---------------------------------------------------------------------------
  function clearEggHighlight() {
    root.clearTimeout(hlRestoreTimer);
    hlRestoreTimer = 0;
    if (hlTargetEl && hlTargetEl.isConnected && hlPrevStyle) {
      hlTargetEl.style.outline = hlPrevStyle.outline;
      hlTargetEl.style.outlineOffset = hlPrevStyle.outlineOffset;
      hlTargetEl.style.boxShadow = hlPrevStyle.boxShadow;
    }
    hlTargetEl = null;
    hlPrevStyle = null;
  }

  function flashNativeEgg(uid) {
    const escUid = cssEsc(uid);
    const target =
      doc.querySelector(`#pen-eggs .pen-nest[data-egg="${escUid}"]`) ||
      doc.querySelector(`#pen-eggs .pen-egg[data-egg="${escUid}"]`);
    if (!target) {
      showToast("未在孵化器列表中找到该蛋");
      return;
    }
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    clearEggHighlight();
    hlTargetEl = target;
    hlPrevStyle = {
      outline: target.style.outline,
      outlineOffset: target.style.outlineOffset,
      boxShadow: target.style.boxShadow
    };
    target.style.outline = "3px solid #fbbf24";
    target.style.outlineOffset = "2px";
    target.style.boxShadow = "0 0 18px rgba(251, 191, 36, 0.85)";
    hlRestoreTimer = root.setTimeout(clearEggHighlight, 1600);
  }

  function ensurePenTab(tabKey, callback) {
    const tabBtn = doc.querySelector(`#pen-tabs [data-pen-tab="${tabKey}"]`);
    const penCards = doc.querySelector("#screen-pension .pen-cards") || doc.querySelector("#screen-pension .pen-top");
    const alreadyOn = tabBtn
      ? tabBtn.classList.contains("on")
      : Boolean(penCards && penCards.getAttribute("data-tab") === tabKey);
    if (tabBtn && !alreadyOn) {
      tabBtn.click();
      root.requestAnimationFrame(() =>
        root.requestAnimationFrame(() => {
          if (!checkAliveOrTeardown() || !enabled) return;
          callback();
        })
      );
    } else {
      callback();
    }
  }

  function handleEggFocus(uid) {
    if (!uid) return;
    if (hasOpenModal()) {
      showToast("请先关闭当前游戏弹窗");
      return;
    }
    ensurePenTab("egg", () => flashNativeEgg(uid));
  }

  function handleEggHatch(uid) {
    if (!uid) return;
    if (isPilotBusy() || isMutexBlocked()) {
      showToast("自动挂机运行中，暂不可手动孵化");
      return;
    }
    if (hasOpenModal()) {
      showToast("请先关闭当前游戏弹窗");
      return;
    }
    ensurePenTab("egg", () => {
      if (isPilotBusy() || isMutexBlocked() || hasOpenModal()) return;
      const escUid = cssEsc(uid);
      const eggBtn =
        doc.querySelector(`#pen-eggs .pen-nest.ready:not(.hatching)[data-egg="${escUid}"]`) ||
        doc.querySelector(`#pen-eggs .pen-egg.ready:not(.hatching)[data-egg="${escUid}"]`);
      if (!eggBtn || !eggBtn.isConnected || eggBtn.disabled) {
        showToast("这颗蛋暂不可点击孵化");
        return;
      }
      eggBtn.scrollIntoView({ behavior: "smooth", block: "nearest" });
      eggBtn.click();
      showToast("已点击孵化！");
      scheduleQuickRefresh();
    });
  }

  function handleSearchSpecies(name) {
    if (!name) return;
    if (hasOpenModal()) {
      showToast("请先关闭当前游戏弹窗");
      return;
    }
    ensurePenTab("res", () => {
      const inp = getPcSearchInput();
      if (!inp) {
        showToast("未找到下方电脑搜索框");
        return;
      }
      inp.value = name;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      const grid = doc.getElementById("pen-grid");
      if (grid) grid.scrollIntoView({ behavior: "smooth", block: "nearest" });
      showToast(`已筛选：${name}`);
      render(true);
    });
  }

  function handleClearSearch() {
    const inp = getPcSearchInput();
    if (inp) {
      inp.value = "";
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }
    showToast("已清除电脑搜索");
    render(true);
  }

  function handleFeedMyrte() {
    if (isPilotBusy() || isMutexBlocked()) {
      showToast("自动挂机运行中，暂不可喂果");
      return;
    }
    if (hasOpenModal()) {
      showToast("请先关闭当前游戏弹窗");
      return;
    }
    const s = readSave();
    const a = s && root.PCC && root.PCC.nursery ? root.PCC.nursery.analyze(s, nowMs()) : null;
    if (!a || !a.ready || !a.hasDitto || a.shinyBerry <= 0 || a.bxCount >= a.bxMax) {
      showToast("当前不满足喂靛莓果条件");
      render(true);
      return;
    }
    const nativeBtn =
      doc.querySelector('#pen-berries button[data-berry="belue-berry"]') ||
      doc.querySelector("#pen-berries [data-myrte]") ||
      doc.querySelector("#screen-pension button[data-myrte]");
    if (!nativeBtn || !nativeBtn.isConnected || nativeBtn.disabled || nativeBtn.getAttribute("aria-disabled") === "true") {
      showToast("游戏内喂靛莓按钮当前不可用");
      return;
    }
    nativeBtn.click();
    showToast("已喂 1 颗靛莓果！");
    scheduleQuickRefresh();
  }

  function scheduleQuickRefresh() {
    clearQuickRefreshTimers();
    for (const delay of [180, 600, 1300]) {
      quickRefreshTimers.push(
        root.setTimeout(() => {
          if (!checkAliveOrTeardown() || !enabled) return;
          if (isPensionScreenActive()) render(false);
        }, delay)
      );
    }
  }

  function clearQuickRefreshTimers() {
    for (const id of quickRefreshTimers) root.clearTimeout(id);
    quickRefreshTimers = [];
  }

  function onShadowClick(ev) {
    if (!checkAliveOrTeardown()) return;
    const target = ev.target && ev.target.closest ? ev.target.closest("[data-act]") : null;
    if (!target) return;
    ev.stopPropagation();
    const act = target.dataset.act;

    if (act === "toggle-fold") {
      folded = !folded;
      writeStorageFlag(FOLD_KEY, folded);
      render(true);
      return;
    }
    if (act === "toggle-berry-preview") {
      berryPreview = !berryPreview;
      writeStorageFlag(BERRY_PREVIEW_KEY, berryPreview);
      render(true);
      return;
    }
    if (act === "feed-myrte") {
      handleFeedMyrte();
      return;
    }
    if (act === "egg-hatch") {
      handleEggHatch(target.dataset.uid);
      return;
    }
    if (act === "egg-focus") {
      handleEggFocus(target.dataset.uid);
      return;
    }
    if (act === "search-species") {
      handleSearchSpecies(target.dataset.name);
      return;
    }
    if (act === "clear-search") {
      handleClearSearch();
    }
  }

  // ---------------------------------------------------------------------------
  // 7. Mount, Observers, Lifecycle & Clean Unmount
  // ---------------------------------------------------------------------------
  function isOwnMutationRecord(rec) {
    if (rec.target && rec.target.nodeType === 1 && rec.target.getAttribute("data-pcg-own") === "1") {
      return true;
    }
    if (rec.type === "childList") {
      const added = Array.from(rec.addedNodes || []);
      const removed = Array.from(rec.removedNodes || []);
      const all = added.concat(removed);
      if (
        all.length > 0 &&
        all.every((n) => n && n.nodeType === 1 && n.getAttribute("data-pcg-own") === "1")
      ) {
        return true;
      }
    }
    return false;
  }

  function scheduleRender(force) {
    if (!checkAliveOrTeardown() || !enabled) return;
    if (force) lastRenderKey = "";
    if (rafId) return;
    const run = () => {
      rafId = 0;
      if (!checkAliveOrTeardown() || !enabled) return;
      render(Boolean(force));
    };
    rafId = root.requestAnimationFrame ? root.requestAnimationFrame(run) : root.setTimeout(run, 16);
  }

  function onNativePensionClick(ev) {
    if (!checkAliveOrTeardown() || !enabled || !isPensionScreenActive()) return;
    if (host && ev.target && (ev.target === host || host.contains(ev.target))) return;
    scheduleQuickRefresh();
  }

  function onVisibilityChange() {
    if (!checkAliveOrTeardown() || !enabled) return;
    syncTickLoop();
    if (isPensionScreenActive()) scheduleRender(false);
  }

  function syncTickLoop() {
    if (!checkAliveOrTeardown()) return;
    const shouldTick = enabled && isPensionScreenActive();
    if (shouldTick && !tickTimer) {
      tickTimer = root.PCG_QOL.pollUI(() => {
        if (!checkAliveOrTeardown() || !enabled) return;
        hideLegacyShinyQueue();
        if (!isPensionScreenActive()) {
          syncTickLoop();
          return;
        }
        render(false);
      }, 1000);
    } else if (!shouldTick && tickTimer) {
      tickTimer();
      tickTimer = 0;
    }
  }

  function directChildOf(parent, node) {
    let cur = node;
    while (cur && cur.parentNode && cur.parentNode !== parent) {
      cur = cur.parentNode;
    }
    return cur && cur.parentNode === parent ? cur : null;
  }

  /**
   * Resolve mount anchor strictly as a DIRECT CHILD of `#screen-pension`,
   * completely OUTSIDE `#pen-root`, `.pen-panel` (`.pen-top` / `#pen-res` / `#pen-eggs`),
   * and `#pen-pc` so `a.UI.morph` NEVER touches or deletes `#pcg-embed-nursery`.
   */
  function resolveMountTarget(screenEl) {
    if (!screenEl) return null;

    // 1. If #pen-root exists inside #screen-pension, mount directly BEFORE it (outside #pen-root)
    const penRoot = screenEl.querySelector("#pen-root");
    const penRootAnchor = penRoot ? directChildOf(screenEl, penRoot) : null;
    if (penRootAnchor && penRootAnchor !== host) {
      return { parent: screenEl, before: penRootAnchor, after: null };
    }

    // 2. Live v0.6.32 DOM: direct children of #screen-pension are .pen-panel and #pen-pc.
    //    Mount directly BEFORE #pen-pc (between .pen-panel and #pen-pc, strictly outside both).
    const penPc = screenEl.querySelector("#pen-pc");
    const penPcAnchor = penPc ? directChildOf(screenEl, penPc) : null;
    if (penPcAnchor && penPcAnchor !== host) {
      return { parent: screenEl, before: penPcAnchor, after: null };
    }

    // 3. Fallback if only .pen-panel exists as direct child of #screen-pension
    const penPanel = screenEl.querySelector(".pen-panel");
    const penPanelAnchor = penPanel ? directChildOf(screenEl, penPanel) : null;
    if (penPanelAnchor && penPanelAnchor !== host) {
      return { parent: screenEl, before: null, after: penPanelAnchor };
    }

    // 4. Generic fallback: first direct child of #screen-pension
    let firstOther = screenEl.firstElementChild;
    while (firstOther && firstOther === host) {
      firstOther = firstOther.nextElementSibling;
    }
    return { parent: screenEl, before: firstOther || null, after: null };
  }

  function isHostAtTarget(el, target) {
    if (!el || !target || !target.parent) return false;
    if (el.parentNode !== target.parent) return false;
    if (target.before) {
      return el.nextElementSibling === target.before;
    }
    if (target.after) {
      return el.previousElementSibling === target.after;
    }
    return el === target.parent.firstElementChild;
  }

  function placeHostAtTarget(el, target) {
    if (!el || !target || !target.parent) return;
    if (isHostAtTarget(el, target)) return;
    if (target.before && target.before.parentNode === target.parent) {
      target.parent.insertBefore(el, target.before);
    } else if (target.after && target.after.parentNode === target.parent) {
      if (typeof target.after.after === "function") {
        target.after.after(el);
      } else {
        target.parent.insertBefore(el, target.after.nextSibling);
      }
    } else {
      target.parent.appendChild(el);
    }
  }

  function attachScreenObservers(screenEl) {
    if (typeof MutationObserver !== "function" || !screenEl) return;
    if (screenEl !== observedScreenEl) {
      if (screenObs) screenObs.disconnect();
      if (screenChildObs) screenChildObs.disconnect();
      observedScreenEl = screenEl;

      screenObs = new MutationObserver(() => {
        if (!checkAliveOrTeardown() || !enabled) return;
        syncTickLoop();
        if (isPensionScreenActive()) {
          ensureMounted();
          scheduleRender(false);
        }
      });
      screenObs.observe(screenEl, { attributes: true, attributeFilter: ["class", "hidden"] });

      // Observe direct children of #screen-pension ONLY (subtree: false) —
      // 100% immune to a.UI.morph inside #pen-root / #pen-eggs / #pen-res / .pen-panel!
      screenChildObs = new MutationObserver((records) => {
        if (!checkAliveOrTeardown() || !enabled) return;
        if (records.every(isOwnMutationRecord)) return;
        const target = resolveMountTarget(screenEl);
        if (!host || !host.isConnected || !isHostAtTarget(host, target)) {
          ensureMounted();
          scheduleRender(true);
        }
      });
      screenChildObs.observe(screenEl, { childList: true, subtree: false });

      if (pensionClickEl && pensionClickEl !== screenEl) {
        pensionClickEl.removeEventListener("click", onNativePensionClick, false);
      }
      pensionClickEl = screenEl;
      screenEl.addEventListener("click", onNativePensionClick, { passive: true });
    }
  }

  function ensureMounted() {
    if (!checkAliveOrTeardown() || !enabled) return false;
    const screenEl = doc.getElementById("screen-pension");
    if (!screenEl) return false;

    const target = resolveMountTarget(screenEl);
    if (!target || !target.parent) return false;

    if (!host || !host.shadowRoot) {
      dedupeById(HOST_ID, null);

      host = doc.createElement("div");
      host.id = HOST_ID;
      host.setAttribute("data-pcg-own", "1");
      stampNodeGen(host);
      host.setAttribute("role", "region");
      host.setAttribute("aria-label", "培育屋闪光透视");

      shadow = host.attachShadow({ mode: "open" });
      shadow.innerHTML =
        `<style>${SHADOW_CSS}</style>` +
        `<div class="pn-wrap${folded ? " is-folded" : ""}" id="pn-wrap">` +
          `<div class="pn-head" id="pn-head"></div>` +
          `<div class="pn-body" id="pn-body"${folded ? " hidden" : ""}></div>` +
          `<div class="pn-toast" id="pn-toast" hidden></div>` +
        `</div>`;
      shadow.addEventListener("click", onShadowClick);
      shadow.addEventListener(
        "error",
        (ev) => {
          const img = ev.target;
          if (!img || img.tagName !== "IMG") return;
          if (img.classList.contains("pn-spr")) {
            const fb = doc.createElement("span");
            fb.className = "pn-spr-fb";
            fb.textContent = "🥚";
            img.replaceWith(fb);
          } else if (img.classList.contains("pn-q-spr")) {
            const fb = doc.createElement("span");
            fb.className = "pn-q-spr-fb";
            fb.textContent = "🥚";
            img.replaceWith(fb);
          } else {
            img.hidden = true;
          }
        },
        true
      );
      lastRenderKey = "";
    } else {
      shadow = host.shadowRoot;
    }

    dedupeNurseryHosts();
    placeHostAtTarget(host, target);
    hideLegacyShinyQueue();
    syncThemeAttr();
    attachScreenObservers(screenEl);

    if (bootObs) {
      bootObs.disconnect();
      bootObs = null;
    }
    syncTickLoop();
    return true;
  }

  function startWatchers() {
    if (!checkAliveOrTeardown()) return;
    hideLegacyShinyQueue();

    if (typeof MutationObserver === "function" && !docAttrObs && doc.documentElement) {
      docAttrObs = new MutationObserver(() => {
        if (!checkAliveOrTeardown() || !enabled) return;
        syncThemeAttr();
        syncTickLoop();
        if (isPensionScreenActive()) scheduleRender(false);
      });
      docAttrObs.observe(doc.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "class", "data-pcg-nursery-gen"]
      });
    }

    doc.addEventListener("visibilitychange", onVisibilityChange);

    if (!ensureMounted() && typeof MutationObserver === "function" && !bootObs) {
      const target = doc.body || doc.documentElement;
      if (target) {
        bootObs = new MutationObserver((records) => {
          if (!checkAliveOrTeardown() || !enabled) return;
          if (records.every(isOwnMutationRecord)) return;
          if (ensureMounted()) {
            scheduleRender(true);
          }
        });
        bootObs.observe(target, { childList: true, subtree: true });
      }
    } else if (isPensionScreenActive() || folded) {
      scheduleRender(true);
    }
  }

  function unmount() {
    if (rafId) {
      if (root.cancelAnimationFrame) root.cancelAnimationFrame(rafId);
      else root.clearTimeout(rafId);
      rafId = 0;
    }
    if (tickTimer) {
      tickTimer();
      tickTimer = 0;
    }
    clearQuickRefreshTimers();
    root.clearTimeout(toastTimer);
    toastTimer = 0;
    clearEggHighlight();

    doc.removeEventListener("visibilitychange", onVisibilityChange);
    if (pensionClickEl) {
      pensionClickEl.removeEventListener("click", onNativePensionClick, false);
      pensionClickEl = null;
    }
    if (bootObs) {
      bootObs.disconnect();
      bootObs = null;
    }
    if (docAttrObs) {
      docAttrObs.disconnect();
      docAttrObs = null;
    }
    if (screenObs) {
      screenObs.disconnect();
      screenObs = null;
    }
    if (screenChildObs) {
      screenChildObs.disconnect();
      screenChildObs = null;
    }
    observedScreenEl = null;

    const takenOver = isTakenOver();
    if (host) {
      try { host.remove(); } catch {}
      host = null;
    }
    removeLegacyHideStyle(takenOver);

    if (!takenOver) {
      dedupeById(HOST_ID, null);
    } else {
      try {
        const nodes = doc.querySelectorAll(`#${HOST_ID}`);
        for (const n of nodes) {
          if (getNodeGen(n) === MY_GEN) n.remove();
        }
      } catch {}
    }

    shadow = null;
    lastRenderKey = "";
    forecastCache = { key: "", fc: null, normalNextNoBerry: null, normalNextBerry: null };
  }

  function setEnabled(next) {
    if (!checkAliveOrTeardown()) return;
    const want = Boolean(next);
    if (want === enabled) return;
    enabled = want;
    if (enabled) {
      startWatchers();
      // Immediately hide legacy floating queue whenever pageEmbeds is enabled
      hideLegacyShinyQueue();
      if (root.PCC && root.PCC.nursery && typeof root.PCC.nursery.updateShinyQueue === "function") {
        root.PCC.nursery.updateShinyQueue(readSave(), isPensionScreenActive());
      }
    } else {
      unmount();
      if (root.PCC && root.PCC.nursery && typeof root.PCC.nursery.updateShinyQueue === "function") {
        root.PCC.nursery.updateShinyQueue(readSave(), isPensionScreenActive());
      }
    }
  }

  function isActive() {
    if (!checkAliveOrTeardown() || !enabled) return false;
    if (!host || !host.isConnected) {
      ensureMounted();
    }
    return true;
  }

  function teardown() {
    if (isDestroyed) return;
    isDestroyed = true;
    enabled = false;
    if (domReadyBound) {
      doc.removeEventListener("DOMContentLoaded", init);
      domReadyBound = false;
    }
    if (typeof unsubPrefs === "function") {
      try { unsubPrefs(); } catch {}
      unsubPrefs = null;
    }
    unmount();
    if (root.__PCG_EMBED_NURSERY_TEARDOWN__ === teardown) {
      delete root.__PCG_EMBED_NURSERY_TEARDOWN__;
    }
  }

  root.__PCG_EMBED_NURSERY_TEARDOWN__ = teardown;

  // ---------------------------------------------------------------------------
  // 8. Export & Prefs Wiring
  // ---------------------------------------------------------------------------
  const api = {
    __initialized: true,
    __gen: MY_GEN,
    isActive,
    setEnabled,
    unmount,
    destroy: teardown,
    refresh: () => render(true)
  };
  root.PCG_EMBED_NURSERY = api;

  function init() {
    domReadyBound = false;
    if (!checkAliveOrTeardown()) return;
    const qol = root.PCG_QOL;
    if (qol && typeof qol.getPref === "function") {
      setEnabled(qol.getPref("pageEmbeds") !== false);
      if (typeof qol.onPrefsChange === "function") {
        unsubPrefs = qol.onPrefsChange((prefs) => {
          if (!checkAliveOrTeardown()) return;
          setEnabled(!prefs || prefs.pageEmbeds !== false);
        });
      }
      if (typeof qol.ready === "function") {
        qol.ready().then((prefs) => {
          if (!checkAliveOrTeardown()) return;
          setEnabled(!prefs || prefs.pageEmbeds !== false);
        });
      }
    } else {
      setEnabled(true);
    }
  }

  if (doc.readyState === "loading") {
    domReadyBound = true;
    doc.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
