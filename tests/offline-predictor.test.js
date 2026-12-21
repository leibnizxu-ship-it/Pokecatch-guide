const test = require("node:test");
const assert = require("node:assert/strict");
const pred = require("../offline-predictor.js");

test("fmtClock formats HH:MM:SS with zero padding", () => {
  const d = new Date(2026, 11, 21, 3, 5, 9, 0);
  assert.equal(pred.fmtClock(d.getTime()), "03:05:09");
});

test("monName resolves base, mega, primal, and multi-form legend names", () => {
  const mockWin = {
    I18N_DATA: {
      "zh-Hans": {
        pokemon: {
          150: ["超梦"],
          382: ["盖欧卡"],
          645: ["土地云"],
          646: ["酋雷姆"],
          649: ["盖诺赛克特"],
          6: ["喷火龙"]
        }
      }
    },
    __pcgA: {
      FORMS: {
        baseOf(id) {
          if (id === 73821) return 382;
          if (id === 70006) return 6;
          if (id === 64904) return 649;
          if (id === 64501) return 645;
          if (id === 64601) return 646;
          if (id === 64602) return 646;
          return id;
        }
      }
    }
  };

  assert.equal(pred.monName(mockWin, 150), "超梦");
  assert.equal(pred.monName(mockWin, 73821), "原始盖欧卡");
  assert.equal(pred.monName(mockWin, 70006), "超级喷火龙");
  assert.equal(pred.monName(mockWin, 64904), "盖诺赛克特·冰冻卡带");
  assert.equal(pred.monName(mockWin, 64501), "土地云·灵兽形态");
  assert.equal(pred.monName(mockWin, 64601), "暗黑酋雷姆");
  assert.equal(pred.monName(mockWin, 64602), "焰白酋雷姆");
});

test("tagOf and interesting identify legends, raids, megas, and shinies", () => {
  const isLg = (id) => id === 64904;
  assert.equal(pred.tagOf({ id: 64904, where: "wild" }, "盖诺赛克特·冰冻卡带", isLg), "legend");
  assert.equal(pred.tagOf({ id: 150, where: "" }, "超梦", () => false), "legend");
  assert.equal(pred.tagOf({ id: 25, where: "Raid boss" }, "皮卡丘", () => false), "raid");
  assert.equal(pred.tagOf({ id: 70006, where: "" }, "超级喷火龙", () => false), "mega");
  assert.equal(pred.tagOf({ id: 25, where: "route 1" }, "皮卡丘", () => false), "rare");

  assert.equal(pred.interesting({ id: 25, shiny: true, where: "route 1" }, () => false), true);
  assert.equal(pred.interesting({ id: 25, shiny: false, where: "route 1" }, () => false), false);
  assert.equal(pred.interesting({ id: 64904, shiny: false, where: "" }, isLg), true);
});

test("extractSave supports raw save JSON and wrapped localStorage export", () => {
  const tick = 1797830000000;
  const raw = JSON.stringify({ lastTick: tick, mons: [] });
  const parsed = pred.extractSave(raw);
  assert.ok(parsed);
  assert.equal(parsed.tick, tick);

  const wrapped = JSON.stringify({ localStorage: { "gachamon-save-v1": raw } });
  const parsedWrapped = pred.extractSave(wrapped);
  assert.ok(parsedWrapped);
  assert.equal(parsedWrapped.tick, tick);
  assert.equal(parsedWrapped.raw, raw);

  assert.equal(pred.extractSave("{}"), null);
  assert.equal(pred.extractSave("not json"), null);
});

test("injectHead inserts base tag and prelude without breaking head", () => {
  const html = "<!doctype html><html><head><title>x</title></head><body></body></html>";
  const prelude = pred.buildPrelude('{"lastTick":1}');
  const out = pred.injectHead(html, "https://pokecatch-online.app", prelude);
  assert.ok(out.includes('<base href="https://pokecatch-online.app/">'));
  assert.ok(out.includes("window.__pcgH=[]"));
  assert.ok(out.includes("gachamon-save-v1"));
});

test("formatOfflineResult outputs shinies, legends, zones, +3m buffer, shift warning, and stats", () => {
  const tick = new Date(2026, 11, 21, 12, 0, 0, 0).getTime();
  const now = tick + 10 * 60000;
  const result = {
    steps: 4612,
    battles: 87,
    captures: 6,
    wallMs: 1800,
    early: true,
    shinies: [{ at: 40 * 60000, id: 150, name: "超梦", tag: "legend" }],
    legends: [
      { at: 40 * 60000, id: 150, name: "超梦", shiny: true, tag: "legend" },
      { at: 60 * 60000, id: 243, name: "雷公", shiny: false, tag: "legend" }
    ],
    events: [{ at: 70 * 60000, id: 70006, name: "超级喷火龙", shiny: false, tag: "mega" }],
    zones: [{ id: 144, name: "急冻鸟", can: true, tries: 2 }],
    allCaps: [{ at: 40 * 60000, id: 150, name: "超梦", shiny: true, where: "raid", tag: "legend" }]
  };

  const formatted = pred.formatOfflineResult(result, tick, now, { curTick: tick + 15 * 60000 });
  assert.equal(formatted.statusText, "预测 · 种子 12:00:00（当前存档估算）");
  assert.equal(formatted.recommendedAt, tick + 43 * 60000);
  assert.equal(formatted.shifted, 15 * 60000);
  assert.ok(formatted.lines.some((l) => l.includes("★ 异色神兽 超梦 · 离线 40 分（12:40:00）")));
  assert.ok(formatted.lines.some((l) => l.includes("◆ 普通神兽 雷公 · 离线 60 分（13:00:00）")));
  assert.ok(formatted.lines.some((l) => l.includes("传说区域 · 急冻鸟 现在可打 · 第 2 次尝试")));
  assert.ok(formatted.lines.some((l) => l.includes("建议 12:43 之后再进")));
  assert.ok(formatted.lines.some((l) => l.includes("实际建议 12:58 之后再进")));
  assert.ok(formatted.lines.some((l) => l.includes("快速模式")));
  assert.ok(formatted.lines.some((l) => l.includes("捕获明细 · 超梦闪[raid]")));
  assert.ok(formatted.lines.some((l) => l.includes("模拟 · 4612 步 · 87 场战斗 · 捕获 6 只 · 1.8 秒")));
});

test("formatOfflineResult clearly reports no legends encountered", () => {
  const tick = new Date(2026, 11, 21, 12, 0, 0, 0).getTime();
  const formatted = pred.formatOfflineResult(
    { steps: 1000, battles: 20, captures: 3, wallMs: 500, shinies: [], legends: [], events: [], zones: [], allCaps: [] },
    tick,
    tick
  );
  assert.ok(formatted.lines.some((l) => l.includes("本次 8 小时没遇到团体战神兽（共抓到 3 只）")));
});
