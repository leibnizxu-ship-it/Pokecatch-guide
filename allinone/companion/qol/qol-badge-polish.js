/* Poke'Catch Unified MV3 — One-Click Badge Polish
 * Ported cleanly from GreasyFork 609205 TAIL_IIFE (rubCanvasToTarget):
 *  - Injects a clean "一键擦拭全部徽章" button when trainer card (.tc-modal) or badge box (.bs-modal) opens.
 *  - Listens to PCG_QOL_ACTION { action: 'polishBadges' } and { action: 'stopPolishBadges' }.
 *  - Simulates human-like random-speed PointerEvents on canvas.bs-cv.
 *  - Acquires window.__PCC_MUTEX__('badge-polish') and aborts IMMEDIATELY on:
 *      isPilotBusy(), mutex stolen, document.hidden, or any trusted user click outside the button.
 */

(function (root) {
  "use strict";

  if (typeof root.__PCG_BADGE_POLISH_TEARDOWN__ === "function") {
    try {
      root.__PCG_BADGE_POLISH_TEARDOWN__();
    } catch (_) {
      // Ignore prior teardown errors
    }
  }

  const QOL = root.PCG_QOL;
  if (!QOL) {
    return;
  }

  let disposed = false;

  const MUTEX_OWNER = "badge-polish";
  const SHINE_MIN_TRIGGER = 95;
  const REGION_ORDER = ["kanto", "johto", "hoenn", "sinnoh", "unova", "kalos"];
  const REGION_FIRST_CH = {
    kanto: 0,
    johto: 14,
    hoenn: 31,
    sinnoh: 48,
    unova: 66,
    kalos: 84
  };

  const REGION_BADGES = {
    kanto: ["Roche", "Cascade", "Foudre", "Prisme", "Âme", "Marais", "Volcan", "Terre"],
    johto: ["Zéphyr", "Essaim", "Plaine", "Brume", "Minéral", "Choc", "Glacier", "Lever"],
    hoenn: ["Roche (Hoenn)", "Poing", "Dynamo", "Chaleur", "Balance", "Plume", "Esprit", "Pluie"],
    sinnoh: ["Charbon", "Forêt", "Fantôme", "Pavé", "Palustre", "Mine", "Glaçon", "Phare"],
    unova: ["Triple", "Basique", "Élytre", "Volt", "Sismique", "Jet", "Stalactite", "Mythe"],
    kalos: ["Coléoptère", "Mur", "Lutte", "Végétal", "Tension", "Nymphe", "Psychisme", "Iceberg"]
  };

  const STYLE_ID = "pcg-qol-badge-polish-style";
  const BTN_ATTR = "data-pcg-polish-btn";

  let running = false;
  let runToken = 0;
  let flashTimer = 0;
  let statusText = "";
  let statusTone = "";
  let openedModalByPolish = false;
  let modalObserver = null;

  const randomBetween = (minVal, maxVal) => minVal + Math.random() * (maxVal - minVal);
  const waitMs = (ms) => new Promise((resolve) => root.setTimeout(resolve, ms));

  function readBadgeShineValue(saveState, badgeName, nowMs) {
    const now = nowMs == null ? Date.now() : nowMs;
    const shineMap = saveState?.badgeShine && typeof saveState.badgeShine === "object" ? saveState.badgeShine : {};
    const TH = [25, 60, 90];
    const DECAY_VAL = [24, 59, 89];
    const WEEK_MS = 7 * 86400000;
    const stateOf = (z) => (z < TH[0] ? 0 : z < TH[1] ? 1 : z < TH[2] ? 2 : 3);
    const clampShine = (z) => Math.max(0, Math.min(100, +z || 0));
    const rec = shineMap[badgeName];
    if (!rec || !Number.isFinite(+rec.e)) return 59;
    const e0 = clampShine(rec.e);
    const weeks = Math.floor((now - +rec.t) / WEEK_MS);
    if (!(weeks > 0)) return e0;
    const tier = stateOf(e0) - weeks;
    return tier >= 0 ? DECAY_VAL[tier] : 0;
  }

  function collectUnpolishedRegions(saveState) {
    if (!saveState || typeof saveState !== "object") {
      return { ok: false, reason: "no-save", plan: [] };
    }
    const unlockedChapter = Number(saveState.adv?.unlocked) || 0;
    if (unlockedChapter < REGION_FIRST_CH.sinnoh) {
      return { ok: false, reason: "locked", plan: [] };
    }
    const ownedBadges = new Set(Array.isArray(saveState.adv?.badges) ? saveState.adv.badges : []);
    const nowMs = Date.now();
    const plan = [];
    for (const regionKey of REGION_ORDER) {
      const badgeList = REGION_BADGES[regionKey] || [];
      const targets = [];
      for (let i = 0; i < badgeList.length; i++) {
        const badgeName = badgeList[i];
        if (!ownedBadges.has(badgeName)) continue;
        const shineValue = readBadgeShineValue(saveState, badgeName, nowMs);
        if (shineValue < SHINE_MIN_TRIGGER) {
          targets.push({ idx: i, name: badgeName, shine: shineValue });
        }
      }
      if (targets.length) plan.push({ reg: regionKey, targets });
    }
    return { ok: true, reason: "", plan };
  }

  function shouldAbort(token) {
    if (token !== runToken) return true;
    if (root.document?.hidden) return true;
    if (QOL.isPilotBusy()) return true;
    if (QOL.mutex && QOL.mutex.isHeldByOther(MUTEX_OWNER)) return true;
    return false;
  }

  let ownStyleEl = null;

  function ensureStyles() {
    const doc = root.document;
    if (!doc) return;
    if (ownStyleEl && ownStyleEl.isConnected) return;
    doc.querySelectorAll(`#${STYLE_ID}`).forEach((el) => el.remove());
    const style = doc.createElement("style");
    style.id = STYLE_ID;
    style.setAttribute("data-pcg-own", "1");
    style.textContent = [
      `.pcg-polish-btn{appearance:none;display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:9px;border:1px solid rgba(251,191,36,0.52);background:rgba(251,191,36,0.14);color:#fde68a;font-family:${QOL.UI_FONT_FAMILY};font-size:11.5px;font-weight:700;line-height:1.3;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s,color .15s;}`,
      ".pcg-polish-btn:hover{background:rgba(251,191,36,0.24);border-color:#fbbf24;color:#fef3c7;}",
      ".pcg-polish-btn.is-ok{border-color:rgba(52,211,153,0.55);background:rgba(52,211,153,0.16);color:#6ee7b7;}",
      ".pcg-polish-btn.is-warn{border-color:rgba(248,113,113,0.58);background:rgba(248,113,113,0.16);color:#fca5a5;}",
      ':root[data-theme="light"] .pcg-polish-btn{border-color:rgba(180,83,9,0.45);background:rgba(217,119,6,0.10);color:#92400e;}',
      ':root[data-theme="light"] .pcg-polish-btn:hover{background:rgba(217,119,6,0.18);border-color:#b45309;color:#78350f;}',
      ':root[data-theme="light"] .pcg-polish-btn.is-ok{border-color:rgba(21,128,61,0.45);background:rgba(21,128,61,0.10);color:#15803d;}',
      ':root[data-theme="light"] .pcg-polish-btn.is-warn{border-color:rgba(217,72,52,0.48);background:rgba(217,72,52,0.10);color:#b91c1c;}',
      ".pcg-polish-wrap{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin:6px 0 2px;}"
    ].join("");
    (doc.head || doc.documentElement).appendChild(style);
    ownStyleEl = style;
  }

  function syncPolishButtons() {
    const doc = root.document;
    if (!doc) return;
    const btns = doc.querySelectorAll(`[${BTN_ATTR}="1"]`);
    for (const btn of btns) {
      btn.setAttribute("aria-busy", String(running));
      btn.classList.toggle("is-ok", !running && statusTone === "ok");
      btn.classList.toggle("is-warn", running || statusTone === "warn");
      btn.textContent = statusText || "一键擦拭全部徽章";
    }
  }

  function flashStatus(msg, tone, durationMs) {
    if (flashTimer) root.clearTimeout(flashTimer);
    statusText = msg;
    statusTone = tone || "ok";
    syncPolishButtons();
    flashTimer = root.setTimeout(() => {
      flashTimer = 0;
      if (!running) {
        statusText = "";
        statusTone = "";
        syncPolishButtons();
      }
    }, durationMs || 2400);
  }

  function closeOpenedModals() {
    if (!openedModalByPolish) return;
    openedModalByPolish = false;
    const sweep = () => {
      if (running) return;
      root.document?.querySelector?.(".bs-modal .dc-x")?.click();
      root.document?.querySelector?.(".tc-modal .dc-x")?.click();
    };
    sweep();
    root.setTimeout(sweep, 80);
    root.setTimeout(sweep, 220);
  }

  async function waitForSelector(selector, token, timeoutMs) {
    const start = Date.now();
    const limit = timeoutMs || 6000;
    while (Date.now() - start < limit) {
      if (shouldAbort(token)) return null;
      const el = root.document?.querySelector?.(selector);
      if (el) return el;
      await waitMs(80);
    }
    return null;
  }

  function emitPointer(targetEl, eventType, clientX, clientY, buttons) {
    try {
      const PointerEventCtor = root.PointerEvent || root.MouseEvent;
      if (!PointerEventCtor) return;
      targetEl.dispatchEvent(
        new PointerEventCtor(eventType, {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          pointerId: 1,
          pointerType: "mouse",
          isPrimary: true,
          button: eventType === "pointermove" ? -1 : 0,
          buttons
        })
      );
    } catch (err) {
      // Ignore synthetic event errors
    }
  }

  async function rubCanvasToTarget(canvasEl, badgeName, goalShine, token) {
    const maxBursts = 28;
    let sideDir = Math.random() < 0.5 ? -1 : 1;
    for (let burst = 0; burst < maxBursts; burst++) {
      if (shouldAbort(token) || !canvasEl.isConnected) return false;
      QOL.mutex?.touch?.(MUTEX_OWNER, 60000);
      const rect = canvasEl.getBoundingClientRect();
      if (rect.width < 12 || rect.height < 12) return false;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const spanX = rect.width * randomBetween(0.2, 0.3);
      const spanY = rect.height * randomBetween(0.08, 0.18);

      let x = cx + sideDir * spanX * 0.6 + randomBetween(-2, 2);
      let y = cy + randomBetween(-spanY, spanY);
      emitPointer(canvasEl, "pointerdown", x, y, 1);

      const strokes = 4 + Math.floor(Math.random() * 4);
      for (let i = 0; i < strokes; i++) {
        if (shouldAbort(token) || !canvasEl.isConnected) {
          emitPointer(canvasEl, "pointerup", x, y, 0);
          return false;
        }
        await waitMs(Math.round(randomBetween(120, 320)));
        if (shouldAbort(token) || !canvasEl.isConnected) {
          emitPointer(canvasEl, "pointerup", x, y, 0);
          return false;
        }
        sideDir = -sideDir;
        x = cx + sideDir * spanX * randomBetween(0.65, 1.05) + randomBetween(-2, 2);
        y = cy + randomBetween(-spanY, spanY);
        emitPointer(canvasEl, "pointermove", x, y, 1);
      }
      emitPointer(canvasEl, "pointerup", x, y, 0);
      await waitMs(Math.round(randomBetween(140, 260)));

      const liveShine = readBadgeShineValue(QOL.readSave(), badgeName, Date.now());
      if (liveShine >= goalShine) return true;
    }
    return false;
  }

  function stop(resetText, reason) {
    runToken++;
    if (flashTimer) {
      root.clearTimeout(flashTimer);
      flashTimer = 0;
    }
    const wasRunning = running;
    running = false;
    QOL.mutex?.release?.(MUTEX_OWNER);
    if (wasRunning) closeOpenedModals();
    if (reason) {
      flashStatus(reason, "warn", 2000);
    } else if (resetText) {
      statusText = "";
      statusTone = "";
      syncPolishButtons();
    } else {
      syncPolishButtons();
    }
  }

  function beginPolishRun() {
    if (running) return { ok: false, error: "already_running", message: "正在擦拭徽章中，请在游戏页查看进度或点击停止" };
    if (root.document?.hidden) return { ok: false, error: "tab_hidden" };
    if (QOL.isPilotBusy()) {
      flashStatus("挂机忙碌中，已跳过", "warn");
      return { ok: false, error: "pilot_busy" };
    }
    if (!QOL.mutex.acquire(MUTEX_OWNER, 120000)) {
      flashStatus("其他自动化占用中", "warn");
      return { ok: false, error: "mutex_busy" };
    }

    if (flashTimer) {
      root.clearTimeout(flashTimer);
      flashTimer = 0;
    }

    const check = collectUnpolishedRegions(QOL.readSave());
    if (!check.ok) {
      QOL.mutex.release(MUTEX_OWNER);
      const msg = check.reason === "locked" ? "需解锁神奥地区" : "未读取到存档";
      flashStatus(msg, "warn");
      return { ok: false, error: check.reason, message: msg };
    }
    const plan = check.plan;
    if (!plan.length) {
      QOL.mutex.release(MUTEX_OWNER);
      flashStatus("徽章均已擦亮", "ok");
      return { ok: true, polished: 0, total: 0, done: true, message: "徽章均已擦亮" };
    }
    if (root.document?.querySelector?.(".dexcard-modal")) {
      QOL.mutex.release(MUTEX_OWNER);
      flashStatus("请先关闭当前弹窗", "warn");
      return { ok: false, error: "modal_blocking" };
    }

    const existingTc = root.document?.querySelector?.(".tc-modal");
    const trainerBtn = root.document?.querySelector?.("#trainer-btn");
    if (!existingTc && !trainerBtn) {
      QOL.mutex.release(MUTEX_OWNER);
      flashStatus("未找到训练家名片", "warn");
      return { ok: false, error: "no_trainer_btn" };
    }

    const token = ++runToken;
    running = true;
    statusTone = "";
    const totalBadges = plan.reduce((acc, r) => acc + r.targets.length, 0);
    statusText = `停止擦拭 0/${totalBadges}`;
    syncPolishButtons();

    const promise = (async () => {
      let doneBadges = 0;
      let completedAll = false;
      let timedOutCard = false;
      try {
        if (!existingTc) {
          trainerBtn.click();
          openedModalByPolish = true;
        }
        const cardModal = existingTc || (await waitForSelector(".tc-modal", token, 5000));
        if (!cardModal) {
          timedOutCard = true;
          return { ok: false, error: "card_timeout" };
        }

        for (const regionItem of plan) {
          if (shouldAbort(token)) break;
          const boxTrigger = await waitForSelector(`.tc-modal [data-box="${regionItem.reg}"]`, token, 5000);
          if (!boxTrigger) break;
          await waitMs(Math.round(randomBetween(260, 520)));
          if (shouldAbort(token)) break;
          boxTrigger.click();
          const velvet = await waitForSelector(".bs-modal .bs-velvet", token, 5000);
          if (!velvet) break;

          for (const item of regionItem.targets) {
            if (shouldAbort(token)) break;
            const slotEl = velvet.querySelectorAll(".bs-slot")[item.idx];
            if (!slotEl || slotEl.classList.contains("empty")) continue;
            let canvasEl = null;
            const waitStart = Date.now();
            while (Date.now() - waitStart < 5000) {
              if (shouldAbort(token)) break;
              canvasEl = slotEl.querySelector("canvas.bs-cv");
              if (canvasEl) break;
              await waitMs(80);
            }
            if (!canvasEl) continue;
            const goalShine = Math.min(100, 98 + Math.random() * 2);
            const ok = await rubCanvasToTarget(canvasEl, item.name, goalShine, token);
            if (!ok || shouldAbort(token)) break;
            doneBadges++;
            statusText = `停止擦拭 ${doneBadges}/${totalBadges}`;
            syncPolishButtons();
            if (shouldAbort(token)) break;
            await waitMs(Math.round(randomBetween(600, 1500)));
          }

          const closeBoxBtn = root.document?.querySelector?.(".bs-modal .dc-x");
          if (closeBoxBtn && token === runToken) {
            closeBoxBtn.click();
            await waitMs(Math.round(randomBetween(420, 760)));
          }
        }
        if (token === runToken && doneBadges >= totalBadges) {
          completedAll = true;
        }
        return { ok: completedAll, polished: doneBadges, total: totalBadges };
      } finally {
        if (openedModalByPolish && token === runToken) {
          const closeBoxBtn = root.document?.querySelector?.(".bs-modal .dc-x");
          if (closeBoxBtn) {
            closeBoxBtn.click();
            await waitMs(260);
          }
          root.document?.querySelector?.(".tc-modal .dc-x")?.click();
          openedModalByPolish = false;
        }
        if (token === runToken) {
          running = false;
          QOL.mutex.release(MUTEX_OWNER);
          if (completedAll) {
            flashStatus(`已擦亮 ${doneBadges} 枚徽章`, "ok", 2600);
          } else if (timedOutCard) {
            flashStatus("未找到名片窗口", "warn", 2400);
          } else {
            statusText = "";
            statusTone = "";
            syncPolishButtons();
          }
        }
      }
    })();

    return {
      ok: true,
      started: true,
      total: totalBadges,
      status: `已开始擦拭 ${totalBadges} 枚徽章（可在游戏页随时点击停止）`,
      message: `已开始擦拭 ${totalBadges} 枚徽章（可在游戏页随时点击停止）`,
      promise
    };
  }

  async function runNow() {
    const started = beginPolishRun();
    if (!started.started) return started;
    return started.promise;
  }

  // ---------------------------------------------------------------------------
  // Modal Button Injection (Guarded against MutationObserver loops)
  // ---------------------------------------------------------------------------
  function injectModalButton() {
    if (disposed) return;
    const doc = root.document;
    if (!doc) return;
    if (QOL.getPref("badgePolish") === false) {
      for (const el of doc.querySelectorAll(".pcg-polish-wrap[data-pcg-own='1']")) {
        el.remove();
      }
      return;
    }
    const modals = doc.querySelectorAll(".tc-modal, .bs-modal");
    if (!modals.length) return;
    ensureStyles();

    for (const modal of modals) {
      const existingWraps = Array.from(modal.querySelectorAll(".pcg-polish-wrap"));
      if (existingWraps.length > 0) {
        for (let i = 1; i < existingWraps.length; i++) existingWraps[i].remove();
        if (existingWraps[0].querySelector(`[${BTN_ATTR}="1"]`)) continue;
        existingWraps[0].remove();
      }
      const wrap = doc.createElement("div");
      wrap.className = "pcg-polish-wrap";
      wrap.setAttribute("data-pcg-own", "1");

      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "pcg-polish-btn";
      btn.setAttribute(BTN_ATTR, "1");
      btn.setAttribute("data-pcg-own", "1");
      btn.textContent = statusText || "一键擦拭全部徽章";
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (running) stop(true);
        else runNow();
      });

      wrap.appendChild(btn);
      const header = modal.querySelector(".dc-hd, .tc-hd, .bs-hd, header");
      if (header && header.parentNode) {
        header.parentNode.insertBefore(wrap, header.nextSibling);
      } else {
        modal.appendChild(wrap);
      }
    }
    syncPolishButtons();
  }

  function isOwnMutation(record) {
    if (record.target?.getAttribute?.("data-pcg-own") === "1") return true;
    if (record.type === "childList") {
      const added = Array.from(record.addedNodes || []);
      const removed = Array.from(record.removedNodes || []);
      const isOwn = (n) => n?.nodeType === 1 && n.getAttribute?.("data-pcg-own") === "1";
      if ((added.length || removed.length) && added.every(isOwn) && removed.every(isOwn)) {
        return true;
      }
    }
    return false;
  }

  function startObserver() {
    const doc = root.document;
    if (!doc || typeof MutationObserver !== "function") return;
    const target = doc.getElementById("modal-root") || doc.body;
    if (!target) return;
    modalObserver = new MutationObserver((records) => {
      if (records.length > 0 && records.every(isOwnMutation)) return;
      injectModalButton();
    });
    modalObserver.observe(target, { childList: true, subtree: true });
  }

  // Abort immediately on tab hidden or trusted user click outside our polish button
  function onVisibilityChange() {
    if (disposed) return;
    if (root.document?.hidden && running) {
      stop(true);
    }
  }
  root.document?.addEventListener?.("visibilitychange", onVisibilityChange);

  function onDocPointerDown(ev) {
    if (disposed || !running || !ev.isTrusted) return;
    if (ev.target?.closest?.(`[${BTN_ATTR}="1"]`)) return;
    stop(true, "检测到手动操作，已停止擦拭");
  }
  root.document?.addEventListener?.("pointerdown", onDocPointerDown, true);

  const unsubPrefs = QOL.onPrefsChange((prefs, changedKeys) => {
    if (disposed) return;
    if (!changedKeys || changedKeys.includes("badgePolish")) {
      if (!prefs.badgePolish && running) stop(true);
      injectModalButton();
    }
  });

  const unsubPolish = QOL.onAction("polishBadges", () => {
    const res = beginPolishRun();
    if (res.started && res.promise) {
      res.promise.catch(() => {});
      return { ok: true, started: true, total: res.total, status: res.status, message: res.message };
    }
    return res;
  });
  const unsubStopPolish = QOL.onAction("stopPolishBadges", () => {
    stop(true);
    return { ok: true };
  });

  function teardown() {
    if (disposed) return;
    disposed = true;
    stop(true);
    modalObserver?.disconnect?.();
    modalObserver = null;
    try {
      root.document?.removeEventListener?.("visibilitychange", onVisibilityChange);
    } catch (_) {}
    try {
      root.document?.removeEventListener?.("pointerdown", onDocPointerDown, true);
    } catch (_) {}
    try {
      if (typeof unsubPrefs === "function") unsubPrefs();
    } catch (_) {}
    try {
      if (typeof unsubPolish === "function") unsubPolish();
    } catch (_) {}
    try {
      if (typeof unsubStopPolish === "function") unsubStopPolish();
    } catch (_) {}
    try {
      root.document?.querySelectorAll?.(`.pcg-polish-wrap, [${BTN_ATTR}="1"], #${STYLE_ID}`)?.forEach((el) => el.remove());
    } catch (_) {}
    ownStyleEl = null;
  }

  root.__PCG_BADGE_POLISH_TEARDOWN__ = teardown;

  QOL.ready().then(() => {
    if (disposed) return;
    // Remove stale polish wraps from dead prior extension reload so freshly wired buttons attach cleanly
    root.document?.querySelectorAll?.(".pcg-polish-wrap")?.forEach((el) => el.remove());
    injectModalButton();
    startObserver();
  });

  QOL.badgePolish = {
    __initialized: true,
    runNow,
    stop,
    isRunning: () => running,
    readBadgeShineValue,
    collectUnpolishedRegions,
    destroy: teardown
  };
})(typeof window !== "undefined" ? window : globalThis);
