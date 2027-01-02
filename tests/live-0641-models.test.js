const test = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");

const model = require("../model-data.js");
const companion = require("../allinone/companion/engine/model-data.js");
const engine = require("../sim-engine.js");
const companionEngine = require("../allinone/companion/engine/sim-engine.js");

test("v0.6.422 guide and companion ship identical models including theme rerolls and companion data", () => {
  const fs = require("node:fs");
  assert.ok(fs.readFileSync(require.resolve("../model-data.js")).equals(
    fs.readFileSync(require.resolve("../allinone/companion/engine/model-data.js"))));
  assert.equal(model.UNDERGROUND.THEME_REROLL, 20);
  assert.equal(model.UNDERGROUND.REROLL, 5000);
  assert.equal(Object.keys(model.market).length, 721);
  assert.deepEqual(model.market[233][4], [474]);
  assert.equal(Object.keys(model.attackPair).length, 910);
  assert.equal(model.LEGEND_ZONES[386].hp, 14.206);
  assert.equal(model.LEGEND_ZONES[386].formKnobs[38603].hp, 8.961);
  assert.equal(model.WORLD_TRADE.SHINY_MYST.POP, 2/3);
});

test("both v0.6.422 snapshots keep Jirachi gifts separate from timed Day Care supports", () => {
  for (const data of [model, companion]) {
    assert.equal(data.version, "0.6.422");
    assert.equal(data.date, "2027-01-02");
    assert.equal(data.changelogDate, "2027-01-02");
    assert.deepEqual(data.VIVILLON, { GIFT: 0.005, SURE: 300, LEVEL: 12 });
    assert.equal(data.build, "fee7176d66");
    assert.equal(data.source, "https://pokecatch-online.app/bundle/app.6dc1e3bcd9.js");
    assert.equal(data.sha256, "6dc1e3bcd9477f01dd188061a403e3ed79e237fbc571fe642c99ec2cfa0d425e");
    const supports = data.PENSION.SUPPORTS;
    assert.equal(data.PENSION.SUPPORT, 2);
    assert.ok(!("SUPPORT_HOLD_MS" in data.PENSION));
    assert.ok(!("wish" in supports));
    for (const key of ["eggs", "hatch", "level", "lift", "polish"]) assert.equal(supports[key].hold, 4);
    assert.deepEqual(supports.eggs.v, [1.05, 1.08, 1.1, 1.15, 1.2, 1.25, 1.3]);
    assert.deepEqual(supports.hatch.v, [260, 250, 240, 230, 220, 210, 210]);
    assert.deepEqual(supports.hatch.two, [10, 12, 14, 16, 18, 20, 25]);
    assert.deepEqual(supports.level.v, [10, 20, 30, 40, 50, 60, 70]);
    assert.deepEqual(supports.candy.size, ["xl", "xl", "xl", "xl", "big", "big", "big"]);
    assert.deepEqual(supports.seek.v["starf-berry"], [4320, 2880, 2160, 1440, 1080, 720, 540]);
    assert.equal(data.WISH.mon, 385);
    assert.deepEqual(data.WISH.rare, ["egg", "geode"]);
    assert.deepEqual(data.WISH.gifts.money.n, [150000, 250000, 400000, 700000, 1000000, 2000000]);
    for (const gift of Object.values(data.WISH.gifts)) {
      assert.equal(gift.n.length, 6);
      assert.equal(gift.w.length, 6);
    }
    const tableHash = obj => createHash("sha256").update(JSON.stringify(obj)).digest("hex");
    assert.equal(tableHash(supports), "c96b3e4a719617a9b4f73006472ffacabac77139a376692a169bef8265f9699a");
    assert.equal(tableHash(data.WISH), "bcc6e7b12b1fbfcd185e134abf618f687a4888ac5355a27cf249d3c4920ec065");
  }
  assert.deepEqual(companion.PENSION, model.PENSION);
  assert.deepEqual(companion.WISH, model.WISH);
});

test("both simulators and companion zone records match the complete v0.6.422 Elite tables", () => {
  // SHA-256 of JSON.stringify on the numeric-keyed ELITE_ADJ41 and ELITE_CHROMA41 snapshots.
  const digest = table => createHash("sha256").update(JSON.stringify(table)).digest("hex");
  for (const sim of [engine, companionEngine]) {
    assert.equal(Object.keys(sim.ELITE_ADJ).length, 89);
    assert.equal(Object.keys(sim.ELITE_CHROMA).length, 90);
    assert.deepEqual(sim.ELITE_ADJ[150][4], [0.718, 1.63]);
    assert.deepEqual(sim.ELITE_ADJ[383][4], [1.03, 1.136]);
    assert.deepEqual(sim.ELITE_CHROMA[150], [0.792, 0.861]);
    assert.deepEqual(sim.ELITE_CHROMA[64901], [0.807, 0.429]);
    assert.equal(digest(sim.ELITE_ADJ), "a1f7b00c289994ef607efaba490699f7f49979026c63442b4f27dd3716476a4e");
    assert.equal(digest(sim.ELITE_CHROMA), "6f2270c316cfb5b9e184f0318ce6b5eeb533c27405cc8a75469c4a167da8ebb5");
    assert.deepEqual(sim.ELITE_ADJ, companion.ELITE_ADJ);
    assert.deepEqual(sim.ELITE_CHROMA, companion.ELITE_CHROMA);
  }
  for (const zones of [companion.LEGEND_ZONES, companion.MEGA_ZONES]) {
    for (const [id, zone] of Object.entries(zones)) {
      assert.deepEqual(zone.ELITE_ADJ, companion.ELITE_ADJ[id] ?? null, id);
    }
  }
});

test("combat uses the new tier power, Douse Drive override and separate world boss scaling", () => {
  for (const sim of [engine, companionEngine]) {
    const power = (id, tier) => sim.zoneInfo(id).knobs[tier].power;
    assert.equal(power(150, 0), 0.349);
    assert.equal(power(150, 3), 1.328);
    assert.equal(power(383, 5), 1.136);
    assert.equal(power(71502, 6), 0.859 * 0.858);
    assert.equal(power(64901, 6), 1.678 * 0.429);
    assert.equal(power(64902, 6), 1.678 * 0.809);
    assert.equal(power(493, 4), 1.223 * 0.877);
    assert.equal(power(493, 5), 1.223 * 0.96);
    assert.equal(power(493, 6), 1.223 * 0.889 * 0.885);
  }
});
