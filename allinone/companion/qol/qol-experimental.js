/* Poke'Catch Unified MV3 — Experimental / High-Risk Features (STRICTLY DEFAULT OFF)
 * Controlled by window.PCG_QOL prefs:
 *  - expUnmega (default: false)
 *  - expAnimSpeed (default: false)
 *    - expAnimSkipCutscene (default: false)
 *    - expAnimAutoSlotStop (default: false)
 *    - expAnimAutoConfirm (default: false)
 *
 * INVARIANT: When both expUnmega and expAnimSpeed are false, do 0 DOM mutations,
 * 0 style injections, 0 observers, and 0 bridge dispatches.
 */

(function (root) {
  "use strict";

  if (root.PCG_QOL_EXPERIMENTAL && root.PCG_QOL_EXPERIMENTAL.__initialized) {
    return;
  }

  const UI_FONT_FAMILY =
    (root.PCG_QOL && root.PCG_QOL.UI_FONT_FAMILY) ||
    "'Plus Jakarta Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',system-ui,sans-serif";

  const UNMEGA_STYLE_ID = "pcg-unmega-style";
  const ANIM_STYLE_ID = "pcg-anim-speed-style";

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
  // PART 1: 卸下超级石 (expUnmega)
  // ===========================================================================
  const unmegaCtrl = (() => {
    let enabled = false;
    let lastClickedUid = "";
    let listenersBound = false;
    let modalObs = null;
    let bootObs = null;
    let syncTimer = 0;
    let noticeEl = null;
    let noticeTimer = 0;
    let reqSeq = 0;

    const UNMEGA_CSS = `
.pkc-unmega-btn { color: #fda4af; border-color: rgba(244,63,94,.55); }
:root[data-theme="light"] .pkc-unmega-btn { color: #be123c; border-color: rgba(190,18,60,.55); }
.pkc-unmega-btn[data-pkc-blocked="1"] { opacity: .58; cursor: not-allowed; }
#pcg-unmega-notice[hidden] { display: none !important; }
#pcg-unmega-notice {
  position: fixed; left: 50%; bottom: 92px; transform: translateX(-50%);
  z-index: 2147483644; max-width: min(360px, calc(100vw - 24px));
  padding: 8px 12px; border-radius: 9px; background: rgba(15,21,35,.96);
  border: 1px solid rgba(251,191,36,.55); color: #fef3c7;
  font-family: ${UI_FONT_FAMILY}; font-size: 12px; line-height: 1.45;
  box-shadow: 0 8px 24px rgba(0,0,0,.45); pointer-events: none; text-align: center;
}`;

    function ensureStyle() {
      if (document.getElementById(UNMEGA_STYLE_ID)) return;
      const st = document.createElement("style");
      st.id = UNMEGA_STYLE_ID;
      st.textContent = UNMEGA_CSS;
      (document.head || document.documentElement).appendChild(st);
    }

    function showNotice(msg) {
      if (!msg) return;
      const body = document.body || document.documentElement;
      if (!body) return;
      ensureStyle();
      if (!noticeEl || !noticeEl.isConnected) {
        noticeEl = document.createElement("div");
        noticeEl.id = "pcg-unmega-notice";
        body.appendChild(noticeEl);
      }
      noticeEl.textContent = String(msg);
      noticeEl.hidden = false;
      root.clearTimeout(noticeTimer);
      noticeTimer = root.setTimeout(() => {
        if (noticeEl) noticeEl.hidden = true;
      }, 3000);
    }

    function readSave() {
      return root.PCG_QOL && typeof root.PCG_QOL.readSave === "function" ? root.PCG_QOL.readSave() : null;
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

    function readCardHints(cardEl) {
      const dexText = cardEl.querySelector(".dc-sum b")?.textContent?.trim() || "";
      const baseDex = /^\d+$/.test(dexText) ? parseInt(dexText, 10) : null;
      const imgs = Array.from(cardEl.querySelectorAll(".dc-hero .w img, .dc-hero img"));
      let artSpeciesId = null;
      for (const img of imgs) {
        const src = img.getAttribute("src") || img.src || "";
        const m = /\/(\d{4,6})\.(?:png|webp|gif|svg)(?:$|[?#])/i.exec(src);
        if (m && REGULAR_MEGA_BY_ID[Number(m[1])]) {
          artSpeciesId = Number(m[1]);
          break;
        }
      }
      const isShiny = Boolean(cardEl.querySelector(".dc-twait"));
      const lvText = cardEl.querySelector(".dc-facts .lvl")?.textContent || "";
      const lvMatch = /(\d+)/.exec(lvText);
      const level = lvMatch ? parseInt(lvMatch[1], 10) : null;
      return { baseDex, artSpeciesId, isShiny, level };
    }

    function matchesHints(mon, hints) {
      if (!mon) return false;
      const entry = REGULAR_MEGA_BY_ID[mon.id];
      if (!entry) return false;
      if (hints.artSpeciesId != null && mon.id !== hints.artSpeciesId) return false;
      if (hints.baseDex != null && entry.baseId !== hints.baseDex) return false;
      if (Boolean(mon.shiny) !== hints.isShiny) return false;
      if (hints.level != null && Math.floor(+mon.level || 1) !== hints.level) return false;
      return true;
    }

    function resolveTarget(saveState, cardEl) {
      const hints = readCardHints(cardEl);
      const list = Array.isArray(saveState?.mons) ? saveState.mons : [];
      if (lastClickedUid) {
        const direct = list.find((m) => m && m.uid != null && String(m.uid) === lastClickedUid);
        if (direct && matchesHints(direct, hints)) return { pokemon: direct, ambiguous: false };
      }
      const matches = list.filter((m) => matchesHints(m, hints));
      if (matches.length === 1) return { pokemon: matches[0], ambiguous: false };
      if (matches.length > 1) return { pokemon: null, ambiguous: true };
      return { pokemon: null, ambiguous: false };
    }

    function layoutMoreActions(actions) {
      if (!actions) return;
      const btns = Array.from(actions.children || []).filter((el) => el?.classList?.contains("btn"));
      const rows = Math.ceil(btns.length / 3);
      for (let r = 0, idx = 0; r < rows; r++) {
        const cols = Math.ceil((btns.length - idx) / (rows - r));
        const span = `span ${6 / cols}`;
        for (let c = 0; c < cols; c++) btns[idx++].style.gridColumn = span;
      }
    }

    function requestBridgeUnmega(uid) {
      return new Promise((resolve) => {
        const requestId = `unmega-${Date.now()}-${++reqSeq}`;
        let done = false;
        const onResult = (ev) => {
          const d = ev && ev.detail;
          if (!d || d.requestId !== requestId) return;
          done = true;
          root.removeEventListener("pcg-exp-unmega-result", onResult);
          resolve(d);
        };
        root.addEventListener("pcg-exp-unmega-result", onResult);
        root.dispatchEvent(new CustomEvent("pcg-exp-unmega", { detail: { uid: String(uid), requestId, reload: true } }));
        root.setTimeout(() => {
          if (done) return;
          root.removeEventListener("pcg-exp-unmega-result", onResult);
          resolve({ ok: false, reason: "MAIN 世界桥接无响应（请确认已重新加载扩展）。" });
        }, 5000);
      });
    }

    async function handleClick(pokemon) {
      const entry = REGULAR_MEGA_BY_ID[pokemon.id];
      const msg = `⚠️ 高风险实验操作确认：\n\n确定要将此宝可梦（#${pokemon.id} Lv.${Math.floor(+pokemon.level || 1)}）退回基础形态（#${entry.baseId}）并取回超级石「${entry.key}」吗？\n\n操作前会自动备份本地存档，完成后页面将自动刷新。`;
      if (!root.confirm(msg)) return;

      // Best-effort backup via canonical saveBackup (preserves cloud/local accountKey & guards) before touching save
      if (root.PCG_QOL?.saveBackup && typeof root.PCG_QOL.saveBackup.runOnce === "function") {
        try {
          await root.PCG_QOL.saveBackup.runOnce(true);
        } catch {}
      } else if (root.PCG_QOL && typeof root.PCG_QOL.sendMessage === "function") {
        try {
          const raw = root.PCG_QOL.readRawSave();
          if (raw) {
            await root.PCG_QOL.sendMessage({
              type: "PCG_BACKUP_SAVE",
              payload: { reason: "unmega", note: "unmega", rawJson: raw, saveRaw: raw }
            });
          }
        } catch {}
      }

      const res = await requestBridgeUnmega(pokemon.uid);
      if (!res || !res.ok) {
        root.alert(`无法卸下超级石：${res?.reason || "未知错误"}`);
        return;
      }
      showNotice("已成功卸下超级石并锁定存档写入，正在刷新页面…");
      if (!res.reloading) {
        root.setTimeout(() => root.location.reload(), 120);
      }
    }

    function syncNow() {
      const cards = Array.from(document.querySelectorAll(".mon-card"));
      if (!cards.length) return;
      for (const card of cards) {
        const existing = card.querySelector(".pkc-unmega-btn");
        const actions = card.querySelector(".more-actions");
        if (!enabled || !actions) {
          if (existing) {
            existing.remove();
            if (actions) layoutMoreActions(actions);
          }
          continue;
        }
        ensureStyle();
        const save = readSave();
        const { pokemon, ambiguous } = resolveTarget(save, card);
        if (!pokemon && !ambiguous) {
          if (existing) {
            existing.remove();
            layoutMoreActions(actions);
          }
          continue;
        }
        const btn = existing || document.createElement("button");
        btn.type = "button";
        btn.className = "btn small outline pkc-unmega-btn";
        btn.style.cssText = `font-family:${UI_FONT_FAMILY};width:100%;height:auto;min-height:var(--control-h,32px);padding:4px 10px;line-height:1.25;white-space:normal;`;
        btn.textContent = "卸下超级石";

        if (ambiguous) {
          const reason = "存在多只同形态同等级个体，请先关闭详情，再直接点击目标宝可梦打开。";
          btn.setAttribute("data-pkc-blocked", "1");
          btn.title = reason;
          btn.onclick = () => showNotice(reason);
        } else {
          const why = checkUnmegaWhy(save, pokemon);
          if (why) {
            btn.setAttribute("data-pkc-blocked", "1");
            btn.title = why;
            btn.onclick = () => showNotice(why);
          } else {
            btn.removeAttribute("data-pkc-blocked");
            btn.title = "实验功能：先备份存档再卸下超级石并刷新";
            btn.onclick = () => handleClick(pokemon);
          }
        }
        if (!existing) {
          const megaBtn = actions.querySelector(".mega-btn");
          if (megaBtn && megaBtn.nextSibling) actions.insertBefore(btn, megaBtn.nextSibling);
          else actions.appendChild(btn);
        }
        layoutMoreActions(actions);
      }
    }

    const onRecordUid = (ev) => {
      if (!enabled) return;
      const t = ev?.target;
      if (!t || typeof t.closest !== "function") return;
      if (t.closest(".mon-card .dc-nav")) {
        lastClickedUid = "";
        return;
      }
      const el = t.closest("[data-uid],[data-team-uid],[data-detail-uid]");
      if (!el || el.closest(".mon-card")) return;
      const uid = el.dataset?.uid || el.dataset?.teamUid || el.dataset?.detailUid || "";
      if (uid) lastClickedUid = String(uid);
    };

    const onKeyNav = (ev) => {
      if (!enabled) return;
      if ((ev.key === "ArrowLeft" || ev.key === "ArrowRight") && document.querySelector(".mon-card")) {
        lastClickedUid = "";
      }
    };

    function scheduleSync() {
      if (syncTimer || !enabled) return;
      syncTimer = root.setTimeout(() => {
        syncTimer = 0;
        syncNow();
      }, 0);
    }

    function attachObservers() {
      const mr = document.getElementById("modal-root");
      if (mr && typeof MutationObserver === "function") {
        if (bootObs) {
          bootObs.disconnect();
          bootObs = null;
        }
        if (!modalObs) {
          modalObs = new MutationObserver(() => {
            if (enabled && document.querySelector("#modal-root .mon-card")) scheduleSync();
          });
          modalObs.observe(mr, { childList: true });
        }
        return true;
      }
      if (!bootObs && typeof MutationObserver === "function") {
        bootObs = new MutationObserver(() => {
          if (attachObservers()) scheduleSync();
        });
        bootObs.observe(document.body || document.documentElement, { childList: true, subtree: true });
      }
      return false;
    }

    function setEnabled(next) {
      const flag = Boolean(next);
      if (flag === enabled) return;
      enabled = flag;
      if (enabled) {
        if (!listenersBound) {
          listenersBound = true;
          document.addEventListener("pointerdown", onRecordUid, true);
          document.addEventListener("click", onRecordUid, true);
          document.addEventListener("keydown", onKeyNav, true);
        }
        attachObservers();
        syncNow();
      } else {
        if (listenersBound) {
          listenersBound = false;
          document.removeEventListener("pointerdown", onRecordUid, true);
          document.removeEventListener("click", onRecordUid, true);
          document.removeEventListener("keydown", onKeyNav, true);
        }
        if (modalObs) {
          modalObs.disconnect();
          modalObs = null;
        }
        if (bootObs) {
          bootObs.disconnect();
          bootObs = null;
        }
        if (syncTimer) {
          root.clearTimeout(syncTimer);
          syncTimer = 0;
        }
        for (const btn of document.querySelectorAll(".pkc-unmega-btn")) {
          const actions = btn.closest(".more-actions");
          btn.remove();
          if (actions) layoutMoreActions(actions);
        }
        document.getElementById(UNMEGA_STYLE_ID)?.remove();
        if (noticeEl) {
          noticeEl.remove();
          noticeEl = null;
        }
      }
    }

    return { setEnabled };
  })();

  // ===========================================================================
  // PART 2: 前端动画加速 (expAnimSpeed)
  // ===========================================================================
  const animSpeedCtrl = (() => {
    let config = {
      enabled: false,
      skipCutscene: false,
      autoSlotStop: false,
      autoConfirm: false
    };
    let obs = null;
    let scanTimer = 0;
    let slotsPollTimer = 0;
    let bridgeSignaledOn = false;
    const cooldownMap = new WeakMap();

    const INSTANT_CSS =
      "*, *::before, *::after { transition-duration: 0s !important; transition-delay: 0s !important; }" +
      ".pkc-xp-ticker.is-fading { transition-duration: 1s !important; }";

    function isVisible(el) {
      if (!el || el.hidden || el.disabled) return false;
      if (el.getAttribute?.("aria-hidden") === "true") return false;
      if (el.offsetWidth === 0 && el.offsetHeight === 0 && el.getClientRects?.().length === 0) return false;
      return true;
    }

    function canTrigger(node, cdMs) {
      const now = Date.now();
      if (now < (cooldownMap.get(node) || 0)) return false;
      cooldownMap.set(node, now + cdMs);
      return true;
    }

    function safeClick(el, cdMs) {
      if (!isVisible(el) || !canTrigger(el, cdMs || 120)) return false;
      try {
        el.click();
        return true;
      } catch {
        return false;
      }
    }

    function firePointerDown(el, cdMs) {
      if (!el || !canTrigger(el, cdMs || 80)) return false;
      try {
        const Ctor = typeof root.PointerEvent === "function" ? root.PointerEvent : root.Event;
        el.dispatchEvent(new Ctor("pointerdown", { bubbles: true, cancelable: true }));
        return true;
      } catch {
        return false;
      }
    }

    function sweepArenaDithers() {
      if (!config.enabled) return;
      for (const el of document.querySelectorAll("#arena > canvas.fx-dither")) {
        try {
          el.remove();
        } catch {}
      }
    }

    function runFastSlotsPass() {
      if (!config.enabled || !config.autoSlotStop) return false;
      const QOL = root.PCG_QOL;
      if (
        (QOL && typeof QOL.isPilotBusy === "function" && QOL.isPilotBusy()) ||
        root.__PCC_MUTEX__?.isHeldByOther?.("exp-anim-slot")
      ) {
        return false;
      }
      const box = document.querySelector(".cs-slots");
      if (!box || (box.offsetWidth === 0 && box.getClientRects?.().length === 0)) return false;
      const startBtn = box.querySelector(".cs-start");
      const multBtn = box.querySelector(".cs-mult");
      const autoBtn = box.querySelector(".cs-auto");
      if (!startBtn || !multBtn) return false;
      const isSpinning = Boolean(multBtn.disabled);
      const isAutoOn = Boolean(autoBtn && (autoBtn.classList?.contains("on") || autoBtn.getAttribute?.("aria-pressed") === "true"));
      if (isSpinning) {
        safeClick(startBtn, 50);
        return true;
      }
      if (isAutoOn) {
        safeClick(startBtn, 80);
        return true;
      }
      return false;
    }

    function ensureSlotsPoll() {
      if (slotsPollTimer || !config.enabled || !config.autoSlotStop) return;
      slotsPollTimer = root.setTimeout(() => {
        slotsPollTimer = 0;
        if (runFastSlotsPass()) ensureSlotsPoll();
      }, 55);
    }

    function stopTimers() {
      if (scanTimer) {
        root.clearTimeout(scanTimer);
        scanTimer = 0;
      }
      if (slotsPollTimer) {
        root.clearTimeout(slotsPollTimer);
        slotsPollTimer = 0;
      }
    }

    function scheduleScan(delayMs) {
      if (scanTimer || !config.enabled) return;
      scanTimer = root.setTimeout(() => {
        scanTimer = 0;
        runDomSkipScan();
      }, delayMs || 45);
    }

    function runDomSkipScan() {
      if (!config.enabled) {
        stopTimers();
        return;
      }
      sweepArenaDithers();

      if (config.skipCutscene) {
        for (const btn of document.querySelectorAll(".heal-fx .fx-skip:not([disabled]):not([data-gone])")) {
          safeClick(btn, 120);
        }
        for (const overlay of document.querySelectorAll(".gd-fx.rk-fx")) {
          const ok = overlay.querySelector(".rk-ok:not([hidden]):not([disabled])");
          if (ok && safeClick(ok, 120)) continue;
          const skip = overlay.querySelector(".rk-skip:not([hidden]):not([disabled])");
          if (skip) safeClick(skip, 120);
        }
        for (const overlay of document.querySelectorAll(".gd-fx:not(.rk-fx)")) {
          const ok = overlay.querySelector(".gd-ok:not([hidden]):not([disabled])");
          if (ok && safeClick(ok, 120)) continue;
          const skip = overlay.querySelector(".gd-skip:not([hidden]):not([disabled])");
          if (skip && safeClick(skip, 120)) continue;
          const canvas = overlay.querySelector(".gd-stage canvas");
          if (canvas) {
            firePointerDown(canvas, 65);
            scheduleScan(75);
          }
        }
        for (const btn of document.querySelectorAll(".fx-skip:not([disabled]):not([data-gone])")) {
          if (btn.closest(".heal-fx, .gd-fx")) continue;
          safeClick(btn, 120);
        }
        for (const tap of document.querySelectorAll(".hx-fx, .lk-fx")) {
          const gone = tap.querySelector(".fx-skip[data-gone]");
          const hint = tap.querySelector(".hx-tap");
          if (gone || (hint && hint.style?.opacity === "1")) firePointerDown(tap, 150);
        }
        for (const intro of document.querySelectorAll("#arena > .legend-intro")) {
          const pe = intro.style?.pointerEvents || root.getComputedStyle(intro)?.pointerEvents;
          if (pe === "auto") firePointerDown(intro, 120);
        }
      }

      if (config.autoConfirm) {
        for (const btn of document.querySelectorAll(".ng-fx.on .ng-say .btn:not([disabled])")) {
          safeClick(btn, 180);
        }
        for (const btn of document.querySelectorAll(
          ".hof-modal .modal-actions .btn.primary:not([disabled]), .hof-modal .modal-actions .btn.gold:not([disabled])"
        )) {
          safeClick(btn, 180);
        }
      }

      if (runFastSlotsPass()) ensureSlotsPoll();
    }

    function syncStyle() {
      const existing = document.getElementById(ANIM_STYLE_ID);
      if (config.enabled) {
        if (!existing) {
          const st = document.createElement("style");
          st.id = ANIM_STYLE_ID;
          st.textContent = INSTANT_CSS;
          (document.head || document.documentElement).appendChild(st);
        }
      } else if (existing) {
        existing.remove();
      }
    }

    function signalBridge(enabledFlag) {
      if (enabledFlag) {
        bridgeSignaledOn = true;
        root.dispatchEvent(new CustomEvent("pcg-exp-anim-speed", { detail: { enabled: true } }));
      } else if (bridgeSignaledOn) {
        bridgeSignaledOn = false;
        root.dispatchEvent(new CustomEvent("pcg-exp-anim-speed", { detail: { enabled: false } }));
      }
    }

    function applyConfig(next) {
      const wasEnabled = config.enabled;
      config = {
        enabled: Boolean(next.expAnimSpeed),
        skipCutscene: Boolean(next.expAnimSpeed && next.expAnimSkipCutscene),
        autoSlotStop: Boolean(next.expAnimSpeed && next.expAnimAutoSlotStop),
        autoConfirm: Boolean(next.expAnimSpeed && next.expAnimAutoConfirm)
      };

      syncStyle();
      if (config.enabled !== wasEnabled) {
        signalBridge(config.enabled);
      }

      if (config.enabled) {
        if (!obs && typeof MutationObserver === "function") {
          obs = new MutationObserver(() => {
            if (!config.enabled) return;
            sweepArenaDithers();
            scheduleScan(45);
          });
          obs.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["hidden", "disabled", "class", "style"]
          });
        }
        scheduleScan(20);
      } else {
        stopTimers();
        if (obs) {
          obs.disconnect();
          obs = null;
        }
      }
    }

    return { applyConfig };
  })();

  // ---------------------------------------------------------------------------
  // Wire to window.PCG_QOL (Strictly default OFF — do nothing until prefs say ON)
  // ---------------------------------------------------------------------------
  function applyPrefs(prefs) {
    const p = prefs || {};
    unmegaCtrl.setEnabled(Boolean(p.expUnmega));
    animSpeedCtrl.applyConfig(p);
  }

  function init() {
    const q = root.PCG_QOL;
    if (q) {
      q.onPrefsChange((prefs) => applyPrefs(prefs));
      q.ready().then((prefs) => applyPrefs(prefs));
    }
  }

  init();

  root.PCG_QOL_EXPERIMENTAL = {
    __initialized: true,
    applyPrefs
  };
})(typeof window !== "undefined" ? window : globalThis);
