/* 本地自动化调度（精简版：自动练级 + 地下洞窟派遣与领取）。配置记在扩展内，运行授权只属于主动启动的标签页和当前训练家。 */
((P)=>{
  'use strict';
  const {store,ui,planner,dex,engine,rotation,underground:ug}=P;
  const {read,modal,getScreen,select,actions}=P.pilotSteps;
  const {esc,arr}=P.util;
  const version=()=>P.app?.verifiedBundle||engine.bundleName?.()||'app.6dc1e3bcd9.js';
  const mtx=()=>window.__PCC_MUTEX__;
  const defaults={...(P.snacks?P.snacks.defaults:{}),...P.autoUp.defaults,pace:650,paceStyle:'fixed',returnScreen:true,resume:true,
    board59:false,orb59:'100',quiet59:false,gameUpdate:true,titleOnly:false,keepPage:false,reconnect:true,
    refreshOn:false,refreshList:'',send:false,take:false,dress70:false,tripCap:0,
    gemPopup:false,capturePopup:false,stopShiny:false};
  const who=s=>s?.trainer?.id!=null&&s?.trainer?.since!=null?s.trainer.since+'-'+s.trainer.id:'';
  const stamp=()=>P.parisDay(P.now());
  const activeKey=s=>'assistant13-'+who(s);
  const state={active:false,owner:'',generation:0,busy:false,status:'未启动',log:[],sessionCandies:0,sessionSnacks:0,snackLast:{},snackFault:{},pending:null,
    batch:null,sessionSent:0,sessionTake:0,retry:0,task:'',started:0,waiting:'',lockOwner:''};
  let cfg={...defaults},loaded='',unlock=null,control=null,engineValidated=false,computing=null;
  let loadedFromReady=false;
  // 首次读取完成前只记录玩家改动的字段，按训练家合并，避免把默认值写回存储。
  const pendingEdits=new Map();
  function flushEdits(key){
    const patch=pendingEdits.get(key);
    if(!patch)return;
    pendingEdits.delete(key);
    const stored=store.get(key,{})||{};
    const next={...stored,...patch};
    if(patch.snackHold&&typeof patch.snackHold==='object'&&stored.snackHold&&typeof stored.snackHold==='object'){
      next.snackHold={...stored.snackHold,...patch.snackHold};
    }
    store.set(key,next);
  }
  const fresh=()=>{const s=read();if(P.app)P.app.save=s;return s;};
  const refresh=()=>{if(ui.el){ui.invalidate();if(['automation','autounder','plan','home','up','guard','snacks'].includes(ui.tab)||P.addons?.pilotSlots?.some(x=>x.tab===ui.tab))ui.scheduleRender(110);}};
  function load(s){
    const key=activeKey(s);
    const ready=store.isReady!==false;
    if((loaded!==key||(!loadedFromReady&&ready))&&!state.active){
      if(ready)flushEdits(key);
      const stored=store.get(key,{})||{};
      const pending=pendingEdits.get(key);
      const saved={...stored,...pending};
      if(pending?.snackHold&&stored.snackHold&&typeof stored.snackHold==='object'){
        saved.snackHold={...stored.snackHold,...pending.snackHold};
      }
      cfg={...defaults};
      for(const k of Object.keys(defaults))if(Object.hasOwn(saved,k))cfg[k]=saved[k];
      for(const id of ['upList','upLeads'])cfg[id]=arr(cfg[id]);
      if(P.snacks)cfg.snackList=typeof P.snacks.normalizeList==='function'?P.snacks.normalizeList(cfg):P.snacks.selection(cfg);
      if(loaded&&loaded!==key)Object.assign(state,{upWhy61:'',wait59:{},status:'未启动',recovered:0,sessionCandies:0,
        sessionSnacks:0,snackLast:{},snackFault:{},sessionSent:0,sessionTake:0,started:0,pending:null,owner:''});
      loaded=key;loadedFromReady=ready;state.log=[];state.caps={};state.capKey=null;state.upSession=null;
      if(P.autoUp.info.out||P.autoUp.info.pending)P.autoUp.invalidate();
    }
    return cfg;
  }
  function note(text,log=false){
    state.status=text;
    if(log&&state.log[0]?.msg!==text){
      state.log.unshift({msg:text,t:new Date().toLocaleTimeString('zh-CN',{hour12:false})});
      state.log.length=Math.min(state.log.length,30);
    }
    refresh();
  }
  let tickTimer;
  function halt(msg='已暂停'){
    clearInterval(tickTimer);
    state.active=false;state.generation++;state.batch=null;state.tail81=null;computing=null;planner.cancel();
    if(P.autoUp.info.pending)P.autoUp.invalidate();
    P.returnScreen.clear();state.finished='';
    P.recovery?.clear();
    if(unlock){unlock();unlock=null;}
    const prevOwner=state.lockOwner;state.lockOwner='';
    if(prevOwner)mtx()?.release?.(prevOwner);
    mtx()?.release?.('pilot');
    mtx()?.release?.('pilot-ug');
    note(msg,true);
    if(msg!=='已暂停'&&ui.el)ui.toast({key:'auto-paused',title:'自动化已暂停',text:msg,ttl:12000});
  }
  function put(k,v){
    if(!Object.hasOwn(defaults,k))return;
    if(!loaded||(!loadedFromReady&&store.isReady!==false))load(read());
    const patch={[k]:v};
    if(k==='up'&&v)patch.upRestore=false;
    if(k==='upRestore'&&v)patch.up=false;
    Object.assign(cfg,patch);
    if(store.isReady===false){
      const prevPending=pendingEdits.get(loaded)||{};
      const nextPending={...prevPending,...patch};
      if(patch.snackHold&&typeof patch.snackHold==='object'&&prevPending.snackHold&&typeof prevPending.snackHold==='object'){
        nextPending.snackHold={...prevPending.snackHold,...patch.snackHold};
      }
      pendingEdits.set(loaded,nextPending);
    }
    else store.set(loaded,{...cfg});
    if(k==='board59'||k==='orb59')return;
    if(k==='returnScreen'&&!v)P.returnScreen.clear();
    if(k.startsWith('up')){P.autoUp.invalidate();state.upEmpty='';}
    if(['send','take','tripCap','dress70'].includes(k)){state.wait80=null;state.tail81=null;}
    if(state.active){
      state.generation++;if(state.task==='planning'||computing){computing=null;planner.cancel();}
      if(k==='send'||k==='dress70'||k==='tripCap'||k.startsWith('up'))state.batch=null;
      state.retry=0;state.upWhy61='';
      note('开关已更新，正在重新核验。',true);
      if(!hasJobs())halt('全部任务已关闭');
    }
    P.recovery?.changed(k);refresh();
  }
  /* 可选扩展任务检查（未启用 Phase 3 时恒为 false） */
  const hasAddonJobs=()=>!!P.addons?.pilotSlots?.some(x=>{try{return typeof x.hasJob==='function'&&x.hasJob(read(),cfg);}catch(e){return false;}});
  const hasJobs=()=>(P.snacks?P.snacks.enabled(cfg):false)||['up','upRestore','refreshOn','keepPage','send','take','gemPopup','capturePopup'].some(k=>cfg[k])||hasAddonJobs();
  const fail=t=>{throw new Error(t);};
  const accountOK=()=>who(read())===state.owner;
  const live=()=>document.querySelector('#app #tabs') && !document.body.classList.contains('titled')&&getScreen();
  function guard(token){
    if(!state.active||token!==state.generation)throw Error('已停止');
    if(!state.pending&&P.returnScreen.interrupted())throw Object.assign(new Error('玩家正在操作，稍后继续。'),{deferred:true});
    const owner=state.lockOwner||'pilot';
    if(mtx()?.isHeldByOther?.(owner)||mtx()?.touch?.(owner,60000)===false)throw Object.assign(new Error('操作权已变化，稍后继续。'),{deferred:true});
    if(P.recovery?.suspended())fail('等待游戏连接恢复');
    if(!accountOK())fail('训练家已变化');
    if(!live()||document.querySelector('#modal-root .cl-modal,.sleep-fx'))fail('等待游戏恢复或处理存档选择。');
    if(P.app.faults59?.global||engine.bundleName()!==version()||P.app.dataState!=='ok')fail('游戏构建已变化。为避免误操作，自动化需要重新适配。');
    if(['frozen','stalled','conflict','blank','nosave'].includes(P.page?.state))fail(P.page.why);
  }
  function detach(){
    clearInterval(tickTimer);
    P.returnScreen.clear();state.finished='';
    computing=null;state.generation++;state.active=false;state.batch=null;state.busy=false;
    const prevOwner=state.lockOwner;state.lockOwner='';
    if(unlock){unlock();unlock=null;}
    if(prevOwner)mtx()?.release?.(prevOwner);
    mtx()?.release?.('pilot');
    mtx()?.release?.('pilot-ug');
  }
  async function start(ticket=null){
    const gen=state.generation;
    if(store.ready)await store.ready;
    if(P.recovery?.tab)await P.recovery.tab;
    if(gen!==state.generation||state.active||state.busy||control)return;
    const s=fresh();load(s);
    if(!who(s)||!live())return note('请先进入游戏并读取存档。',true);
    if(ticket&&ticket.owner!==who(s))return note('训练家发生了变化，未恢复任务。',true);
    if(!hasJobs())return note(cfg.snackOn?'请在「消耗品 · 树果续吃」选择要吃的树果。':'请先选择至少一项任务。',true);
    if(cfg.up&&!cfg.upList.length)return note('请到 Auto-up 添加练级成员。',true);
    if(cfg.up&&cfg.upRoute==='fixed'&&!(cfg.upCh>=0&&cfg.upCh<=s.adv?.unlocked))return note('请选择一个已开放的练级章节。',true);
    if(cfg.refreshOn&&(!cfg.resume||!P.recovery?.parseTimes(cfg.refreshList).times.length||P.recovery?.parseTimes(cfg.refreshList).bad.length))return note('请填写有效的刷新时刻并打开刷新后续跑。',true);
    if(P.app.faults59?.global)return note('通用规则自检未通过，请先重新同步。',true);
    if(engine.bundleName()!==version()){
      if(!await P.verifyBuild())return note('未通过新版本核验。'+(P.app.check?.text||P.app.dataNote||'请稍后重试。'),true);
      if(gen!==state.generation||state.active||state.busy||control||who(read())!==who(s)||!live()||!hasJobs()||ticket&&!cfg.resume)return;
    }
    const account=who(s);
    if(navigator.locks){
      let give;
      control=new Promise(resolve=>give=resolve);
      try{
        navigator.locks.request('pcc-auto-v13-'+account,{ifAvailable:true},lock=>{
          if(!lock){give(false);return;}
          return new Promise(release=>{unlock=release;give(true);});
        }).catch(()=>give(false));
      }catch{give(false);}
      const ok=await control;control=null;
      if(!ok)return note('其他标签页正在运行，或浏览器无法取得任务锁。',true);
    }
    if(gen!==state.generation||who(read())!==account||!live()||!hasJobs()||ticket&&(!cfg.resume||P.recovery?.ctx?.pending===false)){if(unlock)unlock();unlock=null;return;}
    Object.assign(state,{active:true,tail81:null,wait80:null,owner:account,started:Date.now(),batch:null,
      sessionCandies:0,sessionSnacks:0,snackLast:{},snackFault:{},pending:null,sessionSent:0,sessionTake:0,retry:0,waiting:'',task:'',lockOwner:'',lastMap:0,day:stamp(),lastVisit:0});
    state.generation++;state.tickAt=0;state.capKey=null;state.upEmpty='';engineValidated=false;
    state.upSession=null;state.finished='';P.returnScreen.clear();
    if(!ticket)note('已启动，正在核对游戏版本和任务。',true);
    P.recovery?.started(ticket);
    clearInterval(tickTimer);
    tickTimer=setInterval(tick,230);
    setTimeout(tick,180);
  }

  // 只累计实际观察到并由游戏确认的出发记录。
  const ledgerKey=s=>'under13-'+who(s);
  function today(s){
    const book=store.get(ledgerKey(s));
    return book?.day===stamp()?book:{day:stamp(),rows:[]};
  }
  const statsKey=s=>'pccUGStats-'+who(s);
  const reviewing=s=>!!who(s)&&store.get('pccUGHistory-'+who(s),false)===true;
  const spanDays=(date,now)=>Math.round((Date.parse(now+'T12:00:00Z')-Date.parse(date+'T12:00:00Z'))/86400000);
  const withinWeek=(d,now)=>{const gap=spanDays(d,now);return gap>=0&&gap<7;};
  function remember(s,row,day){
    if(!reviewing(s)||!row.model||!Number.isFinite(row.model.mean)||!withinWeek(day,stamp()))return;
    const metric={day,ms:row.ms,bay:row.bay,theme:row.theme,from:row.from,mean:row.model.mean,p20:row.model.p20,
      to:row.done?row.to:null,ignore:!!(row.recalled||row.truncated),n:row.model.n};
    const old=arr(store.get(statsKey(s))),same=x=>x.ms===row.ms&&x.bay===row.bay;
    const known=old.find(same);
    if(known?.to!=null&&metric.to==null)return;
    if(known&&JSON.stringify(known)===JSON.stringify(metric))return;
    const records=old.filter(x=>!same(x)&&withinWeek(x.day,stamp())).concat(metric).slice(-128);
    store.set(statsKey(s),records);
  }
  function reviewStats(s){
    if(!reviewing(s))return {enabled:false};
    const day=stamp(),list=arr(store.get(statsKey(s))).filter(r=>withinWeek(r.day,day));
    const valid=list.filter(r=>!r.ignore&&Number.isFinite(r.to)&&Number.isFinite(r.mean));
    const summarize=rows=>{
      const n=rows.length;
      if(!n)return {n:0};
      const avg=fn=>rows.reduce((a,x)=>a+fn(x),0)/n;
      return {n,mae:avg(x=>Math.abs(x.mean-x.to)),bias:avg(x=>x.mean-x.to),
        close:avg(x=>+(Math.abs(x.mean-x.to)<=20)),pass:avg(x=>+(x.to>=x.p20))};
    };
    const groups=prop=>[...new Set(valid.map(x=>x[prop]))].map(k=>({k,...summarize(valid.filter(x=>x[prop]===k))}));
    return {enabled:true,all:summarize(valid),themes:groups('theme'),starts:groups('from').sort((a,b)=>a.k-b.k),
      waiting:list.filter(r=>!r.ignore&&r.to==null).length,ignored:list.filter(r=>r.ignore).length};
  }
  function historyCard(s){
    const stats=reviewStats(s),r=stats.all;
    const line='<label class="opt"><input type="checkbox" data-pilot-history="on"'+(stats.enabled?' checked':'')+'><span>记录近七个游戏日的预测误差<small>按当前训练家保存在本机。仅记录匹配每日方案的层数、主题、时间和洞位。关闭后不再新增。</small></span></label>';
    if(!stats.enabled)return '<div class="card">'+line+'</div>';
    const quality=x=>Math.round(x*100)+'%';
    const fmt=x=>(x>0?'+':'')+x.toFixed(1);
    const due=stats.waiting?' · '+stats.waiting+' 趟未核对':'';
    const title='<div class="title">近七日复核<span class="sp"></span><small>已核对 '+r.n+' 趟'+due+'</small></div>';
    const label=x=>'<b>'+esc(String(x))+'</b>';
    const grid=(name,records,isTheme)=>'<details data-keep="log-'+(isTheme?'themes':'starts')+'"><summary>按'+name+'查看</summary><div class="dtable">'+
      [name,'趟次','误差','偏差','达保守层'].map(x=>'<span>'+x+'</span>').join('')+
      records.map(x=>[isTheme?theme(x.k):x.k,x.n,x.mae.toFixed(1),fmt(x.bias),quality(x.pass)].map(label).join('')).join('')+'</div></details>';
    const open=r.n?'<div class="fr-kpis"><span>平均绝对误差<b>'+r.mae.toFixed(1)+' 层</b></span><span>误差 ≤ 20 层<b>'+quality(r.close)+'</b></span><span>达到保守层<b>'+quality(r.pass)+'</b></span></div>'+
      '<div class="meta">平均偏差 '+fmt(r.bias)+' 层，正数表示预测偏高，负数表示偏低。'+(r.n<10?'样本较少，继续观察。':'')+'</div>'+
      grid('主题',stats.themes,true)+grid('起点',stats.starts,false):
      '<div class="meta">等待与每日方案匹配的队伍自然结束。手动召回、记录截断、未看到结算的趟次不计入。</div>';
    return '<div class="card">'+title+open+'<div class="meta">不参与队伍排名。跨日也可核对，需在领取前让助手读取到结束记录。</div>'+line+'</div>';
  }
  ui.onChange(e=>{
    if(!e.target?.dataset?.pilotHistory)return;
    const s=read();if(!who(s))return;
    store.set('pccUGHistory-'+who(s),!!e.target.checked);
    if(e.target.checked){for(const row of today(s).rows)remember(s,row,stamp());record(s);}
    ui.render(true);
  });

  function record(s,plan=planner.result){
    if(!who(s))return;
    const book=today(s), a=ug.analyze(s,P.now());let changed=false;
    for(const r of a.runs||[]){
      if(!r.ready)continue;
      const day=P.parisDay(r.start);
      if(day!==book.day){
        if(reviewing(s)&&withinWeek(day,book.day)){
          const past=arr(store.get(statsKey(s))).find(x=>x.ms===r.start&&x.bay===r.bay);
          if(past)remember(s,{...past,model:past,to:r.finalFloor,recalled:r.recalled,truncated:r.truncated,done:r.done},day);
        }
        continue;
      }
      const l=r.recalled?r.lootNow:r.lootFinal;
      const line={id:r.id,bay:r.bay,theme:r.theme,from:r.from,to:r.recalled?r.current:r.finalFloor,ms:r.start,geodes:l.geodes,candy:l.items?.['rare-candy']||0};
      const i=book.rows.findIndex(x=>x.id===line.id);
      const slot=arr(s.under?.slots).find(x=>String(x.id??x.start)===String(r.id));
      line.model=book.rows[i]?.model || P.floorReview.match(slot,plan);
      line.done=!!r.done;line.recalled=!!r.recalled;line.truncated=!!r.truncated;
      remember(s,line,book.day);
      if(i<0){book.rows.push(line);changed=true;}
      else if(JSON.stringify(book.rows[i])!==JSON.stringify(line)){book.rows[i]=line;changed=true;}
    }
    if(changed){store.set(ledgerKey(s),book);refresh();}
  }
  function ledgerView(s){
    const book=today(s), q=ug.quota(s,P.now()), rows=book.rows;
    if(!rows.length&&!q.sent)return '';
    const sum=Array(5).fill(0);let candy=0;
    for(const r of rows){candy+=r.candy;sum.forEach((_,i)=>sum[i]+=r.geodes[i]||0);}
    return '<div class="card"><div class="title">今日探险<span class="sp"></span><small>已派 '+q.sent+' / '+q.perDay+' 趟</small></div>'+
     '<div class="guide-stat"><span>传说 <b>'+sum[3]+'</b></span><span>至尊 <b>'+sum[4]+'</b></span><span>神奇糖果 <b>'+candy+'</b></span></div>'+
     '<div class="meta">按游戏记录汇总 '+rows.length+' 趟，含在途的预计奖励。'+(rows.length<q.sent?'安装或打开前已领回的记录无法补算。':'')+'</div>'+
     P.floorReview.logView(rows)+
     (rows.length?'<details data-keep="ug-log"><summary>查看各趟</summary>'+rows.map(r=>'<div class="guide-tip">'+esc(new Date(r.ms).toLocaleTimeString('zh-CN'))+' · 第 '+(r.bay+1)+' 洞 '+esc(theme(r.theme))+' · '+r.from+' → '+r.to+' 层 · 传说 '+r.geodes[3]+' / 至尊 '+r.geodes[4]+P.floorReview.actualTag(r)+'</div>').join('')+'</details>':'')+'</div>';
  }
  const theme=k=>P.data.under.themes.find(t=>t.key===k)?.name||k;
  const hasCap=(quota)=>cfg.tripCap>0&&quota.sent>=cfg.tripCap;
  const SINGLE_FORMS_FALLBACK=[386,479,487,492,493,641,642,645,646,648,649,720];
  const TEAM_APART_FALLBACK=[[643,[64602]],[644,[64601]]];
  const beingOf=m=>{
    const id=+m.id;
    if(dex.isMega(id))return 'mega';
    const single=Array.isArray(P.data?.forms?.single)?P.data.forms.single:SINGLE_FORMS_FALLBACK;
    const base=dex.baseOf(id);
    if(single.includes(base))return 'single:'+base;
    return (m.shiny?'shiny:':'mon:')+id;
  };
  const isTeamApart=(a,b)=>{
    const rules=Array.isArray(P.data?.teamApart)?P.data.teamApart:TEAM_APART_FALLBACK;
    const x=+a,y=+b;
    return rules.some(([k,list])=>{const ls=Array.isArray(list)?list:[list];return (x===+k&&ls.includes(y))||(y===+k&&ls.includes(x));});
  };
  function assertRow(batch,row,after=false){
    const s=fresh(),u=s.under||{},quota=ug.quota(s,P.now());
    if(planner.needsBoard(s))fail('洞穴主题尚未稳定，已取消当前派遣。');
    if(row.loadout77!==planner.loadout77(s,row)){state.batch=null;fail('招式、口味或地下通道条件已变化，等待重新规划。');}
    if(!planner.startMatches(batch,row))fail('起点与本轮复核不一致，已停止派遣。');
    if(P.app.faults59?.under||!cfg.send||batch.day!==stamp()||batch.settingsKey!==planner.settingsKey())fail('计划设置或日期变化，已停止旧计划。');
    if((u.n||0)!==row.runN||quota.sent!==batch.sent+row.idx||!quota.left||hasCap(quota))fail('剩余次数或出发序号发生变化。');
    if(planner.skipped().includes(row.theme)||u.next?.[row.bay]!==row.theme||arr(u.slots).some(x=>x.bay===row.bay)||!quota.starts.includes(row.from))fail('坑洞、主题或起始层发生变化。');
    if(row.team.length!==3||new Set(row.team.map(m=>m.uid)).size!==3||row.team.filter(m=>dex.isMega(m.id)).length>1||row.team.filter(m=>m.lent).length>1||
      new Set(row.team.map(beingOf)).size!==3||row.team.some((a,i)=>row.team.slice(0,i).some(b=>isTeamApart(a.id,b.id))))fail('不是合法三人组。');
    for(const target of row.team){
      const m=P.friends?.map(s).get(String(target.uid))||arr(s.mons).find(x=>x.uid===target.uid),act=row.changes.find(x=>x.uid===target.uid);
      if(m?.lent&&P.friends?.reason(s,m))fail('好友助战不可用：'+P.friends.reason(s,m));
      if(!m||quota.used[m.uid]||arr(s.candy?.run?.mons).some(z=>z.src===m.uid)||planner.kept(s,m.uid))fail('规划队员已被占用。');
      if(target.level!==m.level||!!target.shiny!==!!m.shiny||(+target.rank||0)!==(+m.rank||0)||m.id!==target.id&&(after||m.id!==act?.from))fail('规划队员的等级、颜色、形态或星级有变化。');
    }
    if(row.changes.length&&!cfg.dress70)fail('本趟需要安装超级石。请开启自动安装，或在每日规划关闭安装试算后重算。');
  }
  function startPlanning(g){
    const job=computing={g};
    note('正在复核地下通道，等待派遣。');
    planner.prepare().then(result=>{
      if(!state.active||state.generation!==g||computing!==job)return;
      if(result?.stale||result?.ok&&!planner.validPlan(result,read())){note('时段或队伍已变化，按当前进度重新规划。',true);return;}
      if(!result?.ok)defer59('under',planner.error||'未生成每日规划',120000);
    }).catch(e=>{if(computing===job&&state.active&&g===state.generation)defer59('under',String(e.message||e),120000);})
      .finally(()=>{if(computing===job)computing=null;});
  }
  function rememberWait80(s,plan){
    state.wait80=null;
    if(!plan.auto80?.held)return;
    const held=plan.auto80.decisions.filter(x=>x.status==='hold');
    const free=planner.freeList(ug.analyze(s,P.now()));
    if(!free.length||free.some(b=>!held.some(x=>x.bay===b.bay&&x.theme===b.theme)))return;
    const q=ug.quota(s,P.now());
    if(!(s.under?.slots||[]).some(r=>r.end<q.resetAt&&!planner.skipped().includes(s.under.next?.[r.bay])))return;
    const brief={auto80:plan.auto80,goal:plan.goal,online:plan.online};
    state.wait80={plan:brief,key:planner.holdKey80(s,brief),label:held.map(x=>theme(x.theme)).join('、')};
  }
  function tail81(s){
    const t=state.tail81;
    if(t&&t.key!==planner.boardKey(s))state.tail81=null;
    return state.tail81?.rows;
  }
  async function dispatch(act,s,g){
    let plan=state.batch;
    if(plan&&plan.slots[plan.next]&&plan.slots[plan.next].loadout77!==planner.loadout77(s,plan.slots[plan.next])){
      plan=state.batch=null;
      note('队伍或石板条件已改变，按当前序号重新规划。',true);
    }
    if(plan&& (plan.day!==stamp()||plan.settingsKey!==planner.settingsKey()||plan.slots[plan.next]?.runN!==(s.under?.n||0))){plan=null;state.batch=null;}
    if(!plan){
      const pending=tail81(s),gate=!pending&&planner.groupDecision(s,ug.analyze(s,P.now()));
      if(gate?.wait)return note(gate.message);
      if(planner.busy)return note('等待每日规划完成');
      state.task='planning';note('正在读取每日规划…');
      const result=await planner.prepare(pending);guard(g);
      if(result?.stale)return note('时段已切换，重新生成地下规划。');
      if(!result?.ok)fail(planner.error||'本次没有生成可执行的每日规划。');
      if(result.settingsKey!==planner.settingsKey()||result.day!==stamp()||!planner.validPlan(result,fresh()))return note('设置已变化，等待重新规划。');
      state.tail81=null;
      if(!result.slots.length&&result.auto80?.held){
        rememberWait80(fresh(),result);
        return note((state.wait80?.label||'地下探险')+'本轮暂缓，待洞位变化后再算。');
      }
      plan=state.batch={...result,next:0};
      note('采用每日规划 · '+plan.slots.map(o=>'洞'+(o.bay+1)+' 从 '+o.from+' 层').join(' → '),true);
    }
    const row=plan.slots[plan.next];state.task='send';
    if(!row||row.forecast||row.provisional)fail('没有可派遣的当前洞位。');
    const order=plan.next;
    assertRow(plan,row,false);
    const issued=await act.depart(row,after=>assertRow(plan,row,after));
    guard(g);state.sessionSent++;plan.next=order+1;
    const newer=fresh();record(newer,plan);
    const pendingRows=plan.slots.slice(plan.next);
    state.tail81=pendingRows.length&&pendingRows[0].runN===newer.under.n?
      {key:planner.boardKey(newer),rows:pendingRows.map(x=>({bay:x.bay,theme:x.theme}))}:null;
    if(P.data.solo&&!plan.online&&issued?.res){
      const floor=ug.validFloors(issued),loot=ug.lootSum(issued.res.loot||[],floor);
      if(floor!==row.floors||issued.end-issued.start!==row.ms||!row.friendBonus&&(loot.money!==row.money||loot.shards!==row.shards)||
         String(loot.fossils.map(x=>x.id))!==String(row.fossils72?.map(x=>x.id)||[])||String(loot.geodes)!==String(row.geodes)||!row.friendBonus&&(loot.items?.['rare-candy']||0)!==row.candy||
         String(loot.plates.map(x=>x.type))!==String(row.plates72?.map(x=>x.type)||[])){
        state.batch=null;
        note('已派出，游戏回执与预测有差异。保留在途队伍，剩余趟次重新计算。',true);return;
      }
    }
    note('已派第 '+(plan.sent+order+1)+' 趟 · '+theme(row.theme)+' · 第 '+(row.bay+1)+' 洞 · '+row.from+' 层',true);
    if(!plan.slots[plan.next])rememberWait80(newer,plan);
    if(!plan.slots[plan.next] || newer.under.n!==plan.slots[plan.next].runN)state.batch=null;
  }
  function finishFeature(k,message){
    cfg[k]=false;store.set(loaded,{...cfg});note(message,true);
    if(!hasJobs())state.finished=message;
  }

  function reserveUse(group,key,before){
    if(group==='candy')state.sessionCandies++;
    if(group==='snack'&&P.snacks)P.snacks.reserve(state,key);
    state.pending={group,key,before,at:Date.now()};
    P.recovery?.save();
  }
  function capKey(s){return JSON.stringify([who(s),s.adv?.unlocked,s.adv?.badges,s.link?.side,s.link?.to,cfg.upList,cfg.upLeads]);}
  async function capsFor(s,g){
    const key=capKey(s);
    const uids=[...new Set([...rotation.ids(cfg.upList),...rotation.ids(cfg.upLeads)])];
    if(!uids.length)return {};
    if(key!==state.capKey||Date.now()-state.capAt>90000){
      await engine.sync();guard(g);
      const out=await engine.call('taskLevels',{uids});guard(g);
      state.caps=out?.mons||{};state.capAt=Date.now();state.capKey=key;
    }
    return state.caps;
  }
  function defer59(key,msg,ms){
    const record={until:Date.now()+ms,reason:msg,who:state.owner};
    (state.wait59??={})[key]=record;
    note(msg+' · '+Math.round(ms/60000)+' 分钟后复查，其他任务继续。',true);
    P.recovery?.save(true);
  }
  function held59(key){
    const r=state.wait59?.[key];
    if(P.app.faults59?.[key])return true;
    return r?.who===state.owner&&r.until>Date.now();
  }

  const peekTail81=s=>{const t=state.tail81;return t&&t.key===planner.boardKey(s)?t.rows:undefined;};
  const isUndergroundDisabledByOrder=s=>Boolean(window.PCG_QOL?.isActionDisabledByOrder?.('underground',s));
  function canClearNoticeModal(dialog){
    if(!dialog)return true;
    if(typeof dialog.matches!=='function'||!dialog.matches('#modal-root .modal.dexcard-modal:not(.mon-modal):not(.up-modal):not(.ev-modal):not(.dev-modal)'))return false;
    const gem=Boolean(dialog.classList?.contains?.('gf-modal'));
    const isOfflineOrSystem=Boolean(
      dialog.classList?.contains?.('oc-modal')||
      dialog.classList?.contains?.('ug-back')||
      dialog.classList?.contains?.('dp-modal')||
      dialog.classList?.contains?.('mkc-modal')||
      dialog.classList?.contains?.('nw-modal')
    );
    const allowCapture=Boolean(cfg.capturePopup||(!isOfflineOrSystem&&(cfg.take||cfg.send)));
    if(!(gem?cfg.gemPopup:allowCapture))return false;
    const all=dialog.querySelectorAll?dialog.querySelectorAll('.modal-actions button'):[];
    const yes=all[0];
    if(all.length!==1||!yes||yes.disabled||yes.isConnected===false||yes.getAttribute?.('aria-disabled')==='true')return false;
    if(typeof yes.matches==='function'&&!yes.matches('.gold:not(.danger)'))return false;
    if(typeof yes.getClientRects==='function'&&yes.getClientRects().length===0)return false;
    if(typeof getComputedStyle==='function'){
      try{if(getComputedStyle(yes)?.visibility==='hidden')return false;}catch{}
    }
    if(dialog.querySelector?.('.rel-btn,.dc-candy,.evo-recap,[data-price],.danger,input,select'))return false;
    return true;
  }
  function isUndergroundUrgent(s=read()){
    try{
      if(!state.active||P.returnScreen?.interrupted?.()||P.recovery?.suspended?.())return false;
      if(state.busy)return state.task==='take'||state.task==='send'||state.task==='planning';
      if(!s||!ug||!planner)return false;
      if(isUndergroundDisabledByOrder(s))return false;
      if(!live()||(typeof document!=='undefined'&&(document.querySelector('#evt-pick.open,.lk-fx,.rc-fx,.capture-fx,.evo-fx')||document.querySelector('#modal-root .cl-modal,.sleep-fx'))))return false;
      const m=typeof modal==='function'?modal():null;
      if(m&&!canClearNoticeModal(m))return false;
      const info=ug.analyze(s,P.now()),q=info.quota;
      const tail=peekTail81(s);
      if(cfg.take&&info.ready&&!P.app?.faults59?.under&&!state.batch&&!tail&&(info.runs||[]).some(x=>x.ready&&x.done))return true;
      if(cfg.send&&info.ready&&!held59('under')&&info.unlocked&&q.left&&!hasCap(q)){
        const protectedIds=new Set(planner.reserveIds(s));
        const need=(P.friends?.offers(s)||[]).some(m=>!P.friends.reason(s,m))?2:3;
        const usableCount=(s.mons||[]).filter(m=>!q.used[m.uid]&&!protectedIds.has(m.uid)).length;
        if(usableCount<need)return false;
        if(state.batch)return true;
        if(tail)return !(planner.busy||computing);
        if(planner.busy||computing)return false;
        if(planner.groupDecision(s,info)?.wait)return false;
        if(state.wait80&&state.wait80.key===planner.holdKey80(s,state.wait80.plan))return false;
        if(planner.needsBoard(s))return Date.now()-(state.lastVisit||0)>10000;
        if(!planner.freeList(info).length)return Boolean((info.bays||[]).some(x=>!x.run&&!x.next)&&Date.now()-(state.lastVisit||0)>30000);
        return true;
      }
      return false;
    }catch{
      return false;
    }
  }

  async function tick(){
    const ugUrgent=isUndergroundUrgent();
    if(P.fusion?.blocked?.()&&!ugUrgent)return;
    if(!state.active||state.busy||P.returnScreen.interrupted()||P.recovery?.suspended()||Date.now()<(state.tickAt||0))return;
    const lockOwner=ugUrgent?'pilot-ug':'pilot';
    const m=mtx();
    if(m&&(m.isHeldByOther?.(lockOwner)||!m.acquire?.(lockOwner,60000))){
      note('等待其他自动任务释放控制权…');
      state.tickAt=Date.now()+800;
      return;
    }
    const g=state.generation;state.busy=true;state.task='';state.lockOwner=lockOwner;
    let ready=false,act;
    try {
      act=actions(()=>guard(g),title=>note(title));
      P.returnScreen.begin();
      let s=fresh();guard(g);
      if(state.day!==stamp()){
        state.batch=null;state.tail81=null;state.day=stamp();state.retry=0;note('已跨过游戏日重置点，重新计算名额。',true);
      }
      if(cfg.stopShiny&&arr(s.adv?.battle?.enemies).some(m=>m?.shiny)&&s.adv?.battle?.kind==='wild')return halt('发现野外异色，已停止插件操作。游戏仍会自行战斗。');
      if(modal()){
        if(await P.pilotSteps.clearNotice(()=>guard(g),note))return;
        return note('等待处理游戏弹窗。不会代选其他确认项。');
      }
      if(document.querySelector('#evt-pick.open,.lk-fx,.rc-fx,.capture-fx,.evo-fx'))return note('等待游戏演出或队伍编辑结束。');
      if(!engineValidated){
        await engine.ensure();guard(g);
        if(engine.info?.bundle!==version()||!engine.info.seedsOk)fail('未能确认游戏引擎版本与计算规则。');
        engineValidated=true;
      }
      guard(g);ready=true;
      if(!hasJobs()){state.finished=state.finished||'全部任务已关闭';return;}
      const info=ug.analyze(s,P.now()),q=info.quota;
      let waitMsg='',waitingForPlan=false;
      const ugDisabled=isUndergroundDisabledByOrder(s);
      if(ugDisabled&&(cfg.take||cfg.send))waitMsg='首页优先排程已停用地下自动领回/派遣。';
      if(!ugDisabled&&cfg.take && info.ready&&!P.app.faults59?.under){
        const done=info.runs.filter(x=>x.ready&&x.done).sort((a,b)=>info.takeOrder.indexOf(a.bay)-info.takeOrder.indexOf(b.bay));
        if(done.length&&!state.batch&&!tail81(s)){
          state.task='take';record(s);
          const r=done[0];await act.take(r);state.sessionTake++;state.batch=null;
          note('已领回第 '+(r.bay+1)+' 洞 · '+r.finalFloor+' 层',true);
          return;
        }
        waitMsg='等待探险队返回';
      }
      if(!ugDisabled&&cfg.send&&held59('under'))waitMsg='地下派遣等待复查，详见运行诊断';
      if(!ugDisabled&&cfg.send&&info.ready&&!held59('under')){
        const protectedIds=new Set(planner.reserveIds(s));
        const group81=!state.batch&&!tail81(s)&&planner.groupDecision(s,info);
        if(state.wait80&&state.wait80.key!==planner.holdKey80(s,state.wait80.plan))state.wait80=null;
        if(!info.unlocked)waitMsg='地下通道还未开放。';
        else if(!q.left||hasCap(q))waitMsg='已达当天派遣上限，等待日重置。';
        else if(group81?.wait)waitMsg=group81.message;
        else if(planner.needsBoard(s)){
          state.batch=null;state.tail81=null;
          if(Date.now()-state.lastVisit>10000){
            state.lastVisit=Date.now();await act.underground();
            const tab=select('#ug-root [data-ug-tab="exp"]');
            if(tab&&planner.needsBoard(fresh()))await act.click(tab,'核对空洞主题');
          }
          waitMsg='等待游戏刷新重复或未生成的洞穴主题。';
        }
        else if(!planner.freeList(info).length){
          state.batch=null;state.tail81=null;
          const free=info.bays.some(x=>!x.run);
          if(free&&info.bays.some(x=>!x.run&&!x.next)&&Date.now()-state.lastVisit>30000){
            state.lastVisit=Date.now();await act.underground();return note('正在读取游戏内洞位。');
          }
          waitMsg=free?'空闲洞均被排除或未显示，不会改派其他主题。':cfg.take?'洞位已满，领回后继续派遣。':'洞位已满。可开启自动领取以持续派遣。';
        }else if(state.wait80&&!state.batch){
          waitMsg=state.wait80.label+'本轮暂缓，'+(cfg.take?'领回后重新规划。':'等待领回队伍后再规划。');
        }else if((s.mons||[]).filter(m=>!q.used[m.uid]&&!protectedIds.has(m.uid)).length<
          ((P.friends?.offers(s)||[]).some(m=>!P.friends.reason(s,m))?2:3)){
          waitMsg='可派遣队员不足三只，等待状态变化。';
        }else if(!state.batch&&(planner.busy||computing||!state.tail81&&P.floorReview.count()>=96&&!planner.current(s))){
          if(!planner.busy&&!computing){
            guard(g);startPlanning(g);
          }
          waitingForPlan=true;
          waitMsg='正在复核地下通道，等待派遣。';
        }else{
          await dispatch(act,s,g);return;
        }
      }
      if(P.fusion?.blocked?.()||(lockOwner==='pilot-ug'&&P.fusion?.intercept&&P.fusion?.leader&&P.fusion?.until>Date.now()&&P.fusion?.prefs?.huntOwner===P.fusion?.account)){
        return note(waitMsg||'地下探险已处理完毕，控制权交回闪光领航。');
      }
      const snacksDisabled=Boolean(window.PCG_QOL?.isActionDisabledByOrder?.('snacks',s));
      if(snacksDisabled&&P.snacks?.enabled(cfg)){
        waitMsg=waitMsg||'首页优先排程已停用树果自动续吃。';
      }else if(P.snacks?.enabled(cfg)){
        const snack=await P.snacks.step({s:fresh(),c:cfg,st:state,act,read:fresh,check:()=>guard(g),note});
        if(snack.acted)return;
        waitMsg=snack.why||waitMsg;
      }
      if(waitingForPlan||planner.busy){if(cfg.up)state.upWhy61='等待地下规划计算完成，再核对练级位置。';return note(waitMsg||'等待地下规划计算完成，暂不调整队伍。');}
      /* L3 可选扩展槽位：严格位于 L0/L1/L2 之后、L4 Auto-up 之前；未启用时完全静默 */
      let addonHold=false;
      if(P.addons?.pilotSlots?.length){
        for(const slot of P.addons.pilotSlots){
          if(typeof slot.hasJob==='function'&&!slot.hasJob(s,cfg))continue;
          const res=await slot.pilotStep({s:fresh(),c:cfg,state,act,check:()=>guard(g),read:fresh,note,version});
          if(res?.acted)return;
          if(res?.hold){addonHold=true;waitMsg=res.why||waitMsg;break;}
          if(res?.why)waitMsg=res.why;
        }
      }
      if(!addonHold&&(cfg.up||cfg.upRestore)){
        const step=await P.autoUp.step({s:fresh(),c:cfg,state,act,check:()=>guard(g),read:fresh,note,finish:finishFeature});
        if(step.acted)return;
        state.upWhy61=step.why||'';waitMsg=step.why||waitMsg;
      }
      note(s.adv?.pending?'冒险页有待处理的剧情选择。请自行确认。':waitMsg||'等待符合开关条件的任务。');
    } catch(e){
      ready=false;
      if(state.active&&g===state.generation){
        if(e?.deferred)note(e.message);
        else if(state.task==='planning'&&!state.pending&&accountOK())defer59('under',e.message,120000);
        else if(P.recovery?.recoverable()){state.pending=null;note('等待恢复后重新核验。');}
        else halt(String(e?.message||e));
      }
    }finally{
      if(ready&&state.active&&g===state.generation&&state.returnTarget){
        const prev=state.status;
        try{await P.returnScreen.idle(act,()=>guard(g));}
        catch(e){
          if(state.active&&state.generation===g&&!e?.deferred&&!P.recovery?.recoverable()){
            P.returnScreen.clear();note('暂时无法回到原画面，已停止本次返回。',true);
          }
        }
        if(state.active&&state.generation===g&&state.status==='回到操作前的游戏画面')note(prev);
      }
      if(state.active&&state.finished){
        if(hasJobs())state.finished='';
        else if(!state.returnTarget)halt(state.finished);
      }
      const action=!!state.task;
      state.busy=false;state.task='';
      const relOwner=state.lockOwner||lockOwner;
      state.lockOwner='';
      mtx()?.release?.(relOwner);
      state.tickAt=Date.now()+(action?120:780);
      if(state.active)P.recovery?.save();
    }
  }
  P.pilot={get version(){return version();},note,detach,reserveUse,hasJobs,hasAddonJobs,isUndergroundUrgent,tick,capsFor,state,load,put,ledgerView,historyCard,reviewStats,record,start,halt,today,get config(){return cfg;}};
  if(store.ready&&typeof store.ready.then==='function')store.ready.then(()=>{
    for(const key of pendingEdits.keys())flushEdits(key);
    if(!state.active){
      loaded='';loadedFromReady=false;
      const s=fresh();
      if(s)load(s);
      refresh();
    }
    window.PCG_QOL?.pollCore?.(()=>{const s=read();if(s?.under?.slots?.length)record(s);},5500,()=>state.active);
  });
  window.addEventListener('pagehide',()=>{if(P.recovery)P.recovery.onPageHide();else if(state.active)detach();});
  window.addEventListener('keydown',e=>{
    if(e.altKey&&e.shiftKey&&e.code==='KeyS'){
      const mdExec=P.mdAddon?.exec;
      const mdActive=Boolean(mdExec?.isStandaloneRunning?.()||P.mdAddon?.state?.getCfg?.(read())?.mode==='assist');
      if(state.active||mdActive){
        e.preventDefault();
        if(state.active)halt();
        if(mdActive&&mdExec){
          if(typeof mdExec.stopPinnedQueue==='function')mdExec.stopPinnedQueue({reason:'快捷键 Alt+Shift+S 停止'});
          else if(typeof mdExec.stopStandalone==='function')mdExec.stopStandalone({persistOff:true,pause:false,reason:'快捷键 Alt+Shift+S 停止'});
        }
      }
    }
  },true);
})(globalThis.PCC);
