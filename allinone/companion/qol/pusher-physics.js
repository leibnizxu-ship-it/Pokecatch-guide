/* Adapted from PokeCatch Tools v6.16.10 · https://github.com/SeaL773/pokecatch-tools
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
(() => {
  'use strict';
  window.__pccPhysics21=getNS=>{
    let NS, manualUntil=0;
    const store={get:(k,d)=>d}, pushHopeless=()=>null, pushOtherInput=()=>{manualUntil=Date.now()+2500};
let pushGoals = [...new Set([].concat(store.get('pushGoal', null) ?? []).filter((k) => typeof k === 'string' && k))];
const PUSH_MEGA = { gem: 'alakazite', every: 3300 };
const PUSH_QTY = [1, 5, 10, 50, 100];
const pushCP = () => { const CP = window.CoinPusher; return CP && ['create', 'path', 'rng', 'step'].every((k) => typeof CP[k] === 'function') ? CP : null; };
const pushEl = (sel) => document.getElementById('screen-casino')?.querySelector(sel) ?? null;
function pushTable() {
    try {
      if (NS.App?.current !== 'casino' || document.getElementById('screen-casino')?.dataset.tab !== 'push' || document.getElementById('cs-root')?.hidden !== false) return null;
      const tb = NS.Screens?.casino?.pushT?.();
      return tb && tb.P && Array.isArray(tb.coins) && Array.isArray(tb.air) && Number.isFinite(tb.t) ? tb : null;
    } catch { return null; }
  }
const pushPeriod = (qty) => (qty >= 100 ? 1.6 : 3.2);
function pushGameQty() { const m = /×\s*(\d+)/.exec(pushEl('.cs-uqty')?.textContent || ''); return m ? +m[1] : 10; }
let pushClock = null;
let pushBase = null;
let pushRng = null;
let pushRaf = 0, watchUntil = 0;
function pushSync(tb) {
    if (!tb) {
      pushClock = null; pushRng = null; pushTap = null; pushOther = null; pushLands = null;
      try { const s = NS.Game.S.casino?.push?.tb; pushBase = { had: !!s, t: +s?.t || 0, gg: +s?.gg || 0 }; } catch { pushBase = null; }
      return;
    }
    // A table made before this page's script saw the save has an unknown phase and draws. The launcher starts half a
    // step past the save's time, give or take a step or so, till a landing tells.
    if (pushClock?.tb !== tb) {
      const rate = 1 / pushPeriod(pushGameQty());
      pushClock = pushBase == null ? { tb, lost: true } : { tb, at: pushBase.t + tb.P.DT / 2, acc: 0, rate, rate0: rate };
    }
    if (pushRng?.tb !== tb) pushRngStart(tb);
  }
const pushPhase = (c, t) => (((c.acc + (t - c.at) * c.rate) % 1) + 1) % 1;
const pushAimAt = (P, u) => { const e = P.R + 2; return e + (P.W - 2 * e) * (u < 0.5 ? u * 2 : 2 - u * 2); };
function pushClick(e) {
    try {
      if (e.target?.closest?.('#screen-casino .cs-ulaunch, #screen-casino .cs-uauto')) pushOtherInput();
      if (!e.target?.closest?.('#screen-casino .cs-uqty')) return;
      const tb = pushTable();
      if (!tb || (pushClock?.tb !== tb && !watching())) return;
      pushSync(tb);
      const c = pushClock;
      if (!c || c.lost) return;
      const next = PUSH_QTY[(PUSH_QTY.indexOf(pushGameQty()) + 1) % PUSH_QTY.length];
      c.acc += (c.tb.t - c.at) * c.rate; c.at = c.tb.t; c.rate = 1 / pushPeriod(next);
    } catch {}
  }
const pushDraw = (s, i) => { while (s.buf.length <= i) s.buf.push(s.gen()); return s.buf[i]; };
function pushPath(P, x0, d, gauge, need) {
    let n = 0;
    const tb = { P, gauge, need, rand: () => d(n++) };
    const p = pushCP().path(tb, x0);
    return { x: p.x, y: p.y, rain: p.rain ? Math.max(0, Math.round(+p.rain.n) || 0) : 0, n, gauge: tb.gauge };
  }
const pushLandAt = (P, x0) => pushPath(P, x0, (i) => pushDraw(pushRng, i), pushRng.gauge, pushRng.need).x;
const pushExact = (tb) => !!(pushRng && pushRng.ok && pushRng.tb === tb);
const PUSH_HISTORY = 2048;
const PUSH_FLIGHT = 760;
function pushAt(s, k) {
    const tape = s.tape, i = k - tape.start;
    while (tape.draws.length <= i) tape.draws.push(tape.gen());
    return tape.draws[i];
  }
function pushSeek(s, k) {
    if (k > s.k) pushDraw(s, k - s.k - 1);
    const used = s.buf.splice(0, k - s.k);
    s.ahead = Math.max(s.ahead, k); s.k = k;
    const trim = k - PUSH_HISTORY - s.tape.start;
    if (trim >= 256) { pushAt(s, k - 1); s.tape.draws.splice(0, trim); s.tape.start += trim; }
    return used;
  }
function pushLose(s) {
    s.ok = false; s.witness = null; s.checks.length = 0;
    s.recover = !!(s.gen && pushClock?.tb === s.tb && !pushClock.lost);
  }
function pushGap(s, frame) {
    pushLose(s); s.log.length = 0; s.pend.length = 0; s.ignoreUntil = frame + PUSH_FLIGHT;
  }
function pushRngStart(tb) {
    const seen = new WeakSet(tb.coins);
    for (const o of tb.air) seen.add(o);
    const s = pushRng = { tb, ok: false, recover: false, gauge: tb.gauge, need: tb.need, t: tb.t, pend: [], seen,
      checks: [], log: [], shower: 0, rains: 0, rainGuardUntil: -Infinity, drops: 0, lastDrop: -Infinity, lastSky: tb.t,
      mc: NS.Game.S.casino?.push?.mc || 0, fixed: false, miss: 0, fits: 0, prev: pushRiders(tb) };
    const CP = pushCP(), base = pushBase;
    if (!CP || !base || !Number.isFinite(tb.seed)) return;
    const next = CP.create(base.had ? { FILL: 0 } : {}, tb.seed).rand(), gen = CP.rng(tb.seed), past = [];
    for (let k = 0; k < 4096; k++) {
      const v = gen();
      if (v !== next) { past.push(v); continue; }
      past.push(next);
      Object.assign(s, { tape: { gen, draws: past, start: 0 }, gen: () => pushAt(s, s.ahead++), ahead: k + 1,
        buf: [next], k, ok: (base.had ? base.gg : 0) === tb.gauge });
      if (!s.ok) pushLose(s);
      return;
    }
  }
const pushRiders = (tb) => ({ t: tb.t, yp: tb.yp, wall: tb.wallUntil, air: tb.air.map((o) => ({ ...o })) });
function pushFollow(tb, stamp) {
    const s = pushRng, P = tb.P, frame = Number.isFinite(stamp) ? stamp : tb.t * 1000;
    if (pushClock?.lost && (s.ok || s.recover)) pushLose(s);
    if (s.frame === undefined && !s.ok) s.ignoreUntil = frame + PUSH_FLIGHT;
    // An observed drop which was already due on the previous game frame cannot own a new
    // coordinate now. It may have left the field before we saw it. Check both possible RAF orders.
    const age = (d, late) => Number.isFinite(stamp) ? (late ? s.frame - d.before : frame - d.at) : (tb.t - d.t) * 1000;
    const wasDue = (d) => Number.isFinite(stamp) ? s.frame - d.at >= PUSH_FLIGHT && s.olderFrame - d.before >= PUSH_FLIGHT : (s.t - d.t) * 1000 >= PUSH_FLIGHT;
    while (s.pend.length && wasDue(s.pend[0])) s.pend.shift();
    if (tb.gauge !== s.gauge) {
      const d = { t: s.t, at: frame, before: s.frame, k: s.k, gauge: s.gauge, need: s.need,
        rains: s.rains, id: ++s.drops, u: pushClock && !pushClock.lost ? pushPhase(pushClock, s.t) : NaN };
      pushSawTap(tb, s.t);
      s.lastDrop = s.t;
      const mc = NS.Game.S.casino?.push?.mc || 0;
      if (tb.gauge < s.gauge || (s.mc && !mc)) s.lastSky = s.t;
      s.mc = mc;
      if (!s.gen && tb.gauge !== s.gauge + 1 && !(tb.gauge === 0 && s.gauge + 1 >= (s.need || P.SKY.every))) {
        pushGap(s, frame);
      } else if (s.gen) {
        const r = pushPath(P, P.W / 2, (i) => pushDraw(s, i), s.gauge, s.need);
        d.draws = pushSeek(s, s.k + r.n);
        if (r.gauge !== tb.gauge) {
          // Missed launches: neither their clock phases nor the ownership of their medals are known.
          pushGap(s, frame);
        } else {
          s.pend.push(d); s.log.push(d); if (s.log.length > 80) s.log.shift();
          if (s.ok) s.shower += r.rain;
        }
      } else s.pend.push(d);
      s.gauge = tb.gauge;
    }
    s.need = tb.need;
    const air = [], field = [];
    let newRider = false;
    for (const o of tb.air) if (!s.seen.has(o)) {
      s.seen.add(o);
      if (o.k === 'c') air.push(o); else newRider = true;
    }
    for (const o of tb.coins) if (!s.seen.has(o)) {
      s.seen.add(o);
      if (o.k === 'c') field.push(o);
    }
    // A medal pushed off the plate on its first frame is in the coins already. Rain goes straight into the coins
    // before the step moves riders there; riders keep their identity. The page's frame order can put this watcher on
    // either side of the game's: when the two possible game times disagree on what is due during a shower, no medal
    // is credited.
    let direct = 0, ambiguous = false;
    if (field.length && s.pend.length) {
      const due = (late) => {
        let n = 0;
        for (const d of s.pend) {
          if (!(age(d, late) + 1e-6 >= PUSH_FLIGHT)) break;
          n++;
        }
        return Math.min(field.length, Math.max(0, n - air.length));
      };
      const a = due(false), b = due(true);
      // Rain is added first, so the last direct new coin is the (single) due medal.
      if (a !== b && (!s.ok || s.shower || tb.t <= s.rainGuardUntil)) ambiguous = true;
      else direct = Math.max(a, b);
    }
    if (ambiguous || s.pend.length > 64) {
      pushGap(s, frame);
    } else {
      const n = air.length + direct;
      for (let i = 0; i < n; i++) {
        const d = s.pend[0];
        if (!d || frame <= s.ignoreUntil) break;
        if (!(age(d, false) + 1e-6 >= PUSH_FLIGHT || age(d, true) + 1e-6 >= PUSH_FLIGHT)) break;
        s.pend.shift();
        // Several arrivals in one frame don't identify the source of each observed coordinate.
        if (n !== 1) { s.witness = null; continue; }
        const o = air[0] || field[field.length - 1];
        // Field physics includes the whole pile. Its position is observable, but the riders-only
        // replay can't verify it. A simultaneous new sky rider also changes the collision order.
        if (air.length && !newRider && Number.isFinite(d.u)) pushCheck(d, o, tb);
        else s.witness = null;
      }
      const rain = field.length - direct;
      if (rain && s.gen) {
        s.rains += rain; s.shower = Math.max(0, s.shower - rain);
        pushSeek(s, s.k + 2 * rain);
      }
    }
    s.prev = pushRiders(tb); s.t = tb.t; s.olderFrame = s.frame; s.frame = frame;
    if (s.recover && s.checks.length) pushRecover(s);
  }
function pushFits(s, obs, k, dv) {
    const { d, prev, n, x } = obs, P = s.tb.P;
    const u = ((d.u + dv) % 1 + 1) % 1;
    const p = pushPath(P, pushAimAt(P, u), s.ok && d.draws ? (i) => d.draws[i] : (i) => pushAt(s, k + i), d.gauge, d.need);
    if (n && (prev.air.length || s.ok)) {
      const cp = pushCP(), ride = obs.ride ||= cp.create({ FILL: 0 }, 1);
      const m = { x: p.x, y: p.y, k: 'c', r: P.R };
      Object.assign(ride, { P, t: prev.t, yp: prev.yp, wallUntil: prev.wall, air: [...prev.air.map((o) => ({ ...o })), m] });
      ride.coins.length = 0; ride.out.length = 0;
      for (let i = 0; i < n; i++) cp.step(ride);
      if (!ride.air.includes(m)) return null;
      p.x = m.x;
    }
    return Math.abs(p.x - x) < 1e-6 ? p : null;
  }
function pushFixPhase(s, dv) {
    pushClock.acc += dv; s.fixed = true;
    for (const d of s.pend) d.u += dv;
  }
const pushPhases = (s) => s.fixed ? [0] : [-1, 0, 1, 2, 3, 4].map((j) => (0.5 - j) * s.tb.P.DT * pushClock.rate0);
function pushCheck(d, o, tb) {
    const s = pushRng, n = Math.round((tb.t - s.prev.t) / tb.P.DT);
    if ((!s.ok && !s.recover) || n < 0 || n > 8 || !Number.isFinite(o.x)) return;
    const obs = { d, x: o.x, prev: s.prev, n };
    if (s.recover) {
      if (s.checks.length >= 12) { s.checks.length = 0; s.witness = null; }
      s.checks.push(obs);
      return;
    }
    const ok = pushPhases(s).filter((dv) => pushFits(s, obs, d.k, dv));
    if (!ok.length) { if (++s.miss >= 3) pushLose(s); return; }
    s.miss = 0;
    if (ok.length === 1) { pushFixPhase(s, ok[0]); s.fits++; }
  }
function pushRelock(s, d, k, dv) {
    const drops = s.log.filter((p) => p.id >= d.id);
    if (drops[0] !== d || drops.length !== s.drops - d.id + 1 || k < s.tape.start) return false;
    let rains = d.rains, shower = 0;
    for (const p of drops) {
      k += 2 * (p.rains - rains); shower = Math.max(0, shower - (p.rains - rains));
      p.k = k; p.draws = null; rains = p.rains;
      const r = pushPath(s.tb.P, s.tb.P.W / 2, (i) => pushAt(s, k + i), p.gauge, p.need);
      k += r.n; shower += r.rain;
    }
    s.buf.length = 0; s.ahead = s.k = k + 2 * (s.rains - rains);
    s.shower = Math.max(0, shower - (s.rains - rains)); s.rainGuardUntil = s.tb.t + 3.6;
    s.ok = true; s.recover = false; s.miss = 0; s.fits += 2;
    s.checks.length = 0; s.witness = null; pushFixPhase(s, dv);
    pushLands = null;
    return true;
  }
function pushRecover(s) {
    const now = () => globalThis.performance?.now() ?? Date.now(), until = now() + 3;
    for (let work = 0; s.checks.length && work < 64 && now() <= until; work++) {
      const o = s.checks[0], d = o.d;
      if (!o.hits) {
        const w = s.witness;
        o.proofs = w?.d.id === d.id - 1 ? w.hits : null;
        o.rainGap = w ? 2 * (d.rains - w.d.rains) : 0;
        o.hits = []; o.phases = pushPhases(s); o.j = 0;
        o.start = Math.max(s.tape.start, d.k - 50); o.end = d.k + 300;
      }
      let k, dv;
      if (o.proofs && o.j < o.proofs.length) {
        const p = o.proofs[o.j++]; k = p.next + o.rainGap; dv = p.dv;
      } else if (!o.proofs && o.start + Math.floor(o.j / o.phases.length) <= o.end) {
        k = o.start + Math.floor(o.j / o.phases.length); dv = o.phases[o.j++ % o.phases.length];
      } else {
        if (o.proofs && o.hits.length === 1 && pushRelock(s, d, o.hits[0].k, o.hits[0].dv)) return;
        if (o.proofs && !o.hits.length) { o.proofs = null; o.j = 0; continue; }
        s.witness = o.hits.length ? { d, hits: o.hits } : null;
        s.checks.shift(); continue;
      }
      if (k < s.tape.start) continue;
      const p = pushFits(s, o, k, dv);
      if (p) o.hits.push({ k, dv, next: k + p.n });
    }
  }
function pushWatch(stamp) {
    pushRaf = 0;
    const tb = watching() && pushTable();
    if (!tb) return;
    try {
      pushSync(tb);
      if (pushRng) pushFollow(tb, stamp);
    } catch {
      const s = pushRng;
      if (s) {
        pushGap(s, Number.isFinite(stamp) ? stamp : s.tb.t * 1000);
        s.t = s.tb.t; s.gauge = s.tb.gauge; s.need = s.tb.need;
      }
    }
    pushRaf = requestAnimationFrame(pushWatch);
  }
function watching() { return !document.hidden && Date.now() < watchUntil; }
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
let pushLands = null;
let pushTap = null;
let pushOther = null;
function pushSawTap(tb, t) {
    if (pushTap?.tb === tb && pushTap.t === t) pushTap.observed = true;
  }
const PUSH_EVO = ['kings-rock', 'metal-coat', 'dragon-scale', 'prism-scale', 'deep-sea-tooth', 'deep-sea-scale'];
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
function pushFate(P, o) {
    if (!(o.y >= pushFenceY(P)) || !Array.isArray(P.BINS)) return null;
    let at = 0, bin = P.BINS.length - 1;
    for (let i = 0; i < P.BINS.length; i++) if (o.x < (at += P.BINS[i].w)) { bin = i; break; }
    return P.BINS[bin].k === 'lost' ? 'lose' : 'win';
  }
    function tick(){
      NS=getNS();
      if(!NS)return;
      // 进推币页之前记录存档基线。普通探测和其他游戏城页签不启动逐帧跟踪。
      if(!pushTable()&&(pushClock||!pushBase))pushSync(null);
    }
    document.addEventListener('click',pushClick,true);
    document.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.target.closest?.('#screen-casino'))pushOtherInput()},true);
    // MAIN runs before the isolated userscript shim.
    const mobile=window.matchMedia?.('(pointer: coarse)')?.matches ||
      (window.navigator?.maxTouchPoints>0 && window.innerWidth<=820) ||
      /Android|Mobile|iPhone|iPad|iPod/i.test(window.navigator?.userAgent);
    let timer,screen,observer;
    function visibility(){
      clearTimeout(timer);
      if(document.hidden)return;
      try{tick()}catch{}
      if(mobile && !screen?.isConnected){
        observer?.disconnect();
        screen=document.getElementById('screen-casino');
        if(screen && typeof MutationObserver==='function'){
          observer=new MutationObserver(visibility);
          observer.observe(screen,{attributes:true,attributeFilter:['class','hidden','data-tab']});
        }
      }
      const casino=NS?.App?.current==='casino'||(screen?.classList.contains('active')&&!screen.hidden);
      timer=setTimeout(visibility,!mobile?750:casino?1500:5000);
    }
    if(mobile && document.readyState==='loading')document.addEventListener('DOMContentLoaded',visibility,{once:true});
    if(mobile)document.addEventListener('click',e=>{
      if(!screen?.isConnected && e.target?.closest?.('#tabs [data-screen="casino"]'))queueMicrotask(visibility);
    },true);
    document.addEventListener('visibilitychange',visibility);
    visibility();
    return ()=>{
      try{
        NS=getNS();
        const tb=pushTable();if(!tb||document.hidden)return null;
        // 仅自动投币轮询或显式预览续期，离开推币页下一帧即停。
        watchUntil=Date.now()+2500;
        if(!pushRaf)pushRaf=requestAnimationFrame(pushWatch);
        pushSync(tb);
        const items=tb.coins.concat(tb.air).filter(x=>x.k==='it').map(x=>({id:x.item,state:pushFate(tb.P,x)}));
        if(!pushClock||pushClock.lost||!pushExact(tb))return {locked:false,items};
        const aim=pushAimAt(tb.P,pushPhase(pushClock,tb.t)),landing=pushLandAt(tb.P,aim),goal=pushSteer(tb);
        const coins=NS.Game.itemCount('coin')-tb.P.COIN;
        return {locked:true,items,gauge:tb.gauge,landing,target:goal.x,coins,go:!!goal.o&&Date.now()>manualUntil&&
          pushEl('.cs-uauto')?.getAttribute('aria-pressed')!=='true'&&Math.abs(landing-goal.x)<8};
      }catch{return null}
    };
  };
  dispatchEvent(new Event('pcc:physics-ready'));
  delete window.__pccPhysics21;
})();
