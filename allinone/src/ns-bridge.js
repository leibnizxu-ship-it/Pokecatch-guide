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
      }
    }catch{}
    return o;
  }});
  const hook=Object.freeze;
  addEventListener('load',()=>{if(Object.freeze===hook)Object.freeze=freeze},{once:true});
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
