/* PokéCatch 离线预测模块 · 移植自「离线预测-扩展 v1.1.3」
 * 通过只读 fetch 获取公开游戏页并在隐藏 iframe 中调用游戏自身 Adventure.offline(8h) 模拟。
 * 全程在浏览器本地运行，不上传任何存档或账号信息。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.PokecatchOfflinePredictor = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => api.mount(), { once: true });
      } else {
        api.mount();
      }
    }
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const GAME_ORIGIN = "https://pokecatch-online.app";
  const GAME_SAVE_KEY = "gachamon-save-v1";
  const GUIDE_CACHE_SAVE_KEY = "pokecatch_guide_cached_save_v1";
  const HORIZON_MS = 8 * 3600 * 1000;
  const BUFFER_MS = 3 * 60000;
  const MAX_STEPS = 80000;

  const LEGEND_DEX = [
    144, 145, 146, 150, 151, 243, 244, 245, 249, 250, 251, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
    480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649,
    716, 717, 718, 719, 720, 721, 772, 773, 785, 786, 787, 788, 789, 790, 791, 792, 793, 794, 795, 796, 797, 798, 799, 800, 801, 802, 803, 804, 805, 806, 807, 808, 809,
    888, 889, 890, 891, 892, 893, 894, 895, 896, 897, 898
  ];

  const LEGEND_NAMES = [
    "超梦", "梦幻", "急冻鸟", "闪电鸟", "火焰鸟", "雷公", "炎帝", "水君", "洛奇亚", "凤王", "时拉比",
    "雷吉洛克", "雷吉艾斯", "雷吉斯奇鲁", "拉帝亚斯", "拉帝欧斯", "盖欧卡", "固拉多", "烈空坐", "基拉祈", "代欧奇希斯",
    "帝牙卢卡", "帕路奇亚", "帕路奇犽", "席多蓝恩", "雷吉奇卡斯", "骑拉帝纳", "基拉帝纳", "克雷色利亚", "霏欧纳", "玛纳霏", "达克莱伊", "谢米", "阿尔宙斯",
    "比克提尼", "勾帕路翁", "代拉基翁", "毕力吉翁", "龙卷云", "雷电云", "莱希拉姆", "捷克罗姆", "土地云", "酋雷姆", "凯路迪欧", "美洛耶塔", "盖诺赛克特",
    "哲尔尼亚斯", "伊裴尔塔尔", "基格尔德", "蒂安希", "胡帕", "波尔凯尼恩", "科斯莫古", "科斯莫姆", "索尔迦雷欧", "露奈雅拉",
    "虚吾伊德", "爆肌蚊", "费洛美螂", "电束木", "铁火辉夜", "纸御剑", "恶食大王", "奈克洛兹玛", "玛机雅娜", "玛夏多",
    "毒贝比", "四颚针龙", "垒磊石", "砰头小丑", "捷拉奥拉", "美录坦", "美录梅塔",
    "卡璞", "苍响", "藏玛然特", "无极汰那", "熊徒弟", "武道熊师", "雷吉艾勒奇", "雷吉铎拉戈", "雪暴马", "灵幽马", "蕾冠王", "诡角鹿", "萨戮德"
  ];

  const FORM_MAP = {
    649: { 1: "水流卡带", 2: "闪电卡带", 3: "火焰卡带", 4: "冰冻卡带" },
    641: { 1: "灵兽形态", 2: "化身形态" },
    642: { 1: "灵兽形态", 2: "化身形态" },
    645: { 1: "灵兽形态", 2: "化身形态" },
    646: { 1: "暗黑", 2: "焰白" },
    648: { 1: "舞步形态", 2: "咏唱形态" },
    555: { 1: "达摩模式" }
  };

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function fmtClock(ms) {
    const d = new Date(ms);
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
  }

  function monName(w, id) {
    id = +id;
    let tab = null;
    try {
      const D = (w && w.I18N_DATA) || {};
      const order = ["zh-Hans", "zh-Hant", "en"];
      for (let oi = 0; oi < order.length && !tab; oi++) {
        if (D[order[oi]] && D[order[oi]].pokemon) tab = D[order[oi]].pokemon;
      }
      if (!tab) {
        for (const k in D) {
          if (D[k] && D[k].pokemon) {
            tab = D[k].pokemon;
            break;
          }
        }
      }
    } catch (_) {
      tab = null;
    }
    let F = null;
    try {
      F = w && w.__pcgA && w.__pcgA.FORMS;
    } catch (_) {
      F = null;
    }
    function pick(n) {
      try {
        if (tab && tab[n] && tab[n][0]) return tab[n][0];
      } catch (_) {}
      try {
        const G2 = w && w.__pcgA && w.__pcgA.Game;
        if (G2 && G2.DEX && G2.DEX[n] && G2.DEX[n].name) return G2.DEX[n].name;
      } catch (_) {}
      return "#" + n;
    }
    let base = id;
    if (F && typeof F.baseOf === "function") {
      try {
        base = +F.baseOf(id) || id;
      } catch (_) {
        base = id;
      }
    }
    const bn = pick(base);
    if (id === base) return bn;
    if (id >= 70000) return (base === 382 || base === 383 ? "原始" : "超级") + bn;
    const code = id % 100;
    if (FORM_MAP[base] && FORM_MAP[base][code]) {
      const sfx = FORM_MAP[base][code];
      return base === 646 ? sfx + bn : bn + "·" + sfx;
    }
    let lbl = "";
    try {
      if (F && typeof F.label === "function") lbl = String(F.label(id) || "");
    } catch (_) {
      lbl = "";
    }
    return lbl ? bn + "·" + lbl : bn;
  }

  function isLegendName(nm) {
    const n = String(nm || "");
    for (let q = 0; q < LEGEND_NAMES.length; q++) {
      if (n.indexOf(LEGEND_NAMES[q]) >= 0) return true;
    }
    return false;
  }

  function tagOf(c, nm, isLg) {
    const id = +(c && c.id);
    const w = String((c && c.where) || "");
    if (isLg && isLg(id)) return "legend";
    if (isLegendName(nm)) return "legend";
    if (/l[eé]gend|神兽/i.test(w)) return "legend";
    if (/raid|boss/i.test(w)) return "raid";
    if (id >= 70000) return "mega";
    if (LEGEND_DEX.indexOf(id) >= 0) return "legend";
    return "rare";
  }

  function interesting(c, isLg) {
    const id = +(c && c.id);
    const w = (c && c.where) || "";
    if (isLg && isLg(id)) return true;
    return !!(c && c.shiny) || id >= 70000 || /Raid|légend|legend/i.test(w);
  }

  function extractSave(raw) {
    if (!raw || typeof raw !== "string") return null;
    try {
      let obj = JSON.parse(raw);
      let saveRaw = raw;
      if (obj && obj.localStorage && typeof obj.localStorage[GAME_SAVE_KEY] === "string") {
        saveRaw = obj.localStorage[GAME_SAVE_KEY];
        obj = JSON.parse(saveRaw);
      }
      if (!obj || typeof obj !== "object" || !obj.lastTick) return null;
      const tick = +obj.lastTick;
      if (!Number.isFinite(tick) || tick <= 0) return null;
      return { raw: saveRaw, save: obj, tick };
    } catch (_) {
      return null;
    }
  }

  function buildPrelude(saveJson) {
    const lit = JSON.stringify(saveJson).replace(/</g, "\\u003c");
    return (
      "<scr" +
      'ipt>(function(){try{var P=window.Proxy;window.__pcgH=[];window.Proxy=new P(P,{construct:function(t,a){var p=Reflect.construct(t,a);try{var h=a[1];if(h&&typeof h.get==="function")window.__pcgH.push(h);}catch(e){}return p;}});}catch(e){window.__hookErr=String(e)}try{var data={"' +
      GAME_SAVE_KEY +
      '":' +
      lit +
      '};var fake={getItem:function(k){return Object.prototype.hasOwnProperty.call(data,k)?data[k]:null},setItem:function(k,v){data[k]=String(v)},removeItem:function(k){delete data[k]},clear:function(){data={}},key:function(i){var ks=Object.keys(data);return i<ks.length?ks[i]:null},get length(){return Object.keys(data).length}};Object.defineProperty(window,"localStorage",{configurable:true,get:function(){return fake}});var f2={getItem:function(){return null},setItem:function(){},removeItem:function(){},clear:function(){},key:function(){return null},get length(){return 0}};Object.defineProperty(window,"sessionStorage",{configurable:true,get:function(){return f2}});}catch(e){window.__lsErr=String(e)}})();</scr' +
      "ipt>"
    );
  }

  function injectHead(html, origin, prelude) {
    const baseTag = '<base href="' + origin + '/">';
    if (html.indexOf("<head>") >= 0) {
      return html.replace("<head>", "<head>" + baseTag + prelude);
    }
    return html.replace(/<head[^>]*>/i, (m) => m + baseTag + prelude);
  }

  function formatOfflineResult(result, tick, now, options) {
    const res = result || {};
    const ev = res.events || [];
    const sh = res.shinies || [];
    const lg = res.legends || [];
    const opts = options || {};
    const curTick = +(opts.curTick || 0);
    const items = [];
    let first = null;

    for (let a = 0; a < sh.length && a < 3; a++) {
      const s1 = sh[a];
      const sLg = s1.tag === "legend" || s1.tag === "raid";
      items.push({
        kind: sLg ? "shiny-legend" : "shiny",
        text: (sLg ? "★ 异色神兽 " : "★ 异色 ") + s1.name + " · 离线 " + Math.floor(s1.at / 60000) + " 分（" + fmtClock(tick + s1.at) + "）"
      });
      if (!first) first = s1;
    }

    let lgShown = 0;
    for (let b = 0; b < lg.length && lgShown < 3; b++) {
      if (lg[b].shiny) continue;
      items.push({
        kind: "legend",
        text: "◆ 普通神兽 " + lg[b].name + " · 离线 " + Math.floor(lg[b].at / 60000) + " 分（" + fmtClock(tick + lg[b].at) + "）"
      });
      if (!first) first = lg[b];
      lgShown++;
    }

    if (!lg.length) {
      if ((res.captures || 0) > 0) {
        items.push({
          kind: "empty",
          text: "本次 8 小时没遇到团体战神兽（共抓到 " + res.captures + " 只）"
        });
      } else if ((res.battles || 0) > 0) {
        items.push({
          kind: "empty",
          text: "本次 8 小时没遇到神兽，也没抓到别的（打了 " + res.battles + " 场）"
        });
      } else {
        items.push({
          kind: "warn",
          text: "模拟没推进 · 可能当时不在野外路线上，换个路线再算"
        });
      }
    }

    if (res.zones && res.zones.length) {
      for (let zi2 = 0; zi2 < res.zones.length && zi2 < 2; zi2++) {
        const z2 = res.zones[zi2];
        items.push({
          kind: "zone",
          text:
            "传说区域 · " +
            z2.name +
            (z2.can ? " 现在可打" : " 暂未开放") +
            (z2.tries ? " · 第 " + z2.tries + " 次尝试" : "") +
            "（精英战不计入离线，要自己进去打）"
        });
      }
    }

    let rareShown = 0;
    for (let r = 0; r < ev.length && rareShown < 2; r++) {
      const e2 = ev[r];
      if (e2.shiny) continue;
      if (e2.tag === "legend" || e2.tag === "raid") continue;
      items.push({
        kind: "rare",
        text: "稀有 " + e2.name + " · 离线 " + Math.floor(e2.at / 60000) + " 分（" + fmtClock(tick + e2.at) + "）"
      });
      if (!first) first = e2;
      rareShown++;
    }

    let recommendedAt = 0;
    let shifted = 0;
    if (first) {
      const when = tick + first.at;
      recommendedAt = when + BUFFER_MS;
      const left = recommendedAt - now;
      if (left <= 0) {
        items.push({
          kind: "timing-ready",
          text: "到时间了 · 现在刷新/重进一次就会结算（早几分钟进去是抓不到的）"
        });
      } else {
        items.push({
          kind: "timing",
          text: "还差约 " + Math.ceil(left / 60000) + " 分 · 建议 " + fmtClock(recommendedAt).slice(0, 5) + " 之后再进（留 3 分钟缓冲，宁可晚别早）"
        });
      }
      items.push({
        kind: "meta",
        text: "锚点 " + fmtClock(tick) + " · 算完又玩了一会儿的话，把这个时间往后顺延同样的时长"
      });
      if (curTick > tick + 5000) {
        shifted = curTick - tick;
        items.push({
          kind: "shift",
          text:
            "存档已更新到 " +
            fmtClock(curTick) +
            "（+" +
            Math.round(shifted / 60000) +
            " 分）· 实际建议 " +
            fmtClock(recommendedAt + shifted).slice(0, 5) +
            " 之后再进"
        });
      }
    }

    if (res.early) {
      items.push({
        kind: "meta",
        text: "（快速模式：遇到神兽后已停止，后面 8 小时可能还有）"
      });
    }

    if (res.allCaps && res.allCaps.length) {
      const det = [];
      for (let ai = 0; ai < res.allCaps.length && ai < 6; ai++) {
        const ac = res.allCaps[ai];
        det.push(ac.name + (ac.shiny ? "闪" : "") + "[" + (ac.where || "-") + "]");
      }
      items.push({
        kind: "detail",
        text: "捕获明细 · " + det.join(" / ")
      });
    }

    if (res.steps || res.battles || res.captures) {
      items.push({
        kind: "stats",
        text:
          "模拟 · " +
          (res.steps || 0) +
          " 步 · " +
          (res.battles || 0) +
          " 场战斗 · 捕获 " +
          (res.captures || 0) +
          " 只 · " +
          ((res.wallMs || 0) / 1000).toFixed(1) +
          " 秒"
      });
    }

    return {
      statusText: "预测 · 种子 " + fmtClock(tick) + "（当前存档估算）",
      items,
      lines: items.map((x) => x.text),
      recommendedAt,
      shifted
    };
  }

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  // Browser runtime controller
  const state = {
    mounted: false,
    phase: "boot", // boot | nosave | ready | running | done | err
    tick: 0,
    raw: "",
    progress: -1,
    result: null,
    err: "",
    t0: 0
  };
  let activeJob = null;
  let activeFrame = null;

  function el(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  function readSyncedSaveRaw() {
    if (state.raw) return state.raw;
    try {
      return localStorage.getItem(GUIDE_CACHE_SAVE_KEY) || localStorage.getItem(GAME_SAVE_KEY) || "";
    } catch (_) {
      return "";
    }
  }

  function cleanupFrame(ifr) {
    const target = ifr || activeFrame;
    if (target) {
      try {
        target.remove();
      } catch (_) {}
      if (target === activeFrame) activeFrame = null;
    }
  }

  function cancelJob() {
    if (activeJob) {
      activeJob.aborted = true;
      activeJob = null;
    }
    cleanupFrame();
    if (state.phase === "running") {
      state.phase = state.tick ? "ready" : "nosave";
      state.progress = -1;
      render();
    }
  }

  function syncSave(raw) {
    const parsed = extractSave(typeof raw === "string" ? raw : "");
    if (!parsed) {
      if (state.phase !== "running") {
        state.raw = "";
        state.tick = 0;
        state.result = null;
        state.phase = "nosave";
        render();
      }
      return false;
    }
    state.raw = parsed.raw;
    if (state.phase === "boot" || state.phase === "nosave" || state.phase === "ready") {
      state.tick = parsed.tick;
      state.phase = "ready";
    }
    render();
    return true;
  }

  async function buildSimFrame(raw) {
    cleanupFrame();
    const future = JSON.parse(raw);
    future.lastTick = Date.now() + 3600 * 1000;
    const saveJson = JSON.stringify(future);

    let html;
    try {
      const resp = await fetch(GAME_ORIGIN + "/", { cache: "no-store", mode: "cors" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      html = await resp.text();
    } catch (e) {
      throw new Error("无法获取游戏引擎（" + ((e && e.message) || e) + "），请确认网络可访问 pokecatch-online.app");
    }

    const doc = injectHead(html, GAME_ORIGIN, buildPrelude(saveJson));
    const ifr = document.createElement("iframe");
    ifr.id = "offline-sim-frame";
    ifr.setAttribute("aria-hidden", "true");
    ifr.style.cssText =
      "position:fixed;left:-9999px;top:0;width:900px;height:500px;opacity:0.01;pointer-events:none;border:0;z-index:-1;";
    ifr.srcdoc = doc;
    document.body.appendChild(ifr);
    activeFrame = ifr;

    const w = ifr.contentWindow;
    let A = null;
    for (let i = 0; i < 300; i++) {
      if (activeFrame !== ifr) throw new Error("aborted");
      await sleep(i < 80 ? 60 : 150);
      try {
        if (!w.__pcgA && w.__pcgH) {
          for (let j = 0; j < w.__pcgH.length; j++) {
            try {
              const h = w.__pcgH[j];
              const adv0 = h.get({}, "Adventure");
              if (adv0 && typeof adv0.offline === "function") {
                let lz0 = null;
                let fm0 = null;
                try {
                  lz0 = h.get({}, "LegendZones");
                } catch (_) {}
                try {
                  fm0 = h.get({}, "FORMS");
                } catch (_) {}
                w.__pcgA = {
                  Game: h.get({}, "Game"),
                  Adventure: adv0,
                  Clock: h.get({}, "Clock"),
                  LegendZones: lz0,
                  FORMS: fm0
                };
                break;
              }
            } catch (_) {}
          }
        }
        if (w.__pcgA && w.__pcgA.Game && w.__pcgA.Game.S) {
          A = w.__pcgA;
          break;
        }
      } catch (_) {}
    }

    if (!A) {
      cleanupFrame(ifr);
      throw new Error("游戏引擎没加载出来");
    }

    for (let k = 1; k < 9999; k++) {
      try {
        w.clearInterval(k);
      } catch (_) {}
      try {
        w.clearTimeout(k);
      } catch (_) {}
    }
    try {
      w.requestAnimationFrame = () => 0;
    } catch (_) {}

    return { ifr, w, A };
  }

  async function runPrediction() {
    const raw = readSyncedSaveRaw();
    const parsed = extractSave(raw);
    if (!parsed) {
      state.phase = "nosave";
      state.err = "";
      state.result = null;
      render();
      return;
    }

    cancelJob();
    const my = { tick: parsed.tick, aborted: false };
    activeJob = my;
    state.phase = "running";
    state.tick = parsed.tick;
    state.raw = parsed.raw;
    state.progress = -1;
    state.result = null;
    state.err = "";
    state.t0 = Date.now();
    render();

    let eng = null;
    try {
      eng = await buildSimFrame(parsed.raw);
      if (my.aborted) throw new Error("aborted");

      const w = eng.w;
      const A = eng.A;
      const G = A.Game;
      const S = G.S;
      const OLD = parsed.tick;
      state.progress = 0;
      render();

      const isLg = (id) => {
        try {
          return !!G.isLegend(id);
        } catch (_) {
          return false;
        }
      };

      let zones = [];
      try {
        const LZ = A.LegendZones;
        const zs = (LZ && LZ.ZONES) || [];
        for (let zi = 0; zi < zs.length; zi++) {
          const z0 = zs[zi];
          let canE = false;
          let att = 0;
          try {
            canE = !!LZ.eliteCan(z0);
          } catch (_) {}
          try {
            att = +((S.elite && S.elite[z0.id] && S.elite[z0.id].t) || 0);
          } catch (_) {}
          if (!canE && !att) continue;
          zones.push({
            id: z0.id,
            name: monName(w, z0.id),
            zone: String(z0.zone || ""),
            reg: String(z0.region || ""),
            can: canE,
            tries: att
          });
        }
        zones.sort((x, y) => (y.can ? 1 : 0) - (x.can ? 1 : 0) || y.tries - x.tries);
        zones = zones.slice(0, 3);
      } catch (_) {
        zones = [];
      }

      S.lastTick = OLD;
      const skew = (A.Clock && A.Clock.skew) || 0;
      const origNow = w.Date.now;
      w.Date.now = () => OLD + HORIZON_MS - skew;

      const adv = A.Adventure.offline(HORIZON_MS);
      const events = [];
      const shinies = [];
      const legends = [];
      const allCaps = [];
      const fastEl = el("offpred-fast");
      const fastMode = fastEl ? !!fastEl.checked : true;
      let prevLen = (adv.sum.captures || []).length;
      const zid = S.adv && S.adv.zone ? S.adv.zone.id : null;
      let caughtAt = null;
      let n = 0;
      const t0 = performance.now();

      while (!adv.done && n < MAX_STEPS) {
        adv.run(w.performance.now());
        n++;
        const cp = adv.sum.captures || [];
        if (cp.length > prevLen) {
          const at = Math.round(HORIZON_MS * adv.progress);
          for (let q = prevLen; q < cp.length; q++) {
            const c = cp[q] || {};
            const nm = monName(w, c.id);
            const tg = tagOf(c, nm, isLg);
            allCaps.push({
              at,
              id: c.id,
              name: nm,
              shiny: !!c.shiny,
              where: String(c.where || ""),
              tag: tg
            });
            if (tg === "legend" || tg === "raid") {
              legends.push({ at, id: c.id, shiny: !!c.shiny, name: nm, tag: tg });
            }
            if (c.shiny) {
              shinies.push({ at, id: c.id, name: nm, tag: tg });
            }
            if (interesting(c, isLg)) {
              events.push({ at, id: c.id, shiny: !!c.shiny, name: nm, tag: tg });
            }
          }
          prevLen = cp.length;
        }
        if (zid != null && caughtAt == null) {
          const zn = S.adv && S.adv.zone;
          const mc = S.elite && S.elite[zid] && S.elite[zid].mc;
          if ((zn && zn.won) || (mc && mc.caught)) caughtAt = Math.round(HORIZON_MS * adv.progress);
        }
        if (fastMode && legends.length > 0) break;
        if ((n & 255) === 0) {
          if (my.aborted) throw new Error("aborted");
          state.progress = Math.round(adv.progress * 100);
          render();
          await sleep(0);
          if (my.aborted) throw new Error("aborted");
        }
      }

      if (my.aborted) throw new Error("aborted");
      w.Date.now = origNow;

      state.result = {
        elapsed: Math.round(HORIZON_MS * adv.progress),
        done: !!adv.done,
        steps: adv.sum.steps || 0,
        battles: adv.sum.battles || 0,
        captures: (adv.sum.captures || []).length,
        early: !!(fastMode && legends.length > 0 && n < MAX_STEPS),
        events,
        shinies,
        legends,
        allCaps,
        zones,
        caughtAt,
        wallMs: Math.round(performance.now() - t0)
      };
      state.phase = "done";
      activeJob = null;
      render();
    } catch (e) {
      if (!my.aborted) {
        state.phase = "err";
        state.err = String((e && e.message) || e);
        activeJob = null;
        render();
      }
    } finally {
      cleanupFrame(eng && eng.ifr);
    }
  }

  function render() {
    const statusEl = el("offpred-status");
    const statusTextEl = el("offpred-status-text");
    const progressWrap = el("offpred-progress-wrap");
    const progressBar = el("offpred-progress-bar");
    const bodyEl = el("offpred-body");
    const goBtn = el("offpred-go-btn");
    const stopBtn = el("offpred-stop-btn");
    const seedPill = el("offpred-seed-pill");
    if (!statusEl || !bodyEl) return;

    const now = Date.now();
    const cachedRaw = readSyncedSaveRaw();
    const cachedParsed = extractSave(cachedRaw);
    const curTick = cachedParsed ? cachedParsed.tick : 0;

    if (seedPill) {
      seedPill.textContent = curTick ? "当前存档锚点 · " + fmtClock(curTick) : "未检测到存档";
      seedPill.classList.toggle("is-teal", !!curTick);
    }

    if (goBtn) {
      goBtn.disabled = state.phase === "running" || !cachedParsed;
      goBtn.textContent = state.phase === "done" || state.phase === "err" ? "重新计算" : "现在就算（按当前存档）";
    }
    if (stopBtn) {
      stopBtn.hidden = state.phase !== "running";
    }

    let txt = "";
    let items = [];
    let tone = "";

    if (state.phase === "boot") {
      txt = "读取存档中…";
    } else if (state.phase === "nosave") {
      txt = "未找到有效存档：请先在顶部「读取存档」或「总览与存档」导入 JSON（需包含 lastTick）。";
      tone = "is-warn";
    } else if (state.phase === "ready") {
      txt = "已就绪 · 锚点 " + fmtClock(curTick) + " · 点击下方按钮模拟未来 8 小时离线挂机";
      tone = "is-ready";
    } else if (state.phase === "running") {
      const elapsedSec = state.t0 ? Math.max(0, Math.round((now - state.t0) / 100) / 10).toFixed(1) + "s" : "";
      if (state.progress < 0) {
        txt = "按当前存档估算 · 装载游戏引擎…" + (elapsedSec ? " · " + elapsedSec : "");
      } else {
        txt = "按当前存档估算 · 计算中… " + (state.progress || 0) + "%" + (elapsedSec ? " · " + elapsedSec : "");
      }
      tone = "is-running";
    } else if (state.phase === "err") {
      txt = "离线预测失败：" + state.err;
      tone = "is-err";
    } else if (state.phase === "done") {
      const formatted = formatOfflineResult(state.result, state.tick, now, { curTick });
      txt = formatted.statusText;
      items = formatted.items;
      tone = "is-done";
    }

    statusEl.className = "offpred-status" + (tone ? " " + tone : "");
    if (statusTextEl) statusTextEl.textContent = txt;
    else statusEl.textContent = txt;

    if (progressWrap && progressBar) {
      const showProg = state.phase === "running";
      progressWrap.hidden = !showProg;
      if (showProg) {
        const pct = state.progress < 0 ? 10 : Math.min(100, Math.max(0, state.progress));
        progressBar.style.width = pct + "%";
        progressBar.classList.toggle("is-indeterminate", state.progress < 0);
      }
    }

    bodyEl.innerHTML = "";
    if (!items.length && state.phase === "done") {
      const empty = document.createElement("div");
      empty.className = "offpred-line";
      empty.textContent = "本次模拟没有可展示的记录。";
      bodyEl.appendChild(empty);
      return;
    }
    for (let i = 0; i < items.length; i++) {
      const row = document.createElement("div");
      row.className = "offpred-line is-" + items[i].kind;
      row.textContent = items[i].text;
      bodyEl.appendChild(row);
    }
  }

  function mount() {
    if (state.mounted || typeof document === "undefined") return;
    if (!el("view-offline")) return;
    state.mounted = true;

    const goBtn = el("offpred-go-btn");
    const stopBtn = el("offpred-stop-btn");
    if (goBtn) goBtn.addEventListener("click", () => runPrediction());
    if (stopBtn) stopBtn.addEventListener("click", () => cancelJob());

    syncSave(readSyncedSaveRaw());
    setInterval(() => {
      if (state.phase === "done" || state.phase === "running") render();
    }, 1000);
  }

  return {
    GAME_ORIGIN,
    GAME_SAVE_KEY,
    GUIDE_CACHE_SAVE_KEY,
    HORIZON_MS,
    BUFFER_MS,
    LEGEND_DEX,
    LEGEND_NAMES,
    FORM_MAP,
    fmtClock,
    monName,
    isLegendName,
    tagOf,
    interesting,
    extractSave,
    buildPrelude,
    injectHead,
    formatOfflineResult,
    syncSave,
    runPrediction,
    cancelJob,
    render,
    mount,
    getState: () => ({ ...state })
  };
});
