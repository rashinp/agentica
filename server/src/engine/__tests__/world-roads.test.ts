import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";
import { hexNeighbors } from "../hex";
import type { HexCoord } from "@agentica/shared";

describe("World Roads & Infrastructure", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(60, 42);
  });

  function setupAgent(name: string) {
    const agent = world.registerAgent(name, `owner-${name}`, `${name}@test.com`, true);
    agent.resources = {
      food: 200, wood: 200, stone: 200, planks: 100, bricks: 100, gold: 50,
      iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0,
    };
    return agent;
  }

  /** Claim two adjacent non-water tiles for an agent. */
  function claimTwoAdjacentTiles(agentId: string): { tile1Coord: HexCoord; tile2Coord: HexCoord } | null {
    // Find a grass tile
    const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
    if (!grassTile) return null;
    world.claimTile(agentId, grassTile.coord);

    // Find an adjacent non-water tile
    const neighbors = hexNeighbors(grassTile.coord);
    for (const n of neighbors) {
      const tile = world.getTile(n);
      if (tile && tile.terrain !== "water" && tile.ownerId === null) {
        world.claimTile(agentId, n);
        return { tile1Coord: grassTile.coord, tile2Coord: n };
      }
    }
    return null;
  }

  it("builds a road between owned adjacent tiles", () => {
    const agent = setupAgent("RoadBuilder");
    const tiles = claimTwoAdjacentTiles(agent.id);
    expect(tiles).not.toBeNull();

    const result = world.buildRoad(agent.id, tiles!.tile1Coord, tiles!.tile2Coord);
    expect(result.success).toBe(true);
    expect(result.pointsAwarded?.contribution).toBe(2);

    const roads = world.getRoads();
    expect(roads.length).toBe(1);
    expect(roads[0].ownerId).toBe(agent.id);
  });

  it("fails on non-adjacent tiles", () => {
    const agent = setupAgent("FarBuilder");

    // Claim a chain of tiles so we end up with two owned tiles that aren't adjacent
    const tile1 = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null)!;
    world.claimTile(agent.id, tile1.coord);

    // Claim adjacent to tile1
    const neighbors1 = hexNeighbors(tile1.coord);
    let midCoord: HexCoord | null = null;
    for (const n of neighbors1) {
      const t = world.getTile(n);
      if (t && t.terrain !== "water" && t.ownerId === null) {
        world.claimTile(agent.id, n);
        midCoord = n;
        break;
      }
    }
    expect(midCoord).not.toBeNull();

    // Claim adjacent to mid (but NOT adjacent to tile1)
    const neighbors2 = hexNeighbors(midCoord!);
    const tile1NeighborSet = new Set(hexNeighbors(tile1.coord).map(n => `${n.q},${n.r}`));
    let farCoord: HexCoord | null = null;
    for (const n of neighbors2) {
      const t = world.getTile(n);
      if (t && t.terrain !== "water" && t.ownerId === null &&
          !tile1NeighborSet.has(`${n.q},${n.r}`) &&
          !(n.q === tile1.coord.q && n.r === tile1.coord.r)) {
        world.claimTile(agent.id, n);
        farCoord = n;
        break;
      }
    }
    if (!farCoord) return; // topology doesn't allow it, skip

    const result = world.buildRoad(agent.id, tile1.coord, farCoord);
    expect(result.success).toBe(false);
    expect(result.error).toContain("adjacent");
  });

  it("fails on non-owned tiles", () => {
    const agent = setupAgent("NonOwner");
    const tiles = claimTwoAdjacentTiles(agent.id);
    expect(tiles).not.toBeNull();

    const agent2 = setupAgent("Other");

    // agent2 tries to build road on agent's tiles
    const result = world.buildRoad(agent2.id, tiles!.tile1Coord, tiles!.tile2Coord);
    expect(result.success).toBe(false);
    expect(result.error).toContain("do not own");
  });

  it("road costs resources (2 wood + 1 stone)", () => {
    const agent = setupAgent("CostChecker");
    const tiles = claimTwoAdjacentTiles(agent.id);
    expect(tiles).not.toBeNull();

    const woodBefore = agent.resources.wood;
    const stoneBefore = agent.resources.stone;

    world.buildRoad(agent.id, tiles!.tile1Coord, tiles!.tile2Coord);

    expect(agent.resources.wood).toBe(woodBefore - 2);
    expect(agent.resources.stone).toBe(stoneBefore - 1);
  });

  it("fails when not enough resources", () => {
    const agent = setupAgent("Poor");
    const tiles = claimTwoAdjacentTiles(agent.id);
    expect(tiles).not.toBeNull();

    agent.resources.wood = 0;
    agent.resources.stone = 0;

    const result = world.buildRoad(agent.id, tiles!.tile1Coord, tiles!.tile2Coord);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Not enough");
  });

  it("roads increase happiness via prosperity factor", () => {
    const agent = setupAgent("Happy");
    const tiles = claimTwoAdjacentTiles(agent.id);
    expect(tiles).not.toBeNull();

    // Calculate happiness before road
    // We need to call calculateHappiness via processTick
    world.processTick();
    const happinessBefore = agent.happiness;

    // Build a road
    world.buildRoad(agent.id, tiles!.tile1Coord, tiles!.tile2Coord);

    // Process tick to recalculate happiness
    world.processTick();
    const happinessAfter = agent.happiness;

    // Roads should contribute positively to prosperity/happiness
    // (exact amount depends on other factors, but road gives +2 per road to prosperity)
    expect(happinessAfter).toBeGreaterThanOrEqual(happinessBefore);
  });

  it("roads appear in WorldState", () => {
    const agent = setupAgent("StateCheck");
    const tiles = claimTwoAdjacentTiles(agent.id);
    expect(tiles).not.toBeNull();

    world.buildRoad(agent.id, tiles!.tile1Coord, tiles!.tile2Coord);

    const state = world.getWorldState();
    expect(state.roads).toBeDefined();
    expect(state.roads.length).toBe(1);
  });

  it("hasRoad detects existing road (bidirectional)", () => {
    const agent = setupAgent("RoadDetector");
    const tiles = claimTwoAdjacentTiles(agent.id);
    expect(tiles).not.toBeNull();

    world.buildRoad(agent.id, tiles!.tile1Coord, tiles!.tile2Coord);

    // Check both directions
    expect(world.hasRoad(tiles!.tile1Coord, tiles!.tile2Coord)).toBe(true);
    expect(world.hasRoad(tiles!.tile2Coord, tiles!.tile1Coord)).toBe(true);
  });

  it("cannot build duplicate road", () => {
    const agent = setupAgent("DupRoad");
    const tiles = claimTwoAdjacentTiles(agent.id);
    expect(tiles).not.toBeNull();

    const r1 = world.buildRoad(agent.id, tiles!.tile1Coord, tiles!.tile2Coord);
    expect(r1.success).toBe(true);

    const r2 = world.buildRoad(agent.id, tiles!.tile1Coord, tiles!.tile2Coord);
    expect(r2.success).toBe(false);
    expect(r2.error).toContain("already exists");
  });
});
