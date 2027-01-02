// Deterministic offline rolls, indexed by trainer, activity, counter and draw.
function fraction(key) {
  let a=1779033703^(24348<<16|41597), b=3144134277^(15337<<16|49222);
  for(let i=0;i<key.length;i++){
    a=Math.imul(a^key.charCodeAt(i),2654435761);
    b=Math.imul(b^key.charCodeAt(i),1597334677);
  }
  const mix=(x,y)=>Math.imul(x^(x>>>16),2246822507)^Math.imul(y^(y>>>13),3266489909);
  a=mix(a,b);
  b=mix(b,a);
  return ((b&2097151)+(a>>>0)/4294967296)/2097152;
}
function rolls(trainer){
  const prefix=(trainer.since??'')+':'+(trainer.id??'')+'|';
  return (mode,index,draw=0)=>fraction([prefix+mode,index,draw].join('|'));
}
const viewerList=value=>Array.isArray(value)?value:[];
function upcoming(roll,mode,start,rate,count,eggs){
  const rows=[];
  const twinRate=mode==='egg'?eggs?.twinRate||0:0;
  const parents=eggs?.parents||[];
  const oneOnly=eggs?.oneOnly||[17201];
  const spiky=eggs?.spiky||{parents:[25,26],form:17201,rate:0.01};
  let k=Number.isSafeInteger(+start)&&+start>=0?+start:0;
  for(let i=0;i<500000 && rows.length<count;i++){
    let step=1;
    if(twinRate>0 && roll('two',k)*100<twinRate){
      const parent=parents[Math.floor(roll('egg',k,1)*parents.length)];
      const species=spiky.parents.includes(parent) && roll('egg',k,2)<spiky.rate ? spiky.form : parent;
      if(!oneOnly.includes(species)) step=2;
    }
    for(let j=0;j<step && rows.length<count;j++){
      if(roll(mode,k+j)<rate) rows.push([i+1,k+j]);
    }
    k+=step;
  }
  return rows;
}
function threshold(roll,k){
  return Math.max(...[0,1,2,3].map(i=>roll('wildcatch',k,i)))**4;
}
const flavors={atk:'辣 · 物攻',def:'酸 · 物防',spa:'涩 · 特攻',spd:'苦 · 特防',spe:'甜 · 速度'};
function candy(roll,mon){
  let hate=mon.taste?.h;
  return Array.from({length:20},(_,i)=>{
    const key=mon.uid+':'+(Math.max(0,Math.floor(+mon.td||0))+i);
    function pick(skip,n){
      const choices=Object.keys(flavors).filter(k=>k!==skip);
      return choices[Math.floor(roll('taste',key,n)*choices.length)];
    }
    hate=pick(hate,0);
    return [i+1,flavors[pick(hate,1)],flavors[hate]];
  });
}
// Reels encoded by three-symbol payout. 6 and 8 also pay for a left pair.
const reels=[
  [220,6,10,8,15,66,12,6,10,8,220,15,12,6,8,10,66,15,12,6],
  [66,10,220,8,6,12,15,8,10,66,6,12,220,15,8,10,6,12,15,8],
  [8,220,10,6,12,15,66,8,10,6,12,10,15,8,66,6,12,10,15,8]
];
const SLOT_MULTS=[1,5,10,50,100,250];
const SLOT_EV=18485/8000;
const SLOT_COIN_VAL=2500/SLOT_EV;
function slots(roll,sq,budget,mult){
  const key=mult+'x3',start=Math.max(0,Math.floor(+sq?.[key]||0));
  const spins=Number.isFinite(+budget)&&mult>0&&Number.isFinite(+mult)?Math.max(0,Math.floor(budget/(2500*mult))):0;
  let pay=0;
  for(let offset=0;offset<spins;offset++){
    const n=start+offset;
    const stops=reels.map((_,i)=>Math.floor(20*roll('slot',key+':'+n,i)));
    for(const line of ['000','111','222','012','210']){
      const [a,b,c]=reels.map((r,i)=>r[(stops[i]+Number(line[i]))%20]);
      if(a===b) pay+=a===c?a:a===6?2:a===8?1:0;
    }
  }
  return [mult,spins,spins*2500*mult,pay*mult];
}
// A saved balance of zero is a real limit. Manual budgets are independent scenarios.
function slotPlan(money,{budget,mult,spins}){
  const amount=typeof money==='string' && money.trim()!=='' ? Number(money) : money;
  const wallet=Number.isFinite(amount) && amount>=0 ? Math.floor(amount) : null;
  const principal=budget==='wallet' ? (wallet??0) : (Number.isFinite(+budget)?Math.max(0,Math.floor(+budget)):0);
  const bet=2500*mult;
  const affordable=bet>0?Math.floor(principal/bet):0;
  const actualSpins=Math.min(2000,affordable,spins==='max'?affordable:Math.max(0,Math.floor(+spins||0)));
  return {wallet,principal,bet,affordable,actualSpins};
}
function slotTrace(roll,sq,mult,spins){
  const key=mult+'x3',start=Math.max(0,Math.floor(+sq?.[key]||0));
  const count=Math.max(0,Math.min(50000,Math.floor(spins||0)));
  const points=[];
  let cumCoins=0,seven=0,bar=0,pika=0;
  for(let offset=0;offset<count;offset++){
    const n=start+offset;
    const stops=reels.map((_,i)=>Math.floor(20*roll('slot',key+':'+n,i)));
    let basePay=0,tag=null;
    for(const line of ['000','111','222','012','210']){
      const [a,b,c]=reels.map((r,i)=>r[(stops[i]+Number(line[i]))%20]);
      if(a===b){
        if(a===c){
          basePay+=a;
          if(a===220){tag='seven';seven++}
          else if(a===66){if(tag!=='seven') tag='bar';bar++}
          else if(a===15){if(!tag) tag='pika';pika++}
        }else if(a===6) basePay+=2;
        else if(a===8) basePay+=1;
      }
    }
    const pay=basePay*mult;
    cumCoins+=pay;
    const spin=offset+1;
    const expected=spin*mult*SLOT_EV;
    points.push({spin,n,pay,cumCoins,netCoins:cumCoins-expected,tag});
  }
  const betPerSpin=2500*mult;
  const totalSpent=count*betPerSpin;
  const expectedCoins=count*mult*SLOT_EV;
  const netCoins=cumCoins-expectedCoins;
  return {mult,start,spins:count,betPerSpin,totalSpent,totalCoins:cumCoins,expectedCoins,netCoins,netMoney:netCoins*SLOT_COIN_VAL,hits:{seven,bar,pika},points};
}
function slotBestByBudget(roll,sq,budget,maxSpins=50000){
  const rows=SLOT_MULTS.map(mult=>{
    const bet=2500*mult;
    const affordable=Math.floor(budget/bet);
    const spins=Math.min(affordable,maxSpins);
    if(spins<=0) return {mult,bet,affordable:0,spins:0,capped:false,spent:0,coins:0,netCoins:0,netMoney:0,seven:0,bar:0,pika:0,roi:-Infinity};
    const key=mult+'x3',start=Math.max(0,Math.floor(+sq?.[key]||0));
    let pay=0,seven=0,bar=0,pika=0;
    for(let offset=0;offset<spins;offset++){
      const n=start+offset;
      const stops=reels.map((_,i)=>Math.floor(20*roll('slot',key+':'+n,i)));
      for(const line of ['000','111','222','012','210']){
        const [a,b,c]=reels.map((r,i)=>r[(stops[i]+Number(line[i]))%20]);
        if(a===b){
          if(a===c){pay+=a;if(a===220)seven++;else if(a===66)bar++;else if(a===15)pika++}
          else if(a===6) pay+=2;
          else if(a===8) pay+=1;
        }
      }
    }
    const coins=pay*mult,spent=spins*bet,expected=spins*mult*SLOT_EV,netCoins=coins-expected,netMoney=netCoins*SLOT_COIN_VAL;
    return {mult,bet,affordable,spins,capped:affordable>maxSpins,spent,coins,netCoins,netMoney,seven,bar,pika,roi:expected>0?netCoins/expected:0};
  });
  const playable=rows.filter(r=>r.spins>0);
  const bestNet=playable.length?playable.reduce((a,b)=>b.netCoins>a.netCoins?b:a):null;
  const bestCoins=playable.length?playable.reduce((a,b)=>b.coins>a.coins?b:a):null;
  return {budget,rows,bestNet,bestCoins};
}

// v0.6.292 WorldTrade deterministic shiny acceptance & market mood/speed simulation
const WT_SHINY_MOOD=[[.15,.3,.6],[.6,1,1],[.2,2,1.6],[.05,3,2.5]];
const WT_SHINY_GOLDEN=['2026-12-19T15'];
function fnv1a32(str){
  let h=2166136261;
  for(const ch of String(str)) h=Math.imul(h^ch.charCodeAt(0),16777619);
  return h>>>0;
}
function mulberry32(seed){
  let w=seed|0;
  return ()=>{
    w=(w+1831565813)|0;
    let e=Math.imul(w^(w>>>15),1|w);
    e=(e+Math.imul(e^(e>>>7),61|e))^e;
    return ((e^(e>>>14))>>>0)/4294967296;
  };
}
function worldMoodLevel(minIdx){
  if(!WT_SHINY_MOOD.length) return -1;
  const hourIdx=Math.floor(minIdx/60);
  const isoHour=new Date(hourIdx*36e5).toISOString().slice(0,13);
  if(WT_SHINY_GOLDEN.includes(isoHour)) return WT_SHINY_MOOD.length-1;
  let r=mulberry32(fnv1a32('mood:'+hourIdx))();
  for(let i=0;i<WT_SHINY_MOOD.length;i++){
    if(r<WT_SHINY_MOOD[i][0]) return i;
    r-=WT_SHINY_MOOD[i][0];
  }
  return 1;
}
function worldTradeMood(ms=Date.now()){
  const j=worldMoodLevel(Math.floor(ms/6e4));
  return j<0?1:WT_SHINY_MOOD[j][1];
}
function worldTradeSpeed(ms=Date.now()){
  const j=worldMoodLevel(Math.floor(ms/6e4));
  return j<0?1:(WT_SHINY_MOOD[j][2]||1);
}
function tradeTickRoll(str){
  let n=2166136261;
  for(const g of String(str)) n=Math.imul(n^g.charCodeAt(0),16777619);
  n^=n>>>15;
  n=Math.imul(n,2246822507);
  n^=n>>>13;
  return (n>>>0)/4294967296;
}
// SeaL773 · MIT · forecast on copies only. Prices use the Paris settlement day.
const WT_SHINY_MYST = {FIRST:[2,8],EVERY:[7.5,15,10],P:[.02,.108],BANDS:[[.8,1.25],[.5,1],[0,.8]]};
function mystTick(o,s,now) {
  s = s || {};
  const mat=globalThis.POKECATCH_MODEL?.market;
  if(!mat || !o.mon || !o.at || o.no!=null || o.ready || !(o.expires>o.at))return;
  const base=id=>globalThis.POKECATCH_MODEL.baseOf[id]||id;
  const have=new Set(), src=o.mon, pivot=base(src.id), cfg=WT_SHINY_MYST;
  if(!mat[pivot])return;
  for(const m of [...viewerList(s.mons),...viewerList(s.pension?.mons).map(x=>x?.mon),...viewerList(s.under?.slots).flatMap(x=>viewerList(x?.mons)),src]){
    if(!m?.shiny)continue;
    const id=base(m.id);
    for(let p=id;p;p=mat[p]?.[3])have.add(p);
    for(let p=id;mat[p]?.[4]?.length===1;){p=mat[p][4][0];have.add(p)}
  }
  const pool=Object.keys(mat).map(Number).filter(i=>mat[i][5]&&i!==src.id&&mat[i][2]===mat[pivot][2]);
  const missing=pool.filter(i=>!have.has(i)), ids=missing.length?missing:pool;
  const last=1+2*Math.pow(.5,Math.max(0,Math.floor((now-Date.UTC(2026,11,7))/864e5))/18);
  const score=i=>mat[i][0]*(mat[i][1]?last:1);
  const iv=Object.values(src.ivs||{}), my=score(pivot)*(.9+.2*(iv.length?iv.reduce((s,x)=>s+x,0)/(31*iv.length):.5));
  function rand(seed){
    let n=2166136261;
    for(const c of String(seed))n=Math.imul(n^c.charCodeAt(0),16777619);
    return ()=>{n=n+1831565813|0;let v=Math.imul(n^n>>>15,1|n);v=v+Math.imul(v^v>>>7,61|v)^v;return ((v^v>>>14)>>>0)/4294967296};
  }
  function pick(at,b,k,force){
    const [min,max]=cfg.BANDS[b], valid=ids.filter(i=>score(i)/my>=min&&score(i)/my<=max);
    if(!valid.length&&force&&ids.length)valid.push(ids.slice().sort((i,j)=>score(i)-score(j))[0]);
    if(!valid.length)return false;
    Object.assign(o,{ready:Math.round(at),anyId:valid[Math.floor(rand(o.id+":"+k)()*valid.length)],no:false,mb:b});
    return true;
  }
  const end=o.expires-300000, band=at=>Math.min(2,Math.floor((at-o.at)*3/(o.expires-o.at)));
  for(let i=o.mk||0,at=o.mt||o.at;i<1000;i++){
    const r=rand(o.id+":"+i),draw=r();
    at+=(i?cfg.EVERY[band(at)]:cfg.FIRST[0]+6*r())*60000/(worldTradeSpeed(at)||1);
    if(at>end){if(!(o.sure&&pick(end,2,"end",true)))o.no=true;break}
    if(draw<cfg.P[0]+cfg.P[1]*(o.pop||0)&&pick(at,band(at),i+":pick"))break;
  }
}
function resolveWorldTrade(offer,s={},now=Date.now()){
  s = s || {};
  const one=o=>{const x={...o};if(x.myst)mystTick(x,s,now);return {...tradeBase(x),anyId:x.anyId}};
  if(!offer)return {no:false,ready:null};
  const r=one(offer);
  if(!offer.mon?.shiny||!r.ready||r.no||!viewerList(s.worldOuts).some(o=>o&&(o===offer||(offer.id!=null&&o.id===offer.id))))return r;
  const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Paris"});
  const day=t=>fmt.format(Math.max(now,t)), today=day(now);
  const caps=[2+["Maître Johto","Maître Sinnoh","Maître Kalos"].filter(b=>s.adv?.badges?.includes(b)).length,2,1];
  const used=s.worldReset1912&&s.worldDay?.d>=today?s.worldDay.ns:null, left=new Map();
  for(const [o,t] of s.worldOuts.filter(o=>o?.mon?.shiny).map(o=>[o,one(o)]).filter(([,t])=>t.ready&&!t.no).sort((a,b)=>a[1].ready-b[1].ready)){
    const d=day(t.ready);if(o.day&&o.day!==d)continue;
    const m=globalThis.POKECATCH_MODEL, id=m?.baseOf?.[o.mon.id]||o.mon.id;
    const tier=Math.min(2,m?.market?.[id]?.[2]??m?.tiers?.[id]??0), key=d+"."+tier;
    const n=left.get(key)??(caps[tier]-(d===today?used?.[tier]||0:0));
    if(o===offer||(offer.id!=null&&o.id===offer.id))return {...r,cap:n<=0,no:n<=0};
    left.set(key,Math.max(0,n-1));
  }
  return r;
}

function tradeBase(offer){
  if(!offer||typeof offer!=='object') return {ready:null,no:false};
  const t={...offer};
  if(t.tx&&t.at&&t.no==null&&!t.ready){
    const g=t.expires-5*6e4;
    for(let cur=t.at,re=0;re<1e3;re++){
      cur+=((re===0&&t.t0)||t.tx)*6e4/(worldTradeSpeed(cur)||1);
      const target=t.tt?t.at+t.tt*6e4:Infinity;
      if(t.sure&&cur>Math.min(target,g)){
        t.ready=Math.round(Math.min(target,g));
        t.no=false;
        break;
      }
      if(cur>g){
        t.no=true;
        break;
      }
      const prob=Math.max(t.tp,(t.tf??t.tp)*((t.tr??0)**re))*(cur>target?(t.ta??1):1);
      if(tradeTickRoll(t.id+':'+re)<prob){
        t.ready=Math.round(cur);
        t.no=false;
        break;
      }
    }
  }
  if(t.ask!=null&&t.no==null&&t.ready){
    t.no=t.roll>=Math.min(0.95,t.ask*worldTradeMood(t.ready));
  }
  return {ready:t.ready,no:Boolean(t.no)};
}

// Eggs since v0.6.41: normal Ditto can pair from its own slot while Shiny Ditto boosts eggs from support.
const EGG_SHINY_LOCK=[490];
const SHINY_DITTO_MULT=[1.05,1.08,1.1,1.15,1.2,1.25,1.3];
const HATCH_SUPPORT_IDS=[113,440,242];
const HATCH_TWIN_RATES=[10,12,14,16,18,20,25];
const HATCH_MIN_TABLE=[260,250,240,230,220,210,210];
// Story gifts are queued before breeding. Ignore empty slots and non-gift IDs.
const GIFT_EGG_IDS=new Set([175,172,173,174,236,238,239,240,447,490,636]);
function waitingGiftCount(p){
  return viewerList(p?.wait).filter(entry=>{
    const ids=[].concat(entry?.id??[]);
    return ids.length&&ids.every(id=>GIFT_EGG_IDS.has(+id));
  }).length;
}
function eggNextIndex(save){
  const p=save?.pension||{};
  const existing=Array.isArray(p.eggs)?p.eggs:[];
  const gifts=waitingGiftCount(p);
  const base=Number.isSafeInteger(p.laid)&&p.laid>=0?p.laid:Math.max(0,Math.floor(+save?.stats?.hatched||0))+existing.length;
  return base+gifts;
}
function eggTwinOf(e){
  if(!e||typeof e!=='object'||!e.two||typeof e.two!=='object') return null;
  const {two,so,sg,sig,bx,shiny,...base}=e;
  return {...base,...two};
}
function eggPensionSupports(save){
  const mons=Array.isArray(save?.pension?.mons)?save.pension.mons:[];
  const layDitto=mons.find(x=>x?.lay&&x.mon)?.mon||null;
  const supports=mons.filter(x=>x?.sup&&!x.lay&&x.mon&&!(+x.mon.id>=70000&&+x.mon.id<90000));
  const hasLift=supports.some(x=>+x.mon.id===494);
  const clampRank=m=>Math.max(0,Math.min(5,Math.floor(+m?.rank||0)));
  const ditto=layDitto||supports.find(x=>+x.mon.id===132)?.mon||null;
  const shinyDitto=supports.find(x=>+x.mon.id===132&&x.mon.shiny)?.mon||null;
  const dittoShiny=Boolean(shinyDitto);
  const dittoRank=clampRank(shinyDitto);
  const dittoEffRank=dittoShiny?Math.min(6,dittoRank+(hasLift?1:0)):0;
  const dittoMult=dittoShiny?SHINY_DITTO_MULT[dittoEffRank]:1;
  const hatchMon=supports.find(x=>HATCH_SUPPORT_IDS.includes(+x.mon.id))?.mon||null;
  const hatchRank=hatchMon?clampRank(hatchMon):0;
  const hatchEffRank=hatchMon?Math.min(6,hatchRank+(hasLift?1:0)):0;
  const twinRate=hatchMon?HATCH_TWIN_RATES[hatchEffRank]:0;
  const hatchMin=hatchMon?HATCH_MIN_TABLE[hatchEffRank]:270;
  return {ditto,layDitto,shinyDitto,dittoShiny,dittoRank,dittoEffRank,dittoMult,hatchMon,hatchRank,hatchEffRank,twinRate,hatchMin,hasLift};
}
function eggIsShiny(roll,e,rates={},shinyLock=EGG_SHINY_LOCK){
  if(!e||typeof e!=='object') return false;
  const locked=Array.isArray(shinyLock)&&shinyLock.includes(+e.id);
  if(Number.isInteger(e.so)&&!locked) return e.so===1;
  if('shiny' in e) return Boolean(e.shiny);
  if(locked) return false;
  const baseRate=+rates.SHINY_RATE||1/512;
  const parentRate=+rates.SHINY_PARENT_RATE||1/16;
  const oldParentRate=+rates.SHINY_PARENT_RATE_OLD||.1;
  const berryMult=+rates.SHINY_BERRY_MULT||2;
  const sd=Number(e.sd)>0?Number(e.sd):1;
  const rate=Math.max(e.sp?(+e.sp===2?parentRate:oldParentRate):0,baseRate)*(e.bx?berryMult:1)*sd;
  const value=Number.isInteger(e.k)?roll('egg',e.k):fraction(String(e.uid??e.laidAt));
  return value<rate;
}

const SPECIAL_BASE_MAP={
  90025:25,90125:25,90225:25,
  71001:710,71002:710,71003:710,
  71101:711,71102:711,71103:711,
  72001:720
};
function baseOf(id){
  const n=Number(id);
  if(!Number.isFinite(n)||n<=0) return null;
  const k=Math.floor(n);
  if(SPECIAL_BASE_MAP[k]!=null) return SPECIAL_BASE_MAP[k];
  if(k>=1&&k<=721) return k;
  if(k>=90000&&k<91000){
    const sp=k%100;
    if(sp>=1&&sp<=721) return sp;
    const sp3=k%1000;
    if(sp3>=1&&sp3<=721) return sp3;
  }
  if((k>=71001&&k<=71009)||(k>=71101&&k<=71109)||(k>=72001&&k<=72009)){
    return Math.floor(k/100);
  }
  if(k>=70000&&k<90000){
    const sp=Math.floor((k-70000)/10);
    if(sp>=1&&sp<=721) return sp;
  }
  const sp=Math.floor(k/100);
  if(sp>=1&&sp<=721) return sp;
  return null;
}
function wildCaptureProb(id,mult,model){
  const baseId=baseOf(id)??id;
  const base=model?.capture?.[id]??model?.capture?.[baseId];
  if(!Number.isFinite(base)) return null;
  const isLegend=Boolean(model?.legend?.includes(id)||model?.legend?.includes(baseId));
  const prob=(isLegend?3/255:Math.min(.6,base*.6/255))*mult;
  return {baseId,base,isLegend,prob};
}

if(typeof module!=='undefined') module.exports={baseOf,wildCaptureProb,fraction,rolls,candy,threshold,slots,upcoming,slotPlan,slotTrace,slotBestByBudget,SLOT_MULTS,SLOT_EV,SLOT_COIN_VAL,worldTradeMood,worldTradeSpeed,tradeTickRoll,resolveWorldTrade,EGG_SHINY_LOCK,SHINY_DITTO_MULT,HATCH_SUPPORT_IDS,HATCH_TWIN_RATES,HATCH_MIN_TABLE,eggNextIndex,eggTwinOf,eggPensionSupports,eggIsShiny};
