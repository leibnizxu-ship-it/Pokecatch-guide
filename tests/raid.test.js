const test = require("node:test");
const assert = require("node:assert/strict");
const engine = require("../sim-engine.js");
const raid = require("../raid-model.js");

const squad = [71501, 534, 639, 620, 68, 286, 106, 64801, 214, 475].map(id => ({
  id, uid: "test-" + id, level: 100, rank: 2, shiny: !engine.monInfo(id).l
}));

test("world shield uses fixed shiny bonus and per-member rounding at each duration", () => {
  const a = { id: 409, level: 100, rank: 2, shiny: true };
  assert.equal(raid.shieldPower({ ...a, shinyBonus: 0, taste: { up: { atk: 25 } } }), 487);
  assert.equal(raid.shieldPower({ ...a, shinyBonus: 0.2 }), 487);
  assert.equal(raid.shieldAttack([{ id: 1, level: 1 }]).duration, 20);
  const mid = raid.shieldAttack([{ id: 1, level: 100 }, a]);
  assert.deepEqual([mid.power, mid.low, mid.damage, mid.high], [622, 23234, 25815, 28396]);
  const cap = raid.shieldAttack(squad.slice(0, 6), 1.5);
  assert.deepEqual([cap.power, cap.duration, cap.damage, cap.low, cap.high], [2410, 80, 289200, 260280, 318120]);
});

test("raid groups preserve individuals, separate Mega and incompatible forms", () => {
  assert.equal(raid.fits([{ id: 72141 }], { id: 71501 }), false);
  assert.equal(raid.fits([{ id: 64601 }], { id: 644 }), false);
  assert.equal(raid.fits([{ id: 64601 }], { id: 64602 }), false);
  assert.equal(raid.fits([{ id: 534, shiny: true }], { id: 534 }), true);
  const team = squad.concat(squad.map(m => ({ ...m, uid: m.uid + "-2" })), squad);
  const groups = raid.shieldPlan(team);
  const members = groups.flatMap(g => g.team);
  assert.equal(groups.length, 3);
  assert.equal(new Set(members.map(m => m.uid)).size, members.length);
  for (const { team } of groups) {
    assert.ok(team.length <= 6);
    assert.ok(team.every((m, i) => raid.fits(team.slice(0, i), m)));
  }
  const save = squad.map((m, i) => ({ ...m, reg: i < 5 ? "kanto" : "unova" }));
  assert.equal(raid.selectBlocTeam(save, [143], "unova").length, 5);
});

test("Bloc stages give rainbow awards on entry and use the selected taste", () => {
  const wd = raid.blocStages(143, "atk"), we = raid.blocStages(143, "all");
  assert.equal(wd.length, 14);
  assert.equal(we.length, 18);
  assert.deepEqual([wd[7].rainbow, wd[8].rainbow, wd[8].atk, wd[8].hp], [0, 3, 562, 177400]);
  assert.deepEqual([2, 4, 7, 9, 12].map(i => we[i].rainbow), [1, 2, 3, 4, 5]);
  assert.deepEqual([wd.at(-1).blocks, we.at(-1).blocks], [30, 36]);
});

test("Bloc active move respects bans, attack types and real species moves", () => {
  const mon = { id: 620, level: 100 };
  assert.equal(raid.blocMove(mon, 143).key, "high-jump-kick");
  assert.equal(raid.blocMove({ ...mon, ban: ["high-jump-kick"] }, 143).key, "jump-kick");
  assert.equal(raid.blocMove({ id: 534, level: 100 }, 143).key, "superpower");
  assert.equal(raid.blocMove({ id: 101, level: 100 }, 321).eff, 2);
});

test("Bloc reproduces the event sequence, KOs and rewards under fixed seeds", () => {
  const seed = raid.blocSeed("2026-12-12", squad);
  assert.equal(seed, 122324802);
  assert.notEqual(seed, raid.blocSeed("2026-12-12", [...squad].reverse()));
  assert.deepEqual(raid.simulateBloc(squad, 143, "all", seed),
    { step: 12, damage: 1009154, rainbow: 5, blocks: 26, survivors: 8 });
  assert.deepEqual(raid.simulateBloc(squad, 143, "atk", 1),
    { step: 8, damage: 914653, rainbow: 3, blocks: 20, survivors: 5 });
  assert.deepEqual(raid.simulateBloc(squad, 321, "spe", 21),
    { step: 6, damage: 610267, rainbow: 0, blocks: 15, survivors: 0 });
});

test("Bloc seed supports 2nd daily Kalos run and raid selectors skip busy mons", () => {
  const s1 = raid.blocSeed("2026-12-21", squad);
  assert.equal(s1, raid.blocSeed("2026-12-21", squad, 1));
  const s2 = raid.blocSeed("2026-12-21", squad, 2);
  assert.equal(s2, raid.blocFnv("2026-12-21|" + squad.map(m => m.uid).join(",") + "|2"));
  assert.notEqual(s1, s2);

  const mixed = [
    { id: 409, uid: "pc-1", level: 100, rank: 2, reg: "sinnoh" },
    { id: 289, uid: "ug-1", level: 100, rank: 5, reg: "hoenn", activity: "underground" },
    { id: 150, uid: "pen-1", level: 100, rank: 5, reg: "kanto", activity: "pension" },
    { id: 64601, uid: "tr-1", level: 100, rank: 5, reg: "unova", activity: "trade" }
  ];
  const shieldGroups = raid.shieldPlan(mixed);
  assert.deepEqual(shieldGroups.flatMap(g => g.team.map(m => m.uid)), ["pc-1"]);
  const blocTeam = raid.selectBlocTeam(mixed, [143], "unova");
  assert.deepEqual(blocTeam.map(m => m.uid), ["pc-1"]);
});

test("Shiny Legendaries & Shiny Mega Legendaries work in World Shield (+10% fixed) and Bloc (+20%), while 90225 is noShiny", () => {
  // World Shield: Shiny Legendary & Shiny Mega Legendary get fixed +10% (ignores shinyBonus: 0.20)
  const mmyBase = raid.shieldPower({ id: 71502, level: 100, rank: 5, shiny: false });
  const mmySh10 = raid.shieldPower({ id: 71502, level: 100, rank: 5, shiny: true, shinyBonus: 0.1 });
  const mmySh20 = raid.shieldPower({ id: 71502, level: 100, rank: 5, shiny: true, shinyBonus: 0.2 });
  assert.ok(mmySh10 > mmyBase);
  assert.equal(mmySh10, mmySh20, "World Shield must ignore regional +20% and use fixed +10%");

  // 90225 cannot be shiny
  assert.equal(
    raid.shieldPower({ id: 90225, level: 100, rank: 5, shiny: true }),
    raid.shieldPower({ id: 90225, level: 100, rank: 5, shiny: false })
  );

  // Non-Elite raid.fits rules for Shiny Legendaries
  assert.equal(raid.fits([{ id: 150, shiny: true }], { id: 150, shiny: false }), true, "Shiny + Normal Mewtwo allowed");
  assert.equal(raid.fits([{ id: 71502, shiny: true }], { id: 150, shiny: true }), true, "Shiny Mega Mewtwo Y + Shiny Mewtwo allowed");
  assert.equal(raid.fits([{ id: 38601, shiny: true }], { id: 38601, shiny: false }), false, "Single-form Deoxys blocks Normal + Shiny");
  assert.equal(raid.fits([{ id: 72001, shiny: true }], { id: 72001, shiny: false }), false, "Single-form Hoopa blocks Normal + Shiny");
  assert.equal(raid.fits([{ id: 71502, shiny: true }], { id: 73841, shiny: true }), false, "Max 1 Mega per raid team");

  // Bloc Boss honors shinyBonus: 0.20 on Shiny Legendaries & Shiny Mega Legendaries
  const legTeam = [71501, 639, 64801, 150, 384, 72001, 64601, 382, 383, 717].map(id => ({
    id, uid: "sl-" + id, level: 100, rank: 5, shiny: true, shinyBonus: 0.2
  }));
  const legTeam10 = legTeam.map(m => ({ ...m, shinyBonus: 0.1 }));
  const legTeamNoSh = legTeam.map(m => ({ ...m, shiny: false, shinyBonus: 0 }));
  const r20 = raid.simulateBloc(legTeam, 143, "atk", 12345);
  const r10 = raid.simulateBloc(legTeam10, 143, "atk", 12345);
  const r0 = raid.simulateBloc(legTeamNoSh, 143, "atk", 12345);
  assert.ok(r20.damage > r10.damage && r10.damage > r0.damage, `Expected +20% (${r20.damage}) > +10% (${r10.damage}) > non-shiny (${r0.damage})`);
});

test("v0.6.41 ELITE_CHROMA includes all 8 Legendary Mega Raids with exact capture multipliers", () => {
  const expected = {
    71501: [0.785, 0.846],
    71502: [0.782, 0.858],
    73801: [0.779, 0.866],
    73811: [0.786, 0.855],
    73821: [0.793, 0.837],
    73831: [0.789, 0.859],
    73841: [0.78, 0.851],
    77191: [0.786, 0.834]
  };
  for (const [idStr, adj] of Object.entries(expected)) {
    const id = Number(idStr);
    assert.deepEqual(engine.ELITE_CHROMA[id], adj, `ELITE_CHROMA[${id}] must match v0.6.41 live values`);
    const simE5 = engine.simulateBossSquad(id, 5, squad.slice(0, 6), 2, { seed: 7 });
    const simC6 = engine.simulateBossSquad(id, 6, squad.slice(0, 6), 2, { seed: 7 });
    assert.ok(simC6.bossHp < simE5.bossHp, `Mega Raid ${id} Capture ✨ HP (${simC6.bossHp}) must be lower than Elite V (${simE5.bossHp}) due to chroma HP adjustment`);
  }
});

test("v0.6.35 WEATHER_DMG includes psyche (+10% psychic) and GuideModels aligns Mega Stone pity & indoor night", () => {
  assert.deepEqual(engine.WEATHER_DMG.psyche, { psychic: 1.1 });
  assert.equal(engine.envMult("psyche", false, "psychic"), 1.1);
  assert.equal(engine.envMult("psyche", false, "fire"), 1);

  global.POKECATCH_MODEL = require("../model-data.js");
  global.POKECATCH_SIM_ENGINE = engine;
  require("../guide-models.js");
  const guide = global.GuideModels;

  const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-12, `${msg || "float"}: ${a} vs ${b}`);

  // Supreme geode pity: 0.10 + max(0, dry + 2 - 10) * 0.025
  close(guide.geodeMegaStoneRate(0), 0.1);
  close(guide.geodeMegaStoneRate(8), 0.1);
  close(guide.geodeMegaStoneRate(9), 0.125);
  close(guide.geodeMegaStoneRate(10), 0.15);
  close(guide.geodeMegaStoneRate(25), 0.525);

  // Wild Mega Stone pity (venusaurite rate=0.01 -> FROM=100, STEP=0.005)
  close(guide.megaWildStoneRate(0.01, 98), 0.01);
  close(guide.megaWildStoneRate(0.01, 100), 0.02);
  close(guide.megaWildStoneRate(0.01, 120), 0.12);
  close(guide.megaWildStoneRate(0.01, 140), 0.22);

  // Spot Mega Stone pity (FROM=35, STEP=0.005)
  close(guide.megaSpotStoneRate(30), 0.01);
  close(guide.megaSpotStoneRate(34), 0.015);
  close(guide.megaSpotStoneRate(35), 0.02);
  close(guide.megaSpotStoneRate(40), 0.045);

  // Chapter Mega Raid pity (normal FROM=30/0.005, shiny FROM=10/0.01)
  close(guide.megaChapterStoneRate(29, false), 0.035);
  close(guide.megaChapterStoneRate(30, false), 0.04);
  close(guide.megaChapterStoneRate(9, true), 0.04);
  close(guide.megaChapterStoneRate(10, true), 0.05);

  // Houndoominite indoor night rule: inside: true allows night phase even on indoor nodes (no "day" cond)
  const houndoomDrop = { gem: "houndoominite", fam: [228, 229], rate: 0.015, when: "night", inside: true };
  assert.equal(guide.megaDropMatchesNode(houndoomDrop, { conds: new Set(), phaseKey: "night" }), true);
  assert.equal(guide.megaDropMatchesNode(houndoomDrop, { conds: new Set(["day"]), phaseKey: "night" }), false);
  assert.equal(guide.megaDropMatchesNode(houndoomDrop, { conds: new Set(), phaseKey: "day" }), false);
});


test("world shield limits waves and applies phase-two type damage on both engines", () => {
  const companion = require("../allinone/companion/engine/raid-model.js");
  const gods = [493, ...Array.from({length:18}, (_, i) => 49300 + i)].map(id => ({id, level:100, uid:String(id)}));
  const roster = [...gods, ...squad, ...squad.map(m => ({...m, uid:m.uid + "-2"}))];
  const state = {two:true, type:"fire"};
  for (const waves of [0, 1, 2, 3, 4]) {
    const groups = raid.shieldPlan(roster, 1, state, waves);
    const ext = companion.shieldPlan(roster, 1, waves, state);
    assert.equal(groups.length, Math.min(3, waves));
    assert.deepEqual(groups.map(x => x.damage), ext.map(x => x.damage));
    assert.ok(groups.every(x => x.team.every(m => !gods.includes(m))));
  }
  // Explicit null remainingWaves defaults to world.PER_DAY identically on both engines.
  assert.deepEqual(
    raid.shieldPlan(roster, 1, state, null).map(x => x.damage),
    companion.shieldPlan(roster, 1, null, state).map(x => x.damage)
  );
  assert.equal(raid.shieldPlan(roster, 1, state, null).length, 3);
  for (const api of [raid, companion]) {
    assert.ok(gods.every(m => api.isArceus(m.id)));
    const water = {id:9, level:100};
    const normal = api.shieldAttack([water], 1, {...state,two:false});
    const second = api.shieldAttack([water], 1, state);
    assert.equal(second.duration, normal.duration);
    assert.equal(second.damage, Math.round(1.5 * normal.power * normal.duration));
  }
});
