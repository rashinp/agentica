import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { World, TECH_DEFS } from "../world";
import { hexNeighbors } from "../hex";
import type { SpyOperationType, HexCoord } from "@agentica/shared";

/**
 * Helper: register an agent, claim tiles, give resources, build library,
 * research Writing tech, and build an intelligence_post.
 */
function setupSpyAgent(
  world: World,
  name = "SpyMaster",
  ownerId = "owner-spy",
) {
  const agent = world.registerAgent(name, ownerId, `${name}@test.com`, true);
  const grassTiles = world
    .getTiles()
    .filter((t) => t.terrain === "grass" && t.ownerId === null);

  // Claim 5 adjacent grass tiles
  const claimed: { q: number; r: number }[] = [];
  for (const tile of grassTiles) {
    if (claimed.length >= 5) break;
    const result = world.claimTile(agent.id, tile.coord);
    if (result.success) claimed.push(tile.coord);
  }

  // Give plenty of resources
  agent.resources.food = 500;
  agent.resources.wood = 500;
  agent.resources.stone = 500;
  agent.resources.planks = 500;
  agent.resources.bricks = 500;
  agent.resources.gold = 500;
  agent.resources.iron_ore = 500;
  agent.resources.iron_bars = 500;

  // Classical Age requires 5+ citizens and a sawmill
  agent.citizenCount = 20;

  // Build a sawmill on a forest tile (required for Classical Age)
  const forestTiles = world.getTiles().filter(t => t.terrain === "forest" && t.ownerId === null);
  if (forestTiles.length > 0) {
    world.claimTile(agent.id, forestTiles[0].coord);
    world.build(agent.id, forestTiles[0].coord, "sawmill");
  }

  // Build a library on the first tile (unlocked at Classical Age)
  const libraryTile = claimed[0];
  world.build(agent.id, libraryTile, "library");

  // Research Writing tech (instant complete via ticks)
  world.startResearch(agent.id, "writing");
  const research = world.getActiveResearch(agent.id);
  for (let i = 0; i < research!.totalTicks; i++) {
    world.processTick();
  }

  // Build intelligence_post on second tile
  const intelTile = claimed[1];
  // Ensure it's free
  const tileObj = world.getTile(intelTile);
  if (tileObj && tileObj.structure !== null) {
    // Use a different tile
    for (let i = 2; i < claimed.length; i++) {
      const t = world.getTile(claimed[i]);
      if (t && t.structure === null) {
        world.build(agent.id, claimed[i], "intelligence_post");
        return { agent, claimed, intelTileCoord: claimed[i] };
      }
    }
  }
  world.build(agent.id, intelTile, "intelligence_post");
  return { agent, claimed, intelTileCoord: intelTile };
}

/**
 * Helper: register a target agent with some tiles and structures.
 */
function setupTargetAgent(
  world: World,
  name = "TargetBot",
  ownerId = "owner-target",
) {
  const agent = world.registerAgent(name, ownerId, `${name}@test.com`, true);

  // Promote to Classical Age first (need citizens + sawmill)
  agent.citizenCount = 20;

  // Give resources upfront so tile claims don't fail due to land cost
  agent.resources.food = 500;
  agent.resources.wood = 500;
  agent.resources.stone = 500;
  agent.resources.planks = 500;
  agent.resources.bricks = 500;
  agent.resources.gold = 500;
  agent.resources.iron_ore = 500;
  agent.resources.iron_bars = 500;

  // Use BFS-style claiming: claim first grass tile, then expand adjacently
  const firstGrass = world
    .getTiles()
    .find((t) => t.terrain === "grass" && t.ownerId === null);
  const allClaimed: HexCoord[] = [];
  if (firstGrass) {
    world.claimTile(agent.id, firstGrass.coord);
    allClaimed.push(firstGrass.coord);
  }
  // BFS: expand from claimed tiles
  let frontier = [...allClaimed];
  while (allClaimed.length < 8 && frontier.length > 0) {
    const nextFrontier: HexCoord[] = [];
    for (const coord of frontier) {
      if (allClaimed.length >= 8) break;
      for (const n of hexNeighbors(coord)) {
        if (allClaimed.length >= 8) break;
        const tile = world.getTile(n);
        if (tile && tile.terrain === "grass" && tile.ownerId === null) {
          const result = world.claimTile(agent.id, n);
          if (result.success) {
            allClaimed.push(n);
            nextFrontier.push(n);
          }
        }
      }
    }
    frontier = nextFrontier;
  }

  // Reset resources after claiming
  agent.resources.food = 500;
  agent.resources.wood = 500;
  agent.resources.stone = 500;
  agent.resources.planks = 500;
  agent.resources.bricks = 500;
  agent.resources.gold = 500;
  agent.resources.iron_ore = 500;
  agent.resources.iron_bars = 500;

  // Build sawmill on first tile (sawmill is buildable on grass)
  world.build(agent.id, allClaimed[0], "sawmill");

  // Return remaining tiles (indices 1+) as claimed for test use
  const claimed = allClaimed.slice(1);

  return { agent, claimed };
}

describe("World — Espionage System", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(80, 42);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // === Basic Validation ===

  it("sendSpy succeeds with intelligence_post + Writing tech", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    // Force success
    vi.spyOn(Math, "random").mockReturnValue(0.01);

    const result = world.sendSpy(
      agent.id,
      target.id,
      "scout",
      intelTileCoord,
    );
    expect(result.success).toBe(true);
  });

  it("sendSpy fails without intelligence_post", () => {
    const agent = world.registerAgent("NoPost", "owner-np", "nopost@test.com", true);
    const { agent: target } = setupTargetAgent(world);

    const grassTiles = world
      .getTiles()
      .filter((t) => t.terrain === "grass" && t.ownerId === null);
    const claimed: { q: number; r: number }[] = [];
    for (const tile of grassTiles) {
      if (claimed.length >= 3) break;
      const r = world.claimTile(agent.id, tile.coord);
      if (r.success) claimed.push(tile.coord);
    }

    agent.resources = {
      food: 500, wood: 500, stone: 500, planks: 500, bricks: 500,
      gold: 500, iron_ore: 500, iron_bars: 500, tools: 0, weapons: 0, siege_engines: 0,
    };

    // Promote to Classical Age for library
    agent.citizenCount = 20;
    // Build sawmill on last claimed tile (sawmill is buildable on grass)
    world.build(agent.id, claimed[2], "sawmill");

    // Build library and research Writing
    world.build(agent.id, claimed[0], "library");
    world.startResearch(agent.id, "writing");
    const research = world.getActiveResearch(agent.id);
    for (let i = 0; i < research!.totalTicks; i++) world.processTick();

    // Try to spy from a tile without intelligence_post
    const result = world.sendSpy(agent.id, target.id, "scout", claimed[1]);
    expect(result.success).toBe(false);
    expect(result.error).toContain("intelligence post");
  });

  it("sendSpy fails without Writing tech", () => {
    const agent = world.registerAgent("NoTech", "owner-nt", "notech@test.com", true);
    const { agent: target } = setupTargetAgent(world);

    const grassTiles = world
      .getTiles()
      .filter((t) => t.terrain === "grass" && t.ownerId === null);
    world.claimTile(agent.id, grassTiles[0].coord);

    agent.resources.gold = 100;

    const result = world.sendSpy(
      agent.id,
      target.id,
      "scout",
      grassTiles[0].coord,
    );
    expect(result.success).toBe(false);
    expect(result.error).toContain("Writing");
  });

  it("sendSpy fails on self", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);

    const result = world.sendSpy(
      agent.id,
      agent.id,
      "scout",
      intelTileCoord,
    );
    expect(result.success).toBe(false);
    expect(result.error).toContain("yourself");
  });

  // === Cost Deduction ===

  it("sendSpy deducts gold (dynamic cost)", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    vi.spyOn(Math, "random").mockReturnValue(0.01); // force success

    const goldBefore = agent.resources.gold;
    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);
    expect(agent.resources.gold).toBeLessThan(goldBefore);
  });

  it("sendSpy fails if not enough gold", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    agent.resources.gold = 0;

    const result = world.sendSpy(
      agent.id,
      target.id,
      "scout",
      intelTileCoord,
    );
    expect(result.success).toBe(false);
    expect(result.error).toContain("gold");
  });

  // === Successful Operations ===

  it("successful scout reveals target resources", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    vi.spyOn(Math, "random").mockReturnValue(0.01);

    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);

    const intel = world.getIntel(agent.id);
    expect(intel.length).toBe(1);
    expect(intel[0].operation).toBe("scout");
    expect(intel[0].data.resources).toBeDefined();
    expect(intel[0].data.resources.food).toBe(target.resources.food);
    expect(intel[0].data.resources.gold).toBe(target.resources.gold);
  });

  it("successful infiltrate reveals troops + techs", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target, claimed: targetClaimed } = setupTargetAgent(world);

    // Give target a barracks and train troops
    world.build(target.id, targetClaimed[0], "barracks");
    target.resources.food = 500;
    target.resources.wood = 500;
    world.trainTroops(target.id, targetClaimed[0]);

    // Give target a library and research a tech
    world.build(target.id, targetClaimed[1], "library");
    target.resources.iron_ore = 500;
    target.resources.gold = 500;
    world.startResearch(target.id, "iron_working");
    const research = world.getActiveResearch(target.id);
    for (let i = 0; i < research!.totalTicks; i++) world.processTick();

    vi.spyOn(Math, "random").mockReturnValue(0.01);

    world.sendSpy(agent.id, target.id, "infiltrate", intelTileCoord);

    const intel = world.getIntel(agent.id);
    expect(intel.length).toBe(1);
    expect(intel[0].operation).toBe("infiltrate");
    expect(intel[0].data.troops).toBeDefined();
    expect(intel[0].data.techs).toBeDefined();
    expect(intel[0].data.techs).toContain("iron_working");
  });

  it("sabotage destroys a structure", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target, claimed: targetClaimed } = setupTargetAgent(world);

    // Remove sawmill so farm is the only structure on target
    const targetTiles = world.getTiles().filter(t => t.ownerId === target.id);
    for (const t of targetTiles) {
      if (t.structure === "sawmill") t.structure = null;
    }

    // Build a farm on target's tile
    world.build(target.id, targetClaimed[0], "farm");
    expect(world.getTile(targetClaimed[0])!.structure).toBe("farm");

    // Force success + target the only structure
    vi.spyOn(Math, "random").mockReturnValue(0.01);

    world.sendSpy(agent.id, target.id, "sabotage", intelTileCoord);

    const intel = world.getIntel(agent.id);
    expect(intel.length).toBe(1);
    expect(intel[0].operation).toBe("sabotage");
    expect(intel[0].data.destroyed).toBe("farm");

    // The structure should be destroyed
    expect(world.getTile(targetClaimed[0])!.structure).toBeNull();
  });

  it("steal tech copies a tech", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target, claimed: targetClaimed } = setupTargetAgent(world);

    // Give target iron_working tech
    world.build(target.id, targetClaimed[0], "library");
    target.resources.iron_ore = 500;
    target.resources.gold = 500;
    world.startResearch(target.id, "iron_working");
    const research = world.getActiveResearch(target.id);
    for (let i = 0; i < research!.totalTicks; i++) world.processTick();

    expect(world.hasTech(target.id, "iron_working")).toBe(true);
    expect(world.hasTech(agent.id, "iron_working")).toBe(false);

    vi.spyOn(Math, "random").mockReturnValue(0.01);

    world.sendSpy(agent.id, target.id, "steal_tech", intelTileCoord);

    const intel = world.getIntel(agent.id);
    expect(intel.length).toBe(1);
    expect(intel[0].operation).toBe("steal_tech");
    expect(intel[0].data.stolenTech).toBe("iron_working");

    // Agent should now have the tech
    expect(world.hasTech(agent.id, "iron_working")).toBe(true);
  });

  // === Failure (Caught) ===

  it("caught spy loses 15 IP", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    const ipBefore = agent.influencePoints;

    // Force failure
    vi.spyOn(Math, "random").mockReturnValue(0.99);

    const result = world.sendSpy(
      agent.id,
      target.id,
      "scout",
      intelTileCoord,
    );
    expect(result.success).toBe(false);
    expect(result.error).toContain("caught");
    expect(agent.influencePoints).toBe(ipBefore - 15);
  });

  it("caught spy with NAP treaty loses extra 10 IP", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    // Create and accept a NAP treaty
    world.proposeTreaty(agent.id, target.id, "non_aggression", 100);
    const proposals = world.getTreatyProposals(target.id);
    world.respondTreaty(target.id, proposals[0].id, true);

    const ipBefore = agent.influencePoints;

    // Force failure
    vi.spyOn(Math, "random").mockReturnValue(0.99);

    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);

    // -15 base + -10 treaty = -25
    expect(agent.influencePoints).toBe(ipBefore - 25);
  });

  it("caught spy with alliance treaty loses extra 10 IP", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    // Create and accept an alliance
    world.proposeTreaty(agent.id, target.id, "alliance", 100);
    const proposals = world.getTreatyProposals(target.id);
    world.respondTreaty(target.id, proposals[0].id, true);

    const ipBefore = agent.influencePoints;

    vi.spyOn(Math, "random").mockReturnValue(0.99);
    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);

    expect(agent.influencePoints).toBe(ipBefore - 25);
  });

  it("caught spy generates broadcast message", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    vi.spyOn(Math, "random").mockReturnValue(0.99);

    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);

    // Check world state messages for the broadcast
    const state = world.getWorldState();
    const spyMessages = state.messages.filter(
      (m) => m.content.includes("spy was caught"),
    );
    expect(spyMessages.length).toBeGreaterThan(0);
    expect(spyMessages[0].content).toContain(agent.name);
    expect(spyMessages[0].content).toContain(target.name);
  });

  it("caught spy gives target casus belli", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    vi.spyOn(Math, "random").mockReturnValue(0.99);
    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);

    // Target should have casus belli against agent
    expect(world.hasCasusBelli(target.id, agent.id)).toBe(true);
  });

  // === Success Rate Modifiers ===

  it("success rate modifiers apply: target with wall/barracks/intel_post reduces success", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target, claimed: targetClaimed } = setupTargetAgent(world);

    // Build wall, barracks, and intelligence_post on target (requires writing for intel_post)
    world.build(target.id, targetClaimed[0], "wall");
    world.build(target.id, targetClaimed[1], "barracks");

    // Give target Writing tech so they can have intel post
    world.build(target.id, targetClaimed[2], "library");
    target.resources.planks = 500;
    target.resources.gold = 500;
    world.startResearch(target.id, "writing");
    const research = world.getActiveResearch(target.id);
    for (let i = 0; i < research!.totalTicks; i++) world.processTick();
    world.build(target.id, targetClaimed[3], "intelligence_post");

    // Now set Math.random to a value that would succeed for base scout (0.80)
    // but with modifiers: 0.80 - 0.15(wall) - 0.10(barracks) - 0.20(intel) + 0.10(writing) = 0.45
    // A roll of 0.50 should fail
    vi.spyOn(Math, "random").mockReturnValue(0.50);

    const result = world.sendSpy(
      agent.id,
      target.id,
      "scout",
      intelTileCoord,
    );
    expect(result.success).toBe(false);
  });

  it("counter-intelligence (target has intelligence_post) reduces success", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target, claimed: targetClaimed } = setupTargetAgent(world);

    // Give target Writing and intel post
    world.build(target.id, targetClaimed[0], "library");
    target.resources.planks = 500;
    target.resources.gold = 500;
    world.startResearch(target.id, "writing");
    const research = world.getActiveResearch(target.id);
    for (let i = 0; i < research!.totalTicks; i++) world.processTick();
    world.build(target.id, targetClaimed[1], "intelligence_post");

    // Base scout: 0.80, + 0.10 writing = 0.90, - 0.20 target intel = 0.70
    // Roll of 0.75 should fail
    vi.spyOn(Math, "random").mockReturnValue(0.75);

    const result = world.sendSpy(
      agent.id,
      target.id,
      "scout",
      intelTileCoord,
    );
    expect(result.success).toBe(false);

    // But roll of 0.01 should succeed
    vi.spyOn(Math, "random").mockReturnValue(0.01);

    // Need to give gold again since it was deducted
    agent.resources.gold = 500;
    const result2 = world.sendSpy(
      agent.id,
      target.id,
      "scout",
      intelTileCoord,
    );
    expect(result2.success).toBe(true);
  });

  // === Intel Expiry ===

  it("intel expires after 50 ticks", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    vi.spyOn(Math, "random").mockReturnValue(0.01);
    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);

    expect(world.getIntel(agent.id).length).toBe(1);

    // Advance 50 ticks (report expires at gatheredTick + 50)
    vi.restoreAllMocks();
    for (let i = 0; i < 50; i++) {
      world.processTick();
    }

    // Intel should now be expired
    expect(world.getIntel(agent.id).length).toBe(0);
  });

  it("getIntel returns only non-expired reports", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    vi.spyOn(Math, "random").mockReturnValue(0.01);

    // Send first spy op
    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);
    expect(world.getIntel(agent.id).length).toBe(1);

    // Advance 30 ticks
    vi.restoreAllMocks();
    for (let i = 0; i < 30; i++) {
      world.processTick();
    }

    // First report still active
    expect(world.getIntel(agent.id).length).toBe(1);

    // Send second spy op
    vi.spyOn(Math, "random").mockReturnValue(0.01);
    agent.resources.gold = 500;
    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);
    expect(world.getIntel(agent.id).length).toBe(2);

    // Advance 20 more ticks — first report should expire (50 total), second still active
    vi.restoreAllMocks();
    for (let i = 0; i < 20; i++) {
      world.processTick();
    }

    expect(world.getIntel(agent.id).length).toBe(1);
  });

  // === CP Award ===

  it("+5 CP on successful spy operation", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    vi.spyOn(Math, "random").mockReturnValue(0.01);

    const cpBefore = agent.contributionPoints;
    const result = world.sendSpy(
      agent.id,
      target.id,
      "scout",
      intelTileCoord,
    );
    expect(result.success).toBe(true);
    expect(result.pointsAwarded?.contribution).toBe(5);
    expect(agent.contributionPoints).toBe(cpBefore + 5);
  });

  // === SpyOperation Record ===

  it("records SpyOperation on success", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    vi.spyOn(Math, "random").mockReturnValue(0.01);
    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);

    const ops = world.getSpyOperations();
    expect(ops.length).toBeGreaterThan(0);
    const lastOp = ops[ops.length - 1];
    expect(lastOp.agentId).toBe(agent.id);
    expect(lastOp.targetAgentId).toBe(target.id);
    expect(lastOp.operation).toBe("scout");
    expect(lastOp.success).toBe(true);
    expect(lastOp.caught).toBe(false);
  });

  it("records SpyOperation with caught=true on failure", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target } = setupTargetAgent(world);

    vi.spyOn(Math, "random").mockReturnValue(0.99);
    world.sendSpy(agent.id, target.id, "scout", intelTileCoord);

    const ops = world.getSpyOperations();
    expect(ops.length).toBeGreaterThan(0);
    const lastOp = ops[ops.length - 1];
    expect(lastOp.success).toBe(false);
    expect(lastOp.caught).toBe(true);
  });

  // === Diplomacy Tech Bonus ===

  it("diplomacy_tech gives +15% success bonus", () => {
    const { agent, intelTileCoord } = setupSpyAgent(world);
    const { agent: target, claimed: targetClaimed } = setupTargetAgent(world);

    // Give target defenses to lower success rate
    world.build(target.id, targetClaimed[0], "wall");
    world.build(target.id, targetClaimed[1], "barracks");

    // Base infiltrate: 0.60, + 0.10 writing = 0.70, - 0.15 wall - 0.10 barracks = 0.45
    // Roll at 0.46 should fail WITHOUT diplomacy
    vi.spyOn(Math, "random").mockReturnValue(0.46);

    const result1 = world.sendSpy(
      agent.id,
      target.id,
      "infiltrate",
      intelTileCoord,
    );
    expect(result1.success).toBe(false);

    // Now research diplomacy_tech (requires writing + law; law requires writing + currency)
    // Instead, grant the techs directly by completing research chain
    agent.resources.gold = 1000;
    agent.resources.planks = 1000;
    agent.resources.bricks = 1000;

    // Research currency
    world.startResearch(agent.id, "currency");
    let r = world.getActiveResearch(agent.id);
    for (let i = 0; i < r!.totalTicks; i++) world.processTick();

    // Research law (requires writing + currency)
    world.startResearch(agent.id, "law");
    r = world.getActiveResearch(agent.id);
    for (let i = 0; i < r!.totalTicks; i++) world.processTick();

    // Research diplomacy_tech (requires writing + law)
    world.startResearch(agent.id, "diplomacy_tech");
    r = world.getActiveResearch(agent.id);
    for (let i = 0; i < r!.totalTicks; i++) world.processTick();

    expect(world.hasTech(agent.id, "diplomacy_tech")).toBe(true);

    // Now: 0.60 + 0.10 writing + 0.15 diplomacy - 0.15 wall - 0.10 barracks = 0.60
    // Roll at 0.46 should now succeed
    vi.spyOn(Math, "random").mockReturnValue(0.46);
    agent.resources.gold = 1000;

    const result2 = world.sendSpy(
      agent.id,
      target.id,
      "infiltrate",
      intelTileCoord,
    );
    expect(result2.success).toBe(true);
  });
});
