const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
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

test("fmtDuration and formatWhereLabel format elapsed durations and source labels cleanly", () => {
  assert.equal(pred.fmtDuration(0), "0 分钟");
  assert.equal(pred.fmtDuration(-100), "0 分钟");
  assert.equal(pred.fmtDuration(25000), "25 秒");
  assert.equal(pred.fmtDuration(18 * 60000), "18 分钟");
  assert.equal(pred.fmtDuration(60 * 60000), "1 小时");
  assert.equal(pred.fmtDuration(95 * 60000), "1 小时 35 分");
  assert.equal(pred.fmtDuration(pred.HORIZON_MS), "8 小时");

  assert.equal(pred.formatWhereLabel("传说超级团体战"), "传说超级团体战");
  assert.equal(pred.formatWhereLabel("Legendary Mega Raid"), "传说超级团体战");
  assert.equal(pred.formatWhereLabel("Méga-Raid Légendaire"), "传说超级团体战");
  assert.equal(pred.formatWhereLabel("Raid Chromatique"), "异色团体战");
  assert.equal(pred.formatWhereLabel("wild"), "野外");
  assert.equal(pred.formatWhereLabel("Route 16"), "Route 16");
  assert.equal(pred.formatWhereLabel(""), "未知来源");
  assert.equal(pred.formatWhereLabel("-"), "未知来源");
});

test("formatOfflineResult outputs shinies, legends, gems, fled shinies, tower, pension, +3m buffer, shift, and detailed sub hints", () => {
  const tick = new Date(2026, 11, 21, 12, 0, 0, 0).getTime();
  const now = tick + 10 * 60000;
  const result = {
    steps: 4612,
    battles: 87,
    captures: 6,
    wallMs: 1800,
    elapsed: 40 * 60000,
    done: false,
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
  assert.equal(formatted.statusText, "预测 · 战斗种子 12:00:00（当前存档估算）");
  assert.equal(formatted.recommendedAt, tick + 43 * 60000);
  assert.equal(formatted.shifted, 15 * 60000);
  assert.deepEqual(
    formatted.lines,
    formatted.items.map((x) => x.text)
  );
  assert.equal(formatted.items[0].kind, "stats", "Simulation stats summary must be pinned at index 0");
  assert.ok(
    formatted.items[0].text.includes("模拟统计 · 离线推进 40 分钟（快速模式命中即停） · 实战 87 场 · 捕获 6 只 · 本机用时 1.8 秒")
  );
  assert.ok(formatted.lines.some((l) => l.includes("★ 异色神兽 超梦 · 离线 40 分（12:40:00）")));
  assert.ok(formatted.lines.some((l) => l.includes("◆ 普通神兽 雷公 · 离线 60 分（13:00:00）")));
  assert.ok(formatted.lines.some((l) => l.includes("★ 异色进化石 喷火龙进化石Ｘ · 离线 50 分")));
  assert.ok(formatted.lines.some((l) => l.includes("1 只野生异色未能抓获逃跑")));
  assert.ok(formatted.lines.some((l) => l.includes("糖果工厂 · 推进至第 35 层（+15 层） · 战利品 +4 神奇糖果")));
  assert.ok(formatted.lines.some((l) => l.includes("培育屋（8h 预估）· +48 颗糖果 · 产蛋 2 枚（★ 含异色蛋 1 枚：小火龙闪、杰尼龟）")));
  assert.ok(formatted.lines.some((l) => l.includes("传说区域 · 急冻鸟（当前可打 · 第 2 次尝试）")));
  assert.ok(formatted.lines.some((l) => l.includes("建议 12:43 后再进游戏")));
  assert.ok(formatted.lines.some((l) => l.includes("实际建议 12:58 后再进")));
  assert.ok(formatted.lines.some((l) => l.includes("快速模式已提前停止")));
  assert.ok(formatted.lines.some((l) => l.includes("捕获明细（共 6 只，展示前 1 只）· 超梦 ★异色 · 团体战（离线 40 分 / 12:40）")));

  // Actionable timing row must appear BEFORE secondary items (pension/zones)
  const timingIdx = formatted.items.findIndex((x) => x.kind === "timing");
  const zoneIdx = formatted.items.findIndex((x) => x.kind === "zone");
  assert.ok(timingIdx > 0 && zoneIdx > timingIdx, "Timing guidance must appear before secondary tower/pension/zone rows");

  // Verify explanatory sub hints on key items
  const timingItem = formatted.items[timingIdx];
  assert.ok(timingItem && timingItem.sub && timingItem.sub.includes("+3 分钟缓冲"));
  const anchorItem = formatted.items.find((x) => x.kind === "meta" && x.text.includes("时间锚点"));
  assert.ok(anchorItem && anchorItem.sub && anchorItem.sub.includes("lastTick"));
  const earlyItem = formatted.items.find((x) => x.kind === "meta" && x.text.includes("快速模式"));
  assert.ok(earlyItem && earlyItem.sub && earlyItem.sub.includes("取消勾选"));
  const zoneItem = formatted.items.find((x) => x.kind === "zone" && x.text.includes("传说区域"));
  assert.ok(zoneItem && zoneItem.sub && zoneItem.sub.includes("精英 I–V"));
  const detailItem = formatted.items.find((x) => x.kind === "detail");
  assert.ok(detailItem && detailItem.sub && detailItem.sub.includes("糖果"));
  const statsItem = formatted.items[0];
  assert.ok(
    statsItem &&
      statsItem.sub &&
      statsItem.sub.includes("4,612 步") &&
      statsItem.sub.includes("20 万步") &&
      statsItem.sub.includes("本机用时")
  );
});

test("formatOfflineResult clearly explains single Mega Raid shiny capture, >6 capture cap, 8h full coverage, and 200k step cap", () => {
  const tick = new Date(2026, 11, 21, 12, 0, 0, 0).getTime();

  // Exact scenario: Mega Latias shiny in Legendary Mega Raid, 2279 steps, 5 battles, 1 capture, 3.1s, with sub-minute seconds (42m 32s -> consistent 42 分 everywhere!)
  const raidRes = pred.formatOfflineResult(
    {
      steps: 2279,
      battles: 5,
      captures: 1,
      wallMs: 3100,
      elapsed: 42 * 60000 + 35000,
      done: false,
      early: true,
      shinies: [{ at: 42 * 60000 + 32000, id: 73801, name: "超级拉帝亚斯", tag: "legend" }],
      legends: [{ at: 42 * 60000 + 32000, id: 73801, name: "超级拉帝亚斯", shiny: true, tag: "legend" }],
      allCaps: [{ at: 42 * 60000 + 32000, id: 73801, name: "超级拉帝亚斯", shiny: true, where: "传说超级团体战", tag: "legend" }]
    },
    tick,
    tick + 50 * 60000
  );
  assert.equal(raidRes.items[0].kind, "stats", "Stats summary must be pinned at the top");
  assert.equal(
    raidRes.items[0].text,
    "模拟统计 · 离线推进 42 分钟（快速模式命中即停） · 实战 5 场 · 捕获 1 只 · 本机用时 3.1 秒"
  );
  assert.ok(raidRes.items[0].sub.includes("2,279 步"));
  const readyItem = raidRes.items.find((x) => x.kind === "timing-ready");
  assert.ok(readyItem && readyItem.sub && readyItem.sub.includes("+3 分钟"));
  const raidDetail = raidRes.items.find((x) => x.kind === "detail");
  assert.equal(raidDetail.text, "捕获明细（共 1 只）· 超级拉帝亚斯 ★异色 · 传说超级团体战（离线 42 分 / 12:42）");

  // >6 captures + missing at + at:0 + English source fallback + full 8h coverage
  const manyCaps = [];
  for (let i = 0; i < 8; i++) {
    manyCaps.push({
      at: i === 0 ? 0 : i === 1 ? undefined : i * 15 * 60000,
      id: 25 + i,
      name: "宝可梦" + (i + 1),
      shiny: i === 2,
      where: i === 0 ? "wild" : i === 1 ? "" : "Route " + i
    });
  }
  const fullRes = pred.formatOfflineResult(
    {
      done: true,
      early: false,
      elapsed: pred.HORIZON_MS,
      steps: 18400,
      battles: 320,
      captures: 8,
      wallMs: 2400,
      allCaps: manyCaps
    },
    tick,
    tick
  );
  assert.equal(fullRes.items[0].kind, "stats");
  assert.ok(fullRes.items[0].text.includes("完整推演 8 小时"));
  const manyDetail = fullRes.items.find((x) => x.kind === "detail");
  assert.ok(manyDetail.text.startsWith("捕获明细（共 8 只，展示前 6 只）· "));
  assert.ok(manyDetail.text.includes("宝可梦1 · 野外（离线 0 分 / 12:00）"));
  assert.ok(manyDetail.text.includes("；宝可梦2 · 未知来源；"));
  assert.ok(manyDetail.text.includes("宝可梦3 ★异色 · Route 2（离线 30 分 / 12:30）"));
  assert.ok(!manyDetail.text.includes("宝可梦7"));

  // 200k step cap truncation (done: false, early: false)
  const capStepRes = pred.formatOfflineResult(
    {
      done: false,
      early: false,
      elapsed: 200 * 60000,
      steps: 200005,
      battles: 1400,
      captures: 0,
      wallMs: 9500
    },
    tick,
    tick
  );
  assert.equal(capStepRes.items[0].kind, "stats");
  assert.ok(capStepRes.items[0].text.includes("推演至 20 万步上限（已覆盖 3 小时 20 分）"));
  const emptyCapItem = capStepRes.items.find((x) => x.kind === "empty");
  assert.ok(emptyCapItem && emptyCapItem.sub && emptyCapItem.sub.includes("20 万步上限"));
});

test("formatOfflineResult enforces Elite/League 15m freeze floor, 8h cap warning, duplicate zone clear, multi-zone sub dedup, and empty team", () => {
  const tick = new Date(2026, 11, 21, 12, 0, 0, 0).getTime();

  // Empty team
  const emptyRes = pred.formatOfflineResult({ emptyTeam: true }, tick, tick);
  assert.equal(emptyRes.recommendedAt, 0);
  assert.ok(emptyRes.lines.some((l) => l.includes("当前出战队伍为空")));
  assert.ok(emptyRes.items[0].sub && emptyRes.items[0].sub.includes("至少 1 只"));

  // Elite freeze clamps an 8-minute wild shiny to 15m + 3m = 18m (12:18) so login doesn't hit FREEZE_MS
  const freezeRes = pred.formatOfflineResult(
    {
      eliteFreeze: true,
      eliteFreezeKind: "elite",
      steps: 500,
      battles: 20,
      captures: 1,
      shinies: [{ at: 8 * 60000, id: 25, name: "皮卡丘", tag: "rare" }],
      legends: [],
      zones: [
        { id: 144, name: "急冻鸟", can: true, tries: 1 },
        { id: 145, name: "闪电鸟", can: false, tries: 3 }
      ]
    },
    tick,
    tick
  );
  assert.equal(freezeRes.recommendedAt, tick + 18 * 60000);
  assert.ok(freezeRes.lines.some((l) => l.includes("离线 ≤15 分钟会冻结进度")));
  assert.ok(freezeRes.lines.some((l) => l.includes("建议 12:18 后再进游戏")));
  const freezeWarn = freezeRes.items.find((x) => x.kind === "warn");
  assert.ok(freezeWarn && freezeWarn.sub && freezeWarn.sub.includes("精英 I–V"));
  const freezeTiming = freezeRes.items.find((x) => x.kind === "timing");
  assert.ok(freezeTiming && freezeTiming.sub && freezeTiming.sub.includes("15 分钟冻结阈值"));
  // Multi-zone: sub attached only once on last shown zone
  const zoneItems = freezeRes.items.filter((x) => x.kind === "zone");
  assert.equal(zoneItems.length, 2);
  assert.equal(zoneItems[0].sub, undefined);
  assert.ok(zoneItems[1].sub && zoneItems[1].sub.includes("精英 I–V"));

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
  assert.ok(capRes.lines.some((l) => l.includes("离线结算封顶 8 小时")));
  const capTiming = capRes.items.find((x) => x.kind === "timing");
  assert.ok(capTiming && capTiming.sub && capTiming.sub.includes("8 小时离线封顶"));
});

test("formatOfflineResult clearly reports no legends encountered and no-progress warning", () => {
  const tick = new Date(2026, 11, 21, 12, 0, 0, 0).getTime();
  const formatted = pred.formatOfflineResult(
    { done: true, steps: 1000, battles: 20, captures: 3, wallMs: 500, shinies: [], legends: [], events: [], zones: [], allCaps: [] },
    tick,
    tick
  );
  assert.equal(formatted.items[0].kind, "stats");
  assert.ok(formatted.lines.some((l) => l.includes("本次 8 小时未命中神兽（共捕获 3 只）")));
  const emptyItem = formatted.items.find((x) => x.kind === "empty");
  assert.ok(emptyItem && emptyItem.sub && emptyItem.sub.includes("普通捕获"));

  const stuck = pred.formatOfflineResult({ done: true, steps: 0, battles: 0, captures: 0 }, tick, tick);
  const stuckWarn = stuck.items.find((x) => x.kind === "warn");
  assert.ok(stuckWarn && stuckWarn.text.includes("模拟未推进") && stuckWarn.sub && stuckWarn.sub.includes("自动保存"));
});

test("site and sidebar show identical bossN guidance on hits, misses and truncated simulations", () => {
  const tick = Date.UTC(2027, 0, 2);
  const result = { done: true, battles: 8, captures: 0, zones: [{ id: 144, name: "急冻鸟", can: true }] };
  function hints(predictor) {
    const format = data => predictor.formatOfflineResult({ ...result, ...data }, tick, tick).items;
    const hit = format({ legendZone: { id: 144, name: "急冻鸟", caught: true, at: 60000 } });
    return {
      zone: hit.find(item => item.kind === "zone").sub,
      anchor: hit.find(item => item.text.startsWith("时间锚点")).sub,
      miss: format({}).find(item => item.kind === "empty").sub,
      capped: format({ done: false, steps: 200001 }).find(item => item.kind === "empty").sub
    };
  }
  const site = hints(pred);
  assert.deepEqual(hints(require("../allinone/companion/viewer/assets/offline-predictor.js")), site);
  assert.match(site.zone, /普通\/异色抓取与超级团本支持离线推进.*bossN 固定序列.*刷 lastTick 不改命中球数/);
  assert.match(site.zone, /普通捕获.*失败满 250 球后.*每球 \+0\.1%.*常规异色抓取固定 1%，无保底/);
  assert.match(site.zone, /周二超级团本.*普通、异色各自.*失败满 250 次后.*每次 \+0\.1%.*跨周二保留/);
  assert.match(site.zone, /精英 I–V.*≤15 分钟冻结.*超 15 分钟自动退出/);
  assert.match(site.anchor, /bossN 固定序列（bosscatch）.*lastTick 仅重随战斗.*不改变第几球抓获.*重新同步测算/);
  assert.match(site.miss, /bossN 固定序列.*刷 lastTick 不改命中球数.*投球推进 bossN.*金色蔓莓果.*切换目标重算/);
  assert.match(site.capped, /20 万步上限/);
  assert.ok(site.capped.includes(site.miss));
});

test("renderItems renders main/sub spans safely via textContent and prevents XSS injection", () => {
  function makeMockNode(tag, ownerDocument) {
    return {
      tagName: tag.toUpperCase(),
      className: "",
      _textContent: "",
      get textContent() {
        return this._textContent;
      },
      set textContent(v) {
        this._textContent = String(v);
        if (v === "") this.children = [];
      },
      innerHTMLUsed: false,
      set innerHTML(_v) {
        this.innerHTMLUsed = true;
      },
      children: [],
      ownerDocument,
      appendChild(child) {
        this.children.push(child);
        return child;
      }
    };
  }
  const mockDoc = {
    createElement(tag) {
      return makeMockNode(tag, mockDoc);
    }
  };
  const container = makeMockNode("div", mockDoc);

  // Empty state with showEmpty: true
  pred.renderItems(container, [], { showEmpty: true });
  assert.equal(container.innerHTMLUsed, false);
  assert.equal(container.children.length, 1);
  assert.equal(container.children[0].className, "offpred-line");
  assert.equal(container.children[0].children[0].className, "offpred-item-main");
  assert.equal(container.children[0].children[0].textContent, "本次模拟没有可展示的记录。");

  // XSS payloads in text, sub, and kind
  const xssText = '<img src=x onerror="alert(1)"> 超级拉帝亚斯';
  const xssSub = '<script>alert("xss")</script> 说明';
  pred.renderItems(container, [
    { kind: 'detail" onclick="alert(1)', text: xssText, sub: xssSub },
    { kind: "shiny-legend", text: "★ 异色神兽 超梦" }
  ]);
  assert.equal(container.innerHTMLUsed, false);
  assert.equal(container.children.length, 2);

  const row0 = container.children[0];
  assert.equal(row0.className, "offpred-line is-detailonclickalert1");
  assert.equal(row0.children.length, 2);
  assert.equal(row0.children[0].className, "offpred-item-main");
  assert.equal(row0.children[0].textContent, xssText);
  assert.equal(row0.children[0].innerHTMLUsed, false);
  assert.equal(row0.children[1].className, "offpred-item-sub");
  assert.equal(row0.children[1].textContent, xssSub);
  assert.equal(row0.children[1].innerHTMLUsed, false);

  const row1 = container.children[1];
  assert.equal(row1.className, "offpred-line is-shiny-legend");
  assert.equal(row1.children.length, 1);
  assert.equal(row1.children[0].className, "offpred-item-main");
  assert.equal(row1.children[0].textContent, "★ 异色神兽 超梦");
});

test("fmtCountdownHMS, armAlert, and disarmAlert track offline arrival reminder state cleanly", () => {
  assert.equal(pred.fmtCountdownHMS(0), "00:00");
  assert.equal(pred.fmtCountdownHMS(65000), "01:05");
  assert.equal(pred.fmtCountdownHMS(3661000), "1:01:01");

  const targetAt = Date.now() + 30 * 60000;
  assert.equal(pred.armAlert(0, "bad"), false);
  assert.equal(pred.armAlert(targetAt, "★ 异色神兽 超级拉帝亚斯"), true);
  const armed = pred.getAlertState();
  assert.equal(armed.armed, true);
  assert.equal(armed.targetAt, targetAt);
  assert.equal(armed.fired, false);
  assert.equal(armed.hitLabel, "★ 异色神兽 超级拉帝亚斯");

  pred.disarmAlert();
  const disarmed = pred.getAlertState();
  assert.equal(disarmed.armed, false);
  assert.equal(disarmed.targetAt, 0);
});

test("extractBundleUrls parses bundle/app.*.js and bundle/lang-zh-Hans.*.js from both index HTML and boot.js", () => {
  const directHtml = `<!doctype html><html><head>
    <script src="/bundle/lang-zh-Hans.d66374e368.js"></script>
    <script src="https://pokecatch-online.app/bundle/app.2f61b064ef.js"></script>
  </head></html>`;
  const direct = pred.extractBundleUrls(directHtml, "https://pokecatch-online.app");
  assert.equal(direct.appBundle, "app.2f61b064ef.js");
  assert.equal(direct.appUrl, "https://pokecatch-online.app/bundle/app.2f61b064ef.js");
  assert.equal(direct.langBundle, "lang-zh-Hans.d66374e368.js");
  assert.equal(direct.langUrl, "https://pokecatch-online.app/bundle/lang-zh-Hans.d66374e368.js");

  const bootShellHtml = `<!doctype html><html><head><script src="boot.js"></script></head></html>`;
  const shellInfo = pred.extractBundleUrls(bootShellHtml, "https://pokecatch-online.app");
  assert.equal(shellInfo.appUrl, "");
  assert.equal(shellInfo.bootUrl, "https://pokecatch-online.app/boot.js");

  const bootJs = `window.LANG_FILES={"zh-Hans":["https://pokecatch-online.app/bundle/lang-zh-Hans.aaaa111122.js"]};var n={js:"https://pokecatch-online.app/bundle/app.bbbb333344.js"};`;
  const fromBoot = pred.extractBundleUrls(bootJs, "https://pokecatch-online.app");
  assert.equal(fromBoot.appBundle, "app.bbbb333344.js");
  assert.equal(fromBoot.appUrl, "https://pokecatch-online.app/bundle/app.bbbb333344.js");
  assert.equal(fromBoot.langBundle, "lang-zh-Hans.aaaa111122.js");
  assert.equal(fromBoot.langUrl, "https://pokecatch-online.app/bundle/lang-zh-Hans.aaaa111122.js");
});

test("MV3 extension sandbox adapter fetches & caches bundles, reuses hidden sandbox iframe, and speaks OFFPRED_SANDBOX_* without srcdoc", async () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "offline-predictor.js"), "utf8");
  const fetchLog = [];
  const postedToSandbox = [];
  const winListeners = new Map();
  const createdIframes = [];

  const mockFetch = async (url) => {
    fetchLog.push(String(url));
    if (String(url) === "https://pokecatch-online.app/") {
      return {
        ok: true,
        status: 200,
        headers: { get: () => "text/html" },
        text: async () => `<!doctype html><html><head><script src="boot.js"></script></head></html>`
      };
    }
    if (String(url) === "https://pokecatch-online.app/boot.js") {
      return {
        ok: true,
        status: 200,
        headers: { get: () => "application/javascript" },
        text: async () => `window.LANG_FILES={"zh-Hans":["https://pokecatch-online.app/bundle/lang-zh-Hans.1111222233.js"]};n={js:"https://pokecatch-online.app/bundle/app.4444555566.js"};`
      };
    }
    if (String(url).endsWith("/bundle/app.4444555566.js")) {
      return {
        ok: true,
        status: 200,
        headers: { get: () => "application/javascript" },
        text: async () => "/* mock app bundle */"
      };
    }
    if (String(url).endsWith("/bundle/lang-zh-Hans.1111222233.js")) {
      return {
        ok: true,
        status: 200,
        headers: { get: () => "application/javascript" },
        text: async () => "/* mock zh-Hans lang bundle */"
      };
    }
    return { ok: false, status: 404, headers: { get: () => "text/plain" }, text: async () => "not found" };
  };

  function emitWindowMessage(data, source) {
    for (const fn of winListeners.get("message") || []) {
      fn({ data, source, origin: "null" });
    }
  }

  const fakeStorage = new Map();
  const mockFastCheckbox = { checked: true };
  const fakeDoc = {
    readyState: "complete",
    body: {
      appendChild(node) {
        node.isConnected = true;
        return node;
      }
    },
    getElementById(id) {
      if (id === "offpred-fast") return mockFastCheckbox;
      return null;
    },
    createElement(tag) {
      const listeners = new Map();
      const attrs = {};
      const node = {
        tagName: tag.toUpperCase(),
        style: {},
        isConnected: false,
        src: "",
        srcdoc: undefined,
        setAttribute(k, v) { attrs[k] = v; },
        addEventListener(t, fn) {
          if (!listeners.has(t)) listeners.set(t, []);
          listeners.get(t).push(fn);
        },
        remove() { this.isConnected = false; },
        contentWindow: {
          postMessage(msg, targetOrigin) {
            postedToSandbox.push({ msg, targetOrigin });
            if (msg.type === "OFFPRED_SANDBOX_PING") {
              setTimeout(() => emitWindowMessage({ type: "OFFPRED_SANDBOX_READY" }, node.contentWindow), 5);
            } else if (msg.type === "OFFPRED_SANDBOX_RUN") {
              setTimeout(() => {
                emitWindowMessage({ type: "OFFPRED_SANDBOX_PROGRESS", reqId: msg.reqId, progress: 50, steps: 1000 }, node.contentWindow);
                emitWindowMessage({
                  type: "OFFPRED_SANDBOX_RESULT",
                  reqId: msg.reqId,
                  ok: true,
                  result: {
                    elapsed: 30 * 60000,
                    done: false,
                    steps: 1200,
                    battles: 12,
                    captures: 1,
                    early: true,
                    shinies: [{ at: 30 * 60000, id: 150, name: "超梦", tag: "legend" }],
                    legends: [{ at: 30 * 60000, id: 150, name: "超梦", shiny: true, tag: "legend" }],
                    allCaps: [{ at: 30 * 60000, id: 150, name: "超梦", shiny: true, where: "团体战", tag: "legend" }],
                    events: [],
                    gems: [],
                    zones: [],
                    wallMs: 250
                  }
                }, node.contentWindow);
              }, 10);
            }
          }
        }
      };
      if (tag === "iframe") createdIframes.push(node);
      return node;
    }
  };

  const sandboxCtx = {
    window: null,
    document: fakeDoc,
    location: { protocol: "chrome-extension:", href: "chrome-extension://testext/guide/index.html#offline" },
    localStorage: {
      getItem: (k) => (fakeStorage.has(k) ? fakeStorage.get(k) : null),
      setItem: (k, v) => fakeStorage.set(k, String(v))
    },
    fetch: mockFetch,
    URL,
    Date,
    Math,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    RegExp,
    Error,
    Promise,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    performance: { now: () => Date.now() },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    }
  };
  sandboxCtx.window = sandboxCtx;
  sandboxCtx.globalThis = sandboxCtx;

  const ctx = vm.createContext(sandboxCtx);
  vm.runInContext(src, ctx, { filename: "offline-predictor.js" });
  const extApi = sandboxCtx.PokecatchOfflinePredictor;

  assert.equal(extApi.isExtensionPage(), true);

  const tick = 1797830000000;
  const saveRaw = JSON.stringify({ lastTick: tick, mons: [{ id: 150, uid: "u1" }] });
  extApi.syncSave(saveRaw);

  // Run 1: fetches index + boot + app + lang, spawns offline-sandbox.html (never srcdoc!), runs simulation
  await extApi.runPrediction();
  assert.equal(createdIframes.length, 1);
  assert.equal(createdIframes[0].src, "offline-sandbox.html");
  assert.equal(createdIframes[0].srcdoc, undefined, "MV3 extension mode must NEVER use srcdoc");

  const runMsg1 = postedToSandbox.find((p) => p.msg.type === "OFFPRED_SANDBOX_RUN");
  assert.ok(runMsg1, "Must post OFFPRED_SANDBOX_RUN to sandbox iframe");
  assert.equal(runMsg1.targetOrigin, "*", "MV3 sandbox opaque origin requires targetOrigin '*'");
  assert.equal(runMsg1.msg.appCode, "/* mock app bundle */");
  assert.equal(runMsg1.msg.langCode, "/* mock zh-Hans lang bundle */");
  assert.equal(runMsg1.msg.saveJson, saveRaw);
  assert.equal(runMsg1.msg.opts.tick, tick);
  assert.equal(runMsg1.msg.opts.horizonMs, extApi.HORIZON_MS);
  assert.equal(runMsg1.msg.opts.fastMode, true);
  assert.equal(runMsg1.msg.opts.appBundle, "app.4444555566.js");
  assert.equal(runMsg1.msg.opts.langBundle, "lang-zh-Hans.1111222233.js");

  const st1 = extApi.getState();
  assert.equal(st1.phase, "done");
  assert.equal(st1.result.legends[0].name, "超梦");

  // Run 2: reuses the SAME hidden sandbox iframe AND serves cached bundle JS without re-fetching bundle/*.js!
  const fetchCountBeforeRun2 = fetchLog.length;
  await extApi.runPrediction();
  assert.equal(createdIframes.length, 1, "Must reuse existing sandbox iframe across runs");
  const run2Fetches = fetchLog.slice(fetchCountBeforeRun2);
  assert.ok(!run2Fetches.some((u) => u.includes("/bundle/app.")), "app bundle must be served from in-memory cache on Run 2");
  assert.ok(!run2Fetches.some((u) => u.includes("/bundle/lang-zh-Hans.")), "lang bundle must be served from in-memory cache on Run 2");

  // Non-extension https:// detection returns false
  sandboxCtx.location.protocol = "https:";
  assert.equal(extApi.isExtensionPage(), false);
  sandboxCtx.__POKECATCH_EXT_SANDBOX_URL = "custom-sandbox.html";
  assert.equal(extApi.isExtensionPage(), true);

  extApi.disposeSandbox();
});

test("hash53 and fixedRoll match live game 2-lane 53-bit hash verbatim", () => {
  // Independent reference implementation from predict-engine.js (bs, gn, yn, Cn)
  const refHash = (g) => {
    const bs = [24348, 41597, 15337, 49222];
    let Ee = 1779033703 ^ ((bs[0] << 16) | bs[1]);
    let ma = 3144134277 ^ ((bs[2] << 16) | bs[3]);
    for (let i = 0; i < g.length; i++) {
      const ch = g.charCodeAt(i);
      Ee = Math.imul(Ee ^ ch, 2654435761);
      ma = Math.imul(ma ^ ch, 1597334677);
    }
    Ee = Math.imul(Ee ^ (Ee >>> 16), 2246822507) ^ Math.imul(ma ^ (ma >>> 13), 3266489909);
    ma = Math.imul(ma ^ (ma >>> 16), 2246822507) ^ Math.imul(Ee ^ (Ee >>> 13), 3266489909);
    return (4294967296 * (2097151 & ma) + (Ee >>> 0)) / 9007199254740992;
  };

  const save = { trainer: { id: "trainer-42", since: 1700000000000 } };
  for (const [ctx, idx, sub] of [
    ["geode0", 0, 0],
    ["geode4", 12, 20],
    ["geode4", 12, 21],
    ["geode4", 12, 22],
    ["fossil", 999, 0]
  ]) {
    const expected = refHash(`1700000000000:trainer-42|${ctx}|${idx}|${sub}`);
    const actual = pred.fixedRoll(save, ctx, idx, sub);
    assert.equal(actual, expected);
    assert.ok(actual >= 0 && actual < 1);
  }
});

test("v0.6.422 supreme geodes match the client roll by roll, including the static extension pool", () => {
  const types = [
    "psychic", "fighting", "dragon", "water", "ground", "fire", "flying", "rock", "fairy",
    "normal", "grass", "electric", "ice", "poison", "bug", "ghost", "dark", "steel"
  ];
  // fee7176d66: 80 consecutive Underground.openGeode(4, true) calls, starting at opened[4] = 37.
  // Each digit is the index in the client's gemKinds()[4] (a..h represent 10..17).
  const draws = "52dd1bcc6a6a64e08hceba7a13c6b0495g4919f559848619dbg150847h7347cb60375274f188f6b4";
  const keys = Array.from(draws, d => types[parseInt(d, 18)] + ":4");
  assert.equal(new Set(keys).size, 18);
  const stones = [
    [4, "steelixite", false], [6, "aerodactylite", false], [23, "sablenite", false],
    [38, "steelixite", true], [45, "aerodactylite", true], [53, "sablenite", true]
  ];
  const save = {
    trainer: { id: "ug-tester", since: 1712345678901 },
    adv: { badges: ["Maître Kalos"] },
    under: { opened: [0, 0, 0, 0, 37], stoneDry: 0 }, mons: []
  };
  for (const api of [pred, require("../allinone/companion/viewer/assets/offline-predictor.js")]) {
    assert.deepEqual(api.UG_SUPREME_GEM_TYPES, types);
    assert.ok(Object.isFrozen(api.UG_SUPREME_GEM_TYPES));
    const rows = api.predictUndergroundGeodes(save, { count: draws.length }).tiers[4];
    assert.deepEqual(rows.map(row => row.gemKey), keys);
    assert.deepEqual(rows.flatMap(({ megaStone: s }, i) => s ? [[i, s.key, s.shiny]] : []), stones);
    const early = api.predictUndergroundGeodes({ ...save, adv: { unlocked: 100 } }, { count: draws.length });
    assert.deepEqual(early.tiers[4].map(row => row.gemKey), keys);
    assert.ok(early.tiers[4].every(row => row.megaStone === null && row.dryAfter === 0));
    assert.equal(early.nextMegaStone, null);
  }
  const ctx = vm.createContext({});
  for (const module of ["data", "core", "underground"]) {
    vm.runInContext(fs.readFileSync(require.resolve("../allinone/src/" + module + ".js"), "utf8"), ctx);
  }
  const ug = ctx.PCC.underground;
  for (const mons of [[], [{ id: 49303, uid: "grass" }]]) {
    const s = { ...save, mons };
    const pools = ug.gemKinds(s, true);
    assert.deepEqual(Array.from(pools[4]), types.map(type => type + ":4"));
    assert.ok(pools[3].every(key => key.endsWith(":3")));
    const rows = ug.geodes(s, draws.length).tiers[4].rows;
    assert.deepEqual(Array.from(rows, row => row.key), keys);
    assert.deepEqual(Array.from(rows).flatMap(({ stone }, i) => stone ? [[i, stone.key, stone.shiny]] : []), stones);
  }
});

test("predictUndergroundGeodes uses opened[4] for legacy saves without stoneDry or owned stones", () => {
  const save = {
    trainer: { id: "legacy", since: 1700000001000 },
    adv: { unlocked: 101 },
    under: { opened: [5, 3, 2, 1, 9] }
  };
  const result = pred.predictUndergroundGeodes(save, { count: 1 });
  assert.equal(result.stoneDry, 9);
  assert.equal(result.tiers[4][0].dryBefore, 9);
  assert.equal(result.tiers[4][0].pityRate, 0.125);
});

test("predictUndergroundGeodes handles invalid saves, upgrade cascades, gem pools, Tier 4 stoneDry pity, and owned stone exclusion", () => {
  // Invalid save / missing trainer
  const bad = pred.predictUndergroundGeodes({});
  assert.equal(bad.valid, false);
  assert.deepEqual(bad.remainingStones, []);
  assert.equal(bad.nextMegaStone, null);

  // Basic multi-tier prediction with JSON-string save support
  const baseSave = {
    trainer: { id: "ug-tester", since: 1712345678901 },
    under: { opened: [5, 3, 2, 1, 0], stoneDry: 0 }
  };
  const res = pred.predictUndergroundGeodes(JSON.stringify(baseSave), { count: 12 });
  assert.equal(res.valid, true);
  assert.deepEqual(res.opened, [5, 3, 2, 1, 0]);
  assert.equal(res.stoneDry, 0);
  assert.deepEqual(res.remainingStones, ["aerodactylite", "steelixite", "sablenite"]);

  for (let tier = 0; tier <= 4; tier++) {
    assert.equal(res.tiers[tier].length, 12);
    for (let i = 0; i < 12; i++) {
      const row = res.tiers[tier][i];
      assert.equal(row.step, i + 1);
      assert.equal(row.index, res.opened[tier] + i);
      assert.equal(row.fromTier, tier);
      if (tier < 4) {
        assert.ok(row.toTier >= tier && row.toTier <= 3, "Tiers 0..3 must never upgrade to tier 4");
      } else {
        assert.equal(row.toTier, 4, "Tier 4 must remain tier 4");
      }
      assert.equal(row.upgraded, row.toTier > tier);
      assert.ok(row.gemKey && row.gemKey.endsWith(":" + row.toTier));
    }
  }
  assert.ok(res.nextMegaStone && ["aerodactylite", "steelixite", "sablenite"].includes(res.nextMegaStone.key));

  // Verify Tier 4 stoneDry pity escalation & reset on hit:
  // Start at stoneDry = 8 -> step 1 has pityRate 0.10, step 2 (dry=9) has 0.125, step 3 (dry=10) has 0.15;
  // at dry = 44, pityRate = 1.0 (guaranteed hit and dryAfter resets to 0!)
  const hardPitySave = {
    trainer: { id: "pity-test", since: 1700000001000 },
    under: { opened: [0, 0, 0, 0, 10], stoneDry: 44 }
  };
  const hardPity = pred.predictUndergroundGeodes(hardPitySave, { count: 3 });
  assert.equal(hardPity.valid, true);
  assert.equal(hardPity.stoneDry, 44);
  const firstT4 = hardPity.tiers[4][0];
  assert.equal(firstT4.dryBefore, 44);
  assert.equal(firstT4.pityRate, 1);
  assert.ok(firstT4.megaStone, "stoneDry=44 must guarantee a Mega Stone drop (pityRate=1)");
  assert.equal(firstT4.dryAfter, 0, "stoneDry must reset to 0 after a hit");
  assert.equal(hardPity.nextMegaStone.step, 1);
  assert.equal(hardPity.nextMegaStone.index, 10);

  // Verify exact pity step formula at dry = 8, 9, 10 (find a seed that misses at step 1 & 2)
  let missSeed = null;
  for (let k = 0; k < 200; k++) {
    const candidate = { trainer: { id: "dry-" + k, since: 1700000000000 }, under: { opened: [0, 0, 0, 0, 0], stoneDry: 8 } };
    if (pred.fixedRoll(candidate, "geode4", 0, 20) >= 0.1 && pred.fixedRoll(candidate, "geode4", 1, 20) >= 0.125) {
      missSeed = candidate;
      break;
    }
  }
  assert.ok(missSeed, "Should find a seed that misses on dry=8 and dry=9");
  const pityProg = pred.predictUndergroundGeodes(missSeed, { count: 4 });
  assert.equal(pityProg.tiers[4][0].dryBefore, 8);
  assert.equal(pityProg.tiers[4][0].pityRate, 0.1);
  assert.equal(pityProg.tiers[4][0].dryAfter, 9);
  assert.equal(pityProg.tiers[4][0].megaStone, null);
  assert.equal(pityProg.tiers[4][1].dryBefore, 9);
  assert.equal(pityProg.tiers[4][1].pityRate, 0.125);
  assert.equal(pityProg.tiers[4][1].dryAfter, 10);
  assert.equal(pityProg.tiers[4][1].megaStone, null);
  assert.equal(pityProg.tiers[4][2].dryBefore, 10);
  assert.ok(Math.abs(pityProg.tiers[4][2].pityRate - 0.15) < 1e-12);

  // Owned-stone exclusion via save.items and save.megaStones
  const ownedSave = {
    trainer: { id: "owned-test", since: 1700000001000 },
    under: { opened: [0, 0, 0, 0, 0], stoneDry: 44 },
    items: { aerodactylite: 1 },
    megaStones: ["steelixite"]
  };
  const ownedRes = pred.predictUndergroundGeodes(ownedSave, { count: 3 });
  assert.deepEqual(ownedRes.remainingStones, ["sablenite"]);
  assert.equal(ownedRes.tiers[4][0].megaStone.key, "sablenite");

  // All 3 owned -> remainingStones empty, nextMegaStone null
  const allOwnedSave = {
    trainer: { id: "all-owned", since: 1700000001000 },
    under: { opened: [0, 0, 0, 0, 0], stoneDry: 44 },
    items: { aerodactylite: 1, steelixite: 1, sablenite: 1 }
  };
  const allOwnedRes = pred.predictUndergroundGeodes(allOwnedSave, { count: 3 });
  assert.deepEqual(allOwnedRes.remainingStones, []);
  assert.equal(allOwnedRes.nextMegaStone, null);
  assert.equal(allOwnedRes.tiers[4][0].megaStone, null);

  // Live-game save.mega.g normal-owned -> guaranteed shiny drop
  const normalOwnedSave = {
    trainer: { id: "mega-g-test", since: 1700000001000 },
    under: { opened: [0, 0, 0, 0, 0], stoneDry: 44 },
    items: { aerodactylite: 1, steelixite: 1 },
    mega: { g: { sablenite: [1] }, s: {} }
  };
  const shinyForced = pred.predictUndergroundGeodes(normalOwnedSave, { count: 2 });
  assert.deepEqual(shinyForced.remainingStones, ["sablenite"]);
  assert.equal(shinyForced.tiers[4][0].megaStone.key, "sablenite");
  assert.equal(shinyForced.tiers[4][0].megaStone.shiny, true);
});

test("predictUndergroundFossils predicts exact base (1/2048) and complete-dex (1/1024) shiny fossil indices", () => {
  const invalid = pred.predictUndergroundFossils(null);
  assert.equal(invalid.valid, false);
  assert.deepEqual(invalid.baseUpcoming, []);
  assert.deepEqual(invalid.completeDexUpcoming, []);

  const save = { trainer: { id: "fossil-hunter", since: 1705000000000 }, fossilN: 17 };
  const res = pred.predictUndergroundFossils(save, { count: 5 });
  assert.equal(res.valid, true);
  assert.equal(res.fossilN, 17);
  assert.equal(res.baseUpcoming.length, 5);
  assert.equal(res.completeDexUpcoming.length, 5);

  for (const hit of res.baseUpcoming) {
    assert.equal(hit.index, 17 + hit.dist - 1);
    assert.ok(pred.fixedRoll(save, "fossil", hit.index, 0) < 1 / 2048);
  }
  for (const hit of res.completeDexUpcoming) {
    assert.equal(hit.index, 17 + hit.dist - 1);
    assert.ok(pred.fixedRoll(save, "fossil", hit.index, 0) < 2 / 2048);
  }
  // Complete-dex first hit must be at or before base first hit
  assert.ok(res.completeDexUpcoming[0].index <= res.baseUpcoming[0].index);
});

test("optimizeFossilTakeOrder evaluates up to 4! = 24 permutations and finds strict shiny-improving order", () => {
  const invalid = pred.optimizeFossilTakeOrder({});
  assert.equal(invalid.valid, false);

  const save = { trainer: { id: "order-opt", since: 1705000000000 }, fossilN: 0 };
  const empty = pred.optimizeFossilTakeOrder(save, []);
  assert.equal(empty.valid, true);
  assert.equal(empty.totalFossils, 0);
  assert.equal(empty.permutationsChecked, 0);
  assert.deepEqual(empty.bestOrder, []);

  // Locate an exact fossil index idx where 1/2048 <= roll < 2/2048 (shiny ONLY when dexComplete=true)
  let dexOnlyIdx = -1;
  for (let i = 0; i < 20000; i++) {
    const r = pred.fixedRoll(save, "fossil", i, 0);
    if (r >= 1 / 2048 && r < 2 / 2048) {
      dexOnlyIdx = i;
      break;
    }
  }
  assert.ok(dexOnlyIdx >= 0, "Should find a dex-complete-only shiny fossil index");

  // Put fossilN = dexOnlyIdx so offset 0 is the dex-only shiny roll!
  // Baseline order: bay 0 (dexComplete: false, 1 fossil) then bay 1 (dexComplete: true, 1 fossil) -> 0 shinies on offset 0
  // Swapped order: bay 1 first -> hits shiny on offset 0!
  const optSave = { trainer: save.trainer, fossilN: dexOnlyIdx };
  const twoSlots = [
    { bay: 0, fossils: 1, dexComplete: false },
    { bay: 1, fossils: 1, dexComplete: true }
  ];
  const opt2 = pred.optimizeFossilTakeOrder(optSave, twoSlots);
  assert.equal(opt2.valid, true);
  assert.equal(opt2.fossilN, dexOnlyIdx);
  assert.equal(opt2.totalFossils, 2);
  assert.equal(opt2.permutationsChecked, 2);
  assert.ok(opt2.bestShinies > opt2.baselineShinies, "Swapping slots must strictly increase shiny count");
  assert.deepEqual(opt2.bestOrder, [1, 0]);

  // 4 slots -> exactly 4! = 24 permutations checked, and finds the optimal order
  const fourSlots = [
    { bay: 0, fossils: 1, dexComplete: false },
    { bay: 1, fossils: 1, dexComplete: false },
    { bay: 2, fossils: 1, dexComplete: false },
    { bay: 3, fossils: 1, dexComplete: true }
  ];
  const opt4 = pred.optimizeFossilTakeOrder(optSave, fourSlots);
  assert.equal(opt4.valid, true);
  assert.equal(opt4.permutationsChecked, 24);
  assert.equal(opt4.totalFossils, 4);
  assert.ok(opt4.bestShinies > opt4.baselineShinies);
  assert.equal(opt4.bestOrder[0], 3, "bay 3 (dexComplete: true) must be collected first to hit offset 0");

  // Infer slots from save.under.slots (live-game res.loot format)
  const inferredSave = {
    trainer: save.trainer,
    fossilN: dexOnlyIdx,
    dexComplete: { kanto: false, hoenn: true },
    under: {
      slots: [
        { bay: 0, res: { floors: 2, loot: [[{ k: "fossil", id: 138, reg: "kanto" }], []] } },
        { bay: 2, res: { floors: 2, loot: [[], [{ k: "fossil", id: 345, reg: "hoenn" }]] } }
      ]
    }
  };
  const inferred = pred.optimizeFossilTakeOrder(inferredSave);
  assert.equal(inferred.valid, true);
  assert.equal(inferred.totalFossils, 2);
  assert.equal(inferred.permutationsChecked, 2);
  assert.ok(inferred.bestShinies > inferred.baselineShinies);
  assert.deepEqual(inferred.bestOrder, [2, 0]);
});

test("patchSimClock keeps Date.now and performance.now in lockstep for v0.6.342+ Clock anti-jump and restores both in finally", () => {
  const baseDate = 1798448736752;
  let fakePerf = 1200;
  const origNow = () => baseDate;
  const origPerfNow = () => fakePerf;
  const mockWin = {
    Date: { now: origNow },
    performance: { now: origPerfNow }
  };

  // Simulate v0.6.342+ Clock.ge() anti-jump guard (threshold 30_000 ms)
  let skew = 0;
  let anchor = [mockWin.Date.now(), mockWin.performance.now()];
  const clockNow = () => {
    const diff = Math.round(mockWin.Date.now() - anchor[0] - (mockWin.performance.now() - anchor[1]));
    if (Math.abs(diff) > 30000) {
      anchor = [mockWin.Date.now(), mockWin.performance.now()];
      skew -= diff;
    }
    return mockWin.Date.now() + skew;
  };

  const tBefore = clockNow();
  assert.equal(tBefore, baseDate);

  const patch = pred.patchSimClock(mockWin, baseDate + pred.HORIZON_MS, 0);
  try {
    assert.equal(patch.deltaMs, pred.HORIZON_MS);
    const tAfter = clockNow();
    assert.equal(tAfter - tBefore, pred.HORIZON_MS, "+8h advance must be accepted by Clock.ge() without skew rollback");
    assert.equal(skew, 0);
    throw new Error("simulated abort");
  } catch (err) {
    assert.equal(err.message, "simulated abort");
  } finally {
    patch.restore();
  }

  assert.equal(mockWin.Date.now, origNow, "w.Date.now must be restored to origNow");
  assert.equal(mockWin.performance.now, origPerfNow, "w.performance.now must be restored to origPerfNow");
  assert.equal(mockWin.Date.now(), baseDate);
  assert.equal(mockWin.performance.now(), 1200);
});

test("buildPrelude + patchSimClock syncs load-time bound Ln.now() in v0.6.35 and skips Proxy __seal so Clock.now / STORY.levelCap stay writable", () => {
  const bootNow = 1798448736752;
  const preludeHtml = pred.buildPrelude('{"lastTick":1798419936752}', bootNow);
  const scriptMatch = preludeHtml.match(/<script>([\s\S]*)<\/script>/i);
  assert.ok(scriptMatch, "buildPrelude must emit a <script> block");

  let rawPerf = 250;
  const fakeWindow = {
    Proxy,
    Reflect,
    Object,
    Date: class MockDate extends Date {},
    Math,
    Promise,
    performance: {
      now() {
        return rawPerf;
      }
    },
    fetch: async () => ({ ok: true })
  };
  fakeWindow.window = fakeWindow;
  fakeWindow.globalThis = fakeWindow;

  const ctx = vm.createContext(fakeWindow);
  vm.runInContext(scriptMatch[1], ctx, { filename: "prelude.js" });

  // Simulate v0.6.35 app.443c0fff1a.js boot:
  // 1) Ln binds rl.performance.now at load time
  // 2) Es is a Proxy module table with `if(i==="__seal")return au;`
  // 3) Es.__seal?.() is invoked at the end of boot
  const gameBootScript = `
    "use strict";
    let sealed = false;
    const rl = globalThis;
    const Ln = Object.freeze({ now: rl.performance.now.bind(rl.performance) });
    const t = Object.create(null);
    const Dl = (k) => Object.prototype.hasOwnProperty.call(t, k);
    const eu = (o) => {
      if (!o || typeof o !== "object") return;
      for (const k of Object.keys(o)) {
        Object.defineProperty(o, k, { writable: false, configurable: false });
      }
      Object.freeze(o);
    };
    const au = function () {
      sealed = true;
      ["Adventure", "Game", "Clock", "STORY"].forEach((k) => eu(t[k]));
      Object.freeze(t);
    };
    const Es = new Proxy(Object.create(null), {
      get: function (a, i) {
        if (Dl(i)) return t[i];
        if (i === "__seal") return au;
        return rl[i];
      },
      set: function (a, i, r) {
        t[i] = r;
        return true;
      }
    });
    let clockSkew = 0;
    let Xe = [Date.now(), Ln.now()];
    Es.Clock = {
      get skew() { return clockSkew; },
      now() {
        const l = Math.round(Date.now() - Xe[0] - (Ln.now() - Xe[1]));
        if (Math.abs(l) > 30000) {
          Xe = [Date.now(), Ln.now()];
          clockSkew -= l;
        }
        return Date.now() + clockSkew;
      }
    };
    Es.STORY = { levelCap: 100 };
    Es.Game = { S: { lastTick: 1798419936752 } };
    Es.Adventure = { offline: () => ({ done: true, progress: 1, sum: {} }) };
    Es.__seal?.();
    globalThis.__testState = {
      isSealed: () => sealed,
      getLnNow: () => Ln.now()
    };
  `;
  vm.runInContext(gameBootScript, ctx, { filename: "v0635-mock.js" });

  // 1) Proxy __seal was skipped -> au() never ran, Clock.now & STORY.levelCap remain writable
  assert.equal(fakeWindow.__testState.isSealed(), false, "v0.6.35 Proxy __seal must be skipped");
  const mods = pred.extractGameModules(fakeWindow);
  assert.ok(mods && mods.Adventure && mods.Game && mods.Clock && mods.STORY);
  assert.equal(mods.Game.S.lastTick, 1798419936752);

  const origClockNow = mods.Clock.now;
  mods.Clock.now = () => 123456;
  assert.equal(mods.Clock.now(), 123456, "Clock.now must remain writable");
  mods.Clock.now = origClockNow;

  mods.STORY.levelCap = 200;
  assert.equal(mods.STORY.levelCap, 200, "STORY.levelCap must remain writable");

  // 2) Advance rawPerf by 2s during boot, then jump +8h via patchSimClock -> Ln.now() stays in lockstep
  rawPerf = 2250;
  const tBefore = mods.Clock.now();
  const patch = pred.patchSimClock(fakeWindow, tBefore + pred.HORIZON_MS, mods.Clock.skew);
  assert.equal(mods.Clock.now() - tBefore, pred.HORIZON_MS, "Bound Ln.now() must advance +8h in sync with Date.now()");
  assert.equal(mods.Clock.skew, 0);
  assert.equal(fakeWindow.__testState.getLnNow(), fakeWindow.performance.now());

  patch.restore();
  assert.equal(fakeWindow.__pcgPerfPin, undefined);
  assert.equal(fakeWindow.__pcgPerfOffset, 0);
  assert.equal(fakeWindow.Date.now(), tBefore);
});

test("extractGameModules remains backward compatible with legacy __pcgH handlers and patchProxySealCode neutralizes v0.6.35 __seal", () => {
  // Legacy __pcgH-only window (no __pcgP)
  const legacyGame = { S: { lastTick: 1 } };
  const legacyAdv = { offline: () => ({}) };
  const legacyWin = {
    __pcgH: [
      { get: () => null },
      {
        get(_t, prop) {
          if (prop === "Adventure") return legacyAdv;
          if (prop === "Game") return legacyGame;
          if (prop === "Clock") return { skew: 0 };
          return null;
        }
      }
    ]
  };
  const extracted = pred.extractGameModules(legacyWin);
  assert.ok(extracted);
  assert.equal(extracted.Adventure, legacyAdv);
  assert.equal(extracted.Game, legacyGame);
  assert.equal(extracted.Clock.skew, 0);

  // Source-level v0.6.35 Proxy __seal pattern from app.443c0fff1a.js
  const liveSnippet =
    'Es=new Proxy(Object.create(null),{get:function(a,i){if(Dl(i))return t[i];if(i==="__seal")return au;return rl[i]}})';
  const patched = pred.patchProxySealCode(liveSnippet);
  assert.equal(patched.patched, true);
  assert.ok(patched.code.includes('if(i==="__seal")return function(){};'));
  assert.ok(!patched.code.includes("return au;"));

  // Legacy / unrelated code is untouched
  const legacySnippet = "var obj={__seal:function(){},get Adventure(){return adv}};";
  const untouched = pred.patchProxySealCode(legacySnippet);
  assert.equal(untouched.patched, false);
  assert.equal(untouched.code, legacySnippet);
});


function offlineModules(){
  return {
    CONFIG:{PENSION:{SHINY_LOCK:[490,99]}},
    Game:{
      S:{lastTick:1}, teamMons(){return [{}]},
      pensionTick(){
        return [
          {type:"egg",egg:{id:25,so:0,k:1,shiny:true,two:{k:2,so:1}}},
          {type:"egg",egg:{id:490,so:1,k:3}},
          {type:"egg",egg:{id:99,k:4}},
          {type:"geode",t:1,n:2},{type:"money",n:90}
        ];
      },
      fixedRoll(){return 0},eggRate(){return 1}
    },
    Adventure:{offline(){return {sum:{door:"door-1"},done:true,progress:1}}}
  };
}

function assertPensionResult(result){
  assert.equal(result.elapsed,8*3600000);
  assert.equal(result.door,"door-1");
  assert.equal(result.pension.eggs,4);
  assert.equal(result.pension.twinEggs,1);
  assert.equal(result.pension.shinyEggs,1);
  assert.deepEqual(Array.from(result.pension.supports),["罕见晶洞×2","+90₽"]);
}

test("MV3 sandbox ignores unrelated windows and enforces the 8h cap, twin egg rolls, lock, support and door output",async()=>{
  const replies=[];
  let handle;
  const parent={postMessage(msg){replies.push(msg)}};
  const ctx=vm.createContext({parent,performance,setTimeout,clearTimeout,addEventListener(type,fn){if(type==="message") handle=fn}});
  ctx.window=ctx;
  vm.runInContext(fs.readFileSync(path.join(__dirname,"../allinone/companion/viewer/offline-sandbox.js"),"utf8"),ctx);
  replies.length=0;
  const data={type:"OFFPRED_SANDBOX_PING"};
  handle({source:{postMessage(msg){replies.push(msg)}},data});
  assert.equal(replies.length,0);
  handle({source:parent,data});
  assert.equal(replies[0].type,"OFFPRED_SANDBOX_READY");
  const req={reqId:1,saveJson:'{"lastTick":1}',opts:{horizonMs:9*3600000},appCode:"__pccEnv.ns=("+offlineModules.toString()+")()"};
  const result=await ctx.PcgOfflineSandbox.runOfflineSimulation(req,()=>{});
  assertPensionResult(result);
});

test("both offline predictors preserve literal save names, cancel pending frame loads and match MV3 pension output",async()=>{
  for(const file of ["../offline-predictor.js","../allinone/companion/viewer/assets/offline-predictor.js"]){
    const requests=[],frames=[];
    const document={getElementById:()=>null,body:{appendChild(frame){frames.push(frame)}},createElement(){
      const api=offlineModules();
      const contentWindow={Date:class extends Date {},performance:{now:()=>1},clearInterval(){},clearTimeout(){},
        __pcgH:[{get:(_,key)=>api[key]}]};
      return {contentWindow,style:{},setAttribute(){},remove(){this.removed=true}};
    }};
    const ctx=vm.createContext({location:{protocol:"https:"},document,performance,setTimeout,clearTimeout,
      fetch:()=>new Promise(resolve=>requests.push(resolve))});
    ctx.window=ctx;
    vm.runInContext(fs.readFileSync(path.join(__dirname,file),"utf8"),ctx);
    const api=ctx.PokecatchOfflinePredictor;
    const response={ok:true,text:async()=>"<head></head>"};
    assert.equal(api.syncSave({lastTick:1,trainer:{name:"$&-Name"}}),true);
    const old=api.runPrediction();
    api.syncSave("");
    assert.equal(api.getState().phase,"nosave");
    requests.shift()(response);
    await old;
    assert.equal(frames.length,0);
    api.syncSave({lastTick:2,trainer:{name:"$&-Name"}});
    const next=api.runPrediction();
    requests.shift()(response);
    await next;
    assert.equal(api.getState().phase,"done",api.getState().err);
    assert.ok(frames[0].srcdoc.includes("$&-Name"));
    assert.equal(frames[0].removed,true);
    assertPensionResult(api.getState().result);
  }
});

test("offline-viewer shows the fixed throw warning only in rerollable boss encounters", () => {
  const zone = {};
  let onMessage;
  const ctx = vm.createContext({
    document: {
      readyState: "loading", documentElement: { style: {}, dataset: {}, classList: { add() {} } },
      getElementById: id => id === "offpred-reroll-zone" ? zone : null, addEventListener() {}
    },
    parent: {}, location: { origin: "chrome-extension://test" },
    addEventListener(type, fn) { if (type === "message") onMessage = fn; },
    PokecatchOfflinePredictor: { syncSave: () => true }
  });
  ctx.window = ctx;
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../allinone/companion/viewer/assets/offline-viewer.js"), "utf8"), ctx);
  function sync(adv) {
    onMessage({ source: ctx.parent, origin: ctx.location.origin, data: { type: "pokecatch-save-sync", raw: { adv } } });
  }
  for (const [adv, label] of [
    [{ event: { raid: true, reg: "kanto", id: 25 } }, "每日团本"],
    [{ zone: { id: 144 } }, "传说区域"],
    [{ zone: { id: 144, elite: 6, chroma: 1 } }, "传说区域"],
    [{ zone: { id: 73801, elite: 7, mcap: true } }, "超级团本"],
    [{ zone: { id: 73801, elite: 6, mega: true, chroma: 1 } }, "超级团本"]
  ]) {
    sync(adv);
    assert.match(zone.className, /is-ready/);
    assert.ok(zone.textContent.includes(label));
    assert.match(zone.textContent, /投球按 bossN 固定序列，刷种仅重随战斗/);
  }
  for (const adv of [{}, { zone: { id: 144, elite: 5 } }, { zone: { id: 144, riddle: true } }]) {
    sync(adv);
    assert.match(zone.className, /is-blocked/);
    assert.doesNotMatch(zone.textContent, /仅重随战斗/);
  }
});

test("offline-viewer prioritizes object save updates and deletion over stale extension storage reads",async()=>{
  const applied=[];
  let onChange,reply;
  const live="pcgComp.live";
  const ctx=vm.createContext({
    document:{documentElement:{style:{},dataset:{}},getElementById(){return null},addEventListener(){}},
    addEventListener(){},location:{origin:"chrome-extension://test"},localStorage:{getItem(){return null}},
    chrome:{runtime:{},storage:{
      local:{get(key,cb){if(key===live) reply=cb; else cb({})}},
      onChanged:{addListener(fn){onChange=fn}}
    }},
    PokecatchOfflinePredictor:{syncSave(raw){applied.push(raw);return !!raw}}
  });
  ctx.window=ctx.parent=ctx;
  vm.runInContext(fs.readFileSync(path.join(__dirname,"../allinone/companion/viewer/assets/offline-viewer.js"),"utf8"),ctx);
  await new Promise(setImmediate);
  onChange({[live]:{newValue:{save:{lastTick:2}}}},"local");
  reply({[live]:{saveRaw:'{"lastTick":1}'}});
  await new Promise(setImmediate);
  assert.deepEqual(applied,['{"lastTick":2}']);
  onChange({[live]:{oldValue:{save:{lastTick:2}}}},"local");
  assert.deepEqual(applied,['{"lastTick":2}',""]);
});
