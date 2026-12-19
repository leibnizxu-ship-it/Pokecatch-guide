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
const slotState={mult:50,budget:'inf',spins:500,zoomFrom:1,zoomTo:500,trace:null,wired:false};
function fmtWan(n){
  if(!Number.isFinite(n)) return '无限';
  const abs=Math.abs(n),sign=n<0?'-':'';
  if(abs>=1e8) return sign+(abs/1e8).toFixed(abs%1e8===0?0:2)+' 亿';
  if(abs>=1e4) return sign+(abs/1e4).toFixed(abs%1e4===0?0:1)+' 万';
  return sign+Math.round(abs).toLocaleString();
}
function fmtSignedCoins(n){
  const r=Math.round(n);
  return (r>0?'+':'')+r.toLocaleString();
}
function fmtSignedMoney(n){
  const r=Math.round(n),abs=Math.abs(r),sign=r>0?'+':r<0?'-':'';
  if(abs>=1e6) return sign+Math.round(abs/1e3).toLocaleString()+'k';
  if(abs>=1e4) return sign+(abs/1e3).toFixed(1)+'k';
  return sign+abs.toLocaleString();
}
function fmtAxisVal(v){
  const abs=Math.abs(v);
  if(abs>=1e4) return (v/1e3).toFixed(1)+'k';
  if(abs>=1e3) return (v/1e3).toFixed(1)+'k';
  return String(Math.round(v));
}
function wireSlotControls(){
  if(slotState.wired||!$('slotDash')) return;
  slotState.wired=true;
  $('slotMultPills').onclick=e=>{
    const b=e.target.closest('[data-mult]');if(!b) return;
    slotState.mult=Number(b.dataset.mult);
    slotState.zoomFrom=1;slotState.zoomTo=0;
    casino();
  };
  $('slotBudgetPills').onclick=e=>{
    const b=e.target.closest('[data-budget]');if(!b) return;
    slotState.budget=b.dataset.budget==='inf'?'inf':Number(b.dataset.budget);
    $('slotCustomBudget').value='';
    slotState.zoomFrom=1;slotState.zoomTo=0;
    casino();
  };
  $('slotCustomBudget').oninput=()=>{
    const v=Number($('slotCustomBudget').value);
    if(v>0){slotState.budget=Math.round(v*1e4);slotState.zoomFrom=1;slotState.zoomTo=0;casino()}
  };
  $('slotSpinsPills').onclick=e=>{
    const b=e.target.closest('[data-spins]');if(!b) return;
    slotState.spins=b.dataset.spins==='max'?'max':Number(b.dataset.spins);
    $('slotCustomSpins').value='';
    slotState.zoomFrom=1;slotState.zoomTo=0;
    casino();
  };
  $('slotCustomSpins').oninput=()=>{
    const v=Math.min(2000,Math.max(1,Math.floor(Number($('slotCustomSpins').value)||0)));
    if($('slotCustomSpins').value!==''){slotState.spins=v;slotState.zoomFrom=1;slotState.zoomTo=0;casino()}
  };
  $('slotZoomApply').onclick=()=>{
    if(!slotState.trace) return;
    const maxN=slotState.trace.spins||1;
    let a=Math.max(1,Math.min(maxN,Math.floor(Number($('slotZoomFrom').value)||1)));
    let b=Math.max(1,Math.min(maxN,Math.floor(Number($('slotZoomTo').value)||maxN)));
    if(a>b)[a,b]=[b,a];
    slotState.zoomFrom=a;slotState.zoomTo=b;
    renderSlotView();
  };
  $('slotZoomReset').onclick=()=>{
    if(!slotState.trace) return;
    slotState.zoomFrom=1;slotState.zoomTo=slotState.trace.spins||1;
    renderSlotView();
  };
  $('slotBestGrid').onclick=e=>{
    const c=e.target.closest('[data-best-mult]');if(!c) return;
    slotState.mult=Number(c.dataset.bestMult);
    slotState.zoomFrom=1;slotState.zoomTo=0;
    casino();
  };
  $('slotApplyBest').onclick=()=>{
    const bm=Number($('slotApplyBest').dataset.mult||0);
    if(bm>0){slotState.mult=bm;slotState.zoomFrom=1;slotState.zoomTo=0;casino()}
  };
}
function renderSlotChart(trace,fromSpin,toSpin){
  const svg=$('slotChartSvg'),tip=$('slotTooltip');
  const W=960,H=320,padL=58,padR=24,padT=58,padB=44;
  const plotW=W-padL-padR,plotH=H-padT-padB;
  const pts=trace.points.slice(fromSpin-1,toSpin);
  if(!pts.length){svg.innerHTML='<text x="480" y="160" text-anchor="middle" fill="#64748b" font-size="14">当前本金不足以进行该倍率的单局下注</text>';return}
  let minY=0,maxY=0;
  for(const p of pts){if(p.netCoins<minY)minY=p.netCoins;if(p.netCoins>maxY)maxY=p.netCoins}
  if(maxY-minY<10){maxY+=5;minY-=5}
  const margin=(maxY-minY)*0.08;
  minY-=margin;maxY+=margin;
  const xOf=spin=>pts.length===1?padL+plotW/2:padL+((spin-fromSpin)/(toSpin-fromSpin))*plotW;
  const yOf=val=>padT+((maxY-val)/(maxY-minY))*plotH;
  const y0=yOf(0);
  const yTicks=[maxY,(maxY+y0Val(minY,maxY))*0.5,0,(minY+y0Val(minY,maxY))*0.5,minY];
  function y0Val(a,b){return 0>=a&&0<=b?0:(a+b)/2}
  const uniqTicks=[];
  for(const t of [maxY,maxY*0.5,0,minY*0.5,minY]){
    if(t>=minY-1&&t<=maxY+1&&!uniqTicks.some(u=>Math.abs(yOf(u)-yOf(t))<22)) uniqTicks.push(t);
  }
  let g='';
  for(const t of uniqTicks){
    const y=yOf(t).toFixed(1);
    g+=`<line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
    g+=`<text x="${padL-8}" y="${(+y+4).toFixed(1)}" text-anchor="end" fill="#64748b" font-size="11">${fmtAxisVal(t)}</text>`;
  }
  if(y0>=padT&&y0<=padT+plotH){
    g+=`<line x1="${padL}" y1="${y0.toFixed(1)}" x2="${W-padR}" y2="${y0.toFixed(1)}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4 4"/>`;
    g+=`<text x="${W-padR-4}" y="${(y0-5).toFixed(1)}" text-anchor="end" fill="#475569" font-size="11">盈亏平衡</text>`;
  }
  const poly=pts.map(p=>`${xOf(p.spin).toFixed(1)},${yOf(p.netCoins).toFixed(1)}`).join(' ');
  g+=`<polyline fill="none" stroke="#0051d5" stroke-width="2.1" stroke-linejoin="round" points="${poly}"/>`;
  const bigHits=pts.filter(p=>p.tag==='seven'||p.tag==='bar'||p.tag==='pika');
  const maxShow=bigHits.length>24?bigHits.filter(p=>p.tag==='seven'||p.tag==='bar'):bigHits;
  let lastLabelX=-999;
  for(const h of maxShow){
    const x=xOf(h.spin),y=yOf(h.netCoins);
    const col=h.tag==='seven'?'#b70011':h.tag==='bar'?'#b45309':'#d97706';
    const topY=h.tag==='seven'?14:h.tag==='bar'?24:34;
    g+=`<line x1="${x.toFixed(1)}" y1="${topY+16}" x2="${x.toFixed(1)}" y2="${(padT+plotH).toFixed(1)}" stroke="${col}" stroke-opacity="0.4" stroke-width="1" stroke-dasharray="3 3"/>`;
    g+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${col}" stroke="#ffffff" stroke-width="1"/>`;
    if(h.tag==='seven'){
      g+=`<rect x="${(x-12).toFixed(1)}" y="${topY-8}" width="24" height="24" rx="5" fill="#b70011" stroke="#fecaca" stroke-width="1.2"/>`;
      g+=`<text x="${x.toFixed(1)}" y="${topY+9}" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">7</text>`;
    }else if(h.tag==='bar'){
      g+=`<rect x="${(x-16).toFixed(1)}" y="${topY-6}" width="32" height="19" rx="4" fill="#fef3c7" stroke="#d97706" stroke-width="1.3"/>`;
      g+=`<text x="${x.toFixed(1)}" y="${topY+7}" text-anchor="middle" fill="#92400e" font-size="10" font-weight="800">BAR</text>`;
    }else{
      g+=`<g transform="translate(${(x-9).toFixed(1)},${topY-4})"><circle cx="9" cy="10" r="8" fill="#facc15" stroke="#b45309" stroke-width="0.9"/><polygon points="2,6 1,0 6,4" fill="#facc15" stroke="#b45309" stroke-width="0.7"/><polygon points="16,6 17,0 12,4" fill="#facc15" stroke="#b45309" stroke-width="0.7"/><polygon points="1,0 3,2 1.8,3" fill="#1e293b"/><polygon points="17,0 15,2 16.2,3" fill="#1e293b"/><circle cx="6.2" cy="9.5" r="1.2" fill="#1e293b"/><circle cx="11.8" cy="9.5" r="1.2" fill="#1e293b"/><circle cx="4.5" cy="12" r="1.6" fill="#dc2626"/><circle cx="13.5" cy="12" r="1.6" fill="#dc2626"/></g>`;
    }
    if(x-lastLabelX>=46){
      g+=`<text x="${x.toFixed(1)}" y="${padT+plotH+15}" text-anchor="middle" fill="#64748b" font-size="10">第 ${h.spin} 局</text>`;
      lastLabelX=x;
    }
  }
  g+=`<text x="${padL}" y="${H-6}" text-anchor="start" fill="#64748b" font-size="11">第 ${fromSpin} 局</text>`;
  g+=`<text x="${W-padR}" y="${H-6}" text-anchor="end" fill="#64748b" font-size="11">第 ${toSpin} 局</text>`;
  g+=`<rect id="slotDragRect" x="0" y="${padT}" width="0" height="${plotH}" fill="rgba(0,81,213,0.12)" stroke="#0051d5" stroke-width="1" hidden/>`;
  svg.innerHTML=g;
  let dragStart=null;
  const spinFromClient=clientX=>{
    const rect=svg.getBoundingClientRect();
    const rx=((clientX-rect.left)/rect.width)*W;
    const ratio=Math.max(0,Math.min(1,(rx-padL)/plotW));
    return Math.round(fromSpin+ratio*(toSpin-fromSpin));
  };
  svg.onmousedown=e=>{
    if(e.button!==0) return;
    dragStart={x:e.clientX,spin:spinFromClient(e.clientX)};
  };
  svg.onmousemove=e=>{
    const rect=svg.getBoundingClientRect();
    const sp=spinFromClient(e.clientX);
    const pt=trace.points[sp-1];
    if(pt){
      tip.hidden=false;
      const tagTxt=pt.tag==='seven'?' · 777 大奖':pt.tag==='bar'?' · BAR':pt.tag==='pika'?' · 皮卡丘':'';
      tip.textContent=`第 ${pt.spin} 局 (序号 ${pt.n})｜本局 +${pt.pay} 代币｜累计净收益 ${fmtSignedCoins(pt.netCoins)}${tagTxt}`;
      const lx=Math.min(rect.width-240,Math.max(8,e.clientX-rect.left+12));
      const ly=Math.max(8,e.clientY-rect.top-36);
      tip.style.left=lx+'px';tip.style.top=ly+'px';
    }
    if(dragStart){
      const dragRect=$('slotDragRect');
      if(dragRect){
        const x1=((dragStart.x-rect.left)/rect.width)*W;
        const x2=((e.clientX-rect.left)/rect.width)*W;
        const left=Math.max(padL,Math.min(x1,x2)),right=Math.min(W-padR,Math.max(x1,x2));
        dragRect.hidden=false;
        dragRect.setAttribute('x',left.toFixed(1));
        dragRect.setAttribute('width',Math.max(1,right-left).toFixed(1));
      }
    }
  };
  svg.onmouseleave=()=>{tip.hidden=true;if(dragStart){dragStart=null;const dr=$('slotDragRect');if(dr)dr.hidden=true}};
  svg.onmouseup=e=>{
    if(!dragStart) return;
    const s1=dragStart.spin,s2=spinFromClient(e.clientX);
    dragStart=null;
    const dr=$('slotDragRect');if(dr)dr.hidden=true;
    if(Math.abs(s2-s1)>=2){
      slotState.zoomFrom=Math.min(s1,s2);
      slotState.zoomTo=Math.max(s1,s2);
      renderSlotView();
    }
  };
}
function renderSlotView(){
  const trace=slotState.trace;
  if(!trace) return;
  const maxN=Math.max(1,trace.spins);
  const from=Math.max(1,Math.min(maxN,slotState.zoomFrom||1));
  const to=Math.max(from,Math.min(maxN,slotState.zoomTo||maxN));
  slotState.zoomFrom=from;slotState.zoomTo=to;
  $('slotZoomFrom').value=from;
  $('slotZoomTo').value=to;
  $('slotZoomFrom').max=maxN;
  $('slotZoomTo').max=maxN;
  const segPts=trace.points.slice(from-1,to);
  const prevCum=from>1?trace.points[from-2].cumCoins:0;
  const segSpins=segPts.length;
  const segCoins=segSpins?segPts[segSpins-1].cumCoins-prevCum:0;
  const segSpent=segSpins*trace.betPerSpin;
  const segNet=segCoins-segSpins*trace.mult*SLOT_EV;
  const segMoney=segNet*SLOT_COIN_VAL;
  const segSeven=segPts.filter(p=>p.tag==='seven').length;
  const isInf=slotState.budget==='inf';
  put('kpiBudget',isInf?'无限':fmtWan(slotState.budget)+' 宝可梦币');
  put('kpiBet',trace.betPerSpin.toLocaleString()+' 宝可梦币');
  const aff=isInf?Infinity:Math.floor(slotState.budget/trace.betPerSpin);
  put('kpiAffordable',isInf?'不限':aff.toLocaleString()+' 局');
  put('kpiPlayed',segSpins+' 局');
  put('kpiMode',slotState.spins==='max'?'满局':'固定');
  put('kpiSpent',fmtWan(segSpent)+' 宝可梦币');
  put('kpiCoins',segCoins.toLocaleString());
  const nc=$('kpiNetCoins'),nm=$('kpiNetMoney');
  nc.textContent=fmtSignedCoins(segNet);
  nc.className=segNet>=0?'is-pos':'is-neg';
  nm.textContent=fmtSignedMoney(segMoney);
  nm.className=segMoney>=0?'is-pos':'is-neg';
  put('kpiSeven',segSeven+' 次');
  renderSlotChart(trace,from,to);
}
function casino(){
  if(!$('slotDash')) return;
  wireSlotControls();
  const sq=save.casino?.n?.sq;
  const wallet=save.money??0;
  put('slotWallet',save.money!=null?'存档金钱 '+fmtWan(wallet)+' 宝可梦币':'');
  for(const b of $('slotMultPills').querySelectorAll('[data-mult]')) b.classList.toggle('is-active',Number(b.dataset.mult)===slotState.mult);
  for(const b of $('slotBudgetPills').querySelectorAll('[data-budget]')){
    const match=b.dataset.budget==='inf'?slotState.budget==='inf':Number(b.dataset.budget)===slotState.budget&&!$('slotCustomBudget').value;
    b.classList.toggle('is-active',match);
  }
  for(const b of $('slotSpinsPills').querySelectorAll('[data-spins]')){
    const match=b.dataset.spins==='max'?slotState.spins==='max':Number(b.dataset.spins)===slotState.spins&&!$('slotCustomSpins').value;
    b.classList.toggle('is-active',match);
  }
  const isInf=slotState.budget==='inf';
  const bet=2500*slotState.mult;
  const affordable=isInf?2000:Math.floor(slotState.budget/bet);
  let actualSpins;
  if(slotState.spins==='max'){
    actualSpins=Math.min(2000,isInf?500:affordable);
  }else{
    actualSpins=Math.min(2000,isInf?slotState.spins:Math.min(slotState.spins,affordable));
  }
  const evalBudget=isInf?(wallet>=2500?wallet:50000000):slotState.budget;
  const bestRes=slotBestByBudget(roll,sq,evalBudget,2000);
  const grid=$('slotBestGrid');
  grid.replaceChildren();
  for(const r of bestRes.rows){
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='slot-best-card'+(bestRes.bestNet&&r.mult===bestRes.bestNet.mult?' is-best':'')+(r.mult===slotState.mult?' is-selected':'');
    btn.dataset.bestMult=String(r.mult);
    const isPos=r.netCoins>=0;
    btn.innerHTML=`<div class="sb-top"><span>×${r.mult}</span>${bestRes.bestNet&&r.mult===bestRes.bestNet.mult?'<span class="sb-badge">最优</span>':''}</div><div class="sb-net ${r.spins?isPos?'is-pos':'is-neg':''}">${r.spins?fmtSignedCoins(r.netCoins)+' 币':'本金不足'}</div><div class="sb-sub">${r.spins?r.spins+'局 · 777×'+r.seven:'需 '+fmtWan(r.bet)}</div>`;
    grid.append(btn);
  }
  if(bestRes.bestNet){
    const bn=bestRes.bestNet;
    const budgetTag=isInf?(wallet>=2500?`按存档金钱 ${fmtWan(evalBudget)}`:`按参考本金 5000 万`):`按投入 ${fmtWan(evalBudget)}`;
    put('slotBest',`${budgetTag}：推荐 ×${bn.mult}（${bn.spins} 局，收获 ${bn.coins.toLocaleString()} 代币，净收益 ${fmtSignedCoins(bn.netCoins)} / ${fmtSignedMoney(bn.netMoney)}，777 ×${bn.seven}）`);
    $('slotApplyBest').dataset.mult=String(bn.mult);
    $('slotApplyBest').hidden=bn.mult===slotState.mult;
  }else{
    put('slotBest','当前投入金额不足单局最低下注（2,500 宝可梦币）');
    $('slotApplyBest').hidden=true;
  }
  if(isInf){
    put('slotBanner',`已选择无限本金：本次按 ${actualSpins} 局绘制（单次最多 2000 局）。`);
  }else if(affordable<=0){
    put('slotBanner',`当前本金 ${fmtWan(slotState.budget)} 宝可梦币不足 ×${slotState.mult} 单局下注（${bet.toLocaleString()} 宝可梦币），请降低倍率或提高本金。`);
  }else{
    put('slotBanner',`投入 ${fmtWan(slotState.budget)} 宝可梦币：×${slotState.mult} 可玩 ${affordable.toLocaleString()} 局，本次绘制前 ${actualSpins} 局（单次最多 2000 局）。`);
  }
  slotState.trace=slotTrace(roll,sq,slotState.mult,actualSpins);
  if(!slotState.zoomTo||slotState.zoomTo>actualSpins) slotState.zoomTo=Math.max(1,actualSpins);
  if(slotState.zoomFrom>slotState.zoomTo) slotState.zoomFrom=1;
  renderSlotView();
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
if($('importBtn')) $('importBtn').onclick=()=>$('file').click();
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
const isEmbedded=(()=>{
  try{return Boolean(window.parent&&window.parent!==window)}catch{return true}
})();
function saveSessionSubset(data){
  const fields=['trainer','mons','pension','wildN','stats','casino','money','tradeOut','worldOuts','bag','items'];
  try{sessionStorage.setItem(key,JSON.stringify(Object.fromEntries(fields.map(k=>[k,data[k]]))))}catch{}
}
function resetViewer(){
  save=undefined;
  roll=undefined;
  clearInterval(timer);
  timer=undefined;
  try{sessionStorage.removeItem(key)}catch{}
  if($('file')) $('file').value='';
  put('fileName','');
  put('saveTime','');
  $('results').hidden=true;
  $('error').hidden=true;
  put('error','');
}
if(isEmbedded){
  document.documentElement.classList.add('is-embedded');
  const style=document.createElement('style');
  style.id='pokecatch-embedded-style';
  style.textContent=[
    'html.is-embedded{--line:#e1e7f0;--ink:#161e2e;--muted:#4a586e;--soft:#6c7a90;--border-strong:#cdd6e3;--surface:#f1f4f8;--card:#ffffff;--accent:#d94834;--accent-hover:#b93624;--focus:#2563eb;color:var(--ink);background:transparent;font-family:"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif}',
    'html.is-embedded body{background:transparent;color:var(--ink);margin:0}',
    'html.is-embedded main{width:100%;max-width:100%;margin:0;padding:18px 20px 24px}',
    'html.is-embedded main>a[href="../index.html"],html.is-embedded main>nav.page-nav{display:none!important}',
    'html.is-embedded h1{margin:0 0 6px;font-size:1.35rem;font-weight:750;letter-spacing:-0.02em;color:var(--ink)}',
    'html.is-embedded h2{margin:0 0 4px;font-size:1.05rem;font-weight:700;color:var(--ink)}',
    'html.is-embedded h3{margin:16px 0 6px;font-size:0.96rem;font-weight:680;color:var(--ink)}',
    'html.is-embedded p,html.is-embedded small,html.is-embedded footer{color:var(--muted);font-size:.9rem;line-height:1.6}',
    'html.is-embedded small{color:var(--soft)}',
    'html.is-embedded a{color:var(--focus);font-weight:600}',
    'html.is-embedded a:hover{color:var(--accent)}',
    'html.is-embedded .card,html.is-embedded .feature-link,html.is-embedded .upload,html.is-embedded #cards article,html.is-embedded .meta{background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 1px 2px rgba(22,30,46,.04);padding:18px 20px;margin:14px 0}',
    'html.is-embedded .upload.upload-compact{padding:10px 14px;margin:0 0 12px}',
    'html.is-embedded .feature-link{border-top:3px solid var(--accent);transition:border-color .16s ease,box-shadow .16s ease,transform .16s ease}',
    'html.is-embedded .feature-link:hover{border-color:var(--border-strong);border-top-color:var(--accent-hover);box-shadow:0 4px 12px rgba(22,30,46,.07);transform:translateY(-1px);text-decoration:none}',
    'html.is-embedded strong,html.is-embedded .hero{color:var(--accent);font-variant-numeric:tabular-nums}',
    'html.is-embedded .hero{font-size:1.18rem;font-weight:750;letter-spacing:-0.015em}',
    'html.is-embedded .meta strong{color:var(--ink);font-size:1rem}',
    'html.is-embedded .meta span{color:var(--soft);font-variant-numeric:tabular-nums}',
    'html.is-embedded button{background:var(--surface);color:var(--ink);border:1px solid var(--border-strong);border-radius:8px;padding:7px 14px;font-weight:600;transition:background-color .15s ease,border-color .15s ease,color .15s ease}',
    'html.is-embedded button:hover{background:#e7ecf3;border-color:var(--ink);color:var(--ink)}',
    'html.is-embedded input,html.is-embedded select{background:var(--card);color:var(--ink);border:1px solid var(--border-strong);border-radius:8px;padding:7px 10px;transition:border-color .15s ease,box-shadow .15s ease}',
    'html.is-embedded input:hover,html.is-embedded select:hover{border-color:#9aa8bc}',
    'html.is-embedded button:focus-visible,html.is-embedded input:focus-visible,html.is-embedded select:focus-visible,html.is-embedded a:focus-visible{outline:2px solid var(--focus);outline-offset:2px}',
    'html.is-embedded .table-wrap{border:1px solid var(--line);border-radius:10px;background:var(--card)}',
    'html.is-embedded table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}',
    'html.is-embedded th{background:var(--surface);color:var(--ink);font-weight:680;font-size:.86rem;border-bottom:1px solid var(--border-strong);padding:9px 12px;position:sticky;top:0}',
    'html.is-embedded td{color:var(--ink);border-bottom:1px solid var(--line);padding:8px 12px;font-size:.9rem}',
    'html.is-embedded tr:nth-child(even){background:#fafbfd}',
    'html.is-embedded tr:last-child td{border-bottom:none}',
    'html.is-embedded #error{color:var(--accent-hover);background:#fef2f0;border:1px solid #f7c7c0;border-radius:10px;padding:10px 14px}',
    'html.is-embedded footer{margin:16px 0 4px;color:var(--soft);font-size:.84rem}',
    '@media(max-width:600px){html.is-embedded main{padding:12px 10px 18px}html.is-embedded .card,html.is-embedded .upload,html.is-embedded #cards article,html.is-embedded .meta{padding:13px 14px}html.is-embedded th,html.is-embedded td{padding:7px 8px;font-size:.84rem}}'
  ].join('\n');
  document.head.append(style);
  window.addEventListener('message',event=>{
    if(event.source!==window.parent)return;
    if(window.location.origin!=='null'&&event.origin!==window.location.origin)return;
    const msg=event.data;
    if(!msg||typeof msg!=='object')return;
    if(msg.type==='pokecatch-save-sync'){
      if(msg.raw==null||msg.raw===''){resetViewer();return}
      try{
        const text=typeof msg.raw==='string'?msg.raw:JSON.stringify(msg.raw);
        load(text,'攻略站存档');
        saveSessionSubset(save);
      }catch(e){fail(e)}
    }else if(msg.type==='pokecatch-save-clear'){
      resetViewer();
    }
  });
}
try{
  const own=sessionStorage.getItem(key);
  const text=own||localStorage.getItem('pokecatch_guide_cached_save_v1');
  if(text) load(text,own?'查看器暂存':'攻略站存档');
}catch(e){fail(e)}
if(isEmbedded){
  try{
    const targetOrigin=window.location.origin!=='null'?window.location.origin:'*';
    window.parent.postMessage({type:'pokecatch-viewer-ready'},targetOrigin);
  }catch{}
}
