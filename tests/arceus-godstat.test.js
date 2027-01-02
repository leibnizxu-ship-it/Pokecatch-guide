const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const forms = [493, ...Array.from({ length: 17 }, (_, i) => 49301 + i)];
const arceus = (id, shiny = false, extra = {}) => ({ id, shiny, rank: 5, uid: id + "-" + shiny, ...extra });

for (const [name, dir] of [["guide", "../"], ["companion", "../allinone/companion/engine/"]]) {
  const ctx = vm.createContext({});
  for (const file of ["model-data.js", "sim-engine.js", "guide-models.js"]) {
    vm.runInContext(fs.readFileSync(require.resolve(dir + file), "utf8"), ctx);
  }
  const { GuideModels: guide, POKECATCH_SIM_ENGINE: sim } = ctx;

  test(name + " counts the 18 Rank V Arceus forms independently for normal and shiny", () => {
    for (const shiny of [false, true]) {
      const full = forms.map(id => arceus(id, shiny));
      const single = arceus(493, !shiny);
      const roster = [...full, single];
      const { mons } = guide.collection({ mons: roster }, []);
      assert.ok(mons.slice(0, 18).every(m => m.godStat === 0.2));
      assert.equal(mons[18].godStat, 0.01);
      assert.equal(sim.countArceusR5Forms(roster, shiny), 18);
      assert.equal(sim.countArceusR5Forms(roster, !shiny), 1);
      assert.equal(sim.computeGodStat(full[0], roster), 0.2);
      assert.equal(sim.computeGodStat(single, roster), 0.01);
      assert.equal(sim.computeGodStat(mons[18]), 0.01);
      assert.equal(sim.computeGodStat(single, full), 0);
      const partial = guide.collection({ mons: [...full.slice(0, 17), arceus(49317, !shiny)] }, []);
      assert.equal(partial.mons[0].godStat, 0.17);
      assert.equal(partial.mons[17].godStat, 0.01);
    }
  });

  test(name + " deduplicates #49300, includes owned away forms, and ignores loans and trades", () => {
    const excluded = [
      arceus(49303, true, { lent: { from: "friend" } }),
      arceus(49304, false, { borrowed: true }),
      arceus(49305, true, { activity: "trade" }),
      arceus(49306, false, { uid: "f:friend:id" }),
      arceus(49307, true, { isLent: true }),
    ];
    const save = {
      mons: [arceus(493), arceus(49300), arceus(49301, true, { rank: 4 }), ...excluded],
      under: { slots: [{ mons: [arceus(49302)] }] },
      pension: { mons: [{ mon: arceus(49302, true) }] },
      tradeOut: { mon: arceus(49308, true) },
    };
    const { mons } = guide.collection(save, []);
    assert.equal(sim.countArceusR5Forms(mons), 2);
    assert.equal(sim.countArceusR5Forms(mons, true), 1);
    assert.deepEqual(Array.from(mons.slice(0, 3), m => m.godStat), [0.02, 0.02, 0.01]);
    for (const m of [...mons.slice(3, 3 + excluded.length), mons.at(-1)]) {
      assert.equal(m.godStat, undefined);
      assert.equal(sim.computeGodStat(m, mons), 0);
    }
    const stale = arceus(493, true, { rank: 4, godStat: 0.2, arceusR5Count: 18 });
    const refreshed = guide.collection({ mons: [arceus(493), stale] }, []).mons[1];
    assert.equal(refreshed.godStat, undefined);
    assert.equal(sim.computeGodStat(refreshed), 0);
  });

  test(name + " excludes friend loans only for Arceus boss optimization", () => {
    const loans = [{ lent: {} }, { isLent: true }, { borrowed: true }, { uid: "f:u:1" }]
      .map((loan, index) => ({ id: 150 + index, level: 100, ...loan }));
    for (const boss of [493, 49300, 49317]) {
      assert.equal(sim.optimizeBossSquad(boss, 0, loans).squad.length, 0);
    }
    assert.equal(sim.optimizeBossSquad(144, 0, [loans[0]]).squad.length, 1);
  });

  test(name + " Mega raid forecast describes the first bonus after 250 failed attempts", () => {
    assert.equal(guide.megaRaidCapture(249).pity, 0);
    assert.equal(guide.megaRaidCapture(250).pity, 0.001);
    for (const mode of ["mega", "megaraid"]) {
      assert.match(guide.forecast(mode, 251)[1], /累计失败满 250 次后，下一次起每次 \+0\.1%/);
    }
  });
}
