const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");

function loadTrainingEnv() {
  const ctx = {
    console, Math, Number, Object, Array, Set, Map, Boolean, String, JSON, Date, RegExp, parseInt, parseFloat, isFinite, isNaN
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ["model-data.js", "data.js", "dex-data.js", "sim-engine.js", "guide-models.js", "training-planner.js"]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f });
  }
  return ctx;
}

test("training-planner enforces exact v0.6.292 EventTeam legality", () => {
  const ctx = loadTrainingEnv();
  const TP = ctx.POKECATCH_TRAINING;

  const legalElite = TP.makeIsLegal({ isElite: true });
  // Gallade (475) + Gardevoir (282) ARE legal together in v0.6.292
  assert.equal(legalElite([{ id: 282, shiny: false }], { id: 475, shiny: false }), true);
  // TEAM_APART pairs blocked
  assert.equal(legalElite([{ id: 643, shiny: false }], { id: 64602, shiny: false }), false);
  assert.equal(legalElite([{ id: 644, shiny: false }], { id: 64601, shiny: false }), false);
  // SINGLE_FORM_SPECIES blocked across forms (Deoxys Normal + Attack)
  assert.equal(legalElite([{ id: 386, shiny: false }], { id: 38601, shiny: false }), false);
  // Max 1 Mega per team
  assert.equal(legalElite([{ id: 73831, shiny: false }], { id: 73821, shiny: false }), false);
  // Elite blocks normal + shiny duplicate of same species
  assert.equal(legalElite([{ id: 248, shiny: false }], { id: 248, shiny: true }), false);

  // Non-elite (tier 0) allows 1 normal + 1 shiny of same non-single species, blocks 2 shinies
  const legalNormal = TP.makeIsLegal({ isElite: false });
  assert.equal(legalNormal([{ id: 248, shiny: false }], { id: 248, shiny: true }), true);
  assert.equal(legalNormal([{ id: 248, shiny: true }], { id: 248, shiny: true }), false);
  // SINGLE_FORM_SPECIES still blocked even on non-elite
  assert.equal(legalNormal([{ id: 386, shiny: false }], { id: 386, shiny: true }), false);
});

test("targetRankForTier aligns with v0.6.292 ELITE.OVER soft-cap without downgrading", () => {
  const ctx = loadTrainingEnv();
  const TP = ctx.POKECATCH_TRAINING;

  assert.equal(TP.targetRankForTier(0, 0), 0);
  assert.equal(TP.targetRankForTier(0, 3), 3);
  assert.equal(TP.targetRankForTier(1, 0), 1);
  assert.equal(TP.targetRankForTier(3, 1), 3);
  assert.equal(TP.targetRankForTier(3, 5), 5);
  assert.equal(TP.targetRankForTier(5, 2), 5);
  assert.equal(TP.targetRankForTier(6, 0), 5);
  assert.equal(TP.targetRankForTier(1, 0, true), 5);
});

test("potentialCandidates filters pre-evolutions when final-stage roster is sufficient and picks shiny ceiling", () => {
  const ctx = loadTrainingEnv();
  const TP = ctx.POKECATCH_TRAINING;
  const SIM = ctx.POKECATCH_SIM_ENGINE;

  const mons = [
    { uid: "u1", id: 248, level: 100, rank: 2, shiny: false },
    { uid: "u2", id: 248, level: 40, rank: 0, shiny: true, shinyBonus: 0.2 },
    { uid: "u3", id: 376, level: 90, rank: 1, shiny: false },
    { uid: "u4", id: 445, level: 85, rank: 0, shiny: false },
    { uid: "u5", id: 149, level: 80, rank: 0, shiny: false },
    { uid: "u6", id: 212, level: 80, rank: 0, shiny: false },
    { uid: "u7", id: 260, level: 80, rank: 0, shiny: false },
    // Pre-evolutions that must NOT be recommended for R5 gem investment
    { uid: "p1", id: 322, level: 97, rank: 0, shiny: false }, // Numel
    { uid: "p2", id: 114, level: 96, rank: 0, shiny: false }  // Tangela
  ];
  const cands = TP.potentialCandidates(mons, { info: (id) => SIM.monInfo(id), tier: 5 });
  const ids = new Set(cands.map((c) => c.id));
  assert.equal(ids.has(322), false, "Numel pre-evo should be excluded");
  assert.equal(ids.has(114), false, "Tangela pre-evo should be excluded");
  const ttar = cands.find((c) => c.id === 248);
  assert.ok(ttar);
  assert.equal(ttar.shiny, true, "Should pick owned shiny copy for higher stat ceiling");
  assert.equal(ttar.current.level, 40);
  assert.equal(ttar.target.rank, 5);
});

test("summarizeGemNeeds deducts shared inventory without double-counting and separates Tier 4 supreme gems", () => {
  const ctx = loadTrainingEnv();
  const TP = ctx.POKECATCH_TRAINING;

  const recs = [
    { key: "248:n", id: 248, gemTier: 2, types: ["rock", "dark"], current: { rank: 3 }, target: { rank: 5 } }, // needs 9
    { key: "461:n", id: 461, gemTier: 2, types: ["dark", "ice"], current: { rank: 4 }, target: { rank: 5 } },  // needs 5
    { key: "73831:n", id: 73831, gemTier: 4, types: ["ground", "fire"], current: { rank: 4 }, target: { rank: 5 } } // needs 5 supreme
  ];
  const inv = { "rock:2": 4, "dark:2": 6, "ground:4": 2 };
  const sum = TP.summarizeGemNeeds(recs, inv);

  // Tyranitar takes 4 rock:2 + 5 dark:2 = 9 covered (0 missing), leaving 1 dark:2
  assert.equal(sum.perMon["248:n"].need, 9);
  assert.equal(sum.perMon["248:n"].covered, 9);
  assert.equal(sum.perMon["248:n"].missing, 0);

  // Weavile gets remaining 1 dark:2, missing 4 rare gems (4 * 340 = 1360)
  assert.equal(sum.perMon["461:n"].need, 5);
  assert.equal(sum.perMon["461:n"].covered, 1);
  assert.equal(sum.perMon["461:n"].missing, 4);
  assert.equal(sum.perMon["461:n"].price, 4 * 340);

  // Primal Groudon takes 2 ground:4, missing 3 supreme gems (price 0 since not shop-buyable)
  assert.equal(sum.perMon["73831:n"].missing, 3);
  assert.equal(sum.perMon["73831:n"].price, 0);
  assert.equal(sum.total.supremeMissing, 3);
  assert.equal(sum.total.missing, 7);
  assert.equal(sum.total.price, 4 * 340);
});

test("refineTeamForProgress preserves exact slot order and never regresses win rate on v0.6.292 sim-engine", () => {
  const ctx = loadTrainingEnv();
  const TP = ctx.POKECATCH_TRAINING;
  const SIM = ctx.POKECATCH_SIM_ENGINE;

  const rosterIds = [382, 226, 80, 272, 503, 368, 55, 130, 131, 260, 350, 134];
  const mons = rosterIds.map((id, idx) => ({
    uid: `m_${id}`,
    id,
    level: id === 55 ? 100 : (60 + idx * 3),
    rank: id === 55 ? 1 : 0,
    shiny: false
  }));
  const cands = TP.potentialCandidates(mons, { info: (id) => SIM.monInfo(id), tier: 1 });
  const isLegal = TP.makeIsLegal({ isElite: true });
  const scoreMap = new Map();
  cands.forEach((c) => {
    const sc = SIM.scoreMonForBoss(73831, 1, c.spec);
    if (sc) scoreMap.set(c.key, Math.max(Number(sc.value) || 0, Number(sc.statusValue) || 0));
  });
  assert.ok(Math.max(...scoreMap.values()) > 0, "scoreMonForBoss should yield positive combat value");
  const potOpt = SIM.optimizeBossSquad(73831, 1, cands.map((c) => c.spec), { maxLeg: 1, isLegal });
  const potRecs = potOpt.squad.map((sp) => cands.find((c) => c.id === sp.id)).filter(Boolean);

  const refined = TP.refineTeamForProgress({
    engine: SIM,
    bossId: 73831,
    tier: 1,
    isLegal,
    maxLeg: 1,
    candidates: cands,
    team: potRecs,
    sim: potOpt.sim,
    scoreOf: (r) => scoreMap.get(r.key) || 0,
    preferProgress: true
  });

  // Verify exact final team simulation matches reported winRate and never drops below initial!
  const verify = SIM.simulateBossSquad(73831, 1, refined.team.map((r) => r.spec), 100);
  assert.equal(verify.winRate, refined.sim.winRate, "Reported sim must match exact slot-ordered team");
  assert.ok(verify.winRate >= potOpt.sim.winRate, `Expected winRate >= ${potOpt.sim.winRate}, got ${verify.winRate}`);
});

test("training respects special Pikachu rarity and shiny locks and marks Supreme forms", () => {
  const ctx = loadTrainingEnv();
  const candidates = ctx.POKECATCH_TRAINING.potentialCandidates(
    [90025, 90125, 90225, 49317].map(id => ({id, shiny:true})),
    {info:ctx.POKECATCH_SIM_ENGINE.monInfo}
  );
  assert.equal(candidates.length, 4);
  for (const c of candidates) {
    assert.equal(c.shiny, ![90125, 90225].includes(c.id));
    assert.equal(c.gemTier, ctx.GuideModels.budget(c.id, 0, 5).tier);
    if (c.id === 49317) assert.equal(c.tier, "至尊");
  }
});
