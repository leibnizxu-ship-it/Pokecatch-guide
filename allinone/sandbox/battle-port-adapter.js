/* Adapted from PokeCatch Tools v6.16.10 by SeaL773 · https://github.com/SeaL773/pokecatch-tools
MIT License

Copyright (c) 2026 SeaL773

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
self.PCCPort=function(NS,options){
'use strict';options ||= {};
const lang='zh',store={set:()=>false,get:(k,d)=>options[k]??d},shinyPicks=new Set(options.ids||[]),shinyChoices=[],serverRolls=()=>!!options.server;
const simHeld=()=>false,decorateTitle=()=>{},pushTable=()=>options.table||null,pushCP=()=>options.cp||null,rawName=id=>NS.Game.DEX[id]?.name||String(id),textIn=(a,b)=>b; const fault=(name,e)=>{if(options.diagnostics)options.diagnostics.push(name)};
const clampExtra = (v, d) => { const n = Math.floor(+v); return Number.isFinite(n) ? Math.max(0, Math.min(20, n)) : d; };
const queueList = (v) => (Array.isArray(v) ? v.flatMap((e) => (e && typeof e === 'object'
    ? (Number.isInteger(+e.id) && +e.id > 0 && typeof e.reg === 'string' ? [{ id: +e.id, reg: e.reg, ...(typeof e.gem === 'string' && /^[\w-]{1,40}$/.test(e.gem) && { gem: e.gem, ...(e.shiny === true && { shiny: true }) }), ...(e.cx === true && { cx: true }), ...(e.got === true && { got: true }), ...(e.any === true && { any: true }) }] : [])
    : (Number.isInteger(+e) && +e > 0 ? [+e] : []))) : []);
let queue = queueList(store.get('queue', []));
let extraMin = clampExtra(store.get('extraMin', 0), 0);
let extraMax = clampExtra(store.get('extraMax', 2), 2);
let shinyAuto = store.get('shinyAuto', false) === true;
const keyLike = (k) => typeof k === 'string' && /^[\w-]{1,40}$/.test(k);
let berryAuto = store.get('berryAuto', false) === true;
let pushGoals = [...new Set([].concat(store.get('pushGoal', null) ?? []).filter((k) => typeof k === 'string' && k))];
const CATCH_TYPES = new Set(['wild', 'static']);
const ADV = () => NS?.Game?.S?.adv;
const special = (adv) => !!(adv.event || adv.zone || adv.league || adv.tower);
const inDex = (id) => { try { return !!NS.Game.inDex(id); } catch { return false; } };
const regionOfCh = (ch) => { try { return NS.STORY.regionOf(ch)?.key || null; } catch { return null; } };
const curRegion = () => regionOfCh(ADV().chapter);
let sideHeld = { at: 0, sets: new Map() };
function ownedIn(id, where = curRegion) {
    if (!inDex(id)) return false;
    try {
      const G = NS.Game;
      if (!G.S.link) return true;
      const reg = typeof where === 'function' ? where(id) : where, side = G.groupOf(reg);
      if (Math.abs(Date.now() - sideHeld.at) > 300) sideHeld = { at: Date.now(), sets: new Map() };
      let ids = sideHeld.sets.get(side);
      if (!ids) sideHeld.sets.set(side, (ids = new Set(G.collection(reg).map((m) => m.id))));
      return ids.has(id);
    } catch { return true; }
  }
const regionOpen = (reg) => { if (reg === curRegion()) return true; try { return !!NS.STORY.regionUnlocked(reg, ADV()); } catch { return false; } };
const regCaught = (id, reg) => { try { return !!NS.Game.S.dex?.[id]?.regs?.[reg]; } catch { return false; } };
function heldMons(box = true) {
    const S = NS.Game.S, list = (x) => (Array.isArray(x) ? x : []), seen = new Map();
    const put = (m, at) => { if (m && typeof m === 'object' && !seen.has(m.uid ?? m)) seen.set(m.uid ?? m, { m, at }); };
    for (const x of list(S.pension?.mons)) put(x?.mon, 'daycare');
    for (const x of list(S.under?.slots)) for (const m of list(x?.mons)) if (!m?.lent) put(m, 'under');
    for (const m of [S.tradeOut?.mon, ...list(S.worldOuts).map((x) => x?.mon), S.tradeIn?.mon, ...list(S.mktOut).map((x) => x?.mon)]) put(m, 'trade');
    if (box) for (const m of list(S.mons)) put(m, null);
    return [...seen.values()];
  }
// v0.6.42 swaps buff maps on travel. Only a forecast for the opposite side uses the stash.
const onOtherSide = (G, reg) => reg != null && reg !== curRegion() && G.sideOf(G.homeKey(reg)) !== G.S.link.side;
function buffOn(family, reg) {
    try {
      const G = NS.Game, stash = G.S.link?.stash?.buffs;
      const b = (stash && onOtherSide(G, reg) ? stash : G.S.buffs)?.[family], berry = b && NS.CONFIG?.BUFF_BERRIES?.[b.key];
      if (!berry || !(b.until > G.time())) return null;
      if (!stash && b.side === 'from' && G.S.link) {
        if (G.S.link.side === 'to') return null;
        if (G.homeKey(reg ?? curRegion()) === G.homeKey(G.S.link.to)) return null;
      }
      return { key: b.key, berry, until: b.until };
    } catch { return null; }
  }
const berryMult = (family, reg) => { const on = buffOn(family, reg); return on && +on.berry.mult > 1 ? +on.berry.mult : 1; };
const berryLeft = (family, reg) => { try { const on = buffOn(family, reg); return on ? Math.max(0, on.until - NS.Game.time()) : 0; } catch { return 0; } };
const homeOf = (reg) => { try { return NS.Game.homeKey(reg) ?? reg; } catch { return reg; } };
const rareBerry = (reg) => buffOn('rare', reg);
const berryOn = (reg) => !!rareBerry(reg) || berryMult('dex', reg) > 1;
function rareWeight(id, b) {
    if (!b) return 1;
    let tier = null;
    try { tier = NS.Game.tierOf(id)?.key ?? null; } catch {}
    return b.only ? (tier === b.only ? 1 : 0) : tier === b.tier ? +b.mult || 1 : 1;
  }
const VIVILLON = 666;
const PUSH_MEGA = { gem: 'alakazite', every: 3300 };
let femaleForms = null;
const femaleOf = () => {
    if (!femaleForms) { femaleForms = new Map(); try { for (const f of NS.FORMS?.LIST || []) if (f?.female && Number.isInteger(f.base)) femaleForms.set(f.base, f.id); } catch {} }
    return femaleForms;
  };
const drawBase = (id) => {
    try {
      const base = NS.FORMS?.baseOf?.(id);
      return base === VIVILLON ? VIVILLON : base != null && base !== id && femaleOf().get(base) === id ? base : id;
    } catch { return id; }
  };
function boostOf(id, reg, bm = null) {
    const base = drawBase(id), rare = bm ? (bm.rare && NS.CONFIG?.BUFF_BERRIES?.[bm.rare]) || null : rareBerry(reg)?.berry;
    return rareWeight(base, rare) * (regCaught(base, homeOf(reg)) ? 1 : bm ? bm.dex : berryMult('dex', reg));
  }
function vivNext(read) {
    const G = NS.Game, F = NS.FORMS;
    if (!F?.vivillonZone || G.inSandbox?.()) return read();
    return G.sandbox({ ...G.S }, () => { F.vivillonZone(true); return read(); });
  }
function vivPool() {
    const F = NS.FORMS;
    try { return vivNext(() => (F?.vivillonPool?.() || []).map((id) => [id, Math.max(0, F.vivillonTier(id))])); } catch { return []; }
  }
const VIV_TIERS = [0.6, 0.3, 0.1];
const FEMALE_SHARE = 0.5;
function vivShares(pool = vivPool()) {
    const out = new Map();
    if (!pool.length) return out;
    const last = Math.max(...pool.map(([, t]) => t));
    for (const [id, t] of pool) {
      const p = t < last ? VIV_TIERS[t] : 1 - VIV_TIERS.slice(0, last).reduce((s, x) => s + x, 0);
      out.set(id, p / pool.filter(([, x]) => x === t).length);
    }
    return out;
  }
function vivillonSplit(pool) {
    const F = NS.FORMS, part = (e, id, k) => ({ ...e, id, pct: (+e.pct || 0) * k, ...(e.plain != null && { plain: e.plain * k }) });
    const females = F?.femaleHere ? femaleOf() : new Map(), byFemale = (list) => (females.size ? list.flatMap((e) => (females.has(e.id) ? [part(e, e.id, 1 - FEMALE_SHARE), part(e, females.get(e.id), FEMALE_SHARE)] : [e])) : list);
    const shares = pool.some((e) => drawBase(e.id) === VIVILLON) ? vivShares() : new Map();
    if (!shares.size) return byFemale(pool);
    return byFemale(pool.flatMap((e) => (drawBase(e.id) === VIVILLON ? [...shares].map(([id, k]) => part(e, id, k)) : [e])));
  }
function encounterPool(node, ch, bm = null) {
    const pool = NS.Adventure.zonePool(node, ch, true, null, true) || [], reg = regionOfCh(ch);
    if (bm ? !(bm.rare || bm.dex > 1) : !berryOn(reg)) return vivillonSplit(pool);
    let total = 0, sum = 0;
    const w = pool.map((e) => { if (!e.on) return 0; const p = +e.pct || 0, x = p * boostOf(e.id, reg, bm); total += p; sum += x; return x; });
    if (!(sum > 0)) return vivillonSplit(pool);
    const held = bm ? bm.rare : rareBerry(reg)?.key, until = gameNow() + berryLeft('rare', reg);
    return vivillonSplit(pool.flatMap((e, i) => (!e.on ? [e] : w[i] > 0 ? [{ ...e, pct: w[i] / sum * total }]
      : held && +e.pct > 0 ? [{ ...e, on: false, pct: 0, plain: +e.pct, held, until }] : [])));
  }
function poolOfNode(node, ch) {
    if (!node) return [];
    // A spirit battle ends in a gift, not a catch, and a Mega boss on the route (nocatch) only leaves its stone
    if (node.type === 'static') return node.id && !node.spirit && !node.nocatch ? [{ id: node.id, on: true }] : [];
    // A Mega Raid's boss (megaRaid, in its own zone) cannot be caught
    if (node.type !== 'wild' || node.megaRaid) return [];
    // A free roamer takes precedence over both the regular and phenomenon encounter pools.
    if (node.roamer && roamFree(node.roamer)) return [{ id: node.roamer, on: true }];
    let pool = [];
    try { pool = encounterPool(node, ch); } catch {}
    if (!node.phenom) return pool;
    // A wild phenomenon can also give its own species; which one is only drawn when the battle starts
    const extra = [...phenomSpecies(node.phenom, node.phenomW, weatherAt(node, ch)).keys()]
      .filter((id) => !pool.some((e) => e.on && e.id === id)).map((id) => ({ id, on: true, ph: node.phenom }));
    return [...pool, ...extra];
  }
function stepNeeds(step) {
    const out = [];
    if (step.day || step.night) out.push(step.night ? 'night' : 'day');
    if (step.tide === 'low' || step.tide === 'high') out.push('tide-' + step.tide);
    return out;
  }
const stepWhen = (step, t = null) => stepNeeds(step).filter((k) => !condAt(k, t));
function itemRoutes(ch) {
    const chapter = NS.STORY.CHAPTERS[ch];
    if (!chapter || chapter.league) return [];
    const gems = gemSteps(ch);
    return (chapter.steps || []).filter((s) => s.kind === 'route' && (s.item || gems.has(s.name)) && !stepWhen(s).length);
  }
function gemSteps(ch) {
    const out = new Set();
    try {
      const m = NS.Game.S.mega, reg = regionOfCh(ch);
      const wait = new Set([...(m?.wait && typeof m.wait === 'object' && !Array.isArray(m.wait) ? Object.keys(m.wait) : []), ...(m?.spot?.key ? [m.spot.key] : [])]);
      if (!wait.size) return out;
      for (const s of NS.Mega?.SPOTS || []) {
        const i = String(s.at).indexOf(':');
        if (wait.has(s.gem) && s.at.slice(0, i) === reg) out.add(s.at.slice(i + 1));
      }
    } catch {}
    return out;
  }
const stepIndoor = (step, ch) => (typeof step.indoor === 'boolean' ? step.indoor : NS.SCENES?.resolve(step, ch)?.indoor);
function stepPool(ch, steps, i, bm = null) {
    try {
      const pool = encounterPool({ ...steps[i], ch, indoor: stepIndoor(steps[i], ch), lv: steps[i].lv || NS.STORY.routeBand(ch, i, steps.length) }, ch, bm);
      const need = stepNeeds(steps[i]), when = need.filter((k) => !condAt(k));
      return pool.map((e) => {
        const any = e.when?.length ? e.when : e.on || e.held ? [] : null;
        return when.length ? { ...e, on: false, when: [...new Set([...when, ...(e.when || [])])], need, any } : { ...e, need, any };
      });
    } catch { return []; }
  }
function staticSource(ch, step) {
    const adv = ADV(), dex = NS.Game.S.dex || {};
    if (step?.kind !== 'static' || step.spirit || step.shiny || step.nocatch || !Number.isInteger(step.id) || step.id <= 0 || (step.once && adv.gifts?.[step.once])) return null;
    const req = [];
    if (step.after && !adv.gifts?.[step.after]) req.push({ after: step.after });
    if (step.needs) {
      const need = +step.needN || 1;
      let have = 0;
      try { have = +NS.Game.withWallet(NS.Game.groupOf(regionOfCh(ch)), () => NS.Game.itemCount(step.needs)) || 0; } catch {}
      if (have < need) req.push({ item: step.needs, have, need });
    }
    if (Array.isArray(step.caught)) {
      const have = step.caught.filter((id) => dex[id]).length;
      if (have < step.caught.length) req.push({ caught: step.caught, have, need: step.caught.length });
    }
    const need = step.night ? ['night'] : step.day ? ['day'] : [], any = Array.isArray(step.skies) ? step.skies : [];
    const when = need.filter((k) => !condAt(k));
    if (any.length && !any.includes(staticWeather(ch, step))) when.push(...any);
    const chance = +step.chance > 0 && +step.chance < 1 ? +step.chance : 1;
    return { id: step.id, on: !req.length && !when.length, when, need, any, req, chance };
  }
function staticWeather(ch, step) {
    try { return NS.WEATHER.current({ name: step.name, bg: step.bg, fallback: step.fallback, scene: step.scene, indoor: stepIndoor(step, ch), climate: step.climate, habitat: step.habitat, loot: step.loot, ch }); } catch { return null; }
  }
function runStatics(ch) {
    const adv = ADV(), out = [];
    if (special(adv) || adv.chapter !== ch) return out;
    let upto = 0;
    for (let i = adv.node | 0; i < (adv.nodes?.length || 0); i++) {
      const node = adv.nodes[i];
      if (CATCH_TYPES.has(node?.type) || node?.type === 'trainer' || node?.type === 'gym') upto++;
      if (node?.type === 'static' && !node.spirit && !node.shiny && !node.nocatch && Number.isInteger(node.id) && node.id > 0) out.push({ node, upto });
    }
    return out;
  }
function battlesBy(ch) {
    const by = new Map();
    let n = 0;
    for (const s of NS.STORY.CHAPTERS[ch]?.steps || []) {
      if (s.kind === 'route') { if (!stepWhen(s).length) n += (+s.wild || 0) + (+s.trainers || 0); by.set(s, n); }
      else if (s.kind === 'trainer' || s.kind === 'gym') n++;
      else if (s.kind === 'static') by.set(s, n + 1);
    }
    return { by, total: n };
  }
let spotCache = { stamp: '', maps: new Map() };
function sourceIndex(reg) {
    const adv = ADV();
    const unlocked = adv.unlocked | 0;
    let phase = '';
    try { phase = NS.DAYTIME.phase().key; } catch {}
    const stamp = [trainerKey(), unlocked, adv.chapter, phase, Math.floor(gameNow() / 60000)].join('|');
    if (spotCache.stamp !== stamp) spotCache = { stamp, maps: new Map() };
    // Berry shares follow a berry starting or running out, and a Pokédex berry species getting registered
    const boost = (rareBerry(reg)?.key || '') + ':' + berryMult('dex', reg), home = homeOf(reg), known = spotCache.maps.get(reg);
    if (known && known.boost === boost && !known.unreg.some((id) => regCaught(id, home))) return known.map;
    const map = new Map();
    const CH = NS.STORY.CHAPTERS;
    for (let ch = 0; ch <= unlocked && ch < CH.length; ch++) {
      if (!CH[ch] || CH[ch].league || regionOfCh(ch) !== reg) continue;
      addChapterSpots(map, ch);
    }
    spotCache.maps.set(reg, { map, boost, unreg: berryMult('dex', reg) > 1 ? [...new Set([...map.keys()].map(drawBase))].filter((id) => !regCaught(id, home)) : [] });
    return map;
  }
function addChapterSpots(map, ch) {
    const CH = NS.STORY.CHAPTERS;
    const steps = (CH[ch].steps || []).filter((s) => s.kind === 'route');
    const { by } = battlesBy(ch);
    const spotOf = (id, ph) => {
      const list = map.get(id) || [];
      let r = list.find((x) => x.ch === ch);
      if (!r) { r = { ch, on: false, exp: 0, upto: 0, offExp: 0, offUpto: 0, when: new Set(), occ: [], ph }; list.push(r); map.set(id, list); }
      return r;
    };
    steps.forEach((step, i) => {
      if (step.wild === 0) return;
      // A step the clock leaves out of runs now counts its own battles towards the rate it gives while it is in
      const offBy = (by.get(step) || 0) + (stepWhen(step).length ? (+step.wild || 0) + (+step.trainers || 0) : 0);
      for (const e of stepPool(ch, steps, i)) {
        const r = spotOf(e.id);
        if (e.on) { r.on = true; r.exp += (+step.wild || 0) * (+e.pct || 0); r.upto = Math.max(r.upto, by.get(step) || 0); }
        else {
          (e.when || []).forEach((w) => r.when.add(w)); r.occ.push({ step, need: e.need, any: e.any, ...(e.held && { until: e.until }) });
          if (e.held) r.held = e.held;
          r.offExp += (+step.wild || 0) * (+(e.plain ?? e.pct) || 0); r.offUpto = Math.max(r.offUpto, offBy);
        }
      }
    });
    // Phenomenon-only spots, used where no regular encounter gives the species
    steps.forEach((step) => {
      const kind = phenomKind(step, ch);
      if (!kind) return;
      const need = stepNeeds(step), blocked = need.filter((k) => !condAt(k));
      const offBy = (by.get(step) || 0) + (blocked.length ? (+step.wild || 0) + (+step.trainers || 0) : 0);
      const add = (id, share, w) => {
        const known = map.get(id)?.find((x) => x.ch === ch);
        if (known && known.on && !known.ph) return;
        const r = known || spotOf(id, kind);
        if (w || blocked.length) {
          if (!r.on) {
            blocked.forEach((k) => r.when.add(k)); if (w) r.when.add(w); r.occ.push({ step, need, any: w ? [w] : [] });
            if (share > 0) { r.offExp += phenomRun() * share; r.offUpto = Math.max(r.offUpto, offBy); }
          }
          return;
        }
        r.on = true; r.ph = kind;
        r.exp += phenomRun() * share;   // a rough share of one run, far below any regular spot
        r.upto = Math.max(r.upto, by.get(step) || 0);
      };
      const now = blocked.length ? null : weatherAt(step, ch);
      for (const [id, share] of phenomSpecies(kind, step.phenom, now)) add(id, share);
      for (const [w, pool] of Object.entries(step.phenom || {})) {
        if (w !== now) for (const [id, n] of Object.entries(pool || {})) if (n > 0 && /^\d+$/.test(id)) add(+id, 0, w);
      }
    });
    // Fixed encounters: one a run while their conditions hold, or the chance of one
    for (const step of CH[ch].steps || []) {
      const st = staticSource(ch, step);
      if (!st) continue;
      const known = map.get(st.id)?.find((x) => x.ch === ch);
      const r = known || Object.assign(spotOf(st.id), { st: step, chance: st.chance });
      if (st.on) { r.on = true; r.ph = undefined; r.exp += st.chance; r.upto = Math.max(r.upto, by.get(step) || 0); }
      else {
        r.offExp += st.chance; r.offUpto = Math.max(r.offUpto, by.get(step) || 0);
        if (st.req.length) r.req = st.req;
        else { st.when.forEach((w) => r.when.add(w)); r.occ.push({ step, need: st.need, any: st.any }); }
      }
    }
  }
function spotIndex(reg) {
    const base = sourceIndex(reg), ch = ADV().chapter;
    if (regionOfCh(ch) !== reg) return base;
    const placed = runStatics(ch);
    if (!placed.length) return base;
    const map = new Map(base);
    for (const { node, upto } of placed) {
      const spots = map.get(node.id) || [], known = spots.find((s) => s.ch === ch);
      const live = { ...known, ch, on: true, exp: Math.max(1, known?.exp || 0), upto, when: new Set(), occ: [], st: node, chance: 1, ph: undefined, req: undefined };
      map.set(node.id, known ? spots.map((s) => s === known ? live : s) : [...spots, live]);
    }
    return map;
  }
let chSpotCache = new Map();
function chapterSpots(ch) {
    const CH = NS.STORY.CHAPTERS, reg = regionOfCh(ch);
    if (!CH[ch] || CH[ch].league) return new Map();
    let phase = '';
    try { phase = NS.DAYTIME.phase().key; } catch {}
    const stamp = [phase, Math.floor(Date.now() / 60000), rareBerry(reg)?.key || '', berryMult('dex', reg)].join('|'), known = chSpotCache.get(ch);
    if (known?.stamp === stamp) return known.map;
    const all = new Map();
    addChapterSpots(all, ch);
    const map = new Map([...all].map(([id, list]) => [id, list[0]]));
    chSpotCache.set(ch, { stamp, map });
    return map;
  }
const gymNow = (s) => (s?.atNight && NS.DAYTIME?.phase().key === 'night' ? { ...s, ...s.atNight } : s);
const PREVIEW_CHAPTERS = 3;
const previewChapters = () => { const CH = NS.STORY.CHAPTERS || [], from = (ADV().unlocked | 0) + 1; return Array.from({ length: PREVIEW_CHAPTERS }, (_, i) => from + i).filter((ch) => CH[ch]); };
function weatherAt(node, ch) {
    if (!node) return null;
    const step = (NS.STORY.CHAPTERS[ch]?.steps || []).find((s) => s.kind === 'route' && s.name === node.name);
    try {
      return NS.WEATHER.current({ ch, name: node.name, bg: node.bg, climate: step?.climate, indoor: stepIndoor(step || node, ch), areas: node.areas });
    } catch { return null; }
  }
const PHENOM = () => { try { return NS.CONFIG?.PHENOMENA || null; } catch { return null; } };
function phenomKind(step, ch) {
    const P = PHENOM();
    if (!P || !step?.wild || !P.REGIONS?.includes(regionOfCh(ch))) return null;
    return Object.entries(P.KINDS || {}).find(([, v]) => v?.bg?.includes(step.bg))?.[0] || null;
  }
function phenomSpecies(kind, extra, weather) {
    const P = PHENOM();
    const all = [...Object.entries(P?.KINDS?.[kind]?.pool || {}), ...Object.entries((weather && extra?.[weather]) || {})];
    const total = all.reduce((a, [, w]) => a + (+w || 0), 0) || 1;
    const out = new Map();
    for (const [k, w] of all) if (/^\d+$/.test(k) && +w > 0) out.set(+k, (out.get(+k) || 0) + w / total);
    return out;
  }
const phenomRun = () => { const P = PHENOM(); return P ? ((+P.CHANCE?.[0] || 0) + (+P.CHANCE?.[1] || 0)) / 2 * (1 - (+P.ITEM || 0)) : 0; };
const previewInRegion = (id, ch) => (NS.FORMS?.baseOf(id) ?? id) <= (NS.STORY.regionOf(ch)?.dex?.[1] ?? 151);
const previewInNode = (id, node) => !node.dex || (id >= node.dex[0] && id <= node.dex[1]);
function previewChain(id, level, ch, item = false, limit = 3) {
    const chain = [id];
    while (chain.length < limit) {
      const evo = (NS.EVOLUTIONS[id] || []).find((e) => previewInRegion(e.to, ch) &&
        (e.level ? e.level <= level : item && level >= NS.CONFIG.TRAINER_ITEM_EVO_LEVEL));
      if (!evo) break;
      id = evo.to; chain.push(id);
    }
    return chain;
  }
function previewStages(id, level, ch, boosted = true, bm = null) {
    const chain = previewChain(id, level, ch), odds = NS.CONFIG.STAGE_ODDS;
    let entries = chain.map((id, i) => ({ id, p: odds[i] * (boosted ? previewBoost(id, ch, bm) : 1) }));
    let total = entries.reduce((n, e) => n + e.p, 0);
    if (!(total > 0)) { entries = chain.map((id, i) => ({ id, p: odds[i] })); total = entries.reduce((n, e) => n + e.p, 0); }
    return entries.map((e) => ({ id: e.id, p: e.p / total }));
  }
const previewBoost = (id, ch, bm = null) => boostOf(id, regionOfCh(ch), bm);
function previewBoostPool(pool, ch, bm = null) {
    if (bm ? !(bm.rare || bm.dex > 1) : !berryOn(regionOfCh(ch))) return pool;
    const out = pool.map((e) => ({ ...e, w: e.w * previewStages(e.id, e.max, ch, false)
      .reduce((n, s) => n + s.p * previewBoost(s.id, ch, bm), 0) }));
    return out.some((e) => e.w > 0) ? out : pool;
  }
function previewAreas(areas, ch, lv) {
    const pool = [], game = NS.Game, story = NS.STORY;
    for (const area of areas || []) {
      const entries = NS.ENCOUNTERS[area] || [], allStatic = entries.every((e) => /static/.test(e[4]));
      for (const [id, low, high, weight, method, when] of entries) {
        if ((/gift|static|npc-trade|pokeflute|squirt-bottle|roaming|honey-tree|pokemon-ranger|feebas-tile/.test(method) &&
          !/walk|surf|rod/.test(method) && !(allStatic && /static/.test(method))) || high >= 100) continue;
        let w = NS.DAYTIME ? NS.DAYTIME.weight(id, weight, when, area) : weight, max = high;
        if (!w) continue;
        if (/rod/.test(method) && !/walk|surf/.test(method)) { w *= .15; max = Math.min(max, low + 10); }
        else if (/surf/.test(method) && !/walk/.test(method)) w *= .5;
        else if (/headbutt|rock-smash/.test(method) && !/walk/.test(method)) w *= .25;
        if (!game.isLegend(id) && !game.DEX[id]?.baby) pool.push({ id, min: lv ? lv[0] : story.levelAt(ch, low), max: lv ? lv[1] : story.levelAt(ch, max), w });
      }
    }
    const rare = (areas || []).flatMap((a) => story.RARE_WILD[a] || []);
    if (pool.length && rare.length) {
      const total = pool.reduce((n, e) => n + e.w, 0), min = Math.min(...pool.map((e) => e.min)), max = Math.max(...pool.map((e) => e.max));
      for (const value of rare) {
        const e = typeof value === 'number' ? { id: value } : value;
        const id = lv ? previewChain(e.id, (lv[0] + lv[1]) / 2, ch, false, Infinity).at(-1) : e.id;
        const share = e.final != null && id !== e.id && !(NS.EVOLUTIONS[id] || []).length ? e.final : e.share ?? story.RARE_SHARE;
        pool.push({ id, min, max, w: total * share });
      }
    }
    const ids = new Set(pool.map((e) => e.id)), extra = [];
    for (const e of pool) {
      let id = e.id;
      while (game.PREVO[id] && !game.DEX[game.PREVO[id].from]?.baby) id = game.PREVO[id].from;
      if (id !== e.id && !ids.has(id) && !game.isLegend(id)) { ids.add(id); e.w /= 2; extra.push({ ...e, id }); }
    }
    return pool.concat(extra);
  }
const previewExplicit = (node) => node.pool || (node.species && node.lv ? node.species.filter((id) => !NS.Game.DEX[id]?.baby)
    .map((id) => ({ id, min: node.lv[0], max: node.lv[1], w: 1 })) : null);
function previewConditions(node) {
    const out = new Set(), day = NS.DAYTIME;
    if (!day || day.indoorNode(node)) return out;
    const phase = day.phase().key;
    out.add(phase === 'morning' ? 'day' : phase);
    const weather = NS.WEATHER?.current(node.special ? { ...node, bg: 'prairie', climate: null } : node);
    if (weather) out.add(weather);
    if (day.season) out.add(day.season().key);
    return out;
  }
const previewSeenAt = new Map();
function previewSeen(ch) {
    let seen = previewSeenAt.get(ch);
    if (seen) return seen;
    const story = NS.STORY;
    seen = new Set();
    for (let c = Math.max(0, story.firstChapterOf(story.regionOf(ch)?.key || 'kanto')); c <= ch; c++) {
      for (const step of story.CHAPTERS[c]?.steps || []) for (const e of previewExplicit(step) || (step.areas ? previewAreas(step.areas, c, step.lv) : [])) seen.add(e.id);
    }
    previewSeenAt.set(ch, seen);
    return seen;
  }
function previewConditional(pool, node, ch) {
    if (!NS.WEATHER || !pool.length) return pool;
    pool = pool.map((e) => ({ ...e, w: e.w * NS.WEATHER.encounterMult(node, e.id) }));
    if (!node.bg) return pool;
    const cfg = NS.CONFIG.CONDITIONAL_WILD, story = NS.STORY, game = NS.Game;
    const indoor = NS.DAYTIME.indoorNode(node), conditions = new Set([NS.DAYTIME.phase().key, NS.WEATHER.current(node)]);
    const dexMax = node.dex?.[1] ?? story.regionOf(ch)?.dex?.[1] ?? 151, seen = previewSeen(ch);
    const total = pool.reduce((n, e) => n + e.w, 0), min = Math.min(...pool.map((e) => e.min)), max = Math.max(...pool.map((e) => e.max));
    for (const rule of cfg.RULES) {
      if (rule.area || rule.place ? !(rule.area ? (node.areas || []).includes(rule.area) : node.name === rule.place) : indoor || rule.bg && rule.bg !== node.bg) continue;
      const on = rule.when.every((k) => conditions.has(k));
      if (on && rule.drop) pool = pool.map((e) => rule.drop.includes(e.id) ? { ...e, w: e.w * cfg.DROP } : e);
      for (const [base, share] of rule.add || []) {
        const id = rule.evolve ? previewChain(base, (min + max) / 2, ch, false, Infinity).at(-1) : base;
        if (id <= dexMax && !game.isLegend(id) && !game.DEX[id]?.baby && (rule.only || seen.has(id))) pool.push({ id, min, max, w: total * share * (on ? 1 : cfg.OFF) });
      }
    }
    return pool;
  }
function previewPool(node, ch) {
    const key = NS.Adventure.habitatKey(node);
    // Habitat entries are unique numeric object keys: zonePool preserves their weights/ranges but sorts by probability.
    // All game habitats have eligible base entries on this verified build; restore numeric-key order for the draw.
    // zonePool shows Vivillon as a pattern; the table holds it as the base species, which the order goes by.
    // A zone's way is walked from any chapter: one of an earlier region may let in none of the habitat's species, and
    // zonePool then answers with the chapter's own. Asked at the highest level, only the habitat's come out at it.
    const top = NS.CONFIG.MAX_LEVEL;
    if (NS.HABITATS?.[key] && (!node.way || NS.Adventure.zonePool({ ...node, lv: [top, top] }, ch, false, null, false, false).some((e) => e.min === top))) {
      const pool = NS.Adventure.zonePool(node, ch, false, null, false, false).filter((e) => e.on && e.w > 0)
        .map((e) => (drawBase(e.id) === VIVILLON ? { ...e, id: VIVILLON } : e)).sort((a, b) => a.id - b.id);
      if (pool.length) return pool.filter((e) => previewInNode(e.id, node));
    }
    let pool;
    if (node.special && node.pool) {
      const conditions = previewConditions(node);
      pool = node.pool.filter((e) => !e.when || e.when.some((k) => conditions.has(k)));
    }
    if (!pool?.length) {
      const explicit = previewExplicit(node), areas = explicit ? null : previewAreas(node.areas, ch, node.lv);
      pool = explicit || areas.length ? previewConditional(explicit || areas, node, ch)
        : previewAreas(NS.STORY.CHAPTERS[ch].steps.flatMap((s) => s.areas || []), ch, NS.STORY.bandOf(ch));
    }
    return pool.filter((e) => previewInNode(e.id, node));
  }
function previewDraw(pool, roll) {
    if (!pool.length) throw new Error('No encounter pool');
    let value = roll() * pool.reduce((n, e) => n + e.w, 0);
    for (const e of pool) if ((value -= e.w) <= 0) return { id: e.id, level: e.min + Math.floor(roll() * (e.max - e.min + 1)) };
    return { id: pool[0].id, level: pool[0].min };
  }
function previewWild(node, ch, number, bm = null, entriesOnly = false, table = null) {
    const game = NS.Game, story = NS.STORY;
    let slot = 0;
    const roll = () => game.fixedRoll('wildsp', number, slot++);
    let encounter, local = false;
    if (node.phenom) {
      const pool = previewPool(node, ch), level = previewDraw(pool, roll).level;
      const weather = node.phenomW && NS.WEATHER?.current(node);
      const choices = [...Object.entries(NS.CONFIG.PHENOMENA.KINDS[node.phenom].pool), ...Object.entries(weather && node.phenomW[weather] || {})];
      let value = roll() * choices.reduce((n, [, w]) => n + w, 0), kind = choices[0][0];
      for (const [k, w] of choices) if ((value -= w) <= 0) { kind = k; break; }
      if (kind === 'local') { encounter = previewDraw(previewBoostPool(pool, ch, bm), roll); local = true; }
      else if (kind === 'evolved') {
        const ids = pool.map((e) => (NS.EVOLUTIONS[e.id] || []).find((v) => previewInRegion(v.to, ch) && !game.isLegend(v.to))?.to).filter(Boolean);
        encounter = ids.length ? { id: ids[Math.floor(roll() * ids.length)], level: Math.min(NS.CONFIG.MAX_LEVEL, level + (NS.CONFIG.WILD_EVOLVED_LEVELS || 0)) }
          : { id: +choices[0][0], level };
      } else encounter = { id: +kind, level };
    } else {
      const myth = story.regionOf(ch).mythical;
      encounter = myth && !node.event && !node.way && roll() < story.MEW_CHANCE
        ? { id: myth.id, level: story.levelAt(ch, myth.level), myth: true }
        : previewDraw(previewBoostPool(table ? table.pool ??= previewPool(node, ch) : previewPool(node, ch), ch, bm), roll);
    }
    let entries = [{ id: encounter.id, p: 1 }];
    if (node.way) entries[0].id = previewChain(encounter.id, encounter.level, node.dexCh ?? ch, true, Infinity).at(-1);
    else if (!node.event && (!node.phenom || local)) entries = previewStages(encounter.id, encounter.level, ch, true, bm);
    // A drawn Vivillon then takes its pattern from the battle's number (FORMS.vivillonHere, a fixed roll, through
    // vivNext as the draw settles your part of the world first), and a species with a female form takes it on half of
    // the numbers (FORMS.femaleHere, another); never a mythical
    const pattern = (id) => {
      if (encounter.myth) return id;
      let out = id;
      try { if (out === VIVILLON && NS.FORMS?.vivillonHere) out = vivNext(() => NS.FORMS.vivillonHere(out, number)) ?? out; } catch {}
      try { if (NS.FORMS?.femaleHere) out = NS.FORMS.femaleHere(out, number) ?? out; } catch {}
      return out;
    };
    const merged = new Map();
    for (const e of entries) {
      let id = e.id;
      while (!previewInNode(id, node) && game.PREVO[id]) id = game.PREVO[id].from;
      id = pattern(id);
      merged.set(id, (merged.get(id) || 0) + e.p);
    }
    const cap = !entriesOnly && !encounter.myth && !node.event ? game.capFor({ reg: story.regionOf(ch)?.key }) : 0;
    const level = cap > 0 ? Math.min(encounter.level, cap) : encounter.level;
    return { kind: 'guess', level, entries: [...merged].map(([id, p]) => ({ id, p })) };
  }
function numberedAhead(adv = ADV()) {
    const nodes = Array.isArray(adv?.nodes) ? adv.nodes : [], out = [];
    let n = wildNext();
    for (let i = Math.max(0, adv.node | 0); i < nodes.length; i++) {
      const node = nodes[i];
      if (node?.type !== 'wild' || node.megaRaid || (i === adv.node && adv.battle?.enemies?.[0]) || (!node.event && node.roamer && roamFree(node.roamer))) continue;
      out.push({ i, n: n++ });
    }
    return out;
  }
const runExtra = new WeakMap();
const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function extraFor(nodes) {
    if (!runExtra.has(nodes)) runExtra.set(nodes, randInt(Math.min(extraMin, extraMax), Math.max(extraMin, extraMax)));
    return runExtra.get(nodes);
  }
function runInfo(targets) {
    const adv = ADV();
    const ch = adv.chapter;
    const nodes = Array.isArray(adv.nodes) ? adv.nodes : [];
    const cur = Math.max(0, adv.node | 0);
    const pools = nodes.map((n) => poolOfNode(n, ch));
    const drops = [...targets].flatMap((id) => { const d = dropOf(queueGem(id)); return d ? [[id, d]] : []; }), reg = regionOfCh(ch);
    const hits = pools.map((p, i) => [...p.filter((e) => e.on && targets.has(e.id)).map((e) => e.id), ...drops.filter(([, d]) => dropHere(d, nodes[i], reg, p)).map(([id]) => id)]);
    // A spot's stone (Mega.SPOTS): picked up at its item step while it waits; else played for until enough battles have
    // started since its last try that the next run built tries again (the whole run when it has fewer)
    for (const id of targets) {
      const gem = queueGem(id);
      if (!gem || !spotOf(gem)) continue;
      let at = -1;
      if (spotWaiting(gem) !== undefined) at = nodes.findIndex((n) => n?.type === 'item' && n.find?.gem === gem);
      else {
        let need = spotGap(gem);
        for (let i = cur + 1; i < nodes.length && need > 0; i++) if (BATTLE_NODES.has(nodes[i]?.type)) { need--; at = i; }
        if (need > 0) at = nodes.length - 1;
      }
      if (at >= 0) hits[at].push(id);
    }
    let last = -1;
    hits.forEach((h, i) => { if (h.length) last = i; });
    return { adv, ch, nodes, cur, pools, hits, last, extra: extraFor(nodes) };
  }
function leagueRooms(adv) {
    let chs = null;
    try { chs = NS.STORY.leagueOf(adv.chapter); } catch {}
    if (!chs) return null;
    const plan = adv.leaguePlan || {};
    const room = (ch) => {
      const steps = NS.STORY.CHAPTERS[ch]?.steps || [], heal = steps.find((s) => s.kind === 'heal'), route = steps.find((s) => s.kind === 'route'), gym = steps.find((s) => s.kind === 'gym');
      return [...(heal ? [{ type: 'heal', name: heal.name }] : []), ...(plan[ch] || []).map((sprite) => ({ type: 'trainer', name: route?.name, sprite })), ...(gym ? [{ type: 'gym', name: gym.name, gym, ch }] : [])];
    };
    return { first: chs[0], before: chs.filter((c) => c < adv.chapter).flatMap(room), after: chs.filter((c) => c > adv.chapter).flatMap(room) };
  }
const replayAt = (r) => (r.last < 0 ? -1 : Math.max(r.last, Math.min(r.last + r.extra, r.nodes.length - 2)));
function itemWants(ch) {
    const adv = ADV() || {}, gifts = adv.gifts || {}, items = NS.Game.S?.items || {}, chance = +NS.CONFIG?.ITEM_EVENT_CHANCE || 0.7, out = [];
    for (const s of itemRoutes(ch)) {
      const q = s.questFind;
      if (q?.item && !gifts[q.until] && (+items[q.item] || 0) < (+q.upTo || 0)) out.push({ step: s.name, quest: q, chance: +q.p || 0 });
      const loot = s.item ? Object.entries(s.loot || {}).filter(([k, v]) => !gifts[k] && lootOk(k, v, s, ch)) : [];
      if (loot.length) out.push({ step: s.name, loot, chance: loot.some(([, v]) => v?.sure) ? 1 : chance });
    }
    return out;
  }
function teamUidsNow() {
    const S = NS.Game.S || {}, arr = (x) => (Array.isArray(x) ? x : []), had = new Set(arr(S.mons).map((m) => m?.uid));
    const road = arr(S.road).filter((u) => had.has(u));
    return road.length ? road : arr(S.team);
  }
function teamIdsNow() {
    const mons = new Map((Array.isArray(NS.Game.S?.mons) ? NS.Game.S.mons : []).map((m) => [m?.uid, m]));
    return teamUidsNow().map((u) => mons.get(u)?.id);
  }
function lootOk(key, v, step, ch) {
    if (typeof v === 'number') return true;
    if (!v || typeof v !== 'object') return false;
    const S = NS.Game.S || {}, adv = ADV() || {}, arr = (x) => (Array.isArray(x) ? x : []);
    const held = (id) => [...arr(S.mons), ...arr(S.pension?.mons).map((x) => x?.mon), ...arr(S.under?.slots).flatMap((x) => arr(x?.mons))].some((m) => m?.id === id && !m.lent);
    const team = teamIdsNow();
    let night = false;
    try { night = NS.DAYTIME.phase().key === 'night'; } catch {}
    const from = adv.questFrom?.[key];
    return (!v.upTo || (+S.items?.[key] || 0) < v.upTo) && (!v.until || !adv.gifts?.[v.until])
      && (!v.owns || v.owns.every(held)) && (!v.badge || arr(adv.badges).includes(v.badge)) && (!v.after || !!S.dex?.[v.after])
      && (!v.skies || v.skies.includes(weatherAt(step, ch))) && (!v.team || v.team.every((id) => team.includes(id)))
      && (!v.day || !night) && (!v.eggs || (from != null && (+S.stats?.hatched || 0) - from >= v.eggs));
  }
function itemRun() {
    const adv = ADV(), nodes = Array.isArray(adv.nodes) ? adv.nodes : [], wants = itemWants(adv.chapter);
    const wanted = (n) => n?.type === 'item' && (!wants.length || wants.some((w) => (w.quest ? n.find?.item === w.quest.item : !n.find && n.name === w.step)));
    let last = -1;
    nodes.forEach((n, i) => { if (wanted(n)) last = i; });
    return { ch: adv.chapter, nodes, cur: Math.max(0, adv.node | 0), last, extra: extraFor(nodes), wants, wanted, missing: wants.length > 0 && last < 0 };
  }
const isDone = (e) => (e.gem ? gemFound(e.gem, !!e.shiny) : e.cx ? cxStage(e.id) === 3 : isRoamer(e.id) ? roamInfo(e.id).caught : !!e.got || (anyEntry(e) ? inDex(e.id) : ownedIn(e.id, e.reg)));
function anyEntry(e) {
    if (!e.any && NS.Game.S?.link && !inDex(e.id)) { e.any = true; store.set('queue', queue); }
    return !!e.any;
  }
const queueGem = (id) => queue.find((e) => e.id === id && e.gem)?.gem || null;
function sideRegions(reg, any = false) {
    const side = (k) => { try { return NS.Game.groupOf(k); } catch { return null; } }, mine = side(reg);
    return [reg, ...(NS.STORY.REGIONS || []).map((r) => r?.key).filter((k) => k && k !== reg && regionOpen(k) && (any || side(k) === mine))];
  }
function huntSpots(id, reg, any = !inDex(id)) {
    return sideRegions(reg, any).flatMap((k) => spotIndex(k).get(id) || []);
  }
const evoLink = (id) => { const l = NS.Game.PREVO?.[id]; return l && Number.isInteger(l.from) && (l.level || l.item) ? l : null; };
const lineBase = (id) => { let b = id; for (let l = evoLink(b), k = 0; l && k < 4; l = evoLink(l.from), k++) b = l.from; return b; };
const lineDepth = (id) => { let k = 0; for (let l = evoLink(id); l && k < 4; l = evoLink(l.from)) k++; return k; };
const isMegaId = (id) => { try { return !!NS.FORMS?.isMega?.(id); } catch { return false; } };
function vivOf(id) {
    try {
      const F = NS.FORMS;
      if (!F?.vivillonPool || F.baseOf(id) !== 666) return null;
      if (NS.Raids?.RAID_FORMS?.[666]?.includes(id)) return { raid: true, away: true };
      const pool = vivPool(), share = vivShares(pool).get(id), local = share != null;
      return { local, away: !local, tier: local ? pool.find(([x]) => x === id)[1] : null, share: local ? share : null };
    } catch { return null; }
  }
const noHunt = (id) => isMegaId(id) || !!vivOf(id)?.away;
function gemSum(r) { return Array.isArray(r) ? Math.max(0, Math.floor(+r[0] || 0)) + Math.max(0, Math.floor(+r[1] || 0)) : 0; }
const pendingQueue = () => queue.filter((e) => !isDone(e));
const qKey = (e) => (e.gem ? `${e.gem}${e.shiny ? '*' : ''}:${e.reg}` : e.cx ? `cx:${e.id}` : e.id + ':' + e.reg);
const entrySpots = (e) => (!regionOpen(e.reg) || e.cx ? [] : e.gem ? stoneSpots(e.gem, e.reg) : isRoamer(e.id) ? roamSpots(e.id) : huntSpots(e.id, e.reg));
const skipUntil = new Map();
const runCost = (upto) => upto + (extraMin + extraMax) / 2 + 1;
const spotRate = (s) => (s?.on ? s.exp / runCost(s.upto) : 0);
const shownRate = (s) => (s?.on ? spotRate(s) : s?.offExp > 0 ? s.offExp / runCost(s.offUpto) : 0);
function pickSpot(spots, others, curCh) {
    const gain = (s) => s.rolls ?? s.exp;
    const scored = spots.map((s) => {
      let upto = s.upto, val = gain(s);
      for (const list of others) {
        const o = list.find((x) => x.ch === s.ch);
        if (o) { upto = Math.max(upto, o.upto); val += gain(o) / 2; }
      }
      const cost = runCost(upto);
      return { s, lead: gain(s) / cost, all: val / cost };
    });
    const top = Math.max(...scored.map((x) => x.lead));
    const fit = scored.filter((x) => x.lead >= top / 2).sort((a, b) => b.all - a.all || a.s.ch - b.s.ch);
    const here = fit.find((x) => x.s.ch === curCh);
    return (here && here.all >= fit[0].all * 0.9 ? here : fit[0]).s;
  }
function queuePlan(stones = false) {
    const entries = pendingQueue().filter((e) => !!e.gem === stones && regionOpen(e.reg));
    const idx = new Map();   // qKey -> spots
    if (!entries.length) return { entries, idx, pick: null };
    for (const e of entries) idx.set(qKey(e), entrySpots(e));
    // The game's auto capture only gates regular encounters; it always throws at a roamer or in a legend zone, and a
    // stone drops whether a ball is thrown or not
    const capOn = ADV().capture?.on !== false;
    const live = (e) => (capOn || isRoamer(e.id) || e.gem ? idx.get(qKey(e)).filter((r) => r.on && !((skipUntil.get(e.id + ':' + r.ch) || 0) > Date.now())) : []);
    let rest = null;
    for (const e of entries) {
      // A ✦ step goes while the game holds it open (cxPick)
      if (e.cx) { const cx = cxPick(e); if (cx) return { entries, idx, pick: cx }; continue; }
      const raid = raidPick(e);
      if (raid) return { entries, idx, pick: raid };
      const { id, reg } = e, spots = live(e);
      const info = !e.gem && zoneInfo(id);
      if (info?.open) return { entries, idx, pick: zonePick(id, reg, info.zone) };
      if (!spots.length) {
        if (isRoamer(id) && roamLanding(id)) return { entries, idx, pick: { id, reg, ch: null, ph: null, zone: null, kind: 'roamLanding' } };
        continue;
      }
      const spot = pickSpot(spots, entries.filter((o) => o !== e).map(live), ADV().chapter);
      const pick = { id, reg, ch: spot.ch, ph: spot.ph || null, zone: null, chance: spot.chance ?? 1, ...(e.gem && { gem: e.gem, ...(e.shiny && { shiny: true }) }) };
      // A spot's stone resting between tries (spotRests) lets the entries after it go first, in a chapter on its side;
      // with none, it is the pick
      if (!(e.gem && spotRests(e.gem)) && (!rest || sameSide(pick.ch, rest.ch))) return { entries, idx, pick };
      rest ||= pick;
    }
    return { entries, idx, pick: rest };
  }
const DROP_SCAN = 20000;
const pityChance = (rate, dry, from, step) => Math.min(1, rate + Math.max(0, dry + 2 - from) * step);
const DROP_PITY = { STEP: 0.005, FROM: { 0.01: 100, 0.015: 75, 0.03: 50 } };
const dropFrom = (rate) => DROP_PITY.FROM[rate] ?? Math.round(1.5 / rate);
const dropOf = (gem) => { if (!gem) return null; try { return (NS.Mega?.DROPS || []).find((d) => [].concat(d.gem).includes(gem) && Array.isArray(d.fam)) || null; } catch { return null; } };
const gemFound = (gem, shiny = false) => { try { return gemSum((shiny ? NS.Game.S.mega?.s : NS.Game.S.mega?.g)?.[gem]) > 0; } catch { return false; } };
const dropsOn = () => { try { return (NS.Mega?.open ? !!NS.Mega.open() : true) && !!NS.Game.regionDone?.('kalos'); } catch { return false; } };
const dropAt = (d, name, reg) => !d.at || d.at.some((a) => a === name || a === `${reg}:${name}` || a === `${reg}:*`);
let lastForms = null;
const hordeSize = () => Math.max(1, +NS.CONFIG?.HORDE?.SIZE || 1);
function hordeChance(id, reg) {
    const H = NS.CONFIG?.HORDE;
    try {
      if (!H || !NS.STORY.regionUnlocked(H.REGION, ADV())) return 0;
      if (H.ONLY?.includes(id)) return 1;
      lastForms ||= new Set(Object.values(NS.EVOLUTIONS || {}).flat().map((e) => +e.to).filter((x) => !NS.EVOLUTIONS[x]));
      return lastForms.has(NS.FORMS?.baseOf?.(id) ?? id) ? 0 : Math.min(1, (+H.CHANCE || 0) * berryMult('horde', reg));
    } catch { return 0; }
  }
const dropTries = (id, reg) => 1 + hordeChance(id, reg) * (hordeSize() - 1);
const indoorStep = (step, ch) => { try { return !!NS.DAYTIME.indoorNode({ ...step, ch, indoor: stepIndoor(step, ch) }); } catch { return false; } };
const dropStep = (d, step, ch, reg) => dropAt(d, step.name, reg) && (!d.when || !!d.inside || !indoorStep(step, ch));
const dropMet = (d, node) => {
    if (!d.when) return true;
    try { const on = previewConditions(node); return on.has(d.when) || (!!d.inside && !on.has('day') && NS.DAYTIME.phase().key === d.when); } catch { return false; }
  };
const dropHere = (d, node, reg, pool) => node?.type === 'wild' && dropAt(d, node.name, reg) && dropMet(d, node) && pool.some((e) => e.on && d.fam.includes(e.id));
let dropCache = { stamp: '', map: new Map() };
const stoneSpots = (gem, reg) => (dropsOn() ? sideRegions(reg).flatMap((k) => [...dropPlaces(gem, k), ...spotPlaces(gem, k)]) : []);
function dropPlaces(gem, reg) {
    const d = dropOf(gem), adv = ADV();
    if (!d) return [];
    let phase = '';
    try { phase = NS.DAYTIME.phase().key; } catch {}
    // A berry starting or ending changes the draw at once, as in sourceIndex
    const boost = (rareBerry(reg)?.key || '') + ':' + berryMult('dex', reg) + ':' + berryMult('horde', reg);
    const stamp = [adv.unlocked | 0, adv.chapter, phase, Math.floor(Date.now() / 60000)].join('|'), key = gem + '|' + reg + '|' + boost;
    if (dropCache.stamp !== stamp) dropCache = { stamp, map: new Map() };
    if (dropCache.map.has(key)) return dropCache.map.get(key);
    const CH = NS.STORY.CHAPTERS, out = [];
    for (let ch = 0; ch <= (adv.unlocked | 0) && ch < CH.length; ch++) {
      if (!CH[ch] || CH[ch].league || regionOfCh(ch) !== reg) continue;
      const steps = (CH[ch].steps || []).filter((s) => s.kind === 'route'), { by } = battlesBy(ch);
      let r = null;
      steps.forEach((step, i) => {
        if (step.wild === 0 || !dropStep(d, step, ch, reg)) return;
        const fam = stepPool(ch, steps, i).filter((e) => d.fam.includes(e.id));
        const live = fam.filter((e) => e.on || Array.isArray(e.any));
        if (!live.length) return;
        r ||= { ch, on: false, exp: 0, rolls: 0, upto: 0, offExp: 0, offRolls: 0, offUpto: 0, when: new Set(), occ: [], at: [] };
        if (!r.at.includes(step.name)) r.at.push(step.name);
        const wild = +step.wild || 0, share = fam.reduce((s, e) => s + (e.on ? +e.pct || 0 : 0), 0), wx = weatherAt(step, ch);
        if (share > 0 && (!d.when || condAt(d.when, null, wx))) {
          r.on = true; r.exp += wild * share; r.upto = Math.max(r.upto, by.get(step) || 0);
          r.rolls += wild * fam.reduce((s, e) => s + (e.on ? (+e.pct || 0) * dropTries(e.id, reg) : 0), 0);
          return;
        }
        const need = [...new Set([...stepNeeds(step), ...(d.when ? [d.when] : [])])];
        // The rare-family berry ruling the family out (held) keeps it off until the berry ends; the rest's conditions count
        const held = live.filter((e) => e.held), rest = live.filter((e) => !e.held);
        const any = rest.some((e) => !e.any?.length) ? [] : [...new Set(rest.flatMap((e) => e.any))];
        for (const k of [...need.filter((k) => !condAt(k, null, wx)), ...(any.some((k) => condAt(k, null, wx)) ? [] : any)]) r.when.add(k);
        r.occ.push({ step, need, any, ...(held.length && !rest.length && { until: held[0].until }) });
        if (held.length) r.held = held[0].held;
        r.offExp += wild * fam.reduce((s, e) => s + (+(e.plain ?? e.pct) || 0), 0);
        r.offRolls += wild * fam.reduce((s, e) => s + (+(e.plain ?? e.pct) || 0) * dropTries(e.id, reg), 0);
        r.offUpto = Math.max(r.offUpto, (by.get(step) || 0) + (stepWhen(step).length ? wild + (+step.trainers || 0) : 0));
      });
      if (r) out.push(r);
    }
    dropCache.map.set(key, out);
    return out;
  }
const leftCache = new Map();
function dropRuns(gem, want = false) {
    const d = dropOf(gem), G = NS.Game;
    if (!d || gemFound(gem, want) || typeof G.fixedRoll !== 'function') return null;
    const tag = d.tag || d.gem, rate = +d.rate || 0, gems = [].concat(d.gem), first = NS.Mega?.SHINY_FIRST ?? 0.1;
    const n0 = Math.max(0, Math.floor(+G.S.mega?.n?.[tag] || 0)), got = gems.map((k) => [gemFound(k), gemFound(k, true)]), nd = G.S.mega?.nd;
    let dry = nd && typeof nd === 'object' && Object.prototype.hasOwnProperty.call(nd, tag) ? +nd[tag] || 0 : got.flat().some(Boolean) ? 0 : n0;
    const key = [gem, want, n0, dry, got.flat().map(Number).join('')].join('|'), from = dropFrom(rate);
    if (leftCache.has(key)) return leftCache.get(key);
    const runs = [];
    let out = null, last = n0 - 1;
    try {
      for (let n = n0; n < n0 + DROP_SCAN && rate > 0; n++) {
        const left = gems.filter((_, i) => !(got[i][0] && got[i][1]));
        if (!left.length) break;
        if (G.fixedRoll('gem:' + tag, n) >= pityChance(rate, dry, from, DROP_PITY.STEP)) { dry++; continue; }
        dry = 0; runs.push(n - last); last = n;
        const k = left[Math.min(left.length - 1, Math.floor(G.fixedRoll('gem:' + tag, n, 1) * left.length))], f = got[gems.indexOf(k)];
        const shiny = f[0] ? true : f[1] ? false : G.fixedRoll('gem:' + tag, n, 2) < first;
        f[shiny ? 1 : 0] = true;
        if (k === gem && shiny === want) { out = runs; break; }
      }
    } catch {}
    if (leftCache.size > 50) leftCache.clear();
    leftCache.set(key, out);
    return out;
  }
function dropHordes(gem) {
    const size = hordeSize();
    if (size < 2) return 0;
    const spots = (NS.STORY.REGIONS || []).flatMap(({ key }) => (key && regionOpen(key) ? dropPlaces(gem, key) : []));
    const top = spots.reduce((a, s) => (!a || shownRate(s) > shownRate(a) ? s : a), null);
    const tries = top?.on ? top.rolls / top.exp : top?.offExp > 0 ? top.offRolls / top.offExp : dropTries(dropOf(gem).fam[0], curRegion());
    return (tries - 1) / (size - 1);
  }
function dropWins(gem, want = false) {
    const runs = dropRuns(gem, want);
    if (!runs) return null;
    const left = runs.reduce((s, n) => s + n, 0), p = dropHordes(gem), size = hordeSize();
    if (!(p > 0) || left === runs.length) return { n: left, about: false };
    const w = [0];
    for (let i = 1, top = Math.max(...runs); i <= top; i++) w.push(1 + (1 - p) * w[i - 1] + p * w[Math.max(0, i - size)]);
    return { n: Math.max(1, Math.round(runs.reduce((s, n) => s + w[n], 0))), about: true };
  }
const BATTLE_NODES = new Set(['wild', 'trainer', 'gym', 'static']);
const spotOf = (gem) => { try { return (NS.Mega?.SPOTS || []).find((p) => p?.gem === gem && typeof p.at === 'string' && p.at.includes(':')) || null; } catch { return null; } };
const spotRegion = (p) => p.at.slice(0, p.at.indexOf(':'));
const spotStep = (p) => p.at.slice(p.at.indexOf(':') + 1);
function spotWaiting(gem) {
    const m = NS.Game.S?.mega, wait = m?.wait && typeof m.wait === 'object' && !Array.isArray(m.wait) ? m.wait : {};
    if (Object.prototype.hasOwnProperty.call(wait, gem)) return !!wait[gem];
    return m?.spot?.key === gem ? !!m.spot.shiny : undefined;
  }
function spotGap(gem) {
    const S = NS.Game.S || {}, b = Math.max(0, Math.floor(+S.stats?.battles || 0)), qb = +S.mega?.qb?.[gem];
    return Number.isFinite(qb) && b >= qb ? Math.max(0, (+NS.Mega?.SPOT_GAP || 0) - (b - qb)) : 0;
  }
const spotFreed = new Map();
const spotIn = (p, ch) => Number.isInteger(ch) && !NS.STORY.CHAPTERS[ch]?.league && regionOfCh(ch) === spotRegion(p)
    && (NS.STORY.CHAPTERS[ch]?.steps || []).some((s) => s.kind === 'route' && s.name === spotStep(p));
function spotRests(gem) {
    const p = spotOf(gem);
    if (!p || spotWaiting(gem) !== undefined) return false;
    if (spotGap(gem) > 0) return true;
    const qb = NS.Game.S?.mega?.qb?.[gem];
    return qb != null && spotFreed.get(gem) !== qb && !spotIn(p, ADV()?.chapter);
  }
const sameSide = (a, b) => { try { return NS.Game.groupOf(regionOfCh(a)) === NS.Game.groupOf(regionOfCh(b)); } catch { return true; } };
function spotTeamOk(p) {
    const base = (id) => { try { return NS.FORMS?.baseOf?.(id) ?? id; } catch { return id; } };
    const have = new Set(teamIdsNow().map(base));
    return (p.team || []).every((id) => have.has(id));
  }
function spotPlaces(gem, reg) {
    const p = spotOf(gem), adv = ADV();
    if (!p || spotRegion(p) !== reg) return [];
    const waits = spotWaiting(gem) !== undefined;
    if (!waits && !spotTeamOk(p)) return [];
    const CH = NS.STORY.CHAPTERS, name = spotStep(p), when = waits ? null : p.when || null, gap = +NS.Mega?.SPOT_GAP || 0, out = [];
    for (let ch = 0; ch <= (adv.unlocked | 0) && ch < CH.length; ch++) {
      if (!CH[ch] || CH[ch].league || regionOfCh(ch) !== reg) continue;
      const step = (CH[ch].steps || []).find((s) => s.kind === 'route' && s.name === name);
      if (!step || (when && indoorStep(step, ch))) continue;
      const wx = weatherAt(step, ch), upto = waits ? battlesBy(ch).by.get(step) || 0 : gap;
      const need = [...new Set([...stepNeeds(step), ...(when ? [when] : [])])], off = need.filter((k) => !condAt(k, null, wx)), on = !off.length;
      out.push({ ch, on, exp: on ? 1 : 0, upto: on ? upto : 0, offExp: 1, offUpto: upto, when: new Set(off), occ: on ? [] : [{ step, need, any: [] }], at: [name] });
    }
    return out;
  }
const RAID_SCAN = 20000;
const MC = () => { try { return NS.MegaChapters || null; } catch { return null; } };
const raidOf = (gem) => { try { return (MC()?.RAIDS || []).find((r) => r.key === gem) || null; } catch { return null; } };
const raidCount = (gem) => { try { return Math.max(0, Math.floor(+NS.Game.S.mega?.r?.[gem] || 0)); } catch { return 0; } };
const raidGives = (gem, shiny) => { const r = raidOf(gem); return !!r && (shiny || !r.shiny); };
const raidStones = (gem) => [false, true].filter((s) => raidGives(gem, s) && !gemFound(gem, s));
function raidChance(r, C, shiny, dry) {
    const base = +(r.gem ?? C.GEM) || 0, P = C.PITY;
    if (r.gem != null || !P) return base;
    const from = +(shiny ? P.SHINY_FROM : P.FROM) || 0, step = +(shiny ? P.SHINY_STEP : P.STEP) || 0;
    return pityChance(base, shiny ? dry.s : dry.n, from, step);
  }
const raidLeftCache = new Map();
function raidLeft(gem, shiny) {
    const r = raidOf(gem), G = NS.Game, C = NS.CONFIG?.MEGA_CHAPTER || {};
    if (!raidGives(gem, shiny) || gemFound(gem, shiny) || typeof G.fixedRoll !== 'function') return null;
    const sr = +C.SHINY || 0, n0 = raidCount(gem), rec = G.S.mega?.dry?.[gem], found = { n: gemFound(gem, false), s: gemFound(gem, true) };
    const dry = rec && typeof rec === 'object' ? { n: +rec.n || 0, s: +rec.s || 0 } : { n: n0, s: Math.floor(n0 * sr) };
    const key = `${gem}|${shiny}|${n0}|${dry.n}|${dry.s}|${found.n}`;
    if (raidLeftCache.has(key)) return raidLeftCache.get(key);
    let out = null;
    try {
      for (let n = n0; n < n0 + RAID_SCAN; n++) {
        const boss = !!r.shiny || found.n || G.fixedRoll('mraid:' + gem, n, 0) < sr, c = boss ? 's' : 'n';
        if (found[c]) continue;
        if (!(G.fixedRoll('mraid:' + gem, n, 1) < raidChance(r, C, boss, dry))) { dry[c]++; continue; }
        if (boss === shiny) { out = n - n0 + 1; break; }
        found[c] = true;
      }
    } catch {}
    if (raidLeftCache.size > 50) raidLeftCache.clear();
    raidLeftCache.set(key, out);
    return out;
  }
function raidOnAt(r, node, slot) {
    const W = NS.WEATHER, ev = +NS.CONFIG?.MEGA_CHAPTER?.EVENT || 0;
    let k = 0;
    while (k < 16 && W.chance('mraid:' + r.key, slot - k) < ev) k++;
    return k % 2 === 1 || ((r.when === 'rain' || r.when === 'snow') && W.roll(node, slot) === r.when);
  }
function raidBuff(S) {
    const b = S.buffs?.roam;
    return !S.link?.stash?.buffs && b?.side === 'from' && S.link?.side === 'to' ? null : b;
  }
function raidBoosted(slot) {
    const C = NS.CONFIG, b = raidBuff(NS.Game.S), ms = C.WEATHER.SLOT_MS, from = slot * ms;
    if (!b) return false;
    return [[b.at ?? b.until - C.BUFF_STACK * C.BUFF_MIN * 60000, b.until], b.was].some((x) => x && x[0] < from + ms && x[1] > from);
  }
const raidIn = (r, node, slot) => raidOnAt(r, node, slot) || (raidOnAt(r, node, slot - 1) && raidBoosted(slot - 1));
function raidSlot(r, node, slot) {
    if (!raidIn(r, node, slot)) return null;
    let ep = slot;
    while (slot - ep < 12 && raidIn(r, node, ep - 1)) ep--;
    return ep;
  }
let raidTimeCache = { stamp: '', map: new Map() };
function raidTimes(gem) {
    const r = raidOf(gem), M = MC(), adv = ADV();
    if (!r || !M || typeof NS.WEATHER?.chance !== 'function' || !dropsOn() || (r.shiny && gemFound(gem, true))) return [];
    const ms = Math.max(60000, +NS.CONFIG?.WEATHER?.SLOT_MS || HOUR), now = gameNow(), s0 = Math.floor(now / ms), stamp = `${s0}|${adv.unlocked | 0}|${JSON.stringify([NS.DAYTIME.phase().key, raidBuff(NS.Game.S), NS.Game.S.link?.side])}`;
    if (raidTimeCache.stamp !== stamp) raidTimeCache = { stamp, map: new Map() };
    if (raidTimeCache.map.has(gem)) return raidTimeCache.map.get(gem);
    const out = [];
    try {
      const ch = M.chapterOf(gem), node = M.node(gem);
      if (Number.isInteger(ch) && ch >= 0 && ch <= (adv.unlocked ?? -1) && node) {
        const wx = r.when ? stepForecast(ch, node) : null;
        for (let i = 0; i < 24; i++) {
          const at = (s0 + i) * ms, ep = raidSlot(r, node, s0 + i), last = out.at(-1);
          if (ep == null || (r.when && weatherIn(wx, Math.max(now, at)) !== r.when)) continue;
          if (last?.until === at) last.until = at + ms; else out.push({ at: Math.max(now, at), until: at + ms, now: i === 0, ep });
        }
      }
    } catch {}
    raidTimeCache.map.set(gem, out);
    return out;
  }
const raidUp = (gem) => (raidTimes(gem)[0]?.now ? raidTimes(gem)[0] : null);
const raidSkip = new Map();
const raidSkipped = (gem) => { const s = raidSkip.get(gem), up = s && raidUp(gem); return up && s.ep === up.ep ? s : null; };
function raidState(gem) {
    let ch = null;
    try { ch = MC().chapterOf(gem); } catch {}
    const r = raidOf(gem), first = raidTimes(gem)[0];
    if (!dropsOn()) return { k: 'off', ch };
    if (r?.shiny && gemFound(gem, true)) return { k: 'gone', ch };
    if (Number.isInteger(ch) && ch > (ADV()?.unlocked ?? -1)) return { k: 'locked', ch };
    if (!first) return { k: 'none', ch };
    return first.now ? { k: 'now', ch, until: first.until } : { k: 'next', ch, at: first.at };
  }
function raidPick(e) {
    const up = e.gem && raidLeft(e.gem, !!e.shiny) != null ? raidUp(e.gem) : null;
    if (!up || raidSkipped(e.gem)) return null;
    let zone = null, ch = null;
    try { zone = MC().zoneId(e.gem); ch = MC().chapterOf(e.gem); } catch {}
    return Number.isInteger(zone) && Number.isInteger(ch) && ch >= 0 ? { id: e.id, reg: e.reg, ch, kind: 'raid', ph: null, zone, gem: e.gem, ...(e.shiny && { shiny: true }), raid: e.gem, ep: up.ep } : null;
  }
const ROAM = () => { try { return NS.CONFIG?.ROAMING || null; } catch { return null; } };
const gameNow = () => { try { return NS.Game.time(); } catch { return Date.now(); } };
function roamInfo(id) {
    const g = ROAM()?.GROUPS?.find((x) => x.ids?.includes(id)) || null;
    const S = NS.Game.S, R = S.roam || {};
    const unlocked = !!g && (typeof g.unlock === 'string' ? !!S.adv?.badges?.includes(g.unlock) : !!S.dex?.[g.unlock]);
    return { id, regions: g?.regions || [], unlocked, caught: !!R.caught?.includes(id), at: R.at?.[id] || null };
  }
const roamFree = (id) => { const r = roamInfo(id); return r.unlocked && !r.caught; };
const roamList = () => (ROAM()?.GROUPS || []).flatMap((g) => g.ids.map(roamInfo)).filter((r) => r.unlocked);
function roamChapter(id) {
    const r = roamInfo(id), ch = r.at?.ch;
    return r.unlocked && !r.caught && r.at && r.at.until > gameNow() && Number.isInteger(ch) && ch >= 0 &&
      ch <= (ADV().unlocked | 0) && regionOpen(regionOfCh(ch)) ? ch : null;
  }
const isRoamer = (id) => !!ROAM()?.GROUPS?.some((g) => g.ids?.includes(id));
function roamSpots(id) {
    if (!roamFree(id)) return [];
    const adv = ADV(), cur = adv.node | 0, nodes = Array.isArray(adv.nodes) ? adv.nodes : [], out = [];
    const spot = (ch, upto) => ({ ch, on: true, exp: 1, upto, when: new Set(), occ: [] });
    const at = nodes.findIndex((n, i) => i >= cur && n?.type === 'wild' && n.roamer === id);
    if (at >= 0) out.push(spot(adv.chapter, nodes.slice(cur, at + 1).filter((n) => n?.type === 'wild' || n?.type === 'trainer').length));
    const ch = roamChapter(id);
    if (ch != null && !out.some((s) => s.ch === ch)) out.push(spot(ch, battlesBy(ch).total));
    return out;
  }
function roamLanding(id) {
    const r = roamInfo(id), now = gameNow();
    return r.unlocked && !r.caught && r.regions.some(regionOpen) && !!r.at && r.at.until <= now && now - r.at.until < 120000;
  }
const LZ = () => { try { return NS.LegendZones || null; } catch { return null; } };
const zoneFor = (id) => { try { const z = LZ()?.zoneOf(id); return z && !z.wb && !z.mega && !z.mch ? z : null; } catch { return null; } };
const zoneRead = (fn) => { const S = NS.Game.S; return NS.Game.sandbox({ ...S, adv: S.adv && { ...S.adv, questFrom: { ...S.adv.questFrom } } }, fn); };
function zoneFoe(z) {
    if (z.boss != null) return z.boss;
    if (!z.forms) return z.id;
    const S = NS.Game.S, left = z.forms.filter((f) => !S.dex?.[f]);
    if (S.aurora?.week === NS.Tower.weekKey()) return S.aurora.id;
    if (!left.length) return z.id;
    return left.includes(z.forms[0]) ? z.forms[0] : left.length === 1 ? left[0] : null;
  }
const zoneLost = new Set();
const zoneSkip = new Map();
const zoneSkipped = (zid) => { const s = zoneSkip.get(zid); return s && s.until > gameNow() ? s : null; };
const teamBack = (key) => (NS.Game.S.teamAway?.[key] || []).some(([u]) => NS.Game.getMon(u));
function ownTeam(key) {
    const G = NS.Game, S = G.S, team = S.eventTeams?.[key] || [];
    if (!teamBack(key)) return team;
    return G.sandbox({ ...S, eventTeams: { ...S.eventTeams, [key]: [...team] }, teamAway: { ...S.teamAway, [key]: [...S.teamAway[key]] } }, () => [...G.eventTeam(key)]);
  }
function zoneDrops(z) {
    const G = NS.Game, team = G.S.eventTeams?.[`zone:${z.id}`];
    if (!Array.isArray(team)) return [];
    const out = team.filter((u) => { const m = G.getMon(u); try { return !m || G.can(m, 'zone', z.id) != null; } catch { return false; } });
    if (!out.length) return out;
    const all = heldMons();
    return out.map((u) => all.find(({ m }) => m.uid === u)?.m || { uid: u });
  }
const zoneBare = (z, drops) => { const key = `zone:${z.id}`, team = NS.Game.S.eventTeams?.[key]; return (!Array.isArray(team) || team.length <= drops.length) && !teamBack(key); };
function zoneInfo(id) {
    const z = zoneFor(id);
    if (!z) return null;
    let state = 'locked', foe = null;
    try { state = zoneRead(() => LZ().state(z)); foe = zoneFoe(z); } catch {}
    const lost = zoneLost.has(id), spent = !!z.forms && !!NS.Game.S.dex?.[id], drops = zoneDrops(z), bare = zoneBare(z, drops), aside = drops.length || bare ? zoneSkipped(z.id) : null;
    const itsWeek = foe === id || (foe == null && !!z.forms?.includes(id));
    return { zone: z, state, foe, itsWeek, lost, spent, drops, bare, aside, open: state === 'open' && itsWeek && regionOpen(z.region) && !lost && !spent && !aside };
  }
function cxStage(id) { try { return +LZ()?.chromaStage(id) || 0; } catch { return 0; } }
function cxOpen(id) { try { const z = LZ().get(id); return !!z && (z.chromaOf != null ? cxStage(id) === 2 : !!zoneRead(() => LZ().eliteOpen(z))); } catch { return false; } }
const cxSkip = new Map();
const cxSkipped = (id) => { const s = cxSkip.get(id); return s && s.until > gameNow() ? s : null; };
function zonePick(id, reg, z) {
    const ch = [z.ch, z.chapter].find(x => Number.isInteger(x) && x >= 0);
    return { id, reg: z.region || reg, ch: ch ?? null, ph: null, zone: z.id, kind: 'zone' };
  }
function cxPick(e) {
    return cxStage(e.id) === 2 && !cxSkipped(e.id) && cxOpen(e.id) ? { ...zonePick(e.id, e.reg, LZ().get(e.id)), cx: 2 } : null;
  }
const HOUR = 3600e3;
const AHEAD = 24 * HOUR;
const isSeason = (k) => (NS.DAYTIME?.SEASONS || []).some((s) => s.key === k);
function phaseAt(t) {
    const D = NS.DAYTIME;
    if (t == null) { const k = D.phase().key; return k === 'night' ? 2 : k === 'morning' ? 0 : 1; }
    if (D.forced) return D.PHASES.findIndex((p) => p.key === D.forced);
    const adv = ADV();
    if (NS.STORY.CHAPTERS[adv.chapter]?.day && !(adv.unlocked > adv.chapter)) return 1;
    return D.indexAt(new Date(t));
  }
function condAt(key, t = null, weather = null) {
    try {
      if (key === 'morning' || key === 'day' || key === 'night') { const i = phaseAt(t); return key === 'night' ? i === 2 : key === 'day' ? i !== 2 : i === 0; }
      if (key === 'tide-low' || key === 'tide-high') return NS.STORY.lowTide(t ?? undefined) === (key === 'tide-low');
      if (isSeason(key)) return NS.DAYTIME.season(t ?? undefined)?.key === key;
      return weather != null && weather === key;
    } catch { return false; }
  }
let wxCache = { stamp: '', map: new Map() };
function stepForecast(ch, step) {
    const S = NS.Game.S, stamp = JSON.stringify([Math.floor(gameNow() / HOUR), NS.DAYTIME.phase().key, raidBuff(S), S.link?.side]);
    if (wxCache.stamp !== stamp) wxCache = { stamp, map: new Map() };
    const key = ch + '|' + step.kind + '|' + step.name;   // a fixed encounter can share its route's name, not its climate
    if (!wxCache.map.has(key)) {
      let list = null;
      try { list = NS.WEATHER.hours({ ch, name: step.name, bg: step.bg, climate: step.climate, indoor: stepIndoor(step, ch), areas: step.areas }, 24); } catch {}
      wxCache.map.set(key, Array.isArray(list) ? list : null);
    }
    return wxCache.map.get(key);
  }
const weatherIn = (list, t) => { let key = null; for (const h of list || []) { if (!(h.at <= t)) break; key = h.key; } return key; };
function changeTimes(now) {
    const end = now + AHEAD, out = new Set();
    const add = (t) => { if (t > now && t <= end) out.add(t); };
    const slot = Math.max(60000, +NS.CONFIG?.WEATHER?.SLOT_MS || HOUR), tide = Math.max(60000, +NS.STORY?.TIDE_MS || 3 * HOUR);
    for (let t = (Math.floor(now / slot) + 1) * slot; t <= end; t += slot) add(t);
    for (let t = (Math.floor(now / tide) + 1) * tide; t <= end; t += tide) add(t);
    const d = new Date(now);
    for (let day = 0; day <= 1; day++) for (const p of NS.DAYTIME?.PHASES || []) add(new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, p.from).getTime());
    try { add(NS.DAYTIME.seasonUntil(now)); } catch {}
    return [...out].sort((a, b) => a - b);
  }
async function simWait(job) {
    if (!simHeld()) return;
    const at = Date.now();
    job.waits = true;
    while (simHeld() && !job.stop) await new Promise((resolve) => setTimeout(resolve, 500));
    job.waits = false;
    job.held = (job.held || 0) + Date.now() - at;
  }
const wildNext = () => { const S = NS.Game.S; return Number.isFinite(S.wildN) ? S.wildN : Math.max(0, Math.floor(+S.stats?.battles || 0)); };
function liveShiny(b) {
    if (b?.kind !== 'wild' || !Number.isInteger(b.wk) || !Array.isArray(b.enemies)) return null;
    return b.horde ? b.enemies.find((e) => e?.shiny && e.hp > 0) || null : b.enemies[0]?.shiny ? b.enemies[0] : null;
  }
function wildAfterMove() {
    const b = ADV()?.battle, n = wildNext();
    return b?.kind === 'wild' && Number.isInteger(b.wk) && n === b.wk + 1 ? b.wk : n;
  }
let shinyPass = null;
function withShiny(read) {
    if (shinyPass) return read();
    shinyPass = { rates: new Map(), routes: new Map(), options: new Map(), draws: new Map(), owned: new Map() };
    try { return read(); } finally { shinyPass = null; }
  }
function shinyBase(reg) {
    if (shinyPass?.rates.has(reg)) return shinyPass.rates.get(reg);
    try {
      const rate = Math.min(1, Math.max(0, +NS.Game.shinyRate(reg) || 0));
      shinyPass?.rates.set(reg, rate);
      return rate;
    } catch (err) { fault('shinyRate', err); return 0; }
  }
const shinyRate = (reg) => Math.min(1, shinyBase(reg) * berryMult('shiny', reg));
// 预估新吃的树果按当前侧判断，已有增益的来源侧由 buffOn 核验。
const berryFits = (reg) => {
    try {
      const G = NS.Game, L = G.S.link;
      if (L?.stash?.buffs) return !onOtherSide(G, reg);
      return !(L?.side === 'from' && G.homeKey(reg ?? curRegion()) === G.homeKey(L.to));
    } catch { return true; }
  };
const shinyAt = (n, reg, mult = 1) => NS.Game.fixedRoll('wild', n) < Math.min(1, shinyBase(reg) * Math.max(berryMult('shiny', reg), mult > 1 && berryFits(reg) ? mult : 1));
const shinyBare = (n, reg, mult = 1) => NS.Game.fixedRoll('wild', n) < Math.min(1, shinyBase(reg) * (mult > 1 && berryFits(reg) ? mult : 1));
function shinyOwned(id) {
    if (shinyPass?.owned.has(id)) return shinyPass.owned.get(id);
    try {
      const owned = NS.Game.dexState(id, true) === 'caught';
      shinyPass?.owned.set(id, owned);
      return owned;
    } catch (err) { fault('shinyOwned', err); return false; }
  }
const berryKey = (family) => { try { return NS.Game.S.buffs[family].key; } catch { return null; } };
const topBerry = (family) => Object.entries(NS.CONFIG?.BUFF_BERRIES || {})
    .filter(([, b]) => b?.family === family && +b.mult > 1).sort((a, b) => b[1].mult - a[1].mult)[0] || null;
const captureBerries = () => Object.entries(NS.CONFIG?.BUFF_BERRIES || {})
    .filter(([, b]) => b?.family === 'capture' && +b.mult > 1).sort((a, b) => a[1].mult - b[1].mult);
const SHINY_SCAN = 200000;
let shinyScans = { who: null, map: new Map() };
function nextShiny(from, rate) {
    if (!(rate > 0) || !Number.isInteger(from)) return null;
    const who = trainerKey();
    if (shinyScans.who !== who) shinyScans = { who, map: new Map() };
    const known = shinyScans.map.get(rate);
    if (known && known.from <= from && (known.n == null ? known.from === from : from <= known.n)) return known.n;
    let n = null;
    for (let k = from; k < from + SHINY_SCAN; k++) if (NS.Game.fixedRoll('wild', k) < rate) { n = k; break; }
    shinyScans.map.set(rate, { from, n });
    return n;
  }
const catchNeed = (n) => { let m = 0; for (let s = 0; s < 4; s++) m = Math.max(m, NS.Game.fixedRoll('wildcatch', n, s)); return m ** 4; };
function catchChance(id, mult) {
    const C = NS.CONFIG, mon = NS.Game.DEX?.[id];
    if (!mon) return 0;
    const base = mon.legendary || mon.mythical ? C.LEGENDARY_CAPTURE_RATE / 255 : (+mon.captureRate || 0) * C.CAPTURE_BONUS / 255;
    return Math.min(C.CAPTURE_MAX * mult, base * mult) || 0;
  }
const paceLog = [];
function pacePerHour() {
    const a = paceLog[0], b = paceLog.at(-1);
    return a && b.t - a.t >= 10 * 60000 && b.n - a.n >= 10 ? (b.n - a.n) / (b.t - a.t) * HOUR : 0;
  }
const SHINY_LIST = 6;
const shinyRuns = new Map();
function shinyAhead(w, base, wide, floor = base) {
    if (!(floor > 0) || !Number.isInteger(w)) return [];
    const key = `${trainerKey()}|${wide}|${floor}`;
    let run = shinyRuns.get(key);
    if (!run || w < run.from) {
      if (shinyRuns.size >= 8) shinyRuns.clear();
      run = { from: w, end: w, hits: [] };
      shinyRuns.set(key, run);
    }
    run.from = w;
    run.hits = run.hits.filter((h) => h.n >= w);
    let low = run.hits.filter((h) => h.roll < floor).length;
    for (let k = Math.max(run.end, w); low < SHINY_LIST && k < w + SHINY_SCAN; k++) {
      const roll = NS.Game.fixedRoll('wild', k);
      if (roll < wide) { run.hits.push({ n: k, roll }); if (roll < floor) low++; }
      run.end = k + 1;
    }
    let seen = 0;
    return run.hits.filter((h) => seen < SHINY_LIST && (h.roll >= floor || ++seen)).map((h) => ({ n: h.n, plain: h.roll < base }));
  }
const openRegions = () => (NS.STORY.REGIONS || []).map((r) => r.key).filter((reg) => reg && regionOpen(reg));
function shinyElsewhere(n, mult = 1) {
    if (shinyAt(n, curRegion(), mult)) return null;
    const regs = openRegions().filter((reg) => shinyAt(n, reg, mult));
    return regs.length ? regs : null;
  }
function shinyForecast() {
    if (!shinyPass) return withShiny(shinyForecast);
    if (shinyPass.forecast) return shinyPass.forecast;
    const adv = ADV(), reg = curRegion(), w = wildNext(), base = shinyBase(reg), mult = berryMult('shiny', reg), b = adv.battle;
    const sh = special(adv) ? null : liveShiny(b), live = sh ? { n: b.wk, id: sh.id } : null;
    const top = topBerry('shiny'), tm = top ? +top[1].mult || 1 : 1, regs = openRegions();
    const floor = Math.min(base, ...regs.map(shinyBase).filter((r) => r > 0));
    const any = Math.max(0, ...regs.map(shinyRate)), wide = Math.min(1, base * Math.max(mult, tm));
    const anyWide = Math.max(any, ...regs.map((r) => Math.min(1, shinyBase(r) * Math.max(berryMult('shiny', r), berryFits(r) ? tm : 1))));
    const away = (h) => {
      const now = shinyElsewhere(h.n), berry = !now && !shinyAt(h.n, reg, tm) && shinyElsewhere(h.n, tm);
      return now ? { n: h.n, plain: true, away: now } : berry ? { n: h.n, plain: false, away: berry } : null;
    };
    return shinyPass.forecast = {
      w, base, live, top, now: nextShiny(w, Math.min(1, base * mult)), active: mult > 1 ? berryKey('shiny') : null, left: berryLeft('shiny', reg),
      ahead: shinyAhead(w, base, wide, floor),
      away: any > shinyRate(reg) || anyWide > wide ? shinyAhead(w, base, anyWide, floor).map(away).filter(Boolean) : [],
    };
  }
function shinyList(f) {
    const list = new Map(f.ahead.map((h) => [h.n, h]));
    for (const h of f.away) if (!f.ahead.length || h.n < f.ahead.at(-1).n) list.set(h.n, { ...list.get(h.n), ...(list.has(h.n) ? { away: h.away } : h) });
    return [...list.values()].sort((a, b) => a.n - b.n);
  }
const BERRY_BLIND = 5;
const BERRY_LEAD = 5;
const BERRY_NEAR = 3;
const eatSpan = (pace) => (pace ? Math.min(Math.floor(pace * (+NS.CONFIG?.BUFF_MIN || 60) / 60 * 0.9), Math.max(BERRY_NEAR, Math.ceil(pace * BERRY_LEAD / 60))) : BERRY_BLIND);
function berryWhen(h, f, pace) {
    const k = h.n - f.w, span = eatSpan(pace);
    const covered = [curRegion(), ...(h.away || [])].some((reg) => shinyAt(h.n, reg)) && (!pace || f.left >= k / pace * HOUR);
    return { n: h.n, covered, now: !covered && k <= span, at: h.n - span };
  }
const berryFor = (n) => berryAuto || (shinyAuto && choiceFor(n) != null);
const berryAims = (f) => (f.top ? [...f.ahead, ...(shinyAuto ? f.away : [])].filter((x) => !x.plain && berryFor(x.n)).sort((a, b) => a.n - b.n) : []);
function berryCatches(n, mult) {
    const draws = landDraw(n);
    return [[], ...(draws.length ? [draws] : [])].some((d) => shinyOptions(n, mult, d).some((o) => o.reach && (o.ok || (o.berry && !o.lack))));
  }
const berryMiss = (h, f, pace = pacePerHour()) => berryWhen(h, f, pace).now && !berryCatches(h.n, +f.top[1].mult || 1);
function landNext() {
    const f = shinyForecast(), reg = curRegion(), away = f.away.find((x) => x.plain)?.n ?? null;
    const now = f.now == null || (away != null && away < f.now) ? away : f.now;
    const h = berryAims(f).find((x) => !shinyAt(x.n, reg) && !berryMiss(x, f));
    let have = 0;
    if (h) { try { have = +NS.Game.itemCount(f.top[0]) || 0; } catch {} }
    if (h && have > 0 && (now == null || h.n < now)) return { n: h.n, mult: +f.top[1].mult || 1, berry: f.top[0] };
    return now == null ? null : { n: now, mult: 1, berry: null };
  }
function shinyStep(adv = ADV()) {
    try {
      if (!adv || special(adv)) return null;
      const b = adv.battle;
      if (liveShiny(b)) return { i: adv.node | 0, n: b.wk };
      const next = landNext();
      if (!next) return null;
      if (!shinyAt(next.n, regionOfCh(adv.chapter), next.mult)) return { i: -1, n: next.n, away: shinyElsewhere(next.n, next.mult) || [] };
      return numberedAhead(adv).find((x) => x.n === next.n) || { i: -1, n: next.n };
    } catch { return null; }
  }
const LAND_AHEAD = 40;
const LAND_TRIES = 10;
const LAND_MARGIN = 0.05;
let landRun = { n: -1, moves: 0 };
const choiceAt = (n) => shinyChoices.find((c) => c.n === n && c.who === trainerKey()) || null;
const choiceFor = (n) => choiceAt(n)?.id || null;
let pickOff = -1;
const landIds = (n) => { const id = n === pickOff ? null : choiceFor(n); return id ? new Set([id]) : shinyPicks; };
const veiledOn = (node, id) => { try { return !!node?.veil?.some((k) => NS.Game.DEX[id].types.includes(k)) || !!node?.veilIds?.includes(id); } catch { return false; } };
function captureAt(n, reg, at = null) {
    const m = berryMult('capture', reg);
    if (!(m > 1)) return m;
    const left = berryLeft('capture', reg);
    if (at != null) return left <= at - gameNow() ? 1 : m;
    const pace = pacePerHour();
    return pace && left < (n - wildNext()) / pace * HOUR ? 1 : m;
  }
const DRAW_FAMILIES = ['rare', 'dex'];
const drawsOf = (list) => [...new Set((Array.isArray(list) ? list : []).filter((k) => keyLike(k) && Object.hasOwn(NS?.CONFIG?.BUFF_BERRIES || {}, k) && DRAW_FAMILIES.includes(NS.CONFIG.BUFF_BERRIES[k]?.family)))];
function drawBoosts(n, reg, draws = [], after = 0) {
    const pace = pacePerHour(), wait = Math.max(after, pace ? Math.max(0, n - wildNext()) / pace * HOUR : 0);
    const lasts = (f) => berryLeft(f, reg) > wait;
    const out = { rare: lasts('rare') ? rareBerry(reg).key : null, dex: lasts('dex') ? berryMult('dex', reg) : 1 };
    for (const key of draws) {
      const b = NS.CONFIG?.BUFF_BERRIES?.[key];
      if (!b) continue;
      if (b.family === 'rare') out.rare = key;
      else if (b.family === 'dex') out.dex = Math.max(out.dex, +b.mult || 1);
    }
    return out;
  }
const drawHas = (meets, key) => { const b = NS.CONFIG?.BUFF_BERRIES?.[key]; return !b || (b.family === 'rare' ? meets.rare === key : meets[b.family] >= (+b.mult || 1)); };
const heldCount = (key, reg = null) => {
    try { const G = NS.Game, n = reg == null ? G.itemCount(key) : G.withWallet(G.groupOf(reg), () => G.itemCount(key)); return Math.max(0, +n || 0); } catch { return 0; }
  };
const heldAny = (key) => { const L = NS.Game.S?.link; return L ? heldCount(key, L.from) + heldCount(key, L.to) : heldCount(key); };
function drawWorlds(n) {
    const meets = drawBoosts(n, curRegion()), B = NS.CONFIG?.BUFF_BERRIES || {};
    const rare = Object.keys(B).filter((k) => B[k]?.family === 'rare' && heldAny(k) > 0 && !drawHas(meets, k));
    const top = topBerry('dex'), dex = top && heldAny(top[0]) > 0 && !drawHas(meets, top[0]) ? top[0] : null;
    return [[], ...rare.map((k) => [k]), ...(dex ? [[dex], ...rare.map((k) => [k, dex])] : [])];
  }
const landDraw = (n) => (shinyAuto && n !== pickOff ? drawsOf(choiceAt(n)?.draws).filter((k) => heldAny(k) > 0) : []);
const landEats = (reg) => { try { return shinyAuto && captureBerries().some(([k]) => heldCount(k, reg) > 0); } catch { return false; } };
function catchOdds(id, n, reg, eat = landEats(reg), at = null) {
    const need = catchNeed(n), ok = catchChance(id, captureAt(n, reg, at)) > need;
    if (ok) return { ok, berry: null, eat: false };
    const fit = captureBerries().filter(([, b]) => catchChance(id, +b.mult) > need), held = fit.find(([k]) => heldCount(k, reg) > 0);
    const berry = held || fit[0];
    return berry ? { ok, berry: berry[0], eat: !!(eat && held), ...(!held && { lack: true }) } : { ok, berry: null, eat: false };
  }
const bagKey = () => {
    try {
      const L = NS.Game.S.link, keys = [...captureBerries().map(([k]) => k), ...drawsOf(Object.keys(NS.CONFIG?.BUFF_BERRIES || {}))];
      return `${shinyAuto ? 1 : 0}:${(L ? [L.from, L.to] : [null]).map((r) => keys.filter((k) => heldCount(k, r) > 0).join(',')).join('/')}`;
    } catch { return ''; }
  };
const routeWorld = () => {
    const S = NS.Game.S, adv = ADV();
    return JSON.stringify([trainerKey(), adv.unlocked, NS.DAYTIME?.forced, NS.WEATHER?.forced, adv.gifts, NS.MegaChapters?.open?.(), S.mega?.s, S.roam?.at, S.roam?.caught, raidBuff(S), S.link?.side]);
  };
let routeTables = null;
function shinyTables() {
    if (shinyPass?.tables) return shinyPass.tables;
    const now = gameNow(), D = NS.DAYTIME;
    const key = [D?.phase?.().key, D?.season?.().key, NS.Underground?.dayKey?.(now), Math.floor(now / (NS.CONFIG?.WEATHER?.SLOT_MS || HOUR)), NS.STORY.lowTide?.(now), routeWorld()].join('|');
    if (routeTables?.key !== key) routeTables = { key, steps: new Map() };
    if (shinyPass) shinyPass.tables = routeTables;
    return routeTables;
  }
function shinyDrawKey(dex) {
    const k = dex ? 'dexKey' : 'zoneKey';
    if (shinyPass?.[k] != null) return shinyPass[k];
    const zone = NS.FORMS?.vivillonZone ? vivNext(() => NS.FORMS.vivillonZone()) : '';
    const key = dex ? JSON.stringify([zone, Object.entries(NS.Game.S.dex || {}).map(([id, e]) => [id, e?.regs])]) : String(zone);
    if (shinyPass) shinyPass[k] = key;
    return key;
  }
function routeDraw(ch, at, n, bm) {
    const steps = shinyTables().steps, key = `${ch}:${at.i}`;
    let table = steps.get(key);
    if (!table) steps.set(key, table = { node: routeNode(ch, at), draws: new Map() });
    const bk = `${bm.rare}:${bm.dex}`, state = shinyDrawKey(bm.dex > 1);
    let draws = table.draws.get(bk);
    if (draws?.state !== state) table.draws.set(bk, draws = { state, map: new Map() });
    if (!draws.map.has(n)) {
      const r = previewWild(table.node, ch, n, bm, true, table);
      if (draws.map.size >= SHINY_LIST * 2) draws.map.delete(draws.map.keys().next().value);
      draws.map.set(n, r.entries);
    }
    return { node: table.node, entries: draws.map.get(n) };
  }
function landEntries(node, ch, n, draws, at = null) {
    const reg = regionOfCh(ch), k = `${n}|${reg}|${draws.join()}`;
    let state = shinyPass?.draws.get(k);
    if (!state) {
      state = { bm: drawBoosts(n, reg, draws.filter((key) => heldCount(key, reg) > 0)), eat: landEats(reg), odds: new Map(), run: null };
      shinyPass?.draws.set(k, state);
    }
    let entries;
    try {
      if (at) ({ node, entries } = routeDraw(ch, at, n, state.bm));
      else {
        if (state.run?.node !== node) state.run = { node, entries: previewWild(node, ch, n, state.bm, true).entries };   // this run's step n falls on
        entries = state.run.entries;
      }
    } catch (err) { fault('landEntries', err); return []; }
    return entries.map((e) => {
      if (veiledOn(node, e.id)) return { ...e, ok: false, berry: null, eat: false, veiled: true };
      if (!state.odds.has(e.id)) state.odds.set(e.id, catchOdds(e.id, n, reg, state.eat));
      return { ...e, ...state.odds.get(e.id) };
    });
  }
function landOdds(node, ch, n, draws = [], at = null) {
    const entries = landEntries(node, ch, n, draws, at), ids = landIds(n);
    const hits = entries.filter((e) => ids.has(e.id) && !e.veiled);
    return { p: hits.reduce((s, e) => s + (e.ok || e.eat ? e.p : 0), 0), hits, entries };
  }
function freshWilds(ch, t = null) {
    const c = NS.STORY.CHAPTERS[ch], out = [];
    if (!c || c.league) return out;
    const routes = (c.steps || []).filter((s) => s.kind === 'route');
    routes.forEach((step, i) => { if (!stepWhen(step, t).length) for (let k = 0; k < (+step.wild || 0); k++) out.push({ step, i, len: routes.length }); });
    return out;
  }
function routeNode(ch, { step, i, len }) {
    const node = { name: step.name, bg: step.bg, fallback: step.fallback, scene: step.scene, indoor: stepIndoor(step, ch), climate: step.climate, habitat: step.habitat, loot: step.loot, ch };
    if (step.tides || step.tide) node.tides = true;
    const lv = step.lv || NS.STORY.routeBand(ch, i, len);
    if (lv) node.lv = lv;
    if (step.species) node.species = step.species;
    if (step.veil && !ADV().gifts?.[step.veil.after]) { node.veil = step.veil.types || []; node.veilIds = step.veil.ids; }
    return { ...node, type: 'wild', areas: step.areas };
  }
function landChapters(ids = shinyPicks) {
    const out = new Set(), roamAt = new Set(roamList().filter((r) => !r.caught).map((r) => roamChapter(r.id))), CH = NS.STORY.CHAPTERS;
    if (!ids) return [...CH.keys()].filter((ch) => ch <= (ADV().unlocked | 0) && !CH[ch].league && !roamAt.has(ch) && regionOpen(regionOfCh(ch)));
    for (const { key } of NS.STORY.REGIONS || []) {
      if (!key || !regionOpen(key)) continue;
      const idx = spotIndex(key);
      for (const id of ids) {
        for (const s of idx.get(id) || []) if ((s.on || s.held) && !s.st && !s.ph && !roamAt.has(s.ch) && !CH[s.ch]?.league) out.add(s.ch);
      }
    }
    return [...out].sort((a, b) => a - b);
  }
const goalP = (o, goal) => o.hits.reduce((s, e) => s + ((e.ok || e.eat) && goal.has(e.id) ? e.p : 0), 0);
function landGoal(opts, picks, left) {
    const ids = [...picks];
    for (let k = 1; k < ids.length; k++) {
      const goal = new Set(ids.slice(0, k)), p = Math.max(0, ...opts.map((o) => goalP(o, goal)));
      if (1 - (1 - p) ** left >= 0.5) return goal;
    }
    return new Set(ids);
  }
function landPlan() {
    if (!shinyPass) return withShiny(landPlan);
    const adv = ADV();
    if ((!shinyPicks.size && !shinyChoices.length) || !adv || special(adv)) return null;
    const w = wildNext(), b = adv.battle;
    const live = b?.wk === w - 1 ? liveShiny(b) : null;
    const next = live ? { n: b.wk, mult: 1, berry: null } : landNext();
    if (!next) return null;
    const ids = landIds(next.n);
    if (!ids.size) return null;
    // A pick needing draw berries is planned without them first, and counts on them (draws) only when no place lands it
    // otherwise; never for a battle on now, its species drawn
    const draws = live ? [] : landDraw(next.n), plan = landWith(adv, w, live, next, ids, []);
    return draws.length && ![plan.stay, plan.move, plan.later].some((o) => o?.g > 0) ? landWith(adv, w, live, next, ids, draws) : plan;
  }
function landWith(adv, w, live, next, ids, draws) {
    const n = next.n, plan = { n, w, live, ids, draws, berry: next.berry, mult: next.mult, far: n - w > LAND_AHEAD, stay: null, move: null, later: null, goal: new Set(ids) };
    const at = live || plan.far ? null : numberedAhead(adv).find((x) => x.n === n);
    if (at && shinyAt(n, regionOfCh(adv.chapter), next.mult)) plan.stay = { i: at.i, ...landOdds(adv.nodes[at.i], adv.chapter, n, draws) };
    // A move now puts the shiny at index d of the fresh run, a restart once j battles are left at index j
    const d = n - wildAfterMove(), moves = [], later = [];
    for (const ch of landChapters(ids)) {
      if (!shinyAt(n, regionOfCh(ch), next.mult)) continue;
      const list = freshWilds(ch);
      let o;
      for (let j = Math.min(d, list.length - 1); j >= 0; j--) {
        if (!o || list[j].step !== list[j + 1]?.step) o = landOdds(null, ch, n, draws, list[j]);
        if (o.p > 0) (j === d ? moves : later).push({ ch, step: list[j].step, j, ...o });
      }
    }
    plan.goal = landGoal([...(plan.stay ? [plan.stay] : []), ...moves, ...later], ids, Math.max(1, LAND_TRIES - (landRun.n === n ? landRun.moves : 0)));
    if (plan.stay) plan.stay.g = goalP(plan.stay, plan.goal);
    for (const o of moves) {
      const g = goalP(o, plan.goal), best = plan.move;
      if (g > 0 && (!best || g > best.g + 1e-9 || (g > best.g - 1e-9 && o.ch === adv.chapter))) plan.move = { ...o, g };
    }
    // Of equal places ahead, this chapter's first, then the first one the battles reach
    for (const o of later) {
      const g = goalP(o, plan.goal), best = plan.later;
      if (g > 0 && (!best || g > best.g + 1e-9 || (g > best.g - 1e-9 && o.ch === adv.chapter && best.ch !== adv.chapter))) plan.later = { ...o, g };
    }
    return plan;
  }
function liveCatchable(plan) {
    const adv = ADV(), c = catchOdds(plan.live.id, plan.n, curRegion());
    return !veiledOn(adv.nodes?.[adv.node | 0], plan.live.id) && (c.ok || c.eat);
  }
function landAct(plan) {
    const adv = ADV(), { live, stay, move, later, goal } = plan;
    if (live) {
      if (plan.ids.has(live.id) && (!move || (goal.has(live.id) && liveCatchable(plan)))) return { kind: 'here', o: { hits: [{ id: live.id, p: 1, ...catchOdds(live.id, plan.n, curRegion()) }] } };
      return move ? { kind: 'reroll', ch: move.ch, o: move } : { kind: 'none' };
    }
    if (later && later.g > Math.max(stay?.g || 0, move?.g || 0) + LAND_MARGIN) {
      if (later.ch !== adv.chapter) return { kind: 'go', ch: later.ch, o: later };
      const b = adv.battle;
      if (!numberedAhead(adv).length && !(b?.kind === 'wild' && b.enemies?.[0])) return { kind: 'keep', ch: later.ch, o: later };
      return { kind: 'wait', o: later };
    }
    if (stay && stay.g > 0 && stay.g >= (move?.g || 0) - LAND_MARGIN) return { kind: 'stay', o: stay };
    return move ? { kind: 'move', ch: move.ch, o: move } : { kind: 'none' };
  }
let idling = null;
function leaguesOpen(adv = ADV()) {
    const out = [];
    try { NS.STORY.CHAPTERS.forEach((c, i) => { const L = c?.league && i <= (adv.unlocked | 0) ? NS.STORY.leagueOf(i) : null; if (L?.[0] === i) out.push(L); }); } catch {}
    return out;
  }
const WILD_FAMILIES = ['capture', 'dex', 'horde', 'rare', 'roam', 'shiny'];
function worksHere(fam, adv = ADV()) {
    if (!WILD_FAMILIES.includes(fam)) return true;
    if (fam === 'capture' && special(adv)) return !adv.league && !adv.tower && !(adv.zone && (adv.zone.elite || adv.zone.mch || adv.zone.riddle || LZ()?.get(adv.zone.id)?.wb));
    return !special(adv) && !NS.STORY.CHAPTERS[adv.chapter]?.league && idling?.kind !== 'park' && idling?.kind !== 'parked';
  }
function shinyOptions(n, mult = 1, draws = []) {
    if (!shinyPass) return withShiny(() => shinyOptions(n, mult, draws));
    const key = `${n}|${mult}|${draws.join()}`;
    if (shinyPass.options.has(key)) return shinyPass.options.get(key);
    const adv = ADV(), out = new Map(), d = n - wildAfterMove();
    const score = (x) => (x.reach ? 4 : 0) + (x.ok ? 2 : x.berry ? 1 : 0);
    const add = (entries, place) => {
      for (const e of entries) {
        if (e.veiled) continue;
        const x = { ...e, ...place }, b = out.get(e.id), places = (b?.places || 0) + (place.reach ? 1 : 0);
        if (!b || score(x) > score(b) || (score(x) === score(b) && x.p > b.p + 1e-9)) out.set(e.id, { ...x, places });
        else b.places = places;
      }
    };
    const at = adv && !special(adv) ? numberedAhead(adv).find((x) => x.n === n) : null;
    if (at && shinyAt(n, regionOfCh(adv.chapter), mult)) add(landEntries(adv.nodes[at.i], adv.chapter, n, draws), { ch: adv.chapter, stay: at.i, reach: true });
    for (const ch of shinyPass.chapters ??= landChapters(null)) {
      if (!shinyAt(n, regionOfCh(ch), mult)) continue;
      if (!shinyPass.routes.has(ch)) shinyPass.routes.set(ch, freshWilds(ch));
      const list = shinyPass.routes.get(ch);
      list.forEach((w, k) => {
        if (k && list[k - 1].step === w.step) return;
        let to = k;
        while (list[to + 1]?.step === w.step) to++;
        add(landEntries(null, ch, n, draws, w), { ch, step: w.step, from: k, to, reach: k <= d });
      });
    }
    const opts = [...out.values()];
    shinyPass.options.set(key, opts);
    return opts;
  }
const laterMemo = new Map();
const LATER_KEEP = 6;
const LATER_MIN = 60e3;
let laterWx = { key: '', at: new Map() };
function laterHeld() {
    const G = NS.Game, catchUp = NS.CatchUp;
    return !ADV() || G.inSandbox?.() || catchUp?.busy || catchUp?.pending || Math.abs(G.now() - G.time()) > 1000;
  }
const gameDay = () => { try { return NS.Underground.dayKey(NS.Game.time()); } catch { return ''; } };
function laterKey(n) {
    const S = NS.Game.S, adv = ADV();
    const buffs = Object.entries(S.buffs || {}).filter(([, b]) => b?.until > NS.Game.time()).map(([f, b]) => `${f}:${b.key}:${b.side || ''}`).join();
    return [trainerKey(), n, adv.unlocked | 0, curRegion(), buffs, JSON.stringify([S.link, adv.gifts, S.buffs?.roam]), shinyDrawKey(berryMult('dex', curRegion()) > 1), gameDay(), NS.DAYTIME?.season?.()?.key].join('|');
  }
function shinyLater(n, mult = 1) {
    if (!shinyPass) return withShiny(() => shinyLater(n, mult));
    const steps = laterSteps(n, mult);
    for (;;) { const s = steps.next(); if (s.done) return s.value; }
  }
function* laterSteps(n, mult) {
    if (laterHeld()) return [];
    const G = NS.Game, S = G.S, adv = ADV(), nodes = adv.nodes, CH = NS.STORY.CHAPTERS;
    const now = gameNow(), d = n - wildAfterMove(), at = !special(adv) ? numberedAhead(adv).find((x) => x.n === n) : null;
    const today = gameDay(), drawKey = laterKey(n), world = routeWorld();
    const key = [drawKey, world, mult, Math.floor(now / 60000), d, at?.i ?? '', JSON.stringify(S.buffs || {}), bagKey()].join('|');
    let memo = laterMemo.get(n);
    if (memo?.key === key && memo.nodes === nodes) return memo.val;
    if (memo?.drawKey !== drawKey) memo = { drawKey, drawn: new Map(), done: new Set() };
    laterMemo.delete(n); laterMemo.set(n, memo);
    while (laterMemo.size > LATER_KEEP) laterMemo.delete(laterMemo.keys().next().value);
    const shinyEnd = (reg) => (shinyBare(n, reg, mult) ? Infinity : now + berryLeft('shiny', reg));
    const ends = [...DRAW_FAMILIES.map((f) => berryLeft(f, curRegion())), shinyEnd(curRegion()) - now].filter((ms) => ms > 0 && ms <= AHEAD).map((ms) => now + ms);
    const drawn = memo.drawn, times = [...new Set([...changeTimes(now), ...ends])].sort((a, b) => a - b);
    let seasonEnd = Infinity, dayEnd = now;
    try { seasonEnd = NS.DAYTIME.seasonUntil(now); } catch {}
    // The game's day turns at midnight in Paris (Underground.dayKey's), on one of the weather hours
    try { dayEnd = times.find((t) => NS.Underground.dayKey(t) !== today) ?? Infinity; } catch {}
    const seasons = new Set((NS.DAYTIME?.SEASONS || []).map((s) => s.key));
    const seasonal = (node) => {
      try {
        const h = NS.HABITATS?.[NS.Adventure.habitatKey(node)];
        return !!h && Object.entries(h).some(([k, tbl]) => seasons.has(k) || Object.keys(tbl || {}).some((id) => NS.FORMS?.seasonOf?.(+id)));
      } catch { return false; }
    };
    const isSafari = (node) => { try { return !!NS.Adventure.isSafari?.(node); } catch { return false; } };
    // Until when a step can be drawn ahead: the season's end for one whose habitat changes with the seasons (and this
    // run's special step), the day's end for the Safari
    const stopOf = (node, special = false) => Math.min(special || seasonal(node) ? seasonEnd : Infinity, isSafari(node) ? dayEnd : Infinity);
    const wx = (node) => { try { return NS.WEATHER.current(node) || ''; } catch { return ''; } };
    if (laterWx.key !== world) laterWx = { key: world, at: new Map() };
    const wxAt = laterWx.at;
    for (const t of wxAt.keys()) if (t <= now) wxAt.delete(t);
    // The weathers of a place's steps at time t; now's, and this run's step's, are read each time
    const wxOf = (p, t) => {
      if (t == null || p.stay != null) return p.nodes.map(wx);
      let by = wxAt.get(t);
      if (!by) wxAt.set(t, by = new Map());
      if (!by.has(p.ch)) by.set(p.ch, p.nodes.map(wx));
      return by.get(p.ch);
    };
    const tide = (t) => { try { return NS.STORY.lowTide(t) ? 'tide-low' : 'tide-high'; } catch { return ''; } };
    // A step's draw with the berries bm sets, kept by its key (none for this run's step)
    const draw = (node, ch, k, bm) => {
      if (k && drawn.has(k)) return drawn.get(k);
      let r = null;
      try { r = previewWild(node, ch, n, bm, true); } catch {}
      const out = (r?.entries || []).filter((e) => !veiledOn(node, e.id));
      if (k) drawn.set(k, out);
      return out;
    };
    const roamUntil = new Map();
    for (const r of roamList()) { const ch = r.caught ? null : roamChapter(r.id); if (ch != null) roamUntil.set(ch, r.at.until); }
    // Fresh runs of the chapters steering uses, and this run where n falls on it
    const places = [];
    for (let ch = 0; ch <= (adv.unlocked | 0) && ch < CH.length; ch++) {
      const c = CH[ch], reg = regionOfCh(ch);
      if (!c || c.league || !regionOpen(reg) || roamUntil.has(ch) || !shinyAt(n, reg, mult)) continue;
      const routes = (c.steps || []).filter((s) => s.kind === 'route');
      if (!routes.some((s) => +s.wild > 0)) continue;
      const nodes = routes.map((step, i) => routeNode(ch, { step, i, len: routes.length }));
      places.push({ ch, nodes, tides: routes.some((s) => s.tides || s.tide), stop: nodes.map((node) => stopOf(node)), until: shinyEnd(reg) });
    }
    if (at && shinyAt(n, regionOfCh(adv.chapter), mult)) {
      const node = adv.nodes[at.i];
      places.push({ ch: adv.chapter, nodes: [node], tides: false, stop: [stopOf(node, !!node?.special)], stay: at.i, until: Math.min(roamUntil.get(adv.chapter) ?? Infinity, shinyEnd(regionOfCh(adv.chapter))) });
    }
    // What a place's draws depend on at time t (now when null): the time of day, the tide where a step waits for one,
    // each step's weather, and the draw berries battle n meets there (bm, bk as text)
    const stateOf = (p, t) => {
      const bm = drawBoosts(n, regionOfCh(p.ch), [], t == null ? 0 : t - now);
      return { ph: phaseAt(t), tide: p.tides ? tide(t ?? now) : '', wx: wxOf(p, t), bm, bk: `${bm.rare}:${bm.dex}` };
    };
    // Which steps are past their stop at t, as text
    const pastOf = (p, t) => p.stop.map((x) => (t >= x ? 1 : 0)).join('');
    const sigOf = (s, past) => [s.ph, s.tide, s.wx.join(','), s.bk, past].join('|');
    // A step whose time of day, tide, weather and berries are those now is numbered and drawn as shinyOptions has it: left
    // out
    const runDraws = (p, t, s) => {
      const same = (i) => s.ph === p.s0.ph && s.tide === p.s0.tide && s.wx[i] === p.s0.wx[i] && s.bk === p.s0.bk;
      if (p.stay != null) return t >= p.stop[0] || same(0) ? [] : [{ i: 0, entries: draw(p.nodes[0], p.ch, null, s.bm) }];
      const list = freshWilds(p.ch, t), out = [];
      list.forEach((w, k) => {
        if ((k && list[k - 1].step === w.step) || k > d || t >= p.stop[w.i] || same(w.i)) return;
        let to = k;
        while (list[to + 1]?.step === w.step) to++;
        out.push({ i: w.i, step: w.step, from: k, to, entries: draw(p.nodes[w.i], p.ch, `${p.ch}|${w.i}|${s.ph}|${s.wx[w.i]}|${s.bk}`, s.bm) });
      });
      return out;
    };
    for (const p of places) { p.s0 = stateOf(p, null); p.sig0 = sigOf(p.s0, pastOf(p, now)); p.made = new Map(); }
    for (const [w, t] of times.entries()) {
      yield;
      G.setClock(t);
      try {
        for (const p of places) {
          if (t >= (p.until ?? Infinity)) continue;
          const s = stateOf(p, t), sig = sigOf(s, pastOf(p, t));
          if (sig === p.sig0) continue;
          let m = p.made.get(sig);
          if (!m) p.made.set(sig, m = { s, wins: [], steps: runDraws(p, t, s) });
          m.wins.push(w);
        }
      } finally { G.setClock(null); }
    }
    // Each species at each place: the moments that give it, each with its state and draw there
    const found = new Map();
    for (const p of places) {
      for (const m of p.made.values()) {
        for (const st of m.steps) {
          for (const e of st.entries) {
            const k = `${e.id}|${p.ch}|${p.stay != null ? 'run' : st.i}`;
            let f = found.get(k);
            if (!f) found.set(k, f = { id: e.id, place: p, i: st.i, wins: new Map() });
            for (const w of m.wins) f.wins.set(w, { s: m.s, p: e.p, step: st.step, from: st.from, to: st.to });
          }
        }
      }
    }
    // Its first stretch of moments in a row there long enough for battle n (LATER_MIN), with the state at its start
    const pace = pacePerHour();
    const spanOf = (f) => {
      const ws = [...f.wins.keys()].sort((a, b) => a - b);
      for (let i = 0, j = 0; i < ws.length; i = j + 1) {
        for (j = i; ws[j + 1] === ws[j] + 1; j++);
        const x = f.wins.get(ws[i]), at = times[ws[i]], end = Math.min(ws[j] + 1 < times.length ? times[ws[j] + 1] : Infinity, f.place.until ?? Infinity);
        if (end - at >= Math.max(LATER_MIN, pace ? ((x.from ?? 0) + 1) / pace * HOUR : 0)) return { ...x, at, until: end < Infinity ? end : null };
      }
      return null;
    };
    const keysOf = (f, s) => {
      const s0 = f.place.s0, out = [];
      if (s.ph !== s0.ph) out.push(NS.DAYTIME.PHASES?.[s.ph]?.key);
      if (s.wx[f.i] !== s0.wx[f.i]) out.push(s.wx[f.i] || 'clear');
      if (s.tide !== s0.tide) out.push(s.tide);
      return out.filter(Boolean);
    };
    const best = new Map(), odds = new Map(), sc = (x) => (x.ok ? 2 : x.berry ? 1 : 0);
    for (const f of found.values()) {
      const x = spanOf(f);
      if (!x) continue;
      const ch = f.place.ch, reg = regionOfCh(ch), at = x.at, ok = `${f.id}|${reg}|${captureAt(n, reg, at)}`;
      if (!odds.has(ok)) odds.set(ok, catchOdds(f.id, n, reg, landEats(reg), at));
      const o = { id: f.id, p: x.p, ch, step: x.step, from: x.from, to: x.to, stay: f.place.stay, reach: true, at, until: x.until, keys: keysOf(f, x.s), ...odds.get(ok) };
      const b = best.get(f.id);
      if (!b || o.at < b.at || (o.at === b.at && (sc(o) > sc(b) || (sc(o) === sc(b) && o.p > b.p + 1e-9)))) best.set(f.id, { ...o, places: (b?.places || 0) + 1 });
      else b.places++;
    }
    const val = [...best.values()];
    Object.assign(memo, { key, nodes, val });
    memo.done.add(mult);
    return val;
  }
function shinyLines(opts) {
    const score = (x) => (x.reach ? 4 : 0) + (x.ok ? 2 : x.berry ? 1 : 0), time = (x) => x.at ?? 0;
    const best = new Map(), target = new Map(), rec = new Map();
    for (const o of opts) {
      const base = lineBase(o.id), b = best.get(base);
      if (!b || time(o) < time(b) || (time(o) === time(b) && (score(o) > score(b) || (score(o) === score(b) && (o.p > b.p + 1e-9 || (o.p > b.p - 1e-9 && lineDepth(o.id) < lineDepth(b.id))))))) best.set(base, { ...o, base });
    }
    [...shinyPicks].forEach((id, i) => { const b = lineBase(id); if (!target.has(b)) target.set(b, i); });
    try { for (const r of shinyRecs()) { const b = lineBase(r.target); if (!rec.has(b)) rec.set(b, r); } } catch {}
    return [...best.values()].map((x) => ({ ...x, target: target.has(x.base) ? target.get(x.base) : null, rec: rec.get(x.base) || null, rare: rareTier(x.id), scarce: scarceShare(x.id), form: formOf(x.id), mega: megaReach(x.id) }));
  }
const rareTier = (id) => { try { return ['rare', 'legendary', 'unique'].includes(NS.Game.tierOf(id)?.key); } catch { return false; } };
const SCARCE = 5;
let wildBest = null;
function scarceShare(id) {
    const H = NS.HABITATS;
    if (!wildBest || wildBest.H !== H) {
      // Each habitat's base table and each of its conditions' merged into it, quest tables aside; a form on its own
      const map = new Map();
      for (const h of Object.values(H || {})) {
        const base = h?.base || {};
        const tables = [base, ...Object.entries(h || {}).filter(([k]) => k !== 'base' && k !== 'lv' && !k.startsWith('quest:')).map(([, v]) => ({ ...base, ...v }))];
        for (const tb of tables) {
          const sum = Object.values(tb).reduce((s, w) => s + (+w > 0 ? +w : 0), 0);
          if (sum > 0) for (const [k, w] of Object.entries(tb)) if (+w > 0) map.set(+k, Math.max(map.get(+k) || 0, 100 * w / sum));
        }
      }
      wildBest = { H, map };
    }
    const dex = NS.Game.DEX?.[id];
    if (!wildBest.map.size || !dex || dex.legendary || dex.mythical) return null;
    const line = (k0) => { const out = [k0]; for (let l = evoLink(k0), k = 0; l && k < 4; l = evoLink(l.from), k++) out.push(l.from); return out; };
    let ids = line(id);
    if (!ids.some((k) => wildBest.map.has(k))) {
      let b = id;
      try { b = NS.FORMS?.baseOf?.(id) ?? id; } catch {}
      if (b !== id) ids = line(b);
    }
    const s = Math.max(...ids.map((k) => wildBest.map.get(k) || 0));
    return s < SCARCE ? s : null;
  }
let formList = null;
function formOf(id) {
    try {
      const b = NS.FORMS?.baseOf?.(id), list = NS.FORMS?.LIST;
      if (b == null || b === id || NS.Game.DEX?.[id]?.mega) return null;
      if (!formList || formList.list !== list) formList = { list, map: new Map((Array.isArray(list) ? list : []).map((e) => [e?.id, e])) };
      return formList.map.get(id)?.female ? null : b;
    } catch { return null; }
  }
let megaBases = null;
function megaReach(id) {
    const gems = NS.MEGA_GEMS;
    if (!megaBases || megaBases.gems !== gems) {
      const map = new Map();
      for (const g of Array.isArray(gems) ? gems : []) {
        if (!Number.isInteger(g?.mega)) continue;
        let base = g.mega;
        try { base = NS.FORMS?.baseOf?.(g.mega) ?? g.mega; } catch {}
        if (base !== g.mega) map.set(base, [...(map.get(base) || []), g.mega]);
      }
      megaBases = { gems, map };
    }
    const out = [];
    for (const [base, megas] of megaBases.map) {
      let k = base, d = 0;
      for (let l = evoLink(k); k !== id && l && d < 4; l = evoLink(k)) { k = l.from; d++; }
      if (k === id) out.push({ from: base, megas, d });
    }
    return out.length ? out.sort((a, b) => a.d - b.d || a.from - b.from) : null;
  }
function shinyDexes() {
    const out = [];
    for (const r of NS.STORY.REGIONS || []) {
      if (!Array.isArray(r.dex)) continue;
      let d = null;
      try { d = NS.Game.shinyDex(r.key); } catch {}
      if (d?.all > 0) out.push({ key: r.key, d });
    }
    return out;
  }
function shinyRows(n, mult = 1, later = false) {
    if (!shinyPass) return withShiny(() => shinyRows(n, mult, later));
    const id = choiceFor(n), pick = id == null ? null : lineBase(id), opts = [], lines = [], seen = new Set();
    const take = (list) => { for (const x of list) if (!seen.has(x.base)) { seen.add(x.base); lines.push(x); } };
    let ahead = [];
    for (const draws of drawWorlds(n)) {
      const o = shinyOptions(n, mult, draws).map((x) => (draws.length ? { ...x, draws } : x));
      opts.push(...o);
      take(shinyLines(o.filter((x) => x.reach && (x.ok || x.berry))));
      if (later && !draws.length) take(shinyLines(ahead = shinyLater(n, mult).filter((x) => x.ok || x.berry)));
    }
    const good = (x) => x.target != null || !!x.rec || x.rare || x.scarce != null || x.form != null || !!x.mega || x.base === pick;
    // Past the pick and the targets, a shiny held, its own or its family's, sorts after every one not held
    const heldMemo = new Map(), held = (x) => { if (!heldMemo.has(x)) heldMemo.set(x, shinyHeld(x) ? 1 : 0); return heldMemo.get(x); };
    const rows = lines.sort((a, b) => good(b) - good(a) || (b.base === pick) - (a.base === pick)
      || (a.target ?? 1e9) - (b.target ?? 1e9) || held(a.id) - held(b.id) || (a.rec?.rank ?? 1e9) - (b.rec?.rank ?? 1e9) || b.rare - a.rare
      || (b.scarce != null) - (a.scarce != null) || (b.form != null) - (a.form != null) || !!b.mega - !!a.mega
      || (a.draws?.length || 0) - (b.draws?.length || 0) || (a.at ?? 0) - (b.at ?? 0)
      || b.ok - a.ok || b.p - a.p || a.id - b.id);
    return { rows, opts, ahead, worth: rows.filter(good).length, pick };
  }
const SHINY_GUIDE = '589:100 289:98 530:80 475:80 464:79 248:72 445:69 462:68 609:67 365:66 373:64 409:64 149:62 555:57 130:55 103:54 534:51 45:50 560:50 350:47 214:46 68:43 465:40 59:37 637:32 623:29 376:29 212:29 471:28 620:28 286:28 526:27 625:26 369:26 297:25 448:24 442:23 606:23 389:23 539:22 473:21 76:21 196:20 395:20 521:19 567:19 282:19 476:19 106:19 549:19 579:19 635:19 628:19 181:18 461:17 500:16 260:16 6:16 272:16 556:15 185:15 131:15 598:15 192:14 615:14 584:14 169:14 136:13 423:13 3:12 42301:12 142:12 435:12 254:11 407:11 398:10 614:10 332:10 354:10 470:10 135:10 430:10 359:10 468:9 47903:9 85:9 604:9 553:9 62:8 160:8 80:8 302:8 321:7 230:7 257:7 91:7 157:7 467:6 26:6 279:6';
const SHINY_GUIDE_TOP = 100;
let routeWildCache = { key: '', ids: new Set() };
function routeWild() {
    const adv = ADV(), key = [trainerKey(), adv.unlocked, adv.chapter, adv.node, openRegions().join(), NS.DAYTIME?.phase?.().key, Math.floor(gameNow() / 60000)].join('|');
    if (routeWildCache.key === key) return routeWildCache.ids;
    const ids = new Set();
    for (const { key: reg } of NS.STORY.REGIONS || []) {
      if (!reg || !regionOpen(reg)) continue;
      for (const [id, spots] of spotIndex(reg)) if (spots.some((s) => !s.st && !s.ph && !NS.STORY.CHAPTERS[s.ch]?.league)) ids.add(id);
    }
    routeWildCache = { key, ids };
    return ids;
  }
function shinyForm(id, wild = routeWild()) {
    if (noHunt(id)) return null;
    let best = wild.has(id) ? { id, steps: [], p: catchChance(id, 1) } : null;
    const steps = [];
    for (let link = evoLink(id), n = 0; link && n < 4; link = evoLink(link.from), n++) {
      steps.unshift(link);
      const p = wild.has(link.from) ? catchChance(link.from, 1) : -1;
      if (p >= 0 && p > (best ? best.p : -1) - 1e-12) best = { id: link.from, steps: [...steps], p };
    }
    return best;
  }
let famIndex = null;
function familyOf(id) {
    const G = NS.Game;
    const root = (i) => {
      let b = i;
      try { if (G.DEX?.[i]?.mega) b = NS.FORMS?.baseOf?.(i) ?? i; } catch {}
      // The family's first form: pre-evolutions (and their family links, as Porygon's) walked from it
      const prevo = G.PREVO || {};
      while (prevo[b]) b = prevo[b].from;
      return b;
    };
    if (!famIndex?.size) {
      famIndex = new Map();
      for (const k of new Set([...Object.keys(G.DEX || {}), ...Object.keys(G.PREVO || {})])) {
        const i = +k;
        if (!Number.isInteger(i) || i <= 0) continue;
        const r = root(i);
        if (!famIndex.has(r)) famIndex.set(r, []);
        famIndex.get(r).push(i);
      }
    }
    return famIndex.get(root(id)) || [];
  }
function shinyFamilyHeld(id) {
    if (shinyOwned(id)) return id;
    for (let link = evoLink(id), n = 0; link && n < 4; link = evoLink(link.from), n++) if (shinyOwned(link.from)) return link.from;
    return familyOf(id).find((m) => m !== id && shinyOwned(m)) ?? null;
  }
const shinyHeld = (id) => shinyFamilyHeld(id) != null;
let evoKidMap = null;
function evoKids(id) {
    if (!evoKidMap?.size) {
      evoKidMap = new Map();
      for (const k of Object.keys(NS.Game.PREVO || {})) { const l = evoLink(+k); if (l) evoKidMap.set(l.from, [...(evoKidMap.get(l.from) || []), +k]); }
    }
    return evoKidMap.get(id) || [];
  }
const SDEX_WAYS = ['evolve', 'wild', 'egg', 'other'];
function shinyDexPlan(d) {
    const G = NS.Game, left = new Set(d.ids.filter((id) => !G.shinyGot(id))), rows = new Map();
    // The most missing species one shiny of id fills from there on, itself too when it is caught or hatched for it
    const path = (id, own) => {
      let best = [];
      for (const k of evoKids(id)) { const p = path(k, true); if (p.length > best.length) best = p; }
      return own && left.has(eggBase(id)) ? [eggBase(id), ...best] : best;
    };
    const take = (way, id, p, more = {}) => {
      for (const x of p) left.delete(x);
      const r = rows.get(way + id);
      if (r) { r.fills.push(...p); r.times++; } else rows.set(way + id, { way, id, fills: p, gain: p.length, times: 1, odds: 0, ...more });
    };
    const held = left.size ? heldMons().map((x) => x.m).filter((m) => eggIsId(m.id)) : [];
    // The nearest stage first, each shiny for one path
    for (const m of held.filter((x) => x.shiny && !(x.rank > 0)).sort((a, b) => lineDepth(b.id) - lineDepth(a.id))) { const p = path(m.id, false); if (p.length) take('evolve', m.id, p); }
    const lines = new Map();
    for (const id of left.size ? routeWild() : []) {
      if (noHunt(id) || !path(id, true).length) continue;
      const b = lineBase(id);
      lines.set(b, [...(lines.get(b) || []), { id, odds: catchChance(id, 1) }]);
    }
    for (const line of lines.values()) {
      for (;;) {
        let best = null;
        for (const x of line) { const p = path(x.id, true); if (p.length && (!best || p.length > best.p.length || (p.length === best.p.length && x.odds > best.x.odds))) best = { x, p }; }
        if (!best) break;
        take('wild', best.x.id, best.p, { odds: best.x.odds });
      }
    }
    if (left.size && G.pensionUnlocked?.()) {
      const st = eggRead(), lay = new Map(), rates = eggRates();
      for (const m of new Map(eggLayers(G.S, held).map((x) => [`${x.id}|${!!x.shiny}`, x])).values()) { const egg = eggSpeciesOf(st, m.id); if (!lay.has(egg) || (m.shiny && !lay.get(egg).shiny)) lay.set(egg, m); }
      for (const [egg, m] of lay) for (let p; (p = path(egg, true)).length;) take('egg', egg, p, { from: m.id, shiny: !!m.shiny, odds: m.shiny ? Math.max(rates.parent, rates.base) : rates.base });
    }
    for (const id of [...left].sort((a, b) => lineDepth(a) - lineDepth(b) || a - b)) if (left.has(id)) take('other', id, path(id, true));
    return [...rows.values()].sort((a, b) => SDEX_WAYS.indexOf(a.way) - SDEX_WAYS.indexOf(b.way) || b.gain - a.gain || b.odds - a.odds || a.id - b.id);
  }
let shinyRecCache = { key: '', list: [] };
function shinyRecs() {
    const wild = routeWild();
    if (shinyRecCache.key !== routeWildCache.key) {
      const list = [];
      for (const [i, entry] of SHINY_GUIDE.split(' ').slice(0, SHINY_GUIDE_TOP).entries()) {
        const [id, score] = entry.split(':').map(Number), form = shinyForm(id, wild);
        if (form) list.push({ rank: i + 1, target: id, score, ...form });
      }
      shinyRecCache = { key: routeWildCache.key, list };
    }
    return shinyRecCache.list.filter((r) => !shinyHeld(r.target));
  }
const SLOT_REELS = [
    'seven berry psy koki pika bar magneti berry psy koki seven pika magneti berry koki psy bar pika magneti berry',
    'bar psy seven koki berry magneti pika koki psy bar berry magneti seven pika koki psy berry magneti pika koki',
    'koki seven psy berry magneti pika bar koki psy berry magneti psy pika koki bar berry magneti psy pika koki',
  ].map((s) => s.split(' '));
const SLOT_LINES = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]];
const SLOT_MULTS = [1, 5, 10, 50, 100, 250];
const SLOT_SCAN = 10000;
const slotKey = (mult) => `${mult}x3`;
const slotCount = (key) => { try { return Math.max(0, Math.floor(+NS.Game.S.casino?.n?.sq?.[key] || 0)); } catch { return 0; } };
function slotBet() {
    try {
      const reg = NS.Game.shopRegion().key, list = NS.CONFIG.CASINOS || [];
      return +(list.find((c) => c.regions?.includes(reg)) || list[0])?.bet || 2500;
    } catch { return 2500; }
  }
const SLOT_PAY = { seven: 220, bar: 66, pika: 15, magneti: 12, psy: 10, koki: 8, berry: 6 };
const SLOT_PAIR = { berry: 2, koki: 1 };
function slotSpin(key, i) {
    const len = SLOT_REELS[0].length;
    const stops = SLOT_REELS.map((_, r) => Math.min(len - 1, Math.floor(NS.Game.fixedRoll('slot', `${key}:${i}`, r) * len)));
    let seven = false, bar = false, kind = null, pay = 0;
    for (const rows of SLOT_LINES) {
      const [a, b, c] = rows.map((row, r) => SLOT_REELS[r][(stops[r] + row) % len]);
      if (a === b && b === c) {
        seven ||= a === 'seven'; bar ||= a === 'bar'; pay += SLOT_PAY[a] || 0;
        if (a !== 'seven' && a !== 'bar' && !(SLOT_PAY[kind] >= SLOT_PAY[a])) kind = a;
      } else if (a === b) pay += SLOT_PAIR[a] || 0;
    }
    return { seven, bar, kind, pay };
  }
const slotScans = new Map();
function slotScan(key, upto, done = () => false) {
    const who = trainerKey(), from = slotCount(key);
    let s = slotScans.get(key);
    if (!s || s.who !== who || s.from !== from) slotScans.set(key, (s = { who, from, key, spun: 0, total: 0, paid: [], seven: null, bar: null, small: null }));
    for (const end = Math.min(upto, SLOT_SCAN); s.spun < end && !done(s); ) {
      const x = slotSpin(key, from + s.spun), k = ++s.spun;
      if (x.seven && !s.seven) s.seven = { at: k };
      if (x.bar && !s.bar) s.bar = { at: k };
      if (x.kind && !x.seven && !x.bar && !s.small) s.small = { at: k, pay: x.pay, kind: x.kind };
      if (x.pay > 0) s.paid.push([k, (s.total += x.pay)]);
    }
    return s;
  }
const slotForecast = (key) => slotScan(key, SLOT_SCAN, (s) => s.seven && s.bar && s.small);
function slotPaid(key, n) {
    const paid = slotScan(key, n).paid;
    let lo = 0, hi = paid.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (paid[mid][0] <= n) lo = mid + 1; else hi = mid; }
    return lo ? paid[lo - 1] : null;
  }
function slotBest(money, bet) {
    let best = null;
    for (const m of SLOT_MULTS) {
      const last = slotPaid(slotKey(m), Math.min(SLOT_SCAN, Math.floor(money / (bet * m))));
      if (!last) continue;
      const k = last[0], coins = last[1] * m, cost = k * m;
      if (!best || coins > best.coins || (coins === best.coins && (cost < best.cost || (cost === best.cost && m > best.m)))) best = { m, k, coins, cost };
    }
    return best;
  }
const PACHI_BOX = [
    [['exp-candy-s', 19], ['berry-oran', 17], ['berry-pecha', 9], ['cheri-berry', 8.5]],
    [['exp-candy-m', 10], ['pinap-berry', 5], ['lansat-berry', 5], ['berry-sitrus', 5]],
    [['stone', 4], ['golden-razz-berry', 3], ['nanab-berry', 3], ['enigma-berry', 3], ['rowap-berry', 3]],
    [['rare-candy', 1], ['exp-candy-xl', 0.5], ['starf-berry', 1.5], ['belue-berry', 2.5]],
  ];
const PACHI_TOP = new Set(PACHI_BOX[3].map(([k]) => k));
const PACHI_AHEAD = 30;
const PACHI_SCAN = 400;
const PACHI_LIST = 8;
function pachiBoxes() {
    try { return Math.max(0, Math.floor(+NS.Game.S.casino?.n?.mys || 0)); } catch { return 0; }
  }
function pachiPick(u) {
    let z = u * 100;
    for (const tier of PACHI_BOX) for (const [k, w] of tier) if ((z -= w) < 0) return k;
    return 'exp-candy-s';
  }
let pachiScan = null;
function pachiForecast() {
    const boxes = pachiBoxes();
    let stones = [];
    try { stones = (NS.Game.shopStones() || []).filter((id) => typeof id === 'string'); } catch {}
    const candies = Object.keys(NS.CONFIG?.EXP_CANDIES || {});
    const candy = (k) => {
      let c = candies.indexOf(k);
      if (c < 0) return k;
      try { while (c > 0 && !NS.Game.shopUnlocked({ id: candies[c] })) c--; } catch {}
      return candies[c];
    };
    const sig = `${trainerKey()}|${boxes}|${stones.join()}|${candies.map(candy).join()}`;
    if (pachiScan?.sig !== sig) {
      const next = [], top = [];
      for (let i = 0; i < PACHI_SCAN && (i < PACHI_AHEAD || top.length < PACHI_LIST); i++) {
        const n = boxes + i, k = pachiPick(NS.Game.fixedRoll('mys', n));
        const id = k === 'stone' ? stones[Math.floor(NS.Game.fixedRoll('mys', n, 1) * stones.length)] ?? null : candy(k);
        const box = { at: i + 1, id, stone: k === 'stone', top: PACHI_TOP.has(id) };
        if (i < PACHI_AHEAD) next.push(box);
        if (box.top && top.length < PACHI_LIST) top.push(box);
      }
      pachiScan = { sig, boxes, next, top };
    }
    return pachiScan;
  }
function pushPath(P, x0, d, gauge, need) {
    let n = 0;
    const tb = { P, gauge, need, rand: () => d(n++) };
    const p = pushCP().path(tb, x0);
    return { x: p.x, y: p.y, rain: p.rain ? Math.max(0, Math.round(+p.rain.n) || 0) : 0, n, gauge: tb.gauge };
  }
const PUSH_BAND = 23;
const PUSH_NUDGE = 18;
const PUSH_NUDGE_TURNS = 10;
function pushLanes(P) {
    const out = [];
    let at = 0;
    for (const b of Array.isArray(P.BINS) ? P.BINS : []) { if (b.k !== 'lost') out.push(at + b.w / 2); at += b.w; }
    return out;
  }
let pushTurn = 0;
function pushSteer(tb, { lanes = pushLanes(tb.P), turn = pushTurn, goals = pushGoals, skip = pushHopeless(tb) } = {}) {
    const P = tb.P, mid = P.W / 2, fence = pushFenceY(P);
    if (!lanes.length) return { x: mid, o: null, all: [] };
    let all = [], rank = 3;
    for (const it of tb.coins.concat(tb.air)) {
      if (it.k !== 'it' || !(it.y < fence) || skip?.has(it)) continue;
      const p = pushPrizeFrom(it.item, it.g), r = goals.includes(pushKey(p)) ? 0 : pushTop(p) ? 1 : 2;
      if (r < rank) { all = [it]; rank = r; } else if (r === rank) all.push(it);
    }
    all.sort((a, b) => b.y - a.y);
    if (rank === 0) {
      const seen = new Set();
      all = all.filter((it) => { const k = pushKey(pushPrizeFrom(it.item, it.g)); if (seen.has(k)) return false; seen.add(k); return true; });
    }
    if (!all.length) return { x: mid, o: null, all };
    const o = all[turn % all.length];
    const c = lanes.reduce((a, b) => (Math.abs(b - o.x) < Math.abs(a - o.x) ? b : a));
    const x = Math.abs(o.x - c) <= PUSH_BAND ? o.x : o.x + Math.sign(o.x - c) * (all.length > 1 ? PUSH_NUDGE_TURNS : PUSH_NUDGE);
    return { x: Math.min(P.W - P.R - 2, Math.max(P.R + 2, x)), o, all };
  }
const PUSH_EVO = ['kings-rock', 'metal-coat', 'dragon-scale', 'prism-scale', 'deep-sea-tooth', 'deep-sea-scale'];
const PUSH_AHEAD = 300;
const PUSH_SCAN = 300;
const PUSH_LIST = 6;
const pushDef = () => pushCP()?.DEF ?? null;
function pushGems(D) {
    const G = NS.Game, U = NS.Underground;
    if (!U?.gemUsable) return null;
    return G.sandbox({ ...G.S }, () => D.GEM_TIERS.map((_, tier) => D.GEM_TYPES.filter((type) => U.gemUsable(`${type}:${tier}`) !== false)));
  }
function pushPrizeOf(k, D, stones, gems) {
    const roll = (slot) => NS.Game.fixedRoll('pushsky', k, slot);
    let u = roll(0), kind = 'gem';
    for (const [key, w] of Object.entries(D.SKY.kinds)) if ((u -= w) < 0) { kind = key; break; }
    if (kind === 'stone' && stones.length) return { id: stones[Math.floor(roll(3) * stones.length)] };
    if (kind === 'evo') return { id: PUSH_EVO[Math.floor(roll(3) * PUSH_EVO.length)] };
    let v = roll(1), tier = 0;
    while (tier < D.GEM_TIERS.length - 1 && (v -= D.GEM_TIERS[tier]) >= 0) tier++;
    let type = D.GEM_TYPES[Math.floor(roll(2) * D.GEM_TYPES.length)];
    const usable = gems?.[tier];
    if (usable?.length && !usable.includes(type)) type = usable[Math.floor(roll(4) * usable.length)];
    return { id: 'gem', type, tier };
  }
const pushTop = (p) => (p.id === 'gem' ? p.tier >= 2 : p.id === PUSH_MEGA.gem || PUSH_EVO.includes(p.id));
const pushKey = (p) => (p.id === 'gem' ? `gem-${p.type}:${p.tier}` : p.id);
function pushPrizeFrom(item, g) {
    if (item === 'gem') { const [type, t] = String(g || 'normal').split('.'); return { id: 'gem', type, tier: Math.max(0, Math.min(3, Math.floor(+t) || 0)) }; }
    return { id: item === 'mega' ? g || PUSH_MEGA.gem : String(item) };
  }
function pushFenceY(P) {
    const ys = (Array.isArray(P.FENCES) ? P.FENCES : []).filter(([x0, , x1]) => x0 === x1).map(([, y0]) => y0);
    return ys.length ? Math.min(...ys) : Infinity;
  }
function pushItems() {
    const tb = pushTable(), D = pushDef();
    if (tb) return tb.coins.concat(tb.air).filter((o) => o.k === 'it').map((o) => ({ ...pushPrizeFrom(o.item, o.g), x: o.x, y: o.y, o }));
    const s = NS.Game.S.casino?.push?.tb;
    if (!s || !D) return [];
    return [...(s.c || []), ...(s.a || [])].flatMap(([x, y, c]) => {
      const [k, item, g] = c ? String(c).split(':') : ['c'];
      return k === 'it' && item ? [{ ...pushPrizeFrom(item, g), x: x / 10, y: y / 10 }] : [];
    });
  }
function pushFate(P, o) {
    if (!(o.y >= pushFenceY(P)) || !Array.isArray(P.BINS)) return null;
    let at = 0, bin = P.BINS.length - 1;
    for (let i = 0; i < P.BINS.length; i++) if (o.x < (at += P.BINS[i].w)) { bin = i; break; }
    return P.BINS[bin].k === 'lost' ? 'lose' : 'win';
  }
let pushOdds = null;
function pushHopeless(tb) {
    const o = pushOdds, out = new Set();
    if (!o || o.tb !== tb || o.error || !o.done || o.done < o.runs) return out;
    const fence = pushFenceY(tb.P);
    for (const p of o.track) {
      const it = p.o;
      if (!p.wins && p.pushed === o.done && it.y < fence && Math.hypot(it.x - p.x, it.y - p.y) < 20 && (tb.coins.includes(it) || tb.air.includes(it))) out.add(it);
    }
    return out;
  }
let pushScan = null;
function pushForecast() {
    const D = pushDef();
    if (!D?.SKY?.kinds || !D.GEM_TIERS || !D.GEM_TYPES || typeof NS.Game.fixedRoll !== 'function') return null;
    const p = NS.Game.S.casino?.push || {}, tb = pushTable();
    const k0 = Math.max(0, Math.floor(+p.k || 0)), need = Math.max(1, +(tb ? tb.need : 0) || D.SKY.every);
    const gauge = Math.max(0, Math.min(need - 1, Math.floor(+(tb ? tb.gauge : p.tb?.gg) || 0)));
    let stones = [];
    try { stones = (NS.Game.shopStones() || []).filter((id) => typeof id === 'string'); } catch {}
    const slots = D.SKY.slots.map((_, i) => i).filter((i) => i !== D.SKY.megaSlot);
    const gems = pushGems(D), sig = `${trainerKey()}|${k0}|${stones.join()}|${gems?.join('|')}`;
    if (pushScan?.sig !== sig) {
      const list = [];
      for (let j = 0; j < PUSH_SCAN; j++) {
        const k = k0 + j, slot = slots[k % slots.length];
        list.push({ ...pushPrizeOf(k, D, stones, gems), n: j + 1, x: D.W * D.SKY.slots[slot][0] });
      }
      pushScan = { sig, list };
    }
    const at = (e) => ({ ...e, at: need - gauge + (e.n - 1) * need, top: pushTop(e) });
    const next = pushScan.list.slice(0, PUSH_AHEAD).map(at);
    const top = pushScan.list.filter(pushTop).slice(0, PUSH_LIST).map(at);
    // Alakazite: found both ways, out on the table, or the medals until it falls
    const items = pushItems(), mg = PUSH_MEGA.gem;
    let mega = null;
    if (!(gemFound(mg) && gemFound(mg, true)) && !items.some((o) => o.id === mg)) {
      let g = gauge, c = Math.max(0, Math.floor(+p.mc || 0)), n = 0;
      while (c < PUSH_MEGA.every) { n++; if (++g >= need) g = 0; else c++; }
      mega = { id: mg, at: n, shiny: gemFound(mg) };
    }
    const steer = tb ? pushSteer(tb).all : [];
    const onTable = items.map((o) => ({ ...o, fate: pushFate(D, o), top: pushTop(o), pushed: steer.includes(o.o) }));
    // Each goal: its foremost prize on the table not settled yet (else a settled one), Alakazite, or its next to come
    const goals = pushGoals.map((key) => {
      const mine = onTable.filter((o) => pushKey(o) === key), here = mine.filter((o) => !o.fate).sort((a, b) => b.y - a.y)[0] || mine[0];
      const coming = pushScan.list.find((e) => pushKey(e) === key);
      return { key, g: here ? { ...here, on: true } : key === mg ? (mega ? { ...mega } : null) : coming ? at(coming) : null };
    });
    return { next, top, mega, need, gauge, items: onTable, goals, D };
  }
const EGG_SEARCH = 30000;
const EGG_LATER = 16;
const eggPension = () => NS.CONFIG?.PENSION || {};
const eggRates = () => {
    const P = eggPension();
    return { base: +P.SHINY_RATE || 1 / 512, parent: +P.SHINY_PARENT_RATE || 1 / 16, old: +P.SHINY_PARENT_RATE_OLD || 0.1, berry: +P.SHINY_BERRY_MULT || 2 };
  };
const eggBase = (id) => { try { return NS.FORMS?.baseOf?.(id) ?? id; } catch { return id; } };
const eggFormEgg = (id) => { try { return (NS.FORMS?.LIST || []).find((f) => f.id === id)?.egg ?? null; } catch { return null; } };
const eggArr = (v) => (Array.isArray(v) ? v : []);
const eggIsId = (v) => Number.isInteger(v) && v > 0;
const eggCount = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : null);
function eggLayers(s, mons) {
    try { return mons.length ? NS.Game.sandbox({ ...s, mega: s.mega && JSON.parse(JSON.stringify(s.mega)) }, () => mons.filter((m) => NS.Game.canLay(m))) : []; } catch { return []; }
  }
function eggRead() {
    let s;
    try { s = NS?.Game?.S; } catch { return null; }
    if (!s || typeof s !== 'object') return null;
    const p = s.pension && typeof s.pension === 'object' ? s.pension : {};
    const laid = eggArr(p.eggs);
    const eggs = laid.filter((e) => e && typeof e === 'object' && eggIsId(e.id));
    const regions = NS.STORY?.REGIONS || [];
    const ranges = ['kanto', ...eggArr(s.travel?.to), s.link?.to].filter((k) => typeof k === 'string')
      .map((k) => regions.find((r) => r.key === k)?.dex).filter((d) => Array.isArray(d) && d.length === 2);
    const mons = eggArr(p.mons).filter((x) => x && !x.sup && x.mon).map((x) => x.mon).filter((m) => typeof m === 'object' && eggIsId(m.id));
    const sd = (() => {
      try {
        const G = NS.Game;
        // pensionDitto() prefers the normal Ditto in the dedicated laying slot.
        const shiny = (G.penSupports?.() || []).some(x => x?.mon?.id === 132 && x.mon.shiny)
          || G.pensionDitto?.()?.shiny;
        return shiny ? (+G.support?.('eggs') || 1) : 1;
      } catch { return 1; }
    })();
    const twinRate = (() => {
      try {
        const G = NS.Game;
        const h = (G.penSupports?.() || []).find((x) => G.supportKey?.(x?.mon?.id) === 'hatch');
        if (!h) return 0;
        const rk = typeof G.supportRank === 'function' ? G.supportRank(h.mon) : (+h.mon.rank || 0);
        return typeof G.twinRate === 'function' ? (+G.twinRate(rk) || 0) : (+eggPension().SUPPORTS?.hatch?.two?.[rk] || 0);
      } catch { return 0; }
    })();
    // Gift eggs waiting for room in the incubator take the next numbers: the game places them before the daycare lays
    const giftEggIds = new Set(eggArr(NS.STORY?.CHAPTERS).flatMap(ch => eggArr(ch.steps)).flatMap(x =>
      x.kind === 'egg' ? [].concat(x.id) : Object.keys(x.loot || {}).filter(k => k.startsWith('egg:')).map(k => +k.slice(4))));
    const gifts = eggArr(p.wait).filter(entry => {
      const ids = entry?.id == null ? [] : [].concat(entry.id);
      return ids.length && ids.every(id => giftEggIds.has(+id));
    }).length, R = eggRates();
    return {
      save: s,
      server: serverRolls(),
      eggs,
      roll: (k, slot = 0) => NS.Game.fixedRoll('egg', k, slot),
      gifts,
      next: (eggCount(p.laid) ?? eggCount((+s.stats?.hatched || 0) + laid.length) ?? 0) + gifts,
      parents: eggLayers(s, mons),
      charges: +p.bx || 0,
      sd,
      twinRate,
      rates: R,
      tiers: [R.base * sd, R.base * R.berry * sd, R.parent * sd, R.parent * R.berry * sd],
      // A species counts by its national number, as the game's own check does
      isOpen: (id) => { const b = eggBase(id), n = NS.Game.DEX?.[b]?.num ?? b; return ranges.some(([a, z]) => n >= a && n <= z); },
    };
  }
const eggParentAt = (st, k) => (st.parents.length ? st.parents[Math.floor(st.roll(k, 1) * st.parents.length)] : null);
function eggSpeciesOf(st, pid, k = null) {
    const P = eggPension(), prevo = NS.Game.PREVO || {};
    let sp = P.LAYS?.[pid] ?? eggFormEgg(pid);
    if (sp == null) {
      sp = eggBase(pid);
      while (prevo[sp] && st.isOpen(prevo[sp].from)) sp = prevo[sp].from;
    }
    const spiky = P.SPIKY_PICHU;
    if (k !== null && spiky && sp === spiky.egg && eggArr(spiky.parents).includes(pid) && st.roll(k, 2) < spiky.rate) sp = spiky.form;
    return sp;
  }
function eggWillBeShiny(st, k, bx = null) {
    const p = eggParentAt(st, k), R = st.rates;
    if (!p) return false;
    const hasBx = bx == null ? (k - st.next < st.charges) : !!bx;
    return st.roll(k) < (p.shiny ? Math.max(R.parent, R.base) : R.base) * (hasBx ? R.berry : 1) * (st.sd || 1);
  }
const eggTier = (st, k) => { const r = st.roll(k); return st.tiers.findIndex((m) => r < m); };
const eggRateOf = (sp, bx, R = eggRates(), sd = 1) => Math.max(sp ? (+sp === 2 ? R.parent : R.old) : 0, R.base) * (bx ? R.berry : 1) * (+sd || 1);
const eggFormulaShiny = (st, e) => (Number.isInteger(e.k) ? st.roll(e.k) < eggRateOf(e.sp, e.bx, st.rates, e.sd || 1) : null);
function eggResult(st, e) {
    const locked = eggArr(eggPension().SHINY_LOCK).includes(+e.id);
    if (!locked && Number.isInteger(e.so)) return e.so === 1;
    if ('shiny' in e) return !!e.shiny;
    if (locked) return false;
    if (st.server && Number.isInteger(e.k)) return null;
    return eggFormulaShiny(st, e);
  }
function eggView() {
    const st = eggRead();
    if (!st) return null;
    const now = gameNow();
    const view = {
      server: st.server, next: st.next, gifts: st.gifts, charges: eggCount(st.charges) ?? 0,
      sd: st.sd || 1, twinRate: st.twinRate || 0,
      hatched: eggCount(+st.save.stats?.hatched), noParent: !st.parents.length,
      incubator: st.eggs.map((e) => {
        const hatchAt = +e.hatchAt || 0, span = hatchAt - (+e.laidAt || 0), left = Math.max(0, hatchAt - now);
        let two = null;
        if (e.two && typeof e.two === 'object') {
          const twinObj = { id: e.id, sp: e.sp, sd: e.sd || 1, k: e.two.k, bx: e.two.bx };
          if (Number.isInteger(e.two.so)) twinObj.so = e.two.so;
          if ('shiny' in e.two) twinObj.shiny = e.two.shiny;
          two = {
            k: Number.isInteger(e.two.k) ? e.two.k : null,
            bx: e.two.bx ? 1 : 0,
            shiny: eggResult(st, twinObj),
          };
        }
        return {
          k: Number.isInteger(e.k) ? e.k : null, id: e.id, left, ready: left <= 0,
          pct: span > 0 ? Math.max(0, Math.min(100, Math.round((1 - left / span) * 100))) : 100,
          sd: e.sd || 1,
          ...(e.hl ? { hl: e.hl } : {}),
          ...(two ? { two } : {}),
          shiny: eggResult(st, e),
        };
      }),
      nextEgg: null, later: [], tiers: st.server ? [] : st.tiers.map(() => null),
    };
    const oneOnly = eggArr(eggPension().ONE_ONLY || [17201]);
    const isTwin = (k, species) => st.twinRate > 0 && !oneOnly.includes(species) &&
      typeof NS.Game.fixedRoll === 'function' && NS.Game.fixedRoll('two', k) * 100 < st.twinRate;
    const stepEgg = (k, chg, isNext) => {
      const p = eggParentAt(st, k);
      if (!p) return null;
      const species = eggSpeciesOf(st, p.id, k);
      const bx1 = chg > 0 ? 1 : 0;
      const shiny1 = st.server ? null : !eggArr(eggPension().SHINY_LOCK).includes(species) && eggWillBeShiny(st, k, bx1);
      let two = null, nextK = k + 1, nextChg = Math.max(0, chg - bx1);
      if (isTwin(k, species)) {
        const k2 = k + 1, bx2 = nextChg > 0 ? 1 : 0;
        nextK = k + 2;
        nextChg = Math.max(0, nextChg - bx2);
        const R = st.rates;
        const shiny2 = st.server ? null : (eggArr(eggPension().SHINY_LOCK).includes(species) ? false : st.roll(k2) < (p.shiny ? Math.max(R.parent, R.base) : R.base) * (bx2 ? R.berry : 1) * (st.sd || 1));
        two = { k: k2, bx: bx2, shiny: shiny2 };
      }
      const row = {
        k, parent: p.id, ...(isNext ? { parentShiny: !!p.shiny } : {}), species,
        ...(st.sd > 1 ? { sd: st.sd } : {}),
        ...(two ? { two } : {}),
        ...(st.server ? (isNext ? { shiny: null } : {}) : { ...(isNext ? {} : { tier: eggTier(st, k) }), shiny: shiny1 }),
      };
      return { row, nextK, nextChg };
    };
    const first = stepEgg(st.next, st.charges, true);
    if (!first) return view;
    view.nextEgg = first.row;
    // The EGG_LATER eggs after the next one, counting steps, so even a huge egg number ends
    let curK = first.nextK, curChg = first.nextChg;
    for (let i = 1; i <= EGG_LATER; i++) {
      const step = stepEgg(curK, curChg, false);
      if (!step) break;
      view.later.push(step.row);
      curK = step.nextK;
      curChg = step.nextChg;
    }
    if (st.server) return view;
    // The first of each tier, in one pass ahead; counting steps, so even a huge egg number ends
    let k = st.next;
    for (let i = 0, left = view.tiers.length; left && i < EGG_SEARCH; i++) {
      const species = st.twinRate ? eggSpeciesOf(st, eggParentAt(st, k).id, k) : null;
      const nextK = k + (isTwin(k, species) ? 2 : 1);
      for (; k < nextK; k++) {
        const tier = eggTier(st, k);
        if (tier >= 0 && view.tiers[tier] == null) { view.tiers[tier] = k; left--; }
      }
    }
    return view;
  }
function towerEggPool(got = new Map()) {
    const G = NS.Game, C = NS.CONFIG, evolved = new Set(Object.values(NS.EVOLUTIONS || {}).flat().map((e) => e?.to));
    const regs = (NS.STORY?.REGIONS || []).filter((r) => Array.isArray(r.dex) && (r.key === 'kanto' || G.regionDone?.(r.key)));
    const barred = new Set([...(C.PENSION?.NO_EGG || []), ...(C.ONLINE_TRADE?.QUEST || [])]);
    const all = (NS.POKEDEX || []).filter((p) => G.DEX?.[p.id] && !p.legendary && !p.mythical && !evolved.has(p.id) && !barred.has(p.id)
      && regs.some((r) => p.id >= r.dex[0] && p.id <= r.dex[1])).map((p) => p.id);
    // Each home's shinies, as species and as families, with those the eggs before put there
    const home = (id) => G.nativeHome(id, undefined), pools = new Map();
    const pool = (h) => {
      if (!pools.has(h)) { const ids = [...G.famPool(h, true).map((m) => NS.FORMS?.baseOf?.(m.id) ?? m.id), ...(got.get(h) || [])]; pools.set(h, { ids: new Set(ids), roots: new Set(ids.map((id) => G.famRoot(id))) }); }
      return pools.get(h);
    };
    const fresh = all.filter((id) => !pool(home(id)).ids.has(id));
    const first = fresh.filter((id) => !pool(home(id)).roots.has(G.famRoot(id)));
    // Game.isDup holds a shiny a duplicate only when its home has one, so the third kind matters, and is asked, only when
    // every species' shiny is in its home
    const pick = first.length ? first : fresh.length ? fresh : all.filter((id) => !(got.get(home(id)) || []).includes(id) && !G.isDup({ id, shiny: true }, home(id)));
    return (pick.length ? pick : all.length ? all : [25]).slice().sort((a, b) => a - b);
  }
let towerCache = { stamp: '', list: null };
function towerEggs() {
    const G = NS.Game, S = G?.S;
    if (!S || serverRolls() || ['fixedRoll', 'famPool', 'famRoot', 'nativeHome', 'isDup'].some((k) => typeof G[k] !== 'function')) return null;
    const tw = S.tower && typeof S.tower === 'object' ? S.tower : {}, steps = NS.CONFIG?.TOWER?.STEPS || {};
    let week = null;
    try { week = NS.Tower?.weekKey?.() ?? null; } catch {}
    const paid = week ? Math.max(0, +tw.paid?.[week] || 0) : 0;
    const open = typeof week === 'string' && (!!G.regionDone?.('hoenn') || !!tw.ignoreLock) && !(steps.from && week < steps.from);
    const list = [...eggArr(tw.eggs).filter((e) => e && typeof e.w === 'string' && Number.isInteger(e.f)).map((e) => ({ w: e.w, f: e.f, won: true })),
      ...(open ? eggArr(steps.EGGS).filter((f) => Number.isInteger(f) && f > paid).map((f) => ({ w: week, f, won: false })) : [])];
    if (!list.length) return [];
    // What the list turns on, read cheaply: who you are, the eggs, how many Pokémon and shinies you have, the dex, the
    // regions completed; the rest (which home each shiny is in) every ten seconds
    const mons = eggArr(S.mons), done = (NS.STORY?.REGIONS || []).map((r) => (G.regionDone?.(r.key) ? 1 : 0)).join('');
    const stamp = JSON.stringify([trainerKey(), list, mons.length, mons.filter((m) => m?.shiny).length, Object.keys(S.dex || {}).length, done, Math.floor(Date.now() / 10000)]);
    if (towerCache.stamp === stamp) return towerCache.list;
    const got = new Map();
    const out = list.map((e) => {
      const pool = towerEggPool(got), id = pool[Math.floor(G.fixedRoll('tower', `${e.w}:${e.f}`) * pool.length)] || 25, h = G.nativeHome(id, undefined);
      got.set(h, [...(got.get(h) || []), id]);
      return { ...e, id };
    });
    towerCache = { stamp, list: out };
    return out;
  }
const UGC = () => NS.CONFIG?.UNDERGROUND;
const UG_GEODES = ['common', 'uncommon', 'rare', 'legendary', 'mega'];
const ugBand = (floor) => { let band = 0; UGC().LOOT.BANDS.forEach((from, i) => { if (floor >= from) band = i; }); return band; };
const ugMegaOpen = () => { try { return !!NS.Mega?.open?.(); } catch { return false; } };
function ugGeodeNext(tier, n) {
    const G = NS.Game, U = NS.Underground, C = UGC();
    if (!C || typeof G.fixedRoll !== 'function' || typeof U?.gemKinds !== 'function') return [];
    const kinds = U.gemKinds() || [], up = C.GEODE_UP || [], from = Math.max(0, Math.floor(+G.S.under?.opened?.[tier] || 0));
    const M = NS.Mega, S = C.MEGA_STONES, got = new Set(), out = [];
    const stones = tier === 4 && !!S && !!M?.byKey && ugMegaOpen() && !!G.regionDone?.('kalos');
    const kept = G.S.under?.stoneDry;
    let dry = !stones ? 0 : Number.isFinite(kept) ? kept : (S.KEYS || []).some((k) => M.found(k, false) || M.found(k, true)) ? 0 : Math.max(0, from - 1);
    const has = (k, shiny) => got.has(`${k}:${shiny}`) || !!M.found(k, shiny);
    for (let i = 0; i < n; i++) {
      const roll = (s) => G.fixedRoll('geode' + tier, from + i, s);
      let q = tier;
      while (q < 3 && roll(q) < (+up[q] || 0)) q++;
      while (q > 0 && !kinds[q]?.length) q--;
      if (!kinds[q]?.length) break;
      const g = { key: kinds[q][Math.floor(roll(9) * kinds[q].length)], tier: q, stone: null };
      const left = stones ? (S.KEYS || []).filter((k) => M.byKey[k] && !(has(k, false) && has(k, true))) : [];
      if (left.length && roll(20) >= pityChance(S.RATE, dry, S.PITY.FROM, S.PITY.STEP)) dry++;
      else if (left.length) {
        dry = 0;
        const k = left[Math.min(left.length - 1, Math.floor(roll(21) * left.length))];
        g.stone = { key: k, shiny: has(k, false) ? true : has(k, true) ? false : roll(22) < M.SHINY_FIRST };
        got.add(`${k}:${g.stone.shiny}`);
      }
      out.push(g);
    }
    return out;
  }
const ugBonus = (start) => (+UGC().START_BONUS?.[start] || 1) * (+UGC().LOOT_MULT || 1);
function ugState() {
    const C = UGC(), G = NS.Game, U = G?.S?.under;
    if (!C || !U || typeof U !== 'object' || Array.isArray(U)) return null;
    let day;
    try { day = NS.Underground.dayKey(G.time()); } catch { return null; }
    const fresh = U.day !== day, extra = Math.min(Math.max(0, Math.floor(+U.extra || 0)), C.SLOT_BUY.length);
    const slots = Array.isArray(U.slots) ? U.slots.filter((s) => s && typeof s === 'object') : [];
    const perDay = C.PER_BOUGHT.reduce((sum, x, i) => sum + (i < extra ? x : 0), C.PER_DAY), sent = fresh ? 0 : Math.max(0, +U.sent || 0);
    return {
      C, U, day, slots, perDay, sent, left: Math.max(0, perDay - sent), used: fresh ? {} : U.used || {},
      // Your deepest floor: U.best is, since v0.6.34, a record of the runs from 8 December 2026 on alone, U.top of all
      best: Math.max(+U.top || 0, +U.best || 0), miles: U.miles || {},
      bayCount: Math.max(C.SLOTS + extra, slots.length, ...slots.map((s) => (Number.isInteger(s.bay) ? s.bay : -1) + 1)),
    };
  }
const ugSeedNext = (st) => (Number.isInteger(st.U.n) && st.U.n >= 0 ? st.U.n : 0);
const ugStarts = (st) => [1, ...(st.C.START_FLOORS || []).filter((f) => st.best >= f)];
const ugTheme = (key) => UGC().THEMES.find((x) => x.key === key) || null;
function ugBays(st) {
    const next = st.U.next || {}, at = (b) => st.slots.find((s) => s.bay === b) || null, shown = (b) => at(b)?.theme || next[b] || null;
    const all = Array.from({ length: st.bayCount }, (_, b) => b);
    return all.map((b) => {
      const slot = at(b), key = ugTheme(next[b]) ? next[b] : null;
      const redraw = !slot && key != null && all.some((m) => m !== b && shown(m) === key && (at(m) || m < b));
      let prog = null;
      if (slot?.res) { try { prog = NS.Underground.progress(slot); } catch {} }
      return { bay: b, slot, prog, next: redraw ? null : key };
    });
  }
function ugLootPool() {
    const G = NS.Game, L = UGC().LOOT, S = G.S, U = S.under || {};
    const regionOk = (reg) => { try { return !!NS.STORY.regionUnlocked(reg, S.adv); } catch { return false; } };
    const itemOk = (id) => {
      if (id.endsWith('-stone') && !/^(fire|water|thunder|leaf|moon)-/.test(id)) return regionOk(id === 'sun-stone' ? 'johto' : 'sinnoh');
      const evos = Object.values(NS.EVOLUTIONS || {}).flatMap((list) => list.filter((e) => e.item === id));
      return !evos.length || evos.some((e) => regionOk(G.regionOfDex(e.to)));
    };
    const fam = (id) => G.famIds(id).some((m) => S.dex?.[m]);
    const fossils = Object.entries(L.FOSSILS).filter(([reg]) => regionOk(reg))
      .flatMap(([reg, list]) => list.filter(([id]) => !L.FOSSIL_AFTER?.includes(reg) || fam(id)).map(([id, lv]) => ({ id, lv, reg })));
    let arceus = false;
    try { arceus = !!NS.Underground.arceusOut(); } catch {}
    const mega = ugMegaOpen();
    const items = L.ITEMS.map((x) => ({ ...x, of: x.kind === 'item' ? (x.of || [x.id]).filter(itemOk) : x.kind === 'fossil' ? fossils : null }))
      .filter((x) => (!x.of || x.of.length) && (x.kind !== 'plate' || arceus) && (x.tier !== 4 || mega));
    const pending = new Set((Array.isArray(U.slots) ? U.slots : []).flatMap((s) => (s?.res?.loot || []).flat()).filter((x) => x?.k === 'plate').map((x) => x.type));
    const plates = Object.keys(L.PLATES).filter((p) => !U.plates?.[p] && !G.owns(NS.FORMS?.plateForm(p)) && !pending.has(p));
    return { items, plates };
  }
function ugGeodeW() {
    const U = UGC();
    return [0, 1, 2, 3, 4].map((t) => {
      if (t > 3) return +U.GEM_PRICE?.[4] || 0;
      let reach = 1, gems = 0;
      for (let k = t; k <= 3; k++) { const stay = k < 3 ? 1 - (+U.GEODE_UP?.[k] || 0) : 1; gems += reach * stay * (+U.GEM_PRICE?.[k] || 0); reach *= 1 - stay; }
      return gems;
    });
  }
let ugCache = { stamp: '', map: new Map() };
function ugExpect(start) {
    const U = NS.Game.S.under || {}, stamp = [Math.floor(Date.now() / 60000), ADV()?.unlocked, (U.slots || []).length, Object.keys(U.plates || {}).length, ugMegaOpen()].join('|');
    if (ugCache.stamp !== stamp) ugCache = { stamp, map: new Map() };
    if (ugCache.map.has(start)) return ugCache.map.get(start);
    const C = UGC(), L = C.LOOT, { items, plates } = ugLootPool(), W = ugGeodeW(), passes = 1 + Math.min(1, Math.max(0, ugBonus(start) - 1));
    const sum = [0, 0, 0, 0, 0], tiers = [], geodes = [], legend = [];
    let worth = 0, best = 0;
    const roll = (band, guard, count) => {
      const wOf = (x) => ((guard && x.g) ? x.g[band] : x.w[band]) || 0;
      const pool = items.filter((x) => wOf(x) > 0 && (!guard || x.guard)), all = pool.reduce((s, x) => s + wOf(x), 0);
      if (!all) return;
      const geo = pool.filter((x) => x.kind === 'geode'), geoAll = geo.reduce((s, x) => s + wOf(x), 0);
      const plate = plates.length ? pool.filter((x) => x.kind === 'plate').reduce((s, x) => s + wOf(x), 0) / all : 0;
      for (const x of geo) {
        const p = count * passes * (wOf(x) / all + (geoAll ? (plate * wOf(x)) / geoAll : 0));
        sum[x.tier] += p; worth += p * (W[x.tier] || 0); if (x.tier >= 3) best += p;
      }
    };
    for (let f = 1; f <= (+C.FLOORS || 1000); f++) {
      if (f >= start) {
        const band = ugBand(f);
        roll(band, false, L.WALL_ROLLS);
        if (C.GUARD_EVERY && f % C.GUARD_EVERY === 0) roll(band, true, L.GUARD_ROLLS);
      }
      tiers.push([...sum]); geodes.push(worth); legend.push(best);
    }
    const e = { start, tiers, geodes, legend };
    ugCache.map.set(start, e);
    return e;
  }
function ugGain(start, floors) {
    if (floors < start) return { legend: 0, geodes: 0, floors: 0 };
    const e = ugExpect(start), i = Math.min(floors, e.legend.length) - 1;
    return { legend: e.legend[i], geodes: e.geodes[i], floors: floors - start + 1 };
  }
const UG_LEGEND = 1000;
const UG_GEODE = 1e4;
const ugValue = (g) => (g.geodes + g.legend * UG_LEGEND) * UG_GEODE + g.floors;
function ugRun(r, floors, start, lent = null) {
    const sum = ugTally(Array.isArray(r?.loot) ? r.loot : [], floors), W = ugGeodeW(), g = [...sum.geodes];
    for (const p of sum.plates) if (Number.isInteger(p?.t) && p.t >= 0 && p.t < g.length) g[p.t]++;
    if (!ugMegaOpen()) g[4] = 0;
    const gain = floors < start ? { legend: 0, geodes: 0, floors: 0 } : { legend: g[3] + g[4], geodes: g.reduce((s, k, t) => s + k * (W[t] || 0), 0), floors: floors - start + 1 };
    return { floors, value: ugValue(gain), sum: lent ? ugPaid({ fb: ugShare(lent) }, sum) : sum };
  }
const ugShare = (m) => { try { return +NS.FriendLend.lootBonus(m) || 0; } catch { return 0; } };
const ugTimes = (s) => (s.fb > 0 && s.fb <= 0.5 ? 1 + s.fb : 1);
function ugPaid(s, sum) {
    const by = ugTimes(s), more = (n) => Math.round(n * by);
    if (by === 1) return sum;
    return { ...sum, money: more(sum.money), shards: more(sum.shards), items: Object.fromEntries(Object.entries(sum.items).map(([id, n]) => [id, more(n)])) };
  }
function ugTally(floors, to) {
    const sum = { money: 0, shards: 0, items: {}, geodes: [0, 0, 0, 0, 0], fossils: [], plates: [] };
    for (const list of floors.slice(0, Math.max(0, to))) {
      for (const x of list) {
        if (x.k === 'money') sum.money += x.n;
        else if (x.k === 'shards') sum.shards += x.n;
        else if (x.k === 'item') sum.items[x.id] = (sum.items[x.id] || 0) + 1;
        else if (x.k === 'geode') sum.geodes[x.t]++;
        else if (x.k === 'fossil') sum.fossils.push(x.id);
        else if (x.k === 'plate') sum.plates.push(x);
      }
    }
    return sum;
  }
function ugLoanUsage(st, reserved = []) {
    const fl = NS.Game.S.fl, used = new Set(reserved.map(m => m.uid));
    if (fl?.day === st.day) for (const [uid, flag] of Object.entries(fl.used || {})) if (flag) used.add(uid);
    const counts = new Map();
    for (const uid of used) {
      if (!uid.startsWith('f:')) continue;
      const from = uid.split(':')[1];
      counts.set(from, (counts.get(from) || 0) + 1);
    }
    return m => used.has(m.uid) || (counts.get(m.lent.from) || 0) >= 3;
  }
function ugPool(st, lent) {
    const G = NS.Game, out = [], themes = st.C.THEMES.map((x) => x.key);
    const unavailable = ugLoanUsage(st);
    const seen = new Set(st.slots.flatMap(s => [...(s.team || []), ...(s.mons || []).map(m => m?.uid)]));
    for (const mon of [...(G.S.mons || []), ...lent]) {
      if (!mon?.uid || st.used[mon.uid] || seen.has(mon.uid) || (mon.lent && unavailable(mon))) continue;
      if (!mon.lent) { try { if (NS.Underground?.godRest?.(mon)) continue; } catch {} }
      seen.add(mon.uid);
      try { if (G.can(mon, 'region', 'sinnoh')) continue; } catch { continue; }
      let stats = {};
      try { stats = G.statsOf(mon) || {}; } catch {}
      const power = Object.values(stats).reduce((s, v) => s + (+v || 0), 0);
      out.push({ mon, stats, power, kind: mon.lent ? 'lent' : G.beingOf(mon), fit: Object.fromEntries(themes.map((th) => [th, ugFit(mon, th)])) });
    }
    return out;
  }
const UG_STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const ugCovers = (q, p) => q.mon.id === p.mon.id && !(q.mon.lent && !p.mon.lent) && (+q.mon.level || 0) >= (+p.mon.level || 0) && UG_STATS.every((k) => (+q.stats[k] || 0) >= (+p.stats[k] || 0)) && NS.Game.holdsOne([q.mon.uid], p.mon);
const ugAhead = (q, p, j, i) => (!!q.mon.shiny !== !!p.mon.shiny ? !!q.mon.shiny : (+q.mon.xp || 0) > (+p.mon.xp || 0) || ((+q.mon.xp || 0) === (+p.mon.xp || 0) && j < i));
const ugField = (list) => list.filter((p, i) => !list.some((q, j) => j !== i && ugCovers(q, p) && (!ugCovers(p, q) || ugAhead(q, p, j, i))));
function ugFit(mon, th) {
    const chart = NS.TYPE_CHART || {}, mine = NS.Game.DEX?.[mon.id]?.types || [], theirs = ugTheme(th)?.types || [];
    if (!mine.length || !theirs.length) return 1;
    const eff = (a, d) => chart[a]?.[d] ?? 1;
    const hit = theirs.reduce((sum, d) => sum + Math.max(...mine.map((a) => eff(a, d))), 0) / theirs.length;
    const take = theirs.reduce((sum, a) => sum + mine.reduce((p, d) => p * eff(a, d), 1), 0) / theirs.length;
    return (hit + 0.5) / (take + 0.5);
  }
const UG_CANDS = 10;
const UG_ONE = 3;
const UG_FLOOR = 0.6;
const UG_SEEDS = 12;
const UG_KEEP = 3;
const UG_ROUNDS = 3;
const UG_STEP = 0.01;
const UG_XROUNDS = 4;
const UG_NUMS = 3;
const UG_FINAL = 4;
const UG_TRY = 2;
const UG_XSEEDS = [60, 12];
const UG_ALTS = [40, 3];
const ugOneX = (starts, later) => UG_XSEEDS[later] + UG_XROUNDS * 3 * UG_CANDS + (1 + UG_ALTS[later]) * starts.length;
const UG_BUSY = 1500;
const UG_REST = 400;
let ugInputAt = 0;
const ugTask = () => (globalThis.scheduler?.postTask ? globalThis.scheduler.postTask(() => {}, { priority: 'background' })
    : new Promise((resolve) => { const ch = new MessageChannel(); ch.port1.onmessage = () => { ch.port1.close(); resolve(); }; ch.port2.postMessage(null); }));
const UG_ENG_FIRST = 8;
const UG_ENG_EVERY = 50;
let ugEngOn = true;
let ugEngRuns = 0;
const ugPort = () => (ugEngOn ? btEngine()?.ugSim || null : null);
async function ugPlay(team, theme, start, n, eng = {}) {
    const sim = ugPort();
    if (team.some((m) => m.lent)) {
      try { return sim ? sim(team, theme, start, n, eng) : null; } catch (e) { ugEngOn = false; fault('port expedition', e); return null; }
    }
    if (!sim) return NS.Underground.simulate(team, theme, start, n);
    const k = ugEngRuns++;
    let r = null, tied = 0;
    try { r = sim(team, theme, start, n, eng); tied = eng.ties; } catch (e) { ugEngOn = false; fault('port expedition', e); }
    if (r && k >= UG_ENG_FIRST && k % UG_ENG_EVERY) return r;
    let game = await NS.Underground.simulate(team, theme, start, n);
    const apart = () => JSON.stringify(r) !== JSON.stringify(game);
    if (r && !tied && apart()) {
      for (const x of Object.keys(eng)) delete eng[x];
      r = sim(team, theme, start, n, eng);
      game = await NS.Underground.simulate(team, theme, start, n);
      if (apart()) { ugEngOn = false; fault('port expedition', 'ended apart from the game'); }
    }
    return game;
  }
const ugMonKey = (m) => { let s = ''; try { s = Object.values(NS.Game.statsOf(m, true) || {}).join('/'); } catch {} return `${m.uid}:${m.id}:${m.level}:${m.rank || 0}:${s}:${(m.ban || []).join('/')}`; };
async function ugSim(team, themeKey, start, n, job) {
    const ids = team.map(ugMonKey);
    const key = `${(job.exact ? ids : ids.sort()).join(',')}|${themeKey}|${start}|${n}`, memo = (job.memo ||= new Map());
    if (memo.has(key)) return memo.get(key);
    const rest = Math.abs(Date.now() - ugInputAt) < UG_BUSY ? Math.min(UG_REST, job.last || 0) : 0;
    if (rest) await new Promise((resolve) => setTimeout(resolve, rest));
    await ugTask();
    await simWait(job);
    if (job.stop) throw new Error('stopped');
    const at = Date.now();
    let r = null;
    try { r = await ugPlay(team, NS.Underground.themeOf(themeKey), start, n, (job.eng ||= {})); } catch (e) { fault('expedition', e); }
    job.last = Date.now() - at;
    job.done++;
    const floors = Math.max(0, Math.floor(+r?.floors || 0)), lent = team.find((m) => m.lent), out = job.exact ? ugRun(r, floors, start, lent) : floors;
    // A three with a friend's Pokémon counts a common geode less, so it goes only where it brings that much more than yours
    if (job.exact && lent) out.value -= UG_GEODE * (ugGeodeW()[0] || 1);
    memo.set(key, out);
    return out;
  }
const ugMean = (list) => list.reduce((sum, v) => sum + v, 0) / Math.max(1, list.length);
function ugThrees(list) {
    const out = [];
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) for (let c = b + 1; c < list.length; c++) out.push([list[a], list[b], list[c]]);
    return out;
  }
const ugCanGo = (ps) => ps.filter((p) => p.mon.lent).length < 2 && ps.filter((p) => NS.Game.isArceus?.(p.mon.id)).length < 2 && ps.every((p, i) => !NS.Game.holdsOne(ps.slice(0, i).map((q) => q.mon.uid), p.mon));
const ugLead = (ps) => [...ps].sort((a, b) => b.power - a.power || (a.mon.uid < b.mon.uid ? -1 : 1)).map((p) => p.mon);
async function ugTunnel(th, pool, starts, nums, job, find = true, later = 0) {
    const exact = !!job.exact, power = (p) => p.power, score = (p) => p.power * p.fit[th];
    const lead = exact ? ugLead : (ps) => ps.map((p) => p.mon);
    // Each three's floors by sample run, by its uids; and the threes searches found, which later searches start from
    const played = new Map(), found = [];
    const three = (ps) => {
      const key = ps.map((p) => p.mon.uid).sort().join('|');
      if (!played.has(key)) played.set(key, { ps, by: new Map() });
      return played.get(key);
    };
    const on = async (x, n) => { if (!x.by.has(n)) { const r = await ugSim(lead(x.ps), th, 1, n, job); x.by.set(n, exact ? r.value : r); } return x.by.get(n); };
    const mean = (x, ns) => ugMean(ns.map((n) => x.by.get(n)));
    // Of some threes, the UG_KEEP deepest on the first of some sample runs, played on the others too: the deepest on
    // average, of two as deep the deeper on the first
    const deepest = async (list, ns) => {
      const few = [...new Set(list)];
      for (const x of few) await on(x, ns[0]);
      few.sort((a, b) => b.by.get(ns[0]) - a.by.get(ns[0])).splice(UG_KEEP);
      for (const x of few) for (const n of ns.slice(1)) await on(x, n);
      return few.sort((a, b) => mean(b, ns) - mean(a, ns) || b.by.get(ns[0]) - a.by.get(ns[0]))[0] || null;
    };
    // The three going deepest on the sample runs among the Pokémon a set of uids leaves
    const look = nums.slice(0, UG_NUMS);
    const pick = async (taken, ns = look) => {
      const left = pool.filter((p) => !taken.has(p.mon.uid)), free = left.filter((p) => !p.mon.lent);
      const top = (list, f) => {
        const held = new Map(), out = [];
        for (const p of [...list].sort((a, b) => f(b) - f(a) || !!b.mon.shiny - !!a.mon.shiny)) {
          const n = (held.get(p.kind) || 0) + 1;
          if (n > UG_ONE) continue;
          held.set(p.kind, n);
          if (out.push(p) === UG_CANDS) break;
        }
        return out;
      };
      const floor = UG_FLOOR * Math.max(0, ...free.map(power)), sum = (f) => (ps) => ps.reduce((s, p) => s + f(p), 0);
      // Besides your candidates, the strongest here of those friends lend
      const cands = ugField([...new Set([...top(free, power), ...top(free.filter((p) => p.power >= floor), score), ...top(left.filter((p) => p.mon.lent), score)])]);
      // It starts from the threes found before and those already played on the first sample run that these Pokémon
      // make, and the UG_SEEDS new threes of the candidates strongest by either measure (UG_XSEEDS on a known seed)
      const seeds = [...new Set([...found, ...played.values()])].filter((x) => x.ps.every((p) => !taken.has(p.mon.uid)) && (found.includes(x) || x.by.has(ns[0])));
      const seen = new Set(seeds), all = ugThrees(cands).filter(ugCanGo);
      const byScore = [...all].sort((a, b) => sum(score)(b) - sum(score)(a)), byPower = [...all].sort((a, b) => sum(power)(b) - sum(power)(a));
      for (let i = 0, fresh = 0, most = exact ? UG_XSEEDS[later] : UG_SEEDS; fresh < most && i < all.length; i++) {
        for (const ps of [byScore[i], byPower[i]]) {
          const x = fresh < most && three(ps);
          if (x && !seen.has(x)) { seen.add(x); seeds.push(x); fresh++; }
        }
      }
      let cur = await deepest(seeds, ns);
      // Then each place of the deepest takes each other candidate
      for (let r = 0; cur && r < (exact ? UG_XROUNDS : UG_ROUNDS); r++) {
        const next = [];
        for (let i = 0; i < 3; i++) for (const p of cands) {
          if (cur.ps.includes(p)) continue;
          const ps = cur.ps.map((q, j) => (j === i ? p : q));
          if (ugCanGo(ps)) next.push(three(ps));
        }
        const won = await deepest(next, ns);
        if (!won || mean(won, ns) <= mean(cur, ns) * (exact ? 1 : 1 + UG_STEP)) break;
        cur = won;
      }
      // Then the UG_FINAL deepest threes of the Pokémon free on as many sample runs again, and the deeper half of them
      // on as many more
      const close = [...played.values()].filter((x) => x.ps.every((p) => !taken.has(p.mon.uid)) && ns.every((n) => x.by.has(n)))
        .sort((a, b) => mean(b, ns) - mean(a, ns)).slice(0, UG_FINAL);
      const more = nums.slice(0, 2 * UG_NUMS), most = nums.slice(0, 3 * UG_NUMS);
      for (const x of close) for (const n of more) await on(x, n);
      const last = close.sort((a, b) => mean(b, more) - mean(a, more) || mean(b, ns) - mean(a, ns)).slice(0, UG_FINAL / 2);
      for (const x of last) for (const n of most) await on(x, n);
      if (last.length) cur = last.sort((a, b) => mean(b, most) - mean(a, most) || mean(b, more) - mean(a, more))[0];
      if (cur && !found.includes(cur)) found.push(cur);
      // With the runs it was played on, the first ones: its start floor plays the rest; on a known seed with the UG_ALTS
      // threes of the Pokémon free that bring the most after it
      const out = (x) => ({ ps: [...x.ps].sort((a, b) => b.power - a.power), at: nums.filter((n) => x.by.has(n)).map((n) => x.by.get(n)) });
      const alts = exact && cur ? [...played.values()].filter((x) => x !== cur && x.by.has(nums[0]) && x.ps.every((p) => !taken.has(p.mon.uid))).sort((a, b) => b.by.get(nums[0]) - a.by.get(nums[0])).slice(0, UG_ALTS[later]) : [];
      return cur && { ...out(cur), alts: alts.map(out) };
    };
    // A three found, from the start floor you have opened bringing the most on average on the search's runs, then
    // played from there on all of them: each deeper start on the first run, the UG_TRY bringing the most there on the
    // search's others too
    const team = async (x) => {
      const mons = x.ps.map((p) => p.mon), gain = (s, at) => {
        const all = at.map((r) => ugGain(s, r)), mean = (k) => ugMean(all.map((g) => g[k]));
        return { legend: mean('legend'), geodes: mean('geodes'), floors: mean('floors') };
      };
      let best = { start: 1, at: x.at.slice(0, UG_NUMS) };
      best.gain = gain(1, best.at);
      const tried = [];
      for (const s of starts.slice(1)) {
        const r = await ugSim(mons, th, s, look[0], job);
        if (r < s) break;   // it falls on the floor it starts on: deeper starts are no better
        tried.push({ start: s, at: [r], gain: gain(s, [r]) });
      }
      tried.sort((a, b) => ugValue(b.gain) - ugValue(a.gain));
      for (const c of tried.slice(0, UG_TRY)) {
        for (const n of look.slice(1)) c.at.push(await ugSim(mons, th, c.start, n, job));
        c.gain = gain(c.start, c.at);
        if (ugValue(c.gain) > ugValue(best.gain)) best = c;
      }
      const at = best.start === 1 ? [...x.at] : [...best.at];
      for (const n of nums.slice(at.length)) at.push(await ugSim(mons, th, best.start, n, job));
      return { mons, start: best.start, nums, at, floors: Math.round(ugMean(at)), value: ugValue(gain(best.start, at)) };
    };
    // On a known seed: the three, and the others its search found (pick), from each start floor you have opened while it
    // gets past the floor it starts on; the run bringing the most (ugRun) is the team's, with its loot
    const teamExact = async (x) => {
      const n = nums[0];
      let best = null;
      for (const y of [x, ...(x.alts || [])]) {
        const mons = lead(y.ps);
        for (const start of starts) {
          const r = await ugSim(mons, th, start, n, job);
          if (!best || r.value > best.value) best = { mons, start, nums: [n], at: [r.floors], ...r };
          if (start > 1 && r.floors < start) break;   // it falls on the floor it starts on: deeper starts are no better
        }
      }
      return best;
    };
    const settle = exact ? teamExact : team;
    if (!find) return { top: null, pick, team: settle };
    // Its top: of two searches, the second among the Pokémon the first leaves, the three bringing more (ugValue). The
    // first plays its threes on UG_NUMS runs at first, so it may pass over one that brings more on all the sample runs.
    const first = await pick(new Set()), second = first && await pick(new Set(first.ps.map((p) => p.mon.uid)));
    const tops = [];
    for (const x of [first, second].filter(Boolean)) tops.push(await settle(x));
    tops.sort((a, b) => b.value - a.value);
    // With the search itself and the start floor's pick, for the plan's searches among the Pokémon other bays leave
    return { top: tops[0] || null, pick, team: settle };
  }
const UG_HOLD = 6;
function ugPlanned(st) {
    const out = (b) => (b.slot && !b.prog?.done ? +b.slot.end || 0 : 0);
    return ugBays(st).filter((b) => b.next).sort((a, b) => out(a) - out(b) || a.bay - b.bay).slice(0, Math.min(st.left, UG_HOLD));
  }
function ugSends(st, first) {
    const all = ugBays(st).map((b) => b.bay), sends = [...first], rounds = [];
    while (sends.length < st.left && all.length) {
      rounds.push(sends.length);
      for (const b of all) if (sends.length < st.left) sends.push(b);
    }
    return { sends, rounds };
  }
function ugOdds(st, sends, rounds = []) {
    const themes = st.C.THEMES.map((x) => x.key), bays = ugBays(st);
    const now = new Set(bays.flatMap((x) => [x.slot?.theme, x.next])), named = themes.filter((t) => now.has(t)), alike = themes.filter((t) => !now.has(t));
    const nameless = (t) => t?.[0] === '#';
    // The tunnels a draw can bring in a world, each with how many it stands for: the nameless ones no bay has are one more
    const draw = (w, ...lists) => {
      const had = [...new Set([...w.next, ...w.slot].filter(nameless))], left = alike.length - had.length;
      const all = [...[...named, ...had].map((t) => [t, 1]), ...(left ? [['#new', left]] : [])];
      for (let v = lists.length; v >= 0; v--) {
        const out = new Set(lists.slice(0, v).flat()), can = all.filter(([t]) => !out.has(t));
        if (can.length) return can;
      }
      return all;
    };
    // A world with its nameless tunnels told anew by the order they come in it, and what tells it from the others
    const told = (next, slot, p) => {
      const as = new Map(), tell = (t) => { if (nameless(t) && !as.has(t)) as.set(t, `#${as.size}`); return as.get(t) ?? t; };
      const w = { next: next.map(tell), slot: slot.map(tell), p };
      return [`${w.next}|${w.slot}`, w];
    };
    const count = (can) => can.reduce((s, [, n]) => s + n, 0);
    const others = (w, b) => w.next.map((_, o) => o).filter((o) => o !== b);
    const shown = (w, b) => others(w, b).map((o) => w.slot[o] || w.next[o]).filter(Boolean);
    const nexts = (w, b) => others(w, b).map((o) => w.next[o]).filter(Boolean);
    let worlds = [{ next: bays.map((x) => x.next), slot: bays.map((x) => x.slot?.theme || null), p: 1 }];
    return sends.map((b, k) => {
      const odds = new Map(), after = new Map();
      const add = ([id, w]) => { const had = after.get(id); if (had) had.p += w.p; else after.set(id, w); };
      if (rounds.includes(k)) {
        for (const w of worlds) add(told(w.next, w.slot.map(() => null), w.p));
        worlds = [...after.values()];
        after.clear();
      }
      for (const w of worlds) {
        const mine = w.next[b], clash = mine && others(w, b).some((o) => (w.slot[o] || w.next[o]) === mine && (w.slot[o] || o < b));
        const goes = mine && !clash ? [[mine, 1]] : draw(w, shown(w, b), nexts(w, b)), of = count(goes);
        for (const [go, m] of goes) {
          // One no bay has yet is told apart from another such drawn next
          const th = go === '#new' ? '#go' : go, p = (w.p * m) / of, slot = w.slot.map((x, o) => (o === b ? th : x)), to = { next: w.next, slot };
          for (const t of nameless(th) ? alike : [th]) odds.set(t, (odds.get(t) || 0) + (nameless(th) ? p / alike.length : p));
          const can = draw(to, [th], shown(to, b), nexts(w, b)), all = count(can);
          for (const [nt, n] of can) add(told(w.next.map((x, o) => (o === b ? nt : x)), slot, (p * n) / all));
        }
      }
      worlds = [...after.values()];
      const share = (p) => Math.round(p * 1e6);
      return [...odds].sort((x, y) => share(y[1]) - share(x[1]) || themes.indexOf(x[0]) - themes.indexOf(y[0]));
    });
  }
const UG_DAY = 3;
async function ugDayPlan(st, pool, starts, n0, job) {
    const planned = ugPlanned(st), B = planned.length;
    if (!B) return null;
    const sims = (list) => list.reduce((sum, r) => sum + ugOneX(starts, r.odds ? 1 : 0), 0), least = UG_GEODE * (ugGeodeW()[0] || 1), byUid = new Map(pool.map((p) => [p.mon.uid, p]));
    // Each run left today: its number, its bay, the tunnel it is planned in (th) and, past the first round, those it may
    // go to (odds)
    const runs = Array.from({ length: st.left }, (_, k) => ({ n: n0 + k, bay: planned[k]?.bay ?? null, th: planned[k]?.next ?? null, odds: null, round: 1, team: null }));
    // The bays the plan leaves out, each to its known tunnel
    const spare = ugBays(st).filter((b) => b.next && !planned.some((p) => p.bay === b.bay)).map((b) => ({ bay: b.bay, th: b.next }));
    const lay = () => {
      const { sends, rounds } = ugSends(st, runs.slice(0, B).map((r) => r.bay)), odds = ugOdds(st, sends, rounds);
      let had = [];
      for (let k = B; k < runs.length; k++) {
        if (rounds.includes(k)) had = [];
        const [th] = odds[k].find(([t]) => !had.includes(t)) || odds[k][0];
        had.push(th);
        Object.assign(runs[k], { bay: sends[k], th, odds: odds[k], round: 1 + rounds.filter((i) => i <= k).length });
      }
    };
    // A run's search, by its number and tunnel
    const searches = new Map();
    const search = (r) => {
      const id = `${r.n}|${r.th}`;
      if (!searches.has(id)) searches.set(id, ugTunnel(r.th, pool, starts, [r.n], job, false, r.odds ? 1 : 0));
      return searches.get(id);
    };
    // The Pokémon the other runs take, and those of friends the game lends no more once theirs have gone: one friend
    // lends three a day (since v0.6.312), but offers three more when their list changes after some went
    const taken = (r) => {
      const mons = runs.flatMap((x) => (x !== r && x.team ? x.team.mons : [])), gone = mons.filter((m) => m.lent), out = new Set(mons.map((m) => m.uid));
      const godUsed = new Set(mons.filter((m) => !m.lent && NS.Game.isArceus?.(m.id)).map((m) => (m.shiny ? '1' : '0')));
      if (godUsed.size) {
        for (const { mon } of pool) if (!mon.lent && NS.Game.isArceus?.(mon.id) && godUsed.has(mon.shiny ? '1' : '0')) out.add(mon.uid);
      }
      if (gone.length) {
        const free = new Set(lendable('sinnoh', gone).map((m) => m.uid));
        const unavailable = ugLoanUsage(st, gone);
        for (const { mon } of pool) if (mon.lent && (!free.has(mon.uid) || unavailable(mon))) out.add(mon.uid);
      }
      return out;
    };
    const find = async (r) => { const s = await search(r), got = await s.pick(taken(r)); return got && s.team(got); };
    const settle = async (r, mons) => (await search(r)).team({ ps: mons.map((m) => byUid.get(m.uid)) });
    const ids = (t) => t.mons.map((m) => m.uid).join();
    const movable = (r) => r.round === 1;
    const trade = async (reorder) => {
      for (let round = 0; round < UG_DAY; round++) {
        const moved = new Set(), tried = new Set();
        for (;;) {
          const have = runs.filter((r) => r.team), mine = reorder ? have.filter(movable) : [], firsts = have.filter(movable).length;
          const swaps = 9 * (firsts * (have.length - firsts) + (firsts * (firsts - 1)) / 2);
          job.total = Math.max(job.total, job.done + 2 * have.length * have.length + 4 * mine.length * (mine.length + spare.length) + 2 * swaps);
          let best = null;
          // A move: each run's bay, tunnel and team after it, and the spare bay the first trades with
          const offer = async (list, s = null) => {
            const id = list.map((x) => `${x.r.n}:${x.bay}:${ids(x.t)}`).join('|') + (s ? `|${s.bay}` : '');
            if (tried.has(id)) return;
            let gain = 0;
            for (const x of list) gain += (await ugSim(x.t.mons, x.th, x.t.start, x.r.n, job)).value - x.r.team.value;
            if (gain >= least && (!best || gain > best.gain)) best = { id, gain, list, s };
          };
          for (let i = 0; i < have.length; i++) for (let j = i + 1; j < have.length; j++) {
            const a = have[i], b = have[j];
            await offer([{ r: a, bay: a.bay, th: a.th, t: b.team }, { r: b, bay: b.bay, th: b.th, t: a.team }]);
            if (mine.includes(a) && mine.includes(b)) for (const [ta, tb] of [[a.team, b.team], [b.team, a.team]]) await offer([{ r: a, bay: b.bay, th: b.th, t: ta }, { r: b, bay: a.bay, th: a.th, t: tb }]);
            // One Pokémon each way, each run keeping its bay and start floor: one a run does about as well without may
            // bring more on another
            if (!movable(a) && !movable(b)) continue;
            const swap = (t, out, into) => t.mons.map((m) => byUid.get((m === out ? into : m).uid));
            for (const p of a.team.mons) for (const q of b.team.mons) {
              const pa = swap(a.team, p, q), pb = swap(b.team, q, p);
              if (ugCanGo(pa) && ugCanGo(pb)) await offer([{ r: a, bay: a.bay, th: a.th, t: { mons: ugLead(pa), start: a.team.start } }, { r: b, bay: b.bay, th: b.th, t: { mons: ugLead(pb), start: b.team.start } }]);
            }
          }
          for (const a of mine) for (const s of spare) await offer([{ r: a, bay: s.bay, th: s.th, t: a.team }], s);
          if (!best) break;
          tried.add(best.id);
          const { list, s } = best, was = list.map((x) => ({ bay: x.r.bay, th: x.r.th, value: x.r.team.value }));
          if (s) [s.bay, s.th] = [list[0].r.bay, list[0].r.th];
          for (const x of list) [x.r.bay, x.r.th] = [x.bay, x.th];
          const got = [];
          for (const x of list) got.push(await settle(x.r, x.t.mons));
          if (got.reduce((sum, t, i) => sum + t.value - was[i].value, 0) < least) {
            list.forEach((x, i) => { [x.r.bay, x.r.th] = [was[i].bay, was[i].th]; });
            if (s) [s.bay, s.th] = [list[0].bay, list[0].th];
            continue;
          }
          list.forEach((x, i) => { x.r.team = got[i]; moved.add(x.r); });
        }
        if (!moved.size) return;
        job.total = Math.max(job.total, job.done + sims([...moved]));
        for (const r of moved) {
          const t = await find(r);
          if (t && t.value > r.team.value) r.team = t;
        }
      }
    };
    lay();
    job.total = job.done + sims(runs);
    for (const r of runs) r.team = await find(r);
    await trade(true);
    if (st.left > B) {
      const was = runs.map((r) => r.th);
      lay();
      const redo = runs.filter((r, k) => r.th !== was[k]);
      if (redo.length) {
        job.total = Math.max(job.total, job.done + sims(redo));
        for (const r of redo) {
          if (r.team) r.team = await settle(r, r.team.mons);
          const t = await find(r);
          if (t && (!r.team || t.value > r.team.value)) r.team = t;
        }
        await trade(false);
      }
    }
    const steps = runs.slice(0, B).map((r) => {
      const t = r.team;
      return { bay: r.bay, th: r.th, k: t ? 0 : null, mons: t?.mons || null, start: t?.start || 1, floors: t?.floors || 0, seed: r.n, sum: t?.sum || null };
    });
    const later = [], told = runs.slice(B).filter((r) => r.team);
    job.total = Math.max(job.total, job.done + told.reduce((sum, r) => sum + r.odds.length, 0));
    for (const { n, round, bay, odds, team } of told) {
      const { mons, start } = team, geodes = [0, 0, 0, 0, 0];
      let floors = 0;
      for (const [th, p] of odds) {
        const r = await ugSim(mons, th, start, n, job);
        floors += p * r.floors;
        r.sum.geodes.forEach((g, i) => { geodes[i] += p * g; });
      }
      later.push({ seed: n, round, bay, odds, mons, start, floors: Math.round(floors), geodes });
    }
    return { steps, later };
  }
const ugTeamKey = (bay) => `under:${bay}`;
const ugTeamOf = (bay) => { const team = NS.Game.S.eventTeams?.[ugTeamKey(bay)]; return Array.isArray(team) ? team : []; };
function ugLootOf(v) {
    const out = {}, plain = (x) => typeof x === 'object' && !Array.isArray(x), ok = (n) => Number.isInteger(n) && n >= 0;
    if (!v || !plain(v)) return null;
    for (const k of ['m', 's']) if (v[k]) { if (!ok(v[k])) return null; out[k] = v[k]; }
    for (const [k, id] of [['i', /^[\w-]+$/], ['f', /^\d+\*?$/], ['p', /^\w+$/]]) {
      const list = plain(v[k] ?? {}) ? Object.entries(v[k] ?? {}) : [['', -1]];
      if (!list.every(([x, n]) => id.test(x) && ok(n) && (k !== 'p' || n < UG_GEODES.length))) return null;
      if (list.length) out[k] = Object.fromEntries(list);
    }
    return out;
  }
function ugTop(s) {
    const C = UGC(), r = s.res, at = Array.isArray(r.at) ? r.at : [], from = Math.max(1, s.from || 1);
    const gap = (f) => Math.floor(C.FLOOR_EXTRA + (NS.Underground.wallMs(0, from, f) / C.WALL_SLOW[0]) * Math.min(...C.WALL_SLOW) / C.STEP_MS);
    let top = Math.max(0, Math.min(Math.floor(+r.floors || 0), C.FLOORS, at.length));
    for (let f = from; f <= top; f++) if (!(at[f - 1] - (f > from ? at[f - 2] : 0) >= gap(f))) { top = f - 1; break; }
    return top;
  }
function ugFloors(s) {
    const r = s?.res;
    if (!r || !Array.isArray(s.mons) || (!r.floors && r.steps > 2e5)) return null;
    const p = NS.Underground.progress(s), floors = p?.done ? Math.min(p.floor, ugTop(s)) : null;
    return Number.isInteger(floors) && floors >= 0 ? floors : null;
  }
function ugSettled(s) {
    const floors = ugFloors(s);
    return floors == null || s.mons.some((m) => !m?.lent && NS.Game.getMon(m?.uid)) ? null : floors;
  }
const FOSSIL_SCAN = 50000;
const fossilCache = new Map();
function fossilShiny(st) {
    const G = NS.Game;
    if (typeof G.fixedRoll !== 'function') return null;
    const out = st.slots.flatMap((s) => {
      if (!s.res || !Array.isArray(s.res.loot)) return [];
      let floors = 0;
      try { floors = NS.Underground.progress(s)?.done ? ugSettled(s) ?? 0 : ugTop(s); } catch {}
      return s.res.loot.slice(0, floors).flat().filter((x) => x?.k === 'fossil');
    });
    let pool = [];
    try { pool = ugLootPool().items.filter((x) => x.kind === 'fossil').flatMap((x) => x.of); } catch {}
    const byRate = new Map();
    for (const reg of new Set([...pool, ...out].map((x) => x.reg))) { const r = shinyBase(reg); if (r > 0) byRate.set(r, [...(byRate.get(r) || []), reg]); }
    const n = Number.isFinite(G.S.fossilN) ? G.S.fossilN : 0, who = trainerKey();
    const groups = [...byRate].sort((a, b) => b[0] - a[0]).map(([rate, regs]) => {
      const key = `${who}|${n}|${rate}`;
      if (!fossilCache.has(key)) {
        let k = null;
        try { for (let i = 0; i < FOSSIL_SCAN; i++) if (G.fixedRoll('fossil', n + i) < rate) { k = i + 1; break; } } catch {}
        if (fossilCache.size > 30) fossilCache.clear();
        fossilCache.set(key, k);
      }
      return { rate, regs, k: fossilCache.get(key) };
    }).filter((x) => x.k);
    return groups.length ? { n, out: out.length, groups } : null;
  }
function ugLoot({ sum, p }, { money, shards, items }, shinies = []) {
    const f = {};
    for (const id of sum.fossils) { const i = shinies.indexOf(id), k = i < 0 ? id : `${id}*`; if (i >= 0) shinies.splice(i, 1); f[k] = (f[k] || 0) + 1; }
    return ugLootOf({ m: money, s: shards, i: items, f, p });
  }
const BT_SCREEN = 4;
const BT_CONFIRM = 24;
const BT_KEEP = 3;
const BT_CANDS = 10;
const BT_ROUNDS = 4;
const BT_CAP = 30000;
const BT_FINAL = 60;
const BT_MS = 15000;
const BT_PROBE_AT = 200;
const BT_PROBE = 60;
const BT_HARD = 4;
const btSeq = (from, n) => Array.from({ length: n }, (_, k) => from + k);
const BT_CANDY_SCREEN = 3;
const BT_CANDY_CONFIRM = 6;
const BT_CANDY_CANDS = 4;
const BT_CANDY_FINAL = 12;
const BT_TOP = 1000;
const BT_TOWER_MIN = 4;
const BT_TOWER_RUNS = 30;
const BT_TOWER_BAN_MIN = 8;
const BT_TOWER_BAN_SURE = 1;
const BT_FASTER = 0.97;
const btFarmed = (f) => f.kind === 'mch' || f.kind === 'zone' || f.kind === 'wbz' || (f.kind === 'gym' && !f.next);
const btWonSteps = (rs) => { const won = rs.filter((r) => r.win && r.steps > 0); return won.length ? won.reduce((s, r) => s + r.steps, 0) / won.length : Infinity; };
const BT_CHROMA = 6;
const BT_MCAP = 7;
let btJob = null;
const btMegaPick = {};
const btZone = (f) => f.kind === 'zone' || f.kind === 'elite' || f.kind === 'mraid' || f.kind === 'mch' || f.kind === 'wbz';
const btElite = (f) => f.kind === 'elite' || f.kind === 'mraid';
const btFightTier = (f) => (f.tier === BT_CHROMA ? 5 : f.tier === BT_MCAP ? 1 : f.tier);
const BT_TURN = 30;
let btTurnAt = 0;
const btYield = async () => { await ugTask(); if (btJob) await simWait(btJob); btTurnAt = Date.now(); };
const btDue = () => Math.abs(Date.now() - btTurnAt) > BT_TURN;
const btClock = () => Date.now() - (btJob?.held || 0);
function btTierOf(z) {
    const LZ = NS.LegendZones;
    if (z.chromaOf != null) return LZ.chromaStage?.(z.id) === 2 ? BT_CHROMA : 0;
    const tier = (LZ.eliteBest(z.id) || 0) + 1;
    if ((NS.CONFIG.ELITE?.TIERS || []).includes(tier)) return tier;
    return LZ.chromaStage?.(z.id) === 2 ? BT_CHROMA : 0;
  }
const btTierKey = (tier, chroma) => (tier === BT_CHROMA ? `c${chroma}` : tier);
const btMegaKey = (id, week, tier, ahead) => `mraid:${id}:${week}:${btTierKey(tier, tier === BT_CHROMA ? 2 : 0)}${ahead ? ':ahead' : ''}`;
function btFights() {
    const LZ = NS.LegendZones, adv = ADV(), list = [];
    if (!LZ?.ZONES || !adv) return list;
    const tiers = NS.CONFIG.ELITE?.TIERS || [];
    // Asked on a copy (zoneRead), as an Elite tier's shown and open ask the zone's state too
    try {
      zoneRead(() => {
        for (const z of [...LZ.ZONES, ...(LZ.ROAM_ZONES || [])]) {
          if (z.wb) continue;
          try {
            // A legend still to catch in a region reached; an Elite tier needs the legend caught, so its region was reached
            const st = LZ.state(z), tier = btTierOf(z), chroma = tier === BT_CHROMA ? LZ.chromaStage(z.id) : 0;
            if (!z.roam && regionOpen(z.region) && (st === 'open' || st === 'closed' || st === 'sealed')) list.push({ kind: 'zone', key: `zone:${z.id}`, id: z.id, reg: z.region, foe: zoneFoe(z) ?? z.id, state: st, team: `zone:${z.id}` });
            if (tier && (z.chromaOf != null || LZ.eliteShown(z))) list.push({ kind: 'elite', key: `elite:${z.id}:${btTierKey(tier, chroma)}`, id: z.id, reg: z.region, foe: LZ.eliteFoe(z) ?? z.id, tier, chroma, shut: z.chromaOf == null && !LZ.eliteOpen(z), team: `zone:${z.id}` });
          } catch {}
        }
      });
    } catch {}
    // Each roaming legend still free, in the chapter the save has it in (while it moves, the one it leaves); keyed by its
    // id, so what was worked out stays once it has moved
    for (const r of roamList()) {
      const ch = r.at?.ch;
      if (!r.caught && Number.isInteger(ch) && ch >= 0 && ch <= (adv.unlocked | 0) && regionOpen(regionOfCh(ch))) list.push({ kind: 'roam', key: `roam:${r.id}`, id: r.id, reg: regionOfCh(ch), foe: r.id, ch, at: r.at });
    }
    // The week's Legendary Mega Raid while the game lets it be fought (Tuesdays, once Kalos's League is won and its
    // base Pokémon owned) and, on the days between, the next one once the game names it (MegaRaid.next, as its Event
    // page does), ahead of its day as that day would let it be fought: at the step picked on its card (btMegaPick), else
    // the one the game has it at (MegaRaid.nextStep: its capture step until the Mega is caught, then its next tier, then
    // its ✦), kept for its place among the Events below; and each chapter's Mega Raid up now or within 24 hours in a
    // chapter reached, with its boss as the game draws it: the ones up now first, then by when they next come. Asked on
    // a deep copy of the save's Mega records, which these modules' getters set up in the save the first time and fill in
    // below the top level.
    const MR = NS.MegaRaid, MC = NS.MegaChapters, weekly = [];
    if (MR || MC) {
      try {
        const S = NS.Game.S, copy = (v) => (v == null ? v : JSON.parse(JSON.stringify(v))), raids = [];
        NS.Game.sandbox({ ...S, mega: copy(S.mega), megaRaid: copy(S.megaRaid) }, () => {
          const next = MR?.closed() ? MR.next() : null;
          const nextIds = Array.isArray(next?.bosses) ? next.bosses : (next?.boss != null ? [next.boss] : []);
          const liveIds = !next && typeof MR?.bosses === 'function' ? MR.bosses() : null;
          for (const z of MR ? LZ.MEGA_ZONES || [] : []) {
            const step = MR.nextStep(z.id), ahead = nextIds.includes(z.id);
            const active = ahead ? MR.unlocked() && MR.ready(z.id) : (liveIds ? liveIds.includes(z.id) && MR.open(z.id) : MR.open(z.id));
            if (!step || !active) continue;
            const tier = btMegaPick[z.id] || step, week = ahead ? next.week : MR.weekKey();
            weekly.push({ kind: 'mraid', key: btMegaKey(z.id, week, tier, ahead), id: z.id, reg: z.region, foe: LZ.eliteFoe(z) ?? z.id, tier, chroma: tier === BT_CHROMA ? 2 : 0, week, ...(ahead ? { ahead, at: MR.weekEnds() } : {}), team: `zone:${z.id}` });
          }
          for (const r of MC?.RAIDS || []) {
            const st = raidState(r.key), up = MC.active(r.key);
            if (!up && st.k !== 'now' && st.k !== 'next') continue;
            const id = MC.zoneId(r.key), z = LZ.get(id), foe = z && MC.foe(r.key);
            if (foe) raids.push({ kind: 'mch', key: `mch:${r.key}:${foe.shiny ? 's' : ''}`, id, reg: z.region, foe: foe.id, shiny: !!foe.shiny, level: foe.level, mch: r.key, ch: MC.chapterOf(r.key), trainer: r.trainer || null, up, at: up ? null : st.at ?? null, until: st.until ?? null, team: `zone:${id}` });
          }
        });
        list.push(...raids.sort((a, b) => (a.up ? 0 : 1) - (b.up ? 0 : 1) || (a.at ?? 0) - (b.at ?? 0)));
      } catch {}
    }
    for (const r of NS.STORY.REGIONS || []) {
      try {
        const tier = (LZ.leagueBest(r.key) || 0) + 1;
        if (tiers.includes(tier) && LZ.leagueOpen(r.key)) list.push({ kind: 'league', key: `league:${r.key}:${tier}`, reg: r.key, tier, team: `league:${r.key}` });
      } catch {}
    }
    list.push(...btGymList(adv));
    // Arceus while its shield can be hit, then its capture fight until caught, today's raids and the week's Legendary
    // Mega Raid
    try { const w = btWorldBoss(); if (w) list.push(w); } catch {}
    try { list.push(...btRaidDays()); } catch {}
    list.push(...weekly);
    // The Candy Factory and the Pokéblock boss once open, with today's type or boss as the game loaded it (none before
    // it has); its plays today out of those a day (dailyRuns) and the record read from the save
    try {
      const CR = NS.CandyRun, S = NS.Game.S;
      if (CR?.unlocked()) { const day = CR.today(); list.push({ kind: 'candy', key: `candy:${day?.day || ''}`, team: CR.TEAM_KEY, day, from: 1, ...dailyRuns(NS.CONFIG.CANDY_RUN, S.candy, day), best: +S.candy?.best || 0 }); }
    } catch {}
    try {
      const BB = NS.BlocBoss;
      if (BB?.unlocked()) { const day = BB.today(); list.push({ kind: 'bloc', key: `bloc:${day?.day || ''}`, team: BB.TEAM_KEY, day, ...dailyRuns(NS.CONFIG.BLOC_BOSS, NS.Game.S.bloc, day) }); }
    } catch {}
    // The Battle Tower once open (Hoenn beaten), with this week's record and the run under way read from the save as it
    // stands: the Tower's own getters would set their record up in the save
    try {
      const TW = NS.Tower, S = NS.Game.S, week = TW?.weekKey();
      if (week && typeof TW.finish === 'function' && (NS.Game.regionDone('hoenn') || S.tower?.ignoreLock)) {
        list.push({ kind: 'tower', key: `tower:${week}`, week, best: S.tower?.best?.week === week ? +S.tower.best.floor || 0 : 0, floor: S.tower?.run?.week === week ? +S.tower.run.floor || 1 : 0 });
      }
    } catch {}
    return list;
  }
function dailyRuns(cfg, rec, day) {
    let per = 1;
    for (const r of cfg?.MORE || []) { try { if (NS.Game.regionDone(r)) per++; } catch {} }
    const runs = day && rec?.played === day.day ? +(rec.runs ?? 1) || 0 : 0;
    return { runs, per, played: !!day && runs >= per };
  }
const BT_GYMS = 3;
const BT_LOOPS = { kanto: 'xp', unova: 'both', kalos: 'money' };
function btGymCap(ch) {
    const ST = NS.STORY, top = NS.CONFIG.MAX_LEVEL || 100;
    try {
      const at = ST.nextGymOf(regionOfCh(ch), { ...ADV(), unlocked: ch }) ?? ch, c = ST.aceOf(at) != null ? +ST.capOf(at) : NaN;
      return Number.isFinite(c) ? Math.min(top, c) : top;
    } catch { return top; }
  }
const btBossOf = (ch) => { const steps = (NS.STORY.CHAPTERS[ch]?.steps || []).filter((s) => s.kind === 'trainer' || s.kind === 'static'); return steps.find((s) => s.chapterBoss) || steps.at(-1) || null; };
const gymBeaten = (adv, ch, gym) => !!(gym.badge && adv.badges?.includes(gym.badge)) || !!adv.paidLeaders?.[`${ch}:${gym.leader}`] || !!adv.gyms?.[ch]?.[gym.leader]?.w;
function btGymList(adv) {
    const CH = NS.STORY.CHAPTERS || [], here = adv.chapter | 0, top = adv.unlocked | 0, out = [];
    const gymsOf = (ch) => (CH[ch]?.steps || []).filter((s) => s.kind === 'gym'), gymOf = (ch) => gymsOf(ch)[0] || null;
    const league = (ch) => { try { return NS.STORY.leagueOf(ch) || null; } catch { return null; } };
    const add = (ch, next, best = null) => {
      const gym = gymNow(gymOf(ch)), boss = gym ? null : btBossOf(ch), way = league(ch) || [ch];
      if (!gym && !boss) return false;
      out.push({ kind: 'gym', key: `gym:${ch}${next ? '' : ':again'}`, ch, from: way[0], reg: regionOfCh(ch), gym, boss, here: next ? ch === here : way.includes(here), next, best, cap: next ? btGymCap(ch) : null });
      return true;
    };
    const reg = regionOfCh(top);
    let lg = reg && regionOpen(reg) ? league(top) : null;
    try { if (lg && NS.Game.regionDone(reg)) lg = null; } catch {}
    if (lg) for (const ch of lg) add(ch, true);
    else {
      for (let ch = top, n = 0; ch < CH.length && n < BT_GYMS; ch++) {
        const reg = regionOfCh(ch), gyms = gymsOf(ch);
        if (!reg || !regionOpen(reg)) break;
        if (gyms.length && gyms.every((g) => gymBeaten(adv, ch, g))) continue;
        if (add(ch, true)) n++;
      }
    }
    const done = !out.length, at = league(here)?.at(-1) ?? here;
    if (done) for (const [reg, best] of Object.entries(BT_LOOPS)) {
      const ch = NS.STORY.chaptersOf(reg).at(-1);
      if (ch <= top && regionOpen(reg)) add(ch, false, best);
    }
    if ((done || here < top) && regionOpen(regionOfCh(here)) && !lg?.includes(here) && !out.some((f) => f.ch === at) && add(at, false)) out.unshift(out.pop());
    return out;
  }
const btDaily = (f) => f.kind === 'bloc' || f.kind === 'candy';
const btCan = (f, m) => { try { return f.kind === 'raid' || f.kind === 'wb' || (btDaily(f) ? !!(f.kind === 'bloc' ? NS.BlocBoss : NS.CandyRun).allowed(m) : NS.Game.can(m, btZone(f) ? 'zone' : 'region', btZone(f) ? f.id : f.reg) == null); } catch { return false; } };
const btSize = (f) => (f.kind === 'bloc' ? NS.CONFIG.BLOC_BOSS?.TEAM : f.kind === 'candy' ? NS.CONFIG.CANDY_RUN?.TEAM : 0) || NS.CONFIG.TEAM_SIZE || 6;
function btFits(f, uids, box = null) {
    const G = NS.Game, check = () => (btElite(f) || f.kind === 'league' ? G.eliteTeam(uids).length === uids.length
      : uids.every((u, i) => !G.holdsOne(uids.slice(0, i), G.getMon(u))) && (f.kind !== 'raid' || uids.filter((u) => !NS.FriendLend.isCopy(u) && G.isLegend(G.getMon(u).id)).length <= NS.CONFIG.RAID.LEGENDS));
    const S = G.S;
    if (f.kind !== 'raid' && uids.filter((u) => G.getMon(u)?.lent).length > 1) return false;
    if (box) return G.sandbox({ ...S, mons: box }, check);
    if (uids.every((u) => G.getMon(u))) return check();
    // The rules look their Pokémon up in the box: with one out on an expedition they are asked in the game's sandbox, on
    // a copy of the save holding those out too
    return G.sandbox({ ...S, mons: [...S.mons, ...btAwayMons()] }, check);
  }
const btOnRun = (f) => f.kind === 'gym' || f.kind === 'roam';
const btMainTeam = (reg) => { const G = NS.Game, S = G.S, L = S.link; return L && reg && G.sideOf(reg) !== L.side ? L.stash.team : S.team; };
function btHeld(f) {
    const G = NS.Game, S = G.S, has = (u) => !!G.getMon(u);
    if (f.kind === 'raid') {
      return G.sandbox({ ...S, eventTeams: { ...S.eventTeams, [f.team]: [...(S.eventTeams?.[f.team] || [])] } },
        () => [...NS.Raids.mine(f.reg).slice(0, NS.CONFIG.RAID.MINE), ...NS.Raids.lentOf(f.reg)]);
    }
    if (btDaily(f)) return (S.eventTeams?.[f.team] || []).filter((u) => has(u) && btCan(f, G.getMon(u))).slice(0, btSize(f));
    const own = btOnRun(f) ? [] : ownTeam(f.team).filter((u) => has(u) && (!btZone(f) || btCan(f, G.getMon(u))));
    return own.length ? own : (btMainTeam(f.reg) || []).filter(has);
  }
function btTeamNow(f) {
    const G = NS.Game, list = btHeld(f);
    if (btDaily(f) || f.kind === 'raid') return list;
    return (btElite(f) || f.kind === 'league' ? G.eliteTeam(list) : list).filter((u) => btCan(f, G.getMon(u)));
  }
function btStage(f, adv, ch = null) {
    const C = NS.CONFIG, LZ = NS.LegendZones, ST = NS.STORY;
    if (f.kind === 'mch') {
      // As the game enters a Mega Raid: the chapter's step it stands on, its boss met there as a wild battle
      const z = LZ.get(f.id), n = NS.MegaChapters.node(f.mch);
      if (!n) throw new Error('no mega raid');
      adv.zone = { id: f.id, foe: LZ.foe(z), level: z.level, back: adv.chapter, mch: f.mch };
      adv.nodes = [{ name: n.name, bg: n.bg, fallback: n.fallback, scene: n.scene, indoor: n.indoor, climate: n.climate, habitat: n.habitat, ch: n.ch, type: 'wild', areas: n.areas, megaRaid: f.mch }];
      return { from: 0, to: 0 };
    }
    if (btZone(f)) {
      // As the game enters a zone: four wild battles on the way, then the legend; an Elite tier is the legend alone. The ✦
      // step is Elite V against the shiny legend, its stage 2 (since v0.6.291 the only one), one Ball thrown on each win;
      // Arceus's capture fight throws its Ball at the game's own rate (WORLDBOSS.CATCH) whatever the battle's. A catch
      // has the cloud save sent at once, so on the copy neither throws one: the shiny legend is one the game lets go once
      // beaten (nocatch), Arceus a spirit (let go the same), the fight itself the same.
      const z = LZ.get(f.id), elite = btElite(f) ? btFightTier(f) : null, chroma = f.tier === BT_CHROMA ? 2 : 0, J = C.LEGEND_ZONE;
      const at = { name: z.zone, bg: z.bg, fallback: z.fallback, scene: z.scene, sky: z.sky, habitat: z.habitat, ch: adv.chapter, ...('weather' in z ? { weather: z.weather } : {}), ...(z.weatherDamage ? { weatherDamage: z.weatherDamage } : {}) };
      adv.zone = { id: z.id, foe: f.foe, level: elite ? C.MAX_LEVEL : z.level, back: adv.chapter, ...(elite ? { elite } : {}), ...(chroma ? { chroma } : {}) };
      const way = !elite && z.areas?.length ? Array.from({ length: J.WILD }, () => ({ ...at, type: 'wild', way: true, dexCh: ST.firstChapterOf(z.region), dex: [1, z.dex[1]], areas: z.areas, lv: [z.level - J.WILD_LV[0], z.level - J.WILD_LV[1]] })) : [];
      adv.nodes = [...way, { ...at, type: 'static', id: f.foe, level: elite ? C.MAX_LEVEL : z.level, zone: z.id, ...(elite ? { elite } : {}), ...(chroma ? { chroma, shiny: true, nocatch: true } : {}), ...(z.mega ? { where: NS.MegaRaid?.PLACE } : {}), ...(f.kind === 'wbz' ? { spirit: true } : {}) }];
      return { from: 0, to: adv.nodes.length - 1 };
    }
    if (f.kind === 'league') {
      // As the game starts a league in Elite: each member at full level, behind the Pokémon Center of their chapter
      const nodes = [];
      for (const ch of ST.chaptersOf(f.reg)) {
        if (!ST.CHAPTERS[ch]?.league) continue;
        const steps = ST.CHAPTERS[ch].steps, heal = steps.find((s) => s.kind === 'heal'), g = gymNow(steps.find((s) => s.kind === 'gym'));
        if (!g) continue;
        const at = { name: g.name, bg: g.bg, fallback: g.fallback, scene: g.scene, ch, night: btNight(f) };
        if (heal) nodes.push({ ...at, name: heal.name, type: 'heal', bg: 'pokecenter', fallback: heal.bg });
        nodes.push({ ...at, type: 'gym', gym: { ...g, badge: null, keep: false, power: (g.power || 1) * (C.ELITE.LEAGUE?.POWER?.[f.tier] ?? 1) }, leagueElite: f.tier, team: g.team.map(([id]) => [id, C.MAX_LEVEL]) });
      }
      adv.league = { reg: f.reg, tier: f.tier, back: adv.chapter, tries: 1 };
      adv.nodes = nodes;
      return { from: 0, to: nodes.length - 1 };
    }
    if (f.kind === 'roam') {
      // A run of the chapter a roaming legend is in, as the game builds it: the legend on one of its outdoor routes, in
      // the weather it brings. Only that step is played. On the copy it stays there for good, and is placed before any
      // other: the game's own check of the roamers there moves on those whose time is up, never two to a chapter.
      NS.Game.S.roam.at = { [f.id]: { ...f.at, until: Infinity } };
      adv.chapter = f.ch;
      NS.Adventure.buildChapter(f.ch);
      const n = adv.nodes.find((x) => x.roamer === f.id);
      if (!n) throw new Error('no roamer');
      adv.nodes = [{ ...n, night: btNight(f) }];
      return { from: 0, to: 0 };
    }
    // A gym or a chapter's boss: a chapter of its way built afresh, as the game builds it when the team enters it, and
    // played from its start: its battles and Pokémon Centers, to the leader or the boss (the step the game marks so, else
    // the last battle) in the fight's chapter and through the last step in the others. Left out: steps that want a
    // choice or hand something out (gifts, trades, items, eggs), a roaming legend met there (the game's Roaming module
    // records its catch) and what a fixed encounter hands out once beaten.
    adv.chapter = ch;
    NS.Adventure.buildChapter(ch);
    let nodes = adv.nodes.filter((n) => BT_WAY.has(n.type)).map((n) => { const x = { ...n, night: btNight(f) }; delete x.roamer; delete x.reward; return x; });
    if (ch === f.ch) {
      const boss = nodes.findIndex((n) => n.chapterBoss);
      const to = f.gym ? nodes.findIndex((n) => n.type === 'gym') : boss >= 0 ? boss : nodes.findLastIndex((n) => n.type === 'trainer' || n.type === 'static');
      if (to < 0) throw new Error('no gym');
      nodes = nodes.slice(0, to + 1);
    }
    adv.nodes = nodes;
    return { from: 0, to: nodes.length - 1 };
  }
const BT_WAY = new Set(['wild', 'trainer', 'static', 'heal', 'gym']);
const btWay = (f) => Array.from({ length: f.ch - f.from + 1 }, (_, i) => f.from + i);
function btFoes(f) {
    const C = NS.CONFIG, G = NS.Game;
    if (f.kind === 'bloc') return [{ id: f.day.boss, level: 100, boss: true }];
    if (f.kind === 'raid') return [{ id: f.form ?? f.boss, level: C.RAID?.LEVEL || 100, boss: true }];
    if (f.kind === 'candy') return NS.CandyRun.poolOf(f.day.type).slice(0, 12).map((d) => ({ id: d.id, level: 100, boss: false }));
    if (f.kind === 'mch') return [{ id: f.foe, level: f.level || C.MAX_LEVEL, boss: true }];
    if (f.kind === 'roam') return [{ id: f.foe, level: NS.Roaming.level(), boss: true }];
    if (btZone(f)) { const e = btElite(f) ? btFightTier(f) : 0; return [{ id: f.foe, level: e ? C.MAX_LEVEL : NS.LegendZones.get(f.id).level, boss: true, ...(e ? { rank: e, elite: e } : {}) }]; }
    const seen = new Map();
    G.sandbox(JSON.parse(JSON.stringify(G.S)), () => {
      const adv = NS.Adventure.ensure();
      for (const ch of f.kind === 'gym' ? btWay(f) : [null]) {
        const span = btStage(f, adv, ch);
        for (const n of adv.nodes.slice(span.from, span.to + 1)) {
          for (const [id, level] of n.team || n.gym?.team || (n.type === 'static' ? [[n.id, n.level]] : (n.pool || []).map((p) => [p.id, p.max]))) if (id && !seen.has(id)) seen.set(id, { id, level: level || C.MAX_LEVEL, boss: false });
        }
      }
    });
    return [...seen.values()];
  }
function btWhen(f) {
    const G = NS.Game, LZ = NS.LegendZones, MR = NS.MegaRaid;
    if (f.kind === 'mch') return f.up ? null : f.at ?? NaN;
    if (f.kind === 'mraid') return f.ahead ? f.at : MR.closed() || !MR.isBoss(f.id) ? NaN : null;
    if (!btZone(f) || !LZ.shut(f.id)) return null;
    const t0 = G.now();
    try {
      for (let h = 1; h <= 24 * 32; h++) { G.setClock(t0 + h * HOUR); if (!LZ.shut(f.id)) return t0 + h * HOUR; }
    } finally { G.setClock(null); }
    return NaN;
  }
const btSkyAt = (node) => ({ node, ch: NS.Game.S.adv.chapter, w: NS.WEATHER.current(node) || null, can: !!NS.WEATHER.hours(node, 1), night: !!NS.WEATHER.nightHere(node) });
const btNight = (f) => !btZone(f) && f.kind !== 'raid' && NS.DAYTIME.phase().key === 'night';
const btRoam = (f, roam) => (f.kind === 'mch' ? { at: {}, caught: (NS.CONFIG.ROAMING?.GROUPS || []).flatMap((g) => g.ids) }
    : { caught: [], ...roam, at: Object.fromEntries(Object.entries(roam?.at || {}).map(([id, x]) => [id, { ...x, until: Infinity }])) });
const BT_ENG_FIRST = 8;
const BT_ENG_EVERY = 50;
const btTrialEng = {};
function btTrial(kind, play, state, share = null) {
    const k = (btTrialEng[kind] ||= { on: true, runs: 0 }), E = k.on ? btEngine() : null;
    if (!E) return play(state(), null);
    const n = k.runs++, use = { E, share }, ref = { E: null, ties: 0, noisy: false, failed: false };
    const port = () => {
      Object.assign(use, { played: false, ties: 0, noisy: false, failed: false });
      try { return play(state(), use); } catch (e) { if (!use.failed) throw e; if (!e.unported) { k.on = false; fault(`port ${kind}`, e); } return null; }
    };
    let r = port();
    if (!use.failed && (!use.played || (n >= BT_ENG_FIRST && n % BT_ENG_EVERY))) return r;
    let game = play(state(), ref);
    const apart = () => !use.failed && !use.ties && !use.noisy && !ref.noisy && JSON.stringify(r) !== JSON.stringify(game);
    if (apart()) {
      r = port();
      game = play(state(), ref);
      if (apart()) { k.on = false; fault(`port ${kind}`, 'ended apart from the game'); }
    }
    return game;
  }
function btEnter(f) {
    const G = NS.Game, S = G.S, adv = NS.Adventure.ensure(), team = [...S.team];
    Object.assign(adv, { event: null, tower: null, league: null, zone: null, battle: null, pending: null });
    // Going to the fight's region over a link swaps in the team kept on that side: the team tried goes back in
    G.enterRegion(f.reg);
    // No team of the fight's own, nor one of it away (teamAway): the game would send that one alone, were it tried
    Object.assign(S, { team, road: null, eventTeams: {}, teamAway: {}, legTries: {}, roam: btRoam(f, S.roam) });
    if (btElite(f)) {
      const LZ = NS.LegendZones, rec = S.elite?.[f.id], tiers = NS.CONFIG.ELITE?.TIERS || [], top = Math.max(5, ...tiers);
      (S.elite ||= {})[f.id] = f.kind === 'mraid'
        ? { ...rec, mc: { ...rec?.mc, caught: rec?.mc?.caught || 1 }, cx: null, r: { t: f.tier === BT_CHROMA ? top : btFightTier(f) - 1, ats: {} }, got: Object.fromEntries(tiers.map((x) => [x, LZ.eliteReward(x, f.id)])) }
        : { ...rec, r: { t: top, ats: {} } };
    }
    return adv;
  }
const btLaying = (f, dice) => (f.kind === 'roam' ? NS.Game.awayDice(`cc|${f.key}`) : dice);
const btStandIn = (zone) => { const LZ = NS.LegendZones, { region } = LZ.get(zone.id); return { ...zone, id: LZ.ZONES.find((z) => z.region === region && !z.night && z.when !== 'night' && !z.moon && !LZ.over(z.id) && !LZ.shut(z.id))?.id }; };
function btTrialRun(f, state, seed, when = null, use = null) {
    const G = NS.Game, A = NS.Adventure;
    let r = { win: false, prog: 0 }, steps = 0;
    G.sandbox(state, () => {
      const dice = G.awayDice(`cc|${f.key}|${seed}`);
      G.setDice(btLaying(f, dice));
      if (when != null) G.setClock(when);
      try {
        const adv = btEnter(f), legs = f.kind === 'gym' ? btWay(f) : [null];
        for (const [k, ch] of legs.entries()) {
          const span = btStage(f, adv, ch), nodes = adv.nodes, last = k === legs.length - 1;
          G.setDice(dice);
          f.sky ||= btSkyAt(nodes[span.to]);
          let held = f.ahead ? adv.zone : null;
          if (held) adv.zone = btStandIn(held);
          adv.node = span.from;
          G.healTeam();
          if (adv.league) adv.league.team = [...G.activeTeam()];
          // Lost at a step (at): how far the run got, the share of the foes' health taken in the battle then (b) counting
          const lose = (at, b) => {
            const foes = b?.enemies || [], all = foes.reduce((s, e) => s + (+G.maxHp(e) || 0), 0), left = foes.reduce((s, e) => s + Math.max(0, +e.hp || 0), 0);
            r = { win: false, prog: Math.min(1, Math.max(0, (k + (at - span.from + (all ? 1 - left / all : 0)) / (span.to - span.from + 1)) / legs.length)) };
          };
          // A chapter on the way is left once its last step is behind: the next is built as the game builds it
          for (let i = 0; last || adv.node <= span.to; i++) {
            if (i >= 20000) return;
            if (held && adv.battle) { adv.zone = held; held = null; }
            const b = adv.battle, at = adv.node;
            if (b) b.meterDone = true;
            if (b && (btZone(f) ? at === span.to : f.kind === 'gym' && (b.kind === 'wild' || b.kind === 'static'))) b.rate = 0;
            if (b && f.kind === 'roam') for (const e of b.enemies) e.nocatch = true;
            // A battle, its foe met, played on in the port to its end (none for one it does not play)
            let res = null;
            if (b?.horde && use) use.noisy = true;
            if (b && use?.E) try { res = use.E.fight(adv, 20000 - i, use.share); } catch (e) { use.failed = true; throw e; }
            if (res) { use.played = true; use.ties += res.ties; i += res.steps - 1; }
            const ev = res ? res.ev : A.step() || [], has = (t) => ev.some((e) => e?.type === t);
            steps += res ? res.steps : 1;
            if (last && at === span.to && (has('victory') || ev.some((e) => e?.type === 'fled' && (e.calm || e.spirit)))) {
              const mons = G.teamMons();
              r = { win: true, prog: 1, left: mons.reduce((s, m) => s + Math.max(0, +G.curHp(m) || 0), 0) / mons.reduce((s, m) => s + (+G.maxHp(m) || 0), 0) };
              return;
            }
            if (has('defeat') || (last && at === span.to && has('fled')) || adv.nodes !== nodes || adv.node > span.to + (last ? 0 : 1)) { lose(at, b); return; }
          }
        }
      } finally { G.setDice(null); if (when != null) G.setClock(null); }
    });
    return { ...r, steps };
  }
function btFloorRest(kind, state) {
    const rec = state[kind], candy = kind === 'candy';
    state[kind] = { ...rec, run: candy ? { mons: [] } : null };
    try { (candy ? NS.CandyRun : NS.Tower).finish(); } finally { state[kind] = rec; }
  }
const BT_SLICE = 30;
async function btFloorRun(f, job, state, seed, fresh, E, clock, { max = 5000000, from = null, keepAt = 0, held = false } = {}) {
    const G = NS.Game, A = NS.Adventure, candy = f.kind === 'candy', mode = candy ? NS.CandyRun : NS.Tower;
    const out = { r: null, steps: 0, upto: 0, mark: null, kept: null }, at = {};
    let dice = null, adv = null, end = null, ties = 0;
    const rest = () => btFloorRest(f.kind, state);
    // Where a run stands: its floor and the health of all in it, or how it ended. Not the foes' uids, which hold the time
    const mark = () => { const hp = (m) => [m.id, m.hp, m.status], run = state[f.kind].run; return JSON.stringify(end ? [end.floor] : [run?.floor, run?.mons?.map(hp), adv.battle?.enemies?.map(hp)]); };
    const begin = () => {
      if (!candy) {
        const run = fresh ? null : state.tower?.run || null;
        mode.finish();
        Object.assign(state.tower, { run, best: { week: f.week, floor: Number.MAX_SAFE_INTEGER, ms: 0 } });
      }
      adv = A.ensure();
      Object.assign(adv, { event: null, tower: null, league: null, zone: null, battle: null, pending: null });
      if (!A.startTower(false, f.kind, f.from)) return false;
      if (!candy) Object.assign(at, { from: +state.tower.run?.floor || 1, left: mode.left() });
      return true;
    };
    for (let on = true; on;) {
      if (job.stop) throw new Error('stopped');
      // The game drops the run of a week gone by
      if (!candy && mode.weekKey() !== f.week) throw Object.assign(new Error('the week is over'), { over: true });
      G.sandbox(state, () => {
        G.setDice(dice ||= G.awayDice(`cc|${f.key}|${from == null ? '' : `${from}|`}${seed}`));
        G.setClock(clock);
        try {
          if (adv) rest();
          else if (from != null) { rest(); adv = A.ensure(); }
          else if (!begin()) { on = false; return; }
          const until = Date.now() + BT_SLICE;
          do {
            // A batch of the port's ends where the copy is due, so the parts checked leave no steps out between them
            if (E) { const x = E.tower(adv, Math.min(held ? 8 : 32, (keepAt > out.steps ? keepAt : max) - out.steps)); out.steps += x.steps; ties += x.ties; end = x.end; }
            else { end = (A.step() || []).find((e) => e?.type === 'towerEnd') || null; out.steps++; }
            on = !end && !!adv.tower && out.steps < max;
            if (held && !ties) { out.mark = mark(); out.upto = out.steps; }
            if (keepAt && !out.kept && on && out.steps >= keepAt) out.kept = JSON.stringify(state);
          } while (on && !(held && ties) && Date.now() < until);
          if (held && ties) on = false;
        } finally { G.setDice(null); G.setClock(null); rest(); }
      });
      if (on) await btYield();
    }
    if (!held && adv) out.mark = mark();
    const floor = Math.max(0, +end?.floor || 0);
    if (candy) out.r = { win: false, prog: floor / BT_TOP, floor };
    else if (end) out.r = { floor, ...at };
    return out;
  }
async function btFloorCheck(play, kept, base, part, steps) {
    const from = kept ? part : null, max = part === BT_ENG_FIRST - 1 ? undefined : Math.max(1, Math.ceil(steps / BT_ENG_FIRST));
    const x = await play(kept || base, btEngine(), { max, from, held: true });
    const same = async () => (await play(kept || base, null, { max: x.upto, from })).mark === x.mark;
    return !x.upto || (await same()) || same();
  }
async function btFloorTrial(f, job, base, seed, fresh = true) {
    const k = (btTrialEng[f.kind] ||= { on: true, runs: 0, steps: 0 }), clock = (job.clock ??= NS.Game.now());
    const play = (state, E, opt) => btFloorRun(f, job, JSON.parse(state), seed, fresh, E, clock, opt);
    if (k.on && btEngine()) {
      const n = k.runs++, part = n < BT_ENG_FIRST ? n : n % BT_ENG_EVERY ? -1 : (n / BT_ENG_EVERY) % BT_ENG_FIRST;
      try {
        const x = await play(base, btEngine(), { keepAt: part > 0 ? Math.floor((part * k.steps) / BT_ENG_FIRST) : 0 });
        k.steps = x.steps;
        if (part < 0 || (await btFloorCheck(play, x.kept, base, part, x.steps))) return x.r;
        throw new Error('ended apart from the game');
      } catch (e) {
        if (job.stop || e.over) throw e;
        if (!e.unported) { k.on = false; fault(`port ${f.kind}`, e); throw Object.assign(new Error('port off'), { portOff: true }); }
      }
    }
    return (await play(base, null)).r;
  }
const btFloorSearch = (search) => async (f, job, use) => {
    try { return await search(f, job, use); } catch (e) { if (!e.portOff) throw e; }
    job.runs = 0;
    return search(f, job, use);
  };
async function btTowerSearch(f, job) {
    const G = NS.Game, base = btTowerPlain(), t0 = btClock(), under = G.S.tower?.run?.week === f.week;
    const bans = under ? null : btTowerBans(base);
    // Counted apart from the turns btFloorRun gives (btDue): so one follows each run, as the next starts with a long piece
    let slice = Date.now();
    const series = async (fresh, until, state = base, min = BT_TOWER_MIN, max = BT_TOWER_RUNS) => {
      const rs = [];
      for (let i = 0; i < max && (i < min || btClock() < until); i++) {
        if (job.stop) throw new Error('stopped');
        const r = await btFloorTrial(f, job, state, i, fresh);
        job.runs++;
        if (!r) return null;
        rs.push(r);
        if (Math.abs(Date.now() - slice) > 30) { await btYield(); slice = Date.now(); }
      }
      const floors = rs.map((r) => r.floor);
      return { n: rs.length, floor: floors.reduce((s, x) => s + x, 0) / rs.length, lo: Math.min(...floors), hi: Math.max(...floors), from: rs[0].from, left: rs[0].left };
    };
    if (bans) job.total = 2 * BT_TOWER_BAN_MIN;
    const fresh = await series(true, t0 + (under || bans ? BT_MS / 2 : BT_MS), base, bans ? BT_TOWER_BAN_MIN : BT_TOWER_MIN);
    if (!fresh) return { closed: true, at: Date.now() };
    if (under) return { fresh, cont: await series(false, t0 + BT_MS), at: Date.now() };
    let ban = null;
    if (bans) {
      job.total = job.runs + fresh.n;
      const x = await series(true, 0, btTowerWith(base, bans), fresh.n, fresh.n);
      if (x && x.floor >= fresh.floor + BT_TOWER_BAN_SURE) ban = { ...x, bans };
    }
    return { fresh, cont: null, ban, at: Date.now() };
  }
function btTowerPlain() {
    const S = JSON.parse(JSON.stringify({ ...NS.Game.S, muted: true }));
    for (const m of S.mons || []) {
      const o = m && banSet[m.uid];
      if (o?.tw && banSame(m.ban, o.set)) { if (o.was.length) m.ban = [...o.was]; else delete m.ban; }
    }
    return JSON.stringify(S);
  }
function btTowerWith(base, bans) {
    const S = JSON.parse(base);
    for (const m of S.mons || []) if (m && bans[m.uid]) m.ban = [...bans[m.uid].ban];
    return JSON.stringify(S);
  }
const BT_TOWER_WEAK = 2;
const BT_TOWER_DOT_MIN = 20;
function btTowerBans(base) {
    const G = NS.Game, ST = NS.STATUS, TW = NS.Tower, C = NS.CONFIG.TOWER || {};
    if (!ST?.MOVES || typeof TW?.newRun !== 'function' || typeof G.learnAllOf !== 'function' || typeof G.movePower !== 'function' || typeof G.rankOf !== 'function') return null;
    const lv = C.MARGIN == null ? 0 : (+C.LEVEL_MAX || 100) - C.MARGIN, S = JSON.parse(base);
    let srcs = [];
    try {
      G.sandbox(S, () => {
        try { TW.finish(); srcs = (TW.newRun()?.mons || []).filter((m) => (+m.level || 1) >= lv).map((m) => m.src); }
        finally { try { TW.finish(); } catch {} }
      });
    } catch { return null; }
    const box = new Map((S.mons || []).map((m) => [m?.uid, m])), fx = (k) => ST.MOVES[k] || null, out = {};
    const cap = (k) => { try { const c = +ST.capOf(k); return Number.isFinite(c) ? c : Infinity; } catch { return Infinity; } };
    for (const u of srcs) {
      const m = box.get(u);
      if (!m || G.rankOf(m) > BT_TOWER_WEAK) continue;
      const own = strList(m.ban);
      let dmg;
      try { dmg = [...new Set((G.learnAllOf(m) || []).filter((x) => x[0] <= (+m.level || 1)).map((x) => x[1]))].filter((k) => !own.includes(k) && G.movePower(k, m) > 0); } catch { continue; }
      const keep = dmg.filter((k) => BT_BAN_DOT.includes(fx(k)?.[0]) && Math.min(+fx(k)[1] || 0, cap(k)) >= BT_TOWER_DOT_MIN);
      if (keep.length && keep.length < dmg.length) { const cut = dmg.filter((k) => !keep.includes(k)); out[u] = { ban: [...own, ...cut], cut, k: 'd', keep }; }
    }
    return Object.keys(out).length ? out : null;
  }
const btAwayMons = () => { try { return NS.Game.underMons() || []; } catch { return []; } };
const btMon = (uid) => NS.Game.getMon(uid) || btAwayMons().find((m) => m?.uid === uid) || null;
const btLent = (f) => f.lend || btHeld(f).map((u) => NS.Game.getMon(u)).filter((m) => m?.lent);
function lending(reg, gone = []) {
    const G = NS.Game, FL = NS.FriendLend, S = G.S, none = { list: [], shut: null };
    if (!FL?.offers || !FL.hereLock) return none;
    try {
      return G.sandbox({ ...S, fl: JSON.parse(JSON.stringify(S.fl || {})) }, () => {
        const all = FL.offers(), away = !!FL.hereLock(reg);
        for (const m of gone) G.S.fl.used[m.uid] = 1;
        const list = away ? [] : all.filter((m) => !FL.lock(m)).map((m) => ({ ...m }));
        return { list, shut: list.length || !all.length ? null : away ? 'league' : all.some((m) => FL.regionOk?.(m.id)) ? 'used' : 'region' };
      }) || none;
    } catch { return none; }
  }
const lendable = (reg, gone) => lending(reg, gone).list;
const btOwn = (base) => [...(base.mons || []), ...(base.under?.slots || []).flatMap((s) => (Array.isArray(s?.mons) ? s.mons : []))].filter((m) => m && !m.lent);
const btParts = (m, foes) => {
    try { return foes.length === 1 ? NS.Adventure.counterParts(m, foes[0]) : { value: foes.reduce((s, x) => s + (+NS.Adventure.counterParts(m, x).value || 0), 0) / Math.max(1, foes.length) }; } catch { return {}; }
  };
const btAtTier = (f, m) => {
    const C = NS.CONFIG, tier = btElite(f) ? btFightTier(f) : f.kind === 'league' ? f.tier : 0, over = tier ? NS.Game.rankOf(m) - tier : 0;
    return over > 0 ? { ...m, statMult: (m.statMult || 1) * C.UNDERGROUND.RANK_STAT ** (over * ((C.ELITE?.OVER || 0) - 1)) } : m;
  };
async function btRated(f, foes, job, box = null) {
    const G = NS.Game, away = new Set(btAwayMons().map((m) => m?.uid)), uids = new Set(), out = [];
    for (const m of box || [...G.allMons(), ...btAwayMons(), ...btLent(f)]) {
      if (job.stop) throw new Error('stopped');
      if (!m || uids.has(m.uid) || !btCan(f, m)) continue;
      uids.add(m.uid);
      const p = btParts(btAtTier(f, m), foes);
      out.push({ mon: m, out: away.has(m.uid), value: +p.value || 0, dot: +p.dot || 0, para: +p.para || 0, legend: !!G.isLegend(m.id) });
      if (btDue()) await btYield();
    }
    return out.sort((a, b) => b.value - a.value || !!b.mon.shiny - !!a.mon.shiny);
  }
async function btPool(f, foes, job, box = null, cost = null) {
    const G = NS.Game, kind = btElite(f) || f.kind === 'league' ? G.speciesOf : G.beingOf, out = await btRated(f, foes, job, box);
    for (const p of out) p.kind = kind(p.mon);
    const keyOf = (p) => p.kind && `${p.kind}|${p.mon.id}${p.out ? '|out' : ''}${p.mon.lent ? '|lent' : ''}`, keep = new Map();
    for (const p of out) {
      const key = keyOf(p), top = key && keep.get(key);
      if (key && (!top || (cost && p.value === top.value && (cost.get(p.mon.uid) || 0) < (cost.get(top.mon.uid) || 0)))) keep.set(key, p);
    }
    return out.filter((p) => { const key = keyOf(p); return !key || keep.get(key) === p; });
  }
function btStats(pool, f) {
    const G = NS.Game, S = G.S, C = NS.CONFIG, adv = { ...S.adv, zone: null, league: null, event: null, tower: null };
    if (btZone(f)) {
      const z = NS.LegendZones.get(f.id), e = btElite(f) ? btFightTier(f) : 0;
      adv.zone = { id: f.id, foe: f.foe, level: e ? C.MAX_LEVEL : z?.level, ...(e ? { elite: e } : {}), ...(f.mch ? { mch: f.mch } : {}) };
    } else if (f.kind === 'league') adv.league = { reg: f.reg, tier: f.tier };
    else if (f.kind === 'raid') adv.event = { raid: true, reg: f.reg, level: C.RAID?.LEVEL };
    const stat = new Map();
    try {
      G.sandbox({ ...S, adv }, () => {
        for (const p of pool) { let v = 0; try { const s = G.statsOf(p.mon); v = s.hp + s.atk + s.def + s.spa + s.spd + s.spe; } catch {} stat.set(p.mon.uid, v || 0); }
      });
    } catch {}
    return stat;
  }
const BT_KIN = 3;
function btCands(pool, n, stat) {
    const of = (p) => stat.get(p.mon.uid) || 0;
    const top = (list) => { const per = new Map(); return list.filter((p) => { const k = (per.get(p.kind) || 0) + 1; per.set(p.kind, k); return !p.kind || k <= BT_KIN; }).slice(0, n); };
    return [...new Set([...top(pool), ...top([...pool].sort((a, b) => of(b) - of(a)))].map((p) => p.mon.uid))];
  }
function btClear(a, b) {
    let w = 0, l = 0;
    a.won.forEach((x, i) => { if (x > b.won[i]) w++; else if (x < b.won[i]) l++; });
    return w > l && w - l >= 2 * Math.sqrt(w + l);
  }
async function btTop(teams, measure, before, screen, confirm, more = null) {
    const order = (a, b) => (before(a, b) ? -1 : before(b, a) ? 1 : 0), few = [];
    for (const team of teams) few.push({ team, ...(await measure(team, 0, screen)) });
    if (more) for (const team of more([...few])) few.push({ team, ...(await measure(team, 0, screen)) });
    few.sort(order).splice(BT_KEEP);
    for (const [i, x] of few.entries()) few[i] = { team: x.team, ...(await measure(x.team, 100, confirm)) };
    return few.sort(order)[0] || null;
  }
async function btSearch(f, job, use = {}) {
    const G = NS.Game, A = NS.Adventure, kept = use.kept || {}, base = use.play ? null : (kept.base ||= JSON.parse(JSON.stringify(G.S))), box = use.box || null;
    const when = btWhen(f);
    if (Number.isNaN(when)) return { shut: true, at: Date.now() };
    // Played at the time the search starts, or the fight opens, all through: an hour ending meanwhile would change the
    // weather between two teams' runs
    const clock = use.after?.clock ?? when ?? G.now(), { mons, play, score } = use.play || btPlayer(f, job, base, null, clock, kept);
    const cost = use.cost || null, costOf = (team) => (cost ? team.reduce((s, u) => s + (cost.get(u) || 0), 0) : 0);
    // With home, only those in the box now: a team to put in at once (the queue's for a legend zone, zoneTeamTick)
    const pool = (await btPool(f, btFoes(f), job, box, cost)).filter((p) => !(use.home && p.out)), size = Math.min(btSize(f), pool.length);
    const now = btTeamNow(f).filter((u) => mons.has(u)), held = btHeld(f).filter((u) => mons.has(u));
    if (!size) return { none: true, at: Date.now() };
    // Filled up to a full team with the strongest that fit the rules, the given ones first while they fit; with home,
    // none out on an expedition
    const away = new Set(pool.filter((p) => p.out).map((p) => p.mon.uid)), outN = (team) => team.filter((u) => away.has(u)).length;
    const fill = (start, home = false) => {
      const team = [];
      for (const u of [...start, ...pool.filter((p) => !(home && p.out)).map((p) => p.mon.uid)]) if (team.length < size && !team.includes(u) && btFits(f, [...team, u], box)) team.push(u);
      return team;
    };
    // The team the game's Optimiser would pick, out of the strongest of each kind
    let opt = [];
    const kinds = new Set(), firsts = pool.filter((p) => !p.kind || (!kinds.has(p.kind) && kinds.add(p.kind)));
    try { opt = A.counterTeam(firsts.map((p) => ({ uid: p.mon.uid, value: p.value, dot: p.dot, para: p.para, legend: p.legend })), size, btElite(f) || f.kind === 'league' ? NS.CONFIG.ELITE.LEGENDS : Infinity) || []; } catch {}
    // A team in place short of a full one is searched from filled up with the strongest that fit; as it is, it is only
    // weighed at the end
    const full = fill(now), starts = [];
    for (const t of [...(use.starts || []).map((s) => fill(s.filter((u) => mons.has(u)))), ...(full.length > now.length ? [] : [now]), full, fill(opt), fill([]), fill(now, true)]) if (t.length && !starts.some((s) => s.join() === t.join())) starts.push(t);
    const candy = f.kind === 'candy', screen = candy ? BT_CANDY_SCREEN : BT_SCREEN, confirm = candy ? BT_CANDY_CONFIRM : BT_CONFIRM, inPool = new Set(pool.map((p) => p.mon.uid));
    const stat = btStats(pool, f), statOf = (team) => team.reduce((s, u) => s + (stat.get(u) || 0), 0);
    const cands = [...new Set([...btCands(pool, candy ? BT_CANDY_CANDS : BT_CANDS, stat), ...(use.cands || []).filter((u) => inPool.has(u))])];
    const tie = (x, y) => (cost ? (use.thrift ? 0 : statOf(x.team) - statOf(y.team)) || costOf(y.team) - costOf(x.team) : 0);
    const lentN = (team) => team.filter((u) => mons.get(u)?.lent).length;
    const before = (x, y) => {
      if (x.s !== y.s) return x.s > y.s;
      const less = lentN(y.team) - lentN(x.team) || outN(y.team) - outN(x.team) || tie(x, y);
      return less ? less > 0 : x.steps < y.steps * BT_FASTER;
    };
    const enough = (x) => x.s === 1 && (use.thrift || (!outN(x.team) && !costOf(x.team) && !btFarmed(f)));
    // The runs this takes, about, for the progress shown: the starts, two rounds of swaps (one taking over, one finding
    // none better) and the final runs, each team's once; each round reckons again from its own swaps, as if one more
    // followed, and once none follows only the final runs are left
    let nf = candy ? BT_CANDY_FINAL : BT_FINAL;
    let t0 = btClock();
    const round = (k) => k * screen + Math.min(BT_KEEP, k) * confirm, late = () => btClock() - t0 >= (use.cap ?? BT_CAP);
    const finals = (team) => new Set([team ? team.join() : null, ...(now.length ? [now.join()] : []), ...(now.length && full.length > now.length ? [full.join()] : [])]).size * nf;
    const climb = async () => {
      job.total = job.runs + round(starts.length) + 2 * round(size * Math.max(1, cands.length - size) + (btFarmed(f) ? 2 * size : 0)) + finals(null);
      let best = await btTop(starts, score, before, screen, confirm);
      t0 = btClock();
      for (let r = 0; r < BT_ROUNDS && !enough(best) && ((use.sure && best.s < 1) || !late()); r++) {
        const next = [], moves = [];
        for (let i = 0; i < best.team.length; i++) for (const u of cands) {
          const team = best.team.map((x, j) => (j === i ? u : x));
          if (!best.team.includes(u) && btFits(f, team, box)) { next.push(team); moves.push([i, u]); }
        }
        // A fight the queue plays again and again: the best a Pokémon short, each one, the weakest by the game's matchup
        // reckoning first (which a tie keeps); without its weakest two, three and on, as each one alone may not be faster
        // by enough; and short of a full team a Pokémon more
        if (btFarmed(f)) {
          const worth = new Map(pool.map((p) => [p.mon.uid, +p.value || 0])), weak = [...best.team].sort((a, b) => (worth.get(a) || 0) - (worth.get(b) || 0));
          const without = (out) => best.team.filter((u) => !out.includes(u));
          if (weak.length > 1) for (const u of weak) next.push(without([u]));
          for (let k = 2; k < weak.length; k++) next.push(without(weak.slice(0, k)));
          if (best.team.length < size) for (const u of cands) if (!best.team.includes(u) && btFits(f, [...best.team, u], box)) next.push([...best.team, u]);
        }
        // The swaps (first in next) doing better than the best on the first runs made together, the best first, one a
        // place: a team far from the best gets there in fewer rounds
        const was = { team: best.team, ...(await score(best.team, 0, screen)) };
        const more = (few) => {
          const team = [...best.team], done = new Set(), out = [];
          for (const k of [...few.keys()].filter((k) => k < moves.length && before(few[k], was)).sort((a, b) => (before(few[a], few[b]) ? -1 : before(few[b], few[a]) ? 1 : 0))) {
            const [i, u] = moves[k], t = team.map((x, j) => (j === i ? u : x));
            if (done.has(i) || team.includes(u) || !btFits(f, t, box)) continue;
            team.splice(0, team.length, ...t); done.add(i);
            if (done.size > 1) out.push([...team]);
          }
          return out;
        };
        job.total = job.runs + round(next.length) * (r + 1 < BT_ROUNDS ? 2 : 1) + finals(null);
        const won = await btTop(next, score, before, screen, confirm, more);
        if (!won || !before(won, best)) break;
        best = won;
      }
      // A best winning every run played so far ties there with each swap winning them too, yet can lose others: it is
      // played on BT_PROBE runs more, the swaps are screened on the runs of all those it loses (BT_HARD at most), and of
      // the BT_KEEP winning most of those, one winning more of all the runs than the best takes over. Again with the new
      // best while it loses any, BT_ROUNDS at most, none begun past the cap. With training to weigh (cost), a team winning
      // every run goes on with the swaps above instead; a Candy Factory run is not won, only reaches a floor.
      if (best.s === 1 && !cost && !candy) {
        const all = [...btSeq(0, screen), ...btSeq(100, confirm), ...btSeq(BT_PROBE_AT, BT_PROBE)];
        const wins = async (team, seeds = all) => (await play.at(team, seeds)).map((x) => !!x.win), count = (w) => w.filter(Boolean).length;
        job.total = job.runs + BT_PROBE + finals(best.team);
        let mine = await wins(best.team);
        for (let r = 0; r < BT_ROUNDS && mine.includes(false) && !late(); r++) {
          const hard = all.filter((_, k) => !mine[k]).slice(0, BT_HARD), next = [], few = [];
          for (let i = 0; i < best.team.length; i++) for (const u of cands) {
            const team = best.team.map((x, j) => (j === i ? u : x));
            if (!best.team.includes(u) && btFits(f, team, box)) next.push(team);
          }
          job.total = job.runs + next.length * hard.length + BT_KEEP * all.length + finals(best.team);
          for (const team of next) { const h = count(await wins(team, hard)); if (h) few.push({ team, h }); }
          let lead = null;
          for (const x of few.sort((a, b) => b.h - a.h).slice(0, BT_KEEP)) { const w = await wins(x.team); if (count(w) > count(lead ? lead.w : mine)) lead = { team: x.team, w }; }
          if (!lead) break;
          best = { team: lead.team };
          mine = lead.w;
        }
      }
      return best.team;
    };
    // The box tried whole on the core: the pool, and those of the starts it leaves out (one of a kind weaker than another
    // of yours), so the team in place is weighed as it is; null once the core is off (btPlayer)
    const quick = () => !!play.core?.(), foes = btFoes(f), outs = new Set(btAwayMons().map((m) => m?.uid));
    const hunt = async () => {
      // The fight was laid out just now (btArena), some tens of ms in one go
      await btYield();
      const rest = [...new Set(starts.flat())].filter((u) => !inPool.has(u)).map((u) => mons.get(u));
      const list = [...pool, ...rest.map((mon) => ({ mon, value: +btParts(btAtTier(f, mon), foes).value || 0, legend: !!G.isLegend(mon.id), out: outs.has(mon.uid) }))], uids = list.map((p) => p.mon.uid), at = new Map(uids.map((u, i) => [u, i]));
      const stats = btStats(list, f), apart = new Map(), less = list.map((p) => (p.mon.lent ? BT_HUNT.lent : 0) + (p.out ? BT_HUNT.out : 0));
      const field = (k) => btField({
        nodes: play.core().course.nodes, less: (t) => t.reduce((s, i) => s + less[i], 0),
        // Asked of a box of the two alone, as the game looks each of a team up in its box again and again
        legal: (a, b) => { const k = a < b ? a * uids.length + b : b * uids.length + a; return apart.get(k) ?? apart.set(k, btFits(f, [uids[a], uids[b]], [list[a].mon, list[b].mon])).get(k); },
        play: async (teams, from, n) => { const got = await play.many(teams.map((x) => x.map((i) => uids[i])), btSeq(BT_HUNT_AT * (k + 1) + from, n)); if (!quick()) throw new Error('core off'); return got; },
      });
      try {
        const t = await btHunt(field, {
          units: btSeq(0, uids.length), size, starts: starts.map((team) => team.map((u) => at.get(u))), legend: list.map((p) => p.legend), value: list.map((p) => p.value), stat: uids.map((u) => stats.get(u) || 0),
          farmed: btFarmed(f), thrift: false, late, tell: (left) => { job.total = job.runs + left + finals(null); },
        });
        return t.map((i) => uids[i]);
      } catch (e) { if (job.stop || quick()) throw e; return null; }
    };
    // Played on runs not used to pick: the runs won and how close the others come; for the Candy Factory the floor
    // reached on average and at best. extra: a team more than reckoned (finals), one played before taking no more runs
    const shown = new Set(), final = (team) => { shown.add(team.join()); return play.final(team, nf); };
    const extra = (team) => { if (!shown.has(team.join())) job.total += nf; return final(team); };
    let top = null;
    if (quick()) {
      nf = BT_CORE_FINAL;
      const team = await hunt();
      if (team && btFits(f, team, box)) { job.total = job.runs + finals(team); top = await final(team); if (!(await play.sure(team, 1000))) top = null; }
      if (!quick()) nf = BT_FINAL;
    }
    if (!top) { const team = await climb(); job.total = job.runs + finals(team); top = await final(team); }
    // The team in place keeps the team held, as the game shows it, which its rules may cut down
    let cur = now.length && !box && !use.after ? { ...(await final(now)), held } : null;
    // The best must win more of these runs than the team in place, or as many faster; when neither wins any, come
    // closer; for the Candy Factory, reach further on average. A team in place short of a full one is weighed filled up
    // with the strongest that fit as well, which stands for it unless the team as it is does better on these runs (one
    // Pokémon more changes how the game's engine plays a fight, and can lose it): so what is offered never does worse
    // than the team in place. On the core's many runs two teams seldom win as many: the time a run takes weighs in, as
    // it does in its search (btHunt), in a fight won again and again as much as the wins; and one does as well (level) up
    // to BT_LEVEL short of the other, there of what it is worth.
    const worthOf = (r) => (!r.wins ? r.prog - 2 : btFarmed(f) ? r.wins / r.n / r.all : (r.wins / r.n) * (1 - BT_HUNT.pace * Math.log(r.all)));
    const beats = (a, b) => (quick() ? worthOf(a) > worthOf(b) : candy ? a.floor > b.floor : a.wins > b.wins || (a.wins > 0 && a.wins === b.wins && a.steps < b.steps * BT_FASTER) || (!a.wins && !b.wins && a.prog > b.prog));
    const level = (a, b) => (quick() ? worthOf(a) > worthOf(b) - BT_LEVEL * (btFarmed(f) && b.wins ? worthOf(b) : 1) : !beats(b, a));
    let bar = cur;
    if (cur && full.length > now.length) { const filled = await final(full); if (!beats(cur, filled)) bar = filled; }
    if (bar && !beats(top, bar)) top = bar;
    // A plain one's shiny copy in its place, each place in turn, taken when the team does as well with it on these
    // runs: of two teams doing as well, the one with the shiny Pokémon. Its copy: the same Pokémon shiny, one that can
    // fight here, the strongest as this fight reckons it (btParts), in the box unless the plain one is out (with home,
    // in the box only). For any plain one in the team: the one in place too, which the pool leaves out once a shiny one
    // of its kind is as strong (btPool), and one the game tells apart from its shiny ones (beingOf: a kind each). Not one
    // that takes more training (cost)
    const worth = new Map();
    const shinies = (box || [...G.allMons(), ...btAwayMons()]).filter((m) => m?.shiny && mons.has(m.uid) && btCan(f, m));
    const copyOf = (u, team) => {
      const m = mons.get(u);
      let pick = null;
      for (const s of m && !m.shiny ? shinies : []) {
        if (s.id !== m.id || team.includes(s.uid) || (outs.has(s.uid) && (use.home || !outs.has(u)))) continue;
        if (!worth.has(s.uid)) worth.set(s.uid, +btParts(btAtTier(f, s), foes).value || 0);
        if (!pick || worth.get(s.uid) > worth.get(pick)) pick = s.uid;
      }
      return pick;
    };
    for (let i = 0; i < top.uids.length; i++) {
      const s = copyOf(top.uids[i], top.uids), team = s && top.uids.map((u, j) => (j === i ? s : u));
      if (!team || !btFits(f, team, box) || costOf(team) > costOf(top.uids)) continue;
      const alt = await extra(team);
      if (level(alt, top)) top = alt;
    }
    // A friend's Pokémon makes way for yours that does as well on these runs: the one of its kind, or the strongest
    for (const [i, u] of use.after ? [] : top.uids.entries()) {
      if (!mons.get(u)?.lent) continue;
      const kin = G.speciesOf(mons.get(u)), mine = pool.filter((p) => !p.mon.lent && !p.out && !top.uids.includes(p.mon.uid)).sort((a, b) => (G.speciesOf(b.mon) === kin) - (G.speciesOf(a.mon) === kin));
      const teams = mine.map((p) => top.uids.map((x, j) => (j === i ? p.mon.uid : x))).filter((team) => btFits(f, team, box)).slice(0, BT_KEEP);
      for (const team of teams) { const alt = await extra(team); if (level(alt, top)) { top = alt; break; } }
    }
    // Moves set aside for the best (btBanTry): a fight with one foe, played with your box as it is; not for the queue,
    // which puts teams in without them. Offered, the team shows its chance without them on the same fresh runs as the
    // one with them, and so does the team in place; the runs shown to begin with stay to compare by (won)
    if (base && !box && !cost && !use.home && !use.after && btBanFight(f) && top.wins <= nf - BT_BAN_GAIN * nf) {
      const x = await btBanTry(f, job, base, mons, top.uids, nf, clock, top.wins, kept.laid);
      if (x) {
        if (cur) {
          const same = cur.uids.join() === top.uids.join();
          if (!same) job.total += x.plain.n;
          cur = { ...(same ? x.plain : await play.final(cur.uids, x.plain.n, BT_BAN_FRESH)), won: cur.won, held };
        }
        top = { ...x.plain, won: top.won, ban: x.ban };
      }
    }
    return { now: cur, best: top, pool: pool.length, at: Date.now(), when, clock, sky: f.sky || null };
  }
const BT_LEND_CAP = 10000;
const BT_LEND_FAR = 0.05;
async function btFindTeam(f, job, use = {}) {
    const lend = use.lend || [], kept = {}, part = (k) => { if (lend.length) Object.assign(job, { part: [k, 2], runs: 0, total: 0 }); };
    part(0);
    const r = await btSearch(f, job, { ...use, kept }), own = r.best;
    if (!lend.length || !own || own.wins === own.n) return r;
    part(1);
    const { best, ...x } = await btSearch({ ...f, lend: [...btLent(f), ...lend] }, job, { ...use, kept, after: r, starts: [own.uids], cap: BT_LEND_CAP });
    const won = (y) => y.won.filter(Boolean).length, lent = new Set(lend.map((m) => m.uid));
    const better = btClear(best, own) || (!won(own) && (won(best) > 0 || best.prog > own.prog + BT_LEND_FAR));
    if (!better || !best.uids.some((u) => lent.has(u)) || best.wins / best.n < (own.ban ? own.ban.wins / own.ban.n : 0)) return r;
    return { ...x, now: r.now, best, own: { wins: own.wins, n: own.n, prog: own.prog } };
  }
function btTeamMons(base, mons, team) {
    const megas = NS.Mega?.byMega || {}, held = team.map((u) => { const m = { ...mons.get(u) }; delete m.hp; delete m.status; return m; }), uids = held.map((m) => m.uid);
    return [...held, ...(base.mons || []).filter((m) => m && megas[m.id] && !uids.includes(m.uid))];
  }
const BT_CORE_FIRST = 3;
const btCoreRuns = {};
const btCoreOut = new Set();
function btPlayer(f, job, base, mons = null, when = null, kept = {}) {
    mons ||= new Map([...btOwn(base), ...btLent(f)].map((m) => [m.uid, m]));
    const runs = (kept.runs ||= new Map()), share = (kept.share ||= new Map()), laid = (kept.laid ||= { arena: undefined, dice: new Map() });
    const runsOf = (team) => { const key = team.join(); return runs.get(key) || runs.set(key, []).get(key); };
    const stateOf = (team) => {
      const held = btTeamMons(base, mons, team), uids = held.slice(0, team.length).map((m) => m.uid);
      return JSON.stringify({ ...base, mons: held.filter((m) => !m.lent), fl: { ...base.fl, copies: Object.fromEntries(held.filter((m) => m.lent).map((m) => [m.uid, m])) }, team: uids, road: null, muted: true, teamAway: {},
        ...(f.kind === 'candy' ? { eventTeams: { [f.team]: uids }, candy: { ...base.candy, run: null, played: null } } : { eventTeams: {} }) });
    };
    const off = (why) => { btCoreOut.add(f.kind); fault(`core ${f.kind}`, why); laid.arena = null; runs.clear(); };
    const arena = () => {
      if (laid.arena === undefined && btCoreOut.has(f.kind)) laid.arena = null;
      if (laid.arena === undefined) try { laid.arena = btArena(f, base, when); } catch (e) { off(e); }
      return laid.arena;
    };
    // Whether the game's steps end a run of the core's the same. A run in them takes tens of ms in one go, so each has a
    // turn for the page before it
    const same = async (team, i) => {
      const r = runsOf(team)[i], plain = (x) => [x.win, x.prog, x.left, x.steps].join(), state = stateOf(team);
      for (let k = 0; k < 2; k++) {
        if (r.ties) return true;
        await btYield();
        if (job.stop) throw new Error('stopped');
        if (plain(btTrialRun(f, JSON.parse(state), i, when)) === plain(r)) return true;
      }
      return false;
    };
    // The dice of some runs, one after another, as the core takes them
    const rolls = (seeds) => {
      const out = new Int32Array(4 * seeds.length);
      for (const [k, i] of seeds.entries()) { if (!laid.dice.has(i)) laid.dice.set(i, btDice(`cc|${f.key}|${i}`)); out.set(laid.dice.get(i), 4 * k); }
      return out;
    };
    const byCore = async (teams, seeds) => {
      const A = arena(), by = new Map();
      for (const u of new Set(teams.flat())) { A.place(mons.get(u)); if (btDue()) await btYield(); }
      for (const team of teams) { const rs = runsOf(team), miss = seeds.filter((i) => !rs[i]), k = miss.join(); if (k) (by.get(k) || by.set(k, { miss, list: [] }).get(k)).list.push(team); }
      for (const { miss, list } of by.values()) {
        const out = await btCorePlay(job, A, list.map((team) => team.map((u) => A.place(mons.get(u)))), rolls(miss), miss.length);
        let o = 0;
        for (const team of list) { const rs = runsOf(team); for (const i of miss) { const win = out[o] > 0; rs[i] = { win, prog: win ? 1 : out[o + 1], left: win ? out[o + 1] : undefined, steps: out[o + 2], ties: out[o + 3] }; o += 5; } }
      }
      for (let n = btCoreRuns[f.kind] || 0; n < BT_CORE_FIRST; n++) {
        if (!(await same(teams[n % teams.length], seeds[n % seeds.length]))) return off('ended apart from the game');
        btCoreRuns[f.kind] = n + 1;
      }
    };
    const many = async (teams, seeds) => {
      if (teams.length && seeds.length && arena()) try { await byCore(teams, seeds); } catch (e) { if (job.stop) throw e; off(e); }
      if (!arena()) for (const team of teams) {
        const rs = runsOf(team);
        let state = null;
        for (const i of seeds) {
          if (rs[i]) continue;
          if (job.stop) throw new Error('stopped');
          state ||= stateOf(team);
          rs[i] = f.kind === 'candy' ? await btFloorTrial(f, job, state, i) : btTrial(f.kind, (s, use) => btTrialRun(f, s, i, when, use), () => JSON.parse(state), share);
          job.runs++;
          if (btDue()) await btYield();
        }
      }
      return teams.map((team) => { const rs = runsOf(team); return seeds.map((i) => rs[i]); });
    };
    const at = async (team, seeds) => (await many([team], seeds))[0], play = (team, from, n) => at(team, btSeq(from, n));
    Object.assign(play, { at, many, core: arena, sure: async (team, i) => { if (!arena() || (await same(team, i))) return true; off('ended apart from the game'); return false; } });
    play.tally = (team, from, n) => {
      const A = arena(), sums = new Float64Array(3 * team.length);
      if (!A) return null;
      (A.core ||= btCore(A.K)).runs(team.map((u) => A.box[A.place(mons.get(u))]), A.course, rolls(btSeq(from, n)), n, new Float64Array(5 * n), 0, sums);
      const all = team.reduce((s, _, i) => s + sums[3 * i], 0) || 1;
      return team.map((_, i) => ({ share: sums[3 * i] / all, hit: sums[3 * i + 1] ? sums[3 * i + 2] / sums[3 * i + 1] : null }));
    };
    play.final = async (team, nf, from = 1000) => {
      const rs = await play(team, from, nf);
      return { uids: team, wins: rs.filter((r) => r.win).length, won: rs.map((r) => (f.kind === 'candy' ? r.floor : +r.win)), n: nf, prog: rs.reduce((s, r) => s + r.prog, 0) / nf, steps: btWonSteps(rs), all: rs.reduce((s, r) => s + (r.steps || 0), 0) / nf, floor: rs.reduce((s, r) => s + (r.floor || 0), 0) / nf, top: Math.max(0, ...rs.map((r) => r.floor || 0)) };
    };
    const score = async (team, from, n) => { const rs = await play(team, from, n); return { s: rs.reduce((s, r) => s + (r.win ? 1 : r.prog / 2), 0) / n, steps: btWonSteps(rs) }; };
    return { mons, play, score };
  }
const BT_HUNT = {
    looks: 2, last: 1500, first: 4, few: 12, keep: 30, asks: 3, leads: 3, cuts: [[60, 4], [16, 24], [6, 96], [2, 400]], rounds: 16, pairs: [20, 8], ends: [4, [[2, 800], [1, 1600]]],
    up: 0.066, down: 0.09, pace: 0.005, lent: 0.01, out: 0.004, cost: 0.01,
  };
const BT_HUNT_SURE = 96;
const BT_HUNT_AT = 10000;
const BT_CORE_FINAL = 500;
const BT_LEVEL = 0.01;
function btField({ nodes, legal, room = null, less, play }) {
    const { up, down } = BT_HUNT, seen = new Map(), swap = (t, i, u) => t.map((x, j) => (j === i ? u : x));
    const takes = (t, i, u) => t.every((x, j) => x !== u && (j === i || legal(x, u))) && (!room || room(i < 0 ? [...t, u] : swap(t, i, u)));
    const at = (t) => {
      const k = [...t].sort((a, b) => a - b).join();
      return seen.get(k) || seen.set(k, { t, n: 0, s: 0, w: 0, far: 0, edge: 0, steps: 0, less: less(t) }).get(k);
    };
    const more = async (xs, m) => {
      const by = new Map();
      for (const x of xs) if (x.n < m) (by.get(x.n) || by.set(x.n, new Set()).get(x.n)).add(x);
      for (const [from, some] of by) {
        const list = [...some], got = await play(list.map((x) => x.t), from, m - from);
        for (const [k, x] of list.entries()) {
          for (const r of got[k]) {
            const e = r.win ? r.left : -Math.min(1, (1 - r.prog) * nodes);
            x.s += 1 / (1 + Math.exp(-e / (r.win ? up : down)));
            x.w += +r.win; x.far += r.prog; x.edge += e; x.steps += r.steps;
          }
          x.n = m;
        }
      }
    };
    // What each of some brings a team, the best first: the team with each in each place (by val, on one runs), evened out
    // by what the place costs whoever takes it. One that only one place takes (a legend, most often), on lone runs, is
    // rated by what that place costs too. way: the unit one goes in a place as, null where it does not
    const rate = async (t, units, val, one, lone, way = (i, u) => (takes(t, i, u) ? u : null)) => {
      const tries = [], per = new Map(), cost = t.map(() => 0), worth = new Map(), mean = (list, of) => (list.length ? list.reduce((s, q) => s + of(q), 0) / list.length : 0);
      for (const u of units) {
        const list = [];
        for (const i of t.keys()) { const v = way(i, u); if (v != null) list.push({ i, u, x: at(swap(t, i, v)) }); }
        if (list.length) { per.set(u, list); worth.set(u, 0); tries.push(...list); }
      }
      await more([...per.values()].filter((l) => l.length === 1).map((l) => l[0].x), lone);
      await more(tries.map((q) => q.x), one);
      for (let k = 0; k < 6; k++) {
        for (const [u, list] of per) worth.set(u, mean(list, (q) => val(q.x) - cost[q.i]));
        for (const i of t.keys()) cost[i] = mean(tries.filter((q) => q.i === i), (q) => val(q.x) - worth.get(q.u));
      }
      return [...per].map(([u, l]) => [u, worth.get(u) + (l.length === 1 ? cost[l[0].i] : 0)]).sort((a, b) => b[1] - a[1]);
    };
    return { seen, swap, takes, at, more, rate };
  }
async function btHunt(field, { units, kin = null, size, starts, legend, value, stat, tax = 1, farmed, thrift, late, tell }) {
    const { looks, first, few, keep, asks, leads, cuts, rounds, pairs, ends, pace } = BT_HUNT, last = cuts[cuts.length - 1][1];
    // What a team is worth: its runs, a little for how far they get, all of it while none wins (lost), less the time they
    // take, in a fight won again and again as much as the wins (par: the steps of a run of the team it starts from), and
    // what its Pokémon cost
    let lost = false, par = 1;
    const val = (x) => {
      const wins = x.n < BT_HUNT_SURE ? 0 : Math.min(1, Math.max(0.5, x.n / 1000)), v = (wins * x.w + (1 - wins) * x.s + (lost ? 1 : 0.02) * x.far) / x.n, time = x.steps / x.n;
      return (farmed && !lost ? (v * par) / time : v - (pace * x.w * Math.log(time)) / x.n) - tax * x.less;
    };
    const best = (xs, k) => xs.sort((a, b) => val(b) - val(a)).slice(0, k), enough = (x) => !farmed && x.w === x.n && (thrift || !x.less);
    const by = (v) => [...units].sort((a, b) => v[b] - v[a]), rank = by(value), strong = by(stat), plain = (list) => list.filter((u) => !legend[u]);
    // Those to try: the units, or with kin each Pokémon once, by its fullest way
    const full = (u) => kin(u).at(-1), each = kin ? [...new Set(units.map(full))] : units;
    // About what a round of swaps plays, and a search
    const round = cuts.reduce((s, [, m], i) => s + (i ? cuts[i - 1][0] * (m - cuts[i - 1][1]) : leads * (keep * size + pairs[1]) * m), 0), whole = 2 * each.length * size * first + 3 * round;
    const look = async ({ seen, swap, takes, at, more, rate }, then) => {
      const race = async (xs, stages) => { xs = [...new Set(xs)]; for (const [k, m] of stages) { await more(xs, m); xs = best(xs, k); } return xs; };
      const fill = (from) => { const t = []; for (const u of [...from, ...rank]) if (t.length < size && takes(t, -1, u)) t.push(u); return at(t); };
      // What one goes in a place of a team as (a new place: -1), null where it does not; one of the team in its own only
      // trained further
      const way = (t, i, u) => {
        if (!kin) return takes(t, i, u) ? u : null;
        const own = kin(u);
        for (let k = own.length - 1; k >= 0 && own[k] !== t[i]; k--) if (takes(t, i, own[k])) return own[k];
        return null;
      };
      // The teams one or two swaps from one (x), out of cands
      const near = async (x, cands, lead) => {
        const t = x.t, ones = [], two = [];
        for (const i of t.keys()) for (const u of cands) { const v = way(t, i, u); if (v != null) ones.push({ i, u, v, x: at(swap(t, i, v)) }); }
        const next = ones.map((q) => q.x);
        if (farmed && t.length > 1) next.push(...t.map((u) => at(t.filter((v) => v !== u))));
        if (t.length < size) for (const u of cands) { const v = way(t, -1, u); if (v != null) next.push(at([...t, v])); }
        await more(next, cuts[0][1]);
        const most = ones.sort((a, b) => val(b.x) - val(a.x)).slice(0, 14);
        for (const [k, p] of most.entries()) { const y = swap(t, p.i, p.v); for (const q of most.slice(0, k)) { const v = p.i !== q.i ? way(y, q.i, q.u) : null; if (v != null) two.push([val(p.x) + val(q.x), swap(y, q.i, v)]); } }
        return [...next, ...two.sort((a, b) => b[0] - a[0]).slice(0, pairs[lead ? 0 : 1]).map(([, y]) => at(y))];
      };
      tell(whole + then);
      lost = false;
      let [top] = await race([...starts.map(at), ...[rank, strong, plain(rank), plain(strong)].map(fill)], [[2, 16], [1, 64]]);
      if (enough(top)) { await more([top], last); if (enough(top)) return top; }
      lost = !top.w;
      par = top.steps / top.n;
      // tried: the good ones a team has been swapped with
      const tried = new Map();
      let cands = null, asked = null, some = each;
      for (let r = 0, n = 0; r < rounds && !late() && !enough(top); r++) {
        const from = best([...seen.values()].filter((x) => x === top || x.n >= BT_HUNT_SURE), leads).filter((x) => !cands || tried.get(x) !== cands);
        if (!cands || !from.length) {
          if (asked === top || n++ === asks) break;
          const good = (await rate(top.t, some, val, first, few, (i, u) => way(top.t, i, u))).map(([u]) => u);
          cands = [...new Set([...(kin ? top.t.map(full) : []), ...good.slice(0, keep), ...(cands || [])])].slice(0, 2 * keep);
          if (!asked) { const out = new Set(good.slice(Math.max(4 * keep, good.length >> 1))); some = each.filter((u) => !out.has(u)); }
          asked = top;
          continue;
        }
        tell(2 * round + then);
        const next = [...from, top];
        for (const x of from) { tried.set(x, cands); next.push(...(await near(x, cands, x === top))); }
        [top] = await race(next, cuts);
        lost = !top.w;
      }
      return enough(top) || late() ? top : (await race([top, ...best([...seen.values()].filter((x) => x.n >= BT_HUNT_SURE), ends[0])], ends[1]))[0];
    };
    const found = [], times = farmed ? 1 : looks;
    for (let k = 0; k < times && (!k || !late()); k++) {
      const x = await look(field(k), (times - 1 - k) * whole);
      if (enough(x)) return x.t;
      found.push(x.t);
    }
    const { at, more } = field(looks), xs = [...new Set(found.map(at))];
    if (xs.length > 1) await more(xs, BT_HUNT.last);
    lost = !xs.some((x) => x.w);
    return best(xs, 1)[0].t;
  }
function btCore(K) {
    // One core does for all fights on the same constants, as the browser makes faster code of functions there is one of
    const like = JSON.stringify(K);
    if (btCore.like === like) return btCore.core;
    const { CHART, EFF_MIN, EFF_MAX, GAP, CRIT, CRIT_MULT, ODDS, TEAM, WA, WS, WD, WP, THAW, FULL_PARA, SELF_HIT, STATUS_MOVE, PARA_TURNS, DOT_TURNS, BOSS_DOT, LOCK_MAX, LOCK_CD, PARA_BLOCK, RESISTED, RESIST_STEP, RESIST_FLOOR,
      FADE, STALL, ROUNDS, RAGE, RAGE_TEAM, COUNTER, BURST, ZONE_TOTAL, NIGHT_SLEEP, XP_ON, XP_BUDDY, AUTO, WAYS } = K;
    const BURN = 1, POISON = 2, PARA = 3, SLEEP = 4, FREEZE = 5, CONFUSED = 6, TRI = 7, MOST = 32, NO_MOVE = 1e3, DRAWS = 64;
    // The dice (sfc32, at state), DRAWS numbers at a time (drawn, the first of them used). What changes all the time and
    // is shared by functions is a var in here, as each read of a let costs a check whether it is set yet
    const state = new Int32Array(4), drawn = new Float64Array(DRAWS);
    var used = DRAWS;
    function draw() {
      let s0 = state[0], s1 = state[1], s2 = state[2], s3 = state[3];
      for (let i = 0; i < DRAWS; i++) {
        const x = (s0 + s1 | 0) + s3 | 0;
        s3 = s3 + 1 | 0; s0 = s1 ^ s1 >>> 9; s1 = s2 + (s2 << 3) | 0; s2 = (s2 << 21 | s2 >>> 11) + x | 0;
        drawn[i] = (x >>> 0) / 4294967296;
      }
      state[0] = s0; state[1] = s1; state[2] = s2; state[3] = s3;
      used = 0;
    }
    function rnd() { if (used === DRAWS) draw(); return drawn[used++]; }
    // n of them left unread
    function pass(n) { for (let i = 0; i < n; i++) { if (used === DRAWS) draw(); used++; } }

    // ---- What two Pokémon come to ----
    // Each Pokémon as the fight goes by it, made once for a course from what it is handed in as (raw). One of yours holds
    // what it comes to with each foe there (vs, by the foe's number, at; met), a foe the weather it is met under (W, by
    // type)
    const fighter = (raw, at, W, vs) => ({ raw, at, W, vs, hp: raw.hp, spe: raw.spe, boss: +raw.boss, er: raw.er, up: raw.up, burst: raw.burst, goal: raw.goal || 0, grows: +!!raw.next });
    // The course under way (lay): its stages, how many foes it has (foes) and those of yours that came so far (known)
    let trip = null;
    function yours(raw) { let f = trip.known.get(raw); if (!f) trip.known.set(raw, (f = fighter(raw, -1, null, new Array(trip.foes).fill(null)))); return f; }
    // An attacker's moves on a target, kept for all runs: how each works there, and by the status of either (cases, made
    // as it is met) what each is worth (worth: the most damage expected picks best) and what it does (blows). A Ditto
    // fights as its target's species does: yours as each of the foes' (as), a foe's (by its number, cp) as the one of
    // yours it meets tells (copy, of that one as sent: own)
    function typeEff(type, on) { let m = 1; for (const t of on) m *= CHART[type][t]; return m; }
    const copied = ({ kinds, by }, cp, lv) => { const [k, atk, spa] = by[cp]; return { ...kinds[k], lv, atk, spa }; };
    function pairOf(att, def, W, own) {
      const a = att.cp >= 0 && own.copy ? copied(own.copy, att.cp, att.lv) : att.as?.[def.id] || att, raw = Float64Array.from(a.moves, (m) => (m.tl ? 1 : typeEff(m.t, def.t)));
      return { a, d: def, W, raw, eff: raw.map((x) => Math.min(EFF_MAX, Math.max(EFF_MIN, x))), gap: GAP ** (a.lv - def.lv), cases: new Array(36).fill(null), ail: att.ail.filter((x) => typeEff(x.t, def.t) !== 0 && !def.no[x.s]) };
    }
    const damage = (p, c, i, pow) => {
      const m = p.a.moves[i];
      return ((2 * p.a.lv / 5 + 2) * pow * (m.ph ? c.atk : c.spa) / (m.ph ? c.def : c.spd) / 50 + 2) * (m.tl ? 1 : m.st * p.W[m.t]) * p.eff[i] * p.gap;
    };
    function caseOf(p, sa, sd) {
      const { a, d } = p, L = 2 * a.lv / 5 + 2, worth = new Float64Array(a.n);
      const c = { atk: a.atk * WA[sa], spa: a.spa * WS[sa], def: d.def * WD[sd], spd: d.spd * WP[sd], pick: a.none, worth, blows: new Array(a.moves.length).fill(null), best: null, back: null, mid: null, sure: null, least: null, top: -1 };
      let top = 0;
      for (let i = 0; i < a.n; i++) {
        const m = a.moves[i], v = worth[i] = (L * m.p * (m.ph ? c.atk : c.spa) / Math.max(1, m.ph ? c.def : c.spd) / 50 + 2) * (m.acc / 100 * m.st * p.W[m.t]) * p.eff[i];
        if (v > top) { top = v; c.pick = i; }
      }
      if (a.n && !(top > 0)) c.pick = a.struggle;
      c.best = blowOf(p, c, c.pick);
      return (p.cases[sa * 6 + sd] = c);
    }
    // One move there: the damage it does before its roll, without a crit and with one (does, crit; of a move whose hits
    // differ each hit's, list), how many hits (n, below 0: drawn), its kind (0: does none, 1: does not work there, 2: one
    // hit, 3: several), and whether it does more than damage (more)
    function blowOf(p, c, i) {
      if (c.blows[i]) return c.blows[i];
      const m = p.a.moves[i], does = damage(p, c, i, m.hp);
      return (c.blows[i] = { m, kind: !(m.p > 0) ? 0 : p.eff[i] === 0 ? 1 : m.n ? 3 : 2, acc: m.acc, n: m.n, does, crit: does * CRIT_MULT, list: m.ps ? Float64Array.from(m.ps, (pow) => damage(p, c, i, pow)) : null, tl: m.tl, more: +!!(m.dr || m.fs || m.fire) });
    }
    // The moves with the least damage each does there (least, the last does the most: top), in the order one that surely
    // knocks the target out is taken: the most accurate first, then the strongest, less those doing no more than one
    // before them
    function sureOf(p, c) {
      const M = p.a.moves, list = [];
      for (let i = 0; i < p.a.n; i++) if (p.eff[i] !== 0) list.push([i, Math.max(1, Math.floor(damage(p, c, i, M[i].lo) * 0.85))]);
      let top = 0;
      const some = list.sort(([x], [y]) => M[y].acc - M[x].acc || M[y].p - M[x].p).filter(([, dmg]) => dmg > top && (top = dmg));
      c.sure = some.map(([i]) => blowOf(p, c, i));
      c.least = Int32Array.from(some, ([, dmg]) => dmg);
      // Last, as it tells that the two before it are there
      c.top = top;
    }
    // What a legend strikes back with: its own counter, or its weakest move of another type than its own (moveFor), or
    // in some zones (mid) its middling one of its own (midMove)
    function backOf(p, c, mid) {
      const { a, raw } = p, M = a.moves, all = [], weaker = (x, y) => M[x].p - M[y].p;
      for (let i = 0; i < a.n; i++) if (raw[i] !== 0) all.push(i);
      const own = all.filter((i) => M[i].st !== 1).sort(weaker), rest = all.filter((i) => i !== c.pick), off = rest.filter((i) => M[i].st === 1);
      const i = a.counter >= 0 && raw[a.counter] !== 0 ? a.counter : a.counter < 0 && mid && own.length ? own[(own.length - 1) >> 1] : (off.length ? off : rest).sort(weaker)[0] ?? c.pick;
      return (c[mid ? 'mid' : 'back'] = blowOf(p, c, i));
    }
    // One of yours and a foe: each on the other (to, from), and their matchup at the foe's full health (full; weigh)
    function meeting(x, y) { return x.f.vs[y.f.at] = { to: pairOf(x.f.raw, y.f.raw, y.f.W, x.own.raw), from: pairOf(y.f.raw, x.f.raw, y.f.W, x.own.raw), full: -1, edge: 0.5, taken: 0.5, dealt: 0.5, weak: 0.5 }; }
    function met(x, y) { const b = x.f.vs[y.f.at]; return b !== null ? b : meeting(x, y); }
    // How many hits of its best move one needs on a target's health
    function hitsOn(p, health) {
      const c = p.cases[0] || caseOf(p, 0, 0), i = c.pick, m = p.a.moves[i];
      const per = m.p > 0 && p.eff[i] ? Math.max(1, Math.floor(damage(p, c, i, m.p) * 0.925)) * m.acc / 100 : 0;
      return per > 0 ? Math.max(1, health / per) : NO_MOVE;
    }
    // The hits one of yours stands over those it needs (edge), what one hit takes of either's health (taken, dealt), and
    // how weak it is to the foe's best move
    function weigh(b, health, full) {
      const stands = hitsOn(b.from, health), needs = hitsOn(b.to, full), i = b.from.cases[0].pick;
      b.full = full;
      b.edge = Math.log2(stands / needs);
      b.taken = 1 / stands;
      b.dealt = 1 / needs;
      b.weak = b.from.a.moves[i].p > 0 ? b.from.eff[i] : 0;
    }

    // ---- The fight on ----
    // Its Pokémon, each in a seat: yours first (to nA), then the foes (to nF), and what each stands at: who it is (f;
    // own: as sent), health and its most (whole numbers, as all damage is), status (st; slept, lost, bit, cap, lock: the
    // port's sleep, lost, bit, stCap and lockCd), who burnt or poisoned it (burnt), confusion, statuses landed (landed),
    // whether its next attack does not miss (sure), whether it still acts this turn (due) and is on the field (on). What
    // is asked at every turn is told as 0 or 1, as comparing numbers is quicker than asking whether something is true
    const seats = Array.from({ length: MOST }, (_, i) => ({ i, mine: 0, f: null, own: null, hp: 0, full: 0, st: 0, slept: 0, lost: 0, bit: 0, cap: 0, lock: 0, burnt: 0, conf: 0, landed: 0, sure: 0, due: 0, on: 0 }));
    // The seats on either side of the field (null: empty), the turn's order, yours still standing, and those to come in
    const [inA, inF, queue, field, want, there] = Array.from({ length: 6 }, () => new Array(MOST).fill(null));
    // By seat: its speed as the order goes by it, its matchup, its experience
    const spe = new Float64Array(MOST), edge = new Float64Array(MOST), xp = new Float64Array(MOST), sums = new Float64Array(128), resists = [];
    var S = null, power = 1, counter = 1, burst = 1, nA = 0, nF = 0, sentA = 0, sentF = 0, turn = 0, calm = 0, struck = 0, fills = 0, q = 0, qn = 0, over = 0, ties = 0, standing = -1, changed = 0, sorted = 0, tally = null;
    function isUp(from, to) { for (let i = from; i < to; i++) if (seats[i].hp > 0) return true; return false; }
    function caseAt(p, x, y) { const c = p.cases[x.st * 6 + y.st]; return c !== null ? c : caseOf(p, x.st, y.st); }

    // Statuses: a boss's resistance growing with each landed, its sleep and freeze fading
    function resist(n) { while (resists.length <= n) resists.push(Math.max(RESIST_FLOOR, RESIST_STEP ** resists.length)); return resists[n]; }
    function chance(y, s) { return y.f.er * (RESISTED[s] ? resist(y.landed) : 1); }
    function open(y, s) { return s === CONFUSED ? y.conf === 0 : !(y.st > 0 || ((s === SLEEP || s === FREEZE) && y.lock > 0)); }
    function wake(x) { x.st = x.slept = x.lost = x.cap = 0; if (x.f.boss > 0) x.lock = LOCK_CD + 1; }
    function inflict(y, s) {
      if (s === CONFUSED) y.conf = 2 + Math.floor(rnd() * 4);
      else { y.st = s; if (s === PARA) sorted = 0; y.lost = y.bit = y.cap = 0; if (s === SLEEP) y.slept = 1 + Math.floor(rnd() * 3); }
    }
    function landStatus(y, s, x) {
      inflict(y, s);
      if (s === BURN || s === POISON) y.burnt = x.i;
      if (!RESISTED[s]) return;
      const n = ++y.landed, f = y.f.boss > 0 && FADE[s], most = f?.length ? f[Math.min(n, f.length) - 1] : 0;
      if (most) { y.cap = most; if (s === SLEEP) y.slept = 1 + Math.floor(rnd() * most); }
    }
    function hurt(x, n) { x.hp = x.hp > n ? x.hp - n : 0; }
    // One down: its side's last ends the fight, else the next comes in
    function down(x) {
      if (x.hp > 0 || over > 0) return;
      changed = 1;
      if (x.mine > 0) { standing = -1; if (!isUp(0, nA)) over = 2; } else if (!isUp(nA, nF)) over = 1;
    }

    // Damage scaled, rounded as the game does, and one hit's: with its crit and its spread
    function scaled(n, k) { return Math.max(1, n * k + 0.5 | 0); }
    function one(does, crit) { return Math.max(1, (rnd() < CRIT ? crit : does) * (0.85 + rnd() * 0.15) | 0); }
    // One move's roll on a target, scaled (k), hits past the target's fall left out: the damage, 0 for a miss. by: the
    // one whose misses are kept, as one that missed does not miss its next attack
    function roll(b, by, y, k) {
      if (b.kind === 0) return 0;
      if (by !== null && by.sure > 0) by.sure = 0;
      else if (rnd() * 100 > b.acc) { if (by !== null) by.sure = 1; return 0; }
      return b.kind === 2 ? scaled(one(b.does, b.crit), k) : b.kind === 1 ? 0 : many(b, y, k);
    }
    function many(b, y, k) {
      let hits = b.n, sum = 0, left = y.hp;
      if (hits < 0) { hits = 2; let v = rnd(); for (let r = 0; r < ODDS.length && (v -= ODDS[r]) > 0; r++) hits = r + 3; }
      for (let h = 0; h < hits; h++) {
        const n = scaled(b.list ? one(b.list[h], b.list[h] * CRIT_MULT) : one(b.does, b.crit), k);
        if (left > 0) { left -= n; sum += n; }
      }
      return sum;
    }
    // What a move that did damage does besides: some of it back to a draining attacker (was: the target's health before),
    // then its status
    function after(x, y, m, was) {
      if (m.dr) {
        const got = Math.min(x.full - x.hp, Math.max(1, Math.ceil(x.full * m.dr)));
        if (was > 0 && x.hp > 0 && got > 0) x.hp += got;
      }
      if (!(y.hp > 0)) return;
      if (y.st === FREEZE && m.fire) wake(y);
      if (!m.fs) return;
      let s = m.fs;
      if (s === TRI) { const v = Math.floor(rnd() * 3); s = v === 0 ? BURN : v === 1 ? PARA : FREEZE; }
      if (rnd() * 100 < m.fc * chance(y, s) && !y.f.raw.no[s] && open(y, s)) landStatus(y, s, x);
    }
    function ailOf(p, y) { for (let i = 0; i < p.ail.length; i++) if (open(y, p.ail[i].s)) return p.ail[i]; return null; }
    // An attack: the move that surely knocks the target out, else a status move by its odds, else the best
    function attack(x, y, p, k) {
      const c = caseAt(p, x, y);
      let b = null;
      if (c.top < 0) sureOf(p, c);
      if (scaled(c.top, k) >= y.hp && c.top > 0) { let j = 0; while (scaled(c.least[j], k) < y.hp) j++; b = c.sure[j]; }
      if (b === null) {
        b = c.best;
        const s = p.ail.length ? ailOf(p, y) : null;
        if (s !== null && (rnd() < STATUS_MOVE || b.tl)) {
          if (rnd() * 100 < s.c * chance(y, s.s)) { landStatus(y, s.s, x); calm = 0; }
          return 0;
        }
      }
      const n = roll(b, x, y, k);
      if (tally !== null && x.mine > 0) { tally[3 * x.i] += n; tally[3 * x.i + 1]++; tally[3 * x.i + 2] += +(n > 0); }
      if (n > 0) {
        const was = y.hp;
        calm = 0;
        hurt(y, n);
        if (b.more > 0) after(x, y, b.m, was);
        down(y);
      }
      return n;
    }
    // Yours standing on the field, in their places (field), and how many: looked up again once one falls or comes in
    function mine() {
      if (standing < 0) { standing = 0; for (let i = 0; i < sentA; i++) { const x = inA[i]; if (x !== null && x.hp > 0) field[standing++] = x; } }
      return standing;
    }
    // The move a foe picks for the whole field: the most damage expected in all
    function bestOn(x, n) {
      const a = x.f.raw;
      let best = a.none, top = 0;
      for (let i = 0; i < a.n; i++) sums[i] = 0;
      for (let j = 0; j < n; j++) { const y = field[j], v = caseAt(met(y, x).from, x, y).worth; for (let i = 0; i < a.n; i++) sums[i] += v[i]; }
      for (let i = 0; i < a.n; i++) if (sums[i] > top) { top = sums[i]; best = i; }
      return a.n && !(top > 0) ? a.struggle : best;
    }
    function anyOf(n) { return field[rnd() * n | 0]; }
    // A foe striking a full field at once (aoe)
    function sweep(x, n) {
      const i = ailOf(met(field[0], x).from, field[0]) && rnd() < STATUS_MOVE ? -1 : bestOn(x, n), m = i < 0 ? null : x.f.raw.moves[i], k = power * (ZONE_TOTAL / n);
      if (!m || m.p <= 0) { const y = anyOf(n); attack(x, y, met(y, x).from, power); return; }
      for (let j = 0; j < n; j++) {
        const y = field[j], p = met(y, x).from, d = roll(blowOf(p, caseAt(p, x, y), i), null, y, k), was = y.hp;
        if (d > 0) { calm = 0; hurt(y, d); after(x, y, m, was); }
      }
      for (let j = 0; j < n; j++) down(field[j]);
    }
    // The legend's rage: hit, it strikes one back, or all of them once it is full, at the hit (struck) that fills it
    // (fills). What scales these strikes is reckoned as the fight begins (counter, burst)
    function strike(x, y, b, k) {
      const n = roll(b, x, y, k);
      if (n > 0) { calm = 0; hurt(y, n); }
    }
    function strikeBack() {
      let x = null;
      for (let i = 0; i < sentF && x === null; i++) if (inF[i] !== null && inF[i].hp > 0 && inF[i].f.boss > 0) x = inF[i];
      if (x === null || x.st === SLEEP || x.st === FREEZE) return;
      if (x.st === PARA && rnd() < PARA_BLOCK) return;
      struck++;
      const n = mine();
      if (n === 0) return;
      if (struck < fills) {
        const y = anyOf(n), p = met(y, x).from, c = caseAt(p, x, y), b = S.mid > 0 ? c.mid : c.back;
        strike(x, y, b !== null ? b : backOf(p, c, S.mid), counter);
        down(y);
        return;
      }
      const own = x.f.burst, all = own < 0 ? bestOn(x, n) : -1;
      for (let j = 0; j < n; j++) { const y = field[j], p = met(y, x).from, c = caseAt(p, x, y); strike(x, y, own < 0 ? blowOf(p, c, all) : p.raw[own] !== 0 ? blowOf(p, c, own) : c.best, burst); }
      struck = 0;
      for (let j = 0; j < n; j++) down(field[j]);
    }

    // The matchup of one of yours on the n foes there. On one: the hits it stands over those it needs. On several (since
    // v0.6.33): the hits it stands from them all at once over the fewest it needs on any of them, less where one's best
    // move is of a type it is weak to
    function edgeOn(x, n) {
      let taken = 0, dealt = 0, weak = 0;
      for (let j = 0; j < n; j++) {
        const y = there[j], b = met(x, y);
        if (b.full !== y.full) weigh(b, x.full, y.full);
        if (n === 1) return b.edge;
        taken += b.taken;
        dealt = Math.max(dealt, b.dealt);
        weak = Math.max(weak, b.weak);
      }
      return Math.log2(dealt / taken) - (weak >= 4 ? 1.5 : weak >= 2 ? 0.5 : 0);
    }
    function has(list, n, x) { for (let i = 0; i < n; i++) if (list[i] === x) return true; return false; }
    // The seats of a side (list, n of them) filled with those wanted, as many as it has room for (size): how many it has
    let came = 0;
    function fill(list, n, some, wanted, size) {
      if (n === 0) { for (; n < wanted; n++) { list[n] = some[n]; some[n].on = came = 1; } return n; }
      for (let i = 0; i < size; i++) {
        const cur = i < n ? list[i] : null;
        if (cur !== null && has(some, wanted, cur)) continue;
        let next = null;
        for (let j = 0; j < wanted && next === null; j++) if (!has(list, n, some[j])) next = some[j];
        if (next === null && cur === null) continue;
        while (n <= i) list[n++] = null;
        list[i] = next;
        if (cur !== null) { cur.on = cur.due = 0; if (cur.mine > 0) cur.conf = 0; }
        if (next !== null) { next.on = 1; came = 1; }
      }
      while (n && list[n - 1] === null) n--;
      return n;
    }
    // Who is on the field: yours by their matchup on the foes there, those already in a little ahead, the foes as they
    // come. Tells whether one came in, which takes a step of its own
    function sendIn() {
      changed = came = 0;
      standing = -1;
      // With all of both sides on the field already, the fallen only leave it
      if (sentA === nA && sentF === nF - nA) { for (let i = 0; i < nF; i++) { const x = seats[i]; if (!(x.hp > 0)) x.on = x.due = 0; } return 0; }
      sorted = 0;
      let foes = 0, n = 0;
      for (let i = nA; i < nF && foes < S.foeSlots; i++) if (seats[i].hp > 0) there[foes++] = seats[i];
      // The best of yours as they come, as many as there is room for
      for (let i = 0; i < nA; i++) {
        const x = seats[i];
        if (!(x.hp > 0)) continue;
        const v = edge[i] = AUTO && foes ? edgeOn(x, foes) + (x.on > 0 ? 0.1 : 0) : 0;
        let j = n < S.slots ? n++ : n;
        for (; j > 0 && edge[want[j - 1].i] < v; j--) if (j < n) want[j] = want[j - 1];
        if (j < n) want[j] = x;
      }
      sentA = fill(inA, sentA, want, n, S.slots);
      sentF = fill(inF, sentF, there, foes, S.foeSlots);
      return came;
    }
    // The turn's order, the fastest first, kept while nothing it turns on changes. A tie is drawn on as this browser's
    // sort compares (WAYS, sortAs in the port), and counted where that leaves the order unset (unset)
    function order() {
      q = 0;
      if (sorted > 0) return;
      sorted = 1;
      qn = 0;
      for (let i = 0; i < sentA; i++) if (inA[i] !== null && inA[i].hp > 0) line(inA[i]);
      for (let i = 0; i < sentF; i++) if (inF[i] !== null && inF[i].hp > 0) line(inF[i]);
      if (sorted === 0) tie();
    }
    // One more in the order, behind any as fast as it
    function line(x) {
      const v = spe[x.i] = x.f.spe * (x.st === PARA ? 0.25 : 1);
      let j = qn++;
      x.due = 1;
      while (j > 0 && spe[queue[j - 1].i] < v) { queue[j] = queue[j - 1]; j--; }
      queue[j] = x;
      if (j > 0 && spe[queue[j - 1].i] === v) sorted = 0;
    }
    function tie() {
      let n = 0;
      for (let i = 0; i < sentA; i++) if (inA[i] !== null && inA[i].hp > 0) queue[n++] = inA[i];
      for (let i = 0; i < sentF; i++) if (inF[i] !== null && inF[i].hp > 0) queue[n++] = inF[i];
      const way = WAYS[Math.min(n, WAYS.length - 1)], cmp = (x, y) => spe[y.i] - spe[x.i] || rnd() - 0.5;
      let i = 1;
      if (way === 'run' && n > 1) {
        const desc = cmp(queue[1], queue[0]) < 0;
        let prev = queue[1];
        for (i = 2; i < n; i++) { const o = cmp(queue[i], prev); if (desc ? o >= 0 : o < 0) break; prev = queue[i]; }
        if (desc) for (let x = 0, y = i - 1; x < y; x++, y--) { const t = queue[x]; queue[x] = queue[y]; queue[y] = t; }
      }
      for (; i < n; i++) {
        const x = queue[i];
        let lo = 0, hi = i;
        if (way === 'linear') for (lo = i; lo > 0 && cmp(queue[lo - 1], x) > 0;) lo--;
        else while (lo < hi) { const mid = lo + ((hi - lo) >> 1); if (cmp(x, queue[mid]) < 0) hi = mid; else lo = mid + 1; }
        for (let j = i; j > lo; j--) queue[j] = queue[j - 1];
        queue[lo] = x;
      }
      if (way === 'linear') return;
      for (let j = 0; j < n; j++) { let same = 0; for (let k = 0; k < n; k++) if (spe[queue[k].i] === spe[queue[j].i]) same++; if (same > (way === 'binary' ? 2 : 1)) { ties++; return; } }
    }
    // The foe one of yours goes for: a draw each, which tells nothing where there is but one
    function target(x) {
      if (sentF === 1) { pass(1); return inF[0]; }
      let y = null, top = -1;
      for (let i = 0; i < sentF; i++) {
        const z = inF[i];
        if (z === null || !(z.hp > 0)) continue;
        const p = met(x, z).to, c = caseAt(p, x, z), m = c.best.m, v = Math.max(0, m.p) * (m.tl ? 1 : p.eff[c.pick]) / Math.max(1, z.hp) * (0.95 + rnd() * 0.1);
        if (y === null || v > top) { top = v; y = z; }
      }
      return y;
    }
    // What one's status does first: whether it keeps it from acting (held; before, in the port)
    function held(x) {
      const s = x.st;
      if ((s === SLEEP || s === FREEZE) && x.f.boss > 0) {
        if (x.lost < Math.min(LOCK_MAX, x.cap || Infinity) && (s === SLEEP ? x.lost < x.slept : rnd() >= THAW)) { x.lost++; return true; }
        wake(x);
      } else if (s === SLEEP) {
        if (x.slept > 0) { x.slept--; return true; }
        x.st = 0;
      } else if (s === FREEZE) {
        if (rnd() >= THAW) return true;
        x.st = 0;
      } else if (s === PARA) { x.bit++; return rnd() < FULL_PARA; }
      return false;
    }
    // What its paralysis, its burn or its poison does last (after, in the port)
    function wear(x) {
      if (x.st === PARA) { const n = x.cap || PARA_TURNS; if (n && x.bit >= n) { x.st = x.bit = x.cap = 0; sorted = 0; } } else if (x.st === BURN || x.st === POISON) {
        const big = x.mine === 0 && (S.boss > 0 || x.f.boss > 0), turns = big ? BOSS_DOT : DOT_TURNS, n = Math.max(1, Math.floor(x.full / (big ? x.f.raw.hurt : 8)));
        calm = 0;
        if (tally !== null && x.mine === 0) tally[3 * x.burnt] += n;
        hurt(x, n);
        down(x);
        x.bit++;
        if (turns && x.bit >= turns && x.hp > 0) x.st = x.bit = 0;
      }
    }
    // One's action, and what a legend struck gives back
    function act(x) {
      let skip = false, done = 0;
      if (x.st > 0) skip = held(x);
      if (x.conf > 0 && !skip && --x.conf > 0 && rnd() < SELF_HIT) { calm = 0; hurt(x, x.f.raw.self); down(x); skip = true; }
      if (!skip) {
        if (x.mine > 0) { const y = target(x); done = attack(x, y, met(x, y).to, 1); } else {
          const n = mine();
          if (S.sweeps > 0 && n > 1) sweep(x, n); else { const y = anyOf(n); attack(x, y, met(y, x).from, power); }
        }
      }
      if (x.st !== 0 && over === 0 && x.hp > 0) wear(x);
      if (done > 0 && S.rages > 0 && over === 0) strikeBack();
    }

    // ---- A run ----
    // A course as the runs go by it, its foes made ready, each numbered by the weather it is met under
    const trips = new WeakMap();
    function lay(x) {
      const seen = x.skies.map(() => new Map());
      let foes = 0;
      const stages = x.stages.map((s) => {
        const of = seen[s.sky], foe = (raw) => { let f = of.get(raw); if (!f) of.set(raw, (f = fighter(raw, foes++, x.skies[s.sky], null))); return f; };
        return { ...s, boss: +s.boss, rages: +s.rages, mid: +s.mid, sweeps: +s.sweeps, foes: s.foes.map(foe), way: s.way && { ...s.way, list: s.way.list.map((e) => ({ w: e.w, f: e.f.map(foe) })) } };
      });
      const laid = { stages, foes, known: new Map() };
      trips.set(x, laid);
      return laid;
    }
    const lone = [null];
    // A stage's foes met, as the game's step sets the fight up: a wild one on a zone's way drawn first (way: wayFoe in
    // the port: the species, its level, its form, what making it draws, and whether it sleeps at night). A legend's
    // health and damage grow with your team (lift: the port's aura and meet), as it stands by then
    function begin(stage) {
      S = stage;
      const L = S.lift;
      let most = 0, back = S.back;
      power = S.power;
      if (L) {
        for (let i = 0; i < nA; i++) most += seats[i].f.up;
        const up = L.aura ? (most / nA) ** L.aura : 1, p = L.power * up ** 2 || 1;
        most = Math.floor(L.hp * (L.wide * (L.health * up)));
        power = L.on * p;
        back = L.back * p;
      }
      counter = back * COUNTER;
      burst = back * BURST;
      let foes = S.foes, naps = false;
      if (S.way) {
        let v = rnd() * S.way.total, f = S.way.list[0].f[0];
        for (const e of S.way.list) if ((v -= e.w) <= 0) { f = e.f[Math.floor(rnd() * e.f.length)]; break; }
        pass(S.way.draws + (f.raw.more ? 1 : 0));
        lone[0] = f;
        foes = lone;
        naps = f.raw.naps && rnd() < NIGHT_SLEEP;
      }
      nF = nA + foes.length;
      for (let i = 0; i < foes.length; i++) { const x = seats[nA + i]; x.f = foes[i]; x.hp = x.full = most || x.f.hp; x.st = x.slept = x.lost = x.bit = x.sure = x.cap = x.lock = 0; }
      for (let i = 0; i < nF; i++) { const x = seats[i]; x.on = x.due = x.conf = x.landed = 0; }
      if (naps) inflict(seats[nA], SLEEP);
      sentA = sentF = turn = calm = struck = over = 0;
      sendIn();
      order();
    }
    // The fight on to its end, for max steps at most: the steps taken; over then tells how: 1 the foes down, 2 yours,
    // 3 drawn out
    function play(max) {
      let steps = 0;
      while (over === 0 && steps < max) {
        steps++;
        if (changed > 0 && sendIn() > 0) continue;
        let x = null;
        do {
          if (q === qn) {
            turn++;
            for (let i = nA; i < nF; i++) if (seats[i].lock > 0) seats[i].lock--;
            if (++calm > STALL || turn > ROUNDS) { over = 3; return steps; }
            order();
          }
          x = queue[q++];
        } while (x.due === 0 || x.hp === 0);
        act(x);
      }
      return steps;
    }
    // Experience one of yours gets, and the levels it gains with it, where the fight can give it any (next: as it is a
    // level up, need: what that takes; gainXp in the port)
    let kos = 0;
    function feed(x, n) {
      const i = x.i, was = x.f;
      let f = was;
      for (xp[i] += n; f.grows > 0 && xp[i] >= f.raw.need; f = yours(f.raw.next)) xp[i] -= f.raw.need;
      if (f === was) return;
      x.f = f;
      x.full = f.hp;
      if (x.hp > 0) x.hp += f.hp - was.hp;
    }
    // A foe down that gives some (S.more): what each gets, then the candy of your companion, once enough are down (goal)
    // since its last (kos; the game's buddyKo)
    function gain(foe) {
      for (let i = 0; i < nA; i++) { const x = seats[i]; if (x.f.grows > 0) feed(x, Math.round(foe.raw.xp * (x.on > 0 ? XP_ON : 1) * (x.f.raw.buddy ? XP_BUDDY : 1) * S.more)); }
      for (let i = 0; i < nA; i++) { const x = seats[i]; if (x.f.goal && ++kos >= x.f.goal) { kos = 0; if (x.f.grows > 0) feed(x, x.f.raw.candy); } }
    }
    function share(from, to) { let left = 0, all = 0; for (let i = from; i < to; i++) { left += seats[i].hp; all += seats[i].full; } return left / (all || 1); }
    function heal() { for (let i = 0; i < nA; i++) { const x = seats[i]; x.hp = x.full; x.st = x.slept = x.lost = x.bit = x.conf = x.cap = 0; } }
    function runs(list, course, dice, n, out, o = 0, sums = null) {
      trip = trips.get(course) || lay(course);
      tally = sums;
      nA = list.length;
      // The course is let go of after the runs, one that fails too: the core is kept, and would keep all known of it
      try {
        for (let i = 0; i < MOST; i++) seats[i].mine = +(i < nA);
        for (let i = 0; i < nA; i++) seats[i].own = yours(list[i]);
        // As many hits as fill the rage
        const each = TEAM / (RAGE_TEAM && nA ? Math.min(TEAM, nA) : TEAM);
        fills = 0;
        for (let rage = 0; rage < RAGE - 1e-9; rage += each) fills++;
        for (let r = 0; r < n; r++, o += 5) {
          for (let i = 0; i < 4; i++) state[i] = dice[4 * r + i];
          used = DRAWS;
          ties = 0;
          for (let i = 0; i < nA; i++) { const x = seats[i]; x.f = x.own; x.full = x.f.hp; x.sure = x.lock = 0; xp[i] = x.f.raw.xp; }
          heal();
          let steps = 0, won = 1, far = 0;
          kos = course.ko;
          for (let i = 0; i < trip.stages.length; i++) {
            const stage = trip.stages[i];
            if (stage.heal) heal();
            pass(stage.draws);
            begin(stage);
            steps += stage.steps + play(20000);
            // A fight drawn out goes to the side with more health left, its foe down as any other
            const down = over === 1 || (over === 3 && !stage.hard && share(0, nA) > share(nA, nF));
            if (down && S.more) gain(seats[nA].f);
            if (down || (over === 3 && stage.passes)) continue;
            won = 0;
            far = Math.min(1, Math.max(0, (stage.at + (1 - share(nA, nF))) / course.nodes));
            break;
          }
          out[o] = won; out[o + 1] = won ? share(0, nA) : far; out[o + 2] = steps; out[o + 3] = ties; out[o + 4] = turn;
        }
      } finally { trip = null; }
      return out;
    }
    btCore.like = like;
    return (btCore.core = { runs });
  }
const BT_STATUS = ['', 'burn', 'poison', 'paralysis', 'sleep', 'freeze', 'confusion', 'tri'];
let btCoreRead = null;
function btCoreK(save) {
    const C = NS.CONFIG, X = C.STATUS_FX, B = C.BOSS_STATUS, R = C.STATUS_RESIST, LEG = C.LEGEND_ZONE, types = Object.keys(NS.TYPE_CHART), WAYS = btEngine()?.sortWay;
    if (!WAYS) return null;
    const weigh = (stat) => BT_STATUS.slice(0, 6).map((s) => (X.STAT[s]?.[0] === stat ? X.STAT[s][1] : 1));
    btCoreRead ||= {
      CHART: types.map((a) => types.map((d) => NS.TYPE_CHART[a]?.[d] ?? 1)), EFF_MIN: C.TYPE_EFF_MIN, EFF_MAX: C.TYPE_EFF_MAX, GAP: C.LEVEL_GAP, CRIT: C.CRIT_CHANCE, CRIT_MULT: C.CRIT_MULT, ODDS: C.MULTI_HIT_ODDS, TEAM: C.TEAM_SIZE,
      WA: weigh('atk'), WS: weigh('spa'), WD: weigh('def'), WP: weigh('spd'), THAW: C.THAW_CHANCE, FULL_PARA: C.FULL_PARA_CHANCE, SELF_HIT: C.CONFUSION_SELF_HIT, STATUS_MOVE: C.STATUS_MOVE_CHANCE, PARA_TURNS: X.PARA_TURNS, DOT_TURNS: X.DOT_TURNS,
      BOSS_DOT: B.DOT_TURNS, LOCK_MAX: B.LOCK_MAX, LOCK_CD: B.LOCK_CD, PARA_BLOCK: B.PARA_BLOCK, FADE: BT_STATUS.map((s) => B.FADE?.[s] || null), RESISTED: BT_STATUS.map((s) => R.ON.includes(s)), RESIST_STEP: R.STEP, RESIST_FLOOR: R.FLOOR,
      STALL: C.STALL_ROUNDS, ROUNDS: C.MAX_ROUNDS, RAGE: LEG.RAGE, RAGE_TEAM: !!LEG.RAGE_TEAM, COUNTER: LEG.COUNTER, BURST: LEG.BURST, ZONE_TOTAL: C.BOSS_ZONE_TOTAL, NIGHT_SLEEP: C.NIGHT_SLEEP, XP_ON: C.XP_ACTIVE_BONUS, XP_BUDDY: C.BUDDY_XP_MULT, WAYS,
    };
    return { ...btCoreRead, AUTO: save.autoSwitch !== false };
  }
function btFighter(m, foes = [], zone = null, dittos = null) {
    const G = NS.Game, C = NS.CONFIG, ST = NS.STATUS, MV = NS.MOVES, types = Object.keys(NS.TYPE_CHART), own = G.DEX[m.id].types, s = G.statsOf(m), lv = G.lvl(m), DITTO = 132;
    const code = (x) => { const i = BT_STATUS.indexOf(x); if (i < 1) throw new Error(`status ${x}`); return i; };
    const move = (key, on, tl = false) => {
      const mv = MV[key], hits = tl ? null : C.MULTI_HIT[key], fx = tl ? null : ST.MOVES[key], p = G.movePower(key, on);
      return { t: types.indexOf(mv.type), ph: mv.cat === 'phys', p, acc: G.moveAcc(key, on), st: own.includes(mv.type) ? 1.5 : 1, lo: G.minPower(key), hp: hits == null ? p : mv.power || 0, n: hits == null ? 0 : hits === '2-5' ? -1 : Array.isArray(hits) ? hits.length : hits, ps: Array.isArray(hits) ? [...hits] : null,
        dr: C.DRAIN[key] || 0, fs: fx ? code(fx[0]) : 0, fc: fx ? Math.min(fx[1], ST.capOf(key)) : 0, fire: mv.type === 'fire', tl };
    };
    const moves = [], ail = [], known = new Set(), add = (x) => moves.push(x) - 1, extra = (key) => (key && MV[key] ? add(move(key, m)) : -1);
    for (const [at, key] of G.learnOf(m)) {
      if (at > m.level || !MV[key]) continue;
      if (!C.MOVE_BLACKLIST.includes(key) && G.movePower(key, m) > 0 && !known.has(key)) { known.add(key); add(move(key, m)); }
      if (!(G.movePower(key) > 0) && ST.MOVES[key]) ail.unshift({ t: types.indexOf(MV[key].type), s: code(ST.MOVES[key][0]), c: Math.min(MV[key].acc || ST.MOVES[key][1], ST.capOf(key)) });
    }
    const n = moves.length, struggle = add(move('struggle', undefined, true)), last = n ? null : G.bestMoveAgainst(m, []);
    const none = last ? add({ ...move(last.key, m), p: last.power, acc: last.acc }) : struggle, burst = extra(zone?.burst), counter = extra(zone?.counter);
    return {
      id: m.id, lv, hp: G.maxHp(m), atk: s.atk, def: s.def, spa: s.spa, spd: s.spd, spe: s.spe, t: own.map((x) => types.indexOf(x)), moves, n, struggle, none, burst, counter, ail, no: BT_STATUS.map((x, i) => i > 0 && i < 6 && !ST.canGet({ id: m.id }, x)),
      self: Math.max(1, Math.floor((2 * lv / 5 + 2) * 40 * s.atk / s.def / 50 + 2)), boss: m.rageMax != null, er: m.elite ? C.ELITE.RESIST[m.elite] ?? 1 : 1, hurt: m.elite ? C.ELITE.HURT[m.elite] ?? C.BOSS_STATUS.HURT : C.BOSS_STATUS.HURT,
      as: m.id === DITTO && !dittos ? Object.fromEntries(foes.filter((id) => id !== DITTO).map((id) => [id, btFighter({ ...m, id })])) : null, cp: m.id === DITTO && dittos ? dittos.push(m) - 1 : -1,
      up: m.shiny ? 1 : Math.max(1, Math.min(m.level, C.MAX_LEVEL) / C.MAX_LEVEL * C.UNDERGROUND.RANK_STAT ** G.rankOf(m)), xp: 0, need: 0, next: null, buddy: false, more: false, naps: false,
    };
  }
function btCopy(id, dittos) {
    const G = NS.Game, learns = G.learnOf({ ...dittos[0], id }), kinds = [], made = new Map();
    const by = dittos.map((d) => {
      const m = { ...d, id }, s = G.statsOf(m), known = learns.filter(([at]) => at <= d.level).length;
      if (!made.has(known)) made.set(known, kinds.push(btFighter(m)) - 1);
      return [made.get(known), s.atk, s.spa];
    });
    return { kinds, by };
  }
const btDice = (key) => Int32Array.from([0, 1, 2, 3], (i) => Math.floor(NS.Game.fixedRoll('away', key, i) * 4294967296) | 0);
function btRoll(d) {
    const x = (d[0] + d[1] | 0) + d[3] | 0;
    d[3] = d[3] + 1 | 0; d[0] = d[1] ^ d[1] >>> 9; d[1] = d[2] + (d[2] << 3) | 0; d[2] = (d[2] << 21 | d[2] >>> 11) + x | 0;
    return (x >>> 0) / 4294967296;
  }
function btWayPool(n, adv, dittos) {
    const G = NS.Game, C = NS.CONFIG, FO = NS.FORMS, D = NS.DAYTIME, pool = previewPool(n, adv.chapter), night = D?.phase().key === 'night' && !D.indoorNode(n), made = new Map();
    const plain = pool.map((x) => x.id).filter((x) => !C.ILLUSION?.includes(x) && !G.isLegend(x));
    const foe = (e, level) => {
      let id = previewChain(e.id, level, n.dexCh ?? adv.chapter, true, Infinity).at(-1);
      while (!previewInNode(id, n) && G.PREVO[id]) id = G.PREVO[id].from;
      const key = `${id}|${level}`;
      if (!made.has(key)) {
        for (let i = 0; i < 12; i++) if ((FO?.vivillonHere?.(id, `r${i}`) ?? id) !== id || (FO?.femaleHere?.(id, `r${i}`) ?? id) !== id) throw new Error('forms');
        const m = Object.assign(G.makeMon(id, level, { shiny: false }), { foe: true });
        made.set(key, Object.assign(btFighter(m, [], null, dittos), { xp: btWorth(m), more: !!C.ILLUSION?.includes(id) && plain.length > 0, naps: !!night && !!D.diurnal(id) }));
      }
      return made.get(key);
    };
    return { total: pool.reduce((s, e) => s + e.w, 0), draws: 0, more: G.buffMult('xp'), list: pool.map((e) => ({ w: e.w, f: Array.from({ length: Math.max(1, e.max - e.min + 1) }, (_, k) => foe(e, e.min + k)) })) };
  }
function btWorth(m) {
    const C = NS.CONFIG, low = C.XP_LOW, ref = C.XP_BASE_REF;
    return (low && m.level < low.BELOW ? 1 + (low.MAX - 1) * Math.min(1, (low.BELOW - m.level) / (low.BELOW - 2)) : 1) * NS.Game.levelXp(m.level) / C.XP_WINS_PER_LEVEL * Math.sqrt((NS.BASE_EXP[m.id] || ref) / ref);
  }
const BT_CORE = new Set(['zone', 'wbz', 'elite', 'mraid', 'mch', 'league', 'roam']);
function btArena(f, base, when) {
    const G = NS.Game, A = NS.Adventure, C = NS.CONFIG, LEG = C.LEGEND_ZONE, LZ = NS.LegendZones, WX = NS.WEATHER, K = BT_CORE.has(f.kind) ? btCoreK(base) : null;
    if (!K) return null;
    const types = Object.keys(NS.TYPE_CHART), key = `cc|${f.key}|0`, state = JSON.parse(JSON.stringify({ ...base, mons: btOwn(base), team: [], road: null, muted: true, eventTeams: {}, teamAway: {} }));
    const skies = [], skyOf = (node) => { const W = types.map((t) => WX?.damageMult(node, t) ?? 1), i = skies.findIndex((x) => x.join() === W.join()); return i < 0 ? skies.push(W) - 1 : i; };
    // One as fast as a foe would have the game draw on the tie: another is asked (null)
    const lay = (lead) => G.sandbox(state, () => {
      state.team = [lead];
      const dice = G.awayDice(key), own = btDice(key), stages = [], ways = new Map(), dittos = [];
      // The numbers drawn since asked last, by drawing one more
      const drawn = () => { const x = G.random(); for (let n = 0; n < 500; n++) if (btRoll(own) === x) return n; throw new Error('dice'); };
      G.setDice(btLaying(f, dice));
      if (when != null) G.setClock(when);
      try {
        const adv = btEnter(f), span = btStage(f, adv), nodes = adv.nodes, held = f.ahead ? adv.zone : null;
        G.setDice(dice);
        f.sky ||= btSkyAt(nodes[span.to]);
        if (held) adv.zone = btStandIn(held);
        G.healTeam();
        if (adv.league) adv.league.team = [...G.activeTeam()];
        let heal = false, stops = 0, draws = 0;
        for (let at = span.from; at <= span.to; at++) {
          const n = nodes[at];
          Object.assign(adv, { node: at, battle: null });
          A.step();
          if (n.type === 'heal') { heal = true; stops++; draws += drawn(); if (adv.node === at + 1) continue; }
          const b = adv.battle, foes = b?.enemies, one = foes?.[0], way = !!n.way, plain = C.ENEMY_DAMAGE.static ?? 1, mult = b?.kind === 'gym' ? C.GYM_DAMAGE * (b.gym.power || 1) : C.ENEMY_DAMAGE[b?.kind] ?? 1;
          if (!one || adv.node !== at || b.horde || b.event || b.reward || b.pick || (way && (b.kind !== 'wild' || foes.length > 1))) throw new Error('fight');
          if (held) adv.zone = held;
          const z = LZ.get(b.zone) || {}, met = foes.map((m) => btFighter(m, [], z, way ? [] : dittos)), foeSlots = b.foeSlots || Math.min(b.slots, 3), paces = met.slice(0, foeSlots).map((x) => x.spe);
          // The numbers it drew, less the one on two foes sent in as fast as each other: the core draws that itself (order)
          const used = drawn() - (paces.length - new Set(paces).size);
          if (met.some((x) => x.spe === G.statsOf(G.getMon(lead)).spe)) return null;
          const s = {
            at: at - span.from, steps: 1 + stops, heal, draws: draws + (way ? 0 : used), foes: way ? [] : met, way: null, lift: null, sky: skyOf(n), hard: !!b.elite, passes: way, power: mult * (b.power || 1), back: plain * (b.power || 1),
            slots: b.slots, foeSlots, boss: !!b.boss, rages: !!(b.zone || b.boss), mid: !!b.zone && !z.counter, sweeps: !b.zone && !b.boss && !!C.BOSS_ZONE_TOTAL && b.slots >= C.TEAM_SIZE,
          };
          if (way) {
            const like = JSON.stringify(n);
            G.setDice(null);
            if (!ways.has(like)) ways.set(like, btWayPool(n, adv, dittos));
            G.setDice(dice);
            // What making the foe draws: the rest of what the step drew, past the species, its level, its form, its mask
            // and its sleep (which draws its length too)
            const list = ways.get(like), f0 = list.list.flatMap((e) => e.f).find((x) => x.id === one.id && x.lv === met[0].lv && x.hp === met[0].hp);
            if (!f0) throw new Error('way');
            s.way = { ...list, draws: used - 2 - (f0.more ? 1 : 0) - (f0.naps ? 1 : 0) - (one.status ? 1 : 0) };
          } else if (!b.elite && (n.megaRaid || b.zone)) {
            // The health and the damage your team raises: its health before what multiplies it, asked as far as its
            // figures go (fine), and held to that of the one met here
            const k = n.megaRaid ? NS.MegaChapters.knobs(n.megaRaid) : LZ.knobs(n.zone, n.id), fine = 2 ** (52 - Math.ceil(Math.log2(one.hp))), up = one.aura || 1;
            const L = s.lift = { aura: LEG.AURA || 0, power: k.power ?? LEG.POWER, health: k.hp ?? LEG.HP, wide: b.slots >= C.TEAM_SIZE ? 1 + C.ENEMY_HP_PER_ALLY * (C.TEAM_SIZE - 1) : 1, hp: G.maxHp({ ...one, hpMult: fine }) / fine, on: mult, back: plain };
            if (Math.floor(L.hp * (L.wide * (L.health * up))) !== met[0].hp || L.power * up ** 2 !== b.power) throw new Error('lift');
          }
          // The experience its foe down gives, on a zone's way and at the end of a fight alike; none in Elite
          s.more = way ? s.way.more : b.elite ? 0 : G.buffMult('xp');
          if (s.more && !way) met[0].xp = btWorth(one);
          stages.push(s);
          heal = false; stops = 0; draws = 0;
        }
        return { stages, dittos };
      } finally { G.setDice(null); if (when != null) G.setClock(null); }
    });
    let laid = null;
    try { for (const m of state.mons.filter((x) => btCan(f, x)).slice(0, 24)) if ((laid = lay(m.uid))) break; } catch (e) { fault(`core ${f.kind}`, e); }
    if (!laid) return null;
    const { stages, dittos } = laid, copies = new Map(), copyOf = (id) => copies.get(id) || copies.set(id, btCopy(id, dittos)).get(id);
    const box = [], places = new Map(), known = new WeakMap(), met = stages.flatMap((s) => [...s.foes, ...(s.way ? s.way.list.flatMap((e) => e.f) : [])]);
    const ids = [...new Set(met.map((x) => x.id))], most = stages.reduce((n, s) => n + (s.more ? Math.max(...(s.way ? s.way.list.flatMap((e) => e.f) : s.foes).map((x) => x.xp)) * s.more : 0), 0) * K.XP_ON;
    // A Pokémon with the levels the fight can give it (gain), and as your companion what its candy takes and gives at each
    const make = (m) => {
      const f0 = btFighter(m, ids), cap = most ? G.capFor(m) : 0;
      if (dittos.length && !f0.as) f0.copy = copyOf(m.id);
      if (m.lent || m.level >= cap) return f0;
      const buddy = state.buddy?.uid === m.uid, as = (x, level) => Object.assign(x, buddy ? { buddy, goal: G.buddyGoal({ ...m, level }), candy: G.candyXp({ ...m, level }) } : {});
      as(f0, m.level).xp = m.xp || 0;
      let have = f0.xp + stages.length + most * (buddy ? K.XP_BUDDY : 1);
      for (let x = f0, lv = m.level; lv < cap && have + (x.candy || 0) >= (x.need = G.xpForNext(lv, m)); x = x.next) { have -= x.need; x.next = btFighter({ ...m, level: ++lv }, ids); as(x.next, lv); }
      return f0;
    };
    const place = (m) => {
      let i = known.get(m);
      if (i !== undefined) return i;
      const mon = { ...m }; delete mon.hp; delete mon.status;
      const like = JSON.stringify(mon);
      if ((i = places.get(like)) === undefined) {
        // A shiny one the save holds gets its region's bonus of your shiny Pokédex, a borrowed one that of its owner (sb)
        const j = state.mons.findIndex((x) => x.uid === mon.uid);
        if (!mon.lent) state.mons[j < 0 ? state.mons.length : j] = mon;
        places.set(like, (i = box.push(G.sandbox(state, () => make(mon))) - 1));
      }
      known.set(m, i);
      return i;
    };
    return { K, box, place, course: { stages, skies, nodes: stages.at(-1).at + 1, ko: state.buddy?.ko || 0 }, core: null };
  }
const BT_PART = 30;
async function btCorePlay(job, arena, teams, dice, n) {
    const out = new Float64Array(teams.length * n * 5), core = (arena.core ||= btCore(arena.K));
    for (const [t, team] of teams.entries()) {
      const list = team.map((i) => arena.box[i]);
      for (let r = 0; r < n; r += BT_PART) {
        const m = Math.min(BT_PART, n - r);
        core.runs(list, arena.course, dice.subarray(r * 4, (r + m) * 4), m, out, (t * n + r) * 5);
        job.runs += m;
        if (btDue()) await btYield();
        if (job.stop) throw new Error('stopped');
      }
    }
    return out;
  }
function btMakeEngine() {
    const G = NS.Game, C = NS.CONFIG, STORY = NS.STORY, MOVES = NS.MOVES, CHART = NS.TYPE_CHART, ST = NS.STATUS, LZ = NS.LegendZones, WX = NS.WEATHER, DITTO = 132;
    const reads = ['random', 'statsOf', 'maxHp', 'lvl', 'learnOf', 'movePower', 'moveAcc', 'minPower', 'hitPowers', 'bestMoveAgainst', 'activeTeam', 'teamMons', 'getMon'];
    if (!G?.DEX || !C || !MOVES || !CHART || !ST || !LZ || reads.some((k) => typeof G[k] !== 'function')) return null;
    const rnd = () => G.random(), pick = (list) => list[Math.floor(rnd() * list.length)];
    // The chapter step whose catches open the souls' drop (So's P), found once
    let soulAt;
    const soulStep = () => (soulAt !== undefined ? soulAt : (soulAt = STORY.CHAPTERS.flatMap((c) => c.steps || []).find((s) => s.once === C.SOULS?.once) || null));
    // A branch of the game's the port does not play, met in a fight: that run is left to the game's steps, the port
    // kept on (btTrial)
    const unported = (what) => Object.assign(new Error(what), { unported: true });
    // By run (its adv, on a copy of the save): who has played its fights so far ('game', the game's steps, or 'port',
    // fight), and the attackers that missed, as one that missed does not miss its next attack (the game's Dt): kept from
    // one fight to the next as the game keeps them, and gone with the run (a Pokémon of each copy of the save is its
    // own), so that no table held for the page fills with them. The level caps are the run's too (capsOf)
    const runs = new WeakMap();
    const runOf = (adv) => { let r = runs.get(adv); if (!r) runs.set(adv, (r = { by: null, noMiss: new WeakSet(), caps: null, capsAt: null })); return r; };
    // The level caps of a run by Pokémon, from one fight to the next until a chapter opens or a badge is won, all they
    // turn on (STORY.nextGymOf): with the whole story beaten the game goes through every chapter for each, a quarter of
    // the time a League took
    function capsOf(adv) {
      const run = runOf(adv), at = `${adv.unlocked}|${adv.badges?.length}`;
      if (run.capsAt !== at) { run.capsAt = at; run.caps = new Map(); }
      return run.caps;
    }
    // A turn's order: this browser's Array.prototype.sort, comparison for comparison. The game breaks a speed tie with a
    // draw in its comparator, so the pairs the sort compares, and which of the two comes first, decide the draws and the
    // order. The builtin cannot be called here: once V8 optimizes the calling code it may put an insertion sort of its own
    // in place of the call (since Chrome 149), comparing other pairs, which the game's own call may be by then too
    // (unset). Under 64 entries Chrome's is a binary insertion sort ('binary'), from some length on after taking a natural
    // run ('run': 16 entries in Chrome 153, 8 in Chrome 147); Safari 26's is one too, up to 7 entries; Firefox 148's
    // looks for an entry's place from the end, up to 8 entries ('linear'). A team of six and its foe are 7
    function sortAs(way, a, cmp) {
      const n = a.length;
      let i = 1;
      if (way === 'run' && n > 1) {
        const desc = cmp(a[1], a[0]) < 0;
        let prev = a[1];
        for (i = 2; i < n; i++) { const o = cmp(a[i], prev); if (desc ? o >= 0 : o < 0) break; prev = a[i]; }
        if (desc) for (let x = 0, y = i - 1; x < y; x++, y--) { const t = a[x]; a[x] = a[y]; a[y] = t; }
      }
      for (; i < n; i++) {
        const x = a[i];
        let lo = 0, hi = i;
        if (way === 'linear') for (lo = i; lo > 0 && cmp(a[lo - 1], x) > 0;) lo--;
        else while (lo < hi) { const mid = lo + ((hi - lo) >> 1); if (cmp(x, a[mid]) < 0) hi = mid; else lo = mid + 1; }
        for (let j = i; j > lo; j--) a[j] = a[j - 1];
        a[lo] = x;
      }
    }
    // The way this browser's builtin goes, by length (2 to 24, the last for longer ones), found once on arrays full of
    // ties; none where it is another one, whose ties are then all left unset
    const sortWay = (() => {
      let s = 7;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [];
      for (let n = 2; n <= 24; n++) {
        let ways = ['binary', 'linear', 'run'];
        for (let t = 0; t < 6 && ways.length; t++) {
          const items = Array.from({ length: n }, (_, i) => ({ i, v: Math.floor(r() * 3) })), draws = Array.from({ length: 4 * n * n }, r);
          const log = (sort) => { const q = items.slice(), got = []; let k = 0; sort(q, (x, y) => { const d = y.v - x.v || draws[k++] - 0.5; got.push(x.i, y.i, d); return d; }); return got.join(); };
          const real = log((q, c) => q.sort(c));
          ways = ways.filter((way) => real === log((q, c) => sortAs(way, q, c)));
        }
        out[n] = ways[0];
      }
      return out;
    })();
    // A Mega zone shut to the step it is at (tn): its capture made, its ✦ step past, an Elite tier no longer open
    function megaShut(z) {
      if (!z || !LZ.get(z.id)?.mega) return false;
      const MR = NS.MegaRaid;
      return z.mcap ? !!MR?.capDone(z.id) : z.chroma ? LZ.chromaStage(z.id) !== 2 : !!z.elite && (!MR?.capDone(z.id) || !LZ.eliteCan(z.id, z.elite));
    }

    // The game's steps on adv (S.adv, in the sandbox), ported. elite: an Elite fight, over when the fight is; else the
    // steps of an Underground run, or of a Battle Tower or Candy Factory run, fights and stops one after the other, or
    // a fight of a zone's, a chapter's or a league's run (fight). fix: the team the same all along, as in one fight. The
    // game's functions these follow, by their names in build 19ed988358: As (a step), gt (a step off a fight), Ea (a
    // fight starting), Yn (sending in), So (a foe down), Gn (a Pokémon down), yr (a defeat), mt and Ut (a floor cleared,
    // the run over). A branch not ported throws, the run then left to the game's steps from its start. gone: the time
    // away (away), whose foes are met here too (meet), whose berries run out on the way, and which a Ball that holds ends
    function world(adv, elite, fix = elite, gone = false, share = null) {
      const S = G.S, noMiss = runOf(adv).noMiss;
      let ended = null, ties = 0, tied = null;
      // Stats, max HP and level by Pokémon, worked out again when its species, level, rank or multipliers change
      const figs = new WeakMap();
      const fig = (m) => {
        let x = figs.get(m);
        if (!x || x.id !== m.id || x.lv !== m.level || x.rk !== m.rank || x.sm !== m.statMult || x.hm !== m.hpMult) figs.set(m, (x = { id: m.id, lv: m.level, rk: m.rank, sm: m.statMult, hm: m.hpMult, s: G.statsOf(m), hp: G.maxHp(m), l: G.lvl(m) }));
        return x;
      };
      const statsOf = (m) => fig(m).s, maxHp = (m) => fig(m).hp, lvl = (m) => fig(m).l;
      // A Pokémon as the runs that keep share know it again: its figures, and for yours which one it is and its moves set
      // aside; '' for a foe with moves set aside or a run's own
      const part = (m) => { const x = fig(m), s = x.s; return (x.part ??= m.foe && (m.ban || m.src) ? '' : `${m.foe ? '' : `${m.uid}|${m.ban || ''}|`}${m.id}|${m.level}|${x.l}|${x.hp}|${s.atk}|${s.def}|${s.spa}|${s.spd}`); };
      const curHp = (m) => (m.hp == null ? maxHp(m) : Math.min(m.hp, maxHp(m)));
      // The team: in one fight it does not change (the game's activeTeam filters the same road the same way at each
      // call); a run's changes its order at camps and on the road, so it is read from the game each time as the game's
      // steps do. A Battle Tower or Candy Factory run's (the Tower's or CandyRun's team) is the run's Pokémon standing,
      // the first TEAM_SIZE (CANDY_RUN.TEAM) of them, and for the Tower those one of a kind (by singleOf) and of about
      // the floor's level (MARGIN below it at most; those over it by more than ABOVE, since v0.6.30, last, the lowest
      // level and then the weakest first), none unique (since v0.6.32, whose new runs hold none: one begun before may):
      // the game works it out from the run's Pokémon, for the Tower the whole box, with their stats at each call; here
      // the HP comes from the figures above, the Tower's list is worked out once a floor, and who comes once and in
      // which order over the level once a run, as no level or stat total changes in one
      let fixIn = null, fixMons = null, byUid = null;
      const fresh = () => { if (fix) { fixIn = G.activeTeam(); fixMons = G.teamMons(); byUid = new Map(fixMons.map((m) => [m.uid, m])); } };
      fresh();
      const getMon = (u) => byUid?.get(u) ?? G.getMon(u);
      const TW = NS.Tower, CR = NS.CandyRun, margin = C.TOWER?.MARGIN, above = C.TOWER?.ABOVE;
      const total = (m) => { const s = statsOf(m); return s.hp + s.atk + s.def + s.spa + s.spd + s.spe; };
      let towerRun = null, towerAt = 0, towerKinds = [], towerRise = [], towerList = [];
      function runTeam() {
        if (adv.tower.kind === 'candy') return (CR.run()?.mons || []).filter((m) => curHp(m) > 0).slice(0, C.CANDY_RUN.TEAM).map((m) => m.uid);
        const run = TW.run();
        if (!run) return [];
        if (run !== towerRun) {
          const seen = new Set();
          towerRun = run; towerAt = 0;
          towerKinds = (run.mons || []).filter((m) => { const k = G.singleOf(m.id) || m.id; return !G.DEX[m.id]?.unique && !seen.has(k) && !!seen.add(k); });
          towerRise = above == null ? [] : [...towerKinds].sort((a, b) => a.level - b.level || total(a) - total(b));
        }
        if (run.floor !== towerAt) {
          const lv = TW.levelOf(run.floor), low = margin == null ? -Infinity : lv - margin, top = above == null ? Infinity : lv + above;
          towerAt = run.floor;
          towerList = [...towerKinds.filter((m) => m.level >= low && m.level <= top), ...towerRise.filter((m) => m.level > top)];
        }
        const out = [];
        for (const m of towerList) if (curHp(m) > 0 && out.push(m.uid) >= C.TEAM_SIZE) break;
        return out;
      }
      const activeTeam = () => fixIn || (adv.tower ? runTeam() : G.activeTeam());
      const teamMons = () => fixMons || (adv.tower ? runTeam().map(getMon).filter(Boolean) : G.teamMons());
      // By fight: the matchups (the game's memo, kept as long as a fight), the moves picked (on one target, on several),
      // those that may knock a target out and those that may give it a status, the weather
      let fightOf = null;
      const memo = new Map(), picks = new Map(), picksN = new Map(), sure = new Map(), ails = new Map(), weathers = new Map();
      // A step's wild ones (previewPool), kept while the time away stays in one hour, under one sky
      let pools = new WeakMap();
      const poolOf = (n) => { let v = pools.get(n); if (!v) pools.set(n, (v = previewPool(n, adv.chapter))); return v; };
      // What the weather and the night weigh on, worked out again once they change (the matchups stay the fight's)
      let sky = null;
      const skyKey = () => (sky ??= String(WX?.current?.(node()) ?? ''));
      const newSky = () => { for (const x of [picks, picksN, sure, ails, weathers]) x.clear(); sky = null; };
      const newHour = () => { pools = new WeakMap(); newSky(); };
      const onFight = () => { if (fightOf !== adv.battle) { fightOf = adv.battle; memo.clear(); newSky(); } };
      const node = () => adv.nodes?.[adv.node];

      function typeEff(type, defTypes, raw = false) {
        let m = 1;
        for (const d of defTypes) m *= CHART[type]?.[d] ?? 1;
        return raw ? m : Math.min(C.TYPE_EFF_MAX, Math.max(C.TYPE_EFF_MIN, m));
      }
      const statMult = (mon, stat) => { const x = C.STATUS_FX.STAT[mon.status]; return x && x[0] === stat ? x[1] : 1; };
      function struggle() {
        const m = MOVES.struggle;
        return { key: 'struggle', name: m.name, type: m.type, cat: m.cat, power: G.movePower('struggle'), acc: G.moveAcc('struggle'), typeless: true };
      }
      const weatherMult = (type) => { let v = weathers.get(type); if (v === undefined) weathers.set(type, (v = WX?.damageMult(node(), type) ?? 1)); return v; };
      // A Pokémon's key in the fight's memos, by species, level, rank and status: made once for those by Pokémon, so a
      // memo met again makes no string; the memos by two Pokémon hold a map by the first (inner) of maps by the second
      const whos = new WeakMap();
      const who = (m) => {
        let x = whos.get(m);
        if (!x || x.id !== m.id || x.lv !== m.level || x.rk !== m.rank || x.st !== m.status) whos.set(m, (x = { id: m.id, lv: m.level, rk: m.rank, st: m.status, k: `${m.uid}|${m.id}|${m.level}|${m.rank || 0}|${m.status || ''}` }));
        return x.k;
      };
      const inner = (map, m) => { const k = who(m); let x = map.get(k); if (!x) map.set(k, (x = new Map())); return x; };
      // What two Pokémon come to (work, what it is called) is the same in a fight for the same Pokémon, levels and
      // statuses, so worked out once (map: that fight's). The same two also meet again run after run (a trainer's team, a
      // route's wild ones, a tunnel's foes), so with share it is worked out once for all of them, under all it turns on:
      // the two (part) and the weather. Not with a status weighing on a stat, which their figures leave out
      const weighs = (m) => !!C.STATUS_FX.STAT[m.status];
      function known(what, a, b, work) {
        const x = share && !weighs(a) && !weighs(b) ? part(a) : '', y = x && part(b);
        if (!y) return work(a, b);
        const key = `${what}|${x}|${y}|${skyKey()}`;
        let v = share.get(key);
        if (v === undefined) share.set(key, (v = work(a, b)));
        return v;
      }
      function inFight(map, what, a, b, work) {
        const by = inner(map, a), k = who(b);
        let v = by.get(k);
        if (!v) by.set(k, (v = known(what, a, b, work)));
        return v;
      }

      // The move a Pokémon uses on its targets, the most damage expected
      function bestMove(att, targets) {
        if (Array.isArray(targets)) {
          let key = who(att);
          for (const d of targets) key += `|${who(d)}`;
          let mv = picksN.get(key);
          if (!mv) picksN.set(key, (mv = pickMove(att, targets)));
          return mv;
        }
        return inFight(picks, 'pick', att, targets, pickOne);
      }
      const pickOne = (att, def) => pickMove(att, [def]);
      function pickMove(att, targets) {
        const types = G.DEX[att.id].types, st = statsOf(att);
        const defs = targets.map((d) => { const s = statsOf(d); return { types: G.DEX[d.id].types, def: s.def * statMult(d, 'def'), spd: s.spd * statMult(d, 'spd') }; });
        let best = null, top = 0, any = false;
        for (const [lv, key] of G.learnOf(att)) {
          if (lv > att.level || C.MOVE_BLACKLIST.includes(key)) continue;
          const mv = MOVES[key], power = mv ? G.movePower(key, att) : 0;
          if (power <= 0) continue;
          any = true;
          const phys = mv.cat === 'phys', a = phys ? st.atk * statMult(att, 'atk') : st.spa * statMult(att, 'spa');
          const w = G.moveAcc(key, att) / 100 * (types.includes(mv.type) ? 1.5 : 1) * weatherMult(mv.type);
          let sum = 0;
          for (const { types: dt, def, spd } of defs) sum += ((2 * lvl(att) / 5 + 2) * power * a / Math.max(1, phys ? def : spd) / 50 + 2) * w * typeEff(mv.type, dt);
          if (sum > top) { top = sum; best = key; }
        }
        if (!best) return any ? struggle() : G.bestMoveAgainst(att, defs[0].types);
        const m = MOVES[best];
        return { key: best, name: m.name, type: m.type, cat: m.cat, power: G.movePower(best, att), acc: G.moveAcc(best, att) };
      }

      // One attack's roll: hit, effectiveness, hits, crit, damage (who: the attacker as its misses are kept)
      function roll(att, def, move = null, by = att) {
        if (!move && att.id === DITTO && def.id !== DITTO) att = { ...att, id: def.id };
        const mv = move || bestMove(att, def), r = { move: mv, damage: 0, miss: false, crit: false, eff: 1, nothing: false };
        if (mv.power <= 0) { r.nothing = true; return r; }
        if (by && noMiss.has(by)) noMiss.delete(by);
        else if (rnd() * 100 > mv.acc) { if (by) noMiss.add(by); r.miss = true; return r; }
        r.eff = mv.typeless ? 1 : typeEff(mv.type, G.DEX[def.id].types);
        if (r.eff === 0) return r;
        const powers = mv.typeless ? null : G.hitPowers(mv.key);
        if (powers) {
          r.hits = powers.map((p) => { const crit = rnd() < C.CRIT_CHANCE; return { d: damage(att, def, { ...mv, power: p }, r.eff, crit, 0.85 + rnd() * 0.15), crit }; });
          sumHits(r);
          return r;
        }
        r.crit = rnd() < C.CRIT_CHANCE;
        r.damage = damage(att, def, mv, r.eff, r.crit, 0.85 + rnd() * 0.15);
        return r;
      }
      function sumHits(r) { r.damage = r.hits.reduce((s, h) => s + h.d, 0); r.crit = r.hits.some((h) => h.crit); }
      function scale(r, k) {
        if (!r.damage) return;
        if (!r.hits) { r.damage = Math.max(1, Math.round(r.damage * k)); return; }
        for (const h of r.hits) h.d = Math.max(1, Math.round(h.d * k));
        sumHits(r);
      }
      function trimHits(r, def) { // hits past the target's fall do not land
        if (!r.hits || !r.damage) return;
        let hp = r.from = curHp(def), n = 0;
        for (; n < r.hits.length && hp > 0;) hp -= r.hits[n++].d;
        r.hits.length = n; sumHits(r);
      }
      function damage(att, def, mv, eff, crit, k) {
        const a = statsOf(att), d = statsOf(def), phys = mv.cat === 'phys';
        const atk = phys ? a.atk * statMult(att, 'atk') : a.spa * statMult(att, 'spa'), dfn = phys ? d.def * statMult(def, 'def') : d.spd * statMult(def, 'spd');
        const stab = mv.typeless ? 1 : (G.DEX[att.id].types.includes(mv.type) ? 1.5 : 1) * weatherMult(mv.type);
        const base = (2 * lvl(att) / 5 + 2) * mv.power * atk / dfn / 50 + 2, gap = C.LEVEL_GAP ** (lvl(att) - lvl(def));
        return Math.max(1, Math.floor(base * stab * eff * gap * (crit ? C.CRIT_MULT : 1) * k));
      }
      const foeDamage = (b) => (b.kind === 'gym' ? C.GYM_DAMAGE * (b.gym.power || 1) : (C.ENEMY_DAMAGE[b.kind] ?? 1) * (b.power || 1));
      // The move that surely knocks the target out, the most accurate, of those the strongest: the first of knocks whose
      // least damage takes the health left, a foe's as its fight has it
      function finisher(b, att, def, ally) {
        const a = att.id === DITTO && def.id !== DITTO ? { ...att, id: def.id } : att, hp = curHp(def), k = ally ? 1 : foeDamage(b);
        const got = inFight(sure, 'sure', a, def, knocks).find(([, dmg]) => (ally ? dmg : Math.max(1, Math.round(dmg * k))) >= hp);
        return got && { att: a, mv: got[0] };
      }
      // A Pokémon's moves with the least damage each does to a target, in the order finisher takes them, less those doing
      // no more than one before them
      function knocks(a, def) {
        const types = G.DEX[def.id].types, list = [];
        for (const [lv, mk] of G.learnOf(a)) {
          if (lv > a.level || C.MOVE_BLACKLIST.includes(mk)) continue;
          const mv = MOVES[mk], power = mv ? G.movePower(mk, a) : 0;
          if (power <= 0) continue;
          const m = { key: mk, name: mv.name, type: mv.type, cat: mv.cat, power, acc: G.moveAcc(mk, a) }, eff = typeEff(mv.type, types);
          if (eff !== 0) list.push([m, damage(a, def, { ...m, power: G.minPower(mk) }, eff, false, 0.85)]);
        }
        let top = 0;
        return list.sort(([x], [y]) => y.acc - x.acc || y.power - x.power).filter(([, dmg]) => dmg > top && (top = dmg));
      }

      // Statuses: a boss's resistance growing with each landed, its sleep and freeze fading
      const resist = (n) => Math.max(C.STATUS_RESIST.FLOOR, C.STATUS_RESIST.STEP ** n);
      const resistAvg = () => { const n = C.STATUS_RESIST.EDGE_LANDS; let s = 0; for (let i = 0; i < n; i++) s += resist(i); return s / n; };
      const resisted = (s) => C.STATUS_RESIST.ON.includes(s);
      const chanceMult = (mon, b, s) => (mon?.elite ? C.ELITE.RESIST[mon.elite] ?? 1 : 1) * (resisted(s) ? (b ? resist(b.sr?.[mon.uid] || 0) : resistAvg()) : 1);
      const fade = (s, n) => { const f = C.BOSS_STATUS.FADE?.[s]; return f?.length ? f[Math.min(n, f.length) - 1] : null; };
      function landed(b, mon, s) {
        if (!resisted(s)) return;
        const n = (b.sr ||= {})[mon.uid] = (b.sr[mon.uid] || 0) + 1, cap = mon.rageMax != null && fade(s, n);
        if (cap) { mon.stCap = cap; if (s === 'sleep') mon.sleep = 1 + Math.floor(rnd() * cap); }
      }
      const paraTurns = (mon) => mon.stCap ?? C.STATUS_FX.PARA_TURNS;
      const bossHurt = (mon) => (mon.elite ? C.ELITE.HURT[mon.elite] ?? C.BOSS_STATUS.HURT : C.BOSS_STATUS.HURT);

      // Who is where
      const alive = () => teamMons().filter((m) => curHp(m) > 0);
      const enemiesUp = (b) => b.enemies.filter((m) => m.hp > 0);
      const alliesIn = (b) => { const t = activeTeam(); return b.allies.map((u) => getMon(u)).filter((m) => m && curHp(m) > 0 && t.includes(m.uid)); };
      const foesIn = (b) => b.foes.map((u) => b.enemies.find((m) => m.uid === u)).filter((m) => m && m.hp > 0);
      const foeSlots = (b) => b.foeSlots || Math.min(b.slots, 3);

      // Sending in: the team ordered by matchup (how many hits each side needs, both without a status), the Pokémon
      // picked first
      const calm = (m) => (m.status ? { ...m, status: null } : m);
      function hits(a, d, hp, pair) {
        const x = a.id === DITTO && d.id !== DITTO ? { ...a, id: d.id } : a, mv = bestMove(x, d);
        const eff = mv.power <= 0 ? 0 : mv.typeless ? 1 : typeEff(mv.type, G.DEX[d.id].types);
        pair.weak = eff;
        const per = eff ? damage(x, d, mv, eff, false, 0.925) * (mv.acc ?? 100) / 100 : 0;
        return per > 0 ? Math.max(1, hp / per) : 1e3;
      }
      function meets(mon, foe) {
        const pair = { v: 0, in: 0, out: 0, weak: 0 };
        pair.out = hits(mon, foe, maxHp(foe), pair);
        pair.in = hits(foe, mon, maxHp(mon), pair); // the foe's move leaves its effectiveness in weak
        pair.v = Math.log2(pair.in / pair.out);
        return pair;
      }
      function matchup(mon, foe) {
        const key = `${mon.uid}|${mon.id}|${mon.level}|${mon.rank || 0}|${foe.uid}|${foe.id}`;
        let v = memo.get(key);
        if (v == null) memo.set(key, (v = known('meet', calm(mon), calm(foe), meets)));
        return v;
      }
      // Against several foes at once, weigh the best target against all their attacks and the worst weakness.
      // A horde, a lone foe and the Tower's choice of form still go by the mean matchup.
      function scoreAgainst(mon, foes) {
        if (foes.length < 2 || adv.battle?.horde) return foes.reduce((t, f) => t + matchup(mon, f).v, 0) / foes.length;
        let incoming = 0, best = 0, weak = 0;
        for (const f of foes) {
          const pair = matchup(mon, f);
          incoming += 1 / pair.in;
          best = Math.max(best, 1 / pair.out);
          weak = Math.max(weak, pair.weak);
        }
        return Math.log2(best / incoming) - (weak >= 4 ? 1.5 : weak >= 2 ? 0.5 : 0);
      }
      function order(mons, foes, cur = []) {
        if (S.autoSwitch === false || !foes.length) return mons;
        const s = (m) => scoreAgainst(m, foes) + (cur.includes(m.uid) ? 0.1 : 0);
        return mons.map((m, i) => ({ m, i, s: s(m) })).sort((x, y) => y.s - x.s || x.i - y.i).map((x) => x.m);
      }
      function fill(slots, want, n) {
        const out = [];
        for (let i = 0; i < n; i++) {
          const cur = slots[i];
          if (cur && want.includes(cur)) continue;
          const next = want.find((u) => !slots.includes(u)) || null;
          if (next || cur) { slots[i] = next; out.push({ slot: i, out: cur || null, uid: next }); }
        }
        while (slots.length && !slots[slots.length - 1]) slots.pop();
        return out;
      }
      // In the Battle Tower a Pokémon of more than one form takes the one best against the foes sent in (Za: the
      // plates of Arceus)
      function forms(foes) {
        const ev = [];
        if (!adv.tower || (adv.tower.kind || 'tower') !== 'tower' || !foes.length) return ev;
        for (const m of alive()) {
          if (!(m.forms?.length > 1)) continue;
          const score = (id) => foes.reduce((s, f) => s + matchup(id === m.id ? m : { ...m, id }, f).v, 0) / foes.length + (id === m.id ? 0.05 : 0);
          let best = m.id, top = score(m.id);
          for (const id of m.forms) {
            if (id === m.id || !G.DEX[id]) continue;
            const v = score(id);
            if (v > top) { best = id; top = v; }
          }
          if (best !== m.id) { ev.push({ type: 'plate', uid: m.uid, from: m.id, to: best }); m.id = best; }
        }
        return ev;
      }
      function sendIn(b) {
        const ev = [], foes = enemiesUp(b).slice(0, foeSlots(b));
        ev.push(...forms(foes));
        let mons = order(alive(), foes, b.allies);
        const pk = mons.find((m) => m.uid === b.pick);
        if (pk) mons = [pk, ...mons.filter((m) => m !== pk)];
        for (const x of fill(b.allies, mons.slice(0, b.slots).map((m) => m.uid), b.slots)) {
          const was = x.out && getMon(x.out);
          if (was) delete was.confused;
          ev.push({ type: 'send', side: 'ally', ...x, outKo: !was || curHp(was) <= 0 || !activeTeam().includes(was.uid) });
        }
        const n = foeSlots(b);
        for (const x of fill(b.foes, enemiesUp(b).slice(0, n).map((m) => m.uid), n)) ev.push({ type: 'send', side: 'enemy', ...x, outKo: true });
        if (ev.length) b.queue = b.queue.filter((q) => (q.side === 'ally' ? b.allies : b.foes).includes(q.uid));
        return ev;
      }

      // A turn's order (fastest first, a tie drawn on), an ally's target
      const speOf = (m) => statsOf(m).spe * (m.status === 'paralysis' ? 0.25 : 1);
      function queue(b) {
        const q = alliesIn(b).map((m) => ({ side: 'ally', uid: m.uid, spe: speOf(m) }));
        for (const m of foesIn(b)) q.push({ side: 'enemy', uid: m.uid, spe: speOf(m) });
        const way = wayOf(q.length);
        let drawn = false;
        sortAs(way, q, (x, y) => y.spe - x.spe || ((drawn = true), rnd() - 0.5));
        const open = drawn && unset(q, way);
        if (open) { ties++; tied ||= open; }
        b.queue = q.map((x) => ({ side: x.side, uid: x.uid }));
      }
      // Those as fast as each other that leave the turn's order unset, if any: three or more, as which of them are
      // compared goes by how the sort is done (sortAs). Two are compared once whichever way it is, so their draw and
      // their order are set, unless the sort takes a run first, which may compare them again, or goes a way unknown here;
      // but for one tie of a page, on which V8 starts the sort over (btTrial). Firefox has the one way, optimized or
      // not, which sets them all
      const wayOf = (n) => sortWay[Math.min(n, sortWay.length - 1)];
      const unset = (q, way) => (way === 'linear' ? undefined : q.map((x) => q.filter((y) => y.spe === x.spe)).find((g) => g.length > (way === 'binary' ? 2 : 1))?.map((x) => x.uid));
      // Such a tie in the order the game drew as the fight began, before the port took it on (fight)
      function opened(b) {
        const q = (b.queue || []).map((x) => ({ ...x, m: x.side === 'ally' ? getMon(x.uid) : b.enemies.find((e) => e.uid === x.uid) })).filter((x) => x.m);
        for (const x of q) x.spe = speOf(x.m);
        return unset(q, wayOf(q.length)) ? 1 : 0;
      }
      function target(att, foes) {
        let best = foes[0], top = -1;
        for (const f of foes) {
          const types = G.DEX[f.id].types, mv = bestMove(att.id === DITTO && f.id !== DITTO ? { ...att, id: f.id } : att, f);
          const s = Math.max(0, mv.power) * (mv.typeless ? 1 : typeEff(mv.type, types)) / Math.max(1, f.hp) * (0.95 + rnd() * 0.1);
          if (s > top) { top = s; best = f; }
        }
        return best;
      }

      // Damage taken, a Pokémon down, the end
      function hurt(mon, n) {
        mon.hp = Math.max(0, curHp(mon) - n);
        if (n > 0 && mon.mask) { delete mon.mask; mon.unmasked = true; }
        return mon.hp;
      }
      const reveal = (mon) => (mon.unmasked ? (delete mon.unmasked, [{ type: 'reveal', uid: mon.uid }]) : []);
      function drain(att, r, hpBefore) {
        const k = C.DRAIN[r.move.key], got = Math.min(r.damage, hpBefore);
        if (!k || !got || curHp(att) <= 0) return;
        const n = Math.min(maxHp(att) - curHp(att), Math.max(1, Math.ceil(maxHp(att) * k)));
        if (n > 0) { att.hp = curHp(att) + n; if (adv.tower && att.src) att.dr = (att.dr || 0) + n; Object.assign(r, { drain: n, attHp: att.hp }); }
      }
      // A foe that flees when beaten: a legend out of an event, a zone or a roam, a veiled one, a spirit
      const flees = (b, mon) => ((G.DEX[mon.id].legendary || G.DEX[mon.id].mythical) && !b.event && !b.zone && !b.roam) || !!mon.veiled || !!mon.spirit;
      // An Elite fight's foe down: a spirit or a Pokémon that cannot be caught leaves calm (won); a veiled one flees
      // (lost, as btTrial counts it); else the fight is won
      function eliteDown(mon) {
        ended = mon.spirit || mon.nocatch || !flees({ zone: true }, mon) ? 'win' : 'lose';
        adv.battle = null;
        return [{ type: ended === 'win' ? 'victory' : 'fled' }];
      }
      // A Pokémon down (Gn): a foe's (foeDown, or in an Elite fight eliteDown); one of the team's, and with the team
      // down a fixed encounter's foe leaves (out of a raid and a chapter's boss), else the fight is lost
      function ko(b, mon, mine) {
        if (curHp(mon) > 0) return [];
        if (!mine) return elite ? (enemiesUp(b).length ? [] : eliteDown(mon)) : foeDown(b, mon, flees(b, mon));
        const ev = [{ type: 'allyKo', uid: mon.uid }];
        if (!alive().length) {
          if (elite) { ended = 'lose'; adv.battle = null; ev.push({ type: 'defeat' }); }
          else if (b.kind === 'static' && !b.raid && !b.chapterBoss) { adv.battle = null; adv.node++; ev.push({ type: 'fled', enemy: b.enemies[0], lost: true }); }
          else ev.push(...defeat());
        }
        return ev;
      }

      // The run's figures that do not change in it: each Pokémon's level cap, the experience a level takes, the
      // multipliers of the moment, whether a casino is open here
      const caps = gone ? new Map() : capsOf(adv), xpNext = new Map(), xpLevel = new Map(), once = {};
      const capOf = (m) => { let v = caps.get(m.uid); if (v === undefined) caps.set(m.uid, (v = gone ? Math.min(G.capFor(m), m.level + C.OFFLINE_MAX_LEVELS) : G.capFor(m))); return v; };
      const xpFor = (level, m) => { const k = `${level}|${G.rankOf(m)}`; let v = xpNext.get(k); if (v === undefined) xpNext.set(k, (v = G.xpForNext(level, m))); return v; };
      const levelXp = (level) => { let v = xpLevel.get(level); if (v === undefined) xpLevel.set(level, (v = G.levelXp(level))); return v; };
      const fixed = (k, f) => (k in once ? once[k] : (once[k] = f()));
      const buff = (k) => (gone ? G.buffMult(k) : fixed(`${k}Buff`, () => G.buffMult(k)));
      // Game.gainXp (hn), its level cap the one worked out for the run; a friend's borrowed Pokémon gets none
      function gainXp(m, n) {
        const out = { levels: 0, evolve: null }, cap = capOf(m);
        if (m.level >= cap || m.lent) return out;
        const hp0 = curHp(m), max0 = maxHp(m);
        for (m.xp += Math.round(n); m.level < cap && m.xp >= xpFor(m.level, m);) { m.xp -= xpFor(m.level, m); m.level++; out.levels++; }
        if (m.level >= cap) m.xp = 0;
        if (out.levels) {
          if (m.hp != null) m.hp = hp0 > 0 ? hp0 + (maxHp(m) - max0) : 0;
          const e = G.levelEvolution(m);
          if (e) out.evolve = { uid: m.uid, from: m.id, to: e.to };
        }
        return out;
      }
      // A foe down (So; flee: one that flees beaten, as flees tells): the team's experience (none at an event, in the
      // Battle Tower or the Candy Factory, or against an Elite), then by the fight: a wild or fixed foe's end (wildDown),
      // a trainer's or a leader's last Pokémon winning it (trainerDown)
      const region = () => fixed('region', () => STORY.regionOf(adv.chapter)?.key);
      function foeDown(b, w, flee) {
        const ev = flee ? [] : [{ type: 'enemyKo', uid: w.uid }], away = !!adv.event || !!adv.tower || !!b.elite;
        if (!flee) S.stats.ko = (S.stats.ko || 0) + 1;
        if (flee && b.kind === 'gym') { w.hp = 0; ev.push({ type: 'fled', enemy: w, legend: true }); } else if (flee) w.hp = 1;
        if (!away) {
          const low = C.XP_LOW, fight = b.kind === 'trainer' || b.kind === 'gym';
          const base = (low && w.level < low.BELOW ? 1 + (low.MAX - 1) * Math.min(1, (low.BELOW - w.level) / (low.BELOW - 2)) : 1) * levelXp(w.level) / C.XP_WINS_PER_LEVEL * Math.sqrt((fixed('exp', () => NS.BASE_EXP)[w.id] || C.XP_BASE_REF) / C.XP_BASE_REF) * (fight ? 1.5 : 1) * (b.league && !G.regionDone(region()) ? C.LEAGUE_TRAINERS.xp[region()] ?? 1 : 1);
          const more = buff('xp'), buddy = S.buddy?.uid;
          for (const m of teamMons()) {
            const capped = m.level >= capOf(m), on = b.allies.includes(m.uid);
            if (on && !flee) m.wins = (m.wins || 0) + 1;
            const n = base * (on ? C.XP_ACTIVE_BONUS : 1) * (m.uid === buddy ? C.BUDDY_XP_MULT : 1) * (gone ? C.OFFLINE_XP_MULT : 1) * more, got = gainXp(m, n);
            ev.push({ type: 'xp', uid: m.uid, amount: capped ? 0 : Math.round(n), levels: got.levels, level: m.level, evolve: got.evolve, active: on });
          }
          const fed = G.buddyKo();
          if (fed) ev.push({ type: 'buddyCandy', ...fed });
        }
        if (b.kind === 'wild' || b.kind === 'static') return [...ev, ...wildDown(b, w, flee, away)];
        return enemiesUp(b).length ? ev : [...ev, ...trainerDown(b, away)];
      }
      // A wild or fixed foe down (So): its money, then a spirit or one that cannot be caught leaving calm, a legend
      // fleeing, a Mega Raid won, else the catch (none on a zone's way or in the Battle Tower) and the win, and on a
      // route what a wild one drops. One of a horde with others still up is caught or not, and the fight goes on. Not
      // played (they throw): a roamer, a raid's (but in the time away) or an event's foe but one that cannot be caught, a
      // foe handing something out once beaten, a Mega zone the win shuts, the ✦ and Mega capture steps, an Elite foe out
      // of an Elite fight
      function wildDown(b, w, flee, away) {
        const money = away ? 0 : Math.round(C.WILD_MONEY(w.level) * C.MONEY_GAIN * buff('money'));
        G.earn(money);
        const left = b.horde ? enemiesUp(b).length : 0;
        if (left) {
          const got = catchOf(w);
          return [...(got ? [got] : []), { type: 'hordeKo', uid: w.uid, money, left }];
        }
        if (w.spirit || w.nocatch) {
          if (b.reward) throw unported('reward');
          if (b.once) adv.gifts[b.once] = true;
          adv.battle = null; adv.node++;
          return [{ type: 'fled', enemy: w, ...(w.spirit ? { spirit: true } : { calm: true }), money }];
        }
        if ((b.raid && !gone) || b.event || b.roam) throw unported(`down ${b.kind}`);
        if (flee) { adv.battle = null; adv.node++; return [{ type: 'fled', enemy: w, legend: !w.veiled, veiled: !!w.veiled, money }]; }
        const team = b.zone ? [...activeTeam()] : null;
        if (megaShut(adv.zone) || b.chroma || adv.zone?.mcap || b.elite) throw unported('zone');
        if (b.megaRaid) {
          const MC = NS.MegaChapters, gem = MC.won(b.megaRaid, w.shiny);
          S.stats.wins++;
          const by = MC.trainerOf(b.megaRaid), place = adv.nodes[adv.node]?.name;
          adv.battle = null; adv.node++;
          return [{ type: 'victory', kind: b.kind, money: 0 }, gem ? { type: 'megaGem', enemy: w, place, ...gem, ...(by ? { trainer: by } : {}) } : { type: 'megaRaidWon', enemy: w }];
        }
        const special = b.raid ? raidSure() && { prob: 1, ball: 'master-ball' } : b.zone && LZ.get(b.zone)?.wb && { prob: C.WORLDBOSS.CATCH };
        const ev = [], got = (away || adv.zone) && !b.zone && !b.raid ? null : catchOf(w, !!b.zone || !!b.raid, special || null);
        if (ended === 'caught') { adv.battle = null; return [got]; }
        if (b.raid && got?.type === 'capture') raidMiss();
        if (b.zone && got?.success) LZ.record(b.zone, team);
        if (b.zone && got?.type === 'capture') { const t = (S.legTries ||= {}); t[w.id] = (t[w.id] || 0) + 1; }
        if (got) ev.push(b.zone ? Object.assign(got, { zone: true }) : got);
        if (b.once && got?.success) adv.gifts[b.once] = true;
        if (b.pay && got?.success) G.addItem(b.pay[0], -Math.min(b.pay[1], G.itemCount(b.pay[0])));
        S.stats.wins++;
        ev.push({ type: 'victory', kind: b.kind, money });
        if (b.kind === 'wild' && !away && !adv.zone) ev.push(...drops(w, b.horde ? b.enemies.length : 1));
        adv.battle = null; adv.node++;
        return ev;
      }
      // A raid's misses in a row on its day (Raids.result; kept on the copy of the save), the Master Ball thrown once
      // they come to one short of PITY (Raids.pityReady)
      const raidRun = () => { const { reg, date } = adv.event, all = ((S.raids ||= {}).pity ||= {}); return all[reg]?.date === date ? all[reg] : (all[reg] = { n: 0, whole: true, date }); };
      const raidSure = () => (raidRun().n || 0) >= C.RAID.PITY - 1;
      const raidMiss = () => { const p = raidRun(); p.n = Math.min((p.n || 0) + 1, C.RAID.PITY - 1); };
      // The extra chance after repeated misses at an ordinary zone's legend, before the berry and the cap
      function legendPity(w, d) {
        const p = C.LEGEND_PITY, z = adv.zone;
        if (!p || !z || z.elite || z.chroma || w.shiny || !(d.legendary || d.mythical)) return 0;
        const zone = LZ.get(z.id);
        return !zone || zone.wb || zone.mega ? 0 : Math.max(0, (S.legTries?.[w.id] || 0) - p.FROM + 1) * p.STEP;
      }
      // A catch (de; force: at a legend, whatever the settings say; opts: its odds and Ball): where the settings
      // catch, one the box holds already or has no room for is taken in at once; else a Ball is thrown and its shakes
      // drawn. A catch made by a Ball ends the time away; else it is not played (the trials put the fight's rate at 0): it
      // throws
      function catchOf(w, force, opts) {
        const home = adv.zone ? LZ.get(adv.zone.id)?.region || null : adv.event?.reg || null, cap = adv.capture;
        const enemy = { id: w.id, level: w.level, shiny: w.shiny, uid: w.uid };
        if (!force && cap.on && (G.isDup(w, home) || G.overRoom(w, home))) {
          const got = G.receive({ uid: w.uid, id: w.id, level: w.level, xp: 0, shiny: w.shiny }, { home, room: true, rise: !adv.event && !adv.zone, caught: true });
          S.stats.caught++;
          G.tally('caught', got.mon.reg);
          return { type: 'capture', ball: null, shakes: 3, success: true, prob: 1, isNew: false, inTeam: false, enemy, candy: got.dup };
        }
        if (!force && !(cap.on && (w.shiny && cap.shiny ? true : cap.target === 'new' || cap.target === 'missing' ? !G.ownsHere(w.id) || G.fitsFamily(w, home) : true))) return null;
        if (!G.hasRoom()) return { type: 'captureSkip', reason: 'full', shiny: w.shiny };
        const ball = opts?.ball || G.tierOf(w.id).ball;
        S.stats.throws++;
        const rate = () => {
          const d = G.DEX[w.id], r = adv.battle?.rate ?? (d.legendary || d.mythical ? C.LEGENDARY_CAPTURE_RATE : null);
          const base = (r != null ? r / 255 : d.captureRate * C.CAPTURE_BONUS / 255) + legendPity(w, d), k = G.buffMult('capture');
          return Math.min(C.CAPTURE_MAX * k, base * k);
        };
        const prob = opts?.prob ?? rate(), k = Math.pow(prob, 0.25);
        let n = 0, i = 0;
        const draw = w.wk != null && !opts
          ? () => G.fixedRoll('wildcatch', w.wk, i++)
          : (force || adv.battle?.kind === 'static') && typeof G.fixedRoll === 'function'
            ? (() => { const bn = (S.bossN = (+S.bossN || 0) + 1); return () => G.fixedRoll('bosscatch', bn, i++); })()
            : rnd;
        while (n < 4 && draw() < k) n++;
        if (n === 4 && !gone) throw unported('caught');
        if (n === 4) ended = 'caught';
        return { type: 'capture', ball, shakes: Math.min(3, n), success: n === 4, enemy, prob };
      }
      // What a wild Pokémon beaten on a route drops (So), each by its own odds: a soul, a cell, a Mega Stone
      const give = (item, n = 1) => ((item === 'coin' ? G.coinIn(n) : G.addItem(item, n)), n);
      function drops(w, tries) {
        const ev = [], so = C.SOULS, ce = C.CELLS, reg = region(), at = adv.nodes[adv.node], souls = soulStep();
        if (!adv.gifts?.[so.once] && G.DEX[w.id]?.types.includes(so.type) && reg === so.region && G.itemCount(so.item) < so.need && !!souls && souls.caught.every((id) => S.dex[id]) && rnd() < so.rate && give(so.item)) ev.push({ type: 'soul', enemy: w, n: G.itemCount(so.item), need: so.need });
        if (reg === ce.region && ce.owns.every((id) => G.owns(id)) && G.keyHeld(ce.item) < ce.need && rnd() < ce.rate && give(ce.item)) ev.push({ type: 'cell', enemy: w, n: G.keyHeld(ce.item), need: ce.need });
        const gem = at && NS.Mega?.drop(w.id, at.name, reg, conds(at), tries);
        if (gem) ev.push({ type: 'megaGem', enemy: w, place: at.name, ...gem });
        return ev;
      }
      // A place's conditions for a Mega Stone's drop (va): outdoors, the time of day, the weather, the season
      function conds(c) {
        const D = NS.DAYTIME, out = new Set();
        if (!D || D.indoorNode(c)) return out;
        const p = D.phase().key;
        out.add(p === 'morning' ? 'day' : p);
        const w = NS.WEATHER?.current(c.special ? { ...c, bg: 'prairie', climate: null } : c);
        if (w) out.add(w);
        if (D.season) out.add(D.season().key);
        return out;
      }
      // A trainer's or a leader's last Pokémon down (So): the leader's record (gymRecord), the money (none at an
      // event, in the Battle Tower or the Candy Factory, or against an Elite; a League trainer's bonus only the first
      // time it is beaten, its lpay kept in leaguePaid, while the League is not won), a leader's badge with the eggs it
      // hands out and the feats and keeps it counts for, a casino's coins
      function trainerDown(b, away) {
        gymRecord(b, true);
        const ch = adv.chapter, key = b.kind === 'gym' && `${ch}:${b.gym.leader}`;
        const paid = key && ((b.gym.badge && adv.badges.includes(b.gym.badge)) || adv.paidLeaders?.[key]);
        const lg = !!STORY.CHAPTERS[ch]?.league, won = (b.league || lg) && G.regionDone(STORY.regionOf(ch).key), again = lg && !won ? C.LEAGUE_TRAINERS.replayMoney : C.LEADER_REPLAY_MONEY;
        const bonus = b.league && !won && !away && !(b.lpay && adv.leaguePaid?.[b.lpay]);
        const money = away ? 0 : Math.round((b.kind === 'gym' ? b.gym.reward * (lg ? C.LEAGUE_TRAINERS.reward : 1) * (paid ? again : 1) : C.TRAINER_MONEY(Math.max(...b.enemies.map((m) => m.level))) * (b.league ? (bonus ? C.LEAGUE_TRAINERS.money : C.LEAGUE_TRAINERS.moneyWon) : 1)) * fixed('behind', () => G.behindMoney(ch)) * C.MONEY_GAIN * fixed('moneyBuff', () => G.buffMult('money')));
        if (key && !away) (adv.paidLeaders ||= {})[key] = 1;
        if (bonus && b.lpay) (adv.leaguePaid ||= {})[b.lpay] = 1;
        G.earn(money);
        let badge = null;
        if (b.kind === 'gym' && !away && b.gym.badge && !adv.badges.includes(b.gym.badge)) { adv.badges.push(b.gym.badge); badge = b.gym; questEggs(); }
        const feat = b.kind === 'gym' && ({ Giovanni: 'giovanni', 'Admin Rocket': 'archer', 'Admin Aqua': 'aquaadmin', Louka: 'barry' }[b.gym.leader] || (b.gym.leader === 'Tcheren' && b.gym.name === 'Route Victoire' && 'cheren'));
        if (feat && !away && alive().length === teamMons().length) (S.trainer.feats ||= {})[feat] = true;
        if (b.kind === 'gym' && b.gym.keep && !away) (adv.kept[ch] ||= []).push(b.gym.leader);
        S.stats.wins++;
        if (!away) G.tally('trainers', region());
        const casino = b.kind === 'trainer' && !away && fixed('casino', () => C.CASINOS.some((c) => c.regions.includes(region()) && (adv.badges || []).includes(c.after)));
        const coins = casino && rnd() < C.COINS.trainerChance ? G.rand(...C.COINS.trainer) : 0;
        if (coins > 0) give('coin', coins);
        adv.battle = null; adv.node++;
        return [{ type: 'victory', kind: b.kind, trainer: b.trainer, sprite: b.sprite, money, coins, badge, gym: b.gym }];
      }
      // A leader's record (zr), kept until it is beaten: the wins and losses, the team's level and time, its Pokémon;
      // none at an event, a zone, the Battle Tower or a league, or for a leader passed already (its badge held or paid,
      // or its chapter behind the furthest unlocked)
      function gymRecord(b, won) {
        if (b?.kind !== 'gym' || !b.gym?.leader || adv.event || adv.zone || adv.tower || adv.league) return;
        const ch = adv.chapter, g = b.gym;
        if (ch < (adv.unlocked || 0) || (g.badge && adv.badges?.includes(g.badge)) || adv.paidLeaders?.[`${ch}:${g.leader}`]) return;
        const r = (((adv.gyms ||= {})[ch] ||= {})[g.leader] ||= { w: 0, l: 0, m: {} });
        if (r.w) return;
        const team = teamMons();
        if (won) Object.assign(r, { w: 1, lv: Math.round(team.reduce((s, m) => s + m.level, 0) / (team.length || 1)), t: Math.round(adv.chTime?.[ch] || 0) });
        else r.l++;
        for (const id of new Set(team.map((m) => m.id))) (r.m[id] ||= [0, 0])[won ? 0 : 1]++;
      }
      // The eggs a badge's quests hand out (na)
      function questEggs() {
        for (const c of STORY.CHAPTERS) for (const s of c.steps || []) for (const [k, x] of Object.entries(s.loot || {})) if (x?.eggs && x.badge && adv.badges.includes(x.badge) && adv.questFrom?.[k] == null) G.questEggs(k, x.badge, x.after);
        for (const c of LZ.eggConds?.() || []) if (adv.badges.includes(c.badge) && adv.questFrom?.[c.key] == null) G.questEggs(c.key, c.badge);
      }
      // A defeat (yr): the run stops at it, so what the game does next (back to a centre, healed) is left out; in the
      // Battle Tower or the Candy Factory the run is over; a leader beaten already lets the team pass, healed
      function defeat(reason) {
        if (adv.tower) { adv.battle = null; return towerEnd(); }
        const g = adv.battle?.kind === 'gym' && !adv.event && !adv.zone && !adv.league && !STORY.CHAPTERS[adv.chapter]?.league && adv.battle.gym;
        if (g && ((g.badge && adv.badges.includes(g.badge)) || adv.paidLeaders?.[`${adv.chapter}:${g.leader}`])) { adv.battle = null; G.healTeam(); adv.node++; return [{ type: 'skip', node: adv.nodes[adv.node - 1] }]; }
        ended = 'lose'; adv.battle = null;
        return [{ type: 'defeat', ...(reason ? { reason } : {}) }];
      }
      // A fight drawn out: the side with more health left over its whole team wins it, the fainted counted at none on
      // both sides (yours too since v0.6.292; since v0.6.30 a Battle Tower or Candy Factory team short of TEAM_SIZE
      // counts as that many, the missing at none), else a wild or fixed foe leaves (out of a raid and a chapter's boss)
      // or a trainer walks off (out of those two), else it is lost
      function stall(b) {
        if (elite) { ended = 'lose'; adv.battle = null; return [{ type: 'defeat', reason: 'stall' }]; }
        const share = (list, size = list.length) => list.reduce((s, m) => s + Math.max(0, curHp(m)), 0) / (list.reduce((s, m) => s + maxHp(m), 0) * Math.max(size, list.length) / Math.max(1, list.length) || 1);
        if (share(teamMons(), adv.tower ? C.TEAM_SIZE : 0) > share(b.enemies) && !b.elite) return enemiesUp(b).flatMap((m) => ((m.hp = 0), adv.battle === b ? foeDown(b, m, flees(b, m)) : []));
        if ((b.kind === 'wild' || b.kind === 'static') && !b.raid && !b.elite && !b.chapterBoss) { adv.battle = null; adv.node++; return [{ type: 'fled', enemy: b.enemies[0] }]; }
        if (b.kind === 'trainer' && !adv.tower) { adv.battle = null; adv.node++; return [{ type: 'fled', enemy: b.enemies[0], trainer: b.trainer }]; }
        return defeat('stall');
      }

      // An action: a status first (asleep, frozen, paralysed, confused), the attack or status move, burn or poison after
      function before(b, mon, mine) {
        const ev = [], e = { type: 'status', uid: mon.uid, side: mine ? 'ally' : 'enemy' };
        if ((mon.status === 'sleep' || mon.status === 'freeze') && !mine && mon.rageMax != null) {
          const s = mon.status, lost = mon.lost || 0;
          if (lost < Math.min(C.BOSS_STATUS.LOCK_MAX, mon.stCap ?? Infinity) && (s === 'sleep' ? lost < mon.sleep : rnd() >= C.THAW_CHANCE)) { mon.lost = lost + 1; return { ev: [{ ...e, status: s, what: 'stuck' }], skip: true }; }
          unstatus(mon); ev.push({ ...e, status: s, what: 'end' });
        } else if (mon.status === 'sleep') {
          if (mon.sleep > 0) { mon.sleep--; return { ev: [{ ...e, status: 'sleep', what: 'stuck' }], skip: true }; }
          delete mon.status; delete mon.sleep; ev.push({ ...e, status: 'sleep', what: 'end' });
        } else if (mon.status === 'freeze') {
          if (rnd() >= C.THAW_CHANCE) return { ev: [{ ...e, status: 'freeze', what: 'stuck' }], skip: true };
          delete mon.status; ev.push({ ...e, status: 'freeze', what: 'end' });
        } else if (mon.status === 'paralysis' && ((mon.bit = (mon.bit || 0) + 1), rnd() < C.FULL_PARA_CHANCE)) return { ev: [{ ...e, status: 'paralysis', what: 'stuck' }], skip: true };
        if (mon.confused) {
          if (--mon.confused <= 0) { delete mon.confused; ev.push({ ...e, status: 'confusion', what: 'end' }); }
          else if (rnd() < C.CONFUSION_SELF_HIT) {
            const s = statsOf(mon), n = Math.max(1, Math.floor((2 * lvl(mon) / 5 + 2) * 40 * s.atk / s.def / 50 + 2));
            b.calm = 0;
            ev.push({ ...e, status: 'confusion', what: 'hurt', damage: n, hp: hurt(mon, n) }, ...ko(b, mon, mine));
            return { ev, skip: true };
          }
        }
        return { ev, skip: false };
      }
      function unstatus(mon) { delete mon.status; delete mon.sleep; delete mon.lost; delete mon.stCap; if (mon.rageMax != null) mon.lockCd = C.BOSS_STATUS.LOCK_CD + 1; }
      function after(b, mon, mine) {
        if (mon.status === 'paralysis') {
          const n = paraTurns(mon);
          if (!n || (mon.bit || 0) < n) return [];
          delete mon.status; delete mon.bit; delete mon.stCap;
          return [{ type: 'status', uid: mon.uid, side: mine ? 'ally' : 'enemy', status: 'paralysis', what: 'end' }];
        }
        if (mon.status !== 'burn' && mon.status !== 'poison') return [];
        const boss = !mine && (b.boss || mon.rageMax != null), n = Math.max(1, Math.floor(maxHp(mon) / (boss ? bossHurt(mon) : 8)));
        b.calm = 0;
        const e = { type: 'status', uid: mon.uid, side: mine ? 'ally' : 'enemy', status: mon.status };
        const ev = [{ ...e, what: 'hurt', damage: n, hp: hurt(mon, n) }, ...ko(b, mon, mine)], turns = boss ? C.BOSS_STATUS.DOT_TURNS : C.STATUS_FX.DOT_TURNS;
        mon.bit = (mon.bit || 0) + 1;
        if (turns && mon.bit >= turns && curHp(mon) > 0) { delete mon.status; delete mon.bit; ev.push({ ...e, what: 'end' }); }
        return ev;
      }
      // The status move a Pokémon has for a target: the last it learns of those (ailing) whose status the target can get
      function ailing(att, def) {
        const types = G.DEX[def.id].types, list = [];
        for (const [lv, key] of G.learnOf(att)) {
          if (lv > att.level || G.movePower(key) > 0) continue;
          const fx = ST.MOVES[key];
          if (fx && MOVES[key] && typeEff(MOVES[key].type, types, true) !== 0) list.unshift({ key, status: fx[0], chance: Math.min(MOVES[key].acc || fx[1], ST.capOf(key)) });
        }
        return list;
      }
      const statusMove = (att, def) => inFight(ails, 'ail', att, def, ailing).find((x) => ST.canGet(def, x.status));
      function landEffect(b, def, r) { // after damage: a fire move thaws, a move's status lands
        if (def.status === 'freeze' && r.move.type === 'fire') { unstatus(def); r.thaw = true; }
        const fx = ST.effectOf(r.move.key);
        if (fx && rnd() * 100 < fx.chance * chanceMult(def, b, fx.status) && ST.canGet(def, fx.status)) { ST.inflict(def, fx.status); landed(b, def, fx.status); r.inflict = fx.status; }
      }
      function attack(b, att, def, mine) {
        const e = { type: 'attack', side: mine ? 'ally' : 'enemy', uid: att.uid, target: def.uid }, fin = finisher(b, att, def, mine), sm = !fin && statusMove(att, def);
        if (sm && (rnd() < C.STATUS_MOVE_CHANCE || bestMove(att.id === DITTO && def.id !== DITTO ? { ...att, id: def.id } : att, def).typeless)) {
          const mv = MOVES[sm.key], r = { move: { key: sm.key, type: mv.type, power: 0, acc: sm.chance }, damage: 0, miss: false, crit: false, eff: 1, statusMove: true };
          if (typeEff(mv.type, G.DEX[def.id].types, true) === 0) r.eff = 0;
          else if (rnd() * 100 >= sm.chance * chanceMult(def, b, sm.status)) r.miss = true;
          else { ST.inflict(def, sm.status); landed(b, def, sm.status); r.inflict = sm.status; b.calm = 0; }
          return [{ ...e, ...r, hp: curHp(def) }];
        }
        const r = fin ? roll(fin.att, def, fin.mv, att) : roll(att, def);
        if (!mine) scale(r, foeDamage(b));
        if (r.damage) b.calm = 0;
        trimHits(r, def);
        const hp0 = curHp(def);
        hurt(def, r.damage); drain(att, r, hp0);
        if (r.damage && curHp(def) > 0) landEffect(b, def, r);
        return [{ ...e, ...r, hp: curHp(def) }, ...reveal(def), ...ko(b, def, !mine)];
      }
      // A foe striking a full field at once (Rr: out of a zone and not a boss, the team's whole field in, more than one
      // of it standing): a status move at one of them by its odds, else its best move against them all with the damage
      // of BOSS_ZONE_TOTAL shared out, a move without power falling back to one attack at one of them
      function aoe(b, att, mons) {
        if (statusMove(att, mons[0]) && rnd() < C.STATUS_MOVE_CHANCE) return attack(b, att, pick(mons), false);
        const mv = bestMove(att, mons), k = foeDamage(b) * (C.BOSS_ZONE_TOTAL / mons.length), ev = [];
        if (mv.power <= 0) return attack(b, att, pick(mons), false);
        mons.forEach((def, i) => {
          const r = roll(att, def, mv, null);
          if (r.damage) { scale(r, k); b.calm = 0; }
          trimHits(r, def);
          const hp0 = curHp(def);
          hurt(def, r.damage); drain(att, r, hp0);
          if (r.damage && curHp(def) > 0) landEffect(b, def, r);
          ev.push({ type: 'attack', side: 'enemy', kind: b.kind, uid: att.uid, target: def.uid, zone: true, zoneFollow: i > 0, zoneLast: i === mons.length - 1, ...r, hp: curHp(def), maxHp: maxHp(def) });
        });
        for (const def of mons) if (adv.battle === b) ev.push(...ko(b, def, true));
        return ev;
      }

      // The legend's rage: hit, it strikes back, all of the team at once when its rage is full
      function moveFor(att, def, key = null) {
        if (key && MOVES[key] && !(def && typeEff(MOVES[key].type, G.DEX[def.id].types, true) === 0)) {
          const m = MOVES[key];
          return { key, name: m.name, type: m.type, cat: m.cat, power: G.movePower(key, att), acc: G.moveAcc(key, att) };
        }
        const top = def ? bestMove(att, def) : null, dt = def ? G.DEX[def.id].types : [];
        const keys = G.learnOf(att).filter(([lv, k]) => lv <= att.level && !C.MOVE_BLACKLIST.includes(k) && MOVES[k] && G.movePower(k, att) > 0 && k !== top?.key && typeEff(MOVES[k].type, dt, true) !== 0).map(([, k]) => k);
        const own = G.DEX[att.id].types, off = keys.filter((k) => !own.includes(MOVES[k].type));
        const k = (off.length ? off : keys).sort((x, y) => G.movePower(x, att) - G.movePower(y, att))[0];
        if (!k) return top;
        const m = MOVES[k];
        return { key: k, name: m.name, type: m.type, cat: m.cat, power: G.movePower(k, att), acc: G.moveAcc(k, att) };
      }
      function midMove(att, def) {
        const own = G.DEX[att.id].types, dt = G.DEX[def.id].types;
        const keys = [...new Set(G.learnOf(att).filter(([lv, k]) => lv <= att.level && !C.MOVE_BLACKLIST.includes(k) && MOVES[k] && G.movePower(k, att) > 0 && own.includes(MOVES[k].type) && typeEff(MOVES[k].type, dt, true) !== 0).map(([, k]) => k))].sort((x, y) => G.movePower(x, att) - G.movePower(y, att));
        if (!keys.length) return moveFor(att, def);
        const k = keys[(keys.length - 1) >> 1], m = MOVES[k];
        return { key: k, name: m.name, type: m.type, cat: m.cat, power: G.movePower(k, att), acc: G.moveAcc(k, att) };
      }
      function rage(b, done) {
        const boss = foesIn(b).find((m) => m.rageMax);
        if (!boss || !done.some((x) => x.type === 'attack' && x.target === boss.uid && x.damage > 0)) return [];
        if (boss.status === 'sleep' || boss.status === 'freeze') return [];
        if (boss.status === 'paralysis' && rnd() < C.BOSS_STATUS.PARA_BLOCK) return [{ type: 'status', uid: boss.uid, side: 'enemy', status: 'paralysis', what: 'block' }];
        const LEG = C.LEGEND_ZONE, ev = [], z = LZ.get(b.zone) || {};
        // The fewer were brought, the more each blow fills it (since v0.6.311): the burst comes as often as at six
        boss.rage = Math.min(boss.rageMax, boss.rage + C.TEAM_SIZE / (LEG.RAGE_TEAM && b.brought ? b.brought : C.TEAM_SIZE));
        const full = boss.rage >= boss.rageMax - 1e-9;
        ev.push({ type: 'rage', uid: boss.uid, rage: boss.rage, full });
        const mons = alliesIn(b);
        if (!mons.length) return ev;
        const strike = (def, k, n) => {
          const dodge = z.burst && typeEff(MOVES[z.burst]?.type, G.DEX[def.id].types, true) === 0;
          const mv = full ? (z.burst && !dodge ? moveFor(boss, def, z.burst) : bestMove(boss, dodge ? def : mons)) : z.counter || !b.zone ? moveFor(boss, def, z.counter) : midMove(boss, def);
          const r = roll(boss, def, mv);
          if (r.damage) { scale(r, (C.ENEMY_DAMAGE.static ?? 1) * (b.power || 1) * k); b.calm = 0; }
          trimHits(r, def); hurt(def, r.damage);
          return { type: 'attack', side: 'enemy', uid: boss.uid, target: def.uid, counter: !full, rage: full, ...(n > 1 ? { zone: true } : {}), ...r, hp: curHp(def) };
        };
        if (full) {
          boss.rage = 0;
          mons.forEach((def) => ev.push(strike(def, LEG.BURST, mons.length)));
          ev.push({ type: 'rage', uid: boss.uid, rage: 0 });
          for (const def of mons) if (adv.battle === b) ev.push(...ko(b, def, true));
        } else {
          const def = pick(mons);
          ev.push(strike(def, LEG.COUNTER, 1));
          if (adv.battle === b) ev.push(...ko(b, def, true));
        }
        return ev;
      }

      // A horde's foe that hurt one of yours is struck back by it, at RIPOSTE of its damage, unless yours is asleep or
      // frozen (ur)
      function riposte(b, foe, done) {
        const hit = done.find((x) => x.type === 'attack' && x.side === 'enemy' && x.uid === foe.uid && x.damage > 0), mon = hit && alliesIn(b).find((m) => m.uid === hit.target);
        if (!mon || curHp(foe) <= 0 || mon.status === 'sleep' || mon.status === 'freeze') return [];
        const r = roll(mon, foe);
        if (r.damage) { scale(r, C.HORDE.RIPOSTE); b.calm = 0; }
        trimHits(r, foe); hurt(foe, r.damage);
        return [{ type: 'attack', side: 'ally', uid: mon.uid, target: foe.uid, counter: true, ...r, hp: curHp(foe) }, ...(adv.battle === b ? ko(b, foe, false) : [])];
      }

      // A fight starting (Ea): its field, its foes' health, the team sent in, the first turn's order
      function fieldSize(kind, n, double, reg) {
        if (kind === 'static') return C.TEAM_SIZE;
        if (double && n >= 2) return 2;
        if (kind === 'trainer' && n >= 3 && C.TRIPLE?.REGIONS?.includes(reg) && rnd() < C.TRIPLE.CHANCE) return 3;
        return kind === 'trainer' && n >= 2 && rnd() < C.DOUBLE_CHANCE ? 2 : 1;
      }
      function enemyHp(c) {
        const g = c.kind === 'gym' ? C.GYM_HP_MULT * (c.gym.power || 1) * Math.max(1, C.TEAM_SIZE / c.enemies.length) ** C.GYM_TEAM_EXP : 1;
        const k = (c.slots >= C.TEAM_SIZE ? 1 + C.ENEMY_HP_PER_ALLY * (C.TEAM_SIZE - 1) : 1) * g * (c.hpPower ?? c.power ?? 1) * (c.horde ? C.HORDE.HP : 1);
        for (const m of enemiesUp(c)) { m.hpMult = k; m.hp = maxHp(m); }
      }
      function startFight(c) {
        const reg = adv.tower ? null : STORY.regionOf(adv.chapter)?.key;
        Object.assign(c, { turn: 0, calm: 0, slots: c.boss ? C.TEAM_SIZE : fieldSize(c.kind, c.enemies.length, c.gym?.double, reg), allies: [], foes: [], queue: [] });
        if (c.horde) c.foeSlots = c.enemies.length;
        for (const m of teamMons()) delete m.confused;
        enemyHp(c);
        adv.battle = c;
        onFight();
        sendIn(c);
        c.brought = Math.min(C.TEAM_SIZE, activeTeam().length);
        queue(c);
        S.stats.battles++;
      }
      // How much stronger your team makes a legend (bt): by its levels and ranks, on average; a shiny counts as plain
      function aura(list, v = C.LEGEND_ZONE.AURA || 0) {
        return !v || !list.length ? 1 : (list.reduce((s, m) => s + (!m || m.shiny ? 1 : Math.max(1, Math.min(m.level, C.MAX_LEVEL) / C.MAX_LEVEL * C.UNDERGROUND.RANK_STAT ** G.rankOf(m))), 0) / list.length) ** v;
      }
      // A raid's boss, its health alone (since v0.6.311): by your own of the six, an ally counting as plain
      const raidAura = () => aura(NS.Raids.team().map((u) => (NS.Raids.allyMon(u) ? null : getMon(u))), C.RAID.AURA || 0);
      // The foe of a step met (ps, at its step n) in the time away: a zone's legend, its damage and health those of its
      // Elite tier or its ✦ (eliteKnobs), else the zone's own, raised by your team (aura), as a chapter's Mega Raid's; a
      // raid's with those of its step, its health raised by your two (raidAura); on a zone's way a wild one (wayFoe). A
      // legend and a boss have their rage from nothing
      function meet(n) {
        const LEG = C.LEGEND_ZONE, MC = NS.MegaChapters, x = n.megaRaid ? MC.foe(n.megaRaid) : n, up = n.elite ? 1 : n.raid ? raidAura() : aura(teamMons());
        ended = null;
        if (n.type === 'wild' && !n.megaRaid) return startFight({ kind: 'wild', enemies: [wayFoe(n)] });
        if (n.type !== 'static' && !n.megaRaid) throw new Error(`meet ${n.type}`);
        const m = Object.assign(G.makeMon(n.raid ? NS.Raids.formOf(n.id, adv.event.reg, adv.event.date) : x.id, x.level, { shiny: !!x.shiny }), { foe: true, hp: 1 });
        if (n.elite) Object.assign(m, { rank: n.elite, elite: n.elite });
        if (up > 1) m.aura = up;
        if (n.megaRaid) {
          const k = MC.knobs(n.megaRaid);
          Object.assign(m, { rage: 0, rageMax: LEG.RAGE });
          return startFight({ kind: 'wild', enemies: [m], megaRaid: n.megaRaid, boss: true, power: k.power * up ** 2, hpPower: k.hp * up });
        }
        const k = n.raid ? null : n.elite ? LZ.eliteKnobs(n.zone, n.id, n.elite, !!n.chroma) : LZ.knobs(n.zone, n.id);
        startFight({ kind: 'static', enemies: [m], rate: n.rate, zone: n.zone, ...(n.elite ? { elite: n.elite } : {}), ...(n.raid ? { raid: true, boss: true, power: n.power, hpPower: n.hpPower * up }
          : { power: (k.power ?? LEG.POWER) * up ** 2, hpPower: (k.hp ?? LEG.HP) * up }) });
        Object.assign(m, { rage: 0, rageMax: LEG.RAGE });
      }
      // A wild one on a zone's way: drawn from the step's pool, as grown as its level lets it be and of the zone's own
      // species, its form drawn on; one that passes itself off as another, or asleep at night
      function wayFoe(n) {
        const FO = NS.FORMS, D = NS.DAYTIME, pool = poolOf(n), e = previewDraw(pool, rnd);
        let id = previewChain(e.id, e.level, n.dexCh ?? adv.chapter, true, Infinity).at(-1);
        while (!previewInNode(id, n) && G.PREVO[id]) id = G.PREVO[id].from;
        const key = `r${Math.floor(rnd() * 1e9)}`;
        id = FO?.vivillonHere?.(id, key) ?? id;
        id = FO?.femaleHere?.(id, key) ?? id;
        const m = makeFoe(id, e.level);
        if (C.ILLUSION?.includes(id)) {
          const as = pool.map((x) => x.id).filter((x) => !C.ILLUSION.includes(x) && !G.isLegend(x));
          if (as.length) m.mask = as[Math.floor(rnd() * as.length)];
        }
        if (D?.phase().key === 'night' && !D.indoorNode(n) && D.diurnal(id) && rnd() < C.NIGHT_SLEEP) ST.inflict(m, 'sleep');
        return m;
      }
      // A foe (zt), never shiny
      function makeFoe(id, level) {
        const m = G.makeMon(id, level, { shiny: false });
        m.foe = true; m.hp = maxHp(m);
        S.seen[id] = true;
        if (m.shiny) S.seenShiny[id] = true;
        return m;
      }
      // The Battle Tower and the Candy Factory (L: the game's module of the run): a floor cleared (mt), the next one
      // set up or the run over (Ut, xa). Over, the game goes back to the chapter left, makes its stops again, heals and
      // saves: the run is over, so that is left out, as are the save and the update check between floors.
      const towerOf = () => (adv.tower?.kind === 'candy' ? NS.CandyRun : NS.Tower);
      function towerEnd() {
        const kind = adv.tower?.kind || 'tower', T = towerOf();
        adv.tower = null;
        const run = T.finish();
        ended = 'end';
        return [{ type: 'towerEnd', kind, floor: run?.floor ?? 0, best: kind === 'candy' ? NS.CandyRun.best() : run?.best?.floor ?? 0, ...(kind === 'candy' ? { got: run?.got || {}, from: run?.from } : {}) }];
      }
      function floorDone(drop) {
        const T = towerOf(), kind = adv.tower.kind || 'tower', left = T.left(), got = T.cleared();
        const e = { type: 'towerFloor', kind, floor: got.floor, record: got.record, bp: got.bp, ...(got.step ? { step: got.step } : {}), ...(got.got ? { got: got.got, camp: got.camp, ...(drop ? { drop, node: adv.nodes[adv.node] } : {}) } : {}) };
        if (!T.run() || !T.left()) return kind === 'candy' ? [e, ...towerEnd()] : towerEnd();
        Object.assign(adv, { nodes: [T.floorNode(T.run().floor)], node: 0, battle: null, pending: null });
        return [{ ...e, next: T.run().floor, left: T.left(), rested: Math.max(0, left - T.left()) }];
      }
      // A step off a fight (gt), at the stops of an Underground run or a floor of the Battle Tower or the Candy Factory:
      // a camp, a trainer with its team given, a floor of candies, the end (in the Underground the game then makes the
      // next chapter's stops: the run is over)
      function stop() {
        const w = adv.nodes[adv.node];
        if (!w) { if (adv.tower) return floorDone(false); ended = 'end'; return [{ type: 'chapterEnd' }]; }
        if (w.event) throw new Error('event');
        if (w.type === 'candy') return floorDone(true);
        if (w.type === 'heal') {
          G.healTeam();
          const ev = [{ type: 'heal', node: w }], had = (S.npcOffers ||= []);
          const offers = (STORY.TOWN_TRADES[w.name] || []).filter(([g, t]) => !had.some((o) => o.give === g && o.get === t)).map(([g, t]) => ({ give: g, get: t, town: w.name, reg: STORY.regionOf(adv.chapter).key, seen: false, ready: false }));
          had.push(...offers);
          if (offers.length) ev.push({ type: 'npcOffer', node: w, offers });
          adv.node++;
          return ev;
        }
        if (w.type !== 'trainer' || !w.team) throw new Error(`stop ${w.type}`);
        const cls = STORY.classesOf(adv.chapter, w.classes, w);
        const pt = w.sprite && (cls.find((x) => x.sprite === w.sprite) || STORY.classesOf(adv.chapter, [w.sprite])[0]);
        const et = pt || STORY.classesOf(adv.chapter, [w.sprite])[0] || { name: w.trainer, sprite: w.sprite };
        const foes = w.team.map(([id, lv, rk]) => { const m = makeFoe(id, lv); if (rk) { m.rank = rk; m.hp = maxHp(m); } return m; });
        if (w.statMult > 1 || w.rank) for (const m of foes) { if (w.rank) m.rank = w.rank; if (w.statMult > 1) m.statMult = w.statMult; m.hp = maxHp(m); }
        const name = w.trainer ? STORY.trainerLabel(w.trainer) : STORY.trainerName(et);
        startFight({ kind: 'trainer', enemies: foes, trainer: name, sprite: et.sprite, edge: undefined, power: w.gymTrainer ? C.GYM_TRAINERS.damage : w.power, league: w.league, lpay: w.lpay, tower: w.tower });
        return [{ type: 'battleStart', kind: 'trainer', node: w, enemy: foes[0], enemies: foes, trainer: name }];
      }

      // A step (As)
      function step() {
        if (!elite && (adv.pending || (adv.event && !adv.event.raid))) throw new Error('state');
        const b = adv.battle;
        if (!b) {
          if (elite) return [];
          if (adv.nodes[adv.node]?.type === 'gift') throw new Error('gift');
          if (!teamMons().length) return adv.tower ? towerEnd() : [{ type: 'noTeam' }];
          if (!alive().length) G.healTeam();
          return stop();
        }
        if (!teamMons().length) return adv.tower ? towerEnd() : [{ type: 'noTeam' }];
        if (b.megaRaid && !NS.MegaChapters?.active(b.megaRaid)) {
          if (adv.zone) throw unported('gone');
          adv.battle = null; adv.node++;
          return [{ type: 'megaRaidGone', enemy: b.enemies[0] }];
        }
        onFight();
        if (!b.allies) Object.assign(b, { slots: 1, calm: 0, allies: [], foes: [], queue: [] });
        if (b.enemies?.length && !enemiesUp(b).length) { const m = b.enemies[b.enemies.length - 1]; return elite ? eliteDown(m) : foeDown(b, m, flees(b, m)); }
        const sent = sendIn(b);
        if (sent.some((x) => x.uid)) return sent;
        if (sent.length) return [...sent, ...step()];
        if (!b.queue.length) {
          b.turn++;
          for (const m of b.enemies) if (m.lockCd > 0) m.lockCd--;
          if (++b.calm > C.STALL_ROUNDS || b.turn > C.MAX_ROUNDS) return stall(b);
          queue(b);
        }
        const q = b.queue.shift();
        if (!q) return [];
        const mine = q.side === 'ally', mon = mine ? getMon(q.uid) : b.enemies.find((m) => m.uid === q.uid), foes = mine ? foesIn(b) : alliesIn(b);
        if (!mon || curHp(mon) <= 0 || !(mine ? b.allies : b.foes).includes(mon.uid) || !foes.length) return step();
        const pre = before(b, mon, mine), ev = pre.ev;
        if (!pre.skip) ev.push(...(!mine && !b.zone && !b.boss && C.BOSS_ZONE_TOTAL && b.slots >= C.TEAM_SIZE && foes.length > 1 ? aoe(b, mon, foes) : attack(b, mon, mine ? target(mon, foes) : pick(foes), mine)));
        if (adv.battle === b && curHp(mon) > 0) ev.push(...after(b, mon, mine));
        if (mine && (b.zone || b.boss) && adv.battle === b && !pre.skip) ev.push(...rage(b, ev));
        if (!mine && b.horde && adv.battle === b && !pre.skip) ev.push(...riposte(b, mon, ev));
        return ev;
      }
      return { step, curHp, maxHp, opened, meet, fresh, newSky, newHour, get ended() { return ended; }, get ties() { return ties; }, get tied() { return tied; } };
    }

    // A fight under way (adv.battle, as the step meeting its foe left it) played on to its end, for max steps at most:
    // { ev (the events of its last step), steps, ties (the draws on a speed tie in turn orders, the first one's too) }.
    // A zone's foe of an Elite tier or a ✦ is played as world's Elite fight. null for a fight the port does not play,
    // the game's steps then playing it: an event's but a raid's, one handing something out once beaten, a ✦ whose foe a
    // Ball is thrown at once beaten (the trials let it go, nocatch) and the Mega capture step, in the Battle Tower or the
    // Candy Factory (tower). The attackers that missed, kept from fight to fight, are out of reach on the game's side, so
    // a run's fights are all the port's or, from the first it does not play, the game's; one met after the port played
    // some leaves the run to the game's steps from its start
    function fight(adv, max, share = null) {
      const b0 = adv.battle;
      if (!b0) return null;
      const elite = !!(b0.zone && b0.elite), run = runOf(adv);
      if ((adv.event && !adv.event.raid) || adv.pending || adv.tower || adv.zone?.mcap || b0.event || b0.reward || (b0.chroma && !b0.enemies?.[0]?.nocatch) || (elite && (b0.megaRaid || b0.enemies?.length !== 1))) {
        if (run.by === 'port') throw unported('fight');
        run.by = 'game';
        return null;
      }
      if (run.by === 'game') return null;
      run.by = 'port';
      const w = world(adv, elite, true, false, share), open = w.opened(b0);
      let steps = 0, ev = [];
      // A raid's run counts its steps, each step of the game's (As)
      while (adv.battle === b0 && !w.ended && steps < max) { if (adv.event?.loopSteps != null) adv.event.loopSteps++; ev = w.step(); steps++; }
      return { ev, steps, ties: w.ties + open };
    }

    // The time away in a zone, at a raid or in a run of the Battle Tower or the Candy Factory, as Adventure.offline plays
    // it (build 3414d6b575: dr; the Elite tiers but a ✦ and the leagues it never plays), on a copy of the save as it was
    // left (adv): a step every `every` ms from `from` on, `steps` of them at most, the clock set at each, its dice those
    // set around run. The Tower's or the Factory's run goes on to its end. Elsewhere run after run: its foes met, the
    // legend's or the boss's Ball drawn once it is beaten (he) or a chapter's Mega Raid's stone drawn (MegaChapters.won);
    // won or lost, the next step makes the run again and heals the team (ys), a defeat doing so at once (Qo), but one by a
    // zone's legend. A ✦ and a Legendary Mega Raid's capture are Elite fights (world), whose Ball is thrown here. run
    // plays on until the time given and tells whether that was all. out: the steps before the one it ended at, the fights
    // won and lost, and end: 'caught' (a stone got: gem), 'over' (that run: floor, the last one cleared), 'shut' (the
    // place closed or done with, which the game then leaves), 'tie' (too many as fast as each other for the turn's order
    // to be set, see unset: tied, their species, yours first, foes, how many are not yours), 'turn', or null, all the
    // steps played (floor: the one that run is on). The weather, the hour, a Mega Raid's stay and a Legendary Mega Raid's
    // day (that of each step since v0.6.311) turn on a whole minute, so they are looked at once in each. With loose, from
    // may come up to that much later: which step a turn of theirs, or a berry's end, comes at is not set then, so it ends
    // before one ('turn'). Whose week a Legendary Mega Raid is in, which day's raid is on and which week's Tower depend on
    // the day the time away is played, not on the clock set, and asking the game of the first may have it ask its server:
    // left to the caller. So are the modules' caches of a run (btFloorRest)
    function away(adv, from, every, steps, loose = 0) {
      const z = adv.zone, v = adv.event, climb = adv.tower, elite = !!z?.elite, w = world(adv, elite, !climb, true), RD = NS.Raids, zone = z && LZ.get(z.id), hold = Math.pow(C.ELITE.CHROMA.CATCH, 0.25);
      const out = { steps: 0, won: 0, lost: 0, end: null, tied: null, foes: 0, gem: null, floor: null };
      let minute = -1, sky = null, up = true, past = false;
      const again = () => { adv.node = 0; G.healTeam(); w.fresh(); };
      const isUp = () => !z?.mch || NS.MegaChapters.active(z.mch), isPast = () => !!zone?.mega && NS.MegaRaid.closed();
      const skyAt = (at) => { G.setClock(at); return [WX?.current(adv.nodes[0]), NS.DAYTIME?.phase().key, isUp(), isPast(), ...(elite || climb ? [] : [G.buffMult('capture'), G.buffMult('xp')])].join('|'); };
      // Closed before a foe is met (ps); a run over is not begun again (ys): the legend held by now, a zone of forms at
      // another one, a raid caught or whose day is past
      const closed = () => (v ? RD.stale(v.date) || !!RD.stray?.() : elite && zone?.mega ? past || megaShut(z) : LZ.over(z.id) || LZ.shut(z.id));
      const done = () => (v ? RD.done(v.reg, v.date, v.id) || v.date !== RD.dateKey() : !elite && !z.mch && (['done', 'wait'].includes(LZ.state(zone)) || (!!zone.forms && z.foe != null && LZ.foe(zone) !== z.foe)));
      function over(ev) {
        const last = ev.at(-1);
        if (!elite) {
          const gem = ev.find((x) => x.type === 'megaGem');
          if (w.ended === 'lose') { out.lost++; if (z?.mch) NS.MegaChapters.lost?.(z.mch); again(); }
          else if (last.type === 'fled') out.lost += last.lost ? 1 : 0;
          else { out.won++; if (gem || w.ended === 'caught') { out.end = 'caught'; out.gem = gem ? { key: gem.key, shiny: !!gem.shiny } : null; } }
          return;
        }
        if (last.reason === 'stall') { out.lost++; again(); return; }
        adv.node++;
        if (w.ended !== 'win') { out.lost++; return; }
        out.won++;
        if (megaShut(z)) { out.end = 'shut'; return; }
        const catchProb = zone?.mega && typeof NS.MegaRaid?.odds === 'function'
          ? NS.MegaRaid.odds(z.id, z.chroma >= 1)
          : C.ELITE.CHROMA.CATCH;
        const stepHold = Math.pow(catchProb, 0.25);
        let k = 0;
        const bn = typeof G.fixedRoll === 'function' ? (G.S.bossN = (+G.S.bossN || 0) + 1) : null;
        const draw = bn != null ? () => G.fixedRoll('bosscatch', bn, k) : rnd;
        while (k < 4 && draw() < stepHold) k++;
        if (k === 4) out.end = 'caught';
        else if (zone?.mega) {
          const el = ((G.S.elite ||= {})[z.id] ||= {});
          const rec = z.chroma >= 1 ? (el.cx ||= { tries: 0 }) : (el.mc ||= { tries: 0 });
          rec.tries = (+rec.tries || 0) + 1;
        }
      }
      function step() {
        const at = from + out.steps * every, min = Math.floor(at / 6e4), b = adv.battle, foes = b?.enemies, n = adv.nodes[adv.node];
        if (min !== minute) {
          const now = skyAt(at);
          if (loose && ((sky ?? now) !== now || skyAt(at + loose) !== now)) { out.end = 'turn'; return; }
          if (now !== sky || Math.floor(min / 60) !== Math.floor(minute / 60)) { sky = now; w.newHour(); }
          minute = min;
          G.setClock(at);
          up = isUp(); past = isPast();
        }
        G.setClock(at);
        if (!up) { out.end = 'shut'; return; }
        let ev = null;
        if (b || climb) ev = w.step();
        else if (closed()) out.end = 'shut';
        else if (n) w.meet(n);
        else if (done()) out.end = 'shut';
        else again();
        if (w.ties) {
          const met = foes || adv.battle?.enemies || [], theirs = met.filter((m) => w.tied.includes(m.uid));
          Object.assign(out, { end: 'tie', tied: [...w.tied.filter((u) => !theirs.some((m) => m.uid === u)).map((u) => G.getMon(u)), ...theirs].map((m) => m.id), foes: theirs.length });
        } else if (climb) {
          const end = ev.find((x) => x.type === 'towerEnd');
          if (end) Object.assign(out, { end: 'over', floor: end.floor });
        } else if (b && !adv.battle) over(ev);
      }
      return { out, run(until) {
        while (!out.end && out.steps < steps) { step(); if (!out.end && !(++out.steps & 31) && Date.now() >= until) return false; }
        if (climb && !out.end) out.floor = (climb.kind === 'candy' ? NS.CandyRun : NS.Tower).run()?.floor ?? null;
        return true;
      } };
    }

    // A Battle Tower or Candy Factory run under way (adv.tower, as Adventure.startTower left it) played on until it is
    // over, for max steps at most: { end (its towerEnd, null when not over), steps, ties }, of these steps; null with no
    // run under way. Called again it goes on from there, with what it worked out so far (world) kept with the run
    function tower(adv, max) {
      if (!adv.tower) return null;
      const run = runOf(adv), w = (run.world ||= world(adv, false)), was = w.ties;
      let steps = 0, end = null;
      while (!end && adv.tower && steps < max) { end = w.step().find((e) => e.type === 'towerEnd') || null; steps++; }
      return { end, steps, ties: w.ties - was };
    }

    // The Underground's simulate (build 19ed988358: pe and what it calls), ported: for the same team, theme, first
    // floor and seed, the same result. null for a run without a seed (its draws are Math.random's) or when the game
    // lacks a part it reads. job: what runs of one search share (the foe pools, the loot table)
    const UG = NS.Underground, UC = C.UNDERGROUND;
    const ugReads = ['awayDice', 'setDice', 'sandbox', 'freshState', 'fixedRoll', 'capFor', 'rankOf', 'xpForNext', 'levelXp', 'levelEvolution', 'buddyKo', 'buffMult', 'behindMoney', 'earn', 'tally', 'coinIn', 'rand', 'makeMon', 'healTeam', 'curHp', 'regionDone', 'famIds', 'regionOfDex', 'owns'];
    const ugOk = !!UG && !!UC?.LOOT && typeof UG.levelOf === 'function' && typeof UG.wallMs === 'function' && typeof UG.bandOf === 'function' && typeof NS.Adventure?.ensure === 'function' && ugReads.every((k) => typeof G[k] === 'function');
    // The foes a theme draws from (ge): the wild ones of the regions done, the strongest of Sinnoh's for the guards
    function ugPools(theme) {
      const regs = STORY.REGIONS, done = regs.filter((r) => r.dex && !r.follows && G.regionDone(r.key)), top = Math.max(151, ...done.map((r) => r.dex[1]));
      const pool = (lo, hi) => Object.values(G.DEX).filter((d) => d.id >= lo && d.id <= hi && !d.legendary && !d.mythical && !d.baby && !d.unique && d.types.some((t) => theme.types.includes(t)) && !(NS.EVOLUTIONS[d.id] || []).some((e) => e.to <= hi && G.DEX[e.to])).map((d) => d.id);
      const wild = pool(1, top), sin = regs.find((r) => r.key === 'sinnoh')?.dex || [387, 493], total = (id) => Object.values(G.DEX[id].stats).reduce((s, v) => s + v, 0);
      const guard = pool(sin[0], sin[1]).sort((a, b) => total(b) - total(a)).slice(0, UC.GUARD_POOL);
      return { wild: wild.length ? wild : guard, guard: guard.length ? guard : wild };
    }
    // A floor's foes' multiplier (Re) and rank odds (ue)
    function ugFloorMult(f) {
      const R = UC.FOE_RANKS;
      if (R) return 1 + Math.max(0, f - (R.FROM + UC.RANK_MAX * R.EVERY)) * (R.AFTER || 0);
      const deep = UC.DEEP_FROM || Infinity, deep2 = Math.max(deep, UC.DEEP2_FROM || Infinity), over = UC.DEEP_OVER ?? UC.OVER, flat = Math.ceil((100 - UC.LV0) / UC.STEP) + 1;
      return 1 + Math.max(0, Math.min(f, deep) - flat) * UC.OVER + Math.max(0, Math.min(f, deep2) - deep) * over + Math.max(0, f - deep2) * (UC.DEEP2_OVER ?? over);
    }
    function ugRanks(f) {
      const R = UC.FOE_RANKS;
      if (!R || f < R.FROM) return null;
      const x = (f - R.FROM) / R.EVERY, max = UC.RANK_MAX;
      if (x >= max) return { low: max, high: max, p: 1 };
      const hi = Math.floor(x) + 1;
      return { low: hi - 1, high: hi, p: x % 1 };
    }
    // The run's stops (Ce): each floor a wild trainer, some more deeper down, a camp by chance, a guard after a camp
    function ugPlan(pools, start, r) {
      const nodes = [], floorAt = [], foes = [], gfoes = {}, camps = [], ranks = {}, granks = {}, extra = {};
      const base = { name: UC.PLACE, scene: UC.SCENE, bg: 'cave' }, one = (list) => list[Math.floor(r() * list.length)];
      const entry = (id, f, rk) => (rk ? [id, UG.levelOf(f), rk] : [id, UG.levelOf(f)]);
      for (let f = 1; f <= UC.FLOORS; f++) {
        if (f < start) { foes.push(null); continue; }
        const foe = one(pools.wild);
        foes.push(foe);
        const R = ugRanks(f), rk = R ? (R.p >= 1 || R.low === R.high || r() < R.p ? R.high : R.low) : 0;
        if (rk) ranks[f] = rk;
        nodes.push({ ...base, type: 'trainer', trainer: 'Sauvage', sprite: 'hiker', team: [entry(foe, f, rk)], statMult: ugFloorMult(f) }); floorAt.push(f);
        const X = UC.EXTRA_FIGHTS, more = X && f > X.FROM ? X.MAX * Math.min(1, (f - X.FROM) / (X.TO - X.FROM)) : 0;
        for (let k = 0, n = Math.floor(more) + (more % 1 && r() < more % 1 ? 1 : 0); k < n; k++) {
          const id = one(pools.wild), rk2 = R ? (R.p >= 1 || R.low === R.high || r() < R.p ? R.high : R.low) : 0;
          (extra[f] ||= []).push(rk2 ? [id, rk2] : [id]);
          nodes.push({ ...base, type: 'trainer', trainer: 'Sauvage', sprite: 'hiker', team: [entry(id, f, rk2)], statMult: ugFloorMult(f) }); floorAt.push(f);
        }
        if (r() < UC.CAMP) { nodes.push({ ...base, type: 'heal', name: 'Campement' }); floorAt.push(f); camps.push(f); }
        if (UC.GUARD_EVERY && f % UC.GUARD_EVERY === 0) {
          nodes.push({ ...base, type: 'heal', name: 'Campement' }); floorAt.push(f);
          const id = one(pools.guard), rk3 = R?.high || 0;
          gfoes[f] = id;
          if (rk3) granks[f] = rk3;
          nodes.push({ ...base, type: 'trainer', trainer: 'Gardien', sprite: 'hiker', guard: true, team: [entry(id, f, rk3)], statMult: ugFloorMult(f) * UC.GUARD_MULT }); floorAt.push(f);
        }
      }
      return { nodes, floorAt, foes, gfoes, camps, ranks, granks, extra };
    }
    // What can be found (Va) and the plates still to find (va), read off the save (out of the sandbox)
    function ugLootTable() {
      const L = UC.LOOT, adv = G.S.adv, open = (reg) => STORY.regionUnlocked(reg, adv), seen = (id) => G.famIds(id).some((x) => G.S.dex[x]);
      const fossils = Object.entries(L.FOSSILS).filter(([reg]) => open(reg)).flatMap(([reg, list]) => list.filter(([id]) => !L.FOSSIL_AFTER?.includes(reg) || seen(id)).map(([id, lv]) => ({ id, lv, reg })));
      const itemOk = (it) => {
        if (it.endsWith('-stone') && !/^(fire|water|thunder|leaf|moon)-/.test(it)) return open(it === 'sun-stone' ? 'johto' : 'sinnoh');
        const evos = Object.values(NS.EVOLUTIONS).flatMap((list) => list.filter((e) => e.item === it));
        return !evos.length || evos.some((e) => open(G.regionOfDex(e.to)));
      };
      const platesOn = () => { const WB = NS.WorldBoss, s = G.S, st = WB?.state(); return !!WB?.open() && (!!s.wb?.live || (!!st && st.phase !== 'soon' && !(st.phase === 'calm' && !st.n)) || !!s.seen?.[493] || !!s.dex?.[493]); };
      return L.ITEMS.map((x) => ({ ...x, of: x.kind === 'item' ? (x.of || [x.id]).filter(itemOk) : x.kind === 'fossil' ? fossils : null })).filter((x) => (!x.of || x.of.length) && (x.kind !== 'plate' || platesOn()));
    }
    function ugPlatesLeft() {
      const U = G.S.under || {}, held = new Set((U.slots || []).flatMap((s) => (s.res?.loot || []).flat()).filter((x) => x?.k === 'plate').map((x) => x.type));
      return Object.keys(UC.LOOT.PLATES).filter((t) => !U.plates?.[t] && !G.owns(NS.FORMS?.plateForm(t)) && !held.has(t));
    }
    // The loot of floors 1 to n (qa): each floor's own draws on the seed (fixedRoll), whatever the fights
    function ugLoot(n, theme, start, seed, job) {
      const L = UC.LOOT, table = (job.table ||= ugLootTable()), plates = [...(job.plates ||= ugPlatesLeft())], mega = !!NS.Mega?.open?.();
      const mult = (+UC.START_BONUS?.[start] || 1) * (+UC.LOOT_MULT || 1), out = [];
      for (let f = 1; f <= n; f++) {
        if (f < start) { out.push([]); continue; }
        let k = 0;
        const r = () => G.fixedRoll('under', `${seed}:${f}`, k++), band = UG.bandOf(f);
        const weigh = (list, w) => { let v = r() * list.reduce((s, x) => s + w(x), 0); for (const x of list) if ((v -= w(x)) < 0) return x; return list[list.length - 1]; };
        const count = (x) => { const v = x * mult; return Math.floor(v) + (r() < v % 1 ? 1 : 0); };
        const draw = (guard) => {
          const wOf = (x) => ((guard && x.g) ? x.g[band] : x.w[band]) || 0;
          const can = table.filter((x) => wOf(x) > 0 && (!guard || x.guard) && (x.tier !== 4 || mega));
          if (!can.length) return null;
          const got = weigh(can, wOf), m = guard ? L.GUARD_MULT : 1, one = (list) => list[Math.floor(r() * list.length)];
          switch (got.kind) {
            case 'money': return { k: 'money', n: L.MONEY[band] * m };
            case 'shards': return { k: 'shards', n: L.SHARDS[band] * m };
            case 'item': return { k: 'item', id: one(got.of) };
            case 'geode': return { k: 'geode', t: got.tier };
            case 'fossil': { const x = one(got.of); return { k: 'fossil', id: x.id, lv: x.lv, reg: x.reg }; }
            case 'plate': {
              if (!plates.length) return null;
              const p = weigh(plates, (t) => (theme.types.includes(t) ? L.PLATE_THEME : 1));
              plates.splice(plates.indexOf(p), 1);
              return { k: 'plate', type: p, t: weigh(can.filter((x) => x.kind === 'geode'), wOf)?.tier ?? 0 };
            }
          }
          return null;
        };
        const rolls = (list, guard, times) => { for (let i = 0; i < times; i++) for (let t = 0; t < (r() < mult - 1 ? 2 : 1); t++) { const x = draw(guard); if (x) list.push(guard ? { ...x, guard: true } : x); } };
        const list = [{ k: 'money', n: count(L.FIGHT[band]) }];
        rolls(list, false, L.WALL_ROLLS);
        if (UC.GUARD_EVERY && f % UC.GUARD_EVERY === 0) { list.push({ k: 'shards', n: count(L.GUARD_SHARDS[band]), guard: true }); rolls(list, true, L.GUARD_ROLLS); }
        out.push(list);
      }
      return out;
    }
    // A run (pe): team (the Pokémon sent), theme (themeOf's), start (the first floor), seed. job.ties: the run's draws
    // on a speed tie in a turn order, the game's own runs of one with any differing as its sort is compiled (btTrial).
    // On one seed every team meets the same foes, so what your Pokémon and those come to is kept from run to run
    // (job.share, world's), begun anew past UG_KNOWN of it
    const UG_KNOWN = 1e5;
    function ugSim(team, theme, start = 1, seed = null, job = {}) {
      if (!ugOk || !(Number.isInteger(seed) || (typeof seed === 'string' && seed !== ''))) return null;
      if (!(job.share?.size < UG_KNOWN)) job.share = new Map();
      const dice = G.awayDice(`under|${seed}|fight`), plan = ugPlan((job.pools ||= {})[theme.key] ||= ugPools(theme), start, G.awayDice(`under|${seed}|plan`));
      const real = G.S, fresh = G.freshState();
      fresh.mons = team.map((m) => { const c = JSON.parse(JSON.stringify(m)); delete c.hp; delete c.status; return c; });
      // A friend's Pokémon fights as the game finds it by its uid: here a copy of its own, fresh as it leaves
      const lent = team.filter((m) => m.lent).map((m) => { const c = JSON.parse(JSON.stringify(m)); delete c.hp; delete c.status; return [m.uid, c]; });
      if (lent.length) fresh.fl = { copies: Object.fromEntries(lent) };
      fresh.team = fresh.mons.map((m) => m.uid); fresh.link = real.link ? JSON.parse(JSON.stringify(real.link)) : fresh.link; fresh.trainer = real.trainer; fresh.muted = true;
      const uids = fresh.team, from = real.adv, link = fresh.link && JSON.parse(JSON.stringify(fresh.link));
      const xp = Object.fromEntries(uids.map((u) => [u, []])), hp = Object.fromEntries(uids.map((u) => [u, []])), got = Object.fromEntries(uids.map((u) => [u, 0])), at = [];
      let steps = 0, floors = 0, guards = 0, lost = null, wall = 0;
      const shuffle = (a) => { const v = [...a]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(G.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
      G.sandbox(fresh, () => {
        const adv = NS.Adventure.ensure();
        G.S.team = [...uids]; G.S.link = link;
        Object.assign(adv, { unlocked: from?.unlocked || 0, badges: [...(from?.badges || [])], chapter: from?.chapter || 0 });
        Object.assign(adv, { nodes: plan.nodes, node: 0, battle: null, pending: null, event: null, zone: null, tower: null });
      });
      G.sandbox(fresh, () => {
        G.setDice(dice);
        try {
          const S = G.S, adv = S.adv, w = world(adv, false, false, false, job.share);
          const mark = (n) => { // the floors' times, experience and health up to floor n (zn)
            for (; at.length < n;) {
              if (at.length + 1 < start) { at.push(0); for (const u of uids) { xp[u].push(0); hp[u].push(1); } continue; }
              const f = at.length, up = uids.filter((u) => (hp[u][f - 1] ?? 1) > 0).length;
              wall += UC.FLOOR_EXTRA + UG.wallMs(up, start, f + 1) / UC.STEP_MS; at.push(Math.round(steps + wall));
              for (const u of uids) xp[u].push(got[u]);
              for (const m of S.mons) hp[m.uid]?.push(Math.round(w.curHp(m) / w.maxHp(m) * 100) / 100);
            }
          };
          for (;;) {
            if (!adv.battle) for (const k of ['team', 'road']) if (Array.isArray(S[k])) S[k] = shuffle(S[k]);
            const was = adv.node, ev = w.step();
            steps++;
            for (const x of ev) if (x.type === 'xp' && got[x.uid] != null) got[x.uid] += x.amount || 0;
            if (ev.some((x) => x.type === 'defeat')) { lost = plan.nodes[was]?.guard ? 'guard' : 'wild'; break; }
            if (w.ended === 'end') { mark(UC.FLOORS); floors = UC.FLOORS; break; }
            if (adv.node > was && plan.nodes[was]?.guard) guards++;
            const f = (plan.floorAt[adv.node] ?? UC.FLOORS + 1) - 1;
            if (f > floors) { floors = f; mark(floors); }
            if (steps > 2e5) break;
          }
          job.ties = w.ties;
        } finally {
          G.setDice(null);
        }
      });
      const last = at[at.length - 1] ?? 0, keep = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => +k <= floors + 1));
      const ranks = keep(plan.ranks), granks = keep(plan.granks), extra = keep(plan.extra);
      return {
        floors, guards, loot: ugLoot(floors, theme, start, seed, job), foes: plan.foes.slice(0, floors + 1), gfoes: keep(plan.gfoes), camps: plan.camps.filter((f) => f <= floors + 1),
        ...(Object.keys(ranks).length ? { ranks } : {}), ...(Object.keys(granks).length ? { granks } : {}), ...(Object.keys(extra).length ? { extra } : {}),
        at, xp, hp, steps, end: floors >= UC.FLOORS ? last : Math.max(last, Math.round(steps + wall)), lost,
      };
    }
    return { sortWay, fight, tower, away, ugSim: ugOk ? ugSim : null, ugLoot: ugOk ? (n, theme, start, seed, job = {}) => ugLoot(n, theme, start, seed, job) : null };
  }
let btEng;
function btEngine() {
    if (btEng === undefined) { try { btEng = btMakeEngine(); } catch { btEng = null; } }
    return btEng;
  }
const BT_BAN_GAIN = 0.05;
const BT_BAN_LEAST = 0.04;
const BT_BAN_MS = 20000;
const BT_BAN_FRESH = 2000;
const BT_BAN_DOT = ['burn', 'poison'];
const btBanFight = (f) => (f.kind === 'zone' || f.kind === 'roam' || f.kind === 'elite' || f.kind === 'mraid' || f.kind === 'mch') && f.foe != null;
const strList = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
function btBanWays(f, m, own = []) {
    const G = NS.Game, ST = NS.STATUS, foe = { id: f.foe };
    if (!ST?.MOVES || typeof ST.canGet !== 'function' || typeof G.learnAllOf !== 'function' || typeof G.movePower !== 'function') return [];
    const fx = (k) => ST.MOVES[k] || null, gets = (s) => { try { return !!ST.canGet(foe, s); } catch { return false; } };
    const hits = (k) => { try { return G.movePower(k, m) > 0; } catch { return false; } };
    let known;
    try { known = [...new Set((G.learnAllOf(m) || []).filter((x) => x[0] <= (+m.level || 1)).map((x) => x[1]))].filter((k) => !own.includes(k)); } catch { return []; }
    const dmg = known.filter(hits), st = known.filter((k) => !hits(k) && fx(k)), out = [];
    for (const [k, list, want] of [['d', dmg, BT_BAN_DOT], ['s', st, BT_BAN_DOT], ['s', st, ['paralysis']]]) {
      const keep = list.filter((x) => want.includes(fx(x)?.[0]) && gets(fx(x)[0]));
      if (keep.length && keep.length < list.length) out.push({ k, ban: list.filter((x) => !keep.includes(x)), keep });
    }
    return out;
  }
async function btBanTry(f, job, base, mons, team, nf, when, was, laid) {
    const t0 = btClock(), own = (u) => strList(mons.get(u)?.ban);
    // A borrowed one has no moves screen to set bans on
    const ways = team.map((u) => { const m = mons.get(u); return [u, m && !m.lent ? btBanWays(f, m, own(u)) : []]; });
    const tries = ways.reduce((s, [, w]) => s + w.length, 0);
    if (!tries) return null;
    // The runs of the cuts alone, until one is kept
    job.total = job.runs + tries * nf;
    // Each set of cuts on a player of its own, as a player keeps a team's runs whatever its Pokémon hold
    const final = (cut, from, n = nf) => {
      const held = new Map(mons);
      for (const [u, w] of Object.entries(cut)) held.set(u, { ...mons.get(u), ban: [...own(u), ...w.ban] });
      return btPlayer(f, job, base, held, when, { laid }).play.final(team, n, from);
    };
    let cut = {}, now = was;
    for (const [u, list] of ways) {
      let pick = null;
      for (const w of list) {
        if (btClock() - t0 > BT_BAN_MS) break;
        const c = { ...cut, [u]: w }, n = (await final(c, 1000)).wins;
        if (!pick || n > pick.n) pick = { c, n };
      }
      if (pick && pick.n >= now + BT_BAN_GAIN * nf) { cut = pick.c; now = pick.n; }
    }
    // Less than reckoned where the time ran out
    const n = 2 * nf, some = Object.keys(cut).length > 0;
    job.total = job.runs + (some ? 2 * n : 0);
    if (!some) return null;
    const fresh = await final(cut, BT_BAN_FRESH, n), plain = await final({}, BT_BAN_FRESH, n);
    if (fresh.wins < plain.wins + BT_BAN_LEAST * n || !btClear(fresh, plain)) return null;
    const bans = Object.fromEntries(Object.entries(cut).map(([u, w]) => [u, { ban: [...new Set([...own(u), ...w.ban])], cut: w.ban, k: w.k, keep: w.keep }]));
    return { ban: { bans, wins: fresh.wins, n }, plain };
  }
const banSame = (a, b) => { const x = strList(a), y = strList(b); return x.length === y.length && x.every((k) => y.includes(k)); };
function banSetOf(v) {
    const out = {};
    for (const [u, o] of Object.entries(v && typeof v === 'object' ? v : {})) {
      if (o && typeof o === 'object') out[u] = { was: strList(o.was), set: strList(o.set), k: o.k === 's' ? 's' : 'd', keep: strList(o.keep), ...(o.tw ? { tw: true } : {}) };
    }
    return out;
  }
let banSet = banSetOf(store.get('banSet', {}));
function btTrain(list, cap, others = [], state = null) {
    const G = NS.Game, EV = NS.EVOLUTIONS || {}, flip = NS.CONFIG.FLIP_EVOLUTIONS || {};
    const out = list.map((m) => ({ ...m })), up = out.filter((m) => (+m.level || 1) < cap);
    for (const m of up) { m.level = cap; m.xp = 0; delete m.hp; delete m.status; }
    if (!up.length) return out;
    G.sandbox({ ...(state || JSON.parse(JSON.stringify(G.S))), mons: [...others, ...out] }, () => {
      for (const m of up) {
        for (let k = 0; k < 3; k++) {
          const ways = (EV[m.id] || []).filter((e) => !flip[e.to]);
          if (ways.length !== 1 || !ways[0].level) break;
          let ev = [];
          try { ev = G.levelEvolutions(m) || []; } catch {}
          if (ev.length !== 1 || !Number.isInteger(ev[0]?.to)) break;
          m.id = ev[0].to;
        }
      }
    });
    return out;
  }
function btGymSources(f) {
    const ST = NS.STORY, CH = ST.CHAPTERS, adv = ADV(), out = new Map(), done = NS.Game.S.npcTrades || [];
    const add = (id, how) => { if (Number.isInteger(id) && id > 0 && !out.has(id)) out.set(id, how); };
    for (let ch = Math.min(adv.chapter | 0, f.ch); ch <= f.ch; ch++) {
      if (!CH[ch] || !regionOpen(regionOfCh(ch))) continue;
      for (const [id, s] of chapterSpots(ch)) if (!s.ph) add(id, { k: 'spot', ch, s });
      for (const s of CH[ch].steps || []) {
        const g = s.kind === 'gift' ? s.gift : null;
        if (g?.choices?.length === 1 && !(g.key && adv.gifts?.[g.key])) add(g.choices[0], { k: 'gift', ch, s });
        if (s.kind === 'trade') for (const [item, id] of s.offers || []) add(id, { k: 'fossil', ch, s, item });
        if (s.kind === 'heal') for (const [give, id] of ST.TOWN_TRADES?.[s.name] || []) if (!done.includes(`${give}>${id}`)) add(id, { k: 'trade', ch, place: s.name, give });
      }
    }
    return out;
  }
function btGymGifts(f) {
    const CH = NS.STORY.CHAPTERS, adv = ADV(), out = [];
    for (let ch = 0; ch <= f.ch; ch++) {
      if (!CH[ch] || !regionOpen(regionOfCh(ch))) continue;
      for (const s of CH[ch].steps || []) {
        const g = s.kind === 'gift' ? s.gift : null;
        if (g?.choices?.length > 1 && !(g.key && adv.gifts?.[g.key])) out.push({ ch, s, key: g.key, choices: g.choices.filter(Number.isInteger) });
      }
    }
    return out;
  }
let btHypoN = 0;
const btHypo = (id, ch) => ({ uid: `pcg-plan-${++btHypoN}`, id, reg: NS.FORMS?.regionOf?.(id) || regionOfCh(ch), level: 1, xp: 0, caughtAt: Date.now(), shiny: false });
const BT_PLAN_TRY = 6;
const BT_PLAN_CAP = 12000;
const BT_PLAN_MS = 20000;
const BT_PLAN_SHOW = 3;
const BT_PLAN_SURE = 120;
const BT_PLAN_FRESH = 3000;
async function btGymPlan(f, job) {
    // Every part is played at the moment the plan starts, as its chances are compared (at night some moves hit harder)
    const G = NS.Game, clock = G.now(), part = (k) => { job.part = [k, 3]; job.runs = 0; job.total = 0; };
    part(0);
    const now0 = btPlayer(f, job, JSON.parse(JSON.stringify(G.S)), null, clock);
    const res = await btSearch(f, job, { cap: BT_PLAN_CAP, play: now0 });
    if (!res.best) return res;
    part(1);
    const base = JSON.parse(JSON.stringify(G.S)), copy = JSON.parse(JSON.stringify(G.S)), foes = btFoes(f);
    const orig = btOwn(base);
    const box = btTrain(orig, f.cap, [], copy), xpOk = typeof G.xpForNext === 'function';
    const lacks = (m) => {
      const lv = +m.level || 1;
      if (lv >= f.cap) return 0;
      if (!xpOk) return f.cap - lv;
      let xp = -(+m.xp || 0);
      try { for (let L = lv; L < f.cap; L++) xp += +G.xpForNext(L, m) || 0; } catch {}
      return Math.max(1, xp);
    };
    const cost = new Map(orig.map((m) => [m.uid, lacks(m)]));
    const has = new Set(box.filter((m) => btCan(f, m)).map((m) => m.id)), gifts = btGymGifts(f), src = [...btGymSources(f)], reached = ADV()?.unlocked | 0;
    const hypos = btTrain([...gifts.flatMap((g) => g.choices.map((id) => btHypo(id, g.ch))), ...src.map(([id, how]) => btHypo(id, how.ch))], f.cap, box, copy);
    const opts = gifts.map((g) => ({ ...g, options: g.choices.map((id) => ({ id, mon: hypos.shift() })) }));
    // Can be got now: a chapter reached, and a spot on now, a fossil's item held, a trade's Pokémon to give had; and
    // for a spot, the one ball's chance on it and the catches a battle gives
    const nowOf = (how) => how.ch <= reached && (how.k === 'spot' ? !!how.s?.on : how.k === 'fossil' ? heldCount(how.item) > 0 : how.k === 'trade' ? (G.S.mons || []).some((m) => m?.id === how.give) : true);
    const chanceOf = (c) => { try { return c.how.k === 'spot' ? catchChance(c.id, 1) || null : null; } catch { return null; } };
    const rateOf = (c) => { if (c.how.k !== 'spot') return Infinity; try { return shownRate(c.how.s) * (c.chance || 1); } catch { return 0; } };
    const seen = new Set(), cands = src.map(([id, how]) => ({ id, how, mon: hypos.shift() }))
      .filter((c) => !has.has(c.mon.id) && btCan(f, c.mon) && !seen.has(c.mon.id) && seen.add(c.mon.id))
      .map((c) => { const x = { ...c, value: +btParts(c.mon, foes).value || 0, now: nowOf(c.how), chance: chanceOf(c) }; x.rate = rateOf(x); return x; })
      .sort((a, b) => b.now - a.now || b.value - a.value).slice(0, BT_PLAN_TRY);
    const all = [...box, ...opts.flatMap((g) => g.options.map((o) => o.mon)), ...cands.map((c) => c.mon)], player = btPlayer(f, job, base, new Map(all.map((m) => [m.uid, m])), clock);
    const top = await btSearch(f, job, { box, play: player, cap: BT_PLAN_CAP, sure: true, cost, starts: [res.best.uids], cands: res.best.uids });
    const out = { ...res, plan: true, cap: f.cap, at: Date.now() };
    if (!top.best) return out;
    // The team in place, and the best now when it wins some (Apply then offered for it), trained as well, by team: the
    // card shows the team in place's beside (c), Apply making either the team in place
    out.atCap = {};
    for (const x of [res.now, res.best?.wins ? res.best : null]) {
      const k = x?.uids?.join();
      if (!k || k === top.best.uids.join() || out.atCap[k]) continue;
      out.atCap[k] = { ...(await player.play.final(x.uids, BT_FINAL)), mons: x.uids.map((u) => player.mons.get(u)) };
    }
    // The team in place trained stands for (c) when it wins more of the runs shown, or, when neither wins any, comes
    // closer: what is offered never does worse there than the team you have (as btSearch's best against it)
    const held = res.now ? out.atCap[res.now.uids.join()] : null;
    const stays = !!held && (held.wins > top.best.wins || (!held.wins && !top.best.wins && held.prog > top.best.prog));
    const pick = stays ? held : { ...top.best, mons: top.best.uids.map((u) => player.mons.get(u)) };
    out.trained = pick;
    out.trainedNow = stays ? res.now : await now0.play.final(pick.uids, BT_FINAL);
    part(2);
    const T = pick.uids, size = btSize(f), full = pick.wins === pick.n;
    const tries = [...opts.flatMap((g) => g.options), ...(full ? [] : cands)], per = Math.min(size, T.length + 1);
    job.total = tries.length * (per * BT_SCREEN + Math.min(BT_KEEP, per) * BT_CONFIRM + BT_FINAL) + (full ? 0 : 3 * BT_PLAN_SURE);
    const t0 = btClock();
    for (const x of tries) {
      if (btClock() - t0 > BT_PLAN_MS) { out.cut = true; break; }
      const teams = [...(T.length < size ? [[...T, x.mon.uid]] : []), ...T.map((_, i) => T.map((u, j) => (j === i ? x.mon.uid : u)))].filter((t) => btFits(f, t, all));
      if (!teams.length) continue;
      const won = await btTop(teams, player.score, (a, b) => a.s > b.s, BT_SCREEN, BT_CONFIRM);
      x.res = await player.play.final(won.team, BT_FINAL);
    }
    const ahead = cands.filter((c) => c.res && c.res.wins > pick.wins).sort((a, b) => b.res.wins - a.res.wins), sure = [];
    job.total = job.runs + (ahead.length && ahead.length + 1) * BT_PLAN_SURE;
    const plain = ahead.length ? await player.play.final(T, BT_PLAN_SURE, BT_PLAN_FRESH) : null;
    for (const [i, c] of ahead.entries()) {
      if (i && btClock() - t0 > BT_PLAN_MS) { out.cut = true; break; }
      const res = await player.play.final(c.res.uids, BT_PLAN_SURE, BT_PLAN_FRESH);
      if (btClear(res, plain)) sure.push({ ...c, res, gain: res.wins - plain.wins });
    }
    const tenths = (x) => Math.round((10 * x.gain) / x.res.n), battles = (x) => (x.rate > 0 ? 1 / x.rate : Infinity);
    out.full = full;
    out.catches = sure.sort((a, b) => b.now - a.now || tenths(b) - tenths(a) || battles(a) - battles(b) || b.gain - a.gain || b.res.prog - a.res.prog).slice(0, BT_PLAN_SHOW)
      .map((c) => ({ id: c.id, how: c.how, mon: c.mon, ...c.res, gain: c.gain, now: c.now, chance: c.chance }));
    out.gifts = opts.map((g) => {
      const options = g.options.filter((o) => o.res).map((o) => ({ id: o.id, mon: o.mon, ...o.res }));
      const top1 = options.reduce((a, o) => (!a || o.wins > a.wins || (o.wins === a.wins && o.prog > a.prog) ? o : a), null);
      const near = options.filter((o) => o === top1 || !btClear(top1, o)).map((o) => o.id), more = options.length > 1;
      return { ch: g.ch, s: g.s, key: g.key, options, best: more && near.length === 1 ? top1.id : null, near: near.length > 1 ? near : [] };
    }).filter((g) => g.options.length);
    out.at = Date.now();
    return out;
  }
async function btBlocSearch(f, job) {
    const BB = NS.BlocBoss, pool = await btPool(f, btFoes(f), job), size = Math.min(btSize(f), pool.length), now = btTeamNow(f);
    if (!size) return { none: true, at: Date.now() };
    const done = new Map();
    const play = async (team) => {
      const key = team.join();
      if (!done.has(key)) {
        if (job.stop) throw new Error('stopped');
        const r = BB.plan(team.map(btMon), f.day);
        done.set(key, { uids: team, step: r.step, pct: r.pct, dmg: r.dmg, items: r.items || {} });
        job.runs++;
        if (btDue()) await btYield();
      }
      return done.get(key);
    };
    const away = new Set(pool.filter((p) => p.out).map((p) => p.mon.uid)), outN = (team) => team.filter((u) => away.has(u)).length;
    const far = (x) => x.step + 1 - x.pct;
    const better = (x, y) => !y || far(x) > far(y) + 1e-9 || (far(x) > far(y) - 1e-9 && (outN(x.uids) < outN(y.uids) || (outN(x.uids) === outN(y.uids) && x.dmg > y.dmg)));
    const fill = (start, home = false) => {
      const team = [];
      for (const u of [...start, ...pool.filter((p) => !(home && p.out)).map((p) => p.mon.uid)]) if (team.length < size && !team.includes(u) && btFits(f, [...team, u])) team.push(u);
      return team;
    };
    let best = null;
    for (const t of [now, fill(now), fill([]), fill(now, true)]) if (t.length) { const x = await play(t); if (better(x, best)) best = x; }
    const t0 = btClock(), short = btCands(pool, 24, new Map(pool.map((p) => [p.mon.uid, p.value])));
    search: for (let pass = 0; pass < 6; pass++) {
      let moved = false;
      const tries = [];
      for (let i = 0; i < best.uids.length; i++) for (const u of short) tries.push({ i, u });
      for (let i = 0; i < best.uids.length; i++) for (let j = i + 1; j < best.uids.length; j++) tries.push({ i, j });
      for (const m of tries) {
        const t = best.uids;
        if (m.u != null && t.includes(m.u)) continue;
        const team = m.u != null ? t.map((v, k) => (k === m.i ? m.u : v)) : t.map((v, k) => (k === m.i ? t[m.j] : k === m.j ? t[m.i] : v));
        if (m.u != null && !btFits(f, team)) continue;
        const x = await play(team);
        if (better(x, best)) { best = x; moved = true; }
        if (btClock() - t0 > BT_MS) break search;
      }
      if (!moved) break;
    }
    const cur = now.length ? await play(now) : null;
    return { now: cur, best: cur && !better(best, cur) ? cur : best, pool: pool.length, at: Date.now() };
  }
let btRaidMemo = null;
function btRerollTo(date) {
    const DF = NS.DayFile, S = NS.Game.S, d = S.dayDraw, seed = DF?.on?.() && DF.file?.day === date && DF.file.raids?.seed;
    if (!seed || d?.day !== date || d.rerolled || !d.regs) return null;
    const who = S.trainer?.id || NS.Cloud?.user?.id || '', roll = (reg) => fnv1a(`${seed}|${who}|${reg}|reroll`);
    return d.regs.filter((reg) => reg !== d.reg).sort((a, b) => roll(a) - roll(b) || a.localeCompare(b))[0] ?? null;
  }
function fnv1a(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
function btRaidDays() {
    const G = NS.Game, RD = NS.Raids, C = NS.CONFIG.RAID, S = G.S, R = S.raids;
    if (!RD?.regions || !C || !(S.adv?.badges?.includes(C.UNLOCK) || R?.ignoreLock)) return [];
    if (btRaidMemo?.S === S && Math.abs(Date.now() - btRaidMemo.at) < 5000) return btRaidMemo.list;
    let list = [], draw = null;
    try {
      list = G.sandbox(JSON.parse(JSON.stringify(S)), () => {
        const date = RD.dateKey(), ready = RD.ready();
        try {
          if (ready && RD.drawing?.()) {
            const lane = (RD.lane?.() || []).filter((x) => x.won && x.boss != null).map((x) => ({ reg: x.key, boss: x.boss, form: RD.formOf?.(x.boss, x.key, date) ?? x.boss }));
            const reroll = !!RD.canReroll?.();
            draw = { date, lane, drawn: RD.drawn?.() ?? null, reroll, next: reroll ? btRerollTo(date) : null, rerolled: !!RD.rerolledToday?.() };
          }
        } catch { draw = null; }
        const FL = NS.FriendLend, free = FL.offers().filter((m) => !FL.lock(m));
        return RD.regions().map((r) => {
          const reg = r.key, boss = ready ? RD.bossOn(reg) ?? null : null, bots = R?.bots?.[reg];
          const drawn = R?.botsV === 3 && (bots?.length || 0) >= C.BOTS && String(R.botsBoss?.[reg] ?? '') === String(boss ?? '') && !bots.some((b) => b?.mons?.some((m) => (m?.statMult || 1) !== (C.BOT_STATS || 1)));
          return {
            kind: 'raid', key: `raid:${reg}:${date}`, reg, date, boss, form: boss != null ? RD.formOf?.(boss, reg, date) ?? boss : null, team: RD.teamKey(reg), ready: boss != null, drawn,
            done: boss != null && RD.done(reg), tries: RD.tried(reg, date) || 0, pity: RD.pity(reg, date) || 0,
            lend: boss != null && drawn ? [...new Map([...RD.lentOf(reg).map(G.getMon), ...free].map((m) => [m.uid, { ...m }])).values()] : [],
          };
        });
      }) || [];
    } catch {}
    btRaidMemo = { S, at: Date.now(), list, draw };
    return list;
  }
function btRaidTrial(f, state, seed, when = null, use = null) {
    const G = NS.Game, A = NS.Adventure;
    let r = null, steps = 0;
    G.sandbox(state, () => {
      G.setDice(G.awayDice(`cc|${f.key}|${seed}`));
      if (when != null) G.setClock(when);
      try {
        const S = G.S, adv = A.ensure();
        Object.assign(adv, { event: null, tower: null, league: null, zone: null, battle: null, pending: null });
        S.roam = btRoam(f, S.roam);
        if (S.raids?.pity) delete S.raids.pity[f.reg];
        if (!A.startRaid(f.reg)) return;
        const nodes = adv.nodes;
        f.sky ||= btSkyAt(nodes.at(-1));
        r = { win: false, prog: 0, turns: 0 };
        for (let i = 0; i < 5000; i++) {
          for (const n of adv.nodes || []) if (n?.raid) Object.assign(n, { rate: 0, nocatch: true });
          if (adv.battle) { adv.battle.rate = 0; for (const e of adv.battle.enemies || []) e.nocatch = true; }
          const b = adv.battle;
          let res = null;
          if (b && use?.E) try { res = use.E.fight(adv, 5000 - i); } catch (e) { use.failed = true; throw e; }
          if (res) { use.played = true; use.ties += res.ties; i += res.steps - 1; }
          const ev = res ? res.ev : A.step() || [], has = (t) => ev.some((e) => e?.type === t);
          steps += res ? res.steps : 1;
          if (has('victory') || ev.some((e) => e?.type === 'fled' && e.calm)) { r = { win: true, prog: 1, turns: +b?.turn || 0 }; return; }
          if (has('defeat') || has('fled') || has('raidOver') || has('raidDone') || adv.nodes !== nodes) {
            const foes = b?.enemies || [], all = foes.reduce((s, e) => s + (+G.maxHp(e) || 0), 0), left = foes.reduce((s, e) => s + Math.max(0, +e.hp || 0), 0);
            r = { win: false, prog: all ? Math.min(1, Math.max(0, 1 - left / all)) : 0, turns: 0 };
            return;
          }
        }
      } finally { G.setDice(null); if (when != null) G.setClock(null); }
    });
    return r && { ...r, steps };
  }
async function btRaidSearch(f, job) {
    const G = NS.Game, C = NS.CONFIG.RAID, FL = NS.FriendLend, base = JSON.parse(JSON.stringify(G.S)), clock = G.now(), foes = btFoes(f), took = btHeld(f);
    const mons = new Map(btOwn(base).map((m) => [m.uid, m])), lend = new Map(f.lend.map((m) => [m.uid, m]));
    const pool = await btPool(f, foes, job, [...mons.values()]);
    if (!pool.length) return { none: true, at: Date.now() };
    const loans = await btPool(f, foes, job, G.sandbox(base, () => f.lend.map((m) => ({ ...m, statMult: NS.FriendGifts.bonus(FL.total(FL.friendOf(m.lent.from))) }))));
    const strong = loans.map((p) => p.mon.uid), lentTo = (us) => Object.fromEntries(us.map((u) => [u, lend.get(u)]));
    // The rules are asked of the save as the search read it, with all there is to borrow
    const all = { ...base, mons: [...mons.values()], fl: { ...base.fl, copies: lentTo([...lend.keys()]) } }, fits = (t) => G.sandbox(all, () => btFits(f, [...t.mine, ...t.lent]));
    // A team's save, holding only it; the same Pokémon in another order are the same team
    const saveOf = (t) => ({ ...base, mons: btTeamMons(base, mons, t.mine), team: [...t.mine], road: null, muted: true, eventTeams: { [f.team]: [...t.mine, ...t.lent] }, fl: { ...base.fl, copies: lentTo(t.lent) } });
    const keyOf = (t) => [t.mine, t.lent].map((us) => [...us].sort().join()).join('|');
    const runs = new Map();
    const play = async (t, from, n) => {
      const key = keyOf(t), rs = runs.get(key) || runs.set(key, []).get(key);
      let state = null;
      for (let i = from; i < from + n; i++) {
        if (rs[i]) continue;
        if (job.stop) throw new Error('stopped');
        state ||= JSON.stringify(saveOf(t));
        rs[i] = btTrial(f.kind, (s, use) => btRaidTrial(f, s, i, clock, use), () => JSON.parse(state));
        if (!rs[i]) throw new Error('the raid would not start');
        job.runs++;
        if (btDue()) await btYield();
      }
      return rs.slice(from, from + n);
    };
    const away = new Set(pool.filter((p) => p.out).map((p) => p.mon.uid)), outN = (t) => t.mine.filter((u) => away.has(u)).length, friends = (t) => new Set(t.lent.map((u) => lend.get(u).lent.from)).size;
    const score = async (t, from, n) => {
      const rs = await play(t, from, n), won = rs.filter((r) => r.win);
      return { s: rs.reduce((s, r) => s + (r.win ? 1 : r.prog / 2), 0) / n, turns: won.length ? won.reduce((s, r) => s + r.turns, 0) / won.length : Infinity };
    };
    const better = (x, y) => {
      if (Math.abs(x.s - y.s) > 1e-9) return x.s > y.s;
      if (x.turns < y.turns * BT_FASTER) return true;
      if (y.turns < x.turns * BT_FASTER) return false;
      return (outN(x.team) - outN(y.team) || friends(y.team) - friends(x.team) || x.team.lent.length - y.team.lent.length) < 0;
    };
    // Yours filled up with the strongest that fit the rules, the given ones first while they fit (with home, none out on
    // an expedition), then the borrowed with the first given that fit beside them
    const fill = (mine, lent, home = false) => {
      const t = { mine: [], lent: [] };
      for (const u of [...mine, ...pool.filter((p) => !(home && p.out)).map((p) => p.mon.uid)]) if (t.mine.length < C.MINE && fits({ mine: [...t.mine, u], lent: [] })) t.mine.push(u);
      for (const u of lent) if (t.lent.length < C.LENT && fits({ mine: t.mine, lent: [...t.lent, u] })) t.lent.push(u);
      return t;
    };
    const own = took.filter((u) => mons.has(u)), held = took.filter((u) => lend.has(u)), cur = own.length ? { mine: own, lent: held } : null, starts = [];
    for (const t of [cur, fill(own, [...held, ...strong]), fill([], [...held, ...strong]), fill([], strong), fill([], strong, true), fill([], [])]) {
      if (t?.mine.length && !starts.some((s) => keyOf(s) === keyOf(t))) starts.push(t);
    }
    const cands = btCands(pool, BT_CANDS, btStats(pool, f)), loan = btCands(loans, BT_CANDS, btStats(loans, f)), t0 = btClock(), round = (k) => k * BT_SCREEN + Math.min(BT_KEEP, k) * BT_CONFIRM;
    const finals = (t) => (cur && !(t && keyOf(t) === keyOf(cur)) ? 2 : 1) * BT_FINAL;
    // The runs this takes, about, for the progress shown, reckoned as the best team's search does
    job.total = job.runs + round(starts.length) + 2 * round(C.MINE * cands.length + C.LENT * loan.length) + finals(null);
    let best = await btTop(starts, score, better, BT_SCREEN, BT_CONFIRM);
    // A list with each of its places, and the next free one, taken by each candidate
    const swaps = (list, size, us) => us.filter((u) => !list.includes(u)).flatMap((u) => Array.from({ length: Math.min(size, list.length + 1) }, (_, i) => { const next = [...list]; next[i] = u; return next; }));
    for (let r = 0; r < BT_ROUNDS && btClock() - t0 < BT_CAP; r++) {
      const { mine, lent } = best.team;
      const next = [...swaps(mine, C.MINE, cands).map((us) => ({ mine: us, lent })), ...[...swaps(lent, C.LENT, loan), ...lent.map((u) => lent.filter((x) => x !== u))].map((us) => ({ mine, lent: us }))].filter(fits);
      job.total = job.runs + round(next.length) * (r + 1 < BT_ROUNDS ? 2 : 1) + finals(null);
      const won = await btTop(next, score, better, BT_SCREEN, BT_CONFIRM);
      if (!won || !better(won, best)) break;
      best = won;
    }
    job.total = job.runs + finals(best.team);
    // Played on runs not used to pick: the runs won, how close the others come, the turns the boss held and the steps a
    // run took, won or lost
    const final = async (t) => {
      const rs = await play(t, 1000, BT_FINAL), won = rs.filter((r) => r.win);
      // Beside yours, as the game lists them: each friend's, then the trainers' in the places left
      const allies = G.sandbox(saveOf(t), () => NS.Raids.lentGroups(f.reg).map((g) => ({ name: g.name, friend: !!g.friend, mons: g.mons.map((m) => ({ ...m })) })));
      return { uids: [...t.mine, ...t.lent], allies, wins: won.length, won: rs.map((r) => +r.win), n: BT_FINAL, prog: rs.reduce((s, r) => s + r.prog, 0) / BT_FINAL, turns: won.length ? won.reduce((s, r) => s + r.turns, 0) / won.length : 0, all: rs.reduce((s, r) => s + r.steps, 0) / BT_FINAL };
    };
    const now = cur ? await final(cur) : null;
    let top = await final(best.team);
    if (now && !(top.wins > now.wins || (top.wins && top.wins === now.wins && top.turns < now.turns * BT_FASTER) || (!top.wins && !now.wins && top.prog > now.prog))) top = now;
    return { now, best: top, pool: pool.length, at: Date.now(), sky: f.sky || null };
  }
function btWorldBoss() {
    const WB = NS.WorldBoss, C = NS.CONFIG.WORLDBOSS, S = NS.Game.S;
    if (!WB?.state || !C || !WB.open()) return null;
    const st = WB.state();
    if (st.phase === 'capture') {
      const z = NS.LegendZones.get(493);
      if (z?.wb && WB.catchable(st)) {
        return { kind: 'wbz', key: `wbz:${st.n}`, id: z.id, reg: z.region, foe: zoneFoe(z) ?? z.id, team: `zone:${z.id}`, st };
      }
      const st2 = typeof WB.second === 'function' ? WB.second() : null;
      if (st2 && st2.phase === 'shield' && (!WB.barred || !WB.barred(st2))) {
        const wb2 = S.wb?.s2 || {}, today = wb2.ed === st2.n && wb2.day === st2.day;
        return { kind: 'wb', key: `wb2:${st2.n}:${st2.day}`, team: 'wb', st: st2, two: true, left: Math.max(0, C.PER_DAY - (today ? +wb2.n || 0 : 0)), used: today ? Object.keys(wb2.used || {}) : [] };
      }
      return null;
    }
    if (st.phase !== 'shield') return null;
    const wb = S.wb || {}, today = wb.ed === st.n && wb.day === st.day;
    return { kind: 'wb', key: `wb:${st.n}:${st.day}`, team: 'wb', st, left: Math.max(0, C.PER_DAY - (today ? +wb.n || 0 : 0)), used: today ? Object.keys(wb.used || {}) : [] };
  }
async function btWbSearch(f) {
    const G = NS.Game, WB = NS.WorldBoss, C = NS.CONFIG.WORLDBOSS, S = G.S, boost = f.st.boost || 1, used = new Set(f.used);
    const box = (S.mons || []).filter((m) => m && !used.has(m.uid) && !G.isArceus?.(m.id));
    const mulOf = (m) => (typeof WB.typeMul === 'function' ? (+WB.typeMul(m, f.st) || 1) : 1);
    const pw = new Map(box.map((m) => [m.uid, (+WB.power(m) || 0) * mulOf(m)]));
    const sorted = [...box].sort((a, b) => pw.get(b.uid) - pw.get(a.uid));
    const dmg = (t) => (t.length ? WB.plan(t, boost, 0.5, f.st).dmg : 0), sum = (ts) => ts.reduce((s, t) => s + dmg(t), 0);
    const ok = (t) => t.every((m, i) => t.slice(0, i).every((x) => G.beingOf(x) !== G.beingOf(m) && !G.teamApart(m, x)));
    const gamePick = (skip) => {
      const beings = new Set(), team = [];
      for (const m of sorted) {
        if (team.length >= C.TEAM) break;
        const b = G.beingOf(m);
        if (skip.has(m.uid) || beings.has(b) || team.some((x) => G.teamApart(m, x))) continue;
        beings.add(b); team.push(m);
      }
      return team;
    };
    const game = [], taken = new Set();
    for (let k = 0; k < f.left; k++) { const t = gamePick(taken); if (!t.length) break; t.forEach((m) => taken.add(m.uid)); game.push(t); }
    if (!game.length) return { none: true, at: Date.now() };
    const plan = game.map((t) => [...t]);
    for (let pass = 0; pass < 50; pass++) {
      let moved = false;
      for (let i = 0; i < plan.length; i++) for (let j = i + 1; j < plan.length; j++) for (let a = 0; a < plan[i].length; a++) for (let b = 0; b < plan[j].length; b++) {
        const ti = plan[i].map((m, x) => (x === a ? plan[j][b] : m)), tj = plan[j].map((m, x) => (x === b ? plan[i][a] : m));
        if (ok(ti) && ok(tj) && dmg(ti) + dmg(tj) > dmg(plan[i]) + dmg(plan[j])) { plan[i] = ti; plan[j] = tj; moved = true; }
      }
      if (!moved) break;
    }
    plan.sort((a, b) => dmg(b) - dmg(a));
    const held = (S.eventTeams?.wb || []).map((u) => G.getMon(u)).filter(Boolean);
    const wbRec = f.two ? S.wb?.s2 : S.wb;
    const keeps = wbRec?.pick === `${f.st.n}:${f.st.day}` && held.length > 0 && !held.some((m) => used.has(m.uid) || G.isArceus?.(m.id));
    const row = (t) => ({ uids: t.map((m) => m.uid), dmg: dmg(t), lo: WB.plan(t, boost, 0, f.st).dmg, hi: WB.plan(t, boost, 1, f.st).dmg, s: Math.round(WB.duration(t)) });
    return { now: { ...row(keeps ? held : game[0]), game: !keeps }, best: row(plan[0]), later: plan.slice(1).map(row), total: sum(plan), gameTotal: sum(game), at: Date.now() };
  }
const btSearches = { tower: btFloorSearch(btTowerSearch), candy: btFloorSearch(btSearch), bloc: btBlocSearch, raid: btRaidSearch, wb: btWbSearch, gym: btGymPlan };
const btSearchOf = (f) => (f.kind === 'gym' && !f.next ? null : btSearches[f.kind]) || btFindTeam;
let btTry = null;
function tryTaste({ up, dn }) {
    const C = NS.CONFIG.TASTES, n = up.length > 1 ? NS.TASTES.finv(C.CAP / up.length) : C.MAX;
    return { h: dn, up: Object.fromEntries(up.map((k) => [k, n])), sw: {}, n: 0 };
  }
function tryMon(s) {
    const e = s.ed, k = JSON.stringify(e);
    if (s.out?.k === k) return s.out.m;
    let m = { ...s.mon };
    if (e.shiny) m.shiny = true;
    if (e.full || e.rank > (s.mon.rank || 0)) m = s.grown ? { ...s.grown } : btTrain([m], NS.CONFIG.MAX_LEVEL, btTry.base.mons.filter((o) => o.uid !== m.uid), btTry.base)[0];
    if (e.rank != null) m.rank = e.rank;
    if ('taste' in e) { if (e.taste) m.taste = tryTaste(e.taste); else delete m.taste; }
    s.out = { k, m };
    return m;
  }
const tryLows = new Map();
function tryLow(k) {
    if (!tryLows.has(k)) {
      const U = NS.Underground, [type, tier] = String(k).split(':'), low = `${type}:${tier - 1}`;
      tryLows.set(k, tier > 0 && U.fuseTo?.(low) === k ? { low, by: U.fuseCost(low) } : null);
    }
    return tryLows.get(k);
  }
const tryFuse = (gems, k) => { const z = tryLow(k); return z ? Math.floor(((gems[z.low] || 0) + tryFuse(gems, z.low)) / z.by) : 0; };
function tryTake(gems, k, n) {
    const held = Math.min(n, gems[k] || 0);
    if (held) gems[k] -= held;
    if (n > held) { const { low, by } = tryLow(k); tryTake(gems, low, (n - held) * by); }
  }
function tryCosts(s, fed = null) {
    const TS = NS.TASTES, e = s.ed, m = s.mon, out = { rank: null, taste: null, full: false };
    if (m.lent || !btMon(m.uid)) return out;
    const from = m.rank || 0;
    out.full = !!e.full && !(e.rank > from);
    if (e.rank > from) {
      const keys = NS.Underground.rankKeys(tryMon(s).id), gems = NS.Game.S.under?.gems || {}, sum = (of) => keys.reduce((n, k) => n + of(k), 0);
      let need = 0;
      for (let r = from + 1; r <= e.rank; r++) need += r;
      const have = sum((k) => gems[k] || 0);
      out.rank = { keys, need, have, fuse: Math.max(0, Math.min(need - have, sum((k) => tryFuse(gems, k)))) };
    }
    if (e.taste?.up.length && fed) out.taste = fed;
    else if (e.taste?.up.length) {
      let t = m.taste || null, rainbow = 0, n = 0;
      if (t?.h !== e.taste.dn) {
        const draws = tastesAgree() ? tasteDraws(m, TASTE_LOOK) : [], i = draws.findIndex((d) => d.dn === e.taste.dn);
        rainbow = i < 0 ? null : i + 1;
        t = i < 0 ? null : { h: draws[i].dn, up: { [draws[i].up]: TS.finv(NS.CONFIG.TASTES.LIKE0) }, sw: {}, n: 0 };
      }
      if (t && e.taste.up.length === 1) for (let r; n < TASTE_LOOK && (r = TS.feed(t, e.taste.up[0])).t; n++) t = r.t;
      out.taste = { rainbow, k: e.taste.up.length === 1 ? e.taste.up[0] : null, fed: n };
    }
    return out;
  }
const TRY_LEVEL = 1000;
function tryBill(slots) {
    const C = NS.CONFIG, G = NS.Game, gems = { ...G.S.under?.gems }, blocks = {}, out = { toll: 0, gems: 0, blocks: 0 };
    const shop = (id) => +(C.TOWER?.SHOP || []).find((e) => e.id === id)?.price || 100, price = (k) => +C.UNDERGROUND.GEM_PRICE?.[+String(k).split(':')[1]] || 100;
    for (const s of slots) s.cost ||= tryCosts(s);
    const list = [...slots].sort((a, b) => (a.cost.rank?.keys.length || 0) - (b.cost.rank?.keys.length || 0));
    for (const [i, { mon, ed, cost: { rank, taste, full } }] of list.entries()) {
      if (rank) {
        const later = (k) => list.reduce((n, z, j) => n + (j > i && z.cost.rank?.keys.includes(k) ? 1 : 0), 0);
        const by = (of) => (rank.keys.length > 1 ? [...rank.keys].sort((a, b) => later(a) - later(b) || of(b) - of(a)) : rank.keys);
        let lack = rank.need;
        for (const k of by((k) => gems[k] || 0)) { const n = Math.min(lack, gems[k] || 0); if (n) { lack -= n; gems[k] -= n; out.toll += (n * price(k)) / 3; } }
        for (const k of lack ? by((k) => tryFuse(gems, k)) : []) { const n = Math.min(lack, tryFuse(gems, k)), z = tryLow(k); if (n) { lack -= n; tryTake(gems, k, n); out.toll += (n * z.by * price(z.low)) / 3; } }
        out.gems += lack;
        out.toll += lack * price(rank.keys[0]) + TRY_LEVEL * (ed.rank - (mon.rank || 0));
      } else if (full) out.toll += TRY_LEVEL * (1 - (mon.level / C.MAX_LEVEL) ** 3);
      if (taste) for (const [id, n] of [['mystery-candy', taste.rainbow ?? 5], [NS.TASTES.ITEM[taste.k], taste.fed]]) if (n) { out.toll += n * shop(id); blocks[id] = (blocks[id] || 0) + n; }
    }
    for (const id in blocks) out.blocks += Math.max(0, blocks[id] - (G.itemCount(id) || 0));
    return out;
  }
const trainerKey = () => { const t = NS.Game.S.trainer; return t ? `${t.since ?? ''}:${t.id ?? ''}` : ''; };
const ownMons = () => NS?.Game?.S?.mons || [];
const TASTE_LOOK = 99;
function tasteDraws(m, n, t = m.taste || null) {
    const out = [], from = Math.max(0, Math.floor(+m.td || 0));
    for (let i = 0; i < n; i++) {
      const key = `${m.uid}:${from + i}`;
      let slot = 0;
      t = NS.TASTES.draw(t, () => NS.Game.fixedRoll('taste', key, slot++));
      out.push({ up: Object.keys(t.up)[0], dn: t.h });
    }
    return out;
  }
let tasteCheck = { key: null, ok: true };
function tastesAgree() {
    const mons = ownMons().filter((m) => m.taste?.h && !m.ot && Math.floor(+m.td || 0) > 0);
    const key = mons.map((m) => `${m.uid}:${m.td}:${m.taste.h}`).join(' ');
    if (key !== tasteCheck.key) tasteCheck = { key, ok: mons.every((m) => tasteDraws({ uid: m.uid }, Math.floor(+m.td)).at(-1).dn === m.taste.h) };
    return tasteCheck.ok;
  }
const TAKE_MAX = 0.95;
function tickDraw(s) {
    let h = fnv1a(String(s));
    h ^= h >>> 15;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  }
function tickReady(o) {
    const W = NS.WorldTrade, end = o.expires - 5 * 6e4, top = o.tt ? o.at + o.tt * 6e4 : Infinity;
    for (let t = o.at, k = 0; k < 1e3; k++) {
      t += ((k === 0 && o.t0) || o.tx) * 6e4 / (W.speed(t) || 1);
      if (o.sure && t > Math.min(top, end)) return Math.round(Math.min(top, end));
      if (t > end) return 0;
      if (tickDraw(`${o.id}:${k}`) < Math.max(o.tp, (o.tf ?? o.tp) * (o.tr ?? 0) ** k) * (t > top ? o.ta ?? 1 : 1)) return Math.round(t);
    }
    return 0;
  }
function mystPool(mon) {
    const G = NS.Game, S = G.S, base = (id) => NS.FORMS?.baseOf?.(id) ?? id, tier = G.tierIndex(mon.id);
    const open = new Set(NS.STORY.REGIONS.filter((r) => r.open && r.dex).map((r) => G.regionOfDex(r.dex[0])));
    const all = Object.keys(G.DEX).map(Number).filter((id) => {
      const d = G.DEX[id];
      return id < 1e4 && id !== mon.id && base(id) === id && G.tierIndex(id) === tier && open.has(G.regionOfDex(id))
        && !(d.legendary || d.mythical || d.unique || d.mega) && G.questTrade(id, true);
    });
    const have = new Set([...S.mons, ...(S.pension?.mons || []).map((x) => x.mon), ...G.underMons(), mon].filter((m) => m?.shiny).flatMap((m) => [m.id, base(m.id)]));
    for (const id of [...have]) {
      for (let p = G.PREVO[id]?.from; p != null; p = G.PREVO[p]?.from) have.add(p);
      for (let kids = G.familyKids(id); kids.length === 1; kids = G.familyKids(kids[0])) have.add(kids[0]);
    }
    const lack = all.filter((id) => !have.has(id));
    return lack.length ? lack : all;
  }
function mystReady(o) {
    const x = { ...o };
    NS.WorldTrade.mystTick(x, x.expires, () => mystPool(x.mon));
    return x.ready || 0;
  }
function takenAt(o) {
    if (o.no) return 0;
    if (o.myst && !o.ready) return mystReady(o);
    if (o.tx && !o.ready && o.no == null) return tickReady(o);
    if (o.ask != null && o.no == null && o.ready && o.roll >= Math.min(TAKE_MAX, o.ask * NS.WorldTrade.mood(o.ready))) return 0;
    return o.ready || 0;
  }
let parisDays = null;
const parisDay = (ms) => (parisDays ||= new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' })).format(ms);
function worldEnds(now = NS.Clock.steady()) {
    const S = NS.Game.S, W = NS.WorldTrade, caps = W.caps(), today = parisDay(now), outs = S.worldOuts || [];
    const used = S.worldReset1912 && S.worldDay?.d >= today ? S.worldDay.ns : [0, 0, 0];
    const left = new Map(), ends = new Map(), at = new Map(outs.map((o) => [o, takenAt(o)])), open = (o) => o.myst && !o.ready && !o.no && { myst: true };
    for (const o of outs) if (!at.get(o)) ends.set(o.id, { at: o.expires, end: 'back', ...open(o) });
    for (const o of outs.filter((x) => at.get(x)).sort((a, b) => at.get(a) - at.get(b))) {
      const ready = at.get(o);
      let end = 'done';
      const day = o.mon.shiny ? parisDay(Math.max(now, ready)) : null;
      if (day && (o.day || day) === day) {
        const tier = W.tier(o.mon.id), key = `${day}:${tier}`;
        const n = left.get(key) ?? caps[tier] - (day === today ? used[tier] : 0);
        end = n <= 0 ? 'cap' : 'done';
        left.set(key, end === 'cap' ? n : n - 1);
      }
      ends.set(o.id, { at: ready, end, ...open(o) });
    }
    return ends;
  }
function takeChance(n, d, now) {
    const C = NS.CONFIG.WORLD_TRADE, W = NS.WorldTrade, M = 6e4, H = 36e5, tx = (C.SHINY_TICK?.[n] || 0) * M;
    if (!tx) return 0;
    if (C.SHINY_SURE?.[n]) return 1;
    const tp = (Array.isArray(C.SHINY_TICK_P) ? C.SHINY_TICK_P[n] : C.SHINY_TICK_P) || 0, tf = C.SHINY_TICK_FIRST?.[n] ?? tp, tr = C.SHINY_TICK_DECAY || 0;
    const end = now + (C.SHINY_LIFE - 5) * M, top = C.SHINY_TARGET?.[n] ? now + C.SHINY_TARGET[n] * M : Infinity, ta = C.SHINY_AFTER ?? 1;
    const speeds = new Map(), speed = (t) => {
      const h = Math.floor(t / H);
      if (!speeds.has(h)) speeds.set(h, W.speed(h * H) || 1);
      return speeds.get(h);
    };
    const first = Math.max(C.SHINY_MIN?.[n] || 0, d * (C.SHINY_SLOW?.[n] || 1)) * M / speed(now);
    const ticks = (j) => { const ts = []; for (let t = now + first * j; t <= end; t += tx / speed(t)) ts.push(t); return ts; };
    const chance = (j) => 1 - ticks(j).reduce((q, t, k) => q * (1 - Math.min(1, Math.max(tp, tf * tr ** k) * (t > top ? ta : 1))), 1);
    let sum = 0;
    for (let j = 1 - C.JITTER; j < 1 + C.JITTER; ) {
      let dt = Infinity;
      for (const t of ticks(j)) for (const b of [(Math.floor(t / H) + 1) * H, end, top]) if (b > t) dt = Math.min(dt, b - t);
      const j2 = Math.min(1 + C.JITTER, j + dt / first);
      sum += (j2 - j) * chance((j + j2) / 2);
      j = j2;
    }
    return sum / (2 * C.JITTER);
  }
function thoughtAt(m, want, at) {
    const C = NS.CONFIG.WORLD_TRADE, W = NS.WorldTrade, sides = !!W.isLast(m.id) - !!W.isLast(want);
    const drift = sides ? (W.shinyLast(at) / W.shinyLast()) ** sides : 1;
    if (drift === 1) return [W.shinyDemand(m, want), W.delayMin(m, want)];
    const quality = W.monScore(m) / W.score(m.id) / (W.monScore({ id: want, level: m.level, ivs: null }) / W.score(want));
    const worth = drift * quality * W.shinyScore(m.id) / W.shinyScore(want);
    return [C.SHINY_DEMAND.filter((x) => worth >= x).length, Math.max(C.MIN, C.BASE * (C.SHINY_WAIT / 1.2 / worth) ** C.K)];
  }
const CANDY_AT = 5;
const RARE_CANDY = 'rare-candy';
let candyAt = +store.get('candyAt', CANDY_AT);
const candySizes = () => Object.keys(NS.CONFIG.EXP_CANDIES).sort((a, b) => NS.Game.expCandyXp(b) - NS.Game.expCandyXp(a));
function candyLevel(m, top, n) {
    const big = NS.Game.expCandyXp(candySizes()[0]);
    let l = m.level;
    while (l < top && NS.Game.xpForNext(l, m) / big < n) l++;
    return l;
  }
function candyDrag(m, top, l) {
    return [CANDY_AT, candyAt].find((n) => candyLevel(m, top, n) === l)
      ?? NS.Game.xpForNext(Math.min(l, top - 1), m) / NS.Game.expCandyXp(candySizes()[0]) * (l < top ? 1 : 1.01);
  }
function candyPlan(m, top, at) {
    const G = NS.Game, ids = candySizes(), rare = G.itemCount(RARE_CANDY), from = Math.max(at, top - rare), use = {};
    let need = -m.xp, less = ids.reduce((s, id) => s + G.itemCount(id) * G.expCandyXp(id), 0), start = m.level, xp = m.xp;
    for (let l = m.level; l < from; l++) need += G.xpForNext(l, m);
    for (const id of ids) {
      const one = G.expCandyXp(id), have = G.itemCount(id);
      less -= have * one;   // what the smaller ones come to
      const few = Math.ceil((need - less) / one), n = Math.min(have, G.S.candyBig ? Math.max(few, Math.floor(need / one)) : few);
      if (n > 0) { use[id] = n; need -= n * one; xp += n * one; }
    }
    while (start < top && xp >= G.xpForNext(start, m)) xp -= G.xpForNext(start++, m);
    const last = start < at ? 0 : Math.min(rare, top - start);
    if (last) use[RARE_CANDY] = last;
    return { use, from, start, to: start + last };
  }
const CAST_LOOSE = 12e4;
const CAST_DRAWS = 400;
let cast = null;
const castEvery = () => { const C = NS.CONFIG; return C.ACTION_MS / Math.max(NS.Adventure.speed(), C.ACTION_MS / C.OFFLINE_STEP_MS); };
function castAt() {
    const { LegendZones: LZ, MegaRaid: MR, Raids: RD, Tower: TW } = NS, S = NS.Game.S, { zone: z, event: v, tower } = S.adv;
    const at = (x) => ({ kind: 'catch', id: null, shiny: false, star: false, run: null, ends: Infinity, shut: false, ...x });
    if (tower) {
      const run = tower.kind || 'tower', on = S[run]?.run;
      if (run === 'candy') return on ? at({ kind: 'run', run }) : null;
      return on?.week === TW.weekKey() ? at({ kind: 'run', run, ends: TW.weekEnds() }) : null;
    }
    if (v) return v.raid && !v.fete && !S.raids?.done?.[`${v.reg}|${v.date}`] ? at({ id: RD.formOf(v.id, v.reg, v.date), shiny: true, ends: castEnds('raid', v.date) }) : null;
    if (!z) {
      const met = S.adv.battle?.roam, id = met || S.adv.nodes.find((n) => n.roamer && !S.roam?.caught?.includes(n.roamer))?.roamer;
      return id ? at({ kind: met ? 'fight' : 'roam', id, shut: true }) : null;
    }
    const zone = LZ.get(z.id);
    if (!zone || z.won || z.riddle) return null;
    if (z.mch) {
      const left = raidStones(z.mch);
      return left.length ? at({ kind: 'gem', id: z.foe ?? zone.boss, shiny: left[0] }) : null;
    }
    const star = z.chroma >= 1, id = z.foe ?? z.id;
    if (z.elite && !star && !z.mcap) return null;
    // A Legendary Mega Raid is played up to the end of its day whenever one comes in (since v0.6.311), which the port looks
    // at; shut once another week is on, or when the week's boss is known to be another
    if (zone.mega) return at({ id, shiny: star, star, shut: MR.weekKey() !== MR.weekKey(S.lastTick) || (!!MR.week() && !MR.isBoss(z.id)) });
    return at({ id, shiny: star, star, ends: castEnds(z.elite ? 'elite' : zone.wb ? 'wbz' : 'zone', null, z.id, id) });
  }
function castEnds(kind, date, id, foe) {
    const { LegendZones: LZ, MegaRaid: MR, Raids: RD, Tower: TW, WorldBoss: WB } = NS, wb = kind === 'wbz' ? WB.state() : null, forms = kind === 'zone' && LZ.get(id)?.forms;
    if (kind === 'raid') return date === RD.dateKey() ? RD.nextDay() : Infinity;
    if (forms) return foe === forms[0] ? Infinity : TW.weekEnds();
    return kind === 'mraid' ? MR.weekEnds() : wb?.phase === 'capture' ? wb.captureEnd : Infinity;
  }
const castOne = (end) => ({ skies: [{ p: 1, end, steps: 0 }], here: null, held: 0 });
function castSkies(S) {
    const G = NS.Game, now = G.time(), { GROUPS = [], WEATHER: brings } = NS.CONFIG.ROAMING || {}, ids = GROUPS.flatMap((g) => g.ids);
    const n = S.adv.nodes[0], ch = n.ch ?? S.adv.chapter, { at: was = {}, caught = [] } = S.roam || {}, skies = new Map();
    // The weather the one that is there brings with them so placed; at is brought up to now, as the game does
    const sky = (at, gone) => G.sandbox({ ...S, roam: { at, caught: gone } }, () => { const w = brings[NS.Roaming.here(ch)?.id]; return w && NS.WEATHER.current(n) === w ? w : ''; });
    const free = n.weather === undefined ? ids.filter((id) => !caught.includes(id) && sky({ [id]: { ch, until: Infinity } }, ids.filter((x) => x !== id))) : [];
    if (!free.length) return castOne(null);
    const stay = (at, until) => Object.fromEntries(Object.entries(at).map(([id, x]) => [id, { ...x, until }]));
    const add = (at, p) => {
      const w = sky(at, caught), x = skies.get(w) || { w, p: 0, roam: { at: stay(at, Infinity), caught } };
      x.p += p;
      skies.set(w, x);
      return x;
    };
    const there = free.find((id) => was[id]?.ch === ch && was[id].until > now), held = there ? was[there].until : Math.min(...free.map((id) => was[id]?.until ?? 0));
    const here = held > now ? add({ ...was }, 0) : null;
    for (let i = 0; i < CAST_DRAWS; i++) add(stay(was, 0), 1 / CAST_DRAWS);
    return { skies: [...skies.values()].sort((a, b) => b.p - a.p), here, held };
  }
async function castPlay(c, steps) {cast=c;
    const G = NS.Game, text = JSON.stringify(G.S);
    try {
      const out = castSkies(G.S);
      for (const x of out.skies) {
        const save = JSON.parse(text), dice = G.awayDice(c.last), rest = () => { if (c.run) btFloorRest(c.run, save); };
        if (x.roam) save.roam = x.roam;
        // The Tower's week record put out of reach, as in btFloorRun: a floor past it is told to the news feed
        if (c.run === 'tower') save.tower.best = { week: save.tower.run.week, floor: Number.MAX_SAFE_INTEGER, ms: 0 };
        for (let run = null, done = false; !done;) {
          G.sandbox(save, () => {
            G.setDice(dice);
            try { rest(); run ||= btEngine().away(save.adv, c.from, c.every, steps, c.late ? CAST_LOOSE : 0); done = run.run(Date.now() + (typeof document === 'undefined' || document.hidden ? 200 : 16)); }
            finally { G.setDice(null); G.setClock(null); rest(); }
          });
          if (done) Object.assign(x, run.out);
          else await new Promise((resolve) => setTimeout(resolve, 0));
          if (cast !== c) return;
        }
      }
      c.out = out;
    } catch (err) { fault('title', err); c.out = castOne('failed'); }
    if (cast === c) decorateTitle();
  }
let ugAheadMemo = { stamp: '', map: new Map() };
function ugAheadGeodes(n, start, to) {
    const E = btEngine();
    if (!E?.ugLoot) return null;
    const U = NS.Game.S.under || {}, stamp = [Math.floor(Date.now() / 60000), ADV()?.unlocked, (U.slots || []).length, Object.keys(U.plates || {}).length, ugMegaOpen()].join('|');
    if (ugAheadMemo.stamp !== stamp) ugAheadMemo = { stamp, map: new Map() };
    const key = `${n}|${start}|${to}`;
    if (!ugAheadMemo.map.has(key)) {
      let out = null;
      try {
        const loot = E.ugLoot(to, NS.Underground.themeOf(UGC().THEMES[0].key), start, n), g = [0, 0, 0, 0, 0], at = { 3: [], 4: [] };
        loot.forEach((list, i) => { for (const x of list) if (x.k === 'geode' && g[x.t] != null) { g[x.t]++; at[x.t]?.push(i + 1); } });
        out = { g, at };
      } catch {}
      ugAheadMemo.map.set(key, out);
    }
    return ugAheadMemo.map.get(key);
  }
return {shinyForecast,runInfo,itemRun,replayAt,leagueRooms,numberedAhead,btSearchOf,btSize,slotForecast,slotBet,regionOfCh,leaguesOpen,candyPlan,candyLevel,candyDrag,queuePlan,shinyRecs,landNext,btFindTeam,btGymList,btPool,btOwn,btSearch,castEvery,btRaidSearch,btTrialRun,btSeq,shinyList,shinyOptions,shinyLater,shinyDexes,shinyRows,shinyDexPlan,landPlan,landAct,shinyStep,towerEggs,eggView,btRerollTo,btRaidDays,btRaidTrial,btFights,btBanTry,btCorePlay,btPlayer,btEngine,btGymPlan,btBlocSearch,btTowerBans,tryMon,tryBill,castAt,castPlay,ugState,ugBays,ugSends,ugOdds,ugGeodeNext,ugAheadGeodes,ugDayPlan,ugTeamOf,ugPlay,ugRun,ugStarts,ugSeedNext,ugPool,ugFloors,ugLoot,fossilShiny,pachiForecast,pushForecast,pushFate,pushLanes,pushSteer,pushPath,pushPrizeOf,slotBest,worldEnds,takeChance,thoughtAt,previewChapters,worksHere,dropWins,spotWaiting};
};
