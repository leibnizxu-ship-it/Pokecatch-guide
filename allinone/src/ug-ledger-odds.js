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
((P)=>{
 const F=P.fusion;
 const key=()=> 'pcc.ug21.'+F.account;
 F.ledger=async()=>{const k=key();return (await chrome.storage.local.get(k))[k]||{runs:[],pending:[]}};
 F.inFlight=()=> (F.save?.under?.slots||[]).map(slot=>P.underground.analyzeRun(F.save,slot,P.now())).filter(x=>x.ready).map(x=>{
   const floor=x.done?x.current:x.finalFloor;
   return {id:x.id||x.start+':'+x.bay,day:P.parisDay(x.start),start:x.start,end:x.end,theme:x.themeName,bay:x.bay,floor,from:x.from,
     mons:x.team.map(m=>m.name),sum:P.underground.lootSum(x.loot,floor),shiny:x.shinyFossils.map(f=>f.name)};
 });
 F.poll(async()=>{
   if(!F.account||!F.leader||!F.save?.under)return;
   const k=key(),book=await F.ledger();if(k!==key())return;
   const pending=F.inFlight(),seen=new Set([...pending,...book.runs].map(x=>x.id));
   const runs=[...book.pending.filter(x=>!seen.has(x.id)&&x.end<=P.now()),...book.runs].slice(0,210);
   const next={runs,pending};
   if(JSON.stringify(next)!==JSON.stringify(book))await chrome.storage.local.set({[k]:next});
 },5000);
})(PCC);
