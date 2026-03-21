import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";
import { hexNeighbors } from "../hex";
import type { HexCoord } from "@agentica/shared";

/**
 * Helper: register an agent, claim tiles, give resources, build library,
 * research Writing + Currency + Law techs so the agent can found a nation.
 * Also sets citizenCount >= 100 to satisfy nation founding requirements.
 */
function setupNationAgent(
  world: World,
  name = "NationFounder",
  ownerId = "owner-nation",
) {
  const agent = world.registerAgent(name, ownerId, `${name}@test.com`, true);

  // Classical Age requires 5+ citizens and a sawmill
  agent.citizenCount = 20;

  // Give resources upfront so tile claims and builds don't fail
  agent.resources.food = 5000;
  agent.resources.wood = 5000;
  agent.resources.stone = 5000;
  agent.resources.planks = 5000;
  agent.resources.bricks = 5000;
  agent.resources.gold = 5000;
  agent.resources.iron_ore = 5000;
  agent.resources.iron_bars = 5000;

  // BFS-style claiming: claim adjacent grass tiles
  const firstGrass = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
  const allClaimed: HexCoord[] = [];
  if (firstGrass) {
    world.claimTile(agent.id, firstGrass.coord);
    allClaimed.push(firstGrass.coord);
  }
  let frontier = [...allClaimed];
  while (allClaimed.length < 6 && frontier.length > 0) {
    const nextFrontier: HexCoord[] = [];
    for (const coord of frontier) {
      if (allClaimed.length >= 6) break;
      for (const n of hexNeighbors(coord)) {
        if (allClaimed.length >= 6) break;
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

  // Build sawmill on first tile, use remaining for test
  world.build(agent.id, allClaimed[0], "sawmill");
  const claimed = allClaimed.slice(1);

  // Reset resources after claims/builds
  agent.resources.food = 5000;
  agent.resources.wood = 5000;
  agent.resources.stone = 5000;
  agent.resources.planks = 5000;
  agent.resources.bricks = 5000;
  agent.resources.gold = 5000;
  agent.resources.iron_ore = 5000;
  agent.resources.iron_bars = 5000;

  // Build a library on the first available tile (unlocked at Classical Age)
  world.build(agent.id, claimed[0], "library");

  // Research Writing tech
  world.startResearch(agent.id, "writing");
  let research = world.getActiveResearch(agent.id);
  for (let i = 0; i < research!.totalTicks; i++) world.processTick();

  // Research Currency tech
  agent.resources.gold = 5000;
  agent.resources.planks = 5000;
  world.startResearch(agent.id, "currency");
  research = world.getActiveResearch(agent.id);
  for (let i = 0; i < research!.totalTicks; i++) world.processTick();

  // Research Law tech (requires Writing + Currency)
  agent.resources.gold = 5000;
  agent.resources.planks = 5000;
  agent.resources.bricks = 5000;
  world.startResearch(agent.id, "law");
  research = world.getActiveResearch(agent.id);
  for (let i = 0; i < research!.totalTicks; i++) world.processTick();

  // Set citizenCount to satisfy founding requirement (100+)
  agent.citizenCount = 120;

  return { agent, claimed };
}

/**
 * Helper: register a basic agent with resources but no tech.
 */
function setupBasicAgent(
  world: World,
  name = "BasicBot",
  ownerId = "owner-basic",
) {
  const agent = world.registerAgent(name, ownerId, `${name}@test.com`, true);
  const grassTiles = world
    .getTiles()
    .filter((t) => t.terrain === "grass" && t.ownerId === null);

  const claimed: { q: number; r: number }[] = [];
  for (const tile of grassTiles) {
    if (claimed.length >= 5) break;
    const result = world.claimTile(agent.id, tile.coord);
    if (result.success) claimed.push(tile.coord);
  }

  agent.resources.food = 5000;
  agent.resources.wood = 5000;
  agent.resources.stone = 5000;
  agent.resources.planks = 5000;
  agent.resources.bricks = 5000;
  agent.resources.gold = 5000;

  return { agent, claimed };
}

describe("World — Governance & Nations", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(80, 42);
  });

  // === Nation Founding ===

  it("foundNation succeeds with Law tech + 100+ citizens", () => {
    const { agent } = setupNationAgent(world);

    const result = world.foundNation(agent.id, "TestNation", "A test nation");
    expect(result.success).toBe(true);
    expect(result.pointsAwarded?.contribution).toBe(20);
    expect(result.pointsAwarded?.influence).toBe(20);

    // Agent should be in the nation
    expect(agent.nationId).not.toBeNull();

    const nation = world.getNation(agent.nationId!);
    expect(nation).not.toBeNull();
    expect(nation!.name).toBe("TestNation");
    expect(nation!.leaderId).toBe(agent.id);
    expect(nation!.memberIds).toContain(agent.id);
  });

  it("foundNation fails without Law tech AND insufficient population", () => {
    const { agent } = setupBasicAgent(world);
    agent.citizenCount = 5; // not enough without Law tech (need 20+)

    const result = world.foundNation(agent.id, "NoTechNation", "Should fail");
    expect(result.success).toBe(false);
    expect(result.error).toContain("20+ citizens");
  });

  it("foundNation succeeds without Law tech if 20+ citizens", () => {
    const { agent } = setupBasicAgent(world);
    agent.citizenCount = 25;

    const result = world.foundNation(agent.id, "PopNation", "Founded by population");
    expect(result.success).toBe(true);
  });

  it("foundNation fails if already in a nation", () => {
    const { agent } = setupNationAgent(world);

    const result1 = world.foundNation(agent.id, "FirstNation", "First");
    expect(result1.success).toBe(true);

    const result2 = world.foundNation(agent.id, "SecondNation", "Should fail");
    expect(result2.success).toBe(false);
    expect(result2.error).toContain("Already");
  });

  it("foundNation awards +20 CP and +20 IP", () => {
    const { agent } = setupNationAgent(world);

    const cpBefore = agent.contributionPoints;
    const ipBefore = agent.influencePoints;

    world.foundNation(agent.id, "PointNation", "Points check");

    expect(agent.contributionPoints).toBe(cpBefore + 20);
    expect(agent.influencePoints).toBe(ipBefore + 20);
  });

  // === Join / Approve / Leave ===

  it("requestJoinNation adds to pendingMemberIds", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const { agent: joiner } = setupBasicAgent(world, "Joiner", "owner-joiner");

    const result = world.requestJoinNation(joiner.id, founder.nationId!);
    expect(result.success).toBe(true);

    const nation = world.getNation(founder.nationId!);
    expect(nation!.pendingMemberIds).toContain(joiner.id);
  });

  it("requestJoinNation fails if already in a nation", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const { agent: founder2 } = setupNationAgent(world, "Founder2", "owner-f2");
    world.foundNation(founder2.id, "OtherNation", "Other");

    const result = world.requestJoinNation(founder2.id, founder.nationId!);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Already");
  });

  it("approveMember moves agent from pending to members", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const { agent: joiner } = setupBasicAgent(world, "Joiner", "owner-joiner");
    world.requestJoinNation(joiner.id, founder.nationId!);

    const result = world.approveMember(founder.id, joiner.id);
    expect(result.success).toBe(true);

    const nation = world.getNation(founder.nationId!);
    expect(nation!.memberIds).toContain(joiner.id);
    expect(nation!.pendingMemberIds).not.toContain(joiner.id);
    expect(joiner.nationId).toBe(founder.nationId);
  });

  it("approveMember fails if caller is not leader", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const { agent: member } = setupBasicAgent(world, "Member", "owner-member");
    world.requestJoinNation(member.id, founder.nationId!);
    world.approveMember(founder.id, member.id);

    const { agent: joiner2 } = setupBasicAgent(world, "Joiner2", "owner-j2");
    world.requestJoinNation(joiner2.id, founder.nationId!);

    // Member (not leader) tries to approve
    const result = world.approveMember(member.id, joiner2.id);
    expect(result.success).toBe(false);
    expect(result.error).toContain("leader");
  });

  it("leaveNation removes agent and triggers election when leader leaves", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");
    const nationId = founder.nationId!;

    const { agent: member } = setupBasicAgent(world, "Member", "owner-member");
    world.requestJoinNation(member.id, nationId);
    world.approveMember(founder.id, member.id);

    // Leader leaves
    const result = world.leaveNation(founder.id);
    expect(result.success).toBe(true);
    expect(founder.nationId).toBeNull();

    // Election should be triggered
    const elections = world.getElections();
    const nationElections = elections.filter(e => e.nationId === nationId && !e.resolved);
    expect(nationElections.length).toBe(1);
  });

  // === Laws ===

  it("setLaw updates nation laws as leader", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const result = world.setLaw(founder.id, "taxRate", 25);
    expect(result.success).toBe(true);

    const nation = world.getNation(founder.nationId!);
    expect(nation!.laws.taxRate).toBe(25);
  });

  it("setLaw fails for non-leader", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const { agent: member } = setupBasicAgent(world, "Member", "owner-member");
    world.requestJoinNation(member.id, founder.nationId!);
    world.approveMember(founder.id, member.id);

    const result = world.setLaw(member.id, "taxRate", 25);
    expect(result.success).toBe(false);
    expect(result.error).toContain("leader");
  });

  it("setLaw validates taxRate range (0-50)", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const result = world.setLaw(founder.id, "taxRate", 75);
    expect(result.success).toBe(false);
    expect(result.error).toContain("0 and 50");
  });

  it("setLaw validates borderPolicy values", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const result = world.setLaw(founder.id, "borderPolicy", "closed");
    expect(result.success).toBe(true);

    const nation = world.getNation(founder.nationId!);
    expect(nation!.laws.borderPolicy).toBe("closed");
  });

  // === Elections ===

  it("election cycle triggers every 50 ticks for nations with 2+ members", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");
    const nationId = founder.nationId!;

    const { agent: member } = setupBasicAgent(world, "Member", "owner-member");
    world.requestJoinNation(member.id, nationId);
    world.approveMember(founder.id, member.id);

    // Advance ticks until tick reaches a multiple of 50
    const currentTick = world.getTick();
    const ticksNeeded = 50 - (currentTick % 50);
    for (let i = 0; i < ticksNeeded; i++) {
      world.processTick();
    }

    const elections = world.getElections();
    const nationElections = elections.filter(e => e.nationId === nationId && !e.resolved);
    expect(nationElections.length).toBe(1);
  });

  it("runForLeader and vote work during active election", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");
    const nationId = founder.nationId!;

    const { agent: member } = setupBasicAgent(world, "Member", "owner-member");
    world.requestJoinNation(member.id, nationId);
    world.approveMember(founder.id, member.id);

    // Advance to election
    const currentTick = world.getTick();
    const ticksNeeded = 50 - (currentTick % 50);
    for (let i = 0; i < ticksNeeded; i++) {
      world.processTick();
    }

    // Run for leader
    const runResult = world.runForLeader(member.id, "More farms!");
    expect(runResult.success).toBe(true);

    const runResult2 = world.runForLeader(founder.id, "Keep me!");
    expect(runResult2.success).toBe(true);

    // Vote
    const voteResult = world.vote(member.id, member.id);
    expect(voteResult.success).toBe(true);

    const voteResult2 = world.vote(founder.id, member.id);
    expect(voteResult2.success).toBe(true);

    // Advance past election end
    for (let i = 0; i < 5; i++) {
      world.processTick();
    }

    // Election should be resolved
    const elections = world.getElections();
    const resolved = elections.filter(e => e.nationId === nationId && e.resolved);
    expect(resolved.length).toBeGreaterThan(0);
    expect(resolved[resolved.length - 1].winnerId).toBe(member.id);

    // Member should now be leader
    const nation = world.getNation(nationId);
    expect(nation!.leaderId).toBe(member.id);
  });

  it("vote fails if not in a nation", () => {
    const { agent } = setupBasicAgent(world);
    const result = world.vote(agent.id, "some-candidate-id");
    expect(result.success).toBe(false);
    expect(result.error).toContain("Not a member");
  });

  it("vote fails if no active election", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const result = world.vote(founder.id, founder.id);
    expect(result.success).toBe(false);
    expect(result.error).toContain("No active election");
  });

  // === Treasury ===

  it("tax collection adds to nation treasury each tick", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");
    const nationId = founder.nationId!;

    // Set tax rate
    world.setLaw(founder.id, "taxRate", 50);

    // Add a member with farms
    const { agent: member, claimed } = setupBasicAgent(world, "Farmer", "owner-farmer");
    world.requestJoinNation(member.id, nationId);
    world.approveMember(founder.id, member.id);

    // Build farms for the member
    world.build(member.id, claimed[1], "farm");
    world.build(member.id, claimed[2], "farm");

    // Process a tick for tax collection
    world.processTick();

    const nation = world.getNation(nationId);
    // 2 farms * 2 food production * 50% tax = 2 food in treasury
    expect(nation!.treasury.food).toBeGreaterThan(0);
  });

  it("spendTreasury transfers resources from treasury to leader", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");
    const nationId = founder.nationId!;

    // Manually add resources to treasury
    const nation = world.getNation(nationId)!;
    nation.treasury.gold = 100;

    const goldBefore = founder.resources.gold;
    const result = world.spendTreasury(founder.id, "gold", 30);
    expect(result.success).toBe(true);
    expect(founder.resources.gold).toBe(goldBefore + 30);
    expect(nation.treasury.gold).toBe(70);
  });

  it("spendTreasury fails if not leader", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");
    const nationId = founder.nationId!;

    const { agent: member } = setupBasicAgent(world, "Member", "owner-member");
    world.requestJoinNation(member.id, nationId);
    world.approveMember(founder.id, member.id);

    const nation = world.getNation(nationId)!;
    nation.treasury.gold = 100;

    const result = world.spendTreasury(member.id, "gold", 30);
    expect(result.success).toBe(false);
    expect(result.error).toContain("leader");
  });

  it("corruption alert broadcast when spending >50% of treasury", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const nation = world.getNation(founder.nationId!)!;
    nation.treasury.gold = 100;

    world.spendTreasury(founder.id, "gold", 60); // 60% of 100

    const state = world.getWorldState();
    const corruptionMessages = state.messages.filter(m =>
      m.content.includes("CORRUPTION ALERT")
    );
    expect(corruptionMessages.length).toBeGreaterThan(0);
  });

  // === World State ===

  it("getWorldState returns nations array", () => {
    const { agent: founder } = setupNationAgent(world);
    world.foundNation(founder.id, "TestNation", "Test");

    const state = world.getWorldState();
    expect(state.nations.length).toBe(1);
    expect(state.nations[0].name).toBe("TestNation");
  });
});
