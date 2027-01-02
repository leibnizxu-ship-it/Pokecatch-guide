const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const model = require('../model-data.js');
const overlay = require('../allinone/src/mega-dex-addon/overlay-v06292.js');
const engine = require('../allinone/sandbox/engine-core.js');
require('../allinone/src/data.js');

test('v0.6.41 sandbox extraction and fallback keep all support rules, including hold and size', () => {
  const data = globalThis.PCC_DATA;
  assert.equal(data.build.version, model.version);
  assert.equal(data.build.bundle, 'app.5af94fde34.js');
  assert.equal(overlay.META.version, data.build.version);
  assert.equal(overlay.META.bundle, data.build.bundle);
  assert.equal(overlay.META.build, model.build);
  assert.equal(overlay.META.sha256, model.sha256);

  const ns = {
    Game: {}, FORMS: { LIST: [] }, POKEDEX: [], TYPES: {},
    STORY: { CHAPTERS: [], REGIONS: [] },
    CONFIG: {
      PENSION: { ...model.PENSION, BERRIES: {} },
      UNDERGROUND: { THEME_REROLL: 20, THEMES: [], LOOT: { PLATES: {}, GEODES: [] } },
      TIERS: [], ONLINE_TRADE: {},
    },
    Underground: { gemName: name => name },
  };
  const { under, pension: { supports } } = engine.extract({ ns });
  assert.equal(under.themeReroll, model.UNDERGROUND.THEME_REROLL);
  assert.equal(data.under.themeReroll, under.themeReroll);
  assert.deepEqual(supports, model.PENSION.SUPPORTS);
  assert.deepEqual(data.pension.supports, supports);
  assert.equal(supports.eggs.hold, 4);
  assert.deepEqual(supports.candy.size, ['xl', 'xl', 'xl', 'xl', 'big', 'big', 'big']);
  assert.equal('wish' in supports, false);
});

test('v0.6.41 sandbox forecast applies shiny Ditto support even when the dedicated Ditto lays', () => {
  const self = {};
  const source = fs.readFileSync(require.resolve('../allinone/sandbox/battle-port-adapter.js'), 'utf8');
  vm.runInNewContext(source, { self });
  const normal = { mon: { id: 132, shiny: false }, sup: 1, lay: 1, candy: 0 };
  const shiny = { mon: { id: 132, shiny: true, rank: 5 }, sup: 1 };
  const pension = { mons: [normal, { mon: { id: 1 } }] };
  const Game = {
    S: { pension }, sandbox: (_, fn) => fn(), canLay: () => true,
    penSupports: () => pension.mons.filter(x => x.sup && !x.lay),
    pensionDitto: () => pension.mons.find(x => x.mon.id === 132)?.mon,
    support: key => key === 'eggs' ? 1.25 : null,
    fixedRoll: () => 0.5,
  };
  const port = self.PCCPort({ Game, CONFIG: model }, { server: true });
  assert.equal(port.eggView().sd, 1);
  pension.mons.push(shiny);
  assert.equal(Game.pensionDitto().shiny, false);
  const view = port.eggView();
  assert.equal(view.sd, 1.25);
  assert.equal(view.nextEgg.parent, 1);
  assert.equal(view.nextEgg.sd, 1.25);
  assert.ok(view.later.every(egg => egg.sd === 1.25));
  pension.mons.shift();
  assert.equal(port.eggView().sd, 1.25);
  delete Game.penSupports;
  assert.equal(port.eggView().sd, 1.25);

  // Legacy unmigrated save: non-shiny Ditto with { sup: 1 } and no lay flag must not get shiny sd.
  const legacyNormal = { mon: { id: 132, shiny: false }, sup: 1 };
  const legacyPension = { mons: [legacyNormal, { mon: { id: 1 } }] };
  const legacyGame = {
    S: { pension: legacyPension }, sandbox: (_, fn) => fn(), canLay: () => true,
    penSupports: () => legacyPension.mons.filter(x => x.sup && !x.lay),
    pensionDitto: () => legacyPension.mons.find(x => x.mon.id === 132)?.mon,
    support: key => key === 'eggs' ? 1.05 : null,
    fixedRoll: () => 0.5,
  };
  const legacyPort = self.PCCPort({ Game: legacyGame, CONFIG: model }, { server: true });
  assert.equal(legacyPort.eggView().sd, 1);
});
