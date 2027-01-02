/* 只恢复在当前标签页实际启动的任务。使用浏览器会话绑定，任务参数仍按训练家保存。 */
((P)=>{
 'use strict';
 const {store,ui,pilot}=P,st=pilot.state,read=()=>P.save.read(),now=()=>Date.now();
 const home=()=>location.origin, who=s=>s?.trainer?.id!=null&&s?.trainer?.since!=null?s.trainer.since+'-'+s.trainer.id:'';
 const identity=()=>who(read()),entry=id=>'pcc.task46.'+id;
 const ctx={binding:'',pending:false,restoring:false,closing:false,offline:false,held:false,protect:false,lastAt:0,
   retryAt:0,blocked:'',attempts:0,marks:[],pendingReload:'',lastClock:'',notice:'',nextPress:0,wasOffline:0};
 const current=()=>pilot.config;
 const touch=()=>{if(ui.el&&['automation','home','guard','queues','up','autounder'].includes(ui.tab))ui.scheduleRender(90);};
 const tell=txt=>{if(ctx.notice!==txt){ctx.notice=txt;touch();}};
 const id=row=>row&&row.tab===ctx.binding&&row.site===home();
 function markOwner(owner){
   if(!ctx.binding)return;
   const active=store.get('binding46',[]);
   const entries=Array.isArray(active)?active.filter(x=>x&&x.token!==ctx.binding):[];
   if(owner)entries.push({owner,token:ctx.binding});
   store.set('binding46',entries.slice(-24));
 }
 function previousOwner(){
   const list=store.get('binding46',[]);
   return Array.isArray(list)?list.find(v=>v?.token===ctx.binding)?.owner:'';
 }
 const message=(op,on=false)=>new Promise(resolve=>{
   const end=setTimeout(()=>resolve(null),3200);
   try{
     chrome.runtime.sendMessage({type:'pcc-session46',op,on},reply=>{
       clearTimeout(end);
       if(chrome.runtime.lastError)resolve(null);else resolve(reply);
     });
   }catch{clearTimeout(end);resolve(null);}
 });
 // The userscript's simulated storage.session is recreated on each page load.
 const userscript=globalThis.chrome?.runtime?.id==='pcc-allinone-userscript';
 const tab=(userscript?Promise.resolve(null):message('identify')).then(row=>{
   if(row?.token){ctx.binding=row.token;ctx.held=!!row.held;ctx.protect=true;return;}
   // 无后台时只在同一浏览会话恢复。不能建立标识就不自动继续。
   try{
     const k='pcc:session46';
     // A newly opened tab may inherit its opener's sessionStorage.
     const freshTab=userscript&&globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.type==='navigate';
     let marker=freshTab?null:sessionStorage.getItem(k);
     if(!marker){marker=crypto.randomUUID();sessionStorage.setItem(k,marker);}
     ctx.binding=marker;
   }catch{ctx.binding='';}
 });
 let holdQueue=tab;
 function protection(want){
   // A stop may arrive before an earlier "hold" response. Check held only
   // after the preceding request has applied its result.
   holdQueue=holdQueue.catch(()=>{}).then(async()=>{
     if(!ctx.protect||!!want===ctx.held)return;
     const result=await message('hold',!!want);
     if(result){ctx.held=!!result.held;touch();}
   });
   return holdQueue;
 }
 const planKeys=['flashPlan67','flashSkip67','wait59','sessionSnacks','snackLast','snackFault','returnTarget','recovered','sessionFruits','sessionCandies','sessionSent','sessionTake','sessionEggs','started','day','pending','upSession','lastRaid'];
 function save(force=false){
   if(!ctx.binding||!st.owner||!st.active||!current().resume||ctx.closing)return;
   const stamp=JSON.stringify([st.generation,st.task,ctx.marks,ctx.lastClock,...planKeys.map(k=>st[k])]);
   if(!force&&stamp===ctx.signature&&now()-ctx.lastAt<30000)return;
   ctx.signature=stamp;ctx.lastAt=now();
   const data={site:home(),tab:ctx.binding,active:true,owner:st.owner,at:now(),bundle:pilot.version,marks:ctx.marks,lastClock:ctx.lastClock};
   for(const k of planKeys)if(st[k]!==undefined)data[k]=st[k];
   store.set(entry(st.owner),data);
 }
 function clear(owner=st.owner||identity()){
   const saved=store.get(entry(owner));
   if(owner&&id(saved))store.set(entry(owner),{active:false,tab:ctx.binding,site:home(),at:now()});
   if(previousOwner()===owner)markOwner('');
   ctx.pending=false;ctx.restoring=false;ctx.pendingReload='';ctx.queuedAt=0;ctx.offline=false;ctx.queuedReconnect=false;ctx.blocked='';ctx.notice='';ctx.retryAt=0;
   ctx.signature='';ctx.disconnected=0;
   protection(false).catch(()=>{});touch();
 }
 function started(ticket){
   ctx.pending=false;ctx.restoring=false;ctx.notice='';ctx.blocked='';ctx.nextPress=0;ctx.attempts=0;
   if(ticket){
     for(const key of planKeys)if(ticket[key]!==undefined)st[key]=ticket[key];
     ctx.marks=Array.isArray(ticket.marks)?ticket.marks.slice(-3):[];
     ctx.lastClock=String(ticket.lastClock||'');
     // 已提交流程不重放。正在用的道具按一次计，本轮再从真实库存和进度决定。
     P.snacks?.recover(st,read());
     st.pending=null;st.batch=null;st.farm=null;
     P.returnScreen.rebind();
     st.recovered=(+st.recovered||0)+1;
     pilot.note('已恢复上次任务，重新核对队伍、库存和剩余额度。',true);
   }else{
     ctx.marks=[];ctx.lastClock='';st.recovered=0;
   }
   if(current().resume)markOwner(st.owner);
   ctx.clockAt=now();save(true);protection(current().keepPage).catch(()=>{});
 }
 function changed(k){
   if(!st.active)return;
   if(k==='resume'&&!current().resume){
     clear(st.owner);if(current().keepPage)protection(true).catch(()=>{});
   }
   if(k==='resume'&&current().resume)markOwner(st.owner);
   if(k==='keepPage')protection(current().keepPage).catch(()=>{});
   if(['refreshOn','refreshList','reconnect'].includes(k)){ctx.pendingReload='';ctx.queuedAt=0;ctx.clockAt=now();}
   save(true);
 }
 function parseTimes(value){
   const parts=String(value||'').trim().split(/[\s,，、;；]+/).filter(Boolean);
   const valid=[],bad=[];
   for(const x of parts){
     const m=/^(\d{1,2})[:：](\d{2})$/.exec(x);
     if(!m||+m[1]>23||+m[2]>59){bad.push(x);continue;}
     const t=String(+m[1]).padStart(2,'0')+':'+m[2];
     if(!valid.includes(t))valid.push(t);
   }
   return {times:valid.sort(),bad};
 }
 const clock=ms=>new Date(ms+8*3600000).toISOString().slice(0,16);
 function schedule(c,ms,last){
   if(!c.resume||!c.refreshOn)return '';
   const {times,bad}=parseTimes(c.refreshList),when=clock(ms);
   return !bad.length&&times.includes(when.slice(-5))&&when!==last?when:'';
 }
 const dialog=()=>document.querySelector('#modal-root .modal,dialog[open],#evt-pick.open,.capture-fx,.evo-fx,.lk-fx,.rc-fx,.pension-food');
 const interfering=()=>!!document.querySelector('#modal-root .cl-modal,[aria-modal="true"].cl-modal');
 const hasTitle=()=>document.body?.classList.contains('titled');
 const live=()=>!hasTitle()&&!!document.querySelector('#app #tabs')&&!!P.pilotSteps.getScreen();
 function titleContinue(){
   const all=Array.from(document.querySelectorAll('button.ti-go:not([disabled])'));
   if(all.length!==1||!hasTitle()||dialog()||!all[0].getClientRects().length)return null;
   const button=all[0],label=button.textContent.trim().replace(/\s+/g,' ').normalize('NFKC');
   return /^(继续|繼續|继续游戏|繼續遊戲|Continue|Continuer|Continuar|Fortsetzen|Weiter|Riprendi|Continua|つづきから|続きから|이어하기)$/i.test(label)?button:null;
 }
 function onPageHide(){
   if(st.active&&current().resume)save(true);
   else if(st.active)clear();
   ctx.closing=true;pilot.detach();
 }
 let touched=0;
 for(const type of ['pointerdown','keydown'])document.addEventListener(type,e=>{if(e.isTrusted)touched=now()},true);
 function requestReload(reason){
   if(!st.active||!current().resume||ctx.closing||ctx.pendingReload)return;
   ctx.pendingReload=reason;ctx.queuedAt=now();
   tell(reason+' · 等待安全刷新');
 }
 function updateButton(){
   const open=document.querySelectorAll('#modal-root .modal,dialog[open]');
   if(open.length!==1||interfering())return null;
   const box=open[0],buttons=box.querySelectorAll('button');
   if(!box.matches('#modal-root .modal.dexcard-modal.up-modal:not(.ev-modal):not(.dev-modal)')||buttons.length!==1||
     box.querySelector('input,select,textarea,.danger,[data-price],.rel-btn')||
     !box.querySelector('.dc-head h2')||!box.querySelector('.cl-note'))return null;
   const btn=buttons[0];
   return btn.matches('.modal-actions button.primary:not([disabled]):not([aria-disabled=true])')&&
     btn.getClientRects().length&&getComputedStyle(btn).visibility==='visible'&&
     /^(重新加载|重新載入|重新加載|重载|刷新游戏|Reload|Recharger)$/i.test(btn.textContent.trim().normalize('NFKC'))?btn:null;
 }
 P.ops.updateButton=updateButton;
 function canRefresh(update=null){
   if(!ctx.pendingReload||ctx.closing||st.busy||!st.active||!current().resume||!ctx.binding||
      navigator.onLine===false||now()<ctx.retryAt||ctx.queuedReconnect)return false;
   const s=read();
   if(!s||who(s)!==st.owner||hasTitle())return false;
   const defer=why=>{tell(ctx.pendingReload+' · '+why);return false;};
   if(update){
     if(!current().gameUpdate||update!==updateButton()||s.adv?.pending||document.querySelector('#evt-pick.open,.capture-fx,.evo-fx,.lk-fx,.rc-fx,.pension-food,.sleep-fx'))return false;
     return !st.pending&&!P.eliteApply?.busy;
   }
   if(ctx.pendingReload.startsWith('定时刷新')&&P.flashLock68?.(s))return false;
   if(ctx.pendingReload.startsWith('定时刷新')&&current().quiet59&&now()-touched<300000)return defer('最近有操作，等空闲五分钟');
   if(dialog()||s.adv?.pending||document.querySelector('.sleep-fx'))return defer('等待游戏窗口或剧情处理完成');
   if(s.adv?.event||s.adv?.zone||s.adv?.tower||s.adv?.league)return defer('等待游戏活动结束');
   if(document.querySelector('#pcc-root')?.shadowRoot?.activeElement?.matches?.('input,textarea,select')||
     document.activeElement?.matches?.('input,select,textarea,[contenteditable=true]'))return defer('等待输入完成');
   if(P.planner?.busy||P.challenge?.busy||P.autoUp?.info?.pending||st.pending)return defer('等待计算或操作完成');
   return true;
 }
 function safeReload(update=null){
   if(!canRefresh(update))return;
   ctx.marks=ctx.marks.filter(t=>now()-t<1800000);
   if(ctx.marks.length>=3){
     ctx.pendingReload='';pilot.halt('半小时内已刷新三次，已停止自动重试。');return;
   }
   if(ctx.marks.length&&now()-ctx.marks.at(-1)<90000){tell(ctx.pendingReload+' · 等待刷新间隔');return;}
   const reason=ctx.pendingReload,stamp=now(),g=st.generation;
   ctx.marks.push(stamp);ctx.reloading=true;
   tell(reason+' · 已保存任务进度');
   pilot.note(reason+' · 已保存任务进度',true);save(true);P.store.flush();
   setTimeout(()=>{
     // 保存后仍可能弹出剧情、断网或切换存档。取消本次占位，保留尚未执行的请求。
     if(g!==st.generation||reason!==ctx.pendingReload||!canRefresh(update)){
       ctx.marks=ctx.marks.filter(v=>v!==stamp);
       ctx.reloading=false;
       if(st.active&&current().resume)save(true);
       return;
     }
     ctx.pendingReload='';
     try{
       if(update){
         update.click();
         setTimeout(()=>{if(!ctx.closing&&ctx.reloading){ctx.reloading=false;pilot.halt('更新按钮未完成重载，请手动检查游戏。');}},15000);
       }else location.reload();
     }catch{ctx.reloading=false;pilot.halt('页面未能刷新，请检查游戏状态。');}
   },750);
 }
 function suspended(){
   return !!(ctx.reloading||ctx.closing||ctx.blocked||current().reconnect&&navigator.onLine===false);
 }
 function recoverable(){
   return st.active&&current().reconnect&&(navigator.onLine===false||!!ctx.blocked||hasTitle()||!!document.querySelector('.sleep-fx'));
 }
 function stopPending(reason){
   clear(identity());ctx.pending=false;ctx.restoring=false;
   if(reason)tell(reason);
   if(st.active)pilot.halt(reason);
   else if(reason)pilot.note(reason,true);
 }
 function retryTitle(){
   if(now()<ctx.nextPress||ctx.attempts>=3)return;
   const el=titleContinue();if(!el)return;
   if(!ctx.titleAt){ctx.titleAt=now();return;}
   if(now()-ctx.titleAt<1100||interfering())return;
   ctx.nextPress=now()+10500;ctx.attempts++;
   tell('确认当前训练家，继续游戏');el.click();
 }
 async function maintain(){
   if(ctx.closing||ctx.reloading||ctx.restoring||!ctx.ready)return;
   const s=read(),owner=who(s),bundle=P.engine.bundleName();
   if(st.active){
     const c=current();
     if(owner&&owner!==st.owner){pilot.halt('训练家已变化，暂停任务。');return;}
     if(interfering()){pilot.halt('有存档冲突，请先手动选择。');return;}
     if(bundle&&bundle!==pilot.version){pilot.halt('游戏构建变化，请重新核对版本。');return;}
     const time=now();
     const button=updateButton();
     if(button&&c.resume&&c.gameUpdate){
       if(ctx.updateEl!==button){ctx.updateEl=button;ctx.updateSince=time;}
       if(time-ctx.updateSince>=2200&&!ctx.offline&&navigator.onLine!==false&&!ctx.queuedReconnect){
         ctx.pendingReload='游戏更新';ctx.queuedAt=time;
         tell('游戏更新 · 等待保存任务进度');safeReload(button);return;
       }
     }else{
       ctx.updateEl=null;
       if(ctx.pendingReload==='游戏更新')ctx.pendingReload='';
     }
     let target=schedule(c,time,ctx.lastClock);
     // 浏览器对后台计时器降频时，补查刚错过的一分钟。休眠很久后不追补旧的刷新任务。
     if(!target&&ctx.clockAt&&time-ctx.clockAt>60000&&time-ctx.clockAt<135000){
       const earlier=Math.floor(time/60000)*60000-1;
       if(earlier>=ctx.clockAt)target=schedule(c,earlier,ctx.lastClock);
     }
     ctx.clockAt=time;
     if(target){ctx.lastClock=target;requestReload('定时刷新 '+target.slice(-5));save(true);}
     let block='';
     if(c.reconnect){
       if(navigator.onLine===false){ctx.offline=true;block='网络已断开，等待恢复';}
       else if(ctx.offline){ctx.offline=false;ctx.retryAt=now()+4500;ctx.queuedReconnect=true;}
       if(!block&&now()<ctx.retryAt)block='网络已恢复，等待连接稳定';
       if(!block&&ctx.queuedReconnect){ctx.queuedReconnect=false;if(c.resume)requestReload('重新连接游戏');}
       if(hasTitle()&&owner===st.owner){block='等待继续游戏';retryTitle();}
       const sleep=document.querySelector('.sleep-fx[role=button]');
       if(sleep){
         block='等待结束游戏休眠';
         if(!dialog()&&!document.hidden&&now()>=ctx.nextPress&&owner===st.owner){
           ctx.nextPress=now()+10000;
           sleep.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,button:0,buttons:1}));
         }
       }
       if(['blank','frozen','stalled'].includes(P.page?.state)&&c.resume){
         block='页面没有响应，等待恢复';
         requestReload('页面异常恢复');
       }
       if(!owner)block='等待可用存档';
     }
     ctx.blocked=block;
     if(block&&st.status!==block)pilot.note(block);
     if(ctx.pendingReload)safeReload();
     if(!block&&!ctx.pendingReload)tell('');
     save();return;
   }
   if(!ctx.pending||!ctx.binding)return;
   if(now()-ctx.bootAt>180000&&!ctx.found){ctx.pending=false;return;}
   if(!owner||!bundle||navigator.onLine===false)return;
   const priorOwner=previousOwner();
   if(priorOwner&&owner!==priorOwner){
     clear(priorOwner);
     pilot.note('训练家已变化，不恢复原有任务。',true);return;
   }
   const cfg=pilot.load(s),row=store.get(entry(owner));
   const resume=!!(row?.active&&id(row)&&row.owner===owner&&cfg.resume);
   if(ctx.found&&ctx.found!==owner){stopPending('训练家已变化，不恢复原有任务。');return;}
   const justTitle=cfg.titleOnly&&performance.getEntriesByType('navigation')?.[0]?.type==='reload';
   if(!resume&&!justTitle){ctx.pending=false;protection(false).catch(()=>{});return;}
   ctx.found=owner;
   if(interfering()){stopPending('发现两份存档，等待手动选择。');return;}
   if(resume&&row.bundle!==bundle&&!cfg.gameUpdate){stopPending('游戏版本已变化，更新续跑已关闭。');return;}
   if(bundle!==pilot.version&&P.app?.dataState==='failed'){stopPending('新版本规则同步失败，任务已暂停。');return;}
   if(resume&&P.app?.dataState==='stale'&&P.engine.supported){
     P.ui.actions['data-sync']();return;
   }
   if(hasTitle()){retryTitle();return;}
   if(!live()||P.app?.dataState!=='ok'||document.body.classList.contains('launching')||
      document.querySelector('.sleep-fx,#evt-pick.open,.evo-fx,.capture-fx,.lk-fx,.rc-fx')){
     ctx.liveSince=0;return;
   }
   // 「继续」消失后还有一次冒险页初始化，过早切页会被游戏自己切回。允许授权过的奖励卡交由总调度器处理。
   if(!ctx.liveSince){ctx.liveSince=now();return;}
   if(now()-ctx.liveSince<2000)return;
   const d=dialog();
   if(d&&!d.matches('#modal-root .dexcard-modal:not(.mon-modal):not(.ev-modal):not(.dev-modal)')){tell('等待你处理游戏窗口后再续跑');return;}
   if(!resume){ctx.pending=false;tell('已继续游戏，自动任务仍暂停');return;}
   if(now()<ctx.startAfter)return;
   ctx.restoring=true;
   try{
     if(bundle!==pilot.version||row.bundle!==bundle){
       tell('游戏更新 · 正在核对新版本规则');
       const ok=await P.verifyBuild();
       if(!ctx.pending||ctx.closing)return;
       if(!ok){stopPending('新版本核验未通过。'+(P.app.check?.text||P.app.dataNote||''));return;}
       if(identity()!==owner||interfering()||P.engine.bundleName()!==bundle||!current().resume||!id(store.get(entry(owner)))||!store.get(entry(owner))?.active){stopPending('核验期间账号或任务发生变化。');return;}
       const next=dialog();
       if(!live()||next&&!next.matches('#modal-root .dexcard-modal:not(.mon-modal):not(.ev-modal):not(.dev-modal)'))return;
     }
     await pilot.start(row);
     if(!st.active){ctx.pending=false;protection(false).catch(()=>{});}
   }catch(e){stopPending(e.message||'没有恢复任务');}
   finally{ctx.restoring=false;}
 }
 function boot(){
   if(ctx.closing)return;
   ctx.ready=true;ctx.pending=true;ctx.bootAt=now();ctx.startAfter=now()+1200;
   ctx.found='';ctx.liveSince=0;ctx.titleAt=0;ctx.attempts=0;ctx.reloading=false;
   maintain().catch(e=>tell(String(e?.message||e)));
 }
 function pulse(){maintain().catch(e=>tell(String(e?.message||e)));}
 P.recovery={ctx,tab,parseTimes,schedule,save,changed,started,clear,suspended,recoverable,onPageHide,requestReload,stopPending};
 Promise.all([tab,store.ready]).then(()=>{boot();window.PCG_QOL.pollCore(pulse,950,()=>st.active||ctx.restoring,4000);});
 window.addEventListener('offline',pulse);
 window.addEventListener('online',pulse);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)pulse();});
 window.addEventListener('keydown',e=>{
   if(e.altKey&&e.shiftKey&&e.code==='KeyS'&&ctx.pending&&!st.active){
     const owner=identity()||previousOwner();if(owner)clear(owner);pilot.note('已取消自动恢复。',true);
   }
 },true);
 window.addEventListener('pageshow',e=>{if(e.persisted){ctx.closing=false;boot();}});
})(globalThis.PCC);

