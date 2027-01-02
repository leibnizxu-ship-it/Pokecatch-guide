/* Poke'Catch Unified MV3 — Embedded Offline Simulation Viewer Bridge
 * Connects companion/viewer/离线模拟.html to:
 *   1. Side Panel postMessage save sync (pokecatch-save-sync / pokecatch-save-clear / pokecatch-viewer-ready)
 *   2. chrome.storage.local["pcgComp.live"] live save & change listener (standalone tab fallback)
 *   3. Manual local JSON/JS.txt file import + drag-and-drop
 *   4. Instant deterministic Underground Geodes / Mega Stone pity / Fossil RNG card
 */
(function (root) {
  "use strict";

  const GUIDE_CACHE_SAVE_KEY = "pokecatch_guide_cached_save_v1";
  const LIVE_STORAGE_KEY = "pcgComp.live";
  const QOL_PREFS_STORAGE_KEY = "pcgComp.qolPrefs";
  const DEX_UI_STORAGE_KEY = "pcgComp.dexUi";
  const REROLL_FORM_KEY = "pcgComp.offlineRerollForm";
  const GAME_SAVE_KEY = "gachamon-save-v1";

  function normalizeViewerTheme(raw) {
    const v = String(raw || "").trim().toLowerCase();
    if (v === "nuit" || v === "dark") return "nuit";
    if (v === "jour" || v === "light") return "jour";
    return "";
  }

  function resolveThemeFromPref(raw) {
    if (raw == null || raw === "") return "";
    if (typeof raw === "object") {
      const t = String(raw.theme || "").trim().toLowerCase();
      const direct = normalizeViewerTheme(t);
      if (direct) return direct;
      if (t === "auto") {
        try {
          if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) return "nuit";
        } catch (_) {}
        return "jour";
      }
      return "";
    }
    const str = String(raw).trim();
    const direct = normalizeViewerTheme(str);
    if (direct) return direct;
    if (typeof raw !== "string") return "";
    try {
      return resolveThemeFromPref(JSON.parse(str));
    } catch (_) {
      return "";
    }
  }

  let hasExplicitUrlTheme = false;

  function readInitialViewerTheme() {
    try {
      const params = new URLSearchParams(window.location.search || "");
      const fromUrl = normalizeViewerTheme(params.get("theme"));
      if (fromUrl) {
        hasExplicitUrlTheme = true;
        return fromUrl;
      }
    } catch (_) {}
    try {
      const fromDex = resolveThemeFromPref(localStorage.getItem("pcg_dex_ui_v1"));
      if (fromDex) return fromDex;
      const fromKey = normalizeViewerTheme(localStorage.getItem("pcg_viewer_theme"));
      if (fromKey) return fromKey;
      const fromPreview = resolveThemeFromPref(localStorage.getItem("pcgComp.localPreview.dexUi"));
      if (fromPreview) return fromPreview;
    } catch (_) {}
    return "jour";
  }

  function applyViewerTheme(nextTheme, opts) {
    const resolved = normalizeViewerTheme(nextTheme) || resolveThemeFromPref(nextTheme);
    if (!resolved) return;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved === "nuit" ? "dark" : "light";
    if (!opts || opts.persist !== false) {
      try {
        localStorage.setItem("pcg_viewer_theme", resolved);
      } catch (_) {}
    }
  }

  applyViewerTheme(readInitialViewerTheme(), { persist: false });

  const isEmbedded = (() => {
    try {
      return Boolean(window.parent && window.parent !== window);
    } catch (_) {
      return true;
    }
  })();

  if (isEmbedded) {
    document.documentElement.classList.add("is-embedded");
  }

  // Always point MV3 sandbox adapter explicitly to our manifest sandbox page
  try {
    if (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.getURL === "function") {
      root.__POKECATCH_EXT_SANDBOX_URL = chrome.runtime.getURL("companion/viewer/offline-sandbox.html");
    } else {
      root.__POKECATCH_EXT_SANDBOX_URL = "offline-sandbox.html";
    }
  } catch (_) {
    root.__POKECATCH_EXT_SANDBOX_URL = "offline-sandbox.html";
  }

  const $ = (id) => document.getElementById(id);

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function unwrapSaveObject(raw) {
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

  function renderUndergroundRng(raw) {
    const box = $("offpred-ug-rng");
    const api = root.PokecatchOfflinePredictor;
    if (!box || !api) return;

    const saveObj = unwrapSaveObject(raw);
    if (!saveObj) {
      box.hidden = true;
      box.textContent = "";
      return;
    }

    const geodesRes = typeof api.predictUndergroundGeodes === "function" ? api.predictUndergroundGeodes(saveObj) : null;
    const fossilsRes = typeof api.predictUndergroundFossils === "function" ? api.predictUndergroundFossils(saveObj) : null;
    const orderRes = typeof api.optimizeFossilTakeOrder === "function" ? api.optimizeFossilTakeOrder(saveObj) : null;

    if ((!geodesRes || !geodesRes.valid) && (!fossilsRes || !fossilsRes.valid) && (!orderRes || !orderRes.valid)) {
      box.hidden = true;
      box.textContent = "";
      return;
    }

    const stoneNameMap = {
      aerodactylite: "化石翼龙进化石",
      steelixite: "大钢蛇进化石",
      sablenite: "勾魂眼进化石"
    };

    let geodeBoxHtml = `<div class="offpred-ug-line">暂无晶洞数据</div>`;
    if (geodesRes && geodesRes.valid) {
      const dry = Math.max(0, Number(geodesRes.stoneDry) || 0);
      const curRate = (100 * (geodesRes.tiers?.[4]?.[0]?.pityRate || 0)).toFixed(1);
      const remArr = Array.isArray(geodesRes.remainingStones) ? geodesRes.remainingStones : [];
      const remCount = remArr.length;
      const nm = geodesRes.nextMegaStone;
      let nextStoneLine = remCount === 0 ? "地下专属 Mega 石已集齐" : "近期预测窗口内未命中 Mega 石";
      if (geodesRes.stoneUnlocked === false) {
        nextStoneLine = "通关卡洛斯联盟后，至尊晶洞才会额外掉落 Mega 石。";
      } else if (nm && typeof nm === "object") {
        const distVal = nm.step != null ? nm.step : (nm.dist != null ? nm.dist : nm.offset);
        const stKey = nm.key || nm.stone || "";
        const stZh = stoneNameMap[stKey] || stKey || "Mega 石";
        nextStoneLine = `下颗：<strong>${escHtml(stZh)}${nm.shiny ? " ★异色" : ""}</strong>${distVal != null ? `（第 +${distVal} 颗至尊）` : ""}`;
      }
      const upCount = [0, 1, 2].reduce((acc, ti) => {
        const arr = Array.isArray(geodesRes.tiers && geodesRes.tiers[ti]) ? geodesRes.tiers[ti] : [];
        return acc + arr.filter((x) => x && x.upgraded).length;
      }, 0);
      geodeBoxHtml = `
        <div class="offpred-ug-line">至尊空手保底：<strong>${dry}</strong> 次（当前概率 <strong>${curRate}%</strong> · 剩余 ${remCount} 颗）</div>
        <div class="offpred-ug-line">${nextStoneLine}</div>
        <div class="offpred-ug-line">前瞻 10 颗：0–2 档跳档 <strong>${upCount}</strong> 次</div>
      `;
    }

    let fossilBoxHtml = `<div class="offpred-ug-line">暂无化石计数数据</div>`;
    if (fossilsRes && fossilsRes.valid) {
      const fmtUpcoming = (list) => {
        if (!Array.isArray(list) || !list.length) return "窗口内暂无";
        return list.slice(0, 3).map((x) => `+${x.dist}(#${x.index})`).join("、");
      };
      fossilBoxHtml = `
        <div class="offpred-ug-line">当前化石计数 <code>fossilN</code>：<strong>${Number(fossilsRes.fossilN) || 0}</strong></div>
        <div class="offpred-ug-line">基础 1/2048 异色：<strong>${escHtml(fmtUpcoming(fossilsRes.baseUpcoming))}</strong></div>
        <div class="offpred-ug-line">满图鉴 1/1024 异色：<strong>${escHtml(fmtUpcoming(fossilsRes.completeDexUpcoming))}</strong></div>
      `;
    }

    let orderBoxHtml = `<div class="offpred-ug-line">当前无多槽待领化石</div>`;
    if (orderRes && orderRes.valid) {
      const bestOrd = Array.isArray(orderRes.bestOrder) ? orderRes.bestOrder : [];
      const bestS = Number(orderRes.bestShinies) || 0;
      const baseS = Number(orderRes.baselineShinies) || 0;
      const gain = bestS - baseS;
      const ordStr = bestOrd.length
        ? bestOrd.map((b) => `槽${typeof b === "object" ? (b.bay ?? b.slot ?? "?") : b}`).join(" → ")
        : "无待领槽位";
      orderBoxHtml = `
        <div class="offpred-ug-line">推荐领奖顺序：<strong>${escHtml(ordStr)}</strong></div>
        <div class="offpred-ug-line">预计异色：<strong>${bestS}</strong> 只（默认顺序 ${baseS} 只）</div>
        <div class="offpred-ug-line">${gain > 0 ? `<span class="offpred-ug-tag offpred-ug-tag-gold">改顺序多拿 +${gain} 只异色化石</span>` : "当前各领奖顺序结果一致"}</div>
      `;
    }

    box.hidden = false;
    box.innerHTML = `
      <div class="offpred-ug-head">
        <h3 class="offpred-ug-title">地下晶洞与化石预测</h3>
        <span class="offpred-ug-tag">确定性预测</span>
      </div>
      <div class="offpred-ug-grid">
        <div class="offpred-ug-box">
          <div class="offpred-ug-box-title">💎 至尊 Mega 石保底</div>
          ${geodeBoxHtml}
        </div>
        <div class="offpred-ug-box">
          <div class="offpred-ug-box-title">🦴 化石异色</div>
          ${fossilBoxHtml}
        </div>
        <div class="offpred-ug-box">
          <div class="offpred-ug-box-title">🧭 领奖顺序</div>
          ${orderBoxHtml}
        </div>
      </div>
    `;
  }

  let lastAppliedRaw = "";
  let saveRevision = 0;

  function applySaveRaw(raw, opts) {
    const api = root.PokecatchOfflinePredictor;
    if (!api) return false;
    saveRevision++;
    const text = typeof raw === "string" ? raw : raw ? JSON.stringify(raw) : "";
    const forceReset = Boolean(opts && opts.forceReset);
    if (!text) {
      lastAppliedRaw = "";
      api.syncSave("", { forceReset: true });
      renderUndergroundRng("");
      renderRerollZone("");
      return false;
    }
    if (!forceReset && text === lastAppliedRaw) {
      return true;
    }
    const ok = api.syncSave(text, { forceReset });
    if (ok) {
      lastAppliedRaw = text;
      renderUndergroundRng(text);
      renderRerollZone(text);
    }
    return ok;
  }

  function liveSaveRaw(live) {
    if (!live || typeof live !== "object") return "";
    if (typeof live.saveRaw === "string" && live.saveRaw) return live.saveRaw;
    if (typeof live.raw === "string" && live.raw) return live.raw;
    return live.save && typeof live.save === "object" ? JSON.stringify(live.save) : "";
  }

  async function pullLiveFromExtensionStorage() {
    if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local) return "";
    try {
      const res = await new Promise((resolve) => {
        chrome.storage.local.get(LIVE_STORAGE_KEY, (items) => {
          void chrome.runtime.lastError;
          resolve(items || {});
        });
      });
      return liveSaveRaw(res[LIVE_STORAGE_KEY]);
    } catch (_) {}
    return "";
  }

  async function requestSyncFromBackground() {
    if (isEmbedded) {
      try {
        const targetOrigin = window.location.origin !== "null" ? window.location.origin : "*";
        window.parent.postMessage({ type: "pokecatch-viewer-action", action: "sync" }, targetOrigin);
      } catch (_) {}
      return;
    }
    if (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.sendMessage === "function") {
      try {
        await new Promise((resolve) => {
          chrome.runtime.sendMessage({ type: "PCG_PULL_SAVE_NOW" }, () => {
            void chrome.runtime.lastError;
            resolve();
          });
        });
      } catch (_) {}
    }
    const revision = saveRevision;
    const liveRaw = await pullLiveFromExtensionStorage();
    if (liveRaw && revision === saveRevision) applySaveRaw(liveRaw);
  }

  async function readImportedFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const api = root.PokecatchOfflinePredictor;
      const parsed = api && typeof api.extractSave === "function" ? api.extractSave(text) : null;
      if (!parsed) {
        alert("无法识别存档：请导入完整的 Poke'Catch 存档 JSON / JS.txt（需包含 lastTick）。");
        return;
      }
      try {
        localStorage.setItem(GUIDE_CACHE_SAVE_KEY, parsed.raw);
      } catch (_) {}
      applySaveRaw(parsed.raw, { forceReset: true });
      if (isEmbedded) {
        try {
          const targetOrigin = window.location.origin !== "null" ? window.location.origin : "*";
          window.parent.postMessage(
            { type: "pokecatch-viewer-save-import", raw: parsed.raw, fileName: file.name || "import.json" },
            targetOrigin
          );
        } catch (_) {}
      }
    } catch (e) {
      alert("读取存档文件失败：" + ((e && e.message) || e));
    }
  }

  // -------------------------------------------------------------------------
  // 500-Round Auto Seed Reroller Bridge (via bg-companion PCG_QOL_ACTION)
  // -------------------------------------------------------------------------
  const rerollUi = {
    prefEnabled: true,
    busy: false,
    pollTimer: 0,
    pollInFlight: false,
    targetUpdating: false,
    targetReqSeq: 0,
    lastState: null,
    notice: "",
    noticeTone: ""
  };

  function fmtSimMinutes(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n <= 0) return "0";
    return (n / 60000).toFixed(1).replace(/\.0$/, "");
  }

  function clampRerollMin(raw, fallback) {
    const fb = Number.isFinite(Number(fallback)) ? Number(fallback) : 15;
    const str = raw == null ? "" : String(raw).trim();
    if (!str) return Math.max(1, Math.min(480, Math.round(fb)));
    const n = Number(str);
    if (!Number.isFinite(n)) return Math.max(1, Math.min(480, Math.round(fb)));
    return Math.max(1, Math.min(480, Math.round(n)));
  }

  function fmtRerollDur(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n < 0) return "0 秒";
    const sec = Math.round(n / 1000);
    if (sec < 60) return `${sec} 秒`;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m < 60) return s ? `${m} 分 ${s} 秒` : `${m} 分`;
    const h = Math.floor(m / 60);
    const rm = m % 60;
    return rm ? `${h} 小时 ${rm} 分` : `${h} 小时`;
  }

  function formatRerollError(code, fallback) {
    const map = {
      offline_reroll_disabled: "请在「设置」中开启离线刷种。",
      already_running: "游戏页正在刷种中。",
      pilot_busy: "挂机忙碌中，请稍后再试。",
      invalid_zone: "请先进入传说区域、超级团本或每日团本。",
      running_in_other_tab: "其他标签页正在刷种，可点击「接管」。",
      nothing_to_takeover: "无可接管任务。",
      not_running: "当前未在刷种中。",
      invalid_target: "目标时间需在 1–480 分钟之间。",
      busy: "游戏页计算中，请稍候。"
    };
    return map[code] || fallback || code || "操作未完成";
  }

  function sendExtMessage(msg) {
    if (typeof chrome === "undefined" || !chrome.runtime || typeof chrome.runtime.sendMessage !== "function") {
      return Promise.resolve({ ok: false, error: "当前不在扩展运行环境，无法控制游戏页刷种。" });
    }
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (res) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            resolve({ ok: false, error: chrome.runtime.lastError.message || "扩展后台无响应" });
            return;
          }
          resolve(res || { ok: false, error: "无响应" });
        });
      } catch (e) {
        resolve({ ok: false, error: String((e && e.message) || e) });
      }
    });
  }

  async function loadRerollPref() {
    if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local) return true;
    try {
      const items = await new Promise((resolve) => {
        chrome.storage.local.get(QOL_PREFS_STORAGE_KEY, (res) => {
          void chrome.runtime.lastError;
          resolve(res || {});
        });
      });
      const qol = items[QOL_PREFS_STORAGE_KEY];
      if (qol && typeof qol === "object" && qol.offlineReroll === false) return false;
    } catch (_) {}
    return true;
  }

  const REROLL_BOSS_NAMES = Object.freeze({
    144: "急冻鸟", 145: "闪电鸟", 146: "火焰鸟", 150: "超梦", 151: "梦幻",
    243: "雷公", 244: "炎帝", 245: "水君", 249: "洛奇亚", 250: "凤王", 251: "时拉比",
    377: "雷吉洛克", 378: "雷吉艾斯", 379: "雷吉斯奇鲁", 380: "拉帝亚斯", 381: "拉帝欧斯",
    382: "盖欧卡", 383: "固拉多", 384: "烈空坐", 385: "基拉祈", 386: "代欧奇希斯",
    38601: "代欧奇希斯 (攻击形态)", 38602: "代欧奇希斯 (防御形态)", 38603: "代欧奇希斯 (速度形态)",
    480: "由克希", 481: "艾姆利多", 482: "亚克诺姆", 483: "帝牙卢卡", 484: "帕路奇亚",
    485: "席多蓝恩", 486: "雷吉奇卡斯", 487: "骑拉帝纳", 48701: "骑拉帝纳 (起源形态)",
    488: "克雷色利亚", 489: "霏欧纳", 490: "玛纳霏", 491: "达克莱伊",
    492: "谢米", 49201: "谢米 (天空形态)", 493: "阿尔宙斯",
    49301: "阿尔宙斯 (火)", 49302: "阿尔宙斯 (水)", 49303: "阿尔宙斯 (草)", 49304: "阿尔宙斯 (电)",
    49305: "阿尔宙斯 (冰)", 49306: "阿尔宙斯 (格斗)", 49307: "阿尔宙斯 (毒)", 49308: "阿尔宙斯 (地面)",
    49309: "阿尔宙斯 (飞行)", 49310: "阿尔宙斯 (超能力)", 49311: "阿尔宙斯 (虫)", 49312: "阿尔宙斯 (岩石)",
    49313: "阿尔宙斯 (幽灵)", 49314: "阿尔宙斯 (龙)", 49315: "阿尔宙斯 (恶)", 49316: "阿尔宙斯 (钢)",
    49317: "阿尔宙斯 (妖精)", 494: "比克提尼",
    638: "勾帕路翁", 639: "代拉基翁", 640: "毕力吉翁",
    641: "龙卷云", 64101: "龙卷云 (灵兽形态)", 642: "雷电云", 64201: "雷电云 (灵兽形态)",
    643: "莱希拉姆", 644: "捷克罗姆", 645: "土地云", 64501: "土地云 (灵兽形态)",
    646: "酋雷姆", 64601: "暗黑酋雷姆", 64602: "焰白酋雷姆",
    647: "凯路迪欧", 648: "美洛耶塔", 64801: "美洛耶塔 (舞步形态)",
    649: "盖诺赛克特", 64901: "盖诺赛克特 (水流卡带)", 64902: "盖诺赛克特 (闪电卡带)",
    64903: "盖诺赛克特 (火焰卡带)", 64904: "盖诺赛克特 (冰冻卡带)",
    716: "哲尔尼亚斯", 717: "伊裴尔塔尔", 718: "基格尔德", 719: "蒂安希",
    720: "胡帕", 72001: "解放胡帕", 721: "波尔凯尼恩",
    70031: "超级妙蛙花", 70061: "超级喷火龙X", 70062: "超级喷火龙Y", 70091: "超级水箭龟",
    70151: "超级大针蜂", 70181: "超级大比鸟", 70651: "超级胡地", 70801: "超级呆壳兽",
    70941: "超级耿鬼", 71151: "超级袋兽", 71271: "超级凯罗斯", 71301: "超级暴鲤龙",
    71421: "超级化石翼龙", 71501: "超级超梦X", 71502: "超级超梦Y", 71811: "超级电龙",
    72081: "超级大钢蛇", 72121: "超级巨钳螳螂", 72141: "超级赫拉克罗斯", 72291: "超级黑鲁加",
    72481: "超级班基拉斯", 72541: "超级蜥蜴王", 72571: "超级火焰鸡", 72601: "超级巨沼怪",
    72821: "超级沙奈朵", 73021: "超级勾魂眼", 73031: "超级大嘴娃", 73061: "超级波士可多拉",
    73081: "超级恰雷姆", 73101: "超级雷电兽", 73191: "超级巨牙鲨", 73231: "超级喷火驼",
    73341: "超级七夕青鸟", 73541: "超级诅咒娃娃", 73591: "超级阿勃梭鲁", 73621: "超级冰鬼护",
    73731: "超级暴飞龙", 73761: "超级巨金怪", 73801: "超级拉帝亚斯", 73811: "超级拉帝欧斯",
    73821: "原始盖欧卡", 73831: "原始固拉多", 73841: "超级烈空坐", 74281: "超级长耳兔",
    74451: "超级烈咬陆鲨", 74481: "超级路卡利欧", 74601: "超级暴雪王", 74751: "超级艾路雷朵",
    75311: "超级差不多娃娃", 77191: "超级蒂安希"
  });

  function resolveRerollMonName(id) {
    const n = Number(id);
    if (!Number.isFinite(n) || n <= 0) return "";
    const hashFallback = "#" + n;
    try {
      const fromDex = root.PCC?.dex?.name?.(n);
      if (fromDex && typeof fromDex === "string" && fromDex !== hashFallback) return fromDex;
    } catch (_) {}
    try {
      const fromOverlay = root.MegaDexOverlay?.speciesName?.(n);
      if (fromOverlay && typeof fromOverlay === "string" && fromOverlay !== hashFallback) return fromOverlay;
    } catch (_) {}
    try {
      const formsMap = root.formNames || (typeof formNames !== "undefined" ? formNames : null);
      if (formsMap && Object.prototype.hasOwnProperty.call(formsMap, n) && formsMap[n]) {
        return String(formsMap[n]);
      }
    } catch (_) {}
    if (Object.prototype.hasOwnProperty.call(REROLL_BOSS_NAMES, n)) {
      return REROLL_BOSS_NAMES[n];
    }
    try {
      const spList = root.species || (typeof species !== "undefined" ? species : null);
      if (Array.isArray(spList)) {
        const hit = spList.find((row) => Array.isArray(row) && Number(row[0]) === n);
        if (hit && hit[1]) return String(hit[1]);
      }
    } catch (_) {}
    const special = root.PokecatchOfflinePredictor?.SPECIAL_NAMES?.[n];
    if (special) return String(special);
    return "";
  }

  function formatRerollFoeTag(id) {
    if (id == null || id === "") return "#?";
    const name = resolveRerollMonName(id);
    return name ? `${name} #${id}` : `#${id}`;
  }

  function inspectRerollZone(raw) {
    const s = unwrapSaveObject(raw);
    if (!s) return { kind: "empty", ready: false, text: "未检测到存档" };
    const hint = "（投球按 bossN 固定序列，刷种仅重随战斗）";
    const raid = s.adv && s.adv.event;
    if (raid && raid.raid && !raid.fete && raid.date !== "fete15") {
      return {
        kind: "raid",
        ready: true,
        text: `可刷种 · 每日团本 ${raid.reg || ""} (${formatRerollFoeTag(raid.id)})${hint}`
      };
    }
    const z = s.adv && s.adv.zone;
    if (!z) {
      return {
        kind: "wild",
        ready: false,
        text: "当前在野外路线（仅传说区域、超级团本和每日团本可刷种）"
      };
    }
    if (z.riddle) {
      return {
        kind: "riddle",
        ready: false,
        text: "当前处于解谜阶段，离线无法刷种"
      };
    }
    const foeId = z.foe != null ? z.foe : z.id;
    const isMega = Boolean(z.mcap || (z.chroma && z.mega));
    if (z.elite && !(z.chroma >= 1) && !z.mcap) {
      return {
        kind: "elite",
        ready: false,
        text: `当前为精英阶段 (${formatRerollFoeTag(foeId)})，离线无法刷种`
      };
    }
    const label = isMega ? "超级团本" : "传说区域";
    return {
      kind: isMega ? "mega" : "legend",
      ready: true,
      text: `可刷种 · ${label} (${formatRerollFoeTag(foeId)}${z.chroma >= 1 ? " · 异色" : ""})${hint}`
    };
  }

  function renderRerollZone(raw) {
    const el = $("offpred-reroll-zone");
    if (!el) return;
    const info = inspectRerollZone(raw);
    el.className = "offpred-reroll-zone" + (info.ready ? " is-ready" : (info.kind === "empty" ? "" : " is-blocked"));
    el.textContent = info.text;
  }

  function syncPresetButtons(targetMin) {
    const wrap = $("offpred-reroll-presets");
    if (!wrap) return;
    const btns = wrap.querySelectorAll("[data-reroll-min]");
    for (const btn of btns) {
      const v = Number(btn.getAttribute("data-reroll-min"));
      btn.classList.toggle("is-active", v === targetMin);
    }
  }

  function saveRerollFormPrefs() {
    const minEl = $("offpred-reroll-min");
    const targetMin = clampRerollMin(minEl && minEl.value, 15);
    if (minEl) minEl.value = String(targetMin);
    syncPresetButtons(targetMin);
    try {
      localStorage.setItem(REROLL_FORM_KEY, JSON.stringify({ targetMin }));
    } catch (_) {}
    return { targetMin };
  }

  function restoreRerollFormPrefs() {
    const minEl = $("offpred-reroll-min");
    let targetMin = 15;
    try {
      const raw = localStorage.getItem(REROLL_FORM_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.targetMin != null && Number.isFinite(Number(parsed.targetMin))) {
          targetMin = clampRerollMin(parsed.targetMin, 15);
        }
      }
    } catch (_) {}
    if (minEl) minEl.value = String(targetMin);
    syncPresetButtons(targetMin);
  }

  function renderRerollCard() {
    const chip = $("offpred-reroll-chip");
    const statusBox = $("offpred-reroll-status");
    const startBtn = $("offpred-reroll-start");
    const stopBtn = $("offpred-reroll-stop");
    const takeBtn = $("offpred-reroll-takeover");
    const minEl = $("offpred-reroll-min");
    const presetsWrap = $("offpred-reroll-presets");
    if (!chip || !statusBox) return;

    const st = rerollUi.lastState;
    const running = Boolean(st && st.running);
    const otherTab = Boolean(st && st.runningOtherTab);
    const maxRounds = Math.max(1, Number(st && st.maxRounds) || 500);
    const doneCount = Math.max(0, Number(st && st.count) || 0);
    const curRound = Math.min(doneCount + 1, maxRounds);
    const liveTargetMin =
      st && Number.isFinite(Number(st.targetMin)) && Number(st.targetMin) > 0
        ? Number(st.targetMin)
        : st && Number(st.targetMs) > 0
          ? Number(st.targetMs) / 60000
          : 15;
    const targetMinLabel =
      st && Number(st.targetMs) > 0
        ? fmtSimMinutes(st.targetMs)
        : String(Math.round(liveTargetMin * 10) / 10);

    chip.className = "offpred-pill";
    if (!rerollUi.prefEnabled) {
      chip.textContent = "设置中已关闭";
    } else if (running) {
      chip.classList.add("is-gold");
      chip.textContent = `刷种中 ${curRound}/${maxRounds}`;
    } else if (otherTab) {
      chip.classList.add("is-gold");
      chip.textContent = "其他标签运行中";
    } else if (st && st.result) {
      chip.classList.add("is-teal");
      chip.textContent = "预计耗时达标";
    } else {
      chip.classList.add("is-teal");
      chip.textContent = "已启用 · 待机";
    }

    if (startBtn) startBtn.disabled = rerollUi.busy || running || !rerollUi.prefEnabled;
    if (stopBtn) stopBtn.disabled = rerollUi.busy;
    if (takeBtn) takeBtn.hidden = !otherTab;

    if (minEl) {
      minEl.disabled = otherTab;
      if (running && !rerollUi.targetUpdating && document.activeElement !== minEl) {
        const syncedMin = clampRerollMin(liveTargetMin, 15);
        if (Number(minEl.value) !== syncedMin) {
          minEl.value = String(syncedMin);
        }
        syncPresetButtons(syncedMin);
      }
    }
    if (presetsWrap) {
      const btns = presetsWrap.querySelectorAll("[data-reroll-min]");
      for (const btn of btns) {
        btn.disabled = otherTab;
      }
    }

    let text = "";
    let tone = "";
    if (rerollUi.notice) {
      text = rerollUi.notice;
      tone = rerollUi.noticeTone;
    } else if (running) {
      const bestPart = st.best ? ` · 当前最快 ${fmtRerollDur(st.best.elapsed)}` : "";
      text = `第 ${curRound}/${maxRounds} 轮（目标 ≤ ${targetMinLabel} 分）· ${st.phase || "运行中…"}${bestPart}`;
      tone = "is-running";
    } else if (otherTab) {
      text = `另一个游戏标签页正在执行第 ${curRound}/${maxRounds} 轮刷种，可点击「接管当前页」切过来继续。`;
      tone = "is-running";
    } else if (st && st.result) {
      text = `✅ 共试 ${doneCount} 轮，预计离线 ${fmtRerollDur(st.result.elapsed)} 后抓获 ${st.result.foeName || "目标"}。请关闭游戏，按建议时间重进（默认含 3 分钟缓冲，最多 8 小时）。取消「快速模式」可重算完整收益。`;
      tone = "is-ok";
    } else if (st && st.stopped) {
      text = `上次刷种已停止：${st.stopped}${doneCount ? `（已试 ${doneCount} 轮）` : ""}`;
      tone = "";
    }

    if (text) {
      statusBox.hidden = false;
      statusBox.className = "offpred-reroll-status" + (tone ? " " + tone : "");
      const hasSimProg = Boolean(
        !rerollUi.notice &&
        running &&
        st &&
        st.simRunning &&
        st.progress &&
        Number(st.progress.max) > 0
      );
      const pct = hasSimProg
        ? Math.max(0, Math.min(100, (Number(st.progress.elapsed) / Number(st.progress.max)) * 100))
        : null;
      const subLines = [];
      if (hasSimProg) {
        subLines.push(
          `已推演 ${fmtSimMinutes(st.progress.elapsed)} / ${fmtSimMinutes(st.progress.max)} 分 (${Math.round(pct)}%) · 超过阈值自动重刷`
        );
      }
      if (!rerollUi.notice && running && st && st.last && st.last.kind === "overTarget") {
        const lastCutoff = Number(st.last.cutoffMs) > 0 ? fmtSimMinutes(st.last.cutoffMs) : targetMinLabel;
        subLines.push(`上轮 >${lastCutoff} 分已提前重刷`);
      }
      const subHtml = subLines
        .map((line) => `<div style="margin-top:4px;font-size:0.8125rem;line-height:1.45;opacity:0.92;">${escHtml(line)}</div>`)
        .join("");
      statusBox.innerHTML =
        `<div>${escHtml(text)}</div>` +
        subHtml +
        (pct != null ? `<div class="offpred-reroll-prog"><div class="offpred-reroll-prog-fill" style="width:${pct.toFixed(1)}%"></div></div>` : "");
    } else {
      statusBox.hidden = true;
      statusBox.textContent = "";
    }

    if (running || otherTab) {
      if (!rerollUi.pollTimer) {
        rerollUi.pollTimer = window.pcgViewerPoll(() => refreshRerollState(true), 500);
      }
    } else if (rerollUi.pollTimer) {
      rerollUi.pollTimer();
      rerollUi.pollTimer = 0;
    }
  }

  async function refreshRerollState(silent) {
    if (silent && (rerollUi.pollInFlight || rerollUi.targetUpdating || rerollUi.busy)) return;
    const reqSeqBefore = rerollUi.targetReqSeq;
    if (silent) rerollUi.pollInFlight = true;
    try {
      const res = await sendExtMessage({ type: "PCG_QOL_ACTION", action: "getOfflineRerollState" });
      if (silent && (rerollUi.targetUpdating || reqSeqBefore !== rerollUi.targetReqSeq)) return;
      const inner = res && res.response;
      if (res && res.ok && inner && inner.ok && inner.state) {
        rerollUi.lastState = inner.state;
        if (silent || inner.state.running || inner.state.runningOtherTab || inner.state.result || inner.state.stopped) {
          rerollUi.notice = "";
          rerollUi.noticeTone = "";
        } else {
          rerollUi.notice = `已连接游戏页：当前待机（已试 ${inner.state.count || 0} / ${inner.state.maxRounds || 500} 轮）。`;
          rerollUi.noticeTone = "is-ok";
        }
      } else if (!silent) {
        rerollUi.notice = (res && res.error) || "未检测到活跃游戏标签页，请打开 Poke'Catch 游戏页后重试。";
        rerollUi.noticeTone = "is-err";
      }
      renderRerollCard();
    } finally {
      if (silent) rerollUi.pollInFlight = false;
    }
  }

  async function updateRerollTarget(targetMin) {
    const clamped = clampRerollMin(targetMin, 15);
    const reqSeq = ++rerollUi.targetReqSeq;
    rerollUi.targetUpdating = true;
    try {
      const res = await sendExtMessage({
        type: "PCG_QOL_ACTION",
        action: "updateOfflineRerollTarget",
        targetMin: clamped
      });
      if (reqSeq !== rerollUi.targetReqSeq) return;
      const inner = res && res.response;
      if (res && res.ok && inner && inner.ok) {
        if (inner.state) {
          rerollUi.lastState = inner.state;
        } else if (rerollUi.lastState) {
          rerollUi.lastState = Object.assign({}, rerollUi.lastState, {
            targetMin: clamped,
            targetMs: clamped * 60000
          });
        }
        rerollUi.notice = "";
        rerollUi.noticeTone = "";
      } else {
        const errCode = (inner && inner.error) || (res && res.error) || "";
        const errMsg = (inner && inner.message) || "";
        if (errCode === "not_running") {
          rerollUi.targetUpdating = false;
          await refreshRerollState(true);
          return;
        }
        rerollUi.notice = formatRerollError(errCode, errMsg);
        rerollUi.noticeTone = "is-err";
      }
    } finally {
      if (reqSeq === rerollUi.targetReqSeq) {
        rerollUi.targetUpdating = false;
        renderRerollCard();
      }
    }
  }

  function commitRerollTargetInput() {
    const { targetMin } = saveRerollFormPrefs();
    if (rerollUi.lastState && rerollUi.lastState.running) {
      updateRerollTarget(targetMin);
    }
  }

  async function startReroll() {
    const { targetMin } = saveRerollFormPrefs();
    rerollUi.busy = true;
    rerollUi.notice = `正在连接游戏页启动 500 轮刷种（目标 ≤ ${targetMin} 分）…`;
    rerollUi.noticeTone = "is-running";
    renderRerollCard();
    try {
      const res = await sendExtMessage({
        type: "PCG_QOL_ACTION",
        action: "startOfflineReroll",
        targetMin,
        mode: ""
      });
      const inner = res && res.response;
      if (res && res.ok && inner && inner.ok) {
        rerollUi.lastState = inner.state || rerollUi.lastState;
        rerollUi.notice = "";
        rerollUi.noticeTone = "";
      } else {
        const errCode = (inner && inner.error) || (res && res.error) || "";
        const errMsg = (inner && inner.message) || "";
        rerollUi.notice = formatRerollError(errCode, errMsg);
        rerollUi.noticeTone = "is-err";
        if (errCode === "running_in_other_tab") await refreshRerollState(true);
      }
    } finally {
      rerollUi.busy = false;
      renderRerollCard();
    }
  }

  async function stopReroll() {
    rerollUi.busy = true;
    renderRerollCard();
    try {
      const res = await sendExtMessage({ type: "PCG_QOL_ACTION", action: "stopOfflineReroll" });
      const inner = res && res.response;
      if (res && res.ok && inner && inner.ok) {
        rerollUi.lastState = inner.state || Object.assign({}, rerollUi.lastState, { running: false, runningOtherTab: false, stopped: "手动停止" });
        rerollUi.notice = "已停止离线自动刷种子。";
        rerollUi.noticeTone = "";
      } else {
        rerollUi.notice = (res && res.error) || "未检测到活跃游戏页";
        rerollUi.noticeTone = "is-err";
      }
    } finally {
      rerollUi.busy = false;
      renderRerollCard();
    }
  }

  async function takeOverReroll() {
    rerollUi.busy = true;
    renderRerollCard();
    try {
      const res = await sendExtMessage({ type: "PCG_QOL_ACTION", action: "takeOverOfflineReroll" });
      const inner = res && res.response;
      if (res && res.ok && inner && inner.ok) {
        rerollUi.lastState = inner.state || rerollUi.lastState;
        rerollUi.notice = "";
        rerollUi.noticeTone = "";
      } else {
        rerollUi.notice = formatRerollError((inner && inner.error) || (res && res.error));
        rerollUi.noticeTone = "is-err";
      }
    } finally {
      rerollUi.busy = false;
      renderRerollCard();
    }
  }

  function wirePageControls() {
    const fileInput = $("file");
    const importBtn = $("importBtn");
    const syncBtn = $("offpred-sync-btn");
    const dropZone = $("dropZone");
    const rerollStart = $("offpred-reroll-start");
    const rerollStop = $("offpred-reroll-stop");
    const rerollTake = $("offpred-reroll-takeover");
    const rerollRefresh = $("offpred-reroll-refresh");
    const rerollMin = $("offpred-reroll-min");
    const rerollPresets = $("offpred-reroll-presets");

    restoreRerollFormPrefs();
    if (rerollMin) {
      rerollMin.addEventListener("change", commitRerollTargetInput);
      rerollMin.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          rerollMin.blur();
        }
      });
      rerollMin.addEventListener("input", () => {
        const val = Math.round(Number(rerollMin.value) || 0);
        syncPresetButtons(val);
      });
    }
    if (rerollPresets) {
      rerollPresets.addEventListener("click", (ev) => {
        const btn = ev.target && ev.target.closest && ev.target.closest("[data-reroll-min]");
        if (!btn || btn.disabled) return;
        const val = Number(btn.getAttribute("data-reroll-min"));
        if (rerollMin && Number.isFinite(val)) {
          rerollMin.value = String(val);
          commitRerollTargetInput();
        }
      });
    }
    if (rerollStart) rerollStart.addEventListener("click", startReroll);
    if (rerollStop) rerollStop.addEventListener("click", stopReroll);
    if (rerollTake) rerollTake.addEventListener("click", takeOverReroll);
    if (rerollRefresh) rerollRefresh.addEventListener("click", () => refreshRerollState(false));

    if (importBtn && fileInput) {
      importBtn.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", (ev) => {
        const f = ev.target && ev.target.files && ev.target.files[0];
        if (f) readImportedFile(f);
        ev.target.value = "";
      });
    }

    if (syncBtn) {
      syncBtn.addEventListener("click", () => {
        requestSyncFromBackground();
      });
    }

    if (dropZone) {
      dropZone.addEventListener("dragover", (ev) => ev.preventDefault());
      dropZone.addEventListener("drop", (ev) => {
        ev.preventDefault();
        const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
        if (f) readImportedFile(f);
      });
    }
  }

  // Listen to Side Panel theme sync postMessage (embedded & standalone)
  window.addEventListener("message", (event) => {
    if (window.location.origin !== "null" && event.origin && event.origin !== window.location.origin) return;
    const msg = event.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "pokecatch-theme-sync") {
      applyViewerTheme(msg.theme);
      return;
    }
    if (!isEmbedded || event.source !== window.parent) return;
    if (msg.type === "pokecatch-save-sync") {
      if (msg.raw == null || msg.raw === "") {
        applySaveRaw("", { forceReset: true });
        return;
      }
      const text = typeof msg.raw === "string" ? msg.raw : JSON.stringify(msg.raw);
      applySaveRaw(text);
    } else if (msg.type === "pokecatch-save-clear") {
      applySaveRaw("", { forceReset: true });
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === "pcg_viewer_theme" || event.key === "pcg_dex_ui_v1" || event.key === "pcgComp.localPreview.dexUi") {
      const resolved = resolveThemeFromPref(event.newValue);
      if (resolved) applyViewerTheme(resolved, { persist: false });
    }
  });

  function refreshRerollOnResume() {
    if (document.hidden || document.visibilityState === "hidden") return;
    if (!rerollUi.busy && !rerollUi.pollTimer) {
      refreshRerollState(true);
    }
  }
  document.addEventListener("visibilitychange", refreshRerollOnResume);
  window.addEventListener("focus", refreshRerollOnResume);

  // Also stay live-synced with extension storage updates
  try {
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== "local" || !changes) return;
        if (changes[DEX_UI_STORAGE_KEY]) {
          const resolved = resolveThemeFromPref(changes[DEX_UI_STORAGE_KEY].newValue);
          if (resolved) applyViewerTheme(resolved);
        }
        if (changes[QOL_PREFS_STORAGE_KEY]) {
          const qv = changes[QOL_PREFS_STORAGE_KEY].newValue;
          rerollUi.prefEnabled = !(qv && typeof qv === "object" && qv.offlineReroll === false);
          renderRerollCard();
        }
        if (changes[LIVE_STORAGE_KEY]) {
          const nv = changes[LIVE_STORAGE_KEY].newValue;
          const raw = liveSaveRaw(nv);
          if (raw || nv == null) applySaveRaw(raw);
        }
      });
    }
  } catch (_) {}

  async function init() {
    wirePageControls();
    if (!isEmbedded && !hasExplicitUrlTheme && typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      try {
        const items = await new Promise((resolve) => {
          chrome.storage.local.get(DEX_UI_STORAGE_KEY, (res) => {
            void chrome.runtime.lastError;
            resolve(res || {});
          });
        });
        const resolved = resolveThemeFromPref(items[DEX_UI_STORAGE_KEY]);
        if (resolved) applyViewerTheme(resolved);
      } catch (_) {}
    }
    rerollUi.prefEnabled = await loadRerollPref();
    renderRerollZone(lastAppliedRaw);
    renderRerollCard();
    refreshRerollState(true);

    // Try live extension storage first, then localStorage cache
    const liveRaw = await pullLiveFromExtensionStorage();
    if (!saveRevision && liveRaw) {
      applySaveRaw(liveRaw);
    } else if (!saveRevision) {
      try {
        const cached = localStorage.getItem(GUIDE_CACHE_SAVE_KEY) || "";
        if (cached) applySaveRaw(cached);
      } catch (_) {}
    }

    // Signal readiness to Side Panel so it pushes the active save immediately
    if (isEmbedded) {
      try {
        const targetOrigin = window.location.origin !== "null" ? window.location.origin : "*";
        window.parent.postMessage({ type: "pokecatch-viewer-ready" }, targetOrigin);
      } catch (_) {}
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
