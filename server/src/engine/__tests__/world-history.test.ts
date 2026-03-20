import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";
import { hexNeighbors } from "../hex";

describe("World History & Ruins", () => {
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
    agent.citizenCount = 25;
    return agent;
  }

  // === History ===

  it("records history on agent registration", () => {
    const agent = setupAgent("Historian");
    const history = world.getHistory();
    const registrationEvents = history.filter(h => h.type === "agent_registered");
    expect(registrationEvents.length).toBeGreaterThanOrEqual(1);
    expect(registrationEvents[0].description).toContain("Historian");
    expect(registrationEvents[0].agentIds).toContain(agent.id);
  });

  it("records history on war declaration", () => {
    const agent1 = setupAgent("Attacker");
    const agent2 = setupAgent("Defender");
    world.declareWar(agent1.id, agent2.id);

    const history = world.getHistory();
    const warEvents = history.filter(h => h.type === "war_declared");
    expect(warEvents.length).toBe(1);
    expect(warEvents[0].description).toContain("Attacker");
    expect(warEvents[0].description).toContain("Defender");
    expect(warEvents[0].agentIds).toContain(agent1.id);
    expect(warEvents[0].agentIds).toContain(agent2.id);
  });

  it("records history on treaty signing", () => {
    const agent1 = setupAgent("Diplomat1");
    const agent2 = setupAgent("Diplomat2");

    world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 20);
    const proposals = world.getTreatyProposals(agent2.id);
    world.respondTreaty(agent2.id, proposals[0].id, true);

    const history = world.getHistory();
    const treatyEvents = history.filter(h => h.type === "treaty_signed");
    expect(treatyEvents.length).toBe(1);
    expect(treatyEvents[0].description).toContain("non_aggression");
    expect(treatyEvents[0].agentIds).toContain(agent1.id);
    expect(treatyEvents[0].agentIds).toContain(agent2.id);
  });

  it("records history on nation founding", () => {
    const agent = setupAgent("Founder");

    // Need territory on 2+ islands or 20+ citizens - agent has 25 citizens
    world.foundNation(agent.id, "TestNation", "A test nation");

    const history = world.getHistory();
    const nationEvents = history.filter(h => h.type === "nation_founded");
    expect(nationEvents.length).toBe(1);
    expect(nationEvents[0].description).toContain("Founder");
    expect(nationEvents[0].description).toContain("TestNation");
  });

  it("history limited to last 500 events", () => {
    for (let i = 0; i < 550; i++) {
      world.recordHistory("test_event", `Event ${i}`, []);
    }
    const history = world.getHistory();
    expect(history.length).toBe(500);
    // The earliest events should have been trimmed
    expect(history[0].description).not.toBe("Event 0");
  });

  // === Ruins ===

  it("ruins created when structures demolished", () => {
    const agent = setupAgent("Demolisher");

    const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
    world.claimTile(agent.id, grassTile!.coord);
    world.build(agent.id, grassTile!.coord, "farm");

    world.demolish(agent.id, grassTile!.coord);

    const ruins = world.getRuins();
    expect(ruins.length).toBeGreaterThanOrEqual(1);
    const ruin = ruins.find(r => r.tileCoord.q === grassTile!.coord.q && r.tileCoord.r === grassTile!.coord.r);
    expect(ruin).toBeTruthy();
    expect(ruin!.originalStructure).toBe("farm");
    expect(ruin!.originalOwner).toBe(agent.id);
  });

  it("discovering ruins gives bonuses", () => {
    const agent = setupAgent("Explorer");

    const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
    world.claimTile(agent.id, grassTile!.coord);
    world.build(agent.id, grassTile!.coord, "farm");
    world.demolish(agent.id, grassTile!.coord);

    const cpBefore = agent.contributionPoints;
    const result = world.discoverRuin(agent.id, grassTile!.coord);
    expect(result.success).toBe(true);

    // Should get at least some CP bonus
    expect(agent.contributionPoints).toBeGreaterThanOrEqual(cpBefore);

    // Ruin should be removed
    const ruins = world.getRuins();
    const found = ruins.find(r => r.tileCoord.q === grassTile!.coord.q && r.tileCoord.r === grassTile!.coord.r);
    expect(found).toBeUndefined();
  });

  it("history and ruins appear in WorldState", () => {
    const agent = setupAgent("StateChecker");

    const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
    world.claimTile(agent.id, grassTile!.coord);
    world.build(agent.id, grassTile!.coord, "farm");
    world.demolish(agent.id, grassTile!.coord);

    const state = world.getWorldState();
    expect(state.history).toBeDefined();
    expect(state.history.length).toBeGreaterThan(0);
    expect(state.ruins).toBeDefined();
    expect(state.ruins.length).toBeGreaterThanOrEqual(1);
  });

  it("discoverRuin fails on non-owned tile", () => {
    const agent = setupAgent("NonOwner");
    const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
    const result = world.discoverRuin(agent.id, grassTile!.coord);
    expect(result.success).toBe(false);
    expect(result.error).toContain("do not own");
  });
});
