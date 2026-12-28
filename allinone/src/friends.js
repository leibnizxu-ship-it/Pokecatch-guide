/* Friend snapshots stay in memory; only the simulation copy receives the sidecar. */
((P)=>{
  'use strict';
  const channel='pcc-friend-lend-v1',identity=s=>JSON.stringify([s?.trainer?.id,s?.trainer?.since]);
  const empty=[];
  let snapshot=null,revision=0,cache=null,receivedAt=0,responses=0;
  const readers=new Set();
  const connected=()=>{try{return !!localStorage.getItem('pokecatch-cloud-user');}catch{return false;}};
  const list=s=>{
    if(!connected()){if(snapshot){snapshot=null;revision++;}return empty;}
    return snapshot&&snapshot.owner===identity(s)?snapshot.list:empty;
  };
  window.addEventListener('message',ev=>{
    if(ev.source!==window||ev.origin!==location.origin||ev.data?.channel!==channel||ev.data.kind!=='snapshot')return;
    const v=ev.data.snapshot;
    if(v===null){snapshot=null;receivedAt=0;revision++;P.ui?.invalidate?.();return;}
    if(!v||!Array.isArray(v.list)||typeof v.raw!=='string')return;
    const owner=P.save.parse(v.raw);
    if(!owner?.trainer)return;
    if(ev.data.replay&&snapshot&&v.at<=receivedAt){
      for(const ready of readers)ready();
      return;
    }
    const next={owner:identity(owner),list:v.list.filter(f=>f?.status==='accepted'&&typeof f.uid==='string'&&f.uid.trim()&&Array.isArray(f.lend))};
    receivedAt=Number.isFinite(v.at)?v.at:Date.now();
    if(!ev.data.replay&&!ev.data.live)responses++;
    if(JSON.stringify(next)!==JSON.stringify(snapshot)){
      snapshot=next;revision++;
      P.ui?.invalidate?.();P.ui?.scheduleRender?.(100);
    }
    for(const ready of readers)ready();
  });
  const validSb=m=>m&&m.sb!=null&&m.sb!==''&&Number.isFinite(Number(m.sb))&&Number(m.sb)>=0?Math.min(20,Number(m.sb)):null;
  function offers(s){
    const source=list(s);
    if(cache?.source===source)return cache.items;
    const out=[],seen=new Set();
    for(const f of source)for(const m of f.lend||[]){
      if(m?.u==null||!String(m.u).trim()||!P.dex.has(m.id)||P.dex.isLegend(m.id))continue;
      const uid='f:'+f.uid+':'+m.u;
      if(seen.has(uid))continue;
      seen.add(uid);
      const sb=m.shiny?validSb(m):null;
      out.push({uid,id:m.id,level:Math.max(1,Math.min(100,m.level|0)),
        rank:m.rank>=1&&m.rank<=5?m.rank|0:0,shiny:!!m.shiny,...(sb!=null?{sb}:{}),taste:m.taste,
        lent:{from:f.uid,name:f.name||'',u:m.u}});
    }
    cache={source,items:out};return out;
  }
  function reason(s,m){
    if(!m?.lent)return '';
    if(!offers(s).some(x=>x.uid===m.uid))return '好友已撤下助战';
    const w=P.world(s),base=P.dex.baseOf(m.id);
    const reg=w.regionOfDex(base);
    // Engine/game performs the authoritative check (including alternate forms).
    if(!w.regionDone('sinnoh'))return '需通关神奥联盟';
    if(!reg||!w.regionDone(reg))return '需通关助战所属地区联盟';
    const today=P.parisDay(P.now());
    if(s.fl?.day===today&&Object.keys(s.fl.used||{}).filter(uid=>s.fl.used[uid]&&uid.startsWith('f:'+m.lent.from+':')).length >= 3)return '该好友今日已借满 3 只';
    if(s.fl?.day===today&&s.fl.used?.[m.uid])return '今日已使用';
    if(P.underground.quota(s,P.now()).used[m.uid])return '今日已派遣';
    if((s.under?.slots||[]).some(x=>x?.team?.includes(m.uid)||x?.mons?.some(v=>v?.uid===m.uid)))return '探险中';
    return '';
  }
  const map=s=>new Map([...(s?.mons||[]),...offers(s)].map(m=>[String(m.uid),m]));
  const loaded=s=>connected()&&!!snapshot&&snapshot.owner===identity(s);
  function requestFriends(){
    if(typeof document!=='undefined')document.dispatchEvent(new CustomEvent('pcc:friends-read'));
    window.postMessage({channel,kind:'read'},location.origin);
  }
  async function refresh(checkPlanning,opts){
    if(!connected())throw Error('请先登录游戏账号。');
    const owner=identity(P.save.read());
    const guard=()=>{
      if(checkPlanning)checkPlanning();
      else if(P.pilot?.state?.active)throw Error('请先暂停自动化，再刷新好友助战。');
      if(!connected()||identity(P.save.read())!==owner)throw Error('游戏账号已变化，请重试。');
    };
    guard();
    const fresh=()=>loaded(P.save.read())&&Date.now()-receivedAt<300000;
    // postMessage is asynchronous. Let the live read supersede even a still-fresh cache
    // before engine.sync() copies the current offers into the simulation.
    let timer,ready;
    try{
      await new Promise(resolve=>{
        ready=()=>{if(fresh())resolve();};
        readers.add(ready);
        timer=setTimeout(resolve,350);
        requestFriends();
      });
    }finally{
      readers.delete(ready);
      clearTimeout(timer);
    }
    guard();
    if(!opts?.force&&fresh())return;
    const steps=P.pilotSteps,outside=steps.getScreen();
    let deadline=Date.now()+6000;
    const check=()=>{
      guard();
      if(steps.modal()||document.querySelector('#evt-pick.open'))throw Error('请先关闭游戏弹窗或编队窗口。');
      if(Date.now()>=deadline)throw Error('刷新好友列表超时。');
    };
    check();
    const actions=steps.actions(check,()=>{}),before=responses;
    const updated=()=>responses!==before&&loaded(P.save.read());
    const button=()=>steps.select('#screen-friends.active [data-fr-refresh]');
    try{
      await actions.screen('friends');
      // The game may already request the list as it opens the Friends screen.
      await actions.wait(()=>updated()||button(),'游戏好友页暂时没有可用的刷新按钮。',deadline-Date.now());
      if(!updated()){
        await actions.click(button(),'刷新游戏好友列表',{refind:button});
        await actions.wait(updated,'没有收到新的好友列表，请检查游戏内好友页。',deadline-Date.now());
      }
    }finally{
      deadline=Infinity;
      if(outside&&outside!=='friends'&&steps.getScreen()==='friends'&&
        steps.select('[data-screen="'+CSS.escape(outside)+'"]')){
        try{await actions.screen(outside);}catch{/* Keep the result if navigation fails. */}
      }
    }
  }
  P.friends={list,offers,reason,map,get revision(){if(!connected()&&snapshot){snapshot=null;revision++;}return revision;},
    stamp:s=>JSON.stringify([list(s),s?.fl?.day,s?.fl?.used,s?.fl?.fp]),
    loaded,refresh,
    simulationSave:raw=>{const s=P.save.parse(raw);return JSON.stringify({...s,_pccFriends:list(s).map(f=>({
      ...f,lend:(Array.isArray(f.lend)?f.lend:[]).map(m=>{
        if(!m||typeof m!=='object')return m;
        const sb=validSb(m);
        const {sb:_drop,...rest}=m;
        return sb!=null?{...rest,sb}:rest;
      })
    }))});}};
  requestFriends();
})(globalThis.PCC);
