/* Mega-Dex Core — Unified Mega Stone (50) & Pokédex (721) Evaluator + P0–P4 Priority Planner
 * Zero-DOM, UMD (Node CommonJS + Browser global window.MegaDexPlanner).
 */
(function (root, factory) {
  const Overlay = (typeof module !== "undefined" && module.exports)
    ? require("./overlay-v06292.js")
    : (root && root.MegaDexOverlay);
  const api = factory(Overlay);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.MegaDexPlanner = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function (Overlay) {
  "use strict";

  if (!Overlay) {
    throw new Error("MegaDexPlanner requires MegaDexOverlay (overlay-v06292.js) to be loaded first.");
  }

  const TIER_ORDER = { P0: 0, P1: 1, P2: 2, P3: 3, P4: 4 };
  const CASINO_ONLY_SET = new Set(Overlay.CASINO_ONLY_IDS);
  const FOSSIL_SET = new Set(Overlay.FOSSIL_IDS);
  const BABY_SET = new Set(Overlay.BABY_IDS);
  const STATIC_LEGEND_SET = new Set(Overlay.STATIC_LEGEND_IDS);
  const STATIC_MYTHICAL_SET = new Set(Overlay.STATIC_MYTHICAL_IDS);
  const QUEST_SPECIES_SET = new Set(Overlay.QUEST_SPECIES_IDS);
  const GHOST_SET = new Set(Overlay.GHOST_SPECIES_IDS);

  // Complete chapter map for all SPECIES_ROUTES Chinese routeKeys not already in Overlay.ZH_ROUTE_WEATHER_MAP (105 + 81 = 186/186)
  const EXTRA_ZH_ROUTE_CHAPTER_MAP = Object.freeze({
    "关都 · 常青森林": 0,
    "关都 · 3号道路": 1,
    "关都 · 金球大桥": 1,
    "关都 · 5号道路": 2,
    "关都 · 11号道路": 2,
    "关都 · 地鼠洞穴": 2,
    "关都 · 宝可梦塔": 4,
    "关都 · 14-15号道路": 4,
    "关都 · 自行车道": 5,
    "关都 · Centrale": 6,
    "关都 · 双子岛": 6,
    "关都 · 宝可梦屋": 6,
    "关都 · 21号道路": 7,
    "关都 · 22号道路": 7,
    "关都 · 阿露福遗迹": 15,
    "关都 · 地下室": 22,
    "关都 · 白银山": 30,
    "关都 · 互动广场": 50,
    "城都 · 29号道路": 14,
    "城都 · 33号道路": 15,
    "城都 · 呆呆兽之井": 15,
    "城都 · 桐树林": 16,
    "城都 · 自然公园": 17,
    "城都 · 烧焦塔": 17,
    "城都 · 38号道路": 18,
    "城都 · 39号道路": 18,
    "城都 · 漩涡列岛": 19,
    "城都 · 42号道路": 20,
    "城都 · 火箭队基地": 21,
    "城都 · 44号道路": 23,
    "城都 · 冰之小径": 23,
    "城都 · 龙之洞": 23,
    "城都 · 26号道路": 24,
    "城都 · 27号道路": 24,
    "城都 · 冠军之路": 24,
    "丰缘 · 101号道路": 31,
    "丰缘 · 102-103号道路": 31,
    "丰缘 · 橙华森林": 31,
    "丰缘 · 116号道路": 32,
    "丰缘 · 卡绿隧道": 32,
    "丰缘 · 石之洞窟": 32,
    "丰缘 · Épave": 33,
    "丰缘 · 109号道路": 33,
    "丰缘 · 凹凸山道": 34,
    "丰缘 · 新紫堇": 36,
    "丰缘 · 送神山": 38,
    "丰缘 · 送神山山顶": 38,
    "丰缘 · 冰之间": 39,
    "丰缘 · 熔岩队基地": 40,
    "丰缘 · 海底": 40,
    "丰缘 · 觉醒祠堂": 41,
    "丰缘 · 冠军之路": 42,
    "神奥 · 201号道路": 48,
    "神奥 · 花苑花田": 49,
    "神奥 · 205号道路（南）": 49,
    "神奥 · 百代森林": 49,
    "神奥 · 森之洋馆": 49,
    "神奥 · 天冠山": 50,
    "神奥 · 随意遗迹": 51,
    "神奥 · 215号道路": 51,
    "神奥 · 214号道路": 52,
    "神奥 · 遗迹迷隧道": 52,
    "神奥 · 自豪的后院": 52,
    "神奥 · 212号道路（北）": 52,
    "神奥 · 210号道路（北）": 53,
    "神奥 · 钢铁岛": 54,
    "神奥 · 219号道路": 58,
    "神奥 · 冠军之路": 59,
    "神奥 · 225号道路": 65,
    "神奥 · 226号水路": 65,
    "神奥 · 严酷山": 65,
    "合众 · 1号道路": 66,
    "合众 · 2号道路": 66,
    "合众 · 矢车森林": 68,
    "合众 · 古代城": 69,
    "合众 · 5号道路": 70,
    "合众 · 冷冻仓库": 71,
    "合众 · 6号道路": 72,
    "合众 · 电气石洞穴": 72,
    "合众 · 吹寄洞穴": 72,
    "合众 · 天堂之塔": 73,
    "合众 · 罗斯山": 73,
    "合众 · 龙螺旋之塔": 74,
    "合众 · 9号道路": 75,
    "合众 · 10号道路": 76,
    "合众 · 冠军之路": 76,
    "合众 · 11号道路": 83,
    "合众 · 12号道路": 83,
    "合众 · 13号道路": 83,
    "合众 · 涟漪湾": 83,
    "合众 · 14号道路": 83,
    "合众 · 15号道路": 83,
    "合众 · 迷幻森林": 83,
    "合众 · 巨人洞窟": 83,
    "卡洛斯 · 6号道路": 86,
    "卡洛斯 · 串连地洞": 86,
    "卡洛斯 · 闪耀洞窟": 87,
    "卡洛斯 · 镜穴": 88,
    "卡洛斯 · 香薰市": 91,
    "卡洛斯 · 15号道路": 92,
    "卡洛斯 · 16号道路": 92,
    "卡洛斯 · 冰结洞窟": 92,
    "卡洛斯 · 宝可梦村": 95,
    "卡洛斯 · 冠军之路": 95,
    "卡洛斯 · 终结洞窟": 101
  });

  function resolveChapterForRouteZh(routeZh) {
    if (!routeZh || typeof routeZh !== "string") return null;
    const wxMap = Overlay.ZH_ROUTE_WEATHER_MAP;
    if (wxMap && Object.prototype.hasOwnProperty.call(wxMap, routeZh)) {
      const ch = wxMap[routeZh][0];
      return Number.isInteger(ch) ? ch : null;
    }
    if (Object.prototype.hasOwnProperty.call(EXTRA_ZH_ROUTE_CHAPTER_MAP, routeZh)) {
      return EXTRA_ZH_ROUTE_CHAPTER_MAP[routeZh];
    }
    return null;
  }

  function resolveUnlockedChapter(save, isChampion) {
    if (save?.adv?.unlocked != null && Number.isFinite(Number(save.adv.unlocked))) {
      return Math.floor(Number(save.adv.unlocked));
    }
    if (isChampion) {
      return (Array.isArray(Overlay.CHAPTER_WEATHER_PROFILES) ? Overlay.CHAPTER_WEATHER_PROFILES.length : 102) - 1;
    }
    if (save?.adv?.chapter != null && Number.isFinite(Number(save.adv.chapter))) {
      return Math.floor(Number(save.adv.chapter));
    }
    return -1;
  }

  function resolveWildMegaChapters(m, unlockedChapter) {
    const def = Overlay.MEGAS_BY_KEY[m.key];
    const raw = [];
    const pushCh = (c) => {
      const n = Number(c);
      if (Number.isInteger(n) && n >= 0 && !raw.includes(n)) raw.push(n);
    };
    if (Array.isArray(m.route) && m.route.length > 0) {
      const src = Array.isArray(m.chapter) ? m.chapter : (m.chapter != null ? [m.chapter] : []);
      for (const c of src) pushCh(c);
    } else {
      const fam = Array.isArray(def?.family) ? def.family : [m.baseId];
      for (const spId of fam) {
        const tup = Overlay.SPECIES_ROUTES[spId];
        if (!tup) continue;
        const ch = resolveChapterForRouteZh(`${tup[0]} · ${tup[1]}`);
        if (ch != null) pushCh(ch);
      }
      if (raw.length === 0) {
        const src = Array.isArray(m.chapter) ? m.chapter : (m.chapter != null ? [m.chapter] : []);
        for (const c of src) pushCh(c);
      }
    }
    if (unlockedChapter != null && unlockedChapter >= 0) {
      return raw.filter(ch => ch <= unlockedChapter);
    }
    return raw;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function normSave(raw) {
    const s = Overlay.unpackSave(raw);
    return (s && typeof s === "object") ? s : {};
  }

  // Collects all owned mons across save.mons, underground slots, nursery, and active trades (deduped by uid)
  function collectAllMons(save) {
    const out = [];
    const seenUid = new Map();
    const push = (raw, activity) => {
      if (!raw || !Number.isInteger(Number(raw.id))) return;
      const id = Number(raw.id);
      const level = clamp(Math.floor(Number(raw.level) || 1), 1, 100);
      const rank = clamp(Math.floor(Number(raw.rank) || 0), 0, 5);
      const shiny = Boolean(raw.shiny) && id !== 90225;
      const uid = raw.uid != null ? String(raw.uid) : null;
      if (uid && seenUid.has(uid)) {
        const prev = seenUid.get(uid);
        if (activity && !prev.activity) {
          prev.activity = activity;
          prev.available = false;
        }
        return;
      }
      const entry = {
        uid,
        id,
        baseId: Overlay.baseSpeciesId(id),
        isMega: Overlay.isMegaId(id),
        level,
        rank,
        shiny,
        borrowed: Boolean(raw.borrow),
        isTrade: activity === "trade",
        activity: activity || null,
        available: !activity
      };
      if (uid) seenUid.set(uid, entry);
      out.push(entry);
    };

    for (const m of (Array.isArray(save.mons) ? save.mons : [])) push(m, null);
    for (const slot of (save.under?.slots || [])) {
      if (!slot || !Array.isArray(slot.mons)) continue;
      for (const m of slot.mons) push(m, "underground");
    }
    for (const p of (save.pension?.mons || [])) {
      const m = p && (p.mon || (Number.isInteger(Number(p.id)) ? p : null));
      if (m) push(m, "pension");
    }
    if (save.tradeOut?.mon) push(save.tradeOut.mon, "trade");
    for (const e of (save.worldOuts || [])) if (e?.mon) push(e.mon, "trade");
    if (save.tradeIn?.mon) push(save.tradeIn.mon, "trade");
    for (const e of (save.mktOut || [])) if (e?.mon) push(e.mon, "trade");

    return out;
  }

  const isValidNum = (v) => v != null && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v));

  function normalizeContext(save, ctx, liveWorld) {
    const c = (ctx && typeof ctx === "object") ? ctx : {};
    const w = (liveWorld && typeof liveWorld === "object")
      ? liveWorld
      : ((c.liveWorld && typeof c.liveWorld === "object") ? c.liveWorld : {});
    const clockInfo = Overlay.parseClockOffset(c.clockRaw ?? w.clockRaw, c.now);
    const now = isValidNum(c.now) ? Number(c.now) : clockInfo.gameNow;
    const paris = Overlay.getParisTimeInfo(now);
    const localTime = typeof Overlay.getLocalTimeInfo === "function" ? Overlay.getLocalTimeInfo(now) : paris;
    const rawPhase = c.phase || w.phase || (c.useParisDaylight ? paris.phase : localTime.phase);
    const phase = rawPhase === "morning" ? "day" : rawPhase;
    const season = c.season || w.season || paris.season;
    const badges = Array.isArray(save.adv?.badges) ? save.adv.badges : [];
    const unlockedRaw = save.adv?.unlocked != null ? Number(save.adv.unlocked) : NaN;
    const isChampion = c.isChampion != null
      ? Boolean(c.isChampion)
      : (badges.includes("Maître Kalos") || (Number.isFinite(unlockedRaw) && unlockedRaw >= 101));
    const disableAutoWorld = c.disableAutoWorld === true;
    const forecastHours = c.forecastHours ?? w.forecastHours ?? 72;

    const autoWorld = !disableAutoWorld && typeof Overlay.computeLiveWorld === "function"
      ? Overlay.computeLiveWorld(save, now, {
          forecastHours,
          isChampion,
          ignoreLocks: Boolean(c.ignoreLocks ?? w.ignoreLocks),
          useParisDaylight: Boolean(c.useParisDaylight ?? w.useParisDaylight)
        })
      : null;

    // Clean weather merge:
    // - Manual string override ("rain", "fog", etc.) takes global precedence
    // - Object override merges { ...autoWorld.weather, ...override }
    // - Undefined/null falls back to deterministic autoWorld.weather
    const rawWeather = c.weather !== undefined ? c.weather : (w.weather !== undefined ? w.weather : undefined);
    const manualWeatherOverride = Boolean(typeof rawWeather === "string" && rawWeather.trim().length > 0);
    let weather = null;
    let explicitWeatherObj = null;
    if (manualWeatherOverride) {
      weather = rawWeather.trim();
    } else if (rawWeather && typeof rawWeather === "object") {
      explicitWeatherObj = rawWeather;
      weather = autoWorld ? Object.assign({}, autoWorld.weather, rawWeather) : Object.assign({}, rawWeather);
    } else if (autoWorld) {
      weather = autoWorld.weather;
    }

    const rawActiveRaids = c.activeRaids !== undefined ? c.activeRaids : (w.activeRaids !== undefined ? w.activeRaids : undefined);
    const activeRaids = rawActiveRaids != null
      ? rawActiveRaids
      : (autoWorld ? autoWorld.activeRaids : null);

    const activeLegendRaid = c.activeLegendRaid !== undefined ? c.activeLegendRaid : (w.activeLegendRaid !== undefined ? w.activeLegendRaid : undefined);
    const unlockedChapters = c.unlockedChapters || w.unlockedChapters || null;
    const routePools = w.routePools || c.routePools || null;
    const coolRoutes = w.coolRoutes || c.coolRoutes || null;

    const rawUpcoming = c.upcomingWindows !== undefined ? c.upcomingWindows : (w.upcomingWindows !== undefined ? w.upcomingWindows : undefined);
    const upcomingWindows = Array.isArray(rawUpcoming)
      ? rawUpcoming
      : (autoWorld ? autoWorld.upcomingWindows : []);

    const routeWeather = manualWeatherOverride ? null : (autoWorld ? autoWorld.routeWeather : null);

    const slotMs = Overlay.WEATHER_CONFIG ? Overlay.WEATHER_CONFIG.SLOT_MS : 3600000;
    const slot = autoWorld ? autoWorld.slot : Math.floor(now / slotMs);
    const slotEndsAt = autoWorld ? autoWorld.slotEndsAt : (slot + 1) * slotMs;
    const remainingMinInSlot = autoWorld
      ? autoWorld.remainingMinInSlot
      : Math.max(0, Math.ceil((slotEndsAt - now) / 60000));

    const worldInfo = {
      slot,
      slotEndsAt,
      remainingMinInSlot,
      generatedAt: now,
      isDeterministic: Boolean(autoWorld),
      weather: weather != null ? weather : {},
      routeWeather: routeWeather || {},
      activeRaids: activeRaids != null ? activeRaids : {},
      upcomingWindows,
      manualWeatherOverride
    };

    const rawPrefs = (c.prefs && typeof c.prefs === "object") ? c.prefs : {};
    const pinnedTargets = Array.isArray(rawPrefs.pinnedTargets)
      ? Array.from(new Set(rawPrefs.pinnedTargets.filter(x => x != null && String(x).trim() !== "").map(String)))
      : [];
    const ignoredTargets = Array.isArray(rawPrefs.ignoredTargets)
      ? Array.from(new Set(rawPrefs.ignoredTargets.filter(x => x != null && String(x).trim() !== "").map(String)))
      : [];

    const currentChapter = isValidNum(save.adv?.chapter)
      ? Math.floor(Number(save.adv.chapter))
      : null;

    return {
      now,
      clockInfo,
      paris,
      localTime,
      phase,
      season,
      weather,
      explicitWeatherObj,
      routeWeather,
      manualWeatherOverride,
      badges,
      badgeSet: new Set(badges),
      isChampion,
      activeRaids,
      activeLegendRaid,
      unlockedChapters,
      routePools,
      coolRoutes,
      upcomingWindows,
      currentChapter,
      prefs: { pinnedTargets, ignoredTargets },
      world: w,
      worldInfo
    };
  }

  function resolveWeatherForTarget(weatherCfg, chapters, routes, regionKey) {
    if (!weatherCfg) return null;
    if (typeof weatherCfg === "string") return weatherCfg;
    if (typeof weatherCfg !== "object") return null;
    const chList = Array.isArray(chapters) ? chapters : (chapters != null ? [chapters] : []);
    for (const ch of chList) {
      if (Object.prototype.hasOwnProperty.call(weatherCfg, ch)) return weatherCfg[ch];
      if (Object.prototype.hasOwnProperty.call(weatherCfg, String(ch))) return weatherCfg[String(ch)];
    }
    const rList = Array.isArray(routes) ? routes : (routes ? [routes] : []);
    for (const r of rList) {
      if (Object.prototype.hasOwnProperty.call(weatherCfg, r)) return weatherCfg[r];
    }
    if (regionKey && Object.prototype.hasOwnProperty.call(weatherCfg, regionKey)) {
      return weatherCfg[regionKey];
    }
    return weatherCfg.default || weatherCfg.global || null;
  }

  function resolveWeathersForTarget(nctx, chapters, routes, regionKey) {
    const weatherCfg = nctx.weather;
    if (!weatherCfg) return [];
    if (typeof weatherCfg === "string") return [weatherCfg];
    if (typeof weatherCfg !== "object") return [];

    const out = [];
    const push = (w) => {
      if (w && typeof w === "string" && !out.includes(w)) out.push(w);
    };

    const chList = Array.isArray(chapters) ? chapters : (chapters != null ? [chapters] : []);
    const rList = Array.isArray(routes) ? routes : (routes ? [routes] : []);
    const expObj = nctx.explicitWeatherObj;
    const routeWx = nctx.routeWeather;
    const zhMap = Overlay.ZH_ROUTE_WEATHER_MAP || null;
    const profiles = Overlay.CHAPTER_WEATHER_PROFILES || null;
    const overriddenChs = new Set();

    // 1. Explicit object overrides (highest precedence after manual string)
    if (expObj) {
      for (const ch of chList) {
        if (Object.prototype.hasOwnProperty.call(expObj, ch)) {
          overriddenChs.add(Number(ch));
          push(expObj[ch]);
        } else if (Object.prototype.hasOwnProperty.call(expObj, String(ch))) {
          overriddenChs.add(Number(ch));
          push(expObj[String(ch)]);
        }
      }
      for (const r of rList) {
        if (Object.prototype.hasOwnProperty.call(expObj, r)) push(expObj[r]);
      }
    }

    // 2. Per-route live weather (exact for multi-route chapters like ch34 Route 112 / ch38 Mt. Pyre Summit / SPECIES_ROUTES)
    let matchedAnyRoute = false;
    if (rList.length > 0) {
      for (const r of rList) {
        if (expObj && Object.prototype.hasOwnProperty.call(expObj, r)) {
          matchedAnyRoute = true;
          continue;
        }
        if (routeWx && Object.prototype.hasOwnProperty.call(routeWx, r)) {
          // Check if the route's chapter was explicitly overridden in expObj
          let skip = false;
          if (overriddenChs.size > 0 && profiles) {
            const colon = r.indexOf(":");
            if (colon > 0) {
              const rReg = r.slice(0, colon);
              const rName = r.slice(colon + 1);
              for (const ovCh of overriddenChs) {
                const p = profiles[ovCh];
                if (p && p.reg === rReg && p.routes.some(rt => rt.name === rName)) {
                  skip = true;
                  break;
                }
              }
            }
          }
          if (!skip) push(routeWx[r]);
          matchedAnyRoute = true;
          continue;
        }
        if (zhMap && Object.prototype.hasOwnProperty.call(zhMap, r)) {
          const [chNum, frName] = zhMap[r];
          if (expObj && (Object.prototype.hasOwnProperty.call(expObj, chNum) || Object.prototype.hasOwnProperty.call(expObj, String(chNum)))) {
            push(expObj[chNum] ?? expObj[String(chNum)]);
            matchedAnyRoute = true;
            continue;
          }
          const prof = profiles && profiles[chNum];
          const frKey = prof ? (prof.reg + ":" + frName) : null;
          if (frKey && routeWx && Object.prototype.hasOwnProperty.call(routeWx, frKey)) {
            push(routeWx[frKey]);
          } else if (Object.prototype.hasOwnProperty.call(weatherCfg, chNum)) {
            push(weatherCfg[chNum]);
          }
          matchedAnyRoute = true;
        }
      }
    }

    // 3. Chapter-level weather map
    if (!matchedAnyRoute || chList.length > rList.length) {
      for (const ch of chList) {
        if (overriddenChs.has(Number(ch))) continue;
        if (Object.prototype.hasOwnProperty.call(weatherCfg, ch)) push(weatherCfg[ch]);
        else if (Object.prototype.hasOwnProperty.call(weatherCfg, String(ch))) push(weatherCfg[String(ch)]);
      }
    }

    // 4. Region / currentChapter / default fallbacks when no specific route/chapter matched
    if (out.length === 0) {
      if (regionKey && Object.prototype.hasOwnProperty.call(weatherCfg, regionKey)) {
        push(weatherCfg[regionKey]);
      } else if (chList.length === 0 && rList.length === 0 && nctx.currentChapter != null) {
        if (Object.prototype.hasOwnProperty.call(weatherCfg, nctx.currentChapter)) {
          push(weatherCfg[nctx.currentChapter]);
        } else if (Object.prototype.hasOwnProperty.call(weatherCfg, String(nctx.currentChapter))) {
          push(weatherCfg[String(nctx.currentChapter)]);
        }
      }
      if (out.length === 0) {
        const fb = weatherCfg.default || weatherCfg.global || null;
        if (fb) push(fb);
      }
    }
    return out;
  }

  function isConditionMetNow(when, nctx, chapters, routes, regionKey) {
    if (!when || when === "base") return true;
    const list = Array.isArray(when) ? when : [when];
    const currentWeathers = resolveWeathersForTarget(nctx, chapters, routes, regionKey);
    for (const cond of list) {
      if (cond === "day" || cond === "morning") {
        if (nctx.phase === "day") return true;
      } else if (cond === "night") {
        if (nctx.phase === "night") return true;
      } else if (cond === "spring" || cond === "summer" || cond === "autumn" || cond === "winter") {
        if (nctx.season === cond) return true;
      } else if (currentWeathers.includes(cond)) {
        return true;
      }
    }
    return false;
  }

  function getActiveRaidMeta(activeRaids, key) {
    if (!activeRaids || !key) return { active: false, remainingMin: null };
    if (activeRaids instanceof Set) {
      return { active: activeRaids.has(key), remainingMin: null };
    }
    if (Array.isArray(activeRaids)) {
      return { active: activeRaids.includes(key), remainingMin: null };
    }
    if (typeof activeRaids === "object") {
      const entry = activeRaids[key];
      if (!entry) return { active: false, remainingMin: null };
      if (entry === true) return { active: true, remainingMin: null };
      if (typeof entry === "object") {
        const active = entry.active !== false;
        const remainingMin = isValidNum(entry.remainingMin) ? Number(entry.remainingMin) : null;
        return { active, remainingMin };
      }
    }
    return { active: false, remainingMin: null };
  }

  function isLegendRaidActive(activeLegendRaid, megaId, paris) {
    if (activeLegendRaid === false) return false;
    if (activeLegendRaid instanceof Set) return activeLegendRaid.has(megaId);
    if (Array.isArray(activeLegendRaid)) return activeLegendRaid.includes(megaId);
    if (typeof activeLegendRaid === "number") return activeLegendRaid === megaId;
    if (activeLegendRaid && typeof activeLegendRaid === "object") {
      if (Number.isInteger(Number(activeLegendRaid.megaId))) return Number(activeLegendRaid.megaId) === megaId;
      if (Number.isInteger(Number(activeLegendRaid.id))) return Number(activeLegendRaid.id) === megaId;
      if (Object.prototype.hasOwnProperty.call(activeLegendRaid, megaId)) return Boolean(activeLegendRaid[megaId]);
    }
    if (activeLegendRaid === true) return true;
    return Boolean(paris.isTuesday);
  }

  // Picks the preferred copy of a required species:
  // 1) Available (in save.mons, not dispatched) over busy
  // 2) Non-Mega base species over Mega (prevents 2-Mega party clash & dress70 mutation)
  // 3) Highest level, then highest rank, then deterministic uid
  function pickPreferredSpeciesMon(allMons, baseId, opts) {
    const allowMegaFallback = opts?.allowMegaFallback !== false;
    const requireAvailable = Boolean(opts?.requireAvailable);
    const excludeUids = opts?.excludeUids instanceof Set ? opts.excludeUids : null;
    const candidates = allMons.filter(m => {
      if (m.baseId !== baseId) return false;
      if (requireAvailable && !m.available) return false;
      if (!allowMegaFallback && m.isMega) return false;
      if (excludeUids && m.uid && excludeUids.has(m.uid)) return false;
      return true;
    });
    if (!candidates.length) return null;
    candidates.sort((a, b) => {
      if (a.available !== b.available) return a.available ? -1 : 1;
      if (a.isMega !== b.isMega) return a.isMega ? 1 : -1;
      if (a.level !== b.level) return b.level - a.level;
      if (a.rank !== b.rank) return b.rank - a.rank;
      return String(a.uid || "").localeCompare(String(b.uid || ""));
    });
    return candidates[0];
  }

  function hasDexCaught(save, id) {
    const entry = save.dex?.[id];
    if (!entry) return false;
    return (entry.caught ?? 1) > 0;
  }

  // =========================================================================
  // 1. evaluateMegas(save, ctx, liveWorld)
  // =========================================================================
  function evaluateMegas(rawSave, ctx, liveWorld) {
    const save = normSave(rawSave);
    const nctx = normalizeContext(save, ctx, liveWorld);
    return evaluateMegasWithCtx(save, nctx);
  }

  function evaluateMegasWithCtx(save, nctx) {
    const allMons = collectAllMons(save);
    const megaBag = save.mega || {};
    const gMap = megaBag.g || {};
    const sMap = megaBag.s || {};
    const waitMap = megaBag.wait || {};
    const legacySpotWait = megaBag.spot || {};
    const totalBattles = Number(save.stats?.battles) || 0;
    const teamUids = new Set((Array.isArray(save.team) ? save.team : []).map(String));
    const teamBaseIds = new Set(
      allMons.filter(m => m.uid && teamUids.has(m.uid)).map(m => m.baseId)
    );

    const STONE_KEY_ALIASES = {
      "charizardite-x": "charizarditeX",
      "charizardite-y": "charizarditeY",
      charizarditeX: "charizardite-x",
      charizarditeY: "charizardite-y"
    };

    const hasMegaBagMaps = Boolean(save.mega && (save.mega.g || save.mega.s));
    const ownStone = (map, key, megaId, isShiny) => {
      const checkEntry = (pair) => {
        if (!pair) return false;
        if (Array.isArray(pair)) return (Number(pair[0]) || 0) + (Number(pair[1]) || 0) > 0;
        if (typeof pair === "number") return pair > 0;
        if (typeof pair === "object") return (Number(pair.ready ?? pair.r ?? 0) || 0) + (Number(pair.used ?? pair.u ?? 0) || 0) > 0;
        return pair === true;
      };
      if (checkEntry(map[key])) return true;
      const alt = STONE_KEY_ALIASES[key];
      if (alt && checkEntry(map[alt])) return true;
      // In live v0.6.292, save.mega.g/s [ready, used] is the single source of truth (including stones equipped on Megas).
      // Only fall back to owned non-borrowed/non-trade Mega mons when save.mega.g/s is absent (minimal legacy fixtures).
      if (!hasMegaBagMaps && megaId && allMons.some((m) => !m.borrowed && !m.isTrade && m.id === megaId && Boolean(m.shiny) === Boolean(isShiny))) {
        return true;
      }
      return false;
    };

    // Pre-compute geode shared dry counter (fallback opened[4]-1 if none of the 3 found yet)
    const geodeKeys = ["aerodactylite", "steelixite", "sablenite"];
    const anyGeodeOwned = geodeKeys.some(k => ownStone(gMap, k) || ownStone(sMap, k));
    const sharedStoneDry = save.under?.stoneDry != null
      ? Math.max(0, Math.floor(Number(save.under.stoneDry) || 0))
      : (!anyGeodeOwned ? Math.max(0, Math.floor(Number(save.under?.opened?.[4]) || 0) - 1) : 0);
    const geodeStock = Math.max(0, Math.floor(Number(save.under?.geodes?.[4]) || 0));

    const getPendingSpotPickup = (stoneKey) => {
      if (Object.prototype.hasOwnProperty.call(waitMap, stoneKey)) {
        return { pending: true, variant: waitMap[stoneKey] ? "shiny" : "normal" };
      }
      if (legacySpotWait && typeof legacySpotWait === "object") {
        if (typeof legacySpotWait.key === "string" && legacySpotWait.key === stoneKey) {
          return { pending: true, variant: legacySpotWait.shiny ? "shiny" : "normal" };
        }
        if (
          stoneKey !== "key" &&
          stoneKey !== "shiny" &&
          Object.prototype.hasOwnProperty.call(legacySpotWait, stoneKey)
        ) {
          return { pending: true, variant: legacySpotWait[stoneKey] ? "shiny" : "normal" };
        }
      }
      return { pending: false, variant: null };
    };

    // Pre-pass spot ownership & wait state to accurately evaluate priorSpot blockers
    const spotSpecs = Overlay.MEGA_STONES.filter(m => m.category === "spot").sort((a, b) => a.spotOrder - b.spotOrder);
    const spotStateMap = new Map();
    for (const sp of spotSpecs) {
      const nOwn = ownStone(gMap, sp.key, sp.megaId, false);
      const sOwn = ownStone(sMap, sp.key, sp.megaId, true);
      const pending = getPendingSpotPickup(sp.key).pending;
      spotStateMap.set(sp.key, { nOwn, sOwn, full: nOwn && sOwn, pending });
    }

    const items = [];
    const byKey = {};
    const byId = {};
    const byCategory = {};
    let normalOwnedCount = 0;
    let shinyOwnedCount = 0;
    let fullDoneCount = 0;
    let pendingPickupCount = 0;

    for (const def of Overlay.MEGAS) {
      const key = def.key;
      const megaId = def.megaId;
      const isLegendRaid = Boolean(def.isLegendRaid);

      let normalOwned = false;
      let shinyOwned = false;
      let pendingPickup = false;
      let pendingPickupVariant = null;
      let pityCurrent = 0;
      let pityFrom = def.pityFrom ?? null;
      let pityMax = null;
      let currentRate = def.baseRate ?? null;
      let cooldownLeft = 0;
      let priorSpotBlocker = null;
      let windowOpenNow = false;
      let windowRemainingMin = null;
      let status = "missing";
      const partyRequired = Array.isArray(def.party) ? def.party.slice() : [];
      const partyOwned = [];
      const partyMissing = [];
      const partyUids = [];
      let extra = {};

      if (isLegendRaid) {
        const elite = save.elite?.[megaId] || {};
        normalOwned = Boolean(
          elite.mc?.caught ||
          elite.got?.[1] === "capture" ||
          hasDexCaught(save, megaId) ||
          allMons.some(m => !m.borrowed && !m.isTrade && m.id === megaId)
        );
        shinyOwned = Boolean(
          elite.cx?.caught ||
          elite.chroma?.caught ||
          Boolean(save.dex?.[megaId]?.shiny) ||
          allMons.some(m => !m.borrowed && !m.isTrade && m.id === megaId && m.shiny)
        );
        const basePick = pickPreferredSpeciesMon(allMons, def.baseId, { allowMegaFallback: false });
        if (basePick) {
          partyOwned.push(def.baseId);
          if (basePick.uid) partyUids.push(basePick.uid);
        } else {
          partyMissing.push(def.baseId);
        }
        const hasBaseMon = partyOwned.length > 0;
        const rawEliteTier = elite.r?.t ?? elite.t ?? elite.best;
        const eliteBest = clamp(Math.trunc(Number(rawEliteTier) || 0), 0, 5);
        const chromaUnlocked = eliteBest >= 5;
        const mcTries = Math.max(0, Math.trunc(Number(elite.mc?.tries ?? elite.mc?.t) || 0));
        const chromaTries = Math.max(0, Math.trunc(Number(elite.cx?.tries ?? elite.chroma?.tries ?? elite.cx?.t ?? elite.chroma?.t) || 0));
        pityCurrent = normalOwned ? chromaTries : mcTries;
        pityMax = null;
        currentRate = 0.01;

        const raidOpenToday = isLegendRaidActive(nctx.activeLegendRaid, megaId, nctx.paris);
        windowOpenNow = nctx.isChampion && hasBaseMon && raidOpenToday && !(normalOwned && shinyOwned);
        if (windowOpenNow) windowRemainingMin = nctx.paris.remainingMinInDay;

        if (normalOwned && shinyOwned) status = "done";
        else if (!nctx.isChampion || !hasBaseMon) status = "locked";
        else if (normalOwned) status = "shiny_only";
        else status = "missing";

        extra = {
          hasBaseMon,
          eliteBest,
          chromaUnlocked,
          mcTries,
          chromaTries,
          advisoryOnly: true,
          rotationIndex: def.rotationIndex
        };
      } else {
        normalOwned = ownStone(gMap, key, megaId, false);
        shinyOwned = ownStone(sMap, key, megaId, true);
        const pickupInfo = getPendingSpotPickup(key);
        if (pickupInfo.pending) {
          pendingPickup = true;
          pendingPickupVariant = pickupInfo.variant;
        }

        if (def.category === "wild") {
          const tag = def.pityTag || key;
          const poolKeys = tag === "charizardite" ? ["charizardite-x", "charizardite-y"] : [key];
          const anyPoolOwned = poolKeys.some((k) => ownStone(gMap, k) || ownStone(sMap, k));
          const hasNd = Boolean(megaBag.nd && Object.prototype.hasOwnProperty.call(megaBag.nd, tag));
          pityCurrent = hasNd
            ? Math.max(0, Math.floor(Number(megaBag.nd[tag]) || 0))
            : (anyPoolOwned ? 0 : Math.max(0, Math.floor(Number(megaBag.n?.[tag]) || 0)));
          pityFrom = def.pityFrom;
          pityMax = Overlay.pityCapDry(def.baseRate, def.pityFrom, def.pityStep);
          currentRate = Overlay.wildPityRate(def.baseRate, pityCurrent, def.pityFrom);
          const condMet = isConditionMetNow(def.when, nctx, def.chapter, def.route, null);
          windowOpenNow = nctx.isChampion && condMet && !(normalOwned && shinyOwned);
          if (windowOpenNow && def.when) {
            windowRemainingMin = (def.when === "day" || def.when === "night")
              ? nctx.paris.nextPhaseChangeMin
              : nctx.paris.remainingMinInHour;
          }
          extra = {
            attempts: Math.max(0, Math.floor(Number(megaBag.n?.[tag]) || 0)),
            storyGift: def.storyGift || null,
            storyChapter: def.storyChapter ?? null,
            storyClaimed: Boolean(def.storyGift && save.adv?.gifts?.[def.storyGift])
          };
        } else if (def.category === "spot") {
          const fallbackQ = (normalOwned || shinyOwned) ? 0 : (Number(megaBag.q?.[key]) || 0);
          pityCurrent = Math.max(0, Math.floor(Number(megaBag.qd?.[key] ?? fallbackQ) || 0));
          pityFrom = Overlay.PITY_CONSTANTS.SPOT_FROM;
          pityMax = Overlay.pityCapDry(Overlay.PITY_CONSTANTS.SPOT_RATE, Overlay.PITY_CONSTANTS.SPOT_FROM, Overlay.PITY_CONSTANTS.SPOT_STEP);
          currentRate = Overlay.spotPityRate(pityCurrent);
          cooldownLeft = pendingPickup ? 0 : Overlay.spotCooldownLeft(totalBattles, megaBag.qb?.[key]);

          const chosenUids = new Set();
          for (const reqId of partyRequired) {
            const pick = pickPreferredSpeciesMon(allMons, reqId, {
              requireAvailable: true,
              allowMegaFallback: true,
              excludeUids: chosenUids
            });
            if (pick) {
              partyOwned.push(reqId);
              if (pick.uid) {
                partyUids.push(pick.uid);
                chosenUids.add(pick.uid);
              }
            } else {
              partyMissing.push(reqId);
            }
          }

          // Check priorSpot blocker on shared route (e.g. medichamite fog blocks banettite night at Mt. Pyre Summit)
          const effectiveParty = new Set([...teamBaseIds, ...partyOwned]);
          for (const other of spotSpecs) {
            if (other.key === key) break;
            if (other.route !== def.route) continue;
            const st = spotStateMap.get(other.key);
            if (!st || st.full || st.pending) continue;
            const otherPartyMet = other.party.every(id => effectiveParty.has(id));
            const otherWhenMet = isConditionMetNow(other.when, nctx, other.chapter, other.route, null);
            if (otherPartyMet && otherWhenMet) {
              priorSpotBlocker = other.key;
              break;
            }
          }

          const condMet = isConditionMetNow(def.when, nctx, def.chapter, def.route, null);
          windowOpenNow = pendingPickup || (nctx.isChampion && condMet && !priorSpotBlocker && !(normalOwned && shinyOwned));
          if (!pendingPickup && windowOpenNow && def.when) {
            windowRemainingMin = (def.when === "day" || def.when === "night")
              ? nctx.paris.nextPhaseChangeMin
              : nctx.paris.remainingMinInHour;
          }
          extra = {
            attempts: Math.max(0, Math.floor(Number(megaBag.q?.[key]) || 0)),
            lastSpotBattle: megaBag.qb?.[key] ?? null,
            priorSpotBlocker
          };
        } else if (def.category === "raid") {
          const targetingShiny = normalOwned && !shinyOwned;
          const wins = Math.max(0, Math.floor(Number(megaBag.r?.[key]) || 0));
          const dryEntry = megaBag.dry?.[key];
          pityCurrent = targetingShiny
            ? Math.max(0, Math.floor(Number(dryEntry?.s ?? Math.floor(wins * Overlay.PITY_CONSTANTS.RAID_SHINY_FIRST)) || 0))
            : Math.max(0, Math.floor(Number(dryEntry?.n ?? wins) || 0));
          pityFrom = targetingShiny ? Overlay.PITY_CONSTANTS.RAID_SHINY_FROM : Overlay.PITY_CONSTANTS.RAID_FROM;
          const step = targetingShiny ? Overlay.PITY_CONSTANTS.RAID_SHINY_STEP : Overlay.PITY_CONSTANTS.RAID_STEP;
          pityMax = Overlay.pityCapDry(def.baseRate, pityFrom, step);
          currentRate = Overlay.raidPityRate(pityCurrent, targetingShiny, def.baseRate);

          const raidMeta = getActiveRaidMeta(nctx.activeRaids, key);
          windowOpenNow = nctx.isChampion && raidMeta.active && !(normalOwned && shinyOwned);
          if (windowOpenNow) {
            windowRemainingMin = raidMeta.remainingMin != null ? raidMeta.remainingMin : nctx.paris.remainingMinInHour;
          }
          extra = {
            wins,
            targetingShiny,
            guaranteedShinyBoss: normalOwned
          };
        } else if (def.category === "story_raid") {
          const wins = Math.max(0, Math.floor(Number(megaBag.r?.[key]) || 0));
          pityCurrent = wins;
          pityFrom = null;
          pityMax = 1;
          currentRate = 1.0;
          const raidMeta = getActiveRaidMeta(nctx.activeRaids, key);
          windowOpenNow = (!normalOwned) || (nctx.isChampion && raidMeta.active && !shinyOwned);
          if (nctx.isChampion && raidMeta.active && !shinyOwned) {
            windowRemainingMin = raidMeta.remainingMin != null ? raidMeta.remainingMin : nctx.paris.remainingMinInHour;
          }
          extra = {
            wins,
            storyChapter: def.storyChapter,
            storyGift: def.storyGift,
            shinyOnlyRaid: true,
            raidActive: raidMeta.active
          };
        } else if (def.category === "geode") {
          pityCurrent = sharedStoneDry;
          pityFrom = Overlay.PITY_CONSTANTS.GEODE_FROM;
          pityMax = Overlay.pityCapDry(Overlay.PITY_CONSTANTS.GEODE_RATE, Overlay.PITY_CONSTANTS.GEODE_FROM, Overlay.PITY_CONSTANTS.GEODE_STEP);
          currentRate = Overlay.geodePityRate(pityCurrent);
          windowOpenNow = nctx.isChampion && !(normalOwned && shinyOwned);
          extra = { geodeStock, sharedPool: geodeKeys };
        } else if (def.category === "rank5") {
          const normalCopies = allMons.filter(m => m.baseId === def.baseId && !m.shiny);
          const shinyCopies = allMons.filter(m => m.baseId === def.baseId && m.shiny);
          const maxNormalRank = normalCopies.reduce((mx, m) => Math.max(mx, m.rank), 0);
          const maxShinyRank = shinyCopies.reduce((mx, m) => Math.max(mx, m.rank), 0);
          pityCurrent = normalOwned ? maxShinyRank : maxNormalRank;
          pityFrom = null;
          pityMax = 5;
          currentRate = null;
          windowOpenNow = nctx.isChampion && !(normalOwned && shinyOwned);
          extra = { maxNormalRank, maxShinyRank };
        } else if (def.category === "nursery") {
          if (def.nurseryKind === "witness") {
            const au = Array.isArray(megaBag.au) ? megaBag.au : [0, 0];
            const auNormal = Math.max(0, Math.floor(Number(au[0]) || 0));
            const auShiny = Math.max(0, Math.floor(Number(au[1]) || 0));
            pityCurrent = normalOwned ? auShiny : auNormal;
            pityMax = Overlay.PITY_CONSTANTS.AUDINO_HATCHES;
            extra = { auNormal, auShiny, targetHatches: 25 };
          } else {
            pityCurrent = (normalOwned && shinyOwned) ? 1 : 0;
            pityMax = 1;
            extra = { targetHatches: 1 };
          }
          currentRate = null;
          windowOpenNow = nctx.isChampion && !(normalOwned && shinyOwned);
        } else if (def.category === "tower") {
          const top = Math.max(0, Math.floor(Number(save.tower?.top) || 0));
          pityCurrent = top;
          pityMax = normalOwned ? Overlay.PITY_CONSTANTS.TOWER_SHINY : Overlay.PITY_CONSTANTS.TOWER_NORMAL;
          currentRate = null;
          windowOpenNow = nctx.isChampion && !(normalOwned && shinyOwned);
          extra = { towerTop: top, normalFloor: 165, shinyFloor: 200 };
        } else if (def.category === "casino") {
          const mc = Math.max(0, Math.floor(Number(save.casino?.push?.mc) || 0));
          const remainingBalls = Overlay.casinoPusherRemaining(mc);
          pityCurrent = mc;
          pityMax = Overlay.PITY_CONSTANTS.CASINO_PUSHER_TARGET;
          currentRate = null;
          windowOpenNow = nctx.isChampion && !(normalOwned && shinyOwned);
          extra = { mc, remainingBalls, pusherTarget: 3300 };
        }

        // Status state machine
        if (normalOwned && shinyOwned) {
          status = "done";
        } else if (pendingPickup) {
          status = normalOwned ? "shiny_only" : "missing";
        } else if (!nctx.isChampion) {
          if (def.category === "story_raid" && !normalOwned) status = "missing";
          else status = "locked";
        } else if (normalOwned) {
          status = "shiny_only";
        } else {
          status = "missing";
        }
      }

      const pityRatio = (pityMax && pityMax > 0) ? clamp(pityCurrent / pityMax, 0, 1) : 0;
      const pityActive = Boolean(def.baseRate != null && currentRate != null && currentRate > def.baseRate);
      const pityPrediction = (!isLegendRaid && typeof Overlay.predictMegaPity === "function")
        ? Overlay.predictMegaPity(save, def, { onlyNormal: Boolean(nctx.onlyNormal) })
        : null;
      const prng = (!isLegendRaid && typeof Overlay.predictStoneExactRolls === "function")
        ? Overlay.predictStoneExactRolls(save, def, nctx)
        : {
            predictable: false,
            nextRollsNeeded: null,
            nextDropShiny: null,
            normalRollsNeeded: normalOwned ? 0 : null,
            shinyRollsNeeded: shinyOwned ? 0 : null,
            dryCurrent: pityCurrent,
            curRate: currentRate != null && Number.isFinite(currentRate) ? currentRate : 0,
            pityCapDry: pityMax
          };
      const rollsNeeded = pityPrediction ? pityPrediction.rollsNeeded : null;
      const nextDropShiny = pityPrediction ? Boolean(pityPrediction.nextDropShiny) : false;
      const remainingToPityCap = pityPrediction && pityPrediction.remainingToPityCap != null
        ? pityPrediction.remainingToPityCap
        : (pityMax != null ? Math.max(0, pityMax - pityCurrent) : null);

      const record = {
        key,
        megaId,
        baseId: def.baseId,
        name: def.name,
        stoneName: def.stoneName,
        category: def.category,
        isLegendRaid,
        route: def.route,
        routeZh: def.routeZh,
        chapter: def.chapter,
        when: def.when,
        pityTag: def.pityTag,
        normalOwned,
        shinyOwned,
        pendingPickup,
        pendingPickupVariant,
        pityCurrent,
        pityFrom,
        pityMax,
        pityRatio,
        pityActive,
        pityPrediction,
        prng,
        rollsNeeded,
        nextDropShiny,
        remainingToPityCap,
        baseRate: def.baseRate,
        currentRate,
        cooldownLeft,
        priorSpotBlocker,
        partyRequired,
        partyOwned,
        partyMissing,
        partyUids,
        windowOpenNow,
        windowRemainingMin,
        status,
        extra
      };

      items.push(record);
      if (key) byKey[key] = record;
      byId[megaId] = record;
      byCategory[def.category] = (byCategory[def.category] || 0) + 1;
      if (normalOwned) normalOwnedCount++;
      if (shinyOwned) shinyOwnedCount++;
      if (status === "done") fullDoneCount++;
      if (pendingPickup) pendingPickupCount++;
    }

    const hasSeed = Boolean(typeof Overlay.resolveSaveSeed === "function" && Overlay.resolveSaveSeed(save));
    const normalWildPoolMax = new Map();
    const shinyWildPoolMax = new Map();
    const normalByCat = { wild: 0, spot: 0, raid: 0 };
    const shinyByCat = { wild: 0, spot: 0, raid: 0 };
    let normalPredictable = 0;
    let shinyPredictable = 0;
    const nearestCandidates = [];

    for (const m of items) {
      const p = m.prng;
      if (!p || !p.predictable) continue;
      const catKey = (m.category === "raid" || m.category === "story_raid") ? "raid" : m.category;

      if (!m.normalOwned && p.normalRollsNeeded != null && p.normalRollsNeeded > 0) {
        normalPredictable++;
        if (catKey === "wild") {
          const poolTag = m.pityTag || m.key;
          const prev = normalWildPoolMax.get(poolTag) || 0;
          if (p.normalRollsNeeded > prev) normalWildPoolMax.set(poolTag, p.normalRollsNeeded);
        } else if (catKey === "spot" || catKey === "raid") {
          normalByCat[catKey] += p.normalRollsNeeded;
        }
      }

      if (!m.shinyOwned && p.shinyRollsNeeded != null && p.shinyRollsNeeded > 0) {
        shinyPredictable++;
        if (catKey === "wild") {
          const poolTag = m.pityTag || m.key;
          const prev = shinyWildPoolMax.get(poolTag) || 0;
          if (p.shinyRollsNeeded > prev) shinyWildPoolMax.set(poolTag, p.shinyRollsNeeded);
        } else if (catKey === "spot" || catKey === "raid") {
          shinyByCat[catKey] += p.shinyRollsNeeded;
        }
      }

      if (p.nextRollsNeeded != null && p.nextRollsNeeded > 0) {
        nearestCandidates.push({
          key: m.key,
          name: m.stoneName || m.name,
          stoneName: m.stoneName,
          megaName: m.name,
          category: m.category,
          nextRollsNeeded: p.nextRollsNeeded,
          nextDropShiny: p.nextDropShiny,
          normalRollsNeeded: p.normalRollsNeeded,
          shinyRollsNeeded: p.shinyRollsNeeded
        });
      }
    }

    for (const v of normalWildPoolMax.values()) normalByCat.wild += v;
    for (const v of shinyWildPoolMax.values()) shinyByCat.wild += v;

    nearestCandidates.sort((a, b) =>
      a.nextRollsNeeded - b.nextRollsNeeded ||
      String(a.key || "").localeCompare(String(b.key || ""))
    );

    const megaRollStats = {
      hasSeed,
      normal: {
        owned: normalOwnedCount,
        total: items.length,
        remaining: items.length - normalOwnedCount,
        predictable: normalPredictable,
        totalRolls: normalByCat.wild + normalByCat.spot + normalByCat.raid,
        byCategory: normalByCat
      },
      shiny: {
        owned: shinyOwnedCount,
        total: items.length,
        remaining: items.length - shinyOwnedCount,
        predictable: shinyPredictable,
        totalRolls: shinyByCat.wild + shinyByCat.spot + shinyByCat.raid,
        byCategory: shinyByCat
      },
      nearestDrops: nearestCandidates.slice(0, 6)
    };

    return {
      meta: Overlay.META,
      isChampion: nctx.isChampion,
      paris: nctx.paris,
      summary: {
        total: items.length,
        stonesTotal: Overlay.MEGA_STONES.length,
        legendRaidsTotal: Overlay.MEGA_LEGEND_RAIDS.length,
        normalOwnedCount,
        shinyOwnedCount,
        fullDoneCount,
        pendingPickupCount,
        byCategory
      },
      megaRollStats,
      items,
      byKey,
      byId
    };
  }

  // =========================================================================
  // 2. evaluateDex(save, ctx, liveWorld)
  // =========================================================================
  function evaluateDex(rawSave, ctx, liveWorld) {
    const save = normSave(rawSave);
    const nctx = normalizeContext(save, ctx, liveWorld);
    return evaluateDexWithCtx(save, nctx);
  }

  function evaluateDexWithCtx(save, nctx) {
    const allMons = collectAllMons(save);
    const itemsBag = save.items || {};
    const gifts = save.adv?.gifts || {};
    const teamUids = new Set((Array.isArray(save.team) ? save.team : []).map(String));
    const teamBaseIds = new Set(allMons.filter(m => m.uid && teamUids.has(m.uid)).map(m => m.baseId));

    // Exact v0.6.292 dex owned & shiny sets (including Unown 20101..20127 -> #201 Johto Dex)
    const dexOwnedSet = new Set();
    const shinyDexSet = new Set();
    for (const [k, entry] of Object.entries(save.dex || {})) {
      const id = Number(k);
      if (!entry || !Number.isInteger(id)) continue;
      if ((entry.caught ?? 1) <= 0) continue;
      dexOwnedSet.add(id);
      if (Overlay.isUnownFormId(id)) {
        dexOwnedSet.add(201);
        if (entry.shiny) shinyDexSet.add(201);
        continue;
      }
      if (id >= 90000) continue;
      const base = Overlay.baseSpeciesId(id);
      if (!Overlay.isMegaId(id)) dexOwnedSet.add(base);
      if (entry.shiny && !Overlay.isMegaId(id)) shinyDexSet.add(base);
    }

    // Per-region progress
    const regions = {};
    const regionList = [];
    let totalOwned = 0;
    for (const reg of Overlay.REGIONS) {
      let owned = 0;
      let shinyOwned = 0;
      let shinyTotal = 0;
      const missingIds = [];
      for (let id = reg.start; id <= reg.end; id++) {
        if (dexOwnedSet.has(id)) owned++;
        else missingIds.push(id);
        if (!Overlay.SHINY_DEX_EXCLUDED.has(id)) {
          shinyTotal++;
          if (shinyDexSet.has(id)) shinyOwned++;
        }
      }
      const total = reg.end - reg.start + 1;
      const missingCount = total - owned;
      const pct = total > 0 ? owned / total : 1;
      const complete = missingCount === 0;
      const nearDone = !complete && (missingCount <= 5 || pct >= 0.92);
      const shinySteps = Math.floor((shinyOwned * 10) / Math.max(1, shinyTotal));
      const shinyBonus = Number((shinySteps * 0.02).toFixed(4));
      const rec = {
        key: reg.key,
        name: reg.name,
        start: reg.start,
        end: reg.end,
        owned,
        total,
        missingCount,
        pct,
        complete,
        nearDone,
        badgeOwned: nctx.badgeSet.has(reg.badge),
        shinyOwned,
        shinyTotal,
        shinyBonus,
        missingIds
      };
      regions[reg.key] = rec;
      regionList.push(rec);
      totalOwned += owned;
    }

    // Index owned available non-Mega base mons by baseId (highest level first)
    const ownedPreEvos = new Map();
    for (const m of allMons) {
      if (m.isMega || !m.available) continue;
      const prev = ownedPreEvos.get(m.baseId);
      if (!prev || m.level > prev.level || (m.level === prev.level && m.rank > prev.rank)) {
        ownedPreEvos.set(m.baseId, m);
      }
    }
    const ownedAnyBase = new Set(allMons.map(m => m.baseId));

    // Quest progress (all 6 chains)
    let ghostsOwned = 0;
    for (const gid of GHOST_SET) {
      if (dexOwnedSet.has(gid)) ghostsOwned++;
    }
    const soulsOwned = Math.max(0, Math.floor(Number(itemsBag.soul) || 0));
    const spiritombDone = Boolean(gifts.spiritomb || dexOwnedSet.has(442));

    const rotomAppliances = Overlay.QUEST_CHAINS.rotom.appliances.map(ap => ({
      id: ap.id,
      key: ap.key,
      name: ap.name,
      done: Boolean(gifts[ap.key] || dexOwnedSet.has(ap.id)),
      route: ap.route,
      routeZh: ap.routeZh,
      when: ap.when
    }));
    const rotomBaseDone = Boolean(gifts["rotom-tv"] || dexOwnedSet.has(479));
    const rotomAppliancesDone = rotomAppliances.filter(a => a.done).length;

    const axewFangs = Math.max(0, Math.floor(Number(itemsBag["axew-fang"]) || 0));
    const axewDone = Boolean(gifts["axew-nest"] || dexOwnedSet.has(610));

    const unovaChampion = nctx.badgeSet.has("Maître Unys");
    const larvestaDone = Boolean(gifts["egg:636"] || dexOwnedSet.has(636));

    const sinnohChampion = nctx.badgeSet.has("Maître Sinnoh");
    const manaphyFrom = Number(save.adv?.questFrom?.manaphy) || 0;
    const hatchedTotal = Math.max(0, Math.floor(Number(save.stats?.hatched) || 0));
    const manaphyHatches = Math.max(0, hatchedTotal - manaphyFrom);
    const manaphyDone = Boolean(gifts["egg:490"] || dexOwnedSet.has(490));

    const hasXerneas = dexOwnedSet.has(716);
    const hasYveltal = dexOwnedSet.has(717);
    const zygardeCells = Math.max(0, Math.floor(Number(itemsBag["zygarde-cell"]) || 0));
    const zygardeDone = dexOwnedSet.has(718);

    const questProgress = {
      spiritomb: {
        id: 442,
        name: "花岩怪",
        done: spiritombDone,
        ghostsOwned,
        ghostsNeed: 16,
        ghostsRemaining: Math.max(0, 16 - ghostsOwned),
        soulsOwned,
        soulsNeed: 108,
        soulsRemaining: Math.max(0, 108 - soulsOwned),
        needsSouls: !spiritombDone && ghostsOwned >= 16 && soulsOwned < 108,
        chapter: 51,
        route: "sinnoh:Tour Sacrée",
        routeZh: "神奥 · 灵魂之塔",
        when: "night",
        readyToTrigger: !spiritombDone && ghostsOwned >= 16 && soulsOwned >= 108 && nctx.phase === "night",
        readyWaitingNight: !spiritombDone && ghostsOwned >= 16 && soulsOwned >= 108 && nctx.phase !== "night",
        progressRatio: spiritombDone ? 1 : (Math.min(1, ghostsOwned / 16) * 0.5 + Math.min(1, soulsOwned / 108) * 0.5)
      },
      rotom: {
        id: 479,
        name: "洛托姆",
        baseDone: rotomBaseDone,
        done: rotomBaseDone && rotomAppliancesDone === 5,
        appliancesDone: rotomAppliancesDone,
        appliancesTotal: 5,
        appliances: rotomAppliances,
        readyToTrigger: !rotomBaseDone && nctx.phase === "night",
        progressRatio: ((rotomBaseDone ? 1 : 0) + rotomAppliancesDone) / 6
      },
      axew: {
        id: 610,
        name: "牙牙",
        done: axewDone,
        fangsOwned: axewFangs,
        fangsNeed: 10,
        readyToTrigger: !axewDone && axewFangs >= 10,
        progressRatio: axewDone ? 1 : Math.min(1, axewFangs / 10)
      },
      larvesta: {
        id: 636,
        name: "燃烧虫",
        done: larvestaDone,
        unovaChampion,
        readyToTrigger: !larvestaDone && unovaChampion && isConditionMetNow("sun", nctx, null, ["unova:Désert Délassant"], "unova"),
        progressRatio: larvestaDone ? 1 : (unovaChampion ? 0.5 : 0)
      },
      manaphy: {
        id: 490,
        name: "玛纳霏",
        done: manaphyDone,
        sinnohChampion,
        hatchesCount: manaphyHatches,
        hatchesNeed: 20,
        readyToTrigger: !manaphyDone && sinnohChampion && manaphyHatches >= 20,
        progressRatio: manaphyDone ? 1 : (sinnohChampion ? Math.min(1, manaphyHatches / 20) : 0)
      },
      zygarde: {
        id: 718,
        name: "基格尔德",
        done: zygardeDone,
        hasXerneas,
        hasYveltal,
        cellsOwned: zygardeCells,
        cellsNeed: 100,
        readyToTrigger: !zygardeDone && hasXerneas && hasYveltal && zygardeCells >= 100,
        progressRatio: zygardeDone ? 1 : ((hasXerneas ? 0.15 : 0) + (hasYveltal ? 0.15 : 0) + Math.min(1, zygardeCells / 100) * 0.7)
      }
    };

    const questUnlockedWild = (id) => {
      if (id === 442) return Boolean(gifts.spiritomb);
      if (id === 479) return Boolean(gifts["rotom-tv"]);
      if (id === 610) return Boolean(gifts["axew-nest"]);
      if (id === 636) return Boolean(gifts["egg:636"]);
      return false;
    };

    // Categorize all missing 1..721 species
    const readyEvo = [];
    const needXpEvo = [];
    const waitingEvo = [];
    const needItemEvo = [];
    const wildNow = [];
    const wildTimed = [];
    const nursery = [];
    const quest = [];
    const casino = [];
    const fossil = [];
    const roamer = [];
    const legendary = [];
    const allMissing = [];

    const checkEvoCondNow = (targetId) => {
      const cond = Overlay.EVO_CONDS[targetId] || null;
      if (!cond) return { metNow: true, cond: null, waitingFor: null, inPartyNow: true };
      const reasons = [];
      let inPartyNow = true;
      if (cond.time && !isConditionMetNow(cond.time, nctx, null, null, null)) {
        reasons.push("time:" + cond.time);
      }
      if (Array.isArray(cond.weather) && !isConditionMetNow(cond.weather, nctx, null, null, null)) {
        reasons.push("weather:" + cond.weather.join("/"));
      }
      if (cond.party) {
        inPartyNow = teamBaseIds.has(cond.party);
        if (!ownedAnyBase.has(cond.party)) {
          reasons.push("party_missing:" + cond.party);
        }
      }
      return {
        metNow: reasons.length === 0,
        cond,
        waitingFor: reasons.length ? reasons : null,
        inPartyNow
      };
    };

    for (let id = 1; id <= 721; id++) {
      if (dexOwnedSet.has(id)) continue;
      const reg = Overlay.regionOfSpecies(id);
      const regInfo = reg ? regions[reg.key] : null;
      const name = Overlay.speciesName(id);
      const tier = Overlay.SPECIES_TIERS[id] ?? 0;
      const captureRate = Overlay.SPECIES_CAPTURE[id] ?? 45;
      const routeTuple = Overlay.SPECIES_ROUTES[id] || null;
      const routeObj = routeTuple
        ? {
            regionZh: routeTuple[0],
            regionKey: Overlay.REGION_NAME_TO_KEY[routeTuple[0]] || reg?.key || null,
            place: routeTuple[1],
            routeKey: `${routeTuple[0]} · ${routeTuple[1]}`,
            when: routeTuple[2] || "base"
          }
        : null;

      let primaryCategory = null;

      // 1. Casino-only species ALWAYS classified as casino (#474 Porygon-Z, #707 Klefki, #137 Porygon)
      if (CASINO_ONLY_SET.has(id)) {
        const spec = Overlay.CASINO_SPECS[id];
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          casino: spec.casino,
          cost: spec.cost,
          casinoOnly: spec.casinoOnly,
          noEgg: spec.noEgg,
          note: spec.note,
          primaryCategory: "casino"
        };
        casino.push(row);
        allMissing.push(row);
        continue;
      }

      // 2. Check actionable evolutions when pre-evolution is owned
      const lvEvo = Overlay.LEVEL_EVOS[id];
      const itEvo = Overlay.ITEM_EVOS[id];
      if (lvEvo || itEvo) {
        const fromId = lvEvo ? lvEvo[0] : itEvo[0];
        const preMon = ownedPreEvos.get(fromId);
        if (preMon) {
          const condCheck = checkEvoCondNow(id);
          if (lvEvo) {
            const goalLv = lvEvo[1];
            if (preMon.level >= goalLv) {
              if (condCheck.metNow) {
                const row = {
                  uid: preMon.uid,
                  id: fromId,
                  targetId: id,
                  name,
                  fromName: Overlay.speciesName(fromId),
                  curLv: preMon.level,
                  goalLv,
                  method: "level",
                  item: null,
                  cond: condCheck.cond,
                  flipRequired: Boolean(condCheck.cond?.flip),
                  partyNeeded: condCheck.cond?.party || null,
                  inPartyNow: condCheck.inPartyNow,
                  region: reg?.key || null,
                  regionNearDone: Boolean(regInfo?.nearDone),
                  tier,
                  primaryCategory: "readyEvo"
                };
                readyEvo.push(row);
                allMissing.push(row);
                continue;
              } else {
                const row = {
                  uid: preMon.uid,
                  id: fromId,
                  targetId: id,
                  name,
                  fromName: Overlay.speciesName(fromId),
                  curLv: preMon.level,
                  goalLv,
                  method: "level",
                  cond: condCheck.cond,
                  waitingFor: condCheck.waitingFor,
                  region: reg?.key || null,
                  regionNearDone: Boolean(regInfo?.nearDone),
                  tier,
                  primaryCategory: "waitingEvo"
                };
                waitingEvo.push(row);
                allMissing.push(row);
                continue;
              }
            } else {
              // Owned pre-evo below target level -> Auto-up ready payload!
              const row = {
                uid: preMon.uid,
                id: fromId,
                targetId: id,
                name,
                fromName: Overlay.speciesName(fromId),
                curLv: preMon.level,
                goalLv,
                levelsNeeded: goalLv - preMon.level,
                cond: condCheck.cond,
                region: reg?.key || null,
                regionNearDone: Boolean(regInfo?.nearDone),
                tier,
                primaryCategory: "needXpEvo"
              };
              needXpEvo.push(row);
              allMissing.push(row);
              continue;
            }
          } else if (itEvo) {
            const [, itemKey, itemZh] = itEvo;
            const haveItem = (Number(itemsBag[itemKey]) || 0) > 0;
            if (haveItem && condCheck.metNow) {
              const row = {
                uid: preMon.uid,
                id: fromId,
                targetId: id,
                name,
                fromName: Overlay.speciesName(fromId),
                curLv: preMon.level,
                goalLv: preMon.level,
                method: "item",
                item: itemKey,
                itemZh,
                cond: condCheck.cond,
                shedinja: Boolean(condCheck.cond?.shedinja),
                region: reg?.key || null,
                regionNearDone: Boolean(regInfo?.nearDone),
                tier,
                primaryCategory: "readyEvo"
              };
              readyEvo.push(row);
              allMissing.push(row);
              continue;
            } else if (haveItem) {
              const row = {
                uid: preMon.uid,
                id: fromId,
                targetId: id,
                name,
                fromName: Overlay.speciesName(fromId),
                method: "item",
                item: itemKey,
                itemZh,
                cond: condCheck.cond,
                waitingFor: condCheck.waitingFor,
                region: reg?.key || null,
                regionNearDone: Boolean(regInfo?.nearDone),
                tier,
                primaryCategory: "waitingEvo"
              };
              waitingEvo.push(row);
              allMissing.push(row);
              continue;
            } else {
              const row = {
                uid: preMon.uid,
                id: fromId,
                targetId: id,
                name,
                fromName: Overlay.speciesName(fromId),
                method: "item",
                missingItem: itemKey,
                itemZh,
                cond: condCheck.cond,
                region: reg?.key || null,
                regionNearDone: Boolean(regInfo?.nearDone),
                tier,
                primaryCategory: "needItemEvo"
              };
              needItemEvo.push(row);
              allMissing.push(row);
              continue;
            }
          }
        }
      }

      // 3. Roamers (8)
      if (Overlay.ROAMER_BY_ID[id]) {
        const spec = Overlay.ROAMER_BY_ID[id];
        const row = {
          id,
          name,
          region: spec.region,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          badge: spec.badge,
          badgeOwned: nctx.badgeSet.has(spec.badge),
          when: spec.when,
          activeAt: save.roam?.at?.[id] ?? null,
          primaryCategory: "roamer"
        };
        roamer.push(row);
        allMissing.push(row);
        continue;
      }

      // 4. Quest-gated species (442, 479, 490, 610, 636)
      if (QUEST_SPECIES_SET.has(id) && (id === 490 || !questUnlockedWild(id))) {
        const qKey = id === 442 ? "spiritomb" : id === 479 ? "rotom" : id === 490 ? "manaphy" : id === 610 ? "axew" : "larvesta";
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          questKey: qKey,
          progress: questProgress[qKey],
          primaryCategory: "quest"
        };
        quest.push(row);
        allMissing.push(row);
        continue;
      }

      // 5. Fossils (11)
      if (FOSSIL_SET.has(id)) {
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          primaryCategory: "fossil"
        };
        fossil.push(row);
        allMissing.push(row);
        continue;
      }

      // 6. Nursery babies + Phione (19)
      if (BABY_SET.has(id)) {
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          isPhione: id === 489,
          needsManaphy: id === 489 && !dexOwnedSet.has(490),
          primaryCategory: "nursery"
        };
        nursery.push(row);
        allMissing.push(row);
        continue;
      }

      // 7. Static Legendaries & Mythicals (44)
      if (STATIC_LEGEND_SET.has(id) || STATIC_MYTHICAL_SET.has(id)) {
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          isMythical: STATIC_MYTHICAL_SET.has(id),
          primaryCategory: "legendary"
        };
        legendary.push(row);
        allMissing.push(row);
        continue;
      }

      // 8. Wild spawns (live routePools or static SPECIES_ROUTES)
      if (routeObj) {
        const openNow = isConditionMetNow(routeObj.when, nctx, null, [routeObj.routeKey], routeObj.regionKey);
        const limited = routeObj.when !== "base";
        primaryCategory = openNow ? "wildNow" : "wildTimed";
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          captureRate,
          route: routeObj,
          when: routeObj.when,
          limited,
          openNow,
          primaryCategory
        };
        if (openNow) wildNow.push(row);
        else wildTimed.push(row);
        allMissing.push(row);
        continue;
      }

      // 9. Special non-wild / evolved forms whose pre-evo is not owned yet
      const specBase = Overlay.SPECIAL_BASE_SPECS[id];
      if (specBase) {
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          source: specBase.source,
          note: specBase.note,
          primaryCategory: specBase.source === "safari" ? "wildTimed" : "wildTimed"
        };
        wildTimed.push(row);
        allMissing.push(row);
        continue;
      }

      // Evolution without owned pre-evo and no direct wild route -> trace root pre-evo
      let cur = id;
      const chain = [id];
      for (let hop = 0; hop < 4; hop++) {
        const prev = Overlay.LEVEL_EVOS[cur]?.[0] || Overlay.ITEM_EVOS[cur]?.[0];
        if (!prev || chain.includes(prev)) break;
        chain.push(prev);
        cur = prev;
      }
      const rootRouteTuple = Overlay.SPECIES_ROUTES[cur];
      const rootRouteObj = rootRouteTuple
        ? {
            regionZh: rootRouteTuple[0],
            regionKey: Overlay.REGION_NAME_TO_KEY[rootRouteTuple[0]] || reg?.key || null,
            place: rootRouteTuple[1],
            routeKey: `${rootRouteTuple[0]} · ${rootRouteTuple[1]}`,
            when: rootRouteTuple[2] || "base"
          }
        : null;
      if (BABY_SET.has(cur)) {
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          needsBaseId: cur,
          needsBaseName: Overlay.speciesName(cur),
          primaryCategory: "nursery"
        };
        nursery.push(row);
        allMissing.push(row);
      } else if (FOSSIL_SET.has(cur)) {
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          needsBaseId: cur,
          needsBaseName: Overlay.speciesName(cur),
          primaryCategory: "fossil"
        };
        fossil.push(row);
        allMissing.push(row);
      } else if (CASINO_ONLY_SET.has(cur)) {
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          needsBaseId: cur,
          needsBaseName: Overlay.speciesName(cur),
          primaryCategory: "casino"
        };
        casino.push(row);
        allMissing.push(row);
      } else if (rootRouteObj) {
        const openNow = isConditionMetNow(rootRouteObj.when, nctx, null, [rootRouteObj.routeKey], rootRouteObj.regionKey);
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          captureRate: Overlay.SPECIES_CAPTURE[cur] ?? captureRate,
          needsBaseId: cur,
          needsBaseName: Overlay.speciesName(cur),
          route: rootRouteObj,
          when: rootRouteObj.when,
          limited: rootRouteObj.when !== "base",
          openNow,
          primaryCategory: openNow ? "wildNow" : "wildTimed"
        };
        if (openNow) wildNow.push(row);
        else wildTimed.push(row);
        allMissing.push(row);
      } else {
        const row = {
          id,
          name,
          region: reg?.key || null,
          regionNearDone: Boolean(regInfo?.nearDone),
          tier,
          needsBaseId: cur,
          primaryCategory: "wildTimed"
        };
        wildTimed.push(row);
        allMissing.push(row);
      }
    }

    // Sort needXpEvo by smallest levelsNeeded first (fastest Auto-up wins!)
    needXpEvo.sort((a, b) =>
      Number(b.regionNearDone) - Number(a.regionNearDone) ||
      a.levelsNeeded - b.levelsNeeded ||
      a.targetId - b.targetId
    );

    // Berry recommendation based on missing wildNow targets + roamers + Carbink horde + nursery
    const berryRec = buildBerryRecommendation(save, { wildNow, roamer, nursery, dexOwnedSet }, nctx.now);

    return {
      meta: Overlay.META,
      summary: {
        total: 721,
        owned: totalOwned,
        missing: 721 - totalOwned,
        pct: totalOwned / 721,
        complete: totalOwned === 721
      },
      regions,
      regionList,
      dexOwnedSet,
      shinyDexSet,
      missing: {
        readyEvo,
        needXpEvo,
        waitingEvo,
        needItemEvo,
        wildNow,
        wildTimed,
        nursery,
        quest,
        casino,
        fossil,
        roamer,
        legendary,
        all: allMissing
      },
      questProgress,
      berryRec
    };
  }

  function buildBerryRecommendation(save, info, now) {
    const bag = save.items || {};
    const legacyAway = !save.link?.stash?.buffs && save.link?.side === "to";
    const activeBuffs = Object.fromEntries(Object.entries(save.buffs || {}).filter(([, b]) =>
      b?.until > now && !(legacyAway && b.side === "from")));
    const picks = [];

    const wildNow = info.wildNow || [];
    const tier2Count = wildNow.filter(x => x.tier === 2).length;
    const tier1Count = wildNow.filter(x => x.tier === 1).length;
    const lowCaptureCount = wildNow.filter(x => (x.captureRate ?? 255) <= 75).length;

    let spawnMult = 1;
    if (wildNow.length > 0) {
      const enigma = Overlay.BERRY_SYNERGY["enigma-berry"];
      picks.push({
        key: enigma.key,
        name: enigma.name,
        family: enigma.family,
        mult: enigma.mult,
        inBag: Math.max(0, Math.floor(Number(bag[enigma.key]) || 0)),
        reason: `当前有 ${wildNow.length} 只可抓缺失图鉴，未捕获权重 ×3`
      });
      spawnMult *= enigma.mult;

      if (tier2Count > 0) {
        const nanab = Overlay.BERRY_SYNERGY["nanab-berry"];
        picks.push({
          key: nanab.key,
          name: nanab.name,
          family: nanab.family,
          mult: nanab.mult,
          inBag: Math.max(0, Math.floor(Number(bag[nanab.key]) || 0)),
          reason: `含 ${tier2Count} 只稀有(Tier 2)缺失物种，与谜芝果叠加 ×6`
        });
        spawnMult *= nanab.mult;
      } else if (tier1Count > 0) {
        const bluk = Overlay.BERRY_SYNERGY["bluk-berry"];
        picks.push({
          key: bluk.key,
          name: bluk.name,
          family: bluk.family,
          mult: bluk.mult,
          inBag: Math.max(0, Math.floor(Number(bag[bluk.key]) || 0)),
          reason: `含 ${tier1Count} 只罕见(Tier 1)缺失物种，与谜芝果叠加 ×6`
        });
        spawnMult *= bluk.mult;
      }

      if (lowCaptureCount > 0) {
        const useGold = (Number(bag["golden-razz-berry"]) || 0) > 0 || lowCaptureCount >= 3;
        const capBerry = Overlay.BERRY_SYNERGY[useGold ? "golden-razz-berry" : "razz-berry"];
        picks.push({
          key: capBerry.key,
          name: capBerry.name,
          family: capBerry.family,
          mult: capBerry.mult,
          inBag: Math.max(0, Math.floor(Number(bag[capBerry.key]) || 0)),
          reason: `含 ${lowCaptureCount} 只低捕获率物种，捕获率 ×${capBerry.mult}`
        });
      }
    }

    if ((info.roamer || []).some(r => r.badgeOwned)) {
      const rowap = Overlay.BERRY_SYNERGY["rowap-berry"];
      picks.push({
        key: rowap.key,
        name: rowap.name,
        family: rowap.family,
        mult: rowap.mult,
        inBag: Math.max(0, Math.floor(Number(bag[rowap.key]) || 0)),
        reason: "存在已解锁的缺失游走神兽，遭遇率 ×2"
      });
    }

    if (info.dexOwnedSet && !info.dexOwnedSet.has(703)) {
      const pomeg = Overlay.BERRY_SYNERGY["pomeg-berry"];
      picks.push({
        key: pomeg.key,
        name: pomeg.name,
        family: pomeg.family,
        mult: pomeg.mult,
        inBag: Math.max(0, Math.floor(Number(bag[pomeg.key]) || 0)),
        reason: "缺失 #703 小碎钻（群聚战专属/蒂安希前置），群聚率 ×2"
      });
    }

    return {
      picks,
      combinedSpawnMultiplier: spawnMult,
      activeBuffs
    };
  }

  // =========================================================================
  // 3. getProtectedUids(save, opts) — Protects Golden Spot base mons from UG
  // =========================================================================
  function getProtectedDetails(rawSave, opts) {
    const save = normSave(rawSave);
    const o = (opts && typeof opts === "object") ? opts : {};
    const allMons = collectAllMons(save);
    const megaBag = save.mega || {};
    const gMap = megaBag.g || {};
    const sMap = megaBag.s || {};
    const ownStone = (map, key) => {
      const pair = map[key];
      if (!pair) return false;
      return Array.isArray(pair) ? ((Number(pair[0]) || 0) + (Number(pair[1]) || 0) > 0) : Boolean(pair);
    };

    const onlySpotKeys = Array.isArray(o.spotKeys) ? new Set(o.spotKeys) : null;
    const includeDone = Boolean(o.includeDone);
    const allowMegaFallback = o.allowMegaFallback !== false;

    const uids = [];
    const uidSet = new Set();
    const reasons = {};

    const addReason = (uid, reason) => {
      if (!uid) return;
      if (!uidSet.has(uid)) {
        uidSet.add(uid);
        uids.push(uid);
        reasons[uid] = [];
      }
      if (!reasons[uid].includes(reason)) reasons[uid].push(reason);
    };

    const spotDefs = Overlay.MEGA_STONES.filter(m => m.category === "spot");
    for (const sp of spotDefs) {
      if (onlySpotKeys && !onlySpotKeys.has(sp.key)) continue;
      const done = ownStone(gMap, sp.key) && ownStone(sMap, sp.key);
      if (done && !includeDone) continue;
      for (const reqBaseId of sp.party) {
        const pick = pickPreferredSpeciesMon(allMons, reqBaseId, {
          requireAvailable: Boolean(o.onlyAvailable),
          allowMegaFallback
        });
        if (pick && pick.uid) {
          addReason(pick.uid, `spot:${sp.key}`);
        }
      }
    }

    // Optional protection for party-evolution companions (e.g., Remoraid 223, Karrablast 588, Shelmet 616)
    if (o.includePartyEvos) {
      const partyEvoPairs = [[226, 223], [589, 616], [617, 588]];
      for (const [targetId, companionId] of partyEvoPairs) {
        if (hasDexCaught(save, targetId)) continue;
        const pick = pickPreferredSpeciesMon(allMons, companionId, {
          requireAvailable: Boolean(o.onlyAvailable),
          allowMegaFallback: false
        });
        if (pick && pick.uid) {
          addReason(pick.uid, `party_evo:${targetId}`);
        }
      }
    }

    return { uids, reasons };
  }

  function getProtectedUids(rawSave, opts) {
    return getProtectedDetails(rawSave, opts).uids;
  }

  function pinnedRankOf(task, pinnedIndexMap) {
    if (!pinnedIndexMap || pinnedIndexMap.size === 0 || !task) return -1;
    let best = Infinity;
    const check = (val) => {
      if (val == null) return;
      const idx = pinnedIndexMap.get(String(val));
      if (idx != null && idx < best) best = idx;
    };
    check(task.id);
    check(task.targetKey);
    check(task.targetId);
    if (Array.isArray(task.meta?.wildMegaKeys)) {
      for (const mk of task.meta.wildMegaKeys) check(mk);
    }
    if (Array.isArray(task.meta?.stones)) {
      for (const st of task.meta.stones) check(st?.key);
    }
    if (Array.isArray(task.meta?.megas)) {
      for (const mg of task.meta.megas) check(mg?.key);
    }
    return best < Infinity ? best : -1;
  }

  function matchesPinnedPref(task, prefSet) {
    if (!prefSet || prefSet.size === 0 || !task) return false;
    if (task.id && prefSet.has(String(task.id))) return true;
    if (task.targetKey && prefSet.has(String(task.targetKey))) return true;
    if (task.targetId != null && prefSet.has(String(task.targetId))) return true;
    if (Array.isArray(task.meta?.wildMegaKeys)) {
      for (const mk of task.meta.wildMegaKeys) {
        if (mk && prefSet.has(String(mk))) return true;
      }
    }
    if (Array.isArray(task.meta?.stones)) {
      for (const st of task.meta.stones) {
        if (st?.key && prefSet.has(String(st.key))) return true;
      }
    }
    if (Array.isArray(task.meta?.megas)) {
      for (const mg of task.meta.megas) {
        if (mg?.key && prefSet.has(String(mg.key))) return true;
      }
    }
    return false;
  }

  function matchesIgnoredPref(task, prefSet) {
    if (!prefSet || prefSet.size === 0 || !task) return false;
    if (task.id && prefSet.has(String(task.id))) return true;
    if (task.targetKey && prefSet.has(String(task.targetKey))) return true;
    if (task.targetId != null && prefSet.has(String(task.targetId))) return true;
    // For multi-mega buckets with no remaining unignored targets, ignore the bucket as well
    if (
      Array.isArray(task.meta?.wildMegaKeys) &&
      task.meta.wildMegaKeys.length > 0 &&
      (!Array.isArray(task.meta?.missingDexIds) || task.meta.missingDexIds.length === 0) &&
      task.meta.wildMegaKeys.every(mk => prefSet.has(String(mk)))
    ) {
      return true;
    }
    return false;
  }

  // =========================================================================
  // 4. buildPriorityPlan(save, ctx, liveWorld) — Unified P0–P4 Scorer [0..1000]
  // =========================================================================
  function buildPriorityPlan(rawSave, ctx, liveWorld) {
    const save = normSave(rawSave);
    const nctx = normalizeContext(save, ctx, liveWorld);
    const megas = evaluateMegasWithCtx(save, nctx);
    const dex = evaluateDexWithCtx(save, nctx);
    const protectedInfo = getProtectedDetails(save);
    const unlockedChapter = resolveUnlockedChapter(save, nctx.isChampion);
    const roamCaughtSet = new Set(
      (Array.isArray(save.roam?.caught) ? save.roam.caught : []).map(Number).filter(Number.isInteger)
    );

    const tasks = [];

    const urgencyOf = (remainingMin, horizonMin) => {
      const h = horizonMin || 60;
      if (remainingMin == null || !Number.isFinite(remainingMin)) return 0.5;
      return clamp(1 - remainingMin / h, 0, 1);
    };

    // ----- P0 (950–1000): Pickups > Active Weather Mega Raid > Tuesday Legend Raid -----
    for (const m of megas.items) {
      if (m.pendingPickup) {
        tasks.push({
          id: `p0:pickup:${m.key}`,
          tier: "P0",
          score: 1000,
          kind: "mega_wait_pickup",
          title: `立即拾取 ${m.stoneName}（${m.pendingPickupVariant === "shiny" ? "闪光" : "普通"}）`,
          targetKey: m.key,
          targetId: m.megaId,
          route: m.route,
          routeZh: m.routeZh,
          chapter: m.chapter,
          advisoryOnly: false,
          autoAllowed: true,
          meta: { variant: m.pendingPickupVariant }
        });
      }

      if ((m.category === "raid" || m.category === "story_raid") && m.windowOpenNow && m.status !== "done" && m.status !== "locked") {
        // For lucarionite story_raid, P0 only applies when the timed shiny raid itself is active
        if (m.category === "story_raid" && !m.extra.raidActive) continue;
        const urg = urgencyOf(m.windowRemainingMin, 60);
        const score = clamp(Math.round(960 + 20 * urg + 15 * m.pityRatio), 960, 995);
        tasks.push({
          id: `p0:raid:${m.key}`,
          tier: "P0",
          score,
          kind: "chapter_mega_raid",
          title: `章节天气 Mega 团本：${m.name}（${m.stoneName}）`,
          targetKey: m.key,
          targetId: m.megaId,
          route: m.route,
          routeZh: m.routeZh,
          chapter: m.chapter,
          remainingMin: m.windowRemainingMin,
          advisoryOnly: false,
          autoAllowed: true,
          meta: {
            pityCurrent: m.pityCurrent,
            pityMax: m.pityMax,
            currentRate: m.currentRate,
            rollsNeeded: m.rollsNeeded,
            nextDropShiny: m.nextDropShiny,
            normalRollsNeeded: m.prng?.normalRollsNeeded ?? null,
            shinyRollsNeeded: m.prng?.shinyRollsNeeded ?? null,
            prng: m.prng,
            remainingToPityCap: m.remainingToPityCap,
            pityPrediction: m.pityPrediction,
            targetingShiny: Boolean(m.extra.targetingShiny || m.extra.shinyOnlyRaid)
          }
        });
      }

      if (m.category === "legend_raid" && m.windowOpenNow && m.status !== "done" && m.status !== "locked") {
        tasks.push({
          id: `p0:legend_raid:${m.megaId}`,
          tier: "P0",
          score: 955,
          kind: "tuesday_legend_raid",
          title: `周二传说 Mega 团本：${m.name}（仅建议/配队，不自动点击）`,
          targetKey: null,
          targetId: m.megaId,
          route: m.route,
          routeZh: m.routeZh,
          chapter: null,
          remainingMin: m.windowRemainingMin,
          advisoryOnly: true,
          autoAllowed: false,
          meta: {
            baseId: m.baseId,
            normalOwned: m.normalOwned,
            shinyOwned: m.shinyOwned,
            eliteBest: m.extra.eliteBest,
            chromaUnlocked: m.extra.chromaUnlocked
          }
        });
      }
    }

    // ----- P1 (800–949): Ready Golden Spot > Active Timed Wild Mega > Scarce Timed Dex -----
    const spotsOnCooldown = [];
    for (const m of megas.items) {
      if (m.category === "spot" && m.status !== "done" && m.status !== "locked" && !m.pendingPickup) {
        if (m.cooldownLeft > 0) {
          spotsOnCooldown.push({ key: m.key, name: m.stoneName, cooldownLeft: m.cooldownLeft });
        } else if (m.windowOpenNow && m.partyMissing.length === 0 && !m.priorSpotBlocker) {
          const urg = m.when ? urgencyOf(m.windowRemainingMin, 60) : 0.25;
          const pityBoost = m.pityCurrent >= Overlay.PITY_CONSTANTS.SPOT_FROM
            ? (25 + 15 * m.pityRatio)
            : (10 * m.pityRatio);
          const score = clamp(Math.round(880 + pityBoost + 20 * urg), 880, 940);
          tasks.push({
            id: `p1:spot:${m.key}`,
            tier: "P1",
            score,
            kind: "golden_spot",
            title: `金色据点就绪：${m.stoneName}（${m.routeZh}）`,
            targetKey: m.key,
            targetId: m.megaId,
            route: m.route,
            routeZh: m.routeZh,
            chapter: m.chapter,
            remainingMin: m.windowRemainingMin,
            advisoryOnly: false,
            autoAllowed: true,
            meta: {
              partyRequired: m.partyRequired,
              partyUids: m.partyUids,
              pityCurrent: m.pityCurrent,
              pityMax: m.pityMax,
              currentRate: m.currentRate,
              rollsNeeded: m.rollsNeeded,
              nextDropShiny: m.nextDropShiny,
              normalRollsNeeded: m.prng?.normalRollsNeeded ?? null,
              shinyRollsNeeded: m.prng?.shinyRollsNeeded ?? null,
              prng: m.prng,
              remainingToPityCap: m.remainingToPityCap,
              pityPrediction: m.pityPrediction
            }
          });
        }
      }

      if (m.category === "wild" && m.when && m.when !== "base" && m.windowOpenNow && m.status !== "done" && m.status !== "locked") {
        const farmChs = resolveWildMegaChapters(m, unlockedChapter);
        const chVal = farmChs.length > 0 ? farmChs : m.chapter;
        const urg = urgencyOf(m.windowRemainingMin, m.when === "day" || m.when === "night" ? 360 : 60);
        const paceNorm = clamp((m.baseRate || 0.01) / 0.03, 0.2, 1);
        const score = clamp(Math.round(815 + 32 * paceNorm + 20 * m.pityRatio + 12 * urg), 815, 879);
        tasks.push({
          id: `p1:wild_mega:${m.key}`,
          tier: "P1",
          score,
          kind: "timed_wild_mega",
          key: m.key,
          stoneName: m.stoneName,
          title: `限时野外超级石：${m.stoneName}（${m.when} · ${m.routeZh}）`,
          targetKey: m.key,
          targetId: m.megaId,
          route: m.route,
          routeZh: m.routeZh,
          chapter: chVal,
          remainingMin: m.windowRemainingMin,
          advisoryOnly: false,
          autoAllowed: farmChs.length > 0,
          meta: {
            when: m.when,
            key: m.key,
            stoneName: m.stoneName,
            routeZh: m.routeZh,
            wildMegaKeys: [m.key],
            pityCurrent: m.pityCurrent,
            pityMax: m.pityMax,
            pityRatio: m.pityRatio,
            currentRate: m.currentRate,
            rollsNeeded: m.rollsNeeded,
            nextDropShiny: m.nextDropShiny,
            normalRollsNeeded: m.prng?.normalRollsNeeded ?? null,
            shinyRollsNeeded: m.prng?.shinyRollsNeeded ?? null,
            prng: m.prng,
            remainingToPityCap: m.remainingToPityCap,
            pityPrediction: m.pityPrediction
          }
        });
      }
    }

    // Active Unlocked Roaming Legendaries (solo local wild encounter in an unlocked chapter -> P1 auto-chaseable!)
    const activeRoamerIds = new Set();
    const emitActiveRoamerTask = (id, name, region, when, regionNearDone, at) => {
      const ch = at && at.ch != null && Number.isInteger(Number(at.ch)) ? Math.floor(Number(at.ch)) : null;
      const until = at && at.until != null && Number.isFinite(Number(at.until)) ? Number(at.until) : null;
      if (ch == null || ch < 0 || unlockedChapter < 0 || ch > unlockedChapter) return false;
      if (until != null && until <= nctx.now) return false;
      const remMin = until != null ? Math.max(1, Math.ceil((until - nctx.now) / 60000)) : 15;
      const urg = urgencyOf(remMin, 15);
      const nearBoost = regionNearDone ? 10 : 0;
      const score = clamp(Math.round(885 + 25 * urg + nearBoost), 885, 920);
      const prof = Overlay.CHAPTER_WEATHER_PROFILES?.[ch];
      const chLabel = prof ? `Ch.${ch + 1} · ${prof.name}` : `第 ${ch + 1} 章`;
      activeRoamerIds.add(id);
      tasks.push({
        id: `p1:roamer:${id}`,
        tier: "P1",
        score,
        kind: "roamer_hunt",
        title: `游走传说追击：#${id} ${name}（${chLabel} · 剩 ${remMin} 分）`,
        targetKey: null,
        targetId: id,
        route: `roamer:ch:${ch}`,
        routeZh: chLabel,
        chapter: ch,
        remainingMin: remMin,
        advisoryOnly: false,
        autoAllowed: true,
        meta: {
          id,
          name,
          region,
          when: when || null,
          until,
          remainingMin: remMin,
          activeAt: at
        }
      });
      return true;
    };

    for (const r of dex.missing.roamer) {
      if (roamCaughtSet.has(r.id) || !r.badgeOwned) continue;
      const at = r.activeAt || save.roam?.at?.[r.id] || null;
      if (at) {
        emitActiveRoamerTask(r.id, r.name, r.region, r.when, r.regionNearDone, at);
      }
    }
    for (const [idStr, at] of Object.entries(save.roam?.at || {})) {
      const id = Number(idStr);
      if (!Number.isInteger(id) || id < 1 || id > 721) continue;
      if (Overlay.ROAMER_BY_ID[id] || activeRoamerIds.has(id)) continue;
      if (dex.dexOwnedSet.has(id) || roamCaughtSet.has(id)) continue;
      const reg = Overlay.regionOfSpecies(id);
      const badgeOwned = nctx.isChampion || (reg ? nctx.badgeSet.has(reg.badge) : false);
      if (!badgeOwned) continue;
      emitActiveRoamerTask(
        id,
        Overlay.speciesName(id),
        reg?.key || null,
        null,
        Boolean(reg && dex.regions[reg.key]?.nearDone),
        at
      );
    }

    // Scarce timed/weather missing Dex (group top scarce timed targets into P1 800..849)
    const coveredByTimed = new Set();
    const scarceWildNow = dex.missing.wildNow.filter(x => x.limited);
    for (const sp of scarceWildNow) {
      const isSeason = sp.when === "spring" || sp.when === "summer" || sp.when === "autumn" || sp.when === "winter";
      const isWeather = sp.when !== "day" && sp.when !== "night" && !isSeason;
      const scarcityPoints = isWeather ? 20 : isSeason ? 16 : 10;
      const nearBoost = sp.regionNearDone ? 18 : 0;
      const tierBoost = (sp.tier || 0) * 4;
      const rareCapBoost = (sp.captureRate != null && sp.captureRate <= 45) ? 2 : 0;
      const score = clamp(800 + scarcityPoints + nearBoost + tierBoost + rareCapBoost, 800, 849);
      const ch = resolveChapterForRouteZh(sp.route?.routeKey);
      const autoOk = ch != null && unlockedChapter >= 0 && ch <= unlockedChapter;
      if (autoOk) coveredByTimed.add(sp.id);
      tasks.push({
        id: `p1:timed_dex:${sp.id}`,
        tier: "P1",
        score,
        kind: "timed_missing_dex",
        title: `限时图鉴补缺：#${sp.id} ${sp.name}（${sp.when} · ${sp.route?.routeKey || ""}）`,
        targetKey: null,
        targetId: sp.id,
        route: sp.route?.routeKey || null,
        routeZh: sp.route?.routeKey || null,
        chapter: ch,
        advisoryOnly: false,
        autoAllowed: autoOk,
        meta: {
          when: sp.when,
          region: sp.region,
          regionNearDone: sp.regionNearDone,
          tier: sp.tier,
          captureRate: sp.captureRate
        }
      });
    }

    // ----- P2 (600–799): Base Wild Mega Stones + Multi-Target Co-Farm Routes + Rare Wild Dex Fallback -----
    // Dedicated P2 tasks for EVERY uncompleted, unlocked base-weather wild Mega stone (when == null || when === 'base')
    for (const m of megas.items) {
      if (m.category !== "wild" || (m.when && m.when !== "base")) continue;
      if (!m.windowOpenNow || m.status === "done" || m.status === "locked") continue;
      const farmChs = resolveWildMegaChapters(m, unlockedChapter);
      if (farmChs.length === 0) continue;
      const rateNorm = clamp((m.currentRate || m.baseRate || 0.01) / 0.1, 0, 1);
      const baseRateNorm = clamp((m.baseRate || 0.01) / 0.03, 0.2, 1);
      const score = clamp(Math.round(640 + 55 * m.pityRatio + 30 * rateNorm + 14 * baseRateNorm), 640, 739);
      tasks.push({
        id: `p2:wild_mega_base:${m.key}`,
        tier: "P2",
        score,
        kind: "wild_mega_base",
        key: m.key,
        stoneName: m.stoneName,
        title: `常驻野外超级石：${m.stoneName}（${m.name} · ${m.routeZh}）`,
        targetKey: m.key,
        targetId: m.megaId,
        route: m.route,
        routeZh: m.routeZh,
        chapter: farmChs.length === 1 ? farmChs[0] : farmChs,
        advisoryOnly: false,
        autoAllowed: true,
        meta: {
          when: "base",
          key: m.key,
          stoneName: m.stoneName,
          routeZh: m.routeZh,
          wildMegaKeys: [m.key],
          pityCurrent: m.pityCurrent,
          pityMax: m.pityMax,
          pityRatio: m.pityRatio,
          currentRate: m.currentRate,
          rollsNeeded: m.rollsNeeded,
          nextDropShiny: m.nextDropShiny,
          normalRollsNeeded: m.prng?.normalRollsNeeded ?? null,
          shinyRollsNeeded: m.prng?.shinyRollsNeeded ?? null,
          prng: m.prng,
          remainingToPityCap: m.remainingToPityCap,
          pityPrediction: m.pityPrediction,
          normalOwned: m.normalOwned,
          shinyOwned: m.shinyOwned
        }
      });
    }

    const routeBuckets = new Map();
    const ensureBucket = (routeKey, info) => {
      if (!routeBuckets.has(routeKey)) {
        routeBuckets.set(routeKey, {
          routeKey,
          chapter: info.chapter ?? resolveChapterForRouteZh(routeKey),
          regionKey: info.regionKey || null,
          missingDex: [],
          rareDexIds: [],
          wildMegas: [],
          routeCost: info.routeCost || 1,
          dexValue: 0,
          megaValue: 0
        });
      }
      const b = routeBuckets.get(routeKey);
      if (b.chapter == null && info.chapter != null) b.chapter = info.chapter;
      return b;
    };

    // Inject liveWorld.routePools if provided (exact per-chapter spawn probabilities)
    if (Array.isArray(nctx.routePools) && nctx.routePools.length) {
      for (const pool of nctx.routePools) {
        const key = pool.routeKey || `ch:${pool.chapter}`;
        const bucket = ensureBucket(key, {
          chapter: pool.chapter,
          regionKey: pool.regionKey,
          routeCost: pool.routeCost || 1
        });
        for (const entry of (pool.spawns || [])) {
          const spId = Number(entry.id);
          if (!dex.dexOwnedSet.has(spId) && spId >= 1 && spId <= 721) {
            const reg = Overlay.regionOfSpecies(spId);
            const nearBoost = (reg && dex.regions[reg.key]?.nearDone) ? 1.6 : 1.0;
            const pSpawn = clamp(Number(entry.pct) || 0.1, 0.01, 1);
            const cap = Overlay.SPECIES_CAPTURE[spId] || 45;
            const tier = Overlay.SPECIES_TIERS[spId] ?? 0;
            const pCatch = Math.min(0.9, (cap * 0.6 / 255) * 1.5);
            bucket.missingDex.push({ id: spId, name: Overlay.speciesName(spId), regionNearDone: nearBoost > 1, tier, captureRate: cap });
            if ((tier >= 2 || cap <= 45) && !bucket.rareDexIds.includes(spId)) bucket.rareDexIds.push(spId);
            bucket.dexValue += nearBoost * pSpawn * pCatch * 4;
          }
        }
      }
    } else {
      // Derive co-farm buckets from static SPECIES_ROUTES for all wildNow missing Dex
      for (const sp of dex.missing.wildNow) {
        if (!sp.route) continue;
        const bucket = ensureBucket(sp.route.routeKey, {
          regionKey: sp.route.regionKey,
          chapter: resolveChapterForRouteZh(sp.route.routeKey)
        });
        const nearBoost = sp.regionNearDone ? 1.6 : 1.0;
        const pSpawn = sp.tier === 2 ? 0.08 : sp.tier === 1 ? 0.16 : 0.28;
        const pCatch = Math.min(0.9, ((sp.captureRate || 45) * 0.6 / 255) * 1.5);
        bucket.missingDex.push({ id: sp.id, name: sp.name, regionNearDone: sp.regionNearDone, tier: sp.tier, captureRate: sp.captureRate });
        if ((sp.tier >= 2 || (sp.captureRate != null && sp.captureRate <= 45)) && !bucket.rareDexIds.includes(sp.id)) {
          bucket.rareDexIds.push(sp.id);
        }
        bucket.dexValue += nearBoost * pSpawn * pCatch * 4;
      }
    }

    // Add open missing wild Mega stones into matching route buckets (merging with Dex co-farm routes!)
    const FRENCH_ROUTE_TO_ZH = {
      "kanto:Forêt de Jade": "关都 · 常青森林",
      "kanto:Route 3": "关都 · 3号道路",
      "kanto:Route 9": "关都 · 9号道路",
      "kanto:Route 1": "关都 · 1号道路",
      "kanto:Pont Pépite": "关都 · 金球大桥",
      "hoenn:Route 101": "丰缘 · 101号道路",
      "hoenn:Route 119": "丰缘 · 119号道路",
      "hoenn:Routes 102-103": "丰缘 · 102-103号道路",
      "hoenn:Route 104": "丰缘 · 104号道路",
      "hoenn:Grotte Granite": "丰缘 · 石之洞窟",
      "sinnoh:Square Paisible": "关都 · 互动广场",
      "sinnoh:Pré de Floraville": "神奥 · 花苑花田",
      "johto:Parc Naturel": "城都 · 自然公园",
      "Parc Safari": "关都 · 狩猎地带",
      "johto:Route 33": "城都 · 33号道路",
      "johto:Route 42": "城都 · 42号道路"
    };
    const poolSpawnsByRoute = new Map();
    if (Array.isArray(nctx.routePools)) {
      for (const pool of nctx.routePools) {
        const key = pool.routeKey || `ch:${pool.chapter}`;
        poolSpawnsByRoute.set(key, new Set((pool.spawns || []).map(e => Number(e.id))));
      }
    }

    for (const m of megas.items) {
      if (m.category !== "wild" || !m.windowOpenNow || m.status === "done" || m.status === "locked") continue;
      const def = Overlay.MEGAS_BY_KEY[m.key];
      const fam = def?.family || [m.baseId];
      const chList = resolveWildMegaChapters(m, null);
      const candidateKeys = [];

      // 1) Match liveWorld.routePools where chapter or family overlaps
      if (poolSpawnsByRoute.size > 0) {
        for (const [rKey, spawnSet] of poolSpawnsByRoute.entries()) {
          const b = routeBuckets.get(rKey);
          const chMatch = b && b.chapter != null && chList.includes(b.chapter);
          const famMatch = fam.some(id => spawnSet.has(id));
          if (chMatch || (famMatch && (!m.route || m.route.length === 0))) {
            candidateKeys.push(rKey);
          }
        }
      }

      // 2) Fallback to static French->Zh route mapping (or family habitat for any-route wild Megas)
      if (candidateKeys.length === 0) {
        if (Array.isArray(m.route) && m.route.length > 0) {
          const firstZh = FRENCH_ROUTE_TO_ZH[m.route[0]];
          candidateKeys.push(firstZh || m.routeZh || m.route[0]);
        } else {
          // Any-habitat wild Mega (houndoominite / tyranitarite / mawilite): attach to family's primary habitat
          const famRoute = fam.map(id => Overlay.SPECIES_ROUTES[id]).find(Boolean);
          candidateKeys.push(famRoute ? `${famRoute[0]} · ${famRoute[1]}` : (m.routeZh || "任意栖息地"));
        }
      }

      const primaryCh = chList[0] ?? null;
      for (const rKey of candidateKeys) {
        const bucket = ensureBucket(rKey, { chapter: primaryCh });
        if (!bucket.wildMegas.some(x => x.key === m.key)) {
          bucket.wildMegas.push({ key: m.key, name: m.stoneName, currentRate: m.currentRate, pityRatio: m.pityRatio });
          bucket.megaValue += (1 + 0.5 * m.pityRatio) * ((m.currentRate || 0.01) * 30);
        }
      }
    }

    const coolChapterSet = new Set(
      Array.isArray(nctx.coolRoutes)
        ? nctx.coolRoutes.map(r => (typeof r === "object" ? r.ch : Number(r))).filter(Number.isInteger)
        : []
    );

    const hasSpotCooldown = spotsOnCooldown.length > 0;
    const cofarmTasks = [];
    for (const bucket of routeBuckets.values()) {
      const targetCount = bucket.missingDex.length + bucket.wildMegas.length;
      if (targetCount === 0) continue;
      // Skip redundant 0-Dex + 1-Mega cofarm_route rows (already covered by dedicated wild_mega_base / timed_wild_mega tasks)
      if (bucket.missingDex.length === 0 && bucket.wildMegas.length <= 1) continue;
      const rawValue = (bucket.dexValue + bucket.megaValue) / Math.max(0.25, bucket.routeCost);
      const multiBonus = targetCount >= 2 ? Math.min(45, (targetCount - 1) * 18) : 0;
      const rareBonus = Math.min(25, bucket.rareDexIds.length * 8);
      const nearRegionBonus = bucket.missingDex.some(x => x.regionNearDone) ? 20 : 0;
      const coolIntersect = hasSpotCooldown && (
        coolChapterSet.size === 0 || (bucket.chapter != null && coolChapterSet.has(bucket.chapter))
      );
      const coolBonus = coolIntersect ? 30 : 0;
      const score = clamp(Math.round(600 + Math.min(115, rawValue * 45) + multiBonus + rareBonus + nearRegionBonus + coolBonus), 600, 799);
      const chAutoOk = bucket.chapter != null && unlockedChapter >= 0 && bucket.chapter <= unlockedChapter;

      const cofarmTask = {
        id: `p2:cofarm:${bucket.routeKey}`,
        tier: "P2",
        score,
        kind: "cofarm_route",
        title: `多目标合刷路线：${bucket.routeKey}（${bucket.missingDex.length} 图鉴 + ${bucket.wildMegas.length} 超级石${coolIntersect ? " · 顺便清定点冷却" : ""}）`,
        targetKey: bucket.wildMegas[0]?.key || null,
        targetId: bucket.missingDex[0]?.id || null,
        route: bucket.routeKey,
        routeZh: bucket.routeKey,
        chapter: bucket.chapter,
        advisoryOnly: false,
        autoAllowed: chAutoOk,
        meta: {
          missingDexIds: bucket.missingDex.map(x => x.id),
          rareDexIds: bucket.rareDexIds.slice(),
          wildMegaKeys: bucket.wildMegas.map(x => x.key),
          rawValue: Number(rawValue.toFixed(4)),
          cooldownSynergy: coolIntersect
            ? { active: true, spots: spotsOnCooldown, minCooldownLeft: Math.min(...spotsOnCooldown.map(s => s.cooldownLeft)) }
            : null,
          berryRec: dex.berryRec
        }
      };
      cofarmTasks.push(cofarmTask);
      tasks.push(cofarmTask);
    }

    // Single-species rare_missing_dex fallback (P2) when a rare/low-rate missing wild species isn't covered by top multi-target co-farm routes
    const topMultiCofarmCovered = new Set();
    const topMultiCofarms = cofarmTasks
      .filter(t => t.autoAllowed && ((t.meta.missingDexIds.length + t.meta.wildMegaKeys.length) >= 2))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    for (const ct of topMultiCofarms) {
      for (const spId of ct.meta.missingDexIds) topMultiCofarmCovered.add(spId);
    }

    const rareFallbackCandidates = [];
    for (const sp of dex.missing.wildNow) {
      if (!sp.route) continue;
      if (coveredByTimed.has(sp.id) || topMultiCofarmCovered.has(sp.id)) continue;
      const isRare = (sp.tier || 0) >= 2 || (sp.captureRate != null && sp.captureRate <= 45);
      if (!isRare) continue;
      const ch = resolveChapterForRouteZh(sp.route.routeKey);
      if (ch == null || unlockedChapter < 0 || ch > unlockedChapter) continue;
      rareFallbackCandidates.push({ sp, ch });
    }
    rareFallbackCandidates.sort((a, b) =>
      Number(b.sp.regionNearDone) - Number(a.sp.regionNearDone) ||
      (b.sp.tier || 0) - (a.sp.tier || 0) ||
      (a.sp.captureRate ?? 255) - (b.sp.captureRate ?? 255) ||
      a.sp.id - b.sp.id
    );
    for (const { sp, ch } of rareFallbackCandidates.slice(0, 12)) {
      const tierPts = (sp.tier || 0) >= 2 ? 24 : 12;
      const capPts = (sp.captureRate != null && sp.captureRate <= 45) ? 14 : 4;
      const nearPts = sp.regionNearDone ? 22 : 0;
      const score = clamp(615 + tierPts + capPts + nearPts, 615, 679);
      tasks.push({
        id: `p2:rare_dex:${sp.id}`,
        tier: "P2",
        score,
        kind: "rare_missing_dex",
        title: `稀有野生图鉴补缺：#${sp.id} ${sp.name}（${sp.route.routeKey}）`,
        targetKey: null,
        targetId: sp.id,
        route: sp.route.routeKey,
        routeZh: sp.route.routeKey,
        chapter: ch,
        advisoryOnly: false,
        autoAllowed: true,
        meta: {
          when: sp.when,
          region: sp.region,
          regionNearDone: sp.regionNearDone,
          tier: sp.tier,
          captureRate: sp.captureRate,
          needsBaseId: sp.needsBaseId ?? null
        }
      });
    }

    // ----- P3 (400–599): Instant-Ready Evos + Batch XP-Needed Evos for Auto-up -----
    if (dex.missing.readyEvo.length > 0) {
      const anyNearDone = dex.missing.readyEvo.some(e => e.regionNearDone);
      const score = clamp(520 + Math.min(79, dex.missing.readyEvo.length * 12 + (anyNearDone ? 20 : 0)), 520, 599);
      tasks.push({
        id: "p3:ready_evo_batch",
        tier: "P3",
        score,
        kind: "ready_evo_batch",
        title: `立即可进化图鉴：${dex.missing.readyEvo.length} 只（条件/道具已就绪）`,
        targetKey: null,
        targetId: dex.missing.readyEvo[0].targetId,
        route: null,
        routeZh: "背包 / 宝可梦详情页",
        chapter: null,
        advisoryOnly: true,
        autoAllowed: false,
        meta: {
          count: dex.missing.readyEvo.length,
          entries: dex.missing.readyEvo
        }
      });
    }

    if (dex.missing.needXpEvo.length > 0) {
      const anyNearDone = dex.missing.needXpEvo.some(e => e.regionNearDone);
      const fastestLevels = dex.missing.needXpEvo[0].levelsNeeded;
      const quickBonus = fastestLevels <= 5 ? 25 : fastestLevels <= 15 ? 12 : 0;
      const score = clamp(400 + Math.min(119, dex.missing.needXpEvo.length * 10 + (anyNearDone ? 25 : 0) + quickBonus), 400, 519);
      const autoUpQueue = dex.missing.needXpEvo.map(e => ({
        uid: e.uid,
        id: e.id,
        targetId: e.targetId,
        curLv: e.curLv,
        goalLv: e.goalLv
      }));
      tasks.push({
        id: "p3:need_xp_evo_batch",
        tier: "P3",
        score,
        kind: "need_xp_evo_batch",
        title: `批量待练级进化（可一键推送 Auto-up）：${dex.missing.needXpEvo.length} 只`,
        targetKey: null,
        targetId: dex.missing.needXpEvo[0].targetId,
        route: null,
        routeZh: "Auto-up 练级队列",
        chapter: null,
        advisoryOnly: false,
        autoAllowed: false,
        meta: {
          count: dex.missing.needXpEvo.length,
          autoUpQueue,
          entries: dex.missing.needXpEvo
        }
      });
    }

    // ----- P4 (100–399): Passive Nursery, Supreme Geode, Quests, Rank5/Tower/Casino, Fossils/Roamers/Legendaries -----
    const missingGeodeStones = megas.items.filter(m => m.category === "geode" && m.status !== "done" && m.status !== "locked");
    if (missingGeodeStones.length > 0) {
      const sample = missingGeodeStones[0];
      const stockBonus = (sample.extra.geodeStock || 0) > 0 ? 45 : 0;
      const score = clamp(Math.round(300 + stockBonus + 54 * sample.pityRatio), 300, 399);
      tasks.push({
        id: "p4:supreme_geode",
        tier: "P4",
        score,
        kind: "supreme_geode",
        title: `地下至尊晶洞：剩余 ${missingGeodeStones.length} 颗超级石（保底 ${sample.pityCurrent}/${sample.pityMax}，当前 ${(sample.currentRate * 100).toFixed(1)}%）`,
        targetKey: sample.key,
        targetId: sample.megaId,
        route: "underground:supreme-geode",
        routeZh: "地下探险 · 至尊晶洞",
        chapter: null,
        advisoryOnly: true,
        autoAllowed: false,
        meta: {
          stones: missingGeodeStones.map(s => ({ key: s.key, name: s.stoneName, status: s.status })),
          pityCurrent: sample.pityCurrent,
          pityFrom: sample.pityFrom,
          pityMax: sample.pityMax,
          currentRate: sample.currentRate,
          geodeStock: sample.extra.geodeStock || 0
        }
      });
    }

    const missingNurseryMegas = megas.items.filter(m => m.category === "nursery" && m.status !== "done" && m.status !== "locked");
    if (missingNurseryMegas.length > 0 || dex.missing.nursery.length > 0) {
      const score = clamp(
        250 + (missingNurseryMegas.length > 0 ? 40 : 0) + Math.min(59, dex.missing.nursery.length * 6),
        250,
        349
      );
      tasks.push({
        id: "p4:nursery",
        tier: "P4",
        score,
        kind: "passive_nursery",
        title: `培育屋挂机：${missingNurseryMegas.length} 颗超级石 + ${dex.missing.nursery.length} 只幼年/霏欧纳`,
        targetKey: missingNurseryMegas[0]?.key || null,
        targetId: dex.missing.nursery[0]?.id || null,
        route: "nursery",
        routeZh: "培育屋",
        chapter: null,
        advisoryOnly: true,
        autoAllowed: false,
        meta: {
          megas: missingNurseryMegas.map(m => ({ key: m.key, name: m.stoneName, pityCurrent: m.pityCurrent, pityMax: m.pityMax })),
          babies: dex.missing.nursery.map(b => b.id)
        }
      });
    }

    for (const [qKey, qp] of Object.entries(dex.questProgress)) {
      if (qp.done) continue;
      const score = clamp(
        Math.round(200 + (qp.readyToTrigger ? 85 : 0) + (qp.progressRatio || 0) * 34),
        200,
        319
      );
      let questSuffix = "";
      if (qKey === "rotom" && qp.baseDone) {
        questSuffix = `（本体已得 · 家电形态 ${qp.appliancesDone}/${qp.appliancesTotal}）`;
      } else if (qp.readyToTrigger) {
        questSuffix = "（条件已满，可立即触发！）";
      } else if (qKey === "zygarde") {
        questSuffix = `（细胞 ${qp.cellsOwned}/${qp.cellsNeed}）`;
      } else if (qKey === "spiritomb") {
        questSuffix = `（幽灵 ${qp.ghostsOwned}/${qp.ghostsNeed} · 灵魂 ${qp.soulsOwned}/${qp.soulsNeed}）`;
      } else if (qKey === "axew") {
        questSuffix = `（牙牙之牙 ${qp.fangsOwned}/${qp.fangsNeed}）`;
      } else if (qKey === "manaphy") {
        questSuffix = `（孵蛋 ${qp.hatchesCount}/${qp.hatchesNeed}）`;
      }
      tasks.push({
        id: `p4:quest:${qKey}`,
        tier: "P4",
        score,
        kind: "quest_chain",
        title: `支线任务：${qp.name}${questSuffix}`,
        targetKey: qKey,
        targetId: qp.id,
        route: Overlay.QUEST_CHAINS[qKey]?.route || null,
        routeZh: Overlay.QUEST_CHAINS[qKey]?.routeZh || null,
        chapter: Overlay.QUEST_CHAINS[qKey]?.chapter ?? null,
        advisoryOnly: true,
        autoAllowed: false,
        meta: qp
      });
    }

    for (const m of megas.items) {
      if ((m.category === "rank5" || m.category === "tower" || m.category === "casino") && m.status !== "done" && m.status !== "locked") {
        const score = clamp(Math.round(160 + m.pityRatio * 89), 160, 249);
        const variantHint = m.normalOwned && !m.shinyOwned
          ? "已得普通 · 缺异色"
          : (!m.normalOwned && m.shinyOwned ? "已得异色 · 缺普通" : "缺普通+异色");
        tasks.push({
          id: `p4:${m.category}:${m.key}`,
          tier: "P4",
          score,
          kind: `mega_${m.category}`,
          title: `${m.stoneName}（${variantHint} · ${m.pityCurrent}/${m.pityMax}）`,
          targetKey: m.key,
          targetId: m.megaId,
          route: m.route,
          routeZh: m.routeZh,
          chapter: null,
          advisoryOnly: true,
          autoAllowed: false,
          meta: {
            pityCurrent: m.pityCurrent,
            pityMax: m.pityMax,
            normalOwned: Boolean(m.normalOwned),
            shinyOwned: Boolean(m.shinyOwned),
            variantHint,
            extra: m.extra
          }
        });
      }
    }

    if (dex.missing.fossil.length > 0) {
      tasks.push({
        id: "p4:fossils",
        tier: "P4",
        score: clamp(140 + Math.min(50, dex.missing.fossil.length * 5), 100, 199),
        kind: "fossil_revival",
        title: `化石复活补缺：${dex.missing.fossil.length} 只`,
        targetKey: null,
        targetId: dex.missing.fossil[0].id,
        route: "underground:fossils",
        routeZh: "地下探险 / 化石研究所",
        chapter: null,
        advisoryOnly: true,
        autoAllowed: false,
        meta: { ids: dex.missing.fossil.map(x => x.id) }
      });
    }

    const inactiveRoamers = dex.missing.roamer.filter(r => !activeRoamerIds.has(r.id) && !roamCaughtSet.has(r.id));
    if (inactiveRoamers.length > 0) {
      const unlockedRoamers = inactiveRoamers.filter(r => r.badgeOwned);
      tasks.push({
        id: "p4:roamers",
        tier: "P4",
        score: clamp(130 + (unlockedRoamers.length > 0 ? 40 : 0) + Math.min(29, inactiveRoamers.length * 3), 100, 199),
        kind: "roamer_hunt",
        title: `游走神兽：缺失 ${inactiveRoamers.length} 只（已解锁 ${unlockedRoamers.length} 只，等待定位）`,
        targetKey: null,
        targetId: (unlockedRoamers[0] || inactiveRoamers[0]).id,
        route: "roamer",
        routeZh: "地区游走（15 分钟轮换）",
        chapter: null,
        advisoryOnly: true,
        autoAllowed: false,
        meta: { roamers: inactiveRoamers }
      });
    }

    if (dex.missing.casino.length > 0) {
      tasks.push({
        id: "p4:casino_dex",
        tier: "P4",
        score: clamp(120 + Math.min(50, dex.missing.casino.length * 15), 100, 199),
        kind: "casino_dex",
        title: `游戏城专属图鉴兑换：${dex.missing.casino.map(c => c.name).join(" / ")}`,
        targetKey: null,
        targetId: dex.missing.casino[0].id,
        route: "casino",
        routeZh: "游戏城奖品柜台",
        chapter: null,
        advisoryOnly: true,
        autoAllowed: false,
        meta: { entries: dex.missing.casino }
      });
    }

    if (dex.missing.legendary.length > 0) {
      tasks.push({
        id: "p4:legendaries",
        tier: "P4",
        score: clamp(100 + Math.min(60, dex.missing.legendary.length * 2), 100, 199),
        kind: "legendary_zones",
        title: `定点传说 / 幻兽：缺失 ${dex.missing.legendary.length} 只`,
        targetKey: null,
        targetId: dex.missing.legendary[0].id,
        route: "legend-zone",
        routeZh: "神兽区域 / 特殊活动",
        chapter: null,
        advisoryOnly: true,
        autoAllowed: false,
        meta: { ids: dex.missing.legendary.map(x => x.id) }
      });
    }

    // Apply optional per-target user preferences (pinnedTargets in exact user order / ignoredTargets)
    const pinnedIndexMap = new Map();
    nctx.prefs.pinnedTargets.forEach((k, idx) => {
      if (!pinnedIndexMap.has(k)) pinnedIndexMap.set(k, idx);
    });
    const ignoredSet = new Set(nctx.prefs.ignoredTargets);
    for (const t of tasks) {
      t.baseScore = t.score;
      const isIgnored = matchesIgnoredPref(t, ignoredSet);
      const pinRank = isIgnored ? -1 : pinnedRankOf(t, pinnedIndexMap);
      const isPinned = pinRank >= 0;
      t.pinned = isPinned;
      t.pinRank = pinRank;
      t.ignored = isIgnored;
      if (isIgnored) {
        t.autoAllowed = false;
        t.score = Math.max(0, Math.min(99, Math.round(t.baseScore / 10)));
      } else if (isPinned) {
        if (t.kind === "mega_wait_pickup") {
          t.score = 1000;
        } else {
          t.score = Math.min(999, t.baseScore + 500);
        }
      }
    }

    // Strict deterministic descending sort: P0 pickups highest -> non-ignored -> pinned (strict pinRank order) -> score desc -> baseScore desc -> tier -> id
    tasks.sort((a, b) => {
      const aPickup = (a.kind === "mega_wait_pickup" && !a.ignored) ? 1 : 0;
      const bPickup = (b.kind === "mega_wait_pickup" && !b.ignored) ? 1 : 0;
      if (aPickup !== bPickup) return bPickup - aPickup;
      if (a.ignored !== b.ignored) return a.ignored ? 1 : -1;
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.pinned && b.pinned && a.pinRank !== b.pinRank) return a.pinRank - b.pinRank;
      if (b.score !== a.score) return b.score - a.score;
      if ((b.baseScore ?? b.score) !== (a.baseScore ?? a.score)) return (b.baseScore ?? b.score) - (a.baseScore ?? a.score);
      return (TIER_ORDER[a.tier] - TIER_ORDER[b.tier]) || String(a.id).localeCompare(String(b.id));
    });

    // 108 Spiritomb quest awareness: surface P1 alert when 16 ghosts + 108 souls are ready at night
    const spQuest = dex.questProgress?.spiritomb;
    if (spQuest && !spQuest.done && spQuest.readyToTrigger && unlockedChapter >= 51) {
      tasks.push({
        id: "p1:quest:spiritomb_108",
        tier: "P1",
        score: 865,
        kind: "quest_chain",
        title: "花岩怪 108 灵魂已齐（夜晚可触发 · 神奥灵魂之塔）",
        targetKey: "spiritomb",
        targetId: 442,
        route: "sinnoh:Tour Sacrée",
        routeZh: "神奥 · 灵魂之塔",
        chapter: 51,
        remainingMin: nctx.paris?.nextPhaseChangeMin ?? null,
        advisoryOnly: true,
        autoAllowed: false,
        meta: spQuest
      });
    }

    const standbyCountdown = typeof Overlay.computeStandbyCountdown === "function"
      ? Overlay.computeStandbyCountdown(save, nctx.worldInfo, nctx.now, {
          maxHours: 24,
          isChampion: nctx.isChampion,
          paris: nctx.paris,
          localTime: nctx.localTime
        })
      : null;

    const questStamp = JSON.stringify([
      spQuest ? [spQuest.done, spQuest.ghostsOwned, spQuest.soulsOwned] : null,
      dex.questProgress?.axew?.fangsOwned ?? 0,
      dex.questProgress?.zygarde?.cellsOwned ?? 0,
      dex.questProgress?.manaphy?.hatchesCount ?? 0,
      dex.questProgress?.rotom?.appliancesDone ?? 0
    ]);

    // Priority Control Center Data Layer: ALL missing Mega Stones (ZERO hidden missing stones!)
    const upcomingInMinByKey = new Map();
    for (const w of (Array.isArray(nctx.worldInfo?.upcomingWindows) ? nctx.worldInfo.upcomingWindows : [])) {
      if (!w || !w.key || w.completed || w.locked) continue;
      const inMin = Number(w.inMin);
      if (!Number.isFinite(inMin) || inMin < 0) continue;
      const prev = upcomingInMinByKey.get(w.key);
      if (prev == null || inMin < prev) upcomingInMinByKey.set(w.key, inMin);
    }
    const formatWaitInMin = (inMin) => {
      if (inMin == null || !Number.isFinite(Number(inMin))) return "";
      const mins = Math.max(1, Math.round(Number(inMin)));
      if (mins < 60) return `${mins}m后`;
      const h = Math.floor(mins / 60);
      const rem = mins % 60;
      return (rem === 0 || h >= 10) ? `${h}h后` : `${h}h${rem}m后`;
    };
    const AVAILABILITY_ORDER = {
      pickup: 0,
      now: 1,
      cooldown: 2,
      wait_weather: 3,
      need_party: 4,
      tuesday_raid: 5,
      geode: 6,
      nursery: 7,
      tower: 8,
      casino: 9,
      rank5: 10,
      locked: 11
    };

    const allMissingMegas = [];
    for (const m of megas.items) {
      if (!m || m.status === "done") continue;
      let availability = "locked";
      let availabilityLabel = "未解锁";
      if (m.pendingPickup) {
        availability = "pickup";
        availabilityLabel = "待拾取";
      } else if (m.status === "locked") {
        availability = "locked";
        availabilityLabel = !nctx.isChampion
          ? "未解锁冠军"
          : (m.isLegendRaid && Array.isArray(m.partyMissing) && m.partyMissing.length > 0 ? "缺携带队员" : "未解锁");
      } else if (m.category === "legend_raid") {
        availability = "tuesday_raid";
        availabilityLabel = m.windowOpenNow ? "周二传说团本 · 开放中" : "周二传说团本";
      } else if (m.category === "geode") {
        availability = "geode";
        const stock = Number(m.extra?.geodeStock) || 0;
        availabilityLabel = stock > 0 ? `地下至尊晶洞 · 存${stock}` : "地下至尊晶洞";
      } else if (m.category === "nursery") {
        availability = "nursery";
        availabilityLabel = (m.pityMax && m.pityMax > 1) ? `培育屋 ${m.pityCurrent}/${m.pityMax}` : "培育屋";
      } else if (m.category === "tower") {
        availability = "tower";
        availabilityLabel = `对战塔 ${m.pityCurrent}/${m.pityMax || 200}`;
      } else if (m.category === "casino") {
        availability = "casino";
        availabilityLabel = `推币机 ${m.pityCurrent}/${m.pityMax || 3300}`;
      } else if (m.category === "rank5") {
        availability = "rank5";
        availabilityLabel = `地下 R5 (${m.pityCurrent}/5)`;
      } else if (m.category === "spot") {
        if (m.cooldownLeft > 0) {
          availability = "cooldown";
          availabilityLabel = `冷却中 · 剩${m.cooldownLeft}战`;
        } else if (Array.isArray(m.partyMissing) && m.partyMissing.length > 0) {
          availability = "need_party";
          availabilityLabel = "缺携带队员";
        } else if (m.priorSpotBlocker) {
          availability = "wait_weather";
          availabilityLabel = "被同图据点占用";
        } else if (m.windowOpenNow) {
          availability = "now";
          availabilityLabel = "可立即刷";
        } else {
          availability = "wait_weather";
          const isPhase = m.when === "day" || m.when === "night";
          const waitIn = upcomingInMinByKey.has(m.key)
            ? upcomingInMinByKey.get(m.key)
            : (isPhase ? nctx.paris?.nextPhaseChangeMin : null);
          const suffix = formatWaitInMin(waitIn);
          availabilityLabel = (isPhase ? "等昼夜" : "等天气") + (suffix ? ` · ${suffix}` : "");
        }
      } else if (m.category === "story_raid") {
        if (!m.normalOwned) {
          availability = "now";
          availabilityLabel = "可立即刷";
        } else if (m.extra?.raidActive) {
          availability = "now";
          availabilityLabel = m.windowRemainingMin != null ? `可立即刷 · 剩${m.windowRemainingMin}m` : "可立即刷";
        } else {
          availability = "wait_weather";
          const suffix = formatWaitInMin(upcomingInMinByKey.get(m.key));
          availabilityLabel = "等团本" + (suffix ? ` · ${suffix}` : "");
        }
      } else if (m.category === "raid") {
        if (m.windowOpenNow) {
          availability = "now";
          availabilityLabel = m.windowRemainingMin != null ? `可立即刷 · 剩${m.windowRemainingMin}m` : "可立即刷";
        } else {
          availability = "wait_weather";
          const suffix = formatWaitInMin(upcomingInMinByKey.get(m.key));
          availabilityLabel = "等天气" + (suffix ? ` · ${suffix}` : "");
        }
      } else if (m.category === "wild") {
        if (m.windowOpenNow) {
          availability = "now";
          availabilityLabel = "可立即刷";
        } else {
          availability = "wait_weather";
          const isPhase = m.when === "day" || m.when === "night";
          const waitIn = upcomingInMinByKey.has(m.key)
            ? upcomingInMinByKey.get(m.key)
            : (isPhase ? nctx.paris?.nextPhaseChangeMin : null);
          const suffix = formatWaitInMin(waitIn);
          availabilityLabel = (isPhase ? "等昼夜" : "等天气") + (suffix ? ` · ${suffix}` : "");
        }
      }

      const idKeys = [];
      if (m.key) idKeys.push(String(m.key));
      if (m.megaId != null) idKeys.push(String(m.megaId));
      const isIgnored = idKeys.some((k) => ignoredSet.has(k));
      let pinRank = -1;
      if (!isIgnored) {
        let bestPin = Infinity;
        for (const k of idKeys) {
          const idx = pinnedIndexMap.get(k);
          if (idx != null && idx < bestPin) bestPin = idx;
        }
        if (bestPin < Infinity) pinRank = bestPin;
      }
      const isPinned = pinRank >= 0;

      allMissingMegas.push({
        key: m.key,
        megaId: m.megaId,
        name: m.name,
        stoneName: m.stoneName,
        category: m.category,
        routeZh: m.routeZh,
        when: m.when,
        normalOwned: Boolean(m.normalOwned),
        shinyOwned: Boolean(m.shinyOwned),
        status: m.status,
        availability,
        availabilityLabel,
        prng: m.prng,
        pinned: isPinned,
        pinRank,
        ignored: isIgnored
      });
    }

    allMissingMegas.sort((a, b) => {
      if (a.ignored !== b.ignored) return a.ignored ? 1 : -1;
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.pinned && b.pinned && a.pinRank !== b.pinRank) return a.pinRank - b.pinRank;
      const aOrd = AVAILABILITY_ORDER[a.availability] ?? 99;
      const bOrd = AVAILABILITY_ORDER[b.availability] ?? 99;
      if (aOrd !== bOrd) return aOrd - bOrd;
      const aRolls = (a.prng && a.prng.predictable && Number.isFinite(a.prng.nextRollsNeeded)) ? a.prng.nextRollsNeeded : 999999;
      const bRolls = (b.prng && b.prng.predictable && Number.isFinite(b.prng.nextRollsNeeded)) ? b.prng.nextRollsNeeded : 999999;
      if (aRolls !== bRolls) return aRolls - bRolls;
      return String(a.key || a.megaId || "").localeCompare(String(b.key || b.megaId || ""));
    });

    const byTier = { P0: [], P1: [], P2: [], P3: [], P4: [] };
    for (const t of tasks) byTier[t.tier].push(t);

    return {
      meta: Overlay.META,
      coreVersion: Overlay.CORE_VERSION || "1.1.0",
      now: nctx.now,
      paris: nctx.paris,
      localTime: nctx.localTime,
      phase: nctx.phase,
      world: nctx.worldInfo,
      standbyCountdown,
      questStamp,
      prefs: nctx.prefs,
      tasks,
      allMissingMegas,
      byTier,
      topTask: tasks[0] || null,
      megas,
      megaRollStats: megas.megaRollStats,
      dex,
      protectedUids: protectedInfo.uids,
      protectedReasons: protectedInfo.reasons
    };
  }

  return Object.freeze({
    CORE_VERSION: Overlay.CORE_VERSION || "1.1.0",
    Overlay,
    collectAllMons,
    evaluateMegas,
    evaluateDex,
    buildPriorityPlan,
    evaluateAll: buildPriorityPlan,
    getProtectedUids,
    getProtectedDetails,
    resolveChapterForRouteZh
  });
});
