const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { webcrypto } = require('node:crypto');
const read = file => fs.readFileSync(path.join(__dirname, '../allinone', file), 'utf8');
const run = (w, file) => vm.runInContext(read(file), w, {filename:file});
const plain = value => JSON.parse(JSON.stringify(value));
const tick = () => new Promise(resolve => setImmediate(resolve));
const day = '2026-12-29';
const now = Date.parse(day + 'T12:00:00Z');
const noop = () => {};
const loan = (u = 'x', id = 445, rank = 5) => ({u, id, rank, level:100, shiny:true, sb:18});
const friend = (uid = 'a', lend = [loan()]) => ({uid, name:'Alice', status:'accepted', pts:80, lend});
const save = (count = 3) => ({
  trainer:{id:'trainer1', since:123, name:'Test'}, adv:{unlocked:105,
    badges:['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos','Forêt']},
  mons:[1,4,7,10,13,16,19,21,23,25,27,29,32,35,37].slice(0,count)
    .map(id => ({uid:'m'+id, id, level:30, rank:1, reg:'kanto', where:'pc'})),
  fl:{day, used:{}, fp:{}}, under:{day, used:{}, slots:[], n:12, extra:2, next:['lush','industrial','frozen']},
  eventTeams:{}, dex:{}
});
const request = {mode:'underground', theme:'lush', bay:0, runs:6, now};
const themes = [
  ['flooded','淹水溶洞','🌊'], ['volcanic','火山溶洞','🌋'], ['crystal','水晶溶洞','💎'],
  ['shadowy','幽暗溶洞','🌑'], ['ancient','远古遗迹','🏛️'], ['tunnels','幽邃矿道','⛏️'],
  ['lush','繁茂溶洞','🌿'], ['industrial','工业溶洞','🏭'], ['frozen','冰封溶洞','❄️'],
  ['ossuary','骸骨溶洞','🦴'], ['hideout','巢穴溶洞','🥷'], ['meteor','陨石溶洞','☄️']
];

function browser(s = save()) {
  const events = {}, storage = new Map([['pokecatch-cloud-user','yes'], ['gachamon-save-v1', JSON.stringify(s)]]);
  const localStorage = {getItem:k => storage.get(k) ?? null, setItem:(k,v) => storage.set(k,v), removeItem:k => storage.delete(k)};
  const w = vm.createContext({
    URL, URLSearchParams, location:new URL('https://pokecatch-online.app/play'), console, localStorage,
    Event, CustomEvent, structuredClone, performance, crypto:webcrypto, TextEncoder, TextDecoder,
    addEventListener(k, fn) { (events[k] ??= []).push(fn); }, removeEventListener:noop,
    dispatchEvent(e) { for (const fn of events[e.type] || []) fn(e); },
    setTimeout:(fn, delay) => { if (!delay) queueMicrotask(fn); }, clearTimeout:noop,
    setInterval:noop, clearInterval:noop, requestAnimationFrame:noop, cancelAnimationFrame:noop,
    fetch:async () => ({ok:true, clone:() => ({json:async () => w.response})})
  });
  vm.runInContext('window=self=top=parent=globalThis; postMessage=(data,origin)=>dispatchEvent({type:"message",source:window,origin,data:structuredClone(data)})', w);
  w.sync = async response => {
    w.response = response;
    await w.fetch('/rest/v1/rpc/friends_list');
    await tick();
  };
  return w;
}

function content(s) {
  const w = browser(s);
  for (const file of ['data','core','underground','friends-bridge','friends']) run(w, 'src/'+file+'.js');
  w.PCC.now = () => now;
  return w;
}

test('friend bridge handles unsynced, empty, accepted, account changes and logout without modifying saves', async () => {
  const s = save(), w = content(s), f = w.PCC.friends;
  assert.equal(f.loaded(s), false);
  assert.equal(f.offers(s).length, 0);
  await w.sync([]);
  assert.equal(f.loaded(s), true);
  assert.equal(f.list(s).length, 0);
  await w.sync({friends:[null, {...friend('b'), status:'pending'}, friend('a',[loan(),loan('y',150),loan('z',99999)])]});
  assert.equal(f.list(s).length, 1);
  assert.deepEqual(plain(f.offers(s).map(m => [m.uid,m.sb])), [['f:a:x',18]]);
  const raw = JSON.stringify(s);
  assert.equal(JSON.parse(f.simulationSave(raw))._pccFriends[0].uid, 'a');
  assert.equal(w.localStorage.getItem('gachamon-save-v1'), raw);
  assert.equal(f.offers({...s, trainer:{id:'other'}}).length, 0);
  const old = f.offers(s)[0];
  await w.fetch('/auth/v1/logout');
  assert.equal(f.loaded(s), false);
  assert.match(f.reason(s,old), /撤下/);
});

test('malformed lend records cannot crash refresh, duplicate offers or displace valid entries', async () => {
  const s = save(), w = content(s);
  await w.sync([friend(''),friend('b',[null,loan(),loan()]),friend('c',{}),friend('d',[loan('',6)])]);
  assert.deepEqual(plain(w.PCC.friends.offers(s).map(m => m.uid)), ['f:b:x']);
  w.postMessage({channel:'pcc-friend-lend-v1',kind:'snapshot',snapshot:{raw:JSON.stringify(s), list:[null,{lend:1}]}},w.location.origin);
  assert.equal(w.PCC.friends.offers(s).length, 0);
});

test('missed cloud_load: a live namespace read groups loans without network, secrets or navigation', async () => {
  const s = save(), w = content(s), P = w.PCC, messages = [];
  w.document = new EventTarget();
  w.document.querySelector = () => null;
  w.addEventListener('message', e => messages.push(e.data));
  w.fetch = () => assert.fail('unexpected network access');
  run(w,'src/ns-bridge.js');
  w.cloud = {user:{token:'secret'},friends:[]};
  w.live = [];
  vm.runInContext('Object.freeze({Game:{},STORY:{},Adventure:{},WEATHER:{},Cloud:cloud,FriendLend:{offers:()=>live}})',w);
  await tick();
  w.live = ['x','y'].map(u => ({...loan(u),uid:'f:a:'+u,lent:{from:'a',name:'Alice',u,pts:80,token:'secret'},
    taste:{h:'def',up:{atk:7,token:'secret'}}}));
  w.document.dispatchEvent(new CustomEvent('pcc:friends-read'));
  assert.deepEqual(plain(P.friends.offers(s).map(m=>m.uid)),['f:a:x','f:a:y']);
  assert.equal(P.friends.list(s)[0].pts,80);
  assert.deepEqual(plain(P.friends.offers(s)[0].taste),{h:'def',up:{atk:7}});
  w.cloud.friends = [{...friend('b'),token:'secret'}, {...friend('c'),status:'pending'}];
  await P.friends.refresh();
  assert.deepEqual(plain(P.friends.offers(s).map(m=>m.uid)),['f:b:x']);
  assert.ok(messages.some(m=>m.kind==='read'));
  assert.doesNotMatch(JSON.stringify(messages),/secret/);
  assert.equal(w.localStorage.getItem('gachamon-save-v1'),JSON.stringify(s));
});

test('a fresh fetch cache cannot race a newer asynchronous live snapshot into the planner', async () => {
  const s = save(), w = content(s), P = w.PCC;
  await w.sync([friend('old')]);
  w.document = new EventTarget();
  w.setTimeout = setTimeout;
  w.clearTimeout = clearTimeout;
  const post = w.postMessage;
  w.postMessage = (...args) => setImmediate(()=>post(...args));
  run(w,'src/ns-bridge.js');
  w.friends = [];
  vm.runInContext('Object.freeze({Game:{},STORY:{},Adventure:{},WEATHER:{},Friends:{accepted:friends}})',w);
  await new Promise(resolve=>setTimeout(resolve,5));
  w.friends.push(friend('current'));
  await P.friends.refresh();
  assert.equal(P.friends.offers(s)[0]?.uid,'f:current:x');
  await tick();
  await tick();
  assert.equal(P.friends.offers(s)[0]?.uid,'f:current:x');
});

test('fresh snapshots avoid navigation, manual force and five-minute expiry require a new response', async () => {
  const s = save(), w = content(s), P = w.PCC;
  let time = now, clicks = 0, visits = 0;
  w.Date = class extends Date { static now(){ return time; } };
  w.document = new EventTarget();
  w.document.querySelector = () => null;
  w.setTimeout = fn => queueMicrotask(fn);
  P.pilotSteps = {modal:()=>null,getScreen:()=> 'friends',select:()=>({}),actions:()=>({
    screen:async()=>{visits++;},click:async()=>{clicks++;await w.sync([friend()]);},
    wait:async(fn,msg,ms)=>{assert.ok(ms<=6000);assert.ok(fn(),msg);}
  })};
  await w.sync([friend()]);
  await P.friends.refresh();
  assert.equal(visits,0);
  await P.friends.refresh(null,{force:true});
  assert.equal(clicks,1);
  time += 300001;
  await P.friends.refresh();
  assert.equal(clicks,2);
});

test('mobile friend screen can be opened from the heart outside #tabs', async () => {
  const w = content(), P = w.PCC;
  let active = 'underground';
  const heart = {...element(),isConnected:true,click(){ active='friends'; }};
  w.document = {...element(),body:element(),querySelector:sel=>sel==='.screen.active' ? {id:'screen-'+active}
    : sel==='[data-screen="friends"]' ? heart : null};
  w.CSS = {escape:String};
  w.performance = {now:()=>10000};
  w.setTimeout = fn => queueMicrotask(fn);
  P.returnScreen = {visit:noop,closeBag:async()=>true,submit:fn=>fn()};
  run(w,'src/pilot-steps.js');
  await P.pilotSteps.actions(noop,noop).screen('friends');
  assert.equal(active,'friends');
});

for (const scenario of ['timeout','missing button','cancel','account change']) {
  test('underground planning handles friend refresh ' + scenario, async () => {
    const w = content(), P = w.PCC, calls = [], notices = [];
    if (scenario==='timeout') await w.sync([friend()]);
    P.views = {};
    P.ui = {onChange:noop,actions:{},render:noop,toast:m=>notices.push(m)};
    P.store = {ready:Promise.resolve(),get:noop,set:noop};
    P.app = {save:P.save.read()};
    P.floorReview = {workers:()=>0,timeRule:()=>null};
    P.engine = {supported:true,ensure:noop,sync:noop,call:async(cmd,args)=>{
      if(cmd==='underPlan') calls.push(args.considerFriends);
      return {ok:false,why:'test engine reached'};
    }};
    P.friends.refresh = async check => {
      if (scenario==='cancel') { P.planner.cancel(true); check(); }
      if (scenario==='account change') throw Error('游戏账号已变化，请重试。');
      throw Error(scenario==='timeout'?'刷新好友列表超时':'未找到可用按钮 · 打开friends');
    };
    run(w,'src/under-plan.js');
    await P.planner.compute({considerFriends:true,stableDay:false});
    const resume = ['timeout','missing button'].includes(scenario);
    assert.deepEqual(calls,resume ? [scenario==='timeout'] : [],P.planner.error);
    assert.equal(P.planner.busy,false);
    assert.equal(P.planner.getConfig().considerFriends,true);
    if (scenario==='missing button') assert.match(JSON.stringify(notices),/自有精灵/);
    if (scenario==='account change') assert.match(P.planner.error,/账号已变化/);
  });
}

test('daily quota counts only three actual loans per lender, including rotated offers, and resets at Paris midnight', async () => {
  const s = save(), w = content(s), P = w.PCC;
  await w.sync([friend('a',[loan(),loan('y',6),loan('z',9)]),friend('ab')]);
  const [x,y,z,other] = P.friends.offers(s);
  s.fl.used['f:a:unused'] = false;
  for (const m of [x,y,z]) {
    assert.equal(P.friends.reason(s,m), '');
    s.fl.used[m.uid] = 1;
    assert.ok(P.friends.reason(s,m));
  }
  await w.sync([friend('a',[loan('new')]),friend('ab')]);
  const rotated = P.friends.offers(s)[0];
  assert.equal(P.friends.reason(s,other), '');
  for (const [date, midnight] of [[day,'2026-12-29T23:00Z'],['2026-07-01','2026-07-01T22:00Z']]) {
    s.fl.day = date;
    P.now = () => Date.parse(midnight)-1;
    assert.match(P.friends.reason(s,rotated), /借满/);
    P.now = () => Date.parse(midnight);
    assert.equal(P.friends.reason(s,rotated), '');
  }
});

test('active slot team IDs and mon records block loans even after day rollover', async () => {
  const s = save(), w = content(s);
  await w.sync([friend()]);
  const m = w.PCC.friends.offers(s)[0];
  for (const busy of [{mons:[m]}, {team:[m.uid]}]) {
    s.under.slots = [busy];
    assert.ok(w.PCC.friends.reason(s,m));
    assert.ok(w.PCC.underground.memberReason(s,m));
  }
});

test('MAIN filter guards both native event callback shapes and PC shape when first mon is lent', () => {
  const w = browser();
  w.document = {getElementById:() => ({classList:{contains:() => true}}),querySelector:() => null};
  run(w,'companion/qol/qol-pbf-main-bridge.js');
  const sync = detail => w.dispatchEvent({type:'pcg-pbf-filter-sync', detail});
  sync({evtActive:true,evtUids:['b'],pcExtActive:true,pcExtUids:['b']});
  const filter = () => plain(vm.runInContext('filters()', w));
  vm.runInContext([
    'const used=[],can=()=>true,ok=()=>1,active=true,pc={famHit:can,tierOf:ok};',
    'const a={uid:"a",id:1},b={uid:"b",id:4},x={uid:"f:a:x",id:6,lent:{from:"a"}};',
    'const filters=()=>[[a,b],[x,b]].map(arr=>[',
    'arr.filter(m=>!used.includes(m.uid)&&can(m)&&ok(m)),arr.filter(m=>can(m)&&(!active||ok(m)>0)),',
    'arr.filter(m=>pc.famHit(m)&&pc.tierOf(m)),arr.filter(m=>can(m))].map(xs=>xs.map(m=>m.uid).join()))'
  ].join('\n'),w);
  assert.deepEqual(filter(), [['b','b','b','a,b'],Array(4).fill('f:a:x,b')]);
  sync({});
  assert.deepEqual(filter()[0], Array(4).fill('a,b'));
});

const engine = vm.createContext({});
for (const file of ['engine/model-data','engine/sim-engine','engine/guide-models','engine/raid-model','bg-team-solver']) {
  run(engine,'companion/'+file+'.js');
}
const {PcgTeamSolver:solver, POKECATCH_SIM_ENGINE:sim, POKECATCH_MODEL:model} = engine;
function solve(s, opts = {}) {
  const result = solver.solveBattleTeam(JSON.stringify(s), {...request,...opts});
  assert.equal(result.ok,true,result.error);
  return result;
}
const borrowed = result => result.slots.filter(x => x.isLent);

test('UG solver actually uses a strong loan and recalibrates mean, P20 and expected shard value', () => {
  solver.clearCache();
  const s = save(), friends = [friend()];
  const off = solve(s,{friends,considerFriends:false});
  const on = solve(s,{friends,considerFriends:true});
  assert.equal(borrowed(off).length,0);
  assert.equal(borrowed(on)[0]?.uid,'f:a:x');
  assert.equal(on.uids.length,3);
  for (const k of ['avgFloor','p20Floor','shardEq']) assert.ok(on.meta[k] > off.meta[k],k);
  for (const opts of [{includeFriends:false},{maxFriends:0},{friends:false},{friends:[]}]) {
    assert.deepEqual(plain(solve(s,{friends,...opts}).uids),plain(off.uids));
  }
});

test('UG simulator applies lender stats and ordinary loot exactly once, leaving geodes, plates and fossils unchanged', () => {
  const play = extra => sim.simulateUndergroundSquad('lush',[{...loan(),uid:'f:a:x',isLent:true,...extra}],30,{seed:37,fromFloor:1});
  const base = play({}), gifted = play({lootBonus:.15}), strong = play({statMult:1.15});
  assert.ok(base.loot.directShards > 0 && base.loot.money > 0);
  assert.ok(Math.abs(gifted.loot.money - base.loot.money*1.15) <= 1);
  assert.ok(Math.abs(gifted.loot.directShards - base.loot.directShards*1.15) < .2);
  assert.ok(gifted.shardEq > base.shardEq);
  for (const key of ['geodes','plates','fossils','megaStoneChance']) assert.deepEqual(gifted.loot[key],base.loot[key]);
  assert.ok(strong.avgFloor > base.avgFloor);
});

test('UG cache invalidates on taste, identity, bonus, quota, offer removal and board changes', () => {
  solver.clearCache();
  const s = save(), a = friend(), friends = [a], get = () => solve(s,{friends});
  assert.equal(get().meta.cached,false);
  assert.equal(get().meta.cached,true);
  a.lend[0].taste = {atk:7};
  assert.equal(get().meta.cached,false);
  a.name = 'Changed';
  assert.equal(borrowed(get())[0]?.lentName,'Changed');
  a.pts = 1;
  assert.equal(borrowed(get())[0]?.statMult,1.03);
  s.fl.used = {'f:a:x':1};
  assert.equal(borrowed(get()).length,0);
  s.fl.used = {};
  s.eventTeams['under:1'] = ['f:a:x'];
  assert.equal(borrowed(get()).length,0);
  assert.equal(borrowed(solve(s,{friends,ignoreEventTeams:true})).length,1);
  delete s.eventTeams['under:1'];
  a.lend = [];
  assert.equal(borrowed(get()).length,0);
});

test('solver excludes locked, active, region-locked, already dispatched and exhausted loans', () => {
  const friends = [friend()], id = 'f:a:x';
  for (const makeBusy of [
    s => { s.under.slots = [{bay:1,mons:[{uid:id}]}]; },
    s => { s.under.slots = [{bay:1,team:[id]}]; },
    s => { s.under.used[id]=1; },
    s => { s.fl.used = {'f:a:1':1,'f:a:2':1,'f:a:3':1}; },
    s => { s.adv = {unlocked:0,badges:[]}; },
    s => { s.adv = {unlocked:0,badges:['Maître Sinnoh']}; }
  ]) {
    const s = save();
    makeBusy(s);
    assert.equal(borrowed(solve(s,{friends:[friend('a',[loan('x',6)])]})).length,0);
  }
  for (const opts of [{lockedUids:[id]},{excludeUids:[id]}]) assert.equal(borrowed(solve(save(),{friends,...opts})).length,0);
  const s = save();
  s.fl.used[id] = 1;
  assert.equal(borrowed(solve(s,{friends,now:Date.parse(day+'T23:00Z')})).length,1);
});

test('three bays and later trips reserve unique UIDs and at most three per lender including earlier loans', () => {
  const s = save(12);
  s.fl.used = {'f:a:old':1,'f:a:older':1};
  const friends = [friend('a',[loan(),loan('y',6),loan('z',376)]),friend('b',[loan(),loan('y',6),loan('z',376)])];
  const bays = ['lush','industrial','frozen','meteor','lush'].map((theme,i) => ({bay:i%3,theme}));
  const results = solver.solveUndergroundBays(s,{...request,friends,bays});
  assert.equal(results.length,5);
  const ids = results.flatMap(r => r.uids);
  assert.equal(new Set(ids).size,15);
  for (const r of results) assert.ok(r.ok && r.uids.length===3 && borrowed(r).length<=1);
  const lenders = results.flatMap(borrowed).map(m => m.lentFrom);
  assert.equal(lenders.filter(x => x==='a').length,1);
  assert.equal(lenders.filter(x => x==='b').length,3);
  assert.deepEqual(s.fl.used,{'f:a:old':1,'f:a:older':1});
});

test('solver refuses partial trios even with several strong friends', () => {
  assert.equal(solver.solveBattleTeam(save(1),{...request,friends:[friend(),friend('b',[loan('y',6)])]}).ok,false);
});

test('max(top,best) unlocks starts and invalidates identical-box solver cache', () => {
  const s = save(), U = content(s).PCC.underground;
  for (const [top,best,from] of [[0,24,1],[25,0,25],[100,49,100],[100,150,150],[0,75,75]]) {
    Object.assign(s.under,{top,best});
    assert.equal(U.quota(s,now).starts.at(-1),from);
    assert.equal(solve(s).meta.fromFloor,from);
  }
});

test('minimum wall steps honor all overrides, default and deep change exactly at 250F', () => {
  const U = content().PCC.underground;
  for (const [from,min] of [[1,11],[25,10],[50,9],[75,8],[100,7],[150,4],[249,11],[250,2]]) {
    const at = Array(from).fill(0), slot = {from,res:{at,floors:from}};
    at[from-1] = min-1;
    assert.equal(U.validFloors(slot),from-1);
    at[from-1]++;
    assert.equal(U.validFloors(slot),from);
  }
  const at = Array(149).fill(0);
  for(let i=1;i<=100;i++) at.push(i*4);
  at.push(402);
  assert.equal(U.validFloors({from:150,res:{floors:250,at}}),250);
  at[248]--;
  assert.equal(U.validFloors({from:150,res:{floors:250,at}}),248);
});

function element() {
  return {
    dataset:{}, children:[], style:{setProperty:noop, removeProperty:noop},
    classList:{toggle:noop, add:noop, remove:noop, contains:() => false},
    getAttribute:() => null, hasAttribute:() => false, setAttribute:noop, removeAttribute:noop,
    append(...args) { this.children.push(...args); }, replaceChildren(...args) { this.children = args; },
    appendChild(node) { this.append(node); return node; },
    attachShadow:() => ({...element(),querySelector:element}), remove:noop, addEventListener:noop, removeEventListener:noop,
    querySelector:() => null, querySelectorAll:() => [], getElementById:() => null, dispatchEvent:noop,
    matches:() => false, closest:() => null, contains:() => false
  };
}
function picker(w, label, types = []) {
  const head = element(), dialog = element(), dom = element(), members = [], lend = element(), cell = element();
  dialog.classList.contains = k => k==='open';
  head.querySelector = sel => sel==='.evt-leg.ug-leg' ? {textContent:label} : null;
  head.querySelectorAll = () => types.map(type => ({dataset:{type}}));
  const tab = {...element(),click() { tab.classList.contains = k => k==='on'; lend.hidden=false; }};
  const nodes = {'#evt-pick':dialog,'#evt-pick-head':head,'#evt-lend':lend,'#evt-seg:not([hidden]) [data-tab="lend"]':tab};
  lend.hidden = true;
  const selector = '.pc-cell[data-uid="f\\:a\\:x"]';
  lend.querySelector = sel => !lend.hidden && sel===selector ? cell : null;
  cell.dispatchEvent = e => {
    if (e.type !== 'pointerup') return;
    const slot = {...element(),dataset:{uid:'f:a:x'},dispatchEvent(e) { if (e.type==='pointerup') members.pop(); }};
    members.push(slot);
    nodes['#evt-team .slot.filled[data-uid="f\\:a\\:x"]'] = slot;
  };
  dom.querySelector = sel => nodes[sel] || null;
  dom.getElementById = id => nodes['#'+id] || null;
  dom.querySelectorAll = sel => sel==='#evt-team .slot.filled[data-uid]' ? members : [];
  w.requestAnimationFrame = fn => queueMicrotask(fn);
  return {dom, members, cell, lend};
}

test('all twelve native themes resolve via type sets, emoji and save fallback, with calibrated localized solver results', () => {
  const w = browser();
  run(w,'companion/auto-lineup.js');
  const auto = w.__PCG_AUTO_LINEUP__, s = save();
  for (const [i,[key,name,emoji]] of themes.entries()) {
    const raw = model.UNDERGROUND.THEMES[i];
    s.under.next[0] = raw.key;
    const res = solve(s,{theme:raw.key});
    assert.equal(res.meta.theme,key);
    assert.equal(res.meta.themeName,name);
    assert.ok(res.meta.calibrated && Number.isFinite(res.meta.p20Floor));
    for (const [label,types,next] of [['?',raw.types,'bogus'],[emoji,[],'bogus'],['',[],raw.key]]) {
      const ctx = auto.identifyContext(picker(w,label,types).dom,{under:{next:[next]}});
      assert.equal(ctx.theme,key,raw.key+' '+label);
    }
  }
  assert.equal(solver.solveBattleTeam(s,{...request,theme:'bogus'}).ok,false);
});

test('v0.6.42 underground picker prioritizes the start next to the go button over the bay or save', () => {
  const w = browser();
  run(w,'companion/auto-lineup.js');
  const {dom} = picker(w,'🌿');
  const s = save();
  s.under.from = [25];
  const query = dom.querySelector;
  const starts = new Map([
    ['#evt-pick.open #evt-go select[data-ug-from="0"]', {value:'100'}],
    ['#ug-root select[data-ug-from="0"]', {value:'50'}]
  ]);
  dom.querySelector = sel => starts.get(sel) || query(sel);
  const start = () => w.__PCG_AUTO_LINEUP__.identifyContext(dom,s).fromFloor;
  assert.equal(start(),100);
  starts.delete('#evt-pick.open #evt-go select[data-ug-from="0"]');
  assert.equal(start(),50);
  starts.clear();
  assert.equal(start(),25);
});

test('single-tap selects lend tab and exact UID, toggles off, refuses locked cell', async () => {
  const w = browser();
  run(w,'companion/auto-lineup.js');
  const {dom, members, cell, lend} = picker(w,'🌿');
  const auto = w.__PCG_AUTO_LINEUP__, ctx = auto.identifyContext(dom,save());
  const tap = () => auto.toggleOrAddSingleMon({uid:'f:a:x',id:445,isLent:true},ctx,dom);
  const first = await tap();
  assert.equal(first.action,'added',first.error);
  assert.equal(lend.hidden,false);
  assert.equal(members[0].dataset.uid,'f:a:x');
  assert.equal((await tap()).action,'removed');
  cell.classList.contains = k => k==='evt-lock';
  assert.equal((await tap()).ok,false);
  assert.equal(members.length,0);
});

test('dispatch revalidates actual loans, changed quota, withdrawn offer and active other bay before departure', async () => {
  const s = save(), w = content(s);
  await w.sync([friend(),friend('b',[loan('y',6)])]);
  run(w,'companion/qol/qol-underground-dispatch.js');
  const [a,b] = w.PCC.friends.offers(s);
  const validate = (team = [...s.mons.slice(0,2),a]) => {
    w.localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
    w.PCG_UG_DISPATCH.buildDepartValidator({bay:0,theme:'lush',from:1,runN:12,team})(false);
  };
  validate();
  assert.throws(() => validate([s.mons[0],a,b]), /助战/);
  assert.throws(() => validate([s.mons[0],{uid:a.uid,id:a.id},{uid:b.uid,id:b.id}]), /助战/);
  s.under.slots = [{bay:2,team:[a.uid]}];
  assert.throws(() => validate(),/探险/);
  s.under.slots = [];
  s.fl.used = {'f:a:1':1,'f:a:2':1,'f:a:3':1};
  assert.throws(() => validate(),/借满/);
  s.fl.used = {};
  await w.sync([]);
  assert.throws(() => validate(),/列表/);
});

test('ledger tracks borrowed party once, ignores partial records, respects completion boundary, account and 210-row limit', async () => {
  const s = save(), w = content(s), db = {};
  const slot = {id:'trip',bay:0,theme:'lush',from:1,start:now-60000,end:now,
    mons:[...s.mons.slice(0,2),{uid:'f:a:x',id:445,lent:{from:'a'}}],
    res:{at:[11],floors:1,loot:[[{k:'money',n:100}],[{k:'money',n:999}]]}};
  s.under.slots = [slot,{bay:1}];
  const F = w.PCC.fusion = {save:s,account:'one',leader:true,poll(fn){ this.update=fn; }};
  w.chrome = {storage:{local:{get:async k=>({[k]:structuredClone(db[k])}),set:async v=>Object.assign(db,structuredClone(v))}}};
  run(w,'src/ug-ledger-odds.js');
  await F.update();
  const book = db['pcc.ug21.one'];
  assert.equal(book.pending.length,1);
  assert.equal(book.pending[0].mons[2],w.PCC.dex.name(445));
  assert.equal(book.pending[0].sum.money,100);
  book.runs = Array.from({length:210},(_,id)=>({id:'old'+id}));
  s.under.slots = [];
  await F.update();
  await F.update();
  const done = await F.ledger();
  assert.equal(done.runs.length,210);
  assert.equal(done.runs[0].id,'trip');
  assert.equal(done.runs[1].id,'old0');
  F.account='two';
  assert.equal((await F.ledger()).runs.length,0);
});

function userscript(s) {
  const w = browser(s), store = new Map(), errors = [];
  const events = new EventTarget();
  // The generated content modules share a single document for visibility events.
  require('node:events').setMaxListeners(64,events);
  Object.assign(w, {
    document:{...element(),readyState:'complete',head:element(),body:element(),documentElement:element(),
      addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events),
      dispatchEvent:events.dispatchEvent.bind(events),
      createElement:element,createElementNS:element,createTextNode:element,scripts:[]},
    sessionStorage:{getItem:()=>null,setItem:noop,removeItem:noop},navigator:{language:'zh-CN'},
    matchMedia:() => ({matches:false,addEventListener:noop}),MutationObserver:class {observe(){} disconnect(){}},
    getComputedStyle:() => ({}),console:{...console,error:(...args)=>errors.push(args.join(' '))},
    GM_listValues:()=>[...store.keys()],GM_getValue:k=>structuredClone(store.get(k)),
    GM_setValue:(k,v)=>store.set(k,structuredClone(v)),GM_deleteValue:k=>store.delete(k)
  });
  const manifest = JSON.parse(read('manifest.json'));
  for (const file of manifest.content_scripts[0].js) run(w,file);
  run(w,'gm-chrome-shim.js');
  const channelToken = 'ab'.repeat(16), panel = browser();
  panel.location = new URL('https://leibnizxu-ship-it.github.io/Pokecatch-guide/allinone/companion/sidepanel-us.html#token='+channelToken);
  panel.document = {referrer:w.location.href,currentScript:{dataset:{manifest:encodeURIComponent(JSON.stringify(manifest))}}};
  // Separate peers keep MAIN same-window messages independent of the cross-origin panel.
  const peer = (target,source) => ({postMessage(data,origin) {
    assert.equal(origin,target.location.origin);
    const message = {type:'message',data:structuredClone(data),origin:source.location.origin,
      source:target===w ? frame : panel.parent};
    queueMicrotask(()=>target.dispatchEvent(message));
  }});
  const frame = peer(panel,w);
  panel.parent = peer(w,panel);
  const bridge = w.createPccChrome({manifest,channelToken,page:w.window,frame:()=>frame});
  const modules = run(w,'runtime-us.js');
  // Observe the private scope at module entry without exporting it on the game window.
  let isolated;
  const core = modules['src/core.js'];
  modules['src/core.js'] = function(...args) { isolated=this; return core.apply(this,args); };
  bridge.startBackground(modules);
  bridge.startContent(modules);
  assert.deepEqual(errors,[]);
  run(panel,'gm-chrome-shim.js');
  const send = (type, payload={}) => panel.chrome.runtime.sendMessage({type,...payload});
  return {w,store,send,isolated,errors};
}

test('GM release runtime reads live offers across the isolated window without a fetch', async () => {
  const s = save(), {w,isolated,send,errors} = userscript(s);
  w.offers = [];
  vm.runInContext('Object.freeze({Game:{},STORY:{},Adventure:{},WEATHER:{},FriendLend:{offers:()=>offers}})',w);
  await tick();
  w.offers.push({...loan(),uid:'f:a:x',lent:{from:'a',name:'Alice'}});
  await isolated.PCC.friends.refresh();
  assert.equal(isolated.PCC.friends.offers(s)[0]?.uid,'f:a:x');
  await tick();
  assert.equal((await send('PCG_GET_STATE')).friendsSummary.lendMonCount,1);
  assert.deepEqual(errors,[]);
});

test('GM shim + release runtime: fetch → isolated snapshot → worker → plan config and actual team RPC → withdrawal', {timeout:15000},async () => {
  const s = save(), {w,store,send,isolated,errors} = userscript(s);
  await tick();
  const P = isolated.PCC;
  P.now = () => now;
  const get = () => send('PCG_UG_PLAN_GET');
  const configure = patch => send('PCG_UG_PLAN_CONFIG',{patch});
  const recommend = opts => send('PCG_SOLVE_BATTLE_TEAM',{saveRaw:JSON.stringify(s),req:{...request,...opts}});
  assert.equal((await send('PCG_GET_STATE')).friendsSummary.available,false);
  const before = P.planner.boardKey(s);
  await w.sync([friend()]);
  assert.equal(P.friends.loaded(s),true);
  assert.equal(P.planner.boardKey(s),before);
  const status = (await send('PCG_GET_STATE')).friendsSummary;
  assert.equal(status.lendMonCount,1);
  const on = await configure({considerFriends:true,runs:3});
  assert.equal(on.ok,true,on.error);
  assert.equal(on.plan.useFriends,true);
  assert.equal((await get()).plan.friends.availableV,1);
  await tick();
  assert.ok([...store].some(([k,v])=>k.startsWith('pcc_us_:') && JSON.stringify(v).includes('"considerFriends":true')));
  const stamp = P.planner.boardKey(s);
  const first = await recommend({considerFriends:true});
  assert.equal(first.ok,true,first.error);
  assert.equal(borrowed(first)[0]?.uid,'f:a:x');
  assert.equal((await recommend({considerFriends:true})).meta.cached,true);
  await w.sync([friend('a',[{...loan(),sb:0}])]);
  const changedBonus = await recommend({considerFriends:true});
  assert.equal(changedBonus.meta.cached,false);
  assert.ok(changedBonus.meta.avgFloor < first.meta.avgFloor);
  assert.equal((await configure({useFriends:false})).plan.useFriends,false);
  assert.equal(borrowed(await recommend({considerFriends:false})).length,0);
  await configure({useFriends:true});
  await w.sync([friend('a',[loan('y',6)])]);
  assert.notEqual(P.planner.boardKey(s),stamp);
  assert.equal(borrowed(await recommend({considerFriends:true}))[0]?.uid,'f:a:y');
  await w.sync([]);
  assert.equal((await send('PCG_GET_STATE')).friendsSummary.available,false);
  assert.equal(borrowed(await recommend({considerFriends:true})).length,0);
  assert.deepEqual(errors,[]);
});

// The live game's downloaded battle implementation is external. Supply fixed fight outcomes
// at the port's engine factory, leaving ugPlay, scoring, search, swapping and reserves intact.
function sandbox(s, offers = []) {
  const w = browser(s), history = [], pools = [];
  w.scheduler = {postTask:async fn => fn()};
  const C = model.UNDERGROUND;
  const G = {
    S:s, DEX:{}, time:()=>now, now:()=>now, rankOf:m=>m.rank, can:()=>false,
    beingOf:m=>m.id, holdsOne:()=>false, regionDone:()=>true, statsOf:m=>({hp:m.level}),
    getMon:uid=>[...s.mons,...offers].find(m=>m.uid===uid),
    fixedRoll:(_key,_index,sub)=>sub===20 ? .11 : .5,
    sandbox(copy,fn) { const original=this.S; this.S=copy; try{return fn();}finally{this.S=original;} }
  };
  function play(team,theme,from,n) {
    history.push({team,theme:theme.key,from,n});
    const loot = [{k:'money',n:100},{k:'shards',n:20},{k:'geode',t:team.some(m=>m.lent)?3:0},
      {k:'fossil',id:138},{k:'plate',t:2},...Array(10).fill({k:'item',id:'berry'})];
    return {floors:from,loot:[...Array(from-1).fill([]),loot,[{k:'money',n:999}]]};
  }
  const ns = {
    Game:G, CONFIG:{UNDERGROUND:C},
    Underground:{dayKey:()=>day,themeOf:key=>C.THEMES.find(x=>x.key===key),simulate:play,
      gemKinds:()=>[['a'],['b'],['c'],['d'],['e']]},
    Mega:{open:()=>true,byKey:Object.fromEntries(C.MEGA_STONES.KEYS.map(k=>[k,{}])),found:()=>false,SHINY_FIRST:.1},
    FriendLend:{offers:()=>offers,hereLock:()=>false,lootBonus:m=>m.lent?.from==='a'?.15:0,
      lock:m=>m.locked || !!G.S.fl.used[m.uid]}
  };
  w.PCCEngine = {boot:()=>({ns,env:{g:{}}}),createEngine:()=>({loadSave:noop})};
  w.fights = {ugSim:play,ugLoot:()=>[[{k:'geode',t:4}]]};
  vm.runInContext(read('sandbox/battle-port-adapter.js').replace('btEng = btMakeEngine()', 'btEng = self.fights'), w);
  const port = w.PCCPort;
  w.PCCPort = (...args) => {
    const t = port(...args);
    const pool = t.ugPool;
    t.ugPool = (...args) => {
      const result = pool(...args);
      pools.push(Array.from(result,p=>p.mon.uid));
      return result;
    };
    return t;
  };
  run(w,'sandbox/training-custom-sim.js');
  const source = {src:'fixture'};
  return {history,pools,ns,runOp:args=>w.PCCFusionSandbox.run(args,{},source,JSON.stringify(s))};
}
const copy = (from,u,id,rank=5) => ({...loan(u,id,rank),uid:'f:'+from+':'+u,lent:{from,u}});
for (const [friends,allRanks,expected] of [
  [false,false,[]],[false,true,[]],[true,false,['f:a:x']],[true,true,['f:a:x','f:b:y']]
]) {
  test('sandbox dayPlan ugPool friends='+friends+' allRanks='+allRanks+' filters lock, used and in-flight', async () => {
    const s = save();
    s.under.sent = 9;
    s.under.used['f:c:z'] = 1;
    s.under.slots = [{bay:2,team:['f:e:out'],mons:[{uid:'f:e:other'}]}];
    const offers = [copy('a','x',445),copy('b','y',6,4),copy('c','z',376),
      {...copy('d','lock',149),locked:true},copy('e','out',248),copy('e','other',9)];
    const {pools,runOp} = sandbox(s,offers);
    const result = await runOp({op:'dayPlan',friends,allRanks});
    assert.deepEqual(pools[0],['m1','m4','m7',...expected]);
    assert.equal(result.steps.length,1);
    assert.equal(result.steps[0].mons.filter(m=>m.lent).length,Number(friends));
  });
}

test('sandbox dayPlan handles rotated lists across three bays and a later round even if lock only checks individual UIDs', async () => {
  const s = save(11);
  s.under.sent = 6;
  s.fl.used = {'f:a:old':1,'f:a:older':1};
  const offers = [copy('a','x',445),copy('a','y',6),copy('a','z',376),copy('b','w',149)];
  const {runOp} = sandbox(s,offers);
  const {steps,later} = await runOp({op:'dayPlan',friends:true});
  assert.equal(steps.length,3);
  assert.equal(later.length,1);
  const mons = [...steps,...later].flatMap(step=>step.mons);
  assert.equal(new Set(mons.map(m=>m.uid)).size,12);
  assert.equal(mons.filter(m=>m.lent?.from==='a').length,1);
  assert.equal(mons.filter(m=>m.lent?.from==='b').length,1);
  assert.deepEqual(s.fl.used,{'f:a:old':1,'f:a:older':1});
});

test('sandbox ug preview resolves selected loan and applies rounded loot to ordinary rewards only', async () => {
  const s = save(), a = copy('a','x',445);
  s.under.top = 100;
  s.under.best = 25;
  s.under.sent = 8;
  s.eventTeams = {'under:0':['m1','m4',a.uid], 'under:1':['m1','m4','m7']};
  const {history,runOp} = sandbox(s,[a]);
  const result = await runOp({op:'ug',from:100});
  assert.equal(result.best,100);
  assert.equal(result.next.length,2);
  assert.equal(history[0].team[2].lent.from,'a');
  assert.deepEqual([history[0].theme,history[0].from,history[0].n],['lush',100,12]);
  const [lent,own] = result.next;
  assert.deepEqual([lent.sum.money,lent.sum.shards,lent.sum.items.berry],[115,23,12]);
  assert.deepEqual([own.sum.money,own.sum.shards,own.sum.items.berry],[100,20,10]);
  assert.deepEqual(plain(lent.sum.geodes),[0,0,0,1,0]);
  assert.deepEqual(plain(lent.sum.fossils),[138]);
  assert.equal(lent.sum.plates.length,1);
  assert.equal((await runOp({op:'ug',server:true})).next.length,0);
});

test('geodes predicts stoneDry pity threshold, reset, legacy opened fallback and Kalos gate without mutating save', async () => {
  const s = save(), {runOp,ns} = sandbox(s);
  s.under.sent = 9;
  const open = () => runOp({op:'geodes',count:8});
  s.under.stoneDry = 8;
  const result = await open();
  assert.equal(result.tiers.length,5);
  assert.equal(result.tiers[4][0].stone,null);
  assert.ok(result.tiers[4][1].stone);
  assert.equal(result.tiers[4][2].stone,null);
  assert.equal(result.ahead[0].n,12);
  assert.equal(result.ahead[0].g[4],1);
  assert.equal(s.under.stoneDry,8);
  s.under.stoneDry = 9;
  assert.ok((await open()).tiers[4][0].stone);
  delete s.under.stoneDry;
  s.under.opened = [0,0,0,0,10];
  assert.ok((await open()).tiers[4][0].stone);
  ns.Game.regionDone = () => false;
  assert.ok((await open()).tiers[4].every(x=>!x.stone));
  await assert.rejects(runOp({op:'geodes',server:true}),/服务器/);
  await assert.rejects(runOp({op:'dayPlan',server:true}),/服务器/);
});

test('planner rejects duplicate and over-budget forecast loans even when individual offers are still valid', async () => {
  const s = save(6), {w,isolated} = userscript(s);
  await w.sync([friend('a',[loan(),loan('y',6)]),friend('b')]);
  const P = isolated.PCC;
  P.now = () => now;
  const [a,b,c] = P.friends.offers(s);
  const issue = second => P.planner.planIssue({ok:true,slots:[{team:[s.mons[0],s.mons[1],a]}],
    forecast:[{team:[s.mons[2],s.mons[3],second]}]},s);
  assert.equal(issue(b),'');
  assert.ok(issue(a));
  s.fl.used = {'f:a:old':1,'f:a:old2':1};
  assert.ok(issue(b));
  assert.equal(issue(c),'');
});

test('live team evaluation reproduces recommendation for newly selected loan before fl.copies exists', () => {
  const s = save(), friends = [friend()];
  const r = solve(s,{friends});
  const ev = solver.evaluateBattleTeam(s,{...request,friends,teamUids:r.uids});
  assert.equal(ev.teamCount,3);
  assert.equal(ev.borrowedCount,1);
  for (const key of ['avgFloor','p20Floor','shardEq']) assert.equal(ev.meta[key],r.meta[key],key);
  s._pccFriends = friends;
  const fromSave = solver.evaluateBattleTeam(s,{...request,friends:true,teamUids:r.uids});
  assert.equal(fromSave.borrowedCount,1);
  assert.equal(fromSave.meta.avgFloor,r.meta.avgFloor);
});

test('only enabling friends reads simulation sidecar, and stored offers invalidate on replacement', () => {
  const s = save();
  s._pccFriends = [friend()];
  assert.equal(borrowed(solve(s,{considerFriends:false})).length,0);
  assert.equal(borrowed(solve(s,{considerFriends:true}))[0].uid,'f:a:x');
  s._pccFriends = [friend('b')];
  assert.equal(borrowed(solve(s,{friends:true}))[0].uid,'f:b:x');
});

test('many simultaneous offers cannot crowd the two required owners out of the candidate pool', () => {
  const friends = Array.from({length:95},(_,i)=>friend('a'+i));
  const r = solve(save(2),{friends});
  assert.equal(borrowed(r).length,1);
  assert.equal(r.uids.length,3);
});

test('auto-lineup fallback respects planner switch, reuses an eligible Lite loan and worker evaluates unsaved selection', async () => {
  const s = save(), {w,isolated,send} = userscript(s);
  await w.sync([friend()]);
  const auto = isolated.__PCG_AUTO_LINEUP__, P = isolated.PCC;
  const {dom} = picker(w,'🌿');
  const ctx = auto.identifyContext(dom,s);
  const preview = () => auto.solveForSession(ctx,{doc:dom});
  P.planner.setConfig({considerFriends:false});
  const off = await preview();
  assert.equal(off.ok,true,off.error);
  assert.equal(borrowed(off.solved).length,0);
  P.planner.setConfig({considerFriends:true});
  const on = await preview();
  assert.equal(borrowed(on.solved)[0]?.uid,'f:a:x');
  const ev = await send('PCG_EVALUATE_BATTLE_TEAM',{saveRaw:JSON.stringify(s),req:{...ctx,teamUids:on.uids}});
  assert.equal(ev.borrowedCount,1);
  const team = [...s.mons.slice(0,2),P.friends.offers(s)[0]];
  P.planner.current = () => ({ok:true,slots:[{bay:0,theme:'lush',team,from:1}]});
  const reused = await preview();
  assert.equal(reused.solved.source,'lite-planner');
  assert.equal(borrowed(reused.solved)[0]?.uid,'f:a:x');
});

test('batch simulation assigns three complete trios, no duplicate loan or double-loan team', () => {
  const offers = [copy('a','x',445),copy('a','y',6),copy('a','z',376)];
  const pool = [...save(6).mons,...offers,offers[0]];
  const result = sim.optimizeUndergroundBatch(pool,{assignedThemes:['lush','industrial','frozen'],fromFloor:100,runs:4});
  assert.equal(result.squads.length,3);
  assert.equal(new Set(result.squads.flatMap(r=>r.squad.map(m=>m.uid))).size,9);
  for(const r of result.squads) {
    assert.equal(r.squad.filter(m=>m.lent).length,1);
    assert.ok(r.sim.valid);
  }
});

test('Lite exactPlan enforces remaining lender budget inside search, including forecast teams', async () => {
  const s = save(9), w = browser(s);
  s.fl.used = {'f:a:old':1,'f:a:older':1};
  const offers = [copy('a','x',445),copy('a','y',6),copy('a','z',376)];
  const {ns} = sandbox(s,offers);
  Object.assign(ns,{STORY:{REGIONS:[],regionUnlocked:()=>true},DAYTIME:{indexAt:()=>0},
    FORMS:{baseOf:id=>id},Adventure:{counterParts:m=>({value:m.level})}});
  Object.assign(ns.Game,{allMons:()=>s.mons,load:noop,teamApart:()=>false,owns:()=>false,
    DEX:Object.fromEntries([...s.mons,...offers].map(m=>[m.id,{id:m.id}]))});
  Object.assign(ns.Underground,{left:()=>3,perDay:()=>8,slotsMax:()=>3,unlocked:()=>true,starts:()=>[1],
    today:()=>s.under,best:()=>0,why:()=>false,guardsOf:()=>[1],dayEnds:()=>now+3600000,
    simulate:team=>({floors:1,at:[12],loot:[[{k:'geode',t:team.some(m=>m.lent)?3:0}]]}),
    lootSum:({res})=>({money:0,shards:0,items:{},geodes:res.loot[0][0].t===3?[0,0,0,1,0]:[1,0,0,0,0]})});
  run(w,'sandbox/trip-time.js');
  run(w,'sandbox/engine-core.js');
  const lite = w.PCCEngine.createEngine({ns,env:{store:new Map(),state:{}}});
  lite.loadSave(JSON.stringify(s));
  const args = {bays:s.under.next.map((theme,bay)=>({theme,bay})),runs:2,budget:120,stableDay:false};
  const result = await lite.exactPlan({...args,considerFriends:true});
  assert.ok(result.ok,result.why);
  const rows = [...result.slots,...result.forecast];
  assert.equal(rows.length,3);
  assert.equal(rows.flatMap(row=>row.team).filter(m=>m.lent).length,1);
  const own = await lite.exactPlan({...args,considerFriends:false});
  assert.equal(own.friendCandidates,0);
});

test('GM worker rejects a cached friend snapshot belonging to another trainer', async () => {
  const s = save(), {w,send} = userscript(s);
  await w.sync([friend()]);
  s.trainer.id = 'other';
  const r = await send('PCG_SOLVE_BATTLE_TEAM',{saveRaw:JSON.stringify(s),req:{...request,friends:true}});
  assert.ok(r.ok,r.error);
  assert.equal(borrowed(r).length,0);
});

test('sandbox dayPlan handles malformed or missing offers and a regional lock', async () => {
  const s = save();
  s.under.sent=9;
  const {ns,runOp,pools} = sandbox(s,[copy('a','x',445)]);
  ns.FriendLend.hereLock = () => true;
  const plan = () => runOp({op:'dayPlan',friends:true});
  await plan();
  assert.equal(pools.at(-1).length,3);
  ns.FriendLend.hereLock = () => false;
  for (const result of [null,{},[null,{},copy('a','x',445)]]) {
    ns.FriendLend.offers = () => result;
    await plan();
    assert.equal(pools.at(-1).length,Array.isArray(result)?4:3);
  }
});

test('batch preview carries the three-loan limit over to the fourth run after offers rotate', () => {
  const pool = [...save(10).mons,...[445,6,376,149].map((id,i)=>copy('a',String(i),id))];
  const result = sim.optimizeUndergroundBatch(pool,{assignedThemes:['lush','industrial','frozen'],
    previewNextBays:[{bay:0,theme:'meteor'}],fromFloor:100,runs:4});
  const rows = [...result.squads,...result.nextWavePreview.squads];
  assert.equal(rows.length,4);
  const mons = rows.flatMap(r=>r.squad);
  assert.equal(new Set(mons.map(m=>m.uid)).size,12);
  assert.equal(mons.filter(m=>m.lent).length,3);
});

test('custom and active-slot forecasts retain friendship stats and rewards at the same seed', () => {
  const team = [...save(2).mons,{...copy('a','x',445),statMult:1.15,lootBonus:.15}];
  const opts = {fromFloor:1,runs:12,seed:77};
  const ref = sim.simulateUndergroundSquad('lush',team,12,opts);
  const custom = sim.predictUndergroundCustomSquad('lush',team,opts);
  const active = sim.evaluateActiveUndergroundSlot({bay:0,theme:'lush',from:1,start:now,end:now+60000,mons:team},opts);
  for (const result of [custom,active]) {
    assert.equal(result.avgFloor,ref.avgFloor);
    assert.equal(result.shardEq,ref.shardEq);
    assert.equal(result.loot.money,ref.loot.money);
  }
});

test('custom prediction refuses two loans gracefully and never publishes an illegal forecast', () => {
  const team = [save().mons[0],copy('a','x',445),copy('b','y',6)];
  const r = sim.predictUndergroundCustomSquad('lush',team,{runs:4});
  assert.equal(r.valid,false);
  assert.equal(r.legality.valid,false);
  assert.ok(r.legality.warnings.length);
});

test('engine-client reloads sidecar on changed, but not identical, offers without a save write', async () => {
  const s = save(), {w,isolated} = userscript(s);
  const loads = [], client = isolated.PCC.engine;
  client.ensure = async () => {};
  client.info = {};
  client.call = async (cmd,args) => { if (cmd==='load') loads.push(JSON.parse(args.save)._pccFriends); };
  await client.sync();
  await w.sync([friend()]);
  await Promise.all([client.sync(),client.sync()]);
  await w.sync([friend()]);
  await client.sync();
  await w.sync([friend('a',[loan('new')])]);
  await client.sync();
  await w.sync([]);
  await client.sync();
  assert.deepEqual(loads.map(rows=>rows[0]?.lend[0].u), [undefined,'x','new',undefined]);
});

test('GM worker uses stored UG switch for a preview request with no explicit friend option', async () => {
  const s = save(), {w,send} = userscript(s);
  await w.sync([friend()]);
  for (const useFriends of [false,true,false]) {
    const res = await send('PCG_UG_PLAN_CONFIG',{patch:{useFriends}});
    assert.equal(res.plan.useFriends,useFriends);
    const r = await send('PCG_SOLVE_BATTLE_TEAM',{saveRaw:JSON.stringify(s),req:request});
    assert.equal(borrowed(r).length,Number(useFriends));
  }
});

test('v0.6.41 world boss keeps each plate, Elite I–V and Chroma in solve and evaluation', () => {
  const s = save(1);
  const labels = ['世界首领捕获','精英 I','精英 II','精英 III','精英 IV','精英 V','★ 异色捕获'];
  for (const bossId of [493, ...Array.from({length:18}, (_,i) => 49300+i), 999]) {
    const rawTier = bossId === 493 ? 0 : bossId % 7;
    const req = {mode:'wb_capture', bossId, tier:0, rawTier, now};
    const result = solve(s, req);
    assert.equal(result.meta.elite, rawTier > 0);
    assert.equal(result.meta.tierLabel, labels[rawTier]);
    const ev = solver.evaluateBattleTeam(JSON.stringify(s), {...req, teamUids:result.uids});
    assert.equal(ev.ok,true,ev.error);
    for (const {meta} of [result, ev]) {
      assert.equal(meta.bossId,bossId === 999 ? 493 : bossId);
      assert.equal(meta.tier,rawTier);
      assert.equal(meta.catchRatePct,rawTier === 0 || rawTier === 6 ? 1 : undefined);
    }
    assert.equal(ev.headline.includes('捕获率'),rawTier === 0 || rawTier === 6);
  }
});

test('v0.6.41 previews, validation and evaluation ban all Arceus without excludeUids', () => {
  const s = save(1);
  const gods = [493,...Array.from({length:18},(_,i)=>49300+i)].map(id => ({uid:'a'+id,id,rank:5,level:100}));
  s.mons.push(...gods);
  for (const opts of [{mode:'wb_shield'}, {mode:'wb_capture',tier:0}, {mode:'wb_capture',tier:5},
                      {mode:'wb_capture',tier:6}, {mode:'legend',bossId:144,disallowArceus:true}]) {
    const req = {bossId:493, ...opts, now};
    assert.deepEqual(plain(solve(s,req).uids), ['m1']);
    assert.deepEqual(plain(solver.validateTeamLegality(s.mons,opts)).map(x=>x.id), [1]);
    assert.equal(solver.evaluateBattleTeam(JSON.stringify(s), {...req,teamUids:['a49317']}).ok,false);
  }
  const only = JSON.stringify({...s,mons:gods});
  const req = {mode:'legend',bossId:144,now};
  assert.equal(solver.solveBattleTeam(only,req).ok,true);
  assert.equal(solver.solveBattleTeam(only,{...req,disallowArceus:true}).ok,false);
});

test('v0.6.41 godRest checks the box and active bays, excluding pension residents', () => {
  const s=save(), god={id:49301,uid:'a'}, target={id:493};
  const ug=content(s).PCC.underground;
  s.pension={mons:[{mon:god}]};
  s.under.used={a:true};
  assert.equal(ug.godRest(s,target,now),null);
  s.mons.push(god);
  assert.equal(ug.godRest(s,target,now),'day');
  s.mons.pop();
  s.under.used={};
  s.under.slots=[{mons:[god]}];
  assert.equal(ug.godRest(s,target,now),'out');
  assert.equal(ug.godRest(s,{id:49300},now),'out');
  assert.equal(ug.godRest(s,{id:49300.5},now),null);
  assert.equal(ug.godRest(s,{...target,shiny:true},now),null);
});

test('v0.6.41 world capture detects DOM, active zone, current edition and second phase', () => {
  const w=browser(), s=save(), doc=element();
  run(w,'companion/auto-lineup.js');
  const auto=w.__PCG_AUTO_LINEUP__;
  s.mons.push({id:493,uid:'a'}, {id:49317,uid:'b'}, {id:49300,uid:'alias'});
  let tier;
  doc.querySelector=sel => sel.includes('[data-wbz-elite]') && tier ? {dataset:{wbzElite:tier}} :
    sel==='.wb-capv' ? {querySelectorAll:()=>[{dataset:{id:'49317'}}]} : null;
  const detail=()=>auto.identifyDetailPanelContext({dataset:{wbzTeam:''}},doc,s);
  for (tier=1;tier<=6;tier++) assert.equal(detail().tier,tier);
  tier=null;
  assert.equal(detail().bossId,49317);
  assert.equal(detail().disallowArceus,true);
  assert.deepEqual(plain(detail().excludeUids),['a','b','alias']);
  s.wb={ed:3};
  s.elite={493:{ed:2,t:5,cx:{won:1}}};
  assert.equal(detail().tier,0);
  s.wb.s2={ed:2};
  assert.equal(detail().tier,0);
  s.wb.s2={ed:3};
  assert.equal(detail().tier,1);
  for (const [state,expected] of [[{t:3},4],[{t:5,r:{t:2}},3],[{t:5},6],[{t:5,cx:{uid:'done',ed:3}},0],
                                [{cx:{tries:1}},6],[{cxf:{49317:{won:1}}},6]]) {
    s.elite[493]={ed:3,...state};
    assert.equal(detail().tier,expected,JSON.stringify(state));
  }
  delete s.wb.s2;
  s.elite[493]={mc:{tries:2}};
  assert.equal(detail().tier,0);
  s.adv.zone={id:493,elite:4};
  assert.equal(detail().tier,4);
  s.adv.zone.chroma=true;
  assert.equal(detail().tier,6);
  s.adv.zone={id:49300,elite:5};
  assert.equal(detail().tier,5);
  s.adv.zone={id:493};
  s.elite[493]={t:5};
  assert.equal(detail().tier,0);
});

test('v0.6.41 shield uses the current phase ledger and explicit type in picker, solve, cache and evaluation', () => {
  const s=save(2), w=browser(s), {dom}=picker(w,'');
  run(w,'companion/auto-lineup.js');
  dom.querySelector('#evt-pick-head').querySelector=sel=>sel==='.evt-leg.wb-leg' ? {} : null;
  const auto=w.__PCG_AUTO_LINEUP__;
  s.wb={ed:3,n:3,used:{m4:1},s2:{ed:3,n:1,used:{m1:1},type:'grass',boost:1.2}};
  for (const ctx of [auto.identifyContext(dom,s),auto.identifyDetailPanelContext({dataset:{wbPick:''}},dom,s)]) {
    assert.equal(ctx.two,true);
    assert.equal(ctx.attacksLeft,2);
    assert.equal(ctx.bossType,'grass');
    assert.equal(ctx.boost,1.2);
  }
  const req={mode:'wb_shield',now};
  const expected=type=>engine.POKECATCH_RAID_MODEL.shieldAttack([s.mons[1]],1.2,type).damage;
  const res=solve(s,req);
  assert.deepEqual(plain(res.uids),['m4']);
  assert.equal(res.meta.doneToday,1);
  assert.equal(res.meta.damage,expected('grass'));
  assert.equal(solver.evaluateBattleTeam(s,{...req,teamUids:res.uids}).damage,expected('grass'));
  assert.equal(solve(s,{...req,bossType:'fire'}).meta.damage,expected('fire'));
  assert.ok(expected('grass')>expected(null));
  delete s.wb.s2.type;
  assert.equal(solve(s,req).meta.damage,expected(null));
  s.wb.s2.n=3;
  assert.equal(solver.solveBattleTeam(s,req).ok,false);
  s.wb.s2.ed=2;
  s.wb.n=0;
  const first=solve(s,req);
  assert.equal(first.meta.two,false);
  assert.deepEqual(plain(first.uids),['m1']);
  s.wb.wbDay='2020-01-01';
  assert.equal(solve(s,req).meta.wbStaleReset,true);
  s.wb={ed:1,fight:{first:Date.parse('2026-12-27T17:00Z')},s2:{ed:'1',day:0,n:3,type:'grass'}};
  const reset=solve(s,req);
  assert.equal(reset.meta.two,true);
  assert.equal(reset.meta.wbStaleReset,true);
  assert.equal(reset.meta.bossType,null);
  assert.equal(reset.meta.doneToday,0);
  s.wb={ed:1,two:true,bossType:'grass'};
  assert.equal(solve(s,req).meta.bossType,'grass');
  s.wb.two=false;
  assert.equal(solve(s,req).meta.bossType,null);
});

test('v0.6.41 UG solver applies same-colour godRest across forms, daily rollover and projected bays', () => {
  const s=save(2);
  const god={id:493,uid:'g',rank:5,level:100}, plate={id:49301,uid:'p',rank:5,level:100};
  s.mons.push(god,plate);
  s.under.used.g=1;
  assert.equal(solver.solveBattleTeam(s,request).ok,false);
  assert.ok(solve(s,{now:Date.parse(day+'T23:00Z')}).uids.some(uid=>uid==='p'||uid==='g'));
  s.under.used=['elsewhere'];
  assert.ok(solve(s).uids.some(uid=>uid==='g'||uid==='p'));
  s.under.used=['g'];
  assert.equal(solver.solveBattleTeam(s,request).ok,false);
  s.mons.pop();
  s.under.used={};
  s.under.slots=[{bay:1,mons:[plate]}];
  assert.equal(solver.solveBattleTeam(s,request).ok,false);
  plate.shiny=true;
  assert.ok(solve(s).uids.includes('g'));
  const batch=save(4);
  batch.mons.push(god,{...plate,shiny:false});
  const rows=solver.solveUndergroundBays(batch,{...request,bays:['lush','frozen']});
  assert.equal(rows[0].ok,true);
  assert.equal(rows[1].ok,false,'a second normal Arceus would be required to form another trio');
  assert.deepEqual(batch.under.used,{});
});

test('v0.6.41 solver and live evaluation keep the owned Arceus stat bonus and invalidate on support rank changes', () => {
  const s=save(2), samples=[];
  s.mons.push({id:493,uid:'g',rank:5,level:100});
  s.pension={mons:[{mon:{id:49303,uid:'p',rank:4}}]};
  const ctx=vm.createContext({...engine,POKECATCH_SIM_ENGINE:{...sim,simulateUndergroundSquad(theme,squad,...rest){
    samples.push(squad.find(m=>m.uid==='g')?.godStat);
    return sim.simulateUndergroundSquad(theme,squad,...rest);
  }}});
  run(ctx,'companion/bg-team-solver.js');
  for (const rank of [4,5]) {
    s.pension.mons[0].mon.rank=rank;
    const r=ctx.PcgTeamSolver.solveBattleTeam(JSON.stringify(s),request);
    assert.ok(r.ok,r.error);
    assert.equal(samples.at(-1),rank===4 ? .01 : .02);
    samples.length=0;
    const ev=ctx.PcgTeamSolver.evaluateBattleTeam(s,{...request,teamUids:r.uids});
    assert.equal(samples.at(-1),rank===4 ? .01 : .02);
    assert.equal(ev.meta.avgFloor,r.meta.avgFloor);
    samples.length=0;
  }
});

test('raid cache distinguishes automatic boss weather from explicit clear skies', () => {
  const req={mode:'shiny_raid',bossId:1,now}, s=save();
  assert.equal(solve(s,req).meta.weather,'sun');
  assert.equal(solve(s,{...req,weather:null}).meta.weather,null);
});

test('v0.6.41 Mega selection discards stale click tier and prefers the active boss', () => {
  const w=browser(), s=save(), {dom}=picker(w,'');
  vm.runInContext(read('companion/auto-lineup.js').replace('  boot();',
    '  root.capture = onDocumentClickCapture; root.clickState = () => lastClick;'),w);
  const click = id => w.capture({target:{closest:sel=>sel==='[data-mr-see]' ? {dataset:{mrSee:id}} : null}});
  click('71501');
  click('71502');
  assert.equal(w.clickState().mrTeam,'71502');
  assert.equal(w.clickState().mrTier,null);
  const query=dom.querySelector;
  query('#evt-pick-head').querySelector=()=>null;
  let active='73841', button='71501';
  dom.querySelector=sel=>sel==='.screen.active' ? {id:'screen-raid'} :
    sel==='#raid-root .rh-pn[data-pn]' ? {dataset:{pn:'mega'}} :
    sel.includes('aria-selected') && active ? {dataset:{mrSee:active}} :
    sel==='#mega-root [data-mr-team]' && button ? {dataset:{mrTeam:button,mrTier:'5'}} : query(sel);
  const identify=()=>w.__PCG_AUTO_LINEUP__.identifyContext(dom,s);
  assert.equal(identify().bossId,73841);
  assert.equal(identify().tier,1);
  active=null;
  assert.equal(identify().bossId,71501);
  button=null;
  assert.equal(identify().bossId,71502);
});

test('v0.6.41 offline boss detection caches only identical save strings and ignores the add-on version', () => {
  const w=browser();
  let count=0;
  w.PCC={app:{version:'2.2.7'}};
  w.QOL={parseSaveJson(raw){count++;return JSON.parse(raw);}};
  const src=read('companion/qol/qol-offline-reroll.js');
  vm.runInContext('const root=globalThis;'+src.slice(src.indexOf('  function parseVersionTuple'),src.indexOf('  async function continueAndReload')),w);
  const raw=JSON.stringify({adv:{zone:{id:493}}});
  const check=w.isDeterministicBossCatch;
  assert.equal(check(raw),false);
  assert.equal(check(raw),false);
  assert.equal(count,1);
  w.PCC.data={build:{version:'0.6.41'}};
  assert.equal(check(raw),true);
  assert.equal(check('{"adv":{}}'),false);
  assert.equal(count,2);
  assert.equal(check(null,{bossN:0}),true);
  assert.equal(check({adv:{zone:{}},bossN:0}),true);
});

function nurseryFixture() {
  const w=content();
  w.localStorage.removeItem('pokecatch-cloud-user');
  w.PCC.data.solo=true;
  run(w,'src/nursery.js');
  return w;
}

test('v0.6.41 nursery levels, legacy points, support rank lift and berry feeding', () => {
  const w=nurseryFixture(), N=w.PCC.nursery;
  const levels=[0,60,800,2500,6000,13000,25000,44000];
  const caps=[[1,1,1],[2,1,1],[2,2,1],[2,2,2],[3,2,2],[3,3,2],[4,3,2],[4,4,2]];
  for (const [i,pts] of levels.entries()) {
    const a=N.analyze({pension:{pts}},now);
    assert.deepEqual([a.penLevel.lv,a.penLevel.from,a.penLevel.next],[i+1,pts,levels[i+1]??null]);
    assert.deepEqual([a.slotsOpen,a.capacity,a.supportOpen],caps[i]);
  }
  assert.equal(N.analyze({stats:{hatched:5}},now).penLevel.lv,4);
  assert.equal(N.analyze({pension:{open:{eggs:4}}},now).penLevel.lv,8);
  const ditto={id:132,uid:'d',shiny:true};
  assert.equal(N.analyze({pension:{mons:[{mon:ditto}]}},now).hasDitto,false);
  for (const [rank,mult] of [1.05,1.08,1.1,1.15,1.2,1.25,1.30].entries()) {
    const mons=[{sup:1,mon:{...ditto,rank:Math.min(rank,5)}}];
    if (rank===6) mons.push({sup:1,mon:{id:494,uid:'victini'}});
    const a=N.analyze({pension:{mons},items:{'belue-berry':1}},now);
    assert.equal(a.dittoShinyMult,mult);
    assert.equal(N.plan(a,{shiny:true}).act,'shiny');
  }
});

test('v0.6.41 SHINY_LOCK respects fixed shinies, so, stored sd and twin outcomes', () => {
  const w=nurseryFixture(), N=w.PCC.nursery, s=save();
  assert.deepEqual(plain(w.PCC.data.pension.shinyLock),[490]);
  assert.deepEqual(plain(w.PCC.data.pension.oneOnly),[17201]);
  w.PCC.rng.roll=()=>0.0024;
  for (const [egg,expected] of [[{id:490,so:1},false],[{id:490,so:0,shiny:true},true],
    [{id:25,so:0,shiny:true},false],[{id:25,k:1},false],[{id:25,k:1,sd:1.3},true],
    [{id:25,so:0,two:{so:1}},true]]) assert.equal(N.eggShiny(s,egg),expected);
});

test('v0.6.41 nursery queue and species count twin events and respect ONE_ONLY past the embedded preview', () => {
  const w=nurseryFixture(), N=w.PCC.nursery;
  const make = id => ({...save(),travel:{to:['johto']},pension:{laid:10,bx:2,mons:[{mon:{id,uid:'parent'}},
    {sup:1,lay:1,mon:{id:132,uid:'d'}},{sup:1,mon:{id:113,uid:'h',rank:5}}]}});
  const s=make(1);
  w.PCC.rng.roll=(_,mode,k,sub)=>mode==='two' ? 0 : sub ? 0.5 : k===12 ? 0 : 0.8;
  const a=N.analyze(s,now), fc=N.forecast(a,3,3);
  assert.equal(fc.rows[0].twin.covered,true);
  assert.equal(fc.rows[1].covered,false);
  assert.deepEqual(plain(fc.rows.map(row=>row.k)),[10,12,14]);
  assert.deepEqual(plain(N.shinyQueue(s).rows.map(row=>row.k)),Array.from({length:12},(_,i)=>10+2*i));
  const by=N.bySpecies(s,a,5);
  assert.equal(by.first.plain,2);
  assert.equal(by.list.find(x=>x.egg===1).now,2);
  w.PCC.rng.roll=(_,mode,k,sub)=>mode==='two'||sub===2 ? 0 : k===23 && !sub ? 0 : 0.5;
  const pikachu=make(25), state=N.analyze(pikachu,now);
  assert.equal(state.row(10).eggId,17201);
  assert.equal(state.row(10).twin,null);
  assert.equal(N.shinyQueue(pikachu).rows[1].k,11);
  const src=read('companion/qol/qol-embed-nursery.js');
  vm.runInContext('const root=globalThis,FORECAST_COUNT=12,FORECAST_SCAN=20; let forecastCache={};'+
    src.slice(src.indexOf('  function getForecastData'),src.indexOf('  function classifyFutureRow')),w);
  assert.deepEqual(plain(w.getForecastData(pikachu,state).normalNextNoBerry),{n:14,k:23});
});

test('v0.6.41 pairing slot coexists with Shiny Ditto without occupying a support or guest slot', () => {
  const w=nurseryFixture(), P=w.PCC;
  run(w,'src/rotation.js');
  P.ui={actions:{},sprite:()=>''};
  run(w,'src/views.js');
  const guest={mon:{id:1,uid:'parent'}};
  const lay={sup:1,lay:1,mon:{id:132,uid:'pair',shiny:false}};
  const shiny={sup:1,mon:{id:132,uid:'shiny',shiny:true,rank:5}};
  const lift={sup:1,mon:{id:494,uid:'lift'}};
  const withMembers=(...mons)=>({...save(),pension:{mons:[guest,...mons]}});
  const analyze=(...mons)=>P.nursery.analyze(withMembers(...mons),now);
  const normal=analyze(lay);
  assert.equal(normal.layDitto.mon,lay.mon);
  assert.deepEqual([normal.breeding,normal.dittoShinyMult,normal.supports.length,normal.supportOpen],[true,1,0,1]);
  const alone=analyze(shiny);
  assert.deepEqual([alone.breeding,alone.layDitto,alone.dittoShinyMult,alone.supports.length],[true,null,1.25,1]);
  assert.equal(analyze({...lay,lay:0}).dittoShinyMult,1);
  for(const both of [analyze(lay,shiny),analyze(shiny,lay)]){
    assert.equal(both.layDitto.eggMaker,true);
    assert.equal(both.supports[0].eggMaker,false);
    assert.deepEqual([both.supports.length,both.supportOpen,both.residents.length],[1,1,1]);
    assert.deepEqual([both.breeding,both.dittoShinyMult,both.row(0).sd],[true,1.25,1.25]);
  }
  const s=withMembers(lay,shiny,lift), a=P.nursery.analyze(s,now);
  assert.deepEqual([a.supports.length,a.supportOpen,a.dittoShinyMult],[2,2,1.3]);
  assert.deepEqual(plain(P.rotation.supports(s)),[shiny.mon,lift.mon]);
  assert.deepEqual(plain(P.rotation.guests(s)),[guest.mon]);
  assert.deepEqual(plain(P.rotation.residents(s)),[guest.mon,lay.mon,shiny.mon,lift.mon]);
  assert.equal(P.rotation.combine(s).get('pair'),lay.mon);
  P.app={save:s}; P.store={settings:{}};
  assert.match(P.views.nursery(),/支援<\/span> <small>2\/2<\/small>.*配对专位.*闪率 ×1\.3/);
});

test('v0.6.41 nursery support effects ignore Mega base species and use current fallback tables', () => {
  const w=nurseryFixture(), P=w.PCC;
  const analyze=(...ids)=>P.nursery.analyze({pension:{mons:ids.map((id,i)=>({sup:1,mon:{uid:i,id,rank:1,shiny:true}}))}},now);
  const baseOf=P.dex.baseOf;
  // Kangaskhan has a real Mega. Simulate Mega aliases for the other effects too.
  assert.equal(baseOf(71151),115);
  P.dex.baseOf=id=>({71131:113,74941:494,71321:132}[id]??baseOf(id));
  for(const fallback of [false,true]){
    if(fallback) delete P.data.pension.supports;
    const base=analyze(113,115);
    assert.deepEqual([base.twinRate,base.hatchLevel],[12,20]);
    const megas=analyze(71131,71151);
    assert.deepEqual([megas.twinRate,megas.hatchLevel],[0,0]);
    assert.equal(analyze(71321).hasDitto,false);
    const noLift=analyze(132,74941);
    assert.deepEqual([noLift.dittoShinyMult,noLift.supports[0].lifted],[1.08,false]);
    assert.equal(analyze(132,494).dittoShinyMult,1.1);
    assert.equal(analyze(113,494).twinRate,14);
    assert.equal(analyze(115,494).hatchLevel,30);
  }
});

test('v0.6.41 nursery bySpecies excludes Dittos occupying dedicated lay and support slots', () => {
  const w = nurseryFixture(), P = w.PCC;
  const baseSave = {
    ...save(),
    mons: [{ uid: 'p1', id: 25, shiny: false }],
    pension: {
      laid: 0,
      mons: [
        { sup: 1, lay: 1, candy: 0, mon: { uid: 'd1', id: 132, shiny: false } },
        { sup: 1, candy: 0, mon: { uid: 'd2', id: 132, shiny: true, rank: 5 } },
      ],
      eggs: [],
    },
    items: {},
  };
  const a1 = P.nursery.analyze(baseSave, now);
  const bothLocked = P.nursery.bySpecies(baseSave, a1, 5);
  assert.equal(bothLocked.list.some(g => g.egg === 132), false);
  assert.equal(bothLocked.list.some(g => g.egg === 172 || g.egg === 25), true);

  const withExtraDitto = {
    ...baseSave,
    mons: [...baseSave.mons, { uid: 'd3', id: 132, shiny: false }],
  };
  const a2 = P.nursery.analyze(withExtraDitto, now);
  const extra = P.nursery.bySpecies(withExtraDitto, a2, 5);
  const dittoGroup = extra.list.find(g => g.egg === 132);
  assert.ok(dittoGroup);
  assert.equal(dittoGroup.shinyParent, false);
});

test('v0.6.41 sandbox egg tiers scan by laying event and preserve fixed locked outcomes', () => {
  const src=read('sandbox/battle-port-adapter.js');
  const Game={S:{pension:{laid:10,mons:[{mon:{id:1}}],eggs:[{id:490,shiny:true,so:0},{id:25,shiny:true,so:0}]}},
    sandbox:(_,fn)=>fn(),canLay:()=>true,penSupports:()=>[{mon:{id:113}}],supportKey:()=>'hatch',twinRate:()=>25,
    fixedRoll(mode,k,slot) {
      if (mode==='two') return 0;
      return slot ? 0 : ({10:0.8,11:0.8,12:0.001,14:0.003,16:0.02,18:0.09}[k]??0.8);
    }};
  const ctx={NS:{Game,CONFIG:{PENSION:{SHINY_LOCK:[490],ONE_ONLY:[17201]}}},serverRolls:()=>false,gameNow:()=>now};
  vm.runInNewContext(src.slice(src.indexOf('const EGG_SEARCH'),src.indexOf('function towerEggPool'))
    .replace('const EGG_SEARCH = 30000;', 'const EGG_SEARCH = 5;'),ctx);
  const view=ctx.eggView();
  assert.deepEqual(plain(view.incubator.map(e=>e.shiny)),[true,false]);
  assert.equal(view.nextEgg.two.k,11);
  assert.equal(view.later[0].k,12);
  assert.deepEqual(plain(view.tiers),[12,14,16,18]);
  Game.S.pension.mons[0].mon.id=17201;
  assert.equal(ctx.eggView().later[0].k,11);
});

test('v0.6.41 actual sidebar requests apply the Elite legend cap and change the battle', () => {
  const w=browser(), s=save(0);
  vm.runInContext(read('companion/sidepanel.js').replace('global.PcgSidePanel = Object.freeze({',
    'global.PcgSidePanel = Object.freeze({buildLineupPreviewRequest,'), w);
  s.mons=[150,483,248,445,149,376,94,130,49317].map(id=>({id,uid:'m'+id,level:100,rank:5,shiny:true,reg:'kanto'}));
  const preview=sub=>{
    const {req}=w.PcgSidePanel.buildLineupPreviewRequest({lineupPreviewWbMode:sub},'wb');
    assert.equal(req.disallowArceus,true);
    assert.equal(req.excludeUids,undefined);
    const result=solve(s,req);
    assert.ok(!result.uids.includes('m49317'));
    assert.ok(result.slots.every(x=>x.id!==49317));
    return result;
  };
  preview('wb_shield');
  const normal=preview('wb_capture'), elite=preview('wb_elite_1'), shiny=preview('wb_elite_6');
  const legends=r=>r.slots.filter(x=>sim.monInfo(x.id).l).length;
  assert.equal(legends(normal),2);
  assert.equal(legends(elite),1);
  assert.equal(legends(shiny),1);
  assert.ok(normal.meta.winRate>elite.meta.winRate);
  assert.ok(elite.meta.winRate>shiny.meta.winRate);
  assert.match(normal.summary,/1% 捕获率/);
  assert.doesNotMatch(elite.summary,/捕获率/);
});

test('v0.6.41 auto-lineup filters Arceus from stale responses including shield waves', async () => {
  const s=save(1);
  s.mons.push({id:49317,uid:'god'});
  const w=browser(s);
  let sent;
  w.chrome={runtime:{id:'test',sendMessage({req},cb){
    sent=req;
    const team={uids:['god','m1','other'],slots:[{uid:'god',id:49317},{uid:'m1',id:1},{uid:'other',id:493}]};
    cb({ok:true,mode:req.mode,...team,meta:req.mode==='wb_shield'?{waves:[team]}:{}});
  }}};
  vm.runInContext(read('companion/auto-lineup.js').replace('  boot();','  root.requestTeam = requestBattleSolution;'),w);
  for (const mode of ['wb_capture','wb_shield']) {
    const result=await w.requestTeam({mode,excludeUids:['busy']});
    assert.equal(sent.disallowArceus,true);
    assert.deepEqual(plain(sent.excludeUids),['busy','god']);
    for (const team of [result,...(result.meta.waves||[])]) {
      assert.deepEqual(plain(team.uids),['m1']);
      assert.deepEqual(plain(team.slots.map(x=>x.id)),[1]);
    }
  }
});
