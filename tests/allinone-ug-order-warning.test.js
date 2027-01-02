const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '../allinone/companion', file), 'utf8');
const pendingOrder = Object.freeze({
  outOfOrder: true, reason: 'runN', expectedRunN: 41, actualRunN: 42, next: { bay: 0, bay1: 1 }
});
const plan = { valid: true, planOnline: false, slots: [{ bay: 0, runN: 41 }] };

test('地下嵌入页在次数用完时屏蔽快照和本地推算的失序提示，保留原快照', () => {
  const ctx = {};
  // 在绑定游戏页事件前取出真实的规划函数，避免依赖页面 DOM。
  vm.runInNewContext(read('qol/qol-embed-underground.js').replace(
    'root.__PCG_EMBED_UG_TEARDOWN__ = teardown;',
    'root.resolvePlanMeta = resolvePlanMeta; root.renderPlannerSection = renderPlannerSection; return;'
  ), ctx);
  const save = { under: { n: 42, slots: [] } };
  for (const snapshot of [null, pendingOrder]) {
    for (const remainingRuns of [1, 0, -1]) {
      const projection = { perDay: 10, sentToday: 10 - remainingRuns, remainingRuns };
      const ug = { ...plan, projection, pendingOrder: snapshot };
      assert.equal(ctx.resolvePlanMeta(ug, save).pendingOrder.outOfOrder, remainingRuns > 0);
      const html = ctx.renderPlannerSection(ug, save);
      assert.equal(html.includes('data-ug-warn="out-of-order"'), remainingRuns > 0);
      if (!remainingRuns) {
        assert.match(html, /今日 10\/10 · 剩 0 趟/);
        assert.doesNotMatch(html, /⚠ 失序|计划下一洞/);
      }
    }
  }
  const stale = { ...plan, pendingOrder, projection: { perDay: 10, sentToday: 10, remainingRuns: 1 } };
  assert.equal(ctx.resolvePlanMeta(stale, save).pendingOrder.outOfOrder, false);
  assert.equal(ctx.resolvePlanMeta(plan, save).pendingOrder.outOfOrder, true);
});

test('地下侧栏在剩余次数为零或实时配额已满时隐藏过期的下一洞告警', () => {
  const ctx = {};
  vm.runInNewContext(read('sidepanel.js'), ctx);
  const render = (remainingRuns, sent) => ctx.PcgSidePanel.renderUndergroundTabHtml({
    ugPlan: { ...plan, pendingOrder, projection: { perDay: 10, remainingRuns } },
    save: { under: { sent } }
  });
  assert.match(render(1, 9), /id="ugOutOfOrderWarn"/);
  assert.match(render(undefined, 9), /id="ugOutOfOrderWarn"/);
  assert.doesNotMatch(render(0, 10), /ugOutOfOrderWarn|计划下一洞/);
  assert.doesNotMatch(render(1, 10), /ugOutOfOrderWarn|计划下一洞/);
  assert.doesNotMatch(render(0), /ugOutOfOrderWarn|计划下一洞/);
  assert.doesNotMatch(render(-1), /ugOutOfOrderWarn|计划下一洞/);
});
