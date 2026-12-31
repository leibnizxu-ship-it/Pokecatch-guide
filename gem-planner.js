/* PokéCatch 双属性宝石二分图协调分配与最小合成规划引擎
 * Ported & refined from 树大哥改版 src/gem-plan.js for Pokecatch-guide (v0.6.292).
 *
 * Rules strictly enforced:
 * - Upgrading to rank k (1..5) requires k gems of any of the Pokémon's own types at its rarity tier.
 * - GEM_FUSE = 3, GEM_FUSE_TOP = 2: only tier 0->1 (Common->Uncommon) and tier 1->2 (Uncommon->Rare)
 *   can be fused 3:1. Legendary (tier 3) and Supreme (tier 4) gems can NEVER be fused.
 * - 3-strategy best-of-3 bipartite augmenting-path allocator: 'order', 'native', 'preserve'.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.POKECATCH_GEM_PLANNER = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const TIERS = Object.freeze(["普通", "罕见", "稀有", "传说", "至尊"]);
  const GEM_PRICE = Object.freeze([100, 170, 340, 1000, 5000]);
  const GEODE_UP = Object.freeze([0.1, 0.06, 0.03]);
  const GEM_FUSE = 3;
  const GEM_FUSE_TOP = 2; // Max fusable target tier: Rare (2). NEVER fuse into Legendary (3) or Supreme (4).
  const RANK_MAX = 5;

  function keyTier(k) {
    const idx = String(k).indexOf(":");
    return idx >= 0 ? Math.max(0, Math.floor(Number(String(k).slice(idx + 1)) || 0)) : 0;
  }

  function keyType(k) {
    const idx = String(k).indexOf(":");
    return idx >= 0 ? String(k).slice(0, idx) : String(k);
  }

  /**
   * Recursive GEODE_UP expected shard value per geode tier (0..4):
   * V[t] = (1 - u_t) * (0.5 * GEM_PRICE[t]) + u_t * V[t+1]
   * Returns [54.07, 90.69, 179.9, 500, 2500] under standard v0.6.292 constants.
   */
  function geodeShardValues(opts) {
    const prices = Array.isArray(opts?.gemPrice) && opts.gemPrice.length >= 5 ? opts.gemPrice : GEM_PRICE;
    const up = Array.isArray(opts?.geodeUp) && opts.geodeUp.length >= 3 ? opts.geodeUp : GEODE_UP;
    const discount = Number.isFinite(opts?.discount) ? opts.discount : 0.5;
    const vals = new Array(5).fill(0);
    vals[4] = prices[4] * discount;
    vals[3] = prices[3] * discount;
    for (let t = 2; t >= 0; t--) {
      const u = Math.max(0, Math.min(1, Number(up[t]) || 0));
      vals[t] = (1 - u) * (prices[t] * discount) + u * vals[t + 1];
    }
    return vals.map((v) => Math.round(v * 100) / 100);
  }

  /**
   * Gems needed to upgrade from `rank` according to `goal` ('max' or 'next').
   */
  function needOf(rank, goal, rankMax) {
    const r = Math.max(0, Math.floor(Number(rank) || 0));
    const maxR = Math.max(1, Math.min(9, Math.floor(Number(rankMax) || RANK_MAX)));
    if (r >= maxR) return 0;
    if (goal === "next") return r + 1;
    let total = 0;
    for (let k = r + 1; k <= maxR; k++) total += k;
    return total;
  }

  function extractInventory(saveOrInventory) {
    const out = {};
    if (!saveOrInventory || typeof saveOrInventory !== "object") return out;
    let src = saveOrInventory;
    if (saveOrInventory.under && typeof saveOrInventory.under === "object" && saveOrInventory.under.gems) {
      src = saveOrInventory.under.gems;
    } else if (saveOrInventory.underGems && typeof saveOrInventory.underGems === "object") {
      src = saveOrInventory.underGems;
    }
    for (const [k, v] of Object.entries(src)) {
      if (String(k).indexOf(":") < 0) continue;
      const n = Math.floor(Number(v) || 0);
      if (n > 0) out[k] = n;
    }
    return out;
  }

  function normalizeTargets(targets, cfg) {
    if (!Array.isArray(targets)) return [];
    const out = [];
    for (let i = 0; i < targets.length; i++) {
      const raw = targets[i];
      if (!raw || typeof raw !== "object") continue;
      const tier = Math.max(0, Math.min(TIERS.length - 1, Math.floor(Number(raw.tier) || 0)));
      const rank = Math.max(0, Math.floor(Number(raw.rank) || 0));
      const types = [...new Set(
        (Array.isArray(raw.types) ? raw.types : [])
          .map((t) => String(t || "").trim().toLowerCase())
          .filter(Boolean)
      )];
      const keys = Array.isArray(raw.keys) && raw.keys.length
        ? [...new Set(raw.keys.map(String))]
        : types.map((ty) => `${ty}:${tier}`);
      if (!keys.length) continue;
      const explicitNeed = raw.need != null && Number.isFinite(Number(raw.need))
        ? Math.max(0, Math.floor(Number(raw.need)))
        : null;
      const need = explicitNeed != null ? explicitNeed : needOf(rank, cfg.goal, cfg.rankMax);
      out.push({
        uid: raw.uid != null ? String(raw.uid) : `t_${i}`,
        id: raw.id != null ? Number(raw.id) : null,
        name: raw.name != null ? String(raw.name) : (raw.id != null ? `#${raw.id}` : `Target ${i + 1}`),
        shiny: Boolean(raw.shiny),
        legend: Boolean(raw.legend),
        where: raw.where ? String(raw.where) : "",
        level: Math.max(1, Math.floor(Number(raw.level) || 100)),
        rank,
        tier,
        types: types.length ? types : [...new Set(keys.map(keyType))],
        keys,
        need,
        order: i
      });
    }
    return out;
  }

  /**
   * Bipartite augmenting-path allocator within a single rarity tier.
   * Reassigns dual-type targets along augmenting paths without reducing any already-assigned count.
   */
  function distributeTier(list, pool, strategy, higherTypes) {
    const allocated = new Map();
    const free = (k) => (pool[k]?.own || 0) + (pool[k]?.fused || 0) - (allocated.get(k) || 0);
    const orders = list.map((t) => ({
      keys: [...new Set(t.keys)],
      need: t.need,
      pay: {}
    }));
    const assign = (r, k, amount) => {
      r.pay[k] = (r.pay[k] || 0) + amount;
      if (r.pay[k] <= 0) delete r.pay[k];
      allocated.set(k, (allocated.get(k) || 0) + amount);
    };
    const priority = (k) => {
      const ownLeft = Math.max(0, (pool[k]?.own || 0) - (allocated.get(k) || 0));
      const unneededHigher = !higherTypes.has(keyType(k));
      return free(k) +
        (strategy === "native" && ownLeft > 0 ? 1e5 : 0) +
        (strategy === "preserve" && unneededHigher ? 1e5 : 0);
    };

    function augment(r, seen) {
      const keys = r.keys.filter((k) => !seen.has(k)).sort((a, b) => priority(b) - priority(a));
      for (const k of keys) {
        if (free(k) > 0) {
          assign(r, k, 1);
          return true;
        }
      }
      for (const k of keys) {
        if (seen.has(k)) continue;
        seen.add(k);
        for (const old of orders) {
          if (old === r || !old.pay[k]) continue;
          if (augment(old, seen)) {
            assign(old, k, -1);
            assign(r, k, 1);
            return true;
          }
        }
      }
      return false;
    }

    for (const r of orders) {
      for (let j = 0; j < r.need; j++) {
        if (!augment(r, new Set())) break;
      }
    }
    return orders.map((x) => x.pay);
  }

  /**
   * Back-calculates minimal bottom-up fusion steps strictly capped at `top` (<= GEM_FUSE_TOP = 2).
   * Returns [{ type, fromTier, toTier, from, to, count, consumed }].
   */
  function recipesFor(rows, inv, fuseRatio, topTier) {
    const maxFuseTier = Math.min(GEM_FUSE_TOP, Math.max(0, topTier));
    const need = {};
    for (const r of rows) {
      for (const [k, n] of Object.entries(r.taken)) {
        need[k] = (need[k] || 0) + n;
      }
    }
    const steps = [];
    for (let tier = maxFuseTier; tier > 0; tier--) {
      for (const k of Object.keys(need)) {
        if (keyTier(k) !== tier) continue;
        const n = Math.max(0, need[k] - Math.max(0, Math.floor(Number(inv[k]) || 0)));
        if (!n) continue;
        const type = keyType(k);
        const fromTier = tier - 1;
        const from = `${type}:${fromTier}`;
        const consumed = n * fuseRatio;
        steps.push({
          type,
          fromTier,
          toTier: tier,
          from,
          to: k,
          count: n,
          consumed
        });
        need[from] = (need[from] || 0) + consumed;
      }
    }
    return steps.reverse();
  }

  function allocateStrategy(inv, picked, cfg, strategy) {
    const mode = cfg.fuseMode;
    const allowedPools = cfg.allowedPools;
    const canFuse = (type, next) => {
      if (mode === "off") return false;
      if (next > cfg.top || next > GEM_FUSE_TOP) return false;
      if (allowedPools && allowedPools[next]) {
        return allowedPools[next].includes(`${type}:${next}`);
      }
      return true;
    };

    const pool = {};
    for (const [k, v] of Object.entries(inv)) {
      const n = Math.floor(Number(v) || 0);
      if (n > 0) pool[k] = { own: n, fused: 0 };
    }

    const spent = {};
    const rows = [];
    let carry = null;
    const leftovers = { ...inv };

    for (let tier = 0; tier < TIERS.length; tier++) {
      if (carry) {
        for (const [k, amt] of Object.entries(carry)) {
          const p = pool[k] || (pool[k] = { own: 0, fused: 0 });
          p.fused += amt;
        }
      }
      const list = picked.filter((x) => x.tier === tier);
      const futureTypes = new Set(
        picked
          .filter((x) => x.tier > tier && x.tier <= cfg.top && x.need > 0)
          .flatMap((x) => x.types)
      );
      const planned = strategy === "order" ? null : distributeTier(list, pool, strategy, futureTypes);

      for (let index = 0; index < list.length; index++) {
        const t = list[index];
        const need = t.need;
        const avail = (k) => {
          const p = pool[k];
          return p ? p.own + p.fused : 0;
        };
        const have = t.keys.reduce((acc, k) => acc + avail(k), 0);
        let left = need;
        let fusedUsed = 0;
        let ownUsed = 0;
        const taken = {};
        const srcLeft = {};
        for (const k of t.keys) srcLeft[k] = avail(k);

        const keyOrder = t.keys.slice().sort((a, b) => avail(b) - avail(a));
        for (const k of keyOrder) {
          if (left <= 0) break;
          const p = pool[k];
          if (!p) continue;
          const total = p.own + p.fused;
          if (total <= 0) continue;
          const cap = planned ? (planned[index][k] || 0) : left;
          const take = Math.min(left, total, cap);
          if (take <= 0) continue;
          const ownTake = Math.min(take, p.own);
          const fuseTake = take - ownTake;
          p.own -= ownTake;
          p.fused -= fuseTake;
          ownUsed += ownTake;
          fusedUsed += fuseTake;
          taken[k] = (taken[k] || 0) + take;
          (spent[k] = spent[k] || []).push({ uid: t.uid, n: take });
          left -= take;
        }

        const unitPrice = GEM_PRICE[tier] || 0;
        rows.push({
          uid: t.uid,
          id: t.id,
          name: t.name,
          shiny: t.shiny,
          legend: t.legend,
          where: t.where,
          level: t.level,
          rank: t.rank,
          tier,
          tierName: TIERS[tier],
          types: t.types,
          keys: t.keys,
          order: t.order,
          need,
          have,
          used: need - left,
          short: left,
          deficit: left,
          shardCost: tier < 4 ? left * unitPrice : null,
          buyable: tier < 4,
          taken,
          ownUsed,
          fusedUsed,
          srcLeft
        });
      }

      carry = null;
      const next = tier + 1;
      if (mode !== "off" && next <= cfg.top && next <= GEM_FUSE_TOP) {
        carry = {};
        for (const k of Object.keys(pool)) {
          if (keyTier(k) !== tier || !canFuse(keyType(k), next)) continue;
          const p = pool[k];
          const rest = p.own + p.fused;
          const n = Math.floor(rest / cfg.fuse);
          if (n <= 0) continue;
          let cut = n * cfg.fuse;
          const fromFused = Math.min(cut, p.fused);
          p.fused -= fromFused;
          cut -= fromFused;
          p.own -= cut;
          const to = `${keyType(k)}:${next}`;
          carry[to] = (carry[to] || 0) + n;
        }
      }
    }

    rows.sort((a, b) => a.order - b.order);
    const totalNeed = rows.reduce((n, r) => n + r.need, 0);
    const totalUsed = rows.reduce((n, r) => n + r.used, 0);
    const totalShort = rows.reduce((n, r) => n + r.short, 0);
    const totalShardCost = rows.reduce((n, r) => n + (r.shardCost ?? 0), 0);
    const supremeMissing = rows.reduce((n, r) => n + (r.buyable ? 0 : r.short), 0);
    const satisfiedCount = rows.filter((r) => r.short === 0).length;
    const recipes = mode === "off" ? [] : recipesFor(rows, inv, cfg.fuse, cfg.top);
    // Only the minimal recipes are executed. Virtual carry must not create inventory.
    for (const { from, to, consumed, count } of recipes) {
      leftovers[from] -= consumed;
      leftovers[to] = (leftovers[to] || 0) + count;
    }
    for (const row of rows) {
      for (const [key, n] of Object.entries(row.taken)) leftovers[key] -= n;
    }
    const totalFuseConsumed = recipes.reduce((acc, step) => acc + step.consumed, 0);

    return {
      ok: true,
      goal: cfg.goal,
      fuseMode: mode,
      strategy,
      rows,
      recipes,
      leftovers,
      inv,
      totalNeed,
      totalUsed,
      totalShort,
      totalDeficit: totalShort,
      totalShardCost,
      supremeMissing,
      satisfiedCount,
      totalFuseConsumed,
      rankMax: cfg.rankMax,
      fuse: cfg.fuse,
      top: cfg.top
    };
  }

  /**
   * Main entry point: runs best-of-3 ('order', 'native', 'preserve') bipartite gem allocation
   * unless a specific strategy is forced via opts.allocation.
   */
  function planGems(saveOrInventory, targets, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const cfg = {
      goal: o.goal === "next" ? "next" : "max",
      fuseMode: o.fuseMode === "off" ? "off" : "leftover",
      allocation: o.allocation || "smart",
      rankMax: Math.max(1, Math.min(9, Math.floor(Number(o.rankMax) || RANK_MAX))),
      fuse: Math.max(2, Math.floor(Number(o.fuse) || GEM_FUSE)),
      // Strictly enforce GEM_FUSE_TOP = 2 (NEVER fuse into Legendary tier 3 or Supreme tier 4)
      top: Math.max(0, Math.min(GEM_FUSE_TOP, Math.floor(o.top == null ? GEM_FUSE_TOP : Number(o.top)))),
      allowedPools: o.allowedPools || null
    };

    const inv = extractInventory(saveOrInventory);
    const picked = normalizeTargets(targets, cfg);

    if (!picked.length) {
      return {
        ok: true,
        goal: cfg.goal,
        fuseMode: cfg.fuseMode,
        strategy: cfg.allocation === "smart" ? "order" : cfg.allocation,
        rows: [],
        recipes: [],
        leftovers: { ...inv },
        inv,
        totalNeed: 0,
        totalUsed: 0,
        totalShort: 0,
        totalDeficit: 0,
        totalShardCost: 0,
        supremeMissing: 0,
        satisfiedCount: 0,
        totalFuseConsumed: 0,
        saved: 0,
        savedShards: 0,
        savedGems: 0,
        strategiesEvaluated: [],
        rankMax: cfg.rankMax,
        fuse: cfg.fuse,
        top: cfg.top
      };
    }

    if (cfg.allocation === "order" || cfg.allocation === "native" || cfg.allocation === "preserve") {
      const res = allocateStrategy(inv, picked, cfg, cfg.allocation);
      res.saved = 0;
      res.savedShards = 0;
      res.savedGems = 0;
      res.strategiesEvaluated = [cfg.allocation];
      return res;
    }

    const base = allocateStrategy(inv, picked, cfg, "order");
    const candidates = [base, allocateStrategy(inv, picked, cfg, "native")];
    if (cfg.fuseMode !== "off" && base.rows.some((r) => r.keys.length > 1)) {
      candidates.push(allocateStrategy(inv, picked, cfg, "preserve"));
    }

    const evaluated = candidates.map((c) => c.strategy);
    candidates.sort((a, b) => {
      if (a.totalShort !== b.totalShort) return a.totalShort - b.totalShort;
      if (a.totalShardCost !== b.totalShardCost) return a.totalShardCost - b.totalShardCost;
      for (let i = 0; i < a.rows.length; i++) {
        const diff = a.rows[i].short - b.rows[i].short;
        if (diff !== 0) return diff;
      }
      return a.totalFuseConsumed - b.totalFuseConsumed;
    });

    const best = candidates[0];
    best.saved = Math.max(0, base.totalShort - best.totalShort);
    best.savedShards = Math.max(0, base.totalShardCost - best.totalShardCost);
    best.savedGems = Math.max(0, base.totalFuseConsumed - best.totalFuseConsumed);
    best.strategiesEvaluated = evaluated;
    return best;
  }

  return {
    TIERS,
    GEM_PRICE,
    GEODE_UP,
    GEM_FUSE,
    GEM_FUSE_TOP,
    RANK_MAX,
    geodeShardValues,
    needOf,
    planGems
  };
});
