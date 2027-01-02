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
window.FusionUI=(()=>{
  const $=s=>document.querySelector(s),names=window.PCC_DATA.species, name=id=>names[id]?.[0]||'#'+id;
  const region=k=>PCC_DATA.regions.find(x=>x.key===k)?.name||k;
  const item=k=>PCC_DATA.items[k]||k;
  const chapter=i=>PCC_DATA.chapterNames[i]||'第 '+(i+1)+' 章';
  const pc=x=>Number.isFinite(x)?+(x*100).toFixed(3)+'%':'—';
  const time=x=>x?new Date(x).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
  const WAY_LABEL={wild:'野外',egg:'蛋',raid:'团战',zone:'据点',evo:'进化',evolve:'进化',other:'其他'};
  let gameOrigin='https://pokecatch-online.app';

  function el(parent,tag,text,cls){
    const e=document.createElement(tag);if(cls)e.className=cls;
    if(text!=null)e.textContent=text;parent.append(e);return e;
  }
  const row=(p,text,c)=>el(p,'div',text,'frow '+(c||''));
  const card=(p,t,cls)=>{const w=el(p,'div',null,'fcard'+(cls?' '+cls:''));if(t)el(w,'strong',t);return w};
  const details=(p,t)=>{const w=el(p,'details',null,'fcard');el(w,'summary',t);return w};
  const select=(p,list,selected)=>{const s=el(p,'select');for(const [k,v] of list)el(s,'option',v).value=k;if(selected!=null)s.value=selected;return s};
  function button(p,t,run,cls){
    const b=el(p,'button',t,cls);b.type='button';b.onclick=async(ev)=>{
      ev?.stopPropagation?.();
      b.disabled=true;try{await run(b)}catch(e){message(p,e.message)}finally{b.disabled=false}
    };return b;
  }
  function message(p,t){let e=p.querySelector(':scope > .fmsg');if(!e)e=el(p,'div','','fmsg');e.textContent=t}

  function spriteUrl(id,shiny=true){
    const n=Math.trunc(Number(id));
    if(!Number.isFinite(n)||n<=0)return '';
    return gameOrigin+'/assets/pokemon/'+(shiny?'shiny/':'')+encodeURIComponent(String(n))+'.png';
  }
  function sprite(parent,id,{shiny=true,small=false,title}={}){
    const n=Math.trunc(Number(id));
    if(!Number.isFinite(n)||n<=0){
      return el(parent,'span','?', 'fmon-fallback'+(small?' sm':''));
    }
    const img=document.createElement('img');
    img.className='fmon-img'+(shiny?' is-shiny':'')+(small?' sm':'');
    img.alt=name(n);
    img.title=title||(name(n)+' #'+n);
    img.loading='lazy';
    img.decoding='async';
    let triedNormal=!shiny;
    img.addEventListener('error',()=>{
      if(!triedNormal){
        triedNormal=true;
        img.classList.remove('is-shiny');
        img.src=spriteUrl(n,false);
      }else{
        const fb=document.createElement('span');
        fb.className='fmon-fallback'+(small?' sm':'');
        fb.textContent='#'+n;
        fb.title=img.title;
        img.replaceWith(fb);
      }
    });
    img.src=spriteUrl(n,shiny);
    parent.append(img);
    return img;
  }

  const LONG_API_OPS=new Set(['solve','trial','train','dayPlan','offline','ug','geodes','originalPlan']);
  async function api(op,args={},queueBase){
    const url=chrome.runtime.getManifest().host_permissions;
    let tabs=await chrome.tabs.query({url,currentWindow:true});
    if(!tabs.length)tabs=await chrome.tabs.query({url});
    if(!tabs.length)throw Error('请先打开游戏并载入存档，再点刷新。');
    const active=tabs.filter(t=>t.active);
    const tab=tabs.length===1?tabs[0]:active.length===1?active[0]:null;
    if(!tab)throw Error('有多个游戏标签，请在目标游戏所在窗口选中该标签并打开侧栏。');
    try{if(tab.url)gameOrigin=new URL(tab.url).origin}catch{}
    const timeoutMs=LONG_API_OPS.has(op)?180000:35000;
    let timer=0;
    const r=await Promise.race([
      chrome.tabs.sendMessage(tab.id,{type:'PCC21',op,args,queueBase}).catch(()=>null),
      new Promise(resolve=>{timer=setTimeout(()=>resolve({ok:false,error:'引擎响应超时，请稍候点击下方「刷新」重试（若地下规划正在演算请待其完成）。'}),timeoutMs)})
    ]).finally(()=>{if(timer)clearTimeout(timer)});
    if(!r?.ok)throw Error(r?.error||'游戏尚未连接，请刷新游戏页面后重试。');
    return r.data;
  }

  const prefs='pcgComp.qolPrefs', read=async()=>(await chrome.storage.local.get(prefs))[prefs]||{};
  const pause=$('#fusionPause');
  function showPause(p){if(!pause)return;pause.textContent=p.globalPause?'继续':'暂停';pause.classList.toggle('paused',!!p.globalPause)}
  if(globalThis.chrome?.storage){
    read().then(showPause);
    chrome.storage.onChanged.addListener(c=>{if(c[prefs])showPause(c[prefs].newValue||{})});
    if(pause)pause.onclick=async()=>{const old=await read();await chrome.storage.local.set({[prefs]:{...old,globalPause:!old.globalPause}})};
  }
  document.addEventListener('click',async e=>{
    if(e.target.id!=='fusionDiag')return;
    const r=await api('info').catch(()=>({})),p=await read();
    const diag={extension:chrome.runtime.getManifest().version,build:String(r.build||'').match(/[a-f0-9]{10}/i)?.[0],engine:typeof r.engine==='string'?r.engine:'离线',synced:!!r.account,leader:!!r.leader,queue:r.ids?.length,paused:!!p.globalPause,fast:!!p.fastWrite};
    try{await navigator.clipboard.writeText(JSON.stringify(diag));e.target.textContent='已复制'}catch{message(e.target.parentElement,JSON.stringify(diag))}
  });

  function mount(id,titles,views){
    const parent=$('#panel-'+id),base=parent.firstElementChild,root=document.createElement('div');
    root.className='f21';parent.prepend(root);
    const nav=el(root,'div',null,'fnav'),content=el(root,'div');let current=0,dispose;
    function unmount(){dispose?.();dispose=null}
    function render(i=current){
      unmount();
      current=i;
      if(base)base.hidden=i!==0;
      [...nav.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
      content.replaceChildren();if(!views[i]||parent.hidden)return;
      const body=el(content,'div'),loading=row(body,'正在读取…');
      const refresh=()=>{if(current===i&&body.isConnected&&!parent.hidden)render(i)};
      Promise.resolve().then(()=>views[i](body,refresh)).then(cleanup=>{
        // A view may finish loading after another tab has replaced it.
        if(typeof cleanup!=='function')return;
        if(body.isConnected&&!parent.hidden)dispose=cleanup;
        else cleanup();
      }).catch(e=>{message(body,e.message)}).finally(()=>{
        loading.remove();if(body.isConnected)button(body,'刷新',refresh,'frefresh');
      });
    }
    titles.forEach((t,i)=>button(nav,t,()=>render(i)));
    new MutationObserver(()=>{if(parent.hidden)unmount();else render()}).observe(parent,{attributes:true,attributeFilter:['hidden']});
    render();return render;
  }

  // 同一侧栏的各个图鉴入口共用写入链。只排队意图，不缓存点击时的下标或整条队列。
  let queueWriteChain=Promise.resolve();
  const sameQueue=(a,b)=>a.length===b.length&&a.every((id,i)=>id===b[i]);
  function writeQueue(account,mutate,extra={},beforeRead){
    const write=queueWriteChain.then(async()=>{
      for(let attempt=0;attempt<3;attempt++){
        beforeRead?.();
        const fresh=await api('info');
        if(!account||fresh.account!==account||!Array.isArray(fresh.ids))throw Error('存档已切换，请刷新');
        const ids=fresh.ids, owner=fresh.prefs?.huntOwner||'';
        const next=await mutate(ids,fresh.prefs);
        if(sameQueue(ids,next)&&!Object.keys(extra).length)return {huntIds:ids,huntOwner:owner};
        const patch={huntIds:next,...extra,...(!next.length?{shinyAuto:false,huntMode:'pilot'}:{})};
        // 读取和提交之间也可能自动移出目标。游戏端发现队列已变时，重新应用同一意图。
        const result=await api('config',patch,{account,ids,owner});
        if(!result?.queueConflict)return {...patch,huntOwner:account};
      }
      throw Error('追踪队列正在变化，请稍后重试');
    });
    queueWriteChain=write.catch(()=>{});
    return write;
  }

  // 批量推荐来自打开页面时的图鉴，自动清理开启时再核对一次已闪列表。
  async function pendingTargets(targets,q){
    if(q?.autoPruneShiny===false)return targets;
    const got=new Set((await api('dex')).flatMap(d=>d.got||[]));
    return targets.filter(id=>!got.has(id));
  }

  // 点击时确定是加入还是移出，已被后台移出的目标不能因切换操作又被加回。
  const setQueued=(id,add)=>ids=>{
    if(!add)return ids.filter(x=>x!==id);
    if(ids.includes(id))return ids;
    if(ids.length>=100)throw Error('追踪队列已满 100 个目标，请先移出部分目标');
    return [...ids,id];
  };

  function queueRows(parent,ids,allGotSet,saveOrder){
    const list=el(parent,'div',null,'fqueue-list');
    ids.forEach((id,idx)=>{
      const itemEl=el(list,'div',null,'fqueue-item');
      el(itemEl,'span','#'+(idx+1),'fqueue-idx');
      sprite(itemEl,id,{shiny:true,small:true});
      el(itemEl,'span',name(id),'fqueue-name');
      if(allGotSet.has(id))el(itemEl,'span','已闪','fbadge fqueue-got');
      const ops=el(itemEl,'div',null,'fqueue-ops');
      const move=step=>saveOrder(current=>{
        const from=current.indexOf(id), to=step===0?0:from+step;
        if(from<0||to<0||to>=current.length||from===to)return current;
        const next=[...current];
        next.splice(from,1);
        next.splice(to,0,id);
        return next;
      });
      if(idx>0){
        button(ops,'顶',()=>move(0));
        button(ops,'↑',()=>move(-1));
      }
      if(idx<ids.length-1)button(ops,'↓',()=>move(1));
      button(ops,'×',()=>saveOrder(setQueued(id,false)));
    });
  }

  function addBtn(p,id,inQueue,account,onChange){
    const b=button(p,inQueue?'已在队列 ✓':'＋ 队列',async btn=>{
      const {huntIds}=await writeQueue(account,setQueued(id,!inQueue));
      btn.textContent=inQueue?'＋ 队列':'已加入 ✓';
      onChange?.(huntIds);
    },inQueue?'fact':'');
    return b;
  }

  function monRow(p,id,subText,{shiny=true,badge,badgeCls,inQueue=false,account,onQueueChange,hideAdd=false}={}){
    const r=el(p,'div',null,'fmon-row');
    sprite(r,id,{shiny});
    const meta=el(r,'div',null,'fmon-meta');
    const title=el(meta,'div',null,'fmon-title');
    el(title,'span',name(id));
    el(title,'span','#'+id,'fmuted');
    if(badge)el(title,'span',badge,'fbadge'+(badgeCls?' '+badgeCls:''));
    if(subText)el(meta,'div',subText,'fmon-sub');
    if(!hideAdd)addBtn(r,id,inQueue,account,onQueueChange);
    return r;
  }

  // 插件策略计算：基于各地区 shinyDexPlan 生成补齐所有异色的有序目标列表
  function computeAllShinyStrategy(dexData,strategy,regionOrder,enabledRegions){
    const list=Array.isArray(dexData)?dexData:[];
    const seen=new Set(), targets=[], regionStats=new Map();
    let totalFills=0;
    const enabledSet=enabledRegions?new Set(enabledRegions):null;
    const filtered=list.filter(d=>!enabledSet||enabledSet.has(d.key));

    const pushItem=(d,v)=>{
      const id=Math.trunc(Number(v?.id));
      if(!Number.isFinite(id)||id<=0||seen.has(id))return;
      if(v.way==='evolve')return; // 已有闪光可直进化，无需加入野外追捕队列
      seen.add(id);
      targets.push({id,reg:d.key,way:v.way,gain:v.gain||1,odds:v.odds||0,fills:Array.isArray(v.fills)?v.fills:[id]});
      totalFills+=v.gain||1;
      regionStats.set(d.key,(regionStats.get(d.key)||0)+1);
    };

    if(strategy==='wild'){
      // 跨全地区优先野外高进化链收益 + 高遇率
      const wildPool=[];
      for(const d of filtered){
        for(const v of d.plan||[]){
          if(v.way==='wild')wildPool.push({d,v});
        }
      }
      wildPool.sort((a,b)=>(b.v.gain||0)-(a.v.gain||0)||(b.v.odds||0)-(a.v.odds||0)||(a.v.id-b.v.id));
      for(const {d,v} of wildPool)pushItem(d,v);
      // 野外排完后如未满 100，继续补蛋/其他
      for(const d of filtered){
        for(const v of d.plan||[])if(v.way!=='wild')pushItem(d,v);
      }
    }else if(strategy==='region'){
      // 按用户自定义地区顺序全图鉴补齐
      const orderMap=new Map((regionOrder||[]).map((k,i)=>[k,i]));
      const ordered=[...filtered].sort((a,b)=>(orderMap.get(a.key)??99)-(orderMap.get(b.key)??99));
      for(const d of ordered){
        const plan=[...(d.plan||[])].sort((a,b)=>{
          const wa=a.way==='wild'?0:a.way==='egg'?1:2;
          const wb=b.way==='wild'?0:b.way==='egg'?1:2;
          return wa-wb||(b.gain||0)-(a.gain||0)||(b.odds||0)-(a.odds||0);
        });
        for(const v of plan)pushItem(d,v);
      }
    }else{
      // 'tier' 最快冲档：优先距下一档加成 need 最小且未满的地区
      const ordered=[...filtered].sort((a,b)=>{
        const na=a.need==null?9999:a.need, nb=b.need==null?9999:b.need;
        return na-nb||(a.all-a.n)-(b.all-b.n);
      });
      for(const d of ordered){
        const plan=[...(d.plan||[])].sort((a,b)=>{
          const wa=a.way==='wild'?0:a.way==='egg'?1:2;
          const wb=b.way==='wild'?0:b.way==='egg'?1:2;
          return wa-wb||(b.gain||0)-(a.gain||0)||(b.odds||0)-(a.odds||0);
        });
        for(const v of plan)pushItem(d,v);
      }
    }
    const capped=targets.slice(0,100);
    return {targets:capped,totalAvailable:targets.length,totalFills:capped.reduce((s,x)=>s+x.gain,0),regionStats};
  }

  // 插件一键补齐策略面板（复用于路闪领航 & 异色图鉴）
  function renderStrategyCard(parent,dexData,saveOrder){
    const box=card(parent,'✦ 插件智能策略 · 一键补齐所有异色','fstrat-box');
    if(!dexData?.length){row(box,'暂无已解锁地区图鉴数据','fmuted');return box}

    let strat='tier';
    let regOrder=dexData.map(d=>d.key);
    const regEnabled=new Set(regOrder);

    const modeBar=el(box,'div',null,'ffilter-bar');
    const stratModes=[
      ['tier','⚡ 最快冲档（推荐）'],
      ['region','🌏 按地区顺序全补'],
      ['wild','🎯 仅野外高收益优先']
    ];
    const modeBtns=[];
    const regOrderWrap=el(box,'div',null,'freg-order');
    const previewWrap=el(box,'div');

    function drawRegOrder(){
      regOrderWrap.replaceChildren();
      regOrderWrap.hidden=strat!=='region';
      if(strat!=='region')return;
      el(regOrderWrap,'span','地区顺序：','fmuted');
      regOrder.forEach((k,idx)=>{
        const pill=el(regOrderWrap,'span',null,'freg-pill'+(regEnabled.has(k)?'':' off'));
        const lbl=el(pill,'span',(idx+1)+'.'+region(k));
        lbl.style.cursor='pointer';
        lbl.title='点击启用/跳过该地区';
        lbl.onclick=()=>{
          if(regEnabled.has(k)){if(regEnabled.size>1)regEnabled.delete(k)}else regEnabled.add(k);
          drawRegOrder();drawPreview();
        };
        if(idx>0){
          const lb=el(pill,'button','←');lb.type='button';lb.title='前移';
          lb.onclick=()=>{[regOrder[idx-1],regOrder[idx]]=[regOrder[idx],regOrder[idx-1]];drawRegOrder();drawPreview()};
        }
        if(idx<regOrder.length-1){
          const rb=el(pill,'button','→');rb.type='button';rb.title='后移';
          rb.onclick=()=>{[regOrder[idx+1],regOrder[idx]]=[regOrder[idx],regOrder[idx+1]];drawRegOrder();drawPreview()};
        }
      });
    }

    function drawPreview(){
      previewWrap.replaceChildren();
      const activeRegs=strat==='region'?[...regEnabled]:null;
      const res=computeAllShinyStrategy(dexData,strat,regOrder,activeRegs);
      const activeSet=activeRegs?new Set(activeRegs):null;
      const evolveCount=dexData.filter(d=>!activeSet||activeSet.has(d.key)).reduce((s,d)=>s+(d.plan||[]).filter(v=>v.way==='evolve').length,0);
      const summaryText=res.targets.length
        ? `已计算 ${res.targets.length} 只目标（队列上限 100，总计缺口 ${res.totalAvailable} 只）· 预计可补齐 ＋${res.totalFills} 个异色图鉴位`
          +(evolveCount?` · 另有 ${evolveCount} 只已有异色可直接进化`:'')
        : evolveCount
          ? `无需再野外追捕，另有 ${evolveCount} 只已有异色可直接进化补齐图鉴！`
          : '所有选中地区的异色图鉴已全部补齐！';
      el(previewWrap,'div',summaryText,'fmon-sub');
      if(!res.targets.length)return;

      const strip=el(previewWrap,'div',null,'fstrat-preview');
      res.targets.slice(0,24).forEach((t,i)=>{
        const chip=el(strip,'div',null,'fstrat-chip');
        sprite(chip,t.id,{shiny:true,small:true,title:`#${i+1} ${name(t.id)}（${region(t.reg)} · ${WAY_LABEL[t.way]||t.way} · ＋${t.gain}）`});
        el(chip,'span',String(i+1));
      });
      if(res.targets.length>24)el(strip,'span','…共 '+res.targets.length+' 只','fmuted');

      const actions=el(previewWrap,'div',null,'fbar-actions');
      const replaceWithPlan=async(_,q)=>{
        const targets=await pendingTargets(res.targets.map(x=>x.id),q);
        if(!targets.length)throw Error('推荐目标已全部异色，请刷新图鉴');
        return targets;
      };
      button(actions,'一键写入追踪队列',async b=>{
        const nextIds=await saveOrder(replaceWithPlan);
        b.textContent='已写入 '+nextIds.length+' 只 ✓';
      },'fact');
      button(actions,'写入并切到追捕队列模式',async b=>{
        await saveOrder(replaceWithPlan,{huntMode:'queue'});
        b.textContent='已切至追捕队列 ✓';
      });
    }

    stratModes.forEach(([k,label])=>{
      const b=button(modeBar,label,async()=>{
        strat=k;
        modeBtns.forEach(([mk,mb])=>mb.setAttribute('aria-pressed',String(mk===strat)));
        drawRegOrder();drawPreview();
      });
      b.setAttribute('aria-pressed',String(k===strat));
      modeBtns.push([k,b]);
    });

    drawRegOrder();
    drawPreview();
    return box;
  }

  function queuePruning(parent,data,infoData,refresh,saveOrder){
    const allGotSet=new Set(data.flatMap(d=>d.got||[]));
    const label=el(parent,'label',null,'fqueue-prune');
    const toggle=el(label,'input');
    toggle.type='checkbox';
    toggle.checked=infoData.prefs?.autoPruneShiny!==false;
    el(label,'span','自动移出已闪');
    toggle.onchange=async()=>{
      const autoPruneShiny=toggle.checked;
      toggle.disabled=true;
      try{await api('config',{autoPruneShiny});refresh()}
      catch(e){toggle.checked=!autoPruneShiny;message(parent,e.message)}
      finally{toggle.disabled=false}
    };
    const clean=button(parent,'清理已闪',()=>saveOrder(ids=>ids.filter(id=>!allGotSet.has(id))));
    return {allGotSet,toggle,syncPrune:ids=>{clean.hidden=!ids.some(id=>allGotSet.has(id))}};
  }

  // 分地区图鉴选择与追踪排序视图（收纳在「图鉴」Tab 内，自带紧凑追踪队列与领航控制）
  let savedDexRegion=null, savedDexFilter='plan', savedDexQuery='';
  async function dex(p,refresh){
    const [data,infoData]=await Promise.all([api('dex'),api('info').catch(()=>({ids:[],prefs:{}}))]);
    if(!data.length){row(p,'暂无已解锁地区');return}

    const account=infoData?.account, leader=infoData?.leader, note=infoData?.note||'原版 P0–P4';
    let q=infoData?.prefs||{};
    const own=!!account&&q.huntOwner===account;
    let enabled=own&&q.shinyAuto;
    let queueIds=[...(infoData?.ids||[])];
    const rankOf=id=>queueIds.indexOf(id)+1;

    const formatSteerStatus=(curQ,curLeader,curNote,curIds)=>{
      if(curQ.globalPause)return '已暂停';
      if(!curLeader)return '等待主标签';
      const curOwn=curQ.huntOwner===account, curOn=curOwn&&curQ.shinyAuto&&curIds.length>0;
      if(curOn&&(!curNote||curNote==='原版 P0–P4'))return `领航中 · ${curIds.length} 目标`;
      return curNote||'原版 P0–P4';
    };

    // 1. 紧凑追踪队列与领航控制卡
    const qc=card(p,'异色追踪队列');
    const qcTitle=qc.querySelector('strong');
    let statusTimer;
    function stopStatus(){clearTimeout(statusTimer);statusTimer=null}
    function refreshStatus(curNote=''){
      stopStatus();
      qcTitle.textContent='异色追踪队列 · '+formatSteerStatus(q,leader,curNote,queueIds);
      if(!enabled||!leader||q.globalPause||(curNote&&curNote!=='原版 P0–P4'&&!curNote.includes('计算')))return;
      const timer=statusTimer=setTimeout(()=>{
        if(!qc.isConnected||!qcTitle)return;
        api('info').then(fresh=>{
          if(!qc.isConnected||statusTimer!==timer||!fresh||fresh.account!==account)return;
          qcTitle.textContent='异色追踪队列 · '+formatSteerStatus(fresh.prefs||{},fresh.leader,fresh.note,fresh.ids||[]);
        }).catch(()=>{});
      },1800);
    }
    refreshStatus(note);
    const addRow=el(qc,'div',null,'fbar-actions');
    const field=el(addRow,'input');field.placeholder='编号或完整名称';field.size=13;
    button(addRow,'加入',async()=>{const v=field.value.trim();const id=+v||+Object.keys(names).find(i=>name(i)===v);if(!names[id])throw Error('请检查编号或名称');await saveOrder(setQueued(id,true));field.value=''});
    const clearQueue=button(addRow,'清空队列',()=>saveOrder(()=>[]));
    const {allGotSet,toggle,syncPrune}=queuePruning(addRow,data,infoData,refresh,saveOrder);
    const qListWrap=el(qc,'div');
    async function saveOrder(mutate,extra){
      let before;
      const patch=await writeQueue(account,mutate,extra,()=>{before=queueIds});
      // 写入期间若已收到更新的队列通知，迟到的回执不能覆盖它。
      if(before===queueIds&&qListWrap.isConnected)syncPrefs({...q,...patch});
      return patch.huntIds;
    }
    function paintQueue(){
      clearQueue.hidden=!queueIds.length;
      syncPrune(queueIds);
      qListWrap.replaceChildren();
      if(!queueIds.length){
        row(qListWrap,'队列为空（用下方一键策略生成，或直接点击地区图鉴里的精灵加入）','fmuted');
        return;
      }
      queueRows(qListWrap,queueIds,allGotSet,saveOrder);
    }
    paintQueue();

    const ctrlRow=el(qc,'div',null,'fbar-actions');
    const mode=select(ctrlRow,[['pilot','原版 P0–P4'],['queue','追捕队列'],['elite','精英 ✦'],['chapter','重玩 · 目标'],['items','重玩 · 道具'],['steps','重玩 · 联盟步数']],own?q.huntMode:'pilot');
    const steps=el(ctrlRow,'input');Object.assign(steps,{type:'number',min:1,max:99,value:q.replaySteps||7,title:'联盟步数'});steps.hidden=mode.value!=='steps';mode.onchange=()=>steps.hidden=mode.value!=='steps';
    button(ctrlRow,'应用模式',async()=>{if(!queueIds.length&&['queue','elite','chapter'].includes(mode.value))throw Error('请先添加追捕目标');await api('config',{huntMode:mode.value,replaySteps:Math.max(1,Math.min(+steps.value,99))});refresh()});
    const steer=button(ctrlRow,enabled?'关闭自动领航':'开启自动领航',async()=>{if(!enabled&&!queueIds.length)throw Error('请先添加目标');await api('config',{shinyAuto:!enabled});refresh()},'fact');

    // 2. 插件一键补齐策略卡
    renderStrategyCard(p,data,saveOrder);

    // 3. 分地区异色图鉴精灵网格
    const wrap=card(p,'分地区异色图鉴 · 点击精灵加入/移出追踪队列');
    if(!savedDexRegion||!data.some(d=>d.key===savedDexRegion))savedDexRegion=data[0].key;

    const regBar=el(wrap,'div',null,'freg-tabs');
    const progWrap=el(wrap,'div',null,'freg-prog');
    const searchRow=el(wrap,'div',null,'fdex-search-row');
    const searchInput=el(searchRow,'input',null,'fdex-search-input');
    searchInput.type='search';
    searchInput.placeholder='在本地区搜索精灵名称或 #编号…';
    searchInput.value=savedDexQuery;
    const searchClear=button(searchRow,'清除',()=>{savedDexQuery='';searchInput.value='';paintRegion()});
    searchClear.hidden=!savedDexQuery;
    searchInput.oninput=()=>{
      savedDexQuery=searchInput.value;
      searchClear.hidden=!savedDexQuery;
      paintRegion();
    };
    const filterBar=el(wrap,'div',null,'ffilter-bar');
    const gridWrap=el(wrap,'div');

    function paintRegion(){
      const d=data.find(x=>x.key===savedDexRegion)||data[0];
      const gotSet=new Set(d.got||[]);
      const planMap=new Map();
      for(const v of d.plan||[])if(!planMap.has(v.id))planMap.set(v.id,v);

      // 地区 tabs
      regBar.replaceChildren();
      for(const itemReg of data){
        const b=button(regBar,`${region(itemReg.key)} ${itemReg.n}/${itemReg.all}`,async()=>{
          savedDexRegion=itemReg.key;paintRegion();
        });
        b.setAttribute('aria-pressed',String(itemReg.key===d.key));
      }

      // 进度条
      progWrap.replaceChildren();
      const pct=d.all?Math.min(100,Math.round((d.n/d.all)*100)):0;
      const head=el(progWrap,'div',null,'freg-head');
      el(head,'span',`${region(d.key)} · ${d.n}/${d.all}（${pct}%）`);
      el(head,'span',`距下档 ${d.need??'已满'} · 加成 ${pc(d.bonus)}`,'fbadge gold');
      const bar=el(progWrap,'div',null,'freg-bar');
      const fill=el(bar,'div',null,'freg-fill');
      fill.style.width=pct+'%';

      // 筛选 & 整区一键加入
      filterBar.replaceChildren();
      const filters=[
        ['plan','推荐顺序'],
        ['missing','仅未闪'],
        ['wild','仅野外'],
        ['all','全部图鉴']
      ];
      for(const [fk,fl] of filters){
        const b=button(filterBar,fl,async()=>{savedDexFilter=fk;paintRegion()});
        b.setAttribute('aria-pressed',String(savedDexFilter===fk));
      }
      const planCatchable=(d.plan||[]).filter(v=>v.way!=='evolve').map(v=>v.id);
      if(planCatchable.length){
        button(filterBar,`＋ 本区推荐顺序 (${planCatchable.length})`,async()=>{
          const additions=planCatchable.filter(id=>!queueIds.includes(id));
          let before;
          const merged=await saveOrder(async(ids,q)=>{
            before=ids.length;
            const pending=await pendingTargets(additions,q);
            return [...new Set([...ids,...pending])].slice(0,100);
          });
          const added=merged.length-before;
          if(!added){message(wrap,before>=100?'追踪队列已满 100 个目标，未能新增':'本区推荐目标已全部在队列中');return}
          message(wrap,`已加入 ${added} 只本区目标`+(merged.length>=100?'（已达 100 上限）':''));
        },'fact');
      }

      // 精灵图片网格
      gridWrap.replaceChildren();
      let entries=[];
      if(savedDexFilter==='plan'){
        entries=(d.plan||[]).map(v=>({id:v.id,got:gotSet.has(v.id),plan:v}));
      }else if(savedDexFilter==='wild'){
        entries=(d.plan||[]).filter(v=>v.way==='wild').map(v=>({id:v.id,got:gotSet.has(v.id),plan:v}));
      }else{
        const allIds=Array.isArray(d.ids)&&d.ids.length?d.ids:(d.plan||[]).map(v=>v.id);
        entries=allIds.map(id=>({id,got:gotSet.has(id),plan:planMap.get(id)||null}));
        if(savedDexFilter==='missing')entries=entries.filter(x=>!x.got);
      }

      if(savedDexQuery.trim()){
        const qStr=savedDexQuery.trim().toLowerCase();
        entries=entries.filter(x=>('#'+x.id+' '+x.id+' '+name(x.id)).toLowerCase().includes(qStr));
      }

      if(!entries.length){
        row(gridWrap,savedDexQuery.trim()?'当前地区没有匹配该搜索词的精灵':(savedDexFilter==='all'?'暂无图鉴数据':'当前筛选条件下没有缺失的异色精灵 🎉'),'fmuted');
        return;
      }

      const grid=el(gridWrap,'div',null,'fdex-grid');
      for(const entry of entries){
        const rk=rankOf(entry.id);
        const tile=document.createElement('button');
        tile.type='button';
        tile.className='fdex-tile'+(entry.got?' is-got':'')+(rk?' is-queued':'');
        const fillsTip=entry.plan?.fills?.length?` · 可补齐 ${entry.plan.fills.map(name).join('、')}`:'';
        tile.title=`#${entry.id} ${name(entry.id)}`+(entry.got?' · 已获得异色':' · 未获得')+(entry.plan?` · ${WAY_LABEL[entry.plan.way]||entry.plan.way} ＋${entry.plan.gain}`:'')+fillsTip+(rk?` · 追踪队列 #${rk}（点击移出）`:'（点击加入追踪队列）');
        if(entry.plan){
          el(tile,'span',(WAY_LABEL[entry.plan.way]||entry.plan.way)+(entry.plan.gain>1?'+'+entry.plan.gain:''),'fdex-way');
        }
        if(rk)el(tile,'span','#'+rk,'fdex-tag rank');
        else if(entry.got)el(tile,'span','✦','fdex-tag star');
        sprite(tile,entry.id,{shiny:true});
        el(tile,'span',name(entry.id),'fdex-name');
        el(tile,'span','#'+entry.id,'fdex-id');
        tile.onclick=async()=>{
          tile.disabled=true;
          try{await saveOrder(setQueued(entry.id,!rk))}catch(e){message(wrap,e.message)}finally{tile.disabled=false}
        };
        grid.append(tile);
      }
    }

    paintRegion();

    // Auto-pruning and edits from other panels can change this queue while the dex stays open.
    const changes=globalThis.chrome?.storage?.onChanged;
    function dispose(){stopStatus();changes?.removeListener(onPrefs)}
    function onPrefs(delta,area){
      if(!qListWrap.isConnected){dispose();return}
      if((area&&area!=='local')||!delta[prefs])return;
      syncPrefs(delta[prefs].newValue||{});
    }
    function syncPrefs(next){
      const isOwner=!!account&&next.huntOwner===account;
      const ids=isOwner&&Array.isArray(next.huntIds)?next.huntIds:[];
      const modeChanged=q.huntMode!==next.huntMode||q.huntOwner!==next.huntOwner;
      const idsChanged=!sameQueue(queueIds,ids);
      const statusChanged=modeChanged||idsChanged||q.shinyAuto!==next.shinyAuto||q.globalPause!==next.globalPause;
      const stepsChanged=q.replaySteps!==next.replaySteps;
      if(!statusChanged&&!stepsChanged&&q.autoPruneShiny===next.autoPruneShiny)return;
      q=next;
      if(idsChanged)queueIds=[...ids];
      enabled=isOwner&&q.shinyAuto;
      steer.textContent=enabled?'关闭自动领航':'开启自动领航';
      toggle.checked=q.autoPruneShiny!==false;
      if(modeChanged){mode.value=isOwner?q.huntMode||'pilot':'pilot';mode.onchange()}
      if(stepsChanged)steps.value=q.replaySteps||7;
      if(statusChanged)refreshStatus();
      if(idsChanged){paintQueue();paintRegion()}
    }
    if(qListWrap.isConnected)changes?.addListener(onPrefs);
    return dispose;
  }

  async function road(p,refresh){
    const [infoData,dexData]=await Promise.all([api('info'),api('dex').catch(()=>[])]);
    const {prefs:q,ids,note,account,leader}=infoData;
    const own=q.huntOwner===account,enabled=own&&q.shinyAuto;
    const roadStatus=q.globalPause?'已暂停':!leader?'等待主标签':(enabled&&ids.length&&(!note||note==='原版 P0–P4'))?`领航中 · ${ids.length} 目标`:note;
    const c=card(p,'P-1 领航 · '+roadStatus);
    const cTitle=c.querySelector('strong');
    if(enabled&&ids.length&&leader&&!q.globalPause&&(!note||note==='原版 P0–P4'||note.includes('计算'))){
      setTimeout(()=>{
        if(!c.isConnected||!cTitle)return;
        api('info').then(fresh=>{
          if(!c.isConnected||!fresh)return;
          const fq=fresh.prefs||{},fOwn=fq.huntOwner===fresh.account,fOn=fOwn&&fq.shinyAuto&&(fresh.ids||[]).length>0;
          const fn=fq.globalPause?'已暂停':!fresh.leader?'等待主标签':(fOn&&(!fresh.note||fresh.note==='原版 P0–P4'))?`领航中 · ${(fresh.ids||[]).length} 目标`:(fresh.note||'原版 P0–P4');
          cTitle.textContent='P-1 领航 · '+fn;
        }).catch(()=>{});
      },1800);
    }

    // 快捷输入框
    async function saveOrder(mutate,extra){
      const {huntIds}=await writeQueue(account,mutate,extra);
      refresh();
      return huntIds;
    }
    const addRow=el(c,'div',null,'fbar-actions');
    const field=el(addRow,'input');field.placeholder='编号或完整名称';field.size=13;
    button(addRow,'加入',async()=>{const v=field.value.trim();const id=+v||+Object.keys(names).find(i=>name(i)===v);if(!names[id])throw Error('请检查编号或名称');await saveOrder(setQueued(id,true))});
    if(ids.length){
      button(addRow,'清空队列',()=>saveOrder(()=>[]));
    }
    const {allGotSet,syncPrune}=queuePruning(addRow,dexData,infoData,refresh,saveOrder);
    syncPrune(ids);

    // 有序精灵追踪队列（带图片 + 置顶/上移/下移/移除）
    if(!ids.length){
      row(c,'追踪队列为空（可在下方用插件一键策略，或切到「异色图鉴」按地区点图选择）','fmuted');
    }else{
      queueRows(c,ids,allGotSet,saveOrder);
    }

    // 模式与开关
    const ctrlRow=el(c,'div',null,'fbar-actions');
    const mode=select(ctrlRow,[['pilot','原版 P0–P4'],['queue','追捕队列'],['elite','精英 ✦'],['chapter','重玩 · 目标'],['items','重玩 · 道具'],['steps','重玩 · 联盟步数']],own?q.huntMode:'pilot');
    const steps=el(ctrlRow,'input');Object.assign(steps,{type:'number',min:1,max:99,value:q.replaySteps||7,title:'联盟步数'});steps.hidden=mode.value!=='steps';mode.onchange=()=>steps.hidden=mode.value!=='steps';
    button(ctrlRow,'应用模式',async()=>{if(!ids.length&&['queue','elite','chapter'].includes(mode.value))throw Error('请先添加追捕目标');await api('config',{huntMode:mode.value,replaySteps:Math.max(1,Math.min(+steps.value,99))});refresh()});
    button(ctrlRow,enabled?'关闭自动领航':'开启自动领航',async()=>{if(!enabled&&!ids.length)throw Error('请先添加目标');await api('config',{shinyAuto:!enabled});refresh()},'fact');
    row(c,'队列从上到下即抓取追踪顺序。恢复原版请选 P0–P4 并关闭领航。','fmuted');

    // 插件智能补齐策略卡（一键补齐所有异色）
    if(dexData.length)renderStrategyCard(p,dexData,saveOrder);

    // 下一闪预测 & 可遇物种（带精灵图）
    const view=el(p,'div');
    const idSet=new Set(ids);
    async function draw(args){
      const {f,n,options,later,plan}=await api('road',args);view.replaceChildren();
      const rc=card(view,'下一闪 #'+(f.now??'—')+' · 当前 #'+f.w);
      if(f.live){
        monRow(rc,f.live.id,'当前活跃 ✦ 异色目标 · 基础 '+pc(f.base)+' ｜ '+(item(f.active)||'未用果'),{shiny:true,badge:'✦ 活跃',badgeCls:'gold',inQueue:idSet.has(f.live.id),account,onQueueChange:refresh});
      }else{
        row(rc,'基础 '+pc(f.base)+' ｜ '+(item(f.active)||'未用果')+' ｜ '+(plan.kind||'远期'));
      }
      for(const v of [...f.ahead,...f.away].sort((a,b)=>a.n-b.n).slice(0,24))button(rc,'#'+v.n+(v.plain?'':' 果')+(v.away?' '+v.away.map(region).join('/') :''),()=>draw({n:v.n,mult:v.plain?1:f.top?.[1]?.mult||1}),n===v.n?'fact':'');
      const num=el(rc,'input');Object.assign(num,{type:'number',min:f.w,value:n??f.w});button(rc,'反查序号',()=>draw({n:Math.max(f.w,+num.value)}));

      const opts=card(view,'#'+(n??'—')+' · 可遇物种');
      if(!options.length)row(opts,'暂无可预测的地点');
      for(const x of options){
        monRow(opts,x.id,(chapter(x.ch)+(x.place?' / '+x.place:''))+' · '+pc(x.p)+(x.ok?'':x.berry?' · 需 '+item(x.berry):' · 暂不可达'),{
          shiny:true,
          badge:x.ok?'可达':x.berry?'需果':'不可达',
          badgeCls:x.ok?'teal':'',
          inQueue:idSet.has(x.id),account,
          onQueueChange:refresh
        });
      }

      const d=details(view,'未来 24 小时 · '+later.length+' 个窗口');
      for(const x of later){
        monRow(d,x.id,time(x.at)+' – '+time(x.until)+' · '+(x.keys||[]).join('/'),{shiny:true,inQueue:idSet.has(x.id),account,onQueueChange:refresh});
      }
    }
    await draw({});
  }

  async function eggs(p){
    const {egg,tower}=await api('eggs');
    if(egg){
      const titleExtra=(egg.sd>1?' · 百变×'+egg.sd:'')+(egg.twinRate>0?' · 双蛋'+egg.twinRate+'%':'');
      const c=card(p,'蛋闪 · 待入位赠蛋 '+egg.gifts+titleExtra);
      if(egg.noParent)row(c,'尚未安排亲代');
      row(c,'已孵 '+egg.hatched+' · 各档首枚 '+egg.tiers.map(x=>x??'—').join(' / '));
      for(const x of [...egg.incubator,egg.nextEgg,...egg.later].filter(Boolean)){
        const sid=x.species||x.id;
        const twoShiny=x.two&&(x.two.shiny===true);
        const anyShiny=x.shiny===true||twoShiny;
        const parts=['#'+(x.k??'赠')+(x.two&&x.two.k!=null?'+#'+x.two.k:'')];
        if(x.pct!=null)parts.push(x.pct+'%');
        if(x.sd>1)parts.push('×'+x.sd);
        if(x.two)parts.push('×2双蛋'+(twoShiny?'✦':''));
        if(x.hl>0)parts.push('Lv'+x.hl);
        const badgeParts=[];
        if(x.shiny==null&&!twoShiny)badgeParts.push('未知');
        else badgeParts.push(anyShiny?'✦ 异色':'普通');
        if(x.two)badgeParts.push('×2');
        if(x.sd>1)badgeParts.push('×'+x.sd);
        monRow(c,sid,parts.join(' · '),{
          shiny:anyShiny,
          badge:badgeParts.join(' '),
          badgeCls:anyShiny?'gold':'',
          hideAdd:true
        });
      }
    }
    const c=card(p,'对战塔 · 含上周奖励');
    if(!tower?.length)row(c,'暂无塔蛋记录');
    for(const x of tower||[]){
      monRow(c,x.id,'第 '+x.w+' 周 · '+x.f+'F'+(x.won?' · 已取得':''),{shiny:true,badge:x.won?'已取得':'塔蛋',badgeCls:x.won?'teal':'gold',hideAdd:true});
    }
  }

  const raids=(p,r)=>{
    const c=card(p,'每日团战 · '+r.bots+' 名助战');
    row(c,'今日 '+(r.draw?.day||'未开放')+' ｜ 重抽 '+(region(r.reroll)||'暂无'));
    for(const x of r.list.filter(x=>['raid','elite','mraid','mch','lz'].includes(x.kind))){
      const kindLbl={raid:'团战',elite:'精英',mraid:'传说 Mega',mch:'章节 Mega',lz:'据点'}[x.kind]||x.kind;
      const sid=Number.isFinite(Number(x.id))?Number(x.id):null;
      if(sid){
        monRow(c,sid,(x.label||'')+(x.reg?' · '+region(x.reg):''),{shiny:x.kind==='elite',badge:x.done?'已完成':kindLbl,badgeCls:x.done?'teal':x.kind==='elite'?'gold':'',hideAdd:true});
      }else{
        row(c,kindLbl+' · '+(x.label||name(x.key))+' '+(x.done?'已完成':x.reg||''));
      }
    }
    return c;
  };

  const ALL_DEX_REGIONS=[
    ['all','全国',0,Infinity],
    ['kanto','关都',1,151],
    ['johto','城都',152,251],
    ['hoenn','丰缘',252,386],
    ['sinnoh','神奥',387,493],
    ['unova','合众',494,649],
    ['kalos','卡洛斯',650,721],
    ['forms','特殊形态',722,Infinity]
  ];

  mount('dex',['721 缺口行动','异色图鉴与一键补齐','全图鉴与形态'],[null,dex,async (p,refresh)=>{
    const [data,infoData]=await Promise.all([
      api('dexList').catch(()=>Object.entries(names).map(([i,v])=>[+i,v[0]])),
      api('info').catch(()=>({ids:[]}))
    ]);
    let queueIds=[...(infoData?.ids||[])];
    const rankOf=id=>queueIds.indexOf(id)+1;
    let ownFilter='all', regFilter='all', viewMode='grid';

    const totalCount=data.length;
    const ownedCount=data.filter(x=>x[2]).length;
    const shinyCount=data.filter(x=>x[3]).length;
    const missingCount=data.filter(x=>x[2]===false).length;
    const pct=totalCount?Math.round((ownedCount/totalCount)*100):0;

    const headCard=card(p,`全图鉴与形态浏览 · 共 ${totalCount} 项`);
    const headMeta=el(headCard,'div',null,'freg-head');
    el(headMeta,'span',`已拥有 ${ownedCount}/${totalCount}（${pct}%）· 缺口 ${missingCount}`);
    el(headMeta,'span',`✦ 已闪 ${shinyCount}`,'fbadge gold');
    const progBar=el(headCard,'div',null,'freg-bar');
    const progFill=el(progBar,'div',null,'freg-fill');
    progFill.style.width=pct+'%';

    const searchRow=el(headCard,'div',null,'fdex-search-row');
    const input=el(searchRow,'input',null,'fdex-search-input');
    input.type='search';
    input.placeholder='搜索精灵名称或 #编号（如 皮卡丘 / 150 / 超级）…';
    const clearBtn=button(searchRow,'清除',()=>{input.value='';clearBtn.hidden=true;paint()});
    clearBtn.hidden=true;

    const ownBar=el(headCard,'div',null,'ffilter-bar');
    const ownBtns=[];
    const ownModes=[
      ['all',`全部 (${totalCount})`],
      ['missing',`未拥有 (${missingCount})`],
      ['owned',`已拥有 (${ownedCount})`],
      ['shiny',`✦ 已闪 (${shinyCount})`],
      ['unshiny',`未闪 (${Math.max(0,totalCount-shinyCount)})`]
    ];
    for(const [k,lbl] of ownModes){
      const b=button(ownBar,lbl,()=>{
        ownFilter=k;
        ownBtns.forEach(([mk,mb])=>mb.setAttribute('aria-pressed',String(mk===ownFilter)));
        paint();
      });
      b.setAttribute('aria-pressed',String(k===ownFilter));
      ownBtns.push([k,b]);
    }
    const modeToggle=button(ownBar,'☰ 列表',()=>{
      viewMode=viewMode==='grid'?'list':'grid';
      modeToggle.textContent=viewMode==='grid'?'☰ 列表':'▦ 网格';
      paint();
    });
    modeToggle.title='切换图鉴网格/列表视图';

    const regBar=el(headCard,'div',null,'freg-tabs');
    const regBtns=[];
    for(const [rk,rl] of ALL_DEX_REGIONS){
      const b=button(regBar,rl,()=>{
        regFilter=rk;
        regBtns.forEach(([k,btn])=>btn.setAttribute('aria-pressed',String(k===regFilter)));
        paint();
      });
      b.setAttribute('aria-pressed',String(rk===regFilter));
      regBtns.push([rk,b]);
    }

    const listCard=card(p);
    const list=el(listCard,'div');
    let shownLimit=0;
    const gridTilesById=new Map();

    function syncGridTileBadge(tile,id,title,got,star){
      const rk=rankOf(id);
      tile.className='fdex-tile'+(star?' is-got':(got?' is-owned-plain':' is-missing'))+(rk?' is-queued':'');
      tile.title=`#${id} ${title} · `+(star?'✦ 已拥有异色':got?'已拥有普通':'尚未收录')+(rk?` · 追踪队列 #${rk}（点击移出）`:'（点击加入追踪队列）');
      const oldTag=tile.querySelector('.fdex-tag');
      if(oldTag)oldTag.remove();
      if(rk){
        const tag=document.createElement('span');tag.className='fdex-tag rank';tag.textContent='#'+rk;tile.prepend(tag);
      }else if(star){
        const tag=document.createElement('span');tag.className='fdex-tag star';tag.textContent='✦';tile.prepend(tag);
      }else if(got){
        const tag=document.createElement('span');tag.className='fdex-tag owned';tag.textContent='✓';tile.prepend(tag);
      }
    }

    async function toggleQueue(id){
      const {huntIds}=await writeQueue(infoData.account,setQueued(id,!rankOf(id)));
      queueIds=huntIds;
      if(viewMode==='grid'&&gridTilesById.size){
        for(const [tid,meta] of gridTilesById.entries()){
          syncGridTileBadge(meta.tile,tid,meta.title,meta.got,meta.star);
        }
      }else{
        paint({preserveShown:true});
      }
    }

    function paint(opts={}){
      const preserveShown=Boolean(opts&&opts.preserveShown);
      const mainEl=document.getElementById('cockpitMain');
      const savedScroll=preserveShown&&mainEl?mainEl.scrollTop:null;
      list.replaceChildren();
      gridTilesById.clear();
      const q=input.value.trim().toLowerCase();
      const regDef=ALL_DEX_REGIONS.find(r=>r[0]===regFilter)||ALL_DEX_REGIONS[0];
      const a=data.filter(([id,title,got,star])=>{
        if(id<regDef[2]||id>regDef[3])return false;
        if(ownFilter==='missing'&&got!==false)return false;
        if(ownFilter==='owned'&&!got)return false;
        if(ownFilter==='shiny'&&!star)return false;
        if(ownFilter==='unshiny'&&star)return false;
        if(q&&!('#'+id+' '+id+' '+title).toLowerCase().includes(q))return false;
        return true;
      });
      el(list,'div',`匹配 ${a.length} 项`+(viewMode==='grid'?' · 点击卡片加入/移出异色追踪队列':''),'fmon-sub');
      if(!a.length){
        row(list,'没有符合当前筛选条件的精灵','fmuted');
        return;
      }
      const pageSize=viewMode==='grid'?90:60;
      const targetCount=preserveShown&&shownLimit>pageSize?Math.min(a.length,shownLimit):Math.min(a.length,pageSize);
      shownLimit=targetCount;
      let n=0;
      const container=viewMode==='grid'?el(list,'div',null,'fdex-grid'):el(list,'div');
      function renderSlice(batchEnd){
        for(const [id,title,got,star] of a.slice(n,batchEnd)){
          const rk=rankOf(id);
          if(viewMode==='grid'){
            const tile=document.createElement('button');
            tile.type='button';
            sprite(tile,id,{shiny:!!star});
            el(tile,'span',title,'fdex-name');
            el(tile,'span','#'+id,'fdex-id');
            syncGridTileBadge(tile,id,title,got,star);
            tile.onclick=async()=>{
              tile.disabled=true;
              try{await toggleQueue(id)}catch(e){message(listCard,e.message)}finally{tile.disabled=false}
            };
            container.append(tile);
            gridTilesById.set(id,{tile,title,got,star});
          }else{
            monRow(container,id,star?'已拥有异色':got?'已拥有普通':got===false?'图鉴缺口':'',{
              shiny:!!star,
              badge:star?'✦ 异色':got?'已有':got===false?'缺口':'',
              badgeCls:star?'gold':got?'teal':'',
              inQueue:rk>0,account:infoData.account,
              onQueueChange:ids=>{queueIds=ids;paint({preserveShown:true})}
            });
          }
        }
        n=batchEnd;
        shownLimit=Math.max(shownLimit,n);
        if(n<a.length){
          button(list,`显示更多（剩余 ${a.length-n} 项）`,b=>{
            b.remove();
            renderSlice(Math.min(a.length,n+pageSize));
          });
        }
      }
      renderSlice(targetCount);
      if(savedScroll!==null&&mainEl)mainEl.scrollTop=savedScroll;
    }
    input.oninput=()=>{clearBtn.hidden=!input.value.trim();paint()};
    paint();
  }]);
  return {$,el,row,card,details,button,select,api,name,pc,time,mount,dex,raids,message,region,item,chapter,sprite};
})();
