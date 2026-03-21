import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";
import { hexNeighbors } from "../hex";
import type { HexCoord } from "@agentica/shared";

describe("World Disasters", () => {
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

  it("triggerDisaster creates a disaster", () => {
    world.triggerDisaster();
    const disasters = world.getDisasters();
    expect(disasters.length).toBe(1);
    expect(["earthquake", "storm", "drought", "flood"]).toContain(disasters[0].type);
    expect(disasters[0].affectedTiles.length).toBeGreaterThanOrEqual(3);
    expect(disasters[0].severity).toBeGreaterThanOrEqual(1);
    expect(disasters[0].severity).toBeLessThanOrEqual(10);
    expect(disasters[0].duration).toBeGreaterThanOrEqual(3);
  });

  it("earthquake can destroy structures", () => {
    const agent = setupAgent("Builder");

    // Claim a tile and build a structure
    const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
    world.claimTile(agent.id, grassTile!.coord);
    world.build(agent.id, grassTile!.coord, "farm");

    // Manually create an earthquake disaster on this tile
    const disaster = {
      id: "test-eq",
      type: "earthquake" as const,
      islandId: grassTile!.islandId,
      affectedTiles: [grassTile!.coord],
      startTick: world.getTick(),
      duration: 100, // long duration to ensure it's active
      severity: 10,
    };
    (world as any).disasters = [disaster];

    // Process disasters many times to get the 20% chance to trigger
    let structureDestroyed = false;
    for (let i = 0; i < 50; i++) {
      world.processDisasters();
      const tile = world.getTile(grassTile!.coord);
      if (!tile?.structure) {
        structureDestroyed = true;
        break;
      }
    }
    expect(structureDestroyed).toBe(true);
  });

  it("storm reduces troops on affected tiles", () => {
    const agent = setupAgent("General");

    // Promote to Classical Age for barracks
    agent.citizenCount = 20;
    // Claim two adjacent grass tiles: one for sawmill, one for barracks
    const firstGrass = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
    world.claimTile(agent.id, firstGrass!.coord);
    world.build(agent.id, firstGrass!.coord, "sawmill");

    // Find adjacent grass tile for barracks
    let barracksCoord: HexCoord | null = null;
    for (const n of hexNeighbors(firstGrass!.coord)) {
      const tile = world.getTile(n);
      if (tile && tile.terrain === "grass" && tile.ownerId === null) {
        world.claimTile(agent.id, n);
        barracksCoord = n;
        break;
      }
    }
    const grassTile = world.getTile(barracksCoord!)!;
    world.build(agent.id, barracksCoord!, "barracks");
    world.trainTroops(agent.id, grassTile!.coord);
    world.trainTroops(agent.id, grassTile!.coord);
    world.trainTroops(agent.id, grassTile!.coord);

    const tile = world.getTile(grassTile!.coord);
    expect(tile!.troops!.count).toBe(3);

    // Create a storm disaster
    const disaster = {
      id: "test-storm",
      type: "storm" as const,
      islandId: grassTile!.islandId,
      affectedTiles: [grassTile!.coord],
      startTick: world.getTick(),
      duration: 100,
      severity: 5,
    };
    (world as any).disasters = [disaster];

    world.processDisasters();
    expect(tile!.troops!.count).toBe(2);

    world.processDisasters();
    expect(tile!.troops!.count).toBe(1);
  });

  it("drought increases tile depletion", () => {
    const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.resource);
    expect(grassTile).toBeTruthy();
    const initialDepletion = grassTile!.depletionLevel;

    const disaster = {
      id: "test-drought",
      type: "drought" as const,
      islandId: grassTile!.islandId,
      affectedTiles: [grassTile!.coord],
      startTick: world.getTick(),
      duration: 100,
      severity: 5,
    };
    (world as any).disasters = [disaster];

    world.processDisasters();
    expect(grassTile!.depletionLevel).toBe(Math.min(100, initialDepletion + 5));
  });

  it("flood reduces happiness on affected tiles", () => {
    const agent = setupAgent("Flooded");

    const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
    world.claimTile(agent.id, grassTile!.coord);
    agent.happiness = 50;

    const disaster = {
      id: "test-flood",
      type: "flood" as const,
      islandId: grassTile!.islandId,
      affectedTiles: [grassTile!.coord],
      startTick: world.getTick(),
      duration: 100,
      severity: 5,
    };
    (world as any).disasters = [disaster];

    world.processDisasters();
    expect(agent.happiness).toBe(49);
  });

  it("disasters expire after duration", () => {
    // Create a disaster that has already expired
    const disaster = {
      id: "test-expired",
      type: "earthquake" as const,
      islandId: world.getIslands()[0].id,
      affectedTiles: [],
      startTick: 0,
      duration: 1,
      severity: 5,
    };
    (world as any).disasters = [disaster];
    // Set tick past expiration
    (world as any).tick = 5;

    world.processDisasters();
    expect(world.getDisasters().length).toBe(0);
  });

  it("disasters appear in WorldState", () => {
    world.triggerDisaster();
    const state = world.getWorldState();
    expect(state.disasters).toBeDefined();
    expect(state.disasters.length).toBe(1);
  });

  it("earthquake creates ruins when destroying structures", () => {
    const agent = setupAgent("RuinMaker");

    const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
    world.claimTile(agent.id, grassTile!.coord);
    world.build(agent.id, grassTile!.coord, "farm");

    const disaster = {
      id: "test-eq-ruin",
      type: "earthquake" as const,
      islandId: grassTile!.islandId,
      affectedTiles: [grassTile!.coord],
      startTick: world.getTick(),
      duration: 100,
      severity: 10,
    };
    (world as any).disasters = [disaster];

    // Process many times until structure destroyed
    let ruinCreated = false;
    for (let i = 0; i < 50; i++) {
      world.processDisasters();
      if (world.getRuins().length > 0) {
        ruinCreated = true;
        break;
      }
    }
    expect(ruinCreated).toBe(true);
    expect(world.getRuins()[0].originalStructure).toBe("farm");
  });

  it("disaster history is recorded when triggered", () => {
    world.triggerDisaster();
    const history = world.getHistory();
    const disasterEvents = history.filter(h => h.type === "disaster");
    expect(disasterEvents.length).toBeGreaterThanOrEqual(1);
  });
});
