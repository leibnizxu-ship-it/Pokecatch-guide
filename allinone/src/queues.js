/* 自动练级名单编辑器与通用自动化控件。配置和进度按训练家分开保存。 */
((P)=>{
  'use strict';
  const {ui,dex,pilot,rotation:R,html:H}=P,{esc,arr}=P.util;
  const save=()=>P.app?.save;
  const cfg=()=>pilot.load(save());
  const titles={upList:'练级队列',upLeads:'带练主力'};
  const init={up:'upList',owner:'',options:new Map()};
  const prefs=k=>{
    if(!init.options.has(k))init.options.set(k,{filter:'all',order:'auto',display:18});
    return init.options.get(k);
  };
  const pref=s=>[s?.trainer?.since,s?.trainer?.id].join('-');
  function owner(s){if(pref(s)!==init.owner)Object.assign(init,{owner:pref(s),options:new Map(),up:'upList'});}
  const choice=(key,items,c=cfg())=>'<select data-pilot="'+key+'">'+items.map(([k,t])=>'<option value="'+esc(k)+'"'+(String(c[key])===String(k)?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>';
  const opt=(k,name,tip='',c=cfg())=>'<label class="opt"><input type="checkbox" data-pilot="'+k+'"'+(c[k]?' checked':'')+'><span>'+esc(name)+(tip?'<small>'+esc(tip)+'</small>':'')+'</span></label>';
  const input=(key,min,max,c=cfg())=>'<input class="pn" aria-label="'+esc(key)+'" type="number" min="'+min+'" max="'+max+'" data-pilot="'+key+'" value="'+(+c[key]||0)+'">';
  const btn=(act,t,props='',on=false)=>'<button type="button" class="btn small'+(on?' main':'')+'" data-act="'+act+'" '+props+'>'+esc(t)+'</button>';
  const nav=(k,t)=>'<button type="button" class="btn small" data-tab="'+k+'">'+esc(t)+' ›</button>';
  const who=m=>m?(m.shiny?'★ ':'')+dex.name(m.id):'暂不在盒子里';
  const sub=m=>m?'Lv'+m.level+(m.rank?' · '+m.rank+' 星':''):'';
  const badge=m=>m?'<span class="qc-portrait">'+H.spr(m.id,m.shiny)+'</span>':'';
  const controls=(extra='')=>{
    const st=pilot.state,on=st.active;
    return '<div class="pcontrol p60-run"><div class="guide-top"><b class="p60-state'+(on?' live':'')+'">'+(on?'运行中':'已暂停')+'</b><span class="sp"></span>'+extra+
      (on?btn('p-off','暂停全部'):btn('p-on','启动已选任务','',true))+'</div>'+
      ((on||!['未启动','已暂停'].includes(st.status))?'<div class="pstatus">'+esc(st.status)+'</div>':'')+
      (pilot.hasJobs()&&ui.tab!=='automation'?'<small class="p47-selected">'+esc(pilot.selected(pilot.config))+'</small>':'')+'</div>';
  };
  const fields=['upList','upLeads'];
  const index=()=>R.combine(save());
  const rowId=x=>String(x?.uid??x);
  function members(group,k,s,c,allRows=false){
    const all=R.combine(s),marked=new Set(R.ids(c[k])),{order,filter}=allRows?{order:'auto',filter:'all'}:prefs(k);
    const home=new Set(R.residents(s).map(m=>String(m.uid))),inTeam=new Set(arr(s.team).map(String));
    const busy=new Set(arr(s.candy?.run?.mons).map(x=>String(x.src))),away=new Set(arr(s.under?.slots).flatMap(x=>arr(x.team)).map(String));
    const teamOrder=new Map(arr(s.team).map((uid,i)=>[String(uid),i]));
    const others=fields.filter(v=>v!==k).map(v=>[v,new Set(R.ids(c[v]))]);
    const search=allRows?'':ui.query('qc-'+group).trim().toLowerCase();
    const list=[];
    for(const [uid,m]of all){
      if(filter==='rankedLow'&&!(m.rank>0&&m.level<100)||filter==='rankedPlain'&&!(m.rank>0&&!m.taste?.h)||filter==='tasted'&&!m.taste?.h||filter==='banned'&&!m.ban?.length)continue;
      if(filter==='unfed'&&(!(m.rank>=5)||m.taste?.h)||filter==='mega'&&!(m.shiny&&P.data.mega.stones.some(x=>x[1]===m.id||x[2]===m.id))||filter==='max'&&!(m.level>=100&&!(m.rank>=5))||filter==='away'&&!away.has(uid))continue;
      if(marked.has(uid))continue;
      const other=others.find(([,set])=>set.has(uid))?.[0];
      if(filter==='shiny'&&!m.shiny||filter==='train'&&m.level>=100||filter==='rank'&&!(+m.rank>0)||filter==='team'&&!inTeam.has(uid)||filter==='pc'&&(home.has(uid)||inTeam.has(uid)||busy.has(uid)||away.has(uid)))continue;
      if(search&&![dex.name(m.id),dex.no(m.id),String(dex.num(m.id)),...dex.types(m.id).map(dex.typeName)].join(' ').toLowerCase().includes(search))continue;
      const status=home.has(uid)?'寄放中':inTeam.has(uid)?'冒险队':away.has(uid)?'探险中':busy.has(uid)?'工厂中':'';
      let reason='';
      if(other)reason='已在'+titles[other];
      else if(k==='upList'&&m.level>=(+c.upGoal||100))reason='已达目标，可带练';
      else if(k==='upLeads'&&marked.size>=2)reason='已满 2 名';
      const slot=teamOrder.get(uid);
      if(!reason&&k==='upLeads'&&[...marked].some(u=>P.autoUp.conflict(m,all.get(u))))reason='与主力互斥';
      const place=slot!=null&&order==='auto'&&(filter==='team'||k==='upLeads')?slot-teamOrder.size:
        busy.has(uid)||away.has(uid)||home.has(uid)?1:0;
      list.push({uid,m,status:slot!=null?'在队 '+(slot+1)+' 号位':status,reason,place});
    }
    const cmp=(l,r)=>{
      const x=l.m,y=r.m;
      if(order==='low')return x.level-y.level;
      if(order==='high')return y.level-x.level;
      if(order==='dex')return dex.num(x.id)-dex.num(y.id);
      if(order==='base')return dex.bst(y.id)-dex.bst(x.id);
      if(order==='shiny')return +!!y.shiny-+!!x.shiny||y.level-x.level;
      return (+y.rank||0)-(+x.rank||0)||dex.bst(y.id)-dex.bst(x.id)||y.level-x.level;
    };
    list.sort((a,b)=>+!!a.reason-+!!b.reason||a.place-b.place||cmp(a,b));
    return list;
  }
  const options=(tag,items,sel)=>'<select data-qfilter="'+tag+'">'+items.map(([v,t])=>'<option value="'+v+'"'+(sel===v?' selected':'')+'>'+t+'</option>').join('')+'</select>';
  function picker(group,s,c,labels){
    const keys=['upList','upLeads'],k=init.up;
    const ids=R.ids(c[k]),map=index(),choices=members(group,k,s,c),{filter,order,display}=prefs(k);
    const list=ids.map((uid,i)=>{
      const m=map.get(uid),x='data-key="'+k+'" data-uid="'+esc(uid)+'"',title=labels?.[k]?.[uid]||'';
      const it=arr(c[k]).find(o=>rowId(o)===uid);
      return '<div class="qc-line"><b class="qc-no">'+(i+1)+'</b>'+badge(m)+'<div class="qc-name"><b>'+esc(who(m))+'</b><small>'+esc(sub(m))+(title?' · '+esc(title):'')+'</small></div>'+
       '<div class="qc-acts">'+(k==='upList'?'<input type="number" min="1" max="100" aria-label="目标等级" class="pn" data-qgoal="'+esc(uid)+'" value="'+(+it?.goal||+c.upGoal||100)+'">':'')+
       btn('q46-move','↑',x+' data-dir="-1" aria-label="提前"'+(i?'':' disabled'))+btn('q46-move','↓',x+' data-dir="1" aria-label="延后"'+(i+1<ids.length?'':' disabled'))+
       btn('q46-drop','×',x+' aria-label="移出本名单"')+'</div></div>';
    }).join('');
    const available=choices.filter(x=>!x.reason),types=[['all','全部'],['team','只看冒险队'],['pc','只看电脑'],['rank','已升星'],['rankedLow','已升阶未满级'],['rankedPlain','已升阶未开口味'],['tasted','已开口味'],['banned','禁用过招式'],['train','未满级'],['shiny','异色'],['unfed','五阶未开口味'],['mega','异色 Mega / 可进化'],['max','满级未五阶'],['away','探险中']];
    return '<div class="card"><div class="seg qc-tabs">'+keys.map(x=>'<button type="button" class="'+(x===k?'on':'')+'" data-act="q46-tab" data-group="up" data-key="'+x+'">'+titles[x]+' '+R.ids(c[x]).length+'</button>').join('')+'</div>'+
      (list?'<div class="qc-list" data-keep-scroll="'+k+'">'+list+'</div>':'<div class="meta">从下方添加到「'+titles[k]+'」。</div>')+
      '<div class="meta">'+(k==='upLeads'?'指定一名可带五名学员，指定两名可带四名。满级队员也可以直接在上方「当前冒险队」选为主力。':'右侧数字是这只的目标等级。到达等级或当前上限后轮换。')+'</div></div>'+
      '<div class="card"><div class="title">添加到'+titles[k]+'<span class="sp"></span><small>'+available.length+' 名可选</small></div>'+
      '<input class="search guide-search" type="search" aria-label="筛选队员" placeholder="搜索名字、编号、属性" data-input="qc-up" value="'+esc(ui.query('qc-up')||'')+'">'+
      '<div class="acts">'+options('filter',types,filter)+
      options('order',[['auto','优先级'],['low','低等级优先'],['high','高等级优先'],['base','种族值'],['shiny','异色优先'],['dex','图鉴号']],order)+
      (k==='upList'?btn('q46-bulk','加前 5 名','data-group="up"'+(available.length?'':' disabled')):'')+'</div>'+
      choices.slice(0,display).map(({m,uid,status,reason})=>'<div class="qc-line">'+badge(m)+'<div class="qc-name"><b>'+esc(who(m))+'</b><small>'+esc([sub(m),status].filter(Boolean).join(' · '))+'</small></div>'+
      (reason?'<small class="qc-hint">'+esc(reason)+'</small>':btn('q46-add','＋ 添加','data-key="'+k+'" data-uid="'+esc(uid)+'"'))+'</div>').join('')+
      (choices.length>display?'<div class="acts">'+btn('q46-more','再显示 30 名','data-key="'+k+'"')+'</div>':'')+'</div>';
  }
  function items(k){return arr(cfg()[k]).slice();}
  function add(k,uids,allRows=false){
    if(!fields.includes(k))return;
    const c=cfg(),list=items(k),good=new Set(members('up',k,save(),c,allRows).filter(r=>!r.reason).map(x=>x.uid));
    for(const uid of uids){
      if(!good.has(uid)||k==='upLeads'&&list.length>=2)continue;
      if(list.some(x=>rowId(x)===uid))continue;
      list.push(k==='upList'?{uid,goal:c.upGoal||100}:uid);
    }
    pilot.put(k,list);ui.render(true,'[data-input="qc-up"]');
  }
  function edit(d,drop=false){
    if(!fields.includes(d.key))return;
    const list=items(d.key),i=list.findIndex(x=>rowId(x)===d.uid),j=i+Number(d.dir);
    if(i<0)return;
    if(drop)list.splice(i,1);
    else if(j>=0&&j<list.length)[list[i],list[j]]=[list[j],list[i]];
    pilot.put(d.key,list);ui.render(true);
  }
  ui.onChange(e=>{
    const el=e.target,d=el?.dataset;if(!d)return;
    if(d.qfilter){
      const o=prefs(init.up);
      if(d.qfilter!=='filter'&&d.qfilter!=='order')return;
      o[d.qfilter]=el.value;o.display=18;
    }
    else if(d.qgoal){const list=items('upList').map(x=>rowId(x)===d.qgoal?{uid:d.qgoal,goal:Math.max(1,Math.min(100,Math.floor(+el.value||100)))}:x);pilot.put('upList',list);}
    else return;
    ui.render(true);
  });
  Object.assign(ui.actions,{
    'q46-tab':d=>{if(!fields.includes(d.key))return;init.up=d.key;ui.render(true);},
    'q46-add':d=>add(d.key,[d.uid]),
    'q46-bulk':()=>{if(init.up==='upList')add('upList',members('up','upList',save(),cfg()).filter(x=>!x.reason).slice(0,5).map(x=>x.uid));},
    'q46-more':d=>{if(fields.includes(d.key))prefs(d.key).display+=30;ui.render(true);},
    'q46-drop':d=>edit(d,true),'q46-move':d=>edit(d),
  });
  P.queues={add,members,controls,owner,choice,opt,btn,input,nav,who,badge,sub,picker};
})(globalThis.PCC);
