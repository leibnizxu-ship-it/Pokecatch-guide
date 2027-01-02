const test = require("node:test");
const assert = require("node:assert/strict");
const model = global.POKECATCH_MODEL = require("../model-data.js");
const engine = require("../sim-engine.js");
require("../guide-models.js");
const guide = global.GuideModels;
global.window = global;
require("../dex-data.js");
const regions = global.POKECATCH_DEX_DATA.regions;

test("client snapshot covers all six generations, forms, status and multi-hit metadata", () => {
  assert.equal(model.build,"fee7176d66");
  assert.equal(model.version,"0.6.422");
  assert.equal(model.date,"2027-01-02");
  assert.match(model.source,/\/bundle\/app\.6dc1e3bcd9\.js$/);
  assert.ok(model.sha256.startsWith("6dc1e3bcd9"));
  assert.equal(model.CANDY_RUN.SB_DAY,Infinity);
  assert.equal(model.CANDY_RUN.SB_SLOW,30);
  assert.equal(model.CANDY_RUN.SB_SLOW_EVERY,20);
  assert.deepEqual(model.CANDY_RUN.CURVE,[[1,80],[56,100]]);
  assert.equal(model.TOWER.BOSS_LEVEL,3);
  assert.deepEqual(model.PENSION.SHINY_LOCK,[490]);
  assert.deepEqual(model.ELITE,{OVER:0.1,FREEZE_MS:900000,LEGENDS:1,HURT:{1:44,2:48,3:52,4:56,5:60},RESIST:{1:0.92,2:0.84,3:0.76,4:0.68,5:0.6},BASE:{hp:2.7,power:1},CHROMA:{ON:true,CATCH:0.01,STAT:0.15}});
  assert.equal(model.MEGA_CHAPTER.POWER,0.6);
  assert.deepEqual(model.MEGA_CHAPTER.PITY,{FROM:30,STEP:0.005,SHINY_FROM:10,SHINY_STEP:0.01});
  assert.deepEqual(model.UNDERGROUND.WALL_DEEP,{FROM:250,MS:5000});
  assert.equal(model.UNDERGROUND.FLOOR_EXTRA,0.83);
  assert.equal(model.UNDERGROUND.DEEP_FROM,200);
  assert.equal(model.UNDERGROUND.DEEP_OVER,0.002);
  assert.equal(model.UNDERGROUND.DEEP2_FROM,250);
  assert.equal(model.UNDERGROUND.DEEP2_OVER,0.003);
  assert.equal(model.UNDERGROUND.THEMES.length,12);
  for (const key of ["lush","industrial","frozen","ossuary","hideout","meteor"]) {
    assert.ok(model.UNDERGROUND.THEMES.some(t => t.key === key), `Missing v0.6.35 underground theme: ${key}`);
  }
  assert.deepEqual(model.UNDERGROUND.MEGA_STONES,{KEYS:["aerodactylite","steelixite","sablenite"],RATE:0.1,PITY:{FROM:10,STEP:0.025}});
  assert.deepEqual(model.evolves[706],[705,50]);
  assert.equal(model.evoConds[687].flip,true);
  assert.equal(model.mega.length,50);
  assert.equal(model.mega.filter(id=>engine.monInfo(id).l).length,8);
  assert.equal(model.megaStats["73031"].b[1],147);
  assert.equal(model.megaStats["73081"].b[1],140);
  assert.deepEqual(model.effects["dark-void"],["sleep",60]);
  assert.equal(model.moveNames["hyperspace-fury"],"异次元猛攻");
  for(let id=1;id<=721;id++) assert.ok(engine.hasMon(id));
  assert.deepEqual(engine.getMove("toxic").st,["poison",75]);
  assert.equal(engine.getMove("pin-missile").bp,25);
  assert.equal(engine.getMove("explosion").bl,true);
});

test("same-species copies remain separate and non-Mega forms count toward species", () => {
  const mons = [{id:25,uid:"a",level:100,rank:1},{id:25,uid:"b",level:5,rank:5,shiny:true,taste:{h:"spa"}}];
  const save = guide.collection({mons,dex:{72001:{},70061:{shiny:1}}},regions);
  assert.equal(save.ownedById.get(25).best.uid,"a");
  assert.equal(save.ownedById.get(25).bestTaste,null);
  assert.equal(save.mons[1].shinyBonus,0);
  assert.equal(save.shinyProgress.kanto.n,1);
  assert.ok(save.dexOwnedSet.has(720));
  assert.ok(!save.dexOwnedSet.has(6));
  const all = Object.fromEntries(Array.from({length:721},(_,i)=>[i+1,{shiny:1}]));
  assert.equal(guide.collection({mons,dex:all},regions).mons[1].shinyBonus,.2);
});

test("ordinary single-hit damage uses floor operations and exponential level scaling", () => {
  const args={atkBase:134,atkLv:99,hpBase:100,rank:1,shinyBonus:.02,taste:1.2,power:85,defLv:100,defBase:70,isStab:true,eff:2};
  assert.deepEqual(guide.damage(args),{calcHp:984,effAtkStat:380,defStat:145,lvDiffMult:1/1.06,minDmg:450,maxDmg:530,critMin:675,critMax:795});
  assert.equal(guide.damage({...args,eff:0}).maxDmg,0);
});

test("Paris day seed, Candy Factory camps and rank thresholds", () => {
  assert.deepEqual(guide.candyFloor("2026-12-12","water",49,721),[321,260,211,73,211,594]);
  assert.deepEqual(guide.candyFloor("2026-12-12","water",50,721),[]);
  assert.equal(guide.candyStats(61).rank,1);
  assert.deepEqual(guide.candyStats(81),{level:100,rank:5,statMult:1.04});
  for (const cap of [386,493,649,721]) for(const type of ["fairy","dragon","normal","ice"]) {
    const ids=guide.candyFloor("2026-12-13",type,49,cap);
    assert.equal(ids.length,6);
    assert.ok(ids.every(id=>engine.monInfo(id).t.includes(type) && !model.legend.includes(id)));
  }
});

test("raid pity, battle tower, shield and normal boss aura", () => {
  assert.match(guide.forecast('raid',150)[0],/100%/);
  assert.doesNotMatch(guide.forecast('raid',149)[0],/100%/);
  assert.match(guide.forecast('world',1300)[0],/78,000/);
  assert.match(guide.forecast('tower',80)[0],/阶数池 7/);
  const boss = (tier, rank) => engine.simulateBossSquad(144,tier,[{id:6,level:100,rank}],2).bossHp;
  assert.ok(boss(0,1)>boss(0,0));
  assert.equal(boss(1,1),boss(1,0));
});

test("all underground themes and league regions accept a squad", () => {
  const squad=[149,248,289].map(id=>({id,level:100,rank:2}));
  for(const key of Object.keys(engine.LEAGUES)) assert.ok(engine.simulateLeagueSquad(key,1,squad,1).valid);
  for(const theme of ["flooded","volcanic","crystal","shadowy","ancient","tunnels"]) {
    const result=engine.simulateUndergroundSquad(theme,squad,1,{fromFloor:25});
    assert.ok(result.valid && Number.isFinite(result.shardEq));
  }
});

test("compressed v2 saves restore individual and dex fields", () => {
  const packed = {fmt:2, mz:{r:["kalos"], m:[["uid1",650,100,0,0,null,null,{shiny:true,rank:3}]],dx:1},dex:{650:[1,0,1,1]}};
  const save = guide.unpack(packed);
  assert.equal(save.mons[0].reg,"kalos");
  assert.equal(save.mons[0].rank,3);
  assert.equal(save.mons[0].shiny,true);
  assert.equal(guide.collection(save,regions).shinyProgress.kalos.n,1);
});

test("current rarity, mixed type inventory and Supreme restrictions", () => {
  assert.equal(Object.keys(model.tiers).length,771);
  assert.equal(Object.values(model.tiers).filter(t=>t===4).length,9);
  assert.equal(model.tiers[493],4);
  for (const id of [65,94,130,181,208,229,306,125,466,124,226]) assert.equal(model.tiers[id],2);
  for (const id of [302,303]) assert.equal(model.tiers[id],1);
  const cost = guide.budget(130,2,5,{"water:2":4,"flying:2":6,"fire:2":2,"water:1":3});
  assert.deepEqual([cost.need,cost.have,cost.missing,cost.price],[12,10,2,680]);
  assert.equal(guide.budget(71501,0,5).price,null);
});

test("ordinary encounter rates never substitute for special catches", () => {
  assert.equal(guide.capture(1),45*.6/255);
  assert.equal(guide.capture(1,"golden-razz-berry"),45*.6/255*1.5);
  assert.equal(guide.capture(144),null);
  assert.equal(guide.acquisition(656, String).weather,"雨天");
  assert.equal(guide.acquisition(651,String).from,650);
});

test("all Mega and Primal candidates have form-specific stats, attacks and names", () => {
  const roster = guide.megaRoster();
  assert.deepEqual(roster.map(m => m.id), model.mega);
  assert.equal(roster.filter(m => m.tier === "传说").length, 8);
  for (const mon of roster) {
    assert.equal(mon.base.length, 6);
    assert.ok(mon.base.every(v => v > 0));
    assert.ok(mon.moves.length > 0);
    for (const [type,stat,power,name,key] of mon.moves) {
      assert.ok(type && ["atk","spa"].includes(stat) && power > 0);
      assert.notEqual(name,key);
      assert.ok(!model.blocked.includes(key));
    }
  }
});

test("Charizard, Mega X and Mega Y use distinct battle stats and typings", () => {
  const stats = [6,70061,70062].map(id => engine.computeStats({id,level:100}));
  assert.deepEqual(stats.map(m => m.atk),[173,265,213]);
  assert.deepEqual(stats.map(m => m.spa),[223,265,323]);
  assert.deepEqual(engine.monInfo(70061).t,["fire","dragon"]);
  assert.deepEqual(engine.monInfo(70062).t,["fire","flying"]);
  const save = guide.collection({mons:[6,70061,70062].map(id=>({id,uid:String(id),rank:2,level:95}))},regions);
  assert.equal(save.ownedById.size,3);
  assert.equal(engine.computeStats(save.ownedById.get(70062).best).spa,406);
});

test("Candy Factory post-30F rare candies, Mega chapter pity and Tower over-rank scaling", () => {
  assert.match(guide.forecast("candy", 30)[1], /可得 15 颗神奇糖/);
  assert.match(guide.forecast("candy", 40)[1], /可得 15 颗神奇糖/);
  assert.match(guide.forecast("candy", 50)[1], /可得 20 颗神奇糖/);
  assert.match(guide.forecast("candy", 80)[1], /可得 25 颗神奇糖/);
  assert.match(guide.forecast("candy", 90)[1], /可得 30 颗神奇糖/);
  assert.doesNotMatch(guide.forecast("candy", 80)[1], /\/ 25/);

  const m29 = parseFloat(guide.forecast("mega", 29)[0].match(/([\d.]+)%/)[1]);
  const m30 = parseFloat(guide.forecast("mega", 30)[0].match(/([\d.]+)%/)[1]);
  assert.equal(m29, Number((100 * (1 - 0.97 ** 29)).toFixed(2)));
  assert.ok(m30 > Number((100 * (1 - 0.97 ** 30)).toFixed(2)));
  assert.match(guide.forecast("mega", 223)[0], /100%/);

  assert.match(guide.forecast("tower", 160)[0], /阶数池 17 · 面板 ×1\.20/);
});

test("collection handles caught:0, Unown letters, special Pikachus and trading mons", () => {
  const allKantoShiny = Object.fromEntries(Array.from({ length: 151 }, (_, i) => [i + 1, { caught: 1, shiny: 1 }]));
  const save = guide.collection({
    mons: [{ id: 90025, uid: "sp1", level: 100, rank: 0, shiny: true }],
    dex: { ...allKantoShiny, 152: { caught: 0, shiny: 1 }, 20101: { caught: 1, shiny: 1 }, 90025: { caught: 1, shiny: 1 } },
    tradeOut: { mon: { id: 6, uid: "tr1", level: 80, rank: 1 } },
    worldOuts: [{ mon: { id: 9, uid: "tr2", level: 70, rank: 0 } }],
    mktOut: [{ mon: { id: 3, uid: "tr3", level: 60, rank: 0 } }]
  }, regions);

  assert.ok(!save.dexOwnedSet.has(152));
  assert.ok(save.dexOwnedSet.has(201));
  assert.equal(save.shinyProgress.johto.n, 0);
  assert.equal(save.mons.find(m => m.uid === "sp1").shinyBonus, 0.2);
  assert.equal(save.tradingMons.length, 3);
  assert.equal(save.ownedById.get(6).inTrade, true);
  assert.equal(save.mons.find(m => m.uid === "tr1").activity, "trade");
});

test("budget handles special Pikachus, Fairy Arceus and reversed rank range", () => {
  const sp = guide.budget(90025, 0, 1, { "electric:3": 0 });
  assert.equal(sp.tier, 3);
  assert.deepEqual(sp.types, ["electric"]);
  assert.equal(sp.price, 1000);

  const fairyArceus = guide.budget(49317, 0, 2, { "fairy:4": 1 });
  assert.equal(fairyArceus.tier, 4);
  assert.deepEqual(fairyArceus.types, ["fairy"]);
  assert.equal(fairyArceus.missing, 2);
  assert.equal(fairyArceus.price, null);

  const clamped = guide.budget(130, 4, 2, {});
  assert.deepEqual([clamped.need, clamped.missing, clamped.price], [0, 0, 0]);
});

test("fmt:2 unpack restores where, caughtAt, dex regs/firstAt/n, seen, pcOrder and cleans wrapper keys", () => {
  const baseTs = parseInt("m0000001", 36);
  const packed = {
    fmt: 2,
    mz: {
      r: ["kanto", "kalos"],
      w: ["Route 2"],
      m: [["m0000001abcd", 650, 50, 123, 1, 0, 500, { shiny: true, rank: 2 }]],
      dx: 1,
      s: [1, 25],
      o: [0]
    },
    dex: { 650: [2, 1700000000000, 3, 1, 5] }
  };
  const save = guide.unpack(packed);
  assert.equal(save.fmt, undefined);
  assert.equal(save.mz, undefined);
  assert.equal(save.mons[0].where, "Route 2");
  assert.equal(save.mons[0].caughtAt, baseTs + 500);
  assert.deepEqual(save.dex["650"], { caught: 2, firstAt: 1700000000000, regs: ["kanto", "kalos"], shiny: 1, n: 5 });
  assert.equal(save.seen["1"], true);
  assert.equal(save.seen["650"], true);
  assert.deepEqual(save.pcOrder, ["m0000001abcd"]);
});

test("acquisition surfaces Sylveon item evo and special evolution conditions", () => {
  const sylv = guide.acquisition(700, id => "#" + id);
  assert.equal(sylv.from, 133);
  assert.match(sylv.method, /光之石/);

  const goodra = guide.acquisition(706, id => "#" + id);
  assert.equal(goodra.from, 705);
  assert.match(goodra.method, /Lv\.50.*雨天\/雷暴\/雾天/);

  const malamar = guide.acquisition(687, id => "#" + id);
  assert.match(malamar.method, /翻转/);

  const aurorus = guide.acquisition(699, id => "#" + id);
  assert.match(aurorus.method, /夜晚/);
});

test("static data files stay aligned with v0.6.292 rules and entities", () => {
  require("../secrets-data.js");
  require("../kalos-data.js");
  require("../data.js");
  require("../edison-data.js");
  const extra = require("../plugin-extra-data.js");

  assert.equal(global.POKECATCH_DEX_DATA.entries[488].type, "legendary");
  assert.equal(global.POKECATCH_DEX_DATA.entries[700].from, 133);

  const arceusSecret = global.POKECATCH_SECRETS_DATA.legendaryUnlocks.find(x => x.id === 493);
  assert.match(arceusSecret.name, /17/);
  assert.match(arceusSecret.condition, /17/);

  const kalos = global.POKECATCH_KALOS_DATA;
  assert.match(kalos.version, /v0\.6\.292/);
  const stones = [];
  const collectStones = o => {
    if (!o || typeof o !== "object") return;
    if (o.stoneKey) stones.push(o);
    (Array.isArray(o) ? o : Object.values(o)).forEach(collectStones);
  };
  collectStones(kalos);
  assert.equal(stones.length, 42);
  for (const s of stones) assert.notEqual(s.stoneName, s.stoneKey);

  const gd = global.POKECATCH_GUIDE_DATA;
  assert.ok(gd.pokemonNames[49317]);
  const commonFlying = gd.generalRankUp.common.find(x => x.typeId === "flying");
  assert.equal(model.tiers[commonFlying.id], 1);
  const legFairy = gd.generalRankUp.legendary.find(x => x.typeId === "fairy");
  assert.equal(legFairy.id, 716);

  const ed = global.POKECATCH_EDISON_DATA;
  assert.deepEqual(ed.monDex["49317"].types, ["fairy"]);
  assert.deepEqual(Object.keys(ed.underground).sort(), ["ancient", "crystal", "flooded", "shadowy", "tunnels", "volcanic"]);

  assert.equal(extra.missingEvolutions.count, extra.missingEvolutions.list.length);
  assert.ok(extra.missingEvolutions.list.some(e => e.from === 133 && e.to === 700 && e.item === "shiny-stone"));
});

test("Mega Stone copy in kalos-data.js and data.js matches live v0.6.292 (3,300-ball Alakazite, 4 story stones, pity rules, 8 Mega Raids)", () => {
  require("../kalos-data.js");
  require("../data.js");
  const kalos = global.POKECATCH_KALOS_DATA;
  const gd = global.POKECATCH_GUIDE_DATA;

  // Alakazite (#70651) Coin Pusher pity is 3,300 balls (ji=3300), NOT 2,000 coins
  const alak = kalos.megas.find(m => m.stoneKey === "alakazite");
  assert.ok(alak && alak.id === 70651);
  assert.match(alak.obtain, /3,300\s*球/);
  assert.doesNotMatch(alak.obtain, /2,000|2000/);

  // Lucarionite (#74481): Ch.89 Tour Maîtrise story normal + 7.5% hourly no-weather 100% shiny raid
  const luc = kalos.megas.find(m => m.stoneKey === "lucarionite");
  assert.ok(luc && luc.id === 74481);
  assert.match(luc.obtain, /Ch\.89/);
  assert.match(luc.obtain, /7\.5%/);
  assert.match(luc.obtain, /无天气限制/);
  assert.match(luc.obtain, /100%/);

  // Wild drop pity (50/75/100 +0.5%, Charizard X/Y shared)
  for (const key of ["charizardite-x", "charizardite-y"]) {
    const ch = kalos.megas.find(m => m.stoneKey === key);
    assert.match(ch.obtain, /第 100 战起每次 \+0\.5%/);
    assert.match(ch.obtain, /共享/);
  }
  assert.match(kalos.megas.find(m => m.stoneKey === "houndoominite").obtain, /1\.5%.*第 75 战起每次 \+0\.5%/);
  for (const key of ["pinsirite", "scizorite", "heracronite", "tyranitarite", "mawilite"]) {
    assert.match(kalos.megas.find(m => m.stoneKey === key).obtain, /3%.*第 50 战起每次 \+0\.5%/);
  }

  // Golden Spot (6 stones: 15-battle CD + pity 35 +0.5%)
  const spots = kalos.megas.filter(m => m.cat === "spot");
  assert.equal(spots.length, 6);
  for (const sp of spots) {
    assert.match(sp.obtain, /15 场冷却/);
    assert.match(sp.obtain, /第 35 次起每次 \+0\.5%/);
  }

  // Chapter Weather Mega Raids (9 stones: hourly 7.5%, 3%, pity 30 +0.5%, shiny pity 10 +1%)
  const weatherMegas = kalos.megas.filter(m => m.cat === "weather_boss");
  assert.equal(weatherMegas.length, 9);
  for (const wm of weatherMegas) {
    assert.match(wm.obtain, /每小时整点 7\.5%/);
    assert.match(wm.obtain, /第 30 胜起每胜 \+0\.5%/);
    assert.match(wm.obtain, /第 10 胜起每胜 \+1%/);
  }

  // Underground Supreme Geode (3 stones: 10%, pity 10 +2.5% shared), Audino 25 hatches, Metagrossite 165/200, Rank 5 (3)
  const ugStones = kalos.megas.filter(m => m.cat === "underground");
  assert.equal(ugStones.length, 3);
  for (const ug of ugStones) assert.match(ug.obtain, /10%.*第 10 颗未出起每颗 \+2\.5%.*共享/);
  assert.match(kalos.megas.find(m => m.stoneKey === "audinite").obtain, /25 次孵化/);
  assert.match(kalos.megas.find(m => m.stoneKey === "metagrossite").obtain, /165 层.*200 层/);
  assert.equal(kalos.megas.filter(m => m.cat === "rank5").length, 3);

  // 8 Tuesday Mega Legend Raids: Elite I/II/IV/V Supreme Gems + Elite III frame + Elite V Chroma
  const raids = kalos.megas.filter(m => m.isLegendRaid);
  assert.equal(raids.length, 8);
  for (const r of raids) assert.match(r.obtain, /精英 I\/II\/IV\/V.*4 颗至尊宝石.*精英 III/);

  // Story rule mentions all 4 pre-Champion story Mega stones & data.js aligns on 3,300 balls
  const storyRule = kalos.megaRules.find(r => /通关卡洛斯联盟/.test(r.title));
  assert.match(storyRule.desc, /Ch\.85.*Ch\.86.*Ch\.89.*Ch\.95/);
  const megaSys = gd.otherSystems.find(s => s.id === "mega");
  const econSys = gd.otherSystems.find(s => s.id === "economy");
  const megaText = megaSys.cards.flatMap(c => c.bullets).join("\n");
  const econText = econSys.cards.flatMap(c => c.bullets).join("\n");
  assert.match(megaText, /3,300 球/);
  assert.match(megaText, /至尊晶洞可开出全部 18 系至尊宝石/);
  assert.match(megaText, /累计失败满 250 次后，下一次起每次 \+0\.1%/);
  assert.doesNotMatch(megaText, /2,000|2000/);
  assert.match(econText, /3,300 球/);
  const vivillon = global.POKECATCH_SECRETS_DATA.hiddenSecrets.find(s => s.title.includes("彩粉蝶"));
  for (const text of [econText, vivillon.title + vivillon.detail]) {
    assert.match(text, /球球花纹（#66613）/);
    assert.match(text, /通关卡洛斯联盟后.*好友礼物.*0\.5%.*第 300 份礼物必得.*限 1 次/);
    assert.match(text, /幻彩花纹（#66604）/);
    assert.match(text, /集齐其余 18 种常规花纹图鉴后自动解锁.*无需球球花纹.*卡洛斯每日团本/);
  }
  assert.match(econText, /每日团本.*捕获头目后才占用至次日/);
  assert.match(econText, /100,000.*200,000.*多边兽乙型.*钥圈儿/);
});

test("acquisition() and dex-data.js classify Casino-only #474 Porygon-Z & #707 Klefki accurately and handle #201 Unown counting", () => {
  const dex = global.POKECATCH_DEX_DATA.entries;
  const p474 = guide.acquisition(474, id => "#" + id);
  assert.equal(p474.type, "casino");
  assert.match(p474.map, /帷幕市游乐厅.*3,000/);
  assert.match(p474.time, /不可孵蛋.*233→474/);
  assert.equal(model.evolves[474], undefined);
  assert.equal(dex[474].type, "casino");
  assert.match(dex[474].map, /3,000/);

  const k707 = guide.acquisition(707, id => "#" + id);
  assert.equal(k707.type, "casino");
  assert.match(k707.map, /密阿雷市游乐厅.*1,200/);
  assert.match(k707.time, /不可孵蛋/);
  assert.equal(dex[707].type, "casino");
  assert.match(dex[707].map, /1,200/);

  // #556 Maractus must not claim fake 荒漠度假地 wild spawn
  assert.equal(dex[556].type, "casino");
  assert.doesNotMatch(dex[556].map, /荒漠度假地/);
  assert.match(dex[556].map, /雷文市游乐厅.*1,000/);

  // #201 Unown: acquisition maps to 城都 (not 关都) and any letter 20101..20127 counts for species dex only (not Shiny Dex)
  const u201 = guide.acquisition(201, id => "#" + id);
  assert.equal(u201.type, "wild");
  assert.match(u201.map, /城都/);
  assert.doesNotMatch(u201.map, /关都/);

  const unownLetterOnly = guide.collection({ dex: { 201: { caught: 0 }, 20127: { caught: 1, shiny: 1 } } }, regions);
  assert.equal(unownLetterOnly.dexOwnedSet.has(201), true, "Unown ? (20127) must count toward #201 species dex even if dex[201].caught===0");
  assert.equal(unownLetterOnly.shinyProgress.johto.n, 0, "Unown letter 20127 must remain excluded from Johto Shiny Dex");

  const unownBaseShiny = guide.collection({ dex: { 201: { caught: 1, shiny: 1 } } }, regions);
  assert.equal(unownBaseShiny.dexOwnedSet.has(201), true);
  assert.equal(unownBaseShiny.shinyProgress.johto.n, 1, "Unown A (#201) shiny must count toward Johto Shiny Dex");
});

test("Shiny Legendaries & Shiny Mega Legendaries get regional shinyProgress (+20%), while 90225 is noShiny -> Kanto #25", () => {
  const allDexShiny = Object.fromEntries(Array.from({ length: 721 }, (_, i) => [i + 1, { caught: 1, shiny: 1 }]));
  const save = guide.collection({
    mons: [
      { id: 150, uid: "sl1", level: 100, rank: 5, shiny: true },
      { id: 71502, uid: "sml1", level: 100, rank: 5, shiny: true },
      { id: 73831, uid: "sml2", level: 100, rank: 5, shiny: true },
      { id: 77191, uid: "sml3", level: 100, rank: 5, shiny: true },
      { id: 72001, uid: "sf1", level: 100, rank: 5, shiny: true },
      { id: 90225, uid: "ns1", level: 100, rank: 5, shiny: true }
    ],
    dex: allDexShiny
  }, regions);

  for (const uid of ["sl1", "sml1", "sml2", "sml3", "sf1"]) {
    const mon = save.mons.find(m => m.uid === uid);
    assert.equal(mon.shiny, true, `Expected ${uid} to remain shiny`);
    assert.equal(mon.shinyBonus, 0.2, `Expected ${uid} to receive full +20% regional shinyBonus`);
  }
  const illu = save.mons.find(m => m.uid === "ns1");
  assert.equal(illu.shiny, false, "90225 (Pikachu Illustrateur) must enforce SPECIALS.noShiny");
  assert.equal(illu.shinyBonus, 0);
  assert.equal(save.ownedById.get(90225).hasShiny, false);

  // baseOf(90225) must map to #25 (electric), not #225 (Delibird ice/flying)
  const illuBudget = guide.budget(90225, 0, 1, { "electric:3": 1 });
  assert.deepEqual(illuBudget.types, ["electric"]);
  assert.equal(illuBudget.tier, 3);
  assert.equal(illuBudget.missing, 0);
});

test("v0.6.292 deep gems rankings (generalRankUp, gemTypeOverview, priority2D, tastePriorityV2) uphold schema, rarity & type invariants", () => {
  require("../data.js");
  const gd = global.POKECATCH_GUIDE_DATA;
  const megaSet = new Set(model.mega);
  const baseOf = (id) => (megaSet.has(id) ? Math.floor((id - 70000) / 10) : id >= 90000 ? 25 : id > 1000 ? Math.floor(id / 100) : id);
  const tierOf = (id) => (id >= 90000 ? 3 : (model.tiers[id] ?? model.tiers[baseOf(id)]));
  const allTypes = gd.types.map((t) => t.id);

  // 1. generalRankUp pools: rare, legendary, common, mega, byType
  for (const poolKey of ["rare", "legendary", "common", "mega"]) {
    const rows = gd.generalRankUp[poolKey];
    assert.equal(rows.length, 18, `generalRankUp.${poolKey} must cover all 18 types`);
    assert.deepEqual(rows.map((r) => r.typeId), allTypes);
    let deepTypeCnt = 0;
    for (const row of rows) {
      assert.ok(Array.isArray(row.candidates) && row.candidates.length >= 1, `${poolKey}.${row.typeId} needs candidates`);
      if (row.candidates.length >= 6) deepTypeCnt++;
      assert.ok(engine.hasMon(row.id), `Invalid primary id ${row.id} in ${poolKey}.${row.typeId}`);
      assert.ok(engine.monInfo(row.id).t.includes(row.typeId), `Primary type mismatch ${row.id} in ${poolKey}.${row.typeId}`);
      for (let i = 0; i < row.candidates.length; i++) {
        const c = row.candidates[i];
        assert.notEqual(c.id, 90225);
        assert.ok(engine.hasMon(c.id), `Invalid candidate id ${c.id} in ${poolKey}.${row.typeId}`);
        const info = engine.monInfo(c.id);
        assert.ok(info.t.includes(row.typeId), `Type mismatch for ${c.id} in ${poolKey}.${row.typeId}`);
        const realTier = tierOf(c.id);
        assert.equal(c.rarity, realTier, `Rarity mismatch for ${c.id}: got ${c.rarity}, expected ${realTier}`);
        assert.ok([1, 2, 3].includes(c.batch));
        assert.ok(typeof c.score === "number" && c.score >= 0 && c.score <= 100);
        if (i > 0) assert.ok(c.score <= row.candidates[i - 1].score + 1e-6, `Scores must be non-increasing in ${poolKey}.${row.typeId}`);
        if (poolKey === "mega") assert.ok(Boolean(model.megaStats[c.id]), `Non-mega ${c.id} in mega pool`);
        if (poolKey === "rare") assert.ok(realTier === 2 && !model.megaStats[c.id], `Bad rare entry ${c.id}`);
        if (poolKey === "common") assert.ok((realTier === 0 || realTier === 1) && !model.megaStats[c.id], `Bad common entry ${c.id}`);
        if (poolKey === "legendary") assert.ok(realTier === 3 || realTier === 4, `Bad legendary entry ${c.id}`);
      }
    }
    if (poolKey === "common") assert.ok(deepTypeCnt >= 17, `Expected >=17 deep types in common, got ${deepTypeCnt}`);
    if (poolKey === "rare") assert.ok(deepTypeCnt >= 15, `Expected >=15 deep types in rare, got ${deepTypeCnt}`);
  }
  assert.equal(gd.generalRankUp.byType.length, 18);
  assert.equal(gd.gemTypeOverview.length, 18);
  for (const row of gd.gemTypeOverview) {
    for (const key of ["legendary", "mega", "rare", "common"]) {
      assert.ok(Array.isArray(row[key]) && row[key].length >= 1, `gemTypeOverview.${row.typeId}.${key} empty`);
      for (const item of row[key]) assert.ok(engine.hasMon(item.id));
    }
  }

  // 2. priority2D multi-batch box expansion scenarios
  assert.equal(gd.priority2D.shinyTop5.length, 5);
  assert.equal(gd.priority2D.tasteTop5.length, 5);
  assert.equal(gd.priority2D.rankTop5.length, 5);
  const expectedScenarios = ["overall", "boss", "cave", "league", "candy", "world", "bloc"];
  assert.deepEqual(Object.keys(gd.priority2D.scenarios), expectedScenarios);
  for (const sk of expectedScenarios) {
    const sc = gd.priority2D.scenarios[sk];
    for (const pk of ["all", "mega", "legend", "nonLegend"]) {
      const list = sc.pools[pk];
      assert.ok(Array.isArray(list) && list.length >= 15 && list.length <= 18, `${sk}.${pk} length ${list?.length}`);
      assert.ok(list.some((x) => x.batch === 1) && list.some((x) => x.batch === 2) && list.some((x) => x.batch === 3));
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        assert.notEqual(item.id, 90225);
        assert.ok(engine.hasMon(item.id), `Invalid priority2D id ${item.id}`);
        assert.equal(item.rank, i + 1, `Rank mismatch in ${sk}.${pk}`);
        assert.equal(item.rarity, tierOf(item.id), `Rarity mismatch for ${item.id} in ${sk}.${pk}`);
        if (i > 0) assert.ok(item.score <= list[i - 1].score + 1e-6, `Non-monotonic score in ${sk}.${pk} at #${item.rank}: ${list[i - 1].score} -> ${item.score}`);
        if (pk === "mega") assert.ok(Boolean(model.megaStats[item.id]));
        if (pk === "legend") assert.ok(Boolean(engine.monInfo(item.id).l));
        if (pk === "nonLegend") assert.ok(!engine.monInfo(item.id).l && !model.megaStats[item.id]);
      }
    }
  }
  // World Shield 18-mon all pool respects 1 Mega per team (max 3 Megas across 3 teams)
  assert.equal(gd.priority2D.scenarios.world.pools.all.filter((x) => model.megaStats[x.id]).length, 3);

  // 3. tastePriorityV2
  const tp = gd.tastePriorityV2;
  assert.ok(tp && tp.summary && tp.stepsNote);
  for (const [pk, minLen] of [["legend", 24], ["mega", 24], ["nonLegend", 24]]) {
    const list = tp[pk];
    assert.ok(Array.isArray(list) && list.length >= minLen, `tastePriorityV2.${pk} length ${list?.length}`);
    assert.ok(list.some((x) => x.tier === "S+") && list.some((x) => x.tier === "S") && list.some((x) => x.tier === "A"));
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      assert.notEqual(item.id, 90225);
      assert.ok(engine.hasMon(item.id));
      assert.equal(item.rank, i + 1, `Rank mismatch in tastePriorityV2.${pk}`);
      assert.equal(item.rarity, tierOf(item.id));
      if (i > 0) assert.ok(item.score <= list[i - 1].score + 1e-6, `Non-monotonic score in tastePriorityV2.${pk} at #${item.rank}`);
      assert.ok(item.main && item.sub && item.hate && item.target && Array.isArray(item.scenes) && item.scenes.length >= 1);
    }
  }

  // 4. growthProgression (Boss farm priority -> reverse-derived unified deduplicated pools)
  const gp = gd.growthProgression;
  assert.ok(gp && Array.isArray(gp.bossPriority) && gp.bossPriority.length >= 50, "growthProgression.bossPriority missing");
  const bossTiers = new Set(gp.bossPriority.map((b) => b.tier));
  assert.ok(bossTiers.has("T0") && bossTiers.has("T1") && bossTiers.has("T2"), "bossPriority must cover T0/T1/T2");
  const bossPrioIds = new Set();
  for (const b of gp.bossPriority) {
    assert.ok(engine.hasBoss(b.id), `Invalid bossPriority id ${b.id}`);
    assert.ok(!bossPrioIds.has(b.id), `Duplicate bossPriority id ${b.id}`);
    bossPrioIds.add(b.id);
    assert.ok(Array.isArray(b.topCounters) && b.topCounters.length >= 1, `Boss ${b.id} must have topCounters`);
    for (const c of b.topCounters) assert.ok(engine.hasMon(c.id));
  }
  const MEGA_LEG_IDS = [71501, 71502, 73801, 73811, 73821, 73831, 73841, 77191];
  for (const mlId of MEGA_LEG_IDS) {
    const mb = gp.bossPriority.find((b) => b.id === mlId);
    assert.ok(mb && mb.isMegaBoss, `Mega Legendary ${mlId} must exist in bossPriority with isMegaBoss=true`);
    assert.ok(Array.isArray(mb.chromaCounters) && mb.chromaCounters.length >= 1, `Mega Legendary ${mlId} must include Capture ✨ chromaCounters`);
  }
  for (const pk of ["nonLegend", "rare", "common", "legendary", "mega"]) {
    const list = gp.unifiedPools?.[pk];
    assert.ok(Array.isArray(list) && list.length >= 30, `unifiedPools.${pk} length ${list?.length}`);
    const seenIds = new Set();
    for (const item of list) {
      assert.ok(engine.hasMon(item.id), `Invalid unifiedPools.${pk} id ${item.id}`);
      assert.ok(!seenIds.has(item.id), `Duplicate id ${item.id} in unifiedPools.${pk}`);
      seenIds.add(item.id);
      assert.ok(["T0", "T1", "T2", "T3"].includes(item.tier));
      assert.equal(item.rarity, tierOf(item.id));
      assert.ok(Array.isArray(item.gemTypes) && item.gemTypes.length >= 1);
      assert.ok(typeof item.sceneSummary === "string" && item.sceneSummary.length > 0);
      assert.ok(Array.isArray(item.bossTargets));
      for (const bt of item.bossTargets) {
        assert.ok(bossPrioIds.has(bt.id), `bossTarget ${bt.id} must exist in bossPriority`);
        assert.ok(["T0", "T1", "T2"].includes(bt.prio));
        assert.equal(typeof bt.isMegaBoss, "boolean");
      }
      if (pk === "nonLegend") assert.ok(!engine.monInfo(item.id).l && !model.megaStats[item.id]);
      if (pk === "rare") assert.ok(tierOf(item.id) === 2 && !model.megaStats[item.id]);
      if (pk === "common") assert.ok(tierOf(item.id) <= 1 && !model.megaStats[item.id]);
      if (pk === "legendary") assert.ok(Boolean(engine.monInfo(item.id).l || tierOf(item.id) >= 3));
      if (pk === "mega") assert.ok(Boolean(model.megaStats[item.id]));
    }
    if (pk === "legendary") {
      for (const mlId of MEGA_LEG_IDS) {
        assert.ok(seenIds.has(mlId), `unifiedPools.legendary must include Mega Legendary ${mlId}`);
      }
    }
  }
});

test("scoreMonForBoss & optimizeBossSquad reflect Normal Boss Aura advantage and shiny tie-breaking at 0% shinyBonus", () => {
  const normR4 = { id: 644, uid: "norm_644", level: 100, rank: 4, shiny: false, shinyBonus: 0 };
  const shinyR4 = { id: 644, uid: "shiny_644", level: 100, rank: 4, shiny: true, shinyBonus: 0 };

  // Normal Boss (tier 0): shiny avoids Boss Aura scaling -> strictly higher score even at 0% regional shiny bonus
  const scNormT0 = engine.scoreMonForBoss(382, 0, normR4);
  const scShinyT0 = engine.scoreMonForBoss(382, 0, shinyR4);
  assert.ok(scShinyT0.value > scNormT0.value, `Shiny R4 (${scShinyT0.value}) must beat Normal R4 (${scNormT0.value}) in Normal Boss due to Aura`);
  assert.ok(scShinyT0.survTurns > scNormT0.survTurns, "Shiny R4 must survive longer in Normal Boss due to lower Aura power");

  // Elite V (tier 5): equal stats at 0% shinyBonus -> optimizeBossSquad tie-breaker must pick Shiny over Normal regardless of input order
  const fillers = [462, 466, 407, 591, 445, 248].map((id, i) => ({ id, uid: `f${i}`, level: 100, rank: 4, shiny: false, shinyBonus: 0 }));
  const optT5 = engine.optimizeBossSquad(382, 5, [normR4, shinyR4, ...fillers], { maxLeg: 1 });
  assert.ok(optT5.squad.some((m) => m.uid === "shiny_644"), "optimizeBossSquad must prefer equal-rank Shiny Legendary over Normal at 0% shinyBonus");
  assert.ok(!optT5.squad.some((m) => m.uid === "norm_644"), "Elite maxLeg=1 must not include both copies");
});

test("simulateBossSquad tracks avgBossHpLeft and exact live v0.6.41 Chroma stats", () => {
  const invalid = engine.simulateBossSquad(71502, 6, [], 10);
  assert.equal(invalid.valid, false);
  assert.equal(invalid.avgBossHpLeft, 1);

  // 100% WR -> avgBossHpLeft must be exactly 0
  const easySquad = [6, 248, 376, 462, 149, 445].map((id) => ({ id, level: 100, rank: 5, shiny: true, shinyBonus: 0.2 }));
  const easySim = engine.simulateBossSquad(144, 0, easySquad, 20);
  assert.equal(easySim.winRate, 100);
  assert.equal(easySim.avgBossHpLeft, 0);

  // Exact live v0.6.41 Mega Mewtwo Y (71502) Elite V vs Chroma stats (+15% via ELITE.CHROMA.STAT, ELITE_CHROMA [0.782, 0.858])
  const probe = [{ id: 248, level: 100, rank: 5, shiny: true }];
  const e5Sim = engine.simulateBossSquad(71502, 5, probe, 5);
  const e6Sim = engine.simulateBossSquad(71502, 6, probe, 5);
  assert.equal(e5Sim.bossHp, 24270);
  assert.equal(e5Sim.bossStats.spe, 573);
  assert.equal(e6Sim.bossHp, 21825);
  assert.equal(e6Sim.bossStats.spe, 659);
  assert.equal(e6Sim.chroma, true);
  assert.ok(e6Sim.avgBossHpLeft > 0 && e6Sim.avgBossHpLeft <= 1);
  assert.equal(e6Sim.avgBossHpLeft, Math.round(e6Sim.avgBossHpLeft * 1000) / 1000);

  // Regular Legendaries + Kalos + Genesect Drive (chromaOf: 649) exact ELITE_CHROMA multipliers
  const mewtwoE5 = engine.simulateBossSquad(150, 5, probe, 5);
  const mewtwoC6 = engine.simulateBossSquad(150, 6, probe, 5);
  assert.equal(mewtwoE5.bossHp, 14110);
  assert.equal(mewtwoC6.bossHp, 12851); // [0.792, 0.861] * shiny +15%
  assert.equal(mewtwoC6.bossStats.spe, 612);

  const xerneasE5 = engine.simulateBossSquad(716, 5, probe, 5);
  const xerneasC6 = engine.simulateBossSquad(716, 6, probe, 5);
  assert.equal(xerneasE5.bossHp, 16385);
  assert.equal(xerneasC6.bossHp, 15071); // [0.8, 0.849] * shiny +15%

  // All Drives share Genesect HP. Douse Drive has a distinct Chroma power multiplier.
  const g649C6 = engine.simulateBossSquad(649, 6, probe, 5);
  for (const driveId of [64901, 64902, 64903, 64904]) {
    assert.equal(engine.zoneInfo(driveId).knobs[6].power, 1.678 * (driveId === 64901 ? 0.429 : 0.809));
    const driveC6 = engine.simulateBossSquad(driveId, 6, probe, 5);
    assert.equal(driveC6.bossHp, g649C6.bossHp, `Genesect Drive ${driveId} must share Genesect Chroma HP`);
  }
});

test("optimizeBossSquad 0% WR tie-breaker prefers lowest avgBossHpLeft and longer survival (never faster wipe)", () => {
  const lowRoster = [250, 72821, 376, 72481, 609, 716, 248, 635, 681, 130, 94].map((id) => ({
    id, level: 100, rank: 3, shiny: id !== 716, shinyBonus: 0, tastePct: 0
  }));
  const opt0 = engine.optimizeBossSquad(71502, 6, lowRoster, { maxLeg: 1, useStatus: true });
  const glassCannon = [72481, 248, 716, 635, 130, 609].map((id) => lowRoster.find((m) => m.id === id));
  const glassSim = engine.simulateBossSquad(71502, 6, glassCannon, 100);

  assert.equal(opt0.sim.winRate, 0);
  assert.equal(glassSim.winRate, 0);
  assert.ok(opt0.sim.avgBossHpLeft < glassSim.avgBossHpLeft, `Expected lower avgBossHpLeft (${opt0.sim.avgBossHpLeft}) than glass cannon (${glassSim.avgBossHpLeft})`);
  assert.ok(opt0.sim.avgTurns > glassSim.avgTurns, `Expected longer survival (${opt0.sim.avgTurns}t) than glass cannon wipe (${glassSim.avgTurns}t)`);
});

test("optimizeBossSquad validates opts.extraSeeds and maps/preserves legal seeds while rejecting illegal ones", () => {
  const makeMon = (id, rank, shiny, uid) => {
    const b = engine.monInfo(id).b;
    return { id, uid, level: 100, rank, shiny, shinyBonus: shiny ? 0.14 : 0, tastePct: 0.15, tasteStat: b[1] >= b[3] ? "atk" : "spa" };
  };
  const weakPool = [130, 149, 445, 373, 609, 94, 716].map((id, i) => makeMon(id, 3, true, `w${i}`));
  // Illegal extra seeds: empty, >6 mons, 2 legendaries (250+716), 2 megas (72821+72481), duplicate species, unknown id
  const illegalSeeds = [
    [],
    [...weakPool.slice(0, 6), makeMon(248, 5, true, "extra7")],
    [makeMon(250, 5, true, "l1"), makeMon(716, 5, true, "l2"), ...weakPool.slice(0, 4)],
    [makeMon(72821, 5, true, "m1"), makeMon(72481, 5, true, "m2"), ...weakPool.slice(0, 4)],
    [makeMon(248, 5, true, "d1"), makeMon(248, 5, true, "d2"), ...weakPool.slice(0, 4)],
    [{ id: 999999, level: 100, rank: 5 }, ...weakPool.slice(0, 5)]
  ];
  const resIllegal = engine.optimizeBossSquad(71502, 6, weakPool, { maxLeg: 1, extraSeeds: illegalSeeds });
  assert.equal(resIllegal.squad.length, 6);
  assert.ok(resIllegal.squad.filter((m) => engine.monInfo(m.id).l).length <= 1, "Must reject 2-legendary extraSeed");
  assert.ok(resIllegal.squad.filter((m) => engine.isMegaId(m.id)).length <= 1, "Must reject 2-mega extraSeed");
  assert.equal(new Set(resIllegal.squad.map((m) => m.id)).size, 6, "Must reject duplicate-species extraSeed");

  // Legal preserved extraSeed (not in weakPool) outperforming weakPool must be accepted
  const strongSeed = [72821, 376, 250, 248, 635, 681].map((id) => makeMon(id, 5, true, `strong_${id}`));
  const resStrong = engine.optimizeBossSquad(71502, 6, weakPool, { maxLeg: 1, extraSeeds: [strongSeed] });
  assert.ok(resStrong.sim.winRate >= 25, `Expected preserved legal extraSeed to win (${resStrong.sim.winRate}%)`);
  assert.deepEqual(resStrong.squad.map((m) => m.id).sort((a, b) => a - b), strongSeed.map((m) => m.id).sort((a, b) => a - b));

  // Cloned specs matching pool uids must map back to pool object references
  const poolWithStrong = [...weakPool, ...strongSeed];
  const clonedSeed = strongSeed.map((m) => ({ ...m }));
  const resMapped = engine.optimizeBossSquad(71502, 6, poolWithStrong, { maxLeg: 1, extraSeeds: [clonedSeed] });
  const poolSet = new Set(poolWithStrong);
  assert.ok(resMapped.squad.every((m) => poolSet.has(m)), "extraSeeds members present in pool must map back to pool entries");
});

test("71502 Mega Mewtwo Y 14-mon save repro: Chroma tier 6 never collapses to 0% glass-cannon wipe and matches/beats E5@E6", () => {
  const reproRoster = [
    { id: 250, rank: 5, shiny: true },   { id: 72821, rank: 5, shiny: true }, { id: 376, rank: 5, shiny: true },
    { id: 72481, rank: 5, shiny: true }, { id: 609, rank: 4, shiny: true },   { id: 716, rank: 4, shiny: false },
    { id: 248, rank: 5, shiny: true },   { id: 635, rank: 5, shiny: true },   { id: 681, rank: 5, shiny: true },
    { id: 130, rank: 4, shiny: true },   { id: 149, rank: 4, shiny: true },   { id: 445, rank: 4, shiny: true },
    { id: 373, rank: 4, shiny: true },   { id: 94, rank: 4, shiny: true }
  ];
  const buildSpecs = (sb, tp) => reproRoster.map((r, i) => {
    const b = engine.monInfo(r.id).b;
    return {
      id: r.id, uid: `r${i}`, level: 100, rank: r.rank,
      shiny: r.shiny, shinyBonus: r.shiny ? sb : 0,
      tastePct: tp, tasteStat: b[1] >= b[3] ? "atk" : "spa"
    };
  });

  for (const sb of [0.10, 0.12, 0.14]) {
    const specs = buildSpecs(sb, 0.15);
    const e5 = engine.optimizeBossSquad(71502, 5, specs, { maxLeg: 1, useStatus: true });
    const e5AtE6 = engine.simulateBossSquad(71502, 6, e5.squad, 100);
    const e6 = engine.optimizeBossSquad(71502, 6, specs, { maxLeg: 1, useStatus: true });
    const e6Seeded = engine.optimizeBossSquad(71502, 6, specs, { maxLeg: 1, useStatus: true, extraSeeds: [e5.squad] });

    assert.ok(e6.sim.winRate > 0, `sb=${sb}: Chroma tier 6 must not collapse to 0%`);
    assert.ok(e6.sim.winRate >= e5AtE6.winRate, `sb=${sb}: E6opt (${e6.sim.winRate}%) must be >= E5@E6 (${e5AtE6.winRate}%)`);
    assert.ok(e6Seeded.sim.winRate >= e5AtE6.winRate, `sb=${sb}: E6opt+extraSeeds (${e6Seeded.sim.winRate}%) must be >= E5@E6 (${e5AtE6.winRate}%)`);
    assert.ok(e6.squad.some((m) => m.id === 72821), `sb=${sb}: E6opt should keep Sleep-tank Mega Gardevoir 72821`);
    assert.ok(e6.squad.some((m) => m.id === 250), `sb=${sb}: E6opt should keep Ho-Oh 250`);
    assert.ok(!e6.squad.some((m) => m.id === 609), `sb=${sb}: E6opt must not load fragile Chandelure 609`);
  }

  // Under v0.6.41 ELITE_CHROMA [0.782, 0.858], local search with useStatus=false must still find a competitive Mega squad without fragile Chandelure 609
  const specs14 = buildSpecs(0.14, 0.15);
  const e6NoStatus = engine.optimizeBossSquad(71502, 6, specs14, { maxLeg: 1, useStatus: false });
  assert.ok(e6NoStatus.sim.winRate >= 41, `Local search with useStatus=false must match the 41% baseline under v0.6.41 (got ${e6NoStatus.sim.winRate}%)`);
  assert.ok(e6NoStatus.squad.some((m) => m.id === 72481 || m.id === 72821), "Local search must retain a high-WR Mega (72481 or 72821)");
  assert.ok(!e6NoStatus.squad.some((m) => m.id === 609), "Local search must not load fragile Chandelure 609");
});

test("v0.6.41 Arceus uses Supreme gems in every ranking and has no shard price", () => {
  require("../data.js");
  const d = global.POKECATCH_GUIDE_DATA;
  const groups = [
    d.generalRankUp.legendary.flatMap(x => x.candidates),
    d.generalRankUp.byType.flatMap(x => x.legendaryList),
    d.gemTypeOverview.flatMap(x => x.legendary),
    d.growthProgression.unifiedPools.legendary
  ].map(rows => rows.filter(x => x.id === 493 || (x.id >= 49301 && x.id <= 49317)));
  assert.deepEqual(groups.map(x => x.length), [11, 10, 10, 9]);
  for (const row of groups.flat()) {
    assert.equal(row.rarity, 4);
    assert.equal(row.isSupreme, true);
    if ("rarityName" in row) assert.equal(row.rarityName, "至尊");
    assert.doesNotMatch(JSON.stringify(row), /传说宝石/);
  }
  for (const row of groups[3]) assert.equal(row.gemTier, 4);
  const poison = d.generalRankUp.legendary.find(x => x.id === 49307);
  assert.equal(poison.gemCost15, null);
  for (const text of [poison.reason, poison.note]) {
    assert.match(text, /至尊宝石/);
    assert.doesNotMatch(text, /传说|1000/);
  }
  for (const rows of [d.baseStatsList, d.optimizerRoster]) assert.equal(rows.find(x => x.id === 493).tier, "至尊");
});

test("v0.6.41 both simulators reject paralysis for Electric types in battle and underground", () => {
  const fs = require("node:fs"), vm = require("node:vm");
  for (const base of ["../", "../allinone/companion/engine/"]) {
    const source = fs.readFileSync(require.resolve(base + "sim-engine.js"), "utf8");
    const ctx = { POKECATCH_MODEL: model };
    vm.runInNewContext(source.replace("const api = {", "const api = { canGetStatus, ugBuildStsList, TYPE_ID,"), ctx);
    const sim = ctx.POKECATCH_SIM_ENGINE;
    const move = { stCode: 5, t: "normal" };
    for (const type of ["electric", "water"]) {
      const def = { types: [type], t0: -1 };
      assert.equal(sim.canGetStatus(def, "paralysis"), type !== "electric");
      def.typeMask = 1 << sim.TYPE_ID[type];
      assert.equal(sim.canGetStatus(def, "paralysis"), type !== "electric");
      assert.equal(sim.canGetStatus(def, "sleep"), true);
      const list = sim.ugBuildStsList({}, { pool: { sts: [move] } }, def);
      assert.equal(list?.length || 0, type === "electric" ? 0 : 1);
    }
  }
});

test("v0.6.41 godStat ignores R5 Arceus held by all four trade channels", () => {
  const vm = require("node:vm"), fs = require("node:fs");
  const ctx = { POKECATCH_MODEL: model, POKECATCH_SIM_ENGINE: engine };
  vm.runInNewContext(fs.readFileSync(require.resolve("../allinone/companion/engine/guide-models.js"), "utf8"), ctx);
  const offer = id => ({mon: {uid: String(id), id, rank: 5}});
  const save = {mons: [offer(493).mon], tradeIn: offer(49301), tradeOut: offer(49302),
    worldOuts: [offer(49303)], mktOut: [offer(49304)]};
  for (const api of [guide, ctx.GuideModels]) {
    const mons = api.collection(save, regions).mons;
    assert.equal(mons.length, 5);
    assert.equal(mons[0].godStat, 0.01);
    assert.ok(mons.slice(1).every(x => !x.godStat));
  }
});

test("v0.6.41 gemUsable follows regional dex keys, fusion and the owned plate rule", () => {
  const vm = require("node:vm"), fs = require("node:fs");
  const ctx = { POKECATCH_MODEL: model, POKECATCH_SIM_ENGINE: engine };
  vm.runInNewContext(fs.readFileSync(require.resolve("../allinone/companion/engine/guide-models.js"), "utf8"), ctx);
  const types = new Set();
  for (let id = 1; id <= 721; id++) for (const type of engine.monInfo(id).t) types.add(type);
  assert.equal(types.size, 18);
  for (const type of types) {
    assert.equal(ctx.GuideModels.gemUsable(type + ":4", [{id:49301}]), type === "normal", type);
  }
  for (const key of ["normal:4","fire:4","bogus:4","fire:3","bug:3","normal:0"]) {
    const expected = key === "normal:4" || key === "fire:3" || key === "bug:3" || key === "normal:0";
    for (const owned of [[], [{id:49301}]]) assert.equal(ctx.GuideModels.gemUsable(key, owned), expected, key);
  }
});

test("v0.6.41 normal Arceus alias, world boss ban and FriendLend bonuses agree in both engines", () => {
  const vm = require("node:vm"), fs = require("node:fs");
  for (const base of ["../", "../allinone/companion/engine/"]) {
    const ctx = vm.createContext({});
    for (const file of ["model-data.js", "sim-engine.js", "guide-models.js"]) {
      vm.runInContext(fs.readFileSync(require.resolve(base + file), "utf8"), ctx);
    }
    const sim = ctx.POKECATCH_SIM_ENGINE, guide = ctx.GuideModels;
    const all = [493,...Array.from({length:18},(_,i)=>49300+i)].map(id => ({id,uid:String(id),rank:5}));
    assert.equal(sim.countArceusR5Forms(all), 18);
    assert.equal(sim.countArceusR5Forms([...all.slice(0,2), {...all[2],activity:"trade"}]), 1);
    assert.equal(sim.monInfo(49300), sim.monInfo(493));
    assert.equal(sim.zoneInfo(49300), sim.zoneInfo(493));
    assert.equal(sim.allDexIds().length, 910);
    const moves = new Set();
    for (const id of sim.allDexIds()) {
      const info = sim.monInfo(id);
      assert.equal(JSON.stringify(info), JSON.stringify(engine.monInfo(id)), "species " + id);
      for (const [,move] of info.m) moves.add(move);
    }
    for (const move of moves) {
      assert.ok(sim.getMove(move), "missing " + move);
      assert.deepEqual(structuredClone(sim.getMove(move)), engine.getMove(move), move);
    }
    assert.equal(sim.getMove("hyperspace-fury").p, 105);
    assert.equal(sim.UG_THEMES.length, 12);
    for (const theme of sim.UG_THEMES) for (const maxWildDex of [151,251,386,493,649,721]) {
      assert.equal(JSON.stringify(sim.ugThemePool(theme, {maxWildDex})),
                   JSON.stringify(engine.ugThemePool(theme, {maxWildDex})), theme + " at " + maxWildDex);
    }
    for (const god of all) {
      assert.equal(sim.scoreMonForBoss(49317, 2, god), null);
      assert.equal(sim.simulateBossSquad(god.id, 0, [{id:49300}], 1).valid, false);
      assert.equal(guide.budget(god.id, 0, 5).price, null);
    }
    assert.deepEqual(sim.simulateBossSquad(49300, 6, [{id:150}], 3),
                     sim.simulateBossSquad(493, 6, [{id:150}], 3));
    const copies = [0, 14, 51, null].map(sb => ({id:150,shiny:true,sb}));
    const save = {mons:[...all.slice(0,3), {id:90125,shiny:true}], fl:{copies},
                  pension:{mons:[{sup:1,lay:1,mon:{id:132}},{sup:1,mon:{id:132,shiny:true}}]}};
    const col = guide.collection(save, regions);
    assert.equal(col.pensionMons[0].sup,true);
    assert.equal(col.pensionMons[0].lay,true);
    assert.equal(col.pensionMons[1].lay,false);
    assert.equal(col.mons[0].godStat,.02);
    assert.equal(col.mons[3].shiny,false);
    assert.deepEqual(Array.from(col.borrowedMons, x => x.shinyBonus), [0,.14,.2,.1]);
    const lent = {id:150,level:100,shiny:true,lent:{},shinyBonus:.2,sb:0};
    assert.deepEqual(sim.computeStats(lent), sim.computeStats({...lent,shiny:false}));
    const extra = JSON.parse('{"__proto__":{"rank":5}}');
    const unpacked = guide.unpack({fmt:2,mz:{m:[["abc",25,1,0,null,null,null,extra]]},dex:extra});
    assert.equal(unpacked.mons[0].rank,undefined);
    assert.equal(unpacked.dex.rank,undefined);
  }
});
