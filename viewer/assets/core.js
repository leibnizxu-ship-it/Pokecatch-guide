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
function upcoming(roll,mode,start,rate,count){
  const rows=[];
  for(let i=0;i<500000 && rows.length<count;i++){
    if(roll(mode,start+i)<rate) rows.push([i+1,start+i]);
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
function slots(roll,sq,budget,mult){
  const key=mult+'x3',start=Math.max(0,Math.floor(+sq?.[key]||0));
  const spins=Math.floor(budget/(2500*mult));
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
if(typeof module!=='undefined') module.exports={rolls,candy,threshold,slots,upcoming};
