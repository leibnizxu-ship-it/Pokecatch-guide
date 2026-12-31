// 定向培养（Targeted Training · v0.6.292 实机模型适配版）
// 仅基于存档已有宝可梦，按目标难度所需练度（Lv.100 / 目标阶位 / +20% 主味，锁定已有闪光上限）
// 求解最高胜率 6 人队，并在同胜率下优先换入培养负担更低（省宝石 / 省经验）的方案。
(function (root) {
  "use strict";

  const MODEL = root.POKECATCH_MODEL || {};
  const MEGA = new Set(MODEL.mega || []);
  const TIER_NAMES = ["普通", "罕见", "稀有", "传说", "至尊"];
  const SINGLE_FORM_SPECIES = new Set([386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720]);
  const TEAM_APART_PAIRS = [
    [64601, 644], // 暗黑酋雷姆 <-> 捷克罗姆
    [64602, 643]  // 焰白酋雷姆 <-> 莱希拉姆
  ];

  function isMegaId(id) {
    const n = Number(id) || 0;
    return MEGA.has(n) || Boolean(MODEL.megaStats?.[n]);
  }

  function baseOf(id) {
    const n = Number(id) || 0;
    if (n >= 90000) return 25;
    if (isMegaId(n)) return Math.floor((n - 70000) / 10);
    return n > 1000 ? Math.floor(n / 100) : n;
  }

  const clampLevel = (v) => Math.max(1, Math.min(100, Math.floor(Number(v) || 1)));
  const clampRank = (v) => Math.max(0, Math.min(5, Math.floor(Number(v) || 0)));

  // 目标阶位：对齐 v0.6.292 ELITE.OVER = 0.1 软上限（精英 I–V 对应 R1–R5，异色抓取 R5，普通 0 阶起）
  function targetRankForTier(tier, curRank, forceR5) {
    const cur = clampRank(curRank);
    if (forceR5) return Math.max(cur, 5);
    const t = Math.max(0, Math.min(6, Math.floor(Number(tier) || 0)));
    const goal = t <= 0 ? 0 : (t >= 5 ? 5 : t);
    return Math.max(cur, goal);
  }

  // 与实机 v0.6.292 EventTeam / app.js isLegalTeamMember 完全一致的合法性校验
  function makeIsLegal(opts) {
    const isElite = typeof opts === "object" && opts !== null ? Boolean(opts.isElite) : Boolean(opts);
    const slotKey = (mon) => {
      const id = Number(mon.id);
      if (isMegaId(id)) return "mega";
      const base = baseOf(id);
      if (SINGLE_FORM_SPECIES.has(base)) return `single:${base}`;
      if (isElite) return `sp:${id}`;
      return `${mon.shiny ? "s" : "n"}:${id}`;
    };
    return (chosen, cand) => {
      if (!cand) return false;
      const cId = Number(cand.id);
      if (isMegaId(cId) && chosen.some((m) => isMegaId(m.id))) return false;
      const cKey = slotKey(cand);
      for (let i = 0; i < chosen.length; i++) {
        const m = chosen[i];
        if (m.uid && cand.uid && m.uid === cand.uid) return false;
        const mId = Number(m.id);
        for (let j = 0; j < TEAM_APART_PAIRS.length; j++) {
          const [a, b] = TEAM_APART_PAIRS[j];
          if ((mId === a && cId === b) || (mId === b && cId === a)) return false;
        }
        if (slotKey(m) === cKey) return false;
      }
      return true;
    };
  }

  const canShine = id => id !== 90125 && id !== 90225;

  function currentScore(m) {
    const lv = clampLevel(m.level);
    const rk = clampRank(m.rank);
    const s = m.shiny && canShine(+m.id) ? 1 + Math.max(0, Math.min(0.2, Number(m.shinyBonus ?? 0.1))) : 1;
    return (lv + 2.5) * s * Math.pow(1.15, rk);
  }

  // 从当前阶数升到目标阶数所需宝石数（R0→R5 共 15 颗，R0→R3 共 6 颗，R0→R1 共 1 颗）
  function gemsNeeded(fromRank, toRank = 5) {
    const f = clampRank(fromRank);
    const t = clampRank(toRank);
    if (t <= f) return 0;
    return (t * (t + 1) - f * (f + 1)) / 2;
  }

  // 兼容别名：升到 R5 所需宝石数
  function gemsNeededFrom(rank) {
    return gemsNeeded(rank, 5);
  }

  // 每种已拥有形态筛选出“升满上限最高、且已有基础最好”的个体（默认过滤未进化形态，避免推荐把未进化精灵升阶）
  function potentialCandidates(mons, opts = {}) {
    const infoOf = opts.info || (() => null);
    const nameOf = opts.nameOf || ((id) => `#${id}`);
    const tier = Math.max(0, Math.min(6, Math.floor(Number(opts.tier ?? 5) || 0)));
    const forceR5 = Boolean(opts.forceR5);
    const includePreEvo = Boolean(opts.includePreEvo);
    const isElite = tier >= 1;

    const groups = new Map();
    const finalGroups = new Map();
    for (const raw of mons || []) {
      if (!raw || raw.id == null) continue;
      const id = Number(raw.id);
      if (!Number.isFinite(id) || !infoOf(id)) continue;
      const key = isElite || SINGLE_FORM_SPECIES.has(baseOf(id)) || isMegaId(id)
        ? String(id)
        : `${id}:${raw.shiny && canShine(id) ? "s" : "n"}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(raw);
      const isPreEvo = Boolean(MODEL.next?.[id]) && !isMegaId(id);
      if (!isPreEvo) {
        if (!finalGroups.has(key)) finalGroups.set(key, []);
        finalGroups.get(key).push(raw);
      }
    }

    // 仅当最终形态数量充足（>= 6）且未显式要求保留未进化时，过滤未进化形态
    const activeGroups = !includePreEvo && finalGroups.size >= 6 ? finalGroups : groups;
    const out = [];

    for (const [, list] of activeGroups) {
      const id = Number(list[0].id);
      const info = infoOf(id);
      if (!info || !info.b) continue;
      const shinies = list.filter((m) => m.shiny && canShine(id));
      const normals = list.filter((m) => !m.shiny || !canShine(id));
      const pool = shinies.length ? shinies : list;
      const pick = pool.slice().sort((a, b) =>
        (Number(b.shinyBonus) || 0) - (Number(a.shinyBonus) || 0) ||
        clampRank(b.rank) - clampRank(a.rank) ||
        clampLevel(b.level) - clampLevel(a.level)
      )[0];
      const bestNow = list.slice().sort((a, b) => currentScore(b) - currentScore(a))[0];
      const normalBest = normals.length
        ? normals.slice().sort((a, b) => currentScore(b) - currentScore(a))[0]
        : null;
      const shiny = Boolean(pick.shiny) && canShine(id);
      const shinyBonus = shiny ? Math.max(0, Math.min(0.2, Number(pick.shinyBonus ?? 0.1))) : 0;
      const mainStat = info.b[1] >= info.b[3] ? "atk" : "spa";
      const curLv = clampLevel(pick.level);
      const curRk = clampRank(pick.rank);
      const targetRk = targetRankForTier(tier, curRk, forceR5);
      const target = { level: 100, rank: targetRk, shiny, shinyBonus, tastePct: 0.2, tasteStat: mainStat };
      const curTasteLv = Math.min(25, Math.max(0, Number(pick.taste?.up?.[mainStat] || 0)));
      const gemTier = id >= 90000 ? 3 : (MODEL.tiers?.[id] ?? MODEL.tiers?.[baseOf(id)] ?? 1);
      const key = `${id}:${shiny ? "s" : "n"}`;

      out.push({
        key,
        id,
        uid: pick.uid || null,
        name: nameOf(id),
        tier: gemTier === 4 ? "至尊" : info.l ? "传说" : (isMegaId(id) ? "Mega" : "常规"),
        types: info.t || [],
        base: info.b,
        isMega: isMegaId(id),
        isLegend: Boolean(info.l),
        isPreEvo: Boolean(MODEL.next?.[id]) && !isMegaId(id),
        gemTier,
        activity: pick.activity || null,
        activityTheme: pick.activityTheme || "",
        spec: { id, ...target },
        target,
        current: {
          pickUid: pick.uid ?? null,
          level: curLv,
          rank: curRk,
          shiny,
          shinyBonus,
          tasteLv: curTasteLv,
          taste: pick.taste || null,
          count: list.length,
          hasShiny: shinies.length > 0,
          maxLevel: Math.max(...list.map((m) => clampLevel(m.level))),
          maxRank: Math.max(...list.map((m) => clampRank(m.rank))),
          bestLevel: clampLevel(bestNow.level),
          bestRank: clampRank(bestNow.rank),
          bestShiny: Boolean(bestNow.shiny) && canShine(id),
          normalBest: normalBest
            ? { level: clampLevel(normalBest.level), rank: clampRank(normalBest.rank) }
            : null
        },
        level: 100,
        rank: targetRk,
        shiny,
        shinyBonus,
        tastePct: 0.2,
        tasteStat: mainStat
      });
    }

    out.sort((a, b) => baseOf(a.id) - baseOf(b.id) || a.id - b.id || (b.shiny ? 1 : 0) - (a.shiny ? 1 : 0));
    return out;
  }

  // 汇总推荐阵容的升阶缺口：按类型/阶级从库存里逐只扣减，避免同一颗宝石被多只重复计入。
  function summarizeGemNeeds(records, gems) {
    const pool = {};
    for (const [k, v] of Object.entries(gems || {})) pool[k] = Math.max(0, Number(v) || 0);
    const priceTable = MODEL.UNDERGROUND?.GEM_PRICE || [100, 170, 340, 1000, 5000];
    const perMon = {};
    const byTier = {};
    let totalNeed = 0, totalCovered = 0, totalMissing = 0, totalPrice = 0, supremeMissing = 0;

    for (const rec of records || []) {
      const tier = rec.gemTier ?? 1;
      const toRank = rec.target?.rank ?? 5;
      const need = gemsNeeded(rec.current?.rank ?? 0, toRank);
      let remain = need, covered = 0;
      for (const type of rec.types || []) {
        const key = `${type}:${tier}`;
        if (remain <= 0) break;
        const take = Math.min(remain, pool[key] || 0);
        if (take > 0) {
          pool[key] -= take;
          remain -= take;
          covered += take;
        }
      }
      const missing = Math.max(0, need - covered);
      const unit = priceTable[tier] ?? 0;
      const price = tier === 4 ? 0 : missing * unit;
      if (tier === 4) supremeMissing += missing;
      const recKey = rec.key || String(rec.id);
      perMon[recKey] = { tier, need, covered, missing, price, toRank };
      perMon[rec.id] = perMon[recKey];
      if (!byTier[tier]) byTier[tier] = { tier, name: TIER_NAMES[tier] || `T${tier}`, unit, need: 0, covered: 0, missing: 0, price: 0 };
      byTier[tier].need += need;
      byTier[tier].covered += covered;
      byTier[tier].missing += missing;
      byTier[tier].price += price;
      totalNeed += need;
      totalCovered += covered;
      totalMissing += missing;
      totalPrice += price;
    }

    return {
      perMon,
      byTier: Object.values(byTier).sort((a, b) => a.tier - b.tier),
      total: { need: totalNeed, covered: totalCovered, missing: totalMissing, price: totalPrice, supremeMissing }
    };
  }

  // 培养负担：升阶宝石折算 + 等级差 ×100 + 口味差 ×20（仅用于同胜率下省资源排序）
  function trainingBurden(rec) {
    const tier = rec.gemTier ?? 1;
    const priceTable = MODEL.UNDERGROUND?.GEM_PRICE || [100, 170, 340, 1000, 5000];
    const unit = tier === 4 ? 2500 : (priceTable[tier] ?? 340);
    const toRank = rec.target?.rank ?? 5;
    const gems = gemsNeeded(rec.current?.rank ?? 0, toRank);
    const lvGap = Math.max(0, 100 - clampLevel(rec.current?.level ?? 1));
    const tasteGap = Math.max(0, 25 - Math.min(25, Number(rec.current?.tasteLv || 0)));
    return gems * unit + lvGap * 100 + tasteGap * 20;
  }

  // 同胜率省资源优化：严格保留槽位顺序验证，确保胜率绝不倒退，并过滤低分凑数替补
  function refineTeamForProgress(args) {
    const { engine, bossId, tier, simOpts, isLegal, maxLeg = 1 } = args || {};
    const initialTeam = (args?.team || []).slice();
    const initialSim = args?.sim || null;
    if (!engine || !initialTeam.length || !initialSim) {
      return { team: initialTeam, sim: initialSim, swapped: [] };
    }
    const burden = args.burdenOf || trainingBurden;
    const scoreOf = args.scoreOf || (() => 0);
    const candidates = args.candidates || [];
    const totalBurden = (list) => list.reduce((sum, r) => sum + burden(r), 0);
    const simulate = (list, n) => engine.simulateBossSquad(bossId, tier, list.map((r) => r.spec), n, simOpts);
    const preferProgress = Boolean(args.preferProgress);

    let bestTeam = initialTeam.slice();
    let bestSim = initialSim;
    let bestBurden = totalBurden(bestTeam);
    const swapped = [];

    const teamScores = bestTeam.map((r) => scoreOf(r)).filter((x) => x > 0);
    const minCoreScore = teamScores.length ? Math.min(...teamScores) : 0;
    const benchPool = candidates.filter((r) =>
      !bestTeam.some((t) => (t.key || t.id) === (r.key || r.id)) &&
      (!r.isPreEvo) &&
      (minCoreScore <= 0 || scoreOf(r) >= minCoreScore * 0.55)
    );
    const benchMap = new Map();
    benchPool.slice().sort((a, b) => burden(a) - burden(b) || scoreOf(b) - scoreOf(a)).slice(0, 12).forEach((r) => benchMap.set(r.key || r.id, r));
    benchPool.slice().sort((a, b) => scoreOf(b) - scoreOf(a) || burden(a) - burden(b)).slice(0, 6).forEach((r) => benchMap.set(r.key || r.id, r));
    const bench = [...benchMap.values()];

    for (let slot = 0; slot < bestTeam.length; slot++) {
      const cur = bestTeam[slot];
      const curBurden = burden(cur);
      const others = bestTeam.filter((_, j) => j !== slot);
      const othersLeg = others.filter((r) => r.isLegend).length;
      const othersBurden = bestBurden - curBurden;
      let confirmTries = 0;

      for (const cand of bench) {
        if (bestTeam.some((r) => (r.key || r.id) === (cand.key || cand.id))) continue;
        if (cand.isLegend && othersLeg >= maxLeg) continue;
        const newBurden = othersBurden + burden(cand);
        if (newBurden >= bestBurden) continue;
        if (!isLegal(others, cand)) continue;

        // 严格保持 slot 位置一致，避免模拟与落地顺序不同导致胜率倒退
        const nextTeam = bestTeam.slice();
        nextTeam[slot] = cand;
        const probe = simulate(nextTeam, 25);
        if (!probe || !probe.valid || probe.winRate < bestSim.winRate) continue;
        if (confirmTries >= 3) break;
        confirmTries++;

        const confirm = simulate(nextTeam, 100);
        if (!confirm || !confirm.valid || confirm.winRate < bestSim.winRate) continue;
        if (confirm.winRate === bestSim.winRate) {
          const maxTurnDelta = preferProgress ? 2.0 : 0.8;
          const maxKoDelta = preferProgress ? 0.6 : 0.25;
          if (confirm.avgTurns > bestSim.avgTurns + maxTurnDelta) continue;
          if (confirm.avgKOs > bestSim.avgKOs + maxKoDelta) continue;
        }

        swapped.push({ fromId: cur.id, toId: cand.id, savedBurden: curBurden - burden(cand) });
        bestTeam = nextTeam;
        bestSim = confirm;
        bestBurden = newBurden;
        if (!bench.some((r) => (r.key || r.id) === (cur.key || cur.id))) bench.push(cur);
        break;
      }
    }

    return { team: bestTeam, sim: bestSim, swapped };
  }

  root.POKECATCH_TRAINING = {
    TIER_NAMES,
    SINGLE_FORM_SPECIES,
    TEAM_APART_PAIRS,
    isMegaId,
    baseOf,
    targetRankForTier,
    makeIsLegal,
    potentialCandidates,
    gemsNeeded,
    gemsNeededFrom,
    summarizeGemNeeds,
    trainingBurden,
    refineTeamForProgress
  };
})(typeof window !== "undefined" ? window : globalThis);
