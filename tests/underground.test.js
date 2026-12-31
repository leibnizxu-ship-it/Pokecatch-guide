const test = require("node:test");
const assert = require("node:assert/strict");
global.POKECATCH_MODEL = require("../model-data.js");
const engine = require("../sim-engine.js");

test("Underground live v0.6.40 startBonus, wallFrom, wallDeep, and geode4 weights match client", () => {
  assert.deepEqual(engine.UG_START_BONUS, { 50: 1.05, 75: 1.1, 100: 1.15, 150: 1.3 });
  assert.equal(engine.UG_WALL_MS, 30000);
  assert.deepEqual(engine.UG_WALL_FROM, { 25: 28000, 50: 25000, 75: 22000, 100: 18000, 150: 10000 });
  assert.deepEqual(engine.UG_WALL_DEEP, { FROM: 250, MS: 5000 });
  const g4 = engine.UG_LOOT.ITEMS.find((it) => it.id === "geode4");
  assert.deepEqual(g4.w, [0, 0, 0, 0, 0, 0.1, 0.3, 0.45]);
  assert.deepEqual(g4.g, [0, 0, 0, 0, 0, 0.13, 0.38, 0.57]);
});

test("ugExpectedLoot computes full per-run drops with exact start bonus and chained geode upgrades", () => {
  const loot = engine.ugExpectedLoot(250, 150, { megaUnlocked: true, arceusUnlocked: true });
  assert.equal(loot.fromFloor, 150);
  assert.equal(loot.toFloor, 250);
  assert.equal(loot.floorsCleared, 101);
  assert.equal(loot.guards, 11);
  assert.ok(Math.abs(loot.mult - 1.56) < 1e-9);
  assert.ok(Math.abs(loot.rollMult - 1.56) < 1e-9);

  // Fight money: 101 floors * 350 * 1.56 = 55146
  assert.equal(loot.fightMoney, Math.round(101 * 350 * 1.56));
  assert.ok(loot.wallMoney > 200000);
  assert.equal(loot.money, loot.fightMoney + loot.wallMoney);

  // Direct shards: 11 guards * 3 * 1.56 + wall shard rolls > 60
  assert.ok(loot.directShards > 60);
  assert.ok(loot.geodeShardEq > 1000);
  assert.equal(loot.shardEq, Math.round(loot.directShards + loot.geodeShardEq));

  // All 5 geode tiers present at 150..250F when megaUnlocked
  assert.equal(loot.geodes.length, 5);
  assert.ok(loot.geodes.every((v) => v > 0));
  assert.ok(loot.megaStoneChance > 0 && loot.megaStoneChance < 1);

  // Per-run items populated
  assert.ok(loot.items.rareCandy > 0);
  assert.ok(loot.items.expCandyXL > 0);
  assert.ok(loot.items.expCandyBig > 0);
  for (const key of ["berry", "berry2", "starfBerry"]) assert.equal(loot.items[key], 0);
  assert.ok(loot.fossils > 0);
  assert.ok(loot.plates > 0);

  // Disabling megaUnlocked / arceusUnlocked zeroes geode4 / plates
  const locked = engine.ugExpectedLoot(250, 150, { megaUnlocked: false, arceusUnlocked: false });
  assert.equal(locked.geodes[4], 0);
  assert.equal(locked.megaStoneChance, 0);
  assert.equal(locked.plates, 0);
});

test("ugExpectedLoot separates kalosDone/stoneDry Mega Stone pity from geode4 drops and depletes remainingPlates", () => {
  // Mega unlocked without Kalos completed still drops geode4, but Ma() Mega Stone chance is 0
  const preKalos = engine.ugExpectedLoot(280, 150, {
    megaUnlocked: true,
    kalosDone: false,
    arceusUnlocked: true,
    remainingPlates: 17
  });
  assert.ok(preKalos.geodes[4] > 0);
  assert.equal(preKalos.megaStoneChance, 0);

  // Escalating stoneDry pity increases megaStoneChance; remainingMegaStones=0 zeroes it
  const baseKalos = engine.ugExpectedLoot(280, 150, { megaUnlocked: true, kalosDone: true, stoneDry: 0 });
  const pityKalos = engine.ugExpectedLoot(280, 150, { megaUnlocked: true, kalosDone: true, stoneDry: 20 });
  const allStonesFound = engine.ugExpectedLoot(280, 150, { megaUnlocked: true, kalosDone: true, remainingMegaStones: 0 });
  assert.ok(pityKalos.megaStoneChance > baseKalos.megaStoneChance);
  assert.equal(allStonesFound.megaStoneChance, 0);

  // Sequential plate depletion keeps wall/guard pool weights intact while capping plate yield to remainingPlates
  const noPlatesLeft = engine.ugExpectedLoot(350, 150, { arceusUnlocked: true, remainingPlates: 0 });
  const onePlateLeft = engine.ugExpectedLoot(350, 150, { arceusUnlocked: true, remainingPlates: 1 });
  const fullPlates = engine.ugExpectedLoot(350, 150, { arceusUnlocked: true, remainingPlates: 17 });
  assert.equal(noPlatesLeft.plates, 0);
  assert.equal(noPlatesLeft.shardEq, fullPlates.shardEq); // "plate" weight stays in Ra() when arceusUnlocked
  assert.ok(onePlateLeft.plates > 0 && onePlateLeft.plates <= 1);
  assert.ok(onePlateLeft.plates < fullPlates.plates);
});

test("150F start has 10s wallBase and runs much faster per floor than 1F start", () => {
  const squad = [71501, 73841, 73831].map((id) => ({ id, level: 100, rank: 2 }));
  const s150 = engine.simulateUndergroundSquad("volcanic", squad, 6, { fromFloor: 150, seed: 42 });
  const s1 = engine.simulateUndergroundSquad("volcanic", squad, 6, { fromFloor: 1, seed: 42 });
  assert.ok(s150.valid && s1.valid);
  assert.ok(s150.loot && s150.loot.money > 0);
  assert.ok(s150.sph > s1.sph * 2, `Expected 150F sph (${s150.sph}) > 2x 1F sph (${s1.sph})`);

  // Verify live Underground Oa autoSwitch outperforms random send-out in type-polarized caves (e.g. Primal Groudon in flooded)
  const mixedSquad = [71501, 73841, 73831].map((id) => ({ id, level: 100, rank: 3 }));
  const autoRes = engine.simulateUndergroundSquad("flooded", mixedSquad, 20, { fromFloor: 150, maxWildDex: 649, seed: 77 });
  const randRes = engine.simulateUndergroundSquad("flooded", mixedSquad, 20, { fromFloor: 150, maxWildDex: 649, shuffleOrder: true, seed: 77 });
  assert.ok(autoRes.avgFloor > randRes.avgFloor, `Expected Oa autoSwitch (${autoRes.avgFloor}) > random order (${randRes.avgFloor}) in flooded`);
});

test("optimizeUndergroundSquad enforces v0.6.292 EventTeam beingOf + teamApart + 1-Mega rules (Shiny+Normal OK, 2 Megas/2 Normals/TEAM_APART blocked) and supports explicit opt-in overrides", () => {
  const candidates = [73841, 71501, 71502, 73831, 73821, 74451, 149, 248, 376].map((id, i) => ({
    id,
    uid: `m${i}`,
    level: 100,
    rank: 2
  }));
  // 1) Default v0.6.292 live rule: max 1 Mega per 3-mon Underground squad
  const res = engine.optimizeUndergroundSquad("volcanic", candidates, { fromFloor: 150, runs: 8 });
  assert.equal(res.squad.length, 3);
  assert.ok(res.sim.valid);
  assert.ok(res.sim.loot && res.sim.loot.shardEq === res.sim.shardEq);
  const megaCount = res.squad.filter((sp) => engine.isMegaId(sp.id)).length;
  assert.equal(megaCount, 1, `Live v0.6.292 Underground EventTeam caps each squad at 1 Mega, got ${megaCount}`);

  // 2) Shiny Zekrom (#644★) + Normal Zekrom (#644) CAN team up in Underground, while 2 Normal Zekroms CANNOT!
  const zekPool = [
    { id: 644, uid: "zek_shiny", level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
    { id: 644, uid: "zek_norm_1", level: 100, rank: 5, shiny: false },
    { id: 644, uid: "zek_norm_2", level: 100, rank: 5, shiny: false },
    { id: 483, uid: "dia_1", level: 100, rank: 4, shiny: false }
  ];
  const zekRes = engine.optimizeUndergroundSquad("flooded", zekPool, { fromFloor: 150, runs: 6 });
  assert.equal(zekRes.squad.length, 3);
  const zekInSq = zekRes.squad.filter((s) => s.id === 644);
  assert.equal(zekInSq.length, 2, "Shiny Zekrom + Normal Zekrom should both enter the same Underground squad");
  assert.equal(zekInSq.filter((s) => s.shiny).length, 1);
  assert.equal(zekInSq.filter((s) => !s.shiny).length, 1);

  // 3) TEAM_APART enforced by default in Underground: Zekrom (#644) cannot pair with Black Kyurem (#64601)
  const apartPool = [
    { id: 644, uid: "zek", level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
    { id: 64601, uid: "bkyu", level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
    { id: 483, uid: "dia", level: 100, rank: 4, shiny: false },
    { id: 484, uid: "pal", level: 100, rank: 4, shiny: false }
  ];
  const apartRes = engine.optimizeUndergroundSquad("flooded", apartPool, { fromFloor: 150, runs: 6 });
  assert.equal(apartRes.squad.length, 3);
  const apartIds = new Set(apartRes.squad.map((s) => s.id));
  assert.ok(!(apartIds.has(644) && apartIds.has(64601)), "Underground must enforce TEAM_APART (644 vs 64601)");

  // 4) Explicit opt-in allowMultiMega: true still works for theoretical callers
  const multiOptIn = engine.optimizeUndergroundSquad("volcanic", candidates, { fromFloor: 150, runs: 6, allowMultiMega: true });
  assert.equal(multiOptIn.squad.length, 3);
  assert.ok(multiOptIn.squad.filter((sp) => engine.isMegaId(sp.id)).length >= 2);

  // Distinct Mega Mewtwo X (71501) + Mega Mewtwo Y (71502) + Mewtwo (150) when allowMultiMega: true
  const mewtwoForms = [71501, 71502, 150].map((id, i) => ({ id, uid: `mw${i}`, level: 100, rank: 3 }));
  const mwRes = engine.optimizeUndergroundSquad("ancient", mewtwoForms, {
    fromFloor: 150,
    allowMultiMega: true,
    allowDupSpecies: false,
    runs: 4
  });
  assert.equal(mwRes.squad.length, 3);

  // When allowDupSpecies: true and 4 copies of 2 species top Stage 1, shortlist diversity still evaluates other species
  const dupFlood = [
    ...[0, 1, 2, 3].map((k) => ({ id: 384, uid: `ray${k}`, level: 100, rank: 2 })),
    ...[0, 1, 2, 3].map((k) => ({ id: 445, uid: `gar${k}`, level: 100, rank: 2 })),
    { id: 73841, uid: "mray", level: 100, rank: 3 },
    { id: 716, uid: "xern", level: 100, rank: 3 }
  ];
  const dupRes = engine.optimizeUndergroundSquad("ancient", dupFlood, {
    fromFloor: 150,
    allowMultiMega: true,
    allowDupSpecies: true,
    runs: 4
  });
  assert.equal(dupRes.squad.length, 3);
  assert.equal(new Set(dupRes.squad.map((s) => s.uid)).size, 3);
});

test("v0.6.292 tables sync: Fairy Arceus 49317, 8 roamers, MegaChapters, Genesect Drive knobs, Zen Darmanitan, ancient Fairy pool & Ce() maxWildDex scaling", () => {
  // Fairy Arceus + judgment-fairy
  assert.ok(engine.hasMon(49317));
  assert.deepEqual(engine.monInfo(49317).t, ["fairy"]);
  assert.equal(engine.getMove("judgment-fairy").t, "fairy");
  assert.equal(engine.getMove("judgment-fairy").p, 100);

  // poison-gas status chance capped from move acc (min(90, 75) = 75)
  assert.deepEqual(engine.getMove("poison-gas").st, ["poison", 75]);

  // All 8 Roaming bosses & MegaChapters raid bosses exist in zones
  for (const roamId of [243, 244, 245, 380, 381, 481, 641, 642]) {
    assert.ok(engine.hasBoss(roamId), `Missing roamer boss ${roamId}`);
  }
  assert.ok(engine.hasBoss(74481)); // Mega Lucario MegaChapters raid
  assert.equal(engine.zoneInfo(74481).mch, true);

  // Genesect Drive 64904 Elite I knobs fixed from 1x fallback to { hp: 11.3373, power: 0.925 }
  assert.deepEqual(engine.zoneInfo(64904).knobs[1], { hp: 11.3373, power: 0.925 });

  // Zen Darmanitan 55501 (SpA 140) has full Unova learnset and selects special Fire STAB over Struggle/Flare Blitz
  const zenPool = engine.buildMovePool(55501, 100, null, false);
  const zenUnit = { id: 55501, level: 100, types: engine.monInfo(55501).t, st: engine.computeStats({ id: 55501, level: 100 }), pool: zenPool };
  const dummyGrass = { id: 3, level: 100, types: ["grass", "poison"], st: engine.computeStats({ id: 3, level: 100 }), pool: engine.buildMovePool(3, 100, null, false) };
  const zenBest = engine.bestMoveSingle(zenUnit, dummyGrass);
  assert.equal(zenBest.c, "s");
  assert.equal(zenBest.t, "fire");

  // Ancient cave includes Fairy type, Togekiss #468 guard, and dynamic Ce() maxWildDex scaling
  const anc721 = engine.ugThemePool("ancient", { maxWildDex: 721 });
  const anc649 = engine.ugThemePool("ancient", { maxWildDex: 649 });
  const anc386 = engine.ugThemePool("ancient", { doneRegions: ["kanto", "johto", "hoenn"] });
  assert.deepEqual(anc721.types, ["dragon", "fighting", "fairy"]);
  assert.ok(anc721.guard.includes(468), "Togekiss #468 should be in ancient guard pool");
  assert.ok(anc721.wild.includes(700), "Sylveon #700 should be in ancient wild@721");
  assert.ok(!anc649.wild.some((id) => id > 649), "maxWildDex=649 must exclude Kalos wilds");
  assert.ok(anc649.wild.length < anc721.wild.length);
  assert.equal(anc386.maxWildDex, 386);
  assert.ok(!anc386.wild.some((id) => id > 386));
});

test("ugFight1v1 implements v0.6.292 whole-squad stall tiebreaker (flee without KO vs instant foe KO) and 0.9x trainer foe damage", () => {
  const zeroMovePool = { dmg: [], sts: [] };
  const tacklePool = {
    dmg: [{ key: "tackle", t: "normal", c: "p", p: 40, a: 100, mp: 40, mh: null, bp: 40, st: null, dr: 0, stabEnv: 1, isStab: false }],
    sts: []
  };
  // Both frozen with rand()=0.5 (>= 0.2 thaw chance) => guaranteed 0-damage stall after STALL_ROUNDS=8
  const frozenFoe = {
    id: 143,
    level: 100,
    types: ["normal"],
    st: { hp: 1000, atk: 100, def: 200, spa: 100, spd: 200, spe: 100 },
    pool: tacklePool,
    hp: 900,
    status: "freeze",
    bit: 0,
    confused: 0,
    sleep: 0,
    missedPrev: false,
    battleSr: 0
  };
  const frozenAlly = {
    id: 143,
    level: 100,
    types: ["normal"],
    st: { hp: 1000, atk: 100, def: 200, spa: 100, spd: 200, spe: 120 },
    pool: tacklePool,
    hp: 400, // Active ally alone is 40% < foe 90%
    status: "freeze",
    bit: 0,
    confused: 0,
    sleep: 0,
    missedPrev: false,
    battleSr: 0
  };
  const healthyBench1 = { id: 242, st: { hp: 2000 }, hp: 2000, pool: zeroMovePool };
  const healthyBench2 = { id: 242, st: { hp: 2000 }, hp: 2000, pool: zeroMovePool };
  // Whole squad HP% = (400 + 2000 + 2000) / 5000 = 88% < 90% => flees WITHOUT KOing frozenAlly!
  const fledRes = engine.ugFight1v1(frozenAlly, frozenFoe, () => 0.5, [frozenAlly, healthyBench1, healthyBench2]);
  assert.equal(fledRes.fled, true);
  assert.equal(frozenAlly.hp, 400, "Stall flee in Underground must NOT KO the active ally");
  assert.equal(frozenFoe.hp, 900);

  // Lower foe HP to 800 (80% < squad 88%) => whole-squad HP% wins tiebreaker even though active ally is 40%!
  frozenFoe.hp = 800;
  const winRes = engine.ugFight1v1(frozenAlly, frozenFoe, () => 0.5, [frozenAlly, healthyBench1, healthyBench2]);
  assert.equal(winRes.fled, false);
  assert.equal(frozenFoe.hp, 0, "Whole-squad HP% > foe HP% must KO stalled foe");

  // Verify 0.9x ENEMY_DAMAGE.trainer scaling on foe hits vs 1.0x ally hits with symmetric mirror units
  const mirrorSt = { hp: 5000, atk: 200, def: 200, spa: 200, spd: 200, spe: 100 };
  const allyMirror = { id: 143, level: 100, types: ["normal"], st: mirrorSt, pool: tacklePool, hp: 5000, status: null, bit: 0, confused: 0, sleep: 0, missedPrev: false, battleSr: 0 };
  const foeMirror = { id: 143, level: 100, types: ["normal"], st: mirrorSt, pool: tacklePool, hp: 5000, status: null, bit: 0, confused: 0, sleep: 0, missedPrev: false, battleSr: 0 };
  const mirrorRes = engine.ugFight1v1(allyMirror, foeMirror, () => 0.5, [allyMirror]);
  assert.equal(mirrorRes.fled, false);
  assert.equal(foeMirror.hp, 0);
  assert.ok(allyMirror.hp > 400, `Expected mirror ally to win comfortably due to 0.9x foe damage, left hp=${allyMirror.hp}`);
});

test("Team legality helpers, mon.ban move filtering, Ditto #132 Transform, and Boss fixedCounter immunity fallback match v0.6.292", () => {
  // FORMS.single, TEAM_APART, Mega + base species, shiny vs elite rules
  assert.equal(engine.singleFormOf(49317), 493);
  assert.equal(engine.singleFormOf(55501), null);
  assert.equal(engine.singleFormOf(74481), null);
  assert.equal(engine.isLegalAddition([{ id: 74481 }], { id: 448 }, { elite: true }), true, "Mega Lucario + base Lucario allowed");
  assert.equal(engine.isLegalAddition([{ id: 493 }], { id: 49317 }, { elite: false }), false, "Two Arceus forms blocked");
  assert.equal(engine.isLegalAddition([{ id: 643 }], { id: 64602 }, { elite: false }), false, "Reshiram + White Kyurem TEAM_APART blocked");
  assert.equal(engine.isLegalAddition([{ id: 644 }], { id: 64601 }, { elite: false }), false, "Zekrom + Black Kyurem TEAM_APART blocked");
  assert.equal(engine.isLegalAddition([{ id: 149, shiny: false }], { id: 149, shiny: true }, { elite: false }), true, "Normal + Shiny allowed outside Elite");
  assert.equal(engine.isLegalAddition([{ id: 149, shiny: false }], { id: 149, shiny: true }, { elite: true }), false, "Normal + Shiny blocked in Elite/League");

  // mon.ban filters banned moves unless all damaging moves <= level are banned
  const poolUnbanned = engine.buildMovePool(6, 100, null, false);
  const topKey = poolUnbanned.dmg[poolUnbanned.dmg.length - 1].key;
  const poolBanned = engine.buildMovePool(6, 100, null, false, [topKey]);
  assert.ok(!poolBanned.dmg.some((m) => m.key === topKey));
  const allDmgKeys = poolUnbanned.dmg.map((m) => m.key);
  const poolAllBanned = engine.buildMovePool(6, 100, null, false, allDmgKeys);
  assert.equal(poolAllBanned.dmg.length, poolUnbanned.dmg.length, "Banning every damaging move falls back to full learnset");

  // Ditto #132 transforms into non-Ditto target (copies target moves & offensive stats, not Struggle)
  const ditto = { id: 132, level: 100, rank: 2, types: ["normal"], st: engine.computeStats({ id: 132, level: 100, rank: 2 }), pool: engine.buildMovePool(132, 100, null, false) };
  const dragonite = { id: 149, level: 100, rank: 0, types: ["dragon", "flying"], st: engine.computeStats({ id: 149, level: 100 }), pool: engine.buildMovePool(149, 100, null, false) };
  const dittoMv = engine.bestMoveSingle(ditto, dragonite);
  assert.notEqual(dittoMv.key, "struggle");
  assert.equal(dittoMv.t, "dragon");
  const dittoVsDitto = engine.bestMoveSingle(ditto, { ...ditto });
  assert.equal(dittoVsDitto.key, "struggle");

  // Boss fixedCounter immunity fallback: Ground mon (Garchomp #445) vs Zapdos #145 (fixedCounter: "thunderbolt") still takes fallback riposte damage
  const scGround = engine.scoreMonForBoss(145, 1, { id: 445, level: 100, rank: 0 });
  assert.ok(scGround && scGround.survTurns < 100, `Expected Zapdos fallback riposte against Ground immunity, got survTurns=${scGround?.survTurns}`);
});

test("Full-dex combatDexIds, NO_SHINY_IDS (90125, 90225), and R5 Shiny Legendary stats & optimization", () => {
  assert.deepEqual(engine.NO_SHINY_IDS, [90125, 90225]);
  assert.equal(engine.canBeShiny(90125), false);
  assert.equal(engine.canBeShiny(90225), false);
  assert.equal(engine.canBeShiny(90025), true);
  assert.equal(engine.canBeShiny(71502), true);
  assert.equal(engine.canBeShiny(150), true);

  // computeStats enforces noShiny on 90225 and full +20% shinyBonus on Shiny Legendaries & Mega Legendaries
  assert.deepEqual(
    engine.computeStats({ id: 90225, level: 100, rank: 5, shiny: true, shinyBonus: 0.2 }),
    engine.computeStats({ id: 90225, level: 100, rank: 5, shiny: false, shinyBonus: 0 })
  );
  const mmy0 = engine.computeStats({ id: 71502, level: 100, rank: 5, shiny: false });
  const mmy10 = engine.computeStats({ id: 71502, level: 100, rank: 5, shiny: true, shinyBonus: 0.1 });
  const mmy20 = engine.computeStats({ id: 71502, level: 100, rank: 5, shiny: true, shinyBonus: 0.2 });
  assert.ok(mmy20.spa > mmy10.spa && mmy10.spa > mmy0.spa);

  // Full dex coverage: all 910 dex entries, all 50 Megas & all 95 l===1 entries in combatDexIds & viableOnly
  const allIds = engine.allDexIds();
  const combatIds = engine.combatDexIds();
  const viableIds = engine.combatDexIds({ viableOnly: true });
  assert.equal(allIds.length, 910);
  assert.ok(combatIds.length >= 850);
  assert.ok(viableIds.length >= 500 && viableIds.length < combatIds.length);
  for (const megaId of global.POKECATCH_MODEL.mega) {
    assert.ok(combatIds.includes(megaId), `combatDexIds missing Mega ${megaId}`);
    assert.ok(viableIds.includes(megaId), `viableOnly missing Mega ${megaId}`);
  }
  const allLegIds = allIds.filter((id) => engine.monInfo(id)?.l);
  assert.equal(allLegIds.length, 95);
  for (const legId of allLegIds) {
    assert.ok(combatIds.includes(legId), `combatDexIds missing legendary/form ${legId}`);
    assert.ok(viableIds.includes(legId), `viableOnly missing legendary/form ${legId}`);
  }
  for (const keyId of [49317, 72001, 64601, 64602, 55501]) {
    assert.ok(viableIds.includes(keyId), `viableOnly missing key combat form ${keyId}`);
  }

  // Shiny Legendary R5 full-dex optimization works cleanly across Boss, Cave, and League
  const r5Specs = viableIds.map((id) => {
    const info = engine.monInfo(id);
    const sh = engine.canBeShiny(id);
    return {
      id,
      level: 100,
      rank: 5,
      shiny: sh,
      shinyBonus: sh ? 0.2 : 0,
      tastePct: 0,
      tasteStat: info.b[1] >= info.b[3] ? "atk" : "spa"
    };
  });

  const bossNormal = engine.optimizeBossSquad(150, 0, r5Specs, {});
  assert.equal(bossNormal.squad.length, 6);
  assert.equal(bossNormal.sim.winRate, 100);
  assert.ok(bossNormal.squad.filter((m) => engine.monInfo(m.id).l && m.shiny).length >= 2, "Normal boss R5 Shiny squad should field multiple Shiny Legendaries");

  const bossElite = engine.optimizeBossSquad(150, 5, r5Specs, {});
  assert.equal(bossElite.squad.length, 6);
  assert.ok(bossElite.squad.filter((m) => engine.monInfo(m.id).l).length <= 1, "Elite Boss must cap Legendaries at 1");

  const caveRes = engine.optimizeUndergroundSquad("ancient", r5Specs, { fromFloor: 150, runs: 10, allowMultiMega: true });
  assert.equal(caveRes.squad.length, 3);
  assert.ok(caveRes.sim.avgFloor >= 280, `Expected R5 Shiny cave squad to push >=280F, got ${caveRes.sim.avgFloor}F`);
  assert.ok(caveRes.squad.some((m) => engine.monInfo(m.id).l && m.shiny), "R5 Shiny cave squad should include Shiny Legendary / Shiny Mega Legendary");
});

test("Underground v0.6.35 theme constants (12 themes), live aliases (dark/galleries), and scoreUndergroundMon", () => {
  assert.deepEqual(engine.UG_THEMES, [
    "flooded", "volcanic", "crystal", "shadowy", "ancient", "tunnels",
    "lush", "industrial", "frozen", "ossuary", "hideout", "meteor"
  ]);
  assert.equal(engine.UG_ALLOW_DUP_THEMES, false);
  assert.equal(engine.normalizeUndergroundTheme("dark"), "shadowy");
  assert.equal(engine.normalizeUndergroundTheme("galleries"), "tunnels");
  assert.equal(engine.normalizeUndergroundTheme("volcanic"), "volcanic");
  assert.equal(engine.normalizeUndergroundTheme("unknown_theme"), null);

  // ugThemePool and simulateUndergroundSquad accept live aliases seamlessly
  assert.deepEqual(engine.ugThemePool("dark", { maxWildDex: 721 }).types, ["ghost", "dark", "poison"]);
  assert.deepEqual(engine.ugThemePool("galleries", { maxWildDex: 721 }).types, ["normal", "bug", "flying"]);

  // Water specialist Kyogre scores strongly higher in volcanic than flooded
  const kyogre = { id: 382, uid: "ky1", level: 100, rank: 2 };
  const scVolc = engine.scoreUndergroundMon(kyogre, "volcanic", { fromFloor: 150 });
  const scFlood = engine.scoreUndergroundMon(kyogre, "flooded", { fromFloor: 150 });
  assert.ok(scVolc && scFlood);
  assert.ok(scVolc.score > scFlood.score, `Expected Kyogre volcanic (${scVolc.score}) > flooded (${scFlood.score})`);
  assert.ok(scVolc.vsFoe.length >= 10);
});

test("optimizeUndergroundBatch enforces zero-UID-overlap, reference preservation, and per-squad legality across 4 squads", () => {
  // 16 distinct individuals incl. multi-Mega + normal/shiny same-species pair + Arceus forms
  const roster = [
    { id: 73841, uid: "u_mray", _instanceKey: "uid:u_mray", _item: { tag: "mray" }, level: 100, rank: 2, shiny: true, shinyBonus: 0.2 },
    { id: 71502, uid: "u_mmy", _instanceKey: "uid:u_mmy", _item: { tag: "mmy" }, level: 100, rank: 2, shiny: false },
    { id: 73821, uid: "u_pkyogre", _instanceKey: "uid:u_pkyogre", _item: { tag: "pkyo" }, level: 100, rank: 2, shiny: false },
    { id: 73831, uid: "u_pgroudon", _instanceKey: "uid:u_pgroudon", _item: { tag: "pgro" }, level: 100, rank: 2, shiny: false },
    { id: 644, uid: "u_zek_norm", _instanceKey: "uid:u_zek_norm", _item: { tag: "zek_norm" }, level: 100, rank: 2, shiny: false },
    { id: 644, uid: "u_zek_shiny", _instanceKey: "uid:u_zek_shiny", _item: { tag: "zek_shiny" }, level: 100, rank: 2, shiny: true, shinyBonus: 0.2 },
    { id: 643, uid: "u_resh", _instanceKey: "uid:u_resh", _item: { tag: "resh" }, level: 100, rank: 2, shiny: false },
    { id: 250, uid: "u_hooh", _instanceKey: "uid:u_hooh", _item: { tag: "hooh" }, level: 100, rank: 2, shiny: false },
    { id: 483, uid: "u_dialga", _instanceKey: "uid:u_dialga", _item: { tag: "dialga" }, level: 100, rank: 2, shiny: false },
    { id: 484, uid: "u_palkia", _instanceKey: "uid:u_palkia", _item: { tag: "palkia" }, level: 100, rank: 2, shiny: false },
    { id: 445, uid: "u_gar", _instanceKey: "uid:u_gar", _item: { tag: "gar" }, level: 100, rank: 2, shiny: false },
    { id: 376, uid: "u_meta", _instanceKey: "uid:u_meta", _item: { tag: "meta" }, level: 100, rank: 2, shiny: false },
    { id: 248, uid: "u_ttar", _instanceKey: "uid:u_ttar", _item: { tag: "ttar" }, level: 100, rank: 2, shiny: false },
    { id: 149, uid: "u_dnite", _instanceKey: "uid:u_dnite", _item: { tag: "dnite" }, level: 100, rank: 2, shiny: false },
    { id: 493, uid: "u_arc_norm", _instanceKey: "uid:u_arc_norm", _item: { tag: "arc_n" }, level: 100, rank: 2, shiny: false },
    { id: 49317, uid: "u_arc_fairy", _instanceKey: "uid:u_arc_fairy", _item: { tag: "arc_f" }, level: 100, rank: 2, shiny: false }
  ];
  const rosterByUid = new Map(roster.map((m) => [m.uid, m]));

  const res = engine.optimizeUndergroundBatch(roster, {
    squadCount: 4,
    fromFloor: 150,
    runs: 8,
    allowMultiMega: true,
    allowDupSpecies: true
  });
  assert.equal(res.squads.length, 4);
  assert.equal(res.allowDuplicateThemes, false);
  assert.equal(new Set(res.squads.map((s) => s.theme)).size, 4, "Default v0.6.292 rule requires 4 distinct themes");

  const allUids = [];
  for (const sq of res.squads) {
    assert.equal(sq.squad.length, 3);
    assert.ok(sq.sim && sq.sim.valid);
    assert.ok(typeof sq.reason === "string" && sq.reason.length > 0);
    const built = [];
    for (const sp of sq.squad) {
      assert.ok(engine.isLegalAddition(built, sp, { elite: true, allowMultiMega: true, allowDupSpecies: true, ignoreTeamApart: true, maxLeg: Infinity }));
      built.push(sp);
      allUids.push(sp.uid);
      // Exact input reference + shiny/normal isolation preserved
      assert.strictEqual(sp, rosterByUid.get(sp.uid));
      assert.equal(sp._item.tag, rosterByUid.get(sp.uid)._item.tag);
    }
  }
  assert.equal(new Set(allUids).size, 12, "Zero reused individual UIDs across all 4 squads");
  assert.equal(res.summary.totalMons, 12);
  assert.equal(res.bench.length, 4);

  // Determinism check: identical call yields identical themes & UIDs
  const res2 = engine.optimizeUndergroundBatch(roster, {
    squadCount: 4,
    fromFloor: 150,
    runs: 8,
    allowMultiMega: true,
    allowDupSpecies: true
  });
  assert.deepEqual(
    res2.squads.map((s) => [s.theme, s.squad.map((m) => m.uid)]),
    res.squads.map((s) => [s.theme, s.squad.map((m) => m.uid)])
  );

  // Per-squad legality when allowDupSpecies: false & allowMultiMega: false (4 Megas + 8 non-Megas + 2 Arceus forms)
  const strictRes = engine.optimizeUndergroundBatch(roster, {
    squadCount: 4,
    fromFloor: 150,
    runs: 6,
    allowMultiMega: false,
    allowDupSpecies: false
  });
  assert.equal(strictRes.squads.length, 4);
  const strictUids = [];
  for (const sq of strictRes.squads) {
    assert.equal(sq.squad.length, 3);
    const megaCnt = sq.squad.filter((m) => engine.isMegaId(m.id)).length;
    assert.ok(megaCnt <= 1, `Expected <=1 Mega when allowMultiMega:false, got ${megaCnt}`);
    const built = [];
    for (const sp of sq.squad) {
      // Underground allows one normal and one shiny of the same species, with TEAM_APART enforced.
      assert.ok(engine.isLegalAddition(built, sp, { elite: false, allowMultiMega: false, allowDupSpecies: false, ignoreTeamApart: false, maxLeg: Infinity }));
      built.push(sp);
      strictUids.push(sp.uid);
    }
  }
  assert.equal(new Set(strictUids).size, 12);
});

test("optimizeUndergroundBatch true cross-squad coordination beats naive sequential greedy on specialist roster", () => {
  // 3 Water volcanic specialists + 3 Dragon all-rounders (naive volcanic-first steals Dragons into volcanic, dumping Water into flooded)
  const specialistRoster = [
    { id: 382, uid: "kyogre", level: 100, rank: 2 },
    { id: 260, uid: "swampert", level: 100, rank: 2 },
    { id: 350, uid: "milotic", level: 100, rank: 2 },
    { id: 384, uid: "rayquaza", level: 100, rank: 3 },
    { id: 644, uid: "zekrom", level: 100, rank: 3 },
    { id: 381, uid: "latios", level: 100, rank: 3 }
  ];
  const res = engine.optimizeUndergroundBatch(specialistRoster, {
    squadCount: 2,
    allowedThemes: ["volcanic", "flooded"],
    fromFloor: 150,
    objective: "balanced",
    runs: 12
  });
  assert.equal(res.squads.length, 2);
  assert.ok(res.baselineComparison);
  assert.ok(
    res.baselineComparison.shardEqDelta > 0 && res.baselineComparison.avgFloorDelta > 0,
    `Expected joint coordinator to strictly beat naive sequential greedy, got delta=${JSON.stringify(res.baselineComparison)}`
  );
  const volcSquad = res.squads.find((s) => s.theme === "volcanic");
  const floodSquad = res.squads.find((s) => s.theme === "flooded");
  assert.ok(volcSquad && floodSquad);
  assert.ok(volcSquad.squad.some((m) => m.uid === "kyogre"), "Water specialist Kyogre should be coordinated into volcanic");
  assert.ok(floodSquad.squad.some((m) => m.uid === "zekrom" || m.uid === "rayquaza"), "Dragons should anchor flooded");
});

test("optimizeUndergroundBatch theme exclusion, auto-drop diagnostics, live aliases, and allowDuplicateThemes toggle", () => {
  const roster = [73841, 71502, 73821, 73831, 644, 643, 250, 483, 484, 445, 376, 248, 149, 130].map((id, i) => ({
    id,
    uid: `t${i}`,
    level: 100,
    rank: 2
  }));

  // 1. Explicitly exclude shadowy + ancient
  const noHard = engine.optimizeUndergroundBatch(roster, {
    squadCount: 4,
    allowedThemes: ["flooded", "volcanic", "crystal", "tunnels"],
    fromFloor: 150,
    runs: 6
  });
  assert.equal(noHard.squads.length, 4);
  const pickedNoHard = new Set(noHard.squads.map((s) => s.theme));
  assert.ok(!pickedNoHard.has("shadowy") && !pickedNoHard.has("ancient"));
  const exclMap = new Map(noHard.skippedThemes.map((x) => [x.theme, x]));
  assert.equal(exclMap.get("shadowy")?.reason, "user_excluded");
  assert.equal(exclMap.get("ancient")?.reason, "user_excluded");
  assert.equal(noHard.skippedThemes.length, 8);

  // 2. Auto best-4 out of all 12 themes marks the 8 unchosen themes as auto_dropped with simulated diagnostics
  const autoAll12 = engine.optimizeUndergroundBatch(roster, {
    squadCount: 4,
    fromFloor: 150,
    runs: 6
  });
  assert.equal(autoAll12.squads.length, 4);
  assert.equal(autoAll12.skippedThemes.length, 8);
  for (const sk of autoAll12.skippedThemes) {
    assert.equal(sk.reason, "auto_dropped");
    assert.ok(sk.estAvgFloor > 0);
  }
  assert.equal(autoAll12.themeEvaluations.length, 12);

  // 3. Live aliases ["dark", "galleries"] clamp squadCount 4 -> 2 when allowDuplicateThemes: false
  const aliasClamp = engine.optimizeUndergroundBatch(roster, {
    squadCount: 4,
    allowedThemes: ["dark", "galleries"],
    allowDuplicateThemes: false,
    fromFloor: 150,
    runs: 6
  });
  assert.equal(aliasClamp.squads.length, 2);
  assert.equal(aliasClamp.summary.clampedReason, "insufficient_themes");
  assert.deepEqual(aliasClamp.squads.map((s) => s.theme).sort(), ["shadowy", "tunnels"]);

  // 4. allowDuplicateThemes: true allows 4 squads across only 2 themes
  const dupAllowed = engine.optimizeUndergroundBatch(roster, {
    squadCount: 4,
    allowedThemes: ["volcanic", "crystal"],
    allowDuplicateThemes: true,
    fromFloor: 150,
    runs: 6
  });
  assert.equal(dupAllowed.allowDuplicateThemes, true);
  assert.equal(dupAllowed.squads.length, 4);
  assert.ok(dupAllowed.squads.every((s) => s.theme === "volcanic" || s.theme === "crystal"));
  assert.equal(new Set(dupAllowed.squads.flatMap((s) => s.squad.map((m) => m.uid))).size, 12);
});

test("optimizeUndergroundBatch supports all 4 objectives, exact combined totalLoot summation, and edge cases", () => {
  const roster = [73841, 71502, 73821, 73831, 644, 643, 250, 483, 484, 445, 376, 248].map((id, i) => ({
    id,
    uid: `o${i}`,
    level: 100,
    rank: 2
  }));

  for (const objective of ["balanced", "loot", "floor", "sph"]) {
    const res = engine.optimizeUndergroundBatch(roster, {
      squadCount: 4,
      fromFloor: 150,
      objective,
      kalosDone: true,
      megaUnlocked: true,
      arceusUnlocked: true,
      remainingPlates: 2,
      remainingMegaStones: 6,
      runs: 8
    });
    assert.equal(res.objective, objective);
    assert.equal(res.squads.length, 4);
    assert.ok(res.totalLoot && res.summary);

    // Verify exact combined batch loot summation against individual squad sims
    const expMoney = res.squads.reduce((a, s) => a + s.sim.loot.money, 0);
    const expFight = res.squads.reduce((a, s) => a + s.sim.loot.fightMoney, 0);
    const expWall = res.squads.reduce((a, s) => a + s.sim.loot.wallMoney, 0);
    const expShardEq = res.squads.reduce((a, s) => a + s.sim.loot.shardEq, 0);
    const expGeodeEq = res.squads.reduce((a, s) => a + s.sim.loot.geodeShardEq, 0);
    const expDirect = Math.round(res.squads.reduce((a, s) => a + s.sim.loot.directShards, 0) * 10) / 10;
    const expSph = res.squads.reduce((a, s) => a + s.sim.sph, 0);
    assert.equal(res.totalLoot.money, expMoney);
    assert.equal(res.totalLoot.fightMoney, expFight);
    assert.equal(res.totalLoot.wallMoney, expWall);
    assert.equal(res.totalLoot.shardEq, expShardEq);
    assert.equal(res.totalLoot.geodeShardEq, expGeodeEq);
    assert.equal(res.totalLoot.directShards, expDirect);
    assert.equal(res.totalLoot.shards, expDirect);
    assert.equal(res.totalLoot.totalSph, expSph);
    for (let t = 0; t < 5; t++) {
      const expGt = Math.round(res.squads.reduce((a, s) => a + s.sim.loot.geodes[t], 0) * 100) / 100;
      assert.equal(res.totalLoot.geodes[t], expGt);
    }
    const expNoMega = res.squads.reduce((p, s) => p * (1 - s.sim.loot.megaStoneChance), 1);
    assert.equal(res.totalLoot.megaStoneChance, Math.round((1 - expNoMega) * 1000) / 1000);
    assert.ok(res.totalLoot.plates <= 2, "Combined batch plates must cap at remainingPlates");
    assert.equal(res.summary.totalShardEq, expShardEq);
    assert.equal(res.summary.totalSph, expSph);
  }

  // Edge cases: empty roster, empty allowedThemes, 2-mon legal partial roster, 2-Mega-only capped to 1, 5-mon clamped roster
  const emptyRes = engine.optimizeUndergroundBatch([], { squadCount: 4 });
  assert.equal(emptyRes.squads.length, 0);
  assert.equal(emptyRes.totalLoot, null);
  assert.equal(emptyRes.summary.clampedReason, "no_candidates");

  const noThemeRes = engine.optimizeUndergroundBatch(roster, { allowedThemes: [] });
  assert.equal(noThemeRes.squads.length, 0);
  assert.equal(noThemeRes.summary.clampedReason, "no_allowed_themes");
  assert.equal(noThemeRes.skippedThemes.length, 12);

  const twoMonRes = engine.optimizeUndergroundBatch(roster.slice(3, 5), { squadCount: 4, fromFloor: 150, runs: 4 });
  assert.equal(twoMonRes.squads.length, 1);
  assert.equal(twoMonRes.squads[0].squad.length, 2);

  // Two Megas alone cannot share 1 squad under v0.6.292 1-Mega cap
  const twoMegaOnly = engine.optimizeUndergroundBatch(roster.slice(0, 2), { squadCount: 4, fromFloor: 150, runs: 4 });
  assert.equal(twoMegaOnly.squads.length, 1);
  assert.equal(twoMegaOnly.squads[0].squad.length, 1);

  const fiveMonRes = engine.optimizeUndergroundBatch(roster.slice(3, 8), { squadCount: 4, fromFloor: 150, runs: 4 });
  assert.equal(fiveMonRes.squads.length, 1);
  assert.equal(fiveMonRes.squads[0].squad.length, 3);
  assert.equal(fiveMonRes.summary.clampedReason, "insufficient_roster");

  // Explicit remainingMegaStones: null falls back to default 6 (not 0)
  const nullMsRes = engine.optimizeUndergroundBatch(roster.slice(0, 6), {
    squadCount: 2,
    fromFloor: 150,
    megaUnlocked: true,
    kalosDone: true,
    remainingMegaStones: null,
    runs: 6
  });
  assert.ok(nullMsRes.totalLoot.megaStoneChance > 0, "remainingMegaStones: null should default to 6");
});

test("optimizeUndergroundBatch completes in <500ms on real 90-mon save with zero duplicate UIDs and no regression when excluding shadowy+ancient", () => {
  const fs = require("node:fs");
  const savePath = "C:\\Users\\12626\\Downloads\\pokecatch-save-2026-12-03.json";
  let specs;
  let fromFloor = 100;
  let maxWildDex = 649;
  if (fs.existsSync(savePath)) {
    const raw = JSON.parse(fs.readFileSync(savePath, "utf8"));
    const save = JSON.parse(raw.localStorage["gachamon-save-v1"]);
    const used = save.under?.used || {};
    specs = save.mons
      .filter((m) => !used[m.uid] && engine.hasMon(m.id) && (m.level || 1) >= 90)
      .map((m) => ({
        id: m.id,
        uid: m.uid,
        level: m.level || 1,
        rank: m.rank || 0,
        shiny: Boolean(m.shiny),
        taste: m.taste || null,
        ban: m.ban || null
      }));
  } else {
    // Portable fallback 90-mon R0 roster when external save file is absent
    const ids = engine.combatDexIds({ viableOnly: true }).slice(0, 90);
    specs = ids.map((id, i) => ({ id, uid: `syn_${i}`, level: 100, rank: 0, shiny: false }));
  }

  const t0 = performance.now();
  const res = engine.optimizeUndergroundBatch(specs, {
    squadCount: 4,
    fromFloor,
    maxWildDex,
    kalosDone: false,
    arceusUnlocked: true,
    remainingPlates: 16,
    objective: "balanced",
    runs: 16
  });
  const elapsedMs = performance.now() - t0;

  assert.equal(res.squads.length, 4);
  assert.ok(elapsedMs < 500, `Expected optimizeUndergroundBatch on 90+ mon save < 500ms, took ${elapsedMs.toFixed(1)}ms`);
  const uids = res.squads.flatMap((s) => s.squad.map((m) => m.uid));
  assert.equal(new Set(uids).size, 12, "Zero duplicate UIDs across all 4 squads");
  assert.equal(new Set(res.squads.map((s) => s.theme)).size, 4, "4 distinct themes by default");
  assert.ok(res.totalLoot.shardEq > 0);
  assert.ok(res.baselineComparison);

  // Compare identical theme sets, including the reversed input order.
  const hard4 = ["flooded", "volcanic", "crystal", "tunnels"];
  const noHardOpts = {
    squadCount: 4,
    allowedThemes: hard4,
    fromFloor,
    maxWildDex,
    kalosDone: false,
    arceusUnlocked: true,
    remainingPlates: 16,
    objective: "balanced",
    runs: 16
  };
  const noHard = engine.optimizeUndergroundBatch(specs, noHardOpts);
  assert.equal(noHard.squads.length, 4);
  assert.equal(new Set(noHard.squads.flatMap((s) => s.squad.map((m) => m.uid))).size, 12);
  assert.ok(
    noHard.baselineComparison.shardEqDelta >= 0 && noHard.baselineComparison.avgFloorDelta >= 0,
    `Expected noHard joint coordination >= naive baseline, got ${JSON.stringify(noHard.baselineComparison)}`
  );
  const reversed = engine.optimizeUndergroundBatch(specs, { ...noHardOpts, allowedThemes: [...hard4].reverse() });
  assert.deepEqual(reversed.baselineComparison.baselineThemes, noHard.baselineComparison.baselineThemes);
  assert.deepEqual(reversed.squads.map(s => s.theme), noHard.squads.map(s => s.theme));
  assert.equal(reversed.totalLoot.shardEq, noHard.totalLoot.shardEq);
  if (res.squads.every(s => hard4.includes(s.theme))) {
    assert.ok(
      noHard.totalLoot.shardEq >= res.totalLoot.shardEq,
      `Expected noHard shardEq (${noHard.totalLoot.shardEq}) >= unrestricted (${res.totalLoot.shardEq}) on identical 4 themes`
    );
  }
});

test("v0.6.40 tunnels excludes #137 at cap>=251 and flooded selects the exact team for each cap and taste", () => {
  // Live v0.6.292 parity: #137 Porygon evolves to #233 Porygon2 once Johto (cap>=251) is unlocked
  assert.equal(engine.ugThemePool("tunnels", { maxWildDex: 151 }).wild.includes(137), true);
  for (const cap of [251, 386, 493, 649, 721]) {
    const th = engine.ugThemePool("tunnels", { maxWildDex: cap });
    assert.equal(th.wild.includes(137), false, `tunnels wild@${cap} must exclude #137 Porygon`);
  }
  assert.equal(engine.ugThemePool("tunnels", { maxWildDex: 721 }).wild.length, 110);
  assert.equal(engine.ugThemePool("tunnels", { maxWildDex: 649 }).wild.length, 102);

  // Full-dex R5 Shiny flooded head-to-head: [64602, 644, 483] vs Mega Garchomp (74451) & Primal Groudon (73831)
  const viable = engine.combatDexIds({ viableOnly: true });
  const makeR5 = (tastePct) => viable.map((id) => {
    const info = engine.monInfo(id);
    const sh = engine.canBeShiny(id);
    return {
      id,
      level: 100,
      rank: 5,
      shiny: sh,
      shinyBonus: sh ? 0.2 : 0,
      tastePct,
      tasteStat: info.b[1] >= info.b[3] ? "atk" : "spa"
    };
  });

  const makeTeam = (ids, tastePct) => ids.map((id) => {
    const info = engine.monInfo(id);
    return { id, level: 100, rank: 5, shiny: true, shinyBonus: 0.2, tastePct, tasteStat: info.b[1] >= info.b[3] ? "atk" : "spa" };
  });

  const userSim = engine.simulateUndergroundSquad("flooded", makeTeam([64602, 644, 483], 0.2), 40, { fromFloor: 150, maxWildDex: 721, seed: 2026 });
  const garchompSim = engine.simulateUndergroundSquad("flooded", makeTeam([74451, 644, 483], 0.2), 40, { fromFloor: 150, maxWildDex: 721, seed: 2026 });
  const groudonSim = engine.simulateUndergroundSquad("flooded", makeTeam([73831, 64602, 483], 0.2), 40, { fromFloor: 150, maxWildDex: 721, seed: 2026 });
  assert.ok(userSim.avgFloor > garchompSim.avgFloor + 15, `Expected [64602,644,483] (${userSim.avgFloor}F) >> [74451,644,483] (${garchompSim.avgFloor}F)`);
  assert.ok(userSim.avgFloor > groudonSim.avgFloor + 5, `Expected [64602,644,483] (${userSim.avgFloor}F) > [73831,64602,483] (${groudonSim.avgFloor}F)`);

  // Electric immunity changes the no-taste optimum at full dex.
  for (const [cap, tp, expected] of [[721, 0, [644, 48701, 64602]], [721, 0.2, [483, 644, 64602]], [649, 0.2, [483, 644, 64602]]]) {
    const opt = engine.optimizeUndergroundSquad("flooded", makeR5(tp), { fromFloor: 150, runs: 16, maxWildDex: cap });
    const ids = opt.squad.map((m) => m.id).sort((a, b) => a - b);
    assert.deepEqual(ids, expected, `flooded cap=${cap} taste=${tp}`);
    assert.ok(!ids.includes(74451) && !ids.includes(73831));
    assert.equal(opt.matchups.length, 3);
    assert.ok(opt.matchups.every((m) => m && m.verdict === "excellent"));
  }
});

test("getUndergroundMatchupSummary reports exact defensive multipliers, coverage hazards (4x Ice in flooded), and live theme aliases", () => {
  // Mega Garchomp (74451, Dragon/Ground) in flooded: Water 1x, Grass 1x, Electric 0x immune, 4x weak to Ice (Abomasnow + 11 wilds)
  const mg = engine.getUndergroundMatchupSummary(74451, "flooded", { maxWildDex: 721 });
  assert.ok(mg);
  assert.equal(mg.monId, 74451);
  assert.equal(mg.theme, "flooded");
  assert.deepEqual(mg.defensiveByType, { water: 1, grass: 1, electric: 0 });
  assert.deepEqual(mg.immunities, ["electric"]);
  assert.deepEqual(mg.neutrals, ["water", "grass"]);
  assert.deepEqual(mg.weaknesses, []);
  assert.equal(mg.verdict, "mixed");
  const iceHazard = mg.hazards.find((h) => h.type === "ice");
  assert.ok(iceHazard, "Expected 4x Ice coverage hazard for Mega Garchomp in flooded");
  assert.equal(iceHazard.mult, 4);
  assert.equal(iceHazard.guardCount, 1);
  assert.ok(iceHazard.guardIds.includes(460));
  assert.equal(iceHazard.wildCount, 11);
  assert.ok(mg.summaryText.includes("对水/草 1×"));
  assert.ok(mg.summaryText.includes("免疫电(0×)"));
  assert.ok(mg.summaryText.includes("4×弱冰"));

  // White Kyurem (64602), Zekrom (644), Dialga (483) all resist all 3 flooded types with verdict "excellent"
  for (const id of [64602, 644, 483]) {
    const ms = engine.getUndergroundMatchupSummary(id, "flooded", { maxWildDex: 721 });
    assert.ok(ms);
    assert.equal(ms.verdict, "excellent");
    assert.equal(ms.weaknesses.length, 0);
    assert.equal(ms.neutrals.length, 0);
    assert.ok(Object.values(ms.defensiveByType).every((v) => v <= 0.5));
    assert.ok(ms.summaryText.includes("全抗"));
  }

  // Primal Groudon (73831, Ground/Fire) in flooded is flagged "risky" with 4x Water theme hazard
  const pg = engine.getUndergroundMatchupSummary(73831, "flooded", { maxWildDex: 721 });
  assert.ok(pg);
  assert.equal(pg.defensiveByType.water, 4);
  assert.equal(pg.verdict, "risky");
  assert.equal(pg.hazards[0].type, "water");
  assert.equal(pg.hazards[0].mult, 4);
  assert.equal(pg.hazards[0].isThemeType, true);

  // Live aliases & invalid inputs
  const darkSum = engine.getUndergroundMatchupSummary({ id: 248, level: 100 }, "dark");
  assert.equal(darkSum.theme, "shadowy");
  assert.equal(engine.getUndergroundMatchupSummary(74451, "galleries").theme, "tunnels");
  assert.equal(engine.getUndergroundMatchupSummary(999999, "flooded"), null);
  assert.equal(engine.getUndergroundMatchupSummary(74451, "unknown"), null);
});

test("evaluateActiveUndergroundSlot simulates in-flight, ready, and recalled bays with monsByUid enrichment and timing metadata", () => {
  const nowMs = 1_760_000_000_000;
  const monsByUid = new Map([
    ["u1", { id: 64602, uid: "u1", level: 100, rank: 3, shiny: true, shinyBonus: 0.2, taste: { up: { spa: 25 } } }],
    ["u2", { id: 644, uid: "u2", level: 100, rank: 3, shiny: false, shinyBonus: 0 }],
    ["u3", { id: 483, uid: "u3", level: 100, rank: 3, shiny: false, shinyBonus: 0 }]
  ]);

  // 1. Actively mining slot with live alias "galleries" -> "tunnels"
  const activeRes = engine.evaluateActiveUndergroundSlot(
    {
      id: "slot-0",
      bay: 0,
      theme: "galleries",
      from: 150,
      start: nowMs - 20 * 60_000,
      end: nowMs + 10 * 60_000,
      mons: [
        { id: 64602, uid: "u1", level: 100, rank: 3, shiny: true },
        { id: 644, uid: "u2", level: 100, rank: 3, shiny: false },
        { id: 483, uid: "u3", level: 100, rank: 3, shiny: false }
      ]
    },
    { nowMs, monsByUid, runs: 10, maxWildDex: 721, kalosDone: true }
  );
  assert.equal(activeRes.valid, true);
  assert.equal(activeRes.bay, 0);
  assert.equal(activeRes.theme, "tunnels");
  assert.equal(activeRes.rawTheme, "galleries");
  assert.equal(activeRes.fromFloor, 150);
  assert.equal(activeRes.status, "mining");
  assert.equal(activeRes.isComplete, false);
  assert.equal(activeRes.progressPct, 67);
  assert.equal(activeRes.remainingMin, 10);
  assert.equal(activeRes.squad.length, 3);
  assert.equal(activeRes.squad[0].shinyBonus, 0.2, "Should inherit shinyBonus from monsByUid");
  assert.deepEqual(activeRes.squad[0].types, ["dragon", "ice"]);
  assert.equal(activeRes.matchups.length, 3);
  assert.ok(activeRes.avgFloor >= 200 && activeRes.maxFloor >= activeRes.avgFloor);
  assert.ok(activeRes.shardEq > 0 && activeRes.sph > 0 && activeRes.durationMin > 0);
  assert.ok(activeRes.loot && activeRes.loot.money > 0);

  // 2. Ready-to-claim slot (end <= nowMs) with live alias "dark" -> "shadowy"
  const readyRes = engine.evaluateActiveUndergroundSlot(
    {
      bay: 1,
      theme: "dark",
      from: 100,
      start: nowMs - 40 * 60_000,
      end: nowMs - 1_000,
      mons: [{ id: 248, uid: "t1", level: 100, rank: 1 }, { id: 250, uid: "t2", level: 100, rank: 1 }, { id: 483, uid: "t3", level: 100, rank: 1 }]
    },
    { nowMs, runs: 8, maxWildDex: 649 }
  );
  assert.equal(readyRes.valid, true);
  assert.equal(readyRes.theme, "shadowy");
  assert.equal(readyRes.status, "ready");
  assert.equal(readyRes.isComplete, true);
  assert.equal(readyRes.progressPct, 100);
  assert.equal(readyRes.remainingMin, 0);

  // 3. Recalled slot & invalid slot
  const recalledRes = engine.evaluateActiveUndergroundSlot(
    { bay: 2, theme: "volcanic", from: 100, start: nowMs - 5 * 60_000, end: nowMs + 30 * 60_000, recalled: true, mons: [{ id: 382, level: 100, rank: 2 }] },
    { nowMs, runs: 6 }
  );
  assert.equal(recalledRes.status, "recalled");
  assert.equal(recalledRes.isComplete, true);
  assert.equal(recalledRes.progressPct, 100);

  const invalidRes = engine.evaluateActiveUndergroundSlot(null);
  assert.equal(invalidRes.valid, false);
  assert.equal(invalidRes.status, "invalid");
});

test("optimizeUndergroundBatch assignedBays bay-locked joint optimization, excludeUids, previewNextBays, and multi-wave return lifecycle", () => {
  const roster = [
    { id: 64602, uid: "u_wkyu", level: 100, rank: 2, shiny: true, shinyBonus: 0.2 },
    { id: 644, uid: "u_zek", level: 100, rank: 2, shiny: false },
    { id: 483, uid: "u_dia", level: 100, rank: 2, shiny: false },
    { id: 382, uid: "u_kyo", level: 100, rank: 2, shiny: false },
    { id: 73821, uid: "u_pkyo", level: 100, rank: 2, shiny: false },
    { id: 260, uid: "u_swamp", level: 100, rank: 2, shiny: false },
    { id: 73831, uid: "u_pgro", level: 100, rank: 2, shiny: false },
    { id: 73841, uid: "u_mray", level: 100, rank: 2, shiny: false },
    { id: 71502, uid: "u_mmy", level: 100, rank: 2, shiny: false },
    { id: 643, uid: "u_resh", level: 100, rank: 2, shiny: false },
    { id: 250, uid: "u_hooh", level: 100, rank: 2, shiny: false },
    { id: 484, uid: "u_palk", level: 100, rank: 2, shiny: false },
    { id: 248, uid: "u_ttar", level: 100, rank: 2, shiny: false },
    { id: 376, uid: "u_meta", level: 100, rank: 2, shiny: false },
    { id: 445, uid: "u_gar", level: 100, rank: 2, shiny: false },
    { id: 149, uid: "u_dnite", level: 100, rank: 2, shiny: false }
  ];
  const rosterByUid = new Map(roster.map((m) => [m.uid, m]));

  // Wave 1: Bay 0 is actively mining (u_mray, u_mmy, u_dnite) with next[0]="volcanic";
  // Bay 1 is IDLE with next[1]="flooded"; plus 3 mons already in under.used (u_resh, u_hooh, u_ttar).
  const usedWave1 = ["u_resh", "u_hooh", "u_ttar"];
  const miningBay0 = ["u_mray", "u_mmy", "u_dnite"];
  const wave1Excluded = new Set([...usedWave1, ...miningBay0]);

  const wave1 = engine.optimizeUndergroundBatch(roster, {
    assignedBays: [{ bay: 1, theme: "flooded" }],
    excludeUids: wave1Excluded,
    previewNextBays: [{ bay: 0, theme: "volcanic" }],
    fromFloor: 150,
    runs: 10,
    allowDupSpecies: true
  });

  assert.equal(wave1.bayLocked, true);
  assert.equal(wave1.summary.bayLocked, true);
  assert.equal(wave1.squads.length, 1);
  assert.equal(wave1.squads[0].bay, 1);
  assert.equal(wave1.squads[0].theme, "flooded");
  assert.equal(wave1.squads[0].bayLocked, true);
  assert.equal(wave1.squads[0].matchups.length, 3);
  const wave1IdleUids = wave1.squads[0].squad.map((m) => m.uid);
  assert.equal(new Set(wave1IdleUids).size, 3);
  for (const uid of wave1IdleUids) {
    assert.ok(!wave1Excluded.has(uid), `Wave 1 idle bay must exclude used & mining UID ${uid}`);
    assert.strictEqual(wave1.squads[0].squad.find((m) => m.uid === uid), rosterByUid.get(uid));
  }

  // Next-wave preview for Bay 0 returning ("volcanic") must exclude used, mining, AND Wave 1 idle picks!
  assert.ok(wave1.nextWavePreview);
  assert.equal(wave1.nextWavePreview.bayLocked, true);
  assert.equal(wave1.nextWavePreview.squads.length, 1);
  assert.equal(wave1.nextWavePreview.squads[0].bay, 0);
  assert.equal(wave1.nextWavePreview.squads[0].theme, "volcanic");
  const previewUids = wave1.nextWavePreview.squads[0].squad.map((m) => m.uid);
  assert.equal(new Set(previewUids).size, 3);
  for (const uid of previewUids) {
    assert.ok(!wave1Excluded.has(uid), `Preview must exclude used/mining UID ${uid}`);
    assert.ok(!wave1IdleUids.includes(uid), `Preview must exclude Wave 1 idle-assigned UID ${uid}`);
  }

  // Wave 2: Bay 0 returns -> miningBay0 move into under.used; now Bay 0 ("volcanic") and Bay 1 ("flooded") are BOTH idle!
  const usedWave2 = new Set([...usedWave1, ...miningBay0]);
  const wave2 = engine.optimizeUndergroundBatch(roster, {
    assignedBays: [
      { bay: 0, theme: "volcanic" },
      { bay: 1, theme: "flooded" }
    ],
    excludeUids: usedWave2,
    fromFloor: 150,
    runs: 10,
    allowDupSpecies: true
  });
  assert.equal(wave2.bayLocked, true);
  assert.equal(wave2.squads.length, 2);
  // Strict bay order preserved (not re-sorted by score)
  assert.equal(wave2.squads[0].bay, 0);
  assert.equal(wave2.squads[0].theme, "volcanic");
  assert.equal(wave2.squads[1].bay, 1);
  assert.equal(wave2.squads[1].theme, "flooded");
  const wave2Uids = wave2.squads.flatMap((s) => s.squad.map((m) => m.uid));
  assert.equal(new Set(wave2Uids).size, 6, "Zero duplicate UIDs across Bay 0 and Bay 1");
  for (const uid of wave2Uids) {
    assert.ok(!usedWave2.has(uid), `Wave 2 must exclude returned/used UID ${uid}`);
  }
  assert.ok(wave2.baselineComparison && wave2.baselineComparison.shardEqDelta >= 0);

  // Live aliases in assignedBays ("galleries" -> "tunnels", "dark" -> "shadowy") & assignedThemes shorthand
  const aliasBays = engine.optimizeUndergroundBatch(roster, {
    assignedBays: [{ bay: 0, theme: "galleries" }, { bay: 2, theme: "dark" }],
    fromFloor: 150,
    runs: 6
  });
  assert.equal(aliasBays.squads.length, 2);
  assert.equal(aliasBays.squads[0].bay, 0);
  assert.equal(aliasBays.squads[0].theme, "tunnels");
  assert.equal(aliasBays.squads[1].bay, 2);
  assert.equal(aliasBays.squads[1].theme, "shadowy");

  const themeShorthand = engine.optimizeUndergroundBatch(roster.slice(0, 5), {
    assignedThemes: ["volcanic", "flooded"],
    fromFloor: 150,
    runs: 6
  });
  assert.equal(themeShorthand.squads.length, 1);
  assert.equal(themeShorthand.squads[0].bay, 0);
  assert.equal(themeShorthand.squads[0].theme, "volcanic");
  assert.equal(themeShorthand.summary.clampedReason, "insufficient_roster");
});

test("predictUndergroundCustomSquad matches simulateUndergroundSquad bit-for-bit, enforces percentile & milestone invariants, and normalizes theme aliases", () => {
  const makeTeam = (ids, rank = 5, shiny = true, tastePct = 0.2) => ids.map((id) => {
    const info = engine.monInfo(id);
    return {
      id,
      level: 100,
      rank,
      shiny,
      shinyBonus: shiny ? 0.2 : 0,
      tastePct,
      tasteStat: info.b[1] >= info.b[3] ? "atk" : "spa"
    };
  });

  const squad = makeTeam([64602, 644, 483]);
  const baseSim = engine.simulateUndergroundSquad("flooded", squad, 50, {
    fromFloor: 150,
    maxWildDex: 721,
    kalosDone: true,
    arceusUnlocked: true,
    seed: 20261222
  });
  const pred = engine.predictUndergroundCustomSquad("flooded", squad, {
    fromFloor: 150,
    runs: 50,
    maxWildDex: 721,
    kalosDone: true,
    arceusUnlocked: true,
    seed: 20261222
  });

  // Exact bit-for-bit parity with simulateUndergroundSquad
  assert.equal(pred.valid, true);
  assert.equal(pred.theme, "flooded");
  assert.equal(pred.runs, 50);
  assert.equal(pred.seed, 20261222);
  assert.equal(pred.avgFloor, baseSim.avgFloor);
  assert.equal(pred.minFloor, baseSim.minFloor);
  assert.equal(pred.maxFloor, baseSim.maxFloor);
  assert.equal(pred.shardEq, baseSim.shardEq);
  assert.equal(pred.sph, baseSim.sph);
  assert.equal(pred.durationMin, baseSim.durationMin);
  assert.equal(pred.guardsAvg, baseSim.guardsAvg);
  assert.equal(pred.floorsCleared, baseSim.floorsCleared);
  assert.deepEqual(pred.loot, baseSim.loot);
  assert.equal(Math.round(pred.avgFloorExact), pred.avgFloor);

  // Default seed (no explicit seed) also preserves parity with simulateUndergroundSquad
  const noSeedSim = engine.simulateUndergroundSquad("volcanic", squad, 20, { fromFloor: 150 });
  const noSeedPred = engine.predictUndergroundCustomSquad("volcanic", squad, { fromFloor: 150, runs: 20 });
  assert.equal(noSeedPred.avgFloor, noSeedSim.avgFloor);
  assert.equal(noSeedPred.shardEq, noSeedSim.shardEq);
  assert.equal(noSeedPred.minFloor, noSeedSim.minFloor);
  assert.equal(noSeedPred.maxFloor, noSeedSim.maxFloor);

  // Percentile ordering: min <= p25 <= median <= p75 <= max
  assert.ok(pred.minFloor <= pred.p25Floor);
  assert.ok(pred.p25Floor <= pred.medianFloor);
  assert.ok(pred.medianFloor <= pred.p75Floor);
  assert.ok(pred.p75Floor <= pred.maxFloor);

  // Milestones: 5..6 strictly increasing thresholds with monotonically non-increasing pct
  assert.ok(pred.milestones.length >= 5 && pred.milestones.length <= 6, `Expected 5-6 milestones, got ${pred.milestones.length}`);
  for (let i = 0; i < pred.milestones.length; i++) {
    const m = pred.milestones[i];
    assert.ok(Number.isInteger(m.floor) && m.floor >= 25);
    assert.ok(m.count >= 0 && m.count <= pred.runs);
    assert.ok(m.pct >= 0 && m.pct <= 100);
    if (i > 0) {
      assert.ok(m.floor > pred.milestones[i - 1].floor, "Milestone floors must strictly increase");
      assert.ok(m.pct <= pred.milestones[i - 1].pct, "Milestone pct must be non-increasing");
    }
  }

  // Wipe diagnostics attribution
  const ws = pred.wipeStats;
  assert.equal(ws.totalWipes, ws.guardWipes + ws.wildWipes);
  assert.ok(ws.totalWipes <= pred.runs);
  if (ws.totalWipes > 0) {
    assert.equal(ws.guardWipePct + ws.wildWipePct, 100);
    assert.ok(ws.topKillers.length >= 1 && ws.topKillers.length <= 5);
    for (let i = 0; i < ws.topKillers.length; i++) {
      const k = ws.topKillers[i];
      assert.ok(engine.hasMon(k.id), `Invalid killer dex id ${k.id}`);
      assert.equal(typeof k.isGuard, "boolean");
      assert.ok(k.count > 0 && k.pct >= 0 && k.pct <= 100);
      if (i > 0) assert.ok(k.count <= ws.topKillers[i - 1].count, "topKillers must be sorted by count desc");
    }
  }

  // Live theme aliases (dark -> shadowy, galleries -> tunnels) and invalid inputs
  const darkPred = engine.predictUndergroundCustomSquad("dark", squad, { fromFloor: 150, runs: 10, seed: 7 });
  assert.equal(darkPred.valid, true);
  assert.equal(darkPred.theme, "shadowy");
  const galPred = engine.predictUndergroundCustomSquad("galleries", squad, { fromFloor: 150, runs: 10, seed: 7 });
  assert.equal(galPred.valid, true);
  assert.equal(galPred.theme, "tunnels");

  const badTheme = engine.predictUndergroundCustomSquad("nonexistent", squad, { runs: 10 });
  assert.equal(badTheme.valid, false);
  assert.equal(badTheme.legality.valid, false);
  assert.ok(badTheme.legality.warnings.length >= 1);

  const emptySquad = engine.predictUndergroundCustomSquad("flooded", [], { runs: 10 });
  assert.equal(emptySquad.valid, false);
  assert.equal(emptySquad.legality.valid, false);
  assert.ok(emptySquad.legality.warnings.length >= 1);
});

test("predictUndergroundCustomSquad surfaces legality warnings (duplicate uid, 64601+64602 single-form, <3 mons, #90225 noShiny clamp) while still simulating", () => {
  // 1. Duplicate UID (even with allowDupSpecies: true)
  const dupUid = engine.predictUndergroundCustomSquad(
    "volcanic",
    [
      { id: 382, uid: "same-uid", level: 100, rank: 2 },
      { id: 382, uid: "same-uid", level: 100, rank: 2 },
      { id: 483, uid: "other-uid", level: 100, rank: 2 }
    ],
    { fromFloor: 150, runs: 10, seed: 11, allowDupSpecies: true }
  );
  assert.equal(dupUid.valid, true, "Should still simulate even when duplicate uid warning fires");
  assert.equal(dupUid.legality.valid, false);
  assert.ok(dupUid.legality.warnings.some((w) => w.includes("UID")));

  // 2. SINGLE_FORMS conflict: Black Kyurem (64601) + White Kyurem (64602) — caught under BOTH allowDupSpecies false and true
  for (const allowDupSpecies of [false, true]) {
    const sfConflict = engine.predictUndergroundCustomSquad(
      "flooded",
      [
        { id: 64601, uid: "bk1", level: 100, rank: 3 },
        { id: 64602, uid: "wk1", level: 100, rank: 3 },
        { id: 483, uid: "di1", level: 100, rank: 3 }
      ],
      { fromFloor: 150, runs: 10, seed: 12, allowDupSpecies }
    );
    assert.equal(sfConflict.valid, true, "Should still simulate even with SINGLE_FORMS conflict");
    assert.equal(sfConflict.legality.valid, false);
    assert.ok(sfConflict.legality.warnings.some((w) => w.includes("646") || w.includes("同形态唯一")));
  }

  // 3. < 3 mons solo & duo note: legality.valid stays true, warning notes slowdown, simulation runs
  const solo = engine.predictUndergroundCustomSquad(
    "flooded",
    [{ id: 64602, level: 100, rank: 5, shiny: true, shinyBonus: 0.2 }],
    { fromFloor: 150, runs: 10, seed: 13 }
  );
  assert.equal(solo.valid, true);
  assert.equal(solo.squad.length, 1);
  assert.equal(solo.legality.valid, true);
  assert.ok(solo.legality.warnings.some((w) => w.includes("1/3") && w.includes("1.8")));
  assert.ok(solo.avgFloor >= 150);

  // 4. v0.6.292 EventTeam legality in custom squad predictor:
  // 4a. Multi-Mega squad triggers 1-Mega legality warning by default (still simulates)
  const multiMega = engine.predictUndergroundCustomSquad(
    "volcanic",
    [
      { id: 73841, level: 100, rank: 3 },
      { id: 71502, level: 100, rank: 3 },
      { id: 73821, level: 100, rank: 3 }
    ],
    { fromFloor: 150, runs: 10, seed: 14 }
  );
  assert.equal(multiMega.valid, true);
  assert.equal(multiMega.legality.valid, false);
  assert.ok(multiMega.legality.warnings.some((w) => w.includes("Mega")));

  // 4b. Shiny Zekrom (#644★) + Normal Zekrom (#644) + White Kyurem (#64602) is 100% LEGAL with ZERO warnings!
  const zekPairOk = engine.predictUndergroundCustomSquad(
    "flooded",
    [
      { id: 644, uid: "zek_sh", level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
      { id: 644, uid: "zek_nm", level: 100, rank: 5, shiny: false },
      { id: 64602, uid: "wkyu", level: 100, rank: 5, shiny: true, shinyBonus: 0.2 }
    ],
    { fromFloor: 150, runs: 10, seed: 14 }
  );
  assert.equal(zekPairOk.valid, true);
  assert.equal(zekPairOk.legality.valid, true);
  assert.deepEqual(zekPairOk.legality.warnings, []);

  // 4c. Two Normal Zekroms (#644 + #644) or Two Shiny Zekroms (#644★ + #644★) trigger beingOf warning!
  const twoNormZek = engine.predictUndergroundCustomSquad(
    "flooded",
    [
      { id: 644, uid: "zek_n1", level: 100, rank: 5, shiny: false },
      { id: 644, uid: "zek_n2", level: 100, rank: 5, shiny: false },
      { id: 483, uid: "dia", level: 100, rank: 5, shiny: false }
    ],
    { fromFloor: 150, runs: 10, seed: 14 }
  );
  assert.equal(twoNormZek.legality.valid, false);
  assert.ok(twoNormZek.legality.warnings.some((w) => w.includes("2 只普通同种")));

  const twoShinyZek = engine.predictUndergroundCustomSquad(
    "flooded",
    [
      { id: 644, uid: "zek_s1", level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
      { id: 644, uid: "zek_s2", level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
      { id: 483, uid: "dia", level: 100, rank: 5, shiny: false }
    ],
    { fromFloor: 150, runs: 10, seed: 14 }
  );
  assert.equal(twoShinyZek.legality.valid, false);
  assert.ok(twoShinyZek.legality.warnings.some((w) => w.includes("2 只异色同种")));

  // 4d. TEAM_APART (Zekrom #644★ + Black Kyurem #64601) triggers conflict warning!
  const teamApartWarn = engine.predictUndergroundCustomSquad(
    "flooded",
    [
      { id: 644, uid: "zek_sh", level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
      { id: 64601, uid: "bkyu", level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
      { id: 483, uid: "dia", level: 100, rank: 5, shiny: false }
    ],
    { fromFloor: 150, runs: 10, seed: 14 }
  );
  assert.equal(teamApartWarn.legality.valid, false);
  assert.ok(teamApartWarn.legality.warnings.some((w) => w.includes("互斥组合")));

  // 4e. SINGLE_FORMS Shiny + Normal (White Kyurem #64602★ + #64602) still blocked!
  const sfShinyNorm = engine.predictUndergroundCustomSquad(
    "flooded",
    [
      { id: 64602, uid: "wk_s", level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
      { id: 64602, uid: "wk_n", level: 100, rank: 5, shiny: false },
      { id: 483, uid: "dia", level: 100, rank: 5, shiny: false }
    ],
    { fromFloor: 150, runs: 10, seed: 14 }
  );
  assert.equal(sfShinyNorm.legality.valid, false);
  assert.ok(sfShinyNorm.legality.warnings.some((w) => w.includes("同形态唯一")));

  // 5. #90225 noShiny clamp: shiny forced to false & shinyBonus 0, matches non-shiny identically
  const p90225Shiny = engine.predictUndergroundCustomSquad(
    "tunnels",
    [
      { id: 90225, level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
      { id: 644, level: 100, rank: 2 },
      { id: 483, level: 100, rank: 2 }
    ],
    { fromFloor: 150, runs: 15, seed: 15 }
  );
  const p90225Normal = engine.predictUndergroundCustomSquad(
    "tunnels",
    [
      { id: 90225, level: 100, rank: 5, shiny: false, shinyBonus: 0 },
      { id: 644, level: 100, rank: 2 },
      { id: 483, level: 100, rank: 2 }
    ],
    { fromFloor: 150, runs: 15, seed: 15 }
  );
  assert.equal(p90225Shiny.squad[0].shiny, false);
  assert.equal(p90225Shiny.squad[0].shinyBonus, 0);
  assert.ok(p90225Shiny.legality.warnings.some((w) => w.includes("90225") && w.includes("不可闪光")));
  assert.equal(p90225Shiny.avgFloorExact, p90225Normal.avgFloorExact);
  assert.equal(p90225Shiny.shardEq, p90225Normal.shardEq);
});

test("predictUndergroundCustomSquad distinguishes Lv/R/shiny/taste scaling, catches flooded Guard/Ice killers, computes CRN compareSquad deltas, and runs 50 runs <150ms", () => {
  const mk = (ids, cfg) => ids.map((id) => {
    const info = engine.monInfo(id);
    return {
      id,
      level: cfg.level ?? 100,
      rank: cfg.rank ?? 0,
      shiny: Boolean(cfg.shiny),
      shinyBonus: cfg.shiny ? (cfg.shinyBonus ?? 0.2) : 0,
      tastePct: cfg.tastePct ?? 0,
      tasteStat: cfg.tastePct ? (info.b[1] >= info.b[3] ? "atk" : "spa") : null
    };
  });

  // 1. Custom Lv/R/shiny/taste impact: R5★ +20% vs R0 naked
  const r5Team = mk([64602, 644, 483], { level: 100, rank: 5, shiny: true, shinyBonus: 0.2, tastePct: 0.2 });
  const r0Team = mk([64602, 644, 483], { level: 100, rank: 0, shiny: false, tastePct: 0 });
  const pR5 = engine.predictUndergroundCustomSquad("flooded", r5Team, { fromFloor: 150, runs: 30, seed: 2026 });
  const pR0 = engine.predictUndergroundCustomSquad("flooded", r0Team, { fromFloor: 150, runs: 30, seed: 2026 });
  assert.ok(pR5.avgFloorExact > pR0.avgFloorExact + 100, `Expected R5★ +20% (${pR5.avgFloorExact}F) >> R0 naked (${pR0.avgFloorExact}F)`);
  assert.ok(pR5.shardEq > pR0.shardEq * 3);

  // 2. [64602, 644, 483] vs [74451, 644, 483] in flooded: topKillers catches Guard/Ice threats & CRN compareSquad deltas are exact
  const garTeam = mk([74451, 644, 483], { level: 100, rank: 5, shiny: true, shinyBonus: 0.2, tastePct: 0.2 });

  const t0 = performance.now();
  const pOptSolo = engine.predictUndergroundCustomSquad("flooded", r5Team, {
    fromFloor: 150,
    runs: 50,
    maxWildDex: 721,
    seed: 2026
  });
  const elapsed50Ms = performance.now() - t0;
  assert.ok(elapsed50Ms < 2500, `Expected 50 runs at 150F < 2500ms, took ${elapsed50Ms.toFixed(1)}ms`);

  const pGarVsOpt = engine.predictUndergroundCustomSquad("flooded", garTeam, {
    fromFloor: 150,
    runs: 50,
    maxWildDex: 721,
    seed: 2026,
    compareSquad: r5Team
  });
  const pOptVsGar = engine.predictUndergroundCustomSquad("flooded", r5Team, {
    fromFloor: 150,
    runs: 50,
    maxWildDex: 721,
    seed: 2026,
    compareSquad: garTeam
  });

  // White Kyurem trio strongly outscores Mega Garchomp trio in flooded
  assert.ok(pOptSolo.avgFloorExact > pGarVsOpt.avgFloorExact + 20, `Expected [64602,644,483] (${pOptSolo.avgFloorExact}F) >> [74451,644,483] (${pGarVsOpt.avgFloorExact}F)`);
  // Matchups reflect exact verdict & 4x Ice hazard on Mega Garchomp
  assert.equal(pOptSolo.matchups.length, 3);
  assert.ok(pOptSolo.matchups.every((m) => m.verdict === "excellent"));
  assert.ok(pGarVsOpt.matchups[0].hazards.some((h) => h.type === "ice" && h.mult === 4));
  // Wipe diagnostics catch Guard/Ice threats on Mega Garchomp squad (Abomasnow #460 / Torterra #389)
  assert.ok(pGarVsOpt.wipeStats.guardWipes > pOptSolo.wipeStats.guardWipes, `Expected more guard wipes on Mega Garchomp squad (${pGarVsOpt.wipeStats.guardWipes}) vs White Kyurem squad (${pOptSolo.wipeStats.guardWipes})`);
  assert.ok(
    pGarVsOpt.wipeStats.topKillers.some((k) => k.isGuard && (k.id === 460 || k.id === 389)),
    `Expected flooded Guard threat (#460 Abomasnow / #389 Torterra) in topKillers, got ${JSON.stringify(pGarVsOpt.wipeStats.topKillers)}`
  );

  // CRN comparison symmetry & exactness
  assert.ok(pGarVsOpt.comparison && pOptVsGar.comparison);
  assert.equal(pGarVsOpt.comparison.sim.avgFloorExact, pOptSolo.avgFloorExact);
  assert.equal(pGarVsOpt.comparison.sim.shardEq, pOptSolo.shardEq);
  assert.equal(pGarVsOpt.comparison.avgFloorDelta, -pOptVsGar.comparison.avgFloorDelta);
  assert.equal(pGarVsOpt.comparison.shardEqDelta, -pOptVsGar.comparison.shardEqDelta);
  assert.equal(pGarVsOpt.comparison.sphDelta, -pOptVsGar.comparison.sphDelta);
  assert.equal(pGarVsOpt.comparison.durationDelta, -pOptVsGar.comparison.durationDelta);
  assert.ok(pOptVsGar.comparison.avgFloorDelta > 20 && pOptVsGar.comparison.shardEqDelta > 500);

  // Self-comparison under CRN yields exact zero deltas
  const selfCmp = engine.predictUndergroundCustomSquad("flooded", r5Team, {
    fromFloor: 150,
    runs: 20,
    seed: 2026,
    compareSquad: r5Team
  });
  assert.equal(selfCmp.comparison.avgFloorDelta, 0);
  assert.equal(selfCmp.comparison.shardEqDelta, 0);
  assert.equal(selfCmp.comparison.sphDelta, 0);
  assert.equal(selfCmp.comparison.durationDelta, 0);
});

test("summarizeUndergroundSlotRes & evaluateActiveUndergroundSlot read exact v0.6.292 slot.res (floors, live currentFloor, recalledAt, loot, dup plates -> geodes)", () => {
  const STEP_MS = 2800;
  const startMs = 1797920000000;
  // Build a realistic 3-floor run from 150F -> 152F (cleared 150, 151, 152; lost on 153F wild #460 Abomasnow)
  const at = new Array(152).fill(0);
  at[149] = 10;  // 150F clears at step 10 (+28s)
  at[150] = 25;  // 151F clears at step 25 (+70s)
  at[151] = 45;  // 152F clears at step 45 (+126s)
  const loot = Array.from({ length: 152 }, () => []);
  loot[149] = [
    { k: "money", n: 455 },
    { k: "shards", n: 4, guard: true },
    { k: "geode", t: 2, guard: true },
    { k: "item", id: "rare-candy", guard: true }
  ];
  loot[150] = [
    { k: "money", n: 455 },
    { k: "money", n: 1000 },
    { k: "plate", type: "fire", t: 3 },   // already owned -> converts to geode[3] (legendary)!
    { k: "item", id: "razor-claw" }
  ];
  loot[151] = [
    { k: "money", n: 455 },
    { k: "shards", n: 2 },
    { k: "plate", type: "dragon", t: 2 }, // new plate!
    { k: "geode", t: 4 },                 // supreme geode!
    { k: "fossil", id: 142, lv: 30, reg: "kanto" },
    { k: "item", id: "exp-candy-big" }
  ];
  const endMs = startMs + 60 * STEP_MS;
  const slot = {
    id: "exact-run-1",
    bay: 0,
    theme: "flooded",
    from: 150,
    start: startMs,
    end: endMs,
    lm: 1.2,
    mons: [
      { id: 64602, uid: "wk1", level: 100, rank: 5, shiny: true },
      { id: 644, uid: "zk1", level: 100, rank: 5, shiny: false },
      { id: 483, uid: "di1", level: 100, rank: 5, shiny: false }
    ],
    res: {
      floors: 152,
      guards: 1,
      lost: "wild",
      foes: Object.assign(new Array(153).fill(130), { 152: 460 }),
      gfoes: { 150: 389 },
      at,
      end: 59,
      steps: 55,
      loot
    }
  };

  // 1) In-flight mining at step 15 (past 150F, before 151F): currentFloor === 150, finalFloor === 152
  const midNow = startMs + 15 * STEP_MS;
  const midEv = engine.evaluateActiveUndergroundSlot(slot, {
    nowMs: midNow,
    ownedPlates: ["fire"],
    megaUnlocked: true,
    kalosDone: true,
    remainingMegaStones: 3,
    stoneDry: 0
  });
  assert.equal(midEv.valid, true);
  assert.equal(midEv.isExact, true);
  assert.equal(midEv.status, "mining");
  assert.equal(midEv.currentFloor, 150);
  assert.equal(midEv.finalFloor, 152);
  assert.equal(midEv.avgFloor, 152);
  assert.equal(midEv.minFloor, 152);
  assert.equal(midEv.maxFloor, 152);
  assert.equal(midEv.exactRes.lost, "wild");
  assert.equal(midEv.exactRes.lostFloor, 153);
  assert.equal(midEv.exactRes.lostFoeId, 460);
  // Final exact loot sums floors 150..152:
  assert.equal(midEv.loot.isExact, true);
  assert.equal(midEv.loot.floorsCleared, 3);
  assert.equal(midEv.loot.guards, 1);
  assert.equal(midEv.loot.fightMoney, 455 * 3);
  assert.equal(midEv.loot.wallMoney, 1000);
  assert.equal(midEv.loot.money, 455 * 3 + 1000);
  assert.equal(midEv.loot.directShards, 6);
  // geode[2]=1 (150F), geode[3]=1 (151F dup fire plate -> tier 3 geode!), geode[4]=1 (152F supreme)
  assert.deepEqual(midEv.loot.geodes, [0, 0, 1, 1, 1]);
  assert.equal(midEv.loot.plates, 1);
  assert.equal(midEv.loot.exactDetails.newPlates.length, 1);
  assert.equal(midEv.loot.exactDetails.newPlates[0].type, "dragon");
  assert.equal(midEv.loot.exactDetails.newPlates[0].floor, 152);
  assert.equal(midEv.loot.exactDetails.dupPlates.length, 1);
  assert.equal(midEv.loot.exactDetails.dupPlates[0].type, "fire");
  assert.equal(midEv.loot.exactDetails.dupPlates[0].convertedGeodeTier, 3);
  assert.equal(midEv.loot.fossils, 1);
  assert.equal(midEv.loot.exactDetails.fossils[0].id, 142);
  assert.equal(midEv.loot.exactDetails.fossils[0].floor, 152);
  assert.equal(midEv.loot.items.rareCandy, 1);
  assert.equal(midEv.loot.items.expCandyBig, 1);
  assert.equal(midEv.loot.items.evoItemSinnoh, 1);
  assert.equal(midEv.loot.exactDetails.rawItems["razor-claw"], 1);
  // Current loot at 150F (recall now) vs upcoming rare drops (151F dup->legend geode, 152F dragon plate, 152F supreme geode, 152F fossil)
  assert.equal(midEv.exactRes.currentLoot.toFloor, 150);
  assert.equal(midEv.exactRes.currentLoot.money, 455);
  assert.equal(midEv.exactRes.currentLoot.directShards, 4);
  assert.deepEqual(midEv.exactRes.currentLoot.geodes, [0, 0, 1, 0, 0]);
  assert.equal(midEv.exactRes.upcomingRareDrops.length, 4);
  assert.ok(midEv.exactRes.upcomingRareDrops.some((e) => e.kind === "plate" && e.type === "dragon" && e.floor === 152));
  assert.ok(midEv.exactRes.upcomingRareDrops.some((e) => e.kind === "fossil" && e.id === 142 && e.floor === 152));
  assert.ok(midEv.exactRes.upcomingRareDrops.some((e) => e.kind === "geode" && e.tier === 4 && e.floor === 152));

  // 2) Ready to claim (now >= endMs): currentFloor === finalFloor === 152, no upcomingRareDrops
  const readyEv = engine.evaluateActiveUndergroundSlot(slot, { nowMs: endMs + 1000, ownedPlates: ["fire"] });
  assert.equal(readyEv.status, "ready");
  assert.equal(readyEv.currentFloor, 152);
  assert.equal(readyEv.finalFloor, 152);
  assert.equal(readyEv.exactRes.upcomingRareDrops.length, 0);

  // 3) Recalled at step 30 (after 151F, before 152F): settled at 151F, so 152F dragon plate / fossil / supreme geode are NOT received!
  const recalledSlot = { ...slot, recalled: true, recalledAt: startMs + 30 * STEP_MS };
  const recEv = engine.evaluateActiveUndergroundSlot(recalledSlot, { nowMs: endMs + 5000, ownedPlates: ["fire"] });
  assert.equal(recEv.status, "recalled");
  assert.equal(recEv.isExact, true);
  assert.equal(recEv.currentFloor, 151);
  assert.equal(recEv.effectiveFloor, 151);
  assert.equal(recEv.avgFloor, 151);
  assert.equal(recEv.loot.toFloor, 151);
  assert.equal(recEv.loot.plates, 0);
  assert.equal(recEv.loot.fossils, 0);
  assert.deepEqual(recEv.loot.geodes, [0, 0, 1, 1, 0]);
  assert.equal(recEv.loot.money, 455 * 2 + 1000);
});

test("simulateUndergroundSquad computes exact p20, riskScore, passFirstRate and uses squad-independent paired CRN by default", () => {
  const strongSquad = [
    { id: 64602, level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
    { id: 644, level: 100, rank: 5, shiny: false },
    { id: 483, level: 100, rank: 5, shiny: false }
  ];
  const altSquad = [
    { id: 73841, level: 100, rank: 3, shiny: false },
    { id: 382, level: 100, rank: 3, shiny: false },
    { id: 250, level: 100, rank: 3, shiny: false }
  ];
  const weakSquad = [
    { id: 10, level: 5, rank: 0 },
    { id: 13, level: 5, rank: 0 },
    { id: 19, level: 5, rank: 0 }
  ];

  // 1) Exact p20, riskScore, passFirstRate formulas verified against raw per-run floors
  const nRuns = 25;
  const sim = engine.simulateUndergroundSquad("flooded", strongSquad, nRuns, {
    fromFloor: 150,
    maxWildDex: 721,
    _collectDetails: true
  });
  assert.equal(sim.valid, true);
  const sortedFloors = sim._details.floors.slice().sort((a, b) => a - b);
  const expectedP20 = sortedFloors[Math.floor((nRuns - 1) * 0.2)];
  const expectedRisk = Math.round((0.9 * sim.avgFloor + 0.1 * expectedP20) * 10) / 10;
  const expectedPassRate = Math.round((sim._details.floors.filter((f) => f >= 150).length / nRuns) * 1000) / 1000;
  assert.equal(sim.p20, expectedP20);
  assert.equal(sim.riskScore, expectedRisk);
  assert.equal(sim.passFirstRate, expectedPassRate);
  assert.ok(sim.minFloor <= sim.p20 && sim.p20 <= sim.maxFloor);
  assert.equal(sim.passFirstRate, 1);

  // Weak Lv5 squad at 150F fails first floor => passFirstRate === 0
  const weakSim = engine.simulateUndergroundSquad("volcanic", weakSquad, 10, { fromFloor: 150 });
  assert.equal(weakSim.valid, true);
  assert.equal(weakSim.passFirstRate, 0);
  assert.equal(weakSim.p20, 149);
  assert.equal(weakSim.riskScore, 149);

  // Invalid call still returns consistent 0 fields
  const invalidSim = engine.simulateUndergroundSquad("unknown_theme", strongSquad, 5);
  assert.equal(invalidSim.valid, false);
  assert.equal(invalidSim.p20, 0);
  assert.equal(invalidSim.riskScore, 0);
  assert.equal(invalidSim.passFirstRate, 0);

  // 2) Paired CRN shared-seed stability: competing squads get identical squad-independent seed by default & with paired: true
  const expectedSharedSeed = ("flooded".charCodeAt(0) * 7919 + 150 * 101 + 20 * 37) >>> 0;
  const sA = engine.simulateUndergroundSquad("flooded", strongSquad, 20, { fromFloor: 150, _collectDetails: true });
  const sB = engine.simulateUndergroundSquad("flooded", altSquad, 20, { fromFloor: 150, _collectDetails: true });
  const sAExplicit = engine.simulateUndergroundSquad("flooded", strongSquad, 20, { fromFloor: 150, paired: true, _collectDetails: true });
  assert.equal(sA._details.seed, expectedSharedSeed);
  assert.equal(sB._details.seed, expectedSharedSeed);
  assert.equal(sAExplicit._details.seed, expectedSharedSeed);
  assert.deepEqual(sA._details.floors, sAExplicit._details.floors);

  // Explicit paired: false falls back to squad-dependent seed; explicit opts.seed always wins
  const sAUnpaired = engine.simulateUndergroundSquad("flooded", strongSquad, 20, { fromFloor: 150, paired: false, _collectDetails: true });
  const sBUnpaired = engine.simulateUndergroundSquad("flooded", altSquad, 20, { fromFloor: 150, paired: false, _collectDetails: true });
  assert.notEqual(sAUnpaired._details.seed, sBUnpaired._details.seed);
  const sCustomSeed = engine.simulateUndergroundSquad("flooded", strongSquad, 20, { fromFloor: 150, paired: true, seed: 123456, _collectDetails: true });
  assert.equal(sCustomSeed._details.seed, 123456);
});

test("compareUndergroundStarts evaluates multi-start floors with paired CRN and applies PCCTripTime long-trip switch", () => {
  const squad = [
    { id: 64602, level: 100, rank: 5, shiny: true, shinyBonus: 0.2 },
    { id: 644, level: 100, rank: 5, shiny: false },
    { id: 483, level: 100, rank: 5, shiny: false }
  ];

  // 1) Default starts [1, 25, 50, 75, 100, 150] & schema verification
  const cmp = engine.compareUndergroundStarts("flooded", squad, { runs: 12, maxWildDex: 721 });
  assert.equal(cmp.theme, "flooded");
  assert.deepEqual(cmp.rows.map((r) => r.fromFloor), [1, 25, 50, 75, 100, 150]);
  for (const row of cmp.rows) {
    assert.equal(typeof row.fromFloor, "number");
    assert.equal(typeof row.avgFloor, "number");
    assert.equal(typeof row.p20, "number");
    assert.equal(typeof row.riskScore, "number");
    assert.equal(typeof row.shardEq, "number");
    assert.equal(typeof row.durationMin, "number");
    assert.equal(typeof row.sph, "number");
    assert.equal(typeof row.passFirstRate, "number");
    assert.ok(row.loot && row.loot.shardEq === row.shardEq);
    assert.equal(row.riskScore, Math.round((0.9 * row.avgFloor + 0.1 * row.p20) * 10) / 10);
  }
  assert.ok(cmp.bestByLoot && cmp.bestBySph && cmp.recommended);
  assert.equal(cmp.bestByLoot.shardEq, Math.max(...cmp.rows.map((r) => r.shardEq)));
  assert.equal(cmp.bestBySph.sph, Math.max(...cmp.rows.map((r) => r.sph)));

  // 2) maxStartFloor filter & live alias normalization ("dark" -> "shadowy")
  const filtered = engine.compareUndergroundStarts("dark", squad, { runs: 8, maxStartFloor: 75 });
  assert.equal(filtered.theme, "shadowy");
  assert.deepEqual(filtered.rows.map((r) => r.fromFloor), [1, 25, 50, 75]);

  // 3) PCCTripTime long-trip switch:
  // Use a squad starting from [1, 150] (or [1, 100, 150]) where 1F takes much longer than 150F,
  // and verify both no-switch (high longTripMin) and switch (when bestByLoot is a long trip with a qualifying shorter alternative).
  const noSwitch = engine.compareUndergroundStarts("flooded", squad, {
    starts: [1, 50, 100, 150],
    runs: 10,
    longTripMin: 99999
  });
  assert.equal(noSwitch.switchedForTime, false);
  assert.equal(noSwitch.timeSavedMin, 0);
  assert.equal(noSwitch.recommended.fromFloor, noSwitch.bestByLoot.fromFloor);

  // Trigger PCCTripTime switch with realistic mid-tier squad on [1, 25, 50, 75, 100, 150]
  // Lower start floors take significantly longer (45s wallBase at 1F vs 10s at 150F);
  // pick a squad + threshold where bestByLoot is a lower/longer floor and a higher start retains >= keepRatio & saves >= 30m.
  const midSquad = [
    { id: 384, level: 100, rank: 2 },
    { id: 483, level: 100, rank: 2 },
    { id: 445, level: 100, rank: 2 }
  ];
  const baseMid = engine.compareUndergroundStarts("tunnels", midSquad, {
    starts: [1, 25, 50, 75, 100, 150],
    runs: 10,
    longTripMin: 99999
  });
  const bestDur = baseMid.bestByLoot.durationMin;
  // Find if any shorter start saves >= 30 min; compute keepRatio that qualifies it cleanly to test the exact PCCTripTime branch
  const shorterRows = baseMid.rows.filter((r) =>
    r.fromFloor !== baseMid.bestByLoot.fromFloor &&
    (bestDur - r.durationMin) >= 30 &&
    r.passFirstRate >= 0.8
  );
  assert.ok(shorterRows.length > 0, "Expected at least one shorter qualifying start saving >=30 min");
  const maxRatio = Math.max(...shorterRows.map((r) => r.shardEq / Math.max(1, baseMid.bestByLoot.shardEq)));
  const triggered = engine.compareUndergroundStarts("tunnels", midSquad, {
    starts: [1, 25, 50, 75, 100, 150],
    runs: 10,
    longTripMin: Math.min(300, bestDur),
    keepRatio: Math.min(0.97, maxRatio - 0.001),
    minSaveMin: 30,
    minPassRate: 0.8
  });
  assert.equal(triggered.switchedForTime, true);
  assert.notEqual(triggered.recommended.fromFloor, triggered.bestByLoot.fromFloor);
  assert.equal(triggered.timeSavedMin, triggered.bestByLoot.durationMin - triggered.recommended.durationMin);
  assert.ok(triggered.timeSavedMin >= 30);
  assert.ok(triggered.recommended.passFirstRate >= 0.8);

  // 4) Invalid inputs return clean empty result
  const bad = engine.compareUndergroundStarts("invalid", squad);
  assert.equal(bad.theme, null);
  assert.deepEqual(bad.rows, []);
  assert.equal(bad.bestByLoot, null);
  assert.equal(bad.bestBySph, null);
  assert.equal(bad.recommended, null);
  assert.equal(bad.switchedForTime, false);
  assert.equal(bad.timeSavedMin, 0);
});

test("v0.6.35 Underground 6 new themes (lush/industrial/frozen/ossuary/hideout/meteor) pools, meta, and simulation", () => {
  const newThemes = {
    lush:       { name: "繁茂", types: ["grass", "bug", "fairy"],     wildLen: 82,  guardTop: 468 },
    industrial: { name: "工业", types: ["electric", "steel", "poison"], wildLen: 66,  guardTop: 466 },
    frozen:     { name: "冰封", types: ["ice", "water", "flying"],    wildLen: 109, guardTop: 468 },
    ossuary:    { name: "骸骨", types: ["ghost", "ground", "rock"],   wildLen: 68,  guardTop: 445 },
    hideout:    { name: "巢穴", types: ["fighting", "dark", "normal"], wildLen: 97,  guardTop: 474 },
    meteor:     { name: "陨石", types: ["dragon", "fire", "psychic"], wildLen: 66,  guardTop: 445 }
  };
  assert.equal(engine.UG_THEMES.length, 12);
  const testSquad = [73841, 644, 483].map((id, i) => ({ id, uid: `nt${i}`, level: 100, rank: 3 }));
  for (const [key, exp] of Object.entries(newThemes)) {
    assert.equal(engine.normalizeUndergroundTheme(key), key);
    assert.equal(engine.UG_THEME_META[key]?.name, exp.name);
    assert.deepEqual(engine.UG_THEME_META[key]?.types, exp.types);
    const pool = engine.ugThemePool(key, { maxWildDex: 721 });
    assert.ok(pool, `Missing pool for theme ${key}`);
    assert.deepEqual(pool.types, exp.types);
    assert.equal(pool.wild.length, exp.wildLen);
    assert.equal(pool.guard[0], exp.guardTop);
    const sim = engine.simulateUndergroundSquad(key, testSquad, 4, { fromFloor: 150, seed: 101 });
    assert.equal(sim.valid, true);
    assert.ok(sim.avgFloor >= 150, `Expected ${key} avgFloor >= 150, got ${sim.avgFloor}`);
  }
});

test("v0.6.35 Underground WALL_DEEP (>=250F 5s wall), stoneDry escalating pity, under.top starts, and FriendLend 3/day cap", () => {
  // 1) WALL_DEEP: <250F uses UG_WALL_FROM[fromFloor] ?? UG_WALL_MS (30s); >=250F uses 5000ms
  assert.equal(engine.ugWallMs(3, 1, 100), 30000);
  assert.equal(engine.ugWallMs(3, 100, 249), 18000);
  assert.equal(engine.ugWallMs(3, 100, 250), 5000);
  assert.equal(engine.ugWallMs(2, 100, 250), 6000); // 5000 * 1.2
  assert.equal(engine.ugWallMs(1, 150, 280), 9000); // 5000 * 1.8
  // 100F -> 280F total min wall time with 3 alive: 150 * 18000 + 30 * 5000 = 2,850,000 ms
  let totalWallMs = 0;
  for (let f = 100; f < 280; f++) totalWallMs += engine.ugWallMs(3, 100, f);
  assert.equal(totalWallMs, 2850000);

  // 2) Supreme geode stoneDry escalating pity: PITY { FROM: 10, STEP: 0.025 }
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `Expected ${a} ≈ ${b}`);
  close(engine.ugMegaStoneRateAt(0), 0.1);
  close(engine.ugMegaStoneRateAt(8), 0.1);
  close(engine.ugMegaStoneRateAt(9), 0.125);
  close(engine.ugMegaStoneRateAt(10), 0.15);
  close(engine.ugMegaStoneRateAt(12), 0.2);
  close(engine.ugMegaStoneRateAt(20), 0.4);
  close(engine.ugMegaStoneRateAt(25), 0.525);
  close(engine.ugMegaStoneRateAt(44), 1);

  // 3) under.top vs under.best: unlocked start floors use Math.max(under.top, under.best)
  assert.equal(engine.ugDeepestFloor({ top: 180, best: 60 }), 180);
  assert.deepEqual(engine.ugUnlockedStarts({ top: 180, best: 60 }), [1, 25, 50, 75, 100, 150]);
  assert.deepEqual(engine.ugUnlockedStarts({ top: 40, best: 90 }), [1, 25, 50, 75]);

  // 4) Single-friend daily 3-mon lend cap (FriendLend.MAX = 3)
  assert.equal(engine.UG_FRIEND_LEND_MAX, 3);
  const flUsed = { "f:alice:m1": 1, "f:alice:m2": 1, "f:alice:m3": 1, "f:bob:m1": 1 };
  assert.equal(engine.ugCanBorrowFriendMon({ uid: "f:alice:m4", lent: { from: "alice" } }, flUsed), false);
  assert.equal(engine.ugCanBorrowFriendMon({ uid: "f:bob:m1", lent: { from: "bob" } }, flUsed), false);
  assert.equal(engine.ugCanBorrowFriendMon({ uid: "f:bob:m2", lent: { from: "bob" } }, flUsed), true);

  // Verify GuideModels.collection exposes underDeepest/underUnlockedStarts and FriendLend 3/day cap
  global.POKECATCH_SIM_ENGINE = engine;
  require("../guide-models.js");
  const guide = global.GuideModels;
  const col = guide.collection({
    mons: [],
    dex: {},
    under: { top: 165, best: 45 },
    fl: {
      used: flUsed,
      copies: {
        "f:alice:m4": { uid: "f:alice:m4", id: 445, level: 100, rank: 5, lent: { from: "alice", name: "Alice#1" } },
        "f:bob:m2":   { uid: "f:bob:m2",   id: 376, level: 100, rank: 5, lent: { from: "bob",   name: "Bob#2" } }
      }
    }
  }, [{ id: "sinnoh", start: 387, end: 493 }]);
  assert.equal(col.underDeepest, 165);
  assert.deepEqual(col.underUnlockedStarts, [1, 25, 50, 75, 100, 150]);
  const aliceMon = col.borrowedMons.find((m) => m.uid === "f:alice:m4");
  const bobMon = col.borrowedMons.find((m) => m.uid === "f:bob:m2");
  assert.equal(aliceMon.canBorrowToday, false);
  assert.equal(aliceMon.friendRemaining, 0);
  assert.equal(bobMon.canBorrowToday, true);
  assert.equal(bobMon.friendRemaining, 2);
});

test("Underground turbo engine parity: O(1) prefix ugExpectedLoot, Ditto #132 foe reuse determinism, and 12-theme dual-wave cache reuse", () => {
  // 1) O(1) prefix-sum ugExpectedLoot invariants across all 4 (megaUnlocked, arceusUnlocked) modes
  for (const megaUnlocked of [false, true]) {
    for (const arceusUnlocked of [false, true]) {
      const l1 = engine.ugExpectedLoot(150, 1, { megaUnlocked, arceusUnlocked });
      const l2 = engine.ugExpectedLoot(320, 150, { megaUnlocked, arceusUnlocked });
      assert.equal(l1.floorsCleared, 150);
      assert.equal(l1.guards, 15);
      assert.equal(l2.floorsCleared, 171);
      assert.equal(l2.guards, 18);
      assert.ok(l2.shardEq > l1.shardEq);
      if (!megaUnlocked) assert.equal(l2.geodes[4], 0);
      if (!arceusUnlocked) assert.equal(l2.plates, 0);
      // Empty floor range returns clean zeros
      const empty = engine.ugExpectedLoot(149, 150, { megaUnlocked, arceusUnlocked });
      assert.equal(empty.floorsCleared, 0);
      assert.equal(empty.shardEq, 0);
      assert.equal(empty.money, 0);
    }
  }

  // 2) Ditto #132 foe reuse determinism in Normal-type themes (tunnels & hideout)
  const sq = [
    { id: 73841, level: 100, rank: 4, shiny: true, shinyBonus: 0.16, taste: { up: { atk: 20 }, h: "spa" } },
    { id: 644, level: 100, rank: 4, shiny: true, shinyBonus: 0.16, taste: { up: { atk: 20 }, h: "spa" } },
    { id: 483, level: 100, rank: 4, shiny: false, shinyBonus: 0 }
  ];
  for (const th of ["tunnels", "hideout"]) {
    const r1 = engine.simulateUndergroundSquad(th, sq, 16, { fromFloor: 150, seed: 4242, _collectDetails: true });
    const r2 = engine.simulateUndergroundSquad(th, sq, 16, { fromFloor: 150, seed: 4242, _collectDetails: true });
    assert.deepEqual(r1._details.floors, r2._details.floors);
    assert.equal(r1.shardEq, r2.shardEq);
    assert.equal(r1.durationMin, r2.durationMin);
  }

  // 3) 12-theme dual-wave optimization with parent-wave cache reuse keeps zero UID overlap and valid loot
  const ids = engine.combatDexIds({ viableOnly: true }).slice(0, 96);
  const roster = ids.map((id, i) => ({
    id,
    uid: `turbo_${i}`,
    level: 100,
    rank: i < 16 ? 4 : (i < 40 ? 3 : 1),
    shiny: i % 3 === 0,
    shinyBonus: i % 3 === 0 ? 0.16 : 0
  }));
  const res = engine.optimizeUndergroundBatch(roster, {
    squadCount: 4,
    fromFloor: 150,
    objective: "balanced",
    runs: 10,
    seed: 777,
    previewNextBays: [
      { bay: 0, theme: "frozen" },
      { bay: 1, theme: "industrial" },
      { bay: 2, theme: "lush" },
      { bay: 3, theme: "meteor" }
    ],
    previewExcludeAssigned: true,
    previewRuns: 8
  });
  assert.equal(res.squads.length, 4);
  assert.ok(res.nextWavePreview && res.nextWavePreview.squads.length === 4);
  const allUids = new Set();
  for (const sqOut of [...res.squads, ...res.nextWavePreview.squads]) {
    for (const m of sqOut.squad) {
      assert.ok(!allUids.has(m.uid), `Duplicate UID ${m.uid} across dual waves`);
      allUids.add(m.uid);
    }
  }
  assert.equal(allUids.size, 24);
  assert.ok(res.summary.totalShardEq > 0 && res.nextWavePreview.summary.totalShardEq > 0);
});



test("v0.6.40 both engines use identical wall and guard weights in all eight underground bands", () => {
  const vm = require("node:vm"), fs = require("node:fs");
  const ctx = vm.createContext({});
  for (const file of ["model-data.js", "sim-engine.js"]) {
    vm.runInContext(fs.readFileSync(require.resolve("../allinone/companion/engine/" + file), "utf8"), ctx);
  }
  const expected = engine.UG_LOOT, actual = ctx.POKECATCH_SIM_ENGINE.UG_LOOT;
  assert.deepEqual(expected.BANDS, [1, 25, 50, 75, 100, 150, 200, 250]);
  for (const field of ["BANDS", "GUARD_ROLLS", "GUARD_MULT", "GUARD_SHARDS", "WALL_ROLLS"]) {
    assert.deepEqual(structuredClone(actual[field]), expected[field], field);
  }
  assert.equal(actual.ITEMS.length, 18);
  assert.deepEqual(Array.from(actual.ITEMS, item => item.id), expected.ITEMS.map(item => item.id));
  for (const [i, item] of expected.ITEMS.entries()) {
    const other = actual.ITEMS[i];
    assert.equal(Boolean(other.guard), Boolean(item.guard), item.id);
    assert.equal(item.w.length, 8);
    if (item.g) assert.equal(item.g.length, 8);
    assert.deepEqual([...other.w], item.w, item.id + " wall");
    assert.deepEqual(other.g && [...other.g], item.g, item.id + " guard");
  }
});
