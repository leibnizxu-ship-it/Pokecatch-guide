/* 自动任务共用的游戏画面记录。只保存本轮第一次切页前的位置，空闲后再返回。 */
((P)=>{
 'use strict';
 const {getScreen,read,modal,select}=P.pilotSteps;
 const q=(s)=>document.querySelector(s),find=(s)=>Array.from(document.querySelectorAll(s));
 const screens=new Set(['adventure','map','team','pokedex','achievements','gems','pension','casino','raid','underground','friends','trade','market','shop']);
 // 只允许不会提交业务操作的标签。地图的选择键与「进入」「重开」「挑战」分开。
 const tabs={
   pension:[['#pen-tabs button','pen-tab','on']],
   underground:[['#ug-root button','ug-tab','on']],
   gems:[['#screen-gems .gm-seg button','v','on']],
   casino:[['#screen-casino button','cs-tab','on']],
   shop:[['#screen-shop button','sh-mode','on']],
   map:[['#map-root .rg.open','rg','active'],['#map-root .mp-row','ch','sel'],
        ['#map-root .mp-det button','ch-tab','on'],['#map-root .mp-det button','lg-view','on'],['#map-root .mp-det button','lz-view','on']]
 };
 const scrollers=['.screen.active','.screen.active .pg-info','.screen.active .pg-list','.screen.active .pc-grid',
   '.screen.active #pen-grid','.screen.active #pc-grid','.screen.active #dex-grid','.screen.active #ug-root'];
 const pilot=()=>P.pilot?.state;
 const enabled=()=>pilot()?.active&&P.pilot.config.returnScreen!==false;
 const get=()=>pilot()?.returnTarget;
 let acted=false,blockUntil=0,own=false,userAtBoot=false,single=null;
 const valid=el=>el&&el.isConnected&&!el.disabled&&el.getAttribute('aria-disabled')!=='true'&&!el.classList.contains('locked');
 const visible=el=>valid(el)&&!!el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';
 const scroll=el=>el?[el.scrollLeft,el.scrollTop]:null;
 const activeCategory=()=>q('#tabs [data-screen="achievements"][data-cat].active')?.dataset.cat||'';
 function remember(){
   const screen=getScreen();
   if(!screens.has(screen))return null;
   const parts=(tabs[screen]||[]).map(([root,key,active])=>q(root+'[data-'+key+'].'+active)?.getAttribute('data-'+key)||'');
   const cat=screen==='achievements'?activeCategory():'';
   const panels=scrollers.map(sel=>scroll(q(sel)));
   return {screen,parts,cat,panels,page:scroll(document.scrollingElement),expected:screen};
 }
 function clear(){
   if(pilot())pilot().returnTarget=null;
   blockUntil=0;acted=false;
 }
 function rebind(){
   const job=get();
   if(!job)return;
   if(userAtBoot||!enabled()||!screens.has(job.screen)||!Array.isArray(job.parts)||!Array.isArray(job.panels)||getScreen()!=='adventure'&&getScreen()!==job.expected){
     clear();return;
   }
   // 重载后游戏一般先进入冒险，再由调度器决定是否仍有工作。
   job.expected=getScreen();
 }
 function input(e){
   if(own||e.target?.closest?.('#pcc-root')||!e.target?.closest?.('#tabs,.screen.active'))return;
   const tab=e.target.closest('#tabs [data-screen],button[data-pen-tab],button[data-ug-tab],.gm-seg button[data-v],button[data-rg],button[data-ch],button[data-sh-mode],button[data-cs-tab]');
   if(!e.isTrusted&&!tab)return;
   if(single){single=null;return;}
   if(!enabled()){
     if(P.recovery?.ctx.pending)userAtBoot=true;
     return;
   }
   // 玩家主动选择另一个画面后，原来的位置已过期。下一轮工作从新的画面重新记录。
   if(!get()&&!pilot().busy)return;
   pilot().returnTarget=null;
   blockUntil=Date.now()+2000;
   P.recovery?.save();
 }
 for(const type of ['pointerdown','click','wheel','keydown','input'])document.addEventListener(type,input,{capture:true,passive:true});
 function submit(fn){const prev=own;own=true;try{return fn();}finally{own=prev;}}
 function begin(){
   acted=false;
   if(get()&&(!enabled()||get().expected!==getScreen()))clear();
 }
 function visit(to){
   if(!enabled())return;
   if(!get())pilot().returnTarget=remember();
   if(!get())return;
   acted=true;get().expected=to;
 }
 function allowed(job){
   const ownAction=single===job;
   if(ownAction?(pilot().active||!P.eliteApply?.busy||P.pilot.config.returnScreen===false):(!enabled()||get()!==job||P.eliteApply?.busy||pilot().pending))return false;
   if(getScreen()!==job.expected||navigator.onLine===false||P.recovery?.suspended()||
      modal()||document.body.classList.contains('launching')||
      q('#evt-pick.open,.lk-fx,.rc-fx,.capture-fx,.evo-fx,.sleep-fx,#pen-grid .picked,#pen-res .pen-guest.swap,#pen-sup .pen-guest.swap'))return false;
   const s=read(),a=s?.adv;
   if(!a||a.zone||a.tower||a.league||a.event)return false;
   // 冒险页在后台收到的赠礼不占用当前界面。只恢复已记录的游戏标签，不触碰赠礼选项。
   if(a.pending&&(a.pending.type!=='gift'||getScreen()==='adventure'))return false;
   const focus=document.activeElement;
   return !focus?.matches?.('input,select,textarea,[contenteditable=true]');
 }
 // 消耗品折叠状态属于整轮操作。等连续续吃结束再收起；弹窗会推迟，不会丢失恢复请求。
 async function closeBag(click){
   const job=get();
   if(!job?.foldBag||getScreen()!=='adventure')return true;
   if(!allowed(job))return false;
   const button=()=>select('#screen-adventure.active #bag-panel .bag-box > .zone-head.foldable[aria-expanded="true"]');
   const node=button();
   if(node){
     const ok=await click(node,'恢复消耗品的折叠状态',{refind:button,before:()=>allowed(job)&&!!button()});
     if(!ok||button())return false;
   }
   job.foldBag=false;
   return true;
 }
 const findTab=job=>{
   const candidates=find('#tabs button[data-screen]').filter(el=>valid(el)&&el.dataset.screen===job.screen);
   return candidates.find(el=>(el.dataset.cat||'')===job.cat)||candidates.find(visible)||candidates[0];
 };
 const move=(el,pair)=>{
   if(!el||!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isFinite))return;
   if(Math.abs(el.scrollLeft-pair[0])>1)el.scrollLeft=pair[0];
   if(Math.abs(el.scrollTop-pair[1])>1)el.scrollTop=pair[1];
 };
 async function idle(act,check){
   const job=get();
   if(!job||acted)return;
   return restore(job,act,check);
 }
 // 手动精英编队持有单独的标签页任务锁，只有编队成功才返回。停止、玩家切页、冲突和弹窗不再补点。
 async function arrange(run,check){
   if(P.pilot.load(read()).returnScreen===false)return run();
   const target=remember();
   if(!target)return run();
   single=target;target.expected='map';
   try{
     await run();
     if(single===target){
       try{await restore(target,P.pilotSteps.actions(check,()=>{}),check);}
       catch{ /* 编队已完成，画面不再可恢复时保留当前位置。 */ }
     }
   }finally{single=null;}
 }
 async function restore(job,act,check){
   if(!allowed(job))return;
   check();
   if(job.foldBag&&(!await closeBag(act.click)||!allowed(job)))return;
   const label='回到操作前的游戏画面';
   const press=async(find,nav=false)=>{
     const el=find();if(!el||!allowed(job))return false;
     return act.click(el,label,{nav,refind:find,before:()=>allowed(job)&&!!find(),commit:()=>{job.expected=job.screen;},delay:240});
   };
   if(getScreen()!==job.screen||job.screen==='achievements'&&job.cat!==activeCategory()){
     if(!findTab(job)){if(job===get())clear();return;}
     if(!await press(()=>findTab(job),true))return;
     if(getScreen()!==job.screen){if(job===get())clear();return;}
   }
   if(!allowed(job))return;
   for(const [i,[root,key,active]]of (tabs[job.screen]||[]).entries()){
     const value=job.parts[i];if(!value)continue;
     const findKey=()=>find(root+'[data-'+key+']').find(x=>visible(x)&&x.getAttribute('data-'+key)===value);
     const el=findKey();
     if(!el||el.classList.contains(active))continue;
     if(!await press(findKey))return;
   }
   if(!allowed(job))return;
   scrollers.forEach((sel,i)=>move(q(sel),job.panels[i]));
   move(document.scrollingElement,job.page);
   if(job===get())clear();
 }
 P.returnScreen={begin,visit,idle,rebind,clear,submit,arrange,closeBag,interrupted:()=>Date.now()<blockUntil};
})(globalThis.PCC);
