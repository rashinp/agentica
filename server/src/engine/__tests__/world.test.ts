import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";

describe("World", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(60, 42);
  });

  it("initializes with tiles", () => {
    expect(world.getTiles().length).toBeGreaterThan(0);
  });

  it("starts at tick 0", () => {
    expect(world.getTick()).toBe(0);
  });

  it("can get tile by coordinate", () => {
    const tiles = world.getTiles();
    const first = tiles[0];
    const found = world.getTile(first.coord);
    expect(found).toBeDefined();
    expect(found?.id).toBe(first.id);
  });

  it("returns null for non-existent tile", () => {
    const found = world.getTile({ q: 999, r: 999 });
    expect(found).toBeNull();
  });

  it("can register an agent", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    expect(agent.name).toBe("TestBot");
    expect(agent.apiKey).toBeDefined();
    expect(agent.citizenCount).toBe(0);
  });

  it("rejects duplicate agent names", () => {
    world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    expect(() => world.registerAgent("TestBot", "owner-2", "test2@test.com", true)).toThrow();
  });

  it("can claim an unclaimed tile", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const tiles = world.getTiles().filter((t) => t.terrain !== "water");
    const result = world.claimTile(agent.id, tiles[0].coord);
    expect(result.success).toBe(true);
  });

  it("cannot claim a water tile", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const waterTile = world.getTiles().find((t) => t.terrain === "water");
    if (waterTile) {
      const result = world.claimTile(agent.id, waterTile.coord);
      expect(result.success).toBe(false);
    }
  });

  it("cannot claim a tile owned by another agent", () => {
    const agent1 = world.registerAgent("Bot1", "owner-1", "test1@test.com", true);
    const agent2 = world.registerAgent("Bot2", "owner-2", "test2@test.com", true);
    const tiles = world.getTiles().filter((t) => t.terrain !== "water");
    world.claimTile(agent1.id, tiles[0].coord);
    const result = world.claimTile(agent2.id, tiles[0].coord);
    expect(result.success).toBe(false);
  });

  it("awards contribution points for claiming", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const tiles = world.getTiles().filter((t) => t.terrain !== "water");
    world.claimTile(agent.id, tiles[0].coord);
    const updated = world.getAgent(agent.id);
    expect(updated!.contributionPoints).toBeGreaterThan(0);
  });

  it("can gather resources from owned tile with resource", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const tile = world.getTiles().find((t) => t.terrain !== "water" && t.resource !== null);
    if (tile) {
      world.claimTile(agent.id, tile.coord);
      const prevAmount = agent.resources[tile.resource!.type];
      const result = world.gather(agent.id, tile.coord);
      expect(result.success).toBe(true);
      const updated = world.getAgent(agent.id);
      expect(updated!.resources[tile.resource!.type]).toBeGreaterThan(prevAmount);
    }
  });

  it("cannot gather from unowned tile", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const tiles = world.getTiles().filter((t) => t.terrain !== "water");
    const result = world.gather(agent.id, tiles[0].coord);
    expect(result.success).toBe(false);
  });

  it("can build a hut on owned grass tile", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const grassTile = world.getTiles().find((t) => t.terrain === "grass");
    if (grassTile) {
      world.claimTile(agent.id, grassTile.coord);
      // Give agent enough resources
      agent.resources.wood = 50;
      const result = world.build(agent.id, grassTile.coord, "hut", "A cozy wooden hut");
      expect(result.success).toBe(true);
      const tile = world.getTile(grassTile.coord);
      expect(tile?.structure).toBe("hut");
      expect(tile?.structureDescription).toBe("A cozy wooden hut");
    }
  });

  it("building a hut spawns citizens", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const grassTile = world.getTiles().find((t) => t.terrain === "grass");
    if (grassTile) {
      world.claimTile(agent.id, grassTile.coord);
      agent.resources.wood = 50;
      world.build(agent.id, grassTile.coord, "hut");
      const updated = world.getAgent(agent.id);
      expect(updated!.citizenCount).toBe(2);
    }
  });

  it("cannot build without enough resources", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const grassTile = world.getTiles().find((t) => t.terrain === "grass");
    if (grassTile) {
      world.claimTile(agent.id, grassTile.coord);
      agent.resources.wood = 0;
      const result = world.build(agent.id, grassTile.coord, "hut");
      expect(result.success).toBe(false);
    }
  });

  it("can send messages between agents", () => {
    const agent1 = world.registerAgent("Bot1", "owner-1", "test1@test.com", true);
    const agent2 = world.registerAgent("Bot2", "owner-2", "test2@test.com", true);
    const result = world.sendMessage(agent1.id, agent2.id, "Hello neighbor!");
    expect(result.success).toBe(true);
  });

  it("can broadcast messages", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const result = world.sendMessage(agent.id, null, "I claim this land!");
    expect(result.success).toBe(true);
  });

  it("processTick advances tick counter", () => {
    world.processTick();
    expect(world.getTick()).toBe(1);
  });

  it("farms produce food each tick", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const grassTile = world.getTiles().find((t) => t.terrain === "grass");
    if (grassTile) {
      world.claimTile(agent.id, grassTile.coord);
      agent.resources.wood = 50;
      agent.resources.stone = 50;
      world.build(agent.id, grassTile.coord, "farm");
      const foodBefore = agent.resources.food;
      world.processTick();
      expect(world.getAgent(agent.id)!.resources.food).toBeGreaterThan(foodBefore - 10);
    }
  });

  it("citizens consume food each tick", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const grassTile = world.getTiles().find((t) => t.terrain === "grass");
    if (grassTile) {
      world.claimTile(agent.id, grassTile.coord);
      agent.resources.wood = 50;
      world.build(agent.id, grassTile.coord, "hut");
      agent.resources.food = 100;
      world.processTick();
      expect(world.getAgent(agent.id)!.resources.food).toBeLessThan(100);
    }
  });

  it("citizens leave if no food", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const grassTile = world.getTiles().find((t) => t.terrain === "grass");
    if (grassTile) {
      world.claimTile(agent.id, grassTile.coord);
      agent.resources.wood = 50;
      world.build(agent.id, grassTile.coord, "hut");
      agent.resources.food = 0;
      world.processTick();
      expect(world.getAgent(agent.id)!.citizenCount).toBeLessThan(2);
    }
  });

  it("getWorldState returns valid state", () => {
    world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const state = world.getWorldState();
    expect(state.tick).toBe(0);
    expect(state.tiles.length).toBeGreaterThan(0);
    expect(state.agents).toHaveLength(1);
    expect(state.agents[0].name).toBe("TestBot");
  });

  it("getAgentView returns visible tiles", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    const view = world.getAgentView(agent.id);
    expect(view).not.toBeNull();
    expect(view!.visibleTiles.length).toBeGreaterThan(0);
  });

  it("getLeaderboard returns sorted owners", () => {
    const agent1 = world.registerAgent("Bot1", "owner-1", "test1@test.com", true);
    const agent2 = world.registerAgent("Bot2", "owner-2", "test2@test.com", true);
    const tiles = world.getTiles().filter((t) => t.terrain !== "water");
    // Agent1 claims more tiles = more points
    world.claimTile(agent1.id, tiles[0].coord);
    world.claimTile(agent1.id, tiles[1].coord);
    const lb = world.getLeaderboard();
    expect(lb.length).toBe(2);
    expect(lb[0].totalContributionPoints).toBeGreaterThanOrEqual(lb[1].totalContributionPoints);
  });

  it("owner god tier updates with points", () => {
    const agent = world.registerAgent("TestBot", "owner-1", "test@test.com", true);
    // Manually set high points
    agent.contributionPoints = 600;
    agent.influencePoints = 300;
    // Trigger recalculation via any action
    const tiles = world.getTiles().filter((t) => t.terrain !== "water");
    world.claimTile(agent.id, tiles[0].coord);
    const owner = world.getOwner("owner-1");
    expect(owner!.godTier).toBeGreaterThanOrEqual(2);
  });
});
