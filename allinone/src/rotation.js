/* 精简版共用宝可梦名单与库存索引（供自动练级与地下规划共用）。 */
((P)=>{
  'use strict';
  const {arr}=P.util,D=()=>P.data;
  const uniq=xs=>Array.from(new Set(xs.filter(x=>x!=null).map(String)));
  const ids=xs=>uniq(arr(xs).map(x=>typeof x==='object'?x?.uid:x));
  const defaults={};
  const residents=s=>arr(s?.pension?.mons).map(x=>x?.mon).filter(Boolean);
  const guests=s=>arr(s?.pension?.mons).filter(x=>x&&!x.sup&&x.mon).map(x=>x.mon);
  const supports=s=>arr(s?.pension?.mons).filter(x=>x&&!!x.sup&&!x.lay&&x.mon).map(x=>x.mon);
  const combine=s=>{
    const map=new Map();
    for(const m of [...arr(s?.mons),...residents(s),...arr(s?.under?.slots).flatMap(x=>arr(x.mons))])if(m?.uid!=null)map.set(String(m.uid),m);
    return map;
  };
  const ditto=m=>m?.id===D().ditto;
  /* 合并已启用可选扩展声明的保留个体（无扩展启用时与原版一致返回空数组） */
  const reserved=(s,c)=>{
    const ps=P.addons?.reservedProviders;
    if(!ps?.length)return [];
    const out=[];
    for(const fn of ps){try{const xs=fn(s,c);if(Array.isArray(xs)&&xs.length)out.push(...xs);}catch(e){}}
    return out.length?uniq(out):[];
  };
  P.rotation={defaults,ids,ditto,residents,guests,supports,combine,reserved};
})(globalThis.PCC);
