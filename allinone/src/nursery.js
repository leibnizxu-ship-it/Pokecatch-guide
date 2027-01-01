/* PokeCatch小助手 —— 培育屋：蛋的异色预测、亲本选择、重复判定、喂果计划。
 * 纯计算，只读存档。对应游戏 Game 模块的 pensionTick / usePensionBerry / hatchEgg / eggRate。
 */
(function (root) {
  'use strict';
  const PCC = root.PCC = root.PCC || {};
  const { arr, num } = PCC.util;
  const dex = PCC.dex;
  const cfg = () => PCC.data.pension;
  const usesServerEggs=()=>{
    try{return !PCC.data.solo&&!!root.localStorage?.getItem('pokecatch-cloud-user');}
    catch{return false;}
  };
  const nextEggIndex=(s,pen)=>Number.isFinite(pen.laid)?pen.laid:num(s.stats?.hatched,0)+arr(pen.eggs).length;
  const waitingGiftEggs=pen=>arr(pen.wait).filter(entry=>entry?.id!=null&&[].concat(entry.id).length&&
    [].concat(entry.id).every(id=>PCC.data.giftEggIds?.includes(+id)??dex.has(+id)));

  const LEVELS_DEFAULT = [[60,'slots'],[800,'eggs'],[2500,'support'],[6000,'slots'],[13000,'eggs'],[25000,'slots'],[44000,'eggs']];
  const DITTO_SD_DEFAULT = [1.05, 1.08, 1.1, 1.15, 1.2, 1.25, 1.3];
  const HATCH_MONS_DEFAULT = [113, 440, 242];
  const HATCH_TWIN_DEFAULT = [10, 12, 14, 16, 18, 20, 25];
  const LIFT_MONS_DEFAULT = [494];
  const LEVEL_MONS_DEFAULT = [241, 115, 517, 765];
  const LEVEL_V_DEFAULT = [10, 20, 30, 40, 50, 60, 70];
  const ONE_ONLY_DEFAULT = [17201];
  const shinyLocked = id => (cfg().shinyLock || cfg().SHINY_LOCK || [490]).includes(+id);

  const penLevels = (P) => (Array.isArray(P.levels) && P.levels.length ? P.levels : Array.isArray(P.LEVELS) && P.LEVELS.length ? P.LEVELS : LEVELS_DEFAULT);
  const penPlaceLevel = (P, kind, n) => {
    if (n < 2) return 1;
    const levels = penLevels(P);
    let c = 1;
    const idx = levels.findIndex((x) => x[1] === kind && ++c === n);
    return idx >= 0 ? idx + 2 : levels.length + 1;
  };
  function computePenPoints(s, pen, P) {
    const pastPts = num(P.points?.past ?? P.POINTS?.past, 500);
    let pts = Number.isFinite(pen.pts) ? pen.pts : num(s?.stats?.hatched, 0) * pastPts;
    const levels = penLevels(P);
    if (pen.open && typeof pen.open === 'object') {
      for (const [k, v] of Object.entries(pen.open)) {
        const lv = penPlaceLevel(P, k, num(v, 1));
        const req = levels[lv - 2]?.[0] || 0;
        if (req > pts) pts = req;
      }
    }
    return Math.max(0, pts);
  }
  function computePenLevel(s, pen, P) {
    const levels = penLevels(P);
    const pts = computePenPoints(s, pen, P);
    const lv = 1 + levels.filter(([req]) => pts >= req).length;
    return { lv, pts, from: levels[lv - 2]?.[0] || 0, next: levels[lv - 1]?.[0] ?? null };
  }
  function computePenOpen(pen, pts, kind, count, maxCap, P) {
    const byPts = 1 + penLevels(P).filter(([req, k]) => k === kind && pts >= req).length;
    return Math.min(maxCap, Math.max(num(pen.open?.[kind], 1), byPts, count, 1));
  }
  const isMega = id => dex.isMega?.(id) || (+id >= 70000 && +id < 90000);
  function supportRankOf(active, mon, P) {
    if (!mon) return 0;
    const base = Math.max(0, Math.min(5, Math.floor(num(mon.rank, 0))));
    const liftMons = P.supports?.lift?.mons || P.SUPPORTS?.lift?.mons || LIFT_MONS_DEFAULT;
    const hasLift = active.some((x) => x.mon === mon) &&
      active.some((x) => x.mon !== mon && liftMons.includes(dex.baseOf(x.mon.id)));
    return base + (hasLift ? 1 : 0);
  }
  function activeSupportMetrics(s, pen) {
    const P = cfg(), D = PCC.data;
    const penMons = arr(pen?.mons).filter((x) => x && x.mon);
    const layEntry = penMons.find((x) => x.lay) || null;
    const supEntries = penMons.filter((x) => x.sup && !x.lay);
    const guestEntries = penMons.filter((x) => !x.sup);
    // 配对优先使用专位，异色加成只看普通支援位。旧存档里的 Mega 不提供支援。
    const firstDitto = layEntry?.mon || supEntries.find((x) => x.mon.id === D.ditto)?.mon || null;
    const active = supEntries.filter(({mon}) => !isMega(mon.id) && (mon.id !== D.ditto || mon.shiny));
    const shinyDitto = active.find((x) => x.mon.id === D.ditto)?.mon || null;
    const dittoVals = P.supports?.eggs?.v || P.SUPPORTS?.eggs?.v || DITTO_SD_DEFAULT;
    const dittoShinyMult = shinyDitto
      ? (dittoVals[Math.min(dittoVals.length - 1, supportRankOf(active, shinyDitto, P))] || 1)
      : 1;
    const hatchMons = P.supports?.hatch?.mons || P.SUPPORTS?.hatch?.mons || HATCH_MONS_DEFAULT;
    const hatchEntry = active.find((x) => hatchMons.includes(dex.baseOf(x.mon.id))) || null;
    const twinVals = P.supports?.hatch?.two || P.SUPPORTS?.hatch?.two || HATCH_TWIN_DEFAULT;
    const twinRate = hatchEntry
      ? (twinVals[Math.min(twinVals.length - 1, supportRankOf(active, hatchEntry.mon, P))] || 0)
      : 0;
    const levelMons = P.supports?.level?.mons || P.SUPPORTS?.level?.mons || LEVEL_MONS_DEFAULT;
    const levelEntry = active.find((x) => levelMons.includes(dex.baseOf(x.mon.id))) || null;
    const levelVals = P.supports?.level?.v || P.SUPPORTS?.level?.v || LEVEL_V_DEFAULT;
    const hatchLevel = levelEntry
      ? (levelVals[Math.min(levelVals.length - 1, supportRankOf(active, levelEntry.mon, P))] || 0)
      : 0;
    return { layEntry, supEntries, active, guestEntries, firstDitto, dittoShinyMult, twinRate, hatchLevel };
  }

  /* Game.eggRate：一颗蛋的异色概率（sp：亲本是否异色；bx：是否喂过靛莓果；sd：异色百变怪援助倍率） */
  function rateOf(sp, bx, sd = 1) {
    const P = cfg();
    const parent = sp ? (+sp === 2 ? P.parentRate : P.parentRateOld) : 0;
    return (parent ? Math.max(parent, P.shinyRate) : P.shinyRate) * (bx ? P.berryMult : 1) * (sd || 1);
  }

  const shinyConditions=[
    {label:'异色亲本 · 补果',parent:2,berry:1},
    {label:'异色亲本 · 不补',parent:2,berry:0},
    {label:'普通亲本 · 补果',parent:0,berry:1},
    {label:'普通亲本 · 不补',parent:0,berry:0},
  ];

  function shinyQueue(s) {
    if(!s)return {rows:[],message:'等待游戏存档。'};
    if(usesServerEggs())return {rows:[],message:'异色由服务器判定，当前无法预知未来蛋序。'};
    if(!PCC.rng.hasTrainer(s))return {rows:[],message:'存档缺少预测所需的训练家数据。'};
    const a = analyze(s, PCC.now());
    const sd = a.dittoShinyMult;
    const rates = shinyConditions.map(c => rateOf(c.parent, c.berry, sd));
    let k = a.nextBreedK;
    const rows = Array.from({length:12}, () => {
      const row = a.row(k);
      k += row.twin ? 2 : 1;
      const roll = Math.min(row.r0, row.twin?.r0 ?? 1);
      return {k: row.k, twin: row.twin, shiny: rates.map(rate => roll < rate)};
    });
    return {rows, waiting: a.waitingEggs, covered: a.bxCount, sd};
  }

  function shinyQueueHtml(s,showTitle=true){
    const queue=shinyQueue(s);
    const esc=PCC.util.esc;
    const head=showTitle?'<div style="font-weight:700;font-size:14.5px;line-height:1.35;margin-bottom:8px">未来 12 颗蛋 · 异色条件</div>':'';
    const frame='<div style="width:min(100%,420px);font-size:13.5px;line-height:1.45">';
    if(!queue.rows.length)return frame+head+'<div class="meta" style="font-size:13.5px;color:var(--pcc-eq-muted,inherit);opacity:.85">'+esc(queue.message)+'</div></div>';
    const rows=queue.rows.map(row=>{
      const tags=shinyConditions.filter((_,i)=>row.shiny[i]).map(condition=>
        '<span style="display:inline-flex;align-items:center;border-radius:999px;padding:2px 8px;'+
        'background:var(--pcc-eq-tag-bg,#ffdfa3);color:var(--pcc-eq-tag-fg,#4b3217);'+
        'border:1px solid var(--pcc-eq-tag-bd,rgba(180,120,20,0.28));font-size:12.5px;font-weight:600;line-height:1.3;white-space:nowrap">'+
        esc(condition.label)+'</span>').join('');
      return '<li style="display:grid;grid-template-columns:minmax(4.6ch,max-content) minmax(0,1fr);align-items:center;column-gap:8px;'+
        'padding:5px 8px;margin:0;min-height:0;border-radius:7px;background:var(--pcc-eq-row-bg,color-mix(in srgb,currentColor 7%,transparent))">'+
        '<b style="font-size:13.5px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap">#'+row.k+(row.twin?' + #'+row.twin.k:'')+'</b>'+
        (tags?'<span style="display:flex;flex-wrap:wrap;gap:4px 5px">'+tags+'</span>':
          '<span style="font-size:12.5px;color:var(--pcc-eq-muted,inherit);opacity:.78">普通</span>')+'</li>';
    }).join('');
    return frame+head+'<ol style="list-style:none;display:grid;gap:4px;padding:0;margin:0 0 8px">'+rows+'</ol>'+
      '<div class="meta" style="font-size:12.5px;line-height:1.45;color:var(--pcc-eq-muted,inherit);opacity:.88">已覆盖靛莓加成的蛋无需再喂。'+
      (queue.sd>1?' 异色百变怪加成 ×'+queue.sd+'。':'')+
      (queue.covered?' 当前已覆盖接下来 '+queue.covered+' 颗。':'')+
      (queue.waiting?' 已略过 '+queue.waiting+' 颗待入位的赠送蛋。':'')+'</div></div>';
  }

  const QUEUE_PANEL_ID='pcc-egg-shiny-queue';
  const QUEUE_BODY_ID='pcc-egg-shiny-queue-content';
  const QUEUE_STYLE_ID='pcc-egg-shiny-queue-style';
  const QUEUE_POS_KEY='pcc_egg_shiny_queue_pos_v1';
  const QUEUE_DRAG_THRESHOLD=5;
  const QUEUE_VIEWPORT_MARGIN=8;
  const QUEUE_GEN='pcc-eq-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  const INITIAL_HAS_RUNTIME=!!(root.chrome&&root.chrome.runtime&&root.chrome.runtime.id);

  try{
    if(typeof root.__PCC_EGG_QUEUE_TEARDOWN__==='function'){
      root.__PCC_EGG_QUEUE_TEARDOWN__();
    }
  }catch{ /* ignore */ }

  try{
    const htmlEl=root.document&&root.document.documentElement;
    if(htmlEl&&htmlEl.dataset)htmlEl.dataset.pccEggQueueGen=QUEUE_GEN;
    if(root.document&&typeof root.document.querySelectorAll==='function'){
      root.document.querySelectorAll('#'+QUEUE_PANEL_ID+', #'+QUEUE_STYLE_ID).forEach(el=>el.remove());
    }
  }catch{ /* ignore */ }

  let floatingQueue=null;
  let queueStyleEl=null;
  let queueThemeObs=null;
  let queueUnsubPrefs=null;
  let queueResizeBound=false;
  let queueTornDown=false;
  let queueDismissed=false;
  let queueCustomPos=null;
  let queueLastSave=null;
  let queueLastInPension=false;

  function isExtensionContextDead(){
    try{
      if(INITIAL_HAS_RUNTIME){
        return !(root.chrome&&root.chrome.runtime&&root.chrome.runtime.id);
      }
      if(root.chrome&&root.chrome.runtime&&('id' in root.chrome.runtime)&&!root.chrome.runtime.id){
        return true;
      }
    }catch{
      return true;
    }
    return false;
  }

  function isSupersededGeneration(){
    try{
      const gen=root.document&&root.document.documentElement&&root.document.documentElement.dataset&&root.document.documentElement.dataset.pccEggQueueGen;
      return !!(gen&&gen!==QUEUE_GEN);
    }catch{
      return false;
    }
  }

  function isLightTheme(){
    try{
      const el=root.document&&root.document.documentElement;
      if(!el)return false;
      if(el.dataset&&typeof el.dataset.theme==='string')return el.dataset.theme==='light';
      return typeof el.getAttribute==='function'&&el.getAttribute('data-theme')==='light';
    }catch{
      return false;
    }
  }

  function isEmbedNurseryActive(){
    try{
      if(root.PCG_EMBED_NURSERY&&typeof root.PCG_EMBED_NURSERY.isActive==='function'&&root.PCG_EMBED_NURSERY.isActive()){
        return true;
      }
    }catch{ /* ignore */ }
    try{
      if(root.PCG_QOL&&typeof root.PCG_QOL.getPref==='function'&&root.PCG_QOL.getPref('pageEmbeds')!==false){
        return true;
      }
    }catch{ /* ignore */ }
    try{
      const doc=root.document;
      const embedHost=doc&&typeof doc.getElementById==='function'?doc.getElementById('pcg-embed-nursery'):null;
      if(embedHost&&embedHost.isConnected!==false&&!embedHost.hidden){
        return true;
      }
    }catch{ /* ignore */ }
    return false;
  }

  function loadSavedQueuePos(){
    try{
      const raw=root.localStorage&&root.localStorage.getItem(QUEUE_POS_KEY);
      if(!raw)return null;
      const parsed=JSON.parse(raw);
      if(parsed&&Number.isFinite(parsed.left)&&Number.isFinite(parsed.top)){
        return {left:Math.round(parsed.left),top:Math.round(parsed.top)};
      }
    }catch{ /* ignore */ }
    return null;
  }

  function saveQueuePos(pos){
    try{
      if(root.localStorage&&pos&&Number.isFinite(pos.left)&&Number.isFinite(pos.top)){
        root.localStorage.setItem(QUEUE_POS_KEY,JSON.stringify({left:Math.round(pos.left),top:Math.round(pos.top)}));
      }
    }catch{ /* ignore */ }
  }

  function dedupeFloatingNodes(keepPanel,keepStyle){
    try{
      const doc=root.document;
      if(!doc||typeof doc.querySelectorAll!=='function')return;
      doc.querySelectorAll('#'+QUEUE_PANEL_ID).forEach(el=>{
        if(el!==keepPanel)el.remove();
      });
      if(keepStyle!==undefined){
        doc.querySelectorAll('#'+QUEUE_STYLE_ID).forEach(el=>{
          if(el!==keepStyle)el.remove();
        });
      }
    }catch{ /* ignore */ }
  }

  function hideAllFloatingQueues(){
    if(floatingQueue&&floatingQueue.panel){
      floatingQueue.panel.hidden=true;
      dedupeFloatingNodes(floatingQueue.panel);
    }else{
      dedupeFloatingNodes(null);
    }
  }

  function ensureQueueStyle(doc){
    if(queueStyleEl&&queueStyleEl.isConnected!==false){
      dedupeFloatingNodes(floatingQueue&&floatingQueue.panel,queueStyleEl);
      return;
    }
    const fontFamily=(root.PCG_QOL&&root.PCG_QOL.UI_FONT_FAMILY)||
      "'Plus Jakarta Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',system-ui,-apple-system,sans-serif";
    const style=doc.createElement('style');
    style.id=QUEUE_STYLE_ID;
    style.setAttribute('data-pcc-gen',QUEUE_GEN);
    style.textContent=[
      `#${QUEUE_PANEL_ID}[hidden],#${QUEUE_PANEL_ID} [hidden]{display:none!important}`,
      `#${QUEUE_PANEL_ID},#${QUEUE_PANEL_ID} *,#${QUEUE_PANEL_ID} *::before,#${QUEUE_PANEL_ID} *::after{box-sizing:border-box;}`,
      `#${QUEUE_PANEL_ID}{position:fixed;right:14px;bottom:80px;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 68px);z-index:960;`+
        `margin:0;padding:0;text-align:left;max-width:calc(100vw - 16px);width:min(380px,calc(100vw - 16px));`+
        `color:var(--pcc-eq-fg,#eef2ff);background:var(--pcc-eq-bg,rgba(22,28,44,0.96));`+
        `border:1px solid var(--pcc-eq-bd,rgba(124,146,192,0.44));border-radius:14px;`+
        `box-shadow:var(--pcc-eq-shadow,0 10px 28px rgba(0,0,0,0.45),inset 0 1px 0 rgba(255,255,255,0.06));`+
        `font-family:${fontFamily};font-size:14px;line-height:1.45;backdrop-filter:blur(10px);color-scheme:dark;`+
        `--pcc-eq-fg:#eef2ff;--pcc-eq-muted:#a5b4cf;--pcc-eq-bg:rgba(22,28,44,0.96);--pcc-eq-bd:rgba(124,146,192,0.44);`+
        `--pcc-eq-row-bg:rgba(148,163,184,0.11);--pcc-eq-tag-bg:rgba(251,191,36,0.22);--pcc-eq-tag-fg:#fde68a;--pcc-eq-tag-bd:rgba(251,191,36,0.48);`+
        `--pcc-eq-btn-bg:rgba(56,70,102,0.85);--pcc-eq-btn-hover:rgba(74,92,132,0.96);--pcc-eq-btn-bd:rgba(148,163,184,0.38);`+
        `--pcc-eq-close-hover-bg:rgba(248,113,113,0.22);--pcc-eq-close-hover-fg:#fca5a5;}`,
      `#${QUEUE_PANEL_ID} button{min-height:0;min-width:0;margin:0;letter-spacing:normal;text-transform:none;box-shadow:none;}`,
      `#${QUEUE_PANEL_ID} strong{margin:0;padding:0;}`,
      `#${QUEUE_PANEL_ID}[data-theme="light"]{color-scheme:light;`+
        `--pcc-eq-fg:#161e2e;--pcc-eq-muted:#526077;--pcc-eq-bg:rgba(255,255,255,0.97);--pcc-eq-bd:#cbd5e1;`+
        `--pcc-eq-shadow:0 10px 28px rgba(15,23,42,0.14),0 2px 6px rgba(15,23,42,0.06);`+
        `--pcc-eq-row-bg:#f1f5f9;--pcc-eq-tag-bg:#fef3c7;--pcc-eq-tag-fg:#92400e;--pcc-eq-tag-bd:rgba(217,119,6,0.42);`+
        `--pcc-eq-btn-bg:#eef2f7;--pcc-eq-btn-hover:#e2e8f0;--pcc-eq-btn-bd:#cbd5e1;`+
        `--pcc-eq-close-hover-bg:rgba(220,38,38,0.1);--pcc-eq-close-hover-fg:#b91c1c;}`,
      `#${QUEUE_PANEL_ID}.is-collapsed{width:max-content;border-radius:999px;}`,
      `#${QUEUE_PANEL_ID}.is-dragging{opacity:.94;user-select:none!important;}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;`+
        `cursor:grab;user-select:none;touch-action:none;}`,
      `#${QUEUE_PANEL_ID}.is-collapsed .pcc-eq-head{padding:6px 10px 6px 12px;}`,
      `#${QUEUE_PANEL_ID}.is-dragging .pcc-eq-head{cursor:grabbing;}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-head-left{display:inline-flex;align-items:center;gap:6px;min-width:0;}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-grip{font-size:14px;line-height:1;opacity:.62;flex:none;}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-title{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}`,
      `#${QUEUE_PANEL_ID}.is-collapsed .pcc-eq-title{font-size:13.5px;}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-badge{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;`+
        `background:var(--pcc-eq-tag-bg);color:var(--pcc-eq-tag-fg);border:1px solid var(--pcc-eq-tag-bd);`+
        `font-size:12.5px;font-weight:700;line-height:1.3;white-space:nowrap;flex:none;}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-actions{display:inline-flex;align-items:center;gap:6px;flex:none;}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;`+
        `padding:3px 10px;border:1px solid var(--pcc-eq-btn-bd);border-radius:8px;color:var(--pcc-eq-fg);`+
        `background:var(--pcc-eq-btn-bg);font-family:inherit;font-size:13.5px;font-weight:600;line-height:1.3;`+
        `cursor:pointer;white-space:nowrap;transition:background .14s,border-color .14s;}`,
      `#${QUEUE_PANEL_ID}.is-collapsed .pcc-eq-btn{border-radius:999px;padding:2px 10px;}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-btn:hover{background:var(--pcc-eq-btn-hover);}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-close{appearance:none;display:inline-flex;align-items:center;justify-content:center;`+
        `width:26px;height:26px;padding:0;border:1px solid var(--pcc-eq-btn-bd);border-radius:999px;`+
        `background:transparent;color:var(--pcc-eq-muted);font-family:inherit;font-size:15px;font-weight:700;`+
        `line-height:1;cursor:pointer;flex:none;transition:background .14s,color .14s,border-color .14s;}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-close:hover{background:var(--pcc-eq-close-hover-bg);color:var(--pcc-eq-close-hover-fg);border-color:var(--pcc-eq-close-hover-fg);}`,
      `#${QUEUE_PANEL_ID} .pcc-eq-body{max-height:min(56vh,420px);overflow:auto;overscroll-behavior:contain;`+
        `padding:0 12px 10px;scrollbar-width:thin;}`,
    ].join('\n');
    const mountTarget=doc.head||doc.documentElement||doc.body;
    if(mountTarget)mountTarget.appendChild(style);
    queueStyleEl=style;
    dedupeFloatingNodes(floatingQueue&&floatingQueue.panel,queueStyleEl);
  }

  function clampQueuePosition(left,top,panel){
    const docEl=root.document&&root.document.documentElement;
    const vw=Math.max(200,Number(root.innerWidth)||Number(docEl&&docEl.clientWidth)||1280);
    const vh=Math.max(200,Number(root.innerHeight)||Number(docEl&&docEl.clientHeight)||720);
    const rect=panel&&typeof panel.getBoundingClientRect==='function'?panel.getBoundingClientRect():null;
    const isCollapsed=!!(panel&&panel.classList&&panel.classList.contains('is-collapsed'));
    const rawW=(rect&&rect.width>0?rect.width:0)||(panel&&panel.offsetWidth>0?panel.offsetWidth:0)||(isCollapsed?240:380);
    const rawH=(rect&&rect.height>0?rect.height:0)||(panel&&panel.offsetHeight>0?panel.offsetHeight:0)||(isCollapsed?42:340);
    const w=Math.max(80,Math.min(vw-QUEUE_VIEWPORT_MARGIN*2,rawW));
    const h=Math.max(32,Math.min(vh-QUEUE_VIEWPORT_MARGIN*2,rawH));
    const maxLeft=Math.max(QUEUE_VIEWPORT_MARGIN,vw-w-QUEUE_VIEWPORT_MARGIN);
    const maxTop=Math.max(QUEUE_VIEWPORT_MARGIN,vh-h-QUEUE_VIEWPORT_MARGIN);
    const clampedLeft=Number.isFinite(left)?Math.round(Math.min(maxLeft,Math.max(QUEUE_VIEWPORT_MARGIN,left))):maxLeft;
    const clampedTop=Number.isFinite(top)?Math.round(Math.min(maxTop,Math.max(QUEUE_VIEWPORT_MARGIN,top))):maxTop;
    return {left:clampedLeft,top:clampedTop};
  }

  function applyQueuePosition(panel,pos){
    if(!panel||!pos)return;
    const clamped=clampQueuePosition(pos.left,pos.top,panel);
    panel.style.left=clamped.left+'px';
    panel.style.top=clamped.top+'px';
    panel.style.right='auto';
    panel.style.bottom='auto';
    return clamped;
  }

  function syncQueueTheme(){
    if(floatingQueue&&floatingQueue.panel){
      floatingQueue.panel.setAttribute('data-theme',isLightTheme()?'light':'dark');
    }
  }

  function onQueueWindowResize(){
    if(queueTornDown)return;
    if(isExtensionContextDead()||isSupersededGeneration()){
      teardownFloatingQueue();
      return;
    }
    if(floatingQueue&&floatingQueue.panel&&!floatingQueue.panel.hidden&&queueCustomPos){
      applyQueuePosition(floatingQueue.panel,queueCustomPos);
    }
  }

  function attachQueueWatchers(){
    const doc=root.document;
    if(!queueThemeObs&&typeof root.MutationObserver==='function'&&doc&&doc.documentElement){
      queueThemeObs=new root.MutationObserver(()=>{
        if(queueTornDown)return;
        if(isExtensionContextDead()||isSupersededGeneration()){
          teardownFloatingQueue();
          return;
        }
        syncQueueTheme();
      });
      queueThemeObs.observe(doc.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
    }
    if(!queueResizeBound&&typeof root.addEventListener==='function'){
      queueResizeBound=true;
      root.addEventListener('resize',onQueueWindowResize);
    }
    if(!queueUnsubPrefs&&root.PCG_QOL&&typeof root.PCG_QOL.onPrefsChange==='function'){
      queueUnsubPrefs=root.PCG_QOL.onPrefsChange((prefs,changed)=>{
        if(queueTornDown)return;
        if(isExtensionContextDead()||isSupersededGeneration()){
          teardownFloatingQueue();
          return;
        }
        if(!changed||changed.includes('pageEmbeds')){
          if(!prefs||prefs.pageEmbeds!==false){
            hideAllFloatingQueues();
          }else if(queueLastInPension){
            updateShinyQueue(queueLastSave,queueLastInPension);
          }
        }
      });
    }
  }

  function teardownFloatingQueue(){
    if(queueTornDown)return;
    queueTornDown=true;
    if(queueThemeObs){
      try{queueThemeObs.disconnect();}catch{ /* ignore */ }
      queueThemeObs=null;
    }
    if(queueResizeBound&&typeof root.removeEventListener==='function'){
      try{root.removeEventListener('resize',onQueueWindowResize);}catch{ /* ignore */ }
      queueResizeBound=false;
    }
    if(typeof queueUnsubPrefs==='function'){
      try{queueUnsubPrefs();}catch{ /* ignore */ }
      queueUnsubPrefs=null;
    }
    if(floatingQueue){
      try{
        if(floatingQueue.cleanupDrag)floatingQueue.cleanupDrag();
        if(floatingQueue.panel&&floatingQueue.panel.getAttribute('data-pcc-gen')===QUEUE_GEN){
          floatingQueue.panel.remove();
        }
      }catch{ /* ignore */ }
      floatingQueue=null;
    }
    if(queueStyleEl){
      try{
        if(queueStyleEl.getAttribute('data-pcc-gen')===QUEUE_GEN)queueStyleEl.remove();
      }catch{ /* ignore */ }
      queueStyleEl=null;
    }
    if(root.__PCC_EGG_QUEUE_TEARDOWN__===teardownFloatingQueue){
      delete root.__PCC_EGG_QUEUE_TEARDOWN__;
    }
  }

  root.__PCC_EGG_QUEUE_TEARDOWN__=teardownFloatingQueue;

  function updateShinyQueue(s,inPension){
    queueLastSave=s;
    queueLastInPension=!!inPension;
    if(queueTornDown)return;
    if(isExtensionContextDead()||isSupersededGeneration()){
      teardownFloatingQueue();
      return;
    }
    attachQueueWatchers();
    if(isEmbedNurseryActive()||!inPension||queueDismissed){
      hideAllFloatingQueues();
      return;
    }
    const doc=root.document;
    if(!doc||!doc.body)return;
    ensureQueueStyle(doc);

    if(!floatingQueue||floatingQueue.panel.isConnected===false){
      if(floatingQueue&&floatingQueue.cleanupDrag){
        try{floatingQueue.cleanupDrag();}catch{ /* ignore */ }
      }
      dedupeFloatingNodes(null,queueStyleEl);

      const panel=doc.createElement('section');
      const header=doc.createElement('div');
      const headLeft=doc.createElement('div');
      const grip=doc.createElement('span');
      const title=doc.createElement('strong');
      const badge=doc.createElement('span');
      const actions=doc.createElement('div');
      const toggle=doc.createElement('button');
      const closeBtn=doc.createElement('button');
      const body=doc.createElement('div');

      panel.id=QUEUE_PANEL_ID;
      panel.setAttribute('data-pcc-gen',QUEUE_GEN);
      panel.setAttribute('aria-label','未来 12 颗蛋的异色预测');
      panel.setAttribute('data-theme',isLightTheme()?'light':'dark');

      header.className='pcc-eq-head';
      header.title='拖动调整位置';
      headLeft.className='pcc-eq-head-left';
      grip.className='pcc-eq-grip';
      grip.setAttribute('aria-hidden','true');
      grip.textContent='⠿';
      title.className='pcc-eq-title';
      badge.className='pcc-eq-badge';
      badge.hidden=true;

      actions.className='pcc-eq-actions';
      toggle.type='button';
      toggle.className='pcc-eq-btn';
      toggle.setAttribute('aria-controls',QUEUE_BODY_ID);

      closeBtn.type='button';
      closeBtn.className='pcc-eq-close';
      closeBtn.textContent='×';
      closeBtn.title='本次会话关闭浮窗';
      closeBtn.setAttribute('aria-label','关闭未来 12 颗蛋浮窗');

      body.id=QUEUE_BODY_ID;
      body.className='pcc-eq-body';

      let suppressHeaderClick=false;
      let dragState=null;

      function renderBody(saveObj){
        const html=shinyQueueHtml(saveObj,false);
        if(floatingQueue&&floatingQueue.html!==html){
          floatingQueue.html=html;
          body.innerHTML=html;
        }
      }

      function setCollapsed(collapsed){
        const next=!!collapsed;
        body.hidden=next;
        panel.classList.toggle('is-collapsed',next);
        title.textContent=next?'🥚 未来 12 颗蛋':'未来 12 颗蛋 · 异色条件';
        toggle.textContent=next?'展开':'收起';
        toggle.setAttribute('aria-expanded',String(!next));
        if(!next){
          renderBody(queueLastSave);
        }
        if(queueCustomPos){
          applyQueuePosition(panel,queueCustomPos);
        }
      }

      function onPointerMove(ev){
        if(!dragState)return;
        if(dragState.pointerId!=null&&ev.pointerId!=null&&ev.pointerId!==dragState.pointerId)return;
        const cx=Number(ev.clientX),cy=Number(ev.clientY);
        if(!Number.isFinite(cx)||!Number.isFinite(cy))return;
        const dx=cx-dragState.startX,dy=cy-dragState.startY;
        if(!dragState.dragging){
          if(Math.hypot(dx,dy)<QUEUE_DRAG_THRESHOLD)return;
          dragState.dragging=true;
          panel.classList.add('is-dragging');
          try{if(header.setPointerCapture&&ev.pointerId!=null)header.setPointerCapture(ev.pointerId);}catch{ /* ignore */ }
        }
        if(typeof ev.preventDefault==='function')ev.preventDefault();
        const clamped=applyQueuePosition(panel,{left:dragState.origLeft+dx,top:dragState.origTop+dy});
        if(clamped)dragState.lastPos=clamped;
      }

      function endDrag(ev){
        if(!dragState)return;
        if(ev&&dragState.pointerId!=null&&ev.pointerId!=null&&ev.pointerId!==dragState.pointerId)return;
        const finished=dragState;
        dragState=null;
        if(typeof root.removeEventListener==='function'){
          root.removeEventListener('pointermove',onPointerMove);
          root.removeEventListener('pointerup',endDrag);
          root.removeEventListener('pointercancel',endDrag);
        }
        panel.classList.remove('is-dragging');
        if(finished.dragging){
          try{if(header.releasePointerCapture&&finished.pointerId!=null)header.releasePointerCapture(finished.pointerId);}catch{ /* ignore */ }
          suppressHeaderClick=true;
          const schedule=typeof root.setTimeout==='function'?root.setTimeout.bind(root):(typeof setTimeout==='function'?setTimeout:null);
          if(schedule)schedule(()=>{suppressHeaderClick=false;},0);
          if(finished.lastPos){
            queueCustomPos=finished.lastPos;
            saveQueuePos(queueCustomPos);
          }
        }
      }

      header.addEventListener('pointerdown',(ev)=>{
        if(ev.button!=null&&ev.button!==0)return;
        if(ev.target&&typeof ev.target.closest==='function'&&ev.target.closest('button'))return;
        const cx=Number(ev.clientX),cy=Number(ev.clientY);
        if(!Number.isFinite(cx)||!Number.isFinite(cy))return;
        const rect=typeof panel.getBoundingClientRect==='function'?panel.getBoundingClientRect():null;
        const origLeft=rect&&Number.isFinite(rect.left)?rect.left:(parseFloat(panel.style.left)||0);
        const origTop=rect&&Number.isFinite(rect.top)?rect.top:(parseFloat(panel.style.top)||0);
        dragState={pointerId:ev.pointerId,startX:cx,startY:cy,origLeft,origTop,dragging:false,lastPos:null};
        if(typeof root.addEventListener==='function'){
          root.addEventListener('pointermove',onPointerMove);
          root.addEventListener('pointerup',endDrag);
          root.addEventListener('pointercancel',endDrag);
        }
      });

      header.addEventListener('click',(ev)=>{
        if(suppressHeaderClick){
          suppressHeaderClick=false;
          ev.stopPropagation();
          return;
        }
        if(ev.target&&typeof ev.target.closest==='function'&&ev.target.closest('button'))return;
        if(body.hidden)setCollapsed(false);
      });

      toggle.addEventListener('click',(ev)=>{
        ev.stopPropagation();
        setCollapsed(!body.hidden);
      });

      closeBtn.addEventListener('click',(ev)=>{
        ev.stopPropagation();
        queueDismissed=true;
        setCollapsed(true);
        hideAllFloatingQueues();
      });

      headLeft.append(grip,title,badge);
      actions.append(toggle,closeBtn);
      header.append(headLeft,actions);
      panel.append(header,body);
      doc.body.append(panel);

      floatingQueue={
        panel,
        header,
        body,
        badge,
        toggle,
        closeBtn,
        html:null,
        setCollapsed,
        renderBody,
        cleanupDrag:()=>endDrag(null),
      };

      // Default collapsed on creation
      setCollapsed(true);
      queueCustomPos=queueCustomPos||loadSavedQueuePos();
      if(queueCustomPos){
        applyQueuePosition(panel,queueCustomPos);
      }
      dedupeFloatingNodes(panel,queueStyleEl);
    }

    const {panel,body,badge,renderBody}=floatingQueue;
    syncQueueTheme();
    dedupeFloatingNodes(panel,queueStyleEl);
    panel.hidden=false;

    const q=shinyQueue(s);
    const shinyHits=q.rows.reduce((acc,r)=>acc+(r.shiny.some(Boolean)?1:0),0);
    if(shinyHits>0){
      const label='✨'+shinyHits;
      if(badge.textContent!==label)badge.textContent=label;
      badge.hidden=false;
    }else{
      badge.hidden=true;
    }

    if(body.hidden)return;
    renderBody(s);
  }

  /* 任务宝可梦（花岩怪、洛托姆及五形态）是否已完成对应任务：Game.ao / Game.Lo */
  function questKey(id) {
    const qk = PCC.data.questKeys || {};
    return qk[id] || qk[dex.head(id)] || '';
  }
  function questDone(s, id) {
    const k = questKey(id);
    return !!(k && s && s.adv && s.adv.gifts && s.adv.gifts[k]);
  }
  function questEggBlocked(s, W, mon) {
    const P = cfg(), q = P.questEgg || [];
    const head = dex.head(mon.id);
    if (q.indexOf(head) < 0) return false;
    return !(questDone(s, mon.id) && questDone(s, W ? W.famHead(mon.id) : dex.baseOf(mon.id)));
  }

  function nurseWait(mon,s,W){
    const nurse=cfg().nurse;
    if(!nurse||!s||!W?.regionDone('kalos')||dex.baseOf(mon.id)!==nurse)return false;
    const same=s.mega?.[mon.shiny?'s':'g']?.audinite;
    if((+same?.[0]||0)+(+same?.[1]||0)>0)return false;
    return arr(s.pension?.mons).some(x=>!x.sup&&x.mon&&x.mon!==mon&&x.mon.uid!==mon.uid&&x.mon.id!==PCC.data.ditto);
  }

  /* Game.noEgg / Game.canLay：这只住客能不能生蛋（isMaker：是否为培育屋里第一只百变怪） */
  function canLay(mon, s, W, isMaker) {
    const P = cfg(), D = PCC.data;
    if (!mon) return false;
    // 兼容旧调用签名 canLay(mon)：未传 isMaker 时按旧语义把百变怪当配对位；传了 isMaker 时只有第一只百变怪不能生蛋
    if (isMaker === undefined ? mon.id === D.ditto : isMaker) return false;
    const head = dex.head(mon.id);
    if (mon.noEgg||P.noEggForms?.includes(mon.id)||nurseWait(mon,s,W)) return false;
    if (P.noEgg.indexOf(head) >= 0) {
      const q = P.questEgg || [];
      if (q.indexOf(head) < 0) return false;
      if (s && questEggBlocked(s, W, mon)) return false;
    }
    return dex.tier(head) < 3 || P.lays[mon.id] != null;
  }
  function whyNot(mon, s, W, isMaker) {
    const P = cfg(), D = PCC.data;
    if (isMaker === undefined ? mon.id === D.ditto : isMaker) return '';
    const head = dex.head(mon.id);
    if (mon.noEgg||P.noEggForms?.includes(mon.id)) return '当前形态不能生蛋';
    if(nurseWait(mon,s,W))return '正在累计差不多娃娃进化石的孵化次数，暂不参与选亲';
    if (P.noEgg.indexOf(head) >= 0) {
      const q = P.questEgg || [];
      if (q.indexOf(head) >= 0) return s && questEggBlocked(s, W, mon) ? '完成对应任务后才能生蛋' : '';
      return '这个种类不能生蛋';
    }
    if (!(dex.tier(head) < 3 || P.lays[mon.id] != null)) return '传说宝可梦不能生蛋';
    return '';
  }

  /* 蛋里是什么：PENSION.LAYS → 形态自带的蛋 → 进化链最初形态（Game.famHead） */
  function eggSpecies(W, parentId) {
    const P = cfg(), F = PCC.data.forms;
    if (P.lays[parentId] != null) return P.lays[parentId];
    if (F.egg[parentId] != null) return F.egg[parentId];
    return W.famHead(parentId);
  }

  function singleEggShiny(s, egg) {
    if (!egg) return false;
    const locked = shinyLocked(egg.id);
    if (!locked && Number.isInteger(egg.so)) return egg.so === 1;
    if ('shiny' in egg) return !!egg.shiny;
    if (locked) return false;
    if (PCC.data.solo && PCC.rng.hasTrainer(s) && Number.isInteger(egg.k))
      return PCC.rng.roll(s, 'egg', egg.k, 0) < rateOf(egg.sp, egg.bx, egg.sd);
    return null;
  }

  function twinEggView(egg) {
    if (!egg || !egg.two || typeof egg.two !== 'object') return null;
    const out = Object.assign({}, egg, { two: null, so: undefined, sg: undefined, sig: undefined, bx: egg.two.bx, k: egg.two.k, uid: egg.two.uid });
    if ('so' in egg.two) out.so = egg.two.so;
    if ('shiny' in egg.two) out.shiny = egg.two.shiny;
    else delete out.shiny;
    return out;
  }

  /* 当前孵化器里一颗蛋（含双胞胎副蛋）是否异色（优先沿用已经结算的结果，单机版按本地蛋序号判定） */
  function eggShiny(s, egg) {
    const first = singleEggShiny(s, egg);
    const twinObj = twinEggView(egg);
    if (twinObj) {
      const second = singleEggShiny(s, twinObj);
      if (first === true || second === true) return true;
      if (first === false && second === false) return false;
      return null;
    }
    return first;
  }

  /* 孵出来会不会被当成重复换成经验。null = 说不准（飘浮泡泡的形态取决于孵化时的天气）。 */
  function hatchId(s,egg){
    // 性别形态由已生成的蛋 UID 决定。天气形态要到孵化时才能确定。
    const alt=PCC.data.forms.female?.[egg.id];
    if(alt&&egg.uid&&PCC.rng.hasTrainer(s))return PCC.rng.roll(s,'female','h'+egg.uid,0)<.5?alt:egg.id;
    return egg.id;
  }
  function eggDup(s, W, egg, shiny) {
    const D = PCC.data;
    if (D.forms.weather.indexOf(egg.id) >= 0) return null;
    const home = egg.reg || (egg.place && D.eggPlaces[egg.place]) || W.homeHere();
    return W.isDup({ uid: 'pcc-egg', id: egg.id, shiny: !!shiny, reg: W.homeKey(home) });
  }

  let staticCache = { s: null, data: null, cloud: false, base: null };
  let callCache = { s: null, data: null, cloud: false, now: -1, out: null };

  function analyze(s, now) {
    if (!s || typeof s !== 'object') return { ready: false, why: '还没读到游戏存档' };
    const serverEggs=usesServerEggs();
    if (callCache.out && callCache.s === s && callCache.data === PCC.data && callCache.cloud === serverEggs && callCache.now === now) {
      return callCache.out;
    }
    const P = cfg(), D = PCC.data, W = PCC.world(s);
    const pen = s.pension || { mons: [], eggs: [] };
    let st = staticCache.base;
    if (!st || staticCache.s !== s || staticCache.data !== D || staticCache.cloud !== serverEggs) {
      const supInfo = activeSupportMetrics(s, pen);
      const { layEntry, supEntries, active, guestEntries, firstDitto, dittoShinyMult, twinRate, hatchLevel } = supInfo;
      const layDitto = layEntry ? {
        mon: layEntry.mon, name: dex.name(layEntry.mon.id), shiny: !!layEntry.mon.shiny, ditto: true, eggMaker: true, lay: true,
      } : null;
      const residents = guestEntries.map((x, i) => ({
        mon: x.mon, pos: i + 1, name: dex.name(x.mon.id), shiny: !!x.mon.shiny, ditto: x.mon.id === D.ditto,
        eggMaker: false, lays: canLay(x.mon, s, W, false), why: whyNot(x.mon, s, W, false),
      }));
      const supports = supEntries.map((x, i) => {
        const isMaker = !!firstDitto && x.mon === firstDitto;
        const effRank = supportRankOf(active, x.mon, P);
        const baseRank = Math.max(0, Math.min(5, Math.floor(num(x.mon.rank, 0))));
        return {
          mon: x.mon, pos: i + 1, name: dex.name(x.mon.id), shiny: !!x.mon.shiny, ditto: x.mon.id === D.ditto,
          eggMaker: isMaker, rank: effRank, lifted: effRank > baseRank, mega: isMega(x.mon.id),
        };
      });
      const hasDitto = !!firstDitto;
      const layers = residents.filter((r) => r.lays);
      const eggList = arr(pen.eggs);
      // Game.penLevel & Game.penOpen
      const penLevel = computePenLevel(s, pen, P);
      const supMax = num(P.support ?? P.SUPPORT, 2);
      const capacity = computePenOpen(pen, penLevel.pts, 'eggs', eggList.length, P.incubator, P);
      const slotsOpen = computePenOpen(pen, penLevel.pts, 'slots', residents.length, P.slots, P);
      const supportOpen = computePenOpen(pen, penLevel.pts, 'support', supports.length, supMax, P);
      const baseEggs = eggList.map((egg, i) => {
        const firstShiny = singleEggShiny(s, egg);
        const twinObj = twinEggView(egg);
        const twinShiny = twinObj ? singleEggShiny(s, twinObj) : null;
        const shiny = eggShiny(s, egg), id = hatchId(s, egg);
        const hatchAt = num(egg.hatchAt, 0);
        const sd = egg.sd ? +egg.sd : 1;
        const hl = egg.hl ? Math.max(0, Math.floor(+egg.hl)) : 0;
        const two = twinObj ? {
          uid: String(egg.two.uid ?? ''),
          k: Number.isInteger(egg.two.k) ? egg.two.k : null,
          bx: !!egg.two.bx,
          shiny: twinShiny,
          rate: shinyLocked(egg.id) ? 0 : rateOf(egg.sp, egg.two.bx, sd),
        } : null;
        return {
          egg, uid: String(egg.uid), slot: i + 1, k: Number.isInteger(egg.k) ? egg.k : null, id, name: dex.name(id), parentId: egg.pa?.id, weather: D.forms.weather.includes(egg.id),
          shiny, firstShiny, rate: shinyLocked(egg.id) ? 0 : rateOf(egg.sp, egg.bx, sd), hatchAt, bx: !!egg.bx, sp: egg.sp ? +egg.sp : 0, sd, hl, two,
          dup: shiny == null ? null : eggDup(s, W, { ...egg, id }, shiny),
        };
      });
      const full = baseEggs.length >= capacity;
      const goal = layers.length ? P.eggMin * 60000 : 0;                    // Game.pensionEggGoal
      const breeding = hasDitto && goal > 0;
      // Game 的产蛋计数：laid 缺失时按「已孵化数 + 孵化器里的蛋」补
      const nextK=nextEggIndex(s,pen);
      const items = s.items || {};
      const berries = {};
      Object.keys(P.berries).forEach((id) => { berries[id] = Math.max(0, Math.floor(num(items[id], 0))); });
      const bxCount = Math.max(0, Math.floor(num(pen.bx, 0)));
      const waiting=waitingGiftEggs(pen);
      const waitingEggs = waiting.length;
      const gifts=waiting.map((v,i)=>{
        const k=nextK+i,pool=arr(v.id),id=Array.isArray(v.id)&&PCC.rng.hasTrainer(s)?pool[Math.floor(PCC.rng.roll(s,'egg',k,1)*pool.length)]:v.id;
        return {id,k,shiny:eggShiny(s,{id,k})};
      });
      st = {
        hasDitto, layDitto, residents, guests: residents, supports, layers, baseEggs, capacity, slotsOpen, supportOpen,
        dittoShinyMult, twinRate, hatchLevel, penLevel,
        full, goal, breeding, nextK, berries,
        bx: bxCount > 0, bxCount, bxMax: P.berryMax || 1, waitingEggs, gifts, nextBreedK:nextK+waitingEggs, serverEggs,
        shinyBerry: Math.max(0, Math.floor(num(items[P.shinyBerry], 0))),
        canPredict: !serverEggs&&PCC.rng.hasTrainer(s),
        why: !hasDitto ? '培育屋里没有百变怪' : !layers.length ? '没有能生蛋的住客' : '',
      };
      staticCache = { s, data: D, cloud: serverEggs, base: st };
    }
    const eggs = st.baseEggs.map((e) => Object.assign({}, e, { ready: now >= e.hatchAt }));
    // 存档里的进度只在游戏每 5 秒的 tick 时更新，这里按 tick 时刻往后推
    const tick = num(pen.tick, now);
    let progress = num(pen.egg, 0);
    if (num(pen.eggGoal, 0) > 0 && st.goal > 0 && pen.eggGoal !== st.goal) progress = Math.min(progress * st.goal / pen.eggGoal, st.goal);
    if (st.breeding) progress = Math.min(st.goal, progress + Math.max(0, now - tick));
    const remaining = st.breeding ? Math.max(0, st.goal - progress) : null;
    const out = {
      ready: true, hasDitto: st.hasDitto, layDitto: st.layDitto, residents: st.residents, guests: st.guests, supports: st.supports, layers: st.layers,
      eggs, capacity: st.capacity, slotsOpen: st.slotsOpen, supportOpen: st.supportOpen,
      dittoShinyMult: st.dittoShinyMult, twinRate: st.twinRate, hatchLevel: st.hatchLevel, penLevel: st.penLevel,
      full: st.full, breeding: st.breeding, goal: st.goal, progress, remaining,
      layAt: st.breeding && !st.full ? now + remaining : null, readyAt: st.breeding ? now + remaining : null,
      nextK: st.nextK, bx: st.bx, bxCount: st.bxCount, bxMax: st.bxMax, waitingEggs: st.waitingEggs,gifts:st.gifts,nextBreedK:st.nextBreedK,
      serverEggs: st.serverEggs, berries: st.berries, shinyBerry: st.shinyBerry, canPredict: st.canPredict, why: st.why,
    };
    out.row = (k) => forecastRow(s, W, out, k);
    callCache = { s, data: D, cloud: serverEggs, now, out };
    return out;
  }

  /* 第 k 颗蛋的预测。产蛋时游戏掷两次骰：sub 1 选亲本，sub 0 决定异色；若存在吉利蛋系援助，再用 two 判定是否双胞胎。 */
  function forecastRow(s, W, a, k) {
    const P = cfg();
    const sd = a.dittoShinyMult || 1;
    const r0 = PCC.rng.roll(s, 'egg', k, 0);
    const r1 = PCC.rng.roll(s, 'egg', k, 1);
    const n = a.layers.length;
    const pick = n ? Math.floor(r1 * n) : -1;
    const parent = n ? a.layers[pick] : null;
    const sp = parent && parent.shiny ? 2 : 0;
    let eggId=parent?eggSpecies(W,parent.mon.id):null;
    const special=P.spiky;
    if(special&&eggId===special.egg&&special.parents.includes(parent?.mon.id)&&
       PCC.rng.roll(s,'egg',k,2)<special.rate)eggId=special.form;
    const locked = shinyLocked(eggId);
    const natural = !locked && r0 < rateOf(sp, 0, sd);
    const berry = !locked && r0 < rateOf(sp, 1, sd);
    const oneOnly = P.oneOnly || P.ONE_ONLY || ONE_ONLY_DEFAULT;
    const twinRate = a.twinRate || 0;
    const isTwin = twinRate > 0 && !(eggId != null && oneOnly.includes(+eggId)) && (PCC.rng.roll(s, 'two', k, 0) * 100 < twinRate);
    let twin = null;
    if (isTwin) {
      const k2 = k + 1;
      const r02 = PCC.rng.roll(s, 'egg', k2, 0);
      const nat2 = !locked && r02 < rateOf(sp, 0, sd);
      const ber2 = !locked && r02 < rateOf(sp, 1, sd);
      twin = {
        k: k2, r0: r02,
        natural: nat2, berry: ber2, berryOnly: !nat2 && ber2,
        ifNormal: [r02 < rateOf(0, 0, sd), r02 < rateOf(0, 1, sd)],
        ifShiny: [r02 < rateOf(2, 0, sd), r02 < rateOf(2, 1, sd)],
      };
    }
    const maxLayers = Math.max(1, P.slots || 4);
    return {
      k, r0, r1, pick, parent, sp, sd,
      eggId,
      natural, berry, berryOnly: !natural && berry,
      twin,
      // 假设换成另一种亲本时的结果，用来安排阵容
      ifNormal: [r0 < rateOf(0, 0, sd), r0 < rateOf(0, 1, sd)],
      ifShiny: [r0 < rateOf(2, 0, sd), r0 < rateOf(2, 1, sd)],
      // 住客数量变化时会选中第几位（专位和支援位均不占住客名额）
      pickFor: [1, 2, 3, 4].filter((x) => x <= maxLayers).map((x) => Math.floor(r1 * x) + 1),
    };
  }

  /* 未来 count 颗蛋（按产蛋事件计，双胞胎一次消耗 2 个 k 与 2 层靛莓覆盖），外加往后找到的最近命中。 */
  function forecast(a, count, scan) {
    if (!a.ready || !a.canPredict) return { rows: [], next: {} };
    const rows = [];
    let curK = a.nextBreedK ?? a.nextK;
    let bxRem = a.bxCount || 0;
    for (let i = 0; i < count; i++) {
      const row = a.row(curK);
      row.n = i + 1;
      row.covered = bxRem > 0;
      if (bxRem > 0) bxRem--;
      if (row.twin) {
        row.twin.covered = bxRem > 0;
        if (bxRem > 0) bxRem--;
        row.twin.charged = row.twin.natural || (row.twin.covered && row.twin.berryOnly);
        curK += 2;
      } else {
        curK += 1;
      }
      row.charged = row.natural || (row.covered && row.berryOnly) || Boolean(row.twin && row.twin.charged);
      rows.push(row);
    }
    const next = { natural: null, berryOnly: null, shinyParent: null, shinyParentBerry: null, normal: null, normalBerry: null };
    const limit = Math.max(count, scan || 20000);
    let scanK = a.nextBreedK ?? a.nextK;
    let scanBx = a.bxCount || 0;
    for (let i = 0; i < limit; i++) {
      const row = i < rows.length ? rows[i] : a.row(scanK);
      const cov1 = scanBx > 0;
      if (scanBx > 0) scanBx--;
      const cov2 = row.twin ? (scanBx > 0) : false;
      if (row.twin && scanBx > 0) scanBx--;
      scanK += row.twin ? 2 : 1;

      if (a.layers.length) {
        if (!next.natural && (row.natural || row.twin?.natural)) next.natural = { n: i + 1, k: row.natural ? row.k : row.twin.k };
        if (!next.berryOnly && ((!cov1 && row.berryOnly) || (row.twin && !cov2 && row.twin.berryOnly))) {
          next.berryOnly = { n: i + 1, k: (!cov1 && row.berryOnly) ? row.k : row.twin.k };
        }
      }
      if (!next.normal && (row.ifNormal[0] || row.twin?.ifNormal[0])) {
        next.normal = { n: i + 1, k: row.ifNormal[0] ? row.k : row.twin.k };
      }
      if (!next.normalBerry && (row.ifNormal[1] || row.twin?.ifNormal[1])) {
        next.normalBerry = { n: i + 1, k: row.ifNormal[1] ? row.k : row.twin.k };
      }
      if (!next.shinyParent && (row.ifShiny[0] || row.twin?.ifShiny[0])) {
        next.shinyParent = { n: i + 1, k: row.ifShiny[0] ? row.k : row.twin.k };
      }
      if (!next.shinyParentBerry && (row.ifShiny[1] || row.twin?.ifShiny[1])) {
        next.shinyParentBerry = { n: i + 1, k: row.ifShiny[1] ? row.k : row.twin.k };
      }
      if ((!a.layers.length || (next.natural && next.berryOnly)) && next.normal && next.normalBerry && next.shinyParent && next.shinyParentBerry) break;
    }
    return { rows, next };
  }

  /* 每一种能下蛋的宝可梦（你手上有的）在培育屋里最早第几颗蛋是异色。
   * 游戏的规则：第 k 颗蛋异不异色只看 roll(k, 0) 有没有小于这颗蛋的异色率，而异色率只看「选中的亲本是不是异色」、「百变怪有没有吃靛莓果」和「异色百变怪援助倍率」，
   * 和种类无关（Game.eggRate 里的地区异色率是常数）。所以只放一只能生蛋的 + 百变怪时，每一种最早的普通异色蛋都是同一颗；
   * 不同的是：手上有没有它家族的异色亲本、背包里有没有靛莓果、孵出来会不会因为已经有异色而换成经验、现在的住客下它排第几颗。
   * 别处来的蛋（路上捡的燃烧虫的蛋等）也占一个序号，会让之后的蛋往后挪一颗。 */
  function bySpecies(s, a, scan) {
    if (!a.ready || !a.canPredict) return null;
    const P = cfg(), W = PCC.world(s), limit = scan || 30000;
    const sd = a.dittoShinyMult || 1;
    const rates = { plain: rateOf(0, 0, sd), berry: rateOf(0, 1, sd), sp: rateOf(2, 0, sd), spBerry: rateOf(2, 1, sd) };
    const first = { plain: null, berry: null, sp: null, spBerry: null };
    const now = {};
    const want = new Set(a.layers.map(r => eggSpecies(W, r.mon.id)));
    const berryIndex = {};
    let k = a.nextBreedK ?? a.nextK;
    for (let i = 0; i < limit; i++) {
      const row = a.row(k);
      for (const key of Object.keys(first)) {
        if (first[key] != null) continue;
        const hit = row.r0 < rates[key] ? row : row.twin?.r0 < rates[key] ? row.twin : null;
        if (!hit) continue;
        first[key] = i + 1;
        berryIndex[key] = hit.k - (a.nextBreedK ?? a.nextK) + 1;
      }
      if ((row.natural || row.twin?.natural) && row.eggId != null && !now[row.eggId]) {
        now[row.eggId] = i + 1;
        want.delete(row.eggId);
      }
      if (!want.size && first.plain != null && first.sp != null) break;
      k += row.twin ? 2 : 1;
    }
    // 手上的（队伍、电脑、培育屋、地下通道）按蛋的种类归在一起；位于专位/支援位的百变怪不可作为住客产蛋
    const owned = W.ownedMons();
    const dittoCount = owned.filter((m) => m.id === PCC.data.ditto).length;
    const penSupDittoUids = new Set(
      arr(s.pension?.mons)
        .filter((x) => x && (x.sup || x.lay) && x.mon && x.mon.id === PCC.data.ditto)
        .map((x) => x.mon.uid)
    );
    const groups = new Map();
    for (const m of owned) {
      const isMaker = m.id === PCC.data.ditto && (dittoCount < 2 || penSupDittoUids.has(m.uid));
      if (!canLay(m, s, W, isMaker)) continue;
      const egg = eggSpecies(W, m.id);
      let g = groups.get(egg);
      if (!g) groups.set(egg, g = { egg, parents: [], shinyParent: false, reg: m.reg, inPen: false });
      if (g.parents.indexOf(m.id) < 0) g.parents.push(m.id);
      if (m.shiny) g.shinyParent = true;
    }
    for (const r of a.layers) { const g = groups.get(eggSpecies(W, r.mon.id)); if (g) g.inPen = true; }
    const eggMs = P.eggMin * 60000, lead = a.breeding && !a.full ? a.remaining : eggMs;
    const at = (n) => (n == null ? null : lead + (n - 1) * eggMs);
    const berries = a.shinyBerry;
    const list = [...groups.values()].map((g) => {
      const opts = [];
      if (first.plain != null) opts.push({ how: 'plain', n: first.plain });
      if (first.berry != null && (berries > 0||berryIndex.berry<=a.bxCount)) opts.push({ how: 'berry', n: first.berry });
      if (g.shinyParent && first.sp != null) opts.push({ how: 'sp', n: first.sp });
      if (g.shinyParent && first.spBerry != null && (berries > 0||berryIndex.spBerry<=a.bxCount)) opts.push({ how: 'spBerry', n: first.spBerry });
      opts.sort((x, y) => x.n - y.n);
      const best = opts[0] || null;
      const dup = eggDup(s, W, { id: g.egg, reg: g.reg }, true);
      return Object.assign(g, { best, ms: best ? at(best.n) : null, now: g.inPen && now[g.egg] ? now[g.egg] : null, nowMs: g.inPen && now[g.egg] ? at(now[g.egg]) : null, dup });
    });
    list.sort((x, y) => ((x.dup === true) - (y.dup === true)) || ((x.best ? x.best.n : 1e9) - (y.best ? y.best.n : 1e9)) || (dex.num(x.egg) - dex.num(y.egg)));
    return { list, first, rates, eggMs, lead, berries, nextK: a.nextBreedK??a.nextK, scan: limit };
  }

  /* 挑加速果：不超过剩余时间的最大一颗；都超过时由 allowOverflow 决定是否用最小的一颗。 */
  function pickSpeedBerry(a, kind, allowOverflow) {
    const P = cfg();
    const ids = (kind && kind !== 'auto' ? [kind] : Object.keys(P.berries)).filter((id) => a.berries[id] > 0);
    if (!ids.length) return null;
    const ms = (id) => P.berries[id] * 60000;
    if (kind && kind !== 'auto') return allowOverflow || ms(kind) <= a.remaining ? { id: kind, ms: ms(kind) } : null;
    const fit = ids.filter((id) => ms(id) <= a.remaining).sort((x, y) => ms(y) - ms(x));
    if (fit.length) return { id: fit[0], ms: ms(fit[0]) };
    if (!allowOverflow) return null;
    const small = ids.sort((x, y) => ms(x) - ms(y))[0];
    return { id: small, ms: ms(small) };
  }

  /* 自动模式下一步该做什么。只做决定，不碰页面。
   * opt：{ shiny, speed, collect, kind, overflow, spare } */
  function plan(a, opt) {
    if (!a.ready) return { act: 'idle', note: a.why || '读不到培育屋数据' };
    // 1. 自动喂靛莓果：有百变怪且当前未生效时，抢在收蛋/催蛋前喂一颗
    if (opt.shiny && a.hasDitto && a.shinyBerry > 0 && !a.bx) {
      return { act: 'shiny', note: '给百变怪喂靛莓果' };
    }
    // 2. 收蛋（跳过因服务端冷却/断网暂时退避的蛋）
    if (opt.collect) {
      const skip = opt.skipEggs || {};
      const ready = a.eggs.find((e) => e.ready && !skip[e.uid]);
      if (ready) return { act: 'collect', uid: ready.uid, k: ready.k, note: '收取成熟的蛋' };
    }
    const idle = (note) => ({ act: 'idle', note: note || '没有要做的事' });
    // 3. 催蛋
    if (opt.speed) {
      if (!a.breeding) return idle(a.why || '现在不会生蛋');
      if (a.full) return idle('孵化器已满，暂停催蛋');
      // 玩家要留几个蛋位空着（给别处得来的蛋、或者想自己掌握的蛋留地方）：空位只剩这么多就不再催
      const spare = Math.max(0, Math.min(3, +opt.spare || 0));
      if (spare && a.capacity - a.eggs.length <= spare) return idle('按设置留 ' + spare + ' 个蛋位空着（现在 ' + a.eggs.length + ' / ' + a.capacity + '），暂停催蛋');
      if (a.remaining <= 0) return idle('新蛋马上生成');
      const berry = pickSpeedBerry(a, opt.kind, opt.overflow);
      if (berry) return { act: 'speed', id: berry.id, ms: berry.ms, note: '喂' + dex.itemName(berry.id) };
      const any = Object.keys(a.berries).some((id) => a.berries[id] > 0);
      return idle(any ? '离下一颗蛋不足一颗果子的时间，等它自然生成' : '加速果用完了');
    }
    return idle('');
  }

  // 计算到下一颗蛋为止的用量，和自动化共用同一个选择函数。预览不消耗道具。
  // 只将明确填写的数字 0 解释为不限量。剩余额度仅在计算时使用，不写入存档。
  function fruitLeft(cfg,used=0){
    if(cfg.fruitMax===0)return Infinity;
    const limit=Number(cfg.fruitMax);
    return Number.isInteger(limit)&&limit>0?Math.max(0,Math.min(999,limit)-used):0;
  }
  function nextFruit(a,cfg,used=0){
    if(!a?.breeding||a.full||a.remaining<=0||!fruitLeft(cfg,used))return null;
    const keep=Math.max(0,+cfg.keep||0),id=PCC.data.pension.shinyBerry;
    const certain=a.canPredict&&!a.serverEggs&&!a.waitingEggs;
    if(cfg.myrte&&!a.bx&&a.shinyBerry>keep&&(!cfg.spareBerry||certain&&a.row(a.nextK).berryOnly))return {kind:'myrte',id,ms:0};
    if(!cfg.speed)return null;
    const berries=Object.fromEntries(Object.entries(a.berries).map(([k,v])=>[k,Math.max(0,v-keep)]));
    const x=pickSpeedBerry({...a,berries},'auto',false);
    return x?{...x,kind:'speed'}:null;
  }
  function fruitPlan(a,cfg,used=0){
    if(!a?.ready)return null;
    const x={...a,berries:{...a.berries}},items={};
    let total=0,saved=0;
    // 每次都按实际可喂库存和剩余进度检查，避免最后一颗溢出。
    while(total<Math.min(999,fruitLeft(cfg,used))){
      const f=nextFruit(x,cfg,total+used);if(!f)break;
      items[f.id]=(items[f.id]||0)+1;total++;
      if(f.kind==='myrte'){x.bx=true;x.shinyBerry--;}
      else{x.berries[f.id]--;x.remaining-=f.ms;saved+=f.ms;}
    }
    return {items,total,saved,remaining:x.remaining,charged:x.bx};
  }


  PCC.nursery = { fruitLeft,nextFruit,fruitPlan,analyze, forecast, bySpecies, plan, rateOf, canLay, eggShiny, eggSpecies, pickSpeedBerry,
    shinyQueue,shinyQueueHtml,updateShinyQueue };
})(typeof globalThis !== 'undefined' ? globalThis : this);
