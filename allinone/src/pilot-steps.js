/* 所有实际操作只使用当前游戏页面的可见控件。每次提交前核验状态，每次提交后等存档或界面确认。 */
((P)=>{
 'use strict';
 const document=window.document, q=sel=>document.querySelector(sel), qa=sel=>Array.from(document.querySelectorAll(sel));
 const id=x=>CSS.escape(String(x)), sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const free=el=>el&&el.isConnected&&!el.disabled&&el.getAttribute('aria-disabled')!=='true';
 const shown=el=>free(el)&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
 const select=(sel)=>qa(sel).find(shown);
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>String(v)===String(b[i]));
 const modal=()=>q('#modal-root .modal,dialog[open]');
 const getScreen=()=>q('.screen.active')?.id.replace('screen-','');
 const read=()=>P.save.read();
 const TEAM_APART_FALLBACK=[[643,[64602]],[644,[64601]]];
 const SINGLE_FORMS_FALLBACK=[386,479,487,492,493,641,642,645,646,648,649,720];
 const teamApart=(a,b)=>{
   const rules=Array.isArray(P.data?.teamApart)?P.data.teamApart:TEAM_APART_FALLBACK;
   const x=+a,y=+b;
   return rules.some(([k,list])=>{const ls=Array.isArray(list)?list:[list];return (x===+k&&ls.includes(y))||(y===+k&&ls.includes(x));});
 };
 const isSingleBase=base=>{
   const list=Array.isArray(P.data?.forms?.single)?P.data.forms.single:SINGLE_FORMS_FALLBACK;
   return list.includes(+base);
 };
 const foldMon=s=>String(s||'').replace(/[\uFF01-\uFF5E]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).toLowerCase();
 const normMon=s=>foldMon(s).replace(/\s+/g,'');
 const escRe=s=>String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const ALT_NAME_ALIASES={
   17201:['Spiky-eared Pichu','Pichu (Troizépi)'],
   64601:['Black Kyurem','Kyurem Noir'],
   64602:['White Kyurem','Kyurem Blanc'],
   72001:['Hoopa Unbound','Hoopa Déchaîné']
 };
 const baseIdOf=monId=>{
   const n=+monId;
   if(!Number.isFinite(n)||n<=0)return n;
   const b1=P.dex?.baseOf?+P.dex.baseOf(n):n;
   if(Number.isFinite(b1)&&b1>0&&b1!==n)return b1;
   const sp=P.data?.species?.[n];
   const num=Array.isArray(sp)?+sp[5]:+(sp?.num||0);
   if(Number.isFinite(num)&&num>0&&num!==n)return num;
   const b2=globalThis.MegaDexOverlay?.baseSpeciesId?+globalThis.MegaDexOverlay.baseSpeciesId(n):n;
   if(Number.isFinite(b2)&&b2>0&&b2!==n)return b2;
   if(n>=90000)return n%1000;
   if(n>=70000&&n<90000){
     const gen6=(n>=71001&&n<=71009)||(n>=71101&&n<=71109)||(n>=72001&&n<=72009);
     return gen6?Math.floor(n/100):Math.floor((n-70000)/10);
   }
   return n>1000?Math.floor(n/100):n;
 };
 const rawNamesOf=(monId,allowFallback=false)=>{
   const n=+monId,out=new Set(),ov=globalThis.MegaDexOverlay;
   const push=v=>{
     const s=String(v||'').trim();
     if(s&&s!=='#'+n&&s!==String(n))out.add(s);
   };
   const sp=P.data?.species?.[n];
   if(Array.isArray(sp))push(sp[0]);
   else if(sp&&typeof sp==='object'){push(sp.name);push(sp.zh);push(sp.en);push(sp.fr);}
   if(P.dex&&typeof P.dex.name==='function'){
     const hasExact=typeof P.dex.has!=='function'||P.dex.has(n);
     if(hasExact||allowFallback)push(P.dex.name(n));
   }
   if(ov){
     if(ov.MEGAS_BY_ID?.[n]?.name)push(ov.MEGAS_BY_ID[n].name);
     if(ov.FORM_NAMES&&Object.prototype.hasOwnProperty.call(ov.FORM_NAMES,n))push(ov.FORM_NAMES[n]);
     if(ov.SPECIES_NAMES?.[n])push(ov.SPECIES_NAMES[n]);
     else if(allowFallback&&typeof ov.speciesName==='function')push(ov.speciesName(n));
   }
   if(ALT_NAME_ALIASES[n])for(const a of ALT_NAME_ALIASES[n])push(a);
   return [...out];
 };
 const siblingIdsOf=(targetId,baseId,dexNum)=>{
   const ids=new Set(),ov=globalThis.MegaDexOverlay;
   const addIfRelated=(rawId,knownBase)=>{
     const n=+rawId;
     if(!Number.isFinite(n)||n<=0||n===targetId)return;
     const b=knownBase!=null?+knownBase:baseIdOf(n);
     if(b===baseId||(dexNum>0&&b===dexNum))ids.add(n);
   };
   const fb=P.data?.forms?.base;
   if(fb&&typeof fb==='object')for(const k of Object.keys(fb))addIfRelated(k,fb[k]);
   const sp=P.data?.species;
   if(sp&&typeof sp==='object')for(const k of Object.keys(sp)){
     const n=+k;
     if(n>1000||n===baseId||n===dexNum)addIfRelated(n,null);
   }
   if(ov?.FORM_NAMES)for(const k of Object.keys(ov.FORM_NAMES))addIfRelated(k,null);
   if(ov?.MEGAS_BY_ID)for(const k of Object.keys(ov.MEGAS_BY_ID))addIfRelated(k,ov.MEGAS_BY_ID[k]?.baseId);
   for(const k of Object.keys(ALT_NAME_ALIASES))addIfRelated(k,null);
   return [...ids];
 };
 const formTagOf=(altNorm,baseNorms)=>{
   const m=/\(([^()]+)\)$/.exec(altNorm);
   if(m&&m[1])return m[1];
   for(const bn of baseNorms){
     if(!bn||!altNorm.includes(bn)||altNorm===bn)continue;
     const stripped=altNorm.replace(bn,'').replace(/^[-–—:·]+|[-–—:·]+$/g,'');
     if(stripped&&stripped!==altNorm)return stripped;
   }
   return '';
 };
 const monCardText=el=>{
   const head=el?.querySelector?.('.dc-head'),genus=el?.querySelector?.('.dc-id .genus');
   return (head||genus)?`${head?.textContent||''} ${genus?.textContent||''}`:(el?.textContent||'');
 };
 const matchesMonText=(text,monId)=>{
   const fold=foldMon(text), compact=fold.replace(/\s+/g,'');
   if(!compact)return false;
   const targetId=+monId;
   if(!Number.isFinite(targetId)||targetId<=0)return false;
   const baseId=baseIdOf(targetId);
   const rawNum=P.dex?.num?+P.dex.num(targetId):NaN;
   const dexNum=(Number.isFinite(rawNum)&&rawNum>0&&rawNum<=1000)?rawNum:baseId;
   const isAlt=targetId!==baseId;

   const baseNorms=[...new Set(rawNamesOf(baseId,true).map(normMon).filter(Boolean))];
   const baseSet=new Set(baseNorms);
   const rawTargetNorms=[...new Set(rawNamesOf(targetId,!isAlt).map(normMon).filter(Boolean))];
   const exactNorms=isAlt?rawTargetNorms.filter(n=>!baseSet.has(n)):rawTargetNorms;
   const targetNameSet=new Set(exactNorms);
   const targetTags=new Set(isAlt?exactNorms.map(n=>formTagOf(n,baseNorms)).filter(Boolean):[]);

   const hasIdToken=n=>Number.isFinite(n)&&n>0&&new RegExp('(?:#|n°|no\\.|(?:^|[^a-z])no\\b)\\s*0*'+n+'(?!\\d)').test(fold);
   const hasFormTag=tag=>!!tag&&new RegExp('[·•]'+escRe(tag)+'(?![a-z0-9\\u4e00-\\u9fff])').test(compact);
   const isMegaLike=n=>Boolean(P.dex?.isMega?.(n)||globalThis.MegaDexOverlay?.isMegaId?.(n));

   const siblings=siblingIdsOf(targetId,baseId,dexNum);
   let hasMegaSibling=false, hasPrimalSibling=false;
   for(const sibId of siblings){
     if(sibId>1000&&hasIdToken(sibId))return false;
     const sibIsAlt=sibId!==baseId;
     const sibNames=[...new Set(rawNamesOf(sibId,!sibIsAlt).map(normMon).filter(Boolean))];
     for(const sn of sibNames){
       if(!sn||targetNameSet.has(sn))continue;
       if(exactNorms.some(tn=>tn.includes(sn)))continue;
       if(compact.includes(sn))return false;
       if(sibIsAlt){
         const stag=formTagOf(sn,baseNorms);
         if(stag&&!targetTags.has(stag)&&hasFormTag(stag))return false;
       }
     }
     if(isMegaLike(sibId)){
       if(sibId===73821||sibId===73831)hasPrimalSibling=true;
       else hasMegaSibling=true;
     }
   }
   if(!isMegaLike(targetId)){
     if(hasMegaSibling&&/(?:méga|mega)(?!ball|stone|gem|ring|punch|drain|horn|kick)/.test(compact))return false;
     if(hasPrimalSibling&&/(?:primo|primal)/.test(compact))return false;
   }

   const hasBaseOrDex=baseNorms.some(bn=>compact.includes(bn))||hasIdToken(dexNum);
   if(isAlt&&exactNorms.length>0){
     if(exactNorms.some(en=>compact.includes(en)))return true;
     if(hasIdToken(targetId))return true;
     if(hasBaseOrDex&&[...targetTags].some(hasFormTag))return true;
     if(isMegaLike(targetId)&&hasBaseOrDex){
       const isPrimal=targetId===73821||targetId===73831;
       const megaSibs=siblings.filter(isMegaLike);
       if(isPrimal&&/(?:原始|primo|primal)/.test(compact))return true;
       if(!isPrimal&&/(?:méga|mega)(?!ball|stone|gem|ring|punch|drain|horn|kick)/.test(compact)){
         if(megaSibs.length===0)return true;
         const wantX=exactNorms.some(en=>en.endsWith('x'));
         const wantY=exactNorms.some(en=>en.endsWith('y'));
         const hasX=/(?:^|[\s\-·•])x(?:$|[\s?？!！.,)\]])/.test(fold)||/(?:méga|mega)x(?![a-z])/.test(compact);
         const hasY=/(?:^|[\s\-·•])y(?:$|[\s?？!！.,)\]])/.test(fold)||/(?:méga|mega)y(?![a-z])/.test(compact);
         if(wantX&&hasX&&!hasY)return true;
         if(wantY&&hasY&&!hasX)return true;
       }
     }
     return false;
   }

   return Boolean(exactNorms.some(en=>compact.includes(en))||hasBaseOrDex||hasIdToken(targetId));
 };
 const stop=message=>{throw Error(message);};
 // 所有游戏动作共用一次操作的最早开始时间。固定最短间隔只负责限速，提交前后还会核对控件和状态。
 let lastAction=0,lastFood=0;
 const interval=()=>Math.max(400,Math.min(3000,Math.round(+P.pilot?.config?.pace||650)));
 const human=()=>P.pilot?.config?.paceStyle==='human';
 const point=el=>{
   const r=el.getBoundingClientRect(),fraction=()=>human()?.4+.2*Math.random():.5;
   return {x:r.x+r.width*fraction(),y:r.y+r.height*fraction()};
 };
 function clickControl(el){
   if(!human()||!el.matches('button'))return el.click();
   const p=point(el);
   el.dispatchEvent(new MouseEvent('click',{view:window,bubbles:true,cancelable:true,composed:true,clientX:p.x,clientY:p.y,detail:1}));
 }
 async function gap(check){
   check();
   const until=human()?Math.max(lastAction+interval(),performance.now())+90+Math.random()*280:lastAction+interval();
   while(performance.now()<until){await sleep(Math.max(5,Math.min(125,until-performance.now())));check();}
   check();
 }
 function touch(){lastAction=performance.now();}
 function submit(check,fn){check();touch();fn();}


 function isOfflineRecapModal(dialog){
   if(!dialog||!dialog.matches('#modal-root .modal.dexcard-modal.oc-modal:not(.ug-back):not(.mon-modal):not(.up-modal):not(.dp-modal):not(.mkc-modal):not(.gf-modal):not(.ev-modal):not(.dev-modal)'))return false;
   if(dialog.querySelector('.rel-btn,.dc-candy,[data-price],.danger,input,select,.evo-recap'))return false;
   const all=dialog.querySelectorAll('.modal-actions button'), yes=all[0];
   if(all.length!==1||!shown(yes)||!yes.matches('.gold:not(.danger)'))return false;
   const head=dialog.querySelector('.dc-head')?.textContent||'';
   if(!dialog.querySelector('.oc-facts')&&!/欢迎回来|歡迎回來|Bon retour|Welcome back|离开|離開|absent|away/i.test(head))return false;
   return true;
 }
 async function dismissOfflineRecap(){
   const dialog=modal();
   if(!isOfflineRecapModal(dialog))return false;
   const yes=dialog.querySelector('.modal-actions button.gold:not(.danger)');
   if(!shown(yes))return false;
   clickControl(yes);
   const end=Date.now()+1800;
   while(Date.now()<end&&modal()===dialog){await sleep(60);}
   if(modal()!==dialog){await sleep(100);return true;}
   return false;
 }
 function isActivePartyConfirmModal(dialog){
   if(!dialog||!dialog.matches('#modal-root .modal:not(.dexcard-modal):not(.mon-modal):not(.up-modal):not(.ev-modal):not(.dev-modal)'))return false;
   if(dialog.querySelector('.danger,.rel-btn,[data-price],input,select'))return false;
   const btns=dialog.querySelectorAll('.modal-actions button');
   if(btns.length!==2)return false;
   const primary=dialog.querySelector('.modal-actions button.primary:not(.danger)');
   const ghost=dialog.querySelector('.modal-actions button.ghost');
   if(!primary||!ghost||!shown(primary))return false;
   return /正在战斗中|正在戰鬥中|combattent|combat en ce moment|fighting right now|仍然派出|Envoyer quand même|Send anyway/i.test(dialog.textContent||'');
 }
 async function clearNotice(check,status){
   const dialog=modal();if(!dialog)return true;
   const cfg=P.pilot.config;
   if(!dialog.matches('#modal-root .modal.dexcard-modal:not(.mon-modal):not(.up-modal):not(.ev-modal):not(.dev-modal)'))return false;
   const gem=dialog.classList.contains('gf-modal');
   const isOfflineOrSystem=typeof dialog.matches==='function'&&dialog.matches('.oc-modal,.ug-back,.dp-modal,.mkc-modal,.nw-modal');
   const addonAssist=P.mdAddon?.state?.getCfg?.(read())?.mode==='assist';
   const allowGem=Boolean(cfg.gemPopup||addonAssist);
   const allowCapture=Boolean(cfg.capturePopup||(!isOfflineOrSystem&&(addonAssist||cfg.take||cfg.send)));
   if(!(gem?allowGem:allowCapture))return false;
   const all=dialog.querySelectorAll('.modal-actions button'), yes=all[0];
   if(all.length!==1||!shown(yes)||!yes.matches('.gold:not(.danger)')||
      dialog.querySelector('.rel-btn,.dc-candy,.evo-recap,[data-price],.danger,input,select'))return false;
   await gap(check);if(!shown(yes)||modal()!==dialog||dialog.matches('.ev-modal,.dev-modal'))return !modal();
   status(gem?'确认超级石获得提示':'确认新捕获图鉴卡片');submit(check,()=>clickControl(yes));await sleep(400);check();
   return !modal();
 }
 function actions(check,status) {
   const wait=async(fn,title,ms=4600)=>{
     const end=Date.now()+ms;
     do {check(); const v=fn(); if(v)return v; await sleep(110);}while(Date.now()<=end);
     stop(title);
   };
   const click=async(el,what,opts={})=>{
     check();
     if(!opts.modal&&modal()&&!(await clearNotice(check,status)))throw Object.assign(new Error('游戏有待确认窗口，正在等待。'),{deferred:true});
     await gap(check);if(opts.before&&!opts.before())return false;
     if(opts.refind)el=opts.refind();
     if(opts.modal?q('#modal-root .ev-modal,#modal-root .dev-modal'):modal()){
       // 页面在两次动作间弹出捕获卡时，本次尚未提交，可等用户或已获授权的单按钮处理后重读。
       if(opts.before)return false;
       throw Object.assign(new Error('新窗口出现，等待重新核验。'),{deferred:true});
     }
     if(!free(el)||(!opts.nav&&!shown(el)))stop('未找到可用按钮 · '+what);
     status(what);
     if(opts.commit)opts.commit();
     submit(check,()=>P.returnScreen.submit(()=>opts.commit?el.click():clickControl(el)));
     await sleep(opts.delay??180);check();
     return true;
   };
   const screen=async (to)=>{
     check();
     if(to!=='adventure'&&!await P.returnScreen.closeBag(click))throw Object.assign(new Error('等待恢复消耗品界面。'),{deferred:true});
     P.returnScreen.visit(to);
     if(getScreen()===to)return;
     if(q('#evt-pick.open'))stop('已有队伍编辑窗口。请先处理。');
     for(let attempt=0;attempt<3;attempt++){
       check();
       if(getScreen()===to)return;
       if(modal()||document.body.classList.contains('launching')||q('.lk-fx,.capture-fx,.rc-fx')){
         throw Object.assign(new Error('等待当前页面初始化或弹窗处理完成。'),{deferred:true});
       }
       const selector='[data-screen="'+id(to)+'"]';
       const tab=()=>q('#tabs '+selector)||q(selector);
       const grpIn=tab()?.closest?.('.nav-grp-in');
       if(grpIn&&grpIn.inert){
         const head=grpIn.closest('.nav-grp')?.querySelector('.nav-grp-h');
         if(head&&shown(head))await click(head,'展开侧栏分组',{nav:true});
       }
       await click(tab(),'打开'+({raid:'活动',map:'地图',gems:'超级石',adventure:'冒险',pension:'培育屋',team:'队伍',underground:'地下通道'}[to]||to),{nav:true,refind:tab});
       const end=Date.now()+1800;
       while(Date.now()<end){
         check();
         if(getScreen()===to)return;
         if(modal()||q('.lk-fx,.rc-fx,.capture-fx'))throw Object.assign(new Error('弹窗打断了页面切换，等待处理后重试。'),{deferred:true});
         await sleep(110);
       }
     }
     stop('连续三次未能切换到指定页面，已暂停。');
   };
   const field=(el,value)=>{
     check();if(!free(el))stop('输入控件不可用。');
     el.value=String(value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
   };
   const ptr=(el,type,p,buttons)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,isPrimary:true,
     pointerType:'mouse',pointerId:19,button:0,buttons,clientX:p.x,clientY:p.y}));
   const center=point;
   async function drag(src,dst,a,b,valid=()=>true,resolveEnd=null){
     const variable=human();
     if(document.body?.classList?.contains('mon-sorting')){
       ptr(document,'pointercancel',a,0);
       await sleep(30);check();
     }
     touch();ptr(src,'pointerdown',a,1);
     try{
       ptr(document,'pointermove',{x:a.x+11,y:a.y+2},1);
       if(variable){
         const n=7+Math.floor(Math.random()*5);
         for(let i=1;i<n;i++){
           await sleep(19+Math.random()*13);check();
           const curEnd=(resolveEnd&&resolveEnd())||b;
           if((!resolveEnd&&!shown(dst))||modal()||!valid())stop('换队期间界面发生变化，已暂停。');
           const u=i/n,t=u*u*(3-2*u);
           ptr(document,'pointermove',{x:a.x+11+(curEnd.x-a.x-11)*t,y:a.y+2+(curEnd.y-a.y-2)*t},1);
         }
       }else{
         await sleep(20);check();
       }
       const end=(resolveEnd&&resolveEnd())||b;
       ptr(document,'pointermove',end,1);ptr(document,'pointerup',end,0);
     }catch(e){ptr(document,'pointercancel',a,0);throw e;}
   }
   async function tap(el,before){
     await gap(check);if(before)before();if(!shown(el)||modal())stop('队伍选项不可用。');touch();
     el.scrollIntoView({block:'center'});const p=center(el);
     ptr(el,'pointerdown',p,1);ptr(el,'pointerup',p,0);await sleep(180);check();
   }
   // 培育屋与队伍共用 pc-sticky，活动编队另有一套。只操作当前列表的筛选控件。
   async function clearFilters81(where){
     const evt=where==='event';
     const scope=evt?'#evt-pick.open':where==='pen'?'#screen-pension.active #pen-pc':'#screen-team.active';
     const prefix=scope+' #'+(evt?'evt':'pc')+'-';
     const input=()=>q(prefix+'search');
     const safe=()=>!!q(scope)&&!modal()&&(evt||!q('#evt-pick.open'));
     const tapFilter=async sel=>{
       if(!safe())stop('筛选所在窗口已变化，请先处理游戏提示。');
       if(!await click(select(sel),'清除当前电脑筛选',{before:safe,refind:()=>select(sel),delay:200}))stop('电脑筛选已变化，请重新核对。');
     };
     const panel=prefix+'sf .sf-f',sort=prefix+'sf .sf-s';
     for(const toggle of [panel,sort])if(select(toggle+'[aria-expanded="true"]'))await tapFilter(toggle);
     const chips=prefix+'active button[data-clear]';
     const extChips=prefix+'active button[data-pkc-clear-ext]';
     // 仅一个条件时没有“全部清除”。窄屏还可能隐藏异色和搜索词的标签；同时兼容宝可方块/口味王扩展筛选芯片。
     const all=chips+'[data-clear="all"]';
     if(select(all))await tapFilter(all);
     for(let i=0;i<16;i++){
       if(select(chips+':not([data-clear="q"])')){await tapFilter(chips+':not([data-clear="q"])');continue;}
       if(select(extChips)){await tapFilter(extChips);continue;}
       break;
     }
     if(select(prefix+'shiny.on'))await tapFilter(prefix+'shiny.on');
     if(!evt&&select(prefix+'fav.on'))await tapFilter(prefix+'fav.on');
     const count=()=>Number(q(panel+' .sf-n')?.textContent||0);
     if(count()>0&&select(panel)){
       await tapFilter(panel);
       const reset=prefix+'sf .sf-fp button.sf-clr[data-clr="*"]';
       const anyReset=prefix+'sf .sf-fp button.sf-clr';
       if(select(reset))await tapFilter(reset);
       else if(select(anyReset))await tapFilter(anyReset);
       if(select(panel+'[aria-expanded="true"]'))await tapFilter(panel);
     }
     if(!safe()||count()>0||select(chips+':not([data-clear="q"])')||select(extChips)||select(prefix+'shiny.on')||(!evt&&select(prefix+'fav.on')))stop('当前电脑筛选仍生效，未操作队员。');
     if(input()?.value){field(input(),'');await sleep(260);check();}
   }
   async function cell(uid,event=false){
     if(event&&String(uid).startsWith('f:')){
       const m=P.friends?.map(read()).get(String(uid));
       if(!m?.lent||P.friends.reason(read(),m))stop('好友助战已撤下、已使用或地区条件不符。');
       const input=q('#evt-search');if(input?.value){field(input,'');await sleep(210);check();}
       const tab=select('#evt-seg [data-tab="lend"]');
       if(!tab)stop('当前游戏编队窗口没有好友助战入口。');
       if(!tab.classList.contains('on'))await click(tab,'查看好友助战');
       const find=()=>select('#evt-lend .pc-cell[data-uid="'+id(uid)+'"]:not(.evt-lock)');
       return await wait(find,'找不到规划中的好友助战，请刷新好友列表后重新规划。');
     }
     const m=read().mons.find(x=>x.uid===uid);if(!m)stop('队员已不在电脑中。');
     if(event){const tab=select('#evt-seg [data-tab="pc"]');if(tab&&!tab.classList.contains('on'))await click(tab,'查看自己的电脑');}
     const find=()=>select((event?'#evt-pc':'#pc-grid')+' .pc-cell[data-uid="'+id(uid)+'"]');
     await clearFilters81(event?'event':'team');
     if(find())return find();
     const input=q(event?'#evt-search':'#pc-search');
     for(const term of [...new Set(event?[String(P.dex.num(m.id)),P.dex.name(m.id),'']:[String(m.id),String(P.dex.num(m.id)),P.dex.name(m.id),''])]){
       if(!input)break;
       field(input,term);await sleep(260);check();if(find())return find();
     }
     stop('筛选已清空，仍找不到 '+P.dex.name(m.id)+'，请确认队员是否在寄放、探险或其他活动中。');
   }
   async function underground(){
     await screen('underground');
     const tab=q('#ug-root [data-ug-tab="exp"]');
     if(shown(tab)&&!tab.classList.contains('on'))await click(tab,'查看探险槽位');
     await wait(()=>q('#ug-root .ug'),'没有读取到地下通道。');
   }
   async function dismissPaidBay(bay,waitMs=0){
     const findPaid=()=>select('#ug-root [data-ug-paid="'+bay+'"]');
     const findLegacy=()=>select('#modal-root .ug-back .modal-actions button.gold');
     const findIdle=()=>select('#ug-root [data-ug-slot="'+bay+'.0"]');
     let paid=findPaid(),legacy=paid?null:findLegacy();
     if(!paid&&!legacy&&waitMs>0){
       const end=Date.now()+waitMs;
       while(Date.now()<end){
         check();
         paid=findPaid();
         if(paid)break;
         legacy=findLegacy();
         if(legacy)break;
         if(findIdle())return false;
         await sleep(60);
       }
     }
     if(paid){
       await click(paid,'确认第 '+(bay+1)+' 洞收获',{
         refind:findPaid,
         before:()=>!!findPaid()
       });
       const end=Date.now()+3000;
       while(Date.now()<end){
         check();
         if(!findPaid())break;
         await sleep(60);
       }
       return true;
     }
     if(legacy){
       await click(legacy,'确认地下通道奖励',{modal:true});
       return true;
     }
     return false;
   }
   async function editBay(bay,want){
     const team=()=>read()?.eventTeams?.['under:'+bay]||[];
     if(same(team(),want))return;
     if(q('#evt-pick.open'))stop('已有编队窗口。');
     await dismissPaidBay(bay);
     await click(select('#ug-root [data-ug-slot="'+bay+'.0"]'),'为第 '+(bay+1)+' 洞编队');
     await wait(()=>q('#evt-pick.open #evt-team'),'没有打开地下编队。');
     const cells=()=>qa('#evt-team .slot.filled[data-uid]').map(x=>x.dataset.uid);
     if(!same(cells(),team()))stop('编队界面与存档不一致。');
     // 先确认未上阵成员能在无筛选的列表中找到，再改动原队。
     for(const uid of want)if(!team().includes(uid))await cell(uid,true);
     // 先移出不在当前顺序的成员，随后逐一按 UID 填充。
     let keep=0;while(keep<team().length&&team()[keep]===want[keep])keep++;
     for(const uid of team().slice(keep).reverse()){
       await tap(q('#evt-team .slot[data-uid="'+id(uid)+'"]'));
       await wait(()=>!team().includes(uid),'游戏没有确认队员移出。');
     }
     for(const uid of want.slice(keep)){
       const el=await cell(uid,true);
       await tap(el);await wait(()=>team().includes(uid),'游戏未接受队员，可能已有同种或另一只超级形态。');
     }
     if(!same(team(),want)||!same(cells(),want))stop('上阵顺序与规划不符，未派出。');
     const search=q('#evt-search');if(search?.value)field(search,'');
     await click(select('#evt-pick.open [data-evt-close]'),'确认三名队员');
     await wait(()=>!q('#evt-pick.open'),'请关闭地下编队。');
   }
   async function scene(selector) {
     const end=Date.now()+11000;
     await sleep(400);
     while(Date.now()<end){
       check();
       const fx=q(selector);if(!fx)return;
       const skip=fx.querySelector('.fx-skip'), more=fx.querySelector('.rc-tap');
       if(shown(skip)&&!skip.dataset.gone)await click(skip,'完成游戏演出');
       else if(more && Number(getComputedStyle(more).opacity)>.5){
          await gap(check);if(more.isConnected)submit(check,()=>clickControl(more));await sleep(260);
       }
       await sleep(120);
     }
     if(q(selector))stop('请点游戏画面完成演出。');
   }
   async function wear(action) {
     const {kind,key,uid,to,from,shiny}=action;
     const mon=()=>read().mons.find(x=>x.uid===uid);
     if(mon()?.id===to)return;
     if(mon()?.id!==from||!!mon().shiny!==shiny)stop('个体状态已变化，暂不装卸。');
     const invOf=(s,k,sh)=>{
       if(P.mega&&typeof P.mega.inventory==='function')return P.mega.inventory(s,k,sh);
       const pair=s?.mega?.[sh?'s':'g']?.[k];
       const count=i=>Math.max(0,Math.floor(Number(pair?.[i])||0));
       return {ready:count(0),used:count(1)};
     };
     const inventory=invOf(read(),key,shiny);
     if(kind!=='on')stop('游戏不支持取回超级石，请重新规划。');
     {
       if(!inventory.ready)stop('对应颜色的超级石不足。');
       await screen('gems');
       const toggle=select('#screen-gems .gm-seg [data-v="'+(shiny?'shiny':'normal')+'"]');
       if(!toggle?.classList.contains('on'))await click(toggle,'切换对应颜色的石盒');
       const stone=select('#screen-gems .gm-cell.ready[data-g="'+id(key)+'"]');
       await click(stone,'选择'+P.dex.itemName(key));
       const base=select('#screen-gems .gm-base:not(.off)[data-base="'+id(uid)+'"]');
       if(!q('#screen-gems .gm-cell.ready.sel[data-g="'+id(key)+'"]')||mon()?.id!==from)stop('超级石或个体发生变化。');
       if(!await click(base,'给'+P.dex.name(from)+'装上'+P.dex.itemName(key),{
         before:()=>!!q('#screen-gems .gm-cell.ready.sel[data-g="'+id(key)+'"]')&&mon()?.id===from&&!!mon()?.shiny===!!shiny
       }))stop('确认前石头或个体发生变化。');
       await wait(()=>mon()?.id===to,'游戏没有确认超级进化。',9000);
       await scene('.lk-fx.lk-mega');
     }
     if(mon()?.id!==to)stop('形态校验没有通过。');
   }
   function bayStart(bay){return +(q('#ug-root select[data-ug-from="'+bay+'"]')?.value||1);}
   async function stageBay(row){
     await dismissPaidBay(row.bay);
     await editBay(row.bay,row.team.map(m=>m.uid));
     const selectFrom=q('#ug-root select[data-ug-from="'+row.bay+'"]');
     if(!selectFrom&&!q('#ug-root .ug-bay[data-bay="'+row.bay+'"]'))stop('未找到第 '+(row.bay+1)+' 洞，无法上阵。');
     if(selectFrom&&+selectFrom.value!==row.from){
       if(![...selectFrom.options].some(o=>+o.value===row.from&&!o.disabled))stop('起点尚未开放。');
       field(selectFrom,row.from);
       await sleep(300);
     }
     if(bayStart(row.bay)!==row.from)stop('游戏未应用方案的出发层。');
   }
   async function depart(row,validate){
     const bay=row.bay,ids=row.team.map(m=>m.uid), before=read().under?.n||0;
     validate(false);
     for(const act of row.changes){
       check();validate(false);await wear(act);
     }
     if(modal()&&!(await dismissOfflineRecap())&&!await clearNotice(check,status))stop('装卸后有游戏提示，请确认后再次启动。');
     validate(true);
     await underground();
     await stageBay(row);
     const go=await wait(()=>select('#ug-root [data-ug-go="'+bay+'"]'),'出发按钮不可用。');
     validate(true);
     if(bayStart(bay)!==row.from||!same(read().eventTeams?.['under:'+bay]||[],ids))stop('出发层或人选已变化，未派出。');
     if(modal()&&!(await dismissOfflineRecap()))stop('游戏有待处理提示，出发前已暂停。');
     const submitted=await click(go,'派出第 '+(bay+1)+' 洞 · 第 '+row.from+' 层',{
       refind:()=>select('#ug-root [data-ug-go="'+bay+'"]'),
       before:()=>{validate(true);return bayStart(bay)===row.from&&same(read().eventTeams?.['under:'+bay]||[],ids);}
     });
     if(!submitted)stop('队伍、起点或游戏提示发生变化，未提交派遣。');
     let fresh=null, confirmedActiveParty=false;
     const end=Date.now()+25000;
     while(Date.now()<=end){
       check();
       fresh=read().under?.slots?.find(x=>x.bay===bay);
       if(fresh)break;
       if(!confirmedActiveParty){
         const dlg=modal();
         if(isActivePartyConfirmModal(dlg)){
           confirmedActiveParty=true;
           const primary=dlg.querySelector('.modal-actions button.primary:not(.danger)');
           await click(primary,'确认派出当前冒险队成员',{
             modal:true,
             refind:()=>{const d=modal();return isActivePartyConfirmModal(d)?d.querySelector('.modal-actions button.primary:not(.danger)'):null;},
             before:()=>!read().under?.slots?.find(x=>x.bay===bay)&&isActivePartyConfirmModal(modal())
           });
           continue;
         }
       }
       await sleep(110);
     }
     if(!fresh)stop('派遣未获确认，已停止以避免重复操作。');
     if(!same(fresh.team||[],ids)||fresh.theme!==row.theme||(+fresh.from||1)!==row.from||(read().under.n||0)<=before)stop('游戏返回的队伍与方案不一致，请检查已派出的队伍。');
     return fresh;
   }
   async function take(row){
     await underground();
     const slot=()=>read().under?.slots?.find(x=>String(x.id??x.start)===String(row.id)&&x.bay===row.bay);
     if(!slot()||!(slot().end<=P.now()||slot().recalled!=null))stop('这支探险队还不能领取。');
     const button=await wait(()=>select('#ug-root [data-ug-take="'+row.bay+'"]'),'领取按钮尚未出现。');
     if(!slot())stop('队伍发生变化。');
     const taken=await click(button,'领取第 '+(row.bay+1)+' 洞奖励',{
       refind:()=>select('#ug-root [data-ug-take="'+row.bay+'"]'),
       before:()=>!!slot()&&(slot().end<=P.now()||slot().recalled!=null)
     });
     if(!taken)stop('领回条件改变，请核对坑洞。');
     await wait(()=>!slot(),'没有确认队伍已返回，未重试。',12000);
     await sleep(120);
     await dismissPaidBay(row.bay,1200);
   }
   async function settleFood(){
     if(!lastFood)return;
     await sleep(250);check();lastFood=0;
   }
   async function penChange(job,valid){
     const uid=String(job.uid),housing=()=>P.rotation.guests(read()),allInPen=()=>P.rotation.residents(read());
     const isHome=()=>housing().some(m=>String(m.uid)===uid);
     const swapSel='#pen-grid .picked,#pen-res .pen-guest.swap,#pen-sup .pen-guest.swap';
     await screen('pension');
     await settleFood();
     // 游戏的寄放名单和电脑格子是分开刷新的，收完一批蛋时，空栏可能仍处于「与住客互换」状态。
     const stale=()=>q('#pen-grid.pen-full')&&housing().length<P.nursery.analyze(read(),P.now()).slotsOpen;
     if(stale()||q(swapSel)){
       if(!valid())return false;
       await screen('team');await screen('pension');
     }
     if(q(swapSel)){
       const reset=select('#pen-tabs [data-pen-tab="egg"]');
       if(reset)await click(reset,'退出培育屋互换选择');
     }
     const tab=select('#pen-tabs [data-pen-tab="res"]:not(.on)');
     if(tab)await click(tab,'查看寄放栏位');
     const located=()=>select('#pen-res .pen-guest[data-uid="'+id(uid)+'"]');
     if(!valid())return false;
     if(q(swapSel))stop('请先结束培育屋的互换选择。');
     if(job.kind==='out'){
       const m=housing().find(x=>String(x.uid)===uid);
       if(!m||uid===job.keeper||P.rotation.ditto(m)&&allInPen().filter(P.rotation.ditto).length<=1)return false;
       const first=await click(located(),'领回 '+P.dex.name(m.id),{refind:located,before:()=>valid()&&!q(swapSel)});
       if(!first)return false;
       if(!isHome())return true;
       await wait(()=>!isHome()||modal(),'没有确认是否已回到电脑。');
       if(!isHome())return true;
       const dlg=modal(),btns=Array.from(dlg.querySelectorAll('.modal-actions button'));
       const ok=btns.find(x=>!x.classList.contains('ghost')), txt=dlg.textContent.replace(/\s/g,'');
       if(btns.length!==2||!ok||!shown(ok)||!btns.some(x=>x.classList.contains('ghost'))||
         dlg.querySelector('.danger,.rel-btn,[data-price],input,select')||
         !/^(领回|領回|取回|Reprendre|Récupérer|Retrieve|Withdraw|Take back)$/i.test(ok.textContent.trim())||
         !matchesMonText(dlg.textContent,m.id)||!/电脑|電腦|PC|[Pp]ension/.test(txt))
         stop('领回提示无法确认，已保留窗口。');
       if(!await click(ok,'确认领回 '+P.dex.name(m.id),{modal:true,before:()=>modal()===dlg&&isHome()&&valid()}))return false;
       await wait(()=>!isHome()&&read()?.mons?.some(m=>String(m.uid)===uid),'尚未确认领回，请检查电脑容量。');
     }else{
       const m=read()?.mons?.find(x=>String(x.uid)===uid);
       if(!m||isHome())return false;
       const get=()=>select('#pen-pc .pc-cell[data-uid="'+id(uid)+'"]');
       const prev=q('#pen-pc input[type="search"]')?.value||'';
       try{
         await clearFilters81('pen');
         for(const term of [...new Set([String(m.id),String(P.dex.num(m.id)),P.dex.name(m.id),''])]){
           if(get())break;
           const input=q('#pen-pc input[type="search"]');if(!input)break;
           field(input,term);await sleep(300);check();
         }
         if(!get())stop('找不到 '+P.dex.name(m.id)+'，请检查培育屋的电脑筛选。');
         if(stale()){
           await sleep(750);check();await screen('team');await screen('pension');
           if(!valid())return false;
         }
         if(stale()||get()?.dataset.out||q(swapSel))stop('培育屋电脑显示与空位不一致，未进行寄放。');
         const ok=await click(get(),'寄放 '+P.dex.name(m.id),{refind:get,before:()=>valid()&&!stale()&&!get()?.dataset.out&&!q(swapSel)});
         if(!ok)return false;
         // 支援候选物种点击后会进入「选择放入位置」模式，需点击住客栏位的 button[data-put="res"]
         if(!isHome()){
           const findPutRes=()=>select('#pen-res button[data-put="res"],#pen-mini button[data-put="res"],#screen-pension button[data-put="res"]');
           const deadline=Date.now()+900;
           while(Date.now()<deadline&&!isHome()&&!findPutRes()){await sleep(90);check();}
           if(!isHome()&&findPutRes()){
             const placed=await click(findPutRes(),'放入住客栏位 · '+P.dex.name(m.id),{refind:findPutRes,before:()=>valid()&&!isHome()&&!!findPutRes()});
             if(!placed)return false;
           }
         }
         await wait(isHome,'游戏尚未确认寄放 '+P.dex.name(m.id)+'。');
       }finally{
         const el=q('#pen-pc input[type="search"]');
         if(el&&el.value!==prev&&!modal())field(el,prev);
       }
     }
     if(!allInPen().some(x=>String(x.uid)===job.keeper)&&job.uid!==job.keeper&&job.want?.includes(job.keeper)&&job.kind!=='out')
       stop('百变怪状态变化，请检查寄放栏。');
     return true;
   }
   // 冒险页「消耗品」只接受增益果。与培育屋、商店及背包详情中的控件分开。
   async function eatBerry(key,kind,allowed){
     check();
     const defs=P.data.buffs,def=defs?.berries?.[key];
     if(!def||def.family!==kind||typeof allowed!=='function')return false;
     const lifetime=+defs.min*60000,limit=+defs.stack*lifetime;
     if(!(lifetime>0&&limit>=lifetime))return false;
     const first=read(),before=Number(first?.items?.[key]||0);
     const side=first?.link?.side,prior=first?.buffs?.[kind],until=+prior?.until||0;
     const busy=()=>modal()||q('#evt-pick.open,.lk-fx,.rc-fx,.capture-fx,.evo-fx');
     const ready=()=>{
       check();
       const s=read(),cur=s?.buffs?.[kind],now=P.now();
       if(!s||busy()||s.adv?.pending||s.link?.side!==side||!Number.isInteger(before)||before<=0||+s.items?.[key]!==before)return false;
       if((+cur?.until||0)!==until||prior?.key!==cur?.key)return false;
       if(until>now&&(cur?.key!==key||until+lifetime>now+limit))return false;
       return !!allowed();
     };
     if(!ready())return false;
     await screen('adventure');
     if(!ready()||getScreen()!=='adventure')return false;
     const panel='#screen-adventure.active #bag-panel';
     const fold=expanded=>select(panel+' .bag-box > .zone-head.foldable[aria-expanded="'+String(expanded)+'"]');
     const item=()=>select(panel+' .bag-grid > button.bag-cell.berry:not(.empty)[data-k="'+id(key)+'"]');
     const onPage=()=>getScreen()==='adventure'&&!P.returnScreen.interrupted();
     const head=fold(false),ticket=P.pilot.state.returnTarget;
     let expanded=false;
     try{
       if(head){
         expanded=await click(head,'展开消耗品',{refind:()=>fold(false),before:()=>onPage()&&ready()&&!!fold(false),
           commit:()=>{if(ticket)ticket.foldBag=true;}});
         if(!expanded)return false;
       }
       const end=Date.now()+2400;
       while(Date.now()<end&&!item()){
         if(!onPage()||!ready())return false;
         await sleep(120);
       }
       if(!onPage()||!ready())return false;
       if(!item())stop('冒险页没有显示对应的增益树果，未消耗。');
       const submitted=await click(item(),'使用一颗'+P.dex.itemName(key),{
         refind:item,before:()=>onPage()&&ready()&&item()?.dataset.k===key,
         commit:()=>P.pilot.reserveUse('snack',key,before)
       });
       if(!submitted)return false;
       await wait(()=>{
         const s=read(),cur=s?.buffs?.[kind];
         return (+s?.items?.[key]||0)===before-1&&cur?.key===key&&cur.until>until&&cur.until>P.now()&&s?.link?.side===side;
       },'未同时确认树果消耗和增益效果，已暂停以免重复使用。',6500);
       return true;
     }finally{
       if(!ticket&&expanded&&onPage()&&!busy()&&fold(true)){
         await click(fold(true),'恢复消耗品的折叠状态',{refind:()=>fold(true),before:()=>onPage()&&!busy()&&!!fold(true)});
       }
     }
   }
   async function nursery(kind,x,allowed){
     await screen('pension');
     const tab=q('#pen-tabs [data-pen-tab="egg"]');
     if(shown(tab)&&!tab.classList.contains('on'))await click(tab,'打开孵化器');
     if(!allowed?.())return false;
     if(kind==='egg'){
       await settleFood();
       const find=()=>read()?.pension?.eggs?.find(e=>String(e.uid)===String(x));
       if(!find()||find().hatchAt>P.now())return false;
       const card=()=>select('#pen-eggs .pen-nest.ready:not(.hatching)[data-egg="'+id(x)+'"]');
       const el=await wait(card,'游戏尚未显示成熟蛋。');
       if(!await click(el,'孵化已成熟的蛋',{refind:card,before:allowed}))return false;
       await wait(()=>!find(),'孵化未获确认，等待网络或手动确认。',18000);
       await scene('.lk-fx.lk-hatch');
       await sleep(370);
       const ok=select('#modal-root .dexcard-modal:not(.mon-modal):not(.up-modal):not(.gf-modal):not(.ev-modal):not(.dev-modal) .modal-actions > button.gold');
       if(ok&&ok.parentElement.querySelectorAll('button').length===1&&!ok.classList.contains('danger'))await click(ok,'确认孵化结果',{modal:true});
     }else{
       const before=+read()?.items?.[x]||0;
       if(before<=0)return false;
       const el=()=>select(kind==='myrte'?'#pen-berries button[data-berry="belue-berry"]':'#pen-berries button[data-berry="'+id(x)+'"]');
       if(!await click(el(),'使用一颗'+P.dex.itemName(x),{refind:el,before:allowed,commit:()=>P.pilot.reserveUse('fruit',x,before)}))return false;
       if(kind==='speed')lastFood=Date.now();
       await wait(()=>(+read()?.items?.[x]||0)<before,'没有确认使用果实。');
     }
     return true;
   }


   const uidStr=v=>String(v??'');
   const avatar=uid=>read()?.mons?.find(m=>uidStr(m.uid)===uidStr(uid));
   const slots=()=>q('#team-mini.show')||q('#team-slots');
   const dropPoint=(dst,kind)=>{
     const r=dst.getBoundingClientRect();
     if(kind==='out'){
       const top=Math.max(r.top+16,Math.min(r.bottom-16,Math.max(0,r.top)+48));
       const bot=Math.min(r.bottom-16,Math.max(top,(window.innerHeight||800)-72));
       return {x:Math.max(r.left+16,Math.min(r.right-16,r.left+r.width/2)),y:(top+bot)/2};
     }
     const p=center(dst), parent=dst.parentElement?.getBoundingClientRect?.();
     if(!parent||!parent.width||!parent.height)return p;
     return {
       x:Math.max(parent.left+2,Math.min(parent.right-2,p.x)),
       y:Math.max(parent.top+2,Math.min(parent.bottom-2,p.y))
     };
   };
   async function settleAnim(el,maxMs=340){
     if(!el||typeof el.getAnimations!=='function')return;
     const end=Date.now()+maxMs;
     while(Date.now()<end){
       check();
       if(!el.getAnimations().some(a=>a.playState==='running'))break;
       await sleep(40);
     }
   }
   async function changeTeam(move,valid){
     await dismissOfflineRecap();
     await screen('team');check();
     const old=read().team.slice(),isValid=()=>same(read().team,old)&&valid();
     if(!isValid())return false;
     const search=q('#screen-team #pc-search'),prev=search?.value||'';
     const findPcCell=()=>select('#pc-grid .pc-cell[data-uid="'+id(move.uid)+'"]');
     const getDst=()=>move.kind==='out'?q('#pc-grid'):slots()?.children[move.to];
     const inComfortView=el=>{
       if(!shown(el))return false;
       const r=el.getBoundingClientRect(),vh=window.innerHeight||800;
       return r.height>0&&r.top>=0&&r.bottom<=vh-64;
     };
     try{
       await clearFilters81('team');
       if(typeof window.scrollTo==='function'){window.scrollTo(0,0);await sleep(100);check();}
       let src=move.kind==='in'?await cell(move.uid):slots()?.children[move.index];
       if(!src||src.dataset.out||src.dataset.uid!==String(move.uid))stop('练级队员不在预期位置，请检查队伍与电脑筛选。');
       if(move.kind==='in'){
         // 若目标卡位于虚拟网格视口下方，优先用编号搜索把它拉到第一行，避免滚动触发 #team-mini 过渡动画或底边自动滚动错位。
         if(!inComfortView(src)&&search){
           const mon=avatar(move.uid);
           if(mon){
             for(const term of [...new Set([String(mon.id),String(P.dex.num(mon.id)),P.dex.name(mon.id)])]){
               field(search,term);await sleep(300);check();
               if(typeof window.scrollTo==='function'){window.scrollTo(0,0);await sleep(80);check();}
               const hit=findPcCell();
               if(hit){src=hit;break;}
             }
           }
         }
         if(!inComfortView(src)){
           src.scrollIntoView({block:'center'});
           await sleep(260);check();
         }
         await settleAnim(src);
       }
       const performDrag=async()=>{
         await gap(check);
         if(!isValid()||modal())return false;
         src=move.kind==='in'?(findPcCell()||await cell(move.uid)):slots()?.children[move.index];
         const dst=getDst();
         if(!shown(src)||!shown(dst)||src.dataset.out||src.dataset.uid!==String(move.uid)||
             (move.kind!=='out'&&(dst.dataset.teamUid||'')!==uidStr(old[move.to])))stop('队伍槽位在操作前发生变化。');
         const a=center(src),b=dropPoint(dst,move.kind);
         status((move.kind==='out'?'领队还原 · 移出 ':move.kind==='swap'?'调整顺序 · ':'上阵 ')+P.dex.name(avatar(move.uid)?.id));
         await drag(src,dst,a,b,isValid,()=>{const cur=getDst();return cur&&shown(cur)?dropPoint(cur,move.kind):b;});
         return true;
       };
       if(!(await performDrag()))return false;
       let after=null;
       const firstDeadline=Date.now()+1500;
       while(Date.now()<=firstDeadline){
         check();
         const t=read().team;
         if(!same(t,old)){after=t;break;}
         await sleep(90);
       }
       // 偶发后台战斗刷新恰好与首帧 pointerdown 重叠时，安全复试一次拖拽。
       if(!after&&isValid()&&!modal()){
         if(move.kind==='in'&&typeof window.scrollTo==='function'){window.scrollTo(0,0);await sleep(100);check();}
         if(!(await performDrag()))return false;
         after=await wait(()=>{const t=read().team;return !same(t,old)&&t;},'没有确认上阵变化，请检查互斥队员、电脑和队伍筛选。');
       }
       if(!after)after=await wait(()=>{const t=read().team;return !same(t,old)&&t;},'没有确认上阵变化，请检查互斥队员、电脑和队伍筛选。');
       if(!same(after,move.expected))stop('实际阵容与换队步骤不符，请检查当前队伍。');
       await sleep(230);check();return true;
     }finally{
       if(search?.isConnected&&search.value!==prev&&!modal()){
         field(search,prev);
         await sleep(200);
       }
     }
   }
   async function monAction(job,valid){
     await screen('team');check();
     const previous=q('#screen-team #pc-search')?.value||'';
     const target=()=>avatar(job.uid);
     const mon=target();
     if(!mon||mon.id!==job.id||!valid())return false;
     const card=()=>select('#modal-root .dexcard-modal.mon-modal:not(.ev-modal):not(.dev-modal)');
     let opened=null;
     try{
       const teamIndex=read().team.findIndex(k=>uidStr(k)===uidStr(job.uid));
       const src=teamIndex>=0?slots()?.children[teamIndex]:await cell(job.uid);
       if(!src||src.dataset.uid!==String(job.uid)||src.dataset.out)stop('无法确认要查看的练级队员。');
       if(!await click(src,'核对 '+P.dex.name(mon.id),{before:valid}))return false;
       opened=await wait(card,'游戏没有打开该队员的资料。');
       const live=()=>card()===opened&&modal()===opened&&opened.isConnected&&target()?.id===mon.id&&
         !opened.querySelector('.rel-confirm')&&matchesMonText(monCardText(opened),mon.id);
       if(!live()||!valid())return false;
       if(job.kind==='moves59'){
         const desired=job.want.slice(),start=(target().ban||[]).slice();
         const toggles=start.filter(k=>!desired.includes(k)).concat(desired.filter(k=>!start.includes(k)));
         if(!live()||q('.mvd-root'))stop('请先退出招式页。');
         await click(opened.querySelector('.dc-move.tap'),'打开招式列表',{modal:true,before:()=>live()&&valid()});
         const panel=await wait(()=>select('.mvd-root .mvd.own'),'未打开可编辑招式列表。');
         const expected=new Set(start);
         try{
           for(const key of toggles){
             const row=()=>panel.querySelector('.mvd-row.done[data-k="'+id(key)+'"]');
             const unchanged=()=>live()&&valid()&&panel.isConnected&&row()&&row().classList.contains('ban')===expected.has(key)&&same([...(target().ban||[])].sort(),[...expected].sort());
             if(!unchanged())stop('招式列表已变化。');
             const button=row().querySelector('.mvd-mv');
             if(!await click(button,'调整招式',{modal:true,before:unchanged}))stop('招式状态变化。');
             if(expected.has(key))expected.delete(key);else expected.add(key);
             await wait(()=>same([...(target()?.ban||[])].sort(),[...expected].sort()),'游戏未确认招式变更。');
             job.saveStep([...expected]);
           }
         }finally{
           const close=panel.querySelector('.dc-x');
           if(shown(close))await click(close,'关闭招式列表',{modal:true});
         }
       }else if(job.kind==='buddy'){
         const button=opened.querySelector('.dc-buddy'),t=read().buddy?.uid??null;
         if(!button||!shown(button)||(button.getAttribute('aria-pressed')==='true')!==sameId(t,job.uid))stop('伙伴标记与存档不一致。');
         const want=job.off?null:job.uid;
         if(sameId(t,want))return true;
         if(!await click(button,job.off?'恢复未指定伙伴':'设为练级伙伴',{modal:true,before:()=>live()&&valid()&&sameId(read().buddy?.uid,t)}))return false;
         await wait(()=>sameId(read().buddy?.uid,want),'伙伴更换未确认。');
       }else{
         const label=P.dex.itemName(job.key);
         const button=Array.from(opened.querySelectorAll('button.dc-candy')).find(x=>[label,job.name].includes(x.title));
         const count=()=>+read().items?.[job.key]||0;
         if(!/^exp-candy-(?:s|m|xl|big)$/.test(job.key)&&job.key!=='rare-candy')stop('不支持的糖果类型。');
         if(!button||!shown(button))stop('糖果不可用，已停止。');
         const before=count(),checkNow=()=>live()&&valid()&&target()?.level===job.level&&
           (+target()?.xp||0)===job.xpBefore&&count()===before&&before>job.keep;
         if(!await click(button,'使用一颗'+label,{modal:true,before:checkNow,commit:()=>P.pilot.reserveUse('candy',job.key,before)}))return false;
         await wait(()=>count()<before,'未确认糖果消耗，暂不重复使用。');
         await sleep(420);check();
       }
       return true;
     }finally{
       if(opened&&modal()===opened&&card()===opened&&!opened.querySelector('.rel-confirm')){
         const x=opened.querySelector('.dc-x');
         if(shown(x))await click(x,'关闭队员资料',{modal:true});
       }
       const fieldEl=q('#screen-team #pc-search');
       if(fieldEl&&fieldEl.value!==previous&&!modal())field(fieldEl,previous);
     }
   }
   const sameId=(a,b)=>uidStr(a)===uidStr(b);


   async function joinSpot(uid,mandatory,track){
     const s=read(), m=s.mons.find(x=>x.uid===uid);
     if(!m||s.team.includes(uid))return;
     if(P.dex.isMega(m.id)&&s.team.some(u=>P.dex.isMega(s.mons.find(x=>x.uid===u)?.id)))stop('定点队员也是 Mega，请手动调整冒险队。');
     const mBase=P.dex.baseOf(m.id), mSingle=isSingleBase(mBase);
     const hardConflicts=s.team.map((u,i)=>({u,i,tm:s.mons.find(x=>x.uid===u)}))
       .filter(({tm})=>tm&&(teamApart(tm.id,m.id)||(mSingle&&P.dex.baseOf(tm.id)===mBase)));
     if(hardConflicts.some(x=>mandatory.includes(x.u)))stop('定点队员与必留队员互斥，请手动调整冒险队。');
     if(hardConflicts.length>1)stop('冒险队有多名与定点队员互斥的成员，请手动调整冒险队。');
     const sameBase=s.team.findIndex(u=>!mandatory.includes(u)&&P.dex.baseOf(s.mons.find(x=>x.uid===u)?.id)===mBase);
     const conflictIdx=hardConflicts.length===1?hardConflicts[0].i:sameBase;
     const index=conflictIdx>=0?conflictIdx:s.team.length<6?s.team.length:s.team.findLastIndex(u=>!mandatory.includes(u));
     if(index<0)stop('没有可替换的冒险队位置。');
     await screen('team');
     const search=q('#pc-search'),previous=search?.value||'';
     try{
     const src=await cell(uid),dst=(q('#team-mini.show')||q('#team-slots'))?.children[index];
     if(!shown(dst)||(dst.dataset.teamUid||'')!==(s.team[index]||''))stop('冒险队槽位不匹配，请手动放入定点成员。');
     await gap(check);if(!shown(src)||!shown(dst)||modal())stop('队伍界面有变化，已暂停。');if(!same(read().team,s.team))return;
     const expected=s.team.slice();expected[index]=uid;track(s,expected);
     await drag(src,dst,center(src),center(dst),()=>same(read().team,s.team));
     await wait(()=>read().team.includes(uid),'定点成员未上阵，请检查队伍。');
     }finally{if(search?.isConnected&&search.value!==previous&&!modal())field(search,previous);}
   }
   async function travel(r,restart=false,optimize=false,leaving=null){
     if(leaving&&!leaving())return;
     await screen('map');
     const raid=r.kind==='raid',zone=raid||r.kind==='zone',panel='#map-root .mp-det ';
     const hasChapter=Number.isInteger(r.ch)&&r.ch>=0;
     if(!hasChapter&&!zone)return;
     const zoneId=zone?id(r.zone):'';
     const team=()=>select(panel+'[data-lz-team="'+zoneId+'"]');
     const row=()=>hasChapter?select('#map-root .mp-row[data-ch="'+r.ch+'"]'):
       select('#map-root .mp-row[data-zone="'+zoneId+'"]')||select('#map-root .mp-row[data-ch="Z'+zoneId+'"]')||
       team()?.closest('.mp-row[data-ch]');
     // 独立传说区可能只提供区域和配队入口，不能把 zone 当成章节编号。
     const zoneGo='.mp-go[data-zone="'+zoneId+'"]:not([disabled])';
     const detail=()=>zone&&(team()||select(panel+zoneGo));
     if(!row()&&(hasChapter||!detail())&&r.reg)await click(select('#map-root .rg.open[data-rg="'+id(r.reg)+'"]'),'切换到目标地区');
     await wait(()=>row()||(!hasChapter&&detail()),'没有找到目标章节。');
     const item=row();
     if(item&&(!item.classList.contains('sel')||!select('#map-root .mp-det')))await click(item,'选择'+r.chapter);
     const type=select(panel+'[data-ch-tab="'+(raid?'raid':'chapter')+'"]:not(.on)');
     if(type)await click(type,raid?'选择超级团体战':'切换章节');
     if(raid&&optimize){
       const pick=team();
       if(!pick)stop('本章暂不可进入，未找到对应的团体战配队入口，稍后复查。');
       await click(pick,'打开团体战配队');
       await click(await wait(()=>select('#evt-pick.open #evt-opt'),'找不到游戏的优化按钮。'),'使用游戏推荐的团体战队伍');
       await sleep(450);
       await click(select('#evt-pick.open [data-evt-close]'),'关闭配队');
     }
     const findGo=()=>{
       if(!zone)return select('#map-root '+(restart?'.mp-restart[data-restart="'+r.ch+'"]':'.mp-go[data-go="'+r.ch+'"]'));
       const sel='#map-root '+zoneGo;
       if(raid)return select(sel);
       if(r.cx)return select(sel+'[data-tier="6"]');
       const tier=team()?.dataset?.lzTier;
       if(tier)return select(sel+'[data-tier="'+id(tier)+'"]');
       return select(sel+'[data-tier="0"]')||qa(sel).find(el=>shown(el)&&!el.dataset.tier);
     };
     const go=await wait(findGo,'本章暂不可进入，请检查活动窗口或剧情前置。');
     const old=read()?.adv||{};
     if(leaving){if(!leaving())return;}
     else if(old.zone||old.event||old.tower||old.league||old.pending)stop('请先完成正在进行的活动或选择。');
     if(!await click(go,(zone?'挑战':restart?'重开':'进入')+r.chapter,{
       before:leaving||r.valid67||(()=>{const a=read()?.adv;return a&&!a.zone&&!a.event&&!a.tower&&!a.league&&!a.pending&&!a.paused;}),
       refind:findGo,commit:()=>P.returnScreen.visit('adventure')
     }))return;
     await wait(()=>{const a=read()?.adv;return zone?(a?.zone?.id===r.zone||(raid&&r.key!=null&&a?.zone?.mch===r.key)):!a?.zone&&a?.chapter===r.ch&&getScreen()==='adventure';},'切换章节未获确认，请检查游戏。',7800);
     return true;
   }
   return {screen,wear,underground,editBay,stageBay,depart,take,eatBerry,changeTeam,monAction,penChange,nursery,joinSpot,travel,click,wait,tap,cell,field};
 }
 P.pilotSteps={interval,actions,modal,getScreen,select,read,same,clearNotice,dismissOfflineRecap,matchesMonText};
})(globalThis.PCC);
