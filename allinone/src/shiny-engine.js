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
 const F=P.fusion, Q=F.Q;
 const buffKey=s=>{
   const now=P.now(),side=s?.link?.side,stash=s?.link?.stash?.buffs;
   const legacyAway=!stash&&side==='to';
   const entries=Object.entries(s?.buffs||{}).map(([family,b])=>
     [family,b?.key,b?.side,b?.until,b?.until>now&&!(legacyAway&&b.side==='from')]);
   return JSON.stringify([side,s?.link?.to,entries]);
 };
 const key=()=>{
   const s=F.save;
   return [F.account,s?.adv?.chapter,s?.wildN,s?.adv?.node,buffKey(s),
     F.ids.join(','),F.prefs.huntMode,F.prefs.shinyAuto,F.prefs.autoPruneShiny!==false].join('|');
 };
 let cache,stamp,requested=0;
 F.predict=async(op='road',args={})=>{
   const k=key(),standard=Object.keys(args).length===0;
   if(standard&&op==='land'&&stamp===k&&Date.now()-requested<2800&&cache)return cache;
   const r=await F.call(op,{ids:F.ids,mode:F.prefs.huntMode,shinyAuto:F.prefs.shinyAuto,
     autoPruneShiny:F.prefs.autoPruneShiny!==false,...args});
   // Manual sequence lookups belong only to their caller, never to the live overlay.
   if(standard&&k===key()&&['land','road'].includes(op)){
     stamp=k;cache=op==='road'?r.plan:r;requested=Date.now();
     if(op==='road')F.road=r;
   }
   return r;
 };
 F.add=async id=>{
   if(!F.account||!P.dex.has(+id))throw Error('尚未同步');
   if(!F.ids.includes(+id)&&F.ids.length>=100)throw Error('队列最多 100 个目标');
   await F.update({huntIds:[...new Set([...F.ids,+id])].slice(0,100),huntOwner:F.account,
     ...(F.account!==F.prefs.huntOwner?{shinyAuto:false,huntMode:'pilot'}:{})});
 };
 let titleKey='',base,refresh=0,roadKey,mini,miniKey,miniRefresh=0;
 F.poll(async()=>{
   if(!P.engine.canPreview||!F.prefs.pageEmbeds||!F.account||document.hidden){document.querySelector('#pcc-forecast-title')?.remove();titleKey='';return}
   const s=F.save,host=document.querySelector('#pcg-embed-adventure')?.shadowRoot;
   const title=document.body.classList.contains('titled');
   if(title){
     const box=document.querySelector('#pcc-forecast-title');
     if(!F.prefs.titleForecast||F.rerolling?.()){box?.remove();titleKey='';return}
     const root=document.querySelector('.ti-logo, .title-fx, #title, .title-panel');if(!root)return;
     const k=[F.account,s.lastTick,Math.floor(Date.now()/60000)].join('.');
     if(k===titleKey)return;
     const r=await F.call('offline',{last:s.lastTick});
     if(document.hidden||F.rerolling?.()||!document.body.classList.contains('titled'))return;
     titleKey=k;
     const row=box||document.createElement('div');row.id='pcc-forecast-title';row.style.cssText='font:13px sans-serif;background:#103136eb;color:white;padding:8px;border-radius:8px;pointer-events:none';
     row.textContent='✦ 离线观星 · '+(!r?'当前没有可预测挑战':r.shut?'当前遭遇已锁定':(r.out?.skies||[]).map(x=>Math.round(x.p*100)+'% '+(x.end==='tie'?'同速分叉，结果不确定':x.end||'未结束')+' · '+x.steps+' 步').join(' / '));
     if(!box){
       row.style.cssText+=';position:absolute;bottom:8%;left:5%;right:5%;text-align:center;z-index:5';
       (document.querySelector('.title-fx')||root).append(row);
     }return;
   }
   document.querySelector('#pcc-forecast-title')?.remove();titleKey='';
   if(!host||!document.querySelector('#screen-adventure.active'))return;
   const ch=s.adv?.chapter;
   if(base?.account!==F.account||base.ch!==ch)base={account:F.account,ch,b:s.stats?.battles||0,m:s.money||0};
   let details=host.querySelector('#pcc-road');
   if(!details){
     details=document.createElement('details');details.id='pcc-road';details.style.cssText='padding:7px;font-size:12px';
     details.innerHTML='<summary>✦ 下一闪与本章收益</summary><div></div>';host.append(details);
     F.control(details,'卡闪',async b=>{
       if(!F.ids.length){b.textContent='请先在异色页选择目标';return}
       await F.update({shinyAuto:!F.prefs.shinyAuto});
     });
   }
   details.querySelector('button').textContent=F.prefs.shinyAuto?'关闭卡闪':'开启卡闪';
   const map=F.prefs.minimap&&document.querySelector('#pkc-minimap-host');
   const full=details.open||F.ids.length||F.prefs.shinyAuto;
   if(!full&&!map)return;
   if(F.rerolling?.()||F.pending||F.Q.isPilotBusy())return;
   let r;
   if(full){
     const k=key();
     if(k!==roadKey||refresh<Date.now()||!F.road){
       await F.predict();
       if(k!==key())return;
       roadKey=k;refresh=Date.now()+12000;
     }
     r=F.road;if(document.hidden||!r)return;
     details.querySelector('div').textContent='下一闪 #'+(r.n??'—')+' · '+r.options.slice(0,5).map(x=>P.dex.name(x.id)).join('、')+' ｜ '+((s.stats?.battles||0)-base.b)+' 场 · 金币 '+(s.money-base.m)+' ｜ 后续 '+r.preview.map(x=>P.data.chapterNames[x?.ch]||x?.chapter).join(' / ');
   }else{
     const k=key();
     if(k!==miniKey||miniRefresh<Date.now()){
       const result=await F.call('minimap');
       if(document.hidden||k!==key())return;
       mini=result;miniKey=k;miniRefresh=Date.now()+12000;
     }
     r=mini;
   }
   if(!map)return;
   (map?.shadowRoot||map)?.querySelectorAll('.mm-node').forEach(node=>{
     const i=+node.dataset.num-1;
     node.style.outline=r.plan?.hits[i]?.length?'2px solid #f3bf49':'';
     node.style.borderRight=i===r.plan?.after?'3px solid #20b875':'';
     const star=node.querySelector('.pcc-star');
     if(i!==r.step?.i)star?.remove();else if(!star){const el=document.createElement('b');el.className='pcc-star';el.textContent='✦';el.style.color='#f0b428';node.append(el)}
   });
 },2000);
 const info=()=>({account:F.account,ids:F.ids,note:F.note,prefs:{...F.prefs,pushAuto:F.prefs.pushAuto&&F.prefs.pushOwner===F.account},leader:F.leader,engine:P.engine.status,
   build:F.probe().build||P.engine.info?.bundle,version:chrome.runtime.getManifest().version});
 async function handle(m){
   const a=m.args||{};
   if(m.op==='info')return info();
   if(m.op==='add'){await F.add(a.id);return true}
   if(m.op==='ledger')return F.ledger();
   if(m.op==='config'){
     const patch={};for(const k of ['shinyAuto','autoPruneShiny','huntMode','huntIds','globalPause','enhancedBerry','fastWrite','pushAuto','ugAlgorithm','ugAllRanks','ugCadence','replaySteps','titleForecast'])if(k in a)patch[k]=a[k];
     if('pushAuto' in patch){
       if(patch.pushAuto&&!F.account)throw Error('尚未同步');
       patch.pushOwner=patch.pushAuto?F.account:'';
     }
     if('huntIds' in patch||'huntMode' in patch||'shinyAuto' in patch){
       if(!F.account)throw Error('尚未同步');
       if(F.account!==F.prefs.huntOwner)Object.assign(patch,{huntIds:patch.huntIds||[],huntMode:patch.huntMode||'pilot',shinyAuto:!!patch.shinyAuto});
       const normalized=Q.normalizePrefs(patch);
       if('huntIds' in patch)patch.huntIds=normalized.huntIds;
       if('huntMode' in patch)patch.huntMode=normalized.huntMode;
       patch.huntOwner=F.account;
     }
     if(patch.ugCadence&&P.planner.setConfig({cadence81:patch.ugCadence}).cadence81!==patch.ugCadence)throw Error('正在规划或上阵，稍后再设置节奏');
     if(m.queueBase&&'huntIds' in patch){
       // info 返回后可能已自动移出目标。仅在缓存和存储都匹配时写入，否则由侧栏重试。
       const {account,owner,ids}=m.queueBase;
       const matches=prefs=>{
         const current=prefs.huntOwner===account?prefs.huntIds:[];
         return (prefs.huntOwner||'')===owner&&current.length===ids.length&&current.every((id,i)=>id===ids[i]);
       };
       const updated=await F.update(patch,stored=>Array.isArray(ids)&&account===F.account&&
         patch.huntOwner===account&&matches(F.prefs)&&matches(stored));
       if(!updated)return {queueConflict:true};
     }else await Q.setPrefs(patch);
     if('shinyAuto' in patch||'huntMode' in patch||'huntIds' in patch){
       const nextAuto='shinyAuto' in patch?Boolean(patch.shinyAuto):Boolean(F.prefs.shinyAuto);
       const nextMode='huntMode' in patch?patch.huntMode:(F.prefs.huntMode||'pilot');
       const nextIds='huntIds' in patch?patch.huntIds:F.ids;
       const nextCustom=nextMode!=='pilot'&&(['steps','items'].includes(nextMode)||nextIds.length>0);
       if(nextAuto&&nextIds.length)F.note='领航中 · 计算下一闪…';
       else if(nextCustom)F.note='自定义追捕 · 等待计算…';
       else F.note='原版 P0–P4';
     }
     return info();
   }
   if(m.op==='bp'||m.op==='up'){
     const mon=F.save?.mons?.filter(x=>a.uid?x.uid===a.uid:x.id===a.id).sort((a,b)=>b.level-a.level)[0];if(!mon)throw Error('当前存档没有该个体');
     if(m.op==='bp'){P.ui.setHidden(false);P.ui.setOpen(true);P.pokeblockView.openForUid(mon.uid)}
     else {
       const c=P.pilot.config, list=c.upList||[];
       const goal=a.goal||c.upGoal||100;
       const existing=list.some(x=>(x.uid||x)===mon.uid);
       P.pilot.put('upList',existing?list.map(x=>(x.uid||x)===mon.uid?{uid:mon.uid,goal:Math.max(goal,x.goal||c.upGoal||100)}:x):[...list,{uid:mon.uid,goal}]);
     }
     return P.dex.name(mon.id);
   }
   if(m.op==='road')return F.predict('road',a);
   if(m.op==='ug')return F.ugPreview(a);
   if(m.op==='originalPlan'){
     if(P.planner.busy||P.pilot?.state?.busy||F.pending)throw Error('正在执行其他任务，请稍后重试');
     const owner=F.account,plan=await P.planner.compute();
     if(!owner||owner!==F.account)throw Error('存档已切换');
     if(!plan?.slots?.length)throw Error(P.planner.error||'暂无方案，请查看原版规划卡');
     return {steps:plan.slots.map(x=>({bay:x.bay,th:x.theme,mons:x.team.map(m=>({id:m.id})),start:x.from||1,floors:x.floors??x.result?.floors}))};
   }
   if(m.op==='dayPlan')return F.call('dayPlan',{...a,friends:P.planner.getConfig()?.considerFriends,allRanks:F.prefs.ugAllRanks});
   if(m.op==='dexList'){
     const s=F.save;
     return Object.entries(P.data.species).map(([id,row])=>[+id,row[0],!!s.dex?.[id]?.caught,!!s.dex?.[id]?.shiny]);
   }
   if(m.op==='casino')return {...await F.call('casino'),table:F.probe(true).table};
   return F.call(m.op,a);
 }
 chrome.runtime.onMessage.addListener((m,s,reply)=>{
   if(m.type!=='PCC21' || s.id!==chrome.runtime.id)return false;
   Q.ready().then(()=>handle(m)).then(data=>reply({ok:true,data}),e=>reply({ok:false,error:e.message}));return true;
 });
})(PCC);
