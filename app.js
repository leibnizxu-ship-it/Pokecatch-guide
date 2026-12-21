(function () {
  const data = window.POKECATCH_GUIDE_DATA;
  if (!data) return;

  const model = window.POKECATCH_MODEL;
  let importedSave = null;
  const typeNameMap = Object.fromEntries(data.types.map((t) => [t.id, t.name]));

  const megaRoster = window.GuideModels.megaRoster().map(m => ({ ...m, name:getMonName(m.id) }));
  data.optimizerRoster.push(...megaRoster);
  for (const m of megaRoster) {
    const [hp, atk, def, spa, spd, spe] = m.base;
    data.baseStatsList.push({ id:m.id, name:m.name, tier:m.tier, types:m.types.map(t=>typeNameMap[t]),
      hp, atk, def, spa, spd, spe, bst:hp+atk+def+spa+spd+spe,
      taste:atk >= spa ? "辣（物攻）" : "涩（特攻）",
      role:`Mega · ${getMonName(baseSpeciesId(m.id))} · #${m.id} · ${m.moves[0][3]}` });
  }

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
  const shinySubTabs = [...document.querySelectorAll("#shiny-sub-tabs [data-shiny-sub]")];
  const predictSubTabs = [...document.querySelectorAll("#predict-sub-tabs [data-predict-sub]")];
  const shinyFrameEl = document.getElementById("shiny-viewer-frame");
  const predictFrameEl = document.getElementById("predict-viewer-frame");
  const shinyStandaloneEl = document.getElementById("shiny-open-standalone");
  const predictStandaloneEl = document.getElementById("predict-open-standalone");

  const VIEWER_SHINY_URLS = {
    wild: "viewer/路闪与捕捉.html",
    egg: "viewer/蛋闪.html"
  };
  const VIEWER_PREDICT_URLS = {
    slot: "viewer/老虎机.html",
    trade: "viewer/交易预测.html",
    taste: "viewer/口味王.html"
  };
  let activeShinySub = "wild";
  let activePredictSub = "slot";

  function getViewerTargetOrigin() {
    return window.location.origin === "null" ? "*" : window.location.origin;
  }

  function getCachedSaveRaw() {
    if (lastAppliedSig) return lastAppliedSig;
    try {
      return localStorage.getItem(CACHE_SAVE_KEY) || "";
    } catch (_) {
      return "";
    }
  }

  function syncSaveToViewerFrame(frame) {
    if (!frame || !frame.contentWindow) return;
    const raw = getCachedSaveRaw();
    const targetOrigin = getViewerTargetOrigin();
    try {
      if (raw) {
        frame.contentWindow.postMessage({ type: "pokecatch-save-sync", raw }, targetOrigin);
      } else {
        frame.contentWindow.postMessage({ type: "pokecatch-save-clear" }, targetOrigin);
      }
    } catch (_) {}
  }

  function syncAllViewerFrames() {
    for (const frame of [shinyFrameEl, predictFrameEl]) {
      if (!frame) continue;
      if (frame.dataset.viewerLoaded === "1" || frame.getAttribute("src")) {
        syncSaveToViewerFrame(frame);
      }
    }
    if (window.PokecatchOfflinePredictor && typeof window.PokecatchOfflinePredictor.syncSave === "function") {
      window.PokecatchOfflinePredictor.syncSave(getCachedSaveRaw());
    }
  }

  function switchViewerSub(frame, standaloneEl, tabs, urlMap, dataKey, subId) {
    const resolved = Object.hasOwn(urlMap, subId) ? subId : Object.keys(urlMap)[0];
    const targetUrl = urlMap[resolved];
    for (const btn of tabs) {
      btn.classList.toggle("is-active", btn.dataset[dataKey] === resolved);
    }
    if (standaloneEl && targetUrl) {
      standaloneEl.setAttribute("href", targetUrl);
    }
    if (frame && targetUrl) {
      const currentSrc = frame.getAttribute("src") || "";
      if (currentSrc !== targetUrl) {
        frame.dataset.viewerLoaded = "0";
        frame.setAttribute("src", targetUrl);
      } else {
        syncSaveToViewerFrame(frame);
      }
    }
    return resolved;
  }

  function switchShinySub(subId) {
    activeShinySub = switchViewerSub(shinyFrameEl, shinyStandaloneEl, shinySubTabs, VIEWER_SHINY_URLS, "shinySub", subId);
  }

  function switchPredictSub(subId) {
    activePredictSub = switchViewerSub(predictFrameEl, predictStandaloneEl, predictSubTabs, VIEWER_PREDICT_URLS, "predictSub", subId);
  }

  for (const frame of [shinyFrameEl, predictFrameEl]) {
    if (!frame) continue;
    frame.addEventListener("load", () => {
      frame.dataset.viewerLoaded = "1";
      syncSaveToViewerFrame(frame);
    });
  }

  const CANONICAL_CAVE_IDS = new Set(["flooded", "volcanic", "crystal", "shadowy", "ancient", "tunnels"]);
  const OPT_MODES = new Set(["boss", "cave", "candy", "world", "bloc", "league"]);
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
    mega: ["guides", "systems", "mega"],
    "main-story": ["guides", "main"],
    cave: ["optimizer", "cave"],
    legendary: ["optimizer", "boss"],
    candy: ["optimizer", "candy"],
    elite: ["optimizer", "league"],
    "elite-teams": ["optimizer", "league"],
    secrets: ["guides", "secrets"],
    snowball: ["guides", "snowball"],
    growth: ["guides", "growth"],
    farming: ["guides", "farming"],
    casino: ["guides", "farming"],
    "world-boss": ["optimizer", "world"],
    "bloc-boss": ["optimizer", "bloc"],
    calc: ["guides", "systems"],
    "type-chart": ["guides", "systems"],
    "stats-mechanics": ["guides", "systems"],
    systems: ["guides", "systems"],
    "other-systems": ["guides", "systems"],
    shiny: ["shiny", "wild"],
    wild: ["shiny", "wild"],
    egg: ["shiny", "egg"],
    predict: ["predict", "slot"],
    slot: ["predict", "slot"],
    trade: ["predict", "trade"],
    "taste-predict": ["predict", "taste"],
    offline: ["offline"],
    "offline-predict": ["offline"]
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

  function switchWorkspace(wsId, subId, updateHash = true, extraSub = null) {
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
    if (targetWs === "optimizer" && subId && OPT_MODES.has(subId) && typeof syncOptModeButtons === "function" && typeof populateOptTargets === "function") {
      activeOptMode = subId;
      window._bossVariantSel = null;
      syncOptModeButtons();
      populateOptTargets();
      renderOptimizer();
    }
    if (targetWs === "guides" && subId) {
      switchGuideSub(subId);
      if (subId === "systems" && extraSub && typeof renderSysTabs === "function" && data.otherSystems.some((s) => s.id === extraSub)) {
        activeSysId = extraSub;
        renderSysTabs();
        renderSysDetail();
      }
    }
    if (targetWs === "gems" && subId) {
      switchGemsSub(subId);
    }
    if (targetWs === "shiny") {
      switchShinySub(subId || activeShinySub);
    }
    if (targetWs === "predict") {
      switchPredictSub(subId || activePredictSub);
    }
    if (targetWs === "offline" && window.PokecatchOfflinePredictor) {
      window.PokecatchOfflinePredictor.syncSave(getCachedSaveRaw());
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
  for (const btn of shinySubTabs) {
    btn.addEventListener("click", () => switchShinySub(btn.dataset.shinySub));
  }
  for (const btn of predictSubTabs) {
    btn.addEventListener("click", () => switchPredictSub(btn.dataset.predictSub));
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
    if (mapped) switchWorkspace(mapped[0], mapped[1], false, mapped[2] || null);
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
    for (const key of Object.keys(model.tiers)) {
      const id = Number(key);
      const name = getMonName(id);
      if (name.toLowerCase() !== q && key !== q.replace(/^#0*/, "")) continue;
      results.push({title: `#${id} ${name}`, sub: "查看当前稀有度、升阶用石和属性", badge: "图鉴", action: () => openQuickDex(id)});
    }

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
          sub: `属性：${m.types.map((t) => typeNameMap[t] || t).join(" / ")} · 查看速查卡`,
          badge: "速查",
          action: () => openQuickDex(m.id)
        });
      }
    }

    const ugThemes = Object.entries(window.POKECATCH_EDISON_DATA?.underground || {})
      .filter(([ck]) => CANONICAL_CAVE_IDS.has(ck))
      .map(([, cv]) => cv);
    for (const c of ugThemes) {
      const dispZh = formatCaveThemeZh(c.key, c.zh);
      const themeObj = caveThemeTargets.find((t) => t.id === c.key);
      const typesLabel = themeObj
        ? themeObj.enemyTypes.map((t) => typeNameMap[t] || t).join(" / ")
        : (c.typesZh || []).join(" / ");
      if (dispZh.toLowerCase().includes(q) || c.key.toLowerCase().includes(q)) {
        results.push({
          title: `地下洞窟主题：${dispZh}`,
          sub: `敌方属性：${typesLabel} · 跳转至公式配队全局 36 人排班`,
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

    if (results.length < 8) {
      for (const key of Object.keys(model.tiers)) {
        const id = Number(key);
        const name = getMonName(id);
        if (!name.toLowerCase().includes(q) || name.toLowerCase() === q || seenMon.has(name)) continue;
        results.push({title: `#${id} ${name}`, sub: "查看当前稀有度、升阶用石和属性", badge:"图鉴",action:()=>openQuickDex(id)});
        if (results.length === 8) break;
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
            <div class="gs-title">${esc(m.title)}</div>
            <div class="gs-sub">${esc(m.sub)}</div>
          </div>
          <span class="tag tag-cobalt">${esc(m.badge)}</span>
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

  function extractGameSave(parsed) {
    const wrapped = parsed?.localStorage?.["gachamon-save-v1"];
    const unwrapped = wrapped != null ? (typeof wrapped === "string" ? JSON.parse(wrapped) : wrapped) : parsed;
    const raw = window.GuideModels.unpack(unwrapped);
    if (raw?.trainer && Array.isArray(raw.mons) && raw.mons.every(m => m && Number.isInteger(m.id))) return raw;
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

  const UNDERGROUND_THEME_CN = {
    flooded: "淹水溶洞",
    volcanic: "火山溶洞",
    crystal: "水晶溶洞",
    dark: "幽暗溶洞",
    shadowy: "幽暗溶洞",
    ancient: "远古遗迹",
    galleries: "幽邃矿道",
    tunnels: "幽邃矿道"
  };

  function getUndergroundThemeCn(themeKey) {
    return UNDERGROUND_THEME_CN[themeKey] || themeKey || "地下洞窟";
  }

  function formatActivityBadge(monOrInfo, compact) {
    if (!monOrInfo) return "";
    // For aggregate summaries (ownedById / ownedByVariant), inspect the summary's best individual (or only when zero idle copies exist);
    // for individual mons, inspect ONLY that exact individual's activity so normal & shiny copies never cross-contaminate.
    const isAggregate = Boolean(monOrInfo.best && typeof monOrInfo.best === "object");
    const targetMon = isAggregate ? monOrInfo.best : monOrInfo;
    const act = targetMon.activity || (isAggregate && monOrInfo.availableCount === 0
      ? (monOrInfo.inUnderground ? "underground" : monOrInfo.inPension ? "pension" : "")
      : "");
    if (act === "underground") {
      const themeKey = targetMon.activityTheme || (isAggregate ? monOrInfo.undergroundTheme : "") || "";
      const themeCn = getUndergroundThemeCn(themeKey);
      const label = compact ? "⛏️ 挖矿中" : `⛏️ 挖矿中·${themeCn}`;
      return `<span class="tag tag-gold" title="正在地下洞窟（${esc(themeCn)}）挖矿">${esc(label)}</span>`;
    }
    if (act === "pension") {
      return `<span class="tag tag-purple" title="正在培育屋寄养">${compact ? "🥚 培育中" : "🥚 培育屋寄养中"}</span>`;
    }
    return "";
  }

  function buildSaveState(saveObj, meta) {
    const { dexOwnedSet, shinyProgress, mons, ownedById, ownedByVariant, underActiveSlots, pensionMons } = window.GuideModels.collection(saveObj, dexData.regions);
    const monsByUid = new Map(mons.map(m => [m.uid, m]));
    const teamMons = (saveObj.team || []).map(uid => monsByUid.get(uid)).filter(Boolean);
    const dexCount = [...dexOwnedSet].filter(id => id >= 1 && id <= 721).length;
    const lv100Count = mons.filter((m) => (m.level || 0) >= 100).length;
    const badges = Array.isArray(saveObj.adv?.badges) ? saveObj.adv.badges : [];
    const foeNum = Number(saveObj.adv?.zone?.foe);
    const currentFoeId = Number.isFinite(foeNum) && foeNum > 0 ? Math.trunc(foeNum) : null;
    const playMs = Number(saveObj.stats?.playMs);
    const moneyNum = Number(saveObj.money);
    const underFoundStones = ["aerodactylite", "steelixite", "sablenite"].reduce(
      (acc, k) => acc + (saveObj.mega?.g?.[k] ? 1 : 0) + (saveObj.mega?.s?.[k] ? 1 : 0),
      0
    );
    const kalosDone = badges.includes("Maître Kalos");
    const maxWildDex = badges.includes("Maître Unys") || kalosDone
      ? 721
      : badges.includes("Maître Sinnoh")
        ? 649
        : badges.includes("Maître Hoenn")
          ? 493
          : badges.includes("Maître Johto")
            ? 386
            : badges.includes("Maître")
              ? 251
              : 151;

    return {
      trainerName: `${saveObj.trainer?.name || "训练师"}#${saveObj.trainer?.tag || "0000"}`,
      playHours: ((Number.isFinite(playMs) ? playMs : 0) / 3600000).toFixed(1),
      money: (Number.isFinite(moneyNum) ? moneyNum : 0).toLocaleString("zh-CN"),
      dexCount, mons, shinyProgress, link: saveObj.link,
      candyBadges: badges,
      kalosDone,
      maxWildDex,
      towerRecord: saveObj.tower?.best,
      underExtra: Math.max(0, Math.trunc(Number(saveObj.under?.extra) || 0)),
      underActiveSlots: underActiveSlots || [],
      pensionMons: pensionMons || [],
      lv100Count,
      badgesCount: Object.keys(saveObj.badgeShine || {}).length,
      currentFoeId,
      towerBest: Math.max(0, Math.trunc(Number(saveObj.tower?.top || saveObj.tower?.best?.floor) || 0)),
      towerBp: Math.max(0, Math.trunc(Number(saveObj.tower?.bp) || 0)),
      underBest: Math.max(0, Math.trunc(Number(saveObj.under?.best) || 0)),
      underDay: typeof saveObj.under?.day === "string" ? saveObj.under.day : null,
      underSent: Math.max(0, Math.trunc(Number(saveObj.under?.sent) || 0)),
      underUsed: saveObj.under?.used && typeof saveObj.under.used === "object" ? Object.keys(saveObj.under.used) : [],
      underGeodes: Array.isArray(saveObj.under?.geodes) ? saveObj.under.geodes : [0, 0, 0, 0, 0],
      underStoneDry: Math.max(0, Math.trunc(Number(saveObj.under?.stoneDry) || 0)),
      underFoundStones,
      wbUsed: saveObj.wb?.used && typeof saveObj.wb.used === "object" ? Object.keys(saveObj.wb.used) : [],
      candyRunSrcUids: Array.isArray(saveObj.candy?.run?.mons) ? saveObj.candy.run.mons.map((m) => m?.src).filter(Boolean) : [],
      arceusUnlocked: Boolean(saveObj.wb?.live || saveObj.seen?.[493] || saveObj.dex?.[493] || (saveObj.under?.plates && Object.keys(saveObj.under.plates).length)),
      underGems: saveObj.under?.gems || {},
      underPlates: Object.keys(saveObj.under?.plates || {}),
      raidsInfo: {
        doneBoss: saveObj.raids?.doneBoss || {},
        reroll: saveObj.raids?.reroll || null,
        pity: saveObj.raids?.pity || {},
        lastTime: saveObj.raids?.lastTime || null
      },
      candyInfo: {
        type: data.types.find(t => t.id === (saveObj.candy?.run?.type || saveObj.candy?.last?.type))?.id || null,
        best: Number(saveObj.candy?.best) || 0,
        played: /^\d{4}-\d{2}-\d{2}$/.test(saveObj.candy?.played) ? saveObj.candy.played : null,
        inRun: Boolean(saveObj.candy?.run)
      },
      blocInfo: {
        taste: saveObj.bloc?.last?.taste || null,
        boss: saveObj.bloc?.last?.boss || null,
        day: saveObj.bloc?.played || null
      },
      teamMons,
      ownedById,
      ownedByVariant,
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
    return {
      date: parisDate,
      weekday: parisDay,
      weekdayZh: WEEKDAY_ZH[parisDay] || "",
      isWeekend: parisDay === "Sat" || parisDay === "Sun",
      timeHm: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
      resetText: `${rh}:${rm}:${rs}`,
      rarity: "各区独立 · 第 150 次保底"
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
    if (c && Object.hasOwn(typeNameMap, c.type) && (c.inRun || c.played === parisDate)) {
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
        raidParts.push(`<span>今日重随：<strong>${esc(regCnMap[r.reroll.to] || r.reroll.to)}</strong></span>`);
      }
      const doneEntries = Object.entries(r.doneBoss || {})
        .filter(([key]) => /^[a-z]+\|\d{4}-\d{2}-\d{2}$/.test(key))
        .sort((a,b) => b[0].slice(-10).localeCompare(a[0].slice(-10)));
      if (doneEntries.length) {
        const [k, bossId] = doneEntries[0];
        const [reg, dt] = k.split("|");
        if (dt === paris.date) {
          raidParts.push(`<span>今日已打：<strong>${regCnMap[reg] || reg}·${esc(getMonName(Number(bossId)))}</strong></span>`);
        } else {
          raidParts.push(`<span class="broadcast-muted">上次 ${dt.slice(5)} ${regCnMap[reg] || reg}·${esc(getMonName(Number(bossId)))}</span>`);
        }
      }
      const pityList = Object.entries(r.pity || {})
        .filter(([, v]) => v?.date === paris.date && v.n > 0)
        .map(([reg, v]) => `${regCnMap[reg] || reg} ${Number(v.n)}/${model.RAID.PITY}`);
      if (pityList.length) {
        raidParts.push(`<span class="broadcast-muted">保底 ${esc(pityList.join("/"))}</span>`);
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
        <button type="button" class="broadcast-link" data-candy-jump="${"electric"}">查 18 属性队</button>
      `;
    }

    // 3. 宝可方块首领实时播报（巴黎平日单味 / 周末彩虹）
    const b = importedSave?.blocInfo;
    const isBlocToday = Boolean(b && b.day === paris.date);
    const manualBlocTaste = getTodayDailyChoice(paris.date).blocTaste || "";
    let blocText = "";
    let blocJumpTarget = "universal";
    if (paris.isWeekend) {
      blocText = `<strong>周末彩虹方块</strong> <span class="broadcast-muted">最高 5 彩虹 / 18 阶</span>`;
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
      blocText = `${tasteSel} <span class="broadcast-muted">3 彩虹 / 14 阶</span>`;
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

    const foeText = importedSave.currentFoeId ? `${esc(getMonName(importedSave.currentFoeId))} (#${Number(importedSave.currentFoeId)})` : "主线推进中";
    const parsedSyncDate = importedSave.syncMeta?.at ? new Date(importedSave.syncMeta.at) : null;
    const syncTime = parsedSyncDate && !Number.isNaN(parsedSyncDate.getTime())
      ? parsedSyncDate.toLocaleString("zh-CN", { hour12: false })
      : "刚刚";

    summaryEl.innerHTML = `
      <div class="sync-status-bar">
        <span><span class="tag tag-teal">${formatSyncSource(importedSave.syncMeta?.source)}</span> 全站 6 个模块已联动你的真实仓库</span>
        <span>更新时间：${esc(syncTime)}</span>
      </div>
      <div class="kpi-strip">
        <div class="kpi-box">
          <div class="kpi-label">训练师</div>
          <div class="kpi-val">${esc(importedSave.trainerName)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">游玩时长 / 金币</div>
          <div class="kpi-val">${esc(importedSave.playHours)}h · ${esc(importedSave.money)} ₽</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">图鉴 / 仓库满级</div>
          <div class="kpi-val">${Number(importedSave.dexCount) || 0} 种 · ${Number(importedSave.lv100Count) || 0} 只 Lv.100</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">徽章 / 当前卡点</div>
          <div class="kpi-val">${Number(importedSave.badgesCount) || 0} 枚 · ${foeText}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">战斗塔 / 地下洞窟</div>
          <div class="kpi-val">塔 ${Number(importedSave.towerBest) || 0} 层 (${Number(importedSave.towerBp) || 0} BP) · 洞窟 ${Number(importedSave.underBest) || 0} 层</div>
        </div>
      </div>
      <div class="subhead">当前出战队伍</div>
      <div class="save-team-grid">
        ${importedSave.teamMons
          .map(
            (m) => `
          <div class="poke-chip">
            <button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(getMonName(m.id))}${m.shiny ? " ★闪" : ""}</button>
            <span class="tag tag-cobalt">Lv.${m.level}${m.rank ? ` R${m.rank}` : ""}</span>
          </div>`
          )
          .join("")}
      </div>
      ${(() => {
        const ugSlots = importedSave.underActiveSlots || [];
        const penMons = importedSave.pensionMons || [];
        if (!ugSlots.length && !penMons.length) return "";
        const nowMs = Date.now();
        const ugCount = ugSlots.reduce((s, sl) => s + (sl.mons?.length || 0), 0);
        const ugHtml = ugSlots.map((sl, idx) => {
          const themeCn = getUndergroundThemeCn(sl.theme);
          const remMs = (sl.end || 0) - nowMs;
          const timeLbl = sl.recalled
            ? "已召回 · 待结算"
            : remMs > 0
              ? `进行中 · 约剩 ${Math.max(1, Math.ceil(remMs / 60000))} 分钟`
              : "已到达 · 待领奖";
          return `
            <div class="save-activity-row">
              <div class="save-activity-head">
                <span class="tag tag-gold">⛏️ 洞窟挖矿 #${idx + 1} · ${esc(themeCn)}</span>
                <span class="save-activity-meta">起点 ${Math.max(1, Math.trunc(Number(sl.from) || 1))}F · ${timeLbl}</span>
              </div>
              <div class="save-team-grid">
                ${(sl.mons || []).map((m) => `
                  <div class="poke-chip is-away">
                    <button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(getMonName(m.id))}${m.shiny ? " ★闪" : ""}</button>
                    <span class="tag tag-cobalt">Lv.${m.level}${m.rank ? ` R${m.rank}` : ""}</span>
                  </div>`).join("")}
              </div>
            </div>`;
        }).join("");
        const penHtml = penMons.length
          ? `
            <div class="save-activity-row">
              <div class="save-activity-head">
                <span class="tag tag-purple">🥚 培育屋寄养（${penMons.length} 只）</span>
                <span class="save-activity-meta">已计入仓库与配队</span>
              </div>
              <div class="save-team-grid">
                ${penMons.map((m) => `
                  <div class="poke-chip is-away">
                    <button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(getMonName(m.id))}${m.shiny ? " ★闪" : ""}</button>
                    <span class="tag tag-cobalt">Lv.${m.level}${m.rank ? ` R${m.rank}` : ""}</span>
                  </div>`).join("")}
              </div>
            </div>`
          : "";
        return `
          <div class="subhead">当前外出活动（${ugCount ? `挖矿 ${ugCount} 只` : ""}${ugCount && penMons.length ? " · " : ""}${penMons.length ? `培育 ${penMons.length} 只` : ""} · 均已计入仓库与配队）</div>
          <div class="save-activity-list">${ugHtml}${penHtml}</div>
        `;
      })()}
      <div class="save-note">
        已自动将「公式配队」切换为你的仓库模式（含地下洞窟挖矿与培育屋精灵），并在「宝石升阶」和「神兽表」中标出已有等级与活动状态。
        <button type="button" class="btn btn-primary" style="margin-left: 10px; min-height: 32px; padding: 4px 12px;" data-ws-jump="optimizer">立即查看我的最优配队</button>
      </div>
    `;

    const gemEntries = Object.entries(importedSave.underGems)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
    gemInventoryEl.hidden = false;
    gemInventoryEl.innerHTML = `
      <strong>你的存档宝石/石板库存：</strong>
      石板：${importedSave.underPlates.length ? esc(importedSave.underPlates.map((p) => typeNameMap[p] || p).join("、")) : "暂无"} ｜
      宝石总计 ${gemEntries.reduce((acc, [, n]) => acc + Number(n), 0)} 颗
      （${gemEntries.slice(0, 8).map(([key,n]) => {
        const [type, tier] = key.split(":");
        return esc((typeNameMap[type] || type) + (window.GuideModels.tierName[tier] || "") + " × " + Number(n));
      }).join("，")}${gemEntries.length > 8 ? " 等" : ""}）
    `;
  }

  let lastAppliedSig = "";

  let userscriptReady = false;
  let savedFileHandle = null;
  let refreshInFlight = false;
  const headerRefreshBtnEl = document.getElementById("header-refresh-save-btn");
  const pasteBtnEl = document.getElementById("save-paste-btn");

  function setRefreshBtnLoading(loading) {
    refreshInFlight = loading;
    if (!headerRefreshBtnEl) return;
    headerRefreshBtnEl.classList.toggle("is-loading", loading);
    headerRefreshBtnEl.textContent = loading ? "⏳ 读取中…" : (importedSave ? "🔄 刷新存档" : "🔄 读取存档");
  }

  function applySaveText(text, meta, rerenderLists, notifyUser, force) {
    const raw = JSON.parse(text);
    const saveObj = extractGameSave(raw);
    const wrappedRaw = raw?.localStorage?.["gachamon-save-v1"];
    const sanitizedJson = typeof wrappedRaw === "string"
      ? wrappedRaw
      : (wrappedRaw && typeof wrappedRaw === "object" ? JSON.stringify(wrappedRaw) : text);
    const unchanged = sanitizedJson === lastAppliedSig && Boolean(importedSave);
    if (unchanged && !force) return;

    const hadSave = Boolean(importedSave);
    const finalMeta = { source: meta?.source || "file", at: meta?.at || new Date().toISOString() };
    importedSave = buildSaveState(saveObj, finalMeta);
    lastAppliedSig = sanitizedJson;
    window._bossOptCache?.clear();
    window._bossSaveTierCache?.clear();
    window._leagueOptCache?.clear();
    window._leagueSaveTierCache?.clear();
    window._worldCaptureCache?.clear();

    try {
      localStorage.setItem(CACHE_SAVE_KEY, sanitizedJson);
      localStorage.setItem(CACHE_META_KEY, JSON.stringify(finalMeta));
    } catch (_) {}

    // Default to save-first pool on first import; never override the user's chosen Boss with save's active battle
    window._caveMultiCache?.clear();
    window._activeCaveSquadIdx = 0;
    if (!hadSave && optPoolEl) optPoolEl.value = "save";

    renderSaveSummary();
    syncAllViewerFrames();
    setRefreshBtnLoading(false);
    if (rerenderLists) {
      renderOptimizer();
      renderGemRankUp();
      if (typeof renderPriority2D === "function") renderPriority2D();
      renderDexPlanner();
      renderSecrets();
    }
    if (notifyUser) {
      const tag = meta?.live ? "实时拉取" : (meta?.source === "userscript" ? "油猴同步" : "读取成功");
      showToast(unchanged ? `存档已是最新，已刷新全站数据（${importedSave.trainerName}）` : `${tag}：${importedSave.trainerName} 的最新存档`);
    }
  }

  function handleSaveFile(file, force) {
    if (!file) return;
    errorEl.hidden = true;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        applySaveText(String(reader.result), { source: "file" }, true, true, Boolean(force));
      } catch (err) {
        errorEl.hidden = false;
        errorEl.textContent = `导入失败：${err.message || "JSON 格式无效"}`;
        showToast(`读取失败：${err.message || "JSON 格式无效"}`);
      }
    };
    reader.readAsText(file, "utf-8");
  }

  async function pickSaveFileWithHandle() {
    if (typeof window.showOpenFilePicker === "function") {
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [{ description: "Poke'Catch 存档 JSON", accept: { "application/json": [".json"] } }],
          multiple: false
        });
        if (!handle) return;
        savedFileHandle = handle;
        const file = await handle.getFile();
        handleSaveFile(file, true);
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    fileInputEl.click();
  }

  async function triggerOneClickSaveRefresh() {
    if (refreshInFlight) return;
    // 1) If Tampermonkey v1.2+ userscript is active, pull live from open game tab immediately!
    if (userscriptReady) {
      setRefreshBtnLoading(true);
      const reqId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      window.postMessage({ type: "pokecatch-request-sync", reqId }, "*");
      setTimeout(() => {
        if (refreshInFlight) {
          setRefreshBtnLoading(false);
          showToast("拉取超时：请确认油猴脚本已更新至 v1.2 且游戏页曾打开过");
        }
      }, 1800);
      return;
    }
    // 2) If user previously picked a local JSON file via File System Access API, re-read it in 1 click!
    if (savedFileHandle) {
      try {
        setRefreshBtnLoading(true);
        const file = await savedFileHandle.getFile();
        handleSaveFile(file, true);
        setRefreshBtnLoading(false);
        return;
      } catch (_) {
        savedFileHandle = null;
        setRefreshBtnLoading(false);
      }
    }
    // 3) Fallback without userscript: open file picker directly without leaving current view!
    await pickSaveFileWithHandle();
  }

  if (headerRefreshBtnEl) {
    headerRefreshBtnEl.addEventListener("click", triggerOneClickSaveRefresh);
  }
  pickBtnEl.addEventListener("click", pickSaveFileWithHandle);
  fileInputEl.addEventListener("change", (e) => {
    handleSaveFile(e.target.files?.[0], true);
    e.target.value = "";
  });

  if (pasteBtnEl) {
    pasteBtnEl.addEventListener("click", async () => {
      try {
        if (!navigator.clipboard?.readText) {
          showToast("当前浏览器不支持直接读剪贴板，请直接按 Ctrl+V 粘贴");
          return;
        }
        const txt = await navigator.clipboard.readText();
        if (!txt || !txt.trim()) {
          showToast("剪贴板为空，请先复制存档 JSON");
          return;
        }
        applySaveText(txt, { source: "clipboard" }, true, true, true);
      } catch (err) {
        showToast(`剪贴板读取失败：${err.message || "请检查剪贴板权限或直接按 Ctrl+V"}`);
      }
    });
  }

  document.addEventListener("paste", (e) => {
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    const txt = e.clipboardData?.getData("text");
    if (!txt || txt.length < 40 || (!txt.includes("gachamon-save-v1") && !txt.includes('"mons"') && !txt.includes('"mz"'))) return;
    try {
      applySaveText(txt, { source: "clipboard" }, true, true, true);
    } catch (_) {}
  });

  clearBtnEl.addEventListener("click", () => {
    importedSave = null;
    lastAppliedSig = "";
    savedFileHandle = null;
    window._bossOptCache?.clear();
    window._bossSaveTierCache?.clear();
    window._leagueOptCache?.clear();
    window._leagueSaveTierCache?.clear();
    window._worldCaptureCache?.clear();
    window._caveMultiCache?.clear();
    window._activeCaveSquadIdx = 0;
    errorEl.hidden = true;
    if (optPoolEl) optPoolEl.value = "live";
    try {
      localStorage.removeItem(CACHE_SAVE_KEY);
      localStorage.removeItem(CACHE_META_KEY);
    } catch (_) {}
    renderSaveSummary();
    syncAllViewerFrames();
    setRefreshBtnLoading(false);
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
    handleSaveFile(e.dataTransfer?.files?.[0], true);
  });

  window.addEventListener("message", (e) => {
    if (!e.data || typeof e.data !== "object") return;
    if (e.data.type === "pokecatch-viewer-ready") {
      const sameOriginOk = window.location.origin === "null" || e.origin === window.location.origin;
      if (!sameOriginOk) return;
      if (shinyFrameEl && e.source === shinyFrameEl.contentWindow) {
        shinyFrameEl.dataset.viewerLoaded = "1";
        syncSaveToViewerFrame(shinyFrameEl);
      } else if (predictFrameEl && e.source === predictFrameEl.contentWindow) {
        predictFrameEl.dataset.viewerLoaded = "1";
        syncSaveToViewerFrame(predictFrameEl);
      }
      return;
    }
    if (e.origin !== "https://pokecatch-online.app" && e.origin !== location.origin) return;
    if (e.data.type === "pokecatch-userscript-ready") {
      userscriptReady = true;
      userscriptVersion = String(e.data.version || "1.1");
      if (headerRefreshBtnEl) {
        headerRefreshBtnEl.title = `已连接油猴脚本 v${userscriptVersion}：点击立即实时拉取游戏最新存档`;
      }
      syncUserscriptGuideStatus();
      return;
    }
    if (e.data.type === "pokecatch-sync-empty") {
      setRefreshBtnLoading(false);
      showToast("未检测到游戏存档：请先打开一次 pokecatch-online.app 游戏页");
      return;
    }
    if (e.data.type !== "pokecatch-save-sync" || typeof e.data.saveJson !== "string") return;
    try {
      errorEl.hidden = true;
      setRefreshBtnLoading(false);
      applySaveText(
        e.data.saveJson,
        { source: e.data.source || "bookmarklet", at: e.data.syncedAt, live: Boolean(e.data.live) },
        true,
        true,
        Boolean(e.data.force)
      );
      if (e.source && e.source !== window && typeof e.source.postMessage === "function") {
        e.source.postMessage({ type: "pokecatch-guide-ack" }, "*");
      }
    } catch (err) {
      setRefreshBtnLoading(false);
      errorEl.hidden = false;
      errorEl.textContent = `同步失败：${err.message || "数据格式无效"}`;
    }
  });

  // Tampermonkey Installation Guide Modal
  let userscriptVersion = "";
  const usGuideModalEl = document.getElementById("userscript-guide-modal");
  const usGuideCloseBtnEl = document.getElementById("us-guide-close-btn");
  const usGuideStatusEl = document.getElementById("us-guide-status");
  const usGuideStatusTextEl = document.getElementById("us-guide-status-text");
  const usCopyUrlBtnEl = document.getElementById("us-copy-url-btn");

  function syncUserscriptGuideStatus() {
    if (!usGuideStatusEl || !usGuideStatusTextEl) return;
    if (userscriptReady) {
      usGuideStatusEl.classList.add("is-ready");
      usGuideStatusTextEl.textContent = `已检测到油猴脚本 v${userscriptVersion || "1.1"} · 现在可直接点顶栏「🔄 读取/刷新存档」零跳转拉取`;
    } else {
      usGuideStatusEl.classList.remove("is-ready");
      usGuideStatusTextEl.textContent = "尚未检测到油猴脚本 · 请按下方 3 步完成安装（装好后刷新本页即可生效）";
    }
  }

  function openUserscriptGuideModal() {
    if (!usGuideModalEl) return;
    syncUserscriptGuideStatus();
    window.postMessage({ type: "pokecatch-userscript-ping" }, "*");
    usGuideModalEl.hidden = false;
  }

  function closeUserscriptGuideModal() {
    if (usGuideModalEl) usGuideModalEl.hidden = true;
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-us-guide]")) {
      openUserscriptGuideModal();
      return;
    }
    if (usGuideModalEl && !usGuideModalEl.hidden && e.target === usGuideModalEl) {
      closeUserscriptGuideModal();
    }
  });
  if (usGuideCloseBtnEl) {
    usGuideCloseBtnEl.addEventListener("click", closeUserscriptGuideModal);
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && usGuideModalEl && !usGuideModalEl.hidden) {
      closeUserscriptGuideModal();
    }
  });
  if (usCopyUrlBtnEl) {
    usCopyUrlBtnEl.addEventListener("click", async () => {
      const scriptUrl = new URL("pokecatch-guide-sync.user.js", window.location.href).href;
      try {
        await navigator.clipboard.writeText(scriptUrl);
        showToast("已复制油猴脚本安装链接，粘贴到新标签页即可触发安装");
      } catch (_) {
        showToast(`脚本链接：${scriptUrl}`);
      }
    });
  }

  // Probe if userscript already loaded before app.js
  window.postMessage({ type: "pokecatch-userscript-ping" }, "*");

  // =========================================================
  // 3. Type Effectiveness Helpers & Boss OptGroup Builder
  // =========================================================
  function getMult(atkId, defId) {
    const row = data.typeChart[atkId];
    if (!row || row[defId] === undefined) return 1;
    return row[defId];
  }

  function typeMultVs(atkType, defTypes) {
    return defTypes.reduce((acc, dt) => acc * getMult(atkType, dt), 1);
  }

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
          .filter(({ b }) => (b.gen || 1) === g && (valueMode !== "index" || !model.megaStats[b.id]))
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

  // =========================================================
  // 5. Formula-Driven Optimal Team Solver
  // =========================================================
  const optModeTabsEl = document.getElementById("opt-mode-tabs");
  const optTargetEl = document.getElementById("opt-target") || document.getElementById("opt-boss-select");
  const optBossTierEl = document.getElementById("opt-boss-tier");
  const optCaveFromEl = document.getElementById("opt-cave-from");
  const optPoolEl = document.getElementById("opt-pool") || document.getElementById("opt-pool-select");
  const optTasteEl = document.getElementById("opt-taste");
  const optNightEl = document.getElementById("opt-night");
  const optStatusEl = document.getElementById("opt-status");
  const optSummaryEl = document.getElementById("opt-summary");
  const optTestedTiersEl = document.getElementById("opt-tested-tiers");
  const optCaveMultiSquadEl = document.getElementById("opt-cave-multisquad");
  const optCaveLootEl = document.getElementById("opt-cave-loot");
  const optBestTeamEl = document.getElementById("opt-best-team");
  const optTableHeadEl = document.getElementById("opt-table-head");
  const optTableBodyEl = document.getElementById("opt-table-body");
  const optEliteRefEl = document.getElementById("opt-elite-ref");
  const optFilterStripEl = document.querySelector(".opt-filter-strip");
  const bossPickerWrapEl = document.getElementById("boss-picker-wrap");
  const bossRegionTabsEl = document.getElementById("boss-region-tabs");
  const bossSpriteGridEl = document.getElementById("boss-sprite-grid");
  const optNotesDetailsEl = document.getElementById("opt-notes-details");
  const optBottomNotesEl = document.getElementById("opt-bottom-notes");
  const optCandySubTabsEl = document.getElementById("opt-candy-sub-tabs");

  function normalizePoolMode(val) {
    return val === "save" ? "save" : "live";
  }

  function setOptBottomNotes(html) {
    if (!optBottomNotesEl) return;
    optBottomNotesEl.innerHTML = html || "";
    optBottomNotesEl.hidden = !html;
  }

  const BOSS_PICKER_REGIONS = [
    { key: "all", label: "全部" },
    { key: "kanto", label: "关都" },
    { key: "johto", label: "城都" },
    { key: "hoenn", label: "丰缘" },
    { key: "sinnoh", label: "神奥" },
    { key: "unova", label: "合众" },
    { key: "kalos", label: "卡洛斯" },
    { key: "special", label: "特殊形态" }
  ];
  let activeBossRegion = "all";

  function getBossPickerRegion(bossId) {
    const n = Number(bossId) || 0;
    if (n > 721 || model.megaStats[n]) return "special";
    if (n <= 151) return "kanto";
    if (n <= 251) return "johto";
    if (n <= 386) return "hoenn";
    if (n <= 493) return "sinnoh";
    if (n <= 649) return "unova";
    return "kalos";
  }

  function renderBossPicker(syncRegionToSelected = false) {
    if (!bossPickerWrapEl || !bossRegionTabsEl || !bossSpriteGridEl) return;
    const isBoss = activeOptMode === "boss";
    bossPickerWrapEl.hidden = !isBoss;
    if (optFilterStripEl) optFilterStripEl.hidden = isBoss;
    if (!isBoss) return;

    const selectedId = Number(optTargetEl?.value) || data.bossProfiles[0]?.id;
    if (syncRegionToSelected && activeBossRegion !== "all") {
      const selReg = getBossPickerRegion(selectedId);
      if (selReg !== activeBossRegion) activeBossRegion = selReg;
    }

    const counts = { all: data.bossProfiles.length };
    for (const b of data.bossProfiles) {
      const rk = getBossPickerRegion(b.id);
      counts[rk] = (counts[rk] || 0) + 1;
    }

    const curPool = importedSave && normalizePoolMode(optPoolEl?.value) === "save" ? "save" : "live";
    const poolToggleHtml = `<span class="boss-pool-toggle" role="group" aria-label="候选池切换">
      <button type="button" class="boss-pool-pill ${curPool === "save" ? "is-active" : ""}" data-boss-pool="save" aria-pressed="${curPool === "save"}" title="使用我的存档最优解">存档最优</button>
      <button type="button" class="boss-pool-pill ${curPool === "live" ? "is-active" : ""}" data-boss-pool="live" aria-pressed="${curPool === "live"}" title="使用全图鉴满配最优解（Lv.100 R5 全异色 · 含闪光神兽 & Mega）">全图鉴 R5★</button>
    </span>`;

    bossRegionTabsEl.innerHTML = BOSS_PICKER_REGIONS
      .map((r) => {
        const active = r.key === activeBossRegion;
        const cnt = counts[r.key] || 0;
        return `<button type="button" class="boss-region-tab ${active ? "is-active" : ""}" role="tab" aria-selected="${active}" data-boss-region="${r.key}">${r.label} <span class="boss-region-count">${cnt}</span></button>`;
      })
      .join("") + poolToggleHtml;

    const filtered = activeBossRegion === "all"
      ? data.bossProfiles
      : data.bossProfiles.filter((b) => getBossPickerRegion(b.id) === activeBossRegion);

    bossSpriteGridEl.innerHTML = filtered
      .map((b) => {
        const active = b.id === selectedId;
        const shortName = b.name.split(" (")[0];
        const typesHtml = (b.types || []).map((t) => typePillHtml(t)).join("");
        const sprite = getPokeSpriteUrl(b.id);
        return `<button type="button" class="boss-chip ${active ? "is-active" : ""}" role="option" aria-selected="${active}" data-boss-pick="${b.id}" title="${esc(b.name)}">
          <img class="boss-chip-sprite" src="${sprite}" alt="${esc(shortName)}" loading="lazy" onerror="this.style.opacity='0.2'" />
          <span class="boss-chip-name">${esc(shortName)}</span>
          <span class="boss-chip-types">${typesHtml}</span>
        </button>`;
      })
      .join("");
  }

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
  const RARITY_ZH = { supreme: "至尊", legendary: "传说", mega: "Mega", unique: "唯一", rare: "稀有", uncommon: "罕见", regular: "普通" };

  function getPokeSpriteUrl(id, shiny = false) {
    const numId = Number(id) || 0;
    const sid = FORM_SPRITE_ID[numId] || baseSpeciesId(numId);
    return shiny
      ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${sid}.png`
      : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${sid}.png`;
  }

  function getPokeRichMeta(id, fallbackName) {
    const pm = window.POKECATCH_EDISON_EXTRA?.pokeMeta?.[id];
    if (pm) {
      const form = megaRoster.find(m => m.id === Number(id));
      if (form) return { ...pm, t:form.types, s:form.base, b:form.base.reduce((a,b)=>a+b,0),
        m:form.moves.map(([type,,power,name,key]) => [name,type,power,window.POKECATCH_SIM_ENGINE.monInfo(form.id).m.find(pair => pair[1] === key)?.[0]]) };
      const c = ["regular","uncommon","rare","legendary","supreme"][model.tiers[id] ?? model.tiers[baseSpeciesId(id)]];
      return c && id < 90000 ? {...pm,c} : pm;
    }
    const md = window.POKECATCH_EDISON_DATA?.monDex?.[id];
    const poolM = data.bossOptimizerPool?.find((m) => m.id === id);
    const simInfo = window.POKECATCH_SIM_ENGINE?.monInfo?.(id);
    const stats = md?.b || poolM?.base || simInfo?.b || null;
    const types = md?.t || poolM?.types || simInfo?.t || [];
    const tr = stats ? getTasteRec(stats) : null;
    const tierIdx = model.tiers?.[id] ?? model.tiers?.[baseSpeciesId(id)];
    const rarFromTier = ["regular", "uncommon", "rare", "legendary", "supreme"][tierIdx];
    const simMoves = !poolM?.moves && simInfo ? buildSimMoves(id, 100) : null;
    const repMoves = poolM?.moves || simMoves || [];
    return {
      n: md?.n || poolM?.name || getMonName(id) || fallbackName || `#${id}`,
      g: "",
      t: types,
      s: stats,
      b: stats ? stats.reduce((a, c) => a + c, 0) : 0,
      c: simInfo?.l ? "legendary" : (rarFromTier || md?.r || (poolM?.tier === "传说" ? "legendary" : "regular")),
      m: repMoves.slice(0, 2).map((mv) => [mv[3], mv[0], mv[2], 0]),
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
      if (!CANONICAL_CAVE_IDS.has(ck)) continue;
      const legList = Array.isArray(cv.withLegend) ? cv.withLegend : [];
      const nonList = Array.isArray(cv.nonLegend) ? cv.nonLegend : [];
      const hitLeg = legList.findIndex((sq) => sq.ids?.includes(numId));
      const hitNon = nonList.findIndex((sq) => sq.ids?.includes(numId));
      if (hitLeg >= 0 || hitNon >= 0) {
        const sq = hitLeg >= 0 ? legList[hitLeg] : nonList[hitNon];
        const sqLabel = (hitLeg >= 0 ? hitLeg : hitNon) === 0 ? "一队" : "二队";
        caves.push({ key: ck, name: formatCaveThemeZh(ck, cv.zh), sqLabel, floor: sq.floor });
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

  function renderRichPokeCard({ id, name, slotLabel, slotTone = "", badgeHtml = "", shiny = false, mon = null, fromSave = false, flavorOverride = "", reason = "", metaLeft = "", metaRight = "" }) {
    const pm = getPokeRichMeta(id, name);
    const dispName = name || pm.n;
    const dexNum = baseSpeciesId(id);
    const rarityLbl = RARITY_ZH[pm.c] || "";
    const typesHtml = (pm.t || []).map((t) => typePillHtml(t)).join(" ");
    const normalSpriteUrl = getPokeSpriteUrl(id, false);
    const spriteUrl = getPokeSpriteUrl(id, Boolean(shiny));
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

    let ownActBadge = "";
    if (mon || fromSave) {
      ownActBadge = formatActivityBadge(mon, true);
    } else if (importedSave) {
      const varInfo = importedSave.ownedByVariant?.get(`${id}:${shiny ? 1 : 0}`);
      ownActBadge = varInfo ? formatActivityBadge(varInfo, true) : "";
    }
    const shinyTagHtml = shiny && !/闪光/.test(badgeHtml) ? `<span class="tag tag-gold">★ 闪光</span>` : "";
    const spriteOnError = shiny
      ? `if(!this.dataset.fb){this.dataset.fb='1';this.src='${normalSpriteUrl}';}else{this.style.opacity='0.2';}`
      : `this.style.opacity='0.2'`;

    return `
      <div class="opt-squad-card${shiny ? " is-shiny" : ""}">
        <div class="pk-card-top">
          <button type="button" class="pk-sprite-btn" data-qdex-id="${id}" title="点击查看 ${esc(dispName)} 种族值 / 技能 / 克制 / 就业深度解析">
            <span class="pk-slot-num ${slotTone}">${esc(slotLabel)}</span>
            <img class="pk-sprite-img" src="${spriteUrl}" alt="${esc(dispName)}" loading="lazy" onerror="${spriteOnError}" />
            ${shiny ? `<span class="pk-shiny-dot" title="异色">★</span>` : ""}
          </button>
          <div class="pk-title-col">
            <div class="pk-name-row">
              <button type="button" class="pk-name-link" data-qdex-id="${id}">${esc(dispName)}</button>
              <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">${shinyTagHtml}${badgeHtml}${ownActBadge}</div>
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

    const regular = window.GuideModels.capture(id);
    const captureNote = regular ? `<p class="region-summary">普通野外单球 · 无树果 ${(regular*100).toFixed(2)}% · 蔓莓果 ${(100*window.GuideModels.capture(id,"razz-berry")).toFixed(2)}% · 金色蔓莓果 ${(100*window.GuideModels.capture(id,"golden-razz-berry")).toFixed(2)}%。仅在该物种可正常野生遭遇时适用。</p>` : "";
    const ownNormal = importedSave?.ownedByVariant?.get(`${id}:0`) || null;
    const ownShiny = importedSave?.ownedByVariant?.get(`${id}:1`) || null;
    const qdexOwnParts = [];
    if (ownNormal) {
      qdexOwnParts.push(`<span class="tag tag-teal">普通 Lv.${ownNormal.maxLevel}${ownNormal.maxRank ? ` R${ownNormal.maxRank}` : ""}</span>${formatActivityBadge(ownNormal, false)}`);
    }
    if (ownShiny) {
      qdexOwnParts.push(`<span class="tag tag-gold">★ 闪光 Lv.${ownShiny.maxLevel}${ownShiny.maxRank ? ` R${ownShiny.maxRank}` : ""}</span>${formatActivityBadge(ownShiny, false)}`);
    }
    if (!qdexOwnParts.length && own) {
      qdexOwnParts.push(`<span class="tag tag-teal">存档已有 Lv.${own.maxLevel}${own.maxRank ? ` R${own.maxRank}` : ""}</span>${formatActivityBadge(own, false)}`);
    }
    const qdexOwnHtml = qdexOwnParts.join("");
    dlg.innerHTML = `
      <div class="qdex-head">
        <div class="qdex-sprite-lg"><img src="${getPokeSpriteUrl(id, Boolean(ownShiny && !ownNormal))}" alt="${esc(pm.n)}" onerror="this.style.opacity='0.2'" /></div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <strong style="font-size:1.15rem;">${esc(pm.n)} <span style="font-size:0.84rem;color:var(--ink-soft);font-weight:600;">#${String(dexNum).padStart(3, "0")}</span></strong>
            <button type="button" class="btn btn-secondary" id="qdex-close-btn" style="padding:4px 12px;font-size:0.78rem;">关闭</button>
          </div>
          <div style="font-size:0.8rem;color:var(--ink-soft);margin:3px 0 6px;display:flex;align-items:center;flex-wrap:wrap;gap:5px;"><span>${pm.g ? `${esc(pm.g)} · ` : ""}${RARITY_ZH[pm.c] || "宝可梦"}${pm.b ? ` · 总种族值 <strong>${pm.b}</strong>` : ""}</span>${qdexOwnHtml}</div>
          <div class="pk-badges-row">${(pm.t || []).map((t) => typePillHtml(t)).join(" ")}</div>
        </div>
      </div>

      <div class="qdex-section">
        ${captureNote}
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
          const caveKeyToId = {
            dark: "shadowy", shadowed: "shadowy", galleries: "tunnels", molten: "volcanic",
            flooded: "flooded", volcanic: "volcanic", crystal: "crystal",
            shadowy: "shadowy", ancient: "ancient", tunnels: "tunnels"
          };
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
    const simInfo = window.POKECATCH_SIM_ENGINE?.monInfo?.(monId);
    if (simInfo?.b) return getTasteRec(simInfo.b);
    return null;
  }

  function formatCaveThemeZh(themeKey, rawZh) {
    const base = String(rawZh || "");
    if (themeKey === "ancient" && base && !base.includes("妖精")) {
      return base.includes("）") ? base.replace("）", " / 妖精）") : `${base}（龙 / 格斗 / 妖精）`;
    }
    return base || (caveThemeTargets.find((c) => c.id === themeKey)?.name.split(" (")[0] || themeKey);
  }

  const caveThemeTargets = [
    { id: "flooded", name: "水淹 Flooded (敌方: 水/草/电)", enemyTypes: ["water", "grass", "electric"] },
    { id: "volcanic", name: "火山 Volcanic (敌方: 火/岩/地)", enemyTypes: ["fire", "rock", "ground"] },
    { id: "crystal", name: "水晶 Crystal (敌方: 冰/超/钢)", enemyTypes: ["ice", "psychic", "steel"] },
    { id: "shadowy", name: "幽暗 Shadowy (敌方: 幽/恶/毒)", enemyTypes: ["ghost", "dark", "poison"] },
    { id: "ancient", name: "古迹 Ancient (敌方: 龙/格斗/妖精)", enemyTypes: ["dragon", "fighting", "fairy"] },
    { id: "tunnels", name: "隧道 Tunnels (敌方: 一般/虫/飞)", enemyTypes: ["normal", "bug", "flying"] }
  ];

  let activeOptMode = "boss";

  function syncOptModeButtons() {
    for (const b of optModeTabsEl.querySelectorAll("[data-opt-mode]")) {
      b.classList.toggle("is-active", b.dataset.optMode === activeOptMode);
    }
  }

  function calcFullStats(base, level, shiny, rank, legZone, shinyBonus) {
    const s = shiny ? 1 + (shinyBonus ?? 0.1) : 1;
    const r = Math.pow(1.15, rank || 0);
    const hpStd = Math.floor((2 * base[0] * level) / 100) + level + 10;
    const hp = Math.floor(Math.floor(hpStd * s * r) * (1 + (1.5 * level) / 100) * (legZone ? 1 : 1.1));
    const rest = base.slice(1).map((b) => Math.floor((Math.floor((2 * b * level) / 100) + 5) * s * r));
    return [hp, ...rest];
  }

  function calcExpectedHit(La, atkStat, power, atkTypes, moveType, Ld, defStat, defTypes, night) {
    const base = (((2 * La) / 5 + 2) * power * (atkStat / Math.max(1, defStat))) / 50 + 2;
    const stab = atkTypes.includes(moveType) ? 1.5 : 1.0;
    const eff = typeMultVs(moveType, defTypes);
    const lvMult = model.combat.LEVEL_GAP ** (La - Ld);
    const nightMult = night && (moveType === "ghost" || moveType === "dark") ? 1.1 : 1.0;
    return { dmg: base * stab * eff * lvMult * nightMult * 0.925, eff, stab };
  }

  // v0.6.292 实机核心规则常量（与 model-data.js 对齐，统一驱动全站 UI 与计算逻辑）
  const GAME_RULES_V61 = {
    UNDERGROUND_DAILY_RUNS: 10, // 基础 8 + 槽位加赠 [1,1,0] = 10 趟/天
    UNDERGROUND_SLOTS: 4,
    UNDERGROUND_MAX_FLOORS: 1000,
    ELITE_FRAME_TIERS: [5], // 常规神兽与联盟精英：I–IV 全宝石，仅 V 阶给边框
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
    if (optCaveFromEl) {
      optCaveFromEl.hidden = activeOptMode !== "cave";
    }
    const EXTRA = window.POKECATCH_EDISON_EXTRA || null;
    if (activeOptMode === "boss") {
      optTargetEl.innerHTML = renderBossOptGroups("id");
    } else if (activeOptMode === "cave") {
      optTargetEl.innerHTML = caveThemeTargets.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
    } else if (activeOptMode === "world") {
      optTargetEl.innerHTML = [
        `<option value="shield_r0">护盾破盾 · 18人3队（裸 R0）</option>`,
        `<option value="shield_r1">护盾破盾 · 18人3队（全异色·R1）</option>`,
        `<option value="shield_r2">护盾破盾 · 18人3队（全异色·R2）</option>`,
        `<option value="shield_r5" selected>护盾破盾 · 18人3队（全异色·R5 终局）</option>`,
        `<option value="capture_speed">捕获战 · Lv.100 R5 全异色速攻队</option>`,
        `<option value="capture_budget">捕获战 · 零宝石 R0 参考队</option>`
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
        .map((t) => `<option value="${t.id}">今日属性 · ${t.name}系</option>`)
        .join("");
      const todayCandy = resolveTodayCandy(getParisSchedule().date);
      const prefType = todayCandy.type;
      if (prefType && typeNameMap[prefType]) {
        optTargetEl.value = prefType;
      }
    }
  }

  // 跨模块通用底层规则：实机 v0.6.292 合法配队校验、区域链接分组与统一成本公式
  function groupOfReg(reg) {
    return reg === "kanto2" ? "johto" : (reg || "");
  }

  function baseSpeciesId(id) {
    const n = Number(id) || 0;
    if (n >= 90000) return 25; // 特别个体 / 插画家皮卡丘
    if (model.megaStats[n]) {
      return Math.floor((n - 70000) / 10); // 50 只 Mega / 原始回归
    }
    return n > 1000 ? Math.floor(n / 100) : n;
  }
  const SINGLE_FORM_SPECIES = new Set([386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720]);
  const TEAM_APART_PAIRS = [
    [64601, 644], // 暗黑酋雷姆 <-> 捷克罗姆
    [64602, 643]  // 焰白酋雷姆 <-> 莱希拉姆
  ];

  function isLegalTeamMember(currentMons, candMon, optsOrIsElite) {
    if (!candMon) return false;
    const opts = typeof optsOrIsElite === "object" && optsOrIsElite !== null
      ? optsOrIsElite
      : { isElite: Boolean(optsOrIsElite) };
    const isElite = Boolean(opts.isElite);
    const allowMultiMega = Boolean(opts.allowMultiMega);
    const cId = Number(candMon.id);
    const cIsMega = Boolean(model.megaStats[cId]);
    if (cIsMega && !allowMultiMega && currentMons.some((m) => model.megaStats[Number(m.id)])) return false;

    const slotKey = (mon) => {
      const id = Number(mon.id);
      if (model.megaStats[id]) return allowMultiMega ? `sp:${id}` : "mega";
      const base = baseSpeciesId(id);
      if (SINGLE_FORM_SPECIES.has(base)) return `single:${base}`;
      if (isElite) return `sp:${id}`;
      return `${mon.shiny ? "s" : "n"}:${id}`;
    };

    const cKey = slotKey(candMon);
    for (const m of currentMons) {
      if (m.uid && candMon.uid && m.uid === candMon.uid) return false;
      const mId = Number(m.id);
      for (const [a, b] of TEAM_APART_PAIRS) {
        if ((mId === a && cId === b) || (mId === b && cId === a)) return false;
      }
      if (slotKey(m) === cKey) return false;
    }
    return true;
  }

  function calcMonCost(mon, tasteMult) {
    const gemPrices = model.UNDERGROUND?.GEM_PRICE || [100, 170, 340, 1000, 5000];
    const fallbackIdx = mon.tier === "传说" ? 3 : mon.tier === "平民" ? 0 : mon.tier === "罕见" ? 1 : 2;
    const tierIdx = model.tiers?.[mon.id] ?? fallbackIdx;
    const gemCost = gemPrices[tierIdx] ?? gemPrices[2];
    const r = Number(mon.rank || 0);
    const gemsUsed = (r * (r + 1)) / 2;
    const s = mon.shiny ? 1 : 0;
    const tasteMax = model.TASTES?.MAX || 25;
    const t = tasteMult >= 1.19 ? tasteMax : tasteMult >= 1.09 ? 1 : 0;
    return gemsUsed * gemCost + 1200 * s + (t === 0 ? 0 : 20 + 6 * (t - 1));
  }

  const _fullLiveRosterCache = new Map();
  const TIER_LABEL_MAP = ["普通", "罕见", "稀有", "传说", "至尊"];

  function canMonBeShiny(id) {
    const SIM = window.POKECATCH_SIM_ENGINE;
    if (SIM && typeof SIM.canBeShiny === "function") return Boolean(SIM.canBeShiny(id));
    return Number(id) !== 90225;
  }

  function buildSimMoves(id, level) {
    const SIM = window.POKECATCH_SIM_ENGINE;
    if (!SIM?.buildMovePool || !SIM.hasMon?.(id)) return null;
    const pool = SIM.buildMovePool(id, level);
    const dmg = pool?.dmg || [];
    if (!dmg.length) return [];
    const bestByKey = new Map();
    for (let i = 0; i < dmg.length; i++) {
      const mv = dmg[i];
      const bp = mv.bp || mv.p || 0;
      const score = bp * (mv.isStab ? 1.5 : 1) * ((mv.a || 100) / 100);
      const k = `${mv.t}:${mv.c}`;
      const prev = bestByKey.get(k);
      if (!prev || score > prev.score) bestByKey.set(k, { mv, bp, score });
    }
    return [...bestByKey.values()]
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(({ mv, bp }) => [
        mv.t,
        mv.c === "p" ? "atk" : "spa",
        bp,
        model.moveNames?.[mv.key] || mv.key,
        mv.key
      ]);
  }

  function computeSaveSig() {
    if (!importedSave) return "nosave";
    const mons = importedSave.mons || [];
    let rankSum = 0;
    let shinyCnt = 0;
    for (let i = 0; i < mons.length; i++) {
      const m = mons[i];
      if (!m) continue;
      rankSum += Number(m.rank || 0);
      if (m.shiny) shinyCnt++;
    }
    const sp = importedSave.shinyProgress || {};
    const spHash = Object.keys(sp)
      .sort()
      .map((k) => `${k}:${sp[k]?.n || 0}:${Math.round((sp[k]?.bonus || 0) * 100)}`)
      .join(",");
    return `${mons.length}:${importedSave.lv100Count || 0}:${rankSum}:${shinyCnt}:${importedSave.dexCount || 0}:${spHash}:${lastAppliedSig.length}`;
  }

  function getFullLiveRoster(opts) {
    const viableOnly = opts?.viableOnly !== false;
    const cacheKey = viableOnly ? "viable" : "all";
    if (_fullLiveRosterCache.has(cacheKey)) return _fullLiveRosterCache.get(cacheKey);
    const SIM = window.POKECATCH_SIM_ENGINE;
    const monDex = window.POKECATCH_EDISON_DATA?.monDex || {};
    const rosterById = new Map();
    for (const m of data.optimizerRoster || []) {
      if (!rosterById.has(m.id)) rosterById.set(m.id, m);
    }
    let ids;
    if (SIM && typeof SIM.combatDexIds === "function") {
      ids = SIM.combatDexIds({ viableOnly });
    } else {
      const idSet = new Set([
        ...(data.optimizerRoster || []).map((m) => m.id),
        ...Object.keys(model.tiers || {}).map(Number),
        ...(model.mega || [])
      ]);
      ids = [...idSet].filter((id) => (SIM?.hasMon ? SIM.hasMon(id) : Boolean(rosterById.get(id))));
    }

    const list = [];
    for (let i = 0; i < ids.length; i++) {
      const id = Number(ids[i]);
      const simInfo = SIM?.monInfo?.(id);
      const rMon = rosterById.get(id);
      const dm = monDex[id];
      const base = simInfo?.b || rMon?.base || dm?.b || dm?.base;
      const types = simInfo?.t || rMon?.types || dm?.t || dm?.types || ["normal"];
      if (!base) continue;
      let moves = buildSimMoves(id, 100);
      if (!moves || !moves.length) moves = rMon?.moves || dm?.m || [];
      if (!moves.length && viableOnly) continue;
      const isLeg = Boolean(simInfo?.l || dm?.legend || rMon?.tier === "传说");
      const isMega = Boolean(model.megaStats[id]);
      const tierIdx = model.tiers?.[id];
      const tier = isLeg
        ? "传说"
        : isMega
          ? "Mega"
          : (tierIdx != null && TIER_LABEL_MAP[tierIdx]) || rMon?.tier || dm?.r || "常规";
      const shiny = canMonBeShiny(id);
      list.push({
        id,
        name: getMonName(id),
        tier,
        types,
        base,
        moves: moves.length ? moves : [["normal", "atk", 50, "撞击", "tackle"]],
        level: 100,
        rank: 5,
        shiny,
        shinyBonus: shiny ? 0.20 : 0,
        fromSave: false
      });
    }
    _fullLiveRosterCache.set(cacheKey, list);
    return list;
  }

  function getCandidateRoster(poolMode) {
    const mode = normalizePoolMode(poolMode);
    if (mode !== "save") {
      return getFullLiveRoster({ viableOnly: true });
    }
    if (!importedSave || !Array.isArray(importedSave.mons)) return [];
    const SIM = window.POKECATCH_SIM_ENGINE || null;
    const rosterById = new Map();
    for (const mon of data.optimizerRoster) {
      if (!rosterById.has(mon.id)) rosterById.set(mon.id, mon);
    }
    const monDex = window.POKECATCH_EDISON_DATA?.monDex || {};
    const scoreRaw = (m) => (m.rank || 0) * 1e6 + (m.level || 0) * 1e3 + (m.shiny ? 500 : 0) + (m.shinyBonus || 0) * 100;
    // Keep best PC-available normal copy AND best PC-available shiny copy per exact species id
    const bestByVariant = new Map();
    for (const rawMon of importedSave.mons) {
      if (!rawMon || !rawMon.id || rawMon.activity) continue;
      const id = Number(rawMon.id);
      const isShiny = Boolean(rawMon.shiny) && canMonBeShiny(id);
      const key = `${id}:${isShiny ? 1 : 0}`;
      const prev = bestByVariant.get(key);
      if (!prev || scoreRaw(rawMon) > scoreRaw(prev)) bestByVariant.set(key, rawMon);
    }
    const list = [];
    for (const rawMon of bestByVariant.values()) {
      const id = Number(rawMon.id);
      const level = Math.max(1, Math.min(100, Number(rawMon.level || 1)));
      const rank = Math.max(0, Math.min(5, Number(rawMon.rank || 0)));
      const shiny = Boolean(rawMon.shiny) && canMonBeShiny(id);
      const shinyBonus = shiny ? Number(rawMon.shinyBonus || 0) : 0;
      const saveTaste = rawMon.taste || null;
      const rMon = rosterById.get(id);
      const dm = monDex[id];
      const simInfo = SIM?.monInfo?.(id);
      const simMoves = buildSimMoves(id, level);
      if (rMon) {
        const moves = simMoves !== null ? simMoves : rMon.moves;
        if (!moves || !moves.length) continue;
        const tier = simInfo?.l ? "传说" : rMon.tier;
        list.push({ ...rMon, tier, moves, level, shinyBonus, shiny, rank, saveTaste, uid: rawMon.uid, reg: rawMon.reg, activity: rawMon.activity, activityTheme: rawMon.activityTheme, fromSave: true });
        continue;
      }
      const base = simInfo?.b || dm?.b || dm?.base;
      const types = simInfo?.t || dm?.t || dm?.types || ["normal"];
      const moves = simMoves !== null ? simMoves : dm?.m;
      if (!base || !moves || !moves.length) continue;
      const isMega = Boolean(model.megaStats[id]);
      const tierIdx = model.tiers?.[id];
      list.push({
        id,
        name: dm?.n || dm?.name || getMonName(id),
        tier: (simInfo?.l || dm?.legend) ? "传说" : isMega ? "Mega" : ((tierIdx != null && TIER_LABEL_MAP[tierIdx]) || dm?.r || "常规"),
        types,
        base,
        moves,
        level,
        shinyBonus,
        shiny,
        rank,
        saveTaste,
        uid: rawMon.uid,
        reg: rawMon.reg,
        activity: rawMon.activity,
        activityTheme: rawMon.activityTheme,
        fromSave: true
      });
    }
    return list;
  }

  function getSaveCaveInstances() {
    if (!importedSave || !Array.isArray(importedSave.mons)) return [];
    const SIM = window.POKECATCH_SIM_ENGINE || null;
    const rosterById = new Map();
    for (const m of data.optimizerRoster) {
      if (!rosterById.has(m.id)) rosterById.set(m.id, m);
    }
    const monDex = window.POKECATCH_EDISON_DATA?.monDex || {};
    const linkTo = importedSave.link?.to || null;
    const instances = [];
    importedSave.mons.forEach((rawMon, idx) => {
      if (!rawMon || !rawMon.id || rawMon.activity) return;
      if (linkTo && ((linkTo === "sinnoh") !== (groupOfReg(rawMon.reg) === linkTo))) return;
      const id = Number(rawMon.id);
      const level = Math.max(1, Math.min(100, Number(rawMon.level || 1)));
      const rank = Math.max(0, Math.min(5, Number(rawMon.rank || 0)));
      const shiny = Boolean(rawMon.shiny) && canMonBeShiny(id);
      const shinyBonus = shiny ? Number(rawMon.shinyBonus || 0) : 0;
      const saveTaste = rawMon.taste || null;
      const instanceKey = rawMon.uid ? `uid:${rawMon.uid}` : `idx:${idx}`;
      const rMon = rosterById.get(id);
      const dm = monDex[id];
      const simInfo = SIM?.monInfo?.(id);
      const simMoves = buildSimMoves(id, level);
      if (rMon) {
        const moves = simMoves !== null ? simMoves : rMon.moves;
        if (!moves || !moves.length) return;
        const tier = simInfo?.l ? "传说" : rMon.tier;
        instances.push({
          ...rMon,
          tier,
          moves,
          level,
          rank,
          shiny,
          shinyBonus,
          saveTaste,
          uid: rawMon.uid,
          reg: rawMon.reg,
          activity: rawMon.activity,
          activityTheme: rawMon.activityTheme,
          instanceKey,
          fromSave: true
        });
        return;
      }
      const base = simInfo?.b || dm?.b || dm?.base;
      const types = simInfo?.t || dm?.t || dm?.types || ["normal"];
      const moves = simMoves !== null ? simMoves : dm?.m;
      if (!base || !moves || !moves.length) return;
      const isMega = Boolean(model.megaStats[id]);
      const tierIdx = model.tiers?.[id];
      instances.push({
        id,
        name: dm?.n || dm?.name || getMonName(id),
        tier: (simInfo?.l || dm?.legend) ? "传说" : isMega ? "Mega" : ((tierIdx != null && TIER_LABEL_MAP[tierIdx]) || dm?.r || "常规"),
        types,
        base,
        moves,
        level,
        rank,
        shiny,
        shinyBonus,
        saveTaste,
        uid: rawMon.uid,
        reg: rawMon.reg,
        activity: rawMon.activity,
        activityTheme: rawMon.activityTheme,
        instanceKey,
        fromSave: true
      });
    });
    return instances;
  }

  function parseEdisonBuild(buildLbl, id) {
    const lbl = String(buildLbl || "");
    const rMatch = lbl.match(/R([0-5])/);
    const rank = rMatch ? Number(rMatch[1]) : 0;
    const shiny = lbl.includes("闪") && (id == null || canMonBeShiny(id));
    const shinyBonus = shiny ? 0.20 : 0;
    const tasteMult = lbl.includes("+20%") ? 1.2 : lbl.includes("+10%") ? 1.1 : 1.0;
    return { rank, shiny, shinyBonus, tasteMult };
  }

  function resolveEdisonMon(id, buildLbl, fallbackName) {
    const rosterMon = (data.optimizerRoster || []).find((m) => m.id === id);
    const dexMon = window.POKECATCH_EDISON_DATA?.monDex?.[id];
    const simInfo = window.POKECATCH_SIM_ENGINE?.monInfo?.(id);
    const baseMon = rosterMon
      ? rosterMon
      : dexMon
        ? {
            id, name: dexMon.n || dexMon.name || getMonName(id),
            tier: (simInfo?.l || dexMon.legend) ? "传说" : (dexMon.r || "常规"),
            types: dexMon.t || dexMon.types || simInfo?.t || ["normal"],
            base: dexMon.b || dexMon.base || simInfo?.b,
            moves: dexMon.m || buildSimMoves(id, 100) || []
          }
        : simInfo
          ? {
              id, name: fallbackName || getMonName(id),
              tier: simInfo.l ? "传说" : "常规",
              types: simInfo.t || ["normal"],
              base: simInfo.b,
              moves: buildSimMoves(id, 100) || []
            }
          : { id, name: fallbackName || `#${id}`, tier: "常规", types: ["normal"], base: [90, 100, 90, 100, 90, 85], moves: [["normal", "atk", 90, "主攻招式"]] };
    const { rank, shiny, shinyBonus, tasteMult } = parseEdisonBuild(buildLbl, id);
    return { ...baseMon, level: 100, rank, shiny, shinyBonus, buildTasteMult: tasteMult, buildLbl: buildLbl || "裸R0", fromSave: false };
  }
  const optDetailsDrawerEl = document.getElementById("opt-details-drawer");

  const candyDay = document.getElementById("candy-day");
  const candyCamp = document.getElementById("candy-camp");
  const candyCap = document.getElementById("candy-cap");
  let candySave;
  for (const input of [candyDay, candyCamp, candyCap]) {
    if (input) input.addEventListener("change", renderOptimizer);
  }

  function renderOptimizer() {
    const isCandy = activeOptMode === "candy";
    const candyPlanEl = document.getElementById("candy-plan");
    if (candyPlanEl) candyPlanEl.hidden = !isCandy;
    const shield = activeOptMode === "world" && optTargetEl.value.startsWith("shield");
    optNightEl.disabled = shield || activeOptMode === "bloc";
    optStatusEl.disabled = activeOptMode !== "boss";
    const rawPoolMode = normalizePoolMode(optPoolEl?.value);
    const saveFallback = rawPoolMode === "save" && !importedSave;
    const poolMode = saveFallback ? "live" : rawPoolMode;
    const live = poolMode === "live";
    if (optTasteEl) optTasteEl.disabled = shield || (poolMode === "save" && ["candy","world","bloc","league","cave"].includes(activeOptMode));
    if (document.getElementById("mode-note")) window.GuideModels.modeNote(activeOptMode, importedSave);
    setOptBottomNotes("");
    if (optFilterStripEl) optFilterStripEl.hidden = activeOptMode === "boss";
    if (bossPickerWrapEl) {
      if (activeOptMode === "boss") renderBossPicker(true);
      else bossPickerWrapEl.hidden = true;
    }
    if (optCaveMultiSquadEl && (activeOptMode !== "cave" || poolMode !== "save" || !importedSave)) {
      optCaveMultiSquadEl.hidden = true;
      optCaveMultiSquadEl.innerHTML = "";
    }
    if (optCaveLootEl && activeOptMode !== "cave") {
      optCaveLootEl.hidden = true;
      optCaveLootEl.innerHTML = "";
    }
    const poolLabel = poolMode === "save" ? "我的存档最优解" : "全图鉴满配（Lv.100 R5 ★）";
    const night = optNightEl.checked;
    const tasteMult = !optTasteEl || optTasteEl.disabled ? 1 : Number(optTasteEl.value || 1);
    const tasteTagLabel = tasteMult > 1 ? ` · 口味 ×${tasteMult.toFixed(1)}` : "";
    if (optDetailsDrawerEl) optDetailsDrawerEl.open = poolMode === "save";
    if (optTestedTiersEl) optTestedTiersEl.innerHTML = "";

    const candidates = getCandidateRoster(poolMode);

    if (activeOptMode === "boss") {
      const EDISON = window.POKECATCH_EDISON_DATA || null;
      const bossId = Number(optTargetEl.value);
      const boss = data.bossProfiles.find((b) => b.id === bossId) || data.bossProfiles[0];
      const isMegaBoss = Boolean(model.megaStats[boss.id]);
      const rawEliteTier = Math.min(5, Math.max(0, Number(optBossTierEl?.value || 0)));
      const noEliteMode = !isMegaBoss && boss.hasElite === false && rawEliteTier >= 1;
      const eliteTier = isMegaBoss ? Math.max(1, rawEliteTier) : (noEliteMode ? 0 : rawEliteTier);
      if (isMegaBoss && optBossTierEl && Number(optBossTierEl.value) < 1) optBossTierEl.value = String(eliteTier);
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
      const ELITE_RESIST = [1, 0.92, 0.84, 0.76, 0.68, 0.60];
      const eliteStatusCap = ELITE_RESIST[eliteTier] ?? 1;

      const CC_ROLES = {
        "败露球菇": "sleep", "妙蛙花": "sleep", "罗丝雷朵": "sleep",
        "自爆磁怪": "para", "捷克罗姆": "para", "雷公": "para", "闪电鸟": "para",
        "耿鬼": "confuse", "双弹瓦斯": "confuse"
      };
      function moveAcc(pow) {
        const [p0, p1, aMin] = [40, 150, 80];
        if (pow <= p0) return 1.0;
        if (pow >= p1) return aMin / 100;
        return (100 - ((pow - p0) / (p1 - p0)) * (100 - aMin)) / 100;
      }

      // v0.6.292: bosses do not ban player from bringing the same species
      const bossGenReg = { 1: "kanto", 2: "johto", 3: "hoenn", 4: "sinnoh", 5: "unova", 6: "kalos" }[boss.gen || 1] || null;
      const bossLinkTo = poolMode === "save" ? importedSave?.link?.to : null;
      const legalCandidates = bossLinkTo && bossGenReg
        ? candidates.filter((m) => (bossLinkTo === bossGenReg) === (groupOfReg(m.reg) === bossLinkTo))
        : candidates;
      function scoreBossMon(mon, monTasteMult = tasteMult) {
        const rawRank = Number(mon.rank || 0);
        const effRank = eliteTier >= 1 && rawRank > eliteTier
          ? eliteTier + (rawRank - eliteTier) * (model.ELITE?.OVER ?? 0.1)
          : rawRank;
        const stA = calcFullStats(mon.base, mon.level, mon.shiny, effRank, true, mon.shinyBonus);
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
          id: mon.id, level: mon.level || 100, rank: mon.rank || 0, shiny: Boolean(mon.shiny), shinyBonus: mon.shinyBonus, taste: mon.saveTaste || null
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
          statusDot = Math.round(bossEstHp * 0.17 * eliteStatusCap * Math.min(1, survTurns / FIGHT_ROUNDS));
          statusLabel = "中毒 · 全队受特攻-25%";
          debuffBonus = bossIsSpecial ? 800 : 150;
        } else if (useStatusModel && monStatus === "burn" && !bossImmuneBurn) {
          activeStatus = "burn";
          statusDot = Math.round(bossEstHp * 0.11 * eliteStatusCap * Math.min(1, survTurns / FIGHT_ROUNDS));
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
          if (!isLegalTeamMember(top6.map((x) => x.mon), cand.mon, { isElite: eliteTier >= 1 })) continue;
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
        if (!isLegalTeamMember(top6.map((x) => x.mon), item.mon, { isElite: eliteTier >= 1 })) continue;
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
                  const d = Math.round(u.bestRawHit * dmgMult * (0.85 + rand() * 0.15));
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
                const cd = Math.max(1, Math.round(mv.dmg * 0.05 * debuff * pDefDeb * (0.85 + rand() * 0.15)));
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
                  const ud = Math.max(1, Math.round(mv.dmg * 0.70 * debuff * pDefDeb * (0.85 + rand() * 0.15)));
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
                  const nd = Math.max(1, Math.round(mv.dmg * 0.38 * debuff * pDefDeb * (0.85 + rand() * 0.15)));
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
            shiny: Boolean(mon.shiny), shinyBonus: mon.shinyBonus,
            taste: mon.saveTaste || null,
            _mon: mon
          };
        }
        const mainStat = (mon.base?.[1] || 0) >= (mon.base?.[3] || 0) ? "atk" : "spa";
        return {
          id: mon.id,
          level: mon.level || 100,
          rank: mon.rank || 0,
          shiny: Boolean(mon.shiny), shinyBonus: mon.shinyBonus,
          tastePct: Math.max(mon.buildTasteMult || 1, tasteMult) - 1,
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
      const bossSaveSig = computeSaveSig();
      const makeBossOptKey = (targetTier, cacheTag, candLen) => {
        const tierMaxLeg = targetTier >= 1 ? model.ELITE.LEGENDS : 6;
        return `${boss.id}:${targetTier}:${cacheTag}:${candLen}:${tierMaxLeg}:${tasteMult}:${night ? 1 : 0}:${useStatusModel ? 1 : 0}:${bossSaveSig}`;
      };
      const solveExactBossTeam = (candMons, cacheTag, targetTier = eliteTier) => {
        if (!window.POKECATCH_SIM_ENGINE?.optimizeBossSquad || !window.POKECATCH_SIM_ENGINE.hasBoss(boss.id) || !candMons.length) {
          return null;
        }
        const cache = (window._bossOptCache ||= new Map());
        const tierMaxLeg = targetTier >= 1 ? model.ELITE.LEGENDS : 6;
        const key = makeBossOptKey(targetTier, cacheTag, candMons.length);
        if (cache.has(key)) return cache.get(key);
        const specs = candMons.map(toExactSpec);
        const res = window.POKECATCH_SIM_ENGINE.optimizeBossSquad(boss.id, targetTier, specs, {
          maxLeg: tierMaxLeg,
          night: night ? true : undefined,
          useStatus: useStatusModel,
          isLegal: (chosen, cand) => isLegalTeamMember(chosen.map((s) => s._mon), cand._mon, { isElite: targetTier >= 1 })
        });
        if (res && res.squad?.length) {
          if (cache.size > 240) cache.clear();
          cache.set(key, res);
          return res;
        }
        return null;
      };

      // In save mode (or when no preset Edison squad is used), optimize top6 directly with the exact game combat engine!
      let exactOptRes = null;
      if (live || poolMode === "save" || !edisonBoss) {
        exactOptRes = solveExactBossTeam(legalCandidates, poolMode);
        if (exactOptRes && exactOptRes.squad?.length) {
          const byMon = new Map(scored.map((it) => [it.mon, it]));
          const optItems = exactOptRes.squad
            .map((sp) => byMon.get(sp._mon) || scored.find((it) => it.mon.id === sp.id && Boolean(it.mon.shiny) === Boolean(sp.shiny)) || scored.find((it) => it.mon.id === sp.id))
            .filter(Boolean);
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
            if (!isLegalTeamMember(others.map((x) => x.mon), cand.mon, { isElite: eliteTier >= 1 })) continue;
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

      const ratePrefix = poolMode === "save" ? "存档胜率" : "100局胜率";
      let verdictHtml = "";
      if (sim.winRate >= 85) {
        verdictHtml = `<span class="tag tag-teal">${ratePrefix} ${sim.winRate.toFixed(0)}% · 均倒 ${sim.avgKOs.toFixed(1)} 只</span>`;
      } else if (sim.winRate >= 40) {
        verdictHtml = `<span class="tag tag-gold">${ratePrefix} ${sim.winRate.toFixed(0)}% · 均倒 ${sim.avgKOs.toFixed(1)} 只 · 建议补口味/升阶</span>`;
      } else {
        const recRank = Math.min(5, Math.max(2, eliteTier));
        verdictHtml = `<span class="tag tag-red">${ratePrefix} ${sim.winRate.toFixed(0)}% · 建议主力升至 R${recRank} + 口味 +20%</span>`;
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
      const histKey = `${boss.id}:${eliteTier}:hist`;
      const activeHistIdx =
        live && window._bossVariantSel?.key === histKey && window._bossVariantSel.idx >= 0 && window._bossVariantSel.idx < curVars.length
          ? window._bossVariantSel.idx
          : -1;
      const selectedVar = activeHistIdx >= 0 && curVars[activeHistIdx]?.ids?.length ? curVars[activeHistIdx] : null;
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
        : null;
      const edMinTeam = edisonBoss?.min?.[eliteTier] || edisonBoss?.steady?.[eliteTier] || null;
      const noEliteTag = noEliteMode ? `<span class="tag tag-gold">无独立精英 · 普通</span>` : "";

      const bossBottomNotes = [];
      if (noEliteMode) bossBottomNotes.push(`<p class="region-summary">该神兽暂无独立精英关，已按普通难度（×1.00）求解。</p>`);
      if (statusNote) bossBottomNotes.push(`<p class="region-summary">异常策略：${statusNote.replace(/^ · /, "")}</p>`);
      if (bossBottomNotes.length) setOptBottomNotes(bossBottomNotes.join(""));

      let tableRowsSource = scored;
      let tablePickedSet = top6Set;
      let tableRealRounds = realRounds;

      if (optTestedTiersEl) {
        const useSaveTierRates = Boolean(importedSave && poolMode === "save");
        const tierRateTone = (wr) => (wr >= 85 ? "is-pass" : wr >= 40 ? "is-mid" : "is-low");
        let cachedEliteSaveSpecs = null;
        const getBossSaveTierSim = (idx) => {
          if (idx === eliteTier) {
            return { winRate: Math.round(sim.winRate || 0), avgTurns: Number(sim.avgTurns || 0).toFixed(1) };
          }
          const optCache = window._bossOptCache;
          const optHit = optCache?.get(makeBossOptKey(idx, "save", legalCandidates.length));
          if (optHit?.sim) {
            return { winRate: Math.round(optHit.sim.winRate || 0), avgTurns: Number(optHit.sim.avgTurns || 0).toFixed(1) };
          }
          const tierCache = (window._bossSaveTierCache ||= new Map());
          const tKey = `${boss.id}:${idx}:${bossSaveSig}:${night ? 1 : 0}:${useStatusModel ? 1 : 0}`;
          if (tierCache.has(tKey)) return tierCache.get(tKey);
          if (!window.POKECATCH_SIM_ENGINE?.hasBoss(boss.id) || !legalCandidates.length) return null;

          let out = null;
          if (idx === 0) {
            const normRes = solveExactBossTeam(legalCandidates, "save", 0);
            if (normRes?.sim) {
              out = { winRate: Math.round(normRes.sim.winRate || 0), avgTurns: Number(normRes.sim.avgTurns || 0).toFixed(1) };
            }
          } else {
            if (!cachedEliteSaveSpecs) {
              if (eliteTier >= 1 && exactOptRes?.squad?.length) {
                cachedEliteSaveSpecs = exactOptRes.squad;
              } else {
                const e1 = solveExactBossTeam(legalCandidates, "save", 1);
                cachedEliteSaveSpecs = e1?.squad?.length ? e1.squad : top6.map((it) => toExactSpec(it.mon));
              }
            }
            if (cachedEliteSaveSpecs?.length) {
              const sRes = window.POKECATCH_SIM_ENGINE.simulateBossSquad(boss.id, idx, cachedEliteSaveSpecs, 50, exactSimOpts);
              if (sRes && sRes.valid) {
                out = { winRate: Math.round(sRes.winRate || 0), avgTurns: Number(sRes.avgTurns || 0).toFixed(1) };
              }
            }
          }
          if (out) {
            if (tierCache.size > 300) tierCache.clear();
            tierCache.set(tKey, out);
          }
          return out;
        };

        const ladderHtml = eliteLabels
          .map((lbl, idx) => {
            const info = bvAll?.[idx] || null;
            const steadyRef = edisonBoss?.steady?.[idx] || edisonBoss?.min?.[idx];
            const isAct = idx === eliteTier;
            const disabled = (idx === 0 && isMegaBoss) || (idx >= 1 && boss.hasElite === false) || (Boolean(bvAll) && !info);
            if (disabled) {
              return `<button type="button" class="tier-step-btn is-disabled" disabled><span class="tier-step-name">${lbl}</span><span class="tier-step-rank">${idx === 0 && isMegaBoss ? "无普通模式" : "无独立精英"}</span><span class="tier-step-meta">—</span></button>`;
            }
            const rankStr = `敌 R${idx}`;
            const tierMultStr = `×${Math.pow(1.15, idx).toFixed(2)}`;
            const tierRewardStr = idx === 0
              ? "不限传说"
              : isMegaBoss
                ? (GAME_RULES_V61.MEGA_RAID_FRAME_TIERS.includes(idx) ? "专属边框" : "至尊宝石")
                : (GAME_RULES_V61.ELITE_FRAME_TIERS.includes(idx) ? "专属边框" : "传说宝石");
            const subStr = `${tierMultStr} · ${tierRewardStr}`;
            const tipStr = `${lbl}（敌 R${idx} · ${tierMultStr} · ${idx === 0 ? "不限传说" : "限1传说"} · ${tierRewardStr}${info?.minTier ? ` · 历史无Mega参考门槛：${info.minTier}` : ""}）`;
            let metaCls = "";
            let metaText = "";
            if (useSaveTierRates) {
              const svT = getBossSaveTierSim(idx);
              if (svT) {
                metaCls = tierRateTone(svT.winRate);
                metaText = `存档 ${svT.winRate}% · ${svT.avgTurns}回`;
              } else {
                metaText = "存档待测";
              }
            } else if (isAct && !edTeam) {
              const wr = Math.round(sim.winRate || 0);
              metaCls = tierRateTone(wr);
              metaText = `全图鉴 ${wr}% · ${Number(sim.avgTurns || 0).toFixed(1)}回`;
            } else if (steadyRef) {
              metaText = `全图鉴参考 ${steadyRef.wr}% · ${steadyRef.turns}回`;
            } else if (info?.minCost != null) {
              metaText = `参考成本 ${info.minCost.toLocaleString("zh-CN")}`;
            } else {
              metaText = idx === 0 ? "普通难度" : `精英 ${idx} 阶`;
            }
            return `<button type="button" class="tier-step-btn ${isAct ? "is-active" : ""}" data-tier-step="${idx}" title="${esc(tipStr)}">
              <span class="tier-step-name">${lbl}</span>
              <span class="tier-step-rank">${esc(rankStr)}</span>
              <span class="tier-step-sub">${esc(subStr)}</span>
              <span class="tier-step-meta ${metaCls}">${metaText}</span>
            </button>`;
          })
          .join("");

        // 实时计算「我的存档最优 6 人队」的 100 局模拟胜率卡片
        let saveCardHtml = "";
        if (importedSave) {
          let svTeam = top6;
          let svSim = sim;
          if (poolMode !== "save") {
            const svLinkTo = importedSave?.link?.to || null;
            const svCands = getCandidateRoster("save").filter((m) =>
              !svLinkTo || !bossGenReg || (svLinkTo === bossGenReg) === (groupOfReg(m.reg) === svLinkTo)
            );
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
                  if (!isLegalTeamMember(svTop6.map((x) => x.mon), item.mon, { isElite: eliteTier >= 1 })) continue;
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
            saveCardHtml = `<button type="button" class="variant-card is-clickable is-save-card ${isSaveActive ? "is-rec" : ""}" data-boss-variant="save" title="切换至我的存档最优 6 人队">
              <div class="variant-card-head">
                <span class="tag ${isSaveActive ? "tag-teal" : "tag-purple"}">我的存档最优 · 最高 R${svMaxRank}</span>
                <span class="tag ${svWrCls}">存档 ${svWr}% · ${svTurns}回</span>
              </div>
              <div class="variant-card-sum">均倒 ${svKOs} 只 · 共 ${svRankSum} 阶 · ${svShinyCnt} 闪 · ${svTasteCnt} 口味 · ${svLegCnt} 传说</div>
            </button>`;
          }
        }

        const isLiveActive = live && !edTeam;
        const liveCardHtml = `<button type="button" class="variant-card is-clickable ${isLiveActive ? "is-rec" : ""}" data-boss-variant="live" title="切换至全图鉴满配最优解（Lv.100 R5 全异色 · 含闪光神兽 & 50 Mega）">
          <div class="variant-card-head">
            <span class="tag ${isLiveActive ? "tag-teal" : "tag-cobalt"}">全图鉴满配 · Lv.100 R5 ★</span>
            ${isLiveActive ? `<span class="tag ${sim.winRate >= 85 ? "tag-teal" : sim.winRate >= 40 ? "tag-gold" : "tag-red"}">胜率 ${Math.round(sim.winRate)}% · ${sim.avgTurns.toFixed(1)}回</span>` : `<span class="tag tag-muted">实时求解</span>`}
          </div>
          <div class="variant-card-sum">全图鉴 + 形态 + 50 Mega（含闪光神兽 · 异色+20%）实时模拟最优 6 人队</div>
        </button>`;

        const varsHtml = curVars.length || saveCardHtml || liveCardHtml
          ? `<div class="variant-compare-panel">
              <div class="variant-compare-title">
                <span>方案对比（${eliteLabels[eliteTier]}）</span>
              </div>
              <div class="variant-compare-grid">
                ${saveCardHtml}
                ${liveCardHtml}
                ${curVars
                  .map((v, idx) => {
                    const isSel = idx === activeHistIdx;
                    const wrTag = v.wr >= 85 ? "tag-teal" : v.wr >= 40 ? "tag-gold" : "tag-red";
                    return `<button type="button" class="variant-card is-clickable ${isSel ? "is-rec" : ""}" data-boss-variant="${idx}" title="查看历史参考方案：${esc(v.tag || `方案 #${idx + 1}`)}">
                      <div class="variant-card-head">
                        <span class="tag ${isSel ? "tag-teal" : "tag-cobalt"}">${esc(v.tag || `参考 #${idx + 1}`)} · ${esc(v.tier)}</span>
                        <span class="tag ${wrTag}">参考 ${v.wr}% · ${v.turns}回</span>
                      </div>
                      <div class="variant-card-sum">${esc(v.summary || "全员裸面板 R0")}</div>
                    </button>`;
                  })
                  .join("")}
              </div>
            </div>`
          : "";
        optTestedTiersEl.innerHTML = `<div class="tier-ladder-strip">${ladderHtml}</div>${varsHtml}`;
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
        const edSim = runExactBossSim(edScored, 100) || simulateSquad(edScored, 100);
        const edIdSet = new Set(edTeam.ids);
        tableRealRounds = Math.max(1, Math.round(edSim.avgTurns));
        tablePickedSet = new Set(edScored);
        tableRowsSource = [...edScored, ...scored.filter((x) => !edIdSet.has(x.mon.id))];

        const wrCls = edSim.winRate >= 85 ? "tag-teal" : edSim.winRate >= 40 ? "tag-gold" : "tag-red";
        const minNote = edMinTeam && edMinTeam.cost < edTeam.cost
          ? `旧榜参考成本 ${edMinTeam.cost.toLocaleString("zh-CN")} (${edMinTeam.wr}%)`
          : `全员 ${esc(edTeam.tier || "裸R0")}`;
        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">挑战目标 · ${eliteLabels[eliteTier]}</div>
              <div class="opt-kpi-val">${esc(boss.name.split(" (")[0])} <span class="tag tag-muted">×${eliteMult.toFixed(2)}</span></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">血量 <strong>${(edSim.bossHp || bossEstHp).toLocaleString("zh-CN")} HP</strong>${eliteTier >= 1 ? " · 限1传说" : ""} ${noEliteTag}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">100局胜率</div>
              <div class="opt-kpi-val"><span class="tag ${wrCls}">胜率 ${edSim.winRate}%${edSim.avgKOs != null ? ` · 均倒 ${edSim.avgKOs} 只` : ""}</span></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${minNote}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">均耗时 / 成本分</div>
              <div class="opt-kpi-val">均 ${edSim.avgTurns} 回合 <span class="tag tag-cobalt">成本 ${edTeam.cost.toLocaleString("zh-CN")}</span></div>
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
            const ownVar = importedSave?.ownedByVariant?.get(`${mId}:${item.mon.shiny ? 1 : 0}`) || null;
            const ownBadge = ownVar
              ? `<span class="tag tag-teal">${item.mon.shiny ? "已有闪" : "已有"} Lv.${ownVar.maxLevel}</span>`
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
              <div class="opt-kpi-label">挑战目标 · ${eliteLabels[eliteTier]}（${poolLabel}）</div>
              <div class="opt-kpi-val">${esc(boss.name.split(" (")[0])} <span class="tag tag-muted">×${eliteMult.toFixed(2)}</span></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">血量 <strong>${(exactMain?.bossHp || bossEstHp).toLocaleString("zh-CN")} HP</strong>${eliteTier >= 1 ? " · 限1传说" : ""}${tasteTagLabel} ${noEliteTag}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">100局胜率 / 养成成本</div>
              <div class="opt-kpi-val">${verdictHtml}</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">养成成本分：<strong>${teamCost.toLocaleString("zh-CN")}</strong>${teamCost === 0 ? (eliteTier >= 1 ? "（无额外养成）" : "（裸R0零成本）") : ""}</div>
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
          .map((item, i) => {
            const monBadge = item.mon.fromSave
              ? `Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}${item.mon.shiny ? " ★" : ""}`
              : `Lv.${item.mon.level || 100} R${item.mon.rank ?? 5}${item.mon.shiny ? " ★" : ""}`;
            return renderRichPokeCard({
              id: item.mon.id,
              name: item.mon.name,
              slotLabel: `#${i + 1}`,
              slotTone: "is-red",
              badgeHtml: `<span class="tag tag-cobalt">${monBadge}</span>`,
              shiny: item.mon.shiny,
              mon: item.mon.fromSave ? item.mon : null,
              fromSave: Boolean(item.mon.fromSave),
              reason: bossReason(item),
              metaLeft: `输出 <strong>${item.totalDmg.toLocaleString("zh-CN")}</strong> · 单发 ${item.hit}(×${item.eff})`,
              metaRight: `站场 <strong>${item.simTurns}回</strong> · 存${item.simSurvPct}%(-${item.simTaken})`
            });
          })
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
                ? `Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}${item.mon.shiny ? " ★" : ""}`
                : `Lv.${item.mon.level || 100} R${item.mon.rank ?? 5}${item.mon.shiny ? " ★" : ""}`;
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
      const SIM = window.POKECATCH_SIM_ENGINE || null;

      // 构建该主题实测单宠推层映射（id -> { id, name, flavor, leg, r0, r5 }）
      const soloPoolAll = [
        ...(EDISON_UG?.legPool || []),
        ...(EDISON_UG?.nonLegPool || [])
      ];
      const soloMap = new Map(soloPoolAll.map((m) => [m.id, m]));

      const foeStats = calcFullStats([95, 95, 95, 95, 95, 85], 100, false, 0, false);
      function scoreCaveMon(mon) {
        const stA = calcFullStats(mon.base, mon.level, mon.shiny, mon.rank, false, mon.shinyBonus);
        if (mon.saveTaste && typeof mon.saveTaste === "object") {
          const statKeys = ["hp", "atk", "def", "spa", "spd", "spe"];
          for (let si = 1; si <= 5; si++) {
            stA[si] = Math.floor(stA[si] * getSaveTasteStatMult(mon.saveTaste, statKeys[si]));
          }
        }
        const sim = soloMap.get(mon.id);
        let estFloor = 0;
        if (sim) {
          const rankFrac = Math.min(5, Math.max(0, Number(mon.rank || 0))) / 5;
          const lvScale = Math.min(1, (mon.level || 100) / 100);
          const shinyBonus = mon.shiny ? 1 + (mon.shinyBonus ?? 0.1) : 1;
          estFloor = Math.round((sim.r0 + (sim.r5 - sim.r0) * rankFrac) * lvScale * shinyBonus);
        }
        let avgLossPct = 0;
        let avgHit = 0;
        let avgRatio = 0;
        let mainCat = mon.moves[0]?.[1] || "atk";
        let bestMoveLabel = mon.moves[0]?.[3] || "主攻";
        let bestMoveDmg = 0;
        for (const ft of theme.enemyTypes) {
          let bestA = 1;
          for (const [mt, cat, p, mLabel] of mon.moves) {
            const atkVal = (cat === "atk" ? stA[1] : stA[3]) * (mon.fromSave ? 1 : tasteMult);
            const r = calcExpectedHit(mon.level, atkVal, p, mon.types, mt, 100, cat === "atk" ? foeStats[2] : foeStats[4], [ft], false);
            if (r.dmg > bestA) {
              bestA = r.dmg;
              mainCat = cat;
              if (r.dmg > bestMoveDmg) {
                bestMoveDmg = r.dmg;
                bestMoveLabel = mLabel || bestMoveLabel;
              }
            }
          }
          const fPhys = calcExpectedHit(100, foeStats[1], 85, [ft], ft, mon.level, stA[2], mon.types, false).dmg;
          const fSpec = calcExpectedHit(100, foeStats[3], 85, [ft], ft, mon.level, stA[4], mon.types, false).dmg;
          const foeDmg = Math.max(1, (fPhys + fSpec) / 2);
          const turnsToKill = Math.max(0.15, (foeStats[0] * 2.5) / Math.max(1, bestA));
          const turnsToDie = stA[0] / foeDmg;
          const speMult = stA[5] >= foeStats[5] ? 1.10 : 0.94;
          avgRatio += (turnsToDie / turnsToKill) * speMult;
          const hitsTaken = Math.max(0.25, Math.ceil(Math.max(1, foeStats[0] / Math.max(1, bestA))) - (stA[5] >= foeStats[5] ? 1 : 0));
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
          bestMoveLabel,
          tasteRec: getTasteRec(mon.base, mainCat)
        };
      }

      const toUgSpec = (mon, itemRef) => ({
        id: mon.id,
        level: mon.level || 100,
        rank: mon.rank || 0,
        shiny: Boolean(mon.shiny),
        shinyBonus: mon.shinyBonus,
        taste: mon.saveTaste || null,
        tastePct: mon.fromSave ? 0 : (tasteMult - 1),
        tasteStat: mon.saveTaste ? null : ((mon.base?.[1] || 0) >= (mon.base?.[3] || 0) ? "atk" : "spa"),
        _instanceKey: mon.instanceKey || `id:${mon.id}`,
        _item: itemRef || null
      });

      const ugExtra = window.PLUGIN_EXTRA_DATA?.undergroundExtra || null;
      const ugExtraParts = [];
      if (ugExtra?.MILESTONES?.length) {
        const msText = ugExtra.MILESTONES.map((m) => `${m.floor ?? m.at ?? m.f ?? m[0]}F`).filter(Boolean).join("/");
        if (msText) ugExtraParts.push(`里程碑 ${msText}`);
      } else if (ugExtra) {
        ugExtraParts.push("里程碑 100/150/200F");
      }
      if (ugExtra?.MEGA_STONES) {
        const keys = Array.isArray(ugExtra.MEGA_STONES.KEYS) ? ugExtra.MEGA_STONES.KEYS.join("/") : "aerodactylite/steelixite/sablenite";
        const pct = typeof ugExtra.MEGA_STONES.RATE === "number" ? `${Math.round(ugExtra.MEGA_STONES.RATE * 100)}%` : "10%";
        const pity = ugExtra.MEGA_STONES.PITY ? `，${ugExtra.MEGA_STONES.PITY.FROM}次起每次+${(ugExtra.MEGA_STONES.PITY.STEP * 100).toFixed(1)}%` : "";
        ugExtraParts.push(`Mega石 ${keys} (${pct}${pity})`);
      }
      if (ugExtra?.fossilShinyRule) {
        const fr = ugExtra.fossilShinyRule;
        const baseR = typeof fr === "string" ? fr : (fr.baseRate || fr.base || "1/2048");
        const fullR = typeof fr === "object" ? (fr.completeDexRate || fr.completeDex || fr.fullDex || "1/1024") : "";
        ugExtraParts.push(`化石异色 ${baseR}${fullR ? `（全图鉴 ${fullR}）` : ""}`);
      }
      const sumObj = UG_SUM?.withLegend || null;
      const caveBottomNotes = [
        `<p class="region-summary">实机 v0.6.292 地下规则：每队 3 只独立个体（<strong>不限 Mega 数量</strong>），每场战斗前随机打乱出战顺位，异常状态含灼伤/毒 5 回合与麻痹 3 回合，每 10 层营地满血后遇 2× 守卫。起步倍率：50F ×1.05 · 75F ×1.10 · 100F ×1.15 · 150F ×1.30（墙时 45s→10s），叠加 ×1.2 掉落倍率计算碎片与物品期望，至尊晶洞（150F 权重 0.1 / 200F+ 0.3）不折算碎片。</p>`
      ];
      if (ugExtraParts.length) {
        caveBottomNotes.push(`<p class="region-summary">${esc(ugExtraParts.join(" ｜ "))}</p>`);
      }
      if (sumObj) {
        caveBottomNotes.push(`<p class="region-summary">旧版全图鉴 36 人排班参考（${sumObj.runs || GAME_RULES_V61.UNDERGROUND_DAILY_RUNS} 趟 / ${sumObj.slots || GAME_RULES_V61.UNDERGROUND_SLOTS} 槽）：总碎片 ${sumObj.totalShards.toLocaleString()} · 单槽最长 ${Math.round((sumObj.maxSlotMin / 60) * 10) / 10}h。</p>`);
      }
      setOptBottomNotes(caveBottomNotes.join(""));

      const fmtDrop = (n) => {
        if (!n || n <= 0) return "0";
        return n >= 10 ? n.toFixed(1) : n.toFixed(2);
      };

      const renderCaveLootCard = (sim, labelPrefix, optsMeta) => {
        if (!optCaveLootEl) return;
        const loot = sim?.valid ? sim.loot : null;
        if (!loot) {
          optCaveLootEl.hidden = true;
          optCaveLootEl.innerHTML = "";
          return;
        }
        const g = loot.geodes || [0, 0, 0, 0, 0];
        const totalGeodes = g[0] + g[1] + g[2] + g[3] + g[4];
        const it = loot.items || {};
        const expCandies = (it.expCandyBig || 0) + (it.expCandyXL || 0) + (it.expCandyM || 0) + (it.expCandyS || 0);
        const stones = (it.stone || 0) + (it.stone2 || 0);
        const evoItems = (it.evoItem || 0) + (it.evoItemSinnoh || 0);
        const allBerries = (it.berry || 0) + (it.berry2 || 0) + (it.starfBerry || 0);
        const themeTypeText = (theme.enemyTypes || []).map((t) => typeNameMap[t] || t).join("/");
        const geodeLabels = ["普通晶洞", "罕见晶洞", "稀有晶洞", "传说晶洞", "至尊晶洞"];
        const geodeTags = geodeLabels
          .map((lbl, idx) => {
            if (idx === 4 && !optsMeta?.megaUnlocked) return "";
            if (!g[idx] && idx !== 4) return "";
            const cls = idx === 4 ? "is-supreme" : idx === 3 ? "is-legend" : idx === 2 ? "is-rare" : "";
            return `<span class="cave-loot-pill ${cls}"><span>${lbl}</span><strong>${fmtDrop(g[idx])}</strong></span>`;
          })
          .filter(Boolean)
          .join("");

        const itemChips = [
          it.rareCandy > 0 ? `<div class="cave-loot-chip"><span>神奇糖果</span><strong>×${fmtDrop(it.rareCandy)}</strong></div>` : "",
          expCandies > 0
            ? `<div class="cave-loot-chip"><span>经验糖果</span><strong>×${fmtDrop(expCandies)}</strong><small>${[
                it.expCandyBig > 0 ? `特大 ${fmtDrop(it.expCandyBig)}` : "",
                it.expCandyXL > 0 ? `XL ${fmtDrop(it.expCandyXL)}` : "",
                it.expCandyM > 0 ? `中 ${fmtDrop(it.expCandyM)}` : "",
                it.expCandyS > 0 ? `小 ${fmtDrop(it.expCandyS)}` : ""
              ].filter(Boolean).join(" · ")}</small></div>`
            : "",
          allBerries > 0
            ? `<div class="cave-loot-chip"><span>树果合计</span><strong>×${fmtDrop(allBerries)}</strong><small>${[
                it.berry2 > 0 ? `高阶果 ${fmtDrop(it.berry2)}` : "",
                it.starfBerry > 0 ? `星桃果 ${fmtDrop(it.starfBerry)}` : "",
                it.berry > 0 ? `常规果 ${fmtDrop(it.berry)}` : ""
              ].filter(Boolean).join(" · ")}</small></div>`
            : "",
          stones + evoItems > 0
            ? `<div class="cave-loot-chip"><span>进化石 / 道具</span><strong>×${fmtDrop(stones + evoItems)}</strong><small>石 ${fmtDrop(stones)} · 道具 ${fmtDrop(evoItems)}</small></div>`
            : "",
          loot.fossils > 0
            ? `<div class="cave-loot-chip is-accent"><span>化石宝可梦</span><strong>×${fmtDrop(loot.fossils)}</strong><small>75F+ 掉落 · 含异色判定</small></div>`
            : "",
          loot.plates > 0
            ? `<div class="cave-loot-chip is-gold"><span>阿尔宙斯石板</span><strong>×${fmtDrop(loot.plates)}</strong><small>${esc(themeTypeText)}系石板权重 ×4</small></div>`
            : "",
          optsMeta?.kalosDone && loot.megaStoneChance > 0 && g[4] > 0
            ? `<div class="cave-loot-chip is-purple"><span>地下专属 Mega 石</span><strong>${(loot.megaStoneChance * 100).toFixed(1)}%</strong><small>卡洛斯通关后开至尊晶洞 10%（10 颗起保底）</small></div>`
            : ""
        ].filter(Boolean).join("");

        optCaveLootEl.hidden = false;
        optCaveLootEl.innerHTML = `
          <div class="cave-loot-head">
            <div>
              <div class="cave-loot-title">${esc(labelPrefix)}单趟预计带回（实机 v0.6.292 掉落模型）</div>
              <div class="cave-loot-sub">起步 <strong>${loot.fromFloor}F</strong> → 均推至 <strong>${loot.toFloor}F</strong>（净推进 ${loot.floorsCleared} 层 · 击破 ${loot.guards} 守卫 · 约 ${sim.durationMin} 分钟 · 掉落倍率 ×${loot.mult.toFixed(2)}）</div>
            </div>
            <span class="tag tag-teal">${sim.sph.toLocaleString("zh-CN")} 碎/时</span>
          </div>
          <div class="cave-loot-kpis">
            <div class="cave-loot-kpi">
              <span class="cave-loot-kpi-label">金币 ₽</span>
              <strong class="cave-loot-kpi-val">${loot.money.toLocaleString("zh-CN")}</strong>
              <span class="cave-loot-kpi-meta">战斗 ${loot.fightMoney.toLocaleString("zh-CN")} + 挖墙 ${loot.wallMoney.toLocaleString("zh-CN")}</span>
            </div>
            <div class="cave-loot-kpi">
              <span class="cave-loot-kpi-label">直接活动碎片</span>
              <strong class="cave-loot-kpi-val">${fmtDrop(loot.directShards)}</strong>
              <span class="cave-loot-kpi-meta">挖墙碎片 + 守卫必掉</span>
            </div>
            <div class="cave-loot-kpi">
              <span class="cave-loot-kpi-label">晶洞折算碎片</span>
              <strong class="cave-loot-kpi-val">${loot.geodeShardEq.toLocaleString("zh-CN")}</strong>
              <span class="cave-loot-kpi-meta">含 10%/6%/3% 链式升阶</span>
            </div>
            <div class="cave-loot-kpi is-highlight">
              <span class="cave-loot-kpi-label">单趟总碎片等值</span>
              <strong class="cave-loot-kpi-val">${loot.shardEq.toLocaleString("zh-CN")} 碎</strong>
              <span class="cave-loot-kpi-meta">共约 ${fmtDrop(totalGeodes)} 颗晶洞（不含至尊）</span>
            </div>
          </div>
          ${geodeTags ? `<div class="cave-loot-geodes"><span class="cave-loot-row-label">5 档晶洞期望</span><div class="cave-loot-pill-row">${geodeTags}</div></div>` : ""}
          ${itemChips ? `<div class="cave-loot-grid">${itemChips}</div>` : ""}
        `;
      };

      const enemyTypePills = theme.enemyTypes.map((t) => typePillHtml(t)).join(" ");
      const selectedFromRaw = optCaveFromEl?.value || "auto";
      const resolveFromFloor = (bestFloor, fallbackFloor) => {
        if (selectedFromRaw !== "auto") {
          const v = Number(selectedFromRaw);
          if (Number.isFinite(v) && v >= 1) return v;
        }
        if (bestFloor != null) {
          return [1, ...model.UNDERGROUND.START_FLOORS].filter((f) => f <= (bestFloor || 1)).pop() || 1;
        }
        return fallbackFloor;
      };

      if (poolMode === "save" && importedSave) {
        const fromFloor = resolveFromFloor(importedSave.underBest || 1, 1);
        const megaUnlocked = true;
        const kalosDone = Boolean(importedSave.kalosDone);
        const arceusUnlocked = Boolean(importedSave.arceusUnlocked);
        const stoneDry = importedSave.underStoneDry || 0;
        const remainingMegaStones = Math.max(0, 6 - (importedSave.underFoundStones || 0));
        const remainingPlates = Math.max(0, 17 - (importedSave.underPlates?.length || 0));
        const maxWildDex = importedSave.maxWildDex || 721;
        const todayParis = (() => {
          try {
            return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(Date.now());
          } catch (_) {
            return "";
          }
        })();
        const sameUnderDay = Boolean(todayParis && importedSave.underDay === todayParis);
        const usedTodaySet = new Set(sameUnderDay ? (importedSave.underUsed || []) : []);
        const candyRunSet = new Set(importedSave.candyRunSrcUids || []);
        const saveSig = `${computeSaveSig()}:${importedSave.underBest || 0}:${usedTodaySet.size}:${candyRunSet.size}`;
        const cache = (window._caveMultiCache ||= new Map());
        const cacheKey = `${theme.id}:${fromFloor}:${kalosDone ? 1 : 0}:${arceusUnlocked ? 1 : 0}:${stoneDry}:${remainingMegaStones}:${remainingPlates}:${maxWildDex}:${saveSig}`;

        let cachedResult = cache.get(cacheKey);
        if (!cachedResult) {
          const allInstances = getSaveCaveInstances().filter((m) => {
            const uid = m.instanceKey?.startsWith("uid:") ? m.instanceKey.slice(4) : "";
            if (uid && candyRunSet.has(uid)) return false;
            return true;
          });
          const scoredAll = allInstances.map(scoreCaveMon);
          scoredAll.sort((a, b) => (b.enduranceIndex - a.enduranceIndex) || (b.avgHit - a.avgHit) || (b.mon.level - a.mon.level));

          // Keep up to 4 best individual copies per species so multi-copy owners can field copies across Squads 1..4
          const speciesCopyCount = new Map();
          const shortlisted = [];
          for (const it of scoredAll) {
            const cnt = speciesCopyCount.get(it.mon.id) || 0;
            if (cnt >= 4) continue;
            speciesCopyCount.set(it.mon.id, cnt + 1);
            shortlisted.push(it);
            if (shortlisted.length >= 72) break;
          }

          const usedInstances = new Set();
          const squads = [];
          for (let s = 0; s < 4; s++) {
            const remaining = shortlisted.filter((it) => !usedInstances.has(it.mon.instanceKey));
            if (!remaining.length) break;

            let chosenItems = [];
            let sqSim = null;

            if (SIM?.optimizeUndergroundSquad) {
              const specs = remaining.map((it) => toUgSpec(it.mon, it));
              const ugRes = SIM.optimizeUndergroundSquad(theme.id, specs, {
                fromFloor,
                runs: 14,
                megaUnlocked,
                kalosDone,
                arceusUnlocked,
                stoneDry,
                remainingMegaStones,
                remainingPlates,
                maxWildDex,
                allowMultiMega: true,
                allowDupSpecies: true
              });
              if (ugRes?.squad?.length) {
                chosenItems = ugRes.squad.map((sp) => sp._item).filter(Boolean);
                sqSim = ugRes.sim || null;
              }
            }
            if (!chosenItems.length) {
              for (const it of remaining) {
                if (chosenItems.length >= 3) break;
                chosenItems.push(it);
              }
              if (chosenItems.length && SIM?.simulateUndergroundSquad) {
                sqSim = SIM.simulateUndergroundSquad(theme.id, chosenItems.map((it) => toUgSpec(it.mon, it)), 14, {
                  fromFloor,
                  megaUnlocked,
                  kalosDone,
                  arceusUnlocked,
                  stoneDry,
                  remainingMegaStones,
                  remainingPlates,
                  maxWildDex
                });
              }
            }

            if (!chosenItems.length) break;
            for (const it of chosenItems) usedInstances.add(it.mon.instanceKey);
            squads.push({
              squadIdx: s,
              members: chosenItems,
              sim: sqSim
            });
          }

          cachedResult = { squads, scoredAll, fromFloor };
          if (cache.size > 16) cache.clear();
          cache.set(cacheKey, cachedResult);
        }

        const { squads, scoredAll } = cachedResult;
        if (window._activeCaveTheme !== theme.id) {
          window._activeCaveTheme = theme.id;
          window._activeCaveSquadIdx = 0;
        }
        const activeIdx = Math.min(Math.max(0, Number(window._activeCaveSquadIdx || 0)), Math.max(0, squads.length - 1));
        window._activeCaveSquadIdx = activeIdx;
        const activeSquad = squads[activeIdx] || null;
        const activeSim = activeSquad?.sim;
        const totalAssigned = squads.reduce((acc, sq) => acc + sq.members.length, 0);

        const squadSlotMap = new Map();
        squads.forEach((sq, sIdx) => {
          sq.members.forEach((it) => squadSlotMap.set(it.mon.instanceKey, sIdx + 1));
        });

        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">地下主题 · ${poolLabel}</div>
              <div class="opt-kpi-val">${esc(formatCaveThemeZh(theme.id, EDISON_UG?.zh))}</div>
              <div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap;">${enemyTypePills}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">实机排班（4 槽不重复个体）</div>
              <div class="opt-kpi-val"><strong>${squads.length} 支 3 人队</strong></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">共 ${totalAssigned} 只独立个体 · 不限 Mega 数量</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">当前查看 · 第 ${activeIdx + 1} 队${activeIdx === 0 ? "（主力）" : ""}</div>
              <div class="opt-kpi-val">${activeSim?.valid ? `<span class="tag tag-teal">均 ${activeSim.avgFloor}F</span> <span style="font-size:0.78rem;color:var(--ink-soft);">最高 ${activeSim.maxFloor}F</span>` : `起步 ${fromFloor}F`}</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">起步 ${activeSim?.fromFloor || fromFloor}F · 约 ${activeSim?.durationMin || "—"}m</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">单趟碎片等值 / 金币</div>
              <div class="opt-kpi-val">${activeSim?.valid ? `<strong>${activeSim.shardEq.toLocaleString("zh-CN")} 碎</strong>` : "—"}</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${activeSim?.valid ? `${activeSim.sph.toLocaleString("zh-CN")}/时 · ₽${(activeSim.loot?.money || 0).toLocaleString("zh-CN")}` : "实机掉落模型"}</div>
            </div>
          </div>`;

        if (optCaveMultiSquadEl) {
          optCaveMultiSquadEl.hidden = false;
          optCaveMultiSquadEl.innerHTML = squads.length
            ? squads
                .map((sq, idx) => {
                  const isPrimary = idx === 0;
                  const isAct = idx === activeIdx;
                  const sqTitle = isPrimary ? "第 1 队 · 主力最优" : `第 ${idx + 1} 队 · 备选不重复`;
                  const floorBadge = sq.sim?.valid
                    ? `均 ${sq.sim.avgFloor}F · 最高 ${sq.sim.maxFloor}F`
                    : `预估 ${Math.round(sq.members.reduce((a, x) => a + (x.estFloor || 0), 0) / Math.max(1, sq.members.length))}F`;
                  const sqGeodes = sq.sim?.loot?.geodes ? sq.sim.loot.geodes.reduce((a, b) => a + b, 0) : 0;
                  const footLeft = sq.sim?.valid
                    ? `碎 ${sq.sim.shardEq.toLocaleString("zh-CN")} · 晶洞 ${fmtDrop(sqGeodes)} · ₽${(sq.sim.loot?.money || 0).toLocaleString("zh-CN")}`
                    : `${sq.members.length} 只独立个体`;
                  const footRight = sq.sim?.valid ? `${sq.sim.sph.toLocaleString("zh-CN")}/时 · ${sq.sim.durationMin}m` : `点击查看明细`;
                  const membersHtml = sq.members
                    .map((it) => {
                      const m = it.mon;
                      const uid = m.instanceKey?.startsWith("uid:") ? m.instanceKey.slice(4) : "";
                      const usedMark = uid && usedTodaySet.has(uid) ? " · 今日已派" : "";
                      const lvMeta = `Lv.${m.level}${m.rank ? ` R${m.rank}` : ""}${m.shiny ? " ★" : ""}${usedMark}`;
                      const subHint = `${it.sim?.flavor ? it.sim.flavor : it.tasteRec.shortPrimary} · ${it.bestMoveLabel}`;
                      return `<div class="cave-member-chip">
                        <img src="${getPokeSpriteUrl(m.id)}" alt="${esc(m.name)}" loading="lazy" onerror="this.style.opacity='0.2'" />
                        <div class="cave-member-info">
                          <span class="cave-member-name">${esc(m.name)}</span>
                          <span class="cave-member-lv">${lvMeta}</span>
                          <span class="cave-member-sub">${esc(subHint)}</span>
                        </div>
                      </div>`;
                    })
                    .join("");
                  return `<div class="cave-squad-card ${isPrimary ? "is-primary" : ""} ${isAct ? "is-active" : ""}" role="button" tabindex="0" aria-selected="${isAct}" data-cave-squad-idx="${idx}">
                    <div class="cave-squad-head">
                      <div class="cave-squad-title">
                        <span class="cave-squad-rank ${isPrimary ? "is-primary" : ""}">${sqTitle}</span>
                      </div>
                      <span class="cave-squad-floor">${floorBadge}</span>
                    </div>
                    <div class="cave-squad-members">${membersHtml}</div>
                    <div class="cave-squad-foot"><span>${footLeft}</span><span>${footRight}</span></div>
                  </div>`;
                })
                .join("")
            : `<div class="empty-state">存档中暂无可用于地下洞窟的宝可梦。</div>`;
        }

        renderCaveLootCard(activeSim, `第 ${activeIdx + 1} 队`, { megaUnlocked, kalosDone, arceusUnlocked });

        const displayMembers = activeSquad?.members || [];
        optBestTeamEl.innerHTML = displayMembers
          .map((item, i) =>
            renderRichPokeCard({
              id: item.mon.id,
              name: item.mon.name,
              slotLabel: `队${activeIdx + 1}#${i + 1}`,
              slotTone: activeIdx === 0 ? "" : "is-gold",
              badgeHtml: `<span class="tag tag-cobalt">Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}${item.mon.shiny ? " ★" : ""}</span>`,
              shiny: item.mon.shiny,
              mon: item.mon,
              fromSave: true,
              flavorOverride: item.sim?.flavor ? `${item.sim.flavor}（主攻 +20%）` : "",
              reason: item.sim
                ? `单刷 R0 ${item.sim.r0}F → R5 ${item.sim.r5}F · 第 ${activeIdx + 1} 队模拟均 ${activeSim?.avgFloor || item.estFloor}F`
                : activeSim?.valid
                ? `第 ${activeIdx + 1} 队模拟均 ${activeSim.avgFloor}F · 预计 ${activeSim.shardEq.toLocaleString()} 碎片`
                : `主攻 ${item.bestMoveLabel} · 均伤 ${item.avgHit}`,
              metaLeft: activeSim?.valid ? `本队均 <strong>${activeSim.avgFloor}F</strong> · ${activeSim.shardEq.toLocaleString()}碎` : (item.sim ? `实测预估 <strong>${item.estFloor}F</strong>` : `HP ${item.hp}`),
              metaRight: activeSim?.valid ? `${activeSim.sph.toLocaleString()}/时 · ${activeSim.durationMin}m` : `续航指数 ${item.enduranceIndex}`
            })
          )
          .join("");

        const activeKeys = new Set(displayMembers.map((x) => x.mon.instanceKey));
        const tableList = [...displayMembers, ...scoredAll.filter((x) => !activeKeys.has(x.mon.instanceKey)).slice(0, 12)];
        optTableHeadEl.innerHTML = `<th>排班</th><th>宝可梦</th><th>推荐口味</th><th>属性</th><th>实测 R0 / R5</th><th>预估单刷</th><th>单层掉血</th><th>续航指数</th>`;
        optTableBodyEl.innerHTML = tableList
          .map((item, idx) => {
            const assignedNo = squadSlotMap.get(item.mon.instanceKey);
            const slotBadge = assignedNo
              ? `<span class="tag ${assignedNo === activeIdx + 1 ? "tag-teal" : "tag-cobalt"}">第 ${assignedNo} 队</span>`
              : `<span class="tag tag-muted">替补 #${idx + 1}</span>`;
            return `<tr>
              <td class="boss-id">${slotBadge}</td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${item.mon.id}">${esc(item.mon.name)}</button>${item.mon.shiny ? " ★" : ""} <span class="tag tag-muted">Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}</span></td>
              <td><span class="tag tag-cobalt">${item.sim?.flavor ? `${item.sim.flavor}(+20%)` : item.tasteRec.primary}</span></td>
              <td>${item.mon.types.map((t) => typePillHtml(t)).join(" ")}</td>
              <td>${item.sim ? `${item.sim.r0}F / <strong>${item.sim.r5}F</strong>` : "—"}</td>
              <td>${item.estFloor ? `<span class="tag tag-teal">${item.estFloor}F</span>` : "—"}</td>
              <td>${item.lossPct}%</td>
              <td><span class="tag ${assignedNo ? "tag-gold" : "tag-cobalt"}">${item.enduranceIndex}</span></td>
            </tr>`;
          })
          .join("");
      } else {
        // 全图鉴满配最优解（Lv.100 R5 全异色 · 含闪光神兽 & 50 种 Mega）
        if (optCaveMultiSquadEl) {
          optCaveMultiSquadEl.hidden = true;
          optCaveMultiSquadEl.innerHTML = "";
        }
        const fromFloor = resolveFromFloor(null, 150);
        const liveCache = (window._caveLiveCache ||= new Map());
        const liveKey = `${theme.id}:${fromFloor}:${tasteMult}:${candidates.length}`;
        let liveCached = liveCache.get(liveKey);
        if (!liveCached) {
          const scored = candidates.map(scoreCaveMon);
          scored.sort((a, b) => (b.enduranceIndex - a.enduranceIndex) || (b.avgHit - a.avgHit));
          const top3 = [];
          for (const item of scored) {
            if (!isLegalTeamMember(top3.map((x) => x.mon), item.mon, { allowMultiMega: true })) continue;
            top3.push(item);
            if (top3.length >= 3) break;
          }
          const ugOpt = SIM?.optimizeUndergroundSquad && candidates.length
            ? SIM.optimizeUndergroundSquad(theme.id, candidates.map((m) => toUgSpec(m)), {
                fromFloor,
                runs: 20,
                megaUnlocked: true,
                kalosDone: true,
                arceusUnlocked: true,
                remainingMegaStones: 6,
                remainingPlates: 17,
                maxWildDex: 721,
                allowMultiMega: true
              })
            : null;
          const liveCardsList = ugOpt?.squad?.length
            ? ugOpt.squad.map((sp) => {
                return scored.find((x) => x.mon.id === sp.id && Boolean(x.mon.shiny) === Boolean(sp.shiny)) || scored.find((x) => x.mon.id === sp.id) || {
                  mon: candidates.find((c) => c.id === sp.id) || { id: sp.id, name: getMonName(sp.id), level: sp.level, rank: sp.rank, shiny: sp.shiny, types: [] },
                  sim: soloMap.get(sp.id),
                  estFloor: ugOpt.sim?.avgFloor || 0,
                  lossPct: "—",
                  avgHit: "—",
                  hp: "—",
                  bestMoveLabel: "主攻",
                  enduranceIndex: "—",
                  tasteRec: { primary: "辣(物攻)", shortPrimary: "辣" }
                };
              })
            : top3;
          liveCached = { scored, ugOpt, liveCardsList };
          if (liveCache.size > 36) liveCache.clear();
          liveCache.set(liveKey, liveCached);
        }
        const { scored, ugOpt, liveCardsList } = liveCached;
        const ugSim = ugOpt?.sim;

        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">地下主题 · ${poolLabel}</div>
              <div class="opt-kpi-val">${esc(formatCaveThemeZh(theme.id, EDISON_UG?.zh))}</div>
              <div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap;">${enemyTypePills}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">20 局实机模拟均层</div>
              <div class="opt-kpi-val">${ugSim?.valid ? `<span class="tag tag-teal">均 ${ugSim.avgFloor}F</span> <span style="font-size:0.78rem;color:var(--ink-soft);">最高 ${ugSim.maxFloor}F</span>` : "—"}</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">起步 ${ugSim?.fromFloor || fromFloor}F${tasteTagLabel}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">单趟碎片等值 / 金币</div>
              <div class="opt-kpi-val">${ugSim?.valid ? `<strong>${ugSim.shardEq.toLocaleString("zh-CN")} 碎</strong>` : "—"}</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${ugSim?.valid ? `${ugSim.sph.toLocaleString("zh-CN")}/时 · ₽${(ugSim.loot?.money || 0).toLocaleString("zh-CN")} · ${ugSim.durationMin}m` : "实机掉落模型"}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">实机配队规则</div>
              <div class="opt-kpi-val">3 人不限 Mega</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">全图鉴 Lv.100 R5 全异色(+20%) · 导入存档自动排 4 队</div>
            </div>
          </div>`;

        renderCaveLootCard(ugSim, "全图鉴满配最优队", { megaUnlocked: true, kalosDone: true, arceusUnlocked: true });

        optBestTeamEl.innerHTML = liveCardsList
          .map((item, i) =>
            renderRichPokeCard({
              id: item.mon.id,
              name: item.mon.name,
              slotLabel: `#${i + 1}`,
              badgeHtml: `<span class="tag tag-cobalt">Lv.${item.mon.level || 100} R${item.mon.rank ?? 5}${item.mon.shiny ? " ★" : ""}</span>`,
              shiny: item.mon.shiny,
              flavorOverride: item.sim?.flavor ? `${item.sim.flavor}（主攻 +20%）` : "",
              reason: item.sim
                ? `单刷参考 R0 ${item.sim.r0}F → R5 ${item.sim.r5}F · 全队模拟均 ${ugSim?.avgFloor || item.estFloor}F`
                : ugSim?.valid
                ? `本地模拟全队均 ${ugSim.avgFloor}F · 预计 ${ugSim.shardEq.toLocaleString()} 碎片`
                : `高血高伤续航 · 均伤 ${item.avgHit}`,
              metaLeft: ugSim?.valid ? `全队均 <strong>${ugSim.avgFloor}F</strong> · ${ugSim.shardEq.toLocaleString()}碎` : (item.sim ? `实测预估 <strong>${item.estFloor}F</strong>` : `HP ${item.hp}`),
              metaRight: ugSim?.valid ? `${ugSim.sph.toLocaleString()}/时 · ${ugSim.durationMin}m` : `续航指数 ${item.enduranceIndex}`
            })
          )
          .join("");

        const pickedLiveIds = new Set(liveCardsList.map((x) => x.mon.id));
        const liveTableList = [...liveCardsList, ...scored.filter((x) => !pickedLiveIds.has(x.mon.id)).slice(0, 9)];
        optTableHeadEl.innerHTML = `<th>排名</th><th>宝可梦</th><th>推荐口味</th><th>属性</th><th>单刷参考 R0/R5</th><th>预估层参考</th><th>单层掉血</th><th>续航指数</th>`;
        optTableBodyEl.innerHTML = liveTableList
          .map(
            (item, idx) => `
            <tr>
              <td class="boss-id">${idx < liveCardsList.length ? `<span class="tag tag-teal">主力 #${idx + 1}</span>` : `#${idx + 1}`}</td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${item.mon.id}">${esc(item.mon.name)}</button>${item.mon.shiny ? " ★" : ""} <span class="tag tag-muted">Lv.${item.mon.level || 100} R${item.mon.rank ?? 5}${item.mon.shiny ? " ★" : ""}</span></td>
              <td><span class="tag tag-cobalt">${item.sim?.flavor ? `${item.sim.flavor}(+20%)` : item.tasteRec.primary}</span></td>
              <td>${item.mon.types.map((t) => typePillHtml(t)).join(" ")}</td>
              <td>${item.sim ? `${item.sim.r0}F / <strong>${item.sim.r5}F</strong>` : "—"}</td>
              <td>${item.estFloor ? `<span class="tag tag-teal">${item.estFloor}F</span>` : "—"}</td>
              <td>${item.lossPct}%</td>
              <td><span class="tag ${idx < liveCardsList.length ? "tag-gold" : "tag-cobalt"}">${item.enduranceIndex}</span></td>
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
      if (candySave !== importedSave) {
        candySave = importedSave;
        const badges = importedSave?.candyBadges || [];
        candyCap.value = !importedSave || badges.includes("Maître Kalos") ? "721"
          : badges.includes("Maître Unys") ? "649" : badges.includes("Maître Sinnoh") ? "493" : "386";
        candyDay.value = getParisSchedule().date;
      }
      if (!candyDay.value) candyDay.value = getParisSchedule().date;
      const candyDayVal = candyDay ? candyDay.value : getParisSchedule().date;
      const candyCapVal = candyCap ? Number(candyCap.value) : 721;
      const camp = Math.min(1000, Math.max(5, Math.round(Number(candyCamp?.value || 50)/5)*5));
      if (candyCamp) candyCamp.value = camp;
      const foes = [];
      const engine = window.POKECATCH_SIM_ENGINE;
      const rows = [];
      for (let floor=camp-4; floor<camp; floor++) {
        const ids = window.GuideModels.candyFloor(candyDayVal, ft, floor, candyCapVal);
        const stats = window.GuideModels.candyStats(floor);
        rows.push(`<div><strong>F${floor} · Lv.${stats.level} R${stats.rank}</strong>　${ids.map(id=>esc(getMonName(id))).join(" / ")}</div>`);
        for (const id of ids) {
          const st = engine.computeStats({id,...stats,hpMult:1.1});
          foes.push({ id, level:stats.level, st, types:engine.monInfo(id).t,
            pool:engine.buildMovePool(id, stats.level, null, night) });
        }
      }
      const candyEnemiesEl = document.getElementById("candy-enemies");
      if (candyEnemiesEl) {
        candyEnemiesEl.innerHTML = rows.join("") +
          `<p>F${camp} 休整 · ${window.GuideModels.forecast("candy",camp)[1]} 对手按上方条件推算。</p>`;
      }

      const candyLinkTo = poolMode === "save" ? importedSave?.link?.to : null;
      const candyCandidates = candyLinkTo
        ? candidates.filter((m) => groupOfReg(m.reg) !== candyLinkTo)
        : candidates;
      const scoreCandyAll = () => {
        const list = candyCandidates.map((mon) => {
          const stA = calcFullStats(mon.base, mon.level, mon.shiny, mon.rank, false, mon.shinyBonus);
          if (mon.saveTaste && typeof mon.saveTaste === "object") {
            const statKeys = ["hp", "atk", "def", "spa", "spd", "spe"];
            for (let si = 1; si <= 5; si++) {
              stA[si] = Math.floor(stA[si] * getSaveTasteStatMult(mon.saveTaste, statKeys[si]));
            }
          }
          let sumScore = 0;
          let sumHit = 0;
          let sumLoss5 = 0;
          let repMove = { eff: 1, label: mon.moves[0][3], cat: mon.moves[0][1] };
          for (const foe of foes) {
            const foeStats = [foe.st.hp, foe.st.atk, foe.st.def, foe.st.spa, foe.st.spd, foe.st.spe];
            let bestMove = { dmg: 0, eff: 0, label: mon.moves[0][3], cat: mon.moves[0][1] };
            for (const [mt, cat, p, label] of mon.moves) {
              const atkVal = (cat === "atk" ? stA[1] : stA[3]) * (mon.fromSave ? 1 : tasteMult);
              const r = calcExpectedHit(mon.level, atkVal, p, mon.types, mt, foe.level, cat === "atk" ? foeStats[2] : foeStats[4], foe.types, night);
              if (r.dmg > bestMove.dmg) bestMove = { ...r, label, cat };
            }
            if (bestMove.dmg > (repMove.dmg || 0)) repMove = bestMove;
            const target = { level: mon.level, types: mon.types, st: { def: stA[2], spd: stA[4] } };
            const move = engine.bestMoveSingle(foe, target);
            const eff = move.typeless ? 1 : engine.typeEff(move.t, mon.types);
            const foeDmg = Math.max(1, Math.round(engine.calcHit(foe, target, move, move.p, eff, false, .925) * 0.9) * move.a / 100);
            const turnsToKill = Math.max(1, foeStats[0] / Math.max(1, bestMove.dmg));
            const turnsToDie = Math.min(45, stA[0] / foeDmg);
            const speBonus = stA[5] >= foeStats[5] ? 1.18 : 0.92;
            sumScore += (turnsToDie / turnsToKill) * speBonus;
            const hitsTaken = Math.max(0.15, Math.ceil(turnsToKill) - (stA[5] >= foeStats[5] ? 1 : 0));
            sumLoss5 += (hitsTaken * foeDmg * 5) / stA[0];
            sumHit += bestMove.dmg;
          }
          const n = Math.max(1, foes.length);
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
        list.sort((a, b) => b.score - a.score);
        const picked = [];
        for (const item of list) {
          if (!isLegalTeamMember(picked.map((x) => x.mon), item.mon, { isElite: false })) continue;
          picked.push(item);
          if (picked.length >= 6) break;
        }
        return { scored: list, top6: picked };
      };
      let candyRes;
      if (live) {
        const candyCache = (window._candyLiveCache ||= new Map());
        const candyKey = `${ft}:${candyDayVal}:${candyCapVal}:${camp}:${night ? 1 : 0}:${tasteMult}:${candyCandidates.length}`;
        candyRes = candyCache.get(candyKey);
        if (!candyRes) {
          candyRes = scoreCandyAll();
          if (candyCache.size > 48) candyCache.clear();
          candyCache.set(candyKey, candyRes);
        }
      } else {
        candyRes = scoreCandyAll();
      }
      const { scored, top6 } = candyRes;

      const edCfObj = EDISON_CF?.[ft] || null;
      const refTeam = edCfObj?.legend || edCfObj?.nonLegend || null;
      const candyBottomNotes = [
        `<p class="region-summary">按巴黎 ${esc(candyDayVal)} F${camp - 4}–F${camp - 1} 共 ${foes.length} 个对手的平均攻防与先手情况实时求解（${poolMode === "save" ? "我的存档实际练度" : "全图鉴满配 Lv.100 R5 全异色含闪光神兽 +20%"}）。展开上方「糖果塔推演」可调整日期、地区上限与营地层数。</p>`
      ];
      if (data.endgameBenchmarks?.candyF50) {
        candyBottomNotes.push(`<p class="region-summary"><strong>F50 历史免换队参考：</strong>${esc(data.endgameBenchmarks.candyF50)}</p>`);
      }
      setOptBottomNotes(candyBottomNotes.join(""));

      if (optCandySubTabsEl) {
        optCandySubTabsEl.hidden = false;
      }

      const avgScore = top6.length ? Math.round(top6.reduce((s, x) => s + x.score, 0) / top6.length) : 0;
      const superCnt = top6.filter((x) => x.eff >= 2).length;
      const resistCnt = top6.filter((x) => x.defMult < 1).length;

      optSummaryEl.innerHTML = `
        <div class="opt-kpi-row">
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">今日属性 · ${poolLabel}</div>
            <div class="opt-kpi-val">${typePillHtml(ft)} <strong>${ftName}系</strong></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">巴黎 ${esc(candyDayVal)} · F${camp - 4}–F${camp - 1}${tasteTagLabel}</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">最优 6 人队评分</div>
            <div class="opt-kpi-val"><span class="tag tag-teal">均分 ${avgScore}</span></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">×2 克制 ${superCnt}/6 · 抗${ftName} ${resistCnt}/6</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">历史参考冲层（R0 / R2 / R5）</div>
            <div class="opt-kpi-val">${refTeam ? `${refTeam.r0}F / <strong>${refTeam.r2}F</strong> / <span class="tag tag-gold">${refTeam.r5}F</span>` : `目标 F${camp}`}</div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">每 5 层休整 · 每 10 层得 5 颗神奇糖</div>
          </div>
        </div>`;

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
            badgeHtml: `<span class="tag tag-cobalt">${item.mon.fromSave ? `Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}${item.mon.shiny ? " ★" : ""}` : `Lv.${item.mon.level || 100} R${item.mon.rank ?? 5}${item.mon.shiny ? " ★" : ""}`}</span>`,
            shiny: item.mon.shiny,
            mon: item.mon.fromSave ? item.mon : null,
            fromSave: Boolean(item.mon.fromSave),
            reason: cReason,
            metaLeft: `均伤 <strong>${item.hit}</strong> · 最佳一击 ×${item.eff}`,
            metaRight: `5 次对位掉血 ${item.loss5Pct}%`
          });
        })
        .join("");

      optTableHeadEl.innerHTML = `<th>排名</th><th>宝可梦</th><th>推荐口味</th><th>最佳招式 / 克制</th><th>单发期望</th><th>受${ftName}系倍率</th><th>5 次对位掉血</th><th>冲层评分</th>`;
      optTableBodyEl.innerHTML = scored
        .slice(0, 12)
        .map(
          (item, idx) => `
          <tr>
            <td class="boss-id">#${idx + 1}</td>
            <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${item.mon.id}">${esc(item.mon.name)}</button>${item.mon.shiny ? " ★" : ""} <span class="tag tag-muted">${item.mon.fromSave ? `Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}${item.mon.shiny ? " ★" : ""}` : `Lv.${item.mon.level || 100} R${item.mon.rank ?? 5}${item.mon.shiny ? " ★" : ""}`}</span></td>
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

    if (activeOptMode === "world" || activeOptMode === "bloc") {
      const raid = window.POKECATCH_RAID_MODEL;
      const engine = window.POKECATCH_SIM_ENGINE;
      const extra = window.POKECATCH_EDISON_EXTRA;
      const saveMode = poolMode === "save";
      const poolKey = "legend";
      const target = optTargetEl.value;
      const names = id => extra.pokeMeta[id]?.n || getMonName(id);
      const fmt = n => n.toLocaleString("zh-CN");
      const badge = m => `Lv.${m.level} R${m.rank || 0}${m.shiny ? " ★" : ""}`;
      const kpi = (title, value, hint) => `<div class="opt-kpi-box">
        <div class="opt-kpi-label">${title}</div><div class="opt-kpi-val">${value}</div>
        <div class="variant-card-sum">${hint}</div></div>`;
      const fromSave = (importedSave?.mons || []).filter(m => !m.activity && engine.monInfo(m.id));
      const theoryIds = (viableOnly = false) =>
        typeof engine.combatDexIds === "function"
          ? engine.combatDexIds({ viableOnly })
          : getFullLiveRoster({ viableOnly }).map(m => m.id);
      const templateMon = (id, rank, shiny, flavor) => {
        const isShiny = Boolean(shiny) && canMonBeShiny(id);
        return {
          id,
          level: 100,
          rank,
          shiny: isShiny,
          shinyBonus: isShiny ? 0.20 : 0,
          tasteStat: flavor ? (flavor === "辣" ? "atk" : "spa") : null,
          tastePct: flavor ? tasteMult - 1 : 0
        };
      };
      function showEmpty(hint) {
        optSummaryEl.innerHTML = `<p class="save-note">${hint}</p>`;
        optBestTeamEl.innerHTML = optTableHeadEl.innerHTML = optTableBodyEl.innerHTML = "";
      }

      if (activeOptMode === "world" && target.startsWith("shield_")) {
        const rank = Number(target.slice(-1));
        const boost = Number(optSummaryEl.querySelector("[data-shield-boost]")?.value || 1);
        const wbUsedSet = new Set(importedSave?.wbUsed || []);
        const shieldSavePool = fromSave.filter((m) => !m.uid || !wbUsedSet.has(m.uid));
        const roster = saveMode ? (shieldSavePool.length ? shieldSavePool : fromSave) : theoryIds(false).map(id => templateMon(id, rank, rank > 0));
        const groups = raid.shieldPlan(roster, boost);
        if (!groups.length) return showEmpty("存档中没有可识别的破盾队员。");
        const total = key => groups.reduce((n, team) => n + team[key], 0);
        const count = groups.reduce((n, g) => n + g.team.length, 0);
        const picker = `<select class="select-input" aria-label="选择实机护盾增伤" data-shield-boost>
          ${[1, 1.5, 2].map(x => `<option value="${x}" ${x === boost ? "selected" : ""}>×${x}${x === 1 ? " 无增伤" : ""}</option>`).join("")}
        </select>`;
        optSummaryEl.innerHTML = `<div class="opt-kpi-row">
          ${kpi("阿尔宙斯 · 每日破盾", `${groups.length} 队 · ${count} 只`, saveMode ? "按仓库个体计算" : `Lv.100 · R${rank}${rank ? " · 全异色（含闪光神兽，破盾固定 +10%）" : " · 无异色"}`)}
          ${kpi("常规伤害 · 未计浮动", fmt(total("damage")), `约 ${fmt(total("low"))} – ${fmt(total("high"))}`)}
          ${kpi("当日增伤", picker, "按游戏显示手动选择（±10% 浮动）")}
          ${kpi("单队战力 ≥ 2,312", "持续 80 秒封顶", "超出仍增伤，可优先补足各队时长")}
          </div>`;
        setOptBottomNotes(
          `<p class="region-summary">神奥联盟通关后开放。巴黎周五 18:00 起，护盾最多持续 3 天，每天 18:00 重置 3 次攻击，每只个体每天限用一次。破盾后立即进入 24 小时捕获期。</p>` +
          `<p class="region-summary">战力取物攻与特攻较高值，全物种异色（含闪光神兽 & Mega，除插画家皮卡丘 #90225 外）破盾固定 +10%，忽略地区闪光图鉴、口味、招式与昼夜。按战力分组后尝试跨队调换。时长为 60 × √(战力 ÷ 1,300)，限 20–80 秒，伤害逐只取整。${saveMode ? "按全天可出战计算，已用次数和休息名单请在实机确认。" : ""}</p>`
        );
        optSummaryEl.querySelector("[data-shield-boost]").onchange = renderOptimizer;
        optBestTeamEl.innerHTML = groups.map((g, i) => `
          <article class="opt-squad-card${g.team.some(m => m.shiny) ? " is-shiny" : ""}">
            <div class="opt-squad-head"><strong>第 ${i + 1} 队 · ${g.team.length} 只</strong><span class="tag tag-gold">${fmt(g.damage)} 伤害</span></div>
            <div class="opt-squad-meta"><span>战力 ${fmt(g.power)}</span><span>${g.duration.toFixed(1)} 秒</span></div>
            ${g.team.map(m => `<div class="opt-squad-head"><button class="pk-name-link" type="button" data-qdex-id="${m.id}">${esc(names(m.id))}${m.shiny ? " ★" : ""}</button>
              <span class="variant-card-sum">${badge(m)} · ${raid.shieldPower(m)}</span></div>`).join("")}
          </article>`).join("");
        optTableHeadEl.innerHTML = "<th>队次</th><th>个体</th><th>练度</th><th>战力</th><th>常规伤害</th>";
        optTableBodyEl.innerHTML = groups.flatMap((g, i) => g.team.map(m =>
          `<tr><td>#${i + 1}</td><td>${esc(names(m.id))}${m.shiny ? " ★" : ""}</td><td>${badge(m)}</td><td>${raid.shieldPower(m)}</td><td>${fmt(Math.round(raid.shieldPower(m) * g.duration * boost))}</td></tr>`
        )).join("");
      } else if (activeOptMode === "world") {
        const budget = target === "capture_budget";
        const capRank = budget ? 0 : 5;
        const capCache = (window._worldCaptureCache ||= new Map());
        const capKey = `${target}:${saveMode ? computeSaveSig() : "live"}:${night ? 1 : 0}:${optStatusEl.checked ? 1 : 0}:${tasteMult}`;
        const tierLabel = saveMode ? "存档练度" : budget ? "R0 全异色参考队" : "Lv.100 R5 全异色队";
        let capCached = capCache.get(capKey);
        if (!capCached) {
          const eligible = saveMode ? fromSave.filter(m => (!budget || !m.rank) &&
            (!importedSave.link?.to || (importedSave.link.to === "sinnoh") === (groupOfReg(m.reg) === "sinnoh")))
            : theoryIds(true).map(id => {
              const info = engine.monInfo(id);
              const flavor = (info?.b?.[1] || 0) >= (info?.b?.[3] || 0) ? "辣" : "涩";
              return templateMon(id, capRank, true, flavor);
            });
          const optRes = engine.optimizeBossSquad(493, 0, eligible, {
            night, useStatus: optStatusEl.checked, isLegal: raid.fits
          });
          const run = members => engine.simulateBossSquad(493, 0, members, 100, { night });
          const cmpRows = !optRes?.squad?.length ? [] : (saveMode ? [[tierLabel, optRes.sim]] : [
            ["R0 · 无异色、无口味", run(optRes.squad.map(m => templateMon(m.id, 0, false)))],
            ["R0 · 全异色（含闪光神兽 +20%）", budget ? optRes.sim : run(optRes.squad.map(m => ({ ...m, rank: 0 })))],
            ...(!budget ? [
              ["R2 · 全异色（含闪光神兽 +20%）", run(optRes.squad.map(m => ({ ...m, rank: 2 })))],
              [tierLabel, optRes.sim]
            ] : [])
          ]);
          capCached = { squad: optRes?.squad || [], sim: optRes?.sim || null, cmpRows };
          if (capCache.size > 24) capCache.clear();
          capCache.set(capKey, capCached);
        }
        const { squad, sim, cmpRows: rows } = capCached;
        if (!squad?.length) return showEmpty(budget ? "没有可用的 R0 个体。请切换至速刷方案以纳入已升阶成员。" : "存档中没有可用于神奥挑战的个体。");
        optSummaryEl.innerHTML = `<div class="opt-kpi-row">
          ${kpi("阿尔宙斯 · 捕获战", budget ? "免宝石 · R0" : "Lv.100 R5 全异色速攻", `${squad.length} 只 · 首领 ${fmt(sim.bossHp)} HP`)}
          ${kpi(`${tierLabel} · 模拟 ${sim.runs} 局`, `胜率 ${sim.winRate}%`, `平均 ${sim.avgTurns} 回合 · 倒下 ${sim.avgKOs} 只`)}
          ${kpi("每次有效胜利", "1% 捕获率", "先留出仓库空位，捕获成功后当期结束")}
          ${kpi("累计捕获概率", "69 胜约 50%", "230 胜约 90%，不保证必出")}
          </div>`;
        setOptBottomNotes(
          `<p class="region-summary">破盾后限时 24 小时。格斗招式克制一般系，幽灵系可免疫一般招式，但要防其他属性的攻击。模拟胜率与捕获概率分开计算。</p>` +
          `<p class="region-summary">${saveMode ? "从存档中筛选可用队员，按实际练度试算。" : `全图鉴 Lv.100 R${capRank} 全异色（含闪光神兽 & Mega · 地区闪光图鉴满加成 +20%），主攻口味 ×${tasteMult.toFixed(1)}。展开明细表比较不同练度。`}结果为本地抽样估计。</p>`
        );
        optBestTeamEl.innerHTML = squad.map((m, i) => {
          const sc = engine.scoreMonForBoss(493, 0, m, { night });
          const mv = engine.getMove(sc.moveKey);
          return renderRichPokeCard({
            id: m.id, name: names(m.id), slotLabel: `#${i + 1}`, shiny: m.shiny,
            mon: saveMode ? m : null, fromSave: saveMode,
            badgeHtml: `<span class="tag tag-teal">${badge(m)}</span>`,
            reason: `${typeNameMap[mv?.t] || "普通"}系攻击 · 效果 ×${sc.eff} · ${engine.monInfo(m.id).t.includes("ghost") ? "可免疫一般系" : "按该队练度模拟"}`,
            metaLeft: `预计单次伤害 ${sc.dps}`, metaRight: `估计站场 ${sc.survTurns} 回合`
          });
        }).join("");
        optTableHeadEl.innerHTML = "<th>练度</th><th>模拟胜率</th><th>平均回合</th><th>平均倒下</th>";
        optTableBodyEl.innerHTML = rows.map(([label, r]) =>
          `<tr><td>${label}</td><td>${r.winRate}%</td><td>${r.avgTurns}</td><td>${r.avgKOs} 只</td></tr>`).join("");
      } else {
        const bb = extra.blocBoss;
        const boss = bb.bosses.find(b => String(b.id) === target);
        const bossIds = boss ? [boss.id] : bb.bosses.map(b => b.id);
        const paris = getParisSchedule();
        const today = importedSave?.blocInfo?.day === paris.date ? importedSave.blocInfo.taste : null;
        const defaultTaste = today || getTodayDailyChoice(paris.date).blocTaste || "";
        const pick = window._blocTasteOverride !== undefined ? window._blocTasteOverride : defaultTaste;
        const taste = raid.flavors.includes(pick) ? pick : "";
        const tastes = taste ? [taste] : raid.flavors;
        const label = taste ? TASTE_SHORT[taste] : "五味均值";
        const tier = saveMode ? "save" : window._blocTier || "r5";
        const options = { r5: "R5 · 全异色", r2: "R2 · 全异色", r0: "R0 · 无异色", save: "我的存档" };
        const blocSavePool = importedSave?.link?.to
          ? fromSave.filter((m) => groupOfReg(m.reg) !== importedSave.link.to)
          : fromSave;
        let squad;
        let weekday;
        let weekend;
        if (saveMode) {
          squad = raid.selectBlocTeam(blocSavePool, bossIds, importedSave.link?.to);
          if (!squad.length) return showEmpty("没有可上场的方块队员。跨地区连接期间，新地区的队员不能参加方块首领。");
          weekday = raid.blocAverage(squad, bossIds, tastes, boss ? 10 : 1);
          weekend = raid.blocAverage(squad, bossIds, ["all"], boss ? 40 : 3);
        } else {
          const blocRank = Number(tier[1]) || 0;
          const blocShiny = tier !== "r0";
          const squadCache = (window._blocSquadCache ||= new Map());
          const sqKey = `${target}:${tier}:${tasteMult}`;
          squad = squadCache.get(sqKey);
          if (!squad) {
            const livePool = getFullLiveRoster({ viableOnly: true }).map((m) => {
              const isShiny = blocShiny && canMonBeShiny(m.id);
              const mainStat = (m.base?.[1] || 0) >= (m.base?.[3] || 0) ? "atk" : "spa";
              return {
                id: m.id,
                level: 100,
                rank: blocRank,
                shiny: isShiny,
                shinyBonus: isShiny ? 0.20 : 0,
                tasteStat: mainStat,
                tastePct: Math.max(0, tasteMult - 1)
              };
            });
            squad = raid.selectBlocTeam(livePool, bossIds, null);
            if (squadCache.size > 48) squadCache.clear();
            squadCache.set(sqKey, squad);
          }
          if (!squad.length) return showEmpty("没有可上场的方块队员。");
          const avgCache = (window._blocLiveCache ||= new Map());
          const avgKey = `${sqKey}:${taste}`;
          let avgCached = avgCache.get(avgKey);
          if (!avgCached) {
            avgCached = {
              weekday: raid.blocAverage(squad, bossIds, tastes, boss ? 10 : 1),
              weekend: raid.blocAverage(squad, bossIds, ["all"], boss ? 40 : 3)
            };
            if (avgCache.size > 64) avgCache.clear();
            avgCache.set(avgKey, avgCached);
          }
          weekday = avgCached.weekday;
          weekend = avgCached.weekend;
        }
        const describe = r => `${r.step.toFixed(1)} 阶 · ${r.rainbow.toFixed(1)} 彩虹`;
        const detail = r => `${r.n} 局均值 · 普通方块 ${r.blocks.toFixed(1)} 颗`;
        const tastePicker = `<select class="select-input" data-bloc-taste aria-label="平日首领口味">
          <option value="">五味均值</option>${raid.flavors.map(t => `<option value="${t}" ${t === taste ? "selected" : ""}>${TASTE_SHORT[t]}</option>`).join("")}
          </select>`;
        const dailyTaste = paris.isWeekend ? "all" : taste;
        const forecast = boss && saveMode && dailyTaste && squad.every(m => m.uid)
          ? raid.simulateBloc(squad, boss.id, dailyTaste, raid.blocSeed(paris.date, squad)) : null;
        const forecastHint = forecast
          ? `巴黎 ${paris.date.slice(5)} 试算：第 ${forecast.step} 阶 · ${forecast.blocks} 方块 · ${forecast.rainbow} 彩虹`
          : `${squad.length} 人 · ${boss ? boss.aoe ? "有群攻，注意抗性" : "随机单体攻击" : "可选单个首领查克制"}`;
        optSummaryEl.innerHTML = `<div class="opt-kpi-row">
          ${kpi("方块首领 · " + options[tier], boss ? esc(boss.name) : "16 位首领均值", forecastHint)}
          ${kpi("平日 · " + label, describe(weekday), detail(weekday))}
          ${kpi("周末 · 全味", describe(weekend), detail(weekend))}
          ${kpi("平日首领口味", tastePicker, taste === "spe" ? "首领每 4.17 秒出手" : "单味强化对应属性 20%")}
          </div>`;
        setOptBottomNotes(
          (forecast ? `<p class="region-summary">按巴黎 ${paris.date}、所选首领、${paris.isWeekend ? "全味" : label}和当前站位试算：第 ${forecast.step} 阶，普通方块 ${forecast.blocks} 颗，彩虹 ${forecast.rainbow} 颗（调换站位顺序会改变结果）。</p>` : "") +
          `<p class="region-summary">合众联盟通关后每天 1 次。150 秒内，我方约每 1.1 秒普攻一次，每 12 秒打出 3 倍伤害，速度不缩短间隔。平日第 8 阶得 3 颗彩虹，周末第 2、4、7、9、12 阶各得 1 颗。</p>` +
          `<p class="region-summary">${saveMode ? "按存档逐只评估伤害与承伤后选队，再按站位模拟。" : `全图鉴实时选队模拟（Lv.100 ${tier === "r0" ? "R0 无异色" : `R${tier[1]} 全异色含闪光神兽 & Mega +20%`}，主攻口味 ×${tasteMult.toFixed(1)}）。`}平均值为固定种子抽样，首领和口味以游戏内为准。</p>`
        );
        optSummaryEl.querySelector("[data-bloc-taste]").onchange = (ev) => {
          window._blocTasteOverride = ev.target.value;
          renderOptimizer();
        };
        optTestedTiersEl.innerHTML = `<div class="variant-compare-panel"><div class="variant-compare-title">切换练度重新模拟</div>
          <div class="variant-compare-grid">${Object.entries(options).map(([key, title]) => {
            const sync = key === "save" && !importedSave;
            return `<button type="button" class="variant-card is-clickable ${tier === key ? "is-rec" : ""}" aria-pressed="${tier === key}"
              ${sync ? 'data-ws-jump="overview"' : `data-bloc-tier="${key}"`}><span class="variant-card-head">${title}
              ${sync ? " · 去同步" : tier === key ? '<span class="tag tag-teal">当前</span>' : ""}</span></button>`;
          }).join("")}</div></div>`;
        const members = squad.map(mon => {
          const stats = engine.computeStats({ ...mon, hpMult: window.POKECATCH_MODEL.combat.HP_BOOST });
          const move = boss ? raid.blocMove(mon, boss.id) : null;
          const attack = move ? move.stat : stats.atk >= stats.spa ? "atk" : "spa";
          const type = move ? typeNameMap[move.type] + "系 ×" + move.eff : "随首领选招";
          const profile = (attack === "atk" ? "物攻 " : "特攻 ") + stats[attack];
          return { mon, stats, move, type, profile };
        });
        optBestTeamEl.innerHTML = members.map(({ mon, stats, move, type, profile }, i) => renderRichPokeCard({
          id: mon.id, name: names(mon.id), slotLabel: `#${i + 1}`, shiny: mon.shiny,
          mon: saveMode ? mon : null, fromSave: saveMode,
          badgeHtml: `<span class="tag tag-teal">${badge(mon)}</span>`,
          reason: move ? `${type} · 威力 ${Number(move.power.toFixed(1))}${move.stab > 1 ? " · 本系 ×1.5" : ""}` : "通用站位，招式随首领属性改变",
          metaLeft: profile, metaRight: `HP ${stats.hp}`
        })).join("");
        optTableHeadEl.innerHTML = "<th>站位</th><th>成员</th><th>练度</th><th>HP</th><th>主攻</th><th>招式效果</th><th>双防</th>";
        optTableBodyEl.innerHTML = members.map(({ mon, stats, type, profile }, i) =>
          `<tr><td>#${i + 1}</td><td>${esc(names(mon.id))}${mon.shiny ? " ★" : ""}</td><td>${badge(mon)}</td><td>${stats.hp}</td>
          <td>${profile}</td><td>${type}</td><td>${stats.def} / ${stats.spd}</td></tr>`).join("");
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
      const activeBuild = window._leagueBuild || "r5";
      const maxLeg = model.ELITE.LEGENDS;
      const cache = (window._leagueOptCache ||= new Map());
      const saveSig = computeSaveSig();

      // Unified full-dex candidate pool (all 50 Megas + all 95 Legendaries/forms + combat-distinct forms + viable final evos)
      const buildAllSpecs = (rank, shiny, shinyBonus = 0.20, presetTastePct = 0) => {
        const effTastePct = Math.max(presetTastePct, Math.max(0, (tasteMult || 1) - 1));
        return getFullLiveRoster({ viableOnly: true }).map((m) => {
          const isShiny = Boolean(shiny) && canMonBeShiny(m.id);
          return {
            id: m.id,
            level: 100,
            rank,
            shiny: isShiny,
            shinyBonus: isShiny ? shinyBonus : 0,
            tastePct: effTastePct,
            tasteStat: (m.base?.[1] || 0) >= (m.base?.[3] || 0) ? "atk" : "spa",
            _mon: m
          };
        });
      };

      const solveLeagueCached = (tag, specs, mLeg) => {
        const key = `${regKey}:${eliteTier}:${tag}:${mLeg}:${tasteMult}:${night ? 1 : 0}:${tag === "save" ? saveSig : "all"}`;
        if (cache.has(key)) return cache.get(key);
        const res = ENG.optimizeLeagueSquad(regKey, eliteTier, specs, {
          maxLeg: mLeg,
          night: night ? true : undefined,
          isLegal: (chosen, cand) => isLegalTeamMember(chosen.map((s) => s._mon), cand._mon, { isElite: true })
        });
        if (res && res.squad?.length) {
          if (cache.size > 60) cache.clear();
          cache.set(key, res);
        }
        return res;
      };

      // Solve active preset build (tier-matched default / r5 / r3 / r0) and save build (if synced)
      const userTastePct = Math.max(0, (tasteMult || 1) - 1);
      const matchedTastePct = Math.max(0.20, userTastePct);
      const presetCfg = {
        matched: {
          label: eliteTier === 5 ? "同阶满配 闪·R5" : `同阶推荐 闪·R${eliteTier}`,
          rank: eliteTier,
          shiny: true,
          shinyBonus: 0.20,
          tastePct: matchedTastePct,
          desc: `全员 Lv.100 闪·R${eliteTier}（含传说闪光 · 异色+20% · 口味+${Math.round(matchedTastePct * 100)}%）`
        },
        r5: {
          label: "全图鉴满配 闪·R5",
          rank: 5,
          shiny: true,
          shinyBonus: 0.20,
          tastePct: Math.max(0.20, userTastePct),
          desc: eliteTier < 5
            ? "全员 Lv.100 闪·R5（含闪光神兽 & Mega · 异色+20% · 精英超阶按 ×0.1 折算）"
            : "全员 Lv.100 闪·R5（含闪光神兽 & Mega · 异色+20% · 口味+20%）"
        },
        r3: {
          label: "进阶 闪·R3",
          rank: 3,
          shiny: true,
          shinyBonus: 0.20,
          tastePct: Math.max(0.20, userTastePct),
          desc: "全员 Lv.100 闪·R3（含传说闪光 · 异色+20% · 口味+20%）"
        },
        r0: {
          label: "低配裸板 R0",
          rank: 0,
          shiny: false,
          shinyBonus: 0,
          tastePct: userTastePct,
          desc: userTastePct > 0
            ? `全员 Lv.100 裸面板 R0（无异色 · 口味+${Math.round(userTastePct * 100)}%）`
            : "全员 Lv.100 裸面板 R0（无异色 · 跨阶低配测算）"
        }
      };
      const curPreset = presetCfg[activeBuild] || presetCfg.r5;
      const presetRes = solveLeagueCached(
        activeBuild,
        buildAllSpecs(curPreset.rank, curPreset.shiny, curPreset.shinyBonus, curPreset.tastePct),
        maxLeg
      );

      let saveRes = null;
      if (importedSave) {
        const leagueLinkTo = importedSave.link?.to || null;
        const svAll = getCandidateRoster("save").filter((m) =>
          !leagueLinkTo || (leagueLinkTo === regKey) === (groupOfReg(m.reg) === leagueLinkTo)
        );
        if (svAll.length) {
          const svSpecs = svAll.map((m) => ({
            id: m.id, level: m.level || 100, rank: m.rank || 0, shiny: Boolean(m.shiny), shinyBonus: m.shinyBonus,
            taste: m.saveTaste || null, _mon: m
          }));
          saveRes = solveLeagueCached("save", svSpecs, model.ELITE.LEGENDS);
        }
      }

      const activeRes = poolMode === "save" ? saveRes : presetRes;
      const activeSim = activeRes?.sim || { winRate: 0, avgTurns: 0, avgKOs: 0, trainerWinRates: [] };
      const activeSquad = activeRes?.squad || [];
      const trainerCount = league.trainers.length || 1;
      const getTrainerClearRate = (t) => (t && t.condWinRate != null ? t.condWinRate : (t?.winRate ?? 0));
      const avgKOsPerBattle = activeSim.avgKOsPerTrainer != null
        ? Number(activeSim.avgKOsPerTrainer)
        : Number(((activeSim.avgKOs || 0) / trainerCount).toFixed(1));

      const bottleneck = activeSim.trainerWinRates?.length
        ? activeSim.trainerWinRates
            .map((t, idx) => ({ ...t, idx, stageRate: getTrainerClearRate(t) }))
            .sort((a, b) => a.stageRate - b.stageRate || b.power - a.power)[0]
        : null;
      const gemTypeNames = (league.gemTypes || []).map((t) => typeNameMap[t] || t).join(" / ");
      const hasFrame = GAME_RULES_V61.ELITE_FRAME_TIERS.includes(eliteTier);
      const wrCls = activeSim.winRate >= 85 ? "tag-teal" : activeSim.winRate >= 40 ? "tag-gold" : "tag-red";

      if (optTestedTiersEl) {
        const useSaveLeagueTiers = Boolean(importedSave && poolMode === "save" && saveRes?.squad?.length);
        const leagueTierTone = (wr) => (wr >= 85 ? "is-pass" : wr >= 40 ? "is-mid" : "is-low");
        const getLeagueSaveTierSim = (t) => {
          if (t === eliteTier && saveRes?.sim) return saveRes.sim;
          const fullHit = cache.get(`${regKey}:${t}:save:${maxLeg}:${tasteMult}:${night ? 1 : 0}:${saveSig}`);
          if (fullHit?.sim) return fullHit.sim;
          const tCache = (window._leagueSaveTierCache ||= new Map());
          const tKey = `${regKey}:${t}:${night ? 1 : 0}:${saveSig}`;
          if (tCache.has(tKey)) return tCache.get(tKey);
          const sRes = ENG.simulateLeagueSquad(regKey, t, saveRes.squad, 30, night ? { night: true } : undefined);
          if (sRes && sRes.valid) {
            if (tCache.size > 120) tCache.clear();
            tCache.set(tKey, sRes);
            return sRes;
          }
          return null;
        };

        const ladderHtml = [1, 2, 3, 4, 5]
          .map((t) => {
            const isAct = t === eliteTier;
            const rewardStr = GAME_RULES_V61.ELITE_FRAME_TIERS.includes(t) ? "传说宝石 + 边框" : "1 传说宝石";
            if (useSaveLeagueTiers) {
              const svSim = getLeagueSaveTierSim(t);
              const metaCls = svSim ? leagueTierTone(svSim.winRate) : "";
              const metaStr = svSim ? `存档 ${svSim.winRate}% · ${svSim.avgTurns}回` : rewardStr;
              return `<button type="button" class="tier-step-btn ${isAct ? "is-active" : ""}" data-league-tier="${t}">
                <span class="tier-step-name">${eliteLabels[t]}</span>
                <span class="tier-step-rank">敌 R${t} · ${GAME_RULES_V61.ELITE_FRAME_TIERS.includes(t) ? "宝石+边框" : "传说宝石"}</span>
                <span class="tier-step-meta ${metaCls}">${metaStr}</span>
              </button>`;
            }
            return `<button type="button" class="tier-step-btn ${isAct ? "is-active" : ""}" data-league-tier="${t}">
              <span class="tier-step-name">${eliteLabels[t]}</span>
              <span class="tier-step-rank">敌全员 Lv.100 R${t}</span>
              <span class="tier-step-meta">${rewardStr}</span>
            </button>`;
          })
          .join("");

        const presetKeys = eliteTier < 5 ? ["r5", "matched", "r0"] : ["r5", "r3", "r0"];
        if (poolMode !== "save" && presetCfg[activeBuild] && !presetKeys.includes(activeBuild)) {
          presetKeys.splice(1, 0, activeBuild);
        }
        const presetCardsHtml = presetKeys
          .map((bk) => {
            const cfg = presetCfg[bk];
            const isSel = poolMode !== "save" && activeBuild === bk;
            const cached = cache.get(`${regKey}:${eliteTier}:${bk}:${maxLeg}:${tasteMult}:${night ? 1 : 0}:all`);
            const badge = cached?.sim
              ? `<span class="tag ${cached.sim.winRate >= 85 ? "tag-teal" : cached.sim.winRate >= 40 ? "tag-gold" : "tag-red"}">连战 ${cached.sim.winRate}% · ${cached.sim.avgTurns}回</span>`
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
          const svAvgKoPerBattle = saveRes.sim.avgKOsPerTrainer != null
            ? Number(saveRes.sim.avgKOsPerTrainer)
            : Number(((saveRes.sim.avgKOs || 0) / trainerCount).toFixed(1));
          const isSv = poolMode === "save";
          saveCardHtml = `<button type="button" class="variant-card is-clickable is-save-card ${isSv ? "is-rec" : ""}" data-league-build="save" title="点击切换至我的存档最优 6 人队">
            <div class="variant-card-head">
              <span class="tag ${isSv ? "tag-teal" : "tag-purple"}">我的存档最优 · 最高 R${svMaxR}</span>
              <span class="tag ${svWrCls}">存档 ${svWr}% · ${saveRes.sim.avgTurns}回</span>
            </div>
            <div class="variant-card-sum">场均倒 ${svAvgKoPerBattle} 只（${trainerCount}战累计 ${saveRes.sim.avgKOs} 只） · 共 ${svSumR} 阶 · ${svSh} 闪 · ${svLeg} 传说</div>
          </button>`;
        } else {
          saveCardHtml = `<button type="button" class="variant-card is-clickable is-save-card" data-ws-jump="overview" title="前往同步存档">
            <div class="variant-card-head">
              <span class="tag tag-purple">我的存档最优</span>
              <span class="tag tag-muted">未同步存档</span>
            </div>
            <div class="variant-card-sum">点击前往同步存档，自动从仓库求解联盟精英最优 6 人队并模拟胜率</div>
          </button>`;
        }

        optTestedTiersEl.innerHTML = `<div class="tier-ladder-strip">${ladderHtml}</div>
          <div class="variant-compare-panel">
            <div class="variant-compare-title">
              <span>方案对照（${esc(league.name)} · ${eliteLabels[eliteTier]}）</span>
            </div>
            <div class="variant-compare-grid">${saveCardHtml}${presetCardsHtml}</div>
          </div>`;
      }

      optSummaryEl.innerHTML = `
        <div class="opt-kpi-row">
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">挑战目标 · ${eliteLabels[eliteTier]}${poolMode === "save" ? "（我的存档）" : `（${curPreset.label}）`}</div>
            <div class="opt-kpi-val">${esc(league.name)} <span class="tag tag-muted">敌全员 R${eliteTier} (×${Math.pow(1.15, eliteTier).toFixed(2)})</span></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">共 ${trainerCount} 场 1v1 连战 · 战间自动满血</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">${poolMode === "save" ? "存档连战通关率" : "全图鉴连战通关率"}（${activeSim.runs || 50}局 · 连过 ${trainerCount} 关）</div>
            <div class="opt-kpi-val"><span class="tag ${wrCls}">${poolMode === "save" ? "存档通关" : "连战通关"} ${activeSim.winRate}%</span> <span class="tag tag-muted">场均倒 ${avgKOsPerBattle} 只</span></div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">全部 ${trainerCount} 战（战间满血）累计均倒 ${activeSim.avgKOs} 只 · 总均耗时 ${activeSim.avgTurns} 回合</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">核心瓶颈关卡</div>
            <div class="opt-kpi-val">${bottleneck ? `${esc(bottleneck.name)} <span class="tag ${bottleneck.stageRate >= 85 ? "tag-teal" : bottleneck.stageRate >= 40 ? "tag-gold" : "tag-red"}">单关 ${bottleneck.stageRate}%</span>` : "-"}</div>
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
          const owned = importedSave?.ownedByVariant?.get(`${sp.id}:${sp.shiny ? 1 : 0}`) || null;
          const badge = sp._mon?.fromSave
            ? `<span class="tag tag-teal">Lv.${sp.level}${sp.rank ? ` R${sp.rank}` : ""}${sp.shiny ? " ★" : ""}</span>`
            : `<span class="tag tag-cobalt">Lv.${sp.level || 100} R${sp.rank || 0}${sp.shiny ? " ★" : ""}</span>${owned ? `<span class="tag tag-teal">${sp.shiny ? "已有闪" : "已有"} Lv.${owned.best.level}</span>` : ""}`;
          return renderRichPokeCard({
            id: sp.id,
            name: m.name || getMonName(sp.id),
            slotLabel: `#${i + 1}`,
            slotTone: "is-gold",
            badgeHtml: badge,
            shiny: Boolean(sp.shiny),
            mon: sp._mon?.fromSave ? sp._mon : null,
            fromSave: Boolean(sp._mon?.fromSave),
            reason: `1v1 车轮换人主力 · 覆盖 ${esc(league.name)} 高压关`,
            metaLeft: `全连战 <strong>${activeSim.winRate}%</strong>`,
            metaRight: `场均倒 <strong>${avgKOsPerBattle}只</strong>`
          });
        })
        .join("");

      optTableHeadEl.innerHTML = `<th>关次</th><th>天王 / 冠军</th><th>专精属性</th><th>强度倍率</th><th>敌方满级 R${eliteTier} 阵容</th><th>单关通关率</th>`;
      optTableBodyEl.innerHTML = league.trainers
        .map((tr, idx) => {
          const trRes = activeSim.trainerWinRates?.[idx];
          const wr = getTrainerClearRate(trRes);
          const wrTag = wr >= 85 ? "tag-teal" : wr >= 40 ? "tag-gold" : "tag-red";
          const koMeta = trRes && trRes.avgKOs != null ? ` <span class="tag tag-muted">均倒 ${trRes.avgKOs} 只</span>` : "";
          const cumWr = trRes?.cumulativeWinRate ?? trRes?.winRate;
          const rateTitle = trRes && cumWr != null && cumWr !== wr
            ? ` title="单关独立胜率 ${wr}% · 累计至此关通关率 ${cumWr}%"`
            : "";
          const enemyNames = ((night && tr.nightTeam) ? tr.nightTeam : tr.team).map((id) => getMonName(id)).join("、");
          return `<tr>
            <td><strong>#${idx + 1}</strong></td>
            <td class="boss-name">${esc(tr.name)} ${tr.champion ? `<span class="tag tag-gold">冠军</span>` : ""}</td>
            <td><span class="tag tag-cobalt">${esc(typeNameMap[tr.type] || tr.type)}</span></td>
            <td><strong>×${tr.power.toFixed(2)}</strong></td>
            <td style="font-size:0.82rem;color:var(--ink-soft);">${esc(enemyNames)}</td>
            <td><span class="tag ${wrTag}"${rateTitle}>${wr}%</span>${koMeta}</td>
          </tr>`;
        })
        .join("");
    }

    if (saveFallback && optSummaryEl) {
      optSummaryEl.insertAdjacentHTML("afterbegin", `<div class="opt-fallback-note">尚未导入存档，已暂按全图鉴最优解计算</div>`);
    }
  }

  if (bossRegionTabsEl) {
    bossRegionTabsEl.addEventListener("click", (e) => {
      const poolBtn = e.target.closest("[data-boss-pool]");
      if (poolBtn) {
        const nextPool = poolBtn.dataset.bossPool === "save" ? "save" : "live";
        window._bossVariantSel = null;
        if (optPoolEl) optPoolEl.value = nextPool;
        renderBossPicker(false);
        renderOptimizer();
        return;
      }
      const btn = e.target.closest("[data-boss-region]");
      if (!btn) return;
      activeBossRegion = btn.dataset.bossRegion || "all";
      renderBossPicker(false);
    });
  }
  if (bossSpriteGridEl) {
    bossSpriteGridEl.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-boss-pick]");
      if (!chip || !optTargetEl) return;
      optTargetEl.value = chip.dataset.bossPick;
      renderBossPicker(false);
      renderOptimizer();
    });
  }
  if (optCaveFromEl) {
    optCaveFromEl.addEventListener("change", () => {
      window._caveMultiCache?.clear();
      renderOptimizer();
    });
  }
  if (optCaveMultiSquadEl) {
    const activateCaveSquad = (card) => {
      if (!card) return;
      const idx = Number(card.dataset.caveSquadIdx);
      if (!Number.isInteger(idx)) return;
      window._activeCaveSquadIdx = idx;
      renderOptimizer();
    };
    optCaveMultiSquadEl.addEventListener("click", (e) => {
      activateCaveSquad(e.target.closest("[data-cave-squad-idx]"));
    });
    optCaveMultiSquadEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const card = e.target.closest("[data-cave-squad-idx]");
        if (card) {
          e.preventDefault();
          activateCaveSquad(card);
        }
      }
    });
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
        if (optPoolEl && optPoolEl.value === "save") optPoolEl.value = "live";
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
      const val = bossVarBtn.dataset.bossVariant;
      if (val === "save") {
        window._bossVariantSel = null;
        if (optPoolEl) optPoolEl.value = "save";
        renderOptimizer();
        return;
      }
      if (val === "live") {
        window._bossVariantSel = null;
        if (optPoolEl) optPoolEl.value = "live";
        renderOptimizer();
        return;
      }
      if (optPoolEl) optPoolEl.value = "live";
      const bossVal = optTargetEl?.value || "";
      const tierVal = optBossTierEl?.value || "0";
      window._bossVariantSel = { key: `${bossVal}:${tierVal}:hist`, idx: Number(val) || 0 };
      renderOptimizer();
      return;
    }
    const caveTierBtn = e.target.closest("[data-cave-tier]");
    if (caveTierBtn) {
      const val = caveTierBtn.dataset.caveTier;
      if (val === "save") {
        if (optPoolEl) optPoolEl.value = "save";
      } else {
        if (optPoolEl) optPoolEl.value = "live";
      }
      renderOptimizer();
      return;
    }
    const candyTierBtn = e.target.closest("[data-candy-tier]");
    if (candyTierBtn) {
      const val = candyTierBtn.dataset.candyTier;
      if (val === "save") {
        if (optPoolEl) optPoolEl.value = "save";
      } else {
        if (optPoolEl) optPoolEl.value = "live";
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
        if (optPoolEl && optPoolEl.value === "save") optPoolEl.value = "live";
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
        const val = blocSel.value || "";
        setTodayDailyChoice(paris.date, { blocTaste: val || null });
        window._blocTasteOverride = val;
        renderDailyBroadcast();
        if (activeOptMode === "bloc") renderOptimizer();
      }
    });
  }
  renderDailyBroadcast();
  startBroadcastTicker();

  optModeTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-opt-mode]");
    if (!btn) return;
    activeOptMode = btn.dataset.optMode;
    window._bossVariantSel = null;
    syncOptModeButtons();
    populateOptTargets();
    renderOptimizer();
  });
  if (optTargetEl) {
    optTargetEl.addEventListener("change", () => {
      window._bossVariantSel = null;
      if (activeOptMode === "boss") renderBossPicker(true);
      renderOptimizer();
    });
  }
  if (optBossTierEl) {
    optBossTierEl.addEventListener("change", () => {
      window._bossVariantSel = null;
      renderOptimizer();
    });
  }
  if (optPoolEl) {
    optPoolEl.addEventListener("change", () => {
      window._bossVariantSel = null;
      renderOptimizer();
    });
  }
  if (optTasteEl) optTasteEl.addEventListener("change", renderOptimizer);
  optNightEl.addEventListener("change", renderOptimizer);
  if (optStatusEl) optStatusEl.addEventListener("change", renderOptimizer);
  if (optPoolEl) optPoolEl.value = importedSave ? "save" : "live";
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

  const budgetId = document.getElementById("budget-id");
  const budgetFrom = document.getElementById("budget-from");
  const budgetTo = document.getElementById("budget-to");
  for (const key of Object.keys(model.tiers)) budgetId.add(new Option("#"+key+" "+getMonName(Number(key)),key));
  for (let rank=0;rank<=5;rank++) {
    budgetFrom.add(new Option("R"+rank,rank));
    budgetTo.add(new Option("R"+rank,rank));
  }
  budgetId.value = "130";
  budgetTo.value = "5";
  function renderBudget(autoRank) {
    const id = Number(budgetId.value);
    const best = importedSave?.ownedById.get(id)?.best;
    if (autoRank) budgetFrom.value = String(best?.rank || 0);
    const start = Number(budgetFrom.value);
    for (const option of budgetTo.options) option.disabled = Number(option.value) < start;
    if (Number(budgetTo.value) < start) budgetTo.value = "5";
    const plan = window.GuideModels.budget(id,start,Number(budgetTo.value),importedSave?.underGems);
    const label = window.GuideModels.tierName[plan.tier];
    const inventory = importedSave ? `库存 ${plan.have} 颗，缺 ${plan.missing} 颗。` : "尚未导入存档，按零库存计算。";
    const cost = plan.price === null ? "至尊宝石从晶洞获得，柜台不售。" : `缺口折合 ${plan.price.toLocaleString("zh-CN")} 碎片，未计合成。`;
    document.getElementById("budget-result").textContent = `${plan.types.map(t=>typeNameMap[t]).join(" / ")} · ${label}宝石 × ${plan.need}`;
    document.getElementById("budget-detail").textContent = inventory + cost + "每次升阶需 Lv.100，升阶后回到 Lv.5。";
  }
  budgetId.onchange = () => renderBudget(true);
  budgetFrom.onchange = budgetTo.onchange = () => renderBudget(false);
  renderBudget(true);

  if (gemRarityBannerEl) {
    gemRarityBannerEl.innerHTML = `
      <div class="callout">
        <strong>v${esc(model.version)} 升阶用石</strong>
        <ul class="ed-bullets">
          <li>胡地、耿鬼、暴鲤龙、电龙、大钢蛇、黑鲁加、波士可多拉、电击兽、电击魔兽、迷唇姐和巨翅飞鱼用稀有宝石。勾魂眼和大嘴娃用罕见宝石。</li>
          <li>普通 Mega 保留原阶数。8 只至尊 Mega 使用至尊宝石，柜台不售，也不能合成。</li>
          <li>上方为 v0.6.1 历史投入排序，旧分池与天数仅作参考，以上述新稀有度为准。</li>
        </ul>
      </div>`;
  }

  function renderGemRankTabs() {
    gemRankTabsEl.innerHTML = gemRankCategories
      .map((c) => `<button type="button" class="tab-btn ${c.id === activeGemRankTab ? "is-active" : ""}" data-gem-rank-tab="${c.id}">${c.label}</button>`)
      .join("");
  }
  function renderGemRankUp() {
    renderBudget(true);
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
              ownTag = info ? `<span class="tag tag-teal">Lv.${info.best.level}${info.best.shiny ? "★" : ""}</span>${formatActivityBadge(info, true)}` : `<span class="tag tag-muted">未有</span>`;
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
            const daysBadge = model.tiers[item.id] == null ? "" : `<span class="p2d-days">当前 · ${window.GuideModels.tierName[model.tiers[item.id]]}</span>`;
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
      { key: "shiny", rows: p2d.shinyTop5, title: "异色优先", scope: "314 非传说", tag: "历史测算 +10%", tone: "gold", desc: "先抓/先刷闪光收益最高的常规宝可梦" },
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
                  const ownHtml = owned ? `<span class="p2d-mon-own">Lv.${owned.best.level}${owned.best.shiny ? "★" : ""}</span>` : "";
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
                        <button type="button" class="btn-secondary p2d-jump-btn" data-bench-jump="world:shield_r5">护盾 18 人队 ↗</button>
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
                                <span class="p2d-bench-kicker tone-teal">糖果塔 · 神奇糖无日上限</span>
                                <h4 class="p2d-bench-title">F50 参考 6 人队（免每日换队）</h4>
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
      <div class="subhead" style="margin-top:18px;">传说 Mega · 巴黎时间周二开放，首领以服务器为准（以下为历史模拟）</div>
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

      <div class="subhead">全 50 只 Mega 种族值与 42 颗 Mega 石获取路线（旧版掉率仅供参考）</div>
      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; margin-bottom:10px;">
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          ${cats.map((c) => `<button type="button" class="tab-btn ${activeMegaCat === c.key ? "is-active" : ""}" data-mega-cat="${c.key}" style="padding:4px 10px; font-size:12px;">${esc(c.label)}</button>`).join("")}
        </div>
        <input id="kalos-mega-search" type="search" value="${esc(megaSearchQuery)}" placeholder="搜索 Mega 名称 / 属性 / 地点 / 天气..." style="min-width:220px; padding:6px 10px; border-radius:8px; border:1px solid var(--border); background:var(--bg-elevated); color:var(--ink);" />
      </div>
      <div style="font-size:12px; color:var(--ink-muted); margin-bottom:10px;">
        共匹配 <strong>${filtered.length}</strong> / ${K.megas.length} 只 Mega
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
              <th>获取分类</th>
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
                      <div style="font-size:11.5px; color:var(--ink-muted);">原形: #${m.baseId} ${esc(m.baseName)}</div>
                    </td>
                    <td style="white-space:nowrap;">${m.types.map((t) => typePillHtml(t)).join(" ")}</td>
                    <td style="white-space:nowrap;"><strong>${m.bst}</strong> <span style="color:var(--teal); font-size:12px;">(+${m.bstDelta})</span></td>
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

  const referenceCards = [
    ["野外捕获与游走",[
      "在顶栏按名称或编号查普通野生宝可梦的捕获率。普通单球概率为捕获值 × 0.6 ÷ 255，再乘树果倍率。",
      `游走停留 ${model.ROAMING.STAY_MIN} 分钟，基础捕获率 ${100*model.ROAMING.CATCH}%。特殊战斗按专属规则结算。`
    ]],
    ["地区与收集",[
      `符合群聚条件时，卡洛斯触发概率为 ${100*model.HORDE.CHANCE}%，一次出现 ${model.HORDE.SIZE} 只。`,
      `花岩怪任务需 ${model.SOULS.need} 个灵魂。收集基格尔德细胞前先取得哲尔尼亚斯和伊裴尔塔尔，目标 ${model.CELLS.need} 枚。`
    ]],
    ["交换与游戏厅",[
      `普通、罕见、稀有的交换基础费用依次为 ${model.ONLINE_TRADE.FEE.map(n=>n.toLocaleString()).join(" / ")} ₽，异色乘 ${model.ONLINE_TRADE.SHINY_FEE}。传说、幻兽、Mega 和唯一个体不可交换。`,
      `六地区老虎机每次投入 ${model.casinoBets[0].toLocaleString()} ₽。市场与限时活动开放情况请在游戏中确认。`
    ]],
    ["数据范围",[
      `<a href="${model.source}" target="_blank" rel="noopener">客户端 v${model.version}</a> · ${model.date} · 构建 ${model.build}。核对了 721 种基础宝可梦、50 个 Mega 和 ${model.mapCount} 组栖息地数据。`,
      "速算使用公开配置。队伍筛选、战损和胜率是本地估计。每日首领、活动及账号进度以游戏为准。"
    ]]
  ];
  document.getElementById("model-reference").innerHTML = referenceCards.map(([title,items])=>
    `<article class="sys-card"><h3>${title}</h3><ul>${items.map(line=>`<li>${line}</li>`).join("")}</ul></article>`).join("");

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
  // 7. Pokédex Completion Planner (Reads save.dex #1-#721)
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
    return id <= 649 ? "unova" : "kalos";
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
          同步你的 Poke'Catch 存档后，这里会自动扫描 <strong>#1–#721 全图鉴缺口</strong>，按地区整理进化、孵蛋、任务和野外获取线索。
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
      const progress = importedSave.shinyProgress[r.id];
      return `
        <div class="kpi-box">
          <div class="kpi-label">${r.name} (#${r.start}–${r.end})</div>
          <div class="kpi-val">${caught} / ${total} ${done ? '<span class="tag tag-teal">已全图鉴 ×2闪</span>' : `<span class="tag tag-gold">缺 ${total - caught}</span>`}</div>
          <div class="kpi-label">异色 ${progress.n}/${progress.total} · 属性 +${Math.round(progress.bonus*100)}%${progress.next ? ` · 距下档 ${progress.next} 只` : ""}</div>
        </div>`;
    });

    dexProgressEl.innerHTML =
      `<div class="kpi-box"><div class="kpi-label">全国总进度 (Gen 1–6)</div><div class="kpi-val">${totalCaught} / 721 <span class="tag tag-cobalt">缺 ${721 - totalCaught}</span></div></div>` +
      regionCards.join("");

    const regFilter = dexRegFilterEl.value;
    const missingIds = [];
    for (let i = 1; i <= 721; i++) {
      if (!owned.has(i)) {
        const reg = getRegionOfId(i);
        if (regFilter === "all" || regFilter === reg) missingIds.push(i);
      }
    }

    const extraData = window.PLUGIN_EXTRA_DATA || null;
    function lookupExtraEvo(id) {
      const me = extraData?.missingEvolutions;
      if (!me) return null;
      const list = Array.isArray(me) ? me : (Array.isArray(me.items) ? me.items : (Array.isArray(me.list) ? me.list : null));
      const evoItems = (!Array.isArray(me) && me.evoItems) || extraData?.evoItems || {};
      const hit = list ? list.find((e) => Number(e?.to ?? e?.id) === id) : (me[id] || null);
      if (!hit || typeof hit !== "object") return null;
      const fromId = Number(hit.from || hit.prev || 0);
      const fromName = hit.fromName || (fromId ? getMonName(fromId) : "");
      const itemKey = hit.item || hit.edge?.item || "";
      const itemZh = hit.itemZh || (itemKey ? (evoItems[itemKey] || itemKey) : "");
      const lv = hit.level || hit.edge?.level || 0;
      const cond = [lv ? `Lv.${lv}` : "", itemZh].filter(Boolean).join(" + ") || "见游戏图鉴";
      return {
        type: "evo",
        from: fromId || undefined,
        method: `${fromName || `#${fromId}`}${fromId ? ` (#${fromId})` : ""} · ${cond}`
      };
    }
    function lookupExtraRoute(id) {
      const mr = extraData?.missingRoutes;
      if (!mr) return null;
      const list = Array.isArray(mr) ? mr : (Array.isArray(mr.items) ? mr.items : (Array.isArray(mr.list) ? mr.list : null));
      const hit = list ? list.find((r) => Number(r?.id) === id) : (mr[id] || null);
      if (!hit || typeof hit !== "object") return null;
      const spawns = Array.isArray(hit.spawns) ? hit.spawns : [];
      if (!spawns.length) return null;
      const s = spawns[0];
      const regLabel = regCnMap[hit.rg || getRegionOfId(id)] || hit.rg || "";
      const mapLabel = [regLabel, s.label || "野外"].filter(Boolean).join(" · ") + (spawns.length > 1 ? `（共 ${spawns.length} 处）` : "");
      const pctStr = typeof s.pct === "number" ? `${(s.pct * 100).toFixed(s.pct < 0.01 ? 2 : 1)}%` : "基础分布";
      const lvStr = s.min != null && s.max != null ? `Lv.${s.min}–${s.max}` : "见游戏图鉴";
      return { type: "wild", map: mapLabel, weather: pctStr, time: lvStr };
    }

    const buckets = { wild: [], instant: [], special: [], legendary: [] };
    for (const id of missingIds) {
      const meta = dexData.entries[id] || window.GuideModels.acquisition(id, getMonName) || lookupExtraEvo(id) || lookupExtraRoute(id);
      const reg = getRegionOfId(id);
      const name = meta?.name || getMonName(id);
      if (!meta) {
        buckets.wild.push({ id, name, reg, map: `${regCnMap[reg]} · 请查游戏图鉴的出没地点`, weather: "未核实", time: "未核实" });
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
        const key = JSON.stringify([item.map,item.weather,item.time]);
        if (!byMap.has(key)) byMap.set(key, { map: item.map, reg: item.reg, weather: item.weather, time: item.time, mons: [] });
        byMap.get(key).mons.push(item);
      }
      const mapRows = [...byMap.values()];
      dexBodyEl.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>目标地图（共 ${mapRows.length} 组）</th><th>推荐天气</th><th>推荐时间段</th><th>可刷缺失物种</th></tr>
            </thead>
            <tbody>
              ${mapRows
                .map(
                  (r) => `
                <tr>
                  <td class="dex-map-cell">${esc(r.map)}</td>
                  <td class="dex-wrap-cell">${esc(r.weather)}</td>
                  <td class="dex-wrap-cell">${esc(r.time)}</td>
                  <td><div class="lineup-cell">${r.mons.map((m) => `<span class="lineup-badge">#${m.id} ${esc(m.name)}</span>`).join("")}</div></td>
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
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>编号</th><th>缺失图鉴（仓库可立得 ${readyInPc.length}/${list.length}）</th><th>状态</th><th>具体获取方式</th></tr>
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
                      <td class="boss-name">${esc(m.name)}</td>
                      <td>${badge}</td>
                      <td class="dex-wrap-cell" style="max-width: none;">${esc(m.method)}</td>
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
                      <td class="boss-name">${esc(m.name)}</td>
                      <td><span class="tag ${m.type === "roam" ? "tag-gold" : "tag-red"}">${m.type === "roam" ? "游走神兽" : "固定挑战"}</span></td>
                      <td class="dex-wrap-cell" style="max-width: none;"><strong>${esc(m.map)}</strong> ｜ ${esc(m.time)}</td>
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
        `<option value="all">全部 11 波（53 只常规神兽）+ 7 种特殊形态</option>` +
        waves.map((w) => `<option value="w${w}">第 ${w} 波</option>`).join("") +
        `<option value="special">7 种特殊形态（需精英解锁）</option>`;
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
            <div class="opt-kpi-label">常规神兽 11 波（53 只，不含世界首领阿尔宙斯）</div>
            <div class="opt-kpi-val"><span class="tag tag-teal">最低单步胜率 ${SB.minWr}%</span></div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">7 种特殊形态验证</div>
            <div class="opt-kpi-val"><span class="tag tag-gold">历史参考阵容</span></div>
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
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">F10/20/30 及后续每 20 层得 5 神奇糖 · 无日上限</div>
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
        <details class="rule-notes-details">
          <summary>收益公式与跨区衰减说明</summary>
          <div class="rule-notes-body">
            <ul class="ed-bullets">
              <li><strong>训练师金钱公式</strong>：<code>${esc(fm.formula)}</code></li>
              <li><strong>跨区衰减</strong>：落后 1/2/3+ 地区收益乘 <code>0.75 / 0.60 / 0.50×</code>，优先最新已通高收益章节挂机</li>
            </ul>
          </div>
        </details>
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
      <div class="subhead" style="margin-top:0;">口味与能量方块养成优先榜</div>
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
              mon: own?.best || null,
              fromSave: Boolean(own),
              badgeHtml: `<span class="tag ${tierCls}">${esc(item.tier)} · ${item.score}分</span>${own ? `<span class="tag tag-teal">已有 Lv.${own.maxLevel}</span>` : ""}`,
              flavorOverride: item.main,
              reason: (item.scenes || []).join(" · "),
              metaLeft: `<strong>${esc(item.target)}</strong>`,
              metaRight: esc(item.role)
            });
          })
          .join("")}
      </div>
      <details class="rule-notes-details">
        <summary>口味与能量方块洗炼规则</summary>
        <div class="rule-notes-body">
          <p class="region-summary" style="margin:0;">${esc(TP.stepsNote || "用彩虹方块洗出「喜欢主攻 +10% / 嫌弃废攻 -20%」即得起步收益，再喂单色方块补满 25 颗（+20%）；红（辣·物攻）与蓝（涩·特攻）互不抢库存。")}</p>
        </div>
      </details>`;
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

  // Direction B collapsible left sidebar & mobile drawer
  (function initSidebar() {
    const collapseBtn = document.getElementById("sidebar-collapse-btn");
    const mobileBtn = document.getElementById("mobile-menu-btn");
    const backdrop = document.getElementById("sidebar-backdrop");
    const SIDEBAR_KEY = "pokecatch_guide_sidebar_collapsed_v1";

    document.querySelectorAll(".sidebar-nav .ws-tab").forEach((btn) => {
      const label = btn.querySelector(".nav-label");
      if (label && !btn.getAttribute("title")) {
        btn.setAttribute("title", label.textContent.trim());
      }
    });

    function setCollapsed(collapsed) {
      document.body.classList.toggle("sidebar-collapsed", collapsed);
      if (collapseBtn) {
        collapseBtn.setAttribute("aria-expanded", String(!collapsed));
        collapseBtn.setAttribute("title", collapsed ? "展开侧边栏" : "折叠侧边栏");
      }
      try { localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0"); } catch (_) {}
    }

    function setMobileOpen(open) {
      document.body.classList.toggle("sidebar-mobile-open", open);
      if (mobileBtn) mobileBtn.setAttribute("aria-expanded", String(open));
      if (backdrop) backdrop.hidden = !open;
    }

    try {
      if (localStorage.getItem(SIDEBAR_KEY) === "1") setCollapsed(true);
    } catch (_) {}

    if (collapseBtn) {
      collapseBtn.addEventListener("click", () => {
        setCollapsed(!document.body.classList.contains("sidebar-collapsed"));
      });
    }
    if (mobileBtn) {
      mobileBtn.addEventListener("click", () => {
        setMobileOpen(!document.body.classList.contains("sidebar-mobile-open"));
      });
    }
    if (backdrop) {
      backdrop.addEventListener("click", () => setMobileOpen(false));
    }
    document.addEventListener("click", (e) => {
      if (document.body.classList.contains("sidebar-mobile-open") && e.target.closest(".sidebar-nav .ws-tab")) {
        setMobileOpen(false);
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.body.classList.contains("sidebar-mobile-open")) {
        setMobileOpen(false);
      }
    });
  })();

  applyHashRoute();

  window.__POKECATCH_UI_API = {
    extractGameSave,
    buildSaveState,
    applySaveText,
    isLegalTeamMember,
    getCandidateRoster,
    getFullLiveRoster,
    getSaveCaveInstances,
    computeSaveSig,
    formatCaveThemeZh,
    groupOfReg,
    switchWorkspace,
    applyHashRoute,
    renderOptimizer,
    renderDexPlanner,
    buildSearchMatches,
    hashAliases,
    CANONICAL_CAVE_IDS,
    getState: () => ({
      activeOptMode,
      activeSysId,
      importedSave
    })
  };

  if (window.opener) {
    try {
      window.opener.postMessage({ type: "pokecatch-guide-ready" }, "*");
    } catch (_) {}
  }
})();

