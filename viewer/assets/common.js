'use strict';
const page=document.body.dataset.page, $=id=>document.getElementById(id);
const put=(id,value)=>$(id).textContent=value;
const pct=x=>(100*x).toFixed(4)+'%';
const key='pokecatch.viewer.v1';
let save,roll,timer;
function node(parent,tag,text=''){
  const el=document.createElement(tag);
  el.textContent=text;
  parent.append(el);
  return el;
}
function table(id,headers,rows){
  const root=typeof id==='string'?$(id):id;
  root.replaceChildren();
  if(!rows.length){root.textContent='暂无记录';return}
  const t=node(root,'table'),head=node(t,'tr');
  for(const h of headers) node(head,'th',h);
  for(const row of rows){
    const tr=node(t,'tr');
    for(const cell of row) node(tr,'td',cell);
  }
}
const matches=(p,q)=>!q||p[1].includes(q)||p[2].includes(q)||p[0]===Number(q.replace('#',''));
const name=id=>species[id-1]?.[1]||formNames[id]||'#'+id;
function wild(){
  const start=save.wildN??save.stats?.battles??0;
  const rows=upcoming(roll,'wild',start,1/+$('wildRate').value,+$('count').value);
  if(!rows.length) throw Error('预测范围内未找到闪光');
  put('wildHero','下一闪 · 第 '+rows[0][0]+' 次有效生成');
  put('wildNote','起始序号 '+start+'，仅计算普通野外生成。请按实际图鉴和树果状态选择闪光率。');
  const mult=+$('captureMult').value;
  table('wildTable',['第几次','内部序号','捕获率需高于','最低基础值'],rows.map(([n,k])=>{
    const limit=threshold(roll,k);
    return [n,k,pct(limit),limit>=.6*mult?'无法达到':Math.floor(limit*255/(.6*mult))+1];
  }));
  function lookup(){
    const k=$('captureIndex').value===''?rows[0][1]:Number($('captureIndex').value);
    const limit=threshold(roll,k);
    put('captureResult','序号 '+k+' · 最终捕获率须高于 '+pct(limit));
    const q=$('pokemonSearch').value.trim().toLowerCase();
    const list=species.filter(p=>matches(p,q));
    put('pokemonCount','序号 '+k+' · '+list.length+' 种匹配');
    table('pokemonTable',['编号','名称','基础值','最终概率','判定'],list.map(([id,n])=>{
      const m=POKECATCH_MODEL,base=m.capture[id];
      const prob=(m.legend.includes(id)?3/255:Math.min(.6,base*.6/255))*mult;
      return [id,n,base,pct(prob),prob>limit?'可捕捉':'未通过'];
    }));
  }
  $('pokemonSearch').oninput=$('captureIndex').oninput=lookup;
  lookup();
}
function eggs(){
  const p=save.pension||{}, existing=p.eggs||[], rates=POKECATCH_MODEL.PENSION;
  const start=p.laid??((+save.stats?.hatched||0)+existing.length);
  for(const [id,base] of [['eggNormal',rates.SHINY_RATE],['eggShiny',rates.SHINY_PARENT_RATE]]){
    const prob=base*($('eggBerry').value==='yes'?2:1);
    const rows=upcoming(roll,'egg',start,prob,+$('count').value);
    put(id+'Hero','第 '+rows[0][0]+' 枚新蛋 · '+pct(prob));
    table(id+'Table',['第几枚','内部序号'],rows);
  }
  table('eggQueuedTable',['已有蛋','物种','结果'],existing.map((e,i)=>{
    const rate=(e.sp?(+e.sp===2?rates.SHINY_PARENT_RATE:.1):rates.SHINY_RATE)*(e.bx?2:1);
    const value=Number.isInteger(e.k)?roll('egg',e.k):fraction(String(e.uid??e.laidAt));
    return [i+1,e.id?name(e.id):'—',(e.shiny??(value<rate))?'闪光':'普通'];
  }));
}
function casino(){
  const rows=[10,50,100,250].map(m=>slots(roll,save.casino?.n?.sq,+$('slotBudget').value,m));
  const best=rows.reduce((a,b)=>a[3]>=b[3]?a:b);
  put('slotBest','预算内最高 · '+best[0]+' 倍，新增 '+best[3]+' 游戏币');
  put('slotWallet','当前金钱 '+(save.money??'未知')+' · 按所选预算模拟，不限制为钱包余额');
  table('slotTable',['倍率','转数','花费','新增游戏币'],rows);
}
function trades(){
  const offers=[save.tradeOut,...(save.worldOuts||[])].filter(Boolean);
  put('tradeCount','挂单 '+offers.length+' 条 · 闪光交易受每日额度限制，最终以游戏结算为准');
  table('tradeTable',['送出','希望获得','状态','计划时间','剩余时间'],offers.map(o=>{
    const refused=o.no||o.ready===0,when=refused?o.expires:o.ready;
    const left=Math.ceil((when-Date.now())/1000);
    const state=o.expires<=Date.now()?'已到期':o.no?'拒绝':o.ready===0?'期限内无接受计划':!when?'无本地日程':left>0?'预计接受':'待游戏结算';
    return [(o.mon?.shiny?'★ ':'')+name(o.mon?.id),name(o.anyId||o.want),state,
      when?(refused?'到期 ':'')+new Date(when).toLocaleString():'—',left>0?Math.floor(left/3600)+'时 '+Math.floor(left/60)%60+'分 '+left%60+'秒':'—'];
  }));
}
function taste(){
  const q=$('search').value.trim().toLowerCase();
  const mons=save.mons.filter(m=>m.shiny&&matches([m.id,name(m.id),species[m.id-1]?.[2]||''],q));
  const stock=save.bag?.['mystery-candy']??save.items?.['mystery-candy'];
  put('stock',stock==null?'':'彩虹糖果库存 '+stock);
  put('matchInfo','匹配 '+mons.length+' 只闪光个体');
  $('cards').replaceChildren();
  let offset=0;
  function more(){
    for(const m of mons.slice(offset,offset+10)){
      const card=node($('cards'),'article');
      node(card,'strong',name(m.id)+' · Lv.'+m.level+' · '+(m.uid??'缺少个体编号'));
      if(m.uid!=null) table(node(card,'div'),['糖果','喜欢','讨厌'],candy(roll,m));
    }
    offset+=10;
    if(offset<mons.length){
      const btn=node($('cards'),'button','继续显示');
      btn.onclick=()=>{btn.remove();more()};
    }
  }
  more();
}
const render={home:()=>{},wild,eggs,slots:casino,trades,taste}[page];
function load(text,label){
  let raw=JSON.parse(text);
  const wrapped=raw?.localStorage?.['gachamon-save-v1'];
  if(wrapped) raw=typeof wrapped==='string'?JSON.parse(wrapped):wrapped;
  if(raw.fmt===2&&raw.mz?.m) raw.mons=raw.mz.m.map(row=>Array.isArray(row)?{uid:row[0],id:row[1],level:row[2],...row[7]}:row);
  if(!raw.trainer||!Array.isArray(raw.mons)) throw Error('请导入完整游戏存档');
  if(!['home','trades'].includes(page)&&raw.trainer.id==null&&raw.trainer.since==null) throw Error('缺少训练家标识，无法计算固定序列');
  save=raw;
  roll=rolls(raw.trainer);
  clearInterval(timer);
  render();
  if(page==='trades') timer=setInterval(trades,1000);
  put('fileName',label);
  put('saveTime','仓库 '+raw.mons.length+' 只');
  $('results').hidden=false;
  $('error').hidden=true;
}
function fail(e){
  $('error').hidden=false;
  put('error',e instanceof SyntaxError?'无法解析 JSON，请检查文件。':e.message);
  $('results').hidden=true;
}
async function read(file){
  if(!file)return;
  try{
    const text=await file.text();
    sessionStorage.removeItem(key);
    load(text,file.name);
    // Retain only fields required by the five tools in this tab.
    const fields=['trainer','mons','pension','wildN','stats','casino','money','tradeOut','worldOuts','bag','items'];
    sessionStorage.setItem(key,JSON.stringify(Object.fromEntries(fields.map(k=>[k,save[k]]))));
  }catch(e){fail(e)}
}
$('file').onchange=e=>read(e.target.files[0]);
$('dropZone').ondragover=e=>e.preventDefault();
$('dropZone').ondrop=e=>{e.preventDefault();read(e.dataTransfer.files[0])};
for(const select of document.querySelectorAll('select')) select.onchange=()=>{
  if(select.id==='dexMode') $('wildRate').value=select.value==='yes'?'1024':'2048';
  render();
};
if(page==='taste') $('search').oninput=taste;
if(page==='wild'){
  for(const [id,n,en] of species){
    const item=node($('pokemonSuggestions'),'option',en+' · #'+id);
    item.value=n;
  }
}
put('uploadHint','可拖入 JSON。优先读取本标签页暂存，其次读取攻略站存档。预测按单机规则计算，不修改存档。');
const clear=node($('dropZone'),'button','清除查看器暂存，重新读取攻略站存档');
clear.onclick=()=>{sessionStorage.removeItem(key);location.reload()};
try{
  const own=sessionStorage.getItem(key);
  const text=own||localStorage.getItem('pokecatch_guide_cached_save_v1');
  if(text) load(text,own?'查看器暂存':'攻略站存档');
}catch(e){fail(e)}
