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
    { step: 6, damage: 610279, rainbow: 0, blocks: 15, survivors: 0 });
});
