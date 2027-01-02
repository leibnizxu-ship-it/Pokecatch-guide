'use strict';
function normalizeViewerTheme(raw){
  const v=String(raw||'').trim().toLowerCase();
  if(v==='nuit'||v==='dark') return 'nuit';
  if(v==='jour'||v==='light') return 'jour';
  return '';
}
function resolveThemeFromPref(raw){
  if(raw==null||raw==='') return '';
  if(typeof raw==='object'){
    const t=String(raw.theme||'').trim().toLowerCase();
    const direct=normalizeViewerTheme(t);
    if(direct) return direct;
    if(t==='auto'){
      try{if(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches) return 'nuit'}catch{}
      return 'jour';
    }
    return '';
  }
  const str=String(raw).trim();
  const direct=normalizeViewerTheme(str);
  if(direct) return direct;
  if(typeof raw!=='string') return '';
  try{return resolveThemeFromPref(JSON.parse(str))}catch{return ''}
}
function readInitialViewerTheme(){
  try{
    const params=new URLSearchParams(window.location.search||'');
    const fromUrl=normalizeViewerTheme(params.get('theme'));
    if(fromUrl) return fromUrl;
  }catch{}
  try{
    const fromDex=resolveThemeFromPref(localStorage.getItem('pcg_dex_ui_v1'));
    if(fromDex) return fromDex;
    const fromKey=normalizeViewerTheme(localStorage.getItem('pcg_viewer_theme'));
    if(fromKey) return fromKey;
    const fromPreview=resolveThemeFromPref(localStorage.getItem('pcgComp.localPreview.dexUi'));
    if(fromPreview) return fromPreview;
  }catch{}
  return 'jour';
}
function isViewerDark(){
  return document.documentElement.dataset.theme==='nuit';
}
function applyViewerTheme(nextTheme,opts){
  const resolved=normalizeViewerTheme(nextTheme)||resolveThemeFromPref(nextTheme);
  if(!resolved) return;
  const prev=document.documentElement.dataset.theme;
  document.documentElement.dataset.theme=resolved;
  document.documentElement.style.colorScheme=resolved==='nuit'?'dark':'light';
  if(!opts||opts.persist!==false){
    try{localStorage.setItem('pcg_viewer_theme',resolved)}catch{}
  }
  if(opts&&opts.redraw&&prev!==resolved&&page==='slots'&&slotState&&slotState.trace){
    renderSlotView();
  }
}
applyViewerTheme(readInitialViewerTheme(),{redraw:false,persist:false});
const page=document.body.dataset.page, $=id=>document.getElementById(id);
const put=(id,value)=>{const el=$(id);if(el) el.textContent=value};
const pct=x=>(100*x).toFixed(4)+'%';
const key='pokecatch.viewer.v1';
let save,roll,timer;
function node(parent,tag,text=''){
  const el=document.createElement(tag);
  el.textContent=text;
  parent.append(el);
  return el;
}
function el(parent,tag,cls='',text=''){
  const n=document.createElement(tag);
  if(cls) n.className=cls;
  if(text!==''&&text!=null) n.textContent=text;
  if(parent) parent.append(n);
  return n;
}
function table(id,headers,rows){
  const root=typeof id==='string'?$(id):id;
  if(!root) return;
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

function resolveBaseId(id){
  return globalThis.POKECATCH_MODEL?.baseOf?.[id]||baseOf(id);
}
const FORM_SPRITE_ID={
  35101:10013,35102:10014,35103:10015,
  38601:10001,38602:10002,38603:10003,41301:10004,41302:10005,
  47901:10008,47902:10009,47903:10010,47904:10011,47905:10012,
  48701:10007,49201:10006,55001:10016,55501:10017,64101:10019,
  64201:10020,64501:10021,64601:10022,64602:10023,64801:10018,
  67801:10025,68101:10026,71001:10027,71002:10028,71003:10029,
  71101:10030,71102:10031,71103:10032,72001:10086,
  70031:10033,70061:10034,70062:10035,70091:10036,70151:10090,
  70181:10073,70651:10037,70801:10071,70941:10038,71151:10039,
  71271:10040,71301:10041,71421:10042,71501:10043,71502:10044,
  71811:10045,72081:10072,72121:10046,72141:10047,72291:10048,
  72481:10049,72541:10065,72571:10050,72601:10064,72821:10051,
  73021:10066,73031:10052,73061:10053,73081:10054,73101:10055,
  73191:10070,73231:10087,73341:10067,73541:10056,73591:10057,
  73621:10074,73731:10089,73761:10076,73801:10062,73811:10063,
  73821:10077,73831:10078,73841:10079,74281:10088,74451:10058,
  74481:10059,74601:10060,74751:10068,75311:10069,77191:10075
};
function pokeSpriteUrl(id,shiny=false){
  const n=Number(id);
  const sid=(Number.isFinite(n)&&FORM_SPRITE_ID[n])||resolveBaseId(id);
  if(!sid) return '';
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${shiny?'shiny/':''}${sid}.png`;
}
function makeSpriteImg(id,alt,shiny=false,size=48){
  const makeFallback=()=>{
    const fb=document.createElement('span');
    fb.className='v-spr-fallback';
    fb.style.width=size+'px';
    fb.style.height=size+'px';
    fb.textContent=id!=null&&id!==''?'#'+id:'?';
    return fb;
  };
  const url=pokeSpriteUrl(id,shiny);
  if(!url) return makeFallback();
  const base=resolveBaseId(id);
  const baseUrl=base?`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${shiny?'shiny/':''}${base}.png`:'';
  const fallbackUrl=baseUrl&&baseUrl!==url?baseUrl:'';
  const img=document.createElement('img');
  img.className='v-spr';
  img.src=url;
  img.alt=alt||name(id);
  img.width=size;
  img.height=size;
  img.loading='lazy';
  img.decoding='async';
  img.onerror=()=>{
    if(fallbackUrl&&img.src!==fallbackUrl){img.src=fallbackUrl;return;}
    img.replaceWith(makeFallback());
  };
  return img;
}
function flavorClass(label){
  if(!label) return '';
  if(label.startsWith('辣')) return 'fl-atk';
  if(label.startsWith('酸')) return 'fl-def';
  if(label.startsWith('涩')) return 'fl-spa';
  if(label.startsWith('苦')) return 'fl-spd';
  if(label.startsWith('甜')) return 'fl-spe';
  return '';
}

const WILD_REGION_DEX=[
  {key:'kanto',name:'关都',first:0,dex:[1,151]},
  {key:'johto',name:'城都',first:14,dex:[152,251]},
  {key:'hoenn',name:'丰缘',first:31,dex:[252,386]},
  {key:'sinnoh',name:'神奥',first:48,dex:[387,493]},
  {key:'unova',name:'合众',first:66,dex:[494,649]},
  {key:'kalos',name:'卡洛斯',first:84,dex:[650,721]}
];
let wildControlsTouched=false;
function detectWildDexAndBuffs(s){
  const ch=Number(s?.adv?.chapter);
  let reg=WILD_REGION_DEX[0];
  if(Number.isFinite(ch)&&ch>=0){
    for(const r of WILD_REGION_DEX){if(ch>=r.first) reg=r;}
  }
  const got=new Set();
  const megaSet=new Set(Array.isArray(globalThis.POKECATCH_MODEL?.mega)?globalThis.POKECATCH_MODEL.mega:[]);
  if(s&&s.dex&&typeof s.dex==='object'){
    for(const [k,v] of Object.entries(s.dex)){
      if(!v) continue;
      const id=Number(k);
      if(!Number.isFinite(id)) continue;
      got.add(id);
      if(!megaSet.has(id)){
        const b=resolveBaseId(id);
        if(b) got.add(b);
      }
    }
  }
  if(typeof collectOwnedMons==='function'){
    for(const m of collectOwnedMons(s)){
      const id=Number(m?.id);
      if(!Number.isFinite(id)) continue;
      got.add(id);
      if(!megaSet.has(id)){
        const b=resolveBaseId(id);
        if(b) got.add(b);
      }
    }
  }
  let dexDone=false;
  if(got.size>0){
    dexDone=true;
    for(let id=reg.dex[0];id<=reg.dex[1];id++){
      if(!got.has(id)){dexDone=false;break;}
    }
  }
  const refNow=+(s?.lastTick||Date.now());
  const hasStarf=Boolean(s?.buffs?.shiny?.until>refNow&&!(s.buffs.shiny.side==='from'&&s.link?.side==='to'));
  const hasCapture=Boolean(s?.buffs?.capture?.until>refNow&&!(s.buffs.capture.side==='from'&&s.link?.side==='to'));
  const capKey=hasCapture?String(s.buffs.capture.key||''):'';
  const wildRate=(dexDone&&hasStarf)?'512':((dexDone||hasStarf)?'1024':'2048');
  return {reg,dexDone,hasStarf,hasCapture,capKey,wildRate};
}
function applyWildAutoDefaults(s){
  if(page!=='wild'||wildControlsTouched||!s) return;
  const auto=detectWildDexAndBuffs(s);
  if($('dexMode')) $('dexMode').value=auto.dexDone?'yes':'no';
  if($('wildRate')) $('wildRate').value=auto.wildRate;
  if($('captureMult')&&auto.hasCapture){
    $('captureMult').value=auto.capKey==='golden-razz-berry'?'1.5':'1.25';
  }
}

function wild(){
  const start=save.wildN??save.stats?.battles??0;
  const rows=upcoming(roll,'wild',start,1/+$('wildRate').value,+$('count').value);
  if(!rows.length) throw Error('预测范围内未找到闪光');
  put('wildHero','下一闪 · 第 '+rows[0][0]+' 次有效生成');
  put('wildNote','起始序号 '+start+'，仅计算普通野外生成。点击任意里程碑卡片可立即切换下方宝可梦捕捉对照。');
  const auto=detectWildDexAndBuffs(save);
  const detParts=[
    auto.dexDone
      ? ('当前地区（'+auto.reg.name+'）图鉴已完成（×2）')
      : ('当前地区（'+auto.reg.name+'）图鉴未完成')
  ];
  if(auto.hasStarf) detParts.push('存档星桃果生效中（×2）');
  if(auto.hasCapture){
    detParts.push('存档捕捉果生效中（'+(auto.capKey==='golden-razz-berry'?'金色蔓莓果 ×1.5':'蔓莓果 ×1.25')+'）');
  }
  put('detected',detParts.length?'存档状态提示：'+detParts.join(' · '):'');
  const mult=+$('captureMult').value;
  const maxCap=.6*mult;

  const wildRoot=$('wildTable');
  wildRoot.classList.add('v-visual-wrap');
  wildRoot.replaceChildren();
  const mileGrid=el(wildRoot,'div','v-mile-grid');
  const mileCards=[];
  rows.forEach(([n,k],idx)=>{
    const limit=threshold(roll,k);
    const impossible=limit>=maxCap;
    const minBase=impossible?null:Math.floor(limit*255/maxCap)+1;
    const ratio=Math.min(1,limit/maxCap);
    const tone=impossible?'tone-impossible':ratio>=.7?'tone-hard':ratio>=.35?'tone-mid':'tone-easy';
    const card=el(mileGrid,'button','v-mile-card');
    card.type='button';
    card.dataset.k=String(k);
    const top=el(card,'div','v-mile-top');
    el(top,'span','v-mile-rank','第 '+(idx+1)+' 闪');
    el(top,'span','v-mile-k','#'+k);
    el(card,'div','v-mile-num','第 '+n.toLocaleString()+' 次');
    const bar=el(card,'div','v-mile-bar');
    const fill=el(bar,'div','v-mile-fill '+tone);
    fill.style.width=(impossible?100:Math.max(4,Math.round(ratio*100)))+'%';
    el(card,'div','v-mile-sub','门槛 '+pct(limit)+' · '+(impossible?'常规无法达到':'最低基础值 '+minBase));
    card.onclick=()=>{
      $('captureIndex').value=String(k);
      lookup();
    };
    mileCards.push(card);
  });

  function lookup(){
    const k=$('captureIndex').value===''?rows[0][1]:Number($('captureIndex').value);
    for(const c of mileCards) c.classList.toggle('is-active',Number(c.dataset.k)===k);
    const limit=threshold(roll,k);
    put('captureResult','序号 '+k+' · 最终捕获率须高于 '+pct(limit));
    const q=$('pokemonSearch').value.trim().toLowerCase();
    const list=species.filter(p=>matches(p,q)).map(([id,cn])=>({id,cn}));
    if(q&&typeof formNames==='object'&&formNames){
      const qNum=Number(q.replace('#',''));
      for(const [fidStr,fname] of Object.entries(formNames)){
        const fid=Number(fidStr);
        if(!Number.isFinite(fid)) continue;
        const bId=resolveBaseId(fid);
        const en=(species[(bId||0)-1]?.[2]||'').toLowerCase();
        if(fname.toLowerCase().includes(q)||fid===qNum||(en&&en.includes(q))){
          list.push({id:fid,cn:fname});
        }
      }
    }
    const m=POKECATCH_MODEL;
    let okCount=0;
    const evaluated=[];
    for(const {id,cn} of list){
      const cap=typeof wildCaptureProb==='function'?wildCaptureProb(id,mult,m):null;
      const baseId=cap?cap.baseId:(resolveBaseId(id)??id);
      const base=cap?cap.base:(m.capture[id]??m.capture[baseId]);
      if(!Number.isFinite(base)) continue;
      const isLegend=cap?cap.isLegend:(m.legend.includes(id)||m.legend.includes(baseId));
      const prob=cap?cap.prob:(isLegend?3/255:Math.min(.6,base*.6/255))*mult;
      const ok=prob>limit;
      if(ok) okCount++;
      evaluated.push({id,baseId,cn,base,isLegend,prob,ok});
    }
    put('pokemonCount','序号 '+k+' · '+evaluated.length+' 种匹配（可捕捉 '+okCount+' 种）');

    const pokeRoot=$('pokemonTable');
    pokeRoot.classList.add('v-visual-wrap');
    pokeRoot.replaceChildren();
    if(!evaluated.length){
      el(pokeRoot,'div','v-empty','未找到匹配的宝可梦');
      return;
    }
    const grid=el(pokeRoot,'div','v-poke-grid');
    const PAGE=60;
    let shown=0;
    const markPct=Math.min(100,Math.max(0,limit*100)).toFixed(2)+'%';
    function appendBatch(){
      const frag=document.createDocumentFragment();
      for(const item of evaluated.slice(shown,shown+PAGE)){
        const card=document.createElement('div');
        card.className='v-poke-card '+(item.ok?'is-ok':'is-no');
        const top=el(card,'div','v-poke-top');
        top.append(makeSpriteImg(item.id,item.cn,false,48));
        const info=el(top,'div','v-poke-info');
        el(info,'div','v-poke-name',item.cn);
        const formTag=item.id!==item.baseId?' · 形态→#'+item.baseId:'';
        el(info,'div','v-poke-id','#'+String(item.id).padStart(3,'0')+' · 基础 '+item.base+(item.isLegend?' · 传说':'')+formTag);
        const probWrap=el(card,'div','v-prob-wrap');
        const track=el(probWrap,'div','v-prob-track');
        const fill=el(track,'div','v-prob-fill '+(item.ok?'is-ok':'is-no'));
        fill.style.width=Math.min(100,Math.max(0,item.prob*100)).toFixed(2)+'%';
        const mark=el(track,'div','v-prob-mark');
        mark.style.left=markPct;
        mark.title='捕捉门槛 '+pct(limit);
        const foot=el(card,'div','v-poke-foot');
        el(foot,'span','v-poke-pct',pct(item.prob));
        el(foot,'span',item.ok?'v-badge-ok':'v-badge-no',item.ok?'可捕捉 ✓':'未通过 ✗');
        frag.append(card);
      }
      grid.append(frag);
      shown+=PAGE;
      if(shown<evaluated.length){
        const btn=el(pokeRoot,'button','v-more-btn','显示更多（已显示 '+shown+' / '+evaluated.length+'）');
        btn.type='button';
        btn.onclick=()=>{btn.remove();appendBatch()};
      }
    }
    appendBatch();
  }
  $('pokemonSearch').oninput=$('captureIndex').oninput=lookup;
  lookup();
}

function eggs(){
  const p=save.pension||{}, existing=viewerList(p.eggs).filter(e=>e&&typeof e==="object"), rates=POKECATCH_MODEL.PENSION;
  const gifts=waitingGiftCount(p);
  const start=typeof eggNextIndex==='function'?eggNextIndex(save):((p.laid??((+save.stats?.hatched||0)+existing.length))+gifts);
  const waitNote=gifts>0?'（已跳过 '+gifts+' 枚待入位赠蛋）':'';
  const sup=typeof eggPensionSupports==='function'?eggPensionSupports(save):{ditto:null,dittoShiny:false,dittoRank:0,dittoEffRank:0,dittoMult:1,hatchMon:null,hatchRank:0,hatchEffRank:0,twinRate:0,hatchMin:270,hasLift:false};
  const dittoSel=$('eggDitto')?.value||'auto';
  const sdMult=dittoSel==='auto'?sup.dittoMult:(Number(dittoSel)||1);
  const supParts=[];
  if(sup.layDitto) supParts.push(sup.layDitto.shiny?'配对专位：异色百变怪（不加闪率）':'配对专位：普通百变怪');
  if(sup.dittoShiny){
    supParts.push('存档支援：闪光百变怪 R'+sup.dittoRank+(sup.hasLift?' + 比克提尼':'')+'（×'+sup.dittoMult.toFixed(2)+'）');
  }else if(!sup.ditto){
    supParts.push('培育屋未检测到百变怪（×1.00）');
  }else if(!sup.layDitto){
    supParts.push('存档支援：普通百变怪（×1.00）');
  }
  if(dittoSel!=='auto') supParts.push('预览覆盖：×'+sdMult.toFixed(2));
  if(sup.hatchMon){
    supParts.push('孵化支援：'+name(sup.hatchMon.id)+' R'+sup.hatchRank+(sup.hasLift?'+1':'')+'（'+sup.hatchMin+' 分钟 · 双胞胎 '+sup.twinRate+'%，触发消耗 2 序号与最多 2 颗蛋闪果）');
  }
  put('eggSupportNote',supParts.join(' · '));

  const sdTag=sdMult>1?' · 闪百变 ×'+sdMult.toFixed(2):'';
  for(const [id,base,toneCls] of [['eggNormal',rates.SHINY_RATE,'tone-mid'],['eggShiny',rates.SHINY_PARENT_RATE,'tone-easy']]){
    const prob=base*($('eggBerry').value==='yes'?2:1)*sdMult;
    const rows=upcoming(roll,'egg',start,prob,+$('count').value,{
      twinRate:sup.twinRate,oneOnly:rates.ONE_ONLY,spiky:rates.SPIKY_PICHU,
      parents:viewerList(p.mons).filter(x=>!x?.sup && x?.mon && !x.mon.noEgg).map(x=>+x.mon.id)
    });
    put(id+'Hero',rows.length?'第 '+rows[0][0]+' 次产蛋 · '+pct(prob):'预测范围内未找到闪光');
    put(id+'Note','起始产蛋序号 '+start+waitNote+sdTag+' · 单枚闪光率 '+pct(prob));
    const root=$(id+'Table');
    root.classList.add('v-visual-wrap');
    root.replaceChildren();
    if(!rows.length){
      el(root,'div','v-empty','预测范围内暂无闪蛋');
      continue;
    }
    const grid=el(root,'div','v-mile-grid');
    const maxN=Math.max(1,rows[rows.length-1][0]);
    rows.forEach(([n,k],idx)=>{
      const card=el(grid,'div','v-mile-card'+(idx===0?' is-active':''));
      const top=el(card,'div','v-mile-top');
      el(top,'span','v-mile-rank','🥚 第 '+(idx+1)+' 闪');
      el(top,'span','v-mile-k','#'+k);
      el(card,'div','v-mile-num','第 '+n.toLocaleString()+' 次产蛋');
      const bar=el(card,'div','v-mile-bar');
      const fill=el(bar,'div','v-mile-fill '+toneCls);
      fill.style.width=Math.max(8,Math.round((n/maxN)*100))+'%';
      const gap=idx===0?n:n-rows[idx-1][0];
      el(card,'div','v-mile-sub',idx===0?'距当前 '+n.toLocaleString()+' 次':'较上一闪 +'+gap.toLocaleString()+' 次');
    });
  }

  const queuedRoot=$('eggQueuedTable');
  const bxCharges=Math.max(0,Math.floor(+p.bx||0));
  const bxNote=bxCharges>0?' · 培育屋已预喂蛋闪果 ×'+bxCharges:'';
  const lockList=Array.isArray(rates.SHINY_LOCK)?rates.SHINY_LOCK:(typeof EGG_SHINY_LOCK!=='undefined'?EGG_SHINY_LOCK:[490]);
  queuedRoot.classList.add('v-visual-wrap');
  queuedRoot.replaceChildren();
  if(!existing.length){
    put('eggStoredNote','当前存档中暂无待孵化的蛋'+waitNote+bxNote);
    el(queuedRoot,'div','v-empty','暂无已有蛋');
    return;
  }
  const grid=el(queuedRoot,'div','v-egg-grid');
  let shinyTotal=0, eggTotal=0, twinCount=0;
  const renderEggCard=(item,label)=>{
    eggTotal++;
    const isLocked=lockList.includes(+item.id);
    const isShiny=typeof eggIsShiny==='function'?eggIsShiny(roll,item,rates,lockList):Boolean(item.shiny);
    if(isShiny) shinyTotal++;
    const monName=item.id?name(item.id):'未知物种';
    const card=el(grid,'div','v-egg-card'+(isShiny?' is-shiny':''));
    const top=el(card,'div','v-egg-top');
    el(top,'span','v-egg-idx',label);
    el(top,'span',isShiny?'v-egg-badge-shiny':'v-egg-badge-norm',isShiny?'✦ 闪光':(isLocked?'锁闪':'普通'));
    const sprWrap=el(card,'div','v-egg-spr');
    if(item.id){
      sprWrap.append(makeSpriteImg(item.id,monName,isShiny,52));
    }else{
      const fb=el(sprWrap,'span','v-spr-fallback','🥚');
      fb.style.width='52px';fb.style.height='52px';
    }
    el(card,'div','v-egg-name',monName);
    const subParts=[];
    if(Number.isInteger(item.k)) subParts.push('序号 #'+item.k);
    else if(item.id) subParts.push('#'+item.id);
    else subParts.push('待孵化');
    if(item.bx) subParts.push('蛋闪果');
    if(Number(item.sd)>1) subParts.push('闪百变 ×'+Number(item.sd).toFixed(2));
    if(Number(item.hl)>0) subParts.push('Lv.'+Math.floor(Number(item.hl)));
    if(isLocked&&!item.shiny) subParts.push('锁闪');
    else if(Number.isInteger(item.so)) subParts.push('已结算');
    el(card,'div','v-egg-sub',subParts.join(' · '));
  };
  existing.forEach((e,i)=>{
    const twin=typeof eggTwinOf==='function'?eggTwinOf(e):null;
    if(twin){
      twinCount++;
      renderEggCard(e,'蛋 #'+(i+1)+' · 双胞胎 1/2');
      renderEggCard(twin,'蛋 #'+(i+1)+' · 双胞胎 2/2');
    }else{
      renderEggCard(e,'蛋 #'+(i+1));
    }
  });
  const countText=twinCount>0?'共 '+existing.length+' 个巢位（含双胞胎共 '+eggTotal+' 枚蛋）':'共 '+existing.length+' 枚已有蛋';
  put('eggStoredNote',countText+' · 预计闪光 '+shinyTotal+' 枚'+waitNote+bxNote);
}
const slotState={mult:50,budget:'wallet',spins:500,zoomFrom:1,zoomTo:500,trace:null,wired:false};
function fmtWan(n){
  if(!Number.isFinite(n)) return '—';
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
    slotState.budget=b.dataset.budget==='wallet'?'wallet':Number(b.dataset.budget);
    $('slotCustomBudget').value='';
    slotState.zoomFrom=1;slotState.zoomTo=0;
    casino();
  };
  $('slotCustomBudget').oninput=()=>{
    const value=$('slotCustomBudget').value.trim();
    slotState.budget=value===''?'wallet':Math.round(Number(value)*1e4);
    slotState.zoomFrom=1;slotState.zoomTo=0;
    casino();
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
  const dark=isViewerDark();
  const pal=dark?{
    plotBg:'#0f172a',
    emptyText:'#94a3b8',
    grid:'#293548',
    axis:'#94a3b8',
    posArea:'#34d399',
    posAlpha:'0.18',
    negArea:'#ef5350',
    negAlpha:'0.16',
    zeroLine:'#64748b',
    zeroText:'#cbd5e1',
    curve:'#60a5fa',
    sevenCol:'#f87171',
    sevenBg:'#dc2626',
    sevenStroke:'#fca5a5',
    barCol:'#fbbf24',
    barBg:'#78350f',
    barStroke:'#fbbf24',
    barText:'#fef3c7',
    pikaCol:'#fde047',
    pikaStroke:'#fbbf24',
    dotStroke:'#0f172a',
    hitLineAlpha:'0.55',
    dragFill:'rgba(96,165,250,0.20)',
    dragStroke:'#60a5fa'
  }:{
    plotBg:'',
    emptyText:'#64748b',
    grid:'#e2e8f0',
    axis:'#64748b',
    posArea:'#15803d',
    posAlpha:'0.10',
    negArea:'#b70011',
    negAlpha:'0.08',
    zeroLine:'#94a3b8',
    zeroText:'#475569',
    curve:'#0051d5',
    sevenCol:'#b70011',
    sevenBg:'#b70011',
    sevenStroke:'#fecaca',
    barCol:'#b45309',
    barBg:'#fef3c7',
    barStroke:'#d97706',
    barText:'#92400e',
    pikaCol:'#d97706',
    pikaStroke:'#b45309',
    dotStroke:'#ffffff',
    hitLineAlpha:'0.4',
    dragFill:'rgba(0,81,213,0.12)',
    dragStroke:'#0051d5'
  };
  const W=960,H=320,padL=58,padR=24,padT=58,padB=44;
  const plotW=W-padL-padR,plotH=H-padT-padB;
  const pts=trace.points.slice(fromSpin-1,toSpin);
  tip.hidden=true;
  if(!pts.length){
    svg.onmousedown=svg.onmousemove=svg.onmouseup=svg.onmouseleave=null;
    const bgRect=pal.plotBg?`<rect x="0" y="0" width="${W}" height="${H}" rx="8" fill="${pal.plotBg}"/>`:'';
    svg.innerHTML=`${bgRect}<text x="480" y="160" text-anchor="middle" fill="${pal.emptyText}" font-size="14">当前本金不足以进行该倍率的单局下注</text>`;return}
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
  if(pal.plotBg) g+=`<rect x="0" y="0" width="${W}" height="${H}" rx="8" fill="${pal.plotBg}"/>`;
  const y0Clamped=Math.max(padT,Math.min(padT+plotH,y0));
  g+=`<defs><clipPath id="slotClipAbove"><rect x="${padL}" y="${padT}" width="${plotW}" height="${Math.max(0,y0Clamped-padT).toFixed(1)}"/></clipPath><clipPath id="slotClipBelow"><rect x="${padL}" y="${y0Clamped.toFixed(1)}" width="${plotW}" height="${Math.max(0,padT+plotH-y0Clamped).toFixed(1)}"/></clipPath></defs>`;
  for(const t of uniqTicks){
    const y=yOf(t).toFixed(1);
    g+=`<line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" stroke="${pal.grid}" stroke-width="1"/>`;
    g+=`<text x="${padL-8}" y="${(+y+4).toFixed(1)}" text-anchor="end" fill="${pal.axis}" font-size="11">${fmtAxisVal(t)}</text>`;
  }
  const poly=pts.map(p=>`${xOf(p.spin).toFixed(1)},${yOf(p.netCoins).toFixed(1)}`).join(' ');
  if(pts.length>=2){
    const areaPts=`${xOf(pts[0].spin).toFixed(1)},${y0Clamped.toFixed(1)} ${poly} ${xOf(pts[pts.length-1].spin).toFixed(1)},${y0Clamped.toFixed(1)}`;
    g+=`<polygon fill="${pal.posArea}" fill-opacity="${pal.posAlpha}" clip-path="url(#slotClipAbove)" points="${areaPts}"/>`;
    g+=`<polygon fill="${pal.negArea}" fill-opacity="${pal.negAlpha}" clip-path="url(#slotClipBelow)" points="${areaPts}"/>`;
  }
  if(y0>=padT&&y0<=padT+plotH){
    g+=`<line x1="${padL}" y1="${y0.toFixed(1)}" x2="${W-padR}" y2="${y0.toFixed(1)}" stroke="${pal.zeroLine}" stroke-width="1.2" stroke-dasharray="4 4"/>`;
    g+=`<text x="${W-padR-4}" y="${(y0-5).toFixed(1)}" text-anchor="end" fill="${pal.zeroText}" font-size="11">盈亏平衡</text>`;
  }
  g+=`<polyline fill="none" stroke="${pal.curve}" stroke-width="2.1" stroke-linejoin="round" points="${poly}"/>`;
  const bigHits=pts.filter(p=>p.tag==='seven'||p.tag==='bar'||p.tag==='pika');
  const maxShow=bigHits.length>24?bigHits.filter(p=>p.tag==='seven'||p.tag==='bar'):bigHits;
  let lastLabelX=-999;
  for(const h of maxShow){
    const x=xOf(h.spin),y=yOf(h.netCoins);
    const col=h.tag==='seven'?pal.sevenCol:h.tag==='bar'?pal.barCol:pal.pikaCol;
    const topY=h.tag==='seven'?14:h.tag==='bar'?24:34;
    g+=`<line x1="${x.toFixed(1)}" y1="${topY+16}" x2="${x.toFixed(1)}" y2="${(padT+plotH).toFixed(1)}" stroke="${col}" stroke-opacity="${pal.hitLineAlpha}" stroke-width="1" stroke-dasharray="3 3"/>`;
    g+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${col}" stroke="${pal.dotStroke}" stroke-width="1"/>`;
    if(h.tag==='seven'){
      g+=`<rect x="${(x-12).toFixed(1)}" y="${topY-8}" width="24" height="24" rx="5" fill="${pal.sevenBg}" stroke="${pal.sevenStroke}" stroke-width="1.2"/>`;
      g+=`<text x="${x.toFixed(1)}" y="${topY+9}" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">7</text>`;
    }else if(h.tag==='bar'){
      g+=`<rect x="${(x-16).toFixed(1)}" y="${topY-6}" width="32" height="19" rx="4" fill="${pal.barBg}" stroke="${pal.barStroke}" stroke-width="1.3"/>`;
      g+=`<text x="${x.toFixed(1)}" y="${topY+7}" text-anchor="middle" fill="${pal.barText}" font-size="10" font-weight="800">BAR</text>`;
    }else{
      g+=`<g transform="translate(${(x-9).toFixed(1)},${topY-4})"><circle cx="9" cy="10" r="8" fill="#facc15" stroke="${pal.pikaStroke}" stroke-width="0.9"/><polygon points="2,6 1,0 6,4" fill="#facc15" stroke="${pal.pikaStroke}" stroke-width="0.7"/><polygon points="16,6 17,0 12,4" fill="#facc15" stroke="${pal.pikaStroke}" stroke-width="0.7"/><polygon points="1,0 3,2 1.8,3" fill="#1e293b"/><polygon points="17,0 15,2 16.2,3" fill="#1e293b"/><circle cx="6.2" cy="9.5" r="1.2" fill="#1e293b"/><circle cx="11.8" cy="9.5" r="1.2" fill="#1e293b"/><circle cx="4.5" cy="12" r="1.6" fill="#dc2626"/><circle cx="13.5" cy="12" r="1.6" fill="#dc2626"/></g>`;
    }
    if(x-lastLabelX>=46){
      g+=`<text x="${x.toFixed(1)}" y="${padT+plotH+15}" text-anchor="middle" fill="${pal.axis}" font-size="10">第 ${h.spin} 局</text>`;
      lastLabelX=x;
    }
  }
  g+=`<text x="${padL}" y="${H-6}" text-anchor="start" fill="${pal.axis}" font-size="11">第 ${fromSpin} 局</text>`;
  g+=`<text x="${W-padR}" y="${H-6}" text-anchor="end" fill="${pal.axis}" font-size="11">第 ${toSpin} 局</text>`;
  g+=`<rect id="slotDragRect" x="0" y="${padT}" width="0" height="${plotH}" fill="${pal.dragFill}" stroke="${pal.dragStroke}" stroke-width="1" hidden/>`;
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
  const segBar=segPts.filter(p=>p.tag==='bar').length;
  const segPika=segPts.filter(p=>p.tag==='pika').length;
  const segExpected=segSpins*trace.mult*SLOT_EV;
  const segRoi=segExpected>0?(segNet/segExpected)*100:0;
  put('kpiBudget',trace.principal.toLocaleString('zh-CN')+' 宝可梦币');
  put('kpiBet',trace.betPerSpin.toLocaleString()+' 宝可梦币');
  put('kpiAffordable',trace.affordable.toLocaleString()+' 局');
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
  const strip=$('slotHitsStrip');
  if(strip){
    const dark=isViewerDark();
    const sevenFill=dark?'#dc2626':'#b70011';
    const barFill=dark?'#78350f':'#fef3c7';
    const barStroke=dark?'#fbbf24':'#d97706';
    const barInk=dark?'#fef3c7':'#92400e';
    const pikaStroke=dark?'#fbbf24':'#b45309';
    const sevenSvg=`<svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><rect x="1" y="1" width="16" height="16" rx="4" fill="${sevenFill}"/><text x="9" y="13.2" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="800">7</text></svg>`;
    const barSvg=`<svg viewBox="0 0 28 18" width="24" height="16" aria-hidden="true"><rect x="1" y="2" width="26" height="14" rx="3.5" fill="${barFill}" stroke="${barStroke}" stroke-width="1.3"/><text x="14" y="12.2" text-anchor="middle" fill="${barInk}" font-size="8.5" font-weight="800">BAR</text></svg>`;
    const pikaSvg=`<svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><circle cx="9" cy="10" r="7.5" fill="#facc15" stroke="${pikaStroke}" stroke-width="1"/><polygon points="2.5,6.5 1.5,1 6.5,4.5" fill="#facc15" stroke="${pikaStroke}" stroke-width="0.8"/><polygon points="15.5,6.5 16.5,1 11.5,4.5" fill="#facc15" stroke="${pikaStroke}" stroke-width="0.8"/><polygon points="1.5,1 3.5,2.8 2.2,3.6" fill="#1e293b"/><polygon points="16.5,1 14.5,2.8 15.8,3.6" fill="#1e293b"/><circle cx="6.4" cy="9.6" r="1.15" fill="#1e293b"/><circle cx="11.6" cy="9.6" r="1.15" fill="#1e293b"/><circle cx="4.8" cy="12" r="1.5" fill="#dc2626"/><circle cx="13.2" cy="12" r="1.5" fill="#dc2626"/></svg>`;
    strip.innerHTML=`<span class="slot-hit-pill is-seven">${sevenSvg}777 ×${segSeven}</span><span class="slot-hit-pill is-bar">${barSvg}BAR ×${segBar}</span><span class="slot-hit-pill is-pika">${pikaSvg}皮卡丘 ×${segPika}</span><span class="slot-hit-pill ${segRoi>=0?'is-pos':'is-neg'}">本段 ROI ${segRoi>=0?'+':''}${segRoi.toFixed(1)}%</span>`;
  }
  renderSlotChart(trace,from,to);
}
function casino(){
  if(!$('slotDash')||!save||!roll) return;
  wireSlotControls();
  const sq=save.casino?.n?.sq;
  const {wallet,principal,bet,affordable,actualSpins}=slotPlan(save.money,slotState);
  const usingWallet=slotState.budget==='wallet';
  const amount=principal.toLocaleString('zh-CN');
  put('slotWallet',wallet===null?'未读取到余额':'存档余额 '+wallet.toLocaleString('zh-CN'));
  for(const b of $('slotMultPills').querySelectorAll('[data-mult]')) b.classList.toggle('is-active',Number(b.dataset.mult)===slotState.mult);
  for(const b of $('slotBudgetPills').querySelectorAll('[data-budget]')){
    const match=b.dataset.budget===String(slotState.budget) && (usingWallet || !$('slotCustomBudget').value);
    b.classList.toggle('is-active',match);
  }
  for(const b of $('slotSpinsPills').querySelectorAll('[data-spins]')){
    const match=b.dataset.spins==='max'?slotState.spins==='max':Number(b.dataset.spins)===slotState.spins&&!$('slotCustomSpins').value;
    b.classList.toggle('is-active',match);
  }
  const bestRes=slotBestByBudget(roll,sq,principal,50000);
  const grid=$('slotBestGrid');
  grid.replaceChildren();
  const maxCoins=Math.max(1,...bestRes.rows.filter(r=>r.spins>0).map(r=>r.coins));
  const bestPick=bestRes.bestCoins;
  for(const r of bestRes.rows){
    const btn=document.createElement('button');
    btn.type='button';
    const isBest=Boolean(bestPick&&r.mult===bestPick.mult);
    btn.className='slot-best-card'+(isBest?' is-best':'')+(r.mult===slotState.mult?' is-selected':'');
    btn.dataset.bestMult=String(r.mult);
    const isPos=r.netCoins>=0;
    const barW=r.spins?Math.max(6,Math.round((r.coins/maxCoins)*100)):0;
    btn.innerHTML=`<div class="sb-top"><span>×${r.mult}</span>${isBest?'<span class="sb-badge">最优</span>':''}</div><div class="sb-net ${r.spins?isPos?'is-pos':'is-neg':''}">${r.spins?r.coins.toLocaleString()+' 代币':'本金不足'}</div><div class="sb-sub">${r.spins?r.spins.toLocaleString()+'局 · 777×'+r.seven:'需 '+fmtWan(r.bet)}</div><div class="slot-roi-bar"><div class="slot-roi-fill ${r.spins?isPos?'is-pos':'is-neg':''}" style="width:${barW}%"></div></div>`;
    grid.append(btn);
  }
  if(bestPick){
    const bn=bestPick;
    const budgetTag=usingWallet?`按存档余额 ${amount}`:`按投入 ${amount}`;
    put('slotBest',`${budgetTag}：推荐 ×${bn.mult}（${bn.spins.toLocaleString()} 局，共获得 ${bn.coins.toLocaleString()} 代币，净收益 ${fmtSignedCoins(bn.netCoins)} / ${fmtSignedMoney(bn.netMoney)}，777 ×${bn.seven}）`);
    $('slotApplyBest').dataset.mult=String(bn.mult);
    $('slotApplyBest').hidden=bn.mult===slotState.mult;
  }else{
    put('slotBest','当前投入金额不足单局最低下注（2,500 宝可梦币）');
    $('slotApplyBest').hidden=true;
  }
  if(usingWallet && wallet===null){
    put('slotBanner','未读取到存档余额，请重新导入存档或选择其他本金。');
  }else if(affordable<=0){
    put('slotBanner',`当前本金 ${amount} 宝可梦币不足 ×${slotState.mult} 单局下注（${bet.toLocaleString()} 宝可梦币），请降低倍率或提高本金。`);
  }else{
    put('slotBanner',`投入 ${amount} 宝可梦币：×${slotState.mult} 可玩 ${affordable.toLocaleString()} 局，本次绘制前 ${actualSpins} 局（单次最多 2000 局）。`);
  }
  slotState.trace={...slotTrace(roll,sq,slotState.mult,actualSpins),principal,affordable};
  if(!slotState.zoomTo||slotState.zoomTo>actualSpins) slotState.zoomTo=Math.max(1,actualSpins);
  if(slotState.zoomFrom>slotState.zoomTo) slotState.zoomFrom=1;
  renderSlotView();
}

function fmtCountdown(sec){
  if(sec<=0) return '—';
  const h=Math.floor(sec/3600),m=Math.floor(sec/60)%60,s=sec%60;
  return h+'时 '+m+'分 '+s+'秒';
}
function tradeStatusInfo(o,now){
  const resolved=typeof resolveWorldTrade==='function'?resolveWorldTrade(o,save,now):{ready:o.ready,no:Boolean(o.no)};
  const refused=Boolean(resolved.no||resolved.ready===0),when=resolved.cap?resolved.ready:refused?o.expires:resolved.ready;
  const left=when?Math.ceil((when-now)/1000):0;
  let state,cls;
  if(o.expires<=now){state='已到期';cls='is-exp'}
  else if(resolved.cap){state='巴黎日额度已满 · 退回';cls='is-no'}
  else if(o.no||(resolved.no&&!o.tx)){state='拒绝';cls='is-no'}
  else if(resolved.no||resolved.ready===0){state='期限内无接受计划';cls='is-no'}
  else if(!when){state='无本地日程';cls='is-exp'}
  else if(left>0){state='预计接受';cls='is-ok'}
  else{state='待游戏结算';cls='is-wait'}
  const startAt=o.createdAt||o.at;
  let prog=0;
  if(cls==='is-wait'||cls==='is-exp') prog=100;
  else if(when&&startAt&&when>startAt) prog=Math.max(4,Math.min(100,Math.round(((now-startAt)/(when-startAt))*100)));
  else if(left>0) prog=Math.max(6,Math.min(96,Math.round((1-Math.min(1,left/86400))*100)));
  const timeText=when?(resolved.cap?'上限退回 ':refused?'到期 ':'预计 ')+new Date(when).toLocaleString():'—';
  const cdText=left>0?'剩余 '+fmtCountdown(left):(cls==='is-wait'?'已到达结算时间':'—');
  return {state,cls,prog,timeText,cdText,anyId:resolved.anyId};
}
function trades(){
  const offers=[save.tradeOut,...viewerList(save.worldOuts)].filter(Boolean);
  put('tradeCount','挂单 '+offers.length+' 条 · 闪光交易受每日额度限制，最终以游戏结算为准');
  const root=$('tradeTable');
  root.classList.add('v-visual-wrap');
  if(!offers.length){
    root.replaceChildren();
    el(root,'div','v-empty','当前存档暂无交易挂单');
    return;
  }
  const sig=JSON.stringify(offers.map(o=>[o.id??null,o.mon?.id??null,Boolean(o.mon?.shiny),o.anyId||o.want||null,Boolean(o.no),o.ready??null,o.at??null,o.tx??null,o.expires??null]));
  const now=Date.now();
  const existingList=root.firstElementChild;
  if(existingList&&existingList.classList.contains('v-trade-list')&&existingList.dataset.sig===sig){
    const cards=existingList.querySelectorAll('.v-trade-card');
    offers.forEach((o,i)=>{
      const card=cards[i];
      if(!card) return;
      const st=tradeStatusInfo(o,now);
      const pill=card.querySelector('.v-trade-status');
      if(pill){pill.className='v-trade-status '+st.cls;pill.textContent=st.state}
      const tm=card.querySelector('.v-trade-time');
      if(tm) tm.textContent=st.timeText;
      const cd=card.querySelector('.v-trade-cd');
      if(cd) cd.textContent=st.cdText;
      const fill=card.querySelector('.v-trade-bar-fill');
      if(fill){fill.className='v-trade-bar-fill '+st.cls;fill.style.width=st.prog+'%'}
    });
    return;
  }
  root.replaceChildren();
  const list=el(root,'div','v-trade-list');
  list.dataset.sig=sig;
  for(const o of offers){
    const st=tradeStatusInfo(o,now);
    const sentId=o.mon?.id;
    const sentShiny=Boolean(o.mon?.shiny);
    const sentName=sentId?name(sentId):'未知宝可梦';
    const wantId=st.anyId||o.anyId||o.want;
    const wantName=wantId?name(wantId):(o.myst?'神秘异色':'任意宝可梦');
    const card=el(list,'div','v-trade-card');

    const left=el(card,'div','v-trade-mon');
    left.append(makeSpriteImg(sentId,sentName,sentShiny,52));
    const leftInfo=el(left,'div','v-trade-mon-info');
    el(leftInfo,'span','v-trade-mon-label','送出');
    el(leftInfo,'div','v-trade-mon-name',sentName);
    if(sentShiny) el(leftInfo,'span','v-shiny-tag','★ 闪光');

    const mid=el(card,'div','v-trade-mid');
    el(mid,'span','v-trade-arrow','⇄');
    el(mid,'span','v-trade-status '+st.cls,st.state);
    el(mid,'div','v-trade-cd',st.cdText);
    el(mid,'div','v-trade-time',st.timeText);
    const bar=el(mid,'div','v-trade-bar');
    const fill=el(bar,'div','v-trade-bar-fill '+st.cls);
    fill.style.width=st.prog+'%';

    const right=el(card,'div','v-trade-mon');
    const rightInfo=el(right,'div','v-trade-mon-info');
    el(rightInfo,'span','v-trade-mon-label','希望获得');
    el(rightInfo,'div','v-trade-mon-name',wantName);
    right.append(makeSpriteImg(wantId,wantName,false,52));
  }
}

function collectOwnedMons(s){
  const seen=new Set();
  const out=[];
  const add=(m,loc)=>{
    if(!m||typeof m!=='object') return;
    if(m.uid&&seen.has(m.uid)) return;
    if(m.uid) seen.add(m.uid);
    out.push({mon:m,loc});
  };
  for(const m of s.mons||[]) add(m,'');
  for(const slot of viewerList(s.pension?.mons)) add(slot?.mon||slot,'培育屋');
  for(const slot of viewerList(s.under?.slots)){
    for(const m of viewerList(slot?.mons)) add(m,'地下探险');
  }
  return out;
}
function matchesMonQuery(id,q){
  if(!q) return true;
  const baseId=resolveBaseId(id)||id;
  const fullCn=name(id).toLowerCase();
  const baseCn=(species[baseId-1]?.[1]||'').toLowerCase();
  const en=(species[baseId-1]?.[2]||'').toLowerCase();
  const num=Number(q.replace('#',''));
  return fullCn.includes(q)||baseCn.includes(q)||en.includes(q)||id===num||baseId===num;
}
function taste(){
  const q=$('search').value.trim().toLowerCase();
  const owned=collectOwnedMons(save);
  const entries=owned.filter(({mon})=>mon.shiny&&matchesMonQuery(mon.id,q));
  const baseStock=save.bag?.['mystery-candy']??save.items?.['mystery-candy'];
  const stashStock=save.link?.stash?.items?.['mystery-candy']||0;
  const stock=baseStock==null&&!stashStock?null:(Number(baseStock)||0)+(Number(stashStock)||0);
  put('stock',stock==null?'':'彩虹糖果库存 '+stock);
  put('matchInfo','匹配 '+entries.length+' 只闪光个体');
  const container=$('cards');
  container.replaceChildren();
  if(!entries.length){
    el(container,'div','v-empty','没有匹配的闪光个体');
    return;
  }
  let offset=0;
  function more(){
    for(const {mon:m,loc} of entries.slice(offset,offset+10)){
      const monName=name(m.id);
      const card=el(container,'article','v-taste-card');
      const head=el(card,'div','v-taste-head');
      head.append(makeSpriteImg(m.id,monName,true,56));
      const title=el(head,'div','v-taste-title');
      el(title,'strong','',monName);
      const meta=el(title,'div','v-taste-meta');
      el(meta,'span','','Lv.'+(m.level??'?'));
      if(loc) el(meta,'span','',loc);
      el(meta,'span','',m.uid!=null?'#'+m.uid+(m.td?' · 已喂 '+m.td+' 颗':''):'缺少个体编号');
      el(meta,'span','v-shiny-tag','✦ 闪光');
      if(m.uid!=null){
        const grid=el(card,'div','v-candy-grid');
        for(const [idx,like,hate] of candy(roll,m)){
          const chip=el(grid,'div','v-candy-chip');
          el(chip,'div','v-candy-idx','#'+idx);
          el(chip,'div','v-fl-pill is-like '+flavorClass(like),'♥ '+like);
          el(chip,'div','v-fl-pill is-hate '+flavorClass(hate),'✕ '+hate);
        }
      }
    }
    offset+=10;
    if(offset<entries.length){
      const btn=el(container,'button','v-more-btn','继续显示（已显示 '+offset+' / '+entries.length+'）');
      btn.type='button';
      btn.onclick=()=>{btn.remove();more()};
    }
  }
  more();
}
const SESSION_FIELDS=['lastTick','updatedAt','trainer','dex','mons','pension','under','link','buffs','wildN','stats','casino','money','tradeOut','worldOuts','worldDay','worldReset1912','adv','bag','items'];
let lastLoadedText='';
const render={home:()=>{},wild,eggs,slots:casino,trades,taste}[page];
function load(text,label){
  if(typeof text==='string'&&text!==''&&text===lastLoadedText&&save){
    put('fileName',label);
    $('results').hidden=false;
    $('error').hidden=true;
    return;
  }
  let raw=JSON.parse(text);
  const wrapped=raw?.localStorage?.['gachamon-save-v1'];
  if(wrapped) raw=typeof wrapped==='string'?JSON.parse(wrapped):wrapped;
  if(raw?.fmt===2){
    if(!Array.isArray(raw.mz?.m)) throw Error("压缩存档缺少宝可梦数组");
    const regs=Array.isArray(raw.mz.r)?raw.mz.r:[];
    const wheres=Array.isArray(raw.mz.w)?raw.mz.w:[];
    raw.mons=raw.mz.m.map(row=>Array.isArray(row)?{shiny:false,uid:row[0],id:row[1],level:row[2],xp:row[3],reg:regs[row[4]],where:wheres[row[5]],...row[7]}:row);
  }
  if(!raw?.trainer||!Array.isArray(raw.mons)) throw Error('请导入完整游戏存档');
  if(!['home','trades'].includes(page)&&raw.trainer.id==null&&raw.trainer.since==null) throw Error('缺少训练家标识，无法计算固定序列');
  if(page==='slots'){
    slotState.zoomFrom=1;
    slotState.zoomTo=0;
  }
  save=raw;
  roll=rolls(raw.trainer);
  if(page==='wild') applyWildAutoDefaults(raw);
  timer?.();
  render();
  lastLoadedText=typeof text==='string'?text:'';
  if(page==='trades') timer=window.pcgViewerPoll(trades,1000);
  put('fileName',label);
  const totalOwned=collectOwnedMons(raw).length;
  put('saveTime','持有 '+totalOwned+' 只');
  $('results').hidden=false;
  $('error').hidden=true;
  syncEmbeddedEmpty();
}
function fail(e){
  $('error').hidden=false;
  put('error',e instanceof SyntaxError?'无法解析 JSON，请检查文件。':e.message);
  $('results').hidden=true;
  syncEmbeddedEmpty();
}
async function read(file){
  if(!file)return;
  try{
    const text=await file.text();
    load(text,file.name);
    saveSessionSubset(save);
    if(isEmbedded){
      try{
        const targetOrigin=window.location.origin!=='null'?window.location.origin:'*';
        window.parent.postMessage({type:'pokecatch-viewer-save-import',raw:text,name:file.name},targetOrigin);
      }catch{}
    }
  }catch(e){fail(e)}
}
$('file').onchange=e=>read(e.target.files[0]);
if($('importBtn')) $('importBtn').onclick=()=>$('file').click();
$('dropZone').ondragover=e=>e.preventDefault();
$('dropZone').ondrop=e=>{e.preventDefault();read(e.dataTransfer.files[0])};
for(const select of document.querySelectorAll('select')) select.onchange=()=>{
  if(!save) return;
  if(select.id==='wildRate'||select.id==='dexMode'||select.id==='captureMult') wildControlsTouched=true;
  if(select.id==='dexMode') $('wildRate').value=select.value==='yes'?'1024':'2048';
  render();
};
if(page==='taste') $('search').oninput=()=>{if(save) taste()};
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
  try{sessionStorage.setItem(key,JSON.stringify(Object.fromEntries(SESSION_FIELDS.map(k=>[k,data[k]]))))}catch{}
}
function extractSaveTick(jsonText){
  if(!jsonText||typeof jsonText!=='string') return 0;
  try{
    let obj=JSON.parse(jsonText);
    const wrapped=obj?.localStorage?.['gachamon-save-v1'];
    if(wrapped) obj=typeof wrapped==='string'?JSON.parse(wrapped):wrapped;
    return +(obj?.lastTick||obj?.updatedAt||0);
  }catch{
    return 0;
  }
}
function resetViewer(){
  save=undefined;
  roll=undefined;
  lastLoadedText='';
  wildControlsTouched=false;
  slotState.trace=null;
  timer?.();
  timer=undefined;
  try{sessionStorage.removeItem(key)}catch{}
  if($('file')) $('file').value='';
  put('fileName','');
  put('saveTime','');
  $('results').hidden=true;
  $('error').hidden=true;
  put('error','');
  syncEmbeddedEmpty();
}
const EMBEDDED_EMPTY_COPY={
  wild:{ico:'✦',desc:'同步或导入游戏存档后，自动推演未来路闪里程碑与全图鉴捕捉判定。'},
  eggs:{ico:'🥚',desc:'同步或导入游戏存档后，自动对比双亲闪光里程碑并预览孵蛋器中的蛋。'},
  slots:{ico:'7',desc:'同步或导入游戏存档后，按当前余额与种子模拟各倍率净收益曲线、777 节点与最优倍数。'},
  trades:{ico:'⇄',desc:'同步或导入游戏存档后，自动查看挂单精灵、电脑接受时间与实时倒计时。'},
  taste:{ico:'🍬',desc:'同步或导入游戏存档后，按闪光个体查询接下来 20 颗彩虹糖果的口味序列。'}
};
function syncEmbeddedEmpty(){
  const box=$('embeddedEmpty');
  if(!box) return;
  const hasResult=Boolean($('results')&&!$('results').hidden);
  const hasError=Boolean($('error')&&!$('error').hidden);
  box.hidden=hasResult||hasError;
}
function mountEmbeddedEmpty(){
  const meta=EMBEDDED_EMPTY_COPY[page];
  const resultsEl=$('results');
  if(!meta||!resultsEl||$('embeddedEmpty')) return;
  const sec=document.createElement('section');
  sec.id='embeddedEmpty';
  sec.className='card v-embedded-empty';
  const head=el(sec,'div','v-empty-head');
  const ico=el(head,'span','v-empty-ico',meta.ico);
  ico.setAttribute('aria-hidden','true');
  const txt=el(head,'div','v-empty-copy');
  el(txt,'h2','','尚未检测到游戏存档');
  el(txt,'p','',meta.desc);
  const acts=el(sec,'div','v-empty-actions');
  const postAction=action=>{
    try{
      const targetOrigin=window.location.origin!=='null'?window.location.origin:'*';
      window.parent.postMessage({type:'pokecatch-viewer-action',action},targetOrigin);
    }catch{}
  };
  const syncBtn=el(acts,'button','v-empty-btn v-empty-primary','🔄 读取游戏存档');
  syncBtn.type='button';
  syncBtn.onclick=()=>postAction('sync');
  const fileBtn=el(acts,'button','v-empty-btn','📂 导入本地存档 JSON');
  fileBtn.type='button';
  fileBtn.onclick=()=>$('file')?.click();
  const navBtn=el(acts,'button','v-empty-btn','前往总览与存档 →');
  navBtn.type='button';
  navBtn.onclick=()=>postAction('overview');
  resultsEl.before(sec);
}
if(isEmbedded){
  document.documentElement.classList.add('is-embedded');
  const style=document.createElement('style');
  style.id='pokecatch-embedded-style';
  style.textContent=[
    'html.is-embedded{--line:#dce3ec;--ink:#111c2d;--muted:#475569;--soft:#64748b;--border-strong:#cbd5e1;--surface:#f1f4f8;--card:#ffffff;--accent:#0051d5;--accent-hover:#003fa8;--focus:#0051d5;color:var(--ink);background:transparent;font-family:"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif}',
    'html.is-embedded body{background:transparent;color:var(--ink);margin:0}',
    'html.is-embedded main{width:100%;max-width:100%;margin:0;padding:18px 20px 24px}',
    'html.is-embedded main>a[href="../index.html"],html.is-embedded main>nav.page-nav,html.is-embedded .upload{display:none!important}',
    'html.is-embedded h1{margin:0 0 6px;font-size:1.35rem;font-weight:750;letter-spacing:-0.02em;color:var(--ink)}',
    'html.is-embedded h2{margin:0 0 4px;font-size:1.05rem;font-weight:700;color:var(--ink)}',
    'html.is-embedded h3{margin:16px 0 6px;font-size:0.96rem;font-weight:680;color:var(--ink)}',
    'html.is-embedded p,html.is-embedded small,html.is-embedded footer{color:var(--muted);font-size:.9rem;line-height:1.6}',
    'html.is-embedded small{color:var(--soft)}',
    'html.is-embedded a{color:var(--focus);font-weight:600}',
    'html.is-embedded a:hover{color:var(--accent-hover)}',
    'html.is-embedded .card,html.is-embedded .feature-link,html.is-embedded .upload,html.is-embedded #cards article:not(.v-taste-card),html.is-embedded .meta{background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 1px 2px rgba(17,28,45,.04);padding:18px 20px;margin:14px 0}',
    'html.is-embedded .v-embedded-empty{border-top:3px solid var(--accent);padding:20px 22px}',
    'html.is-embedded .v-empty-head{display:flex;align-items:flex-start;gap:14px}',
    'html.is-embedded .v-empty-ico{width:40px;height:40px;border-radius:11px;background:#eff6ff;color:var(--accent);display:inline-flex;align-items:center;justify-content:center;font-size:1.1rem;font-weight:800;flex-shrink:0}',
    'html.is-embedded .v-empty-copy p{margin:4px 0 0}',
    'html.is-embedded .v-empty-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}',
    'html.is-embedded .v-empty-btn.v-empty-primary{background:var(--accent);color:#fff;border-color:var(--accent)}',
    'html.is-embedded .v-empty-btn.v-empty-primary:hover{background:var(--accent-hover);border-color:var(--accent-hover);color:#fff}',
    'html.is-embedded .upload.upload-compact{padding:10px 14px;margin:0 0 12px}',
    'html.is-embedded .feature-link{border-top:3px solid var(--accent);transition:border-color .16s ease,box-shadow .16s ease,transform .16s ease}',
    'html.is-embedded .feature-link:hover{border-color:var(--border-strong);border-top-color:var(--accent-hover);box-shadow:0 4px 12px rgba(17,28,45,.07);transform:translateY(-1px);text-decoration:none}',
    'html.is-embedded .hero{color:var(--accent);font-size:1.18rem;font-weight:750;letter-spacing:-0.015em;font-variant-numeric:tabular-nums}',
    'html.is-embedded .meta strong{color:var(--ink);font-size:1rem}',
    'html.is-embedded .meta span{color:var(--soft);font-variant-numeric:tabular-nums}',
    'html.is-embedded button:not(.v-mile-card):not(.v-more-btn):not(.slot-pill):not(.slot-best-card):not(.slot-apply-btn):not(.slot-zbtn):not(.import-js-btn):not(.v-empty-primary){background:var(--surface);color:var(--ink);border:1px solid var(--border-strong);border-radius:8px;padding:7px 14px;font-weight:600;transition:background-color .15s ease,border-color .15s ease,color .15s ease}',
    'html.is-embedded button:not(.v-mile-card):not(.v-more-btn):not(.slot-pill):not(.slot-best-card):not(.slot-apply-btn):not(.slot-zbtn):not(.import-js-btn):not(.v-empty-primary):hover{background:#e7ecf3;border-color:var(--ink);color:var(--ink)}',
    'html.is-embedded input,html.is-embedded select{background:var(--card);color:var(--ink);border:1px solid var(--border-strong);border-radius:8px;padding:7px 10px;transition:border-color .15s ease,box-shadow .15s ease}',
    'html.is-embedded input:hover,html.is-embedded select:hover{border-color:#9aa8bc}',
    'html.is-embedded button:focus-visible,html.is-embedded input:focus-visible,html.is-embedded select:focus-visible,html.is-embedded a:focus-visible{outline:2px solid var(--focus);outline-offset:2px}',
    'html.is-embedded .table-wrap{border:1px solid var(--line);border-radius:10px;background:var(--card)}',
    'html.is-embedded .table-wrap.v-visual-wrap{border:none;border-radius:0;background:transparent;max-height:none;overflow:visible}',
    'html.is-embedded table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}',
    'html.is-embedded th{background:var(--surface);color:var(--ink);font-weight:680;font-size:.86rem;border-bottom:1px solid var(--border-strong);padding:9px 12px;position:sticky;top:0}',
    'html.is-embedded td{color:var(--ink);border-bottom:1px solid var(--line);padding:8px 12px;font-size:.9rem}',
    'html.is-embedded tr:nth-child(even){background:#fafbfd}',
    'html.is-embedded tr:last-child td{border-bottom:none}',
    'html.is-embedded #error{color:#b70011;background:#fef2f0;border:1px solid #f7c7c0;border-radius:10px;padding:10px 14px}',
    'html.is-embedded footer{margin:16px 0 4px;color:var(--soft);font-size:.84rem}',
    'html.is-embedded[data-theme="nuit"]{--line:#293548;--ink:#e2e8f0;--muted:#cbd5e1;--soft:#94a3b8;--border-strong:#3b4b66;--surface:#1e293b;--card:#162033;--accent:#60a5fa;--accent-hover:#3b82f6;--focus:#60a5fa;color:var(--ink);background:#0f172a;color-scheme:dark}',
    'html.is-embedded[data-theme="nuit"] body{background:#0f172a;color:var(--ink)}',
    'html.is-embedded[data-theme="nuit"] .card,html.is-embedded[data-theme="nuit"] .feature-link,html.is-embedded[data-theme="nuit"] .upload,html.is-embedded[data-theme="nuit"] #cards article:not(.v-taste-card),html.is-embedded[data-theme="nuit"] .meta{background:var(--card);border-color:var(--line);box-shadow:0 1px 3px rgba(2,6,23,.36)}',
    'html.is-embedded[data-theme="nuit"] .v-empty-ico{background:rgba(96,165,250,.16);color:#60a5fa}',
    'html.is-embedded[data-theme="nuit"] .v-empty-btn.v-empty-primary{background:#2563eb;color:#fff;border-color:#3b82f6}',
    'html.is-embedded[data-theme="nuit"] .v-empty-btn.v-empty-primary:hover{background:#1d4ed8;border-color:#2563eb;color:#fff}',
    'html.is-embedded[data-theme="nuit"] .feature-link:hover{border-color:var(--border-strong);border-top-color:var(--accent-hover);box-shadow:0 6px 16px rgba(2,6,23,.48)}',
    'html.is-embedded[data-theme="nuit"] button:not(.v-mile-card):not(.v-more-btn):not(.slot-pill):not(.slot-best-card):not(.slot-apply-btn):not(.slot-zbtn):not(.import-js-btn):not(.v-empty-primary):hover{background:#263449;border-color:#64748b;color:#f1f5f9}',
    'html.is-embedded[data-theme="nuit"] input,html.is-embedded[data-theme="nuit"] select{background:#0f172a;color:#e2e8f0;border-color:#3b4b66}',
    'html.is-embedded[data-theme="nuit"] input:hover,html.is-embedded[data-theme="nuit"] select:hover{border-color:#64748b}',
    'html.is-embedded[data-theme="nuit"] tr:nth-child(even){background:#1b263b}',
    'html.is-embedded[data-theme="nuit"] #error{color:#fca5a5;background:rgba(239,83,80,.16);border-color:rgba(239,83,80,.4)}',
    '@media(max-width:600px){html.is-embedded main{padding:12px 10px 18px}html.is-embedded .card,html.is-embedded .upload,html.is-embedded #cards article:not(.v-taste-card),html.is-embedded .meta{padding:13px 14px}html.is-embedded th,html.is-embedded td{padding:7px 8px;font-size:.84rem}}'
  ].join('\n');
  document.head.append(style);
  mountEmbeddedEmpty();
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
window.addEventListener('message',event=>{
  if(window.location.origin!=='null'&&event.origin&&event.origin!==window.location.origin)return;
  const msg=event.data;
  if(!msg||typeof msg!=='object'||msg.type!=='pokecatch-theme-sync')return;
  applyViewerTheme(msg.theme,{redraw:true});
});
window.addEventListener('storage',event=>{
  if(event.key==='pcg_viewer_theme'||event.key==='pcg_dex_ui_v1'||event.key==='pcgComp.localPreview.dexUi'){
    const resolved=resolveThemeFromPref(event.newValue);
    if(resolved) applyViewerTheme(resolved,{redraw:true,persist:false});
  }
});
try{
  if(typeof chrome!=='undefined'&&chrome.storage&&chrome.storage.onChanged){
    chrome.storage.onChanged.addListener((changes,areaName)=>{
      if(areaName==='local'&&changes&&changes['pcgComp.dexUi']){
        const resolved=resolveThemeFromPref(changes['pcgComp.dexUi'].newValue);
        if(resolved) applyViewerTheme(resolved,{redraw:true});
      }
    });
  }
}catch{}
try{
  const cached=localStorage.getItem('pokecatch_guide_cached_save_v1');
  if(isEmbedded){
    if(cached) load(cached,'攻略站存档');
  }else{
    const own=sessionStorage.getItem(key);
    const useCached=Boolean(cached)&&(!own||extractSaveTick(cached)>=extractSaveTick(own));
    const text=useCached?cached:own;
    if(text){
      load(text,useCached?'攻略站存档':'查看器暂存');
      if(useCached&&save) saveSessionSubset(save);
    }
  }
}catch(e){fail(e)}
if(!isEmbedded){
  window.addEventListener('storage',event=>{
    if(event.key==='pokecatch_guide_cached_save_v1'){
      if(!event.newValue){resetViewer();return}
      try{load(event.newValue,'攻略站存档');if(save)saveSessionSubset(save)}catch(e){fail(e)}
    }
  });
  window.addEventListener('message',event=>{
    if(window.location.origin!=='null'&&event.origin!==window.location.origin) return;
    const msg=event.data;
    if(!msg||typeof msg!=='object'||msg.type!=='pokecatch-save-sync') return;
    const raw=msg.raw??msg.saveJson;
    if(typeof raw!=='string'||!raw) return;
    try{load(raw,'油猴同步');if(save)saveSessionSubset(save)}catch(e){fail(e)}
  });
}
if(isEmbedded){
  syncEmbeddedEmpty();
  try{
    const targetOrigin=window.location.origin!=='null'?window.location.origin:'*';
    window.parent.postMessage({type:'pokecatch-viewer-ready'},targetOrigin);
  }catch{}
}
