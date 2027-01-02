/* Poke'Catch Unified MV3 — Underground Daily Plan Snapshot Bridge & Sequential Dispatcher
 * Owns:
 *  - buildUgPlanSnapshot(): builds exact dispatch-ordered snapshot (#1, #2, ...) from PCC.planner
 *    with exact recommended start floors (slot.from), exact geode/candy projections, team details,
 *    and Mega Stone conflict detection.
 *  - detectMegaConflicts(plan, save): classifies every required Mega Stone as
 *    'ready' | 'need_equip' | 'blocked_by_other'.
 *  - window 'pcg-ug-cmd' listener for PCG_UG_PLAN_GET / PCG_UG_PLAN_RUN / PCG_UG_PLAN_CONFIG /
 *    PCG_UG_DISPATCH (stageOnly / stageAndDepart / unmegaAndDepart).
 *  - Post-reload auto-resume via sessionStorage['pcg:ug-dispatch-resume'] when user explicitly
 *    opted into autoUnmegaForUnderground (default: false).
 *
 * STRICT INVARIANT: Never mutates game localStorage directly. Batch unmega is ONLY triggered
 * via opt-in 'pcg-exp-unmega-batch' CustomEvent to src/exp-bridge.js after backup.
 */
/* global chrome */

(function (root) {
  "use strict";

  if (root.PCG_UG_DISPATCH && root.PCG_UG_DISPATCH.__initialized) {
    return;
  }

  const SAVE_KEY = "gachamon-save-v1";
  const PREFS_STORAGE_KEY = "pcgComp.qolPrefs";
  const RESUME_STORAGE_KEY = "pcg:ug-dispatch-resume";
  const RESUME_TTL_MS = 3 * 60 * 1000;
  const MUTEX_OWNER = "ug-dispatch";
  const MUTEX_TTL_MS = 120000;
  const PREEMPTABLE_MUTEX_OWNERS = new Set(["shiny-steer", "hunt-queue", "offline-reroll", "mega-dex"]);
  const PREEMPT_WAIT_MS = 1600;
  const PREEMPT_POLL_MS = 120;
  const TOAST_HOST_ID = "pcg-ug-dispatch-toast";
  const TOAST_STYLE_ID = "pcg-ug-dispatch-toast-style";
  const UI_FONT_FAMILY =
    (root.PCG_QOL && root.PCG_QOL.UI_FONT_FAMILY) ||
    "'Plus Jakarta Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";

  const REGULAR_MEGA_GEMS = [
    ["venusaurite", 70031, 3], ["charizardite-x", 70061, 6], ["charizardite-y", 70062, 6], ["blastoisinite", 70091, 9],
    ["beedrillite", 70151, 15], ["pidgeotite", 70181, 18], ["alakazite", 70651, 65], ["slowbronite", 70801, 80],
    ["gengarite", 70941, 94], ["kangaskhanite", 71151, 115], ["pinsirite", 71271, 127], ["gyaradosite", 71301, 130],
    ["aerodactylite", 71421, 142], ["ampharosite", 71811, 181], ["steelixite", 72081, 208], ["scizorite", 72121, 212],
    ["heracronite", 72141, 214], ["houndoominite", 72291, 229], ["tyranitarite", 72481, 248], ["sceptilite", 72541, 254],
    ["blazikenite", 72571, 257], ["swampertite", 72601, 260], ["gardevoirite", 72821, 282], ["sablenite", 73021, 302],
    ["mawilite", 73031, 303], ["aggronite", 73061, 306], ["medichamite", 73081, 308], ["manectite", 73101, 310],
    ["sharpedonite", 73191, 319], ["cameruptite", 73231, 323], ["altarianite", 73341, 334], ["banettite", 73541, 354],
    ["absolite", 73591, 359], ["glalitite", 73621, 362], ["salamencite", 73731, 373], ["metagrossite", 73761, 376],
    ["lopunnite", 74281, 428], ["garchompite", 74451, 445], ["lucarionite", 74481, 448], ["abomasite", 74601, 460],
    ["galladite", 74751, 475], ["audinite", 75311, 531]
  ];
  const REGULAR_MEGA_BY_ID = Object.fromEntries(
    REGULAR_MEGA_GEMS.map(([key, megaId, baseId]) => [megaId, { key, megaId, baseId }])
  );
  const REGULAR_MEGA_BY_KEY = Object.fromEntries(
    REGULAR_MEGA_GEMS.map(([key, megaId, baseId]) => [key, { key, megaId, baseId }])
  );
  const SINGLE_FORMS_FALLBACK = [386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720];
  const TEAM_APART_FALLBACK = [[643, [64602]], [644, [64601]]];

  const TASTE_STAT_LABELS = { atk: "攻击", def: "防御", spa: "特攻", spd: "特防", spe: "速度" };

  let dispatching = false;
  let preemptWaiters = 0;
  let dispatchStarting = false;
  let dispatchStatus = {
    active: false,
    mode: "",
    step: 0,
    total: 0,
    currentBay: null,
    message: "",
    done: false,
    error: "",
    stoppedByReceiptMismatch: false,
    updatedAt: 0
  };
  let reqSeq = 0;
  let syncTimer = 0;
  let lastSyncSig = "";
  let lastSaveRaw = "";
  let toastTimer = 0;

  function setDispatchStatus(patch, syncNow = true) {
    dispatchStatus = Object.assign({}, dispatchStatus, patch || {}, { updatedAt: Date.now() });
    if (syncNow) scheduleSync(true);
  }

  function isPreemptableMutexHolder(mtx) {
    if (!mtx || typeof mtx.owner !== "function") return false;
    if (root.PCG_QOL?.getPrefs?.()?.globalPause) return false;
    const holder = mtx.owner();
    return Boolean(holder && PREEMPTABLE_MUTEX_OWNERS.has(String(holder)));
  }

  async function acquireDispatchMutexWithPreempt(mtx) {
    if (!mtx || typeof mtx.acquire !== "function") return true;
    if (mtx.acquire(MUTEX_OWNER, MUTEX_TTL_MS)) return true;
    if (!isPreemptableMutexHolder(mtx)) return false;
    preemptWaiters++;
    try {
      const deadline = Date.now() + PREEMPT_WAIT_MS;
      while (Date.now() < deadline) {
        await new Promise((r) => root.setTimeout(r, PREEMPT_POLL_MS));
        if (mtx.acquire(MUTEX_OWNER, MUTEX_TTL_MS)) return true;
        if (root.PCG_QOL?.getPrefs?.()?.globalPause) break;
        const holder = typeof mtx.owner === "function" ? mtx.owner() : "";
        if (holder && !PREEMPTABLE_MUTEX_OWNERS.has(String(holder))) break;
      }
      return Boolean(mtx.acquire(MUTEX_OWNER, MUTEX_TTL_MS));
    } finally {
      preemptWaiters = Math.max(0, preemptWaiters - 1);
    }
  }

  // ===========================================================================
  // 1. Safe Helpers (Save, Prefs, Messaging, Stitch Direction B Toast)
  // ===========================================================================
  function getPCC() {
    return root.PCC || null;
  }

  function readLiveSave() {
    try {
      const P = getPCC();
      if (P && P.save && typeof P.save.read === "function") {
        const s = P.save.read();
        if (s) return s;
      }
    } catch {}
    try {
      if (root.PCG_QOL && typeof root.PCG_QOL.readSave === "function") {
        return root.PCG_QOL.readSave();
      }
    } catch {}
    return null;
  }

  function readRawSave() {
    try {
      if (root.PCG_QOL && typeof root.PCG_QOL.readRawSave === "function") {
        return root.PCG_QOL.readRawSave();
      }
    } catch {}
    try {
      return root.localStorage ? root.localStorage.getItem(SAVE_KEY) || "" : "";
    } catch {}
    return "";
  }

  function getOwnerKey(save) {
    if (!save || !save.trainer) return "";
    return JSON.stringify([save.trainer.id ?? null, save.trainer.since ?? null]);
  }

  function getCurrentDay() {
    try {
      const P = getPCC();
      if (P && typeof P.parisDay === "function") {
        return P.parisDay(typeof P.now === "function" ? P.now() : Date.now());
      }
    } catch {}
    return "";
  }

  function dexName(id) {
    const n = Number(id);
    try {
      const P = getPCC();
      if (P && P.dex && typeof P.dex.name === "function") {
        const name = P.dex.name(id);
        if (name && name !== "#" + id && (!Number.isFinite(n) || name !== "#" + n)) return name;
      }
    } catch {}
    try {
      if (root.MegaDexOverlay && typeof root.MegaDexOverlay.speciesName === "function") {
        const name = root.MegaDexOverlay.speciesName(id);
        if (name) return name;
      }
    } catch {}
    return "#" + id;
  }

  function itemName(key) {
    try {
      const P = getPCC();
      if (P && P.dex && typeof P.dex.itemName === "function") return P.dex.itemName(key);
    } catch {}
    return String(key || "");
  }

  function themeLabel(key) {
    try {
      const P = getPCC();
      const themes = P && P.data && P.data.under && Array.isArray(P.data.under.themes) ? P.data.under.themes : [];
      const hit = themes.find((t) => t && t.key === key);
      if (hit && hit.name) return hit.name;
    } catch {}
    return String(key || "");
  }

  function round2(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.round(n * 100) / 100;
  }

  function safeSendMessage(message) {
    if (root.PCG_QOL && typeof root.PCG_QOL.sendMessage === "function") {
      return root.PCG_QOL.sendMessage(message);
    }
    if (typeof chrome === "undefined" || !chrome.runtime || typeof chrome.runtime.sendMessage !== "function") {
      return Promise.resolve({ ok: false, error: "runtime_unavailable" });
    }
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (res) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            resolve({ ok: false, error: String(chrome.runtime.lastError.message || "") });
            return;
          }
          resolve(res || { ok: true });
        });
      } catch (err) {
        resolve({ ok: false, error: String((err && err.message) || err) });
      }
    });
  }

  async function readAutoUnmegaPref() {
    // Strictly default false! Check live storage first so keys not yet in qol-core DEFAULT_PREFS are honored.
    try {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        const stored = await new Promise((resolve) => {
          try {
            chrome.storage.local.get([PREFS_STORAGE_KEY], (items) => {
              if (chrome.runtime && chrome.runtime.lastError) {
                resolve(null);
                return;
              }
              resolve(items && items[PREFS_STORAGE_KEY] ? items[PREFS_STORAGE_KEY] : null);
            });
          } catch {
            resolve(null);
          }
        });
        if (stored && typeof stored === "object" && Object.prototype.hasOwnProperty.call(stored, "autoUnmegaForUnderground")) {
          return stored.autoUnmegaForUnderground === true || stored.autoUnmegaForUnderground === 1;
        }
      }
    } catch {}
    try {
      if (root.PCG_QOL && root.PCG_QOL.prefs && Object.prototype.hasOwnProperty.call(root.PCG_QOL.prefs, "autoUnmegaForUnderground")) {
        return root.PCG_QOL.prefs.autoUnmegaForUnderground === true;
      }
      if (root.PCG_QOL && typeof root.PCG_QOL.getPref === "function") {
        const v = root.PCG_QOL.getPref("autoUnmegaForUnderground");
        if (typeof v === "boolean") return v;
      }
    } catch {}
    return false;
  }

  function ensureToastStyle() {
    if (document.getElementById(TOAST_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = TOAST_STYLE_ID;
    style.textContent = `
#${TOAST_HOST_ID}[hidden] { display: none !important; }
#${TOAST_HOST_ID} {
  position: fixed;
  right: 18px;
  bottom: 22px;
  z-index: 2147483645;
  width: min(380px, calc(100vw - 28px));
  background: #ffffff;
  color: #161e2e;
  border: 1px solid #e1e7f0;
  border-left: 4px solid #d94834;
  border-radius: 12px;
  padding: 12px 14px;
  box-shadow: 0 12px 28px rgba(22, 30, 46, 0.14), 0 2px 6px rgba(22, 30, 46, 0.06);
  font-family: ${UI_FONT_FAMILY};
  font-size: 12.5px;
  line-height: 1.5;
}
#${TOAST_HOST_ID}[data-kind="ok"] { border-left-color: #15803d; }
#${TOAST_HOST_ID}[data-kind="warn"] { border-left-color: #b45309; }
#${TOAST_HOST_ID}[data-kind="info"] { border-left-color: #2563eb; }
#${TOAST_HOST_ID} .pcg-ug-t-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}
#${TOAST_HOST_ID} .pcg-ug-t-title {
  font-weight: 700;
  font-size: 13px;
  color: #161e2e;
}
#${TOAST_HOST_ID} .pcg-ug-t-close {
  border: none;
  background: transparent;
  color: #64748b;
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 6px;
}
#${TOAST_HOST_ID} .pcg-ug-t-close:hover { background: #f1f5f9; color: #161e2e; }
#${TOAST_HOST_ID} .pcg-ug-t-body {
  color: #475569;
  white-space: pre-line;
  word-break: break-word;
}`;
    (document.head || document.documentElement).appendChild(style);
  }

  function showToast(title, text, kind = "info", ttl = 6500) {
    try {
      const body = document.body || document.documentElement;
      if (!body) return;
      ensureToastStyle();
      let el = document.getElementById(TOAST_HOST_ID);
      if (!el) {
        el = document.createElement("div");
        el.id = TOAST_HOST_ID;
        el.innerHTML =
          '<div class="pcg-ug-t-head"><span class="pcg-ug-t-title"></span><button type="button" class="pcg-ug-t-close" aria-label="关闭">×</button></div>' +
          '<div class="pcg-ug-t-body"></div>';
        el.querySelector(".pcg-ug-t-close").addEventListener("click", () => {
          el.hidden = true;
        });
        body.appendChild(el);
      }
      el.dataset.kind = kind || "info";
      el.querySelector(".pcg-ug-t-title").textContent = String(title || "地下洞窟派遣");
      el.querySelector(".pcg-ug-t-body").textContent = String(text || "");
      el.hidden = false;
      root.clearTimeout(toastTimer);
      if (ttl > 0) {
        toastTimer = root.setTimeout(() => {
          if (el) el.hidden = true;
        }, ttl);
      }
    } catch {}
  }

  // ===========================================================================
  // 2. Mega Stone Conflict Detector
  // ===========================================================================
  function readStonePair(saveState, stoneKey, isShiny) {
    const bucket = isShiny ? saveState?.mega?.s : saveState?.mega?.g;
    const pair = bucket && bucket[stoneKey];
    if (!Array.isArray(pair)) return [0, 0];
    return [Math.max(0, Math.floor(+pair[0] || 0)), Math.max(0, Math.floor(+pair[1] || 0))];
  }

  function hasUid(list, uidStr) {
    return Array.isArray(list) && list.some((m) => m && m.uid != null && String(m.uid) === uidStr);
  }

  function checkHolderUnmegaWhy(saveState, mon) {
    if (!saveState || !mon) return "无法读取持有者信息。";
    const entry = REGULAR_MEGA_BY_ID[mon.id];
    if (!entry) return "持有者不属于可卸下的常规超级进化形态。";
    const [, used] = readStonePair(saveState, entry.key, Boolean(mon.shiny));
    if (used <= 0) return "该超级进化没有可取回的超级石记录。";
    const uidStr = mon.uid != null ? String(mon.uid) : "";
    if (!uidStr) return "缺少个体 UID，无法定位持有者。";
    const penMons = Array.isArray(saveState.pension?.mons) ? saveState.pension.mons.map((e) => e?.mon) : [];
    if (hasUid(penMons, uidStr)) return "持有者正在培育屋中，无法卸下超级石。";
    const ugMons = Array.isArray(saveState.under?.slots)
      ? saveState.under.slots.flatMap((s) => (Array.isArray(s?.mons) ? s.mons : []))
      : [];
    if (hasUid(ugMons, uidStr)) return "持有者正在地下通道远征中，无法卸下超级石。";
    const tradeMons = [
      saveState.tradeOut?.mon,
      ...(Array.isArray(saveState.worldOuts) ? saveState.worldOuts.map((e) => e?.mon) : []),
      saveState.tradeIn?.mon,
      ...(Array.isArray(saveState.mktOut) ? saveState.mktOut.map((e) => e?.mon) : [])
    ];
    if (hasUid(tradeMons, uidStr)) return "持有者正在交易或寄售中，无法卸下超级石。";
    return null;
  }

  function findMegaHolders(saveState, megaId, isShiny, excludeUids) {
    const out = [];
    const pcMons = Array.isArray(saveState?.mons) ? saveState.mons : [];
    const protectedUids = new Set();
    try {
      const snap = root.PCC?.mdAddon?.state?.getSnapshot?.(saveState);
      if (Array.isArray(snap?.team)) {
        for (const u of snap.team) if (u != null && u !== "") protectedUids.add(String(u));
      }
    } catch { /* ignore */ }
    for (const [k, ids] of Object.entries(saveState?.eventTeams || {})) {
      if (/^zone:90\d+$/.test(k) && Array.isArray(ids)) {
        for (const u of ids) if (u != null && u !== "") protectedUids.add(String(u));
      }
    }
    const curTeamSet = new Set(Array.isArray(saveState?.team) ? saveState.team.map(String) : []);
    for (const m of pcMons) {
      if (!m || m.uid == null) continue;
      if (Number(m.id) !== megaId || Boolean(m.shiny) !== Boolean(isShiny)) continue;
      if (excludeUids.has(String(m.uid))) continue;
      const uStr = String(m.uid);
      const priorityPenalty = (protectedUids.has(uStr) ? 2 : 0) + (curTeamSet.has(uStr) ? 1 : 0);
      out.push({ mon: m, where: "pc", busyReason: checkHolderUnmegaWhy(saveState, m), priorityPenalty });
    }
    if (out.length > 0) {
      out.sort((a, b) => (a.priorityPenalty || 0) - (b.priorityPenalty || 0));
      return out;
    }
    // Check non-PC locations so we can give a clear reason why it's blocked
    const extraGroups = [
      ["培育屋", Array.isArray(saveState?.pension?.mons) ? saveState.pension.mons.map((e) => e?.mon) : []],
      ["地下远征中", Array.isArray(saveState?.under?.slots) ? saveState.under.slots.flatMap((s) => (Array.isArray(s?.mons) ? s.mons : [])) : []],
      ["交易/寄售中", [
        saveState?.tradeOut?.mon,
        ...(Array.isArray(saveState?.worldOuts) ? saveState.worldOuts.map((e) => e?.mon) : []),
        saveState?.tradeIn?.mon,
        ...(Array.isArray(saveState?.mktOut) ? saveState.mktOut.map((e) => e?.mon) : [])
      ]]
    ];
    for (const [label, list] of extraGroups) {
      for (const m of list) {
        if (!m || m.uid == null) continue;
        if (Number(m.id) !== megaId || Boolean(m.shiny) !== Boolean(isShiny)) continue;
        if (excludeUids.has(String(m.uid))) continue;
        out.push({ mon: m, where: label, busyReason: `持有者当前在${label}，无法自动卸下超级石。` });
      }
    }
    return out;
  }

  function detectMegaConflicts(plan, save) {
    if (!plan || !Array.isArray(plan.slots) || !plan.slots.length) return [];
    const liveSave = save || readLiveSave();
    if (!liveSave) return [];

    const pcByUid = new Map((Array.isArray(liveSave.mons) ? liveSave.mons : []).map((m) => [String(m.uid), m]));
    // Track all UIDs that are planned as Mega in this plan so we never steal a stone from another planned Mega member
    const plannedMegaUids = new Set();
    for (const slot of plan.slots) {
      for (const m of slot.team || []) {
        if (m && m.uid != null && REGULAR_MEGA_BY_ID[Number(m.id)]) {
          plannedMegaUids.add(String(m.uid));
        }
      }
      for (const ch of slot.changes || []) {
        if (ch && ch.kind === "on" && ch.uid != null) {
          plannedMegaUids.add(String(ch.uid));
        }
      }
    }

    // Track remaining ready inventory per (shiny + megaKey) and already-claimed holders
    const remainingReady = new Map();
    const claimedHolderUids = new Set();
    const getRemainingReady = (megaKey, shiny) => {
      const k = (shiny ? "s:" : "g:") + megaKey;
      if (!remainingReady.has(k)) {
        const [ready] = readStonePair(liveSave, megaKey, shiny);
        remainingReady.set(k, ready);
      }
      return remainingReady.get(k);
    };
    const consumeReady = (megaKey, shiny) => {
      const k = (shiny ? "s:" : "g:") + megaKey;
      const cur = getRemainingReady(megaKey, shiny);
      remainingReady.set(k, Math.max(0, cur - 1));
    };

    const conflicts = [];
    const seenReq = new Set();

    plan.slots.forEach((slot, idx) => {
      const order = idx + 1;
      const bay = slot.bay != null ? Number(slot.bay) : idx;
      const bayDisplay = bay + 1;
      const changesByUid = new Map(
        (Array.isArray(slot.changes) ? slot.changes : [])
          .filter((c) => c && c.uid != null)
          .map((c) => [String(c.uid), c])
      );

      for (const m of slot.team || []) {
        if (!m || m.uid == null) continue;
        const uidStr = String(m.uid);
        const change = changesByUid.get(uidStr);
        const targetId = change && change.to != null ? Number(change.to) : Number(m.id);
        const megaEntry = REGULAR_MEGA_BY_ID[targetId] || (change && change.key ? REGULAR_MEGA_BY_KEY[change.key] : null);
        if (!megaEntry) continue;

        const dedupKey = uidStr + ":" + megaEntry.key;
        if (seenReq.has(dedupKey)) continue;
        seenReq.add(dedupKey);

        const isShiny = Boolean(m.shiny);
        const [readyCount, usedCount] = readStonePair(liveSave, megaEntry.key, isShiny);
        const stoneName = (isShiny ? "异色" : "") + itemName(megaEntry.key);
        const liveMon = pcByUid.get(uidStr) || null;

        // Friend lend Mega is already Mega on friend's side
        if (m.lent || (liveMon && Number(liveMon.id) === megaEntry.megaId)) {
          conflicts.push({
            order,
            bay,
            bayDisplay,
            theme: slot.theme || "",
            themeName: themeLabel(slot.theme),
            uid: uidStr,
            monId: megaEntry.megaId,
            baseId: megaEntry.baseId,
            monName: (isShiny ? "异色 " : "") + dexName(megaEntry.megaId),
            baseName: (isShiny ? "异色 " : "") + dexName(megaEntry.baseId),
            shiny: isShiny,
            megaKey: megaEntry.key,
            stoneName,
            status: "ready",
            readyCount,
            usedCount,
            canAutoUnmega: false
          });
          continue;
        }

        // Planned mon is NOT yet Mega-evolved: check if stone is free in inventory
        if (getRemainingReady(megaEntry.key, isShiny) > 0) {
          consumeReady(megaEntry.key, isShiny);
          conflicts.push({
            order,
            bay,
            bayDisplay,
            theme: slot.theme || "",
            themeName: themeLabel(slot.theme),
            uid: uidStr,
            monId: megaEntry.megaId,
            baseId: megaEntry.baseId,
            monName: (isShiny ? "异色 " : "") + dexName(megaEntry.megaId),
            baseName: (isShiny ? "异色 " : "") + dexName(megaEntry.baseId),
            shiny: isShiny,
            megaKey: megaEntry.key,
            stoneName,
            status: "need_equip",
            readyCount,
            usedCount,
            canAutoUnmega: false
          });
          continue;
        }

        // Stone is not free in inventory -> find which other Pokémon holds it
        const excludeUids = new Set([uidStr, ...plannedMegaUids, ...claimedHolderUids]);
        const holders = findMegaHolders(liveSave, megaEntry.megaId, isShiny, excludeUids);
        // Prefer an unblocked PC holder if multiple exist
        const chosen = holders.find((h) => !h.busyReason) || holders[0] || null;
        if (chosen && chosen.mon && chosen.mon.uid != null) {
          claimedHolderUids.add(String(chosen.mon.uid));
        }

        conflicts.push({
          order,
          bay,
          bayDisplay,
          theme: slot.theme || "",
          themeName: themeLabel(slot.theme),
          uid: uidStr,
          monId: megaEntry.megaId,
          baseId: megaEntry.baseId,
          monName: (isShiny ? "异色 " : "") + dexName(megaEntry.megaId),
          baseName: (isShiny ? "异色 " : "") + dexName(megaEntry.baseId),
          shiny: isShiny,
          megaKey: megaEntry.key,
          stoneName,
          status: "blocked_by_other",
          readyCount,
          usedCount,
          holderUid: chosen && chosen.mon ? String(chosen.mon.uid) : "",
          holderId: chosen && chosen.mon ? Number(chosen.mon.id) : megaEntry.megaId,
          holderName: chosen && chosen.mon ? (chosen.mon.shiny ? "异色 " : "") + dexName(chosen.mon.id) : "未知持有者",
          holderLevel: chosen && chosen.mon ? Math.floor(+chosen.mon.level || 1) : 0,
          holderWhere: chosen ? chosen.where : "",
          holderBusyReason: chosen ? chosen.busyReason : "库存不足且未找到可卸下该超级石的其他宝可梦。",
          canAutoUnmega: Boolean(chosen && chosen.mon && !chosen.busyReason)
        });
      }
    });

    return conflicts;
  }

  // ===========================================================================
  // 3. Plan Snapshot Builder (buildUgPlanSnapshot)
  // ===========================================================================
  function extractTasteInfo(mon) {
    const mults = mon && mon.tasteMultipliers && typeof mon.tasteMultipliers === "object" ? mon.tasteMultipliers : null;
    if (!mults) return { tastePct: null, tasteText: "" };
    const parts = [];
    let bestDelta = 0;
    for (const [stat, label] of Object.entries(TASTE_STAT_LABELS)) {
      const mult = Number(mults[stat]);
      if (!Number.isFinite(mult) || mult === 1) continue;
      const pct = Math.round((mult - 1) * 1000) / 10;
      if (Math.abs(pct) > Math.abs(bestDelta)) bestDelta = pct;
      parts.push(`${label} ${pct > 0 ? "+" : ""}${pct}%`);
    }
    return {
      tastePct: parts.length ? bestDelta : null,
      tasteText: parts.join(" · ")
    };
  }

  function extractSlotGeodes(slot, isOnline) {
    const src =
      (isOnline && Array.isArray(slot?.review?.expected?.geodes) && slot.review.expected.geodes) ||
      (Array.isArray(slot?.expected?.geodes) && slot.expected.geodes) ||
      (Array.isArray(slot?.exact?.geodes) && slot.exact.geodes) ||
      (Array.isArray(slot?.geodes) && slot.geodes) ||
      (Array.isArray(slot?.review?.expected?.geodes) && slot.review.expected.geodes) ||
      [0, 0, 0, 0, 0];
    const arr = [0, 1, 2, 3, 4].map((i) => round2(src[i] || 0));
    return {
      arr,
      obj: {
        common: arr[0],
        uncommon: arr[1],
        rare: arr[2],
        legend: arr[3],
        supreme: arr[4]
      }
    };
  }

  const VALID_PRECISIONS = new Set(["standard", "fast", "precise"]);
  const VALID_FLOOR_MODES = new Set(["auto", "local", "mean"]);

  function normalizePrecisionKey(val) {
    const k = String(val || "");
    return VALID_PRECISIONS.has(k) ? k : "standard";
  }

  function normalizeFloorModeKey(val) {
    const k = String(val || "");
    return VALID_FLOOR_MODES.has(k) ? k : "auto";
  }

  function readPlannerState(save) {
    const P = getPCC();
    const planner = P && P.planner ? P.planner : null;
    if (!planner) {
      return {
        available: false,
        running: false,
        progress: "",
        error: "",
        out: null,
        valid: false,
        staging: false,
        pendingOrder: null,
        config: null,
        useFriends: false,
        goal: "legend",
        precision: "standard",
        budget: 240,
        reviewCount: 16,
        stableDay: true,
        skipConfirm80: false,
        floorMode: "auto",
        cadence81: "free",
        reserveMode: "adaptive",
        ancientMode: "auto",
        darkMode: "auto",
        effectiveOnline: false,
        solo: Boolean(P && P.data && P.data.solo)
      };
    }

    let cfg = null;
    if (typeof planner.getConfig === "function") {
      try {
        const c = planner.getConfig();
        if (c && typeof c === "object") cfg = c;
      } catch {}
    }

    if (typeof planner.getState === "function") {
      try {
        const s = planner.getState();
        if (s && typeof s === "object") {
          return Object.assign({ available: true }, s, {
            config: s.config && typeof s.config === "object" ? s.config : cfg
          });
        }
      } catch {}
    }

    // Safe fallback if PCC.planner.getState() is not yet exposed
    const cur = typeof planner.current === "function" ? planner.current(save) : null;
    const out = cur || planner.result || null;
    const valid = Boolean(out && out.ok && (typeof planner.validPlan === "function" ? planner.validPlan(out, save) : Boolean(cur)));
    const safeCfg = cfg || {};
    const prec = normalizePrecisionKey(safeCfg.precision);
    const stableDay = typeof safeCfg.stableDay === "boolean" ? safeCfg.stableDay : prec !== "fast";
    return {
      available: true,
      running: Boolean(planner.busy && !(P.underPlan && P.underPlan.staging)),
      progress: String(planner.progress || ""),
      stage: "",
      used: 0,
      budgetUsed: 0,
      parallel: 0,
      beganAt: 0,
      error: String(planner.error || ""),
      out,
      valid,
      staging: Boolean(P.underPlan && P.underPlan.staging),
      pendingOrder: null,
      config: cfg,
      useFriends: Boolean(safeCfg.useFriends ?? safeCfg.considerFriends ?? false),
      goal: String(safeCfg.goal || out?.goal || "legend"),
      precision: prec,
      budget: Number.isFinite(Number(safeCfg.budget)) ? Number(safeCfg.budget) : (prec === "fast" ? 160 : 240),
      reviewCount: Number.isFinite(Number(safeCfg.reviewCount)) ? Number(safeCfg.reviewCount) : (prec === "precise" ? 192 : prec === "fast" ? 12 : 16),
      stableDay,
      skipConfirm80: typeof safeCfg.skipConfirm80 === "boolean" ? safeCfg.skipConfirm80 : !stableDay,
      floorMode: normalizeFloorModeKey(safeCfg.floorMode),
      cadence81: String(safeCfg.cadence81 || "free"),
      reserveMode: String(safeCfg.reserveMode || "adaptive"),
      ancientMode: String(safeCfg.ancientMode || "auto"),
      darkMode: String(safeCfg.darkMode || "auto"),
      effectiveOnline: typeof safeCfg.effectiveOnline === "boolean"
        ? safeCfg.effectiveOnline
        : Boolean(P.floorReview && typeof P.floorReview.mode === "function" ? P.floorReview.mode() : out?.online),
      solo: typeof safeCfg.solo === "boolean" ? safeCfg.solo : Boolean(P.data && P.data.solo)
    };
  }

  function resolvePlannerConfig(state, out) {
    const P = getPCC();
    const cfg = (state && state.config && typeof state.config === "object")
      ? state.config
      : (P && P.planner && typeof P.planner.getConfig === "function"
          ? (() => { try { return P.planner.getConfig() || {}; } catch { return {}; } })()
          : {});

    const precision = normalizePrecisionKey(cfg.precision ?? state?.precision);
    const stableDay = typeof cfg.stableDay === "boolean"
      ? cfg.stableDay
      : (typeof state?.stableDay === "boolean" ? state.stableDay : precision !== "fast");
    const skipConfirm80 = typeof cfg.skipConfirm80 === "boolean"
      ? cfg.skipConfirm80
      : (typeof state?.skipConfirm80 === "boolean" ? state.skipConfirm80 : !stableDay);
    const budgetRaw = cfg.budget ?? state?.budget;
    const budget = Number.isFinite(Number(budgetRaw)) && Number(budgetRaw) > 0
      ? Math.round(Number(budgetRaw))
      : (precision === "fast" ? 160 : 240);
    const reviewRaw = cfg.reviewCount ?? state?.reviewCount;
    const reviewCount = Number.isFinite(Number(reviewRaw)) && Number(reviewRaw) > 0
      ? Math.round(Number(reviewRaw))
      : (precision === "precise" ? 192 : precision === "fast" ? 12 : 16);

    let storeFloorMode = "auto";
    try {
      if (P && P.store && typeof P.store.get === "function") {
        storeFloorMode = P.store.get("floorMode", "auto");
      }
    } catch {}
    const floorMode = normalizeFloorModeKey(cfg.floorMode ?? state?.floorMode ?? storeFloorMode);

    let liveFloorReviewOnline = null;
    try {
      if (P && P.floorReview && typeof P.floorReview.mode === "function") {
        liveFloorReviewOnline = Boolean(P.floorReview.mode());
      }
    } catch {}
    const effectiveOnline = typeof cfg.effectiveOnline === "boolean"
      ? cfg.effectiveOnline
      : (typeof state?.effectiveOnline === "boolean"
          ? state.effectiveOnline
          : (liveFloorReviewOnline !== null ? liveFloorReviewOnline : Boolean(out && out.online)));
    const solo = typeof cfg.solo === "boolean"
      ? cfg.solo
      : (typeof state?.solo === "boolean" ? state.solo : Boolean(P && P.data && P.data.solo));

    return {
      goal: String(cfg.goal || out?.goal || state?.goal || "legend"),
      useFriends: Boolean(cfg.useFriends ?? cfg.considerFriends ?? state?.useFriends ?? state?.considerFriends ?? false),
      precision,
      budget,
      reviewCount,
      stableDay,
      skipConfirm80,
      floorMode,
      effectiveOnline,
      solo,
      cadence81: String(cfg.cadence81 || state?.cadence81 || "free"),
      reserveMode: String(cfg.reserveMode || state?.reserveMode || "adaptive"),
      ancientMode: String(cfg.ancientMode || state?.ancientMode || "auto"),
      darkMode: String(cfg.darkMode || state?.darkMode || "auto")
    };
  }

  function computePendingOrderSnapshot(state, out, save) {
    const actualRunN = save && save.under && Number.isFinite(Number(save.under.n))
      ? Number(save.under.n)
      : 0;
    const rawPo = state && state.pendingOrder && typeof state.pendingOrder === "object"
      ? state.pendingOrder
      : null;

    // If PCC.planner.getState() already provides the structured pendingOrder contract, normalize cleanly
    if (rawPo && ("expectedRunN" in rawPo || "remainingBays" in rawPo)) {
      const nextRaw = rawPo.next && typeof rawPo.next === "object" ? rawPo.next : null;
      const nextBay = nextRaw && Number.isFinite(Number(nextRaw.bay)) ? Number(nextRaw.bay) : null;
      const expectedRunN = rawPo.expectedRunN != null && Number.isFinite(Number(rawPo.expectedRunN))
        ? Number(rawPo.expectedRunN)
        : (nextRaw && nextRaw.runN != null && Number.isFinite(Number(nextRaw.runN)) ? Number(nextRaw.runN) : null);
      const poActual = Number.isFinite(Number(rawPo.actualRunN)) ? Number(rawPo.actualRunN) : actualRunN;
      const remainingBays = Array.isArray(rawPo.remainingBays)
        ? rawPo.remainingBays.map(Number).filter(Number.isFinite)
        : [];
      return {
        outOfOrder: Boolean(rawPo.outOfOrder),
        reason: String(rawPo.reason || (rawPo.outOfOrder ? "order" : "")),
        expectedRunN,
        actualRunN: poActual,
        next: nextRaw && nextBay != null
          ? {
              idx: Number.isFinite(Number(nextRaw.idx)) ? Number(nextRaw.idx) : 0,
              bay: nextBay,
              bay1: Number.isFinite(Number(nextRaw.bay1)) ? Number(nextRaw.bay1) : (nextBay + 1),
              runN: nextRaw.runN != null && Number.isFinite(Number(nextRaw.runN)) ? Number(nextRaw.runN) : expectedRunN,
              from: Number.isFinite(Number(nextRaw.from)) ? Number(nextRaw.from) : 1
            }
          : null,
        remainingBays
      };
    }

    // Fallback: compute cleanly from out.slots + live active bays + liveSave.under.n
    if (!out || !out.ok || !Array.isArray(out.slots) || !out.slots.length || !save || !save.under) {
      return null;
    }
    const curDay = getCurrentDay();
    if (out.day && curDay && out.day !== curDay) return null;

    const activeBays = new Set(
      (Array.isArray(save.under.slots) ? save.under.slots : [])
        .map((x) => (x && x.bay != null ? Number(x.bay) : NaN))
        .filter(Number.isFinite)
    );
    const pending = [];
    for (let idx = 0; idx < out.slots.length; idx++) {
      const sl = out.slots[idx];
      if (!sl || sl.bay == null) continue;
      const bayNum = Number(sl.bay);
      if (!Number.isFinite(bayNum)) continue;
      if (!activeBays.has(bayNum)) {
        pending.push({ idx, sl, bay: bayNum });
      }
    }
    if (!pending.length) return null;

    const first = pending[0];
    let skippedAhead = false;
    for (let j = first.idx + 1; j < out.slots.length; j++) {
      const laterBay = Number(out.slots[j] && out.slots[j].bay);
      if (Number.isFinite(laterBay) && activeBays.has(laterBay)) {
        skippedAhead = true;
        break;
      }
    }
    const expectedRunN = first.sl.runN != null && Number.isFinite(Number(first.sl.runN))
      ? Number(first.sl.runN)
      : null;
    const isOrderDrift = Boolean(skippedAhead || (rawPo && rawPo.outOfOrder));
    const runNDrifted = Boolean(!out.online && expectedRunN != null && actualRunN !== expectedRunN);
    const outOfOrder = isOrderDrift || runNDrifted;
    const reason = isOrderDrift ? "order" : (runNDrifted ? "runN" : "");

    return {
      outOfOrder,
      reason,
      expectedRunN,
      actualRunN,
      next: {
        idx: first.idx,
        bay: first.bay,
        bay1: first.bay + 1,
        runN: expectedRunN,
        from: Number.isFinite(Number(first.sl.from)) ? Number(first.sl.from) : 1
      },
      remainingBays: pending.map((p) => p.bay)
    };
  }

  function buildClaimOrderSnapshot(save) {
    const empty = { orderMatters: false, takeOrder: [] };
    const P = getPCC();
    if (!save || !P || !P.underground || typeof P.underground.analyze !== "function") return empty;
    try {
      const now = typeof P.now === "function" ? P.now() : Date.now();
      const info = P.underground.analyze(save, now);
      if (!info || !info.ready || !Array.isArray(info.takeOrder)) return empty;
      const runs = Array.isArray(info.runs) ? info.runs : [];
      const seenFresh = new Set();
      const takeOrder = [];
      for (const entry of info.takeOrder) {
        // CRITICAL: src/underground.js:318 returns 0-indexed bay integers ([2, 0, 1]), NOT { bay } objects.
        // Handle both integer entries and object entries defensively.
        const isObj = entry != null && typeof entry === "object";
        const bayNum = isObj ? Number(entry.bay ?? entry.slot?.bay) : Number(entry);
        if (!Number.isFinite(bayNum)) continue;
        const run = runs.find((r) => r && Number(r.bay) === bayNum) || null;
        const fossilList = run
          ? (Array.isArray(run.fossilsNow) ? run.fossilsNow : (Array.isArray(run.fossils) ? run.fossils : []))
          : [];
        let shinyCount = 0;
        let freshShinyCount = 0;
        for (const f of fossilList) {
          if (!f || !f.shiny) continue;
          shinyCount++;
          if (!f.dup && !seenFresh.has(f.id)) {
            freshShinyCount++;
            seenFresh.add(f.id);
          }
        }
        const themeKey = String((run && run.theme) || (isObj && (entry.theme || entry.slot?.theme)) || "");
        const fossilCount = run
          ? fossilList.length
          : (isObj && Number.isFinite(Number(entry.fossilCount ?? entry.fossils))
              ? Number(entry.fossilCount ?? entry.fossils)
              : 0);
        takeOrder.push({
          bay: bayNum,
          bay1: bayNum + 1,
          bayDisplay: bayNum + 1,
          id: (run && run.id) || (isObj && (entry.id || entry.slot?.id)) || null,
          theme: themeKey,
          themeName: (run && run.themeName) || themeLabel(themeKey),
          fossilCount,
          fossils: fossilCount,
          shinyCount,
          freshShinyCount
        });
      }
      return {
        orderMatters: Boolean(info.orderMatters && takeOrder.length > 0),
        takeOrder
      };
    } catch {
      return empty;
    }
  }

  function normalizeSlotAlternatives(slot, isOnline, selectedFrom) {
    if (!slot || !Array.isArray(slot.alternatives) || !slot.alternatives.length) return [];
    const reviews = Array.isArray(slot.reviews) ? slot.reviews : [];
    return slot.alternatives
      .filter((x) => x && Number.isFinite(Number(x.from)))
      .map((x) => {
        const altFrom = Number(x.from);
        const rev = reviews.find((r) => r && Number(r.from) === altFrom) || null;
        const geodesSrc =
          (isOnline && Array.isArray(rev?.expected?.geodes) && rev.expected.geodes) ||
          (Array.isArray(x.geodes) && x.geodes) ||
          [0, 0, 0, 0, 0];
        const geodes = [0, 1, 2, 3, 4].map((k) => round2(geodesSrc[k] || 0));
        const candy = round2(
          (isOnline && rev?.expected?.candy != null ? rev.expected.candy : null) ??
            x.candy ??
            0
        );
        const floors = x.floors != null && Number.isFinite(Number(x.floors))
          ? Math.round(Number(x.floors))
          : null;
        const meanRaw = isOnline ? (rev?.mean ?? x.avg ?? x.floors) : (x.floors ?? x.avg);
        const meanFloors = meanRaw != null && Number.isFinite(Number(meanRaw)) ? round2(meanRaw) : null;
        const p20Raw = rev?.p20;
        const p20Floors = p20Raw != null && Number.isFinite(Number(p20Raw)) ? Math.round(Number(p20Raw)) : null;
        const msRaw = isOnline ? (rev?.meanMs ?? x.avgMs ?? x.ms) : (x.ms ?? x.avgMs);
        const tripMin = Number.isFinite(Number(msRaw)) && Number(msRaw) > 0
          ? Math.max(1, Math.round(Number(msRaw) / 60000))
          : null;
        return {
          from: altFrom,
          floors,
          meanFloors,
          p20Floors,
          score: round2(x.score || 0),
          geodes,
          leg: geodes[3],
          sup: geodes[4],
          candy,
          tripMin,
          selected: altFrom === Number(selectedFrom)
        };
      });
  }

  function buildUgPlanSnapshot() {
    const P = getPCC();
    const save = readLiveSave();
    const state = readPlannerState(save);
    const out = state.out && state.out.ok ? state.out : null;
    const valid = Boolean(out && state.valid);
    const isOnline = Boolean(out && out.online);
    const config = resolvePlannerConfig(state, out);
    const plateNames = (P && P.data && P.data.plateNames) || {};

    // Friends status
    let friendsLoaded = false;
    let friendsTotal = 0;
    let friendsAvailableV = 0;
    try {
      if (P && P.friends && save) {
        friendsLoaded = Boolean(P.friends.loaded && P.friends.loaded(save));
        const offers = friendsLoaded && typeof P.friends.offers === "function" ? P.friends.offers(save) || [] : [];
        friendsTotal = offers.length;
        friendsAvailableV = offers.filter((m) => m && m.rank === 5 && !(P.friends.reason && P.friends.reason(save, m))).length;
      }
    } catch {}

    // Quota status
    let quota = null;
    try {
      if (P && P.underground && typeof P.underground.quota === "function" && save) {
        quota = P.underground.quota(save, typeof P.now === "function" ? P.now() : Date.now());
      }
    } catch {}

    // Build exact dispatch-ordered slots (#1, #2, #3...)
    const slots = [];
    if (out && Array.isArray(out.slots)) {
      const day82Now = Array.isArray(out.day82?.now) ? out.day82.now : [];
      out.slots.forEach((slot, idx) => {
        const bay = slot.bay != null ? Number(slot.bay) : idx;
        const bayDisplay = bay + 1;
        const from = Number(slot.from);
        const geo = extractSlotGeodes(slot, isOnline);
        const candy = round2(
          (isOnline && slot.review?.expected?.candy != null ? slot.review.expected.candy : null) ??
            slot.expected?.candy ??
            slot.exact?.candy ??
            slot.candy ??
            slot.review?.expected?.candy ??
            0
        );
        const floors = slot.floors != null && Number.isFinite(Number(slot.floors))
          ? Math.round(Number(slot.floors))
          : null;
        const meanFloorsRaw = isOnline
          ? (slot.review?.mean ?? slot.floors)
          : (slot.floors ?? slot.review?.mean);
        const meanFloors = meanFloorsRaw != null && Number.isFinite(Number(meanFloorsRaw)) ? round2(meanFloorsRaw) : null;
        const p20Raw = slot.review?.p20;
        const p20Floors = p20Raw != null && Number.isFinite(Number(p20Raw)) ? Math.round(Number(p20Raw)) : null;

        const tripMsRaw = isOnline
          ? (slot.review?.meanMs ?? slot.tripMs ?? slot.ms)
          : (slot.ms ?? slot.tripMs ?? slot.review?.meanMs);
        const tripMs = Number.isFinite(Number(tripMsRaw)) && Number(tripMsRaw) > 0 ? Math.round(Number(tripMsRaw)) : null;
        const tripMin = tripMs != null ? Math.max(1, Math.round(tripMs / 60000)) : null;

        const changes = (Array.isArray(slot.changes) ? slot.changes : []).map((c) => ({
          kind: c.kind || "on",
          key: c.key || "",
          stoneName: (c.shiny ? "异色" : "") + itemName(c.key),
          uid: String(c.uid ?? ""),
          from: Number(c.from || 0),
          to: Number(c.to || 0),
          shiny: Boolean(c.shiny)
        }));

        let maxFriendBonus = 0;
        const team = (Array.isArray(slot.team) ? slot.team : []).map((m) => {
          const uidStr = String(m.uid ?? "");
          const idNum = Number(m.id || 0);
          const megaEntry = REGULAR_MEGA_BY_ID[idNum] || null;
          const isMega = Boolean(megaEntry || (P && P.dex && typeof P.dex.isMega === "function" && P.dex.isMega(idNum)));
          const baseId = megaEntry
            ? megaEntry.baseId
            : (P && P.dex && typeof P.dex.baseOf === "function" ? P.dex.baseOf(idNum) : idNum);
          const ch = changes.find((c) => c.uid === uidStr);
          const megaKey = megaEntry ? megaEntry.key : (ch ? ch.key : null);
          const taste = extractTasteInfo(m);
          const fb = Number(m.friendBonus || 0);
          if (fb > maxFriendBonus) maxFriendBonus = fb;

          const liveMon = save && Array.isArray(save.mons) ? save.mons.find((x) => x && String(x.uid) === uidStr) : null;
          const hasWbt = Boolean((liveMon && liveMon.wbt) || m.wbt);
          return {
            uid: uidStr,
            id: idNum,
            name: dexName(idNum),
            level: Math.floor(+m.level || 1),
            shiny: Boolean(m.shiny),
            rank: Math.floor(+m.rank || 0),
            wbt: hasWbt,
            canRankUp: !hasWbt,
            lent: m.lent ? { name: String(m.lent.name || ""), from: String(m.lent.from || "") } : null,
            friendBonus: round2(fb),
            tastePct: taste.tastePct,
            tasteText: taste.tasteText,
            isMega,
            baseId,
            megaKey
          };
        });

        const high81 = Array.isArray(slot.high81)
          ? slot.high81
              .filter((x) => x && Number.isFinite(Number(x.floor)))
              .map((x) => ({ floor: Math.round(Number(x.floor)), t: Number(x.t || 0), guard: Boolean(x.guard) }))
          : [];
        const plates72 = Array.isArray(slot.plates72)
          ? slot.plates72
              .filter((x) => x && (x.type || x.name))
              .map((x) => ({
                floor: Number.isFinite(Number(x.floor)) ? Math.round(Number(x.floor)) : 0,
                type: String(x.type || ""),
                name: String(plateNames[x.type] || x.name || x.type || "")
              }))
          : [];
        const fossils72 = Array.isArray(slot.fossils72)
          ? slot.fossils72
              .filter((x) => x && (x.id || x.name))
              .map((x) => ({
                floor: Number.isFinite(Number(x.floor)) ? Math.round(Number(x.floor)) : 0,
                id: Number(x.id || 0),
                name: String(x.name || (x.id ? dexName(x.id) : ""))
              }))
          : [];
        const projected = day82Now.find(
          (x) =>
            x &&
            x.runN === slot.runN &&
            x.from === slot.from &&
            x.theme === slot.theme &&
            x.floors === slot.floors &&
            (!Array.isArray(x.team) || x.team.every((m, k) => String(m?.uid) === String(slot.team?.[k]?.uid)))
        ) || null;
        const nextHighFloor = projected && Number.isFinite(Number(projected.next)) && Number(projected.next) > 0
          ? Math.round(Number(projected.next))
          : null;
        const alternatives = normalizeSlotAlternatives(slot, isOnline, Number.isFinite(from) ? from : 1);

        slots.push({
          order: idx + 1,
          bay,
          bay1: bayDisplay,
          bayDisplay,
          theme: String(slot.theme || ""),
          themeName: themeLabel(slot.theme),
          from: Number.isFinite(from) ? from : 1,
          runN: slot.runN != null && Number.isFinite(Number(slot.runN)) ? Number(slot.runN) : null,
          floors,
          meanFloors,
          p20Floors,
          tripMs,
          tripMin,
          geodes: geo.obj,
          geodesArr: geo.arr,
          candy,
          score: round2(slot.score || 0),
          friendBonus: round2(maxFriendBonus),
          exact: !isOnline,
          high81,
          plates72,
          fossils72,
          nextHighFloor,
          alternatives,
          changes,
          team
        });
      });
    }

    // Projection (strictly remaining runs by default; separated from already-collected runs & full-day totals)
    const historyRows = (() => {
      try {
        return (P && P.pilot && typeof P.pilot.today === "function" && save ? P.pilot.today(save)?.rows : null) || [];
      } catch {
        return [];
      }
    })();

    const makeGeodesByTier = (arr) => ({
      common: arr[0],
      uncommon: arr[1],
      rare: arr[2],
      legend: arr[3],
      supreme: arr[4]
    });

    const remGeodesArr = [0, 1, 2, 3, 4].map((i) => {
      if (out && out.projection && Array.isArray(out.projection.geodes)) {
        return round2(Number(out.projection.geodes[i] || 0));
      }
      return round2(slots.reduce((acc, s) => acc + Number(s.geodesArr[i] || 0), 0));
    });

    const remCandy = round2(
      out && out.projection && Number.isFinite(Number(out.projection.candy))
        ? Number(out.projection.candy)
        : slots.reduce((acc, s) => acc + Number(s.candy || 0), 0)
    );

    const earnedGeodesArr = [0, 1, 2, 3, 4].map((i) =>
      round2(historyRows.reduce((acc, r) => acc + Number(r?.geodes?.[i] || 0), 0))
    );
    const earnedCandy = round2(
      historyRows.reduce((acc, r) => acc + Number(r?.candy || 0), 0)
    );
    const collectedToday = historyRows.length;

    const fullDayGeodesArr = [0, 1, 2, 3, 4].map((i) =>
      round2(remGeodesArr[i] + earnedGeodesArr[i])
    );
    const fullDayCandy = round2(remCandy + earnedCandy);

    const remainingProjection = {
      geodes: remGeodesArr,
      geodesByTier: makeGeodesByTier(remGeodesArr),
      totalCandy: remCandy,
      candy: remCandy
    };
    const todayEarned = {
      runs: collectedToday,
      geodes: earnedGeodesArr,
      geodesByTier: makeGeodesByTier(earnedGeodesArr),
      totalCandy: earnedCandy,
      candy: earnedCandy
    };
    const fullDayTotal = {
      geodes: fullDayGeodesArr,
      geodesByTier: makeGeodesByTier(fullDayGeodesArr),
      totalCandy: fullDayCandy,
      candy: fullDayCandy
    };

    const rawOrderList = out && Array.isArray(out.orderList) ? out.orderList : [];
    const bestOrderScore = rawOrderList.length ? round2(rawOrderList[0].score || 0) : 0;
    const bestOrderFloors = rawOrderList.length && rawOrderList[0].floors != null && Number.isFinite(Number(rawOrderList[0].floors))
      ? round2(rawOrderList[0].floors)
      : null;

    const orderList = rawOrderList.map((x, i) => {
      const score = round2(x.score || 0);
      const floors = x.floors != null && Number.isFinite(Number(x.floors)) ? round2(x.floors) : null;
      const geodes = Array.isArray(x.geodes) ? [0, 1, 2, 3, 4].map((k) => round2(x.geodes[k] || 0)) : null;
      const candy = x.candy != null && Number.isFinite(Number(x.candy)) ? round2(x.candy) : null;
      const localTie = x.localTie !== undefined
        ? (typeof x.localTie === "number" ? round2(x.localTie) : Boolean(x.localTie))
        : Boolean(isOnline && rawOrderList.length > 1 && score === bestOrderScore);
      return {
        rank: i + 1,
        recommended: i === 0,
        isBest: i === 0,
        bays: Array.isArray(x.bays) ? x.bays.map((b) => Number(b)) : [],
        baysOneIndexed: true,
        starts: Array.isArray(x.starts) ? x.starts.map((f) => Number(f)) : [],
        score,
        floors,
        geodes,
        candy,
        localTie,
        deltaScore: round2(score - bestOrderScore),
        deltaFloors: floors != null && bestOrderFloors != null ? round2(floors - bestOrderFloors) : null
      };
    });

    const n0 = out && out.n0 != null && Number.isFinite(Number(out.n0))
      ? Number(out.n0)
      : (save && save.under && Number.isFinite(Number(save.under.n)) ? Number(save.under.n) : 0);
    const pendingOrder = computePendingOrderSnapshot(state, out, save);
    const sequenceUsed = Number(out?.sequenceUsed || 0);
    const auto80Held = out && out.auto80Held
      ? out.auto80Held
      : (out && out.auto80 && Number(out.auto80.held) > 0
          ? {
              held: Number(out.auto80.held) || 0,
              waitMs: Number(out.auto80.wait) || 0,
              themes: (Array.isArray(out.auto80.decisions) ? out.auto80.decisions : [])
                .filter((d) => d && d.status === "hold")
                .map((d) => ({
                  theme: String(d.theme || ""),
                  themeName: themeLabel(d.theme),
                  bay: d.bay != null && Number.isFinite(Number(d.bay)) ? Number(d.bay) : null
                }))
            }
          : null);
    const teamPass = out && out.teamPass && typeof out.teamPass === "object"
      ? {
          local72: Boolean(out.teamPass.local72),
          candidates: Number(out.teamPass.candidates || 0),
          used: Number(out.teamPass.used || 0),
          changed: Boolean(out.teamPass.changed),
          gain: out.teamPass.gain != null && Number.isFinite(Number(out.teamPass.gain)) ? round2(out.teamPass.gain) : 0,
          refine: out.teamPass.refine && typeof out.teamPass.refine === "object"
            ? {
                exact: Boolean(out.teamPass.refine.exact),
                candidates: Number(out.teamPass.refine.candidates || 0),
                used: Number(out.teamPass.refine.used || 0),
                gain: out.teamPass.refine.gain != null && Number.isFinite(Number(out.teamPass.refine.gain))
                  ? round2(out.teamPass.refine.gain)
                  : 0
              }
            : null
        }
      : null;
    const day82 = out && out.day82 && typeof out.day82 === "object"
      ? {
          nowCount: Array.isArray(out.day82.now) ? out.day82.now.length : 0,
          forecastCount: Array.isArray(out.day82.forecast) ? out.day82.forecast.length : 0,
          changed: Boolean(out.day82.changed),
          reduced: Number(out.day82.reduced || 0)
        }
      : null;
    const claimOrder = buildClaimOrderSnapshot(save);

    const megaConflicts = out ? detectMegaConflicts(out, save) : [];
    const blockedCount = megaConflicts.filter((c) => c.status === "blocked_by_other").length;
    const needEquipCount = megaConflicts.filter((c) => c.status === "need_equip").length;
    const readyCount = megaConflicts.filter((c) => c.status === "ready").length;

    const usedNum = Math.max(0, Math.floor(Number(state.used) || 0));
    const totalNum = Math.max(0, Math.floor(Number(state.budgetUsed) || 0));
    const pctNum = totalNum > 0 ? Math.max(0, Math.min(100, Math.round((usedNum / totalNum) * 100))) : 0;

    return {
      available: Boolean(state.available),
      running: Boolean(state.running),
      staging: Boolean(state.staging),
      dispatching: Boolean(dispatching),
      progress: String(state.progress || ""),
      progressInfo: {
        stage: String(state.stage || ""),
        used: usedNum,
        total: totalNum,
        pct: pctNum,
        parallel: Math.max(0, Math.floor(Number(state.parallel) || 0)),
        beganAt: Number(state.beganAt || 0) || 0
      },
      error: String(state.error || ""),
      valid,
      online: isOnline,
      planOnline: isOnline,
      n0,
      day: out?.day || getCurrentDay(),
      owner: getOwnerKey(save),
      config,
      goal: config.goal,
      precision: config.precision,
      budget: config.budget,
      reviewCount: config.reviewCount,
      stableDay: config.stableDay,
      skipConfirm80: config.skipConfirm80,
      floorMode: config.floorMode,
      effectiveOnline: config.effectiveOnline,
      solo: config.solo,
      cadence81: config.cadence81,
      reserveMode: config.reserveMode,
      ancientMode: config.ancientMode,
      darkMode: config.darkMode,
      useFriends: config.useFriends,
      pendingOrder,
      sequenceUsed,
      auto80Held,
      teamPass,
      day82,
      claimOrder,
      friends: {
        loaded: friendsLoaded,
        total: friendsTotal,
        availableV: friendsAvailableV
      },
      computedAt: Number(out?.computedAt || 0),
      elapsedMs: Number(out?.elapsed || 0),
      slots,
      projection: {
        // Default fields represent strictly remaining runs today (never double-counted with past runs).
        geodes: remGeodesArr,
        geodesByTier: remainingProjection.geodesByTier,
        totalCandy: remCandy,
        candy: remCandy,
        remainingProjection,
        todayEarned,
        fullDayTotal,
        remainingRuns: Number(quota?.left ?? out?.left ?? out?.remaining ?? 0),
        sentToday: Number(quota?.sent ?? out?.sent ?? 0),
        collectedToday,
        perDay: Number(quota?.perDay ?? out?.perDay ?? 0),
        orderList
      },
      megaConflicts,
      megaSummary: {
        total: megaConflicts.length,
        ready: readyCount,
        needEquip: needEquipCount,
        blocked: blockedCount
      },
      dispatchStatus: Object.assign({}, dispatchStatus),
      updatedAt: Date.now()
    };
  }

  function syncPlanToSw(force = false) {
    const plan = buildUgPlanSnapshot();
    const po = plan.pendingOrder;
    const co = plan.claimOrder;
    const sig = JSON.stringify([
      plan.running,
      plan.staging,
      plan.dispatching,
      plan.dispatchStatus.active,
      plan.dispatchStatus.step,
      plan.dispatchStatus.total,
      plan.dispatchStatus.currentBay,
      plan.dispatchStatus.message,
      plan.dispatchStatus.done,
      plan.dispatchStatus.error,
      plan.dispatchStatus.stoppedByReceiptMismatch,
      plan.progress,
      plan.progressInfo.stage,
      plan.progressInfo.used,
      plan.progressInfo.total,
      plan.progressInfo.parallel,
      plan.error,
      plan.valid,
      plan.planOnline,
      plan.n0,
      plan.goal,
      plan.precision,
      plan.budget,
      plan.reviewCount,
      plan.stableDay,
      plan.skipConfirm80,
      plan.floorMode,
      plan.effectiveOnline,
      plan.solo,
      plan.cadence81,
      plan.reserveMode,
      plan.ancientMode,
      plan.darkMode,
      plan.useFriends,
      plan.sequenceUsed,
      plan.auto80Held ? plan.auto80Held.held : 0,
      po ? [po.outOfOrder, po.reason, po.expectedRunN, po.actualRunN, po.next ? po.next.bay : null, po.remainingBays] : null,
      co ? [co.orderMatters, co.takeOrder.map((x) => [x.bay, x.fossilCount, x.shinyCount, x.freshShinyCount])] : null,
      plan.computedAt,
      plan.slots.map((s) => [s.bay, s.from, s.runN, s.floors, s.theme, s.score]),
      plan.projection.orderList.map((o) => [o.bays, o.starts, o.score, o.floors]),
      plan.megaConflicts.map((c) => [c.uid, c.megaKey, c.status, c.holderUid || ""]),
      plan.projection.sentToday,
      plan.projection.collectedToday,
      plan.projection.remainingRuns
    ]);
    if (!force && sig === lastSyncSig) return plan;
    lastSyncSig = sig;
    safeSendMessage({ type: "PCG_UG_PLAN_SYNC", plan });
    return plan;
  }

  function scheduleSync(immediate = false) {
    if (immediate) {
      if (syncTimer) {
        root.clearTimeout(syncTimer);
        syncTimer = 0;
      }
      syncPlanToSw(true);
      return;
    }
    if (syncTimer) return;
    syncTimer = root.setTimeout(() => {
      syncTimer = 0;
      syncPlanToSw(false);
    }, 250);
  }

  // ===========================================================================
  // 4. Backup + Atomic Batch Unmega Bridge Helpers
  // ===========================================================================
  async function triggerPreMutationBackup(reason) {
    // Prefer canonical saveBackup.runOnce(true) so backups carry the exact cloud/local accountKey
    // and never create duplicate unnamed slots alongside strict account-isolated records.
    if (root.PCG_QOL?.saveBackup && typeof root.PCG_QOL.saveBackup.runOnce === "function") {
      try {
        await root.PCG_QOL.saveBackup.runOnce(true);
        return;
      } catch {}
    }
    const raw = readRawSave();
    const tasks = [];
    if (raw) {
      tasks.push(
        safeSendMessage({
          type: "PCG_BACKUP_SAVE",
          payload: {
            reason: reason || "ug-auto-unmega",
            note: reason || "ug-auto-unmega",
            rawJson: raw,
            saveRaw: raw
          }
        }).catch(() => ({ ok: false }))
      );
    }
    tasks.push(
      new Promise((resolve) => {
        let settled = false;
        const done = (res) => {
          if (settled) return;
          settled = true;
          resolve(res || { ok: true });
        };
        try {
          root.dispatchEvent(
            new CustomEvent("pcg-qol-action", {
              detail: { action: "backupNow", reason: reason || "ug-auto-unmega", __respond: done }
            })
          );
        } catch {
          done({ ok: false });
        }
        root.setTimeout(() => done({ ok: true, timeout: true }), 1500);
      })
    );
    await Promise.all(tasks);
  }

  function requestBatchUnmega(targets, resumeKey) {
    return new Promise((resolve) => {
      const requestId = `ug-unmega-batch-${Date.now()}-${++reqSeq}`;
      let done = false;
      const onResult = (ev) => {
        const d = ev && ev.detail;
        if (!d || d.requestId !== requestId) return;
        done = true;
        root.removeEventListener("pcg-exp-unmega-batch-result", onResult);
        resolve(d);
      };
      root.addEventListener("pcg-exp-unmega-batch-result", onResult);
      root.dispatchEvent(
        new CustomEvent("pcg-exp-unmega-batch", {
          detail: { targets, resumeKey, requestId, reload: true }
        })
      );
      root.setTimeout(() => {
        if (done) return;
        root.removeEventListener("pcg-exp-unmega-batch-result", onResult);
        resolve({ ok: false, reason: "MAIN 世界批量卸石桥接无响应（请确认已重新加载扩展）。" });
      }, 6000);
    });
  }

  // ===========================================================================
  // 5. Sequential Staging, Mega Equip & Depart Execution
  // ===========================================================================
  function assertPilotIdle(opts) {
    const P = getPCC();
    const st = P && P.pilot && P.pilot.state;
    if (st) {
      if (opts && opts.requireInactive && st.active) {
        throw new Error("请先暂停游戏内自动化，再执行地下一键上阵。");
      }
      if (st.busy || st.task) {
        throw new Error("游戏内自动化正在执行操作，请稍候再执行地下一键派遣。");
      }
    }
    if (P && P.underPlan && P.underPlan.staging) {
      throw new Error("当前正在执行上阵操作，请稍候。");
    }
  }

  function resolveTeamEntryUid(m) {
    if (!m || typeof m !== "object") return "";
    if (m.uid != null && String(m.uid) !== "") return String(m.uid);
    if (m.sp != null && m.id != null) return String(m.id);
    return "";
  }

  function resolveTeamEntrySpecies(m) {
    if (!m || typeof m !== "object") return 0;
    if (m.sp != null && Number.isFinite(Number(m.sp))) return Number(m.sp);
    if (m.uid != null && m.id != null && Number.isFinite(Number(m.id))) return Number(m.id);
    return 0;
  }

  function assertTeamCompositionLegality(teamList, save, opts) {
    const P = getPCC();
    const forceWithoutMega = Boolean(opts && opts.forceWithoutMega);
    if (!Array.isArray(teamList) || teamList.length !== 3 || new Set(teamList.map(resolveTeamEntryUid).filter(Boolean)).size !== 3) {
      throw new Error("规划队伍不是合法的三人组，已停止派遣。");
    }
    const isMegaSpecies = (idNum) => Boolean(
      REGULAR_MEGA_BY_ID[idNum] ||
      (P && P.dex && typeof P.dex.isMega === "function" && P.dex.isMega(idNum)) ||
      (root.MegaDexOverlay && typeof root.MegaDexOverlay.isMegaId === "function" && root.MegaDexOverlay.isMegaId(idNum))
    );
    const baseOfSpecies = (idNum) => {
      const n = Number(idNum) || 0;
      if (P && P.dex && typeof P.dex.baseOf === "function") return Number(P.dex.baseOf(n)) || n;
      if (REGULAR_MEGA_BY_ID[n]) return REGULAR_MEGA_BY_ID[n].baseId;
      if (n === 72001) return 720;
      if (n >= 71001 && n <= 71103) return Math.floor(n / 100);
      if (root.MegaDexOverlay && typeof root.MegaDexOverlay.baseSpeciesId === "function") {
        const b = Number(root.MegaDexOverlay.baseSpeciesId(n));
        if (b > 0) return b;
      }
      return n > 1000 && n < 70000 ? Math.floor(n / 100) : n;
    };
    const friendsMap = opts && opts.friendsMap !== undefined
      ? opts.friendsMap
      : (P && P.friends && typeof P.friends.map === "function" && save ? P.friends.map(save) : null);
    const pcMap = opts && opts.pcMap !== undefined
      ? opts.pcMap
      : new Map((Array.isArray(save && save.mons) ? save.mons : []).map((m) => [String(m.uid), m]));

    const resolved = teamList.map((target) => {
      const uidStr = resolveTeamEntryUid(target);
      const liveMon = (friendsMap && friendsMap.get(uidStr)) || pcMap.get(uidStr) || null;
      const plannedSp = resolveTeamEntrySpecies(target);
      const effSp = (forceWithoutMega && liveMon && Number(liveMon.id) > 0)
        ? Number(liveMon.id)
        : (plannedSp || (liveMon && Number(liveMon.id) > 0 ? Number(liveMon.id) : 0));
      const effShiny = target.shiny !== undefined ? Boolean(target.shiny) : Boolean(liveMon && liveMon.shiny);
      return { target, uidStr, liveMon, effSp, effShiny };
    });

    if (
      resolved.filter((r) => isMegaSpecies(r.effSp)).length > 1 ||
      resolved.filter(r => r.liveMon?.lent || r.target?.lent || r.uidStr.startsWith("f:")).length > 1
    ) {
      throw new Error("规划队伍不是合法的三人组（超级进化或助战数量超限），已停止派遣。");
    }

    const singleList = Array.isArray(P && P.data && P.data.forms && P.data.forms.single)
      ? P.data.forms.single
      : SINGLE_FORMS_FALLBACK;
    const singleSet = new Set(singleList.map(Number));
    const apartRules = Array.isArray(P && P.data && P.data.teamApart)
      ? P.data.teamApart
      : TEAM_APART_FALLBACK;
    const isTeamApartPair = (a, b) => {
      const x = Number(a), y = Number(b);
      return apartRules.some(([k, list]) => {
        const ls = Array.isArray(list) ? list : [list];
        return (x === Number(k) && ls.includes(y)) || (y === Number(k) && ls.includes(x));
      });
    };

    const seenSingle = new Set();
    const seenBeing = new Set();
    for (let i = 0; i < resolved.length; i++) {
      const { effSp, effShiny } = resolved[i];
      if (effSp > 0) {
        const base = baseOfSpecies(effSp);
        if (singleSet.has(base)) {
          if (seenSingle.has(base)) {
            throw new Error("规划队伍包含同种互斥形态（单形态限制），已停止派遣。");
          }
          seenSingle.add(base);
        }
        const being = isMegaSpecies(effSp)
          ? "mega"
          : singleSet.has(base)
            ? "single:" + base
            : (effShiny ? "shiny:" : "mon:") + effSp;
        if (seenBeing.has(being)) {
          throw new Error("规划队伍包含重复或互斥成员，已停止派遣。");
        }
        seenBeing.add(being);
      }
      for (let j = 0; j < i; j++) {
        if (isTeamApartPair(resolved[j].effSp, effSp)) {
          throw new Error("规划队伍包含不可同队的互斥成员，已停止派遣。");
        }
      }
    }
  }

  function buildDepartValidator(slot, opts) {
    const P = getPCC();
    const forceWithoutMega = Boolean(opts && opts.forceWithoutMega);
    const planOnline = Boolean(opts && (opts.planOnline ?? opts.online));
    const equipNeeded = Boolean(opts && opts.equipNeeded);
    return (afterWear) => {
      const s = readLiveSave();
      if (!s || !s.under) throw new Error("无法读取当前地下通道存档。");
      const now = P && typeof P.now === "function" ? P.now() : Date.now();
      const q = P && P.underground && typeof P.underground.quota === "function" ? P.underground.quota(s, now) : null;
      if (q && !q.left) throw new Error("今日地下通道派遣次数已用完。");

      // Strict deterministic runN check in local mode (!planOnline)
      const plannedRunN = slot && slot.runN != null && Number.isFinite(Number(slot.runN))
        ? Number(slot.runN)
        : null;
      if (!planOnline && plannedRunN != null) {
        const curN = Number.isFinite(Number(s.under.n)) ? Number(s.under.n) : 0;
        if (curN !== plannedRunN) {
          throw new Error(`序号已漂移（计划 #${plannedRunN}，当前 #${curN}），请重新生成规划`);
        }
      }

      // Validate start floor against player's allowed start floors
      const slotFrom = Number(slot && slot.from);
      if (!Number.isFinite(slotFrom) || slotFrom < 1) {
        throw new Error(`第 ${slot?.from} 层起点无效，已停止派遣。`);
      }
      if (q && Array.isArray(q.starts) && !q.starts.includes(slotFrom)) {
        throw new Error(`第 ${slotFrom} 层起点当前未开放。`);
      }

      // Validate bay theme and occupancy
      if (slot && slot.theme && s.under.next && s.under.next[slot.bay] !== slot.theme) {
        throw new Error(`第 ${slot.bay + 1} 洞主题已变化，已停止派遣。`);
      }
      if (Array.isArray(s.under.slots) && s.under.slots.some((x) => x && Number(x.bay) === Number(slot.bay))) {
        throw new Error(`第 ${slot.bay + 1} 洞已有队伍在探险中。`);
      }

      // Validate loadout77 when present on fresh planned slot (parity with src/pilot.js:235)
      if (!forceWithoutMega && slot && slot.loadout77 != null && P && P.planner && typeof P.planner.loadout77 === "function") {
        if (slot.loadout77 !== P.planner.loadout77(s, slot)) {
          throw new Error("招式、口味或地下通道条件已变化，请重新生成规划。");
        }
      }

      // Validate team trio and per-member species/lvl/rank/shiny & availability (parity with src/pilot.js:240-248)
      const teamList = Array.isArray(slot && slot.team) ? slot.team : [];
      const friendsMap = P && P.friends && typeof P.friends.map === "function" ? P.friends.map(s) : null;
      const pcMap = new Map((Array.isArray(s.mons) ? s.mons : []).map((m) => [String(m.uid), m]));
      assertTeamCompositionLegality(teamList, s, { forceWithoutMega, friendsMap, pcMap });

      const activeUnderUids = new Set();
      for (const activeSlot of Array.isArray(s.under.slots) ? s.under.slots : []) {
        if (!activeSlot) continue;
        for (const uid of Array.isArray(activeSlot.team) ? activeSlot.team : []) {
          if (uid != null) activeUnderUids.add(String(uid));
        }
        for (const mon of Array.isArray(activeSlot.mons) ? activeSlot.mons : []) {
          if (mon && mon.uid != null) activeUnderUids.add(String(mon.uid));
        }
      }
      const candyUids = new Set(
        (Array.isArray(s.candy?.run?.mons) ? s.candy.run.mons : [])
          .map((z) => (z && z.src != null ? String(z.src) : ""))
          .filter(Boolean)
      );
      const changesByUid = new Map(
        (Array.isArray(slot && slot.changes) ? slot.changes : [])
          .filter((c) => c && c.uid != null)
          .map((c) => [String(c.uid), c])
      );

      const isArceusId = (id) => {
        const n = Number(id);
        return n === 493 || (n >= 49300 && n <= 49317);
      };
      const allLiveMons = [
        ...(Array.isArray(s.mons) ? s.mons : []),
        ...(Array.isArray(s.under?.slots) ? s.under.slots.flatMap((sl) => (Array.isArray(sl?.mons) ? sl.mons : [])) : [])
      ];
      const liveMonByUid = new Map(allLiveMons.filter((x) => x && x.uid != null).map((x) => [String(x.uid), x]));
      const activeUnderMons = Array.isArray(s.under?.slots)
        ? s.under.slots.flatMap((sl) => (Array.isArray(sl?.mons) ? sl.mons : []))
        : [];
      const checkGodRest = (mon) => {
        if (!mon || !isArceusId(mon.id)) return null;
        if (P && P.underground && typeof P.underground.godRest === "function") {
          return P.underground.godRest(s, mon);
        }
        const sameKind = (x) => Boolean(x && isArceusId(x.id) && !x.shiny === !mon.shiny);
        if (q && q.used && Object.keys(q.used).some((u) => q.used[u] && sameKind(liveMonByUid.get(String(u))))) return "day";
        if (activeUnderMons.some(sameKind)) return "out";
        return null;
      };

      let arceusInTeam = 0;
      for (const target of teamList) {
        const uidStr = resolveTeamEntryUid(target);
        const expectedSpecies = resolveTeamEntrySpecies(target);
        const expectedLvlRaw = target.lvl ?? target.level;
        const expectedLvl = expectedLvlRaw != null && Number.isFinite(Number(expectedLvlRaw))
          ? Math.floor(Number(expectedLvlRaw))
          : null;
        const expectedRank = target.rank != null && Number.isFinite(Number(target.rank))
          ? Math.floor(Number(target.rank))
          : null;
        const expectedShiny = target.shiny !== undefined ? Boolean(target.shiny) : null;
        const act = changesByUid.get(uidStr) || null;

        const m = (friendsMap && friendsMap.get(uidStr)) || pcMap.get(uidStr);
        if (m && m.lent && P && P.friends && typeof P.friends.reason === "function") {
          const friendWhy = P.friends.reason(s, m);
          if (friendWhy) throw new Error(`好友助战不可用：${friendWhy}`);
        }
        if (!m) throw new Error(`队员 ${dexName(expectedSpecies || target.id)} 已不在可用列表中。`);
        if (q && q.used && q.used[m.uid]) throw new Error(`队员 ${dexName(m.id)} 今日已出发过。`);
        if (activeUnderUids.has(uidStr)) throw new Error(`队员 ${dexName(m.id)} 已在其他活跃洞窟探险中。`);
        if (candyUids.has(uidStr)) throw new Error(`队员 ${dexName(m.id)} 正在糖果工厂中，无法出发。`);
        if (isArceusId(m.id)) {
          arceusInTeam++;
          if (arceusInTeam > 1) throw new Error("单支队伍只能编入一只阿尔宙斯，请重新生成规划。");
          if (!m.lent) {
            const rest = checkGodRest(m);
            if (rest) {
              throw new Error(rest === "day" ? "同色阿尔宙斯今日已出发过（每日限一次）。" : "同色阿尔宙斯仍在其他洞窟探险中。");
            }
          }
        }
        if (P && P.planner && typeof P.planner.kept === "function" && P.planner.kept(s, m.uid)) {
          throw new Error(`队员 ${dexName(m.id)} 处于保留主力名单中，无法出发。`);
        }

        const liveLvl = Math.floor(Number(m.level) || 0);
        const liveRank = Math.floor(Number(m.rank) || 0);
        const liveShiny = Boolean(m.shiny);
        if (expectedLvl != null && liveLvl !== expectedLvl) {
          throw new Error(`队员 ${dexName(m.id)} 等级已变化（计划 Lv.${expectedLvl}，当前 Lv.${liveLvl}），请重新生成规划。`);
        }
        if (expectedRank != null && liveRank !== expectedRank) {
          throw new Error(`队员 ${dexName(m.id)} 等阶已变化（计划 ${expectedRank} 阶，当前 ${liveRank} 阶），请重新生成规划。`);
        }
        if (expectedShiny != null && liveShiny !== expectedShiny) {
          throw new Error(`队员 ${dexName(m.id)} 异色状态已变化，请重新生成规划。`);
        }

        if (expectedSpecies > 0 && Number(m.id) !== expectedSpecies) {
          const baseFromAct = act && act.from != null ? Number(act.from) : null;
          const megaEntry = REGULAR_MEGA_BY_ID[expectedSpecies] || null;
          const baseFromMega = megaEntry ? megaEntry.baseId : null;
          const allowedBeforeWear = !afterWear && (
            (baseFromAct != null && Number(m.id) === baseFromAct) ||
            (equipNeeded && baseFromMega != null && Number(m.id) === baseFromMega)
          );
          const allowedForced = forceWithoutMega && (
            (baseFromAct != null && Number(m.id) === baseFromAct) ||
            (baseFromMega != null && Number(m.id) === baseFromMega)
          );
          if (!allowedBeforeWear && !allowedForced) {
            throw new Error(
              afterWear
                ? `队员 ${dexName(expectedSpecies)} 当前形态不匹配（未完成 Mega 装备）。`
                : `队员 ${dexName(expectedSpecies)} 形态已变化（当前为 ${dexName(m.id)}），请重新生成规划。`
            );
          }
        }
      }
    };
  }

  function extractActualReceiptFromLiveSlot(liveSlot) {
    if (!liveSlot || !liveSlot.res) return null;
    const P = getPCC();
    let actualFloors = null;
    try {
      if (P && P.underground && typeof P.underground.validFloors === "function") {
        actualFloors = P.underground.validFloors(liveSlot);
      }
    } catch {}
    if (!Number.isFinite(actualFloors)) {
      const rawF = Number(liveSlot.res.floors);
      actualFloors = Number.isFinite(rawF) ? Math.max(0, Math.floor(rawF)) : null;
    }

    let actualGeodes = null;
    const lootArr = Array.isArray(liveSlot.res.loot) ? liveSlot.res.loot : null;
    if (lootArr && actualFloors != null) {
      try {
        if (P && P.underground && typeof P.underground.lootSum === "function") {
          const summed = P.underground.lootSum(lootArr, actualFloors);
          if (summed && Array.isArray(summed.geodes)) {
            actualGeodes = [0, 1, 2, 3, 4].map((t) => Math.max(0, Math.floor(Number(summed.geodes[t]) || 0)));
          }
        }
      } catch {}
      if (!actualGeodes) {
        const counts = [0, 0, 0, 0, 0];
        for (const entries of lootArr.slice(0, actualFloors)) {
          if (!Array.isArray(entries)) continue;
          for (const e of entries) {
            if (e && e.k === "geode" && Number.isInteger(e.t) && e.t >= 0 && e.t < 5) {
              counts[e.t]++;
            }
          }
        }
        actualGeodes = counts;
      }
    }

    return { actualFloors, actualGeodes };
  }

  function verifyLocalDepartReceipt(slot, liveSlot) {
    const plannedFloors = slot && slot.floors != null && Number.isFinite(Number(slot.floors))
      ? Math.round(Number(slot.floors))
      : null;
    const plannedGeodesRaw =
      (Array.isArray(slot?.geodesArr) && slot.geodesArr.length === 5 && slot.geodesArr) ||
      (Array.isArray(slot?.geodes) && slot.geodes.length === 5 && slot.geodes) ||
      (Array.isArray(slot?.exact?.geodes) && slot.exact.geodes.length === 5 && slot.exact.geodes) ||
      null;
    const plannedGeodes = plannedGeodesRaw && plannedGeodesRaw.every((v) => Number.isFinite(Number(v)))
      ? plannedGeodesRaw.map((v) => Math.round(Number(v)))
      : null;

    if (plannedFloors == null && !plannedGeodes) {
      return { ok: true, checked: false, mismatchReasons: [], plannedFloors: null, actualFloors: null, plannedGeodes: null, actualGeodes: null };
    }

    const actual = extractActualReceiptFromLiveSlot(liveSlot);
    if (!actual || (actual.actualFloors == null && !actual.actualGeodes)) {
      return { ok: true, checked: false, mismatchReasons: [], plannedFloors, actualFloors: null, plannedGeodes, actualGeodes: null };
    }

    const mismatchReasons = [];
    if (plannedFloors != null && actual.actualFloors != null && actual.actualFloors !== plannedFloors) {
      mismatchReasons.push(`到达层数 计划 ${plannedFloors}F / 实得 ${actual.actualFloors}F`);
    }
    if (plannedGeodes && actual.actualGeodes) {
      const geoDiff = [0, 1, 2, 3, 4].some((t) => actual.actualGeodes[t] !== plannedGeodes[t]);
      if (geoDiff) {
        mismatchReasons.push(`晶洞 计划 [${plannedGeodes.join("/")}] / 实得 [${actual.actualGeodes.join("/")}]`);
      }
    }

    return {
      ok: mismatchReasons.length === 0,
      checked: true,
      mismatchReasons,
      plannedFloors,
      actualFloors: actual.actualFloors,
      plannedGeodes,
      actualGeodes: actual.actualGeodes
    };
  }

  async function releaseConflictingBayMembers(actions, plannedSlots, check) {
    const P = getPCC();
    const steps = P && P.pilotSteps;
    if (!steps || !actions || typeof actions.editBay !== "function") return;
    const targets = new Map(plannedSlots.map((row) => [row.bay, row.team.map((m) => m.uid)]));
    const plannedIds = new Set([...targets.values()].flat().map(String));
    const s = check();
    for (const [key, ids] of Object.entries(s.eventTeams || {})) {
      if (!/^under:\d+$/.test(key)) continue;
      const bay = Number(key.slice(6));
      if (!Array.isArray(ids) || !ids.length) continue;
      const ownTarget = targets.get(bay) || [];
      const ownSet = new Set(ownTarget.map(String));
      const retained = ids.filter((uid) => !plannedIds.has(String(uid)) || ownSet.has(String(uid)));
      if (!steps.same(ids, retained)) {
        await actions.editBay(bay, retained);
      }
    }
  }

  function checkDispatchLock(mtx) {
    if (root.PCG_QOL?.getPrefs?.()?.globalPause) throw new Error("已全局暂停，地下派遣已停止。");
    if (mtx?.touch?.(MUTEX_OWNER, MUTEX_TTL_MS) === false) {
      throw new Error("地下派遣已失去互斥锁，请重新确认当前队伍。");
    }
  }

  async function executeSequentialDepart(slotsInput, opts = {}) {
    const P = getPCC();
    const steps = P && P.pilotSteps;
    const mode = String(opts.mode || "stageAndDepart");
    const defaultPlanOnline = Boolean(opts && (opts.planOnline ?? opts.online));
    const mtx = root.__PCC_MUTEX__;

    if (!P || !steps || typeof steps.actions !== "function") {
      if (opts.mutexAlreadyAcquired) {
        dispatching = false;
        if (mtx && typeof mtx.release === "function") mtx.release(MUTEX_OWNER);
      }
      setDispatchStatus({
        active: false,
        mode,
        step: 0,
        total: slotsInput.length,
        currentBay: null,
        message: "当前页面未加载 PCC.pilotSteps，无法自动派遣。",
        done: true,
        error: "当前页面未加载 PCC.pilotSteps，无法自动派遣。",
        stoppedByReceiptMismatch: false
      });
      return { ok: false, error: "当前页面未加载 PCC.pilotSteps，无法自动派遣。" };
    }

    let acquiredHere = false;
    if (!opts.mutexAlreadyAcquired) {
      if (dispatching) {
        return { ok: false, error: "地下派遣正在进行中，请稍候…" };
      }
      try {
        assertPilotIdle();
        if (mtx && typeof mtx.acquire === "function") {
          const ok = await acquireDispatchMutexWithPreempt(mtx);
          if (!ok) {
            const holder = (typeof mtx.owner === "function" ? mtx.owner() : "") || "其他模块";
            throw new Error(`自动化互斥锁正被「${holder}」占用，请稍后再试。`);
          }
          acquiredHere = true;
        }
        if (dispatching) {
          if (acquiredHere && mtx && typeof mtx.release === "function") {
            mtx.release(MUTEX_OWNER);
          }
          return { ok: false, error: "地下派遣正在进行中，请稍候…" };
        }
        dispatching = true;
      } catch (err) {
        if (acquiredHere && mtx && typeof mtx.release === "function") {
          mtx.release(MUTEX_OWNER);
        }
        const msg = String((err && err.message) || err || "派遣未完成");
        showToast("派遣未完成", msg, "warn", 9000);
        setDispatchStatus({
          active: false,
          mode,
          step: 0,
          total: slotsInput.length,
          currentBay: null,
          message: msg,
          done: true,
          error: msg,
          stoppedByReceiptMismatch: false
        });
        return { ok: false, error: msg };
      }
    }

    const departed = [];
    let currentStatus = "";
    const check = () => {
      checkDispatchLock(mtx);
      assertPilotIdle();
      const live = readLiveSave();
      if (!live) throw new Error("无法读取游戏存档。");
      return live;
    };
    const onStatus = (msg) => {
      currentStatus = String(msg || "");
    };

    try {
      setDispatchStatus({
        active: true,
        mode,
        step: 0,
        total: slotsInput.length,
        currentBay: slotsInput[0] ? slotsInput[0].bay + 1 : null,
        message: `开始派遣（共 ${slotsInput.length} 队）…`,
        done: false,
        error: "",
        stoppedByReceiptMismatch: false
      });
      checkDispatchLock(mtx);
      const actions = steps.actions(check, onStatus);
      if (P.ui && typeof P.ui.setOpen === "function") {
        try { P.ui.setOpen(false); } catch {}
      }
      if (typeof steps.dismissOfflineRecap === "function") {
        await steps.dismissOfflineRecap();
      }

      // Optional pre-equip step for need_equip Mega Stones when user enabled autoUnmega
      if (opts.equipNeeded && Array.isArray(opts.equipList) && opts.equipList.length > 0 && typeof actions.wear === "function") {
        for (const item of opts.equipList) {
          checkDispatchLock(mtx);
          const s = check();
          const liveMon = (s.mons || []).find((m) => m && String(m.uid) === String(item.uid));
          if (!liveMon) continue;
          if (Number(liveMon.id) === Number(item.to)) continue;
          if (Number(liveMon.id) !== Number(item.from)) continue;
          const [ready] = readStonePair(s, item.key, Boolean(item.shiny));
          if (ready <= 0) {
            throw new Error(`库存中缺少 ${itemName(item.key)}，无法为 ${dexName(item.from)} 自动装备。`);
          }
          setDispatchStatus({
            active: true,
            mode,
            message: `正在为 ${dexName(item.from)} 装备 ${itemName(item.key)}…`,
            done: false,
            error: "",
            stoppedByReceiptMismatch: false
          });
          showToast("正在装备 Mega 石", `正在为 ${dexName(item.from)} 装备 ${itemName(item.key)}…`, "info", 5000);
          await actions.wear({
            kind: "on",
            key: item.key,
            uid: liveMon.uid,
            from: item.from,
            to: item.to,
            shiny: Boolean(item.shiny)
          });
        }
      }

      const multiBayArceusSeen = new Set();
      for (const sl of slotsInput) {
        let inBayArceus = 0;
        for (const m of Array.isArray(sl?.team) ? sl.team : []) {
          const mid = Number(m?.id || m?.speciesId || 0);
          if (mid === 493 || (mid >= 49300 && mid <= 49317)) {
            inBayArceus++;
            if (inBayArceus > 1) {
              throw new Error(`第 ${(Number(sl.bay) || 0) + 1} 洞包含多只阿尔宙斯（单队限一只），请重新生成规划。`);
            }
            if (!m.lent) {
              const ak = m.shiny ? "s" : "g";
              if (multiBayArceusSeen.has(ak)) {
                throw new Error("多洞方案中重复编入了同色阿尔宙斯（每日仅可出发一次），请重新生成规划。");
              }
              multiBayArceusSeen.add(ak);
            }
          }
        }
      }

      checkDispatchLock(mtx);
      await actions.underground();
      await releaseConflictingBayMembers(actions, slotsInput, check);

      // Iterate planned slots in EXACT dispatch order (#1 -> #2 -> #3...)
      for (let i = 0; i < slotsInput.length; i++) {
        checkDispatchLock(mtx);
        if (typeof steps.dismissOfflineRecap === "function") {
          await steps.dismissOfflineRecap();
        }
        const slot = slotsInput[i];
        const slotPlanOnline = slot.planOnline !== undefined ? Boolean(slot.planOnline) : defaultPlanOnline;
        const plannedGeodesArr =
          (Array.isArray(slot.geodesArr) && slot.geodesArr.length === 5 && slot.geodesArr.slice()) ||
          (Array.isArray(slot.geodes) && slot.geodes.length === 5 && slot.geodes.slice()) ||
          (Array.isArray(slot.exact?.geodes) && slot.exact.geodes.length === 5 && slot.exact.geodes.slice()) ||
          null;
        const rowForDepart = {
          bay: Number(slot.bay),
          theme: String(slot.theme || ""),
          from: Number(slot.from),
          runN: slot.runN != null && Number.isFinite(Number(slot.runN)) ? Number(slot.runN) : null,
          floors: slot.floors != null && Number.isFinite(Number(slot.floors)) ? Math.round(Number(slot.floors)) : null,
          geodesArr: plannedGeodesArr,
          planOnline: slotPlanOnline,
          loadout77: slot.loadout77,
          team: Array.isArray(slot.team) ? slot.team : [],
          changes: opts.equipNeeded ? (Array.isArray(slot.changes) ? slot.changes : []) : []
        };
        const validate = buildDepartValidator(rowForDepart, {
          forceWithoutMega: opts.forceWithoutMega,
          planOnline: slotPlanOnline,
          equipNeeded: Boolean(opts.equipNeeded)
        });
        const stepMsg = `正在派遣 #${i + 1}/${slotsInput.length}：洞${rowForDepart.bay + 1} · ${themeLabel(rowForDepart.theme)} (${rowForDepart.from}层)`;
        setDispatchStatus({
          active: true,
          mode,
          step: i + 1,
          total: slotsInput.length,
          currentBay: rowForDepart.bay + 1,
          message: stepMsg,
          done: false,
          error: "",
          stoppedByReceiptMismatch: false
        });
        showToast(
          `正在派遣 #${i + 1} / ${slotsInput.length}`,
          `第 ${rowForDepart.bay + 1} 洞 · ${themeLabel(rowForDepart.theme)} · 从第 ${rowForDepart.from} 层出发`,
          "info",
          6000
        );
        checkDispatchLock(mtx);
        const issued = await actions.depart(rowForDepart, validate);
        const entry = {
          order: i + 1,
          bay: rowForDepart.bay,
          bayDisplay: rowForDepart.bay + 1,
          from: rowForDepart.from,
          theme: rowForDepart.theme,
          runN: rowForDepart.runN
        };
        departed.push(entry);

        // Post-depart local receipt verification in !planOnline mode
        if (!slotPlanOnline) {
          const afterSave = readLiveSave();
          const liveSlot =
            (afterSave && afterSave.under && Array.isArray(afterSave.under.slots)
              ? afterSave.under.slots.find((x) => x && Number(x.bay) === rowForDepart.bay)
              : null) || issued;
          const receipt = verifyLocalDepartReceipt(rowForDepart, liveSlot);
          if (receipt.checked && !receipt.ok) {
            entry.receiptMismatch = true;
            entry.actualFloors = receipt.actualFloors;
            entry.actualGeodes = receipt.actualGeodes;
            const remaining = slotsInput.length - (i + 1);
            const diffSummary = receipt.mismatchReasons.join("；");
            const warnMsg = remaining > 0
              ? `第 ${rowForDepart.bay + 1} 洞（#${i + 1}）已出发，但游戏回执与本地预测不一致（${diffSummary}）。为防止后续洞穴种子偏移，已中止剩余 ${remaining} 队派遣，请重新生成规划。`
              : `第 ${rowForDepart.bay + 1} 洞（#${i + 1}）已出发，但游戏回执与本地预测不一致（${diffSummary}），请核对并重新生成规划。`;
            showToast("游戏回执与预测不符，已中止派遣", warnMsg, "warn", 10000);
            setDispatchStatus({
              active: false,
              mode,
              step: departed.length,
              total: slotsInput.length,
              currentBay: null,
              message: warnMsg,
              done: true,
              error: warnMsg,
              stoppedByReceiptMismatch: true
            }, false);
            return {
              ok: false,
              stoppedByReceiptMismatch: true,
              error: warnMsg,
              receipt,
              departedCount: departed.length,
              departed
            };
          }
        }
      }

      const okMsg = `已完成全部 ${departed.length} 队派遣：` + departed.map((d) => `#${d.order} 洞${d.bayDisplay} (${d.from}层)`).join(" → ");
      showToast(
        `已完成全部 ${departed.length} 队派遣`,
        departed.map((d) => `#${d.order} 洞${d.bayDisplay} (${d.from}层)`).join(" → "),
        "ok",
        7000
      );
      setDispatchStatus({
        active: false,
        mode,
        step: departed.length,
        total: slotsInput.length,
        currentBay: null,
        message: okMsg,
        done: true,
        error: "",
        stoppedByReceiptMismatch: false
      }, false);
      return { ok: true, departedCount: departed.length, departed };
    } catch (err) {
      const msg = String((err && err.message) || err || "派遣中断");
      showToast(
        departed.length ? `派遣中断（已出发 ${departed.length} 队）` : "派遣未完成",
        msg + (currentStatus ? `\n最后步骤：${currentStatus}` : ""),
        "warn",
        9000
      );
      setDispatchStatus({
        active: false,
        mode,
        step: departed.length,
        total: slotsInput.length,
        currentBay: null,
        message: msg,
        done: true,
        error: msg,
        stoppedByReceiptMismatch: false
      }, false);
      return { ok: false, error: msg, departedCount: departed.length, departed };
    } finally {
      dispatching = false;
      if (mtx && typeof mtx.release === "function") mtx.release(MUTEX_OWNER);
      scheduleSync(true);
    }
  }

  // ===========================================================================
  // 6. Command Handlers (PCG_UG_PLAN_GET / RUN / CONFIG / DISPATCH)
  // ===========================================================================
  function extractForwardConfigPatch(raw) {
    if (!raw || typeof raw !== "object") return {};
    const patch = {};
    if (typeof raw.goal === "string") patch.goal = raw.goal;
    if (typeof raw.useFriends === "boolean") patch.useFriends = raw.useFriends;
    else if (typeof raw.considerFriends === "boolean") patch.useFriends = raw.considerFriends;
    if (typeof raw.precision === "string") patch.precision = raw.precision;
    if (typeof raw.stableDay === "boolean") patch.stableDay = raw.stableDay;
    if (typeof raw.skipConfirm80 === "boolean") patch.skipConfirm80 = raw.skipConfirm80;
    if (typeof raw.floorMode === "string") patch.floorMode = normalizeFloorModeKey(raw.floorMode);
    if (typeof raw.cadence81 === "string") patch.cadence81 = raw.cadence81;
    if (typeof raw.reserveMode === "string") patch.reserveMode = raw.reserveMode;
    if (typeof raw.ancientMode === "string") patch.ancientMode = raw.ancientMode;
    if (typeof raw.darkMode === "string") patch.darkMode = raw.darkMode;
    if (raw.budget !== undefined && Number.isFinite(Number(raw.budget))) patch.budget = Number(raw.budget);
    if (typeof raw.allowMega === "boolean") patch.allowMega = raw.allowMega;
    if (raw.runs !== undefined && Number.isFinite(Number(raw.runs))) patch.runs = Number(raw.runs);
    if (typeof raw.reserve === "boolean") patch.reserve = raw.reserve;
    if (typeof raw.lootMode === "string") patch.lootMode = raw.lootMode;
    return patch;
  }

  function applyConfigPatchToPlanner(P, planner, rawPatch) {
    const patch = extractForwardConfigPatch(rawPatch);
    if (Object.keys(patch).length > 0 && typeof planner.setConfig === "function") {
      planner.setConfig(patch);
    }
    // Defensive floorMode sync in case older PCC.planner.setConfig didn't persist floorMode directly
    if (patch.floorMode !== undefined) {
      const curFloorMode = typeof planner.getConfig === "function" ? planner.getConfig()?.floorMode : undefined;
      if (curFloorMode !== patch.floorMode) {
        if (P && P.floorReview && typeof P.floorReview.setMode === "function") {
          P.floorReview.setMode(patch.floorMode);
        } else if (P && P.store && typeof P.store.set === "function") {
          P.store.set("floorMode", patch.floorMode);
        }
      }
    }
    return patch;
  }

  async function handlePlanRun(detail) {
    const P = getPCC();
    const planner = P && P.planner;
    if (!planner) return { ok: false, error: "当前页面未加载 PCC.planner。" };
    const opts = (detail && (detail.opts || detail.payload)) || detail || {};

    try {
      if (opts && typeof opts === "object") {
        applyConfigPatchToPlanner(P, planner, opts);
      }

      const wantFriends = Boolean(
        opts.useFriends ?? opts.considerFriends ?? planner.getState?.()?.useFriends ?? false
      );
      if (P.engine && P.engine.status === "failed" && typeof P.engine.reset === "function") {
        P.engine.reset();
      }
      if (typeof planner.compute === "function") {
        // Trigger compute asynchronously so RPC replies immediately while live progress streams via PCG_UG_PLAN_SYNC
        Promise.resolve(planner.compute(opts)).catch((err) => {
          showToast("地下规划失败", String((err && err.message) || err), "warn", 7000);
          scheduleSync(true);
        });
      } else if (P.ui && P.ui.actions && typeof P.ui.actions["plan-run"] === "function") {
        if (wantFriends && P.friends && typeof P.friends.refresh === "function" && !P.friends.loaded?.(readLiveSave())) {
          await P.friends.refresh().catch(() => {});
        }
        Promise.resolve(P.ui.actions["plan-run"]()).catch(() => {});
      } else {
        return { ok: false, error: "PCC.planner.compute 不可用。" };
      }

      const plan = syncPlanToSw(true);
      return { ok: true, started: true, plan };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || err) };
    }
  }

  function handlePlanCancel() {
    const P = getPCC();
    const planner = P && P.planner;
    if (!planner) return { ok: false, error: "当前页面未加载 PCC.planner。" };
    try {
      if (typeof planner.cancel === "function") {
        planner.cancel(true);
      } else if (P.ui && P.ui.actions && typeof P.ui.actions["plan-cancel"] === "function") {
        P.ui.actions["plan-cancel"]({ internal: true });
      }
      const plan = syncPlanToSw(true);
      return { ok: true, cancelled: true, plan };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || err) };
    }
  }

  function handlePlanConfig(detail) {
    const P = getPCC();
    const planner = P && P.planner;
    if (!planner) return { ok: false, error: "当前页面未加载 PCC.planner。" };
    const rawPatch = (detail && (detail.patch || detail.config || detail.payload)) || detail || {};
    try {
      applyConfigPatchToPlanner(P, planner, rawPatch);
      const plan = syncPlanToSw(true);
      return { ok: true, plan };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || err) };
    }
  }

  function verifyStagedBays(plan) {
    const P = getPCC();
    const afterSave = readLiveSave();
    if (!afterSave) {
      throw new Error("上阵后无法读取游戏存档，无法确认是否上阵成功。");
    }
    const slots = Array.isArray(plan?.slots) ? plan.slots : [];
    const ugRootLive = Boolean(typeof document !== "undefined" && document.querySelector && document.querySelector("#ug-root .ug"));
    for (const slot of slots) {
      const bay = Number(slot.bay);
      const wantIds = (Array.isArray(slot.team) ? slot.team : []).map((m) => String(m?.uid ?? ""));
      const liveIds = (Array.isArray(afterSave.eventTeams?.["under:" + bay]) ? afterSave.eventTeams["under:" + bay] : []).map(String);
      const teamOk = wantIds.length === liveIds.length && wantIds.every((u, idx) => u === liveIds[idx]);
      if (!teamOk) {
        throw new Error(`第 ${bay + 1} 洞队伍未成功上阵（当前 ${liveIds.length}/${wantIds.length} 人），请检查游戏弹窗或地下通道页面。`);
      }
      const sel = typeof document !== "undefined" && document.querySelector
        ? document.querySelector('#ug-root select[data-ug-from="' + bay + '"]')
        : null;
      if (sel && sel.tagName === "SELECT") {
        if (Number(sel.value) !== Number(slot.from)) {
          throw new Error(`第 ${bay + 1} 洞出发层未更新为第 ${slot.from} 层（当前第 ${sel.value || 1} 层）。`);
        }
      } else if (ugRootLive) {
        // v0.6.42 omits the selector when only the default starting floor is available.
        const starts = P?.underground?.quota?.(afterSave, P.now?.() ?? Date.now())?.starts;
        if (Number(slot.from) === 1 && starts?.length === 1 && starts[0] === 1 &&
            document.querySelector(`#ug-root .ug-bay[data-bay="${bay}"]`)) continue;
        throw new Error(`未在地下通道页面找到第 ${bay + 1} 洞的出发层控件，无法确认上阵结果。`);
      }
    }
  }

  async function handleDispatch(detail) {
    const P = getPCC();
    const planner = P && P.planner;
    if (!planner) return { ok: false, error: "当前页面未加载 PCC.planner。" };
    if (dispatching || dispatchStarting) return { ok: false, error: "地下派遣正在进行中，请稍候…" };
    dispatchStarting = true;
    try {
      return await runHandleDispatch(detail, P, planner);
    } finally {
      dispatchStarting = false;
    }
  }

  async function runHandleDispatch(detail, P, planner) {
    const payload = (detail && detail.payload && typeof detail.payload === "object") ? detail.payload : (detail || {});
    const mode = String(payload.mode || "stageAndDepart");
    const forceWithoutMega = Boolean(payload.forceWithoutMega);

    // Stage only (no depart) — dismiss benign offline recap, validate upfront, propagate real errors & verify DOM/save state
    if (mode === "stageOnly") {
      const hasStageFn =
        typeof planner.stagePlan === "function" ||
        Boolean(P.ui && P.ui.actions && typeof P.ui.actions["plan-stage"] === "function");
      if (!hasStageFn) {
        return { ok: false, error: "当前版本未提供 stagePlan 接口。" };
      }
      try {
        assertPilotIdle({ requireInactive: true });
      } catch (err) {
        const msg = String((err && err.message) || err);
        setDispatchStatus({
          active: false, mode: "stageOnly", step: 0, total: 0, currentBay: null,
          message: msg, done: true, error: msg, stoppedByReceiptMismatch: false
        });
        return { ok: false, error: msg };
      }
      const mtx = root.__PCC_MUTEX__;
      if (mtx && typeof mtx.isHeldByOther === "function" && mtx.isHeldByOther("stagePlan") && !isPreemptableMutexHolder(mtx)) {
        const holder = (typeof mtx.owner === "function" ? mtx.owner() : "") || "其他模块";
        const msg = `自动化互斥锁正被「${holder}」占用，请稍后再试。`;
        setDispatchStatus({
          active: false, mode: "stageOnly", step: 0, total: 0, currentBay: null,
          message: msg, done: true, error: msg, stoppedByReceiptMismatch: false
        });
        return { ok: false, error: msg };
      }
      // Safely dismiss read-only offline welcome-back recap modal before checking for blocking modals
      if (P.pilotSteps && typeof P.pilotSteps.dismissOfflineRecap === "function") {
        try { await P.pilotSteps.dismissOfflineRecap(); } catch {}
      }
      if (P.pilotSteps && typeof P.pilotSteps.modal === "function" && P.pilotSteps.modal()) {
        const msg = "请先关闭游戏内的提示弹窗后再上阵。";
        showToast("地下上阵失败", msg, "warn", 7000);
        setDispatchStatus({
          active: false, mode: "stageOnly", step: 0, total: 0, currentBay: null,
          message: msg, done: true, error: msg, stoppedByReceiptMismatch: false
        });
        return { ok: false, error: msg };
      }
      const liveSave = readLiveSave();
      const state = readPlannerState(liveSave);
      const plan = state.out && state.out.ok && state.valid ? state.out : null;
      const totalBays = Array.isArray(plan?.slots) ? plan.slots.length : 0;
      if (!plan || !totalBays) {
        const msg = "当前没有有效的地下规划方案，请先重新生成。";
        showToast("地下上阵失败", msg, "warn", 7000);
        setDispatchStatus({
          active: false, mode: "stageOnly", step: 0, total: 0, currentBay: null,
          message: msg, done: true, error: msg, stoppedByReceiptMismatch: false
        });
        return { ok: false, error: msg };
      }
      const conflicts = detectMegaConflicts(plan, liveSave);
      const blocked = conflicts.filter((c) => c.status === "blocked_by_other");
      const needEquip = conflicts.filter((c) => c.status === "need_equip");
      const unresolved = [...blocked, ...needEquip];
      if (unresolved.length > 0) {
        const lines = unresolved.map((c) =>
          c.status === "blocked_by_other"
            ? `• ${c.stoneName}（正装在 ${c.holderName} 身上 → 需给 ${c.baseName}）`
            : `• ${c.stoneName}（库存已有 → 请先装给 ${c.baseName}）`
        );
        const msg = `存在 ${unresolved.length} 颗未就绪 Mega 石，无法仅上阵：\n${lines.join("\n")}`;
        showToast("地下上阵被 Mega 形态拦截", msg, "warn", 9000);
        setDispatchStatus({
          active: false, mode: "stageOnly", step: 0, total: totalBays, currentBay: null,
          message: msg, done: true, error: msg, stoppedByReceiptMismatch: false
        });
        return {
          ok: false,
          waitingForMega: true,
          error: msg,
          conflicts,
          blockedCount: blocked.length,
          needEquipCount: needEquip.length
        };
      }
      const activeBays = new Set(
        (Array.isArray(liveSave?.under?.slots) ? liveSave.under.slots : [])
          .map((x) => Number(x?.bay))
          .filter(Number.isFinite)
      );
      for (const slot of plan.slots) {
        if (activeBays.has(Number(slot.bay))) {
          const msg = `第 ${Number(slot.bay) + 1} 洞已有队伍在探险中，无法上阵。`;
          showToast("地下上阵失败", msg, "warn", 7000);
          setDispatchStatus({
            active: false, mode: "stageOnly", step: 0, total: totalBays, currentBay: null,
            message: msg, done: true, error: msg, stoppedByReceiptMismatch: false
          });
          return { ok: false, error: msg };
        }
        try {
          assertTeamCompositionLegality(slot.team, liveSave, { forceWithoutMega });
        } catch (err) {
          const msg = String((err && err.message) || err);
          showToast("地下上阵失败", msg, "warn", 7000);
          setDispatchStatus({
            active: false, mode: "stageOnly", step: 0, total: totalBays, currentBay: null,
            message: msg, done: true, error: msg, stoppedByReceiptMismatch: false
          });
          return { ok: false, error: msg };
        }
      }

      if (dispatching) return { ok: false, error: "地下派遣正在进行中，请稍候…" };
      dispatching = true;
      setDispatchStatus({
        active: true,
        mode: "stageOnly",
        step: 0,
        total: totalBays,
        currentBay: null,
        message: "正在上阵地下队伍…",
        done: false,
        error: "",
        stoppedByReceiptMismatch: false
      });

      Promise.resolve()
        .then(async () => {
          if (P.pilotSteps && typeof P.pilotSteps.dismissOfflineRecap === "function") {
            await P.pilotSteps.dismissOfflineRecap();
          }
          if (typeof planner.stagePlan === "function") {
            await planner.stagePlan();
          } else {
            await P.ui.actions["plan-stage"]();
          }
          verifyStagedBays(plan);
          setDispatchStatus({
            active: false,
            mode: "stageOnly",
            step: totalBays,
            total: totalBays,
            currentBay: null,
            message: "地下队伍上阵完成",
            done: true,
            error: "",
            stoppedByReceiptMismatch: false
          }, false);
        })
        .catch((err) => {
          const msg = String((err && err.message) || err || "上阵失败");
          showToast("地下上阵失败", msg, "warn", 7000);
          setDispatchStatus({
            active: false,
            mode: "stageOnly",
            currentBay: null,
            message: msg,
            done: true,
            error: msg,
            stoppedByReceiptMismatch: false
          }, false);
        })
        .finally(() => {
          dispatching = false;
          scheduleSync(true);
        });

      return { ok: true, started: true, mode: "stageOnly", totalBays };
    }

    if (mode !== "stageAndDepart" && mode !== "unmegaAndDepart") {
      return { ok: false, error: `未知的派遣模式：${mode}` };
    }

    const liveSave = readLiveSave();
    const state = readPlannerState(liveSave);
    const plan = state.out && state.out.ok && state.valid ? state.out : null;
    if (!plan || !Array.isArray(plan.slots) || !plan.slots.length) {
      showToast("无法派遣", "当前没有有效的地下规划方案，请先点击「生成今日地下规划」。", "warn", 6000);
      return { ok: false, error: "当前没有有效的地下规划方案，请先重新生成。" };
    }

    try {
      assertPilotIdle();
    } catch (err) {
      return { ok: false, error: String((err && err.message) || err) };
    }

    const mtx = root.__PCC_MUTEX__;
    if (mtx && typeof mtx.isHeldByOther === "function" && mtx.isHeldByOther(MUTEX_OWNER) && !isPreemptableMutexHolder(mtx)) {
      const holder = (typeof mtx.owner === "function" ? mtx.owner() : "") || "其他模块";
      return { ok: false, error: `自动化互斥锁正被「${holder}」占用，请稍后再试。` };
    }

    const autoUnmega = await readAutoUnmegaPref();
    const conflicts = detectMegaConflicts(plan, liveSave);
    const blocked = conflicts.filter((c) => c.status === "blocked_by_other");
    const needEquip = conflicts.filter((c) => c.status === "need_equip");
    const unresolved = [...blocked, ...needEquip];

    // Case A: autoUnmega is OFF (strict default) and mode is not explicit unmegaAndDepart
    if (!autoUnmega && mode !== "unmegaAndDepart") {
      if (unresolved.length > 0 && !forceWithoutMega) {
        // DO NOT discard the plan! Remind user cleanly in Stitch Direction B toast.
        const lines = unresolved.map((c) => {
          if (c.status === "blocked_by_other") {
            return `• ${c.stoneName}（正装在 ${c.holderName} 身上 → 需给 ${c.baseName}）`;
          }
          return `• ${c.stoneName}（库存已有 → 请先装给 ${c.baseName}）`;
        });
        showToast(
          "检测到未就绪的 Mega 石（规划已保留）",
          `请先装备以下超级石，再点击「一键上阵并出发」：\n${lines.join("\n")}`,
          "warn",
          10000
        );
        syncPlanToSw(true);
        return {
          ok: false,
          waitingForMega: true,
          conflicts,
          blockedCount: blocked.length,
          needEquipCount: needEquip.length
        };
      }

      if (!P.pilotSteps || typeof P.pilotSteps.actions !== "function") {
        return { ok: false, error: "当前页面未加载 PCC.pilotSteps，无法自动派遣。" };
      }
      if (dispatching) return { ok: false, error: "地下派遣正在进行中，请稍候…" };
      if (!(await acquireDispatchMutexWithPreempt(mtx))) {
        const holder = (mtx && typeof mtx.owner === "function" ? mtx.owner() : "") || "其他模块";
        return { ok: false, error: `自动化互斥锁正被「${holder}」占用，请稍后再试。` };
      }
      if (dispatching) {
        if (mtx && typeof mtx.release === "function") mtx.release(MUTEX_OWNER);
        return { ok: false, error: "地下派遣正在进行中，请稍候…" };
      }
      dispatching = true;
      setDispatchStatus({
        active: true,
        mode,
        step: 0,
        total: plan.slots.length,
        currentBay: plan.slots[0] ? plan.slots[0].bay + 1 : null,
        message: `准备派遣（共 ${plan.slots.length} 队）…`,
        done: false,
        error: "",
        stoppedByReceiptMismatch: false
      });
      Promise.resolve().then(() =>
        executeSequentialDepart(plan.slots, {
          mode,
          planOnline: Boolean(plan.online),
          forceWithoutMega,
          equipNeeded: false,
          mutexAlreadyAcquired: true
        })
      );
      return { ok: true, started: true, mode, totalBays: plan.slots.length };
    }

    // Case B: autoUnmega is ON (user explicitly opted in) or mode === 'unmegaAndDepart'
    if (blocked.length > 0 && !forceWithoutMega) {
      const unfixable = blocked.filter((c) => !c.canAutoUnmega || !c.holderUid);
      if (unfixable.length > 0) {
        const reasons = unfixable.map((c) => `• ${c.stoneName}：${c.holderBusyReason || "无法自动卸下"}`).join("\n");
        showToast("部分冲突 Mega 石无法自动卸下", reasons, "warn", 10000);
        return {
          ok: false,
          error: "存在无法自动卸下的冲突 Mega 石。",
          conflicts,
          unfixable
        };
      }

      // Deduplicate holder targets for atomic batch unmega
      const targets = [];
      const seenHolders = new Set();
      for (const c of blocked) {
        if (seenHolders.has(c.holderUid)) continue;
        seenHolders.add(c.holderUid);
        targets.push({ uid: c.holderUid, monId: c.holderId, megaKey: c.megaKey });
      }

      if (dispatching) return { ok: false, error: "地下派遣正在进行中，请稍候…" };
      if (!(await acquireDispatchMutexWithPreempt(mtx))) {
        const holder = (mtx && typeof mtx.owner === "function" ? mtx.owner() : "") || "其他模块";
        return { ok: false, error: `自动化互斥锁正被「${holder}」占用，请稍后再试。` };
      }
      if (dispatching) {
        if (mtx && typeof mtx.release === "function") mtx.release(MUTEX_OWNER);
        return { ok: false, error: "地下派遣正在进行中，请稍候…" };
      }

      dispatching = true;
      setDispatchStatus({
        active: true,
        mode,
        step: 0,
        total: plan.slots.length,
        currentBay: null,
        message: `正在备份存档并批量卸下 ${targets.length} 颗冲突 Mega 石…`,
        done: false,
        error: "",
        stoppedByReceiptMismatch: false
      });
      showToast("正在备份存档并批量卸下冲突 Mega 石…", `共需卸下 ${targets.length} 颗超级石，完成后页面将自动刷新并继续派遣。`, "info", 8000);

      // Run backup + resume ticket + batch unmega asynchronously so RPC replies immediately
      Promise.resolve()
        .then(async () => {
          await triggerPreMutationBackup("ug-auto-unmega");
          checkDispatchLock(mtx);
          const planOnline = Boolean(plan.online);
          const resumeTicket = {
            owner: getOwnerKey(liveSave),
            day: plan.day || getCurrentDay(),
            goal: plan.goal || "",
            planOnline,
            n0: plan.n0 != null && Number.isFinite(Number(plan.n0))
              ? Number(plan.n0)
              : (liveSave && liveSave.under && Number.isFinite(Number(liveSave.under.n)) ? Number(liveSave.under.n) : 0),
            bayOrder: plan.slots.map((s) => {
              const geo = extractSlotGeodes(s, planOnline);
              return {
                bay: Number(s.bay),
                from: Number(s.from),
                theme: String(s.theme || ""),
                runN: s.runN != null && Number.isFinite(Number(s.runN)) ? Number(s.runN) : null,
                floors: s.floors != null && Number.isFinite(Number(s.floors)) ? Math.round(Number(s.floors)) : null,
                geodesArr: geo.arr.slice(),
                planOnline,
                teamUids: (s.team || []).map((m) => String(m.uid)),
                team: (s.team || []).map((m) => {
                  const sp = Number(m.id);
                  const lvl = Math.floor(+m.level || 1);
                  const rank = Math.floor(+m.rank || 0);
                  return {
                    uid: String(m.uid),
                    id: sp,
                    sp,
                    lvl,
                    level: lvl,
                    rank,
                    shiny: Boolean(m.shiny),
                    lent: m.lent ? { name: m.lent.name || "", from: m.lent.from || "" } : null
                  };
                }),
                changes: (Array.isArray(s.changes) ? s.changes : []).map((c) => ({
                  kind: c.kind || "on",
                  key: c.key || "",
                  uid: String(c.uid),
                  from: Number(c.from),
                  to: Number(c.to),
                  shiny: Boolean(c.shiny)
                }))
              };
            }),
            needEquipAfterReload: [...blocked, ...needEquip].map((c) => ({
              kind: "on",
              key: c.megaKey,
              uid: c.uid,
              from: c.baseId,
              to: c.monId,
              shiny: Boolean(c.shiny)
            })),
            ts: Date.now()
          };

          root.sessionStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(resumeTicket));
          const batchRes = await requestBatchUnmega(targets, RESUME_STORAGE_KEY);
          if (!batchRes || !batchRes.ok) {
            try { root.sessionStorage.removeItem(RESUME_STORAGE_KEY); } catch {}
            const reason = (batchRes && batchRes.reason) || "批量卸下 Mega 石失败。";
            showToast("自动卸下 Mega 石失败", reason, "warn", 9000);
            setDispatchStatus({
              active: false,
              mode,
              currentBay: null,
              message: reason,
              done: true,
              error: reason
            }, false);
            return;
          }
          showToast(
            `已原子卸下 ${batchRes.count || targets.length} 颗冲突 Mega 石`,
            "正在刷新页面，刷新后将自动装备并按推荐顺序出发…",
            "ok",
            5000
          );
          setDispatchStatus({
            active: true,
            mode,
            message: `已卸下 ${batchRes.count || targets.length} 颗冲突 Mega 石，正在刷新页面…`,
            done: false,
            error: ""
          }, false);
        })
        .catch((err) => {
          try { root.sessionStorage.removeItem(RESUME_STORAGE_KEY); } catch {}
          const msg = String((err && err.message) || err || "自动卸下 Mega 石失败。");
          showToast("自动卸下 Mega 石失败", msg, "warn", 9000);
          setDispatchStatus({
            active: false,
            mode,
            currentBay: null,
            message: msg,
            done: true,
            error: msg
          }, false);
        })
        .finally(() => {
          dispatching = false;
          if (mtx && typeof mtx.release === "function") mtx.release(MUTEX_OWNER);
          scheduleSync(true);
        });

      return { ok: true, started: true, mode, totalBays: plan.slots.length, unequipping: true, unequipCount: targets.length };
    }

    // No blocked_by_other conflicts -> equip any need_equip stones & depart asynchronously!
    if (!P.pilotSteps || typeof P.pilotSteps.actions !== "function") {
      return { ok: false, error: "当前页面未加载 PCC.pilotSteps，无法自动派遣。" };
    }
    if (dispatching) return { ok: false, error: "地下派遣正在进行中，请稍候…" };
    if (!(await acquireDispatchMutexWithPreempt(mtx))) {
      const holder = (mtx && typeof mtx.owner === "function" ? mtx.owner() : "") || "其他模块";
      return { ok: false, error: `自动化互斥锁正被「${holder}」占用，请稍后再试。` };
    }
    if (dispatching) {
      if (mtx && typeof mtx.release === "function") mtx.release(MUTEX_OWNER);
      return { ok: false, error: "地下派遣正在进行中，请稍候…" };
    }

    const equipList = needEquip.map((c) => ({
      kind: "on",
      key: c.megaKey,
      uid: c.uid,
      from: c.baseId,
      to: c.monId,
      shiny: Boolean(c.shiny)
    }));

    dispatching = true;
    setDispatchStatus({
      active: true,
      mode,
      step: 0,
      total: plan.slots.length,
      currentBay: plan.slots[0] ? plan.slots[0].bay + 1 : null,
      message: `准备派遣（共 ${plan.slots.length} 队）…`,
      done: false,
      error: "",
      stoppedByReceiptMismatch: false
    });

    Promise.resolve().then(() =>
      executeSequentialDepart(plan.slots, {
        mode,
        planOnline: Boolean(plan.online),
        forceWithoutMega,
        equipNeeded: !forceWithoutMega && equipList.length > 0,
        equipList,
        mutexAlreadyAcquired: true
      })
    );

    return { ok: true, started: true, mode, totalBays: plan.slots.length };
  }

  // ===========================================================================
  // 7. Post-Reload Auto-Resume (sessionStorage['pcg:ug-dispatch-resume'])
  // ===========================================================================
  async function waitForGameReady(timeoutMs = 15000) {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      const P = getPCC();
      const save = readLiveSave();
      const tabsReady = Boolean(document.querySelector("#app #tabs") && !document.body.classList.contains("titled"));
      if (P && P.pilotSteps && save && save.under && tabsReady) {
        return save;
      }
      await new Promise((r) => root.setTimeout(r, 250));
    }
    return null;
  }

  async function checkDispatchResumeOnBoot() {
    let rawTicket = "";
    try {
      rawTicket = root.sessionStorage.getItem(RESUME_STORAGE_KEY) || "";
    } catch {
      return;
    }
    if (!rawTicket) return;

    let ticket = null;
    try {
      ticket = JSON.parse(rawTicket);
    } catch {
      try { root.sessionStorage.removeItem(RESUME_STORAGE_KEY); } catch {}
      return;
    }

    // Expired (> 3 min) or malformed
    if (!ticket || !Array.isArray(ticket.bayOrder) || !ticket.bayOrder.length || !ticket.ts || Date.now() - ticket.ts > RESUME_TTL_MS) {
      try { root.sessionStorage.removeItem(RESUME_STORAGE_KEY); } catch {}
      return;
    }

    const liveSave = await waitForGameReady(15000);
    // Clear resume ticket before executing so we never loop on failure
    try { root.sessionStorage.removeItem(RESUME_STORAGE_KEY); } catch {}

    if (!liveSave) {
      showToast("地下自动派遣恢复超时", "游戏页面未在 15 秒内就绪，请重新点击一键上阵并出发。", "warn", 8000);
      return;
    }

    const curOwner = getOwnerKey(liveSave);
    const curDay = getCurrentDay();
    if ((ticket.owner && curOwner && ticket.owner !== curOwner) || (ticket.day && curDay && ticket.day !== curDay)) {
      showToast("地下自动派遣已取消", "检测到账号或游戏日已变化，已安全中止恢复。", "warn", 7000);
      return;
    }

    showToast(
      "正在恢复地下洞窟派遣",
      `即将装备 Mega 石并按推荐顺序出发共 ${ticket.bayOrder.length} 队…`,
      "info",
      6000
    );

    const equipList = Array.isArray(ticket.needEquipAfterReload) ? ticket.needEquipAfterReload : [];
    const ticketPlanOnline = Boolean(ticket.planOnline);
    const slots = ticket.bayOrder.map((b) => {
      const geodesArr = Array.isArray(b.geodesArr) && b.geodesArr.length === 5
        ? b.geodesArr.map((v) => Number(v) || 0)
        : (Array.isArray(b.geodes) && b.geodes.length === 5 ? b.geodes.map((v) => Number(v) || 0) : null);
      const team = Array.isArray(b.team)
        ? b.team.map((m) => {
            const uidStr = m && m.uid != null && String(m.uid) !== ""
              ? String(m.uid)
              : (m && m.sp != null && m.id != null ? String(m.id) : "");
            const spRaw = m && m.sp != null ? m.sp : (m && m.uid != null ? m.id : null);
            const sp = spRaw != null && Number.isFinite(Number(spRaw)) ? Number(spRaw) : 0;
            const lvlRaw = m ? (m.lvl ?? m.level) : null;
            const lvl = lvlRaw != null && Number.isFinite(Number(lvlRaw)) ? Math.floor(Number(lvlRaw)) : null;
            const rank = m && m.rank != null && Number.isFinite(Number(m.rank)) ? Math.floor(Number(m.rank)) : null;
            const restored = {
              uid: uidStr,
              id: sp,
              sp,
              lvl,
              level: lvl,
              rank,
              lent: m && m.lent ? { name: String(m.lent.name || ""), from: String(m.lent.from || "") } : null
            };
            if (m && m.shiny !== undefined) restored.shiny = Boolean(m.shiny);
            return restored;
          })
        : [];
      return {
        bay: Number(b.bay),
        from: Number(b.from),
        theme: String(b.theme || ""),
        runN: b.runN != null && Number.isFinite(Number(b.runN)) ? Number(b.runN) : null,
        floors: b.floors != null && Number.isFinite(Number(b.floors)) ? Math.round(Number(b.floors)) : null,
        geodesArr,
        planOnline: b.planOnline !== undefined ? Boolean(b.planOnline) : ticketPlanOnline,
        team,
        changes: Array.isArray(b.changes) ? b.changes : []
      };
    });

    await executeSequentialDepart(slots, {
      mode: "unmegaAndDepart",
      planOnline: ticketPlanOnline,
      forceWithoutMega: false,
      equipNeeded: equipList.length > 0,
      equipList
    });
  }

  // ===========================================================================
  // 8. Event Wiring (pcg-ug-cmd, pcc-ug-plan-updated, Save Polling)
  // ===========================================================================
  function sendCmdReply(detail, response) {
    if (!detail || typeof detail !== "object") return;
    if (typeof detail.__respond === "function") {
      try { detail.__respond(response); } catch {}
    } else if (typeof detail.respond === "function") {
      try { detail.respond(response); } catch {}
    }
    if (detail.requestId) {
      try {
        root.dispatchEvent(
          new CustomEvent("pcg-ug-cmd-result", {
            detail: Object.assign({ requestId: detail.requestId }, response)
          })
        );
      } catch {}
    }
  }

  root.addEventListener("pcg-ug-cmd", (ev) => {
    const detail = ev && ev.detail ? ev.detail : null;
    if (!detail || typeof detail !== "object") return;
    const type = String(detail.type || detail.cmd || "");

    let promise;
    if (type === "PCG_UG_PLAN_GET") {
      const plan = syncPlanToSw(true);
      promise = Promise.resolve({ ok: true, plan });
    } else if (type === "PCG_UG_PLAN_RUN") {
      promise = handlePlanRun(detail);
    } else if (type === "PCG_UG_PLAN_CANCEL") {
      promise = Promise.resolve(handlePlanCancel());
    } else if (type === "PCG_UG_PLAN_CONFIG") {
      promise = Promise.resolve(handlePlanConfig(detail));
    } else if (type === "PCG_UG_DISPATCH") {
      promise = handleDispatch(detail);
    } else {
      return;
    }

    promise
      .then((res) => sendCmdReply(detail, res))
      .catch((err) => sendCmdReply(detail, { ok: false, error: String((err && err.message) || err) }));
  });

  root.addEventListener("pcc-ug-plan-updated", () => {
    scheduleSync(false);
  });

  root.addEventListener("storage", (ev) => {
    if (ev && ev.key === SAVE_KEY) {
      scheduleSync(false);
    }
  });

  // Lightweight save-change watcher (same-tab writes don't fire 'storage' event)
  (root.PCG_QOL?.pollUI || root.setInterval)(() => {
    const raw = readRawSave();
    if (raw && raw !== lastSaveRaw) {
      lastSaveRaw = raw;
      scheduleSync(false);
    }
  }, 3000);

  // Initial sync & post-reload resume check
  root.setTimeout(() => {
    lastSaveRaw = readRawSave();
    syncPlanToSw(true);
    Promise.resolve(checkDispatchResumeOnBoot()).catch(() => {});
  }, 1200);

  root.PCG_UG_DISPATCH = Object.freeze({
    __initialized: true,
    isDispatching: () => Boolean(dispatching || dispatchStatus.active || preemptWaiters > 0),
    getDispatchStatus: () => Object.assign({}, dispatchStatus),
    buildUgPlanSnapshot,
    buildClaimOrderSnapshot,
    detectMegaConflicts,
    buildDepartValidator,
    verifyLocalDepartReceipt,
    checkDispatchResumeOnBoot,
    syncPlanToSw,
    handleDispatch,
    RESUME_STORAGE_KEY
  });
})(typeof window !== "undefined" ? window : globalThis);
