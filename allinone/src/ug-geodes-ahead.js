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
 F.ugPreview=async a=>({...await F.call('ug',a),runs:F.inFlight()});
 let stamp='';
 F.poll(async()=>{
   const host=document.querySelector('#pcg-embed-ug')?.shadowRoot;
   if(!P.engine.canPreview||!host||!F.account||document.hidden||!F.prefs.pageEmbeds||!document.querySelector('#screen-underground.active, #ug-root'))return;
   const from=+document.querySelector('#ug-root [data-ug-from]')?.value||1;
   const k=[F.account,from,JSON.stringify(F.save.eventTeams),F.save.under?.n,Math.floor(Date.now()/45000)].join('|');
   if(stamp!==k||!F.ug){F.ug=await F.ugPreview({from});stamp=k}
   const r=F.ug;
   let row=host.querySelector('#pcc-ug-tips');
   if(!row){row=document.createElement('div');row.id='pcc-ug-tips';row.style.cssText='padding:6px 8px;font-size:12px';host.prepend(row)}
   const rare=r.runs.filter(x=>x.sum.geodes.slice(3).some(Boolean));
   row.style.color=rare.length?'#e2a727':'inherit';
   row.textContent=['化石✦ '+(r.fossil?.groups?.map(g=>g.regs.join('/')+' '+g.k).join(' · ')||'—'),
     ...rare.map(x=>'★ '+(x.bay+1)+'号在途高阶晶洞'),...r.next.map(x=>(x.bay+1)+'号手选预演 '+x.floors+'F')].join(' ｜ ');
 },2400);
})(PCC);
