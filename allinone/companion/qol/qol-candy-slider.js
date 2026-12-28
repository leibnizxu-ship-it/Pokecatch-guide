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
  let uid;
  document.addEventListener('click',e=>{const x=e.target.closest?.('[data-uid]');if(x)uid=x.dataset.uid},true);
  F.poll(async()=>{
    const w=document.querySelector('.cmax-modal'),sw=w?.querySelector('.cmax-rare');
    if(!F.prefs.pageEmbeds||!sw)return;
    const row=w.querySelector('.pcc-candy'),on=sw.getAttribute('aria-checked')==='true';
    if(row){row.hidden=!on;return}
    if(!on)return;
    const id=F.cardId(w),matches=F.save?.mons?.filter(m=>m.id===id)||[];
    const m=matches.length===1?matches[0]:matches.find(m=>String(m.uid)===uid);
    if(!m)return;
    const r=await F.call('candy',{uid:m.uid});if(!r||!w.isConnected)return;
    const box=document.createElement('div'),slider=document.createElement('input'),label=document.createElement('div');
    box.className='pcc-candy';box.style.cssText='padding:6px;font-size:12px';
    Object.assign(slider,{type:'range',min:r.level,max:r.top,value:r.at});slider.style.width='100%';
    const draw=q=>{label.textContent='省经验预演 · Lv.'+q.at+' 起用神奇糖果 → Lv.'+q.to+' ｜ '+Object.entries(q.use).map(([k,n])=>k+' ×'+n).join('、')+'（仅预览）'};
    slider.onchange=async()=>{const at=+slider.value;try{const q=await F.call('candy',{uid:m.uid,at});if(q&&at===+slider.value)draw(q)}catch{box.remove()}};
    draw(r);box.append(label,slider);sw.after(box);
  },750);
})(PCC.fusion);
