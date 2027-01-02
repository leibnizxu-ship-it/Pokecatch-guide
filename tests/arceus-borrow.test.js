const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const companion = file => read("allinone/companion/" + file + ".js");
const now = Date.parse("2027-01-02T12:00:00Z");
const warning = /挑战阿尔宙斯不可借用好友宝可梦/;
const own = { uid: "own", id: 1, level: 30, rank: 1 };
const loans = [
  { uid: "flag", id: 1, borrowed: true }, // Stronger copy of the owned variant
  { uid: "lent", id: 4, isLent: true },
  { uid: "f:a:x", id: 7 },
  { uid: "imported", id: 16, _borrowed: true },
  { uid: "alias", id: 19, sourceUid: "f:c:z" },
  { uid: "copy", id: 25, lent: { from: "a" } }
].map(m => ({ ...m, level: 100, rank: 5 }));
const save = { mons: [own, ...loans], adv: {}, dex: {}, fl: { copies: { "f:b:y": { id: 150 } } } };
const requests = [
  { mode: "wb_capture" }, { mode: "wb_shield" },
  { mode: "legend", bossId: 493 }, { mode: "legend", bossId: 49300 },
  { mode: "legend", bossId: 49305 }, { mode: "legend", bossId: 49317 },
  { mode: "legend", bossId: 144, zoneId: 493 },
  { mode: "legend", bossId: 144, key: "zone:493" }
];

function loadSolver() {
  const ctx = vm.createContext({});
  for (const file of ["engine/model-data", "engine/sim-engine", "engine/guide-models", "engine/raid-model", "bg-team-solver"]) {
    vm.runInContext(companion(file), ctx, { filename: file });
  }
  return ctx.PcgTeamSolver;
}

test("Arceus solver excludes every loan before dedup, protects all shield waves and rejects loan evaluations", () => {
  const solver = loadSolver();
  const raw = JSON.stringify(save);
  for (const target of requests) {
    const req = { ...target, now, includeFriends: true, maxFriends: 4 };
    const result = solver.solveBattleTeam(raw, req);
    assert.ok(result.ok, result.error);
    for (const team of [result, ...(result.meta.waves || [])]) assert.deepEqual([...team.uids], ["own"]);
    assert.deepEqual(Array.from(solver.validateTeamLegality(save.mons, req), m => m.uid), ["own"]);
    for (const uid of [...loans.map(m => m.uid), "f:b:y", "f:unsynced:x"]) {
      const ev = solver.evaluateBattleTeam(raw, { ...req, teamUids: ["own", uid] });
      assert.equal(ev.ok, false);
      assert.match(ev.error, warning);
    }
  }
  const req = { mode: "wb_shield", now };
  const changed = { ...save, mons: save.mons.map(m => ({ ...m, borrowed: true })) };
  assert.equal(solver.solveBattleTeam(JSON.stringify(changed), req).ok, false, "do not reuse cached eligibility");
});

test("Arceus overrides split raid friend offers without disabling ordinary friend raids", () => {
  const solver = loadSolver();
  const raw = JSON.stringify({ ...save, mons: [own] });
  const friends = [{ uid: "a", name: "Alice", status: "accepted", lend: [{ u: "x", id: 445, rank: 5, level: 100 }] }];
  const req = { mode: "shiny_raid", now, friends, includeFriends: true, maxFriends: 4, splitRaid: true };
  for (const bossId of [493, 49301, 144]) {
    const result = solver.solveBattleTeam(raw, { ...req, bossId });
    assert.ok(result.ok, result.error);
    assert.equal(result.uids.includes("f:a:x"), bossId === 144);
  }
});

function loadLineup(sendMessage) {
  const ctx = vm.createContext({
    chrome: { runtime: { id: "test", sendMessage } },
    localStorage: { getItem: key => key === "gachamon-save-v1" ? JSON.stringify(save) : null },
    setTimeout, clearTimeout
  });
  vm.runInContext(companion("auto-lineup").replace("  boot();", "  root.requestTeam = requestBattleSolution;"), ctx);
  return ctx;
}

test("Arceus auto-lineup disables borrowing in requests and strips stale slots, UIDs and waves", async () => {
  let sent;
  const ctx = loadLineup(({ req }, reply) => {
    sent = req;
    const slots = [own, ...loans, { uid: "stale", id: 445, borrowed: true }];
    const team = { slots, uids: [...slots.map(m => m.uid), "f:missing:slot"] };
    reply({ ok: true, mode: req.mode, ...team, meta: { waves: [team] } });
  });
  for (const target of requests) {
    const result = await ctx.requestTeam({ ...target, includeFriends: true, maxFriends: 4, friends: loans });
    assert.equal(sent.includeFriends, false);
    assert.equal(sent.maxFriends, 0);
    assert.equal(sent.friends.length, 0);
    assert.ok(result.ok, result.error);
    for (const team of [result, ...result.meta.waves]) {
      assert.deepEqual([...team.uids], ["own"]);
      assert.deepEqual(Array.from(team.slots, m => m.uid), ["own"]);
    }
  }
});

test("Arceus picker never opens the lend tab for a single tap, direct fill or undo", async () => {
  const api = loadLineup().__PCG_AUTO_LINEUP__;
  const picker = { classList: { contains: name => name === "open" }, querySelector: () => null };
  const head = { querySelector: sel => sel === ".evt-leg.wb-leg" ? {} : null };
  const doc = {
    querySelector(sel) {
      if (sel === "#evt-pick") return picker;
      if (sel === "#evt-pick-head") return head;
      if (sel === "#evt-advline") return { hidden: false };
      assert.doesNotMatch(sel, /data-tab="lend"|#evt-lend$/);
      return null;
    },
    querySelectorAll: () => []
  };
  assert.equal(api.identifyContext(doc).maxFriends, 0);
  assert.equal(api.identifyDetailPanelContext({ dataset: { wbGems: "" } }, doc), null);
  assert.equal(api.identifyDetailPanelContext({ dataset: { wbzTeam: "" } }, doc).includeFriends, false);
  for (const slot of loans) {
    const single = await api.toggleOrAddSingleMon(slot, { key: "zone:493" }, doc);
    assert.match(single.error, warning);
    for (const isUndo of [false, true]) {
      const result = await api.fillTeam([slot.uid], { doc, isUndo });
      assert.match(result.error, warning);
    }
  }
});

test("fillTeam rechecks the live boss and zone when a previous picker session is stale", async () => {
  const api = loadLineup().__PCG_AUTO_LINEUP__;
  const img = { dataset: { id: "150" } };
  const zone = { dataset: { lzTeam: "150" } };
  const doc = {
    querySelector(sel) {
      if (sel === "#evt-pick") return { classList: { contains: name => name === "open" }, querySelector: () => null };
      if (sel === "#evt-pick-head") return { querySelector: s => s === ".evt-leg img" ? img : null };
      if (sel === ".screen.active") return { id: "screen-map" };
      return null;
    },
    querySelectorAll: sel => sel === "#map-root [data-lz-team]" ? [zone] : []
  };
  assert.equal((await api.fillTeam([], { doc })).ok, true);

  img.dataset.id = "49305";
  const slots = [{ uid: "stale", sourceUid: "f:c:z" }];
  assert.match((await api.fillTeam(["stale"], { doc, slots })).error, warning);

  img.dataset.id = "150";
  zone.dataset.lzTeam = "493";
  assert.match((await api.fillTeam(["imported"], { doc, isUndo: true })).error, warning);
});
