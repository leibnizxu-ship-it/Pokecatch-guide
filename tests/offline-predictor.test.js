const test = require("node:test");
const assert = require("node:assert/strict");
const pred = require("../offline-predictor.js");

test("fmtClock formats HH:MM:SS with zero padding", () => {
  const d = new Date(2026, 11, 21, 3, 5, 9, 0);
  assert.equal(pred.fmtClock(d.getTime()), "03:05:09");
});

test("monName resolves base, Mega X/Y, primal, Hoopa Unbound, Pumpkaboo sizes, Unown, and special Pikachus", () => {
  const mockWin = {
    I18N: {
      "zh-Hans": {
        "Forme Originelle": "起源形态",
        "Caverne Courage": "立志洞窟"
      }
    },
    I18N_DATA: {
      "zh-Hans": {
        pokemon: {
          6: ["喷火龙"],
          25: ["皮卡丘"],
          150: ["超梦"],
          201: ["未知图腾"],
          382: ["盖欧卡"],
          487: ["骑拉帝纳"],
          645: ["土地云"],
          646: ["酋雷姆"],
          649: ["盖诺赛克特"],
          710: ["南瓜精"],
          711: ["南瓜怪人"],
          720: ["胡帕"]
        }
      }
    },
    __pcgA: {
      FORMS: {
        baseOf(id) {
          if (id === 73821) return 382;
          if (id === 70061 || id === 70062) return 6;
          if (id === 71501 || id === 71502) return 150;
          if (id >= 71001 && id <= 71003) return 710;
          if (id >= 71101 && id <= 71103) return 711;
          if (id === 72001) return 720;
          if (id === 48701) return 487;
          if (id === 64904) return 649;
          if (id === 64501) return 645;
          if (id === 64601 || id === 64602) return 646;
          return id;
        },
        isMega(id) {
          return [73821, 70061, 70062, 71501, 71502].includes(id);
        },
        tagOf(id) {
          if (id === 73821) return "P";
          if (id === 70061 || id === 71501) return "MX";
          if (id === 70062 || id === 71502) return "MY";
          return "";
        },
        label(id) {
          if (id === 48701) return "Forme Originelle";
          return "";
        }
      }
    }
  };

  assert.equal(pred.monName(mockWin, 150), "超梦");
  assert.equal(pred.monName(mockWin, 73821), "原始盖欧卡");
  assert.equal(pred.monName(mockWin, 70061), "超级喷火龙X");
  assert.equal(pred.monName(mockWin, 70062), "超级喷火龙Y");
  assert.equal(pred.monName(mockWin, 71501), "超级超梦X");
  assert.equal(pred.monName(mockWin, 71502), "超级超梦Y");
  assert.equal(pred.monName(mockWin, 72001), "解放胡帕");
  assert.equal(pred.monName(mockWin, 71001), "南瓜精·小尺寸");
  assert.equal(pred.monName(mockWin, 71103), "南瓜怪人·特大尺寸");
  assert.equal(pred.monName(mockWin, 48701), "骑拉帝纳·起源形态");
  assert.equal(pred.monName(mockWin, 20101), "未知图腾·B");
  assert.equal(pred.monName(mockWin, 20127), "未知图腾·?");
  assert.equal(pred.monName(mockWin, 90025), "皮卡丘（特别个体）");
  assert.equal(pred.monName(mockWin, 90225), "插画家皮卡丘");
  assert.equal(pred.monName(mockWin, 64904), "盖诺赛克特·冰冻卡带");
  assert.equal(pred.monName(mockWin, 64501), "土地云·灵兽形态");
  assert.equal(pred.monName(mockWin, 64601), "暗黑酋雷姆");
  assert.equal(pred.monName(mockWin, 64602), "焰白酋雷姆");
  assert.equal(pred.tr(mockWin, "Caverne Courage"), "立志洞窟");
});

test("tagOf and interesting distinguish true megas and legends from Pumpkaboo sizes and special Pikachus", () => {
  const isLg = (id) => id === 64904;
  assert.equal(pred.tagOf({ id: 64904, where: "wild" }, "盖诺赛克特·冰冻卡带", isLg), "legend");
  assert.equal(pred.tagOf({ id: 72001, where: "wild" }, "解放胡帕", () => false), "legend");
  assert.equal(pred.tagOf({ id: 150, where: "" }, "超梦", () => false), "legend");
  assert.equal(pred.tagOf({ id: 25, where: "Raid boss" }, "皮卡丘", () => false), "raid");
  assert.equal(pred.tagOf({ id: 70061, where: "" }, "超级喷火龙X", () => false), "mega");
  assert.equal(pred.tagOf({ id: 71001, where: "Route 16" }, "南瓜精·小尺寸", () => false), "rare");
  assert.equal(pred.tagOf({ id: 90025, where: "gift" }, "皮卡丘（特别个体）", () => false), "rare");

  assert.equal(pred.interesting({ id: 25, shiny: true, where: "route 1" }, () => false), true);
  assert.equal(pred.interesting({ id: 25, shiny: false, where: "route 1" }, () => false), false);
  assert.equal(pred.interesting({ id: 71001, shiny: false, where: "Route 16" }, () => false), false);
  assert.equal(pred.interesting({ id: 90225, shiny: false, where: "gift" }, () => false), false);
  assert.equal(pred.interesting({ id: 70062, shiny: false, where: "wild" }, () => false), true);
  assert.equal(pred.interesting({ id: 64904, shiny: false, where: "" }, isLg), true);
});

test("extractSave supports raw save, string-wrapped, object-wrapped, and fmt:2 compressed saves", () => {
  const tick = 1797830000000;
  const raw = JSON.stringify({ lastTick: tick, mons: [] });
  const parsed = pred.extractSave(raw);
  assert.ok(parsed);
  assert.equal(parsed.tick, tick);

  const wrappedStr = JSON.stringify({ localStorage: { "gachamon-save-v1": raw } });
  const parsedWrappedStr = pred.extractSave(wrappedStr);
  assert.ok(parsedWrappedStr);
  assert.equal(parsedWrappedStr.tick, tick);
  assert.equal(parsedWrappedStr.raw, raw);

  const wrappedObj = JSON.stringify({ localStorage: { "gachamon-save-v1": { fmt: 2, lastTick: tick, mz: { m: [] } } } });
  const parsedWrappedObj = pred.extractSave(wrappedObj);
  assert.ok(parsedWrappedObj);
  assert.equal(parsedWrappedObj.tick, tick);
  assert.equal(parsedWrappedObj.save.fmt, 2);

  assert.equal(pred.extractSave("{}"), null);
  assert.equal(pred.extractSave("not json"), null);
});

test("buildPrelude injects zh-Hans language, save key, and optional targetNow clock + ?clock= HEAD pin", () => {
  const targetNow = 1796314520223;
  const html = "<!doctype html><html><head><title>x</title></head><body></body></html>";
  const prelude = pred.buildPrelude('{"lastTick":1}', targetNow);
  const out = pred.injectHead(html, "https://pokecatch-online.app", prelude);
  assert.ok(out.includes('<base href="https://pokecatch-online.app/">'));
  assert.ok(out.includes("window.__pcgH=[]"));
  assert.ok(out.includes("gachamon-save-v1"));
  assert.ok(out.includes('"pokecatch.lang":"zh-Hans"'));
  assert.ok(out.includes("window.__pcgNow=" + targetNow));
  assert.ok(out.includes('"?clock="'));
});

test("formatOfflineResult outputs shinies, legends, gems, fled shinies, tower, pension, +3m buffer, and shift", () => {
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
    gems: [{ at: 50 * 60000, key: "charizardite-x", name: "喷火龙进化石Ｘ", shiny: true, id: 6 }],
    shinyFled: 1,
    firstFledAt: 25 * 60000,
    tower: { kind: "candy", floor: 35, floors: 15, ended: false, got: [{ key: "rare-candy", name: "神奇糖果", n: 4 }] },
    pension: { candies: 48, eggs: 2, shinyEggs: 1, eggNames: ["小火龙闪", "杰尼龟"] },
    events: [{ at: 70 * 60000, id: 70061, name: "超级喷火龙X", shiny: false, tag: "mega" }],
    zones: [{ id: 144, name: "急冻鸟", can: true, tries: 2 }],
    allCaps: [{ at: 40 * 60000, id: 150, name: "超梦", shiny: true, where: "团体战", tag: "legend" }]
  };

  const formatted = pred.formatOfflineResult(result, tick, now, { curTick: tick + 15 * 60000 });
  assert.equal(formatted.statusText, "预测 · 种子 12:00:00（当前存档估算）");
  assert.equal(formatted.recommendedAt, tick + 43 * 60000);
  assert.equal(formatted.shifted, 15 * 60000);
  assert.ok(formatted.lines.some((l) => l.includes("★ 异色神兽 超梦 · 离线 40 分（12:40:00）")));
  assert.ok(formatted.lines.some((l) => l.includes("◆ 普通神兽 雷公 · 离线 60 分（13:00:00）")));
  assert.ok(formatted.lines.some((l) => l.includes("★ 异色进化石 喷火龙进化石Ｘ · 离线 50 分")));
  assert.ok(formatted.lines.some((l) => l.includes("1 只野生异色未能抓获逃跑")));
  assert.ok(formatted.lines.some((l) => l.includes("糖果工厂 · 推进至第 35 层（+15 层） · 战利品 +4 神奇糖果")));
  assert.ok(formatted.lines.some((l) => l.includes("培育屋（8h）· +48 颗糖果 · 产蛋 2 枚（★ 含异色蛋 1 枚：小火龙闪、杰尼龟）")));
  assert.ok(formatted.lines.some((l) => l.includes("传说区域 · 急冻鸟 现在可打 · 第 2 次尝试")));
  assert.ok(formatted.lines.some((l) => l.includes("建议 12:43 之后再进")));
  assert.ok(formatted.lines.some((l) => l.includes("实际建议 12:58 之后再进")));
  assert.ok(formatted.lines.some((l) => l.includes("快速模式")));
  assert.ok(formatted.lines.some((l) => l.includes("捕获明细 · 超梦闪[团体战]")));
  assert.ok(formatted.lines.some((l) => l.includes("模拟 · 4612 步 · 87 场战斗 · 捕获 6 只 · 1.8 秒")));
});

test("formatOfflineResult enforces Elite/League 15m freeze floor, 8h cap warning, duplicate zone clear, and empty team", () => {
  const tick = new Date(2026, 11, 21, 12, 0, 0, 0).getTime();

  // Empty team
  const emptyRes = pred.formatOfflineResult({ emptyTeam: true }, tick, tick);
  assert.equal(emptyRes.recommendedAt, 0);
  assert.ok(emptyRes.lines.some((l) => l.includes("当前出战队伍为空")));

  // Elite freeze clamps an 8-minute wild shiny to 15m + 3m = 18m (12:18) so login doesn't hit FREEZE_MS
  const freezeRes = pred.formatOfflineResult(
    {
      eliteFreeze: true,
      eliteFreezeKind: "elite",
      steps: 500,
      battles: 20,
      captures: 1,
      shinies: [{ at: 8 * 60000, id: 25, name: "皮卡丘", tag: "rare" }],
      legends: []
    },
    tick,
    tick
  );
  assert.equal(freezeRes.recommendedAt, tick + 18 * 60000);
  assert.ok(freezeRes.lines.some((l) => l.includes("离线 ≤15 分钟将冻结挂机进度")));
  assert.ok(freezeRes.lines.some((l) => l.includes("建议 12:18 之后再进")));

  // Near 8h ceiling (479 min) clamps recommendedAt to <= tick + 8h (20:00)
  const capRes = pred.formatOfflineResult(
    {
      done: true,
      steps: 25000,
      battles: 900,
      captures: 0,
      legendZone: { id: 482, name: "亚克诺姆", caught: true, at: 479 * 60000 }
    },
    tick,
    tick
  );
  assert.ok(capRes.recommendedAt <= tick + pred.HORIZON_MS);
  assert.ok(capRes.lines.some((l) => l.includes("◆ 传说区域通关 亚克诺姆 · 离线 479 分")));
  assert.ok(capRes.lines.some((l) => l.includes("离线结算上限 8 小时")));
});

test("formatOfflineResult clearly reports no legends encountered", () => {
  const tick = new Date(2026, 11, 21, 12, 0, 0, 0).getTime();
  const formatted = pred.formatOfflineResult(
    { done: true, steps: 1000, battles: 20, captures: 3, wallMs: 500, shinies: [], legends: [], events: [], zones: [], allCaps: [] },
    tick,
    tick
  );
  assert.ok(formatted.lines.some((l) => l.includes("本次 8 小时没遇到团体战神兽（共抓到 3 只）")));
});
