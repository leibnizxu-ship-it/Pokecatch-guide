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
((F)=>{
 let last=0,fired=false;
 async function push(){
   if(!F.prefs.pushAuto||F.prefs.pushOwner!==F.account||!F.leader||document.hidden||F.intercept||Date.now()-last<1500||F.rerolling?.())return;
   const el=document.querySelector('#screen-casino.active .cs-ubox canvas:not(.cs-u3d)');
   if(!el?.getClientRects().length||document.querySelector('.modal,dialog[open]'))return;
   const t=F.probe(true).table;
   if(!t?.locked||!t.go||!Number.isFinite(t.coins)||t.coins<F.prefs.casinoReserveCoins||fired)return;
   await F.exclusive('pusher',async check=>{
     const r=el.getBoundingClientRect();check();
     const table=F.probe(true).table;
     if(!F.prefs.pushAuto||F.prefs.pushOwner!==F.account||!table?.locked||!table.go||!Number.isFinite(table.coins)||!(table.coins>=F.prefs.casinoReserveCoins))return;
     const before=table.gauge;
     last=Date.now();fired=true;
     for(const type of ['pointerdown','pointerup'])el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,composed:true,button:0,buttons:type==='pointerdown'?1:0,pointerType:'mouse',isPrimary:true,pointerId:1,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
     await new Promise(resolve=>setTimeout(resolve,1350));
     check();
     if(!F.prefs.pushAuto||F.prefs.pushOwner!==F.account)return;
     if(before===F.probe(true).table?.gauge){await F.update({pushAuto:false});F.note='投币回执不明，已停止'}
   }).finally(()=>{fired=false});
 }
 // The 130ms aim window is only needed while automatic coin drops are enabled.
 let stop;
 function configure(prefs){
   if(prefs.pushAuto&&!stop)stop=F.poll(push,130,true);
   if(!prefs.pushAuto&&stop){stop();stop=null}
 }
 F.Q.onPrefsChange(configure);
 F.Q.ready().then(configure);
})(PCC.fusion);
