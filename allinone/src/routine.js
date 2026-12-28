/* 单只练级配糖试算。所有计算均在副本内完成，不向页面发送游戏操作。 */
(function(P){
  'use strict';
  const {ui,dex,html:H,engine}=P,{esc,num,arr}=P.util;
  const save=()=>P.app.save, state={owner:'',goal:100,keep:0,uid:'',xp:null};
  const tag=H.tag, button=(act,name,extra='',primary=false)=>'<button class="btn small'+(primary?' main':'')+'" type="button" data-act="'+act+'" '+extra+'>'+esc(name)+'</button>';
  const nav=(tab,name)=>'<button class="btn small" type="button" data-tab="'+tab+'">'+esc(name)+' ›</button>';
  const key=s=>[s?.trainer?.since,s?.trainer?.id].join(':');
  function ensureOwner(s){
    const owner=key(s);
    if(state.owner===owner)return;
    Object.assign(state,{owner,uid:'',xp:null,goal:100,keep:0});
  }
  const stale=()=>'<div class="meta warnc">相关存档有变化，请按最新状态重算。</div>';
  async function run(cmd,args,signature){
    const s=save();
    if(!s)return;
    ensureOwner(s);
    const o=state.xp={owner:state.owner,at:Date.now(),sig:signature,busy:true};
    ui.scheduleRender(45);
    try{
      await engine.ensure();
      if(o!==state.xp||key(save())!==o.owner)return;
      await engine.sync();
      if(o!==state.xp||key(save())!==o.owner)return;
      o.data=await engine.call(cmd,args);
    }catch(e){o.error=e?.message||String(e);}
    finally{
      o.busy=false;
      if(o===state.xp&&ui.tab==='training')ui.render(true);
    }
  }
  const messages=o=>!o?'':o.busy?'<div class="meta">正在读取副本并计算…</div>':o.error?'<div class="note bad">'+esc(o.error)+'</div>':'';
  const xpKey=s=>{
    const m=arr(s.mons).find(x=>x.uid===state.uid);
    return JSON.stringify([state.uid,m?.id,m?.xp,m?.level,m?.rank,state.goal,state.keep,s.link?.side,s.adv?.badges,s.adv?.unlocked,
      Object.entries(s.items||{}).filter(([k])=>k.startsWith('exp-candy-'))]);
  };
  const name=m=>(m.shiny?'★ ':'')+dex.name(m.id)+' · Lv'+m.level+(m.rank?' · '+m.rank+' 星':'');
  const recipe=x=>x.items.map(r=>'<span>'+esc(dex.itemName(r.key))+' <b>×'+num(r.n)+'</b></span>').join('');
  function xpCard(d){
    if(!d?.ok)return '<div class="note warn">'+esc(d?.reason||'无法取得当前等级规则')+'</div>';
    const r=d.best,f=d.few;
    const ready=d.need===0;
    let h='<div class="card"><div class="title">Lv'+d.from+' → '+d.goal+'<span class="sp"></span>'+tag('等级上限 '+d.cap,'')+'</div>'+
      '<div class="meta">当前 '+d.rank+' 星 · 已有经验 '+num(d.xp)+' · 还需 '+num(d.need)+' 经验</div>';
    if(d.busy)h+='<div class="note warn">正在参加糖果工厂，结束后再检查可用性。</div>';
    if(d.restriction)h+='<div class="note warn">'+esc(d.restriction)+'</div>';
    if(d.evolution?.ids?.length&&!ready)h+='<div class="meta">Lv'+d.evolution.level+' 可能进化为 '+d.evolution.ids.map(k=>esc(dex.name(k))).join(' / ')+'。进化后请重算。</div>';
    if(ready)h+='<div class="guide-tip">已达到目标或当前等级上限，无需经验糖果。</div>';
    else{
      const line=(x,title)=>'<div class="guide-tip"><b>'+title+' · '+x.n+' 颗</b>　预计 Lv'+x.level+
        '<div class="rq-recipe">'+recipe(x)+'</div>'+
        '<div class="meta">共 '+num(x.xp)+' 经验'+(x.extra?' · 超出目标 '+num(x.extra):'')+'</div></div>';
      if(r.n)h+=line(r,r.missing?'使用可用库存':'优先少溢出');
      if(f.n<r.n)h+=line(f,'优先少用颗数');
      if(r.missing)h+='<div class="meta">保留每种 '+d.reserve+' 颗后，还缺 '+num(r.missing)+' 经验。</div>';
      if(d.buy?.n&&!d.buy.missing)h+='<div class="guide-tip"><b>补足缺口约 ₽'+num(d.buy.cost)+'</b><div class="rq-recipe">'+recipe(d.buy)+'</div>'+
        '<div class="meta">按当前已解锁商店计价，假设可按需补货。未购买或使用。</div></div>';
    }
    h+='<details data-keep="train-stock"><summary>核对背包与单颗经验</summary>'+
      d.stock.map(k=>'<div class="rq-row"><span>'+esc(dex.itemName(k.key))+' ×'+num(k.n)+'</span><span>+'+num(k.xp)+'</span></div>').join('')+'</details></div>';
    return h;
  }
  P.views.training=()=>{
    const s=save();if(!s)return H.noSave();
    ensureOwner(s);
    const list=arr(s.mons).slice().sort((a,b)=>(a.level>=100)-(b.level>=100)||(+b.rank||0)-(+a.rank||0)||+b.shiny-+a.shiny||a.level-b.level);
    if(!list.length)return H.empty('盒子中没有可供计算的个体。');
    if(!list.some(x=>x.uid===state.uid)){state.uid=list[0].uid;state.xp=null;}
    const t=state.xp,query=String(ui.query('train-search')||'').trim().toLowerCase();
    const filtered=list.filter(m=>!query||[dex.name(m.id),dex.no(m.id),...dex.types(m.id).map(dex.typeName)].join(' ').toLowerCase().includes(query));
    const picked=list.find(x=>x.uid===state.uid);
    let h='<div class="card"><div class="title">练级配糖</div><div class="meta">按当前地区、星级、已有经验和等级上限计算。只使用背包中的经验糖果，不计神奇糖果。不会自动投喂或购买。</div>'+
      '<div class="picked">'+H.spr(picked.id,picked.shiny)+' <b>'+esc(name(picked))+'</b></div>'+
      '<input type="search" class="search" data-input="train-search" aria-label="筛选练级对象" value="'+esc(ui.query('train-search')||'')+'" placeholder="按名字、编号或属性筛选">'+
      '<div class="line"><span>队员</span><select data-routine="uid" aria-label="选择练级对象" style="min-width:0;max-width:75%">'+
      (!filtered.some(x=>x.uid===state.uid)?'<option value="">'+(filtered.length?'选择匹配个体':'未找到匹配个体')+'</option>':'')+
      filtered.map(m=>'<option value="'+esc(m.uid)+'"'+(m.uid===state.uid?' selected':'')+'>'+esc(name(m))+'</option>').join('')+'</select></div>'+
      '<div class="line"><span>目标等级</span><input type="number" data-routine="goal" class="pn" min="1" max="100" value="'+state.goal+'"></div>'+
      '<div class="line"><span>每种保留</span><span><input type="number" data-routine="keep" min="0" max="9999" class="pn" value="'+state.keep+'"> 颗</span></div>'+
      '<div class="acts">'+button('routine-xp','计算糖果组合',t?.busy?'disabled':'',true)+nav('up','Auto-up 练级')+'</div>'+messages(t)+'</div>';
    if(t?.data)h+=xpCard(t.data)+(t.sig===xpKey(s)?'':stale());
    return h;
  };
  ui.onChange(e=>{
    const el=e.target,k=el?.dataset?.routine;
    if(!k)return;
    if(k==='uid'){const m=arr(save()?.mons).find(x=>String(x.uid)===el.value);if(m)state.uid=m.uid;}
    if(k==='goal')state.goal=Math.min(100,Math.max(1,Math.floor(+el.value||100)));
    if(k==='keep')state.keep=Math.min(9999,Math.max(0,Math.floor(+el.value||0)));
    state.xp=null;
    ui.render(true);
  });
  Object.assign(ui.actions,{
    'routine-xp':()=>{const s=save();if(s&&state.uid&&!state.xp?.busy)run('trainPlan',{uid:state.uid,goal:state.goal,keep:state.keep},xpKey(s));}
  });
  P.titles.training='练级配糖';
})(globalThis.PCC);
