const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function mount(name, extra) {
  const noop = () => {};
  const w = {
    document: {querySelectorAll: () => []}, addEventListener: noop, removeEventListener: noop,
    clearTimeout: noop, ...extra,
  };
  w.PCG_QOL = {
    getPref: () => true, ready: async () => ({}), onPrefsChange: noop, onAction: noop,
    pollUI: noop, ...extra.PCG_QOL,
  };
  const file = path.join(__dirname, '../allinone/companion/qol', name);
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), w, {filename: file});
  return w.PCG_QOL;
}

test('one-off offline stop, early cutoff and timeout cancel only their own engine job and reject stale progress', async () => {
  const jobs = [], cancelled = [], timers = new Set();
  const engine = {
    cancelAll: () => cancelled.push('all'),
    ensure: async () => {},
    call(cmd, payload, progress) {
      if (cmd === 'cancel') return cancelled.push(payload.tag);
      assert.equal(cmd, 'offlinePredict');
      jobs.push({tag: payload.tag, progress});
      return new Promise(() => {});
    },
  };
  const api = mount('qol-offline-reroll.js', {
    PCC: {engine},
    PCG_QOL: {readRawSave: () => '{"adv":{"zone":{"id":150}}}', parseSaveJson: JSON.parse},
    setTimeout(fn, ms) { if (ms === 90000) timers.add(fn); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
  }).offlineReroll;
  const tick = () => new Promise(setImmediate);
  const first = api.predictOnce();
  await tick();
  assert.equal(api.stop().state.simRunning, false);
  const second = api.predictOnce({targetMs: 60000});
  await tick();
  assert.equal((await first).kind, 'cancelled');
  assert.equal(timers.size, 1, 'cleanup of the stopped run must not clear its successor’s timeout');
  jobs[1].progress({elapsed: 60001});
  assert.equal((await second).kind, 'overTarget');
  const third = api.predictOnce();
  await tick();
  const [timeout] = timers;
  timers.delete(timeout);
  timeout();
  const result = await third;
  assert.equal(result.kind, 'error');
  assert.match(result.message, /超时/);
  jobs[2].progress({elapsed: 1000});
  assert.equal(api.getState().progress, null);
  assert.ok(jobs.every(job => job.tag));
  assert.equal(new Set(cancelled).size, 3);
  assert.deepEqual(cancelled, jobs.map(job => job.tag));
  api.destroy();
});

test('badge polish requires a confirmed shine increase and stops sending moves after cancellation', async () => {
  const events = [];
  let locked = false, interrupt = false, acknowledge = false, shine = 59;
  const canvas = {
    isConnected: true,
    getBoundingClientRect: () => ({left: 0, top: 0, width: 90, height: 90}),
    dispatchEvent: event => events.push(event.type),
  };
  const slot = {classList: {contains: () => false}, querySelector: () => canvas};
  const api = mount('qol-badge-polish.js', {
    PointerEvent: class { constructor(type) { this.type = type; } },
    document: {
      querySelectorAll: () => [],
      querySelector: selector => ({
        '.tc-modal': {},
        '.tc-modal [data-box="kanto"]': {click() {}},
        '.bs-modal .bs-velvet': {querySelectorAll: () => [slot]},
      })[selector],
    },
    PCG_QOL: {
      readSave: () => ({adv: {unlocked: 48, badges: ['Roche']}, badgeShine: {Roche: {e: shine, t: Date.now()}}}),
      isPilotBusy: () => false,
      mutex: {acquire: () => (locked = true), release: () => (locked = false), isHeldByOther: () => false},
    },
    setTimeout(fn) {
      if (interrupt && events.at(-1) === 'pointerdown') api.stop(true);
      if (events.at(-1) === 'pointerup' && acknowledge) shine = 100;
      queueMicrotask(fn);
      return fn;
    },
  }).badgePolish;
  const exhausted = await api.runNow();
  assert.equal(events.filter(type => type === 'pointerdown').length, 28);
  assert.equal(exhausted.ok, false);
  assert.equal(exhausted.polished, 0);
  assert.equal(locked, false);
  events.length = 0;
  interrupt = true;
  assert.equal((await api.runNow()).polished, 0);
  assert.deepEqual(events, ['pointerdown', 'pointerup']);
  assert.equal(locked, false);
  events.length = 0;
  interrupt = false;
  acknowledge = true;
  assert.equal((await api.runNow()).polished, 1);
  assert.equal(locked, false);
  api.destroy();
});
