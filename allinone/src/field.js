/* 观测模块：路闪候选、超级石指南与未来亲本蛋预测（纯只读，收藏保存在本扩展）。 */
(function(P) {
  'use strict';
  const {esc,clock,arr}=P.util,{tag,typeChip,empty,line}=P.html, {ui,dex,store}=P;
  const region=k=>P.data.regions.find(r=>r.key===k)?.name || k;
  const state={ step:1,trials:20,preview:'live',wildFilter:'missing', wildRegion:'', stoneFilter:'missing', wildSize:18, stoneSize:14 };
  const books={wild:{},stones:{}};
  const megaInventory=(s,key,shiny)=>{
    const pair=s?.mega?.[shiny?'s':'g']?.[key];
    const count=i=>Math.max(0,Math.floor(Number(pair?.[i])||0));
    return {ready:count(0),used:count(1)};
  };
  const seq67=s=>Number.isSafeInteger(s?.wildN)?s.wildN:Math.floor(+s?.stats?.battles||0);
  function stoneReadyNow(x,d){
    if(x.full||x.source==='其他'||!d.gate||!x.unlocked)return false;
    if(x.waiting&&x.route)return true;
    const r=x.required||[];
    if(r.some(m=>!m.own||!m.available||!m.party))return false;
    if(x.clash||x.blocker)return false;
    if(!x.openNow||!x.route||x.wait)return false;
    return true;
  }
  function key(tab,s) {
    const t=s.trainer||{},now=P.now();
    const legacyAway=!s.link?.stash?.buffs&&s.link?.side==='to';
    const active=b=>b?.until>now&&!(legacyAway&&b.side==='from');
    const stamp=[t.id,t.since,P.data.build.bundle,Math.floor(now/3600000),s.adv?.unlocked,s.mons?.length];
    if(tab==='wild')stamp.push(state.step,state.trials,state.preview,s.wildN??s.stats?.battles,s.adv?.chapter,JSON.stringify(s.buffs||{}),
      s.link?.side,+active(s.buffs?.shiny),Object.keys(s.dex||{}).length,JSON.stringify(s.team),s.adv?.badges?.length);
    else stamp.push(JSON.stringify([s.mega,s.stats?.battles,s.adv?.badges,s.adv?.unlocked,s.team,s.road,s.candy?.run?.mons?.map(x=>x.src),
      s.roam?.at,active(s.buffs?.dex),active(s.buffs?.rare),s.link?.side,
      s.mons?.filter(m=>[94,181,308,323,354,475,282].includes(dex.baseOf(m.id))).map(m=>[m.uid,m.id,m.rank,m.shiny,m.level])]));
    return stamp.join('/');
  }
  function load(tab,s,force=false) {
    const entry=books[tab], k=key(tab,s), t=Date.now();
    const opts=tab==='wild'?{trials:state.trials,step:state.step,preview:state.preview}:{route:'pace',swap:false,reserved65:[]};
    const visible=()=>ui.tab===tab;
    const tagKey=JSON.stringify([s.trainer?.since,s.trainer?.id,opts]);
    if(entry.tag!==tagKey){entry.value=null;entry.error='';entry.tag=tagKey;force=true;}
    if(tab==='stones'&&entry.value&&entry.key!==k&&Math.floor(entry.value.time/3600000)!==Math.floor(P.now()/3600000)&&!entry.busy)force=true;
    if(entry.busy){if(force)entry.due=true;return entry;}
    if(!force&&entry.key===k&&t-entry.at<45000)return entry;
    if(!force&&entry.at&&t-entry.at<(tab==='wild'?1800:1200))return entry;
    entry.busy=true;entry.error='';
    P.engine.sync().then(()=>P.engine.call(tab==='wild'?'wildGuide':'stoneGuide',opts)).then(data=>{
      if(entry.tag===tagKey)entry.value=data;
    }).catch(e=>{
      if(entry.tag===tagKey){entry.error=String(e.message||e);entry.value=null;}
    }).finally(()=>{
      entry.at=Date.now();entry.key=k;entry.busy=false;
      if(entry.due&&visible()&&P.app.save){entry.due=false;load(tab,P.app.save,true);}
      if(visible())ui.render();
    });
    return entry;
  }
  const button=(act,text,props='',on=false)=>'<button class="btn small'+(on?' main':'')+'" data-act="'+act+'" '+props+' type="button">'+text+'</button>';
  function filters(keyName, pairs) {
    return '<div class="guide-switch">'+pairs.map(([k,v])=>button('guide-set',esc(v),'data-key="'+keyName+'" data-v="'+esc(k)+'"',state[keyName]===k)).join('')+'</div>';
  }
  function search(id,label) {
    return '<input class="search guide-search" data-input="'+id+'" aria-label="'+esc(label)+'" placeholder="'+esc(label)+'" autocomplete="off" value="'+esc(ui.query(id))+'">';
  }
  function searchTerm(id){return String(ui.query(id)||'').trim().toLowerCase();}
  const page=(tab,render)=>()=>{
    const s=P.app.save;if(!s)return P.html.noSave();
    const e=load(tab,s), refresh=button('guide-reload',e.busy?'核对中…':'刷新','data-book="'+tab+'"'+(e.busy?' disabled':''));
    if(e.error)return '<div class="note bad">'+esc(e.error)+'</div>'+refresh;
    if(!e.value)return '<div class="card">正在用本地游戏副本核对'+(tab==='wild'?'普通野外遭遇…':'超级石与限时活动…')+'</div>';
    const stamp=key(tab,s)===e.key?'更新于 '+clock(e.value.time,P.now(),true):'存档已变化，以下为上次结果';
    return '<div class="guide-top"><span>'+esc(stamp)+'</span>'+refresh+'</div>'+render(e.value);
  };
  const more=(keyName,size,n)=>size<n?'<div class="acts">'+button('guide-more','再看 '+Math.min(n-size,24)+' 条','data-key="'+keyName+'"')+'</div>':'';
  const gotoMon=(id,from,title)=>button('mon-open',esc(title),'data-id="'+id+'" data-from="'+from+'"');

  function wild(d) {
    const delta=seq67(P.app.save)-d.seq;
    if(delta){
      if(delta<0||d.rates.some(v=>v.hits[0]<=delta)){
        const e=books.wild;
        if(!e.busy)setTimeout(()=>{if(ui.tab==='wild'&&!e.busy&&e.value===d)load('wild',P.app.save,true);},200);
        return '<div class="card">闪位已变化，正在重新计算…</div>';
      }
      d={...d,rates:d.rates.map(v=>({...v,hits:v.hits.map(n=>n-delta)})),regionInfo:d.regionInfo.map(v=>({...v,distance:v.distance?v.distance-delta:null})),rows:d.rows.map(v=>({...v,distance:v.distance-delta}))};
    }
    const q=searchTerm('wildq'),r=d.regionInfo.find(v=>v.key===state.wildRegion)||
      d.regionInfo.find(v=>v.key===P.data.regions[P.data.chapters[d.home]]?.key)||d.regionInfo[0];
    let h='<div class="card guide-feature"><div class="title">第 '+d.step+' 个野外异色位<span class="sp"></span>'+tag((r?.name||'当前地区')+' ×'+(r?.mult||1),'ok')+'</div>'+
      '<div class="guide-big">'+(r?.distance?'<strong>'+r.distance+'</strong> 次普通遭遇':'未找到')+'</div>'+
      '<div class="meta">从下一次普通野外遭遇算起。走路、训练家战、游走传说和团体战不占次数。</div>';
    h+='<div class="guide-select"><select aria-label="异色位" data-guide="step">'+[1,2,3,4,5].map(i=>
      '<option value="'+i+'"'+(d.step===i?' selected':'')+'>第 '+i+' 个闪位</option>').join('')+'</select>'+
      '<select aria-label="异色树果" data-guide="preview">'+[['live','当前加成'],['on','假设树果生效'],['off','不计树果']].map(([id,text])=>
       '<option value="'+id+'"'+(d.preview===id?' selected':'')+'>'+text+'</option>').join('')+'</select></div>';
    if(d.preview!=='live')h+='<div class="note warn">在存档副本里预览'+(d.preview==='on'?'树果生效':'无树果')+'时的结果，未使用道具。</div>';
    for(const v of d.rates) h+='<div class="guide-hits'+(v.mult===r?.mult?' current':'')+'"><b>×'+v.mult+'</b>'+v.hits.map((n,i)=>'<span'+(i+1===d.step?' style="outline:1px solid currentColor;font-weight:bold"':'')+'>'+n+'</span>').join('')+'</div>';
    h+='<div class="meta">图鉴集齐和闪光树果各提供一档加成。'+(d.active&&d.active>P.now()?'当前树果效果到 '+esc(clock(d.active,P.now()))+'。':'')+'</div></div>';
    h+='<h2>各路线候选<small>当前天气和时段</small></h2>';
    h+='<div class="line"><span>每处推演</span><select aria-label="异色模拟次数" data-guide="trials">'+
      [[6,'快速 · 6 次'],[20,'分层 · 20 次'],[40,'精细 · 40 次']].map(([n,t])=>'<option value="'+n+'"'+(n===d.trials?' selected':'')+'>'+t+'</option>').join('')+'</select></div>';
    if(d.noTeam)return h+empty('请先在游戏里组成冒险队伍。');
    h+='<div class="guide-select"><select aria-label="地区" data-guide="wildRegion"><option value="">全部地区</option>'+
      d.regionInfo.map(v=>'<option value="'+esc(v.key)+'"'+(v.key===state.wildRegion?' selected':'')+'>'+esc(v.name)+' ×'+v.mult+'</option>').join('')+'</select>'+
      filters('wildFilter',[['missing','未持有'],['new','未登记'],['all','全部']])+'</div>';
    h+=search('wildq','搜索宝可梦、图鉴号、属性或路线');
    const rows=d.rows.filter(x=>x.rollsPass75&&(!state.wildRegion||x.region===state.wildRegion)&&(state.wildFilter!=='missing'||!x.owned)&&(state.wildFilter!=='new'||!x.registered)&&
      (!q||[dex.name(x.id),dex.no(x.id),x.loc,region(x.region),P.data.chapterNames[x.ch],...dex.types(x.id).map(dex.typeName)].join(' ').toLowerCase().includes(q)));
    h+='<div class="meta">'+new Set(rows.map(x=>x.id)).size+' 种 · '+rows.length+' 处。只列出无需捕获果也通过判定的候选。命中次数指遭遇该物种的样本数。到达时的天气、树果效果和进化阶段都可能变化。</div>';
    if(!rows.length)return h+empty('当前闪位没有符合条件的候选，可切换到下个闪位或其他地区。');
    h+='<div class="card flat">'+rows.slice(0,state.wildSize).map(x=>'<div class="guide-row"><div><b>'+esc(dex.name(x.id))+'</b> <small>命中 '+x.hits+'/'+x.trials+'</small> '+
      (x.owned?tag('已有',''):x.registered?tag('曾登记',''):tag('未登记','ok'))+'<div class="meta">'+esc(region(x.region))+' · '+esc(P.data.chapterNames[x.ch])+'<br>'+esc(x.loc)+' · '+dex.types(x.id).map(typeChip).join(' ')+'</div></div>'+
      '<div class="guide-right"><b>第 '+x.distance+' 次</b>'+gotoMon(x.id,'wild','查看图鉴')+'</div></div>').join('')+'</div>';
    return h+more('wildSize',state.wildSize,rows.length)+'<div class="meta">候选按当前天气和加成计算，特殊事件与无法重放的路线已略过。变化后点刷新。</div>';
  }

  function stones(d) {
    const pins=new Set(arr(store.get('stonePins'))), q=searchTerm('stoneq');
    const live=d.rows.filter(x=>x.on), open=live.filter(x=>!x.full);
    const pool=d.rows.filter(x=>{
      if(state.stoneFilter==='missing'&&x.full)return false;
      if(state.stoneFilter==='now'&&!stoneReadyNow(x,d))return false;
      if(state.stoneFilter==='normal'&&x.norm)return false;
      if(state.stoneFilter==='colour'&&x.shiny)return false;
      if(state.stoneFilter==='star'&&!pins.has(x.key))return false;
      if(state.stoneFilter==='raid'&&x.source!=='章节团体战')return false;
      if(state.stoneFilter==='map'&&!['定点','野外'].includes(x.source))return false;
      return !q||[dex.itemName(x.key),dex.name(x.base),x.source,x.when,x.hint,...x.locations.map(a=>a.loc),...(x.family||[]).map(id=>dex.name(id))].join(' ').toLowerCase().includes(q);
    }).sort((a,b)=>+pins.has(b.key)-+pins.has(a.key));
    let h='<div class="card guide-feature"><div class="title">超级石收集<span class="sp"></span>'+tag('两色齐全 '+d.rows.filter(x=>x.full).length+' / '+d.rows.length,'ok')+'</div>'+
      '<div class="guide-stat"><span>普通 <b>'+d.rows.filter(x=>x.norm).length+'</b></span><span>异色 <b>'+d.rows.filter(x=>x.shiny).length+'</b></span><span>活动中 <b>'+live.length+'</b></span></div>'+
      '<div class="meta">'+(!d.done?'尚未通关卡洛斯联盟，部分获取途径还未开放。':open.length?'当前开放且尚未集齐的有 '+esc(open.map(x=>dex.itemName(x.key)).join('、'))+'。':'当前没有缺少的章节团体战开放。')+'</div>'+
      '<div class="acts">'+button('guide-set','看团体战','data-key="stoneFilter" data-v="raid"')+'</div></div>';
    h+=filters('stoneFilter',[['missing','未集齐'],['now','当前可刷'],['normal','缺普通'],['colour','缺异色'],['raid','团体战'],['map','野外 / 定点'],['star','收藏'],['all','全部']])+search('stoneq','搜超级石、宝可梦或地点');
    h+='<div class="meta">共 '+pool.length+' 条。次数仅统计满足地点、时段和队伍条件的有效判定，团体战按胜利次数计。收藏会置顶。</div>';
    if(!pool.length)return h+empty('没有符合条件的超级石。点击各项右侧的星形即可收藏。');
    for(const x of pool.slice(0,state.stoneSize)){
      const pin=pins.has(x.key);
      h+='<div class="card guide-stone"><div class="title"><span>'+esc(dex.itemName(x.key))+'</span><span class="sp"></span>'+tag(x.source,'')+
        button('stone-pin',pin?'★':'☆','aria-label="'+(pin?'取消收藏':'收藏')+esc(dex.itemName(x.key))+'" data-id="'+esc(x.key)+'"',pin)+'</div>';
      h+='<div class="guide-tags">'+tag(x.norm?'普通已得':'缺普通',x.norm?'ok':'warn')+tag(x.shiny?'异色已得':'缺异色',x.shiny?'ok':'warn')+
        (x.on?tag('开放中','gold'):'')+(x.waiting?tag('待拾取','gold'):'')+'</div>';
      if(x.when||x.source==='章节团体战')h+=line('条件',esc(x.when||'限时开放')+
        (x.openNow?(x.until?' · 至 '+esc(clock(x.until,P.now())):' · 当前开放'):x.window?' · '+esc(clock(x.window,P.now()))+' 开始':
         x.source==='章节团体战'&&d.gate&&!x.full&&!(x.shinyRaid&&x.shiny)?' · '+d.spanHours+' 小时内未见窗口':''));
      if(x.blocker&&!x.waiting)h+='<div class="meta">此地点将优先判定'+esc(dex.itemName(x.blocker))+'，请调整队伍或等条件变化。</div>';
      if(x.locations.length)h+=line('位置',x.locations.map(y=>esc([P.data.chapterNames[y.ch],y.loc].filter(Boolean).join(' · '))+(y.open===false?'（未开放）':'')).join('<br>'));
      if(x.family)h+=line('遭遇目标',x.family.map(id=>esc(dex.name(id))).join('、')+(!x.locations.length?'（不限指定道路）':''));
      if(x.family&&!x.locations.length)h+='<div class="acts">'+x.family.map(id=>gotoMon(id,'stones','查 '+dex.name(id))).join('')+'</div>';
      if(x.required)h+=line('队伍要求',x.required.map(m=>tag(dex.name(m.id)+(m.own?'':' · 未持有'),m.own?'':'warn')).join(' '));
      if(x.wait)h+=line('间隔','还需 '+x.wait+' 场战斗');
      if((x.source==='定点'||x.source==='章节团体战')&&!x.full&&!x.waiting)h+=line('下次判定',(x.source==='定点'?'':x.nextShiny?'异色首领 · ':'普通首领 · ')+(x.nextShiny&&x.shiny?'该色已持有':(100*x.rate).toFixed(1)+'%')+(x.boosted?' · 概率已提升':''));
      if(x.hint)h+=line('来源',esc(x.hint));
      if(x.progress)h+=line('进度',x.progress.map((v,i)=>(i?'异色 ':'普通 ')+(v?v.join(' / '):'—')).join(' · '));
      if(x.route?.options?.length){
        const opts=x.route.options,first=opts[0];
        h+='<div class="guide-tip"><b>推荐 · '+esc(x.route.chapter)+'</b><br>'+esc(first.loc.join(' → '))+' · 每轮约 '+first.value.toFixed(2)+' 次目标遭遇'+
          (opts.length<2?'':'<details data-keep="farm-'+esc(x.key)+'"><summary>对比 '+opts.length+' 条可行路线</summary>'+
          opts.map((a,i)=>'<div class="meta">'+(i+1)+'. '+esc(P.data.chapterNames[a.ch]||String(a.ch+1))+' · '+esc(a.loc.join(' → '))+'<br>每轮 '+a.value.toFixed(2)+' 次 · 每百单位路程 '+(a.pace*100).toFixed(2)+' 次</div>').join('')+
          '<div class="meta">路程按草丛和沿途训练家的数量折算，实际耗时取决于战斗速度与重开时间。</div></details>')+'</div>';
      }
      if(x.forecast&&!x.full&&d.done){
        const fmt=(v,c)=>v===0?'待拾取':v==null?(x.shinyRaid&&!c?'主线赠礼':'8,000 次内未见'):'第 '+v+' 次';
        const items=x.forecast.map((v,i)=>(i?x.shiny:x.norm)?'':(i?'异色 ':'普通 ')+fmt(v,i)).filter(Boolean);
        h+='<div class="guide-tip">按颜色推演 · '+esc(items.join(' / '))+
          '<div class="meta">从下一次有效'+(x.source==='野外'?'家族遭遇':x.source==='定点'?'定点判定':'团体战胜利')+'算起，已计入共享掉落池和已有颜色。仅供本地参考。</div></div>';
      }
      if(x.next&&!x.full&&d.done&&(x.next.key&&x.next.key!==x.key||(x.next.shiny?x.shiny:x.norm))){
        const y=x.next, same=y.key&&y.key!==x.key;
        const duplicate=!same&&(y.shiny?x.shiny:x.norm);
        h+='<div class="guide-tip">本地推演 · 第 <b>'+y.distance+'</b> 次判定'+(same?'可能掉落 '+esc(dex.itemName(y.key)):'')+
          (y.shiny?' · 异色':' · 普通')+(duplicate?'（此颜色已持有）':'')+'</div>';
      }
      if(!x.family||x.locations.length)h+='<div class="acts">'+gotoMon(x.base,'stones','查看 '+dex.name(x.base))+
        (x.locations[0]?.open?button('guide-weather','查天气','data-ch="'+x.locations[0].ch+'"'):'')+'</div></div>';
    }
    return h+more('stoneSize',state.stoneSize,pool.length);
  }

  const oldNursery=P.views.nursery;
  P.views.nursery=()=>{
    const s=P.app.save;if(!s)return P.html.noSave();
    let h=(P.data.solo?'<div class="note ok">本地孵化 · 本版无需联网判定新蛋异色。旧蛋已有结果时沿用原结果。</div>':'')+oldNursery();
    const a=P.nursery.analyze(s,P.now());
    if(a.ready&&P.data.pension.nurse&&a.residents.some(x=>dex.baseOf(x.mon.id)===P.data.pension.nurse)&&P.world(s).regionDone('kalos')){
      const list=[false,true].map((sh,i)=>{
        const inv=megaInventory(s,'audinite',sh);
        const cap=P.data.pension.nurseQuota;
        return (i?'异色':'普通')+' '+(inv.ready+inv.used?'已持有':Math.min(cap,+s.mega?.au?.[i]||0)+' / '+cap);
      });
      h+='<div class="card"><div class="title">差不多娃娃进化石</div>'+esc(list.join(' · '))+'<div class="meta">有其他非百变怪住客时，尚未拿到同色石头的差不多娃娃会暂时退出选亲。</div></div>';
    }
    return h+P.eggCard72(a,12);
  };
  P.eggCard72=(live,count)=>{
    if(!live?.canPredict||!P.data.solo)return '';
    const gifts=live.gifts?.length?'<div class="note">先入位的赠送蛋 · 不占靛莓次数<br>'+live.gifts.map(x=>'#'+x.k+' '+esc(dex.name(x.id))+(x.shiny?' · 异色':' · 普通')).join('<br>')+'</div>':'';
    if(!live.breeding)return gifts;
    const sig=JSON.stringify([live.nextBreedK,live.bxCount,live.layers.map(v=>[v.mon.uid,v.mon.id,v.mon.shiny,v.pos])]);
    const f=P.app.memo('egg72'+sig,()=>P.nursery.forecast(live,12,16000));
    const label=x=>x?'第 '+x.n+' 颗 · #'+x.k:'前 16000 颗未命中';
    const rows=f.rows.slice(0,count).map(x=>{
      const m=x.parent;
      const msg=x.natural?'自然异色':x.charged?'加成异色':x.berryOnly?'补果可闪':'普通';
      const who=(m.shiny?'★ ':'')+m.name+' · '+m.pos+' 号位';
      return '<li><span class="n">#'+x.k+'</span><span class="m"><b>'+esc(dex.name(x.eggId))+'</b><br><small>'+esc(who)+(x.covered?' · 已覆盖':'')+'</small></span>'+tag(msg,x.charged?'gold':x.berryOnly?'ok':'')+'</li>';
    }).join('');
    return gifts+'<div class="card"><div class="title">按当前寄放 · 未来 '+count+' 颗亲本蛋</div>'+
      line('自然异色',label(f.next.natural))+line('靛莓可改变',label(f.next.berryOnly))+
      '<ul class="rows">'+rows+'</ul><div class="meta"># 为产蛋序号。按当前寄放顺序持续产蛋时成立。插入其他蛋、调整亲本后重算。补果可闪仅表示机会。</div></div>';
  };

  let last67='';
  P.views.wild=page('wild',wild);
  window.PCG_QOL.pollUI(()=>{
    if(!ui.el||ui.tab!=='wild'||!P.app.save)return;
    if(window.PCG_QOL.isMobile && (!document.querySelector('#screen-adventure.active:not([hidden])') ||
      !ui.el.querySelector('[data-book="wild"]') || !P.app.save.adv?.nodes?.some(n=>n?.type==='wild')))return;
    const k=String(seq67(P.app.save));
    if(last67!==k){last67=k;ui.scheduleRender(60);}
  },500,false,()=>2500);
  P.views.stones=page('stones',stones);
  P.stoneEntry=s=>load('stones',s);
  Object.assign(ui.actions,{
    'guide-set':d=>{if(['wildFilter','stoneFilter'].includes(d.key)){state[d.key]=d.v;state.wildSize=18;state.stoneSize=14;ui.render(true);}},
    'guide-more':d=>{if(['wildSize','stoneSize'].includes(d.key)){state[d.key]+=24;ui.render(true);}},
    'guide-reload':d=>{if(books[d.book]){load(d.book,P.app.save,true);ui.render(true);}},
    'stone-pin':d=>{const k=d.id, pins=arr(store.get('stonePins'));store.set('stonePins',pins.includes(k)?pins.filter(x=>x!==k):[k,...pins]);ui.render(true);},
    'guide-weather':d=>{store.put('wxChapter',+d.ch);ui.setTab('weather',true);}
  });
  ui.onChange(e=>{
    const k=e.target?.dataset?.guide,v=e.target?.value;
    if(k==='wildRegion')state.wildRegion=v;
    else if(k==='preview'&&['live','on','off'].includes(v))state.preview=v;
    else if(k==='step'&&[1,2,3,4,5].includes(+v))state.step=+v;
    else if(k==='trials'&&[6,20,40].includes(+v))state.trials=+v;
    else return;
    state.wildSize=18;ui.render(true);
  });
})(globalThis.PCC);
