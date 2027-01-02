(function () {
  const data = window.POKECATCH_GUIDE_DATA;
  if (!data) return;

  // Strict MV3 CSP: single capturing error listener handles data-img-err attributes
  document.addEventListener("error", (e) => {
    const el = e.target;
    if (!el || el.tagName !== "IMG") return;
    const mode = el.getAttribute("data-img-err");
    if (!mode) return;
    if (mode === "hide") {
      el.style.display = "none";
    } else if (mode === "dim") {
      el.style.opacity = "0.2";
    } else if (mode === "fallback") {
      const fb = el.getAttribute("data-fallback-src");
      if (fb && !el.dataset.fbTried) {
        el.dataset.fbTried = "1";
        el.src = fb;
      } else {
        el.style.opacity = "0.2";
      }
    }
  }, true);

  // Compact layout toggle when embedded inside Chrome/Edge Side Panel (?embed=sidepanel)
  try {
    const searchStr = typeof location !== "undefined" ? String(location.search || "") : "";
    const isSidepanelEmbed = typeof URLSearchParams === "function"
      ? new URLSearchParams(searchStr).get("embed") === "sidepanel"
      : /(?:^\?|&)embed=sidepanel(?:&|$)/.test(searchStr);
    if (isSidepanelEmbed && document.body) {
      document.body.classList.add("is-sidepanel");
    }
  } catch (_) {}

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
    if (Number(id) === 90125) return "圣诞皮卡丘";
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

  const VIEWER_CACHE_VER = "20270102";
  const VIEWER_SHINY_URLS = {
    wild: `viewer/路闪与捕捉.html?v=${VIEWER_CACHE_VER}`,
    egg: `viewer/蛋闪.html?v=${VIEWER_CACHE_VER}`
  };
  const VIEWER_PREDICT_URLS = {
    slot: `viewer/老虎机.html?v=${VIEWER_CACHE_VER}`,
    trade: `viewer/交易预测.html?v=${VIEWER_CACHE_VER}`,
    taste: `viewer/口味王.html?v=${VIEWER_CACHE_VER}`
  };
  let activeShinySub = "wild";
  let activePredictSub = "slot";

  function getViewerTargetOrigin() {
    return window.location.origin === "null" ? "*" : window.location.origin;
  }

  function getCachedSaveRaw() {
    // Only forward a save which passed validation and is still active in this tab.
    return lastAppliedSig;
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
      const isActive = btn.dataset[dataKey] === resolved;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    }
    if (standaloneEl && targetUrl) {
      standaloneEl.setAttribute("href", targetUrl.replace(/\?v=[^#]+$/, ""));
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

  const CANONICAL_CAVE_IDS = new Set([
    "flooded", "volcanic", "crystal", "shadowy", "ancient", "tunnels",
    "lush", "industrial", "frozen", "ossuary", "hideout", "meteor"
  ]);
  const OPT_MODES = new Set(["boss", "cave", "candy", "world", "bloc", "league"]);
  const hashAliases = {
    overview: ["overview"],
    "save-importer": ["overview"],
    dex: ["dex"],
    optimizer: ["optimizer"],
    "optimizer/boss": ["optimizer", "boss"],
    "optimizer/cave": ["optimizer", "cave"],
    "optimizer/candy": ["optimizer", "candy"],
    "optimizer/world": ["optimizer", "world"],
    "optimizer/bloc": ["optimizer", "bloc"],
    "optimizer/league": ["optimizer", "league"],
    "team-optimizer": ["optimizer"],
    gems: ["gems", "rankup"],
    "gems/rankup": ["gems", "rankup"],
    priority: ["gems", "priority"],
    "gems/priority": ["gems", "priority"],
    taste: ["gems", "taste"],
    "gems/taste": ["gems", "taste"],
    guides: ["guides", "main"],
    kalos: ["guides", "main"],
    mega: ["guides", "systems", "mega"],
    "main-story": ["guides", "main"],
    cave: ["cave"],
    underground: ["cave"],
    bosses: ["optimizer", "boss"],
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
      const active = btn.dataset.gemsSub === subId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    }
    for (const view of gemsSubViews) {
      view.hidden = view.dataset.gemsPanel !== subId;
    }
  }

  let lastNonCaveOptMode = "boss";
  const optViewEl = document.getElementById("view-optimizer");
  const optViewKickerEl = document.getElementById("opt-view-kicker");
  const optViewTitleEl = document.getElementById("opt-view-title");
  const optViewPillsEl = document.getElementById("opt-view-pills");
  const optNightPillEl = document.getElementById("opt-night-pill");
  const optStatusPillEl = document.getElementById("opt-status-pill");
  const OPT_HEADER_DEFAULT = {
    kicker: "Formula Team Optimizer",
    title: "配队与战斗模拟",
    pills: `<span class="ed-pill is-accent">全图鉴满配 <strong>Lv.100 R5 全异色</strong> · 含闪光神兽 &amp; 50 Mega</span>
              <span class="ed-pill">精英 I–V / 联盟限 <strong>1 传说 · 1 Mega</strong></span>
              <span class="ed-pill is-teal">同步存档自动优先「我的存档最优解」</span>`
  };
  const CAVE_HEADER_CHROME = {
    kicker: "Underground Expedition",
    title: "地下洞窟探险与实机层数预测",
    pills: `<span class="ed-pill is-accent"><strong>实机 v0.6.422</strong> · 1–4 并发槽 · 每队 3 人限 <strong>1 Mega</strong></span>
              <span class="ed-pill">不限传说 · 同种支持 <strong>1 普通 + 1 异色</strong>同队</span>
              <span class="ed-pill is-teal">实况槽位续配 · 跨主题联排 · 🔬 自选层数预测</span>`
  };

  function syncOptimizerWorkspaceChrome(isCave) {
    const cfg = isCave ? CAVE_HEADER_CHROME : OPT_HEADER_DEFAULT;
    if (optViewEl) optViewEl.dataset.optView = isCave ? "cave" : "optimizer";
    if (optViewKickerEl) optViewKickerEl.textContent = cfg.kicker;
    if (optViewTitleEl) optViewTitleEl.textContent = cfg.title;
    if (optViewPillsEl) optViewPillsEl.innerHTML = cfg.pills;
    const modeTabsNode = document.getElementById("opt-mode-tabs");
    if (modeTabsNode) modeTabsNode.hidden = Boolean(isCave);
    if (optNightPillEl) optNightPillEl.hidden = Boolean(isCave);
    if (optStatusPillEl) optStatusPillEl.hidden = Boolean(isCave);
  }

  function switchWorkspace(wsId, subId, updateHash = true, extraSub = null) {
    if (wsId === "systems") {
      wsId = "guides";
      subId = subId || "systems";
    }
    const isCaveWs = wsId === "cave" || (wsId === "optimizer" && subId === "cave");
    const targetNavWs = isCaveWs ? "cave" : (wsViews.some((v) => v.dataset.view === wsId) ? wsId : "overview");
    const targetViewId = isCaveWs ? "optimizer" : targetNavWs;
    for (const tab of wsTabs) {
      const active = tab.dataset.ws === targetNavWs;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    }
    for (const view of wsViews) {
      view.hidden = view.dataset.view !== targetViewId;
    }
    if (isCaveWs && typeof syncOptModeButtons === "function" && typeof populateOptTargets === "function") {
      const prevMode = activeOptMode;
      activeOptMode = "cave";
      window._bossVariantSel = null;
      syncOptimizerWorkspaceChrome(true);
      syncOptModeButtons();
      const explicitCaveTarget = subId && subId !== "cave" ? (normalizeCaveThemeKey(subId) || subId) : "";
      if (prevMode !== "cave" || !optTargetEl?.options?.length || explicitCaveTarget) {
        populateOptTargets();
      }
      if (explicitCaveTarget && optTargetEl && [...(optTargetEl.options || [])].some((o) => o.value === explicitCaveTarget)) {
        optTargetEl.value = explicitCaveTarget;
      }
      renderOptimizer();
    } else if (targetNavWs === "optimizer" && typeof syncOptModeButtons === "function" && typeof populateOptTargets === "function") {
      syncOptimizerWorkspaceChrome(false);
      let nextMode = null;
      if (subId && OPT_MODES.has(subId) && subId !== "cave") {
        nextMode = subId;
      } else if (activeOptMode === "cave") {
        nextMode = lastNonCaveOptMode || "boss";
      }
      if (nextMode) {
        activeOptMode = nextMode;
        lastNonCaveOptMode = nextMode;
        window._bossVariantSel = null;
        syncOptModeButtons();
        populateOptTargets();
        renderOptimizer();
      } else {
        syncOptModeButtons();
      }
    }
    if (targetNavWs === "guides" && subId) {
      switchGuideSub(subId);
      if (subId === "systems" && extraSub && typeof renderSysTabs === "function" && data.otherSystems.some((s) => s.id === extraSub)) {
        activeSysId = extraSub;
        renderSysTabs();
        renderSysDetail();
      }
    }
    if (targetNavWs === "gems" && subId) {
      switchGemsSub(subId);
    }
    if (targetNavWs === "shiny") {
      switchShinySub(subId || activeShinySub);
    }
    if (targetNavWs === "predict") {
      switchPredictSub(subId || activePredictSub);
    }
    if (targetNavWs === "offline") {
      if (window.PokecatchOfflinePredictor) {
        window.PokecatchOfflinePredictor.syncSave(getCachedSaveRaw());
      }
      if (typeof renderOfflineUndergroundRng === "function") {
        renderOfflineUndergroundRng();
      }
    }
    if (updateHash) {
      history.replaceState(null, "", `#${targetNavWs}`);
    }
    if (document.body.classList.contains("sidebar-mobile-open")) {
      document.body.classList.remove("sidebar-mobile-open");
      const mobileBtn = document.getElementById("mobile-menu-btn");
      const backdrop = document.getElementById("sidebar-backdrop");
      if (mobileBtn) mobileBtn.setAttribute("aria-expanded", "false");
      if (backdrop) backdrop.hidden = true;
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
  // 1. Global Quick Search (Full-Dex + Forms + Megas + Aliases + Keyboard UX)
  // =========================================================
  const gsInputEl = document.getElementById("global-search-input");
  const gsResultsEl = document.getElementById("global-search-results");

  const SEARCH_MON_ALIASES = {
    3: ["venusaur", "妙蛙"], 6: ["charizard", "喷火", "老喷"], 9: ["blastoise", "水箭"],
    25: ["pikachu", "皮神"], 65: ["alakazam"], 68: ["machamp"], 94: ["gengar"],
    130: ["gyarados", "暴鲤", "红暴"], 131: ["lapras"], 132: ["ditto", "生蛋"],
    143: ["snorlax"], 144: ["articuno", "冰鸟"], 145: ["zapdos", "电鸟"], 146: ["moltres", "火鸟"],
    149: ["dragonite"], 150: ["mewtwo"], 151: ["mew"],
    212: ["scizor", "螳螂"], 214: ["heracross"], 242: ["blissey"],
    243: ["raikou"], 244: ["entei"], 245: ["suicune"], 248: ["tyranitar", "老班", "班吉拉"],
    249: ["lugia"], 250: ["ho-oh", "hooh"], 251: ["celebi"],
    254: ["sceptile"], 257: ["blaziken"], 260: ["swampert"], 282: ["gardevoir"],
    289: ["slaking", "懒人王"], 350: ["milotic"], 373: ["salamence", "血翼飞龙"], 376: ["metagross", "巨金"],
    380: ["latias", "红水都"], 381: ["latios", "蓝水都"], 382: ["kyogre", "海皇牙", "胖头鱼"],
    383: ["groudon", "古拉顿"], 384: ["rayquaza", "裂空"], 385: ["jirachi"], 386: ["deoxys", "代欧"],
    38601: ["deoxys-attack", "攻代欧"], 38602: ["deoxys-defense", "防代欧"], 38603: ["deoxys-speed", "速代欧"],
    407: ["roserade"], 409: ["rampardos", "头盖龙"], 445: ["garchomp", "地龙", "烈咬"], 448: ["lucario"],
    460: ["abomasnow"], 461: ["weavile"], 462: ["magnezone", "磁怪"], 464: ["rhyperior", "超铁暴龙", "重甲暴龙"],
    466: ["electivire"], 471: ["glaceon"], 473: ["mamoswine"], 475: ["gallade"], 479: ["rotom", "洛托姆"],
    483: ["dialga", "钢龙", "时间龙"], 484: ["palkia", "水龙", "空间龙"], 485: ["heatran", "火钢", "蟑螂"],
    486: ["regigigas", "圣柱王"], 487: ["giratina", "鬼龙", "冥王龙"], 48701: ["giratina-origin", "起源鬼龙"],
    488: ["cresselia", "美梦神"], 491: ["darkrai", "噩梦神"], 492: ["shaymin"], 49201: ["shaymin-sky", "天空谢米"],
    493: ["arceus", "创世神", "羊驼"], 494: ["victini"],
    530: ["excadrill", "鼹鼠", "龙头"], 534: ["conkeldurr", "民工"], 553: ["krookodile", "鳄鱼"],
    569: ["garbodor"], 589: ["escavalier"], 591: ["amoonguss", "盾菇"], 598: ["ferrothorn", "草钢", "坚果"],
    609: ["chandelure", "鬼灯"], 635: ["hydreigon", "三头龙"], 637: ["volcarona", "火蛾", "火神虫"],
    638: ["cobalion"], 639: ["terrakion", "岩牛"], 640: ["virizion"],
    641: ["tornadus"], 64101: ["tornadus-therian", "灵兽龙卷云"],
    642: ["thundurus"], 64201: ["thundurus-therian", "灵兽雷电云"],
    643: ["reshiram", "白龙"], 644: ["zekrom", "黑龙"],
    645: ["landorus"], 64501: ["landorus-therian", "灵兽土地云", "土猫"],
    646: ["kyurem", "冰龙"], 64601: ["black kyurem", "kyurem-black", "黑冰", "黑酋", "暗黑冰"],
    64602: ["white kyurem", "kyurem-white", "白冰", "白酋", "焰白冰"],
    647: ["keldeo", "水马"], 648: ["meloetta"], 64801: ["meloetta-pirouette"],
    649: ["genesect", "虫神", "盖诺"],
    652: ["chesnaught"], 658: ["greninja", "忍蛙"], 681: ["aegislash", "鬼剑"], 697: ["tyrantrum"], 699: ["aurorus"],
    709: ["trevenant"], 716: ["xerneas", "x鹿", "哲尔"], 717: ["yveltal", "y鸟", "伊裴"],
    718: ["zygarde", "z神", "基格"], 719: ["diancie"], 720: ["hoopa"], 72001: ["hoopa-unbound", "大胡帕", "解放胡帕"],
    721: ["volcanion", "水火"],
    71501: ["mega mewtwo x", "超梦x", "x梦"], 71502: ["mega mewtwo y", "超梦y", "y梦"],
    72121: ["mega scizor", "超螳螂"], 72141: ["mega heracross", "超赫拉"], 72481: ["mega tyranitar", "超班", "超老班"],
    72541: ["mega sceptile", "超蜥蜴"], 72571: ["mega blaziken", "超火鸡"], 72601: ["mega swampert", "超巨沼"],
    72821: ["mega gardevoir", "超沙奈朵"], 73761: ["mega metagross", "超巨金"],
    73801: ["mega latias", "超拉帝亚斯"], 73811: ["mega latios", "超拉帝欧斯"],
    73821: ["primal kyogre", "原盖", "原始盖", "原海皇"], 73831: ["primal groudon", "原固", "原始固", "原古拉"],
    73841: ["mega rayquaza", "超裂空", "m裂空"], 74451: ["mega garchomp", "超烈咬", "超地龙", "m烈咬"],
    74481: ["mega lucario", "超路卡"], 74601: ["mega abomasnow", "超暴雪"], 77191: ["mega diancie", "超蒂安希"],
    17201: ["spiky-eared pichu", "刺刺耳皮丘"], 90225: ["illustrator pikachu", "插画皮", "插画家"]
  };

  const CAVE_SEARCH_ALIASES = {
    flooded: ["水淹", "淹水", "淹没", "flooded", "水草电"],
    volcanic: ["火山", "熔岩", "volcanic", "molten", "火岩地"],
    crystal: ["水晶", "结晶", "crystal", "冰超钢"],
    shadowy: ["幽暗", "暗影", "shadowy", "dark", "shadowed", "幽恶毒"],
    ancient: ["古迹", "远古", "遗迹", "ancient", "龙格妖"],
    tunnels: ["隧道", "坑道", "矿道", "幽邃", "tunnels", "galleries", "一般虫飞"],
    lush: ["繁茂", "茂密", "lush", "luxuriants", "草虫妖"],
    industrial: ["工业", "工厂", "industrial", "industriels", "电钢毒"],
    frozen: ["冰封", "极寒", "冰川", "frozen", "geles", "冰水飞"],
    ossuary: ["骸骨", "骨冢", "白骨", "ossuary", "ossuaire", "幽地岩"],
    hideout: ["巢穴", "据点", "藏身处", "hideout", "repaire", "格恶一般"],
    meteor: ["陨石", "流星", "天火", "meteor", "meteorite", "龙火超"]
  };

  const TIER_ZH_SEARCH = ["普通", "罕见", "稀有", "传说", "至尊"];
  let _globalSearchDexCache = null;

  function isSubsequenceMatch(needle, haystack) {
    if (!needle || !haystack || needle.length > haystack.length) return false;
    let ni = 0;
    for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
      if (haystack[hi] === needle[ni]) ni++;
    }
    return ni === needle.length;
  }

  function getGlobalSearchDexIndex() {
    if (_globalSearchDexCache) return _globalSearchDexCache;
    const SIM = window.POKECATCH_SIM_ENGINE;
    const idSet = new Set();
    for (const k of Object.keys(model.tiers || {})) idSet.add(Number(k));
    if (SIM && typeof SIM.allDexIds === "function") {
      for (const id of SIM.allDexIds()) idSet.add(Number(id));
    }
    for (const b of data.bossProfiles || []) idSet.add(Number(b.id));
    for (const m of data.optimizerRoster || []) idSet.add(Number(m.id));
    for (const idStr of Object.keys(SEARCH_MON_ALIASES)) idSet.add(Number(idStr));

    const out = [];
    const sortedIds = [...idSet].filter((id) => Number.isInteger(id) && id > 0).sort((a, b) => a - b);
    for (const id of sortedIds) {
      // Skip 27 cosmetic Unown letter sub-forms and redundant Arceus plate entries from fuzzy text noise (still reachable by exact ID)
      const isCosmetic = (id > 20100 && id < 20128) || (id > 49300 && id <= 49317) || (id >= 66601 && id <= 66619) || (id >= 66901 && id <= 67104) || (id >= 67601 && id <= 67609);
      const name = getMonName(id);
      if (!name || name === `#${id}`) continue;
      const baseId = baseSpeciesId(id);
      const pm = getPokeRichMeta(id, name);
      const types = pm.t || [];
      const typesZh = types.map((t) => typeNameMap[t] || t);
      const tierIdx = id >= 90000 ? 3 : (model.tiers?.[id] ?? model.tiers?.[baseId] ?? 0);
      const tierLbl = TIER_ZH_SEARCH[tierIdx] || "常规";
      const aliases = (SEARCH_MON_ALIASES[id] || []).map((a) => a.toLowerCase());
      const baseName = baseId !== id ? getMonName(baseId).toLowerCase() : "";
      const isMega = Boolean(model.megaStats?.[id]);
      const isLeg = Boolean(SIM?.monInfo?.(id)?.l || tierIdx === 3 || tierIdx === 4);
      const gemPrice = tierIdx === 4 ? null : 15 * (model.UNDERGROUND?.GEM_PRICE?.[tierIdx] || 100);
      const gemHint = `${tierLbl} · R5需15颗${typesZh.join("/")}石${gemPrice == null ? "（团本/晶洞）" : `（${gemPrice.toLocaleString("zh-CN")}碎）`}`;
      out.push({
        id,
        idStr: String(id),
        baseId,
        baseIdStr: String(baseId),
        name,
        nameLower: name.toLowerCase(),
        baseName,
        aliases,
        types,
        typesZh,
        tierLbl,
        gemHint,
        bst: pm.b || 0,
        isMega,
        isLeg,
        isCosmetic
      });
    }
    _globalSearchDexCache = out;
    return out;
  }

  function buildSearchMatches(query) {
    const raw = String(query || "").trim();
    const q = raw.toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    const numQ = q.replace(/^#0*/, "");
    const isDigits = /^\d+$/.test(numQ);
    const scored = [];
    const seenKeys = new Set();
    const pushItem = (key, score, item) => {
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      scored.push({ score, item });
    };

    // 1. Full Pokédex + Forms + Megas + Specials (exact ID, base ID, prefix ID, Chinese name, alias, English name, subsequence)
    const dexIndex = getGlobalSearchDexIndex();
    const matchedMonIds = new Set();
    for (let i = 0; i < dexIndex.length; i++) {
      const m = dexIndex[i];
      if (m.isCosmetic && !(isDigits && m.idStr === numQ)) continue;
      let sc = 0;
      if (isDigits) {
        if (m.idStr === numQ) sc = 1200;
        else if (m.baseIdStr === numQ) sc = 980;
        else if (m.idStr.startsWith(numQ)) sc = 760;
        else if (m.baseIdStr.startsWith(numQ)) sc = 640;
      } else {
        if (m.nameLower === q || m.aliases.includes(q)) sc = 1150;
        else if (m.nameLower.startsWith(q) || m.aliases.some((a) => a.startsWith(q))) sc = 960;
        else if (m.nameLower.includes(q) || m.aliases.some((a) => a.includes(q))) sc = 840;
        else if (tokens.length > 1) {
          const hay = `${m.nameLower} ${m.baseName} ${m.aliases.join(" ")} ${m.types.join(" ")} ${m.typesZh.join(" ")} ${m.isMega ? "mega 超级 原始" : ""}`;
          if (tokens.every((tk) => hay.includes(tk))) sc = 790;
        } else if (q.length >= 2 && isSubsequenceMatch(q, m.nameLower)) {
          sc = 720;
        }
      }
      if (sc <= 0) continue;
      matchedMonIds.add(m.id);
      const prioBonus = (m.isLeg ? 18 : 0) + (m.isMega ? 12 : 0) + Math.min(10, m.bst / 80);
      const dispNum = m.id > 1000 ? `#${m.id}` : `#${String(m.id).padStart(3, "0")}`;
      pushItem(`mon:${m.id}`, sc + prioBonus, {
        id: m.id,
        title: `${dispNum} ${m.name}`,
        sub: `${m.typesZh.join(" / ")} · ${m.gemHint}`,
        badge: m.isMega ? "Mega图鉴" : m.isLeg ? "传说图鉴" : "图鉴",
        action: () => openQuickDex(m.id)
      });
    }

    // 2. Boss Challenges (matches boss name, ID, base ID, or alias)
    for (const b of data.bossProfiles || []) {
      const bLower = b.name.toLowerCase();
      const bAliases = SEARCH_MON_ALIASES[b.id] || [];
      const bBaseId = baseSpeciesId(b.id);
      let sc = 0;
      if (isDigits) {
        if (String(b.id) === numQ) sc = 1050;
        else if (String(bBaseId) === numQ) sc = 860;
      } else if (
        bLower.includes(q) ||
        bAliases.some((a) => a.toLowerCase().includes(q)) ||
        (q.length >= 2 && isSubsequenceMatch(q, bLower)) ||
        (tokens.length > 1 && tokens.every((tk) => `${bLower} ${bAliases.join(" ")}`.toLowerCase().includes(tk)))
      ) {
        sc = matchedMonIds.has(b.id) ? 880 : 810;
      }
      if (sc <= 0) continue;
      pushItem(`boss:${b.id}`, sc, {
        id: b.id,
        title: `神兽挑战：${b.name}`,
        sub: "跳转至「公式配队 · 神兽挑战」求解最优 6 人阵容",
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

    // 3. Underground Cave Themes (all 6 canonical themes + every Chinese/English alias, strictly deduplicated)
    const edUg = window.POKECATCH_EDISON_DATA?.underground || {};
    for (const themeObj of caveThemeTargets) {
      const ck = themeObj.id;
      const cv = edUg[ck] || { key: ck, zh: themeObj.name };
      const dispZh = formatCaveThemeZh(ck, cv.zh);
      const typesLabel = themeObj.enemyTypes.map((t) => typeNameMap[t] || t).join(" / ");
      const aliases = CAVE_SEARCH_ALIASES[ck] || [];
      const hay = `${dispZh} ${themeObj.name} ${ck} ${aliases.join(" ")} ${typesLabel} 地下洞窟 洞窟`.toLowerCase();
      if (
        hay.includes(q) ||
        (tokens.length > 1 && tokens.every((tk) => hay.includes(tk)))
      ) {
        const exactCave = aliases.some((a) => a.toLowerCase() === q) || ck === q;
        pushItem(`cave:${ck}`, exactCave ? 1080 : 830, {
          title: `地下洞窟主题：${dispZh}`,
          sub: `敌方属性：${typesLabel} · 跳转至地下洞窟配队与实机层数预测`,
          badge: "地下洞窟",
          action: () => {
            switchWorkspace("cave", ck);
          }
        });
      }
    }

    // 4. 18 Type Quick Lookups (e.g. 龙 / 龙系 / dragon / 水系 / 妖精系)
    const strippedTypeQ = q.replace(/系$/u, "");
    for (const t of data.types || []) {
      const tZh = (t.name || "").toLowerCase();
      const tEn = (t.id || "").toLowerCase();
      if (strippedTypeQ && (tZh === strippedTypeQ || tEn === strippedTypeQ || q === `${tZh}系`)) {
        pushItem(`type-candy:${t.id}`, 940, {
          title: `${t.name}系 · 糖果塔 6 人冲层配队`,
          sub: `跳转至「公式配队 · 糖果塔」查看今日 ${t.name}系最优阵容`,
          badge: "属性配队",
          action: () => {
            activeOptMode = "candy";
            syncOptModeButtons();
            populateOptTargets();
            optTargetEl.value = t.id;
            renderOptimizer();
            switchWorkspace("optimizer");
          }
        });
        pushItem(`type-gem:${t.id}`, 920, {
          title: `${t.name}系 · 宝石升阶与主力总榜`,
          sub: `跳转至「养成与宝石」筛选所有消耗 ${t.name}系宝石的主力`,
          badge: "宝石升阶",
          action: () => {
            activeGemRankTab = "byType";
            activeGemTypeFilter = t.id;
            switchWorkspace("gems", "rankup");
            renderGemRankUp();
          }
        });
        // Also surface top 3 strongest Pokémon of that type
        const topTypeMons = dexIndex
          .filter((m) => !m.isCosmetic && m.types.includes(t.id))
          .sort((a, b) => b.bst - a.bst)
          .slice(0, 3);
        for (const m of topTypeMons) {
          const dispNum = m.id > 1000 ? `#${m.id}` : `#${String(m.id).padStart(3, "0")}`;
          pushItem(`mon:${m.id}`, 700 + m.bst / 100, {
            id: m.id,
            title: `${dispNum} ${m.name}`,
            sub: `${m.typesZh.join(" / ")} · ${m.gemHint}`,
            badge: `${t.name}系主力`,
            action: () => openQuickDex(m.id)
          });
        }
      }
    }

    // 5. Secrets & Hidden Puzzles
    const secData = window.POKECATCH_SECRETS_DATA;
    if (secData && !isDigits) {
      for (const d of secData.doors || []) {
        if (
          d.name.toLowerCase().includes(q) ||
          d.location.toLowerCase().includes(q) ||
          d.cipher.toLowerCase().includes(q) ||
          d.answer.toLowerCase().includes(q)
        ) {
          pushItem(`door:${d.name}`, 750, {
            title: `石碑谜题：${d.name}`,
            sub: `${d.location} · ${d.cipher}`,
            badge: "神兽解密",
            action: () => switchWorkspace("guides", "secrets")
          });
        }
      }
      for (const h of secData.hiddenSecrets || []) {
        if (h.title.toLowerCase().includes(q) || h.detail.toLowerCase().includes(q)) {
          pushItem(`secret:${h.title}`, 740, {
            title: `隐藏机关：${h.title}`,
            sub: `${h.region} · 跳转至神兽解密与解锁大全`,
            badge: "隐藏解密",
            action: () => switchWorkspace("guides", "secrets")
          });
        }
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 10).map((x) => x.item);
  }

  let currentGsMatches = [];
  let activeGsIdx = -1;

  function renderGlobalSearchDropdown() {
    if (!gsInputEl || !gsResultsEl) return;
    const rawQ = String(gsInputEl.value || "").trim();
    if (!rawQ) {
      currentGsMatches = [];
      activeGsIdx = -1;
      gsResultsEl.hidden = true;
      gsResultsEl.innerHTML = "";
      return;
    }
    currentGsMatches = buildSearchMatches(rawQ);
    activeGsIdx = currentGsMatches.length ? 0 : -1;
    gsResultsEl.hidden = false;
    if (!currentGsMatches.length) {
      gsResultsEl.innerHTML = `<div class="gs-empty">未找到「<strong>${esc(rawQ)}</strong>」— 可搜中文名、常用简称（白冰/黑冰/火钢/超烈咬）、英文名、编号（644/64602）、属性（龙系）或洞窟（水淹）</div>`;
      return;
    }
    gsResultsEl.innerHTML = currentGsMatches
      .map((m, idx) => {
        const spriteHtml = m.id
          ? `<img class="gs-sprite" src="${getPokeSpriteUrl(m.id, false)}" alt="" loading="lazy" data-img-err="hide" />`
          : "";
        return `
        <button type="button" class="gs-item${idx === activeGsIdx ? " is-active" : ""}" data-gs-idx="${idx}">
          <div class="gs-item-main">
            ${spriteHtml}
            <div class="gs-item-text">
              <div class="gs-title">${esc(m.title)}</div>
              <div class="gs-sub">${esc(m.sub)}</div>
            </div>
          </div>
          <span class="tag tag-cobalt">${esc(m.badge)}</span>
        </button>`;
      })
      .join("");
  }

  function runGlobalSearchMatch(idx) {
    const match = currentGsMatches[idx];
    if (!match) return;
    match.action();
    if (gsResultsEl) gsResultsEl.hidden = true;
    if (gsInputEl) gsInputEl.value = "";
    currentGsMatches = [];
    activeGsIdx = -1;
  }

  if (gsInputEl && gsResultsEl) {
    gsInputEl.addEventListener("input", renderGlobalSearchDropdown);
    gsInputEl.addEventListener("compositionend", renderGlobalSearchDropdown);
    gsInputEl.addEventListener("focus", () => {
      if (String(gsInputEl.value || "").trim()) renderGlobalSearchDropdown();
    });
    gsInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        gsResultsEl.hidden = true;
        return;
      }
      if (!currentGsMatches.length) {
        if (e.key === "Enter" && String(gsInputEl.value || "").trim()) {
          e.preventDefault();
          renderGlobalSearchDropdown();
          if (currentGsMatches.length) runGlobalSearchMatch(0);
        }
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const delta = e.key === "ArrowDown" ? 1 : -1;
        activeGsIdx = (activeGsIdx + delta + currentGsMatches.length) % currentGsMatches.length;
        const btns = gsResultsEl.querySelectorAll?.(".gs-item") || [];
        btns.forEach((b, i) => {
          b.classList?.toggle?.("is-active", i === activeGsIdx);
          if (i === activeGsIdx) b.scrollIntoView?.({ block: "nearest" });
        });
      } else if (e.key === "Enter") {
        e.preventDefault();
        runGlobalSearchMatch(activeGsIdx >= 0 ? activeGsIdx : 0);
      }
    });

    gsResultsEl.addEventListener("click", (e) => {
      const item = e.target.closest("[data-gs-idx]");
      if (!item) return;
      runGlobalSearchMatch(Number(item.dataset.gsIdx));
    });
  }

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".global-search-wrap") && gsResultsEl) {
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
    "const target=" + JSON.stringify(getViewerTargetOrigin()) + ";" +
    "let done=false;" +
    "const send=()=>{if(done)return;try{w.postMessage({type:'pokecatch-save-sync',saveJson:s,source:'bookmarklet'},target);}catch(_){}};" +
    "const onMsg=(e)=>{if(e.source===w&&(target==='*'||e.origin===target)&&e.data){if(e.data.type==='pokecatch-guide-ready'){send();}else if(e.data.type==='pokecatch-guide-ack'){done=true;clearInterval(tm);window.removeEventListener('message',onMsg);}}};" +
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
    const unwrapped = wrapped != null ? (typeof wrapped === "string" ? JSON.parse(wrapped.replace(/^\uFEFF/, "")) : wrapped) : parsed;
    const raw = window.GuideModels.unpack(unwrapped);
    const validMon = m => m && (typeof m.id === "number" || typeof m.id === "string") &&
      Number.isSafeInteger(Number(m.id)) && Number(m.id) > 0;
    if (raw?.trainer && typeof raw.trainer === "object" && !Array.isArray(raw.trainer) &&
        Array.isArray(raw.mons) && raw.mons.every(validMon)) {
      for (const list of [raw.team, raw.under?.slots, raw.pension?.mons, raw.worldOuts, raw.mktOut]) {
        if (list != null && !Array.isArray(list)) throw new Error("存档队伍或活动列表格式无效。");
      }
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

  const UNDERGROUND_THEME_CN = {
    flooded: "淹水溶洞",
    volcanic: "火山溶洞",
    crystal: "水晶溶洞",
    dark: "幽暗溶洞",
    shadowy: "幽暗溶洞",
    ancient: "远古遗迹",
    galleries: "幽邃矿道",
    tunnels: "幽邃矿道",
    lush: "繁茂洞窟",
    industrial: "工业洞窟",
    frozen: "冰封洞窟",
    ossuary: "骸骨洞窟",
    hideout: "巢穴洞窟",
    meteor: "陨石洞窟"
  };

  function normalizeCaveThemeKey(themeKey) {
    if (window.POKECATCH_SIM_ENGINE?.normalizeUndergroundTheme) {
      return window.POKECATCH_SIM_ENGINE.normalizeUndergroundTheme(themeKey) || themeKey || "";
    }
    if (themeKey === "dark" || themeKey === "shadowed") return "shadowy";
    if (themeKey === "galleries") return "tunnels";
    if (themeKey === "molten") return "volcanic";
    return themeKey || "";
  }

  function getUndergroundThemeCn(themeKey) {
    return UNDERGROUND_THEME_CN[themeKey] || UNDERGROUND_THEME_CN[normalizeCaveThemeKey(themeKey)] || themeKey || "地下洞窟";
  }

  const UG_ASSET_BASE = "https://pokecatch-online.app/assets/";
  const UG_GEODE_KEYS = ["common", "uncommon", "rare", "legendary", "mega"];
  const UG_GEODE_CN = ["普通晶洞", "罕见晶洞", "稀有晶洞", "传说晶洞", "至尊晶洞"];
  const UG_FOSSIL_ITEM_ID = {
    138: "helix-fossil",
    140: "dome-fossil",
    142: "old-amber",
    345: "root-fossil",
    347: "claw-fossil",
    408: "skull-fossil",
    410: "armor-fossil",
    564: "cover-fossil",
    566: "plume-fossil",
    696: "jaw-fossil",
    698: "sail-fossil"
  };
  function getUgGeodeIconUrl(tier) {
    return `${UG_ASSET_BASE}ui/underground/geode-${UG_GEODE_KEYS[tier] || "common"}.png`;
  }
  function getUgItemIconUrl(itemId) {
    return `${UG_ASSET_BASE}items/${itemId}.png`;
  }
  function getUgPlateIconUrl(typeKey) {
    return `${UG_ASSET_BASE}items/plate-${typeKey}.png`;
  }
  function getUgFossilIconUrl(speciesId) {
    return `${UG_ASSET_BASE}items/${UG_FOSSIL_ITEM_ID[speciesId] || "old-amber"}.png`;
  }
  function ugIconImgHtml(url, alt, cls = "ug-loot-ic") {
    return `<img class="${cls}" src="${esc(url)}" alt="${esc(alt || "")}" loading="lazy" data-img-err="hide" />`;
  }
  const UG_ITEM_CN = {
    "rare-candy": "神奇糖果",
    "exp-candy-big": "特大经验糖果",
    "exp-candy-xl": "经验糖果 XL",
    "exp-candy-m": "经验糖果 M",
    "exp-candy-s": "经验糖果 S",
    "fire-stone": "火之石",
    "water-stone": "水之石",
    "thunder-stone": "雷之石",
    "leaf-stone": "叶之石",
    "moon-stone": "月之石",
    "sun-stone": "日之石",
    "shiny-stone": "光之石",
    "dusk-stone": "暗之石",
    "dawn-stone": "觉醒之石",
    "ice-stone": "冰之石",
    "kings-rock": "王者之证",
    "metal-coat": "金属膜",
    "dragon-scale": "龙之鳞片",
    "prism-scale": "美丽鳞片",
    "deep-sea-tooth": "深海之牙",
    "deep-sea-scale": "深海鳞片",
    "oval-stone": "浑圆之石",
    "protector": "护具",
    "electirizer": "电力增幅器",
    "magmarizer": "熔岩增幅器",
    "reaper-cloth": "灵界之布",
    "razor-claw": "锐利之爪",
    "razor-fang": "锐利之牙",
    "starf-berry": "星桃果",
    "golden-razz-berry": "金色蔓莓果",
    "enigma-berry": "谜芝果",
    "nanab-berry": "蕉香果",
    "bluk-berry": "墨莓果",
    "lansat-berry": "兰萨果",
    "pinap-berry": "凰梨果",
    "cheri-berry": "樱子果"
  };
  const UG_ITEM_ORDER = Object.keys(UG_ITEM_CN);
  function getUgItemCn(itemId) {
    return UG_ITEM_CN[itemId] || itemId || "道具";
  }
  function formatUgRareEventShort(ev) {
    if (!ev) return "";
    const fl = ev.floor ? `${ev.floor}F ` : "";
    if (ev.kind === "plate") {
      return `${fl}${typeNameMap[ev.type] || ev.type}系石板`;
    }
    if (ev.kind === "fossil") {
      return `${fl}${getMonName(ev.id)}`;
    }
    if (ev.kind === "geode") {
      return `${fl}${UG_GEODE_CN[ev.tier] || "晶洞"}`;
    }
    return "";
  }
  function renderUgExactLootWall(loot, opts = {}) {
    if (!loot || !loot.exactDetails) return "";
    const ed = loot.exactDetails;
    const isBatch = Boolean(opts.isBatch);
    const compact = Boolean(opts.compact);
    const bayPrefix = (entry) => (isBatch && Number.isInteger(entry?.bay) ? `槽#${entry.bay + 1} ` : "");
    const tiles = [];

    // 1) New Arceus Plates
    for (const p of (ed.newPlates || [])) {
      const tCn = typeNameMap[p.type] || p.type;
      const lbl = `${bayPrefix(p)}${tCn}系石板 @${p.floor}F`;
      tiles.push(`<div class="cave-loot-tile is-gold" title="${esc(lbl)}">
        <span class="cave-loot-tile-ic">${ugIconImgHtml(getUgPlateIconUrl(p.type), `${tCn}系石板`)}<b class="cave-loot-tile-cnt">×1</b></span>
        <span class="cave-loot-tile-name">${esc(lbl)}</span>
      </div>`);
    }
    // 2) Duplicate Plates -> converted geodes
    for (const p of (ed.dupPlates || [])) {
      const tCn = typeNameMap[p.type] || p.type;
      const lbl = `${bayPrefix(p)}${tCn}系石板(已有→${UG_GEODE_CN[p.convertedGeodeTier] || "晶洞"}) @${p.floor}F`;
      tiles.push(`<div class="cave-loot-tile is-muted" title="${esc(lbl)}">
        <span class="cave-loot-tile-ic">${ugIconImgHtml(getUgPlateIconUrl(p.type), `${tCn}系石板`)}<b class="cave-loot-tile-cnt">转</b></span>
        <span class="cave-loot-tile-name">${esc(lbl)}</span>
      </div>`);
    }
    // 3) Fossils (official fossil icon + clickable Dex)
    for (const f of (ed.fossils || [])) {
      const mNm = getMonName(f.id);
      const lbl = compact ? `${bayPrefix(f)}${mNm} @${f.floor}F` : `${bayPrefix(f)}${mNm} Lv.${f.lv} @${f.floor}F`;
      tiles.push(`<button type="button" class="cave-loot-tile is-accent" data-qdex-id="${f.id}" title="${esc(`${mNm} Lv.${f.lv} @${f.floor}F（物种与等级出发即定，异色领取时判定）`)}">
        <span class="cave-loot-tile-ic">${ugIconImgHtml(getUgFossilIconUrl(f.id), mNm)}<b class="cave-loot-tile-cnt">×1</b></span>
        <span class="cave-loot-tile-name">${esc(lbl)}</span>
      </button>`);
    }
    // 4) All 5 Geode Tiers (highest -> lowest: 至尊 -> 传说 -> 稀有 -> 罕见 -> 普通)
    const g = loot.geodes || [0, 0, 0, 0, 0];
    const geodeOrder = [4, 3, 2, 1, 0];
    const geodeTone = ["", "", "is-rare", "is-legend", "is-supreme"];
    for (const tier of geodeOrder) {
      const cnt = Math.round(g[tier] || 0);
      if (cnt <= 0) continue;
      const gName = UG_GEODE_CN[tier];
      tiles.push(`<div class="cave-loot-tile ${geodeTone[tier]}" title="${esc(`${gName} ×${cnt}`)}">
        <span class="cave-loot-tile-ic">${ugIconImgHtml(getUgGeodeIconUrl(tier), gName)}<b class="cave-loot-tile-cnt">×${cnt}</b></span>
        <span class="cave-loot-tile-name">${esc(gName)} ×${cnt}</span>
      </div>`);
    }
    // 5) Direct Event Shards
    const dShards = Math.round(loot.directShards || 0);
    if (dShards > 0) {
      tiles.push(`<div class="cave-loot-tile is-shard" title="直接获得活动碎片 ×${dShards}">
        <span class="cave-loot-tile-ic">${ugIconImgHtml(getUgItemIconUrl("event-shard"), "活动碎片")}<b class="cave-loot-tile-cnt">×${dShards}</b></span>
        <span class="cave-loot-tile-name">活动碎片 ×${dShards}</span>
      </div>`);
    }
    // 6) All concrete items (candies, stones, evo items, berries)
    const rawItemEntries = Object.entries(ed.rawItems || {})
      .filter(([, cnt]) => cnt > 0)
      .sort((a, b) => {
        const ia = UG_ITEM_ORDER.indexOf(a[0]);
        const ib = UG_ITEM_ORDER.indexOf(b[0]);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return b[1] - a[1];
      });
    for (const [id, cnt] of rawItemEntries) {
      const nm = getUgItemCn(id);
      const tone = id === "rare-candy" || id === "exp-candy-big" ? "is-rare" : "";
      tiles.push(`<div class="cave-loot-tile ${tone}" title="${esc(`${nm} ×${cnt}`)}">
        <span class="cave-loot-tile-ic">${ugIconImgHtml(getUgItemIconUrl(id), nm)}<b class="cave-loot-tile-cnt">×${cnt}</b></span>
        <span class="cave-loot-tile-name">${esc(nm)} ×${cnt}</span>
      </div>`);
    }
    if (!tiles.length) return "";
    return `<div class="cave-loot-icon-grid${compact ? " is-compact" : ""}">${tiles.join("")}</div>`;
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

  function parseMegaStonePair(raw) {
    if (Array.isArray(raw)) {
      const ready = Math.max(0, Math.floor(Number(raw[0]) || 0));
      const used = Math.max(0, Math.floor(Number(raw[1]) || 0));
      return { ready, used, owned: ready + used > 0, state: ready > 0 ? "ready" : used > 0 ? "used" : null };
    }
    if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
      const ready = Math.floor(raw);
      return { ready, used: 0, owned: ready > 0, state: ready > 0 ? "ready" : null };
    }
    if (raw === true) return { ready: 1, used: 0, owned: true, state: "ready" };
    return { ready: 0, used: 0, owned: false, state: null };
  }

  function buildSaveState(saveObj, meta) {
    const { dexOwnedSet, shinyProgress, mons, borrowedMons, lentUids, ownedById, ownedByVariant, underActiveSlots, pensionMons } = window.GuideModels.collection(saveObj, dexData.regions);
    const monsByUid = new Map(mons.map(m => [m.uid, m]));
    const teamMons = (saveObj.team || []).map(uid => monsByUid.get(uid)).filter(Boolean);
    const dexCount = [...dexOwnedSet].filter(id => id >= 1 && id <= 721).length;
    const dexShinySet = new Set();
    for (const [k, v] of Object.entries(saveObj.dex || {})) {
      const id = Number(k);
      if (Number.isInteger(id) && v && (v.caught ?? 1) > 0 && v.shiny) dexShinySet.add(id);
    }
    const lv100Count = mons.filter((m) => (m.level || 0) >= 100).length;
    const badges = Array.isArray(saveObj.adv?.badges) ? saveObj.adv.badges : [];
    const foeNum = Number(saveObj.adv?.zone?.foe);
    const currentFoeId = Number.isFinite(foeNum) && foeNum > 0 ? Math.trunc(foeNum) : null;
    const playMs = Number(saveObj.stats?.playMs);
    const statsBattles = Math.max(0, Math.trunc(Number(saveObj.stats?.battles) || 0));
    const moneyNum = Number(saveObj.money);

    const rawMega = saveObj.mega && typeof saveObj.mega === "object" ? saveObj.mega : {};
    const megaG = {};
    if (rawMega.g && typeof rawMega.g === "object") {
      for (const [k, v] of Object.entries(rawMega.g)) megaG[k] = parseMegaStonePair(v);
    }
    const megaS = {};
    if (rawMega.s && typeof rawMega.s === "object") {
      for (const [k, v] of Object.entries(rawMega.s)) megaS[k] = parseMegaStonePair(v);
    }
    const megaWait = {};
    if (rawMega.wait && typeof rawMega.wait === "object" && !Array.isArray(rawMega.wait)) {
      for (const [k, v] of Object.entries(rawMega.wait)) megaWait[k] = v ? 1 : 0;
    }
    if (rawMega.spot && typeof rawMega.spot === "object" && rawMega.spot.key) {
      megaWait[rawMega.spot.key] = rawMega.spot.shiny ? 1 : 0;
    }
    const megaState = {
      g: megaG,
      s: megaS,
      n: rawMega.n && typeof rawMega.n === "object" ? rawMega.n : {},
      nd: rawMega.nd && typeof rawMega.nd === "object" ? rawMega.nd : {},
      q: rawMega.q && typeof rawMega.q === "object" ? rawMega.q : {},
      qd: rawMega.qd && typeof rawMega.qd === "object" ? rawMega.qd : {},
      qb: rawMega.qb && typeof rawMega.qb === "object" ? rawMega.qb : {},
      wait: megaWait,
      r: rawMega.r && typeof rawMega.r === "object" ? rawMega.r : {},
      dry: rawMega.dry && typeof rawMega.dry === "object" ? rawMega.dry : {},
      au: [
        Math.max(0, Math.floor(Number(rawMega.au?.[0]) || 0)),
        Math.max(0, Math.floor(Number(rawMega.au?.[1]) || 0))
      ]
    };

    const rawPush = saveObj.casino?.push && typeof saveObj.casino.push === "object" ? saveObj.casino.push : {};
    const casinoPush = {
      mc: Math.max(0, Math.trunc(Number(rawPush.mc) || 0)),
      k: Math.max(0, Math.trunc(Number(rawPush.k) || 0)),
      hasBoard: Boolean(rawPush.tb)
    };

    const underOpened = [0, 1, 2, 3, 4].map((i) => Math.max(0, Math.trunc(Number(saveObj.under?.opened?.[i]) || 0)));
    const underFoundStones = ["aerodactylite", "steelixite", "sablenite"].reduce(
      (acc, k) => acc + (megaG[k]?.owned ? 1 : 0) + (megaS[k]?.owned ? 1 : 0),
      0
    );
    const hasExplicitStoneDry = saveObj.under && saveObj.under.stoneDry != null && Number.isFinite(Number(saveObj.under.stoneDry));
    const underStoneDry = hasExplicitStoneDry
      ? Math.max(0, Math.trunc(Number(saveObj.under.stoneDry)))
      : underFoundStones > 0
        ? 0
        : underOpened[4];
    const kalosDone = badges.includes("Maître Kalos");
    const maxWildDex = kalosDone
      ? 721
      : badges.includes("Maître Unys")
        ? 649
        : badges.includes("Maître Sinnoh")
          ? 493
          : badges.includes("Maître Hoenn")
            ? 386
            : badges.includes("Maître Johto")
              ? 251
              : 151;
    const underNext = {};
    if (saveObj.under?.next && typeof saveObj.under.next === "object") {
      for (const [bayKey, rawTheme] of Object.entries(saveObj.under.next)) {
        if (typeof rawTheme === "string" && rawTheme) {
          underNext[bayKey] = normalizeCaveThemeKey(rawTheme);
        }
      }
    }

    return {
      trainerName: `${saveObj.trainer?.name || "训练师"}#${saveObj.trainer?.tag || "0000"}`,
      playHours: ((Number.isFinite(playMs) ? playMs : 0) / 3600000).toFixed(1),
      money: (Number.isFinite(moneyNum) ? moneyNum : 0).toLocaleString("zh-CN"),
      dexCount, mons, borrowedMons: borrowedMons || [], lentUids: lentUids || [], shinyProgress, link: saveObj.link,
      candyBadges: badges,
      kalosDone,
      maxWildDex,
      towerRecord: saveObj.tower?.best,
      underExtra: Math.max(0, Math.trunc(Number(saveObj.under?.extra) || 0)),
      underNext,
      underActiveSlots: underActiveSlots || [],
      pensionMons: pensionMons || [],
      pensionGuests: pensionMons.filter(m => !m.sup),
      pensionSupports: pensionMons.filter(m => m.sup && !m.lay),
      pensionLay: pensionMons.find(m => m.lay) || null,
      pensionLevel: 1 + [60, 800, 2500, 6000, 13000, 25000, 44000].filter((p) => (Number(saveObj.pension?.pts) || 0) >= p).length,
      pensionEggCap: Math.min(4, Math.max(Number(saveObj.pension?.open?.eggs) || 1, 1 + [800, 13000, 44000].filter((p) => (Number(saveObj.pension?.pts) || 0) >= p).length, Array.isArray(saveObj.pension?.eggs) ? saveObj.pension.eggs.length : 0)),
      pensionEggs: Array.isArray(saveObj.pension?.eggs) ? saveObj.pension.eggs : [],
      pensionBx: Math.max(0, Math.trunc(Number(saveObj.pension?.bx) || 0)),
      pendingTrades: [saveObj.tradeOut, ...(Array.isArray(saveObj.worldOuts) ? saveObj.worldOuts : [])].filter(Boolean),
      eliteMap: saveObj.elite && typeof saveObj.elite === "object" ? saveObj.elite : {},
      wb: saveObj.wb || {},
      arceusEliteTier: Math.max(0, Math.trunc(Number(saveObj.elite?.[493]?.t) || 0)),
      towerWeekBest: Math.max(0, Math.trunc(Number(saveObj.tower?.week?.floor || saveObj.tower?.run?.floor || 0))),
      lv100Count,
      badgesCount: Object.keys(saveObj.badgeShine || {}).length,
      currentFoeId,
      towerBest: Math.max(0, Math.trunc(Number(saveObj.tower?.top || saveObj.tower?.best?.floor) || 0)),
      towerBp: Math.max(0, Math.trunc(Number(saveObj.tower?.bp) || 0)),
      underBest: Math.max(0, Math.trunc(Number(saveObj.under?.top) || 0), Math.trunc(Number(saveObj.under?.best) || 0)),
      underDay: typeof saveObj.under?.day === "string" ? saveObj.under.day : null,
      underSent: Math.max(0, Math.trunc(Number(saveObj.under?.sent) || 0)),
      underUsed: Object.keys(saveObj.under?.used || {}).filter(uid => saveObj.under.used[uid]),
      underGeodes: Array.isArray(saveObj.under?.geodes) ? saveObj.under.geodes : [0, 0, 0, 0, 0],
      underOpened,
      underStoneDry,
      underFoundStones,
      mega: megaState,
      casinoPush,
      statsBattles,
      dexShinySet,
      advGifts: saveObj.adv?.gifts && typeof saveObj.adv.gifts === "object" ? saveObj.adv.gifts : {},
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
        boss: Number.isSafeInteger(Number(saveObj.bloc?.last?.boss)) && Number(saveObj.bloc.last.boss) > 0 ? Number(saveObj.bloc.last.boss) : null,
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
      shieldDate: h >= 18 ? parisDate : new Date(Date.parse(parisDate) - 86400000).toISOString().slice(0, 10),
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
      <button type="button" class="broadcast-link" data-bloc-jump="${esc(blocJumpTarget)}">方块 10 人队</button>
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

  function formatCaveRemaining(endMs, recalled, nowMs = Date.now()) {
    if (recalled) return { text: "🔙 已召回·待结算", tone: "is-ready", ready: true };
    const endNum = Number(endMs) || 0;
    if (!endNum || endNum <= nowMs) return { text: "✅ 已完成可收取", tone: "is-ready", ready: true };
    const sec = Math.max(0, Math.ceil((endNum - nowMs) / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const text = h > 0
      ? `⏱ 剩 ${h}h ${String(m).padStart(2, "0")}m`
      : m > 0
        ? `⏱ 剩 ${m}m ${String(s).padStart(2, "0")}s`
        : `⏱ 剩 ${s}s`;
    return { text, tone: "is-mining", ready: false };
  }

  // 每秒刷新巴黎时钟与 00:00 刷新倒计时；跨巴黎午夜自动重渲染整条播报栏；同步地下洞窟在洞槽位倒计时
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
      if (activeOptMode === "cave" && optCaveMultiSquadEl && !optCaveMultiSquadEl.hidden) {
        try {
          const nowMs = Date.now();
          const cdNodes = optCaveMultiSquadEl.querySelectorAll("[data-cave-countdown-end]");
          for (const node of cdNodes) {
            const endMs = Number(node.dataset.caveCountdownEnd) || 0;
            const recalled = node.dataset.caveRecalled === "1";
            const info = formatCaveRemaining(endMs, recalled, nowMs);
            node.textContent = info.text;
            node.classList.toggle("is-ready", info.ready);
            node.classList.toggle("is-mining", !info.ready);
          }
          const barNodes = optCaveMultiSquadEl.querySelectorAll("[data-cave-progress-end]");
          for (const bar of barNodes) {
            const stMs = Number(bar.dataset.caveProgressStart) || 0;
            const enMs = Number(bar.dataset.caveProgressEnd) || 0;
            const recalled = bar.dataset.caveRecalled === "1";
            const pct = recalled || (enMs > 0 && nowMs >= enMs)
              ? 100
              : (enMs > stMs ? Math.max(0, Math.min(99, Math.round(((nowMs - stMs) / (enMs - stMs)) * 100))) : 0);
            bar.style.width = `${pct}%`;
            bar.classList.toggle("is-ready", pct >= 100);
          }
          const floorNodes = optCaveMultiSquadEl.querySelectorAll("[data-cave-live-floor]");
          const lastLive = window._caveLiveBaysLast;
          const sumFn = window.POKECATCH_SIM_ENGINE?.summarizeUndergroundSlotRes;
          if (floorNodes.length && lastLive?.bayDescriptors && sumFn) {
            for (const fNode of floorNodes) {
              const bIdx = Number(fNode.dataset.caveLiveFloor);
              const desc = lastLive.bayDescriptors[bIdx];
              if (!desc?.activeSlot?.res) continue;
              const cur = sumFn(desc.activeSlot, { nowMs });
              if (cur) fNode.textContent = `${cur.currentFloor}F`;
            }
          }
        } catch (_) {}
      }
      const cockpitEl = document.getElementById("overview-daily-cockpit");
      if (cockpitEl && !cockpitEl.hidden) {
        try {
          const nowMs = Date.now();
          for (const node of cockpitEl.querySelectorAll("[data-cockpit-cave-end]")) {
            const endMs = Number(node.dataset.cockpitCaveEnd) || 0;
            const info = formatCaveRemaining(endMs, false, nowMs);
            node.textContent = info.text;
          }
          for (const node of cockpitEl.querySelectorAll("[data-cockpit-trade-end]")) {
            const endMs = Number(node.dataset.cockpitTradeEnd) || 0;
            const leftSec = Math.ceil((endMs - nowMs) / 1000);
            if (leftSec <= 0) {
              node.textContent = "✅ 已到结算时间";
            } else {
              const hh = Math.floor(leftSec / 3600);
              const mm = Math.floor((leftSec % 3600) / 60);
              const ss = leftSec % 60;
              node.textContent = hh > 0
                ? `⏱ 剩 ${hh}h ${String(mm).padStart(2, "0")}m`
                : `⏱ 剩 ${mm}m ${String(ss).padStart(2, "0")}s`;
            }
          }
        } catch (_) {}
      }
    }, 1000);
  }

  function formatSyncSource(src) {
    if (src === "bookmarklet") return "一键书签同步";
    if (src === "userscript") return "油猴脚本自动同步";
    return "本地 JSON 导入";
  }

  function worldShieldState(wb = {}, paris = getParisSchedule()) {
    const second = wb.s2 && typeof wb.s2 === "object" &&
      (wb.ed == null || wb.s2.ed == null || Number(wb.ed) === Number(wb.s2.ed));
    const two = Boolean(wb.two || second);
    const round = second ? wb.s2 : wb;
    const perDay = model.WORLDBOSS.PER_DAY;
    const date = paris.shieldDate;
    let stale = [round.day, round.wbDay].some(day => /^\d{4}-\d{2}-\d{2}$/.test(day) && day !== date);
    const first = Number(wb.fight?.first) || 0;
    if (first > 0 && first <= Date.now()) {
      // Compare calendar dates in Paris so a daylight saving change doesn't shift the reset.
      const days = (Date.parse(date) - Date.parse(getParisSchedule(new Date(first)).date)) / 86400000;
      const isNum = v => v != null && typeof v !== "boolean" && (typeof v !== "string" || v.trim() !== "") && Number.isFinite(Number(v));
      if (days >= 0 && days % 7 < model.WORLDBOSS.SHIELD_DAYS) {
        if (isNum(round.ed) && Number(round.ed) !== 1 + Math.floor(days / 7)) stale = true;
        if (isNum(round.day) && Number.isInteger(Number(round.day)) && Number(round.day) !== days % 7) stale = true;
      }
    }
    const type = round.type || round.bossType;
    return {
      two,
      bossType: two && !stale && data.types.some(t => t.id === type) ? type : null,
      used: new Set(stale ? [] : Object.keys(round.used || {}).filter(uid => round.used[uid])),
      remaining: stale ? perDay : Math.max(0, perDay - Math.max(0, Math.trunc(Number(round.n) || 0)))
    };
  }

  function pensionSlotSummary(save) {
    return `客位 ${save.pensionGuests.length} · 支援 ${save.pensionSupports.length}${save.pensionLay ? " · 百变怪专位" : ""}`;
  }

  function renderOverviewDailyCockpit() {
    const cockpitEl = document.getElementById("overview-daily-cockpit");
    if (!cockpitEl) return;
    if (!importedSave) {
      cockpitEl.hidden = true;
      cockpitEl.innerHTML = "";
      return;
    }
    const paris = getParisSchedule();
    const nowMs = Date.now();

    // 1) Underground Cave live bays
    const ugSlots = importedSave.underActiveSlots || [];
    const maxBays = Math.min(4, 1 + Math.max(0, Number(importedSave.underExtra) || 0));
    const readyBays = ugSlots.filter((s) => s.recalled || (Number(s.end) > 0 && Number(s.end) <= nowMs));
    const miningBays = ugSlots.filter((s) => !s.recalled && Number(s.end) > nowMs).sort((a, b) => Number(a.end) - Number(b.end));
    const nextBay = miningBays[0] || null;
    const caveSentToday = importedSave.underDay === paris.date ? (importedSave.underSent || 0) : 0;
    const caveTone = readyBays.length > 0 ? "is-ready" : (ugSlots.length < maxBays ? "is-warn" : "");
    const caveStatusVal = readyBays.length > 0
      ? `✅ ${readyBays.length} 槽已完成可收菜`
      : nextBay
        ? `<span data-cockpit-cave-end="${Number(nextBay.end)}">${formatCaveRemaining(nextBay.end, false, nowMs).text}</span>`
        : `${Math.max(0, maxBays - ugSlots.length)} / ${maxBays} 槽空闲可派`;
    const caveSub = `已派 ${ugSlots.length}/${maxBays} 槽 · 今日已派 ${caveSentToday} 次${nextBay ? ` · 最近结束：${esc(getUndergroundThemeCn(nextBay.theme))}` : ""}`;

    // 2) Legendary Shiny & Elite V completion
    const totalBosses = data.bossProfiles.length;
    const eliteBosses = data.bossProfiles.filter((b) => Boolean(model.megaStats[b.id]) || b.hasElite !== false);
    const eMap = importedSave.eliteMap || {};
    let shinyBossCnt = 0;
    let e5ClearCnt = 0;
    for (const b of data.bossProfiles) {
      const hasS = Boolean(importedSave.ownedByVariant?.get(`${b.id}:1`) || eMap[b.id]?.cx?.caught);
      if (hasS) shinyBossCnt++;
    }
    for (const b of eliteBosses) {
      if (Number(eMap[b.id]?.t || 0) >= 5) e5ClearCnt++;
    }
    const bossTone = shinyBossCnt >= totalBosses ? "is-ready" : "";

    // 3) Daily Candy Factory & Bloc Boss
    const candyDone = Boolean(importedSave.candyInfo?.played === paris.date);
    const candyInRun = Boolean(importedSave.candyInfo?.inRun);
    const blocDone = Boolean(importedSave.blocInfo?.day === paris.date);
    const dailyBothDone = candyDone && blocDone;
    const dailyTone = dailyBothDone ? "is-ready" : "is-warn";
    const dailyVal = dailyBothDone
      ? "✅ 今日糖果塔 & 方块已完成"
      : `${candyInRun ? "糖果塔进行中" : candyDone ? "糖果塔 ✓" : "糖果塔待打"} · ${blocDone ? "方块 ✓" : "方块待打"}`;
    const dailySub = `巴黎日 ${paris.date.slice(5)} · ${paris.isWeekend ? "周末彩虹方块（最高 5 彩虹）" : "平日单味方块（最高 3 彩虹）"}`;

    // 4) Shiny Raid pity & Tuesday Mega Raid
    const pityVals = Object.values(importedSave.raidsInfo?.pity || {}).map((v) => Number(v) || 0);
    const maxPity = pityVals.length ? Math.max(...pityVals) : 0;
    const isMegaDay = paris.weekdayZh === "周二";
    const raidTone = isMegaDay ? "is-warn" : (maxPity >= 120 ? "is-warn" : "");
    const raidVal = isMegaDay ? `🔥 今日周二 Mega 团本开放` : `最高团本保底 ${maxPity} / 150`;
    const raidSub = isMegaDay
      ? `周二限时 24h 开放 · 最高异色团本保底 ${maxPity}/150`
      : `各区 150 次保底独立计算 · 距刷新 ${paris.resetText}`;

    // Count all mons currently in the Day Care (guests, dedicated Ditto, supports). Only regular, non-Mega supports grant bonuses.
    const penCnt = importedSave.pensionMons.length;
    const penSupports = importedSave.pensionSupports.filter(m => !(m.id >= 70000 && m.id < 90000));
    const eggCnt = (importedSave.pensionEggs || []).length;
    const eggCap = importedSave.pensionEggCap || 4;
    const bxCnt = Number(importedSave.pensionBx) || 0;
    const penLv = importedSave.pensionLevel || 1;
    const shinyDittoSup = penSupports.find((m) => Number(m?.id) === 132 && m?.shiny);
    const hasVictiniSup = penSupports.some((m) => Number(m?.id) === 494);
    const sdMultTable = model.PENSION?.SUPPORTS?.eggs?.v || [1.05, 1.08, 1.1, 1.15, 1.2, 1.25, 1.3];
    const shinyDittoMult = shinyDittoSup
      ? sdMultTable[Math.min(6, Math.max(0, Math.min(5, Number(shinyDittoSup.rank) || 0)) + (hasVictiniSup ? 1 : 0))]
      : 1;
    const penTone = eggCnt >= eggCap ? "is-warn" : (penCnt > 0 ? "is-ready" : "");
    const penVal = `Lv.${penLv} · ${pensionSlotSummary(importedSave)} · 蛋 ${eggCnt}/${eggCap}`;
    const penSubParts = [];
    if (shinyDittoMult > 1) penSubParts.push(`闪百变 ×${shinyDittoMult.toFixed(2)}`);
    if (bxCnt > 0) penSubParts.push(`蛋闪果 ×${bxCnt}`);
    const penSub = penSubParts.length
      ? `${penSubParts.join(" · ")} · 产糖与孵蛋离线持续推进`
      : `可去「蛋闪预测」查看下一枚闪光蛋距离`;

    // 6) Online Trades & World Boss / Tower
    const trades = importedSave.pendingTrades || [];
    const readyTrades = trades.filter((o) => !o.no && Number(o.ready) > 0 && Number(o.ready) <= nowMs);
    const upcomingTrades = trades
      .filter((o) => !o.no && Number(o.ready) > nowMs)
      .sort((a, b) => Number(a.ready) - Number(b.ready));
    const nextTrade = upcomingTrades[0] || null;
    const tradeTone = readyTrades.length > 0 ? "is-ready" : "";
    const tradeVal = readyTrades.length > 0
      ? `✅ ${readyTrades.length} 笔交易可结算`
      : nextTrade
        ? `<span data-cockpit-trade-end="${Number(nextTrade.ready)}">挂单 ${trades.length} 笔进行中</span>`
        : trades.length
          ? `挂单 ${trades.length} 笔进行中`
          : `暂无交易挂单`;
    const shield = worldShieldState(importedSave.wb, paris);
    const wbCnt = shield.used.size;
    const arcTier = Number(importedSave.arceusEliteTier) || 0;
    const wbTag = shield.two || arcTier > 0
      ? `阿尔宙斯二阶段 · 精英 ${arcTier}/5`
      : `世界首领已出战 ${wbCnt} 只`;
    const tradeSub = `${wbTag} · 对战塔最高 ${Number(importedSave.towerBest) || 0}F`;

    cockpitEl.hidden = false;
    cockpitEl.innerHTML = `
      <div class="cockpit-head">
        <div class="cockpit-title-wrap">
          <h2 class="cockpit-title">📋 今日待办与实时倒计时总控台</h2>
          <span class="tag tag-cobalt">巴黎 ${esc(paris.date.slice(5))} ${esc(paris.weekdayZh)}</span>
        </div>
        <button type="button" class="cockpit-jump-btn" data-open-boss-scan="1">⚡ 批量扫全神兽异色胜率 →</button>
      </div>
      <div class="cockpit-grid">
        <div class="cockpit-card ${caveTone}">
          <div class="cockpit-card-head">
            <span class="cockpit-card-name">⛏️ 地下洞窟槽位</span>
            <span class="tag ${readyBays.length ? "tag-teal" : "tag-muted"}">${ugSlots.length}/${maxBays} 槽</span>
          </div>
          <div class="cockpit-card-val">${caveStatusVal}</div>
          <div class="cockpit-card-sub">${caveSub}</div>
          <div class="cockpit-card-foot">
            <button type="button" class="cockpit-jump-btn" data-ws-jump="cave">实况续配 & 领奖 ↗</button>
          </div>
        </div>

        <div class="cockpit-card ${bossTone}">
          <div class="cockpit-card-head">
            <span class="cockpit-card-name">✨ 神兽收集 & 精英 V</span>
            <span class="tag tag-gold">${shinyBossCnt}/${totalBosses} 闪</span>
          </div>
          <div class="cockpit-card-val">异色 ${shinyBossCnt}/${totalBosses} · E5 ${e5ClearCnt}/${eliteBosses.length}</div>
          <div class="cockpit-card-sub">一键批量测算未出闪神兽的精英 V 与 ★ 异色抓取存档胜率</div>
          <div class="cockpit-card-foot">
            <button type="button" class="cockpit-jump-btn" data-open-boss-scan="1">⚡ 扫可刷神兽 ↗</button>
          </div>
        </div>

        <div class="cockpit-card ${dailyTone}">
          <div class="cockpit-card-head">
            <span class="cockpit-card-name">🍬 每日糖果塔 / 方块</span>
            <span class="tag ${dailyBothDone ? "tag-teal" : "tag-gold"}">${dailyBothDone ? "已完成" : "待完成"}</span>
          </div>
          <div class="cockpit-card-val">${dailyVal}</div>
          <div class="cockpit-card-sub">${dailySub}</div>
          <div class="cockpit-card-foot">
            <button type="button" class="cockpit-jump-btn" data-bench-jump="candy:${importedSave.candyInfo?.type || "electric"}">糖果塔 ↗</button>
            <button type="button" class="cockpit-jump-btn" data-bench-jump="bloc:universal">方块首领 ↗</button>
          </div>
        </div>

        <div class="cockpit-card ${raidTone}">
          <div class="cockpit-card-head">
            <span class="cockpit-card-name">🎯 异色团本 & Mega 日</span>
            <span class="tag ${isMegaDay ? "tag-red" : "tag-muted"}">${isMegaDay ? "周二开放" : "日常"}</span>
          </div>
          <div class="cockpit-card-val">${raidVal}</div>
          <div class="cockpit-card-sub">${raidSub}</div>
          <div class="cockpit-card-foot">
            <button type="button" class="cockpit-jump-btn" data-ws-jump="optimizer">团本配队 ↗</button>
            <button type="button" class="cockpit-jump-btn" data-ws-jump="offline">离线预测 ↗</button>
          </div>
        </div>

        <div class="cockpit-card ${penTone}">
          <div class="cockpit-card-head">
            <span class="cockpit-card-name">🥚 培育屋与孵蛋器</span>
            <span class="tag tag-purple">${penCnt} 寄养</span>
          </div>
          <div class="cockpit-card-val">${penVal}</div>
          <div class="cockpit-card-sub">${penSub}</div>
          <div class="cockpit-card-foot">
            <button type="button" class="cockpit-jump-btn" data-cockpit-shiny="egg">查蛋闪预测 ↗</button>
          </div>
        </div>

        <div class="cockpit-card ${tradeTone}">
          <div class="cockpit-card-head">
            <span class="cockpit-card-name">⇄ 交易挂单 & 世界首领</span>
            <span class="tag ${readyTrades.length ? "tag-teal" : "tag-muted"}">${trades.length} 挂单</span>
          </div>
          <div class="cockpit-card-val">${tradeVal}</div>
          <div class="cockpit-card-sub">${tradeSub}</div>
          <div class="cockpit-card-foot">
            <button type="button" class="cockpit-jump-btn" data-cockpit-predict="trade">交易日程 ↗</button>
            <button type="button" class="cockpit-jump-btn" data-bench-jump="world:shield_r0">世界首领 ↗</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderSaveSummary() {
    renderDailyBroadcast();
    renderOverviewDailyCockpit();
    if (!importedSave) {
      summaryEl.hidden = true;
      summaryEl.innerHTML = "";
      clearBtnEl.hidden = true;
      gemInventoryEl.hidden = true;
      gemInventoryEl.innerHTML = "";
      if (typeof renderSaveGemPlanner === "function") renderSaveGemPlanner();
      if (typeof renderOfflineUndergroundRng === "function") renderOfflineUndergroundRng();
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
          const exactFloorLbl = sl.res && Number.isFinite(Number(sl.res.floors))
            ? ` · 🎯 确定 ${Math.floor(Number(sl.res.floors))}F`
            : "";
          return `
            <div class="save-activity-row">
              <div class="save-activity-head">
                <span class="tag tag-gold">⛏️ 洞窟挖矿 #${idx + 1} · ${esc(themeCn)}</span>
                <span class="save-activity-meta">起点 ${Math.max(1, Math.trunc(Number(sl.from) || 1))}F${exactFloorLbl} · ${timeLbl}</span>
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
                <span class="tag tag-purple">🥚 培育屋（${pensionSlotSummary(importedSave)}）</span>
                <span class="save-activity-meta">Lv.${importedSave.pensionLevel || 1} · 已计入仓库与配队</span>
              </div>
              <div class="save-team-grid">
                ${penMons.map((m) => `
                  <div class="poke-chip is-away">
                    <button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(getMonName(m.id))}${m.shiny ? " ★闪" : ""}</button>
                    <span class="tag tag-cobalt">Lv.${m.level}${m.rank ? ` R${m.rank}` : ""}${m.lay ? " · 配对专位" : m.sup ? " · 支援" : ""}</span>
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
    renderSaveGemPlanner();
    renderOfflineUndergroundRng();
  }

  let lastAppliedSig = "";
  let lastRawSaveObj = null;
  const saveGemPlannerEl = document.getElementById("save-gem-planner");
  const offpredUgRngEl = document.getElementById("offpred-ug-rng");
  let gemPlannerGoal = "max";
  let gemPlannerFuseMode = "leftover";

  function renderSaveGemPlanner() {
    if (!saveGemPlannerEl) return;
    const GP = window.POKECATCH_GEM_PLANNER;
    if (!importedSave || !GP || typeof GP.planGems !== "function") {
      saveGemPlannerEl.hidden = true;
      saveGemPlannerEl.innerHTML = "";
      return;
    }
    const tierNames = GP.TIERS || ["普通", "罕见", "稀有", "传说", "至尊"];
    const rankMax = GP.RANK_MAX || 5;
    const rawMons = Array.isArray(importedSave.mons) ? importedSave.mons : [];
    const seenUids = new Set();
    const candidates = [];
    for (const m of rawMons) {
      if (!m || !m.id) continue;
      const uid = String(m.uid || `${m.id}_${m.shiny ? 1 : 0}_${m.rank || 0}`);
      if (seenUids.has(uid)) continue;
      seenUids.add(uid);
      const rank = Math.max(0, Math.floor(Number(m.rank) || 0));
      if (rank >= rankMax) continue;
      const { tier = 0, types } = window.GuideModels.budget(m.id, rank, rankMax);
      if (!types.length) continue;
      const isLeg = tier >= 3;
      const priorityScore = (m.shiny ? 1000 : 0) + (tier * 180) + (rank * 60) + (Number(m.level) || 0);
      candidates.push({
        uid,
        id: m.id,
        name: getMonName(m.id),
        types,
        tier,
        rank,
        level: Number(m.level) || 1,
        shiny: Boolean(m.shiny),
        legend: isLeg,
        _prio: priorityScore
      });
    }
    candidates.sort((a, b) => b._prio - a._prio);
    const targets = candidates.slice(0, 8);
    if (!targets.length) {
      saveGemPlannerEl.hidden = true;
      saveGemPlannerEl.innerHTML = "";
      return;
    }
    const plan = GP.planGems(importedSave.underGems || {}, targets, {
      goal: gemPlannerGoal,
      fuseMode: gemPlannerFuseMode,
      allocation: "smart"
    });
    const gVals = typeof GP.geodeShardValues === "function" ? GP.geodeShardValues() : [54.07, 90.69, 179.9, 500, 2500];
    const stratLabel = plan.strategy === "preserve" ? "高阶保留" : plan.strategy === "native" ? "优先原生" : "顺序分配";
    const savedBadge = plan.saved > 0
      ? `<span class="tag tag-teal">比贪心少缺 ${plan.saved} 颗</span>`
      : (plan.savedGems > 0 ? `<span class="tag tag-teal">省合成料 ${plan.savedGems} 颗</span>` : "");
    const recipesHtml = plan.recipes?.length
      ? `<div class="gp-recipes">
          <strong>最小合成方案（仅 0→1→2 档 3合1）：</strong>
          ${plan.recipes.map((st) => {
            const tyZh = typeNameMap[st.type] || st.type;
            return `<span class="gp-recipe-pill">${esc(tyZh)}${esc(tierNames[st.fromTier] || "")}×${st.consumed} → <strong>${esc(tyZh)}${esc(tierNames[st.toTier] || "")}×${st.count}</strong></span>`;
          }).join("")}
        </div>`
      : "";
    const rowsHtml = plan.rows.map((r) => {
      const targetR = gemPlannerGoal === "next" ? Math.min(rankMax, r.rank + 1) : rankMax;
      const statusHtml = r.short === 0
        ? `<span class="tag tag-teal">已够</span>`
        : `<strong>缺 ${r.short}</strong> · ${r.buyable ? `${r.shardCost.toLocaleString("zh-CN")}碎` : "至尊不可购买"}`;
      return `<div class="gp-row">
        <div class="gp-row-name">
          <button type="button" class="pk-name-link" data-qdex-id="${r.id}">${esc(r.name)}${r.shiny ? " ★" : ""}</button>
          <span class="tag tag-muted">R${r.rank}→${targetR}</span>
          <span class="tag ${r.tier >= 3 ? "tag-purple" : "tag-cobalt"}">${esc(r.tierName || tierNames[r.tier] || "")}</span>
        </div>
        <div class="gp-row-meta">备 ${r.used}/${r.need} · ${statusHtml}</div>
      </div>`;
    }).join("");

    saveGemPlannerEl.hidden = false;
    saveGemPlannerEl.innerHTML = `
      <div class="gp-head">
        <div class="gp-title">
          <span>全仓双属性宝石智能分配 &amp; 最小合成方案</span>
          <span class="tag tag-cobalt">二分图·${esc(stratLabel)}</span>
          ${savedBadge}
        </div>
        <div class="gp-controls">
          <button type="button" class="gp-toggle-btn${gemPlannerGoal === "max" ? " is-active" : ""}" data-gp-goal="max">升满 R${rankMax}</button>
          <button type="button" class="gp-toggle-btn${gemPlannerGoal === "next" ? " is-active" : ""}" data-gp-goal="next">只算下一星</button>
          <button type="button" class="gp-toggle-btn${gemPlannerFuseMode === "leftover" ? " is-active" : ""}" data-gp-fuse="leftover">3合1折算</button>
          <button type="button" class="gp-toggle-btn${gemPlannerFuseMode === "off" ? " is-active" : ""}" data-gp-fuse="off">不折算</button>
        </div>
      </div>
      <div class="gp-summary-strip">
        <span>目标 <strong>${plan.rows.length}</strong> 只（自动优先闪光/高阶）</span>
        <span>可直接升阶 <strong>${plan.satisfiedCount}/${plan.rows.length}</strong></span>
        <span>总缺口 <strong>${plan.totalShort}</strong> 颗（可购买部分 <strong>${plan.totalShardCost.toLocaleString("zh-CN")}</strong> 碎，另缺至尊 <strong>${plan.supremeMissing}</strong> 颗）</span>
        <span>晶洞碎片等值：[${gVals.join(" / ")}]</span>
      </div>
      ${recipesHtml}
      <div class="gp-rows">${rowsHtml}</div>
    `;
  }

  if (saveGemPlannerEl) {
    saveGemPlannerEl.addEventListener("click", (e) => {
      const gBtn = e.target.closest("[data-gp-goal]");
      if (gBtn) {
        gemPlannerGoal = gBtn.dataset.gpGoal === "next" ? "next" : "max";
        renderSaveGemPlanner();
        return;
      }
      const fBtn = e.target.closest("[data-gp-fuse]");
      if (fBtn) {
        gemPlannerFuseMode = fBtn.dataset.gpFuse === "off" ? "off" : "leftover";
        renderSaveGemPlanner();
      }
    });
  }

  function renderOfflineUndergroundRng() {
    if (!offpredUgRngEl) return;
    const OFF_UG = window.POKECATCH_OFFLINE_PREDICTOR || window.PokecatchOfflinePredictor;
    if (!lastRawSaveObj || !OFF_UG) {
      offpredUgRngEl.hidden = true;
      offpredUgRngEl.innerHTML = "";
      return;
    }
    const geodesRes = OFF_UG?.predictUndergroundGeodes?.(lastRawSaveObj) || null;
    const fossilsRes = OFF_UG?.predictUndergroundFossils?.(lastRawSaveObj) || null;
    const orderRes = OFF_UG?.optimizeFossilTakeOrder?.(lastRawSaveObj) || null;
    if (!geodesRes?.valid && !fossilsRes?.valid && !orderRes?.valid) {
      offpredUgRngEl.hidden = true;
      offpredUgRngEl.innerHTML = "";
      return;
    }

    const stoneNameMap = {
      aerodactylite: "化石翼龙进化石",
      steelixite: "大钢蛇进化石",
      sablenite: "勾魂眼进化石"
    };

    let geodeBoxHtml = `<div class="offpred-ug-line">暂无晶洞数据</div>`;
    if (geodesRes?.valid) {
      const dry = Math.max(0, Number(geodesRes.stoneDry) || 0);
      const curRate = (100 * (geodesRes.tiers?.[4]?.[0]?.pityRate || 0)).toFixed(1);
      const remArr = Array.isArray(geodesRes.remainingStones) ? geodesRes.remainingStones : [];
      const remCount = Array.isArray(geodesRes.remainingStones)
        ? remArr.length
        : (Number.isFinite(Number(geodesRes.remainingStones)) ? Number(geodesRes.remainingStones) : 0);
      const nm = geodesRes.nextMegaStone;
      let nextStoneLine = remCount === 0 ? "地下专属 Mega 石已集齐" : "近期预测窗口内未命中 Mega 石";
      if (geodesRes.stoneUnlocked === false) {
        nextStoneLine = "通关卡洛斯联盟后，至尊晶洞才会额外掉落 Mega 石。";
      } else if (nm && typeof nm === "object") {
        const distVal = nm.dist != null ? nm.dist : (nm.offset != null ? nm.offset : (nm.step != null ? nm.step : null));
        const stKey = nm.stone || nm.key || "";
        const stZh = stoneNameMap[stKey] || stKey || "Mega 石";
        nextStoneLine = `下颗：<strong>${esc(stZh)}${nm.shiny ? " ★异色" : ""}</strong>${distVal != null ? `（第 +${distVal} 颗至尊）` : ""}`;
      } else if (nm != null && Number.isFinite(Number(nm))) {
        nextStoneLine = `下颗 Mega 石：<strong>第 +${Number(nm)} 颗至尊晶洞</strong>`;
      }
      const t4List = Array.isArray(geodesRes.tiers?.[4]) ? geodesRes.tiers[4] : [];
      const t3List = Array.isArray(geodesRes.tiers?.[3]) ? geodesRes.tiers[3] : [];
      const upCount = [0, 1, 2].reduce((acc, ti) => {
        const arr = Array.isArray(geodesRes.tiers?.[ti]) ? geodesRes.tiers[ti] : [];
        return acc + arr.filter((x) => x && x.upgraded).length;
      }, 0);
      geodeBoxHtml = `
        <div class="offpred-ug-line">至尊空手保底：<strong>${dry}</strong> 次（当前概率 <strong>${curRate}%</strong> · 剩余 ${remCount} 颗）</div>
        <div class="offpred-ug-line">${nextStoneLine}</div>
        <div class="offpred-ug-line">前瞻序列：0–2档跳档 <strong>${upCount}</strong> 次 · 传说预览 ${t3List.length} 颗 · 至尊预览 ${t4List.length} 颗</div>
      `;
    }

    let fossilBoxHtml = `<div class="offpred-ug-line">暂无化石计数数据</div>`;
    if (fossilsRes?.valid) {
      const fmtUpcoming = (list) => {
        if (!Array.isArray(list) || !list.length) return "窗口内暂无";
        return list.slice(0, 3).map((x) => `+${x.dist}(#${x.index})`).join("、");
      };
      fossilBoxHtml = `
        <div class="offpred-ug-line">当前化石计数 <code>fossilN</code>：<strong>${Number(fossilsRes.fossilN) || 0}</strong></div>
        <div class="offpred-ug-line">基础 1/2048 异色：<strong>${esc(fmtUpcoming(fossilsRes.baseUpcoming))}</strong></div>
        <div class="offpred-ug-line">满图鉴 1/1024 异色：<strong>${esc(fmtUpcoming(fossilsRes.completeDexUpcoming))}</strong></div>
      `;
    }

    let orderBoxHtml = `<div class="offpred-ug-line">当前无多槽待领化石</div>`;
    if (orderRes?.valid) {
      const bestOrd = Array.isArray(orderRes.bestOrder) ? orderRes.bestOrder : [];
      const bestS = Number(orderRes.bestShinies) || 0;
      const baseS = Number(orderRes.baselineShinies) || 0;
      const gain = bestS - baseS;
      const ordStr = bestOrd.length
        ? bestOrd.map((b) => `槽${typeof b === "object" ? (b.bay ?? b.slot ?? "?") : b}`).join(" → ")
        : "无待领槽位";
      orderBoxHtml = `
        <div class="offpred-ug-line">推荐领奖顺序：<strong>${esc(ordStr)}</strong></div>
        <div class="offpred-ug-line">预计异色：<strong>${bestS}</strong> 只（默认顺序 ${baseS} 只）</div>
        <div class="offpred-ug-line">${gain > 0 ? `<span class="tag tag-gold">改顺序多拿 +${gain} 只异色化石</span>` : "当前各领奖顺序结果一致"}</div>
      `;
    }

    offpredUgRngEl.hidden = false;
    offpredUgRngEl.innerHTML = `
      <div class="offpred-ug-head">
        <h3 class="offpred-ug-title">地下晶洞 / Mega 石保底 / 化石异色 &amp; 领奖顺序预测</h3>
        <span class="tag tag-teal">确定性 fixedRoll · 本地实时读取</span>
      </div>
      <div class="offpred-ug-grid">
        <div class="offpred-ug-box">
          <div class="offpred-ug-box-title"><span>💎 晶洞与至尊 Mega 石保底</span></div>
          ${geodeBoxHtml}
        </div>
        <div class="offpred-ug-box">
          <div class="offpred-ug-box-title"><span>🦴 化石异色前瞻</span></div>
          ${fossilBoxHtml}
        </div>
        <div class="offpred-ug-box">
          <div class="offpred-ug-box-title"><span>🧭 多槽最优领奖顺序</span></div>
          ${orderBoxHtml}
        </div>
      </div>
    `;
  }

  let userscriptReady = false;
  let savedFileHandle = null;
  let refreshInFlight = false;
  let pendingSyncId = "";
  const headerRefreshBtnEl = document.getElementById("header-refresh-save-btn");
  const pasteBtnEl = document.getElementById("save-paste-btn");

  function setRefreshBtnLoading(loading) {
    refreshInFlight = loading;
    if (!loading) pendingSyncId = "";
    if (!headerRefreshBtnEl) return;
    headerRefreshBtnEl.classList.toggle("is-loading", loading);
    headerRefreshBtnEl.textContent = loading ? "⏳ 读取中…" : (importedSave ? "🔄 刷新存档" : "🔄 读取存档");
  }

  function applySaveText(text, meta, rerenderLists, notifyUser, force) {
    text = text.replace(/^\uFEFF/, "");
    const raw = JSON.parse(text);
    const saveObj = extractGameSave(raw);
    const wrappedRaw = raw?.localStorage?.["gachamon-save-v1"];
    const sanitizedJson = typeof wrappedRaw === "string"
      ? wrappedRaw.replace(/^\uFEFF/, "")
      : (wrappedRaw && typeof wrappedRaw === "object" ? JSON.stringify(wrappedRaw) : text);
    const unchanged = sanitizedJson === lastAppliedSig && Boolean(importedSave);
    if (unchanged && !force) return;

    const hadSave = Boolean(importedSave);
    const finalMeta = { source: meta?.source || "file", at: meta?.at || new Date().toISOString() };
    importedSave = buildSaveState(saveObj, finalMeta);
    savedFileHandle = null;
    invalidateSaveJobs();
    lastRawSaveObj = saveObj;
    lastAppliedSig = sanitizedJson;
    window._bossOptCache?.clear();
    window._bossSaveTierCache?.clear();
    window._bossScanCache?.clear();
    window._trainOptCache?.clear();
    window._leagueOptCache?.clear();
    window._leagueSaveTierCache?.clear();
    window._worldCaptureCache?.clear();

    try {
      localStorage.setItem(CACHE_SAVE_KEY, sanitizedJson);
      localStorage.setItem(CACHE_META_KEY, JSON.stringify(finalMeta));
    } catch (_) {}

    // Default to save-first pool on first import; never override the user's chosen Boss with save's active battle
    invalidateAllCaveCaches();
    window._activeCaveSquadIdx = 0;
    if (!hadSave) {
      caveLiveInspectBay = null;
      caveLivePreviewNext = false;
      if (!caveCustomUserEdited) {
        caveCustomSlots = [];
        caveCustomSource = "auto";
      }
      if (optPoolEl) optPoolEl.value = "save";
      if (activeOptMode === "cave" && optTargetEl && optTargetEl.value === CAVE_AUTO_BATCH_ID && saveHasLiveBays(importedSave)) {
        optTargetEl.value = CAVE_LIVE_BAYS_ID;
      }
    }

    renderSaveSummary();
    syncAllViewerFrames();
    setRefreshBtnLoading(false);
    if (rerenderLists) {
      renderOptimizer();
      renderGemRankUp();
      if (typeof renderPriority2D === "function") renderPriority2D();
      if (typeof renderTastePrioritySection === "function") renderTastePrioritySection();
      renderDexPlanner();
      renderSecrets();
      if (sysDetailEl && typeof renderSysDetail === "function") renderSysDetail();
    }
    if (notifyUser) {
      const tag = meta?.live ? "实时拉取" : (meta?.source === "userscript" ? "油猴同步" : "读取成功");
      showToast(unchanged ? `存档已是最新，已刷新全站数据（${importedSave.trainerName}）` : `${tag}：${importedSave.trainerName} 的最新存档`);
    }
  }

  let fileReadSeq = 0;
  function beginSaveRead() {
    if (refreshInFlight) setRefreshBtnLoading(false);
    return ++fileReadSeq;
  }
  function invalidateSaveJobs() {
    fileReadSeq++;
    resetBossScan();
  }

  function resetBossScan() {
    cancelBossBatchScan();
    Object.assign(bossScanState, { results: [], done: 0, total: 0, lastKey: "" });
  }

  function handleSaveFile(file, force, handle = null) {
    if (!file) return;
    errorEl.hidden = true;
    const seq = beginSaveRead();
    const reader = new FileReader();
    reader.onerror = () => {
      if (seq !== fileReadSeq) return;
      errorEl.hidden = false;
      errorEl.textContent = "读取存档文件失败，请重新选择文件。";
    };
    reader.onload = () => {
      if (seq !== fileReadSeq) return;
      try {
        applySaveText(String(reader.result), { source: "file" }, true, true, Boolean(force));
        savedFileHandle = handle;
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
      const seq = beginSaveRead();
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [{ description: "Poke'Catch 存档 JSON", accept: { "application/json": [".json"] } }],
          multiple: false
        });
        if (!handle || seq !== fileReadSeq) return;
        const file = await handle.getFile();
        if (seq === fileReadSeq) handleSaveFile(file, true, handle);
        return;
      } catch (err) {
        if (seq !== fileReadSeq || err?.name === "AbortError") return;
      }
    }
    fileInputEl.click();
  }

  async function triggerOneClickSaveRefresh() {
    if (refreshInFlight) return;
    // 1) If Tampermonkey v1.2+/v1.3+ userscript is active, pull live from open game tab immediately!
    if (userscriptReady) {
      beginSaveRead();
      setRefreshBtnLoading(true);
      const reqId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      pendingSyncId = reqId;
      window.postMessage({ type: "pokecatch-request-sync", reqId }, getViewerTargetOrigin());
      setTimeout(() => {
        if (pendingSyncId === reqId) {
          setRefreshBtnLoading(false);
          showToast("拉取超时：请确认油猴脚本已更新至 v1.3、已开启「允许用户脚本」，且游戏页已刷新打开");
        }
      }, 3500);
      return;
    }
    // 2) If user previously picked a local JSON file via File System Access API, re-read it in 1 click!
    if (savedFileHandle) {
      const seq = beginSaveRead();
      try {
        setRefreshBtnLoading(true);
        const file = await savedFileHandle.getFile();
        if (seq !== fileReadSeq) return;
        handleSaveFile(file, true, savedFileHandle);
        return;
      } catch (_) {
        if (seq !== fileReadSeq) return;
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
      const seq = beginSaveRead();
      try {
        if (!navigator.clipboard?.readText) {
          showToast("当前浏览器不支持直接读剪贴板，请直接按 Ctrl+V 粘贴");
          return;
        }
        const txt = await navigator.clipboard.readText();
        if (seq !== fileReadSeq) return;
        if (!txt || !txt.trim()) {
          showToast("剪贴板为空，请先复制存档 JSON");
          return;
        }
        applySaveText(txt, { source: "clipboard" }, true, true, true);
      } catch (err) {
        if (seq !== fileReadSeq) return;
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
    invalidateSaveJobs();
    importedSave = null;
    lastAppliedSig = "";
    savedFileHandle = null;
    window._bossOptCache?.clear();
    window._bossSaveTierCache?.clear();
    window._bossScanCache?.clear();
    window._trainOptCache?.clear();
    window._leagueOptCache?.clear();
    window._leagueSaveTierCache?.clear();
    window._worldCaptureCache?.clear();
    invalidateAllCaveCaches();
    window._activeCaveSquadIdx = 0;
    lastRawSaveObj = null;
    caveLivePreviewNext = false;
    caveLiveInspectBay = null;
    caveLiveLootView = "idle";
    caveCustomSource = "dex";
    caveCustomSlots = caveCustomSlots.map((sl) => (sl && !sl.empty && sl.id ? createCustomDexSlot(sl.id, { level: sl.level, rank: sl.rank, shiny: sl.shiny, shinyBonus: sl.shinyBonus }) : sl));
    errorEl.hidden = true;
    if (optPoolEl) optPoolEl.value = "live";
    if (activeOptMode === "cave" && optTargetEl && optTargetEl.value === CAVE_LIVE_BAYS_ID) {
      optTargetEl.value = CAVE_AUTO_BATCH_ID;
    }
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
    if (typeof renderTastePrioritySection === "function") renderTastePrioritySection();
    renderDexPlanner();
    renderSecrets();
    if (sysDetailEl && typeof renderSysDetail === "function") renderSysDetail();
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
    if (e.data.type === "pokecatch-viewer-action" || e.data.type === "pokecatch-viewer-save-import") {
      const sameOriginOk = window.location.origin === "null" || e.origin === window.location.origin;
      const fromViewer =
        (shinyFrameEl && e.source === shinyFrameEl.contentWindow) ||
        (predictFrameEl && e.source === predictFrameEl.contentWindow);
      if (!sameOriginOk || !fromViewer) return;
      if (e.data.type === "pokecatch-viewer-action") {
        if (e.data.action === "sync" && typeof triggerOneClickSaveRefresh === "function") {
          triggerOneClickSaveRefresh();
        } else if (e.data.action === "overview") {
          switchWorkspace("overview");
        }
      } else if (e.data.type === "pokecatch-viewer-save-import" && typeof e.data.raw === "string" && e.data.raw) {
        try {
          errorEl.hidden = true;
          applySaveText(e.data.raw, { source: "file", fileName: String(e.data.name || "save.json") }, true, true, true);
        } catch (err) {
          errorEl.hidden = false;
          errorEl.textContent = `导入失败：${err.message || "数据格式无效"}`;
        }
      }
      return;
    }
    const allowedGameOrigin = /^https:\/\/(?:[a-z0-9-]+\.)*pokecatch-online\.(?:app|pages\.dev|netlify\.app)$/i.test(e.origin);
    const samePageOrigin =
      location.origin === "null" ? (e.origin === "null" || e.origin === "") : e.origin === location.origin;
    if (!allowedGameOrigin && !samePageOrigin) return;
    if (allowedGameOrigin && e.data.type !== "pokecatch-save-sync") return;
    if (e.data.reqId && e.data.reqId !== pendingSyncId) return;
    if (e.data.type === "pokecatch-userscript-ready") {
      markUserscriptReady(e.data.version || "1.1");
      return;
    }
    if (e.data.type === "pokecatch-sync-empty") {
      setRefreshBtnLoading(false);
      showToast("未检测到游戏存档：请先打开或刷新 pokecatch-online.app 游戏页（确认右下角出现「同步到攻略页」按钮）");
      return;
    }
    if (e.data.type === "pokecatch-sync-error") {
      setRefreshBtnLoading(false);
      const detail = String(e.data.message || "油猴存储读写异常");
      errorEl.hidden = false;
      errorEl.textContent = `油猴同步失败：${detail}`;
      showToast(`油猴同步失败：${detail}`);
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
        e.source.postMessage({ type: "pokecatch-guide-ack" }, e.origin && e.origin !== "null" ? e.origin : "*");
      }
    } catch (err) {
      setRefreshBtnLoading(false);
      const msg = `同步失败：${err.message || "数据格式无效"}`;
      errorEl.hidden = false;
      errorEl.textContent = msg;
      showToast(msg);
    }
  });

  // Tampermonkey Installation Guide Modal
  let userscriptVersion = "";
  const usGuideModalEl = document.getElementById("userscript-guide-modal");
  const usGuideCloseBtnEl = document.getElementById("us-guide-close-btn");
  const usGuideStatusEl = document.getElementById("us-guide-status");
  const usGuideStatusTextEl = document.getElementById("us-guide-status-text");
  const usCopyUrlBtnEl = document.getElementById("us-copy-url-btn");

  function markUserscriptReady(ver) {
    userscriptReady = true;
    userscriptVersion = String(ver || "1.1");
    if (headerRefreshBtnEl) {
      headerRefreshBtnEl.title = `已连接油猴脚本 v${userscriptVersion}：点击立即实时拉取游戏最新存档`;
    }
    syncUserscriptGuideStatus();
  }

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
    const domVer = document.documentElement?.dataset?.pokecatchUserscript;
    if (domVer && !userscriptReady) markUserscriptReady(domVer);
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

  // Probe if userscript already loaded before app.js (both DOM marker and postMessage)
  if (document.documentElement?.dataset?.pokecatchUserscript) {
    markUserscriptReady(document.documentElement.dataset.pokecatchUserscript);
  }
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
  const optTrainPrefEl = document.getElementById("opt-train-pref");
  const optCaveFromEl = document.getElementById("opt-cave-from");
  const optPoolEl = document.getElementById("opt-pool") || document.getElementById("opt-pool-select");
  const optTasteEl = document.getElementById("opt-taste");
  const optNightEl = document.getElementById("opt-night");
  const optStatusEl = document.getElementById("opt-status");
  const optSummaryEl = document.getElementById("opt-summary");
  const optTestedTiersEl = document.getElementById("opt-tested-tiers");
  const optCaveControlsEl = document.getElementById("opt-cave-controls");
  const optCaveMultiSquadEl = document.getElementById("opt-cave-multisquad");
  const optCaveCustomDiagEl = document.getElementById("opt-cave-custom-diag");
  const optBossCustomDiagEl = document.getElementById("opt-boss-custom-diag");

  const bossCustomState = {
    source: "save", // "save" | "dex"
    runs: 100,
    slots: [null, null, null, null, null, null],
    searches: ["", "", "", "", "", ""],
    lastContext: null,
    seededKey: ""
  };

  function isBorrowedMon(mon) {
    return Boolean(mon.borrowed || mon._borrowed || mon.isLent || mon.is_lent || mon.lent ||
      String(mon.uid || "").startsWith("f:") || String(mon.sourceUid || "").startsWith("f:"));
  }

  function rosterForBoss(mons, bossId) {
    return baseSpeciesId(bossId) === 493 ? mons.filter(m => m && !isBorrowedMon(m)) : mons;
  }

  function getBossCustomCatalog(source, bossId = bossCustomState.lastContext?.boss?.id) {
    const SIM = window.POKECATCH_SIM_ENGINE;
    const isSave = source === "save" && Boolean(importedSave);
    const out = [];
    const seenKey = new Set();
    if (isSave) {
      // 1) FriendLend borrowed copies (save.fl.copies)
      const borrowedMons = baseSpeciesId(bossId) === 493 ? [] : (importedSave.borrowedMons || []);
      for (const bm of borrowedMons) {
        const id = Number(bm.id);
        if (!Number.isInteger(id) || (SIM && !SIM.monInfo(id))) continue;
        const key = `b:${bm.uid}`;
        if (seenKey.has(key)) continue;
        seenKey.add(key);
        const nm = getMonName(id);
        out.push({
          key,
          uid: String(bm.uid),
          id,
          name: nm,
          level: bm.level || 100,
          rank: bm.rank || 0,
          shiny: Boolean(bm.shiny),
          shinyBonus: bm.shinyBonus || 0,
          taste: bm.taste || null,
          borrowed: true,
          lentFrom: bm.lentFrom || "",
          label: `[借入${bm.lentFrom ? "·" + bm.lentFrom : ""}] ${nm}${bm.shiny ? " ★" : ""} Lv.${bm.level || 100} R${bm.rank || 0}`
        });
      }
      // 2) Owned mons sorted by rank/level/shiny desc, deduped by (id, shiny, rank, level) to keep dropdown crisp
      const ownedSorted = rosterForBoss(importedSave.mons || [], bossId).slice().sort((a, b) => {
        return (b.rank || 0) - (a.rank || 0) || (b.level || 0) - (a.level || 0) || (b.shiny ? 1 : 0) - (a.shiny ? 1 : 0) || a.id - b.id;
      });
      const lentSet = new Set(importedSave.lentUids || []);
      for (const m of ownedSorted) {
        const id = Number(m.id);
        if (!Number.isInteger(id) || (SIM && !SIM.monInfo(id))) continue;
        const key = m.uid ? `u:${m.uid}` : `m:${id}:${m.shiny ? 1 : 0}:${m.rank || 0}:${m.level || 1}`;
        if (seenKey.has(key)) continue;
        seenKey.add(key);
        const nm = getMonName(id);
        const isLent = Boolean(m.uid && lentSet.has(String(m.uid)));
        out.push({
          key,
          uid: m.uid ? String(m.uid) : key,
          id,
          name: nm,
          level: m.level || 1,
          rank: m.rank || 0,
          shiny: Boolean(m.shiny),
          shinyBonus: m.shinyBonus || 0,
          godStat: m.godStat,
          taste: m.taste || null,
          ban: m.ban || null,
          borrowed: isBorrowedMon(m),
          fromSave: true,
          activity: m.activity,
          label: `${nm}${m.shiny ? " ★" : ""} Lv.${m.level || 1} R${m.rank || 0}${isLent ? " [已借出]" : ""}`
        });
      }
      return out;
    }
    // Full Dex + Mega catalog
    const allEntries = Array.isArray(data.optimizerRoster) ? data.optimizerRoster : [];
    for (const r of allEntries) {
      const id = Number(r.id);
      if (!Number.isInteger(id) || (SIM && !SIM.monInfo(id))) continue;
      const key = `d:${id}`;
      if (seenKey.has(key)) continue;
      seenKey.add(key);
      const nm = r.name || getMonName(id);
      out.push({
        key,
        uid: key,
        id,
        name: nm,
        level: 100,
        rank: 5,
        shiny: true,
        shinyBonus: model.combat?.SHINY_STAT_BONUS || 0.2,
        taste: null,
        borrowed: false,
        label: `#${id} ${nm} (Lv.100 R5 ★)`
      });
    }
    return out;
  }

  function seedBossCustomSlotsFromRec(recSquad) {
    const next = [null, null, null, null, null, null];
    const src = Array.isArray(recSquad) ? recSquad.slice(0, 6) : [];
    for (let i = 0; i < src.length; i++) {
      const it = src[i];
      const m = it && it.mon ? it.mon : it;
      if (!m || !Number.isInteger(Number(m.id))) continue;
      const id = Number(m.id);
      next[i] = {
        key: m.uid ? `u:${m.uid}` : `d:${id}`,
        uid: m.uid ? String(m.uid) : `d:${id}`,
        id,
        name: m.name || getMonName(id),
        level: Math.max(1, Math.min(100, Math.floor(Number(m.level) || 100))),
        rank: Math.max(0, Math.min(5, Math.floor(Number(m.rank ?? (m.fromSave ? 0 : 5)) || 0))),
        shiny: Boolean(m.shiny),
        shinyBonus: m.shinyBonus ?? (m.shiny ? model.combat.SHINY_STAT_BONUS : 0),
        godStat: m.godStat,
        taste: m.saveTaste || m.taste || null,
        tastePct: m.tastePct,
        tasteStat: m.tasteStat,
        ban: m.ban || null,
        borrowed: isBorrowedMon(m),
        fromSave: Boolean(m.fromSave),
        activity: m.activity,
        lentFrom: m.lentFrom || ""
      };
    }
    bossCustomState.slots = next;
  }

  function renderBossCustomDiagPanel(ctxOverride) {
    if (!optBossCustomDiagEl) return;
    const ctx = ctxOverride || bossCustomState.lastContext;
    if (!ctx || !ctx.boss) {
      optBossCustomDiagEl.hidden = true;
      optBossCustomDiagEl.innerHTML = "";
      return;
    }
    bossCustomState.lastContext = ctx;
    const SIM = window.POKECATCH_SIM_ENGINE;
    if (!SIM || typeof SIM.simulateBossSquad !== "function") {
      optBossCustomDiagEl.hidden = true;
      return;
    }

    const effectiveSource = bossCustomState.source === "save" && importedSave ? "save" : "dex";
    const bossSeedKey = `${ctx.boss.id}:${ctx.eliteTier}:${effectiveSource}`;
    if (!bossCustomState.slots.some(Boolean) && bossCustomState.seededKey !== bossSeedKey && Array.isArray(ctx.recSquad) && ctx.recSquad.length) {
      seedBossCustomSlotsFromRec(ctx.recSquad);
      bossCustomState.seededKey = bossSeedKey;
    }

    const isArceus = baseSpeciesId(ctx.boss.id) === 493;
    if (isArceus) {
      // Slots survive target changes. Drop loans before building either the simulation or selected options.
      bossCustomState.slots = bossCustomState.slots.map(s => s && isBorrowedMon(s) ? null : s);
    }
    const catalog = getBossCustomCatalog(effectiveSource, ctx.boss.id);
    const activeSlots = bossCustomState.slots.filter(Boolean);
    const borrowedCount = activeSlots.filter(isBorrowedMon).length;
    const legendCount = activeSlots.filter((s) => typeof SIM.isLegendId === "function" ? SIM.isLegendId(s.id) : model.legend?.includes(baseSpeciesId(s.id))).length;
    const megaCount = activeSlots.filter((s) => typeof SIM.isMegaId === "function" ? SIM.isMegaId(s.id) : s.id >= 70000 && s.id < 80000).length;
    const baseCounts = new Map();
    for (const s of activeSlots) {
      const b = baseSpeciesId(s.id);
      baseCounts.set(b, (baseCounts.get(b) || 0) + 1);
    }
    const dupSpecies = [...baseCounts.values()].some((c) => c > 1);

    const ruleWarns = [];
    if (ctx.eliteTier >= 1 && legendCount > 1) ruleWarns.push(`传说超限（${legendCount}/1）`);
    if (megaCount > 1) ruleWarns.push(`Mega 超限（${megaCount}/1）`);
    if (dupSpecies) ruleWarns.push("存在同种重复（普/闪互斥）");
    if (isArceus) {
      if (baseCounts.has(493)) ruleWarns.push("挑战阿尔宙斯不可派出阿尔宙斯");
    } else if (borrowedCount > 1) ruleWarns.push(`借入超限（${borrowedCount}/1）`);

    let simHtml = `<div class="cave-custom-empty">请在下方 6 个槽位中选择精灵，系统将立即按实机模型测算胜率。</div>`;
    if (activeSlots.length > 0) {
      const specs = activeSlots.map((s) => ({
        id: s.id,
        level: s.level,
        rank: s.rank,
        shiny: Boolean(s.shiny),
        shinyBonus: s.shiny ? (s.shinyBonus ?? model.combat.SHINY_STAT_BONUS) : 0,
        // A manual colour change must use that colour's collection, even for the same physical slot.
        godStat: s.fromSave && importedSave && baseSpeciesId(s.id) === 493
          ? SIM.computeGodStat(s, importedSave.mons) : s.godStat,
        taste: s.taste || null,
        tastePct: s.tastePct,
        tasteStat: s.tasteStat,
        ban: s.ban || null
      }));
      const res = SIM.simulateBossSquad(ctx.boss.id, ctx.eliteTier, specs, bossCustomState.runs, ctx.exactSimOpts || {});
      const wrPct = Math.round(Math.max(0, Math.min(100, Number(res?.winRate) || 0)));
      const wrCls = wrPct >= 85 ? "tag-teal" : wrPct >= 40 ? "tag-gold" : "tag-red";
      const avgTurns = Number(res?.avgTurns || 0).toFixed(1);
      const avgFaints = Number(res?.avgKOs || 0).toFixed(1);
      const recWr = Number.isFinite(ctx.recWinRate) ? Math.round(ctx.recWinRate) : null;
      const diffTxt = recWr != null
        ? (wrPct === recWr ? "与推荐队持平" : (wrPct > recWr ? `比推荐队高 +${wrPct - recWr}%` : `比推荐队低 ${recWr - wrPct}%`))
        : "";
      const chromaTxt = ctx.eliteTier === 6 && wrPct > 0
        ? ` · 1% 异色期望约 ${Math.round(100 / (wrPct / 100))} 场`
        : "";
      simHtml = `
        <div class="opt-kpi-row" style="margin:8px 0 10px;">
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">自选 ${activeSlots.length} 人队 · ${bossCustomState.runs} 局实机胜率</div>
            <div class="opt-kpi-val"><span class="tag ${wrCls}" style="font-size:1rem;">胜率 ${wrPct}%</span>${borrowedCount > 0 ? ` <span class="tag tag-cobalt">含 ${borrowedCount} 只借入</span>` : ""}</div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:3px;">${esc(diffTxt)}${esc(chromaTxt)}</div>
          </div>
          <div class="opt-kpi-box">
            <div class="opt-kpi-label">均耗时 / 战损</div>
            <div class="opt-kpi-val">均 ${avgTurns} 回合 · 均倒 ${avgFaints} 只</div>
            <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:3px;">目标：${esc(ctx.boss.name.split(" (")[0])} · ${esc(ctx.eliteLabel)}</div>
          </div>
        </div>
        ${ruleWarns.length ? `<div style="margin-bottom:8px;display:flex;flex-wrap:wrap;gap:6px;">${ruleWarns.map((w) => `<span class="tag tag-red">⚠ ${esc(w)}</span>`).join("")}</div>` : ""}
      `;
    }

    const borrowedAvailable = isArceus ? 0 : (importedSave?.borrowedMons || []).length;
    const slotsHtml = bossCustomState.slots.map((sl, idx) => {
      const q = String(bossCustomState.searches[idx] || "").trim().toLowerCase();
      const filtered = q
        ? catalog.filter((c) => c.name.toLowerCase().includes(q) || String(c.id).includes(q) || c.label.toLowerCase().includes(q)).slice(0, 80)
        : catalog.slice(0, 120);
      const selectedKey = sl ? sl.key : "";
      let optsHtml = `<option value="">— 选择槽位 #${idx + 1} 精灵 —</option>`;
      if (sl && !filtered.some((c) => c.key === selectedKey)) {
        optsHtml += `<option value="${esc(selectedKey)}" selected>${esc(sl.borrowed ? "[借入] " : "")}${esc(sl.name)}${sl.shiny ? " ★" : ""} Lv.${sl.level} R${sl.rank}</option>`;
      }
      for (const c of filtered) {
        optsHtml += `<option value="${esc(c.key)}" ${c.key === selectedKey ? "selected" : ""}>${esc(c.label)}</option>`;
      }
      const tuneHtml = sl ? `
        <div class="cave-slot-tune" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center;">
          <label style="font-size:0.75rem;">Lv <input type="number" class="cave-tune-input" style="width:52px;" min="1" max="100" value="${sl.level}" data-boss-custom-lv="${idx}"></label>
          <select class="cave-tune-select" data-boss-custom-rank="${idx}" aria-label="槽位 ${idx + 1} 星阶">
            ${[0, 1, 2, 3, 4, 5].map((r) => `<option value="${r}" ${sl.rank === r ? "selected" : ""}>R${r}</option>`).join("")}
          </select>
          <label style="font-size:0.75rem;display:inline-flex;align-items:center;gap:3px;cursor:pointer;">
            <input type="checkbox" data-boss-custom-shiny="${idx}" ${sl.shiny ? "checked" : ""}> ★异色
          </label>
          ${sl.borrowed ? `<span class="tag tag-cobalt">借入${sl.lentFrom ? "·" + esc(sl.lentFrom) : ""}</span>` : ""}
        </div>
      ` : "";
      return `
        <div class="cave-custom-slot ${sl?.shiny ? "is-shiny" : ""} ${!sl ? "is-empty" : ""}">
          <div class="cave-slot-head" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
            <strong style="font-size:0.82rem;">#${idx + 1}${sl ? ` ${esc(sl.name)}` : " 空槽位"}</strong>
            ${sl ? `<button type="button" class="cave-slot-clear" data-boss-custom-clear="${idx}" title="移除">×</button>` : ""}
          </div>
          <input type="search" class="cave-slot-search" placeholder="搜索精灵名或编号..." value="${esc(bossCustomState.searches[idx] || "")}" data-boss-custom-search="${idx}">
          <select class="select-input cave-slot-select" data-boss-custom-select="${idx}" aria-label="选择槽位 ${idx + 1} 精灵">${optsHtml}</select>
          ${tuneHtml}
        </div>
      `;
    }).join("");

    optBossCustomDiagEl.hidden = false;
    optBossCustomDiagEl.innerHTML = `
      <div class="cave-custom-builder" style="margin-top:12px;">
        <div class="cave-custom-head" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <div>
            <strong>🧪 神兽自选 6 人配队 · 实机胜率测算</strong>
            ${isArceus ? '<span class="tag tag-gold">挑战阿尔宙斯不可借用好友宝可梦</span>' : ""}
            <span style="font-size:0.76rem;color:var(--ink-soft);margin-left:6px;">改动任意精灵/等级/星阶即刻重算${borrowedAvailable > 0 ? ` · 已读取 ${borrowedAvailable} 只好友借入精灵` : ""}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <button type="button" class="cave-ctrl-btn ${effectiveSource === "save" ? "is-active" : ""}" data-boss-custom-src="save" ${!importedSave ? "disabled" : ""}>我的存档${borrowedAvailable > 0 ? `(+${borrowedAvailable}借)` : ""}</button>
            <button type="button" class="cave-ctrl-btn ${effectiveSource === "dex" ? "is-active" : ""}" data-boss-custom-src="dex">全图鉴满配</button>
            <button type="button" class="cave-ctrl-btn is-preset" data-boss-custom-action="load-rec">载入当前推荐队</button>
            <button type="button" class="cave-ctrl-btn" data-boss-custom-action="clear-all">清空</button>
            ${[100, 200, 500].map((n) => `<button type="button" class="cave-ctrl-btn ${bossCustomState.runs === n ? "is-active" : ""}" data-boss-custom-runs="${n}">${n}局</button>`).join("")}
          </div>
        </div>
        ${simHtml}
        <div class="cave-custom-slot-grid">${slotsHtml}</div>
      </div>
    `;
  }

  if (optBossCustomDiagEl) {
    optBossCustomDiagEl.addEventListener("click", (e) => {
      const srcBtn = e.target.closest("[data-boss-custom-src]");
      if (srcBtn && !srcBtn.disabled) {
        bossCustomState.source = srcBtn.getAttribute("data-boss-custom-src") === "save" ? "save" : "dex";
        renderBossCustomDiagPanel();
        return;
      }
      const runsBtn = e.target.closest("[data-boss-custom-runs]");
      if (runsBtn) {
        const n = Number(runsBtn.getAttribute("data-boss-custom-runs"));
        if ([100, 200, 500].includes(n)) {
          bossCustomState.runs = n;
          renderBossCustomDiagPanel();
        }
        return;
      }
      const actBtn = e.target.closest("[data-boss-custom-action]");
      if (actBtn) {
        const act = actBtn.getAttribute("data-boss-custom-action");
        if (act === "load-rec" && bossCustomState.lastContext?.recSquad) {
          seedBossCustomSlotsFromRec(bossCustomState.lastContext.recSquad);
          renderBossCustomDiagPanel();
        } else if (act === "clear-all") {
          bossCustomState.slots = [null, null, null, null, null, null];
          bossCustomState.seededKey = bossCustomState.lastContext ? `${bossCustomState.lastContext.boss.id}:${bossCustomState.lastContext.eliteTier}:cleared` : "cleared";
          renderBossCustomDiagPanel();
        }
        return;
      }
      const clearBtn = e.target.closest("[data-boss-custom-clear]");
      if (clearBtn) {
        const idx = Number(clearBtn.getAttribute("data-boss-custom-clear"));
        if (idx >= 0 && idx < 6) {
          bossCustomState.slots[idx] = null;
          renderBossCustomDiagPanel();
        }
      }
    });

    optBossCustomDiagEl.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-boss-custom-select]");
      if (sel) {
        const idx = Number(sel.getAttribute("data-boss-custom-select"));
        const val = sel.value;
        if (!val) {
          bossCustomState.slots[idx] = null;
        } else {
          const effSrc = bossCustomState.source === "save" && importedSave ? "save" : "dex";
          const picked = getBossCustomCatalog(effSrc).find((c) => c.key === val);
          if (picked) bossCustomState.slots[idx] = { ...picked };
        }
        renderBossCustomDiagPanel();
        return;
      }
      const lvEl = e.target.closest("[data-boss-custom-lv]");
      if (lvEl) {
        const idx = Number(lvEl.getAttribute("data-boss-custom-lv"));
        if (bossCustomState.slots[idx]) {
          bossCustomState.slots[idx].level = Math.max(1, Math.min(100, Math.floor(Number(lvEl.value) || 1)));
          renderBossCustomDiagPanel();
        }
        return;
      }
      const rkEl = e.target.closest("[data-boss-custom-rank]");
      if (rkEl) {
        const idx = Number(rkEl.getAttribute("data-boss-custom-rank"));
        if (bossCustomState.slots[idx]) {
          bossCustomState.slots[idx].rank = Math.max(0, Math.min(5, Math.floor(Number(rkEl.value) || 0)));
          renderBossCustomDiagPanel();
        }
        return;
      }
      const shEl = e.target.closest("[data-boss-custom-shiny]");
      if (shEl) {
        const idx = Number(shEl.getAttribute("data-boss-custom-shiny"));
        if (bossCustomState.slots[idx]) {
          bossCustomState.slots[idx].shiny = Boolean(shEl.checked);
          renderBossCustomDiagPanel();
        }
      }
    });

    optBossCustomDiagEl.addEventListener("input", (e) => {
      const srch = e.target.closest("[data-boss-custom-search]");
      if (srch) {
        const idx = Number(srch.getAttribute("data-boss-custom-search"));
        if (idx >= 0 && idx < 6) {
          bossCustomState.searches[idx] = srch.value || "";
          const sel = optBossCustomDiagEl.querySelector(`[data-boss-custom-select="${idx}"]`);
          if (sel) {
            const effSrc = bossCustomState.source === "save" && importedSave ? "save" : "dex";
            const catalog = getBossCustomCatalog(effSrc);
            const q = bossCustomState.searches[idx].trim().toLowerCase();
            const filtered = q
              ? catalog.filter((c) => c.name.toLowerCase().includes(q) || String(c.id).includes(q) || c.label.toLowerCase().includes(q)).slice(0, 80)
              : catalog.slice(0, 120);
            const sl = bossCustomState.slots[idx];
            const selectedKey = sl ? sl.key : "";
            let optsHtml = `<option value="">— 选择槽位 #${idx + 1} 精灵 —</option>`;
            if (sl && !filtered.some((c) => c.key === selectedKey)) {
              optsHtml += `<option value="${esc(selectedKey)}" selected>${esc(sl.borrowed ? "[借入] " : "")}${esc(sl.name)}${sl.shiny ? " ★" : ""} Lv.${sl.level} R${sl.rank}</option>`;
            }
            for (const c of filtered) {
              optsHtml += `<option value="${esc(c.key)}" ${c.key === selectedKey ? "selected" : ""}>${esc(c.label)}</option>`;
            }
            sel.innerHTML = optsHtml;
          }
        }
      }
    });
  }
  const optCaveLootEl = document.getElementById("opt-cave-loot");
  const optCaveStartCompareEl = document.getElementById("opt-cave-start-compare");
  const optBestTeamEl = document.getElementById("opt-best-team");
  const optCaveCompareEl = document.getElementById("opt-cave-compare");
  const optTableHeadEl = document.getElementById("opt-table-head");
  const optTableBodyEl = document.getElementById("opt-table-body");
  const optEliteRefEl = document.getElementById("opt-elite-ref");
  const optFilterStripEl = document.querySelector(".opt-filter-strip");
  const bossPickerWrapEl = document.getElementById("boss-picker-wrap");
  const bossRegionTabsEl = document.getElementById("boss-region-tabs");
  const bossSpriteGridEl = document.getElementById("boss-sprite-grid");
  const bossScanPanelEl = document.getElementById("boss-scan-panel");
  const optNotesDetailsEl = document.getElementById("opt-notes-details");

  const bossScanState = {
    open: false,
    tier: 6,
    scope: "unowned",
    running: false,
    done: 0,
    total: 0,
    jobId: 0,
    timerId: null,
    results: [],
    lastKey: ""
  };

  function cancelBossBatchScan() {
    bossScanState.jobId++;
    if (bossScanState.timerId) {
      clearTimeout(bossScanState.timerId);
      bossScanState.timerId = null;
    }
    bossScanState.running = false;
  }

  function getBossScanTargets(tier, scope) {
    const base = tier === 5
      ? data.bossProfiles.filter((b) => Boolean(model.megaStats[b.id]) || b.hasElite !== false)
      : data.bossProfiles.slice();
    if (scope === "unowned" && importedSave) {
      const eMap = importedSave.eliteMap || {};
      return base.filter((b) => {
        if (tier === 6) return !(importedSave.ownedByVariant?.get(`${b.id}:1`) || eMap[b.id]?.cx?.caught);
        return Number(eMap[b.id]?.t || 0) < 5;
      });
    }
    return base;
  }

  function renderBossScanPanel() {
    if (!bossScanPanelEl) return;
    const show = activeOptMode === "boss" && bossScanState.open;
    bossScanPanelEl.hidden = !show;
    if (!show) return;

    const { poolMode, cacheKey } = bossScanOptions();
    if (bossScanState.lastKey && bossScanState.lastKey !== cacheKey) resetBossScan();
    const poolLbl = poolMode === "save" ? "我的存档" : "全图鉴满配";
    const tierLbl = bossScanState.tier === 6 ? "★ 异色抓取" : "精英 V";
    const targets = getBossScanTargets(bossScanState.tier, bossScanState.scope);
    const pct = bossScanState.total > 0 ? Math.min(100, Math.round((bossScanState.done / bossScanState.total) * 100)) : 0;

    const passList = bossScanState.results
      .filter((r) => r.winRate >= 85)
      .sort((a, b) => (b.winRate - a.winRate) || (a.avgTurns - b.avgTurns));
    const midList = bossScanState.results
      .filter((r) => r.winRate >= 40 && r.winRate < 85)
      .sort((a, b) => (b.winRate - a.winRate) || (a.avgTurns - b.avgTurns));
    const lowList = bossScanState.results
      .filter((r) => r.winRate < 40)
      .sort((a, b) => (b.winRate - a.winRate) || ((a.avgBossHpLeft ?? 1) - (b.avgBossHpLeft ?? 1)));

    const renderChip = (r, tone) => {
      const shortName = r.name.split(" (")[0];
      const hpNote = r.winRate === 0 && Number.isFinite(r.avgBossHpLeft) && r.avgBossHpLeft > 0
        ? ` · 剩${Math.min(100, Math.max(1, Math.round(r.avgBossHpLeft * 100)))}%`
        : ` · ${r.avgTurns.toFixed(1)}回`;
      return `<button type="button" class="boss-scan-chip ${tone}" data-scan-jump="${r.id}:${bossScanState.tier}" title="点击查看 ${esc(shortName)} ${tierLbl} 最优 6 人队">
        <img src="${getPokeSpriteUrl(r.id)}" alt="${esc(shortName)}" loading="lazy" data-img-err="dim" />
        <span>${esc(shortName)}</span>
        <span class="scan-wr">${r.winRate}%</span>
        <span style="color:var(--ink-soft);font-size:0.69rem;">${hpNote}</span>
      </button>`;
    };

    const bucketsHtml = bossScanState.results.length
      ? `<div class="boss-scan-buckets">
          <div class="boss-scan-bucket is-pass">
            <div class="boss-scan-bucket-head">
              <span>🟢 稳过可刷（胜率 ≥ 85%）</span>
              <span class="tag tag-teal">${passList.length} 只</span>
            </div>
            <div class="boss-scan-chips">${passList.length ? passList.map((r) => renderChip(r, "is-pass")).join("") : `<span style="font-size:0.75rem;color:var(--ink-soft);">暂无达到 ≥85% 胜率的目标</span>`}</div>
          </div>
          ${midList.length ? `<div class="boss-scan-bucket is-mid">
            <div class="boss-scan-bucket-head">
              <span>🟡 边缘冲刺（40% – 84% · 补口味/升阶可稳过）</span>
              <span class="tag tag-gold">${midList.length} 只</span>
            </div>
            <div class="boss-scan-chips">${midList.map((r) => renderChip(r, "is-mid")).join("")}</div>
          </div>` : ""}
          ${lowList.length ? `<div class="boss-scan-bucket">
            <div class="boss-scan-bucket-head">
              <span>🔴 暂打不过（&lt; 40% · 按首领剩余血量从低到高排序）</span>
              <span class="tag tag-red">${lowList.length} 只</span>
            </div>
            <div class="boss-scan-chips">${lowList.map((r) => renderChip(r, "is-low")).join("")}</div>
          </div>` : ""}
        </div>`
      : `<div style="font-size:0.78rem;color:var(--ink-muted);">
          点击「开始扫描」按实机战斗引擎批量测算 <strong>${targets.length}</strong> 只神兽在 <strong>${poolLbl}</strong> 下的 <strong>${tierLbl}</strong> 胜率，扫描结果会自动写入缓存，点击任意神兽即可秒开对应 6 人队。
        </div>`;

    bossScanPanelEl.innerHTML = `
      <div class="boss-scan-head">
        <div class="boss-scan-title">
          <span>⚡ 全神兽批量胜率体检</span>
          <span class="tag tag-cobalt">${poolLbl} · ${tierLbl}</span>
          ${bossScanState.results.length ? `<span class="tag tag-teal">稳过 ${passList.length} / ${bossScanState.results.length}</span>` : ""}
        </div>
        <div class="boss-scan-controls">
          <button type="button" class="cave-ctrl-btn ${bossScanState.tier === 6 ? "is-active" : ""}" data-scan-tier="6">★ 异色抓取</button>
          <button type="button" class="cave-ctrl-btn ${bossScanState.tier === 5 ? "is-active" : ""}" data-scan-tier="5">精英 V</button>
          ${importedSave ? `<button type="button" class="cave-ctrl-btn ${bossScanState.scope === "unowned" ? "is-active" : ""}" data-scan-scope="unowned">${bossScanState.tier === 6 ? "仅未出闪" : "仅未通 E5"}</button>` : ""}
          <button type="button" class="cave-ctrl-btn ${bossScanState.scope === "all" || !importedSave ? "is-active" : ""}" data-scan-scope="all">全部神兽 (${bossScanState.tier === 5 ? 68 : 75})</button>
          ${bossScanState.running
            ? `<button type="button" class="btn btn-secondary" style="min-height:30px;padding:3px 11px;font-size:0.75rem;" data-scan-stop="1">停止扫描</button>`
            : `<button type="button" class="btn btn-primary" style="min-height:30px;padding:3px 12px;font-size:0.75rem;" data-scan-start="1">${bossScanState.results.length ? "重新扫描" : `开始扫描 (${targets.length})`}</button>`}
        </div>
      </div>
      ${bossScanState.running ? `<div class="boss-scan-progress">
        <div class="boss-scan-prog-meta">
          <span>正在模拟实机对战… 已完成 ${bossScanState.done} / ${bossScanState.total}</span>
          <span>${pct}%</span>
        </div>
        <div class="boss-scan-prog-track"><div class="boss-scan-prog-fill" style="width:${pct}%"></div></div>
      </div>` : ""}
      ${bucketsHtml}
    `;
  }

  function bossScanOptions() {
    const poolMode = importedSave && normalizePoolMode(optPoolEl?.value) === "save" ? "save" : "live";
    const tier = bossScanState.tier === 5 ? 5 : 6;
    const scope = importedSave ? bossScanState.scope : "all";
    const night = Boolean(optNightEl && optNightEl.checked);
    const useStatusModel = Boolean(optStatusEl ? optStatusEl.checked : true);
    const tasteMult = !optTasteEl || optTasteEl.disabled ? 1 : Number(optTasteEl.value || 1);
    const saveSig = computeSaveSig();
    const cacheKey = `${poolMode}:${tier}:${scope}:${bossIncludeBusy ? 1 : 0}:${night ? 1 : 0}:${useStatusModel ? 1 : 0}:${tasteMult}:${saveSig}`;
    return { poolMode, tier, scope, night, useStatusModel, tasteMult, saveSig, cacheKey };
  }

  function startBossBatchScan(opts = {}) {
    cancelBossBatchScan();
    const { poolMode, tier, scope, night, useStatusModel, tasteMult, saveSig, cacheKey } = bossScanOptions();
    const scanCache = (window._bossScanCache ||= new Map());

    if (!opts.force && scanCache.has(cacheKey)) {
      bossScanState.results = scanCache.get(cacheKey).slice();
      bossScanState.done = bossScanState.results.length;
      bossScanState.total = bossScanState.results.length;
      bossScanState.lastKey = cacheKey;
      renderBossScanPanel();
      return;
    }

    const targets = getBossScanTargets(tier, scope);
    if (!targets.length) {
      bossScanState.results = [];
      bossScanState.done = 0;
      bossScanState.total = 0;
      bossScanState.lastKey = cacheKey;
      renderBossScanPanel();
      return;
    }

    const candidates = getCandidateRoster(
      poolMode,
      poolMode === "save" ? { includeBusy: bossIncludeBusy } : undefined
    );
    const arceusCandidates = poolMode === "save" && targets.some(b => baseSpeciesId(b.id) === 493)
      ? getCandidateRoster("save", { includeBusy: bossIncludeBusy, bossId: 493 }) : candidates;
    const toSpec = (mon) => {
      if (mon.fromSave) {
        return {
          id: mon.id,
          uid: mon.uid,
          level: mon.level || 100,
          rank: mon.rank || 0,
          shiny: Boolean(mon.shiny),
          shinyBonus: mon.shinyBonus,
          godStat: mon.godStat,
          taste: mon.saveTaste || null,
          ban: mon.ban || null,
          _busy: Boolean(mon.activity),
          _mon: mon
        };
      }
      const mainStat = (mon.base?.[1] || 0) >= (mon.base?.[3] || 0) ? "atk" : "spa";
      return {
        id: mon.id,
        level: mon.level || 100,
        rank: mon.rank || 0,
        shiny: Boolean(mon.shiny),
        shinyBonus: mon.shinyBonus,
        tastePct: Math.max(mon.buildTasteMult || 1, tasteMult) - 1,
        tasteStat: mainStat,
        _mon: mon
      };
    };

    const optCache = (window._bossOptCache ||= new Map());
    const bossLinkTo = poolMode === "save" ? importedSave?.link?.to : null;
    const busyTag = poolMode === "save" ? `:b${bossIncludeBusy ? 1 : 0}` : "";
    const jobId = ++bossScanState.jobId;
    bossScanState.running = true;
    bossScanState.done = 0;
    bossScanState.total = targets.length;
    bossScanState.results = [];
    bossScanState.lastKey = cacheKey;
    renderBossScanPanel();

    const evalOneBoss = (b) => {
      if (!window.POKECATCH_SIM_ENGINE?.optimizeBossSquad || !window.POKECATCH_SIM_ENGINE.hasBoss(b.id)) return null;
      const bossGenReg = { 1: "kanto", 2: "johto", 3: "hoenn", 4: "sinnoh", 5: "unova", 6: "kalos" }[b.gen || 1] || null;
      const roster = baseSpeciesId(b.id) === 493 ? arceusCandidates : candidates;
      const legalCands = bossLinkTo && bossGenReg
        ? roster.filter((m) => (bossLinkTo === bossGenReg) === (groupOfReg(m.reg) === bossLinkTo))
        : roster;
      if (!legalCands.length) return { id: b.id, name: b.name, winRate: 0, avgTurns: 0, avgBossHpLeft: 1 };
      const cacheTag = poolMode;
      const optKey = `${b.id}:${tier}:${cacheTag}:${legalCands.length}:${model.ELITE.LEGENDS}:${tasteMult}:${night ? 1 : 0}:${useStatusModel ? 1 : 0}:${saveSig}${busyTag}`;
      let res = optCache.get(optKey) || null;
      if (!res) {
        const specs = legalCands.map(toSpec);
        const optArgs = {
          maxLeg: model.ELITE.LEGENDS,
          night: night ? true : undefined,
          useStatus: useStatusModel,
          isLegal: (chosen, cand) => isLegalTeamMember(chosen.map((s) => s._mon), cand._mon, { isElite: true })
        };
        if (tier === 6 && (Boolean(model.megaStats[b.id]) || b.hasElite !== false)) {
          const e5Key = `${b.id}:5:${cacheTag}:${legalCands.length}:${model.ELITE.LEGENDS}:${tasteMult}:${night ? 1 : 0}:${useStatusModel ? 1 : 0}:${saveSig}${busyTag}`;
          const e5Hit = optCache.get(e5Key);
          if (e5Hit?.squad?.length) optArgs.extraSeeds = [e5Hit.squad];
        }
        res = window.POKECATCH_SIM_ENGINE.optimizeBossSquad(b.id, tier, specs, optArgs);
        if (res && res.squad?.length) {
          if (optCache.size > 320) optCache.clear();
          optCache.set(optKey, res);
        }
      }
      const sm = res?.sim;
      return {
        id: b.id,
        name: b.name,
        winRate: Math.round(sm?.winRate || 0),
        avgTurns: Number(sm?.avgTurns || 0),
        avgBossHpLeft: Number.isFinite(sm?.avgBossHpLeft) ? sm.avgBossHpLeft : 1
      };
    };

    if (opts.sync) {
      for (let i = 0; i < targets.length; i++) {
        const item = evalOneBoss(targets[i]);
        if (item) bossScanState.results.push(item);
        bossScanState.done = i + 1;
      }
      bossScanState.running = false;
      scanCache.set(cacheKey, bossScanState.results.slice());
      renderBossScanPanel();
      return;
    }

    let idx = 0;
    const step = () => {
      if (jobId !== bossScanState.jobId) return;
      const chunkEnd = Math.min(targets.length, idx + 2);
      for (; idx < chunkEnd; idx++) {
        const item = evalOneBoss(targets[idx]);
        if (item) bossScanState.results.push(item);
        bossScanState.done = idx + 1;
      }
      if (idx < targets.length) {
        renderBossScanPanel();
        bossScanState.timerId = setTimeout(step, 0);
      } else {
        bossScanState.running = false;
        bossScanState.timerId = null;
        scanCache.set(cacheKey, bossScanState.results.slice());
        renderBossScanPanel();
      }
    };
    bossScanState.timerId = setTimeout(step, 0);
  }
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
  let bossIncludeBusy = true;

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
    const isTrain = activeOptMode === "train";
    const showPicker = isBoss || isTrain;
    bossPickerWrapEl.hidden = !showPicker;
    if (bossScanPanelEl) renderBossScanPanel();
    if (optFilterStripEl) optFilterStripEl.hidden = showPicker;
    if (!showPicker) return;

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
    const busyToggleHtml = importedSave && (isTrain || curPool === "save")
      ? `<button type="button" class="boss-pool-pill boss-busy-pill ${bossIncludeBusy ? "is-active" : ""}" data-boss-busy-toggle="1" aria-pressed="${bossIncludeBusy}" title="切换是否纳入培育屋/地下洞窟中的精灵（含闪光神兽，各独立显示状态标签）">${bossIncludeBusy ? "含培育/挖矿" : "仅电脑闲置"}</button>`
      : "";
    let poolToggleHtml = "";
    if (isTrain) {
      const curPref = optTrainPrefEl?.value === "speed" ? "speed" : "save";
      poolToggleHtml = `<span class="boss-pool-toggle" role="group" aria-label="定向培养偏好切换">
        ${busyToggleHtml}
        <button type="button" class="boss-pool-pill ${curPref === "save" ? "is-active" : ""}" data-train-pref="save" aria-pressed="${curPref === "save"}" title="同胜率下优先换入宝石与等级缺口更小的成员">同胜率省资源</button>
        <button type="button" class="boss-pool-pill ${curPref === "speed" ? "is-active" : ""}" data-train-pref="speed" aria-pressed="${curPref === "speed"}" title="优先最高胜率与最短回合，不做大幅省资源妥协">极致回合数</button>
      </span>`;
    } else {
      const trainJumpHtml = importedSave
        ? `<button type="button" class="boss-pool-pill" data-train-jump="1" title="按当前神兽与难度直接规划存档已有精灵的升满培养方案">🎯 定向培养</button>`
        : "";
      poolToggleHtml = `<span class="boss-pool-toggle" role="group" aria-label="候选池切换">
        <button type="button" class="boss-pool-pill boss-scan-toggle ${bossScanState.open ? "is-active" : ""}" data-boss-scan-toggle="1" aria-expanded="${bossScanState.open}" title="批量扫描全部或未出闪神兽的精英 V / ★ 异色抓取胜率">⚡ 全神兽胜率扫描</button>
        ${trainJumpHtml}
        ${busyToggleHtml}
        <button type="button" class="boss-pool-pill ${curPool === "save" ? "is-active" : ""}" data-boss-pool="save" aria-pressed="${curPool === "save"}" title="使用我的存档最优解">存档最优</button>
        <button type="button" class="boss-pool-pill ${curPool === "live" ? "is-active" : ""}" data-boss-pool="live" aria-pressed="${curPool === "live"}" title="使用全图鉴满配最优解（Lv.100 R5 全异色 · 含闪光神兽 & Mega）">全图鉴 R5★</button>
      </span>`;
    }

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
        const ownsShiny = Boolean(importedSave?.ownedByVariant?.get(`${b.id}:1`));
        return `<button type="button" class="boss-chip ${active ? "is-active" : ""}${ownsShiny ? " has-shiny" : ""}" role="option" aria-selected="${active}" data-boss-pick="${b.id}" title="${esc(b.name)}${ownsShiny ? "（存档已拥有闪光）" : ""}">
          ${ownsShiny ? `<span class="boss-chip-shiny" title="存档已拥有闪光">★</span>` : ""}
          <img class="boss-chip-sprite" src="${sprite}" alt="${esc(shortName)}" loading="lazy" data-img-err="dim" />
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
      const isArceusId = baseSpeciesId(id) === 493;
      const c = isArceusId ? "supreme" : ["regular","uncommon","rare","legendary","supreme"][model.tiers[id] ?? model.tiers[baseSpeciesId(id)]];
      return c && id < 90000 ? {...pm,c} : pm;
    }
    const md = window.POKECATCH_EDISON_DATA?.monDex?.[id];
    const poolM = data.bossOptimizerPool?.find((m) => m.id === id);
    const simInfo = window.POKECATCH_SIM_ENGINE?.monInfo?.(id);
    const stats = md?.b || poolM?.base || simInfo?.b || null;
    const types = md?.t || poolM?.types || simInfo?.t || [];
    const tr = stats ? getTasteRec(stats) : null;
    const tierIdx = baseSpeciesId(id) === 493 ? 4 : (model.tiers?.[id] ?? model.tiers?.[baseSpeciesId(id)]);
    const rarFromTier = ["regular", "uncommon", "rare", "legendary", "supreme"][tierIdx];
    const simMoves = !poolM?.moves && simInfo ? buildSimMoves(id, 100) : null;
    const repMoves = poolM?.moves || simMoves || [];
    return {
      n: md?.n || poolM?.name || getMonName(id) || fallbackName || `#${id}`,
      g: "",
      t: types,
      s: stats,
      b: stats ? stats.reduce((a, c) => a + c, 0) : 0,
      c: rarFromTier === "supreme" ? "supreme" : (simInfo?.l ? "legendary" : (rarFromTier || md?.r || (poolM?.tier === "传说" ? "legendary" : "regular"))),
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
    const tpV2 = data.tastePriorityV2;
    if (tpV2) {
      const tpL = (tpV2.legend || []).find((x) => x.id === numId);
      const tpM = (tpV2.mega || []).find((x) => x.id === numId);
      const tpN = (tpV2.nonLegend || []).find((x) => x.id === numId);
      if (tpL) tasteRank = `传说口味 #${tpL.rank} (${tpL.tier}级)`;
      else if (tpM) tasteRank = `Mega口味 #${tpM.rank} (${tpM.tier}级)`;
      else if (tpN) tasteRank = `非传说口味 #${tpN.rank} (${tpN.tier}级)`;
    } else {
      const tpL = (EX.tastePriority?.legendTop || []).find((x) => x.id === numId);
      const tpN = (EX.tastePriority?.nonLegendTop || []).find((x) => x.id === numId);
      if (tpL) tasteRank = `传说口味 #${tpL.rank} (${tpL.tier}级)`;
      else if (tpN) tasteRank = `非传说口味 #${tpN.rank} (${tpN.tier}级)`;
    }

    const res = { bosses, caves, candies, blocs, worldBoss, leagues, typeRanks, tasteRank };
    _pokeJobCache.set(id, res);
    return res;
  }

  function renderRichPokeCard({ id, name, slotLabel, slotTone = "", badgeHtml = "", shiny = false, mon = null, fromSave = false, flavorOverride = "", subFlavorOverride = "", hateFlavorOverride = "", extraBannerHtml = "", reason = "", metaLeft = "", metaRight = "" }) {
    const pm = getPokeRichMeta(id, name);
    const dispName = name || pm.n;
    const dexNum = baseSpeciesId(id);
    const rarityLbl = RARITY_ZH[pm.c] || "";
    const typesHtml = (pm.t || []).map((t) => typePillHtml(t)).join(" ");
    const normalSpriteUrl = getPokeSpriteUrl(id, false);
    const spriteUrl = getPokeSpriteUrl(id, Boolean(shiny));
    const tr = pm.tr;
    const mainFlavor = flavorOverride || tr?.[1] || "";
    const subFlavor = subFlavorOverride || tr?.[2] || "";
    const hateFlavor = hateFlavorOverride || tr?.[3] || "";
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
    const spriteErrAttrs = shiny
      ? `data-img-err="fallback" data-fallback-src="${esc(normalSpriteUrl)}"`
      : `data-img-err="dim"`;

    return `
      <div class="opt-squad-card${shiny ? " is-shiny" : ""}">
        <div class="pk-card-top">
          <button type="button" class="pk-sprite-btn" data-qdex-id="${id}" title="点击查看 ${esc(dispName)} 种族值 / 技能 / 克制 / 就业深度解析">
            <span class="pk-slot-num ${slotTone}">${esc(slotLabel)}</span>
            <img class="pk-sprite-img" src="${spriteUrl}" alt="${esc(dispName)}" loading="lazy" ${spriteErrAttrs} />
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
        ${extraBannerHtml}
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
    let gemNote = "";
    try {
      const ownMaxR = own ? Math.min(5, Math.max(0, Number(own.maxRank) || 0)) : 0;
      const bFull = window.GuideModels.budget(id, 0, 5, importedSave?.underGems || {});
      const bRem = importedSave ? window.GuideModels.budget(id, ownMaxR, 5, importedSave.underGems || {}) : null;
      const tierName = ["普通", "罕见", "稀有", "传说", "至尊"][bFull.tier] || "常规";
      const gemTypesZh = (bFull.types || []).map((t) => typeNameMap[t] || t).join(" / ");
      const fullCost = bFull.price == null ? "不可碎片购买（晶洞/团本掉落）" : `R0→R5 共 15 颗 · ${bFull.price.toLocaleString("zh-CN")} 碎片`;
      const saveStock = bRem
        ? (ownMaxR >= 5
          ? ` ｜ 存档已达 R5（双系可用库存 ${bRem.have} 颗）`
          : ` ｜ 存档 R${ownMaxR}→R5 需 ${bRem.need} 颗 · 可用库存 ${bRem.have} 颗${bRem.missing > 0 ? `（缺 ${bRem.missing} 颗）` : "（已凑齐 ✓）"}`)
        : "";
      gemNote = `<p class="region-summary"><strong>升阶用石：</strong>${esc(tierName)}品质 · 消耗 <strong>${esc(gemTypesZh)}系</strong>宝石（双系通用）· ${esc(fullCost)}${esc(saveStock)}</p>`;
    } catch (_) {}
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
        <div class="qdex-sprite-lg"><img src="${getPokeSpriteUrl(id, Boolean(ownShiny && !ownNormal))}" alt="${esc(pm.n)}" data-img-err="dim" /></div>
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
        ${gemNote}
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
      if (mode === "cave") {
        const caveKeyToId = {
          dark: "shadowy", shadowed: "shadowy", galleries: "tunnels", molten: "volcanic",
          flooded: "flooded", volcanic: "volcanic", crystal: "crystal",
          shadowy: "shadowy", ancient: "ancient", tunnels: "tunnels",
          lush: "lush", industrial: "industrial", frozen: "frozen",
          ossuary: "ossuary", hideout: "hideout", meteor: "meteor"
        };
        const resolvedCave = target ? (caveKeyToId[target] || target) : null;
        switchWorkspace("cave", resolvedCave);
        return;
      }
      activeOptMode = mode;
      lastNonCaveOptMode = mode;
      syncOptModeButtons();
      populateOptTargets();
      if (target && optTargetEl) {
        optTargetEl.value = target;
      }
      if (mode === "boss" && tier !== undefined && optBossTierEl) {
        const opt6 = optBossTierEl.querySelector?.('option[value="6"]');
        if (opt6 && Number(tier) === 6) {
          opt6.hidden = false;
          opt6.disabled = false;
        }
        optBossTierEl.value = String(tier);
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
    { id: "tunnels", name: "隧道 Tunnels (敌方: 一般/虫/飞)", enemyTypes: ["normal", "bug", "flying"] },
    { id: "lush", name: "繁茂 Lush (敌方: 草/虫/妖精)", enemyTypes: ["grass", "bug", "fairy"] },
    { id: "industrial", name: "工业 Industrial (敌方: 电/钢/毒)", enemyTypes: ["electric", "steel", "poison"] },
    { id: "frozen", name: "冰封 Frozen (敌方: 冰/水/飞)", enemyTypes: ["ice", "water", "flying"] },
    { id: "ossuary", name: "骸骨 Ossuary (敌方: 幽/地/岩)", enemyTypes: ["ghost", "ground", "rock"] },
    { id: "hideout", name: "巢穴 Hideout (敌方: 格斗/恶/一般)", enemyTypes: ["fighting", "dark", "normal"] },
    { id: "meteor", name: "陨石 Meteor (敌方: 龙/火/超)", enemyTypes: ["dragon", "fire", "psychic"] }
  ];

  const CAVE_LIVE_BAYS_ID = "live_bays";
  const CAVE_AUTO_BATCH_ID = "auto_batch";
  const CAVE_CUSTOM_SIM_ID = "custom_sim";
  const CAVE_ALL_THEMES = caveThemeTargets.map((c) => c.id);
  const CAVE_HARD_THEMES = new Set(["shadowy", "ancient"]);
  const CAVE_THEME_SHORT = {
    flooded: "水淹",
    volcanic: "火山",
    crystal: "水晶",
    shadowy: "幽暗",
    ancient: "古迹",
    tunnels: "隧道",
    lush: "繁茂",
    industrial: "工业",
    frozen: "冰封",
    ossuary: "骸骨",
    hideout: "巢穴",
    meteor: "陨石"
  };
  const CAVE_BATCH_OBJECTIVES = [
    { id: "floor", label: "最高层数优先", short: "最高层数", desc: "优先拉高整批到达层数，高阶晶洞与碎片随层数自然放大" },
    { id: "balanced", label: "综合潜力最高", short: "综合潜力", desc: "平衡碎片等值(45%) · 推进层数(35%) · 效率(20%)" },
    { id: "loot", label: "单批总奖励最高", short: "单批总奖励", desc: "最大化整批预计带回总等效碎片与金币" },
    { id: "sph", label: "碎片/小时最高", short: "碎片/小时", desc: "最大化整批每小时总碎片产出效率" }
  ];
  const CUSTOM_TASTE_OPTIONS = [
    { id: "", label: "无口味 (+0%)", short: "无口味" },
    { id: "atk", label: "辣 · 物攻 +20%", short: "辣+20%" },
    { id: "spa", label: "涩 · 特攻 +20%", short: "涩+20%" },
    { id: "def", label: "酸 · 物防 +20%", short: "酸+20%" },
    { id: "spd", label: "苦 · 特防 +20%", short: "苦+20%" },
    { id: "spe", label: "甜 · 速度 +20%", short: "甜+20%" }
  ];
  const TASTE_STAT_CN_SHORT = { atk: "辣", spa: "涩", def: "酸", spd: "苦", spe: "甜" };
  let caveBatchSquadMode = "auto";
  let caveBatchObjective = "floor";
  let caveBatchAllowedThemes = [...CAVE_ALL_THEMES];
  let caveBatchAllowDupThemes = Boolean(window.POKECATCH_SIM_ENGINE?.UG_ALLOW_DUP_THEMES ?? false);
  let caveBatchExcludeUsedToday = true;
  let caveBatchLootView = "batch";
  let caveLivePreviewNext = false;
  let caveLiveInspectBay = null;
  let caveLiveLootView = "idle";
  let caveCustomTheme = "flooded";
  let caveCustomSource = "auto";
  let caveCustomRuns = 50;
  let caveCustomCompareOpt = true;
  let caveCustomSlots = [];
  let caveCustomSlotQueries = ["", "", ""];
  let caveCustomUserEdited = false;

  // Underground Web Worker async coordination (active ONLY when real Worker is supported & non-file://)
  let ugWorkerEpoch = 0;
  let ugRenderSeq = 0;

  function canUseUgWorker() {
    const w = window.POKECATCH_UG_WORKER;
    return Boolean(
      w &&
      typeof w.isWorkerSupported === "function" &&
      w.isWorkerSupported() &&
      typeof w.optimizeBatchAsync === "function"
    );
  }

  function invalidateAllCaveCaches(opts) {
    ugWorkerEpoch++;
    ugRenderSeq++;
    window._caveMultiCache?.clear();
    window._caveBatchCache?.clear();
    window._caveLiveBaysCache?.clear();
    window._caveCustomOptRefCache?.clear();
    if (opts?.includeLive) {
      window._caveLiveCache?.clear();
    }
    window.POKECATCH_UG_WORKER?.clearCache();
  }

  function clearCavePendingVisuals() {
    if (optCaveMultiSquadEl) optCaveMultiSquadEl.style.opacity = "";
    if (optBestTeamEl) optBestTeamEl.style.opacity = "";
  }

  function renderCaveComputingState(title, subtitle, preserveExisting) {
    const banner = `<div class="cave-worker-pending" role="status" aria-live="polite" style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:var(--radius-sm);border:1px solid var(--border-strong);background:var(--bg-subtle);color:var(--ink);margin-bottom:10px;">
      <span class="tag tag-cobalt">⏳ 后台求解中…</span>
      <span style="font-size:0.86rem;"><strong>${esc(title)}</strong>${subtitle ? ` <span style="color:var(--ink-soft);">· ${esc(subtitle)}</span>` : ""}</span>
    </div>`;
    if (preserveExisting && optSummaryEl && optSummaryEl.innerHTML.trim()) {
      const prev = optSummaryEl.innerHTML.replace(/<div class="cave-worker-pending"[\s\S]*?<\/div>\s*/g, "");
      optSummaryEl.innerHTML = banner + prev;
      if (optCaveMultiSquadEl) optCaveMultiSquadEl.style.opacity = "0.62";
      if (optBestTeamEl) optBestTeamEl.style.opacity = "0.62";
    } else {
      if (optSummaryEl) optSummaryEl.innerHTML = banner;
      if (optCaveMultiSquadEl) {
        optCaveMultiSquadEl.hidden = false;
        optCaveMultiSquadEl.style.opacity = "1";
        optCaveMultiSquadEl.innerHTML = `<div class="empty-state" style="grid-column:1 / -1;">正在独立后台线程计算最优地下洞窟阵容（可随时切换参数，旧任务自动取消）…</div>`;
      }
      if (optCaveLootEl) { optCaveLootEl.hidden = true; optCaveLootEl.innerHTML = ""; }
      if (optCaveStartCompareEl) { optCaveStartCompareEl.hidden = true; optCaveStartCompareEl.innerHTML = ""; }
      if (optBestTeamEl) { optBestTeamEl.style.opacity = "1"; optBestTeamEl.innerHTML = ""; }
      if (optTableBodyEl) optTableBodyEl.innerHTML = "";
    }
  }
  let caveDisplayedSquad = null;
  let _customDexCatalogCache = null;

  function formatSaveTasteShort(taste) {
    if (!taste || typeof taste !== "object") return "无口味";
    const parts = [];
    for (const statKey of ["atk", "spa", "def", "spd", "spe"]) {
      const m = getSaveTasteStatMult(taste, statKey);
      const pct = Math.round((m - 1) * 100);
      if (pct > 0) parts.push(`${TASTE_STAT_CN_SHORT[statKey]}+${pct}%`);
      else if (pct < 0) parts.push(`厌${TASTE_STAT_CN_SHORT[statKey]}${pct}%`);
    }
    return parts.length ? parts.join(" / ") : "无口味";
  }

  function dominantTasteStatFromSave(taste) {
    if (!taste || typeof taste !== "object") return "";
    let bestStat = "";
    let bestLv = 0;
    for (const statKey of ["atk", "spa", "def", "spd", "spe"]) {
      const lv = Number(taste.up?.[statKey] || 0);
      if (lv > bestLv) {
        bestLv = lv;
        bestStat = statKey;
      }
    }
    return bestStat;
  }

  function defaultTasteStatForId(id) {
    const info = window.POKECATCH_SIM_ENGINE?.monInfo?.(Number(id));
    const b = info?.b || getPokeRichMeta(Number(id))?.s;
    if (Array.isArray(b) && b.length >= 4) {
      return (Number(b[1]) || 0) >= (Number(b[3]) || 0) ? "atk" : "spa";
    }
    return "atk";
  }

  function createEmptyCustomSlot() {
    return {
      empty: true,
      id: null,
      uid: null,
      instanceKey: null,
      level: 100,
      rank: 5,
      shiny: false,
      shinyBonus: 0,
      tasteStat: "",
      tastePct: 0,
      saveTaste: null,
      ban: null,
      fromSave: false,
      saveActivity: "",
      saveActivityTheme: "",
      saveUsedToday: false
    };
  }

  function createCustomDexSlot(id, overrides = {}) {
    const numId = Number(id);
    if (!Number.isInteger(numId) || !window.POKECATCH_SIM_ENGINE?.hasMon?.(numId)) {
      return createEmptyCustomSlot();
    }
    const allowSh = canMonBeShiny(numId);
    const level = Math.max(1, Math.min(100, Math.round(Number(overrides.level ?? 100) || 100)));
    const rank = Math.max(0, Math.min(5, Math.round(Number(overrides.rank ?? 5))));
    const shiny = allowSh ? (overrides.shiny !== undefined ? Boolean(overrides.shiny) : true) : false;
    const rawSb = overrides.shinyBonus !== undefined ? Number(overrides.shinyBonus) : (shiny ? 0.20 : 0);
    const shinyBonus = shiny ? (rawSb >= 0.15 ? 0.20 : rawSb >= 0.05 ? 0.10 : 0) : 0;
    const tasteStat = overrides.tasteStat !== undefined ? String(overrides.tasteStat || "") : defaultTasteStatForId(numId);
    const tastePct = tasteStat ? (overrides.tastePct !== undefined ? Number(overrides.tastePct) : 0.20) : 0;
    return {
      empty: false,
      id: numId,
      uid: null,
      instanceKey: null,
      level,
      rank,
      shiny,
      shinyBonus,
      tasteStat,
      tastePct,
      saveTaste: null,
      ban: null,
      fromSave: false,
      saveActivity: "",
      saveActivityTheme: "",
      saveUsedToday: false
    };
  }

  function createCustomSaveSlot(saveMon, usedTodaySet) {
    if (!saveMon || !saveMon.id) return createEmptyCustomSlot();
    const numId = Number(saveMon.id);
    if (!window.POKECATCH_SIM_ENGINE?.hasMon?.(numId)) return createEmptyCustomSlot();
    const shiny = Boolean(saveMon.shiny) && canMonBeShiny(numId);
    const shinyBonus = shiny ? Number(saveMon.shinyBonus || 0) : 0;
    const saveTaste = saveMon.taste || saveMon.saveTaste || null;
    const domStat = dominantTasteStatFromSave(saveTaste);
    const uid = saveMon.uid ? String(saveMon.uid) : null;
    const instanceKey = saveMon.instanceKey || (uid ? `uid:${uid}` : `id:${numId}:${shiny ? 1 : 0}`);
    return {
      empty: false,
      id: numId,
      uid,
      instanceKey,
      level: Math.max(1, Math.min(100, Math.round(Number(saveMon.level || 1)))),
      rank: Math.max(0, Math.min(5, Math.round(Number(saveMon.rank || 0)))),
      shiny,
      shinyBonus,
      tasteStat: domStat,
      tastePct: domStat ? 0.20 : 0,
      saveTaste,
      godStat: saveMon.godStat,
      ban: saveMon.ban || null,
      fromSave: true,
      saveActivity: saveMon.activity || "",
      saveActivityTheme: saveMon.activityTheme || "",
      saveUsedToday: Boolean(uid && usedTodaySet?.has(uid))
    };
  }

  function getCustomDexCatalog() {
    if (_customDexCatalogCache) return _customDexCatalogCache;
    const SIM = window.POKECATCH_SIM_ENGINE;
    const baseList = getFullLiveRoster({ viableOnly: false }).map((m) => {
      const bst = (m.base || []).reduce((a, b) => a + (Number(b) || 0), 0);
      const isLeg = m.tier === "传说";
      const isMega = m.tier === "Mega" || Boolean(model.megaStats?.[m.id]);
      const typeZh = (m.types || []).map((t) => typeNameMap[t] || t).join("/");
      const baseId = baseSpeciesId(m.id);
      return {
        val: String(m.id),
        id: m.id,
        baseId,
        name: m.name,
        types: m.types || ["normal"],
        typeZh,
        tier: m.tier || "常规",
        bst,
        isLeg,
        isMega,
        searchKey: `${m.name} #${m.id} ${m.id} ${baseId} ${typeZh} ${(m.types || []).join(" ")} ${m.tier || ""}`.toLowerCase()
      };
    });
    const seen = new Set(baseList.map((x) => x.id));
    for (const id of [90125, 90225]) {
      if (!SIM?.hasMon?.(id) || seen.has(id)) continue;
      const info = SIM.monInfo?.(id);
      const nm = getMonName(id);
      const types = info?.t || ["electric"];
      const typeZh = types.map((t) => typeNameMap[t] || t).join("/");
      const bst = (info?.b || [35, 55, 40, 50, 50, 90]).reduce((a, b) => a + (Number(b) || 0), 0);
      baseList.push({
        val: String(id),
        id,
        baseId: 25,
        name: nm,
        types,
        typeZh,
        tier: "限定",
        bst,
        isLeg: false,
        isMega: false,
        searchKey: `${nm} #${id} ${id} 25 ${typeZh} ${types.join(" ")} 限定`.toLowerCase()
      });
    }
    baseList.sort((a, b) => {
      const sa = a.bst + (a.isLeg ? 140 : 0) + (a.isMega ? 110 : 0);
      const sb = b.bst + (b.isLeg ? 140 : 0) + (b.isMega ? 110 : 0);
      return (sb - sa) || (a.id - b.id);
    });
    _customDexCatalogCache = baseList;
    return _customDexCatalogCache;
  }

  function getAllSaveCustomInstances(usedTodaySet) {
    if (!importedSave || !Array.isArray(importedSave.mons)) return [];
    const SIM = window.POKECATCH_SIM_ENGINE;
    const list = [];
    importedSave.mons.forEach((rawMon, idx) => {
      if (!rawMon || !rawMon.id) return;
      const id = Number(rawMon.id);
      if (!SIM?.hasMon?.(id)) return;
      const info = SIM.monInfo?.(id);
      const level = Math.max(1, Math.min(100, Math.round(Number(rawMon.level || 1))));
      const rank = Math.max(0, Math.min(5, Math.round(Number(rawMon.rank || 0))));
      const shiny = Boolean(rawMon.shiny) && canMonBeShiny(id);
      const shinyBonus = shiny ? Number(rawMon.shinyBonus || 0) : 0;
      const uid = rawMon.uid ? String(rawMon.uid) : null;
      const instanceKey = uid ? `uid:${uid}` : `idx:${idx}`;
      const name = getMonName(id);
      const types = info?.t || ["normal"];
      const typeZh = types.map((t) => typeNameMap[t] || t).join("/");
      const bst = (info?.b || []).reduce((a, b) => a + (Number(b) || 0), 0);
      const activity = rawMon.activity || "";
      const activityTheme = rawMon.activityTheme || "";
      const usedToday = Boolean(uid && usedTodaySet?.has(uid));
      const tasteShort = formatSaveTasteShort(rawMon.taste || null);
      const busyParts = [];
      if (activity === "underground") busyParts.push(`⛏️挖矿中·${CAVE_THEME_SHORT[normalizeCaveThemeKey(activityTheme)] || "洞窟"}`);
      else if (activity === "pension") busyParts.push("🥚培育中");
      else if (activity === "trade") busyParts.push("🔄交易中");
      if (usedToday) busyParts.push("今日已派");
      const busyTag = busyParts.length ? ` [${busyParts.join("/")}]` : "";
      const label = `${name}${shiny ? " ★" : ""} · Lv.${level} R${rank}${tasteShort !== "无口味" ? ` · ${tasteShort}` : ""}${busyTag}`;
      const baseId = baseSpeciesId(id);
      list.push({
        val: instanceKey,
        instanceKey,
        uid,
        id,
        baseId,
        name,
        types,
        typeZh,
        level,
        rank,
        shiny,
        shinyBonus,
        taste: rawMon.taste || null,
        tasteShort,
        ban: rawMon.ban || null,
        activity,
        activityTheme,
        usedToday,
        busyParts,
        label,
        bst,
        rawMon,
        searchKey: `${name} #${id} ${id} ${baseId} ${typeZh} ${types.join(" ")} ${shiny ? "闪光 ★ shiny" : "普通"} r${rank} lv${level} ${tasteShort} ${busyParts.join(" ")}`.toLowerCase()
      });
    });
    const powerOf = (m) => (m.level >= 100 ? 1e8 : 0) + m.rank * 1e6 + m.level * 5e3 + (m.shiny ? 2000 : 0) + m.bst;
    list.sort((a, b) => (powerOf(b) - powerOf(a)) || (a.id - b.id));
    return list;
  }

  function filterCustomPickerItems(items, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return items;
    const tokens = q.split(/\s+/).filter(Boolean);
    return items.filter((it) => tokens.every((tk) => it.searchKey.includes(tk)));
  }

  function buildCustomPickerOptionsAndPicks(slotIdx, slot, effectiveSource, poolItems, query) {
    const isSave = effectiveSource === "save";
    const curVal = (!slot || slot.empty || !slot.id)
      ? ""
      : (isSave ? (slot.instanceKey || (slot.uid ? `uid:${slot.uid}` : "")) : String(slot.id));
    const trimmedQ = String(query || "").trim();
    const filtered = filterCustomPickerItems(poolItems, trimmedQ);
    const limited = filtered.slice(0, 160);
    const hasCur = Boolean(curVal && limited.some((it) => it.val === curVal));
    const pinnedCur = (!hasCur && curVal) ? poolItems.find((it) => it.val === curVal) : null;

    const fmtOptLabel = (it) => (
      isSave
        ? it.label
        : `#${String(it.baseId).padStart(3, "0")} ${it.name}（${it.typeZh}${it.isLeg ? " · 传说" : it.isMega ? " · Mega" : ""}）`
    );

    const optLines = [`<option value=""${!curVal ? " selected" : ""}>— 空槽位（不选）—</option>`];
    if (pinnedCur) {
      optLines.push(`<option value="${esc(pinnedCur.val)}" selected>${esc(fmtOptLabel(pinnedCur))}</option>`);
    }
    for (let i = 0; i < limited.length; i++) {
      const it = limited[i];
      optLines.push(`<option value="${esc(it.val)}"${it.val === curVal ? " selected" : ""}>${esc(fmtOptLabel(it))}</option>`);
    }
    if (filtered.length > limited.length) {
      optLines.push(`<option value="" disabled>… 还有 ${filtered.length - limited.length} 项，请输入关键字缩小范围</option>`);
    }

    let picksHtml = "";
    if (trimmedQ) {
      if (filtered.length) {
        picksHtml = filtered.slice(0, 6).map((it) => {
          const isSh = isSave ? Boolean(it.shiny) : false;
          const sprUrl = getPokeSpriteUrl(it.id, isSh);
          const normUrl = getPokeSpriteUrl(it.id, false);
          const errAttrs = isSh
            ? `data-img-err="fallback" data-fallback-src="${esc(normUrl)}"`
            : `data-img-err="dim"`;
          const meta = isSave ? `Lv.${it.level} R${it.rank}${it.busyParts.length ? ` · ${it.busyParts[0]}` : ""}` : it.typeZh;
          return `<button type="button" class="cave-slot-pick-chip" data-cave-custom-pick-slot="${slotIdx}" data-cave-custom-pick-val="${esc(it.val)}">
            <img src="${sprUrl}" alt="${esc(it.name)}" loading="lazy" ${errAttrs} />
            <span>${esc(it.name)}${isSh ? " ★" : ""}</span>
            <span class="cave-nextwave-lv">${esc(meta)}</span>
          </button>`;
        }).join("");
      } else {
        picksHtml = `<span class="cave-ctrl-hint">无匹配宝可梦，试试输入中文名 / 编号 / 属性</span>`;
      }
    }

    return {
      optionsHtml: optLines.join(""),
      picksHtml,
      matchCount: filtered.length
    };
  }

  function resolveCustomSource(isSavePool) {
    if (!importedSave) return "dex";
    if (caveCustomSource === "save") return "save";
    if (caveCustomSource === "dex") return "dex";
    return isSavePool ? "save" : "dex";
  }

  function customSlotToUgSpec(slot, effectiveSource) {
    if (!slot || slot.empty || !slot.id) return null;
    const id = Number(slot.id);
    const allowSh = canMonBeShiny(id);
    const shiny = allowSh && Boolean(slot.shiny);
    const shinyBonus = shiny ? Number(slot.shinyBonus || 0) : 0;
    if (effectiveSource === "save" && slot.fromSave) {
      return {
        id,
        uid: slot.uid || null,
        _instanceKey: slot.instanceKey || (slot.uid ? `uid:${slot.uid}` : null),
        level: slot.level || 100,
        rank: slot.rank || 0,
        shiny,
        shinyBonus,
        godStat: slot.godStat,
        taste: slot.saveTaste || null,
        ban: slot.ban || null
      };
    }
    return {
      id,
      level: slot.level || 100,
      rank: slot.rank || 0,
      shiny,
      shinyBonus,
      taste: null,
      tasteStat: slot.tasteStat || null,
      tastePct: slot.tasteStat ? (slot.tastePct || 0.20) : 0
    };
  }

  function loadSquadIntoCustomSim(payload) {
    if (!payload || !Array.isArray(payload.specs) || !payload.specs.length) return;
    const normTheme = normalizeCaveThemeKey(payload.theme) || "flooded";
    if (CAVE_ALL_THEMES.includes(normTheme)) caveCustomTheme = normTheme;
    const useSave = Boolean(payload.fromSave && importedSave);
    caveCustomSource = useSave ? "save" : "dex";
    const todayParis = getParisSchedule().date;
    const sameUnderDay = Boolean(importedSave && todayParis && importedSave.underDay === todayParis);
    const usedTodaySet = new Set(sameUnderDay ? (importedSave.underUsed || []) : []);
    const savePool = useSave ? getAllSaveCustomInstances(usedTodaySet) : [];
    const nextSlots = [createEmptyCustomSlot(), createEmptyCustomSlot(), createEmptyCustomSlot()];
    payload.specs.slice(0, 3).forEach((sp, idx) => {
      if (!sp || !sp.id) return;
      if (useSave) {
        const hit =
          (sp.uid && savePool.find((x) => x.uid === String(sp.uid))) ||
          (sp._instanceKey && savePool.find((x) => x.instanceKey === sp._instanceKey)) ||
          savePool.find((x) => x.id === Number(sp.id) && x.shiny === Boolean(sp.shiny) && x.rank === Number(sp.rank || 0)) ||
          savePool.find((x) => x.id === Number(sp.id) && x.shiny === Boolean(sp.shiny)) ||
          savePool.find((x) => x.id === Number(sp.id));
        if (hit) {
          nextSlots[idx] = createCustomSaveSlot({ ...hit.rawMon, instanceKey: hit.instanceKey, shinyBonus: hit.shinyBonus }, usedTodaySet);
          return;
        }
      }
      const domStat = sp.taste ? dominantTasteStatFromSave(sp.taste) : (sp.tasteStat || defaultTasteStatForId(sp.id));
      nextSlots[idx] = createCustomDexSlot(sp.id, {
        level: sp.level ?? 100,
        rank: sp.rank ?? 5,
        shiny: sp.shiny !== undefined ? Boolean(sp.shiny) : canMonBeShiny(sp.id),
        shinyBonus: sp.shinyBonus !== undefined ? Number(sp.shinyBonus) : (sp.shiny ? 0.20 : 0),
        tasteStat: domStat,
        tastePct: domStat ? (sp.tastePct ?? 0.20) : 0
      });
    });
    caveCustomSlots = nextSlots;
    caveCustomSlotQueries = ["", "", ""];
    caveCustomUserEdited = true;
    if (optTargetEl) optTargetEl.value = CAVE_CUSTOM_SIM_ID;
    renderOptimizer();
    showToast(`已载入【${CAVE_THEME_SHORT[caveCustomTheme] || caveCustomTheme}】3人队至自选预测，可自由微调`);
  }

  function saveHasLiveBays(sv) {
    return Boolean(
      sv &&
      ((sv.underNext && Object.keys(sv.underNext).length > 0) ||
        (Array.isArray(sv.underActiveSlots) && sv.underActiveSlots.length > 0))
    );
  }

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

  // v0.6.422 实机核心规则常量（与 model-data.js 对齐，统一驱动全站 UI 与计算逻辑）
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
    const isBossLike = activeOptMode === "boss" || activeOptMode === "train";
    const prevTarget = optTargetEl ? optTargetEl.value : "";
    if (optBossTierEl) {
      optBossTierEl.hidden = !isBossLike && activeOptMode !== "league";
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
      } else if (isBossLike && window._bossTierHtmlBackup) {
        const curV = optBossTierEl.value;
        optBossTierEl.innerHTML = window._bossTierHtmlBackup;
        if (curV !== "") optBossTierEl.value = curV;
      }
    }
    if (optTrainPrefEl) {
      optTrainPrefEl.hidden = activeOptMode !== "train";
    }
    if (optCaveFromEl) {
      optCaveFromEl.hidden = activeOptMode !== "cave";
    }
    const EXTRA = window.POKECATCH_EDISON_EXTRA || null;
    if (isBossLike) {
      optTargetEl.innerHTML = renderBossOptGroups("id");
      if (prevTarget && data.bossProfiles.some((b) => String(b.id) === String(prevTarget))) {
        optTargetEl.value = String(prevTarget);
      }
    } else if (activeOptMode === "cave") {
      const hasLiveBays = normalizePoolMode(optPoolEl?.value) === "save" && saveHasLiveBays(importedSave);
      optTargetEl.innerHTML =
        `<option value="${CAVE_LIVE_BAYS_ID}"${hasLiveBays ? " selected" : ""}>📡 实机槽位实况续配（同步存档槽位）</option>` +
        `<option value="${CAVE_AUTO_BATCH_ID}"${hasLiveBays ? "" : " selected"}>🎯 自由跨主题联排（跨主题最优联排）</option>` +
        `<option value="${CAVE_CUSTOM_SIM_ID}">🔬 自选配队预测（实机模型）</option>` +
        caveThemeTargets.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
      optTargetEl.value = hasLiveBays ? CAVE_LIVE_BAYS_ID : CAVE_AUTO_BATCH_ID;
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

  // 跨模块通用底层规则：实机 v0.6.422 合法配队校验、区域链接分组与统一成本公式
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
    return ![90125, 90225].includes(Number(id));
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

  function getCandidateRoster(poolMode, opts) {
    const mode = normalizePoolMode(poolMode);
    if (mode !== "save") {
      return getFullLiveRoster({ viableOnly: true });
    }
    if (!importedSave || !Array.isArray(importedSave.mons)) return [];
    const includeBusy = opts?.includeBusy !== false;
    const SIM = window.POKECATCH_SIM_ENGINE || null;
    const rosterById = new Map();
    for (const mon of data.optimizerRoster) {
      if (!rosterById.has(mon.id)) rosterById.set(mon.id, mon);
    }
    const monDex = window.POKECATCH_EDISON_DATA?.monDex || {};
    const tasteSum = (m) => (m?.taste?.up ? Object.values(m.taste.up).reduce((s, v) => s + (Number(v) || 0), 0) : 0);
    const idleBonus = (m) => (!m.activity ? 200 : m.activity === "pension" ? 100 : 0);
    const scoreRaw = (m) =>
      (m.rank || 0) * 1e7 +
      (m.level || 0) * 1e4 +
      Math.round((m.shinyBonus || 0) * 1e3) +
      tasteSum(m) * 10 +
      idleBonus(m) +
      (m.shiny ? 5 : 0);
    // Keep best normal copy AND best shiny copy per exact species id (including pension/underground when includeBusy is enabled; trade is always excluded)
    const bestByVariant = new Map();
    for (const rawMon of rosterForBoss(importedSave.mons, opts?.bossId)) {
      if (!rawMon || !rawMon.id) continue;
      if (rawMon.activity === "trade") continue;
      if (!includeBusy && rawMon.activity) continue;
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
        list.push({ ...rMon, tier, moves, level, shinyBonus, shiny, rank, saveTaste, godStat: rawMon.godStat, ban: rawMon.ban || null, uid: rawMon.uid, borrowed: isBorrowedMon(rawMon), reg: rawMon.reg, activity: rawMon.activity, activityTheme: rawMon.activityTheme, fromSave: true });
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
        godStat: rawMon.godStat,
        ban: rawMon.ban || null,
        uid: rawMon.uid,
        borrowed: isBorrowedMon(rawMon),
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
          godStat: rawMon.godStat,
          ban: rawMon.ban || null,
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
        godStat: rawMon.godStat,
        ban: rawMon.ban || null,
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
  for (const input of [candyDay, candyCamp, candyCap, optTrainPrefEl]) {
    if (input) input.addEventListener("change", renderOptimizer);
  }

  function renderOptimizer() {
    const myRenderSeq = ++ugRenderSeq;
    clearCavePendingVisuals();
    syncOptimizerWorkspaceChrome(activeOptMode === "cave");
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
    if (optTasteEl) optTasteEl.disabled = shield || (poolMode === "save" && ["candy","world","bloc","league","cave","train"].includes(activeOptMode));
    if (document.getElementById("mode-note")) window.GuideModels.modeNote(activeOptMode, importedSave);
    setOptBottomNotes("");
    const isBossOrTrain = activeOptMode === "boss" || activeOptMode === "train";
    if (optFilterStripEl) optFilterStripEl.hidden = isBossOrTrain;
    if (bossPickerWrapEl) {
      if (isBossOrTrain) renderBossPicker(true);
      else bossPickerWrapEl.hidden = true;
    }
    if (optCaveControlsEl && activeOptMode !== "cave") {
      optCaveControlsEl.hidden = true;
      optCaveControlsEl.innerHTML = "";
    }
    if (optCaveMultiSquadEl && activeOptMode !== "cave") {
      optCaveMultiSquadEl.hidden = true;
      optCaveMultiSquadEl.innerHTML = "";
    }
    if (optCaveCustomDiagEl && activeOptMode !== "cave") {
      optCaveCustomDiagEl.hidden = true;
      optCaveCustomDiagEl.innerHTML = "";
    }
    if (optBossCustomDiagEl && activeOptMode !== "boss" && activeOptMode !== "mega") {
      optBossCustomDiagEl.hidden = true;
      optBossCustomDiagEl.innerHTML = "";
    }
    if (optCaveLootEl && activeOptMode !== "cave") {
      optCaveLootEl.hidden = true;
      optCaveLootEl.innerHTML = "";
    }
    if (optCaveStartCompareEl && activeOptMode !== "cave") {
      optCaveStartCompareEl.hidden = true;
      optCaveStartCompareEl.innerHTML = "";
    }
    if (optCaveCompareEl && activeOptMode !== "cave") {
      optCaveCompareEl.hidden = true;
      optCaveCompareEl.innerHTML = "";
    }
    const poolLabel = poolMode === "save" ? "我的存档最优解" : "全图鉴满配（Lv.100 R5 ★）";
    const night = optNightEl.checked;
    const tasteMult = !optTasteEl || optTasteEl.disabled ? 1 : Number(optTasteEl.value || 1);
    const tasteTagLabel = tasteMult > 1 ? ` · 口味 ×${tasteMult.toFixed(1)}` : "";
    if (optDetailsDrawerEl) {
      optDetailsDrawerEl.open = poolMode === "save";
      const sumEl = optDetailsDrawerEl.querySelector("summary");
      if (sumEl && activeOptMode !== "train" && window._optDrawerDefaultSummary) {
        sumEl.textContent = window._optDrawerDefaultSummary;
      }
    }
    if (optTestedTiersEl) optTestedTiersEl.innerHTML = "";

    const candidates = getCandidateRoster(
      poolMode,
      activeOptMode === "boss" && poolMode === "save" ? { includeBusy: bossIncludeBusy, bossId: optTargetEl.value } : undefined
    );

    if (activeOptMode === "boss") {
      const EDISON = window.POKECATCH_EDISON_DATA || null;
      const bossId = Number(optTargetEl.value);
      const boss = data.bossProfiles.find((b) => b.id === bossId) || data.bossProfiles[0];
      const isMegaBoss = Boolean(model.megaStats[boss.id]);
      const isGenesectDrive = boss.id >= 64901 && boss.id <= 64904;
      const isDeoxysForm = boss.id >= 38601 && boss.id <= 38603;
      const maxTier = 6;
      const rawEliteTier = Math.min(maxTier, Math.max(0, Number(optBossTierEl?.value || 0)));
      const noEliteMode = !isMegaBoss && boss.hasElite === false && rawEliteTier >= 1 && rawEliteTier <= 5;
      const eliteTier = isMegaBoss ? Math.max(1, rawEliteTier) : (noEliteMode ? 0 : rawEliteTier);
      const isChromaTier = eliteTier === 6;
      const rankTier = isChromaTier ? 5 : eliteTier;
      if (optBossTierEl) {
        const opt6 = optBossTierEl.querySelector?.('option[value="6"]') || Array.from(optBossTierEl.options || []).find((o) => String(o.value) === "6");
        if (opt6) {
          opt6.hidden = false;
          opt6.disabled = false;
        }
        if (Number(optBossTierEl.value) !== eliteTier) optBossTierEl.value = String(eliteTier);
      }
      const eliteLabels = ["普通", "精英 I", "精英 II", "精英 III", "精英 IV", "精英 V", "★ 异色抓取"];
      const shinyStatBonus = window.POKECATCH_SIM_ENGINE?.ELITE_CHROMA_STAT ?? model.ELITE?.CHROMA?.STAT ?? 0.15;
      const eliteMult = Math.pow(1.15, rankTier) * (isChromaTier ? (1 + shinyStatBonus) : 1);
      // Real Boss stats & HP from live v0.6.422 engine (Capture ✨: enemy rank 5 + shiny +15% all stats * ELITE_CHROMA [hp, power])
      const bossStats = calcFullStats(boss.base, 100, isChromaTier, rankTier, true, shinyStatBonus);
      const edisonBoss = EDISON?.bosses?.[boss.id] || null;
      const simZone = window.POKECATCH_SIM_ENGINE?.zoneInfo?.(boss.id) || null;
      const simZoneKn = simZone?.knobs?.[rankTier] || null;
      const chromaTable = window.POKECATCH_SIM_ENGINE?.ELITE_CHROMA || {};
      const bossChromaAdj = chromaTable[boss.id] || chromaTable[simZone?.chromaOf] || (simZone?.zid && chromaTable[simZone.zid]) || [1, 1];
      const [chromaHpAdj, chromaPowAdj] = isChromaTier ? bossChromaAdj : [1, 1];
      const exactBossStats = simZoneKn && window.POKECATCH_SIM_ENGINE?.computeStats
        ? window.POKECATCH_SIM_ENGINE.computeStats({
            id: boss.id,
            level: 100,
            rank: rankTier,
            shiny: isChromaTier,
            foe: true,
            chroma: isChromaTier,
            shinyBonus: isChromaTier ? shinyStatBonus : 0,
            hpMult: 4.5 * simZoneKn.hp * chromaHpAdj
          })
        : null;
      const bossEstHp = exactBossStats?.hp
        || (isChromaTier
          ? Math.round((EDISON?.hpMap?.[boss.id]?.[5] || bossStats[0] * 28.6) * (1 + shinyStatBonus) * chromaHpAdj)
          : (EDISON?.hpMap?.[boss.id]?.[rankTier] || Math.round(bossStats[0] * 28.6)));
      const FIGHT_ROUNDS = Math.min(32, Math.max(11, Math.round(13.5 * (bossEstHp / 20500))));
      const useStatusModel = Boolean(optStatusEl ? optStatusEl.checked : true);
      const bossImmunePoison = boss.types.includes("steel") || boss.types.includes("poison");
      const bossImmuneBurn = boss.types.includes("fire");
      const bossImmunePara = boss.types.includes("electric");
      const bossIsSpecial = boss.base[3] >= boss.base[1];
      const ELITE_RESIST = [1, 0.92, 0.84, 0.76, 0.68, 0.60];
      const eliteStatusCap = ELITE_RESIST[rankTier] ?? 1;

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

      // v0.6.422: bosses do not ban player from bringing the same species
      const bossGenReg = { 1: "kanto", 2: "johto", 3: "hoenn", 4: "sinnoh", 5: "unova", 6: "kalos" }[boss.gen || 1] || null;
      const bossLinkTo = poolMode === "save" ? importedSave?.link?.to : null;
      const legalCandidates = bossLinkTo && bossGenReg
        ? candidates.filter((m) => (bossLinkTo === bossGenReg) === (groupOfReg(m.reg) === bossLinkTo))
        : candidates;
      function scoreBossMon(mon, monTasteMult = tasteMult) {
        const rawRank = Number(mon.rank || 0);
        const effRank = rankTier >= 1 && rawRank > rankTier
          ? rankTier + (rawRank - rankTier) * (model.ELITE?.OVER ?? 0.1)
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
          id: mon.id, level: mon.level || 100, rank: mon.rank || 0, shiny: Boolean(mon.shiny), shinyBonus: mon.shinyBonus, godStat: mon.godStat, taste: mon.saveTaste || null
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

      scored.sort((a, b) => (b.staticScore - a.staticScore) || ((b.mon.shiny ? 1 : 0) - (a.mon.shiny ? 1 : 0)));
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
        let sumBossHpLeft = 0;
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
          sumBossHpLeft += Math.max(0, bossHp) / Math.max(1, bossEstHp);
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
        const avgBossHpLeft = Number((sumBossHpLeft / runs).toFixed(4));
        const avgFreeTurns = sumFreeTurns / runs;
        const avgPlayerDebuffs = sumPlayerDebuffs / runs;
        units.forEach((u, i) => {
          u.it.simDealt = Math.round(sumDealt[i] / runs);
          u.it.simTaken = Math.round(sumTaken[i] / runs);
          u.it.simSurvPct = Math.round((sumSurv[i] / runs) * 100);
          u.it.simTurns = (sumTurnsAlive[i] / runs).toFixed(1);
          u.it.totalDmg = u.it.simDealt;
        });
        return { avgTurns, winRate, avgKOs, avgBossHpLeft, avgFreeTurns, avgPlayerDebuffs, runs };
      }

      const toExactSpec = (mon) => {
        if (mon.fromSave) {
          return {
            id: mon.id,
            uid: mon.uid,
            level: mon.level || 100,
            rank: mon.rank || 0,
            shiny: Boolean(mon.shiny), shinyBonus: mon.shinyBonus,
            godStat: mon.godStat,
            taste: mon.saveTaste || null,
            ban: mon.ban || null,
            _busy: Boolean(mon.activity),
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
      const bossBusyKey = bossIncludeBusy ? 1 : 0;
      const makeBossOptKey = (targetTier, cacheTag, candLen) => {
        const tierMaxLeg = targetTier >= 1 ? model.ELITE.LEGENDS : 6;
        const busyTag = cacheTag === "save" ? `:b${bossBusyKey}` : "";
        return `${boss.id}:${targetTier}:${cacheTag}:${candLen}:${tierMaxLeg}:${tasteMult}:${night ? 1 : 0}:${useStatusModel ? 1 : 0}:${bossSaveSig}${busyTag}`;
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
        const optArgs = {
          maxLeg: tierMaxLeg,
          night: night ? true : undefined,
          useStatus: useStatusModel,
          isLegal: (chosen, cand) => isLegalTeamMember(chosen.map((s) => s._mon), cand._mon, { isElite: targetTier >= 1 })
        };
        if (targetTier === 6 && (isMegaBoss || boss.hasElite !== false)) {
          const e5Ref = solveExactBossTeam(candMons, cacheTag, 5);
          if (e5Ref?.squad?.length) {
            const used = new Set();
            const mapped = e5Ref.squad
              .map((sp) => {
                const pick = (pred) => specs.find((c) => !used.has(c) && pred(c)) || null;
                const hit =
                  (sp.uid ? pick((c) => c.uid === sp.uid) : null) ||
                  pick((c) => c.id === sp.id && Boolean(c.shiny) === Boolean(sp.shiny) && Number(c.rank || 0) === Number(sp.rank || 0)) ||
                  pick((c) => c.id === sp.id && Boolean(c.shiny) === Boolean(sp.shiny)) ||
                  pick((c) => c.id === sp.id);
                if (hit) used.add(hit);
                return hit || sp;
              })
              .filter(Boolean);
            optArgs.extraSeeds = mapped.length ? [mapped] : [];
          } else {
            optArgs.extraSeeds = [];
          }
        }
        const res = window.POKECATCH_SIM_ENGINE.optimizeBossSquad(boss.id, targetTier, specs, optArgs);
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
          const byUid = new Map(scored.filter((it) => it.mon.uid).map((it) => [it.mon.uid, it]));
          const optItems = exactOptRes.squad
            .map((sp) =>
              byMon.get(sp._mon) ||
              (sp.uid ? byUid.get(sp.uid) : null) ||
              scored.find((it) => it.mon.id === sp.id && Boolean(it.mon.shiny) === Boolean(sp.shiny) && Number(it.mon.rank || 0) === Number(sp.rank || 0)) ||
              scored.find((it) => it.mon.id === sp.id && Boolean(it.mon.shiny) === Boolean(sp.shiny)) ||
              scored.find((it) => it.mon.id === sp.id)
            )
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

      const fmtBossHpLeftPct = (hpLeft) => {
        if (!Number.isFinite(hpLeft) || hpLeft <= 0) return null;
        return Math.min(100, Math.max(1, Math.round(hpLeft * 100)));
      };

      // Apply exact game combat engine 100-battle results to sim
      const exactMain = exactOptRes?.sim || (top6.length ? runExactBossSim(top6, 100) : null);
      if (exactMain) {
        sim = {
          ...sim,
          winRate: exactMain.winRate,
          avgTurns: exactMain.avgTurns,
          avgKOs: exactMain.avgKOs,
          avgBossHpLeft: Number.isFinite(exactMain.avgBossHpLeft) ? exactMain.avgBossHpLeft : undefined,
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

      top6.sort((a, b) => (b.totalDmg - a.totalDmg) || ((b.mon.shiny ? 1 : 0) - (a.mon.shiny ? 1 : 0)));
      scored.sort((a, b) => (b.totalDmg - a.totalDmg) || ((b.mon.shiny ? 1 : 0) - (a.mon.shiny ? 1 : 0)));

      const simHpLeftPct = Math.round(sim.winRate || 0) === 0 ? fmtBossHpLeftPct(sim.avgBossHpLeft) : null;
      const ratePrefix = poolMode === "save" ? "存档胜率" : "100局胜率";
      let verdictHtml = "";
      if (sim.winRate >= 85) {
        verdictHtml = `<span class="tag tag-teal">${ratePrefix} ${sim.winRate.toFixed(0)}% · 均倒 ${sim.avgKOs.toFixed(1)} 只</span>`;
      } else if (sim.winRate >= 40) {
        verdictHtml = `<span class="tag tag-gold">${ratePrefix} ${sim.winRate.toFixed(0)}% · 均倒 ${sim.avgKOs.toFixed(1)} 只 · 建议补口味/升阶</span>`;
      } else {
        const recRank = Math.min(5, Math.max(2, rankTier));
        const hpLeftSuffix = simHpLeftPct != null ? ` · 均剩血 ${simHpLeftPct}%` : "";
        verdictHtml = `<span class="tag tag-red">${ratePrefix} ${sim.winRate.toFixed(0)}%${hpLeftSuffix} · 建议主力升至 R${recRank} + 口味 +20%</span>`;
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
      if (isChromaTier) {
        const hasChromaDiscount = bossChromaAdj[0] !== 1 || bossChromaAdj[1] !== 1;
        const adjClause = hasChromaDiscount
          ? `并套用实机 <code>ELITE_CHROMA</code> 系数（血量 ×${bossChromaAdj[0]} / 威力 ×${bossChromaAdj[1]}）`
          : `且无 <code>ELITE_CHROMA</code> 血量折扣（等效坦度较精英 V 提升约 +32%）`;
        if (isMegaBoss) {
          bossBottomNotes.push(
            `<p class="region-summary"><strong>超级团体战 · 异色抓取实机机制（v0.6.422）：</strong>周二多首领轮换开放，需先捕获普通形态并解锁精英 V。敌方为 Lv.100 R5 异色形态，六维全属性额外 <strong>+15%</strong>，${adjClause}。每胜 1 场用高级球尝试捕获，基础概率 1%。普通与异色各自累计失败满 250 次后，下一次起每次 +0.1%，进度跨周二保留。队伍仍遵循限 1 传说、限 1 Mega 与同种普/闪互斥规则。</p>`
          );
        } else if (isGenesectDrive) {
          bossBottomNotes.push(
            `<p class="region-summary"><strong>盖诺赛克特卡带 · 异色抓取实机机制（v0.6.422）：</strong>需先捕获异色盖诺赛克特（#649）并完成对应卡带任务后解锁；敌方为 Lv.100 R5 异色形态，六维全属性额外 <strong>+15%</strong> 并${chromaTable[boss.id] ? "套用该卡带专属" : "继承本体"} <code>ELITE_CHROMA</code> 系数（血量 ×${bossChromaAdj[0]} / 威力 ×${bossChromaAdj[1]}）。每胜 1 场以高级球 1% 概率捕获（无保底，期望 100 胜，支持离线挂机），队伍遵循限 1 传说、限 1 Mega 与同种普/闪互斥规则。</p>`
          );
        } else if (isDeoxysForm) {
          bossBottomNotes.push(
            `<p class="region-summary"><strong>代欧奇希斯形态 · 异色抓取实机机制（v0.6.422）：</strong>通关代欧奇希斯（#386）精英 V 后解锁全 4 形态异色抓取；敌方为 Lv.100 R5 异色形态，六维全属性额外 <strong>+15%</strong> 并套用该形态 <code>ELITE_CHROMA</code> 系数（血量 ×${bossChromaAdj[0]} / 威力 ×${bossChromaAdj[1]}）。每胜 1 场以高级球 1% 概率捕获（无保底，期望 100 胜，支持离线挂机），队伍遵循限 1 传说、限 1 Mega 与同种普/闪互斥规则。</p>`
          );
        } else {
          bossBottomNotes.push(
            `<p class="region-summary"><strong>神兽区域 · 异色抓取实机机制（v0.6.422）：</strong>解锁该神兽精英 V 后开启；敌方为 Lv.100 R5 异色形态，六维全属性额外 <strong>+15%</strong>，${adjClause}。每胜 1 场以高级球 1% 概率捕获（无保底，期望 100 胜，支持离线挂机），队伍遵循限 1 传说、限 1 Mega 与同种普/闪互斥规则。</p>`
          );
        }
      }
      if (statusNote) bossBottomNotes.push(`<p class="region-summary">异常策略：${statusNote.replace(/^ · /, "")}</p>`);
      if (bossBottomNotes.length) setOptBottomNotes(bossBottomNotes.join(""));

      let tableRowsSource = [...top6, ...scored.filter((x) => !top6Set.has(x))];
      let tablePickedSet = top6Set;
      let tableRealRounds = realRounds;

      if (optTestedTiersEl) {
        const useSaveTierRates = Boolean(importedSave && poolMode === "save");
        const tierRateTone = (wr) => (wr >= 85 ? "is-pass" : wr >= 40 ? "is-mid" : "is-low");
        const squadSigOf = (specs) =>
          (specs || [])
            .map((s) => `${s.id}:${s.uid || ""}:${s.rank || 0}:${s.shiny ? 1 : 0}`)
            .sort()
            .join("|");
        if (useSaveTierRates && eliteTier !== 6 && legalCandidates.length) {
          solveExactBossTeam(legalCandidates, "save", 6);
        }
        let cachedEliteSaveSpecs = null;
        const getBossSaveTierSim = (idx) => {
          if (idx === eliteTier) {
            return {
              winRate: Math.round(sim.winRate || 0),
              avgTurns: Number(sim.avgTurns || 0).toFixed(1),
              avgBossHpLeft: Number.isFinite(sim.avgBossHpLeft) ? sim.avgBossHpLeft : undefined
            };
          }
          const optCache = window._bossOptCache;
          const optHit = optCache?.get(makeBossOptKey(idx, "save", legalCandidates.length));
          if (optHit?.sim) {
            return {
              winRate: Math.round(optHit.sim.winRate || 0),
              avgTurns: Number(optHit.sim.avgTurns || 0).toFixed(1),
              avgBossHpLeft: Number.isFinite(optHit.sim.avgBossHpLeft) ? optHit.sim.avgBossHpLeft : undefined
            };
          }
          if (!window.POKECATCH_SIM_ENGINE?.hasBoss(boss.id) || !legalCandidates.length) return null;

          if (idx === 0 || idx === 6) {
            const tierRes = solveExactBossTeam(legalCandidates, "save", idx);
            if (tierRes?.sim) {
              return {
                winRate: Math.round(tierRes.sim.winRate || 0),
                avgTurns: Number(tierRes.sim.avgTurns || 0).toFixed(1),
                avgBossHpLeft: Number.isFinite(tierRes.sim.avgBossHpLeft) ? tierRes.sim.avgBossHpLeft : undefined
              };
            }
            return null;
          }

          if (!cachedEliteSaveSpecs) {
            if (eliteTier >= 1 && exactOptRes?.squad?.length) {
              cachedEliteSaveSpecs = exactOptRes.squad;
            } else {
              const e1 = solveExactBossTeam(legalCandidates, "save", 1);
              cachedEliteSaveSpecs = e1?.squad?.length ? e1.squad : top6.map((it) => toExactSpec(it.mon));
            }
          }
          if (!cachedEliteSaveSpecs?.length) return null;
          const tierCache = (window._bossSaveTierCache ||= new Map());
          const sqSig = squadSigOf(cachedEliteSaveSpecs);
          const tKey = `${boss.id}:${idx}:${bossSaveSig}:b${bossBusyKey}:${night ? 1 : 0}:${useStatusModel ? 1 : 0}:${sqSig}`;
          if (tierCache.has(tKey)) return tierCache.get(tKey);

          let out = null;
          const sRes = window.POKECATCH_SIM_ENGINE.simulateBossSquad(boss.id, idx, cachedEliteSaveSpecs, 50, exactSimOpts);
          if (sRes && sRes.valid) {
            out = {
              winRate: Math.round(sRes.winRate || 0),
              avgTurns: Number(sRes.avgTurns || 0).toFixed(1),
              avgBossHpLeft: Number.isFinite(sRes.avgBossHpLeft) ? sRes.avgBossHpLeft : undefined
            };
          }
          if (out) {
            if (tierCache.size > 300) tierCache.clear();
            tierCache.set(tKey, out);
          }
          return out;
        };

        const displayTierIndices = [0, 1, 2, 3, 4, 5, 6];
        const ladderHtml = displayTierIndices
          .map((idx) => {
            const lbl = eliteLabels[idx];
            const isChromaStep = idx === 6;
            const info = idx <= 5 ? (bvAll?.[idx] || null) : null;
            const steadyRef = idx <= 5 ? (edisonBoss?.steady?.[idx] || edisonBoss?.min?.[idx]) : null;
            const isAct = idx === eliteTier;
            const disabled = (idx === 0 && isMegaBoss) || (idx >= 1 && idx <= 5 && boss.hasElite === false) || (!isChromaStep && Boolean(bvAll) && !info);
            if (disabled) {
              return `<button type="button" class="tier-step-btn is-disabled" disabled><span class="tier-step-name">${lbl}</span><span class="tier-step-rank">${idx === 0 && isMegaBoss ? "无普通模式" : "无独立精英"}</span><span class="tier-step-meta">—</span></button>`;
            }
            const rankStr = isChromaStep ? "敌 R5 ★" : `敌 R${idx}`;
            const tierMultVal = isChromaStep
              ? Math.pow(1.15, 5) * (1 + shinyStatBonus)
              : Math.pow(1.15, idx);
            const tierMultStr = `×${tierMultVal.toFixed(2)}`;
            const tierRewardStr = isChromaStep
              ? "1%闪捕"
              : idx === 0
                ? "不限传说"
                : isMegaBoss
                  ? (GAME_RULES_V61.MEGA_RAID_FRAME_TIERS.includes(idx) ? "专属边框" : "至尊宝石")
                  : (idx === 5 ? "专属边框" : GAME_RULES_V61.ELITE_FRAME_TIERS.includes(idx) ? "专属边框" : "传说宝石");
            const subStr = `${tierMultStr} · ${tierRewardStr}`;
            const [stepChHp, stepChPow] = bossChromaAdj;
            const stepChromaNote = (stepChHp === 1 && stepChPow === 1)
              ? "无血量折扣"
              : `血量×${stepChHp}·威力×${stepChPow}`;
            const stepChromaUnlock = isMegaBoss
              ? "通关精英 V 后解锁"
              : isGenesectDrive
                ? "捕闪 #649 且完成卡带任务后解锁"
                : isDeoxysForm
                  ? "通关 #386 精英 V 后解锁"
                  : "通关精英 V 后解锁";
            const tipStr = isChromaStep
              ? `${lbl}（敌 R5 ★ · ${tierMultStr} 全属性+15% · ${stepChromaNote} · 限1传说·限1 Mega · ${stepChromaUnlock} · 每胜 1% 异色捕获）`
              : `${lbl}（敌 R${idx} · ${tierMultStr} · ${idx === 0 ? "不限传说" : "限1传说"}${isMegaBoss && idx === 1 ? " · 普通首捕同面板" : ""} · ${tierRewardStr}${info?.minTier ? ` · 历史无Mega参考门槛：${info.minTier}` : ""}）`;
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
            } else if (isChromaStep) {
              const liveHit = window._bossOptCache?.get(makeBossOptKey(6, "live", legalCandidates.length));
              if (liveHit?.sim) {
                const lwr = Math.round(liveHit.sim.winRate || 0);
                metaCls = tierRateTone(lwr);
                metaText = `全图鉴 ${lwr}% · ${Number(liveHit.sim.avgTurns || 0).toFixed(1)}回`;
              } else {
                metaText = (stepChHp === 1 && stepChPow === 1)
                  ? "全属性+15% · 点击求解"
                  : `血×${stepChHp} 威×${stepChPow} · 点击求解`;
              }
            } else if (steadyRef) {
              metaText = `全图鉴参考 ${steadyRef.wr}% · ${steadyRef.turns}回`;
            } else if (info?.minCost != null) {
              metaText = `参考成本 ${info.minCost.toLocaleString("zh-CN")}`;
            } else {
              metaText = idx === 0 ? "普通难度" : `精英 ${idx} 阶`;
            }
            return `<button type="button" class="tier-step-btn${isChromaStep ? " is-chroma" : ""}${isAct ? " is-active" : ""}" data-tier-step="${idx}" title="${esc(tipStr)}">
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
            const svCands = getCandidateRoster("save", { includeBusy: bossIncludeBusy, bossId: boss.id }).filter((m) =>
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
            const svHpLeftPct = svWr === 0 ? fmtBossHpLeftPct(svSim.avgBossHpLeft) : null;
            const svHpLeftNote = svHpLeftPct != null ? ` · 均剩血 ${svHpLeftPct}%` : "";
            const svWrCls = svWr >= 85 ? "tag-teal" : svWr >= 40 ? "tag-gold" : "tag-red";
            const isSaveActive = poolMode === "save";
            saveCardHtml = `<button type="button" class="variant-card is-clickable is-save-card ${isSaveActive ? "is-rec" : ""}" data-boss-variant="save" title="切换至我的存档最优 6 人队">
              <div class="variant-card-head">
                <span class="tag ${isSaveActive ? "tag-teal" : "tag-purple"}">我的存档最优 · 最高 R${svMaxRank}</span>
                <span class="tag ${svWrCls}">存档 ${svWr}% · ${svTurns}回</span>
              </div>
              <div class="variant-card-sum">均倒 ${svKOs} 只${svHpLeftNote} · 共 ${svRankSum} 阶 · ${svShinyCnt} 闪 · ${svTasteCnt} 口味 · ${svLegCnt} 传说</div>
            </button>`;
          }
        }

        const isLiveActive = live && !edTeam;
        const liveCardHtml = `<button type="button" class="variant-card is-clickable ${isLiveActive ? "is-rec" : ""}" data-boss-variant="live" title="切换至全图鉴满配最优解（Lv.100 R5 全异色 · 含闪光神兽 & 50 Mega）">
          <div class="variant-card-head">
            <span class="tag ${isLiveActive ? "tag-teal" : "tag-cobalt"}">全图鉴满配 · Lv.100 R5 ★</span>
            ${isLiveActive ? `<span class="tag ${sim.winRate >= 85 ? "tag-teal" : sim.winRate >= 40 ? "tag-gold" : "tag-red"}">胜率 ${Math.round(sim.winRate)}% · ${sim.avgTurns.toFixed(1)}回${simHpLeftPct != null ? ` · 均剩血 ${simHpLeftPct}%` : ""}</span>` : `<span class="tag tag-muted">实时求解</span>`}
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
        let chromaFarmHtml = "";
        if (isChromaTier) {
          const hasEliteFive = isMegaBoss || boss.hasElite !== false;
          const e5Stats = simZoneKn && window.POKECATCH_SIM_ENGINE?.computeStats
            ? window.POKECATCH_SIM_ENGINE.computeStats({ id: boss.id, level: 100, rank: 5, shiny: false, hpMult: 4.5 * simZoneKn.hp })
            : null;
          const curBossHp = exactMain?.bossHp || bossEstHp;
          const curBossSpe = exactMain?.bossStats?.spe || exactBossStats?.spe || bossStats[5];
          const e5Hp = e5Stats?.hp || Math.round(curBossHp / Math.max(0.1, (1 + shinyStatBonus) * chromaHpAdj));
          const e5Spe = e5Stats?.spe || Math.round(curBossSpe / (1 + shinyStatBonus));
          const hpDeltaPct = Math.round(((curBossHp - e5Hp) / Math.max(1, e5Hp)) * 100);
          const hpDeltaStr = `${hpDeltaPct >= 0 ? "+" : ""}${hpDeltaPct}%`;
          const effBulkPct = Math.round(((curBossHp * (1 + shinyStatBonus)) / Math.max(1, e5Hp) - 1) * 100);
          const effBulkStr = `${effBulkPct >= 0 ? "+" : ""}${effBulkPct}%`;
          const isUnadjustedChroma = chromaHpAdj === 1 && chromaPowAdj === 1;
          const curWr = Math.round(sim.winRate || 0);
          const curTurns = Number(sim.avgTurns || 0);
          const curHpLeftPct = curWr === 0 ? fmtBossHpLeftPct(sim.avgBossHpLeft) : null;
          const farmBadge = curWr >= 95 && curTurns <= 12
            ? `<span class="tag tag-teal">极稳速刷</span>`
            : curWr >= 85
              ? `<span class="tag tag-teal">稳健刷闪</span>`
              : curWr >= 50
                ? `<span class="tag tag-gold">胜率偏低 · 建议先补强</span>`
                : curWr > 0
                  ? `<span class="tag tag-red">低胜率 · 建议先提升练度</span>`
                  : `<span class="tag tag-red">暂无法击破 · 先提升练度</span>`;
          const poolSubject = poolMode === "save" ? "当前存档" : "当前阵容";
          const estRunsText = curWr > 0
            ? `期望需打 <strong>约 ${Math.round(100 / (curWr / 100))} 场</strong>（获 100 胜 · 约 ${Math.round((100 / (curWr / 100)) * curTurns).toLocaleString("zh-CN")} 回合）`
            : `${poolSubject}暂无法击破${curHpLeftPct != null ? `（平均剩余首领血量约 <strong>${curHpLeftPct}%</strong>）` : ""}，建议先对照 <strong>全图鉴 R5★ 方案</strong> 补齐核心克制并升至 R5 + 满口味`;
          const e5Ref = hasEliteFive ? solveExactBossTeam(legalCandidates, poolMode, 5) : null;
          const e5Ids = e5Ref?.squad?.length ? new Set(e5Ref.squad.map((s) => s.id)) : null;
          const curIds = new Set(top6.map((it) => it.mon.id));
          const addedNames = e5Ids ? top6.filter((it) => !e5Ids.has(it.mon.id)).map((it) => it.mon.name) : [];
          const removedNames = e5Ref?.squad?.length
            ? e5Ref.squad
                .filter((s) => !curIds.has(s.id))
                .map((s) => s._mon?.name || getPokeRichMeta(s.id)?.n || `#${s.id}`)
            : [];
          const squadChanged = addedNames.length > 0 || removedNames.length > 0;
          let e5OnChromaSim = null;
          if (e5Ref?.squad?.length && window.POKECATCH_SIM_ENGINE?.hasBoss(boss.id)) {
            if (!squadChanged && exactMain) {
              e5OnChromaSim = exactMain;
            } else {
              const s = window.POKECATCH_SIM_ENGINE.simulateBossSquad(boss.id, 6, e5Ref.squad, 100, exactSimOpts);
              if (s && s.valid) e5OnChromaSim = s;
            }
          }
          const e5ChromaWr = e5OnChromaSim ? Math.round(e5OnChromaSim.winRate || 0) : null;
          const e5ChromaHpLeftPct = e5OnChromaSim ? fmtBossHpLeftPct(e5OnChromaSim.avgBossHpLeft) : null;
          const pressureDesc = isUnadjustedChroma
            ? `异色首领 +15% 伤害与 +32% 等效血量`
            : `异色首领全属性 +15% 与系数（血量 ×${chromaHpAdj} / 威力 ×${chromaPowAdj}）`;
          const farmWindowPhrase = isMegaBoss ? "在周二 24h 窗口内持续挂机" : "持续在线/离线挂机";
          let squadShiftText = "";
          if (curWr === 0) {
            const hpClause = curHpLeftPct != null ? `，平均剩余首领血量约 <strong>${curHpLeftPct}%</strong>` : "";
            const closestNote =
              squadChanged && e5ChromaHpLeftPct != null && curHpLeftPct != null && curHpLeftPct < e5ChromaHpLeftPct
                ? `；已按高伤害/高站场优先排出最接近击杀的阵容（较精英 V 原阵多压低 ${e5ChromaHpLeftPct - curHpLeftPct}% 首领血量）`
                : `；已展示当前盒内高伤害与高站场最接近击杀的阵容`;
            squadShiftText = `${poolSubject}暂无法击破${hpClause}${closestNote}。建议对照 <strong>全图鉴 R5★ 方案</strong> 优先升阶核心克制位并补满对应口味后再冲刺异色抓取。`;
          } else if (e5Ref?.squad?.length && top6.length) {
            if (squadChanged) {
              const wrGain = e5ChromaWr != null ? curWr - e5ChromaWr : null;
              if (wrGain != null && wrGain > 0) {
                squadShiftText = `较精英 V 自动换阵：换下 <strong>${esc(removedNames.join("、") || "—")}</strong> → 换上 <strong>${esc(addedNames.join("、") || "—")}</strong>，较精英 V 原阵提升 <strong>+${wrGain}% 胜率</strong>（${e5ChromaWr}% → ${curWr}%），以应对${pressureDesc}。`;
              } else if (wrGain === 0 && e5OnChromaSim && Number(e5OnChromaSim.avgTurns || 0) - curTurns >= 0.2) {
                squadShiftText = `较精英 V 自动换阵：换下 <strong>${esc(removedNames.join("、") || "—")}</strong> → 换上 <strong>${esc(addedNames.join("、") || "—")}</strong>，胜率同为 <strong>${curWr}%</strong> 且提速至 <strong>${curTurns.toFixed(1)} 回合</strong>（原阵 ${Number(e5OnChromaSim.avgTurns).toFixed(1)} 回），更适合持续刷闪。`;
              } else {
                squadShiftText = `较精英 V 自动换阵：换下 <strong>${esc(removedNames.join("、") || "—")}</strong> → 换上 <strong>${esc(addedNames.join("、") || "—")}</strong>，以应对${pressureDesc}${e5ChromaWr != null ? `（精英 V 原阵异色胜率 ${e5ChromaWr}%）` : ""}。`;
              }
            } else {
              const fragile = top6.slice().sort((a, b) => (a.simSurvPct ?? 100) - (b.simSurvPct ?? 100))[0];
              if (fragile && (fragile.simSurvPct ?? 100) < 95) {
                squadShiftText = `沿用精英 V 阵容即最优；异色首领全属性 +15%，队内承压最高位为 <strong>${esc(fragile.mon.name)}</strong>（存活 ${fragile.simSurvPct}%），优先补其阶位/口味或异色加成。`;
              } else {
                squadShiftText = `沿用精英 V 阵容即最优，全员高存活稳刷（均倒 ${Number(sim.avgKOs || 0).toFixed(1)} 只），适合${farmWindowPhrase}冲 1% 异色捕获。`;
              }
            }
          } else {
            const fragile = top6.slice().sort((a, b) => (a.simSurvPct ?? 100) - (b.simSurvPct ?? 100))[0];
            squadShiftText = fragile && (fragile.simSurvPct ?? 100) < 95
              ? `该形态无独立精英 I–V，异色抓取直接按敌 R5 ★（全属性 +15%）模拟；队内承压最高位为 <strong>${esc(fragile.mon.name)}</strong>（存活 ${fragile.simSurvPct}%），优先补阶位与口味。`
              : `该形态无独立精英 I–V，当前阵容高存活稳刷（均倒 ${Number(sim.avgKOs || 0).toFixed(1)} 只），适合持续在线/离线挂机冲 1% 异色捕获。`;
          }
          const bannerTitle = isMegaBoss
            ? "★ 超级团体战 · 异色抓取配队与刷闪建议"
            : "★ 神兽异色抓取 · 配队与刷闪建议";
          const statCardKicker = hasEliteFive ? "异色首领强化（对比精英 V）" : "异色首领面板（敌 R5 ★）";
          const statSecondLine = isUnadjustedChroma
            ? `速度 <strong>${e5Spe} → ${curBossSpe}</strong>（+${curBossSpe - e5Spe}），无血量折扣，等效坦度 <strong>${effBulkStr}</strong>。`
            : `速度 <strong>${e5Spe} → ${curBossSpe}</strong>（+${curBossSpe - e5Spe}），系数 <strong>血量 ×${chromaHpAdj} / 威力 ×${chromaPowAdj}</strong>，等效坦度 <strong>${effBulkStr}</strong>。`;
          const bannerFoot = isMegaBoss
            ? `解锁与规则：每周二巴黎时间 00:00 限时 24h 开放；需先完成普通形态首捕（同精英 I 面板，1%/胜）并通关精英 I–V 后解锁异色抓取。出战严格遵循 <strong>限 1 传说 + 限 1 Mega + 同种禁重（普/闪互斥）</strong>。`
            : isGenesectDrive
              ? `解锁与规则：需先捕获异色盖诺赛克特（#649）并完成对应卡带任务后解锁；每胜 1 场以高级球 1% 概率捕获（无保底，支持离线挂机）。出战严格遵循 <strong>限 1 传说 + 限 1 Mega + 同种禁重（普/闪互斥）</strong>。`
              : isDeoxysForm
                ? `解锁与规则：通关代欧奇希斯（#386）精英 V 后解锁全 4 形态异色抓取；每胜 1 场以高级球 1% 概率捕获（无保底，支持离线挂机）。出战严格遵循 <strong>限 1 传说 + 限 1 Mega + 同种禁重（普/闪互斥）</strong>。`
                : `解锁与规则：通关该神兽精英 V 后解锁异色抓取；每胜 1 场以高级球 1% 概率捕获（无保底，支持离线挂机）。出战严格遵循 <strong>限 1 传说 + 限 1 Mega + 同种禁重（普/闪互斥）</strong>。`;
          chromaFarmHtml = `<div class="chroma-farm-banner" data-chroma-farm="1">
            <div class="chroma-farm-head">
              <div class="chroma-farm-title">${bannerTitle} ${farmBadge}</div>
              <span class="tag tag-gold">敌 R5 ★ · 1% 高级球捕获 · 无保底</span>
            </div>
            <div class="chroma-farm-grid">
              <div class="chroma-farm-card">
                <div class="chroma-farm-card-kicker">${statCardKicker}</div>
                血量 <strong>${e5Hp.toLocaleString("zh-CN")} → ${curBossHp.toLocaleString("zh-CN")} HP</strong>（${hpDeltaStr}）<br/>
                ${statSecondLine}
              </div>
              <div class="chroma-farm-card">
                <div class="chroma-farm-card-kicker">1% 闪捕效率推演（期望 100 胜）</div>
                50%/90% 累计分别需约 69 / 230 胜。<br/>
                按当前队（${curWr}% · ${curTurns.toFixed(1)}回${curHpLeftPct != null ? ` · 均剩血 ${curHpLeftPct}%` : ""}）：${estRunsText}。
              </div>
              <div class="chroma-farm-card">
                <div class="chroma-farm-card-kicker">配队调整要点</div>
                ${squadShiftText}
              </div>
            </div>
            <div class="chroma-farm-foot">
              ${bannerFoot}
            </div>
          </div>`;
        }
        optTestedTiersEl.innerHTML = `<div class="tier-ladder-strip has-chroma">${ladderHtml}</div>${varsHtml}${chromaFarmHtml}`;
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
        const targetMultTag = isChromaTier
          ? `<span class="tag tag-gold">★ ×${eliteMult.toFixed(2)}</span>`
          : `<span class="tag tag-muted">×${eliteMult.toFixed(2)}</span>`;
        const targetSpeStr = isChromaTier
          ? ` · 速度 ${exactMain?.bossStats?.spe || exactBossStats?.spe || bossStats[5]}${(chromaHpAdj !== 1 || chromaPowAdj !== 1) ? ` · 血×${chromaHpAdj}/威×${chromaPowAdj}` : ""}`
          : "";
        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">挑战目标 · ${eliteLabels[eliteTier]}（${poolLabel}）</div>
              <div class="opt-kpi-val">${esc(boss.name.split(" (")[0])} ${targetMultTag}</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">血量 <strong>${(exactMain?.bossHp || bossEstHp).toLocaleString("zh-CN")} HP</strong>${targetSpeStr}${eliteTier >= 1 ? " · 限1传说·限1 Mega" : ""}${tasteTagLabel} ${noEliteTag}</div>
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
        .slice(0, 16)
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
            const rowShinyTag = item.mon.shiny ? `<span class="tag tag-gold">★ 闪光</span> ` : "";
            const rowActTag = item.mon.fromSave ? formatActivityBadge(item.mon, true) : "";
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
            <td class="boss-name">${esc(item.mon.name)}${item.mon.shiny ? " ★" : ""} ${rowShinyTag}<span class="tag tag-muted">${esc(cfgBadge)}</span> ${rowActTag}${statusTag}</td>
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

      // Render interactive 6-slot custom Boss squad win-rate calculator (supports save.fl.copies borrowed mons)
      renderBossCustomDiagPanel({
        boss,
        eliteTier,
        eliteLabel: eliteLabels[eliteTier],
        exactSimOpts,
        recSquad: top6,
        recWinRate: exactMain?.winRate ?? sim?.winRate
      });
    } else if (activeOptMode === "train") {
      const SIM = window.POKECATCH_SIM_ENGINE || null;
      const TP = window.POKECATCH_TRAINING || null;
      const bossId = Number(optTargetEl.value);
      const boss = data.bossProfiles.find((b) => b.id === bossId) || data.bossProfiles[0];
      const isMegaBoss = Boolean(model.megaStats[boss.id]);
      const rawTier = Math.min(6, Math.max(0, Number(optBossTierEl?.value || 5)));
      const noEliteMode = !isMegaBoss && boss.hasElite === false && rawTier >= 1 && rawTier <= 5;
      const eliteTier = isMegaBoss ? Math.max(1, rawTier) : (noEliteMode ? 0 : rawTier);
      if (optBossTierEl && Number(optBossTierEl.value) !== eliteTier) optBossTierEl.value = String(eliteTier);
      const trainPref = optTrainPrefEl?.value === "speed" ? "speed" : "save";
      const tierNames = ["普通难度", "精英 I", "精英 II", "精英 III", "精英 IV", "精英 V", "★ 异色抓取"];
      const tierShort = ["普通", "精英 I", "精英 II", "精英 III", "精英 IV", "精英 V", "★ 异色抓取"];
      const tierMults = [1.0, 1.15, 1.32, 1.52, 1.75, 2.01, 2.21];
      const drawerSummaryEl = optDetailsDrawerEl?.querySelector("summary");
      if (drawerSummaryEl) {
        if (!window._optDrawerDefaultSummary) window._optDrawerDefaultSummary = drawerSummaryEl.textContent;
        drawerSummaryEl.textContent = "展开定向培养优先级路线与高分替补池（默认展开）";
      }

      const buildTrainLadderHtml = (activeWrText) => [0, 1, 2, 3, 4, 5, 6].map((t) => {
        const disabled = (isMegaBoss && t === 0) || (!isMegaBoss && boss.hasElite === false && t >= 1 && t <= 5);
        if (disabled) {
          return `<button type="button" class="tier-step-btn is-disabled" disabled>
            <span class="tier-step-name">${tierShort[t]}</span>
            <span class="tier-step-rank">${t === 0 && isMegaBoss ? "无普通模式" : "无独立精英"}</span>
            <span class="tier-step-meta">—</span>
          </button>`;
        }
        const active = t === eliteTier;
        const isChromaStep = t === 6;
        const rankStr = isChromaStep ? "敌 R5 ★" : `敌 R${t}`;
        const goalRk = t === 0 ? "目标 Lv.100" : `目标 R${t >= 5 ? 5 : t}`;
        const subStr = `×${tierMults[t].toFixed(2)} · ${goalRk}`;
        const metaStr = active && activeWrText
          ? activeWrText
          : (t === 0 ? "不限传说" : isChromaStep ? "1% 闪捕 · 限1传说" : "限1传说 · 宝石");
        return `<button type="button" class="tier-step-btn${isChromaStep ? " is-chroma" : ""}${active ? " is-active" : ""}" data-tier-step="${t}">
          <span class="tier-step-name">${tierShort[t]}</span>
          <span class="tier-step-rank">${rankStr}</span>
          <span class="tier-step-sub">${subStr}</span>
          <span class="tier-step-meta${active ? " is-ok" : ""}">${metaStr}</span>
        </button>`;
      }).join("");

      if (!importedSave || !SIM || !TP) {
        if (optTestedTiersEl) {
          optTestedTiersEl.innerHTML = `<div class="tier-ladder-strip has-chroma">${buildTrainLadderHtml("")}</div>`;
        }
        optSummaryEl.innerHTML = `
          <div class="callout callout-cobalt" style="margin-bottom: 12px;">
            <strong>定向培养需要读取你的本地存档：</strong>请先点击顶栏「🔄 读取存档」或前往总览页导入存档 JSON，系统将仅基于你已拥有的宝可梦测算培养路线、宝石缺口与最优 6 人队。
            <div style="margin-top: 10px; display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="btn btn-primary" data-ws-jump="overview">前往同步存档 →</button>
              <button type="button" class="btn btn-secondary" data-opt-mode-jump="boss">切换回神兽挑战</button>
            </div>
          </div>`;
        optBestTeamEl.innerHTML = "";
        optTableHeadEl.innerHTML = "";
        optTableBodyEl.innerHTML = "";
        if (optDetailsDrawerEl) optDetailsDrawerEl.open = false;
      } else {
        const roster = rosterForBoss(importedSave.mons || [], boss.id);
        const sourceMons = bossIncludeBusy ? roster : roster.filter((m) => !m.activity);
        const cache = (window._trainOptCache ||= new Map());
        const cacheKey = `${computeSaveSig()}:${boss.id}:${eliteTier}:${trainPref}:${night ? 1 : 0}:${bossIncludeBusy ? 1 : 0}`;
        let plan = cache.get(cacheKey);

        if (!plan) {
          const cands = TP.potentialCandidates(sourceMons, {
            info: (id) => SIM.monInfo(id),
            nameOf: getMonName,
            tier: eliteTier
          });
          const isLegal = TP.makeIsLegal({ isElite: eliteTier >= 1 });
          const maxLeg = eliteTier >= 1 ? 1 : 6;
          const simOpts = { night };
          const scoreMap = new Map();
          const scMetaMap = new Map();
          for (const c of cands) {
            const sc = SIM.scoreMonForBoss(boss.id, eliteTier, c.spec, simOpts);
            if (sc) {
              const effScore = Math.max(Number(sc.value) || 0, Number(sc.statusValue) || 0);
              scoreMap.set(c.key, effScore);
              scMetaMap.set(c.key, sc);
            }
          }

          const potOpt = cands.length
            ? SIM.optimizeBossSquad(boss.id, eliteTier, cands.map((c) => c.spec), {
                maxLeg,
                night,
                isLegal: (chosen, cand) => isLegal(chosen, cand)
              })
            : { squad: [], sim: null };
          const candById = new Map(cands.map((c) => [`${c.id}:${c.shiny ? "s" : "n"}`, c]));
          const potRecs = (potOpt.squad || [])
            .map((sp) => candById.get(`${sp.id}:${sp.shiny ? "s" : "n"}`) || cands.find((c) => c.id === sp.id))
            .filter(Boolean);

          const refined = potRecs.length && potOpt.sim
            ? TP.refineTeamForProgress({
                engine: SIM,
                bossId: boss.id,
                tier: eliteTier,
                simOpts,
                isLegal,
                maxLeg,
                candidates: cands,
                team: potRecs,
                sim: potOpt.sim,
                scoreOf: (r) => scoreMap.get(r.key) || 0,
                preferProgress: trainPref === "save"
              })
            : { team: potRecs, sim: potOpt.sim, swapped: [] };

          const team = refined.team || [];
          const simMaxed = refined.sim || potOpt.sim || { winRate: 0, avgTurns: 0, avgKOs: 0, valid: false };
          const curSquadSpecs = team.map((r) => ({
            id: r.id,
            level: r.current.level,
            rank: r.current.rank,
            shiny: r.current.shiny,
            shinyBonus: r.current.shinyBonus,
            taste: r.current.taste || null
          }));
          const simCurrent = curSquadSpecs.length
            ? SIM.simulateBossSquad(boss.id, eliteTier, curSquadSpecs, 100, simOpts)
            : { winRate: 0, avgTurns: 0, avgKOs: 0, valid: false };

          const gemSummary = TP.summarizeGemNeeds(team, importedSave.underGems || {});

          const impacts = team.map((r, idx) => {
            const trial = team.map((m, j) => (j === idx
              ? { id: m.id, level: m.current.level, rank: m.current.rank, shiny: m.current.shiny, shinyBonus: m.current.shinyBonus, taste: m.current.taste || null }
              : m.spec));
            const s = SIM.simulateBossSquad(boss.id, eliteTier, trial, 50, simOpts);
            const drop = Math.max(0, (simMaxed.winRate || 0) - (s?.winRate || 0));
            return { rec: r, idx, drop, withoutWr: s?.winRate || 0, score: scoreMap.get(r.key) || 0, scMeta: scMetaMap.get(r.key) || null, burden: TP.trainingBurden(r) };
          });

          const teamKeySet = new Set(team.map((r) => r.key));
          const bench = cands
            .filter((r) => !teamKeySet.has(r.key))
            .map((r) => ({ rec: r, score: scoreMap.get(r.key) || 0, scMeta: scMetaMap.get(r.key) || null, burden: TP.trainingBurden(r) }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 10);

          plan = { candsCount: cands.length, team, simMaxed, simCurrent, gemSummary, impacts, bench, swapped: refined.swapped || [] };
          cache.set(cacheKey, plan);
        }

        const { simMaxed, simCurrent, gemSummary, impacts, bench, swapped, candsCount } = plan;
        const curWr = Math.round(simCurrent?.winRate || 0);
        const maxWr = Math.round(simMaxed?.winRate || 0);
        const wrCls = maxWr >= 90 ? "tag-teal" : maxWr >= 60 ? "tag-gold" : "tag-red";
        const targetRankGoal = TP.targetRankForTier(eliteTier, 0, false);
        const targetLbl = eliteTier === 0 ? "Lv.100 · +20%主味" : `Lv.100 · R${targetRankGoal} · +20%主味`;

        const gemValHtml = gemSummary.total.missing === 0
          ? `<span class="tag tag-teal">0 缺口 · 库存已够</span>`
          : (gemSummary.total.supremeMissing > 0
            ? `缺 ${gemSummary.total.missing} 颗 <span class="tag tag-red">含至尊 ${gemSummary.total.supremeMissing}</span>`
            : `缺 ${gemSummary.total.missing} 颗 <span class="tag tag-gold">${gemSummary.total.price.toLocaleString("zh-CN")} ₽</span>`);
        const gemSubHtml = gemSummary.total.supremeMissing > 0
          ? `共需 ${gemSummary.total.need} 颗 · 库存抵扣 ${gemSummary.total.covered} 颗 · 商店项 ${gemSummary.total.price.toLocaleString("zh-CN")} ₽`
          : `共需 ${gemSummary.total.need} 颗 · 库存已抵扣 ${gemSummary.total.covered} 颗`;

        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">定向目标 · ${esc(tierNames[eliteTier])}</div>
              <div class="opt-kpi-val">${esc(boss.name.split(" (")[0])} <span class="tag tag-muted">×${tierMults[eliteTier].toFixed(2)}</span></div>
              <div class="train-kpi-sub">从 <strong>${candsCount}</strong> 只已拥有最终形态求解 · ${targetLbl}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">胜率对比（同队当前 → 达标）</div>
              <div class="opt-kpi-val"><span class="tag ${wrCls}">当前 ${curWr}% → 达标 ${maxWr}%</span></div>
              <div class="train-kpi-sub">达标均 ${Number(simMaxed?.avgTurns || 0).toFixed(1)} 回合 · 均倒 ${Number(simMaxed?.avgKOs || 0).toFixed(1)} 只</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">升阶宝石缺口（已扣库存）</div>
              <div class="opt-kpi-val">${gemValHtml}</div>
              <div class="train-kpi-sub">${gemSubHtml}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">培养策略 / 省资源优化</div>
              <div class="opt-kpi-val">${trainPref === "save" ? "同胜率省资源" : "极致回合数"}</div>
              <div class="train-kpi-sub">${swapped.length ? `已同胜率替换 ${swapped.length} 位更省资源成员` : "当前组合已是最优平衡解"}</div>
            </div>
          </div>`;

        const gemBarHtml = gemSummary.byTier.length
          ? `<div class="train-gem-bar">
              <span class="train-gem-bar-lbl">宝石库存抵扣</span>
              <div class="train-gem-strip">${gemSummary.byTier.map((g) => {
                const cls = g.missing === 0 ? "tag-teal" : g.tier === 4 ? "tag-red" : "tag-gold";
                const costTxt = g.tier === 4 ? "晶洞/团本获取" : `${g.price.toLocaleString("zh-CN")} ₽`;
                return `<span class="train-gem-pill"><span class="tag ${cls}">${esc(g.name)}宝石</span><span>需 ${g.need} · 库抵 ${g.covered} · <strong>缺 ${g.missing}</strong>${g.missing > 0 ? ` (${costTxt})` : ""}</span></span>`;
              }).join("")}</div>
            </div>`
          : "";

        if (optTestedTiersEl) {
          optTestedTiersEl.innerHTML = `<div class="tier-ladder-strip has-chroma">${buildTrainLadderHtml(`达标 ${maxWr}% · ${Number(simMaxed?.avgTurns || 0).toFixed(1)}回`)}</div>${gemBarHtml}`;
        }

        // 按培养优先级 #1 -> #6 排序渲染卡片，与下方明细表顺序完全一致
        const prioritySorted = impacts.slice().sort((a, b) =>
          b.drop - a.drop ||
          b.score - a.score ||
          (gemSummary.perMon[b.rec.key]?.missing || 0) - (gemSummary.perMon[a.rec.key]?.missing || 0)
        );

        optBestTeamEl.innerHTML = prioritySorted.map((imp, i) => {
          const rec = imp.rec;
          const prio = i + 1;
          const gInfo = gemSummary.perMon[rec.key] || { need: 0, covered: 0, missing: 0, price: 0, tier: rec.gemTier };
          const mainFlav = rec.target.tasteStat === "atk" ? "辣(物攻)" : "涩(特攻)";
          const lvGap = Math.max(0, 100 - rec.current.level);
          const rkGap = Math.max(0, rec.target.rank - rec.current.rank);
          const badges = [
            `<span class="tag tag-cobalt">Lv.${rec.current.level}${lvGap ? "→100" : ""}</span>`,
            `<span class="tag ${rkGap ? "tag-gold" : "tag-teal"}">R${rec.current.rank}${rkGap ? `→R${rec.target.rank}` : " 已达标"}</span>`,
            rec.shiny ? `<span class="tag tag-gold">★ 闪</span>` : "",
            formatActivityBadge(rec, true)
          ].filter(Boolean).join(" ");
          const gemTxt = gInfo.need === 0
            ? "阶位已达标"
            : (gInfo.missing === 0
              ? `需 ${gInfo.need} 颗（库存已够）`
              : `缺 ${gInfo.missing}/${gInfo.need} ${TP.TIER_NAMES[gInfo.tier] || ""}宝石${gInfo.tier === 4 ? "" : ` (${gInfo.price.toLocaleString("zh-CN")} ₽)`}`);
          const impactTxt = imp.drop > 0
            ? `培养优先级 #${prio}：未养满时全队胜率降 ${imp.drop.toFixed(0)}%`
            : `培养优先级 #${prio}：${lvGap || rkGap ? "补齐等级与阶位稳固容错" : "已接近目标练度"}`;
          const scoreTxt = `战力分 ${Math.round(imp.score).toLocaleString("zh-CN")}`;
          return renderRichPokeCard({
            id: rec.id,
            name: rec.name,
            slotLabel: `#${prio}`,
            slotTone: prio <= 2 ? "is-gold" : "",
            badgeHtml: badges,
            shiny: rec.shiny,
            flavorOverride: `${mainFlav} +20%${rec.current.tasteLv ? ` (${rec.current.tasteLv}/25)` : ""}`,
            reason: impactTxt,
            metaLeft: gemTxt,
            metaRight: scoreTxt
          });
        }).join("");

        if (optDetailsDrawerEl) optDetailsDrawerEl.open = true;
        optTableHeadEl.innerHTML = `
          <tr>
            <th>优先级</th>
            <th>宝可梦</th>
            <th>等级进度</th>
            <th>阶位进度</th>
            <th>主味进度</th>
            <th>宝石缺口（已扣库存）</th>
            <th>未练胜率降幅</th>
            <th>单宠战力分</th>
          </tr>`;
        const coreRows = prioritySorted.map((x, i) => {
          const r = x.rec;
          const g = gemSummary.perMon[r.key] || { need: 0, covered: 0, missing: 0, price: 0, tier: r.gemTier };
          const mainFlav = r.target.tasteStat === "atk" ? "辣(物攻)" : "涩(特攻)";
          const gemCell = g.need === 0
            ? `<span class="tag tag-teal">已达标</span>`
            : g.missing === 0
              ? `<span class="tag tag-teal">需 ${g.need} · 库存够</span>`
              : `<span class="tag ${g.tier === 4 ? "tag-red" : "tag-gold"}">缺 ${g.missing}/${g.need} (${esc(TP.TIER_NAMES[g.tier] || "")})</span>${g.tier === 4 ? "" : ` <span class="train-sub-muted">${g.price.toLocaleString("zh-CN")} ₽</span>`}`;
          return `
            <tr>
              <td class="boss-id">#${i + 1}</td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${r.id}">${esc(r.name)}</button>${r.shiny ? " ★" : ""} ${formatActivityBadge(r, true)}</td>
              <td>Lv.${r.current.level} → <strong>100</strong></td>
              <td>R${r.current.rank} → <strong>R${r.target.rank}</strong></td>
              <td><span class="tag tag-cobalt">${mainFlav}</span> <span class="train-sub-muted">${r.current.tasteLv}/25</span></td>
              <td>${gemCell}</td>
              <td><span class="tag ${x.drop >= 20 ? "tag-red" : x.drop > 0 ? "tag-gold" : "tag-muted"}">${x.drop > 0 ? `-${x.drop.toFixed(0)}%` : "0%"}</span></td>
              <td><span class="tag tag-gold">${Math.round(x.score).toLocaleString("zh-CN")}</span></td>
            </tr>`;
        }).join("");
        const benchRows = bench.map((x) => {
          const r = x.rec;
          const mainFlav = r.target.tasteStat === "atk" ? "辣(物攻)" : "涩(特攻)";
          const need = TP.gemsNeeded(r.current.rank, r.target.rank);
          const effTag = x.scMeta?.eff >= 2 ? ` <span class="tag tag-teal">×${x.scMeta.eff}</span>` : "";
          return `
            <tr>
              <td class="boss-id"><span class="tag tag-muted">替补</span></td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${r.id}">${esc(r.name)}</button>${r.shiny ? " ★" : ""}${effTag} ${formatActivityBadge(r, true)}</td>
              <td>Lv.${r.current.level} → 100</td>
              <td>R${r.current.rank} → R${r.target.rank}</td>
              <td><span class="tag tag-cobalt">${mainFlav}</span> <span class="train-sub-muted">${r.current.tasteLv}/25</span></td>
              <td><span class="tag tag-muted">需 ${need} 颗 (${esc(TP.TIER_NAMES[r.gemTier] || "")})</span></td>
              <td>—</td>
              <td><span class="tag tag-cobalt">${Math.round(x.score).toLocaleString("zh-CN")}</span></td>
            </tr>`;
        }).join("");
        optTableBodyEl.innerHTML = coreRows + benchRows;
      }
    } else if (activeOptMode === "cave") {
      const todayParis = getParisSchedule().date;
      const isSavePool = poolMode === "save" && Boolean(importedSave);
      const defaultCaveTarget = isSavePool && saveHasLiveBays(importedSave) ? CAVE_LIVE_BAYS_ID : CAVE_AUTO_BATCH_ID;
      const targetVal = optTargetEl.value || defaultCaveTarget;
      const isLiveBays = targetVal === CAVE_LIVE_BAYS_ID;
      const isAutoBatch = targetVal === CAVE_AUTO_BATCH_ID;
      const isCustomSim = targetVal === CAVE_CUSTOM_SIM_ID;
      const theme = caveThemeTargets.find((c) => c.id === targetVal) || caveThemeTargets[0];
      const EDISON_UG = window.POKECATCH_EDISON_DATA?.underground?.[theme.id] || null;
      const UG_SUM = window.POKECATCH_EDISON_DATA?.undergroundSummary || null;
      const SIM = window.POKECATCH_SIM_ENGINE || null;
      const themeById = new Map(caveThemeTargets.map((c) => [c.id, c]));
      if (optCaveCompareEl) {
        optCaveCompareEl.hidden = true;
        optCaveCompareEl.innerHTML = "";
      }
      if (optCaveCustomDiagEl && !isCustomSim) {
        optCaveCustomDiagEl.hidden = true;
        optCaveCustomDiagEl.innerHTML = "";
      }
      caveDisplayedSquad = null;

      const fmtDrop = (n) => {
        if (!n || n <= 0) return "0";
        return n >= 10 ? n.toFixed(1) : n.toFixed(2);
      };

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

      const fromFloor = isSavePool ? resolveFromFloor(importedSave.underBest || 1, 1) : resolveFromFloor(null, 150);
      const extraBays = isSavePool ? Math.min(3, Math.max(0, Number(importedSave.underExtra) || 0)) : 3;
      const activeSlots = isSavePool && Array.isArray(importedSave.underActiveSlots) ? importedSave.underActiveSlots : [];
      const slotsMax = isSavePool ? Math.min(4, Math.max(1 + extraBays, activeSlots.length)) : 4;
      const idleBays = Math.max(0, slotsMax - activeSlots.length);
      const perDayCfg = model.UNDERGROUND?.PER_DAY ?? 8;
      const perBoughtCfg = model.UNDERGROUND?.PER_BOUGHT || [1, 1, 0];
      const perDay = perDayCfg + perBoughtCfg.slice(0, extraBays).reduce((a, b) => a + b, 0);
      const sameUnderDay = isSavePool && Boolean(todayParis && importedSave.underDay === todayParis);
      const sentToday = sameUnderDay ? Math.max(0, Number(importedSave.underSent) || 0) : 0;
      const remainingRuns = Math.max(0, perDay - sentToday);
      const usedTodaySet = new Set(sameUnderDay ? (importedSave.underUsed || []) : []);
      const candyRunSet = new Set(isSavePool ? (importedSave.candyRunSrcUids || []).map(String) : []);
      // The optimizer only receives the idle shortlist. Propagate same-colour Arceus
      // rests before the mining and already-dispatched individuals disappear from it.
      const restingGods = new Set();
      if (isSavePool) {
        for (const m of importedSave.mons) {
          if (m.activity !== "underground" && !(caveBatchExcludeUsedToday && usedTodaySet.has(String(m.uid)))) continue;
          const key = SIM?.ugGodGroupKey?.(m);
          if (key) restingGods.add(key);
        }
      }
      const dispatchKey = m => SIM?.ugGodGroupKey?.(m) || m.instanceKey;
      const underNext = isSavePool && importedSave.underNext ? importedSave.underNext : {};
      const autoSquadCount = isSavePool ? Math.min(4, Math.max(1, idleBays > 0 ? idleBays : slotsMax)) : 4;
      const requestedSquadCount = caveBatchSquadMode === "auto"
        ? autoSquadCount
        : Math.min(4, Math.max(1, Number(caveBatchSquadMode) || 4));
      const allowedThemes = caveBatchAllowedThemes.filter((k) => themeById.has(k));
      const effectiveAllowedThemes = allowedThemes.length ? allowedThemes : [...CAVE_ALL_THEMES];
      const maxWildDexForPool = isSavePool ? (importedSave.maxWildDex || 649) : 721;

      const MU_VERDICT_LABEL = {
        excellent: "极佳适配",
        good: "稳健推荐",
        mixed: "留意弱点",
        risky: "高风险"
      };
      const getMatchup = (monOrId, themeKey, mwd = maxWildDexForPool) => {
        if (!SIM?.getUndergroundMatchupSummary || !monOrId || !themeKey) return null;
        return SIM.getUndergroundMatchupSummary(monOrId, themeKey, { maxWildDex: mwd });
      };
      const renderCaveMatchupChips = (mu, compact = false) => {
        if (!mu || !Array.isArray(mu.tags) || !mu.tags.length) return "";
        let picked = mu.tags;
        if (compact && mu.tags.length > 3) {
          const dangers = mu.tags.filter((t) => t.kind === "danger");
          const others = mu.tags.filter((t) => t.kind !== "danger");
          picked = [...others.slice(0, Math.max(1, 3 - dangers.length)), ...dangers].slice(0, 3);
        }
        return `<div class="cave-mu-row" title="${esc(mu.summaryText || "")}">${picked
          .map((t) => `<span class="cave-mu-chip is-${esc(t.kind)}">${esc(t.text)}</span>`)
          .join("")}</div>`;
      };
      const renderCaveMatchupBanner = (mu, themeShort) => {
        if (!mu || !Array.isArray(mu.tags) || !mu.tags.length) return "";
        const vKey = mu.verdict || "good";
        const vLbl = MU_VERDICT_LABEL[vKey] || "克制分析";
        return `<div class="cave-mu-banner" data-matchup-verdict="${esc(vKey)}">
          <div class="cave-mu-banner-head">
            <span>对【${esc(themeShort)}】属性防御与推荐依据</span>
            <span class="cave-mu-verdict is-${esc(vKey)}">${esc(vLbl)}</span>
          </div>
          <div class="cave-mu-row">${mu.tags
            .map((t) => `<span class="cave-mu-chip is-${esc(t.kind)}">${esc(t.text)}</span>`)
            .join("")}</div>
        </div>`;
      };

      const renderMemberSpriteHtml = (id, name, isShiny) => {
        const normalUrl = getPokeSpriteUrl(id, false);
        const spriteUrl = getPokeSpriteUrl(id, Boolean(isShiny));
        const errAttrs = isShiny
          ? `data-img-err="fallback" data-fallback-src="${esc(normalUrl)}"`
          : `data-img-err="dim"`;
        return `<img src="${spriteUrl}" alt="${esc(name)}" loading="lazy" ${errAttrs} />`;
      };

      const customEffectiveSource = resolveCustomSource(isSavePool);
      const customSameUnderDay = Boolean(importedSave && todayParis && importedSave.underDay === todayParis);
      const customUsedTodaySet = new Set(customSameUnderDay ? (importedSave.underUsed || []) : []);
      const customFromFloor = customEffectiveSource === "save"
        ? resolveFromFloor(importedSave?.underBest || 1, 1)
        : resolveFromFloor(null, 150);
      const customMaxWildDex = customEffectiveSource === "save" ? (importedSave?.maxWildDex || 649) : 721;
      const customKalosDone = customEffectiveSource === "save" ? Boolean(importedSave?.kalosDone) : true;
      const customArceusUnlocked = customEffectiveSource === "save" ? Boolean(importedSave?.arceusUnlocked) : true;
      const customStoneDry = customEffectiveSource === "save" ? (importedSave?.underStoneDry || 0) : 0;
      const customRemStones = customEffectiveSource === "save" ? Math.max(0, 6 - (importedSave?.underFoundStones || 0)) : 6;
      const customRemPlates = customEffectiveSource === "save" ? Math.max(0, 17 - (importedSave?.underPlates?.length || 0)) : 17;

      const resolveOptimalCustomSquad = (themeKey, effSrc, fromF) => {
        const optCache = (window._caveCustomOptRefCache ||= new Map());
        const mwd = effSrc === "save" ? (importedSave?.maxWildDex || 649) : 721;
        const cKey = `${themeKey}:${effSrc}:${fromF}:${mwd}:${effSrc === "save" ? computeSaveSig() : "live"}`;
        if (optCache.has(cKey)) return optCache.get(cKey);
        const thShort = CAVE_THEME_SHORT[themeKey] || themeKey;
        let out = { squad: [], label: `${effSrc === "save" ? "存档" : "全图鉴"}【${thShort}】最优队` };
        if (SIM?.optimizeUndergroundSquad) {
          if (effSrc === "save" && importedSave) {
            const idlePool = getSaveCaveInstances();
            const srcPool = idlePool.length >= 3 ? idlePool : getAllSaveCustomInstances(customUsedTodaySet).map((x) => ({
              id: x.id, uid: x.uid, instanceKey: x.instanceKey, level: x.level, rank: x.rank,
              shiny: x.shiny, shinyBonus: x.shinyBonus, godStat: x.rawMon?.godStat, saveTaste: x.taste, ban: x.ban,
              base: SIM.monInfo?.(x.id)?.b || []
            }));
            const pwr = (m) => (m.level >= 100 ? 1e8 : 0) + (m.rank || 0) * 1e6 + (m.level || 1) * 5e3 + (m.shiny ? 2000 : 0) + (m.base || []).reduce((a, b) => a + (Number(b) || 0), 0);
            const sorted = srcPool.slice().sort((a, b) => pwr(b) - pwr(a)).slice(0, 90);
            const specs = sorted.map((m) => ({
              id: m.id, uid: m.uid || null, _instanceKey: m.instanceKey || (m.uid ? `uid:${m.uid}` : null),
              level: m.level || 100, rank: m.rank || 0, shiny: Boolean(m.shiny), shinyBonus: m.shinyBonus || 0, godStat: m.godStat,
              taste: m.saveTaste || null, ban: m.ban || null
            }));
            const res = SIM.optimizeUndergroundSquad(themeKey, specs, {
              fromFloor: fromF, runs: 14, megaUnlocked: true, kalosDone: Boolean(importedSave.kalosDone),
              arceusUnlocked: Boolean(importedSave.arceusUnlocked), stoneDry: importedSave.underStoneDry || 0,
              remainingMegaStones: Math.max(0, 6 - (importedSave.underFoundStones || 0)),
              remainingPlates: Math.max(0, 17 - (importedSave.underPlates?.length || 0)),
              maxWildDex: mwd, allowMultiMega: false, allowDupSpecies: false
            });
            out = { squad: res?.squad || [], label: `存档【${thShort}】最优队` };
          } else {
            const liveSpecs = getFullLiveRoster({ viableOnly: true }).map((m) => ({
              id: m.id, level: 100, rank: 5, shiny: Boolean(m.shiny), shinyBonus: m.shinyBonus,
              tastePct: 0.20, tasteStat: (m.base?.[1] || 0) >= (m.base?.[3] || 0) ? "atk" : "spa"
            }));
            const res = SIM.optimizeUndergroundSquad(themeKey, liveSpecs, {
              fromFloor: fromF, runs: 16, megaUnlocked: true, kalosDone: true, arceusUnlocked: true,
              remainingMegaStones: 6, remainingPlates: 17, maxWildDex: 721, allowMultiMega: false
            });
            out = { squad: res?.squad || [], label: `全图鉴【${thShort}】最优队` };
          }
        }
        if (optCache.size > 24) optCache.clear();
        optCache.set(cKey, out);
        return out;
      };
      window._caveCustomResolveOpt = resolveOptimalCustomSquad;

      let customSimBundle = null;
      if (isCustomSim) {
        const customThemeObj = themeById.get(caveCustomTheme) || caveThemeTargets[0];
        caveCustomTheme = customThemeObj.id;
        const customSavePool = importedSave ? getAllSaveCustomInstances(customUsedTodaySet) : [];
        const customDexCatalog = getCustomDexCatalog();
        const activePickerPool = customEffectiveSource === "save" ? customSavePool : customDexCatalog;
        window._caveCustomPickerCache = {
          effectiveSource: customEffectiveSource,
          savePool: customSavePool,
          dexCatalog: customDexCatalog,
          usedTodaySet: customUsedTodaySet
        };

        if (caveCustomSlots.length !== 3) {
          if (customEffectiveSource === "save" && customSavePool.length) {
            const optInit = resolveOptimalCustomSquad(caveCustomTheme, "save", customFromFloor);
            const initSpecs = optInit?.squad?.length ? optInit.squad : customSavePool.slice(0, 3);
            caveCustomSlots = [0, 1, 2].map((i) => {
              const sp = initSpecs[i];
              if (!sp) return createEmptyCustomSlot();
              const hit =
                (sp.uid && customSavePool.find((x) => x.uid === String(sp.uid))) ||
                (sp._instanceKey && customSavePool.find((x) => x.instanceKey === sp._instanceKey)) ||
                customSavePool.find((x) => x.id === Number(sp.id) && x.shiny === Boolean(sp.shiny)) ||
                customSavePool[i];
              return hit ? createCustomSaveSlot({ ...hit.rawMon, instanceKey: hit.instanceKey, shinyBonus: hit.shinyBonus }, customUsedTodaySet) : createEmptyCustomSlot();
            });
          } else {
            const defIds = caveCustomTheme === "flooded"
              ? [64602, 644, 483]
              : (resolveOptimalCustomSquad(caveCustomTheme, "dex", customFromFloor)?.squad?.map((s) => s.id) || [64602, 644, 483]);
            caveCustomSlots = [0, 1, 2].map((i) => (defIds[i] ? createCustomDexSlot(defIds[i]) : createEmptyCustomSlot()));
          }
        } else if (customEffectiveSource === "save" && customSavePool.length) {
          // Keep save-sourced slots refreshed with latest save stats & activity badges
          caveCustomSlots = caveCustomSlots.map((sl) => {
            if (!sl || sl.empty || !sl.id) return sl || createEmptyCustomSlot();
            const hit =
              (sl.uid && customSavePool.find((x) => x.uid === String(sl.uid))) ||
              (sl.instanceKey && customSavePool.find((x) => x.instanceKey === sl.instanceKey));
            if (hit) {
              return createCustomSaveSlot({ ...hit.rawMon, instanceKey: hit.instanceKey, shinyBonus: hit.shinyBonus }, customUsedTodaySet);
            }
            return sl;
          });
        }

        const customSpecs = [];
        const customSlotMeta = [];
        caveCustomSlots.forEach((sl, idx) => {
          const sp = customSlotToUgSpec(sl, customEffectiveSource);
          if (sp) {
            customSpecs.push(sp);
            customSlotMeta.push({ slotIdx: idx, slot: sl, spec: sp });
          }
        });

        const optRef = caveCustomCompareOpt
          ? resolveOptimalCustomSquad(caveCustomTheme, customEffectiveSource, customFromFloor)
          : null;

        const pred = SIM?.predictUndergroundCustomSquad
          ? SIM.predictUndergroundCustomSquad(caveCustomTheme, customSpecs, {
              runs: caveCustomRuns,
              fromFloor: customFromFloor,
              maxWildDex: customMaxWildDex,
              megaUnlocked: true,
              kalosDone: customKalosDone,
              arceusUnlocked: customArceusUnlocked,
              stoneDry: customStoneDry,
              remainingMegaStones: customRemStones,
              remainingPlates: customRemPlates,
              allowDupSpecies: false,
              allowMultiMega: false,
              compareSquad: caveCustomCompareOpt && optRef?.squad?.length ? optRef.squad : undefined
            })
          : null;

        customSimBundle = {
          themeObj: customThemeObj,
          themeShort: CAVE_THEME_SHORT[customThemeObj.id] || customThemeObj.id,
          effectiveSource: customEffectiveSource,
          savePool: customSavePool,
          dexCatalog: customDexCatalog,
          pickerPool: activePickerPool,
          slotMeta: customSlotMeta,
          optRef,
          pred
        };
        window._caveCustomLast = {
          pred,
          theme: customThemeObj.id,
          source: customEffectiveSource,
          fromFloor: customFromFloor,
          runs: caveCustomRuns,
          optLabel: optRef?.label || ""
        };
      }

      const renderCaveControlsPanel = () => {
        if (!optCaveControlsEl) return;
        const modePills = [
          `<button type="button" class="cave-mode-pill is-live ${isLiveBays ? "is-active" : ""}" data-cave-target="${CAVE_LIVE_BAYS_ID}">📡 实机槽位实况续配</button>`,
          `<button type="button" class="cave-mode-pill is-batch ${isAutoBatch ? "is-active" : ""}" data-cave-target="${CAVE_AUTO_BATCH_ID}">🎯 自由跨主题联排</button>`,
          `<button type="button" class="cave-mode-pill is-custom ${isCustomSim ? "is-active" : ""}" data-cave-target="${CAVE_CUSTOM_SIM_ID}">🔬 自选配队预测</button>`,
          ...caveThemeTargets.map((c) => {
            const act = !isLiveBays && !isAutoBatch && !isCustomSim && theme.id === c.id;
            return `<button type="button" class="cave-mode-pill ${act ? "is-active" : ""}" data-cave-target="${c.id}">${esc(CAVE_THEME_SHORT[c.id] || c.id)}</button>`;
          })
        ].join("");

        let saveStatusHtml = "";
        if (isSavePool) {
          const nextEntries = Object.entries(underNext)
            .sort((a, b) => Number(a[0]) - Number(b[0]))
            .map(([bayIdx, thKey]) => `槽${Number(bayIdx) + 1}:${CAVE_THEME_SHORT[thKey] || thKey}`);
          const dayMeta = sameUnderDay
            ? (sentToday > 0 ? `今日已派 ${sentToday}` : "今日未派")
            : (importedSave.underDay ? `已跨日重置` : "满额可用");
          const cooldownBtn = sameUnderDay && usedTodaySet.size > 0
            ? `<button type="button" class="cave-status-toggle ${caveBatchExcludeUsedToday ? "" : "is-off"}" data-cave-toggle-used="1">${caveBatchExcludeUsedToday ? `✓ 已排除今日冷却 (${usedTodaySet.size} 只)` : `○ 含今日冷却 (${usedTodaySet.size} 只·规划明日)`}</button>`
            : `<span class="cave-status-chip">今日冷却 <strong>${usedTodaySet.size} 只</strong>${!sameUnderDay && importedSave.underUsed?.length ? "（昨日已重置）" : ""}</span>`;

          const nowMs = Date.now();
          const activeBaysHtml = (!isLiveBays && activeSlots.length)
            ? `<div class="cave-active-bays">
                ${activeSlots.map((sl, idx) => {
                  const thNorm = normalizeCaveThemeKey(sl.theme);
                  const thLabel = CAVE_THEME_SHORT[thNorm] || getUndergroundThemeCn(sl.theme);
                  const remInfo = formatCaveRemaining(sl.end, sl.recalled, nowMs);
                  const monChips = (sl.mons || []).map((m) => {
                    const mName = getMonName(m.id);
                    return `<button type="button" class="cave-active-mon-chip" data-qdex-id="${m.id}">
                      ${renderMemberSpriteHtml(m.id, mName, m.shiny)}
                      <span>${esc(mName)}${m.shiny ? " ★" : ""} Lv.${m.level}${m.rank ? ` R${m.rank}` : ""}</span>
                    </button>`;
                  }).join("");
                  const exactTag = sl.res && Number.isFinite(Number(sl.res.floors))
                    ? ` · 🎯 最终 ${Math.floor(Number(sl.res.floors))}F`
                    : "";
                  return `<div class="cave-active-bay-row">
                    <span class="tag tag-gold">⛏️ 正在挖矿 · 槽#${(Number.isInteger(sl.bay) ? sl.bay : idx) + 1} ${esc(thLabel)}</span>
                    <span class="cave-ctrl-hint">起点 ${Math.max(1, Math.trunc(Number(sl.from) || 1))}F${exactTag} · ${esc(remInfo.text)}</span>
                    ${monChips}
                  </div>`;
                }).join("")}
              </div>`
            : "";

          saveStatusHtml = `
            <div class="cave-save-status">
              <div class="cave-save-metrics">
                <span class="cave-status-chip is-teal">解锁槽位 <strong>${slotsMax} 槽</strong>（空闲 ${idleBays} · 挖矿中 ${activeSlots.length}）</span>
                <span class="cave-status-chip ${remainingRuns > 0 ? "" : "is-gold"}">今日剩余趟数 <strong>${remainingRuns}/${perDay}</strong>（${esc(dayMeta)}）</span>
                ${cooldownBtn}
                <span class="cave-status-chip">最高进度 <strong>${importedSave.underBest || 0}F</strong> → 起步 <strong>${fromFloor}F</strong></span>
                ${nextEntries.length ? `<span class="cave-status-chip">槽位下期主题 <strong>${esc(nextEntries.join(" · "))}</strong></span>` : ""}
                <button type="button" class="cave-refresh-inline" data-cave-refresh-save="1" title="游戏内派队或收取后点此立即同步最新槽位与自动续配">🔄 刷新存档续配</button>
              </div>
              ${activeBaysHtml}
            </div>`;
        }

        let liveControlsHtml = "";
        if (isLiveBays && isSavePool) {
          const objBtns = CAVE_BATCH_OBJECTIVES.map((obj) =>
            `<button type="button" class="cave-ctrl-btn ${caveBatchObjective === obj.id ? "is-active" : ""}" data-cave-objective="${obj.id}" title="${esc(obj.desc)}">${esc(obj.label)}</button>`
          ).join("");
          const previewRowHtml = activeSlots.length > 0
            ? `<div class="cave-ctrl-row">
                <span class="cave-ctrl-label">下波续配预演</span>
                <div class="cave-ctrl-group">
                  <button type="button" class="cave-live-preview-btn ${caveLivePreviewNext ? "is-active" : ""}" data-cave-live-preview="1">${caveLivePreviewNext ? "✓ 正在预演收完当前在洞后的全槽续配（点击返回实时槽位）" : "⏭️ 预演：收完当前在洞队伍后的下一批续配"}</button>
                  <span class="cave-ctrl-hint">${caveLivePreviewNext ? "已将当前在洞队伍视作收完进入今日冷却，联合求解全部槽位的下波排队主题。" : "实时展示在洞槽位进度 + 为所有空闲槽按实机排队主题联合生成零重复队伍。"}</span>
                </div>
              </div>`
            : "";
          liveControlsHtml = `
            <div class="cave-batch-controls">
              <div class="cave-ctrl-row">
                <span class="cave-ctrl-label">续配优化目标</span>
                <div class="cave-ctrl-group">
                  ${objBtns}
                  <span class="cave-ctrl-hint">严格锁定每个槽位的实机排队主题，自动排除今日冷却、在洞挖矿、培育屋与交易中个体。</span>
                </div>
              </div>
              ${previewRowHtml}
            </div>`;
        }

        let batchControlsHtml = "";
        if (isAutoBatch) {
          const allSelected = effectiveAllowedThemes.length === CAVE_ALL_THEMES.length;
          const noHardSelected = effectiveAllowedThemes.length === 4 && !effectiveAllowedThemes.includes("shadowy") && !effectiveAllowedThemes.includes("ancient");
          const autoLbl = isSavePool
            ? `自动 (存档 ${autoSquadCount} 槽${activeSlots.length ? `·空闲${idleBays}` : ""})`
            : "自动 (4 队满槽)";
          const squadHint = isSavePool
            ? (activeSlots.length >= slotsMax
                ? `当前 ${slotsMax} 槽均在挖矿中，自动按 ${slotsMax} 槽预演下批轮换；可切换 1–4 队。`
                : slotsMax < 4
                  ? `存档已解锁 ${slotsMax} 槽（空闲 ${idleBays}）；点选 4 队可预演满槽/多波联排。`
                  : `存档已满 4 槽（空闲 ${idleBays} · 挖矿中 ${activeSlots.length}）。`)
            : "全图鉴满配（Lv.100 R5 全异色 · 含闪光神兽 & Mega）跨主题理论最优联排。";

          const squadBtns = [
            `<button type="button" class="cave-ctrl-btn ${caveBatchSquadMode === "auto" ? "is-active" : ""}" data-cave-squads="auto">${esc(autoLbl)}</button>`,
            ...[1, 2, 3, 4].map((k) =>
              `<button type="button" class="cave-ctrl-btn ${Number(caveBatchSquadMode) === k ? "is-active" : ""}" data-cave-squads="${k}">${k} 队</button>`
            )
          ].join("");

          const objBtns = CAVE_BATCH_OBJECTIVES.map((obj) =>
            `<button type="button" class="cave-ctrl-btn ${caveBatchObjective === obj.id ? "is-active" : ""}" data-cave-objective="${obj.id}" title="${esc(obj.desc)}">${esc(obj.label)}</button>`
          ).join("");

          const themeBtns = caveThemeTargets.map((c) => {
            const on = effectiveAllowedThemes.includes(c.id);
            const hard = CAVE_HARD_THEMES.has(c.id);
            const typeText = c.enemyTypes.map((t) => typeNameMap[t] || t).join("/");
            return `<button type="button" class="cave-theme-btn ${hard ? "is-hard" : ""} ${on ? "" : "is-excluded"}" data-cave-theme-toggle="${c.id}" aria-pressed="${on}" title="${on ? "点击排除该主题" : "点击启用该主题"}">
              <span>${on ? "✓" : "✕"} ${esc(CAVE_THEME_SHORT[c.id])}${hard ? "·难" : ""}</span>
              <small>${esc(typeText)}</small>
            </button>`;
          }).join("");

          batchControlsHtml = `
            <div class="cave-batch-controls">
              <div class="cave-ctrl-row">
                <span class="cave-ctrl-label">本批联排队数</span>
                <div class="cave-ctrl-group">
                  ${squadBtns}
                  <span class="cave-ctrl-hint">${esc(squadHint)}</span>
                </div>
              </div>
              <div class="cave-ctrl-row">
                <span class="cave-ctrl-label">优化目标</span>
                <div class="cave-ctrl-group">${objBtns}</div>
              </div>
              <div class="cave-ctrl-row">
                <span class="cave-ctrl-label">参与洞窟主题</span>
                <div class="cave-ctrl-group">
                  ${themeBtns}
                  <button type="button" class="cave-ctrl-btn is-preset ${allSelected ? "is-active" : ""}" data-cave-preset="all">全选${CAVE_ALL_THEMES.length}主题·自动择优</button>
                  <button type="button" class="cave-ctrl-btn is-preset ${noHardSelected ? "is-active" : ""}" data-cave-preset="no_hard">一键跳过幽暗+远古</button>
                </div>
              </div>
              <div class="cave-ctrl-row">
                <span class="cave-ctrl-label">并发主题规则</span>
                <div class="cave-ctrl-group">
                  <button type="button" class="cave-ctrl-btn ${!caveBatchAllowDupThemes ? "is-active" : ""}" data-cave-dup-themes="0">每队不同主题（v0.6.422 实机）</button>
                  <button type="button" class="cave-ctrl-btn ${caveBatchAllowDupThemes ? "is-active" : ""}" data-cave-dup-themes="1">允许同主题多队（理论/多波）</button>
                  <span class="cave-ctrl-hint">${caveBatchAllowDupThemes ? "允许多个队伍重复进入最高收益主题，适合规划多波次或理论上限" : "实机 v0.6.422 同步槽位强制不同主题，全局联合求解避免队伍内卷"}</span>
                </div>
              </div>
            </div>`;
        }

        let customControlsHtml = "";
        if (isCustomSim && customSimBundle) {
          const { themeObj: cThemeObj, themeShort: cThemeShort, effectiveSource: effSrc, pickerPool, savePool, pred: cPred } = customSimBundle;
          const isSrcSave = effSrc === "save";
          const hasSaveActiveSlots = Boolean(importedSave && Array.isArray(importedSave.underActiveSlots) && importedSave.underActiveSlots.length > 0);

          const themePillsHtml = caveThemeTargets.map((c) => {
            const on = c.id === cThemeObj.id;
            const hard = CAVE_HARD_THEMES.has(c.id);
            const tZh = c.enemyTypes.map((t) => typeNameMap[t] || t).join("/");
            return `<button type="button" class="cave-custom-theme-pill ${hard ? "is-hard" : ""} ${on ? "is-active" : ""}" data-cave-custom-theme="${c.id}" aria-pressed="${on}">
              <span>${esc(CAVE_THEME_SHORT[c.id] || c.id)}</span>
              <small>${esc(tZh)}</small>
            </button>`;
          }).join("");

          const runsBtnsHtml = [
            { n: 30, label: "30 局 (极速)" },
            { n: 50, label: "50 局 (推荐)" },
            { n: 100, label: "100 局 (高精度)" }
          ].map((r) => `<button type="button" class="cave-ctrl-btn ${caveCustomRuns === r.n ? "is-active" : ""}" data-cave-custom-runs="${r.n}">${esc(r.label)}</button>`).join("");

          const slotCardsHtml = [0, 1, 2].map((idx) => {
            const sl = caveCustomSlots[idx] || createEmptyCustomSlot();
            const isEmpty = Boolean(sl.empty || !sl.id);
            const q = caveCustomSlotQueries[idx] || "";
            const { optionsHtml, picksHtml } = buildCustomPickerOptionsAndPicks(idx, sl, effSrc, pickerPool, q);
            const nm = isEmpty ? "未选择宝可梦" : getMonName(sl.id);
            const info = isEmpty ? null : SIM?.monInfo?.(sl.id);
            const typesHtml = info?.t ? info.t.map((t) => typePillHtml(t)).join("") : "";
            const allowSh = isEmpty ? true : canMonBeShiny(sl.id);
            const spriteHtml = isEmpty
              ? `<span class="cave-slot-sprite-empty">+</span>`
              : `${renderMemberSpriteHtml(sl.id, nm, sl.shiny)}${sl.shiny ? `<span class="pk-shiny-dot" title="闪光">★</span>` : ""}`;

            let busyTagsHtml = "";
            if (!isEmpty && isSrcSave && sl.fromSave) {
              const bTags = [];
              if (sl.saveActivity === "underground") {
                const thCn = CAVE_THEME_SHORT[normalizeCaveThemeKey(sl.saveActivityTheme)] || "洞窟";
                bTags.push(`<span class="tag tag-gold">⛏️ 挖矿中·${esc(thCn)}</span>`);
              } else if (sl.saveActivity === "pension") {
                bTags.push(`<span class="tag tag-purple">🥚 培育中</span>`);
              } else if (sl.saveActivity === "trade") {
                bTags.push(`<span class="tag tag-muted">🔄 交易中</span>`);
              }
              if (sl.saveUsedToday) {
                bTags.push(`<span class="tag tag-red">今日已派</span>`);
              }
              busyTagsHtml = bTags.join("");
            }

            let buildControlsHtml = "";
            if (!isEmpty) {
              if (isSrcSave && sl.fromSave) {
                const shText = sl.shiny ? `★ 闪光 (+${Math.round((sl.shinyBonus || 0) * 100)}%)` : "普通个体";
                const tShort = formatSaveTasteShort(sl.saveTaste);
                buildControlsHtml = `<div class="cave-slot-save-meta">
                  <div class="cave-slot-save-row">
                    <span>练度 <strong>Lv.${sl.level} R${sl.rank}</strong></span>
                    <span>·</span>
                    <span><strong>${esc(shText)}</strong></span>
                  </div>
                  <div class="cave-slot-save-row">
                    <span>实机口味：<strong>${esc(tShort)}</strong></span>
                    ${busyTagsHtml ? `${busyTagsHtml}<span class="cave-ctrl-hint">（仍可测试）</span>` : `<span class="tag tag-teal">空闲可派</span>`}
                  </div>
                </div>`;
              } else {
                const rankOpts = [0, 1, 2, 3, 4, 5].map((r) => `<option value="${r}"${sl.rank === r ? " selected" : ""}>R${r}</option>`).join("");
                const sbVal = sl.shiny ? (sl.shinyBonus >= 0.15 ? "0.2" : sl.shinyBonus >= 0.05 ? "0.1" : "0") : "0";
                const sbOpts = [
                  { v: "0", lbl: "闪图 0%" },
                  { v: "0.1", lbl: "闪图 +10%" },
                  { v: "0.2", lbl: "闪图 +20%" }
                ].map((o) => `<option value="${o.v}"${sbVal === o.v ? " selected" : ""}>${o.lbl}</option>`).join("");
                const tasteOpts = CUSTOM_TASTE_OPTIONS.map((t) => `<option value="${t.id}"${(sl.tasteStat || "") === t.id ? " selected" : ""}>${esc(t.label)}</option>`).join("");
                buildControlsHtml = `<div class="cave-slot-tuning">
                  <label class="cave-tune-field">
                    <span>Lv.</span>
                    <input type="number" class="cave-tune-input" min="1" max="100" value="${sl.level}" data-cave-custom-lv="${idx}" aria-label="槽位 ${idx + 1} 等级" />
                  </label>
                  <label class="cave-tune-field">
                    <span>阶数</span>
                    <select class="cave-tune-select" data-cave-custom-rank="${idx}" aria-label="槽位 ${idx + 1} 升阶">${rankOpts}</select>
                  </label>
                  <label class="cave-tune-check ${!allowSh ? "is-disabled" : ""}" title="${allowSh ? "切换异色闪光" : "此形态实机不可闪光"}">
                    <input type="checkbox" data-cave-custom-shiny="${idx}" ${sl.shiny ? "checked" : ""} ${!allowSh ? "disabled" : ""} />
                    <span>${allowSh ? "★ 闪光" : "不可闪光"}</span>
                  </label>
                  <label class="cave-tune-field">
                    <select class="cave-tune-select" data-cave-custom-sbonus="${idx}" ${!sl.shiny || !allowSh ? "disabled" : ""} aria-label="槽位 ${idx + 1} 闪光图鉴加成">${sbOpts}</select>
                  </label>
                  <label class="cave-tune-field is-full">
                    <span>口味</span>
                    <select class="cave-tune-select" data-cave-custom-taste="${idx}" aria-label="槽位 ${idx + 1} 主攻口味">${tasteOpts}</select>
                  </label>
                </div>`;
              }
            }

            const slotSpec = customSlotToUgSpec(sl, effSrc);
            const slotMu = slotSpec ? getMatchup(slotSpec, cThemeObj.id, customMaxWildDex) : null;
            const slotMuHtml = slotMu ? renderCaveMatchupChips(slotMu, true) : "";

            return `<div class="cave-custom-slot ${sl.shiny ? "is-shiny" : ""} ${isEmpty ? "is-empty" : ""}" data-cave-custom-slot-card="${idx}">
              <div class="cave-slot-head">
                <div class="cave-slot-sprite">${spriteHtml}</div>
                <div class="cave-slot-title">
                  <div class="cave-slot-name-row">
                    <span class="cave-slot-idx">槽位 #${idx + 1}</span>
                    <span class="cave-slot-name" title="${esc(nm)}">${esc(nm)}${sl.shiny ? " ★" : ""}</span>
                  </div>
                  ${typesHtml ? `<div class="cave-slot-types">${typesHtml}</div>` : `<span class="cave-ctrl-hint">搜索或下拉选择宝可梦</span>`}
                </div>
                ${!isEmpty ? `<button type="button" class="cave-slot-clear" data-cave-custom-clear-slot="${idx}" title="清空槽位 #${idx + 1}" aria-label="清空槽位 ${idx + 1}">✕</button>` : ""}
              </div>
              <div class="cave-slot-picker">
                <input type="search" class="cave-slot-search" data-cave-custom-search="${idx}" value="${esc(q)}" placeholder="搜中文名 / 编号 / 属性（如 焰白 / 烈咬 / 644）" aria-label="搜索槽位 ${idx + 1} 宝可梦" autocomplete="off" />
                <select class="select-input cave-slot-select" data-cave-custom-select="${idx}" aria-label="选择槽位 ${idx + 1} 宝可梦">${optionsHtml}</select>
                <div class="cave-slot-picks" data-cave-custom-picks="${idx}">${picksHtml}</div>
              </div>
              ${buildControlsHtml}
              ${slotMuHtml}
            </div>`;
          }).join("");

          const warnings = cPred?.legality?.warnings || [];
          const isLegalityErr = cPred ? !cPred.legality.valid : false;
          const legalityHtml = warnings.length
            ? `<div class="cave-legality-banner ${isLegalityErr ? "is-error" : ""}" role="alert" data-cave-legality-banner="1">
                <div class="cave-legality-title">${isLegalityErr ? "⚠️ 实机合规性冲突警告（仍可查看模拟参考）" : "ℹ️ 阵容提示"}</div>
                <ul class="cave-legality-list">${warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>
              </div>`
            : "";

          customControlsHtml = `
            <div class="cave-custom-builder">
              <div class="cave-ctrl-row">
                <span class="cave-ctrl-label">洞窟主题</span>
                <div class="cave-ctrl-group">${themePillsHtml}</div>
              </div>
              <div class="cave-ctrl-row">
                <span class="cave-ctrl-label">选宠来源</span>
                <div class="cave-ctrl-group">
                  <button type="button" class="cave-ctrl-btn ${isSrcSave ? "is-active" : ""}" data-cave-custom-source="save" ${!importedSave ? `disabled title="请先同步或导入游戏存档"` : ""}>📦 从我的存档挑选个体${importedSave ? ` (${savePool.length}只)` : "（未同步存档）"}</button>
                  <button type="button" class="cave-ctrl-btn ${!isSrcSave ? "is-active" : ""}" data-cave-custom-source="dex">📖 全图鉴自由配装（可改练度）</button>
                  ${isSrcSave ? `<button type="button" class="cave-ctrl-btn is-preset" data-cave-custom-to-dex="1" title="保留当前3只宝可梦并切到全图鉴自由改练度（如测试升到 R5★ 效果）">✏️ 转为自由改练度</button>` : ""}
                </div>
              </div>
              <div class="cave-ctrl-row">
                <span class="cave-ctrl-label">模拟精度</span>
                <div class="cave-ctrl-group">
                  ${runsBtnsHtml}
                  <span class="cave-status-chip is-teal">起始层 <strong>${customFromFloor}F</strong>（联动上方起步层下拉框）</span>
                </div>
              </div>
              <div class="cave-ctrl-row">
                <span class="cave-ctrl-label">一键快捷填充</span>
                <div class="cave-ctrl-group">
                  <button type="button" class="cave-ctrl-btn is-preset" data-cave-custom-quick="optimal">📥 载入该主题最优队</button>
                  ${hasSaveActiveSlots ? `<button type="button" class="cave-ctrl-btn is-preset" data-cave-custom-quick="active_save">📥 载入存档在洞队</button>` : ""}
                  <button type="button" class="cave-ctrl-btn is-preset" data-cave-custom-quick="flooded_dragons">🐉 水淹三龙示例(焰白+捷克+帝牙)</button>
                  <button type="button" class="cave-ctrl-btn is-preset" data-cave-custom-quick="flooded_garchomp">⚠️ 4×弱冰对照(含超烈咬)</button>
                  <button type="button" class="cave-ctrl-btn" data-cave-custom-quick="clear">🗑️ 清空</button>
                </div>
              </div>
              <div class="cave-custom-slot-grid">${slotCardsHtml}</div>
              ${legalityHtml}
              <div class="cave-custom-actions">
                <button type="button" class="btn btn-primary cave-custom-run-btn" data-cave-custom-run="1">▶ 实机模拟预测层数（${caveCustomRuns} 局）</button>
                <label class="opt-check-pill">
                  <input type="checkbox" data-cave-custom-cmp-opt="1" ${caveCustomCompareOpt ? "checked" : ""} />
                  <span>同种子对照【${esc(cThemeShort)}】最优推荐队</span>
                </label>
                <span class="cave-ctrl-hint">v0.6.422 实机战斗引擎 · 换宠/调练度即实时预测，点按钮可手动重算</span>
              </div>
            </div>`;
        }

        optCaveControlsEl.hidden = false;
        optCaveControlsEl.innerHTML = `
          <div class="cave-mode-strip" role="tablist" aria-label="地下洞窟模式与主题切换">${modePills}</div>
          ${!isCustomSim ? saveStatusHtml : ""}
          ${liveControlsHtml}
          ${batchControlsHtml}
          ${customControlsHtml}
        `;
      };

      renderCaveControlsPanel();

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
        `<p class="region-summary">实机 v0.6.422 地下规则：12 大洞窟主题 · 最多 4 并发槽位（默认严格不同主题），每日 8/9/10/10 趟（巴黎 0 点重置）；每队 3 只独立个体（<strong>单队限 1 只 Mega</strong>、不限传说、非单形态物种允许 <strong>1 普通 + 1 异色</strong>同队，黑白冰互斥与 12 单形态唯一规则生效），每场战斗自动按克制切换最优人选，每 10 层营地满血后遇 2× 守卫。晶洞/宝石/碎片/Mega石掉落与主题无关，仅阿尔宙斯石板受主题属性 ×4 加权；起步倍率：50F ×1.05 · 75F ×1.10 · 100F ×1.15 · 150F ×1.30（墙时 30s→10s，250F+ 5s），叠加 ×1.2 掉落倍率。</p>`
      ];
      if (ugExtraParts.length) {
        caveBottomNotes.push(`<p class="region-summary">${esc(ugExtraParts.join(" ｜ "))}</p>`);
      }
      if (sumObj) {
        caveBottomNotes.push(`<p class="region-summary">旧版全图鉴 36 人排班参考（${sumObj.runs || GAME_RULES_V61.UNDERGROUND_DAILY_RUNS} 趟 / ${sumObj.slots || GAME_RULES_V61.UNDERGROUND_SLOTS} 槽）：总碎片 ${sumObj.totalShards.toLocaleString()} · 单槽最长 ${Math.round((sumObj.maxSlotMin / 60) * 10) / 10}h。</p>`);
      }
      setOptBottomNotes(caveBottomNotes.join(""));

      const renderCaveStartCompare = (themeId, squadSpecs, optsCfg) => {
        if (!optCaveStartCompareEl) return;
        const cmpFn = window.POKECATCH_SIM_ENGINE?.compareUndergroundStarts;
        if (!cmpFn || !themeId || !Array.isArray(squadSpecs) || !squadSpecs.length) {
          optCaveStartCompareEl.hidden = true;
          optCaveStartCompareEl.innerHTML = "";
          return;
        }
        const cmp = cmpFn(themeId, squadSpecs, optsCfg || {});
        if (!cmp || !Array.isArray(cmp.rows) || !cmp.rows.length) {
          optCaveStartCompareEl.hidden = true;
          optCaveStartCompareEl.innerHTML = "";
          return;
        }
        const recFloor = cmp.recommended?.fromFloor;
        const bestSphFloor = cmp.bestBySph?.fromFloor;
        const recBadge = cmp.switchedForTime && cmp.recommended
          ? `<span class="tag tag-gold">⏱ PCCTripTime 推荐 ${recFloor}F 起步（省时 ${Math.round(cmp.timeSavedMin || 0)}m）</span>`
          : (cmp.recommended ? `<span class="tag tag-teal">推荐 ${recFloor}F 起步</span>` : "");
        optCaveStartCompareEl.hidden = false;
        optCaveStartCompareEl.innerHTML = `
          <div class="cave-sc-head">
            <span class="cave-sc-title">起始层收益 / 耗时对比</span>
            ${recBadge}
          </div>
          <div class="cave-sc-strip">
            ${cmp.rows.map((r) => {
              const isRec = r.fromFloor === recFloor;
              const isSph = r.fromFloor === bestSphFloor;
              const cls = isRec ? (cmp.switchedForTime ? "is-time-switch" : "is-rec") : "";
              const p20Tag = Number.isFinite(r.p20) ? `<span class="cave-p20-chip">P20 ${Math.round(r.p20)}F</span>` : "";
              return `<div class="cave-sc-pill ${cls}">
                <div class="cave-sc-pill-top">
                  <span>${r.fromFloor}F 起步${isRec ? " ★" : ""}</span>
                  ${p20Tag}
                </div>
                <div class="cave-sc-pill-meta">均 <strong>${Math.round(r.avgFloor || 0)}F</strong> · ${Math.round(r.shardEq || 0).toLocaleString("zh-CN")}碎</div>
                <div class="cave-sc-pill-meta">${Math.round(r.sph || 0).toLocaleString("zh-CN")}/时${isSph ? " (最高)" : ""} · 约 ${Math.round(r.durationMin || 0)}m</div>
              </div>`;
            }).join("")}
          </div>
        `;
      };

      if (optCaveStartCompareEl) {
        optCaveStartCompareEl.hidden = true;
        optCaveStartCompareEl.innerHTML = "";
      }

      const renderCaveLootCard = (simOrLoot, labelPrefix, optsMeta, extraCfg) => {
        if (!optCaveLootEl) return;
        const isBatchView = Boolean(extraCfg?.isBatchView);
        const loot = isBatchView ? simOrLoot : (simOrLoot?.valid ? simOrLoot.loot : null);
        if (!loot) {
          optCaveLootEl.hidden = true;
          optCaveLootEl.innerHTML = "";
          return;
        }
        const isExact = Boolean(loot.isExact);
        const exactRes = !isBatchView ? (simOrLoot?.exactRes || null) : null;
        const fmtVal = (v) => (isExact ? Math.round(v || 0).toLocaleString("zh-CN") : fmtDrop(v));
        const g = loot.geodes || [0, 0, 0, 0, 0];
        const totalGeodesNonSupreme = g[0] + g[1] + g[2] + g[3];
        const it = loot.items || {};
        const expCandies = (it.expCandyBig || 0) + (it.expCandyXL || 0) + (it.expCandyM || 0) + (it.expCandyS || 0);
        const stones = (it.stone || 0) + (it.stone2 || 0);
        const evoItems = (it.evoItem || 0) + (it.evoItemSinnoh || 0);
        const allBerries = (it.berry || 0) + (it.berry2 || 0) + (it.starfBerry || 0);
        const plateTypes = isBatchView
          ? (loot.plateBoostTypes || [])
          : (extraCfg?.enemyTypes || theme.enemyTypes || []);
        const themeTypeText = plateTypes.map((t) => typeNameMap[t] || t).join("/");
        const geodeLabels = UG_GEODE_CN;
        const geodeTags = geodeLabels
          .map((lbl, idx) => {
            if (idx === 4 && !optsMeta?.megaUnlocked && !g[4]) return "";
            if (!g[idx] && idx !== 4) return "";
            const cls = idx === 4 ? "is-supreme" : idx === 3 ? "is-legend" : idx === 2 ? "is-rare" : "";
            return `<span class="cave-loot-pill ${cls}">${ugIconImgHtml(getUgGeodeIconUrl(idx), lbl, "ug-loot-ic-sm")}<span>${lbl}</span><strong>${fmtVal(g[idx])}</strong></span>`;
          })
          .filter(Boolean)
          .join("");

        const itemChips = [
          it.rareCandy > 0 ? `<div class="cave-loot-chip"><span class="cave-chip-lbl">${ugIconImgHtml(getUgItemIconUrl("rare-candy"), "神奇糖果", "ug-loot-ic-sm")}神奇糖果</span><strong>×${fmtVal(it.rareCandy)}</strong></div>` : "",
          expCandies > 0
            ? `<div class="cave-loot-chip"><span class="cave-chip-lbl">${ugIconImgHtml(getUgItemIconUrl("exp-candy-big"), "经验糖果", "ug-loot-ic-sm")}经验糖果</span><strong>×${fmtVal(expCandies)}</strong><small>${[
                it.expCandyBig > 0 ? `特大 ${fmtVal(it.expCandyBig)}` : "",
                it.expCandyXL > 0 ? `XL ${fmtVal(it.expCandyXL)}` : "",
                it.expCandyM > 0 ? `中 ${fmtVal(it.expCandyM)}` : "",
                it.expCandyS > 0 ? `小 ${fmtVal(it.expCandyS)}` : ""
              ].filter(Boolean).join(" · ")}</small></div>`
            : "",
          allBerries > 0
            ? `<div class="cave-loot-chip"><span class="cave-chip-lbl">${ugIconImgHtml(getUgItemIconUrl("golden-razz-berry"), "树果", "ug-loot-ic-sm")}树果合计</span><strong>×${fmtVal(allBerries)}</strong><small>${[
                it.berry2 > 0 ? `高阶果 ${fmtVal(it.berry2)}` : "",
                it.starfBerry > 0 ? `星桃果 ${fmtVal(it.starfBerry)}` : "",
                it.berry > 0 ? `常规果 ${fmtVal(it.berry)}` : ""
              ].filter(Boolean).join(" · ")}</small></div>`
            : "",
          stones + evoItems > 0
            ? `<div class="cave-loot-chip"><span class="cave-chip-lbl">${ugIconImgHtml(getUgItemIconUrl("fire-stone"), "进化石", "ug-loot-ic-sm")}进化石 / 道具</span><strong>×${fmtVal(stones + evoItems)}</strong><small>石 ${fmtVal(stones)} · 道具 ${fmtVal(evoItems)}</small></div>`
            : "",
          loot.fossils > 0
            ? `<div class="cave-loot-chip is-accent"><span class="cave-chip-lbl">${ugIconImgHtml(getUgItemIconUrl("old-amber"), "化石", "ug-loot-ic-sm")}化石宝可梦</span><strong>×${fmtVal(loot.fossils)}</strong><small>${isExact ? "物种与等级已确定 · 异色领取时判定" : "75F+ 掉落 · 含异色判定"}</small></div>`
            : "",
          loot.plates > 0
            ? `<div class="cave-loot-chip is-gold"><span class="cave-chip-lbl">${ugIconImgHtml(getUgPlateIconUrl(plateTypes[0] || "dragon"), "石板", "ug-loot-ic-sm")}阿尔宙斯石板</span><strong>×${fmtVal(loot.plates)}</strong><small>${isExact ? "本趟已锁定新石板（见下方明细）" : (themeTypeText ? `${esc(themeTypeText)}系石板权重 ×4` : "受主题属性 ×4 加权")}</small></div>`
            : "",
          optsMeta?.kalosDone && loot.megaStoneChance > 0 && g[4] > 0
            ? `<div class="cave-loot-chip is-purple"><span class="cave-chip-lbl">${ugIconImgHtml(getUgGeodeIconUrl(4), "至尊晶洞", "ug-loot-ic-sm")}地下专属 Mega 石</span><strong>${(loot.megaStoneChance * 100).toFixed(1)}%</strong><small>${isBatchView ? "整批合并至少出 1 颗概率" : "开至尊晶洞时判定（10%，10 颗起保底）"}</small></div>`
            : ""
        ].filter(Boolean).join("");

        // Exact named drop breakdown + live recall comparison when reading save slot.res directly
        let exactDetailHtml = "";
        if (isExact && loot.exactDetails) {
          const ed = loot.exactDetails;
          const blocks = [];

          // 1) In-flight recall comparison for single active mining bay
          if (!isBatchView && exactRes && !exactRes.done && exactRes.currentFloor < exactRes.effectiveFloor) {
            const curLt = exactRes.currentLoot || loot;
            const curGeoAll = (curLt.geodes || [0, 0, 0, 0, 0]).reduce((a, b) => a + b, 0);
            const finGeoAll = g.reduce((a, b) => a + b, 0);
            const upRares = exactRes.upcomingRareDrops || [];
            const upRareText = upRares.length
              ? `<div class="cave-recall-warn">⏳ <strong>前方还有高价值掉落（切勿提前召回）：</strong>${upRares.map((ev) => {
                  const icUrl = ev.kind === "plate"
                    ? getUgPlateIconUrl(ev.type)
                    : ev.kind === "fossil"
                      ? getUgFossilIconUrl(ev.id)
                      : getUgGeodeIconUrl(ev.tier);
                  return `<span class="cave-exact-pill ${ev.kind === "plate" ? "is-gold" : ev.kind === "fossil" ? "is-accent" : ev.tier === 4 ? "is-supreme" : "is-legend"}">${ugIconImgHtml(icUrl, "", "ug-loot-ic-xs")}${esc(formatUgRareEventShort(ev))}</span>`;
                }).join("")}</div>`
              : `<div class="cave-recall-safe">✓ 当前层之后暂无石板 / 化石 / 传说及以上晶洞（剩余为常规金币、碎片与低阶晶洞）</div>`;
            blocks.push(`
              <div class="cave-recall-compare">
                <div class="cave-recall-row">
                  <div class="cave-recall-col">
                    <span class="cave-recall-lbl">此刻提前召回（${exactRes.currentFloor}F 已落袋）</span>
                    <strong>₽${(curLt.money || 0).toLocaleString("zh-CN")} · ${curLt.directShards || 0} 直接碎 · 晶洞 ${curGeoAll} 颗</strong>
                    <small>总折算 ${(curLt.shardEq || 0).toLocaleString("zh-CN")} 碎</small>
                  </div>
                  <div class="cave-recall-arrow">→</div>
                  <div class="cave-recall-col is-final">
                    <span class="cave-recall-lbl">等待打完（${exactRes.finalFloor}F 确定带回）</span>
                    <strong>₽${(loot.money || 0).toLocaleString("zh-CN")} · ${loot.directShards || 0} 直接碎 · 晶洞 ${finGeoAll} 颗</strong>
                    <small>总折算 ${(loot.shardEq || 0).toLocaleString("zh-CN")} 碎（+${Math.max(0, (loot.shardEq || 0) - (curLt.shardEq || 0)).toLocaleString("zh-CN")} 碎）</small>
                  </div>
                </div>
                ${upRareText}
              </div>
            `);
          }

          // 2) Full Visual Official-Icon Loot Wall (Plates, Fossils, 5 Geode Tiers, Shards, All Items)
          const wallHtml = renderUgExactLootWall(loot, { isBatch: isBatchView, compact: false });
          if (wallHtml) {
            const fossilNote = (ed.fossils || []).length
              ? `<span class="cave-exact-note">（化石物种与等级出发即定，是否异色在领取时实时判定）</span>`
              : "";
            blocks.push(`
              <div class="cave-exact-wall-wrap">
                <div class="cave-exact-wall-head">
                  <span class="cave-loot-row-label">实机确定奖励清单（图标 + 精确个数）</span>
                  ${fossilNote}
                </div>
                ${wallHtml}
              </div>
            `);
          }

          if (blocks.length) {
            exactDetailHtml = `<div class="cave-exact-detail-box">${blocks.join("")}</div>`;
          }
        }

        const sphVal = isBatchView ? (loot.totalSph || extraCfg?.totalSph || 0) : (simOrLoot?.sph || 0);
        let subText;
        if (isExact && !isBatchView && exactRes) {
          const curClause = (!exactRes.done && exactRes.currentFloor < exactRes.effectiveFloor)
            ? `（当前挖至 <strong>${exactRes.currentFloor}F</strong>）`
            : "";
          const foeTxt = exactRes.lostFoeId ? `·${esc(getMonName(exactRes.lostFoeId))}` : "";
          subText = `起步 <strong>${loot.fromFloor}F</strong> → <strong>实机确定 ${loot.toFloor}F</strong>${curClause}（净推进 ${loot.floorsCleared} 层 · 击破 ${loot.guards} 守卫 · <strong>${esc(exactRes.lostLabel)}${foeTxt}</strong> · 实耗时 ${simOrLoot.durationMin} 分钟 · 倍率 ×${(loot.mult || 1.2).toFixed(2)}）`;
        } else if (isExact && isBatchView) {
          subText = `全部 ${loot.exactBayCount || ""} 槽直读存档 slot.res · 起步 <strong>${loot.fromFloor}F</strong> → 确定均推至 <strong>${extraCfg?.avgFloorExact ?? loot.avgFloor}F</strong>（合计净推进 ${loot.floorsCleared} 层 · 击破 ${loot.guards} 守卫 · 均 ${loot.avgDurationMin}m / 最长 ${loot.maxDurationMin}m）`;
        } else {
          subText = isBatchView
            ? `起步 <strong>${loot.fromFloor}F</strong> → 整批均推至 <strong>${extraCfg?.avgFloorExact ?? loot.avgFloor}F</strong>（合计净推进 ${loot.floorsCleared} 层 · 击破 ${loot.guards} 守卫 · 均 ${loot.avgDurationMin}m / 最长 ${loot.maxDurationMin}m · 倍率 ×${(loot.mult || 1.2).toFixed(2)}）`
            : `起步 <strong>${loot.fromFloor}F</strong> → 均推至 <strong>${loot.toFloor}F</strong>（净推进 ${loot.floorsCleared} 层 · 击破 ${loot.guards} 守卫 · 约 ${simOrLoot.durationMin} 分钟 · 掉落倍率 ×${(loot.mult || 1.2).toFixed(2)}）`;
        }
        const titleBadge = isExact ? `<span class="tag tag-teal cave-exact-badge">🎯 实机直读 · 100%确定</span>` : "";
        const titleText = isExact
          ? `${titleBadge}${esc(labelPrefix)}${isBatchView ? "合并" : ""}确定带回（直读存档 slot.res）`
          : (isBatchView
            ? `${esc(labelPrefix)}合并预计带回（实机 v0.6.422 掉落模型）`
            : `${esc(labelPrefix)}单趟预计带回（实机 v0.6.422 掉落模型）`);
        const totalShardLabel = isExact
          ? (isBatchView ? "整批确定总碎片等值" : "本趟确定总碎片等值")
          : (isBatchView ? "整批总碎片等值" : "单趟总碎片等值");
        const toggleHtml = extraCfg?.toggleHtml || "";

        optCaveLootEl.hidden = false;
        optCaveLootEl.innerHTML = `
          <div class="cave-loot-head">
            <div>
              <div class="cave-loot-title">${titleText}</div>
              <div class="cave-loot-sub">${subText}</div>
            </div>
            <div class="cave-loot-head-actions">
              ${toggleHtml}
              <span class="tag tag-teal">${Number(sphVal).toLocaleString("zh-CN")} 碎/时${isBatchView ? "（整批）" : ""}</span>
            </div>
          </div>
          <div class="cave-loot-kpis">
            <div class="cave-loot-kpi">
              <span class="cave-loot-kpi-label">${isExact ? "确定金币 ₽" : "金币 ₽"}</span>
              <strong class="cave-loot-kpi-val">${(loot.money || 0).toLocaleString("zh-CN")}</strong>
              <span class="cave-loot-kpi-meta">战斗 ${(loot.fightMoney || 0).toLocaleString("zh-CN")} + 挖墙 ${(loot.wallMoney || 0).toLocaleString("zh-CN")}</span>
            </div>
            <div class="cave-loot-kpi">
              <span class="cave-loot-kpi-label cave-chip-lbl">${ugIconImgHtml(getUgItemIconUrl("event-shard"), "活动碎片", "ug-loot-ic-xs")}${isExact ? "确定直接碎片" : "直接活动碎片"}</span>
              <strong class="cave-loot-kpi-val">${fmtVal(loot.directShards)}</strong>
              <span class="cave-loot-kpi-meta">挖墙碎片 + 守卫必掉</span>
            </div>
            <div class="cave-loot-kpi">
              <span class="cave-loot-kpi-label">晶洞折算碎片</span>
              <strong class="cave-loot-kpi-val">${(loot.geodeShardEq || 0).toLocaleString("zh-CN")}</strong>
              <span class="cave-loot-kpi-meta">${isExact ? "晶洞数已确定 · 按开启链式升阶折算" : "含 10%/6%/3% 链式升阶"}</span>
            </div>
            <div class="cave-loot-kpi is-highlight">
              <span class="cave-loot-kpi-label">${totalShardLabel}</span>
              <strong class="cave-loot-kpi-val">${(loot.shardEq || 0).toLocaleString("zh-CN")} 碎</strong>
              <span class="cave-loot-kpi-meta">共${isExact ? "" : "约"} ${fmtVal(totalGeodesNonSupreme)} 颗晶洞${(optsMeta?.megaUnlocked || g[4] > 0) && g[4] > 0 ? ` + 至尊 ${fmtVal(g[4])}` : ""}</span>
            </div>
          </div>
          ${geodeTags ? `<div class="cave-loot-geodes"><span class="cave-loot-row-label">${isExact ? "5 档晶洞确定获得" : "5 档晶洞期望"}</span><div class="cave-loot-pill-row">${geodeTags}</div></div>` : ""}
          ${itemChips ? `<div class="cave-loot-grid">${itemChips}</div>` : ""}
          ${exactDetailHtml}
        `;
      };

      const toUgSpec = (mon, itemRef) => ({
        id: mon.id,
        uid: mon.uid || null,
        level: mon.level || 100,
        rank: mon.rank || 0,
        shiny: Boolean(mon.shiny),
        shinyBonus: mon.shinyBonus,
        godStat: mon.godStat,
        taste: mon.saveTaste || null,
        ban: mon.ban || null,
        tastePct: mon.fromSave ? 0 : (tasteMult - 1),
        tasteStat: mon.saveTaste ? null : ((mon.base?.[1] || 0) >= (mon.base?.[3] || 0) ? "atk" : "spa"),
        _instanceKey: mon.instanceKey || `id:${mon.id}`,
        _item: itemRef || null
      });

      const combineActiveLoot = (evalList) => {
        const valid = evalList.filter((ev) => ev?.valid && ev.loot);
        if (!valid.length) return null;
        const first = valid[0].loot;
        const geodes = [0, 0, 0, 0, 0];
        const items = {};
        for (const k of Object.keys(first.items || {})) items[k] = 0;
        let money = 0, fightMoney = 0, wallMoney = 0, directShards = 0, geodeShardEq = 0, shardEq = 0;
        let fossils = 0, plates = 0, guards = 0, floorsCleared = 0, sumFloor = 0, totalSph = 0, sumDur = 0, maxDur = 0;
        let noMega = 1;
        const plateTypes = new Set();
        const isExact = valid.every((ev) => Boolean(ev.isExact && ev.loot?.isExact));
        const mergedRawItems = {};
        const mergedNewPlates = [];
        const mergedDupPlates = [];
        const mergedFossils = [];
        const mergedRareEvents = [];
        for (const ev of valid) {
          const lt = ev.loot;
          money += lt.money || 0;
          fightMoney += lt.fightMoney || 0;
          wallMoney += lt.wallMoney || 0;
          directShards += lt.directShards || 0;
          geodeShardEq += lt.geodeShardEq || 0;
          shardEq += lt.shardEq || 0;
          fossils += lt.fossils || 0;
          plates += lt.plates || 0;
          guards += lt.guards || 0;
          floorsCleared += lt.floorsCleared || 0;
          sumFloor += ev.avgFloor || 0;
          totalSph += ev.sph || 0;
          sumDur += ev.durationMin || 0;
          if ((ev.durationMin || 0) > maxDur) maxDur = ev.durationMin || 0;
          for (let i = 0; i < 5; i++) geodes[i] += lt.geodes?.[i] || 0;
          for (const k of Object.keys(items)) items[k] += lt.items?.[k] || 0;
          noMega *= Math.max(0, 1 - (lt.megaStoneChance || 0));
          for (const tp of (ev.themeTypes || [])) {
            if (tp !== "normal") plateTypes.add(tp);
          }
          if (lt.exactDetails) {
            for (const [id, cnt] of Object.entries(lt.exactDetails.rawItems || {})) {
              mergedRawItems[id] = (mergedRawItems[id] || 0) + cnt;
            }
            for (const p of (lt.exactDetails.newPlates || [])) mergedNewPlates.push({ ...p, bay: ev.bay });
            for (const p of (lt.exactDetails.dupPlates || [])) mergedDupPlates.push({ ...p, bay: ev.bay });
            for (const f of (lt.exactDetails.fossils || [])) mergedFossils.push({ ...f, bay: ev.bay });
            for (const r of (lt.exactDetails.rareEvents || [])) mergedRareEvents.push({ ...r, bay: ev.bay });
          }
        }
        const n = valid.length;
        return {
          isExact,
          exactBayCount: n,
          fromFloor: Math.min(...valid.map((ev) => ev.fromFloor || 1)),
          toFloor: Math.round(sumFloor / n),
          avgFloor: Math.round(sumFloor / n),
          avgFloorExact: Math.round((sumFloor / n) * 10) / 10,
          floorsCleared: Math.round(floorsCleared * 10) / 10,
          guards: Math.round(guards * 10) / 10,
          mult: first.mult || 1.2,
          money: Math.round(money),
          fightMoney: Math.round(fightMoney),
          wallMoney: Math.round(wallMoney),
          directShards: isExact ? Math.round(directShards) : Math.round(directShards * 10) / 10,
          geodeShardEq: Math.round(geodeShardEq),
          shardEq: Math.round(shardEq),
          geodes: isExact ? geodes.map((v) => Math.round(v)) : geodes.map((v) => Math.round(v * 100) / 100),
          gemsNonSupreme: isExact
            ? Math.round(geodes[0] + geodes[1] + geodes[2] + geodes[3])
            : Math.round((geodes[0] + geodes[1] + geodes[2] + geodes[3]) * 100) / 100,
          fossils: isExact ? Math.round(fossils) : Math.round(fossils * 100) / 100,
          plates: isExact ? Math.round(plates) : Math.round(plates * 100) / 100,
          plateBoostTypes: [...plateTypes],
          megaStoneChance: Math.round((1 - noMega) * 1000) / 1000,
          totalSph: Math.round(totalSph),
          avgDurationMin: Math.round(sumDur / n),
          maxDurationMin: maxDur,
          items: Object.fromEntries(Object.entries(items).map(([k, v]) => [k, isExact ? Math.round(v) : Math.round(v * 100) / 100])),
          exactDetails: isExact
            ? {
                rawItems: mergedRawItems,
                newPlates: mergedNewPlates,
                dupPlates: mergedDupPlates,
                fossils: mergedFossils,
                rareEvents: mergedRareEvents
              }
            : null
        };
      };

      if (isCustomSim && customSimBundle) {
        if (optCaveMultiSquadEl) {
          optCaveMultiSquadEl.hidden = true;
          optCaveMultiSquadEl.innerHTML = "";
        }
        const { themeObj: cThemeObj, themeShort: cThemeShort, effectiveSource: effSrc, slotMeta, optRef, pred } = customSimBundle;
        const cEnemyPills = cThemeObj.enemyTypes.map((t) => typePillHtml(t)).join(" ");

        if (!pred || !pred.valid) {
          optSummaryEl.innerHTML = `
            <div class="opt-kpi-row">
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">自选配队预测 · ${esc(cThemeShort)}</div>
                <div class="opt-kpi-val">等待选择阵容</div>
                <div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap;">${cEnemyPills}</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">快速开始</div>
                <div class="opt-kpi-val">支持 1–3 只自由组合</div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">上方选满 1–3 只宝可梦或点快捷填充即可实时跑实机预测</div>
              </div>
            </div>`;
          if (optCaveCustomDiagEl) {
            optCaveCustomDiagEl.hidden = true;
            optCaveCustomDiagEl.innerHTML = "";
          }
          if (optCaveLootEl) {
            optCaveLootEl.hidden = true;
            optCaveLootEl.innerHTML = "";
          }
          optBestTeamEl.innerHTML = `<div class="cave-live-empty">
            <div>请至少在上方选择 1 只宝可梦，即可调用 v0.6.422 实机引擎预测精确到达层数、关键层达标概率、翻车杀手榜与预计带回掉落。</div>
            <div class="cave-live-empty-actions">
              <button type="button" class="btn btn-primary" data-cave-custom-quick="optimal">📥 载入【${esc(cThemeShort)}】最优队</button>
              <button type="button" class="btn btn-secondary" data-cave-custom-quick="flooded_dragons">🐉 水淹三龙示例(焰白+捷克+帝牙)</button>
            </div>
          </div>`;
          optTableHeadEl.innerHTML = "";
          optTableBodyEl.innerHTML = "";
        } else {
          const ws = pred.wipeStats || { totalWipes: 0, guardWipes: 0, wildWipes: 0, guardWipePct: 0, wildWipePct: 0, topKillers: [] };
          const cmp = pred.comparison;
          let cmpKpiVal = `<span class="tag tag-muted">未开启对照</span>`;
          let cmpKpiSub = "勾选上方「同种子对照最优推荐队」可同种子直比";
          if (cmp && cmp.sim?.valid) {
            const fDelta = Number(cmp.avgFloorDelta || 0);
            const deltaCls = fDelta > 0.05 ? "is-up" : fDelta < -0.05 ? "is-down" : "is-flat";
            const deltaTxt = `${fDelta >= 0 ? "+" : ""}${fDelta.toFixed(1)}F`;
            const sDelta = Number(cmp.shardEqDelta || 0);
            const optNames = (cmp.squad || []).map((s) => `${getMonName(s.id)}${s.shiny ? "★" : ""}`).join(" + ");
            cmpKpiVal = `<strong>${cmp.sim.avgFloorExact}F</strong> <span class="cave-delta ${deltaCls}">${esc(deltaTxt)}</span>`;
            cmpKpiSub = `${esc(optNames || optRef?.label || "推荐最优队")}（碎片 ${sDelta >= 0 ? "+" : ""}${sDelta.toLocaleString("zh-CN")}）`;
          }

          optSummaryEl.innerHTML = `
            <div class="opt-kpi-row">
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">预测平均到达层数 · 【${esc(cThemeShort)}】</div>
                <div class="opt-kpi-val"><span class="tag tag-teal" style="font-size:0.95rem;padding:2px 9px;">${pred.avgFloorExact}F</span> <span style="font-size:0.78rem;color:var(--ink-soft);">中位 ${pred.medianFloor}F</span></div>
                <div style="font-size:0.74rem;color:var(--ink-soft);margin-top:2px;">稳定区间 P25–P75：<strong>${pred.p25Floor}–${pred.p75Floor}F</strong> · 极值 ${pred.minFloor}–${pred.maxFloor}F</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">单趟预计带回等效碎片</div>
                <div class="opt-kpi-val"><strong>${pred.shardEq.toLocaleString("zh-CN")} 碎</strong></div>
                <div style="font-size:0.74rem;color:var(--ink-soft);margin-top:2px;">${pred.sph.toLocaleString("zh-CN")} 碎/时 · 预计耗时 ${pred.durationMin} 分钟 · ₽${(pred.loot?.money || 0).toLocaleString("zh-CN")}</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">翻车归因统计（${pred.runs} 局）</div>
                <div class="opt-kpi-val">野战 <strong>${ws.wildWipePct}%</strong> · 守卫 <strong>${ws.guardWipePct}%</strong></div>
                <div style="font-size:0.74rem;color:var(--ink-soft);margin-top:2px;">野战消耗 ${ws.wildWipes} 次 · 守卫击杀 ${ws.guardWipes} 次${ws.totalWipes < pred.runs ? ` · 通顶 ${pred.runs - ws.totalWipes} 次` : ""}</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">同种子对照${esc(optRef?.label || `【${cThemeShort}】最优队`)}</div>
                <div class="opt-kpi-val">${cmpKpiVal}</div>
                <div style="font-size:0.74rem;color:var(--ink-soft);margin-top:2px;">${cmpKpiSub}</div>
              </div>
            </div>`;

          // Diagnostics panel: Milestones + Top 5 Killers + CRN Strip
          if (optCaveCustomDiagEl) {
            const msRowsHtml = (pred.milestones || []).map((ms) => {
              const pct = Math.max(0, Math.min(100, Number(ms.pct) || 0));
              const cls = pct >= 75 ? "is-high" : pct >= 35 ? "is-mid" : "is-low";
              return `<div class="cave-ms-row">
                <span class="cave-ms-floor">≥ ${ms.floor}F</span>
                <div class="cave-ms-track"><div class="cave-ms-fill ${cls}" style="width:${pct}%"></div></div>
                <span class="cave-ms-pct"><strong>${pct}%</strong> <small>(${ms.count}/${pred.runs})</small></span>
              </div>`;
            }).join("");

            const killersHtml = (ws.topKillers && ws.topKillers.length)
              ? ws.topKillers.map((k, kIdx) => {
                  const kName = getMonName(k.id);
                  const kInfo = SIM?.monInfo?.(k.id);
                  const kTypes = (kInfo?.t || []).map((t) => typePillHtml(t)).join(" ");
                  const sprUrl = getPokeSpriteUrl(k.id, false);
                  return `<div class="cave-killer-row ${kIdx === 0 ? "is-top" : ""}">
                    <span class="cave-killer-rank">${kIdx + 1}</span>
                    <img class="cave-killer-sprite" src="${sprUrl}" alt="${esc(kName)}" loading="lazy" data-img-err="dim" />
                    <div class="cave-killer-info">
                      <button type="button" class="pk-name-link" data-qdex-id="${k.id}">${esc(kName)}</button>
                      <span class="tag ${k.isGuard ? "tag-red" : "tag-muted"}">${k.isGuard ? "守卫 2×" : "野怪"}</span>
                      ${kTypes}
                    </div>
                    <div class="cave-killer-stat"><strong>${k.pct}%</strong> · ${k.count}次${k.avgFloor ? ` · 均${k.avgFloor}F` : ""}</div>
                  </div>`;
                }).join("")
              : `<div class="cave-ctrl-hint">🎉 本次 ${pred.runs} 局模拟全程零团灭，全部顺利通关！</div>`;

            let crnStripHtml = "";
            if (cmp && cmp.sim?.valid) {
              const fDelta = Number(cmp.avgFloorDelta || 0);
              const sDelta = Number(cmp.shardEqDelta || 0);
              const sphDelta = Number(cmp.sphDelta || 0);
              const fCls = fDelta > 0.05 ? "is-up" : fDelta < -0.05 ? "is-down" : "is-flat";
              const sCls = sDelta > 0 ? "is-up" : sDelta < 0 ? "is-down" : "is-flat";
              const optChips = (cmp.squad || []).map((sp) => {
                const nm = getMonName(sp.id);
                return `<span class="cave-crn-chip">${renderMemberSpriteHtml(sp.id, nm, sp.shiny)}<span>${esc(nm)}${sp.shiny ? "★" : ""}</span></span>`;
              }).join("");
              crnStripHtml = `<div class="cave-crn-strip">
                <div class="cave-crn-left">
                  <strong>⚔️ 同种子对照 · ${esc(optRef?.label || `【${cThemeShort}】最优队`)}</strong>
                  <div class="cave-crn-mons">${optChips}</div>
                </div>
                <div class="cave-crn-metrics">
                  <span class="tag tag-cobalt">推荐均 ${cmp.sim.avgFloorExact}F · ${cmp.sim.shardEq.toLocaleString("zh-CN")}碎 · ${cmp.sim.sph.toLocaleString("zh-CN")}/时</span>
                  <span class="cave-delta ${fCls}">层数 ${fDelta >= 0 ? "+" : ""}${fDelta.toFixed(1)}F</span>
                  <span class="cave-delta ${sCls}">碎片 ${sDelta >= 0 ? "+" : ""}${sDelta.toLocaleString("zh-CN")}</span>
                  <span class="cave-delta ${sphDelta >= 0 ? "is-up" : "is-down"}">效率 ${sphDelta >= 0 ? "+" : ""}${sphDelta.toLocaleString("zh-CN")}/时</span>
                  <button type="button" class="cave-ctrl-btn is-preset" data-cave-custom-quick="optimal">📥 载入此最优队</button>
                </div>
              </div>`;
            }

            optCaveCustomDiagEl.hidden = false;
            optCaveCustomDiagEl.innerHTML = `
              <div class="cave-custom-diag-grid">
                <div class="cave-milestone-card">
                  <div class="cave-diag-card-head">
                    <span>📊 关键层数达标概率</span>
                    <span class="cave-diag-card-sub">起步 ${pred.fromFloor}F · ${pred.runs} 局分布 · 种子 #${pred.seed}</span>
                  </div>
                  <div class="cave-milestone-grid">${msRowsHtml}</div>
                </div>
                <div class="cave-killer-card">
                  <div class="cave-diag-card-head">
                    <span>💀 翻车杀手榜 Top 5</span>
                    <span class="cave-diag-card-sub">共 ${ws.totalWipes} 次团灭（野战 ${ws.wildWipePct}% / 守卫 ${ws.guardWipePct}%）</span>
                  </div>
                  <div class="cave-killer-strip">${killersHtml}</div>
                </div>
              </div>
              ${crnStripHtml}
            `;
          }

          renderCaveLootCard(
            pred.sim,
            `自选配队 · ${cThemeShort}`,
            { megaUnlocked: true, kalosDone: customKalosDone, arceusUnlocked: customArceusUnlocked },
            { isBatchView: false, enemyTypes: cThemeObj.enemyTypes }
          );

          const customBanner = `<div class="cave-selected-banner">
            <span>自选配队成员详细解析 · <strong>【${esc(cThemeShort)}】</strong>（敌方：${cEnemyPills}）</span>
            <span>${effSrc === "save" ? "按存档真实个体练度与口味模拟（普通/闪光严格隔离）" : "按全图鉴自定义练度与口味模拟"}</span>
          </div>`;

          const customCardsHtml = (pred.squad || []).map((sp, i) => {
            const meta = slotMeta[i];
            const sl = meta?.slot;
            const nm = getMonName(sp.id);
            const mu = pred.matchups?.[i] || getMatchup(sp, cThemeObj.id, customMaxWildDex);
            let monObj = null;
            if (effSrc === "save" && sl?.fromSave) {
              monObj = {
                id: sp.id,
                uid: sp.uid || null,
                level: sp.level,
                rank: sp.rank,
                shiny: Boolean(sp.shiny),
                shinyBonus: sp.shinyBonus,
                taste: sp.taste || null,
                activity: sl.saveActivity || "",
                activityTheme: sl.saveActivityTheme || ""
              };
            }
            const tasteDisp = sp.taste
              ? formatSaveTasteShort(sp.taste)
              : (sp.tasteStat ? (CUSTOM_TASTE_OPTIONS.find((t) => t.id === sp.tasteStat)?.label || "主攻 +20%") : "无口味加成");
            const sbTag = sp.shiny ? ` ★+${Math.round((sp.shinyBonus || 0) * 100)}%` : "";
            const usedBadge = (effSrc === "save" && sl?.saveUsedToday) ? `<span class="tag tag-red">今日已派</span>` : "";
            return renderRichPokeCard({
              id: sp.id,
              name: nm,
              slotLabel: `自选#${(meta?.slotIdx ?? i) + 1}`,
              slotTone: i === 0 ? "" : "is-gold",
              badgeHtml: `<span class="tag tag-teal">${esc(cThemeShort)}</span><span class="tag tag-cobalt">Lv.${sp.level} R${sp.rank}${esc(sbTag)}</span>${usedBadge}`,
              shiny: Boolean(sp.shiny),
              mon: monObj,
              fromSave: Boolean(monObj),
              flavorOverride: tasteDisp,
              extraBannerHtml: renderCaveMatchupBanner(mu, cThemeShort),
              reason: `自选槽 #${(meta?.slotIdx ?? i) + 1} · 本队 ${pred.runs} 局均 ${pred.avgFloorExact}F（中位 ${pred.medianFloor}F · P25–P75 ${pred.p25Floor}–${pred.p75Floor}F）${mu?.summaryText ? ` · ${mu.summaryText}` : ""}`,
              metaLeft: `本队均 <strong>${pred.avgFloorExact}F</strong> · ${pred.shardEq.toLocaleString("zh-CN")}碎`,
              metaRight: `${pred.sph.toLocaleString("zh-CN")}/时 · ${pred.durationMin}m`
            });
          }).join("");

          optBestTeamEl.innerHTML = customBanner + customCardsHtml;

          optTableHeadEl.innerHTML = `<th>队伍 / 槽位</th><th>宝可梦</th><th>练度与口味</th><th>属性</th><th>主题防御与依据</th><th>均层 / 稳定区间</th><th>单趟碎片 / 效率</th>`;
          const customRows = (pred.squad || []).map((sp, i) => {
            const nm = getMonName(sp.id);
            const mu = pred.matchups?.[i] || getMatchup(sp, cThemeObj.id, customMaxWildDex);
            const types = SIM?.monInfo?.(sp.id)?.t || [];
            const tDisp = sp.taste
              ? formatSaveTasteShort(sp.taste)
              : (sp.tasteStat ? (CUSTOM_TASTE_OPTIONS.find((t) => t.id === sp.tasteStat)?.short || "+20%") : "无口味");
            return `<tr>
              <td class="boss-id"><span class="tag tag-purple">自选 #${i + 1}</span></td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${sp.id}">${esc(nm)}</button>${sp.shiny ? " ★" : ""}</td>
              <td><span class="tag tag-cobalt">Lv.${sp.level} R${sp.rank}${sp.shiny ? ` ★+${Math.round((sp.shinyBonus || 0) * 100)}%` : ""}</span> <span class="tag tag-muted">${esc(tDisp)}</span></td>
              <td>${types.map((t) => typePillHtml(t)).join(" ")}</td>
              <td>${renderCaveMatchupChips(mu, false) || "—"}</td>
              <td><span class="tag tag-teal">${pred.avgFloorExact}F</span> · ${pred.p25Floor}–${pred.p75Floor}F</td>
              <td><strong>${pred.shardEq.toLocaleString("zh-CN")} 碎</strong> · ${pred.sph.toLocaleString("zh-CN")}/时</td>
            </tr>`;
          });
          const cmpRows = (cmp?.squad || []).map((sp, i) => {
            const nm = getMonName(sp.id);
            const mu = getMatchup(sp, cThemeObj.id, customMaxWildDex);
            const types = SIM?.monInfo?.(sp.id)?.t || [];
            const tDisp = sp.taste
              ? formatSaveTasteShort(sp.taste)
              : (sp.tasteStat ? (CUSTOM_TASTE_OPTIONS.find((t) => t.id === sp.tasteStat)?.short || "+20%") : "无口味");
            return `<tr>
              <td class="boss-id"><span class="tag tag-gold">推荐最优 #${i + 1}</span></td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${sp.id}">${esc(nm)}</button>${sp.shiny ? " ★" : ""}</td>
              <td><span class="tag tag-cobalt">Lv.${sp.level} R${sp.rank}${sp.shiny ? ` ★+${Math.round((sp.shinyBonus || 0) * 100)}%` : ""}</span> <span class="tag tag-muted">${esc(tDisp)}</span></td>
              <td>${types.map((t) => typePillHtml(t)).join(" ")}</td>
              <td>${renderCaveMatchupChips(mu, false) || "—"}</td>
              <td><span class="tag tag-cobalt">${cmp.sim.avgFloorExact}F</span> · ${cmp.sim.minFloor}–${cmp.sim.maxFloor}F</td>
              <td><strong>${cmp.sim.shardEq.toLocaleString("zh-CN")} 碎</strong> · ${cmp.sim.sph.toLocaleString("zh-CN")}/时</td>
            </tr>`;
          });
          optTableBodyEl.innerHTML = [...customRows, ...cmpRows].join("");
        }
      } else if (isLiveBays) {
        if (!isSavePool) {
          optSummaryEl.innerHTML = `
            <div class="opt-kpi-row">
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">实机槽位实况续配</div>
                <div class="opt-kpi-val">${importedSave ? "当前为全图鉴池" : "等待同步存档"}</div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">同步存档后自动读取在洞队伍与空闲槽排队主题</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">全自动续配循环</div>
                <div class="opt-kpi-val">派队 / 收菜 → 刷新即更新</div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">自动排除今日冷却与在洞个体，零重复 UID</div>
              </div>
            </div>`;
          if (optCaveMultiSquadEl) {
            optCaveMultiSquadEl.hidden = false;
            optCaveMultiSquadEl.innerHTML = `<div class="cave-live-empty">
              <div>${importedSave
                ? "当前候选池处于「全图鉴满配」模式，切回「我的存档最优解」即可读取你的实机洞窟槽位与下波排队主题。"
                : "尚未同步游戏存档。导入 JSON 或开启油猴脚本点击「🔄 读取存档」，即可自动读取你的实机槽位、在洞队伍倒计时、预计带回收益，并为所有空闲槽自动联合续配！"}</div>
              <div class="cave-live-empty-actions">
                ${importedSave
                  ? `<button type="button" class="btn btn-primary" data-cave-use-save-pool="1">📡 切回我的存档槽位</button>`
                  : `<button type="button" class="btn btn-primary" data-cave-refresh-save="1">🔄 立即同步 / 导入存档</button>`}
                <button type="button" class="btn btn-secondary" data-cave-target="${CAVE_AUTO_BATCH_ID}">🎯 查看自由跨主题联排</button>
              </div>
            </div>`;
          }
          if (optCaveLootEl) {
            optCaveLootEl.hidden = true;
            optCaveLootEl.innerHTML = "";
          }
          optBestTeamEl.innerHTML = "";
          optTableHeadEl.innerHTML = "";
          optTableBodyEl.innerHTML = "";
        } else {
          const megaUnlocked = true;
          const kalosDone = Boolean(importedSave.kalosDone);
          const arceusUnlocked = Boolean(importedSave.arceusUnlocked);
          const stoneDry = importedSave.underStoneDry || 0;
          const remainingMegaStones = Math.max(0, 6 - (importedSave.underFoundStones || 0));
          const remainingPlates = Math.max(0, 17 - (importedSave.underPlates?.length || 0));
          const maxWildDex = importedSave.maxWildDex || 649;

          // Map active save slots onto exact bay indices 0..slotsMax-1
          const activeByBay = new Map();
          const unassignedActive = [];
          for (const sl of activeSlots) {
            const bIdx = Number.isInteger(sl.bay) ? sl.bay : null;
            if (bIdx !== null && bIdx >= 0 && bIdx < slotsMax && !activeByBay.has(bIdx)) {
              activeByBay.set(bIdx, sl);
            } else {
              unassignedActive.push(sl);
            }
          }
          for (const sl of unassignedActive) {
            for (let b = 0; b < slotsMax; b++) {
              if (!activeByBay.has(b)) {
                activeByBay.set(b, sl);
                break;
              }
            }
          }

          const activeMiningUidSet = new Set();
          for (const sl of activeSlots) {
            for (const m of (sl.mons || [])) {
              if (m?.uid) activeMiningUidSet.add(String(m.uid));
            }
          }
          for (const m of (importedSave.mons || [])) {
            if (m?.activity === "underground" && m.uid) activeMiningUidSet.add(String(m.uid));
          }

          const excludeUidSet = new Set([...activeMiningUidSet, ...candyRunSet]);
          if (sameUnderDay && caveBatchExcludeUsedToday) {
            for (const u of usedTodaySet) excludeUidSet.add(String(u));
          }

          // Resolve exact bay themes from save.under.next (fallback to unused canonical theme only if missing)
          const claimedThemes = new Set();
          for (let b = 0; b < slotsMax; b++) {
            const nt = normalizeCaveThemeKey(underNext[String(b)] || "");
            if (nt && themeById.has(nt)) claimedThemes.add(nt);
            const actSl = activeByBay.get(b);
            if (actSl) {
              const at = normalizeCaveThemeKey(actSl.theme);
              if (at && themeById.has(at)) claimedThemes.add(at);
            }
          }
          const bayDescriptors = [];
          for (let b = 0; b < slotsMax; b++) {
            const actSl = activeByBay.get(b) || null;
            const rawNext = underNext[String(b)] || "";
            const normNext = normalizeCaveThemeKey(rawNext);
            const hasExactNext = Boolean(normNext && themeById.has(normNext));
            let resolvedNext = hasExactNext ? normNext : "";
            let themeInferred = false;
            if (!resolvedNext && (!actSl || caveLivePreviewNext)) {
              const unused = CAVE_ALL_THEMES.find((t) => !claimedThemes.has(t)) || CAVE_ALL_THEMES[b % CAVE_ALL_THEMES.length];
              resolvedNext = unused;
              claimedThemes.add(unused);
              themeInferred = true;
            }
            bayDescriptors.push({
              bay: b,
              activeSlot: actSl,
              nextTheme: resolvedNext,
              hasExactNext,
              themeInferred
            });
          }

          const nextSig = bayDescriptors.map((d) => `${d.bay}:${d.nextTheme}`).join(",");
          const activeSig = activeSlots
            .map((sl) => `${sl.bay ?? ""}:${sl.theme}:${sl.from}:${sl.start}:${sl.end}:${sl.recalled ? 1 : 0}:${sl.recalledAt || 0}:${sl.res ? `${sl.res.floors}:${sl.res.loot?.length || 0}:${sl.res.lost || ""}` : "mc"}:${(sl.mons || []).map((m) => `${m.uid || m.id}:${m.level}:${m.rank}:${m.shiny ? 1 : 0}`).join(".")}`)
            .join(";");
          const usedSig = [...excludeUidSet].sort().join(",");
          const liveBaysCache = (window._caveLiveBaysCache ||= new Map());
          const liveCacheKey = [
            computeSaveSig(),
            importedSave.underBest || 0,
            slotsMax,
            fromFloor,
            caveBatchObjective,
            caveBatchExcludeUsedToday ? 1 : 0,
            caveLivePreviewNext ? 1 : 0,
            kalosDone ? 1 : 0,
            arceusUnlocked ? 1 : 0,
            stoneDry,
            remainingMegaStones,
            remainingPlates,
            maxWildDex,
            nextSig,
            activeSig,
            usedSig
          ].join("|");

          const monsByUid = new Map();
          for (const m of (importedSave.mons || [])) {
            if (m?.uid) monsByUid.set(String(m.uid), m);
          }
          const evalActiveBay = (desc, nowMs) => SIM.evaluateActiveUndergroundSlot(
            { ...desc.activeSlot, bay: desc.bay },
            {
              nowMs,
              runs: 14,
              maxWildDex,
              megaUnlocked,
              kalosDone,
              stoneDry,
              remainingMegaStones,
              remainingPlates,
              ownedPlates: importedSave.underPlates || [],
              monsByUid
            }
          );

          let cachedLive = liveBaysCache.get(liveCacheKey);
          if (!cachedLive) {
            const activeEvalsByBay = new Map();
            const nowEvalMs = Date.now();
            for (const desc of bayDescriptors) {
              if (!desc.activeSlot || !SIM?.evaluateActiveUndergroundSlot) continue;
              activeEvalsByBay.set(desc.bay, evalActiveBay(desc, nowEvalMs));
            }

            let excludedCooldownCount = 0;
            const rawInstances = getSaveCaveInstances().filter((m) => {
              const uid = m.instanceKey?.startsWith("uid:") ? m.instanceKey.slice(4) : (m.uid || "");
              if (uid && activeMiningUidSet.has(String(uid))) return false;
              if (restingGods.has(dispatchKey(m)) || (uid && candyRunSet.has(String(uid)))) return false;
              if (sameUnderDay && caveBatchExcludeUsedToday && uid && usedTodaySet.has(String(uid))) {
                excludedCooldownCount++;
                return false;
              }
              return true;
            });
            const powerOf = (m) => {
              const bst = (m.base || []).reduce((a, b) => a + (Number(b) || 0), 0);
              return (m.level >= 100 ? 1e8 : 0) + (m.rank || 0) * 1e6 + (m.level || 1) * 5e3 + (m.shiny ? 2000 : 0) + bst;
            };
            rawInstances.sort((a, b) => powerOf(b) - powerOf(a));
            const spCounts = new Map();
            const shortlistedMons = [];
            for (const m of rawInstances) {
              const cnt = spCounts.get(m.id) || 0;
              if (cnt >= 4) continue;
              spCounts.set(m.id, cnt + 1);
              shortlistedMons.push(m);
              if (shortlistedMons.length >= 140) break;
            }
            const poolItems = shortlistedMons.map((m) => ({
              mon: m,
              tasteRec: getTasteRec(m.base || [90, 90, 90, 90, 90, 90]),
              bestMoveLabel: m.moves?.[0]?.[3] || "主攻"
            }));
            const specs = poolItems.map((it) => toUgSpec(it.mon, it));

            const idleAssigned = bayDescriptors
              .filter((d) => !d.activeSlot && d.nextTheme)
              .map((d) => ({ bay: d.bay, theme: d.nextTheme }));
            const activeNextAssigned = bayDescriptors
              .filter((d) => d.activeSlot && d.nextTheme)
              .map((d) => ({ bay: d.bay, theme: d.nextTheme }));
            const allNextAssigned = bayDescriptors
              .filter((d) => d.nextTheme)
              .map((d) => ({ bay: d.bay, theme: d.nextTheme }));

            const optCommon = {
              excludeUids: excludeUidSet,
              objective: caveBatchObjective,
              fromFloor,
              runs: 14,
              megaUnlocked,
              kalosDone,
              arceusUnlocked,
              stoneDry,
              remainingMegaStones,
              remainingPlates,
              maxWildDex,
              allowMultiMega: false,
              allowDupSpecies: false
            };

            let liveBatchCall = null;
            if (caveLivePreviewNext && activeSlots.length > 0) {
              if (allNextAssigned.length) {
                liveBatchCall = { role: "dispatch", opts: { ...optCommon, assignedBays: allNextAssigned } };
              }
            } else if (idleAssigned.length) {
              liveBatchCall = {
                role: "dispatch",
                opts: {
                  ...optCommon,
                  assignedBays: idleAssigned,
                  previewNextBays: activeNextAssigned.length ? activeNextAssigned : null,
                  previewExcludeAssigned: true,
                  previewRuns: 10
                }
              };
            } else if (activeNextAssigned.length) {
              liveBatchCall = {
                role: "nextWave",
                opts: { ...optCommon, assignedBays: activeNextAssigned, runs: 12 }
              };
            }

            if (liveBatchCall && canUseUgWorker() && SIM?.optimizeUndergroundBatch) {
              const myEpoch = ugWorkerEpoch;
              const objMetaPending = CAVE_BATCH_OBJECTIVES.find((o) => o.id === caveBatchObjective) || CAVE_BATCH_OBJECTIVES[0];
              const preserveOld = window._activeCaveTheme === CAVE_LIVE_BAYS_ID && Boolean(optCaveMultiSquadEl?.innerHTML?.trim());
              window._activeCaveTheme = CAVE_LIVE_BAYS_ID;
              renderCaveComputingState(
                caveLivePreviewNext ? `预演收完后全 ${slotsMax} 槽续配` : `求解 ${slotsMax} 槽实况与下波续配`,
                `目标：${objMetaPending.short} · 起步 ${fromFloor}F`,
                preserveOld
              );
              window.POKECATCH_UG_WORKER.optimizeBatchAsync(specs, liveBatchCall.opts, {
                channel: "cave-main",
                cacheKey: `ep${myEpoch}|live|${liveBatchCall.role}|${liveCacheKey}`
              }).then((res) => {
                if (!res || res.stale) return;
                if (myEpoch !== ugWorkerEpoch) return;
                let rawBatch = res.ok && res.result ? res.result : null;
                if (!rawBatch) {
                  try {
                    rawBatch = SIM.optimizeUndergroundBatch(specs, liveBatchCall.opts);
                  } catch (_) {
                    clearCavePendingVisuals();
                    return;
                  }
                }
                const dispatchBatch = liveBatchCall.role === "dispatch" ? rawBatch : null;
                const nextWaveBatch = liveBatchCall.role === "dispatch"
                  ? (dispatchBatch?.nextWavePreview || null)
                  : rawBatch;
                const freshLive = {
                  activeEvalsByBay,
                  dispatchBatch,
                  nextWaveBatch,
                  excludedCooldownCount,
                  poolCount: poolItems.length,
                  excludeUidList: [...excludeUidSet]
                };
                if (liveBaysCache.size > 20) liveBaysCache.clear();
                liveBaysCache.set(liveCacheKey, freshLive);
                if (myRenderSeq !== ugRenderSeq) return;
                if (activeOptMode === "cave" && (optTargetEl?.value || defaultCaveTarget) === CAVE_LIVE_BAYS_ID) {
                  clearCavePendingVisuals();
                  renderOptimizer();
                }
              });
              return;
            }

            let dispatchBatch = null;
            let nextWaveBatch = null;
            if (liveBatchCall && SIM?.optimizeUndergroundBatch) {
              const syncBatch = SIM.optimizeUndergroundBatch(specs, liveBatchCall.opts);
              if (liveBatchCall.role === "dispatch") {
                dispatchBatch = syncBatch;
                nextWaveBatch = dispatchBatch?.nextWavePreview || null;
              } else {
                nextWaveBatch = syncBatch;
              }
            }

            cachedLive = {
              activeEvalsByBay,
              dispatchBatch,
              nextWaveBatch,
              excludedCooldownCount,
              poolCount: poolItems.length,
              excludeUidList: [...excludeUidSet]
            };
            if (liveBaysCache.size > 20) liveBaysCache.clear();
            liveBaysCache.set(liveCacheKey, cachedLive);
          }

          const { activeEvalsByBay, dispatchBatch, nextWaveBatch, excludedCooldownCount } = cachedLive;
          const nowRenderMs = Date.now();
          // Always refresh live currentFloor / recall comparison for slots carrying exact slot.res (<0.2ms, zero Monte Carlo)
          if (SIM?.evaluateActiveUndergroundSlot) {
            for (const desc of bayDescriptors) {
              if (desc.activeSlot?.res) {
                activeEvalsByBay.set(desc.bay, evalActiveBay(desc, nowRenderMs));
              }
            }
          }
          const dispatchByBay = new Map();
          for (const sq of (dispatchBatch?.squads || [])) {
            if (sq.bay !== undefined && sq.bay !== null) dispatchByBay.set(sq.bay, sq);
          }
          const nextWaveByBay = new Map();
          for (const sq of (nextWaveBatch?.squads || [])) {
            if (sq.bay !== undefined && sq.bay !== null) nextWaveByBay.set(sq.bay, sq);
          }

          window._activeCaveTheme = CAVE_LIVE_BAYS_ID;
          window._caveLiveBaysLast = {
            previewMode: caveLivePreviewNext && activeSlots.length > 0,
            slotsMax,
            bayDescriptors,
            activeEvalsByBay,
            dispatchBatch,
            nextWaveBatch,
            dispatchByBay,
            nextWaveByBay,
            excludeUids: [...excludeUidSet]
          };

          const isPreviewMode = caveLivePreviewNext && activeSlots.length > 0;
          let readyClaimCount = 0;
          for (const desc of bayDescriptors) {
            if (desc.activeSlot) {
              const ri = formatCaveRemaining(desc.activeSlot.end, desc.activeSlot.recalled, nowRenderMs);
              if (ri.ready) readyClaimCount++;
            }
          }

          // Choose inspected bay cleanly
          let inspectedBay = Number.isInteger(caveLiveInspectBay) && caveLiveInspectBay >= 0 && caveLiveInspectBay < slotsMax
            ? caveLiveInspectBay
            : null;
          if (inspectedBay === null) {
            const firstIdle = bayDescriptors.find((d) => !d.activeSlot);
            inspectedBay = (!isPreviewMode && firstIdle) ? firstIdle.bay : 0;
          }
          caveLiveInspectBay = inspectedBay;

          const activeEvalList = bayDescriptors
            .map((d) => activeEvalsByBay.get(d.bay))
            .filter((ev) => ev?.valid);
          const combinedActiveLoot = combineActiveLoot(activeEvalList);
          const dispatchSquads = dispatchBatch?.squads || [];
          const dispatchLoot = dispatchBatch?.totalLoot || null;
          const dispatchSum = dispatchBatch?.summary || {};
          const objMeta = CAVE_BATCH_OBJECTIVES.find((o) => o.id === caveBatchObjective) || CAVE_BATCH_OBJECTIVES[0];

          // Top KPIs
          const allActiveExact = Boolean(combinedActiveLoot?.isExact);
          const kpiMainLoot = (dispatchLoot && (isPreviewMode || dispatchSquads.length > 0)) ? dispatchLoot : combinedActiveLoot;
          const kpiFloorText = (dispatchSquads.length > 0)
            ? `<span class="tag tag-teal">均 ${dispatchSum.avgFloorExact ?? dispatchSum.avgFloor}F</span> <span style="font-size:0.78rem;color:var(--ink-soft);">最高 ${dispatchSum.maxFloor}F</span>`
            : combinedActiveLoot
              ? (allActiveExact
                ? `<span class="tag tag-teal">🎯 确定均 ${combinedActiveLoot.avgFloorExact}F</span>`
                : `<span class="tag tag-gold">在洞均 ${combinedActiveLoot.avgFloorExact}F</span>`)
              : "—";
          const kpiModeLabel = isPreviewMode
            ? `收完后全 ${slotsMax} 槽下波预演`
            : `${slotsMax} 槽（待派 ${idleBays} · 挖矿中 ${activeSlots.length}）`;
          const kpiRightVal = readyClaimCount > 0 && !isPreviewMode
            ? `<span class="tag tag-teal">✅ ${readyClaimCount} 槽已完成可收取</span>`
            : `${(dispatchSum.totalSph || combinedActiveLoot?.totalSph || 0).toLocaleString("zh-CN")} 碎/时`;
          const kpiRightSub = readyClaimCount > 0 && !isPreviewMode
            ? "游戏内收取并点「🔄 刷新存档续配」自动换新队"
            : (allActiveExact && !dispatchSquads.length
              ? `实机直读 slot.res · 已排除 ${excludeUidSet.size} 只不可用个体`
              : `已排除 ${excludeUidSet.size} 只不可用个体 · 零重复 UID`);

          optSummaryEl.innerHTML = `
            <div class="opt-kpi-row">
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">实机槽位实况 · ${poolLabel}</div>
                <div class="opt-kpi-val"><strong>${esc(kpiModeLabel)}</strong></div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">剩余 ${remainingRuns}/${perDay} 趟 · 优化：${esc(objMeta.short)}</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">${isPreviewMode ? "下波全槽预计均层" : (dispatchSquads.length ? "空闲待派预计均层" : (allActiveExact ? "在洞队伍实机确定均层" : "在洞队伍预计均层"))}</div>
                <div class="opt-kpi-val">${kpiFloorText}</div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">起步 ${fromFloor}F${activeSlots.length && !isPreviewMode && combinedActiveLoot ? ` · ${allActiveExact ? "在洞确定均" : "在洞预计均"} ${combinedActiveLoot.avgFloorExact}F` : ""}</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">${isPreviewMode ? "下波预计总带回碎片" : (dispatchSquads.length ? "待派槽预计带回碎片" : (allActiveExact ? "在洞槽实机确定带回" : "在洞槽预计带回碎片"))}</div>
                <div class="opt-kpi-val">${kpiMainLoot ? `<strong>${kpiMainLoot.shardEq.toLocaleString("zh-CN")} 碎</strong>` : "—"}</div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${kpiMainLoot ? `₽${kpiMainLoot.money.toLocaleString("zh-CN")} · 晶洞 ${kpiMainLoot.isExact ? Math.round(kpiMainLoot.gemsNonSupreme ?? 0) : fmtDrop(kpiMainLoot.gemsNonSupreme ?? 0)}` : "暂无可用队伍"}</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">${readyClaimCount > 0 && !isPreviewMode ? "收取提醒 · 自动续配" : "联合续配效率"}</div>
                <div class="opt-kpi-val">${kpiRightVal}</div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${esc(kpiRightSub)}</div>
              </div>
            </div>`;

          // Render Bay Cards Grid
          if (optCaveMultiSquadEl) {
            optCaveMultiSquadEl.hidden = false;
            optCaveMultiSquadEl.innerHTML = bayDescriptors.map((desc) => {
              const b = desc.bay;
              const isActCard = b === inspectedBay;

              // ACTIVE BAY CARD (live mode, not preview)
              if (desc.activeSlot && !isPreviewMode) {
                const sl = desc.activeSlot;
                const ev = activeEvalsByBay.get(b);
                const actThemeId = ev?.theme || normalizeCaveThemeKey(sl.theme);
                const actThemeObj = themeById.get(actThemeId) || caveThemeTargets[0];
                const actThemeShort = CAVE_THEME_SHORT[actThemeId] || getUndergroundThemeCn(sl.theme);
                const actTypeText = actThemeObj.enemyTypes.map((t) => typeNameMap[t] || t).join("/");
                const actIsHard = CAVE_HARD_THEMES.has(actThemeId);
                const remInfo = formatCaveRemaining(sl.end, sl.recalled, nowRenderMs);
                const stMs = Number(sl.start) || 0;
                const enMs = Number(sl.end) || 0;
                const pct = remInfo.ready
                  ? 100
                  : (enMs > stMs ? Math.max(0, Math.min(99, Math.round(((nowRenderMs - stMs) / (enMs - stMs)) * 100))) : 0);
                const squadList = ev?.squad?.length ? ev.squad : (sl.mons || []).map((m) => ({
                  ...m,
                  types: SIM?.monInfo?.(m.id)?.t || [],
                  matchup: getMatchup(m, actThemeId, maxWildDex)
                }));

                const membersHtml = squadList.map((m) => {
                  const mName = getMonName(m.id);
                  const lvMeta = `Lv.${m.level || 100}${m.rank ? ` R${m.rank}` : ""}${m.shiny ? " ★" : ""}`;
                  const typesHtml = (m.types || []).map((t) => typePillHtml(t)).join("");
                  const muHtml = renderCaveMatchupChips(m.matchup || getMatchup(m, actThemeId, maxWildDex), true);
                  return `<div class="cave-member-chip has-mu${m.shiny ? " is-shiny" : ""}">
                    <div class="cave-member-top">
                      ${renderMemberSpriteHtml(m.id, mName, m.shiny)}
                      <div class="cave-member-info">
                        <span class="cave-member-name">${esc(mName)}${m.shiny ? " ★" : ""}</span>
                        <span class="cave-member-lv">${esc(lvMeta)}</span>
                        ${typesHtml ? `<div class="cave-member-types">${typesHtml}</div>` : ""}
                      </div>
                    </div>
                    ${muHtml}
                  </div>`;
                }).join("");

                const isEvExact = Boolean(ev?.isExact && ev?.exactRes);
                const actGeodes = ev?.loot?.geodes ? ev.loot.geodes.slice(0, 4).reduce((a, c) => a + c, 0) : 0;
                const actSupreme = ev?.loot?.geodes?.[4] || 0;
                const footLeft = isEvExact
                  ? `🎯 确定带回 ${ev.shardEq.toLocaleString("zh-CN")} 碎 · 晶洞 ${Math.round(actGeodes)}${actSupreme > 0 ? `+至${Math.round(actSupreme)}` : ""} · ₽${(ev.loot?.money || 0).toLocaleString("zh-CN")}`
                  : (ev?.valid
                    ? `预计带回 ${ev.shardEq.toLocaleString("zh-CN")} 碎 · 晶洞 ${fmtDrop(actGeodes)} · ₽${(ev.loot?.money || 0).toLocaleString("zh-CN")}`
                    : `起点 ${Math.max(1, Math.trunc(Number(sl.from) || 1))}F`);
                const footRight = ev?.valid
                  ? `${ev.sph.toLocaleString("zh-CN")}/时 · ${isEvExact ? "实耗时" : "约"} ${ev.durationMin}m`
                  : "点击查看详情";

                let exactFloorBadgeHtml = ev?.valid
                  ? `<span class="cave-squad-floor">预计均 ${ev.avgFloor}F</span>`
                  : `<span class="cave-squad-floor">起点 ${Math.max(1, Math.trunc(Number(sl.from) || 1))}F</span>`;
                let exactStopNoteHtml = "";
                let exactRibbonHtml = "";
                if (isEvExact) {
                  const er = ev.exactRes;
                  if (ev.status === "recalled") {
                    exactFloorBadgeHtml = `<span class="cave-squad-floor is-exact">🎯 召回结算 ${er.effectiveFloor}F</span>`;
                  } else if (ev.status === "ready") {
                    exactFloorBadgeHtml = `<span class="cave-squad-floor is-exact">🎯 实机确定 ${er.finalFloor}F</span>`;
                  } else {
                    exactFloorBadgeHtml = `<span class="cave-squad-floor is-exact">🎯 当前 <span data-cave-live-floor="${b}">${er.currentFloor}F</span> → 最终 ${er.finalFloor}F</span>`;
                  }
                  const foeNameTxt = er.lostFoeId ? `·${esc(getMonName(er.lostFoeId))}` : "";
                  exactStopNoteHtml = `<span class="cave-bay-stop-tag">${esc(er.lostLabel)}${foeNameTxt}</span>`;

                  const wallHtml = renderUgExactLootWall(ev.loot, { isBatch: false, compact: true });
                  const upRares = (!er.done && er.upcomingRareDrops?.length) ? er.upcomingRareDrops : [];
                  const upHint = upRares.length
                    ? `<div class="cave-bay-upcoming-hint">⏳ 前方待落袋：${upRares.slice(0, 4).map((x) => esc(formatUgRareEventShort(x))).join(" · ")}${upRares.length > 4 ? ` 等 ${upRares.length} 项` : ""}（勿提前召回）</div>`
                    : "";
                  exactRibbonHtml = `<div class="cave-bay-exact-ribbon">
                    <div class="cave-bay-exact-head">
                      <span class="cave-exact-mini-tag">🎯 实机直读 · 确定带回奖励</span>
                      <span>₽${(ev.loot?.money || 0).toLocaleString("zh-CN")} · 击破 ${er.guards} 守卫 · 点卡片看召回对比</span>
                    </div>
                    ${wallHtml || `<div class="cave-ctrl-hint">本趟推进 ${ev.loot?.floorsCleared || 0} 层，仅获得常规金币 ₽${(ev.loot?.money || 0).toLocaleString("zh-CN")}</div>`}
                    ${upHint}
                  </div>`;
                } else {
                  exactRibbonHtml = `<div class="cave-bay-fallback-hint">提示：当前槽位数据不含 <code>slot.res</code>，暂按实机模型估算；游戏派队出发后刷新本页并点顶栏「🔄 刷新存档」即可直读确切层数与全部带图奖励。</div>`;
                }

                // Embedded next-wave preview box for this active bay
                const nwSq = nextWaveByBay.get(b) || null;
                const nwThemeId = desc.nextTheme || nwSq?.theme || "";
                const nwThemeObj = nwThemeId ? themeById.get(nwThemeId) : null;
                const nwThemeShort = nwThemeId ? (CAVE_THEME_SHORT[nwThemeId] || nwThemeId) : "";
                const nwTypeText = nwThemeObj ? nwThemeObj.enemyTypes.map((t) => typeNameMap[t] || t).join("/") : "";
                let nextWaveHtml = "";
                if (nwThemeId) {
                  const nwMonsHtml = nwSq?.squad?.length
                    ? `<div class="cave-nextwave-mons">${nwSq.squad.map((sp, mIdx) => {
                        const it = sp._item;
                        const nm = it?.mon?.name || getMonName(sp.id);
                        const mu = nwSq.matchups?.[mIdx] || getMatchup(sp, nwThemeId, maxWildDex);
                        return `<span class="cave-nextwave-chip${sp.shiny ? " is-shiny" : ""}" title="${esc(mu?.summaryText || "")}">
                          ${renderMemberSpriteHtml(sp.id, nm, sp.shiny)}
                          <span>${esc(nm)}${sp.shiny ? "★" : ""}</span>
                          <span class="cave-nextwave-lv">Lv.${sp.level || 100}${sp.rank ? ` R${sp.rank}` : ""}</span>
                        </span>`;
                      }).join("")}</div>`
                    : `<div class="cave-ctrl-hint">当前可用精灵不足（已排除冷却与在洞个体），待明日冷却重置或切「含今日冷却」预览。</div>`;
                  nextWaveHtml = `<div class="cave-bay-nextwave">
                    <div class="cave-nextwave-head">
                      <span>本槽下波排队主题：<strong>${esc(nwThemeShort)}${nwTypeText ? ` (${esc(nwTypeText)})` : ""}</strong></span>
                      <span>${nwSq?.sim?.valid ? `下波续配预览 <strong>均 ${nwSq.sim.avgFloor}F · ${nwSq.sim.shardEq.toLocaleString("zh-CN")} 碎</strong>` : "下波续配预览"}</span>
                    </div>
                    ${nwMonsHtml}
                  </div>`;
                } else {
                  nextWaveHtml = `<div class="cave-bay-nextwave"><div class="cave-nextwave-head"><span>本槽下波排队主题：<strong>待收取后由游戏分配</strong></span></div></div>`;
                }

                return `<div class="cave-squad-card cave-bay-card is-active-mining ${remInfo.ready ? "is-ready-claim" : ""} ${isEvExact ? "has-exact-res" : ""} ${isActCard ? "is-active" : ""}" role="button" tabindex="0" aria-selected="${isActCard}" data-cave-live-bay="${b}" data-cave-bay-state="active">
                  <div class="cave-squad-head">
                    <div class="cave-squad-title">
                      <span class="cave-squad-rank">槽 #${b + 1}</span>
                      <span class="cave-bay-status ${remInfo.ready ? "is-ready" : "is-mining"}">${remInfo.ready ? "✅ 待收取" : "⛏️ 挖矿中"}</span>
                      <span class="cave-squad-theme-badge ${actIsHard ? "is-hard" : ""}">${esc(actThemeShort)} <span class="cave-squad-theme-types">${esc(actTypeText)}</span></span>
                    </div>
                    <div class="cave-bay-head-right">
                      <span class="cave-bay-countdown ${remInfo.tone}" data-cave-countdown-end="${enMs}" data-cave-recalled="${sl.recalled ? 1 : 0}">${esc(remInfo.text)}</span>
                      ${exactFloorBadgeHtml}
                    </div>
                  </div>
                  <div class="cave-bay-progress-row">
                    <span>起点 ${Math.max(1, Math.trunc(Number(sl.from) || 1))}F</span>
                    ${enMs > stMs ? `<div class="cave-bay-progress-bar"><div class="cave-bay-progress-fill ${remInfo.ready ? "is-ready" : ""}" style="width:${pct}%" data-cave-progress-start="${stMs}" data-cave-progress-end="${enMs}" data-cave-recalled="${sl.recalled ? 1 : 0}"></div></div><span>${pct}%</span>` : ""}
                    ${exactStopNoteHtml}
                  </div>
                  <div class="cave-squad-members">${membersHtml}</div>
                  ${exactRibbonHtml}
                  ${nextWaveHtml}
                  <div class="cave-squad-foot"><span>${esc(footLeft)}</span><span>${esc(footRight)}</span></div>
                </div>`;
              }

              // IDLE BAY CARD (or PREVIEW NEXT WAVE BAY CARD)
              const sq = dispatchByBay.get(b) || null;
              const bayThemeId = sq?.theme || desc.nextTheme || "tunnels";
              const bayThemeObj = themeById.get(bayThemeId) || caveThemeTargets[0];
              const bayThemeShort = CAVE_THEME_SHORT[bayThemeId] || bayThemeId;
              const bayTypeText = bayThemeObj.enemyTypes.map((t) => typeNameMap[t] || t).join("/");
              const bayIsHard = CAVE_HARD_THEMES.has(bayThemeId);
              const sqSim = sq?.sim || null;
              const floorBadge = sqSim?.valid ? `均 ${sqSim.avgFloor}F · 最高 ${sqSim.maxFloor}F` : "可用精灵不足";
              const sqGeodes = sqSim?.loot?.geodes ? sqSim.loot.geodes.slice(0, 4).reduce((a, c) => a + c, 0) : 0;
              const footLeft = sqSim?.valid
                ? `预计 ${sqSim.shardEq.toLocaleString("zh-CN")} 碎 · 晶洞 ${fmtDrop(sqGeodes)} · ₽${(sqSim.loot?.money || 0).toLocaleString("zh-CN")}`
                : (excludedCooldownCount > 0 ? `已排除今日冷却 ${excludedCooldownCount} 只` : "暂无可用个体");
              const footRight = sqSim?.valid ? `${sqSim.sph.toLocaleString("zh-CN")}/时 · ${sqSim.durationMin}m` : "点击切换冷却规划";

              const membersHtml = sq?.squad?.length
                ? sq.squad.map((sp, mIdx) => {
                    const it = sp._item;
                    const m = it?.mon || { id: sp.id, name: getMonName(sp.id), level: sp.level, rank: sp.rank, shiny: sp.shiny, types: SIM?.monInfo?.(sp.id)?.t || [] };
                    const lvMeta = `Lv.${m.level}${m.rank ? ` R${m.rank}` : ""}${m.shiny ? " ★" : ""}`;
                    const mu = sq.matchups?.[mIdx] || getMatchup(sp, bayThemeId, maxWildDex);
                    const subHint = `${it?.tasteRec?.shortPrimary || "主攻"} · ${it?.bestMoveLabel || "主攻"}`;
                    return `<div class="cave-member-chip has-mu${m.shiny ? " is-shiny" : ""}">
                      <div class="cave-member-top">
                        ${renderMemberSpriteHtml(m.id, m.name, m.shiny)}
                        <div class="cave-member-info">
                          <span class="cave-member-name">${esc(m.name)}${m.shiny ? " ★" : ""}</span>
                          <span class="cave-member-lv">${esc(lvMeta)}</span>
                          <span class="cave-member-sub">${esc(subHint)}</span>
                        </div>
                      </div>
                      ${renderCaveMatchupChips(mu, true)}
                    </div>`;
                  }).join("")
                : `<div class="cave-ctrl-hint" style="grid-column:1 / -1;">当前剩余可用精灵不足 1 队（已排除今日冷却 ${usedTodaySet.size} 只与在洞个体）。可点击上方「已排除今日冷却」预演明日。</div>`;

              const statusText = isPreviewMode
                ? (desc.activeSlot ? "⏭️ 收完后下波" : "⏭️ 联合预演")
                : "🟢 空闲待派";
              const statusCls = isPreviewMode ? "is-preview" : "is-idle";
              const inferredBadge = desc.themeInferred ? `<span class="tag tag-muted" style="font-size:0.65rem;padding:1px 5px;">参考主题</span>` : "";

              return `<div class="cave-squad-card cave-bay-card ${isPreviewMode ? "is-preview-wave" : "is-idle-ready"} ${isActCard ? "is-active" : ""}" role="button" tabindex="0" aria-selected="${isActCard}" data-cave-live-bay="${b}" data-cave-bay-state="${isPreviewMode ? "preview" : "idle"}">
                <div class="cave-squad-head">
                  <div class="cave-squad-title">
                    <span class="cave-squad-rank ${!isPreviewMode ? "is-primary" : ""}">槽 #${b + 1}</span>
                    <span class="cave-bay-status ${statusCls}">${statusText}</span>
                    <span class="cave-squad-theme-badge ${bayIsHard ? "is-hard" : ""}">${esc(bayThemeShort)} <span class="cave-squad-theme-types">${esc(bayTypeText)}</span></span>
                    ${inferredBadge}
                  </div>
                  <span class="cave-squad-floor">${esc(floorBadge)}</span>
                </div>
                <div class="cave-squad-members">${membersHtml}</div>
                ${sq?.reason ? `<div class="cave-squad-reason">${esc(sq.reason)}</div>` : ""}
                <div class="cave-squad-foot"><span>${esc(footLeft)}</span><span>${esc(footRight)}</span></div>
              </div>`;
            }).join("");
          }

          // Inspect selected bay for Loot panel & 3 Rich Detail Cards
          const inspDesc = bayDescriptors[inspectedBay] || bayDescriptors[0];
          const inspIsActive = Boolean(inspDesc?.activeSlot && !isPreviewMode);
          const inspEval = inspIsActive ? activeEvalsByBay.get(inspectedBay) : null;
          const inspSq = !inspIsActive ? dispatchByBay.get(inspectedBay) : null;
          const inspThemeId = inspIsActive
            ? (inspEval?.theme || normalizeCaveThemeKey(inspDesc.activeSlot.theme))
            : (inspSq?.theme || inspDesc?.nextTheme || "tunnels");
          const inspThemeObj = themeById.get(inspThemeId) || caveThemeTargets[0];
          const inspThemeShort = CAVE_THEME_SHORT[inspThemeId] || inspThemeId;

          // Resolve loot toggle scope
          const hasIdleLoot = Boolean(dispatchLoot && dispatchSquads.length > 0);
          const hasActiveLoot = Boolean(combinedActiveLoot && !isPreviewMode);
          if (caveLiveLootView === "idle" && !hasIdleLoot) {
            caveLiveLootView = hasActiveLoot ? "active" : "bay";
          } else if (caveLiveLootView === "active" && !hasActiveLoot) {
            caveLiveLootView = hasIdleLoot ? "idle" : "bay";
          }
          const liveLootToggleHtml = `<div class="cave-loot-toggle" role="tablist" aria-label="槽位掉落汇总视图">
            ${hasIdleLoot ? `<button type="button" class="cave-loot-tab ${caveLiveLootView === "idle" ? "is-active" : ""}" data-cave-live-loot="idle">${isPreviewMode ? `下波 ${dispatchSquads.length} 槽合计` : `待派 ${dispatchSquads.length} 槽合计`}</button>` : ""}
            ${hasActiveLoot ? `<button type="button" class="cave-loot-tab ${caveLiveLootView === "active" ? "is-active" : ""}" data-cave-live-loot="active">${allActiveExact ? `🎯 在洞 ${activeEvalList.length} 槽确定` : `在洞 ${activeEvalList.length} 槽预计`}</button>` : ""}
            <button type="button" class="cave-loot-tab ${caveLiveLootView === "bay" ? "is-active" : ""}" data-cave-live-loot="bay">${inspIsActive && inspEval?.isExact ? "🎯 " : ""}槽#${inspectedBay + 1}·${esc(inspThemeShort)}</button>
          </div>`;

          if (caveLiveLootView === "idle" && hasIdleLoot) {
            const pickedNames = (dispatchSum.selectedThemes || []).map((t) => CAVE_THEME_SHORT[t] || t).join(" + ");
            renderCaveLootCard(
              dispatchLoot,
              `${isPreviewMode ? "下波预演" : "待派"} ${dispatchSquads.length} 槽（${pickedNames}）`,
              { megaUnlocked, kalosDone, arceusUnlocked },
              { isBatchView: true, avgFloorExact: dispatchSum.avgFloorExact, totalSph: dispatchSum.totalSph, toggleHtml: liveLootToggleHtml }
            );
          } else if (caveLiveLootView === "active" && hasActiveLoot) {
            renderCaveLootCard(
              combinedActiveLoot,
              `在洞挖矿 ${activeEvalList.length} 槽`,
              { megaUnlocked, kalosDone, arceusUnlocked },
              { isBatchView: true, avgFloorExact: combinedActiveLoot.avgFloorExact, totalSph: combinedActiveLoot.totalSph, toggleHtml: liveLootToggleHtml }
            );
          } else if (inspIsActive && inspEval?.sim) {
            renderCaveLootCard(
              inspEval.sim,
              `槽 #${inspectedBay + 1}（在洞挖矿）· ${inspThemeShort}`,
              { megaUnlocked, kalosDone, arceusUnlocked },
              { isBatchView: false, enemyTypes: inspThemeObj.enemyTypes, toggleHtml: liveLootToggleHtml }
            );
          } else if (inspSq?.sim) {
            renderCaveLootCard(
              inspSq.sim,
              `槽 #${inspectedBay + 1}（${isPreviewMode ? "下波预演" : "空闲待派"}）· ${inspThemeShort}`,
              { megaUnlocked, kalosDone, arceusUnlocked },
              { isBatchView: false, enemyTypes: inspThemeObj.enemyTypes, toggleHtml: liveLootToggleHtml }
            );
          } else if (optCaveLootEl) {
            optCaveLootEl.hidden = true;
            optCaveLootEl.innerHTML = "";
          }

          // Render Rich Detail Cards for Inspected Bay
          const inspStateLbl = inspIsActive ? "⛏️ 在洞挖矿中" : (isPreviewMode ? "⏭️ 下波预演" : "🟢 空闲待派");
          if (inspIsActive && inspEval?.squad?.length) {
            caveDisplayedSquad = { theme: inspThemeId, fromSave: true, specs: inspEval.squad.map((m) => ({ id: m.id, uid: m.uid || null, level: m.level || 100, rank: m.rank || 0, shiny: Boolean(m.shiny), shinyBonus: m.shinyBonus || 0, taste: m.taste || m.saveTaste || null })) };
          } else if (inspSq?.squad?.length) {
            caveDisplayedSquad = { theme: inspThemeId, fromSave: true, specs: inspSq.squad.map((sp) => ({ id: sp.id, uid: sp.uid || null, _instanceKey: sp._instanceKey || null, level: sp.level || 100, rank: sp.rank || 0, shiny: Boolean(sp.shiny), shinyBonus: sp.shinyBonus || 0, taste: sp.taste || null })) };
          }
          const liveHandoffBtn = caveDisplayedSquad
            ? `<button type="button" class="cave-handoff-btn" data-cave-load-custom="inspected">🔬 载入此队去自选预测微调</button>`
            : `<span>点击上方任意槽位卡切换查看 3 只属性防御与推荐依据</span>`;
          const inspBanner = `<div class="cave-selected-banner">
            <span>当前展开明细：<strong>槽 #${inspectedBay + 1}（${inspStateLbl}）→ ${esc(inspThemeShort)}</strong>（敌方：${inspThemeObj.enemyTypes.map((t) => typePillHtml(t)).join(" ")}）</span>
            ${liveHandoffBtn}
          </div>`;

          if (inspIsActive && inspEval) {
            const isInspExact = Boolean(inspEval.isExact && inspEval.exactRes);
            const inspReasonText = isInspExact
              ? `当前正在【${inspThemeShort}】挖矿（起点 ${inspEval.fromFloor}F${inspEval.status === "mining" ? ` · 当前 ${inspEval.currentFloor}F` : ""}）· 🎯 实机直读确定 ${inspEval.effectiveFloor}F（${inspEval.exactRes.lostLabel}）· 确定带回 ${inspEval.shardEq.toLocaleString("zh-CN")} 碎`
              : `当前正在【${inspThemeShort}】挖矿（起点 ${inspEval.fromFloor}F）· 预计均推至 ${inspEval.avgFloor}F · 预计带回 ${inspEval.shardEq.toLocaleString("zh-CN")} 碎`;
            const inspMetaLeft = isInspExact
              ? `🎯 确定 <strong>${inspEval.effectiveFloor}F</strong> · ${inspEval.shardEq.toLocaleString("zh-CN")}碎`
              : `预计均 <strong>${inspEval.avgFloor}F</strong> · ${inspEval.shardEq.toLocaleString("zh-CN")}碎`;
            const inspMetaRight = `${inspEval.sph.toLocaleString("zh-CN")}/时 · ${isInspExact ? "实耗时" : "约"} ${inspEval.durationMin}m`;
            const actCards = (inspEval.squad || []).map((m, i) => {
              const nm = getMonName(m.id);
              const mu = m.matchup || getMatchup(m, inspThemeId, maxWildDex);
              const monObj = { ...m, name: nm, activity: "underground", activityTheme: inspThemeId };
              return renderRichPokeCard({
                id: m.id,
                name: nm,
                slotLabel: `槽${inspectedBay + 1}#${i + 1}`,
                slotTone: isInspExact ? "is-teal" : "is-gold",
                badgeHtml: `<span class="tag ${isInspExact ? "tag-teal" : "tag-gold"}">${esc(inspThemeShort)}·${isInspExact ? "实机直读" : "挖矿中"}</span><span class="tag tag-cobalt">Lv.${m.level || 100}${m.rank ? ` R${m.rank}` : ""}${m.shiny ? " ★" : ""}</span>`,
                shiny: Boolean(m.shiny),
                mon: monObj,
                fromSave: true,
                extraBannerHtml: renderCaveMatchupBanner(mu, inspThemeShort),
                reason: inspReasonText,
                metaLeft: inspMetaLeft,
                metaRight: inspMetaRight
              });
            }).join("");
            const nwSq = nextWaveByBay.get(inspectedBay);
            const nwNote = nwSq?.squad?.length
              ? `<div class="cave-selected-banner"><span>⏭️ 本槽收完后下波推荐（<strong>${esc(CAVE_THEME_SHORT[nwSq.theme] || nwSq.theme)}</strong>）：${nwSq.squad.map((sp) => `<strong>${esc(getMonName(sp.id))}${sp.shiny ? "★" : ""}</strong>`).join(" + ")}</span><span>预计均 ${nwSq.sim?.avgFloor || "—"}F · ${nwSq.sim?.shardEq ? `${nwSq.sim.shardEq.toLocaleString("zh-CN")} 碎` : "—"}</span></div>`
              : "";
            optBestTeamEl.innerHTML = inspBanner + actCards + nwNote;
          } else if (inspSq?.squad?.length) {
            const actSim = inspSq.sim;
            const idleCards = inspSq.squad.map((sp, i) => {
              const it = sp._item;
              const m = it?.mon || { id: sp.id, name: getMonName(sp.id), level: sp.level || 100, rank: sp.rank || 0, shiny: Boolean(sp.shiny), types: SIM?.monInfo?.(sp.id)?.t || [], fromSave: true };
              const mu = inspSq.matchups?.[i] || getMatchup(sp, inspThemeId, maxWildDex);
              const edTheme = window.POKECATCH_EDISON_DATA?.underground?.[inspThemeId];
              const soloHit = [...(edTheme?.legPool || []), ...(edTheme?.nonLegPool || [])].find((x) => x.id === m.id);
              return renderRichPokeCard({
                id: m.id,
                name: m.name,
                slotLabel: `槽${inspectedBay + 1}#${i + 1}`,
                slotTone: isPreviewMode ? "is-gold" : "",
                badgeHtml: `<span class="tag tag-teal">${esc(inspThemeShort)}</span><span class="tag tag-cobalt">Lv.${m.level || 100}${m.rank ? ` R${m.rank}` : ""}${m.shiny ? " ★" : ""}</span>`,
                shiny: Boolean(m.shiny),
                mon: m,
                fromSave: true,
                flavorOverride: soloHit?.flavor ? `${soloHit.flavor}（主攻 +20%）` : "",
                extraBannerHtml: renderCaveMatchupBanner(mu, inspThemeShort),
                reason: `分配至槽 #${inspectedBay + 1}【${inspThemeShort}】· 模拟均 ${actSim?.avgFloor || "—"}F · 预计 ${actSim?.shardEq ? actSim.shardEq.toLocaleString("zh-CN") : "—"} 碎${mu?.summaryText ? ` · ${mu.summaryText}` : ""}`,
                metaLeft: actSim?.valid ? `本槽均 <strong>${actSim.avgFloor}F</strong> · ${actSim.shardEq.toLocaleString("zh-CN")}碎` : "",
                metaRight: actSim?.valid ? `${actSim.sph.toLocaleString("zh-CN")}/时 · ${actSim.durationMin}m` : ""
              });
            }).join("");
            optBestTeamEl.innerHTML = inspBanner + idleCards;
          } else {
            optBestTeamEl.innerHTML = inspBanner;
          }

          // Details Table
          optTableHeadEl.innerHTML = `<th>槽位 / 状态</th><th>宝可梦</th><th>推荐口味</th><th>属性</th><th>主题防御与依据</th><th>均层 / 碎片</th><th>效率 / 说明</th>`;
          const liveRows = [];
          for (const desc of bayDescriptors) {
            const b = desc.bay;
            if (desc.activeSlot && !isPreviewMode) {
              const ev = activeEvalsByBay.get(b);
              const thId = ev?.theme || normalizeCaveThemeKey(desc.activeSlot.theme);
              const thShort = CAVE_THEME_SHORT[thId] || thId;
              for (const m of (ev?.squad || desc.activeSlot.mons || [])) {
                const nm = getMonName(m.id);
                const mu = m.matchup || getMatchup(m, thId, maxWildDex);
                const tasteLbl = getTasteById(m.id)?.primary || "主攻";
                liveRows.push(`<tr>
                  <td class="boss-id"><span class="tag tag-gold">槽#${b + 1} 在洞 · ${esc(thShort)}</span></td>
                  <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(nm)}</button>${m.shiny ? " ★" : ""} <span class="tag tag-muted">Lv.${m.level || 100}${m.rank ? ` R${m.rank}` : ""}</span></td>
                  <td><span class="tag tag-cobalt">${esc(tasteLbl)}</span></td>
                  <td>${(m.types || SIM?.monInfo?.(m.id)?.t || []).map((t) => typePillHtml(t)).join(" ")}</td>
                  <td>${renderCaveMatchupChips(mu, false) || "—"}</td>
                  <td>${ev?.valid ? `<span class="tag ${ev.isExact ? "tag-teal" : "tag-gold"}">${ev.isExact ? `🎯 ${ev.effectiveFloor}F` : `${ev.avgFloor}F`}</span> · <strong>${ev.shardEq.toLocaleString("zh-CN")} 碎</strong>` : "—"}</td>
                  <td>${ev?.valid ? `${ev.sph.toLocaleString("zh-CN")}/时 (${ev.durationMin}m)${ev.isExact && ev.exactRes ? ` · ${esc(ev.exactRes.lostLabel)}` : ""}` : "挖矿中"}</td>
                </tr>`);
              }
              const nwSq = nextWaveByBay.get(b);
              if (nwSq?.squad?.length) {
                const nwShort = CAVE_THEME_SHORT[nwSq.theme] || nwSq.theme;
                nwSq.squad.forEach((sp, mIdx) => {
                  const it = sp._item;
                  const nm = it?.mon?.name || getMonName(sp.id);
                  const mu = nwSq.matchups?.[mIdx] || getMatchup(sp, nwSq.theme, maxWildDex);
                  const tasteLbl = it?.tasteRec?.primary || getTasteById(sp.id)?.primary || "主攻";
                  liveRows.push(`<tr>
                    <td class="boss-id"><span class="tag tag-purple">槽#${b + 1} 下波 · ${esc(nwShort)}</span></td>
                    <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${sp.id}">${esc(nm)}</button>${sp.shiny ? " ★" : ""} <span class="tag tag-muted">Lv.${sp.level || 100}${sp.rank ? ` R${sp.rank}` : ""}</span></td>
                    <td><span class="tag tag-cobalt">${esc(tasteLbl)}</span></td>
                    <td>${(it?.mon?.types || SIM?.monInfo?.(sp.id)?.t || []).map((t) => typePillHtml(t)).join(" ")}</td>
                    <td>${renderCaveMatchupChips(mu, false) || "—"}</td>
                    <td>${nwSq.sim?.valid ? `<span class="tag tag-teal">${nwSq.sim.avgFloor}F</span> · <strong>${nwSq.sim.shardEq.toLocaleString("zh-CN")} 碎</strong>` : "—"}</td>
                    <td>下波续配预览</td>
                  </tr>`);
                });
              }
            } else {
              const sq = dispatchByBay.get(b);
              if (!sq) continue;
              const thShort = CAVE_THEME_SHORT[sq.theme] || sq.theme;
              sq.squad.forEach((sp, mIdx) => {
                const it = sp._item;
                const m = it?.mon || { id: sp.id, name: getMonName(sp.id), level: sp.level || 100, rank: sp.rank || 0, shiny: Boolean(sp.shiny), types: SIM?.monInfo?.(sp.id)?.t || [] };
                const mu = sq.matchups?.[mIdx] || getMatchup(sp, sq.theme, maxWildDex);
                const tasteLbl = it?.tasteRec?.primary || getTasteById(m.id)?.primary || "主攻";
                liveRows.push(`<tr>
                  <td class="boss-id"><span class="tag ${b === inspectedBay ? "tag-teal" : "tag-cobalt"}">槽#${b + 1} ${isPreviewMode ? "预演" : "待派"} · ${esc(thShort)}</span></td>
                  <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(m.name)}</button>${m.shiny ? " ★" : ""} <span class="tag tag-muted">Lv.${m.level || 100}${m.rank ? ` R${m.rank}` : ""}</span></td>
                  <td><span class="tag tag-cobalt">${esc(tasteLbl)}</span></td>
                  <td>${(m.types || []).map((t) => typePillHtml(t)).join(" ")}</td>
                  <td>${renderCaveMatchupChips(mu, false) || "—"}</td>
                  <td>${sq.sim?.valid ? `<span class="tag tag-teal">${sq.sim.avgFloor}F</span> · <strong>${sq.sim.shardEq.toLocaleString("zh-CN")} 碎</strong>` : "—"}</td>
                  <td>${sq.sim?.valid ? `${sq.sim.sph.toLocaleString("zh-CN")}/时 (${sq.sim.durationMin}m)` : "—"}</td>
                </tr>`);
              });
            }
          }
          const benchSrc = dispatchBatch?.bench || nextWaveBatch?.bench || [];
          const benchRows = benchSrc.slice(0, 8).map((bItem, bIdx) => {
            const sp = bItem.spec;
            const it = sp?._item;
            const m = it?.mon || { id: sp.id, name: getMonName(sp.id), level: sp.level || 100, rank: sp.rank || 0, shiny: Boolean(sp.shiny), types: SIM?.monInfo?.(sp.id)?.t || [] };
            const bestThShort = CAVE_THEME_SHORT[bItem.bestTheme] || bItem.bestTheme || "—";
            const mu = getMatchup(sp, bItem.bestTheme, maxWildDex);
            const tasteLbl = it?.tasteRec?.primary || getTasteById(m.id)?.primary || "主攻";
            return `<tr>
              <td class="boss-id"><span class="tag tag-muted">替补 #${bIdx + 1}</span></td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(m.name)}</button>${m.shiny ? " ★" : ""} <span class="tag tag-muted">Lv.${m.level || 100}${m.rank ? ` R${m.rank}` : ""}</span></td>
              <td><span class="tag tag-cobalt">${esc(tasteLbl)}</span></td>
              <td>${(m.types || []).map((t) => typePillHtml(t)).join(" ")}</td>
              <td>${renderCaveMatchupChips(mu, false) || "—"}</td>
              <td>—</td>
              <td>最佳适配：<span class="tag tag-gold">${esc(bestThShort)}</span></td>
            </tr>`;
          });
          optTableBodyEl.innerHTML = [...liveRows, ...benchRows].join("");
        }
      } else if (isAutoBatch) {
        const megaUnlocked = true;
        const kalosDone = isSavePool ? Boolean(importedSave.kalosDone) : true;
        const arceusUnlocked = isSavePool ? Boolean(importedSave.arceusUnlocked) : true;
        const stoneDry = isSavePool ? (importedSave.underStoneDry || 0) : 0;
        const remainingMegaStones = isSavePool ? Math.max(0, 6 - (importedSave.underFoundStones || 0)) : 6;
        const remainingPlates = isSavePool ? Math.max(0, 17 - (importedSave.underPlates?.length || 0)) : 17;
        const maxWildDex = isSavePool ? (importedSave.maxWildDex || 649) : 721;
        const saveSig = isSavePool
          ? `${computeSaveSig()}:${importedSave.underBest || 0}:${usedTodaySet.size}:${candyRunSet.size}:${activeSlots.length}`
          : `live:${candidates.length}:${tasteMult}`;
        const batchCache = (window._caveBatchCache ||= new Map());
        const batchCacheKey = [
          poolMode,
          saveSig,
          requestedSquadCount,
          caveBatchObjective,
          effectiveAllowedThemes.slice().sort().join(","),
          caveBatchAllowDupThemes ? 1 : 0,
          caveBatchExcludeUsedToday ? 1 : 0,
          fromFloor,
          kalosDone ? 1 : 0,
          arceusUnlocked ? 1 : 0,
          stoneDry,
          remainingMegaStones,
          remainingPlates,
          maxWildDex
        ].join("|");

        let cachedBatch = batchCache.get(batchCacheKey);
        if (!cachedBatch) {
          let poolItems = [];
          let excludedCooldownCount = 0;
          if (isSavePool) {
            const rawInstances = getSaveCaveInstances().filter((m) => {
              const uid = m.instanceKey?.startsWith("uid:") ? m.instanceKey.slice(4) : (m.uid || "");
              if (restingGods.has(dispatchKey(m)) || (uid && candyRunSet.has(String(uid)))) return false;
              if (sameUnderDay && caveBatchExcludeUsedToday && uid && usedTodaySet.has(uid)) {
                excludedCooldownCount++;
                return false;
              }
              return true;
            });
            const powerOf = (m) => {
              const bst = (m.base || []).reduce((a, b) => a + (Number(b) || 0), 0);
              return (m.level >= 100 ? 1e8 : 0) + (m.rank || 0) * 1e6 + (m.level || 1) * 5e3 + (m.shiny ? 2000 : 0) + bst;
            };
            rawInstances.sort((a, b) => powerOf(b) - powerOf(a));
            const spCounts = new Map();
            const shortlistedMons = [];
            for (const m of rawInstances) {
              const cnt = spCounts.get(m.id) || 0;
              if (cnt >= 4) continue;
              spCounts.set(m.id, cnt + 1);
              shortlistedMons.push(m);
              if (shortlistedMons.length >= 120) break;
            }
            poolItems = shortlistedMons.map((m) => ({
              mon: m,
              tasteRec: getTasteRec(m.base || [90, 90, 90, 90, 90, 90]),
              bestMoveLabel: m.moves?.[0]?.[3] || "主攻"
            }));
          } else {
            poolItems = candidates.map((m) => ({
              mon: m,
              tasteRec: getTasteRec(m.base || [90, 90, 90, 90, 90, 90]),
              bestMoveLabel: m.moves?.[0]?.[3] || "主攻"
            }));
          }

          const specs = poolItems.map((it) => toUgSpec(it.mon, it));
          const batchOpts = {
            squadCount: requestedSquadCount,
            allowedThemes: effectiveAllowedThemes,
            allowDuplicateThemes: caveBatchAllowDupThemes,
            objective: caveBatchObjective,
            fromFloor,
            runs: isSavePool ? 14 : 12,
            megaUnlocked,
            kalosDone,
            arceusUnlocked,
            stoneDry,
            remainingMegaStones,
            remainingPlates,
            maxWildDex,
            allowMultiMega: false,
            allowDupSpecies: false
          };

          if (canUseUgWorker() && SIM?.optimizeUndergroundBatch) {
            const myEpoch = ugWorkerEpoch;
            const objMetaPending = CAVE_BATCH_OBJECTIVES.find((o) => o.id === caveBatchObjective) || CAVE_BATCH_OBJECTIVES[0];
            const preserveOld = window._activeCaveTheme === CAVE_AUTO_BATCH_ID && Boolean(optCaveMultiSquadEl?.innerHTML?.trim());
            window._activeCaveTheme = CAVE_AUTO_BATCH_ID;
            renderCaveComputingState(
              `联排 ${requestedSquadCount} 队（${effectiveAllowedThemes.length} 主题）`,
              `目标：${objMetaPending.short} · 起步 ${fromFloor}F`,
              preserveOld
            );
            window.POKECATCH_UG_WORKER.optimizeBatchAsync(specs, batchOpts, {
              channel: "cave-main",
              cacheKey: `ep${myEpoch}|batch|${batchCacheKey}`
            }).then((res) => {
              if (!res || res.stale) return;
              if (myEpoch !== ugWorkerEpoch) return;
              let finalBatchRes = res.ok && res.result ? res.result : null;
              if (!finalBatchRes) {
                try {
                  finalBatchRes = SIM.optimizeUndergroundBatch(specs, batchOpts);
                } catch (_) {
                  clearCavePendingVisuals();
                  return;
                }
              }
              const fresh = { batchRes: finalBatchRes, poolCount: poolItems.length, excludedCooldownCount };
              if (batchCache.size > 24) batchCache.clear();
              batchCache.set(batchCacheKey, fresh);
              if (myRenderSeq !== ugRenderSeq) return;
              if (activeOptMode === "cave" && (optTargetEl?.value || defaultCaveTarget) === CAVE_AUTO_BATCH_ID) {
                clearCavePendingVisuals();
                renderOptimizer();
              }
            });
            return;
          }

          const batchRes = SIM?.optimizeUndergroundBatch
            ? SIM.optimizeUndergroundBatch(specs, batchOpts)
            : { squads: [], totalLoot: null, summary: { squadCount: 0, requestedSquadCount, totalMons: 0, avgFloor: 0, maxFloor: 0, minFloor: 0, totalShardEq: 0, totalSph: 0, avgDurationMin: 0, maxDurationMin: 0, fromFloor, selectedThemes: [] }, skippedThemes: [], bench: [], baselineComparison: null };

          cachedBatch = { batchRes, poolCount: poolItems.length, excludedCooldownCount };
          if (batchCache.size > 24) batchCache.clear();
          batchCache.set(batchCacheKey, cachedBatch);
        }

        const { batchRes, excludedCooldownCount } = cachedBatch;
        const squads = batchRes?.squads || [];
        const totalLoot = batchRes?.totalLoot || null;
        const summary = batchRes?.summary || {};
        const baseline = batchRes?.baselineComparison || null;
        const skippedThemes = batchRes?.skippedThemes || [];
        const objMeta = CAVE_BATCH_OBJECTIVES.find((o) => o.id === caveBatchObjective) || CAVE_BATCH_OBJECTIVES[0];

        if (window._activeCaveTheme !== CAVE_AUTO_BATCH_ID) {
          window._activeCaveTheme = CAVE_AUTO_BATCH_ID;
          window._activeCaveSquadIdx = 0;
        }
        const activeIdx = Math.min(Math.max(0, Number(window._activeCaveSquadIdx || 0)), Math.max(0, squads.length - 1));
        window._activeCaveSquadIdx = activeIdx;
        const activeSquad = squads[activeIdx] || null;
        const activeThemeObj = activeSquad ? (themeById.get(activeSquad.theme) || caveThemeTargets[0]) : caveThemeTargets[0];
        const activeThemeShort = CAVE_THEME_SHORT[activeThemeObj.id] || activeThemeObj.id;

        const avgDelta = baseline && typeof baseline.avgFloorDelta === "number" ? baseline.avgFloorDelta : 0;
        const shardDelta = baseline && typeof baseline.shardEqDelta === "number" ? baseline.shardEqDelta : 0;
        const floorSubHtml = avgDelta > 0.05
          ? `<span class="cave-delta is-up">+${avgDelta.toFixed(1)}F vs 顺序贪心</span> <span style="font-size:0.72rem;color:var(--ink-soft);">区间 ${summary.minFloor || 0}–${summary.maxFloor || 0}F</span>`
          : `区间 ${summary.minFloor || 0}–${summary.maxFloor || 0}F · 起步 ${summary.fromFloor || fromFloor}F`;
        const clampWarn = summary.clampedReason === "insufficient_themes"
          ? `<span style="color:var(--gold);">仅启用 ${effectiveAllowedThemes.length} 主题（不重复）</span>`
          : summary.clampedReason === "insufficient_roster"
            ? `<span style="color:var(--gold);">可用个体仅够编排 ${squads.length} 队</span>`
            : `${caveBatchAllowDupThemes ? "允许同主题多队" : "实机每队不同主题"} · 起步 ${summary.fromFloor || fromFloor}F`;

        const pickedCounts = new Map();
        for (const thId of (summary.selectedThemes || [])) pickedCounts.set(thId, (pickedCounts.get(thId) || 0) + 1);
        const pickedThemePills = [...pickedCounts.entries()]
          .map(([thId, cnt]) => `<span class="cave-diag-pill is-picked">✓ ${esc(CAVE_THEME_SHORT[thId] || thId)}${cnt > 1 ? ` ×${cnt}` : ""}</span>`)
          .join("");
        const skippedThemePills = skippedThemes
          .map((sk) => {
            const nm = CAVE_THEME_SHORT[sk.theme] || sk.theme;
            if (sk.reason === "user_excluded") {
              return `<span class="cave-diag-pill is-excluded">✕ ${esc(nm)}（手动排除）</span>`;
            }
            const estText = sk.estAvgFloor ? ` · 约${sk.estAvgFloor}F/${sk.estShardEq}碎` : "";
            return `<span class="cave-diag-pill is-dropped" title="${esc(sk.detail || "")}">↘ ${esc(nm)}（自动避开${esc(estText)}）</span>`;
          })
          .join("");

        optSummaryEl.innerHTML = `
          <div class="opt-kpi-row">
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">自由跨主题联排 · ${poolLabel}</div>
              <div class="opt-kpi-val"><strong>${squads.length} 队 · ${summary.totalMons || 0} 只零重复</strong></div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${clampWarn}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">整批平均到达层数</div>
              <div class="opt-kpi-val">${squads.length ? `<span class="tag tag-teal">均 ${summary.avgFloorExact ?? summary.avgFloor}F</span> <span style="font-size:0.78rem;color:var(--ink-soft);">最高 ${summary.maxFloor}F</span>` : "—"}</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;">${floorSubHtml}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">本批预计总带回等效碎片</div>
              <div class="opt-kpi-val">${totalLoot ? `<strong>${totalLoot.shardEq.toLocaleString("zh-CN")} 碎</strong>` : "—"}</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;">${totalLoot ? `₽${totalLoot.money.toLocaleString("zh-CN")} · 晶洞 ${fmtDrop(totalLoot.gemsNonSupreme ?? 0)}${shardDelta > 0.5 ? ` <span class="cave-delta is-up">+${Math.round(shardDelta)}碎</span>` : ""}` : "无可用队伍"}</div>
            </div>
            <div class="opt-kpi-box">
              <div class="opt-kpi-label">整批总效率（${esc(objMeta.short)}）</div>
              <div class="opt-kpi-val">${totalLoot ? `<strong>${(summary.totalSph || 0).toLocaleString("zh-CN")} 碎/时</strong>` : "—"}</div>
              <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${totalLoot ? `均 ${summary.avgDurationMin}m · 最长 ${summary.maxDurationMin}m` : "—"}</div>
            </div>
          </div>
          ${(pickedThemePills || skippedThemePills) ? `<div class="cave-diag-strip">
            <span class="cave-diag-label">入选主题：</span>${pickedThemePills || `<span class="cave-diag-pill">无</span>`}
            ${skippedThemePills ? `<span class="cave-diag-label" style="margin-left:6px;">避开 / 排除：</span>${skippedThemePills}` : ""}
          </div>` : ""}`;

        if (optCaveMultiSquadEl) {
          optCaveMultiSquadEl.hidden = false;
          if (!squads.length) {
            const emptyHint = isSavePool && excludedCooldownCount > 0
              ? `当前可用精灵不足（已排除今日出战冷却 ${excludedCooldownCount} 只），可点击上方「已排除今日冷却」切换规划明日排班。`
              : "暂无足够可用精灵编排地下洞窟队伍。";
            optCaveMultiSquadEl.innerHTML = `<div class="empty-state" style="grid-column:1 / -1;">${esc(emptyHint)}</div>`;
          } else {
            optCaveMultiSquadEl.innerHTML = squads.map((sq, idx) => {
              const isPrimary = idx === 0;
              const isAct = idx === activeIdx;
              const sqTheme = themeById.get(sq.theme) || caveThemeTargets[0];
              const sqThemeShort = CAVE_THEME_SHORT[sq.theme] || sq.theme;
              const sqTypeText = sqTheme.enemyTypes.map((t) => typeNameMap[t] || t).join("/");
              const sqIsHard = CAVE_HARD_THEMES.has(sq.theme);
              const sqSim = sq.sim;
              const floorBadge = sqSim?.valid ? `均 ${sqSim.avgFloor}F · 最高 ${sqSim.maxFloor}F` : "—";
              const sqGeodes = sqSim?.loot?.geodes ? sqSim.loot.geodes.slice(0, 4).reduce((a, b) => a + b, 0) : 0;
              const footLeft = sqSim?.valid
                ? `预计 ${sqSim.shardEq.toLocaleString("zh-CN")} 碎 · 晶洞 ${fmtDrop(sqGeodes)} · ₽${(sqSim.loot?.money || 0).toLocaleString("zh-CN")}`
                : `${sq.squad.length} 只独立个体`;
              const footRight = sqSim?.valid ? `${sqSim.sph.toLocaleString("zh-CN")}/时 · ${sqSim.durationMin}m` : "点击查看明细";

              const membersHtml = (sq.squad || []).map((sp, mIdx) => {
                const it = sp._item;
                const m = it?.mon || { id: sp.id, name: getMonName(sp.id), level: sp.level, rank: sp.rank, shiny: sp.shiny, types: SIM?.monInfo?.(sp.id)?.t || [] };
                const lvMeta = `Lv.${m.level}${m.rank ? ` R${m.rank}` : ""}${m.shiny ? " ★" : ""}`;
                const soloRef = window.POKECATCH_EDISON_DATA?.underground?.[sq.theme];
                const soloHit = [...(soloRef?.legPool || []), ...(soloRef?.nonLegPool || [])].find((x) => x.id === m.id);
                const subHint = `${soloHit?.flavor ? soloHit.flavor : (it?.tasteRec?.shortPrimary || "主攻")} · ${it?.bestMoveLabel || "主攻"}`;
                const mu = sq.matchups?.[mIdx] || getMatchup(sp, sq.theme, maxWildDex);
                return `<div class="cave-member-chip has-mu${m.shiny ? " is-shiny" : ""}">
                  <div class="cave-member-top">
                    ${renderMemberSpriteHtml(m.id, m.name, m.shiny)}
                    <div class="cave-member-info">
                      <span class="cave-member-name">${esc(m.name)}${m.shiny ? " ★" : ""}</span>
                      <span class="cave-member-lv">${esc(lvMeta)}</span>
                      <span class="cave-member-sub">${esc(subHint)}</span>
                    </div>
                  </div>
                  ${renderCaveMatchupChips(mu, true)}
                </div>`;
              }).join("");

              return `<div class="cave-squad-card ${isPrimary ? "is-primary" : ""} ${isAct ? "is-active" : ""}" role="button" tabindex="0" aria-selected="${isAct}" data-cave-squad-idx="${idx}" data-cave-squad-theme="${esc(sq.theme)}">
                <div class="cave-squad-head">
                  <div class="cave-squad-title">
                    <span class="cave-squad-rank ${isPrimary ? "is-primary" : ""}">第 ${idx + 1} 队</span>
                    <span class="cave-squad-theme-arrow">→</span>
                    <span class="cave-squad-theme-badge ${sqIsHard ? "is-hard" : ""}">${esc(sqThemeShort)} <span class="cave-squad-theme-types">${esc(sqTypeText)}</span></span>
                  </div>
                  <span class="cave-squad-floor">${esc(floorBadge)}</span>
                </div>
                <div class="cave-squad-members">${membersHtml}</div>
                ${sq.reason ? `<div class="cave-squad-reason">${esc(sq.reason)}</div>` : ""}
                <div class="cave-squad-foot"><span>${esc(footLeft)}</span><span>${esc(footRight)}</span></div>
              </div>`;
            }).join("");
          }
        }

        const lootToggleHtml = squads.length
          ? `<div class="cave-loot-toggle" role="tablist" aria-label="掉落汇总视图切换">
              <button type="button" class="cave-loot-tab ${caveBatchLootView === "batch" ? "is-active" : ""}" data-cave-loot-view="batch">整批 ${squads.length} 队合计</button>
              <button type="button" class="cave-loot-tab ${caveBatchLootView === "squad" ? "is-active" : ""}" data-cave-loot-view="squad">第 ${activeIdx + 1} 队·${esc(activeThemeShort)}</button>
            </div>`
          : "";

        if (totalLoot && caveBatchLootView === "batch") {
          const pickedNames = (summary.selectedThemes || []).map((t) => CAVE_THEME_SHORT[t] || t).join(" + ");
          renderCaveLootCard(
            totalLoot,
            `整批 ${squads.length} 队（${pickedNames}）`,
            { megaUnlocked, kalosDone, arceusUnlocked },
            { isBatchView: true, avgFloorExact: summary.avgFloorExact, totalSph: summary.totalSph, toggleHtml: lootToggleHtml }
          );
        } else if (activeSquad?.sim) {
          renderCaveLootCard(
            activeSquad.sim,
            `第 ${activeIdx + 1} 队 · ${activeThemeShort}`,
            { megaUnlocked, kalosDone, arceusUnlocked },
            { isBatchView: false, enemyTypes: activeThemeObj.enemyTypes, toggleHtml: lootToggleHtml }
          );
        } else if (optCaveLootEl) {
          optCaveLootEl.hidden = true;
          optCaveLootEl.innerHTML = "";
        }

        if (activeSquad) {
          const actSim = activeSquad.sim;
          if (activeSquad.squad?.length) {
            caveDisplayedSquad = {
              theme: activeSquad.theme,
              fromSave: isSavePool,
              specs: activeSquad.squad.map((sp) => ({
                id: sp.id, uid: sp.uid || null, _instanceKey: sp._instanceKey || null,
                level: sp.level || 100, rank: sp.rank ?? (isSavePool ? 0 : 5),
                shiny: Boolean(sp.shiny), shinyBonus: sp.shinyBonus ?? (sp.shiny ? 0.20 : 0),
                taste: sp.taste || null, tasteStat: sp.tasteStat || null, tastePct: sp.tastePct || 0
              }))
            };
          }
          const actBanner = `<div class="cave-selected-banner">
            <span>当前展开明细：<strong>第 ${activeIdx + 1} 队 → ${esc(activeThemeShort)}</strong>（敌方：${activeThemeObj.enemyTypes.map((t) => typePillHtml(t)).join(" ")}）</span>
            ${caveDisplayedSquad ? `<button type="button" class="cave-handoff-btn" data-cave-load-custom="inspected">🔬 载入此队去自选预测微调</button>` : `<span>点击上方任意队卡切换查看 3 只属性防御与推荐依据</span>`}
          </div>`;
          const actCards = (activeSquad.squad || []).map((sp, i) => {
            const it = sp._item;
            const m = it?.mon || { id: sp.id, name: getMonName(sp.id), level: sp.level || 100, rank: sp.rank || 0, shiny: Boolean(sp.shiny), types: SIM?.monInfo?.(sp.id)?.t || [], fromSave: isSavePool };
            const edTheme = window.POKECATCH_EDISON_DATA?.underground?.[activeSquad.theme];
            const soloHit = [...(edTheme?.legPool || []), ...(edTheme?.nonLegPool || [])].find((x) => x.id === m.id);
            const mu = activeSquad.matchups?.[i] || getMatchup(sp, activeSquad.theme, maxWildDex);
            return renderRichPokeCard({
              id: m.id,
              name: m.name,
              slotLabel: `队${activeIdx + 1}#${i + 1}`,
              slotTone: activeIdx === 0 ? "" : "is-gold",
              badgeHtml: `<span class="tag tag-teal">${esc(activeThemeShort)}</span><span class="tag tag-cobalt">Lv.${m.level || 100}${m.rank ? ` R${m.rank}` : (isSavePool ? "" : " R5")}${m.shiny ? " ★" : ""}</span>`,
              shiny: Boolean(m.shiny),
              mon: isSavePool ? m : null,
              fromSave: isSavePool,
              flavorOverride: soloHit?.flavor ? `${soloHit.flavor}（主攻 +20%）` : "",
              extraBannerHtml: renderCaveMatchupBanner(mu, activeThemeShort),
              reason: `分配至【${activeThemeShort}】· 本队模拟均 ${actSim?.avgFloor || "—"}F · 预计 ${actSim?.shardEq ? actSim.shardEq.toLocaleString("zh-CN") : "—"} 碎${activeSquad.reason ? `（${activeSquad.reason}）` : ""}`,
              metaLeft: actSim?.valid ? `本队均 <strong>${actSim.avgFloor}F</strong> · ${actSim.shardEq.toLocaleString("zh-CN")}碎` : "",
              metaRight: actSim?.valid ? `${actSim.sph.toLocaleString("zh-CN")}/时 · ${actSim.durationMin}m` : ""
            });
          }).join("");
          optBestTeamEl.innerHTML = actBanner + actCards;
        } else {
          optBestTeamEl.innerHTML = "";
        }

        optTableHeadEl.innerHTML = `<th>排班 / 目标主题</th><th>宝可梦</th><th>推荐口味</th><th>属性</th><th>主题防御与依据</th><th>本队均层 / 碎片</th><th>本队效率</th>`;
        const assignedRows = [];
        squads.forEach((sq, sIdx) => {
          const sqThShort = CAVE_THEME_SHORT[sq.theme] || sq.theme;
          const isActSq = sIdx === activeIdx;
          (sq.squad || []).forEach((sp, mIdx) => {
            const it = sp._item;
            const m = it?.mon || { id: sp.id, name: getMonName(sp.id), level: sp.level || 100, rank: sp.rank || 0, shiny: Boolean(sp.shiny), types: SIM?.monInfo?.(sp.id)?.t || [] };
            const tasteLabel = it?.tasteRec?.primary || getTasteById(m.id)?.primary || "主攻";
            const mu = sq.matchups?.[mIdx] || getMatchup(sp, sq.theme, maxWildDex);
            assignedRows.push(`<tr>
              <td class="boss-id"><span class="tag ${isActSq ? "tag-teal" : "tag-cobalt"}">第 ${sIdx + 1} 队 · ${esc(sqThShort)}</span></td>
              <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(m.name)}</button>${m.shiny ? " ★" : ""} <span class="tag tag-muted">Lv.${m.level || 100}${m.rank ? ` R${m.rank}` : (isSavePool ? "" : " R5")}</span></td>
              <td><span class="tag tag-cobalt">${esc(tasteLabel)}</span></td>
              <td>${(m.types || []).map((t) => typePillHtml(t)).join(" ")}</td>
              <td>${renderCaveMatchupChips(mu, false) || "—"}</td>
              <td>${sq.sim?.valid ? `<span class="tag tag-teal">${sq.sim.avgFloor}F</span> · <strong>${sq.sim.shardEq.toLocaleString("zh-CN")} 碎</strong>` : "—"}</td>
              <td>${sq.sim?.valid ? `${sq.sim.sph.toLocaleString("zh-CN")}/时 (${sq.sim.durationMin}m)` : "—"}</td>
            </tr>`);
          });
        });
        const benchRows = (batchRes?.bench || []).slice(0, 12).map((b, bIdx) => {
          const sp = b.spec;
          const it = sp?._item;
          const m = it?.mon || { id: sp.id, name: getMonName(sp.id), level: sp.level || 100, rank: sp.rank || 0, shiny: Boolean(sp.shiny), types: SIM?.monInfo?.(sp.id)?.t || [] };
          const bestThShort = CAVE_THEME_SHORT[b.bestTheme] || b.bestTheme || "—";
          const tasteLabel = it?.tasteRec?.primary || getTasteById(m.id)?.primary || "主攻";
          const mu = getMatchup(sp, b.bestTheme, maxWildDex);
          return `<tr>
            <td class="boss-id"><span class="tag tag-muted">替补 #${bIdx + 1}</span></td>
            <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(m.name)}</button>${m.shiny ? " ★" : ""} <span class="tag tag-muted">Lv.${m.level || 100}${m.rank ? ` R${m.rank}` : (isSavePool ? "" : " R5")}</span></td>
            <td><span class="tag tag-cobalt">${esc(tasteLabel)}</span></td>
            <td>${(m.types || []).map((t) => typePillHtml(t)).join(" ")}</td>
            <td>${renderCaveMatchupChips(mu, false) || "—"}</td>
            <td>—</td>
            <td>最佳适配：<span class="tag tag-gold">${esc(bestThShort)}</span>${b.margin > 0 ? `（优势 +${Math.round(b.margin)}）` : ""}</td>
          </tr>`;
        });
        optTableBodyEl.innerHTML = [...assignedRows, ...benchRows].join("");
      } else {
        // 单主题模式（完整保留原有单主题排班与全图鉴单主题模拟 + 透明属性防御依据）
        const soloPoolAll = [
          ...(EDISON_UG?.legPool || []),
          ...(EDISON_UG?.nonLegPool || [])
        ];
        const soloMap = new Map(soloPoolAll.map((m) => [m.id, m]));
        const singleThemeShort = CAVE_THEME_SHORT[theme.id] || theme.id;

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

        const enemyTypePills = theme.enemyTypes.map((t) => typePillHtml(t)).join(" ");

        if (isSavePool) {
          const megaUnlocked = true;
          const kalosDone = Boolean(importedSave.kalosDone);
          const arceusUnlocked = Boolean(importedSave.arceusUnlocked);
          const stoneDry = importedSave.underStoneDry || 0;
          const remainingMegaStones = Math.max(0, 6 - (importedSave.underFoundStones || 0));
          const remainingPlates = Math.max(0, 17 - (importedSave.underPlates?.length || 0));
          const maxWildDex = importedSave.maxWildDex || 649;
          const saveSig = `${computeSaveSig()}:${importedSave.underBest || 0}:${usedTodaySet.size}:${candyRunSet.size}:${caveBatchExcludeUsedToday ? 1 : 0}`;
          const cache = (window._caveMultiCache ||= new Map());
          const cacheKey = `${theme.id}:${fromFloor}:${kalosDone ? 1 : 0}:${arceusUnlocked ? 1 : 0}:${stoneDry}:${remainingMegaStones}:${remainingPlates}:${maxWildDex}:${saveSig}`;

          let cachedResult = cache.get(cacheKey);
          if (!cachedResult) {
            const allInstances = getSaveCaveInstances().filter((m) => {
              const uid = m.instanceKey?.startsWith("uid:") ? m.instanceKey.slice(4) : (m.uid || "");
              if (restingGods.has(dispatchKey(m)) || (uid && candyRunSet.has(String(uid)))) return false;
              if (sameUnderDay && caveBatchExcludeUsedToday && uid && usedTodaySet.has(uid)) return false;
              return true;
            });
            const scoredAll = allInstances.map(scoreCaveMon);
            scoredAll.sort((a, b) => (b.enduranceIndex - a.enduranceIndex) || (b.avgHit - a.avgHit) || (b.mon.level - a.mon.level));

            const speciesCopyCount = new Map();
            const shortlisted = [];
            for (const it of scoredAll) {
              const cnt = speciesCopyCount.get(it.mon.id) || 0;
              if (cnt >= 4) continue;
              speciesCopyCount.set(it.mon.id, cnt + 1);
              shortlisted.push(it);
              if (shortlisted.length >= 72) break;
            }

            if (canUseUgWorker() && typeof window.POKECATCH_UG_WORKER.optimizeSquadAsync === "function" && SIM?.optimizeUndergroundSquad) {
              const myEpoch = ugWorkerEpoch;
              const preserveOld = window._activeCaveTheme === theme.id && Boolean(optCaveMultiSquadEl?.innerHTML?.trim());
              window._activeCaveTheme = theme.id;
              renderCaveComputingState(`单主题【${singleThemeShort}】4 队不重复排班`, `起步 ${fromFloor}F · 后台逐队求解`, preserveOld);
              (async () => {
                const usedInstances = new Set();
                const squads = [];
                for (let s = 0; s < 4; s++) {
                  const remaining = shortlisted.filter((it) => !usedInstances.has(dispatchKey(it.mon)));
                  if (!remaining.length) break;
                  const specs = remaining.map((it) => toUgSpec(it.mon, it));
                  const sqOpts = {
                    fromFloor,
                    runs: 14,
                    megaUnlocked,
                    kalosDone,
                    arceusUnlocked,
                    stoneDry,
                    remainingMegaStones,
                    remainingPlates,
                    maxWildDex,
                    allowMultiMega: false,
                    allowDupSpecies: false
                  };
                  const res = await window.POKECATCH_UG_WORKER.optimizeSquadAsync(theme.id, specs, sqOpts, {
                    channel: "cave-main",
                    cacheKey: `ep${myEpoch}|singleSave|${cacheKey}|s${s}`
                  });
                  if (!res || res.stale || myEpoch !== ugWorkerEpoch || myRenderSeq !== ugRenderSeq) return;
                  let chosenItems = [];
                  let sqSim = null;
                  if (res.ok && res.result?.squad?.length) {
                    chosenItems = res.result.squad.map((sp) => sp._item).filter(Boolean);
                    sqSim = res.result.sim || null;
                  } else if (!res.ok) {
                    try {
                      const ugRes = SIM.optimizeUndergroundSquad(theme.id, specs, sqOpts);
                      if (ugRes?.squad?.length) {
                        chosenItems = ugRes.squad.map((sp) => sp._item).filter(Boolean);
                        sqSim = ugRes.sim || null;
                      }
                    } catch (_) {
                      // Fall through to heuristic fallback below
                    }
                  }
                  if (!chosenItems.length) {
                    for (const it of remaining) {
                      if (chosenItems.length >= 3) break;
                      if (!isLegalTeamMember(chosenItems.map((x) => x.mon), it.mon, { isElite: false, allowMultiMega: false })) continue;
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
                  for (const it of chosenItems) usedInstances.add(dispatchKey(it.mon));
                  squads.push({ squadIdx: s, members: chosenItems, sim: sqSim });
                }
                if (myEpoch !== ugWorkerEpoch) return;
                const fresh = { squads, scoredAll, fromFloor };
                if (cache.size > 16) cache.clear();
                cache.set(cacheKey, fresh);
                if (myRenderSeq !== ugRenderSeq) return;
                if (activeOptMode === "cave" && (optTargetEl?.value || defaultCaveTarget) === theme.id) {
                  clearCavePendingVisuals();
                  renderOptimizer();
                }
              })();
              return;
            }

            const usedInstances = new Set();
            const squads = [];
            for (let s = 0; s < 4; s++) {
              const remaining = shortlisted.filter((it) => !usedInstances.has(dispatchKey(it.mon)));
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
                  allowMultiMega: false,
                  allowDupSpecies: false
                });
                if (ugRes?.squad?.length) {
                  chosenItems = ugRes.squad.map((sp) => sp._item).filter(Boolean);
                  sqSim = ugRes.sim || null;
                }
              }
              if (!chosenItems.length) {
                for (const it of remaining) {
                  if (chosenItems.length >= 3) break;
                  if (!isLegalTeamMember(chosenItems.map((x) => x.mon), it.mon, { isElite: false, allowMultiMega: false })) continue;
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
              for (const it of chosenItems) usedInstances.add(dispatchKey(it.mon));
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
                <div class="opt-kpi-label">单主题排班（4 队不重复个体）</div>
                <div class="opt-kpi-val"><strong>${squads.length} 支 3 人队</strong></div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">共 ${totalAssigned} 只独立个体 · 单队限 1 Mega · 支持普通+异色同队</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">当前查看 · 第 ${activeIdx + 1} 队${activeIdx === 0 ? "（主力）" : ""}</div>
                <div class="opt-kpi-val">${activeSim?.valid ? `<span class="tag tag-teal">均 ${activeSim.avgFloor}F</span> ${Number.isFinite(activeSim.p20) ? `<span class="cave-p20-chip" title="20%分位稳定下限">P20 ${Math.round(activeSim.p20)}F</span> ` : ""}<span style="font-size:0.78rem;color:var(--ink-soft);">最高 ${activeSim.maxFloor}F</span>` : `起步 ${fromFloor}F`}</div>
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
                    const p20Badge = sq.sim?.valid && Number.isFinite(sq.sim.p20)
                      ? `<span class="cave-p20-chip" title="20%分位下限层数（稳定性）">P20 ${Math.round(sq.sim.p20)}F</span>`
                      : "";
                    const sqGeodes = sq.sim?.loot?.geodes ? sq.sim.loot.geodes.slice(0, 4).reduce((a, b) => a + b, 0) : 0;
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
                        const mu = getMatchup(m, theme.id, maxWildDex);
                        return `<div class="cave-member-chip has-mu${m.shiny ? " is-shiny" : ""}">
                          <div class="cave-member-top">
                            ${renderMemberSpriteHtml(m.id, m.name, m.shiny)}
                            <div class="cave-member-info">
                              <span class="cave-member-name">${esc(m.name)}${m.shiny ? " ★" : ""}</span>
                              <span class="cave-member-lv">${esc(lvMeta)}</span>
                              <span class="cave-member-sub">${esc(subHint)}</span>
                            </div>
                          </div>
                          ${renderCaveMatchupChips(mu, true)}
                        </div>`;
                      })
                      .join("");
                    return `<div class="cave-squad-card ${isPrimary ? "is-primary" : ""} ${isAct ? "is-active" : ""}" role="button" tabindex="0" aria-selected="${isAct}" data-cave-squad-idx="${idx}">
                      <div class="cave-squad-head">
                        <div class="cave-squad-title">
                          <span class="cave-squad-rank ${isPrimary ? "is-primary" : ""}">${sqTitle}</span>
                        </div>
                        <span class="cave-squad-floor">${floorBadge} ${p20Badge}</span>
                      </div>
                      <div class="cave-squad-members">${membersHtml}</div>
                      <div class="cave-squad-foot"><span>${footLeft}</span><span>${footRight}</span></div>
                    </div>`;
                  })
                  .join("")
              : `<div class="empty-state" style="grid-column:1 / -1;">存档中暂无可用于地下洞窟的宝可梦。</div>`;
          }

          renderCaveLootCard(activeSim, `第 ${activeIdx + 1} 队`, { megaUnlocked, kalosDone, arceusUnlocked }, { enemyTypes: theme.enemyTypes });
          if (activeSquad?.members?.length) {
            renderCaveStartCompare(theme.id, activeSquad.members.map((it) => toUgSpec(it.mon, it)), {
              maxStartFloor: importedSave?.underBest || 150,
              runs: 10,
              megaUnlocked,
              kalosDone,
              arceusUnlocked,
              stoneDry,
              remainingMegaStones,
              remainingPlates,
              maxWildDex
            });
          }

          const displayMembers = activeSquad?.members || [];
          if (displayMembers.length) {
            caveDisplayedSquad = {
              theme: theme.id,
              fromSave: true,
              specs: displayMembers.map((it) => toUgSpec(it.mon, it))
            };
          }
          const singleSaveBanner = displayMembers.length
            ? `<div class="cave-selected-banner">
                <span>当前展开明细：<strong>第 ${activeIdx + 1} 队 → ${esc(singleThemeShort)}</strong>（敌方：${enemyTypePills}）</span>
                <button type="button" class="cave-handoff-btn" data-cave-load-custom="inspected">🔬 载入此队去自选预测微调</button>
              </div>`
            : "";
          optBestTeamEl.innerHTML = singleSaveBanner + displayMembers
            .map((item, i) => {
              const mu = getMatchup(item.mon, theme.id, maxWildDex);
              return renderRichPokeCard({
                id: item.mon.id,
                name: item.mon.name,
                slotLabel: `队${activeIdx + 1}#${i + 1}`,
                slotTone: activeIdx === 0 ? "" : "is-gold",
                badgeHtml: `<span class="tag tag-cobalt">Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}${item.mon.shiny ? " ★" : ""}</span>`,
                shiny: item.mon.shiny,
                mon: item.mon,
                fromSave: true,
                flavorOverride: item.sim?.flavor ? `${item.sim.flavor}（主攻 +20%）` : "",
                extraBannerHtml: renderCaveMatchupBanner(mu, singleThemeShort),
                reason: item.sim
                  ? `单刷 R0 ${item.sim.r0}F → R5 ${item.sim.r5}F · 第 ${activeIdx + 1} 队模拟均 ${activeSim?.avgFloor || item.estFloor}F`
                  : activeSim?.valid
                  ? `第 ${activeIdx + 1} 队模拟均 ${activeSim.avgFloor}F · 预计 ${activeSim.shardEq.toLocaleString()} 碎片`
                  : `主攻 ${item.bestMoveLabel} · 均伤 ${item.avgHit}`,
                metaLeft: activeSim?.valid ? `本队均 <strong>${activeSim.avgFloor}F</strong> · ${activeSim.shardEq.toLocaleString()}碎` : (item.sim ? `实测预估 <strong>${item.estFloor}F</strong>` : `HP ${item.hp}`),
                metaRight: activeSim?.valid ? `${activeSim.sph.toLocaleString()}/时 · ${activeSim.durationMin}m` : `续航指数 ${item.enduranceIndex}`
              });
            })
            .join("");

          const activeKeys = new Set(displayMembers.map((x) => x.mon.instanceKey));
          const tableList = [...displayMembers, ...scoredAll.filter((x) => !activeKeys.has(x.mon.instanceKey)).slice(0, 12)];
          optTableHeadEl.innerHTML = `<th>排班</th><th>宝可梦</th><th>推荐口味</th><th>属性</th><th>主题防御与依据</th><th>实测 R0 / R5</th><th>预估单刷</th><th>续航指数</th>`;
          optTableBodyEl.innerHTML = tableList
            .map((item, idx) => {
              const assignedNo = squadSlotMap.get(item.mon.instanceKey);
              const slotBadge = assignedNo
                ? `<span class="tag ${assignedNo === activeIdx + 1 ? "tag-teal" : "tag-cobalt"}">第 ${assignedNo} 队</span>`
                : `<span class="tag tag-muted">替补 #${idx + 1}</span>`;
              const mu = getMatchup(item.mon, theme.id, maxWildDex);
              return `<tr>
                <td class="boss-id">${slotBadge}</td>
                <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${item.mon.id}">${esc(item.mon.name)}</button>${item.mon.shiny ? " ★" : ""} <span class="tag tag-muted">Lv.${item.mon.level}${item.mon.rank ? ` R${item.mon.rank}` : ""}</span></td>
                <td><span class="tag tag-cobalt">${item.sim?.flavor ? `${item.sim.flavor}(+20%)` : item.tasteRec.primary}</span></td>
                <td>${item.mon.types.map((t) => typePillHtml(t)).join(" ")}</td>
                <td>${renderCaveMatchupChips(mu, false) || "—"}</td>
                <td>${item.sim ? `${item.sim.r0}F / <strong>${item.sim.r5}F</strong>` : "—"}</td>
                <td>${item.estFloor ? `<span class="tag tag-teal">${item.estFloor}F</span>` : "—"}</td>
                <td><span class="tag ${assignedNo ? "tag-gold" : "tag-cobalt"}">${item.enduranceIndex}</span></td>
              </tr>`;
            })
            .join("");
        } else {
          // 全图鉴满配单主题最优解（Lv.100 R5 全异色 · 含闪光神兽 & 50 种 Mega）
          if (optCaveMultiSquadEl) {
            optCaveMultiSquadEl.hidden = true;
            optCaveMultiSquadEl.innerHTML = "";
          }
          const liveCache = (window._caveLiveCache ||= new Map());
          const liveKey = `${theme.id}:${fromFloor}:${tasteMult}:${candidates.length}`;
          let liveCached = liveCache.get(liveKey);
          if (!liveCached) {
            const scored = candidates.map(scoreCaveMon);
            scored.sort((a, b) => (b.enduranceIndex - a.enduranceIndex) || (b.avgHit - a.avgHit));
            const top3 = [];
            for (const item of scored) {
              if (!isLegalTeamMember(top3.map((x) => x.mon), item.mon, { isElite: false, allowMultiMega: false })) continue;
              top3.push(item);
              if (top3.length >= 3) break;
            }
            const liveSpecs = candidates.map((m) => toUgSpec(m));
            const liveSquadOpts = {
              fromFloor,
              runs: 20,
              megaUnlocked: true,
              kalosDone: true,
              arceusUnlocked: true,
              remainingMegaStones: 6,
              remainingPlates: 17,
              maxWildDex: 721,
              allowMultiMega: false
            };
            const mapLiveCards = (ugOpt) => (
              ugOpt?.squad?.length
                ? ugOpt.squad.map((sp) => (
                    scored.find((x) => x.mon.id === sp.id && Boolean(x.mon.shiny) === Boolean(sp.shiny)) ||
                    scored.find((x) => x.mon.id === sp.id) || {
                      mon: candidates.find((c) => c.id === sp.id) || { id: sp.id, name: getMonName(sp.id), level: sp.level, rank: sp.rank, shiny: sp.shiny, types: [] },
                      sim: soloMap.get(sp.id),
                      estFloor: ugOpt.sim?.avgFloor || 0,
                      lossPct: "—",
                      avgHit: "—",
                      hp: "—",
                      bestMoveLabel: "主攻",
                      enduranceIndex: "—",
                      tasteRec: { primary: "辣(物攻)", shortPrimary: "辣" }
                    }
                  ))
                : top3
            );

            if (canUseUgWorker() && typeof window.POKECATCH_UG_WORKER.optimizeSquadAsync === "function" && SIM?.optimizeUndergroundSquad && candidates.length) {
              const myEpoch = ugWorkerEpoch;
              const preserveOld = window._activeCaveTheme === theme.id && Boolean(optBestTeamEl?.innerHTML?.trim());
              window._activeCaveTheme = theme.id;
              renderCaveComputingState(`求解单主题【${singleThemeShort}】全图鉴满配`, `20 局实机模拟 · 起步 ${fromFloor}F`, preserveOld);
              window.POKECATCH_UG_WORKER.optimizeSquadAsync(theme.id, liveSpecs, liveSquadOpts, {
                channel: "cave-main",
                cacheKey: `ep${myEpoch}|singleLive|${liveKey}`
              }).then((res) => {
                if (!res || res.stale || myEpoch !== ugWorkerEpoch) return;
                let ugOpt = res.ok && res.result ? res.result : null;
                if (!ugOpt) {
                  try {
                    ugOpt = SIM.optimizeUndergroundSquad(theme.id, liveSpecs, liveSquadOpts);
                  } catch (_) {
                    clearCavePendingVisuals();
                    return;
                  }
                }
                const fresh = { scored, ugOpt, liveCardsList: mapLiveCards(ugOpt) };
                if (liveCache.size > 36) liveCache.clear();
                liveCache.set(liveKey, fresh);
                if (myRenderSeq !== ugRenderSeq) return;
                if (activeOptMode === "cave" && (optTargetEl?.value || defaultCaveTarget) === theme.id) {
                  clearCavePendingVisuals();
                  renderOptimizer();
                }
              });
              return;
            }

            const ugOpt = SIM?.optimizeUndergroundSquad && candidates.length
              ? SIM.optimizeUndergroundSquad(theme.id, liveSpecs, liveSquadOpts)
              : null;
            liveCached = { scored, ugOpt, liveCardsList: mapLiveCards(ugOpt) };
            if (liveCache.size > 36) liveCache.clear();
            liveCache.set(liveKey, liveCached);
          }
          window._activeCaveTheme = theme.id;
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
                <div class="opt-kpi-val">${ugSim?.valid ? `<span class="tag tag-teal">均 ${ugSim.avgFloor}F</span> ${Number.isFinite(ugSim.p20) ? `<span class="cave-p20-chip" title="20%分位稳定下限">P20 ${Math.round(ugSim.p20)}F</span> ` : ""}<span style="font-size:0.78rem;color:var(--ink-soft);">最高 ${ugSim.maxFloor}F</span>` : "—"}</div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">起步 ${ugSim?.fromFloor || fromFloor}F${tasteTagLabel}</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">单趟碎片等值 / 金币</div>
                <div class="opt-kpi-val">${ugSim?.valid ? `<strong>${ugSim.shardEq.toLocaleString("zh-CN")} 碎</strong>` : "—"}</div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">${ugSim?.valid ? `${ugSim.sph.toLocaleString("zh-CN")}/时 · ₽${(ugSim.loot?.money || 0).toLocaleString("zh-CN")} · ${ugSim.durationMin}m` : "实机掉落模型"}</div>
              </div>
              <div class="opt-kpi-box">
                <div class="opt-kpi-label">实机配队规则</div>
                <div class="opt-kpi-val">3 人 · 单队限 1 Mega</div>
                <div style="font-size:0.75rem;color:var(--ink-soft);margin-top:2px;">全图鉴 Lv.100 R5 全异色(+20%) · 点「自由跨主题联排」排 4 队</div>
              </div>
            </div>`;

          renderCaveLootCard(ugSim, "全图鉴满配最优队", { megaUnlocked: true, kalosDone: true, arceusUnlocked: true }, { enemyTypes: theme.enemyTypes });
          if (liveCardsList.length) {
            renderCaveStartCompare(theme.id, liveCardsList.map((item) => toUgSpec(item.mon)), {
              maxStartFloor: 150,
              runs: 10,
              megaUnlocked: true,
              kalosDone: true,
              arceusUnlocked: true,
              remainingMegaStones: 6,
              remainingPlates: 17,
              maxWildDex: 721
            });
          }

          if (liveCardsList.length) {
            caveDisplayedSquad = {
              theme: theme.id,
              fromSave: false,
              specs: liveCardsList.map((item) => toUgSpec(item.mon))
            };
          }
          const singleLiveBanner = liveCardsList.length
            ? `<div class="cave-selected-banner">
                <span>全图鉴满配最优队 · <strong>${esc(singleThemeShort)}</strong>（敌方：${enemyTypePills}）</span>
                <button type="button" class="cave-handoff-btn" data-cave-load-custom="inspected">🔬 载入此队去自选预测微调</button>
              </div>`
            : "";

          optBestTeamEl.innerHTML = singleLiveBanner + liveCardsList
            .map((item, i) => {
              const mu = ugOpt?.matchups?.[i] || getMatchup(item.mon, theme.id, 721);
              return renderRichPokeCard({
                id: item.mon.id,
                name: item.mon.name,
                slotLabel: `#${i + 1}`,
                badgeHtml: `<span class="tag tag-cobalt">Lv.${item.mon.level || 100} R${item.mon.rank ?? 5}${item.mon.shiny ? " ★" : ""}</span>`,
                shiny: item.mon.shiny,
                flavorOverride: item.sim?.flavor ? `${item.sim.flavor}（主攻 +20%）` : "",
                extraBannerHtml: renderCaveMatchupBanner(mu, singleThemeShort),
                reason: item.sim
                  ? `单刷参考 R0 ${item.sim.r0}F → R5 ${item.sim.r5}F · 全队模拟均 ${ugSim?.avgFloor || item.estFloor}F`
                  : ugSim?.valid
                  ? `本地模拟全队均 ${ugSim.avgFloor}F · 预计 ${ugSim.shardEq.toLocaleString()} 碎片`
                  : `高血高伤续航 · 均伤 ${item.avgHit}`,
                metaLeft: ugSim?.valid ? `全队均 <strong>${ugSim.avgFloor}F</strong> · ${ugSim.shardEq.toLocaleString()}碎` : (item.sim ? `实测预估 <strong>${item.estFloor}F</strong>` : `HP ${item.hp}`),
                metaRight: ugSim?.valid ? `${ugSim.sph.toLocaleString()}/时 · ${ugSim.durationMin}m` : `续航指数 ${item.enduranceIndex}`
              });
            })
            .join("");

          const pickedLiveIds = new Set(liveCardsList.map((x) => x.mon.id));
          const liveTableList = [...liveCardsList, ...scored.filter((x) => !pickedLiveIds.has(x.mon.id)).slice(0, 9)];
          optTableHeadEl.innerHTML = `<th>排名</th><th>宝可梦</th><th>推荐口味</th><th>属性</th><th>主题防御与依据</th><th>单刷参考 R0/R5</th><th>预估层参考</th><th>续航指数</th>`;
          optTableBodyEl.innerHTML = liveTableList
            .map(
              (item, idx) => {
                const mu = getMatchup(item.mon, theme.id, 721);
                return `
              <tr>
                <td class="boss-id">${idx < liveCardsList.length ? `<span class="tag tag-teal">主力 #${idx + 1}</span>` : `#${idx + 1}`}</td>
                <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${item.mon.id}">${esc(item.mon.name)}</button>${item.mon.shiny ? " ★" : ""} <span class="tag tag-muted">Lv.${item.mon.level || 100} R${item.mon.rank ?? 5}${item.mon.shiny ? " ★" : ""}</span></td>
                <td><span class="tag tag-cobalt">${item.sim?.flavor ? `${item.sim.flavor}(+20%)` : item.tasteRec.primary}</span></td>
                <td>${item.mon.types.map((t) => typePillHtml(t)).join(" ")}</td>
                <td>${renderCaveMatchupChips(mu, false) || "—"}</td>
                <td>${item.sim ? `${item.sim.r0}F / <strong>${item.sim.r5}F</strong>` : "—"}</td>
                <td>${item.estFloor ? `<span class="tag tag-teal">${item.estFloor}F</span>` : "—"}</td>
                <td><span class="tag ${idx < liveCardsList.length ? "tag-gold" : "tag-cobalt"}">${item.enduranceIndex}</span></td>
              </tr>`;
              }
            )
            .join("");
        }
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
      const fromSave = rosterForBoss(importedSave?.mons || [], activeOptMode === "world" ? 493 : null)
        .filter(m => m.activity !== "trade" && engine.monInfo(m.id));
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
        const shield = worldShieldState(saveMode ? importedSave?.wb : undefined);
        if (!shield.remaining) return showEmpty("今日破盾次数已用完，巴黎时间 18:00 重置。");
        const roster = saveMode
          ? fromSave.filter(m => m.uid == null || !shield.used.has(String(m.uid)))
          : theoryIds(false).map(id => templateMon(id, rank, rank > 0));
        const groups = raid.shieldPlan(roster, boost, shield.bossType, shield.remaining);
        if (!groups.length) return showEmpty("存档中没有可出战的破盾队员。");
        const total = key => groups.reduce((n, team) => n + team[key], 0);
        const count = groups.reduce((n, g) => n + g.team.length, 0);
        const picker = `<select class="select-input" aria-label="选择实机护盾增伤" data-shield-boost>
          ${[1, 1.5, 2].map(x => `<option value="${x}" ${x === boost ? "selected" : ""}>×${x}${x === 1 ? " 无增伤" : ""}</option>`).join("")}
        </select>`;
        optSummaryEl.innerHTML = `<div class="opt-kpi-row">
          ${kpi("阿尔宙斯 · 每日破盾", `${groups.length} 队 · ${count} 只`, saveMode ? "按仓库个体计算" : `Lv.100 · R${rank}${rank ? " · 全异色（含闪光神兽，破盾固定 +10%）" : " · 无异色"}`)}
          ${kpi("常规伤害 · 未计浮动", fmt(total("damage")), `约 ${fmt(total("low"))} – ${fmt(total("high"))}`)}
          ${kpi("当日增伤", picker, shield.bossType ? `二阶段 · ${esc(typeNameMap[shield.bossType])}系护盾 · 已计克制` : "按游戏显示手动选择，未知属性未计克制")}
          ${kpi("单队战力 ≥ 2,312", "持续 80 秒封顶", "超出仍增伤，可优先补足各队时长")}
          </div>`;
        setOptBottomNotes(
          `<p class="region-summary">神奥联盟通关后开放。巴黎周五 18:00 起，护盾最多持续 3 天，每天 18:00 重置 3 次攻击，每只个体每天限用一次。破盾后立即进入 24 小时捕获期。</p>` +
          `<p class="region-summary">战力取物攻与特攻较高值，全物种异色（含闪光神兽 & Mega，除 #90125、#90225 外）破盾固定 +10%，忽略地区闪光图鉴、口味、招式与昼夜。按战力分组后尝试跨队调换。时长为 60 × √(战力 ÷ 1,300)，限 20–80 秒，伤害逐只取整。${saveMode ? "按存档剩余次数与出战记录计算。" : ""}</p>`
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
          `<tr><td>#${i + 1}</td><td>${esc(names(m.id))}${m.shiny ? " ★" : ""}</td><td>${badge(m)}</td><td>${raid.shieldPower(m)}</td><td>${fmt(Math.round(raid.shieldPower(m) * model.WORLDBOSS.DPS * g.duration * boost * raid.typeMul(m, shield.bossType)))}</td></tr>`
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
        // Arceus lives in the World Boss tab, outside the regular boss picker.
        renderBossCustomDiagPanel({
          boss: { id: 493, name: "阿尔宙斯" },
          eliteTier: 0,
          eliteLabel: "世界首领捕获",
          exactSimOpts: { night },
          recSquad: squad.map(m => ({ ...m, fromSave: saveMode })),
          recWinRate: sim?.winRate
        });
        if (!squad?.length) return showEmpty(budget ? "没有可用的 R0 个体。请切换至速刷方案以纳入已升阶成员。" : "存档中没有可用于神奥挑战的个体。");
        optSummaryEl.innerHTML = `<div class="opt-kpi-row">
          ${kpi("阿尔宙斯 · 捕获战", budget ? "免宝石 · R0" : "Lv.100 R5 全异色速攻", `${squad.length} 只 · 首领 ${fmt(sim.bossHp)} HP`)}
          ${kpi(`${tierLabel} · 模拟 ${sim.runs} 局`, `胜率 ${sim.winRate}%`, `平均 ${sim.avgTurns} 回合 · 倒下 ${sim.avgKOs} 只`)}
          ${kpi("每次有效胜利", "1% 捕获率", "先留出仓库空位，捕获成功后当期结束")}
          ${kpi("累计捕获概率", "69 胜约 50%", "230 胜约 90%，不保证必出")}
          </div>`;
        setOptBottomNotes(
          `<p class="region-summary">破盾后限时 24 小时。格斗招式克制一般系，幽灵系可免疫一般招式，但要防其他属性的攻击。模拟胜率与捕获概率分开计算。</p>` +
          `<p class="region-summary"><strong>v0.6.422 二阶段 &amp; 阿尔宙斯精英 I–V：</strong>挑战阿尔宙斯不可借用好友宝可梦。首捕后触发二阶段 3 条隐藏属性护盾（克制属性破盾 ×1.5，阿尔宙斯禁入破盾与首领战）；破盾后延长 24h 并开放阿尔宙斯精英 I–V（每周 3 系轮换、战中变系换场，I–IV 自选对应系至尊宝石，V 开启 1% 异色阿尔宙斯三选一）。普通与异色阿尔宙斯各自独立统计 R5 形态，每种全属性 +1%，集齐同色 18 种后为 +20%。</p>` +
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
            id: m.id, level: m.level || 100, rank: m.rank || 0, shiny: Boolean(m.shiny), shinyBonus: m.shinyBonus, godStat: m.godStat,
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
      const scanToggle = e.target.closest("[data-boss-scan-toggle]");
      if (scanToggle) {
        bossScanState.open = !bossScanState.open;
        if (!bossScanState.open) cancelBossBatchScan();
        renderBossPicker(false);
        renderBossScanPanel();
        return;
      }
      const busyBtn = e.target.closest("[data-boss-busy-toggle]");
      if (busyBtn) {
        bossIncludeBusy = !bossIncludeBusy;
        renderBossPicker(false);
        renderOptimizer();
        return;
      }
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
  if (bossScanPanelEl) {
    bossScanPanelEl.addEventListener("click", (e) => {
      const tierBtn = e.target.closest("[data-scan-tier]");
      if (tierBtn) {
        cancelBossBatchScan();
        bossScanState.tier = Number(tierBtn.dataset.scanTier) === 5 ? 5 : 6;
        bossScanState.results = [];
        renderBossScanPanel();
        return;
      }
      const scopeBtn = e.target.closest("[data-scan-scope]");
      if (scopeBtn) {
        cancelBossBatchScan();
        bossScanState.scope = scopeBtn.dataset.scanScope === "all" ? "all" : "unowned";
        bossScanState.results = [];
        renderBossScanPanel();
        return;
      }
      if (e.target.closest("[data-scan-start]")) {
        startBossBatchScan({ force: false });
        return;
      }
      if (e.target.closest("[data-scan-stop]")) {
        cancelBossBatchScan();
        renderBossScanPanel();
        return;
      }
      const jumpBtn = e.target.closest("[data-scan-jump]");
      if (jumpBtn) {
        const [bId, bTier] = String(jumpBtn.dataset.scanJump || "").split(":");
        if (bId) jumpToOptimizerTarget("boss", Number(bId), Number(bTier || 6));
      }
    });
  }
  document.addEventListener("click", (e) => {
    const openScan = e.target.closest("[data-open-boss-scan]");
    if (openScan) {
      bossScanState.open = true;
      switchWorkspace("optimizer", "boss", true);
      renderBossPicker(false);
      renderBossScanPanel();
      return;
    }
    const cShiny = e.target.closest("[data-cockpit-shiny]");
    if (cShiny) {
      switchWorkspace("shiny", cShiny.dataset.cockpitShiny || "egg", true);
      return;
    }
    const cPred = e.target.closest("[data-cockpit-predict]");
    if (cPred) {
      switchWorkspace("predict", cPred.dataset.cockpitPredict || "trade", true);
    }
  });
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
      invalidateAllCaveCaches({ includeLive: true });
      renderOptimizer();
    });
  }
  const handleCaveCustomQuickFill = (action) => {
    const todayParis = getParisSchedule().date;
    const sameDay = Boolean(importedSave && todayParis && importedSave.underDay === todayParis);
    const usedSet = new Set(sameDay ? (importedSave.underUsed || []) : []);
    if (action === "clear") {
      caveCustomSlots = [createEmptyCustomSlot(), createEmptyCustomSlot(), createEmptyCustomSlot()];
      caveCustomSlotQueries = ["", "", ""];
      caveCustomUserEdited = true;
      renderOptimizer();
      return;
    }
    if (action === "flooded_dragons") {
      caveCustomTheme = "flooded";
      caveCustomSource = "dex";
      caveCustomSlots = [64602, 644, 483].map((id) => createCustomDexSlot(id));
      caveCustomSlotQueries = ["", "", ""];
      caveCustomUserEdited = true;
      renderOptimizer();
      return;
    }
    if (action === "flooded_garchomp") {
      caveCustomTheme = "flooded";
      caveCustomSource = "dex";
      caveCustomSlots = [74451, 644, 483].map((id) => createCustomDexSlot(id));
      caveCustomSlotQueries = ["", "", ""];
      caveCustomUserEdited = true;
      renderOptimizer();
      return;
    }
    if (action === "active_save" && importedSave && Array.isArray(importedSave.underActiveSlots) && importedSave.underActiveSlots.length) {
      const sl = importedSave.underActiveSlots.find((s) => normalizeCaveThemeKey(s.theme) === caveCustomTheme) || importedSave.underActiveSlots[0];
      const thKey = normalizeCaveThemeKey(sl.theme) || caveCustomTheme;
      loadSquadIntoCustomSim({ theme: thKey, fromSave: true, specs: sl.mons || [] });
      return;
    }
    if (action === "optimal") {
      const isSavePoolNow = normalizePoolMode(optPoolEl?.value) === "save" && Boolean(importedSave);
      const effSrc = resolveCustomSource(isSavePoolNow);
      const fromRaw = optCaveFromEl?.value || "auto";
      const fromF = fromRaw !== "auto" && Number.isFinite(Number(fromRaw))
        ? Math.max(1, Number(fromRaw))
        : (effSrc === "save" ? ([1, ...model.UNDERGROUND.START_FLOORS].filter((f) => f <= (importedSave?.underBest || 1)).pop() || 1) : 150);
      const optRef = typeof window._caveCustomResolveOpt === "function"
        ? window._caveCustomResolveOpt(caveCustomTheme, effSrc, fromF)
        : null;
      if (optRef?.squad?.length) {
        loadSquadIntoCustomSim({ theme: caveCustomTheme, fromSave: effSrc === "save", specs: optRef.squad });
      }
    }
  };
  if (optCaveControlsEl) {
    optCaveControlsEl.addEventListener("click", (e) => {
      const refreshBtn = e.target.closest("[data-cave-refresh-save]");
      if (refreshBtn) {
        triggerOneClickSaveRefresh();
        return;
      }
      const previewBtn = e.target.closest("[data-cave-live-preview]");
      if (previewBtn) {
        caveLivePreviewNext = !caveLivePreviewNext;
        caveLiveLootView = "idle";
        renderOptimizer();
        return;
      }
      const targetBtn = e.target.closest("[data-cave-target]");
      if (targetBtn && optTargetEl) {
        const nextTarget = targetBtn.dataset.caveTarget;
        if (nextTarget === CAVE_LIVE_BAYS_ID && importedSave && optPoolEl && optPoolEl.value !== "save") {
          optPoolEl.value = "save";
        }
        optTargetEl.value = nextTarget;
        window._activeCaveSquadIdx = 0;
        renderOptimizer();
        return;
      }
      const customThemeBtn = e.target.closest("[data-cave-custom-theme]");
      if (customThemeBtn) {
        const thId = customThemeBtn.dataset.caveCustomTheme;
        if (CAVE_ALL_THEMES.includes(thId)) {
          caveCustomTheme = thId;
          renderOptimizer();
        }
        return;
      }
      const customSrcBtn = e.target.closest("[data-cave-custom-source]");
      if (customSrcBtn) {
        const nextSrc = customSrcBtn.dataset.caveCustomSource;
        if (nextSrc === "save" && !importedSave) {
          showToast("请先同步或导入游戏存档");
          return;
        }
        if (nextSrc === "save" || nextSrc === "dex") {
          caveCustomSource = nextSrc;
          caveCustomUserEdited = true;
          caveCustomSlotQueries = ["", "", ""];
          if (nextSrc === "dex") {
            caveCustomSlots = [0, 1, 2].map((i) => {
              const sl = caveCustomSlots[i];
              if (!sl || sl.empty || !sl.id) return createEmptyCustomSlot();
              const domStat = sl.saveTaste ? (dominantTasteStatFromSave(sl.saveTaste) || defaultTasteStatForId(sl.id)) : (sl.tasteStat || defaultTasteStatForId(sl.id));
              return createCustomDexSlot(sl.id, {
                level: sl.level,
                rank: sl.rank,
                shiny: sl.shiny,
                shinyBonus: sl.shiny ? (sl.shinyBonus || 0.20) : 0,
                tasteStat: domStat
              });
            });
          } else if (importedSave) {
            const todayParis = getParisSchedule().date;
            const sameDay = Boolean(todayParis && importedSave.underDay === todayParis);
            const usedSet = new Set(sameDay ? (importedSave.underUsed || []) : []);
            const savePool = getAllSaveCustomInstances(usedSet);
            const pickedKeys = new Set();
            caveCustomSlots = [0, 1, 2].map((i) => {
              const sl = caveCustomSlots[i];
              let hit = null;
              if (sl && !sl.empty && sl.id) {
                hit =
                  savePool.find((x) => !pickedKeys.has(x.instanceKey) && x.id === Number(sl.id) && x.shiny === Boolean(sl.shiny)) ||
                  savePool.find((x) => !pickedKeys.has(x.instanceKey) && x.id === Number(sl.id));
              }
              if (!hit) {
                hit = savePool.find((x) => !pickedKeys.has(x.instanceKey)) || null;
              }
              if (!hit) return createEmptyCustomSlot();
              pickedKeys.add(hit.instanceKey);
              return createCustomSaveSlot({ ...hit.rawMon, instanceKey: hit.instanceKey, shinyBonus: hit.shinyBonus }, usedSet);
            });
          }
          renderOptimizer();
        }
        return;
      }
      const toDexBtn = e.target.closest("[data-cave-custom-to-dex]");
      if (toDexBtn) {
        caveCustomSource = "dex";
        caveCustomUserEdited = true;
        caveCustomSlotQueries = ["", "", ""];
        caveCustomSlots = [0, 1, 2].map((i) => {
          const sl = caveCustomSlots[i];
          if (!sl || sl.empty || !sl.id) return createEmptyCustomSlot();
          const domStat = sl.saveTaste ? (dominantTasteStatFromSave(sl.saveTaste) || defaultTasteStatForId(sl.id)) : (sl.tasteStat || defaultTasteStatForId(sl.id));
          return createCustomDexSlot(sl.id, {
            level: sl.level,
            rank: sl.rank,
            shiny: sl.shiny,
            shinyBonus: sl.shiny ? (sl.shinyBonus || 0.20) : 0,
            tasteStat: domStat
          });
        });
        renderOptimizer();
        showToast("已转为自由改练度模式，可任意调整 Lv / R / ★ / 口味对比效果");
        return;
      }
      const runsBtn = e.target.closest("[data-cave-custom-runs]");
      if (runsBtn) {
        const n = Number(runsBtn.dataset.caveCustomRuns);
        if (n === 30 || n === 50 || n === 100) {
          caveCustomRuns = n;
          renderOptimizer();
        }
        return;
      }
      const quickBtn = e.target.closest("[data-cave-custom-quick]");
      if (quickBtn) {
        handleCaveCustomQuickFill(quickBtn.dataset.caveCustomQuick);
        return;
      }
      const clearSlotBtn = e.target.closest("[data-cave-custom-clear-slot]");
      if (clearSlotBtn) {
        const idx = Number(clearSlotBtn.dataset.caveCustomClearSlot);
        if (idx >= 0 && idx < 3) {
          caveCustomSlots[idx] = createEmptyCustomSlot();
          caveCustomSlotQueries[idx] = "";
          caveCustomUserEdited = true;
          renderOptimizer();
        }
        return;
      }
      const pickBtn = e.target.closest("[data-cave-custom-pick-slot]");
      if (pickBtn) {
        const idx = Number(pickBtn.dataset.caveCustomPickSlot);
        const val = pickBtn.dataset.caveCustomPickVal;
        if (idx >= 0 && idx < 3 && val) {
          const cache = window._caveCustomPickerCache;
          const effSrc = cache?.effectiveSource || resolveCustomSource(normalizePoolMode(optPoolEl?.value) === "save" && Boolean(importedSave));
          if (effSrc === "save") {
            const hit = (cache?.savePool || []).find((x) => x.val === val);
            if (hit) {
              caveCustomSlots[idx] = createCustomSaveSlot({ ...hit.rawMon, instanceKey: hit.instanceKey, shinyBonus: hit.shinyBonus }, cache?.usedTodaySet);
            }
          } else {
            const idNum = Number(val);
            const prev = caveCustomSlots[idx];
            caveCustomSlots[idx] = createCustomDexSlot(idNum, prev && !prev.empty ? { level: prev.level, rank: prev.rank, shiny: prev.shiny, shinyBonus: prev.shinyBonus } : {});
          }
          caveCustomSlotQueries[idx] = "";
          caveCustomUserEdited = true;
          renderOptimizer();
        }
        return;
      }
      const runBtn = e.target.closest("[data-cave-custom-run]");
      if (runBtn) {
        renderOptimizer();
        return;
      }
      const sqBtn = e.target.closest("[data-cave-squads]");
      if (sqBtn) {
        const raw = sqBtn.dataset.caveSquads;
        caveBatchSquadMode = raw === "auto" ? "auto" : Math.min(4, Math.max(1, Number(raw) || 4));
        window._activeCaveSquadIdx = 0;
        renderOptimizer();
        return;
      }
      const objBtn = e.target.closest("[data-cave-objective]");
      if (objBtn) {
        const nextObj = objBtn.dataset.caveObjective;
        if (CAVE_BATCH_OBJECTIVES.some((o) => o.id === nextObj)) {
          caveBatchObjective = nextObj;
          window._activeCaveSquadIdx = 0;
          renderOptimizer();
        }
        return;
      }
      const thBtn = e.target.closest("[data-cave-theme-toggle]");
      if (thBtn) {
        const thId = thBtn.dataset.caveThemeToggle;
        if (CAVE_ALL_THEMES.includes(thId)) {
          const exists = caveBatchAllowedThemes.includes(thId);
          if (exists) {
            if (caveBatchAllowedThemes.length <= 1) {
              showToast("至少保留 1 个洞窟主题");
              return;
            }
            caveBatchAllowedThemes = caveBatchAllowedThemes.filter((k) => k !== thId);
          } else {
            caveBatchAllowedThemes = CAVE_ALL_THEMES.filter((k) => k === thId || caveBatchAllowedThemes.includes(k));
          }
          window._activeCaveSquadIdx = 0;
          renderOptimizer();
        }
        return;
      }
      const presetBtn = e.target.closest("[data-cave-preset]");
      if (presetBtn) {
        const p = presetBtn.dataset.cavePreset;
        if (p === "all") {
          caveBatchAllowedThemes = [...CAVE_ALL_THEMES];
        } else if (p === "no_hard") {
          caveBatchAllowedThemes = CAVE_ALL_THEMES.filter((k) => !CAVE_HARD_THEMES.has(k));
        }
        window._activeCaveSquadIdx = 0;
        renderOptimizer();
        return;
      }
      const dupBtn = e.target.closest("[data-cave-dup-themes]");
      if (dupBtn) {
        caveBatchAllowDupThemes = dupBtn.dataset.caveDupThemes === "1";
        window._activeCaveSquadIdx = 0;
        renderOptimizer();
        return;
      }
      const usedBtn = e.target.closest("[data-cave-toggle-used]");
      if (usedBtn) {
        caveBatchExcludeUsedToday = !caveBatchExcludeUsedToday;
        window._activeCaveSquadIdx = 0;
        renderOptimizer();
      }
    });
    optCaveControlsEl.addEventListener("change", (e) => {
      const selEl = e.target.closest("[data-cave-custom-select]");
      if (selEl) {
        const idx = Number(selEl.dataset.caveCustomSelect);
        const val = selEl.value;
        if (idx >= 0 && idx < 3) {
          if (!val) {
            caveCustomSlots[idx] = createEmptyCustomSlot();
          } else {
            const cache = window._caveCustomPickerCache;
            const effSrc = cache?.effectiveSource || resolveCustomSource(normalizePoolMode(optPoolEl?.value) === "save" && Boolean(importedSave));
            if (effSrc === "save") {
              const hit = (cache?.savePool || []).find((x) => x.val === val);
              if (hit) {
                caveCustomSlots[idx] = createCustomSaveSlot({ ...hit.rawMon, instanceKey: hit.instanceKey, shinyBonus: hit.shinyBonus }, cache?.usedTodaySet);
              }
            } else {
              const idNum = Number(val);
              const prev = caveCustomSlots[idx];
              caveCustomSlots[idx] = createCustomDexSlot(idNum, prev && !prev.empty ? { level: prev.level, rank: prev.rank, shiny: prev.shiny, shinyBonus: prev.shinyBonus } : {});
            }
          }
          caveCustomUserEdited = true;
          renderOptimizer();
        }
        return;
      }
      const lvEl = e.target.closest("[data-cave-custom-lv]");
      if (lvEl) {
        const idx = Number(lvEl.dataset.caveCustomLv);
        if (idx >= 0 && idx < 3 && caveCustomSlots[idx] && !caveCustomSlots[idx].empty) {
          const lv = Math.max(1, Math.min(100, Math.round(Number(lvEl.value) || 100)));
          caveCustomSlots[idx].level = lv;
          caveCustomUserEdited = true;
          renderOptimizer();
        }
        return;
      }
      const rankEl = e.target.closest("[data-cave-custom-rank]");
      if (rankEl) {
        const idx = Number(rankEl.dataset.caveCustomRank);
        if (idx >= 0 && idx < 3 && caveCustomSlots[idx] && !caveCustomSlots[idx].empty) {
          caveCustomSlots[idx].rank = Math.max(0, Math.min(5, Math.round(Number(rankEl.value) || 0)));
          caveCustomUserEdited = true;
          renderOptimizer();
        }
        return;
      }
      const shEl = e.target.closest("[data-cave-custom-shiny]");
      if (shEl) {
        const idx = Number(shEl.dataset.caveCustomShiny);
        if (idx >= 0 && idx < 3 && caveCustomSlots[idx] && !caveCustomSlots[idx].empty) {
          const allowSh = canMonBeShiny(caveCustomSlots[idx].id);
          const isSh = allowSh && Boolean(shEl.checked);
          caveCustomSlots[idx].shiny = isSh;
          caveCustomSlots[idx].shinyBonus = isSh ? (caveCustomSlots[idx].shinyBonus || 0.20) : 0;
          caveCustomUserEdited = true;
          renderOptimizer();
        }
        return;
      }
      const sbEl = e.target.closest("[data-cave-custom-sbonus]");
      if (sbEl) {
        const idx = Number(sbEl.dataset.caveCustomSbonus);
        if (idx >= 0 && idx < 3 && caveCustomSlots[idx] && !caveCustomSlots[idx].empty) {
          const sb = Number(sbEl.value) || 0;
          caveCustomSlots[idx].shinyBonus = caveCustomSlots[idx].shiny ? Math.max(0, Math.min(0.20, sb)) : 0;
          caveCustomUserEdited = true;
          renderOptimizer();
        }
        return;
      }
      const tasteEl = e.target.closest("[data-cave-custom-taste]");
      if (tasteEl) {
        const idx = Number(tasteEl.dataset.caveCustomTaste);
        if (idx >= 0 && idx < 3 && caveCustomSlots[idx] && !caveCustomSlots[idx].empty) {
          const tVal = String(tasteEl.value || "");
          caveCustomSlots[idx].tasteStat = tVal;
          caveCustomSlots[idx].tastePct = tVal ? 0.20 : 0;
          caveCustomUserEdited = true;
          renderOptimizer();
        }
        return;
      }
      const cmpOptEl = e.target.closest("[data-cave-custom-cmp-opt]");
      if (cmpOptEl) {
        caveCustomCompareOpt = Boolean(cmpOptEl.checked);
        renderOptimizer();
      }
    });
    optCaveControlsEl.addEventListener("input", (e) => {
      const searchEl = e.target.closest("[data-cave-custom-search]");
      if (!searchEl) return;
      const idx = Number(searchEl.dataset.caveCustomSearch);
      if (idx < 0 || idx >= 3) return;
      const q = String(searchEl.value || "");
      caveCustomSlotQueries[idx] = q;
      const cache = window._caveCustomPickerCache;
      if (!cache) return;
      const effSrc = cache.effectiveSource;
      const poolItems = effSrc === "save" ? cache.savePool : cache.dexCatalog;
      const sl = caveCustomSlots[idx] || createEmptyCustomSlot();
      const { optionsHtml, picksHtml } = buildCustomPickerOptionsAndPicks(idx, sl, effSrc, poolItems, q);
      if (typeof window.HTMLElement === "function" && optCaveControlsEl instanceof window.HTMLElement) {
        const selNode = optCaveControlsEl.querySelector(`[data-cave-custom-select="${idx}"]`);
        const picksNode = optCaveControlsEl.querySelector(`[data-cave-custom-picks="${idx}"]`);
        if (selNode) selNode.innerHTML = optionsHtml;
        if (picksNode) picksNode.innerHTML = picksHtml;
      } else {
        renderOptimizer();
      }
    });
  }
  if (optCaveCustomDiagEl) {
    optCaveCustomDiagEl.addEventListener("click", (e) => {
      const quickBtn = e.target.closest("[data-cave-custom-quick]");
      if (quickBtn) {
        handleCaveCustomQuickFill(quickBtn.dataset.caveCustomQuick);
      }
    });
  }
  if (optBestTeamEl) {
    optBestTeamEl.addEventListener("click", (e) => {
      const handoffBtn = e.target.closest("[data-cave-load-custom]");
      if (handoffBtn && caveDisplayedSquad) {
        loadSquadIntoCustomSim(caveDisplayedSquad);
        return;
      }
      const quickBtn = e.target.closest("[data-cave-custom-quick]");
      if (quickBtn) {
        handleCaveCustomQuickFill(quickBtn.dataset.caveCustomQuick);
      }
    });
  }
  if (optCaveLootEl) {
    optCaveLootEl.addEventListener("click", (e) => {
      const liveLootBtn = e.target.closest("[data-cave-live-loot]");
      if (liveLootBtn) {
        const v = liveLootBtn.dataset.caveLiveLoot;
        if (v === "idle" || v === "active" || v === "bay") {
          caveLiveLootView = v;
          renderOptimizer();
        }
        return;
      }
      const viewBtn = e.target.closest("[data-cave-loot-view]");
      if (!viewBtn) return;
      caveBatchLootView = viewBtn.dataset.caveLootView === "squad" ? "squad" : "batch";
      renderOptimizer();
    });
  }
  if (optCaveMultiSquadEl) {
    const activateCaveCard = (card) => {
      if (!card) return;
      if ("caveLiveBay" in card.dataset) {
        const bIdx = Number(card.dataset.caveLiveBay);
        if (!Number.isInteger(bIdx)) return;
        caveLiveInspectBay = bIdx;
        caveLiveLootView = "bay";
        renderOptimizer();
        return;
      }
      const idx = Number(card.dataset.caveSquadIdx);
      if (!Number.isInteger(idx)) return;
      window._activeCaveSquadIdx = idx;
      renderOptimizer();
    };
    optCaveMultiSquadEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-qdex-id]")) return;
      const refreshBtn = e.target.closest("[data-cave-refresh-save]");
      if (refreshBtn) {
        triggerOneClickSaveRefresh();
        return;
      }
      const useSaveBtn = e.target.closest("[data-cave-use-save-pool]");
      if (useSaveBtn && importedSave && optPoolEl) {
        optPoolEl.value = "save";
        renderOptimizer();
        return;
      }
      const targetBtn = e.target.closest("[data-cave-target]");
      if (targetBtn && optTargetEl) {
        optTargetEl.value = targetBtn.dataset.caveTarget;
        renderOptimizer();
        return;
      }
      activateCaveCard(e.target.closest("[data-cave-live-bay]") || e.target.closest("[data-cave-squad-idx]"));
    });
    optCaveMultiSquadEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const card = e.target.closest("[data-cave-live-bay]") || e.target.closest("[data-cave-squad-idx]");
        if (card) {
          e.preventDefault();
          activateCaveCard(card);
        }
      }
    });
  }

  document.addEventListener("click", (e) => {
    const trainPrefBtn = e.target.closest("[data-train-pref]");
    if (trainPrefBtn && optTrainPrefEl) {
      optTrainPrefEl.value = trainPrefBtn.dataset.trainPref === "speed" ? "speed" : "save";
      renderOptimizer();
      return;
    }
    const trainJumpBtn = e.target.closest("[data-train-jump]");
    if (trainJumpBtn) {
      const keepBoss = optTargetEl ? optTargetEl.value : "";
      const keepTier = optBossTierEl ? optBossTierEl.value : "5";
      activeOptMode = "train";
      syncOptModeButtons();
      populateOptTargets();
      if (keepBoss && optTargetEl) optTargetEl.value = keepBoss;
      if (optBossTierEl) optBossTierEl.value = keepTier;
      renderOptimizer();
      return;
    }
    const optModeJumpBtn = e.target.closest("[data-opt-mode-jump]");
    if (optModeJumpBtn) {
      activeOptMode = optModeJumpBtn.dataset.optModeJump || "boss";
      syncOptModeButtons();
      populateOptTargets();
      renderOptimizer();
      return;
    }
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
      window._bossVariantSel = null;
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
      const [mode, target, tierArg] = String(benchBtn.dataset.benchJump || "").split(":");
      if (mode === "cave") {
        switchWorkspace("cave", target || null);
      } else if (mode) {
        activeOptMode = mode;
        lastNonCaveOptMode = mode;
        syncOptModeButtons();
        populateOptTargets();
        if (target && [...optTargetEl.options].some((o) => o.value === target)) {
          optTargetEl.value = target;
        }
        if (mode === "boss" && tierArg !== undefined && tierArg !== "" && optBossTierEl) {
          const opt6 = optBossTierEl.querySelector?.('option[value="6"]');
          if (opt6 && Number(tierArg) === 6) {
            opt6.hidden = false;
            opt6.disabled = false;
          }
          optBossTierEl.value = String(tierArg);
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
    if (btn.dataset.optMode === "cave") {
      switchWorkspace("cave");
      return;
    }
    activeOptMode = btn.dataset.optMode;
    lastNonCaveOptMode = activeOptMode;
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
      if (activeOptMode === "cave" && optTargetEl) {
        if (optPoolEl.value === "live" && optTargetEl.value === CAVE_LIVE_BAYS_ID) {
          optTargetEl.value = CAVE_AUTO_BATCH_ID;
        } else if (optTargetEl.value === CAVE_CUSTOM_SIM_ID) {
          caveCustomSource = (optPoolEl.value === "save" && importedSave) ? "save" : "dex";
          caveCustomSlots = [];
        }
      }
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
        return `<button type="button" class="p2d-chip" data-qdex-id="${id}"><img src="${getPokeSpriteUrl(id)}" alt="" loading="lazy" data-img-err="dim" />${esc(n)}</button>`;
      })
      .join("");
  }

  // Shared #view-gems save-variant & taste helpers (strictly separates normal vs shiny via ownedByVariant)
  function getGemsSaveVariants(id) {
    if (!importedSave) {
      return { norm: null, shiny: null, baseNorm: null, baseShiny: null, owned: false, maxRank: -1, maxLevel: 0 };
    }
    const norm = importedSave.ownedByVariant?.get(`${id}:0`) || null;
    const shiny = importedSave.ownedByVariant?.get(`${id}:1`) || null;
    let baseNorm = null;
    let baseShiny = null;
    if (!norm && !shiny && model.megaStats?.[id]) {
      const bId = baseSpeciesId(id);
      if (bId && bId !== id) {
        baseNorm = importedSave.ownedByVariant?.get(`${bId}:0`) || null;
        baseShiny = importedSave.ownedByVariant?.get(`${bId}:1`) || null;
      }
    }
    const owned = Boolean(norm || shiny);
    const maxRank = owned ? Math.max(norm?.maxRank ?? -1, shiny?.maxRank ?? -1) : -1;
    const maxLevel = owned ? Math.max(norm?.maxLevel ?? 0, shiny?.maxLevel ?? 0) : 0;
    return { norm, shiny, baseNorm, baseShiny, owned, maxRank, maxLevel };
  }

  function getFlavorStatKey(flavorStr) {
    const s = String(flavorStr || "");
    if (s.includes("辣") || s.includes("物攻")) return "atk";
    if (s.includes("涩") || s.includes("特攻")) return "spa";
    if (s.includes("甜") || s.includes("速度")) return "spe";
    if (s.includes("苦") || s.includes("特防")) return "spd";
    if (s.includes("酸") || s.includes("物防")) return "def";
    return null;
  }

  function evalVariantTaste(variantInfo, statKey) {
    if (!variantInfo || !statKey) return null;
    const t = variantInfo.best?.taste || variantInfo.bestTaste || null;
    const upObj = t ? (t.up || t) : null;
    const lv = upObj ? Math.min(25, Math.max(0, Number(upObj[statKey] || 0))) : 0;
    const hated = Boolean(t && t.h === statKey);
    const maxed = lv >= 25 && !hated;
    return { lv, hated, maxed };
  }

  function formatTasteProgressTag(evalRes) {
    if (!evalRes) return "";
    if (evalRes.hated) return `<span class="gems-taste-pill is-hated" title="当前嫌弃推荐主攻，需彩虹方块重洗">⚠嫌主攻</span>`;
    if (evalRes.maxed) return `<span class="gems-taste-pill is-maxed" title="主味已喂满 25 颗 (+20%)">满味✓</span>`;
    return `<span class="gems-taste-pill is-partial" title="主味方块进度 ${evalRes.lv}/25">主味 ${evalRes.lv}/25</span>`;
  }

  function renderGemsVariantBadges(id, { showMissing = true, compact = true, flavorStr = "", includeShinyWord = false } = {}) {
    if (!importedSave) return "";
    const sv = getGemsSaveVariants(id);
    const statKey = flavorStr ? getFlavorStatKey(flavorStr) : null;
    const parts = [];
    if (sv.norm) {
      const tTag = statKey ? formatTasteProgressTag(evalVariantTaste(sv.norm, statKey)) : "";
      parts.push(
        `<span class="gems-var-group is-normal" data-variant="normal"><span class="gems-var-pill is-normal">普通 Lv.${sv.norm.maxLevel} R${sv.norm.maxRank || 0}</span>${tTag}${formatActivityBadge(sv.norm, compact)}</span>`
      );
    }
    if (sv.shiny) {
      const tTag = statKey ? formatTasteProgressTag(evalVariantTaste(sv.shiny, statKey)) : "";
      const sLbl = includeShinyWord ? "★ 闪光" : "★";
      parts.push(
        `<span class="gems-var-group is-shiny" data-variant="shiny"><span class="gems-var-pill is-shiny">${sLbl} Lv.${sv.shiny.maxLevel} R${sv.shiny.maxRank || 0}</span>${tTag}${formatActivityBadge(sv.shiny, compact)}</span>`
      );
    }
    if (!parts.length) {
      if (sv.baseShiny || sv.baseNorm) {
        const b = sv.baseShiny || sv.baseNorm;
        const bPrefix = sv.baseShiny ? "本体★" : "本体";
        parts.push(`<span class="gems-var-pill is-base">${bPrefix} Lv.${b.maxLevel} R${b.maxRank || 0}·待Mega</span>`);
      } else if (showMissing) {
        parts.push(`<span class="gems-var-pill is-missing">未有</span>`);
      }
    }
    return parts.length ? `<div class="gems-var-row">${parts.join("")}</div>` : "";
  }

  // Gems
  const gemRankTabsEl = document.getElementById("gem-rankup-tabs");
  const gemRankContentEl = document.getElementById("gem-rankup-content");
  const gemRarityBannerEl = document.getElementById("gem-rarity-changes-v61");

  const gemRankCategories = [
    { id: "nonLegend", label: "非传说主力总榜（打神兽+洞窟）" },
    { id: "rare", label: "稀有池 · 340碎片" },
    { id: "common", label: "罕见/普通池 · 100~170碎片" },
    { id: "legendary", label: "传说 1000 碎片 / 至尊不售" },
    { id: "mega", label: "Mega 超级进化池" },
    { id: "byType", label: "18系清仓速查矩阵" }
  ];
  let activeGemRankTab = "nonLegend";
  let activeGemBatchFilter = "all";
  let activeGemSceneFilter = "all";
  let activeGemTypeFilter = "all";
  let openGemDrillKey = "";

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
    const cost = plan.price === null ? "至尊宝石柜台不售，可从晶洞或阿尔宙斯精英奖励获得。" : `缺口折合 ${plan.price.toLocaleString("zh-CN")} 碎片，未计合成。`;
    document.getElementById("budget-result").textContent = `${plan.types.map(t=>typeNameMap[t]).join(" / ")} · ${label}宝石 × ${plan.need}`;
    document.getElementById("budget-detail").textContent = inventory + cost + "每次升阶需 Lv.100，升阶后回到 Lv.5。";
  }
  budgetId.onchange = () => renderBudget(true);
  budgetFrom.onchange = budgetTo.onchange = () => renderBudget(false);
  renderBudget(true);

  if (gemRarityBannerEl) {
    gemRarityBannerEl.innerHTML = `
      <div class="callout">
        <strong>v${esc(model.version)} 就业驱动升阶与双系宝石通用规则</strong>
        <ul class="ed-bullets">
          <li><strong>双系宝石通用</strong>：双属性宝可梦（如烈咬陆鲨 龙/地面、班基拉斯 岩石/恶）可自由合并消耗两系库存宝石升阶，因此本榜不再按 18 系拆散，直接统一按实机出场率排 T0~T3。</li>
          <li><strong>反推养成逻辑</strong>：先按洞窟、糖果塔、联盟与团战出场率确定高优必刷神兽（含 60 只普通神兽 + 8 只传说 Mega 团本，分 T0/T1/T2），再优先推荐用来打这些神兽精英 I–V 与 Mega ★ 异色抓取的主力；点击任意「⚔️ 神兽 / ⛏️ 洞窟 / 🍬 糖果」标签即可展开具体目标。</li>
          <li>胡地、耿鬼、暴鲤龙、电龙、大钢蛇、黑鲁加、波士可多拉、电击兽、电击魔兽、迷唇姐和巨翅飞鱼用稀有宝石；勾魂眼和大嘴娃用罕见宝石；8 只至尊 Mega 使用至尊宝石（晶洞产出，柜台不售）。</li>
        </ul>
      </div>`;
  }

  function renderGemRankTabs() {
    gemRankTabsEl.innerHTML = gemRankCategories
      .map((c) => `<button type="button" class="tab-btn ${c.id === activeGemRankTab ? "is-active" : ""}" data-gem-rank-tab="${c.id}">${esc(c.label)}</button>`)
      .join("");
  }

  function renderGemRankUp() {
    renderBudget(true);
    if (activeGemRankTab === "byType") {
      const overview = Array.isArray(data.gemTypeOverview) && data.gemTypeOverview.length ? data.gemTypeOverview : null;
      const renderMatrixCell = (entries, fallbackStr) => {
        if (!Array.isArray(entries) || !entries.length) {
          return fallbackStr ? `<div class="p2d-chip-row">${pokeChipRow(fallbackStr)}</div>` : `<span class="gr-none">—</span>`;
        }
        return `<div class="gr-matrix-chip-wrap">${entries
          .map((e) => {
            const sv = getGemsSaveVariants(e.id);
            const useShinySprite = Boolean(sv.shiny && !sv.norm);
            const supTag = e.isSupreme ? `<span class="tag tag-purple" style="font-size:0.6rem;padding:0 4px;">至尊</span>` : "";
            let saveMini = "";
            if (importedSave) {
              if (sv.norm && sv.shiny) {
                saveMini = `<span class="gems-var-pill is-normal" style="font-size:0.6rem;padding:0 4px;">R${sv.norm.maxRank || 0}</span><span class="gems-var-pill is-shiny" style="font-size:0.6rem;padding:0 4px;">★R${sv.shiny.maxRank || 0}</span>`;
              } else if (sv.shiny) {
                saveMini = `<span class="gems-var-pill is-shiny" style="font-size:0.6rem;padding:0 4px;">★R${sv.shiny.maxRank || 0}</span>`;
              } else if (sv.norm) {
                saveMini = `<span class="gems-var-pill is-normal" style="font-size:0.6rem;padding:0 4px;">R${sv.norm.maxRank || 0}</span>`;
              }
            }
            return `<button type="button" class="gr-matrix-chip is-b${e.batch || 1}" data-qdex-id="${e.id}" title="查看 ${esc(e.name)} 深度解析">
              <img src="${getPokeSpriteUrl(e.id, useShinySprite)}" alt="" loading="lazy" data-img-err="dim" />
              <span>${esc(e.name)}</span>
              ${supTag}
              ${saveMini}
            </button>`;
          })
          .join("")}</div>`;
      };

      const rows = overview
        ? overview
        : (data.generalRankUp.byType || []).map((r) => ({
            typeId: r.typeId,
            type: r.type,
            legendary: r.legendaryList,
            mega: r.megaList,
            rare: r.rareList,
            common: r.commonList,
            _fb: r
          }));

      gemRankContentEl.innerHTML = `
        <div class="gr-toolbar" style="margin-bottom:12px;">
          <div class="gr-toolbar-row">
            <span class="gr-filter-label">18 系多余单系宝石清仓速查</span>
            <span class="gr-batch-badge is-b1">红框 · T0 核心</span>
            <span class="gr-batch-badge is-b2">T1 扩充</span>
            <span class="tag tag-purple" style="font-size:0.68rem;">至尊 · 柜台不售</span>
            <span style="font-size:0.74rem;color:var(--ink-soft);margin-left:auto;">点击任意头像打开图鉴解析</span>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>属性</th>
                <th>传说 1000 碎片 / 至尊不售</th>
                <th>Mega 超级进化池</th>
                <th>稀有池 (340碎片)</th>
                <th>罕见 / 普通池 (100~170碎片)</th>
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (row) =>
                    `<tr>
                      <td class="boss-name">${row.typeId ? typePillHtml(row.typeId) : esc(row.type)}</td>
                      <td>${renderMatrixCell(row.legendary, row._fb?.leg)}</td>
                      <td>${renderMatrixCell(row.mega, row._fb?.mega)}</td>
                      <td>${renderMatrixCell(row.rare, row._fb?.rare)}</td>
                      <td>${renderMatrixCell(row.common, row._fb?.common)}</td>
                    </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
      return;
    }

    const gp = data.growthProgression || null;
    const poolRaw = Array.isArray(gp?.unifiedPools?.[activeGemRankTab]) ? gp.unifiedPools[activeGemRankTab] : [];

    // Normalize legacy numeric batch filter values ("1"|"2"|"3") -> ("T0"|"T1"|"T2")
    const normTierFilter =
      activeGemBatchFilter === "1" ? "T0" : activeGemBatchFilter === "2" ? "T1" : activeGemBatchFilter === "3" ? "T2" : activeGemBatchFilter;

    const matchesScene = (c, sc) => {
      if (sc === "all") return true;
      if (sc === "boss") return (c.t0BossCount + c.t1BossCount) > 0 || (c.bossTargets?.length || 0) >= 2;
      if (sc === "megaBoss") return (c.megaBossCount || (c.bossTargets || []).filter((b) => b.isMegaBoss).length) > 0;
      if (sc === "cave") return (c.caveThemes?.length || 0) > 0;
      if (sc === "candy") return (c.candyTypes?.length || 0) >= 2;
      if (sc === "league") return (c.leagueRegions?.length || 0) > 0;
      if (sc === "raid") return Boolean(c.shieldRank && c.shieldRank <= 30) || (c.blocCount || 0) >= 2;
      return true;
    };

    const typeFiltered = activeGemTypeFilter === "all"
      ? poolRaw
      : poolRaw.filter((c) => (c.types || []).includes(activeGemTypeFilter) || (c.gemTypes || []).includes(activeGemTypeFilter));
    const sceneFiltered = typeFiltered.filter((c) => matchesScene(c, activeGemSceneFilter));
    const finalList = normTierFilter === "all"
      ? sceneFiltered
      : sceneFiltered.filter((c) => c.tier === normTierFilter);

    const tierOptions = [
      { id: "all", label: "全部梯队", cls: "" },
      { id: "T0", label: "T0 核心必练", cls: "is-b1" },
      { id: "T1", label: "T1 多队扩充", cls: "is-b2" },
      { id: "T2", label: "T2 针对补强", cls: "is-b3" },
      { id: "T3", label: "T3 深度替补", cls: "is-b4" }
    ];
    const sceneOptions = [
      { id: "all", label: "全部就业方向" },
      { id: "boss", label: "⚔️ 打高优神兽" },
      { id: "megaBoss", label: "🟣 打 Mega 神兽" },
      { id: "cave", label: "⛏️ 地下洞窟" },
      { id: "candy", label: "🍬 糖果工厂" },
      { id: "league", label: "🏆 联盟精英" },
      { id: "raid", label: "🛡️ 破盾 / 方块" }
    ];

    const toolbarHtml = `
      <div class="gr-toolbar">
        <div class="gr-toolbar-row">
          <span class="gr-filter-label">出场梯队</span>
          ${tierOptions
            .map((t) => `<button type="button" class="gr-chip-btn ${t.cls} ${normTierFilter === t.id ? "is-active" : ""}" data-gem-batch-filter="${t.id}">${esc(t.label)}</button>`)
            .join("")}
        </div>
        <div class="gr-toolbar-row">
          <span class="gr-filter-label">主攻场景</span>
          ${sceneOptions
            .map((s) => `<button type="button" class="gr-chip-btn ${activeGemSceneFilter === s.id ? "is-active" : ""}" data-gem-scene-filter="${s.id}">${esc(s.label)}</button>`)
            .join("")}
        </div>
        <div class="gr-toolbar-row">
          <span class="gr-filter-label">清背包单系筛选（可选）</span>
          <button type="button" class="gr-chip-btn ${activeGemTypeFilter === "all" ? "is-active" : ""}" data-gem-type-filter="all">全部属性（合并双系）</button>
          ${data.types
            .map((t) => `<button type="button" class="gr-chip-btn ${activeGemTypeFilter === t.id ? "is-active" : ""}" data-gem-type-filter="${t.id}">${esc(t.name)}</button>`)
            .join("")}
        </div>
      </div>`;

    // Save Box expansion progress strip across T0 / T1 / T2 / T3
    let boxProgressHtml = "";
    if (importedSave && sceneFiltered.length) {
      const tierStats = {
        T0: { title: "T0 核心必练", cls: "is-b1", total: 0, owned: 0, high: 0, maxed: 0 },
        T1: { title: "T1 多队扩充", cls: "is-b2", total: 0, owned: 0, high: 0, maxed: 0 },
        T2: { title: "T2 针对补强", cls: "is-b3", total: 0, owned: 0, high: 0, maxed: 0 },
        T3: { title: "T3 深度替补", cls: "is-b4", total: 0, owned: 0, high: 0, maxed: 0 }
      };
      const nextTargets = [];
      for (const c of sceneFiltered) {
        const st = tierStats[c.tier] || tierStats.T3;
        const sv = getGemsSaveVariants(c.id);
        st.total++;
        if (sv.owned) {
          st.owned++;
          if (sv.maxRank >= 3) st.high++;
          if (sv.maxRank >= 5) st.maxed++;
        }
        if (sv.maxRank < 5) nextTargets.push({ cand: c, sv });
      }
      const tierOrd = { T0: 0, T1: 1, T2: 2, T3: 3 };
      const ownTierOf = (sv) => (sv.owned ? 0 : (sv.baseShiny || sv.baseNorm) ? 1 : 2);
      nextTargets.sort((a, b) => {
        const ta = ownTierOf(a.sv);
        const tb = ownTierOf(b.sv);
        if (ta !== tb) return ta - tb;
        if (tierOrd[a.cand.tier] !== tierOrd[b.cand.tier]) return tierOrd[a.cand.tier] - tierOrd[b.cand.tier];
        return (a.cand.rank || 999) - (b.cand.rank || 999);
      });
      const poolLbl = gemRankCategories.find((x) => x.id === activeGemRankTab)?.label || "";
      const renderBpCard = (tKey) => {
        const st = tierStats[tKey];
        if (!st.total) return "";
        const den = Math.max(1, st.total);
        const pctOwned = Math.round((st.owned / den) * 100);
        const pctHigh = Math.round((st.high / den) * 100);
        const pctMax = Math.round((st.maxed / den) * 100);
        return `
          <div class="gr-bp-card">
            <div class="gr-bp-title">
              <span>${esc(st.title)}</span>
              <span class="gr-batch-badge ${st.cls}">满阶 ${st.maxed}/${st.total}</span>
            </div>
            <div class="gr-bp-track" title="深绿=R5满阶 · 浅绿=R3+高阶 · 浅蓝=已持有">
              <div class="gr-bp-fill-owned" style="width:${pctOwned}%"></div>
              <div class="gr-bp-fill-high" style="width:${pctHigh}%"></div>
              <div class="gr-bp-fill-max" style="width:${pctMax}%"></div>
            </div>
            <div class="gr-bp-stats">
              <span>已持有 ${st.owned}/${st.total}</span>
              <span>高阶R3+ ${st.high}/${st.total}</span>
              <span>满阶R5 ${st.maxed}/${st.total}</span>
            </div>
          </div>`;
      };
      const topNext = nextTargets.slice(0, 6);
      const nextRowHtml = topNext.length
        ? `<div class="gr-bp-next">
            <span class="gr-bp-next-lbl">下一推荐升阶：</span>
            ${topNext
              .map(({ cand, sv }) => {
                const baseBest = sv.baseShiny || sv.baseNorm;
                const useShiny = Boolean(sv.shiny && !sv.norm) || Boolean(!sv.owned && sv.baseShiny && !sv.baseNorm);
                const statusTxt = sv.owned
                  ? `R${sv.maxRank}→R5`
                  : baseBest
                    ? `本体R${baseBest.maxRank || 0}·待Mega`
                    : "待获取";
                return `<button type="button" class="gr-next-chip" data-qdex-id="${cand.id}" title="${esc(cand.sceneSummary)}">
                  <img src="${getPokeSpriteUrl(cand.id, useShiny)}" alt="" loading="lazy" data-img-err="dim" />
                  <span>${esc(cand.name)}</span>
                  <em>${esc(statusTxt)}</em>
                </button>`;
              })
              .join("")}
          </div>`
        : `<div class="gr-bp-next"><span class="tag tag-teal">当前池全部候选已满阶 R5 ✓</span></div>`;

      boxProgressHtml = `
        <section class="gr-box-progress" aria-label="Box 扩充进度统计">
          <div class="gr-bp-head">
            <strong>存档 Box 扩充进度 · ${esc(poolLbl)}${activeGemTypeFilter !== "all" ? ` (${esc(typeNameMap[activeGemTypeFilter] || activeGemTypeFilter)}系)` : ""}</strong>
            <span class="tag tag-cobalt">去重收录 ${sceneFiltered.length} 只独立宝可梦</span>
          </div>
          <div class="gr-bp-grid">${["T0", "T1", "T2", "T3"].map(renderBpCard).filter(Boolean).join("")}</div>
          ${nextRowHtml}
        </section>`;
    }

    const leagueZh = { kanto: "关都", johto: "城都", hoenn: "丰缘", sinnoh: "神奥", unova: "合众", kalos: "卡洛斯" };

    const renderDrillDrawer = (c, openScene) => {
      if (!openScene) return "";
      if (openScene === "boss") {
        const list = c.bossTargets || [];
        const megaList = list.filter((b) => b.isMegaBoss);
        const normalList = list.filter((b) => !b.isMegaBoss);
        const fmtMegaMode = (modes) => {
          const arr = Array.isArray(modes) ? modes : ["E5"];
          const has5 = arr.includes("E5");
          const has6 = arr.includes("C6");
          if (has5 && has6) return "E5+★异色";
          if (has6) return "★异色";
          return "E5";
        };
        const megaGroupHtml = megaList.length
          ? `<div class="gr-drill-group">
              <span class="gr-drill-grp-lbl is-mega">🟣 Mega 神兽团本</span>
              ${megaList
                .map((b) => {
                  const modes = Array.isArray(b.modes) ? b.modes : ["E5"];
                  const jumpTier = modes.includes("C6") && !modes.includes("E5") ? "6" : "5";
                  const modeTxt = fmtMegaMode(modes);
                  return `<button type="button" class="gr-boss-jump-chip is-mega" data-bench-jump="boss:${b.id}:${jumpTier}" title="点击直达 ${esc(b.name)} ${jumpTier === "6" ? "★异色抓取" : "精英 V"} 配队">${esc(b.name)} <em class="gr-boss-mode-tag">${esc(b.prio)}·${esc(modeTxt)}</em> ↗</button>`;
                })
                .join("")}
            </div>`
          : `<div class="gr-drill-group"><span class="gr-drill-grp-lbl is-mega">🟣 Mega 神兽团本</span><span class="gr-drill-empty-note">暂无 8 大 Mega 神兽主力出场（主攻常规神兽精英）</span></div>`;
        const normalGroups = [
          { prio: "T0", lbl: "🔥 T0 必刷必闪", cls: "is-t0" },
          { prio: "T1", lbl: "⭐ T1 推荐刷取", cls: "is-t1" },
          { prio: "T2", lbl: "⏸ T2 可暂缓", cls: "is-t2" }
        ]
          .map((g) => {
            const sub = normalList.filter((b) => b.prio === g.prio);
            if (!sub.length) return "";
            return `<div class="gr-drill-group">
              <span class="gr-drill-grp-lbl ${g.cls}">${esc(g.lbl)}</span>
              ${sub
                .map(
                  (b) =>
                    `<button type="button" class="gr-boss-jump-chip ${g.cls}" data-bench-jump="boss:${b.id}:5" title="点击直达 ${esc(b.name)} 精英 V 配队">${esc(b.name)} ↗</button>`
                )
                .join("")}
            </div>`;
          })
          .filter(Boolean)
          .join("");
        const headMegaTag = megaList.length ? ` · 含 Mega 神兽 ${megaList.length} 只` : "";
        return `<div class="gr-drill-drawer" data-drill-panel="boss">
          <div class="gr-drill-head">
            <span>⚔️ ${esc(c.name)} 精英 V &amp; Mega 团本对策明细（共 ${list.length} 只${headMegaTag} · 点击直达配队）</span>
            <button type="button" class="gr-drill-close" data-gem-drill-close="1">收起 ✕</button>
          </div>
          ${megaGroupHtml}
          ${normalGroups || (!megaList.length ? `<span style="font-size:0.72rem;color:var(--ink-soft);">暂无神兽精英主力出场记录。</span>` : "")}
        </div>`;
      }
      if (openScene === "cave") {
        const themes = c.caveThemes || [];
        return `<div class="gr-drill-drawer" data-drill-panel="cave">
          <div class="gr-drill-head">
            <span>⛏️ ${esc(c.name)} 适用地下洞窟主题（${themes.length}/6 · 点击直达单主题）</span>
            <button type="button" class="gr-drill-close" data-gem-drill-close="1">收起 ✕</button>
          </div>
          <div class="gr-drill-group">
            ${themes
              .map(
                (th) =>
                  `<button type="button" class="gr-boss-jump-chip is-t1" data-bench-jump="cave:${esc(th)}">${esc(getUndergroundThemeCn(th))} ↗</button>`
              )
              .join("")}
          </div>
        </div>`;
      }
      if (openScene === "candy") {
        const types = c.candyTypes || [];
        return `<div class="gr-drill-drawer" data-drill-panel="candy">
          <div class="gr-drill-head">
            <span>🍬 ${esc(c.name)} 糖果工厂优势属性（${types.length}/18 系）</span>
            <button type="button" class="gr-drill-close" data-gem-drill-close="1">收起 ✕</button>
          </div>
          <div class="gr-drill-group">
            ${types
              .map(
                (tk) =>
                  `<button type="button" class="gr-boss-jump-chip" data-bench-jump="candy:${esc(tk)}">${esc(typeNameMap[tk] || tk)}系 ↗</button>`
              )
              .join("")}
          </div>
        </div>`;
      }
      if (openScene === "league") {
        const regs = c.leagueRegions || [];
        return `<div class="gr-drill-drawer" data-drill-panel="league">
          <div class="gr-drill-head">
            <span>🏆 ${esc(c.name)} 联盟精英 V 主力地区（${regs.length}/6 区）</span>
            <button type="button" class="gr-drill-close" data-gem-drill-close="1">收起 ✕</button>
          </div>
          <div class="gr-drill-group">
            ${regs
              .map(
                (rk) =>
                  `<button type="button" class="gr-boss-jump-chip" data-bench-jump="league:${esc(rk)}">${esc(leagueZh[rk] || rk)}联盟 ↗</button>`
              )
              .join("")}
          </div>
        </div>`;
      }
      return "";
    };

    const renderUnifiedCard = (c) => {
      const sv = getGemsSaveVariants(c.id);
      const useShinySprite = Boolean(sv.shiny && !sv.norm);
      const tierCls = c.tier === "T0" ? "is-t0" : c.tier === "T1" ? "is-t1" : c.tier === "T2" ? "is-t2" : "is-t3";
      const rankBg = c.tier === "T0" ? "var(--accent)" : c.tier === "T1" ? "var(--cobalt)" : c.tier === "T2" ? "var(--teal)" : "var(--ink-muted)";

      const rarBadge = c.isSupreme
        ? `<span class="tag tag-purple" style="font-size:0.62rem;padding:0 5px;">至尊</span>${c.isMega ? `<span class="tag tag-cobalt" style="font-size:0.62rem;padding:0 5px;">Mega神兽</span>` : ""}`
        : c.isMega
          ? `<span class="tag tag-cobalt" style="font-size:0.62rem;padding:0 5px;">Mega</span>`
          : `<span class="tag tag-muted" style="font-size:0.62rem;padding:0 5px;">${esc(c.rarityName || "稀有")}</span>`;

      // Dual-type combined gem inventory readout (shows BOTH types pooled together!)
      const gemTypeNames = (c.gemTypes || c.types || []).map((t) => typeNameMap[t] || t);
      let gemPillHtml = "";
      if (importedSave && importedSave.underGems) {
        const plan = window.GuideModels.budget(c.id, sv.maxRank || 0, 5, importedSave.underGems);
        const tierLbl = window.GuideModels.tierName[plan.tier] || c.rarityName;
        if (sv.maxRank >= 5) {
          gemPillHtml = `<span class="gr-dual-gem-pill is-ready">${esc(gemTypeNames.join("+"))} · 已满 R5 ✓</span>`;
        } else if (plan.missing === 0) {
          gemPillHtml = `<span class="gr-dual-gem-pill is-ready">${esc(gemTypeNames.join("+"))}${esc(tierLbl)}石合计 ${plan.have} 颗 · 可直升 R5 ✓</span>`;
        } else {
          gemPillHtml = `<span class="gr-dual-gem-pill">${esc(gemTypeNames.join("+"))}${esc(tierLbl)}石 ${plan.have}/${plan.need} 颗（差 ${plan.missing}）</span>`;
        }
      } else {
        gemPillHtml = `<span class="gr-dual-gem-pill">${gemTypeNames.length > 1 ? `双系通用：${esc(gemTypeNames.join(" + "))}宝石` : `用石：${esc(gemTypeNames[0] || "")}宝石`}</span>`;
      }

      // Interactive clickable scene pills (NO abstract scores!)
      const sceneBtns = [];
      const openScene = openGemDrillKey.startsWith(`${c.id}:`) ? openGemDrillKey.split(":")[1] : "";
      if (c.bossTargets && c.bossTargets.length) {
        const megaCnt = c.megaBossCount || c.bossTargets.filter((b) => b.isMegaBoss).length;
        const hiCnt = (c.t0BossCount || 0) + (c.t1BossCount || 0);
        const hiLabel = c.t0BossCount
          ? `T0×${c.t0BossCount}${c.t1BossCount ? `/T1×${c.t1BossCount}` : ""}`
          : hiCnt
            ? `T1×${c.t1BossCount}`
            : `仅T2暂缓`;
        const megaPart = megaCnt > 0 ? `含Mega×${megaCnt} · ` : "";
        sceneBtns.push(
          `<button type="button" class="gr-scene-btn is-boss ${openScene === "boss" ? "is-open" : ""}" data-gem-drill="${c.id}:boss" aria-expanded="${openScene === "boss"}" title="点击查看具体克制哪几只普通与 Mega 神兽">⚔️ 神兽 ${c.bossTargets.length}（${megaPart}${hiLabel}）${openScene === "boss" ? "▴" : "▾"}</button>`
        );
      }
      if (c.caveThemes && c.caveThemes.length) {
        sceneBtns.push(
          `<button type="button" class="gr-scene-btn is-cave ${openScene === "cave" ? "is-open" : ""}" data-gem-drill="${c.id}:cave" aria-expanded="${openScene === "cave"}" title="点击查看适用哪些地下洞窟主题">⛏️ 洞窟 ${c.caveThemes.length}/6 ${openScene === "cave" ? "▴" : "▾"}</button>`
        );
      }
      if (c.candyTypes && c.candyTypes.length) {
        sceneBtns.push(
          `<button type="button" class="gr-scene-btn ${openScene === "candy" ? "is-open" : ""}" data-gem-drill="${c.id}:candy" aria-expanded="${openScene === "candy"}" title="点击查看适用哪些糖果工厂属性">🍬 糖果 ${c.candyTypes.length}系 ${openScene === "candy" ? "▴" : "▾"}</button>`
        );
      }
      if (c.leagueRegions && c.leagueRegions.length) {
        sceneBtns.push(
          `<button type="button" class="gr-scene-btn ${openScene === "league" ? "is-open" : ""}" data-gem-drill="${c.id}:league" aria-expanded="${openScene === "league"}" title="点击查看适用哪些联盟精英地区">🏆 联盟 ${c.leagueRegions.length}区 ${openScene === "league" ? "▴" : "▾"}</button>`
        );
      }
      if (c.shieldRank && c.shieldRank <= 30) {
        sceneBtns.push(`<span class="gr-scene-static">🛡️ 破盾 #${c.shieldRank}</span>`);
      }
      if (c.blocCount >= 2) {
        sceneBtns.push(`<span class="gr-scene-static">🧊 方块 ${c.blocCount}场</span>`);
      }

      const saveHtml = renderGemsVariantBadges(c.id, { showMissing: true, compact: true });

      return `<article class="gr-unified-card ${tierCls}" data-gem-mon-id="${c.id}">
        <div class="gr-uni-head">
          <button type="button" class="gr-uni-sprite-btn" data-qdex-id="${c.id}" title="查看 ${esc(c.name)} 深度解析">
            <span class="gr-cand-rank" style="background:${rankBg};">#${c.rank}</span>
            <img src="${getPokeSpriteUrl(c.id, useShinySprite)}" alt="${esc(c.name)}" loading="lazy" data-img-err="dim" />
            ${useShinySprite ? `<span class="pk-shiny-dot" title="异色">★</span>` : ""}
          </button>
          <div class="gr-uni-main">
            <div class="gr-uni-name-row">
              <button type="button" class="gr-uni-name-btn" data-qdex-id="${c.id}">${esc(c.name)}</button>
              <span style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">${rarBadge}</span>
            </div>
            <div class="gr-cand-meta">
              ${(c.types || []).map((t) => typePillHtml(t)).join("")}
              ${c.flavor ? `<span class="gr-cand-flav">${esc(c.flavor)}</span>` : ""}
            </div>
            <div>${gemPillHtml}</div>
          </div>
        </div>
        <div class="gr-uni-scene-summary">${esc(c.sceneSummary)}</div>
        <div class="gr-scene-pills">${sceneBtns.join("")}</div>
        ${renderDrillDrawer(c, openScene)}
        ${saveHtml}
      </article>`;
    };

    const tierBands = [
      { key: "T0", title: "T0 核心必练", sub: "高频克制 T0/T1 必刷神兽或横跨多主题洞窟/联盟，双系宝石优先倾斜给它们", cls: "is-b1" },
      { key: "T1", title: "T1 多队扩充", sub: "扩充洞窟多队、联盟压级与核心神兽精英轮换的第二批中坚主力", cls: "is-b2" },
      { key: "T2", title: "T2 针对补强", sub: "特定神兽或单主题洞窟/糖果塔的针对性补强手，按需升阶", cls: "is-b3" },
      { key: "T3", title: "T3 深度替补", sub: "宽 Box 储备与冷门属性/神兽补位，资源充裕时再练", cls: "is-b4" }
    ];

    const bandsHtml = tierBands
      .map((tb) => {
        const sub = finalList.filter((c) => c.tier === tb.key);
        if (!sub.length) return "";
        return `<section class="gr-type-card" data-gem-tier-band="${tb.key}">
          <div class="gr-batch-band-head" style="margin-bottom:8px;">
            <span class="gr-batch-badge ${tb.cls}">${esc(tb.title)}</span>
            <span class="gr-batch-count">${sub.length} 只</span>
            <span style="font-size:0.74rem;color:var(--ink-soft);">${esc(tb.sub)}</span>
          </div>
          <div class="gr-unified-grid">${sub.map(renderUnifiedCard).join("")}</div>
        </section>`;
      })
      .filter(Boolean)
      .join("");

    gemRankContentEl.innerHTML = `
      ${toolbarHtml}
      ${boxProgressHtml}
      <div class="gr-type-list">${bandsHtml || `<div class="callout">所选筛选条件下暂无匹配宝可梦，可放宽梯队、场景或属性筛选。</div>`}</div>`;
  }
  gemRankTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-gem-rank-tab]");
    if (!btn) return;
    activeGemRankTab = btn.dataset.gemRankTab;
    activeGemTypeFilter = "all";
    activeGemBatchFilter = "all";
    activeGemSceneFilter = "all";
    openGemDrillKey = "";
    renderGemRankTabs();
    renderGemRankUp();
  });
  gemRankContentEl.addEventListener("click", (e) => {
    const closeDrill = e.target.closest("[data-gem-drill-close]");
    if (closeDrill) {
      openGemDrillKey = "";
      renderGemRankUp();
      return;
    }
    const drillBtn = e.target.closest("[data-gem-drill]");
    if (drillBtn) {
      const k = drillBtn.dataset.gemDrill;
      openGemDrillKey = openGemDrillKey === k ? "" : k;
      renderGemRankUp();
      return;
    }
    const batchBtn = e.target.closest("[data-gem-batch-filter]");
    if (batchBtn) {
      activeGemBatchFilter = batchBtn.dataset.gemBatchFilter;
      renderGemRankUp();
      return;
    }
    const sceneBtn = e.target.closest("[data-gem-scene-filter]");
    if (sceneBtn) {
      activeGemSceneFilter = sceneBtn.dataset.gemSceneFilter;
      renderGemRankUp();
      return;
    }
    const typeBtn = e.target.closest("[data-gem-type-filter]");
    if (typeBtn) {
      activeGemTypeFilter = typeBtn.dataset.gemTypeFilter;
      renderGemRankUp();
    }
  });
  renderGemRankTabs();
  renderGemRankUp();

  const P2D_SCENARIO_ORDER = [
    { key: "overall", label: "全场景综合 Box 路线" },
    { key: "boss", label: "神兽/精英" },
    { key: "cave", label: "地下洞窟·多队" },
    { key: "league", label: "联盟精英" },
    { key: "candy", label: "糖果工厂" },
    { key: "world", label: "阿尔宙斯破盾" },
    { key: "bloc", label: "宝可方块" }
  ];
  const P2D_POOLS = [
    { key: "all", label: "全部" },
    { key: "mega", label: "Mega" },
    { key: "legend", label: "传说/至尊" },
    { key: "nonLegend", label: "非传说主力" }
  ];
  let activeP2dView = "bossLoop";
  let activeP2dBossTier = "all";
  let activeP2dBossKind = "all";
  let activeP2dBossOnlyUnfinished = false;
  let activeP2dScenario = "overall";
  let activeP2dPool = "all";
  let activeP2dShowMode = "all";

  const gemsPriorityEl = document.getElementById("gems-priority-2d");

  function renderPriority2D() {
    const el = gemsPriorityEl;
    const p2d = data.priority2D;
    const gp = data.growthProgression;
    const eb = data.endgameBenchmarks;
    if (!el || (!p2d && !gp)) return;

    const viewToggleHtml = `
      <div class="tabs" style="margin-bottom:12px;" role="tablist" aria-label="路线视图切换">
        <button type="button" class="tab-btn ${activeP2dView === "bossLoop" ? "is-active" : ""}" data-p2d-view="bossLoop">🔥 神兽刷取靶标与反推主力（推荐）</button>
        <button type="button" class="tab-btn ${activeP2dView === "scenarios" ? "is-active" : ""}" data-p2d-view="scenarios">📦 分场景多批次扩充</button>
      </div>`;

    if (activeP2dView === "bossLoop" && gp?.bossPriority?.length) {
      const allBosses = gp.bossPriority;
      const kindCounts = {
        all: allBosses.length,
        mega: allBosses.filter((b) => b.isMegaBoss).length,
        normal: allBosses.filter((b) => !b.isMegaBoss).length
      };
      const kindFiltered = activeP2dBossKind === "mega"
        ? allBosses.filter((b) => b.isMegaBoss)
        : activeP2dBossKind === "normal"
          ? allBosses.filter((b) => !b.isMegaBoss)
          : allBosses;
      const tierCounts = {
        all: kindFiltered.length,
        T0: kindFiltered.filter((b) => b.tier === "T0").length,
        T1: kindFiltered.filter((b) => b.tier === "T1").length,
        T2: kindFiltered.filter((b) => b.tier === "T2").length
      };
      let filtered = activeP2dBossTier === "all"
        ? kindFiltered
        : kindFiltered.filter((b) => b.tier === activeP2dBossTier);
      if (activeP2dBossOnlyUnfinished && importedSave) {
        filtered = filtered.filter((b) => {
          const sv = getGemsSaveVariants(b.id);
          return !sv.shiny || sv.maxRank < 5;
        });
      }

      const bossSections = [
        { key: "T0", cls: "is-b1", title: "🔥 T0 必刷必闪 · 核心神兽靶标", sub: "在地下洞窟、糖果塔、联盟与团战出场极高——优先练克制非传说主力打通其精英 I–V 与 Mega ★ 异色抓取" },
        { key: "T1", cls: "is-b2", title: "⭐ T1 推荐刷取 · 进阶神兽靶标", sub: "在部分主题洞窟、糖果塔或 Mega 团战有亮眼表现，T0 成型后按需跟进" },
        { key: "T2", cls: "is-b4", title: "⏸ T2 就业偏窄 · 可先暂缓", sub: "日常洞窟/糖果塔出场率低，资源紧张时无需急着专门为其练克制队" }
      ];

      const renderCounterChips = (arr) => (arr || [])
        .map((c) => {
          const csv = getGemsSaveVariants(c.id);
          const cRankTag = importedSave && csv.owned ? `<em style="color:var(--teal);font-style:normal;">R${csv.maxRank || 0}</em>` : "";
          return `<button type="button" class="p2d-counter-chip" data-qdex-id="${c.id}" title="点击查看 ${esc(c.name)} 详情（${esc(c.isMega ? "Mega" : c.rarityName)}）">
            <img src="${getPokeSpriteUrl(c.id, Boolean(csv.shiny && !csv.norm))}" alt="" loading="lazy" data-img-err="dim" />
            <span>${esc(c.name)}</span>
            ${cRankTag}
          </button>`;
        })
        .join("");

      const renderBossCard = (b) => {
        const sv = getGemsSaveVariants(b.id);
        const useShinySprite = Boolean(sv.shiny && !sv.norm);
        const cardCls = b.tier === "T0" ? "is-t0" : b.tier === "T1" ? "is-t1" : "is-t2";
        const badgeCls = b.tier === "T0" ? "tag-red" : b.tier === "T1" ? "tag-gold" : "tag-muted";
        const saveHtml = renderGemsVariantBadges(b.id, { showMissing: true, compact: true, includeShinyWord: true });
        const countersHtml = renderCounterChips(b.topCounters);
        const chromaHtml = b.isMegaBoss && Array.isArray(b.chromaCounters) && b.chromaCounters.length
          ? `<div class="p2d-chroma-row">
              <span class="p2d-chroma-lbl">★ 异色抓取（Capture ✨）核心主力</span>
              <div class="p2d-counter-chips">${renderCounterChips(b.chromaCounters)}</div>
            </div>`
          : "";
        const jumpBtnsHtml = `<div class="p2d-boss-jump-group">
            <button type="button" class="btn-secondary p2d-jump-btn" data-bench-jump="boss:${b.id}:5">精英 V ↗</button>
            <button type="button" class="btn-secondary p2d-jump-btn is-chroma" data-bench-jump="boss:${b.id}:6">★ 异色抓取 ↗</button>
          </div>`;

        return `<article class="p2d-boss-card ${cardCls}${b.isMegaBoss ? " is-mega-boss" : ""}" data-boss-prio-id="${b.id}">
          <div class="p2d-boss-top">
            <button type="button" class="gr-uni-sprite-btn" data-qdex-id="${b.id}" title="查看 ${esc(b.name)} 详情">
              <span class="gr-cand-rank" style="background:${b.tier === "T0" ? "var(--accent)" : b.tier === "T1" ? "var(--gold)" : "var(--ink-muted)"};">#${b.rank}</span>
              <img src="${getPokeSpriteUrl(b.id, useShinySprite)}" alt="${esc(b.name)}" loading="lazy" data-img-err="dim" />
              ${useShinySprite ? `<span class="pk-shiny-dot" title="异色">★</span>` : ""}
            </button>
            <div class="gr-uni-main">
              <div class="gr-uni-name-row">
                <button type="button" class="gr-uni-name-btn" data-qdex-id="${b.id}">${esc(b.name)}</button>
                <span class="tag ${badgeCls}" style="font-size:0.65rem;">${esc(b.tierLabel)}</span>
              </div>
              <div class="gr-cand-meta">
                ${(b.types || []).map((t) => typePillHtml(t)).join("")}
                ${b.isMegaBoss ? `<span class="tag tag-purple" style="font-size:0.62rem;padding:0 5px;">Mega 神兽团本</span>` : ""}
              </div>
              ${saveHtml}
            </div>
          </div>
          <div class="p2d-boss-usage">自身就业：${esc(b.usageHeadline)}</div>
          <div class="p2d-boss-note">${esc(b.deferNote)}</div>
          <div class="p2d-counter-box">
            <div class="p2d-counter-head">
              <span>${b.isMegaBoss ? "反推：精英 V 主力" : "反推推荐：打它精英 I–V 先练这些非传说 / Mega 主力"}</span>
              ${jumpBtnsHtml}
            </div>
            <div class="p2d-counter-chips">${countersHtml}</div>
            ${chromaHtml}
          </div>
        </article>`;
      };

      const sectionsHtml = bossSections
        .map((sec) => {
          const items = filtered.filter((b) => b.tier === sec.key);
          if (!items.length) return "";
          return `<section class="p2d-batch-section ${sec.cls}" data-boss-tier-section="${sec.key}">
            <div class="p2d-batch-head">
              <div class="p2d-batch-head-left">
                <span class="gr-batch-badge ${sec.cls}">${esc(sec.key)}</span>
                <strong>${esc(sec.title)}</strong>
                <span class="p2d-batch-sub">${esc(sec.sub)}</span>
              </div>
              <span class="tag tag-muted">${items.length} 只</span>
            </div>
            <div class="p2d-boss-grid">${items.map(renderBossCard).join("")}</div>
          </section>`;
        })
        .filter(Boolean)
        .join("");

      el.innerHTML = `
        <div class="panel" style="padding:16px 18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <strong style="font-size:0.98rem;">以终为始 · 神兽优先刷取与克制主力反推路线（v${esc(model.version)}）</strong>
            <span class="tag tag-teal">无虚高评分 · 纯实机就业驱动</span>
          </div>
          ${viewToggleHtml}
          <div class="p2d-loop-banner">
            <div class="p2d-loop-step">
              <strong>第一步：先挑「地下洞窟 / 糖果塔 / 团战」就业最广的 T0/T1 神兽</strong>
              优先打通黑冰/白冰、帝牙卢卡、凤王、盖欧卡、固拉多、捷克罗姆、席多蓝恩等高优神兽的精英 I–V 与 1% 闪光；就业偏窄的 T2 神兽可先暂缓。
            </div>
            <div class="p2d-loop-step">
              <strong>第二步：反推去练打这些高优神兽的普通 / 罕见 / 稀有 / Mega 主力</strong>
              每张神兽卡下方已列出打它精英 V 的核心非传说/Mega 主力；回到「按出场率养成总榜」即可看到全池综合去重后的 T0~T3 养成顺序。
            </div>
          </div>
          <div class="gr-toolbar" style="margin-bottom:14px;">
            <div class="gr-toolbar-row">
              <span class="gr-filter-label">神兽类别</span>
              <button type="button" class="gr-chip-btn ${activeP2dBossKind === "all" ? "is-active" : ""}" data-p2d-boss-kind="all">全部神兽 (${kindCounts.all})</button>
              <button type="button" class="gr-chip-btn ${activeP2dBossKind === "mega" ? "is-active" : ""}" data-p2d-boss-kind="mega">🟣 仅 Mega 神兽团本 (${kindCounts.mega})</button>
              <button type="button" class="gr-chip-btn ${activeP2dBossKind === "normal" ? "is-active" : ""}" data-p2d-boss-kind="normal">仅普通神兽 (${kindCounts.normal})</button>
            </div>
            <div class="gr-toolbar-row">
              <span class="gr-filter-label">神兽优先级</span>
              <button type="button" class="gr-chip-btn ${activeP2dBossTier === "all" ? "is-active" : ""}" data-p2d-boss-tier="all">全部 (${tierCounts.all})</button>
              <button type="button" class="gr-chip-btn is-b1 ${activeP2dBossTier === "T0" ? "is-active" : ""}" data-p2d-boss-tier="T0">🔥 T0 必刷必闪 (${tierCounts.T0})</button>
              <button type="button" class="gr-chip-btn is-b2 ${activeP2dBossTier === "T1" ? "is-active" : ""}" data-p2d-boss-tier="T1">⭐ T1 推荐刷取 (${tierCounts.T1})</button>
              <button type="button" class="gr-chip-btn is-b4 ${activeP2dBossTier === "T2" ? "is-active" : ""}" data-p2d-boss-tier="T2">⏸ T2 可暂缓 (${tierCounts.T2})</button>
              <label class="opt-check-pill" style="margin-left:auto;">
                <input type="checkbox" data-p2d-boss-unfinished="1" ${activeP2dBossOnlyUnfinished ? "checked" : ""} /> 仅看存档未闪/未满阶
              </label>
            </div>
          </div>
          ${sectionsHtml || `<div class="callout">所选筛选条件下全部神兽均已达成闪光且 R5 满阶 ✓</div>`}
        </div>`;
      return;
    }

    const scenarios = p2d?.scenarios || {};
    const sc = scenarios[activeP2dScenario] || scenarios.overall || Object.values(scenarios)[0];
    if (!sc) return;

    const rawItems = Array.isArray(sc.pools?.[activeP2dPool]) ? sc.pools[activeP2dPool] : [];
    const showUnmaxedOnly = activeP2dShowMode === "unmaxed";
    const visibleItems = showUnmaxedOnly && importedSave
      ? rawItems.filter((item) => getGemsSaveVariants(item.id).maxRank < 5)
      : rawItems;

    // Save readiness stats across all 18 items in this scenario & pool
    let readinessHtml = "";
    if (importedSave && rawItems.length) {
      let ownedCnt = 0;
      let highCnt = 0;
      let maxedCnt = 0;
      for (const item of rawItems) {
        const sv = getGemsSaveVariants(item.id);
        if (sv.owned) {
          ownedCnt++;
          if (sv.maxRank >= 3) highCnt++;
          if (sv.maxRank >= 5) maxedCnt++;
        }
      }
      readinessHtml = `
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span class="tag tag-cobalt">已持有 ${ownedCnt}/${rawItems.length}</span>
          <span class="tag tag-gold">高阶 R3+ ${highCnt}/${rawItems.length}</span>
          <span class="tag tag-teal">满阶 R5 ${maxedCnt}/${rawItems.length}</span>
        </div>`;
    }

    const batchConfigs = [
      { batch: 1, range: "#1–#5", title: "第 1 批 · 核心开荒 (#1–#5)", sub: "优先投入宝石与资源的核心基石，全期统治力最高", cls: "is-b1", tone: "red" },
      { batch: 2, range: "#6–#10", title: "第 2 批 · 多队扩充 (#6–#10)", sub: "支撑地下洞窟多队、联盟压级与克制轮换的第二主力群", cls: "is-b2", tone: "cobalt" },
      { batch: 3, range: "#11–#18", title: "第 3 批 · 深度补强 (#11–#18)", sub: "应对高压精英、糖果高层与 18 人破盾战的深度 Box 储备", cls: "is-b3", tone: "teal" }
    ];

    const renderTierCard = (item) => {
      const pm = getPokeRichMeta(item.id, item.name);
      const types = arceusFormTypes(item.name) || pm.t || [];
      const sv = getGemsSaveVariants(item.id);
      const useShinySprite = Boolean(sv.shiny && !sv.norm);
      const rarBadge = item.isSupreme
        ? `<span class="tag tag-purple" style="font-size:0.62rem;padding:0 5px;">至尊</span>`
        : item.isMega
          ? `<span class="tag tag-cobalt" style="font-size:0.62rem;padding:0 5px;">Mega</span>`
          : item.isLegend
            ? `<span class="p2d-rar">传说</span>`
            : item.rarityName
              ? `<span class="p2d-days">${esc(item.rarityName)}</span>`
              : "";
      const roles = Array.isArray(item.roles) ? item.roles : [];
      const flav = item.flavor || shortFlavor(pm.tr?.[1]) || "";
      const saveHtml = renderGemsVariantBadges(item.id, { showMissing: true, compact: true });
      const batchBadgeCls = item.batch === 1 ? "is-b1" : item.batch === 2 ? "is-b2" : "is-b3";
      const batchShort = item.batch === 1 ? "T0 核心" : item.batch === 2 ? "T1 扩充" : "T2 补强";

      return `<button type="button" class="p2d-tier-card" data-qdex-id="${item.id}" title="查看 ${esc(item.name)} 深度解析">
        <span class="p2d-tier-sprite">
          <span class="gr-cand-rank" style="${item.batch === 1 ? "background:var(--accent);" : item.batch === 2 ? "background:var(--cobalt);" : "background:var(--teal);"}">#${item.rank}</span>
          <img src="${getPokeSpriteUrl(item.id, useShinySprite)}" alt="${esc(item.name)}" loading="lazy" data-img-err="dim" />
          ${useShinySprite ? `<span class="pk-shiny-dot" title="异色">★</span>` : ""}
        </span>
        <span class="p2d-tier-body">
          <span class="p2d-tier-top">
            <span class="p2d-tier-name"><span>${esc(item.name)}</span>${rarBadge}</span>
            <span class="gr-batch-badge ${batchBadgeCls}">${esc(batchShort)}</span>
          </span>
          <span class="gr-cand-meta">
            ${types.map((t) => typePillHtml(t)).join("")}
            ${flav ? `<span class="gr-cand-flav">${esc(flav)}</span>` : ""}
          </span>
          ${item.metric ? `<span class="p2d-tier-metric">${esc(item.metric)}</span>` : ""}
          ${roles.length ? `<span class="gr-cand-modes">${roles.map((r) => `<span class="gr-mode-tag">${esc(r)}</span>`).join("")}</span>` : ""}
          ${item.detail ? `<span class="p2d-tier-detail">${esc(item.detail)}</span>` : ""}
          ${saveHtml}
        </span>
      </button>`;
    };

    const batchSectionsHtml = batchConfigs
      .map((bc) => {
        const items = visibleItems.filter((x) => x.batch === bc.batch);
        const totalInBatch = rawItems.filter((x) => x.batch === bc.batch).length;
        return `<section class="p2d-batch-section ${bc.cls}" data-p2d-batch="${bc.batch}">
          <div class="p2d-batch-head">
            <div class="p2d-batch-head-left">
              <span class="gr-batch-badge ${bc.cls}">${esc(bc.range)}</span>
              <strong>${esc(bc.title)}</strong>
              <span class="p2d-batch-sub">${esc(bc.sub)}</span>
            </div>
            <span class="tag tag-muted">显示 ${items.length} / ${totalInBatch} 只</span>
          </div>
          ${items.length ? `<div class="p2d-tier-grid">${items.map((it) => renderTierCard(it)).join("")}</div>` : `<div class="region-summary" style="margin:0;">该批次内所有宝可梦均已达成 R5 满阶 ✓</div>`}
        </section>`;
      })
      .join("");

    const benchHtml = eb
      ? (() => {
          const renderBenchMon = (rawName, extraBadge = "") => {
            const n = String(rawName).trim();
            const id = pokeIdByName(n);
            const pm = id ? getPokeRichMeta(id, n) : null;
            const types = pm ? (arceusFormTypes(n) || pm.t || []).map((t) => typePillHtml(t)).join("") : "";
            const flav = pm ? shortFlavor(pm.tr?.[1]) : "";
            const sv = id ? getGemsSaveVariants(id) : null;
            const useShiny = Boolean(sv?.shiny && !sv?.norm);
            const ownHtml = id ? renderGemsVariantBadges(id, { showMissing: false, compact: true }) : "";
            const subLine = extraBadge
              ? `<span class="p2d-mon-metric">${esc(extraBadge)}</span>`
              : `<span class="p2d-mon-sub">${flav ? `<b>${esc(flav)}</b>` : ""}${pm?.b ? `<i>种族 ${pm.b}</i>` : ""}</span>`;
            return `<button type="button" class="p2d-mon-card" ${id ? `data-qdex-id="${id}"` : ""} title="查看 ${esc(n)} 深度解析">
                ${id ? `<img src="${getPokeSpriteUrl(id, useShiny)}" alt="${esc(n)}" loading="lazy" data-img-err="dim" />` : ""}
                <span class="p2d-mon-info">
                  <span class="p2d-mon-name">${esc(n)}</span>
                  <span class="p2d-mon-types">${types}</span>
                  ${subLine}
                  ${ownHtml}
                </span>
              </button>`;
          };

          const shieldItems = (eb.worldBoss?.shieldTop5 || "").split("·").filter(Boolean).map((part) => {
            const m = part.trim().match(/^(.+?)\(([^)]+)\)$/);
            return m ? { name: m[1].trim(), metric: `R2/R5 ${m[2]}` } : { name: part.trim(), metric: "" };
          });
          const speedMons = (eb.worldBoss?.speedCapture || "").replace(/（.*$/, "").split("/").map((x) => x.trim()).filter(Boolean);
          const speedStat = ((eb.worldBoss?.speedCapture || "").match(/（(.*)）/) || [])[1] || "";
          const budgetMons = (eb.worldBoss?.budgetCapture || "").replace(/（.*$/, "").split("/").map((x) => x.trim()).filter(Boolean);
          const budgetStat = ((eb.worldBoss?.budgetCapture || "").match(/（(.*)）/) || [])[1] || "";
          const candyMons = (eb.candyF50 || "").replace(/（.*$/, "").split("/").map((x) => x.trim()).filter(Boolean);
          const candyStat = ((eb.candyF50 || "").match(/（(.*)）/) || [])[1] || "";
          const blocMons = ((eb.blocBoss || "").split("高频王牌：")[1] || "").split("/").map((x) => x.trim()).filter(Boolean);
          const blocStat = (eb.blocBoss || "").split(" · 高频王牌")[0] || "";

          return `<section class="p2d-bench-section">
            <div class="p2d-bench-head">
              <div>
                <strong>终局核心阵容速查</strong>
                <span class="p2d-scope">神兽滚雪球 · 世界首领阿尔宙斯 · 糖果塔 F50 · 宝可方块首领</span>
              </div>
              <span class="tag tag-muted">点击任意宝可梦查看深度解析</span>
            </div>
            <div class="p2d-bench-grid">
              ${(eb.snowball || [])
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
                <div class="p2d-bench-stat">护盾阶段每天 3 队共 18 宠轮番破盾，优先拉满高单宠输出核心。${eb.worldBoss?.phase2Elite ? ` ${esc(eb.worldBoss.phase2Elite)}` : ""}</div>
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
      : "";

    el.innerHTML = `
      <div class="panel" style="padding:16px 18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <strong style="font-size:0.98rem;">分场景多批次 Box 养成梯队（v${esc(model.version)} 实机求解 · 无虚高评分）</strong>
          <span class="tag tag-cobalt">点击任意宝可梦查看图鉴解析</span>
        </div>
        ${viewToggleHtml}

        <div class="p2d-controls">
          <div class="tabs" style="margin-bottom:0;" role="tablist" aria-label="玩法场景切换">
            ${P2D_SCENARIO_ORDER.filter((s) => scenarios[s.key])
              .map(
                (s) =>
                  `<button type="button" class="tab-btn ${activeP2dScenario === s.key ? "is-active" : ""}" data-p2d-scenario="${s.key}">${esc(s.label)}</button>`
              )
              .join("")}
          </div>
          <div class="p2d-filter-bar">
            <div class="p2d-filter-group">
              <span class="gr-filter-label">稀有度分池</span>
              ${P2D_POOLS.map(
                (p) =>
                  `<button type="button" class="gr-chip-btn ${activeP2dPool === p.key ? "is-active" : ""}" data-p2d-pool="${p.key}">${esc(p.label)}</button>`
              ).join("")}
            </div>
            <div class="p2d-filter-group">
              <span class="gr-filter-label">显示批次</span>
              <button type="button" class="gr-chip-btn ${activeP2dShowMode === "all" ? "is-active" : ""}" data-p2d-show="all">全部 Top ${rawItems.length}</button>
              <button type="button" class="gr-chip-btn ${activeP2dShowMode === "unmaxed" ? "is-active" : ""}" data-p2d-show="unmaxed">仅看未满阶待养成</button>
            </div>
          </div>
        </div>

        <div class="p2d-scenario-banner">
          <div>
            <h3>${esc(sc.name || sc.shortName || "")}</h3>
            <p>${esc(sc.desc || "")}${showUnmaxedOnly && !importedSave ? " · 提示：导入存档后将自动隐藏已满阶 R5 的宝可梦。" : ""}</p>
          </div>
          ${readinessHtml}
        </div>

        ${batchSectionsHtml}
        ${benchHtml}
      </div>`;
  }

  if (gemsPriorityEl) {
    gemsPriorityEl.addEventListener("click", (e) => {
      const viewBtn = e.target.closest("[data-p2d-view]");
      if (viewBtn) {
        activeP2dView = viewBtn.dataset.p2dView;
        renderPriority2D();
        return;
      }
      const bossKindBtn = e.target.closest("[data-p2d-boss-kind]");
      if (bossKindBtn) {
        activeP2dBossKind = bossKindBtn.dataset.p2dBossKind;
        renderPriority2D();
        return;
      }
      const bossTierBtn = e.target.closest("[data-p2d-boss-tier]");
      if (bossTierBtn) {
        activeP2dBossTier = bossTierBtn.dataset.p2dBossTier;
        renderPriority2D();
        return;
      }
      const scBtn = e.target.closest("[data-p2d-scenario]");
      if (scBtn) {
        activeP2dScenario = scBtn.dataset.p2dScenario;
        renderPriority2D();
        return;
      }
      const poolBtn = e.target.closest("[data-p2d-pool]");
      if (poolBtn) {
        activeP2dPool = poolBtn.dataset.p2dPool;
        renderPriority2D();
        return;
      }
      const showBtn = e.target.closest("[data-p2d-show]");
      if (showBtn) {
        activeP2dShowMode = showBtn.dataset.p2dShow;
        renderPriority2D();
      }
    });
    gemsPriorityEl.addEventListener("change", (e) => {
      if (e.target.closest("[data-p2d-boss-unfinished]")) {
        activeP2dBossOnlyUnfinished = Boolean(e.target.checked);
        renderPriority2D();
      }
    });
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

  const MEGA_WILD_DROP_META = {
    venusaurite: { rate: 0.01, from: 100, tag: "venusaurite" },
    "charizardite-x": { rate: 0.01, from: 100, tag: "charizardite", shared: true },
    "charizardite-y": { rate: 0.01, from: 100, tag: "charizardite", shared: true },
    blastoisinite: { rate: 0.01, from: 100, tag: "blastoisinite" },
    beedrillite: { rate: 0.01, from: 100, tag: "beedrillite" },
    sceptilite: { rate: 0.01, from: 100, tag: "sceptilite" },
    blazikenite: { rate: 0.01, from: 100, tag: "blazikenite" },
    swampertite: { rate: 0.01, from: 100, tag: "swampertite" },
    aggronite: { rate: 0.01, from: 100, tag: "aggronite" },
    lopunnite: { rate: 0.01, from: 100, tag: "lopunnite" },
    houndoominite: { rate: 0.015, from: 75, tag: "houndoominite" },
    pinsirite: { rate: 0.03, from: 50, tag: "pinsirite" },
    scizorite: { rate: 0.03, from: 50, tag: "scizorite" },
    heracronite: { rate: 0.03, from: 50, tag: "heracronite" },
    tyranitarite: { rate: 0.03, from: 50, tag: "tyranitarite" },
    mawilite: { rate: 0.03, from: 50, tag: "mawilite" }
  };
  const MEGA_RANK5_BASE = { gardevoirite: 282, salamencite: 373, garchompite: 445 };
  const ELITE_ROMAN = ["0", "I", "II", "III", "IV", "V"];

  function getMegaRaidSaveStatus(m, save) {
    if (!save) return null;
    const el = save.eliteMap?.[m.id] || null;
    const mcCaught = Boolean(el?.mc?.caught || el?.got?.[1] === "capture" || save.ownedByVariant?.has(`${m.id}:0`));
    const mcTries = Math.max(0, Math.trunc(Number(el?.mc?.tries) || 0));
    const eliteBest = el?.r && el.r.t != null && Number.isFinite(Number(el.r.t))
      ? Math.max(0, Math.min(5, Math.trunc(Number(el.r.t))))
      : Math.max(0, Math.min(5, Math.trunc(Number(el?.t ?? el?.best) || 0)));
    const shinyCaught = Boolean(
      save.ownedByVariant?.has(`${m.id}:1`) ||
      el?.cx?.caught ||
      el?.chroma?.caught ||
      save.dexShinySet?.has(m.id)
    );
    const cxTries = Math.max(0, Math.trunc(Number(el?.cx?.tries ?? el?.chroma?.tries) || 0));
    const hasBase = Boolean(save.ownedById?.has(m.baseId));
    return { mcCaught, mcTries, eliteBest, shinyCaught, cxTries, hasBase };
  }

  function renderMegaRaidBadgesHtml(st, m) {
    if (!st) return "";
    const normBadge = st.mcCaught
      ? `<span class="tag tag-teal">普通已捕</span>`
      : `<span class="tag tag-muted">${st.mcTries > 0 ? `普通未捕(${st.mcTries}球)` : "普通未捕"}</span>`;
    const eliteLabel = st.eliteBest > 0 ? `精英 ${ELITE_ROMAN[st.eliteBest] || st.eliteBest}/V` : "精英 0/V";
    const eliteBadge = `<span class="tag ${st.eliteBest >= 5 ? "tag-cobalt" : st.eliteBest > 0 ? "tag-gold" : "tag-muted"}">${eliteLabel}</span>`;
    const shinyBadge = st.shinyCaught
      ? `<span class="tag tag-gold">★异色已捕</span>`
      : st.cxTries > 0
        ? `<span class="tag tag-purple">异色未捕(${st.cxTries}球)</span>`
        : (st.eliteBest >= 5 && st.mcCaught)
          ? `<span class="tag tag-purple">★异色已开</span>`
          : `<span class="tag tag-muted">异色未开</span>`;
    const baseWarn = !st.hasBase ? ` <span class="tag tag-red">缺本体#${m.baseId}</span>` : "";
    return `<div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">${normBadge}${eliteBadge}${shinyBadge}${baseWarn}</div>`;
  }

  function getMegaStoneSaveInfo(m, save) {
    if (!save || !m.stoneKey) return null;
    const key = m.stoneKey;
    const ms = save.mega || {};
    const g = ms.g?.[key] || { ready: 0, used: 0, owned: false, state: null };
    const s = ms.s?.[key] || { ready: 0, used: 0, owned: false, state: null };
    const hasWait = Boolean(ms.wait && Object.prototype.hasOwnProperty.call(ms.wait, key));
    const waitShiny = hasWait ? Boolean(ms.wait[key]) : false;
    const bothDone = g.owned && s.owned;

    const normTag = g.state === "ready"
      ? `<span class="tag tag-teal">普通石·可用${g.ready > 1 ? `×${g.ready}` : ""}</span>`
      : g.state === "used"
        ? `<span class="tag tag-cobalt">普通石·已用</span>`
        : `<span class="tag tag-muted">普通石·未得</span>`;
    const shinyTag = s.state === "ready"
      ? `<span class="tag tag-gold">闪光石·可用${s.ready > 1 ? `×${s.ready}` : ""}</span>`
      : s.state === "used"
        ? `<span class="tag tag-purple">闪光石·已用</span>`
        : `<span class="tag tag-muted">闪光石·未得</span>`;
    const waitTag = hasWait
      ? `<span class="tag tag-red">⚡待拾取(${waitShiny ? "闪光石" : "普通石"})!</span>`
      : "";
    const badgesHtml = `<div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">${normTag}${shinyTag}${waitTag}</div>`;

    let pityText = "";
    let pityActive = false;
    if (bothDone) {
      pityText = "双石齐备 ✓";
    } else if (m.cat === "wild_drop") {
      const cfg = MEGA_WILD_DROP_META[key];
      if (cfg) {
        const tag = cfg.tag;
        const poolKeys = cfg.shared ? ["charizardite-x", "charizardite-y"] : [key];
        const anyPoolOwned = poolKeys.some((k) => ms.g?.[k]?.owned || ms.s?.[k]?.owned);
        const dry = Object.prototype.hasOwnProperty.call(ms.nd || {}, tag)
          ? Math.max(0, Math.floor(Number(ms.nd[tag]) || 0))
          : anyPoolOwned ? 0 : Math.max(0, Math.floor(Number(ms.n?.[tag]) || 0));
        const chance = Math.min(1, cfg.rate + Math.max(0, dry + 2 - cfg.from) * 0.005);
        pityActive = chance > cfg.rate + 1e-9;
        pityText = `野外保底 ${dry}/${cfg.from}${cfg.shared ? " (X/Y共享)" : ""} · 下次掉率 ${(chance * 100).toFixed(1)}%${pityActive ? " ↑保底生效" : ""}`;
      }
    } else if (m.cat === "spot") {
      const qd = Object.prototype.hasOwnProperty.call(ms.qd || {}, key)
        ? Math.max(0, Math.floor(Number(ms.qd[key]) || 0))
        : (g.owned || s.owned) ? 0 : Math.max(0, Math.floor(Number(ms.q?.[key]) || 0));
      const chance = Math.min(1, 0.01 + Math.max(0, qd + 2 - 35) * 0.005);
      pityActive = chance > 0.01 + 1e-9 || hasWait;
      const lastB = ms.qb?.[key];
      const battles = save.statsBattles || 0;
      const hasLast = lastB != null && Number.isFinite(Number(lastB));
      const diff = hasLast ? battles - Number(lastB) : 999;
      const cdLeft = hasLast && diff >= 0 && diff < 15 ? 15 - diff : 0;
      const cdStr = cdLeft > 0 ? `冷却中(余 ${cdLeft}/15 战)` : "冷却就绪";
      const waitStr = hasWait ? `⚡ 地图待拾取(${waitShiny ? "闪光石" : "普通石"}) · ` : "";
      pityText = `${waitStr}据点保底 ${qd}/35 · 下次 ${(chance * 100).toFixed(1)}% · ${cdStr}`;
    } else if (m.cat === "weather_boss") {
      const wins = Math.max(0, Math.floor(Number(ms.r?.[key]) || 0));
      const rawDry = ms.dry?.[key];
      const dryN = rawDry ? Math.max(0, Math.floor(Number(rawDry.n) || 0)) : wins;
      const dryS = rawDry ? Math.max(0, Math.floor(Number(rawDry.s) || 0)) : Math.floor(wins * 0.1);
      const nChance = Math.min(1, 0.03 + Math.max(0, dryN + 2 - 30) * 0.005);
      const sChance = Math.min(1, 0.03 + Math.max(0, dryS + 2 - 10) * 0.01);
      if (!g.owned) {
        pityActive = nChance > 0.03 + 1e-9;
        pityText = `团本胜 ${wins} · 普通保底 ${dryN}/30 (下次 ${(nChance * 100).toFixed(1)}%) · 闪石保底 ${dryS}/10`;
      } else {
        pityActive = sChance > 0.03 + 1e-9;
        pityText = `团本胜 ${wins} · Boss必闪 · 闪石保底 ${dryS}/10 (下次 ${(sChance * 100).toFixed(1)}%)`;
      }
    } else if (m.cat === "story") {
      pityText = !g.owned
        ? "主线 Ch.89 精通塔击败可尔妮必得普通石"
        : "通关卡洛斯后 Ch.89 精通塔整点 7.5% 团本（击败 100% 掉闪光石）";
    } else if (m.cat === "underground") {
      const stoneDry = save.underStoneDry || 0;
      const chance = Math.min(1, 0.10 + Math.max(0, stoneDry + 2 - 10) * 0.025);
      const stock4 = Number(save.underGeodes?.[4] || 0);
      const opened4 = Number(save.underOpened?.[4] || 0);
      pityActive = chance > 0.10 + 1e-9;
      pityText = `至尊晶洞保底 ${stoneDry}/10 (三石共享) · 下颗 ${(chance * 100).toFixed(1)}% · 库存 ${stock4} / 已开 ${opened4}`;
    } else if (m.cat === "rank5") {
      const baseId = MEGA_RANK5_BASE[key] || m.baseId;
      const nRank = Math.max(
        save.ownedByVariant?.get(`${baseId}:0`)?.maxRank || 0,
        save.ownedByVariant?.get(`${m.id}:0`)?.maxRank || 0
      );
      const sRank = Math.max(
        save.ownedByVariant?.get(`${baseId}:1`)?.maxRank || 0,
        save.ownedByVariant?.get(`${m.id}:1`)?.maxRank || 0
      );
      pityActive = (!g.owned && nRank >= 5) || (!s.owned && sRank >= 5);
      pityText = `本体最高阶：普通 R${nRank}/5 · 异色 R${sRank}/5`;
    } else if (m.cat === "daycare") {
      if (key === "audinite") {
        const auN = Number(ms.au?.[0] || 0);
        const auS = Number(ms.au?.[1] || 0);
        pityActive = (!g.owned && auN >= 25) || (!s.owned && auS >= 25);
        pityText = `培育屋见证孵化：普通 ${auN}/25 · 异色 ${auS}/25`;
      } else {
        const hasBase = Boolean(save.ownedById?.has(m.baseId));
        pityText = `孵出 1 只袋兽即得对应石 · ${hasBase ? "已有 #115 袋兽" : "尚未拥有 #115 袋兽"}`;
      }
    } else if (m.cat === "tower") {
      const top = save.towerBest || 0;
      pityActive = (!g.owned && top >= 165) || (!s.owned && top >= 200);
      pityText = `对战塔最高 ${top}F（普通 165F / 闪光 200F）`;
    } else if (m.cat === "casino") {
      const mc = save.casinoPush?.mc || 0;
      const left = Math.max(0, 3300 - mc);
      pityActive = mc >= 2500;
      pityText = `推币机保底 ${mc.toLocaleString("zh-CN")} / 3,300 球（还差 ${left.toLocaleString("zh-CN")} 球）`;
    }

    const pityHtml = pityText
      ? `<div data-mega-pity="${esc(key)}" style="margin-top:4px; font-size:11.5px; color:${bothDone ? "var(--teal)" : pityActive ? "var(--gold)" : "var(--ink-soft)"}; font-weight:${bothDone || pityActive ? "600" : "400"};">${esc(pityText)}</div>`
      : "";
    return { g, s, hasWait, waitShiny, bothDone, badgesHtml, pityHtml };
  }

  function renderMegaSystemExtra() {
    const K = window.POKECATCH_KALOS_DATA;
    if (!K) return "";
    const save = importedSave || null;
    const raidMegas = K.megas.filter((m) => m.isLegendRaid);
    const stoneMegas = K.megas.filter((m) => !m.isLegendRaid && m.stoneKey);

    let saveSummaryHtml = "";
    if (save) {
      let normOwned = 0;
      let shinyOwned = 0;
      for (const m of stoneMegas) {
        if (save.mega?.g?.[m.stoneKey]?.owned) normOwned++;
        if (save.mega?.s?.[m.stoneKey]?.owned) shinyOwned++;
      }
      let raidNormal = 0;
      let raidE5 = 0;
      let raidShiny = 0;
      for (const m of raidMegas) {
        const st = getMegaRaidSaveStatus(m, save);
        if (st?.mcCaught) raidNormal++;
        if ((st?.eliteBest || 0) >= 5) raidE5++;
        if (st?.shinyCaught) raidShiny++;
      }
      const waitEntries = Object.entries(save.mega?.wait || {});
      const pushMc = save.casinoPush?.mc || 0;
      const stoneDry = save.underStoneDry || 0;
      const geode4 = Number(save.underGeodes?.[4] || 0);
      saveSummaryHtml = `
        <div class="kpi-strip" style="margin-top:14px; margin-bottom:14px;">
          <div class="kpi-box">
            <div class="kpi-label">42 颗 Mega 普通石</div>
            <div class="kpi-val">${normOwned} / ${stoneMegas.length} <span class="tag ${normOwned >= stoneMegas.length ? "tag-teal" : "tag-cobalt"}">${normOwned >= stoneMegas.length ? "已齐" : `缺 ${stoneMegas.length - normOwned}`}</span></div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">42 颗 Mega 闪光石</div>
            <div class="kpi-val">${shinyOwned} / ${stoneMegas.length} <span class="tag ${shinyOwned >= stoneMegas.length ? "tag-gold" : "tag-purple"}">${shinyOwned >= stoneMegas.length ? "全闪 ✓" : `缺 ${stoneMegas.length - shinyOwned}`}</span></div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">8 只周二传说 Mega 团本</div>
            <div class="kpi-val">普通 ${raidNormal}/8 · 精英 V ${raidE5}/8 · ★异色 ${raidShiny}/8</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">实机保底与解锁状态</div>
            <div class="kpi-val" style="font-size:0.86rem; line-height:1.45;">
              ${save.kalosDone ? `<span class="tag tag-teal">卡洛斯冠军 ✓</span>` : `<span class="tag tag-gold">未通卡洛斯联盟</span>`}
              ${waitEntries.length ? ` <span class="tag tag-red">⚡待拾取 ×${waitEntries.length}</span>` : ""}
              <span class="tag tag-muted">推币 ${pushMc.toLocaleString("zh-CN")}/3,300 球</span>
              <span class="tag tag-muted">晶洞保底 ${stoneDry}/10 (存${geode4})</span>
            </div>
          </div>
        </div>`;
    }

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
      ${saveSummaryHtml}
      <div class="subhead" style="margin-top:18px;">传说 Mega · 巴黎时间周二开放，首领以服务器为准（以下为历史模拟）</div>
      <div class="table-wrap" style="margin-bottom:18px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>传说 Mega</th>
              ${save ? "<th>存档进度（普通 / 精英 / 异色）</th>" : ""}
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
                const raidSt = save ? getMegaRaidSaveStatus(m, save) : null;
                return `
                  <tr data-mega-raid-id="${m.id}">
                    <td style="white-space:nowrap;"><strong>${esc(m.name)}</strong></td>
                    ${save ? `<td>${renderMegaRaidBadgesHtml(raidSt, m)}</td>` : ""}
                    <td style="white-space:nowrap;">${m.types.map((t) => typePillHtml(t)).join(" ")} <span class="tag tag-red">${m.bst}</span></td>
                    <td style="white-space:nowrap;">${esc(rs.burstName || "—")}</td>
                    <td style="font-size:12.5px;">${e1List} <span class="tag tag-teal">${rs.e1?.winRate ?? 0}% · ${rs.e1?.avgTurns ?? 0}回</span></td>
                    <td style="white-space:nowrap;"><span class="tag ${(rs.e5?.winRate || 0) >= 80 ? "tag-teal" : "tag-gold"}">${rs.e5?.winRate ?? 0}%</span></td>
                    <td style="white-space:nowrap;"><button type="button" class="btn-ghost" data-kalos-opt-boss="${m.id}" style="padding:3px 8px; font-size:12px;">去配队 →</button> <button type="button" class="btn-ghost" data-kalos-opt-boss="${m.id}" data-kalos-opt-tier="6" style="padding:3px 8px; font-size:12px; color:var(--gold);">★ 异色抓取</button></td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>

      <div class="subhead">全 50 只 Mega 种族值与 42 颗 Mega 石获取路线（v0.6.422 实机规则 · 同步存档实时显示双石与保底）</div>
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
              <th>Mega 石 / 精确获取方式${save ? " · 存档保底" : ""}</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map((m) => {
                const s = m.stats;
                const tierCls = m.tier === "EX" ? "tag-red" : m.tier === "S+" ? "tag-gold" : m.tier === "S" ? "tag-cobalt" : "tag-muted";
                const stoneInfo = save && !m.isLegendRaid ? getMegaStoneSaveInfo(m, save) : null;
                const raidInfo = save && m.isLegendRaid ? getMegaRaidSaveStatus(m, save) : null;
                const statusBlock = stoneInfo
                  ? stoneInfo.badgesHtml
                  : raidInfo
                    ? renderMegaRaidBadgesHtml(raidInfo, m)
                    : "";
                const pityBlock = stoneInfo ? stoneInfo.pityHtml : "";
                return `
                  <tr data-mega-id="${m.id}"${m.stoneKey ? ` data-mega-stone="${esc(m.stoneKey)}"` : ""}>
                    <td style="white-space:nowrap;"><span class="tag ${tierCls}">${esc(m.tier)}</span></td>
                    <td style="white-space:nowrap;">
                      <strong>${esc(m.name)}</strong>
                      <div style="font-size:11.5px; color:var(--ink-muted);">原形: #${m.baseId} ${esc(m.baseName)}</div>
                      ${statusBlock}
                    </td>
                    <td style="white-space:nowrap;">${m.types.map((t) => typePillHtml(t)).join(" ")}</td>
                    <td style="white-space:nowrap;"><strong>${m.bst}</strong> <span style="color:var(--teal); font-size:12px;">(+${m.bstDelta})</span></td>
                    <td style="font-size:12px; white-space:nowrap;">${s.hp}/${s.atk}/${s.def}/${s.spa}/${s.spd}/${s.spe}</td>
                    <td style="font-size:12px;">${m.topMoves.map((mv) => esc(mv)).join(" · ")}</td>
                    <td style="white-space:nowrap;"><span class="tag ${m.isLegendRaid ? "tag-red" : "tag-cobalt"}">${esc(m.catLabel)}</span></td>
                    <td style="font-size:12px; min-width:260px; line-height:1.5;">
                      <strong>${esc(m.stoneName)}</strong>：${esc(m.obtain)}
                      ${pityBlock}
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

    const regFilter = dexRegFilterEl?.value || "all";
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
      } else if (meta.type === "quest" || meta.type === "fossil" || meta.type === "casino") {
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
        special: `任务 / 化石 / 游乐厅 (${buckets.special.length})`,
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
                  const specialTagCls = m.type === "casino" ? "tag-purple" : "tag-gold";
                  const specialTagLbl = m.type === "casino" ? "游乐厅兑换" : m.type === "quest" ? "地区任务" : "化石复活";
                  return `
                <tr>
                  <td class="boss-id">#${m.id}</td>
                  <td class="boss-name"><button type="button" class="pk-name-link" data-qdex-id="${m.id}">${esc(m.name)}</button></td>
                  <td><span class="tag ${specialTagCls}">${specialTagLbl}</span></td>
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
  let activeTasteBatch = "all";
  let tasteOnlyUnmaxed = false;
  const gemsTasteSecEl = document.getElementById("gems-taste-section");

  function renderTastePrioritySection() {
    const sec = gemsTasteSecEl;
    const tpV2 = data.tastePriorityV2;
    const tpLegacy = window.POKECATCH_EDISON_EXTRA?.tastePriority;
    const TP = tpV2 || tpLegacy;
    if (!sec || !TP) return;

    const normalizeTasteList = (arr) =>
      (Array.isArray(arr) ? arr : []).map((it) => ({
        ...it,
        batch: it.batch || (it.tier === "S+" ? 1 : it.tier === "S" ? 2 : 3)
      }));

    const legendList = normalizeTasteList(tpV2 ? tpV2.legend : tpLegacy?.legendTop);
    const megaList = normalizeTasteList(tpV2 ? tpV2.mega : []);
    const nonLegList = normalizeTasteList(tpV2 ? tpV2.nonLegend : tpLegacy?.nonLegendTop);

    if (activeTastePool === "mega" && !megaList.length) activeTastePool = "legend";
    const poolList = activeTastePool === "legend" ? legendList : activeTastePool === "mega" ? megaList : nonLegList;

    const cnt1 = poolList.filter((x) => x.batch === 1).length;
    const cnt2 = poolList.filter((x) => x.batch === 2).length;
    const cnt3 = poolList.filter((x) => x.batch === 3).length;

    let filtered = activeTasteBatch === "all"
      ? poolList
      : poolList.filter((x) => x.batch === Number(activeTasteBatch));

    const itemNeedsTaste = (item) => {
      if (!importedSave) return true;
      const sv = getGemsSaveVariants(item.id);
      if (!sv.owned) return false;
      const statKey = getFlavorStatKey(item.main);
      const nEval = sv.norm ? evalVariantTaste(sv.norm, statKey) : null;
      const sEval = sv.shiny ? evalVariantTaste(sv.shiny, statKey) : null;
      return Boolean((sv.norm && !nEval?.maxed) || (sv.shiny && !sEval?.maxed));
    };

    if (tasteOnlyUnmaxed && importedSave) {
      filtered = filtered.filter(itemNeedsTaste);
    }

    const flavorGuide = [
      ["🔴 辣（红方块）", "物攻 +20%", "物理输出手首选，红蓝方块互不抢库存"],
      ["🔵 涩（蓝方块）", "特攻 +20%", "特殊输出手首选，与红方块独立消耗"],
      ["🩷 甜（粉方块）", "速度 +20%", "先手抢回合备选，方块首领完全不吃速度"],
      ["🟢 苦（绿方块）", "特防 +20%", "特耐前排/长线续航备选"],
      ["🟡 酸（黄方块）", "物防 +20%", "物耐前排/反伤坦位备选"]
    ];

    let tasteSummaryHtml = "";
    if (importedSave) {
      let ownedCnt = 0;
      let maxedCnt = 0;
      let needsCnt = 0;
      let hatedCnt = 0;
      for (const item of poolList) {
        const sv = getGemsSaveVariants(item.id);
        if (!sv.owned) continue;
        ownedCnt++;
        const statKey = getFlavorStatKey(item.main);
        const nEval = sv.norm ? evalVariantTaste(sv.norm, statKey) : null;
        const sEval = sv.shiny ? evalVariantTaste(sv.shiny, statKey) : null;
        if (nEval?.hated || sEval?.hated) hatedCnt++;
        const hasMax = Boolean(nEval?.maxed || sEval?.maxed);
        if (hasMax) maxedCnt++;
        if ((sv.norm && !nEval?.maxed) || (sv.shiny && !sEval?.maxed)) needsCnt++;
      }
      tasteSummaryHtml = `
        <div class="taste-summary-strip">
          <strong>当前池存档方块进度：</strong>
          <span class="tag tag-cobalt">已持有 ${ownedCnt}/${poolList.length}</span>
          <span class="tag tag-teal">主味已满 ${maxedCnt} 只</span>
          <span class="tag tag-gold">已有待喂/未满味 ${needsCnt} 只</span>
          ${hatedCnt ? `<span class="tag tag-red">⚠ 嫌弃主攻待重洗 ${hatedCnt} 只</span>` : ""}
        </div>`;
    } else if (tasteOnlyUnmaxed) {
      tasteSummaryHtml = `<div class="taste-summary-strip"><span>提示：导入存档后可自动筛出「存档已有且主味未满 25 颗」的优先投喂对象，当前显示完整榜单。</span></div>`;
    }

    const cardsHtml = filtered.length
      ? filtered
          .map((item) => {
            const sv = getGemsSaveVariants(item.id);
            const dispShiny = Boolean(sv.shiny && (!sv.norm || sv.shiny.score > sv.norm.score));
            const tierCls = item.tier === "S+" ? "tag-red" : item.tier === "S" ? "tag-gold" : item.tier === "A" ? "tag-cobalt" : "tag-muted";
            const slotTone = item.tier === "S+" ? "is-red" : item.tier === "S" ? "is-gold" : "";
            const supTag = item.isSupreme ? `<span class="tag tag-purple">至尊</span>` : "";
            const varBadgesHtml = importedSave
              ? renderGemsVariantBadges(item.id, { showMissing: false, compact: true, flavorStr: item.main, includeShinyWord: true })
              : "";
            return renderRichPokeCard({
              id: item.id,
              name: item.name,
              slotLabel: `#${item.rank}`,
              slotTone,
              shiny: dispShiny,
              mon: null,
              fromSave: Boolean(importedSave),
              badgeHtml: `<span class="tag ${tierCls}">第${item.batch}批 ${esc(item.tier)}</span>${supTag}${varBadgesHtml}`,
              flavorOverride: item.main,
              subFlavorOverride: item.sub || "",
              hateFlavorOverride: item.hate || "",
              reason: (item.scenes || []).join(" · "),
              metaLeft: `<strong>${esc(item.target)}</strong>`,
              metaRight: esc(item.role)
            });
          })
          .join("")
      : `<div class="callout" style="grid-column:1/-1;">当前筛选条件下暂无待培养宝可梦（存档已有主力均已满味，或可切换「全部」批次 / 取消勾选筛选查看待获取目标）。</div>`;

    sec.innerHTML = `
      <div class="subhead" style="margin-top:0;">口味与能量方块养成优先榜${tpV2?.version ? `（${esc(tpV2.version)} · 5 大口味生效场景）` : ""}</div>
      <div class="flavor-guide-grid">
        ${flavorGuide.map(([t, b, d]) => `<div class="flavor-guide-card"><strong>${t}</strong><span style="color:var(--accent-ink);font-weight:700;">${b}</span><span>${d}</span></div>`).join("")}
      </div>
      <div class="tabs" id="taste-pool-tabs" role="tablist" aria-label="口味优先池">
        <button type="button" class="tab-btn ${activeTastePool === "legend" ? "is-active" : ""}" data-taste-pool="legend">传说/至尊 Top ${legendList.length}</button>
        ${megaList.length ? `<button type="button" class="tab-btn ${activeTastePool === "mega" ? "is-active" : ""}" data-taste-pool="mega">Mega Top ${megaList.length}</button>` : ""}
        <button type="button" class="tab-btn ${activeTastePool === "nonleg" ? "is-active" : ""}" data-taste-pool="nonleg">非传说 Top ${nonLegList.length}</button>
      </div>
      <div class="taste-toolbar">
        <div class="p2d-filter-group">
          <span class="gr-filter-label">梯队批次</span>
          <button type="button" class="gr-chip-btn ${activeTasteBatch === "all" ? "is-active" : ""}" data-taste-batch="all">全部 (${poolList.length})</button>
          <button type="button" class="gr-chip-btn is-b1 ${activeTasteBatch === "1" ? "is-active" : ""}" data-taste-batch="1">第1批 S+ (${cnt1})</button>
          <button type="button" class="gr-chip-btn is-b2 ${activeTasteBatch === "2" ? "is-active" : ""}" data-taste-batch="2">第2批 S (${cnt2})</button>
          <button type="button" class="gr-chip-btn is-b3 ${activeTasteBatch === "3" ? "is-active" : ""}" data-taste-batch="3">第3批 A (${cnt3})</button>
        </div>
        <label class="opt-check-pill">
          <input id="taste-unmaxed-toggle" type="checkbox" data-taste-unmaxed="1" ${tasteOnlyUnmaxed ? "checked" : ""} /> 仅看存档已有未满味/待培养
        </label>
      </div>
      ${tasteSummaryHtml}
      <div class="opt-squad-grid">${cardsHtml}</div>
      <details class="rule-notes-details">
        <summary>口味与能量方块洗炼规则</summary>
        <div class="rule-notes-body">
          <p class="region-summary" style="margin:0;">${esc(TP.stepsNote || "用彩虹方块洗出「喜欢主攻 +10% / 嫌弃废攻 -20%」即得起步收益，再喂单色方块补满 25 颗（+20%）；红（辣·物攻）与蓝（涩·特攻）互不抢库存。")}</p>
        </div>
      </details>`;
  }
  if (gemsTasteSecEl) {
    gemsTasteSecEl.addEventListener("click", (e) => {
      const poolBtn = e.target.closest("[data-taste-pool]");
      if (poolBtn) {
        activeTastePool = poolBtn.dataset.tastePool;
        activeTasteBatch = "all";
        renderTastePrioritySection();
        return;
      }
      const batchBtn = e.target.closest("[data-taste-batch]");
      if (batchBtn) {
        activeTasteBatch = batchBtn.dataset.tasteBatch;
        renderTastePrioritySection();
      }
    });
    gemsTasteSecEl.addEventListener("change", (e) => {
      const cb = e.target.closest("[data-taste-unmaxed]");
      if (cb) {
        tasteOnlyUnmaxed = Boolean(cb.checked);
        renderTastePrioritySection();
      }
    });
  }
  renderTastePrioritySection();

  /* =========================================================
     DELEGATED HANDLERS FOR KALOS / MEGA FILTERS & OPTIMIZER JUMPS
     ========================================================= */
  function jumpToOptimizerTarget(mode, targetId, tier) {
    if (mode === "cave") {
      if (typeof switchWorkspace === "function") switchWorkspace("cave", targetId || null, true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (typeof switchWorkspace === "function") switchWorkspace("optimizer", mode, true);
    if (optTargetEl && targetId != null) {
      optTargetEl.value = String(targetId);
    }
    if (mode === "boss" && tier !== undefined && optBossTierEl) {
      const opt6 = optBossTierEl.querySelector?.('option[value="6"]') || Array.from(optBossTierEl.options || []).find((o) => String(o.value) === "6");
      if (opt6 && Number(tier) === 6) {
        opt6.hidden = false;
        opt6.disabled = false;
      }
      optBossTierEl.value = String(tier);
    }
    window._bossVariantSel = null;
    if (mode === "boss") renderBossPicker(true);
    renderOptimizer();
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
      jumpToOptimizerTarget("boss", bossJump.dataset.kalosOptBoss, bossJump.dataset.kalosOptTier);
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
      let cachedMeta;
      try { cachedMeta = JSON.parse(localStorage.getItem(CACHE_META_KEY)); } catch (_) {}
      applySaveText(cachedSave, cachedMeta, true, false);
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
    switchGemsSub,
    applyHashRoute,
    renderOptimizer,
    renderOverviewDailyCockpit,
    renderBossScanPanel,
    startBossBatchScan,
    cancelBossBatchScan,
    renderGemRankUp,
    renderPriority2D,
    renderTastePrioritySection,
    renderDexPlanner,
    renderSysDetail,
    buildSearchMatches,
    hashAliases,
    CANONICAL_CAVE_IDS,
    getState: () => ({
      activeOptMode,
      activeSysId,
      bossIncludeBusy,
      activeGemRankTab,
      activeGemBatchFilter,
      activeGemSceneFilter,
      activeGemTypeFilter,
      openGemDrillKey,
      activeP2dView,
      activeP2dBossTier,
      activeP2dBossKind,
      activeP2dScenario,
      activeP2dPool,
      activeP2dShowMode,
      activeTastePool,
      activeTasteBatch,
      tasteOnlyUnmaxed,
      caveBatchSquadMode,
      caveBatchObjective,
      caveBatchAllowedThemes,
      caveBatchAllowDupThemes,
      caveBatchExcludeUsedToday,
      caveBatchLootView,
      caveLivePreviewNext,
      caveLiveInspectBay,
      caveLiveLootView,
      caveCustomTheme,
      caveCustomSource,
      caveCustomRuns,
      caveCustomCompareOpt,
      caveCustomSlots,
      importedSave
    })
  };

  if (window.opener) {
    try {
      window.opener.postMessage({ type: "pokecatch-guide-ready" }, "*");
    } catch (_) {}
  }
})();

