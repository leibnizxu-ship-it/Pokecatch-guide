/* Poke'Catch Unified MV3 — Casino In-Page Strategy Panel & Budget-Constrained AUTO-SLOT
 * Enhanced in-place for native page embeds (#screen-casino -> #pcg-casino-panel):
 *  - Mounted strictly OUTSIDE #cs-root / #casino-root via curRoot.after(panelEl) inside .cs-main
 *    so repeated a.UI.morph / innerHTML updates on the casino root/stagebox NEVER delete or flicker it.
 *  - Cross-reload generation takeover (document.documentElement.dataset.pcgCasinoGen) +
 *    dead-extension-context (!chrome.runtime?.id) self-teardown + document-wide host deduplication.
 *  - Default collapsed (默认收起) into a crisp 1-line summary header + [展开 ▾] toggle (persisted).
 *  - Seamless Dark (default) + :root[data-theme="light"] styling with upgraded readable typography
 *    (micro tags >= 12px, body/buttons 13px–14px, titles 14.5px–15px) and data-pcg-own="1".
 *  - Mounted whenever prefs.pageEmbeds !== false || Boolean(prefs.casinoAuto);
 *    AUTO-SLOT strictly NEVER auto-starts without an explicit user click.
 *  - Header Token-Gap Summary Strip (slots/pachi/push): wallet, usable budget, current
 *    tokens, clickable Pinball shiny-gap & Pusher Alakazite-gap tab-jump chips.
 *  - Slots 6-card interactive multiplier grid (×1..×250): memoized scanNextBigHits
 *    (777/BAR distance), budget-capped window coins & ₽/枚, status badges (最优/备选/当前),
 *    click-to-switch native .cs-mult, and inline AUTO/停止 toggle under __PCC_MUTEX__.
 *  - Pachi & Push forecasts, Alakazite pity, and clickable quantity switchers (.cs-pqty/.cs-uqty).
 */
/* global chrome */

(function (root) {
  "use strict";

  function isExtensionContextAlive() {
    try {
      if (typeof chrome !== "undefined" && chrome && "runtime" in chrome) {
        if (!chrome.runtime || !chrome.runtime.id) return false;
      }
    } catch {
      return false;
    }
    return true;
  }

  if (!isExtensionContextAlive()) {
    return;
  }

  try {
    if (typeof root.__PCG_CASINO_AUTO_TEARDOWN__ === "function") {
      root.__PCG_CASINO_AUTO_TEARDOWN__();
    }
  } catch {}

  const GEN_DATA_KEY = "pcgCasinoGen";
  const GEN_ATTR_NAME = "data-pcg-casino-gen";
  const MY_GEN = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;

  function claimGeneration() {
    try {
      const docEl = document.documentElement;
      if (!docEl) return;
      if (docEl.dataset) docEl.dataset[GEN_DATA_KEY] = MY_GEN;
      if (
        typeof docEl.setAttribute === "function" &&
        (typeof docEl.getAttribute !== "function" || docEl.getAttribute(GEN_ATTR_NAME) !== MY_GEN)
      ) {
        docEl.setAttribute(GEN_ATTR_NAME, MY_GEN);
      }
    } catch {}
  }

  function readActiveGeneration() {
    try {
      const docEl = document.documentElement;
      if (!docEl) return MY_GEN;
      if (docEl.dataset && typeof docEl.dataset[GEN_DATA_KEY] === "string" && docEl.dataset[GEN_DATA_KEY]) {
        return docEl.dataset[GEN_DATA_KEY];
      }
      if (typeof docEl.getAttribute === "function") {
        const attrVal = docEl.getAttribute(GEN_ATTR_NAME);
        if (attrVal) return attrVal;
      }
    } catch {}
    return MY_GEN;
  }

  claimGeneration();

  const MUTEX_OWNER = "qol-casino-auto";
  const MUTEX_TTL_MS = 15000;
  const AUTO_TICK_MS = 58;
  const AUTO_FAST_STOP_MIN_MS = 50;

  const UI_FONT_FAMILY =
    (root.PCG_QOL && root.PCG_QOL.UI_FONT_FAMILY) ||
    '"Plus Jakarta Sans","Noto Sans SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",-apple-system,BlinkMacSystemFont,sans-serif';

  // ---------------------------------------------------------------------------
  // 1. Official Casino Constants & Deterministic PRNG (GF 609205 exact match)
  // ---------------------------------------------------------------------------
  const SLOT_STRIPS = [
    ["seven","berry","psy","koki","pika","bar","magneti","berry","psy","koki","seven","pika","magneti","berry","koki","psy","bar","pika","magneti","berry"],
    ["bar","psy","seven","koki","berry","magneti","pika","koki","psy","bar","berry","magneti","seven","pika","koki","psy","berry","magneti","pika","koki"],
    ["koki","seven","psy","berry","magneti","pika","bar","koki","psy","berry","magneti","psy","pika","koki","bar","berry","magneti","psy","pika","koki"]
  ];
  const SLOT_LINE_DEFINITIONS = [
    { id: 1, label: "中横", rows: [1, 1, 1] },
    { id: 2, label: "上横", rows: [0, 0, 0] },
    { id: 3, label: "下横", rows: [2, 2, 2] },
    { id: 4, label: "左上斜", rows: [0, 1, 2] },
    { id: 5, label: "左下斜", rows: [2, 1, 0] }
  ];
  const SLOT_PAYOUTS = { seven: 220, bar: 66, pika: 15, magneti: 12, psy: 10, koki: 8, berry: 6 };
  const SLOT_MULTS = [1, 5, 10, 50, 100, 250];
  const SLOT_REEL_LENGTH = SLOT_STRIPS[0].length;
  const SLOT_LINES = SLOT_LINE_DEFINITIONS.map((d) => d.rows);
  const SLOT_SYMBOL_META = {
    seven: { zh: "777", kind: "seven" },
    bar: { zh: "BAR", kind: "bar" },
    pika: { zh: "皮卡丘", mon: 25, kind: "mon" },
    magneti: { zh: "小磁怪", mon: 81, kind: "mon" },
    psy: { zh: "可达鸭", mon: 54, kind: "mon" },
    koki: { zh: "大舌贝", mon: 90, kind: "mon" },
    berry: { zh: "蔓莓果", item: "razz-berry", kind: "item" }
  };

  const SLOT_HIGH_MULTS = [10, 50, 100, 250];
  const SLOT_LOW_MULTS = [1, 5];
  const SLOT_HIGH_MULT_SET = new Set(SLOT_HIGH_MULTS);
  const SLOT_LOW_MULT_SET = new Set(SLOT_LOW_MULTS);
  const LOW_MULT_MAX_SPINS = 20;
  const SUBOPTIMAL_MAX_SPINS = 20;
  const SLOT_BET_UNIT = 2500;
  const SLOT_BASE_EV = 18485 / 8000;
  const SLOT_EXPECTED_COIN_PRICE = SLOT_BET_UNIT / SLOT_BASE_EV;
  const SLOT_LOOKAHEAD = 250;
  const SLOT_DEEP_LOOKAHEAD = 3000;
  const SUBOPTIMAL_TIER1_MAX_LOSING_SPINS = 5;
  const SUBOPTIMAL_TIER1_MAX_COIN_PRICE = 1250;
  const SUBOPTIMAL_TIER2_MAX_LOSING_SPINS = 12;
  const SUBOPTIMAL_TIER2_MAX_COIN_PRICE = 1460;

  const PACHINKO_QTYS = [100, 50, 10, 5, 1];
  const PACHINKO_GOALS = [
    { at: 25000, id: 137 },
    { at: 50000, id: 233 },
    { at: 100000, id: 474 },
    { at: 150000, id: 556 },
    { at: 200000, id: 707 }
  ];
  const PACHINKO_MYSTERY_POOL = [
    ["exp-candy-s", 19], ["berry-oran", 17], ["berry-pecha", 9], ["cheri-berry", 8.5],
    ["exp-candy-m", 10], ["pinap-berry", 5], ["lansat-berry", 5], ["berry-sitrus", 5],
    ["stone", 4], ["golden-razz-berry", 3], ["nanab-berry", 3], ["enigma-berry", 3],
    ["rowap-berry", 3], ["rare-candy", 1], ["exp-candy-xl", 0.5], ["starf-berry", 1.5],
    ["belue-berry", 2.5]
  ];
  const PACHINKO_BALL_COST = 5;
  const PACHINKO_HIGH_MYSTERIES = new Set(["starf-berry", "belue-berry", "rare-candy", "exp-candy-xl"]);

  const PUSH_SKY_EVERY = 50;
  const PUSH_MEGA_PITY = 3300;
  const PUSH_MEGA_STONE = "alakazite";
  const PUSH_SKY_KINDS = [["gem", 0.55], ["stone", 0.3], ["evo", 0.15]];
  const PUSH_GEM_TIERS = [0.6, 0.28, 0.1, 0.02];
  const PUSH_GEM_TYPES = [
    "normal","fire","water","grass","electric","ice","fighting","poison",
    "ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"
  ];
  const PUSH_EVO_ITEMS = [
    "kings-rock","metal-coat","dragon-scale","prism-scale","deep-sea-tooth","deep-sea-scale"
  ];
  const BASE_STONES = ["fire-stone","water-stone","thunder-stone","leaf-stone","moon-stone"];
  const PUSH_COIN_COST = 10;
  const PUSH_QTYS = [100, 50, 10, 5, 1];

  const REGION_BADGE_CHAPTERS = {
    kanto: [0, 1, 2, 3, 4, 5, 6, 7, 13],
    johto: [14, 15, 16, 17, 18, 19, 21, 23, 29, 30],
    hoenn: [31, 32, 33, 34, 36, 37, 39, 41, 47],
    sinnoh: [48, 49, 50, 51, 52, 53, 55, 58, 64],
    unova: [66, 67, 68, 70, 71, 72, 73, 75, 82],
    kalos: [84, 87, 88, 89, 90, 91, 92, 94, 100]
  };
  const REGION_FIRST_CH = { kanto: 0, johto: 14, hoenn: 31, sinnoh: 48, unova: 66, kalos: 84 };
  const REGION_END_LEAGUE = {
    kanto: [13, "Maître"],
    johto: [29, "Maître Johto"],
    hoenn: [47, "Maître Hoenn"],
    sinnoh: [64, "Maître Sinnoh"],
    unova: [82, "Maître Unys"],
    kalos: [100, "Maître Kalos"]
  };
  const VALID_REGION_KEYS = new Set(["kanto", "johto", "hoenn", "sinnoh", "unova", "kalos"]);
  const GEM_TIERS_ZH = ["普通", "少见", "稀有", "传说", "至尊"];
  const TYPE_ZH_BY_KEY = {
    normal: "一般", fire: "火", water: "水", grass: "草", electric: "电", ice: "冰",
    fighting: "格斗", poison: "毒", ground: "地面", flying: "飞行", psychic: "超能力",
    bug: "虫", rock: "岩石", ghost: "幽灵", dragon: "龙", dark: "恶", steel: "钢", fairy: "妖精"
  };
  const ITEM_ZH_FALLBACK = {
    "exp-candy-s": "经验糖果S", "exp-candy-m": "经验糖果M", "exp-candy-xl": "经验糖果XL",
    "rare-candy": "神奇糖果", "berry-oran": "橙橙果", "berry-pecha": "桃桃果", "berry-sitrus": "文柚果",
    "cheri-berry": "樱子果", "pinap-berry": "凰梨果", "lansat-berry": "兰萨果",
    "golden-razz-berry": "金色蔓莓果", "nanab-berry": "蕉香果", "enigma-berry": "谜芝果",
    "rowap-berry": "嘉珍果", "starf-berry": "星桃果", "belue-berry": "靛莓果",
    "fire-stone": "火之石", "water-stone": "水之石", "thunder-stone": "雷之石",
    "leaf-stone": "叶之石", "moon-stone": "月之石", "sun-stone": "日之石",
    "shiny-stone": "光之石", "dusk-stone": "暗之石", "dawn-stone": "觉醒之石", "ice-stone": "冰之石",
    "kings-rock": "王者之证", "metal-coat": "金属膜", "dragon-scale": "龙之鳞片",
    "prism-scale": "美丽鳞片", "deep-sea-tooth": "深海之牙", "deep-sea-scale": "深海鳞片"
  };
  const MON_ZH_FALLBACK = { 137: "多边兽", 233: "多边兽Ⅱ", 474: "多边兽Z", 556: "沙铃仙人掌", 707: "钥圈儿" };

  const CASINO_H1 = 1779033703 ^ ((24348 << 16) | 41597);
  const CASINO_H2 = (3144134277 | 0) ^ ((15337 << 16) | 49222);

  function isPlainObject(v) {
    return Boolean(v && typeof v === "object" && !Array.isArray(v));
  }

  function escHtml(raw) {
    if (root.PCG_QOL && typeof root.PCG_QOL.escHtml === "function") {
      return root.PCG_QOL.escHtml(raw);
    }
    return String(raw == null ? "" : raw)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtInt(n) {
    return Math.round(+n || 0).toLocaleString("en-US");
  }

  function casinoFixedRoll(seed, domain, key, subIndex) {
    const sub = subIndex || 0;
    const inputText = `${seed}|${domain}|${key}|${sub}`;
    let h1 = CASINO_H1;
    let h2 = CASINO_H2;
    for (let i = 0; i < inputText.length; i++) {
      const ch = inputText.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)) / 9007199254740992;
  }

  function resolveItemNameZh(itemId) {
    return (
      (root.I18N_DATA && root.I18N_DATA["zh-Hans"] && root.I18N_DATA["zh-Hans"].items && root.I18N_DATA["zh-Hans"].items[itemId]) ||
      ITEM_ZH_FALLBACK[itemId] ||
      itemId
    );
  }

  function resolveMonName(speciesId) {
    const n = Number(speciesId);
    if (Number.isFinite(n) && n > 0) {
      try {
        const dex = root.PCC?.dex;
        let dexFallback = "";
        if (dex && typeof dex.name === "function") {
          const dn = dex.name(n);
          if (dn && dn !== `#${n}` && dn !== String(n)) {
            if (typeof dex.has !== "function" || dex.has(n)) return dn;
            dexFallback = dn;
          }
        }
        const ov = root.MegaDexOverlay?.speciesName?.(n);
        if (ov && ov !== `#${n}` && ov !== String(n)) return ov;
        if (dexFallback) return dexFallback;
      } catch (_) {}
    }
    return (
      (root.I18N_DATA && root.I18N_DATA["zh-Hans"] && root.I18N_DATA["zh-Hans"].pokemon && root.I18N_DATA["zh-Hans"].pokemon[speciesId] && root.I18N_DATA["zh-Hans"].pokemon[speciesId][0]) ||
      MON_ZH_FALLBACK[speciesId] ||
      `#${speciesId}`
    );
  }

  function regionOfChapterIndex(ch) {
    if (ch < 0 || ch >= 102) return "kanto";
    if (ch >= 84) return "kalos";
    if (ch >= 66) return "unova";
    if (ch >= 48) return "sinnoh";
    if (ch >= 31) return "hoenn";
    if (ch >= 14) return "johto";
    return "kanto";
  }

  function isRegionDone(saveState, regionKey) {
    const meta = REGION_END_LEAGUE[regionKey];
    if (!meta || !saveState) return false;
    const unlocked = Math.floor(+saveState.adv?.unlocked || 0);
    const badges = Array.isArray(saveState.adv?.badges) ? saveState.adv.badges : [];
    return unlocked > meta[0] || badges.includes(meta[1]);
  }

  function resolveShopState(saveState) {
    const s = isPlainObject(saveState) ? saveState : {};
    const unlocked = Math.max(0, Math.floor(+s.adv?.unlocked || 0));
    const openRegions = new Set(["kanto", ...(Array.isArray(s.travel?.to) ? s.travel.to : [])]);
    let shopReg = "kanto";
    if (s.link?.side === "from" && VALID_REGION_KEYS.has(s.link.from)) {
      shopReg = s.link.from;
    } else {
      let probe = unlocked;
      while (probe > 0 && !openRegions.has(regionOfChapterIndex(probe))) probe--;
      shopReg = regionOfChapterIndex(probe);
    }
    const badgeChapters = REGION_BADGE_CHAPTERS[shopReg] || REGION_BADGE_CHAPTERS.kanto;
    let shopBadges = 0;
    for (const ch of badgeChapters) {
      if (ch < unlocked) shopBadges++;
    }
    const stones = [...BASE_STONES];
    if (unlocked >= REGION_FIRST_CH.johto && openRegions.has("johto")) stones.push("sun-stone");
    if (unlocked >= REGION_FIRST_CH.sinnoh && openRegions.has("sinnoh")) {
      stones.push("shiny-stone", "dusk-stone", "dawn-stone", "ice-stone");
    }
    return { unlocked, shopReg, shopBadges, stones };
  }

  function resolveMegaStoneState(saveState, stoneKey, isShiny) {
    const bucket = isShiny ? saveState?.mega?.s : saveState?.mega?.g;
    const entry = bucket && bucket[stoneKey];
    if (!Array.isArray(entry)) return { ready: 0, used: 0, found: false };
    const ready = Math.max(0, Math.floor(+entry[0] || 0));
    const used = Math.max(0, Math.floor(+entry[1] || 0));
    return { ready, used, found: ready + used > 0 };
  }

  // ---------------------------------------------------------------------------
  // 2. Slot Spin Evaluation & Budget-Constrained Optimal Planner
  // ---------------------------------------------------------------------------
  const slotTrackCache = new Map();
  const bigHitCache = new Map();
  const BIG_HIT_SCAN_LIMIT = 500;
  const slotSpinMemo = { seed: "", maps: {} };

  function computeSpinPacked(seed, reelSpec, spinSeq) {
    const rollKey = `${reelSpec}:${spinSeq}`;
    const c0 = Math.min(SLOT_REEL_LENGTH - 1, Math.floor(casinoFixedRoll(seed, "slot", rollKey, 0) * SLOT_REEL_LENGTH));
    const c1 = Math.min(SLOT_REEL_LENGTH - 1, Math.floor(casinoFixedRoll(seed, "slot", rollKey, 1) * SLOT_REEL_LENGTH));
    const c2 = Math.min(SLOT_REEL_LENGTH - 1, Math.floor(casinoFixedRoll(seed, "slot", rollKey, 2) * SLOT_REEL_LENGTH));
    let basePayout = 0;
    let sevenHits = 0;
    let barHits = 0;
    for (let i = 0; i < SLOT_LINES.length; i++) {
      const rows = SLOT_LINES[i];
      const s0 = SLOT_STRIPS[0][(c0 + rows[0]) % SLOT_REEL_LENGTH];
      const s1 = SLOT_STRIPS[1][(c1 + rows[1]) % SLOT_REEL_LENGTH];
      const s2 = SLOT_STRIPS[2][(c2 + rows[2]) % SLOT_REEL_LENGTH];
      if (s0 === s1 && s1 === s2) {
        basePayout += SLOT_PAYOUTS[s0] || 0;
        if (s0 === "seven") sevenHits++;
        else if (s0 === "bar") barHits++;
      } else if (s0 === "berry" && s1 === "berry") {
        basePayout += 2;
      } else if (s0 === "koki" && s1 === "koki") {
        basePayout += 1;
      }
    }
    return (basePayout << 6) | (sevenHits << 3) | barHits;
  }

  function getSpinPacked(seed, reelSpec, spinSeq) {
    if (slotSpinMemo.seed !== seed) {
      slotSpinMemo.seed = seed;
      slotSpinMemo.maps = {};
    }
    let specCache = slotSpinMemo.maps[reelSpec];
    if (!specCache) specCache = slotSpinMemo.maps[reelSpec] = new Map();
    let packed = specCache.get(spinSeq);
    if (packed === undefined) {
      packed = computeSpinPacked(seed, reelSpec, spinSeq);
      if (specCache.size >= 8192) specCache.clear();
      specCache.set(spinSeq, packed);
    }
    return packed;
  }

  function spinBaseOutcome(seed, reelSpec, spinSeq) {
    const packed = getSpinPacked(seed, reelSpec, spinSeq);
    return { pay: packed >>> 6, sevenHit: (packed >> 3) & 7, barHit: packed & 7 };
  }

  function scanNextBigHits(seed, mult, startSeq, maxScan) {
    const limit = Math.max(1, Math.floor(Number(maxScan) || BIG_HIT_SCAN_LIMIT));
    const seq0 = Math.max(0, Math.floor(Number(startSeq) || 0));
    if (!seed) {
      return {
        mult,
        startSeq: seq0,
        maxScan: limit,
        nextSeven: null,
        nextBar: null,
        nextSevenText: `>${limit}`,
        nextBarText: `>${limit}`
      };
    }
    const reelSpec = `${mult}x3`;
    const cacheKey = `${seed}|${reelSpec}:${seq0}:${limit}`;
    const cached = bigHitCache.get(cacheKey);
    if (cached) return cached;

    let nextSeven = null;
    let nextBar = null;
    for (let k = 1; k <= limit; k++) {
      const packed = getSpinPacked(seed, reelSpec, seq0 + k - 1);
      if (nextSeven === null && ((packed >> 3) & 7) > 0) nextSeven = k;
      if (nextBar === null && (packed & 7) > 0) nextBar = k;
      if (nextSeven !== null && nextBar !== null) break;
    }

    const res = {
      mult,
      startSeq: seq0,
      maxScan: limit,
      nextSeven,
      nextBar,
      nextSevenText: nextSeven !== null ? `+${nextSeven}抽` : `>${limit}`,
      nextBarText: nextBar !== null ? `+${nextBar}抽` : `>${limit}`
    };
    if (bigHitCache.size >= 192) {
      const oldest = bigHitCache.keys().next().value;
      if (oldest !== undefined) bigHitCache.delete(oldest);
    }
    bigHitCache.set(cacheKey, res);
    return res;
  }

  function summarizeSlotTierCard(seed, track, budget, rec, curMult, maxScan) {
    const mult = Number(track?.slotMultiplier ?? track?.mult ?? 1);
    const seq = Math.max(0, Math.floor(Number(track?.seq) || 0));
    const safeBudget = Math.max(0, Number(budget) || 0);
    const bet = SLOT_BET_UNIT * mult;
    const maxAffordableSpins = Math.floor(safeBudget / bet);
    const lookahead = Math.max(1, Number(track?.lookahead) || SLOT_LOOKAHEAD);
    const windowCap = Math.min(lookahead, maxAffordableSpins);
    const firstSpinCoins = Number(track?.firstSpinCoins || 0);
    const hits = scanNextBigHits(seed, mult, seq, maxScan || BIG_HIT_SCAN_LIMIT);
    const isRec = Boolean(rec && rec.mult === mult && !rec.isSuboptimal);
    const isSubopt = Boolean(rec && rec.mult === mult && rec.isSuboptimal);
    const isCurrent = curMult === mult;

    let windowKind = "unaffordable";
    let windowSpins = 0;
    let expectedCoins = 0;
    let windowCost = 0;
    let coinPrice = Infinity;

    if (rec && rec.mult === mult && maxAffordableSpins >= 1) {
      windowKind = rec.isSuboptimal ? "subopt" : "positive";
      windowSpins = Number(rec.spinCount || rec.k || 0);
      expectedCoins = Number(rec.coins || 0);
      windowCost = Number(rec.cost || windowSpins * bet);
      coinPrice = Number.isFinite(rec.coinPrice) ? rec.coinPrice : expectedCoins > 0 ? windowCost / expectedCoins : Infinity;
    } else if (maxAffordableSpins >= 1) {
      const singleSet = new Set([mult]);
      const pos = pickBestPositiveRun([track], singleSet, safeBudget, lookahead, curMult);
      if (pos) {
        windowKind = "positive";
        windowSpins = pos.spinCount;
        expectedCoins = pos.coins;
        windowCost = pos.cost;
        coinPrice = pos.coinPrice;
      } else {
        const sub = pickBestSuboptimalRun([track], singleSet, safeBudget, Math.min(SUBOPTIMAL_MAX_SPINS, windowCap), curMult);
        if (sub) {
          windowKind = "subopt";
          windowSpins = sub.spinCount;
          expectedCoins = sub.coins;
          windowCost = sub.cost;
          coinPrice = sub.coinPrice;
        } else {
          // Check affordable window up to windowCap via raw spins (for tiny budgets or long dry streaks)
          const reelSpec = `${mult}x3`;
          let baseCoins = 0;
          let bestK = 0;
          let bestCoins = 0;
          let bestPrice = Infinity;
          for (let k = 1; k <= windowCap; k++) {
            const spinBase = getSpinPacked(seed, reelSpec, seq + k - 1) >>> 6;
            baseCoins += spinBase;
            if (spinBase > 0 && baseCoins > 0) {
              const c = baseCoins * mult;
              const p = (k * bet) / c;
              if (p < bestPrice - 1e-9) {
                bestPrice = p;
                bestK = k;
                bestCoins = c;
              }
            }
          }
          if (bestK > 0) {
            windowKind = bestPrice <= SLOT_EXPECTED_COIN_PRICE + 1e-9 ? "positive" : "subopt";
            windowSpins = bestK;
            expectedCoins = bestCoins;
            windowCost = bestK * bet;
            coinPrice = bestPrice;
          } else {
            windowKind = "zero";
            windowSpins = windowCap;
            expectedCoins = 0;
            windowCost = windowCap * bet;
            coinPrice = Infinity;
          }
        }
      }
    }

    return {
      mult,
      seq,
      bet,
      maxAffordableSpins,
      affordable: maxAffordableSpins >= 1,
      firstSpinCoins,
      windowKind,
      windowSpins,
      expectedCoins,
      windowCost,
      coinPrice,
      bestPositiveRef: track?.bestPositive || null,
      isRec,
      isSubopt,
      isCurrent,
      nextSeven: hits.nextSeven,
      nextBar: hits.nextBar,
      nextSevenText: hits.nextSevenText,
      nextBarText: hits.nextBarText
    };
  }

  function computeCasinoGaps(saveState, coins) {
    const shop = resolveShopState(saveState);
    const cs = isPlainObject(saveState?.casino) ? saveState.casino : {};
    const nObj = isPlainObject(cs.n) ? cs.n : {};
    const paid = Math.max(0, Math.floor(+nObj.paid || 0));
    const liveMys = Math.max(0, Math.floor(+nObj.mys || 0));
    const ms = resolvePachinkoMilestones(cs, paid, shop.unlocked);
    const pachiTargetName = resolveMonName(ms.target.id);
    const pachiRemStages = ms.remStages.length;
    const pachiNeedTokens = pachiRemStages > 0 ? Math.max(0, ms.target.at - ms.curGauge) : 0;
    const pachiShortTokens = Math.max(0, pachiNeedTokens - Math.max(0, coins || 0));
    const pachiNeedBalls = Math.ceil(pachiNeedTokens / PACHINKO_BALL_COST);

    const pushObj = isPlainObject(cs.push) ? cs.push : {};
    const liveK = Math.max(0, Math.floor(+pushObj.k || 0));
    const mc = Math.max(0, Math.floor(+pushObj.mc || 0));
    const tb = isPlainObject(pushObj.tb) ? pushObj.tb : null;
    const rawGg = Math.max(0, Math.floor(+tb?.gg || 0));
    const gg = rawGg >= PUSH_SKY_EVERY ? 0 : rawGg;
    const coinsToSky = PUSH_SKY_EVERY - gg;
    const hasMegaTag = (rows) =>
      Array.isArray(rows) && rows.some((r) => Array.isArray(r) && typeof r[2] === "string" && r[2].startsWith("it:mega"));
    const onBoardMega = hasMegaTag(tb?.a) || hasMegaTag(tb?.c);
    const regFound = resolveMegaStoneState(saveState, PUSH_MEGA_STONE, false).found;
    const shinyFound = resolveMegaStoneState(saveState, PUSH_MEGA_STONE, true).found;
    const bothFound = regFound && shinyFound;
    const remMegaCoins = bothFound || onBoardMega ? 0 : Math.max(0, PUSH_MEGA_PITY - mc);
    const dropsToMega = calcCoinsUntilMega(remMegaCoins, coinsToSky);
    const pushNeedTokens = dropsToMega * PUSH_COIN_COST;
    const pushShortTokens = Math.max(0, pushNeedTokens - Math.max(0, coins || 0));

    return {
      shop,
      pachi: {
        liveMys,
        paid,
        ms,
        targetName: pachiTargetName,
        remStages: pachiRemStages,
        needTokens: pachiNeedTokens,
        shortTokens: pachiShortTokens,
        needBalls: pachiNeedBalls
      },
      push: {
        liveK,
        mc,
        gg,
        coinsToSky,
        onBoardMega,
        regFound,
        shinyFound,
        bothFound,
        remMegaCoins,
        dropsToMega,
        needTokens: pushNeedTokens,
        shortTokens: pushShortTokens
      }
    };
  }

  function spinDetailedOutcome(seed, mult, spinSeq) {
    const reelSpec = `${mult}x3`;
    const stops = [0, 1, 2].map((col) =>
      Math.min(SLOT_REEL_LENGTH - 1, Math.floor(casinoFixedRoll(seed, "slot", `${reelSpec}:${spinSeq}`, col) * SLOT_REEL_LENGTH))
    );
    const grid = [0, 1, 2].map((r) => [0, 1, 2].map((c) => SLOT_STRIPS[c][(stops[c] + r) % SLOT_REEL_LENGTH]));
    const winMask = [
      [false, false, false],
      [false, false, false],
      [false, false, false]
    ];
    const wins = [];
    let basePay = 0;
    for (const lineDef of SLOT_LINE_DEFINITIONS) {
      const s0 = grid[lineDef.rows[0]][0];
      const s1 = grid[lineDef.rows[1]][1];
      const s2 = grid[lineDef.rows[2]][2];
      let matched = "";
      let count = 0;
      let pay = 0;
      if (s0 === s1 && s1 === s2) {
        matched = s0;
        count = 3;
        pay = SLOT_PAYOUTS[s0] || 0;
      } else if (s0 === "berry" && s1 === "berry") {
        matched = "berry";
        count = 2;
        pay = 2;
      } else if (s0 === "koki" && s1 === "koki") {
        matched = "koki";
        count = 2;
        pay = 1;
      }
      if (pay > 0) {
        basePay += pay;
        for (let c = 0; c < count; c++) winMask[lineDef.rows[c]][c] = true;
        const meta = SLOT_SYMBOL_META[matched];
        const symText = matched === "seven" ? "777" : matched === "bar" ? "BAR" : `${meta?.zh || matched}×${count}`;
        wins.push({ lineId: lineDef.id, lineLabel: lineDef.label, sym: matched, n: count, basePay: pay, coins: pay * mult, symText });
      }
    }
    return { mult, seq: spinSeq, stops, grid, winMask, wins, basePay, coins: basePay * mult };
  }

  function scanSlotTrack(seed, mult, spinSeq, lookahead) {
    const la = lookahead || SLOT_LOOKAHEAD;
    const reelSpec = `${mult}x3`;
    const cacheKey = `${seed}|${reelSpec}:${spinSeq}:${la}`;
    const cached = slotTrackCache.get(cacheKey);
    if (cached) return cached;

    const candidates = [{ k: 0, cost: 0, coins: 0, surplus: 0, sevenHits: 0, barHits: 0, coinPrice: 0 }];
    const minPriceCands = [];
    const bridgeCands = [];
    let baseCoins = 0;
    let sevenHits = 0;
    let barHits = 0;
    let maxSurplus = 0;
    let firstSpinCoins = 0;
    let bestPositive = null;
    let bestSpinNum = 1;
    let bestBaseCoinDen = 0;
    let hasSeenWin = false;
    let losingPrefixSpins = 0;

    for (let k = 1; k <= la; k++) {
      const packed = getSpinPacked(seed, reelSpec, spinSeq + k - 1);
      const spinBase = packed >>> 6;
      const spinCoins = spinBase * mult;
      if (k === 1) firstSpinCoins = spinCoins;
      if (!hasSeenWin) {
        if (spinBase > 0) hasSeenWin = true;
        else losingPrefixSpins++;
      }
      baseCoins += spinBase;
      sevenHits += (packed >> 3) & 7;
      barHits += packed & 7;
      const coins = baseCoins * mult;
      const cost = SLOT_BET_UNIT * mult * k;
      const surplus = coins - SLOT_BASE_EV * mult * k;
      const coinPrice = coins > 0 ? cost / coins : Infinity;
      if (surplus > maxSurplus + 1e-9) {
        maxSurplus = surplus;
        const row = { k, cost, coins, surplus, sevenHits, barHits, coinPrice };
        candidates.push(row);
        bestPositive = row;
      }
      if (baseCoins > 0 && (bestBaseCoinDen === 0 || k * bestBaseCoinDen <= bestSpinNum * baseCoins)) {
        bestSpinNum = k;
        bestBaseCoinDen = baseCoins;
        minPriceCands.push({ k, cost, coins, surplus, coinPrice, sevenHits, barHits });
      }
      if (k <= SUBOPTIMAL_MAX_SPINS && spinBase > 0) {
        bridgeCands.push({ k, cost, coins, surplus, baseSurplus: baseCoins - SLOT_BASE_EV * k, coinPrice, sevenHits, barHits });
      }
    }

    const res = {
      mult,
      slotMultiplier: mult,
      spec: reelSpec,
      seq: spinSeq,
      lookahead: la,
      firstSpinCoins,
      losingPrefixSpins,
      candidates,
      minPriceCands,
      bridgeCands,
      bestPositive
    };
    if (slotTrackCache.size >= 96) {
      const oldest = slotTrackCache.keys().next().value;
      if (oldest !== undefined) slotTrackCache.delete(oldest);
    }
    slotTrackCache.set(cacheKey, res);
    return res;
  }

  function normalizeTrackCandidate(track, raw) {
    const mult = Number(track?.slotMultiplier ?? track?.mult ?? 0);
    const k = Number(raw?.spinCount ?? raw?.k ?? 0);
    const coins = Number(raw?.coins ?? 0);
    const cost = Number(raw?.cost ?? SLOT_BET_UNIT * mult * k);
    const coinPrice = Number.isFinite(raw?.coinPrice) ? Number(raw.coinPrice) : coins > 0 ? cost / coins : Infinity;
    const surplus = Number.isFinite(raw?.surplus) ? Number(raw.surplus) : coins - SLOT_BASE_EV * mult * k;
    const baseSurplus = Number.isFinite(raw?.baseSurplus)
      ? Number(raw.baseSurplus)
      : mult > 0
      ? coins / mult - SLOT_BASE_EV * k
      : -Infinity;
    const losingPrefixSpins = Number.isFinite(track?.losingPrefixSpins)
      ? Number(track.losingPrefixSpins)
      : Number(track?.firstSpinCoins || 0) > 0
      ? 0
      : 1;
    return {
      mult,
      slotMultiplier: mult,
      k,
      spinCount: k,
      cost,
      coins,
      surplus,
      baseSurplus,
      coinPrice,
      sevenHits: Number(raw?.sevenHits || 0),
      barHits: Number(raw?.barHits || 0),
      firstSpinCoins: Number(track?.firstSpinCoins || 0),
      losingPrefixSpins
    };
  }

  function collectTrackEntries(track, prop) {
    const list = Array.isArray(track?.[prop]) ? track[prop] : [];
    return list.map((c) => normalizeTrackCandidate(track, c));
  }

  function isBetterPositive(cand, best, curMult) {
    if (!best) return true;
    if (Math.abs(cand.surplus - best.surplus) > 1e-9) return cand.surplus > best.surplus;
    if (Math.abs(cand.coinPrice - best.coinPrice) > 1e-9) return cand.coinPrice < best.coinPrice;
    if (cand.spinCount !== best.spinCount) return cand.spinCount < best.spinCount;
    const cCur = curMult && cand.mult === curMult ? 1 : 0;
    const bCur = curMult && best.mult === curMult ? 1 : 0;
    if (cCur !== bCur) return cCur > bCur;
    return cand.mult > best.mult;
  }

  function isBetterSuboptimal(cand, best, curMult) {
    if (!best) return true;
    if (Math.abs(cand.baseSurplus - best.baseSurplus) > 1e-9) return cand.baseSurplus > best.baseSurplus;
    if (Math.abs(cand.coinPrice - best.coinPrice) > 1e-9) return cand.coinPrice < best.coinPrice;
    if (cand.spinCount !== best.spinCount) return cand.spinCount < best.spinCount;
    const cCur = curMult && cand.mult === curMult ? 1 : 0;
    const bCur = curMult && best.mult === curMult ? 1 : 0;
    if (cCur !== bCur) return cCur > bCur;
    return cand.mult < best.mult;
  }

  function pickBestPositiveRun(tracks, allowedSet, maxBudget, maxSpinsCap, curMult) {
    let best = null;
    for (const track of tracks) {
      const mult = Number(track?.slotMultiplier ?? track?.mult ?? 0);
      if (!allowedSet.has(mult)) continue;
      const cap = SLOT_LOW_MULT_SET.has(mult) ? Math.min(maxSpinsCap, LOW_MULT_MAX_SPINS) : maxSpinsCap;
      const seen = new Set();
      const entries = [...collectTrackEntries(track, "candidates"), ...collectTrackEntries(track, "minPriceCands")];
      for (const e of entries) {
        if (e.spinCount <= 0 || e.spinCount > cap) continue;
        if (seen.has(e.spinCount)) continue;
        seen.add(e.spinCount);
        if (e.cost > maxBudget || e.coins <= 0) continue;
        if (e.coinPrice > SLOT_EXPECTED_COIN_PRICE + 1e-9) continue;
        if (isBetterPositive(e, best, curMult)) best = e;
      }
    }
    return best;
  }

  function pickBestSuboptimalRun(tracks, allowedSet, maxBudget, maxSpinsCap, curMult) {
    let best = null;
    for (const track of tracks) {
      const mult = Number(track?.slotMultiplier ?? track?.mult ?? 0);
      if (!allowedSet.has(mult)) continue;
      const cap = Math.min(maxSpinsCap, SUBOPTIMAL_MAX_SPINS);
      const hasBridge = Array.isArray(track?.bridgeCands) && track.bridgeCands.length > 0;
      const raw = hasBridge ? collectTrackEntries(track, "bridgeCands") : collectTrackEntries(track, "minPriceCands");
      const entries = raw.length > 0 ? raw : collectTrackEntries(track, "candidates");
      for (const e of entries) {
        if (e.spinCount <= 0 || e.spinCount > cap) continue;
        if (e.cost > maxBudget || e.coins <= 0) continue;
        if (isBetterSuboptimal(e, best, curMult)) best = e;
      }
    }
    return best;
  }

  function recommendSlotStrategy(tracks, budget, curMult) {
    const safeTracks = Array.isArray(tracks) ? tracks : [];
    const safeBudget = Math.max(0, Number(budget) || 0);
    if (safeBudget < SLOT_BET_UNIT) {
      return { recommendation: null, isSuboptimal: false, priority: 0, fallbackTier: null, label: "" };
    }
    const highPos = pickBestPositiveRun(safeTracks, SLOT_HIGH_MULT_SET, safeBudget, Infinity, curMult);
    if (highPos) {
      return {
        recommendation: Object.assign({}, highPos, { isSuboptimal: false, priority: 1, fallbackTier: null, label: "" }),
        isSuboptimal: false,
        priority: 1,
        fallbackTier: null,
        label: ""
      };
    }
    const lowPos = pickBestPositiveRun(safeTracks, SLOT_LOW_MULT_SET, safeBudget, LOW_MULT_MAX_SPINS, curMult);
    if (lowPos) {
      return {
        recommendation: Object.assign({}, lowPos, { isSuboptimal: false, priority: 2, fallbackTier: null, label: "" }),
        isSuboptimal: false,
        priority: 2,
        fallbackTier: null,
        label: ""
      };
    }
    let sub = null;
    let tier = null;
    if (safeBudget >= SLOT_BET_UNIT * 10) {
      sub = pickBestSuboptimalRun(safeTracks, SLOT_HIGH_MULT_SET, safeBudget, SUBOPTIMAL_MAX_SPINS, curMult);
      if (sub) {
        tier =
          sub.losingPrefixSpins <= SUBOPTIMAL_TIER1_MAX_LOSING_SPINS && sub.coinPrice <= SUBOPTIMAL_TIER1_MAX_COIN_PRICE + 1e-9
            ? "step1"
            : sub.losingPrefixSpins <= SUBOPTIMAL_TIER2_MAX_LOSING_SPINS && sub.coinPrice <= SUBOPTIMAL_TIER2_MAX_COIN_PRICE + 1e-9
            ? "step2"
            : "step3_high";
      } else {
        sub = pickBestSuboptimalRun(safeTracks, SLOT_LOW_MULT_SET, safeBudget, LOW_MULT_MAX_SPINS, curMult);
        if (sub) tier = "step3_low";
      }
    } else {
      sub = pickBestSuboptimalRun(safeTracks, SLOT_LOW_MULT_SET, safeBudget, LOW_MULT_MAX_SPINS, curMult);
      if (sub) tier = "low_budget";
    }
    if (!sub) {
      return { recommendation: null, isSuboptimal: false, priority: 0, fallbackTier: null, label: "" };
    }
    const label = `备选方案（约 ${fmtInt(Math.round(sub.coinPrice))}₽/枚）`;
    return {
      recommendation: Object.assign({}, sub, { isSuboptimal: true, priority: 3, fallbackTier: tier, label }),
      isSuboptimal: true,
      priority: 3,
      fallbackTier: tier,
      label
    };
  }

  function solveOptimalSlotPlan(tracks, budget, curMult, lookahead) {
    const la = lookahead || SLOT_LOOKAHEAD;
    const safeTracks = Array.isArray(tracks) ? tracks : [];
    const safeBudget = Math.max(0, Number(budget) || 0);
    const strategy = recommendSlotStrategy(safeTracks, safeBudget, curMult);
    const rec = strategy.recommendation;
    const positiveSteps = rec && !rec.isSuboptimal ? [rec] : [];
    const fallbackStep = rec && rec.isSuboptimal ? rec : null;

    const currentPositiveSurplus = positiveSteps.reduce((s, step) => s + step.surplus, 0);
    let saveUpHint = null;
    let maxUnconstrainedSurplus = 0;
    for (const track of safeTracks) {
      const mult = Number(track?.slotMultiplier ?? track?.mult ?? 0);
      if (SLOT_LOW_MULT_SET.has(mult)) continue;
      const entries = collectTrackEntries(track, "candidates");
      let affordableBest = 0;
      for (const e of entries) {
        if (e.spinCount <= 0 || e.coinPrice > SLOT_EXPECTED_COIN_PRICE + 1e-9) continue;
        if (e.surplus > maxUnconstrainedSurplus) maxUnconstrainedSurplus = e.surplus;
        if (e.cost <= safeBudget && e.surplus > affordableBest) affordableBest = e.surplus;
      }
      for (const e of entries) {
        if (e.spinCount <= 0 || e.cost <= safeBudget) continue;
        if (e.coinPrice > SLOT_EXPECTED_COIN_PRICE + 1e-9) continue;
        const gain = e.surplus - Math.max(affordableBest, currentPositiveSurplus);
        if (gain <= 50) continue;
        const needMore = e.cost - safeBudget;
        if (!saveUpHint || needMore < saveUpHint.needMore || (needMore === saveUpHint.needMore && gain > saveUpHint.gain)) {
          saveUpHint = { mult, k: e.spinCount, cost: e.cost, coins: e.coins, surplus: e.surplus, gain, needMore };
        }
      }
    }
    if (maxUnconstrainedSurplus <= currentPositiveSurplus + 50) saveUpHint = null;

    const totalCost = positiveSteps.reduce((s, step) => s + step.cost, 0);
    const totalCoins = positiveSteps.reduce((s, step) => s + step.coins, 0);
    const totalSurplus = positiveSteps.reduce((s, step) => s + step.surplus, 0);
    const totalSpins = positiveSteps.reduce((s, step) => s + step.spinCount, 0);

    return {
      lookahead: la,
      isDeep: la > SLOT_LOOKAHEAD,
      steps: positiveSteps,
      totalCost,
      totalCoins,
      totalSurplus,
      totalSpins,
      avgCoinPrice: totalCoins > 0 ? totalCost / totalCoins : 0,
      saveUpHint,
      fallbackStep,
      recommendation: rec,
      isSuboptimal: strategy.isSuboptimal,
      priority: strategy.priority,
      fallbackTier: strategy.fallbackTier,
      label: strategy.label
    };
  }

  function resolveAutoSlotAction(saveState, options) {
    const opts = isPlainObject(options) ? options : {};
    const liveMoney = Math.max(0, Math.floor(Number(opts.moneyOverride ?? saveState?.money) || 0));
    const reserveMoney = Math.max(0, Math.floor(Number(opts.reserveMoney) || 0));
    const usableBudget = Math.max(0, liveMoney - reserveMoney);
    if (usableBudget < SLOT_BET_UNIT) {
      return {
        kind: "stop",
        reason: "insufficient_budget",
        usableBudget,
        reserveMoney,
        liveMoney,
        message: reserveMoney > 0 ? "已达保留底金门槛，AUTO 已完成。" : "可用金钱不足 2,500₽，AUTO 已完成。"
      };
    }
    const seed =
      typeof opts.seed === "string" && opts.seed
        ? opts.seed
        : saveState?.trainer
        ? `${saveState.trainer.since ?? ""}:${saveState.trainer.id ?? ""}`
        : "";
    if (!seed) {
      return {
        kind: "stop",
        reason: "missing_seed",
        usableBudget,
        reserveMoney,
        liveMoney,
        message: "缺少存档种子，无法启动策略 AUTO。"
      };
    }
    const persistedSq = isPlainObject(saveState?.casino?.n?.sq) ? saveState.casino.n.sq : {};
    const sqOverride = isPlainObject(opts.sqOverride) ? opts.sqOverride : null;
    const curSlotMult = Number.isInteger(opts.curSlotMult) && opts.curSlotMult > 0 ? opts.curSlotMult : null;
    const getSeq = (mult) => {
      const spec = `${mult}x3`;
      const raw = sqOverride && sqOverride[spec] !== undefined ? sqOverride[spec] : persistedSq[spec];
      return Math.max(0, Math.floor(+raw || 0));
    };

    const baseLa = Math.max(1, Math.floor(Number(opts.lookahead) || SLOT_LOOKAHEAD));
    let activeLa = baseLa;
    let tracks = SLOT_MULTS.map((m) => scanSlotTrack(seed, m, getSeq(m), baseLa));
    let strategy = recommendSlotStrategy(tracks, usableBudget, curSlotMult);
    if ((!strategy.recommendation || strategy.isSuboptimal) && usableBudget > SLOT_BET_UNIT * 10 * baseLa && !opts.lookahead) {
      const deepTracks = SLOT_MULTS.map((m) => scanSlotTrack(seed, m, getSeq(m), SLOT_DEEP_LOOKAHEAD));
      const deepStrategy = recommendSlotStrategy(deepTracks, usableBudget, curSlotMult);
      if (deepStrategy.recommendation && (!deepStrategy.isSuboptimal || !strategy.recommendation)) {
        activeLa = SLOT_DEEP_LOOKAHEAD;
        tracks = deepTracks;
        strategy = deepStrategy;
      }
    }

    if (strategy.recommendation) {
      const rec = strategy.recommendation;
      if (rec.spinCount >= 1 && SLOT_BET_UNIT * rec.mult <= usableBudget) {
        return {
          kind: "spin",
          tier: rec.isSuboptimal ? "suboptimal_bridge" : "positive_ev",
          mult: rec.mult,
          plannedSpins: rec.spinCount,
          cost: rec.cost,
          coins: rec.coins,
          coinPrice: rec.coinPrice,
          recommendation: rec,
          usableBudget,
          reserveMoney,
          liveMoney
        };
      }
    }

    let bestBridge = null;
    for (const mult of SLOT_MULTS) {
      const maxAff = Math.min(activeLa, Math.floor(usableBudget / (SLOT_BET_UNIT * mult)));
      if (maxAff < 1) continue;
      const startSeq = getSeq(mult);
      const reelSpec = `${mult}x3`;
      let baseCoins = 0;
      for (let k = 1; k <= maxAff; k++) {
        const packed = getSpinPacked(seed, reelSpec, startSeq + k - 1);
        const spinBase = packed >>> 6;
        baseCoins += spinBase;
        if (baseCoins <= 0 || spinBase <= 0) continue;
        const coins = baseCoins * mult;
        const cost = k * SLOT_BET_UNIT * mult;
        const coinPrice = cost / coins;
        const baseSurplus = baseCoins - SLOT_BASE_EV * k;
        const cand = { mult, spinCount: k, cost, coins, coinPrice, baseSurplus };
        if (
          !bestBridge ||
          (Math.abs(cand.baseSurplus - bestBridge.baseSurplus) > 1e-9
            ? cand.baseSurplus > bestBridge.baseSurplus
            : Math.abs(cand.coinPrice - bestBridge.coinPrice) > 1e-9
            ? cand.coinPrice < bestBridge.coinPrice
            : cand.spinCount !== bestBridge.spinCount
            ? cand.spinCount < bestBridge.spinCount
            : (curSlotMult && cand.mult === curSlotMult ? 1 : 0) !== (curSlotMult && bestBridge.mult === curSlotMult ? 1 : 0)
            ? curSlotMult && cand.mult === curSlotMult
            : cand.mult < bestBridge.mult)
        ) {
          bestBridge = cand;
        }
      }
    }

    if (bestBridge) {
      return {
        kind: "spin",
        tier: "deep_bridge",
        mult: bestBridge.mult,
        plannedSpins: bestBridge.spinCount,
        cost: bestBridge.cost,
        coins: bestBridge.coins,
        coinPrice: bestBridge.coinPrice,
        baseSurplus: bestBridge.baseSurplus,
        usableBudget,
        reserveMoney,
        liveMoney
      };
    }

    return {
      kind: "stop",
      reason: "tail_zero_coins",
      usableBudget,
      reserveMoney,
      liveMoney,
      message: "剩余预算在各档位可负担抽数内均无中奖，已自动停手保留零头。"
    };
  }

  // ---------------------------------------------------------------------------
  // 3. Pinball Milestones & Pusher Coins-to-Next-Mega Calculators
  // ---------------------------------------------------------------------------
  function rollMysteryRaw(roll) {
    let rem = roll * 100;
    for (const [itemId, weight] of PACHINKO_MYSTERY_POOL) {
      rem -= weight;
      if (rem < 0) return itemId;
    }
    return "exp-candy-s";
  }

  function resolveMysteryDrop(seed, mysIdx, shopBadges, stones) {
    const rawId = rollMysteryRaw(casinoFixedRoll(seed, "mys", mysIdx, 0));
    let itemId = rawId;
    let note = "";
    if (rawId === "exp-candy-xl" && shopBadges < 6) {
      itemId = shopBadges >= 3 ? "exp-candy-m" : "exp-candy-s";
      note = "徽章不足已降档";
    } else if (rawId === "exp-candy-m" && shopBadges < 3) {
      itemId = "exp-candy-s";
      note = "徽章不足已降档";
    } else if (rawId === "stone") {
      const safeStones = Array.isArray(stones) && stones.length > 0 ? stones : BASE_STONES;
      const idx = Math.min(safeStones.length - 1, Math.floor(casinoFixedRoll(seed, "mys", mysIdx, 1) * safeStones.length));
      itemId = safeStones[idx] || "fire-stone";
    }
    return {
      idx: mysIdx,
      rawId,
      itemId,
      itemName: resolveItemNameZh(itemId),
      note,
      isHigh: PACHINKO_HIGH_MYSTERIES.has(itemId)
    };
  }

  const PUSH_POISON_ARCEUS_ID = 49307;

  function hasOwnedPoisonArceus(saveState) {
    if (!isPlainObject(saveState)) return false;
    const isPoisonArceus = (m) => {
      if (!m) return false;
      if (Array.isArray(m)) return Number(m[1]) === PUSH_POISON_ARCEUS_ID;
      return typeof m === "object" && Number(m.id) === PUSH_POISON_ARCEUS_ID;
    };
    if (Array.isArray(saveState.mons) && saveState.mons.some(isPoisonArceus)) return true;
    if (Array.isArray(saveState.mz?.m) && saveState.mz.m.some(isPoisonArceus)) return true;
    if (
      Array.isArray(saveState.pension?.mons) &&
      saveState.pension.mons.some((entry) => isPoisonArceus(entry?.mon ?? entry))
    ) {
      return true;
    }
    if (
      Array.isArray(saveState.under?.slots) &&
      saveState.under.slots.some(
        (slot) => Array.isArray(slot?.mons) && slot.mons.some((m) => m && !m.lent && isPoisonArceus(m))
      )
    ) {
      return true;
    }
    return false;
  }

  function isPushGemUsable(gType, tier, saveOrOpts) {
    const key = `${gType}:${tier}`;
    if (typeof saveOrOpts === "function") return saveOrOpts(key) !== false;
    if (saveOrOpts && typeof saveOrOpts === "object" && typeof saveOrOpts.gemUsable === "function") {
      return saveOrOpts.gemUsable(key) !== false;
    }
    // Live v0.6.332 Underground.gemUsable(type:tier) for pushsky tiers 0..3:
    // all 71 other keys are usable via regional dex / fusion; only poison:3 requires owning Poison Arceus (#49307).
    if (tier === 3 && gType === "poison") {
      const saveState =
        saveOrOpts && typeof saveOrOpts === "object" && "save" in saveOrOpts ? saveOrOpts.save : saveOrOpts;
      return hasOwnedPoisonArceus(saveState);
    }
    return true;
  }

  function resolvePushSkyDrop(seed, skyIdx, shopStones, saveOrOpts) {
    const roll = (sub) => casinoFixedRoll(seed, "pushsky", skyIdx, sub);
    let rem = roll(0);
    let kind = "gem";
    for (const [k, w] of PUSH_SKY_KINDS) {
      rem -= w;
      if (rem < 0) {
        kind = k;
        break;
      }
    }
    if (kind === "stone" && Array.isArray(shopStones) && shopStones.length > 0) {
      const itemId = shopStones[Math.floor(roll(3) * shopStones.length)];
      return { k: skyIdx, kind, itemId, itemName: resolveItemNameZh(itemId), isHigh: false };
    }
    if (kind === "evo") {
      const itemId = PUSH_EVO_ITEMS[Math.floor(roll(3) * PUSH_EVO_ITEMS.length)];
      return { k: skyIdx, kind, itemId, itemName: resolveItemNameZh(itemId), isHigh: true };
    }
    let tierRoll = roll(1);
    let tier = 0;
    for (; tier < PUSH_GEM_TIERS.length - 1 && (tierRoll -= PUSH_GEM_TIERS[tier]) >= 0; ) tier++;
    let gType = PUSH_GEM_TYPES[Math.floor(roll(2) * PUSH_GEM_TYPES.length)];
    if (!isPushGemUsable(gType, tier, saveOrOpts)) {
      const usableTypes = PUSH_GEM_TYPES.filter((tp) => isPushGemUsable(tp, tier, saveOrOpts));
      if (usableTypes.length > 0) {
        gType = usableTypes[Math.floor(roll(4) * usableTypes.length)];
      }
    }
    return {
      k: skyIdx,
      kind: "gem",
      itemId: "event-shard",
      gType,
      tier,
      itemName: `${GEM_TIERS_ZH[tier] || ""}${TYPE_ZH_BY_KEY[gType] || gType}属性宝石`,
      isHigh: tier >= 2
    };
  }

  function calcCoinsUntilMega(remainingMegaCoins, coinsToSky) {
    if (remainingMegaCoins <= 0) return 0;
    const beforeSky = coinsToSky - 1;
    if (remainingMegaCoins <= beforeSky) return remainingMegaCoins;
    const afterSky = remainingMegaCoins - beforeSky;
    return beforeSky + 1 + Math.floor((afterSky - 1) / (PUSH_SKY_EVERY - 1)) + afterSky;
  }

  function resolvePachinkoMilestones(casinoState, paidCount, unlockedChapter) {
    const cs = isPlainObject(casinoState) ? casinoState : {};
    const openCount =
      cs.kFrom != null || unlockedChapter >= REGION_FIRST_CH.kalos
        ? 5
        : cs.mFrom != null || unlockedChapter >= REGION_FIRST_CH.unova
        ? 4
        : cs.zFrom != null || unlockedChapter >= REGION_FIRST_CH.sinnoh
        ? 3
        : 2;
    let gotSet;
    if (Array.isArray(cs.got)) {
      gotSet = new Set(cs.got);
    } else {
      const segments = [
        [0, 2],
        [cs.zFrom ?? Infinity, 3],
        [cs.mFrom ?? Infinity, 4],
        [cs.kFrom ?? Infinity, 5]
      ];
      gotSet = new Set();
      let st = 0;
      let acc = 0;
      segments.forEach(([fromPaid, mod], idx) => {
        const toPaid = Math.min(paidCount, segments[idx + 1]?.[0] ?? paidCount);
        if (toPaid > fromPaid) {
          st %= mod;
          acc += toPaid - fromPaid;
          while (acc >= PACHINKO_GOALS[st].at) {
            gotSet.add(st);
            acc -= PACHINKO_GOALS[st].at;
            st = (st + 1) % mod;
          }
        }
      });
    }
    const remStages = [];
    for (let i = 0; i < openCount; i++) {
      if (!gotSet.has(i)) remStages.push(i);
    }
    const rawStage = Math.max(0, Math.floor(+cs.stage || 0)) % openCount;
    const curStage =
      remStages.length === 0
        ? openCount - 1
        : remStages.includes(rawStage)
        ? rawStage
        : remStages.find((i) => i > rawStage) ?? remStages[0];
    const target = PACHINKO_GOALS[curStage];
    const curGauge =
      remStages.length === 0 ? target.at : curStage === rawStage ? Math.min(Math.max(0, Math.floor(+cs.gauge || 0)), target.at) : 0;
    return { openCount, gotSet, remStages, curStage, target, curGauge };
  }

  // ---------------------------------------------------------------------------
  // 4. Live Casino DOM State & Auto-Slot Controller
  // ---------------------------------------------------------------------------
  const STYLE_ID = "pcg-qol-casino-styles";
  const PANEL_ID = "pcg-casino-panel";
  const LEGACY_PANEL_ID = "pkc-casino-panel";
  const FOLD_KEY = "pcg_casino_embed_fold_v1";

  function readFoldPref(fallback) {
    try {
      const v = root.localStorage && root.localStorage.getItem(FOLD_KEY);
      if (v === "1") return true;
      if (v === "0") return false;
    } catch {}
    return fallback;
  }

  function writeFoldPref(val) {
    try {
      if (root.localStorage) root.localStorage.setItem(FOLD_KEY, val ? "1" : "0");
    } catch {}
  }

  const CASINO_CSS = `
#${PANEL_ID}, #${PANEL_ID} button, #${PANEL_ID} input { font-family: ${UI_FONT_FAMILY}; }
#${PANEL_ID} *, #${PANEL_ID} *::before, #${PANEL_ID} *::after { box-sizing: border-box; }
#${PANEL_ID} {
  display: block;
  margin-top: 10px;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  color-scheme: dark;
  --cs-bg: linear-gradient(180deg, rgba(22, 28, 44, 0.96), rgba(15, 20, 32, 0.98));
  --cs-border: rgba(118, 140, 184, 0.28);
  --cs-shadow: 0 10px 26px rgba(2, 6, 23, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  --cs-ink: #eef2ff;
  --cs-sub: #b4c2dc;
  --cs-muted: #8ea0be;
  --cs-divider: rgba(118, 140, 184, 0.22);
  --cs-card: rgba(30, 39, 59, 0.88);
  --cs-card-hover: rgba(41, 53, 79, 0.96);
  --cs-card-border: rgba(126, 148, 192, 0.26);
  --cs-input-bg: rgba(15, 23, 42, 0.92);
  --cs-input-border: rgba(148, 163, 184, 0.38);
  --cs-btn-bg: rgba(51, 65, 94, 0.76);
  --cs-btn-hover: rgba(68, 86, 122, 0.94);
  --cs-btn-border: rgba(148, 163, 184, 0.36);
  --cs-green: #34d399;
  --cs-green-bg: rgba(16, 185, 129, 0.16);
  --cs-green-border: rgba(52, 211, 153, 0.48);
  --cs-amber: #fbbf24;
  --cs-amber-bg: rgba(245, 158, 11, 0.16);
  --cs-amber-border: rgba(251, 191, 36, 0.48);
  --cs-blue: #60a5fa;
  --cs-blue-bg: rgba(59, 130, 246, 0.16);
  --cs-blue-border: rgba(96, 165, 250, 0.5);
  --cs-red: #f87171;
  --cs-red-bg: rgba(239, 68, 68, 0.16);
  --cs-red-border: rgba(248, 113, 113, 0.52);
  --cs-stop-hover-bg: #dc2626;
  --cs-qty-hover-bg: #2563eb;
  --cs-start-bg: #10b981;
  --cs-start-hover: #059669;
  --cs-start-ink: #052e16;
}
#${PANEL_ID}[data-light],
:root[data-theme="light"] #${PANEL_ID} {
  color-scheme: light;
  --cs-bg: rgba(255, 255, 255, 0.97);
  --cs-border: #dce4ef;
  --cs-shadow: 0 10px 26px rgba(15, 23, 42, 0.09), 0 2px 6px rgba(15, 23, 42, 0.04);
  --cs-ink: #161e2e;
  --cs-sub: #425066;
  --cs-muted: #5d6b82;
  --cs-divider: #e1e7f0;
  --cs-card: #fafbfd;
  --cs-card-hover: #f1f5fb;
  --cs-card-border: #d7e0ec;
  --cs-input-bg: #ffffff;
  --cs-input-border: #c5d0df;
  --cs-btn-bg: #f1f4f8;
  --cs-btn-hover: #e1e7f0;
  --cs-btn-border: #c5d0df;
  --cs-green: #15803d;
  --cs-green-bg: rgba(21, 128, 61, 0.1);
  --cs-green-border: rgba(21, 128, 61, 0.42);
  --cs-amber: #b45309;
  --cs-amber-bg: rgba(180, 83, 9, 0.1);
  --cs-amber-border: rgba(180, 83, 9, 0.42);
  --cs-blue: #2563eb;
  --cs-blue-bg: rgba(37, 99, 235, 0.1);
  --cs-blue-border: rgba(37, 99, 235, 0.42);
  --cs-red: #d94834;
  --cs-red-bg: rgba(217, 72, 52, 0.1);
  --cs-red-border: rgba(217, 72, 52, 0.45);
  --cs-stop-hover-bg: #d94834;
  --cs-qty-hover-bg: #2563eb;
  --cs-start-bg: #15803d;
  --cs-start-hover: #166534;
  --cs-start-ink: #ffffff;
}
#${PANEL_ID}[hidden] { display: none !important; }
#${PANEL_ID} > .zone-box { width: 100%; max-width: 100%; margin: 0; box-sizing: border-box; padding: 13px 15px; border-radius: 15px; background: var(--cs-bg) !important; backdrop-filter: blur(10px); border: 1px solid var(--cs-border) !important; box-shadow: var(--cs-shadow) !important; color: var(--cs-ink) !important; overflow: hidden; font-size: 13.5px; line-height: 1.45; }
#${PANEL_ID} > .zone-box.is-collapsed { padding: 10px 14px; }
#${PANEL_ID} .zone-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin: 0 0 10px 0; padding: 0 0 9px 0; border: 0; border-bottom: 1px solid var(--cs-divider); background: transparent !important; color: var(--cs-ink); min-width: 0; }
#${PANEL_ID} > .zone-box.is-collapsed .zone-head { flex-wrap: nowrap; margin: 0; padding: 0; border-bottom: 0; }
#${PANEL_ID} .zone-head b { font-weight: 800; color: var(--cs-ink); font-size: 15px; line-height: 1.3; flex: none; white-space: nowrap; }
#${PANEL_ID} .pcg-cs-wallet { font-size: 13px; color: var(--cs-sub); font-variant-numeric: tabular-nums; line-height: 1.35; min-width: 0; }
#${PANEL_ID} > .zone-box.is-collapsed .pcg-cs-wallet { flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#${PANEL_ID} .pcg-cs-head-actions { display: inline-flex; align-items: center; gap: 7px; margin-left: auto; flex: none; max-width: 100%; }
#${PANEL_ID} .pcg-cs-pill { display: inline-flex; align-items: center; padding: 2px 9px; border-radius: 999px; font-size: 12px; font-weight: 800; line-height: 1.35; color: var(--cs-green); background: var(--cs-green-bg); border: 1px solid var(--cs-green-border); white-space: nowrap; flex: none; }
#${PANEL_ID} .pcg-cs-pill[hidden] { display: none !important; }
#${PANEL_ID} .pcg-cs-notice { display: inline-flex; align-items: center; max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 2px 9px; border-radius: 999px; font-size: 12.5px; font-weight: 700; line-height: 1.35; color: var(--cs-blue); background: var(--cs-blue-bg); border: 1px solid var(--cs-blue-border); }
#${PANEL_ID} .pcg-cs-notice.is-warn { color: var(--cs-red); background: var(--cs-red-bg); border-color: var(--cs-red-border); }
#${PANEL_ID} .pcg-cs-notice[hidden] { display: none !important; }
#${PANEL_ID} .pcg-cs-fold-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 30px; padding: 4px 12px; border-radius: 8px; border: 1px solid var(--cs-btn-border); background: var(--cs-btn-bg); color: var(--cs-ink); font-size: 13px; font-weight: 700; line-height: 1.25; cursor: pointer; white-space: nowrap; flex: none; transition: background .15s, border-color .15s; }
#${PANEL_ID} .pcg-cs-fold-btn:hover { background: var(--cs-btn-hover); border-color: var(--cs-blue-border); }
#${PANEL_ID} .pcg-cs-gaps { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-bottom: 10px; }
#${PANEL_ID} .pcg-cs-gaps[hidden] { display: none !important; }
#${PANEL_ID} [data-k="body"][hidden] { display: none !important; }
#${PANEL_ID} .pcg-cs-gap-chip { appearance: none; display: inline-flex; align-items: center; gap: 6px; max-width: 100%; white-space: normal; text-align: left; padding: 5px 12px; border-radius: 999px; border: 1px solid var(--cs-card-border); background: var(--cs-card); color: var(--cs-ink); font-size: 13px; font-weight: 700; line-height: 1.35; font-variant-numeric: tabular-nums; cursor: pointer; transition: background .15s, border-color .15s, transform .1s; }
#${PANEL_ID} .pcg-cs-gap-chip:hover { background: var(--cs-card-hover); border-color: var(--cs-blue-border); }
#${PANEL_ID} .pcg-cs-gap-chip:active { transform: translateY(1px); }
#${PANEL_ID} .pcg-cs-gap-chip.is-ready { border-color: var(--cs-green-border); background: var(--cs-green-bg); color: var(--cs-green); }
#${PANEL_ID} .pcg-cs-gap-chip.is-alert { border-color: var(--cs-amber-border); background: var(--cs-amber-bg); color: var(--cs-amber); }
#${PANEL_ID} .pcg-cs-gap-chip.is-active-tab { box-shadow: inset 0 0 0 1px var(--cs-blue-border); }
#${PANEL_ID} .pcg-cs-gap-arrow { opacity: 0.78; font-size: 12px; }
#${PANEL_ID} .pcg-cs-stack { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
#${PANEL_ID} .pcg-cs-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
@media (max-width: 720px) { #${PANEL_ID} .pcg-cs-grid { grid-template-columns: minmax(0, 1fr); } }
#${PANEL_ID} .pcg-cs-col { display: flex; flex-direction: column; gap: 8px; min-width: 0; font-size: 13.5px; }
#${PANEL_ID} .pcg-cs-act { padding: 10px 12px; border-radius: 10px; border: 1px solid var(--cs-card-border); background: var(--cs-card); color: var(--cs-ink); display: flex; flex-direction: column; gap: 5px; min-width: 0; }
#${PANEL_ID} .pcg-cs-act.tone-ready { border-color: var(--cs-green-border); background: var(--cs-green-bg); }
#${PANEL_ID} .pcg-cs-act.tone-switch { border-color: var(--cs-amber-border); background: var(--cs-amber-bg); }
#${PANEL_ID} .pcg-cs-act.tone-warn { border-color: var(--cs-red-border); background: var(--cs-red-bg); }
#${PANEL_ID} .pcg-cs-act-v { font-size: 14.5px; font-weight: 800; line-height: 1.35; color: var(--cs-ink); }
#${PANEL_ID} .pcg-cs-act-d { font-size: 13px; line-height: 1.4; color: var(--cs-sub); font-variant-numeric: tabular-nums; }
#${PANEL_ID} .pcg-cs-act-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 6px; }
#${PANEL_ID} .pcg-cs-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
@media (max-width: 820px) { #${PANEL_ID} .pcg-cs-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 460px) { #${PANEL_ID} .pcg-cs-cards { grid-template-columns: minmax(0, 1fr); } }
#${PANEL_ID} .pcg-cs-card { display: flex; flex-direction: column; gap: 6px; padding: 10px 11px; border-radius: 11px; background: var(--cs-card); border: 1px solid var(--cs-card-border); color: var(--cs-ink); font-size: 13px; line-height: 1.35; font-variant-numeric: tabular-nums; cursor: pointer; user-select: none; min-width: 0; overflow: hidden; transition: background .15s, border-color .15s, box-shadow .15s; outline: none; }
#${PANEL_ID} .pcg-cs-card:hover { background: var(--cs-card-hover); border-color: var(--cs-blue-border); }
#${PANEL_ID} .pcg-cs-card:focus-visible { box-shadow: 0 0 0 2px var(--cs-blue-border); }
#${PANEL_ID} .pcg-cs-card.is-rec { border-color: var(--cs-green-border); background: var(--cs-green-bg); }
#${PANEL_ID} .pcg-cs-card.is-subopt { border-color: var(--cs-amber-border); background: var(--cs-amber-bg); }
#${PANEL_ID} .pcg-cs-card.is-cur { box-shadow: inset 0 0 0 1px var(--cs-blue-border); }
#${PANEL_ID} .pcg-cs-card.is-unaff { opacity: 0.74; }
#${PANEL_ID} .pcg-cs-card-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
#${PANEL_ID} .pcg-cs-card-id { display: inline-flex; align-items: baseline; gap: 5px; min-width: 0; }
#${PANEL_ID} .pcg-cs-card-mult { font-size: 15px; font-weight: 800; line-height: 1.25; color: var(--cs-ink); }
#${PANEL_ID} .pcg-cs-card-seq { font-size: 12px; color: var(--cs-muted); }
#${PANEL_ID} .pcg-cs-badges { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
#${PANEL_ID} .pcg-cs-badge { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 999px; font-size: 12px; font-weight: 800; line-height: 1.35; }
#${PANEL_ID} .pcg-cs-badge.is-best { color: var(--cs-green); background: var(--cs-green-bg); border: 1px solid var(--cs-green-border); }
#${PANEL_ID} .pcg-cs-badge.is-sub { color: var(--cs-amber); background: var(--cs-amber-bg); border: 1px solid var(--cs-amber-border); }
#${PANEL_ID} .pcg-cs-badge.is-cur { color: var(--cs-blue); background: var(--cs-blue-bg); border: 1px solid var(--cs-blue-border); }
#${PANEL_ID} .pcg-cs-card-ev { font-size: 13px; font-weight: 700; line-height: 1.35; color: var(--cs-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#${PANEL_ID} .pcg-cs-card-ev.is-muted { font-weight: 600; color: var(--cs-muted); }
#${PANEL_ID} .pcg-cs-card-hits { font-size: 12.5px; line-height: 1.35; color: var(--cs-sub); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
#${PANEL_ID} .pcg-cs-hit-hot { color: var(--cs-amber); font-weight: 800; }
#${PANEL_ID} .pcg-cs-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 2px; padding-top: 6px; border-top: 1px solid var(--cs-divider); min-width: 0; }
#${PANEL_ID} .pcg-cs-card-hint { font-size: 12px; color: var(--cs-muted); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
#${PANEL_ID} .pcg-cs-card-auto { appearance: none; flex: none; min-height: 28px; padding: 3px 10px; border-radius: 7px; font-size: 13px; font-weight: 800; line-height: 1.25; cursor: pointer; border: 1px solid var(--cs-btn-border); background: var(--cs-btn-bg); color: var(--cs-ink); transition: background .15s, border-color .15s, color .15s; }
#${PANEL_ID} .pcg-cs-card-auto.is-start { border-color: var(--cs-green-border); background: var(--cs-green-bg); color: var(--cs-green); }
#${PANEL_ID} .pcg-cs-card-auto.is-start:hover:not(:disabled) { background: var(--cs-start-bg); border-color: var(--cs-start-bg); color: var(--cs-start-ink); }
#${PANEL_ID} .pcg-cs-card-auto.is-stop { border-color: var(--cs-red-border); background: var(--cs-red-bg); color: var(--cs-red); }
#${PANEL_ID} .pcg-cs-card-auto.is-stop:hover:not(:disabled) { background: var(--cs-stop-hover-bg); border-color: var(--cs-stop-hover-bg); color: #ffffff; }
#${PANEL_ID} .pcg-cs-card-auto:disabled { opacity: 0.45; cursor: not-allowed; }
#${PANEL_ID} .pcg-cs-auto { padding: 10px 12px; border-radius: 10px; border: 1px solid var(--cs-card-border); background: var(--cs-card); color: var(--cs-ink); display: flex; flex-direction: column; gap: 7px; font-size: 13.5px; min-width: 0; }
#${PANEL_ID} .pcg-cs-auto.is-running { border-color: var(--cs-green-border); background: var(--cs-green-bg); }
#${PANEL_ID} .pcg-cs-auto-row { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
#${PANEL_ID} input.pcg-cs-auto-input { width: 122px; max-width: 100%; min-width: 84px; min-height: 32px; padding: 4px 10px; border-radius: 8px; border: 1px solid var(--cs-input-border) !important; background: var(--cs-input-bg) !important; background-color: var(--cs-input-bg) !important; color: var(--cs-ink) !important; font-size: 13.5px; font-variant-numeric: tabular-nums; appearance: none; color-scheme: inherit; outline: none; transition: border-color .15s, box-shadow .15s; }
#${PANEL_ID} input.pcg-cs-auto-input:focus { border-color: var(--cs-blue) !important; box-shadow: 0 0 0 2px var(--cs-blue-bg); }
#${PANEL_ID} .pcg-cs-btn { appearance: none; min-height: 32px; padding: 4px 12px; border-radius: 8px; border: 1px solid var(--cs-btn-border); background: var(--cs-btn-bg); color: var(--cs-ink); font-size: 13.5px; font-weight: 700; line-height: 1.25; cursor: pointer; transition: background .15s, border-color .15s, color .15s; }
#${PANEL_ID} .pcg-cs-btn.is-compact { min-height: 28px; padding: 3px 10px; font-size: 13px; }
#${PANEL_ID} .pcg-cs-btn[hidden] { display: none !important; }
#${PANEL_ID} .pcg-cs-btn:hover:not(:disabled) { background: var(--cs-btn-hover); }
#${PANEL_ID} .pcg-cs-btn.is-start { border-color: var(--cs-start-bg); background: var(--cs-start-bg); color: var(--cs-start-ink); }
#${PANEL_ID} .pcg-cs-btn.is-start:hover:not(:disabled) { border-color: var(--cs-start-hover); background: var(--cs-start-hover); }
#${PANEL_ID} .pcg-cs-btn.is-stop { border-color: var(--cs-red-border); background: var(--cs-red-bg); color: var(--cs-red); }
#${PANEL_ID} .pcg-cs-btn.is-stop:hover:not(:disabled) { border-color: var(--cs-stop-hover-bg); background: var(--cs-stop-hover-bg); color: #ffffff; }
#${PANEL_ID} .pcg-cs-btn.is-qty { border-color: var(--cs-blue-border); background: var(--cs-blue-bg); color: var(--cs-blue); }
#${PANEL_ID} .pcg-cs-btn.is-qty:hover:not(:disabled) { background: var(--cs-qty-hover-bg); border-color: var(--cs-qty-hover-bg); color: #ffffff; }
#${PANEL_ID} .pcg-cs-btn.is-qty.is-cur { border-color: var(--cs-green-border); background: var(--cs-green-bg); color: var(--cs-green); }
#${PANEL_ID} .pcg-cs-btn:disabled { opacity: .45; cursor: not-allowed; }
#${PANEL_ID} .pcg-cs-list { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
#${PANEL_ID} .pcg-cs-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 10px; border-radius: 8px; background: var(--cs-card); border: 1px solid var(--cs-card-border); color: var(--cs-ink); font-size: 13.5px; line-height: 1.4; min-width: 0; }
#${PANEL_ID} .pcg-cs-row.is-high { border-color: var(--cs-amber-border); background: var(--cs-amber-bg); color: var(--cs-amber); }
#${PANEL_ID} .pcg-cs-status { font-size: 13px; font-weight: 600; line-height: 1.4; color: var(--cs-sub); }
#${PANEL_ID} .pcg-cs-status.is-warn { color: var(--cs-red); }
`;

  const live = {
    seed: "",
    persistedSq: {},
    liveSq: {},
    curSlotMult: null,
    activeTab: "slots",
    inCasino: false
  };

  let isDestroyed = false;
  let enabledPref = false;
  let folded = readFoldPref(true);
  let reserveCoinsPref = 5000000;
  let panelEl = null;
  let shell = null;
  let screenEl = null;
  let rootEl = null;
  let bootObs = null;
  let screenObs = null;
  let themeObs = null;
  let pollTimer = 0;
  let noticeTimer = 0;
  let nativeSyncTimer = 0;
  let noticeText = "";
  let noticeWarn = false;
  let lastGapsHtml = "";
  let lastBodyHtml = "";
  let unsubStartAuto = null;
  let unsubStopAuto = null;
  let unsubPrefs = null;

  function guardAlive() {
    if (isDestroyed) return false;
    const contextAlive = isExtensionContextAlive();
    const activeGen = readActiveGeneration();
    if (!contextAlive || activeGen !== MY_GEN) {
      teardown({ superseded: activeGen !== MY_GEN });
      return false;
    }
    return true;
  }

  function dedupeById(id, keepEl) {
    try {
      const nodes = document.querySelectorAll(`#${id}`);
      for (const n of nodes) {
        if (n !== keepEl) n.remove();
      }
    } catch {}
  }

  function dedupePanels(keepEl) {
    try {
      const nodes = document.querySelectorAll(
        `#${PANEL_ID}, #${LEGACY_PANEL_ID}, [data-pcg-casino-panel="1"]`
      );
      for (const n of nodes) {
        if (n !== keepEl) n.remove();
      }
    } catch {
      dedupeById(PANEL_ID, keepEl);
      dedupeById(LEGACY_PANEL_ID, keepEl);
    }
  }

  function findCasinoRoot(curScreen) {
    if (!curScreen) return null;
    return (
      curScreen.querySelector?.("#cs-root, #casino-root") ||
      document.getElementById("cs-root") ||
      document.getElementById("casino-root") ||
      null
    );
  }

  function isLightTheme() {
    const el = document.documentElement;
    if (!el) return false;
    if (el.dataset && typeof el.dataset.theme === "string") {
      return el.dataset.theme === "light";
    }
    return typeof el.getAttribute === "function" && el.getAttribute("data-theme") === "light";
  }

  function syncThemeAttr() {
    if (!panelEl) return;
    const light = isLightTheme();
    panelEl.toggleAttribute("data-light", light);
    panelEl.setAttribute("data-theme", light ? "light" : "dark");
  }

  function ensureThemeObserver() {
    if (isDestroyed || themeObs || typeof MutationObserver !== "function" || !document.documentElement) {
      return;
    }
    themeObs = new MutationObserver(() => {
      if (!guardAlive()) return;
      if (!enabledPref && !autoRunning) return;
      syncThemeAttr();
      renderPanel();
    });
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class", GEN_ATTR_NAME]
    });
  }

  let autoRunning = false;
  let autoTimerId = 0;
  let isAutoClicking = false;
  let lastFastStopAt = 0;
  let autoStartMoney = 0;
  let autoStartCoins = 0;
  let autoLastSqTotal = 0;
  let autoPendingSpinCost = 0;
  let autoSessionSpent = 0;
  let autoSessionCoins = 0;
  let autoSessionSpins = 0;
  let autoStatusText = "待机：按预算约束策略逐抽动态执行。";
  let autoStatusWarn = false;

  function hasOpenModal() {
    try {
      return Boolean(document.querySelector("#modal-root .modal, dialog[open]"));
    } catch {
      return false;
    }
  }

  function showNotice(text, isWarn, durationMs) {
    noticeText = String(text || "");
    noticeWarn = Boolean(isWarn);
    if (noticeTimer) {
      root.clearTimeout(noticeTimer);
      noticeTimer = 0;
    }
    if (shell && shell.notice) {
      shell.notice.textContent = noticeText;
      shell.notice.classList.toggle("is-warn", noticeWarn);
      shell.notice.hidden = !noticeText;
    }
    if (noticeText) {
      noticeTimer = root.setTimeout(() => {
        noticeTimer = 0;
        if (!guardAlive()) return;
        noticeText = "";
        noticeWarn = false;
        if (shell && shell.notice) {
          shell.notice.textContent = "";
          shell.notice.classList.remove("is-warn");
          shell.notice.hidden = true;
        }
      }, durationMs || 2600);
    }
  }

  function getQol() {
    return root.PCG_QOL || null;
  }

  function getMutex() {
    return root.__PCC_MUTEX__ || (root.PCG_QOL && root.PCG_QOL.mutex) || null;
  }

  function readSave() {
    const q = getQol();
    if (q && typeof q.readSave === "function") return q.readSave();
    try {
      const raw = root.localStorage?.getItem("gachamon-save-v1");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function isPilotBlocked() {
    const q = getQol();
    if (q && typeof q.isPilotBusy === "function" && q.isPilotBusy()) return true;
    const m = getMutex();
    if (m && typeof m.isHeldByOther === "function" && m.isHeldByOther(MUTEX_OWNER)) return true;
    return false;
  }

  function syncLiveFromSave(saveState) {
    const seed = saveState?.trainer ? `${saveState.trainer.since ?? ""}:${saveState.trainer.id ?? ""}` : "";
    if (!seed) {
      live.seed = "";
      live.persistedSq = {};
      live.liveSq = {};
      return { seed: "", unpersistedSpent: 0, unpersistedCoins: 0 };
    }
    const sqObj = isPlainObject(saveState?.casino?.n?.sq) ? saveState.casino.n.sq : {};
    const persistedSq = {};
    for (const m of SLOT_MULTS) {
      const spec = `${m}x3`;
      persistedSq[spec] = Math.max(0, Math.floor(+sqObj[spec] || 0));
    }
    if (live.seed !== seed) {
      live.seed = seed;
      live.liveSq = Object.assign({}, persistedSq);
    } else {
      for (const m of SLOT_MULTS) {
        const spec = `${m}x3`;
        if (persistedSq[spec] < (live.persistedSq[spec] || 0)) {
          live.liveSq[spec] = persistedSq[spec];
        } else {
          live.liveSq[spec] = Math.max(live.liveSq[spec] || 0, persistedSq[spec]);
        }
      }
    }
    live.persistedSq = persistedSq;
    let unpersistedSpent = 0;
    let unpersistedCoins = 0;
    for (const m of SLOT_MULTS) {
      const spec = `${m}x3`;
      const from = persistedSq[spec];
      const to = live.liveSq[spec];
      if (to > from) {
        unpersistedSpent += SLOT_BET_UNIT * m * (to - from);
        for (let i = from; i < to; i++) unpersistedCoins += spinBaseOutcome(seed, spec, i).pay * m;
      }
    }
    return { seed, unpersistedSpent, unpersistedCoins };
  }

  function parseMultText(el) {
    const m = /×\s*(\d+)/.exec(el?.textContent || "");
    const n = m ? +m[1] : NaN;
    return Number.isInteger(n) && n > 0 ? n : null;
  }

  function isCasinoVisible() {
    const curScreen = screenEl?.isConnected ? screenEl : document.getElementById("screen-casino");
    const curRoot = rootEl?.isConnected ? rootEl : findCasinoRoot(curScreen);
    if (!curScreen?.isConnected || !curRoot?.isConnected) return false;
    if (!curScreen.classList.contains("active") || curScreen.hidden || curRoot.hidden) return false;
    if (document.documentElement?.classList?.contains("sleeping")) return false;
    const tab = curScreen.dataset?.tab || "slots";
    return tab === "slots" || tab === "pachi" || tab === "push";
  }

  function isSlotsTabActive() {
    const curScreen = screenEl?.isConnected ? screenEl : document.getElementById("screen-casino");
    return isCasinoVisible() && (curScreen?.dataset?.tab || "slots") === "slots";
  }

  function syntheticClick(el) {
    if (!el || typeof el.click !== "function") return false;
    isAutoClicking = true;
    try {
      el.click();
      return true;
    } finally {
      isAutoClicking = false;
    }
  }

  function countSqTotal(saveState) {
    const sq = saveState?.casino?.n?.sq;
    if (!isPlainObject(sq)) return 0;
    let total = 0;
    for (const m of SLOT_MULTS) total += Math.max(0, Math.floor(+sq[`${m}x3`] || 0));
    return total;
  }

  function syncSessionCounters(saveState) {
    if (!saveState) return;
    const liveCoins = Math.max(0, Math.floor(+saveState.items?.coin || 0));
    const sqTotal = countSqTotal(saveState);
    const delta = Math.max(0, sqTotal - autoLastSqTotal);
    if (sqTotal > autoLastSqTotal) autoLastSqTotal = sqTotal;
    if (delta > 0) {
      autoSessionSpins += delta;
      if (autoPendingSpinCost > 0) {
        autoSessionSpent += autoPendingSpinCost;
        autoPendingSpinCost = 0;
      }
    } else if (autoPendingSpinCost > 0) {
      const curMoney = Math.max(0, Math.floor(+saveState.money || 0));
      if (curMoney < autoStartMoney - autoSessionSpent) {
        autoSessionSpent += autoPendingSpinCost;
        autoSessionSpins += 1;
        autoPendingSpinCost = 0;
      }
    }
    autoSessionCoins = liveCoins - autoStartCoins;
  }

  function stopAuto(reasonText, isWarn, skipRender) {
    const wasRunning = autoRunning;
    autoRunning = false;
    if (autoTimerId) {
      root.clearInterval(autoTimerId);
      autoTimerId = 0;
    }
    const m = getMutex();
    if (m && typeof m.release === "function") m.release(MUTEX_OWNER);
    if (reasonText) {
      autoStatusText = reasonText;
      autoStatusWarn = Boolean(isWarn);
    } else if (wasRunning) {
      autoStatusText = "已停止策略 AUTO。";
      autoStatusWarn = false;
    }
    if (!skipRender && !isDestroyed) renderPanel();
    return { ok: true, running: false, status: autoStatusText };
  }

  function autoTick() {
    if (!guardAlive() || !autoRunning) return;
    if (root.PCC?.fusion?.blocked()) {
      stopAuto("自动化已暂停或领航已接管，已停止策略 AUTO。", false);
      return;
    }
    if (document.hidden || !isSlotsTabActive()) {
      stopAuto("离开老虎机界面或进入休眠，已自动停止策略 AUTO。", false);
      return;
    }
    if (isPilotBlocked()) {
      const m = getMutex();
      if (m && typeof m.release === "function") m.release(MUTEX_OWNER);
      autoStatusText = "自动挂机/配队正在执行，AUTO-SLOT 已礼让暂停…";
      autoStatusWarn = true;
      renderPanel();
      return;
    }

    const m = getMutex();
    if (m && typeof m.acquire === "function") {
      if (!m.acquire(MUTEX_OWNER, MUTEX_TTL_MS)) {
        autoStatusText = "互斥锁被其他模块占用，等待让出…";
        autoStatusWarn = true;
        renderPanel();
        return;
      }
    }

    const startBtn = screenEl?.querySelector?.(".cs-slots .cs-start");
    const multBtn = screenEl?.querySelector?.(".cs-slots .cs-mult");
    const nativeAutoBtn = screenEl?.querySelector?.(".cs-slots .cs-auto");
    if (!startBtn || !multBtn) {
      stopAuto("未找到老虎机控制按钮，已停止策略 AUTO。", true);
      return;
    }
    if (nativeAutoBtn && (nativeAutoBtn.classList?.contains("on") || nativeAutoBtn.getAttribute?.("aria-pressed") === "true")) {
      syntheticClick(nativeAutoBtn);
    }
    if (multBtn.disabled) {
      const now = Date.now();
      if (now - lastFastStopAt >= AUTO_FAST_STOP_MIN_MS) {
        lastFastStopAt = now;
        syntheticClick(startBtn);
      }
      return;
    }

    const saveState = readSave();
    if (!saveState) {
      stopAuto("无法读取实时存档，已停止策略 AUTO。", true);
      return;
    }
    syncSessionCounters(saveState);
    const { unpersistedSpent } = syncLiveFromSave(saveState);
    const curMult = parseMultText(multBtn);
    const effectiveMoney = Math.max(0, Math.floor(+saveState.money || 0) - unpersistedSpent);
    const action = resolveAutoSlotAction(saveState, {
      moneyOverride: effectiveMoney,
      reserveMoney: reserveCoinsPref,
      curSlotMult: curMult,
      sqOverride: live.liveSq
    });
    if (action.kind === "stop") {
      stopAuto(action.message || "已满足停手条件，AUTO 已停止。", action.reason === "missing_seed");
      return;
    }

    let actualMult = parseMultText(multBtn);
    for (let tries = 0; tries < 6 && actualMult !== action.mult; tries++) {
      syntheticClick(multBtn);
      actualMult = parseMultText(multBtn);
    }
    if (actualMult !== action.mult) {
      stopAuto(`无法切换至目标档位 ×${action.mult}，已停止策略 AUTO。`, true);
      return;
    }
    // A disabled or replaced native button cannot start this spin.
    if (startBtn.disabled || startBtn.isConnected === false || typeof startBtn.click !== "function") return;
    live.curSlotMult = actualMult;
    const spec = `${actualMult}x3`;
    live.liveSq[spec] = (live.liveSq[spec] || live.persistedSq[spec] || 0) + 1;
    autoPendingSpinCost = SLOT_BET_UNIT * action.mult;
    const tierLabel =
      action.tier === "positive_ev" ? "正期望推荐" : action.tier === "suboptimal_bridge" ? "备选桥接" : "跨期桥接";
    autoStatusText = `${tierLabel}：×${action.mult} 档位（窗口 ${action.plannedSpins} 抽，每抽动态重算）`;
    autoStatusWarn = false;
    syntheticClick(startBtn);
    renderPanel();
  }

  function startAuto(opts) {
    if (!guardAlive()) return { ok: false, running: false, error: "destroyed" };
    if (opts && Number.isFinite(Number(opts.reserveCoins))) {
      reserveCoinsPref = Math.max(0, Math.floor(Number(opts.reserveCoins)));
    }
    if (enabledPref) mountPanel();
    if (!isSlotsTabActive()) {
      autoStatusText = "请先进入游戏城「老虎机」页面再启动 AUTO。";
      autoStatusWarn = true;
      renderPanel();
      return { ok: false, running: false, error: "not_on_slots", status: autoStatusText };
    }
    if (isPilotBlocked()) {
      autoStatusText = "自动挂机/配队正在占用控制权，暂缓启动 AUTO。";
      autoStatusWarn = true;
      renderPanel();
      return { ok: false, running: false, error: "pilot_busy", status: autoStatusText };
    }
    const m = getMutex();
    if (m && typeof m.acquire === "function" && !m.acquire(MUTEX_OWNER, MUTEX_TTL_MS)) {
      autoStatusText = "互斥锁被其他模块占用，暂缓启动 AUTO。";
      autoStatusWarn = true;
      renderPanel();
      return { ok: false, running: false, error: "mutex_busy", status: autoStatusText };
    }
    const saveState = readSave();
    if (!saveState) {
      if (m && typeof m.release === "function") m.release(MUTEX_OWNER);
      autoStatusText = "等待存档读取后再启动 AUTO。";
      autoStatusWarn = true;
      renderPanel();
      return { ok: false, running: false, error: "no_save", status: autoStatusText };
    }
    autoStartMoney = Math.max(0, Math.floor(+saveState.money || 0));
    autoStartCoins = Math.max(0, Math.floor(+saveState.items?.coin || 0));
    autoLastSqTotal = countSqTotal(saveState);
    autoPendingSpinCost = 0;
    autoSessionSpent = 0;
    autoSessionCoins = 0;
    autoSessionSpins = 0;
    lastFastStopAt = 0;
    autoRunning = true;
    autoStatusText = "已启动策略 AUTO…";
    autoStatusWarn = false;
    if (autoTimerId) root.clearInterval(autoTimerId);
    autoTimerId = root.setInterval(autoTick, AUTO_TICK_MS);
    autoTick();
    return { ok: true, running: autoRunning, status: autoStatusText };
  }

  function switchCasinoTab(targetTab) {
    if (!guardAlive()) return { ok: false, error: "destroyed" };
    if (targetTab !== "slots" && targetTab !== "pachi" && targetTab !== "push" && targetTab !== "shop") {
      return { ok: false, error: "invalid_tab" };
    }
    if (hasOpenModal()) {
      showNotice("请先关闭当前弹窗", true);
      return { ok: false, error: "modal_open" };
    }
    const curScreen = screenEl?.isConnected ? screenEl : document.getElementById("screen-casino");
    const tabBtn = curScreen?.querySelector?.(`.cs-tabs [data-cs-tab="${targetTab}"]`);
    if (!tabBtn) {
      showNotice("未找到目标标签页", true);
      return { ok: false, error: "no_tab_btn" };
    }
    if (autoRunning && targetTab !== "slots") {
      stopAuto("已切换标签页，策略 AUTO 已停止。", false);
    }
    syntheticClick(tabBtn);
    renderPanel();
    return { ok: true, tab: targetTab };
  }

  function switchSlotMultiplier(targetMult) {
    if (!guardAlive()) return { ok: false, error: "destroyed" };
    const mult = Number(targetMult);
    if (!SLOT_MULTS.includes(mult)) {
      return { ok: false, error: "invalid_mult" };
    }
    if (hasOpenModal()) {
      showNotice("请先关闭当前弹窗", true);
      return { ok: false, error: "modal_open" };
    }
    const curScreen = screenEl?.isConnected ? screenEl : document.getElementById("screen-casino");
    const multBtn = curScreen?.querySelector?.(".cs-slots .cs-mult");
    if (!multBtn) {
      showNotice("未找到老虎机档位按钮", true);
      return { ok: false, error: "no_mult_btn" };
    }
    if (multBtn.disabled || multBtn.getAttribute?.("disabled") !== null) {
      if (autoRunning) stopAuto("已手动切换档位", false);
      autoStatusText = "滚轮转动中";
      autoStatusWarn = true;
      showNotice("滚轮转动中", true);
      renderPanel();
      return { ok: false, error: "spinning", message: "滚轮转动中" };
    }
    if (autoRunning) {
      stopAuto("已手动切换档位", false);
    }
    let actualMult = parseMultText(multBtn);
    if (actualMult === mult) {
      live.curSlotMult = actualMult;
      showNotice(`当前已在 ×${mult} 档位`, false, 1600);
      renderPanel();
      return { ok: true, mult: actualMult, changed: false };
    }
    for (let tries = 0; tries < 6 && actualMult !== mult; tries++) {
      if (multBtn.disabled) break;
      syntheticClick(multBtn);
      actualMult = parseMultText(multBtn);
    }
    if (actualMult) live.curSlotMult = actualMult;
    if (actualMult === mult) {
      showNotice(`已切换至 ×${mult}`, false, 1800);
      renderPanel();
      return { ok: true, mult: actualMult, changed: true };
    }
    showNotice(`未能切换至 ×${mult}`, true);
    renderPanel();
    return { ok: false, error: "switch_failed", mult: actualMult };
  }

  function switchCasinoQty(kind, targetQty) {
    if (!guardAlive()) return { ok: false, error: "destroyed" };
    const qty = Number(targetQty);
    const validList = kind === "pachi" ? PACHINKO_QTYS : kind === "push" ? PUSH_QTYS : null;
    if (!validList || !validList.includes(qty)) {
      return { ok: false, error: "invalid_qty" };
    }
    if (hasOpenModal()) {
      showNotice("请先关闭当前弹窗", true);
      return { ok: false, error: "modal_open" };
    }
    const curScreen = screenEl?.isConnected ? screenEl : document.getElementById("screen-casino");
    const sel = kind === "pachi" ? ".cs-pachi .cs-pqty" : ".cs-push .cs-uqty";
    const qtyBtn = curScreen?.querySelector?.(sel);
    if (!qtyBtn) {
      showNotice("未找到倍率切换按钮", true);
      return { ok: false, error: "no_qty_btn" };
    }
    if (qtyBtn.disabled || qtyBtn.getAttribute?.("disabled") !== null) {
      const msg = kind === "pachi" ? "弹珠发射中" : "投币进行中";
      showNotice(msg, true);
      renderPanel();
      return { ok: false, error: "busy", message: msg };
    }
    let actual = parseMultText(qtyBtn);
    for (let tries = 0; tries < 5 && actual !== qty; tries++) {
      if (qtyBtn.disabled) break;
      syntheticClick(qtyBtn);
      actual = parseMultText(qtyBtn);
    }
    if (actual === qty) {
      showNotice(`已切至 ×${qty}`, false, 1800);
      renderPanel();
      return { ok: true, qty: actual };
    }
    showNotice(`未能切至 ×${qty}`, true);
    renderPanel();
    return { ok: false, error: "switch_failed", qty: actual };
  }

  // Stop auto if user manually clicks native auto or multiplier, and sync native control clicks
  function onDocClick(ev) {
    if (!guardAlive() || isAutoClicking) return;
    const target = ev.target;
    if (!target || typeof target.closest !== "function") return;
    if (autoRunning && target.closest(".cs-slots .cs-auto, .cs-slots .cs-mult")) {
      stopAuto("检测到手动操作档位或原生自动，已停止策略 AUTO。", true);
      return;
    }
    if (
      enabledPref &&
      isCasinoVisible() &&
      target.closest(".cs-slots .cs-mult, .cs-slots .cs-start, .cs-pachi .cs-pqty, .cs-pachi .cs-launch, .cs-push .cs-uqty, .cs-push .cs-ulaunch")
    ) {
      if (nativeSyncTimer) root.clearTimeout(nativeSyncTimer);
      nativeSyncTimer = root.setTimeout(() => {
        nativeSyncTimer = 0;
        if (!guardAlive()) return;
        if (enabledPref || autoRunning) renderPanel();
      }, 70);
    }
  }
  document.addEventListener("click", onDocClick, true);

  // ---------------------------------------------------------------------------
  // 5. Panel Mounting & Rendering
  // ---------------------------------------------------------------------------
  function ensureStyles() {
    if (!guardAlive()) return;
    const existing = document.getElementById(STYLE_ID);
    if (existing) {
      dedupeById(STYLE_ID, existing);
      existing.setAttribute("data-pcg-own", "1");
      existing.setAttribute(GEN_ATTR_NAME, MY_GEN);
      if (existing.textContent !== CASINO_CSS) existing.textContent = CASINO_CSS;
      return;
    }
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.setAttribute("data-pcg-own", "1");
    st.setAttribute(GEN_ATTR_NAME, MY_GEN);
    st.textContent = CASINO_CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function removeStyles(ownedOnly) {
    try {
      const nodes = document.querySelectorAll(`#${STYLE_ID}`);
      for (const n of nodes) {
        if (!ownedOnly || n.getAttribute(GEN_ATTR_NAME) === MY_GEN) {
          n.remove();
        }
      }
    } catch {}
  }

  function setFolded(nextFolded) {
    if (!guardAlive()) return folded;
    const val = Boolean(nextFolded);
    if (folded !== val) {
      folded = val;
      writeFoldPref(folded);
    }
    renderPanel();
    return folded;
  }

  function bindPanelEvents(el) {
    if (!el || el.dataset.pcgBound === "1") return;
    el.dataset.pcgBound = "1";

    el.addEventListener("click", (ev) => {
      if (!guardAlive()) return;
      const t = ev.target;
      if (!t || typeof t.closest !== "function") return;

      const foldBtn = t.closest("[data-pcg-toggle-fold]");
      if (foldBtn && el.contains(foldBtn)) {
        ev.preventDefault();
        setFolded(!folded);
        return;
      }

      const jumpBtn = t.closest("[data-pcg-jump-tab]");
      if (jumpBtn && el.contains(jumpBtn)) {
        ev.preventDefault();
        switchCasinoTab(jumpBtn.dataset.pcgJumpTab);
        return;
      }

      const cardAutoBtn = t.closest("[data-pcg-card-auto]");
      if (cardAutoBtn && el.contains(cardAutoBtn)) {
        ev.preventDefault();
        ev.stopPropagation();
        if (autoRunning) {
          stopAuto("已手动停止策略 AUTO。", false);
        } else {
          startAuto();
        }
        return;
      }

      const autoBtn = t.closest("[data-pcg-auto]");
      if (autoBtn && el.contains(autoBtn)) {
        ev.preventDefault();
        if (autoBtn.dataset.pcgAuto === "start") startAuto();
        else stopAuto("已手动停止策略 AUTO。", false);
        return;
      }

      const qtyBtn = t.closest("[data-pcg-qty-kind]");
      if (qtyBtn && el.contains(qtyBtn)) {
        ev.preventDefault();
        switchCasinoQty(qtyBtn.dataset.pcgQtyKind, Number(qtyBtn.dataset.pcgQty));
        return;
      }

      const multCard = t.closest("[data-pcg-mult]");
      if (multCard && el.contains(multCard)) {
        ev.preventDefault();
        switchSlotMultiplier(Number(multCard.dataset.pcgMult));
      }
    });

    el.addEventListener("keydown", (ev) => {
      if (!guardAlive()) return;
      if (ev.key !== "Enter" && ev.key !== " ") return;
      const t = ev.target;
      if (!t || !t.dataset || !t.dataset.pcgMult) return;
      ev.preventDefault();
      switchSlotMultiplier(Number(t.dataset.pcgMult));
    });

    el.addEventListener("change", (ev) => {
      if (!guardAlive()) return;
      const t = ev.target;
      if (!t || !t.dataset || t.dataset.pcgReserve !== "1") return;
      const val = Math.max(0, Math.floor(Number(String(t.value).replace(/[^\d]/g, "")) || 0));
      reserveCoinsPref = val;
      t.value = String(val);
      const q = getQol();
      if (q && typeof q.setPrefs === "function") q.setPrefs({ casinoReserveCoins: val });
      renderPanel();
    });
  }

  function mountPanel() {
    if (!guardAlive() || (!enabledPref && !autoRunning)) return false;
    const curScreen = document.getElementById("screen-casino");
    const curRoot = findCasinoRoot(curScreen);
    if (!curScreen || !curRoot || !curRoot.parentNode) return false;
    ensureStyles();

    const screenChanged = curScreen !== screenEl || curRoot !== rootEl;
    screenEl = curScreen;
    rootEl = curRoot;

    if (!panelEl) {
      dedupePanels(null);
      panelEl = document.createElement("div");
      panelEl.id = PANEL_ID;
      panelEl.setAttribute("data-pcg-own", "1");
      panelEl.setAttribute("data-pcg-casino-panel", "1");
      panelEl.setAttribute(GEN_ATTR_NAME, MY_GEN);
      panelEl.innerHTML = `<div class="zone-box${folded ? " is-collapsed" : ""}" data-k="box" data-pcg-own="1">
        <div class="zone-head">
          <b>游戏城策略</b>
          <span class="pcg-cs-wallet" data-k="wallet"></span>
          <span class="pcg-cs-pill" data-k="pill" hidden>AUTO 运行中</span>
          <div class="pcg-cs-head-actions">
            <span class="pcg-cs-notice" data-k="notice" hidden></span>
            <button type="button" class="pcg-cs-btn is-stop is-compact" data-k="quickStop" data-pcg-auto="stop" hidden>停止</button>
            <button type="button" class="pcg-cs-fold-btn" data-k="foldBtn" data-pcg-toggle-fold="1" aria-expanded="${folded ? "false" : "true"}">${folded ? "展开 ▾" : "收起 ▴"}</button>
          </div>
        </div>
        <div class="pcg-cs-gaps" data-k="gaps" hidden></div>
        <div data-k="body"${folded ? " hidden" : ""}></div>
      </div>`;
      lastGapsHtml = "";
      lastBodyHtml = "";
      bindPanelEvents(panelEl);
    } else {
      dedupePanels(panelEl);
      panelEl.id = PANEL_ID;
      panelEl.setAttribute("data-pcg-own", "1");
      panelEl.setAttribute("data-pcg-casino-panel", "1");
      panelEl.setAttribute(GEN_ATTR_NAME, MY_GEN);
    }

    // Mount strictly OUTSIDE #cs-root / #casino-root (direct sibling right after curRoot
    // inside .cs-main or curRoot.parentNode) so a.UI.morph / innerHTML updates inside
    // curRoot or .cs-stagebox NEVER remove or flicker #pcg-casino-panel.
    const mountParent = curRoot.parentNode;
    if (panelEl.parentNode !== mountParent || panelEl.previousElementSibling !== curRoot) {
      curRoot.after(panelEl);
    }

    syncThemeAttr();
    ensureThemeObserver();

    shell = {
      box: panelEl.querySelector('[data-k="box"]'),
      wallet: panelEl.querySelector('[data-k="wallet"]'),
      pill: panelEl.querySelector('[data-k="pill"]'),
      notice: panelEl.querySelector('[data-k="notice"]'),
      quickStop: panelEl.querySelector('[data-k="quickStop"]'),
      foldBtn: panelEl.querySelector('[data-k="foldBtn"]'),
      gaps: panelEl.querySelector('[data-k="gaps"]'),
      body: panelEl.querySelector('[data-k="body"]')
    };

    if ((screenChanged || !screenObs) && typeof MutationObserver === "function") {
      if (screenObs) screenObs.disconnect();
      screenObs = new MutationObserver(() => {
        if (!guardAlive() || (!enabledPref && !autoRunning)) return;
        renderPanel();
      });
      screenObs.observe(curScreen, { attributes: true, attributeFilter: ["class", "hidden", "data-tab"] });
      screenObs.observe(curRoot, { attributes: true, attributeFilter: ["hidden"] });
    }
    return true;
  }

  function unmountPanel(opts) {
    const ownedOnly = Boolean(opts && opts.ownedOnly);
    stopAuto("", false, true);
    if (screenObs) {
      screenObs.disconnect();
      screenObs = null;
    }
    if (bootObs) {
      bootObs.disconnect();
      bootObs = null;
    }
    if (themeObs && (!enabledPref || isDestroyed)) {
      themeObs.disconnect();
      themeObs = null;
    }
    if (pollTimer) {
      pollTimer();
      pollTimer = 0;
    }
    if (noticeTimer) {
      root.clearTimeout(noticeTimer);
      noticeTimer = 0;
    }
    if (nativeSyncTimer) {
      root.clearTimeout(nativeSyncTimer);
      nativeSyncTimer = 0;
    }
    noticeText = "";
    noticeWarn = false;
    lastGapsHtml = "";
    lastBodyHtml = "";
    if (panelEl) {
      if (!ownedOnly || panelEl.getAttribute(GEN_ATTR_NAME) === MY_GEN) {
        panelEl.remove();
      }
      panelEl = null;
    }
    if (!ownedOnly) {
      dedupePanels(null);
    }
    shell = null;
    screenEl = null;
    rootEl = null;
    removeStyles(ownedOnly);
  }

  function renderHeaderGaps(gaps, activeTab, coins) {
    if (!shell || !shell.gaps) return;
    const p = gaps.pachi;
    const u = gaps.push;

    let pachiLabel = "";
    let pachiTone = "";
    let pachiTitle = "";
    if (p.remStages === 0) {
      pachiLabel = `弹珠异色已齐 (${p.ms.gotSet.size}/${p.ms.openCount})`;
      pachiTone = " is-ready";
      pachiTitle = "当前地区弹珠台异色奖励已全部领取，点击前往弹珠台";
    } else if (p.shortTokens === 0) {
      pachiLabel = `弹珠差 0 代币 → ★${p.targetName}（已够）`;
      pachiTone = " is-ready";
      pachiTitle = `剩余需投 ${fmtInt(p.needTokens)} 代币（${fmtInt(p.needBalls)} 球），当前已有 ${fmtInt(coins)} 代币，点击前往弹珠台`;
    } else {
      pachiLabel = `弹珠差 ${fmtInt(p.shortTokens)} 代币 → ★${p.targetName}`;
      pachiTitle = `总需 ${fmtInt(p.needTokens)} 代币（${fmtInt(p.needBalls)} 球），当前已有 ${fmtInt(coins)} 代币，点击前往弹珠台`;
    }

    const megaStoneName = u.regFound ? "异色胡地进化石" : "胡地进化石";
    let pushLabel = "";
    let pushTone = "";
    let pushTitle = "";
    if (u.onBoardMega) {
      pushLabel = "推币台面已有胡地进化石!";
      pushTone = " is-alert";
      pushTitle = "推币机台面已出现胡地进化石，点击前往优先推落";
    } else if (u.bothFound) {
      pushLabel = "推币双色胡地进化石已齐";
      pushTone = " is-ready";
      pushTitle = "普通与异色胡地进化石均已集齐，点击前往推币机";
    } else if (u.shortTokens === 0) {
      pushLabel = `推币差 0 代币 → ${megaStoneName}（已够）`;
      pushTone = " is-ready";
      pushTitle = `距保底需 ${fmtInt(u.dropsToMega)} 硬币（${fmtInt(u.needTokens)} 代币），当前已有 ${fmtInt(coins)} 代币，点击前往推币机`;
    } else {
      pushLabel = `推币差 ${fmtInt(u.shortTokens)} 代币 → ${megaStoneName}`;
      pushTitle = `距保底需 ${fmtInt(u.dropsToMega)} 硬币（总需 ${fmtInt(u.needTokens)} 代币），当前已有 ${fmtInt(coins)} 代币，点击前往推币机`;
    }

    shell.gaps.hidden = false;
    const nextGapsHtml =
      `<button type="button" class="pcg-cs-gap-chip${pachiTone}${activeTab === "pachi" ? " is-active-tab" : ""}" data-pcg-jump-tab="pachi" title="${escHtml(pachiTitle)}">${escHtml(pachiLabel)} <span class="pcg-cs-gap-arrow">↗</span></button>` +
      `<button type="button" class="pcg-cs-gap-chip${pushTone}${activeTab === "push" ? " is-active-tab" : ""}" data-pcg-jump-tab="push" title="${escHtml(pushTitle)}">${escHtml(pushLabel)} <span class="pcg-cs-gap-arrow">↗</span></button>`;
    if (nextGapsHtml !== lastGapsHtml) {
      shell.gaps.innerHTML = nextGapsHtml;
      lastGapsHtml = nextGapsHtml;
    }
  }

  function computeActiveSlotsPlan(seed, budget) {
    let activeTracks = SLOT_MULTS.map((m) => scanSlotTrack(seed, m, live.liveSq[`${m}x3`] || 0, SLOT_LOOKAHEAD));
    let plan = solveOptimalSlotPlan(activeTracks, budget, live.curSlotMult, SLOT_LOOKAHEAD);
    if ((!plan.recommendation || plan.isSuboptimal) && budget > SLOT_BET_UNIT * 10 * SLOT_LOOKAHEAD) {
      const deepTracks = SLOT_MULTS.map((m) => scanSlotTrack(seed, m, live.liveSq[`${m}x3`] || 0, SLOT_DEEP_LOOKAHEAD));
      const deepPlan = solveOptimalSlotPlan(deepTracks, budget, live.curSlotMult, SLOT_DEEP_LOOKAHEAD);
      if (deepPlan.recommendation && (!deepPlan.isSuboptimal || !plan.recommendation)) {
        plan = deepPlan;
        activeTracks = deepTracks;
      }
    }
    return { activeTracks, plan };
  }

  function buildCollapsedSummary(activeTab, budget, coins, gaps, slotsPlan) {
    if (activeTab === "pachi") {
      const p = gaps.pachi;
      if (p.remStages === 0) return `代币 ${fmtInt(coins)} · 弹珠异色已齐`;
      if (p.shortTokens === 0) return `代币 ${fmtInt(coins)} · 弹珠已够 → ★${p.targetName}`;
      return `代币 ${fmtInt(coins)} · 弹珠差 ${fmtInt(p.shortTokens)} → ★${p.targetName}`;
    }
    if (activeTab === "push") {
      const u = gaps.push;
      const megaStoneName = u.regFound ? "异色胡地石" : "胡地石";
      if (u.onBoardMega) return `代币 ${fmtInt(coins)} · 台面已有胡地石!`;
      if (u.bothFound) return `代币 ${fmtInt(coins)} · 双色胡地石已齐`;
      if (u.shortTokens === 0) return `代币 ${fmtInt(coins)} · 推币已够 → ${megaStoneName}`;
      return `代币 ${fmtInt(coins)} · 推币差 ${fmtInt(u.shortTokens)} → ${megaStoneName}`;
    }
    const rec = slotsPlan && slotsPlan.recommendation;
    let slotTip = "暂无正期望";
    if (rec && !rec.isSuboptimal) {
      slotTip = `推荐 ×${rec.mult} 连抽${rec.k}次`;
    } else if (rec && rec.isSuboptimal) {
      slotTip = `备选 ×${rec.mult} 连抽${rec.k}次`;
    } else if (budget < SLOT_BET_UNIT) {
      slotTip = reserveCoinsPref > 0 ? "已达留底门槛" : "可用不足";
    }
    return `可用 ${fmtInt(budget)}₽ · 代币 ${fmtInt(coins)} · ${slotTip}`;
  }

  function renderPanel() {
    if (!guardAlive()) return;
    if (!enabledPref && !autoRunning) {
      if (panelEl) panelEl.hidden = true;
      return;
    }
    if (!panelEl || !panelEl.isConnected || !rootEl?.isConnected || panelEl.parentNode !== rootEl.parentNode) {
      if (!mountPanel()) return;
    }
    dedupePanels(panelEl);
    syncThemeAttr();
    const visible = isCasinoVisible();
    panelEl.hidden = !visible;
    if (!visible || !shell) return;

    const saveState = readSave();
    const { seed, unpersistedSpent, unpersistedCoins } = syncLiveFromSave(saveState);
    const activeTab = screenEl?.dataset?.tab || "slots";
    live.activeTab = activeTab;
    const multEl = screenEl?.querySelector(".cs-slots .cs-mult");
    if (multEl) {
      const m = parseMultText(multEl);
      if (m) live.curSlotMult = m;
    }

    if (shell.box) shell.box.classList.toggle("is-collapsed", folded);
    if (shell.foldBtn) {
      const wantLabel = folded ? "展开 ▾" : "收起 ▴";
      if (shell.foldBtn.textContent !== wantLabel) shell.foldBtn.textContent = wantLabel;
      shell.foldBtn.setAttribute("aria-expanded", folded ? "false" : "true");
    }
    if (shell.quickStop) {
      shell.quickStop.hidden = !(folded && autoRunning);
    }

    shell.pill.hidden = !autoRunning;
    if (shell.notice) {
      shell.notice.textContent = noticeText;
      shell.notice.classList.toggle("is-warn", noticeWarn);
      shell.notice.hidden = !noticeText;
    }
    if (!saveState || !seed) {
      shell.wallet.textContent = "等待存档读取";
      if (shell.gaps) shell.gaps.hidden = true;
      if (shell.body) {
        shell.body.hidden = folded;
        if (!folded) {
          const waitHtml = `<div class="pcg-cs-status">等待存档读取…</div>`;
          if (waitHtml !== lastBodyHtml) {
            shell.body.innerHTML = waitHtml;
            lastBodyHtml = waitHtml;
          }
        }
      }
      return;
    }

    const rawBudget = Math.max(0, Math.floor(+saveState.money || 0) - unpersistedSpent);
    const budget = Math.max(0, rawBudget - reserveCoinsPref);
    const coins = Math.max(0, Math.floor(+saveState.items?.coin || 0) + unpersistedCoins);
    const gaps = computeCasinoGaps(saveState, coins);

    if (folded) {
      const slotsCtx = activeTab === "slots" ? computeActiveSlotsPlan(seed, budget) : null;
      shell.wallet.textContent = buildCollapsedSummary(activeTab, budget, coins, gaps, slotsCtx ? slotsCtx.plan : null);
      if (shell.gaps) shell.gaps.hidden = true;
      if (shell.body) shell.body.hidden = true;
      return;
    }

    shell.wallet.textContent =
      `钱包 ${fmtInt(rawBudget)}₽ · 可用 ${fmtInt(budget)}₽` +
      `${reserveCoinsPref > 0 ? `（留底 ${fmtInt(reserveCoinsPref)}₽）` : ""} · 代币 ${fmtInt(coins)} 枚`;

    renderHeaderGaps(gaps, activeTab, coins);
    if (shell.body) shell.body.hidden = false;

    if (activeTab === "pachi") {
      renderPachiBody(saveState, seed, coins, gaps);
    } else if (activeTab === "push") {
      renderPushBody(saveState, seed, coins, gaps);
    } else {
      renderSlotsBody(saveState, seed, budget, coins);
    }
  }

  function renderSlotsBody(saveState, seed, budget, coins) {
    const { activeTracks, plan } = computeActiveSlotsPlan(seed, budget);
    const rec = plan.recommendation;
    let tone = "idle";
    let headline = "近期暂无正期望窗口 · 建议停手";
    let detail = plan.saveUpHint
      ? `再攒 ${fmtInt(plan.saveUpHint.needMore)}₽ 可抽 ×${plan.saveUpHint.mult} ${plan.saveUpHint.k}次（+${fmtInt(plan.saveUpHint.coins)}枚）`
      : `均价参考 ${fmtInt(Math.round(SLOT_EXPECTED_COIN_PRICE))}₽/枚`;
    if (rec && !rec.isSuboptimal) {
      tone = live.curSlotMult && live.curSlotMult !== rec.mult ? "switch" : "ready";
      headline = `推荐 ×${rec.mult} 档位 · 连抽 ${rec.k} 次`;
      detail = `投入 ${fmtInt(rec.cost)}₽ → ${fmtInt(rec.coins)} 枚（${fmtInt(Math.round(rec.coinPrice))}₽/枚）`;
    } else if (rec && rec.isSuboptimal) {
      tone = "switch";
      headline = `备选 ×${rec.mult} 档位 · 连抽 ${rec.k} 次`;
      detail = `投入 ${fmtInt(rec.cost)}₽ → ${fmtInt(rec.coins)} 枚（约 ${fmtInt(Math.round(rec.coinPrice))}₽/枚）`;
    } else if (budget < SLOT_BET_UNIT) {
      tone = "warn";
      headline = reserveCoinsPref > 0 ? "已达保留底金门槛" : "可用金钱不足 2,500₽";
    }

    const previewMult = live.curSlotMult || rec?.mult || 1;
    const preview = spinDetailedOutcome(seed, previewMult, live.liveSq[`${previewMult}x3`] || 0);
    const cards = activeTracks.map((t) =>
      summarizeSlotTierCard(seed, t, budget, rec, live.curSlotMult, BIG_HIT_SCAN_LIMIT)
    );
    const cardsHtml = cards
      .map((c) => {
        const cls =
          "pcg-cs-card" +
          (c.isRec ? " is-rec" : c.isSubopt ? " is-subopt" : "") +
          (c.isCurrent ? " is-cur" : "") +
          (!c.affordable ? " is-unaff" : "");
        const badges = [];
        if (c.isRec) badges.push('<span class="pcg-cs-badge is-best">最优</span>');
        else if (c.isSubopt) badges.push('<span class="pcg-cs-badge is-sub">备选</span>');
        if (c.isCurrent) badges.push('<span class="pcg-cs-badge is-cur">当前</span>');

        let evLine = "";
        let evMuted = false;
        if (!c.affordable) {
          evLine = `本金不足（单抽 ${fmtInt(c.bet)}₽）`;
          evMuted = true;
        } else if (c.expectedCoins > 0) {
          evLine = `${c.windowSpins}抽 +${fmtInt(c.expectedCoins)}枚 · ${fmtInt(Math.round(c.coinPrice))}₽/枚`;
        } else {
          evLine = `可抽${c.windowSpins}次无中奖`;
          evMuted = true;
        }

        const sevenHot = c.nextSeven !== null && c.nextSeven <= 50 ? " pcg-cs-hit-hot" : "";
        const barHot = c.nextBar !== null && c.nextBar <= 25 ? " pcg-cs-hit-hot" : "";
        const footHint =
          (c.isCurrent ? "当前档位" : `切至 ×${c.mult}`) +
          (c.firstSpinCoins > 0 ? ` · 下抽+${fmtInt(c.firstSpinCoins)}` : "");

        return `<div class="${cls}" data-pcg-mult="${c.mult}" role="button" tabindex="0" title="点击切换至 ×${c.mult} 档位">
          <div class="pcg-cs-card-top">
            <span class="pcg-cs-card-id"><b class="pcg-cs-card-mult">×${c.mult}</b><span class="pcg-cs-card-seq">#${c.seq}</span></span>
            <span class="pcg-cs-badges">${badges.join("")}</span>
          </div>
          <div class="pcg-cs-card-ev${evMuted ? " is-muted" : ""}">${escHtml(evLine)}</div>
          <div class="pcg-cs-card-hits">
            <span class="${sevenHot.trim()}">777: ${escHtml(c.nextSevenText)}</span>
            <span>·</span>
            <span class="${barHot.trim()}">BAR: ${escHtml(c.nextBarText)}</span>
          </div>
          <div class="pcg-cs-card-foot">
            <span class="pcg-cs-card-hint">${escHtml(footHint)}</span>
            <button type="button" class="pcg-cs-card-auto ${autoRunning ? "is-stop" : "is-start"}" data-pcg-card-auto="${c.mult}">${autoRunning ? "停止" : "AUTO"}</button>
          </div>
        </div>`;
      })
      .join("");

    const sign = autoSessionCoins >= 0 ? "+" : "";
    const activeInputFocused = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.pcgReserve === "1";
    if (!activeInputFocused) {
      const nextBodyHtml = `<div class="pcg-cs-stack">
        <div class="pcg-cs-grid">
          <div class="pcg-cs-col">
            <div class="pcg-cs-act tone-${tone}">
              <div class="pcg-cs-act-v">${escHtml(headline)}</div>
              <div class="pcg-cs-act-d">${escHtml(detail)}</div>
              <div class="pcg-cs-act-d">当前 ×${preview.mult} 下抽预测：${preview.coins > 0 ? `+${fmtInt(preview.coins)} 枚` : "未中奖"}</div>
            </div>
          </div>
          <div class="pcg-cs-col">
            <div class="pcg-cs-auto${autoRunning ? " is-running" : ""}">
              <div class="pcg-cs-auto-row">
                <span>保留底金</span>
                <input type="text" inputmode="numeric" class="pcg-cs-auto-input" data-pcg-reserve="1" value="${reserveCoinsPref}">
                <button type="button" class="pcg-cs-btn is-start" data-pcg-auto="start" ${autoRunning ? "disabled" : ""}>AUTO</button>
                <button type="button" class="pcg-cs-btn is-stop" data-pcg-auto="stop" ${!autoRunning ? "disabled" : ""}>停止</button>
              </div>
              <div class="pcg-cs-act-d">本次：投 ${fmtInt(autoSessionSpent)}₽ · 得 ${sign}${fmtInt(autoSessionCoins)} 枚 · ${fmtInt(autoSessionSpins)} 抽</div>
              <div class="pcg-cs-status${autoStatusWarn ? " is-warn" : ""}">${escHtml(autoStatusText)}</div>
            </div>
          </div>
        </div>
        <div class="pcg-cs-cards">${cardsHtml}</div>
      </div>`;
      if (nextBodyHtml !== lastBodyHtml) {
        shell.body.innerHTML = nextBodyHtml;
        lastBodyHtml = nextBodyHtml;
      }
    }
  }

  function renderPachiBody(saveState, seed, coins, gapsArg) {
    const gaps = gapsArg || computeCasinoGaps(saveState, coins);
    const shop = gaps.shop;
    const p = gaps.pachi;
    const ms = p.ms;
    const targetName = p.targetName;
    const remCount = p.remStages;
    const needCoins = p.needTokens;
    const needBalls = p.needBalls;
    const nextMys = [];
    for (let i = 0; i < 5; i++) nextMys.push(resolveMysteryDrop(seed, p.liveMys + i, shop.shopBadges, shop.stones));

    const maxQty = PACHINKO_QTYS.find((q) => q * PACHINKO_BALL_COST <= coins) || 0;
    const curQty = parseMultText(screenEl?.querySelector?.(".cs-pachi .cs-pqty"));
    const tone = remCount === 0 ? "idle" : maxQty === 0 ? "warn" : remCount === 1 && needCoins < 500 ? "switch" : "ready";
    const headline =
      remCount === 0
        ? `当前开放异色已领完 (${ms.gotSet.size}/${ms.openCount})`
        : maxQty === 0
        ? "代币不足 5 枚 · 先在老虎机攒代币"
        : `推荐 ×${maxQty} 投球 · 目标异色${targetName}`;
    const detail =
      remCount > 0
        ? `进度 ${fmtInt(ms.curGauge)} / ${fmtInt(ms.target.at)} 枚 · 还差 ${fmtInt(needCoins)} 枚（${fmtInt(needBalls)} 球）`
        : "已领完当前地区全部异色大奖";

    const qtyBarHtml =
      maxQty > 0
        ? `<div class="pcg-cs-act-bar">
            <button type="button" class="pcg-cs-btn is-qty${curQty === maxQty ? " is-cur" : ""}" data-pcg-qty-kind="pachi" data-pcg-qty="${maxQty}">切至 ×${maxQty}${curQty === maxQty ? "（当前）" : ""}</button>
            <span class="pcg-cs-act-d">当前投球：${curQty ? `×${curQty}` : "未知"}</span>
          </div>`
        : "";

    const listHtml = nextMys
      .map(
        (d, idx) =>
          `<div class="pcg-cs-row${d.isHigh ? " is-high" : ""}"><span>第${idx + 1}次：<b>${escHtml(d.itemName)}</b></span><span>#${d.idx}${d.note ? ` · ${escHtml(d.note)}` : ""}</span></div>`
      )
      .join("");

    const nextBodyHtml = `<div class="pcg-cs-grid">
      <div class="pcg-cs-col"><div class="pcg-cs-list">${listHtml}</div></div>
      <div class="pcg-cs-col">
        <div class="pcg-cs-act tone-${tone}">
          <div class="pcg-cs-act-v">${escHtml(headline)}</div>
          <div class="pcg-cs-act-d">${escHtml(detail)}</div>
          ${qtyBarHtml}
        </div>
      </div>
    </div>`;
    if (nextBodyHtml !== lastBodyHtml) {
      shell.body.innerHTML = nextBodyHtml;
      lastBodyHtml = nextBodyHtml;
    }
  }

  function renderPushBody(saveState, seed, coins, gapsArg) {
    const gaps = gapsArg || computeCasinoGaps(saveState, coins);
    const shop = gaps.shop;
    const u = gaps.push;
    const nextSky = [];
    for (let i = 0; i < 5; i++) nextSky.push(resolvePushSkyDrop(seed, u.liveK + i, shop.stones, saveState));

    const maxQty = PUSH_QTYS.find((q) => q * PUSH_COIN_COST <= coins) || 0;
    const curQty = parseMultText(screenEl?.querySelector?.(".cs-push .cs-uqty"));
    const tone = u.onBoardMega ? "switch" : maxQty === 0 ? "warn" : "ready";
    const headline = u.onBoardMega
      ? "台面已有胡地进化石 · 优先推落拾取"
      : maxQty === 0
      ? "代币不足 10 枚 · 先在老虎机攒代币"
      : `推荐 ×${maxQty} 投币 · 距空投 ${u.coinsToSky} 枚硬币`;
    const megaLine = u.onBoardMega
      ? "保底暂冻结（台面已有胡地石）"
      : u.bothFound
      ? "普通与异色胡地进化石均已集齐"
      : `${u.regFound ? "异色" : "普通"}胡地石保底 ${fmtInt(u.mc)}/${fmtInt(PUSH_MEGA_PITY)} · 需 ${fmtInt(u.dropsToMega)} 硬币（${fmtInt(u.needTokens)} 代币）`;

    const qtyBarHtml =
      maxQty > 0
        ? `<div class="pcg-cs-act-bar">
            <button type="button" class="pcg-cs-btn is-qty${curQty === maxQty ? " is-cur" : ""}" data-pcg-qty-kind="push" data-pcg-qty="${maxQty}">切至 ×${maxQty}${curQty === maxQty ? "（当前）" : ""}</button>
            <span class="pcg-cs-act-d">当前投币：${curQty ? `×${curQty}` : "未知"}</span>
          </div>`
        : "";

    const listHtml = nextSky
      .map(
        (d, idx) =>
          `<div class="pcg-cs-row${d.isHigh ? " is-high" : ""}"><span>第${idx + 1}次：<b>${escHtml(d.itemName)}</b></span><span>#${d.k}</span></div>`
      )
      .join("");

    const nextBodyHtml = `<div class="pcg-cs-grid">
      <div class="pcg-cs-col"><div class="pcg-cs-list">${listHtml}</div></div>
      <div class="pcg-cs-col">
        <div class="pcg-cs-act tone-${tone}">
          <div class="pcg-cs-act-v">${escHtml(headline)}</div>
          <div class="pcg-cs-act-d">${escHtml(megaLine)}</div>
          ${qtyBarHtml}
        </div>
      </div>
    </div>`;
    if (nextBodyHtml !== lastBodyHtml) {
      shell.body.innerHTML = nextBodyHtml;
      lastBodyHtml = nextBodyHtml;
    }
  }

  function ensureBoot() {
    if (!guardAlive() || (!enabledPref && !autoRunning)) return;
    ensureThemeObserver();
    if (mountPanel()) {
      renderPanel();
    } else if (!bootObs && typeof MutationObserver === "function") {
      const target = document.body || document.documentElement;
      if (target) {
        bootObs = new MutationObserver(() => {
          if (!guardAlive() || (!enabledPref && !autoRunning)) return;
          if (mountPanel()) {
            bootObs.disconnect();
            bootObs = null;
            renderPanel();
          }
        });
        bootObs.observe(target, { childList: true, subtree: true });
      }
    }
    if (!pollTimer) {
      pollTimer = root.PCG_QOL.pollUI(() => {
        if (!guardAlive() || (!enabledPref && !autoRunning)) return;
        if (document.hidden || document.documentElement?.classList?.contains("sleeping")) return;
        renderPanel();
      }, 1500);
    }
  }

  function applyPrefs(prefs) {
    if (!guardAlive()) return;
    const p = prefs || {};
    enabledPref = p.pageEmbeds !== false || Boolean(p.casinoAuto);
    if (Number.isFinite(Number(p.casinoReserveCoins))) {
      reserveCoinsPref = Math.max(0, Math.floor(Number(p.casinoReserveCoins)));
    }
    if (enabledPref) {
      ensureBoot();
      renderPanel();
    } else {
      if (autoRunning) {
        stopAuto("游戏城策略开关已关闭，已停止 AUTO。", false, true);
      }
      unmountPanel();
    }
  }

  function onBeforeUnload() {
    const m = getMutex();
    if (m && typeof m.release === "function") m.release(MUTEX_OWNER);
  }

  function teardown(opts) {
    if (isDestroyed) return;
    const superseded = Boolean(opts && opts.superseded) || readActiveGeneration() !== MY_GEN;
    isDestroyed = true;
    enabledPref = false;
    document.removeEventListener("click", onDocClick, true);
    root.removeEventListener("beforeunload", onBeforeUnload);
    if (typeof unsubStartAuto === "function") {
      try { unsubStartAuto(); } catch {}
      unsubStartAuto = null;
    }
    if (typeof unsubStopAuto === "function") {
      try { unsubStopAuto(); } catch {}
      unsubStopAuto = null;
    }
    if (typeof unsubPrefs === "function") {
      try { unsubPrefs(); } catch {}
      unsubPrefs = null;
    }
    unmountPanel({ ownedOnly: superseded });
    const m = getMutex();
    if (m && typeof m.release === "function") m.release(MUTEX_OWNER);
    if (root.__PCG_CASINO_AUTO_TEARDOWN__ === teardown) {
      delete root.__PCG_CASINO_AUTO_TEARDOWN__;
    }
  }

  root.__PCG_CASINO_AUTO_TEARDOWN__ = teardown;

  // ---------------------------------------------------------------------------
  // 6. Wire to window.PCG_QOL & PCG_QOL_ACTION
  // ---------------------------------------------------------------------------
  function init() {
    ensureThemeObserver();
    const q = getQol();
    if (q) {
      unsubStartAuto = q.onAction("startAutoSlot", (payload) => {
        if (!guardAlive()) return { ok: false, running: false, error: "destroyed" };
        return startAuto(payload);
      });
      unsubStopAuto = q.onAction("stopAutoSlot", () => {
        if (!guardAlive()) return { ok: false, running: false, error: "destroyed" };
        return stopAuto("已通过侧边栏停止策略 AUTO。", false);
      });
      unsubPrefs = q.onPrefsChange((prefs) => {
        if (guardAlive()) applyPrefs(prefs);
      });
      q.ready().then((prefs) => {
        if (guardAlive()) applyPrefs(prefs);
      });
    }
  }

  root.addEventListener("beforeunload", onBeforeUnload);

  init();

  root.PCG_QOL_CASINO = {
    __initialized: true,
    PANEL_ID,
    generation: MY_GEN,
    casinoFixedRoll,
    scanSlotTrack,
    scanNextBigHits,
    summarizeSlotTierCard,
    computeCasinoGaps,
    solveOptimalSlotPlan,
    resolveAutoSlotAction,
    resolveMysteryDrop,
    resolvePushSkyDrop,
    calcCoinsUntilMega,
    resolvePachinkoMilestones,
    switchSlotMultiplier,
    switchCasinoTab,
    switchCasinoQty,
    setFolded,
    isFolded: () => folded,
    renderPanel,
    startAuto,
    stopAuto,
    destroy: teardown,
    getStatus: () => ({
      enabled: enabledPref,
      running: autoRunning,
      folded,
      generation: MY_GEN,
      reserveCoins: reserveCoinsPref,
      spent: autoSessionSpent,
      coins: autoSessionCoins,
      spins: autoSessionSpins,
      status: autoStatusText
    })
  };
})(typeof window !== "undefined" ? window : globalThis);
