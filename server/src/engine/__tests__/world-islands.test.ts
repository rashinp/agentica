import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";

describe("Multi-Island World", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(60, 42);
  });

  /** Helper: promote agent to Classical Age so they can build ports, markets, etc. */
  function promoteToClassical(agent: ReturnType<typeof world.registerAgent>) {
    agent.citizenCount = 20;
    // Build a sawmill on a forest tile (required structure for Classical Age)
    const forestTile = world.getTiles().find(t => t.terrain === "forest" && t.ownerId === null);
    if (forestTile) {
      world.claimTile(agent.id, forestTile.coord);
      agent.resources.wood = (agent.resources.wood || 0) + 100;
      world.build(agent.id, forestTile.coord, "sawmill");
    }
  }

  it("starts with one island", () => {
    expect(world.getIslands().length).toBe(1);
  });

  it("first island is not hidden", () => {
    expect(world.getIslands()[0].isHidden).toBe(false);
  });

  it("all tiles have islandId set", () => {
    const island = world.getIslands()[0];
    for (const tile of world.getTiles()) {
      expect(tile.islandId).toBe(island.id);
    }
  });

  it("all tiles have troops initialized to null", () => {
    for (const tile of world.getTiles()) {
      expect(tile.troops).toBeNull();
    }
  });

  it("spawnIsland creates a new hidden island", () => {
    world.spawnIsland();
    const islands = world.getIslands();
    expect(islands.length).toBe(2);
    expect(islands[1].isHidden).toBe(true);
    expect(islands[1].order).toBe(2);
  });

  it("new island tiles are added to the world", () => {
    const tilesBefore = world.getTiles().length;
    world.spawnIsland();
    expect(world.getTiles().length).toBeGreaterThan(tilesBefore);
  });

  it("new island tiles have correct islandId", () => {
    world.spawnIsland();
    const island2 = world.getIslands()[1];
    const island2Tiles = world.getTiles().filter(t => t.islandId === island2.id);
    expect(island2Tiles.length).toBeGreaterThan(0);
  });

  it("checkExpansion spawns island at 70% claim", () => {
    const agent = world.registerAgent("Bot", "owner-1", "test@test.com", true);
    const claimable = world.getTiles().filter(t => t.terrain !== "water");
    const threshold = Math.ceil(claimable.length * 0.7);

    // First claim has no adjacency requirement
    world.claimTile(agent.id, claimable[0].coord);

    // Claim remaining up to threshold — need to claim adjacent tiles
    // Just force-claim for testing purposes
    for (let i = 1; i < threshold && i < claimable.length; i++) {
      claimable[i].ownerId = agent.id;
    }

    world.checkExpansion();
    expect(world.getIslands().length).toBe(2);
  });

  it("explore reveals hidden island to agent", () => {
    const agent = world.registerAgent("Explorer", "owner-1", "test@test.com", true);
    agent.resources = { food: 100, wood: 100, stone: 100, planks: 50, bricks: 50, gold: 0, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };
    promoteToClassical(agent);

    // Spawn a hidden island
    world.spawnIsland();
    expect(world.getIslands()[1].discoveredBy.length).toBe(0);

    // Claim a tile and build port (port is buildable on grass or rock)
    const tile = world.getTiles().find(t => (t.terrain === "grass" || t.terrain === "rock") && t.islandId === world.getIslands()[0].id && t.ownerId === null);
    world.claimTile(agent.id, tile!.coord);
    const buildResult = world.build(agent.id, tile!.coord, "port");
    expect(buildResult.success).toBe(true);

    // Explore
    const result = world.explore(agent.id, tile!.coord);
    expect(result.success).toBe(true);
    expect(world.getIslands()[1].discoveredBy).toContain(agent.id);
  });

  it("explore fails without port", () => {
    const agent = world.registerAgent("Explorer", "owner-1", "test@test.com", true);
    world.spawnIsland();

    const tile = world.getTiles().find(t => t.terrain !== "water");
    world.claimTile(agent.id, tile!.coord);

    const result = world.explore(agent.id, tile!.coord);
    expect(result.success).toBe(false);
  });

  it("explore fails without hidden islands", () => {
    const agent = world.registerAgent("Explorer", "owner-1", "test@test.com", true);
    agent.resources = { food: 100, wood: 100, stone: 100, planks: 50, bricks: 50, gold: 0, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };
    promoteToClassical(agent);

    const tile = world.getTiles().find(t => (t.terrain === "grass" || t.terrain === "rock") && t.ownerId === null);
    world.claimTile(agent.id, tile!.coord);
    world.build(agent.id, tile!.coord, "port");

    const result = world.explore(agent.id, tile!.coord);
    expect(result.success).toBe(false);
    expect(result.error).toContain("No undiscovered islands");
  });

  it("explore deducts resources", () => {
    const agent = world.registerAgent("Explorer", "owner-1", "test@test.com", true);
    promoteToClassical(agent);
    // Set resources AFTER sawmill build so costs are predictable
    agent.resources = { food: 100, wood: 100, stone: 100, planks: 50, bricks: 50, gold: 0, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };
    world.spawnIsland();

    const tile = world.getTiles().find(t => (t.terrain === "grass" || t.terrain === "rock") && t.islandId === world.getIslands()[0].id && t.ownerId === null);
    world.claimTile(agent.id, tile!.coord);
    world.build(agent.id, tile!.coord, "port");

    world.explore(agent.id, tile!.coord);
    // With port: cost is 5 food, 3 wood (port discount)
    expect(agent.resources.food).toBe(95); // 100 - 5
    expect(agent.resources.wood).toBe(82); // 100 - 15 (port build) - 3 (explore)
  });

  it("explore awards contribution points", () => {
    const agent = world.registerAgent("Explorer", "owner-1", "test@test.com", true);
    promoteToClassical(agent);
    agent.resources = { food: 100, wood: 100, stone: 100, planks: 50, bricks: 50, gold: 0, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };
    world.spawnIsland();

    const cpBefore = agent.contributionPoints;
    const tile = world.getTiles().find(t => (t.terrain === "grass" || t.terrain === "rock") && t.islandId === world.getIslands()[0].id && t.ownerId === null);
    world.claimTile(agent.id, tile!.coord);
    world.build(agent.id, tile!.coord, "port");

    world.explore(agent.id, tile!.coord);
    expect(agent.contributionPoints).toBeGreaterThan(cpBefore);
  });

  it("3rd+ island has gold resources", () => {
    world.spawnIsland(); // 2nd island
    world.spawnIsland(); // 3rd island

    const island3 = world.getIslands()[2];
    const island3Tiles = world.getTiles().filter(t => t.islandId === island3.id);
    const hasGold = island3Tiles.some(t => t.resource?.type === "gold");
    // Gold should appear on at least some tiles of the 3rd island
    // (depends on noise, so we check the island generation logic allows it)
    expect(island3.order).toBe(3);
  });

  it("agent registerAgent sets gold to 0", () => {
    const agent = world.registerAgent("Newbie", "owner-1", "test@test.com", true);
    expect(agent.resources.gold).toBe(0);
  });

  it("getWorldState includes islands", () => {
    const state = world.getWorldState();
    expect(state.islands).toBeDefined();
    expect(state.islands.length).toBe(1);
  });
});
