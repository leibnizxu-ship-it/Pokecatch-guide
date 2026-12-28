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
(({mount,api,card,details,button,row,select,name,pc,time,el,region,item})=>{
  const themes=Object.fromEntries(PCC_DATA.under.themes.map(t=>[t.key,t.name]));
  const themeName=k=>themes[k]||({'#new':'新主题','#go':'本次主题'})[k]||(k&&!String(k).startsWith('#')?k:'未定主题');
  const fossil=(c,f)=>row(c,'化石距异色 · '+(f?.groups?.map(x=>x.regs.map(region).join('/')+' '+x.k+' 枚').join(' ｜ ')||'未取得数据'));
  async function live(p,refresh){
    const c=details(p,'主题概率与发车排程');
    const [r,{prefs:q}]=await Promise.all([api('ug'),api('info')]);
    const rare=r.runs.filter(x=>x.sum.geodes.slice(3).some(Boolean));
    for(const x of rare)row(p,'★ '+(x.bay+1)+' 号 · '+x.theme+' · 传说 '+x.sum.geodes[3]+' / 至尊 '+x.sum.geodes[4],'fgold');
    const alg=select(c,[['original','原版 · 好友双轨'],['tools','工具箱 · 多栏位预演']],q.ugAlgorithm);
    const cadence=select(c,[['','沿用原节奏'],['free','自由发车'],['smart','智能发车'],['together','同时发车']],q.ugCadence);
    const output=el(c,'div');
    button(c,'应用并查看',async()=>{
      await api('config',{ugAlgorithm:alg.value,ugCadence:cadence.value});
      output.replaceChildren();
      row(output,'正在计算，可切换页面…');
      const plan=await api(alg.value==='tools'?'dayPlan':'originalPlan');output.replaceChildren();
      if(!plan?.steps?.length)row(output,'暂无可派遣队伍');
      for(const s of plan?.steps||[])row(output,(s.bay+1)+' 号 · '+themeName(s.th)+' · '+s.start+'F 起'+(s.floors!=null?' · 推进 '+s.floors+' 层':'')+' ｜ '+(Array.isArray(s.mons)&&s.mons.length?s.mons.map(m=>name(m.id)).join('、'):'暂无队伍'));
      row(output,'预演不自动派遣。需要上阵时使用原版规划卡。','fmuted');
    });
    fossil(c,r.fossil);
    for(const x of r.next)row(c,(x.bay+1)+' 号手选 · '+x.floors+' 层');
    r.odds.forEach((a,i)=>row(c,'第 '+(i+1)+' 趟 · '+a.map(([k,v])=>themeName(k)+' '+pc(v)).join(' / ')));
  }
  async function geodes(p){
    const c=card(p,'晶洞开箱 · 含至尊保底'),n=select(c,[8,30,100,300].map(x=>[x,x+' 颗'])),from=select(c,[[1,'1F 起']]);
    const out=el(p,'div');
    async function show(){
      const r=await api('geodes',{count:+n.value,from:+from.value,to:300});out.replaceChildren();
      if(from.length===1)for(const x of r.starts)if(x>1)el(from,'option',x+'F 起').value=x;
      fossil(out,r.fossil);
      const a=card(out,'未来趟次 · 传说 / 至尊楼层');
      for(const v of r.ahead)row(a,'#'+v.n+' · '+(v.at?.[3]?.join('、')||'—')+' / '+(v.at?.[4]?.join('、')||'—'),v.at?.[4]?.length?'fgold':'');
      for(const [i,t] of r.tiers.entries()){
        const grid=el(card(out,PCC_DATA.geodeNames[i]),'div',null,'fgrid');
        t.forEach((x,j)=>{const v=el(grid,'span',(j+1)+' · '+((x.stone?(x.stone.shiny?'✦ ':'')+x.stone.key:x.key)),x.stone?'fgold':'');v.title=x.key});
      }
    }
    button(c,'计算',show);await show();
  }
  async function ledger(p){
    const {runs,pending}=await api('ledger');
    row(p,'巴黎日 · 在途 '+pending.length+' 趟。仅统计启用后观察到的完成记录，奖励为结算前估算。','fmuted');
    for(const day of new Set(runs.map(x=>x.day))){
      const a=runs.filter(x=>x.day===day),c=details(p,day+' · ＋'+a.length+' 趟 · 金币 '+a.reduce((s,x)=>s+x.sum.money,0));
      for(const x of a){
        const s=x.sum;row(c,time(x.start)+' · '+x.theme+' '+x.from+'F 起 · '+x.floor+' 层 ｜ '+x.mons.join('、'));
        row(c,'金币 '+s.money+' · 碎片 '+s.shards+' · 晶洞 '+s.geodes.join('/')+' · 石板 '+s.plates.length+' · 化石 '+s.fossils.length+' · ✦ '+x.shiny.join('、'));
        row(c,Object.entries(s.items).map(([k,v])=>item(k)+' ×'+v).join(' ｜ '));
      }
    }
    if(!runs.length)row(p,'暂无完成记录。原版七日复盘在「实况与规划」。');
  }
  mount('underground',['实况与规划','晶洞与开箱','挖矿记录'],[live,geodes,ledger]);
})(FusionUI);
