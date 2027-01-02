const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {
  rolls,upcoming,candy,candyHits,tasteRecommend,slots,threshold,slotPlan,slotBestByBudget,
  resolveWorldTrade,resolveWorldTrades,mystTick,parisDay,worldTradeCaps,worldTradeSpeed,worldTradeMarketRuns,tradeTakeChance,
  eggNextIndex,eggIsShiny,isBuffActive,baseOf,wildCaptureProb
}=require('../viewer/assets/core.js');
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

test('v0.6.34+ mystery shiny offer (o.myst / mystTick) resolves accurately instead of misreporting refusal',()=>{
  const at=new Date('2026-12-19T15:00:00Z').getTime();
  const mystSure={
    id:'world-myst-1',
    world:true,
    myst:true,
    at,
    expires:at+180*60000,
    ready:0,
    pop:0.75,
    sure:true,
    mon:{id:25,shiny:true}
  };
  const resSure=resolveWorldTrade(mystSure);
  assert.equal(resSure.no,false);
  assert.equal(resSure.myst,true);
  assert.ok(resSure.ready>at && resSure.ready<=mystSure.expires-5*60000);

  // Mid-offer resume via mk/mt produces the exact same ready timestamp
  const partial={...mystSure};
  mystTick(partial,at+10*60000);
  if(!partial.ready){
    const resumed=resolveWorldTrade(partial);
    assert.equal(resumed.ready,resSure.ready);
    assert.equal(resumed.no,false);
  }

  // Mystery offer with no valid pick and sure: false resolves to no: true
  const mystBlocked=resolveWorldTrade({...mystSure,id:'world-myst-empty',sure:false},{pick:()=>null});
  assert.equal(mystBlocked.no,true);
});

test('resolveWorldTrades enforces Paris-day shiny daily caps (worldDay.ns / caps) and marks overflow offers as cap',()=>{
  const now=new Date('2026-12-19T15:00:00Z').getTime();
  const today=parisDay(now);
  const save={
    adv:{badges:['Maître Johto']}, // caps = [3, 2, 1]
    worldReset1912:1,
    worldDay:{d:today,ns:[2,0,1]}, // common has 1 left, epic (tier 2) has 0 left
    worldOuts:[
      {id:'c1',day:today,ready:now+600000,expires:now+3600000,mon:{id:10,shiny:true}}, // tier 0 -> done (consumes last slot)
      {id:'c2',day:today,ready:now+1200000,expires:now+3600000,mon:{id:10,shiny:true}}, // tier 0 -> cap
      {id:'e1',day:today,ready:now+300000,expires:now+3600000,mon:{id:1,shiny:true}},  // tier 2 -> cap (already 1/1 used)
      {id:'n1',day:today,ready:now+900000,expires:now+3600000,mon:{id:1,shiny:false}}  // non-shiny -> done
    ]
  };
  assert.deepEqual(worldTradeCaps(save),[3,2,1]);
  assert.deepEqual(worldTradeCaps({adv:{badges:['Maître Johto','Maître Sinnoh','Maître Kalos']}}),[5,2,1]);

  const map=resolveWorldTrades(save,{now,tiers:{1:2,10:0}});
  assert.equal(map.get('c1').end,'done');
  assert.equal(map.get('c1').cap,false);
  assert.equal(map.get('c2').end,'cap');
  assert.equal(map.get('c2').cap,true);
  assert.equal(map.get('e1').end,'cap');
  assert.equal(map.get('e1').cap,true);
  assert.equal(map.get('n1').end,'done');
});

test('worldTradeMarketRuns spans 24h and tradeTakeChance computes analytical acceptance rate',()=>{
  const golden=new Date('2026-12-19T15:00:00Z').getTime();
  const runs=worldTradeMarketRuns(golden,24);
  assert.ok(runs.length>=1);
  assert.equal(runs[0].lv,3);
  assert.equal(runs[runs.length-1].end-runs[0].at,24*3600000);

  assert.equal(tradeTakeChance(0,8,golden),0);
  assert.equal(tradeTakeChance(3,8,golden),1);
  const p2=tradeTakeChance(2,8,golden);
  assert.ok(p2>0 && p2<1,'demand 2 takeChance should be strictly between 0 and 1');
});

test('eggIsShiny enforces Manaphy #490 SHINY_LOCK, respects egg.so, and eggNextIndex skips pen.wait gift eggs',()=>{
  const rates={SHINY_RATE:1/512,SHINY_PARENT_RATE:1/16,SHINY_PARENT_RATE_OLD:0.1,SHINY_BERRY_MULT:2};
  // #1739 is a guaranteed shiny roll for our test trainer (verified in test 1)
  assert.equal(eggIsShiny(roll,{id:25,k:1739},rates),true);
  // Manaphy #490 is shiny-locked: must NOT report shiny even on shiny roll #1739 or so:1
  assert.equal(eggIsShiny(roll,{id:490,k:1739,sp:2,bx:1},rates),false);
  assert.equal(eggIsShiny(roll,{id:490,k:1739,so:1},rates),false);
  // Explicit quest fixed shiny Manaphy still reports true
  assert.equal(eggIsShiny(roll,{id:490,shiny:true},rates),true);
  // Server outcome egg.so overrides formula for unlocked species
  assert.equal(eggIsShiny(roll,{id:25,k:1739,so:0},rates),false);
  assert.equal(eggIsShiny(roll,{id:25,k:1,so:1},rates),true);

  // pen.wait gift eggs shift next breeding egg index forward
  assert.equal(eggNextIndex({pension:{laid:100,eggs:[{id:25}],wait:[{id:490},{id:636}]}}),102);
  assert.equal(eggNextIndex({stats:{hatched:50},pension:{eggs:[{id:25},{id:25}],wait:[{id:490}]}}),53);
});

test('isBuffActive invalidates S.link side=from berries when on side=to and baseOf maps all special forms',()=>{
  const now=1_700_000_000_000;
  const saveOnTo={
    lastTick:now,
    link:{side:'to',from:'kanto',to:'kalos'},
    buffs:{
      shiny:{key:'starf-berry',until:now+60000,side:'from'},
      capture:{key:'golden-razz-berry',until:now+60000,side:'to'}
    }
  };
  assert.equal(isBuffActive(saveOnTo,'shiny',now),false);
  assert.equal(isBuffActive(saveOnTo,'capture',now),true);
  assert.equal(isBuffActive({...saveOnTo,link:{side:'from',from:'kanto',to:'kalos'}},'shiny',now),true);

  // Special forms & event Pikachus must map to exact base species IDs
  assert.equal(baseOf(90025),25);
  assert.equal(baseOf(90125),25);
  assert.equal(baseOf(90225),25);
  assert.equal(baseOf(66601),666);
  assert.equal(baseOf(71001),710);
  assert.equal(baseOf(72001),720);
  assert.equal(baseOf(70061),6);
  assert.equal(baseOf(49317),493);
  assert.equal(baseOf(20101),201);
  assert.equal(baseOf(17201),172);

  const modelCtx={window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','model-data.js'),'utf8'),modelCtx);
  const model=modelCtx.POKECATCH_MODEL||modelCtx.window.POKECATCH_MODEL;
  const hoopaCap=wildCaptureProb(72001,1.5,model);
  assert.ok(hoopaCap && hoopaCap.baseId===720 && hoopaCap.isLegend===true);
  const santaPikaCap=wildCaptureProb(90125,1.5,model);
  assert.ok(santaPikaCap && santaPikaCap.baseId===25 && santaPikaCap.base===model.capture[25]);
});

test('tasteRecommend fixes spa > atk special attackers and candy supports 20/50/100 depth including non-shiny UI',()=>{
  // Special attackers must recommend spa up / atk down (never hardcoded atk up)
  for(const spId of [65,94,150,282,49317,90125]){
    const rec=tasteRecommend(spId);
    assert.ok(rec,'rec exists for #'+spId);
    assert.equal(rec.up,'spa','#'+spId+' should prefer spa');
    assert.equal(rec.dn,'atk','#'+spId+' should dislike atk');
  }
  // Physical attackers recommend atk up / spa down
  for(const phyId of [68,248,445]){
    const rec=tasteRecommend(phyId);
    assert.equal(rec.up,'atk');
    assert.equal(rec.dn,'spa');
  }
  // Unlisted species falls back to stats.spa > stats.atk
  const customSp=tasteRecommend(99999,{atk:60,spa:135});
  assert.equal(customSp.up,'spa');
  assert.equal(customSp.dn,'atk');

  // 100-depth lookahead covers 21-99 hit window
  const rows100=candy(roll,{uid:'nonshiny-1',shiny:false},100);
  assert.equal(rows100.length,100);
  const hit=candyHits(roll,{uid:'nonshiny-1',shiny:false},tasteRecommend(150),100);
  assert.equal(hit.rows.length,100);
  assert.ok(hit.hateAt>=1 && hit.hateAt<=100);

  // Verify 口味王.html exposes non-shiny scope toggle and 20/50/100 depth options
  const tasteHtml=fs.readFileSync(path.join(__dirname,'..','viewer','口味王.html'),'utf8');
  assert.match(tasteHtml,/id="tasteScope"/);
  assert.match(tasteHtml,/value="all"/);
  assert.match(tasteHtml,/id="tasteDepth"/);
  assert.match(tasteHtml,/value="100"/);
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
    assert.ok(html.includes('assets/viewer.css?v=20270102'),file+' viewer.css cache bust');
    assert.ok(html.includes('../model-data.js?v=20270102'),file+' model-data.js cache bust');
    assert.ok(html.includes('assets/pokemon.js?v=20270102'),file+' pokemon.js cache bust');
    assert.ok(html.includes('assets/core.js?v=20270102'),file+' core.js cache bust');
    assert.ok(html.includes('assets/common.js?v=20270102'),file+' common.js cache bust');
  }
  const companion=path.join(__dirname,'../allinone/companion/viewer');
  for(const file of fs.readdirSync(companion).filter(f=>f.endsWith('.html'))){
    const html=fs.readFileSync(path.join(companion,file),'utf8');
    for(const [,asset] of html.matchAll(/(?:src|href)="([^"]+\.(?:css|js)[^"]*)"/g)){
      assert.ok(asset.endsWith('?v=20270102'),file+' '+asset);
    }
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

test('v0.6.41 both viewers count twin rolls as one laying event and skip ONE_ONLY',()=>{
  for(const dir of ['../viewer','../allinone/companion/viewer']){
    const core=require(dir+'/assets/core.js');
    const save={pension:{mons:[{sup:1,mon:{id:132,shiny:true,rank:5}},{sup:1,mon:{id:494}}]}};
    assert.equal(core.eggPensionSupports(save).dittoMult,1.3);
    assert.equal(core.eggIsShiny(roll,{id:490,so:0,shiny:true}),true);
    const twin=core.eggTwinOf({id:25,sd:1.3,so:0,two:{k:12,so:1}});
    assert.equal(twin.sd,1.3);
    assert.equal(core.eggIsShiny(roll,twin),true);
    const draw=(mode,k,slot)=>mode==='two'||slot===2||k===11||k===12 ? 0 : 0.9;
    const scan=id=>core.upcoming(draw,'egg',10,0.1,2,{twinRate:25,parents:[id]});
    assert.deepEqual(scan(1),[[1,11],[2,12]]);
    assert.deepEqual(scan(25),[[2,11],[3,12]]);
    assert.deepEqual(scan(17201),[[2,11],[3,12]]);
  }
});

const viewerDirs=['../viewer','../allinone/companion/viewer'];

test('v0.6.41 both viewers separate pairing from Shiny Ditto and ignore Mega supports',()=>{
  const lay={sup:1,lay:1,mon:{id:132,shiny:false,rank:4}};
  const shiny={sup:1,mon:{id:132,shiny:true,rank:5}};
  const lift={sup:1,mon:{id:494}};
  for(const dir of viewerDirs){
    const core=require(dir+'/assets/core.js');
    const support=(...mons)=>core.eggPensionSupports({pension:{mons}});
    assert.deepEqual(core.SHINY_DITTO_MULT,[1.05,1.08,1.1,1.15,1.2,1.25,1.3]);
    assert.deepEqual(core.HATCH_TWIN_RATES,[10,12,14,16,18,20,25]);
    assert.deepEqual(core.HATCH_MIN_TABLE,[260,250,240,230,220,210,210]);
    const normal=support(lay);
    assert.equal(normal.ditto,lay.mon);
    assert.deepEqual([normal.dittoShiny,normal.dittoRank,normal.dittoMult],[false,0,1]);
    assert.equal(support(shiny).ditto,shiny.mon);
    assert.equal(support(shiny).dittoMult,1.25);
    for(const both of [support(lay,shiny),support(shiny,lay)]){
      assert.equal(both.ditto,lay.mon);
      assert.equal(both.shinyDitto,shiny.mon);
      assert.deepEqual([both.dittoShiny,both.dittoRank,both.dittoEffRank,both.dittoMult],[true,5,5,1.25]);
    }
    assert.equal(support(lay,shiny,lift).dittoMult,1.3);
    const hatch=support(lay,{sup:1,mon:{id:113,rank:2}},lift);
    assert.deepEqual([hatch.twinRate,hatch.hatchMin],[16,230]);
    const mega=support(lay,shiny,{sup:1,mon:{id:71151,rank:5}});
    assert.deepEqual([mega.hasLift,mega.dittoMult,mega.twinRate,mega.hatchMin],[false,1.25,0,270]);
    const page=viewerPage(dir,'eggs');
    page.get('count').value='1';
    page.ctx.load(JSON.stringify({trainer:{id:1},mons:[],pension:{mons:[lay,shiny]}}),'manual');
    assert.match(page.get('eggSupportNote').textContent,/配对专位：普通百变怪.*闪光百变怪 R5.*×1\.25/);
    const shinyLay={sup:1,lay:1,mon:{id:132,shiny:true,rank:5}};
    page.ctx.load(JSON.stringify({trainer:{id:1},mons:[],pension:{mons:[shinyLay]}}),'manual');
    assert.match(page.get('eggSupportNote').textContent,/配对专位：异色百变怪（不加闪率）/);
  }
});

test('both viewers use snapshot form IDs, numeric wild counters and eligible queued gift eggs',()=>{
  const model=require('../allinone/companion/engine/model-data.js');
  for(const dir of viewerDirs){
    const core=require(dir+'/assets/core.js');
    for(const [form,base] of Object.entries(model.baseOf)) assert.equal(core.baseOf(+form),base,form);
    assert.equal(core.baseOf(71301),130);
    assert.deepEqual(core.wildCaptureProb(71301,1.5,model),core.wildCaptureProb(130,1.5,model));
    assert.deepEqual(core.upcoming(()=>0,'wild','42',1,2),[[1,42],[2,43]]);
    assert.equal(core.eggNextIndex({pension:{laid:0,wait:[null,{}, {id:25},{id:[175,490]}]}}),1);
    assert.deepEqual(core.slots(()=>0,{},5000,0),[0,0,0,0]);
    assert.equal(core.slotPlan(10000,{budget:-1,mult:1,spins:5}).actualSpins,0);
    assert.equal(core.slotPlan(10000,{budget:'wallet',mult:1,spins:1.9}).actualSpins,1);
  }
});

test('both viewers skip null trade slots and apply the Paris-day cap at the scheduled time',()=>{
  const now=Date.parse('2026-12-19T15:00:00Z');
  const offer={world:true,id:'a',mon:{id:1,shiny:true},ready:now+60000,expires:now+3600000};
  const save={worldOuts:[null,offer],worldReset1912:1,worldDay:{d:parisDay(now),ns:[2,0,0]}};
  for(const dir of viewerDirs){
    const core=require(dir+'/assets/core.js');
    const out=core.resolveWorldTrades?core.resolveWorldTrades(save,{now}).get('a'):core.resolveWorldTrade(offer,save,now);
    assert.equal(out.cap,true);
    assert.equal(out.ready,offer.ready);
  }
});

function viewerPage(dir,page){
  const elements=new Map(),select={};
  const make=()=>({dataset:{},style:{},hidden:true,value:'',classList:{add(){},toggle(){}},
    append(){},replaceChildren(){},querySelectorAll(){return []},setAttribute(){},addEventListener(){}});
  const get=id=>{
    if(!elements.has(id)) elements.set(id,make());
    return elements.get(id);
  };
  const blocked=()=>{throw Error('blocked storage')};
  const ctx=vm.createContext({document:{body:{dataset:{page}},documentElement:make(),querySelectorAll:()=>[select],
    getElementById:get,createElement:make,createDocumentFragment:make},location:{origin:'https://guide.test'},
    localStorage:{getItem(){}},sessionStorage:{getItem(){},setItem:blocked,removeItem:blocked},
    addEventListener(){},clearInterval(){},setInterval(){},pcgViewerPoll(){return ()=>{}}});
  ctx.window=ctx.parent=ctx;
  for(const file of ['../model-data.js',dir+'/assets/pokemon.js',dir+'/assets/core.js',dir+'/assets/common.js']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),ctx,{filename:file});
  }
  return {ctx,get,select};
}

test('viewer controls tolerate empty state, blocked storage, malformed fmt:2 and zero custom slot budgets',async()=>{
  for(const dir of viewerDirs){
    const text=async()=>JSON.stringify({trainer:{id:1},mons:[],money:10000,under:{slots:{}},
      pension:{mons:{},eggs:[null,{id:1,so:0,two:{k:12,so:1}}]}});
    const {ctx,get,select}=viewerPage(dir,'slots');
    select.onchange();
    assert.throws(()=>ctx.load('{"fmt":2,"mz":{"m":1}}'),/压缩存档/);
    await ctx.read({text,name:'manual'});
    assert.equal(get('error').hidden,true,get('error').textContent);
    get('slotCustomBudget').value='0';
    get('slotCustomBudget').oninput();
    assert.equal(get('kpiPlayed').textContent,'0 局');
    assert.match(get('slotBest').textContent,/不足/);
    get('slotCustomBudget').value='   ';
    get('slotCustomBudget').oninput();
    assert.equal(vm.runInContext('slotState.budget',ctx),'wallet');
    ctx.resetViewer();
    assert.equal(vm.runInContext('slotState.trace',ctx),null);
    // Slot controls triggered after resetViewer() must not throw when save/roll are cleared.
    assert.doesNotThrow(()=>{
      get('slotCustomBudget').value='5';
      get('slotCustomBudget').oninput();
    });
    const eggs=viewerPage(dir,'eggs');
    eggs.get('count').value='1';
    eggs.ctx.load(await text(),'manual');
    assert.match(eggs.get('eggStoredNote').textContent,/共 2 枚蛋.*预计闪光 1 枚/);
    viewerPage(dir,'taste').get('search').oninput();
  }
});
