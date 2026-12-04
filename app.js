(function () {
  const data = window.POKECATCH_GUIDE_DATA;
  if (!data) return;

  let importedSave = null;

  function getMonName(id) {
    if (data.pokemonNames[id]) return data.pokemonNames[id];
    const baseId = id > 1000 ? Math.floor(id / 100) : id;
    if (data.pokemonNames[baseId]) return `${data.pokemonNames[baseId]}(形态)`;
    return `#${id}`;
  }

  // =========================================================
  // 1. Client-side Save Sync & Importer (100% Local, Zero Upload)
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
    alert("请不要直接点击这里——请把这个蓝色按钮【拖动到浏览器顶部的书签栏】，然后在游戏页面点击该书签即可一键同步！");
  });
  bookmarkletCopyEl.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(bookmarkletCode);
      bookmarkletCopyEl.textContent = "已复制书签代码";
      setTimeout(() => (bookmarkletCopyEl.textContent = "复制书签代码"), 2000);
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

  function buildSaveState(saveObj, meta) {
    const ownedById = new Map();
    for (const m of saveObj.mons || []) {
      const prev = ownedById.get(m.id) || { maxLevel: 0, hasShiny: false, maxRank: 0, count: 0 };
      ownedById.set(m.id, {
        maxLevel: Math.max(prev.maxLevel, m.level || 0),
        hasShiny: prev.hasShiny || Boolean(m.shiny),
        maxRank: Math.max(prev.maxRank, m.ek || 0),
        count: prev.count + 1
      });
    }

    const monsByUid = new Map((saveObj.mons || []).map((m) => [m.uid, m]));
    const teamMons = (saveObj.team || []).map((uid) => monsByUid.get(uid)).filter(Boolean);
    const dexOwnedSet = new Set(Object.keys(saveObj.dex || {}).map((k) => Number(k)));
    const lv100Count = (saveObj.mons || []).filter((m) => (m.level || 0) >= 100).length;

    return {
      trainerName: `${saveObj.trainer?.name || "训练师"}#${saveObj.trainer?.tag || "0000"}`,
      playHours: ((saveObj.stats?.playMs || 0) / 3600000).toFixed(1),
      money: Number(saveObj.money || 0).toLocaleString("zh-CN"),
      dexCount: dexOwnedSet.size,
      seenCount: Object.keys(saveObj.seen || {}).length,
      shinyCount: (saveObj.mons || []).filter((m) => m.shiny).length,
      totalMons: (saveObj.mons || []).length,
      lv100Count,
      badgesCount: Object.keys(saveObj.badgeShine || {}).length,
      chapter: saveObj.adv?.chapter || "-",
      currentFoeId: saveObj.adv?.zone?.foe || null,
      towerBest: saveObj.tower?.top || saveObj.tower?.best?.floor || 0,
      towerBp: saveObj.tower?.bp || 0,
      underBest: saveObj.under?.best || 0,
      underGems: saveObj.under?.gems || {},
      underPlates: Object.keys(saveObj.under?.plates || {}),
      teamMons,
      ownedById,
      dexOwnedSet,
      syncMeta: meta || { source: "file", at: new Date().toISOString() }
    };
  }

  function formatSyncSource(src) {
    if (src === "bookmarklet") return "一键书签同步";
    if (src === "userscript") return "油猴脚本自动同步";
    return "本地 JSON 导入";
  }

  function renderSaveSummary() {
    if (!importedSave) {
      summaryEl.hidden = true;
      summaryEl.innerHTML = "";
      clearBtnEl.hidden = true;
      gemInventoryEl.hidden = true;
      gemInventoryEl.innerHTML = "";
      return;
    }

    clearBtnEl.hidden = false;
    summaryEl.hidden = false;
    const foeText = importedSave.currentFoeId ? `${getMonName(importedSave.currentFoeId)} (#${importedSave.currentFoeId})` : "主线推进中";
    const syncTime = importedSave.syncMeta?.at
      ? new Date(importedSave.syncMeta.at).toLocaleString("zh-CN", { hour12: false })
      : "刚刚";

    summaryEl.innerHTML = `
      <div class="sync-status-bar">
        <span><span class="tag tag-teal">${formatSyncSource(importedSave.syncMeta?.source)}</span> 已同步最新进度（自动缓存在本页浏览器中）</span>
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
      <div class="subhead">当前出战队伍（已自动联动下方攻略榜单）</div>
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
        已根据你的存档自动标注：<strong>地下洞窟榜单</strong>、<strong>高种族值梯队表</strong> 与 <strong>26 组神兽挑战阵容就绪度</strong>（点击下方神兽板块可“只看未捕获神兽”）。
      </div>
    `;

    // Gem Inventory Preview in Section 5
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

  function applySaveText(text, meta, rerenderLists) {
    const saveObj = extractGameSave(text);
    const sanitizedJson = JSON.stringify(saveObj);
    const sig = `${sanitizedJson.length}:${sanitizedJson.slice(0, 64)}:${sanitizedJson.slice(-64)}`;
    if (sig === lastAppliedSig && importedSave) return;
    lastAppliedSig = sig;

    const finalMeta = { source: meta?.source || "file", at: meta?.at || new Date().toISOString() };
    importedSave = buildSaveState(saveObj, finalMeta);

    try {
      localStorage.setItem(CACHE_SAVE_KEY, sanitizedJson);
      localStorage.setItem(CACHE_META_KEY, JSON.stringify(finalMeta));
    } catch (_) {}

    renderSaveSummary();
    if (rerenderLists) {
      renderCaveDetail();
      renderStatsTable();
      renderOptimizer();
      renderGemRankUp();
      renderBossTable();
    }
  }

  function handleSaveFile(file) {
    if (!file) return;
    errorEl.hidden = true;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        applySaveText(String(reader.result), { source: "file" }, true);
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
    errorEl.hidden = true;
    try {
      localStorage.removeItem(CACHE_SAVE_KEY);
      localStorage.removeItem(CACHE_META_KEY);
    } catch (_) {}
    renderSaveSummary();
    renderCaveDetail();
    renderStatsTable();
    renderOptimizer();
    renderGemRankUp();
    renderBossTable();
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
      applySaveText(e.data.saveJson, { source: e.data.source || "bookmarklet", at: e.data.syncedAt }, true);
      if (e.source && typeof e.source.postMessage === "function") {
        e.source.postMessage({ type: "pokecatch-guide-ack" }, "*");
      }
    } catch (err) {
      errorEl.hidden = false;
      errorEl.textContent = `同步失败：${err.message || "数据格式无效"}`;
    }
  });

  // =========================================================
  // 2. Type Chart & Dual-Type Effectiveness Calculator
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
      if (groups[mult]) groups[mult].push(atk.name);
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
          ? list.map((n) => `<span class="type-pill">${n}</span>`).join(" ")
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
    const headers = data.types.map((t) => `<th title="防御方：${t.name}">${t.name}</th>`).join("");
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
  // 3. Base Stats Tier Table (Search + Tier Filter + Sort)
  // =========================================================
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

  // 3b. Interactive Stat & Damage Calculator
  const dcIds = ["dc-atk-base", "dc-atk-lv", "dc-hp-base", "dc-power", "dc-def-base", "dc-def-lv", "dc-rank", "dc-taste", "dc-eff", "dc-shiny", "dc-stab", "dc-night", "dc-leg-zone"];
  const dcOutputEl = document.getElementById("dc-output");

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

    // Verified HP formula: floor((floor(2*HP*L/100)+L+10) * (1 + 1.5*L/100) * (legZone ? 1 : 1.1) * shiny * rank)
    const hpStd = Math.floor((2 * hpBase * atkLv) / 100) + atkLv + 10;
    const hpZoneMult = isLegZone ? 1.0 : 1.1;
    const calcHp = Math.floor(hpStd * (1 + (1.5 * atkLv) / 100) * hpZoneMult * shinyMult * rankMult);

    // Verified Atk / Def formula: floor(2*Base*L/100)+5
    const baseAtkStat = Math.floor((2 * atkBase * atkLv) / 100) + 5;
    const effAtkStat = Math.round(baseAtkStat * shinyMult * rankMult * taste);
    const defStat = Math.floor((2 * defBase * defLv) / 100) + 5;

    // Verified Damage formula: (floor(2*L/5+2) * Power * Atk / Def / 50 + 2) * STAB * Eff * (1 + 0.1*(La-Ld)) * Night * Rand
    const lvFactor = Math.floor((2 * atkLv) / 5 + 2);
    const baseDmg = (lvFactor * power * (effAtkStat / defStat)) / 50 + 2;
    const stabMult = isStab ? 1.5 : 1.0;
    const lvDiffMult = Math.max(0.2, 1 + 0.1 * (atkLv - defLv));
    const nightMult = isNight ? 1.1 : 1.0;
    const maxDmg = Math.round(baseDmg * stabMult * eff * lvDiffMult * nightMult);
    const minDmg = Math.round(maxDmg * 0.82);

    dcOutputEl.innerHTML = `
      <div>
        <div class="kpi-label">预估单发伤害范围（随机浮动 ~0.82–1.00）</div>
        <div class="dmg-big">${minDmg} ～ ${maxDmg}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">攻方实机面板（估算）</div>
        <div class="kpi-val">HP ${calcHp} ｜ 攻端 ${effAtkStat}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">守方基础防御 / 等级压制倍率</div>
        <div class="kpi-val">防端 ${defStat} ｜ 等级倍率 ×${lvDiffMult.toFixed(2)}</div>
      </div>
      <p class="dropzone-sub">说明：总乘区 = STAB(×${stabMult}) × 克制(×${eff}) × 等级差(×${lvDiffMult.toFixed(2)})${isNight ? " × 夜晚(×1.1)" : ""}；若攻方烧伤/中毒则相应端再 -25%。</p>
    `;
  }

  for (const id of dcIds) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", renderDamageCalculator);
    if (el) el.addEventListener("change", renderDamageCalculator);
  }
  renderDamageCalculator();

  // 3c. Formula-Driven Optimal Team Solver (Boss 6-Mon & Underground 3-Mon)
  const optModeTabsEl = document.getElementById("opt-mode-tabs");
  const optTargetEl = document.getElementById("opt-target");
  const optPoolEl = document.getElementById("opt-pool");
  const optNightEl = document.getElementById("opt-night");
  const optSummaryEl = document.getElementById("opt-summary");
  const optBestTeamEl = document.getElementById("opt-best-team");
  const optTableHeadEl = document.getElementById("opt-table-head");
  const optTableBodyEl = document.getElementById("opt-table-body");

  const typeNameMap = Object.fromEntries(data.types.map((t) => [t.id, t.name]));
  const caveThemeTargets = [
    { id: "flooded", name: "水淹 Flooded (敌方: 水/草/电)", enemyTypes: ["water", "grass", "electric"] },
    { id: "volcanic", name: "火山 Volcanic (敌方: 火/岩/地)", enemyTypes: ["fire", "rock", "ground"] },
    { id: "crystal", name: "水晶 Crystal (敌方: 冰/超/钢)", enemyTypes: ["ice", "psychic", "steel"] },
    { id: "shadowy", name: "幽暗 Shadowy (敌方: 幽/恶/毒)", enemyTypes: ["ghost", "dark", "poison"] },
    { id: "ancient", name: "古迹 Ancient (敌方: 龙/格斗)", enemyTypes: ["dragon", "fighting"] },
    { id: "tunnels", name: "隧道 Tunnels (敌方: 一般/虫/飞)", enemyTypes: ["normal", "bug", "flying"] }
  ];

  let activeOptMode = "boss";

  function typeMultVs(atkType, defTypes) {
    return defTypes.reduce((acc, dt) => acc * getMult(atkType, dt), 1);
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
    return {
      dmg: base * stab * eff * lvMult * nightMult * 0.91,
      eff,
      stab
    };
  }

  function populateOptTargets() {
    if (activeOptMode === "boss") {
      optTargetEl.innerHTML = data.bossProfiles
        .map((b) => `<option value="${b.id}">${b.name}</option>`)
        .join("");
    } else {
      optTargetEl.innerHTML = caveThemeTargets
        .map((c) => `<option value="${c.id}">${c.name}</option>`)
        .join("");
    }
  }

  function getCandidateRoster(poolMode) {
    const seenNames = new Set();
    const list = [];
    for (const mon of data.optimizerRoster) {
      if (poolMode === "nonleg" && mon.tier === "传说") continue;
      if (poolMode === "save") {
        if (!importedSave) continue;
        const info = importedSave.ownedById.get(mon.id);
        if (!info) continue;
        const key = `${mon.id}:${mon.name}`;
        if (seenNames.has(key)) continue;
        seenNames.add(key);
        list.push({ ...mon, level: info.maxLevel, shiny: info.hasShiny, rank: 0, fromSave: true });
      } else {
        list.push({ ...mon, level: 100, shiny: false, rank: 0, fromSave: false });
      }
    }
    return list;
  }

  function renderOptimizer() {
    const poolMode = optPoolEl.value;
    const night = optNightEl.checked;

    if (poolMode === "save" && !importedSave) {
      optSummaryEl.innerHTML = "尚未同步或导入存档——请先在顶部同步存档，或切换回「全图鉴理论最优 / 排除传说」。";
      optBestTeamEl.innerHTML = "";
      optTableHeadEl.innerHTML = "";
      optTableBodyEl.innerHTML = "";
      return;
    }

    const candidates = getCandidateRoster(poolMode);

    if (activeOptMode === "boss") {
      const bossId = Number(optTargetEl.value);
      const boss = data.bossProfiles.find((b) => b.id === bossId) || data.bossProfiles[0];
      const bossStats = calcFullStats(boss.base, 100, false, 0, true);

      const scored = candidates.map((mon) => {
        const stA = calcFullStats(mon.base, mon.level, mon.shiny, mon.rank, true);
        let bestMove = { dmg: 0, eff: 1, stab: 1, label: "-", type: "" };
        for (const [mt, cat, p, label] of mon.moves) {
          const atkS = cat === "atk" ? stA[1] : stA[3];
          const defS = cat === "atk" ? bossStats[2] : bossStats[4];
          const r = calcExpectedHit(mon.level, atkS, p, mon.types, mt, 100, defS, boss.types, night);
          if (r.dmg > bestMove.dmg) bestMove = { ...r, label, type: mt };
        }
        let bossBestDmg = 1;
        for (const [mt, cat, p] of boss.moves) {
          const atkS = cat === "atk" ? bossStats[1] : bossStats[3];
          const defS = cat === "atk" ? stA[2] : stA[4];
          const r = calcExpectedHit(100, atkS, p, boss.types, mt, mon.level, defS, mon.types, night);
          if (r.dmg > bossBestDmg) bossBestDmg = r.dmg;
        }
        const survTurns = stA[0] / Math.max(1, bossBestDmg);
        const effTurns = Math.max(0.5, survTurns + (stA[5] >= bossStats[5] ? 0.5 : -0.25));
        const totalDmg = bestMove.dmg * effTurns;
        return {
          mon,
          totalDmg: Math.round(totalDmg),
          hit: Math.round(bestMove.dmg),
          taken: Math.round(bossBestDmg),
          survTurns: survTurns.toFixed(1),
          moveLabel: bestMove.label,
          eff: bestMove.eff
        };
      });

      scored.sort((a, b) => b.totalDmg - a.totalDmg);
      const top6 = scored.slice(0, 6);
      const totalTeamDmg = top6.reduce((acc, x) => acc + x.totalDmg, 0);

      optSummaryEl.innerHTML = `
        目标 <strong>${boss.name}</strong>（神兽区 Lv.100 无 +10% HP 规则）：以下 6 人队按「倒下前理论总输出 = 单发均值 × 生存回合」实时算出，6 宠合计理论输出约 <strong>${totalTeamDmg.toLocaleString("zh-CN")}</strong>。
      `;
      optBestTeamEl.innerHTML = top6
        .map(
          (item, i) => `
          <div class="poke-chip">
            <span class="tag tag-red">#${i + 1}</span>
            <span>${item.mon.name}${item.mon.shiny ? "★" : ""}</span>
            <span class="tag tag-cobalt">${item.mon.fromSave ? `Lv.${item.mon.level}` : item.mon.tier}</span>
          </div>`
        )
        .join("");

      optTableHeadEl.innerHTML = `
        <th>排名</th>
        <th>宝可梦</th>
        <th>最佳招式 / 倍率</th>
        <th>单发期望伤害</th>
        <th>每回合承伤</th>
        <th>生存回合</th>
        <th>倒下前总输出</th>
      `;
      optTableBodyEl.innerHTML = scored
        .slice(0, 12)
        .map(
          (item, idx) => `
          <tr>
            <td class="boss-id">#${idx + 1}</td>
            <td class="boss-name">${item.mon.name}${item.mon.shiny ? " ★" : ""} <span class="tag tag-muted">${item.mon.fromSave ? `Lv.${item.mon.level}` : item.mon.tier}</span></td>
            <td>${item.moveLabel} <span class="tag ${item.eff >= 2 ? "tag-teal" : "tag-muted"}">×${item.eff}</span></td>
            <td><strong>${item.hit}</strong></td>
            <td>${item.taken}</td>
            <td>${item.survTurns} 回合</td>
            <td><span class="tag ${idx < 6 ? "tag-gold" : "tag-cobalt"}">${item.totalDmg.toLocaleString("zh-CN")}</span></td>
          </tr>`
        )
        .join("");
    } else {
      // Underground 3-mon endurance solver
      const theme = caveThemeTargets.find((c) => c.id === optTargetEl.value) || caveThemeTargets[0];
      const foeBase = [95, 95, 95, 95, 95, 85];
      const foeStats = calcFullStats(foeBase, 100, false, 0, false);

      const scored = candidates.map((mon) => {
        const stA = calcFullStats(mon.base, mon.level, mon.shiny, mon.rank, false);
        let avgLossPct = 0;
        let avgHit = 0;
        let maxEff = 0;
        let bestMoveName = mon.moves[0][3];

        for (const ft of theme.enemyTypes) {
          let bestA = { dmg: 1, eff: 1, label: mon.moves[0][3] };
          for (const [mt, cat, p, label] of mon.moves) {
            const atkS = cat === "atk" ? stA[1] : stA[3];
            const defS = cat === "atk" ? foeStats[2] : foeStats[4];
            const r = calcExpectedHit(mon.level, atkS, p, mon.types, mt, 100, defS, [ft], false);
            if (r.dmg > bestA.dmg) bestA = { ...r, label };
          }
          const foeDmgPhys = calcExpectedHit(100, foeStats[1], 85, [ft], ft, mon.level, stA[2], mon.types, false).dmg;
          const foeDmgSpec = calcExpectedHit(100, foeStats[3], 85, [ft], ft, mon.level, stA[4], mon.types, false).dmg;
          const foeAvgDmg = (foeDmgPhys + foeDmgSpec) / 2;

          const turnsToKill = Math.ceil(foeStats[0] / Math.max(1, bestA.dmg));
          const hitsTaken = Math.max(0.25, turnsToKill - (stA[5] >= foeStats[5] ? 1 : 0));
          const hpLoss = hitsTaken * foeAvgDmg;
          avgLossPct += hpLoss / stA[0];
          avgHit += bestA.dmg;
          if (bestA.eff > maxEff) {
            maxEff = bestA.eff;
            bestMoveName = bestA.label;
          }
        }

        avgLossPct /= theme.enemyTypes.length;
        avgHit /= theme.enemyTypes.length;
        // Estimated endurance index (higher = clears deeper floors under HP carryover)
        const enduranceIndex = Math.round(100 / Math.max(0.04, avgLossPct));

        return {
          mon,
          enduranceIndex,
          avgHit: Math.round(avgHit),
          lossPct: (avgLossPct * 100).toFixed(1),
          hp: stA[0],
          bestMoveName,
          maxEff
        };
      });

      scored.sort((a, b) => b.enduranceIndex - a.enduranceIndex);
      const top3 = scored.slice(0, 3);

      optSummaryEl.innerHTML = `
        地下主题 <strong>${theme.name}</strong>（HP 延续至下一层 + 每层敌方成长）：以下 3 人队按「单层平均掉血比例」由低到高演算，兼具高爆发秒杀与低承伤站场。
      `;
      optBestTeamEl.innerHTML = top3
        .map(
          (item, i) => `
          <div class="poke-chip">
            <span class="tag tag-teal">主力 #${i + 1}</span>
            <span>${item.mon.name}${item.mon.shiny ? "★" : ""}</span>
            <span class="tag tag-cobalt">${item.mon.fromSave ? `Lv.${item.mon.level}` : item.mon.tier}</span>
          </div>`
        )
        .join("");

      optTableHeadEl.innerHTML = `
        <th>排名</th>
        <th>宝可梦</th>
        <th>属性</th>
        <th>面板 HP</th>
        <th>对主题均伤</th>
        <th>单层均掉血</th>
        <th>连战续航指数</th>
      `;
      optTableBodyEl.innerHTML = scored
        .slice(0, 12)
        .map(
          (item, idx) => `
          <tr>
            <td class="boss-id">#${idx + 1}</td>
            <td class="boss-name">${item.mon.name}${item.mon.shiny ? " ★" : ""} <span class="tag tag-muted">${item.mon.fromSave ? `Lv.${item.mon.level}` : item.mon.tier}</span></td>
            <td>${item.mon.types.map((t) => typeNameMap[t] || t).join(" / ")}</td>
            <td>${item.hp}</td>
            <td><strong>${item.avgHit}</strong></td>
            <td>${item.lossPct}%</td>
            <td><span class="tag ${idx < 3 ? "tag-gold" : "tag-cobalt"}">${item.enduranceIndex}</span></td>
          </tr>`
        )
        .join("");
    }
  }

  optModeTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-opt-mode]");
    if (!btn) return;
    activeOptMode = btn.dataset.optMode;
    for (const b of optModeTabsEl.querySelectorAll("[data-opt-mode]")) {
      b.classList.toggle("is-active", b.dataset.optMode === activeOptMode);
    }
    populateOptTargets();
    renderOptimizer();
  });
  optTargetEl.addEventListener("change", renderOptimizer);
  optPoolEl.addEventListener("change", renderOptimizer);
  optNightEl.addEventListener("change", renderOptimizer);

  populateOptTargets();
  renderOptimizer();

  // =========================================================
  // 4. Main Story Region Switcher
  // =========================================================
  const regionTabsEl = document.getElementById("region-tabs");
  const regionDetailEl = document.getElementById("region-detail");
  let activeRegionId = data.regions[0].id;

  function renderRegionTabs() {
    regionTabsEl.innerHTML = data.regions
      .map(
        (region) => `
        <button type="button" class="tab-btn ${region.id === activeRegionId ? "is-active" : ""}" data-region-id="${region.id}">
          ${region.name} (${region.en})
        </button>`
      )
      .join("");
  }

  function renderRegionDetail() {
    const region = data.regions.find((r) => r.id === activeRegionId) || data.regions[0];
    regionDetailEl.innerHTML = `
      <p class="region-summary">${region.note}</p>
      <div class="subhead">道馆推进顺序与属性对策</div>
      <div class="gym-grid">
        ${region.gyms
          .map(
            (g) => `
            <div class="gym-card">
              <div class="gym-name">${g.title}</div>
              <div class="gym-meta">主属性：${g.focus}</div>
              <div class="gym-meta">建议：${g.tip}</div>
            </div>`
          )
          .join("")}
      </div>
      <div class="subhead">本地区推荐培养阵容（主力与核心胚子）</div>
      <div class="team-chips">
        ${region.team
          .map(
            (p) => `
            <div class="poke-chip">
              <span>${p.name}</span>
              <span class="tag tag-cobalt">${p.role}</span>
            </div>`
          )
          .join("")}
      </div>`;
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

  // =========================================================
  // 5. Cave Theme Switcher & Save-Aware List
  // =========================================================
  const caveTabsEl = document.getElementById("cave-tabs");
  const caveDetailEl = document.getElementById("cave-detail");
  const caveSearchEl = document.getElementById("cave-search");
  let activeCaveId = data.caveThemes[0].id;
  let caveFilterText = "";

  function renderCaveTabs() {
    caveTabsEl.innerHTML = data.caveThemes
      .map(
        (theme) => `
        <button type="button" class="tab-btn ${theme.id === activeCaveId ? "is-active" : ""}" data-cave-id="${theme.id}">
          ${theme.name} (${theme.en})
        </button>`
      )
      .join("");
  }

  function renderCaveList(items, query) {
    const filtered = items
      .map((item, idx) => ({ ...item, rank: idx + 1 }))
      .filter((item) => !query || item.name.toLowerCase().includes(query));

    if (!filtered.length) {
      return `<div class="empty-state">当前主题下未匹配到“${query}”</div>`;
    }

    return `
      <ol class="rank-list">
        ${filtered
          .map((item) => {
            let ownTag = "";
            if (importedSave) {
              const info = importedSave.ownedById.get(item.id);
              ownTag = info
                ? `<span class="tag tag-teal">Lv.${info.maxLevel}${info.hasShiny ? "★" : ""}</span>`
                : `<span class="tag tag-muted">缺</span>`;
            }
            return `
              <li class="rank-row ${item.rank <= 3 ? "is-top" : ""}">
                <span class="rank-left">
                  <span class="rank-num">${item.rank}</span>
                  <span>${item.name}</span>
                  ${ownTag}
                </span>
                <span class="rank-floor">${item.floor}</span>
              </li>`;
          })
          .join("")}
      </ol>`;
  }

  function renderCaveDetail() {
    const theme = data.caveThemes.find((t) => t.id === activeCaveId) || data.caveThemes[0];
    const query = caveFilterText.trim().toLowerCase();

    caveDetailEl.innerHTML = `
      <div class="cave-meta-bar">
        <span class="tag tag-teal">主题：${theme.name} ${theme.en}</span>
        ${theme.enemyTypes.map((t) => `<span class="tag tag-cobalt">敌方属性：${t}</span>`).join("")}
      </div>
      <div class="rank-columns">
        <div class="rank-box">
          <h3>综合榜 · 前 8 名</h3>
          ${renderCaveList(theme.overall, query)}
        </div>
        <div class="rank-box">
          <h3>排除传说及幻之宝可梦 · 前 8 名</h3>
          ${renderCaveList(theme.nonLegendary, query)}
        </div>
      </div>
      <div class="cave-rules">
        <strong>v0.5.21 地下探险实操规则：</strong>
        每日 8 次派遣（每只每天限 1 次），每支 3 宠编队，每 10 层遇到 1 名强度翻倍守卫，最高 500 层（支持跳层起跳，150 层起跳掉落倍率 ×1.3）。图鉴提示“派遣与主题同属性宝可梦无能力加成，应优先克制对手且耐打的宝可梦”；3 颗同级宝石可合成为更高 1 级。
      </div>`;
  }

  caveTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cave-id]");
    if (!btn) return;
    activeCaveId = btn.dataset.caveId;
    renderCaveTabs();
    renderCaveDetail();
  });
  caveSearchEl.addEventListener("input", (e) => {
    caveFilterText = e.target.value;
    renderCaveDetail();
  });
  renderCaveTabs();
  renderCaveDetail();

  // =========================================================
  // 6. General Cross-Mode Rank-Up Priority & 3-Mode Gem Charts
  // =========================================================
  const gemRankTabsEl = document.getElementById("gem-rankup-tabs");
  const gemRankContentEl = document.getElementById("gem-rankup-content");
  const gemModeTabsEl = document.getElementById("gem-mode-tabs");
  const gemFigTitleEl = document.getElementById("gem-fig-title");
  const gemFigZoomEl = document.getElementById("gem-fig-zoom");
  const gemFigFrameEl = document.getElementById("gem-fig-frame");
  const gemFigImgEl = document.getElementById("gem-fig-img");
  const gemFigCaptionEl = document.getElementById("gem-fig-caption");

  const gemRankCategories = [
    { id: "rare", label: "常规 / 准神池 (首选)" },
    { id: "legendary", label: "传说 / 幻之池 (T0)" },
    { id: "common", label: "平民 / 常见池 (低成本)" },
    { id: "byType", label: "18 属性宝石分配速查" }
  ];
  let activeGemRankTab = "rare";
  let activeGemModeId = data.gemModeImages[0].id;

  function renderGemRankTabs() {
    gemRankTabsEl.innerHTML = gemRankCategories
      .map(
        (c) => `
        <button type="button" class="tab-btn ${c.id === activeGemRankTab ? "is-active" : ""}" data-gem-rank-tab="${c.id}">
          ${c.label}
        </button>`
      )
      .join("");
  }

  function renderGemRankUp() {
    if (activeGemRankTab === "byType") {
      gemRankContentEl.innerHTML = `
        <p class="region-summary">按<strong>宝石颜色</strong>查最值得喂给谁：传说宝石、稀有宝石、普通宝石分池独立，不会互相冲突；双属性宝可梦自 v0.5.21 起可混搭两系宝石逐颗升阶。</p>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>宝石属性</th>
                <th>传说池首选</th>
                <th>常规 / 准神池首选</th>
                <th>平民 / 常见池首选</th>
              </tr>
            </thead>
            <tbody>
              ${data.generalRankUp.byType
                .map(
                  (row) => `
                  <tr>
                    <td class="boss-name">${row.type}</td>
                    <td>${row.leg}</td>
                    <td><strong>${row.rare}</strong></td>
                    <td>${row.common}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
      return;
    }

    const list = data.generalRankUp[activeGemRankTab] || [];
    const introMap = {
      rare: "综合<strong>地下洞窟 + 周常神兽战 + 对战塔</strong>三榜均分：<strong>请假王（94.05）</strong>断档第一，其次为<strong>班基拉斯、烈咬陆鲨、超甲狂犀、快龙、水晶灯火灵、火神蛾、巨金怪、自爆磁怪</strong>，均在三模式稳定通吃。",
      legendary: "传说宝石稀缺，建议优先集中喂给三榜均分 90+ 的五大核心：<strong>焰白酋雷姆（97.31）</strong>、<strong>凤王（96.99）</strong>、<strong>盖欧卡（95.75）</strong>、<strong>帝牙卢卡（90.09）</strong>，再补齐捷克罗姆 / 骑拉帝纳 / 洛奇亚 / 固拉多。",
      common: "低阶普通宝石产出极快，强烈推荐优先拉满<strong>骑士蜗牛（80.45，平民池断档第一）</strong>、<strong>钻角犀兽（75.96）</strong>、<strong>坚果哑铃（74.08）</strong>与<strong>头巾混混（71.81）</strong>，性价比极高。"
    };

    gemRankContentEl.innerHTML = `
      <p class="region-summary">${introMap[activeGemRankTab] || ""}</p>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>排名</th>
              <th>宝可梦</th>
              <th>消耗宝石</th>
              <th>地下 / 神兽 / 塔</th>
              <th>三榜均分</th>
              <th>综合升阶理由</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map((item, idx) => {
                let ownTag = "";
                if (importedSave) {
                  const info = importedSave.ownedById.get(item.id);
                  ownTag = info
                    ? `<span class="tag tag-teal">Lv.${info.maxLevel}${info.hasShiny ? "★" : ""}</span>`
                    : `<span class="tag tag-muted">未有</span>`;
                }
                const scoreCls = item.avg >= 90 ? "tag-red" : item.avg >= 80 ? "tag-gold" : "tag-cobalt";
                return `
                  <tr>
                    <td class="boss-id">#${idx + 1}</td>
                    <td class="boss-name">${item.name} ${ownTag}</td>
                    <td><span class="tag tag-muted">${item.gems}</span></td>
                    <td class="stat-bar-inline">${item.ug.toFixed(1)} / ${item.boss.toFixed(1)} / ${item.tower.toFixed(1)}</td>
                    <td><span class="tag ${scoreCls}">${item.avg.toFixed(2)}</span></td>
                    <td>${item.reason}</td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>`;
  }

  function renderGemModeTabs() {
    gemModeTabsEl.innerHTML = data.gemModeImages
      .map(
        (m) => `
        <button type="button" class="tab-btn ${m.id === activeGemModeId ? "is-active" : ""}" data-gem-mode-id="${m.id}">
          ${m.label}
        </button>`
      )
      .join("");
  }

  function renderGemModeFigure() {
    const mode = data.gemModeImages.find((m) => m.id === activeGemModeId) || data.gemModeImages[0];
    gemFigTitleEl.textContent = `配图：${mode.label}`;
    gemFigZoomEl.dataset.lightboxSrc = mode.src;
    gemFigZoomEl.dataset.lightboxTitle = mode.title;
    gemFigFrameEl.dataset.lightboxSrc = mode.src;
    gemFigFrameEl.dataset.lightboxTitle = mode.title;
    gemFigImgEl.src = mode.src;
    gemFigImgEl.alt = mode.title;
    gemFigCaptionEl.textContent = mode.caption;
  }

  gemRankTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-gem-rank-tab]");
    if (!btn) return;
    activeGemRankTab = btn.dataset.gemRankTab;
    renderGemRankTabs();
    renderGemRankUp();
  });

  gemModeTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-gem-mode-id]");
    if (!btn) return;
    activeGemModeId = btn.dataset.gemModeId;
    renderGemModeTabs();
    renderGemModeFigure();
  });

  renderGemRankTabs();
  renderGemRankUp();
  renderGemModeTabs();
  renderGemModeFigure();

  // =========================================================
  // 7. Legendary Boss Table (Search + Save Uncaught Filter)
  // =========================================================
  const bossBodyEl = document.getElementById("boss-table-body");
  const bossSearchEl = document.getElementById("boss-search");
  const bossFilterEl = document.getElementById("boss-filter");
  const bossCountEl = document.getElementById("boss-count");

  function isBossCaught(row) {
    if (!importedSave) return false;
    if (row.bossId) return importedSave.dexOwnedSet.has(row.bossId);
    if (row.bossIds) return row.bossIds.every((id) => importedSave.dexOwnedSet.has(id));
    return false;
  }

  function renderBossTable() {
    const q = bossSearchEl.value.trim().toLowerCase();
    const filterMode = bossFilterEl.value;

    const rows = data.legendaries.filter((row) => {
      if (filterMode === "uncaught" && importedSave && isBossCaught(row)) return false;
      if (!q) return true;
      return (
        row.boss.toLowerCase().includes(q) ||
        row.team.some((member) => member.name.toLowerCase().includes(q))
      );
    });

    bossCountEl.textContent = `共 ${rows.length} / ${data.legendaries.length} 组`;

    if (!rows.length) {
      bossBodyEl.innerHTML = `<tr><td colspan="4" class="empty-state">未找到匹配的神兽或阵容宝可梦</td></tr>`;
      return;
    }

    bossBodyEl.innerHTML = rows
      .map((row) => {
        let statusCell = `<span class="tag tag-muted">未导入存档</span>`;
        let readyCount = 0;

        const badgesHtml = row.team
          .map((member) => {
            const matched = q && member.name.toLowerCase().includes(q);
            const info = importedSave ? importedSave.ownedById.get(member.id) : null;
            if (info) readyCount += 1;
            const cls = matched ? "is-match" : info ? "is-owned" : "";
            const lvNote = info ? ` Lv.${info.maxLevel}` : "";
            return `<span class="lineup-badge ${cls}">${member.name}${lvNote}</span>`;
          })
          .join("");

        if (importedSave) {
          const caught = isBossCaught(row);
          const caughtBadge = caught
            ? `<span class="tag tag-teal">已捕获</span>`
            : `<span class="tag tag-red">未捕获</span>`;
          const readyBadge = `<span class="tag ${readyCount >= 5 ? "tag-gold" : "tag-cobalt"}">阵容 ${readyCount}/${row.team.length}</span>`;
          statusCell = `${caughtBadge} ${readyBadge}`;
        }

        return `
          <tr>
            <td class="boss-id">#${String(row.id).padStart(2, "0")}</td>
            <td class="boss-name">${row.boss}</td>
            <td>${statusCell}</td>
            <td><div class="lineup-cell">${badgesHtml}</div></td>
          </tr>`;
      })
      .join("");
  }

  bossSearchEl.addEventListener("input", renderBossTable);
  bossFilterEl.addEventListener("change", renderBossTable);
  renderBossTable();

  // =========================================================
  // 8. Other Systems Guide Tabs
  // =========================================================
  const sysTabsEl = document.getElementById("sys-tabs");
  const sysDetailEl = document.getElementById("sys-detail");
  let activeSysId = data.otherSystems[0].id;

  function renderSysTabs() {
    sysTabsEl.innerHTML = data.otherSystems
      .map(
        (s) => `
        <button type="button" class="tab-btn ${s.id === activeSysId ? "is-active" : ""}" data-sys-id="${s.id}">
          ${s.name}
        </button>`
      )
      .join("");
  }

  function renderSysDetail() {
    const sys = data.otherSystems.find((s) => s.id === activeSysId) || data.otherSystems[0];
    sysDetailEl.innerHTML = `
      <div class="sys-cards">
        ${sys.cards
          .map(
            (card) => `
            <article class="sys-card">
              <h3>${card.title}</h3>
              <ul>
                ${card.bullets.map((b) => `<li>${b}</li>`).join("")}
              </ul>
            </article>`
          )
          .join("")}
      </div>`;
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

  // =========================================================
  // 9. Image Lightbox with Zoom
  // =========================================================
  const lightboxEl = document.getElementById("lightbox");
  const lightboxImgEl = document.getElementById("lightbox-img");
  const lightboxTitleEl = document.getElementById("lightbox-title");
  const zoomLabelEl = document.getElementById("lightbox-zoom-label");
  let zoomWidth = 980;

  function applyZoom() {
    lightboxImgEl.style.width = `${zoomWidth}px`;
    const pct = Math.round((zoomWidth / 980) * 100);
    zoomLabelEl.textContent = `${pct}%`;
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
    const trigger = e.target.closest("[data-lightbox-src]");
    if (trigger) {
      openLightbox(trigger.dataset.lightboxSrc, trigger.dataset.lightboxTitle || "攻略原图");
    }
  });
  document.getElementById("lightbox-zoom-in").addEventListener("click", () => {
    zoomWidth = Math.min(2200, zoomWidth + 240);
    applyZoom();
  });
  document.getElementById("lightbox-zoom-out").addEventListener("click", () => {
    zoomWidth = Math.max(420, zoomWidth - 200);
    applyZoom();
  });
  document.getElementById("lightbox-zoom-reset").addEventListener("click", () => {
    zoomWidth = Math.min(980, window.innerWidth - 48);
    applyZoom();
  });
  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  lightboxEl.addEventListener("click", (e) => {
    if (e.target === lightboxEl || e.target.id === "lightbox-stage") {
      closeLightbox();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightboxEl.hidden) closeLightbox();
  });

  // Restore last synced save from local cache and signal opener for bookmarklet handshake
  try {
    const cachedSave = localStorage.getItem(CACHE_SAVE_KEY);
    if (cachedSave) {
      const cachedMetaRaw = localStorage.getItem(CACHE_META_KEY);
      const cachedMeta = cachedMetaRaw ? JSON.parse(cachedMetaRaw) : { source: "file" };
      applySaveText(cachedSave, cachedMeta, true);
    }
  } catch (_) {}

  if (window.opener) {
    try {
      window.opener.postMessage({ type: "pokecatch-guide-ready" }, "*");
    } catch (_) {}
  }
})();

