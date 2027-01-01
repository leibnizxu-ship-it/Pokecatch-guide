/* Auto-up 练级。计算在沙盒里，实际任务由总调度器每次执行一个有回执的动作。 */
((P)=>{
  'use strict';
  const {arr}=P.util,R=P.rotation;
  const defaults={upPolicy:'classic',upPrice:10000,up:false,upList:[],upLeads:[],upGoal:100,upRoute:'smart',upCh:-1,upBuddy:false,
    upWait73:false,upBack:true,upBuddyBack:true,upMapBack:false,upBag:false,upRare:false,upKeep:1,upRareKeep:3,upRareFrom:95,upLimit:10,upRestore:false};
  const group=s=>[s?.trainer?.since,s?.trainer?.id].join('-');
  const bookKey=s=>'pcc.up46.'+group(s);
  const backup=s=>P.store.get(bookKey(s));
  const engine=P.engine;
  const info={pending:false,reason:'',out:null,key:'',at:0,progress:'',stamp:0};
  function lookup(s,u){return arr(s?.mons).find(x=>String(x.uid)===String(u));}
  const eq=(a,b)=>String(a??'')===String(b??'');
  const same=(a,b)=>a.length===b.length&&a.every((v,i)=>eq(v,b[i]));
  function reserved(s,c){
    if(!c||(!c.up&&!c.upRestore))return [];
    const b=backup(s);
    return R.ids([...R.ids(c.upList),...R.ids(c.upLeads),...arr(s.team),...arr(b?.team),b?.buddy,...arr(info.out?.team)]);
  }
  function conflict(m,n){
    if(!m||!n)return false;
    if(eq(m.uid,n.uid)||m.id===n.id&&!!m.shiny===!!n.shiny)return true;
    if(P.dex.isMega(m.id)&&P.dex.isMega(n.id))return true;
    const base=P.dex.baseOf(m.id);
    if(P.data.forms?.single?.includes(base)&&P.dex.baseOf(n.id)===base)return true;
    return [[643,64602],[644,64601]].some(([a,b])=>m.id===a&&n.id===b||m.id===b&&n.id===a);
  }
  function nextMove(s,target){
    const team=arr(s.team).slice(),goal=arr(target).slice();
    if(!goal.length||goal.length>6||new Set(goal).size!==goal.length)return {why:'练级目标阵容不完整。'};
    for(const [i,uid] of goal.entries()){
      const m=lookup(s,uid);
      if(!m)return {why:'队员不在电脑中，等待返回。'};
      if(goal.slice(0,i).some(k=>conflict(m,lookup(s,k))))return {why:'目标队伍包含互斥个体。'};
    }
    if(same(team,goal))return null;
    const add=goal.find(k=>!team.includes(k));
    if(add!=null){
      const m=lookup(s,add),clash=team.findIndex(u=>conflict(m,lookup(s,u)));
      let to=clash>=0?clash:team.findIndex(k=>!goal.includes(k));
      if(to<0)to=team.length;
      if(to>=6)return {why:'没有可替换的位置。'};
      const expected=team.slice();expected[to]=add;
      return {kind:'in',uid:add,to,expected};
    }
    if(team.length>goal.length){
      const index=team.findIndex(u=>!goal.includes(u));
      return {kind:'out',uid:team[index],index,expected:team.filter((x,i)=>i!==index)};
    }
    const to=goal.findIndex((x,i)=>x!==team[i]),index=team.indexOf(goal[to]),expected=team.slice();
    [expected[to],expected[index]]=[expected[index],expected[to]];
    return {kind:'swap',uid:team[index],index,to,expected};
  }
  const coMap=()=>false;
  const routeOf=c=>c.upRoute;
  const build=(s,c)=>({wait73:!!c.upWait73,list:arr(c.upList),goal:c.upGoal,leads:R.ids(c.upLeads),
    route:routeOf(c),ch:+c.upCh,buddy:c.upBuddy,except:[],tag:'auto-up'});
  function signature(s,c){
    const key=build(s,c),roster=R.combine(s);
    const ids=[...R.ids(c.upList),...R.ids(c.upLeads)];
    const box=new Set(arr(s.mons).map(m=>String(m.uid)));
    return JSON.stringify([group(s),key,s.adv?.unlocked,s.adv?.badges,s.link?.side,
      arr(s.candy?.run?.mons).map(x=>x.src),ids.map(k=>{
       const m=roster.get(k);return [k,box.has(k),m?.id,m?.rank,m?.shiny];
      })]);
  }
  function still(s,c,out){
    if(!out||info.key!==signature(s,c)||Date.now()-info.at>(out.ok?1200000:24000))return false;
    if(out.ok&&out.team.some(uid=>!lookup(s,uid)))return false;
    const now=R.combine(s);
    return !out.rows?.some(x=>{
      const m=now.get(x.uid);
      return m&&((m.level>=x.stop)!==x.done);
    });
  }
  function invalidate(){
    info.stamp++;info.pending=false;info.key='';info.at=0;info.progress='';info.reason='';info.out=null;
    if(engine?.supported&&engine.status==='ready')engine.call('cancel',{tag:'auto-up'}).catch(()=>{});
  }
  async function plan(s,c,force=false){
    if(!force&&still(s,c,info.out))return info.out;
    if(info.pending)return null;
    const v=++info.stamp;info.pending=true;info.progress='准备副本';info.reason='';
    const sig=signature(s,c),args=build(s,c);
    try{
      await engine.ensure();if(v!==info.stamp)return null;
      await engine.sync();if(v!==info.stamp)return null;
      const out=await engine.call('upPlan',args,x=>{
        if(v===info.stamp){info.progress='比较练级路线 '+(x.used||0)+' / '+(x.total||0);if(P.ui.tab==='up')P.ui.scheduleRender(130);}
      });
      if(v!==info.stamp)return null;
      info.out=out;info.key=sig;info.at=Date.now();info.reason=out.reason||'';
      return out;
    }catch(e){if(v===info.stamp)info.reason=String(e.message||e);else return null;throw e;}
    finally{if(v===info.stamp){info.pending=false;info.progress='';if(P.ui.tab==='up')P.ui.render(true);}}
  }
  function remember(s,state){
    if(state.upSession?.owner===group(s))return state.upSession;
    const last=backup(s);
    state.upSession=last?.owner===group(s)?last:{owner:group(s),team:arr(s.team).slice(),chapter:s.adv?.chapter,
      buddy:s.buddy?.uid??null,at:Date.now(),formation:false,partner:false,map:false};
    P.store.set(bookKey(s),state.upSession);P.recovery?.save(true);
    return state.upSession;
  }
  function mark(s,state,what){
    const b=remember(s,state);b[what]=true;P.store.set(bookKey(s),{...b});P.recovery?.save(true);
  }
  function updateBackup(s,state){
    if(!s)return null;
    const prev=state?.upSession||backup(s);
    const ch=Number.isInteger(s.adv?.zone?.back)?s.adv.zone.back:s.adv?.chapter;
    const next={
      owner:group(s),
      team:arr(s.team).slice(),
      chapter:ch,
      buddy:s.buddy?.uid??null,
      at:Date.now(),
      formation:true,
      partner:Boolean(s.buddy?.uid!=null||prev?.partner),
      map:Number.isInteger(ch),
    };
    if(state)state.upSession=next;
    P.store.set(bookKey(s),next);P.recovery?.save(true);
    return next;
  }
  function clearBackup(s,state){
    forget(s,state||{});
    return true;
  }
  function forget(s,state){if(state)state.upSession=null;P.store.set(bookKey(s),null);P.recovery?.save(true);}
  const restoreEntry=(s,ch)=>{
    const reg=P.data.regions[P.data.chapters[ch]]?.key;
    if(!Number.isInteger(ch)||ch<0||ch>s.adv?.unlocked||!reg||!P.world(s).regionUnlocked(reg))return null;
    return {kind:'chapter',ch,reg,chapter:P.data.chapterNames[ch]};
  };
  function safeMap(s){
    const a=s.adv||{};
    return !(a.zone||a.tower||a.event||a.league||a.pending||a.battle?.boss);
  }
  function describe(action){return action.kind==='in'?'换入练级成员':action.kind==='swap'?'调整带练顺序':'归还原队位置';}
  async function step(env){
    const {s,c,state,act,check,read,note,finish}=env;
    const wait=why=>{state.upWhy61=why;return {why}};
    if(!c.up&&!c.upRestore)return {};
    state.upWhy61='';
    const recovered=state.upSession||backup(s);
    // 若上一步刚好完成了最后的还原，先结清任务状态，不因新的战斗重复换人。
    const settled=recovered&&(!recovered.formation||same(recovered.team,s.team))&&
      (!recovered.partner||eq(recovered.buddy,s.buddy?.uid))&&(!c.upMapBack||!recovered.map||s.adv?.chapter===recovered.chapter);
    const allReady=(info.out?.done&&still(s,c,info.out))||arr(c.upList).length>0&&arr(c.upList).every(x=>{
      const m=lookup(s,x.uid??x);return m&&m.level>=(x.goal||c.upGoal||100);
    });
    if(settled&&(c.upRestore||allReady)){forget(s,state);finish(c.upRestore?'upRestore':'up','练级阵容与伙伴已还原。');invalidate();return {acted:true};}
    if(!safeMap(s)){
      if(s.adv?.pending)return wait('请先在游戏中完成剧情选择，练级队列已保留。');
      return wait('等待活动或首领战结束，之后继续换队。');
    }
    let out;
    if(!c.upRestore){
      state.task='up-plan';
      out=await plan(s,c);check();
      if(!out)return wait(info.progress||'等待重新计算练级队伍。');
      if(!still(read(),c,out)){info.key='';return wait('名单或目标变化，准备重算练级队伍。');}
      if(!out.ok&&!out.done)return wait(out.reason||'等待可用的练级成员。');
    }
    const closing=c.upRestore||out?.done;
    const prior=state.upSession||backup(s);
    const valid=()=>{
      check();
      const snap=read();
      if(!safeMap(snap)||group(snap)!==group(s))return false;
      return closing?!!(c.upRestore||c.up&&out?.done):c.up&&still(snap,c,out);
    };
    if(closing&&!prior){
      finish(c.upRestore?'upRestore':'up',c.upRestore?'没有可还原的阵容。':'练级队列已完成。');
      return {acted:true};
    }
    const target=closing?(prior.formation&&(c.upRestore||c.upBack)?prior.team:null):out.team;
    if(target?.length&&!same(target,s.team)){
      const move=nextMove(s,target);
      if(move?.why){if(closing)throw Error('练级结束，原队暂时无法还原。'+move.why);info.key='';return wait(move.why);}
      if(move){
        if(!closing)mark(s,state,'formation');state.task='up-team';
        const unchanged=()=>valid()&&same(read().team,s.team);
        if(await act.changeTeam(move,unchanged))note(closing?'正在还原练级前的阵容。':describe(move)+' · '+P.dex.name(lookup(s,move.uid).id),true);
        return {acted:true};
      }
    }
    const buddy=closing?prior.buddy:out.buddy;
    const buddyEnabled=closing?prior.partner&&(c.upRestore||c.upBuddyBack):c.upBuddy;
    if(buddyEnabled&&!eq(s.buddy?.uid,buddy)){
      const uid=buddy??s.buddy?.uid,m=lookup(s,uid);
      if(!m){if(closing)throw Error('练级已结束，原伙伴暂不在电脑里。');return wait('等待练级伙伴返回。');}
      if(!closing)mark(s,state,'partner');state.task='up-buddy';
      const changed=await act.monAction({kind:'buddy',uid,id:m.id,off:buddy==null},valid);
      if(changed)note(closing?'已恢复原有伙伴。':'练级伙伴 · '+P.dex.name(m.id),true);
      return {acted:true};
    }
    if(!closing&&(c.upBag||c.upRare)&&state.sessionCandies<c.upLimit){
      const supply=JSON.stringify([out.train.map(k=>{const m=lookup(s,k);return [m?.level,m?.xp||0]}),Object.entries(s.items||{}).filter(([k])=>k.includes('candy')),c.upPolicy,c.upPrice,c.upKeep,c.upRareKeep,c.upRareFrom,c.upBag,c.upRare]);
      if(supply!==state.upEmpty){
        state.task='up-candy';await engine.sync();check();
        const item=await engine.call('upCandy',{uids:out.train,list:c.upList,goal:c.upGoal,exp:c.upBag,rare:c.upRare,
          policy:c.upPolicy,price:c.upPrice,limit:c.upLimit-state.sessionCandies,keep:c.upKeep,rareKeep:c.upRareKeep,rareFrom:c.upRareFrom});check();
        if(item){
          const ok=await act.monAction({...item,kind:'candy'},()=>valid()&&state.sessionCandies<c.upLimit);
          if(ok){state.pending=null;note('练级使用 '+P.dex.itemName(item.key)+' · '+state.sessionCandies+'/'+c.upLimit,true);}
          return {acted:true};
        }
        state.upEmpty=supply;
      }
    }
    const dest=closing?(prior.map&&c.upMapBack&&!coMap(c)?restoreEntry(s,prior.chapter):null):out.travel;
    if(dest&&s.adv?.chapter!==dest.ch&&!coMap(c)){
      if(s.adv?.paused||Date.now()-state.lastMap<3600)return wait('等待可以切换练级章节。');
      if(!closing)mark(s,state,'map');state.task='up-map';
      if(!valid())return {acted:true};
      await act.travel({...dest,kind:'chapter'},false);state.lastMap=Date.now();
      note((closing?'恢复章节 · ':'练级前往 ')+dest.chapter,true);
      return {acted:true};
    }
    if(closing){
      const restoreLater=!c.upRestore&&((!c.upBack&&prior.formation)||(!c.upBuddyBack&&prior.partner));
      if(!restoreLater)forget(s,state);
      finish(c.upRestore?'upRestore':'up',c.upRestore?'已还原练级前的队伍和伙伴。':'练级队列已达目标或当前等级上限。');
      invalidate();return {acted:true};
    }
    state.task='';
    return wait('Auto-up · '+out.train.map(k=>{const m=lookup(s,k);return P.dex.name(m.id)+' '+m.level;}).join(' / ')+(dest?' · '+dest.chapter:' · 跟随当前路线'));
  }
  P.autoUp={defaults,info,group,backup,updateBackup,clearBackup,forget,reserved,plan,still,signature,nextMove,conflict,invalidate,step,build};
})(globalThis.PCC);

