/* PokéCatch 离线预测模块 · 移植自「离线预测-扩展 v1.1.3」并适配 v0.6.292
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
  const GAME_LANG_KEY = "pokecatch.lang";
  const GUIDE_CACHE_SAVE_KEY = "pokecatch_guide_cached_save_v1";
  const HORIZON_MS = 8 * 3600 * 1000;
  const BUFFER_MS = 3 * 60000;
  const ELITE_FREEZE_MS = 15 * 60000;
  const COLD_START_MIN_MS = 15000;
  const MAX_STEPS = 200005;
  const YIELD_SLICE_MS = 24;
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
    if (n < 60000) return Math.max(1, Math.round(n / 1000)) + " 秒";
    const totalMin = Math.round(n / 60000);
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
        ';Date.now=function(){return window.__pcgNow};if(typeof window.fetch==="function"&&typeof window.Response==="function"){var _f=window.fetch.bind(window);window.fetch=function(u,o){var s=typeof u==="string"?u:(u&&u.url)||"";if(s.indexOf("?clock=")>=0){return Promise.resolve(new Response("",{status:200,headers:{"Date":new Date(window.__pcgNow).toUTCString()}}))}return _f(u,o)};}}catch(e){window.__clkErr=String(e)}'
      : "";
    return (
      "<scr" +
      'ipt>(function(){try{var P=window.Proxy;window.__pcgH=[];window.Proxy=new P(P,{construct:function(t,a){var p=Reflect.construct(t,a);try{var h=a[1];if(h&&typeof h.get==="function")window.__pcgH.push(h);}catch(e){}return p;}});}catch(e){window.__hookErr=String(e)}' +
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
      return html.replace("<head>", "<head>" + baseTag + prelude);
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
        text: "当前出战队伍为空 · 游戏离线挂机不会推进（需至少上阵 1 只宝可梦）",
        sub: "请在游戏内先编入至少 1 只出战宝可梦并等待保存，再重新同步存档测算。"
      });
      return {
        statusText: "预测 · 种子 " + fmtClock(tick) + "（当前存档估算）",
        items,
        lines: items.map((x) => x.text),
        recommendedAt: 0,
        shifted: 0
      };
    }

    if (res.eliteFreeze) {
      items.push({
        kind: "warn",
        text:
          (res.eliteFreezeKind === "league" ? "存档处于联盟挑战中" : "存档处于传说精英战中") +
          " · 离线 ≤15 分钟将冻结挂机进度；超过 15 分钟会自动退出该挑战并按野外路线结算",
        sub: "v0.6.292 机制：神兽精英 I–V 与联盟精英战不参与离线推进；离线 ≤15 分钟内重进会冻结进度不结算，超过 15 分钟后才自动退出挑战并回退野外结算，下方建议时间已计入该阈值。"
      });
    }

    for (let a = 0; a < sh.length && a < 3; a++) {
      const s1 = sh[a];
      const sLg = s1.tag === "legend" || s1.tag === "raid";
      items.push({
        kind: sLg ? "shiny-legend" : "shiny",
        text: (sLg ? "★ 异色神兽 " : "★ 异色 ") + s1.name + " · 离线 " + Math.floor(s1.at / 60000) + " 分（" + fmtClock(tick + s1.at) + "）"
      });
      considerFirst(s1);
    }

    let lgShown = 0;
    for (let b = 0; b < lg.length && lgShown < 3; b++) {
      if (lg[b].shiny) continue;
      items.push({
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
      items.push({
        kind: "legend",
        text: "◆ 团体战通关 " + res.raid.name + " · 离线 " + Math.floor(rAt / 60000) + " 分（" + fmtClock(tick + rAt) + "）",
        sub: "已在当前团体战离线结算中判定捕获/通关；若已拥有该神兽，重复捕获会自动转化为对应糖果。"
      });
      considerFirst({ at: rAt, id: res.raid.id, name: res.raid.name });
    }
    if (hasZoneClear && !lg.some((x) => x.id === res.legendZone.id)) {
      const zAt = Number.isFinite(+res.legendZone.at) ? +res.legendZone.at : 0;
      items.push({
        kind: "legend",
        text: "◆ 传说区域通关 " + res.legendZone.name + " · 离线 " + Math.floor(zAt / 60000) + " 分（" + fmtClock(tick + zAt) + "）",
        sub: "已在当前传说区域离线结算中判定捕获/通关；已拥有的重复神兽会自动转化为对应糖果。"
      });
      considerFirst({ at: zAt, id: res.legendZone.id, name: res.legendZone.name });
    }

    for (let gi = 0; gi < gems.length && gi < 3; gi++) {
      const gm = gems[gi];
      const gAt = Number.isFinite(+gm.at) ? +gm.at : 0;
      items.push({
        kind: gm.shiny ? "shiny" : "rare",
        text: (gm.shiny ? "★ 异色进化石 " : "◆ 超级进化石 ") + gm.name + " · 离线 " + Math.floor(gAt / 60000) + " 分（" + fmtClock(tick + gAt) + "）"
      });
      considerFirst(gm);
    }

    if (+res.shinyFled > 0) {
      const fledMin = Number.isFinite(+res.firstFledAt) ? "（首次离线 " + Math.floor(res.firstFledAt / 60000) + " 分）" : "";
      items.push({
        kind: "warn",
        text: "⚠ 有 " + res.shinyFled + " 只野生异色未能抓获逃跑" + fledMin + " · 建议挂机前补充金色蔓莓果",
        sub: "离线遇到野生异色时若捕获判定失败会直接逃跑；挂机前备足金色蔓莓果可显著降低野生异色逃跑风险。"
      });
    }
    if (+res.shinyFull > 0) {
      const fullMin = Number.isFinite(+res.firstFullAt) ? "（首次离线 " + Math.floor(res.firstFullAt / 60000) + " 分）" : "";
      items.push({
        kind: "warn",
        text: "⚠ 有 " + res.shinyFull + " 只野生异色因 PC 仓库已满错过" + fullMin + " · 请先清理仓库空位",
        sub: "PC 盒位已满时野生异色无法入库；放生或整理出空位后重新保存并同步，即可避免错过。"
      });
    }

    if (!lg.length && !hasRaidClear && !hasZoneClear) {
      const hitStepCap = res.done === false && !res.early;
      const truncSuffix = hitStepCap ? "（已达模拟步数上限提前结束）" : "";
      if ((res.captures || 0) > 0) {
        items.push({
          kind: "empty",
          text: "本次 8 小时没遇到团体战神兽（共抓到 " + res.captures + " 只）" + truncSuffix,
          sub: hitStepCap
            ? "本次模拟已达 20 万步上限提前结束，未推演满 8 小时；可结合下方捕获明细与模拟统计参考已覆盖时段。"
            : "未来 8 小时内仅触发普通捕获（未命中神兽或团本通关），可参考下方捕获明细，或切换路线/团本后重新测算。"
        });
      } else if ((res.battles || 0) > 0) {
        items.push({
          kind: "empty",
          text: "本次 8 小时没遇到神兽，也没抓到别的（打了 " + res.battles + " 场）" + truncSuffix,
          sub: hitStepCap
            ? "本次模拟已达 20 万步上限提前结束；当前推演时段内尚未命中捕获判定。"
            : "离线窗口内战斗正常推进但未命中捕获（常见于团本低概率或捕获筛选条件限制），可继续挂机或更换目标后重算。"
        });
      } else {
        items.push({
          kind: "warn",
          text: "模拟没推进 · 可能当时不在野外路线上，换个路线再算",
          sub: "常见原因：存档停留在非挂机界面、处于精英战冻结或当前玩法不支持离线推进；请先在游戏内切到目标路线/团本并保存后再同步重试。"
        });
      }
    }

    if (res.tower) {
      const tw = res.tower;
      const twTitle = tw.kind === "candy" ? "糖果工厂" : "对战塔";
      const gotParts = (tw.got || []).map((g) => "+" + g.n + " " + g.name);
      const gotSuffix = gotParts.length ? " · 战利品 " + gotParts.join("、") : "";
      const twState = tw.week
        ? " · 跨周重置结算于第 " + tw.floor + " 层"
        : tw.ended
          ? " · 离线结束于第 " + tw.floor + " 层" + (tw.floors ? "（+" + tw.floors + " 层）" : "")
          : " · 推进至第 " + tw.floor + " 层（+" + tw.floors + " 层）";
      const twSub = tw.week
        ? "本次 8 小时窗口跨越了每周重置点，离线仅结算到重置前的当前层数。"
        : tw.kind === "candy"
          ? "糖果工厂支持离线自动爬塔与掉落结算；若中途战败则停在该层不再继续推进。"
          : "对战塔支持离线自动爬塔；若中途战败（离线结束于第 N 层），后续离线时间将停止继续上爬。";
      items.push({
        kind: "zone",
        text: twTitle + twState + gotSuffix,
        sub: twSub
      });
    }

    if (res.pension && (res.pension.candies > 0 || res.pension.eggs > 0)) {
      const p = res.pension;
      const parts = [];
      if (p.candies > 0) parts.push("+" + p.candies + " 颗糖果");
      if (p.eggs > 0) {
        let eggTxt = "产蛋 " + p.eggs + " 枚";
        if (p.shinyEggs > 0) {
          eggTxt += "（★ 含异色蛋 " + p.shinyEggs + " 枚" + (p.eggNames && p.eggNames.length ? "：" + p.eggNames.join("、") : "") + "）";
        } else if (p.eggNames && p.eggNames.length) {
          eggTxt += "（" + p.eggNames.join("、") + "）";
        }
        parts.push(eggTxt);
      }
      items.push({
        kind: p.shinyEggs > 0 ? "shiny" : "meta",
        text: "培育屋（8h）· " + parts.join(" · "),
        sub:
          p.shinyEggs > 0
            ? "培育屋在离线期间按时间正常产糖与产蛋；★ 异色蛋由存档固定序列判定，挂满后重进即可领取。"
            : "培育屋在离线期间按时间推进产糖与产蛋，结果与当前存档固定序列一致。"
      });
    }

    if (res.zones && res.zones.length) {
      const shownZones = Math.min(res.zones.length, 2);
      for (let zi2 = 0; zi2 < shownZones; zi2++) {
        const z2 = res.zones[zi2];
        const zoneItem = {
          kind: "zone",
          text:
            "传说区域 · " +
            z2.name +
            (z2.can ? " 现在可打" : " 暂未开放") +
            (z2.tries ? " · 第 " + z2.tries + " 次尝试" : "") +
            "（精英战不计入离线，要自己进去打）"
        };
        if (zi2 === shownZones - 1) {
          zoneItem.sub =
            "v0.6.292 区别：传说区域普通/异色捕获与超级团本捕获支持离线推进；但神兽精英 I–V 必须在线手动挑战，离线 ≤15 分钟冻结进度，超 15 分钟会自动退出。";
        }
        items.push(zoneItem);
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
      considerFirst(e2);
      rareShown++;
    }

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
        capNote = "（注意：离线结算上限 8 小时，请勿晚于 " + fmtClock(maxCapAt).slice(0, 5) + " 进入，否则时间轴会顺延偏移）";
      } else if (freezeClamped) {
        capNote = "（已计入精英/联盟 15 分钟冻结阈值，早于 15 分钟重进不会结算）";
      }
      const left = recommendedAt - now;
      if (left <= 0) {
        items.push({
          kind: "timing-ready",
          text: "到时间了 · 现在刷新/重进一次就会结算（早几分钟进去是抓不到的）" + capNote,
          sub: hitCap
            ? "当前已越过目标捕获节点，但单次离线结算封顶 8 小时，请尽快重进或刷新结算，避免超过上限导致时间轴偏移。"
            : "当前时间已越过目标捕获节点与 +3 分钟防误差缓冲；若早进几分钟，离线尚未推进到目标战斗节点会扑空；若仍停留在游戏页，刷新一次即可结算。"
        });
      } else {
        items.push({
          kind: "timing",
          text:
            "还差约 " +
            Math.ceil(left / 60000) +
            " 分 · 建议 " +
            fmtClock(recommendedAt).slice(0, 5) +
            " 之后再进" +
            (capNote || "（留 3 分钟缓冲，宁可晚别早）"),
          sub: hitCap
            ? "目标命中接近 8 小时离线封顶，请勿早于目标节点进入，也不要晚于上限时间，否则离线截断会偏移错失。"
            : freezeClamped
              ? "已计入精英/联盟战 15 分钟冻结阈值与 +3 分钟缓冲；请保持关闭游戏，等到建议时间后再重进结算。"
              : "为什么宁晚勿早：早进哪怕几分钟，离线推进尚未到达目标战斗节点就会扑空；+3 分钟缓冲用于抵消本机时钟与服务器时间差，等待期间请保持关闭游戏。"
        });
      }
      items.push({
        kind: "meta",
        text: "锚点 " + fmtClock(tick) + " · 算完又玩了一会儿的话，把这个时间往后顺延同样的时长",
        sub: "锚点即存档中 lastTick（上次保存/关闭游戏时的精确时间戳），离线随机序列由此起算；期间若重新打开游戏操作，lastTick 会刷新，需顺延时间或重新同步测算。"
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
            " 之后再进",
          sub: "检测到最新同步存档时间晚于本次测算锚点；上述顺延时间为估算参考，若期间换过路线、消耗过道具或打过战斗，建议点击「重新计算」。"
        });
      }
    }

    if (res.early) {
      items.push({
        kind: "meta",
        text: "（快速模式：遇到神兽后已停止，后面 8 小时可能还有）",
        sub: "如需查看剩余 8 小时内是否还有更多异色、神兽、进化石、蛋闪或爬塔收益，请取消勾选上方「快速模式」后再点「重新计算」。"
      });
    }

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
          ? " @离线 " +
            Math.floor(+ac.at / 60000) +
            " 分" +
            (hasTick ? " / " + fmtClock(tick + +ac.at).slice(0, 5) : "")
          : "";
        det.push(nm + shinyLabel + "[" + whereLabel + "]" + atPart);
      }
      const countLabel =
        shownCount < totalCaps
          ? "共 " + totalCaps + " 只，显示前 " + shownCount + " 只"
          : "共 " + totalCaps + " 只";
      items.push({
        kind: "detail",
        text: "捕获明细（" + countLabel + "）· " + det.join("；"),
        sub: "说明：方括号 [来源] 为捕获地点或玩法（如传说超级团体战、异色团体战或野外路线）；★异色 表示闪光形态；@离线 X 分 / HH:MM 为预计抓获节点；相同神兽若已拥有将自动转化为对应糖果。"
      });
    }

    if (res.steps || res.battles || res.captures) {
      let coverage = "";
      if (res.early) {
        const stopAt =
          res.elapsed != null && res.elapsed !== "" && Number.isFinite(+res.elapsed) && +res.elapsed >= 0
            ? +res.elapsed
            : first && Number.isFinite(+first.at) && +first.at >= 0
              ? +first.at
              : null;
        coverage =
          stopAt != null
            ? " · 快速模式于离线 " + fmtDuration(stopAt) + "命中提前结束"
            : " · 快速模式命中提前结束";
      } else if (res.done === false) {
        const covAt =
          res.elapsed != null && res.elapsed !== "" && Number.isFinite(+res.elapsed) && +res.elapsed > 0
            ? +res.elapsed
            : null;
        coverage =
          covAt != null
            ? " · 达到 20 万步上限提前结束（已推演离线 " + fmtDuration(covAt) + "）"
            : " · 达到 20 万步上限提前结束";
      } else if (res.done === true) {
        const covAt =
          res.elapsed != null && res.elapsed !== "" && Number.isFinite(+res.elapsed) && +res.elapsed > 0
            ? +res.elapsed
            : HORIZON_MS;
        coverage = covAt >= HORIZON_MS - 60000 ? " · 模拟覆盖 8 小时满程" : " · 模拟覆盖离线 " + fmtDuration(covAt);
      } else if (res.elapsed != null && res.elapsed !== "" && Number.isFinite(+res.elapsed) && +res.elapsed > 0) {
        coverage = " · 模拟覆盖离线 " + fmtDuration(+res.elapsed);
      }

      items.push({
        kind: "stats",
        text:
          "模拟统计 · 引擎推进 " +
          (res.steps || 0) +
          " 步 · 共 " +
          (res.battles || 0) +
          " 场战斗 · 捕获 " +
          (res.captures || 0) +
          " 只 · 本机计算耗时 " +
          ((res.wallMs || 0) / 1000).toFixed(1) +
          " 秒" +
          coverage,
        sub: "说明：「步」为游戏引擎内部状态帧数（上限 20 万步，非现实步数）；「场战斗」为离线期间实际打完的场次（如团本 1% 捕获在第 N 场命中）；「秒」为本机浏览器测算耗时，并非游戏内经过时间。"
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
    const parsed = extractSave(raw);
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

  async function buildSimFrame(raw, tick) {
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
        if (!w.__pcgA && w.__pcgH) {
          for (let j = 0; j < w.__pcgH.length; j++) {
            try {
              const h = w.__pcgH[j];
              const adv0 = h.get({}, "Adventure");
              if (adv0 && typeof adv0.offline === "function") {
                const safeGet = (prop) => {
                  try {
                    return h.get({}, prop);
                  } catch (_) {
                    return null;
                  }
                };
                w.__pcgA = {
                  Game: h.get({}, "Game"),
                  Adventure: adv0,
                  Clock: safeGet("Clock"),
                  LegendZones: safeGet("LegendZones"),
                  FORMS: safeGet("FORMS"),
                  Mega: safeGet("Mega"),
                  ITEM_NAMES: safeGet("ITEM_NAMES"),
                  _t: safeGet("_t")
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
      eng = await buildSimFrame(parsed.raw, parsed.tick);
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
            zone: tr(w, String(z0.zone || "")),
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
      const targetNow = OLD + HORIZON_MS;
      w.__pcgNow = targetNow;
      const skew = (A.Clock && A.Clock.skew) || 0;
      const origNow = w.Date.now;
      w.Date.now = () => targetNow - skew;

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
          const penEvs = G.pensionTick() || [];
          const candies = penEvs
            .filter((x) => x && x.type === "candy")
            .reduce((acc, x) => acc + (+x.n || 0), 0);
          const laidEggs = penEvs
            .filter((x) => x && x.type === "egg")
            .map((x) => x.egg)
            .filter(Boolean);
          let shinyEggs = 0;
          const eggNames = [];
          for (let ei = 0; ei < laidEggs.length; ei++) {
            const eg = laidEggs[ei];
            let egShiny = false;
            if ("shiny" in eg) {
              egShiny = !!eg.shiny;
            } else if (typeof G.eggRate === "function" && typeof G.fixedRoll === "function" && Number.isInteger(eg.k)) {
              egShiny = G.fixedRoll("egg", eg.k) < G.eggRate(eg);
            }
            if (egShiny) shinyEggs++;
            if (eg.id) eggNames.push(monName(w, eg.id) + (egShiny ? "闪" : ""));
          }
          if (candies > 0 || laidEggs.length > 0) {
            pension = { candies, eggs: laidEggs.length, shinyEggs, eggNames };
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
          mch: !!adv.sum.legend.mch,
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

      w.Date.now = origNow;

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
      cleanupFrame(eng && eng.ifr);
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

    renderItems(bodyEl, items, { showEmpty: state.phase === "done" });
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
    GAME_LANG_KEY,
    GUIDE_CACHE_SAVE_KEY,
    HORIZON_MS,
    BUFFER_MS,
    ELITE_FREEZE_MS,
    COLD_START_MIN_MS,
    MAX_STEPS,
    LEGEND_DEX,
    LEGEND_NAMES,
    FORM_MAP,
    SPECIAL_NAMES,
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
    formatOfflineResult,
    renderItems,
    syncSave,
    runPrediction,
    cancelJob,
    render,
    mount,
    getState: () => ({ ...state })
  };
});
