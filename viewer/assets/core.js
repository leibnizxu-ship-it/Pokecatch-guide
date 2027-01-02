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
const TASTE_KEYS=['atk','def','spa','spd','spe'];
const TASTE_REC='P1:10,11,13,14,16,17,19,27,28,29,30,31,32,33,34,46,47,62,66,67,74,75,76,79,84,88,90,95,98,99,104,105,108,109,110,111,112,118,127,140,141,158,159,160,167,168,185,190,194,195,204,205,206,207,208,209,210,211,212,213,216,217,220,221,227,231,232,236,246,247,248,258,259,260,261,262,263,265,266,268,274,276,286,287,290,292,293,294,296,297,300,302,303,304,305,306,307,308,316,317,318,327,328,329,336,338,341,342,347,348,353,354,355,356,359,369,371,372,374,376,377,389,396,397,399,400,401,402,403,404,405,408,409,410,412,418,430,431,434,435,438,442,443,444,447,449,450,451,454,455,463,464,473,477,498,499,500,504,505,506,507,508,509,519,520,522,524,525,526,531,532,533,534,538,539,543,544,551,552,554,557,558,559,560,564,565,566,568,569,572,585,588,589,594,597,598,599,600,602,610,611,614,619,621,622,623,624,625,626,627,628,629,630,633,634,636,650,651,652,659,660,661,662,664,674,675,679,680,686,687,688,689,696,697,710,711,712,713,41201,41202,58501,58502,58503,71001,71002,71003,71102,71103,72081,72121,72141,72481,72601,73021,73031,73061 P3:15,21,23,24,39,41,48,56,68,83,89,106,107,119,130,133,136,143,147,148,149,161,197,214,234,235,237,313,349,352,427,446,475,529,530,708,709,71301,73541 P4:18,20,22,42,50,51,52,53,57,61,77,78,85,115,123,128,142,162,169,215,241,244,250,264,277,288,289,291,301,330,335,373,383,398,419,424,428,432,445,452,461,466,470,472,486,494,510,521,523,542,545,550,553,555,567,573,586,601,612,620,632,638,639,644,663,676,701,717,718,52101,55001,58601,58602,58603,64501,64601,64801,67601,67602,67603,67604,67605,67606,67607,67608,67609,70151,71101,71151,71271,71421,71501,72571,73081,73591,73731,74281,74451,74751 S1:80,81,82,102,103,114,116,117,120,129,138,139,175,177,183,184,191,201,202,203,218,219,222,223,224,245,267,278,279,285,299,309,320,321,324,331,332,360,361,362,363,364,365,366,368,415,416,433,436,437,462,465,471,481,485,489,495,496,501,502,503,511,513,515,527,535,536,546,548,556,562,563,570,595,604,605,607,608,609,613,631,666,667,684,703,719,721,20101,20102,20103,20104,20105,20106,20107,20108,20109,20110,20111,20112,20113,20114,20115,20116,20117,20118,20119,20120,20121,20122,20123,20124,20125,20126,20127,35101,35102,35103,41302,47901,47902,47903,47904,47905,55501,66601,66602,66603,66604,66605,66606,66607,66608,66609,66610,66611,66612,66613,66614,66615,66616,66617,66618,66619,70031,70091,70801,75311 S3:1,2,3,4,5,12,35,36,37,43,44,45,54,55,72,86,92,96,97,113,131,134,137,155,156,163,164,165,166,170,171,173,174,176,179,180,181,182,186,187,188,192,199,200,226,228,238,242,252,255,270,271,272,280,281,282,283,284,314,315,322,323,325,326,337,344,345,346,350,357,358,378,393,394,395,406,413,420,421,422,423,439,440,456,458,467,468,476,488,517,518,574,575,576,577,578,579,582,583,584,590,591,592,593,606,618,653,654,656,669,670,671,672,673,677,682,683,691,692,693,694,698,699,700,704,705,706,714,720,42101,42201,42301,59201,59301,66901,66902,66903,66904,67001,67002,67003,67004,67101,67102,67103,67104,71811,72001,73231 S4:6,25,26,38,49,63,64,65,93,94,100,101,121,122,124,125,135,145,146,150,151,157,178,189,193,196,229,239,243,253,254,310,311,312,370,380,381,382,385,386,407,417,429,441,457,469,474,479,480,482,483,484,490,491,492,493,497,512,514,516,528,547,549,561,571,587,596,615,617,635,637,641,642,643,647,648,655,657,658,668,678,695,702,715,38601,38602,38603,49201,49301,49302,49303,49304,49305,49306,49307,49308,49309,49310,49311,49312,49313,49314,49315,49316,49317,64101,64201,64602,66801,67801,70062,70181,70651,70941,71502,72291,72541,72821,73101,73621,73801,73811,73821,77191,90025,90125,90225 m1:132,379,453 m4:640 p1:7,8,69,257,275,298,351,375,387,388,537,580,685,690,707 p3:9,40,87,144,240,333,334,343 p4:59,198,319,478,581,645,73191,73761,73831,74481 s1:70,91,152,153,154,225,230,256,273,339,340,367,390,391,411,414,540,541,603,616,665,681,41301,68101,73341,74601 s3:58,71,172,233,269,295,425,426,459,460,17201 s4:60,73,126,249,251,384,392,448,487,646,649,716,48701,64901,64902,64903,64904,70061,73841';
let _tasteRecMap=null;
function tasteRecommend(id,stats){
  if(!_tasteRecMap){
    _tasteRecMap=new Map();
    for(const grp of TASTE_REC.split(' ')){
      const [code,ids]=grp.split(':');
      for(const n of ids.split(',')) _tasteRecMap.set(Number(n),code);
    }
  }
  const numId=Number(id);
  let code=_tasteRecMap.get(numId)??_tasteRecMap.get(baseOf(numId));
  if(!code&&stats&&Number.isFinite(stats.atk)&&Number.isFinite(stats.spa)){
    code=stats.spa>stats.atk?'S':'P';
  }
  if(!code) return null;
  const up='Ppm'.includes(code[0])?'atk':'spa';
  const dn=up==='atk'?'spa':'atk';
  const sub=code[1]!=null?TASTE_KEYS[Number(code[1])]??null:null;
  const roleLabel={P:'物攻手',S:'特攻手',p:'混攻偏物',s:'混攻偏特',m:'均衡型'}[code[0]]||'常规';
  return {role:code[0],roleLabel,up,dn,sub,upLabel:flavors[up],dnLabel:flavors[dn],subLabel:sub?flavors[sub]:null};
}
function candy(roll,mon,count=20){
  const n=Math.max(1,Math.min(200,Math.floor(Number(count)||20)));
  let hate=mon.taste?.h;
  return Array.from({length:n},(_,i)=>{
    const key=mon.uid+':'+(Math.max(0,Math.floor(+mon.td||0))+i);
    function pick(skip,slot){
      const choices=Object.keys(flavors).filter(k=>k!==skip);
      return choices[Math.floor(roll('taste',key,slot)*choices.length)];
    }
    hate=pick(hate,0);
    return [i+1,flavors[pick(hate,1)],flavors[hate]];
  });
}
function candyHits(roll,mon,rec,count=100){
  const rows=candy(roll,mon,count);
  if(!rec) return {rows,hateAt:0,bothAt:0};
  const hateAt=rows.findIndex(([, ,h])=>h===rec.dnLabel)+1;
  const bothAt=rows.findIndex(([,u,h])=>u===rec.upLabel&&h===rec.dnLabel)+1;
  return {rows,hateAt,bothAt};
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

// v0.6.35 WorldTrade deterministic shiny acceptance (including mystTick), Paris-day caps, 24h market & takeChance
const WT_SHINY_MOOD=[[.15,.3,.6],[.6,1,1],[.2,2,1.6],[.05,3,2.5]];
const WT_SHINY_GOLDEN=['2026-12-19T15'];
const WT_SHINY_MYST={EVERY:[7.5,15,10],FIRST:[2,8],P:[.02,.108],BANDS:[[.8,1.25],[.5,1],[0,.8]],POP:2/3};
const WT_CONFIG={
  JITTER:.2,
  SHINY_TICK:[0,20,8,12],
  SHINY_TICK_FIRST:[0,.06,.13,.8],
  SHINY_TICK_DECAY:.82,
  SHINY_TICK_P:[0,.009,.009,.12],
  SHINY_SLOW:[3,3,3,12],
  SHINY_MIN:[3,3,3,12],
  SHINY_LIFE:180,
  SHINY_TARGET:[180,180,90,120],
  SHINY_AFTER:.25,
  SHINY_SURE:[0,0,0,1]
};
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
function worldTradeMoodLevel(ms=Date.now()){
  return worldMoodLevel(Math.floor(ms/6e4));
}
function worldTradeMood(ms=Date.now()){
  const j=worldMoodLevel(Math.floor(ms/6e4));
  return j<0?1:WT_SHINY_MOOD[j][1];
}
function worldTradeSpeed(ms=Date.now()){
  const j=worldMoodLevel(Math.floor(ms/6e4));
  return j<0?1:(WT_SHINY_MOOD[j][2]||1);
}
function worldTradeMarketRuns(now=Date.now(),hours=24){
  const H=36e5,start=Math.floor(now/H)*H,count=Math.max(1,Math.min(168,Math.floor(Number(hours)||24)));
  const runs=[];
  for(let i=0;i<count;i++){
    const at=start+i*H,lv=worldTradeMoodLevel(at);
    if(lv<0) return [];
    const last=runs[runs.length-1];
    if(last&&last.lv===lv) last.end=at+H;
    else runs.push({at,end:at+H,lv,mood:worldTradeMood(at),speed:worldTradeSpeed(at)});
  }
  return runs;
}
function tradeTickRoll(str){
  let n=2166136261;
  for(const g of String(str)) n=Math.imul(n^g.charCodeAt(0),16777619);
  n^=n>>>15;
  n=Math.imul(n,2246822507);
  n^=n>>>13;
  return (n>>>0)/4294967296;
}
function mystTick(offer,until=offer?.expires,pick){
  if(!offer||!offer.myst||!offer.at||offer.no!=null||offer.ready) return offer;
  const cfg=WT_SHINY_MYST;
  const end=offer.expires-5*6e4;
  const span=Math.max(1,(offer.expires-offer.at)/3);
  const accept=(at,band,tag,fallback)=>{
    const chosen=typeof pick==='function'?pick(offer,band,tag,fallback):true;
    if(!chosen) return false;
    offer.ready=Math.round(at);
    if(typeof chosen==='number'&&chosen>0) offer.anyId=chosen;
    offer.mb=band;
    offer.no=false;
    return true;
  };
  for(let k=offer.mk||0,cur=offer.mt||offer.at;k<1e3;k++){
    const rng=mulberry32(fnv1a32(`${offer.id}:${k}`));
    const draw=rng();
    const band0=Math.max(0,Math.min(2,Math.floor((cur-offer.at)/span)));
    const stepMin=k?cfg.EVERY[band0]:cfg.FIRST[0]+(cfg.FIRST[1]-cfg.FIRST[0])*rng();
    cur+=stepMin*6e4/(worldTradeSpeed(cur)||1);
    if(cur>end){
      if(until>=end&&!(offer.sure&&accept(end,2,'end',true))) offer.no=true;
      return offer;
    }
    const band1=Math.max(0,Math.min(2,Math.floor((cur-offer.at)/span)));
    if(cur>until||(draw<cfg.P[0]+cfg.P[1]*(offer.pop||0)&&accept(cur,band1,`${k}:pick`,false))) return offer;
    offer.mk=k+1;
    offer.mt=cur;
  }
  return offer;
}
function resolveWorldTrade(offer,opts){
  if(!offer||typeof offer!=='object') return {ready:null,no:false};
  const t={...offer};
  if(t.myst&&t.at&&t.no==null&&!t.ready){
    mystTick(t,t.expires,opts?.pick);
  }else if(t.tx&&t.at&&t.no==null&&!t.ready){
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
  const res={ready:t.ready,no:Boolean(t.no)};
  if(t.myst) res.myst=true;
  if(t.anyId!=null) res.anyId=t.anyId;
  return res;
}
let _parisDayFmt=null;
function parisDay(ms){
  _parisDayFmt||=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'});
  return _parisDayFmt.format(ms);
}
function worldTradeCaps(save){
  const badges=Array.isArray(save?.adv?.badges)?save.adv.badges:[];
  return [2+['Maître Johto','Maître Sinnoh','Maître Kalos'].filter(b=>badges.includes(b)).length,2,1];
}
function resolveWorldTrades(save,opts={}){
  const now=opts.now??Date.now();
  const outs=Array.isArray(opts.outs)?opts.outs:(Array.isArray(save?.worldOuts)?save.worldOuts:[]);
  const caps=Array.isArray(opts.caps)?opts.caps:worldTradeCaps(save);
  const tierTable=opts.tiers||(typeof POKECATCH_MODEL!=='undefined'?POKECATCH_MODEL.tiers:null);
  const tierOf=typeof opts.tierOf==='function'?opts.tierOf:(id=>{
    const b=baseOf(id);
    const raw=tierTable?.[id]??tierTable?.[b];
    return Math.min(2,Number.isFinite(raw)?raw:0);
  });
  const today=parisDay(now);
  const used=save?.worldReset1912&&save?.worldDay?.d>=today&&Array.isArray(save?.worldDay?.ns)?save.worldDay.ns:[0,0,0];
  const left=new Map(),results=new Map();
  const items=outs.filter(o=>o&&typeof o==="object").map(o=>({o,r:resolveWorldTrade(o,opts)}));
  for(const {o,r} of items){
    if(r.no||!r.ready){
      results.set(o.id??o,{...r,end:'back',cap:false,at:o.expires,mystOpen:Boolean(o.myst&&!o.ready&&!o.no)});
    }
  }
  const accepted=items.filter(({r})=>!r.no&&r.ready).sort((a,b)=>a.r.ready-b.r.ready);
  for(const {o,r} of accepted){
    const ready=r.ready;
    let end='done';
    const day=o.mon?.shiny?parisDay(Math.max(now,ready)):null;
    if(day&&(o.day||day)===day){
      const tier=tierOf(o.mon.id),k=`${day}:${tier}`;
      const avail=left.has(k)?left.get(k):((caps[tier]??1)-(day===today?(+used[tier]||0):0));
      end=avail<=0?'cap':'done';
      left.set(k,end==='cap'?avail:avail-1);
    }
    results.set(o.id??o,{...r,end,cap:end==='cap',at:ready,mystOpen:Boolean(o.myst&&!o.ready&&!o.no)});
  }
  return results;
}
function tradeTakeChance(demandBars,delayMin,now=Date.now()){
  const n=Math.floor(Number(demandBars)||0);
  const d=Number(delayMin);
  if(!Number.isFinite(d)||d<0) return 0;
  const C=WT_CONFIG,M=6e4,H=36e5,tx=(C.SHINY_TICK[n]||0)*M;
  if(!tx) return 0;
  if(C.SHINY_SURE[n]) return 1;
  const tp=(Array.isArray(C.SHINY_TICK_P)?C.SHINY_TICK_P[n]:C.SHINY_TICK_P)||0;
  const tf=C.SHINY_TICK_FIRST[n]??tp;
  const tr=C.SHINY_TICK_DECAY||0;
  const end=now+(C.SHINY_LIFE-5)*M;
  const top=C.SHINY_TARGET[n]?now+C.SHINY_TARGET[n]*M:Infinity;
  const ta=C.SHINY_AFTER??1;
  const speeds=new Map();
  const speed=t=>{
    const h=Math.floor(t/H);
    if(!speeds.has(h)) speeds.set(h,worldTradeSpeed(h*H)||1);
    return speeds.get(h);
  };
  const first=Math.max(C.SHINY_MIN[n]||0,d*(C.SHINY_SLOW[n]||1))*M/speed(now);
  if(!(first>0)) return 0;
  const ticks=j=>{
    const ts=[];
    for(let t=now+first*j;t<=end;t+=tx/speed(t)) ts.push(t);
    return ts;
  };
  const chance=j=>1-ticks(j).reduce((q,t,k)=>q*(1-Math.min(1,Math.max(tp,tf*(tr**k))*(t>top?ta:1))),1);
  let sum=0;
  for(let j=1-C.JITTER;j<1+C.JITTER;){
    let dt=Infinity;
    for(const t of ticks(j)){
      for(const b of [(Math.floor(t/H)+1)*H,end,top]) if(b>t) dt=Math.min(dt,b-t);
    }
    const j2=Math.min(1+C.JITTER,j+dt/first);
    sum+=(j2-j)*chance((j+j2)/2);
    j=j2;
  }
  return sum/(2*C.JITTER);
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

// v0.6.42 swaps buffs with link.stash.buffs. Only legacy saves carry paused buffs on the current side.
function isBuffActive(save,family,now=+(save?.lastTick||Date.now())){
  const b=save?.buffs?.[family];
  if(!b||!(b.until>now)) return false;
  if(!save?.link?.stash?.buffs&&b.side==='from'&&save?.link?.side==='to') return false;
  return true;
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

if(typeof module!=='undefined') module.exports={fraction,rolls,candy,candyHits,flavors,TASTE_REC,tasteRecommend,threshold,slots,upcoming,slotPlan,slotTrace,slotBestByBudget,SLOT_MULTS,SLOT_EV,SLOT_COIN_VAL,WT_SHINY_MYST,WT_CONFIG,worldTradeMood,worldTradeMoodLevel,worldTradeSpeed,worldTradeMarketRuns,tradeTickRoll,mystTick,resolveWorldTrade,parisDay,worldTradeCaps,resolveWorldTrades,tradeTakeChance,EGG_SHINY_LOCK,SHINY_DITTO_MULT,HATCH_SUPPORT_IDS,HATCH_TWIN_RATES,HATCH_MIN_TABLE,eggNextIndex,eggTwinOf,eggPensionSupports,eggIsShiny,isBuffActive,baseOf,wildCaptureProb};
