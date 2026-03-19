import { describe, it, expect } from "vitest";
import {
  calculateDynamicCost,
  getGlobalResourceStats,
  CostContext,
} from "../costs";

describe("calculateDynamicCost", () => {
  const baseContext: CostContext = {
    agentTileCount: 0,
    agentCitizenCount: 0,
    islandOrder: 1,
    islandClaimedRatio: 0,
    resourceStats: {},
    demandFactor: 0,
  };

  it("returns base costs with neutral context", () => {
    const result = calculateDynamicCost({ food: 10, wood: 5 }, baseContext);
    // With all multipliers at 1.0, should return base costs (ceil of 10*1=10, 5*1=5)
    expect(result.costs.food).toBe(10);
    expect(result.costs.wood).toBe(5);
  });

  it("island order increases costs", () => {
    const ctx = { ...baseContext, islandOrder: 3 };
    const result = calculateDynamicCost({ food: 10 }, ctx);
    expect(result.costs.food).toBeGreaterThan(10);
  });

  it("high demand increases costs", () => {
    const ctx = { ...baseContext, demandFactor: 0.8 };
    const result = calculateDynamicCost({ food: 10 }, ctx);
    expect(result.costs.food).toBeGreaterThan(10);
  });

  it("scarcity increases costs for that resource", () => {
    const ctx: CostContext = {
      ...baseContext,
      resourceStats: {
        food: { totalSupply: 10, totalDemand: 100 },
      },
    };
    const result = calculateDynamicCost({ food: 10 }, ctx);
    expect(result.costs.food).toBeGreaterThan(10);
  });

  it("spread discount reduces tech costs", () => {
    const ctx = { ...baseContext, spreadFactor: 0.8 };
    const result = calculateDynamicCost({ gold: 10 }, ctx);
    expect(result.costs.gold).toBeLessThanOrEqual(10);
  });

  it("large empire pays more", () => {
    const ctx = { ...baseContext, agentTileCount: 20 };
    const result = calculateDynamicCost({ food: 10 }, ctx);
    expect(result.costs.food).toBeGreaterThan(10);
  });

  it("claimed ratio increases costs", () => {
    const low = calculateDynamicCost(
      { food: 10 },
      { ...baseContext, islandClaimedRatio: 0.1 }
    );
    const high = calculateDynamicCost(
      { food: 10 },
      { ...baseContext, islandClaimedRatio: 0.9 }
    );
    expect(high.costs.food).toBeGreaterThan(low.costs.food);
  });

  it("tile richness increases land claim cost", () => {
    const poor = calculateDynamicCost(
      { food: 10 },
      { ...baseContext, tileRichness: 1 }
    );
    const rich = calculateDynamicCost(
      { food: 10 },
      { ...baseContext, tileRichness: 9 }
    );
    expect(rich.costs.food).toBeGreaterThan(poor.costs.food);
  });

  it("returns multiplier in result", () => {
    const result = calculateDynamicCost({ food: 10 }, baseContext);
    expect(result.multiplier).toBeGreaterThanOrEqual(1);
  });

  it("handles empty base costs", () => {
    const result = calculateDynamicCost({}, baseContext);
    expect(Object.keys(result.costs).length).toBe(0);
  });
});

describe("getGlobalResourceStats", () => {
  it("sums up supply from agents", () => {
    const agents = [
      {
        resources: {
          food: 100,
          wood: 50,
          stone: 30,
          planks: 0,
          bricks: 0,
          gold: 0,
          iron_ore: 0,
          iron_bars: 0,
          tools: 0,
          weapons: 0,
          siege_engines: 0,
        },
        citizenCount: 4,
      },
      {
        resources: {
          food: 200,
          wood: 100,
          stone: 70,
          planks: 0,
          bricks: 0,
          gold: 0,
          iron_ore: 0,
          iron_bars: 0,
          tools: 0,
          weapons: 0,
          siege_engines: 0,
        },
        citizenCount: 6,
      },
    ];
    const stats = getGlobalResourceStats(agents, { farm: 3, mine: 2 });
    expect(stats.food.totalSupply).toBe(300);
    expect(stats.wood.totalSupply).toBe(150);
    expect(stats.stone.totalSupply).toBe(100);
  });

  it("estimates demand from structures and citizens", () => {
    const agents = [
      {
        resources: {
          food: 100,
          wood: 50,
          stone: 30,
          planks: 0,
          bricks: 0,
          gold: 0,
          iron_ore: 0,
          iron_bars: 0,
          tools: 0,
          weapons: 0,
          siege_engines: 0,
        },
        citizenCount: 10,
      },
    ];
    const stats = getGlobalResourceStats(agents, { sawmill: 2, masonry: 1 });
    expect(stats.food.totalDemand).toBeGreaterThan(0); // citizens consume food
    expect(stats.wood.totalDemand).toBeGreaterThan(0); // sawmills consume wood
  });
});
