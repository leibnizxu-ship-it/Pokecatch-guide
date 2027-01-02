/* Adapted from PokeCatch Tools v6.16.10 · https://github.com/SeaL773/pokecatch-tools
MIT License

Copyright (c) 2026 SeaL773

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
self.PCCFusionSandbox = (() => {
  let copy, boot, engine, idleTimer;
  const TIMER_OPS = new Set(['solve', 'trial', 'train', 'ug', 'dayPlan', 'offline']);
  const plain = v=>JSON.parse(JSON.stringify(v,(_,x)=>x instanceof Map?Object.fromEntries(x):x instanceof Set?[...x]:x));
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,Math.floor(Number(v)||a)));
  const short=m=>({id:m.id,uid:m.uid,rank:m.rank,level:m.level,shiny:!!m.shiny});
  const summaries=(t)=>t.btFights().map(({kind,key,id,ch,reg,tier,day,gym,ready,done})=>({kind,key,id,ch,reg,tier,day,label:gym?.name,ready,done}));
  async function battle(t,ns,a,job){
    const G=ns.Game,S=G.S,f=t.btFights().find(f=>f.key===a.key);
    if(!f)throw Error('该挑战已变化，请刷新列表');
    if(a.op==='solve'){
      if(f.kind==='raid'&&(!f.ready||!f.drawn||f.done))throw Error('团战未开放或已完成');
      const out=await t.btSearchOf(f)(f,job,{});
      const names={};
      for(const m of G.allMons())names[m.uid]=m.id;
      return {out,names,kind:f.kind};
    }
    if(!['gym','zone','elite','league','mch','mraid','roam','wbz'].includes(f.kind))throw Error('该模式请使用全模式求解');
    const ids=a.ids.slice(0,t.btSize(f)), base=plain(S), box=new Map();
    for(const [i,id] of ids.entries()){
      if(!G.DEX[id])throw Error('未知物种 '+id);
      const own=S.mons.filter(m=>m.id===id).sort((a,b)=>b.level-a.level)[0];
      const m=own?{...own}:{id,level:clamp(a.level,1,100),rank:1,reg:f.reg||G.regionOfDex(id),xp:0,where:'pc'};
      if(a.level)m.level=clamp(a.level,1,100);
      m.uid='trial-'+i;box.set(m.uid,m);
    }
    if(!box.size)throw Error('请选择试练队员');
    const team=[...box.keys()], n=clamp(a.runs||100,20,500);
    function player(mons){return t.btPlayer(f,job,base,mons,G.now()).play}
    const p=player(box), score=await p.final(team,n),tally=p.tally(team,1000,n);
    const result={score,tally,team:[...box.values()].map(short),best:null};
    if(a.op!=='train'||score.wins/n>=.8)return result;
    // Compare upgrades with the same dice. Scan in ascending XP order, not by win rate alone.
    const choices=[];
    for(const [uid,m] of box){
      for(let l=m.level+1,cost=-m.xp||0;l<=100;l++){
        cost+=G.xpForNext(l-1,m);
        choices.push({uid,id:m.id,level:l,cost});
      }
    }
    for(const x of choices.sort((a,b)=>a.cost-b.cost)){
      if(job.stop)throw Error('试练已取消');
      const next=new Map(box);next.set(x.uid,{...box.get(x.uid),level:x.level,xp:0});
      const q=player(next), r=await q.final(team,n);
      if(r.wins/n>=.8){result.best={...x,wins:r.wins,n};break}
    }
    return result;
  }
  async function run(a,job,source,raw,offset){
    if(!source||!raw)throw Error('尚未同步存档');
    if(copy!==source){
      boot=self.PCCEngine.boot(source.src,source.lang||'',{lang:'zh-Hans'});
      engine=self.PCCEngine.createEngine(boot);copy=source;
    }
    if(offset!=null)engine.setClock(offset);
    engine.loadSave(raw);
    const ns=boot.ns,G=ns.Game,S=G.S,adv=S.adv||{}, now=G.now();
    const prune=(a.op==='land'||a.op==='road')&&a.autoPruneShiny!==false;
    const ids=(a.ids||[]).map(Number).filter(x=>G.DEX[x]&&(!prune||!G.shinyGot(x))).slice(0,100);
    const options={cp:boot.env.g.CoinPusher,ids,extraMin:0,extraMax:0,shinyAuto:!!a.shinyAuto,server:!!a.server,diagnostics:[],
      queue:ids.map(id=>({id,reg:G.regionOfDex(ns.FORMS.baseOf(id)),cx:a.mode==='elite'}))};
    const t=self.PCCPort(ns,options);
    const task={runs:0,total:1,t0:Date.now(),done:0,exact:true,get stop(){return job.cancelled}};
    const st=()=>{const u=t.ugState();if(!u)throw Error('请先解锁地下洞窟');return u};
    const day=S.dayDraw?.day;
    const reroll=()=>{
      if(!day||S.dayDraw.rerolled)return null;
      if(a.daily?.day===day && a.daily.seed){
        const DF={on:()=>true,file:{day,raids:{seed:a.daily.seed}}};
        return self.PCCPort({Game:G,DayFile:DF},options).btRerollTo(day);
      }
      return t.btRerollTo(day);
    };
    const route=ch=>Number.isInteger(ch)?{ch,reg:t.regionOfCh(ch),chapter:ns.STORY.CHAPTERS[ch]?.name||String(ch+1)}:null;
    const land=()=>{
      const p=t.landPlan(),act=p&&!p.far?t.landAct(p):null;
      const q=a.mode==='queue'||a.mode==='elite'?t.queuePlan()?.pick:null;
      const leagues=t.leaguesOpen(adv);
      const run=t.runInfo(new Set(ids)),items=t.itemRun(),lg=t.leagueRooms(adv);
      return {hits:run.hits,after:t.replayAt(run),itemAfter:t.replayAt(items),wants:items.wants?.length,first:route(lg?.first),off:lg?.before.length||0,
        numbered:t.numberedAhead(adv),n:p?.n,w:p?.w,far:p?.far,kind:act?.kind,at:act?.o?.at,berry:p?.berry,catchBerry:act?.o?.hits?.find(h=>h.eat)?.berry,
        draw:p?.draws, dest:route(act?.ch),park:route(leagues[0]?.[0]),pick:q?{reg:q.reg,...route(q.ch),cx:q.cx,zone:q.zone?.id??q.zone,id:q.id,kind:q.kind}:null,here:route(adv.chapter)};
    };
    let result;
    const timerState = TIMER_OPS.has(a.op) ? boot.env.state : null;
    const prevTimers = timerState?.timers;
    if (timerState) timerState.timers = true;
    try {
    switch(a.op){
      case 'land': result=land();break;
      case 'minimap': result={step:t.shinyStep()};break;
      case 'road': {
        const f=t.shinyForecast(),n=Number.isInteger(a.n)?a.n:f.now;
        const simplify=({id,p,ch,ok,berry,at,until,keys,reach,step})=>({id,p,ch,ok,berry,at,until,keys,reach,place:step?.name});
        result={f,n,plan:land(),options:n==null?[]:t.shinyOptions(n,a.mult||1).map(simplify),
          later:n==null?[]:t.shinyLater(n,a.mult||1).map(simplify),preview:t.previewChapters().map(route),step:t.shinyStep(),wild:adv.nodes?.map((x,i)=>x.type==='wild'?{i,id:x.id}:null).filter(Boolean)};
        break;
      }
      case 'eggs': result={egg:t.eggView(),tower:t.towerEggs()};break;
      case 'dex': result=t.shinyDexes().map(({key,d})=>({key,n:d.n,all:d.all,need:d.need,bonus:d.bonus,ids:d.ids,got:d.ids.filter(id=>G.shinyGot(id)),plan:t.shinyDexPlan(d)}));break;
      case 'fights': result={list:summaries(t),draw:S.dayDraw,reroll:reroll(),bots:S.raids?.bots?.length||0,box:S.mons.map(short)};break;
      case 'tower':result=t.btTowerBans(JSON.stringify(S));break;
      case 'solve':case 'trial':case 'train':result=await battle(t,ns,{...a,ids},task);break;
      case 'ug': {
        const u=st(),bays=t.ugBays(u),{sends,rounds}=t.ugSends(u,bays.filter(x=>!x.slot&&x.next).map(x=>x.bay).slice(0,u.left));
        const next=[];
        if(!a.server)for(const b of bays){
          if(b.slot||!b.next)continue;
          const team=t.ugTeamOf(b.bay).map(uid=>G.getMon(uid));
          if(team.length!==u.C.TEAM||!team.every(Boolean))continue;
          const from=t.ugStarts(u).includes(a.from)?a.from:1;
          const r=await t.ugPlay(team,ns.Underground.themeOf(b.next),from,t.ugSeedNext(u));
          if(r)next.push({bay:b.bay,...t.ugRun(r,r.floors,from,team.find(m=>m.lent))});
        }
        result={left:u.left,best:u.best,starts:t.ugStarts(u),sends,odds:t.ugOdds(u,sends,rounds),next,fossil:t.fossilShiny(u)};
        break;
      }
      case 'geodes': {
        if(a.server)throw Error('当前由服务器决定结果');
        const u=st(),from=t.ugStarts(u).includes(+a.from)?+a.from:1;
        result={tiers:Array.from({length:5},(_,i)=>t.ugGeodeNext(i,clamp(a.count,8,300))),
          ahead:Array.from({length:u.left},(_,i)=>({n:t.ugSeedNext(u)+i,...t.ugAheadGeodes(t.ugSeedNext(u)+i,from,clamp(a.to||300,from,u.C.FLOORS))})),fossil:t.fossilShiny(u),starts:t.ugStarts(u)};
        break;
      }
      case 'dayPlan': {
        if(a.server)throw Error('服务器模式请使用原版排程');
        const u=st(),fl=ns.FriendLend;
        const offers=a.friends&&!fl?.hereLock?.('sinnoh')?fl?.offers?.():null;
        const friends=Array.isArray(offers)&&typeof fl.lock==='function'
          ?offers.filter(m=>m?.uid&&m.lent&&(a.allRanks||G.rankOf(m)===5)&&!fl.lock(m)):[];
        const pool=t.ugPool(u,friends);
        if(!u.left||pool.length<3)throw Error('次数不足或可用队员少于三只');
        result=await t.ugDayPlan(u,pool,t.ugStarts(u),t.ugSeedNext(u),task);break;
      }
      case 'casino':result={push:t.pushForecast(),pachi:t.pachiForecast(),best:t.slotBest(S.money,t.slotBet()),slots:[1,5,10,50,100,250].map(m=>({m,seven:t.slotForecast(m+'x3')?.seven}))};break;
      case 'trade':result=Object.fromEntries(t.worldEnds());break;
      case 'ask': {
        const mons=S.mons.filter(m=>m.shiny&&m.id===a.id&&m.level===a.level&&(!a.rank||m.rank===a.rank)&&ns.WorldTrade.shinyDemand(m,a.want)===a.demand);
        if(!mons.length||!G.DEX[a.want])return null;
        const hours=Array.from({length:24},(_,i)=>{const at=i?(Math.floor(now/36e5)+i)*36e5:now;
          const ps=mons.map(m=>t.takeChance(...t.thoughtAt(m,a.want,at),at));return {at,min:Math.min(...ps),max:Math.max(...ps)}});
        result={now:hours[0],best:hours.sort((x,y)=>y.min+y.max-x.min-x.max)[0]};break;
      }
      case 'candy': {
        const m=G.getMon(a.uid);if(!m)return null;
        const top=G.capFor(m),at=a.at==null?t.candyLevel(m,top,5):clamp(a.at,m.level,top);
        result={top,at,level:m.level,...t.candyPlan(m,top,at)};break;
      }
      case 'offline': {
        const at=t.castAt();if(!at)return null;
        const last=+a.last||S.lastTick,every=t.castEvery(),late=Math.max(0,now-last-ns.CONFIG.OFFLINE_MAX_MS);
        const c={...at,from:last+late,last,every,late};
        if(!at.shut)await t.castPlay(c,Math.ceil(ns.CONFIG.OFFLINE_MAX_MS/every));
        result=c;break;
      }
      case 'stones': result=ns.Mega.GEMS.map(({key,mega})=>({key,mega,wait:t.spotWaiting(key),normal:ns.Mega.found(key,false),shiny:ns.Mega.found(key,true),wins:t.dropWins(key)})).filter(x=>x.normal||x.shiny||x.wait!=null);break;
      default:throw Error('未知计算模式');
    }
    return result==null?null:plain(result);
    } finally {
      if (timerState) timerState.timers = prevTimers;
    }
  }
  function cancelRelease() {
    clearTimeout(idleTimer);
    idleTimer = undefined;
  }
  function releaseWhenIdle() {
    cancelRelease();
    if (copy) idleTimer = setTimeout(release, 60000);
  }
  function release() {
    cancelRelease();
    copy = boot = engine = null;
  }
  return {run, release, cancelRelease, releaseWhenIdle};
})();
