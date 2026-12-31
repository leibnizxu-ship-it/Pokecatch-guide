const test = require("node:test");
const assert = require("node:assert/strict");
const GP = require("../gem-planner.js");

test("geodeShardValues returns exact recursive GEODE_UP valuation [54.07, 90.69, 179.9, 500, 2500]", () => {
  assert.deepEqual(GP.geodeShardValues(), [54.07, 90.69, 179.9, 500, 2500]);
  assert.equal(GP.GEM_FUSE, 3);
  assert.equal(GP.GEM_FUSE_TOP, 2);
});

test("dual-type augmenting-path allocation resolves conflicts that greedy order fails on", () => {
  // Target 1: Fire/Dragon (tier 2, needs 2). Target 2: Fire-only (tier 2, needs 2).
  // Inventory: fire:2 = 2, dragon:2 = 2.
  // Greedy 'order' sees equal availability (2 vs 2) and picks fire:2 first for Target 1,
  // starving Target 2 (short 2). Bipartite augmenting path shifts Target 1 onto dragon:2!
  const inv = { "fire:2": 2, "dragon:2": 2 };
  const targets = [
    { uid: "m1", id: 70061, name: "Mega Charizard X", types: ["fire", "dragon"], tier: 2, rank: 0, need: 2 },
    { uid: "m2", id: 59, name: "Arcanine", types: ["fire"], tier: 2, rank: 0, need: 2 }
  ];

  const greedy = GP.planGems(inv, targets, { allocation: "order" });
  const smart = GP.planGems(inv, targets, { allocation: "smart" });

  assert.equal(greedy.totalShort, 2, "Greedy order takes fire:2 for Target 1 and starves Target 2");
  assert.equal(smart.totalShort, 0, "Augmenting-path allocator must satisfy both targets with 0 deficit");
  assert.equal(smart.satisfiedCount, 2);
  assert.equal(smart.saved, 2);
  assert.equal(smart.rows[0].taken["dragon:2"], 2);
  assert.equal(smart.rows[1].taken["fire:2"], 2);
});

test("GEM_FUSE = 3, GEM_FUSE_TOP = 2 synthesizes minimal recipes up to Rare (tier 2) and NEVER fuses into Legendary (3) or Supreme (4)", () => {
  // 9 fire:0 -> 3 fire:1 -> 1 fire:2 (cascading 3:1 fusion up to tier 2)
  // 9 dragon:2 MUST NOT fuse into dragon:3 (Legendary), and 9 psychic:3 MUST NOT fuse into psychic:4 (Supreme)
  const inv = {
    "fire:0": 9,
    "dragon:2": 9,
    "psychic:3": 9
  };
  const targets = [
    { uid: "rare_fire", id: 6, name: "Charizard", types: ["fire"], tier: 2, rank: 0, need: 1 },
    { uid: "leg_dragon", id: 384, name: "Rayquaza", types: ["dragon"], tier: 3, rank: 0, need: 1 },
    { uid: "sup_psy", id: 71502, name: "Mega Mewtwo Y", types: ["psychic"], tier: 4, rank: 0, need: 1 }
  ];

  const plan = GP.planGems(inv, targets, { allocation: "smart", top: 4 }); // Even if caller passes top:4, GEM_FUSE_TOP=2 is enforced!

  assert.equal(plan.top, 2, "top must be strictly clamped to GEM_FUSE_TOP = 2");
  assert.equal(plan.rows[0].short, 0, "Rare (tier 2) target must be satisfied via 0->1->2 fusion");
  assert.equal(plan.rows[0].fusedUsed, 1);
  assert.equal(plan.rows[1].short, 1, "Legendary (tier 3) target must NEVER receive fused tier 2 gems");
  assert.equal(plan.rows[1].shardCost, 1000);
  assert.equal(plan.rows[2].short, 1, "Supreme (tier 4) target must NEVER receive fused tier 3 gems");
  assert.equal(plan.rows[2].shardCost, null);
  assert.equal(plan.totalShardCost, 1000);
  assert.equal(plan.supremeMissing, 1);
  assert.equal(plan.leftovers["fire:0"], 0);
  assert.equal(plan.leftovers["fire:1"], 0);
  assert.equal(plan.leftovers["fire:2"], 0);

  // Recipes must contain ONLY 0->1 and 1->2 for fire, and zero recipes targeting tier 3 or 4
  assert.equal(plan.recipes.length, 2);
  assert.deepEqual(plan.recipes[0], {
    type: "fire",
    fromTier: 0,
    toTier: 1,
    from: "fire:0",
    to: "fire:1",
    count: 3,
    consumed: 9
  });
  assert.deepEqual(plan.recipes[1], {
    type: "fire",
    fromTier: 1,
    toTier: 2,
    from: "fire:1",
    to: "fire:2",
    count: 1,
    consumed: 3
  });
  assert.ok(plan.recipes.every((r) => r.toTier <= 2), "No recipe may ever target tier >= 3");
});

test("best-of-3 strategies ('preserve') saves low-tier gems needed for higher-tier fusion", () => {
  // Tier 1 target: Water/Fire (needs 3). Tier 2 target: Fire-only (needs 1).
  // Inventory: water:1 = 3, fire:1 = 3.
  // 'native' might spend fire:1 on Tier 1 (or tie), whereas 'preserve' prioritizes water:1
  // for Tier 1 because fire is needed by Tier 2, leaving 3 fire:1 to fuse 3:1 into 1 fire:2!
  const inv = { "fire:1": 4, "water:1": 3 };
  const targets = [
    { uid: "t1", name: "Dual T1", types: ["fire", "water"], tier: 1, rank: 0, need: 3 },
    { uid: "t2", name: "Fire T2", types: ["fire"], tier: 2, rank: 0, need: 1 }
  ];

  const orderRes = GP.planGems(inv, targets, { allocation: "order" });
  const nativeRes = GP.planGems(inv, targets, { allocation: "native" });
  const smartRes = GP.planGems(inv, targets, { allocation: "smart" });

  assert.equal(orderRes.totalShort, 1, "Order spends fire:1 (4 > 3) leaving only 1 fire:1, failing tier 2");
  assert.equal(nativeRes.totalShort, 1, "Native also prefers fire:1 (4 > 3), failing tier 2");
  assert.equal(smartRes.strategy, "preserve", "Smart mode must pick 'preserve' strategy");
  assert.equal(smartRes.totalShort, 0, "Preserve satisfies both tier 1 and tier 2 with 0 deficit");
  assert.equal(smartRes.totalShardCost, 0);
  assert.equal(smartRes.recipes.length, 1);
  assert.equal(smartRes.recipes[0].from, "fire:1");
  assert.equal(smartRes.recipes[0].to, "fire:2");
  assert.equal(smartRes.recipes[0].consumed, 3);
});

test("planGems accepts full game save object and computes shard deficit cleanly", () => {
  const fakeSave = {
    under: {
      gems: { "dragon:3": 4, "psychic:3": 2 }
    }
  };
  const targets = [
    { uid: "u1", id: 381, name: "Latios", types: ["dragon", "psychic"], tier: 3, rank: 2 } // max rank 5 needs 3+4+5=12
  ];
  const res = GP.planGems(fakeSave, targets, { goal: "max" });
  assert.equal(res.totalNeed, 12);
  assert.equal(res.totalUsed, 6);
  assert.equal(res.totalShort, 6);
  assert.equal(res.totalShardCost, 6000);
});

test("unused inventory stays in its original tier when only one fusion is needed", () => {
  const plan = GP.planGems({"water:0": 30}, [{types: ["water"], tier: 1, need: 1}]);
  assert.deepEqual(plan.leftovers, {"water:0": 27, "water:1": 0});
  assert.equal(plan.supremeMissing, 0);
  assert.equal(GP.planGems({}, []).supremeMissing, 0);
});
