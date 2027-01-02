/* PokéCatch 离线预测模块 · 移植自「离线预测-扩展 v1.1.3」并适配 v0.6.422+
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
  const GAME_MIRRORS = [GAME_ORIGIN, "https://pokecatch-online.pages.dev", "https://pokecatch-online.netlify.app"];
  const GAME_SAVE_KEY = "gachamon-save-v1";
  const GAME_LANG_KEY = "pokecatch.lang";
  const GUIDE_CACHE_SAVE_KEY = "pokecatch_guide_cached_save_v1";
  const HORIZON_MS = 8 * 3600 * 1000;
  const BUFFER_MS = 3 * 60000;
  const ELITE_FREEZE_MS = 15 * 60000;
  const COLD_START_MIN_MS = 15000;
  const MAX_STEPS = 200005;
  const YIELD_SLICE_MS = 24;
  const SANDBOX_READY_TIMEOUT_MS = 15000;
  const SANDBOX_IDLE_TIMEOUT_MS = 60000;
  const SANDBOX_PROTOCOL = Object.freeze({
    PING: "OFFPRED_SANDBOX_PING",
    READY: "OFFPRED_SANDBOX_READY",
    RUN: "OFFPRED_SANDBOX_RUN",
    CANCEL: "OFFPRED_SANDBOX_CANCEL",
    PROGRESS: "OFFPRED_SANDBOX_PROGRESS",
    RESULT: "OFFPRED_SANDBOX_RESULT"
  });
  const UNOWN_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ!?";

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
    555: { 1: "达摩模式" },
    710: { 1: "小尺寸", 2: "大尺寸", 3: "特大尺寸" },
    711: { 1: "小尺寸", 2: "大尺寸", 3: "特大尺寸" },
    720: { 1: "解放" }
  };

  const SPECIAL_NAMES = {
    17201: "刺刺耳皮丘",
    90025: "皮卡丘（特别个体）",
    90125: "圣诞皮卡丘",
    90225: "插画家皮卡丘"
  };

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function fmtClock(ms) {
    const d = new Date(ms);
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
  }

  function fmtDuration(ms) {
    const n = +ms;
    if (!Number.isFinite(n) || n <= 0) return "0 分钟";
    if (n < 60000) return Math.max(1, Math.floor(n / 1000)) + " 秒";
    const totalMin = Math.floor(n / 60000);
    if (totalMin < 60) return totalMin + " 分钟";
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return m ? h + " 小时 " + m + " 分" : h + " 小时";
  }

  const WHERE_FALLBACK_MAP = {
    raid: "团体战",
    "raid boss": "团体战",
    "shiny raid": "异色团体战",
    "raid chromatique": "异色团体战",
    "mega raid": "超级团体战",
    "méga-raid": "超级团体战",
    "legendary mega raid": "传说超级团体战",
    "méga-raid légendaire": "传说超级团体战",
    "mega legendary raid": "传说超级团体战",
    "legendary zone": "传说区域",
    "zone légendaire": "传说区域",
    wild: "野外",
    sauvage: "野外",
    gift: "赠送",
    cadeau: "赠送"
  };

  function formatWhereLabel(where) {
    const raw = String(where || "").trim();
    if (!raw || raw === "-") return "未知来源";
    const lower = raw.toLowerCase();
    if (WHERE_FALLBACK_MAP[lower]) return WHERE_FALLBACK_MAP[lower];
    return raw;
  }

  function safeKind(kind) {
    const k = String(kind || "meta").replace(/[^a-z0-9-]/gi, "");
    return k || "meta";
  }

  function tr(w, text) {
    const s = String(text || "");
    if (!s) return "";
    try {
      const dict = w && w.I18N && (w.I18N["zh-Hans"] || w.I18N["zh-Hant"]);
      if (dict && typeof dict[s] === "string" && dict[s]) return dict[s];
    } catch (_) {}
    try {
      const fn = (w && w.__pcgA && w.__pcgA._t) || (w && w._t);
      if (typeof fn === "function") {
        const out = fn(s);
        if (out && typeof out === "string") return out;
      }
    } catch (_) {}
    return s;
  }

  function isMegaId(w, id) {
    const n = +id;
    if (!Number.isFinite(n) || n < 70000 || n >= 90000) return false;
    try {
      const F = w && w.__pcgA && w.__pcgA.FORMS;
      if (F && typeof F.isMega === "function") return !!F.isMega(n);
    } catch (_) {}
    if (n === 72001) return false;
    if ((n >= 71001 && n <= 71009) || (n >= 71101 && n <= 71109) || (n >= 72001 && n <= 72009)) return false;
    return true;
  }

  function baseSpeciesOf(w, id) {
    const n = +id;
    if (!Number.isFinite(n) || n <= 0) return n;
    if (n > 20100 && n < 20100 + UNOWN_LETTERS.length) return 201;
    if (n >= 90000 && n < 91000) {
      const sp3 = n % 1000;
      if (sp3 >= 1 && sp3 <= 721) return sp3;
      const sp2 = n % 100;
      if (sp2 >= 1 && sp2 <= 721) return sp2;
      return n;
    }
    try {
      const F = w && w.__pcgA && w.__pcgA.FORMS;
      if (F && typeof F.baseOf === "function") {
        const b = +F.baseOf(n);
        if (b && b !== n) return b;
      }
    } catch (_) {}
    if ((n >= 71001 && n <= 71009) || (n >= 71101 && n <= 71109) || (n >= 72001 && n <= 72009)) {
      return Math.floor(n / 100);
    }
    if (n >= 70000 && n < 90000) {
      const b = Math.floor((n - 70000) / 10);
      if (b >= 1 && b <= 999) return b;
    }
    if (n > 1000) {
      const b = Math.floor(n / 100);
      if (b >= 1 && b <= 999) return b;
    }
    return n;
  }

  function monName(w, id) {
    id = +id;
    if (SPECIAL_NAMES[id]) return SPECIAL_NAMES[id];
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
        if (G2 && G2.DEX && G2.DEX[n] && G2.DEX[n].name) return tr(w, G2.DEX[n].name);
      } catch (_) {}
      return "#" + n;
    }

    if (id > 20100 && id < 20100 + UNOWN_LETTERS.length) {
      const letter = UNOWN_LETTERS[id - 20100];
      return pick(201) + (letter ? "·" + letter : "");
    }

    const base = baseSpeciesOf(w, id);
    const bn = pick(base);
    if (id === base) return bn;

    if (isMegaId(w, id)) {
      let mTag = "";
      try {
        if (F && typeof F.tagOf === "function") mTag = String(F.tagOf(id) || "");
      } catch (_) {
        mTag = "";
      }
      if (mTag === "P" || base === 382 || base === 383) return "原始" + bn;
      let xy = "";
      if (mTag.length > 1) {
        xy = mTag.slice(1);
      } else if (base === 6 || base === 150) {
        const rem = id % 10;
        if (rem === 1) xy = "X";
        else if (rem === 2) xy = "Y";
      }
      return "超级" + bn + xy;
    }

    const code = id % 100;
    if (FORM_MAP[base] && FORM_MAP[base][code]) {
      const sfx = FORM_MAP[base][code];
      return base === 646 || base === 720 ? sfx + bn : bn + "·" + sfx;
    }
    let lbl = "";
    try {
      if (F && typeof F.label === "function") lbl = tr(w, String(F.label(id) || ""));
    } catch (_) {
      lbl = "";
    }
    if (lbl) {
      return lbl === bn || lbl.indexOf(bn) >= 0 ? lbl : bn + "·" + lbl;
    }
    return bn;
  }

  function itemName(w, key, megaId) {
    const k = String(key || "");
    if (!k) return "";
    try {
      const zhItems = w && w.I18N_DATA && w.I18N_DATA["zh-Hans"] && w.I18N_DATA["zh-Hans"].items;
      if (zhItems && zhItems[k]) return String(zhItems[k]);
    } catch (_) {}
    try {
      const names = w && w.__pcgA && w.__pcgA.ITEM_NAMES;
      if (names && names[k]) return tr(w, names[k]);
    } catch (_) {}
    if (megaId) {
      return monName(w, megaId) + "进化石";
    }
    return tr(w, k);
  }

  function isLegendName(nm) {
    const n = String(nm || "");
    for (let q = 0; q < LEGEND_NAMES.length; q++) {
      if (n.indexOf(LEGEND_NAMES[q]) >= 0) return true;
    }
    return false;
  }

  function tagOf(c, nm, isLg, w) {
    const id = +(c && c.id);
    const base = baseSpeciesOf(w, id);
    const wh = String((c && c.where) || "");
    if (isLg && (isLg(id) || (base !== id && isLg(base)))) return "legend";
    if (isLegendName(nm)) return "legend";
    if (/l[eé]gend|神兽|传说/i.test(wh)) return "legend";
    if (/raid|boss|团体战/i.test(wh)) return "raid";
    if (LEGEND_DEX.indexOf(id) >= 0 || LEGEND_DEX.indexOf(base) >= 0) return "legend";
    if (isMegaId(w, id)) return "mega";
    return "rare";
  }

  function interesting(c, isLg, w) {
    const id = +(c && c.id);
    const base = baseSpeciesOf(w, id);
    const wh = String((c && c.where) || "");
    if (isLg && (isLg(id) || (base !== id && isLg(base)))) return true;
    if (LEGEND_DEX.indexOf(id) >= 0 || LEGEND_DEX.indexOf(base) >= 0) return true;
    return !!(c && c.shiny) || isMegaId(w, id) || /Raid|l[eé]gend|legend|团体战|神兽/i.test(wh);
  }

  function extractSave(raw) {
    if (!raw || (typeof raw !== "string" && typeof raw !== "object")) return null;
    try {
      let obj = typeof raw === "string" ? JSON.parse(raw) : raw;
      let saveRaw = typeof raw === "string" ? raw : JSON.stringify(raw);
      if (obj && obj.localStorage && obj.localStorage[GAME_SAVE_KEY] != null) {
        const inner = obj.localStorage[GAME_SAVE_KEY];
        if (typeof inner === "string") {
          saveRaw = inner;
          obj = JSON.parse(inner);
        } else if (inner && typeof inner === "object") {
          obj = inner;
          saveRaw = JSON.stringify(inner);
        }
      }
      if (!obj || typeof obj !== "object" || !obj.lastTick) return null;
      const tick = +obj.lastTick;
      if (!Number.isFinite(tick) || tick <= 0) return null;
      return { raw: saveRaw, save: obj, tick };
    } catch (_) {
      return null;
    }
  }

  function buildPrelude(saveJson, targetNow) {
    const lit = JSON.stringify(saveJson).replace(/</g, "\\u003c");
    const hasClockPin = Number.isFinite(+targetNow) && +targetNow > 0;
    const clockJs = hasClockPin
      ? "try{window.__pcgNow=" +
        Math.round(+targetNow) +
        ';window.__pcgPerfOffset=0;var _pn=(window.performance&&typeof window.performance.now==="function")?window.performance.now.bind(window.performance):null;var _p0=_pn?_pn():0;Date.now=function(){return window.__pcgNow+(_pn?Math.round(_pn()-_p0):0)};if(_pn){var _pcgPerf=function(){return typeof window.__pcgPerfPin==="number"?window.__pcgPerfPin:(_pn()+(window.__pcgPerfOffset||0))};_pcgPerf.__pcgSynced=true;try{window.performance.now=_pcgPerf}catch(e1){try{Object.defineProperty(window.performance,"now",{configurable:true,writable:true,value:_pcgPerf})}catch(e2){}}}if(typeof window.fetch==="function"&&typeof window.Response==="function"){var _f=window.fetch.bind(window);window.fetch=function(u,o){var s=typeof u==="string"?u:(u&&u.url)||"";if(s.indexOf("?clock=")>=0){return Promise.resolve(new Response("",{status:200,headers:{"Date":new Date(window.__pcgNow).toUTCString()}}))}return _f(u,o)};}}catch(e){window.__clkErr=String(e)}'
      : "";
    return (
      "<scr" +
      'ipt>(function(){try{var P=window.Proxy;window.__pcgH=[];window.__pcgP=[];window.Proxy=new P(P,{construct:function(t,a,nt){var h=a[1],na=a;try{if(h&&typeof h.get==="function"){window.__pcgH.push(h);var og=h.get;var wh=Object.assign({},h,{get:function(tg,pr,rc){if(pr==="__seal")return function(){};return og.call(this,tg,pr,rc)}});na=[a[0],wh];}}catch(e){}var p=Reflect.construct(t,na,nt);try{if(h&&typeof h.get==="function")window.__pcgP.push(p);}catch(e){}return p;}});}catch(e){window.__hookErr=String(e)}' +
      clockJs +
      'try{var data={"' +
      GAME_SAVE_KEY +
      '":' +
      lit +
      ',"' +
      GAME_LANG_KEY +
      '":"zh-Hans"};var fake={getItem:function(k){return Object.prototype.hasOwnProperty.call(data,k)?data[k]:null},setItem:function(k,v){data[k]=String(v)},removeItem:function(k){delete data[k]},clear:function(){data={}},key:function(i){var ks=Object.keys(data);return i<ks.length?ks[i]:null},get length(){return Object.keys(data).length}};Object.defineProperty(window,"localStorage",{configurable:true,get:function(){return fake}});var f2={getItem:function(){return null},setItem:function(){},removeItem:function(){},clear:function(){},key:function(){return null},get length(){return 0}};Object.defineProperty(window,"sessionStorage",{configurable:true,get:function(){return f2}});}catch(e){window.__lsErr=String(e)}})();</scr' +
      "ipt>"
    );
  }

  function injectHead(html, origin, prelude) {
    const baseTag = '<base href="' + origin + '/">';
    if (html.indexOf("<head>") >= 0) {
      return html.replace("<head>", () => "<head>" + baseTag + prelude);
    }
    return html.replace(/<head[^>]*>/i, (m) => m + baseTag + prelude);
  }

  function formatOfflineResult(result, tick, now, options) {
    const res = result || {};
    const ev = res.events || [];
    const sh = res.shinies || [];
    const lg = res.legends || [];
    const gems = res.gems || [];
    const opts = options || {};
    const curTick = +(opts.curTick || 0);
    const items = [];
    let first = null;

    const considerFirst = (cand) => {
      if (!cand || !Number.isFinite(+cand.at)) return;
      if (!first) first = cand;
    };

    if (res.emptyTeam) {
      items.push({
        kind: "warn",
        text: "当前出战队伍为空 · 离线挂机不会推进（需至少上阵 1 只宝可梦）",
        sub: "请先在游戏内编入至少 1 只宝可梦并等待保存，再重新同步存档测算。"
      });
      return {
        statusText: "预测 · 战斗种子 " + fmtClock(tick) + "（当前存档估算）",
        items,
        lines: items.map((x) => x.text),
        recommendedAt: 0,
        shifted: 0
      };
    }

    const hitItems = [];
    const secondaryItems = [];

    if (res.eliteFreeze) {
      hitItems.push({
        kind: "warn",
        text:
          (res.eliteFreezeKind === "league" ? "当前处于联盟精英战中" : "当前处于传说精英战中") +
          " · 离线 ≤15 分钟会冻结进度，超过 15 分钟将自动退出并改按野外结算",
        sub: "精英 I–V 与联盟精英战不参与离线推进，下方建议进游戏时间已自动计入 15 分钟冻结阈值。"
      });
    }

    for (let a = 0; a < sh.length && a < 3; a++) {
      const s1 = sh[a];
      const sLg = s1.tag === "legend" || s1.tag === "raid";
      hitItems.push({
        kind: sLg ? "shiny-legend" : "shiny",
        text: (sLg ? "★ 异色神兽 " : "★ 异色 ") + s1.name + " · 离线 " + Math.floor(s1.at / 60000) + " 分（" + fmtClock(tick + s1.at) + "）"
      });
      considerFirst(s1);
    }

    let lgShown = 0;
    for (let b = 0; b < lg.length && lgShown < 3; b++) {
      if (lg[b].shiny) continue;
      hitItems.push({
        kind: "legend",
        text: "◆ 普通神兽 " + lg[b].name + " · 离线 " + Math.floor(lg[b].at / 60000) + " 分（" + fmtClock(tick + lg[b].at) + "）"
      });
      considerFirst(lg[b]);
      lgShown++;
    }

    // Active Raid or Legend Zone completion (including duplicate legendaries auto-converted to candy)
    const hasRaidClear = !!(res.raid && res.raid.caught);
    const hasZoneClear = !!(res.legendZone && res.legendZone.caught);
    if (hasRaidClear && !lg.some((x) => x.id === res.raid.id)) {
      const rAt = Number.isFinite(+res.raid.at) ? +res.raid.at : 0;
      hitItems.push({
        kind: "legend",
        text: "◆ 团体战通关 " + res.raid.name + " · 离线 " + Math.floor(rAt / 60000) + " 分（" + fmtClock(tick + rAt) + "）",
        sub: "离线结算判定通关；已拥有的重复神兽会自动转为对应糖果。"
      });
      considerFirst({ at: rAt, id: res.raid.id, name: res.raid.name });
    }
    if (hasZoneClear && !lg.some((x) => x.id === res.legendZone.id)) {
      const zAt = Number.isFinite(+res.legendZone.at) ? +res.legendZone.at : 0;
      const isShinyZone = !!res.legendZone.shiny;
      hitItems.push({
        kind: isShinyZone ? "shiny-legend" : "legend",
        text:
          (isShinyZone ? "★ 异色传说区域通关 " : "◆ 传说区域通关 ") +
          res.legendZone.name +
          " · 离线 " +
          Math.floor(zAt / 60000) +
          " 分（" +
          fmtClock(tick + zAt) +
          "）",
        sub: "离线结算判定通关；已拥有的重复神兽会自动转为对应糖果。"
      });
      considerFirst({ at: zAt, id: res.legendZone.id, name: res.legendZone.name });
    }
    if (res.legendZone && res.legendZone.full) {
      hitItems.push({
        kind: "rare",
        text: "◆ 章节超级石已集齐 " + res.legendZone.name + "（普通与异色石均已获得，自动退出）"
      });
    } else if (res.legendZone && res.legendZone.shut && !hasZoneClear) {
      secondaryItems.push({
        kind: "warn",
        text: "⚠ 传说/世界首领区域已关闭 · " + res.legendZone.name
      });
    }
    if (res.door) {
      secondaryItems.push({
        kind: "zone",
        text: "🔓 离线触发谜题开门 · " + String(res.door)
      });
    }

    for (let gi = 0; gi < gems.length && gi < 3; gi++) {
      const gm = gems[gi];
      const gAt = Number.isFinite(+gm.at) ? +gm.at : 0;
      hitItems.push({
        kind: gm.shiny ? "shiny" : "rare",
        text: (gm.shiny ? "★ 异色进化石 " : "◆ 超级进化石 ") + gm.name + " · 离线 " + Math.floor(gAt / 60000) + " 分（" + fmtClock(tick + gAt) + "）"
      });
      considerFirst(gm);
    }

    if (+res.shinyFled > 0) {
      const fledMin = Number.isFinite(+res.firstFledAt) ? "（首次离线 " + Math.floor(res.firstFledAt / 60000) + " 分）" : "";
      hitItems.push({
        kind: "warn",
        text: "⚠ 有 " + res.shinyFled + " 只野生异色未能抓获逃跑" + fledMin + " · 挂机前请补充金色蔓莓果",
        sub: "野生异色捕获失败会直接逃跑，备足金色蔓莓果可显著提高捕获率。"
      });
    }
    if (+res.shinyFull > 0) {
      const fullMin = Number.isFinite(+res.firstFullAt) ? "（首次离线 " + Math.floor(res.firstFullAt / 60000) + " 分）" : "";
      hitItems.push({
        kind: "warn",
        text: "⚠ 有 " + res.shinyFull + " 只野生异色因 PC 仓库已满错过" + fullMin + " · 请先腾出空位",
        sub: "PC 满格时野生异色无法入库，清理出空位后保存并重新同步即可。"
      });
    }

    if (!lg.length && !hasRaidClear && !hasZoneClear) {
      const hitStepCap = res.done === false && !res.early;
      const truncSuffix = hitStepCap ? "（已达 20 万步上限提前结束）" : "";
      if ((res.captures || 0) > 0) {
        hitItems.push({
          kind: "empty",
          text: "本次 8 小时未命中神兽（共捕获 " + res.captures + " 只）" + truncSuffix,
          sub: hitStepCap
            ? "模拟已达 20 万步上限提前结束，未推演满 8 小时，可参考顶部模拟统计与下方捕获明细。"
            : "窗口期内仅触发普通捕获，可查看下方捕获明细，或切换路线 / 团本后重算。"
        });
      } else if ((res.battles || 0) > 0) {
        hitItems.push({
          kind: "empty",
          text: "本次 8 小时未命中神兽及捕获（实战 " + res.battles + " 场）" + truncSuffix,
          sub:
            (hitStepCap ? "模拟已达 20 万步上限提前结束，未推演满 8 小时。" : "") +
            "若在打神兽/团本，投球按 bossN 固定序列判定，刷 lastTick 不改命中球数。可实战投球推进 bossN，在支持树果加成的玩法中用金色蔓莓果提高单球捕获率，或切换目标重算。"
        });
      } else {
        hitItems.push({
          kind: "warn",
          text: "模拟未推进 · 当前存档不在可离线挂机的路线或玩法中",
          sub: "请先在游戏内切到野外路线、团本或对战塔并等待自动保存，再同步重算。"
        });
      }
    }

    let rareShown = 0;
    for (let r = 0; r < ev.length && rareShown < 2; r++) {
      const e2 = ev[r];
      if (e2.shiny) continue;
      if (e2.tag === "legend" || e2.tag === "raid") continue;
      secondaryItems.push({
        kind: "rare",
        text: "稀有 " + e2.name + " · 离线 " + Math.floor(e2.at / 60000) + " 分（" + fmtClock(tick + e2.at) + "）"
      });
      considerFirst(e2);
      rareShown++;
    }

    if (res.tower) {
      const tw = res.tower;
      const twTitle = tw.kind === "candy" ? "糖果工厂" : "对战塔";
      const gotParts = (tw.got || []).map((g) => "+" + g.n + " " + g.name);
      const gotSuffix = gotParts.length ? " · 战利品 " + gotParts.join("、") : "";
      const twState = tw.week
        ? " · 跨周重置结算于第 " + tw.floor + " 层"
        : tw.ended
          ? " · 离线止步第 " + tw.floor + " 层" + (tw.floors ? "（+" + tw.floors + " 层）" : "")
          : " · 推进至第 " + tw.floor + " 层（+" + tw.floors + " 层）";
      const twSub = tw.week
        ? "本次 8 小时跨过每周重置点，仅结算至重置前层数。"
        : tw.kind === "candy"
          ? "支持离线自动爬塔与掉落结算，战败后停在该层不再上爬。"
          : "支持离线自动爬塔，中途战败后后续离线时间将不再继续上爬。";
      secondaryItems.push({
        kind: "zone",
        text: twTitle + twState + gotSuffix,
        sub: twSub
      });
    }

    if (res.pension && (res.pension.candies > 0 || res.pension.eggs > 0 || (res.pension.supports && res.pension.supports.length))) {
      const p = res.pension;
      const parts = [];
      if (p.candies > 0) parts.push("+" + Number(p.candies).toLocaleString("en-US") + " 颗糖果");
      if (p.eggs > 0) {
        let eggTxt = "产蛋 " + p.eggs + " 枚" + (p.twinEggs > 0 ? "（含双胞胎 +" + p.twinEggs + "）" : "");
        if (p.shinyEggs > 0) {
          eggTxt += "（★ 含异色蛋 " + p.shinyEggs + " 枚" + (p.eggNames && p.eggNames.length ? "：" + p.eggNames.join("、") : "") + "）";
        } else if (p.eggNames && p.eggNames.length) {
          eggTxt += "（" + p.eggNames.join("、") + "）";
        }
        parts.push(eggTxt);
      }
      if (p.supports && p.supports.length) {
        parts.push("支援产出：" + p.supports.join("、"));
      }
      secondaryItems.push({
        kind: p.shinyEggs > 0 ? "shiny" : "meta",
        text: "培育屋（8h 预估）· " + parts.join(" · "),
        sub:
          p.shinyEggs > 0
            ? "按离线时长固定序列产糖产蛋（含闪百变倍率、双胞胎与支援产出），★ 异色蛋挂满重进即可领取。"
            : "按离线时长固定序列推进产糖、产蛋与支援产出。"
      });
    }

    if (res.zones && res.zones.length) {
      const shownZones = Math.min(res.zones.length, 2);
      for (let zi2 = 0; zi2 < shownZones; zi2++) {
        const z2 = res.zones[zi2];
        const pityParts = [];
        if (z2.mega && Number.isFinite(+z2.odds) && +z2.odds > 0) {
          pityParts.push("捕获率 " + (+z2.odds * 100).toFixed(1) + "%");
        }
        if (z2.mega && Number.isFinite(+z2.chromaOdds) && +z2.chromaOdds > 0 && +z2.chromaOdds !== +z2.odds) {
          pityParts.push("异色 " + (+z2.chromaOdds * 100).toFixed(1) + "%");
        }
        const zoneItem = {
          kind: "zone",
          text:
            "传说区域 · " +
            z2.name +
            "（" +
            (z2.can ? "当前可打" : "暂未开放") +
            (z2.tries ? " · 第 " + z2.tries + " 次尝试" : "") +
            (pityParts.length ? " · " + pityParts.join("/") : "") +
            "）"
        };
        if (zi2 === shownZones - 1) {
          zoneItem.sub =
            "普通/异色抓取与超级团本支持离线推进。投球按 bossN 固定序列判定，刷 lastTick 不改命中球数。" +
            "常规神兽普通捕获累计失败满 250 球后，下一球起每球 +0.1% 保底。常规异色抓取固定 1%，无保底。" +
            "周二超级团本普通、异色各自累计失败满 250 次后，下一次起每次 +0.1% 保底，跨周二保留。" +
            "神兽精英 I–V 需在线挑战，离线 ≤15 分钟冻结，超 15 分钟自动退出并按野外结算。";
        }
        secondaryItems.push(zoneItem);
      }
    }

    // 1) Pin simulation stats summary at the very top
    if (res.steps || res.battles || res.captures) {
      const stepNum = +(res.steps || 0);
      const battleNum = +(res.battles || 0);
      const capNum = +(res.captures || 0);
      const wallSec = ((res.wallMs || 0) / 1000).toFixed(1);
      let spanLabel = "";
      if (res.early) {
        const stopAt =
          first && Number.isFinite(+first.at) && +first.at >= 0
            ? +first.at
            : res.elapsed != null && res.elapsed !== "" && Number.isFinite(+res.elapsed) && +res.elapsed >= 0
              ? +res.elapsed
              : null;
        spanLabel =
          stopAt != null
            ? "离线推进 " + fmtDuration(stopAt) + "（快速模式命中即停）"
            : "快速模式命中即停";
      } else if (res.done === false) {
        const covAt =
          res.elapsed != null && res.elapsed !== "" && Number.isFinite(+res.elapsed) && +res.elapsed > 0
            ? +res.elapsed
            : null;
        spanLabel =
          covAt != null
            ? "推演至 20 万步上限（已覆盖 " + fmtDuration(covAt) + "）"
            : "推演至 20 万步上限";
      } else if (res.done === true) {
        const covAt =
          res.elapsed != null && res.elapsed !== "" && Number.isFinite(+res.elapsed) && +res.elapsed > 0
            ? +res.elapsed
            : HORIZON_MS;
        spanLabel = covAt >= HORIZON_MS - 60000 ? "完整推演 8 小时" : "离线推进 " + fmtDuration(covAt);
      } else if (res.elapsed != null && res.elapsed !== "" && Number.isFinite(+res.elapsed) && +res.elapsed > 0) {
        spanLabel = "离线推进 " + fmtDuration(+res.elapsed);
      }
      const spanPart = spanLabel ? " · " + spanLabel : "";
      items.push({
        kind: "stats",
        text:
          "模拟统计" +
          spanPart +
          " · 实战 " +
          battleNum +
          " 场 · 捕获 " +
          capNum +
          " 只 · 本机用时 " +
          wallSec +
          " 秒",
        sub:
          "引擎推演 " +
          stepNum.toLocaleString("en-US") +
          " 步（状态帧上限 20 万步）。实战场次统计模拟获胜次数，投球次数另计。本机用时为测算耗时。"
      });
    }

    // 2) Core hits & warnings
    for (let hi = 0; hi < hitItems.length; hi++) items.push(hitItems[hi]);

    // 3) Actionable re-entry timing right under core hits
    let recommendedAt = 0;
    let shifted = 0;
    if (first) {
      const when = tick + first.at;
      const minFreezeAt = res.eliteFreeze ? tick + ELITE_FREEZE_MS + BUFFER_MS : tick + COLD_START_MIN_MS;
      const maxCapAt = tick + HORIZON_MS;
      const freezeClamped = res.eliteFreeze && when + BUFFER_MS < minFreezeAt;
      recommendedAt = Math.max(when + BUFFER_MS, minFreezeAt);
      let capNote = "";
      let hitCap = false;
      if (recommendedAt > maxCapAt) {
        hitCap = true;
        recommendedAt = Math.max(Math.min(when + COLD_START_MIN_MS, maxCapAt), Math.min(recommendedAt, maxCapAt));
        capNote = "（离线结算封顶 8 小时，请勿晚于 " + fmtClock(maxCapAt).slice(0, 5) + " 重进）";
      } else if (freezeClamped) {
        capNote = "（已计入 15 分钟冻结阈值，早进不会结算）";
      }
      const left = recommendedAt - now;
      if (left <= 0) {
        items.push({
          kind: "timing-ready",
          text: "已到建议时间 · 现在重新打开或刷新游戏即可结算" + capNote,
          sub: hitCap
            ? "已越过目标节点，但单次离线封顶 8 小时，请尽快重进结算以免截断偏移。"
            : "已越过目标节点与 +3 分钟防误差缓冲；若游戏页仍开着，刷新一次即可触发结算。"
        });
      } else {
        items.push({
          kind: "timing",
          text:
            "还差约 " +
            Math.ceil(left / 60000) +
            " 分 · 建议 " +
            fmtClock(recommendedAt).slice(0, 5) +
            " 后再进游戏" +
            (capNote || "（含 3 分钟缓冲，宁晚勿早）"),
          sub: hitCap
            ? "目标临近 8 小时离线封顶，请勿早于目标节点、也勿晚于上限时间重进。"
            : freezeClamped
              ? "已计入精英/联盟 15 分钟冻结阈值与 +3 分钟缓冲，等待期间请保持关闭游戏。"
              : "等待期间请保持关闭游戏，早进会错过本次节点；+3 分钟缓冲用于抵消时钟误差。"
        });
      }
      if (curTick > tick + 5000) {
        shifted = curTick - tick;
        items.push({
          kind: "shift",
          text:
            "存档已推进至 " +
            fmtClock(curTick) +
            "（+" +
            Math.round(shifted / 60000) +
            " 分）· 实际建议 " +
            fmtClock(recommendedAt + shifted).slice(0, 5) +
            " 后再进",
          sub: "检测到最新同步时间晚于测算锚点；若期间换过路线、用过道具或打过战斗，请点「现在就算」重算。"
        });
      }
      items.push({
        kind: "meta",
        text: "时间锚点 " + fmtClock(tick) + " · 存档上次保存时间",
        sub: "神兽/团本投球按 bossN 固定序列（bosscatch）判定。刷新 lastTick 仅重随战斗与步进的随机起点，不改变第几球抓获。继续游玩后请重新同步测算。"
      });
    }

    // 4) Capture breakdown
    if (res.allCaps && res.allCaps.length) {
      const det = [];
      const shownCount = Math.min(res.allCaps.length, 6);
      const totalCaps = Math.max(res.allCaps.length, +res.captures || 0);
      const hasTick = Number.isFinite(+tick) && +tick > 0;
      for (let ai = 0; ai < shownCount; ai++) {
        const ac = res.allCaps[ai] || {};
        const nm = String(ac.name || (ac.id != null ? "#" + ac.id : "未知"));
        const shinyLabel = ac.shiny ? " ★异色" : "";
        const whereLabel = formatWhereLabel(ac.where);
        const hasAt = ac.at != null && ac.at !== "" && Number.isFinite(+ac.at) && +ac.at >= 0;
        const atPart = hasAt
          ? "（离线 " +
            Math.floor(+ac.at / 60000) +
            " 分" +
            (hasTick ? " / " + fmtClock(tick + +ac.at).slice(0, 5) : "") +
            "）"
          : "";
        det.push(nm + shinyLabel + " · " + whereLabel + atPart);
      }
      const countLabel =
        shownCount < totalCaps
          ? "共 " + totalCaps + " 只，展示前 " + shownCount + " 只"
          : "共 " + totalCaps + " 只";
      items.push({
        kind: "detail",
        text: "捕获明细（" + countLabel + "）· " + det.join("；"),
        sub: "格式为「宝可梦 · 来源玩法/路线（预计抓获节点）」；已拥有的重复神兽离线抓获会自动转为对应糖果。"
      });
    }

    // 5) Fast-mode reminder
    if (res.early) {
      items.push({
        kind: "meta",
        text: "快速模式已提前停止 · 剩余 8 小时内可能还有其他收益",
        sub: "想看满 8 小时全部异色、神兽、进化石、蛋闪与爬塔结果，取消勾选「快速模式」后重算即可。"
      });
    }

    // 6) Secondary yields & zone status (rare, tower, pension, legendary zones)
    for (let si = 0; si < secondaryItems.length; si++) items.push(secondaryItems[si]);

    return {
      statusText: "预测 · 战斗种子 " + fmtClock(tick) + "（当前存档估算）",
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

  const alertState = {
    armed: false,
    targetAt: 0,
    fired: false,
    origTitle: "",
    hitLabel: ""
  };

  function fmtCountdownHMS(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
      : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function playAlertChime() {
    try {
      const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return false;
      const ctx = new AC();
      const now = ctx.currentTime;
      const notes = [880, 1174.66];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.16);
        gain.gain.setValueAtTime(0.001, now + i * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.16 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.16);
        osc.stop(now + i * 0.16 + 0.3);
      });
      setTimeout(() => { try { ctx.close(); } catch (_) {} }, 900);
      return true;
    } catch (_) {
      return false;
    }
  }

  function restoreDocTitle() {
    if (typeof document !== "undefined" && alertState.origTitle) {
      document.title = alertState.origTitle;
    }
  }

  function disarmAlert() {
    alertState.armed = false;
    alertState.targetAt = 0;
    alertState.fired = false;
    alertState.hitLabel = "";
    restoreDocTitle();
  }

  function armAlert(targetAt, hitLabel) {
    if (!Number.isFinite(targetAt) || targetAt <= 0) return false;
    if (typeof document !== "undefined" && !alertState.origTitle) {
      alertState.origTitle = document.title;
    }
    alertState.armed = true;
    alertState.targetAt = targetAt;
    alertState.fired = false;
    alertState.hitLabel = String(hitLabel || "离线目标节点");
    try {
      if (typeof Notification !== "undefined" && Notification.permission === "default" && typeof Notification.requestPermission === "function") {
        Notification.requestPermission().catch(() => {});
      }
    } catch (_) {}
    render();
    return true;
  }

  function fireOfflineAlert() {
    if (alertState.fired) return;
    alertState.fired = true;
    playAlertChime();
    const title = "Poke'Catch 离线预测已到点！";
    const body = `${alertState.hitLabel} 已越过 +3 分钟缓冲，现在可以重新打开游戏结算。`;
    let sentExtNotif = false;
    try {
      if (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.sendMessage === "function") {
        chrome.runtime.sendMessage({ type: "PCG_OFFLINE_NOTIFY", title, message: body }, () => {
          void chrome.runtime.lastError;
        });
        sentExtNotif = true;
      }
    } catch (_) {}
    if (!sentExtNotif) {
      try {
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          new Notification(title, { body });
        }
      } catch (_) {}
    }
    if (typeof document !== "undefined") {
      document.title = "🔔 已到点可进游戏 · Poke'Catch";
    }
  }

  function renderAlertBar(formatted, now) {
    const bar = el("offpred-alert-bar");
    if (!bar) return;
    const targetAt = formatted && formatted.recommendedAt > 0
      ? formatted.recommendedAt + (formatted.shifted || 0)
      : 0;
    if (state.phase !== "done" || !targetAt) {
      bar.hidden = true;
      bar.innerHTML = "";
      if (alertState.armed) disarmAlert();
      return;
    }
    const remMs = targetAt - now;
    const ready = remMs <= 0;
    const hitItem = (formatted.items || []).find(x => ["shiny-legend", "shiny", "legend", "rare", "gem"].includes(x.kind));
    const hitLabel = hitItem ? hitItem.text.split(" · ")[0] : "离线目标节点";

    if (alertState.armed) {
      if (ready && !alertState.fired) {
        alertState.hitLabel = hitLabel;
        fireOfflineAlert();
      } else if (!ready && typeof document !== "undefined") {
        document.title = `⏱ ${fmtCountdownHMS(remMs)} · 建议 ${fmtClock(targetAt).slice(0, 5)} 进游戏 | Poke'Catch`;
      }
    }

    const notifSupported = typeof Notification !== "undefined";
    const notifStatus = !notifSupported
      ? "当前浏览器不支持桌面弹窗，将使用提示音 + 标题栏提醒"
      : Notification.permission === "granted"
        ? "已获桌面通知权限 · 到点将弹窗 + 响铃提醒"
        : Notification.permission === "denied"
          ? "桌面通知被拦截 · 将使用提示音 + 标题栏提醒"
          : "点击开启后可授权桌面弹窗，同时支持提示音与标题栏倒计时";

    bar.hidden = false;
    bar.className = "offpred-alert-bar" + (ready ? " is-ready" : "");
    bar.replaceChildren();

    const info = document.createElement("div");
    info.className = "offpred-alert-info";
    const main = document.createElement("div");
    main.className = "offpred-alert-main";
    main.textContent = ready
      ? `🔔 已到建议进游戏时间（${fmtClock(targetAt).slice(0, 5)}）· 现在重进或刷新即可结算`
      : `⏱ 距建议进游戏时间 ${fmtClock(targetAt).slice(0, 5)} 还剩 ${fmtCountdownHMS(remMs)}`;
    const sub = document.createElement("div");
    sub.className = "offpred-alert-sub";
    sub.textContent = alertState.armed
      ? (ready ? "已触发到点提醒（可点右侧取消恢复页面标题）。" : `提醒已开启 · 目标：${hitLabel} · ${notifStatus}`)
      : `挂在后台无需盯表 · ${notifStatus}`;
    info.appendChild(main);
    info.appendChild(sub);

    const acts = document.createElement("div");
    acts.className = "offpred-alert-actions";
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "offpred-alert-btn" + (alertState.armed ? " is-armed" : "");
    toggleBtn.dataset.offpredAlertToggle = "1";
    toggleBtn.dataset.targetAt = String(targetAt);
    toggleBtn.dataset.hitLabel = hitLabel;
    toggleBtn.textContent = alertState.armed
      ? (ready ? "✓ 已提醒 · 恢复标题" : "🔕 取消到点提醒")
      : (ready ? "🔊 播报提示音" : "🔔 开启到点提醒");
    acts.appendChild(toggleBtn);

    if (alertState.armed && !ready) {
      const testBtn = document.createElement("button");
      testBtn.type = "button";
      testBtn.className = "offpred-alert-btn is-secondary";
      testBtn.dataset.offpredAlertChime = "1";
      testBtn.textContent = "🔊 试听提示音";
      acts.appendChild(testBtn);
    }

    bar.appendChild(info);
    bar.appendChild(acts);
  }
  let activeJob = null;
  let activeFrame = null;

  // MV3 Extension Sandbox Adapter state (never used on https:// GitHub Pages or local http web)
  const bundleCodeCache = new Map();
  let sandboxFrame = null;
  let sandboxFrameUrl = "";
  let sandboxReady = false;
  let sandboxListenerBound = false;
  let sandboxReqSeq = 0;
  let activeSandboxRun = null;
  let sandboxReadyWaiters = [];

  function isExtensionPage() {
    return (
      (typeof location !== "undefined" && location.protocol === "chrome-extension:") ||
      Boolean(typeof window !== "undefined" && window.__POKECATCH_EXT_SANDBOX_URL)
    );
  }

  function getSandboxUrl() {
    return (typeof window !== "undefined" && window.__POKECATCH_EXT_SANDBOX_URL) || "offline-sandbox.html";
  }

  function resolveBundleUrl(raw, baseOrigin) {
    if (!raw) return "";
    try {
      return new URL(raw, (baseOrigin || GAME_ORIGIN) + "/").href;
    } catch (_) {
      return raw;
    }
  }

  function extractBundleUrls(sourceText, baseOrigin) {
    const src = String(sourceText || "");
    const origin = baseOrigin || GAME_ORIGIN;
    const appMatch = src.match(/(?:https?:\/\/[^"'\s<>]+)?\/?bundle\/(app\.[0-9a-f]+\.js)(?:[?#][^"'\s<>]*)?/i);
    const langMatch = src.match(/(?:https?:\/\/[^"'\s<>]+)?\/?bundle\/(lang-zh-Hans\.[0-9a-f]+\.js)(?:[?#][^"'\s<>]*)?/i);
    let langUrl = langMatch ? resolveBundleUrl(langMatch[0], origin) : "";
    let langBundle = langMatch ? langMatch[1] : "";
    if (!langUrl) {
      const zhMapMatch = src.match(/"zh-Hans"\s*:\s*\[\s*"([^"]+)"/);
      if (zhMapMatch && zhMapMatch[1]) {
        langUrl = resolveBundleUrl(zhMapMatch[1], origin);
        const bn = langUrl.match(/\/(lang-zh-Hans\.[0-9a-f]+\.js)(?:[?#]|$)/i);
        langBundle = bn ? bn[1] : "lang-zh-Hans.js";
      }
    }
    const bootMatch = src.match(/<script[^>]+src=["']([^"']*boot(?:\.[0-9a-f]+)?\.js(?:\?[^"']*)?)["']/i);
    return {
      appUrl: appMatch ? resolveBundleUrl(appMatch[0], origin) : "",
      appBundle: appMatch ? appMatch[1] : "",
      langUrl,
      langBundle,
      bootUrl: bootMatch ? resolveBundleUrl(bootMatch[1], origin) : ""
    };
  }

  function looksLikeHtmlDoc(resp, text) {
    const ct = resp && resp.headers && typeof resp.headers.get === "function" ? String(resp.headers.get("content-type") || "") : "";
    return /text\/html/i.test(ct) || /^\s*<(!doctype|html)/i.test(String(text || ""));
  }

  async function fetchTextChecked(url, options) {
    const opts = options || {};
    const resp = await fetch(url, opts.noStore ? { cache: "no-store" } : {});
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    const text = await resp.text();
    if (opts.expectJs && looksLikeHtmlDoc(resp, text)) {
      throw new Error("CDN 返回了网页而非脚本：" + url);
    }
    return text;
  }

  async function fetchBundleCodeWithFallback(url, bundleName) {
    if (bundleName && bundleCodeCache.has(bundleName)) {
      return bundleCodeCache.get(bundleName);
    }
    const urls = [url];
    try {
      const parsedUrl = new URL(url);
      for (let i = 0; i < GAME_MIRRORS.length; i++) {
        const m = GAME_MIRRORS[i];
        if (m !== parsedUrl.origin) urls.push(m + parsedUrl.pathname);
      }
    } catch (_) {}

    let lastErr = null;
    for (let i = 0; i < urls.length; i++) {
      try {
        const code = await fetchTextChecked(urls[i], { expectJs: true, noStore: i > 0 });
        if (bundleName) bundleCodeCache.set(bundleName, code);
        return code;
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error("无法下载游戏脚本：" + url);
  }

  async function fetchGameBundles() {
    let html = "";
    let activeOrigin = GAME_ORIGIN;
    let lastErr = null;
    for (let i = 0; i < GAME_MIRRORS.length; i++) {
      const origin = GAME_MIRRORS[i];
      try {
        html = await fetchTextChecked(origin + "/", { noStore: true });
        activeOrigin = origin;
        break;
      } catch (e) {
        lastErr = e;
      }
    }
    if (!html) {
      throw new Error("无法获取游戏引擎（" + ((lastErr && lastErr.message) || lastErr) + "），请确认网络可访问 pokecatch-online.app");
    }

    let info = extractBundleUrls(html, activeOrigin);
    if (!info.appUrl || !info.langUrl) {
      const bootUrl = info.bootUrl || activeOrigin + "/boot.js";
      try {
        const bootJs = await fetchTextChecked(bootUrl, { expectJs: true, noStore: true });
        const fromBoot = extractBundleUrls(bootJs, activeOrigin);
        if (!info.appUrl && fromBoot.appUrl) {
          info.appUrl = fromBoot.appUrl;
          info.appBundle = fromBoot.appBundle;
        }
        if (!info.langUrl && fromBoot.langUrl) {
          info.langUrl = fromBoot.langUrl;
          info.langBundle = fromBoot.langBundle;
        }
      } catch (e) {
        if (!info.appUrl) {
          throw new Error("无法读取游戏启动清单（" + ((e && e.message) || e) + "）");
        }
      }
    }

    if (!info.appUrl) {
      throw new Error("未在游戏页面或 boot.js 中找到主引擎脚本（bundle/app.*.js）");
    }

    const [appCode, langCode] = await Promise.all([
      fetchBundleCodeWithFallback(info.appUrl, info.appBundle),
      info.langUrl ? fetchBundleCodeWithFallback(info.langUrl, info.langBundle).catch(() => "") : Promise.resolve("")
    ]);

    return {
      appCode,
      langCode,
      appBundle: info.appBundle || "app.js",
      langBundle: info.langBundle || ""
    };
  }

  function clearBundleCache() {
    bundleCodeCache.clear();
  }

  function resetSandboxRunWatchdog(run) {
    if (!run) return;
    if (run.timer) clearTimeout(run.timer);
    run.timer = setTimeout(() => {
      if (activeSandboxRun !== run) return;
      activeSandboxRun = null;
      run.reject(new Error("离线预测沙盒执行超时"));
    }, SANDBOX_IDLE_TIMEOUT_MS);
  }

  function handleSandboxMessage(event) {
    if (!sandboxFrame || !event || event.source !== sandboxFrame.contentWindow) return;
    const msg = event.data;
    if (!msg || typeof msg !== "object" || typeof msg.type !== "string") return;

    if (msg.type === SANDBOX_PROTOCOL.READY) {
      sandboxReady = true;
      const waiters = sandboxReadyWaiters;
      sandboxReadyWaiters = [];
      for (let i = 0; i < waiters.length; i++) {
        waiters[i].resolve();
      }
      return;
    }

    if (msg.type === SANDBOX_PROTOCOL.PROGRESS) {
      const run = activeSandboxRun;
      if (run && msg.reqId === run.reqId) {
        resetSandboxRunWatchdog(run);
        if (typeof run.onProgress === "function") {
          run.onProgress(msg);
        }
      }
      return;
    }

    if (msg.type === SANDBOX_PROTOCOL.RESULT) {
      const run = activeSandboxRun;
      if (run && msg.reqId === run.reqId) {
        if (run.timer) clearTimeout(run.timer);
        activeSandboxRun = null;
        if (msg.ok) {
          run.resolve(msg.result);
        } else {
          run.reject(new Error(String(msg.error || "离线预测沙盒执行失败")));
        }
      }
    }
  }

  function bindSandboxMessageListener() {
    if (sandboxListenerBound || typeof window === "undefined") return;
    sandboxListenerBound = true;
    window.addEventListener("message", handleSandboxMessage);
  }

  function cancelSandboxRun() {
    const run = activeSandboxRun;
    if (!run) return;
    if (run.timer) clearTimeout(run.timer);
    activeSandboxRun = null;
    try {
      if (sandboxFrame && sandboxFrame.contentWindow) {
        sandboxFrame.contentWindow.postMessage({ type: SANDBOX_PROTOCOL.CANCEL, reqId: run.reqId }, "*");
      }
    } catch (_) {}
    run.reject(new Error("aborted"));
  }

  function disposeSandbox() {
    cancelSandboxRun();
    const waiters = sandboxReadyWaiters;
    sandboxReadyWaiters = [];
    for (let i = 0; i < waiters.length; i++) {
      waiters[i].reject(new Error("aborted"));
    }
    if (sandboxFrame) {
      try {
        sandboxFrame.remove();
      } catch (_) {}
      sandboxFrame = null;
    }
    sandboxFrameUrl = "";
    sandboxReady = false;
  }

  function postSandboxPing(ifr) {
    try {
      if (ifr && ifr.contentWindow) {
        ifr.contentWindow.postMessage({ type: SANDBOX_PROTOCOL.PING }, "*");
      }
    } catch (_) {}
  }

  function ensureSandboxReady(timeoutMs) {
    bindSandboxMessageListener();
    const desiredUrl = getSandboxUrl();
    const connected = sandboxFrame && sandboxFrame.isConnected !== false;
    if (connected && sandboxFrameUrl === desiredUrl && sandboxReady) {
      return Promise.resolve(sandboxFrame);
    }

    if (!connected || sandboxFrameUrl !== desiredUrl) {
      if (sandboxFrame) {
        try {
          sandboxFrame.remove();
        } catch (_) {}
      }
      const ifr = document.createElement("iframe");
      ifr.id = "offline-sandbox-frame";
      ifr.setAttribute("aria-hidden", "true");
      ifr.style.cssText =
        "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;border:0;z-index:-1;";
      ifr.src = desiredUrl;
      ifr.addEventListener("load", () => postSandboxPing(ifr));
      document.body.appendChild(ifr);
      sandboxFrame = ifr;
      sandboxFrameUrl = desiredUrl;
      sandboxReady = false;
    }

    const waitMs = Number.isFinite(+timeoutMs) && +timeoutMs > 0 ? +timeoutMs : SANDBOX_READY_TIMEOUT_MS;
    return new Promise((resolve, reject) => {
      const waiter = {
        resolve: () => {
          clearTimeout(timer);
          clearInterval(pinger);
          resolve(sandboxFrame);
        },
        reject: (err) => {
          clearTimeout(timer);
          clearInterval(pinger);
          reject(err);
        }
      };
      const timer = setTimeout(() => {
        sandboxReadyWaiters = sandboxReadyWaiters.filter((w) => w !== waiter);
        clearInterval(pinger);
        reject(new Error("离线预测沙盒未响应（" + desiredUrl + "）"));
      }, waitMs);
      const pinger = setInterval(() => {
        if (sandboxReady) {
          waiter.resolve();
          return;
        }
        postSandboxPing(sandboxFrame);
      }, 300);
      sandboxReadyWaiters.push(waiter);
      postSandboxPing(sandboxFrame);
    });
  }

  async function runPredictionInSandbox(parsed, fastMode, my) {
    const bundles = await fetchGameBundles();
    if (my.aborted) throw new Error("aborted");

    const ifr = await ensureSandboxReady();
    if (my.aborted) throw new Error("aborted");

    const reqId = "offpred-" + (++sandboxReqSeq) + "-" + Date.now();
    const opts = {
      tick: parsed.tick,
      horizonMs: HORIZON_MS,
      maxSteps: MAX_STEPS,
      fastMode: Boolean(fastMode),
      yieldSliceMs: YIELD_SLICE_MS,
      appBundle: bundles.appBundle,
      langBundle: bundles.langBundle
    };

    return new Promise((resolve, reject) => {
      const run = {
        reqId,
        resolve,
        reject,
        timer: null,
        onProgress: (msg) => {
          if (my.aborted) return;
          if (typeof msg.progress === "number" && Number.isFinite(msg.progress)) {
            state.progress = Math.max(-1, Math.min(100, Math.round(msg.progress)));
            render();
          }
        }
      };
      activeSandboxRun = run;
      resetSandboxRunWatchdog(run);
      try {
        ifr.contentWindow.postMessage(
          {
            type: SANDBOX_PROTOCOL.RUN,
            reqId,
            appCode: bundles.appCode,
            langCode: bundles.langCode,
            saveJson: parsed.raw,
            opts
          },
          "*"
        );
      } catch (e) {
        if (run.timer) clearTimeout(run.timer);
        if (activeSandboxRun === run) activeSandboxRun = null;
        reject(e);
      }
    });
  }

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
    cancelSandboxRun();
    cleanupFrame();
    if (state.phase === "running") {
      state.phase = state.tick ? "ready" : "nosave";
      state.progress = -1;
      render();
    }
  }

  function syncSave(raw) {
    const parsed = extractSave(raw);
    if (!parsed) {
      if (state.phase !== "running" || !raw) {
        if (state.phase === "running") cancelJob();
        disarmAlert();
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

  const PROXY_SEAL_RE =
    /if\(([A-Za-z_$][\w$]*)\(([A-Za-z_$][\w$]*)\)\)return\s+([A-Za-z_$][\w$]*)\[\2\];\s*if\(\2===["']__seal["']\)return\s+([A-Za-z_$][\w$]*);/;

  function patchProxySealCode(code) {
    if (typeof code !== "string" || !code) return { code: String(code || ""), patched: false };
    let patched = false;
    const out = code.replace(PROXY_SEAL_RE, (_, hasFn, keyVar, tblVar) => {
      patched = true;
      return `if(${hasFn}(${keyVar}))return ${tblVar}[${keyVar}];if(${keyVar}==="__seal")return function(){};`;
    });
    return { code: out, patched };
  }

  function extractGameModules(w) {
    if (!w) return null;
    if (w.__pcgA) return w.__pcgA;

    const trySource = (getter) => {
      try {
        const adv0 = getter("Adventure");
        if (adv0 && typeof adv0.offline === "function") {
          const safeGet = (prop) => {
            try {
              return getter(prop);
            } catch (_) {
              return null;
            }
          };
          w.__pcgA = {
            Game: safeGet("Game"),
            Adventure: adv0,
            Clock: safeGet("Clock"),
            CONFIG: safeGet("CONFIG"),
            STORY: safeGet("STORY"),
            LegendZones: safeGet("LegendZones"),
            FORMS: safeGet("FORMS"),
            Mega: safeGet("Mega"),
            ITEM_NAMES: safeGet("ITEM_NAMES"),
            _t: safeGet("_t")
          };
          return w.__pcgA;
        }
      } catch (_) {}
      return null;
    };

    if (Array.isArray(w.__pcgP)) {
      for (let j = 0; j < w.__pcgP.length; j++) {
        const p = w.__pcgP[j];
        if (!p || (typeof p !== "object" && typeof p !== "function")) continue;
        const found = trySource((prop) => p[prop]);
        if (found) return found;
      }
    }

    if (Array.isArray(w.__pcgH)) {
      for (let j = 0; j < w.__pcgH.length; j++) {
        const h = w.__pcgH[j];
        if (!h || typeof h.get !== "function") continue;
        const found = trySource((prop) => h.get({}, prop));
        if (found) return found;
      }
    }

    return null;
  }

  function setPerfNow(perfObj, fn) {
    if (!perfObj) return false;
    try {
      perfObj.now = fn;
      if (perfObj.now === fn) return true;
    } catch (_) {}
    try {
      Object.defineProperty(perfObj, "now", { configurable: true, writable: true, value: fn });
      return perfObj.now === fn;
    } catch (_) {
      return false;
    }
  }

  function patchSimClock(w, targetNow, skew) {
    const safeSkew = Number.isFinite(+skew) ? +skew : 0;
    const origNow = w && w.Date && typeof w.Date.now === "function" ? w.Date.now : null;
    const perfObj = w && w.performance ? w.performance : null;
    const origPerfNow = perfObj && typeof perfObj.now === "function" ? perfObj.now : null;
    const hadOwnPerfNow = !!(perfObj && Object.prototype.hasOwnProperty.call(perfObj, "now"));
    const prevPcgNow = w ? w.__pcgNow : undefined;
    const prevPerfOffset = w ? w.__pcgPerfOffset : undefined;
    const prevPerfPin = w ? w.__pcgPerfPin : undefined;

    const desiredDateNow = targetNow - safeSkew;
    const beforeDateNow = origNow ? origNow.call(w.Date) : desiredDateNow;
    const deltaMs = desiredDateNow - beforeDateNow;
    const basePerf = origPerfNow ? origPerfNow.call(perfObj) : 0;
    const targetPerf = basePerf + deltaMs;

    if (w) {
      w.__pcgNow = targetNow;
      w.__pcgPerfOffset = (typeof prevPerfOffset === "number" ? prevPerfOffset : 0) + deltaMs;
      w.__pcgPerfPin = targetPerf;
    }
    if (w && w.Date && origNow) {
      w.Date.now = () => desiredDateNow;
    }
    let perfPatched = false;
    if (origPerfNow && !origPerfNow.__pcgSynced) {
      perfPatched = setPerfNow(perfObj, () => targetPerf);
    }

    let restored = false;
    return {
      deltaMs,
      desiredDateNow,
      targetPerf,
      restore() {
        if (restored) return;
        restored = true;
        if (w && w.Date && origNow) {
          w.Date.now = origNow;
        }
        if (w) {
          if (prevPcgNow === undefined) delete w.__pcgNow;
          else w.__pcgNow = prevPcgNow;
          if (prevPerfOffset === undefined) delete w.__pcgPerfOffset;
          else w.__pcgPerfOffset = prevPerfOffset;
          if (prevPerfPin === undefined) delete w.__pcgPerfPin;
          else w.__pcgPerfPin = prevPerfPin;
        }
        if (perfPatched && perfObj) {
          if (hadOwnPerfNow) {
            setPerfNow(perfObj, origPerfNow);
          } else {
            try {
              delete perfObj.now;
            } catch (_) {
              setPerfNow(perfObj, origPerfNow);
            }
            if (perfObj.now !== origPerfNow) {
              setPerfNow(perfObj, origPerfNow);
            }
          }
        }
      }
    };
  }

  async function buildSimFrame(raw, tick, job) {
    cleanupFrame();
    const future = JSON.parse(raw);
    const baseTick = Number.isFinite(+tick) && +tick > 0 ? +tick : +future.lastTick || Date.now();
    const targetNow = baseTick + HORIZON_MS;
    future.lastTick = targetNow + 3600 * 1000;
    const saveJson = JSON.stringify(future);

    let html;
    try {
      const resp = await fetch(GAME_ORIGIN + "/", { cache: "no-store", mode: "cors" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      html = await resp.text();
    } catch (e) {
      throw new Error("无法获取游戏引擎（" + ((e && e.message) || e) + "），请确认网络可访问 pokecatch-online.app");
    }

    if (job.aborted) throw new Error("aborted");
    const doc = injectHead(html, GAME_ORIGIN, buildPrelude(saveJson, targetNow));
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
        const mods = extractGameModules(w);
        if (mods && mods.Game && mods.Game.S) {
          A = mods;
          break;
        }
      } catch (_) {}
    }

    if (!A) {
      cleanupFrame(ifr);
      throw new Error("游戏引擎没加载出来");
    }

    try {
      if (A.Clock && typeof A.Clock.ready === "function") {
        await Promise.race([A.Clock.ready().catch(() => {}), sleep(300)]);
      }
    } catch (_) {}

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
    disarmAlert();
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
    let clockPatch = null;
    try {
      if (isExtensionPage()) {
        const fastEl = el("offpred-fast");
        const fastMode = fastEl ? !!fastEl.checked : true;
        const sandboxResult = await runPredictionInSandbox(parsed, fastMode, my);
        if (my.aborted) throw new Error("aborted");
        state.result = sandboxResult;
        state.phase = "done";
        activeJob = null;
        render();
        return;
      }

      eng = await buildSimFrame(parsed.raw, parsed.tick, my);
      if (my.aborted) throw new Error("aborted");

      const w = eng.w;
      const A = eng.A;
      const G = A.Game;
      const S = G.S;
      const OLD = parsed.tick;
      const t0 = performance.now();
      state.progress = 0;
      render();

      try {
        if (A.Adventure && typeof A.Adventure.ensure === "function") {
          A.Adventure.ensure();
        }
      } catch (_) {}

      let teamLen = 1;
      try {
        if (typeof G.teamMons === "function") {
          const tm = G.teamMons();
          if (Array.isArray(tm)) teamLen = tm.length;
        }
      } catch (_) {}

      if (teamLen === 0) {
        state.result = {
          emptyTeam: true,
          elapsed: 0,
          done: true,
          steps: 0,
          battles: 0,
          captures: 0,
          wallMs: Math.round(performance.now() - t0)
        };
        state.phase = "done";
        activeJob = null;
        render();
        return;
      }

      const isLg = (id) => {
        try {
          return !!G.isLegend(id);
        } catch (_) {
          return false;
        }
      };

      const advState = S.adv || {};
      const hasChromaOrMcap = !!(advState.zone && (advState.zone.chroma >= 1 || advState.zone.mcap));
      const eliteFreeze = !!(advState.league || (advState.zone && advState.zone.elite && !hasChromaOrMcap));
      const eliteFreezeKind = advState.league ? "league" : eliteFreeze ? "elite" : "";

      let zones = [];
      try {
        const LZ = A.LegendZones;
        const MR = A.MegaRaid;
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
          let odds = null;
          let chromaOdds = null;
          if (z0.mega && MR && typeof MR.odds === "function") {
            try {
              odds = MR.odds(z0.id, false);
              chromaOdds = MR.odds(z0.id, true);
            } catch (_) {}
          }
          zones.push({
            id: z0.id,
            name: monName(w, z0.id),
            zone: tr(w, String(z0.zone || "")),
            reg: String(z0.region || ""),
            can: canE,
            tries: att,
            mega: !!z0.mega,
            odds,
            chromaOdds
          });
        }
        zones.sort((x, y) => (y.can ? 1 : 0) - (x.can ? 1 : 0) || y.tries - x.tries);
        zones = zones.slice(0, 3);
      } catch (_) {
        zones = [];
      }

      S.lastTick = OLD;
      const targetNow = OLD + HORIZON_MS;
      const skew = (A.Clock && A.Clock.skew) || 0;
      clockPatch = patchSimClock(w, targetNow, skew);

      const adv = A.Adventure.offline(HORIZON_MS);
      const events = [];
      const shinies = [];
      const legends = [];
      const allCaps = [];
      const gems = [];
      const fastEl = el("offpred-fast");
      const fastMode = fastEl ? !!fastEl.checked : true;
      let prevLen = (adv.sum.captures || []).length;
      let prevGemsLen = (adv.sum.gems || []).length;
      let prevFled = +(adv.sum.shinyFled || 0);
      let prevFull = +(adv.sum.shinyFull || 0);
      let firstFledAt = null;
      let firstFullAt = null;
      let raidCaughtAt = null;
      const zid = S.adv && S.adv.zone ? S.adv.zone.id : null;
      let caughtAt = null;
      let n = 0;
      let lastYield = performance.now();

      while (!adv.done && n < MAX_STEPS) {
        adv.run(w.performance.now());
        n++;
        const at = Math.round(HORIZON_MS * adv.progress);

        const cp = adv.sum.captures || [];
        if (cp.length > prevLen) {
          for (let q = prevLen; q < cp.length; q++) {
            const c = cp[q] || {};
            const nm = monName(w, c.id);
            const tg = tagOf(c, nm, isLg, w);
            const whereZh = formatWhereLabel(tr(w, String(c.where || "")));
            allCaps.push({
              at,
              id: c.id,
              name: nm,
              shiny: !!c.shiny,
              where: whereZh,
              tag: tg
            });
            if (tg === "legend" || tg === "raid") {
              legends.push({ at, id: c.id, shiny: !!c.shiny, name: nm, tag: tg });
            }
            if (c.shiny) {
              shinies.push({ at, id: c.id, name: nm, tag: tg });
            }
            if (interesting(c, isLg, w)) {
              events.push({ at, id: c.id, shiny: !!c.shiny, name: nm, tag: tg });
            }
          }
          prevLen = cp.length;
        }

        const gm = adv.sum.gems || [];
        if (gm.length > prevGemsLen) {
          for (let gq = prevGemsLen; gq < gm.length; gq++) {
            const g0 = gm[gq] || {};
            const megaMonId =
              (A.Mega && A.Mega.byKey && A.Mega.byKey[g0.key] && A.Mega.byKey[g0.key].mega) || g0.id;
            gems.push({
              at,
              key: String(g0.key || ""),
              name: itemName(w, g0.key, megaMonId),
              shiny: !!g0.shiny,
              id: g0.id
            });
          }
          prevGemsLen = gm.length;
        }

        const curFled = +(adv.sum.shinyFled || 0);
        if (curFled > prevFled) {
          if (firstFledAt == null) firstFledAt = at;
          prevFled = curFled;
        }
        const curFull = +(adv.sum.shinyFull || 0);
        if (curFull > prevFull) {
          if (firstFullAt == null) firstFullAt = at;
          prevFull = curFull;
        }

        if (raidCaughtAt == null && adv.sum.raid && adv.sum.raid.caught) {
          raidCaughtAt = at;
        }
        if (caughtAt == null) {
          if (adv.sum.legend && adv.sum.legend.caught) {
            caughtAt = at;
          } else if (zid != null) {
            const zn = S.adv && S.adv.zone;
            const mc = S.elite && S.elite[zid] && S.elite[zid].mc;
            if ((zn && zn.won) || (mc && mc.caught)) caughtAt = at;
          }
        }

        if (fastMode && (legends.length > 0 || raidCaughtAt != null || (adv.sum.legend && adv.sum.legend.caught))) {
          break;
        }

        if ((n & 63) === 0) {
          if (my.aborted) throw new Error("aborted");
          const nowPerf = performance.now();
          if (nowPerf - lastYield >= YIELD_SLICE_MS) {
            lastYield = nowPerf;
            state.progress = Math.round(adv.progress * 100);
            render();
            await sleep(0);
            if (my.aborted) throw new Error("aborted");
          }
        }
      }

      if (my.aborted) throw new Error("aborted");

      const elapsed = Math.round(HORIZON_MS * adv.progress);

      let pension = null;
      try {
        if (typeof G.pensionTick === "function") {
          const C = A.CONFIG || {};
          const shinyLock = Array.isArray(C.PENSION && C.PENSION.SHINY_LOCK) ? C.PENSION.SHINY_LOCK : [490];
          const penEvs = G.pensionTick() || [];
          const candies = penEvs
            .filter((x) => x && x.type === "candy")
            .reduce((acc, x) => acc + (+x.n || 0), 0);
          const laidEggs = penEvs
            .filter((x) => x && x.type === "egg")
            .map((x) => x.egg)
            .filter(Boolean);
          const checkEggShiny = (item) => {
            if (!item || typeof item !== "object") return false;
            const locked = shinyLock.includes(+item.id);
            if (!locked && Number.isInteger(item.so)) return item.so === 1;
            if ("shiny" in item && item.shiny != null) return !!item.shiny;
            if (locked) return false;
            if (typeof G.eggRate === "function" && typeof G.fixedRoll === "function" && Number.isInteger(item.k)) {
              return G.fixedRoll("egg", item.k) < G.eggRate(item);
            }
            return false;
          };
          let totalEggs = 0;
          let twinEggs = 0;
          let shinyEggs = 0;
          const eggNames = [];
          for (let ei = 0; ei < laidEggs.length; ei++) {
            const eg = laidEggs[ei];
            totalEggs++;
            const egShiny = checkEggShiny(eg);
            if (egShiny) shinyEggs++;
            if (eg.id) eggNames.push(monName(w, eg.id) + (egShiny ? "闪" : ""));
            if (eg.two && typeof eg.two === "object") {
              totalEggs++;
              twinEggs++;
              const { two, so, sg, sig, bx, shiny, ...baseEg } = eg;
              const twEg = { ...baseEg, ...two };
              const twShiny = checkEggShiny(twEg);
              if (twShiny) shinyEggs++;
              const twId = twEg.id || eg.id;
              if (twId) eggNames.push(monName(w, twId) + (twShiny ? "闪" : "") + "(双)");
            }
          }
          const supBerries = {};
          const supFed = {};
          const supSweets = {};
          const supGeodes = {};
          let supMoney = 0;
          for (let pei = 0; pei < penEvs.length; pei++) {
            const ev0 = penEvs[pei];
            if (!ev0 || typeof ev0 !== "object") continue;
            if (ev0.type === "berry" && ev0.key) {
              supBerries[ev0.key] = (supBerries[ev0.key] || 0) + (+ev0.n || 1);
            } else if (ev0.type === "fed" && ev0.key) {
              supFed[ev0.key] = (supFed[ev0.key] || 0) + (+ev0.n || 1);
            } else if (ev0.type === "money" && +ev0.n > 0) {
              supMoney += +ev0.n;
            } else if (ev0.type === "sweet" && ev0.key) {
              supSweets[ev0.key] = (supSweets[ev0.key] || 0) + (+ev0.n || 1);
            } else if (ev0.type === "geode" && Number.isInteger(ev0.t)) {
              supGeodes[ev0.t] = (supGeodes[ev0.t] || 0) + (+ev0.n || 1);
            }
          }
          const supports = [];
          const geodeTierNames = ["普通晶洞", "罕见晶洞", "稀有晶洞", "传说晶洞", "至尊晶洞"];
          for (const [bk, bn] of Object.entries(supBerries)) {
            supports.push("采果 " + itemName(w, bk) + "×" + bn);
          }
          for (const [fk, fn] of Object.entries(supFed)) {
            supports.push("自动喂 " + itemName(w, fk) + "×" + fn);
          }
          for (const [sk, sn] of Object.entries(supSweets)) {
            supports.push(itemName(w, sk) + "×" + sn);
          }
          for (const [gt, gn] of Object.entries(supGeodes)) {
            supports.push((geodeTierNames[+gt] || ("T" + gt + "晶洞")) + "×" + gn);
          }
          if (supMoney > 0) {
            supports.push("+" + Math.round(supMoney).toLocaleString("en-US") + "₽");
          }
          if (candies > 0 || totalEggs > 0 || supports.length > 0) {
            pension = { candies, eggs: totalEggs, twinEggs, shinyEggs, eggNames, supports };
          }
        }
      } catch (_) {
        pension = null;
      }

      let raid = null;
      if (adv.sum.raid) {
        raid = {
          id: adv.sum.raid.id,
          name: monName(w, adv.sum.raid.id),
          caught: !!adv.sum.raid.caught,
          at: raidCaughtAt != null ? raidCaughtAt : elapsed
        };
      }

      let legendZone = null;
      if (adv.sum.legend) {
        legendZone = {
          id: adv.sum.legend.id,
          zone: adv.sum.legend.zone,
          name: monName(w, adv.sum.legend.id),
          caught: !!adv.sum.legend.caught,
          shiny: !!adv.sum.legend.shiny,
          mch: !!adv.sum.legend.mch,
          full: !!adv.sum.legend.full,
          shut: !!adv.sum.legend.shut,
          week: !!adv.sum.legend.week,
          over: !!adv.sum.legend.over,
          at: caughtAt != null ? caughtAt : elapsed
        };
      }

      let tower = null;
      if (adv.sum.tower) {
        const twGot = [];
        for (const [k, v] of Object.entries(adv.sum.tower.got || {})) {
          if (typeof v === "number" && v > 0) {
            twGot.push({ key: k, name: itemName(w, k), n: v });
          }
        }
        tower = {
          kind: adv.sum.tower.kind || "tower",
          floors: adv.sum.tower.floors || 0,
          floor: adv.sum.tower.floor || 0,
          ended: !!adv.sum.tower.ended,
          week: !!adv.sum.tower.week,
          got: twGot
        };
      }

      if (clockPatch) clockPatch.restore();

      const hitFastStop = !!(
        fastMode &&
        (legends.length > 0 || raidCaughtAt != null || (adv.sum.legend && adv.sum.legend.caught)) &&
        !adv.done
      );

      state.result = {
        elapsed,
        done: !!adv.done,
        steps: adv.sum.steps || 0,
        battles: adv.sum.battles || 0,
        captures: (adv.sum.captures || []).length,
        early: hitFastStop,
        eliteFreeze,
        eliteFreezeKind,
        events,
        shinies,
        legends,
        allCaps,
        gems,
        shinyFled: +(adv.sum.shinyFled || 0),
        shinyFull: +(adv.sum.shinyFull || 0),
        firstFledAt,
        firstFullAt,
        raid,
        legendZone,
        door: adv.sum.door || null,
        tower,
        pension,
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
      if (clockPatch) clockPatch.restore();
      if (eng) cleanupFrame(eng.ifr);
    }
  }

  function renderItems(bodyEl, items, opts) {
    if (!bodyEl) return;
    const doc = bodyEl.ownerDocument || (typeof document !== "undefined" ? document : null);
    if (!doc) return;
    const list = Array.isArray(items) ? items : [];
    const showEmpty = !!(opts && opts.showEmpty);

    bodyEl.textContent = "";
    if (!list.length && showEmpty) {
      const empty = doc.createElement("div");
      empty.className = "offpred-line";
      const main = doc.createElement("span");
      main.className = "offpred-item-main";
      main.textContent = "本次模拟没有可展示的记录。";
      empty.appendChild(main);
      bodyEl.appendChild(empty);
      return;
    }
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item) continue;
      const row = doc.createElement("div");
      row.className = "offpred-line is-" + safeKind(item.kind);

      const main = doc.createElement("span");
      main.className = "offpred-item-main";
      main.textContent = String(item.text || "");
      row.appendChild(main);

      if (item.sub) {
        const sub = doc.createElement("span");
        sub.className = "offpred-item-sub";
        sub.textContent = String(item.sub);
        row.appendChild(sub);
      }

      bodyEl.appendChild(row);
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
    let formattedDone = null;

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
      formattedDone = formatOfflineResult(state.result, state.tick, now, { curTick });
      txt = formattedDone.statusText;
      items = formattedDone.items;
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

    renderAlertBar(formattedDone, now);
    renderItems(bodyEl, items, { showEmpty: state.phase === "done" });
  }

  function mount() {
    if (state.mounted || typeof document === "undefined") return;
    if (!el("view-offline")) return;
    state.mounted = true;

    const goBtn = el("offpred-go-btn");
    const stopBtn = el("offpred-stop-btn");
    const alertBar = el("offpred-alert-bar");
    if (goBtn) goBtn.addEventListener("click", () => runPrediction());
    if (stopBtn) stopBtn.addEventListener("click", () => cancelJob());
    if (alertBar) {
      alertBar.addEventListener("click", (e) => {
        const chimeBtn = e.target && e.target.closest ? e.target.closest("[data-offpred-alert-chime]") : null;
        if (chimeBtn) {
          playAlertChime();
          return;
        }
        const toggleBtn = e.target && e.target.closest ? e.target.closest("[data-offpred-alert-toggle]") : null;
        if (!toggleBtn) return;
        const targetAt = Number(toggleBtn.dataset.targetAt) || 0;
        const hitLabel = toggleBtn.dataset.hitLabel || "";
        if (alertState.armed) {
          disarmAlert();
          render();
        } else if (targetAt <= Date.now()) {
          playAlertChime();
        } else {
          armAlert(targetAt, hitLabel);
        }
      });
    }

    syncSave(readSyncedSaveRaw());
    setInterval(() => {
      if (state.phase === "done" || state.phase === "running") render();
    }, 1000);
  }

  // ---------- Deterministic Underground RNG Prediction (live-game 1:1) ----------
  const RNG_SEEDS = Object.freeze([24348, 41597, 15337, 49222]);
  const UG_GEODE_UP = Object.freeze([0.1, 0.06, 0.03]);
  const UG_MEGA_STONES = Object.freeze({
    KEYS: Object.freeze(["aerodactylite", "steelixite", "sablenite"]),
    RATE: 0.1,
    PITY: Object.freeze({ FROM: 10, STEP: 0.025 }),
    SHINY_FIRST: 0.1
  });
  const UG_GEM_TYPES = Object.freeze([
    "normal", "fire", "water", "electric", "grass", "ice",
    "fighting", "poison", "ground", "flying", "psychic", "bug",
    "rock", "ghost", "dragon", "dark", "steel", "fairy"
  ]);
  // v0.6.422 gemKinds()[4] keeps first occurrences from supreme Megas, then all 18 Arceus forms.
  const UG_SUPREME_GEM_TYPES = Object.freeze([
    "psychic", "fighting", "dragon", "water", "ground", "fire", "flying", "rock", "fairy",
    "normal", "grass", "electric", "ice", "poison", "bug", "ghost", "dark", "steel"
  ]);
  const UG_FOSSIL_BASE_RATE = 1 / 2048;
  const UG_FOSSIL_DEX_RATE = 2 / 2048;

  function hash53(text) {
    const s = String(text == null ? "" : text);
    let a = 1779033703 ^ ((RNG_SEEDS[0] << 16) | RNG_SEEDS[1]);
    let b = 3144134277 ^ ((RNG_SEEDS[2] << 16) | RNG_SEEDS[3]);
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      a = Math.imul(a ^ ch, 2654435761);
      b = Math.imul(b ^ ch, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)) / 9007199254740992;
  }

  function normalizeSaveObject(raw) {
    if (!raw || (typeof raw !== "string" && typeof raw !== "object")) return null;
    try {
      let obj = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (obj && obj.localStorage && obj.localStorage[GAME_SAVE_KEY] != null) {
        const inner = obj.localStorage[GAME_SAVE_KEY];
        obj = typeof inner === "string" ? JSON.parse(inner) : inner;
      }
      return obj && typeof obj === "object" ? obj : null;
    } catch (_) {
      return null;
    }
  }

  function hasValidTrainer(save) {
    const t = save && typeof save === "object" && save.trainer && typeof save.trainer === "object" ? save.trainer : null;
    return !!(t && t.id != null && t.since != null);
  }

  function fixedRoll(save, context, index, sub) {
    const t = save && typeof save === "object" && save.trainer && typeof save.trainer === "object" ? save.trainer : {};
    const since = t.since == null ? "" : String(t.since);
    const id = t.id == null ? "" : String(t.id);
    return hash53(since + ":" + id + "|" + context + "|" + index + "|" + (sub || 0));
  }

  function hasPositiveFlag(val) {
    if (val === true) return true;
    if (Array.isArray(val)) return val.some((x) => Number(x) > 0);
    return Number(val) > 0;
  }

  function buildGeodeGemPools(opts) {
    const custom = opts && opts.gemPools;
    const pools = [];
    for (let tier = 0; tier <= 4; tier++) {
      if (custom && Array.isArray(custom[tier]) && custom[tier].length) {
        pools[tier] = custom[tier].slice();
      } else if (tier === 4) {
        pools[tier] = UG_SUPREME_GEM_TYPES.map((tp) => tp + ":4");
      } else {
        pools[tier] = UG_GEM_TYPES.map((tp) => tp + ":" + tier);
      }
    }
    return pools;
  }

  function readMegaStoneOwnership(save) {
    const stateMap = new Map();
    const items = save && save.items && typeof save.items === "object" ? save.items : null;
    const megaStones = save && save.megaStones;
    const mega = save && save.mega && typeof save.mega === "object" ? save.mega : null;
    let anyOwned = false;

    for (let i = 0; i < UG_MEGA_STONES.KEYS.length; i++) {
      const key = UG_MEGA_STONES.KEYS[i];
      let hasNormal = false;
      let hasShiny = false;

      if (mega) {
        if (mega.g && hasPositiveFlag(mega.g[key])) hasNormal = true;
        if (mega.s && hasPositiveFlag(mega.s[key])) hasShiny = true;
      }

      if (items && hasPositiveFlag(items[key])) {
        hasNormal = true;
        hasShiny = true;
      }

      if (Array.isArray(megaStones)) {
        if (megaStones.indexOf(key) >= 0) {
          hasNormal = true;
          hasShiny = true;
        }
      } else if (megaStones && typeof megaStones === "object" && megaStones[key] != null) {
        const entry = megaStones[key];
        if (typeof entry === "object" && !Array.isArray(entry)) {
          if (hasPositiveFlag(entry.normal)) hasNormal = true;
          if (hasPositiveFlag(entry.shiny)) hasShiny = true;
        } else if (hasPositiveFlag(entry)) {
          hasNormal = true;
          hasShiny = true;
        }
      }

      if (hasNormal || hasShiny) anyOwned = true;
      stateMap.set(key, [hasNormal, hasShiny]);
    }
    return { stateMap, anyOwned };
  }

  function predictUndergroundGeodes(save, opts) {
    const s = normalizeSaveObject(save);
    if (!s || !hasValidTrainer(s)) {
      return {
        valid: false,
        opened: [0, 0, 0, 0, 0],
        stoneDry: 0,
        remainingStones: [],
        tiers: { 0: [], 1: [], 2: [], 3: [], 4: [] },
        nextMegaStone: null
      };
    }

    const count = Math.max(1, Math.min(500, Math.floor(Number(opts && opts.count) || 10)));
    const under = s.under && typeof s.under === "object" ? s.under : {};
    const openedRaw = Array.isArray(under.opened) ? under.opened : [];
    const opened = [0, 1, 2, 3, 4].map((t) => Math.max(0, Math.floor(Number(openedRaw[t]) || 0)));
    const pools = buildGeodeGemPools(opts);

    // Game.regionDone("kalos") in v0.6.422. Partial exports without adv retain the unlocked forecast.
    const stoneUnlocked = !("adv" in s) || Number(s.adv?.unlocked) > 100 ||
      (Array.isArray(s.adv?.badges) && s.adv.badges.includes("Maître Kalos"));
    const { stateMap, anyOwned } = readMegaStoneOwnership(s);
    const remainingStones = UG_MEGA_STONES.KEYS.filter((k) => {
      const pair = stateMap.get(k);
      return !(pair[0] && pair[1]);
    });

    const hasExplicitDry =
      under.stoneDry !== null &&
      under.stoneDry !== undefined &&
      under.stoneDry !== "" &&
      Number.isFinite(Number(under.stoneDry));
    const initialStoneDry = !stoneUnlocked ? 0 : hasExplicitDry
      ? Math.max(0, Math.floor(Number(under.stoneDry)))
      : anyOwned
        ? 0
        : Math.max(0, opened[4]);

    const tiers = { 0: [], 1: [], 2: [], 3: [], 4: [] };
    let dry = initialStoneDry;
    let nextMegaStone = null;

    for (let tier = 0; tier <= 4; tier++) {
      const startIdx = opened[tier];
      for (let i = 0; i < count; i++) {
        const index = startIdx + i;
        const roll = (sub) => fixedRoll(s, "geode" + tier, index, sub);
        let to = tier;
        while (to < 3 && roll(to) < UG_GEODE_UP[to]) to++;

        let poolTier = to;
        while (poolTier > 0 && !(pools[poolTier] && pools[poolTier].length)) poolTier--;
        const pool = pools[poolTier] || [];
        const gemIndex = pool.length ? Math.floor(roll(9) * pool.length) : -1;
        const gemKey = gemIndex >= 0 ? pool[gemIndex] : null;
        const gemType = gemKey ? String(gemKey).split(":")[0] : null;

        const row = {
          step: i + 1,
          index,
          fromTier: tier,
          toTier: to,
          upgraded: to > tier,
          gemIndex,
          gemKey,
          gemType
        };

        if (tier === 4) {
          const choices = UG_MEGA_STONES.KEYS.filter((k) => {
            const pair = stateMap.get(k);
            return !(pair[0] && pair[1]);
          });
          const pityRate = !stoneUnlocked ? 0 : Math.min(
            1,
            UG_MEGA_STONES.RATE + Math.max(0, dry + 2 - UG_MEGA_STONES.PITY.FROM) * UG_MEGA_STONES.PITY.STEP
          );
          const dryBefore = dry;
          let megaStone = null;

          if (stoneUnlocked && choices.length > 0) {
            if (roll(20) < pityRate) {
              dry = 0;
              const stoneKey = choices[Math.min(choices.length - 1, Math.floor(roll(21) * choices.length))];
              const pair = stateMap.get(stoneKey);
              const shiny = pair[0] ? true : pair[1] ? false : roll(22) < UG_MEGA_STONES.SHINY_FIRST;
              pair[shiny ? 1 : 0] = true;
              megaStone = { key: stoneKey, shiny, pityRate, dryBefore, dryAfter: 0 };
              if (!nextMegaStone) {
                nextMegaStone = { step: i + 1, index, key: stoneKey, shiny, pityRate, dryBefore };
              }
            } else {
              dry = dry + 1;
            }
          }

          row.dryBefore = dryBefore;
          row.dryAfter = dry;
          row.pityRate = pityRate;
          row.megaStone = megaStone;
        }

        tiers[tier].push(row);
      }
    }

    // If no Mega Stone hit within the first `count` Tier 4 geodes, continue scanning up to hard pity (<= 45 rolls)
    if (stoneUnlocked && !nextMegaStone && remainingStones.length > 0) {
      const maxExtra = 60;
      for (let i = count; i < count + maxExtra; i++) {
        const index = opened[4] + i;
        const roll = (sub) => fixedRoll(s, "geode4", index, sub);
        const choices = UG_MEGA_STONES.KEYS.filter((k) => {
          const pair = stateMap.get(k);
          return !(pair[0] && pair[1]);
        });
        if (!choices.length) break;
        const pityRate = Math.min(
          1,
          UG_MEGA_STONES.RATE + Math.max(0, dry + 2 - UG_MEGA_STONES.PITY.FROM) * UG_MEGA_STONES.PITY.STEP
        );
        const dryBefore = dry;
        if (roll(20) < pityRate) {
          dry = 0;
          const stoneKey = choices[Math.min(choices.length - 1, Math.floor(roll(21) * choices.length))];
          const pair = stateMap.get(stoneKey);
          const shiny = pair[0] ? true : pair[1] ? false : roll(22) < UG_MEGA_STONES.SHINY_FIRST;
          pair[shiny ? 1 : 0] = true;
          nextMegaStone = { step: i + 1, index, key: stoneKey, shiny, pityRate, dryBefore };
          break;
        } else {
          dry = dry + 1;
        }
      }
    }

    return {
      valid: true,
      opened,
      stoneUnlocked,
      stoneDry: initialStoneDry,
      remainingStones,
      tiers,
      nextMegaStone
    };
  }

  function predictUndergroundFossils(save, opts) {
    const s = normalizeSaveObject(save);
    if (!s || !hasValidTrainer(s)) {
      return {
        valid: false,
        fossilN: 0,
        baseUpcoming: [],
        completeDexUpcoming: []
      };
    }

    const fossilN = Math.max(0, Math.floor(Number(s.fossilN) || 0));
    const count = Math.max(1, Math.min(100, Math.floor(Number(opts && opts.count) || 5)));
    const defaultScan = Math.max(40000, count * 12000);
    const maxScan = Math.max(count, Math.min(200000, Math.floor(Number(opts && opts.maxScan) || defaultScan)));

    const baseUpcoming = [];
    const completeDexUpcoming = [];

    for (let i = 0; i < maxScan && (baseUpcoming.length < count || completeDexUpcoming.length < count); i++) {
      const index = fossilN + i;
      const r = fixedRoll(s, "fossil", index, 0);
      if (r < UG_FOSSIL_DEX_RATE) {
        if (completeDexUpcoming.length < count) {
          completeDexUpcoming.push({ dist: i + 1, index });
        }
        if (r < UG_FOSSIL_BASE_RATE && baseUpcoming.length < count) {
          baseUpcoming.push({ dist: i + 1, index });
        }
      }
    }

    return {
      valid: true,
      fossilN,
      baseUpcoming,
      completeDexUpcoming
    };
  }

  function normalizeFossilSlot(slot, idx, save) {
    if (!slot || typeof slot !== "object") return null;
    const bay = Number.isFinite(Number(slot.bay)) ? Number(slot.bay) : idx;
    const slotDexComplete = Boolean(slot.dexComplete);
    const dexMap = save && save.dexComplete && typeof save.dexComplete === "object" ? save.dexComplete : null;
    const fossilList = [];

    if (typeof slot.fossils === "number" && Number.isFinite(slot.fossils)) {
      const n = Math.max(0, Math.floor(slot.fossils));
      for (let i = 0; i < n; i++) {
        fossilList.push({ dexComplete: slotDexComplete });
      }
    } else if (Array.isArray(slot.fossils)) {
      for (let i = 0; i < slot.fossils.length; i++) {
        const f = slot.fossils[i];
        if (f && typeof f === "object") {
          const dc = f.dexComplete != null ? Boolean(f.dexComplete) : (f.reg && dexMap ? Boolean(dexMap[f.reg]) : slotDexComplete);
          fossilList.push({ dexComplete: dc, id: f.id, reg: f.reg });
        } else {
          fossilList.push({ dexComplete: slotDexComplete });
        }
      }
    } else if (slot.res && Array.isArray(slot.res.loot)) {
      const floors = Number.isFinite(Number(slot.res.floors)) ? Math.max(0, Math.floor(Number(slot.res.floors))) : slot.res.loot.length;
      const limit = Math.min(floors, slot.res.loot.length);
      for (let f = 0; f < limit; f++) {
        const entries = slot.res.loot[f];
        if (!Array.isArray(entries)) continue;
        for (let j = 0; j < entries.length; j++) {
          const e = entries[j];
          if (e && e.k === "fossil") {
            const dc = e.dexComplete != null ? Boolean(e.dexComplete) : (e.reg && dexMap ? Boolean(dexMap[e.reg]) : slotDexComplete);
            fossilList.push({ dexComplete: dc, id: e.id, reg: e.reg });
          }
        }
      }
    }

    return { bay, fossilList };
  }

  function optimizeFossilTakeOrder(save, slots) {
    const s = normalizeSaveObject(save);
    if (!s || !hasValidTrainer(s)) {
      return {
        valid: false,
        fossilN: 0,
        totalFossils: 0,
        bestOrder: [],
        bestShinies: 0,
        baselineShinies: 0,
        permutationsChecked: 0
      };
    }

    const fossilN = Math.max(0, Math.floor(Number(s.fossilN) || 0));
    const rawSlots = Array.isArray(slots)
      ? slots
      : (s.under && Array.isArray(s.under.slots) ? s.under.slots : []);

    const normalized = [];
    for (let i = 0; i < rawSlots.length && normalized.length < 4; i++) {
      const ns = normalizeFossilSlot(rawSlots[i], i, s);
      if (ns) normalized.push(ns);
    }

    const totalFossils = normalized.reduce((acc, sl) => acc + sl.fossilList.length, 0);
    const k = normalized.length;
    if (k === 0) {
      return {
        valid: true,
        fossilN,
        totalFossils: 0,
        bestOrder: [],
        bestShinies: 0,
        baselineShinies: 0,
        permutationsChecked: 0
      };
    }

    // Precompute rolls for all offsets [0 .. totalFossils - 1]
    const rolls = new Array(totalFossils);
    for (let off = 0; off < totalFossils; off++) {
      rolls[off] = fixedRoll(s, "fossil", fossilN + off, 0);
    }

    const evalPerm = (perm) => {
      let off = 0;
      let shinies = 0;
      for (let p = 0; p < perm.length; p++) {
        const list = normalized[perm[p]].fossilList;
        for (let j = 0; j < list.length; j++) {
          const rate = list[j].dexComplete ? UG_FOSSIL_DEX_RATE : UG_FOSSIL_BASE_RATE;
          if (rolls[off] < rate) shinies++;
          off++;
        }
      }
      return shinies;
    };

    const indices = [];
    for (let i = 0; i < k; i++) indices.push(i);

    const perms = [];
    const generate = (left, cur) => {
      if (!left.length) {
        perms.push(cur);
        return;
      }
      for (let i = 0; i < left.length; i++) {
        generate(left.slice(0, i).concat(left.slice(i + 1)), cur.concat([left[i]]));
      }
    };
    generate(indices, []);

    const baselineShinies = evalPerm(perms[0]);
    let bestPerm = perms[0];
    let bestShinies = baselineShinies;

    for (let i = 1; i < perms.length; i++) {
      const sc = evalPerm(perms[i]);
      if (sc > bestShinies) {
        bestShinies = sc;
        bestPerm = perms[i];
      }
    }

    return {
      valid: true,
      fossilN,
      totalFossils,
      bestOrder: bestPerm.map((idx) => normalized[idx].bay),
      bestShinies,
      baselineShinies,
      permutationsChecked: perms.length
    };
  }

  return {
    GAME_ORIGIN,
    GAME_MIRRORS,
    GAME_SAVE_KEY,
    GAME_LANG_KEY,
    GUIDE_CACHE_SAVE_KEY,
    HORIZON_MS,
    BUFFER_MS,
    ELITE_FREEZE_MS,
    COLD_START_MIN_MS,
    MAX_STEPS,
    SANDBOX_PROTOCOL,
    LEGEND_DEX,
    LEGEND_NAMES,
    FORM_MAP,
    SPECIAL_NAMES,
    RNG_SEEDS,
    UG_GEODE_UP,
    UG_MEGA_STONES,
    UG_GEM_TYPES,
    UG_SUPREME_GEM_TYPES,
    hash53,
    fixedRoll,
    predictUndergroundGeodes,
    predictUndergroundFossils,
    optimizeFossilTakeOrder,
    isExtensionPage,
    extractBundleUrls,
    fetchGameBundles,
    clearBundleCache,
    disposeSandbox,
    fmtClock,
    fmtDuration,
    formatWhereLabel,
    tr,
    isMegaId,
    baseSpeciesOf,
    monName,
    itemName,
    isLegendName,
    tagOf,
    interesting,
    extractSave,
    buildPrelude,
    injectHead,
    patchProxySealCode,
    extractGameModules,
    patchSimClock,
    formatOfflineResult,
    renderItems,
    syncSave,
    runPrediction,
    cancelJob,
    armAlert,
    disarmAlert,
    fmtCountdownHMS,
    playAlertChime,
    render,
    mount,
    getAlertState: () => ({ ...alertState }),
    getState: () => ({ ...state })
  };
});
