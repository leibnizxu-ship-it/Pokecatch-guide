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
 const F=P.fusion,Q=F.Q,PARK_KEY='pcc.park21',PREFS_PREFIX='pcgComp.prefs.',R=P.pilotSteps;
 let hold=null,lastMove=0,stamp='',tries=0,backoffUntil=0;
 let loadedOwner;
 const backoffNote='领航暂遇阻，60 秒后自动重试';
 // 沙盒同步后可能替换形态表。只索引明确登记的形态，不从编号前缀猜测基种。
 let formBases;
 const formsByBase=new Map();
 function isShinyGotInSave(save,id){
   const dex=save?.dex;
   if(!dex)return false;
   if(dex[id]?.shiny)return true;
   if(id===201){
     for(let form=20101;form<=20127;form++)if(dex[form]?.shiny)return true;
   }
   const bases=P.data?.forms?.base;
   if(bases!==formBases){
     formBases=bases;
     formsByBase.clear();
     for(const [form,base] of Object.entries(bases||{})){
       if(!formsByBase.has(base))formsByBase.set(base,[]);
       formsByBase.get(base).push(form);
     }
   }
   return formsByBase.get(id)?.some(form=>dex[form]?.shiny)??false;
 }
 const whoOf=s=>s?.trainer?.id!=null&&s?.trainer?.since!=null?s.trainer.since+'-'+s.trainer.id:'default';
 const orderDisabledMap=new Map(),orderLoadingSet=new Set();
 const cacheOrderPref=(w,raw,fromChange=false)=>{
   if(raw&&typeof raw==='object'&&Array.isArray(raw.disabledActions)){
     orderDisabledMap.set(w,raw.disabledActions.includes('shiny_steer'));
   }else{
     orderDisabledMap.set(w,fromChange?false:null);
   }
 };
 const ensureOrderDisabledLoaded=w=>{
   if(orderDisabledMap.has(w)||orderLoadingSet.has(w)||!chrome?.storage?.local?.get)return;
   orderLoadingSet.add(w);
   const pk=PREFS_PREFIX+w;
   try{
     chrome.storage.local.get([pk],items=>{
       orderLoadingSet.delete(w);
       if(chrome.runtime?.lastError)return;
       if(!orderDisabledMap.has(w))cacheOrderPref(w,items?.[pk]);
     });
   }catch{orderLoadingSet.delete(w);}
 };
 try{
   chrome?.storage?.onChanged?.addListener((changes,area)=>{
     if(area!=='local'||!changes)return;
     for(const key of Object.keys(changes)){
       if(!key.startsWith(PREFS_PREFIX))continue;
       cacheOrderPref(key.slice(PREFS_PREFIX.length),changes[key]?.newValue,true);
     }
   });
 }catch{}
 const isShinySteerDisabledByOrder=s=>{
   const w=whoOf(s);
   ensureOrderDisabledLoaded(w);
   const cached=orderDisabledMap.get(w);
   if(typeof cached==='boolean')return cached;
   try{
     if(typeof Q.isActionDisabledByOrder==='function')return Boolean(Q.isActionDisabledByOrder('shiny_steer',s));
     return Boolean(P.mdAddon?.state?.getCfg?.(s)?.disabledActions?.includes?.('shiny_steer'));
   }catch{return false;}
 };
 const savePark=async value=>{hold=value;await chrome.storage.local.set({[PARK_KEY+'.'+loadedOwner]:value})};
 F.poll(async()=>{

   const pref=F.prefs,s=F.save,a=s?.adv,owner=F.account;
   const ids=F.ids,mode=pref.huntMode,own=pref.huntOwner===owner;
   const enabled=own&&pref.shinyAuto&&ids.length>0;
   const custom=own&&mode!=='pilot'&&(['steps','items'].includes(mode)||ids.length>0);
   if(!owner||!a||!F.leader||!(F.until>Date.now())||document.hidden||pref.globalPause||document.body.classList.contains('titled')||F.rerolling?.()){
     F.intercept=false;return;
   }
   if(Q.isUndergroundPriorityActive?.()){F.intercept=false;F.note='等待地下洞窟自动派遣完成';return;}
   if(isShinySteerDisabledByOrder(s)){F.intercept=false;F.note='首页优先排程已停用闪光领航';return;}
   if(owner!==loadedOwner){
     loadedOwner=owner;tries=0;stamp='';lastMove=backoffUntil=0;hold=null;F.intercept=false;
     const k=PARK_KEY+'.'+owner,w=whoOf(s),pk=PREFS_PREFIX+w;
     const items=await chrome.storage.local.get([k,pk]);
     hold=items[k];
     if(!orderDisabledMap.has(w))cacheOrderPref(w,items?.[pk]);
     return;
   }
   if(hold?.owner!==owner)hold=null;
   const targets=ids.join(',');
   const configChanged=(next=F.prefs,nextIds=F.ids)=>
     F.account!==owner||next.huntOwner!==owner||next.huntMode!==mode||next.shinyAuto!==pref.shinyAuto||
     next.autoPruneShiny!==pref.autoPruneShiny||next.replaySteps!==pref.replaySteps||
     next.enhancedBerry!==pref.enhancedBerry||next.fastWrite!==pref.fastWrite||nextIds.join(',')!==targets;
   const updateHunt=patch=>F.update(patch,stored=>!configChanged()&&!configChanged(stored,stored.huntIds));
   const prune=own&&ids.length>0&&pref.autoPruneShiny!==false;
   if(prune){
     const remaining=ids.filter(id=>!isShinyGotInSave(s,id));
     if(remaining.length<ids.length){
       // 即使最后一只已捕获，也要保留 hold，下一轮按 landHome 返回原章。
       const updated=await updateHunt({huntIds:remaining,...(!remaining.length?{shinyAuto:false,huntMode:'pilot'}:{})});
       if(updated===false)return;
       tries=0;stamp='';backoffUntil=0;F.intercept=!!hold;
       const removed=ids.length-remaining.length;
       const label=removed===1?'#'+ids.find((id,i)=>id!==remaining[i]):removed+' 个目标';
       F.note=remaining.length?'已闪自动移出 '+label+'，切换下一目标':'追踪目标已全部异色';
       return;
     }
   }
   if(!enabled&&!custom&&!hold){F.intercept=false;F.note='原版 P0–P4';return}
   if(enabled&&Date.now()<backoffUntil){F.intercept=false;F.note=backoffNote;return}
   if(F.pending)return;
   const interrupted=()=>R.modal()||P.returnScreen?.interrupted();
   if(a.zone||a.tower||a.event||a.paused||a.pending||interrupted()){F.intercept=false;return}
   const valid=()=>{
     const live=F.save,b=live?.adv;
     return !!b&&b.chapter===a.chapter&&b.node===a.node&&live.wildN===s.wildN&&!b.paused&&!b.pending&&!b.zone&&!b.event&&!b.tower&&
       !interrupted()&&!(prune&&live!==s&&ids.some(id=>isShinyGotInSave(live,id)));
   };
   const success=hold&&((s.wildN>hold.n+1)||((s.wildN>hold.n)&&!a.battle)||!enabled);
   let p;
   try{p=success?{}:await F.predict('land')}catch(e){F.intercept=false;throw e}
   if(document.hidden||!F.leader||!(F.until>Date.now())||F.prefs.globalPause||configChanged()){F.intercept=false;return;}
   if(!valid()){
     F.intercept=false;
     if(enabled&&!hold){
       const baseReason=p&&p.far?'领航待命（远期）':'领航中';
       F.note=baseReason+(p&&p.n!=null?' · #'+p.n:'');
     }else if(custom){
       F.note='自定义追捕'+(p&&p.n!=null?' · #'+p.n:'');
     }
     return;
   }
   if(Q.isUndergroundPriorityActive?.()){F.intercept=false;F.note='等待地下洞窟自动派遣完成';return;}
   if(isShinySteerDisabledByOrder(F.save||s)){F.intercept=false;F.note='首页优先排程已停用闪光领航';return;}
   const active=enabled&&!p.far&&p.n!=null;
   if(!active&&!success&&['queue','elite'].includes(mode)&&
      (p.pick?.kind==='roamLanding'||(!Number.isInteger(p.pick?.ch)&&p.pick?.zone==null))){
     F.intercept=!!hold;F.note='等待队列中可达的目标';return;
   }
   F.intercept=!!(active||custom||hold);
   let dest, restart=false,reason=enabled&&p.far?'领航待命（远期）':'等待目标',zone=null;
   if(success){
     dest=hold.landHome;reason='返回原章';
     if(!Number.isInteger(dest?.ch)||dest.ch===a.chapter){await savePark(null);F.intercept=!!custom;return}
   }else if(active){
     if(!hold)await savePark({owner,n:p.n,landHome:p.here});
     reason=({here:'等待捕获',stay:'本章命中',go:'前往等待点',wait:'等待窗口',move:'转场定位',reroll:'重抽遭遇',keep:'保留序号',none:'暂时无可达目标'})[p.kind]||'跟踪';
     if(['move','go','reroll'].includes(p.kind)){dest=p.dest;restart=dest?.ch===a.chapter}
     if((p.kind==='keep'||p.kind==='none')&&p.park&&!a.league){dest=p.park;reason='联盟保号'}
     if(a.league&&p.kind==='none'&&p.park&&a.nodes?.length&&a.node>=a.nodes.length-2){dest=p.park;restart=true}
   }else if(custom){
     if(['queue','elite'].includes(mode)){dest=p.pick;zone=p.pick?.zone;if(zone==null&&dest?.ch===a.chapter){restart=a.node>p.after&&p.after>=0;if(!restart)dest=null}}
     else {
       const mark=mode==='steps'?Math.max(1,+pref.replaySteps||7)-1:mode==='items'?p.itemAfter:p.after;
       const passed=(a.node||0)+(mode==='steps'?p.off:0)>mark;
       if(passed&&(mark>=0||mode==='items'&&p.wants)){dest=p.first||p.here;restart=true}
     }
     reason=dest?'自定义追捕':'等待目标节点';
   }
   F.note=reason+(p.n==null?'':' · #'+p.n);
   if(!F.intercept||Date.now()-lastMove<4000)return;
   const key=active&&!success&&(p.berry||p.catchBerry);
   if(!dest&&!key)return;
   await F.exclusive(active||hold?'shiny-steer':'hunt-queue',async guard=>{
     const check=()=>{
       guard();
       if(isShinySteerDisabledByOrder(F.save)){F.intercept=false;throw Error('首页优先排程已停用闪光领航');}
       if(configChanged()){F.intercept=false;throw Error('配置已更改');}
     };
     const act=R.actions(check,msg=>{F.note=msg});check();
     if(key&&pref.enhancedBerry&&P.pilot.state.active&&P.pilot.config.snackOn&&P.pilot.config.snackList.includes(key)){
       const st=P.pilot.state,c=P.pilot.config,ok=P.snacks.reason(F.save,c,st,key);
       if(ok.ready&&!st.pending){
         // 领航独立标记任务，扣量和回执仍由 pilot.reserveUse 写入同一份 st。
         let snackPreempted=false;
         try{await P.snacks.step({s:F.save,c:{...c,snackList:[key]},st,taskState:{},act,read:R.read,check,note:x=>{F.note=x}})}
         catch(err){if(err?.ugPreempted){snackPreempted=true;F.intercept=false;}throw err;}
         finally{if(!snackPreempted)lastMove=Date.now()}
         return;
       }
     }
     if(!dest||(!Number.isInteger(dest.ch)&&zone==null))return;
     const sig=[owner,mode,targets,a.chapter,s.wildN,a.node,zone,dest.ch,dest.cx].join(':');
     const attempted=()=>{tries=stamp===sig?tries+1:1;stamp=sig;lastMove=Date.now()};
     let moved=false,attemptedMove=false,preempted=false;
     const canTravel=()=>{
       if(!valid())preempted=true;
       return !preempted;
     };
     try{
       if(!canTravel())return;
       if(stamp===sig&&tries>=3){
         tries=0;stamp='';F.intercept=false;await savePark(null);
         if(custom){
           const updated=await updateHunt({huntMode:'pilot'});
           if(updated===false)return;
         }
         if(enabled){
           backoffUntil=Date.now()+60000;
           F.note=backoffNote;
         }else if(custom){
           F.note='自定义追捕连续 3 次无进展，已切回原版';
         }
         return;
       }
       attemptedMove=true;
       if(zone==null&&pref.fastWrite&&!a.league){
         moved=await chrome.runtime.sendMessage({type:'PCC21_FAST',owner,ch:dest.ch,restart,from:a.chapter})===true;
         check();
         if(!moved&&!canTravel())return;
       }
       if(!moved){
         const target=zone==null?dest:{...dest,kind:dest.kind==='raid'?'raid':'zone',chapter:dest.chapter||'目标战'};
         moved=await act.travel(target,restart,false,canTravel);
       }
     }catch(err){
       preempted ||= err?.ugPreempted||err?.deferred||/操作权变化|首页优先排程已停用闪光领航|配置已更改/.test(err?.message);
       throw err;
     }finally{
       // 弹窗或手动切页也可能让 travel 直接返回，快写和地图回退合计一次。
       if(attemptedMove&&!moved&&!preempted){
         preempted=Q.isPilotBusy?.()||!valid();
         // 复用提交时的互斥锁、租约、排程与配置检查，保留 travel 自身的错误。
         if(!preempted){
           try{check()}catch{preempted=true}
         }
       }
       if(preempted)F.intercept=false;
       if(attemptedMove&&!preempted)attempted();
       if(moved){tries=0;stamp=''}
     }
     if(success&&moved){await savePark(null);F.intercept=!!custom}
   });
 },950);
})(PCC);
