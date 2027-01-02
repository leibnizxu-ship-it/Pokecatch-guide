/* PokeCatch 精简助手 —— 入口：读存档的循环、提醒、数据同步与自检。 */
(function (root) {
  'use strict';
  const PCC = root.PCC = root.PCC || {};
  const doc = root.document;
  if (root.top !== root.self || root.__PCC_STARTED__) return;
  root.__PCC_STARTED__ = true;

  const { arr } = PCC.util;
  const dex = PCC.dex, engine = PCC.engine, store = PCC.store, ui = PCC.ui;
  const VERSION = (() => { try { return 'v' + root.chrome.runtime.getManifest().version; } catch (e) { return root.PCC_VERSION ? 'v' + root.PCC_VERSION : ''; } })();

  PCC.AUTHOR = 'Chtholly';
  const memo = { serial: -1, map: new Map() };
  const app = PCC.app = {
    save: null, screen: '', bundle: '', version: VERSION, dataState: 'ok', dataNote: '', check: null,
    autoStatus: '', berryStatus: '', history: [],
    memo(key, fn) {
      if (memo.serial !== PCC.save.serial) { memo.serial = PCC.save.serial; memo.map.clear(); }
      if (!memo.map.has(key)) memo.map.set(key, fn());
      return memo.map.get(key);
    },
    simFrom: () => 1,
  };

  /* ---------- 提醒 ---------- */
  let fired = [];
  let audio = null, audioIdle = 0;
  function beep() {
    try {
      const AC = root.AudioContext || root.webkitAudioContext;
      audio = audio || new AC();
      root.clearTimeout(audioIdle);
      const play = () => {
        const t0 = audio.currentTime;
        [880, 1175].forEach((hz, i) => {
          const osc = audio.createOscillator(), gain = audio.createGain();
          osc.type = 'sine';
          osc.frequency.value = hz;
          gain.gain.setValueAtTime(0.0001, t0 + i * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.12, t0 + i * 0.16 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.16 + 0.3);
          osc.connect(gain).connect(audio.destination);
          osc.onended = () => { try { osc.disconnect(); gain.disconnect(); } catch (e) { /* ignore */ } };
          osc.start(t0 + i * 0.16);
          osc.stop(t0 + i * 0.16 + 0.32);
        });
        audioIdle = root.setTimeout(() => { if (audio && audio.state === 'running' && audio.suspend) audio.suspend().catch(() => {}); }, 800);
      };
      if (audio.state === 'suspended') audio.resume().then(play, () => {});
      else play();
    } catch (e) { /* ignore */ }
  }
  function alertOnce(key, o) {
    if (fired.indexOf(key) >= 0) return false;
    fired.push(key);
    if (fired.length > 240) fired = fired.slice(-160);
    store.set('fired', fired);
    ui.toast(Object.assign({ key }, o));
    if (store.settings.sound) beep();
    if (store.settings.sysNotify && store.extension) {
      try { root.chrome.runtime.sendMessage({ type: 'pcc-notify', title: o.title, message: o.text || '' }, () => { void root.chrome.runtime.lastError; }); } catch (e) { /* ignore */ }
    }
    return true;
  }
  function alerts(s, now) {
    const st = store.settings;
    let attention = false;
    const u = PCC.underground.analyze(s, now);
    if (u.ready) {
      u.runs.forEach((run) => {
        if (!run.ready) return;
        const where = (run.bay + 1) + ' 号位 · ' + run.themeName;
        const shiny = (run.done || run.recalled) ? run.shinyFossils.filter((f) => !f.dup) : [];
        if (shiny.length) {
          attention = true;
          if (st.alertFossil) {
            const first = u.takeOrder[0] === run.bay;
            alertOnce('fossil-shiny:' + run.id + ':' + shiny[0].n, { title: '✨ 探险队带回异色化石', kind: '',
              text: where + ' 领回时 ' + shiny.map((f) => f.name).join('、') + ' 是异色' + (u.orderMatters ? (first ? '，先领这一队。' : '，按建议的顺序领回。') : '。') });
          }
        }
        if (run.done && !run.recalled && st.alertRun) {
          alertOnce('run-done:' + run.id, { title: '探险队回来了', kind: 'ok',
            text: where + ' 打完了 ' + run.finalFloor + ' 层，可以领回了。' });
        }
      });
    }
    const a = PCC.nursery.analyze(s, now);
    if (a.ready) {
      const ripe = a.eggs.filter((e) => e.ready);
      if (st.alertEgg && ripe.length) {
        const last = ripe.slice().sort((x, y) => y.hatchAt - x.hatchAt)[0];
        alertOnce('ripe:' + last.uid + ':' + last.hatchAt, { title: '培育屋有蛋成熟', kind: 'ok', text: ripe.length + ' 颗蛋可以孵化了。' });
      }
      if (st.alertFull && a.full && a.breeding) alertOnce('full:' + a.nextK, { title: '孵化器满了', kind: 'info', text: '收掉成熟的蛋后才会继续生蛋。' });
    }
    if (st.alertWild && PCC.rng.hasTrainer(s) && s.adv && !s.adv.zone && !s.adv.event && app.dataState === 'ok') {
      const reg = PCC.data.regions[PCC.data.chapters[s.adv.chapter]];
      const buff = s.buffs?.shiny;
      const paused = !s.link?.stash?.buffs && s.link?.side === 'to' && buff?.side === 'from';
      const mult = buff?.until > now && !paused ? (PCC.data.buffs.berries[buff.key]?.mult || 1) : 1;
      const p = reg && PCC.world(s).shinyRate(reg.key) * mult;
      const next = Number.isSafeInteger(s.wildN) ? s.wildN : Math.max(0, Math.floor(+s.stats?.battles || 0));
      for (let i = 0; p && i < 10; i++) {
        if (PCC.rng.roll(s, 'wild', next + i) >= p) continue;
        attention = true;
        alertOnce('wild:' + s.trainer.since + ':' + (next + i), { title: '野外闪位接近', kind: 'ok', text: reg.name + ' · 预计第 ' + (i + 1) + ' 次普通遭遇。可在「路闪候选」查看地点。' });
        break;
      }
    }
    ui.setAlert(attention);
  }

  /* ---------- 探险记录 ---------- */
  function history(s, now) {
    const u = PCC.underground.analyze(s, now);
    if (!u.ready) return;
    let changed = false;
    u.runs.forEach((run) => {
      if (!run.ready) return;
      const rec = { id: run.id, theme: run.theme, from: run.from, floors: run.recalled ? run.current : run.finalFloor, lost: run.lost, start: run.start, end: run.end,
        recalled: run.recalled, team: run.team.map((m) => ({ id: m.id, level: m.level, rank: m.rank, shiny: m.shiny })) };
      const slot = arr(s.under?.slots).find((v) => PCC.underground.slotId(v) === run.id);
      const loot = run.recalled ? run.lootNow : run.lootFinal;
      if (slot && loot) {
        rec.geodes = loot.geodes.slice();
        rec.high81 = arr(slot.res?.loot).slice(0, rec.floors).flatMap((xs, j) => arr(xs)
          .filter((e) => e?.k === 'geode' && (e.t === 3 || e.t === 4)).map((e) => ({ t: e.t, floor: j + 1 })));
      }
      const i = app.history.findIndex((x) => x.id === rec.id);
      if (i < 0) { app.history.push(rec); changed = true; }
      else if (app.history[i].floors !== rec.floors || app.history[i].recalled !== rec.recalled || (!app.history[i].geodes && rec.geodes)) { app.history[i] = rec; changed = true; }
    });
    if (changed) {
      app.history.sort((x, y) => y.start - x.start);
      app.history = app.history.slice(0, 60);
      store.set('history', app.history);
    }
  }

  /* ---------- 节流重绘 ---------- */
  let renderQueued = false;
  const redraw = () => { if (renderQueued) return; renderQueued = true; root.setTimeout(() => { renderQueued = false; ui.render(); }, 120); };

  /* ---------- 规则数据与游戏版本 ---------- */
  const hasCjk = (s) => typeof s === 'string' && /[\u4e00-\u9fff]/.test(s);
  function preserveBundledZh(data) {
    const base = root.PCC_DATA;
    if (!data || !base) return false;
    const explicitFail = data.langOk === false || data.build?.langOk === false;
    const frenchSpecies = data.species?.[646]?.[0] === 'Kyurem' || (data.species?.[25]?.[0] && !hasCjk(data.species[25][0]));
    if (!explicitFail && !frenchSpecies) {
      let patched = false;
      if (data.species?.[17201] && /Troiz[ée]pi/i.test(String(data.species[17201][0] || ''))) {
        data.species[17201][0] = '刺刺耳皮丘';
        patched = true;
      }
      if (data.species?.[90025] && data.species[90025][0] === '皮卡丘') {
        data.species[90025][0] = '皮卡丘（特别个体）';
        patched = true;
      }
      return patched;
    }
    const cur = PCC.data;
    if (data.species && base.species) {
      for (const id of Object.keys(data.species)) {
        const row = data.species[id];
        if (!Array.isArray(row) || hasCjk(row[0])) continue;
        const bName = base.species[id]?.[0];
        const cName = cur?.species?.[id]?.[0];
        if (hasCjk(bName)) row[0] = bName;
        else if (hasCjk(cName)) row[0] = cName;
      }
    }
    if (Array.isArray(data.typeKeys) && Array.isArray(data.typeNames) && Array.isArray(base.typeKeys) && Array.isArray(base.typeNames)) {
      data.typeNames = data.typeKeys.map((k, i) => {
        if (hasCjk(data.typeNames[i])) return data.typeNames[i];
        const bi = base.typeKeys.indexOf(k);
        return bi >= 0 && hasCjk(base.typeNames[bi]) ? base.typeNames[bi] : data.typeNames[i];
      });
    }
    if (data.items && base.items) {
      for (const k of Object.keys(data.items)) {
        if (!hasCjk(data.items[k]) && hasCjk(base.items[k])) data.items[k] = base.items[k];
      }
    }
    if (Array.isArray(data.chapterNames) && Array.isArray(base.chapterNames)) {
      data.chapterNames = data.chapterNames.map((n, i) => (!hasCjk(n) && hasCjk(base.chapterNames[i]) ? base.chapterNames[i] : n));
    }
    if (Array.isArray(data.regions) && Array.isArray(base.regions)) {
      const regByKey = new Map(base.regions.map((r) => [r.key, r.name]));
      data.regions.forEach((r) => { if (r && !hasCjk(r.name) && hasCjk(regByKey.get(r.key))) r.name = regByKey.get(r.key); });
    }
    if (Array.isArray(data.under?.themes) && Array.isArray(base.under?.themes)) {
      const thByKey = new Map(base.under.themes.map((th) => [th.key, th.name]));
      data.under.themes.forEach((th) => { if (th && !hasCjk(th.name) && hasCjk(thByKey.get(th.key))) th.name = thByKey.get(th.key); });
    }
    if (Array.isArray(data.tierNames) && Array.isArray(base.tierNames)) {
      data.tierNames = data.tierNames.map((n, i) => (!hasCjk(n) && hasCjk(base.tierNames[i]) ? base.tierNames[i] : n));
    }
    if (Array.isArray(data.geodeNames) && Array.isArray(base.geodeNames)) {
      data.geodeNames = data.geodeNames.map((n, i) => (!hasCjk(n) && hasCjk(base.geodeNames[i]) ? base.geodeNames[i] : n));
    }
    if (Array.isArray(data.gemNames) && Array.isArray(base.gemNames)) {
      data.gemNames = data.gemNames.map((n, i) => (!hasCjk(n) && hasCjk(base.gemNames[i]) ? base.gemNames[i] : n));
    }
    if (data.plateNames && base.plateNames) {
      for (const k of Object.keys(data.plateNames)) {
        if (!hasCjk(data.plateNames[k]) && hasCjk(base.plateNames[k])) data.plateNames[k] = base.plateNames[k];
      }
    }
    return true;
  }
  async function syncData() {
    if (app.dataState === 'syncing') return;
    app.dataState = 'syncing';
    app.dataNote = '正在按游戏当前版本同步规则数据…';
    redraw();
    try {
      await engine.ensure();
      const data = await engine.call('data');
      if (!data.seedsOk) throw new Error('游戏的固定随机算法变了，需要更新小助手');
      preserveBundledZh(data);
      if (!PCC.setData(data)) throw new Error('取回的数据不完整');
      store.set('data', data);
      app.dataState = 'ok';
      app.dataNote = '已按游戏当前版本（' + data.build.bundle + '）同步规则数据。';
    } catch (e) {
      app.dataState = 'failed';
      app.dataNote = '同步失败：' + String(e.message || e) + '。暂用随包数据，预测可能有偏差。';
    }
    ui.render(true);
    if (app.dataState === 'ok') selfCheck();
  }
  function checkBundle() {
    const bundle = engine.bundleName();
    if (!bundle) return false;
    app.bundle = bundle;
    if (PCC.data.build.bundle === bundle) { app.dataState = 'ok'; return true; }
    const cached = store.get('data');
    if (cached && cached.v === PCC.data.v && cached.build && cached.build.bundle === bundle) {
      const repaired = preserveBundledZh(cached);
      if (PCC.setData(cached)) {
        if (repaired) store.set('data', cached);
        app.dataState = 'ok';
        return true;
      }
    }
    if (engine.supported && engine.canPreview) syncData();
    else {
      app.dataState = 'stale';
      app.dataNote = '游戏已更新到 ' + bundle + '，规则数据还是 ' + PCC.data.build.bundle + ' 的。';
    }
    return true;
  }
  let verifying;
  PCC.verifyBuild = () => {
    if (verifying) return verifying;
    verifying = (async () => {
      const build = engine.bundleName();
      if (!build || !app.save || app.dataState !== 'ok' || app.bundle !== build || PCC.data.build?.bundle !== build) return false;
      try {
        await engine.ensure();
        if (engine.info?.bundle !== build || !engine.info.seedsOk) return false;
        for (let i = 0; i < 3; i++) {
          while (checking) await new Promise((r) => setTimeout(r, 180));
          if (await selfCheck() && engine.bundleName() === build && PCC.data.build?.bundle === build && app.dataState === 'ok' && engine.info?.bundle === build && engine.info.seedsOk) {
            app.verifiedBundle = build; return true;
          }
          if (app.check?.drift) break;
          await new Promise((r) => setTimeout(r, 500));
        }
      } catch (e) { app.dataNote = '核验失败 · ' + String(e.message || e); }
      return false;
    })().finally(() => { verifying = null; });
    return verifying;
  };
  function ruleDifference(a, b, path = '') {
    if (a === b) return null;
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return path;
    if (Array.isArray(a) && a.length !== b.length) return path + '.length';
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const field = path + (Array.isArray(a) ? '[' + key + ']' : '.' + key);
      if (!Object.hasOwn(a, key) || !Object.hasOwn(b, key)) return field;
      const diff = ruleDifference(a[key], b[key], field);
      if (diff !== null) return diff;
    }
    return null;
  }
  let checking = false;
  async function selfCheck() {
    if (checking) return;
    checking = true;
    app.check = { ok: true, drift: false, text: '自检中…' };
    ui.render(true);
    try {
      const s = app.save, serial = PCC.save.serial;
      if (!s) throw new Error('还没读到存档');
      await engine.sync();
      const real = await engine.call('selfcheck');
      if (serial !== PCC.save.serial) throw new Error('检查期间存档发生变化，请再试一次');
      if (real.gemKinds && PCC.underground && PCC.underground.setLivePools) {
        PCC.underground.setLivePools(real.gemKinds, PCC.save && PCC.save.serial);
      }
      const now = PCC.now(), W = PCC.world(s), bad = [];
      let n = 0;
      const eq = (name, a, b) => {
        n++;
        const diff = ruleDifference(a, b);
        if (diff !== null) bad.push(name + diff);
      };
      const D = PCC.data, U = D.under, quota = PCC.underground.quota(s, now);
      const poolDrift = JSON.stringify(PCC.underground.gemKinds(s, true)) !== JSON.stringify(real.gemKinds);
      if (!poolDrift) n++;
      const underFields = ['开放状态', '每日次数', '洞位数', '可选起点', '最高层', '掉落倍率', '敌方阶数', '额外战斗'];
      const localUnder = [PCC.underground.unlocked(s), quota.perDay, quota.slotsMax, quota.starts, U.floors,
        U.lootMult || 1, U.foeRanks, U.extraFights];
      if (!Array.isArray(real.checkUnder) || real.checkUnder.length !== localUnder.length) {
        n++; bad.push('地下规则·数据结构');
      } else {
        underFields.forEach((field, i) => eq('地下规则·' + field, localUnder[i], real.checkUnder[i]));
      }
      eq('超级形态', [D.mega?.stones?.length, D.mega?.supreme], real.checkMega);
      eq('升星宝石', Object.fromEntries(Object.keys(real.checkGems || {}).map((id) => [id, dex.gemKeys(+id)])), real.checkGems);
      const a = PCC.nursery.analyze(s, now);
      eq('能生蛋的住客', a.layers.map((x) => x.mon.uid), real.layers);
      eq('每日重置日期', PCC.parisDay(now), real.dayKey);
      Object.keys(real.shinyRates).forEach((k) => eq('异色概率（' + k + '）', W.shinyRate(k), real.shinyRates[k]));
      if (real.rolls) eq('固定随机数', [PCC.rng.roll(s, 'egg', 1, 0), PCC.rng.roll(s, 'geode0', 0, 9)], real.rolls);
      real.eggs.forEach((e) => {
        const mine = a.eggs.find((x) => x.uid === String(e.uid));
        if (!mine || e.error) return;
        eq('蛋的异色概率', mine.rate, e.rate);
      });
      const faults = {};
      for (const item of bad) {
        const key = item.startsWith('地下规则') ? 'under' : /^(能生蛋|蛋的异色)/.test(item) ? 'pen' : item.startsWith('升星宝石') ? 'gem' : 'global';
        (faults[key] ??= []).push(item);
      }
      app.faults59 = faults;
      app.check = bad.length
        ? { ok: false, drift: true, text: '自检：' + n + ' 项里有 ' + bad.length + ' 项与游戏不一致（' + Array.from(new Set(bad)).join('、') + '）。' + (faults.global ? '需要重新同步。' : '对应功能暂停，其他已核验任务可继续。') }
        : { ok: true, drift: false, text: '自检通过：' + n + ' 项与游戏引擎一致。' + (poolDrift ? '本地宝石池另有差异，已改用引擎结果。' : '') };
      if (bad.length) ui.toast({ key: 'drift', title: '小助手的规则可能过期了', ttl: 0, text: '游戏更新后，有 ' + bad.length + ' 项预测与游戏引擎不一致。详情见「设置 › 数据自检」。' });
    } catch (e) {
      app.check = { ok: false, drift: false, text: '自检没有完成：' + String(e.message || e) };
    } finally {
      checking = false;
    }
    ui.render(true);
    return !!app.check?.ok || !!(app.check?.drift && !app.faults59?.global);
  }

  /* 针对「本地预测」中选定的主题/出发层/序号，用 underExactSearch 精确搜索最优三人组 */
  let predSearchGen = 0;
  async function predExactSearch(themeKey, from, runN, goal) {
    const s = app.save;
    if (!s || !engine.supported) return;
    const g = goal === 'reward' ? 'reward' : 'floors';
    const f0 = Math.max(1, Math.floor(+from || 1));
    const n = Number.isInteger(+runN) && +runN >= 0 ? Math.floor(+runN) : PCC.underground.nextRunIndex(s);
    const budget = Math.max(12, Math.min(36, store.settings.simRuns || 20));
    const gen = ++predSearchGen;
    const st = app.predSearch = { running: true, theme: themeKey, from: f0, runN: n, goal: g, used: 0, budget, out: null, error: '' };
    redraw();
    try {
      await Promise.resolve(engine.call('cancel', { tag: 'pred-exact' })).catch(() => {});
      await engine.ensure();
      await engine.sync();
      if (gen !== predSearchGen) return;
      const pending = PCC.underground.pendingCounters(s, PCC.now());
      const ownedShinyIds = Array.from(new Set(PCC.world(s).ownedMons().filter((m) => m.shiny).map((m) => m.id)));
      const out = await engine.call('underExactSearch', {
        theme: themeKey, from: f0, starts: [f0], runN: n, exclude: [], pool: [], budget, goal: g,
        fossilBase: pending.fossilBaseAfter, ownedShinyIds, tag: 'pred-exact', reviewCount: PCC.floorReview.count(), poolCount: PCC.floorReview.workers(),
      }, (p) => {
        if (gen === predSearchGen && p?.review) { st.review = p.review; st.reviewTotal = p.reviewTotal; redraw(); }
        if (gen === predSearchGen && p && p.used != null) { st.used = p.used; redraw(); }
      });
      if (gen !== predSearchGen) return;
      st.out = out;
      st.used = out.used || st.used;
      if (out.cancelled) st.error = '已取消精确搜队';
      else if (out.why && !out.best) st.error = out.why;
    } catch (err) {
      if (gen !== predSearchGen) return;
      st.error = err.message || String(err);
    } finally {
      if (gen === predSearchGen) { st.running = false; redraw(); }
    }
  }

  /* ---------- 面板上的操作 ---------- */
  Object.assign(ui.actions, {
    'under-tab': (d) => {
      const t = (d.tab === 'pred' || d.tab === 'geode') ? d.tab : 'runs';
      store.put('underTab', t);
      ui.render(true);
    },
    'under-pred-search': (d) => predExactSearch(d.theme, +d.from, +d.runn, d.goal),
    'under-pred-search-cancel': () => { predSearchGen++; Promise.resolve(engine.call('cancel', { tag: 'pred-exact' })).catch(() => {}); if (app.predSearch) { app.predSearch.running = false; app.predSearch.error = '已取消精确搜队'; } ui.render(true); },
    'under-pred-pick': (d) => {
      store.putMany({ underPredTheme: d.theme || '', underPredFrom: +d.from || 0 });
      ui.render(true);
    },
    'under-pred-offset': (d) => {
      store.put('underPredOffset', Math.max(0, Math.min(11, +d.offset || 0)));
      ui.render(true);
    },
    'under-pred-to': (d) => {
      store.put('underPredTo', Math.max(1, +d.to || 0));
      ui.render(true);
    },
    'under-pred-from': (d) => {
      store.put('underPredFrom', +d.from || 0);
      ui.render(true);
    },
    'under-pred-theme': (d) => {
      store.put('underPredTheme', d.theme || '');
      ui.render(true);
    },
    'under-pred-all': () => {
      store.put('underPredAll', !store.settings.underPredAll);
      ui.render(true);
    },
    'under-pred-tab': (d) => {
      store.put('underPredTab', d.tab || 'drops');
      ui.render(true);
    },
    'under-pred-hi': () => {
      store.put('underPredOnlyHi', !store.settings.underPredOnlyHi);
      ui.render(true);
    },
    'geode-tier': (d) => { store.putMany({ geodeTier: +d.tier, geodeCount: 48 }); ui.render(true); },
    'geode-more': () => { store.put('geodeCount', Math.min(300, store.settings.geodeCount + 48)); ui.render(true); },
    goto: (d) => ui.setTab(d.tab, true),
    'data-sync': () => syncData(),
    'self-check': () => selfCheck(),
  });

  /* ---------- 主循环 ---------- */
  let lastSerial = -1, lastMinute = 0, bundleAt = 0, bundleKnown = false;
  let lastPageState = '', nextAlertAt = 0, alertHidden = false;

  function tick() {
    if (PCC.gameClock) PCC.gameClock.watch();
    if (PCC.page) { try { PCC.page.check(); } catch (e) { /* ignore */ } }
    const pageState = PCC.page ? PCC.page.state + '|' + PCC.page.why : '';
    const pageChanged = pageState !== lastPageState;
    lastPageState = pageState;
    const s = app.save = PCC.save.read();
    const now = PCC.now();
    const screen = doc.hidden ? app.screen : PCC.auto.screenName();
    const screenChanged = screen !== app.screen;
    app.screen = screen;
    if (!doc.hidden) PCC.planner?.updateOrderMarkers?.(s);
    if (!doc.hidden) PCC.nursery?.updateShinyQueue?.(s, screen === 'pension');
    if (screenChanged) {
      const free = ui.tab === 'home' || ui.tab === 'under' || ui.tab === 'nursery';
      if (screen === 'pension' && ui.tab !== 'nursery' && free) ui.setTab('nursery');
      else if (screen === 'underground' && ui.tab !== 'under' && free) ui.setTab('under');
    }
    if (app.dataState === 'stale' && engine.supported && engine.canPreview && !doc.hidden) syncData();
    if (!bundleKnown) bundleKnown = checkBundle();
    else if (Date.now() - bundleAt > 60000) { bundleAt = Date.now(); const name = engine.bundleName(); if (name && name !== app.bundle) checkBundle(); }
    if (s) {
      const fresh = PCC.save.serial !== lastSerial;
      const minute = Math.floor(now / 60000);
      const minChanged = minute !== lastMinute;
      if (doc.hidden || store.settings.hidden) {
        alertHidden = true;
      } else if (fresh || alertHidden || now >= nextAlertAt) {
        alertHidden = false;
        try {
          alerts(s, now);
          const u = PCC.underground.analyze(s, now);
          nextAlertAt = u && u.ready && u.nextChangeAt > now ? u.nextChangeAt : now + 60000;
        } catch (e) { /* ignore */ }
      }
      if (fresh) { try { history(s, now); } catch (e) { /* ignore */ } }
      if (fresh || screenChanged || minChanged || pageChanged) ui.invalidate();
      lastSerial = PCC.save.serial;
      lastMinute = minute;
    } else if (pageChanged) {
      ui.invalidate();
    }
    if (!doc.hidden) ui.pulse();
  }

  store.ready.then(() => {
    fired = arr(store.get('fired', []));
    app.history = arr(store.get('history', []));
    ui.mount();
    PCC.rec.load();
    PCC.rec.install();
    PCC.allowTab?.('towerEggs');
    if (PCC.snacks) PCC.allowTab?.('snacks');
    ui.setVersion((VERSION ? VERSION + ' · ' : '') + '精简助手');
    ui.setTab(store.settings.tab || 'home');
    store.onChange(() => { ui.invalidate(); });
    tick();
    // Keep the save/clock checks available to automation. An idle hidden tab needs no redraw.
    root.PCG_QOL.pollCore(() => {
      if (!doc.hidden || PCC.pilot?.state.active || PCC.recovery?.ctx.restoring) tick();
    }, 1000, () => !!(PCC.pilot?.state.active || PCC.recovery?.ctx.restoring), 4000);
    doc.addEventListener('visibilitychange', () => { if (!doc.hidden) { ui.invalidate(); tick(); } });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
