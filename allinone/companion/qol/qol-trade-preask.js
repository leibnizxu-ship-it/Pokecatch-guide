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
  const fmt=x=>Math.round(1000*x)/10+'%',range=x=>fmt(x.min)+(x.max!==x.min?'–'+fmt(x.max):'');
  F.poll(async()=>{
    const d=document.querySelector('.ot-dlg'),dem=d?.querySelector('.dc-facts .ot-dem:not(.d0)'),give=d?.querySelector('.ot-box.give'),lv=give?.querySelector('.ot-lv'),row=d?.querySelector('.pcc-ask');
    if(!F.prefs.pageEmbeds||!dem||!give?.querySelector(':scope > .shiny-ico')){row?.remove();return}
    const a={id:+give.querySelector('img[data-id]')?.dataset.id,level:+lv?.textContent.match(/(\d+)\D*$/)?.[1],rank:Math.max(0,['','I','II','III','IV','V'].indexOf(lv?.querySelector('b')?.textContent)),want:+d.querySelector('.ot-box.get img[data-id]')?.dataset.id,demand:+dem.className.match(/\bd(\d)\b/)?.[1]};
    const stamp=JSON.stringify([a,Math.floor(Date.now()/60000)]);
    if(row?.dataset.key===stamp)return;
    row?.remove();if(!a.want||!a.id)return;
    const x=document.createElement('div');x.className='dc-fact pcc-ask';x.dataset.key=stamp;dem.closest('.dc-facts').append(x);
    const r=await F.call('ask',a);if(!r)return;
    x.textContent='接受率 '+range(r.now)+' ｜ 24h 最佳 '+new Date(r.best.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' · '+range(r.best);
  });
})(PCC.fusion);
