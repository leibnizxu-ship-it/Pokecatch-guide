// Formula projections for World Boss and Bloc Boss. The browser supplies the same
// stat, type and move tables as the other calculators. No account or network access.
// Live v0.6.332 parity: WEATHER.nightHere is false for Raids/WorldBoss/MegaRaid/BlocBoss
// (neither WorldBoss shield nor BlocBoss applies night +10% or weather/psyche/weatherDamage).
(function (root) {
  "use strict";
  const engine = root.POKECATCH_SIM_ENGINE || (typeof require === "function" && require("./sim-engine.js"));
  const { monInfo, getMove, computeStats, typeEff } = engine;
  const modelData = root.POKECATCH_MODEL || (typeof require === "function" && require("./model-data.js")) || {};
  const { WORLDBOSS: world, BLOC_BOSS: bloc, UNDERGROUND: rankRules, combat, mega } = modelData;
  const megaIds = new Set(mega || []);
  const singleForms = new Set([386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720]);

  // Live v0.6.332 special-species fallback (e.g. #90125 Pikachu de Noël) so raid projections
  // resolve safely without crashing or returning 0 before/after model-data.js / sim-engine.js sync.
  const SPECIAL_DEX_FALLBACK = {
    90125: {
      t: ["electric", "ice"],
      b: [45, 60, 50, 70, 60, 95],
      m: [
        [1, "thunder-shock"], [1, "powder-snow"], [4, "thunder-wave"], [6, "quick-attack"],
        [10, "ice-shard"], [12, "electro-ball"], [16, "icy-wind"], [20, "spark"],
        [24, "aurora-beam"], [28, "iron-tail"], [32, "discharge"], [36, "thunderbolt"],
        [40, "ice-beam"], [44, "thunder"], [50, "blizzard"]
      ],
      l: 0,
      noShiny: true
    }
  };
  const noShinyIds = new Set([90125, 90225]);
  const canBeShiny = id => {
    const n = Number(id);
    if (noShinyIds.has(n)) return false;
    return typeof engine.canBeShiny === "function" ? engine.canBeShiny(n) : true;
  };

  function resolveMonInfo(id) {
    const n = Number(id);
    if (!Number.isFinite(n)) return null;
    const info = monInfo(n);
    if (info && Array.isArray(info.b) && info.b.length >= 6) return info;
    let ms = null;
    if (modelData) {
      if (Array.isArray(modelData.specials)) {
        ms = modelData.specials.find(e => e && Number(e.id) === n) || null;
      } else if (modelData.specials && modelData.specials[n]) {
        ms = modelData.specials[n];
      } else if (modelData.specialStats && modelData.specialStats[n]) {
        ms = modelData.specialStats[n];
      } else if (modelData.dex && modelData.dex[n]) {
        ms = modelData.dex[n];
      } else if (modelData.megaStats && modelData.megaStats[n]) {
        ms = modelData.megaStats[n];
      }
    }
    const fb = SPECIAL_DEX_FALLBACK[n] || null;
    if (ms) {
      const b = Array.isArray(ms.b) && ms.b.length >= 6
        ? ms.b
        : (ms.stats && typeof ms.stats === "object"
          ? [ms.stats.hp, ms.stats.atk, ms.stats.def, ms.stats.spa, ms.stats.spd, ms.stats.spe].map(Number)
          : (fb ? fb.b : null));
      if (b && b.length >= 6 && b.every(Number.isFinite)) {
        return {
          t: Array.isArray(ms.t) ? ms.t : (Array.isArray(ms.types) ? ms.types : (fb ? fb.t : ["normal"])),
          b,
          m: Array.isArray(ms.m) ? ms.m : (Array.isArray(ms.learn) ? ms.learn : (fb ? fb.m : [])),
          l: ms.l || 0,
          noShiny: Boolean(ms.noShiny || (fb && fb.noShiny))
        };
      }
    }
    return fb;
  }

  function group(mon) {
    if (megaIds.has(mon.id)) return "mega";
    const base = mon.id > 1000 ? Math.floor(mon.id / 100) : mon.id;
    return singleForms.has(base) ? base : (mon.shiny ? "s" : "n") + mon.id;
  }

  const physUid = mon => (mon && mon.sourceUid != null ? String(mon.sourceUid) : (mon && mon.uid != null ? String(mon.uid).replace(/:unequip$/, "") : null));
  function fits(team, mon) {
    const mPhys = physUid(mon);
    return team.every(other => group(other) !== group(mon) &&
      !(mon.uid != null && mon.uid === other.uid) &&
      !(mPhys != null && mPhys !== "" && mPhys === physUid(other)) &&
      !((mon.id === 64601 && other.id === 644) || (mon.id === 644 && other.id === 64601) ||
        (mon.id === 64602 && other.id === 643) || (mon.id === 643 && other.id === 64602)));
  }

  const isArceus = id => {
    const n = Number(id);
    return n === 493 || (Number.isInteger(n) && n >= 49300 && n <= 49317);
  };
  const resolveBossType = bossType => {
    if (!bossType) return null;
    if (typeof bossType === "string") return bossType.trim().toLowerCase() || null;
    if (typeof bossType === "object") {
      if (bossType.two === false) return null;
      const t = bossType.type || bossType.bossType;
      return typeof t === "string" ? (t.trim().toLowerCase() || null) : null;
    }
    return null;
  };
  const ALL_TYPES = ["normal", "fire", "water", "grass", "electric", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"];
  const strongTypes = bossType => {
    const bt = resolveBossType(bossType);
    return bt ? ALL_TYPES.filter(t => typeEff(t, [bt]) > 1) : [];
  };
  const typeMul = (mon, bossType) => {
    const bt = resolveBossType(bossType);
    if (!bt || !mon) return 1;
    const types = resolveMonInfo(mon.id)?.t;
    if (!Array.isArray(types)) return 1;
    const bonus = world.TYPE_BONUS ?? 1.5;
    return types.some(t => typeEff(t, [bt]) > 1) ? bonus : 1;
  };

  // Shield power deliberately excludes tastes and the regional shiny dex (fixed +10% for any shiny incl. Shiny Legendaries).
  function shieldPower(mon) {
    const base = mon && resolveMonInfo(mon.id)?.b;
    if (!base) return 0;
    const rank = Math.max(0, Math.min(rankRules.RANK_MAX, Math.floor(mon.rank || 0)));
    const isShiny = Boolean(mon.shiny) && canBeShiny(mon.id);
    const scale = (isShiny ? 1 + combat.SHINY_STAT_BONUS : 1) * rankRules.RANK_STAT ** rank;
    return Math.floor((Math.floor(2 * Math.max(base[1], base[3]) * mon.level / 100) + 5) * scale);
  }

  const seconds = power => power ? Math.max(world.MIN_S, Math.min(world.MAX_S, world.RUN_S * (power / world.REF) ** world.RUN_EXP)) : 0;
  function shieldAttack(team, boost = 1, bossType = null) {
    const powers = team.map(shieldPower);
    const muls = team.map(mon => typeMul(mon, bossType));
    const power = powers.reduce((sum, value) => sum + value, 0);
    const duration = seconds(power);
    const damage = roll => powers.reduce((sum, p, i) => sum + Math.round(p * world.DPS * duration * roll * boost * muls[i]), 0);
    return { team, powers, power, duration, damage: damage(1), low: damage(1 - world.SPREAD), high: damage(1 + world.SPREAD) };
  }

  function shieldPlan(roster, boost = 1, waveCount = world.PER_DAY, bossType = null) {
    let effWaveCount = waveCount;
    let effBossType = bossType;
    if (effBossType == null && ((typeof waveCount === "string" && !Number.isFinite(+waveCount)) || (waveCount && typeof waveCount === "object"))) {
      effBossType = waveCount;
      effWaveCount = world.PER_DAY;
    }
    const used = new Set();
    const sorted = roster.filter(mon => {
      if (!mon || mon.activity || isArceus(mon.id)) return false;
      if (mon.uid != null && used.has(mon.uid)) return false;
      used.add(mon.uid);
      return Boolean(resolveMonInfo(mon.id));
    }).sort((a, b) => (shieldPower(b) * typeMul(b, effBossType) - shieldPower(a) * typeMul(a, effBossType)) || (shieldPower(b) - shieldPower(a)));
    const groupCount = Math.max(0, Math.min(world.PER_DAY, Math.floor(Number(effWaveCount ?? world.PER_DAY) || 0)));
    if (!groupCount) return [];
    const groups = Array.from({ length: groupCount }, () => []);
    const usedPhys = new Set();
    for (const mon of sorted) {
      const pUid = physUid(mon);
      if (pUid && usedPhys.has(pUid)) continue;
      const free = groups.find(team => team.length < world.TEAM && fits(team, mon));
      if (free) {
        free.push(mon);
        if (pUid) usedPhys.add(pUid);
      }
      if (groups.every(team => team.length === world.TEAM)) break;
    }
    // Trade members between teams around the 80 s cap. A local improvement
    // preserves every individual and never lowers the unrounded total.
    const value = (rawP, effP) => effP * seconds(rawP);
    const rawPowers = groups.map(team => team.reduce((s, m) => s + shieldPower(m), 0));
    const effPowers = groups.map(team => team.reduce((s, m) => s + shieldPower(m) * typeMul(m, effBossType), 0));
    for (let pass = 0; pass < groupCount * world.TEAM; pass++) {
      let swap = null;
      let best = 1e-6;
      for (let a = 0; a < groups.length; a++) {
        for (let b = a + 1; b < groups.length; b++) {
          const lhs = groups[a], rhs = groups[b];
          for (const [i, x] of lhs.entries()) for (const [j, y] of rhs.entries()) {
            const px = shieldPower(x), py = shieldPower(y);
            const ex = px * typeMul(x, effBossType), ey = py * typeMul(y, effBossType);
            const dRaw = py - px, dEff = ey - ex;
            const gain = value(rawPowers[a] + dRaw, effPowers[a] + dEff) + value(rawPowers[b] - dRaw, effPowers[b] - dEff)
              - value(rawPowers[a], effPowers[a]) - value(rawPowers[b], effPowers[b]);
            if (gain > best && fits(lhs.filter(m => m !== x), y) && fits(rhs.filter(m => m !== y), x)) {
              best = gain;
              swap = { a, b, i, j, dRaw, dEff };
            }
          }
        }
      }
      if (!swap) break;
      const { a, b, i, j, dRaw, dEff } = swap;
      [groups[a][i], groups[b][j]] = [groups[b][j], groups[a][i]];
      rawPowers[a] += dRaw;
      rawPowers[b] -= dRaw;
      effPowers[a] += dEff;
      effPowers[b] -= dEff;
    }
    return groups.filter(team => team.length).map(team => shieldAttack(team, boost, effBossType));
  }

  // Bloc boss rotation and staircase. Each tuple encodes level, rank, regular
  // blocks and rainbow blocks awarded on entering the step, and optional HP scale.
  const rotation = {
    143: ["body-slam", "crunch", "earthquake"],
    217: ["body-slam", "crunch", "close-combat"],
    463: ["body-slam", "power-whip", "earthquake"],
    631: ["fire-blast", "heat-wave", "crunch"],
    317: ["sludge-bomb", "gunk-shot", "earthquake"],
    89: ["gunk-shot", "sludge-bomb", "fire-blast"],
    518: ["psychic", "zen-headbutt", "hyper-voice"],
    321: ["hydro-pump", "water-spout", "earthquake"],
    71: ["power-whip", "leaf-blade", "sludge-bomb"],
    450: ["earthquake", "stone-edge", "crunch"],
    306: ["head-smash", "iron-tail", "earthquake"],
    604: ["wild-charge", "thunderbolt", "crunch"],
    473: ["icicle-crash", "earthquake", "ice-shard"],
    297: ["close-combat", "brick-break", "stone-edge"],
    214: ["megahorn", "close-combat", "stone-edge"],
    279: ["hurricane", "hydro-pump", "air-slash"]
  };
  const spread = new Set(["earthquake", "heat-wave", "hyper-voice", "water-spout"]);
  const flavors = ["atk", "def", "spa", "spd", "spe"];
  const validTasteSet = new Set([...flavors, "all"]);
  const endSteps = [6, 7, 8, 9, 10].map(rank => [100, rank, 2]);
  const weekday = [
    [50], [70, 0, 1], [85, 0, 2], [100, 0, 2], [100, 1, 3], [100, 2, 3],
    [100, 3, 4], [100, 4, 5], [100, 5, 0, 3], ...endSteps
  ];
  const weekend = [
    [50], [70, 0, 2], [78, 0, 0, 1, 0.3], [85, 0, 3], [92, 0, 0, 1, 0.3],
    [100, 0, 3], [100, 1, 4], [100, 1.5, 0, 1, 0.3], [100, 2, 4],
    [100, 2.5, 0, 1, 0.3], [100, 3, 5], [100, 4, 5], [100, 5, 0, 1], ...endSteps
  ];

  // Exact v0.6.332 step labels and rank metadata matching live a.BlocBoss.stepName / eqStep.
  const romanNumerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  function blocRoman(rank) {
    const idx = Math.floor(rank) - 1;
    if (idx < 0 || idx >= romanNumerals.length) return "";
    return romanNumerals[idx] + (rank % 1 ? "+" : "");
  }
  const isWeekendFlag = v => (typeof v === "string" ? v.trim().toLowerCase() === "all" : Boolean(v));
  function buildStepMeta(table, isWk) {
    let blocks = 0, rainbow = 0;
    return table.map(([level, rank = 0, count = 0, rb = 0, hpFactor = 1], step) => {
      blocks += count;
      rainbow += rb;
      const roman = rank ? blocRoman(rank) : "";
      const label = rank ? ("等阶" + roman) : ("Lv." + level);
      let eqStep = step;
      if (isWk) {
        eqStep = 0;
        for (let i = 0; i < weekday.length; i++) {
          const zRank = weekday[i][1] || 0;
          if (zRank < rank || (zRank === rank && weekday[i][0] <= level)) eqStep = i;
        }
      }
      return {
        step,
        isWeekend: isWk,
        label,
        level,
        rank,
        roman,
        hpFactor,
        isBonusBar: hpFactor < 1,
        blocks,
        rainbow,
        eqStep,
        maxStep: table.length - 1
      };
    });
  }
  const weekdayMeta = buildStepMeta(weekday, false);
  const weekendMeta = buildStepMeta(weekend, true);

  function blocRankInfo(stepIdx, isWeekend = false) {
    const isWk = isWeekendFlag(isWeekend);
    const meta = isWk ? weekendMeta : weekdayMeta;
    const raw = Number(stepIdx);
    const idx = Number.isFinite(raw) ? Math.max(0, Math.min(meta.length - 1, Math.floor(raw))) : 0;
    return { ...meta[idx] };
  }

  function blocStepLabel(stepIdx, isWeekend = false) {
    return blocRankInfo(stepIdx, isWeekend).label;
  }

  const stageCache = new Map();
  function blocStages(id, taste) {
    const key = id + "-" + taste;
    if (stageCache.has(key)) return stageCache.get(key);
    const info = resolveMonInfo(id);
    if (!info) return [];
    const base = info.b;
    const factor = bloc.BST / base.reduce((a, b) => a + b, 0);
    let blocks = 0, rainbow = 0;
    const stages = (taste === "all" ? weekend : weekday).map(([level, rank = 0, count = 0, rb = 0, hpFactor = 1]) => {
      const stat = i => Math.floor(2 * base[i] * factor * level / 100);
      const scale = rankRules.RANK_STAT ** rank;
      const hp = Math.round(Math.floor((stat(0) + level + 10) * scale) * bloc.HP_K * hpFactor);
      blocks += count;
      rainbow += rb;
      const stage = { level, rank, hp, blocks, rainbow };
      flavors.forEach((k, i) => { stage[k] = Math.floor((stat(i + 1) + 5) * scale * (taste === k ? 1 + bloc.LIKE : 1)); });
      return stage;
    });
    stageCache.set(key, stages);
    return stages;
  }

  function moveProfile(key, types, targets) {
    const mv = getMove(key) || { t: "normal", p: 0, c: "p" };
    const stat = mv.c === "s" ? "spa" : "atk";
    return {
      key, type: mv.t, power: mv.p, stat, vs: stat === "atk" ? "def" : "spd",
      stab: types.includes(mv.t) ? 1.5 : 1, eff: typeEff(mv.t, targets), area: spread.has(key)
    };
  }

  function blocMove(mon, bossId) {
    const dex = mon && resolveMonInfo(mon.id);
    const boss = resolveMonInfo(bossId);
    if (!dex || !boss) {
      const move = moveProfile("struggle", dex ? dex.t : ["normal"], boss ? boss.t : ["normal"]);
      move.power = 0;
      move.eff = Math.max(0.25, move.eff);
      return move;
    }
    const bossTypes = boss.t;
    const allowed = Array.isArray(mon.ban) && dex.m.some(([lv, k]) => lv <= mon.level && getMove(k)?.p > 0 && !mon.ban.includes(k));
    let choice, fallback, last, best = 0, top = 0;
    for (const [level, key] of dex.m) {
      if (level > mon.level || (allowed && mon.ban.includes(key))) continue;
      const mv = getMove(key);
      if (!mv) continue;
      last = key;
      if (mv.bl || mv.p <= 0) continue;
      const base = mv.c === "p" ? dex.b[1] : dex.b[3];
      const score = mv.p * mv.a / 100 * (dex.t.includes(mv.t) ? 1.5 : 1) * base;
      const effective = score * typeEff(mv.t, bossTypes);
      if (effective > best) { best = effective; choice = key; }
      if (score > top) { top = score; fallback = key; }
    }
    const move = moveProfile(choice || fallback || last || "struggle", dex.t, bossTypes);
    if (!fallback && last) move.power = 0;
    // Selection sees real immunities. Damage has a separate minimum multiplier.
    move.eff = Math.max(0.25, move.eff);
    return move;
  }

  const damageBase = (lv, power, atk, def) =>
    Math.floor(Math.floor(Math.floor(2 * lv / 5 + 2) * power * atk / Math.max(1, def)) / 50) + 2;

  function tasteMultFallback(taste, stat) {
    if (!taste || typeof taste !== "object") return 1;
    const upObj = taste.up || taste;
    const lv = Math.min(Math.max(Number(upObj[stat] || 0), 0), 25);
    const m = lv / 25;
    const up = 0.2 * (0.6 * (1 - (1 - m) * (1 - m)) + 0.4 * m);
    return 1 + up - (taste.h === stat ? 0.2 : 0);
  }

  // Resolve shiny stat bonus matching live v0.6.332 Game.shinyStat (Ea):
  // - FriendLend lent copies & non-owned bots use sb/100 (clamped to SHINY_DEX.MAX) when sb is present, else flat SHINY_STAT_BONUS (+10%).
  // - Owned copies preserve explicit shinyBonus (regional Shiny Dex), falling back to sb/100 if set, else undefined (computeStats defaults to +10%).
  function resolveShinyBonus(mon) {
    if (!mon || !mon.shiny || !canBeShiny(mon.id)) return 0;
    const maxBonus = modelData.SHINY_DEX?.MAX ?? 0.2;
    const hasSb = mon.sb != null && mon.sb !== "" && Number.isFinite(Number(mon.sb)) && Number(mon.sb) >= 0;
    if (mon.lent || mon.own === false) {
      return hasSb ? Math.min(maxBonus, Number(mon.sb) / 100) : combat.SHINY_STAT_BONUS;
    }
    if (mon.shinyBonus != null && Number.isFinite(Number(mon.shinyBonus))) {
      return Math.max(0, Math.min(maxBonus, Number(mon.shinyBonus)));
    }
    return hasSb ? Math.min(maxBonus, Number(mon.sb) / 100) : undefined;
  }

  function computeFallbackStats(mon, dex) {
    const b = dex && dex.b ? dex.b : [50, 50, 50, 50, 50, 50];
    const lv = Math.min(100, Math.max(1, mon.level || 100));
    const rawRank = Math.min(rankRules.RANK_MAX, Math.max(0, Math.floor(mon.rank || 0)));
    const resolvedBonus = resolveShinyBonus(mon);
    const bonus = mon.shiny && canBeShiny(mon.id) ? Math.max(0, Math.min(modelData.SHINY_DEX?.MAX ?? 0.2, resolvedBonus ?? combat.SHINY_STAT_BONUS)) : 0;
    const ia = (1 + bonus) * (mon.statMult || 1) * (rankRules.RANK_STAT ** rawRank);
    const hpBase = Math.floor((Math.floor(2 * b[0] * lv / 100) + lv + 10) * ia);
    const hpScale = Math.min(2.5, 1 + 1.5 * lv / 100);
    const keys = ["hp", "atk", "def", "spa", "spd", "spe"];
    const s = { hp: Math.floor(hpBase * hpScale * (mon.hpMult || 1)) };
    for (let i = 1; i <= 5; i++) {
      const k = keys[i];
      const tm = mon.taste ? tasteMultFallback(mon.taste, k) : (mon.tastePct && k === mon.tasteStat ? 1 + mon.tastePct : 1);
      s[k] = Math.floor((Math.floor(2 * b[i] * lv / 100) + 5) * ia * tm);
    }
    return s;
  }

  // Unlike normal battle, initial offsets depend on position, not the speed stat.
  // Non-owned / FriendLend lent copies honor lender sb/100 when present, else flat SHINY_STAT_BONUS (+10%).
  function blocMember(mon, bossId) {
    const shinyBonus = resolveShinyBonus(mon);
    const dex = resolveMonInfo(mon.id);
    const boss = resolveMonInfo(bossId);
    const spec = { ...mon, shiny: Boolean(mon.shiny) && canBeShiny(mon.id), shinyBonus, hpMult: combat.HP_BOOST };
    const stats = monInfo(mon.id) ? computeStats(spec) : computeFallbackStats(spec, dex);
    const move = blocMove(mon, bossId);
    const monTypes = dex ? dex.t : ["normal"];
    const bossTypes = boss ? boss.t : ["normal"];
    const attacks = (rotation[bossId] || []).map(key => moveProfile(key, bossTypes, monTypes));
    return { mon, stats, move, attacks };
  }

  // Sort by expected damage per hit at R3 under the actual boss taste, with a survival
  // adjustment for the three attacks in rotation. Supports both (mons, bosses, linkTo, taste)
  // and (pool, id, taste) call signatures.
  function selectBlocTeam(mons, bosses, linkTo, taste) {
    const bossList = Array.isArray(bosses) ? bosses : (bosses != null ? [bosses] : []);
    let resolvedLink = linkTo;
    let resolvedTaste = taste;
    if (resolvedTaste === undefined && typeof linkTo === "string" && validTasteSet.has(linkTo.trim().toLowerCase())) {
      resolvedTaste = linkTo.trim().toLowerCase();
      resolvedLink = null;
    } else if (typeof resolvedTaste === "string") {
      const t = resolvedTaste.trim().toLowerCase();
      resolvedTaste = validTasteSet.has(t) ? t : null;
    } else {
      resolvedTaste = null;
    }
    const effectiveTaste = resolvedTaste || "atk";
    const speedRiskMult = effectiveTaste === "spe" ? (1 + bloc.LIKE) : 1;
    const scored = [];
    for (const mon of mons) {
      const region = mon.reg === "kanto2" ? "johto" : mon.reg || "kanto";
      if (!mon || mon.activity || !resolveMonInfo(mon.id) || (resolvedLink && region === resolvedLink)) continue;
      let score = 0;
      for (const id of bossList) {
        if (!resolveMonInfo(id) || !rotation[id]) continue;
        const { stats, move, attacks } = blocMember(mon, id);
        const stages = blocStages(id, effectiveTaste);
        const stage = stages.find(s => s.rank === 3) || stages[Math.min(10, stages.length - 1)];
        const hit = damageBase(mon.level, move.power, stats[move.stat], stage[move.vs]) * move.stab * move.eff;
        const risk = attacks.reduce((total, mv) =>
          total + damageBase(stage.level, mv.power, stage[mv.stat], stats[mv.vs]) * mv.stab * mv.eff * (mv.area ? bloc.SPREAD_X : 1 / bloc.TEAM), 0) * speedRiskMult;
        score += hit * Math.min(1, Math.sqrt(stats.hp / Math.max(1, 10 * risk)));
      }
      scored.push({ mon, score });
    }
    const team = [];
    for (const { mon } of scored.sort((a, b) => b.score - a.score)) {
      if (fits(team, mon)) team.push(mon);
      if (team.length === bloc.TEAM) break;
    }
    return team;
  }

  // FNV-1a and Park–Miller make a given date and UID sequence reproducible.
  function blocFnv(str) {
    let hash = 2166136261;
    for (const ch of str) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    return hash >>> 0;
  }

  function blocSeed(day, team, run = 1) {
    return blocFnv(day + "|" + team.map(mon => mon.uid).join(",") + (run > 1 ? "|" + run : ""));
  }

  // Weekend multi-flavor block rewards rotate across the 5 flavors starting at blocFnv("blocall|" + day) % 5.
  function blocWeekendColors(blocks, day) {
    const counts = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    const r0 = blocFnv("blocall|" + day) % 5;
    for (let j = 0; j < blocks; j++) counts[flavors[(r0 + j) % 5]]++;
    return counts;
  }

  function simulateBloc(team, id, taste, seed, day) {
    const members = team.map(mon => blocMember(mon, id));
    const stages = blocStages(id, taste);
    const critChance = 1 / 16; // Live client a.BlocBoss hardcodes se() < 1/16 (differs from normal combat CRIT_CHANCE 1/24)
    let state = seed % 2147483647 || 1;
    const random = () => (state = state * 16807 % 2147483647) / 2147483647;
    const roll = () => 0.85 + 0.15 * random();
    const interval = bloc.BOSS_S / (taste === "spe" ? 1 + bloc.LIKE : 1);
    let nextBoss = interval, index = Math.floor(random() * 3);
    let step = 0, left = stages[0].hp, damage = 0;
    const slotDmg = new Float64Array(team.length);
    const players = members.map(({ stats }, slot) => ({
      hp: stats.hp, normal: 0.3 + slot * bloc.HIT_S / team.length, special: bloc.SPECIAL_S * (0.35 + 0.65 * slot / team.length)
    }));
    const alive = players.map((_, slot) => slot);
    while (alive.length) {
      let time = nextBoss, slot = -1, special = false;
      for (const i of alive) {
        const p = players[i];
        if (p.special < time) { time = p.special; slot = i; special = true; }
        if (p.normal < time) { time = p.normal; slot = i; special = false; }
      }
      if (time >= bloc.RIPOSTE_S) break;
      const stage = stages[step];
      if (slot === -1) {
        const key = index++ % 3;
        const aoe = members[0].attacks[key].area;
        const targets = aoe ? alive.slice() : [alive[Math.floor(random() * alive.length)]];
        for (const i of targets) {
          const { attacks, stats } = members[i];
          const mv = attacks[key];
          const hit = damageBase(stage.level, mv.power, stage[mv.stat], stats[mv.vs]);
          players[i].hp -= Math.round(hit * mv.stab * mv.eff * roll() * (aoe ? bloc.SPREAD_X : 1) * bloc.BOSS_K);
          if (players[i].hp <= 0) alive.splice(alive.indexOf(i), 1);
        }
        nextBoss += interval;
      } else {
        const { mon, move, stats } = members[slot];
        const hit = damageBase(Math.min(100, mon.level), move.power, stats[move.stat], stage[move.vs]);
        const crit = random() < critChance;
        const dealt = Math.round(hit * move.stab * move.eff * roll() * (crit ? 1.5 : 1) * (special ? bloc.SPECIAL_X : 1) * bloc.TEAM_K);
        damage += dealt;
        slotDmg[slot] += dealt;
        left -= dealt;
        while (left <= 0 && step + 1 < stages.length) left += stages[++step].hp;
        const p = players[slot];
        if (special) {
          p.special += bloc.SPECIAL_S;
          p.normal = Math.max(p.normal, time + 1);
        } else p.normal += bloc.HIT_S * (0.92 + 0.16 * random());
      }
    }
    let remHp = 0, maxHp = 0;
    for (let i = 0; i < players.length; i++) {
      remHp += Math.max(0, players[i].hp);
      maxHp += Math.max(1, members[i].stats.hp);
    }
    const dmgShares = Array.from(slotDmg, (d) => (damage > 0 ? Number((d / damage).toFixed(4)) : 0));
    const dmgPcts = dmgShares.map((s) => Math.round(s * 100));
    const avgHpPct = Number(((remHp / Math.max(1, maxHp)) * 100).toFixed(1));
    const stepLabel = blocStepLabel(step, taste === "all");
    const out = { step, damage, rainbow: stages[step].rainbow, blocks: stages[step].blocks, survivors: alive.length };
    if (day != null && taste === "all") out.colors = blocWeekendColors(stages[step].blocks, day);
    // Attach extended diagnostics & display label as non-enumerable own properties so
    // callers can read out.stepLabel / out.dmgPcts / out.avgHpPct directly while keeping
    // strict 5-key deepEqual compatibility with Pokecatch-guide/tests/raid.test.js.
    Object.defineProperties(out, {
      stepLabel: { value: stepLabel, enumerable: false, writable: true, configurable: true },
      dmgShares: { value: dmgShares, enumerable: false, writable: true, configurable: true },
      dmgPcts: { value: dmgPcts, enumerable: false, writable: true, configurable: true },
      avgHpPct: { value: avgHpPct, enumerable: false, writable: true, configurable: true }
    });
    return out;
  }

  // Run `runs` deterministic seeds via simulateBloc to report realistic multi-seed expectations
  // plus a conservative P20 floor alongside the exact primary-seed run1 outcome.
  function blocSummaryStats(team, id, taste, day, runs = 16, opts = {}) {
    const rawTaste = typeof taste === "string" ? taste.trim().toLowerCase() : "";
    const effectiveTaste = validTasteSet.has(rawTaste) ? rawTaste : "atk";
    const isWk = effectiveTaste === "all";
    const totalRuns = Math.max(1, Math.floor(Number(runs) || 16));
    const squad = Array.isArray(team) ? team : [];
    if (!squad.length || !resolveMonInfo(id) || !rotation[id]) {
      const zeroLabel = blocStepLabel(0, isWk);
      return {
        runs: 0,
        isWeekend: isWk,
        meanStep: 0,
        stepLabel: zeroLabel,
        p20Step: 0,
        p20StepLabel: zeroLabel,
        minStep: 0,
        maxStep: 0,
        meanBlocks: 0,
        p20Blocks: 0,
        meanRainbow: 0,
        p20Rainbow: 0,
        meanDamage: 0,
        meanSurvivors: 0,
        avgHpPct: 0,
        dmgPcts: [],
        run1: null
      };
    }
    const dayStr = day != null ? String(day) : "";
    const opt = opts && typeof opts === "object" ? opts : {};
    const primaryRun = Math.max(1, Math.floor(Number(opt.run) || 1));
    const seedTeam = Array.isArray(opt.seedTeam) && opt.seedTeam.length === squad.length ? opt.seedTeam : squad;
    const steps = [];
    const blocksList = [];
    const rainbowList = [];
    const sumShares = new Float64Array(squad.length);
    let sumStep = 0, sumBlocks = 0, sumRainbow = 0, sumDamage = 0, sumSurvivors = 0, sumAvgHpPct = 0;
    let first = null;
    for (let i = 0; i < totalRuns; i++) {
      const seed = (i === 0 && opt.seed != null)
        ? Number(opt.seed)
        : blocSeed(dayStr, seedTeam, primaryRun + i);
      const res = simulateBloc(squad, id, effectiveTaste, seed, day);
      if (i === 0) {
        first = {
          step: res.step,
          stepLabel: res.stepLabel,
          damage: res.damage,
          rainbow: res.rainbow,
          blocks: res.blocks,
          survivors: res.survivors,
          dmgShares: res.dmgShares,
          dmgPcts: res.dmgPcts,
          avgHpPct: res.avgHpPct
        };
        if (res.colors) first.colors = res.colors;
      }
      steps.push(res.step);
      blocksList.push(res.blocks);
      rainbowList.push(res.rainbow);
      sumStep += res.step;
      sumBlocks += res.blocks;
      sumRainbow += res.rainbow;
      sumDamage += res.damage;
      sumSurvivors += res.survivors;
      sumAvgHpPct += res.avgHpPct;
      const shares = res.dmgShares || [];
      for (let s = 0; s < squad.length; s++) sumShares[s] += shares[s] || 0;
    }
    steps.sort((a, b) => a - b);
    blocksList.sort((a, b) => a - b);
    rainbowList.sort((a, b) => a - b);
    const p20Idx = Math.floor((totalRuns - 1) * 0.2);
    const meanStep = Number((sumStep / totalRuns).toFixed(2));
    const p20Step = steps[p20Idx];
    const stepLabel = blocStepLabel(Math.round(meanStep), isWk);
    const p20StepLabel = blocStepLabel(p20Step, isWk);
    const dmgPcts = Array.from(sumShares, s => Math.round((s / totalRuns) * 100));
    return {
      runs: totalRuns,
      isWeekend: isWk,
      meanStep,
      stepLabel,
      p20Step,
      p20StepLabel,
      minStep: steps[0],
      maxStep: steps[totalRuns - 1],
      meanBlocks: Number((sumBlocks / totalRuns).toFixed(1)),
      p20Blocks: blocksList[p20Idx],
      meanRainbow: Number((sumRainbow / totalRuns).toFixed(2)),
      p20Rainbow: rainbowList[p20Idx],
      meanDamage: Math.round(sumDamage / totalRuns),
      meanSurvivors: Number((sumSurvivors / totalRuns).toFixed(1)),
      avgHpPct: Number((sumAvgHpPct / totalRuns).toFixed(1)),
      dmgPcts,
      run1: first
    };
  }

  function blocAverage(team, bosses, tastes, repeats, day) {
    let n = 0, nColors = 0, step = 0, rainbow = 0, blocks = 0;
    const colors = day != null ? { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } : null;
    for (const id of bosses) for (const taste of tastes) {
      for (let i = 0; i < repeats; i++) {
        const result = simulateBloc(team, id, taste, blocSeed(id + "-" + taste + "-" + i, team), day);
        step += result.step;
        rainbow += result.rainbow;
        blocks += result.blocks;
        if (result.colors) {
          for (const k of flavors) colors[k] += result.colors[k];
          nColors++;
        }
        n++;
      }
    }
    const out = { n, step: step / n, rainbow: rainbow / n, blocks: blocks / n };
    if (colors && nColors) {
      out.colors = Object.fromEntries(flavors.map(k => [k, colors[k] / nColors]));
    }
    return out;
  }

  const api = {
    fits,
    isArceus,
    strongTypes,
    typeMul,
    shieldPower,
    shieldAttack,
    shieldPlan,
    flavors,
    blocStepLabel,
    blocRankInfo,
    blocMove,
    blocStages,
    blocFnv,
    blocSeed,
    blocWeekendColors,
    selectBlocTeam,
    simulateBloc,
    blocSummaryStats,
    blocAverage
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.POKECATCH_RAID_MODEL = api;
})(typeof window !== "undefined" ? window : globalThis);
