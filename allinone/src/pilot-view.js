/* 自动化视图（精简版：自动练级、地下派遣与挂机设置）。 */
((P)=>{
  'use strict';
  const {ui,dex,planner,pilot}=P, {esc}=P.util, H=P.html, st=pilot.state;
  P.titles.automation='自动化';
  P.titles.guard='挂机设置';
  P.titles.autounder='地下派遣';

  const btn=(act,text,attr='',cls='')=>'<button class="btn small '+cls+'" type="button" data-act="'+act+'" '+attr+'>'+text+'</button>';
  const nav=(id,text)=>'<button class="btn small" type="button" data-tab="'+id+'">'+text+'</button>';
  const input=(key,min,max)=>'<input class="pn" type="number" min="'+min+'" max="'+max+'" data-pilot="'+key+'" value="'+(+pilot.config[key]||0)+'">';
  const opt=(key,text,sub='')=>'<label class="opt"><input type="checkbox" data-pilot="'+key+'"'+(pilot.config[key]?' checked':'')+'><span>'+text+(sub?'<small>'+sub+'</small>':'')+'</span></label>';
  const jump=(page,part,text)=>'<button type="button" class="btn small" data-tab="'+page+'" data-part="'+part+'">'+text+' ›</button>';
  const label=()=>P.recovery?.ctx.pendingReload&&P.recovery.ctx.notice||((planner.busy&&planner.progress)||st.status);

  const common=()=>'<div class="card"><div class="title">弹窗与暂停</div>'+
    opt('capturePopup','确认新捕获图鉴卡','仅确认单按钮的捕获提示，不处理放生或进化。')+
    opt('gemPopup','确认新获得的超级石','仅确认单按钮的获得提示。')+
    opt('stopShiny','遇到野外异色时暂停助手','游戏本身仍会继续战斗。')+
    '<div class="meta">所有任务共用。按 Alt + Shift + S 可随时暂停全部任务。</div></div>';

  P.views.guard=()=>{
    const s=P.app.save;
    if(!s)return H.noSave();
    const c=pilot.load(s),clock=P.recovery.parseTimes(c.refreshList),r=P.recovery.ctx;
    const resume='<div class="card"><div class="title">重连与续跑<span class="sp"></span>'+H.tag(r.held?'标签保护中':r.binding?'已绑定本页':'等待标签标识','')+'</div>'+
      opt('resume','刷新后点击继续并恢复运行','仅恢复当前标签页启动的任务和用量，手动暂停后不再恢复。')+
      opt('gameUpdate','游戏更新时自动重新加载','依赖刷新续跑。新版本核验失败时暂停受影响的功能。')+
      opt('reconnect','断线等待与异常恢复','断网期间停止提交，重连稳定后检查游戏。开启续跑时会尝试刷新。遇到存档冲突或登录要求保留现场。')+
      opt('returnScreen','阶段结束后返回原画面','完成换队、派遣、领取等操作后，空闲时返回之前的游戏页面。手动切页或暂停时不强制返回。')+
      opt('keepPage','运行时保活 · 保护此标签页','尽量避免浏览器自动丢弃此页。停止后还原原有设置。不能阻止电脑休眠或系统关机。')+
      opt('titleOnly','未运行任务时也在刷新后点继续','仅本训练家、已存在存档且标题明确显示继续时生效。不会点新游戏，不会启动任务。')+
      '<div class="guide-tip">'+esc(r.notice||(!r.binding?'浏览器未就绪':st.active&&c.resume?'续跑已就绪 · 本轮恢复 '+(st.recovered||0)+' 次':'目前没有待恢复的任务'))+'</div>'+
      (!r.protect&&c.keepPage?'<div class="meta warnc">此浏览器暂不支持标签页保护。</div>':'')+'</div>'+
      '<div class="acts">'+jump('settings','data','游戏自检')+'</div>';
    const timer='<div class="card"><div class="title">固定时刻刷新</div>'+
      opt('refreshOn','按北京时间刷新','启动任务后生效。用逗号或空格分隔多个时间。需要先打开刷新后续跑。')+
      '<input type="text" class="search guide-search" data-pilot="refreshList" aria-label="定时刷新时刻" value="'+esc(c.refreshList||'')+'" placeholder="07:30, 13:00, 21:45">'+
      '<div class="meta">'+(clock.bad.length?'检查时间格式 '+esc(clock.bad.join('、')):clock.times.length?'每日 '+esc(clock.times.join(' · ')):'暂未指定时间')+'</div>'+
      opt('quiet59','手动操作后延后刷新','连续空闲五分钟再执行。')+
      '<div class="meta">发生弹窗、选择或尚未确认的操作时等待。半小时内最多刷新三次，不会在同一分钟里反复刷新。</div>'+
      (st.active&&c.resume?'<div class="acts">'+btn('p-test-reload','保存进度并刷新本页')+'</div>':'')+'</div>'+
      '<div class="card">'+H.opt('watchdog.on','游戏页崩溃或长时间无响应时重载','超过三分钟未收到心跳时尝试刷新，不能启动已关闭的浏览器。')+'</div>';
    const pace='<div class="card"><div class="title">操作节奏</div>'+
      '<div class="pace51">'+['human','fixed'].map(k=>'<button data-act="pace51" data-mode="'+k+'" aria-pressed="'+((pilot.config.paceStyle==='human')===(k==='human'))+'">'+(k==='human'?'真人':'固定')+'</button>').join('')+'</div>'+
      (pilot.config.paceStyle==='human'?'<div class="meta">额外随机停顿，按钮内调整落点，换队时变速拖动。</div>':'')+
      H.line('最短间隔',P.queues.choice('pace',[[650,'适中 · 0.65 秒'],[450,'紧凑 · 0.45 秒'],[900,'从容 · 0.9 秒'],[1300,'较慢 · 1.3 秒'],[2000,'慢速 · 2 秒']]))+
      '<div class="meta">统一限制游戏点击频率，界面尚未响应时继续等待。换队、领取和派遣还要核对进度，实际间隔可能更长。</div>'+
      '</div>';
    return P.queues.controls()+ui.panes([['resume','续跑',resume],['timer','刷新',timer,c.refreshOn],['pace','节奏',pace],['popup','弹窗',common,c.capturePopup||c.gemPopup||c.stopShiny]]);
  };
  ui.actions.pace51=d=>{pilot.put('paceStyle',d.mode);ui.render(true,'.pace51');};
  ui.actions['p-test-reload']=()=>{P.recovery.requestReload('手动刷新');ui.render(true);};

  const panels=[
    ['up','自动练级','teams',c=>c.up||c.upRestore,c=>c.upRestore?'还原原队':c.upList.length?'待练名单 '+c.upList.length+' 只':'Auto-up 队伍和路线'],
    ['autounder','地下派遣','under',c=>c.send||c.take,c=>[c.send?'派遣':'',c.take?'领取':''].filter(Boolean).join(' · ')||'每日规划与领取'],
    ['guard','挂机设置','settings',c=>c.refreshOn||c.keepPage,c=>(c.resume?'断点续跑':'刷新后暂停')+' · '+(c.pace/1000)+' 秒']
  ];
  function fast(c){
    return '<div class="fast-tasks" aria-label="常用任务">'+panels.slice(0,2).map(([id,name,key,on,sub])=>{
      const flag=c&&on(c);
      return '<button class="tile'+(flag?' configured':'')+'" type="button" data-tab="'+id+'" title="'+esc(c?sub(c):name)+'">'+H.homeIcon(key)+
        '<span><b>'+name+'</b><small>'+(flag?(st.active?'已启用':'已勾选'):'打开设置')+'</small></span></button>';
    }).join('')+'</div>';
  }
  const selected=c=>{
    const names=panels.filter(v=>v[3](c)).map(v=>v[1]);
    if(P.snacks?.enabled(c))names.push('树果续吃');
    if(c.gemPopup||c.capturePopup)names.push('提示确认');
    return names.length?'已选 · '+names.join('、'):'点击任务可设置，勾选后统一启动';
  };
  pilot.selected=selected;
  const panel=content=>()=>{
    const s=P.app.save;if(!s)return H.noSave();
    const c=pilot.load(s);
    return P.queues.controls()+content(s,c);
  };
  P.views.autounder=panel((s,c)=>{
    const q=P.underground.quota(s,P.now());let h='';
    h+='<div class="card"><div class="title">地下探险<span class="sp"></span>'+H.tag('今日 '+q.sent+' / '+q.perDay+' 趟')+'</div>'+
      opt('send','按每日规划派遣','只执行本轮的洞号、队员、起点与顺序，后续坑洞刷新后重算。')+
      P.planner.cadenceControls(s,P.planner.busy?' disabled':'')+
      opt('take','自动领取已结束的探险','按化石领回建议领取，不提前召回。')+
      (c.send&&c.take?'<div class="meta">满洞时等待，领回后按剩余次数补派。达到当日上限后仍会领取。</div>':!st.active?'<div class="acts">'+btn('ug73','同时勾选派遣和领取')+'</div>':'')+
      opt('dress70','允许按计划自动安装 Mega 石','游戏已取消手动取回。关闭时只按当前形态派遣。开启后会永久改变个体形态。')+
      H.line('每日上限',input('tripCap',0,10)+' <small>0 用满游戏额度，含手动派出的趟数</small>')+
      '<div class="acts">'+jump('plan','limits','排除与保留')+jump('plan','base','规划与收益')+nav('under','查看探险')+'</div></div>';
    if(st.active&&c.send&&(st.batch||st.wait80))h+=P.planner.themeDecision(st.batch||st.wait80.plan);
    if(st.active&&st.batch)h+='<div class="card"><div class="title">正在执行的计划</div>'+st.batch.slots.map((r,i)=>'<div class="guide-tip">'+(i<st.batch.next?'已派':i===st.batch.next?'下一趟':'待派')+' · 洞 '+(r.bay+1)+' · 第 '+r.from+' 层 · '+(st.batch.online?'每趟分 ':'本地分 ')+r.score+'<br>'+r.team.map(x=>esc(dex.name(x.id))).join(' / ') +(!st.batch.online?'<br>#'+r.runN+' · '+(r.range80?r.range80.low+'–'+r.range80.high:r.floors)+' 层 · 传说 ×'+r.geodes[3]+' · 至尊 ×'+r.geodes[4]:r.review?'<br>复核 '+r.review.n+' 次 · 均层 '+r.review.mean.toFixed(1)+' · 保守 '+(r.review.p20<r.from?'未过起点':r.review.p20):'')+'</div>').join('')+'</div>';
    if(c.send)h+=P.planner.pendingDay82(s);
    h+=pilot.ledgerView(s);
    return h;
  });
  function view(){
    const s=P.app.save;if(!s)return H.noSave();
    const c=pilot.load(s);
    const main=panels.slice(0,2);
    const menu='<div class="task-links tasks60">'+main.map(([id,name,icon,on,detail])=>
      '<button type="button" data-tab="'+id+'" class="task-link'+(on(c)?' configured':'')+'"><b>'+esc(name)+'</b><small>'+esc(detail(c))+'</small></button>').join('')+'</div>';
    const manage='<div class="card menu60">'+[
      ['guard','resume','挂机设置','续跑 · 定时刷新 · 操作节奏 · 弹窗'],
      ['settings','display','显示与看板','面板大小 · 悬浮球 · 独立看板']
    ].map(([id,part,name,sub])=>'<button type="button" data-tab="'+id+'" data-part="'+part+'"><span><b>'+name+'</b><small>'+sub+'</small></span><i>›</i></button>').join('')+'</div>';
    const stats='<div class="card"><div class="title">本次运行</div><div class="stats60">'+
      [['派遣',st.sessionSent],['领回',st.sessionTake],['用糖',st.sessionCandies],...(P.snacks?[['续吃',st.sessionSnacks||0]]:[])].map(([k,n])=>'<div>'+k+'<b>'+n+'</b></div>').join('')+'</div></div>';
    const log='<div class="card"><div class="title">最近操作</div>'+(st.log.length?st.log.slice(0,16).map(x=>'<div class="log60"><small>'+esc(x.t)+'</small><span>'+esc(x.msg)+'</span></div>').join(''):'<small>本次还没有操作记录。</small>')+'</div>';
    const errors=P.daily59.stateText();
    const notices=errors.length?'<button class="alert60" data-act="pane60" data-part="log">'+esc(errors[0])+' ›</button>':'';
    return P.queues.controls()+ui.panes([['tasks','任务管理',notices+
      '<div class="summary60">'+(pilot.hasJobs()?esc(selected(c)):'点任务设置，勾选后统一启动。')+(st.active?' · 调整立即生效':'')+'</div>'+menu+manage],
      ['log','记录与诊断',()=>stats+P.daily59.status(c)+log,errors.length]]);
  }
  P.views.automation=view;
  const home=P.views.home;
  P.views.home=()=>{
    const h=home(),c=P.app.save?pilot.load(P.app.save):null;
    const strip='<button type="button" class="pstrip" data-tab="automation"><b>自动化</b><span>'+esc(st.active?label():'自动练级、地下派遣与续跑设置')+'</span>'+H.tag(st.active?'运行中':'已暂停',st.active?'ok':'')+' <b>›</b></button>';
    const snack=P.snacks?'<button type="button" class="pstrip snack48-link" data-tab="snacks"><b>树果续吃</b>'+(c&&P.snacks.enabled(c)?H.tag('已选 '+P.snacks.selection(c).length,'ok'):'<span>消耗品</span>')+'</button>':'';
    const quick='<div class="autolinks48">'+strip+snack+'</div>'+fast(c);
    return h.includes('<h2 class="grp"')?h.replace('<h2 class="grp"',quick+'<h2 class="grp"'):quick+h;
  };
  ui.onChange(ev=>{
    const el=ev.target,k=el?.dataset?.pilot;if(!k)return;
    let v=el.type==='checkbox'?!!el.checked:el.type==='number'?Math.min(+el.max,Math.max(+el.min,Math.floor(+el.value||0))):(['upCh','pace','snackAhead'].includes(k))?+el.value:el.value;
    pilot.put(k,v);ui.render(true);
  });
  Object.assign(ui.actions,{
    'ug73':()=>{if(!st.active){pilot.put('take',true);pilot.put('send',true);ui.render(true);}},
    'p-on':()=>pilot.start().catch(e=>pilot.halt(e.message)),
    'p-off':()=>pilot.halt()
  });
})(globalThis.PCC);
