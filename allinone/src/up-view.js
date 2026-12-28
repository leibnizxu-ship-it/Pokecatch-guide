((P)=>{
 'use strict';
 const {ui,pilot,autoUp:U,queues:Q,html:H}=P,{esc,num,arr}=P.util;
 const {btn,choice,opt,nav,input,who,sub}=Q,st=pilot.state;
 const snap=()=>P.app.save;
 const cfg=()=>pilot.load(snap()),line=H.line;
 P.titles.up='Auto-up · 自动练级';
 function routeBox(c,s){
   const list=P.data.chapterNames.map((name,i)=>[i,(i+1)+' · '+name]).filter(([i])=>i<=s.adv?.unlocked&&P.world(s).regionUnlocked(P.data.regions[P.data.chapters[i]]?.key));
   return line('练级路线',choice('upRoute',[['smart','智能比较章节'],['current','沿用当前冒险'],['fixed','指定章节']]))+
     (c.upRoute==='fixed'?line('目标章节',choice('upCh',[[-1,'选择已开放章节'],...list])):'')+
     '<div class="meta">'+(c.upRoute==='smart'?'按当前队伍试跑已开放章节，比较练级队员和电脑里排队成员获得的净经验。未跑通会保留原路线。':'完成一批后自动换人。游戏内的剧情选择仍需自己处理。')+'</div>';
 }
 function result(s,c){
   const {info}=U,o=info.out;
   let h='<div class="acts">'+btn('up-preview',info.pending?'正在计算…':'试算下一批和路线',info.pending?'disabled':'',true)+
     (info.pending?btn('up-cancel','停止试算'):'')+'</div>';
   if(info.pending)return h+'<div class="meta">'+esc(info.progress)+'</div>';
   if(info.reason)return h+'<div class="meta">'+esc(info.reason)+'</div>';
   if(!o?.ok)return h;
   if(!U.still(s,c,o))return h+'<div class="meta">队列或存档已变化，等待重新计算。</div>';
   const cap=new Map(o.rows.map(x=>[x.uid,x.stop]));
   h+='<div class="guide-tip"><b>'+(o.travel?esc(o.travel.chapter):'沿用当前路线')+'</b> · '+o.carriers.length+' 名主力 · '+o.train.length+' 名练级成员</div>'+
     '<div class="qc-up">'+o.party.map(m=>'<div>'+Q.badge(m)+'<b>'+esc(who(m))+'</b><small>'+
       esc((o.carriers.includes(m.uid)?'带练':o.train.includes(m.uid)?'练至 '+cap.get(String(m.uid))+' 级':'临时补位')+(c.upBuddy&&o.buddy===m.uid?' · 伙伴':''))+
       '</small></div>').join('')+'</div>';
   if(o.paths?.length){
     h+='<details data-keep="up-routes"><summary>路线试算 · '+o.paths.length+' 章</summary>'+
       '<div class="meta">每次按游戏速度试跑约两分钟，前四个可行候选追加复测。按练级名单每小时净经验估计排序，包括家族经验。实际结果受等级、阵容、重复捕获与过场影响。</div>'+
       o.paths.map(x=>'<div class="rq-row"><div><b>'+esc((x.ch+1)+' · '+x.chapter)+'</b><small class="gray">'+x.n+' 次 · '+(x.loss?'遇到失败':x.blocked?esc(x.blocked):'平均 '+x.wins.toFixed(1)+' 战')+'</small></div><div>'+
         (x.ok?'约 '+num(Math.round(x.perHour)):'未入围')+'</div></div>').join('')+'</details>';
   }
   return h;
 }
 const uidList=P.rotation.ids;
 function partyRoles(s,c){
   const box=new Map(arr(s.mons).map(m=>[String(m.uid),m]));
   const leads=uidList(c.upLeads),trainees=new Set(uidList(c.upList));
   function entry(uid){
     const m=box.get(uid),lead=leads.indexOf(uid),role=lead>=0?'upLeads':trainees.has(uid)?'upList':'';
     const blocked=!m?'暂未读到':'';
     const leader=blocked||(lead>=0?'':leads.length>=2?'主力已满':leads.some(k=>U.conflict(m,box.get(k)))?'与主力互斥':'');
     const learner=blocked||(m.level>=(c.upGoal||100)?(m.level>=100?'满级':'达到设定值'):'');
     return {uid,m,role,lead,blocked,leader,learner};
   }
   return {rows:arr(s.team).map(x=>entry(String(x))),leads};
 }
 function currentTeam(s,c){
   const {rows,leads}=partyRoles(s,c);
   const active=c.up&&st.active,planned=active&&U.info.out?.ok&&U.still(s,c,U.info.out)?U.info.out:null;
   const why=st.upWhy61;
   const desc=(uid,role)=>{
     if(!active)return '';
     if(role==='upLeads')return '';
     if(planned&&!planned.team.includes(uid))return ' · 待换下';
     if(planned?.carriers?.includes(uid))return ' · 自动带练';
     if(!role)return planned?' · 临时补位':' · 名单外';
     return '';
   };
   if(!rows.length)return '';
   const others=leads.filter(uid=>!rows.some(x=>x.uid===uid));
   const all=others.length?P.rotation.combine(s):null;
   return '<div class="card up48-party"><div class="title">当前冒险队<span class="sp"></span>'+H.tag('主力 '+leads.length+' / 2','')+'</div>'+
     '<div class="meta">'+(leads.length?'已指定 '+leads.length+' 名主力，按队列选取最多 '+(6-leads.length)+' 名学员。':'未指定主力，自动选取最多 2 名带练和 4 名学员。')+'</div>'+
     (active&&why&&!why.startsWith('Auto-up')?'<div class="guide-tip">'+esc(why)+'</div>':'')+
     (others.length?'<div class="acts"><small>其他主力</small>'+others.map(uid=>btn('up48-unset',esc(who(all.get(uid)))+' ×','data-uid="'+esc(uid)+'" aria-label="取消主力 · '+esc(who(all.get(uid)))+'"')).join('')+'</div>':'')+
     rows.map(({uid,m,role,lead,blocked,leader,learner},i)=>{
       const action=(key,reason,verb,label)=>{
         const selected=role===key;
         const text=selected?label+' ×':reason||(role?'改为'+verb:key==='upLeads'?'设为主力':'加入练级');
         const aria=(selected?'取消'+label:text)+' · '+who(m);
         return btn('up48-role',esc(text),'data-key="'+key+'" data-uid="'+esc(uid)+'" data-from="'+role+'" data-pos="'+i+'" aria-label="'+esc(aria)+'" aria-pressed="'+selected+'"'+(!selected&&reason?' disabled':''),selected);
       };
       const actions=blocked?'<small class="qc-hint">'+esc(blocked)+'</small>':'<div class="qc-acts">'+
         action('upLeads',leader,'主力','主力'+(lead+1))+action('upList',learner,'练级','练级')+'</div>';
       return '<div class="qc-line" data-party-slot="'+i+'"><b class="qc-no">'+(i+1)+'</b>'+Q.badge(m)+
         '<div class="qc-name"><b>'+esc(who(m))+'</b><small>'+esc(sub(m)+desc(uid,role))+'</small></div>'+actions+'</div>';
     }).join('')+
     (leads.length===2?'<div class="meta">主力已满。要换人，先点已选主力取消。</div>':'')+'</div>';
 }
 function currentSave(){
   if(ui.tab!=='up')return null;
   const s=P.save.read(),view=snap();
   if(!s?.trainer||!view||s.trainer.id!==view.trainer?.id||s.trainer.since!==view.trainer?.since)return null;
   if(st.active&&st.owner!==U.group(s))return null;
   P.app.save=s;
   return s;
 }
 function changeRole(d){
   if(!['upLeads','upList'].includes(d.key))return;
   const s=currentSave();if(!s)return;
   const c=cfg(),row=partyRoles(s,c).rows[+d.pos];
   if(!row||row.uid!==d.uid||row.role!==d.from||row.blocked){ui.render(true);return;}
   const adding=row.role!==d.key;
   if(adding&&(d.key==='upLeads'?row.leader:row.learner)){ui.render(true);return;}
   if(row.role)pilot.put(row.role,arr(c[row.role]).filter(x=>String(x.uid??x)!==row.uid));
   if(adding)pilot.put(d.key,[...arr(c[d.key]),d.key==='upList'?{uid:row.uid,goal:c.upGoal||100}:row.uid]);
   ui.render(true,'[data-party-slot="'+d.pos+'"]');
 }
 P.views.up=()=>{
   const s=snap();if(!s)return H.noSave();Q.owner(s);
   const c=cfg(),book=U.backup(s),labels={upList:{},upLeads:{}},o=U.info.out;
   if(o&&U.still(s,c,o))for(const r of o.rows)labels.upList[r.uid]=r.why;
   arr(s.team).forEach((u,i)=>{
     labels.upLeads[u]='在队 '+(i+1)+' 号位';
     labels.upList[u]=['在队 '+(i+1)+' 号位',labels.upList[u]].filter(Boolean).join(' · ');
   });
   let main='<div class="card"><div class="title">冒险练级<span class="sp"></span>'+H.tag('排队 '+c.upList.length+' 名','')+'</div>'+
     opt('up','启用 Auto-up','通过游戏编队上阵。指定一名主力可带五名学员，指定两名可带四名。未指定时自动选择带练。')+
     opt('upWait73','等待等级上限提高','达到当前上限但还没练到目标时，先练下一只。整队受限时保持任务开启，获得徽章后自动复查。')+
     line('目标等级',input('upGoal',1,100)+' 级')+'</div>'+
     '<div class="card"><div class="title">路线与试算</div>'+
     '<div class="acts">'+btn('up-sync-goal','把目标应用到全队列',!c.upList.length?'disabled':'')+
       btn('up-completed','移出已达标成员',!c.upList.length?'disabled':'')+'</div>'+
     routeBox(c,s)+opt('upBuddy','将未达标成员设为伙伴','保留仍在本批的练级伙伴，减少重新累计。换伙伴会重置游戏里的伙伴击倒计数。')+
     result(s,c)+'</div>';
   const sweets='<div class="card"><div class="title">练级用糖<span class="sp"></span><small>本次 '+(st.active?st.sessionCandies:0)+' / '+c.upLimit+' 颗</small></div>'+
     P.daily59.sweets(c)+opt('upBag','允许使用现有经验糖果','默认关闭。只喂给本批队员，不购买。可能引发进化选择，遇到选择会等待。')+
     (c.upBag?line('经验糖留存',input('upKeep',0,9999)+' 颗'):'')+
     (c.upPolicy==='only'?'<div class="meta">仅经验糖模式下不会使用神奇糖果。</div>':opt('upRare','允许使用神奇糖果','与经验糖果共享本次额度。'))+
     (c.upRare&&c.upPolicy!=='only'?
     line('起用等级',input('upRareFrom',1,99))+
     line('神奇糖留存',input('upRareKeep',0,9999)+' 颗'):'')+
     line('总限额',input('upLimit',0,999)+' 颗')+'<div class="acts">'+nav('training','单只用糖试算')+'</div></div>';
   let h='<div class="card"><div class="title">队列完成后</div>'+
     opt('upBack','恢复原冒险队')+opt('upBuddyBack','恢复原伙伴')+opt('upMapBack','回到原来的章节','会重新进入章节，不能还原之前的战斗进度。')+
     '<div class="meta">手动暂停立即停止所有点击。保留首次换队前的阵容，刷新时仍可继续。原成员在外时不会擅自换人。</div>';
   if(book)h+='<div class="guide-tip">原队 · '+book.team.map(u=>esc(who(P.rotation.combine(s).get(String(u))))).join(' / ')+'</div>'+
     '<div class="acts">'+btn('up-return',c.upRestore?'取消还原安排':'安排还原队伍和伙伴')+'</div><small>暂停时勾选后，需点启动才会实际还原。</small>';
   return '<div class="up69-status">'+Q.controls()+'</div>'+ui.panes([
     ['party','队员',()=>'<div class="acts"><button class="btn small" data-act="pane60" data-part="start">练级设置 · '+(c.up?'已开启':'未开启')+' ›</button></div>'+currentTeam(s,c)+Q.picker('up',s,c,labels),c.upList.length],
     ['start','练级',main,c.up],['candy','用糖',sweets,c.upBag||c.upRare],['finish','还原',h+'</div>',c.upRestore]
   ],book&&c.upRestore?'finish':c.upList.length?'start':'party');
 };
 Object.assign(ui.actions,{
   'up48-role':changeRole,
   'up48-unset':d=>{
     const s=currentSave();if(!s||arr(s.team).map(String).includes(d.uid))return;
     const leads=uidList(cfg().upLeads);
     if(leads.includes(d.uid)){pilot.put('upLeads',leads.filter(k=>k!==d.uid));ui.render(true);}
   },
   'up-preview':async()=>{const s=snap();if(!s||U.info.pending)return;const c=cfg();try{const p=U.plan(s,c,true);ui.render(true);await p;}catch(e){U.info.reason=e?.message||String(e);}finally{ui.render(true);}},
   'up-cancel':()=>{U.invalidate();ui.render(true);},
   'up-sync-goal':()=>{const c=cfg();pilot.put('upList',P.rotation.ids(c.upList).map(uid=>({uid,goal:c.upGoal})));ui.render(true);},
   'up-completed':()=>{const c=cfg(),s=snap(),mons=P.rotation.combine(s);pilot.put('upList',c.upList.filter(x=>{
     const m=mons.get(String(x.uid??x));return !m||m.level<(+x.goal||c.upGoal);
   }));ui.render(true);},
   'up-return':()=>{pilot.put('upRestore',!cfg().upRestore);ui.render(true);}
 });
})(globalThis.PCC);
