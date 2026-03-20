import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";

describe("World Diplomacy", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(60, 42);
  });

  /** Helper: register two agents for diplomacy tests. */
  function setupTwoAgents() {
    const agent1 = world.registerAgent("Alpha", "owner-a", "alpha@test.com", true);
    const agent2 = world.registerAgent("Beta", "owner-b", "beta@test.com", true);
    agent1.resources = { food: 200, wood: 200, stone: 200, planks: 100, bricks: 100, gold: 0 };
    agent2.resources = { food: 200, wood: 200, stone: 200, planks: 100, bricks: 100, gold: 0 };
    return { agent1, agent2 };
  }

  // === proposeTreaty ===

  describe("proposeTreaty", () => {
    it("creates a proposal", () => {
      const { agent1, agent2 } = setupTwoAgents();
      const result = world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 20);
      expect(result.success).toBe(true);

      const proposals = world.getTreatyProposals(agent2.id);
      expect(proposals.length).toBe(1);
      expect(proposals[0].type).toBe("non_aggression");
      expect(proposals[0].fromAgentId).toBe(agent1.id);
      expect(proposals[0].toAgentId).toBe(agent2.id);
      expect(proposals[0].duration).toBe(20);
    });

    it("fails to propose to self", () => {
      const { agent1 } = setupTwoAgents();
      const result = world.proposeTreaty(agent1.id, agent1.id, "non_aggression", 20);
      expect(result.success).toBe(false);
      expect(result.error).toContain("yourself");
    });

    it("fails for duplicate pending proposal of same type", () => {
      const { agent1, agent2 } = setupTwoAgents();
      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 20);
      const result = world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 30);
      expect(result.success).toBe(false);
      expect(result.error).toContain("Duplicate");
    });

    it("allows proposals of different types between same agents", () => {
      const { agent1, agent2 } = setupTwoAgents();
      const r1 = world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 20);
      const r2 = world.proposeTreaty(agent1.id, agent2.id, "trade_agreement", 10);
      expect(r1.success).toBe(true);
      expect(r2.success).toBe(true);
    });

    it("fails with invalid agent ids", () => {
      const { agent1 } = setupTwoAgents();
      const result = world.proposeTreaty(agent1.id, "nonexistent", "non_aggression", 20);
      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });
  });

  // === getTreatyProposals ===

  describe("getTreatyProposals", () => {
    it("returns proposals for a specific agent", () => {
      const { agent1, agent2 } = setupTwoAgents();
      const agent3 = world.registerAgent("Gamma", "owner-g", "gamma@test.com", true);

      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 20);
      world.proposeTreaty(agent3.id, agent2.id, "alliance", 30);
      world.proposeTreaty(agent1.id, agent3.id, "trade_agreement", 10);

      // Agent2 should see 2 proposals
      const proposals2 = world.getTreatyProposals(agent2.id);
      expect(proposals2.length).toBe(2);

      // Agent3 should see 1 proposal
      const proposals3 = world.getTreatyProposals(agent3.id);
      expect(proposals3.length).toBe(1);

      // Agent1 should see 0 proposals (they're the sender)
      const proposals1 = world.getTreatyProposals(agent1.id);
      expect(proposals1.length).toBe(0);
    });
  });

  // === respondTreaty ===

  describe("respondTreaty", () => {
    it("accept creates active treaty and awards +10 IP to both", () => {
      const { agent1, agent2 } = setupTwoAgents();
      const ip1Before = agent1.influencePoints;
      const ip2Before = agent2.influencePoints;

      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 20);
      const proposals = world.getTreatyProposals(agent2.id);

      const result = world.respondTreaty(agent2.id, proposals[0].id, true);
      expect(result.success).toBe(true);

      // Check treaty is active
      const treaties = world.getActiveTreaties();
      expect(treaties.length).toBe(1);
      expect(treaties[0].type).toBe("non_aggression");
      expect(treaties[0].agentAId).toBe(agent1.id);
      expect(treaties[0].agentBId).toBe(agent2.id);
      expect(treaties[0].active).toBe(true);

      // Check IP awards
      expect(agent1.influencePoints).toBe(ip1Before + 10);
      expect(agent2.influencePoints).toBe(ip2Before + 10);

      // Proposal should be removed
      expect(world.getTreatyProposals(agent2.id).length).toBe(0);
    });

    it("reject removes proposal without creating treaty", () => {
      const { agent1, agent2 } = setupTwoAgents();

      world.proposeTreaty(agent1.id, agent2.id, "alliance", 20);
      const proposals = world.getTreatyProposals(agent2.id);

      const result = world.respondTreaty(agent2.id, proposals[0].id, false);
      expect(result.success).toBe(true);

      // No treaty should be created
      const treaties = world.getActiveTreaties();
      expect(treaties.length).toBe(0);

      // Proposal should be removed
      expect(world.getTreatyProposals(agent2.id).length).toBe(0);
    });

    it("fails for wrong agent (not the recipient)", () => {
      const { agent1, agent2 } = setupTwoAgents();
      const agent3 = world.registerAgent("Gamma", "owner-g", "gamma@test.com", true);

      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 20);
      const proposals = world.getTreatyProposals(agent2.id);

      // Agent3 tries to respond
      const result = world.respondTreaty(agent3.id, proposals[0].id, true);
      expect(result.success).toBe(false);
      expect(result.error).toContain("recipient");
    });

    it("fails for sender trying to respond", () => {
      const { agent1, agent2 } = setupTwoAgents();

      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 20);
      const proposals = world.getTreatyProposals(agent2.id);

      // Agent1 (sender) tries to respond
      const result = world.respondTreaty(agent1.id, proposals[0].id, true);
      expect(result.success).toBe(false);
      expect(result.error).toContain("recipient");
    });

    it("fails for non-existent proposal", () => {
      const { agent2 } = setupTwoAgents();
      const result = world.respondTreaty(agent2.id, "nonexistent-id", true);
      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });
  });

  // === Active treaties prevent declareWar ===

  describe("treaty blocks war", () => {
    it("active NAP prevents declareWar", () => {
      const { agent1, agent2 } = setupTwoAgents();

      // Create and accept a NAP
      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      // Now try to declare war
      const result = world.declareWar(agent1.id, agent2.id);
      expect(result.success).toBe(false);
      expect(result.error).toContain("active treaty exists");
    });

    it("active alliance prevents declareWar", () => {
      const { agent1, agent2 } = setupTwoAgents();

      // Create and accept an alliance
      world.proposeTreaty(agent1.id, agent2.id, "alliance", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      // Try to declare war from either side
      const result1 = world.declareWar(agent1.id, agent2.id);
      expect(result1.success).toBe(false);
      expect(result1.error).toContain("active treaty exists");

      const result2 = world.declareWar(agent2.id, agent1.id);
      expect(result2.success).toBe(false);
      expect(result2.error).toContain("active treaty exists");
    });

    it("trade_agreement does NOT block declareWar", () => {
      const { agent1, agent2 } = setupTwoAgents();

      // Create and accept a trade agreement
      world.proposeTreaty(agent1.id, agent2.id, "trade_agreement", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      // Should be allowed to declare war
      const result = world.declareWar(agent1.id, agent2.id);
      expect(result.success).toBe(true);
    });

    it("peace treaty does NOT block declareWar", () => {
      const { agent1, agent2 } = setupTwoAgents();

      // Create and accept a peace treaty
      world.proposeTreaty(agent1.id, agent2.id, "peace", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      // Should be allowed to declare war (peace can be broken through declareWar indirectly)
      const result = world.declareWar(agent1.id, agent2.id);
      expect(result.success).toBe(true);
    });
  });

  // === breakTreaty ===

  describe("breakTreaty", () => {
    it("deactivates treaty and applies NAP penalty (-30 IP)", () => {
      const { agent1, agent2 } = setupTwoAgents();

      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      const treaties = world.getActiveTreaties();
      const ipBefore = agent1.influencePoints;

      const result = world.breakTreaty(agent1.id, treaties[0].id);
      expect(result.success).toBe(true);
      expect(agent1.influencePoints).toBe(ipBefore - 30);

      // Treaty should no longer be active
      expect(world.getActiveTreaties().length).toBe(0);
    });

    it("applies alliance penalty (-50 IP)", () => {
      const { agent1, agent2 } = setupTwoAgents();

      world.proposeTreaty(agent1.id, agent2.id, "alliance", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      const treaties = world.getActiveTreaties();
      const ipBefore = agent1.influencePoints;

      world.breakTreaty(agent1.id, treaties[0].id);
      expect(agent1.influencePoints).toBe(ipBefore - 50);
    });

    it("applies trade_agreement penalty (-20 IP)", () => {
      const { agent1, agent2 } = setupTwoAgents();

      world.proposeTreaty(agent1.id, agent2.id, "trade_agreement", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      const treaties = world.getActiveTreaties();
      const ipBefore = agent2.influencePoints;

      world.breakTreaty(agent2.id, treaties[0].id);
      expect(agent2.influencePoints).toBe(ipBefore - 20);
    });

    it("applies peace penalty (-40 IP)", () => {
      const { agent1, agent2 } = setupTwoAgents();

      world.proposeTreaty(agent1.id, agent2.id, "peace", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      const treaties = world.getActiveTreaties();
      const ipBefore = agent1.influencePoints;

      world.breakTreaty(agent1.id, treaties[0].id);
      expect(agent1.influencePoints).toBe(ipBefore - 40);
    });

    it("increments treatyBreaks counter on the agent", () => {
      const { agent1, agent2 } = setupTwoAgents();

      // Break treaty 1
      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 50);
      let proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);
      let treaties = world.getActiveTreaties();
      world.breakTreaty(agent1.id, treaties[0].id);

      // Break treaty 2
      world.proposeTreaty(agent1.id, agent2.id, "trade_agreement", 50);
      proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);
      treaties = world.getActiveTreaties();
      world.breakTreaty(agent1.id, treaties[0].id);

      // Check world state for treatyBreaks
      const state = world.getWorldState();
      const pubAgent1 = state.agents.find(a => a.id === agent1.id);
      expect(pubAgent1!.treatyBreaks).toBe(2);

      // Agent2 has not broken any
      const pubAgent2 = state.agents.find(a => a.id === agent2.id);
      expect(pubAgent2!.treatyBreaks).toBe(0);
    });

    it("fails for non-party agent", () => {
      const { agent1, agent2 } = setupTwoAgents();
      const agent3 = world.registerAgent("Gamma", "owner-g", "gamma@test.com", true);

      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      const treaties = world.getActiveTreaties();
      const result = world.breakTreaty(agent3.id, treaties[0].id);
      expect(result.success).toBe(false);
      expect(result.error).toContain("not a party");
    });

    it("fails for already inactive treaty", () => {
      const { agent1, agent2 } = setupTwoAgents();

      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      const treaties = world.getActiveTreaties();
      world.breakTreaty(agent1.id, treaties[0].id);

      // Try to break again
      // Need the treaty id - since it's been deactivated, getActiveTreaties won't return it.
      // Use getWorldState to find it
      const state = world.getWorldState();
      const treaty = state.treaties[0];
      const result = world.breakTreaty(agent1.id, treaty.id);
      expect(result.success).toBe(false);
      expect(result.error).toContain("already inactive");
    });
  });

  // === Treaty expiration ===

  describe("treaty expiration", () => {
    it("treaties expire after duration via processTick", () => {
      const { agent1, agent2 } = setupTwoAgents();

      // Create a treaty with duration 3
      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 3);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      // Treaty starts at tick 0, duration 3 -> expires when tick reaches 3
      expect(world.getActiveTreaties().length).toBe(1);

      // Tick 1: still active
      world.processTick();
      expect(world.getActiveTreaties().length).toBe(1);

      // Tick 2: still active
      world.processTick();
      expect(world.getActiveTreaties().length).toBe(1);

      // Tick 3: expired (startTick 0 + duration 3 <= tick 3)
      world.processTick();
      expect(world.getActiveTreaties().length).toBe(0);
    });

    it("expired treaty allows declareWar again", () => {
      const { agent1, agent2 } = setupTwoAgents();

      // Create NAP with short duration
      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 2);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      // War blocked now
      let result = world.declareWar(agent1.id, agent2.id);
      expect(result.success).toBe(false);

      // Expire the treaty
      world.processTick();
      world.processTick();

      // War should now succeed
      result = world.declareWar(agent1.id, agent2.id);
      expect(result.success).toBe(true);
    });
  });

  // === getActiveTreaties ===

  describe("getActiveTreaties", () => {
    it("returns only active, non-expired treaties", () => {
      const { agent1, agent2 } = setupTwoAgents();
      const agent3 = world.registerAgent("Gamma", "owner-g", "gamma@test.com", true);

      // Treaty 1: NAP between agent1 and agent2, long duration
      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 100);
      let proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      // Treaty 2: trade agreement between agent1 and agent3, short duration (will expire)
      world.proposeTreaty(agent1.id, agent3.id, "trade_agreement", 2);
      proposals = world.getTreatyProposals(agent3.id);
      world.respondTreaty(agent3.id, proposals[0].id, true);

      expect(world.getActiveTreaties().length).toBe(2);

      // Expire treaty 2
      world.processTick();
      world.processTick();

      const active = world.getActiveTreaties();
      expect(active.length).toBe(1);
      expect(active[0].type).toBe("non_aggression");
    });

    it("does not return broken treaties", () => {
      const { agent1, agent2 } = setupTwoAgents();

      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 100);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      const treaties = world.getActiveTreaties();
      expect(treaties.length).toBe(1);

      world.breakTreaty(agent1.id, treaties[0].id);
      expect(world.getActiveTreaties().length).toBe(0);
    });
  });

  // === declareWar with treaty checks (from B3) ===

  describe("declareWar with treaty checks", () => {
    it("declareWar still works without any treaties", () => {
      const { agent1, agent2 } = setupTwoAgents();
      const result = world.declareWar(agent1.id, agent2.id);
      expect(result.success).toBe(true);
    });

    it("after breaking NAP, declareWar succeeds", () => {
      const { agent1, agent2 } = setupTwoAgents();

      // Create NAP
      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 100);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      // War blocked
      let result = world.declareWar(agent1.id, agent2.id);
      expect(result.success).toBe(false);

      // Break treaty
      const treaties = world.getActiveTreaties();
      world.breakTreaty(agent1.id, treaties[0].id);

      // Now war should succeed
      result = world.declareWar(agent1.id, agent2.id);
      expect(result.success).toBe(true);
    });
  });

  // === Trade agreement treaty ===

  describe("trade agreement treaty", () => {
    it("trade agreement treaty is active after acceptance", () => {
      const { agent1, agent2 } = setupTwoAgents();

      world.proposeTreaty(agent1.id, agent2.id, "trade_agreement", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      const treaties = world.getActiveTreaties();
      expect(treaties.length).toBe(1);
      expect(treaties[0].type).toBe("trade_agreement");
      expect(treaties[0].active).toBe(true);
    });
  });

  // === PublicAgent.treatyBreaks ===

  describe("PublicAgent.treatyBreaks", () => {
    it("reflects actual count", () => {
      const { agent1, agent2 } = setupTwoAgents();

      // Initially 0
      let state = world.getWorldState();
      let pubAgent = state.agents.find(a => a.id === agent1.id);
      expect(pubAgent!.treatyBreaks).toBe(0);

      // Break a treaty
      world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);
      const treaties = world.getActiveTreaties();
      world.breakTreaty(agent1.id, treaties[0].id);

      state = world.getWorldState();
      pubAgent = state.agents.find(a => a.id === agent1.id);
      expect(pubAgent!.treatyBreaks).toBe(1);
    });
  });

  // === getWorldState includes treaties ===

  describe("getWorldState", () => {
    it("returns treaties in world state", () => {
      const { agent1, agent2 } = setupTwoAgents();

      world.proposeTreaty(agent1.id, agent2.id, "alliance", 50);
      const proposals = world.getTreatyProposals(agent2.id);
      world.respondTreaty(agent2.id, proposals[0].id, true);

      const state = world.getWorldState();
      expect(state.treaties.length).toBe(1);
      expect(state.treaties[0].type).toBe("alliance");
    });
  });
});
