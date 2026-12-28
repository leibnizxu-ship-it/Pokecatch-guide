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
(() => {
  'use strict';
  let ns,physics;
  const freeze=Object.freeze;
  Object.freeze=new Proxy(freeze,{apply(target,receiver,args){
    const o=Reflect.apply(target,receiver,args);
    try{
      if(!ns&&o&&typeof o==='object'&&'Game' in o&&'STORY' in o&&'Adventure' in o&&'WEATHER' in o){
        ns=o;
        if(Object.freeze===hook)Object.freeze=freeze;
        setTimeout(readFriends,0);
      }
    }catch{}
    return o;
  }});
  const hook=Object.freeze;
  addEventListener('load',()=>{if(Object.freeze===hook)Object.freeze=freeze},{once:true});
  // Copy only the fields used by the loan simulator, never the live Cloud/user objects.
  function readFriends(){
    if(!ns)return;
    try{
      const raw=localStorage.getItem('gachamon-save-v1');
      if(!raw)return;
      const friends=new Map();
      const add=(f,m,u)=>{
        if(!m||!(typeof u==='string'||Number.isInteger(u))||!String(u).trim()||!Number.isInteger(m.id)||m.id<=0||
           f.lend.length>=3||f.lend.some(x=>String(x.u)===String(u)))return;
        const mon={u,id:m.id,level:+m.level||1,rank:+m.rank||0,shiny:!!m.shiny};
        if(m.taste&&typeof m.taste==='object'){
          const stats=['atk','def','spa','spd','spe'],up=m.taste.up||m.taste;
          const values=Object.fromEntries(stats.filter(k=>Number.isFinite(up[k])).map(k=>[k,up[k]]));
          mon.taste=m.taste.up?{up:values}:values;
          if(stats.includes(m.taste.h))mon.taste.h=m.taste.h;
        }
        if(m.sb!=null&&m.sb!==''&&Number.isFinite(+m.sb)&&+m.sb>=0)mon.sb=+m.sb;
        f.lend.push(mon);
      };
      for(const source of [ns.Cloud?.friends,ns.Friends]){
        const list=[source,source?.accepted,source?.list,source?.friends].find(v=>Array.isArray(v)&&v.length);
        if(!list)continue;
        for(const f of list){
          if(!f||typeof f.uid!=='string'||!f.uid.trim()||
             !(f.status==='accepted'||(list===source.accepted&&f.status==null)))continue;
          const row={uid:f.uid,name:String(f.name||''),status:'accepted',pts:+f.pts||0,
            since:+f.since||0,fpIn:Array.isArray(f.fpIn)?f.fpIn.slice(0,2).map(Number):+f.fpIn||0,lend:[]};
          if(Array.isArray(f.lend))for(const m of f.lend)add(row,m,m?.u);
          friends.set(f.uid,row);
        }
        if(friends.size)break;
      }
      if(!friends.size){
        for(const m of ns.FriendLend?.offers?.()||[]){
          const lent=m?.lent,uid=lent?.from;
          if(typeof uid!=='string'||!uid.trim())continue;
          const prefix='f:'+uid+':';
          const u=lent.u??m.u??(typeof m.uid==='string'&&m.uid.startsWith(prefix)?m.uid.slice(prefix.length):m.uid);
          const row=friends.get(uid)||{uid,name:String(lent.name||''),status:'accepted',pts:+lent.pts||0,lend:[]};
          add(row,m,u);
          if(row.lend.length)friends.set(uid,row);
        }
      }
      // An uninitialized namespace is not evidence that an existing list was withdrawn.
      if(friends.size)window.postMessage({channel:'pcc-friend-lend-v1',kind:'snapshot',live:true,
        snapshot:{list:[...friends.values()],raw,at:Date.now()}},location.origin);
    }catch{/* The namespace or save may still be initializing. */}
  }
  document.addEventListener('pcc:friends-read',readFriends);
  // Only selected scalar data crosses worlds. No incoming event can execute game commands.
  document.addEventListener('pcc:probe',event=>{
    try{
      const d=ns?.DayFile?.file;
      const detail=JSON.stringify({ready:!!ns,lost:!!ns?.TabLock?.lost,build:String(window.BUILD||'').slice(0,32),
        daily:d?.raids?.seed?{day:d.day,seed:d.raids.seed}:null,server:!!(ns&&!ns.CONFIG?.SOLO&&ns.Cloud?.user),
        table:event.detail==='push'?physics?.()||null:null});
      document.dispatchEvent(new CustomEvent('pcc:status',{detail}));
    }catch{}
  });
  // The optional fast path is invoked from the extension worker via chrome.scripting.
  const travelDescriptor=Object.getOwnPropertyDescriptor(window,'__pccTravel21');
  if(travelDescriptor?.configurable!==false)Object.defineProperty(window,'__pccTravel21',{configurable:false,value(ch,restart,expected){
    const adv=ns?.Game?.S?.adv;
    if(!adv||ns.TabLock?.lost||!Number.isInteger(ch)||ch<0||!(ch<=adv.unlocked)||adv.chapter!==expected||
       adv.paused||adv.pending||adv.zone||adv.tower||adv.league||adv.event||document.hidden)return false;
    if(restart?ch!==expected:ch===expected)return false;
    const node=adv.node,nodes=adv.nodes,battle=adv.battle;
    const screen=ns.Screens?.adventure;
    if(ns.App?.current==='adventure'&&screen){
      const fn=restart?screen.restartChapter:screen.goChapter;
      if(typeof fn!=='function')return false;
      fn.call(screen,ch);
    }else{
      if(restart||typeof ns.Adventure?.setChapter!=='function')return false;
      ns.Adventure.setChapter(ch);
    }
    const after=ns.Game.S?.adv;
    return after?.chapter===ch&&(!restart||after.node!==node||after.nodes!==nodes||after.battle!==battle);
  }});
  addEventListener('pcc:physics-ready',()=>{
    if(typeof window.__pccPhysics21==='function')physics=window.__pccPhysics21(()=>ns);
  },{once:true});
})();
