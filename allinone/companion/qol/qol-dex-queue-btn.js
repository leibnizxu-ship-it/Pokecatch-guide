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
  F.cardId=w=>{
    for(const img of w.querySelectorAll('.dc-hero img')){
      const id=img.src.match(/\/assets\/pokemon\/(?:[\w-]+\/)*(\d+)\.(?:png|gif)/)?.[1];if(id)return +id;
    }
    return Number(w.querySelector('.dc-sum b')?.textContent.match(/\d+/)?.[0]);
  };
  F.poll(()=>{
    if(!F.prefs.pageEmbeds||document.hidden)return;
    for(const w of document.querySelectorAll('.dexcard-modal:not(.cmax-modal)')){
      const h=w.querySelector('.dc-sum'),id=F.cardId(w);
      if(!h||!id||h.querySelector('[data-pcg-own]'))continue;
      F.control(h,'+ 加入队列',async b=>{await F.add(F.cardId(w));b.textContent='已加入'});
    }
    const h=document.querySelector('#evt-pick .evt-head,#evt-pick .evt-title,#evt-pick .evt-top');
    if(h&&!h.querySelector('[data-pcg-own]'))F.control(h,'🧪 试练',async b=>{
      if(!await chrome.runtime.sendMessage({type:'PCC21_TRIAL'}))b.textContent='请打开侧栏 → 配队';
    });
  },800);
})(PCC.fusion);
