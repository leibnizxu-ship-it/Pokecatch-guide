const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {rolls,upcoming,candy,slots,threshold,slotPlan,slotBestByBudget,resolveWorldTrade,worldTradeSpeed}=require('../viewer/assets/core.js');
const roll=rolls({since:456,id:123});

test('wild and egg rolls have independent counters and inclusive distances',()=>{
  assert.deepEqual(upcoming(roll,'wild',0,1/2048,2),[[5365,5364],[5490,5489]]);
  assert.deepEqual(upcoming(roll,'egg',1739,1/512,1),[[1,1739]]);
  assert.equal(threshold((mode,k,i)=>[.2,.3,.8,.1][i],42),.8**4);
});

test('twenty candy draws exclude previous dislike and keep opposite flavors distinct',()=>{
  const rows=candy(roll,{uid:'xyz'});
  assert.equal(rows.length,20);
  assert.deepEqual(rows[0],[1,'涩 · 特攻','苦 · 特防']);
  rows.forEach(([,up,down],i)=>{
    assert.notEqual(up,down);
    assert.notEqual(down,rows[i-1]?.[2]);
  });
});

test('slot budget accounts for full spins and per-multiplier counters',()=>{
  assert.deepEqual(slots(roll,{},1e7,10),[10,400,1e7,11840]);
  const first=slots(roll,{},25000,10);
  const rest=slots(roll,{'10x3':1},9975001,10);
  assert.equal(first[3]+rest[3],11840);
});

test('saved slot balance funds whole spins and caps the chart without replacing the budget',()=>{
  const options={budget:'wallet',mult:50,spins:500};
  assert.deepEqual(slotPlan('1249999',options),{
    wallet:1249999,principal:1249999,bet:125000,affordable:9,actualSpins:9
  });
  assert.equal(slotPlan(1250000,options).actualSpins,10);
  assert.equal(slotPlan(375000000,options).actualSpins,500);
  assert.equal(slotPlan(375000000,{...options,spins:'max'}).actualSpins,2000);
  assert.equal(slotPlan(0,{...options,budget:10000000}).actualSpins,80);
});

test('zero, missing and insufficient funds cannot trigger a fallback bankroll',()=>{
  for(const money of [0,undefined,null,-1,'invalid',2499]){
    const {principal,actualSpins}=slotPlan(money,{budget:'wallet',mult:1,spins:'max'});
    assert.equal(actualSpins,0);
    assert.equal(slotBestByBudget(roll,{},principal).bestCoins,null);
  }
});

test('resolveWorldTrade predicts v0.6.292 shiny WorldTrade acceptance and refusal instead of treating ready===0 as refused',()=>{
  const at=new Date('2026-12-19T15:00:00Z').getTime(); // golden hour speed = 2.5
  assert.equal(worldTradeSpeed(at),2.5);

  // Guaranteed shiny offer (sure: true, ready: 0 initially in v0.6.292 save)
  const sureOffer={
    id:'world-1797692400000',
    world:true,
    at,
    expires:at+180*60000,
    ready:0,
    tx:3,
    t0:3,
    tp:0.12,
    tf:0.8,
    tr:0.82,
    tt:30,
    ta:0.25,
    sure:true
  };
  const resSure=resolveWorldTrade(sureOffer);
  assert.equal(resSure.no,false);
  assert.ok(resSure.ready>at && resSure.ready<=sureOffer.expires-5*60000);

  // Impossible shiny offer (tp=0, tf=0, sure=false, ready: 0) resolves to no: true after exceeding expires - 5m
  const noOffer={...sureOffer,id:'world-never',tp:0,tf:0,sure:false};
  const resNo=resolveWorldTrade(noOffer);
  assert.equal(resNo.no,true);

  // Normal unaccepted WorldTrade (no tx, ready === 0) stays ready: 0, no: false
  const normalRefused=resolveWorldTrade({id:'world-norm',world:true,expires:at+3600000,ready:0});
  assert.equal(normalRefused.ready,0);
  assert.equal(normalRefused.no,false);
});

test('pokemon.js includes v0.6.292 Fairy Arceus 49317 and all viewer HTML files share unified cache-busting',()=>{
  const viewerDir=path.join(__dirname,'..','viewer');
  const pokeSrc=fs.readFileSync(path.join(viewerDir,'assets','pokemon.js'),'utf8');
  const ctx={};
  vm.createContext(ctx);
  vm.runInContext(pokeSrc+';this.formNames=formNames;this.species=species;',ctx);
  assert.equal(ctx.species.length,721);
  assert.equal(ctx.formNames['49317'],'阿尔宙斯（妖精）');
  assert.equal(ctx.formNames['70061'],'超级喷火龙X');
  assert.equal(ctx.formNames['72001'],'解放胡帕');

  const htmlFiles=fs.readdirSync(viewerDir).filter(f=>f.endsWith('.html'));
  assert.equal(htmlFiles.length,6);
  for(const file of htmlFiles){
    const html=fs.readFileSync(path.join(viewerDir,file),'utf8');
    assert.ok(html.includes('assets/viewer.css?v=20261222u'),file+' viewer.css cache bust');
    assert.ok(html.includes('../model-data.js?v=20261222u'),file+' model-data.js cache bust');
    assert.ok(html.includes('assets/pokemon.js?v=20261222u'),file+' pokemon.js cache bust');
    assert.ok(html.includes('assets/core.js?v=20261222u'),file+' core.js cache bust');
    assert.ok(html.includes('assets/common.js?v=20261222u'),file+' common.js cache bust');
  }
});

test('viewer/老虎机.html and common.js render visible heading, footer, and embedded empty-state prompt when no save is loaded',()=>{
  const viewerDir=path.join(__dirname,'..','viewer');
  const slotHtml=fs.readFileSync(path.join(viewerDir,'老虎机.html'),'utf8');
  const commonJs=fs.readFileSync(path.join(viewerDir,'assets','common.js'),'utf8');
  assert.match(slotHtml,/<h1>游戏城老虎机<\/h1>/);
  assert.match(slotHtml,/<p>.*净收益曲线.*<\/p>/);
  assert.match(slotHtml,/<footer>.*页面只查询，不修改游戏数据。.*<\/footer>/);
  assert.match(commonJs,/mountEmbeddedEmpty/);
  assert.match(commonJs,/syncEmbeddedEmpty/);
  assert.match(commonJs,/EMBEDDED_EMPTY_COPY/);
  assert.match(commonJs,/pokecatch-viewer-action/);
  assert.match(commonJs,/pokecatch-viewer-save-import/);
});
