(function () {
  const data = window.POKECATCH_GUIDE_DATA;
  if (!data) return;

  let importedSave = null;
  const typeNameMap = Object.fromEntries(data.types.map((t) => [t.id, t.name]));

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getMonName(id) {
    if (data.pokemonNames[id]) return data.pokemonNames[id];
    const pm = window.POKECATCH_EDISON_EXTRA?.pokeMeta?.[id];
    if (pm?.n) return pm.n;
    const md = window.POKECATCH_EDISON_DATA?.monDex?.[id];
    if (md?.n) return md.n;
    const baseId = baseSpeciesId(id);
    if (data.pokemonNames[baseId]) return `${data.pokemonNames[baseId]}(形态)`;
    return `#${id}`;
  }

  function typePillHtml(typeId) {
    const label = typeNameMap[typeId] || typeId;
    return `<span class="type-pill t-${typeId}">${label}</span>`;
  }

  // Toast helper
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 2600);
  }

  // =========================================================
  // 0. Modular Workspace Router & Sub-Tabs
  // =========================================================
  const wsTabs = [...document.querySelectorAll(".ws-tab")];
  const wsViews = [...document.querySelectorAll(".workspace-view")];
  const guideSubTabs = [...document.querySelectorAll("[data-guide-sub]")];
  const guideSubViews = [...document.querySelectorAll(".guide-subview")];
  const gemsSubTabs = [...document.querySelectorAll("[data-gems-sub]")];
  const gemsSubViews = [...document.querySelectorAll(".gems-subpanel")];

  const hashAliases = {
    overview: ["overview"],
    "save-importer": ["overview"],
    dex: ["dex"],
    optimizer: ["optimizer"],
    "team-optimizer": ["optimizer"],
    gems: ["gems", "rankup"],
    priority: ["gems", "priority"],
    taste: ["gems", "taste"],
    guides: ["guides", "main"],
    kalos: ["guides", "main"],
    mega: ["guides", "systems"],
    "main-story": ["guides", "main"],
    cave: ["optimizer"],
    legendary: ["optimizer"],
    elite: ["optimizer"],
    "elite-teams": ["optimizer"],
    secrets: ["guides", "secrets"],
    snowball: ["guides", "snowball"],
    growth: ["guides", "growth"],
    farming: ["guides", "farming"],
    casino: ["guides", "farming"],
    "world-boss": ["optimizer"],
    "bloc-boss": ["optimizer"],
    calc: ["calc"],
    "type-chart": ["calc"],
    "stats-mechanics": ["calc"],
    systems: ["guides", "systems"],
    "other-systems": ["guides", "systems"]
  };

  function switchGuideSub(subId) {
    for (const btn of guideSubTabs) {
      btn.classList.toggle("is-active", btn.dataset.guideSub === subId);
    }
    for (const view of guideSubViews) {
      view.hidden = view.id !== `sub-${subId}`;
    }
  }

  function switchGemsSub(subId) {
    for (const btn of gemsSubTabs) {
      btn.classList.toggle("is-active", btn.dataset.gemsSub === subId);
    }
    for (const view of gemsSubViews) {
      view.hidden = view.dataset.gemsPanel !== subId;
    }
  }

  function switchWorkspace(wsId, subId, updateHash = true) {
    if (wsId === "systems") {
      wsId = "guides";
      subId = subId || "systems";
    }
    const targetWs = wsViews.some((v) => v.dataset.view === wsId) ? wsId : "overview";
    for (const tab of wsTabs) {
      const active = tab.dataset.ws === targetWs;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    }
    for (const view of wsViews) {
      view.hidden = view.dataset.view !== targetWs;
    }
    if (targetWs === "guides" && subId) {
      switchGuideSub(subId);
    }
    if (targetWs === "gems" && subId) {
      switchGemsSub(subId);
    }
    if (updateHash) {
      history.replaceState(null, "", `#${targetWs}`);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  for (const tab of wsTabs) {
    tab.addEventListener("click", () => switchWorkspace(tab.dataset.ws));
  }
  for (const btn of guideSubTabs) {
    btn.addEventListener("click", () => switchGuideSub(btn.dataset.guideSub));
  }
  for (const btn of gemsSubTabs) {
    btn.addEventListener("click", () => switchGemsSub(btn.dataset.gemsSub));
  }
  document.addEventListener("click", (e) => {
    const jump = e.target.closest("[data-ws-jump]");
    if (!jump) return;
    e.preventDefault();
    switchWorkspace(jump.dataset.wsJump);
  });

  function applyHashRoute() {
    const rawHash = location.hash.replace(/^#/, "").trim();
    if (!rawHash) return;
    const mapped = hashAliases[rawHash];
    if (mapped) switchWorkspace(mapped[0], mapped[1], false);
  }
  window.addEventListener("hashchange", applyHashRoute);

  // =========================================================
  // 1. Global Quick Search
  // =========================================================
  const gsInputEl = document.getElementById("global-search-input");
  const gsResultsEl = document.getElementById("global-search-results");

  function buildSearchMatches(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    for (const b of data.bossProfiles) {
      if (b.name.toLowerCase().includes(q)) {
        results.push({
          title: `神兽挑战：${b.name}`,
          sub: "跳转至「公式配队」计算最优 6 人阵容",
          badge: "公式配队",
          action: () => {
            activeOptMode = "boss";
            syncOptModeButtons();
            populateOptTargets();
            optTargetEl.value = String(b.id);
            renderOptimizer();
            switchWorkspace("optimizer");
          }
        });
      }
    }

    const seenMon = new Set();
    for (const m of data.optimizerRoster) {
      if (m.name.toLowerCase().includes(q) && !seenMon.has(m.name)) {
        seenMon.add(m.name);
        results.push({
          title: `${m.name} (${m.tier})`,
          sub: `属性：${m.types.map((t) => typeNameMap[t] || t).join(" / ")} · 跳转至伤害计算与种族值表`,
          badge: "伤害/种族",
          action: () => {
            statsSearchEl.value = m.name;
            renderStatsTable();
            const idx = data.optimizerRoster.findIndex((x) => x.name === m.name);
            if (idx >= 0) {
              dcPresetAtkEl.value = String(idx);
              applyDamagePresets();
            }
            switchWorkspace("calc");
          }
        });
      }
    }

    const ugThemes = Object.values(window.POKECATCH_EDISON_DATA?.underground || {});
    for (const c of ugThemes) {
      if (c.zh.toLowerCase().includes(q) || c.key.toLowerCase().includes(q)) {
        results.push({
          title: `地下洞窟主题：${c.zh}`,
          sub: `敌方属性：${(c.typesZh || []).join(" / ")} · 跳转至公式配队全局 36 人排班`,
          badge: "地下洞窟",
          action: () => {
            activeOptMode = "cave";
            syncOptModeButtons();
            populateOptTargets();
            optTargetEl.value = c.key;
            renderOptimizer();
            switchWorkspace("optimizer");
          }
        });
      }
    }

    const secData = window.POKECATCH_SECRETS_DATA;
    if (secData) {
      for (const d of secData.doors || []) {
        if (
          d.name.toLowerCase().includes(q) ||
          d.location.toLowerCase().includes(q) ||
          d.cipher.toLowerCase().includes(q) ||
          d.answer.toLowerCase().includes(q)
        ) {
          results.push({
            title: `石碑谜题：${d.name}`,
            sub: `${d.location} · ${d.cipher}`,
            badge: "神兽解密",
            action: () => switchWorkspace("guides", "secrets")
          });
        }
      }
      for (const h of secData.hiddenSecrets || []) {
        if (h.title.toLowerCase().includes(q) || h.detail.toLowerCase().includes(q)) {
          results.push({
            title: `隐藏机关：${h.title}`,
            sub: `${h.region} · 跳转至神兽解密与解锁大全`,
            badge: "隐藏解密",
            action: () => switchWorkspace("guides", "secrets")
          });
        }
      }
    }

    return results.slice(0, 8);
  }

  let currentGsMatches = [];
  gsInputEl.addEventListener("input", () => {
    currentGsMatches = buildSearchMatches(gsInputEl.value);
    if (!currentGsMatches.length) {
      gsResultsEl.hidden = true;
      gsResultsEl.innerHTML = "";
      return;
    }
    gsResultsEl.hidden = false;
    gsResultsEl.innerHTML = currentGsMatches
      .map(
        (m, idx) => `
        <button type="button" class="gs-item" data-gs-idx="${idx}">
          <div>
            <div class="gs-title">${m.title}</div>
            <div class="gs-sub">${m.sub}</div>
          </div>
          <span class="tag tag-cobalt">${m.badge}</span>
        </button>`
      )
      .join("");
  });

  gsResultsEl.addEventListener("click", (e) => {
    const item = e.target.closest("[data-gs-idx]");
    if (!item) return;
    const match = currentGsMatches[Number(item.dataset.gsIdx)];
    if (match) match.action();
    gsResultsEl.hidden = true;
    gsInputEl.value = "";
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".global-search-wrap")) {
      gsResultsEl.hidden = true;
    }
  });

  // =========================================================
  // 2. Client-side Save Sync & Importer (100% Local, Zero Upload)
  // =========================================================
  const CACHE_SAVE_KEY = "pokecatch_guide_cached_save_v1";
  const CACHE_META_KEY = "pokecatch_guide_cached_meta_v1";
  const dropzoneEl = document.getElementById("save-dropzone");
  const fileInputEl = document.getElementById("save-file-input");
  const pickBtnEl = document.getElementById("save-pick-btn");
  const clearBtnEl = document.getElementById("save-clear-btn");
  const summaryEl = document.getElementById("save-summary");
  const errorEl = document.getElementById("save-error");
  const gemInventoryEl = document.getElementById("save-gem-inventory");
  const headerSavePillEl = document.getElementById("header-save-pill");
  const headerSaveTextEl = document.getElementById("header-save-text");
  const bookmarkletEl = document.getElementById("bookmarklet-link");
  const bookmarkletCopyEl = document.getElementById("bookmarklet-copy-btn");

  const guideOriginUrl = location.href.split("#")[0];
  const bookmarkletCode =
    "javascript:(()=>{" +
    "const s=localStorage.getItem('gachamon-save-v1');" +
    "if(!s){alert('未在当前页面检测到 Poke\\'Catch 存档，请先进入游戏页面后再点击书签！');return;}" +
    "const w=window.open(" + JSON.stringify(guideOriginUrl) + ",'pokecatch_guide');" +
    "if(!w){alert('浏览器拦截了弹出窗口，请允许弹窗后重试！');return;}" +
    "let done=false;" +
    "const send=()=>{if(done)return;try{w.postMessage({type:'pokecatch-save-sync',saveJson:s,source:'bookmarklet'},'*');}catch(_){}};" +
    "const onMsg=(e)=>{if(e.source===w&&e.data){if(e.data.type==='pokecatch-guide-ready'){send();}else if(e.data.type==='pokecatch-guide-ack'){done=true;clearInterval(tm);window.removeEventListener('message',onMsg);}}};" +
    "window.addEventListener('message',onMsg);" +
    "const tm=setInterval(send,300);" +
    "setTimeout(()=>{clearInterval(tm);window.removeEventListener('message',onMsg);},5000);" +
    "})();";

  bookmarkletEl.href = bookmarkletCode;
  bookmarkletEl.addEventListener("click", (e) => {
    e.preventDefault();
    showToast("请将此蓝色按钮拖动到浏览器书签栏，在游戏页面点击即可一键同步！");
  });
  bookmarkletCopyEl.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(bookmarkletCode);
      showToast("已复制书签代码，新建书签并粘贴到网址栏即可");
    } catch (_) {
      prompt("复制以下书签代码后手动添加到书签网址中：", bookmarkletCode);
    }
  });

  function extractGameSave(text) {
    const raw = JSON.parse(text);
    if (raw && raw.localStorage && typeof raw.localStorage["gachamon-save-v1"] === "string") {
      return JSON.parse(raw.localStorage["gachamon-save-v1"]);
    }
    if (raw && Array.isArray(raw.mons) && raw.trainer) {
      return raw;
    }
    throw new Error("未找到有效的 Poke'Catch 存档字段（gachamon-save-v1）。");
  }

  function getSaveTasteStatMult(taste, stat) {
    if (!taste || typeof taste !== "object") return 1;
    const lv = Math.min(Math.max(Number(taste.up?.[stat] || 0), 0), 25);
    const m = lv / 25;
    const upBonus = 0.2 * (0.6 * (1 - (1 - m) * (1 - m)) + 0.4 * m);
    const hatePen = taste.h === stat ? 0.2 : 0;
    return 1 + upBonus - hatePen;
  }

  function buildSaveState(saveObj, meta) {
    const ownedById = new Map();
    for (const m of saveObj.mons || []) {
      const prev = ownedById.get(m.id) || { maxLevel: 0, hasShiny: false, maxRank: 0, count: 0, bestTaste: null, _bestScore: -1 };
      const gemRank = Math.min(5, Math.max(0, Number(m.rank || 0) || 0));
      const lv = m.level || 0;
      const copyScore = gemRank * 10000 + lv * 50 + (m.shiny ? 200 : 0) + (m.taste?.up ? Object.values(m.taste.up).reduce((a, b) => a + (+b || 0), 0) : 0);
      const isBetter = copyScore >= prev._bestScore;
      ownedById.set(m.id, {
        maxLevel: Math.max(prev.maxLevel, lv),
        hasShiny: prev.hasShiny || Boolean(m.shiny),
        maxRank: Math.max(prev.maxRank, gemRank),
        count: prev.count + 1,
        bestTaste: isBetter ? (m.taste || prev.bestTaste) : prev.bestTaste,
        _bestScore: Math.max(prev._bestScore, copyScore)
      });
    }

    const monsByUid = new Map((saveObj.mons || []).map((m) => [m.uid, m]));
    const teamMons = (saveObj.team || []).map((uid) => monsByUid.get(uid)).filter(Boolean);
    const dexOwnedSet = new Set();
    for (const k of Object.keys(saveObj.dex || {})) {
      const id = Number(k);
      if (!Number.isFinite(id)) continue;
      dexOwnedSet.add(id);
      if (id > 1000) dexOwnedSet.add(baseSpeciesId(id));
    }
    let dexCount = 0;
    for (let i = 1; i <= 649; i++) {
      if (dexOwnedSet.has(i)) dexCount++;
    }
    const lv100Count = (saveObj.mons || []).filter((m) => (m.level || 0) >= 100).length;

    return {
      trainerName: `${saveObj.trainer?.name || "训练师"}#${saveObj.trainer?.tag || "0000"}`,
      playHours: ((saveObj.stats?.playMs || 0) / 3600000).toFixed(1),
      money: Number(saveObj.money || 0).toLocaleString("zh-CN"),
      dexCount,
      lv100Count,
      badgesCount: Object.keys(saveObj.badgeShine || {}).length,
      currentFoeId: saveObj.adv?.zone?.foe || null,
      towerBest: saveObj.tower?.top || saveObj.tower?.best?.floor || 0,
      towerBp: saveObj.tower?.bp || 0,
      underBest: saveObj.under?.best || 0,
      underGems: saveObj.under?.gems || {},
      underPlates: Object.keys(saveObj.under?.plates || {}),
      raidsInfo: {
        doneBoss: saveObj.raids?.doneBoss || {},
        reroll: saveObj.raids?.reroll || null,
        pity: saveObj.raids?.pity || {},
        lastTime: saveObj.raids?.lastTime || null
      },
      candyInfo: {
        type: saveObj.candy?.run?.type || saveObj.candy?.last?.type || null,
        best: saveObj.candy?.best || 0,
        played: saveObj.candy?.played || null,
        inRun: Boolean(saveObj.candy?.run)
      },
      blocInfo: {
        taste: saveObj.bloc?.last?.taste || null,
        boss: saveObj.bloc?.last?.boss || null,
        day: saveObj.bloc?.played || null
      },
      teamMons,
      ownedById,
      dexOwnedSet,
      items: saveObj.items || {},
      zoneDoors: saveObj.zoneDoors || {},
      syncMeta: meta || { source: "file", at: new Date().toISOString() }
    };
  }

  const dailyBroadcastEl = document.getElementById("daily-broadcast");
  const regCnMap = { kanto: "关都", johto: "城都", hoenn: "丰缘", sinnoh: "神奥", unova: "合众", kalos: "卡洛斯" };
  const tasteCnMap = { atk: "Spicy(攻击)", def: "Sour(防御)", spa: "Dry(特攻)", spd: "Bitter(特防)", spe: "Sweet(速度)" };

  const DAILY_CHOICE_KEY = "pokecatch_today_daily_v1";
  const WEEKDAY_ZH = { Mon: "周一", Tue: "周二", Wed: "周三", Thu: "周四", Fri: "周五", Sat: "周六", Sun: "周日" };
  const TASTE_SHORT = { atk: "辣·物攻", def: "酸·物防", spa: "涩·特攻", spd: "苦·特防", spe: "甜·速度", multi: "彩虹全味" };

  function getParisSchedule(now = new Date()) {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Paris",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        weekday: "short",
        hourCycle: "h23"
      })
        .formatToParts(now)
        .map((p) => [p.type, p.value])
    );
    const parisDate = `${parts.year}-${parts.month}-${parts.day}`;
    const parisDay = parts.weekday;
    const h = Number(parts.hour) % 24;
    const m = Number(parts.minute);
    const sec = Number(parts.second);
    const remSec = Math.max(0, 86400 - (h * 3600 + m * 60 + sec));
    const rh = String(Math.floor(remSec / 3600)).padStart(2, "0");
    const rm = String(Math.floor((remSec % 3600) / 60)).padStart(2, "0");
    const rs = String(remSec % 60).padStart(2, "0");
    const schedule = {
      Mon: "普通 (Common)",
      Tue: "普通 (Common)",
      Wed: "少见 (Uncommon)",
      Thu: "普通 (Common)",
      Fri: "少见 (Uncommon)",
      Sat: "稀有 (Rare)",
      Sun: "高人气稀有 (Top Rare)"
    };
    return {
      date: parisDate,
      weekday: parisDay,
      weekdayZh: WEEKDAY_ZH[parisDay] || "",
      isWeekend: parisDay === "Sat" || parisDay === "Sun",
      timeHm: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
      resetText: `${rh}:${rm}:${rs}`,
      rarity: schedule[parisDay] || "常规"
    };
  }

  function getTodayDailyChoice(parisDate) {
    try {
      const raw = localStorage.getItem(DAILY_CHOICE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (parsed && parsed.date === parisDate) return parsed;
    } catch (_) {}
    return {};
  }

  function setTodayDailyChoice(parisDate, patch) {
    const cur = getTodayDailyChoice(parisDate);
    const next = { ...cur, ...patch, date: parisDate };
    try {
      localStorage.setItem(DAILY_CHOICE_KEY, JSON.stringify(next));
    } catch (_) {}
    return next;
  }

  function resolveTodayCandy(parisDate) {
    const c = importedSave?.candyInfo;
    if (c && c.type && (c.inRun || c.played === parisDate)) {
      return { type: c.type, source: c.inRun ? "run" : "save-today", best: c.best || 0, lastType: c.type, lastDay: c.played };
    }
    const picked = getTodayDailyChoice(parisDate).candyType;
    if (picked && typeNameMap[picked]) {
      return { type: picked, source: "manual", best: c?.best || 0, lastType: c?.type || null, lastDay: c?.played || null };
    }
    return { type: null, source: "unset", best: c?.best || 0, lastType: c?.type || null, lastDay: c?.played || null };
  }

  let _lastBroadcastParisDate = null;
  function renderDailyBroadcast() {
    if (!dailyBroadcastEl) return;
    const paris = getParisSchedule();
    _lastBroadcastParisDate = paris.date;

    // 1. 异色团本实时播报（巴黎日历 + 刷新倒计时）
    const raidParts = [
      `<span class="broadcast-clock" id="broadcast-clock">巴黎 ${paris.date.slice(5)} ${paris.weekdayZh} ${paris.timeHm}</span>`,
      `<span>今日 <strong>${paris.rarity}</strong></span>`,
      `<span class="broadcast-countdown" title="巴黎时间 00:00 每日刷新">距刷新 <strong id="broadcast-countdown">${paris.resetText}</strong></span>`
    ];
    if (importedSave) {
      const r = importedSave.raidsInfo;
      if (r.reroll?.to && r.reroll.day === paris.date) {
        raidParts.push(`<span>今日重随：<strong>${regCnMap[r.reroll.to] || r.reroll.to}</strong></span>`);
      }
      const doneEntries = Object.entries(r.doneBoss || {}).sort((a, b) => b[0].localeCompare(a[0]));
      if (doneEntries.length) {
        const [k, bossId] = doneEntries[0];
        const [reg, dt] = k.split("|");
        if (dt === paris.date) {
          raidParts.push(`<span>今日已打：<strong>${regCnMap[reg] || reg}·${getMonName(bossId)}</strong></span>`);
        } else {
          raidParts.push(`<span class="broadcast-muted">上次 ${dt.slice(5)} ${regCnMap[reg] || reg}·${getMonName(bossId)}</span>`);
        }
      }
      const pityList = Object.entries(r.pity || {})
        .filter(([, v]) => v && v.n > 0)
        .map(([reg, v]) => `${regCnMap[reg] || reg} ${v.n}/200`);
      if (pityList.length) {
        raidParts.push(`<span class="broadcast-muted">保底 ${pityList.join("/")}</span>`);
      }
    }

    // 2. 糖果塔实时播报（今日属性识别 / 1 秒速选）
    const todayCandy = resolveTodayCandy(paris.date);
    const candyOptions = data.types
      .map((t) => `<option value="${t.id}" ${todayCandy.type === t.id ? "selected" : ""}>${t.name}系</option>`)
      .join("");
    let candyHtml = "";
    if (todayCandy.type) {
      const cName = typeNameMap[todayCandy.type] || todayCandy.type;
      const statusTag = todayCandy.source === "run" ? "进行中" : todayCandy.source === "save-today" ? "今日" : "今日";
      const bestNote = todayCandy.best ? `<span class="broadcast-muted">最高${todayCandy.best}层</span>` : "";
      candyHtml = `
        <span class="broadcast-badge is-candy">糖果塔</span>
        <span>${statusTag} ${typePillHtml(todayCandy.type)}</span>
        <select class="broadcast-select" data-today-candy-select="1" aria-label="切换今日糖果塔属性" title="切换今日糖果塔属性">
          ${candyOptions}
        </select>
        ${bestNote}
        <button type="button" class="broadcast-link" data-candy-jump="${todayCandy.type}">${cName}系 6 人队</button>
      `;
    } else {
      const prevHint =
        todayCandy.lastType && todayCandy.lastDay
          ? `<span class="broadcast-muted">上次(${todayCandy.lastDay.slice(5)}) ${typeNameMap[todayCandy.lastType] || todayCandy.lastType}系${todayCandy.best ? `·最高${todayCandy.best}层` : ""}</span>`
          : todayCandy.best
          ? `<span class="broadcast-muted">最高 ${todayCandy.best} 层</span>`
          : "";
      candyHtml = `
        <span class="broadcast-badge is-candy">糖果塔</span>
        <select class="broadcast-select is-prompt" data-today-candy-select="1" aria-label="选择今日糖果塔属性">
          <option value="">选择今日属性…</option>
          ${candyOptions}
        </select>
        ${prevHint}
        <button type="button" class="broadcast-link" data-candy-jump="${todayCandy.lastType || "electric"}">查 18 属性队</button>
      `;
    }

    // 3. 宝可方块首领实时播报（巴黎平日单味 / 周末彩虹）
    const b = importedSave?.blocInfo;
    const isBlocToday = Boolean(b && b.day === paris.date);
    const manualBlocTaste = getTodayDailyChoice(paris.date).blocTaste || "";
    let blocText = "";
    let blocJumpTarget = "universal";
    if (paris.isWeekend) {
      blocText = `<strong>周末彩虹方块</strong> <span class="broadcast-muted">最高 5 彩虹 / 17 阶</span>`;
      if (isBlocToday && b.boss) {
        blocText += ` · <strong>${esc(getMonName(b.boss))}</strong>`;
        blocJumpTarget = String(b.boss);
      }
    } else if (isBlocToday && (b.taste || b.boss)) {
      const tLbl = b.taste ? TASTE_SHORT[b.taste] || tasteCnMap[b.taste] || b.taste : "平日单味";
      const bossLbl = b.boss ? ` · ${esc(getMonName(b.boss))}` : "";
      blocText = `今日 <strong>${esc(tLbl)}${bossLbl}</strong> <span class="broadcast-muted">最高 3 彩虹</span>`;
      if (b.boss) blocJumpTarget = String(b.boss);
    } else {
      const tasteSel = `
        <select class="broadcast-select" data-today-bloc-taste="1" aria-label="选择今日方块口味">
          <option value="">平日单味…</option>
          ${["atk", "spa", "def", "spd", "spe"]
            .map((k) => `<option value="${k}" ${manualBlocTaste === k ? "selected" : ""}>${TASTE_SHORT[k]}</option>`)
            .join("")}
        </select>`;
      blocText = `${tasteSel} <span class="broadcast-muted">3 彩虹 / 13 阶</span>`;
    }
    const blocHtml = `
      <span class="broadcast-badge is-bloc">方块首领</span>
      <span>${blocText}</span>
      <button type="button" class="broadcast-link" data-bloc-jump="${blocJumpTarget}">方块 10 人队</button>
    `;

    dailyBroadcastEl.innerHTML = `
      <div class="container broadcast-inner">
        <div class="broadcast-group">
          <span class="broadcast-badge">异色团本</span>
          ${raidParts.join('<span class="broadcast-sep">·</span>')}
        </div>
        <div class="broadcast-group">${candyHtml}</div>
        <div class="broadcast-group">${blocHtml}</div>
      </div>
    `;
  }

  // 每秒刷新巴黎时钟与 00:00 刷新倒计时；跨巴黎午夜自动重渲染整条播报栏
  let _broadcastTickStarted = false;
  function startBroadcastTicker() {
    if (_broadcastTickStarted) return;
    _broadcastTickStarted = true;
    setInterval(() => {
      const p = getParisSchedule();
      if (_lastBroadcastParisDate && p.date !== _lastBroadcastParisDate) {
        renderDailyBroadcast();
        return;
      }
      const cdEl = document.getElementById("broadcast-countdown");
      if (cdEl) cdEl.textContent = p.resetText;
      const ckEl = document.getElementById("broadcast-clock");
      if (ckEl) ckEl.textContent = `巴黎 ${p.date.slice(5)} ${p.weekdayZh} ${p.timeHm}`;
    }, 1000);
  }

  function formatSyncSource(src) {
    if (src === "bookmarklet") return "一键书签同步";
    if (src === "userscript") return "油猴脚本自动同步";
    return "本地 JSON 导入";
  }

  function renderSaveSummary() {
    renderDailyBroadcast();
    if (!importedSave) {
      summaryEl.hidden = true;
      summaryEl.innerHTML = "";
      clearBtnEl.hidden = true;
      gemInventoryEl.hidden = true;
      gemInventoryEl.innerHTML = "";
      headerSavePillEl.classList.remove("is-synced");
      headerSaveTextEl.textContent = "未同步存档 · 点击同步";
      return;
    }

    headerSavePillEl.classList.add("is-synced");
    headerSaveTextEl.textContent = `${importedSave.trainerName} · ${importedSave.lv100Count}只满级`;
    clearBtnEl.hidden = false;
    summaryEl.hidden = false;

    const foeText = importedSave.currentFoeId ? `${getMonName(importedSave.currentFoeId)} (#${importedSave.currentFoeId})` : "主线推进中";
    const syncTime = importedSave.syncMeta?.at
      ? new Date(importedSave.syncMeta.at).toLocaleString("zh-CN", { hour12: false })
      : "刚刚";

    summaryEl.innerHTML = `
      <div class="sync-status-bar">
        <span><span class="tag tag-teal">${formatSyncSource(importedSave.syncMeta?.source)}</span> 全站 6 个模块已联动你的真实仓库</span>
        <span>更新时间：${syncTime}</span>
      </div>
      <div class="kpi-strip">
        <div class="kpi-box">
          <div class="kpi-label">训练师</div>
          <div class="kpi-val">${importedSave.trainerName}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">游玩时长 / 金币</div>
          <div class="kpi-val">${importedSave.playHours}h · ${importedSave.money} ₽</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">图鉴 / 仓库满级</div>
          <div class="kpi-val">${importedSave.dexCount} 种 · ${importedSave.lv100Count} 只 Lv.100</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">徽章 / 当前卡点</div>
          <div class="kpi-val">${importedSave.badgesCount} 枚 · ${foeText}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">战斗塔 / 地下洞窟</div>
          <div class="kpi-val">塔 ${importedSave.towerBest} 层 (${importedSave.towerBp} BP) · 洞窟 ${importedSave.underBest} 层</div>
        </div>
      </div>
      <div class="subhead">当前出战队伍</div>
      <div class="save-team-grid">
        ${importedSave.teamMons
          .map(
            (m) => `
          <div class="poke-chip">
            <span>${getMonName(m.id)}${m.shiny ? " ★闪" : ""}</span>
            <span class="tag tag-cobalt">Lv.${m.level}</span>
          </div>`
          )
          .join("")}
      </div>
      <div class="save-note">
        已自动将「公式配队」切换为你的仓库模式，并在「宝石升阶」和「神兽表」中标出已有等级。
        <button type="button" class="btn btn-primary" style="margin-left: 10px; min-height: 32px; padding: 4px 12px;" data-ws-jump="optimizer">立即查看我的最优配队</button>
      </div>
    `;

    const gemEntries = Object.entries(importedSave.underGems)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
    gemInventoryEl.hidden = false;
    gemInventoryEl.innerHTML = `
      <strong>你的存档宝石/石板库存：</strong>
      石板：${importedSave.underPlates.length ? importedSave.underPlates.join("、") : "暂无"} ｜
      宝石总计 ${gemEntries.reduce((acc, [, n]) => acc + n, 0)} 颗
      （${gemEntries.slice(0, 8).map(([k, n]) => `${k}×${n}`).join("，")}${gemEntries.length > 8 ? " 等" : ""}）
    `;
  }

  let lastAppliedSig = "";

  function applySaveText(text, meta, rerenderLists, notifyUser) {
    const saveObj = extractGameSave(text);
    const sanitizedJson = JSON.stringify(saveObj);
    const sig = `${sanitizedJson.length}:${sanitizedJson.slice(0, 64)}:${sanitizedJson.slice(-64)}`;
    if (sig === lastAppliedSig && importedSave) return;
    lastAppliedSig = sig;

    const finalMeta = { source: meta?.source || "file", at: meta?.at || new Date().toISOString() };
    importedSave = buildSaveState(saveObj, finalMeta);
    window._bossOptCache?.clear();
    window._leagueOptCache?.clear();

    try {
      localStorage.setItem(CACHE_SAVE_KEY, sanitizedJson);
      localStorage.setItem(CACHE_META_KEY, JSON.stringify(finalMeta));
    } catch (_) {}

    // Auto-select user's current boss & warehouse mode in optimizer
    if (optPoolEl) optPoolEl.value = "save";
    if (importedSave.currentFoeId && data.bossProfiles.some((b) => b.id === importedSave.currentFoeId)) {
      if (activeOptMode === "boss") optTargetEl.value = String(importedSave.currentFoeId);
    }

    renderSaveSummary();
    if (rerenderLists) {
      renderStatsTable();
      renderOptimizer();
      renderGemRankUp();
      if (typeof renderPriority2D === "function") renderPriority2D();
      renderDexPlanner();
      renderSecrets();
    }
    if (notifyUser) showToast(`已同步 ${importedSave.trainerName} 的最新存档`);
  }

  function handleSaveFile(file) {
    if (!file) return;
    errorEl.hidden = true;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        applySaveText(String(reader.result), { source: "file" }, true, true);
      } catch (err) {
        errorEl.hidden = false;
        errorEl.textContent = `导入失败：${err.message || "JSON 格式无效"}`;
      }
    };
    reader.readAsText(file, "utf-8");
  }

  pickBtnEl.addEventListener("click", () => fileInputEl.click());
  fileInputEl.addEventListener("change", (e) => {
    handleSaveFile(e.target.files?.[0]);
    e.target.value = "";
  });
  clearBtnEl.addEventListener("click", () => {
    importedSave = null;
    lastAppliedSig = "";
    window._bossOptCache?.clear();
    window._leagueOptCache?.clear();
    errorEl.hidden = true;
    optPoolEl.value = "all";
    try {
      localStorage.removeItem(CACHE_SAVE_KEY);
      localStorage.removeItem(CACHE_META_KEY);
    } catch (_) {}
    renderSaveSummary();
    renderStatsTable();
    renderOptimizer();
    renderGemRankUp();
    if (typeof renderPriority2D === "function") renderPriority2D();
    renderDexPlanner();
    renderSecrets();
    showToast("已清除本地缓存的存档数据");
  });
  dropzoneEl.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzoneEl.classList.add("is-dragover");
  });
  dropzoneEl.addEventListener("dragleave", () => dropzoneEl.classList.remove("is-dragover"));
  dropzoneEl.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzoneEl.classList.remove("is-dragover");
    handleSaveFile(e.dataTransfer?.files?.[0]);
  });

  window.addEventListener("message", (e) => {
    if (!e.data || e.data.type !== "pokecatch-save-sync" || typeof e.data.saveJson !== "string") return;
    try {
      errorEl.hidden = true;
      applySaveText(e.data.saveJson, { source: e.data.source || "bookmarklet", at: e.data.syncedAt }, true, true);
      if (e.source && typeof e.source.postMessage === "function") {
        e.source.postMessage({ type: "pokecatch-guide-ack" }, "*");
      }
    } catch (err) {
      errorEl.hidden = false;
      errorEl.textContent = `同步失败：${err.message || "数据格式无效"}`;
    }
  });

  // =========================================================
  // 3. Type Chart & Dual-Type Effectiveness Calculator
  // =========================================================
  const defType1El = document.getElementById("def-type-1");
  const defType2El = document.getElementById("def-type-2");
  const calcResultEl = document.getElementById("type-calc-result");
  const matrixWrapEl = document.getElementById("type-matrix-wrap");

  function getMult(atkId, defId) {
    const row = data.typeChart[atkId];
    if (!row || row[defId] === undefined) return 1;
    return row[defId];
  }

  function typeMultVs(atkType, defTypes) {
    return defTypes.reduce((acc, dt) => acc * getMult(atkType, dt), 1);
  }

  function populateTypeSelects() {
    const opts = data.types.map((t) => `<option value="${t.id}">${t.name}</option>`).join("");
    defType1El.innerHTML = opts;
    defType2El.innerHTML = `<option value="">（无副属性）</option>${opts}`;
    defType1El.value = "dragon";
    defType2El.value = "flying";
  }

  function renderTypeCalculator() {
    const d1 = defType1El.value;
    const d2 = defType2El.value;
    const groups = { 4: [], 2: [], 0.5: [], 0.25: [], 0: [] };

    for (const atk of data.types) {
      let mult = getMult(atk.id, d1);
      if (d2 && d2 !== d1) mult *= getMult(atk.id, d2);
      if (groups[mult]) groups[mult].push(atk.id);
    }

    const lines = [
      { key: 4, label: "×4 极度弱点", cls: "eff-mult-4" },
      { key: 2, label: "×2 克制弱点", cls: "eff-mult-2" },
      { key: 0.5, label: "×½ 抗性减半", cls: "eff-mult-half" },
      { key: 0.25, label: "×¼ 强力抗性", cls: "eff-mult-half" },
      { key: 0, label: "×0 完全免疫", cls: "eff-mult-0" }
    ];

    calcResultEl.innerHTML = lines
      .map((item) => {
        const list = groups[item.key];
        const badges = list.length
          ? list.map((tid) => typePillHtml(tid)).join(" ")
          : `<span class="tag tag-muted">无</span>`;
        return `
          <div class="eff-group">
            <span class="eff-mult ${item.cls}">${item.label}</span>
            <div class="lineup-cell">${badges}</div>
          </div>`;
      })
      .join("");
  }

  function renderTypeMatrix() {
    const headers = data.types.map((t) => `<th>${t.name}</th>`).join("");
    const rows = data.types
      .map((atk) => {
        const cells = data.types
          .map((def) => {
            const m = getMult(atk.id, def.id);
            if (m === 2) return `<td class="m-2">×2</td>`;
            if (m === 0.5) return `<td class="m-half">½</td>`;
            if (m === 0) return `<td class="m-0">0</td>`;
            return `<td class="m-1">·</td>`;
          })
          .join("");
        return `<tr><td class="atk-col">${atk.name}</td>${cells}</tr>`;
      })
      .join("");

    matrixWrapEl.innerHTML = `
      <table class="matrix-table">
        <thead>
          <tr><th>攻 \\ 防</th>${headers}</tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  populateTypeSelects();
  renderTypeCalculator();
  renderTypeMatrix();
  defType1El.addEventListener("change", renderTypeCalculator);
  defType2El.addEventListener("change", renderTypeCalculator);

  // =========================================================
  // 4. Preset-Powered Stat & Damage Calculator + Base Stats Table
  // =========================================================
  const dcPresetAtkEl = document.getElementById("dc-preset-atk");
  const dcPresetDefEl = document.getElementById("dc-preset-def");
  const dcIds = ["dc-atk-base", "dc-atk-lv", "dc-hp-base", "dc-power", "dc-def-base", "dc-def-lv", "dc-rank", "dc-taste", "dc-eff", "dc-shiny", "dc-stab", "dc-night", "dc-leg-zone"];
  const dcOutputEl = document.getElementById("dc-output");

  const BOSS_GEN_LABELS = {
    1: "第一世代 · 关都 (5)",
    2: "第二世代 · 城都 (6)",
    3: "第三世代 · 丰缘 (10)",
    4: "第四世代 · 神奥 (16)",
    5: "第五世代 · 合众 (15)",
    6: "第六世代 · 卡洛斯神兽 & 传说 Mega 团本 (15)"
  };

  function renderBossOptGroups(valueMode) {
    const groups = [1, 2, 3, 4, 5, 6];
    return groups
      .map((g) => {
        const opts = data.bossProfiles
          .map((b, i) => ({ b, i }))
          .filter(({ b }) => (b.gen || 1) === g)
          .map(({ b, i }) =>
            valueMode === "index"
              ? `<option value="${i}">守方：${b.name}</option>`
              : `<option value="${b.id}">${b.name}</option>`
          )
          .join("");
        return `<optgroup label="${BOSS_GEN_LABELS[g]}">${opts}</optgroup>`;
      })
      .join("");
  }

  dcPresetAtkEl.innerHTML =
    `<option value="">快速填充攻方宝可梦…</option>` +
    data.optimizerRoster.map((m, i) => `<option value="${i}">攻方：${m.name} (${m.tier})</option>`).join("");
  dcPresetDefEl.innerHTML = `<option value="">快速填充守方神兽…</option>` + renderBossOptGroups("index");

  function applyDamagePresets() {
    const atkIdx = dcPresetAtkEl.value;
    const defIdx = dcPresetDefEl.value;
    const atkMon = atkIdx !== "" ? data.optimizerRoster[Number(atkIdx)] : null;
    const defBoss = defIdx !== "" ? data.bossProfiles[Number(defIdx)] : null;

    if (atkMon) {
      const mainMove = atkMon.moves[0];
      const useAtk = mainMove[1] === "atk";
      document.getElementById("dc-atk-base").value = useAtk ? atkMon.base[1] : atkMon.base[3];
      document.getElementById("dc-hp-base").value = atkMon.base[0];
      document.getElementById("dc-power").value = mainMove[2];
      document.getElementById("dc-stab").checked = atkMon.types.includes(mainMove[0]);

      if (defBoss) {
        // Pick best move against selected boss
        let bestMove = mainMove;
        let bestScore = -1;
        for (const mv of atkMon.moves) {
          const eff = typeMultVs(mv[0], defBoss.types);
          const stab = atkMon.types.includes(mv[0]) ? 1.5 : 1;
          const sc = mv[2] * eff * stab;
          if (sc > bestScore) {
            bestScore = sc;
            bestMove = mv;
          }
        }
        const isPhys = bestMove[1] === "atk";
        document.getElementById("dc-atk-base").value = isPhys ? atkMon.base[1] : atkMon.base[3];
        document.getElementById("dc-def-base").value = isPhys ? defBoss.base[2] : defBoss.base[4];
        document.getElementById("dc-power").value = bestMove[2];
        document.getElementById("dc-stab").checked = atkMon.types.includes(bestMove[0]);
        const effVal = typeMultVs(bestMove[0], defBoss.types);
        document.getElementById("dc-eff").value = [0.25, 0.5, 1, 2, 4].includes(effVal) ? String(effVal) : "1";
      }
    } else if (defBoss) {
      document.getElementById("dc-def-base").value = defBoss.base[2];
    }
    renderDamageCalculator();
  }

  dcPresetAtkEl.addEventListener("change", applyDamagePresets);
  dcPresetDefEl.addEventListener("change", applyDamagePresets);

  function renderDamageCalculator() {
    const atkBase = Math.max(1, Number(document.getElementById("dc-atk-base").value) || 100);
    const atkLv = Math.min(100, Math.max(1, Number(document.getElementById("dc-atk-lv").value) || 100));
    const hpBase = Math.max(1, Number(document.getElementById("dc-hp-base").value) || 100);
    const power = Math.max(1, Number(document.getElementById("dc-power").value) || 80);
    const defBase = Math.max(1, Number(document.getElementById("dc-def-base").value) || 100);
    const defLv = Math.min(100, Math.max(1, Number(document.getElementById("dc-def-lv").value) || 100));
    const rank = Number(document.getElementById("dc-rank").value) || 0;
    const taste = Number(document.getElementById("dc-taste").value) || 1;
    const eff = Number(document.getElementById("dc-eff").value) || 1;
    const isShiny = document.getElementById("dc-shiny").checked;
    const isStab = document.getElementById("dc-stab").checked;
    const isNight = document.getElementById("dc-night").checked;
    const isLegZone = document.getElementById("dc-leg-zone").checked;

    const rankMult = Math.pow(1.15, rank);
    const shinyMult = isShiny ? 1.1 : 1.0;

    const hpStd = Math.floor((2 * hpBase * atkLv) / 100) + atkLv + 10;
    const calcHp = Math.floor(hpStd * (1 + (1.5 * atkLv) / 100) * (isLegZone ? 1.0 : 1.1) * shinyMult * rankMult);
    const effAtkStat = Math.round((Math.floor((2 * atkBase * atkLv) / 100) + 5) * shinyMult * rankMult * taste);
    const defStat = Math.floor((2 * defBase * defLv) / 100) + 5;

    const lvFactor = Math.floor((2 * atkLv) / 5 + 2);
    const baseDmg = (lvFactor * power * (effAtkStat / defStat)) / 50 + 2;
    const stabMult = isStab ? 1.5 : 1.0;
    const lvDiffMult = Math.max(0.2, 1 + 0.1 * (atkLv - defLv));
    const nightMult = isNight ? 1.1 : 1.0;
    const maxDmg = Math.round(baseDmg * stabMult * eff * lvDiffMult * nightMult);
    const minDmg = Math.round(maxDmg * 0.82);

    dcOutputEl.innerHTML = `
      <div>
        <div class="kpi-label">预估单发伤害（随机浮动 0.82–1.00）</div>
        <div class="dmg-big">${minDmg} ～ ${maxDmg}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">攻方实机面板</div>
        <div class="kpi-val">HP ${calcHp} ｜ 攻端 ${effAtkStat}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">守方防御 / 等级压制</div>
        <div class="kpi-val">防端 ${defStat} ｜ ×${lvDiffMult.toFixed(2)}</div>
      </div>
    `;
  }

  for (const id of dcIds) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", renderDamageCalculator);
    if (el) el.addEventListener("change", renderDamageCalculator);
  }
  renderDamageCalculator();

  const statsTierEl = document.getElementById("stats-tier-filter");
  const statsSortEl = document.getElementById("stats-sort");
  const statsSearchEl = document.getElementById("stats-search");
  const statsBodyEl = document.getElementById("stats-table-body");

  function renderStatsTable() {
    const tier = statsTierEl.value;
    const sortBy = statsSortEl.value;
    const q = statsSearchEl.value.trim().toLowerCase();

    const rows = data.baseStatsList
      .filter((p) => {
        if (tier !== "all" && p.tier !== tier) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.types.join("/").toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => (b[sortBy] || 0) - (a[sortBy] || 0));

    if (!rows.length) {
      statsBodyEl.innerHTML = `<tr><td colspan="7" class="empty-state">未匹配到宝可梦</td></tr>`;
      return;
    }

    statsBodyEl.innerHTML = rows
      .map((p) => {
        let ownBadge = "";
        if (importedSave) {
          const info = importedSave.ownedById.get(p.id);
          ownBadge = info
            ? `<span class="tag tag-teal">已有 Lv.${info.maxLevel}${info.hasShiny ? " ★" : ""}</span>`
            : `<span class="tag tag-muted">未拥有</span>`;
        }
        const tierCls = p.tier === "传说" ? "tag-red" : p.tier === "准神" ? "tag-gold" : "tag-cobalt";
        return `
          <tr>
            <td class="boss-name">${p.name} ${ownBadge}</td>
            <td><span class="tag ${tierCls}">${p.tier}</span></td>
            <td>${p.types.join(" / ")}</td>
            <td><strong>${p.bst}</strong></td>
            <td class="stat-bar-inline">${p.hp}/${p.atk}/${p.def}/${p.spa}/${p.spd}/${p.spe}</td>
            <td><span class="tag tag-muted">${p.taste}</span></td>
            <td>${p.role}</td>
          </tr>`;
      })
      .join("");
  }

  statsTierEl.addEventListener("change", renderStatsTable);
  statsSortEl.addEventListener("change", renderStatsTable);
  statsSearchEl.addEventListener("input", renderStatsTable);
  renderStatsTable();

  // =========================================================
  // 5. Formula-Driven Optimal Team Solver
  // =========================================================
  const optModeTabsEl = document.getElementById("opt-mode-tabs");
  const optTargetEl = document.getElementById("opt-target");
  const optBossTierEl = document.getElementById("opt-boss-tier");
  const optPoolEl = document.getElementById("opt-pool");
  const optTasteEl = document.getElementById("opt-taste");
  const optNightEl = document.getElementById("opt-night");
  const optStatusEl = document.getElementById("opt-status");
  const optSummaryEl = document.getElementById("opt-summary");
  const optTestedTiersEl = document.getElementById("opt-tested-tiers");
  const optBestTeamEl = document.getElementById("opt-best-team");
  const optTableHeadEl = document.getElementById("opt-table-head");
  const optTableBodyEl = document.getElementById("opt-table-body");
  const optEliteRefEl = document.getElementById("opt-elite-ref");

  const FORM_SPRITE_ID = {
    38601: 10001, 38602: 10002, 38603: 10003, 41301: 10004, 41302: 10005,
    47901: 10008, 47902: 10009, 47903: 10010, 47904: 10011, 47905: 10012,
    48701: 10007, 49201: 10006, 55001: 10016, 55501: 10017, 64101: 10019,
    64201: 10020, 64501: 10021, 64601: 10022, 64602: 10023, 64801: 10018,
    67801: 10025, 68101: 10026, 71001: 10027, 71002: 10028, 71003: 10029,
    71101: 10030, 71102: 10031, 71103: 10032, 72001: 10086,
    70031: 10033, 70061: 10034, 70062: 10035, 70091: 10036, 70151: 10090,
    70181: 10073, 70651: 10037, 70801: 10071, 70941: 10038, 71151: 10039,
    71271: 10040, 71301: 10041, 71421: 10042, 71501: 10043, 71502: 10044,
    71811: 10045, 72081: 10072, 72121: 10046, 72141: 10047, 72291: 10048,
    72481: 10049, 72541: 10065, 72571: 10050, 72601: 10064, 72821: 10051,
    73021: 10066, 73031: 10052, 73061: 10053, 73081: 10054, 73101: 10055,
    73191: 10070, 73231: 10087, 73341: 10067, 73541: 10056, 73591: 10057,
    73621: 10074, 73731: 10089, 73761: 10076, 73801: 10062, 73811: 10063,
    73821: 10077, 73831: 10078, 73841: 10079, 74281: 10088, 74451: 10058,
    74481: 10059, 74601: 10060, 74751: 10068, 75311: 10069, 77191: 10075
  };
  const RARITY_ZH = { legendary: "传说", mega: "Mega", unique: "唯一", rare: "稀有", uncommon: "罕见", regular: "普通" };

  function getPokeSpriteUrl(id) {
    const numId = Number(id) || 0;
    const sid = FORM_SPRITE_ID[numId] || baseSpeciesId(numId);
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${sid}.png`;
  }

  function getPokeRichMeta(id, fallbackName) {
    const pm = window.POKECATCH_EDISON_EXTRA?.pokeMeta?.[id];
    if (pm) return pm;
    const md = window.POKECATCH_EDISON_DATA?.monDex?.[id];
    const poolM = data.bossOptimizerPool?.find((m) => m.id === id);
    const stats = md?.b || poolM?.base || null;
    const types = md?.t || poolM?.types || [];
    const tr = stats ? getTasteRec(stats) : null;
    return {
      n: md?.n || poolM?.name || fallbackName || `#${id}`,
      g: "",
      t: types,
      s: stats,
      b: stats ? stats.reduce((a, c) => a + c, 0) : 0,
      c: md?.r || (poolM?.tier === "传说" ? "legendary" : "regular"),
      m: poolM?.moves ? poolM.moves.slice(0, 2).map((mv) => [mv[3], mv[0], mv[2], 0]) : [],
      tr: tr ? ["主力", tr.primary, tr.secondary, tr.shortPrimary === "辣" ? "涩（特攻 -20%）" : "辣（物攻 -20%）"] : null
    };
  }

  const _pokeJobCache = new Map();

  function analyzePokeMatchups(types) {
    const defTypes = types && types.length ? types : ["normal"];
    const x4 = [], x2 = [], x05 = [], x025 = [], x0 = [];
    for (const t of data.types) {
      const m = typeMultVs(t.id, defTypes);
      if (m === 0) x0.push(t.id);
      else if (m >= 3.9) x4.push(t.id);
      else if (m >= 1.9) x2.push(t.id);
      else if (m <= 0.26) x025.push(t.id);
      else if (m <= 0.51) x05.push(t.id);
    }
    const offenseSet = new Set();
    for (const st of defTypes) {
      for (const dt of data.types) {
        if (typeMultVs(st, [dt.id]) >= 1.9) offenseSet.add(dt.id);
      }
    }
    return { x4, x2, x05, x025, x0, offense: [...offenseSet] };
  }

  function analyzePokeStatsProfile(stats) {
    if (!stats || stats.length < 6) return [];
    const [hp, atk, def, spa, spd, spe] = stats;
    const tags = [];
    if (atk >= 115 && spa >= 115) tags.push({ txt: "物特双刀", cls: "tag-gold" });
    else if (atk >= 115 || atk - spa >= 25) tags.push({ txt: atk >= 130 ? "顶级物攻手" : "物理输出", cls: "tag-red" });
    else if (spa >= 115 || spa - atk >= 25) tags.push({ txt: spa >= 130 ? "顶级特攻炮台" : "特殊输出", cls: "tag-cobalt" });
    if (hp >= 110) tags.push({ txt: "超高血量", cls: "tag-teal" });
    if (def >= 110 && spd >= 110) tags.push({ txt: "双防铁壁", cls: "tag-teal" });
    else if (def >= 110) tags.push({ txt: "物耐重坦", cls: "tag-teal" });
    else if (spd >= 110) tags.push({ txt: "特耐高墙", cls: "tag-teal" });
    if (spe >= 110) tags.push({ txt: "高速先手", cls: "tag-gold" });
    else if (spe <= 60) tags.push({ txt: "低速重炮（适合方块首领）", cls: "tag-muted" });
    return tags;
  }

  function analyzePokeJobs(id) {
    if (_pokeJobCache.has(id)) return _pokeJobCache.get(id);
    const numId = Number(id);
    const ED = window.POKECATCH_EDISON_DATA || {};
    const EX = window.POKECATCH_EDISON_EXTRA || {};
    const bosses = [];
    const bossMap = new Map();
    const diffNames = ["普通", "精英I", "精英II", "精英III", "精英IV", "精英V"];

    // 1. 神兽与精英挑战
    for (const [bKey, bObj] of Object.entries(ED.bosses || {})) {
      const bId = Number(bKey);
      const bProfile = data.bossProfiles.find((bp) => bp.id === bId);
      const bName = bProfile ? bProfile.name.split(" (")[0] : (bObj.name || `#${bId}`);
      let maxTier = -1;
      let tiersHit = 0;
      for (let t = 0; t <= 5; t++) {
        const hit =
          bObj.steady?.[t]?.ids?.includes(numId) ||
          bObj.min?.[t]?.ids?.includes(numId) ||
          bObj.nonLeg?.[t]?.ids?.includes(numId);
        if (hit) {
          tiersHit++;
          if (t > maxTier) maxTier = t;
        }
      }
      if (maxTier >= 0) {
        bossMap.set(bId, { id: bId, name: bName, maxTier, maxTierLabel: diffNames[maxTier], tiersHit });
      }
    }
    bosses.push(...[...bossMap.values()].sort((a, b) => b.maxTier - a.maxTier || b.tiersHit - a.tiersHit));

    // 2. 地下洞窟
    const caves = [];
    for (const [ck, cv] of Object.entries(ED.underground || {})) {
      const legList = Array.isArray(cv.withLegend) ? cv.withLegend : [];
      const nonList = Array.isArray(cv.nonLegend) ? cv.nonLegend : [];
      const hitLeg = legList.findIndex((sq) => sq.ids?.includes(numId));
      const hitNon = nonList.findIndex((sq) => sq.ids?.includes(numId));
      if (hitLeg >= 0 || hitNon >= 0) {
        const sq = hitLeg >= 0 ? legList[hitLeg] : nonList[hitNon];
        const sqLabel = (hitLeg >= 0 ? hitLeg : hitNon) === 0 ? "一队" : "二队";
        caves.push({ key: ck, name: cv.zh || ck, sqLabel, floor: sq.floor });
      }
    }

    // 3. 糖果工厂
    const candies = [];
    for (const [ft, cf] of Object.entries(ED.candy || {})) {
      const inLeg = cf.legend?.ids?.includes(numId);
      const inNon = cf.nonLegend?.ids?.includes(numId);
      if (inLeg || inNon) {
        const entry = inLeg ? cf.legend : cf.nonLegend;
        candies.push({ type: ft, name: `${typeNameMap[ft] || ft}系`, r5: entry.r5 });
      }
    }

    // 4. 宝可方块首领
    const blocs = [];
    if (EX.blocBoss) {
      if (EX.blocBoss.universal?.legend?.ids?.includes(numId) || EX.blocBoss.universal?.nonLegend?.ids?.includes(numId)) {
        blocs.push({ id: "universal", name: "全16首领通用队" });
      }
      for (const bb of EX.blocBoss.bosses || []) {
        if (bb.legend?.ids?.includes(numId) || bb.nonLegend?.ids?.includes(numId)) {
          blocs.push({ id: String(bb.id), name: bb.name });
        }
      }
    }

    // 5. 世界首领阿尔宙斯
    const worldBoss = [];
    if (EX.worldBoss) {
      const shTeams = EX.worldBoss.shield?.legend?.r2?.teams || EX.worldBoss.shield?.legend?.r0?.teams || [];
      const shTeam = shTeams.find((tm) => tm.ids?.includes(numId));
      if (shTeam) worldBoss.push(`护盾破盾 第${shTeam.no}队`);
      if (EX.worldBoss.speed?.legend?.ids?.includes(numId) || EX.worldBoss.speed?.nonLegend?.ids?.includes(numId)) worldBoss.push("捕获速刷主力");
      if ((EX.worldBoss.frontier?.legend || []).some((f) => f.ids?.includes(numId))) worldBoss.push("0宝石捕获低保队");
    }

    // 6. 五地区联盟压级
    const leagues = [];
    const regionNameMap = Object.fromEntries((data.regions || []).map((r) => [r.id, r.name]));
    for (const [rk, lg] of Object.entries(EX.leagues || {})) {
      if (lg.ids?.includes(numId)) {
        leagues.push(`${regionNameMap[rk] || rk} (Lv.${lg.stressLv})`);
      }
    }

    // 7. 18属性梯队 & 口味优先榜
    const typeRanks = [];
    for (const [tk, list] of Object.entries(EX.typeTiers || {})) {
      const idx = (list || []).findIndex((m) => m.id === numId);
      if (idx >= 0) typeRanks.push(`${typeNameMap[tk] || tk}系 #${idx + 1}`);
    }
    let tasteRank = null;
    const tpL = (EX.tastePriority?.legendTop || []).find((x) => x.id === numId);
    const tpN = (EX.tastePriority?.nonLegendTop || []).find((x) => x.id === numId);
    if (tpL) tasteRank = `传说口味 #${tpL.rank} (${tpL.tier}级)`;
    else if (tpN) tasteRank = `非传说口味 #${tpN.rank} (${tpN.tier}级)`;

    const res = { bosses, caves, candies, blocs, worldBoss, leagues, typeRanks, tasteRank };
    _pokeJobCache.set(id, res);
    return res;
  }

  function renderRichPokeCard({ id, name, slotLabel, slotTone = "", badgeHtml = "", shiny = false, flavorOverride = "", reason = "", metaLeft = "", metaRight = "" }) {
    const pm = getPokeRichMeta(id, name);
    const dispName = name || pm.n;
    const dexNum = baseSpeciesId(id);
    const rarityLbl = RARITY_ZH[pm.c] || "";
    const typesHtml = (pm.t || []).map((t) => typePillHtml(t)).join(" ");
    const spriteUrl = getPokeSpriteUrl(id);
    const tr = pm.tr;
    const mainFlavor = flavorOverride || tr?.[1] || "";
    const subFlavor = tr?.[2] || "";
    const hateFlavor = tr?.[3] || "";
    const tasteHtml = mainFlavor
      ? `<div class="pk-taste-strip">
          <span class="pk-taste-main">主味：${esc(mainFlavor)}</span>
          ${subFlavor ? `<span class="pk-taste-sub">· 备选：${esc(subFlavor)}</span>` : ""}
          ${hateFlavor ? `<span class="pk-taste-hate">· 避开：${esc(hateFlavor)}</span>` : ""}
        </div>`
      : "";
    const movesHtml = pm.m && pm.m.length
      ? `<div class="pk-moves-row">${pm.m.slice(0, 2).map((mv) => `<span class="pk-move-chip">${esc(mv[0])} <strong>${mv[2]}</strong></span>`).join("")}${pm.b ? `<span class="pk-move-chip">种族 <strong>${pm.b}</strong></span>` : ""}</div>`
      : "";
    const statLabels = ["HP", "攻", "防", "特攻", "特防", "速"];
    const statsHtml = pm.s
      ? `<div class="pk-stat-mini">${pm.s.map((v, idx) => `<div class="pk-stat-cell ${v >= 115 ? "is-hi" : ""}"><span>${statLabels[idx]}</span><strong>${v}</strong></div>`).join("")}</div>`
      : "";

    const mu = analyzePokeMatchups(pm.t);
    const jobs = analyzePokeJobs(id);
    const weakParts = [];
    if (mu.x4.length) weakParts.push(`<span style="color:var(--accent-ink);font-weight:700;">4×弱 ${mu.x4.map((t) => typeNameMap[t] || t).join("/")}</span>`);
    if (mu.x2.length) weakParts.push(`2×弱 ${mu.x2.slice(0, 3).map((t) => typeNameMap[t] || t).join("/")}${mu.x2.length > 3 ? "…" : ""}`);
    if (mu.x0.length) weakParts.push(`<span style="color:var(--purple);font-weight:700;">免疫 ${mu.x0.map((t) => typeNameMap[t] || t).join("/")}</span>`);
    const jobCounts = [];
    if (jobs.bosses.length) jobCounts.push(`神兽${jobs.bosses.length}`);
    if (jobs.caves.length) jobCounts.push(`洞窟${jobs.caves.length}`);
    if (jobs.candies.length) jobCounts.push(`糖果${jobs.candies.length}`);
    if (jobs.blocs.length) jobCounts.push(`方块${jobs.blocs.length}`);
    const weakJobLine = `<div class="pk-weak-line">
      <span>${weakParts.join(" · ") || "无明显弱点"}</span>
      ${jobCounts.length ? `<button type="button" class="pk-name-link" style="font-size:0.71rem;color:var(--cobalt);margin-left:auto;" data-qdex-id="${id}">排班：${jobCounts.join("/")} ↗</button>` : `<button type="button" class="pk-name-link" style="font-size:0.71rem;color:var(--cobalt);margin-left:auto;" data-qdex-id="${id}">深度解析 ↗</button>`}
    </div>`;

    return `
      <div class="opt-squad-card">
        <div class="pk-card-top">
          <button type="button" class="pk-sprite-btn" data-qdex-id="${id}" title="点击查看 ${esc(dispName)} 种族值 / 技能 / 克制 / 就业深度解析">
            <span class="pk-slot-num ${slotTone}">${esc(slotLabel)}</span>
            <img class="pk-sprite-img" src="${spriteUrl}" alt="${esc(dispName)}" loading="lazy" onerror="this.style.opacity='0.2'" />
            ${shiny ? `<span class="pk-shiny-dot" title="异色 +10%">★</span>` : ""}
          </button>
          <div class="pk-title-col">
            <div class="pk-name-row">
              <button type="button" class="pk-name-link" data-qdex-id="${id}">${esc(dispName)}</button>
              <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">${badgeHtml}</div>
            </div>
            <div class="pk-id-genus">#${String(dexNum).padStart(3, "0")}${pm.g ? ` · ${esc(pm.g)}` : ""}${rarityLbl ? ` · ${rarityLbl}` : ""}</div>
            <div class="pk-badges-row">${typesHtml}</div>
          </div>
        </div>
        ${tasteHtml}
        ${movesHtml}
        ${statsHtml}
        ${weakJobLine}
        ${reason ? `<div class="opt-squad-reason">${esc(reason)}</div>` : ""}
        ${(metaLeft || metaRight) ? `<div class="opt-squad-meta"><span>${metaLeft}</span><span>${metaRight}</span></div>` : ""}
      </div>`;
  }

  function openQuickDex(id) {
    const modal = document.getElementById("quickdex-modal");
    const dlg = document.getElementById("quickdex-dialog");
    if (!modal || !dlg) return;
    const pm = getPokeRichMeta(id);
    const dexNum = baseSpeciesId(id);
    const own = importedSave?.ownedById?.get(id);
    const statLabels = ["HP", "物攻", "物防", "特攻", "特防", "速度"];
    const statBars = pm.s
      ? pm.s.map((v, idx) => {
          const pct = Math.min(100, Math.round((v / 180) * 100));
          const cls = v >= 130 ? "is-top" : v >= 100 ? "is-high" : "";
          return `<div class="qdex-stat-line"><span>${statLabels[idx]}</span><strong>${v}</strong><div class="qdex-bar-track"><div class="qdex-bar-fill ${cls}" style="width:${pct}%"></div></div></div>`;
        }).join("")
      : "";
    const roleTags = analyzePokeStatsProfile(pm.s);
    const mu = analyzePokeMatchups(pm.t);
    const jobs = analyzePokeJobs(id);

    const pills = (arr) => arr.map((t) => typePillHtml(t)).join(" ");
    const matchupRows = [
      mu.x4.length ? `<div class="qdex-matchup-row"><span class="qdex-matchup-lbl" style="color:var(--accent-ink);">4× 极弱</span><div class="qdex-matchup-pills">${pills(mu.x4)}</div></div>` : "",
      mu.x2.length ? `<div class="qdex-matchup-row"><span class="qdex-matchup-lbl" style="color:var(--gold);">2× 弱点</span><div class="qdex-matchup-pills">${pills(mu.x2)}</div></div>` : "",
      mu.x0.length ? `<div class="qdex-matchup-row"><span class="qdex-matchup-lbl" style="color:var(--purple);">0× 免疫</span><div class="qdex-matchup-pills">${pills(mu.x0)}</div></div>` : "",
      mu.x025.length ? `<div class="qdex-matchup-row"><span class="qdex-matchup-lbl" style="color:var(--teal);">0.25× 极抗</span><div class="qdex-matchup-pills">${pills(mu.x025)}</div></div>` : "",
      mu.x05.length ? `<div class="qdex-matchup-row"><span class="qdex-matchup-lbl" style="color:var(--teal);">0.5× 抵抗</span><div class="qdex-matchup-pills">${pills(mu.x05)}</div></div>` : "",
      mu.offense.length ? `<div class="qdex-matchup-row"><span class="qdex-matchup-lbl" style="color:var(--cobalt);">本系×2打击</span><div class="qdex-matchup-pills">${pills(mu.offense)}</div></div>` : ""
    ].filter(Boolean).join("");

    const movesDetailHtml = pm.m && pm.m.length
      ? pm.m.map((mv) => {
          const isStab = (pm.t || []).includes(mv[1]);
          return `<span class="pk-move-chip" style="padding:4px 8px;">${typePillHtml(mv[1])} <strong>${esc(mv[0])}</strong> 威力 ${mv[2]}${mv[3] ? ` (Lv.${mv[3]})` : ""} ${isStab ? `<span class="tag tag-teal" style="font-size:0.65rem;padding:1px 4px;">本系×1.5</span>` : `<span class="tag tag-muted" style="font-size:0.65rem;padding:1px 4px;">补盲</span>`}</span>`;
        }).join("")
      : `<span style="font-size:0.78rem;color:var(--ink-soft);">暂无代表招式记录</span>`;

    const jobBlocks = [];
    if (jobs.bosses.length) {
      jobBlocks.push(`<div class="qdex-job-group"><div class="qdex-job-label">神兽 / 精英挑战（共 ${jobs.bosses.length} 只 · 点击直达配队）</div><div class="qdex-job-chips">${jobs.bosses.slice(0, 12).map((b) => `<button type="button" class="qdex-job-btn" data-job-jump="boss" data-job-target="${b.id}" data-job-tier="${b.maxTier}">${esc(b.name)} <span class="tag tag-red" style="font-size:0.65rem;padding:1px 4px;">${b.maxTierLabel}</span></button>`).join("")}${jobs.bosses.length > 12 ? `<span class="tag tag-muted">+${jobs.bosses.length - 12} 只</span>` : ""}</div></div>`);
    }
    if (jobs.caves.length) {
      jobBlocks.push(`<div class="qdex-job-group"><div class="qdex-job-label">地下洞窟排班（${jobs.caves.length} 主题 · 点击直达）</div><div class="qdex-job-chips">${jobs.caves.map((c) => `<button type="button" class="qdex-job-btn" data-job-jump="cave" data-job-target="${esc(c.key)}">${esc(c.name)} <span class="tag tag-teal" style="font-size:0.65rem;padding:1px 4px;">${c.sqLabel} ${c.floor}F</span></button>`).join("")}</div></div>`);
    }
    if (jobs.candies.length) {
      jobBlocks.push(`<div class="qdex-job-group"><div class="qdex-job-label">糖果工厂冲层（${jobs.candies.length} 系 · 点击直达）</div><div class="qdex-job-chips">${jobs.candies.map((c) => `<button type="button" class="qdex-job-btn" data-job-jump="candy" data-job-target="${esc(c.type)}">${esc(c.name)} <span class="tag tag-gold" style="font-size:0.65rem;padding:1px 4px;">R5 ${c.r5}F</span></button>`).join("")}</div></div>`);
    }
    if (jobs.blocs.length) {
      jobBlocks.push(`<div class="qdex-job-group"><div class="qdex-job-label">宝可方块首领（${jobs.blocs.length} 项）</div><div class="qdex-job-chips">${jobs.blocs.slice(0, 8).map((b) => `<button type="button" class="qdex-job-btn" data-job-jump="bloc" data-job-target="${esc(b.id)}">${esc(b.name)}</button>`).join("")}</div></div>`);
    }
    if (jobs.worldBoss.length || jobs.leagues.length || jobs.typeRanks.length || jobs.tasteRank) {
      const misc = [
        ...jobs.worldBoss.map((x) => `<span class="tag tag-red">阿尔宙斯：${esc(x)}</span>`),
        ...jobs.leagues.map((x) => `<span class="tag tag-gold">联盟压级：${esc(x)}</span>`),
        ...jobs.typeRanks.map((x) => `<span class="tag tag-cobalt">强度梯队：${esc(x)}</span>`),
        jobs.tasteRank ? `<span class="tag tag-teal">${esc(jobs.tasteRank)}</span>` : ""
      ].filter(Boolean).join(" ");
      jobBlocks.push(`<div class="qdex-job-group"><div class="qdex-job-label">其他高光就业与榜单</div><div class="qdex-job-chips">${misc}</div></div>`);
    }

    dlg.innerHTML = `
      <div class="qdex-head">
        <div class="qdex-sprite-lg"><img src="${getPokeSpriteUrl(id)}" alt="${esc(pm.n)}" onerror="this.style.opacity='0.2'" /></div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <strong style="font-size:1.15rem;">${esc(pm.n)} <span style="font-size:0.84rem;color:var(--ink-soft);font-weight:600;">#${String(dexNum).padStart(3, "0")}</span></strong>
            <button type="button" class="btn btn-secondary" id="qdex-close-btn" style="padding:4px 12px;font-size:0.78rem;">关闭</button>
          </div>
          <div style="font-size:0.8rem;color:var(--ink-soft);margin:3px 0 6px;">${pm.g ? `${esc(pm.g)} · ` : ""}${RARITY_ZH[pm.c] || "宝可梦"}${pm.b ? ` · 总种族值 <strong>${pm.b}</strong>` : ""}${own ? ` · <span style="color:var(--teal);font-weight:700;">存档已有 Lv.${own.maxLevel}</span>` : ""}</div>
          <div class="pk-badges-row">${(pm.t || []).map((t) => typePillHtml(t)).join(" ")}</div>
        </div>
      </div>

      <div class="qdex-section">
        <div class="qdex-section-title"><span>1. 种族值与定位解析</span><span class="tag tag-muted">总和 ${pm.b || "-"}</span></div>
        ${roleTags.length ? `<div class="qdex-role-tags">${roleTags.map((rt) => `<span class="tag ${rt.cls}">${rt.txt}</span>`).join("")}</div>` : ""}
        ${statBars ? `<div class="qdex-stat-bars">${statBars}</div>` : ""}
      </div>

      <div class="qdex-section">
        <div class="qdex-section-title"><span>2. 代表技能与口味培养</span><span class="tag tag-muted">${pm.tr ? esc(pm.tr[0] || "培养建议") : "培养建议"}</span></div>
        <div class="pk-moves-row">${movesDetailHtml}</div>
        ${pm.tr ? `<div style="font-size:0.79rem;line-height:1.5;padding-top:4px;border-top:1px dashed var(--border);"><span class="pk-taste-main">主味：${esc(pm.tr[1])}</span>${pm.tr[2] ? ` ｜ <span class="pk-taste-sub">备选：${esc(pm.tr[2])}</span>` : ""}${pm.tr[3] ? ` ｜ <span class="pk-taste-hate">避开：${esc(pm.tr[3])}</span>` : ""}</div>` : ""}
      </div>

      <div class="qdex-section">
        <div class="qdex-section-title"><span>3. 属性克制关系（防御抗性 + 本系打击面）</span></div>
        <div class="qdex-matchup-grid">${matchupRows}</div>
      </div>

      <div class="qdex-section">
        <div class="qdex-section-title"><span>4. 全场景就业方向</span><span class="tag tag-cobalt">${jobs.bosses.length + jobs.caves.length + jobs.candies.length + jobs.blocs.length} 项主力出场</span></div>
        ${jobBlocks.length ? jobBlocks.join("") : `<div style="font-size:0.79rem;color:var(--ink-soft);">偏过渡或图鉴收集向，暂未进入终局主力固定排班。</div>`}
      </div>
    `;
    modal.hidden = false;
    const closeBtn = document.getElementById("qdex-close-btn");
    if (closeBtn) closeBtn.onclick = () => { modal.hidden = true; };
  }

  document.addEventListener("click", (e) => {
    const jobBtn = e.target.closest("[data-job-jump]");
    if (jobBtn) {
      const mode = jobBtn.dataset.jobJump;
      const target = jobBtn.dataset.jobTarget;
      const tier = jobBtn.dataset.jobTier;
      const modal = document.getElementById("quickdex-modal");
      if (modal) modal.hidden = true;
      activeOptMode = mode;
      syncOptModeButtons();
      populateOptTargets();
      if (target && optTargetEl) {
        if (mode === "cave") {
          const caveKeyToId = { molten: "molten", flooded: "flooded", stormy: "stormy", frozen: "frozen", shadowed: "shadowed", ancient: "ancient" };
          optTargetEl.value = caveKeyToId[target] || target;
        } else {
          optTargetEl.value = target;
        }
      }
      if (mode === "boss" && tier !== undefined && optBossTierEl) {
        optBossTierEl.value = tier;
      }
      renderOptimizer();
      switchWorkspace("optimizer");
      return;
    }
    const qBtn = e.target.closest("[data-qdex-id]");
    if (qBtn) {
      openQuickDex(Number(qBtn.dataset.qdexId));
      return;
    }
    const modal = document.getElementById("quickdex-modal");
    if (modal && !modal.hidden && e.target === modal) {
      modal.hidden = true;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const modal = document.getElementById("quickdex-modal");
      if (modal && !modal.hidden) modal.hidden = true;
    }
  });

  function getTasteRec(base, bestCat) {
    const useAtk = bestCat ? bestCat === "atk" : base[1] >= base[3];
    const primary = useAtk ? "辣(物攻)" : "涩(特攻)";
    const shortPrimary = useAtk ? "辣" : "涩";
    const def = base[2], spd = base[4], spe = base[5];
    let secondary = "甜(速)";
    if (spe >= 100 && spe >= def && spe >= spd) {
      secondary = "甜(速)";
    } else if (def >= spd) {
      secondary = "酸(物防)";
    } else {
      secondary = "苦(特防)";
    }
    return { primary, secondary, shortPrimary, full: `${primary} / ${secondary}` };
  }

  function getTasteById(monId) {
    const rosterMon = (data.optimizerRoster || []).find((m) => m.id === monId);
    if (rosterMon) return getTasteRec(rosterMon.base, rosterMon.moves?.[0]?.[1]);
    const stMon = (data.baseStatsList || []).find((m) => m.id === monId);
    if (stMon) return getTasteRec([stMon.hp, stMon.atk, stMon.def, stMon.spa, stMon.spd, stMon.spe]);
    const bossMon = (data.bossProfiles || []).find((m) => m.id === monId);
    if (bossMon) return getTasteRec(bossMon.base, bossMon.moves?.[0]?.[1]);
    return null;
  }

  const caveThemeTargets = [
    { id: "flooded", name: "水淹 Flooded (敌方: 水/草/电)", enemyTypes: ["water", "grass", "electric"] },
    { id: "volcanic", name: "火山 Volcanic (敌方: 火/岩/地)", enemyTypes: ["fire", "rock", "ground"] },
    { id: "crystal", name: "水晶 Crystal (敌方: 冰/超/钢)", enemyTypes: ["ice", "psychic", "steel"] },
    { id: "shadowy", name: "幽暗 Shadowy (敌方: 幽/恶/毒)", enemyTypes: ["ghost", "dark", "poison"] },
    { id: "ancient", name: "古迹 Ancient (敌方: 龙/格斗)", enemyTypes: ["dragon", "fighting"] },
    { id: "tunnels", name: "隧道 Tunnels (敌方: 一般/虫/飞)", enemyTypes: ["normal", "bug", "flying"] }
  ];

  let activeOptMode = "boss";

  function syncOptModeButtons() {
    for (const b of optModeTabsEl.querySelectorAll("[data-opt-mode]")) {
      b.classList.toggle("is-active", b.dataset.optMode === activeOptMode);
    }
  }

  function calcFullStats(base, level, shiny, rank, legZone) {
    const s = shiny ? 1.1 : 1.0;
    const r = Math.pow(1.15, rank || 0);
    const hpStd = Math.floor((2 * base[0] * level) / 100) + level + 10;
    const hp = Math.floor(hpStd * (1 + (1.5 * level) / 100) * (legZone ? 1.0 : 1.1) * s * r);
    const rest = base.slice(1).map((b) => Math.round((Math.floor((2 * b * level) / 100) + 5) * s * r));
    return [hp, ...rest];
  }

  function calcExpectedHit(La, atkStat, power, atkTypes, moveType, Ld, defStat, defTypes, night) {
    const base = (Math.floor((2 * La) / 5 + 2) * power * (atkStat / Math.max(1, defStat))) / 50 + 2;
    const stab = atkTypes.includes(moveType) ? 1.5 : 1.0;
    const eff = typeMultVs(moveType, defTypes);
    const lvMult = Math.max(0.2, 1 + 0.1 * (La - Ld));
    const nightMult = night && (moveType === "ghost" || moveType === "dark") ? 1.1 : 1.0;
    return { dmg: base * stab * eff * lvMult * nightMult * 0.91, eff, stab };
  }

  // v0.6.1 实机核心规则常量（统一驱动全站 UI 与计算逻辑，避免硬编码旧版数值）
  const GAME_RULES_V61 = {
    UNDERGROUND_DAILY_RUNS: 10, // 基础 8 + 槽位加赠 [1,1,0] = 10 趟/天
    UNDERGROUND_SLOTS: 4,
    UNDERGROUND_MAX_FLOORS: 1000,
    ELITE_FRAME_TIERS: [5], // v0.6.1 常规神兽与联盟精英：I–IV 全宝石，仅 V 阶给边框
    MEGA_RAID_FRAME_TIERS: [3], // 传说 Mega 团本：I 阶直捕，III 阶给边框
    ELITE_CHROMA_RATE: 0.01,
    MAX_LEGENDS_ELITE: 1,
    MAX_MEGAS_PER_TEAM: 1
  };

  function populateOptTargets() {
    if (optBossTierEl) {
      optBossTierEl.hidden = activeOptMode !== "boss" && activeOptMode !== "league";
      if (!window._bossTierHtmlBackup) window._bossTierHtmlBackup = optBossTierEl.innerHTML;
      if (activeOptMode === "league") {
        const curV = Math.min(5, Math.max(1, Number(optBossTierEl.value || 1) || 1));
        optBossTierEl.innerHTML = [
          `<option value="1">精英 I（敌全员 R1 · 传说宝石）</option>`,
          `<option value="2">精英 II（敌全员 R2 · 传说宝石）</option>`,
          `<option value="3">精英 III（敌全员 R3 · 传说宝石）</option>`,
          `<option value="4">精英 IV（敌全员 R4 · 传说宝石）</option>`,
          `<option value="5">精英 V（敌全员 R5 · 传说宝石 + 终极边框）</option>`
        ].join("");
        optBossTierEl.value = String(curV);
      } else if (activeOptMode === "boss" && window._bossTierHtmlBackup) {
        const curV = optBossTierEl.value;
        optBossTierEl.innerHTML = window._bossTierHtmlBackup;
        if (curV !== "") optBossTierEl.value = curV;
      }
    }
    const EXTRA = window.POKECATCH_EDISON_EXTRA || null;
    if (activeOptMode === "boss") {
      optTargetEl.innerHTML = renderBossOptGroups("id");
    } else if (activeOptMode === "cave") {
      optTargetEl.innerHTML = caveThemeTargets.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
    } else if (activeOptMode === "world") {
      optTargetEl.innerHTML = [
        `<option value="shield_r0">护盾破盾 · 18人3队（裸 R0）</option>`,
        `<option value="shield_r1">护盾破盾 · 18人3队（闪·R1 · 重平衡+3,334）</option>`,
        `<option value="shield_r2" selected>护盾破盾 · 18人3队（闪·R2）</option>`,
        `<option value="shield_r5">护盾破盾 · 18人3队（闪·R5 终局）</option>`,
        `<option value="capture_speed">捕获战 · 全格斗速刷 6人队（闪R5 均4.1回）</option>`,
        `<option value="capture_budget">捕获战 · 0宝石幽灵低保前沿（成本5,496即100%）</option>`
      ].join("");
    } else if (activeOptMode === "bloc") {
      const bosses = EXTRA?.blocBoss?.bosses || [];
      optTargetEl.innerHTML =
        `<option value="universal">通用 10 人懒人队（全 16 首领通用）</option>` +
        bosses.map((b) => `<option value="${b.id}">${esc(b.name)} (${b.types.join("/")}${b.aoe ? " · AOE" : ""})</option>`).join("");
    } else if (activeOptMode === "league") {
      const leagues = window.POKECATCH_SIM_ENGINE?.LEAGUES || {};
      const order = ["kanto", "johto", "hoenn", "sinnoh", "unova", "kalos"];
      optTargetEl.innerHTML = order
        .filter((k) => leagues[k])
        .map((k) => {
          const lg = leagues[k];
          return `<option value="${k}">${esc(lg.name)} · ${lg.trainers.length}战（终关 ${esc(lg.trainers[lg.trainers.length - 1].name)}）</option>`;
        })
        .join("");
    } else {
      optTargetEl.innerHTML = data.types
        .map((t) => `<option value="${t.id}">糖果塔 · ${t.name}系 (${t.id})</option>`)
        .join("");
      const todayCandy = resolveTodayCandy(getParisSchedule().date);
      const prefType = todayCandy.type || importedSave?.candyInfo?.type;
      if (prefType && typeNameMap[prefType]) {
        optTargetEl.value = prefType;
      }
    }
  }

  // v0.5.191 跨模块通用底层规则：零传说闪光、同族/单形态/官方互斥、统一成本公式
  function baseSpeciesId(id) {
    const n = Number(id) || 0;
    if (n >= 90000) return 25; // 特别个体 / 插画家皮卡丘
    if (n >= 70000 && n < 90000 && n !== 72001 && !(n >= 71001 && n <= 71103)) {
      return Math.floor((n - 70000) / 10); // 50 只 Mega / 原始回归
    }
    return n > 1000 ? Math.floor(n / 100) : n;
  }
  const TEAM_APART_PAIRS = [
    [64601, 644], // 暗黑酋雷姆 <-> 捷克罗姆
    [64602, 643]  // 焰白酋雷姆 <-> 莱希拉姆
  ];
  const CANDY_FAMILY_GROUPS = [
    [282, 475], // 拉鲁拉丝线（沙奈朵 / 艾路雷朵）
    [112, 464], // 独角犀牛线（钻角犀兽 / 超甲狂犀）
    [221, 473], // 小山猪线（长毛猪 / 象牙猪）
    [356, 477], // 夜巡灵线（彷徨夜灵 / 黑夜魔灵）
    [134, 135, 136, 196, 197, 470, 471], // 伊布家族
    [106, 107, 237], // 巴尔郎家族
    [80, 199] // 呆呆兽家族
  ];
  const CANDY_FAMILY_MAP = new Map();
  CANDY_FAMILY_GROUPS.forEach((grp, idx) => grp.forEach((id) => CANDY_FAMILY_MAP.set(id, `fam_${idx}`)));

  function getCandyFamily(id) {
    const base = baseSpeciesId(id);
    return CANDY_FAMILY_MAP.get(base) || `base_${base}`;
  }

  function isLegalTeamMember(currentMons, candMon, excludeBossBaseId) {
    const cBase = baseSpeciesId(candMon.id);
    if (excludeBossBaseId && cBase === excludeBossBaseId) return false;
    const cFam = getCandyFamily(candMon.id);
    for (const m of currentMons) {
      if (baseSpeciesId(m.id) === cBase) return false; // 同单形态组 (FORMS.single)
      if (getCandyFamily(m.id) === cFam) return false; // 同糖果家族 (candyFamily)
      for (const [a, b] of TEAM_APART_PAIRS) {
        if ((m.id === a && candMon.id === b) || (m.id === b && candMon.id === a)) return false; // 官方互斥 (TEAM_APART)
      }
    }
    return true;
  }

  function calcMonCost(mon, tasteMult) {
    const gemCost = mon.tier === "传说" ? 1000 : mon.tier === "平民" ? 100 : 340;
    const r = Number(mon.rank || 0);
    const s = mon.tier === "传说" ? 0 : (mon.shiny ? 1 : 0);
    const t = tasteMult >= 1.19 ? 17 : tasteMult >= 1.09 ? 1 : 0;
    return 10 * r * gemCost + 1200 * s + (t === 0 ? 0 : 20 + 6 * (t - 1));
  }

  function getCandidateRoster(poolMode) {
    const seenIds = new Set();
    const list = [];
    for (const mon of data.optimizerRoster) {
      if (poolMode === "nonleg" && mon.tier === "传说") continue;
      if (poolMode === "save") {
        if (!importedSave) continue;
        const info = importedSave.ownedById.get(mon.id);
        if (!info) continue;
        if (seenIds.has(mon.id)) continue;
        seenIds.add(mon.id);
        // 零传说闪光铁律：传说/幻兽强制 shiny = false
        const effShiny = mon.tier === "传说" ? false : Boolean(info.hasShiny);
        list.push({ ...mon, level: info.maxLevel, shiny: effShiny, rank: info.maxRank || 0, saveTaste: info.bestTaste || null, fromSave: true });
      } else {
        list.push({ ...mon, level: 100, shiny: false, rank: 0, fromSave: false });
      }
    }
    if (poolMode === "save" && importedSave && window.POKECATCH_EDISON_DATA?.monDex) {
      const monDex = window.POKECATCH_EDISON_DATA.monDex;
      for (const [id, info] of importedSave.ownedById.entries()) {
        if (seenIds.has(id)) continue;
        const dm = monDex[id];
        if (!dm || !dm.b || !dm.m || !dm.m.length) continue;
        seenIds.add(id);
        const isLeg = dm.r === "传说";
        const effShiny = isLeg ? false : Boolean(info.hasShiny);
        list.push({
          id,
          name: dm.n,
          tier: dm.r || "常规",
          types: dm.t || ["normal"],
          base: dm.b,
          moves: dm.m,
          level: info.maxLevel,
          shiny: effShiny,
          rank: info.maxRank || 0,
          saveTaste: info.bestTaste || null,
          fromSave: true
        });
      }
    }
    return list;
  }

  function parseEdisonBuild(buildLbl, isLegend) {
    const lbl = String(buildLbl || "");
    const rMatch = lbl.match(/R([0-5])/);
    const rank = rMatch ? Number(rMatch[1]) : 0;
    const shiny = isLegend ? false : lbl.includes("闪");
    const tasteMult = lbl.includes("+20%") ? 1.2 : lbl.includes("+10%") ? 1.1 : 1.0;
    return { rank, shiny, tasteMult };
  }

  function resolveEdisonMon(id, buildLbl, fallbackName) {
    const rosterMon = (data.optimizerRoster || []).find((m) => m.id === id);
    const dexMon = window.POKECATCH_EDISON_DATA?.monDex?.[id];
    const baseMon = rosterMon
      ? rosterMon
      : dexMon
        ? { id, name: dexMon.n, tier: dexMon.r, types: dexMon.t, base: dexMon.b, moves: dexMon.m }
        : { id, name: fallbackName || `#${id}`, tier: "常规", types: ["normal"], base: [90, 100, 90, 100, 90, 85], moves: [["normal", "atk", 90, "主攻招式"]] };
    const { rank, shiny, tasteMult } = parseEdisonBuild(buildLbl, baseMon.tier === "传说");
    return { ...baseMon, level: 100, rank, shiny, buildTasteMult: tasteMult, buildLbl: buildLbl || "裸R0", fromSave: false };
  }
  const optDetailsDrawerEl = document.getElementById("opt-details-drawer");

  function renderOptimizer() {
    const poolMode = optPoolEl.value;
    const night = optNightEl.checked;
    const tasteMult = Number(optTasteEl?.value || 1);
    const tasteTagLabel = tasteMult > 1 ? ` · 口味 ×${tasteMult.toFixed(1)}` : "";
    if (optDetailsDrawerEl) optDetailsDrawerEl.open = poolMode === "save";
    if (optTestedTiersEl) optTestedTiersEl.innerHTML = "";

    if (poolMode === "save" && !importedSave) {
      optSummaryEl.innerHTML = `尚未同步存档——请先在「总览与存档」同步，或切换回「全图鉴理论最优 / 排除传说」。`;
      optBestTeamEl.innerHTML = "";
      optTableHeadEl.innerHTML = "";
      optTableBodyEl.innerHTML = "";
      return;
    }

    const candidates = getCandidateRoster(poolMode);

    if (activeOptMode === "boss") {
      const EDISON = window.POKECATCH_EDISON_DATA || null;
      const bossId = Number(optTargetEl.value);
      const boss = data.bossProfiles.find((b) => b.id === bossId) || data.bossProfiles[0];
      const bossBaseId = baseSpeciesId(boss.id);
      const rawEliteTier = Math.min(5, Math.max(0, Number(optBossTierEl?.value || 0)));
      const noEliteMode = boss.hasElite === false && rawEliteTier >= 1;
      const eliteTier = noEliteMode ? 0 : rawEliteTier;
      const eliteLabels = ["普通", "精英 I", "精英 II", "精英 III", "精英 IV", "精英 V"];
      const eliteMult = Math.pow(1.15, eliteTier);
      // Real Boss HP from Edison v0.5.191 engine (0% error, handles custom 4x-weakness Boss HP multipliers like Ho-Oh 46,620 / Articuno 34,128)
      const bossStats = calcFullStats(boss.base, 100, false, eliteTier, true);
      const edisonBoss = EDISON?.bosses?.[boss.id] || null;
      const bossEstHp = EDISON?.hpMap?.[boss.id]?.[eliteTier] || Math.round(bossStats[0] * 28.6);
      const FIGHT_ROUNDS = Math.min(32, Math.max(11, Math.round(13.5 * (bossEstHp / 20500))));
      const useStatusModel = Boolean(optStatusEl ? optStatusEl.checked : true);
      const bossImmunePoison = boss.types.includes("steel") || boss.types.includes("poison");
      const bossImmuneBurn = boss.types.includes("fire");
      const bossImmunePara = boss.types.includes("electric");
      const bossIsSpecial = boss.base[3] >= boss.base[1];
      const eliteStatusCap = Math.max(0.35, 0.75 - eliteTier * 0.06);

      const CC_ROLES = {
        "败露球菇": "sleep", "妙蛙花": "sleep", "罗丝雷朵": "sleep",
        "自爆磁怪": "para", "捷克罗姆": "para", "雷公": "para", "闪电鸟": "para",
        "耿鬼": "confuse", "双弹瓦斯": "confuse"
      };
      function moveAcc(pow, type) {
        if (pow >= 100) return type === "rock" || type === "fighting" || type === "ice" || type === "electric" ? 0.80 : 0.90;
        if (pow >= 95) return type === "rock" ? 0.85 : 0.95;
        return 1.00;
      }

      // Exclude Boss's own species & same-form group from candidates (v0.5.191 legality)
      const legalCandidates = candidates.filter((m) => baseSpeciesId(m.id) !== bossBaseId);
      function scoreBossMon(mon, monTasteMult = tasteMult) {
        const stA = calcFullStats(mon.base, mon.level, mon.shiny, mon.rank, true);
        const hasRealTaste = Boolean(mon.saveTaste && typeof mon.saveTaste === "object");
        if (hasRealTaste) {
          const statKeys = ["hp", "atk", "def", "spa", "spd", "spe"];
          for (let si = 1; si <= 5; si++) {
            stA[si] = Math.floor(stA[si] * getSaveTasteStatMult(mon.saveTaste, statKeys[si]));
          }
        }
        const effTasteMult = hasRealTaste ? (monTasteMult > 1 ? Math.max(1, monTasteMult) : 1) : monTasteMult;
        let bestMove = { dmg: 0, effDmg: 0, eff: 1, label: "-", cat: mon.moves[0]?.[1] || "atk", acc: 0.95 };
        for (const [mt, cat, p, label] of mon.moves) {
          const atkVal = (cat === "atk" ? stA[1] : stA[3]) * (hasRealTaste ? 1 : effTasteMult);
          const r = calcExpectedHit(mon.level, atkVal, p, mon.types, mt, 100, cat === "atk" ? bossStats[2] : bossStats[4], boss.types, night);
          const acc = moveAcc(p, mt);
          const effAcc = 1 / (2 - acc); // Exact Markov steady-state hit rate with consecutive-miss pity
          const effDmg = r.dmg * effAcc;
          if (effDmg > bestMove.effDmg) bestMove = { ...r, effDmg, label, cat, acc };
        }
        const bossMoveDmgs = boss.moves.map(([mt, cat, p]) => {
          const d = calcExpectedHit(100, cat === "atk" ? bossStats[1] : bossStats[3], p, boss.types, mt, mon.level, cat === "atk" ? stA[2] : stA[4], mon.types, night).dmg;
          return d * (1 / (2 - moveAcc(p, mt)));
        });
        const bossMaxDmg = Math.max(1, ...bossMoveDmgs);
        const bossAvgDmg = bossMoveDmgs.reduce((s, x) => s + x, 0) / Math.max(1, bossMoveDmgs.length);
        const effBossHit = bossMaxDmg * 0.55 + bossAvgDmg * 0.45;
        const counterDmg = Math.max(1, Math.round(effBossHit * 0.05));
        const normalBossDmg = Math.max(1, Math.round(effBossHit * 0.38));
        const ultBossDmg = Math.max(1, Math.round(effBossHit * 0.70));
        const avgCycleTaken = counterDmg + normalBossDmg * 0.18 + ultBossDmg * 0.25;
        const survTurns = stA[0] / Math.max(1, avgCycleTaken);
        const effTurns = Math.min(FIGHT_ROUNDS, Math.max(1, survTurns + (stA[5] >= bossStats[5] ? 0.5 : -0.25)));
        const predTaken = Math.round(avgCycleTaken * Math.min(FIGHT_ROUNDS, survTurns));
        const willKO = survTurns < FIGHT_ROUNDS;
        const tasteRec = getTasteRec(mon.base, bestMove.cat);
        const directDmg = Math.round(bestMove.effDmg * effTurns);
        // v0.5.191 Doc 01 静态预筛评分：myDps * max(0.1, HP / foeDps)^0.72 * (spe >= foeSpe ? 1.08 : 1.0)
        const staticScore = bestMove.effDmg * Math.pow(Math.max(0.1, survTurns), 0.72) * (stA[5] >= bossStats[5] ? 1.08 : 1.0);

        // Status move DoT + CC free-turn value + Elite resistance scaling (use real game movepool when available)
        const exactSc = window.POKECATCH_SIM_ENGINE?.scoreMonForBoss?.(boss.id, eliteTier, {
          id: mon.id, level: mon.level || 100, rank: mon.rank || 0, shiny: Boolean(mon.shiny), taste: mon.saveTaste || null
        });
        const monStatus = exactSc ? (exactSc.hasRealDot ? exactSc.dotType : null) : (mon.status || (mon.types.includes("poison") ? "poison" : mon.types.includes("fire") ? "burn" : null));
        const realDotProb = exactSc ? (exactSc.dotProb || 0) : (monStatus ? 0.20 : 0);
        const monCC = CC_ROLES[mon.name] || null;
        let activeStatus = null;
        let statusDot = 0;
        let statusLabel = "";
        let debuffBonus = 0;
        if (useStatusModel && monStatus === "poison" && !bossImmunePoison) {
          activeStatus = "poison";
          statusDot = Math.round(bossEstHp * 0.17 * (eliteStatusCap / 0.75) * Math.min(1, survTurns / FIGHT_ROUNDS));
          statusLabel = "中毒 · 全队受特攻-25%";
          debuffBonus = bossIsSpecial ? 800 : 150;
        } else if (useStatusModel && monStatus === "burn" && !bossImmuneBurn) {
          activeStatus = "burn";
          statusDot = Math.round(bossEstHp * 0.11 * (eliteStatusCap / 0.75) * Math.min(1, survTurns / FIGHT_ROUNDS));
          statusLabel = "灼烧 · 全队受物攻-25%";
          debuffBonus = !bossIsSpecial ? 800 : 150;
        }
        if (useStatusModel && monCC === "sleep") debuffBonus += 500;
        else if (useStatusModel && monCC === "confuse") debuffBonus += 350;
        else if (useStatusModel && monCC === "para" && !bossImmunePara) debuffBonus += 300;

        return {
          mon,
          stA,
          avgCycleTaken,
          staticScore,
          directDmg,
          statusDot,
          activeStatus,
          realDotProb,
          monCC,
          statusLabel,
          statusScore: directDmg + statusDot + debuffBonus,
          totalDmg: directDmg,
          hit: Math.round(bestMove.effDmg),
          bestCat: bestMove.cat,
          bestAcc: bestMove.acc,
          takenStr: `${counterDmg} / ${normalBossDmg} / ${ultBossDmg}`,
          predTaken,
          willKO,
          survTurns: survTurns.toFixed(1),
          moveLabel: bestMove.label,
          eff: bestMove.eff,
          tasteRec
        };
      }
      const scored = legalCandidates.map((m) => scoreBossMon(m, tasteMult));

      // Smart 6-mon squad selection (v0.5.191 legality + Doc 01 staticScore pre-ranking):
      // 1) Pick at most 1 optimal Status Enabler (Poison or Burn DoT doesn't stack on a single Boss)
      // 2) Fill remaining 5 slots by staticScore, respecting Elite max-1-legendary & 3-way legality
      const maxLeg = eliteTier >= 1 ? 1 : 6;
      const top6 = [];
      const top6Set = new Set();
      let legUsed = 0;
      let statusPicked = null;

      if (useStatusModel) {
        const statusCandidates = scored
          .filter((x) => x.statusDot > 0)
          .sort((a, b) => b.statusScore - a.statusScore);
        const pureSorted = [...scored].sort((a, b) => b.staticScore - a.staticScore);
        const sixthPure = pureSorted[Math.min(5, pureSorted.length - 1)]?.directDmg || 0;
        for (const cand of statusCandidates) {
          const isLeg = cand.mon.tier === "传说";
          if (isLeg && legUsed >= maxLeg) continue;
          if (!isLegalTeamMember(top6.map((x) => x.mon), cand.mon, bossBaseId)) continue;
          if (cand.directDmg + cand.statusDot > sixthPure) {
            statusPicked = cand;
            cand.totalDmg = cand.directDmg + cand.statusDot;
            top6.push(cand);
            top6Set.add(cand);
            if (isLeg) legUsed++;
            break;
          }
        }
      }

      const teamDebuffActive =
        statusPicked &&
        ((statusPicked.activeStatus === "poison" && bossIsSpecial) ||
          (statusPicked.activeStatus === "burn" && !bossIsSpecial));
      if (teamDebuffActive) {
        for (const item of scored) {
          const debuffedCycle = item.avgCycleTaken * 0.78;
          const newSurv = item.stA[0] / Math.max(1, debuffedCycle);
          const newEffTurns = Math.min(FIGHT_ROUNDS, Math.max(1, newSurv + (item.stA[5] >= bossStats[5] ? 0.5 : -0.25)));
          item.directDmg = Math.round(item.hit * newEffTurns);
          item.staticScore = item.hit * Math.pow(Math.max(0.1, newSurv), 0.72) * (item.stA[5] >= bossStats[5] ? 1.08 : 1.0);
          item.predTaken = Math.round(debuffedCycle * Math.min(FIGHT_ROUNDS, newSurv));
          item.willKO = newSurv < FIGHT_ROUNDS;
          item.survTurns = newSurv.toFixed(1);
          item.totalDmg = item === statusPicked ? item.directDmg + item.statusDot : item.directDmg;
        }
      }

      scored.sort((a, b) => b.staticScore - a.staticScore);
      for (const item of scored) {
        if (top6Set.has(item)) continue;
        const isLeg = item.mon.tier === "传说";
        if (isLeg && legUsed >= maxLeg) continue;
        if (!isLegalTeamMember(top6.map((x) => x.mon), item.mon, bossBaseId)) continue;
        top6.push(item);
        top6Set.add(item);
        if (isLeg) legUsed++;
        if (top6.length >= 6) break;
      }

      top6.sort((a, b) => b.totalDmg - a.totalDmg);

      // v2 Full-Mechanics Turn-by-Turn 6v1 Simulator (100 runs):
      // Includes real move accuracy + pity, Hard CC free turns, Boss-to-player debuffs & immunity, and Elite status resistance!
      function simulateSquad(squadItems, runs, statusUnit = statusPicked) {
        let seed = (boss.id * 9301 + eliteTier * 49297 + runs * 233 + Math.round(tasteMult * 100)) >>> 0;
        const rand = () => {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          return seed / 4294967296;
        };
        const units = squadItems.map((it) => {
          const bestRawHit = it.hit / (0.91 * (1 / (2 - it.bestAcc)));
          const bossMoves = boss.moves.map(([mt, cat, p]) => ({
            mt,
            cat,
            acc: moveAcc(p, mt),
            dmg:
              calcExpectedHit(
                100,
                cat === "atk" ? bossStats[1] : bossStats[3],
                p,
                boss.types,
                mt,
                it.mon.level,
                cat === "atk" ? it.stA[2] : it.stA[4],
                it.mon.types,
                night
              ).dmg / 0.91
          }));
          return {
            it,
            types: it.mon.types,
            maxHp: it.stA[0],
            bestRawHit,
            bestCat: it.bestCat,
            bestAcc: it.bestAcc,
            bossMoves,
            cc: useStatusModel ? it.monCC : null,
            isStatusUnit: it === statusUnit && Boolean(it.activeStatus)
          };
        });

        let wins = 0;
        let sumTurns = 0;
        let sumKOs = 0;
        let sumFreeTurns = 0;
        let sumPlayerDebuffs = 0;
        const sumDealt = new Array(units.length).fill(0);
        const sumTaken = new Array(units.length).fill(0);
        const sumSurv = new Array(units.length).fill(0);
        const sumTurnsAlive = new Array(units.length).fill(0);

        function tryInflictOnPlayer(u, idx, mv, pStatus, pSkip) {
          if (pStatus[idx] || mv.dmg <= 0) return;
          if (mv.mt === "fire" && !u.types.includes("fire") && rand() < 0.16) { pStatus[idx] = "burn"; sumPlayerDebuffs++; }
          else if (mv.mt === "electric" && !u.types.includes("electric") && !u.types.includes("ground") && rand() < 0.16) { pStatus[idx] = "para"; sumPlayerDebuffs++; }
          else if (mv.mt === "ice" && !u.types.includes("ice") && rand() < 0.10) { pStatus[idx] = "freeze"; pSkip[idx] = 1; sumPlayerDebuffs++; }
          else if (mv.mt === "poison" && !u.types.includes("poison") && !u.types.includes("steel") && rand() < 0.18) { pStatus[idx] = "poison"; sumPlayerDebuffs++; }
          else if (boss.id === 491 && rand() < 0.22) { pStatus[idx] = "sleep"; pSkip[idx] = 2; sumPlayerDebuffs++; }
        }

        for (let r = 0; r < runs; r++) {
          let bossHp = bossEstHp;
          let bossStatus = null;
          let statusOwner = -1;
          let aoeCharge = 0;
          let sleepLeft = 0;
          let sleepCount = 0;
          let confused = 0;
          let bossMissedPrev = false;
          const hps = units.map((u) => u.maxHp);
          const missedPrev = units.map(() => false);
          const pStatus = units.map(() => null);
          const pSkip = units.map(() => 0);
          let turn = 0;

          while (bossHp > 0 && turn < 30) {
            const alive = [];
            for (let i = 0; i < units.length; i++) if (hps[i] > 0) alive.push(i);
            if (!alive.length) break;
            turn++;

            for (const i of alive) {
              if (bossHp <= 0) break;
              sumTurnsAlive[i]++;
              const u = units[i];
              if (pSkip[i] > 0) { pSkip[i]--; continue; }
              if (pStatus[i] === "para" && rand() < 0.25) continue;

              const canSleep = u.cc === "sleep" && sleepLeft <= 0 && sleepCount < 2;
              const canConf = u.cc === "confuse" && confused <= 0;
              const canPara = u.cc === "para" && !bossImmunePara && !bossStatus;

              if (canSleep && rand() < 0.35) {
                if (rand() < Math.max(0.25, eliteStatusCap - sleepCount * 0.22)) {
                  sleepLeft = rand() < 0.55 ? 2 : 1;
                  sleepCount++;
                }
              } else if (canConf && rand() < 0.25) {
                if (rand() < eliteStatusCap) confused = 3;
              } else if (u.isStatusUnit && !bossStatus && rand() < 0.55) {
                if (rand() < eliteStatusCap) {
                  bossStatus = u.it.activeStatus;
                  statusOwner = i;
                }
              } else if (canPara && rand() < 0.30) {
                if (rand() < eliteStatusCap) bossStatus = "para";
              } else {
                if (missedPrev[i] || rand() < u.bestAcc) {
                  missedPrev[i] = false;
                  let dmgMult = 1.0;
                  if (sleepLeft > 0 && u.bestCat === "atk") dmgMult *= 1.33;
                  if (pStatus[i] === "burn" && u.bestCat === "atk") dmgMult *= 0.75;
                  if (pStatus[i] === "poison" && u.bestCat === "spa") dmgMult *= 0.75;
                  const d = Math.round(u.bestRawHit * dmgMult * (0.82 + rand() * 0.18));
                  const dealt = Math.min(bossHp, d);
                  bossHp -= dealt;
                  sumDealt[i] += dealt;
                } else {
                  missedPrev[i] = true;
                }
              }
              if (bossHp > 0 && sleepLeft <= 0) {
                const mv = u.bossMoves[Math.floor(rand() * u.bossMoves.length)];
                const debuff = (bossStatus === "poison" && mv.cat === "spa") || (bossStatus === "burn" && mv.cat === "atk") ? 0.75 : 1.0;
                const pDefDeb = (pStatus[i] === "sleep" && mv.cat === "atk") || (pStatus[i] === "freeze" && mv.cat === "spa") ? 1.33 : 1.0;
                const cd = Math.max(1, Math.round(mv.dmg * 0.05 * debuff * pDefDeb * (0.82 + rand() * 0.18)));
                hps[i] -= cd;
                sumTaken[i] += cd;
              }
            }
            if (bossHp <= 0) break;

            const aliveAfter = [];
            for (let i = 0; i < units.length; i++) if (hps[i] > 0) aliveAfter.push(i);
            if (!aliveAfter.length) break;

            let bossSkipped = false;
            if (sleepLeft > 0) { sleepLeft--; bossSkipped = true; sumFreeTurns++; }
            else if (confused > 0) { confused--; if (rand() < 0.33) { bossSkipped = true; sumFreeTurns++; } }
            else if (bossStatus === "para" && rand() < 0.25) { bossSkipped = true; sumFreeTurns++; }

            if (!bossSkipped) {
              aoeCharge++;
              if (aoeCharge >= 3 || rand() < 0.12) {
                aoeCharge = 0;
                for (const i of aliveAfter) {
                  const u = units[i];
                  const mv = u.bossMoves[Math.floor(rand() * u.bossMoves.length)];
                  if (!bossMissedPrev && rand() > mv.acc) { bossMissedPrev = true; continue; }
                  bossMissedPrev = false;
                  const debuff = (bossStatus === "poison" && mv.cat === "spa") || (bossStatus === "burn" && mv.cat === "atk") ? 0.75 : 1.0;
                  const pDefDeb = (pStatus[i] === "sleep" && mv.cat === "atk") || (pStatus[i] === "freeze" && mv.cat === "spa") ? 1.33 : 1.0;
                  const ud = Math.max(1, Math.round(mv.dmg * 0.70 * debuff * pDefDeb * (0.82 + rand() * 0.18)));
                  hps[i] -= ud;
                  sumTaken[i] += ud;
                  tryInflictOnPlayer(u, i, mv, pStatus, pSkip);
                }
              } else {
                const t = aliveAfter[Math.floor(rand() * aliveAfter.length)];
                const u = units[t];
                const mv = u.bossMoves[Math.floor(rand() * u.bossMoves.length)];
                if (bossMissedPrev || rand() < mv.acc) {
                  bossMissedPrev = false;
                  const debuff = (bossStatus === "poison" && mv.cat === "spa") || (bossStatus === "burn" && mv.cat === "atk") ? 0.75 : 1.0;
                  const pDefDeb = (pStatus[t] === "sleep" && mv.cat === "atk") || (pStatus[t] === "freeze" && mv.cat === "spa") ? 1.33 : 1.0;
                  const nd = Math.max(1, Math.round(mv.dmg * 0.38 * debuff * pDefDeb * (0.82 + rand() * 0.18)));
                  hps[t] -= nd;
                  sumTaken[t] += nd;
                  tryInflictOnPlayer(u, t, mv, pStatus, pSkip);
                } else {
                  bossMissedPrev = true;
                }
              }
            }

            if ((bossStatus === "poison" || bossStatus === "burn") && bossHp > 0) {
              const dotPct = bossStatus === "poison" ? 0.015 : 0.010;
              const dot = Math.min(bossHp, Math.round(bossEstHp * dotPct));
              bossHp -= dot;
              if (statusOwner >= 0) sumDealt[statusOwner] += dot;
            }
            for (const i of aliveAfter) {
              if (hps[i] > 0 && (pStatus[i] === "burn" || pStatus[i] === "poison")) {
                const pdot = Math.round(units[i].maxHp * 0.05);
                hps[i] -= pdot;
                sumTaken[i] += pdot;
              }
            }
          }

          if (bossHp <= 0) wins++;
          sumTurns += turn;
          let kos = 0;
          for (let i = 0; i < units.length; i++) {
            if (hps[i] <= 0) kos++;
            else sumSurv[i]++;
          }
          sumKOs += kos;
        }

        const avgTurns = sumTurns / runs;
        const winRate = (wins / runs) * 100;
        const avgKOs = sumKOs / runs;
        const avgFreeTurns = sumFreeTurns / runs;
        const avgPlayerDebuffs = sumPlayerDebuffs / runs;
        units.forEach((u, i) => {
          u.it.simDealt = Math.round(sumDealt[i] / runs);
          u.it.simTaken = Math.round(sumTaken[i] / runs);
          u.it.simSurvPct = Math.round((sumSurv[i] / runs) * 100);
          u.it.simTurns = (sumTurnsAlive[i] / runs).toFixed(1);
          u.it.totalDmg = u.it.simDealt;
        });
        return { avgTurns, winRate, avgKOs, avgFreeTurns, avgPlayerDebuffs, runs };
      }

      const toExactSpec = (mon) => {
        if (mon.fromSave) {
          return {
            id: mon.id,
            level: mon.level || 100,
            rank: mon.rank || 0,
            shiny: Boolean(mon.shiny),
            taste: mon.saveTaste || null,
            _mon: mon
          };
        }
        const mainStat = (mon.base?.[1] || 0) >= (mon.base?.[3] || 0) ? "atk" : "spa";
        return {
          id: mon.id,
          level: mon.level || 100,
          rank: mon.rank || 0,
          shiny: Boolean(mon.shiny),
          tastePct: Math.max(0, (tasteMult || 1) - 1),
          tasteStat: mainStat,
          _mon: mon
        };
      };
      const exactSimOpts = night ? { night: true } : undefined;
      const runExactBossSim = (squadItems, runs = 100) => {
        if (window.POKECATCH_SIM_ENGINE?.hasBoss(boss.id) && squadItems.length) {
          const res = window.POKECATCH_SIM_ENGINE.simulateBossSquad(
            boss.id,
            eliteTier,
            squadItems.map((it) => toExactSpec(it.mon)),
            runs,
            exactSimOpts
          );
          if (res && res.valid) return res;
        }
        return null;
      };
      const solveExactBossTeam = (candMons, cacheTag) => {
        if (!window.POKECATCH_SIM_ENGINE?.optimizeBossSquad || !window.POKECATCH_SIM_ENGINE.hasBoss(boss.id) || !candMons.length) {
          return null;
        }
        const cache = (window._bossOptCache ||= new Map());
        const saveSig = importedSave ? `${importedSave.totalMons || 0}:${importedSave.maxLevelCount || 0}:${importedSave.shinyCount || 0}:${importedSave.dexCount || 0}` : "nosave";
        const key = `${boss.id}:${eliteTier}:${cacheTag}:${candMons.length}:${maxLeg}:${tasteMult}:${night ? 1 : 0}:${useStatusModel ? 1 : 0}:${saveSig}`;
        if (cache.has(key)) return cache.get(key);
        const specs = candMons.map(toExactSpec);
        const res = window.POKECATCH_SIM_ENGINE.optimizeBossSquad(boss.id, eliteTier, specs, {
          maxLeg,
          night: night ? true : undefined,
          useStatus: useStatusModel,
          isLegal: (chosen, cand) => isLegalTeamMember(chosen.map((s) => s._mon), cand._mon, bossBaseId)
        });
        if (res && res.squad?.length) {
          if (cache.size > 80) cache.clear();
          cache.set(key, res);
          return res;
        }
        return null;
      };

      // In save mode (or when no preset Edison squad is used), optimize top6 directly with the exact game combat engine!
      let exactOptRes = null;
      if (poolMode === "save" || !edisonBoss) {
        exactOptRes = solveExactBossTeam(legalCandidates, poolMode);
        if (exactOptRes && exactOptRes.squad?.length) {
          const byId = new Map(scored.map((it) => [it.mon.id, it]));
          const optItems = exactOptRes.squad.map((sp) => byId.get(sp.id)).filter(Boolean);
          if (optItems.length) {
            top6.length = 0;
            top6Set.clear();
            for (const it of optItems) {
              top6.push(it);
              top6Set.add(it);
            }
            // Sync statusPicked to the single highest-probability real DOT unit inside top6
            const dotUnits = top6.filter((it) => it.activeStatus && it.realDotProb > 0.05).sort((a, b) => b.realDotProb - a.realDotProb || b.directDmg - a.directDmg);
            statusPicked = dotUnits[0] || null;
          }
        }
      }

      let sim = top6.length ? simulateSquad(top6, 100) : { avgTurns: FIGHT_ROUNDS, winRate: 0, avgKOs: 6, avgFreeTurns: 0, avgPlayerDebuffs: 0, runs: 100 };

      // Only run legacy local search if exact optimizer did not run
      if (!exactOptRes && top6.length === 6 && sim.winRate < 95 && scored.length > 6) {
        const bench = scored.filter((x) => !top6Set.has(x)).slice(0, 12);
        let bestWin = sim.winRate;
        let bestKOs = sim.avgKOs;
        let bestTurns = sim.avgTurns;
        let improved = false;
        for (let slot = 0; slot < 6; slot++) {
          const cur = top6[slot];
          const others = top6.filter((_, j) => j !== slot);
          const otherLegs = others.filter((x) => x.mon.tier === "传说").length;
          let bestCand = null;
          for (const cand of bench) {
            if (top6Set.has(cand)) continue;
            if (cand.mon.tier === "传说" && otherLegs >= maxLeg) continue;
            if (!isLegalTeamMember(others.map((x) => x.mon), cand.mon, bossBaseId)) continue;
            const trial = [...others, cand];
            const res = simulateSquad(trial, 30);
            const better =
              res.winRate > bestWin + 2 ||
              (Math.abs(res.winRate - bestWin) <= 2 && res.avgKOs < bestKOs - 0.15) ||
              (Math.abs(res.winRate - bestWin) <= 2 && Math.abs(res.avgKOs - bestKOs) <= 0.15 && res.avgTurns < bestTurns - 0.3);
            if (better) {
              bestWin = res.winRate;
              bestKOs = res.avgKOs;
              bestTurns = res.avgTurns;
              bestCand = cand;
            }
          }
          if (bestCand) {
            top6Set.delete(cur);
            top6[slot] = bestCand;
            top6Set.add(bestCand);
            improved = true;
          }
        }
        if (improved) {
          sim = simulateSquad(top6, 100);
        } else {
          // Restore 100-run per-unit stats on original top6 after 30-run trial probes
          sim = simulateSquad(top6, 100);
        }
      }

      // Apply exact game combat engine 100-battle results to sim
      const exactMain = exactOptRes?.sim || (top6.length ? runExactBossSim(top6, 100) : null);
      if (exactMain) {
        sim = {
          ...sim,
          winRate: exactMain.winRate,
          avgTurns: exactMain.avgTurns,
          avgKOs: exactMain.avgKOs,
          runs: exactMain.runs
        };
      }

      const realRounds = Math.max(1, Math.round(sim.avgTurns));
      const teamCost = top6.reduce((sum, it) => sum + calcMonCost(it.mon, tasteMult), 0);

      // Re-evaluate bench candidates (#7-#14) against the actual simulated battle turn count
      for (const item of scored) {
        if (top6Set.has(item)) continue;
        const debuffedCycle = teamDebuffActive ? item.avgCycleTaken * 0.78 : item.avgCycleTaken;
        const surv = item.stA[0] / Math.max(1, debuffedCycle);
        const effT = Math.min(sim.avgTurns, Math.max(1, surv + (item.stA[5] >= bossStats[5] ? 0.5 : -0.25)));
        item.totalDmg = Math.round(item.hit * effT);
        item.predTaken = Math.round(debuffedCycle * Math.min(sim.avgTurns, surv));
        item.willKO = surv < sim.avgTurns;
        item.survTurns = Math.min(sim.avgTurns, surv).toFixed(1);
      }

      top6.sort((a, b) => b.totalDmg - a.totalDmg);
      scored.sort((a, b) => b.totalDmg - a.totalDmg);

      let verdictHtml = "";
      if (sim.winRate >= 85) {
        verdictHtml = `<span class="tag tag-teal">100局胜率 ${sim.winRate.toFixed(0)}% · 均倒 ${sim.avgKOs.toFixed(1)} 只</span>`;
      } else if (sim.winRate >= 40) {
        verdictHtml = `<span class="tag tag-gold">100局胜率 ${sim.winRate.toFixed(0)}% · 均倒 ${sim.avgKOs.toFixed(1)} 只 · 建议补口味/升阶</span>`;
      } else {
        const recRank = Math.min(5, Math.max(2, eliteTier));
        verdictHtml = `<span class="tag tag-red">100局胜率 ${sim.winRate.toFixed(0)}% · 建议主力升至 R${recRank} + 口味 +20%</span>`;
      }

      const statusNote = statusPicked
        ? ` · 异常手：<strong>${statusPicked.mon.name}</strong>（${statusPicked.statusLabel}）`
        : useStatusModel && bossImmunePoison && bossImmuneBurn
          ? " · Boss 免疫毒/烧"
          : "";

      const bossReason = (item) => {
        if (item === statusPicked) {
          return item.activeStatus === "poison" ? "核心毒手 · 百分比毒伤 + 降Boss特攻25%" : "核心烧手 · 灼烧掉血 + 降Boss物攻25%";
        }
        if (useStatusModel && item.monCC === "sleep") return "睡眠控场 · 白嫖无风险轮 + 降防25%";
        if (useStatusModel && item.monCC === "confuse") return "混乱控场 · 33%跳轮减压 + 补输出";
        if (useStatusModel && item.monCC === "para" && !bossImmunePara) return "麻痹控场 · 降速÷4 + 25%跳轮";
        if (item.eff >= 4) return `×4 绝佳爆发 · ${item.moveLabel}超高单发`;
        if (item.eff >= 2 && item.simSurvPct >= 85) return `×2 克制主力 · 存活${item.simSurvPct}%极稳`;
        if (item.eff >= 2) return `×2 属性克制 · ${item.moveLabel}主力输出`;
        if (item.simSurvPct >= 90) return `抗性耐打 · 存活${item.simSurvPct}%稳站输出`;
        return `高种族综合输出 · ${item.moveLabel}`;
      };

      const bvAll = window.POKECATCH_EDISON_EXTRA?.bossVariants?.[boss.id] || null;
      const curVars = bvAll?.[eliteTier]?.variants || [];
      const varKey = `${boss.id}:${eliteTier}:${poolMode}`;
      if (!window._bossVariantSel || window._bossVariantSel.key !== varKey) {
        const recIdx = curVars.findIndex((v) => v.tag === "稳刷推荐");
        window._bossVariantSel = { key: varKey, idx: recIdx >= 0 ? recIdx : 0 };
      }
      const activeVarIdx =
        window._bossVariantSel.idx >= 0 && window._bossVariantSel.idx < curVars.length
          ? window._bossVariantSel.idx
          : 0;
      const selectedVar = poolMode === "all" && curVars[activeVarIdx]?.ids?.length ? curVars[activeVarIdx] : null;

      const baseEdTeam =
        poolMode !== "save" && edisonBoss
          ? (poolMode === "nonleg" ? (edisonBoss.nonLeg?.[eliteTier] || edisonBoss.steady?.[eliteTier]) : edisonBoss.steady?.[eliteTier]) || edisonBoss.min?.[eliteTier]
          : null;
      const edTeam = selectedVar
        ? {
            ids: selectedVar.ids,
            names: selectedVar.names,
            builds: selectedVar.builds,
            wr: selectedVar.wr,
            turns: selectedVar.turns,
            cost: selectedVar.cost,
            tier: selectedVar.tier,
            summary: selectedVar.summary,
            tag: selectedVar.tag
          }
        : baseEdTeam;
      const edMinTeam = edisonBoss?.min?.[eliteTier] || edisonBoss?.steady?.[eliteTier] || null;
      const noEliteTag = noEliteMode ? `<span class="tag tag-gold">无独立精英 · 已展示普通难度</span>` : "";

      let tableRowsSource = scored;
      let tablePickedSet = top6Set;
      let tableRealRounds = realRounds;

      if (optTestedTiersEl) {
        if (bvAll) {
          const ladderHtml = eliteLabels
            .map((lbl, idx) => {
              const info = bvAll[idx];
              const steadyRef = edisonBoss?.steady?.[idx] || edisonBoss?.min?.[idx];
              const isAct = idx === eliteTier;
              if (!info) {
                return `<button type="button" class="tier-step-btn is-disabled" disabled><span class="tier-step-name">${lbl}</span><span class="tier-step-rank">无独立精英</span><span class="tier-step-meta">—</span></button>`;
              }
              return `<button type="button" class="tier-step-btn ${isAct ? "is-active" : ""}" data-tier-step="${idx}">
                <span class="tier-step-name">${lbl}</span>
                <span class="tier-step-rank">${esc(info.minTier || "裸R0")}</span>
                <span class="tier-step-meta">${steadyRef ? `稳刷 ${steadyRef.wr}% · ${steadyRef.turns}回` : `成本 ${info.minCost.toLocaleString("zh-CN")}`}</span>
              </button>`;
            })
            .join("");
          // 实时计算「我的存档最优 6 人队」的 100 局模拟胜率卡片
          let saveCardHtml = "";
          if (importedSave) {
            let svTeam = top6;
            let svSim = sim;
            if (poolMode !== "save") {
              const svCands = getCandidateRoster("save").filter((m) => baseSpeciesId(m.id) !== bossBaseId);
              if (svCands.length) {
                const svExact = solveExactBossTeam(svCands, "save");
                if (svExact && svExact.squad?.length) {
                  svTeam = svExact.squad.map((sp) => ({ mon: sp._mon }));
                  svSim = svExact.sim;
                } else {
                  const svScored = svCands.map((m) => scoreBossMon(m, tasteMult));
                  const svTop6 = [];
                  let svLeg = 0;
                  for (const item of [...svScored].sort((a, b) => b.staticScore - a.staticScore)) {
                    if (svTop6.length >= 6) break;
                    const isL = item.mon.tier === "传说";
                    if (isL && svLeg >= maxLeg) continue;
                    if (!isLegalTeamMember(svTop6.map((x) => x.mon), item.mon, bossBaseId)) continue;
                    svTop6.push(item);
                    if (isL) svLeg++;
                  }
                  svTeam = svTop6;
                  svSim = svTop6.length ? (runExactBossSim(svTop6, 100) || simulateSquad(svTop6, 100, null)) : null;
                }
              } else {
                svTeam = [];
                svSim = null;
              }
            }
            if (svTeam.length && svSim) {
              const svLegCnt = svTeam.filter((x) => x.mon.tier === "传说").length;
              const svShinyCnt = svTeam.filter((x) => x.mon.shiny).length;
              const svRankSum = svTeam.reduce((s, x) => s + (x.mon.rank || 0), 0);
              const svMaxRank = Math.max(...svTeam.map((x) => x.mon.rank || 0));
              const svTasteCnt = svTeam.filter((x) => x.mon.saveTaste?.up && Object.values(x.mon.saveTaste.up).some((v) => v > 0)).length;
              const svWr = Math.round(svSim.winRate || 0);
              const svTurns = Number(svSim.avgTurns || 0).toFixed(1);
              const svKOs = Number(svSim.avgKOs || 0).toFixed(1);
              const svWrCls = svWr >= 85 ? "tag-teal" : svWr >= 40 ? "tag-gold" : "tag-red";
              const isSaveActive = poolMode === "save";
              saveCardHtml = `<button type="button" class="variant-card is-clickable is-save-card ${isSaveActive ? "is-rec" : ""}" data-boss-variant="save" title="点击切换至我的存档最优 6 人队">
                <div class="variant-card-head">
                  <span class="tag ${isSaveActive ? "tag-teal" : "tag-purple"}">我的存档最优 · 最高 R${svMaxRank}</span>
                  <span class="tag ${svWrCls}">胜率 ${svWr}% · ${svTurns}回</span>
                </div>
                <div class="variant-card-sum">均倒 ${svKOs} 只 · 共 ${svRankSum} 阶 · ${svShinyCnt} 闪 · ${svTasteCnt} 口味 · ${svLegCnt} 传说</div>
              </button>`;
            }
          } else {
            saveCardHtml = `<button type="button" class="variant-card is-clickable is-save-card" data-ws-jump="overview" title="前往同步存档">
              <div class="variant-card-head">
                <span class="tag tag-purple">我的存档最优</span>
                <span class="tag tag-muted">未同步存档</span>
              </div>
              <div class="variant-card-sum">点击前往同步存档，自动从仓库求解最优 6 人队并实测 100 局胜率</div>
            </button>`;
          }

          const varsHtml = curVars.length || saveCardHtml
            ? `<div class="variant-compare-panel">
                <div class="variant-compare-title">
                  <span>测试阶数与口味配置方案（${eliteLabels[eliteTier]} · ${poolMode === "all" ? "点击方案卡片切换下方 6 人队" : poolMode === "save" ? "当前已切至我的存档最优 6 人队" : "当前为非全图鉴池 · 点击方案卡片将切回全图鉴 6 人队"}）</span>
                  <span class="tag tag-muted">点击任意宝可梦立绘可看完整图鉴</span>
                </div>
                <div class="variant-compare-grid">
                  ${curVars
                    .map((v, idx) => {
                      const isSel = idx === activeVarIdx && poolMode === "all";
                      const wrTag = v.wr >= 85 ? "tag-teal" : v.wr >= 40 ? "tag-gold" : "tag-red";
                      return `<button type="button" class="variant-card is-clickable ${isSel ? "is-rec" : ""}" data-boss-variant="${idx}" title="点击切换至 ${esc(v.tag || `方案 #${idx + 1}`)} 6 人队">
                        <div class="variant-card-head">
                          <span class="tag ${isSel ? "tag-teal" : "tag-cobalt"}">${esc(v.tag || `方案 #${idx + 1}`)} · ${esc(v.tier)}</span>
                          <span class="tag ${wrTag}">胜率 ${v.wr}% · ${v.turns}回</span>
                        </div>
                        <div class="variant-card-sum">${esc(v.summary || "全员裸面板 R0")}</div>
                      </button>`;
                    })
                    .join("")}
                  ${saveCardHtml}
                </div>
              </div>`
            : "";
          optTestedTiersEl.innerHTML = `<div class="tier-ladder-strip">${ladderHtml}</div>${varsHtml}`;
        }
      }

      if (edTeam) {
        // Precision-simulate Edison's exact 6-mon squad with each member's real Rank/Shiny/Taste build against real Boss HP
        const edScored = edTeam.ids.map((mId, i) => {
          const bLbl = edTeam.builds?.[i] || "裸R0";
          const rMon = resolveEdisonMon(mId, bLbl, edTeam.names[i]);
          const item = scoreBossMon(rMon, Math.max(rMon.buildTasteMult || 1, tasteMult));
          item.buildLbl = bLbl;
          return item;
        });
        const edSim = simulateSquad(edScored, 100);
        const edIdSet = new Set(edTeam.ids);
        tableRealRounds = Math.max(1, Math.round(edTeam.turns || edSim.avgTurns));
        tablePickedSet = new Set(edScored);
        tableRowsSource = [...edScored, ...scored.filter((x) => !edIdSet.has(x.mon.id))];

        const wrCls = edTeam.wr >= 85 ? "tag-teal" : edTeam.wr >= 40 ? "tag-gold" : "tag-red";
        const minNote = edMinTeam && edMinTeam.cost < edTeam.cost
          ? `最低首通成本 ${edMinTeam.cost.toLocaleString("zh-CN")} (${edMinTeam.wr}%)`
          : `全员 ${esc(edTeam.tier || "裸R0")}`;
        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">挑战目标 · ${eliteLabels[eliteTier]}</div>
              <div class="opt-kpi-val">${esc(boss.name.split(" (")[0])} <span class="tag tag-muted">×${eliteMult.toFixed(2)}</span></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">血量 <strong>${bossEstHp.toLocaleString("zh-CN")} HP</strong>${eliteTier >= 1 ? " · 限1传说" : ""} ${noEliteTag}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">100局胜率</div>
              <div class="opt-kpi-val"><span class="tag ${wrCls}">胜率 ${edTeam.wr}%${edTeam.ko != null ? ` · 均倒 ${edTeam.ko} 只` : ""}</span></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${minNote}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">均耗时 / 成本分</div>
              <div class="opt-kpi-val">均 ${edTeam.turns} 回合 <span class="tag tag-cobalt">成本 ${edTeam.cost.toLocaleString("zh-CN")}</span></div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">配置摘要</div>
              <div class="opt-kpi-val" style="font-size:0.82rem;font-weight:600;">${esc(edTeam.summary || edTeam.tier || "全员裸面板 R0")}</div>
            </div>
          </div>`;

        optBestTeamEl.innerHTML = edScored
          .map((item, i) => {
            const mId = item.mon.id;
            const bLbl = item.buildLbl || "裸R0";
            const ownBadge = importedSave && importedSave.ownedById.get(mId)
              ? `<span class="tag tag-teal">已有 Lv.${importedSave.ownedById.get(mId).maxLevel}</span>`
              : "";
            const buildBadge = `<span class="tag tag-cobalt">${esc(bLbl)}</span>`;
            return renderRichPokeCard({
              id: mId,
              name: item.mon.name,
              slotLabel: `#${i + 1}`,
              slotTone: "is-red",
              badgeHtml: `${buildBadge}${ownBadge}`,
              shiny: item.mon.shiny,
              reason: bossReason(item),
              metaLeft: `输出 <strong>${item.totalDmg.toLocaleString("zh-CN")}</strong> · 单发 ${item.hit}(×${item.eff})`,
              metaRight: `站场 <strong>${item.simTurns}回</strong> · 存${item.simSurvPct}%(-${item.simTaken})`
            });
          })
          .join("");
      } else {
        const ccVal = sim.avgFreeTurns >= 0.2 ? `+${sim.avgFreeTurns.toFixed(1)} 轮` : "0 轮";
        const debuffVal = sim.avgPlayerDebuffs >= 0.2 ? `均受 ${sim.avgPlayerDebuffs.toFixed(1)} 次` : "极低";
        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">挑战目标 · ${eliteLabels[eliteTier]}（我的存档）</div>
              <div class="opt-kpi-val">${esc(boss.name.split(" (")[0])} <span class="tag tag-muted">×${eliteMult.toFixed(2)}</span></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">血量 <strong>${bossEstHp.toLocaleString("zh-CN")} HP</strong>${eliteTier >= 1 ? " · 限1传说" : ""}${tasteTagLabel} ${noEliteTag}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">100局胜率 / 养成成本</div>
              <div class="opt-kpi-val">${verdictHtml}</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">养成成本分：<strong>${teamCost.toLocaleString("zh-CN")}</strong>${teamCost === 0 ? "（裸R0零成本）" : ""}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">逐回合均耗时 / 白嫖</div>
              <div class="opt-kpi-val">均 ${sim.avgTurns.toFixed(1)} 回合 <span style="font-size:0.78rem;color:var(--teal);font-weight:600;">控场${ccVal}</span></div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">异常手 / 受Boss异常</div>
              <div class="opt-kpi-val" style="font-size:0.86rem;">${statusPicked ? `${esc(statusPicked.mon.name)}(${statusPicked.activeStatus === "poison" ? "毒" : "烧"})` : "纯直伤队"} <span style="font-size:0.75rem;color:var(--ink-soft);font-weight:500;">· ${debuffVal}</span></div>
            </div>
          </div>`;

        optBestTeamEl.innerHTML = top6
          .map((item, i) =>
            renderRichPokeCard({
              id: item.mon.id,
              name: item.mon.name,
              slotLabel: `#${i + 1}`,
              slotTone: "is-red",
              badgeHtml: `<span class="tag tag-cobalt">${item.mon.fromSave ? `Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}` : item.mon.tier}</span>`,
              shiny: item.mon.shiny,
              reason: bossReason(item),
              metaLeft: `输出 <strong>${item.totalDmg.toLocaleString("zh-CN")}</strong> · 单发 ${item.hit}(×${item.eff})`,
              metaRight: `站场 <strong>${item.simTurns}回</strong> · 存${item.simSurvPct}%(-${item.simTaken})`
            })
          )
          .join("");
      }

      optTableHeadEl.innerHTML = `<th>排名</th><th>宝可梦 / 配置</th><th>推荐口味</th><th>最佳招式 / 倍率</th><th>单发期望</th><th>承伤 (反击/普攻/全力)</th><th>均 ${tableRealRounds} 回合站场 / 存活率</th><th>场均实战输出</th>`;
      optTableBodyEl.innerHTML = tableRowsSource
        .slice(0, 14)
        .map(
          (item, idx) => {
            const picked = tablePickedSet.has(item);
            const isStatusSlot = item === statusPicked;
            const blockedLeg = !picked && eliteTier >= 1 && item.mon.tier === "传说";
            const statusTag = isStatusSlot
              ? `<span class="tag tag-teal">${item.activeStatus === "poison" ? "异常手·毒" : "异常手·烧"}</span>`
              : picked
                ? `<span class="tag tag-gold">入选</span>`
                : blockedLeg
                  ? `<span class="tag tag-muted">限1传说</span>`
                  : "";
            const cfgBadge = item.buildLbl
              ? item.buildLbl
              : item.mon.fromSave
                ? `Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}`
                : item.mon.tier;
            let survCell = "";
            if (picked && item.simSurvPct != null) {
              const cls = item.simSurvPct >= 75 ? "tag-teal" : item.simSurvPct >= 35 ? "tag-gold" : "tag-red";
              survCell = `<span class="tag ${cls}">存活${item.simSurvPct}% (-${item.simTaken})</span><div style="font-size:0.72rem;color:var(--ink-soft);margin-top:2px;">均站场 ${item.simTurns} 回合</div>`;
            } else {
              survCell = item.willKO
                ? `<span class="tag tag-red">倒下 (${item.survTurns}回合)</span>`
                : `<span class="tag tag-teal">存活 (-${item.predTaken})</span>`;
            }
            const dotSub = isStatusSlot
              ? `<div style="font-size:0.72rem;color:var(--teal);margin-top:2px;">含${item.activeStatus === "poison" ? "毒" : "烧"}伤与直伤</div>`
              : "";
            return `
          <tr>
            <td class="boss-id">#${idx + 1}</td>
            <td class="boss-name">${esc(item.mon.name)}${item.mon.shiny ? " ★" : ""} <span class="tag tag-muted">${esc(cfgBadge)}</span> ${statusTag}</td>
            <td><span class="tag tag-cobalt">${item.tasteRec.primary}</span> <span style="font-size:0.76rem;color:var(--ink-soft);">副:${item.tasteRec.secondary}</span></td>
            <td>${esc(item.moveLabel)} <span class="tag ${item.eff >= 2 ? "tag-teal" : "tag-muted"}">×${item.eff}</span></td>
            <td><strong>${item.hit}</strong></td>
            <td class="stat-bar-inline">${item.takenStr}</td>
            <td>${survCell}</td>
            <td><span class="tag ${picked ? "tag-gold" : "tag-cobalt"}">${item.totalDmg.toLocaleString("zh-CN")}</span>${dotSub}</td>
          </tr>`;
          }
        )
        .join("");
    } else if (activeOptMode === "cave") {
      const theme = caveThemeTargets.find((c) => c.id === optTargetEl.value) || caveThemeTargets[0];
      const EDISON_UG = window.POKECATCH_EDISON_DATA?.underground?.[theme.id] || null;
      const UG_SUM = window.POKECATCH_EDISON_DATA?.undergroundSummary || null;
      const isPush = (window._caveTierMode || "r5") === "r5";

      // 练度档位切换（R5 终局冲层 36 人排班 vs 裸 R0 起步 36 人排班）
      const sumObj = poolMode === "nonleg" ? UG_SUM?.nonLegend : UG_SUM?.withLegend;
      const sumHint = sumObj
        ? `<span style="margin-left:auto;font-size:0.76rem;color:var(--ink-soft);">全天 ${sumObj.runs || GAME_RULES_V61.UNDERGROUND_DAILY_RUNS} 趟（${sumObj.slots || GAME_RULES_V61.UNDERGROUND_SLOTS} 槽）：总碎片 <strong>${sumObj.totalShards.toLocaleString()}</strong> · 单槽最长 <strong>${Math.round((sumObj.maxSlotMin / 60) * 10) / 10}h</strong></span>`
        : "";
      const caveTierBarHtml = `
        <div class="tier-ladder-bar" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;padding:8px 12px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:var(--radius-sm);">
          <span style="font-size:0.78rem;font-weight:700;color:var(--ink-muted);">实测排班档位</span>
          <button type="button" class="tab-btn ${poolMode !== "save" && isPush ? "is-active" : ""}" data-cave-tier="r5" style="padding:4px 12px;font-size:0.78rem;">R5 终局冲层（含 R0/R5 对比）</button>
          <button type="button" class="tab-btn ${poolMode !== "save" && !isPush ? "is-active" : ""}" data-cave-tier="r0" style="padding:4px 12px;font-size:0.78rem;">裸 R0 起步排班</button>
          ${
            importedSave
              ? `<button type="button" class="tab-btn ${poolMode === "save" ? "is-active" : ""}" data-cave-tier="save" style="padding:4px 12px;font-size:0.78rem;">我的存档最优 · 3 人队</button>`
              : `<button type="button" class="tab-btn" data-ws-jump="overview" style="padding:4px 12px;font-size:0.78rem;">我的存档最优（未同步）</button>`
          }
          ${sumHint}
        </div>`;

      // 构建该主题实测单宠推层映射（id -> { id, name, flavor, leg, r0, r5 }）
      const soloPoolAll = [
        ...(EDISON_UG?.legPool || []),
        ...(EDISON_UG?.nonLegPool || [])
      ];
      const soloMap = new Map(soloPoolAll.map((m) => [m.id, m]));

      // 存档模式下用实测单刷层数按实际升阶 + 异色线性插值；池外宝可梦用解析兜底
      const foeStats = calcFullStats([95, 95, 95, 95, 95, 85], 100, false, 0, false);
      const scored = candidates.map((mon) => {
        const stA = calcFullStats(mon.base, mon.level, mon.shiny, mon.rank, false);
        const sim = soloMap.get(mon.id);
        let estFloor = 0;
        if (sim) {
          const rankFrac = Math.min(5, Math.max(0, Number(mon.rank || 0))) / 5;
          const lvScale = Math.min(1, (mon.level || 100) / 100);
          const shinyBonus = mon.shiny ? 1.08 : 1.0;
          estFloor = Math.round((sim.r0 + (sim.r5 - sim.r0) * rankFrac) * lvScale * shinyBonus);
        }
        let avgLossPct = 0;
        let avgHit = 0;
        let avgRatio = 0;
        let mainCat = mon.moves[0]?.[1] || "atk";
        for (const ft of theme.enemyTypes) {
          let bestA = 1;
          for (const [mt, cat, p] of mon.moves) {
            const atkVal = (cat === "atk" ? stA[1] : stA[3]) * tasteMult;
            const r = calcExpectedHit(mon.level, atkVal, p, mon.types, mt, 100, cat === "atk" ? foeStats[2] : foeStats[4], [ft], false);
            if (r.dmg > bestA) {
              bestA = r.dmg;
              mainCat = cat;
            }
          }
          const fPhys = calcExpectedHit(100, foeStats[1], 85, [ft], ft, mon.level, stA[2], mon.types, false).dmg;
          const fSpec = calcExpectedHit(100, foeStats[3], 85, [ft], ft, mon.level, stA[4], mon.types, false).dmg;
          const foeDmg = Math.max(1, (fPhys + fSpec) / 2);
          const turnsToKill = Math.max(1, foeStats[0] / Math.max(1, bestA));
          const turnsToDie = stA[0] / foeDmg;
          const speMult = stA[5] >= foeStats[5] ? 1.10 : 0.94;
          avgRatio += (turnsToDie / turnsToKill) * speMult;
          const hitsTaken = Math.max(0.25, Math.ceil(turnsToKill) - (stA[5] >= foeStats[5] ? 1 : 0));
          avgLossPct += (hitsTaken * foeDmg) / stA[0];
          avgHit += bestA;
        }
        avgLossPct /= theme.enemyTypes.length;
        avgHit /= theme.enemyTypes.length;
        avgRatio /= theme.enemyTypes.length;
        return {
          mon,
          sim,
          estFloor,
          enduranceIndex: Math.round(avgRatio * 100),
          avgHit: Math.round(avgHit),
          lossPct: (avgLossPct * 100).toFixed(1),
          hp: stA[0],
          tasteRec: getTasteRec(mon.base, mainCat)
        };
      });

      scored.sort((a, b) => (b.estFloor - a.estFloor) || (b.enduranceIndex - a.enduranceIndex));
      const top3 = [];
      for (const item of scored) {
        if (!isLegalTeamMember(top3.map((x) => x.mon), item.mon, null)) continue;
        top3.push(item);
        if (top3.length >= 3) break;
      }

      const pushTeams =
        poolMode !== "save" && EDISON_UG
          ? (poolMode === "nonleg" ? EDISON_UG.pushNonLegend : EDISON_UG.pushWithLegend)
          : null;
      const r0Teams =
        poolMode !== "save" && EDISON_UG
          ? (poolMode === "nonleg" ? EDISON_UG.nonLegend : EDISON_UG.withLegend)
          : null;

      const SIM = window.POKECATCH_SIM_ENGINE || null;
      const toUgSpec = (mon) => ({
        id: mon.id,
        level: mon.level || 100,
        rank: mon.rank || 0,
        shiny: Boolean(mon.shiny),
        taste: mon.taste || null,
        tastePct: mon.taste ? 0 : (tasteMult - 1),
        tasteStat: mon.taste ? null : (mon.moves?.[0]?.[1] === "atk" ? "atk" : "spa")
      });

      if (isPush && pushTeams && pushTeams.length) {
        const t1 = pushTeams[0];
        const t2 = pushTeams[1];
        const simCheck = SIM?.simulateUndergroundSquad
          ? SIM.simulateUndergroundSquad(theme.id, t1.ids.map((id) => ({ id, level: 100, rank: 5, shiny: true, tastePct: 0.2, tasteStat: "spa" })), 12, { fromFloor: t1.r5.from || 150 })
          : null;
        const simPill = simCheck?.valid
          ? ` <span class="tag tag-teal">实机引擎直算一队 ${simCheck.avgFloor}F（最高 ${simCheck.maxFloor}F · ${simCheck.shardEq.toLocaleString()}碎）</span>`
          : "";
        const flatCards = [];
        pushTeams.forEach((sq, sqIdx) => {
          sq.names.forEach((nm, mIdx) => {
            const mId = sq.ids[mIdx];
            const flv = sq.flavors?.[mIdx] || "";
            const sim = soloMap.get(mId);
            const owned = importedSave?.ownedById?.get(mId);
            const ownTag = owned
              ? `<span class="tag tag-teal">已有 Lv.${owned.maxLevel}${owned.hasShiny ? "★" : ""}</span>`
              : `<span class="tag tag-cobalt">${sqIdx === 0 ? "一队主力" : "二队排班"}</span>`;
            flatCards.push(
              renderRichPokeCard({
                id: mId,
                name: nm,
                slotLabel: sqIdx === 0 ? `一#${mIdx + 1}` : `二#${mIdx + 1}`,
                slotTone: sqIdx === 0 ? "" : "is-gold",
                badgeHtml: ownTag,
                flavorOverride: flv ? `${flv}（主攻 +20%）` : "",
                reason: sim
                  ? `单刷实测 R0 ${sim.r0}F → R5 ${sim.r5}F · 整队 R5 均 ${sq.r5.floor}F（最高 ${sq.r5.max}F）`
                  : `全局36人不重复${sqIdx === 0 ? "一" : "二"}队 · R0 ${sq.r0.floor}F → R5 ${sq.r5.floor}F`,
                metaLeft: `碎片 <strong>${sq.r5.shards}</strong>（${sq.r5.sph}/时）· ${sq.r5.min}m`,
                metaRight: `起步 ${sq.r5.from}F`
              })
            );
          });
        });
        optSummaryEl.innerHTML = `${caveTierBarHtml}<div class="region-summary">地下主题 <strong>${esc(EDISON_UG.zh)}</strong>（R5 终局冲层 · 36 人互不重复 · ${poolMode === "nonleg" ? "纯非传说" : "含传说"}）：一队 R5 均层 <strong>${t1.r5.floor}F</strong>（最高 ${t1.r5.max}F · 碎片 <strong>${t1.r5.shards}</strong> · ${t1.r5.sph}/时）${t2 ? ` ｜ 二队 R5 均层 <strong>${t2.r5.floor}F</strong>（碎片 <strong>${t2.r5.shards}</strong>）` : ""}${simPill}<div style="font-size:0.78rem;color:var(--ink-soft);margin-top:4px;">起步层倍率：50F ×1.05 · 75F ×1.10 · 100F ×1.15 · 150F ×1.30 ｜ 晶洞碎片等值：普通107 / 罕见180.2 / 稀有359.8 / 传说1000 / 蛋白石3000</div></div>`;
        optBestTeamEl.innerHTML = flatCards.join("");
      } else if (!isPush && r0Teams && r0Teams.length) {
        const t1 = r0Teams[0];
        const t2 = r0Teams[1];
        const simCheck0 = SIM?.simulateUndergroundSquad
          ? SIM.simulateUndergroundSquad(theme.id, t1.ids.map((id) => ({ id, level: 100, rank: 0, shiny: false })), 12, { fromFloor: t1.from || 150 })
          : null;
        const simPill0 = simCheck0?.valid
          ? ` <span class="tag tag-teal">实机引擎直算一队 ${simCheck0.avgFloor}F（最高 ${simCheck0.maxFloor}F）</span>`
          : "";
        const flatCards = [];
        r0Teams.forEach((sq, sqIdx) => {
          sq.names.forEach((nm, mIdx) => {
            const mId = sq.ids[mIdx];
            const sim = soloMap.get(mId);
            const owned = importedSave?.ownedById?.get(mId);
            const ownTag = owned
              ? `<span class="tag tag-teal">已有 Lv.${owned.maxLevel}${owned.hasShiny ? "★" : ""}</span>`
              : `<span class="tag tag-cobalt">${sqIdx === 0 ? "一队主力" : "二队排班"}</span>`;
            flatCards.push(
              renderRichPokeCard({
                id: mId,
                name: nm,
                slotLabel: sqIdx === 0 ? `一#${mIdx + 1}` : `二#${mIdx + 1}`,
                slotTone: sqIdx === 0 ? "" : "is-gold",
                badgeHtml: ownTag,
                flavorOverride: sim?.flavor ? `${sim.flavor}（主攻 +20%）` : "",
                reason: sim
                  ? `单刷实测 R0 ${sim.r0}F → R5 ${sim.r5}F · 整队裸 R0 均 ${sq.floor}F`
                  : `全局36人不重复${sqIdx === 0 ? "一" : "二"}队 · 裸 R0 均 ${sq.floor}F`,
                metaLeft: `碎片 <strong>${sq.shards}</strong>${sq.sph ? `（${sq.sph}/时）` : ""} · ${sq.min}m`,
                metaRight: `起步 ${sq.from}F`
              })
            );
          });
        });
        optSummaryEl.innerHTML = `${caveTierBarHtml}<div class="region-summary">地下主题 <strong>${esc(EDISON_UG.zh)}</strong>（裸 R0 起步 · 36 人互不重复 · ${poolMode === "nonleg" ? "纯非传说" : "含传说"}）：一队均层 <strong>${t1.floor}F</strong>（碎片 <strong>${t1.shards}</strong>）${t2 ? ` ｜ 二队均层 <strong>${t2.floor}F</strong>（碎片 <strong>${t2.shards}</strong>）` : ""}${simPill0}<div style="font-size:0.78rem;color:var(--ink-soft);margin-top:4px;">起步层倍率：50F ×1.05 · 75F ×1.10 · 100F ×1.15 · 150F ×1.30 ｜ 晶洞碎片等值：普通107 / 罕见180.2 / 稀有359.8 / 传说1000 / 蛋白石3000</div></div>`;
        optBestTeamEl.innerHTML = flatCards.join("");
      } else {
        const ugOpt = SIM?.optimizeUndergroundSquad && candidates.length
          ? SIM.optimizeUndergroundSquad(theme.id, candidates.map(toUgSpec), { fromFloor: 150, runs: 20, megaUnlocked: true })
          : null;
        const saveCardsList = ugOpt?.squad?.length
          ? ugOpt.squad.map((sp) => {
              const found = scored.find((x) => x.mon.id === sp.id) || {
                mon: candidates.find((c) => c.id === sp.id) || { id: sp.id, name: getMonName(sp.id), level: sp.level, rank: sp.rank, shiny: sp.shiny, types: [] },
                sim: soloMap.get(sp.id),
                estFloor: ugOpt.sim?.avgFloor || 0,
                lossPct: "—",
                avgHit: "—",
                hp: "—",
                enduranceIndex: "—"
              };
              return found;
            })
          : top3;
        const ugSim = ugOpt?.sim;
        const simStatsHtml = ugSim?.valid
          ? ` · 实机引擎 20 局推层均 <strong>${ugSim.avgFloor}F</strong>（最高 ${ugSim.maxFloor}F）· 期望碎片 <strong>${ugSim.shardEq.toLocaleString()}</strong>（${ugSim.sph.toLocaleString()}/时 · ${ugSim.durationMin}m）`
          : "";
        optSummaryEl.innerHTML = `${caveTierBarHtml}<div class="region-summary">地下主题 <strong>${esc(EDISON_UG?.zh || theme.name)}</strong>（我的存档${tasteTagLabel}）：按你的实际练度（等级 + 升阶 + 异色 + 口味）实机推层求解最优 3 人队${simStatsHtml}。</div>`;
        optBestTeamEl.innerHTML = saveCardsList
          .map((item, i) =>
            renderRichPokeCard({
              id: item.mon.id,
              name: item.mon.name,
              slotLabel: `#${i + 1}`,
              badgeHtml: `<span class="tag tag-cobalt">${item.mon.fromSave ? `Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}` : item.mon.tier}</span>`,
              shiny: item.mon.shiny,
              flavorOverride: item.sim?.flavor ? `${item.sim.flavor}（主攻 +20%）` : "",
              reason: item.sim
                ? `实测单刷 R0 ${item.sim.r0}F → R5 ${item.sim.r5}F · 全队实机均 ${ugSim?.avgFloor || item.estFloor}F`
                : ugSim?.valid
                ? `实机模拟全队均 ${ugSim.avgFloor}F · 预计 ${ugSim.shardEq.toLocaleString()} 碎片`
                : `高血高伤续航 · 均伤 ${item.avgHit}`,
              metaLeft: ugSim?.valid ? `全队均 <strong>${ugSim.avgFloor}F</strong> · ${ugSim.shardEq.toLocaleString()}碎` : (item.sim ? `实测预估 <strong>${item.estFloor}F</strong>` : `HP ${item.hp}`),
              metaRight: ugSim?.valid ? `${ugSim.sph.toLocaleString()}/时 · ${ugSim.durationMin}m` : `续航指数 ${item.enduranceIndex}`
            })
          )
          .join("");
      }

      // 下方单宠明细表：使用该主题真实实测单宠推层榜（soloR0 / soloR5）
      if (poolMode !== "save" && soloPoolAll.length) {
        const poolList = (poolMode === "nonleg" ? EDISON_UG.nonLegPool : soloPoolAll)
          .slice()
          .sort((a, b) => (isPush ? b.r5 - a.r5 || b.r0 - a.r0 : b.r0 - a.r0 || b.r5 - a.r5))
          .slice(0, 15);
        optTableHeadEl.innerHTML = `<th>排名</th><th>宝可梦</th><th>池别</th><th>推荐口味</th><th>属性</th><th>裸 R0 单刷层</th><th>R5 满配单刷层</th><th>升阶增幅</th>`;
        optTableBodyEl.innerHTML = poolList
          .map((m, idx) => {
            const pm = getPokeRichMeta(m.id, m.name);
            const types = (pm.t || []).map((t) => typePillHtml(t)).join(" ");
            const owned = importedSave?.ownedById?.get(m.id);
            const ownBadge = owned ? ` <span class="tag tag-teal">Lv.${owned.maxLevel}${owned.hasShiny ? "★" : ""}</span>` : "";
            const gain = m.r5 - m.r0;
            return `
              <tr>
                <td class="boss-id">#${idx + 1}</td>
                <td class="boss-name">
                  <button type="button" class="pk-name-link" data-qdex-id="${m.id}" style="display:inline-flex;align-items:center;gap:6px;">
                    <img src="${getPokeSpriteUrl(m.id)}" alt="" style="width:30px;height:30px;image-rendering:pixelated;" loading="lazy" onerror="this.style.opacity='0.2'" />
                    <span>${esc(m.name)}</span>
                  </button>${ownBadge}
                </td>
                <td><span class="tag ${m.leg ? "tag-gold" : "tag-muted"}">${m.leg ? "传说" : "常规"}</span></td>
                <td><span class="tag tag-cobalt">${esc(m.flavor || "—")}（+20%）</span></td>
                <td>${types}</td>
                <td>${!isPush ? `<strong>${m.r0}F</strong>` : `${m.r0}F`}</td>
                <td><span class="tag ${idx < 3 ? "tag-red" : idx < 6 ? "tag-gold" : "tag-teal"}">${m.r5}F</span></td>
                <td style="font-family:var(--font-mono);color:var(--teal);font-weight:700;">+${gain}F</td>
              </tr>`;
          })
          .join("");
      } else {
        optTableHeadEl.innerHTML = `<th>排名</th><th>宝可梦</th><th>推荐口味</th><th>属性</th><th>实测 R0 / R5</th><th>当前预估层</th><th>单层掉血</th><th>续航指数</th>`;
        optTableBodyEl.innerHTML = scored
          .slice(0, 12)
          .map(
            (item, idx) => `
            <tr>
              <td class="boss-id">#${idx + 1}</td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${item.mon.id}">${esc(item.mon.name)}</button>${item.mon.shiny ? " ★" : ""} <span class="tag tag-muted">${item.mon.fromSave ? `Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}` : item.mon.tier}</span></td>
              <td><span class="tag tag-cobalt">${item.sim?.flavor ? `${item.sim.flavor}(+20%)` : item.tasteRec.primary}</span></td>
              <td>${item.mon.types.map((t) => typePillHtml(t)).join(" ")}</td>
              <td>${item.sim ? `${item.sim.r0}F / <strong>${item.sim.r5}F</strong>` : "—"}</td>
              <td>${item.estFloor ? `<span class="tag tag-teal">${item.estFloor}F</span>` : "—"}</td>
              <td>${item.lossPct}%</td>
              <td><span class="tag ${idx < 3 ? "tag-gold" : "tag-cobalt"}">${item.enduranceIndex}</span></td>
            </tr>`
          )
          .join("");
      }
    } else if (activeOptMode === "candy") {
      if (optEliteRefEl) optEliteRefEl.innerHTML = "";
      // Candy Factory (糖果塔): v0.5.191 Doc 05 解析评分 + 30% 补盲招式修正（避免一般系误选6幽灵）
      const EDISON_CF = window.POKECATCH_EDISON_DATA?.candy || null;
      const ft = optTargetEl.value || "electric";
      const ftName = typeNameMap[ft] || ft;
      const foeArchetypes = [
        calcFullStats([75, 110, 75, 110, 75, 110], 100, false, 0, false), // 高速脆皮
        calcFullStats([95, 100, 95, 100, 95, 90], 100, false, 0, false),  // 均衡主力
        calcFullStats([110, 105, 120, 75, 85, 65], 100, false, 0, false), // 物耐坦
        calcFullStats([110, 75, 85, 105, 120, 65], 100, false, 0, false)  // 特耐坦
      ];

      const scored = candidates.map((mon) => {
        const stA = calcFullStats(mon.base, mon.level, mon.shiny, mon.rank, false);
        let sumScore = 0;
        let sumHit = 0;
        let sumLoss5 = 0;
        let repMove = { eff: 1, label: mon.moves[0][3], cat: mon.moves[0][1] };
        for (const foeStats of foeArchetypes) {
          let bestMove = { dmg: 1, eff: 1, label: mon.moves[0][3], cat: mon.moves[0][1] };
          for (const [mt, cat, p, label] of mon.moves) {
            const atkVal = (cat === "atk" ? stA[1] : stA[3]) * tasteMult;
            const r = calcExpectedHit(mon.level, atkVal, p, mon.types, mt, 100, cat === "atk" ? foeStats[2] : foeStats[4], [ft], night);
            if (r.dmg > bestMove.dmg) bestMove = { ...r, label, cat };
          }
          repMove = bestMove;
          const fPhys = calcExpectedHit(100, foeStats[1], 90, [ft], ft, mon.level, stA[2], mon.types, night).dmg;
          const fSpec = calcExpectedHit(100, foeStats[3], 90, [ft], ft, mon.level, stA[4], mon.types, night).dmg;
          // 30% non-STAB coverage move blend (matches Edison real enemy movesets, prevents 6-Ghost trap on Normal)
          const fCovPhys = calcExpectedHit(100, foeStats[1], 80, [], "dark", mon.level, stA[2], mon.types, night).dmg;
          const fCovSpec = calcExpectedHit(100, foeStats[3], 80, [], "dark", mon.level, stA[4], mon.types, night).dmg;
          const foeDmg = Math.max(8, ((fPhys + fSpec) / 2) * 0.70 + ((fCovPhys + fCovSpec) / 2) * 0.30);
          const turnsToKill = Math.max(1, foeStats[0] / Math.max(1, bestMove.dmg));
          const turnsToDie = Math.min(45, stA[0] / foeDmg);
          const speBonus = stA[5] >= foeStats[5] ? 1.18 : 0.92;
          sumScore += (turnsToDie / turnsToKill) * speBonus;
          const hitsTaken = Math.max(0.15, Math.ceil(turnsToKill) - (stA[5] >= foeStats[5] ? 1 : 0));
          sumLoss5 += (hitsTaken * foeDmg * 5) / stA[0];
          sumHit += bestMove.dmg;
        }
        const n = foeArchetypes.length;
        return {
          mon,
          score: Math.round((sumScore / n) * 100),
          hit: Math.round(sumHit / n),
          eff: repMove.eff,
          moveLabel: repMove.label,
          defMult: typeMultVs(ft, mon.types),
          loss5Pct: Math.min(999, (sumLoss5 / n) * 100).toFixed(0),
          tasteRec: getTasteRec(mon.base, repMove.cat)
        };
      });

      scored.sort((a, b) => b.score - a.score);
      const top6 = [];
      for (const item of scored) {
        if (!isLegalTeamMember(top6.map((x) => x.mon), item.mon, null)) continue;
        top6.push(item);
        if (top6.length >= 6) break;
      }

      const candyView = window._candyViewMode || "type";
      const baselines = window.POKECATCH_EDISON_DATA?.candyBaselines || [];
      const candyBarHtml = baselines.length
        ? `<div class="tier-ladder-bar" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;padding:8px 12px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:var(--radius-sm);">
            <span style="font-size:0.78rem;font-weight:700;color:var(--ink-muted);">糖果塔方案</span>
            <button type="button" class="tab-btn ${candyView === "type" ? "is-active" : ""}" data-candy-view="type" style="padding:4px 12px;font-size:0.78rem;">当前属性专属 6 人队</button>
            <button type="button" class="tab-btn ${candyView === "baseline" ? "is-active" : ""}" data-candy-view="baseline" style="padding:4px 12px;font-size:0.78rem;">免换队 F50 通用队（3 套）</button>
          </div>`
        : "";

      const edCfObj = EDISON_CF?.[ft] || null;
      const edCfEntry = poolMode !== "save" && edCfObj ? (poolMode === "nonleg" ? edCfObj.nonLegend : edCfObj.legend) : null;
      const f50Note = data.endgameBenchmarks?.candyF50
        ? `<div style="font-size:0.78rem;color:var(--ink-soft);margin-top:4px;"><strong>F50 低保通用队：</strong>${esc(data.endgameBenchmarks.candyF50)}</div>`
        : "";

      const activeCandyTier = window._candyTier || "r2";
      const candySaveCardHtml = importedSave
        ? `<button type="button" class="variant-card is-clickable is-save-card ${poolMode === "save" ? "is-rec" : ""}" data-candy-tier="save" title="点击切换至我的存档最优 6 人队">
            <div class="variant-card-head"><span class="tag ${poolMode === "save" ? "tag-teal" : "tag-purple"}">我的存档最优</span><strong>仓库最优 6 宠</strong></div>
            <div class="variant-card-sum">按你的实际等级、升阶与异色求解当前属性最优冲层队</div>
          </button>`
        : `<button type="button" class="variant-card is-clickable is-save-card" data-ws-jump="overview" title="前往同步存档">
            <div class="variant-card-head"><span class="tag tag-purple">我的存档最优</span><span class="tag tag-muted">未同步</span></div>
            <div class="variant-card-sum">点击前往同步存档，自动求解你的糖果塔最优 6 人队</div>
          </button>`;

      if (candyView === "baseline" && baselines.length) {
        const pickedBase =
          poolMode === "nonleg"
            ? baselines[0]
            : baselines.find((b) => b.id === (window._candyBaseId || "mixed")) || baselines[1] || baselines[0];
        const baseTabsHtml = baselines
          .map(
            (b) =>
              `<button type="button" class="tab-btn ${b.id === pickedBase.id ? "is-active" : ""}" data-candy-base="${b.id}" style="padding:4px 10px;font-size:0.76rem;">${esc(b.title)}</button>`
          )
          .join("");
        optSummaryEl.innerHTML = `${candyBarHtml}<div class="region-summary"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">${baseTabsHtml}</div><strong>${esc(pickedBase.title)}</strong>（${esc(pickedBase.tierTag)}）：${esc(pickedBase.note)}</div>`;
        if (optTestedTiersEl) {
          const tiers = [
            ["r0", "裸 R0", pickedBase.r0, "tag-cobalt"],
            ["t20", "单味 +20%", pickedBase.t20, "tag-teal"],
            ["r2", "推荐 R2", pickedBase.r2, "tag-gold"],
            ["r5", "满配 R5", pickedBase.r5, "tag-red"]
          ].filter(([, , st]) => st);
          optTestedTiersEl.innerHTML = `<div class="variant-compare-panel"><div class="variant-compare-title"><span>18 属性通刷实测均层（点击切换高亮档位）</span><span class="tag tag-muted">点击宝可梦立绘查看图鉴</span></div><div class="variant-compare-grid">${tiers
            .map(
              ([tk, lbl, st, cls]) =>
                `<button type="button" class="variant-card is-clickable ${poolMode !== "save" && activeCandyTier === tk ? "is-rec" : ""}" data-candy-tier="${tk}"><div class="variant-card-head"><span class="tag ${cls}">${lbl}</span><strong>均 ${st.avgFloor} 层</strong></div><div class="variant-card-sum">最弱属性 ${st.minFloor} 层 · ${st.clear50Types ?? "—"}/18 属性稳过 F50</div></button>`
            )
            .join("")}${candySaveCardHtml}</div></div>`;
        }
        const curBaseStat = pickedBase[activeCandyTier] || pickedBase.r2 || pickedBase.r0;
        const curTierLbl = { r0: "裸 R0", t20: "单味 +20%", r2: "推荐 R2", r5: "满配 R5" }[activeCandyTier] || "推荐 R2";
        optBestTeamEl.innerHTML = pickedBase.names
          .map((nm, i) => {
            const mId = pickedBase.ids[i];
            const flv = pickedBase.flavors?.[i] || "";
            const owned = importedSave?.ownedById?.get(mId);
            const ownTag = owned
              ? `<span class="tag tag-teal">已有 Lv.${owned.maxLevel}${owned.hasShiny ? "★" : ""}</span>`
              : `<span class="tag tag-cobalt">通用核心</span>`;
            return renderRichPokeCard({
              id: mId,
              name: nm,
              slotLabel: `#${i + 1}`,
              slotTone: "is-gold",
              badgeHtml: ownTag,
              flavorOverride: flv ? `${flv}（主攻 +20%）` : "",
              reason: `18/18 全属性免换队成员 · 稳拿每日 25 颗神奇糖`,
              metaLeft: curBaseStat ? `${curTierLbl} 均 <strong>${curBaseStat.avgFloor}F</strong>` : "",
              metaRight: curBaseStat ? `最弱 ${curBaseStat.minFloor}F` : ""
            });
          })
          .join("");
        optTableHeadEl.innerHTML = `<th>通用队方案</th><th>定位</th><th>裸 R0 均层</th><th>+20% 味均层</th><th>R2 均层</th><th>R5 均层</th><th>6 人核心成员</th>`;
        optTableBodyEl.innerHTML = baselines
          .map(
            (b) => `<tr>
              <td class="boss-name">${esc(b.title)}</td>
              <td><span class="tag tag-cobalt">${esc(b.tierTag)}</span></td>
              <td>${b.r0 ? `${b.r0.avgFloor}F` : "—"}</td>
              <td>${b.t20 ? `${b.t20.avgFloor}F` : "—"}</td>
              <td><strong>${b.r2 ? `${b.r2.avgFloor}F` : "—"}</strong></td>
              <td><span class="tag tag-gold">${b.r5 ? `${b.r5.avgFloor}F` : "—"}</span></td>
              <td class="dex-wrap-cell">${b.names.map((n, idx) => `<button type="button" class="pk-name-link" data-qdex-id="${b.ids[idx]}">${esc(n)}</button>`).join(" / ")}</td>
            </tr>`
          )
          .join("");
      } else if (edCfEntry) {
        const cfTierKey = activeCandyTier === "t20" ? "r2" : activeCandyTier;
        const cfFloor = edCfEntry[cfTierKey] ?? edCfEntry.r2;
        const cfTierLbl = { r0: "裸 R0", r2: "推荐 R2", r5: "满配 R5" }[cfTierKey] || "推荐 R2";
        optSummaryEl.innerHTML = `${candyBarHtml}<div class="region-summary">糖果塔 ${typePillHtml(ft)} <strong>${ftName}系</strong>（${poolMode === "nonleg" ? "纯非传说" : "含传说"}）：裸R0 均 <strong>${edCfEntry.r0}层</strong> · R2 均 <strong>${edCfEntry.r2}层</strong> · R5 均 <strong>${edCfEntry.r5}层</strong>。${f50Note}</div>`;
        if (optTestedTiersEl) {
          optTestedTiersEl.innerHTML = `<div class="variant-compare-panel"><div class="variant-compare-title"><span>测试阶数冲层对照（点击卡片切换当前档位或切至我的存档）</span><span class="tag tag-muted">点击宝可梦立绘查看图鉴</span></div><div class="variant-compare-grid">
            <button type="button" class="variant-card is-clickable ${cfTierKey === "r0" ? "is-rec" : ""}" data-candy-tier="r0"><div class="variant-card-head"><span class="tag tag-cobalt">裸面板 R0</span><strong>均 ${edCfEntry.r0} 层</strong></div><div class="variant-card-sum">零宝石投入起步基准，适合快速拿每日低保</div></button>
            <button type="button" class="variant-card is-clickable ${cfTierKey === "r2" ? "is-rec" : ""}" data-candy-tier="r2"><div class="variant-card-head"><span class="tag tag-teal">推荐起步 R2</span><strong>均 ${edCfEntry.r2} 层</strong></div><div class="variant-card-sum">每只 3 颗宝石（×1.32），性价比最高</div></button>
            <button type="button" class="variant-card is-clickable ${cfTierKey === "r5" ? "is-rec" : ""}" data-candy-tier="r5"><div class="variant-card-head"><span class="tag tag-gold">满配毕业 R5</span><strong>均 ${edCfEntry.r5} 层</strong></div><div class="variant-card-sum">每只 15 颗宝石（×2.01），极限冲层</div></button>
            ${candySaveCardHtml}
          </div></div>`;
        }
        optBestTeamEl.innerHTML = edCfEntry.names
          .map((nm, i) => {
            const mId = edCfEntry.ids[i];
            const flv = edCfEntry.flavors?.[i] || "";
            const matched = scored.find((x) => x.mon.id === mId);
            const ownTag = importedSave && importedSave.ownedById.get(mId)
              ? `<span class="tag tag-teal">已有 Lv.${importedSave.ownedById.get(mId).maxLevel}</span>`
              : `<span class="tag tag-cobalt">推荐核心</span>`;
            const cReason = matched
              ? matched.eff >= 2 && matched.defMult < 1
                ? `×${matched.eff}克制 + 抗${ftName}系 · 攻守兼备`
                : matched.eff >= 2
                  ? `×${matched.eff}属性克制 · ${matched.moveLabel}速清`
                  : matched.defMult < 1
                    ? `抗${ftName}系低战损 · 稳冲高层`
                    : `高种族抗补盲 · ${cfTierLbl} 均 ${cfFloor} 层`
              : `推荐席位 · ${cfTierLbl} 均 ${cfFloor} 层`;
            return renderRichPokeCard({
              id: mId,
              name: nm,
              slotLabel: `#${i + 1}`,
              slotTone: "is-gold",
              badgeHtml: ownTag,
              flavorOverride: flv ? `${flv}（主攻 +20%）` : "",
              reason: cReason,
              metaLeft: `${cfTierLbl} 均 <strong>${cfFloor}F</strong>（R0 ${edCfEntry.r0} / R5 ${edCfEntry.r5}）`,
              metaRight: matched ? `单发 ${matched.hit} (×${matched.eff})` : `均层 ${cfFloor}F`
            });
          })
          .join("");

        // 实测替补池（legSubs / nonLegSubs，按 R2 单刷层数降序）
        const rawSubs =
          poolMode === "nonleg"
            ? (edCfObj.nonLegSubs || [])
            : [...(edCfObj.legSubs || []), ...(edCfObj.nonLegSubs || [])];
        const seenSub = new Set();
        const subList = rawSubs
          .filter((m) => (seenSub.has(m.id) ? false : (seenSub.add(m.id), true)))
          .sort((a, b) => (b.r2 || 0) - (a.r2 || 0));
        if (subList.length) {
          optTableHeadEl.innerHTML = `<th>排名</th><th>实测替补宝可梦</th><th>池别</th><th>推荐口味</th><th>属性</th><th>R2 单刷实测层</th><th>对${ftName}系克制</th>`;
          optTableBodyEl.innerHTML = subList
            .map((m, idx) => {
              const pm = getPokeRichMeta(m.id, m.name);
              const types = (pm.t || []).map((t) => typePillHtml(t)).join(" ");
              const owned = importedSave?.ownedById?.get(m.id);
              const ownBadge = owned ? ` <span class="tag tag-teal">Lv.${owned.maxLevel}${owned.hasShiny ? "★" : ""}</span>` : "";
              const defMult = typeMultVs(ft, pm.t && pm.t.length ? pm.t : ["normal"]);
              return `<tr>
                <td class="boss-id">#${idx + 1}</td>
                <td class="boss-name">
                  <button type="button" class="pk-name-link" data-qdex-id="${m.id}" style="display:inline-flex;align-items:center;gap:6px;">
                    <img src="${getPokeSpriteUrl(m.id)}" alt="" style="width:30px;height:30px;image-rendering:pixelated;" loading="lazy" onerror="this.style.opacity='0.2'" />
                    <span>${esc(m.name)}</span>
                  </button>${ownBadge}
                </td>
                <td><span class="tag ${m.leg ? "tag-gold" : "tag-muted"}">${m.leg ? "传说" : "常规"}</span></td>
                <td><span class="tag tag-cobalt">${esc(m.flavor || "—")}（+20%）</span></td>
                <td>${types}</td>
                <td><span class="tag ${idx < 3 ? "tag-red" : idx < 6 ? "tag-gold" : "tag-teal"}">${m.r2}F</span></td>
                <td><span class="tag ${defMult === 0 ? "tag-teal" : defMult < 1 ? "tag-cobalt" : defMult > 1 ? "tag-red" : "tag-muted"}">受${ftName} ×${defMult}</span></td>
              </tr>`;
            })
            .join("");
        }
      } else {
        optSummaryEl.innerHTML = `${candyBarHtml}<div class="region-summary">糖果塔 ${typePillHtml(ft)} <strong>${ftName}系</strong>（我的存档${tasteTagLabel}）：最优冲层队。${f50Note}</div>`;
        if (optTestedTiersEl && edCfObj) {
          const refTeam = edCfObj.legend || edCfObj.nonLegend;
          if (refTeam) {
            optTestedTiersEl.innerHTML = `<div class="variant-compare-panel"><div class="variant-compare-title"><span>测试阶数冲层对照（当前已切至我的存档最优 6 人队）</span><span class="tag tag-muted">点击档位卡片可切回全图鉴参考</span></div><div class="variant-compare-grid">
              <button type="button" class="variant-card is-clickable" data-candy-tier="r0"><div class="variant-card-head"><span class="tag tag-cobalt">裸面板 R0</span><strong>均 ${refTeam.r0} 层</strong></div><div class="variant-card-sum">全图鉴零宝石起步基准</div></button>
              <button type="button" class="variant-card is-clickable" data-candy-tier="r2"><div class="variant-card-head"><span class="tag tag-teal">推荐起步 R2</span><strong>均 ${refTeam.r2} 层</strong></div><div class="variant-card-sum">全图鉴 R2 性价比基准</div></button>
              <button type="button" class="variant-card is-clickable" data-candy-tier="r5"><div class="variant-card-head"><span class="tag tag-gold">满配毕业 R5</span><strong>均 ${refTeam.r5} 层</strong></div><div class="variant-card-sum">全图鉴 R5 极限冲层基准</div></button>
              ${candySaveCardHtml}
            </div></div>`;
          }
        }
        optBestTeamEl.innerHTML = top6
          .map((item, i) => {
            const cReason =
              item.eff >= 2 && item.defMult < 1
                ? `×${item.eff}克制 + 抗${ftName}系 · 攻守兼备`
                : item.eff >= 2
                  ? `×${item.eff}属性克制 · ${item.moveLabel}速清`
                  : item.defMult < 1
                    ? `抗${ftName}系低战损 · 稳冲高层`
                    : `高爆发泛用输出 · ${item.moveLabel}`;
            return renderRichPokeCard({
              id: item.mon.id,
              name: item.mon.name,
              slotLabel: `#${i + 1}`,
              slotTone: "is-gold",
              badgeHtml: `<span class="tag tag-cobalt">${item.mon.fromSave ? `Lv.${item.mon.level}` : item.mon.tier}</span>`,
              shiny: item.mon.shiny,
              reason: cReason,
              metaLeft: `单发 <strong>${item.hit}</strong> (×${item.eff})`,
              metaRight: `5层掉血 ${item.loss5Pct}%`
            });
          })
          .join("");
        optTableHeadEl.innerHTML = `<th>排名</th><th>宝可梦</th><th>推荐口味</th><th>最佳招式 / 克制</th><th>单发期望</th><th>受${ftName}系倍率</th><th>5 层均掉血</th><th>冲层评分</th>`;
        optTableBodyEl.innerHTML = scored
          .slice(0, 12)
          .map(
            (item, idx) => `
            <tr>
              <td class="boss-id">#${idx + 1}</td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${item.mon.id}">${esc(item.mon.name)}</button>${item.mon.shiny ? " ★" : ""} <span class="tag tag-muted">${item.mon.fromSave ? `Lv.${item.mon.level}` : item.mon.tier}</span></td>
              <td><span class="tag tag-cobalt">${item.tasteRec.primary}</span> <span style="font-size:0.76rem;color:var(--ink-soft);">副:${item.tasteRec.secondary}</span></td>
              <td>${item.moveLabel} <span class="tag ${item.eff >= 2 ? "tag-teal" : "tag-muted"}">×${item.eff}</span></td>
              <td><strong>${item.hit}</strong></td>
              <td><span class="tag ${item.defMult === 0 ? "tag-teal" : item.defMult < 1 ? "tag-cobalt" : item.defMult > 1 ? "tag-red" : "tag-muted"}">×${item.defMult}</span></td>
              <td>${item.loss5Pct}%</td>
              <td><span class="tag ${idx < 6 ? "tag-gold" : "tag-cobalt"}">${item.score}</span></td>
            </tr>`
          )
          .join("");
      }
    }

    // Extra Mode: World Boss (Arceus Shield 18-mon 3x6 & Capture Speed/Budget)
    if (activeOptMode === "world") {
      const WB = window.POKECATCH_EDISON_EXTRA?.worldBoss;
      if (!WB) return;
      const modeKey = optTargetEl.value || "shield_r2";
      const poolKey = poolMode === "nonleg" ? "nonLegend" : "legend";
      if (modeKey.startsWith("shield_")) {
        const tierKey = modeKey.replace("shield_", "");
        const sh = WB.shield?.[poolKey]?.[tierKey];
        if (!sh) return;
        const tierNameMap = { r0: "裸 R0", r1: "闪·R1", r2: "闪·R2", r5: "闪·R5" };
        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">世界首领 · 阿尔宙斯护盾</div>
              <div class="opt-kpi-val">18 人 3 队破盾 <span class="tag tag-cobalt">${tierNameMap[tierKey] || tierKey}</span></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">每周五 18:00(巴黎) · 3 天护盾 + 24h 捕获</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">每日 3 队总破盾期望</div>
              <div class="opt-kpi-val"><span class="tag tag-teal">${sh.dmg.toLocaleString("zh-CN")} 伤</span></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${sh.gain > 0 ? `精确分支定界重平衡 +${sh.gain.toLocaleString("zh-CN")}` : "2^18 位压缩精确分支定界"}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">单队拐点机制</div>
              <div class="opt-kpi-val" style="font-size:0.86rem;">P_cap ≈ 2311.11 (上限 80s)</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">18 只个体互不重复 · 传说锁非闪</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">当前候选池</div>
              <div class="opt-kpi-val" style="font-size:0.86rem;">${poolKey === "nonLegend" ? "纯非传说池" : "全图鉴含传说池"}</div>
            </div>
          </div>`;
        optBestTeamEl.innerHTML = sh.teams
          .map(
            (t) => `
            <div class="opt-squad-card">
              <div class="opt-squad-head">
                <div class="opt-squad-name">
                  <span class="tag tag-red">第 ${t.no} 队</span>
                  <span>战力 ${t.power.toLocaleString("zh-CN")} · ${t.sec}s</span>
                </div>
                <span class="tag tag-gold">${t.dmg.toLocaleString("zh-CN")} 伤</span>
              </div>
              <div class="opt-squad-reason" style="white-space:normal;line-height:1.5;">${t.names
                .map((nm, idx) => {
                  const id = t.ids[idx];
                  const owned = importedSave?.ownedById?.get(id);
                  return owned ? `<strong>${esc(nm)}</strong>(Lv.${owned.maxLevel})` : esc(nm);
                })
                .join(" / ")}</div>
              <div class="opt-squad-meta">
                <span>6 人满编不重复</span>
                <span>期望 ${t.dmg.toLocaleString("zh-CN")}</span>
              </div>
            </div>`
          )
          .join("");
        optTableHeadEl.innerHTML = `<th>队次</th><th>6 人成员（同步存档自动标出已有）</th><th>队伍战力</th><th>持续时长</th><th>单队破盾期望</th>`;
        optTableBodyEl.innerHTML = sh.teams
          .map(
            (t) => `<tr>
              <td class="boss-id">第 ${t.no} 队</td>
              <td class="dex-wrap-cell">${t.names.map((nm, i) => `<span class="tag ${importedSave?.ownedById?.get(t.ids[i]) ? "tag-teal" : "tag-muted"}" style="margin:2px 4px 2px 0;">${esc(nm)}</span>`).join("")}</td>
              <td><strong>${t.power.toLocaleString("zh-CN")}</strong></td>
              <td>${t.sec} 秒</td>
              <td><span class="tag tag-gold">${t.dmg.toLocaleString("zh-CN")}</span></td>
            </tr>`
          )
          .join("");
      } else if (modeKey === "capture_speed") {
        const sp = WB.speed?.[poolKey] || WB.speed?.legend;
        if (!sp) return;
        const r0 = sp.tiers.r0 || {};
        const t20 = sp.tiers.t20 || {};
        const r2 = sp.tiers.r2 || {};
        const r5 = sp.tiers.r5 || {};
        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">阿尔宙斯捕获战 · 全格斗速刷</div>
              <div class="opt-kpi-val">15,356 HP <span class="tag tag-muted">单胜捕获率 1%</span></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">期望 100 胜（P50: 69胜 / P90: 230胜）</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">闪·R2 / 闪·R5 速刷效率</div>
              <div class="opt-kpi-val"><span class="tag tag-teal">闪R2 ${r2.wr}% (${r2.turns}回) · 闪R5 ${r5.wr}% (${r5.turns}回)</span></div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">低练度过渡表现</div>
              <div class="opt-kpi-val" style="font-size:0.86rem;">裸R0 ${r0.wr}% (${r0.turns}回) · 满味 ${t20.wr}% (${t20.turns}回)</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">全三池一致阵容</div>
              <div class="opt-kpi-val" style="font-size:0.86rem;">纯非传说 · 神奥即可集齐</div>
            </div>
          </div>`;
        optBestTeamEl.innerHTML = sp.names
          .map((nm, i) => {
            const id = sp.ids[i];
            const owned = importedSave?.ownedById?.get(id);
            return renderRichPokeCard({
              id,
              name: nm,
              slotLabel: `#${i + 1}`,
              slotTone: "is-red",
              badgeHtml: owned ? `<span class="tag tag-teal">已有 Lv.${owned.maxLevel}</span>` : `<span class="tag tag-cobalt">格斗速刷</span>`,
              flavorOverride: sp.flavors?.[i] ? `${sp.flavors[i]}（主攻 +20%）` : "",
              reason: `×2 格斗克制一般系 · 闪R5 均 ${r5.turns} 回合极速刷胜`,
              metaLeft: `闪R2 100% (${r2.turns}回)`,
              metaRight: `闪R5 100% (${r5.turns}回)`
            });
          })
          .join("");
        optTableHeadEl.innerHTML = `<th>练度档位</th><th>100局胜率</th><th>平均回合数</th><th>平均倒下数</th>`;
        optTableBodyEl.innerHTML = [
          ["裸面板 R0", r0], ["单味 +20%", t20], ["闪·R2 + 满味", r2], ["闪·R5 + 满味", r5]
        ].map(([lbl, st]) => `<tr><td class="boss-name">${lbl}</td><td><span class="tag ${(st.wr || 0) >= 85 ? "tag-teal" : "tag-gold"}">${st.wr ?? 0}%</span></td><td>${st.turns ?? "-"} 回合</td><td>${st.ko ?? "-"} 只</td></tr>`).join("");
      } else {
        const fr = WB.frontier?.legend || [];
        const best100 = fr.find((x) => x.wr >= 100) || fr[fr.length - 1];
        const raw0 = fr[0];
        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">阿尔宙斯捕获战 · 0 宝石低保前沿</div>
              <div class="opt-kpi-val">幽灵免疫一般系 <span class="tag tag-teal">0 宝石 100%</span></div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">裸 R0 起步 / 100% 稳刷门槛</div>
              <div class="opt-kpi-val"><span class="tag tag-teal">裸R0 ${raw0?.wr || 51}% → 成本 ${(best100?.cost || 5496).toLocaleString("zh-CN")} 达 ${best100?.wr || 100}%</span></div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">100% 稳刷配置摘要</div>
              <div class="opt-kpi-val" style="font-size:0.84rem;">${esc(best100?.summary || "0宝石·4闪·6满味")}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">平均耗时</div>
              <div class="opt-kpi-val">均 ${best100?.turns || "-"} 回合 · 均倒 ${best100?.ko || 0} 只</div>
            </div>
          </div>`;
        optBestTeamEl.innerHTML = (best100?.names || [])
          .map((nm, i) => {
            const id = best100.ids[i];
            const owned = importedSave?.ownedById?.get(id);
            return renderRichPokeCard({
              id,
              name: nm,
              slotLabel: `#${i + 1}`,
              badgeHtml: owned ? `<span class="tag tag-teal">已有 Lv.${owned.maxLevel}</span>` : `<span class="tag tag-cobalt">0宝石核心</span>`,
              reason: i === 0 ? "格斗主力输出 · 破盾快杀" : "幽灵免疫一般系大招 · 0宝石稳刷阿尔宙斯",
              metaLeft: `0 宝石门槛`,
              metaRight: `100局胜率 ${best100.wr}%`
            });
          })
          .join("");
        optTableHeadEl.innerHTML = `<th>帕累托档位</th><th>成本分</th><th>配置摘要</th><th>100局胜率</th><th>均回合</th>`;
        optTableBodyEl.innerHTML = fr
          .map((x, i) => `<tr><td class="boss-id">#${i + 1}</td><td><strong>${x.cost.toLocaleString("zh-CN")}</strong></td><td class="dex-wrap-cell">${esc(x.summary)}</td><td><span class="tag ${x.wr >= 95 ? "tag-teal" : "tag-gold"}">${x.wr}%</span></td><td>${x.turns} 回</td></tr>`)
          .join("");
      }
    } else if (activeOptMode === "bloc") {
      const BB = window.POKECATCH_EDISON_EXTRA?.blocBoss;
      if (!BB) return;
      const targetVal = optTargetEl.value || "universal";
      const isNonLeg = poolMode === "nonleg";
      const bossObj = targetVal === "universal" ? null : BB.bosses.find((b) => String(b.id) === String(targetVal));
      const teamObj = bossObj
        ? (isNonLeg ? bossObj.nonLegend : bossObj.legend)
        : (isNonLeg ? BB.universal.nonLegend : BB.universal.legend);
      if (!teamObj) return;
      const r0 = teamObj.r0 || {};
      const r2 = teamObj.r2 || {};
      const r5 = teamObj.r5 || {};
      const activeBlocTier = window._blocTier || "r2";
      const curTierObj = activeBlocTier === "r0" ? r0 : activeBlocTier === "r5" ? r5 : r2;
      const curTierLbl = { r0: "裸 R0", r2: "推荐 R2", r5: "满配 R5" }[activeBlocTier] || "推荐 R2";

      // 存档最优 10 人方块队求解（150 秒固定 1.1s 普攻 / 12s 大招，完全不吃速度，纯拼主攻克制 + 耐久）
      let saveBlocTop10 = [];
      if (importedSave) {
        const svCands = getCandidateRoster("save");
        const bossTypes = bossObj?.types || [];
        const svScored = svCands.map((mon) => {
          const st = calcFullStats(mon.base, mon.level, mon.shiny, mon.rank, true);
          if (mon.saveTaste && typeof mon.saveTaste === "object") {
            const ks = ["hp", "atk", "def", "spa", "spd", "spe"];
            for (let si = 1; si <= 5; si++) st[si] = Math.floor(st[si] * getSaveTasteStatMult(mon.saveTaste, ks[si]));
          }
          let bestDps = 0;
          let bestEff = 1;
          let bestCat = "atk";
          for (const [mt, cat, pow] of mon.moves || []) {
            const stab = (mon.types || []).includes(mt) ? 1.5 : 1;
            const eff = bossTypes.length ? typeMultVs(mt, bossTypes) : 1;
            const atk = cat === "atk" ? st[1] : st[3];
            const score = atk * pow * stab * eff;
            if (score > bestDps) { bestDps = score; bestEff = eff; bestCat = cat; }
          }
          const bulk = Math.pow(Math.max(1, st[0] * ((st[2] + st[4]) / 2)), 0.25);
          return { mon, st, score: Math.round((bestDps * bulk) / 1000), bestEff, bestCat };
        });
        svScored.sort((a, b) => b.score - a.score);
        for (const it of svScored) {
          if (saveBlocTop10.length >= 10) break;
          if (!isLegalTeamMember(saveBlocTop10.map((x) => x.mon), it.mon, null)) continue;
          saveBlocTop10.push(it);
        }
      }

      const blocSaveCardHtml = importedSave
        ? `<button type="button" class="variant-card is-clickable is-save-card ${poolMode === "save" ? "is-rec" : ""}" data-bloc-tier="save" title="点击切换至我的存档最优 10 人方块队">
            <div class="variant-card-head"><span class="tag ${poolMode === "save" ? "tag-teal" : "tag-purple"}">我的存档最优</span><strong>仓库最优 ${saveBlocTop10.length} 宠</strong></div>
            <div class="variant-card-sum">按实际等级/升阶/闪光/口味求解（不吃速度，纯拼主攻克制与耐久）</div>
          </button>`
        : `<button type="button" class="variant-card is-clickable is-save-card" data-ws-jump="overview" title="前往同步存档">
            <div class="variant-card-head"><span class="tag tag-purple">我的存档最优</span><span class="tag tag-muted">未同步</span></div>
            <div class="variant-card-sum">点击前往同步存档，自动从仓库求解最优 10 人方块队</div>
          </button>`;

      optSummaryEl.innerHTML = `
        <div class="opt-kpi-row">
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">宝可方块首领 · 10 人编队${poolMode === "save" ? "（我的存档）" : ""}</div>
            <div class="opt-kpi-val">${esc(bossObj ? bossObj.name : "全 16 首领通用懒人队")} ${bossObj?.aoe ? `<span class="tag tag-red">带AOE</span>` : `<span class="tag tag-muted">单体</span>`}</div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">150秒 · 固定 1.1s 普攻 / 12s 大招 · <strong>完全不吃速度</strong></div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">${curTierLbl} 平日（上限 13 阶 / 3 彩虹）</div>
            <div class="opt-kpi-val"><span class="tag tag-teal">${curTierObj.wdStep} 阶 · ${curTierObj.wdRb} 彩虹</span></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">裸 R0 平日：${r0.wdStep} 阶 (${r0.wdRb} 彩虹)</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">${curTierLbl} 周末（上限 17 阶 / 5 彩虹）</div>
            <div class="opt-kpi-val"><span class="tag tag-gold">${curTierObj.weStep} 阶 · ${curTierObj.weRb} 彩虹</span></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">裸 R0 周末：${r0.weStep} 阶 (${r0.weRb} 彩虹)</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">R5 满配</div>
            <div class="opt-kpi-val">平日 ${r5.wdStep} 阶 (${r5.wdRb}虹) / 周末 ${r5.weStep} 阶 (${r5.weRb}虹)</div>
          </div>
        </div>`;
      if (optTestedTiersEl) {
        optTestedTiersEl.innerHTML = `<div class="variant-compare-panel"><div class="variant-compare-title"><span>测试阶数收益对照（点击卡片切换档位或切至我的存档最优 10 人队）</span><span class="tag tag-muted">站位顺序影响吃大招与总伤</span></div><div class="variant-compare-grid">
          <button type="button" class="variant-card is-clickable ${poolMode !== "save" && activeBlocTier === "r0" ? "is-rec" : ""}" data-bloc-tier="r0"><div class="variant-card-head"><span class="tag tag-cobalt">裸面板 R0</span><strong>平日 ${r0.wdStep}阶 · 周末 ${r0.weStep}阶</strong></div><div class="variant-card-sum">平日 ${r0.wdRb} 彩虹 / 周末 ${r0.weRb} 彩虹</div></button>
          <button type="button" class="variant-card is-clickable ${poolMode !== "save" && activeBlocTier === "r2" ? "is-rec" : ""}" data-bloc-tier="r2"><div class="variant-card-head"><span class="tag tag-teal">推荐起步 R2</span><strong>平日 ${r2.wdStep}阶 · 周末 ${r2.weStep}阶</strong></div><div class="variant-card-sum">平日 ${r2.wdRb} 彩虹 / 周末 ${r2.weRb} 彩虹</div></button>
          <button type="button" class="variant-card is-clickable ${poolMode !== "save" && activeBlocTier === "r5" ? "is-rec" : ""}" data-bloc-tier="r5"><div class="variant-card-head"><span class="tag tag-gold">满配毕业 R5</span><strong>平日 ${r5.wdStep}阶 · 周末 ${r5.weStep}阶</strong></div><div class="variant-card-sum">平日 ${r5.wdRb} 彩虹 / 周末 ${r5.weRb} 彩虹</div></button>
          ${blocSaveCardHtml}
        </div></div>`;
      }
      if (poolMode === "save" && saveBlocTop10.length) {
        optBestTeamEl.innerHTML = saveBlocTop10
          .map((it, i) =>
            renderRichPokeCard({
              id: it.mon.id,
              name: it.mon.name,
              slotLabel: `#${i + 1}`,
              badgeHtml: `<span class="tag tag-teal">Lv.${it.mon.level}${it.mon.rank ? ` R${it.mon.rank}` : ""}${it.mon.shiny ? "★" : ""}</span>`,
              shiny: it.mon.shiny,
              reason: `我的存档第 ${i + 1} 席 · ${it.bestEff >= 2 ? `×${it.bestEff}属性克制` : "高主攻耐久"} · 不吃速度`,
              metaLeft: `${it.bestCat === "atk" ? "物攻" : "特攻"} <strong>${it.bestCat === "atk" ? it.st[1] : it.st[3]}</strong> · HP ${it.st[0]}`,
              metaRight: `方块战力 ${it.score}`
            })
          )
          .join("");
        optTableHeadEl.innerHTML = `<th>站位</th><th>宝可梦</th><th>实际练度</th><th>属性</th><th>HP</th><th>主攻面板</th><th>克制倍率</th><th>方块评分</th>`;
        optTableBodyEl.innerHTML = saveBlocTop10
          .map(
            (it, i) => `<tr>
              <td class="boss-id">#${i + 1}</td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${it.mon.id}">${esc(it.mon.name)}</button></td>
              <td><span class="tag tag-teal">Lv.${it.mon.level}${it.mon.rank ? ` R${it.mon.rank}` : ""}${it.mon.shiny ? "★" : ""}</span></td>
              <td>${it.mon.types.map((t) => typePillHtml(t)).join(" ")}</td>
              <td>${it.st[0]}</td>
              <td><strong>${it.bestCat === "atk" ? it.st[1] : it.st[3]}</strong></td>
              <td><span class="tag ${it.bestEff >= 2 ? "tag-teal" : "tag-muted"}">×${it.bestEff}</span></td>
              <td><span class="tag tag-gold">${it.score}</span></td>
            </tr>`
          )
          .join("");
      } else {
        optBestTeamEl.innerHTML = teamObj.names
          .map((nm, i) => {
            const id = teamObj.ids[i];
            const flv = teamObj.flavors?.[i] || "";
            const owned = importedSave?.ownedById?.get(id);
            return renderRichPokeCard({
              id,
              name: nm,
              slotLabel: `#${i + 1}`,
              badgeHtml: owned ? `<span class="tag tag-teal">已有 Lv.${owned.maxLevel}</span>` : `<span class="tag tag-cobalt">站位 ${i + 1}</span>`,
              flavorOverride: flv ? `${flv}（主攻 +20%）` : "",
              reason: `有序站位第 ${i + 1} 席 · 不吃速度纯拼主攻与耐久`,
              metaLeft: `${curTierLbl} 平日 ${curTierObj.wdStep}阶`,
              metaRight: `周末 ${curTierObj.weRb} 彩虹`
            });
          })
          .join("");
        optTableHeadEl.innerHTML = `<th>练度档位</th><th>平日均阶数</th><th>平日彩虹数</th><th>周末均阶数</th><th>周末彩虹数</th>`;
        optTableBodyEl.innerHTML = [
          ["裸面板 R0", r0], ["专属 R2（推荐起步）", r2], ["满配 R5", r5]
        ].map(([lbl, st]) => `<tr><td class="boss-name">${lbl}</td><td><strong>${st.wdStep ?? "-"} 阶</strong></td><td>${st.wdRb ?? "-"} / 3</td><td><strong>${st.weStep ?? "-"} 阶</strong></td><td><span class="tag tag-gold">${st.weRb ?? "-"} / 5</span></td></tr>`).join("");
      }
    } else if (activeOptMode === "league") {
      const ENG = window.POKECATCH_SIM_ENGINE;
      const leagues = ENG?.LEAGUES || {};
      const regKey = leagues[optTargetEl?.value] ? optTargetEl.value : "kanto";
      const league = leagues[regKey];
      if (!league) return;

      const eliteTier = Math.min(5, Math.max(1, Number(optBossTierEl?.value || 1) || 1));
      if (optBossTierEl && Number(optBossTierEl.value) !== eliteTier) optBossTierEl.value = String(eliteTier);
      const eliteLabels = ["", "精英 I", "精英 II", "精英 III", "精英 IV", "精英 V"];
      const activeBuild = window._leagueBuild || (eliteTier >= 4 ? "r5" : eliteTier >= 2 ? "r3" : "r0");
      const maxLeg = poolMode === "nonleg" ? 0 : 6;
      const cache = (window._leagueOptCache ||= new Map());
      const saveSig = importedSave ? `${importedSave.totalMons || 0}:${importedSave.maxLevelCount || 0}:${importedSave.shinyCount || 0}` : "nosave";

      // Build curated high-BST full-dex candidate pool (~55 top mons) for fast all-dex solving
      const buildAllSpecs = (rank, shiny) => {
        const pool = getCandidateRoster(poolMode === "nonleg" ? "nonleg" : "all");
        const sorted = [...pool].sort((a, b) => {
          const ba = (a.base || []).reduce((s, v) => s + v, 0);
          const bb = (b.base || []).reduce((s, v) => s + v, 0);
          return bb - ba;
        }).slice(0, 48);
        return sorted.map((m) => ({
          id: m.id, level: 100, rank, shiny,
          tastePct: rank >= 5 ? 0.20 : Math.max(0, (tasteMult || 1) - 1),
          tasteStat: (m.base?.[1] || 0) >= (m.base?.[3] || 0) ? "atk" : "spa",
          _mon: m
        }));
      };

      const solveLeagueCached = (tag, specs, mLeg) => {
        const key = `${regKey}:${eliteTier}:${tag}:${mLeg}:${tasteMult}:${tag === "save" ? saveSig : "all"}`;
        if (cache.has(key)) return cache.get(key);
        const res = ENG.optimizeLeagueSquad(regKey, eliteTier, specs, {
          maxLeg: mLeg,
          isLegal: (chosen, cand) => isLegalTeamMember(chosen.map((s) => s._mon), cand._mon, 0)
        });
        if (res && res.squad?.length) {
          if (cache.size > 60) cache.clear();
          cache.set(key, res);
        }
        return res;
      };

      // Solve active preset build (r0 / r3 / r5) and save build (if synced)
      const presetCfg = {
        r0: { label: "裸面板 R0", rank: 0, shiny: false, desc: "全员 Lv.100 裸面板 R0" },
        r3: { label: "进阶 R3", rank: 3, shiny: true, desc: "全员 Lv.100 闪·R3" },
        r5: { label: "满配 闪R5", rank: 5, shiny: true, desc: "全员 Lv.100 闪·R5 + 口味+20%" }
      };
      const curPreset = presetCfg[activeBuild] || presetCfg.r3;
      const presetRes = solveLeagueCached(activeBuild, buildAllSpecs(curPreset.rank, curPreset.shiny), maxLeg);

      let saveRes = null;
      if (importedSave) {
        const svMons = getCandidateRoster("save");
        if (svMons.length) {
          const svSpecs = svMons.map((m) => ({
            id: m.id, level: m.level || 100, rank: m.rank || 0, shiny: Boolean(m.shiny),
            taste: m.saveTaste || null, _mon: m
          }));
          saveRes = solveLeagueCached("save", svSpecs, 6);
        }
      }

      const activeRes = poolMode === "save" && saveRes ? saveRes : presetRes;
      const activeSim = activeRes?.sim || { winRate: 0, avgTurns: 0, avgKOs: 0, trainerWinRates: [] };
      const activeSquad = activeRes?.squad || [];

      const bottleneck = activeSim.trainerWinRates?.length
        ? activeSim.trainerWinRates.slice().sort((a, b) => a.winRate - b.winRate || b.power - a.power)[0]
        : null;
      const gemTypeNames = (league.gemTypes || []).map((t) => typeNameMap[t] || t).join(" / ");
      const hasFrame = GAME_RULES_V61.ELITE_FRAME_TIERS.includes(eliteTier);
      const wrCls = activeSim.winRate >= 85 ? "tag-teal" : activeSim.winRate >= 40 ? "tag-gold" : "tag-red";

      if (optTestedTiersEl) {
        const ladderHtml = [1, 2, 3, 4, 5]
          .map((t) => {
            const isAct = t === eliteTier;
            const rewardStr = t === 3 || t === 5 ? "传说宝石 + 边框" : "1 传说宝石";
            return `<button type="button" class="tier-step-btn ${isAct ? "is-active" : ""}" data-league-tier="${t}">
              <span class="tier-step-name">${eliteLabels[t]}</span>
              <span class="tier-step-rank">敌全员 Lv.100 R${t}</span>
              <span class="tier-step-meta">${rewardStr}</span>
            </button>`;
          })
          .join("");

        const presetCardsHtml = ["r0", "r3", "r5"]
          .map((bk) => {
            const cfg = presetCfg[bk];
            const isSel = poolMode !== "save" && activeBuild === bk;
            const cached = cache.get(`${regKey}:${eliteTier}:${bk}:${maxLeg}:${tasteMult}:all`);
            const badge = cached?.sim
              ? `<span class="tag ${cached.sim.winRate >= 85 ? "tag-teal" : cached.sim.winRate >= 40 ? "tag-gold" : "tag-red"}">胜率 ${cached.sim.winRate}% · ${cached.sim.avgTurns}回</span>`
              : `<span class="tag tag-muted">点击测算</span>`;
            return `<button type="button" class="variant-card is-clickable ${isSel ? "is-rec" : ""}" data-league-build="${bk}" title="点击切换至 ${cfg.label} 最优 6 人队">
              <div class="variant-card-head">
                <span class="tag ${isSel ? "tag-teal" : "tag-cobalt"}">全图鉴 · ${cfg.label}</span>
                ${badge}
              </div>
              <div class="variant-card-sum">${cfg.desc} · 1v1 车轮战（战间满血恢复）</div>
            </button>`;
          })
          .join("");

        let saveCardHtml = "";
        if (importedSave && saveRes?.squad?.length && saveRes?.sim) {
          const svSq = saveRes.squad;
          const svMaxR = Math.max(...svSq.map((x) => x.rank || 0));
          const svSumR = svSq.reduce((s, x) => s + (x.rank || 0), 0);
          const svSh = svSq.filter((x) => x.shiny).length;
          const svLeg = svSq.filter((x) => x._mon?.tier === "传说").length;
          const svWr = saveRes.sim.winRate;
          const svWrCls = svWr >= 85 ? "tag-teal" : svWr >= 40 ? "tag-gold" : "tag-red";
          const isSv = poolMode === "save";
          saveCardHtml = `<button type="button" class="variant-card is-clickable is-save-card ${isSv ? "is-rec" : ""}" data-league-build="save" title="点击切换至我的存档最优 6 人队">
            <div class="variant-card-head">
              <span class="tag ${isSv ? "tag-teal" : "tag-purple"}">我的存档最优 · 最高 R${svMaxR}</span>
              <span class="tag ${svWrCls}">胜率 ${svWr}% · ${saveRes.sim.avgTurns}回</span>
            </div>
            <div class="variant-card-sum">均倒 ${saveRes.sim.avgKOs} 只 · 共 ${svSumR} 阶 · ${svSh} 闪 · ${svLeg} 传说</div>
          </button>`;
        } else {
          saveCardHtml = `<button type="button" class="variant-card is-clickable is-save-card" data-ws-jump="overview" title="前往同步存档">
            <div class="variant-card-head">
              <span class="tag tag-purple">我的存档最优</span>
              <span class="tag tag-muted">未同步存档</span>
            </div>
            <div class="variant-card-sum">点击前往同步存档，自动从仓库求解联盟精英最优 6 人队并实测胜率</div>
          </button>`;
        }

        optTestedTiersEl.innerHTML = `<div class="tier-ladder-strip">${ladderHtml}</div>
          <div class="variant-compare-panel">
            <div class="variant-compare-title">
              <span>联盟精英配置方案对照（${esc(league.name)} · ${eliteLabels[eliteTier]} · 点击方案卡片切换 6 人队）</span>
              <span class="tag tag-muted">1v1 车轮连战 · 每场战前自动回满血</span>
            </div>
            <div class="variant-compare-grid">${presetCardsHtml}${saveCardHtml}</div>
          </div>`;
      }

      optSummaryEl.innerHTML = `
        <div class="opt-kpi-row">
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">挑战目标 · ${eliteLabels[eliteTier]}${poolMode === "save" ? "（我的存档）" : ""}</div>
            <div class="opt-kpi-val">${esc(league.name)} <span class="tag tag-muted">敌全员 R${eliteTier} (×${Math.pow(1.15, eliteTier).toFixed(2)})</span></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">共 ${league.trainers.length} 场 1v1 连战 · 战间自动满血</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">50局连战通关胜率</div>
            <div class="opt-kpi-val"><span class="tag ${wrCls}">胜率 ${activeSim.winRate}% · 均倒 ${activeSim.avgKOs} 只</span></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">总均耗时 ${activeSim.avgTurns} 回合（全部 ${league.trainers.length} 场合计）</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">核心瓶颈关卡</div>
            <div class="opt-kpi-val">${bottleneck ? `${esc(bottleneck.name)} <span class="tag ${bottleneck.winRate >= 85 ? "tag-teal" : bottleneck.winRate >= 40 ? "tag-gold" : "tag-red"}">${bottleneck.winRate}%</span>` : "-"}</div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${bottleneck ? `强度倍率 ×${bottleneck.power.toFixed(2)} · 优先针对此关克制` : ""}</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">首通奖励</div>
            <div class="opt-kpi-val" style="font-size:0.84rem;">自选传说宝石 ×1${hasFrame ? ` <span class="tag tag-gold">+ 专属边框</span>` : ""}</div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">可选系：${esc(gemTypeNames)}</div>
          </div>
        </div>`;

      optBestTeamEl.innerHTML = activeSquad
        .map((sp, i) => {
          const m = sp._mon || { id: sp.id, name: getMonName(sp.id), tier: "普通" };
          const owned = importedSave?.ownedById?.get(sp.id);
          const badge = sp._mon?.fromSave
            ? `<span class="tag tag-teal">Lv.${sp.level}${sp.rank ? ` R${sp.rank}` : ""}</span>`
            : `<span class="tag tag-cobalt">R${sp.rank || 0}</span>${owned ? `<span class="tag tag-teal">已有 Lv.${owned.maxLevel}</span>` : ""}`;
          return renderRichPokeCard({
            id: sp.id,
            name: m.name || getMonName(sp.id),
            slotLabel: `#${i + 1}`,
            slotTone: "is-gold",
            badgeHtml: badge,
            shiny: Boolean(sp.shiny),
            reason: `1v1 车轮换人主力 · 覆盖 ${esc(league.name)} 高压关`,
            metaLeft: `连战胜率 <strong>${activeSim.winRate}%</strong>`,
            metaRight: `总均 <strong>${activeSim.avgTurns}回</strong>`
          });
        })
        .join("");

      optTableHeadEl.innerHTML = `<th>关次</th><th>天王 / 冠军</th><th>专精属性</th><th>强度倍率</th><th>敌方满级 R${eliteTier} 阵容</th><th>当前 6 人队单关通关率</th>`;
      optTableBodyEl.innerHTML = league.trainers
        .map((tr, idx) => {
          const trRes = activeSim.trainerWinRates?.[idx];
          const wr = trRes ? trRes.winRate : 0;
          const wrTag = wr >= 85 ? "tag-teal" : wr >= 40 ? "tag-gold" : "tag-red";
          const enemyNames = tr.team.map((id) => getMonName(id)).join("、");
          return `<tr>
            <td><strong>#${idx + 1}</strong></td>
            <td class="boss-name">${esc(tr.name)} ${tr.champion ? `<span class="tag tag-gold">冠军</span>` : ""}</td>
            <td><span class="tag tag-cobalt">${esc(typeNameMap[tr.type] || tr.type)}</span></td>
            <td><strong>×${tr.power.toFixed(2)}</strong></td>
            <td style="font-size:0.82rem;color:var(--ink-soft);">${esc(enemyNames)}</td>
            <td><span class="tag ${wrTag}">${wr}%</span></td>
          </tr>`;
        })
        .join("");
    }
  }

  document.addEventListener("click", (e) => {
    const leagueTierBtn = e.target.closest("[data-league-tier]");
    if (leagueTierBtn && optBossTierEl) {
      optBossTierEl.value = leagueTierBtn.dataset.leagueTier;
      renderOptimizer();
      return;
    }
    const leagueBuildBtn = e.target.closest("[data-league-build]");
    if (leagueBuildBtn) {
      const val = leagueBuildBtn.dataset.leagueBuild;
      if (val === "save") {
        if (optPoolEl) optPoolEl.value = "save";
      } else {
        if (optPoolEl && optPoolEl.value === "save") optPoolEl.value = "all";
        window._leagueBuild = val;
      }
      renderOptimizer();
      return;
    }
    const tierBtn = e.target.closest("[data-tier-step]");
    if (tierBtn && optBossTierEl) {
      optBossTierEl.value = tierBtn.dataset.tierStep;
      renderOptimizer();
      return;
    }
    const bossVarBtn = e.target.closest("[data-boss-variant]");
    if (bossVarBtn) {
      if (bossVarBtn.dataset.bossVariant === "save") {
        if (optPoolEl) optPoolEl.value = "save";
        renderOptimizer();
        return;
      }
      if (optPoolEl && optPoolEl.value !== "all") optPoolEl.value = "all";
      const bossVal = optTargetEl?.value || "";
      const tierVal = optBossTierEl?.value || "0";
      window._bossVariantSel = { key: `${bossVal}:${tierVal}:all`, idx: Number(bossVarBtn.dataset.bossVariant) || 0 };
      renderOptimizer();
      return;
    }
    const caveTierBtn = e.target.closest("[data-cave-tier]");
    if (caveTierBtn) {
      const val = caveTierBtn.dataset.caveTier;
      if (val === "save") {
        if (optPoolEl) optPoolEl.value = "save";
      } else {
        if (optPoolEl && optPoolEl.value === "save") optPoolEl.value = "all";
        window._caveTierMode = val;
      }
      renderOptimizer();
      return;
    }
    const candyTierBtn = e.target.closest("[data-candy-tier]");
    if (candyTierBtn) {
      const val = candyTierBtn.dataset.candyTier;
      if (val === "save") {
        if (optPoolEl) optPoolEl.value = "save";
        window._candyViewMode = "type";
      } else {
        if (optPoolEl && optPoolEl.value === "save") optPoolEl.value = "all";
        window._candyTier = val;
      }
      renderOptimizer();
      return;
    }
    const blocTierBtn = e.target.closest("[data-bloc-tier]");
    if (blocTierBtn) {
      const val = blocTierBtn.dataset.blocTier;
      if (val === "save") {
        if (optPoolEl) optPoolEl.value = "save";
      } else {
        if (optPoolEl && optPoolEl.value === "save") optPoolEl.value = "all";
        window._blocTier = val;
      }
      renderOptimizer();
      return;
    }
    const candyViewBtn = e.target.closest("[data-candy-view]");
    if (candyViewBtn) {
      window._candyViewMode = candyViewBtn.dataset.candyView;
      renderOptimizer();
      return;
    }
    const candyBaseBtn = e.target.closest("[data-candy-base]");
    if (candyBaseBtn) {
      window._candyViewMode = "baseline";
      window._candyBaseId = candyBaseBtn.dataset.candyBase;
      renderOptimizer();
      return;
    }
    const btn = e.target.closest("[data-candy-jump]");
    if (btn) {
      activeOptMode = "candy";
      syncOptModeButtons();
      populateOptTargets();
      optTargetEl.value = btn.dataset.candyJump || "electric";
      renderOptimizer();
      switchWorkspace("optimizer");
      return;
    }
    const blocBtn = e.target.closest("[data-bloc-jump]");
    if (blocBtn) {
      activeOptMode = "bloc";
      syncOptModeButtons();
      populateOptTargets();
      const target = blocBtn.dataset.blocJump || "universal";
      if ([...optTargetEl.options].some((o) => o.value === target)) {
        optTargetEl.value = target;
      }
      renderOptimizer();
      switchWorkspace("optimizer");
      return;
    }
    const benchBtn = e.target.closest("[data-bench-jump]");
    if (benchBtn) {
      const [mode, target] = String(benchBtn.dataset.benchJump || "").split(":");
      if (mode) {
        activeOptMode = mode;
        syncOptModeButtons();
        populateOptTargets();
        if (target && [...optTargetEl.options].some((o) => o.value === target)) {
          optTargetEl.value = target;
        }
        renderOptimizer();
        switchWorkspace("optimizer");
      }
    }
  });
  if (dailyBroadcastEl) {
    dailyBroadcastEl.addEventListener("change", (e) => {
      const paris = getParisSchedule();
      const candySel = e.target.closest("[data-today-candy-select]");
      if (candySel) {
        const val = candySel.value;
        setTodayDailyChoice(paris.date, { candyType: val || null });
        renderDailyBroadcast();
        if (activeOptMode === "candy" && val && typeNameMap[val]) {
          optTargetEl.value = val;
          renderOptimizer();
        }
        return;
      }
      const blocSel = e.target.closest("[data-today-bloc-taste]");
      if (blocSel) {
        setTodayDailyChoice(paris.date, { blocTaste: blocSel.value || null });
        renderDailyBroadcast();
      }
    });
  }
  renderDailyBroadcast();
  startBroadcastTicker();

  optModeTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-opt-mode]");
    if (!btn) return;
    activeOptMode = btn.dataset.optMode;
    syncOptModeButtons();
    populateOptTargets();
    renderOptimizer();
  });
  optTargetEl.addEventListener("change", renderOptimizer);
  if (optBossTierEl) optBossTierEl.addEventListener("change", renderOptimizer);
  optPoolEl.addEventListener("change", renderOptimizer);
  if (optTasteEl) optTasteEl.addEventListener("change", renderOptimizer);
  optNightEl.addEventListener("change", renderOptimizer);
  if (optStatusEl) optStatusEl.addEventListener("change", renderOptimizer);
  populateOptTargets();
  renderOptimizer();

  // =========================================================
  // 6. Main Story, Cave, Gem Rank-Up, Legendary & Systems
  // =========================================================
  const regionTabsEl = document.getElementById("region-tabs");
  const regionDetailEl = document.getElementById("region-detail");
  let activeRegionId = data.regions[0].id;

  function renderRegionTabs() {
    regionTabsEl.innerHTML = data.regions
      .map((r) => `<button type="button" class="tab-btn ${r.id === activeRegionId ? "is-active" : ""}" data-region-id="${r.id}">${r.name}</button>`)
      .join("");
  }
  function renderRegionDetail() {
    const region = data.regions.find((r) => r.id === activeRegionId) || data.regions[0];
    const lg = window.POKECATCH_EDISON_EXTRA?.leagues?.[region.id] || null;
    const lgHtml = lg
      ? `
      <div class="subhead">联盟压级通关最优 6 人队（本土 0 传说 / 0 闪 / 裸 R0 · 压级 Lv.${lg.stressLv}）</div>
      <div class="team-chips">
        ${lg.names
          .map((nm, i) => {
            const own = importedSave?.ownedById?.get(lg.ids[i]);
            return `<div class="poke-chip"><span>#${i + 1} ${esc(nm)}</span><span class="tag ${own ? "tag-teal" : "tag-gold"}">${own ? `已有 Lv.${own.maxLevel}` : `胜率 ${lg.wr}%`}</span></div>`;
          })
          .join("")}
      </div>`
      : "";
    const K = window.POKECATCH_KALOS_DATA;
    const kalosExtraHtml =
      region.id === "kalos" && K?.kalosLeague
        ? `
      <div class="subhead" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <span>卡洛斯联盟（5 战全员 Mega 王牌）</span>
        <button type="button" class="btn-ghost" data-kalos-opt-league="kalos" style="padding:4px 10px; font-size:12px;">去联盟精英配队 →</button>
      </div>
      <div class="table-wrap" style="margin-bottom:10px;">
        <table class="data-table">
          <thead>
            <tr><th>关卡</th><th>主属性</th><th>倍率</th><th>Mega 王牌</th><th>完整阵容</th></tr>
          </thead>
          <tbody>
            ${K.kalosLeague.trainers
              .map(
                (tr) => `
              <tr>
                <td style="white-space:nowrap;"><strong>${esc(tr.name)}</strong></td>
                <td style="white-space:nowrap;">${typePillHtml(tr.type)}</td>
                <td>×${tr.power}</td>
                <td style="white-space:nowrap;"><span class="tag tag-red">${esc(tr.ace)}</span></td>
                <td style="font-size:12px;">${tr.team.map((x) => esc(x.name)).join(" → ")}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <div style="font-size:12.5px; line-height:1.7; margin-bottom:10px;">
        <div><strong>联盟精英 I 实测 6 人队（R2）：</strong>${K.kalosLeague.simE1.squad.map((x) => esc(x.name)).join(" / ")} <span class="tag tag-teal">胜率 ${K.kalosLeague.simE1.winRate}%</span></div>
        <div><strong>联盟精英 V 实测 6 人队（R5）：</strong>${K.kalosLeague.simE5.squad.map((x) => esc(x.name)).join(" / ")} <span class="tag tag-teal">胜率 ${K.kalosLeague.simE5.winRate}%</span></div>
      </div>
      <div class="subhead">卡洛斯开荒与神兽/Mega 推进路线</div>
      <div class="gym-grid">
        ${(K.progressionGuide || [])
          .map((p) => `<div class="gym-card"><div class="gym-name">${esc(p.step)}</div><div class="gym-meta" style="line-height:1.5;">${esc(p.tips)}</div></div>`)
          .join("")}
      </div>`
        : "";
    const noteBullets = String(region.note || "")
      .split(/[。；]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => `<li>${esc(s)}</li>`)
      .join("");
    regionDetailEl.innerHTML = `
      <div class="region-summary"><ul class="ed-bullets">${noteBullets}</ul></div>
      <div class="subhead">道馆推进顺序</div>
      <div class="gym-grid">
        ${region.gyms
          .map(
            (g) => `
          <div class="gym-card">
            <div class="gym-name">${esc(g.title)}</div>
            <ul class="ed-bullets" style="margin-top:4px;">
              <li><strong>属性</strong>：${esc(g.focus)}</li>
              <li><strong>对策</strong>：${esc(g.tip)}</li>
            </ul>
          </div>`
          )
          .join("")}
      </div>
      <div class="subhead">推荐培养主力</div>
      <div class="team-chips">
        ${region.team.map((p) => `<div class="poke-chip"><span>${p.name}</span><span class="tag tag-cobalt">${p.role}</span></div>`).join("")}
      </div>
      ${lgHtml}
      ${kalosExtraHtml}`;
  }
  regionTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-region-id]");
    if (!btn) return;
    activeRegionId = btn.dataset.regionId;
    renderRegionTabs();
    renderRegionDetail();
  });
  renderRegionTabs();
  renderRegionDetail();

  // 名称 → 图鉴 ID（含别名 / 阿尔宙斯属性形态）
  const POKE_NAME_ALIAS = { "死神棺": 563, "席多兰恩": 485, "帕路奇犽": 484, "谢米(天空)": 49201, "谢米（天空）": 49201, "裂空座": 384, "焰白": 64602, "焰白酋雷姆": 64602, "攻代欧奇希斯": 38601 };
  let _p2dNameIdx = null;
  function pokeIdByName(name) {
    if (!_p2dNameIdx) {
      _p2dNameIdx = new Map();
      const pmAll = window.POKECATCH_EDISON_EXTRA?.pokeMeta || {};
      for (const k of Object.keys(pmAll)) if (!_p2dNameIdx.has(pmAll[k].n)) _p2dNameIdx.set(pmAll[k].n, Number(k));
      for (const m of data.bossOptimizerPool || []) if (!_p2dNameIdx.has(m.name)) _p2dNameIdx.set(m.name, m.id);
    }
    const n = String(name).trim();
    if (POKE_NAME_ALIAS[n]) return POKE_NAME_ALIAS[n];
    if (/^阿尔宙斯[(（]/.test(n)) return 493;
    return _p2dNameIdx.get(n) || _p2dNameIdx.get(n.replace(/\s*[(（].*[)）]\s*$/, "")) || 0;
  }
  // 阿尔宙斯(草) → ["grass"]；其余返回 null
  function arceusFormTypes(name) {
    const m = String(name).match(/^阿尔宙斯[(（](.+?)[)）]/);
    if (!m) return null;
    const t = data.types.find((x) => x.name === m[1] || x.name.startsWith(m[1]));
    return t ? [t.id] : null;
  }
  function shortFlavor(str) {
    if (!str) return "";
    const m = String(str).match(/^(.)[（(]\s*([^\s+\-）)]+)/);
    return m ? `${m[1]}·${m[2]}` : String(str);
  }

  // 小立绘芯片：用于阵容速览中的"宝可梦名单"
  function pokeChipRow(namesStr) {
    return String(namesStr)
      .split("/")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((n) => {
        const id = pokeIdByName(n);
        if (!id) return `<span class="p2d-chip">${esc(n)}</span>`;
        return `<button type="button" class="p2d-chip" data-qdex-id="${id}"><img src="${getPokeSpriteUrl(id)}" alt="" loading="lazy" onerror="this.style.opacity='0.2'" />${esc(n)}</button>`;
      })
      .join("");
  }

  // Gems
  const gemRankTabsEl = document.getElementById("gem-rankup-tabs");
  const gemRankContentEl = document.getElementById("gem-rankup-content");
  const gemRarityBannerEl = document.getElementById("gem-rarity-changes-v61");

  const gemRankCategories = [
    { id: "rare", label: "稀有池 · 340碎片 (18系)" },
    { id: "legendary", label: "传说池 · 1000碎片 (18系)" },
    { id: "common", label: "罕见 / 普通池 · 100~170碎片 (18系)" },
    { id: "byType", label: "18 属性三池对比速查" }
  ];
  let activeGemRankTab = "rare";
  let activeGemTypeFilter = "all";
  let gemSortByScore = false;

  function renderGemRarityChangesV61() {
    if (!gemRarityBannerEl) return;
    const list = data.rarityChangesV61 || [];
    if (!list.length) {
      gemRarityBannerEl.innerHTML = "";
      return;
    }
    const chips = list
      .slice(0, 12)
      .map(
        (c) => `
          <button type="button" class="p2d-chip" data-qdex-id="${c.id}" style="padding:5px 9px;gap:6px;" title="${esc(c.name)}：${esc(c.oldTier)}(${c.oldPrice}碎片) → ${esc(c.newTier)}(${c.newPrice}碎片) · R5 ${c.oldDays}天 → ${c.newDays}天">
            <img src="${getPokeSpriteUrl(c.id)}" alt="" loading="lazy" onerror="this.style.opacity='0.2'" />
            <strong>${esc(c.name)}</strong>
            <span style="font-size:0.74rem;color:var(--muted);">${esc(c.oldTier)}→<b style="color:var(--teal);">${esc(c.newTier)}</b></span>
            <span style="font-size:0.72rem;color:var(--cobalt);">${c.oldDays}d→${c.newDays}d</span>
          </button>`
      )
      .join("");
    gemRarityBannerEl.innerHTML = `
      <details class="callout" style="margin:0;padding:10px 14px;border-left:3px solid var(--teal);background:var(--surface-2,#f8fafc);" open>
        <summary style="cursor:pointer;font-weight:600;font-size:0.9rem;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span>v0.6.1 稀有度重算速览：122 只终态降为「罕见」，升阶成本 340 → 170 碎片减半</span>
          <span class="tag tag-teal" style="font-size:0.74rem;">点击卡片查看详情</span>
        </summary>
        <ul class="ed-bullets" style="margin:6px 0 8px;">
          <li><strong>主力降本</strong>：超甲狂犀、自爆磁怪、水晶灯火灵、帝牙海狮、暴鲤龙等已移入「罕见 / 普通池」。</li>
          <li><strong>稀有池接替</strong>：火神蛾、美纳斯、龙头地鼠、艾路雷朵、班基拉斯、暴飞龙等真·稀有主力领衔。</li>
        </ul>
        <div class="p2d-chip-row" style="gap:6px;">${chips}</div>
      </details>`;
  }
  renderGemRarityChangesV61();

  function renderGemRankTabs() {
    gemRankTabsEl.innerHTML = gemRankCategories
      .map((c) => `<button type="button" class="tab-btn ${c.id === activeGemRankTab ? "is-active" : ""}" data-gem-rank-tab="${c.id}">${c.label}</button>`)
      .join("");
  }
  function renderGemRankUp() {
    if (activeGemRankTab === "byType") {
      gemRankContentEl.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>宝石属性</th><th>传说池首选 (1000碎片)</th><th>稀有池首选 (340碎片)</th><th>罕见 / 普通池首选 (100~170碎片)</th></tr></thead>
            <tbody>
              ${data.generalRankUp.byType
                .map(
                  (row) =>
                    `<tr><td class="boss-name">${row.typeId ? typePillHtml(row.typeId) : esc(row.type)}</td><td><div class="p2d-chip-row">${pokeChipRow(row.leg)}</div></td><td><div class="p2d-chip-row gr-strong">${pokeChipRow(row.rare)}</div></td><td><div class="p2d-chip-row">${pokeChipRow(row.common)}</div></td></tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
      return;
    }

    const rawList = data.generalRankUp[activeGemRankTab] || [];
    let list = activeGemTypeFilter === "all" ? [...rawList] : rawList.filter((item) => item.typeId === activeGemTypeFilter);
    if (gemSortByScore) {
      list.sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));
    }

    const typeFilterHtml = `
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px;">
        <button type="button" class="tab-btn ${activeGemTypeFilter === "all" ? "is-active" : ""}" data-gem-type-filter="all" style="padding:4px 10px;font-size:0.78rem;">全部 18 系</button>
        ${data.types
          .map(
            (t) =>
              `<button type="button" class="tab-btn ${activeGemTypeFilter === t.id ? "is-active" : ""}" data-gem-type-filter="${t.id}" style="padding:4px 9px;font-size:0.76rem;">${t.name}</button>`
          )
          .join("")}
        <button type="button" class="btn-secondary" data-gem-sort-toggle="1" style="margin-left:auto;padding:5px 10px;font-size:0.78rem;">${gemSortByScore ? "切换：按 18 系顺序" : "切换：按均分总榜排序"}</button>
      </div>
    `;

    const altCard = (rawName, idx) => {
      const name = rawName.trim();
      const id = pokeIdByName(name);
      const label = idx === 0 ? "次选" : `备选 ${idx}`;
      if (!id) return `<div class="gr-alt is-empty"><span class="gr-alt-label">${label}</span><span class="gr-alt-name">${esc(name)}</span></div>`;
      const pm = getPokeRichMeta(id, name);
      const types = arceusFormTypes(name) || pm.t || [];
      const flav = shortFlavor(pm.tr?.[1]);
      return `<button type="button" class="gr-alt" data-qdex-id="${id}" title="查看 ${esc(name)} 深度解析">
          <img src="${getPokeSpriteUrl(id)}" alt="" loading="lazy" onerror="this.style.opacity='0.2'" />
          <span class="gr-alt-info">
            <span class="gr-alt-label">${label}</span>
            <span class="gr-alt-name">${esc(name)}</span>
            <span class="gr-alt-types">${types.map((t) => typePillHtml(t)).join("")}</span>
            <span class="gr-alt-flav">${flav ? `<b>${esc(flav)}</b>` : ""}${pm.b ? `<i>种族 ${pm.b}</i>` : ""}</span>
          </span>
        </button>`;
    };
    const scoreBar = (label, v) => `<div class="gr-sbar"><span>${label}</span><i><b style="width:${Math.max(0, Math.min(100, v))}%"></b></i><em>${v.toFixed(1)}</em></div>`;
    const reasonBullets = (txt) => {
      const parts = String(txt || "")
        .split(/[；。]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length <= 1) return esc(txt || "");
      return `<ul class="ed-reason-list">${parts.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;
    };

    gemRankContentEl.innerHTML = `
      ${typeFilterHtml}
      <div class="gr-list">
        <div class="gr-head"><span>属性</span><span>首选宝可梦</span><span>次选 / 备选</span><span>地下 / 精英 / 糖果</span><span>核心要点</span></div>
        ${list
          .map((item) => {
            let ownTag = "";
            if (importedSave) {
              const info = importedSave.ownedById.get(item.id);
              ownTag = info ? `<span class="tag tag-teal">Lv.${info.maxLevel}${info.hasShiny ? "★" : ""}</span>` : `<span class="tag tag-muted">未有</span>`;
            }
            const hasScores = typeof item.avg === "number";
            const scoreCls = hasScores ? (item.avg >= 85 ? "tag-red" : item.avg >= 65 ? "tag-gold" : "tag-cobalt") : "tag-muted";
            const isPlaceholder = item.name.startsWith("—") || !item.id;
            const pm = isPlaceholder ? null : getPokeRichMeta(item.id, item.name);
            const types = isPlaceholder ? [] : arceusFormTypes(item.name) || pm.t || [];
            const tasteInfo = isPlaceholder ? null : getTasteById(item.id);
            const mainFlav = tasteInfo?.primary || pm?.tr?.[1] || "";
            const subFlav = tasteInfo?.secondary || pm?.tr?.[2] || "";
            const alts = (item.alt || "")
              .split("/")
              .map((x) => x.trim())
              .filter((x) => x && !x.startsWith("（") && !x.startsWith("("));
            const altNote = (item.alt || "").split("/").map((x) => x.trim()).find((x) => x.startsWith("（") || x.startsWith("("));
            const daysBadge = item.days15 ? `<span class="p2d-days">R5 需 ${item.days15} 天</span>` : "";
            const mainHtml = isPlaceholder
              ? `<div class="gr-main is-empty">${esc(item.name)}</div>`
              : `<div class="gr-main">
                  <button type="button" class="gr-main-sprite" data-qdex-id="${item.id}" title="查看 ${esc(item.name)} 深度解析"><img src="${getPokeSpriteUrl(item.id)}" alt="${esc(item.name)}" loading="lazy" onerror="this.style.opacity='0.2'" /></button>
                  <div class="gr-main-info">
                    <div class="gr-main-name"><span class="gr-first">首选</span><button type="button" class="pk-name-link" data-qdex-id="${item.id}">${esc(item.name)}</button>${ownTag}</div>
                    <div class="gr-main-types">${types.map((t) => typePillHtml(t)).join("")}${pm?.c === "legendary" ? `<span class="p2d-rar">传说</span>` : ""}${pm?.b ? `<span class="gr-bst">种族 ${pm.b}</span>` : ""}</div>
                    <div class="gr-main-meta"><span>宝石：${esc(item.gems)}</span>${daysBadge}</div>
                    ${mainFlav ? `<div class="gr-main-meta"><span class="gr-flav">主味 ${esc(mainFlav)}</span>${subFlav ? `<span class="gr-flav-sub">备选 ${esc(subFlav)}</span>` : ""}</div>` : ""}
                  </div>
                </div>`;
            const scoresHtml = hasScores
              ? `${scoreBar("地下", item.ug)}${scoreBar("精英", item.boss)}${scoreBar("糖果", item.tower)}<div class="gr-avg"><span>综合分</span><span class="tag ${scoreCls}">${item.avg.toFixed(1)}</span></div>`
              : `<div class="gr-avg"><span>—</span><span class="tag tag-muted">无原生</span></div>`;
            return `<div class="gr-row">
                <div class="gr-type">${typePillHtml(item.typeId)}</div>
                ${mainHtml}
                <div class="gr-alts">${alts.length ? alts.map(altCard).join("") : `<span class="gr-none">—</span>`}${altNote ? `<div class="gr-alt-note">${esc(altNote)}</div>` : ""}</div>
                <div class="gr-scores">${scoresHtml}</div>
                <div class="gr-reason">${reasonBullets(item.reason)}</div>
              </div>`;
          })
          .join("")}
      </div>`;
  }
  gemRankTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-gem-rank-tab]");
    if (!btn) return;
    activeGemRankTab = btn.dataset.gemRankTab;
    activeGemTypeFilter = "all";
    renderGemRankTabs();
    renderGemRankUp();
  });
  gemRankContentEl.addEventListener("click", (e) => {
    const typeBtn = e.target.closest("[data-gem-type-filter]");
    if (typeBtn) {
      activeGemTypeFilter = typeBtn.dataset.gemTypeFilter;
      renderGemRankUp();
      return;
    }
    const sortBtn = e.target.closest("[data-gem-sort-toggle]");
    if (sortBtn) {
      gemSortByScore = !gemSortByScore;
      renderGemRankUp();
    }
  });
  renderGemRankTabs();
  renderGemRankUp();

  function renderPriority2D() {
    const el = document.getElementById("gems-priority-2d");
    const p2d = data.priority2D;
    const eb = data.endgameBenchmarks;
    if (!el || !p2d) return;

    const dims = [
      { key: "shiny", rows: p2d.shinyTop5, title: "异色优先", scope: "314 非传说", tag: "全属性 +10%", tone: "gold", desc: "先抓/先刷闪光收益最高的常规宝可梦" },
      { key: "taste", rows: p2d.tasteTop5, title: "口味优先", scope: "376 全图鉴", tag: "主攻 +20%", tone: "cobalt", desc: "最值得优先喂满主味的宝可梦" },
      { key: "rank", rows: p2d.rankTop5, title: "宝石进阶优先", scope: "R5 综合", tag: "面板 ×2.01", tone: "teal", desc: "15 颗宝石投入回报最高（含攒满所需天数）" }
    ];

    // 多维重合：同一只宝可梦出现在 ≥2 个维度
    const overlap = new Map();
    dims.forEach((d) =>
      d.rows.forEach((r, i) => {
        if (!overlap.has(r.name)) overlap.set(r.name, []);
        overlap.get(r.name).push({ d, rank: i + 1 });
      })
    );
    const multi = [...overlap.entries()]
      .filter(([, hits]) => hits.length >= 2)
      .sort((a, b) => b[1].length - a[1].length || a[1].reduce((s, h) => s + h.rank, 0) - b[1].reduce((s, h) => s + h.rank, 0));

    const metaOf = (name) => {
      const id = pokeIdByName(name);
      const pm = id ? getPokeRichMeta(id, name) : null;
      return { id, pm };
    };

    const renderRow = (d, r, i) => {
      const { id, pm } = metaOf(r.name);
      const scoreNum = Math.max(0, Math.min(100, parseFloat(r.score) || 0));
      const typesHtml = pm ? (pm.t || []).map((t) => typePillHtml(t)).join("") : "";
      const rarity = pm && pm.c === "legendary" ? `<span class="p2d-rar">传说</span>` : "";
      const hits = overlap.get(r.name) || [];
      const crossHtml = hits.length >= 2
        ? `<span class="p2d-cross" title="同时上榜多个维度">${hits.filter((h) => h.d.key !== d.key).map((h) => `${h.d.title.replace("优先", "")}#${h.rank}`).join(" · ")}</span>`
        : "";
      const daysHtml = r.days15 ? `<span class="p2d-days">R5 需 ${esc(r.days15)}</span>` : "";
      const sprite = id
        ? `<button type="button" class="p2d-sprite" data-qdex-id="${id}" title="查看 ${esc(r.name)} 深度解析"><img src="${getPokeSpriteUrl(id)}" alt="${esc(r.name)}" loading="lazy" onerror="this.style.opacity='0.2'" /></button>`
        : `<span class="p2d-sprite"></span>`;
      const nameHtml = id ? `<button type="button" class="pk-name-link" data-qdex-id="${id}">${esc(r.name)}</button>` : esc(r.name);
      return `
        <div class="p2d-row ${i === 0 ? "is-top" : ""}">
          <span class="p2d-rank">${i + 1}</span>
          ${sprite}
          <div class="p2d-body">
            <div class="p2d-line1">${nameHtml}${rarity}<span class="p2d-types">${typesHtml}</span></div>
            <div class="p2d-note">${esc(r.note)}</div>
            <div class="p2d-tags">${daysHtml}${crossHtml}</div>
          </div>
          <div class="p2d-score">
            <strong>${esc(r.score)}</strong>
            <span class="p2d-bar"><i class="tone-${d.tone}" style="width:${scoreNum}%"></i></span>
          </div>
        </div>`;
    };

    const overlapHtml = multi.length
      ? `<div class="p2d-overlap">
          <span class="p2d-overlap-label">多维重合 · 优先投入</span>
          ${multi
            .map(([name, hits]) => {
              const { id } = metaOf(name);
              return `<button type="button" class="p2d-ov-item" ${id ? `data-qdex-id="${id}"` : ""}>
                ${id ? `<img src="${getPokeSpriteUrl(id)}" alt="" loading="lazy" onerror="this.style.opacity='0.2'" />` : ""}
                <span class="p2d-ov-name">${esc(name)}</span>
                <span class="p2d-ov-hits">${hits.map((h) => `<em class="tone-${h.d.tone}">${h.d.title.replace("优先", "")}#${h.rank}</em>`).join("")}</span>
              </button>`;
            })
            .join("")}
        </div>`
      : "";

    el.innerHTML = `
      <div class="panel" style="padding:16px 18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <strong style="font-size:0.95rem;">二维优先养成矩阵 Top 5（终局 + 资源综合 · 零传说闪光）</strong>
          <span class="tag tag-cobalt">点击立绘查看深度解析</span>
        </div>
        ${overlapHtml}
        <div class="p2d-grid">
          ${dims
            .map(
              (d) => `
            <div class="p2d-col">
              <div class="p2d-col-head tone-${d.tone}">
                <div><strong>${d.title}</strong><span class="p2d-scope">${d.scope}</span></div>
                <span class="p2d-col-tag">${d.tag}</span>
              </div>
              <div class="p2d-desc">${d.desc}</div>
              ${d.rows.map((r, i) => renderRow(d, r, i)).join("")}
            </div>`
            )
            .join("")}
        </div>
        ${
          eb
            ? (() => {
                const renderBenchMon = (rawName, extraBadge = "") => {
                  const n = String(rawName).trim();
                  const id = pokeIdByName(n);
                  const pm = id ? getPokeRichMeta(id, n) : null;
                  const types = pm ? (arceusFormTypes(n) || pm.t || []).map((t) => typePillHtml(t)).join("") : "";
                  const flav = pm ? shortFlavor(pm.tr?.[1]) : "";
                  const owned = id && importedSave?.ownedById?.get(id);
                  const ownHtml = owned ? `<span class="p2d-mon-own">Lv.${owned.maxLevel}${owned.hasShiny ? "★" : ""}</span>` : "";
                  const subLine = extraBadge
                    ? `<span class="p2d-mon-metric">${esc(extraBadge)}</span>`
                    : `<span class="p2d-mon-sub">${flav ? `<b>${esc(flav)}</b>` : ""}${pm?.b ? `<i>种族 ${pm.b}</i>` : ""}</span>`;
                  return `<button type="button" class="p2d-mon-card" ${id ? `data-qdex-id="${id}"` : ""} title="查看 ${esc(n)} 深度解析">
                      ${id ? `<img src="${getPokeSpriteUrl(id)}" alt="${esc(n)}" loading="lazy" onerror="this.style.opacity='0.2'" />` : ""}
                      <span class="p2d-mon-info">
                        <span class="p2d-mon-name">${esc(n)}${ownHtml}</span>
                        <span class="p2d-mon-types">${types}</span>
                        ${subLine}
                      </span>
                    </button>`;
                };

                const shieldItems = eb.worldBoss.shieldTop5.split("·").map((part) => {
                  const m = part.trim().match(/^(.+?)\(([^)]+)\)$/);
                  return m ? { name: m[1].trim(), metric: `R2/R5 ${m[2]}` } : { name: part.trim(), metric: "" };
                });

                const speedMons = eb.worldBoss.speedCapture.replace(/（.*$/, "").split("/").map((x) => x.trim()).filter(Boolean);
                const speedStat = (eb.worldBoss.speedCapture.match(/（(.*)）/) || [])[1] || "";

                const budgetMons = eb.worldBoss.budgetCapture.replace(/（.*$/, "").split("/").map((x) => x.trim()).filter(Boolean);
                const budgetStat = (eb.worldBoss.budgetCapture.match(/（(.*)）/) || [])[1] || "";

                const candyMons = (eb.candyF50 || "").replace(/（.*$/, "").split("/").map((x) => x.trim()).filter(Boolean);
                const candyStat = ((eb.candyF50 || "").match(/（(.*)）/) || [])[1] || "";

                const blocMons = (eb.blocBoss.split("高频王牌：")[1] || "").split("/").map((x) => x.trim()).filter(Boolean);
                const blocStat = eb.blocBoss.split(" · 高频王牌")[0] || "";

                return `<section class="p2d-bench-section">
                  <div class="p2d-bench-head">
                    <div>
                      <strong>终局核心阵容详表</strong>
                      <span class="p2d-scope">从零神兽滚雪球 · 世界首领阿尔宙斯 · 糖果塔 F50 · 宝可方块首领</span>
                    </div>
                    <span class="tag tag-muted">点击任意宝可梦查看深度解析</span>
                  </div>
                  <div class="p2d-bench-grid">
                    ${eb.snowball
                      .map(
                        (s, idx) => `<article class="p2d-bench-card">
                          <div class="p2d-bench-card-head">
                            <div>
                              <span class="p2d-bench-kicker tone-gold">${idx === 0 ? "神兽滚雪球 · 方案 A" : "神兽滚雪球 · 方案 B"}</span>
                              <h4 class="p2d-bench-title">${esc(s.name.replace(/^方案 [AB]（|）$/g, ""))}</h4>
                            </div>
                            <button type="button" class="btn-secondary p2d-jump-btn" data-bench-jump="boss:">神兽配队 ↗</button>
                          </div>
                          <div class="p2d-mon-grid">${s.mons.split("/").map((n) => renderBenchMon(n)).join("")}</div>
                          <div class="p2d-bench-stat">${esc(s.stat)}</div>
                        </article>`
                      )
                      .join("")}
                    <article class="p2d-bench-card">
                      <div class="p2d-bench-card-head">
                        <div>
                          <span class="p2d-bench-kicker tone-red">世界首领 · 阿尔宙斯</span>
                          <h4 class="p2d-bench-title">护盾破盾单宠 Top 5（R2 / R5 伤害）</h4>
                        </div>
                        <button type="button" class="btn-secondary p2d-jump-btn" data-bench-jump="world:shield_r2">护盾 18 人队 ↗</button>
                      </div>
                      <div class="p2d-mon-grid">${shieldItems.map((it) => renderBenchMon(it.name, it.metric)).join("")}</div>
                      <div class="p2d-bench-stat">护盾阶段每天 3 队共 18 宠轮番破盾，优先拉满高单宠输出核心。</div>
                    </article>
                    <article class="p2d-bench-card">
                      <div class="p2d-bench-card-head">
                        <div>
                          <span class="p2d-bench-kicker tone-red">世界首领 · 阿尔宙斯</span>
                          <h4 class="p2d-bench-title">捕获战 · 全格斗速刷 6 人队</h4>
                        </div>
                        <button type="button" class="btn-secondary p2d-jump-btn" data-bench-jump="world:capture_speed">捕获速刷队 ↗</button>
                      </div>
                      <div class="p2d-mon-grid">${speedMons.map((n) => renderBenchMon(n)).join("")}</div>
                      <div class="p2d-bench-stat">${esc(speedStat)}</div>
                    </article>
                    <article class="p2d-bench-card">
                      <div class="p2d-bench-card-head">
                        <div>
                          <span class="p2d-bench-kicker tone-cobalt">世界首领 · 阿尔宙斯</span>
                          <h4 class="p2d-bench-title">捕获战 · 0 宝石幽灵低保 6 人队</h4>
                        </div>
                        <button type="button" class="btn-secondary p2d-jump-btn" data-bench-jump="world:capture_budget">低保捕获队 ↗</button>
                      </div>
                      <div class="p2d-mon-grid">${budgetMons.map((n) => renderBenchMon(n)).join("")}</div>
                      <div class="p2d-bench-stat">${esc(budgetStat)}</div>
                    </article>
                    ${
                      candyMons.length
                        ? `<article class="p2d-bench-card">
                            <div class="p2d-bench-card-head">
                              <div>
                                <span class="p2d-bench-kicker tone-teal">糖果塔 · 每日 25 神奇糖</span>
                                <h4 class="p2d-bench-title">F50 稳保通用 6 人队（免每日换队）</h4>
                              </div>
                              <button type="button" class="btn-secondary p2d-jump-btn" data-bench-jump="candy:">糖果塔配队 ↗</button>
                            </div>
                            <div class="p2d-mon-grid">${candyMons.map((n) => renderBenchMon(n)).join("")}</div>
                            <div class="p2d-bench-stat">${esc(candyStat)}</div>
                          </article>`
                        : ""
                    }
                    <article class="p2d-bench-card is-wide">
                      <div class="p2d-bench-card-head">
                        <div>
                          <span class="p2d-bench-kicker tone-purple">宝可方块首领 · 10 人队 150 秒</span>
                          <h4 class="p2d-bench-title">全 16 首领高频核心王牌（固定 1.1s 普攻 / 12s 大招 · 不吃速度）</h4>
                        </div>
                        <button type="button" class="btn-secondary p2d-jump-btn" data-bench-jump="bloc:universal">方块 10 人队 ↗</button>
                      </div>
                      <div class="p2d-mon-grid is-wide">${blocMons.map((n) => renderBenchMon(n)).join("")}</div>
                      <div class="p2d-bench-stat">${esc(blocStat)}</div>
                    </article>
                  </div>
                </section>`;
              })()
            : ""
        }
      </div>`;
  }
  renderPriority2D();

  // Other Systems
  const sysTabsEl = document.getElementById("sys-tabs");
  const sysDetailEl = document.getElementById("sys-detail");
  let activeSysId = data.otherSystems[0].id;
  function renderSysTabs() {
    sysTabsEl.innerHTML = data.otherSystems
      .map((s) => `<button type="button" class="tab-btn ${s.id === activeSysId ? "is-active" : ""}" data-sys-id="${s.id}">${s.name}</button>`)
      .join("");
  }
  let activeMegaCat = "all";
  let megaSearchQuery = "";

  function renderMegaSystemExtra() {
    const K = window.POKECATCH_KALOS_DATA;
    if (!K) return "";
    const ownedSet = importedSave?.dexOwnedSet || new Set();
    const raidMegas = K.megas.filter((m) => m.isLegendRaid);

    const catCounts = { all: K.megas.length };
    for (const m of K.megas) catCounts[m.cat] = (catCounts[m.cat] || 0) + 1;
    const cats = [
      { key: "all", label: `全部 (${catCounts.all || 0})` },
      { key: "mega_raid", label: `传说团本 (${catCounts.mega_raid || 0})` },
      { key: "wild_drop", label: `野外掉落 (${catCounts.wild_drop || 0})` },
      { key: "weather_boss", label: `天气Mega遭遇 (${catCounts.weather_boss || 0})` },
      { key: "spot", label: `隐藏据点 (${catCounts.spot || 0})` },
      { key: "rank5", label: `满阶奖励 (${catCounts.rank5 || 0})` },
      { key: "underground", label: `地下通道 (${catCounts.underground || 0})` },
      { key: "daycare", label: `培育屋 (${catCounts.daycare || 0})` },
      { key: "tower", label: `对战塔 (${catCounts.tower || 0})` },
      { key: "casino", label: `游乐厅 (${catCounts.casino || 0})` },
      { key: "story", label: `剧情必得 (${catCounts.story || 0})` }
    ];
    const q = megaSearchQuery.trim().toLowerCase();
    const filtered = K.megas.filter((m) => {
      if (activeMegaCat !== "all" && m.cat !== activeMegaCat) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.baseName.toLowerCase().includes(q) ||
        m.stoneName.toLowerCase().includes(q) ||
        m.obtain.toLowerCase().includes(q) ||
        m.types.some((t) => (typeNameMap[t] || t).toLowerCase().includes(q))
      );
    });

    return `
      <div class="subhead" style="margin-top:18px;">8 只传说 Mega 周常团本（精英 I 直接捕获 · 无需进化石）</div>
      <div class="table-wrap" style="margin-bottom:18px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>传说 Mega</th>
              <th>属性 / 种族</th>
              <th>爆发技</th>
              <th>精英 I 推荐阵容（R2非Mega · 直捕）</th>
              <th>精英 V (R5)</th>
              <th>配队</th>
            </tr>
          </thead>
          <tbody>
            ${raidMegas
              .map((m) => {
                const rs = m.raidSim || {};
                const e1List = (rs.e1?.squad || []).map((x) => esc(x.name)).join(" / ");
                return `
                  <tr>
                    <td style="white-space:nowrap;"><strong>${esc(m.name)}</strong></td>
                    <td style="white-space:nowrap;">${m.types.map((t) => typePillHtml(t)).join(" ")} <span class="tag tag-red">${m.bst}</span></td>
                    <td style="white-space:nowrap;">${esc(rs.burstName || "—")}</td>
                    <td style="font-size:12.5px;">${e1List} <span class="tag tag-teal">${rs.e1?.winRate ?? 0}% · ${rs.e1?.avgTurns ?? 0}回</span></td>
                    <td style="white-space:nowrap;"><span class="tag ${(rs.e5?.winRate || 0) >= 80 ? "tag-teal" : "tag-gold"}">${rs.e5?.winRate ?? 0}%</span></td>
                    <td style="white-space:nowrap;"><button type="button" class="btn-ghost" data-kalos-opt-boss="${m.id}" style="padding:3px 8px; font-size:12px;">去配队 →</button></td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>

      <div class="subhead">全 50 只 Mega 种族值与 42 颗 Mega 石精确获取总表</div>
      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; margin-bottom:10px;">
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          ${cats.map((c) => `<button type="button" class="tab-btn ${activeMegaCat === c.key ? "is-active" : ""}" data-mega-cat="${c.key}" style="padding:4px 10px; font-size:12px;">${esc(c.label)}</button>`).join("")}
        </div>
        <input id="kalos-mega-search" type="search" value="${esc(megaSearchQuery)}" placeholder="搜索 Mega 名称 / 属性 / 地点 / 天气..." style="min-width:220px; padding:6px 10px; border-radius:8px; border:1px solid var(--border); background:var(--surface-1); color:var(--text);" />
      </div>
      <div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">
        共匹配 <strong>${filtered.length}</strong> / ${K.megas.length} 只 Mega（按种族值降序；提醒：已升阶 Rank &gt; 0 的宝可梦不可 Mega 进化）。
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>评级</th>
              <th>Mega 宝可梦（基础形态）</th>
              <th>属性</th>
              <th>种族值（增幅）</th>
              <th>六维 (HP/攻/防/特攻/特防/速)</th>
              <th>主力高威技能</th>
              <th>来源分类</th>
              <th>Mega 石 / 精确获取方式</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map((m) => {
                const s = m.stats;
                const tierCls = m.tier === "EX" ? "tag-red" : m.tier === "S+" ? "tag-gold" : m.tier === "S" ? "tag-cobalt" : "tag-muted";
                const ownedBadge = ownedSet.has(m.id) ? `<span class="tag tag-teal" style="margin-left:4px;">已有</span>` : "";
                return `
                  <tr>
                    <td style="white-space:nowrap;"><span class="tag ${tierCls}">${esc(m.tier)}</span></td>
                    <td style="white-space:nowrap;">
                      <strong>${esc(m.name)}</strong>${ownedBadge}
                      <div style="font-size:11.5px; color:var(--text-muted);">原形: #${m.baseId} ${esc(m.baseName)}</div>
                    </td>
                    <td style="white-space:nowrap;">${m.types.map((t) => typePillHtml(t)).join(" ")}</td>
                    <td style="white-space:nowrap;"><strong>${m.bst}</strong> <span style="color:var(--accent-teal, #0d9488); font-size:12px;">(+${m.bstDelta})</span></td>
                    <td style="font-size:12px; white-space:nowrap;">${s.hp}/${s.atk}/${s.def}/${s.spa}/${s.spd}/${s.spe}</td>
                    <td style="font-size:12px;">${m.topMoves.map((mv) => esc(mv)).join(" · ")}</td>
                    <td style="white-space:nowrap;"><span class="tag ${m.isLegendRaid ? "tag-red" : "tag-cobalt"}">${esc(m.catLabel)}</span></td>
                    <td style="font-size:12px; min-width:260px; line-height:1.5;">
                      <strong>${esc(m.stoneName)}</strong>：${esc(m.obtain)}
                      ${m.isLegendRaid ? ` <button type="button" class="btn-ghost" data-kalos-opt-boss="${m.id}" style="padding:2px 6px; font-size:11px; margin-left:4px;">去配队</button>` : ""}
                    </td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>`;
  }

  function renderSysDetail() {
    const sys = data.otherSystems.find((s) => s.id === activeSysId) || data.otherSystems[0];
    sysDetailEl.innerHTML =
      `<div class="sys-cards">${sys.cards.map((c) => `<article class="sys-card"><h3>${c.title}</h3><ul>${c.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></article>`).join("")}</div>` +
      (sys.id === "mega" ? renderMegaSystemExtra() : "");
  }
  sysTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sys-id]");
    if (!btn) return;
    activeSysId = btn.dataset.sysId;
    renderSysTabs();
    renderSysDetail();
  });
  renderSysTabs();
  renderSysDetail();

  // Lightbox
  const lightboxEl = document.getElementById("lightbox");
  const lightboxImgEl = document.getElementById("lightbox-img");
  const lightboxTitleEl = document.getElementById("lightbox-title");
  const zoomLabelEl = document.getElementById("lightbox-zoom-label");
  let zoomWidth = 980;
  function applyZoom() {
    lightboxImgEl.style.width = `${zoomWidth}px`;
    zoomLabelEl.textContent = `${Math.round((zoomWidth / 980) * 100)}%`;
  }
  function openLightbox(src, title) {
    lightboxImgEl.src = src;
    lightboxImgEl.alt = title;
    lightboxTitleEl.textContent = title;
    zoomWidth = Math.min(980, window.innerWidth - 48);
    applyZoom();
    lightboxEl.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeLightbox() {
    lightboxEl.hidden = true;
    document.body.style.overflow = "";
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-lightbox-src]");
    if (t) openLightbox(t.dataset.lightboxSrc, t.dataset.lightboxTitle || "攻略原图");
  });
  document.getElementById("lightbox-zoom-in").addEventListener("click", () => { zoomWidth = Math.min(2200, zoomWidth + 240); applyZoom(); });
  document.getElementById("lightbox-zoom-out").addEventListener("click", () => { zoomWidth = Math.max(420, zoomWidth - 200); applyZoom(); });
  document.getElementById("lightbox-zoom-reset").addEventListener("click", () => { zoomWidth = Math.min(980, window.innerWidth - 48); applyZoom(); });
  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  lightboxEl.addEventListener("click", (e) => { if (e.target === lightboxEl || e.target.id === "lightbox-stage") closeLightbox(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!lightboxEl.hidden) closeLightbox();
      gsResultsEl.hidden = true;
    }
  });

  // =========================================================
  // 7. Pokédex Completion Planner (Reads save.dex #1-#649)
  // =========================================================
  const dexData = window.POKECATCH_DEX_DATA;
  const dexProgressEl = document.getElementById("dex-progress-strip");
  const dexToolbarEl = document.getElementById("dex-toolbar");
  const dexCatTabsEl = document.getElementById("dex-cat-tabs");
  const dexRegFilterEl = document.getElementById("dex-region-filter");
  const dexBodyEl = document.getElementById("dex-planner-body");
  const dexWeatherEl = document.getElementById("dex-weather-rules");
  let activeDexCat = "wild";

  if (dexData && dexWeatherEl) {
    dexWeatherEl.innerHTML = dexData.weatherRules
      .map(
        (w) => `
        <article class="mech-card">
          <h3>${w.weather}</h3>
          <ul>
            <li><strong>增益效果</strong>：${w.boost}</li>
            <li><strong>刷图建议</strong>：${w.tip}</li>
          </ul>
        </article>`
      )
      .join("");
  }

  function getRegionOfId(id) {
    if (id <= 151) return "kanto";
    if (id <= 251) return "johto";
    if (id <= 386) return "hoenn";
    if (id <= 493) return "sinnoh";
    return "unova";
  }

  function renderDexPlanner() {
    if (!dexData || !dexProgressEl || !dexBodyEl) return;

    if (!importedSave) {
      if (dexToolbarEl) dexToolbarEl.hidden = true;
      dexProgressEl.innerHTML = `
        <div class="kpi-box">
          <div class="kpi-label">等待同步存档</div>
          <div class="kpi-val">请先在「总览与存档」一键同步或导入 JSON</div>
        </div>`;
      dexBodyEl.innerHTML = `
        <div class="empty-state">
          同步你的 Poke'Catch 存档后，这里会自动扫描 <strong>#1–#649 全图鉴缺口</strong>，精确告诉你哪些可直接进化/孵蛋白拿，哪些要去什么地图、什么天气、什么时间刷。
          <div style="margin-top: 12px;">
            <button type="button" class="btn btn-primary" data-ws-jump="overview">前往同步存档</button>
          </div>
        </div>`;
      return;
    }

    if (dexToolbarEl) dexToolbarEl.hidden = false;
    const owned = importedSave.dexOwnedSet;
    const pcOwned = importedSave.ownedById;
    let totalCaught = 0;
    const regionCards = dexData.regions.map((r) => {
      const total = r.end - r.start + 1;
      let caught = 0;
      for (let i = r.start; i <= r.end; i++) {
        if (owned.has(i)) caught++;
      }
      totalCaught += caught;
      const done = caught === total;
      return `
        <div class="kpi-box">
          <div class="kpi-label">${r.name} (#${r.start}–${r.end})</div>
          <div class="kpi-val">${caught} / ${total} ${done ? '<span class="tag tag-teal">已全图鉴 ×2闪</span>' : `<span class="tag tag-gold">缺 ${total - caught}</span>`}</div>
        </div>`;
    });

    dexProgressEl.innerHTML =
      `<div class="kpi-box"><div class="kpi-label">全国总进度 (Gen 1–5)</div><div class="kpi-val">${totalCaught} / 649 <span class="tag tag-cobalt">缺 ${649 - totalCaught}</span></div></div>` +
      regionCards.join("");

    const regFilter = dexRegFilterEl.value;
    const missingIds = [];
    for (let i = 1; i <= 649; i++) {
      if (!owned.has(i)) {
        const reg = getRegionOfId(i);
        if (regFilter === "all" || regFilter === reg) missingIds.push(i);
      }
    }

    const buckets = { wild: [], instant: [], special: [], legendary: [] };
    for (const id of missingIds) {
      const meta = dexData.entries[id];
      const reg = getRegionOfId(id);
      const name = meta?.name || getMonName(id);
      if (!meta) {
        buckets.wild.push({ id, name, reg, map: `${reg.toUpperCase()} 对应地区野外 / 进化`, weather: "全天气（建议 Enigma Berry ×3）", time: "全时段" });
        continue;
      }
      if (meta.type === "evo" || meta.type === "breed") {
        const inPc = (meta.from && pcOwned.has(meta.from)) || (meta.altFrom && pcOwned.has(meta.altFrom));
        const inDex = (meta.from && owned.has(meta.from)) || (meta.altFrom && owned.has(meta.altFrom));
        buckets.instant.push({ id, name, reg, ...meta, inPc, needPre: !inPc && !inDex });
      } else if (meta.type === "wild") {
        buckets.wild.push({ id, name, reg, ...meta });
      } else if (meta.type === "quest" || meta.type === "fossil") {
        buckets.special.push({ id, name, reg, ...meta });
      } else {
        buckets.legendary.push({ id, name, reg, ...meta });
      }
    }

    for (const btn of dexCatTabsEl.querySelectorAll("[data-dex-cat]")) {
      const c = btn.dataset.dexCat;
      const labels = {
        wild: `野外刷图路线 (${buckets.wild.length})`,
        instant: `进化 / 孵蛋立得 (${buckets.instant.length})`,
        special: `任务 / 化石 (${buckets.special.length})`,
        legendary: `缺失神兽 / 游走 (${buckets.legendary.length})`
      };
      btn.textContent = labels[c];
    }

    if (!missingIds.length) {
      dexBodyEl.innerHTML = `<div class="save-note">当前所选地区图鉴已全部集齐（100%），该地区已解锁 <strong>野外闪光 ×2</strong>！</div>`;
      return;
    }

    const list = buckets[activeDexCat] || [];
    if (!list.length) {
      dexBodyEl.innerHTML = `<div class="empty-state">当前分类下没有缺失条目，请切换上方其他分类标签查看剩余缺口。</div>`;
      return;
    }

    if (activeDexCat === "wild") {
      const byMap = new Map();
      for (const item of list) {
        const key = item.map;
        if (!byMap.has(key)) byMap.set(key, { map: item.map, reg: item.reg, weather: item.weather, time: item.time, mons: [] });
        byMap.get(key).mons.push(item);
      }
      const mapRows = [...byMap.values()];
      dexBodyEl.innerHTML = `
        <p class="region-summary">按地图聚合：你只需要蹲点以下 <strong>${mapRows.length} 个地图</strong>，刷图时吃 <strong>Enigma Berry (未捕获 ×3)</strong>，稀有种再叠 <strong>Nanab Berry (×2)</strong>。</p>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>目标地图</th><th>推荐天气</th><th>推荐时间段</th><th>可刷缺失物种</th></tr>
            </thead>
            <tbody>
              ${mapRows
                .map(
                  (r) => `
                <tr>
                  <td class="dex-map-cell">${r.map}</td>
                  <td class="dex-wrap-cell">${r.weather}</td>
                  <td class="dex-wrap-cell">${r.time}</td>
                  <td><div class="lineup-cell">${r.mons.map((m) => `<span class="lineup-badge">#${m.id} ${m.name}</span>`).join("")}</div></td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
    } else if (activeDexCat === "instant") {
      const readyInPc = list.filter((x) => x.inPc);
      const others = list.filter((x) => !x.inPc);
      dexBodyEl.innerHTML = `
        <p class="region-summary">其中 <strong>${readyInPc.length} 只</strong>你仓库中现在就有前置/亲代宝可梦，<strong>不用刷任何地图</strong>，直接喂糖进化或放培育屋 + 百变怪孵蛋即可点亮！</p>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>编号</th><th>缺失图鉴</th><th>状态</th><th>具体获取方式</th></tr>
            </thead>
            <tbody>
              ${[...readyInPc, ...others]
                .map((m) => {
                  const badge = m.inPc
                    ? `<span class="tag tag-teal">仓库立即可做</span>`
                    : m.needPre
                    ? `<span class="tag tag-muted">需先抓前置</span>`
                    : `<span class="tag tag-gold">图鉴已有/需补前置</span>`;
                  return `
                    <tr>
                      <td class="boss-id">#${m.id}</td>
                      <td class="boss-name">${m.name}</td>
                      <td>${badge}</td>
                      <td class="dex-wrap-cell" style="max-width: none;">${m.method}</td>
                    </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>`;
    } else if (activeDexCat === "special") {
      dexBodyEl.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>编号</th><th>宝可梦</th><th>途径</th><th>完整获取流程 / 地点与条件</th></tr>
            </thead>
            <tbody>
              ${list
                .map((m) => {
                  let progHtml = "";
                  if (importedSave && Array.isArray(m.reqGhostIds) && m.reqGhostIds.length) {
                    const missingGhosts = m.reqGhostIds.filter((gid) => !importedSave.dexOwnedSet.has(gid));
                    const ownedCnt = m.reqGhostIds.length - missingGhosts.length;
                    const soulCnt = Number(importedSave.items?.soul || 0);
                    const gTag = missingGhosts.length === 0 ? "tag-teal" : "tag-gold";
                    const sTag = soulCnt >= 108 ? "tag-teal" : "tag-cobalt";
                    const missNames = missingGhosts.length
                      ? ` · 还差：${missingGhosts.map((gid) => getMonName(gid)).join("、")}`
                      : " · 已集齐";
                    progHtml = `<div style="margin:6px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:0.78rem;">
                      <span class="tag ${gTag}">幽灵系图鉴 ${ownedCnt}/${m.reqGhostIds.length}</span>
                      <span class="tag ${sTag}">灵魂道具 ${soulCnt}/108</span>
                      <span style="color:var(--ink-soft);">${esc(missNames.replace(/^ · /, ""))}</span>
                    </div>`;
                  }
                  const stepsHtml = Array.isArray(m.steps) && m.steps.length
                    ? `<ol style="margin:6px 0 0;padding-left:18px;font-size:0.81rem;line-height:1.58;color:var(--ink-soft);">${m.steps
                        .map((st) => `<li style="margin-bottom:3px;">${esc(st.replace(/^[①②③④⑤]\s*/, ""))}</li>`)
                        .join("")}</ol>`
                    : "";
                  return `
                <tr>
                  <td class="boss-id">#${m.id}</td>
                  <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(m.name)}</button></td>
                  <td><span class="tag tag-gold">${m.type === "quest" ? "地区任务" : "化石复活"}</span></td>
                  <td class="dex-wrap-cell" style="max-width: none;">
                    <div><strong>${esc(m.map)}</strong> ｜ 天气：${esc(m.weather)} ｜ ${esc(m.time)}</div>
                    ${progHtml}
                    ${stepsHtml}
                  </td>
                </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>`;
    } else {
      dexBodyEl.innerHTML = `
        <p class="region-summary">注意：神兽挑战区与游走神兽（4% 捕率 / 停留 15 分钟）仅在<strong>在线活跃</strong>时生效，离线挂机不会触发。</p>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>编号</th><th>缺失神兽 / 幻之</th><th>类型</th><th>地点与挑战时机</th><th>快捷配队</th></tr>
            </thead>
            <tbody>
              ${list
                .map((m) => {
                  const hasProfile = data.bossProfiles.some((b) => b.id === m.id);
                  const btnHtml = hasProfile
                    ? `<button type="button" class="btn btn-secondary" style="min-height: 30px; padding: 3px 10px; font-size: 0.8rem;" data-opt-boss-jump="${m.id}">算 6 人队</button>`
                    : `<span class="tag tag-muted">—</span>`;
                  return `
                    <tr>
                      <td class="boss-id">#${m.id}</td>
                      <td class="boss-name">${m.name}</td>
                      <td><span class="tag ${m.type === "roam" ? "tag-gold" : "tag-red"}">${m.type === "roam" ? "游走神兽" : "固定挑战"}</span></td>
                      <td class="dex-wrap-cell" style="max-width: none;"><strong>${m.map}</strong> ｜ ${m.time}</td>
                      <td>${btnHtml}</td>
                    </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>`;
    }
  }

  if (dexCatTabsEl) {
    dexCatTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dex-cat]");
      if (!btn) return;
      activeDexCat = btn.dataset.dexCat;
      for (const b of dexCatTabsEl.querySelectorAll("[data-dex-cat]")) {
        b.classList.toggle("is-active", b.dataset.dexCat === activeDexCat);
      }
      renderDexPlanner();
    });
  }
  if (dexRegFilterEl) {
    dexRegFilterEl.addEventListener("change", renderDexPlanner);
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-opt-boss-jump]");
    if (!btn) return;
    activeOptMode = "boss";
    syncOptModeButtons();
    populateOptTargets();
    optTargetEl.value = btn.dataset.optBossJump;
    renderOptimizer();
    switchWorkspace("optimizer");
  });
  renderDexPlanner();

  // =========================================================
  // 13. Legendary Puzzles, Unlocks & Hidden Secrets
  // =========================================================
  const secretsData = window.POKECATCH_SECRETS_DATA;
  const secretsDoorsEl = document.getElementById("secrets-doors-grid");
  const secretsSearchEl = document.getElementById("secrets-search");
  const secretsRegionEl = document.getElementById("secrets-region-filter");
  const secretsUnlocksBodyEl = document.getElementById("secrets-unlocks-body");
  const secretsHiddenEl = document.getElementById("secrets-hidden-grid");

  function renderSecrets() {
    if (!secretsData || !secretsDoorsEl || !secretsUnlocksBodyEl || !secretsHiddenEl) return;

    // 1. Six Stone Door Puzzles
    secretsDoorsEl.innerHTML = (secretsData.doors || [])
      .map((d) => {
        const doorOpened = Boolean(importedSave?.zoneDoors?.[d.doorKey]);
        const bossCaught = Boolean(importedSave?.dexOwnedSet?.has(d.bossId));
        let statusHtml = `<span class="tag">${esc(d.region)}</span>`;
        if (importedSave) {
          statusHtml = doorOpened
            ? `<span class="tag owned">已开门${bossCaught ? " · 已捕获" : ""}</span>`
            : `<span class="tag missing">未开门</span>`;
        }
        return `
          <article class="mech-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
              <h3 style="margin:0;">${esc(d.name)}</h3>
              ${statusHtml}
            </div>
            <ul>
              <li><strong>地点：</strong>${esc(d.location)}</li>
              <li><strong>密文：</strong><code>${esc(d.cipher)}</code></li>
              <li><strong>前置：</strong>${esc(d.prereq)}</li>
              <li><strong>解法：</strong>${esc(d.answer)}</li>
            </ul>
          </article>
        `;
      })
      .join("");

    // 2. Legendary & Special Form Unlocks Table
    const q = (secretsSearchEl?.value || "").trim().toLowerCase();
    const reg = secretsRegionEl?.value || "all";
    const rows = (secretsData.legendaryUnlocks || []).filter((item) => {
      if (reg !== "all" && item.region !== reg) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.zone.toLowerCase().includes(q) ||
        item.condition.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q)
      );
    });

    secretsUnlocksBodyEl.innerHTML = rows.length
      ? rows
          .map((item) => {
            let statusCell = `<span class="tag">待同步</span>`;
            if (importedSave) {
              const owned = importedSave.dexOwnedSet.has(item.id);
              statusCell = owned
                ? `<span class="tag owned">已捕获</span>`
                : `<span class="tag missing">未捕获</span>`;
            }
            return `
              <tr>
                <td><span class="tag">${esc(item.region)}</span></td>
                <td><strong>${esc(item.name)}</strong> <span style="color:var(--ink-soft);font-size:0.82rem;">#${item.id}</span></td>
                <td>${statusCell}</td>
                <td class="dex-map-cell">${esc(item.zone)}</td>
                <td class="dex-wrap-cell">${esc(item.condition)}</td>
              </tr>
            `;
          })
          .join("")
      : `<tr><td colspan="5" style="text-align:center;color:var(--ink-soft);padding:20px;">未匹配到相关神兽或形态解锁条目</td></tr>`;

    // 3. Hidden Secrets & Quests
    secretsHiddenEl.innerHTML = (secretsData.hiddenSecrets || [])
      .map(
        (h) => `
          <article class="mech-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
              <h3 style="margin:0;">${esc(h.title)}</h3>
              <span class="tag">${esc(h.region)}</span>
            </div>
            <p style="margin:0;color:var(--ink-soft);font-size:0.88rem;line-height:1.58;">${esc(h.detail)}</p>
          </article>
        `
      )
      .join("");
  }

  if (secretsSearchEl) secretsSearchEl.addEventListener("input", renderSecrets);
  if (secretsRegionEl) secretsRegionEl.addEventListener("change", renderSecrets);
  renderSecrets();

  // =========================================================
  // 14. Snowball Route (11 Waves -> 53+7 Legendaries) & 12-Week Growth Gates
  // =========================================================
  const sbPlanTabsEl = document.getElementById("snowball-plan-tabs");
  const sbWaveFilterEl = document.getElementById("snowball-wave-filter");
  const sbSummaryEl = document.getElementById("snowball-summary");
  const sbTableBodyEl = document.getElementById("snowball-table-body");
  let activeSbPlan = "planA";

  function renderSnowball() {
    const SB = window.POKECATCH_EDISON_EXTRA?.snowball?.[activeSbPlan];
    if (!SB || !sbTableBodyEl) return;
    if (sbWaveFilterEl && sbWaveFilterEl.options.length <= 1) {
      const waves = [...new Set(SB.main.map((s) => s.wave))].sort((a, b) => a - b);
      sbWaveFilterEl.innerHTML =
        `<option value="all">全部 11 波 (53 只) + 7 特殊形态</option>` +
        waves.map((w) => `<option value="w${w}">第 ${w} 波</option>`).join("") +
        `<option value="special">7 只特殊形态终验</option>`;
    }
    const wf = sbWaveFilterEl?.value || "all";
    const startersHtml = SB.starters
      .map((s) => {
        const own = importedSave?.ownedById?.get(s.id);
        return `<span class="tag ${own ? "tag-teal" : "tag-gold"}" style="margin-right:4px;">${esc(s.name)}${own ? ` Lv.${own.maxLevel}` : ""}</span>`;
      })
      .join("");
    if (sbSummaryEl) {
      sbSummaryEl.innerHTML = `
        <div class="opt-kpi-row" style="margin-bottom:12px;">
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">${esc(SB.label)} · 起步 4 只裸 R0</div>
            <div class="opt-kpi-val" style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;">${startersHtml}</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">主线 11 波（53 只神兽）</div>
            <div class="opt-kpi-val"><span class="tag tag-teal">最低单步胜率 ${SB.minWr}%</span></div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">7 只特殊形态终验</div>
            <div class="opt-kpi-val"><span class="tag tag-gold">全员 100% 稳过</span></div>
          </div>
        </div>`;
    }
    const rows = [];
    if (wf === "all" || wf.startsWith("w")) {
      const targetWave = wf.startsWith("w") ? Number(wf.slice(1)) : null;
      for (const s of SB.main) {
        if (targetWave && s.wave !== targetWave) continue;
        rows.push({ badge: `第 ${s.wave} 波`, ...s });
      }
    }
    if (wf === "all" || wf === "special") {
      for (const s of SB.special) {
        rows.push({ badge: "特殊形态", ...s });
      }
    }
    sbTableBodyEl.innerHTML = rows
      .map((r) => {
        const caught = importedSave?.dexOwnedSet?.has(baseSpeciesId(r.id));
        const statusBadge = importedSave
          ? `<span class="tag ${caught ? "tag-teal" : "tag-red"}">${caught ? "已捕获" : "待收服"}</span>`
          : `<span class="tag tag-muted">裸R0</span>`;
        const teamHtml = r.names
          .map((nm, i) => `<span class="tag ${importedSave?.ownedById?.get(r.ids[i]) ? "tag-teal" : "tag-muted"}" style="margin:1px 3px 1px 0;">${esc(nm)}</span>`)
          .join("");
        return `<tr>
          <td><span class="tag ${r.badge === "特殊形态" ? "tag-gold" : "tag-cobalt"}">${r.badge}</span></td>
          <td class="boss-name"><strong>${esc(r.name)}</strong></td>
          <td>${statusBadge}</td>
          <td class="dex-wrap-cell">${teamHtml}</td>
          <td><span class="tag ${r.wr >= 90 ? "tag-teal" : "tag-gold"}">${r.wr}%</span> <span style="font-size:0.76rem;color:var(--ink-soft);">均 ${r.turns} 回</span></td>
        </tr>`;
      })
      .join("");
  }

  if (sbPlanTabsEl) {
    sbPlanTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sb-plan]");
      if (!btn) return;
      activeSbPlan = btn.dataset.sbPlan;
      for (const b of sbPlanTabsEl.querySelectorAll("[data-sb-plan]")) {
        b.classList.toggle("is-active", b.dataset.sbPlan === activeSbPlan);
      }
      renderSnowball();
    });
  }
  if (sbWaveFilterEl) sbWaveFilterEl.addEventListener("change", renderSnowball);
  renderSnowball();

  function renderGrowthRoute() {
    const kpiWrap = document.getElementById("growth-kpi-wrap");
    const gatesBody = document.getElementById("growth-gates-body");
    const gates = window.POKECATCH_EDISON_EXTRA?.growthGates || [];
    if (kpiWrap) {
      kpiWrap.innerHTML = `
        <div class="opt-kpi-row">
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">12 周地下真实日碎片</div>
            <div class="opt-kpi-val"><span class="tag tag-teal">205 → 879.5 (4.29×)</span></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">最高 452 层 · 总耗 596 宝石 · 沉没仅 33 颗</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">宝可方块首领稳 R5</div>
            <div class="opt-kpi-val"><span class="tag tag-gold">5/16 → 16/16 全稳</span></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">第 8 周（第 53.1 天）达成全满彩虹</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">糖果工厂日均经验</div>
            <div class="opt-kpi-val"><strong>8,926 万</strong> / 日</div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">F50 拿满 25 神奇糖 · 整十层双倍特大糖</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">对战塔 12 周跃迁</div>
            <div class="opt-kpi-val">86.7 层 → <strong>170.3 层</strong></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">BP 收益 1,133 → 3,797 · 5 轨道库存零泄漏</div>
          </div>
        </div>`;
    }
    if (gatesBody && gates.length) {
      gatesBody.innerHTML = gates
        .map((g, idx) => {
          const teamHtml = g.names
            .map((nm, i) => `<span class="tag ${importedSave?.ownedById?.get(g.ids[i]) ? "tag-teal" : "tag-muted"}" style="margin:1px 3px 1px 0;">${esc(nm)}</span>`)
            .join("");
          return `<tr>
            <td class="boss-name"><span class="tag tag-cobalt">#${idx + 1}</span> <strong>${esc(g.name)}</strong></td>
            <td>${esc(g.foe)}</td>
            <td><span class="tag ${g.wr >= 80 ? "tag-teal" : g.wr >= 20 ? "tag-gold" : "tag-red"}">${g.wr}% (${g.wins}/${g.trials})</span></td>
            <td class="dex-wrap-cell" style="font-size:0.8rem;">${esc(g.summary || "裸面板 R0")}</td>
            <td class="dex-wrap-cell">${teamHtml}</td>
          </tr>`;
        })
        .join("");
    }
  }
  renderGrowthRoute();

  function renderFarmingAndCasino() {
    const el = document.getElementById("farming-content");
    const EX = window.POKECATCH_EDISON_EXTRA;
    if (!el || !EX?.farming || !EX?.casino) return;
    const fm = EX.farming;
    const cs = EX.casino;
    el.innerHTML = `
      <div class="panel">
        <div class="subhead" style="margin-top:0;">1. 挂机刷钱 / 靛莓果 / 花岩怪灵魂推荐地图</div>
        <div class="region-summary" style="margin-bottom:12px;">
          <ul class="ed-bullets">
            <li><strong>训练师金钱公式</strong>：<code>${esc(fm.formula)}</code></li>
            <li><strong>跨区衰减</strong>：落后 1/2/3+ 地区收益乘 <code>0.75 / 0.60 / 0.50×</code>，优先最新已通高收益章节挂机</li>
          </ul>
        </div>
        <div class="table-wrap" style="margin-bottom:14px;">
          <table class="data-table">
            <thead><tr><th>纯刷钱最高地图</th><th>练度</th><th>在线含卖货 / 小时</th><th>离线含卖货 / 小时</th></tr></thead>
            <tbody>${fm.money.map((r) => `<tr><td class="boss-name">${esc(r.map)}</td><td><span class="tag tag-muted">${esc(r.tier)}</span></td><td><strong>${esc(r.online)}</strong></td><td>${esc(r.offline)}</td></tr>`).join("")}</tbody>
          </table>
        </div>
        <div class="table-wrap" style="margin-bottom:14px;">
          <table class="data-table">
            <thead><tr><th>靛莓果（Belue Berry）速刷地图</th><th>练度</th><th>城镇触发率</th><th>在线 / 小时</th><th>离线 8h</th></tr></thead>
            <tbody>${fm.belue.map((r) => `<tr><td class="boss-name">${esc(r.map)}</td><td><span class="tag tag-muted">${esc(r.tier)}</span></td><td>${esc(r.rate)}</td><td><strong>${esc(r.online)}</strong></td><td><span class="tag tag-teal">${esc(r.off8h)}</span></td></tr>`).join("")}</tbody>
          </table>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>花岩怪 108 灵魂速刷（夜间幽灵）</th><th>幽灵分布</th><th>在线 / 小时</th><th>凑齐 108 颗</th><th>离线 8h</th></tr></thead>
            <tbody>${fm.souls.map((r) => `<tr><td class="boss-name">${esc(r.map)}</td><td class="dex-wrap-cell" style="font-size:0.78rem;">${esc(r.note)}</td><td><strong>${esc(r.online)}</strong></td><td><span class="tag tag-gold">${esc(r.h108)}</span></td><td>${esc(r.off8h)}</td></tr>`).join("")}</tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="subhead" style="margin-top:0;">2. 游戏城老虎机数学期望与各地区奖品总成本</div>
        <div class="opt-kpi-row" style="margin-bottom:12px;">
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">单次旋转期望（1× 5线）</div>
            <div class="opt-kpi-val"><span class="tag tag-teal">${cs.ev} 币 / 次</span></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">中奖率 ${cs.hitRate}% · 柏青哥：${esc(cs.pachinkoUnlock)}</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">单币折合期望成本</div>
            <div class="opt-kpi-val"><strong>${cs.goldPerCoin.toLocaleString("zh-CN")} 金币 / 币</strong></div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">每 100 万金币期望产币</div>
            <div class="opt-kpi-val"><span class="tag tag-gold">${cs.coinsPer1M.toLocaleString("zh-CN")} 币</span></div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">搬空全 ${cs.casinos.length} 地区游戏城</div>
            <div class="opt-kpi-val">${cs.casinos.reduce((s, c) => s + (c.totalCoins || 0), 0).toLocaleString("zh-CN")} 币</div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>地区 / 游戏城</th><th>解锁徽章</th><th>总代币</th><th>预估金币</th><th>核心奖品</th></tr></thead>
            <tbody>${cs.casinos.map((c) => `<tr><td class="boss-name"><strong>${esc(c.region)}</strong> · ${esc(c.name)}</td><td>${esc(c.badge)}</td><td><strong>${c.totalCoins.toLocaleString("zh-CN")}</strong></td><td>${Math.round(c.totalGold / 10000).toLocaleString("zh-CN")} 万</td><td class="dex-wrap-cell">${c.topPrizes.map((p) => `<span class="tag tag-muted" style="margin:1px 3px 1px 0;">${esc(p)}</span>`).join("")}</td></tr>`).join("")}</tbody>
          </table>
        </div>
      </div>`;
  }
  renderFarmingAndCasino();

  const ttTabsEl = document.getElementById("type-tiers-tabs");
  const ttGridEl = document.getElementById("type-tiers-grid");
  let activeTypeTier = "fire";

  function renderTypeTiers() {
    const TT = window.POKECATCH_EDISON_EXTRA?.typeTiers;
    if (!TT || !ttTabsEl || !ttGridEl) return;
    ttTabsEl.innerHTML = data.types
      .map((t) => `<button type="button" class="tab-btn ${t.id === activeTypeTier ? "is-active" : ""}" data-tt-type="${t.id}">${t.name}</button>`)
      .join("");
    const list = TT[activeTypeTier] || [];
    ttGridEl.innerHTML = list
      .map((m, i) => {
        const own = importedSave?.ownedById?.get(m.id);
        return renderRichPokeCard({
          id: m.id,
          name: m.name,
          slotLabel: `#${i + 1}`,
          slotTone: i === 0 ? "is-gold" : "",
          badgeHtml: `${own ? `<span class="tag tag-teal">已有 Lv.${own.maxLevel}</span>` : ""}<span class="tag ${m.leg ? "tag-red" : "tag-muted"}">${m.leg ? "传说" : "常规/平民"}</span>`,
          reason: `场均输出 DPR ${m.dpr} · 均存活 ${m.surv} 回合`,
          metaLeft: `裸 R0 综合战力 <strong>${m.power.toLocaleString("zh-CN")}</strong>`,
          metaRight: `${typeNameMap[activeTypeTier] || activeTypeTier}系 Top ${i + 1}`
        });
      })
      .join("");
  }
  if (ttTabsEl) {
    ttTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tt-type]");
      if (!btn) return;
      activeTypeTier = btn.dataset.ttType;
      renderTypeTiers();
    });
  }
  renderTypeTiers();

  let activeTastePool = "legend";
  function renderTastePrioritySection() {
    const sec = document.getElementById("gems-taste-section");
    const TP = window.POKECATCH_EDISON_EXTRA?.tastePriority;
    if (!sec || !TP) return;
    const list = activeTastePool === "legend" ? TP.legendTop : TP.nonLegendTop;
    const flavorGuide = [
      ["🔴 辣（红方块）", "物攻 +20%", "物理输出手首选，红蓝方块互不抢库存"],
      ["🔵 涩（蓝方块）", "特攻 +20%", "特殊输出手首选，与红方块独立消耗"],
      ["🩷 甜（粉方块）", "速度 +20%", "先手抢回合备选，方块首领完全不吃速度"],
      ["🟢 苦（绿方块）", "特防 +20%", "特耐前排/长线续航备选"],
      ["🟡 酸（黄方块）", "物防 +20%", "物耐前排/反伤坦位备选"]
    ];
    sec.innerHTML = `
      <div class="subhead" style="margin-top:0;">口味与能量方块养成优先榜（主口味 + 避坑口味 + 喂满建议）</div>
      <p class="region-summary" style="margin-bottom:12px;">${esc(TP.stepsNote || "用彩虹方块洗出「喜欢主攻 +10% / 嫌弃废攻 -20%」即得起步收益，再喂单色方块补满 16 颗（+20%）；红（辣·物攻）与蓝（涩·特攻）互不抢库存。")}</p>
      <div class="flavor-guide-grid">
        ${flavorGuide.map(([t, b, d]) => `<div class="flavor-guide-card"><strong>${t}</strong><span style="color:var(--accent-ink);font-weight:700;">${b}</span><span>${d}</span></div>`).join("")}
      </div>
      <div class="tabs" id="taste-pool-tabs" role="tablist" aria-label="口味优先池">
        <button type="button" class="tab-btn ${activeTastePool === "legend" ? "is-active" : ""}" data-taste-pool="legend">传说口味优先 Top 15</button>
        <button type="button" class="tab-btn ${activeTastePool === "nonleg" ? "is-active" : ""}" data-taste-pool="nonleg">非传说口味优先 Top 20</button>
      </div>
      <div class="opt-squad-grid">
        ${list
          .map((item) => {
            const own = importedSave?.ownedById?.get(item.id);
            const tierCls = item.tier === "S+" ? "tag-red" : item.tier === "S" ? "tag-gold" : item.tier === "A" ? "tag-cobalt" : "tag-muted";
            const slotTone = item.tier === "S+" ? "is-red" : item.tier === "S" ? "is-gold" : "";
            return renderRichPokeCard({
              id: item.id,
              name: item.name,
              slotLabel: `#${item.rank}`,
              slotTone,
              badgeHtml: `<span class="tag ${tierCls}">${esc(item.tier)} · ${item.score}分</span>${own ? `<span class="tag tag-teal">已有 Lv.${own.maxLevel}</span>` : ""}`,
              flavorOverride: item.main,
              reason: (item.scenes || []).join(" · "),
              metaLeft: `<strong>${esc(item.target)}</strong>`,
              metaRight: esc(item.role)
            });
          })
          .join("")}
      </div>`;
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-taste-pool]");
    if (!btn) return;
    activeTastePool = btn.dataset.tastePool;
    renderTastePrioritySection();
  });
  renderTastePrioritySection();

  /* =========================================================
     DELEGATED HANDLERS FOR KALOS / MEGA FILTERS & OPTIMIZER JUMPS
     ========================================================= */
  function jumpToOptimizerTarget(mode, targetId) {
    if (typeof switchWorkspace === "function") switchWorkspace("optimizer", null, false);
    const modeBtn = document.querySelector(`[data-opt-mode="${mode}"]`);
    if (modeBtn) modeBtn.click();
    if (optTargetEl) {
      optTargetEl.value = String(targetId);
      optTargetEl.dispatchEvent(new Event("change"));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.addEventListener("click", (e) => {
    const mCat = e.target.closest("[data-mega-cat]");
    if (mCat) {
      activeMegaCat = mCat.dataset.megaCat;
      renderSysDetail();
      return;
    }
    const bossJump = e.target.closest("[data-kalos-opt-boss]");
    if (bossJump) {
      jumpToOptimizerTarget("boss", bossJump.dataset.kalosOptBoss);
      return;
    }
    const lgJump = e.target.closest("[data-kalos-opt-league]");
    if (lgJump) {
      jumpToOptimizerTarget("league", lgJump.dataset.kalosOptLeague);
      return;
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target && e.target.id === "kalos-mega-search") {
      megaSearchQuery = e.target.value;
      const selStart = e.target.selectionStart;
      renderSysDetail();
      const el = document.getElementById("kalos-mega-search");
      if (el) {
        el.focus();
        try { el.setSelectionRange(selStart, selStart); } catch (_) {}
      }
    }
  });

  // Restore cached save & initial route
  try {
    const cachedSave = localStorage.getItem(CACHE_SAVE_KEY);
    if (cachedSave) {
      const cachedMetaRaw = localStorage.getItem(CACHE_META_KEY);
      applySaveText(cachedSave, cachedMetaRaw ? JSON.parse(cachedMetaRaw) : { source: "file" }, true, false);
    }
  } catch (_) {}

  applyHashRoute();

  if (window.opener) {
    try {
      window.opener.postMessage({ type: "pokecatch-guide-ready" }, "*");
    } catch (_) {}
  }
})();

