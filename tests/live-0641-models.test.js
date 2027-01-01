const test = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");

const model = require("../model-data.js");
const companion = require("../allinone/companion/engine/model-data.js");
const engine = require("../sim-engine.js");
const companionEngine = require("../allinone/companion/engine/sim-engine.js");

test("both v0.6.41 snapshots keep Jirachi gifts separate from timed Day Care supports", () => {
  for (const data of [model, companion]) {
    assert.equal(data.version, "0.6.41");
    assert.equal(data.date, "2026-12-31");
    assert.equal(data.build, "8d943327fc");
    assert.equal(data.source, "https://pokecatch-online.app/bundle/app.b24eef4629.js");
    assert.equal(data.sha256, "b24eef46296f786b553799317c35bab96ca95d9cb3f69efde312d363ecf2bde9");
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

test("both simulators and companion zone records match the complete v0.6.41 Elite tables", () => {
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
