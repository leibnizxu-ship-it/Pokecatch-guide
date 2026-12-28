/* MAIN world: observe only friend lists already requested by the game. No extra requests. */
(() => {
  'use strict';
  if (window.__PCC_FRIENDS_BRIDGE_INSTALLED__) return;
  window.__PCC_FRIENDS_BRIDGE_INSTALLED__ = true;
  const channel='pcc-friend-lend-v1';
  let snapshot=null, generation=0;
  const emit=()=>window.postMessage({channel,kind:'snapshot',snapshot},location.origin);
  const cleanMon=m=>{
    const out={u:m.u,id:m.id,level:m.level,rank:m.rank,shiny:!!m.shiny,taste:m.taste};
    if(m&&m.sb!=null&&m.sb!==''&&Number.isFinite(Number(m.sb))&&Number(m.sb)>=0)out.sb=Number(m.sb);
    return out;
  };
  const clean=list=>list.filter(f=>f?.status==='accepted'&&typeof f.uid==='string'&&f.uid.trim()).map(f=>({
    uid:f.uid,name:String(f.name||''),status:'accepted',since:f.since,pts:+f.pts||0,fpIn:f.fpIn,
    lend:(Array.isArray(f.lend)?f.lend:[]).filter(m=>m?.u!=null&&String(m.u).trim()&&Number.isInteger(m.id)&&m.id>0).slice(0,3).map(cleanMon)
  }));
  window.addEventListener('message',ev=>{
    // A cache miss must not invalidate a live namespace snapshot. Logout still emits null.
    if(snapshot&&ev.source===window&&ev.origin===location.origin&&ev.data?.channel===channel&&ev.data.kind==='read')
      window.postMessage({channel,kind:'snapshot',snapshot,replay:true},location.origin);
  });
  const original=window.fetch;
  window.fetch=function(...args){
    const result=Reflect.apply(original,this,args);
    let path='';
    try{path=new URL(typeof args[0]==='string'?args[0]:args[0]?.url,location.href).pathname;}catch{}
    if(/\/auth\/v1\/logout$/.test(path)){generation++;snapshot=null;emit();return result;}
    if(!/\/rest\/v1\/rpc\/(?:cloud_load|cloud_save|friends_list|friend_request|friend_respond|friend_remove|friend_gift|friend_gift_open|friends_clear)$/.test(path))return result;
    const ticket=generation;
    result.then(async res=>{
      if(!res.ok)return;
      const data=await res.clone().json();
      if(ticket!==generation)return;
      const list=Array.isArray(data)&&! /cloud_(?:load|save)$/.test(path)?data:Array.isArray(data?.friends)?data.friends:data?.list;
      if(!Array.isArray(list))return;
      // Read after the game's response handler has had an opportunity to load its save.
      setTimeout(()=>{
        if(ticket!==generation)return;
        let raw;
        try{raw=localStorage.getItem('gachamon-save-v1');}catch{return;}
        snapshot={list:clean(list),raw,at:Date.now()};emit();
      },0);
    }).catch(()=>{});
    return result;
  };
  // Invalidate lists on account/session changes without reading or publishing credentials.
  window.addEventListener('storage',ev=>{
    if(ev.key&&/auth-token$/.test(ev.key)){generation++;snapshot=null;emit();}
  });
})();
