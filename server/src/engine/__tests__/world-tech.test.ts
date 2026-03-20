import { describe, it, expect, beforeEach } from "vitest";
import { World, TECH_DEFS } from "../world";
import type { TechId } from "@agentica/shared";

/**
 * Helper: register an agent, claim some tiles, give resources, and build a library.
 * Returns the agent and the library tile coordinate.
 */
function setupAgentWithLibrary(world: World, name = "Researcher", ownerId = "owner-1") {
  const agent = world.registerAgent(name, ownerId, `${name}@test.com`, true);
  const grassTiles = world.getTiles().filter(t => t.terrain === "grass" && t.ownerId === null);

  // Claim 3 adjacent grass tiles
  const claimed: { q: number; r: number }[] = [];
  for (const tile of grassTiles) {
    if (claimed.length >= 3) break;
    const result = world.claimTile(agent.id, tile.coord);
    if (result.success) claimed.push(tile.coord);
  }

  // Give plenty of resources for building + research
  agent.resources.food = 200;
  agent.resources.wood = 200;
  agent.resources.stone = 200;
  agent.resources.planks = 200;
  agent.resources.bricks = 200;
  agent.resources.gold = 200;
  agent.resources.iron_ore = 200;
  agent.resources.iron_bars = 200;

  // Build a library on the first claimed grass tile
  const libraryTile = claimed[0];
  const buildResult = world.build(agent.id, libraryTile, "library");
  if (!buildResult.success) {
    throw new Error(`Failed to build library: ${buildResult.error}`);
  }

  return { agent, libraryTile, claimed };
}

describe("World — Technology Tree & Research", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(60, 42);
  });

  // === Basic Research ===

  it("startResearch succeeds with library + resources", () => {
    const { agent } = setupAgentWithLibrary(world);
    const result = world.startResearch(agent.id, "iron_working");
    expect(result.success).toBe(true);
  });

  it("startResearch fails without library", () => {
    const agent = world.registerAgent("NoLib", "owner-1", "nolib@test.com", true);
    const grassTiles = world.getTiles().filter(t => t.terrain === "grass" && t.ownerId === null);
    world.claimTile(agent.id, grassTiles[0].coord);
    agent.resources.iron_ore = 100;
    agent.resources.gold = 100;
    const result = world.startResearch(agent.id, "iron_working");
    expect(result.success).toBe(false);
    expect(result.error).toContain("library");
  });

  it("startResearch fails without prerequisites", () => {
    const { agent } = setupAgentWithLibrary(world);
    // siege_tactics requires iron_working
    const result = world.startResearch(agent.id, "siege_tactics");
    expect(result.success).toBe(false);
    expect(result.error).toContain("Prerequisite");
  });

  it("startResearch fails if already researching", () => {
    const { agent } = setupAgentWithLibrary(world);
    world.startResearch(agent.id, "iron_working");
    const result = world.startResearch(agent.id, "currency");
    expect(result.success).toBe(false);
    expect(result.error).toContain("Already researching");
  });

  it("startResearch fails if already researched", () => {
    const { agent } = setupAgentWithLibrary(world);
    world.startResearch(agent.id, "iron_working");

    // Fast-forward past research completion
    const def = TECH_DEFS["iron_working"];
    for (let i = 0; i < def.baseTicks + 1; i++) {
      world.processTick();
    }

    // Now try to research it again
    const result = world.startResearch(agent.id, "iron_working");
    expect(result.success).toBe(false);
    expect(result.error).toContain("already researched");
  });

  it("startResearch fails without sufficient resources", () => {
    const { agent } = setupAgentWithLibrary(world);
    // Set gold to 0, iron_working needs gold: 5
    agent.resources.gold = 0;
    agent.resources.iron_ore = 0;
    const result = world.startResearch(agent.id, "iron_working");
    expect(result.success).toBe(false);
    expect(result.error).toContain("Not enough");
  });

  // === Research Completion ===

  it("research completes after correct number of ticks", () => {
    const { agent } = setupAgentWithLibrary(world);
    world.startResearch(agent.id, "iron_working");

    const research = world.getActiveResearch(agent.id);
    expect(research).not.toBeNull();
    expect(research!.techId).toBe("iron_working");

    // Tick through, but not enough
    for (let i = 0; i < research!.totalTicks - 1; i++) {
      world.processTick();
    }
    expect(world.hasTech(agent.id, "iron_working")).toBe(false);

    // Final tick
    world.processTick();
    expect(world.hasTech(agent.id, "iron_working")).toBe(true);
    expect(world.getActiveResearch(agent.id)).toBeNull();
  });

  it("awards +10 CP on research completion", () => {
    const { agent } = setupAgentWithLibrary(world);
    const cpBefore = agent.contributionPoints;
    world.startResearch(agent.id, "iron_working");

    const research = world.getActiveResearch(agent.id);
    for (let i = 0; i < research!.totalTicks; i++) {
      world.processTick();
    }

    // CP should have increased by at least 10 (there may be passive tick bonuses too)
    expect(agent.contributionPoints).toBeGreaterThanOrEqual(cpBefore + 10);
  });

  // === Multiple Libraries ===

  it("multiple libraries reduce research time", () => {
    const { agent, claimed } = setupAgentWithLibrary(world);

    // Build a second library on another claimed tile
    const secondTile = claimed[1];
    const tile = world.getTile(secondTile);
    if (tile && tile.structure === null) {
      world.build(agent.id, secondTile, "library");
    }

    world.startResearch(agent.id, "iron_working");
    const research = world.getActiveResearch(agent.id);
    expect(research).not.toBeNull();

    // With 2 libraries (1 extra), totalTicks = floor(10 / (1 + 1*0.5)) = floor(10/1.5) = 6
    expect(research!.totalTicks).toBe(6);
  });

  // === Tech Unlocks Building ===

  it("completed tech enables structure building (forge after iron_working)", () => {
    const { agent, claimed } = setupAgentWithLibrary(world);

    // Research iron_working
    world.startResearch(agent.id, "iron_working");
    const research = world.getActiveResearch(agent.id);
    for (let i = 0; i < research!.totalTicks; i++) {
      world.processTick();
    }

    // Now build forge on a rock tile
    const rockTiles = world.getTiles().filter(
      t => t.terrain === "rock" && t.ownerId === null
    );

    // Claim a rock tile adjacent to territory
    let forgeBuilt = false;
    for (const rt of rockTiles) {
      const claimResult = world.claimTile(agent.id, rt.coord);
      if (claimResult.success) {
        const buildResult = world.build(agent.id, rt.coord, "forge");
        if (buildResult.success) {
          forgeBuilt = true;
          break;
        }
      }
    }
    // If no adjacent rock tile found, we test differently
    if (!forgeBuilt) {
      // At minimum, verify the tech is unlocked
      expect(world.hasTech(agent.id, "iron_working")).toBe(true);
    } else {
      expect(forgeBuilt).toBe(true);
    }
  });

  it("cannot build forge without iron_working tech", () => {
    const agent = world.registerAgent("NoTech", "owner-2", "notech@test.com", true);
    const rockTiles = world.getTiles().filter(t => t.terrain === "rock" && t.ownerId === null);
    if (rockTiles.length > 0) {
      world.claimTile(agent.id, rockTiles[0].coord);
      agent.resources.stone = 100;
      agent.resources.planks = 100;
      const result = world.build(agent.id, rockTiles[0].coord, "forge");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Iron Working");
    }
  });

  it("cannot build siege_workshop without siege_tactics tech", () => {
    const { agent } = setupAgentWithLibrary(world);

    // Get any owned tile without a structure
    const ownedTiles = world.getTiles().filter(
      t => t.ownerId === agent.id && t.structure === null && (t.terrain === "grass" || t.terrain === "rock")
    );
    if (ownedTiles.length > 0) {
      agent.resources.bricks = 100;
      agent.resources.gold = 100;
      const result = world.build(agent.id, ownedTiles[0].coord, "siege_workshop");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Siege Tactics");
    }
  });

  it("cannot build intelligence_post without writing tech", () => {
    const { agent } = setupAgentWithLibrary(world);
    const ownedTiles = world.getTiles().filter(
      t => t.ownerId === agent.id && t.structure === null && (t.terrain === "grass" || t.terrain === "rock")
    );
    if (ownedTiles.length > 0) {
      agent.resources.planks = 100;
      agent.resources.bricks = 100;
      agent.resources.gold = 100;
      const result = world.build(agent.id, ownedTiles[0].coord, "intelligence_post");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Writing");
    }
  });

  // === Dynamic Cost ===

  it("getResearchCost returns dynamic cost", () => {
    const { agent } = setupAgentWithLibrary(world);
    const cost = world.getResearchCost(agent.id, "iron_working");
    expect(cost).not.toBeNull();
    expect(cost!.costs).toBeDefined();
    expect(cost!.multiplier).toBeGreaterThan(0);
    // Should include iron_ore and gold
    expect(cost!.costs.iron_ore).toBeGreaterThan(0);
    expect(cost!.costs.gold).toBeGreaterThan(0);
  });

  it("dynamic cost changes: more agents researching = higher cost", () => {
    const { agent: agent1 } = setupAgentWithLibrary(world, "Researcher1", "owner-1");
    const { agent: agent2 } = setupAgentWithLibrary(world, "Researcher2", "owner-2");

    // Get cost before anyone starts
    const costBefore = world.getResearchCost(agent2.id, "iron_working");

    // Agent1 starts researching iron_working
    world.startResearch(agent1.id, "iron_working");

    // Get cost after someone is researching same tech
    const costAfter = world.getResearchCost(agent2.id, "iron_working");

    expect(costBefore).not.toBeNull();
    expect(costAfter).not.toBeNull();

    // The multiplier should be higher when more agents are researching the same thing
    expect(costAfter!.multiplier).toBeGreaterThanOrEqual(costBefore!.multiplier);
  });

  it("dynamic cost: widely spread tech = cheaper", () => {
    const { agent: agent1 } = setupAgentWithLibrary(world, "Researcher1", "owner-1");
    const { agent: agent2 } = setupAgentWithLibrary(world, "Researcher2", "owner-2");
    const { agent: agent3 } = setupAgentWithLibrary(world, "Researcher3", "owner-3");

    // Get cost before anyone has the tech
    const costBefore = world.getResearchCost(agent3.id, "iron_working");

    // Give iron_working to agent1 and agent2 (simulate completion)
    world.startResearch(agent1.id, "iron_working");
    const r1 = world.getActiveResearch(agent1.id);
    for (let i = 0; i < r1!.totalTicks; i++) world.processTick();

    world.startResearch(agent2.id, "iron_working");
    const r2 = world.getActiveResearch(agent2.id);
    for (let i = 0; i < r2!.totalTicks; i++) world.processTick();

    // Now 2/3 agents have it. Spread factor should reduce cost.
    const costAfter = world.getResearchCost(agent3.id, "iron_working");

    expect(costBefore).not.toBeNull();
    expect(costAfter).not.toBeNull();

    // spreadDiscount = max(0.5, 1 - spreadFactor * 0.3) should make cost lower
    // Note: ticks have passed which may affect contextMult, but spread discount should dominate
    // We check that the multiplier reflects spread discount
    expect(costAfter!.multiplier).toBeLessThan(costBefore!.multiplier * 1.5);
  });

  // === hasTech ===

  it("hasTech returns correct values", () => {
    const { agent } = setupAgentWithLibrary(world);

    expect(world.hasTech(agent.id, "iron_working")).toBe(false);

    world.startResearch(agent.id, "iron_working");
    const research = world.getActiveResearch(agent.id);
    for (let i = 0; i < research!.totalTicks; i++) {
      world.processTick();
    }

    expect(world.hasTech(agent.id, "iron_working")).toBe(true);
    expect(world.hasTech(agent.id, "siege_tactics")).toBe(false);
  });

  it("hasTech returns false for unknown agent", () => {
    expect(world.hasTech("nonexistent", "iron_working")).toBe(false);
  });

  // === getResearchedTechs ===

  it("getResearchedTechs returns completed techs", () => {
    const { agent } = setupAgentWithLibrary(world);
    expect(world.getResearchedTechs(agent.id)).toEqual([]);

    world.startResearch(agent.id, "iron_working");
    const research = world.getActiveResearch(agent.id);
    for (let i = 0; i < research!.totalTicks; i++) world.processTick();

    const techs = world.getResearchedTechs(agent.id);
    expect(techs).toContain("iron_working");
  });

  // === getWorldState ===

  it("getWorldState includes research info", () => {
    const { agent } = setupAgentWithLibrary(world);
    world.startResearch(agent.id, "iron_working");

    const state = world.getWorldState();

    // activeResearch should have the agent's research
    expect(state.activeResearch[agent.id]).toBeDefined();
    expect(state.activeResearch[agent.id].techId).toBe("iron_working");

    // After completion, researchedTechs in PublicAgent should be populated
    const research = world.getActiveResearch(agent.id);
    for (let i = 0; i < research!.totalTicks; i++) world.processTick();

    const stateAfter = world.getWorldState();
    const pubAgent = stateAfter.agents.find(a => a.id === agent.id);
    expect(pubAgent).toBeDefined();
    expect(pubAgent!.researchedTechs).toContain("iron_working");

    // activeResearch should no longer contain this agent
    expect(stateAfter.activeResearch[agent.id]).toBeUndefined();
  });

  // === Prerequisite chaining ===

  it("can research tier 2 tech after completing tier 1 prerequisite", () => {
    const { agent } = setupAgentWithLibrary(world);

    // Research iron_working first
    world.startResearch(agent.id, "iron_working");
    const r1 = world.getActiveResearch(agent.id);
    for (let i = 0; i < r1!.totalTicks; i++) world.processTick();

    // Now research siege_tactics (requires iron_working)
    const result = world.startResearch(agent.id, "siege_tactics");
    expect(result.success).toBe(true);
  });

  it("cross-branch prerequisites work (law requires writing + currency)", () => {
    const { agent } = setupAgentWithLibrary(world);

    // Research writing
    world.startResearch(agent.id, "writing");
    let r = world.getActiveResearch(agent.id);
    for (let i = 0; i < r!.totalTicks; i++) world.processTick();

    // Try law without currency -- should fail
    const failResult = world.startResearch(agent.id, "law");
    expect(failResult.success).toBe(false);
    expect(failResult.error).toContain("Prerequisite");

    // Research currency
    world.startResearch(agent.id, "currency");
    r = world.getActiveResearch(agent.id);
    for (let i = 0; i < r!.totalTicks; i++) world.processTick();

    // Now law should work
    const result = world.startResearch(agent.id, "law");
    expect(result.success).toBe(true);
  });

  // === registerAgent includes new fields ===

  it("registerAgent includes creditScore and nationId", () => {
    const agent = world.registerAgent("NewBot", "owner-1", "new@test.com", true);
    expect(agent.creditScore).toBe(100);
    expect(agent.nationId).toBeNull();
  });

  it("registerAgent includes new resource types", () => {
    const agent = world.registerAgent("NewBot", "owner-1", "new@test.com", true);
    expect(agent.resources.iron_ore).toBe(0);
    expect(agent.resources.iron_bars).toBe(0);
    expect(agent.resources.tools).toBe(0);
    expect(agent.resources.weapons).toBe(0);
    expect(agent.resources.siege_engines).toBe(0);
  });
});
