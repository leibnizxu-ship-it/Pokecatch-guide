/* Mega-Dex Addon — User-Selectable Phase 2 & Phase 3 UI Tab ('megadex')
 * Isolated namespace: ui.actions['md-*'] and data-md="*" attributes ONLY.
 * ZERO collision with data-set / data-pilot / data-plan.
 * 100% inert when mode === 'off' (zero planner/watcher work, zero storage writes).
 */
(function (root) {
  'use strict';
  const P = root.PCC = root.PCC || {};
  const { ui, html: H } = P;
  const esc = P.util?.esc || ((v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const arr = P.util?.arr || ((x) => (Array.isArray(x) ? x : []));

  const getState = () => P.mdAddon && P.mdAddon.state;
  const getExec = () => P.mdAddon && P.mdAddon.exec;
  const save = () => P.app?.save || (P.save ? P.save.read() : null);

  if (P.allowTab) P.allowTab('megadex');
  P.titles = P.titles || {};
  P.titles.megadex = '超级石与图鉴';

  // Append dedicated optional nav group without modifying any existing Lite nav group
  if (Array.isArray(P.nav) && !P.nav.some((g) => g.apps?.some((a) => a.id === 'megadex'))) {
    P.nav.push({
      name: '可选扩展',
      apps: [{
        id: 'megadex',
        name: '超级石与图鉴',
        desc: '50 超级石保底 · 721 图鉴规划与可选半自动',
        status(s) {
          const State = getState();
          if (!State || !s) return { text: '已关闭（原版零改动）' };
          const cfg = State.getCfg(s);
          if (cfg.mode === 'off') return { text: '已关闭（原版零改动）' };
          const breaker = State.getBreaker(s);
          if (breaker.tripped) return { hot: true, text: '已熔断降级至仅保护' };
          const plan = P.app?.memo
            ? P.app.memo('mdAddon:plan', () => getExec()?.getPlan(s))
            : getExec()?.getPlan(s);
          const p0 = plan?.byTier?.P0?.length || 0;
          const running = Boolean(getExec()?.isStandaloneRunning?.() || P.pilot?.state?.active);
          const label = cfg.mode === 'assist' ? (running ? '自动挂机中' : '自动挂机待机') : '规划与保护';
          return {
            hot: p0 > 0,
            text: label + (p0 ? ' · ' + p0 + ' 项 P0 就绪' : ' · 50石/721图鉴'),
          };
        },
      }],
    });
  }

  const tag = (t, kind = '') => (H?.tag ? H.tag(t, kind) : '<span class="tag ' + kind + '">' + esc(t) + '</span>');
  const btn = (act, label, extra = '', main = false) =>
    '<button type="button" class="btn small' + (main ? ' main' : '') + '" data-act="' + act + '" ' + extra + '>' + esc(label) + '</button>';
  const mdOpt = (key, label, hint, checked) =>
    '<label class="opt"><input type="checkbox" data-md="' + esc(key) + '"' + (checked ? ' checked' : '') + '><span>' +
    esc(label) + (hint ? '<small>' + esc(hint) + '</small>' : '') + '</span></label>';
  const mdRow = (left, right) =>
    '<div class="md-row" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:5px">' +
    '<span style="flex:1;min-width:0">' + left + '</span><span style="flex:none;white-space:nowrap">' + right + '</span></div>';
  const mdNum = (key, label, val, min, max, unit = '') =>
    mdRow(
      esc(label),
      '<input class="pn" type="number" min="' + min + '" max="' + max +
      '" data-md="' + esc(key) + '" value="' + Number(val) + '">' + (unit ? ' <small>' + esc(unit) + '</small>' : '')
    );

  const TIER_KIND = { P0: 'hot', P1: 'gold', P2: 'ok', P3: 'info', P4: '' };
  const CAT_LABEL = {
    wild: '野外掉落', spot: '金色据点', raid: '天气团本', story_raid: '主线/团本',
    geode: '至尊晶洞', rank5: '满阶 R5', nursery: '培育屋', tower: '对战塔',
    casino: '推币机', legend_raid: '周二传说团本',
  };
  const WHEN_LABEL = {
    day: '白天', night: '夜晚', rain: '雨天', storm: '雷暴', sun: '晴天',
    fog: '大雾', gale: '大风', snow: '下雪', blizzard: '暴风雪', tuesday: '巴黎周二',
    shiny: '异色团本', base: '常驻',
  };
  const FORECAST_KIND_LABEL = {
    mega_raid: '团本',
    spot_mega: '据点',
    wild_mega: '野外石',
    dex_weather: '图鉴天气',
  };

  function pctStr(r) {
    if (r == null || !Number.isFinite(r)) return '—';
    return (r * 100).toFixed(r >= 0.1 ? 1 : 2) + '%';
  }

  function formatCountdown(min) {
    const m = Math.max(0, Math.floor(Number(min) || 0));
    if (m < 60) return m + ' 分后';
    const h = Math.floor(m / 60);
    const rem = m % 60;
    if (h < 24) return h + 'h' + (rem ? rem + 'm' : '') + ' 后';
    const d = Math.floor(h / 24);
    const remH = h % 24;
    return d + '天' + (remH ? remH + 'h' : '') + ' 后';
  }

  const isValidNum = (v) => v != null && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v));

  function formatSlotTime(ts, nowMs) {
    if (!isValidNum(ts)) return '';
    const dt = new Date(Number(ts));
    const cur = new Date(isValidNum(nowMs) ? Number(nowMs) : Date.now());
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    const day0 = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()).getTime();
    const day1 = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
    const diffDays = Math.round((day1 - day0) / 86400000);
    const prefix = diffDays === 0 ? '' : diffDays === 1 ? '明日 ' : diffDays === 2 ? '后日 ' : '+' + diffDays + '日 ';
    return prefix + hh + ':' + mm;
  }

  function taskPrefKey(t) {
    if (!t) return '';
    if (t.kind === 'cofarm_route') return String(t.id || t.targetKey || '');
    if (t.targetKey) return String(t.targetKey);
    if (t.kind === 'tuesday_legend_raid' && t.targetId != null) return String(t.targetId);
    return String(t.id || t.targetId || '');
  }

  function resolveActivePrefKey(t, set) {
    const primary = taskPrefKey(t);
    if (set.has(primary)) return primary;
    if (t.targetKey && set.has(String(t.targetKey))) return String(t.targetKey);
    if (t.id && set.has(String(t.id))) return String(t.id);
    if (t.targetId != null && set.has(String(t.targetId))) return String(t.targetId);
    return primary;
  }

  function renderExecutionLog(cfg, State) {
    if (cfg.mode !== 'guide' && cfg.mode !== 'assist') return '';
    const logs = arr(State.session.log).slice(0, 15);
    if (!logs.length) return '';
    const budget = State.budgetStatus(cfg, P.now ? P.now() : Date.now());
    let h = '<div class="card"><details data-keep="md-log">' +
      '<summary>执行与安全日志（最近 ' + logs.length + ' 条）</summary>';
    h += mdRow(
      '<small>本轮接管预算</small>',
      '<small>切换 <b>' + budget.switches + '/' + cfg.maxSwitches + '</b> 次 · 运行 <b>' + Math.floor(budget.elapsedMin) + '/' + cfg.maxMinutes + '</b> 分钟</small>'
    );
    for (const entry of logs) {
      h += mdRow(esc(entry.msg), '<small>' + esc(entry.t || '') + '</small>');
    }
    h += '</details></div>';
    return h;
  }

  function renderWorldAndForecastCard(s, plan, exec) {
    const world = plan.world || {};
    const Overlay = root.MegaDexOverlay;
    const ch = Number.isInteger(s.adv?.chapter) ? s.adv.chapter : null;
    const chName = ch != null ? (P.data?.chapterNames?.[ch] || ('第 ' + (ch + 1) + ' 章')) : '未知章节';
    const curWx = typeof world.weather === 'string'
      ? world.weather
      : (ch != null && world.weather && typeof world.weather === 'object' ? (world.weather[ch] || world.weather[String(ch)] || null) : null);
    const curWxLabel = curWx ? (WHEN_LABEL[curWx] || curWx) : '晴朗/无特殊天气';
    const rawPhase = P.dayPhase ? P.dayPhase(s, plan.now) : plan.paris?.phase;
    const phaseLabel = WHEN_LABEL[rawPhase === 'morning' ? 'day' : rawPhase] || rawPhase || '';
    const remMin = world.remainingMinInSlot ?? plan.paris?.remainingMinInHour ?? 0;

    const activeRaids = Object.values(world.activeRaids || {}).filter((r) => r && r.active);
    const activeWeatherCount = typeof world.weather === 'string'
      ? 1
      : Object.keys(world.weather || {}).length;

    let h = '<div class="card"><div class="title">实时天气与限时窗口<span class="sp"></span>' +
      tag('本槽剩 ' + remMin + ' 分', activeRaids.length ? 'hot' : 'ok') + ' ' +
      tag(world.manualWeatherOverride ? '手动模拟' : (Overlay?.META?.version ? 'v' + esc(Overlay.META.version) + ' 实时' : '实时'), 'info') + '</div>';
    h += mdRow(
      '当前位置：<b>' + esc(chName) + '</b> · ' + esc(curWxLabel),
      '<small>' + esc(phaseLabel) + ' · ' + activeWeatherCount + ' 章有天气</small>'
    );

    if (activeRaids.length) {
      for (const r of activeRaids) {
        const def = Overlay?.MEGAS_BY_KEY?.[r.key];
        const stoneName = def ? def.stoneName : r.key;
        const whenTxt = r.when ? (WHEN_LABEL[r.when] || r.when) : '异色限定';
        const dest = exec.resolveChapterEntry(s, r.chapter);
        const here = dest && s.adv?.chapter === dest.ch;
        h += '<div class="note hot"><b>活跃章节团本：' + esc(stoneName) + '</b>（' + esc(whenTxt) + ' · 剩 ' + (r.remainingMin ?? remMin) + ' 分）' +
          '<div class="meta">' + esc(r.routeZh || (dest ? dest.chapter : '')) + '</div>' +
          (dest ? '<div class="acts">' + btn('md-travel', here ? '已在 ' + dest.chapter : '前往 ' + dest.chapter, 'data-ch="' + dest.ch + '"' + (here ? ' disabled' : ''), !here) + '</div>' : '') +
          '</div>';
      }
    } else {
      h += '<div class="meta">当前小时暂无活跃的章节天气 Mega 团本。</div>';
    }

    const standby = plan.standbyCountdown;
    if (standby && standby.within24h && standby.nextWindowMs) {
      h += '<div class="guide-tip"><b>24h 待机窗口倒计时</b>：<b>' + esc(formatCountdown(standby.inMin)) + '</b>（' +
        esc(formatSlotTime(standby.nextWindowMs, plan.now)) + '）· ' + esc(standby.nextTargetLabel) +
        (standby.nextReason ? ' <small>(' + esc(standby.nextReason) + ')</small>' : '') + '</div>';
    } else if (standby && standby.nextReason) {
      h += '<div class="meta">24h 待机窗口：' + esc(standby.nextReason) + '</div>';
    }

    const allUpcoming = arr(world.upcomingWindows).filter((w) => w && !w.completed && !w.locked);
    const megaUpcoming = allUpcoming.filter((w) => w.kind === 'mega_raid' || w.kind === 'spot_mega' || w.kind === 'wild_mega');
    const forecastList = megaUpcoming.length >= 8
      ? megaUpcoming.slice(0, 8)
      : megaUpcoming.concat(allUpcoming.filter((w) => w.kind === 'dex_weather')).slice(0, 8);

    h += '<details data-keep="md-forecast"><summary>未来 72 小时限时窗口预告（展示 ' + forecastList.length + ' 项）</summary>';
    if (forecastList.length) {
      for (const w of forecastList) {
        const kLabel = FORECAST_KIND_LABEL[w.kind] || '窗口';
        const kTone = w.kind === 'mega_raid' ? 'hot' : (w.kind === 'spot_mega' || w.kind === 'wild_mega') ? 'gold' : 'info';
        const leftHtml = tag(kLabel, kTone) + ' <b>' + esc(w.title) + '</b>' +
          (w.routeZh ? ' <small>· ' + esc(w.routeZh) + '</small>' : '');
        const rightHtml = '<small>' + esc(formatSlotTime(w.startsAt, plan.now)) + ' · <b>' + esc(formatCountdown(w.inMin)) + '</b></small>';
        h += mdRow(leftHtml, rightHtml);
      }
    } else {
      h += '<div class="meta">未来 72 小时内暂无未完成的 Mega 团本或天气窗口。</div>';
    }
    h += '</details></div>';
    return h;
  }

  function renderModeBar(cfg) {
    const modes = [
      ['off', '○ 关闭（原版零改动）'],
      ['guide', '● 仅规划与保护'],
      ['assist', '⚡ 自动挂机刷取'],
    ];
    const desc = cfg.mode === 'off'
      ? '完全静默：零钩子触发、零额外存储写入、零 CPU 占用，与原版 v1.38.4.41 100% 一致。'
      : cfg.mode === 'guide'
        ? '规划与保护模式：P0–P4 实时规划、据点主力防地下派走保护、一键推送低级进化体到 Auto-up、手动确认一键切图与窗口提醒。勾选下方任意自动刷取开关将自动开启独立挂机。'
        : '自动挂机刷取：独立引擎直接驱动切队/切图（原版调度器运行时自动让位至 L3 槽位），仅执行下方明确勾选的项目，受快照还原与 3 次异常独立熔断保护。';
    return '<div class="card">' +
      '<div class="title">超级石与图鉴可选扩展<span class="sp"></span>' +
      tag(cfg.mode === 'off' ? '已关闭' : cfg.mode === 'guide' ? '规划与保护' : '自动挂机', cfg.mode === 'assist' ? 'gold' : cfg.mode === 'guide' ? 'ok' : '') + '</div>' +
      '<div class="seg" role="group" aria-label="扩展运行模式">' +
      modes.map(([k, txt]) => '<button type="button" data-act="md-mode" data-mode="' + k + '" class="' + (cfg.mode === k ? 'on' : '') + '">' + esc(txt) + '</button>').join('') +
      '</div><div class="meta">' + esc(desc) + '</div></div>';
  }

  function renderBanners(s, cfg, breaker, snap, State) {
    let h = '';
    if (State.session.bootPausedFromAssist) {
      h += '<div class="note warn"><b>刷新后已自动暂停自动挂机</b>：已按默认安全策略切回仅规划与保护模式。如需继续挂机，请重新勾选刷取开关或点击上方「自动挂机刷取」。</div>';
    }
    if (breaker.tripped) {
      h += '<div class="note bad"><b>独立熔断已触发</b>：连续 ' + State.MAX_ERRORS + ' 次异常（' + esc(breaker.reason || '操作失败') +
        '），已自动降级为仅规划与保护模式。地下探险与 Auto-up 未受影响。<div class="acts">' +
        btn('md-breaker-reset', '解除熔断状态', '', true) + '</div></div>';
    }
    if (snap) {
      const chName = P.data?.chapterNames?.[snap.chapter] || ('第 ' + ((snap.chapter || 0) + 1) + ' 章');
      h += '<div class="note warn"><b>已保留接管前快照</b>：原章节「' + esc(chName) + '」· 原队伍 ' + snap.team.length + ' 只' +
        (snap.hadAutoUp ? '（原有 Auto-up 队列将完整保留）' : '') +
        '<div class="acts">' + btn('md-restore-snap', '立即还原原队与原章节', '', true) +
        btn('md-clear-snap', '丢弃快照') + '</div></div>';
    }
    return h;
  }

  function renderSettings(s, cfg, State) {
    const exec = getExec();
    const protectedCount = exec?.getReservedUids(s).length || 0;
    const standaloneOn = Boolean(exec?.isStandaloneRunning?.());
    const pilotOn = Boolean(P.pilot?.state?.active);
    const runStateText = pilotOn
      ? '由原版调度器接管中'
      : standaloneOn
        ? '运行中'
        : State.session.paused
          ? '已暂停'
          : '待机';
    let h = '<div class="card"><details data-keep="md-settings-' + cfg.mode + '"' + (cfg.mode === 'assist' ? ' open' : '') + '>' +
      '<summary>保护与自动挂机开关 · ' + (cfg.mode === 'assist' ? '独立运行状态：' + runStateText : '保护与提醒中') + '</summary>';

    h += '<div class="meta"><b>保护与提醒开关</b></div>';
    h += mdOpt('protectSpotMons', '保护金色据点主力不被地下洞窟派走', '通过 rotation.reserved 自动留队，当前已保护 ' + protectedCount + ' 只。', cfg.protectSpotMons);
    h += mdOpt('protectPartyEvos', '额外保护队伍进化伴随体', '保护铁炮鱼 / 盖盖虫 / 小嘴蜗，避免缺图鉴进化时被派去地下。', cfg.protectPartyEvos);
    h += mdOpt('notifyWindows', '限时窗口与待拾取提醒', '去重推送 mega.wait 待拾取、周二传说团本、据点冷却就绪及 T-15m/T-10m 提醒。', cfg.notifyWindows);

    h += '<div class="meta" style="margin-top:8px"><b>自动挂机刷取开关</b>（勾选任意一项即自动启动独立挂机）</div>';
    if (cfg.mode === 'assist') {
      const budget = State.budgetStatus(cfg, P.now ? P.now() : Date.now());
      h += '<div class="guide-tip"><b>独立运行状态：' + esc(runStateText) + '</b>' +
        (State.session.status ? ' · ' + esc(State.session.status) : '') +
        '<br><small>本轮预算：已切换 ' + budget.switches + ' / ' + cfg.maxSwitches + ' 次 · 已运行 ' + Math.floor(budget.elapsedMin) + ' / ' + cfg.maxMinutes + ' 分钟</small>' +
        '<div class="acts">' +
        (standaloneOn ? btn('md-standalone-pause', '暂停挂机') : btn('md-standalone-start', '启动挂机', '', true)) +
        btn('md-standalone-once', '立即执行一次') +
        '</div></div>';
    }
    h += mdOpt('autoSpot', '金色据点 Mega 石（自动切队 / 切图 / 领石并还原）', '覆盖 6 颗金色据点石：检测到 mega.wait 待拾取或 15 战冷却归零时，保存快照 → 上阵据点宝可梦 → 前往对应章节，完成后还原或交还 Auto-up。', cfg.autoSpot);
    h += mdOpt('autoMegaRaid', '限时章节 Mega 团本（9 天气团本 + Ch.89 异色路卡）', '覆盖 10 场单人章节团本：命中活跃 7.5% 小时槽时自动切图挑战，窗口结束后自动切回或轮换下一目标。', Boolean(cfg.autoMegaRaid || cfg.autoRoute));
    h += mdOpt('autoWildMega', '野外掉落 Mega 石（16 颗限时 + 常驻野外石）', '覆盖全部 16 颗野外掉落石（含常驻 6 颗与昼夜/雨天 10 颗），按保底与掉率优先刷取，双色掉完自动切下一颗。', Boolean(cfg.autoWildMega || cfg.autoRoute));
    h += mdOpt('autoRareDex', '稀有 / 游走 / 缺失野生图鉴补全', '自动追击已解锁的游走传说、刷取限时天气/昼夜稀有种与多目标合刷图，捕获后自动切下一张地图。', Boolean(cfg.autoRareDex || cfg.autoRoute));
    h += mdOpt('autoCooldownBurn', '冷却期蹭缺口图鉴合刷图', '金色据点处于 15 场冷却期时，自动前往有冷却加成的缺口图鉴合刷路线。', cfg.autoCooldownBurn);

    if (cfg.mode === 'assist') {
      h += '<div class="meta"><b>自动化 vs 手动分工</b>：可自动切图刷取 32 颗章节 Mega 石（6 据点 + 10 章节团本 + 16 野外石）+ 游走传说 + 全部稀有/限时/缺失野生图鉴；其余 18 项 Mega（周二联网传说团本 8、晶洞 3、R5 3、培育 2、对战塔 1、推币机 1）及游戏城/化石/支线图鉴仅做提示与手动引导。</div>';
      h += mdOpt('cutoffReset', '过末节点立即截断重置', '野外超级石/图鉴刷过本章最后一个目标刷新格且非战斗/弹窗时，自动重开本章提速 30%~60%。', cfg.cutoffReset !== false);
      h += mdOpt('spotStay64', '定点间隔留队（15 战冷却不反复切队）', '金色据点判定未中进入 15 场冷却期间，保留已上阵据点主力在队中直至冷却结束或刷齐。', cfg.spotStay64 !== false);
      h += mdNum('stopBeforeShiny', '路闪距离保护（≤ N 场退让）', cfg.stopBeforeShiny, 0, 100, '场（0=关闭）');
      h += mdNum('minFreeBoxSlots', '电脑最少空位保护', cfg.minFreeBoxSlots, 0, 50, '格');
      h += mdNum('maxMinutes', '单轮最长接管时间（0=不限）', cfg.maxMinutes, 0, 480, '分钟');
      h += mdNum('maxSwitches', '单轮最多切图次数（0=不限）', cfg.maxSwitches, 0, 500, '次');
      h += mdOpt('resumeAfterReload', '页面刷新后自动继续挂机', '默认关闭（更安全）：刷新后自动退回仅规划与保护模式。', cfg.resumeAfterReload);
      h += '<div class="meta"><b>永久禁区（绝不自动执行）</b>：安装超级石（不可逆）、放生宝可梦、买/吃进化石或神奇糖果、周二联网传说 Mega 团本（仅提示）、世界 Boss、交易/市场。</div>';
    }
    h += '</details></div>';
    return h;
  }

  function renderPrngStatsCard(plan) {
    const stats = plan?.megaRollStats || plan?.megas?.megaRollStats;
    if (!stats) return '';
    let h = '<div class="card"><div class="title">伪随机真实刷取次数统计（普通 vs 闪光）<span class="sp"></span>' +
      tag(stats.hasSeed ? '精确 PRNG 预测' : '无种子（仅保底参考）', stats.hasSeed ? 'ok' : 'warn') + '</div>';
    if (!stats.hasSeed) {
      h += '<div class="meta">当前存档缺少 seed/trainer 标识，无法计算精确伪随机抽数；下方仅显示保底上限参考。</div></div>';
      return h;
    }
    const n = stats.normal;
    const sh = stats.shiny;
    h += '<div class="guide-stat">' +
      '<span>普通剩余 <b>' + n.remaining + '</b> 颗 · 精确需 <b>' + n.totalRolls.toLocaleString() + '</b> 次' +
      ' <small>（可预测 ' + n.predictable + ' 颗）</small></span>' +
      '<span>闪光剩余 <b>' + sh.remaining + '</b> 颗 · 精确需 <b>' + sh.totalRolls.toLocaleString() + '</b> 次' +
      ' <small>（可预测 ' + sh.predictable + ' 颗）</small></span>' +
      '</div>';
    h += mdRow(
      '<small>普通分项（喷火龙 XY 同池去重）</small>',
      '<small>野外 <b>' + n.byCategory.wild + '</b> · 据点 <b>' + n.byCategory.spot + '</b> · 团本 <b>' + n.byCategory.raid + '</b> 次</small>'
    );
    h += mdRow(
      '<small>闪光分项（含先出普通后累计）</small>',
      '<small>野外 <b>' + sh.byCategory.wild + '</b> · 据点 <b>' + sh.byCategory.spot + '</b> · 团本 <b>' + sh.byCategory.raid + '</b> 次</small>'
    );
    if (Array.isArray(stats.nearestDrops) && stats.nearestDrops.length) {
      const topChips = stats.nearestDrops.slice(0, 6).map((d) =>
        tag(d.name + ' · 第' + d.nextRollsNeeded + '次(' + (d.nextDropShiny ? '闪' : '普') + ')', d.nextDropShiny ? 'gold' : 'info')
      ).join(' ');
      h += '<div class="meta" style="margin-top:6px"><b>最近即将掉落</b>：' + topChips + '</div>';
    }
    h += '</div>';
    return h;
  }

  function formatPrngBadges(prng, normalOwned, shinyOwned) {
    if (!prng || !prng.predictable) return '';
    const badges = [];
    if (prng.nextRollsNeeded != null && prng.nextRollsNeeded > 0) {
      badges.push(tag('下一出：第 ' + prng.nextRollsNeeded + ' 次(' + (prng.nextDropShiny ? '闪' : '普') + ')', prng.nextDropShiny ? 'gold' : 'ok'));
    }
    if (!normalOwned && prng.normalRollsNeeded != null && prng.normalRollsNeeded > 0) {
      badges.push(tag('普通还需 ' + prng.normalRollsNeeded + ' 次', 'info'));
    }
    if (!shinyOwned && prng.shinyRollsNeeded != null && prng.shinyRollsNeeded > 0) {
      badges.push(tag('闪光还需 ' + prng.shinyRollsNeeded + ' 次', 'gold'));
    }
    return badges.join(' ');
  }

  function renderPriorityPane(s, plan, cfg, prefs, exec) {
    const ms = plan.megas.summary;
    const ds = plan.dex.summary;
    const activeTasks = arr(plan.tasks).filter((t) => t && !t.ignored);
    const excludedTasks = arr(plan.tasks).filter((t) => t && t.ignored);
    const p01 = activeTasks.filter((t) => t.tier === 'P0' || t.tier === 'P1').length;
    const pinnedSet = new Set(arr(cfg.pinnedTargets).map(String));
    const excludedSet = new Set(arr(cfg.excludedTargets).map(String));
    const prefTotal = pinnedSet.size + excludedSet.size;
    const excludedCount = Math.max(excludedTasks.length, excludedSet.size);

    let h = '<div class="card">' +
      '<div class="guide-stat">' +
      '<span>超级石双色 <b>' + ms.fullDoneCount + '/' + ms.total + '</b></span>' +
      '<span>721 图鉴 <b>' + ds.owned + '/721</b></span>' +
      '<span>P0/P1 就绪 <b>' + p01 + '</b></span>' +
      '<span>据点保护 <b>' + (plan.protectedUids?.length || 0) + '</b></span>' +
      '</div>';
    if (plan.dex.berryRec?.picks?.length) {
      h += '<div class="meta">推荐树果搭配：' +
        plan.dex.berryRec.picks.slice(0, 3).map((b) => esc(b.name) + '(包内 ' + b.inBag + ')').join(' + ') +
        '</div>';
    }
    h += '<div class="acts">' + btn('md-copy-plan', '复制优先行动') +
      (excludedCount > 0 ? btn('md-toggle-excluded', (prefs.showExcluded ? '隐藏已排除' : '查看已排除') + '（' + excludedCount + '）') : '') +
      (prefTotal > 0 ? btn('md-clear-prefs', '清空置顶/排除（' + prefTotal + '）') : '') +
      '</div></div>';

    h += renderPrngStatsCard(plan);
    h += renderWorldAndForecastCard(s, plan, exec);

    if (!activeTasks.length && !excludedTasks.length) {
      return h + '<div class="card"><div class="meta">当前没有待处理的超级石或图鉴行动，恭喜已毕业或等待下一限时窗口。</div></div>';
    }

    if (!activeTasks.length) {
      h += '<div class="card"><div class="meta">当前所有候选任务均已排除，点击上方「查看已排除」或「清空置顶/排除」恢复。</div></div>';
    }

    for (const t of activeTasks.slice(0, 24)) {
      const dest = !t.advisoryOnly ? exec.resolveChapterForTask(s, t, plan.world) : null;
      const pKey = resolveActivePrefKey(t, pinnedSet);
      const isPinned = Boolean(t.pinned || pinnedSet.has(pKey));
      const badges = tag(t.tier + ' · ' + t.score, TIER_KIND[t.tier] || '') +
        (isPinned ? ' ' + tag('已置顶', 'gold') : '') +
        (t.advisoryOnly ? ' ' + tag('仅建议', 'warn') : '') +
        (t.remainingMin != null ? ' ' + tag('剩 ' + t.remainingMin + ' 分', 'gold') : '');
      let actionsHtml = '';
      if (dest && !t.advisoryOnly) {
        const here = s.adv?.chapter === dest.ch;
        actionsHtml += btn('md-travel', here ? '已在 ' + dest.chapter : '前往 ' + dest.chapter, 'data-ch="' + dest.ch + '"' + (here ? ' disabled' : ''), !here);
      }
      if (t.kind === 'need_xp_evo_batch') {
        actionsHtml += btn('md-enqueue-evo', '一键推入 Auto-up（' + (t.meta?.count || 0) + ' 只）', '', true);
      }
      if (pKey) {
        actionsHtml += btn('md-pin', isPinned ? '取消置顶' : '置顶', 'data-target="' + esc(pKey) + '"');
        actionsHtml += btn('md-exclude', '排除自动', 'data-target="' + esc(pKey) + '"');
      }
      const prngBadgesHtml = formatPrngBadges(t.meta?.prng, t.meta?.normalOwned, t.meta?.shinyOwned);
      const pityMetaParts = [];
      if (t.meta?.currentRate != null) {
        pityMetaParts.push('当前掉率 ' + pctStr(t.meta.currentRate) + ' · 保底参考 ' + (t.meta.pityCurrent ?? 0) + (t.meta.pityMax ? '/' + t.meta.pityMax : ''));
      }
      if (!prngBadgesHtml && Number.isFinite(t.meta?.rollsNeeded)) {
        pityMetaParts.push('下一出：第 <b>' + t.meta.rollsNeeded + '</b> 次（' + (t.meta.nextDropShiny ? '闪' : '普') + '）');
      } else if (t.meta?.remainingToPityCap != null) {
        pityMetaParts.push('保底上限参考余 ' + t.meta.remainingToPityCap + ' 次');
      }
      h += '<div class="card"><div class="title"><span>' + esc(t.title) + '</span><span class="sp"></span>' + badges + '</div>' +
        (t.routeZh ? '<div class="meta">地点：' + esc(t.routeZh) + '</div>' : '') +
        (prngBadgesHtml ? '<div class="meta">' + prngBadgesHtml + '</div>' : '') +
        (pityMetaParts.length ? '<div class="meta"><small>' + pityMetaParts.join(' · ') + '</small></div>' : '') +
        (actionsHtml ? '<div class="acts">' + actionsHtml + '</div>' : '') +
        '</div>';
    }

    if (prefs.showExcluded && excludedTasks.length) {
      h += '<div class="card"><div class="title">已排除自动的目标<span class="sp"></span>' + tag(excludedTasks.length + ' 项', 'bad') + '</div>';
      for (const t of excludedTasks.slice(0, 20)) {
        const exKey = resolveActivePrefKey(t, excludedSet);
        h += mdRow(
          tag('已排除自动', 'bad') + ' ' + esc(t.title),
          btn('md-exclude', '恢复自动', 'data-target="' + esc(exKey) + '"', true)
        );
      }
      h += '</div>';
    }

    return h;
  }

  function renderMegasPane(s, plan, cfg, prefs, exec) {
    const filters = [
      ['todo', '未毕业'], ['open', '当前开放'], ['spot', '据点 6'], ['raid', '团本 10'],
      ['wild', '野外 16'], ['legend_raid', '周二传说 8'], ['other', '其他 10'], ['all', '全部 50'],
    ];
    const f = prefs.megaFilter || 'todo';
    const pinnedSet = new Set(arr(cfg.pinnedTargets).map(String));
    const excludedSet = new Set(arr(cfg.excludedTargets).map(String));
    const prefTotal = pinnedSet.size + excludedSet.size;
    const items = plan.megas.items.filter((m) => {
      if (f === 'todo') return m.status !== 'done';
      if (f === 'open') return m.windowOpenNow || m.pendingPickup;
      if (f === 'spot') return m.category === 'spot';
      if (f === 'raid') return m.category === 'raid' || m.category === 'story_raid';
      if (f === 'wild') return m.category === 'wild';
      if (f === 'legend_raid') return m.category === 'legend_raid';
      if (f === 'other') return ['geode', 'rank5', 'nursery', 'tower', 'casino'].includes(m.category);
      return true;
    });

    let h = renderPrngStatsCard(plan) +
      '<div class="card"><div class="title">50 Mega 石与保底追踪<span class="sp"></span>' +
      tag('普通 ' + plan.megas.summary.normalOwnedCount + '/50 · 闪光 ' + plan.megas.summary.shinyOwnedCount + '/50', 'ok') + '</div>' +
      '<div class="acts">' + filters.map(([k, label]) => btn('md-mega-filter', label, 'data-filter="' + k + '"', f === k)).join('') +
      (prefTotal > 0 ? btn('md-clear-prefs', '清空置顶/排除（' + prefTotal + '）') : '') + '</div></div>';

    if (!items.length) {
      return h + '<div class="card"><div class="meta">该筛选下暂无条目。</div></div>';
    }

    const protectedSet = new Set(exec.getReservedUids(s));
    for (const m of items) {
      const pct = m.pityMax ? Math.round((m.pityRatio || 0) * 100) : 0;
      const dest = !m.isLegendRaid ? exec.resolveChapterForTask(s, m, plan.world) : null;
      const mKey = m.key || String(m.megaId);
      const isPinned = pinnedSet.has(mKey);
      const isExcluded = excludedSet.has(mKey);
      let tags = tag(CAT_LABEL[m.category] || m.category) + ' ' +
        tag(m.normalOwned ? '普✓' : '缺普', m.normalOwned ? 'ok' : 'warn') + ' ' +
        tag(m.shinyOwned ? '闪✓' : '缺闪', m.shinyOwned ? 'ok' : 'warn');
      if (isPinned) tags += ' ' + tag('已置顶', 'gold');
      if (isExcluded) tags += ' ' + tag('已排除自动', 'bad');
      if (m.pendingPickup) tags += ' ' + tag('待拾取', 'gold');
      else if (m.windowOpenNow) tags += ' ' + tag('开放中', 'ok');
      if (m.isLegendRaid) tags += ' ' + tag('仅提示', 'info');

      h += '<div class="card"><div class="title"><span>' + esc(m.stoneName) + ' · ' + esc(m.name) + '</span><span class="sp"></span>' + tags + '</div>';
      h += '<div class="meta">' + esc(m.routeZh || '') + (m.when ? ' · 时段：' + esc(WHEN_LABEL[m.when] || m.when) : '') + '</div>';
      const prngBadgesHtml = formatPrngBadges(m.prng, m.normalOwned, m.shinyOwned);
      if (prngBadgesHtml) {
        h += '<div class="meta">' + prngBadgesHtml + '</div>';
      }
      if (m.pityMax) {
        const refParts = ['保底参考 ' + m.pityCurrent + '/' + m.pityMax];
        if (m.currentRate != null) {
          refParts.push('当前率 ' + pctStr(m.currentRate) + (m.pityActive ? '（保底生效）' : ''));
        }
        if (m.remainingToPityCap != null && m.status !== 'done') {
          refParts.push('距满保底上限余 ' + m.remainingToPityCap + ' 次');
        }
        h += '<div class="bar' + (m.status === 'done' ? ' done' : '') + '"><i style="width:' + pct + '%"></i></div>';
        h += '<div class="meta"><small>' + refParts.join(' · ') + '</small></div>';
      }
      if (m.cooldownLeft > 0) {
        h += '<div class="meta">据点冷却：还需 <b>' + m.cooldownLeft + '</b> 场战斗</div>';
      }
      if (m.priorSpotBlocker) {
        h += '<div class="meta">互斥阻塞：同图优先判定 <b>' + esc(m.priorSpotBlocker) + '</b></div>';
      }
      if (m.partyRequired?.length) {
        const protHit = m.partyUids.filter((u) => protectedSet.has(String(u))).length;
        h += '<div class="meta">队伍需求：' + m.partyRequired.map((id) => '#' + id + ' ' + esc(root.MegaDexOverlay?.speciesName(id) || id)).join('、') +
          (m.partyMissing.length ? '（缺持有）' : protHit ? '（已受地下保护）' : '') + '</div>';
      }
      let mActs = '';
      if (dest && m.status !== 'done' && !m.isLegendRaid) {
        const here = s.adv?.chapter === dest.ch;
        mActs += btn('md-travel', here ? '已在 ' + dest.chapter : '手动前往 ' + dest.chapter, 'data-ch="' + dest.ch + '"' + (here ? ' disabled' : ''));
      }
      if (m.status !== 'done') {
        mActs += btn('md-pin', isPinned ? '取消置顶' : '置顶', 'data-target="' + esc(mKey) + '"');
        mActs += btn('md-exclude', isExcluded ? '恢复自动' : '排除自动', 'data-target="' + esc(mKey) + '"');
      }
      if (mActs) h += '<div class="acts">' + mActs + '</div>';
      h += '</div>';
    }
    return h;
  }

  function renderDexPane(s, plan, prefs) {
    const dex = plan.dex;
    const pCfg = P.pilot ? P.pilot.load(s) : { upList: [] };
    const queuedSet = new Set(arr(pCfg.upList).map((x) => String(x?.uid ?? x)));
    const regFilter = prefs.dexRegion || 'all';

    let h = '<div class="card"><div class="title">721 图鉴进度（按地区）<span class="sp"></span>' +
      tag(dex.summary.owned + ' / 721 · 缺 ' + dex.summary.missing, dex.summary.complete ? 'ok' : '') + '</div>';
    for (const r of dex.regionList) {
      const pct = Math.round(r.pct * 100);
      h += mdRow(
        esc(r.name) + (r.nearDone ? ' ' + tag('临门一脚', 'gold') : ''),
        '<b>' + r.owned + '/' + r.total + '</b> <small>闪光 +' + Math.round(r.shinyBonus * 100) + '%</small>'
      ) + '<div class="bar' + (r.complete ? ' done' : '') + '"><i style="width:' + pct + '%"></i></div>';
    }
    h += '<div class="acts">' +
      [['all', '全部地区'], ...dex.regionList.map((r) => [r.key, r.name])].map(([k, name]) =>
        btn('md-dex-region', name, 'data-region="' + k + '"', regFilter === k)).join('') +
      '</div></div>';

    const matchReg = (x) => regFilter === 'all' || x.region === regFilter;
    const needXp = dex.missing.needXpEvo.filter(matchReg);
    const readyEvo = dex.missing.readyEvo.filter(matchReg);
    const wildNow = dex.missing.wildNow.filter(matchReg);

    // One-click Auto-up Batch Card
    const notQueued = needXp.filter((e) => !queuedSet.has(String(e.uid)));
    h += '<div class="card"><div class="title">待练级预进化体 → Auto-up<span class="sp"></span>' +
      tag(needXp.length + ' 只可推', needXp.length ? 'ok' : '') + '</div>';
    if (needXp.length) {
      h += '<div class="acts">' +
        btn('md-enqueue-evo', '一键推入全部未排队（' + notQueued.length + ' 只）', notQueued.length ? '' : 'disabled', notQueued.length > 0) +
        '<button type="button" class="btn small" data-tab="up">前往 Auto-up ›</button></div>';
      for (const e of needXp.slice(0, 20)) {
        const inQ = queuedSet.has(String(e.uid));
        h += mdRow(
          esc(e.fromName) + ' Lv' + e.curLv + ' → <b>' + esc(e.name) + '</b>（Lv' + e.goalLv + '）',
          inQ ? tag('已在队列', 'ok') : btn('md-enqueue-one', '+ 队列', 'data-uid="' + esc(e.uid) + '"')
        );
      }
      if (needXp.length > 20) h += '<div class="meta">仅展示前 20 只，一键推入将包含全部 ' + notQueued.length + ' 只。</div>';
    } else {
      h += '<div class="meta">当前地区没有持有中的低级预进化体。</div>';
    }
    h += '</div>';

    // Instant Ready Evos (advisory only — never auto-consumes stones)
    if (readyEvo.length) {
      h += '<div class="card"><div class="title">立即可进化（手动执行）<span class="sp"></span>' + tag(readyEvo.length + ' 只', 'gold') + '</div>' +
        readyEvo.slice(0, 15).map((e) =>
          '<div class="meta">· ' + esc(e.fromName) + ' → <b>' + esc(e.name) + '</b>' +
          (e.itemZh ? '（需道具：' + esc(e.itemZh) + '）' : '（等级已达 Lv' + e.goalLv + '）') + '</div>'
        ).join('') + '</div>';
    }

    // 6 Quest Chains (with 108 Spiritomb detail)
    const quests = Object.entries(dex.questProgress || {}).filter(([, q]) => !q.done);
    if (quests.length) {
      h += '<div class="card"><div class="title">特殊支线进度（6 条）</div>' +
        quests.map(([qk, q]) => {
          let detail = Math.round((q.progressRatio || 0) * 100) + '%';
          if (qk === 'spiritomb') {
            detail = '幽灵 ' + (q.ghostsOwned ?? 0) + '/16 · 灵魂 ' + (q.soulsOwned ?? 0) + '/108';
          }
          return mdRow(
            esc(q.name) + (q.readyToTrigger ? ' ' + tag('可触发', 'gold') : q.readyWaitingNight ? ' ' + tag('待夜晚', 'info') : ''),
            detail
          );
        }).join('') + '</div>';
    }

    // Missing Wild Now summary
    if (wildNow.length) {
      h += '<div class="card"><div class="title">当前时段可抓缺失图鉴<span class="sp"></span>' + tag(wildNow.length + ' 只') + '</div>' +
        wildNow.slice(0, 18).map((w) =>
          '<div class="meta">· #' + w.id + ' <b>' + esc(w.name) + '</b> · ' + esc(w.route?.routeKey || '') +
          (w.limited ? '（' + esc(WHEN_LABEL[w.when] || w.when) + '）' : '') + '</div>'
        ).join('') + '</div>';
    }

    return h;
  }

  function renderView() {
    const s = save();
    if (!s) return H?.noSave ? H.noSave() : '<div class="empty">尚未读到游戏存档。</div>';
    const State = getState();
    const exec = getExec();
    if (!State || !exec) return '<div class="note bad">超级石与图鉴扩展未完成初始化。</div>';

    const cfg = State.getCfg(s);
    const breaker = State.getBreaker(s);
    const snap = State.getSnapshot(s);

    let h = renderModeBar(cfg);
    if (cfg.mode === 'off') {
      h += '<div class="card"><div class="meta">提示：关闭状态下所有扩展钩子与后台提醒均保持 100% 静默。切换至 <b>仅规划与保护</b> 后将立即可见 P0–P4 行动清单、50 颗超级石保底追踪与 721 图鉴缺口。</div></div>';
      return h;
    }

    h += renderBanners(s, cfg, breaker, snap, State);
    h += renderSettings(s, cfg, State);
    h += renderExecutionLog(cfg, State);

    const plan = exec.getPlan(s);
    if (!plan) return h + '<div class="card"><div class="meta">无法生成规划，请确认存档有效。</div></div>';

    const prefs = State.getUiPrefs(s);
    const subTabs = [
      ['priority', '优先行动 P0–P4'],
      ['megas', '50 Mega 石与保底'],
      ['dex', '721 图鉴与一键推 Auto-up'],
    ];
    h += '<div class="seg" role="group" aria-label="扩展子页面">' +
      subTabs.map(([k, label]) => '<button type="button" data-act="md-subpane" data-pane="' + k + '" class="' + (prefs.subPane === k ? 'on' : '') + '">' + esc(label) + '</button>').join('') +
      '</div>';

    if (prefs.subPane === 'megas') h += renderMegasPane(s, plan, cfg, prefs, exec);
    else if (prefs.subPane === 'dex') h += renderDexPane(s, plan, prefs);
    else h += renderPriorityPane(s, plan, cfg, prefs, exec);

    return h;
  }

  P.views = P.views || {};
  P.views.megadex = renderView;

  // ---------- Namespaced UI Actions & Change Handlers (ZERO collision) ----------
  if (ui && ui.actions) {
    Object.assign(ui.actions, {
      'md-mode': (d) => {
        const s = save(), State = getState();
        if (!s || !State) return;
        const targetMode = d.mode;
        if (!State.MODES.includes(targetMode)) return;
        const curCfg = State.getCfg(s);
        if (curCfg.mode === targetMode) return;
        if (targetMode === 'assist' && typeof P.act === 'function') {
          const text =
            '【L3 优先级】独立引擎直接驱动切队/切图，原版调度器运行时自动让位于地下洞窟（L0/L1/L2）并先于 Auto-up（L4），绝不修改 Auto-up 快照。' +
            '【安全护栏】路闪距离 ≤' + curCfg.stopBeforeShiny + ' 场退让 · 电脑空位 <' + curCfg.minFreeBoxSlots + ' 格退让 · ' +
            '单轮上限 ' + curCfg.maxMinutes + ' 分钟 / ' + curCfg.maxSwitches + ' 次切换 · ' +
            (curCfg.resumeAfterReload ? '刷新后自动继续' : '刷新后自动暂停退回仅规划与保护') + ' · 连续 3 次异常独立熔断。' +
            '【永久禁区】绝不自动安装超级石（wear）、放生、买/吃进化石或糖果、周二联网传说团本、世界 Boss、交易/市场。';
          P.act({
            title: '确认开启自动挂机刷取',
            text,
            yes: '确认开启自动挂机',
            done: '已开启自动挂机刷取',
            run: async () => {
              const cur = save() || s;
              State.setMode(cur, 'assist');
              State.pushLog('已确认开启自动挂机刷取');
              return { note: '仅执行下方明确勾选项目，首次变更前自动保存快照。' };
            },
            after: () => { ui.render(true); },
          });
          return;
        }
        State.setMode(s, targetMode);
        ui.render(true);
      },
      'md-pin': (d) => {
        const s = save(), State = getState();
        if (!s || !State || !d.target) return;
        const next = State.togglePin(s, d.target);
        const on = next.pinnedTargets.includes(String(d.target));
        ui.toast?.({
          key: 'md-pref',
          kind: 'ok',
          title: on ? '已置顶目标' : '已取消置顶',
          text: String(d.target),
          ttl: 4000,
        });
        ui.render(true);
      },
      'md-exclude': (d) => {
        const s = save(), State = getState();
        if (!s || !State || !d.target) return;
        const next = State.toggleExclude(s, d.target);
        const on = next.excludedTargets.includes(String(d.target));
        ui.toast?.({
          key: 'md-pref',
          kind: on ? 'warn' : 'ok',
          title: on ? '已排除自动接管' : '已恢复目标',
          text: on ? String(d.target) + ' 不会参与 Phase 3 自动切图/接管。' : String(d.target) + ' 已恢复参与规划与接管。',
          ttl: 5000,
        });
        ui.render(true);
      },
      'md-toggle-excluded': () => {
        const s = save(), State = getState();
        if (!s || !State) return;
        const cur = State.getUiPrefs(s);
        State.putUiPrefs(s, { showExcluded: !cur.showExcluded });
        ui.render(true);
      },
      'md-clear-prefs': () => {
        const s = save(), State = getState();
        if (!s || !State) return;
        State.clearTargetPrefs(s);
        State.putUiPrefs(s, { showExcluded: false });
        ui.toast?.({ key: 'md-pref', kind: 'info', title: '已清空置顶与排除', text: '所有目标已恢复默认排序与接管规则。', ttl: 4000 });
        ui.render(true);
      },
      'md-copy-plan': () => {
        const s = save(), exec = getExec();
        if (!s || !exec) return;
        const plan = exec.getPlan(s);
        const text = exec.formatSummaryText(plan);
        if (!text) return;
        const doneToast = () => {
          ui.toast?.({
            key: 'md-copy',
            kind: 'ok',
            title: '已复制优先行动清单',
            text: '已复制 P0–P2 路线、72h 窗口预告与 Auto-up 队列。',
            ttl: 5000,
          });
        };
        const clip = root.navigator && root.navigator.clipboard;
        if (clip && typeof clip.writeText === 'function') {
          Promise.resolve(clip.writeText(text)).then(doneToast, () => {
            ui.toast?.({ key: 'md-copy', kind: 'warn', title: '剪贴板写入失败', text: '请确认页面具备剪贴板权限。', ttl: 5000 });
          });
        } else if (root.document && typeof root.document.createElement === 'function' && root.document.body?.appendChild) {
          try {
            const ta = root.document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            root.document.body.appendChild(ta);
            ta.select();
            root.document.execCommand?.('copy');
            ta.remove();
            doneToast();
          } catch (e) {
            ui.toast?.({ key: 'md-copy', kind: 'warn', title: '剪贴板不可用', text: '当前环境不支持自动复制。', ttl: 5000 });
          }
        } else {
          doneToast();
        }
      },
      'md-subpane': (d) => {
        const s = save(), State = getState();
        if (!s || !State) return;
        State.putUiPrefs(s, { subPane: d.pane });
        ui.render(true);
      },
      'md-mega-filter': (d) => {
        const s = save(), State = getState();
        if (!s || !State) return;
        State.putUiPrefs(s, { megaFilter: d.filter });
        ui.render(true);
      },
      'md-dex-region': (d) => {
        const s = save(), State = getState();
        if (!s || !State) return;
        State.putUiPrefs(s, { dexRegion: d.region });
        ui.render(true);
      },
      'md-enqueue-evo': () => {
        const s = save(), exec = getExec();
        if (!s || !exec) return;
        const res = exec.enqueueEvoBatchToAutoUp(s);
        ui.toast?.({
          key: 'md-enq',
          kind: res.added.length ? 'ok' : 'info',
          title: res.added.length ? '已推入 ' + res.added.length + ' 只到 Auto-up' : '没有新增待练级预进化体',
          text: res.added.length ? '当前 Auto-up 队列共 ' + res.total + ' 只（跳过已存在 ' + res.skipped + ' 只）。' : '符合条件的预进化体均已在队列或主力名单中。',
          ttl: 7000,
        });
        ui.render(true);
      },
      'md-enqueue-one': (d) => {
        const s = save(), exec = getExec();
        if (!s || !exec || !d.uid) return;
        const res = exec.enqueueEvoBatchToAutoUp(s, { uids: [d.uid] });
        if (res.added.length) {
          ui.toast?.({ key: 'md-enq', kind: 'ok', title: '已加入 Auto-up 队列', text: res.added[0].fromName + ' → Lv' + res.added[0].goalLv, ttl: 5000 });
        }
        ui.render(true);
      },
      'md-travel': (d) => {
        const exec = getExec();
        if (!exec) return;
        const ch = Number(d.ch);
        exec.confirmTravelToChapter(ch).then((res) => {
          if (res && !res.ok && res.why) {
            ui.toast?.({ key: 'md-travel', kind: 'warn', title: '暂无法切换章节', text: res.why, ttl: 7000 });
          }
          ui.render(true);
        });
      },
      'md-restore-snap': () => {
        const s = save(), exec = getExec();
        if (!s || !exec) return;
        exec.requestRestoreSnapshot(s).then((res) => {
          ui.toast?.({
            key: 'md-snap',
            kind: res?.ok ? 'ok' : 'warn',
            title: res?.ok ? '快照还原' : '暂无法还原快照',
            text: res?.note || res?.why || '',
            ttl: 7000,
          });
          ui.render(true);
        });
      },
      'md-clear-snap': () => {
        const s = save(), State = getState();
        if (!s || !State) return;
        State.clearSnapshot(s);
        State.session.pendingRestore = false;
        ui.render(true);
      },
      'md-breaker-reset': () => {
        const s = save(), State = getState();
        if (!s || !State) return;
        State.resetBreaker(s);
        ui.toast?.({ key: 'md-breaker', kind: 'ok', title: '熔断已解除', text: '现在可按需重新开启自动挂机刷取。', ttl: 5000 });
        ui.render(true);
      },
      'md-standalone-start': () => {
        const s = save(), exec = getExec();
        if (!s || !exec) return;
        const ok = exec.startStandalone(s);
        if (!ok) {
          ui.toast?.({ key: 'md-standalone', kind: 'warn', title: '暂无法启动挂机', text: '请先勾选至少一个自动挂机刷取开关。', ttl: 5000 });
        }
        ui.render(true);
      },
      'md-standalone-pause': () => {
        const exec = getExec();
        if (!exec) return;
        exec.stopStandalone({ pause: true });
        ui.render(true);
      },
      'md-standalone-once': () => {
        const s = save(), exec = getExec();
        if (!s || !exec) return;
        exec.runOnceNow(s).then((res) => {
          ui.toast?.({
            key: 'md-standalone-once',
            kind: res?.ok ? 'ok' : 'info',
            title: res?.acted ? '已执行一次自动挂机操作' : '独立挂机检查完成',
            text: res?.why || (res?.acted ? '已切换队伍或章节' : '当前无须执行动作'),
            ttl: 6000,
          });
          ui.render(true);
        });
      },
      'md-pilot-start': () => {
        P.pilot?.start?.().catch((e) => P.pilot?.halt?.(e.message));
        ui.render(true);
      },
      'md-pilot-stop': () => {
        P.pilot?.halt?.();
        ui.render(true);
      },
    });
  }

  const GRANULAR_ROUTE_KEYS = new Set(['autoMegaRaid', 'autoWildMega', 'autoRareDex']);

  if (ui && typeof ui.onChange === 'function') {
    ui.onChange((ev) => {
      const el = ev?.target;
      const key = el?.dataset?.md;
      if (!key) return;
      const s = save(), State = getState();
      if (!s || !State) return;
      const val = el.type === 'checkbox' ? Boolean(el.checked) : Number(el.value);
      if (GRANULAR_ROUTE_KEYS.has(key)) {
        const cur = State.getCfg(s);
        if (cur.autoRoute) {
          const patch = {
            autoRoute: false,
            autoMegaRaid: true,
            autoWildMega: true,
            autoRareDex: true,
          };
          patch[key] = val;
          State.putCfg(s, patch);
        } else {
          State.putCfg(s, { [key]: val });
        }
      } else {
        State.putCfg(s, { [key]: val });
      }
      ui.render(true);
    });
  }

  // Lightweight background alert loop: ZERO work when mode === 'off' or document hidden
  if (typeof root.setInterval === 'function' && typeof root.document !== 'undefined' && P.store?.ready) {
    P.store.ready.then(() => {
      root.PCG_QOL.pollUI(() => {
        if (root.document.hidden) return;
        const s = save();
        const State = getState();
        if (!s || !State) return;
        const cfg = State.getCfg(s);
        if (cfg.mode === 'off' || !cfg.notifyWindows) return;
        try { getExec()?.pollAlerts(s); } catch (e) { /* ignore */ }
      }, 10000);
    });
  }

  P.mdAddon = P.mdAddon || {};
  P.mdAddon.view = { render: renderView };
})(typeof globalThis !== 'undefined' ? globalThis : this);
