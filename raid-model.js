// Formula projections for World Boss and Bloc Boss. The browser supplies the same
// stat, type and move tables as the other calculators. No account or network access.
(function (root) {
  "use strict";
  const engine = root.POKECATCH_SIM_ENGINE || (typeof require === "function" && require("./sim-engine.js"));
  const { monInfo, getMove, computeStats, typeEff } = engine;
  const { WORLDBOSS: world, BLOC_BOSS: bloc, UNDERGROUND: rankRules, combat, mega } = root.POKECATCH_MODEL || require("./model-data.js");
  const megaIds = new Set(mega);
  const singleForms = new Set([386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720]);
  function group(mon) {
    if (megaIds.has(mon.id)) return "mega";
    const base = mon.id > 1000 ? Math.floor(mon.id / 100) : mon.id;
    return singleForms.has(base) ? base : (mon.shiny ? "s" : "n") + mon.id;
  }

  function fits(team, mon) {
    return team.every(other => group(other) !== group(mon) &&
      !(mon.uid != null && mon.uid === other.uid) &&
      !((mon.id === 64601 && other.id === 644) || (mon.id === 644 && other.id === 64601) ||
        (mon.id === 64602 && other.id === 643) || (mon.id === 643 && other.id === 64602)));
  }

  const canBeShiny = id => (typeof engine.canBeShiny === "function" ? engine.canBeShiny(id) : Number(id) !== 90225);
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
    const types = monInfo(mon.id)?.t;
    if (!Array.isArray(types)) return 1;
    const bonus = world.TYPE_BONUS ?? 1.5;
    return types.some(t => typeEff(t, [bt]) > 1) ? bonus : 1;
  };

  // Shield power deliberately excludes tastes and the regional shiny dex (fixed +10% for any shiny incl. Shiny Legendaries).
  function shieldPower(mon) {
    const base = mon && monInfo(mon.id)?.b;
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
    return { team, power, duration, damage: damage(1), low: damage(1 - world.SPREAD), high: damage(1 + world.SPREAD) };
  }

  function shieldPlan(roster, boost = 1, bossType = null, remainingWaves = world.PER_DAY) {
    const groupCount = Math.max(0, Math.min(world.PER_DAY, Math.floor(Number(remainingWaves ?? world.PER_DAY) || 0)));
    if (!groupCount) return [];
    const used = new Set();
    const sorted = roster.filter(mon => {
      if (!mon || mon.activity || isArceus(mon.id)) return false;
      if (mon.uid != null && used.has(mon.uid)) return false;
      used.add(mon.uid);
      return monInfo(mon.id);
    }).sort((a, b) => (shieldPower(b) * typeMul(b, bossType) - shieldPower(a) * typeMul(a, bossType)) || (shieldPower(b) - shieldPower(a)));
    const groups = Array.from({ length: groupCount }, () => []);
    for (const mon of sorted) {
      const free = groups.find(team => team.length < world.TEAM && fits(team, mon));
      if (free) free.push(mon);
      if (groups.every(team => team.length === world.TEAM)) break;
    }
    // Trade members between teams around the 80 s cap. A local improvement
    // preserves every individual and never lowers the unrounded total.
    const value = (rawP, effP) => effP * seconds(rawP);
    const rawPowers = groups.map(team => team.reduce((s, m) => s + shieldPower(m), 0));
    const effPowers = groups.map(team => team.reduce((s, m) => s + shieldPower(m) * typeMul(m, bossType), 0));
    for (let pass = 0; pass < groupCount * world.TEAM; pass++) {
      let swap = null;
      let best = 1e-6;
      for (let a = 0; a < groups.length; a++) {
        for (let b = a + 1; b < groups.length; b++) {
          const lhs = groups[a], rhs = groups[b];
          for (const [i, x] of lhs.entries()) for (const [j, y] of rhs.entries()) {
            const px = shieldPower(x), py = shieldPower(y);
            const ex = px * typeMul(x, bossType), ey = py * typeMul(y, bossType);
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
    return groups.filter(team => team.length).map(team => shieldAttack(team, boost, bossType));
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
  const stageCache = new Map();
  function blocStages(id, taste) {
    const key = id + "-" + taste;
    if (stageCache.has(key)) return stageCache.get(key);
    const base = monInfo(id).b;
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
    const mv = getMove(key);
    const stat = mv.c === "s" ? "spa" : "atk";
    return {
      key, type: mv.t, power: mv.p, stat, vs: stat === "atk" ? "def" : "spd",
      stab: types.includes(mv.t) ? 1.5 : 1, eff: typeEff(mv.t, targets), area: spread.has(key)
    };
  }

  function blocMove(mon, bossId) {
    const dex = monInfo(mon.id);
    const bossTypes = monInfo(bossId).t;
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

  // Unlike normal battle, initial offsets depend on position, not the speed stat.
  // Non-owned raid bots (own === false) receive the flat shiny bonus instead of regional shiny dex.
  function blocMember(mon, bossId) {
    const shinyBonus = mon.own === false ? combat.SHINY_STAT_BONUS : mon.shinyBonus;
    const stats = computeStats({ ...mon, shinyBonus, hpMult: combat.HP_BOOST });
    const move = blocMove(mon, bossId);
    const attacks = rotation[bossId].map(key => moveProfile(key, monInfo(bossId).t, monInfo(mon.id).t));
    return { mon, stats, move, attacks };
  }

  // Sort by expected damage per hit at R3, with a survival adjustment for
  // the three attacks in rotation. This only proposes a team for simulation.
  function selectBlocTeam(mons, bosses, linkTo) {
    const scored = [];
    for (const mon of mons) {
      const region = mon.reg === "kanto2" ? "johto" : mon.reg || "kanto";
      if (mon.activity || !monInfo(mon.id) || region === linkTo) continue;
      let score = 0;
      for (const id of bosses) {
        const { stats, move, attacks } = blocMember(mon, id);
        const stage = blocStages(id, "all")[10];
        const hit = damageBase(mon.level, move.power, stats[move.stat], stage[move.vs]) * move.stab * move.eff;
        const risk = attacks.reduce((total, mv) =>
          total + damageBase(stage.level, mv.power, stage[mv.stat], stats[mv.vs]) * mv.stab * mv.eff * (mv.area ? bloc.SPREAD_X : 1 / bloc.TEAM), 0);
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
        left -= dealt;
        while (left <= 0 && step + 1 < stages.length) left += stages[++step].hp;
        const p = players[slot];
        if (special) {
          p.special += bloc.SPECIAL_S;
          p.normal = Math.max(p.normal, time + 1);
        } else p.normal += bloc.HIT_S * (0.92 + 0.16 * random());
      }
    }
    const out = { step, damage, rainbow: stages[step].rainbow, blocks: stages[step].blocks, survivors: alive.length };
    if (day != null && taste === "all") out.colors = blocWeekendColors(stages[step].blocks, day);
    return out;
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

  const api = { fits, isArceus, strongTypes, typeMul, shieldPower, shieldAttack, shieldPlan, flavors, blocMove, blocStages, blocFnv, blocSeed, blocWeekendColors, selectBlocTeam, simulateBloc, blocAverage };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.POKECATCH_RAID_MODEL = api;
})(typeof window !== "undefined" ? window : globalThis);
