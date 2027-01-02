/* 冒险页消耗品的增益续用。与孵化加速果分开授权、计数。 */
((P)=>{
 'use strict';
 const {ui,dex,html:H}=P,{esc,arr}=P.util;
 const groups={xp:'经验',shiny:'野生异色',capture:'捕获',rare:'出没种类',dex:'图鉴查缺',money:'金币',roam:'游走传说',horde:'群聚遭遇'};
 const effects={'cheri-berry':'只出现常见种类','bluk-berry':'少见种类出现率','nanab-berry':'稀有种类出现率','razz-berry':'捕获率','golden-razz-berry':'捕获率',
   'enigma-berry':'未捕获种类出现率','pinap-berry':'获得经验','lansat-berry':'获得金钱','starf-berry':'野生异色率','rowap-berry':'游走传说出现率','pomeg-berry':'群聚遭遇率'};
 const defs=()=>P.data.buffs?.berries||{};
 const known=k=>Object.hasOwn(defs(),k)&&Object.hasOwn(effects,k);
 const family=k=>known(k)?defs()[k].family:'';
 const count=(n,cap=9999)=>Math.min(cap,Math.max(0,Math.floor(+n||0)));
 const defaults={snackOn:false,snackList:[],snackHold:{},snackMax:0,snackAhead:0,snackFirst:true};
 const effect=k=>known(k)?effects[k]+(defs()[k].mult>1?' ×'+defs()[k].mult:''):'';
 const isEnhanced=()=>{
   const qol=globalThis.PCG_QOL;
   if(qol&&typeof qol.getPref==='function')return Boolean(qol.getPref('enhancedBerry'));
   if(qol?.prefs&&typeof qol.prefs.enhancedBerry==='boolean')return qol.prefs.enhancedBerry;
   return Boolean(P.fusion?.prefs?.enhancedBerry);
 };
 const selection=c=>{
   const map=new Map();
   for(const k of arr(c?.snackList))if(known(k))map.set(family(k),k);
   return [...map.values()];
 };
 const normalizeList=c=>{
   if(isEnhanced()){
     const seenRare=new Set(),otherMap=new Map(),rareList=[];
     for(const k of arr(c?.snackList)){
       if(!known(k))continue;
       const f=family(k);
       if(f==='rare'){
         if(!seenRare.has(k)){seenRare.add(k);rareList.push(k);}
       }else{
         otherMap.set(f,k);
       }
     }
     return [...rareList,...otherMap.values()];
   }
   return selection(c);
 };
 const enabled=c=>!!c?.snackOn&&normalizeList(c).length>0;
 const ahead=c=>[1,2,5,10].includes(+c.snackAhead)?+c.snackAhead*60000:0;
 const byId=s=>String(s?.trainer?.since)+'-'+String(s?.trainer?.id);
 const rootTier=id=>globalThis.POKECATCH_MODEL?.tiers?.[id];
 function worksHere(f,a){
   if(!['capture','dex','horde','rare','roam','shiny'].includes(f))return true;
   return a&&!a.league&&!a.tower&&!a.event&&!a.zone&&!Object.values(P.data.leagues||{}).some(chs=>chs.includes(a.chapter));
 }
 function berryReservation(c,key){
   const F=P.fusion;
   return Math.max(count(c.snackHold?.[key]),F?.prefs.shinyAuto&&F?.ids.length&&['starf-berry','golden-razz-berry'].includes(key)?1:0);
 }
 function reason(s,c,st,key,at=P.now()){
   const enh=isEnhanced();
   const f=family(key),b=s?.buffs?.[f],left=(+b?.until||0)-at,hold=enh?berryReservation(c,key):count(c.snackHold?.[key]);
   const stock=count(s?.items?.[key],1e9),cap=count(c.snackMax);
   const paused=!s?.link?.stash?.buffs&&b?.side==='from'&&s?.link?.side==='to';
   const item={key,f,hold,stock,until:+b?.until||0,current:b?.key,live:left>0&&!paused,ready:false};
   const wait=text=>({...item,text});
   if(!f||!normalizeList(c).includes(key))return wait('');
   if(!c.snackOn)return wait('续吃已关');
   if(st.snackFault?.[key])return wait('回执不明，已暂停此果。请核对库存后手动重启。');
   if(left>0&&paused)return wait('另一地区的效果未结束');
   if(left>0&&b.key!==key)return wait('等同组的'+dex.itemName(b.key)+'到期');
   if(enh&&!worksHere(f,s.adv))return wait('本章无效');
   if(left>(enh?7*3600000:ahead(c)))return wait('效果生效中');
   const duration=(+P.data.buffs.min||0)*60000;
   if(!duration||!P.data.buffs.stack||left>0&&left+duration>P.data.buffs.stack*duration)return wait('达到时长上限');
   if(!c.snackFirst&&!(b?.key===key&&b.until>(st.started||at)&&!paused))return wait('先在游戏里手动吃一颗');
   if(cap&&st.sessionSnacks>=cap)return wait('本次用量已达上限');
   if(stock<=hold)return wait(stock?'已到留存量':'库存不足');
   if(f==='horde'&&!P.world(s).regionUnlocked('kalos'))return wait('等待解锁卡洛斯');
   if((st.snackLast?.[key]||0)+20000>Date.now())return wait('核对消耗结果');
   return {...item,ready:true,text:left>0?'即将续吃':'缺少效果时吃一颗'};
 }
 function next(s,c,st,at=P.now()){
   if(!enabled(c))return null;
   let keys=selection(c);
   if(isEnhanced()&&keys.some(k=>family(k)==='rare')){
     const tier=rootTier(P.fusion?.ids?.[0]);
     const best=['cheri-berry','bluk-berry','nanab-berry'][tier];
     if(best&&arr(c.snackList).includes(best))keys=keys.map(k=>family(k)==='rare'?best:k);
   }
   const list=keys.map(k=>reason(s,c,st,k,at));
   const ready=list.find(x=>x.ready);
   if(ready){
     const a=s.adv||{};
     if(a.pending||a.league||a.tower||a.zone||a.event)return {text:'等剧情或挑战结束后续吃树果。'};
     return ready;
   }
   const blocked=list.find(x=>x.text!=='效果生效中'&&!x.live);
   return {text:blocked?dex.itemName(blocked.key)+' · '+blocked.text:'增益树果生效中，等待续吃。'};
 }
 function reserve(st,key){
   st.sessionSnacks=(+st.sessionSnacks||0)+1;
   st.snackLast={...st.snackLast,[key]:Date.now()};
 }
 function recover(st,s){
   const entry=st.pending;
   if(entry?.group!=='snack')return;
   const b=s?.buffs?.[family(entry.key)];
   if(!(b?.key===entry.key&&b.until>P.now()&&(+s.items?.[entry.key]||0)===entry.before-1)){
     st.snackFault={...st.snackFault,[entry.key]:true};
   }
   st.pending=null;
 }
 async function step({s,c,st,taskState,act,read,check,note}){
   taskState=taskState??st;
   const action=next(s,c,st);if(!action?.ready)return {why:action?.text};
   const k=action.key,f=action.f,until=action.until;
   const allowed=()=>{
     check();const now=read();
     if(!now||byId(now)!==st.owner||!enabled(c))return false;
     const a=next(now,c,st);return !!a?.ready&&a.key===k&&a.until===until;
   };
   const previousTask=taskState.task;
   taskState.task='snack';
   try{
     if(!await act.eatBerry(k,f,allowed))return {acted:false};
     st.pending=null;
     note('已吃一颗'+dex.itemName(k)+' · 本轮增益树果 '+st.sessionSnacks+' 颗',true);
   }catch(e){
     if(st.pending?.group==='snack')recover(st,read());
     throw e;
   }finally{
     taskState.task=previousTask;
   }
   return {acted:true};
 }
 function card(key,s,c,st,at){
   const row=reason(s,c,st,key,at),selected=normalizeList(c).includes(key);
   const active=row.live&&row.current===key;
   return '<div class="sn48-item'+(selected?' chosen':'')+'" data-snack-item="'+esc(key)+'">'+
     '<label class="sn48-select"><input type="checkbox" data-snack-key="'+esc(key)+'" aria-label="续吃'+esc(dex.itemName(key))+'"'+(selected?' checked':'')+'>'+
     '<span class="sn48-img">'+H.itemImg(key)+'<i aria-hidden="true">'+esc(groups[row.f]?.slice(0,1)||'果')+'</i></span>'+
     '<span class="sn48-name"><b>'+esc(dex.itemName(key))+'</b><small>'+esc(effect(key))+'</small></span></label>'+
     '<div class="sn48-line"><span>剩 '+row.stock+' 颗</span><label>留 <input type="number" min="0" max="9999" class="pn" data-snack-hold="'+esc(key)+'" aria-label="保留'+esc(dex.itemName(key))+'" value="'+row.hold+'"></label></div>'+
     (active||selected?'<div class="sn48-state">'+(active?'生效中 · 还剩 '+H.eta(row.until,true,'已到期'):'')+
      (row.text&&!(active&&row.text==='效果生效中')?(active?' · ':'')+esc(row.text):'')+'</div>':'')+'</div>';
 }
 P.titles.snacks='消耗品 · 树果续吃';
 P.views.snacks=()=>{
   const s=P.app.save;if(!s)return H.noSave();
   const c=P.pilot.load(s),st=P.pilot.state,Q=P.queues,at=P.now(),keys=selection(c);
   let setup='<div class="card sn48-main">'+
     '<div class="title">消耗品<span class="sp"></span>'+H.tag('已选 '+keys.length+' 种 · 本轮 '+(st.sessionSnacks||0)+' 颗','')+'</div>'+
     Q.opt('snackOn','自动续吃增益树果','先选下方树果，再启动已选任务。运行中改动立即生效。')+
     Q.opt('snackFirst','未生效时也自动吃首颗','关闭后，需先在游戏里吃对应树果，助手只接续本轮生效过的同种果。')+
     H.line('续吃时机',Q.choice('snackAhead',[[0,'到期再吃'],[1,'提前 1 分钟'],[2,'提前 2 分钟'],[5,'提前 5 分钟'],[10,'提前 10 分钟']]))+
     H.line('本次限额',Q.input('snackMax',0,9999)+' 颗 <small>0 不限，所有增益树果共用</small>')+
     '<div class="meta">每颗 '+P.data.buffs.min+' 分钟。同组只选一种，改选后会等原效果结束。库存达到留存量时等待，绝不购买。培育屋喂果单独设置。</div>'+
     (keys.length?'<div class="sn48-chips">'+keys.map(k=>H.tag(dex.itemName(k),'')).join('')+'</div>':'<div class="meta">还没选择树果，不会消耗库存。</div>')+'</div>';
   let h='';
   for(const [kind,label]of Object.entries(groups)){
     const candidates=Object.keys(defs()).filter(k=>family(k)===kind);
     if(!candidates.length)continue;
     h+='<div class="card sn48-group"><div class="title">'+esc(label)+(candidates.length>1?'<span class="sp"></span><small>同组只能选一种</small>':'')+'</div>'+
       candidates.map(k=>card(k,s,c,st,at)).join('')+'</div>';
   }
   return Q.controls()+ui.panes([['setup','续吃设置',setup+'<div class="acts">'+Q.nav('queues','培育屋喂果')+'</div>',c.snackOn],['fruit','选择树果 · '+keys.length,h]]);
 };
 function snapshot(s,c,st,at=P.now()){
   const chosen=new Set(normalizeList(c));
   const d=defs();
   const durationMin=+P.data.buffs?.min||60;
   const stackMax=+P.data.buffs?.stack||8;
   const out=[];
   for(const [kind,label] of Object.entries(groups)){
     for(const key of Object.keys(d)){
       if(family(key)!==kind)continue;
       const row=reason(s,c,st,key,at);
       out.push({
         key,
         name:dex.itemName(key),
         family:kind,
         groupLabel:label,
         effect:effect(key),
         selected:chosen.has(key),
         stock:row.stock,
         hold:row.hold,
         live:row.live&&row.current===key,
         familyLive:row.live,
         current:row.current||'',
         until:row.until||0,
         ready:row.ready,
         text:row.text||'',
         fault:Boolean(st?.snackFault?.[key]),
         durationMin,
         stackMax
       });
     }
   }
   return out;
 }
 ui.onChange(e=>{
   const el=e.target,k=el?.dataset?.snackKey||el?.dataset?.snackHold;
   if(!known(k)||ui.tab!=='snacks')return;
   const s=P.save.read();if(!s||byId(s)!==byId(P.app.save))return;
   const c=P.pilot.load(s);
   if(el.dataset.snackKey){
     const base=normalizeList(c);
     const multiRare=Boolean(isEnhanced()&&family(k)==='rare');
     const keys=base.filter(x=>el.checked?(multiRare?x!==k:family(x)!==family(k)):x!==k);
     if(el.checked)keys.push(k);
     P.pilot.put('snackList',keys);
   }else P.pilot.put('snackHold',{...c.snackHold,[k]:count(el.value)});
   ui.render(true,'[data-snack-item="'+k+'"]');
 });
 P.snacks={defaults,enabled,selection,normalizeList,known,groups,family,effect,reason,next,step,reserve,recover,snapshot};
})(globalThis.PCC);
