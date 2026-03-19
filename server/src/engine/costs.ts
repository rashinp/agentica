import type { ResourceInventory } from "@agentica/shared";

export interface CostContext {
  // Agent's current state
  agentTileCount: number;
  agentCitizenCount: number;

  // Island context
  islandOrder: number;
  islandClaimedRatio: number; // 0.0 to 1.0

  // Tile context (for land claims)
  tileRichness?: number; // resource richness of the tile

  // Global market data
  resourceStats: ResourceStats;

  // Demand factor (how many agents are doing the same thing)
  demandFactor: number; // 0.0 to 1.0 (fraction of agents doing same action)

  // Spread factor (for tech — how many agents already have it)
  spreadFactor?: number; // 0.0 to 1.0 (fraction of agents who already have this)
}

export interface ResourceStats {
  // Per resource: total supply across all agents, total demand (usage per tick)
  [resource: string]: {
    totalSupply: number;
    totalDemand: number;
  };
}

/**
 * Calculate dynamic cost from base costs and context.
 *
 * Formula: finalCost[resource] = ceil(baseCost[resource] * combinedMultiplier)
 *
 * combinedMultiplier = scarcityMult * demandMult * contextMult * spreadDiscount * richnessFactor
 *
 * scarcityMult (per resource): 1 + (demand / max(supply, 1)) * 0.5
 *   — scarce resources cost more
 *
 * demandMult: 1 + demandFactor * 1.5
 *   — more agents wanting the same thing = higher price
 *
 * contextMult: islandOrder * (1 + islandClaimedRatio * 0.5) * (1 + agentTileCount / 20)
 *   — later islands, more claimed, bigger empires = higher costs
 *
 * spreadDiscount (for tech only): max(0.5, 1 - spreadFactor * 0.3)
 *   — widely-known tech gets cheaper
 *
 * richnessFactor (for land claims): 1 + (tileRichness ?? 0) / 10
 */
export function calculateDynamicCost(
  baseCosts: Record<string, number>,
  context: CostContext
): { costs: Record<string, number>; multiplier: number } {
  const {
    agentTileCount,
    islandOrder,
    islandClaimedRatio,
    tileRichness,
    resourceStats,
    demandFactor,
    spreadFactor,
  } = context;

  // demandMult: 1 + demandFactor * 1.5
  const demandMult = 1 + demandFactor * 1.5;

  // contextMult: islandOrder * (1 + islandClaimedRatio * 0.5) * (1 + agentTileCount / 20)
  const contextMult =
    islandOrder * (1 + islandClaimedRatio * 0.5) * (1 + agentTileCount / 20);

  // spreadDiscount (for tech only): max(0.5, 1 - spreadFactor * 0.3)
  const spreadDiscount =
    spreadFactor != null ? Math.max(0.5, 1 - spreadFactor * 0.3) : 1;

  // richnessFactor: 1 + (tileRichness ?? 0) / 10
  const richnessFactor = 1 + (tileRichness ?? 0) / 10;

  const costs: Record<string, number> = {};

  // We compute per-resource scarcity and track the "representative" combined multiplier
  // using food's scarcity (or the first resource) for the returned multiplier value.
  let representativeMultiplier = demandMult * contextMult * spreadDiscount * richnessFactor;

  for (const [resource, baseCost] of Object.entries(baseCosts)) {
    // scarcityMult (per resource): 1 + (demand / max(supply, 1)) * 0.5
    const stats = resourceStats[resource];
    const scarcityMult = stats
      ? 1 + (stats.totalDemand / Math.max(stats.totalSupply, 1)) * 0.5
      : 1;

    const combined = scarcityMult * demandMult * contextMult * spreadDiscount * richnessFactor;
    costs[resource] = Math.ceil(baseCost * combined);
  }

  // Return the base multiplier (without per-resource scarcity, since that varies).
  // If there are resource-specific stats, use the average scarcity across all base resources.
  const resourceKeys = Object.keys(baseCosts);
  if (resourceKeys.length > 0) {
    let totalScarcity = 0;
    for (const resource of resourceKeys) {
      const stats = resourceStats[resource];
      totalScarcity += stats
        ? 1 + (stats.totalDemand / Math.max(stats.totalSupply, 1)) * 0.5
        : 1;
    }
    representativeMultiplier *= totalScarcity / resourceKeys.length;
  }

  return {
    costs,
    multiplier: Math.round(representativeMultiplier * 100) / 100,
  };
}

/**
 * Compute global resource statistics from all agents' inventories.
 * Supply = total held by all agents.
 * Demand = estimated consumption per tick (based on structures, citizens, troops).
 */
export function getGlobalResourceStats(
  agents: Iterable<{ resources: ResourceInventory; citizenCount: number }>,
  tileStructureCounts: Record<string, number> // structure type -> count
): ResourceStats {
  const stats: ResourceStats = {};

  // Initialize all resource keys
  const resourceKeys: (keyof ResourceInventory)[] = [
    "food",
    "wood",
    "stone",
    "gold",
    "planks",
    "bricks",
    "iron_ore",
    "iron_bars",
    "tools",
    "weapons",
    "siege_engines",
  ];
  for (const key of resourceKeys) {
    stats[key] = { totalSupply: 0, totalDemand: 0 };
  }

  // Sum up supply and citizen-based demand
  let totalCitizens = 0;
  for (const agent of agents) {
    for (const key of resourceKeys) {
      stats[key].totalSupply += agent.resources[key] ?? 0;
    }
    totalCitizens += agent.citizenCount;
  }

  // Demand estimates:
  // - Citizens consume food: ~1 food per 2 citizens per tick
  stats.food.totalDemand += totalCitizens * 0.5;

  // - Sawmills consume wood (to produce planks): ~2 wood per sawmill per tick
  stats.wood.totalDemand += (tileStructureCounts.sawmill ?? 0) * 2;

  // - Masonries consume stone (to produce bricks): ~2 stone per masonry per tick
  stats.stone.totalDemand += (tileStructureCounts.masonry ?? 0) * 2;

  // - Farms produce food but also drive demand for wood (maintenance)
  stats.wood.totalDemand += (tileStructureCounts.farm ?? 0) * 0.5;

  // - Mines drive demand for wood (supports/tools)
  stats.wood.totalDemand += (tileStructureCounts.mine ?? 0) * 0.5;

  // - Forges consume iron_ore: ~2 per forge per tick
  stats.iron_ore.totalDemand += (tileStructureCounts.forge ?? 0) * 2;

  // - Workshops consume iron_bars and wood: ~1 each per workshop per tick
  stats.iron_bars.totalDemand += (tileStructureCounts.workshop ?? 0) * 1;
  stats.wood.totalDemand += (tileStructureCounts.workshop ?? 0) * 1;

  // - Armories consume iron_bars: ~2 per armory per tick
  stats.iron_bars.totalDemand += (tileStructureCounts.armory ?? 0) * 2;

  // - Siege workshops consume iron_bars and planks
  stats.iron_bars.totalDemand += (tileStructureCounts.siege_workshop ?? 0) * 2;
  stats.planks.totalDemand += (tileStructureCounts.siege_workshop ?? 0) * 1;

  // - Barracks drive food demand for troops
  stats.food.totalDemand += (tileStructureCounts.barracks ?? 0) * 1;

  return stats;
}
