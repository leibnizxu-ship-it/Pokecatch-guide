/* Poke'Catch Unified MV3 — Trainer Trade Screen In-Page Embed (#screen-trade)
 * Features:
 *  - Open Shadow DOM host #pcg-embed-trade (data-pcg-own="1", data-pcg-embed="trade") mounted
 *    strictly OUTSIDE the morphed inner container (#trade-root / #ot-root), as a direct child of
 *    #screen-trade immediately BEFORE #trade-root / #ot-root — 100% immune to ma() / a.UI.morph
 *    wiping innerHTML and zero-flicker.
 *  - Cross-reload generation takeover (document.documentElement.dataset.pcgTradeGen) + dead
 *    extension context self-teardown (!chrome.runtime?.id) + document-wide #pcg-embed-trade dedup.
 *  - Default collapsed (默认收起) when no saved user expand preference exists, with a crisp 1-line
 *    summary header (world mood + offer count + [展开]).
 *  - Exact v0.6.292+ deterministic World Trade math ported from companion/viewer/assets/core.js:
 *      fnv1a32, mulberry32, worldMoodLevel, worldTradeMood, worldTradeSpeed, tradeTickRoll,
 *      resolveWorldTrade, tradeStatusInfo.
 *  - Header Mood Bar: current market mood (×0.3 低迷 / ×1.0 正常 / ×2.0 活跃 / ×3.0 狂热) + speed
 *    + next 6 hours mood mini-pills highlighting ×2.0 / ×3.0 golden hours (shown when expanded).
 *  - Outgoing Trade Schedule Cards ([save.tradeOut, ...(save.worldOuts || [])].filter(Boolean)):
 *      sprite-to-sprite (PCC.ui.sprite), deterministic verdict badge, 1s ticking countdown +
 *      预计 HH:MM + progress bar, and dex/owned badge (★ 图鉴缺失 vs 已拥有 ×N).
 *  - Click linkages (read-only, modal-guarded):
 *      - Card body -> switch trade root tab, scroll & pulse-highlight matching .ot-link.
 *      - Wanted sprite / 搜市场同类 -> switch normal/shiny tab, fill #ot-q + input event.
 *      - 查已有个体 -> switch #tabs [data-screen="team"], fill #pc-search + input event.
 *  - Dark-first + :root[data-theme="light"], pauses 1s timer when hidden/sleeping/inactive,
 *    cleanly unmounts when PCG_QOL.getPref('pageEmbeds') === false.
 */
/* global chrome */

(function (root) {
  "use strict";

  try {
    if (typeof root.__PCG_EMBED_TRADE_TEARDOWN__ === "function") {
      root.__PCG_EMBED_TRADE_TEARDOWN__();
    }
  } catch {}

  const QOL = root.PCG_QOL;
  if (!QOL) {
    return;
  }

  const HOST_ID = "pcg-embed-trade";
  const EMBED_ATTR = "data-pcg-embed";
  const EMBED_VAL = "trade";
  const GEN_DATA_KEY = "pcgTradeGen";
  const GEN_ATTR = "data-pcg-trade-gen";
  const PULSE_STYLE_ID = "pcg-embed-trade-pulse-style";
  const FOLD_STORAGE_KEY = "pcg_trade_embed_fold";

  const MY_GEN = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  const hadChromeRuntime = (() => {
    try {
      return typeof chrome !== "undefined" && Boolean(chrome && chrome.runtime && chrome.runtime.id);
    } catch {
      return false;
    }
  })();

  function isExtensionContextAlive() {
    try {
      if (typeof chrome !== "undefined" && chrome !== null) {
        if (chrome.runtime) {
          return Boolean(chrome.runtime.id);
        }
        if (hadChromeRuntime || "runtime" in chrome) {
          return false;
        }
      } else if (hadChromeRuntime) {
        return false;
      }
    } catch {
      return false;
    }
    return true;
  }

  if (!isExtensionContextAlive()) {
    return;
  }

  function claimGeneration() {
    const docEl = root.document?.documentElement;
    if (!docEl) return;
    if (docEl.dataset) {
      try {
        docEl.dataset[GEN_DATA_KEY] = MY_GEN;
      } catch {}
    }
    if (typeof docEl.setAttribute === "function") {
      try {
        if (docEl.getAttribute?.(GEN_ATTR) !== MY_GEN) {
          docEl.setAttribute(GEN_ATTR, MY_GEN);
        }
      } catch {}
    }
  }

  function isGenerationCurrent() {
    const docEl = root.document?.documentElement;
    if (!docEl) return true;
    const dsVal = docEl.dataset ? docEl.dataset[GEN_DATA_KEY] : undefined;
    const attrVal = typeof docEl.getAttribute === "function" ? docEl.getAttribute(GEN_ATTR) : undefined;
    if (dsVal !== undefined && String(dsVal) !== MY_GEN) return false;
    if (attrVal !== undefined && attrVal !== null && String(attrVal) !== MY_GEN) return false;
    if (dsVal === undefined && (attrVal === undefined || attrVal === null)) return false;
    return true;
  }

  // Stamp generation synchronously so any superseded instance tears down immediately
  claimGeneration();

  const FONT_STACK =
    QOL.UI_FONT_FAMILY ||
    '"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';

  // ---------------------------------------------------------------------------
  // 1. Exact World-Trade Deterministic Math (companion/viewer/assets/core.js)
  // ---------------------------------------------------------------------------
  const WT_SHINY_MOOD = [
    [0.15, 0.3, 0.6],
    [0.6, 1, 1],
    [0.2, 2, 1.6],
    [0.05, 3, 2.5]
  ];
  const WT_SHINY_GOLDEN = ["2026-12-19T15"];

  const MOOD_LEVEL_META = [
    { level: 0, mult: 0.3, speed: 0.6, multText: "×0.3", speedText: "×0.6", label: "低迷", tone: "low" },
    { level: 1, mult: 1.0, speed: 1.0, multText: "×1.0", speedText: "×1.0", label: "正常", tone: "norm" },
    { level: 2, mult: 2.0, speed: 1.6, multText: "×2.0", speedText: "×1.6", label: "活跃", tone: "hot" },
    { level: 3, mult: 3.0, speed: 2.5, multText: "×3.0", speedText: "×2.5", label: "狂热", tone: "gold" }
  ];

  function fnv1a32(str) {
    let h = 2166136261;
    for (const ch of String(str)) {
      h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let w = seed | 0;
    return () => {
      w = (w + 1831565813) | 0;
      let e = Math.imul(w ^ (w >>> 15), 1 | w);
      e = (e + Math.imul(e ^ (e >>> 7), 61 | e)) ^ e;
      return ((e ^ (e >>> 14)) >>> 0) / 4294967296;
    };
  }

  function worldMoodLevel(minIdx) {
    if (!WT_SHINY_MOOD.length) return -1;
    const hourIdx = Math.floor(minIdx / 60);
    const isoHour = new Date(hourIdx * 36e5).toISOString().slice(0, 13);
    if (WT_SHINY_GOLDEN.includes(isoHour)) return WT_SHINY_MOOD.length - 1;
    let r = mulberry32(fnv1a32("mood:" + hourIdx))();
    for (let i = 0; i < WT_SHINY_MOOD.length; i++) {
      if (r < WT_SHINY_MOOD[i][0]) return i;
      r -= WT_SHINY_MOOD[i][0];
    }
    return 1;
  }

  function worldTradeMood(ms) {
    const t = ms == null ? Date.now() : ms;
    const j = worldMoodLevel(Math.floor(t / 6e4));
    return j < 0 ? 1 : WT_SHINY_MOOD[j][1];
  }

  function worldTradeSpeed(ms) {
    const t = ms == null ? Date.now() : ms;
    const j = worldMoodLevel(Math.floor(t / 6e4));
    return j < 0 ? 1 : WT_SHINY_MOOD[j][2] || 1;
  }

  function tradeTickRoll(str) {
    let n = 2166136261;
    for (const g of String(str)) {
      n = Math.imul(n ^ g.charCodeAt(0), 16777619);
    }
    n ^= n >>> 15;
    n = Math.imul(n, 2246822507);
    n ^= n >>> 13;
    return (n >>> 0) / 4294967296;
  }

  // SeaL773 · MIT · forecast on copies only. Prices use the Paris settlement day.
const WT_SHINY_MYST = {FIRST:[2,8],EVERY:[7.5,15,10],P:[.02,.108],BANDS:[[.8,1.25],[.5,1],[0,.8]]};
function mystTick(o,s,now) {
  s = s || {};
  const mat=globalThis.POKECATCH_MODEL?.market;
  if(!mat || !o.mon || !o.at || o.no!=null || o.ready || !(o.expires>o.at))return;
  const base=id=>globalThis.POKECATCH_MODEL.baseOf[id]||id;
  const have=new Set(), src=o.mon, pivot=base(src.id), cfg=WT_SHINY_MYST;
  if(!mat[pivot])return;
  for(const m of [...(s.mons||[]),...(s.pension?.mons||[]).map(x=>x.mon),...(s.under?.slots||[]).flatMap(x=>x.mons||[]),src]){
    if(!m?.shiny)continue;
    const id=base(m.id);
    for(let p=id;p;p=mat[p]?.[3])have.add(p);
    for(let p=id;mat[p]?.[4]?.length===1;){p=mat[p][4][0];have.add(p)}
  }
  const pool=Object.keys(mat).map(Number).filter(i=>mat[i][5]&&i!==src.id&&mat[i][2]===mat[pivot][2]);
  const missing=pool.filter(i=>!have.has(i)), ids=missing.length?missing:pool;
  const last=1+2*Math.pow(.5,Math.max(0,Math.floor((now-Date.UTC(2026,11,7))/864e5))/18);
  const score=i=>mat[i][0]*(mat[i][1]?last:1);
  const iv=Object.values(src.ivs||{}), my=score(pivot)*(.9+.2*(iv.length?iv.reduce((s,x)=>s+x,0)/(31*iv.length):.5));
  function rand(seed){
    let n=2166136261;
    for(const c of String(seed))n=Math.imul(n^c.charCodeAt(0),16777619);
    return ()=>{n=n+1831565813|0;let v=Math.imul(n^n>>>15,1|n);v=v+Math.imul(v^v>>>7,61|v)^v;return ((v^v>>>14)>>>0)/4294967296};
  }
  function pick(at,b,k,force){
    const [min,max]=cfg.BANDS[b], valid=ids.filter(i=>score(i)/my>=min&&score(i)/my<=max);
    if(!valid.length&&force&&ids.length)valid.push(ids.slice().sort((i,j)=>score(i)-score(j))[0]);
    if(!valid.length)return false;
    Object.assign(o,{ready:Math.round(at),anyId:valid[Math.floor(rand(o.id+":"+k)()*valid.length)],no:false,mb:b});
    return true;
  }
  const end=o.expires-300000, band=at=>Math.min(2,Math.floor((at-o.at)*3/(o.expires-o.at)));
  for(let i=o.mk||0,at=o.mt||o.at;i<1000;i++){
    const r=rand(o.id+":"+i),draw=r();
    at+=(i?cfg.EVERY[band(at)]:cfg.FIRST[0]+6*r())*60000/(worldTradeSpeed(at)||1);
    if(at>end){if(!(o.sure&&pick(end,2,"end",true)))o.no=true;break}
    if(draw<cfg.P[0]+cfg.P[1]*(o.pop||0)&&pick(at,band(at),i+":pick"))break;
  }
}
function resolveWorldTrade(offer,s={},now=Date.now()){
  s = s || {};
  const one=o=>{const x={...o};if(x.myst)mystTick(x,s,now);return {...tradeBase(x),anyId:x.anyId}};
  if(!offer)return {no:false,ready:null};
  const r=one(offer);
  if(!offer.mon?.shiny||!r.ready||r.no||!s.worldOuts?.some(o=>o.id===offer.id))return r;
  const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Paris"});
  const day=t=>fmt.format(Math.max(now,t)), today=day(now);
  const caps=[2+["Maître Johto","Maître Sinnoh","Maître Kalos"].filter(b=>s.adv?.badges?.includes(b)).length,2,1];
  const used=s.worldReset1912&&s.worldDay?.d>=today?s.worldDay.ns:null, left=new Map();
  for(const [o,t] of s.worldOuts.filter(o=>o?.mon?.shiny).map(o=>[o,one(o)]).filter(([,t])=>t.ready&&!t.no).sort((a,b)=>a[1].ready-b[1].ready)){
    const d=day(t.ready);if(o.day&&o.day!==d)continue;
    const m=globalThis.POKECATCH_MODEL, id=m?.baseOf?.[o.mon.id]||o.mon.id;
    const tier=Math.min(2,m?.market?.[id]?.[2]??m?.tiers?.[id]??0), key=d+"."+tier;
    const n=left.get(key)??(caps[tier]-(d===today?used?.[tier]||0:0));
    if(o.id===offer.id)return {...r,cap:n<=0,no:n<=0};
    left.set(key,Math.max(0,n-1));
  }
  return r;
}

function tradeBase(offer) {
    if (!offer || typeof offer !== "object") return { ready: null, no: false };
    const t = Object.assign({}, offer);
    if (t.tx && t.at && t.no == null && !t.ready) {
      const g = t.expires - 5 * 6e4;
      for (let cur = t.at, re = 0; re < 1e3; re++) {
        cur += (((re === 0 && t.t0) || t.tx) * 6e4) / (worldTradeSpeed(cur) || 1);
        const target = t.tt ? t.at + t.tt * 6e4 : Infinity;
        if (t.sure && cur > Math.min(target, g)) {
          t.ready = Math.round(Math.min(target, g));
          t.no = false;
          break;
        }
        if (cur > g) {
          t.no = true;
          break;
        }
        const prob =
          Math.max(t.tp, (t.tf ?? t.tp) * ((t.tr ?? 0) ** re)) * (cur > target ? (t.ta ?? 1) : 1);
        if (tradeTickRoll(t.id + ":" + re) < prob) {
          t.ready = Math.round(cur);
          t.no = false;
          break;
        }
      }
    }
    if (t.ask != null && t.no == null && t.ready) {
      t.no = t.roll >= Math.min(0.95, t.ask * worldTradeMood(t.ready));
    }
    return { ready: t.ready, no: Boolean(t.no) };
  }

  function pad2(n) {
    return String(Math.floor(n)).padStart(2, "0");
  }

  function fmtCountdown(sec) {
    if (!(sec > 0)) return "—";
    const h = Math.floor(sec / 3600);
    const m = Math.floor(sec / 60) % 60;
    const s = sec % 60;
    if (h > 0) return `${h}h ${pad2(m)}m ${pad2(s)}s`;
    if (m > 0) return `${m}m ${pad2(s)}s`;
    return `${s}s`;
  }

  function fmtClockShort(ms, now) {
    if (!Number.isFinite(ms)) return "—";
    const d = new Date(ms);
    const n = new Date(now);
    const dayStart = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diffDays = Math.round((dayStart(d) - dayStart(n)) / 86400000);
    const hhmm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    if (diffDays === 0) return hhmm;
    if (diffDays === 1) return `明天 ${hhmm}`;
    if (diffDays === -1) return `昨天 ${hhmm}`;
    return `${d.getMonth() + 1}/${d.getDate()} ${hhmm}`;
  }

  function tradeStatusInfo(o, now, save) {
    const resolved = resolveWorldTrade(o,save,now);
    const refused = Boolean(resolved.no || resolved.ready === 0);
    const when = refused ? o.expires : resolved.ready;
    const left = when ? Math.ceil((when - now) / 1000) : 0;
    let state;
    let cls;
    if (Number.isFinite(o.expires) && o.expires <= now) {
      state = "已到期";
      cls = "is-exp";
    } else if(resolved.cap){state="巴黎日额度已满 · 退回";cls="is-no";} else if (o.no || (resolved.no && !o.tx)) {
      state = "拒绝";
      cls = "is-no";
    } else if (resolved.no || resolved.ready === 0) {
      state = "期限内无接受计划";
      cls = "is-no";
    } else if (!when) {
      state = "无本地日程";
      cls = "is-exp";
    } else if (left > 0) {
      state = "预计接受";
      cls = "is-ok";
    } else {
      state = "待游戏结算";
      cls = "is-wait";
    }

    const startAt = o.createdAt || o.at;
    let prog = 0;
    if (cls === "is-wait" || cls === "is-exp") {
      prog = 100;
    } else if (when && startAt && when > startAt) {
      prog = Math.max(4, Math.min(100, Math.round(((now - startAt) / (when - startAt)) * 100)));
    } else if (left > 0) {
      prog = Math.max(6, Math.min(96, Math.round((1 - Math.min(1, left / 86400)) * 100)));
    }

    const timeText = when ? (refused ? "到期 " : "预计 ") + fmtClockShort(when, now) : "—";
    const fullTimeText = when ? (refused ? "到期 " : "预计 ") + new Date(when).toLocaleString() : "";
    const cdText = left > 0 ? "剩余 " + fmtCountdown(left) : cls === "is-wait" ? "已到达结算时间" : "—";
    return { state, cls, prog, timeText, fullTimeText, cdText, left, when, refused, anyId:resolved.anyId };
  }

  // ---------------------------------------------------------------------------
  // 2. Game Data, Sprite & Owned/Dex Helpers
  // ---------------------------------------------------------------------------
  function getNowMs() {
    try {
      if (typeof root.PCC?.now === "function") return root.PCC.now();
    } catch (err) {
      // Fallback
    }
    return Date.now();
  }

  function resolveMonName(speciesId) {
    const id = Number(speciesId);
    if (!Number.isFinite(id) || id <= 0) return "未知宝可梦";
    try {
      if (typeof root.PCC?.dex?.name === "function") {
        const n = root.PCC.dex.name(id);
        if (n && !/^#\d+$/.test(n)) return n;
      }
    } catch (err) {
      // Ignore
    }
    try {
      const sp = root.PCC?.data?.species?.[id] ?? root.PCC_DATA?.species?.[id];
      if (Array.isArray(sp) && sp[0]) return sp[0];
      if (sp && sp.name) return sp.name;
    } catch (err) {
      // Ignore
    }
    return "#" + String(Math.floor(id)).padStart(3, "0");
  }

  function getSpriteUrl(speciesId, shiny) {
    const id = Number(speciesId);
    if (!Number.isFinite(id) || id <= 0) return "";
    try {
      if (typeof root.PCC?.ui?.sprite === "function") {
        const u = root.PCC.ui.sprite(id, Boolean(shiny));
        if (u) return u;
      }
    } catch (err) {
      // Fallback
    }
    try {
      return new URL(
        `assets/pokemon/${shiny ? "shiny/" : ""}${encodeURIComponent(String(id))}.png`,
        root.document?.baseURI || root.location?.href || "https://pokecatch-online.app/"
      ).href;
    } catch (err) {
      return "";
    }
  }

  function countOwnedBySpecies(save) {
    const totalMap = new Map();
    const shinyMap = new Map();
    if (!save || typeof save !== "object") return { totalMap, shinyMap };

    const seenUid = new Set();
    const addMon = (m) => {
      if (!m || typeof m !== "object") return;
      if (m.lent || String(m.uid || "").startsWith("f:")) return;
      if (m.uid != null) {
        const u = String(m.uid);
        if (seenUid.has(u)) return;
        seenUid.add(u);
      }
      const id = Number(m.id);
      if (!Number.isFinite(id) || id <= 0) return;
      totalMap.set(id, (totalMap.get(id) || 0) + 1);
      if (m.shiny) shinyMap.set(id, (shinyMap.get(id) || 0) + 1);
    };

    if (Array.isArray(save.mons)) {
      for (const m of save.mons) addMon(m);
    }
    if (Array.isArray(save.pension?.mons)) {
      for (const slot of save.pension.mons) addMon(slot?.mon || slot);
    }
    if (Array.isArray(save.under?.slots)) {
      for (const slot of save.under.slots) {
        if (Array.isArray(slot?.mons)) {
          for (const m of slot.mons) addMon(m);
        }
      }
    }
    if (Array.isArray(save.under?.mons)) {
      for (const m of save.under.mons) addMon(m);
    }
    if (save.tradeOut?.mon) addMon(save.tradeOut.mon);
    if (Array.isArray(save.worldOuts)) {
      for (const o of save.worldOuts) addMon(o?.mon);
    }
    if (save.tradeIn?.mon) addMon(save.tradeIn.mon);
    if (Array.isArray(save.mktOut)) {
      for (const o of save.mktOut) addMon(o?.mon);
    }

    return { totalMap, shinyMap };
  }

  function getDexOwnedBadge(save, ownedCounts, wantId, wantShiny) {
    const id = Number(wantId);
    if (!Number.isFinite(id) || id <= 0) {
      return { text: "任意物种", cls: "is-neutral", title: "该挂单未指定目标物种" };
    }
    const dex = save?.dex && typeof save.dex === "object" ? save.dex[String(id)] || save.dex[id] : null;
    const totalOwned = ownedCounts.totalMap.get(id) || 0;
    const shinyOwned = ownedCounts.shinyMap.get(id) || 0;
    const hasNormalDex = Boolean(dex?.caught) || totalOwned > 0;
    const hasShinyDex = Boolean(dex?.shiny) || shinyOwned > 0;

    if (!hasNormalDex) {
      return {
        text: "★ 图鉴缺失",
        cls: "is-missing",
        title: "图鉴尚未收录此宝可梦，且当前背包未拥有"
      };
    }
    if (wantShiny) {
      if (!hasShinyDex) {
        return {
          text: "★ 图鉴缺失",
          cls: "is-missing",
          title: `闪光图鉴未收录（普通个体已拥有 ×${totalOwned}）`
        };
      }
      return {
        text: `已拥有 ×${shinyOwned}`,
        cls: "is-owned",
        title: `闪光已拥有 ×${shinyOwned}（含普通共 ×${totalOwned}）`
      };
    }
    return {
      text: `已拥有 ×${totalOwned}`,
      cls: "is-owned",
      title: `当前存活个体 ×${totalOwned}${shinyOwned ? `（含闪光 ×${shinyOwned}）` : ""}`
    };
  }

  function collectOutgoingOffers(save) {
    if (!save || typeof save !== "object") return [];
    const list = [];
    if (save.tradeOut && typeof save.tradeOut === "object") {
      list.push({ offer: save.tradeOut, source: "local" });
    }
    if (Array.isArray(save.worldOuts)) {
      for (const o of save.worldOuts) {
        if (o && typeof o === "object") {
          list.push({ offer: o, source: "world" });
        }
      }
    }
    return list;
  }

  function getMoodMetaForMs(ms) {
    const idx = worldMoodLevel(Math.floor(ms / 6e4));
    return MOOD_LEVEL_META[idx >= 0 && idx < MOOD_LEVEL_META.length ? idx : 1];
  }

  function buildMoodSchedule(nowMs) {
    const curHourIdx = Math.floor(nowMs / 36e5);
    const cur = getMoodMetaForMs(nowMs);
    const minLeft = Math.max(1, Math.ceil(((curHourIdx + 1) * 36e5 - nowMs) / 6e4));
    const nextHours = [];
    for (let offset = 1; offset <= 24; offset++) {
      const hStart = (curHourIdx + offset) * 36e5;
      const meta = getMoodMetaForMs(hStart);
      const d = new Date(hStart);
      nextHours.push({
        offset,
        hourText: `${pad2(d.getHours())}:00`,
        meta
      });
    }
    return { curHourIdx, cur, minLeft, nextHours };
  }

  // ---------------------------------------------------------------------------
  // 3. Shadow DOM CSS (Dark-First + Light Theme via .is-light)
  // ---------------------------------------------------------------------------
  const SHADOW_CSS = `
:host {
  all: initial;
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  margin: 0 0 10px 0;
  font-family: ${FONT_STACK};
  color-scheme: dark;
  -webkit-font-smoothing: antialiased;
}
:host([data-light]) {
  color-scheme: light;
}
:host([hidden]), [hidden] {
  display: none !important;
}
*, *::before, *::after {
  box-sizing: border-box;
}
.wrap {
  width: 100%;
  max-width: 100%;
  overflow: hidden;
  --bg: rgba(15, 23, 42, 0.94);
  --card: #1e293b;
  --card2: #273549;
  --line: rgba(148, 163, 184, 0.22);
  --line-strong: rgba(148, 163, 184, 0.36);
  --text: #f1f5f9;
  --dim: #94a3b8;
  --accent: #f05a46;
  --ok: #34d399;
  --ok-bg: rgba(52, 211, 153, 0.14);
  --ok-bd: rgba(52, 211, 153, 0.38);
  --info: #60a5fa;
  --info-bg: rgba(96, 165, 250, 0.14);
  --info-bd: rgba(96, 165, 250, 0.38);
  --warn: #fbbf24;
  --warn-bg: rgba(251, 191, 36, 0.15);
  --warn-bd: rgba(251, 191, 36, 0.44);
  --gold: #fcd34d;
  --gold-bg: linear-gradient(135deg, rgba(251, 191, 36, 0.24), rgba(245, 158, 11, 0.16));
  --gold-bd: rgba(251, 191, 36, 0.68);
  --bad: #fb7185;
  --bad-bg: rgba(251, 113, 133, 0.14);
  --bad-bd: rgba(251, 113, 133, 0.4);
  --muted-bg: rgba(148, 163, 184, 0.12);
  --muted-bd: rgba(148, 163, 184, 0.28);
  --btn-bg: rgba(148, 163, 184, 0.13);
  --btn-hover: rgba(148, 163, 184, 0.24);
  --shadow: 0 10px 26px rgba(2, 6, 23, 0.34), 0 2px 6px rgba(2, 6, 23, 0.22);

  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--line);
  border-radius: 15px;
  box-shadow: var(--shadow);
  padding: 11px 14px;
  font-size: 13.5px;
  line-height: 1.45;
}
.wrap.is-collapsed {
  padding: 9px 14px;
}
.wrap.is-light {
  --bg: rgba(255, 255, 255, 0.96);
  --card: #fafbfd;
  --card2: #f1f4f8;
  --line: #e1e7f0;
  --line-strong: #cdd6e3;
  --text: #161e2e;
  --dim: #4a586e;
  --accent: #d94834;
  --ok: #15803d;
  --ok-bg: rgba(21, 128, 61, 0.1);
  --ok-bd: rgba(21, 128, 61, 0.34);
  --info: #2563eb;
  --info-bg: rgba(37, 99, 235, 0.1);
  --info-bd: rgba(37, 99, 235, 0.32);
  --warn: #b45309;
  --warn-bg: rgba(180, 83, 9, 0.11);
  --warn-bd: rgba(180, 83, 9, 0.36);
  --gold: #92400e;
  --gold-bg: linear-gradient(135deg, rgba(254, 243, 199, 0.96), rgba(253, 230, 138, 0.78));
  --gold-bd: rgba(217, 119, 6, 0.62);
  --bad: #d94834;
  --bad-bg: rgba(217, 72, 52, 0.1);
  --bad-bd: rgba(217, 72, 52, 0.34);
  --muted-bg: rgba(100, 116, 139, 0.1);
  --muted-bd: rgba(100, 116, 139, 0.25);
  --btn-bg: #f1f4f8;
  --btn-hover: #e1e7f0;
  --shadow: 0 10px 26px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(15, 23, 42, 0.04);
}
button {
  font: inherit;
  color: inherit;
  cursor: pointer;
}
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
}
.title-row {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-weight: 800;
  font-size: 15px;
  white-space: nowrap;
}
.title-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: var(--info-bg);
  border: 1px solid var(--info-bd);
  color: var(--info);
  font-size: 14px;
}
.count-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 700;
  background: var(--card2);
  border: 1px solid var(--line);
  color: var(--dim);
  font-variant-numeric: tabular-nums;
}
.mood-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  flex: 1 1 auto;
  min-width: 0;
}
.mood-now {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 800;
  white-space: nowrap;
  border: 1px solid var(--line);
  background: var(--card2);
}
.mood-now.tone-low {
  color: var(--dim);
  background: var(--muted-bg);
  border-color: var(--muted-bd);
}
.mood-now.tone-norm {
  color: var(--info);
  background: var(--info-bg);
  border-color: var(--info-bd);
}
.mood-now.tone-hot {
  color: var(--warn);
  background: var(--warn-bg);
  border-color: var(--warn-bd);
}
.mood-now.tone-gold {
  color: var(--gold);
  background: var(--gold-bg);
  border-color: var(--gold-bd);
  box-shadow: 0 0 10px rgba(251, 191, 36, 0.25);
}
.mood-spd {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.9;
}
.mood-hours {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}
.wrap.is-collapsed .mood-hours {
  display: none;
}
.mood-h-lbl {
  font-size: 12px;
  color: var(--dim);
  margin-right: 1px;
  white-space: nowrap;
}
.mood-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--dim);
  white-space: nowrap;
}
.mood-pill b {
  font-weight: 800;
}
.mood-pill.tone-low {
  opacity: 0.78;
}
.mood-pill.tone-norm {
  color: var(--text);
}
.mood-pill.tone-hot {
  color: var(--warn);
  background: var(--warn-bg);
  border-color: var(--warn-bd);
}
.mood-pill.tone-gold {
  color: var(--gold);
  background: var(--gold-bg);
  border-color: var(--gold-bd);
  box-shadow: 0 0 8px rgba(251, 191, 36, 0.24);
}
.head-r {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  flex: none;
}
.fold-btn {
  appearance: none;
  padding: 4px 12px;
  border-radius: 8px;
  border: 1px solid var(--line-strong);
  background: var(--btn-bg);
  color: var(--text);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  transition: background 0.15s, border-color 0.15s;
}
.fold-btn:hover {
  background: var(--btn-hover);
}
.body {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}
.empty {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--card);
  border: 1px dashed var(--line-strong);
  color: var(--dim);
  font-size: 13.5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 400px), 1fr));
  gap: 10px;
}
.t-card {
  position: relative;
  min-width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--card);
  border: 1px solid var(--line);
  cursor: pointer;
  transition: border-color 0.16s, transform 0.14s, background 0.16s;
}
.t-card:hover {
  border-color: var(--info-bd);
  background: var(--card2);
  transform: translateY(-1px);
}
.t-card.is-ok {
  border-left: 3px solid var(--ok);
}
.t-card.is-wait {
  border-left: 3px solid var(--info);
}
.t-card.is-no {
  border-left: 3px solid var(--bad);
}
.t-card.is-exp {
  border-left: 3px solid var(--dim);
}
.t-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(118px, auto) minmax(0, 1fr);
  align-items: center;
  gap: 10px;
}
.t-mon {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
}
.t-mon.is-right {
  flex-direction: row-reverse;
  text-align: right;
}
.spr-btn {
  appearance: none;
  border: 1px solid var(--line);
  background: var(--card2);
  border-radius: 10px;
  width: 44px;
  height: 44px;
  padding: 2px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.15s, transform 0.15s;
}
.spr-btn.is-link:hover {
  border-color: var(--warn-bd);
  transform: scale(1.06);
}
.spr-btn img {
  width: 38px;
  height: 38px;
  object-fit: contain;
  image-rendering: pixelated;
  display: block;
}
.spr-fb {
  font-size: 12px;
  font-weight: 800;
  color: var(--dim);
}
.t-mon-info {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.t-lbl {
  font-size: 12px;
  color: var(--dim);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.t-mon.is-right .t-lbl {
  justify-content: flex-end;
}
.t-name {
  font-size: 14.5px;
  font-weight: 800;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.shiny-tag {
  display: inline-flex;
  align-items: center;
  flex: none;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
  line-height: 1.3;
  color: var(--warn);
  background: var(--warn-bg);
  border: 1px solid var(--warn-bd);
}
.src-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  color: var(--dim);
  background: var(--muted-bg);
  border: 1px solid var(--muted-bd);
  white-space: nowrap;
}
.dex-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dex-tag.is-missing {
  color: var(--gold);
  background: var(--gold-bg);
  border: 1px solid var(--gold-bd);
}
.dex-tag.is-owned {
  color: var(--ok);
  background: var(--ok-bg);
  border: 1px solid var(--ok-bd);
}
.dex-tag.is-neutral {
  color: var(--dim);
  background: var(--muted-bg);
  border: 1px solid var(--muted-bd);
}
.t-mid {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  min-width: 118px;
  text-align: center;
  flex: none;
}
.t-arrow {
  font-size: 14px;
  font-weight: 800;
  color: var(--dim);
  line-height: 1;
}
.st-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
  border: 1px solid transparent;
}
.st-badge.is-ok {
  color: var(--ok);
  background: var(--ok-bg);
  border-color: var(--ok-bd);
}
.st-badge.is-wait {
  color: var(--info);
  background: var(--info-bg);
  border-color: var(--info-bd);
}
.st-badge.is-no {
  color: var(--bad);
  background: var(--bad-bg);
  border-color: var(--bad-bd);
}
.st-badge.is-exp {
  color: var(--dim);
  background: var(--muted-bg);
  border-color: var(--muted-bd);
}
.t-cd {
  font-size: 13px;
  font-weight: 800;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.t-time {
  font-size: 12px;
  color: var(--dim);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.prog {
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: var(--muted-bg);
  overflow: hidden;
}
.prog-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.35s linear;
}
.prog-fill.is-ok {
  background: linear-gradient(90deg, #10b981, #34d399);
}
.prog-fill.is-wait {
  background: linear-gradient(90deg, #3b82f6, #60a5fa);
}
.prog-fill.is-no {
  background: linear-gradient(90deg, #e11d48, #fb7185);
}
.prog-fill.is-exp {
  background: #64748b;
}
.t-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--line);
}
.t-meta-pills {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.t-acts {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}
.act-btn {
  appearance: none;
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid var(--line-strong);
  background: var(--btn-bg);
  color: var(--text);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  transition: background 0.14s, border-color 0.14s, color 0.14s;
}
.act-btn:hover {
  background: var(--btn-hover);
  border-color: var(--info-bd);
}
.act-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.toast-msg {
  margin-top: 8px;
  font-size: 13px;
  font-weight: 700;
  color: var(--warn);
}
@media (max-width: 640px) {
  .cards {
    grid-template-columns: 1fr;
  }
  .t-mid {
    min-width: 108px;
  }
  .spr-btn {
    width: 40px;
    height: 40px;
  }
  .spr-btn img {
    width: 34px;
    height: 34px;
  }
}
@media (max-width: 440px) {
  .t-main {
    grid-template-columns: minmax(0, 1fr) minmax(96px, auto) minmax(0, 1fr);
    gap: 6px;
  }
  .t-mid {
    min-width: 96px;
  }
}
`;

  const PULSE_LIGHT_CSS = `
@keyframes pcg-tr-pulse-kf {
  0% { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.85), inset 0 0 0 2px rgba(251, 191, 36, 0.95); }
  50% { box-shadow: 0 0 0 6px rgba(251, 191, 36, 0.25), inset 0 0 0 2px rgba(251, 191, 36, 0.95); }
  100% { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0), inset 0 0 0 2px rgba(251, 191, 36, 0); }
}
.pcg-tr-pulse {
  animation: pcg-tr-pulse-kf 1.6s ease-out 1 !important;
  outline: 2px solid #f59e0b !important;
  outline-offset: 2px !important;
}
`;

  // ---------------------------------------------------------------------------
  // 4. Native DOM Linkage Actions (Read-Only Navigation / Filter / Highlight)
  // ---------------------------------------------------------------------------
  function hasBlockingModal() {
    return Boolean(root.document?.querySelector?.("#modal-root .modal, dialog[open]"));
  }

  function setNativeInputValue(inputEl, val) {
    if (!inputEl) return false;
    const str = String(val == null ? "" : val);
    try {
      const proto = root.HTMLInputElement && root.HTMLInputElement.prototype;
      const desc = proto ? Object.getOwnPropertyDescriptor(proto, "value") : null;
      if (desc && typeof desc.set === "function") {
        desc.set.call(inputEl, str);
      } else {
        inputEl.value = str;
      }
    } catch (err) {
      inputEl.value = str;
    }
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    inputEl.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function escapeCss(val) {
    const str = String(val);
    if (typeof root.CSS !== "undefined" && typeof root.CSS.escape === "function") {
      return root.CSS.escape(str);
    }
    return str.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, "\\$1");
  }

  function getTradeRoot(screenTrade) {
    const doc = root.document;
    if (!doc) return null;
    const scr = screenTrade || doc.getElementById("screen-trade");
    const tr = doc.getElementById("trade-root");
    if (tr && (!scr || tr.parentElement === scr)) return tr;
    const ot = doc.getElementById("ot-root");
    if (ot && (!scr || ot.parentElement === scr)) return ot;
    if (scr && typeof scr.querySelector === "function") {
      try {
        const direct = scr.querySelector(":scope > #trade-root, :scope > #ot-root");
        if (direct) return direct;
      } catch {}
    }
    return tr || ot || null;
  }

  function dedupeById(id, keepEl) {
    try {
      const nodes = root.document?.querySelectorAll?.(`#${id}`);
      if (!nodes) return;
      for (const n of nodes) {
        if (n !== keepEl) n.remove();
      }
    } catch {}
  }

  function dedupeHosts(keepEl) {
    const doc = root.document;
    if (!doc) return;
    const seen = new Set();
    const collect = (sel) => {
      try {
        const nodes = doc.querySelectorAll?.(sel);
        if (nodes) {
          for (const n of nodes) seen.add(n);
        }
      } catch {}
    };
    collect(`#${HOST_ID}`);
    collect(`[${EMBED_ATTR}="${EMBED_VAL}"]`);
    for (const n of seen) {
      if (n !== keepEl) {
        try {
          n.remove();
        } catch {}
      }
    }
  }

  function ensurePulseStyle() {
    const doc = root.document;
    if (!doc) return;
    const existing = doc.getElementById(PULSE_STYLE_ID);
    if (existing) {
      dedupeById(PULSE_STYLE_ID, existing);
      return;
    }
    const st = doc.createElement("style");
    st.id = PULSE_STYLE_ID;
    st.setAttribute("data-pcg-own", "1");
    st.textContent = PULSE_LIGHT_CSS;
    (doc.head || doc.documentElement)?.appendChild(st);
  }

  function pulseTarget(el) {
    if (!el || !el.isConnected) return;
    ensurePulseStyle();
    try {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (err) {
      el.scrollIntoView?.();
    }
    el.classList.remove("pcg-tr-pulse");
    void el.offsetWidth;
    el.classList.add("pcg-tr-pulse");
    root.clearTimeout(el.__pcgTrPulseTimer);
    el.__pcgTrPulseTimer = root.setTimeout(() => {
      el.classList?.remove?.("pcg-tr-pulse");
    }, 1700);
  }

  function clickTradeTab(tabVal) {
    const tradeRoot = getTradeRoot();
    if (!tradeRoot) return false;
    const sel = `[data-ot-tab="${escapeCss(String(tabVal))}"]`;
    const btn = tradeRoot.querySelector(sel);
    if (!btn) return false;
    const isAlreadyActive =
      btn.classList.contains("active") ||
      btn.classList.contains("on") ||
      btn.getAttribute("aria-selected") === "true";
    if (!isAlreadyActive) {
      btn.click();
    }
    return true;
  }

  function findOfferLinkInTradeRoot(offerId, isLocal) {
    const tradeRoot = getTradeRoot();
    if (!tradeRoot) return null;
    if (offerId != null && offerId !== "") {
      const wdBtn = tradeRoot.querySelector(`[data-wd="${escapeCss(String(offerId))}"]`);
      if (wdBtn) return wdBtn.closest(".ot-link") || wdBtn;
    }
    if (isLocal) {
      const wdLocal = tradeRoot.querySelector("#ot-withdraw");
      if (wdLocal) return wdLocal.closest(".ot-link") || wdLocal;
    }
    const anyWd = tradeRoot.querySelector("#ot-withdraw, [data-wd]");
    if (anyWd) return anyWd.closest(".ot-link") || anyWd;
    return tradeRoot.querySelector(".ot-link");
  }

  function locateOfferInTradeBoard(entry, totalCount) {
    if (hasBlockingModal()) {
      showInlineNotice("请先关闭当前弹窗后再定位挂单。");
      return;
    }
    const offer = entry?.offer;
    if (!offer) return;
    const isWorld = entry.source === "world";
    const sentShiny = Boolean(offer.mon?.shiny);
    const tradeRoot = getTradeRoot();
    if (!tradeRoot) return;

    // Prefer "mine" tab for world trades or multi-offer boards; normal/shiny tab for local single offer
    const primaryTab = (isWorld || totalCount > 1) && tradeRoot.querySelector('[data-ot-tab="mine"]')
      ? "mine"
      : sentShiny ? "1" : "";
    const fallbackTab = primaryTab === "mine" ? (sentShiny ? "1" : "") : "mine";

    clickTradeTab(primaryTab);
    root.requestAnimationFrame(() => {
      root.setTimeout(() => {
        if (!checkAliveOrTeardown()) return;
        const hit = findOfferLinkInTradeRoot(offer.id, !isWorld);
        if (hit) {
          pulseTarget(hit);
          return;
        }
        if (clickTradeTab(fallbackTab)) {
          root.requestAnimationFrame(() => {
            root.setTimeout(() => {
              if (!checkAliveOrTeardown()) return;
              const hit2 = findOfferLinkInTradeRoot(offer.id, !isWorld);
              if (hit2) pulseTarget(hit2);
              else showInlineNotice("当前交易页未找到对应挂单卡片。");
            }, 50);
          });
        }
      }, 45);
    });
  }

  function searchMarketSimilar(wantName, wantShiny) {
    if (hasBlockingModal()) {
      showInlineNotice("请先关闭当前弹窗后再搜索市场。");
      return;
    }
    if (!wantName) return;
    clickTradeTab(wantShiny ? "1" : "");
    root.requestAnimationFrame(() => {
      root.setTimeout(() => {
        if (!checkAliveOrTeardown()) return;
        const tradeRoot = getTradeRoot();
        const qInput = tradeRoot?.querySelector?.("#ot-q") || root.document?.querySelector?.("#trade-root #ot-q, #ot-root #ot-q");
        if (!qInput) {
          showInlineNotice("未找到市场搜索框 #ot-q。");
          return;
        }
        setNativeInputValue(qInput, wantName);
        try {
          qInput.scrollIntoView({ behavior: "smooth", block: "center" });
        } catch (err) {
          // Ignore
        }
      }, 50);
    });
  }

  function inspectOwnedInPc(speciesName) {
    if (hasBlockingModal()) {
      showInlineNotice("请先关闭当前弹窗后再跳转电脑查看。");
      return;
    }
    if (!speciesName) return;
    const doc = root.document;
    if (!doc) return;
    const teamScreen = doc.getElementById("screen-team");
    if (!teamScreen?.classList?.contains("active")) {
      const tabBtn = doc.querySelector('#tabs [data-screen="team"]');
      if (tabBtn) tabBtn.click();
    }
    const deadline = Date.now() + 1400;
    const tryFill = () => {
      if (!checkAliveOrTeardown()) return;
      const scr = doc.getElementById("screen-team");
      const input = scr?.querySelector("#pc-search") || doc.getElementById("pc-search");
      if (scr?.classList?.contains("active") && input && input.isConnected) {
        setNativeInputValue(input, speciesName);
        try {
          input.scrollIntoView({ behavior: "smooth", block: "center" });
        } catch (err) {
          // Ignore
        }
        return;
      }
      if (Date.now() < deadline) {
        root.setTimeout(tryFill, 45);
      }
    };
    root.requestAnimationFrame(tryFill);
  }

  // ---------------------------------------------------------------------------
  // 5. Shadow DOM Lifecycle, Rendering & Visibility-Guarded 1s Ticker
  // ---------------------------------------------------------------------------
  let isDestroyed = false;
  let hostEl = null;
  let shadowRoot = null;
  let wrapEl = null;
  let bodyObs = null;
  let screenObs = null;
  let tradeRootObs = null;
  let themeObs = null;
  let tickTimer = 0;
  let noticeTimer = 0;
  let tradeRootRefreshTimer = 0;
  let unsubPrefs = null;
  let lastOffersSig = "";
  let currentEntries = [];
  let folded = loadFoldState();

  function loadFoldState() {
    try {
      // Default collapsed (默认收起) unless user explicitly saved expanded ("0")
      return root.localStorage?.getItem?.(FOLD_STORAGE_KEY) !== "0";
    } catch (err) {
      return true;
    }
  }

  function saveFoldState(next) {
    folded = Boolean(next);
    try {
      root.localStorage?.setItem?.(FOLD_STORAGE_KEY, folded ? "1" : "0");
    } catch (err) {
      // Ignore
    }
  }

  function syncFoldUi() {
    if (!shadowRoot) return;
    if (wrapEl) wrapEl.classList.toggle("is-collapsed", folded);
    const foldBtn = shadowRoot.querySelector("[data-tr-fold]");
    if (foldBtn) {
      foldBtn.textContent = folded ? "展开" : "收起";
      foldBtn.setAttribute("aria-expanded", folded ? "false" : "true");
    }
    const bodyEl = shadowRoot.querySelector("[data-tr-body]");
    if (bodyEl) bodyEl.hidden = folded;
  }

  function checkAliveOrTeardown() {
    if (isDestroyed) return false;
    const genCurrent = isGenerationCurrent();
    if (!isExtensionContextAlive() || !genCurrent) {
      teardown(!genCurrent);
      return false;
    }
    return true;
  }

  function isEnabled() {
    if (!checkAliveOrTeardown()) return false;
    return QOL.getPref("pageEmbeds") !== false;
  }

  function isScreenVisible() {
    const doc = root.document;
    if (!doc || doc.hidden) return false;
    if (doc.documentElement?.classList?.contains("sleeping")) return false;
    const scr = doc.getElementById("screen-trade");
    return Boolean(scr && scr.classList.contains("active") && !scr.hidden);
  }

  function isLightTheme() {
    const docEl = root.document?.documentElement;
    if (!docEl) return false;
    if (docEl.dataset && typeof docEl.dataset.theme === "string") {
      return docEl.dataset.theme === "light";
    }
    return typeof docEl.getAttribute === "function" && docEl.getAttribute("data-theme") === "light";
  }

  function syncTheme() {
    const isLight = isLightTheme();
    if (wrapEl && wrapEl.classList.contains("is-light") !== isLight) {
      wrapEl.classList.toggle("is-light", isLight);
    }
    if (hostEl) {
      const hasAttr = typeof hostEl.hasAttribute === "function" && hostEl.hasAttribute("data-light");
      if (hasAttr !== isLight) {
        if (typeof hostEl.toggleAttribute === "function") {
          hostEl.toggleAttribute("data-light", isLight);
        } else if (isLight) {
          hostEl.setAttribute("data-light", "");
        } else {
          hostEl.removeAttribute("data-light");
        }
      }
    }
  }

  function showInlineNotice(msg) {
    if (!shadowRoot) return;
    const el = shadowRoot.querySelector("[data-tr-notice]");
    if (!el) return;
    el.textContent = String(msg || "");
    el.hidden = !msg;
    root.clearTimeout(noticeTimer);
    if (msg) {
      noticeTimer = root.setTimeout(() => {
        if (el) el.hidden = true;
      }, 2800);
    }
  }

  function ensureMounted() {
    if (!isEnabled()) return false;
    const doc = root.document;
    if (!doc) return false;
    const screenTrade = doc.getElementById("screen-trade");
    const tradeRoot = getTradeRoot(screenTrade);
    if (!screenTrade || !tradeRoot || tradeRoot.parentElement !== screenTrade) {
      return false;
    }

    if (!hostEl) {
      dedupeHosts(null);
      hostEl = doc.createElement("div");
      hostEl.id = HOST_ID;
      hostEl.setAttribute("data-pcg-own", "1");
      hostEl.setAttribute(EMBED_ATTR, EMBED_VAL);
      hostEl.setAttribute(GEN_ATTR, MY_GEN);
      shadowRoot = hostEl.attachShadow({ mode: "open" });
      shadowRoot.innerHTML =
        `<style>${SHADOW_CSS}</style>` +
        `<div class="wrap${folded ? " is-collapsed" : ""}">` +
          `<div class="head">` +
            `<span class="title-row"><span class="title-icon" aria-hidden="true">⇄</span><span>交易预测</span><span class="count-pill" data-tr-count>0 单</span></span>` +
            `<div class="mood-bar" data-tr-mood></div>` +
            `<div class="head-r"><button type="button" class="fold-btn" data-tr-fold aria-expanded="${folded ? "false" : "true"}">${folded ? "展开" : "收起"}</button></div>` +
          `</div>` +
          `<div class="body" data-tr-body${folded ? " hidden" : ""}>` +
            `<div data-tr-list></div>` +
            `<div class="toast-msg" data-tr-notice hidden></div>` +
          `</div>` +
        `</div>`;
      wrapEl = shadowRoot.querySelector(".wrap");
      shadowRoot.addEventListener("click", onShadowClick);
    } else {
      dedupeHosts(hostEl);
    }

    // Mount strictly OUTSIDE #trade-root / #ot-root: direct child of #screen-trade right BEFORE tradeRoot
    if (hostEl.parentElement !== screenTrade || hostEl.nextElementSibling !== tradeRoot) {
      if (typeof tradeRoot.before === "function") {
        tradeRoot.before(hostEl);
      } else {
        screenTrade.insertBefore(hostEl, tradeRoot);
      }
    }

    attachScreenObservers(screenTrade, tradeRoot);
    syncTheme();
    return true;
  }

  function onShadowClick(ev) {
    if (!checkAliveOrTeardown()) return;
    const foldBtn = ev.target?.closest?.("[data-tr-fold]");
    if (foldBtn) {
      saveFoldState(!folded);
      syncFoldUi();
      if (!folded) render(true);
      return;
    }

    const searchBtn = ev.target?.closest?.("[data-tr-search]");
    if (searchBtn) {
      ev.stopPropagation();
      const idx = Number(searchBtn.getAttribute("data-tr-search"));
      const entry = currentEntries[idx];
      if (!entry) return;
      const o = entry.offer;
      const wantId = o.anyId || o.want || o.wantId;
      if (!wantId) return;
      const wantName = resolveMonName(wantId);
      searchMarketSimilar(wantName, Boolean(o.mon?.shiny));
      return;
    }

    const ownedBtn = ev.target?.closest?.("[data-tr-owned]");
    if (ownedBtn) {
      ev.stopPropagation();
      const idx = Number(ownedBtn.getAttribute("data-tr-owned"));
      const entry = currentEntries[idx];
      if (!entry) return;
      const o = entry.offer;
      const targetId = o.anyId || o.want || o.wantId || o.mon?.id;
      if (!targetId) return;
      inspectOwnedInPc(resolveMonName(targetId));
      return;
    }

    const card = ev.target?.closest?.("[data-tr-card]");
    if (card) {
      const idx = Number(card.getAttribute("data-tr-card"));
      const entry = currentEntries[idx];
      if (entry) locateOfferInTradeBoard(entry, currentEntries.length);
    }
  }

  function renderMoodBar(nowMs, force) {
    if (!shadowRoot) return;
    const moodEl = shadowRoot.querySelector("[data-tr-mood]");
    if (!moodEl) return;
    const sched = buildMoodSchedule(nowMs);
    const sig = `${sched.curHourIdx}:${sched.minLeft}`;
    if (!force && moodEl.dataset.sig === sig) return;
    moodEl.dataset.sig = sig;

    const cur = sched.cur;
    const curTitle = `当前小时世界市场情绪：${cur.multText} ${cur.label} · 成交速率 ${cur.speedText} · 距下一时段约 ${sched.minLeft} 分`;
    const pillsHtml = sched.nextHours
      .map((h) => {
        const star = h.meta.level >= 3 ? "★" : h.meta.level === 2 ? "✦" : "";
        const tip = `${h.hourText} 起 · ${h.meta.multText} ${h.meta.label} · 速率 ${h.meta.speedText}`;
        return (
          `<span class="mood-pill tone-${h.meta.tone}" title="${QOL.escHtml(tip)}">` +
            `<span>${h.hourText}</span><b>${star}${h.meta.multText}</b>` +
          `</span>`
        );
      })
      .join("");

    moodEl.innerHTML =
      `<span class="mood-now tone-${cur.tone}" title="${QOL.escHtml(curTitle)}">` +
        `<span>${cur.level >= 3 ? "🔥 " : cur.level === 2 ? "⚡ " : ""}${cur.multText} ${cur.label}</span>` +
        `<span class="mood-spd">速${cur.speedText} · 剩${sched.minLeft}m</span>` +
      `</span>` +
      `<span class="mood-hours"><span class="mood-h-lbl">未来24h:</span>${pillsHtml}</span>`;
  }

  function buildOffersSig(entries, save) {
    const dexKey = entries
      .map(({ offer }) => {
        const wid = offer.anyId || offer.want || offer.wantId || 0;
        const d = save?.dex?.[String(wid)] || save?.dex?.[wid];
        return `${wid}:${d?.caught ? 1 : 0}:${d?.shiny ? 1 : 0}`;
      })
      .join(",");
    const monLen = Array.isArray(save?.mons) ? save.mons.length : 0;
    return (
      JSON.stringify(
        entries.map(({ offer: o, source }) => [
          source,
          o.id ?? null,
          o.mon?.id ?? null,
          Boolean(o.mon?.shiny),
          o.anyId || o.want || o.wantId || null,
          Boolean(o.no),
          o.ready ?? null,
          o.at ?? null,
          o.tx ?? null,
          o.expires ?? null
        ])
      ) + `|${monLen}|${dexKey}`
    );
  }

  function renderSpriteSlot(speciesId, name, shiny, searchIdx) {
    const url = getSpriteUrl(speciesId, shiny);
    const inner = url
      ? `<img src="${QOL.escHtml(url)}" alt="${QOL.escHtml(name)}" loading="lazy" decoding="async">`
      : `<span class="spr-fb">${speciesId ? "#" + QOL.escHtml(speciesId) : "?"}</span>`;
    if (searchIdx != null && speciesId) {
      return `<button type="button" class="spr-btn is-link" data-tr-search="${searchIdx}" title="点击搜市场同类：${QOL.escHtml(name)}">${inner}</button>`;
    }
    return `<span class="spr-btn">${inner}</span>`;
  }

  function render(forceRebuild) {
    if (!isEnabled()) return;
    if (!ensureMounted()) return;

    const nowMs = getNowMs();
    renderMoodBar(nowMs, forceRebuild);

    const save = QOL.readSave();
    const entries = collectOutgoingOffers(save);
    currentEntries = entries;

    const countEl = shadowRoot.querySelector("[data-tr-count]");
    if (countEl) {
      const okCnt = entries.filter(({ offer }) => tradeStatusInfo(offer, nowMs,save).cls === "is-ok").length;
      const nextCount = entries.length
        ? `${entries.length} 单${okCnt ? ` · ${okCnt} 预计成交` : ""}`
        : "0 单";
      if (countEl.textContent !== nextCount) {
        countEl.textContent = nextCount;
      }
    }

    if (folded) return;

    const listEl = shadowRoot.querySelector("[data-tr-list]");
    if (!listEl) return;

    if (!entries.length) {
      if (forceRebuild || lastOffersSig !== "EMPTY") {
        lastOffersSig = "EMPTY";
        listEl.innerHTML =
          `<div class="empty">` +
            `<span>当前暂无挂出交易 · 可参考上方未来 24 小时市场情绪，优先在 <b>×2.0 活跃 / ×3.0 狂热</b> 黄金时段挂闪光单</span>` +
          `</div>`;
      }
      return;
    }

    const sig = buildOffersSig(entries, save);
    const existingGrid = listEl.firstElementChild;
    if (!forceRebuild && existingGrid && existingGrid.classList.contains("cards") && lastOffersSig === sig) {
      // Fast in-place 1s tick update (no DOM rebuild)
      const cards = existingGrid.querySelectorAll("[data-tr-card]");
      entries.forEach(({ offer }, idx) => {
        const card = cards[idx];
        if (!card) return;
        const st = tradeStatusInfo(offer, nowMs,save);
        card.className = `t-card ${st.cls}`;
        const badge = card.querySelector("[data-tr-st]");
        if (badge) {
          badge.className = `st-badge ${st.cls}`;
          badge.textContent = st.state;
        }
        const cd = card.querySelector("[data-tr-cd]");
        if (cd) cd.textContent = st.cdText;
        const tm = card.querySelector("[data-tr-tm]");
        if (tm) {
          tm.textContent = st.timeText;
          if (st.fullTimeText) tm.title = st.fullTimeText;
        }
        const fill = card.querySelector("[data-tr-prog]");
        if (fill) {
          fill.className = `prog-fill ${st.cls}`;
          fill.style.width = `${st.prog}%`;
        }
      });
      return;
    }

    lastOffersSig = sig;
    const ownedCounts = countOwnedBySpecies(save);
    const html = entries
      .map(({ offer: o, source }, idx) => {
        const st = tradeStatusInfo(o, nowMs,save);
        const sentId = o.mon?.id;
        const sentShiny = Boolean(o.mon?.shiny);
        const sentName = sentId ? resolveMonName(sentId) : "未知宝可梦";
        const wantId = st.anyId || o.anyId || o.want || o.wantId || 0;
        const wantName = wantId ? resolveMonName(wantId) : "任意宝可梦";
        const dexBadge = getDexOwnedBadge(save, ownedCounts, wantId, sentShiny);
        const srcTag = source === "world" ? "世界挂单" : "本地交易";
        const canSearch = Boolean(wantId);

        return (
          `<div class="t-card ${st.cls}" data-tr-card="${idx}" title="点击定位到下方交易列表中的对应挂单">` +
            `<div class="t-main">` +
              `<div class="t-mon">` +
                renderSpriteSlot(sentId, sentName, sentShiny, null) +
                `<div class="t-mon-info">` +
                  `<span class="t-lbl">送出${sentShiny ? '<span class="shiny-tag">★闪</span>' : ""}</span>` +
                  `<span class="t-name" title="${QOL.escHtml(sentName)}">${QOL.escHtml(sentName)}</span>` +
                `</div>` +
              `</div>` +
              `<div class="t-mid">` +
                `<span class="t-arrow" aria-hidden="true">⇄</span>` +
                `<span class="st-badge ${st.cls}" data-tr-st>${QOL.escHtml(st.state)}</span>` +
                `<span class="t-cd" data-tr-cd>${QOL.escHtml(st.cdText)}</span>` +
                `<span class="t-time" data-tr-tm title="${QOL.escHtml(st.fullTimeText)}">${QOL.escHtml(st.timeText)}</span>` +
                `<div class="prog"><div class="prog-fill ${st.cls}" data-tr-prog style="width:${st.prog}%"></div></div>` +
              `</div>` +
              `<div class="t-mon is-right">` +
                renderSpriteSlot(wantId, wantName, sentShiny, canSearch ? idx : null) +
                `<div class="t-mon-info">` +
                  `<span class="t-lbl">希望获得</span>` +
                  `<span class="t-name" title="${QOL.escHtml(wantName)}">${QOL.escHtml(wantName)}</span>` +
                `</div>` +
              `</div>` +
            `</div>` +
            `<div class="t-foot">` +
              `<div class="t-meta-pills">` +
                `<span class="src-tag">${srcTag}</span>` +
                `<span class="dex-tag ${dexBadge.cls}" title="${QOL.escHtml(dexBadge.title)}">${QOL.escHtml(dexBadge.text)}</span>` +
              `</div>` +
              `<div class="t-acts">` +
                `<button type="button" class="act-btn" data-tr-search="${idx}"${canSearch ? "" : " disabled"}>搜市场同类</button>` +
                `<button type="button" class="act-btn" data-tr-owned="${idx}">查已有个体</button>` +
              `</div>` +
            `</div>` +
          `</div>`
        );
      })
      .join("");

    listEl.innerHTML = `<div class="cards">${html}</div>`;
  }

  function syncTicker() {
    if (!checkAliveOrTeardown()) return;
    const shouldTick = isEnabled() && isScreenVisible();
    if (shouldTick && !tickTimer) {
      render(false);
      tickTimer = root.PCG_QOL.pollUI(() => {
        if (!checkAliveOrTeardown() || !isEnabled() || !isScreenVisible()) {
          stopTicker();
          return;
        }
        render(false);
      }, 1000);
    } else if (!shouldTick && tickTimer) {
      stopTicker();
    }
  }

  function stopTicker() {
    if (tickTimer) {
      tickTimer();
      tickTimer = 0;
    }
  }

  function isOwnScreenMutation(records) {
    if (!records || !records.length) return false;
    return records.every((rec) => {
      if (rec.type === "attributes") {
        return rec.target === hostEl;
      }
      if (rec.type === "childList") {
        const added = Array.from(rec.addedNodes || []);
        const removed = Array.from(rec.removedNodes || []);
        if (!added.length && !removed.length) return true;
        const addedOnlySelf = added.every((n) => n === hostEl);
        const removedNoSelf = removed.every(
          (n) => n !== hostEl && (n?.id === HOST_ID || n?.getAttribute?.(EMBED_ATTR) === EMBED_VAL)
        );
        return addedOnlySelf && removedNoSelf;
      }
      return false;
    });
  }

  let observedScreenEl = null;
  let observedTradeRootEl = null;

  function attachScreenObservers(screenTrade, tradeRoot) {
    if (typeof MutationObserver !== "function") return;
    if (screenTrade && screenTrade !== observedScreenEl) {
      screenObs?.disconnect?.();
      observedScreenEl = screenTrade;
      screenObs = new MutationObserver((records) => {
        if (!checkAliveOrTeardown()) return;
        if (isOwnScreenMutation(records)) return;
        if (!isEnabled()) return;
        ensureMounted();
        syncTicker();
        if (isScreenVisible()) render(false);
      });
      screenObs.observe(screenTrade, {
        childList: true,
        attributes: true,
        attributeFilter: ["class", "hidden"]
      });
    }
    if (tradeRoot && tradeRoot !== observedTradeRootEl) {
      tradeRootObs?.disconnect?.();
      observedTradeRootEl = tradeRoot;
      tradeRootObs = new MutationObserver((records) => {
        if (!checkAliveOrTeardown()) return;
        if (isOwnScreenMutation(records)) return;
        if (!isEnabled() || !isScreenVisible()) return;
        // #trade-root / #ot-root rebuilt by ma() / morph: re-check save after micro-delay for fresh offers
        if (tradeRootRefreshTimer) root.clearTimeout(tradeRootRefreshTimer);
        tradeRootRefreshTimer = root.setTimeout(() => {
          tradeRootRefreshTimer = 0;
          if (!checkAliveOrTeardown()) return;
          if (isEnabled() && isScreenVisible()) render(false);
        }, 60);
      });
      tradeRootObs.observe(tradeRoot, { childList: true });
    }
  }

  function startGlobalObservers() {
    if (!checkAliveOrTeardown()) return;
    const doc = root.document;
    if (!doc || typeof MutationObserver !== "function") return;

    if (!themeObs && doc.documentElement) {
      themeObs = new MutationObserver(() => {
        if (!checkAliveOrTeardown()) return;
        syncTheme();
        syncTicker();
      });
      themeObs.observe(doc.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "class", GEN_ATTR]
      });
    }

    if (!bodyObs && doc.body && (!hostEl || !hostEl.isConnected)) {
      bodyObs = new MutationObserver((records) => {
        if (!checkAliveOrTeardown()) return;
        if (!isEnabled() || isOwnScreenMutation(records)) return;
        if (!hostEl || !hostEl.isConnected) {
          if (ensureMounted()) {
            bodyObs?.disconnect?.();
            bodyObs = null;
            render(true);
            syncTicker();
          }
        }
      });
      bodyObs.observe(doc.body, { childList: true, subtree: true });
    }
  }

  function unmount(preserveForeign) {
    stopTicker();
    root.clearTimeout(noticeTimer);
    noticeTimer = 0;
    if (tradeRootRefreshTimer) {
      root.clearTimeout(tradeRootRefreshTimer);
      tradeRootRefreshTimer = 0;
    }
    screenObs?.disconnect?.();
    screenObs = null;
    observedScreenEl = null;
    tradeRootObs?.disconnect?.();
    tradeRootObs = null;
    observedTradeRootEl = null;
    bodyObs?.disconnect?.();
    bodyObs = null;
    themeObs?.disconnect?.();
    themeObs = null;
    if (hostEl) {
      try {
        hostEl.remove();
      } catch {}
      hostEl = null;
      shadowRoot = null;
      wrapEl = null;
    }
    if (!preserveForeign) {
      dedupeHosts(null);
      dedupeById(PULSE_STYLE_ID, null);
    }
    lastOffersSig = "";
    currentEntries = [];
  }

  function boot() {
    if (!checkAliveOrTeardown()) return;
    if (!isEnabled()) {
      unmount(false);
      return;
    }
    if (ensureMounted()) {
      render(true);
    }
    startGlobalObservers();
    syncTicker();
  }

  const onVisChange = () => {
    if (!checkAliveOrTeardown()) return;
    syncTicker();
  };

  function teardown(preserveForeign) {
    if (isDestroyed) return;
    isDestroyed = true;
    root.document?.removeEventListener?.("visibilitychange", onVisChange);
    if (typeof unsubPrefs === "function") {
      try { unsubPrefs(); } catch {}
      unsubPrefs = null;
    }
    unmount(Boolean(preserveForeign));
    if (root.__PCG_EMBED_TRADE_TEARDOWN__ === teardown) {
      delete root.__PCG_EMBED_TRADE_TEARDOWN__;
    }
  }

  root.__PCG_EMBED_TRADE_TEARDOWN__ = teardown;

  root.document?.addEventListener?.("visibilitychange", onVisChange);

  unsubPrefs = QOL.onPrefsChange((prefs, changedKeys) => {
    if (!checkAliveOrTeardown()) return;
    if (!changedKeys || changedKeys.includes("pageEmbeds")) {
      if (prefs.pageEmbeds !== false) {
        boot();
      } else {
        unmount(false);
      }
    }
  });

  QOL.ready().then(() => {
    if (!checkAliveOrTeardown()) return;
    boot();
  });

  root.PCG_EMBED_TRADE = {
    __initialized: true,
    fnv1a32,
    mulberry32,
    worldMoodLevel,
    worldTradeMood,
    worldTradeSpeed,
    tradeTickRoll,
    resolveWorldTrade,
    tradeStatusInfo,
    refresh: () => { if (checkAliveOrTeardown()) render(true); },
    isActive: () => Boolean(!isDestroyed && isEnabled() && hostEl && hostEl.isConnected),
    isFolded: () => folded,
    getGen: () => MY_GEN,
    destroy: () => teardown(false)
  };
})(typeof window !== "undefined" ? window : globalThis);
