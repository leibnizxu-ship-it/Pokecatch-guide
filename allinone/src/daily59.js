/* 用糖试算、运行诊断、独立看板与功能搜索（精简版）。 */
((P)=>{
 'use strict';
 const {pilot,ui,engine,dex,queues:Q,html:H,store}=P,{opt,choice,btn,input}=Q,{esc}=P.util,st=pilot.state;
 const save=()=>P.app.save,cfg=()=>pilot.load(save()),owner=s=>[s?.trainer?.since,s?.trainer?.id].join('-');

 let candy=null;
 function sweets(c){
   const data=candy?.key===signature(c)?candy:null;
   return '<div class="title">用糖偏好</div>'+choice('upPolicy',[['classic','原有等级门槛'],['economy','优先经验糖'],['rare','优先保留经验糖'],['only','仅经验糖'],['value','按经验价值切换']])+
     (c.upPolicy==='value'?H.line('每颗神奇糖折合',input('upPrice',1,999999)+' XP'):'')+
     (c.upPolicy!=='classic'?'<div class="meta">遵守下方开关、留存和等级门槛。按名单顺序共用库存，实际只喂当前批次，逐颗复查。</div>'+btn('budget59','试算名单共享库存')+
       (data?'<div class="guide-tip">'+esc(data.text)+'</div>':''):'');
 }
 const budget=c=>Math.max(0,c.upLimit-(st.active?st.sessionCandies:0));
 function signature(c){
   const s=save(),list=c.upList||[];
   const members=list.map(x=>{
     const m=s?.mons?.find(m=>m?.uid===(x?.uid??x));
     return [m?.id,m?.level,m?.xp,m?.rank,m?.shiny];
   });
   return JSON.stringify([owner(s),list,budget(c),c.upPrice,c.upGoal,c.upBag,c.upRare,c.upPolicy,c.upKeep,c.upRareKeep,c.upRareFrom,
     s?.items,s?.adv?.badges,s?.candy?.run?.mons?.map?.(x=>x?.src),members]);
 }
 ui.actions.budget59=async()=>{
   const c=cfg(),key=signature(c);let text='';
   try{
     await engine.sync();
     if(key!==signature(c))return;
     const r=await engine.call('upCandy',{preview:true,policy:c.upPolicy,price:c.upPrice,limit:budget(c),uids:P.rotation.ids(c.upList),list:c.upList,goal:c.upGoal,exp:c.upBag,rare:c.upRare,keep:c.upKeep,rareKeep:c.upRareKeep,rareFrom:c.upRareFrom});
     text=r.planned.map(x=>dex.name(x.id)+' '+x.level+'→'+x.after+' / '+x.to+' 级').join('，')+'　'+Object.entries(r.spent).map(([k,n])=>dex.itemName(k)+' ×'+n).join('、');
   }catch(e){text=e.message;}
   if(key===signature(c)){candy={key,text:text.trim()||'暂无可用成员或糖果'};ui.render(true);}
 };

 const stateText=()=>[...Object.entries(P.app.faults59||{}).map(([k,v])=>v.join('、')+' 暂停'),...Object.entries(st.wait59||{}).filter(([k,r])=>r.who===st.owner&&r.until>Date.now()).map(([k,r])=>r.reason+' · '+Math.ceil((r.until-Date.now())/1000)+' 秒后复查')];
 function status(){
   const notes=stateText();
   return '<div class="card"><div class="title">运行诊断<span class="sp"></span>'+btn('copy59','复制诊断')+'</div>'+
     '<div class="meta">'+esc([P.app.version,P.app.bundle,P.app.check?.text||'基础版本检查',...notes].join(' · '))+'</div></div>';
 }
 function appearance(){
   if(!save())return '';
   cfg();
   return '<div class="card"><div class="title">悬浮显示</div>'+
     opt('board59','独立运行看板','收起面板后显示任务进度，拖动可移动。')+H.line('球体可见度',choice('orb59',[['100','100%'],['70','70%'],['40','40%'],['15','15%']]))+
     '<div class="meta">电脑端可拖动面板右下角调整尺寸，双击复位。</div></div>';
 }
 ui.actions.copy59=async()=>{
   try{
     await navigator.clipboard.writeText([P.app.version,P.app.bundle,st.status,...stateText(),...st.log.slice(0,6).map(x=>x.msg)].join('\n'));
     ui.toast({key:'copy59',title:'诊断已复制',text:'不含存档或账号标识'});
   }catch{ui.toast({key:'copy59',title:'复制失败',text:'请手动复制诊断文字'});}
 };
 function visuals(){
   const root=ui.el,panel=ui.shadow?.querySelector('.panel');if(!root||!panel)return;
   const stg=store.settings;
   const grip=document.createElement('button'),board=document.createElement('div');
   grip.className='grip59';grip.textContent='◢';grip.title='拖动调整尺寸 · 双击复位';panel.append(grip);board.className='board59';root.append(board);
   const reset=()=>{stg.winWidth59=0;stg.winHeight59=0;store.save();ui.applyLayout();};
   grip.ondblclick=reset;
   for(const el of [grip,board])el.onpointerdown=e=>{
     if(e.button!==0)return;e.stopPropagation();el.setPointerCapture(e.pointerId);
     const rect=(el===grip?panel:board).getBoundingClientRect(),x=e.clientX,y=e.clientY;
     el.onpointermove=v=>{
       const dx=v.clientX-x,dy=v.clientY-y;
       if(el===grip){stg.winWidth59=rect.width+dx;stg.winHeight59=rect.height+dy;ui.applyLayout();}
       else{stg.boardX59=rect.left+dx;stg.boardY59=rect.top+dy;draw();}
     };
     el.onlostpointercapture=()=>{el.onpointermove=null;store.save();};
   };
   function draw(){
     const c=cfg();root.style.setProperty('--opacity59',String((+c.orb59||100)/100));
     board.hidden=!c.board59||stg.hidden||!save()||document.body.classList.contains('titled');
     if(board.hidden)return;
     board.textContent=(st.active?'● 执行中':'已暂停')+'　派 '+st.sessionSent+' · 收 '+st.sessionTake+' · 糖 '+st.sessionCandies+'\n'+(stateText()[0]||st.status);
     board.style.left=Math.max(0,Math.min(innerWidth-board.offsetWidth,stg.boardX59))+'px';
     board.style.top=Math.max(0,Math.min(innerHeight-board.offsetHeight,stg.boardY59))+'px';
   }
   window.PCG_QOL.pollUI(()=>{if(P.app.save)draw();},1100);
 }

 const index60=[
   ['自动练级 · 队员','up','party','auto-up 带练主力 练级队列 五阶未开口味'],
   ['自动练级 · 路线与试算','up','start','auto-up 开启 伙伴 目标等级 等上限 徽章'],
   ['自动练级 · 用糖','up','candy','神奇糖果 经验糖果 库存 价值 留存'],
   ['自动练级 · 还原','up','finish','恢复队伍 伙伴 章节'],
   ['单只用糖试算','training','','练级配糖 经验需求'],
   ['地下通道 · 探险/预测/晶洞','under','','地下洞窟 化石 异色 晶洞 本地预测 自选模拟'],
   ['每日规划 · 今日目标','plan','base','地下通道 全日择优 后续预留 至尊 晶洞 预测误差'],
   ['每日规划 · 排除与留队','plan','limits','地下通道 远古 幽暗 保留主力 Mega 安装试算'],
   ['每日规划 · 精度与权重','plan','tune','地下 复核 起点 次数 线程 512 时间成本 长途'],
   ['地下派遣与领取','autounder','','每日上限 十趟 自动安装 探险'],
   ['孵化进度','nursery','','培育屋 蛋位 异色预测 未来亲本蛋'],
   ['宝可方块','pokeblock','','彩虹方块 口味预测 喂食成本'],
   ['天气时段','weather','','逐小时预报 昼夜 潮汐 季节'],
   ['路闪候选','wild','','野外异色 闪位 候选路线'],
   ['超级石指南','stones','','mega石 地点 限时活动 团体战'],
   ['图鉴查缺','dex','','缺失图鉴 获取途径 宝可梦详情'],
   ['挂机 · 续跑','guard','resume','挂机设置 断点 重连 防掉线 断线 继续 保活 游戏更新 返回原画面'],
   ['挂机 · 刷新','guard','timer','挂机设置 定时刷新 北京时间 看门狗 崩溃'],
   ['挂机 · 操作节奏','guard','pace','挂机设置 真人 固定 点击速度 间隔'],
   ['挂机 · 弹窗与暂停','guard','popup','挂机设置 确认捕获 自动确认 图鉴卡 超级石 异色暂停'],
   ['自动化 · 任务管理','automation','tasks','启动 暂停 开关'],
   ['自动化 · 记录与诊断','automation','log','异常 日志 统计 复制'],
   ['显示与看板','settings','display','面板大小 主题 透明度 可见度 悬浮球 快捷键 字体'],
   ['通知与提醒','settings','alerts','声音 系统通知'],
   ['数据自检','settings','data','规则 版本 重新同步']
 ];
 P.titles.find60='找功能';
 ui.actions['find-open']=()=>{
   if(ui.tab!=='find60'){ui.go('find60');}
   const el=ui.shadow.querySelector('[data-input="finder60"]');el?.focus();el?.select();
 };
 P.views.find60=()=>{
   const value=ui.query('finder60')||'',words=value.trim().toLowerCase().split(/\s+/);
   const list=index60.concat(P.nav.flatMap(g=>g.apps.filter(a=>!index60.some(row=>row[1]===a.id)).map(a=>[a.name,a.id,'',a.desc])));
   const found=list.filter(row=>words.every(w=>row.join(' ').toLowerCase().replace(/[- ]/g,'').includes(w.replace(/-/g,''))));
   return '<input class="search guide-search find60" type="search" autocomplete="off" data-input="finder60" aria-label="搜索功能或设置" placeholder="搜功能或设置，如 练级、晶洞、路闪" value="'+esc(value)+'">'+
     '<div class="meta">'+(found.length?'找到 '+found.length+' 个入口':'没有匹配项，试试更短的关键词。')+'</div>'+
     (found.length?'<div class="card menu60">'+found.map(([name,page,part])=>'<button type="button" data-tab="'+page+'" data-part="'+part+'"><b>'+esc(name)+'</b><i>›</i></button>').join('')+'</div>':'');
 };

 P.daily59={appearance,stateText,sweets,status};
 store.ready.then(()=>setTimeout(visuals,350));
})(globalThis.PCC);
