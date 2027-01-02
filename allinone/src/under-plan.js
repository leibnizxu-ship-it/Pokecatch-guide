/* 每日规划是手动查看和自动派遣共用的唯一计划来源。 */
(function (root) {
  'use strict';
  const PCC = root.PCC = root.PCC || {};
  const { esc, num } = PCC.util;
  const dex = PCC.dex, engine = PCC.engine, store = PCC.store, ui = PCC.ui, H = PCC.html;
  const save = () => PCC.app && PCC.app.save;

  const F=PCC.floorReview;
  const TIERS = ['普通', '少见', '稀有', '传说', '至尊'];
  // 远古和幽暗分别筛选。
  const highGoals81=['high81','legend','supreme'];
  const GOALS = {
    high81: {name:'传说＋至尊合计',hint:'传说和至尊各算 1 个，优先提高两种合计数量'},
    balanced: { name:'综合收益', hint:'综合晶洞、碎片、神奇糖果和金币选择队伍与起点' },
    supreme: { name: '至尊晶洞优先', hint: '1 个至尊按 10 个传说计分，其余档位仍有权重' },
    legend: { name: '传说晶洞优先', hint: '1 个传说 ≈ 10 个稀有' },
    rare: { name: '稀有晶洞优先', hint: '1 个稀有 ≈ 5 个传说，传说仍计分' },
    candy: { name: '神奇糖果优先', hint: '糖果权重拉高，晶洞仍计分用来打平' },
  };
  /* 自定义权重顺序：普通 / 少见 / 稀有 / 传说 / 神奇糖果 / 化石 / 至尊 */
  const WLABELS = ['普通晶洞', '少见晶洞', '稀有晶洞', '传说晶洞', '神奇糖果', '化石', '至尊晶洞'];
  const PRESET_W = { high81:[0,0,0,600,0,0,600],supreme:[1,6,60,600,0,0,6000], legend: [1, 6, 60, 600, 0, 0], rare: [1, 10, 500, 100, 0, 0], candy: [1, 6, 60, 600, 500, 0] };

  const PRECISION_PRESETS = {
    standard: { label: '标准（完整顺序优化 · 推荐）', budget: 240, reviewCount: 16, stableDay: true, skipConfirm80: false },
    fast: { label: '极速（跳过顺序精排）', budget: 160, reviewCount: 12, stableDay: false, skipConfirm80: true },
    precise: { label: '精算（192次抽样复核）', budget: 240, reviewCount: 192, stableDay: true, skipConfirm80: false }
  };
  const CFG_VER = 2;
  const normalizePrecision = (p) => (Object.hasOwn(PRECISION_PRESETS, p) ? p : 'standard');
  const modes80=[['ancient','ancientMode','skipAncient'],['dark','darkMode','skipDark']];
  const DEF = {runs:0,cadence81:'free',highPick81:'legend',precision:'standard',stableDay:true,skipConfirm80:false,goal:'legend',reserveMode:'adaptive', ancientMode:'auto',darkMode:'auto', allowMega:true, considerFriends:false, reserve:false, budget:240, lootMode: 'tie' };
  const st = Object.assign({}, DEF, { running: false, gen: 0, out: null, error: '', used: 0, budgetUsed: 0, stage: '', copied: false, began: 0, parallel: 0 });

  const floorReview = () => PCC.floorReview || F;
  function readFloorMode() {
    const fl = floorReview();
    if (fl && typeof fl.getMode === 'function') return fl.getMode();
    const v = store.get('floorMode', 'auto');
    return ['auto', 'local', 'mean'].includes(v) ? v : 'auto';
  }
  function writeFloorMode(val) {
    if (!['auto', 'local', 'mean'].includes(val)) return readFloorMode();
    const fl = floorReview();
    if (fl && typeof fl.setMode === 'function') return fl.setMode(val);
    store.set('floorMode', val);
    return val;
  }
  const effectiveOnline = () => {
    const fl = floorReview();
    return !!(fl && typeof fl.mode === 'function' && fl.mode());
  };

  function applyPrecisionPreset(mode) {
    const p = normalizePrecision(mode);
    const preset = PRECISION_PRESETS[p];
    st.precision = p;
    st.budget = preset.budget;
    st.stableDay = preset.stableDay;
    st.skipConfirm80 = preset.skipConfirm80;
  }

  function effectiveReviewCount() {
    const preset = PRECISION_PRESETS[normalizePrecision(st.precision)];
    const fl = floorReview();
    return preset ? preset.reviewCount : (fl && typeof fl.count === 'function' ? fl.count() : 16);
  }

  function loadCfg() {
    const c = store.get('planCfg');
    if (!c || typeof c !== 'object') return;
    const ver = Number(c.cfgVer) || 0;
    let migrated = false;
    if (ver < CFG_VER) {
      // 一次性 v2 迁移：将旧版默认 fast（或未启用顺序优化的旧配置）升级至 standard（完整顺序优化）
      if (c.precision === 'precise') {
        applyPrecisionPreset('precise');
        if (Number.isFinite(+c.budget)) st.budget = Math.max(60, Math.min(900, +c.budget));
      } else {
        applyPrecisionPreset('standard');
      }
      migrated = true;
    } else {
      if (typeof c.precision === 'string' && Object.hasOwn(PRECISION_PRESETS, c.precision)) {
        applyPrecisionPreset(c.precision);
      } else {
        applyPrecisionPreset('standard');
      }
      if (Number.isFinite(+c.budget)) st.budget = Math.max(60, Math.min(900, +c.budget));
      if (typeof c.stableDay === 'boolean') {
        st.stableDay = c.stableDay;
        if (typeof c.skipConfirm80 !== 'boolean') st.skipConfirm80 = !c.stableDay;
      }
      if (typeof c.skipConfirm80 === 'boolean') st.skipConfirm80 = c.skipConfirm80;
    }
    if(['auto','day','current','visible','adaptive'].includes(c.reserveMode))st.reserveMode=c.reserveMode;
    if (Number.isFinite(+c.runs)) st.runs = Math.max(0, Math.min(12, +c.runs));
    if (Object.hasOwn(GOALS,c.goal)) st.goal=c.goal;
    if(['smart','together','free'].includes(c.cadence81))st.cadence81=c.cadence81;
    st.highPick81=highGoals81.includes(st.goal)?st.goal:highGoals81.includes(c.highPick81)?c.highPick81:'legend';
    const previous=store.get('weights');
    if(Array.isArray(previous)&&!store.get('planWeightsInitialized')){
      const goal=st.goal==='balanced'?'legend':st.goal;
      if(!store.get('planWeights-'+goal))store.set('planWeights-'+goal,previous.slice());
      store.set('planWeightsInitialized',true);
    }
    for(const [,k,legacy] of modes80){
      st[k]=['skip','auto','open'].includes(c[k])?c[k]:c[legacy]===true?'skip':'auto';
    }
    if (typeof c.allowMega==='boolean') st.allowMega=c.allowMega;
    if (typeof c.considerFriends==='boolean') st.considerFriends=c.considerFriends;
    if (typeof c.reserve==='boolean') st.reserve=c.reserve;
    if (c.lootMode === 'value' || c.lootMode === 'off' || c.lootMode === 'tie') st.lootMode = c.lootMode;
    if (migrated) saveCfg();
    notifyPlanUpdated('load');
  }
  function saveCfg() {
    store.set('planCfg', {cfgVer:CFG_VER,precision:st.precision,cadence81:st.cadence81,highPick81:st.highPick81,stableDay:st.stableDay,skipConfirm80:!!st.skipConfirm80,reserveMode:st.reserveMode,runs: st.runs, goal: st.goal, ancientMode:st.ancientMode,darkMode:st.darkMode,skipAncient:st.ancientMode==='skip',skipDark:st.darkMode==='skip', allowMega:st.allowMega, considerFriends:st.considerFriends, reserve:st.reserve, budget: st.budget, lootMode: st.lootMode });
  }

  function currentWeights() {
    const saved=store.get('planWeights-'+st.goal);
    const def = PRESET_W[st.goal] || PRESET_W.legend;
    const weight = (i, fallback) => {
      const v = Array.isArray(saved) ? saved[i] : null;
      return (v != null && v !== '' && isFinite(+v) && +v >= 0) ? +v : fallback;
    };
    const w = def.slice(0,6).map((d, i) => weight(i, d));
    w.push(weight(6, def[6]??(3*w[3])));
    return w;
  }

  const themeName = (key) => {
    const t = (PCC.data.under.themes || []).find((x) => x.key === key);
    return t ? t.name : key;
  };

  function geoText(g) {
    const out = [];
    for (let i = TIERS.length - 1; i >= 0; i--) if (g && g[i]) out.push(TIERS[i] + ' ×' + g[i]);
    return out.length ? out.join(' · ') : '—';
  }

  const mName = (m) => (m.shiny?'异色 ':'')+dex.name(m.id) + ' Lv' + m.level + (m.rank ? ' · ' + Math.floor(m.rank)+'阶' : '')+
    (m.lent?'【好友助战 · '+m.lent.name+'】':'');
  const bayText = (sl) => (sl.bay != null ? '第' + (sl.bay + 1) + '洞 ' : '');

  /* 今天打开的坑洞：每个洞现在带着哪个主题、是不是还有队伍在里面。
   * 坑洞只能从「看得见的洞」里挑，而且派出去一个洞就会换一个新主题，
   * 所以规划只能按这一轮现有的洞来排，不能凭空指定主题。 */
  function boardOf(info) {
    const bays = (info && info.bays) || [];
    return bays.map((b) => ({
      bay: b.bay,
      theme: b.next ? b.next.key : '',
      status: b.run ? (b.run.done?'ready':'away') : 'free',
    })).filter((b) => b.theme);
  }
  const byMode80=mode=>modes80.filter(([,k])=>st[k]===mode).map(([theme])=>theme);
  const skipped=()=>byMode80('skip');
  const autoThemes=()=>byMode80('auto');
  // 只在当前训练家的本地设置中记录保留的个体，避免误把另一份存档的同名个体带入。
  const pinKey=s=>'planReserve.'+String(s?.trainer?.since||0)+'.'+String(s?.trainer?.id??'');
  function pinned(s=save()){
    const ids=store.get(pinKey(s),[]);
    return new Set(Array.isArray(ids)?ids.filter(x=>typeof x==='string'||typeof x==='number'):[]);
  }
  function pinBox(s,dis){
    const keep=pinned(s),all=PCC.world(s).ownedMons(),fixed=all.filter(m=>keep.has(m.uid));
    const name=m=>mName(m);
    return '<details data-keep="plan-pin"><summary>额外保留个体 · '+fixed.length+' 只</summary>'+
      '<div class="meta">保留名单对每日规划和自动派遣同时生效。只影响这位训练家。</div>'+
      '<div class="line"><span>添加保留</span><select data-plan="pin" style="max-width:66%;min-width:0"'+dis+'><option value="">选择一只队员</option>'+
      all.filter(m=>!keep.has(m.uid)).slice().sort((a,b)=>(b.rank||0)-(a.rank||0)||b.level-a.level||a.id-b.id).map(m=>
       '<option value="'+esc(m.uid)+'">'+esc(name(m))+'</option>').join('')+'</select></div>'+
      '<div class="acts">'+fixed.map(m=>'<button class="btn small" data-act="plan-unpin" data-uid="'+esc(m.uid)+'" type="button"'+dis+'>'+esc(name(m))+' ×</button>').join('')+'</div></details>';
  }
  const waiting=s=>{
    const c=s&&PCC.pilot?.load(s);
    return c?[...PCC.rotation.reserved(s,c),...(PCC.autoUp?.reserved?.(s,c)||[])]:[];
  };
  const reserveIds=s=>[...new Set([...(st.reserve?s?.team||[]:[]),...pinned(s),...waiting(s),...(PCC.pilot?.state?.active&&PCC.pilot.state.spot63?.original||[])])];
  function pin(uid,on){
    if(st.running||!uid||!save())return;
    const s=save(),m=PCC.world(s).ownedMons().find(m=>String(m.uid)===String(uid));
    if(!m)return;
    const ids=pinned(s);
    const next=on?[...new Set([...ids,m.uid])]:[...ids].filter(k=>k!==m.uid);
    store.set(pinKey(s),next);st.out=null;ui.render(true);
  }
  function heldInfo(s){
    const marked=pinned(s),team=new Set(st.reserve?s.team||[]:[]),addonSet=new Set((PCC.rotation?.reserved?.(s,s&&PCC.pilot?.load(s))||[]).map(String)),jobs=new Set(waiting(s).map(String)),ids=reserveIds(s);
    if(!ids.length)return '<div class="meta">未另行保留成员。已出发或被游戏占用的个体仍会排除。</div>';
    const list=PCC.rotation.combine(s);
    return '<details data-keep="plan-held"><summary>本次保留 '+ids.length+' 名 · 查看原因</summary>'+
      ids.map(uid=>{
        const u=String(uid),m=list.get(u);
        const reasons=[team.has(uid)||team.has(u)?'冒险队':'',marked.has(uid)||marked.has(u)?'手动保留':'',addonSet.has(u)?'Mega/快照保护':'',jobs.has(u)&&!addonSet.has(u)?'排班或练级':''].filter(Boolean);
        return '<div class="meta">'+(m?esc(mName(m)):'当前不在电脑')+' · '+esc(reasons.join('、'))+'</div>';
      }).join('')+'</details>';
  }
  const fmtMember=m=>mName(m);
  const tasteStats={atk:'攻击',def:'防御',spa:'特攻',spd:'特防',spe:'速度'};
  const tastePercent=new Intl.NumberFormat('zh-CN',{style:'percent',signDisplay:'exceptZero',maximumFractionDigits:2});
  const tasteText=m=>Object.entries(tasteStats).flatMap(([stat,label])=>{
    const mult=m.tasteMultipliers?.[stat];
    return Number.isFinite(mult)&&mult!==1?[label+' '+tastePercent.format(mult-1)]:[];
  }).join(' · ');
  const rosterView=team=>'<div class="plan47-team">'+team.map((m,i)=>{
    const taste=tasteText(m);
    return '<span><i>'+(i+1)+'</i>'+H.spr(m.id,m.shiny)+'<b>'+esc((m.shiny?'异色 ':'')+dex.name(m.id))+'</b><small>Lv'+m.level+' · '+(m.rank||0)+' 阶'+
      (taste?'<br>口味修正 · '+esc(taste):'')+
      (m.lent?'<br>好友助战 · '+esc(m.lent.name)+(m.friendBonus?' · 金币/碎片/道具 +'+Math.round(m.friendBonus*100)+'%':''):'')+'</small></span>';
  }).join('')+'</div>';
  function compareTeam(o,sl){
    const d=st.duel;
    if(!d||d.o!==o||d.bay!==sl.bay)return '';
    const active=st.comparing?.running||st.running||d.running;
    const s=save(),q=PCC.underground.quota(s,PCC.now());
    const marked=new Set(reserveIds(s).map(String)),map=new Map([...PCC.rotation.combine(s),...(PCC.friends?.map(s)||[])]);
    const hand=d.ids.map(k=>map.get(String(k))).filter(Boolean);
    const dis=active?' disabled':'';
    const globalQuery=ui.query('ugAlternative'+hand.length)||'',filter=globalQuery.trim().toLowerCase();
    const list=(hand.length===3?[]:[...(s.mons||[]),...(PCC.friends?.offers(s)||[])]).filter(x=>!q.used[x.uid]&&!PCC.friends?.reason(s,x)&&!PCC.underground?.godRest?.(s,x)&&!d.ids.includes(String(x.uid))&&
      (!x.lent||!hand.some(m=>m.lent))&&
      (!(PCC.underground?.isArceus?.(x.id))||!hand.some(m=>PCC.underground?.isArceus?.(m.id)))&&
      (!filter||[dex.name(x.id),dex.no(x.id),String(dex.num(x.id)),...dex.types(x.id).map(dex.typeName)].join(' ').toLowerCase().includes(filter)))
      .sort((a,b)=>(b.rank||0)-(a.rank||0)||b.level-a.level||a.id-b.id);
    const action=(k,t,id='',extra='')=>'<button class="btn small" type="button" data-act="duel-'+k+'" data-id="'+esc(id)+'"'+extra+'>'+esc(t)+'</button>';
    const warn=hand.some(x=>marked.has(String(x.uid)))?'对照队有成员已保留，实际派遣前需核对。':'';
    const overlap=o.slots.filter(r=>r.bay!==sl.bay&&r.team.some(x=>d.ids.includes(String(x.uid))));
    const clash=overlap.length?'与第 '+overlap.map(r=>r.bay+1).join('、')+' 洞争用成员，不能照搬两队。':'';
    let h='<div class="card ug-duel"><div class="title">同洞换队对照<span class="sp"></span>'+action('close','收起')+'</div>'+
      '<div class="meta">按另一套队伍的出场顺序选满三只。使用当前形态，按本轮选层依据比较，不改动派遣。</div>'+
      '<div class="acts">'+hand.map((m,i)=>action('drop',(i+1)+' '+fmtMember(m)+' ×',String(m.uid),dis)).join('')+'</div>';
    if(hand.length<3){
      h+='<input class="search guide-search" type="search" placeholder="按名称、编号或属性搜索" aria-label="搜索对照队员" data-input="ugAlternative'+hand.length+'" value="'+esc(globalQuery)+'"'+dis+'>'+
       '<div class="ug47-list" data-keep-scroll="ug-choice-'+esc(globalQuery)+'">'+
        (list.map(m=>'<button class="btn small" data-act="duel-add" data-id="'+esc(String(m.uid))+'" type="button"'+dis+'>'+esc(fmtMember(m))+(marked.has(String(m.uid))?' · 保留':'')+'</button>').join('')||'<small>未找到匹配的可选成员</small>')+'</div>';
    }
    h+='<label class="line"><span>对照起点</span><select aria-label="对照队起始层" data-duel-from="1"'+dis+'>'+o.starts.map(k=>'<option value="'+k+'"'+(k===d.start?' selected':'')+'>第 '+k+' 层</option>').join('')+'</select></label>'+
      ((warn||clash)?'<div class="note warn">'+esc(warn+clash)+'</div>':'')+
      '<div class="acts">'+(d.running?action('stop','停止对照 · '+d.done+' / '+d.total):action('run',o.online?'复核两队 · 各 '+sl.review.n+' 次':'按同一序号 #'+sl.runN+' 对照','',hand.length===3?dis:' disabled'))+'</div>';
    if(d.error)h+='<div class="note bad">'+esc(d.error)+'</div>';
    if(d.result&&d.result.stamp!==memberStamp(s,d.ids))h+='<div class="meta">对照成员状态有变化，请重新复核。</div>';
    else if(d.result?.exact72){
      const cols=[['方案',sl],...d.result.exact72.map(x=>['对照',x])];
      h+='<div class="dtable"><span>队伍</span><span>起点</span><span>通过层</span><span>传说</span><span>至尊</span>'+
        cols.map(([title,x])=>[title,x.from,x.floors<x.from?'未过':x.floors,x.geodes[3],x.geodes[4]].map(v=>'<b>'+v+'</b>').join('')).join('')+'</div><div class="meta">同洞、同出发序号 #'+sl.runN+'，沿用前队的石板占用。</div>';
    }
    else if(d.result){
      const rows=[['方案',sl.review],['对照',d.result.same]];
      if(d.result.alt)rows.push(['对照',d.result.alt]);
      const pct=v=>(v>0?'+':'')+v.toFixed(1);
      h+='<div class="dtable"><span>队伍</span><span>起点</span><span>均层</span><span>传说</span><span>至尊</span>'+
       rows.map(([title,x])=>[title,x.from,x.mean.toFixed(1),x.expected.geodes[3].toFixed(2),x.expected.geodes[4].toFixed(2)].map(v=>'<b>'+v+'</b>').join('')).join('')+'</div>'+
       '<div class="meta">相同起点，换成对照队后均层 '+pct(d.result.same.mean-sl.review.mean)+'。'+(d.result.alt?'对照队再改到第 '+d.start+' 层出发，均层 '+pct(d.result.alt.mean-d.result.same.mean)+'。':'')+'晶洞按每趟期望数量比较，首层未通过按起点减一计。</div>';
    }
    return h+'</div>';
  }
  function endDuel(){
    const x=st.duel;
    if(x?.running){x.running=false;Promise.resolve(engine.call('cancel',{tag:'ug-duel'})).catch(()=>{});}
    st.duel=null;
  }
  function updateDuel(mutate){
    const d=st.duel;
    if(!d||d.running||st.running||st.comparing?.running||st.out!==d.o||!validPlan(d.o,save()))return;
    mutate(d);d.error='';d.result=null;ui.render(true);
  }
  async function runDuel(){
    const d=st.duel;
    if(!d||d.ids.length!==3||d.running||st.running||st.comparing?.running||d.o!==st.out||!validPlan(d.o,save()))return;
    const sl=d.o.slots.find(q=>q.bay===d.bay),count=sl.review.n;
    d.total=count*(sl.from===d.start?1:2);d.done=0;d.running=true;d.error='';d.result=null;
    const job=++d.gen,valid=()=>st.duel===d&&d.running&&job===d.gen&&st.out===d.o;
    ui.render(true);
    try{
      const stamp=memberStamp(save(),d.ids);
      const all=PCC.friends?.map(save())||new Map((save().mons||[]).map(m=>[String(m.uid),m]));
      const ids=d.ids.map(k=>all.get(String(k))?.uid);
      if(ids.some(x=>x==null))throw Error('对照队伍已变化，请重新选择。');
      await engine.ensure();if(!valid())return;
      await engine.sync();if(!valid())return;
      if(!d.o.online){
        const blocked=d.o.slots.slice(0,sl.idx).flatMap(x=>(x.plates72||[]).map(y=>y.type));
        const exact72=[];
        for(const from of new Set([sl.from,d.start])){
          const v=await engine.call('underExact',{theme:sl.theme,uids:ids,from,runN:sl.runN,blocked72:blocked});
          if(!valid())return;
          exact72.push({from,floors:v.floors,geodes:v.loot.geodes});
        }
        if(!validPlan(d.o,save()))throw Error('出发条件已变化，请重新规划。');
        d.result={exact72,stamp};return;
      }
      const sample=(from,n)=>engine.call('floorReview',{theme:sl.theme,from,uids:ids,count,pool:F.workers(),tag:'ug-duel'},p=>{
        if(valid()){d.done=n+(p.used||0);if(ui.tab==='plan')ui.render();}
      });
      const same=await sample(sl.from,0);if(!valid())return;
      const alt=d.start===sl.from?null:await sample(d.start,count);if(!valid())return;
      if(!validPlan(d.o,save())||same.day!==sl.review.day||alt&&alt.day!==same.day)throw Error('存档或日期已变化，请重新规划。');
      d.result={same,alt,stamp};
    }catch(e){if(valid())d.error=e?.message||String(e);}
    finally{if(valid()){d.running=false;ui.render(true);}}
  }
  Object.assign(ui.actions,{
    'plan-duel':data=>{
      if(st.running||st.comparing?.running||st.duel?.running||!st.out?.ok||!validPlan(st.out,save()))return;
      const bay=+data.bay,sl=st.out.slots.find(v=>v.bay===bay);if(!sl)return;
      st.duel={o:st.out,bay,ids:[],start:sl.from,gen:0};
      ui.render(true);
    },
    'duel-add':x=>updateDuel(d=>{if(d.ids.length<3&&!d.ids.includes(x.id))d.ids.push(x.id);}),
    'duel-drop':x=>updateDuel(d=>{d.ids=d.ids.filter(k=>k!==x.id);}),
    'duel-close':()=>{endDuel();ui.render(true);},
    'duel-stop':()=>{const x=st.duel;if(!x?.running)return;x.gen++;x.running=false;Promise.resolve(engine.call('cancel',{tag:'ug-duel'})).catch(()=>{});ui.render(true);},
    'duel-run':runDuel
  });
  ui.onChange(e=>{if(e.target?.dataset?.duelFrom)updateDuel(d=>{if(d.o.starts.includes(+e.target.value))d.start=+e.target.value;});});


  function compareBox(o,sl){
    const x=st.comparing,active=x&&x.o===o&&x.bay===sl.bay&&x.running;
    const done=x&&x.o===o&&x.bay===sl.bay&&!x.running;
    let part='<div class="acts">';
    if(active)part+='<button class="btn small" data-act="plan-stop-review" type="button">停止起点复核 · '+(x.used||0)+' / '+x.total+'</button>';
    else part+='<button class="btn small" data-act="plan-compare" data-bay="'+sl.bay+'" type="button" aria-expanded="'+!!done+'"'+(x?.running||st.running||st.duel?.running?' disabled':'')+'>'+(done?'收起复核结果':o.online?'查看全部起点 · 各 '+o.reviewN+' 次':'跨序号参考 · 各 '+o.reviewN+' 次')+'</button>';
    if(!active&&!(st.duel?.o===o&&st.duel.bay===sl.bay))part+='<button class="btn small" type="button" data-act="plan-duel" data-bay="'+sl.bay+'"'+(st.duel?.running||x?.running?' disabled':'')+'>同洞换队对照</button>';
    part+='</div>'+compareTeam(o,sl);
    if(done)part+=x.error?'<div class="note bad">'+esc(x.error)+'</div>':o.online?F.compare(x.result,'daily-'+sl.bay,{online:true,slot:sl,label:(GOALS[o.goal]||GOALS.legend).name}):'<div class="meta">以下为不同序号的样本，不改变本轮出发层。</div>'+x.result.results.map(v=>'<details data-keep="ref72-'+sl.bay+'-'+v.from+'"><summary>第 '+v.from+' 层 · 平均通过 '+v.mean.toFixed(1)+' 层</summary>'+F.block(v,'ref72-'+sl.bay+'-'+v.from,false)+'</details>').join('');
    return part;
  }
  function stopCompare(){
    endDuel();
    const x=st.comparing;
    st.comparing=null;
    if(x?.running)Promise.resolve(engine.call('cancel',{tag:'compare'})).catch(()=>{});
  }
  async function compareSlot(data){
    const o=st.out,sl=o?.slots?.find(x=>x.bay===+data.bay);
    if(!sl||st.running||st.duel?.running||st.comparing?.running||!validPlan(o,save()))return;
    const anchor='[data-act="plan-compare"][data-bay="'+sl.bay+'"]';
    if(st.comparing?.o===o&&st.comparing.bay===sl.bay&&!st.comparing.error){
      st.comparing=null;ui.render(true,anchor);return;
    }
    const count=o.reviewN,x=st.comparing={o,bay:sl.bay,running:true,total:o.starts.length*count};
    if(o.online){
      x.running=false;
      x.result={day:o.day,theme:sl.theme,count,results:sl.reviews};
      ui.render(true,anchor);return;
    }
    ui.render(true);
    try{
      await engine.ensure();if(st.comparing!==x)return;
      await engine.sync();if(st.comparing!==x)return;
      x.result=await engine.call('underCompare',{theme:sl.theme,uids:sl.team.map(m=>m.uid),forms:sl.team.map(m=>m.id),
        count,pool:F.workers(),tag:'compare'},p=>{if(st.comparing===x){x.used=p.used;ui.render();}});
    }catch(e){x.error=e?.message||String(e);}
    finally{if(st.comparing===x){x.running=false;ui.render(true);}}
  }


  const period=()=>PCC.dayPhase(null,PCC.now());
  const dayLimit=s=>{
    const c=s&&PCC.pilot?.load(s);
    return c?.send&&c.tripCap>0?Math.floor(c.tripCap):0;
  };
  const settingsKey=()=>JSON.stringify([!!PCC.pilot?.config?.dress70,dayLimit(save()),period(),st.precision,st.cadence81,st.goal,st.runs,st.reserveMode,st.ancientMode,st.darkMode,st.reserve,st.allowMega,st.considerFriends,st.budget,st.lootMode,st.stableDay,!!st.skipConfirm80,effectiveReviewCount(),readFloorMode(),effectiveOnline(),floorReview()?.timeRule?.(),currentWeights(),[...pinned()],waiting(save())]);
  // 新捕获、无关队员练级和电脑重新排序不应让已算好的整轮结果消失。按个体核对实际用到的队员。
  function memberStamp(s,ids){
    const map=PCC.friends?.map(s)||new Map((s?.mons||[]).map(x=>[String(x.uid),x]));
    const busy=new Set((s?.candy?.run?.mons||[]).map(x=>String(x.src)));
    return JSON.stringify(ids.map(uid=>{
      const m=map.get(String(uid));
      return m?[uid,m.id,m.rank||0,m.level,!!m.shiny,!!m.wbt,m.sb??null,m.taste,m.ban,busy.has(String(uid)),PCC.underground.memberReason(s,m)]:[uid,null];
    }));
  }
  const boardKey=s=>JSON.stringify([s?.trainer?.since,s?.trainer?.id,s?.adv?.unlocked,PCC.data.regions.filter(r=>r.dex&&PCC.world(s).regionDone(r.key)).map(r=>r.key),s?.link?.side,s?.under?.n,s?.under?.next,st.reserve?s?.team:null,s?.under?.extra,
    s?.under?.slots?.map(x=>[x?.id,x?.bay,x?.theme]),PCC.parisDay(PCC.now()),settingsKey(),s?.under?.sent,s?.under?.used,s?.under?.plates,s?.mega?.g,s?.mega?.s,
    PCC.underground.quota(s,PCC.now()).starts,st.considerFriends?PCC.friends?.stamp(s):null]);
  // 展开复核、复制和自动派遣必须引用同一趟的同一起点。
  function loadout77(s,sl){
    const list=PCC.friends?.map(s)||new Map((s?.mons||[]).map(m=>[String(m.uid),m]));
    return JSON.stringify([s?.link?.side,s?.adv?.unlocked,s?.adv?.badges,s?.under?.plates,
      sl.team.map(x=>{const m=list.get(String(x.uid));return m?[m.uid,m.taste||null,m.ban||[],m.sb??null,m.lent?[
        m.id,m.level,m.rank,m.shiny,m.sb??null,PCC.friends.reason(s,m),PCC.friends.list(s).find(f=>f.uid===m.lent.from),s.fl?.fp?.[m.lent.from]]:null]:null;})]);
  }
  function startMatches(o,sl){
    if(!sl||sl.review?.from!==sl.from||sl.review?.n!==o.reviewN||
       o.orderList?.[0]?.starts?.[sl.idx]!==sl.from||o.orderList[0].bays?.[sl.idx]!==sl.bay+1)return false;
    const pick=sl.alternatives?.find(x=>x.from===sl.from);
    if(!pick||pick.score!==sl.score||!Number.isFinite(pick.rawScore))return false;
    if(!o.online)return true;
    if(!Array.isArray(sl.reviews)||sl.reviews.length!==o.starts?.length||sl.alternatives.length!==o.starts.length)return false;
    const valid=sl.reviews.every((r,i)=>r?.from===o.starts[i]&&r.day===o.day&&r.n===o.reviewN&&r.levels?.length===o.reviewN&&
      sl.alternatives[i]?.trials===o.reviewN&&sl.alternatives[i]?.from===r.from&&sl.alternatives[i].avg===r.mean&&Number.isFinite(sl.alternatives[i].rawScore));
    if(!valid)return false;
    const chosen=sl.reviews.find(r=>r.from===sl.from);
    if(!chosen||chosen.mean!==sl.review.mean||chosen.n!==sl.review.levels?.length||
       !chosen.levels?.every((v,i)=>v===sl.review.levels[i]))return false;
    const sorted=sl.alternatives.slice().sort((a,b)=>b.rawScore-a.rawScore);
    if(!sl.timeOption?.applied)return pick.rawScore===sorted[0].rawScore;
    const v=sl.timeOption;
    return o.timeRule.mode==='adjust'&&v.from===sl.from&&v.originalScore===sorted[0].rawScore&&
      v.score===pick.rawScore&&v.score>=v.originalScore*.97&&v.saved>=1800000&&pick.passRate>=.8&&v.originalMs>=o.timeRule.hours*3600000;
  }
  const isArceusMon=id=>{const n=+id;return n===493||(Number.isInteger(n)&&n>=49300&&n<=49317);};
  const canPromptRankUp=m=>!!m&&!m.wbt;
  function planIssue(o,s){
    if(!s||!o?.ok)return '没有有效方案';
    const members=PCC.friends?.map(s)||new Map((s.mons||[]).map(m=>[String(m.uid),m]));
    const assigned=new Set(),byFriend=new Map(),arceusShinyUsed=new Set();
    if(s.fl?.day===PCC.parisDay(PCC.now()))for(const [uid,used] of Object.entries(s.fl.used||{})){
      if(!used||!uid.startsWith('f:'))continue;
      const from=uid.split(':')[1];
      byFriend.set(from,(byFriend.get(from)||0)+1);
    }
    for(const row of [...o.slots,...(o.forecast||[])]){
      let hasLoan=false,arceusInTeam=0;
      for(const target of row.team){
        const m=members.get(String(target.uid));
        if(m&&isArceusMon(m.id)){
          arceusInTeam++;
          if(arceusInTeam>1)return '单支队伍不能同时编入多只阿尔宙斯，请重新生成规划';
          if(!m.lent){
            const ak=m.shiny?'s':'g';
            if(arceusShinyUsed.has(ak))return '同色阿尔宙斯每日仅可出发一次（跨洞冲突），请重新生成规划';
            arceusShinyUsed.add(ak);
          }
        }
        if(!m?.lent)continue;
        if(hasLoan||assigned.has(m.uid))return '好友助战重复分配，请重新生成规划';
        assigned.add(m.uid);hasLoan=true;
        const from=m.lent.from,n=(byFriend.get(from)||0)+1;
        if(n>3)return '该好友今日借用次数不足，请重新生成规划';
        byFriend.set(from,n);
      }
    }
    for(const row of [...o.slots,...(o.forecast||[])])for(const target of row.team){
      const m=members.get(String(target.uid)),why=PCC.underground.memberReason(s,m||target);
      if(!m||why)return dex.name(target.id)+'（个体 '+String(target.uid).slice(-6)+'）'+(why||'已不在当前名单');
      if(m.level!==target.level||!!m.shiny!==!!target.shiny||(+m.rank||0)!==(+target.rank||0)||
        m.id!==target.id&&!(row.changes||[]).some(a=>a.uid===m.uid&&a.from===m.id&&a.to===target.id))return dex.name(target.id)+'的等级、星级或形态已变化';
    }
    return '';
  }
  const validPlan=(o,s)=>!!s&&!!o?.ok&&!planIssue(o,s)&&o.boardKey===boardKey(s)&&memberStamp(s,o.checkedIds)===o.partyStamp&&o.slots.every(sl=>startMatches(o,sl)&&sl.loadout77===loadout77(s,sl));
  let orderTracker=null, staging=false;
  PCC.underPlan=PCC.underPlan||{staging:false};
  PCC.underPlan.canPromptRankUp=canPromptRankUp;
  if(PCC.underground&&!PCC.underground.memberReason){
    const list=PCC.util.arr;
    PCC.underground.memberReason=function(s,m,now=PCC.now()){
      if(!s||!m?.uid)return '队员不存在';
      const q=PCC.underground.quota(s,now);
      if(q.used[m.uid])return '今日已出发';
      if(list(s.under?.slots).some(slot=>list(slot.team).includes(m.uid)||list(slot.mons).some(x=>x?.uid===m.uid)))return '仍在探险中';
      if(m.lent)return PCC.friends?.reason(s,m)||'';
      if(!list(s.mons).some(x=>x.uid===m.uid))return '队员不在电脑中';
      if(list(s.candy?.run?.mons).some(x=>x.src===m.uid))return '正在糖果工厂中';
      if(isArceusMon(m.id)){
        const activeMons=list(s.under?.slots).flatMap(slot=>list(slot?.mons));
        const byUid=new Map([...list(s.mons),...activeMons].filter(x=>x?.uid!=null).map(x=>[String(x.uid),x]));
        const sameKind=x=>!!x&&isArceusMon(x.id)&&!x.shiny===!m.shiny;
        if(Object.keys(q.used||{}).some(uid=>q.used[uid]&&sameKind(byUid.get(String(uid)))))return '同色阿尔宙斯今日已出发';
        if(activeMons.some(sameKind))return '同色阿尔宙斯仍在探险中';
      }
      return '';
    };
  }
  const orderOwner=s=>JSON.stringify([s?.trainer?.id,s?.trainer?.since]);
  function trackOrder(plan,s){
    orderTracker={owner:orderOwner(s),day:plan.day,next:plan.n0,rows:plan.slots.slice(),outOfOrder:false};
  }
  function computePendingOrder(plan, liveSave){
    const o=plan||st.out;
    const s=liveSave||PCC.save?.read?.()||save();
    if(!o||!o.ok||!Array.isArray(o.slots)||!o.slots.length||!s)return null;
    const activeBays=new Set(
      (Array.isArray(s.under?.slots)?s.under.slots:[])
        .filter(x=>x&&x.bay!=null&&Number.isFinite(Number(x.bay)))
        .map(x=>Number(x.bay))
    );
    const actualRunN=(s.under&&s.under.n!=null&&Number.isFinite(Number(s.under.n)))?Math.max(0,Math.floor(Number(s.under.n))):0;
    const pendingEntries=[];
    for(let i=0;i<o.slots.length;i++){
      const sl=o.slots[i];
      if(!sl||sl.bay==null||!Number.isFinite(Number(sl.bay)))continue;
      const bay=Number(sl.bay);
      if(!activeBays.has(bay))pendingEntries.push({pos:i,sl,bay});
    }
    const remainingBays=pendingEntries.map(e=>e.bay);
    if(!pendingEntries.length){
      return {
        outOfOrder:false,
        reason:'',
        expectedRunN:null,
        actualRunN,
        next:null,
        remainingBays:[]
      };
    }
    const first=pendingEntries[0];
    const nextSl=first.sl;
    let laterActive=false;
    for(let j=first.pos+1;j<o.slots.length;j++){
      const later=o.slots[j];
      if(later&&later.bay!=null&&Number.isFinite(Number(later.bay))&&activeBays.has(Number(later.bay))){
        laterActive=true;
        break;
      }
    }
    const expectedRunN=(nextSl.runN!=null&&Number.isFinite(Number(nextSl.runN)))?Number(nextSl.runN):null;
    const runNDrift=!o.online&&expectedRunN!==null&&actualRunN!==expectedRunN;
    const outOfOrder=laterActive||runNDrift;
    const reason=laterActive?'order':(runNDrift?'runN':'');
    const next={
      idx:(nextSl.idx!=null&&Number.isFinite(Number(nextSl.idx)))?Number(nextSl.idx):first.pos,
      bay:first.bay,
      bay1:first.bay+1,
      runN:expectedRunN,
      from:(nextSl.from!=null&&Number.isFinite(Number(nextSl.from)))?Number(nextSl.from):1
    };
    return {
      outOfOrder,
      reason,
      expectedRunN,
      actualRunN,
      next,
      remainingBays
    };
  }
  function updateOrderMarkers(s){
    const board=root.document.querySelector('#screen-underground.active #ug-root [data-ug-bays]');
    const order=orderTracker;
    if(order){
      if(!s||orderOwner(s)!==order.owner||PCC.parisDay(PCC.now())!==order.day)orderTracker=null;
      else {
        const occupied=new Map((s.under?.slots||[]).map(slot=>[slot.bay,slot]));
        const sent=order.rows.filter(row=>{
          const slot=occupied.get(row.bay);
          return slot?.theme===row.theme&&(+slot.from||1)===row.from&&
            PCC.pilotSteps.same(slot.team||[],row.team.map(m=>m.uid));
        });
        const sequence=PCC.underground.nextRunIndex(s);
        if(sequence!==order.next+sent.length)orderTracker=null;
        else {
          if(sent.some((row,i)=>row!==order.rows[i]))order.outOfOrder=true;
          order.next=sequence;
          order.rows=order.rows.filter(row=>!sent.includes(row)&&!occupied.has(row.bay)&&
            s.under?.next?.[row.bay]===row.theme&&row.team.every(m=>!PCC.underground.memberReason(s,m)));
        }
      }
    }
    if(!board)return;
    const positions=new Map((orderTracker?.rows||[]).map((row,i)=>[row.bay,i+1]));
    for(const bay of board.querySelectorAll('.ug-bay[data-bay]')){
      const position=positions.get(+bay.dataset.bay),theme=bay.querySelector('[data-p="head"] .ug-hn, [data-p="head"] .ug-head, .ug-theme');
      let badge=bay.querySelector('[data-pcc-plan-order]');
      if(!position||!theme){badge?.remove();continue;}
      if(!badge){
        badge=root.document.createElement('b');badge.dataset.pccPlanOrder='';
        badge.style.cssText='display:inline-grid;place-items:center;min-width:1.5em;margin-inline-start:.4em;padding:0 .25em;border-radius:1em;background:#234d92;color:white;font-size:.85em;pointer-events:none';
        theme.append(badge);
      }else if(badge.parentNode!==theme){
        theme.append(badge);
      }
      if(badge.textContent!==String(position))badge.textContent=String(position);
      badge.title=orderTracker.outOfOrder?'出发顺序已变，原预测需重算':'建议出发顺序 '+position;
    }
  }
  function notifyPlanUpdated(reason){
    try{
      if(typeof root.dispatchEvent==='function'&&typeof root.CustomEvent==='function'){
        root.dispatchEvent(new root.CustomEvent('pcc-ug-plan-updated',{detail:{reason:reason||'update',running:!!st.running,staging:!!staging}}));
      }
    }catch(_){/* ignore in headless/VM tests */}
  }
  let lastProgressNotify=0;
  function notifyProgressThrottled(){
    const now=Date.now();
    if(now-lastProgressNotify>=250){
      lastProgressNotify=now;
      notifyPlanUpdated('progress');
    }
  }
  function getConfig(){
    return {
      useFriends:!!st.considerFriends,
      considerFriends:!!st.considerFriends,
      goal:st.goal,
      precision:normalizePrecision(st.precision),
      budget:st.budget,
      reviewCount:effectiveReviewCount(),
      stableDay:!!st.stableDay,
      skipConfirm80:!!st.skipConfirm80,
      cadence81:st.cadence81,
      reserveMode:st.reserveMode,
      ancientMode:st.ancientMode,
      darkMode:st.darkMode,
      floorMode:readFloorMode(),
      effectiveOnline:effectiveOnline(),
      solo:!!(PCC.data&&PCC.data.solo),
      allowMega:!!st.allowMega,
      runs:st.runs,
      reserve:!!st.reserve,
      lootMode:st.lootMode
    };
  }
  function setConfig(patch){
    if(st.running||staging||!patch||typeof patch!=='object')return getConfig();
    const prev=getConfig();
    if(typeof patch.precision==='string'&&Object.hasOwn(PRECISION_PRESETS,patch.precision)){
      applyPrecisionPreset(patch.precision);
    }
    if(typeof patch.stableDay==='boolean'){
      st.stableDay=patch.stableDay;
      if(typeof patch.skipConfirm80!=='boolean'){
        st.skipConfirm80=!patch.stableDay;
      }
    }
    if(typeof patch.skipConfirm80==='boolean'){
      st.skipConfirm80=patch.skipConfirm80;
    }
    const friendVal=typeof patch.useFriends==='boolean'?patch.useFriends:(typeof patch.considerFriends==='boolean'?patch.considerFriends:undefined);
    if(friendVal!==undefined)st.considerFriends=friendVal;
    if(typeof patch.goal==='string'&&Object.hasOwn(GOALS,patch.goal)){
      st.goal=patch.goal;
      if(highGoals81.includes(st.goal))st.highPick81=st.goal;
    }
    if(patch.budget!=null&&Number.isFinite(+patch.budget)){
      st.budget=Math.max(60,Math.min(900,Math.floor(+patch.budget)));
    }
    if(typeof patch.allowMega==='boolean')st.allowMega=patch.allowMega;
    if(patch.runs!=null&&Number.isFinite(+patch.runs)){
      st.runs=Math.max(0,Math.min(12,Math.floor(+patch.runs)));
    }
    if(typeof patch.reserve==='boolean')st.reserve=patch.reserve;
    if(typeof patch.reserveMode==='string'&&['auto','day','current','visible','adaptive'].includes(patch.reserveMode)){
      st.reserveMode=patch.reserveMode;
    }
    if(typeof patch.cadence81==='string'&&['free','smart','together'].includes(patch.cadence81)){
      st.cadence81=patch.cadence81;
    }
    if(typeof patch.ancientMode==='string'&&['auto','open','skip'].includes(patch.ancientMode)){
      st.ancientMode=patch.ancientMode;
    }
    if(typeof patch.darkMode==='string'&&['auto','open','skip'].includes(patch.darkMode)){
      st.darkMode=patch.darkMode;
    }
    if(typeof patch.floorMode==='string'&&['auto','local','mean'].includes(patch.floorMode)){
      if(readFloorMode()!==patch.floorMode)writeFloorMode(patch.floorMode);
    }
    if(typeof patch.lootMode==='string'&&['tie','value','off'].includes(patch.lootMode)){
      st.lootMode=patch.lootMode;
    }
    const next=getConfig();
    if(JSON.stringify(prev)!==JSON.stringify(next)){
      stopCompare();st.out=null;st.error='';
      saveCfg();
      ui.render(true);
      notifyPlanUpdated('config');
    }
    return next;
  }
  async function stagePlan(){
    if(staging||st.running)throw Error(st.running?'正在生成方案，请稍后再试。':'正在执行一键上阵，请勿重复操作。');
    const plan=st.out, pilot=PCC.pilot, steps=PCC.pilotSteps;
    if(!steps||typeof steps.actions!=='function')throw Error('当前页面未加载上阵控制模块。');
    let completed=0;
    const check=()=>{
      if(mtx?.isHeldByOther?.('stagePlan')||mtx?.touch?.('stagePlan',120000)===false)throw Error('上阵操作已暂停或控制权已变化。');
      const live=PCC.save.read();
      if(pilot?.state?.active)throw Error('请先暂停助手自动化，再一键上阵。');
      if(st.out!==plan||!plan?.slots?.length||!validPlan(plan,live))throw Error('方案已失效，请重新生成。');
      if(steps.modal&&steps.modal())throw Error('请先关闭游戏的弹窗后再上阵。');
      return live;
    };
    staging=true;
    (PCC.underPlan=PCC.underPlan||{}).staging=true;
    notifyPlanUpdated('staging-start');
    const mtx=root.__PCC_MUTEX__;
    let lockHeld=false;
    try{
      if(mtx){
        let acquired=mtx.acquire('stagePlan',120000);
        if(!acquired&&!root.PCG_QOL?.getPrefs?.()?.globalPause){
          const preemptable=['shiny-steer','hunt-queue','offline-reroll','mega-dex'];
          const canWait=()=>{
            if(root.PCG_QOL?.getPrefs?.()?.globalPause)return false;
            const holder=mtx.owner?.();
            return !holder||preemptable.includes(holder);
          };
          if(canWait()){
            const deadline=Date.now()+1600;
            while(!acquired&&Date.now()<deadline){
              await new Promise(done=>root.setTimeout(done,120));
              acquired=mtx.acquire('stagePlan',120000);
              if(!acquired&&!canWait())break;
            }
          }
        }
        if(!acquired)throw Error('当前有其他自动操作正在进行，请稍后再试。');
        lockHeld=true;
      }
      if(typeof steps.dismissOfflineRecap==='function')await steps.dismissOfflineRecap();
      const s=check(), targets=new Map(plan.slots.map(row=>[row.bay,row.team.map(m=>m.uid)]));
      const activeBays=new Set((Array.isArray(s.under?.slots)?s.under.slots:[]).map(x=>Number(x?.bay)).filter(Number.isFinite));
      for(const row of plan.slots){
        if(activeBays.has(Number(row.bay)))throw Error('第 '+(row.bay+1)+' 洞已有队伍在探险中，无法上阵。');
      }
      const roster=PCC.friends?.map(s)||new Map((s.mons||[]).map(m=>[String(m.uid),m]));
      for(const row of plan.slots)for(const target of row.team){
        if(roster.get(String(target.uid))?.id!==target.id)throw Error('方案需要改变 '+dex.name(target.id)+' 的形态，请先装备对应超级石后重试。');
      }
      const plannedIds=new Set([...targets.values()].flat());
      for(const [key,ids] of Object.entries(s.eventTeams||{})){
        if(!/^under:\d+$/.test(key)||targets.has(+key.slice(6)))continue;
        if(ids.some(uid=>plannedIds.has(uid)))throw Error('方案队员已编入其他洞，请先从该洞移出。');
      }
      const actions=steps.actions(check,()=>{});
      ui.setOpen(false);
      await actions.underground();
      // Release members moving between planned bays before filling any of them.
      for(const [bay,ids] of targets){
        const current=check().eventTeams?.['under:'+bay]||[];
        const retained=current.filter(uid=>!plannedIds.has(uid)||ids.includes(uid));
        if(!steps.same(current,retained))await actions.editBay(bay,retained);
      }
      for(const row of plan.slots){check();await actions.stageBay(row);completed++;}
      const after=check();
      for(const row of plan.slots){
        const liveTeam=after.eventTeams?.['under:'+row.bay]||[];
        const wantTeam=row.team.map(m=>m.uid);
        if(!steps.same(liveTeam,wantTeam))throw Error('第 '+(row.bay+1)+' 洞上阵队伍未生效，请检查地下通道页面。');
        const sel=root.document?.querySelector?.('#ug-root select[data-ug-from="'+row.bay+'"]');
        if(sel&&sel.tagName==='SELECT'&&Number(sel.value)!==Number(row.from)){
          throw Error('第 '+(row.bay+1)+' 洞出发层未应用为第 '+row.from+' 层（当前第 '+(sel.value||1)+' 层）。');
        }
      }
      trackOrder(plan,after);updateOrderMarkers(PCC.save.read());
      ui.toast({key:'plan-stage',title:'已上阵 '+completed+' 队',text:'已设置出发层，请按洞旁数字手动出发。',ttl:5000});
      return {ok:true,completed,total:plan.slots.length};
    }catch(e){
      ui.toast({key:'plan-stage',title:completed?'上阵中断，已完成 '+completed+' 队':'未完成上阵',text:e.message||String(e),ttl:7000});
      throw e;
    }finally{
      staging=false;
      if(PCC.underPlan)PCC.underPlan.staging=false;
      if(lockHeld)mtx?.release?.('stagePlan');
      ui.invalidate();
      notifyPlanUpdated('staging-end');
    }
  }
  function needsBoard(s){
    if(!s?.under)return false;
    const q=PCC.underground.quota(s,PCC.now()), occ=new Map((s.under.slots||[]).map(x=>[x.bay??0,x.theme]));
    const seen=new Set(occ.values());
    for(let i=0;i<q.slotsMax;i++){
      if(occ.has(i))continue;
      const key=s.under.next?.[i];
      if(!key||seen.has(key))return true;
      seen.add(key);
    }
    return false;
  }
  const freeList=info=>boardOf(info).filter(b=>b.status==='free'&&!skipped().includes(b.theme));
  const usableCount=list=>list.filter(b=>b.status==='free'&&!skipped().includes(b.theme)).length;
  // 只管一轮开始前的等待。本轮第一队出发后，其他队必须继续按同一计划出发。
  function groupDecision(s,info,now=PCC.now()){
    const mode=st.cadence81,q=info?.quota,slots=info?.runs||[];
    if(mode==='free'||!q||!slots.length||!q.left)return null;
    const lim=dayLimit(s),remaining=lim?Math.min(q.left,Math.max(0,lim-q.sent)):q.left;
    if(!remaining)return null;
    const wait=Math.max(0,...slots.map(x=>x.done?0:x.end-now));
    const message=wait>0?'等本轮全部领回 · 最后一队约 '+PCC.util.span(wait)+'后返回':'等待领回全部已结束的队伍';
    if(mode==='together')return {wait:true,message};
    const later=slots.filter(x=>x.ready&&s.under?.next?.[x.bay]&&!skipped().includes(s.under.next[x.bay]));
    if(!later.length||!Number.isFinite(wait))return null;
    const free=freeList(info).length;
    const width=Math.min(st.runs||q.slotsMax,free+later.length);
    const duration=slots.filter(r=>r.ready&&r.end>r.start&&!r.recalled).map(r=>r.end-r.start).sort((a,b)=>a-b);
    const typical=duration[Math.floor(duration.length/2)];
    const rounds=Math.ceil(remaining/Math.max(1,width));
    const dispatchTime=Math.max(60000,st.out?.elapsed||0)+width*15000;
    const need=wait+dispatchTime+(rounds-1)*((typical||0)+dispatchTime);
    if(need>=q.resetAt-now||(!typical&&rounds>1))
      return {wait:false,message:'等齐可能用不完今日次数，有空洞就先派'};
    return {wait:true,message:'智能等齐 · '+message};
  }
  function cadenceControls(s,dis=''){
    const choices=[['free','有空就派'],['smart','智能等齐'],['together','全部领回再派']];
    const hint=st.cadence81==='together'?'全部队伍领回才开下一轮。临近重置也会等，可能少派。':
      st.cadence81==='smart'?'按剩余次数、返程时间和在途队伍的耗时估计。等齐可能少派时先用空洞。':
      '有可用空洞就规划下一轮，远古与幽暗仍按各自设置判断。';
    return '<div class="line"><span>补派时机</span><select data-plan="cadence81" aria-label="补派时机"'+dis+'>'+
      choices.map(([k,v])=>'<option value="'+k+'"'+(st.cadence81===k?' selected':'')+'>'+v+'</option>').join('')+'</select></div>'+
      '<div class="meta">'+hint+(st.cadence81!=='free'&&!PCC.pilot?.config?.take?' 未开自动领取时需手动领回。':'')+'</div>';
  }

  function highControls81(dis){
    const isHigh=highGoals81.includes(st.goal);
    const tabs=['balanced','high81','rare','candy'].map(k=>{
      const active=k==='high81'?isHigh:st.goal===k;
      return '<button class="btn small'+(active?' main':'')+'" data-act="plan-goal" data-goal="'+(k==='high81'?st.highPick81:k)+'" type="button"'+dis+'>'+(k==='high81'?'传说＋至尊':GOALS[k].name)+'</button>';
    }).join('');
    let h='<div class="title">优先收益</div><div class="options60 goals81">'+tabs+'</div>';
    if(!isHigh)return h+'<div class="meta">'+esc(GOALS[st.goal].hint)+'</div>';
    const presets=[['high81','两种合计'],['legend','至尊 ×3'],['supreme','至尊 ×10']];
    const w=currentWeights(),preset=PRESET_W[st.goal];
    const customized=w.some((v,i)=>v!==(preset[i]??3*preset[3]));
    h+='<div class="line"><span>高阶晶洞</span><select data-plan="highPick81" aria-label="传说与至尊折算"'+dis+'>'+
      presets.map(([k,v])=>'<option value="'+k+'"'+(st.goal===k?' selected':'')+'>'+v+(k===st.goal&&customized?'（自定义）':'')+'</option>').join('')+'</select></div>';
    return h+'<div class="meta">'+(customized?'本档沿用自定义权重。':esc(GOALS[st.goal].hint)+'。')+
      '传说 '+w[3]+' 分 · 至尊 '+w[6]+' 分。可在计算设置中调整。</div>';
  }
  function controls(dis=''){
    const opts=[['auto','自动判断'],['open','照常参选'],['skip','始终排除']];
    return '<div class="title">远古和幽暗<span class="sp"></span>'+
      (autoThemes().length<2?'<button type="button" class="btn small" data-act="both-auto80"'+dis+'>两洞都自动</button>':'')+'</div>'+
      modes80.map(([theme,k])=>'<div class="line"><span>'+esc(themeName(theme))+'</span><select data-plan="'+k+'" aria-label="'+esc(themeName(theme))+'派遣方式"'+dis+'>'+
        opts.map(([v,t])=>'<option value="'+v+'"'+(st[k]===v?' selected':'')+'>'+t+'</option>').join('')+'</select></div>').join('')+
      '<div class="meta">自动判断会用同一队比较不同主题和起点。按所选收益目标决定现在派出，还是留到下个洞。照常参选会尽量派满。始终排除的主题不会派遣。</div>'+
      '<div class="guide-switch plan-switch"><label><input type="checkbox" data-plan="allowMega"'+(st.allowMega?' checked':'')+dis+'> 试算 Mega 安装</label></div>';
  }
  const action80={send:'本轮派出',hold:'留到下轮',other:'本轮未选'};
  const score80=x=>Number(x).toLocaleString('zh-CN',{maximumFractionDigits:1});
  function themeDecision(o){
    const a=o?.auto80;
    if(!a)return '';
    const depth=x=>x.range80&&x.range80.low!==x.range80.high?x.range80.low+'–'+x.range80.high+' 层':x.floors<x.from?'未过起始层':(o.online?'平均 ':'')+score80(x.floors)+' 层';
    const detail=x=>depth(x)+' · '+score80(x.score)+' 分';
    let h='<div class="card"><div class="title">远古与幽暗 · 自动判断<span class="sp"></span><small>'+esc(GOALS[o.goal]?.name||'本轮收益')+'</small></div>';
    for(const x of a.decisions){
      const send=x.status==='send',z=x.alt;
      h+='<div class="guide-tip"><b>第 '+(x.bay+1)+' 洞 · '+esc(themeName(x.theme))+'</b>　'+H.tag(action80[x.status],send?'ok':'warn')+
        '<div class="meta">'+x.team.map(m=>esc((m.shiny?'★ ':'')+dex.name(m.id))).join(' / ')+'</div>'+
        '<b>'+esc(themeName(x.theme))+'</b>　'+x.from+' 层起 · '+detail(x)+
        '<div class="meta">传说 ×'+score80(x.geodes[3])+' · 至尊 ×'+score80(x.geodes[4])+' · 神奇糖果 ×'+score80(x.candy)+'</div>';
      if(x.other)h+='同队改去'+esc(themeName(x.other.theme))+'　'+detail(x.other)+'<br>';
      if(x.urgent)h+='<div class="meta">等到下轮可能少派一趟，优先保留今日次数。</div>';
      if(z)h+='<div class="meta">'+(z.known?'下个已知主题 · '+esc(themeName(z.themes[0])):'未刷新 · '+esc(z.themes.map(themeName).join('、'))+' 估计均值')+
        '　约 '+depth(z)+' · '+score80(z.score)+' 分</div>';
      else h+='<div class="meta">'+(send?'重置前没有可替代的空位，优先使用本轮名额。':'本轮可派队数有限，已安排其他洞。')+'</div>';
      if(x.range80||x.other?.range80||z?.range80)h+='<div class="meta">同条件复跑结果有差异，按较低收益比较。</div>';
      if(z&&x.status==='hold')h+='<div class="meta">预计等 '+esc(PCC.util.span(z.wait))+'，领回后重新计算。</div>';
      h+='</div>';
    }
    h+=a.held?'<div class="note ok">留 '+a.held+' 队等下轮，预计合计 '+score80(a.compared)+' 分。全部现在派出为 '+score80(a.full)+' 分。</div>':'';
    return h+'<div class="meta">按整轮收益选择。同队对照只换洞，其他洞可能已有更合适的队。后续主题和空位变化时重新计算。</div></div>';
  }
  const changeText=c=>(c.kind==='off'?'卸下':'装上')+(c.shiny?'异色':'')+dex.itemName(c.key)+'（'+dex.name(c.from)+' → '+dex.name(c.to)+'）';
  const projected=x=>x.map((v,i)=>TIERS[i]+' '+v.toFixed(1)).reverse().join(' · ');
  function strategyView(o){
    const z=o.strategy;if(!z)return '';
    const win=z.entries[z.selected];
    const label=win.labels[0];
    const difference=win.total-z.entries[z.bestNow].total;
    const note=z.entries.length===1?'各策略给出同一套本轮阵容。':
      z.bestTotal!==z.selected?'总分差距在估计误差内，优先本轮。':
      z.bestNow===z.selected?'这套队伍的本轮分和合计分均排在前面。':
      '为后续留人，合计预计多 '+Math.round(difference)+' 分。';
    const score=v=>Number.isFinite(v)?Math.round(v).toLocaleString('zh-CN'):'—';
    let h='<section class="strat55"><div class="title">全日择优<span class="sp"></span>'+H.tag(esc(label),'ok')+'</div>'+
      '<div class="meta">'+note+'</div><details data-keep="day55"><summary>比较 '+z.entries.length+' 套阵容 · 余下 '+(o.runs+z.tail)+' 趟</summary>'+
      '<div class="strat55-grid"><small>策略</small><small>本轮</small><small>后续</small><small>合计</small></div>';
    z.entries.forEach((x,i)=>{
      h+='<div class="strat55-result'+(i===z.selected?' selected':'')+'"><div class="strat55-grid"><b>'+esc(x.labels[0])+'</b><span>'+score(x.now)+'</span><span>'+score(x.after)+'</span><b>'+score(x.total)+'</b></div>'+
        '<small>传说 '+x.legend.toFixed(2)+' · 至尊 '+x.supreme.toFixed(2)+(i===z.selected?' · 已选':'')+'</small>'+
        (x.labels.length>1?'<small>同队 · '+esc(x.labels.slice(1).join('、'))+'</small>':'')+
        '<details data-keep="teams55-'+i+'"><summary>查看本轮队员</summary>'+
        x.squads.map(v=>'<div class="meta">'+esc(bayText(v)+themeName(v.theme))+'<br>'+v.team.map(m=>esc(fmtMember(m))).join('、')+'</div>').join('')+'</details></div>';
    });
    return h+'<div class="meta">先用 '+z.briefN+' 次路线估算起点，再用 '+z.n+' 组独立样本比较余下趟次。'+
      (z.tail?'后续 '+z.tail+' 趟按 '+z.scenarios+' 种主题排列估算，含已知主题 '+z.known+' 趟。新洞出现后重算。':'本轮即可覆盖剩余可安排的趟次。')+
      '先按不同预留比例选队，同队合并。比较时直接相加，不奖励平均分配。这里是选队估算，最终队伍、洞位和起点见下方方案。另计 '+z.used+' 次模拟。</div></details></section>';
  }


  function localDay82(){
    const w=currentWeights();
    return PCC.data.solo&&!effectiveOnline()&&st.stableDay&&highGoals81.includes(st.goal)&&
      ['adaptive','auto'].includes(st.reserveMode)&&(w[3]>0||w[6]>0);
  }
  function reserveHint82(){
    if(st.reserveMode==='visible')return '只比较本轮空洞。后续仍检查队员和石头是否够用。';
    if(effectiveOnline())return st.reserveMode==='adaptive'?'用多组样本比较本轮和后续的平均收益。':'按所选的预留强度给后续队伍评分。';
    if(localDay82())return '按奖励层拆队、补位。整批领回时按可能刷出的主题组合预留，零散补派优先按已公布的下一主题计算。';
    if(!highGoals81.includes(st.goal))return '选择「传说＋至尊」可按全天高阶掉落楼层预留队伍。';
    if(!st.stableDay)return '请在「计算设置」开启「交叉比较本轮队伍」以使用全日序号分配。';
    return '当前按队伍实力预留。选择「全日择优 · 本地序号」可按未来掉落楼层重新分配。';
  }
  const count82=v=>Number(v.toFixed(2)).toLocaleString('zh-CN');
  const highText82=pair=>'传说 ×'+count82(pair[0])+'　至尊 ×'+count82(pair[1]);
  const crewText82=members=>members.map(m=>esc((m.shiny?'★':'')+dex.name(m.id))).join(' / ');
  function scenario82(x){
    const actual=x.floors<x.from?'未过起点':x.floors+' 层';
    const last=x.floor?'最后一颗在 '+x.floor+' 层':'未拿到高阶晶洞';
    const share=x.weight>0&&x.weight<.9999?' · 分配占比 '+count82(x.weight*100)+'%':'';
    return '<div class="meta"><b>'+esc(themeName(x.theme))+'</b>'+share+' · '+x.from+' 层起 → '+actual+'<br>'+
      highText82(x.geodes.slice(3))+'<br>'+last+(x.next?' · 下一颗在 '+x.next+' 层':'')+'</div>';
  }
  function reserveRow82(o,x){
    const v=x.day82;
    const head='<b>#'+(x.runN??o?.n0+x.index)+'</b> · ';
    if(v)return '<details data-keep="future82-'+x.runN+'" class="guide-tip"><summary>'+head+
      (v.known?'已知主题':'主题估算')+' · '+highText82(x.geodes.slice(3))+'</summary>'+
      crewText82(x.team)+v.tests.map(scenario82).join('')+'</details>';
    return '<div class="guide-tip">'+head+(x.hold80?'暂留 · '+esc(x.hold80.themes.map(themeName).join(' / '))+'（待复核）':'假设'+esc(themeName(x.theme))+' · 第 '+x.from+' 层')+
      '<br>'+crewText82(x.team)+'<br>预计传说 '+x.geodes[3].toFixed(2)+' · 至尊 '+x.geodes[4].toFixed(2)+'</div>';
  }
  function searchReport84(o){
    const r=o.regroup;
    if(!r)return '';
    const label=r.changed?(r.borrowed?'跨轮换人':'调整本轮'):r.reserved?'重排预留':'保留原阵容';
    const p=r.before,q=r.now;
    const text=(p[0]===q[0]&&p[1]===q[1])?'本轮收益不变 · '+highText82(q):
      '本轮重组前　'+highText82(p)+'<br><b>本轮重组后　'+highText82(q)+'</b>';
    return '<details class="guide-tip" data-keep="regroup84"><summary>拆队重组 · '+label+'</summary>'+
      '<div class="meta">'+text+'</div>'+
      '<div class="meta">追加比较 '+r.trios+' 种阵容 · 涉及 '+r.people+' 只 · 追加 '+num(r.used)+' 次试算</div>'+
      (r.quick?'<div class="meta">快速初选也参与比较 · '+highText82(r.quick)+'</div>':'')+
      '<div class="meta">本轮换入 '+r.peopleChanged+' 只，其中来自预留队 '+r.borrowed+' 只。'+
      (r.reserved?'重新组建 '+r.reserved+' 支预留队。':'')+'</div>'+
      (r.groups?'<div class="meta">'+(r.joint?'整批领回 · 分批比较 '+r.groups+' 种主题组合，洞位不重复使用。':
        '按返程顺序计算。未公布的主题按可选情况估算。')+'实际刷新后重新选队。</div>':'')+
      (o.auto80?.held?'<div class="meta">以上为暂缓判断前的试算，请以最终派遣名单为准。</div>':'')+'</details>';
  }
  function dayPanel82(o){
    const d=o?.day82;
    if(!d)return o.regroup?'<div class="card">'+searchReport84(o)+'</div>':'';
    if(d.reason)return '<div class="card"><b>全日序号分配</b><div class="meta">'+esc(d.reason)+'</div></div>';
    const change=d.changed?'已重新分配':o.regroup?.reserved?'重排预留':'保留本轮队伍';
    const first=d.original.some((x,i)=>Math.abs(x-d.control[i])>1e-7);
    const moved=d.changed||first;
    const end=d.from+d.count-1;
    return '<div class="card"><div class="title">全日序号分配<span class="sp"></span>'+H.tag(change,d.changed?'ok':'')+'</div>'+
      '<div class="meta">#'+d.from+' – #'+end+' · '+d.teams+' 支候选队 · 复核 '+d.reviewed+' 套分配</div>'+
      '<div class="guide-tip">'+(first?'原始顺序　'+highText82(d.original)+'<br>':'')+
      (d.enhanced?'重组前　':'只调后续　')+highText82(d.control)+'<br><b>全日择优　'+highText82(d.chosen)+'</b>'+
      '<div class="meta">'+(d.gain>1e-7?'预计多 '+score80(d.gain)+' 分。':moved||o.regroup?.reserved?'预计得分未降低。':'未找到更高分的分配。')+
      '小数为不同主题的估算均值。</div></div>'+searchReport84(o)+
      d.saved.map(x=>'<div class="meta"><b>'+(x.to?'预留给 #'+x.to:'本轮省下')+'</b> · 原第 '+(x.from+1)+' 洞<br>'+crewText82(x.team)+'</div>').join('')+
      (d.reduced?'<div class="meta">以上为远古、幽暗暂缓判断前的对照。最终以本轮方案为准。</div>':'')+
      (d.available>d.count?'<div class="meta">重置前预计赶不上 '+(d.available-d.count)+' 趟，未计入收益。</div>':'')+
      '<details data-keep="future82"><summary>逐趟查看预留与奖励层</summary>'+
      (o.regroup?.joint?'<div class="meta">分配占比表示在试算的刷新结果中，这队被安排到该主题的比例。</div>':'')+
      d.forecast.map(x=>reserveRow82(o,x)).join('')+'</details>'+
      '<div class="meta">仅比较本次尚未出发的趟次。未刷新主题按样本均值显示，实际洞位刷新后重新核对。</div></div>';
  }

  function pendingDay82(s){
    const last=previous82,base=PCC.underground.nextRunIndex(s);
    if(!last||last.owner!==pinKey(s)+'|'+PCC.parisDay(PCC.now())||!localDay82()||base<last.base)return '';
    if(!s?.under)return '';
    const q=PCC.underground.quota(s,PCC.now());
    const count=Math.min(q.left,(dayLimit(s)||q.perDay)-q.sent);
    const rows=last.forecast.filter(x=>x.runN>=base&&x.runN<base+count);
    if(!rows.length)return '';
    return '<div class="card"><details data-keep="queue-day82"><summary>后续预留 · '+rows.length+' 趟</summary>'+
      '<div class="meta">上一轮的预留参考。洞位刷新后会按可用队员复算。</div>'+
      rows.map(x=>reserveRow82(null,x)).join('')+'</details></div>';
  }
  function outlook(o){
    const later=o.forecast||[];
    const history=PCC.pilot?.today(save())?.rows||[];
    const whole=o.projection.geodes.map((n,i)=>n+history.reduce((a,r)=>a+(r.geodes[i]||0),0));
    const sugar=o.projection.candy+history.reduce((n,r)=>n+r.candy,0);
    const coverage=o.slots.length+later.length+history.length;
    const moved=o.laterIds?.length&&memberStamp(save(),o.laterIds)!==o.laterStamp;
    return '<div class="card"><div class="title">全日安排<span class="sp"></span><small>'+(o.limitDay<o.perDay?'上限 '+o.limitDay:'今日 '+o.perDay)+' 趟 · 已派 '+o.sent+'</small></div>'+
      '<div class="guide-stat"><span>可立即派 <b>'+o.slots.length+'</b></span><span>后续预留 <b>'+later.length+'</b></span><span>未覆盖 <b>'+Math.max(0,(o.remaining??o.left)-o.slots.length-later.length)+'</b></span></div>'+
      '<div class="guide-tip">今日估计 · 覆盖 '+coverage+' / '+(o.limitDay||o.perDay)+' 趟<br><b>'+esc(projected(whole))+'</b><br>神奇糖果约 '+sugar.toFixed(1)+' 颗</div>'+
      (moved?'<div class="note warn">预留成员已有变化，全天估计仅供参考。下一轮按实际可用队员重算，本轮已选队伍仍会逐只核验。</div>':'')+
      '<div class="meta">包含已记录的出发、'+(o.online?'本轮复核的平均期望':'本地序号的模拟掉落')+'和后续估计。实际坑洞刷新后重算，未记录的历史及未覆盖趟次不计入。</div>'+
      (later.some(x=>!x.day82)?'<details data-keep="reserve-plan"><summary>查看其他预留队伍</summary>'+later.filter(x=>!x.day82).map(x=>reserveRow82(o,x)).join('')+'</details>':'')+
      (o.orderList.length?'<details data-keep="compare-orders"><summary>比较 '+o.orderList.length+' 种派发顺序</summary><div class="meta">'+(o.online?'同队各起点分数不随本地序号变化。相同期望下按本地模拟掉落排顺序，不改变起点。':'每个顺序都按出发序号比较搭配和起点。')+'分数只在同一目标下有意义。</div>'+
      o.orderList.map((x,i)=>'<div class="guide-tip">'+(i?'':'推荐 · ')+'洞 '+x.bays.join(' → ')+' · '+x.score+' 分<br>出发层 '+x.starts.join(' / ')+'</div>').join('')+'</details>':'')+
      '<div class="meta">自动评分涉及安装的候选共 '+o.changesTested+'  组。'+(o.online?'本轮同队各起点一律按平均收益选层。':'本地模式按对应序号的掉落计分。')+'</div></div>';
  }

  function rewardComparison(model,actual,label){
    if(model?.mismatch)return '<div class="note warn">实际出发时的队员口味与方案不同，无法按同一条件对比。</div>';
    if(!model?.rewardPlan)return '<div class="meta">没有匹配到这趟的出发前方案。</div>';
    const p=model.rewardPlan;
    const rows=TIERS.map((name,i)=>[name+'晶洞',p.geodes[i]||0,actual.geodes?.[i]||0]);
    rows.push(['神奇糖果',p.candy,actual.candy],['碎片',p.shards,actual.shards],['金币',p.money,actual.money]);
    const fmt=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:2});
    return '<div class="guide-tip"><b>方案奖励对比</b><div class="meta">差值 = '+esc(label)+'减方案。双方均按领取前的掉落计算。</div>'+
      '<div class="dtable" style="grid-template-columns:repeat(4,minmax(0,1fr))"><span>奖励</span><span>方案'+esc(p.mode)+'</span><span>'+esc(label)+'</span><span>差值</span>'+
      rows.filter(([,plan,actual])=>Number.isFinite(plan)&&Number.isFinite(actual)).map(([name,plan,actual])=>{
        const difference=Math.round((actual-plan)*100)/100;
        return '<span>'+esc(name)+'</span><b>'+fmt(plan)+'</b><b>'+fmt(actual)+'</b><b class="'+
          (difference>0?'good':difference<0?'bad':'')+'">'+(difference>0?'+':'')+fmt(difference)+'</b>';
      }).join('')+'</div></div>';
  }
  function expeditionComparison(s,info,now){
    if(!info?.ready)return '<div class="card">'+esc(info?.why||'暂无探险数据。')+'</div>';
    const records=PCC.pilot?.today?.(s)?.rows||[];
    const slots=new Map((s.under?.slots||[]).map(slot=>[String(slot.id??slot.start),slot]));
    const q=info.quota;
    const summary='<div class="meta">今天已派 <b>'+q.sent+' / '+q.perDay+'</b> 趟 · 最深第 <b>'+q.best+'</b> 层</div>';
    const active=PCC.expeditionCards(info,now,run=>{
      if(!run.ready)return '';
      if(run.truncated)return '<div class="note warn">游戏的探险记录不完整，暂不计算差值。</div>';
      const cached=records.find(row=>row.id===run.id&&row.ms===run.start)?.model;
      const model=cached?.rewardPlan||cached?.mismatch?cached:F.match(slots.get(run.id),st.out)||cached;
      const loot=run.done?run.lootNow:run.lootFinal;
      return rewardComparison(model,{...loot,candy:loot.items?.['rare-candy']||0},
        run.recalled?'召回实得':run.done?'实际掉落':'在途全程');
    });
    const past=records.filter(row=>row.done&&!row.truncated&&!slots.has(row.id)&&row.model?.rewardPlan);
    const history=past.length?'<details data-keep="plan-compared-history"><summary>已领回的对比记录（'+past.length+' 趟）</summary>'+
      past.map(row=>'<div class="card"><b>'+esc(bayText(row)+themeName(row.theme))+'</b><div class="meta">第 '+row.from+' 层出发 · '+row.to+' 层结束</div>'+
        rewardComparison(row.model,row,row.recalled?'召回实得':'实际掉落')+'</div>').join('')+'</details>':'';
    return summary+active+history;
  }

  /* ---------- 视图 ---------- */
  PCC.views.plan = function () {
    const s = save();
    if (!s) return H.noSave();
    const info = PCC.underground && PCC.underground.analyze ? PCC.underground.analyze(s, PCC.now()) : null;
    const q = info && info.ready ? info.quota : null;
    const left = q && info.unlocked ? q.left : 0;
    const starts = (q && q.starts && q.starts.length ? q.starts : [1]).slice().sort((a, b) => a - b);
    const dis = st.running ? ' disabled' : '';
    const board = boardOf(info);
    const freeBays = usableCount(board);

    let h='<div class="card"><div class="title">当前洞位<span class="sp"></span><small>剩 '+left+' 趟 · 空闲 '+freeBays+' 洞</small></div>';
    if (!info?.unlocked) return h + '<div class="meta">取得森林徽章解锁地下通道后，可生成今日方案。</div></div>';
    const usedIds=Object.keys(q?.used||{}).filter(uid=>q.used[uid]);
    const known=new Map([...(s.mons||[]),...(s.under?.slots||[]).flatMap(x=>x.mons||[]),...(PCC.friends?.offers(s)||[])].map(m=>[String(m.uid),m]));
    h+='<details data-keep="plan-used"><summary>今日已出发，排除 '+usedIds.length+' 只</summary>'+usedIds.map(uid=>{
      const m=known.get(String(uid));return '<div class="meta">'+esc(m?mName(m):'已不在电脑中的队员')+' · 个体 '+esc(String(uid).slice(-6))+'</div>';
    }).join('')+'</details>';
    h+='<div class="meta">好友助战每队最多 1 只，出发后占用到游戏次日（巴黎时间零点）。需通关神奥和助战所属地区联盟。</div>';
    /* 现有坑洞：只在这里面挑，绝不出现洞里没有的主题 */
    if (board.length) {
      h += '<div style="margin-top:8px">' +
        '<div class="picked">' + board.map((b) => {
          const skip = b.status==='free'&&skipped().includes(b.theme);
          return '<span style="display:inline-flex;align-items:center;gap:3px">' +
            '<b>' + (b.bay + 1) + '</b>' + esc(themeName(b.theme)) +
            H.tag(skip ? '跳过' : (b.status === 'away' ? '探险中' : b.status==='ready'?'待领取':autoThemes().includes(b.theme)?'自动':'空闲'), skip ? 'warn' : (b.status === 'away' ? 'gold' : 'ok')) +
            '</span>';
        }).join('') + '</div>' +
        '</div>';
    }
    if(board.some(b=>b.status==='free'&&['ancient','dark'].includes(b.theme)))h+='<div class="acts"><button type="button" class="btn small" data-act="pane60" data-part="limits">远古和幽暗 · '+(autoThemes().length===2?'自动判断':'调整选择')+' ›</button></div>';
    h+='</div><div class="card">';
    h+=highControls81(dis)+cadenceControls(s,dis);
    const gate=groupDecision(s,info);
    if(gate)h+='<div class="meta">'+esc(gate.message)+'。手动生成仅试算当前空洞。</div>';
    h += '<div class="line"><span>每轮上限</span><span><select data-plan="runs"' + dis + '>' +
      '<option value="0"' + (!st.runs ? ' selected' : '') + '>全部（剩 ' + left + ' 趟）</option>' +
      Array.from({ length: left }, (_, i) => i + 1).map((n) => '<option value="' + n + '"' + (Math.min(st.runs, left) === n ? ' selected' : '') + '>' + n + ' 趟</option>').join('') +
      '</select></span></div>';

    if(dayLimit(s))h+='<div class="meta">已启用自动派遣，按今日上限 '+dayLimit(s)+' 趟规划，含手动出发。</div>';
    let limits='<div class="card"><div class="title">洞穴与形态</div>'+controls(dis)+'<div class="meta">有队伍未领回的洞不会派遣。试算只给建议，实际安装需在自动化中开启。</div>';
    limits+='<div class="line"><span>保留主力</span><span><label><input type="checkbox" data-plan="reserve"'+(st.reserve?' checked':'')+dis+'> 排除当前冒险队伍中的 '+(s.team?.length||0)+' 只</label></span></div>';
    limits+=heldInfo(s)+pinBox(s,dis)+'</div>';
    if(left>1){
      const isOnlineMode=effectiveOnline();
      h+='<div class="line"><span>后续预留</span><select data-plan="reserveMode" aria-label="预留强度"'+dis+'>'+
        [['adaptive',isOnlineMode?'全日择优 · 多策略':'全日择优 · 本地序号'],['auto','随目标调整'],...(!isOnlineMode&&st.reserveMode!=='day'?[]:[['day',isOnlineMode?'多留主力':'多留主力（仅多次期望）']]),['current','兼顾后续'],['visible','只看本轮收益']].map(([k,name])=>
          '<option value="'+k+'"'+(st.reserveMode===k?' selected':'')+'>'+name+'</option>').join('')+'</select></div>'+
        '<div class="meta">'+esc(reserveHint82())+'</div>';
    }
    h+='</div>';
    let tuning='<div class="card">';
    if(st.goal!=='balanced') {
    tuning += '<div class="line"><span>其余收益</span><span><select data-plan="lootMode"' + dis + '>' +
      '<option value="tie"' + (st.lootMode === 'tie' ? ' selected' : '') + '>同分时优先（推荐）</option>' +
      '<option value="value"' + (st.lootMode === 'value' ? ' selected' : '') + '>碎片金币也算收益（可能牺牲低阶晶洞）</option>' +
      '<option value="off"' + (st.lootMode === 'off' ? ' selected' : '') + '>完全只看晶洞</option>' +
      '</select></span></div>';

    /* 自定义权重：七项收益各自的打分权重，覆盖当前目标的默认值 */
    const curW = currentWeights();
    tuning += '<details data-keep="weights60" style="margin-top:8px"><summary>自定义收益权重</summary>' +
      '<div class="meta" style="margin:4px 0">数字越大越优先。填 0 可忽略该项，清空可恢复默认值。各目标单独保存。至尊默认按传说的 '+(st.goal==='supreme'?10:st.goal==='high81'?1:3)+' 倍计分。</div>' +
      '<div class="picked">' + WLABELS.map((lb, i) =>
        '<label class="opt sub" style="flex:1 1 40%"><span>' + esc(lb) + '</span>' +
        '<input type="number" min="0" step="1" data-plan="weight" data-i="' + i + '" value="' + curW[i] + '"' + dis + ' style="width:70px;padding:3px 6px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--text);font-size:12px"></label>').join('') +
      '</div>' +
      '<div class="acts" style="margin-top:6px">' +
      ['high81','legend','supreme','rare','candy'].map((k) => '<button class="btn small" data-act="plan-weight-preset" data-goal="' + k + '" type="button">套用' + GOALS[k].name + '默认</button>').join('') +
      '<button class="btn small" data-act="plan-weight-reset" type="button">本目标恢复默认</button></div></details>';

    }
    tuning += '<div class="line"><span>初筛预算</span><span><select data-plan="budget"' + dis + '>' +
      [[180, '快速（180 次）'], [240, '标准（240 次）'], [420, '精细（420 次）'],[540,'深入（540 次）'],[900,'加深搜索（900 次）']].map(([n, t]) =>
        '<option value="' + n + '"' + (st.budget === n ? ' selected' : '') + '>' + t + '</option>').join('') +
      '</select></span></div>';
    tuning+='</div>';
    const fl=floorReview();
    const isOnlineMode=effectiveOnline();
    const revN=effectiveReviewCount();
    const review='<div class="card">'+fl.controls(dis,true)+fl.timingControls(dis);
    const remaining=dayLimit(s)?Math.min(left,Math.max(0,dayLimit(s)-q.sent)):left;
    const trips=Math.min(remaining,freeBays,st.runs||left);
    const per=revN*(isOnlineMode?starts.length:1);
    const fmt=n=>n.toLocaleString('zh-CN');
    let more='<div class="guide-tip sum50"><b>'+revN+' 次 / '+(isOnlineMode?'起点':'队')+'</b> · 每队 '+fmt(per)+' 次<br>本轮最多 '+trips+' 队，共 '+fmt(per*trips)+' 次复核。'+
       '<div class="meta">若余下 '+remaining+' 趟均按当前起点数运行，合计 '+fmt(per*remaining)+' 次。队伍搜索与复筛另计。复核越多用时越长，展开结果无需重算。</div></div>';
    if(!isOnlineMode&&PCC.data.solo){
      more='<div class="guide-tip">本地序号 · 已知洞位按本次掉落选层，样本均值仅供参考。各队额外计算 '+revN+' 次参考样本。</div>';
      more+='<label class="opt"><input data-plan="stableDay" type="checkbox"'+(st.stableDay?' checked':'')+dis+'><span>交叉比较本轮队伍<small>比较洞位和出发顺序后，再从电脑补人、跨队换人和重排站位。各起点按本地序号核算。开启后可在「今日目标」选「传说＋至尊」和「全日择优」，让预留队也参与拆队。精细和深入档会在有提升空间时加入快速初选候选，耗时较长。</small></span></label>';
    }else if(isOnlineMode&&revN>=96&&left>1){
      more+='<label class="opt"><input data-plan="stableDay" type="checkbox"'+(st.stableDay?' checked':'')+dis+'><span>本轮换洞复筛<small>有两队以上时，保持队员、形态和后续预留不变，比较最多 24 种队伍与洞位的搭配。额外样本确认收益优势后才换洞。</small></span></label>';
    }
    const config=review+more+'</div>'+tuning;
    const head=friendReadStatus(s)+'<div class="bar60"><span>'+esc(GOALS[st.goal].name)+' · '+(isOnlineMode?revN+' 次':'本地序号')+'</span>'+
      (st.running
        ? '<button class="btn small" data-act="plan-cancel" type="button">停止（已算 ' + st.used + ' 次）</button>'
        : '<button class="btn small main" data-act="plan-run" type="button"' + (remaining&&!refreshingFriends ? '' : ' disabled') + '>生成方案</button>') +
      '</div>';

    let output='';
    if(st.running) {
      const progress=Math.min(100,100*st.used/Math.max(1,st.budgetUsed));
      output+='<div class="card"><div class="fr-track"><i style="width:'+progress+'%"></i></div><div class="meta">'+esc(st.stage||'准备引擎')+
        ' · '+st.used+' / '+st.budgetUsed+' 次 · '+Math.floor((Date.now()-st.began)/1000)+' 秒'+(st.parallel?' · '+st.parallel+' 线程':'')+esc(st.estimate||'')+'</div></div>';
    }
    if(st.error)output+='<div class="note bad">'+esc(st.error)+'</div>';
    if(st.out?.ok&&!validPlan(st.out,s))output+='<div class="note warn">进度或设置已变化，请重新规划。</div><details data-keep="plan-recent"><summary>上一轮顺序</summary><p class="meta" style="white-space:pre-line">'+esc(planText(st.out))+'</p></details>';
    else if(st.out?.ok)output+=resultHtml(st.out);
    if(st.out)output+='<div class="acts"><button class="btn small" data-act="plan-clear" type="button"'+dis+'>清除结果</button></div>';
    if(!output)output='<div class="card">尚无方案。核对目标和排除项后，点上方按钮生成。</div>';
    const entry='<div class="acts"><button class="btn small" data-tab="autounder">派遣与领取 ›</button></div>';
    const history=(PCC.pilot?.ledgerView(s)||'')+(PCC.pilot?.historyCard?.(s)||'');
    return head+ui.panes([
      ['base','今日目标',h+entry+history],
      ['limits','排除与保留',limits+entry],
      ['tune','计算设置',config],
      ['out','看方案',output,st.out?.ok||st.running],
      ['actual','探险对比',()=>expeditionComparison(s,info,PCC.now())]
    ],st.out?.ok||st.running?'out':'base');
  };

  function allocationView81(o){
    const a=o.allocation81;
    if(!a||!a.swaps&&!a.probes)return '';
    const loot=x=>'传说 ×'+x[0]+' · 至尊 ×'+x[1];
    const changed=a.swapped||a.releases.length;
    const label=a.swapped?'整队互换后更优':a.releases.length?'保留强队给后续':'保留原分配';
    return '<details data-keep="allocation81"><summary>高阶晶洞换队对照 · '+label+'</summary>'+
      '<div class="meta">先按同一出发顺序核对整队互换 '+a.swaps+' 组、替补 '+a.probes+' 组。'+
      (o.day82?.changed||o.regroup?.changed?'以下为全日重排前的本轮对照，实际出发见最终队伍。':o.auto80?.held?'以下是暂缓决策前的整轮对照，实际出发以最终队伍为准。':'已按可选起点、掉落和共享石板重算。')+'</div>'+
      '<div class="guide-tip">初选　'+loot(a.before)+(changed?'<br>换队　'+loot(a.after):'')+'</div>'+
      a.planTrials.map(t=>'<div class="meta">洞 '+(t.a+1)+' 与洞 '+(t.b+1)+' 互换 · '+loot(t.high)+' · '+score80(t.score)+' 分</div>').join('')+
      a.releases.map(r=>'<div class="guide-tip">第 '+(r.bay+1)+' 洞换替补 · '+r.was+' → '+r.now+' 层<br>留到后续 · '+r.saved.map(id=>esc(dex.name(id))).join('、')+'</div>').join('')+'</details>';
  }
  function resultHtml(o) {
    if (!o.ok) return '<div class="card"><div class="note bad">' + esc(o.why || '没算出结果') + '</div></div>';
    const total = o.total || { geodes: [0, 0, 0, 0, 0], score: 0 };
    let h=dayPanel82(o)+themeDecision(o)+outlook(o);
    if(Number.isInteger(o.friendCandidates)){
      const selected=new Set(o.slots.flatMap(r=>r.team.filter(m=>m.lent).map(m=>m.uid))).size;
      const reserved=new Set((o.forecast||[]).flatMap(r=>r.team.filter(m=>m.lent).map(m=>m.uid))).size;
      h+='<div class="guide-tip"><b>好友助战计算</b> · 引擎纳入候选 '+o.friendCandidates+' 只 · 本轮选用 '+selected+' 只 · 后续预留 '+reserved+' 只'+
        '<div class="meta">'+(o.friendCandidates?'仅 V 阶好友助战参与规划。金币、碎片和普通道具的预测已计入实际加成。':'本次没有 V 阶好友助战进入计算。')+'</div>'+
        (o.friendComparison?'<div class="meta">已对照纯自有方案 · '+(o.friendComparison.ownSelected?'纯自有方案胜出':'保留含助战候选池的方案')+'</div>':'')+'</div>';
    }
    if(!o.slots.length&&o.auto80?.held)return h+'<div class="note">本轮暂缓派遣，洞位或条件变化后重新规划。开启自动领取可在队伍返回后继续。</div>';
    h+='<div class="card">'+strategyView(o);
    if(o.forecast?.length&&o.timeRule?.mode!=='off'){
      const s=save(),now=PCC.now(),q=PCC.underground.quota(s,now),timeLeft=q.resetAt-now;
      const lanes=o.slots.map(sl=>o.online?sl.review?.meanMs:sl.ms);
      for(const r of s?.under?.slots||[])lanes.push(Math.max(0,(+r.end||now)-now));
      if(timeLeft>0&&lanes.length>=o.board.length&&lanes.every(v=>Number.isFinite(v)&&v>=timeLeft)){
        h+='<div class="note warn">距离游戏日重置只剩 '+esc(PCC.util.span(timeLeft))+'，预计本轮结束前没有空位承接后续趟次。此提醒不改变分数。</div>';
      }
    }
    h += '<div class="title"><span>本轮方案</span><span class="sp"></span><small>' + o.runs + ' 趟 · 搜索 ' + o.searchUsed + ' · 复核 '+o.reviewUsed+' 次</small></div>';
    h += '<div class="meta">'+(o.parallel>1?o.parallel+' 线程':'单线程')+(o.fallback?'（自动回退）':'')+' · 耗时 '+((o.elapsed||0)/1000).toFixed(1)+' 秒</div>';
    if(save()?.mons?.length!==o.initialSize)h+='<div class="meta">电脑成员数量有变化，方案内队员未变。新获得的成员会在下次规划时参与选队。</div>';
    if(o.teamPass?.local72&&!o.auto80?.held)h+='<div class="meta">整轮初选 · '+o.teamPass.candidates+' 种搭配与顺序 · '+(o.teamPass.changed?'已调整，较原搭配增加 '+(o.teamPass.gain>0&&o.teamPass.gain<.01?'不到 0.01':o.teamPass.gain.toFixed(2))+' 分':'保留原搭配')+'</div>';
    else if(o.teamPass&&!o.auto80?.held)h+='<div class="meta">本轮换洞复筛 · '+o.teamPass.candidates+' 种分配 · 追加 '+o.teamPass.used+' 次模拟 · '+(o.teamPass.changed?'已调整队伍与洞位的搭配':'保留原搭配')+'</div>';
    if(o.teamPass?.refine&&!o.auto80?.held){
      const v=o.teamPass.refine;
      h+='<div class="guide-tip"><b>'+(v.exact?'本趟已穷举所有可用组合':'本轮换人复核')+'</b> · '+o.pool+' 只可派，其中 '+v.people+' 只参与最后复核 · '+v.candidates+' 组队伍与站位 × '+v.starts+' 个起点'+
        '<div class="meta">'+(v.gain>0?'复核后增加 '+(v.gain<.01?'不到 0.01':v.gain.toFixed(2))+' 分':'保留换人前方案')+' · '+v.used+' 次额外推演'+
        (v.exact?'':' · 限定搜索范围，未穷举整个电脑')+'</div></div>';
    }
    if(o.sequenceUsed)h+='<div class="meta">已按前队占用的石板补算 '+o.sequenceUsed+' 次，校正在途石板对本地掉落的影响。</div>';
    if(o.forecast.length)h+='<div class="meta">分配方式 · '+(o.day82?'全日序号':o.reserveMode==='adaptive'?'全日择优':o.reserveMode==='visible'?'只看本轮收益':o.reserveMode==='day'?'多留主力':'兼顾后续')+' · 后续 '+o.forecast.length+' 队会按新洞位重算</div>';
    const nowSums=total.geodes.map((_,i)=>o.slots.reduce((n,r)=>n+(r.review?.expected?.geodes?.[i]||0),0));
    if(!o.online)h+='<div class="guide-tip"><b>本轮 '+o.slots.length+' 趟 · 按出发顺序预测</b><br>传说 ×'+total.geodes[3]+'　至尊 ×'+total.geodes[4]+'　神奇糖果 ×'+total.candy+'</div>';
    else h+='<div class="guide-tip">本轮 '+o.slots.length+' 趟样本均值合计 · 传说 '+nowSums[3].toFixed(2)+' · 至尊 '+nowSums[4].toFixed(2)+'<br>可在各洞下方用其他队伍和起点复测。</div>';
    h+=allocationView81(o);
    h+='<details data-keep="local-plan-47"><summary>本地单次模拟合计</summary>';
    h += '<div class="line"><span>单次晶洞</span><span>' + esc(geoText(total.geodes)) + '</span></div>';
    if (total.candy) h += '<div class="line"><span>神奇糖果</span><span>×' + num(Math.round(total.candy)) + '</span></div>';
    h += '<div class="line"><span>碎片 / 金币</span><span>' + num(Math.round(total.shards)) + ' 碎片 · ' + num(Math.round(total.money)) + '₽</span></div>';
    h += '</details><div class="meta" style="margin-top:6px">目标　' + esc((GOALS[o.goal] || GOALS.legend).name) +
      ' · 开放起点 ' + (o.starts || []).join(' / ') + ' 层' +
      (o.themes && o.themes.length ? ' · 只用了 ' + o.themes.map(themeName).join('、') : '') + '</div>';
    if (o.note) h += '<div class="note" style="margin-top:6px">' + esc(o.note) + '</div>';

    h += '<div style="margin-top:8px">';
    o.slots.forEach((sl) => {
      h += '<div style="margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,.06)">';
      h += '<div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:6px">' +
        '<b>第 ' + (o.sent + sl.idx + 1) + ' 趟' + (sl.bay != null ? ' · 第 ' + (sl.bay + 1) + ' 洞' : '') + '</b>' +
        '<span>' + esc(themeName(sl.theme)) + '</span>' +
        '<small style="margin-left:auto">第 ' + sl.from + ' 层出发</small></div>';
      if(sl.changes.length)h+='<div class="note warn">'+sl.changes.map(x=>esc(changeText(x))).join('<br>')+'</div>';
      h+=rosterView(sl.team)+F.timeNote(sl.timeOption,sl.timeOption?.applied);
      const projected=o.day82?.now?.find(x=>x.runN===sl.runN&&x.from===sl.from&&x.theme===sl.theme&&
        x.floors===sl.floors&&x.team.every((m,i)=>m.uid===sl.team[i]?.uid));
      const localCard='<div class="guide-tip local72"><b>出发序号 #'+sl.runN+' · '+(sl.floors<sl.from?'起始层未通过':'通过第 '+sl.floors+' 层')+'</b> · 约 '+esc(PCC.util.span(sl.ms))+'<br>'+esc(geoText(sl.geodes))+' · 神奇糖果 ×'+sl.candy+
        (sl.high81?.length?'<br>高阶晶洞　'+sl.high81.map(x=>(x.t===4?'至尊':'传说')+' '+x.floor+' 层').join('、'):'<br>本趟无传说或至尊晶洞')+
        (projected?.next>sl.floors?'<br>下一颗高阶预计在 '+projected.next+' 层，还差 '+(projected.next-sl.floors)+' 层':'')+
        (sl.plates72?.length?'<br>石板　'+sl.plates72.map(x=>esc(PCC.data.plateNames[x.type]||x.type)+'（'+x.floor+' 层）').join('、'):'')+
        (sl.fossils72?.length?'<br>化石　'+sl.fossils72.map(x=>esc(dex.name(x.id))+'（'+x.floor+' 层）').join('、'):'')+'</div>';
      if(!o.online)h+=localCard;
      if(sl.range80)h+='<div class="note warn">独立复跑有差异 · '+sl.range80.low+'–'+sl.range80.high+' 层 · 采用较低收益，派出后核对游戏回执。</div>';
      if(o.online&&sl.review)h+='<div class="meta">每趟期望 · 传说 '+sl.review.expected.geodes[3].toFixed(2)+' · 至尊 '+sl.review.expected.geodes[4].toFixed(2)+' · 神奇糖果 '+sl.review.expected.candy.toFixed(1)+'</div>';
      h+='<div class="fr-title pick49" data-plan-bay="'+sl.bay+'" data-start="'+sl.from+'"><b>'+esc((GOALS[o.goal]||GOALS.legend).name)+'</b><span>'+(o.online?'每趟分':'本地分')+' <b>'+sl.score+'</b></span></div>';
      if(o.online&&sl.reviews.every(r=>!r.passes))h+='<div class="note warn">这队在全部起点的复核中均未通过首层，建议更换队伍。</div>';
      const reference=F.block(sl.review,'plan-'+sl.bay,o.online);
      h+=o.online?reference:'<details data-keep="samples72-'+sl.bay+'"><summary>其他随机样本 · '+sl.review.n+' 次，仅供参考</summary>'+reference+'</details>';
      if(!o.online)h+='<details data-keep="alt-'+sl.bay+'"><summary>同队全部起点 · #'+sl.runN+' 掉落对照</summary>'+
        '<div class="meta">按本地出发序号推演，改变出发顺序后需要重算。</div>'+
        '<div class="dtable"><span>起点</span><span>到达</span><span>传说</span><span>至尊</span><span>本地分</span>'+
        sl.alternatives.map(x=>[x.from,x.floors<x.from?'未过':x.floors,x.geodes[3],x.geodes[4],x.score].map(v=>'<b class="'+(sl.from===x.from?'good':'')+'">'+v+'</b>').join('')).join('')+'</div></details>';
      h+=compareBox(o,sl);
      if(o.online)h+='<div class="guide-tip">本地单次 #'+sl.runN+' · '+(sl.floors<sl.from?'起始层未通过':'通过第 '+sl.floors+' 层')+'<br>'+esc(geoText(sl.geodes))+' · 糖果 '+(sl.candy||0)+'</div>';
      h += '</div>';
    });
    h += '</div>';

    h += '<div class="acts" style="margin-top:10px"><button class="btn small" data-act="plan-copy" type="button">' +
      (st.copied ? '已复制' : '复制方案') + '</button>'+
      (o.slots.length?'<button class="btn small" data-act="plan-stage" type="button"'+(staging?' disabled':'')+'>一键上阵</button>':'')+'</div>';
    h += '<div class="note" style="margin-top:6px">请按趟次派队。开启自动派遣时会按这里的顺序执行。洞号按游戏内从左到右编号，可能与派发顺序不同。坑洞主题变化后请重新生成方案。</div>';
    h += '<details data-keep="plan-text" style="margin-top:8px"><summary>纯文本方案</summary><div class="plan-copy-text">' +
      esc(planText(o)) + '</div></details>';
    h += '</div>';
    return h;
  }

  const planTextNumber = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
  const teamText = (team) => team.map(m => {
    const details=[m.lent?'助战':'',tasteText(m)].filter(Boolean);
    return (m.shiny?'异色 ':'')+dex.name(m.id)+(details.length?'（'+details.join(' · ')+'）':'');
  }).join('、');

  function textForecast(row, expected = null) {
    const floors = expected?.mean ?? row.floors;
    const missedStart = expected ? expected.passes === 0 : floors < row.from;
    const best = !Number.isFinite(floors) ? '—' :
      missedStart ? '起始层未通过' : (expected ? '约 ' : '第 ') + planTextNumber.format(floors) + ' 层';
    const rewards = expected?.expected ?? row;
    const geodes = TIERS.map((tier, i) => tier + '晶洞 ×' + planTextNumber.format(rewards.geodes?.[i] ?? 0));
    const candy = '神奇糖果 ×' + planTextNumber.format(rewards.candy ?? 0);
    return [
      (expected ? '平均层数　' : '预计通过　') + best,
      '预期奖励　' + geodes.slice(0, 3).join('、'),
      '　　　　　' + [...geodes.slice(3), candy].join('、')
    ];
  }

  function planText(o) {
    if (!o?.ok || !o.slots.length) return '';
    const blocks = o.slots.map((slot) => {
      const lines = [
        '第 ' + ((o.sent ?? 0) + slot.idx + 1) + ' 趟 · ' + themeName(slot.theme) + ' · 从第 ' + slot.from + ' 层开始' +
          (!o.online && Number.isInteger(slot.runN) ? ' · 本地序号 #' + slot.runN : ''),
        teamText(slot.team),
        ...textForecast(slot, o.online ? slot.review : null)
      ];
      if (slot.changes?.length) lines.push('上阵前　' + slot.changes.map(changeText).join('、'));
      return lines.join('\n');
    });
    if (o.day82?.forecast?.length) {
      blocks.push('预留方案（待刷新后重算）');
      for (const slot of o.day82.forecast) {
        const scenarios = slot.day82.tests.map(row => [
          themeName(row.theme) + ' · 从第 ' + row.from + ' 层开始',
          ...textForecast(row)
        ].join('\n'));
        blocks.push(['第 ' + (slot.index + (o.sent ?? 0) + 1) + ' 趟 · 预留', teamText(slot.team), ...scenarios].join('\n'));
      }
    }
    return blocks.join('\n\n');
  }

  /* 结果渲染单独挂出来，方便用自己的存档在控制台里先看一眼排版 */
  PCC.planResult = resultHtml;

  /* ---------- 交互 ---------- */
  let previous82=null;
  let refreshingFriends=false;
  function friendReadStatus(s){
    const control='<div class="guide-switch plan-switch"><label><input type="checkbox" data-plan="considerFriends"'+
      (st.considerFriends?' checked':'')+(st.running||staging||refreshingFriends?' disabled':'')+'> 考虑好友助战</label></div>';
    if(!st.considerFriends)return control;
    const loaded=PCC.friends?.loaded(s), offers=loaded?PCC.friends.offers(s):[];
    const available=offers.filter(m=>(PCC.fusion?.prefs.ugAllRanks||m.rank===5)&&!PCC.friends.reason(s,m)).length;
    return control+'<div class="bar60"><span><b style="color:'+(loaded?'#25834d':'#c84449')+'">'+
      (loaded?'● 好友助战已读取':'● 好友助战未读取')+'</b>'+
      (loaded?' · '+offers.length+' 只，V 阶可用 '+available+' 只':'')+'</span>'+
      '<button class="btn small" data-act="plan-refresh-friends" type="button"'+
      (refreshingFriends||st.running||staging?' disabled':'')+'>'+(refreshingFriends?'正在刷新…':'刷新好友助战')+'</button></div>';
  }
  async function run(byPilot=false,remaining81=null) {
    if (st.running||staging||refreshingFriends) return;
    if(PCC.app?.faults59?.under){st.error='地下规则未通过核验，请在设置中重新同步';ui.render(true);notifyPlanUpdated('error');return;}
    stopCompare();
    if (!engine.supported) { st.error = '当前环境没有实战引擎，无法规划。'; ui.render(true); notifyPlanUpdated('error'); return; }
    const gen = ++st.gen;
    if(st.out?.ok)PCC.pilot?.record?.(PCC.save.read(),st.out);
    st.began=Date.now();st.parallel=0;st.speedPhase='';st.estimate='';
    st.byPilot=byPilot===true;st.running = true; st.error = ''; st.out = null; orderTracker=null; st.used = 0; st.copied = false;
    const initReviewCount = effectiveReviewCount();
    st.budgetUsed = st.budget + Math.min(st.runs||4,4)*initReviewCount*(effectiveOnline()?(PCC.underground.quota(save(),PCC.now()).starts?.length||1):1); st.stage = '准备引擎';
    lastProgressNotify=Date.now();
    ui.render(true);
    notifyPlanUpdated('run-start');
    try {
      let considerFriends=st.considerFriends;
      if(considerFriends){
        refreshingFriends=true;st.stage='刷新好友助战';ui.render();
        const checkPlanning=()=>{
          if(gen!==st.gen||byPilot&&!PCC.pilot?.state?.active)throw Error('已停止规划。');
          if(!byPilot&&PCC.pilot?.state?.active)throw Error('请先暂停自动化，再刷新好友助战。');
        };
        try{
          await PCC.friends.refresh(checkPlanning);
        }catch(e){
          checkPlanning();
          if(e.name!=='TimeoutError'&&!/超时|timeout|(?:未找到|找不到|没有可用的).*按钮|没有收到新的好友列表|未能切换到指定页面/i.test(e.message))throw e;
          considerFriends=PCC.friends.offers(save()).length>0;
          if(!considerFriends)ui.toast({key:'plan-friends',title:'未自动刷新好友列表',
            text:'已先按自有精灵演算。点一次右上角爱心或副本助战页后再重算即可纳入好友。',ttl:7000});
        }finally{refreshingFriends=false;ui.render();}
        if(gen!==st.gen)return;
      }
      st.stage='准备引擎';
      if (!byPilot && engine.status === 'failed' && typeof engine.reset === 'function') engine.reset();
      ui.render();
      notifyPlanUpdated('progress');
      await engine.ensure();
      if (gen !== st.gen) return;
      st.stage='同步存档到引擎';
      ui.render();
      notifyPlanUpdated('progress');
      await engine.sync();
      if (gen !== st.gen) return;
      PCC.app.save=PCC.save.read();
      const info = PCC.underground && PCC.underground.analyze ? PCC.underground.analyze(save(), PCC.now()) : null;
      if(needsBoard(save()))throw Error('洞穴主题未确定，请先打开游戏内的地下通道，等待坑洞刷新后再试。');
      const bays = freeList(info).filter(x=>!remaining81||remaining81.some(t=>t.bay===x.bay&&t.theme===x.theme));
      if (info && info.ready && info.bays && info.bays.length && !bays.length) {
        st.error = '没有可派遣的空闲坑洞，请检查待领取队伍和主题排除设置。';
        st.running = false;
        ui.render(true);
        return;
      }
      const snap = save(), ref=boardKey(snap), setup=settingsKey();
      const usedToday=PCC.underground.quota(snap,PCC.now()).used;
      const fl=floorReview(), online=effectiveOnline(), reviewCount=effectiveReviewCount();
      st.budgetUsed = st.budget + Math.min(st.runs||bays.length||1, Math.max(1, bays.length))*reviewCount*(online?(info?.quota?.starts?.length||1):1);
      const quota=info?.quota,cap=dayLimit(snap),lim=cap||quota?.perDay||0,base=PCC.underground.nextRunIndex(snap);
      const owner=pinKey(snap)+'|'+PCC.parisDay(PCC.now());
      const useDay=localDay82()&&!remaining81&&quota&&lim>quota.sent&&PCC.now()+60000<quota.resetAt;
      let prizeMap82=null,carry82=[];
      if(useDay){
        let last=0;
        prizeMap82=await PCC.underground.prizeMap82(snap,PCC.now(),lim,async(i,count,from)=>{
          if(gen!==st.gen)return false;
          if(Date.now()-last>=45){
            last=Date.now();st.stage='定位高阶晶洞 · #'+(base+i)+' · '+(i+1)+' / '+count+' 趟 · '+from+' 层起';
            ui.render();notifyProgressThrottled();await new Promise(done=>root.setTimeout(done,0));
          }
          return gen===st.gen;
        });
        if(gen!==st.gen)return;
        if(!prizeMap82)throw Error('尚未取得当前出发序号的掉落表，请同步游戏数据。');
        if(previous82?.owner===owner&&previous82.base<base)
          carry82=previous82.forecast.filter(x=>x.runN>=base).map(x=>({runN:x.runN,team:x.team,themes:x.day82.tests.map(t=>t.theme)}));
        const live=PCC.save.read();
        if(!live||boardKey(live)!==ref||pinKey(live)!==pinKey(snap)){
          if(byPilot)return {stale:true};
          throw Error('洞位或队员条件已变化，请重新规划。');
        }
      }
      const godRestUids = (snap?.mons || []).filter((m) => m && m.uid != null && PCC.underground.godRest?.(snap, m, PCC.now())).map((m) => m.uid);
      const out = await engine.call('underPlan', {
        allFriendRanks:!!PCC.fusion?.prefs.ugAllRanks,prizeMap82,carry82,continue81:!!remaining81,cadence81:st.cadence81,considerFriends,
        pool:fl.workers(),
        skipConfirm80:!!st.skipConfirm80,
        runs: st.runs || 0,
        except:[...new Set([...reserveIds(snap),...Object.keys(usedToday).filter(uid=>usedToday[uid]),...godRestUids])],
        bays: bays.map((b) => ({ bay: b.bay, theme: b.theme })),
        goal: st.goal,reserveMode:st.reserveMode,tripCap:dayLimit(snap),
        pricing: st.goal==='balanced'?'balanced':'custom',
        skip:skipped(),autoThemes:autoThemes(), allowMega:st.allowMega&&(!byPilot||!!PCC.pilot.config.dress70), online, reviewCount, timeRule:fl.timeRule(),
        lootMode: st.lootMode,
        stableDay:!!st.stableDay, budget: st.budget,
        weights: st.goal==='balanced' ? PRESET_W.legend : currentWeights(),
        tag: 'plan',
      }, (p) => {
        if (gen !== st.gen || !p) return;
        st.used = p.used || 0;
        st.stage = p.stage || '';
        if(p.parallel)st.parallel=p.parallel;
        if (p.budget) st.budgetUsed = p.budget;
        if(p.stage?.startsWith('逐起点')&&p.stage.includes('第 ')){
          const phase=p.stage.split(' · ').slice(0,2).join(' · ');
          if(st.speedPhase!==phase){st.speedPhase=phase;st.speedAt=Date.now();st.speedStart=st.used;st.estimate='';}
          const gain=st.used-st.speedStart,elapsed=Date.now()-st.speedAt;
          if(gain>=48&&elapsed>=2000)st.estimate=' · 预计还需约 '+PCC.util.span(Math.max(1,st.budgetUsed-st.used)*elapsed/gain,true);
        }else st.estimate='';
        ui.render();
        notifyProgressThrottled();
      });
      if (gen !== st.gen) return;
      if(out && out.ok) {
        const live=PCC.save.read();PCC.app.save=live;
        const issue=planIssue(out,live),ids=[...out.slots,...(out.forecast||[])].flatMap(r=>r.team.map(m=>m.uid));
        if(issue||boardKey(live)!==ref||settingsKey()!==setup||out.n0!==PCC.underground.nextRunIndex(live)||
          out.sent!==PCC.underground.quota(live,PCC.now()).sent||memberStamp(live,ids)!==memberStamp(snap,ids)){
          if(byPilot)return {stale:true};
          throw Error(issue?issue+'，已取消旧方案，请重新规划。':'计算期间队员、洞位或设置已变化，请重新规划。');
        }
        if(out.day!==PCC.parisDay(PCC.now())||(['morning','day','night'][out.phase]&&['morning','day','night'][out.phase]!==period()))throw Error('游戏日或昼夜时段已变化，请重新规划。');
        if(!out.slots.every(sl=>startMatches(out,sl)))throw Error('起点与派遣记录不一致，请重新生成。');
        for(const sl of out.slots)sl.loadout77=loadout77(snap,sl);
        out.checkedIds=out.slots.concat(out.forecast.filter(x=>x.hold80||x.day82)).flatMap(x=>x.team.map(m=>m.uid));
        if(!remaining81)previous82=out.day82?.forecast?.length?{owner,base,forecast:out.day82.forecast}:null;
        out.laterIds=out.forecast.flatMap(x=>x.team.map(m=>m.uid));
        out.laterStamp=memberStamp(snap,out.laterIds);
        out.partyStamp=memberStamp(snap,out.checkedIds);
        out.initialSize=snap.mons?.length||0;
        out.goal=st.goal;out.boardKey=ref;out.settingsKey=setup;out.computedAt=PCC.now();out.elapsed=Date.now()-st.began; }
      st.out = out;
      if(out?.ok){trackOrder(out,PCC.save.read());notifyPlanUpdated('result');return out;}
      if (!out || !out.ok) st.error = (out && out.why) || '没算出结果';
      else if (!out.runs) st.error = '没排出任何一趟：可用宝可梦不够，或预算太小。';
    } catch (e) {
      if (gen === st.gen) {
        st.error=e&&e.message?e.message:String(e);
        if(byPilot&&/游戏日|昼夜时段|本地出发序号已改变/.test(st.error))return {stale:true};
      }
    } finally {
      if (gen === st.gen) {
        st.running = false;
        st.stage = '';
        ui.render(true);
        notifyPlanUpdated('run-end');
      }
    }
  }

  // 暂缓的结论仅适用于这批洞和队员。换洞、领取、队伍变化或改设置会使它失效。
  function holdKey80(s,plan){
    const ids=plan.auto80.decisions.filter(x=>x.status==='hold').flatMap(x=>x.team.map(m=>m.uid));
    return JSON.stringify([boardKey(s),memberStamp(s,ids),s.adv?.badges]);
  }
  PCC.planner={
    holdKey80,groupDecision,cadenceControls,pendingDay82,
    skipped,autoThemes,themeDecision,controls,settingsKey, reserveIds, freeList, boardKey, validPlan, startMatches, loadout77, changeText, needsBoard, planIssue, updateOrderMarkers, computePendingOrder,
    stagePlan,getConfig,setConfig,PRECISION_PRESETS,
    reserved:()=>st.reserve, kept:(s,id)=>reserveIds(s).includes(id), mega:()=>st.allowMega,
    get busy(){return staging||st.running||!!st.comparing?.running||!!st.duel?.running;}, get progress(){return st.duel?.running?'同洞换队对照 '+st.duel.done+' / '+st.duel.total:st.comparing?.running?'复核各起点 '+(st.comparing.used||0)+' / '+st.comparing.total:st.stage+' '+st.used+' / '+st.budgetUsed;},
    get error(){return st.error;}, get result(){return st.out;},
    getState(){
      const live=PCC.save?.read?.()||save();
      const cfg=getConfig();
      const pending=(st.out?.ok&&live&&(!st.out.day||!PCC.parisDay||st.out.day===PCC.parisDay(PCC.now())))
        ? computePendingOrder(st.out,live) : null;
      return {
        running:!!st.running,
        busy:this.busy,
        progress:this.progress,
        stage:st.stage||'',
        used:st.used||0,
        budgetUsed:st.budgetUsed||0,
        parallel:st.parallel||0,
        beganAt:st.began||0,
        error:st.error||'',
        out:st.out,
        valid:!!(st.out?.ok&&live&&validPlan(st.out,live)),
        staging:!!staging,
        pendingOrder:pending,
        config:cfg,
        ...cfg
      };
    },
    async compute(opts){
      if(st.running||staging)return st.out;
      if(opts&&typeof opts==='object')setConfig(opts);
      if(PCC.save?.read&&PCC.app)PCC.app.save=PCC.save.read();
      return await run(false);
    },
    current(s){return validPlan(st.out,s)&&(PCC.pilot.config.dress70||!st.out.slots.some(x=>x.changes?.length))?st.out:null;},
    async prepare(remaining81){const s=PCC.save.read();PCC.app.save=s;return remaining81?run(true,remaining81):this.current(s)||await run(true);},
    cancel(force){if(st.running&&(st.byPilot||force===true))ui.actions['plan-cancel']({internal:true});}
  };
  Object.assign(ui.actions, {
    async 'plan-refresh-friends'(){
      if(refreshingFriends||st.running||staging)return;
      refreshingFriends=true;ui.render(true);
      try{
        await PCC.friends.refresh(null,{force:true});
        ui.toast({key:'plan-friends',title:'好友助战已刷新',ttl:3500});
      }catch(e){
        ui.toast({key:'plan-friends',title:'未能刷新好友助战',text:e.message||String(e),ttl:6500});
      }finally{refreshingFriends=false;ui.render(true);}
    },
    'plan-stage': (_d, el) => el ? stagePlan().catch(() => {}) : stagePlan(),
    'both-auto80':()=>{if(st.running)return;st.ancientMode=st.darkMode='auto';stopCompare();st.out=null;st.error='';saveCfg();ui.render(true);notifyPlanUpdated('config');},
    'plan-run': () => {const job=run();ui.section('out',true);return job;},
    'plan-compare': d=>compareSlot(d),
    'plan-stop-review': ()=>{stopCompare();ui.render(true);},
    'plan-unpin': d=>pin(d.uid,false),
    'plan-goal': (d) => {
      if (st.running) return;
      st.out=null;
      stopCompare();st.goal = d&&Object.hasOwn(GOALS,d.goal)?d.goal:'legend';
      if(highGoals81.includes(st.goal))st.highPick81=st.goal;
      saveCfg();
      ui.render();
      notifyPlanUpdated('config');
    },
    'plan-weight-preset': (d) => {
      if (st.running) return;
      const w = PRESET_W[d && d.goal] || PRESET_W.legend;
      st.out=null;store.set('planWeights-'+st.goal,w.length===6?[...w,w[3]*3]:w.slice());
      ui.render();
    },
    'plan-weight-reset': () => {
      if (st.running) return;
      st.out=null;
      store.set('planWeights-'+st.goal,[]);
      ui.render();
    },
    'plan-copy': () => {
      const live=PCC.save.read();PCC.app.save=live;
      if(!validPlan(st.out,live)){
        st.copied=false;ui.render(true);
        ui.toast({key:'plan',title:'方案已失效',text:planIssue(st.out,live)||'进度或设置已变化，请重新规划后复制。',ttl:6000});return;
      }
      const text = planText(st.out);
      if (!text) return;
      const done = () => { st.copied = true; ui.render(); ui.toast({ key: 'plan', title: '方案已复制', text: '可以贴到备忘里照着派', ttl: 3000 }); };
      try {
        if (root.navigator && root.navigator.clipboard) {
          root.navigator.clipboard.writeText(text).then(done, () => ui.toast({ key: 'plan', title: '复制失败', text: '展开下面的纯文本手动选中', ttl: 4000 }));
          return;
        }
      } catch (e) { /* 走下面的兜底 */ }
      ui.toast({ key: 'plan', title: '复制失败', text: '展开下面的纯文本手动选中', ttl: 4000 });
    },
    'plan-cancel': (arg) => {
      const auto=st.byPilot&&st.running;
      st.gen++;
      st.running = false;
      st.stage = '';
      try { Promise.resolve(engine.call('cancel', { tag: 'plan' })).catch(() => {}); } catch (e) { /* ignore */ }
      if(auto&&!arg?.internal&&PCC.pilot?.state.active)PCC.pilot.halt('已取消规划，自动任务已暂停。');
      ui.render(true);
      notifyPlanUpdated('cancel');
    },
    'plan-clear': () => {
      if(st.out?.ok)PCC.pilot?.record?.(PCC.save.read(),st.out);
      stopCompare();previous82=null;orderTracker=null;st.out = null; st.error = ''; st.copied = false; ui.render(true);
      notifyPlanUpdated('clear');
    },
  });

  ui.onChange((event) => {
    const el = event.target;
    if (!el || !el.closest) return;
    const node = el.closest('[data-plan]');
    if (!node) return;
    const k = node.dataset.plan;
    if(st.running)return;
    if(k==='pin')return pin(node.value,true);
    if(k==='cadence81'&&['free','smart','together'].includes(node.value)){
      st.cadence81=node.value;if(st.out?.day82)st.out=null;saveCfg();ui.render(true);notifyPlanUpdated('config');return;
    }
    if(k==='highPick81'&&highGoals81.includes(node.value))return ui.actions['plan-goal']({goal:node.value});
    if (k === 'runs') st.runs = Math.max(0, Math.min(12, +node.value || 0));
    else if(k==='reserveMode')st.reserveMode=['day','current','visible','adaptive'].includes(node.value)?node.value:'auto';
    else if (k === 'budget') st.budget = Math.max(60, Math.min(900, +node.value || 240));
    else if (k === 'lootMode') st.lootMode = node.value === 'value' ? 'value' : (node.value === 'off' ? 'off' : 'tie');
    else if(k==='reserve') st.reserve=!!node.checked;
    else if (modes80.some(([,key])=>key===k)&&['auto','skip','open'].includes(node.value))st[k]=node.value;
    else if (k === 'stableDay') { st.stableDay = !!node.checked; st.skipConfirm80 = !st.stableDay; }
    else if (['allowMega','considerFriends'].includes(k)) st[k]=!!node.checked;
    else if (k === 'weight') {
      const i = +node.dataset.i;
      const val=store.get('planWeights-'+st.goal); const arr=Array.isArray(val)?val.slice():[];
      arr[i] = node.value === '' ? null : Math.max(0, +node.value || 0);
      store.set('planWeights-'+st.goal,arr);
    }
    else return;
    stopCompare();st.out=null; st.error='';
    saveCfg();
    ui.render();
    notifyPlanUpdated('config');
  });

  store.ready.then(loadCfg);
})(window);
