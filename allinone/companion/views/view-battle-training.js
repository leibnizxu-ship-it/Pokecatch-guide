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
(({mount,api,card,details,button,row,select,name,pc,el,raids,$,message,item,chapter})=>{
  const types={gym:'道馆',league:'联盟',zone:'据点',elite:'精英',mch:'章节 Mega',mraid:'传说 Mega',roam:'漫游',raid:'团战',bloc:'方块首领',candy:'糖果塔',wbz:'世界首领'};
  const score=s=>s?.n?s.wins+'/'+s.n+' 胜 · '+pc(s.wins/s.n)+(s.floor?' · '+s.floor.toFixed(1)+' 层':''):s?.dmg!=null?'伤害 '+s.dmg+(s.step?' · 第 '+s.step+' 步':''):'';
  async function fights(p,trial){
    const r=await api('fights'),c=trial?card(p,'自定义试练'):raids(p,r);
    const options=r.list.filter(x=>!trial||['gym','zone','elite','league','mch','mraid','roam','wbz'].includes(x.kind));
    if(!options.length){row(c,'暂无可用挑战');return}
    const f=select(c,options.map(x=>[x.key,(types[x.kind]||x.kind)+' · '+(x.kind==='gym'?chapter(x.ch):(x.label||(x.id?name(x.id):x.key)))]));
    const output=el(p,'div');
    if(!trial){
      button(c,'求解',async()=>{
        output.replaceChildren();const {out,names}=await api('solve',{key:f.value});if(!out)throw Error('没有可用队伍');
        for(const [label,x] of [['推荐',out.best],['当前',out.now]]){
          if(!x)continue;const box=card(output,label+' · '+score(x));
          row(box,(x.uids||x.team||[]).map(u=>name(names[u.uid||u]||u.id)).join('、')||'未找到合适成员');
          if(x.ban?.bans){
            row(box,'调整后 '+score(x.ban));
            for(const [uid,b] of Object.entries(x.ban.bans))row(box,name(names[uid])+' · 禁 '+b.cut.join('、'));
          }
          if(x.allies?.length)row(box,'助战 '+x.allies.length+' 名');
        }
        if(out.trained){
          const c=card(output,'开荒道馆 · Lv.'+out.cap+' · '+score(out.trained));
          row(c,out.trained.mons.map(m=>name(m.id)).join('、'));
          for(const x of out.catches||[])row(c,'推荐捕获 '+name(x.id)+' · '+x.how.k+' · '+score(x));
          for(const g of out.gifts||[])row(c,'赠送选择 '+(g.best?name(g.best):g.near.map(name).join(' / ')));
        }
        if(!output.children.length)row(output,'本场返回专用模式结果，详见原版配队。');
      },'fact');
      button(c,'对战塔全盒禁招',async()=>{
        output.replaceChildren();const bans=await api('tower');
        if(!bans)row(output,'暂无建议，或尚未开放对战塔');
        for(const [uid,x] of Object.entries(bans||{}))row(output,name(r.box.find(m=>m.uid===uid)?.id)+' · 禁 '+x.cut.join('、')+' ｜ 留 '+x.keep.join('、'));
      });return;
    }
    row(c,'输入物种编号，可试练未拥有的成员。等级留空时使用已有个体，未拥有按 1 级。');
    const team=el(c,'input');team.placeholder='例如 3,6,9';team.value=r.box.slice(0,6).map(x=>x.id).join(',');
    const level=el(c,'input');Object.assign(level,{type:'number',min:1,max:100,placeholder:'等级'});
    const runs=select(c,[20,100,500].map(n=>[n,n+' 局']),100);
    async function run(op){
      const ids=team.value.split(/[\s,，、]+/).map(Number).filter(Boolean);
      if(!ids.length||ids.some(id=>!PCC_DATA.species[id]))throw Error('请检查物种编号');
      output.replaceChildren();const r=await api(op,{ids,key:f.value,level:+level.value||null,runs:+runs.value});
      const box=card(output,score(r.score));
      r.team.forEach((m,i)=>row(box,name(m.id)+' Lv.'+m.level+(r.tally?' · 输出 '+pc(r.tally[i].share)+' · 命中 '+pc(r.tally[i].hit):'')));
      if(!r.tally)row(box,'该场次没有逐只伤害统计。','fmuted');
      const x=r.best;if(op==='train'&&!x)row(box,r.score.wins/r.score.n>=.8?'当前已达到 80%':'单只升至满级仍未找到达标方案');
      if(!x)return;
      row(box,'建议 '+name(x.id)+' → Lv.'+x.level+' ｜ '+x.cost+' XP ｜ '+score(x),'fgold');
      for(const [op,t] of [['up','＋ 推入 Auto-Up'],['bp','→ 宝可方块省 BP']])button(box,t,async b=>{b.textContent=await api(op,{id:x.id,goal:x.level})+' · 已处理'});
    }
    button(c,'试练',()=>run('trial'),'fact');button(c,'找最值得练的 · 80%',()=>run('train'));
  }
  const show=mount('autolineup',['自动选队与禁招','全模式与重抽','自定义试练'],[null,p=>fights(p,false),p=>fights(p,true)]);
  async function jump({pccTrialNav:x}){
    if(!x||Date.now()-x.at>8000||x.windowId!==(await chrome.windows.getCurrent()).id)return;
    $('#tab-btn-autolineup').click();show(2);chrome.storage.local.remove('pccTrialNav');
  }
  if(globalThis.chrome?.storage){
    chrome.storage.local.get('pccTrialNav').then(jump);
    chrome.storage.onChanged.addListener(c=>{if(c.pccTrialNav?.newValue)jump({pccTrialNav:c.pccTrialNav.newValue})});
  }
  function fold(id,title,load){
    const root=el($('#panel-'+id),'div',null,'f21');root.parentNode.prepend(root);
    const d=details(root,title),body=el(d,'div');
    d.ontoggle=async()=>{if(!d.open)return;body.replaceChildren();try{await load(body)}catch(e){message(body,e.message)}};
  }
  fold('tools','游戏城 · 投币、弹珠与单档预测',async p=>{
    const {prefs:q}=await api('info');
    button(p,q.pushAuto?'关闭自动投币':'开启物理导向自动投币',async b=>{
      const x=await api('info');await api('config',{pushAuto:!x.prefs.pushAuto});b.textContent=x.prefs.pushAuto?'开启物理导向自动投币':'关闭自动投币';
    });
    const r=await api('casino');
    row(p,'推币机 · '+(r.table?.locked?'已锁定':'等待物理重锁')+' ｜ 弹珠台与推币机按当前存档预演');
    for(const x of r.table?.items||[])row(p,x.id+' · '+({win:'将落入奖励区',lose:'将落空'}[x.state]||'仍在移动'));
    for(const [title,a] of [['推币机 · 近期',r.push?.next],['推币机 · 300 次内大奖',r.push?.top],['弹珠台 · 30 格',r.pachi?.next],['弹珠台 · 400 颗内大奖',r.pachi?.top]]){
      const c=details(p,title);for(const x of a||[])row(c,'+'+x.at+' · '+(item(x.id)||x.type||'—'),x.top?'fgold':'');
    }
    const c=card(p,'老虎机 · 单档参考');
    row(c,'自动策略沿用原版跨档正期望。'+(r.best?'单档建议 ×'+r.best.m+' · '+r.best.k+' 局':''));
    for(const s of r.slots)row(c,'×'+s.m+' ｜ 777 距 '+(s.seven?.at||'—')+' 次');
  });
  fold('megas','待使用超级石顾问',async p=>{
    const a=await api('stones');if(!a.length)row(p,'暂无可用或待领取的超级石');
    for(const x of a)row(p,name(x.mega)+' · '+x.key+(x.normal?' 普通':'')+(x.shiny?' ✦':'')+(x.wait!=null?' 待拾取':'')+(Number.isFinite(x.wins)?' · 预计 '+x.wins.toFixed(1)+' 胜':''));
  });
})(FusionUI);
