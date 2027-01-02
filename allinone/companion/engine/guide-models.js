// Local projections. The source and fingerprint are in model-data.js.
(function (root) {
  "use strict";
  const M = root.POKECATCH_MODEL;
  const mega = new Set(M.mega);
  const excluded = new Set([...M.legend, ...M.ONLINE_TRADE.QUEST]);
  const baseOf = id => {
    const n = Number(id);
    return mega.has(n) ? Math.floor((n - 70000) / 10) : n >= 90000 ? 25 : n > 1000 ? Math.floor(n / 100) : n;
  };
  const NO_SHINY_IDS = new Set([90125, 90225]);
  function canBeShiny(id) {
    const n = Number(id);
    if (NO_SHINY_IDS.has(n) || M.specials?.[n]?.noShiny) return false;
    const engine = root.POKECATCH_SIM_ENGINE;
    return typeof engine?.canBeShiny === "function" ? engine.canBeShiny(n) : true;
  }
  function parseLentSb(raw) {
    if (!raw || raw.sb == null || raw.sb === "") return null;
    const v = Number(raw.sb);
    if (!Number.isFinite(v) || v < 0) return null;
    return Math.min(M.SHINY_DEX?.MAX ?? 0.2, v / 100);
  }
  // Restore fmt:2 compressed saves matching live SaveWire.unpack while preserving unknown fields.
  function unpack(raw) {
    if (raw?.fmt !== 2 || !Array.isArray(raw.mz?.m)) return raw;
    const { m, r, w, dx, s, o } = raw.mz;
    const mons = m.map(row => {
      if (!Array.isArray(row)) return row;
      const [uid, id, level, xp, region, whereIdx, dt, extra] = row;
      const mon = { uid, id, level, xp, reg: r?.[region], shiny: false };
      if (whereIdx != null && w?.[whereIdx] != null) mon.where = w[whereIdx];
      if (Number.isSafeInteger(dt) && typeof uid === "string" && /^[0-9a-z]{8}/.test(uid)) {
        mon.caughtAt = parseInt(uid.slice(0, 8), 36) + dt;
      }
      if (extra && typeof extra === "object") return { ...mon, ...extra };
      return mon;
    });
    const dex = { ...(raw.dex || {}) };
    for (const [id, value] of Object.entries(dex)) {
      if (dx === 1 && Array.isArray(value)) {
        const entry = {};
        if (value[0] != null) entry.caught = value[0];
        if (value[1] != null) entry.firstAt = value[1];
        if (value[2] != null && Array.isArray(r)) {
          const mask = value[2];
          const regs = [];
          for (let i = 0; i < r.length; i++) if (mask & (1 << i)) regs.push(r[i]);
          entry.regs = regs;
        }
        if (value[3] != null) entry.shiny = value[3];
        if (value[4] != null) entry.n = value[4];
        dex[id] = entry;
      }
    }
    const seen = { ...(raw.seen || {}) };
    if (Array.isArray(s)) for (const id of s) seen[id] = true;
    for (const id of Object.keys(dex)) seen[id] = true;
    const out = { ...raw, mons, dex, seen };
    if (Array.isArray(o)) out.pcOrder = o.map(i => mons[i]?.uid).filter(Boolean);
    delete out.fmt;
    delete out.mz;
    return out;
  }

  const tierName = ["普通","罕见","稀有","传说","至尊"];
  function budget(id, from, to, gems = {}) {
    const base = baseOf(id);
    // v0.6.40: Arceus (#493 & plate forms 49301..49317) uses Supreme (tier 4) gems, price: null.
    const tier = base === 493 ? 4 : (id >= 90000 ? 3 : (M.tiers[id] ?? M.tiers[base]));
    const engine = root.POKECATCH_SIM_ENGINE;
    const rawTypes = engine.monInfo(id)?.t || M.specials?.[id]?.t || (id === 49317 ? ["fairy"] : engine.monInfo(base)?.t || []);
    const types = [...new Set(rawTypes)];
    const have = types.reduce((n,t)=>n + Math.max(0,Number(gems[t+":"+tier]) || 0),0);
    const need = to > from ? (to*(to+1) - from*(from+1))/2 : 0;
    const missing = Math.max(0,need-have);
    return {tier,types,have,need,missing,price:tier===4 ? null : missing*M.UNDERGROUND.GEM_PRICE[tier]};
  }

  // Underground v0.6.40 gem recycling (GEM_SHARDS: [5,10,20,50]; tier 4 Supreme returns 0)
  // and Coin Pusher / Underground gem usability check matching live Underground.gemUsable.
  // v0.6.40: Arceus (#493*) is now tier 4 (Supreme) and no longer injected into T3 gemPool.
  function gemShards(keyOrTier) {
    const tier = typeof keyOrTier === "string" && keyOrTier.includes(":")
      ? (+keyOrTier.split(":")[1] || 0)
      : Number(keyOrTier);
    if (!Number.isInteger(tier) || tier < 0) return 0;
    const table = M.UNDERGROUND?.GEM_SHARDS || M.GEM_SHARDS || [5, 10, 20, 50];
    return table[tier] || 0;
  }
  let usableBaseGems = null;
  function gemUsable(key, ownedMons = []) {
    if (typeof key !== "string" || !key.includes(":")) return false;
    const engine = root.POKECATCH_SIM_ENGINE;
    const gemKeys = id => {
      const tier = M.tiers[id] ?? M.tiers[baseOf(id)];
      return (engine?.monInfo?.(id)?.t || []).map(type => type + ":" + tier);
    };
    if (!usableBaseGems) {
      usableBaseGems = new Set();
      for (let id = 1; id <= 721; id++) {
        for (const gem of gemKeys(id)) usableBaseGems.add(gem);
      }
    }
    const [tp, rawTier] = key.split(":");
    const tier = +rawTier || 0;
    const fuseTop = M.UNDERGROUND?.GEM_FUSE_TOP ?? 2;
    if (usableBaseGems.has(key) || (tier + 1 <= fuseTop && usableBaseGems.has(tp + ":" + (tier + 1)))) return true;
    return tier === 3 && ownedMons.some(m => baseOf(m?.id) === 493 && gemKeys(m.id).includes(key));
  }

  const CAPTURE_BERRIES = new Set(['razz-berry', 'golden-razz-berry']);
  function capture(id, berry) {
    const n = Number(id), base = baseOf(n);
    if (!M.capture[n] || M.legend.includes(n) || M.legend.includes(base)) return null;
    const rate = Math.min(M.combat.CAPTURE_MAX, M.capture[n]*M.combat.CAPTURE_BONUS/255);
    return rate*(CAPTURE_BERRIES.has(berry) ? (M.berries[berry] || 1) : 1);
  }
  // Normal non-shiny non-WB non-Mega LegendZone capture rate with LEGEND_PITY ({FROM:250, STEP:0.001}).
  function legendCapture(tries = 0, berry) {
    const pity = M.LEGEND_PITY || { FROM: 250, STEP: 0.001 };
    const base = (M.combat.LEGENDARY_CAPTURE_RATE ?? 3) / 255;
    const n = Math.max(0, Math.floor(Number(tries) || 0));
    const bonus = Math.max(0, n - pity.FROM + 1) * pity.STEP;
    const berryMult = CAPTURE_BERRIES.has(berry) ? (M.berries[berry] || 1) : 1;
    const rate = Math.min(M.combat.CAPTURE_MAX * berryMult, (base + bonus) * berryMult);
    return { base, pity: bonus, berryMult, rate, from: pity.FROM, step: pity.STEP };
  }
  // Tuesday Legendary MegaRaid capture odds: +0.1% per attempt after 250 failures.
  function megaRaidCapture(tries = 0) {
    const base = M.ELITE?.CHROMA?.CATCH ?? 0.01;
    const pity = M.MEGA_RAID?.PITY || { FROM: 250, STEP: 0.001 };
    const n = Math.max(0, Math.floor(Number(tries) || 0));
    const bonus = Math.max(0, n - pity.FROM + 1) * pity.STEP;
    return { base, pity: bonus, rate: Math.min(1, base + bonus), from: pity.FROM, step: pity.STEP };
  }
  function megaRaidOdds(tries = 0) {
    return megaRaidCapture(tries).rate;
  }

  function collection(save, regions) {
    const dexOwnedSet = new Set(), shinyIds = new Set(), shinyProgress = {}, ownedById = new Map(), ownedByVariant = new Map();
    for (const [key, entry] of Object.entries(save.dex || {})) {
      const id = Number(key);
      if (!entry || !Number.isInteger(id)) continue;
      if ((entry.caught ?? 1) <= 0) continue;
      dexOwnedSet.add(id);
      // Unown letters (20101..20127) count toward #201 species dex (v0.6.251+) but not shiny dex (not in FORMS.LIST).
      if (id > 20100 && id < 20128) {
        dexOwnedSet.add(201);
        continue;
      }
      // Specials (>=90000) aren't members of FORMS.LIST.
      if (id >= 90000) continue;
      if (!mega.has(id)) dexOwnedSet.add(baseOf(id));
      if (entry.shiny) shinyIds.add(baseOf(id));
    }
    const { MAX, STEPS } = M.SHINY_DEX;
    for (const r of regions) {
      let n = 0, total = 0;
      for (let id = r.start; id <= r.end; id++) {
        if (excluded.has(id)) continue;
        total++;
        if (shinyIds.has(id)) n++;
      }
      const step = Math.floor(n * STEPS / total);
      shinyProgress[r.id] = { n, total, bonus: step * (MAX / STEPS),
        next: step === STEPS ? 0 : Math.ceil((step+1)*total/STEPS) - n };
    }
    const seenUid = new Map();
    const rawPool = [];
    const pushMon = (raw, activityMeta) => {
      if (!raw || !Number.isInteger(Number(raw.id))) return;
      if (raw.uid) {
        if (seenUid.has(raw.uid)) {
          if (activityMeta) {
            const existing = seenUid.get(raw.uid);
            if (!existing.activityMeta) existing.activityMeta = activityMeta;
          }
          return;
        }
        const entry = { raw, activityMeta };
        seenUid.set(raw.uid, entry);
        rawPool.push(entry);
        return;
      }
      rawPool.push({ raw, activityMeta });
    };
    for (const raw of save.mons || []) pushMon(raw, null);
    const underActiveSlots = [];
    for (const slot of save.under?.slots || []) {
      if (!slot || !Array.isArray(slot.mons) || !slot.mons.length) continue;
      const slotMons = [];
      for (const raw of slot.mons) {
        if (!raw || !Number.isInteger(Number(raw.id))) continue;
        const meta = {
          activity: "underground",
          activityTheme: slot.theme || "",
          activityStart: Number(slot.start) || 0,
          activityEnd: Number(slot.end) || 0,
          activityFrom: Number(slot.from) || 1,
          activityBay: slot.bay ?? null,
          activityRecalled: Boolean(slot.recalled)
        };
        pushMon(raw, meta);
        slotMons.push({
          ...raw,
          id: Number(raw.id),
          level: Math.max(1, Math.min(100, Math.floor(+raw.level || 1))),
          rank: Math.max(0, Math.min(5, Math.floor(+raw.rank || 0))),
          ...meta
        });
      }
      if (slotMons.length) {
        const rawRecalled = slot.recalled;
        const recalledAt = (typeof rawRecalled === "number" && Number.isFinite(rawRecalled) && rawRecalled > 0)
          ? rawRecalled
          : null;
        underActiveSlots.push({
          id: slot.id || "",
          theme: slot.theme || "",
          start: Number(slot.start) || 0,
          end: Number(slot.end) || 0,
          from: Number(slot.from) || 1,
          bay: slot.bay ?? null,
          recalled: Boolean(rawRecalled),
          recalledAt,
          lm: Number.isFinite(Number(slot.lm)) && Number(slot.lm) > 0 ? Number(slot.lm) : null,
          res: (slot.res && typeof slot.res === "object") ? slot.res : null,
          mons: slotMons
        });
      }
    }
    const pensionMons = [];
    for (const entry of save.pension?.mons || []) {
      const raw = entry?.mon || (entry && Number.isInteger(Number(entry.id)) ? entry : null);
      if (!raw || !Number.isInteger(Number(raw.id))) continue;
      const meta = { activity: "pension", activityCandy: Number(entry?.candy) || 0 };
      pushMon(raw, meta);
      pensionMons.push({
        ...raw,
        id: Number(raw.id),
        level: Math.max(1, Math.min(100, Math.floor(+raw.level || 1))),
        rank: Math.max(0, Math.min(5, Math.floor(+raw.rank || 0))),
        ...meta,
        sup: Boolean(entry?.sup),
        lay: Boolean(entry?.lay)
      });
    }

    const tradingMons = [];
    const pushTrade = (raw, activitySource) => {
      if (!raw || !Number.isInteger(Number(raw.id))) return;
      const meta = { activity: "trade", activitySource };
      pushMon(raw, meta);
      tradingMons.push({
        ...raw,
        id: Number(raw.id),
        level: Math.max(1, Math.min(100, Math.floor(+raw.level || 1))),
        rank: Math.max(0, Math.min(5, Math.floor(+raw.rank || 0))),
        ...meta
      });
    };
    if (save.tradeOut?.mon) pushTrade(save.tradeOut.mon, "tradeOut");
    for (const entry of save.worldOuts || []) if (entry?.mon) pushTrade(entry.mon, "worldOuts");
    if (save.tradeIn?.mon) pushTrade(save.tradeIn.mon, "tradeIn");
    for (const entry of save.mktOut || []) if (entry?.mon) pushTrade(entry.mon, "mktOut");

    // v0.6.422 Game.godForms counts distinct Rank V forms separately for each colour.
    const arceusR5NormalForms = new Set(), arceusR5ShinyForms = new Set();
    const ownsArceus = (raw, activityMeta, id) =>
      (id === 493 || (id >= 49300 && id <= 49317)) &&
      !raw.foe && !raw.lent && !raw.borrowed && !raw.isLent && !raw.is_lent &&
      !String(raw.uid).startsWith("f:") && raw.activity !== "trade" && activityMeta?.activity !== "trade";
    for (const { raw, activityMeta } of rawPool) {
      const mid = Number(raw.id);
      if (!ownsArceus(raw, activityMeta, mid) || Math.floor(+raw.rank || 0) < 5) continue;
      const isShiny = Boolean(raw.shiny) && canBeShiny(mid);
      (isShiny ? arceusR5ShinyForms : arceusR5NormalForms).add(mid === 49300 ? 493 : mid);
    }
    const statForForms = count => count >= 18 ? (M.ARCEUS_ALL_STAT ?? 0.2) : count * (M.ARCEUS_FORM_STAT ?? 0.01);
    const arceusGodStatNormal = statForForms(arceusR5NormalForms.size);
    const arceusGodStatShiny = statForForms(arceusR5ShinyForms.size);

    const mons = rawPool.map(({ raw, activityMeta }) => {
      const id = Number(raw.id), base = baseOf(id);
      const isShiny = Boolean(raw.shiny) && canBeShiny(id);
      const region = regions.find(r => base >= r.start && base <= r.end);
      const lentSb = parseLentSb(raw);
      const shinyBonus = isShiny
        ? (raw.lent
            ? (lentSb != null ? lentSb : M.combat.SHINY_STAT_BONUS)
            : (region && raw.uid ? shinyProgress[region.id].bonus : (lentSb != null ? lentSb : M.combat.SHINY_STAT_BONUS)))
        : 0;
      const level = Math.max(1, Math.min(100, Math.floor(+raw.level || 1)));
      const rank = Math.max(0, Math.min(5, Math.floor(+raw.rank || 0)));
      const isOwnedArceus = ownsArceus(raw, activityMeta, id);
      const mon = activityMeta ? { ...raw, ...activityMeta, id, level, rank, shiny: isShiny, shinyBonus } : { ...raw, id, level, rank, shiny: isShiny, shinyBonus };
      const godStatVal = isShiny ? arceusGodStatShiny : arceusGodStatNormal;
      if (raw.arceusR5Count != null) delete mon.arceusR5Count;
      if (isOwnedArceus && godStatVal > 0) mon.godStat = godStatVal;
      else if (raw.godStat != null) delete mon.godStat;
      const prev = ownedById.get(id);
      // Rank copies by effective level, keeping every field from one individual.
      const score = (level + 2.5) * (1 + shinyBonus) * (1 + (mon.godStat || 0)) * M.UNDERGROUND.RANK_STAT ** rank;
      const best = prev && prev.score >= score ? prev.best : mon;
      const isUg = activityMeta?.activity === "underground";
      const isPen = activityMeta?.activity === "pension";
      const isTrade = activityMeta?.activity === "trade";
      ownedById.set(id, {
        best,
        score: Math.max(prev?.score || 0, score),
        count: (prev?.count || 0) + 1,
        availableCount: (prev?.availableCount || 0) + (activityMeta ? 0 : 1),
        maxLevel: Math.max(prev?.maxLevel || 0, level),
        maxRank: Math.max(prev?.maxRank || 0, rank),
        hasShiny: !!(isShiny || prev?.hasShiny),
        bestTaste: best.taste || null,
        inUnderground: !!(isUg || prev?.inUnderground),
        undergroundTheme: (isUg ? activityMeta.activityTheme : prev?.undergroundTheme) || "",
        inPension: !!(isPen || prev?.inPension),
        inTrade: !!(isTrade || prev?.inTrade)
      });
      const varKey = `${id}:${isShiny ? 1 : 0}`;
      const prevVar = ownedByVariant.get(varKey);
      const bestVar = prevVar && prevVar.score >= score ? prevVar.best : mon;
      ownedByVariant.set(varKey, {
        best: bestVar,
        score: Math.max(prevVar?.score || 0, score),
        count: (prevVar?.count || 0) + 1,
        availableCount: (prevVar?.availableCount || 0) + (activityMeta ? 0 : 1),
        maxLevel: Math.max(prevVar?.maxLevel || 0, level),
        maxRank: Math.max(prevVar?.maxRank || 0, rank),
        shiny: isShiny,
        bestTaste: bestVar.taste || null,
        inUnderground: !!(isUg || prevVar?.inUnderground),
        undergroundTheme: (isUg ? activityMeta.activityTheme : prevVar?.undergroundTheme) || "",
        inPension: !!(isPen || prevVar?.inPension),
        inTrade: !!(isTrade || prevVar?.inTrade)
      });
      return mon;
    });
    // FriendLend borrowed copies (save.fl.copies) & own lent list (save.eventTeams.lend)
    const borrowedMons = [];
    const flCopies = save.fl && typeof save.fl === "object" && save.fl.copies && typeof save.fl.copies === "object"
      ? save.fl.copies
      : null;
    if (flCopies) {
      for (const [copyKey, raw] of Object.entries(flCopies)) {
        if (!raw || !Number.isInteger(Number(raw.id))) continue;
        const id = Number(raw.id);
        const isShiny = Boolean(raw.shiny) && canBeShiny(id);
        // Live v0.6.332 Game.shinyStat: FriendLend borrowed copies use the lender's sb/100 (clamped to SHINY_DEX.MAX),
        // falling back to flat SHINY_STAT_BONUS (+10%) when sb is absent — never the borrower's regional Shiny Dex.
        const lentSb = parseLentSb(raw);
        const shinyBonus = isShiny ? (lentSb != null ? lentSb : M.combat.SHINY_STAT_BONUS) : 0;
        const level = Math.max(1, Math.min(100, Math.floor(+raw.level || 1)));
        const rank = Math.max(0, Math.min(5, Math.floor(+raw.rank || 0)));
        borrowedMons.push({
          ...raw,
          uid: raw.uid != null ? String(raw.uid) : String(copyKey),
          id,
          level,
          rank,
          shiny: isShiny,
          shinyBonus,
          borrowed: true,
          lentFrom: raw.lent?.name ? String(raw.lent.name).split("#")[0] : ""
        });
      }
    }
    const lentUids = Array.isArray(save.eventTeams?.lend)
      ? save.eventTeams.lend.map(x => String(x || "")).filter(Boolean)
      : [];

    return { dexOwnedSet, shinyProgress, mons, borrowedMons, lentUids, ownedById, ownedByVariant, underActiveSlots, pensionMons, tradingMons };
  }

  function acquisition(id, name) {
    const n = Number(id), base = baseOf(n);
    if (n === 700) return { type: 'evo', from: 133, method: name(133) + ' (#133) 使用光之石进化' };
    if (n === 137) return { type: 'casino', map: '关都 · 玉虹市游乐厅 (600 代币) / 神奥 · 帷幕市赠礼', weather: '不限', time: '不可孵蛋（柏青哥累计 25,000 币必得异色）' };
    if (n === 233) return { type: 'casino', map: '城都 · 满金市游乐厅 (2,400 代币兑换)', weather: '不限', time: '游乐厅兑换（柏青哥累计 50,000 币必得异色）' };
    if (n === 474) return { type: 'casino', map: '神奥 · 帷幕市游乐厅 (3,000 代币兑换)', weather: '不限', time: '不可孵蛋（v0.6.292 无 233→474 进化路径；柏青哥累计 100,000 币必得异色）' };
    if (n === 556) return { type: 'casino', map: '合众 · 雷文市游乐厅 (1,000 代币) / 卡洛斯 · 朋友狩猎', weather: '不限', time: '不可孵蛋（朋友狩猎基础池亦可遭遇；柏青哥累计 150,000 币必得异色）' };
    if (n === 707) return { type: 'casino', map: '卡洛斯 · 密阿雷市游乐厅 (1,200 代币兑换)', weather: '不限', time: '不可孵蛋（游乐厅限定；柏青哥累计 200,000 币必得异色）' };
    if (n === 201) return { type: 'wild', map: '城都 · 阿露福遗迹 / 神奥 · 随意遗迹', weather: 'U–X 雨天/雷暴；Y/Z/!/? 雷暴专属', time: 'A–O 基础（K–O 白天）、P–T 夜晚；任意字母均计入 #201 物种图鉴' };
    const weather = {rain:'雨天',storm:'雷暴',sun:'晴天',sand:'沙暴',snow:'雪天',ash:'灰烬',blizzard:'暴风雪',fog:'雾天',breeze:'微风',gale:'强风',psyche:'精神场地'};
    const timing = {day:'白天',night:'夜晚',spring:'春季',summer:'夏季',autumn:'秋季',winter:'冬季'};
    const path = M.evolves[n];
    if (path) {
      const cond = M.evoConds?.[n];
      const tags = [];
      if (cond?.flip) tags.push('翻转卡片或设备后升级');
      if (cond?.time) tags.push('仅限' + (timing[cond.time] || cond.time));
      if (Array.isArray(cond?.weather) && cond.weather.length) tags.push('需天气：' + cond.weather.map(w => weather[w] || w).join('/'));
      if (cond?.party) tags.push('队中携带 ' + name(cond.party) + ' (#' + cond.party + ')');
      const condNote = tags.length ? '（' + tags.join('，') + '）' : '';
      return {type: 'evo', from: path[0], method: name(path[0])+' (#'+path[0]+') 达到 Lv.'+path[1]+condNote+'，检查进化开关与地区限制'};
    }
    if (M.legend.includes(n) || M.legend.includes(base)) {
      const roam = [243,244,245,380,381,481,641,642].includes(n);
      return {type:roam?'roam':'legendary', map:roam?'地区游走':'特殊获取',time:'查看游戏图鉴的解锁条件'};
    }
    if ([696,698].includes(n)) return {type:'fossil',map:'卡洛斯 · 地下探险',weather:'不限',time:'化石复活'};
    const wild = {650:['2号道路','不限','白天'],653:['白檀森林','晴天','不限'],656:['朋友狩猎','雨天','夜晚']}[n];
    if (wild) return {type:'wild',map:'卡洛斯 · '+wild[0],weather:wild[1],time:wild[2]};
    const route = M.routes[n];
    if (!route) return;
    const [region, place, when] = route;
    return {type:'wild',map:region+' · '+place,weather:weather[when] || '基础分布',time:timing[when] || '见游戏图鉴'};
  }

  function damage({ atkLv, atkBase, hpBase, defLv, defBase, rank, shinyBonus, taste, power, isStab, isNight, isLegZone, eff, weatherMult = 1 }) {
    const c = M.combat;
    const mult = (1+shinyBonus) * M.UNDERGROUND.RANK_STAT ** rank;
    const hp = Math.floor((Math.floor(2*hpBase*atkLv/100)+atkLv+10)*mult);
    const calcHp = Math.floor(hp * Math.min(c.HP_LEVEL_MAX, 1+c.HP_LEVEL_SCALE*atkLv/100) * (isLegZone ? 1 : c.HP_BOOST));
    const effAtkStat = Math.floor((Math.floor(2*atkBase*atkLv/100)+5)*mult*taste);
    const defStat = Math.floor(2*defBase*defLv/100)+5;
    const lvDiffMult = c.LEVEL_GAP ** (atkLv-defLv);
    const hit = ((2*atkLv/5+2)*power*effAtkStat/defStat/50+2)*(isStab?1.5:1)*(isNight?1.1:1)*(weatherMult ?? 1)*eff*lvDiffMult;
    const range = x => eff === 0 ? [0,0] : [Math.max(1,Math.floor(x*.85)),Math.max(1,Math.ceil(x)-1)];
    const [minDmg,maxDmg] = range(hit), [critMin,critMax] = range(hit*c.CRIT_MULT);
    return {calcHp,effAtkStat,defStat,lvDiffMult,minDmg,maxDmg,critMin,critMax};
  }

  function modeNote(mode, save) {
    const u = M.UNDERGROUND, b = M.BLOC_BOSS;
    const runs = u.PER_DAY + u.PER_BOUGHT.slice(0, save?.underExtra || 0).reduce((a,b)=>a+b,0);
    const notes = {
      boss:'普通神兽会按队伍养成调整强度（异色不抬升普通首领强度），常规神兽域普通捕获累计失败满 250 次后，下一次起每次 +0.1%。精英战中超过目标阶的部分只计 10%；常规神兽精英 V 通关后可复刷（仅限自有队伍）。全图鉴满配按 Lv.100 R5 全异色（含闪光神兽 +20%）实时模拟。',
      train:'仅基于你存档已拥有的最终形态宝可梦，按目标难度所需阶位（对齐超阶 10% 软上限，Lv.100 +20% 主味，锁定已有异色上限）求解最优 6 人队；并在同胜率下优先换入更省宝石与经验的成员，按库存逐只扣减计算实际缺口。',
      cave:(save ? '按存档每天可派 '+runs+' 趟。' : '每天基础 8 趟，增购槽位后依次为 9、10、10 趟。')+' 每 10 层遇守卫；每队 3 只（单队限 1 只 Mega、不限传说、部分种类可普闪同队，阿尔宙斯限 1 只），多余宝石可分解为 '+(u.GEM_SHARDS || [5,10,20,50]).join('/')+' 碎片（至尊不可分解）。普通与异色阿尔宙斯分别统计自有 R5 形态，每种 +1%，集齐同色 18 种为 +20%。全图鉴满配按 Lv.100 R5 全异色 (+20%) 实机模拟。',
      candy:'今日属性由服务器下发，可在顶栏手选。每日基础 1 趟，通关卡洛斯后 2 趟；每 5 层休整，30 层内每 10 层得 5 颗神奇糖、之后每 20 层得 5 颗（无每日上限）。全图鉴满配按 Lv.100 R5 全异色（含闪光神兽 +20%）求解。',
      league:'每区连续挑战多位训练家。全图鉴满配按 Lv.100 R5 全异色（含闪光神兽，满闪光图鉴 +20%，超阶部分按 10% 折算），存档按地区闪光图鉴实时计算。',
      world:'挑战阿尔宙斯不可借用好友宝可梦。破盾用较高的攻击端计算，所有可闪光宝可梦（含闪光神兽与闪光 Mega）破盾固定加 10%。每天最多 3 次，实际护盾进度与加成以服务器为准。',
      bloc:'限时 '+b.RIPOSTE_S+' 秒，普攻约每 '+b.HIT_S+' 秒一次，特殊攻击每 '+b.SPECIAL_S+' 秒一次。首领每 '+b.BOSS_S+' 秒出手。全图鉴满配按 Lv.100 R5 全异色（含闪光神兽 +20%）动态选队，每日基础 1 趟，通关卡洛斯后 2 趟。'
    };
    document.getElementById('mode-note').textContent = notes[mode] || '';
  }

  function candyFloor(day, type, floor, cap) {
    if (floor % M.CANDY_RUN.CAMP === 0) return [];
    const engine = root.POKECATCH_SIM_ENGINE;
    const pool = [];
    for (let id=1; id<=cap; id++) {
      if (M.baby.includes(id) || M.legend.includes(id)) continue;
      if (engine.monInfo(id)?.t.includes(type)) pool.push(id);
    }
    const final = pool.filter(id => !(M.next[id] <= cap));
    const pick = final.length >= M.CANDY_RUN.TEAM ? final : pool;
    if (!pick.length) {
      const nextCap = [151, 251, 386, 493].find(c => c > cap);
      return nextCap ? candyFloor(day, type, floor, nextCap) : [];
    }
    // FNV-1a of the Paris day and floor seeds the game's Park–Miller draw.
    let hash = 2166136261;
    for (const ch of `candy|${day}|${floor}`) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    let seed = (hash >>> 0) % 2147483647 || 1;
    return Array.from({length:M.CANDY_RUN.TEAM}, () => {
      seed = (seed * 16807) % 2147483647;
      return pick[Math.floor(seed / 2147483647 * pick.length)];
    });
  }
  function candyLevel(n) {
    const curve = M.CANDY_RUN.CURVE;
    if (Array.isArray(curve) && curve.length) {
      if (n <= curve[0][0]) return curve[0][1];
      for (let i = 1; i < curve.length; i++) {
        const [f0, l0] = curve[i - 1], [f1, l1] = curve[i];
        if (n <= f1) return f1 === f0 ? l1 : Math.min(100, Math.floor(l0 + (n - f0) * (l1 - l0) / (f1 - f0)));
      }
      return Math.min(100, curve[curve.length - 1][1]);
    }
    return Math.min(100, Math.floor(80 + (n - 1) * 20 / 55));
  }
  function candyStats(n) {
    const c = M.CANDY_RUN;
    const rank = Math.max(0, Math.min(5,1+Math.floor((n-c.RANK_FROM)/c.RANK_EVERY)));
    return {level:candyLevel(n),rank,statMult:1+c.OVER_AFTER*Math.max(0,n-80)};
  }

  function candyRareCandies(n) {
    const c = M.CANDY_RUN;
    const slowAt = c.SB_SLOW ?? 30;
    const slowEvery = c.SB_SLOW_EVERY ?? 20;
    const early = Math.floor(Math.min(n, slowAt) / c.SB_EVERY);
    const late = n > slowAt ? Math.floor((n - slowAt) / slowEvery) : 0;
    return Math.min(c.SB_DAY, (early + late) * c.SB_N);
  }

  function forecast(mode, n) {
    const r = M.RAID, t = M.TOWER, c = M.CANDY_RUN, w = M.WORLDBOSS;
    switch (mode) {
      case 'raid':
        return ['累计捕获率 '+(n>=r.PITY?'100':(100*(1-(1-r.CATCH)**n)).toFixed(2))+'%',
          '从零开始，假设同日同区连续投球。每次成功率 1%，连续失败 149 次后下一球保底。跨日重置，特殊活动另算。'];
      case 'tower': {
        const boss = n%t.BOSS_EVERY===0;
        const level = Math.min(t.LEVEL_MAX,Math.floor(t.LEVEL_START+(n-1)*t.LEVEL_STEP)+(boss?(t.BOSS_LEVEL ?? 3):0));
        const points = n<=35 ? 0 : Math.floor(n<=65?(n-35)/10:n<=85?3+(n-65)*3/20:6+(n-85)*9/75)+(boss?2:0);
        const capPts = t.SIZE * M.UNDERGROUND.RANK_MAX;
        const overMult = points > capPts ? 1 + t.OVER_PT * (points - capPts) : 1;
        return ['Lv.'+level+' · '+(boss?'首领':'常规')+'层 · 队伍阶数池 '+points+(overMult>1?' · 面板 ×'+overMult.toFixed(2):''),
          '敌方阶数平均分配，每只最多 R5（阶数池超过 '+capPts+' 后每多 1 点面板额外 +'+(t.OVER_PT*100).toFixed(0)+'%）。等级落后超过 10 级会退场，建议至少 Lv.'+Math.max(1,level-10)+'。每 10 层遇首领。'];
      }
      case 'candy': {
        const {level,rank,statMult} = candyStats(n);
        const label = n%c.CAMP ? 'Lv.'+level+' · R'+rank+' · 面板 ×'+statMult.toFixed(2) : '休整营地 · 恢复队伍';
        return [label, '从第 1 层开始，至此累计可得 '+candyRareCandies(n)+' 颗神奇糖（30 层内每 10 层 5 颗，之后每 20 层 5 颗，无每日上限）。第 61 层首次遇到 R1，第 81 层起在 R5 之上每层再加 4%。'];
      }
      case 'world': {
        const seconds = Math.min(w.MAX_S,Math.max(w.MIN_S,w.RUN_S*(n/w.REF)**w.RUN_EXP));
        return [seconds.toFixed(1)+' 秒 · 预计 '+Math.round(n*w.DPS*seconds).toLocaleString('zh-CN')+' 护盾伤害',
          '按六只宝可梦各自较高的物攻或特攻相加。未计服务器增益，单次伤害上下浮动 10%，结算按个体取整。'];
      }
      case 'egg':
        return ['至少一次异色 '+(100*(1-(1-M.PENSION.SHINY_RATE)**n)).toFixed(2)+'%',
          '按普通亲代计算。换成异色亲代（不含百变怪）后为 '+(100*(1-(1-M.PENSION.SHINY_PARENT_RATE)**n)).toFixed(2)+'%。靛莓果可再将单次概率翻倍。普通百变怪放在配对专位，异色百变怪放在支援位，两者可同时在场。异色百变怪提供 ×1.05–×1.30 异色率加成，吉利蛋一家支援提供 10%–25% 双胞胎蛋概率。'];
      case 'mega': {
        const mc = M.MEGA_CHAPTER, pity = mc.PITY || { FROM: 30, STEP: 0.005, SHINY_FROM: 10, SHINY_STEP: 0.01 };
        let miss = 1;
        for (let k = 1; k <= n && miss > 0; k++) {
          const p = Math.min(1, mc.GEM + Math.max(0, k - pity.FROM + 1) * pity.STEP);
          miss *= 1 - p;
        }
        const pct = miss <= 0 ? '100' : (100 * (1 - miss)).toFixed(2);
        return ['至少一次掉石 ' + pct + '%',
          '按章节天气 Mega 团本计算：基础 '+(mc.GEM*100).toFixed(0)+'%，第 '+pity.FROM+' 胜起每场递增 +'+(pity.STEP*100).toFixed(1)+'% 保底（普通石到手后闪光石自第 '+(pity.SHINY_FROM ?? 10)+' 胜起 +'+((pity.SHINY_STEP ?? 0.01)*100).toFixed(0)+'%）。雨天/雪天章节团本也可随自然雨/雪天气触发，雾莲果可将该小时团本延长至 2 小时。传说 Mega 团本另计（巴黎时间周二开放，持有本体后挑战）：捕获基础 1%，累计失败满 250 次后，下一次起每次 +0.1%（跨周二保留）。'];
      }
      case 'megaraid': {
        let miss = 1;
        for (let k = 0; k < n && miss > 0; k++) miss *= 1 - megaRaidOdds(k);
        const pct = miss <= 0 ? '100' : (100 * (1 - miss)).toFixed(2);
        const mp = M.MEGA_RAID?.PITY || { FROM: 250, STEP: 0.001 };
        return ['累计捕获率 ' + pct + '%',
          '按周二传说 Mega 团本（普通/异色）计算：基础 1%，累计失败满 ' + mp.FROM + ' 次后，下一次起每次 +' + (mp.STEP * 100).toFixed(1) + '%（跨周二保留）。'];
      }
      case 'legend': {
        let miss = 1;
        for (let k = 0; k < n && miss > 0; k++) miss *= 1 - legendCapture(k).rate;
        const pct = miss <= 0 ? '100' : (100 * (1 - miss)).toFixed(2);
        const lp = M.LEGEND_PITY || { FROM: 250, STEP: 0.001 };
        return ['累计捕获率 ' + pct + '%',
          '按常规非闪光神兽域（不含世界首领/传说 Mega）无树果单球计算：基础 3/255（约 1.18%），累计失败满 ' + lp.FROM + ' 次后，下一次起每次 +' + (lp.STEP * 100).toFixed(1) + '%（上限 60%）。'];
      }
    }
  }
  function mount() {
    const box = document.getElementById('forecast'), select = box.querySelector('select'), input = box.querySelector('input');
    const fields = {raid:['累计投球次数',100,150],tower:['目标层数',80,1000],candy:['目标层数',50,1000],world:['全队攻击合计',1300,100000],egg:['孵蛋数量',100,100000],mega:['有效胜场',20,10000]};
    function render() {
      if (!input.checkValidity()) {
        box.querySelector('output').textContent = '请输入 1 到 '+input.max+' 之间的整数';
        box.querySelector('p').textContent = '';
        return;
      }
      const [title, desc] = forecast(select.value, Number(input.value));
      box.querySelector('output').textContent = title;
      box.querySelector('p').textContent = desc;
    }
    function change() {
      const [label, value, max] = fields[select.value];
      box.querySelector('label').textContent = label;
      input.max = max;
      input.value = value;
      render();
    }
    select.addEventListener('change',change);
    input.addEventListener('input',render);
    change();
  }
  function megaRoster() {
    const engine = root.POKECATCH_SIM_ENGINE;
    return M.mega.map(id => {
      const { b, t, l } = engine.monInfo(id);
      const moves = engine.buildMovePool(id, 100).dmg.map(m =>
        [m.t, m.c === 'p' ? 'atk' : 'spa', m.bp, M.moveNames[m.key] || m.key, m.key]);
      const score = ([type, stat, power]) => power * b[stat === 'atk' ? 1 : 3] * (t.includes(type) ? 1.5 : 1);
      moves.sort((a,b) => score(b) - score(a));
      return { id, tier:l ? '传说' : 'Mega', types:t, base:b, moves };
    });
  }

  // Live v0.6.40 rule projections: wild Mega drops (incl. houndoominite inside:true & Horde x5 rolls),
  // MegaChapters (rain/snow natural roll + 2h Rowap Berry extension), LegendZones.eliteReplay, and WORLD_TRADE shiny pacing.
  const WILD_MEGA_DROPS = [
    { gem: "venusaurite", fam: [1, 2, 3], rate: 0.01, at: ["kanto:Forêt de Jade"] },
    { gem: ["charizardite-x", "charizardite-y"], tag: "charizardite", fam: [4, 5, 6], rate: 0.01, when: "night", at: ["kanto:Route 3", "kanto:Route 9"] },
    { gem: "blastoisinite", fam: [7, 8, 9], rate: 0.01, when: "rain", at: ["kanto:Route 1", "kanto:Pont Pépite"] },
    { gem: "beedrillite", fam: [13, 14, 15], rate: 0.01, when: "day", at: ["kanto:Forêt de Jade"] },
    { gem: "pinsirite", fam: [127], rate: 0.03, when: "day", at: ["johto:Parc Naturel", "Parc Safari"] },
    { gem: "scizorite", fam: [123, 212], rate: 0.03, when: "day", at: ["johto:Parc Naturel"] },
    { gem: "heracronite", fam: [214], rate: 0.03, when: "day", at: ["johto:Route 33", "johto:Route 42"] },
    { gem: "houndoominite", fam: [228, 229], rate: 0.015, when: "night", inside: true },
    { gem: "tyranitarite", fam: [246, 247, 248], rate: 0.03 },
    { gem: "sceptilite", fam: [252, 253, 254], rate: 0.01, at: ["hoenn:Route 101", "hoenn:Route 119"] },
    { gem: "blazikenite", fam: [255, 256, 257], rate: 0.01, when: "night", at: ["hoenn:Routes 102-103"] },
    { gem: "swampertite", fam: [258, 259, 260], rate: 0.01, when: "rain", at: ["hoenn:Route 104"] },
    { gem: "mawilite", fam: [303], rate: 0.03 },
    { gem: "aggronite", fam: [304, 305, 306], rate: 0.01, at: ["hoenn:Grotte Granite"] },
    { gem: "lopunnite", fam: [427, 428], rate: 0.01, at: ["sinnoh:Square Paisible", "sinnoh:Pré de Floraville"] }
  ];
  function megaDropInfo(gemKey) {
    const source = Array.isArray(M.MEGA_DROPS) ? M.MEGA_DROPS : (Array.isArray(M.MEGA?.DROPS) ? M.MEGA.DROPS : WILD_MEGA_DROPS);
    const hordeRolls = M.HORDE?.SIZE ?? 5;
    if (!gemKey) return source.map(d => ({ ...d, hordeRolls }));
    const hit = source.find(d => (Array.isArray(d.gem) ? d.gem.includes(gemKey) : d.gem === gemKey));
    return hit ? { ...hit, hordeRolls } : null;
  }
  function megaChapterInfo() {
    const mc = M.MEGA_CHAPTER || { GEM: 0.03, SHINY: 0.1, HP: 4, EVENT: 0.075, PITY: { FROM: 30, STEP: 0.005, SHINY_FROM: 10, SHINY_STEP: 0.01 } };
    return {
      ...mc,
      naturalWeathers: ["rain", "snow"],
      rowapExtendSlots: 1,
      rowapMaxHours: 2
    };
  }
  const CHROMA_ONLY_ZONES = new Set([38601, 38602, 38603, 64901, 64902, 64903, 64904]);
  function eliteReplayAllowed(zoneOrId, bestTier = 0, tier = 5) {
    if (tier !== 5 || Number(bestTier) < 5) return false;
    if (zoneOrId && typeof zoneOrId === "object") {
      return !zoneOrId.mega && !zoneOrId.chromaOf && !CHROMA_ONLY_ZONES.has(Number(zoneOrId.id));
    }
    const id = Number(zoneOrId);
    if (!Number.isInteger(id) || M.MEGA_ZONES?.[id] || CHROMA_ONLY_ZONES.has(id)) return false;
    return Boolean(M.LEGEND_ZONES?.[id] ? M.LEGEND_ZONES[id].ELITE_ADJ !== null : M.legend.includes(id));
  }
  function worldTradeShinyConfig() {
    const wt = M.WORLD_TRADE || {};
    return {
      SHINY_ONLINE: wt.SHINY_ONLINE ?? true,
      SHINY_NEW: wt.SHINY_NEW || [[0, 0.15]],
      SHINY_TARGET: wt.SHINY_TARGET || [180, 180, 90, 120],
      SHINY_AFTER: wt.SHINY_AFTER ?? 0.25,
      SHINY_SURE: wt.SHINY_SURE || [0, 0, 0, 1],
      SHINY_LIFE: wt.SHINY_LIFE ?? 180,
      WORLD_SHINY: wt.WORLD_SHINY ?? M.WORLD_SHINY ?? null
    };
  }

  root.GuideModels = {
    megaRoster, unpack, tierName, budget, gemShards, gemUsable, capture, legendCapture, megaRaidCapture, megaRaidOdds,
    collection, damage, acquisition, forecast, modeNote, candyFloor, candyStats,
    megaDropInfo, megaChapterInfo, eliteReplayAllowed, worldTradeShinyConfig
  };
  if (typeof document !== 'undefined') mount();
})(typeof window !== 'undefined' ? window : globalThis);
