(function () {
  const data = window.POKECATCH_GUIDE_DATA;
  if (!data) return;

  // 1. Main Story Region Switcher
  const regionTabsEl = document.getElementById("region-tabs");
  const regionDetailEl = document.getElementById("region-detail");
  let activeRegionId = data.regions[0].id;

  function renderRegionTabs() {
    regionTabsEl.innerHTML = data.regions
      .map(
        (region) => `
        <button
          type="button"
          class="tab-btn ${region.id === activeRegionId ? "is-active" : ""}"
          data-region-id="${region.id}"
        >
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
      </div>
    `;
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

  // 2. Cave Theme Switcher & Search
  const caveTabsEl = document.getElementById("cave-tabs");
  const caveDetailEl = document.getElementById("cave-detail");
  const caveSearchEl = document.getElementById("cave-search");
  let activeCaveId = data.caveThemes[0].id;
  let caveFilterText = "";

  function renderCaveTabs() {
    caveTabsEl.innerHTML = data.caveThemes
      .map(
        (theme) => `
        <button
          type="button"
          class="tab-btn ${theme.id === activeCaveId ? "is-active" : ""}"
          data-cave-id="${theme.id}"
        >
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
          .map(
            (item) => `
            <li class="rank-row ${item.rank <= 3 ? "is-top" : ""}">
              <span class="rank-left">
                <span class="rank-num">${item.rank}</span>
                <span>${item.name}</span>
              </span>
              <span class="rank-floor">${item.floor}</span>
            </li>`
          )
          .join("")}
      </ol>
    `;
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
        <strong>地下探险机制提示：</strong>
        主题只改变野生对手的属性，HP 延续至下一层，每 10 层出现一名强度翻倍的守卫。派遣与主题同属性的宝可梦没有能力加成，优先选择能克制对手且站场耐久高的宝可梦（数据基于 v0.5.06，阶段 0 无宝石单组 3 只同种 Lv.100 模拟平均层数）。
      </div>
    `;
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

  // 3. Gem Upgrade Tiers & Type Highlights
  const gemTiersEl = document.getElementById("gem-tiers");
  const gemHighlightsEl = document.getElementById("gem-highlights");

  gemTiersEl.innerHTML = data.gemTiers
    .map(
      (tier) => `
      <div class="tier-card">
        <h3>${tier.title}</h3>
        <p>${tier.desc}</p>
      </div>`
    )
    .join("");

  gemHighlightsEl.innerHTML = data.gemTypeHighlights
    .map(
      (item) => `
      <div class="type-card">
        <div class="type-card-head">
          <span>${item.type}</span>
          <span class="tag tag-gold">S 档优选</span>
        </div>
        <div class="type-card-body">${item.picks}</div>
      </div>`
    )
    .join("");

  // 4. Legendary Boss Table & Search
  const bossBodyEl = document.getElementById("boss-table-body");
  const bossSearchEl = document.getElementById("boss-search");
  const bossCountEl = document.getElementById("boss-count");

  function renderBossTable(query) {
    const q = query.trim().toLowerCase();
    const rows = data.legendaries.filter((row) => {
      if (!q) return true;
      return (
        row.boss.toLowerCase().includes(q) ||
        row.team.some((member) => member.toLowerCase().includes(q))
      );
    });

    bossCountEl.textContent = `共 ${rows.length} / ${data.legendaries.length} 组`;

    if (!rows.length) {
      bossBodyEl.innerHTML = `
        <tr>
          <td colspan="3" class="empty-state">未找到包含“${query}”的神兽或阵容宝可梦</td>
        </tr>`;
      return;
    }

    bossBodyEl.innerHTML = rows
      .map(
        (row) => `
        <tr>
          <td class="boss-id">#${String(row.id).padStart(2, "0")}</td>
          <td class="boss-name">${row.boss}</td>
          <td>
            <div class="lineup-cell">
              ${row.team
                .map((member) => {
                  const matched = q && member.toLowerCase().includes(q);
                  return `<span class="lineup-badge ${matched ? "is-match" : ""}">${member}</span>`;
                })
                .join("")}
            </div>
          </td>
        </tr>`
      )
      .join("");
  }

  bossSearchEl.addEventListener("input", (e) => {
    renderBossTable(e.target.value);
  });

  renderBossTable("");

  // 5. Image Lightbox with Zoom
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
    if (e.key === "Escape" && !lightboxEl.hidden) {
      closeLightbox();
    }
  });
})();
