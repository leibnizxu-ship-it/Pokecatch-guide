const test = require("node:test");
const assert = require("node:assert/strict");
global.POKECATCH_MODEL = require("../model-data.js");
const engine = require("../sim-engine.js");

test("Underground live v0.6.292 startBonus, wallFrom, and geode4 weights match client", () => {
  assert.deepEqual(engine.UG_START_BONUS, { 50: 1.05, 75: 1.1, 100: 1.15, 150: 1.3 });
  assert.deepEqual(engine.UG_WALL_FROM, { 25: 40000, 50: 35000, 75: 30000, 100: 25000, 150: 10000 });
  const g4 = engine.UG_LOOT.ITEMS.find((it) => it.id === "geode4");
  assert.deepEqual(g4.w, [0, 0, 0, 0, 0, 0.1, 0.3]);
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
  assert.ok(loot.items.berry2 > 0);
  assert.ok(loot.items.starfBerry > 0);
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

test("optimizeUndergroundSquad allows multiple Megas (including Mega X + Mega Y) and caps duplicate shortlist starvation", () => {
  const candidates = [73841, 71501, 71502, 73831, 73821, 74451, 149, 248, 376].map((id, i) => ({
    id,
    uid: `m${i}`,
    level: 100,
    rank: 2
  }));
  const res = engine.optimizeUndergroundSquad("volcanic", candidates, { fromFloor: 150, runs: 8 });
  assert.equal(res.squad.length, 3);
  assert.ok(res.sim.valid);
  assert.ok(res.sim.loot && res.sim.loot.shardEq === res.sim.shardEq);
  const megaCount = res.squad.filter((sp) => engine.isMegaId(sp.id)).length;
  assert.ok(megaCount >= 2, `Expected multi-Mega squad in Underground, got ${megaCount}`);

  // Distinct Mega Mewtwo X (71501) + Mega Mewtwo Y (71502) + Mewtwo (150) are legal together even when allowDupSpecies: false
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

  // Genesect Drive 64904 Elite I knobs fixed from 1x fallback to { hp: 6.42, power: 2.16 }
  assert.deepEqual(engine.zoneInfo(64904).knobs[1], { hp: 6.42, power: 2.16 });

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

test("Full-dex combatDexIds, NO_SHINY_IDS (90225), and R5 Shiny Legendary stats & optimization", () => {
  assert.deepEqual(engine.NO_SHINY_IDS, [90225]);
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

  // Full dex coverage: all 909 dex entries, all 50 Megas & all 95 l===1 entries in combatDexIds & viableOnly
  const allIds = engine.allDexIds();
  const combatIds = engine.combatDexIds();
  const viableIds = engine.combatDexIds({ viableOnly: true });
  assert.equal(allIds.length, 909);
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
