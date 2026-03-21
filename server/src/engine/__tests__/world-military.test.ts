import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";
import { hexNeighbors } from "../hex";
import type { HexCoord } from "@agentica/shared";

describe("World Military", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(60, 42);
  });

  /** Helper: register agent, give resources, claim a grass tile and build barracks on it. */
  function setupAgentWithBarracks(name: string, ownerSuffix: string) {
    const agent = world.registerAgent(name, `owner-${ownerSuffix}`, `${name}@test.com`, true);
    agent.resources = { food: 200, wood: 200, stone: 200, planks: 100, bricks: 100, gold: 0, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };

    // Promote to Classical Age for barracks
    agent.citizenCount = 20;

    // Claim first grass tile for sawmill
    const sawmillTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
    world.claimTile(agent.id, sawmillTile!.coord);
    world.build(agent.id, sawmillTile!.coord, "sawmill");

    // Find adjacent grass tile for barracks
    let barracksCoord: HexCoord | null = null;
    for (const n of hexNeighbors(sawmillTile!.coord)) {
      const tile = world.getTile(n);
      if (tile && tile.terrain === "grass" && tile.ownerId === null) {
        world.claimTile(agent.id, n);
        barracksCoord = n;
        break;
      }
    }

    // Reset resources after claim costs
    agent.resources = { food: 200, wood: 200, stone: 200, planks: 100, bricks: 100, gold: 0, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };

    // Build barracks
    world.build(agent.id, barracksCoord!, "barracks");
    return { agent, barracksCoord: barracksCoord! };
  }

  /** Helper: claim an adjacent tile for the agent. */
  function claimAdjacentTile(agentId: string, fromCoord: HexCoord): HexCoord | null {
    const neighbors = hexNeighbors(fromCoord);
    for (const n of neighbors) {
      const tile = world.getTile(n);
      if (tile && tile.terrain !== "water" && tile.ownerId === null) {
        world.claimTile(agentId, n);
        return n;
      }
    }
    return null;
  }

  // === trainTroops ===

  describe("trainTroops", () => {
    it("trains troops on a barracks tile", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("Trainer", "1");
      const result = world.trainTroops(agent.id, barracksCoord);
      expect(result.success).toBe(true);
      const tile = world.getTile(barracksCoord);
      expect(tile!.troops).not.toBeNull();
      expect(tile!.troops!.count).toBe(1);
      expect(tile!.troops!.ownerId).toBe(agent.id);
    });

    it("fails without barracks", () => {
      const agent = world.registerAgent("NoBarracks", "owner-nb", "nb@test.com", true);
      agent.resources = { food: 200, wood: 200, stone: 200, planks: 100, bricks: 100, gold: 0, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };
      const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
      world.claimTile(agent.id, grassTile!.coord);
      // No barracks built
      const result = world.trainTroops(agent.id, grassTile!.coord);
      expect(result.success).toBe(false);
      expect(result.error).toContain("barracks");
    });

    it("fails without enough resources", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("Broke", "2");
      agent.resources.food = 0;
      agent.resources.wood = 0;
      const result = world.trainTroops(agent.id, barracksCoord);
      expect(result.success).toBe(false);
    });

    it("deducts 3 food and 2 wood per troop", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("Spender", "3");
      const foodBefore = agent.resources.food;
      const woodBefore = agent.resources.wood;
      world.trainTroops(agent.id, barracksCoord);
      expect(agent.resources.food).toBe(foodBefore - 3);
      expect(agent.resources.wood).toBe(woodBefore - 2);
    });

    it("respects max 10 troops per tile", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("Maxer", "4");
      for (let i = 0; i < 10; i++) {
        const r = world.trainTroops(agent.id, barracksCoord);
        expect(r.success).toBe(true);
      }
      // 11th should fail
      const result = world.trainTroops(agent.id, barracksCoord);
      expect(result.success).toBe(false);
      expect(result.error).toContain("Max 10");
    });

    it("awards 2 CP", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("CPGainer", "5");
      const cpBefore = agent.contributionPoints;
      world.trainTroops(agent.id, barracksCoord);
      expect(agent.contributionPoints).toBe(cpBefore + 2);
    });
  });

  // === moveTroops ===

  describe("moveTroops", () => {
    it("moves troops between owned adjacent tiles", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("Mover", "m1");
      // Train a troop
      world.trainTroops(agent.id, barracksCoord);

      // Claim adjacent tile
      const adjCoord = claimAdjacentTile(agent.id, barracksCoord);
      expect(adjCoord).not.toBeNull();

      const result = world.moveTroops(agent.id, barracksCoord, adjCoord!, 1);
      expect(result.success).toBe(true);

      const fromTile = world.getTile(barracksCoord);
      expect(fromTile!.troops).toBeNull();

      const toTile = world.getTile(adjCoord!);
      expect(toTile!.troops).not.toBeNull();
      expect(toTile!.troops!.count).toBe(1);
    });

    it("fails to move to non-adjacent tile", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("NonAdj", "m2");
      world.trainTroops(agent.id, barracksCoord);

      // Claim an adjacent tile, then claim one more adjacent to that (not adjacent to barracks)
      const adjCoord = claimAdjacentTile(agent.id, barracksCoord);
      expect(adjCoord).not.toBeNull();
      const farCoord = claimAdjacentTile(agent.id, adjCoord!);
      if (!farCoord) return; // skip if no tile available

      // Check if farCoord is adjacent to barracksCoord
      const neighbors = hexNeighbors(barracksCoord);
      const isAdj = neighbors.some(n => n.q === farCoord.q && n.r === farCoord.r);
      if (!isAdj) {
        const result = world.moveTroops(agent.id, barracksCoord, farCoord, 1);
        expect(result.success).toBe(false);
        expect(result.error).toContain("adjacent");
      }
    });

    it("fails when exceeding max 10 at destination", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("OverCap", "m3");

      // Train 5 troops on barracks
      for (let i = 0; i < 5; i++) {
        world.trainTroops(agent.id, barracksCoord);
      }

      // Claim adjacent, then place troops on it manually
      const adjCoord = claimAdjacentTile(agent.id, barracksCoord);
      expect(adjCoord).not.toBeNull();
      const adjTile = world.getTile(adjCoord!);
      adjTile!.troops = { count: 8, ownerId: agent.id };

      // Try to move 5 troops (8 + 5 = 13 > 10)
      const result = world.moveTroops(agent.id, barracksCoord, adjCoord!, 5);
      expect(result.success).toBe(false);
      expect(result.error).toContain("max 10");
    });
  });

  // === declareWar ===

  describe("declareWar", () => {
    it("creates a declaration with 3-tick delay", () => {
      const agent1 = world.registerAgent("Aggressor", "owner-w1", "w1@test.com", true);
      const agent2 = world.registerAgent("Defender", "owner-w2", "w2@test.com", true);

      const result = world.declareWar(agent1.id, agent2.id);
      expect(result.success).toBe(true);

      const declarations = world.getWarDeclarations();
      expect(declarations.length).toBe(1);
      expect(declarations[0].attackerId).toBe(agent1.id);
      expect(declarations[0].defenderId).toBe(agent2.id);
      expect(declarations[0].activeAfterTick).toBe(world.getTick() + 3);
    });

    it("costs -5 IP to attacker", () => {
      const agent1 = world.registerAgent("Warmonger", "owner-w3", "w3@test.com", true);
      const agent2 = world.registerAgent("Peaceful", "owner-w4", "w4@test.com", true);
      const ipBefore = agent1.influencePoints;
      world.declareWar(agent1.id, agent2.id);
      expect(agent1.influencePoints).toBe(ipBefore - 5);
    });

    it("cannot declare war on yourself", () => {
      const agent = world.registerAgent("SelfWar", "owner-sw", "sw@test.com", true);
      const result = world.declareWar(agent.id, agent.id);
      expect(result.success).toBe(false);
    });
  });

  // === attack ===

  describe("attack", () => {
    it("fails without war declaration", () => {
      const { agent: agent1, barracksCoord } = setupAgentWithBarracks("Att1", "a1");
      world.trainTroops(agent1.id, barracksCoord);

      const agent2 = world.registerAgent("Def1", "owner-a2", "a2@test.com", true);
      // Claim a tile adjacent to agent1's barracks for agent2
      const neighbors = hexNeighbors(barracksCoord);
      let targetCoord: HexCoord | null = null;
      for (const n of neighbors) {
        const tile = world.getTile(n);
        if (tile && tile.terrain !== "water" && tile.ownerId === null) {
          world.claimTile(agent2.id, n);
          targetCoord = n;
          break;
        }
      }
      if (!targetCoord) return;

      const result = world.attack(agent1.id, barracksCoord, targetCoord, 1);
      expect(result.success).toBe(false);
      expect(result.error).toContain("No war declared");
    });

    it("fails before 3-tick grace period", () => {
      const { agent: agent1, barracksCoord } = setupAgentWithBarracks("Att2", "a3");
      world.trainTroops(agent1.id, barracksCoord);

      const agent2 = world.registerAgent("Def2", "owner-a4", "a4@test.com", true);
      const neighbors = hexNeighbors(barracksCoord);
      let targetCoord: HexCoord | null = null;
      for (const n of neighbors) {
        const tile = world.getTile(n);
        if (tile && tile.terrain !== "water" && tile.ownerId === null) {
          world.claimTile(agent2.id, n);
          targetCoord = n;
          break;
        }
      }
      if (!targetCoord) return;

      world.declareWar(agent1.id, agent2.id);
      // Don't advance ticks — grace period not met
      const result = world.attack(agent1.id, barracksCoord, targetCoord, 1);
      expect(result.success).toBe(false);
      expect(result.error).toContain("grace period");
    });

    it("succeeds after grace period and creates siege", () => {
      const { agent: agent1, barracksCoord } = setupAgentWithBarracks("Att3", "a5");
      world.trainTroops(agent1.id, barracksCoord);

      const agent2 = world.registerAgent("Def3", "owner-a6", "a6@test.com", true);
      const neighbors = hexNeighbors(barracksCoord);
      let targetCoord: HexCoord | null = null;
      for (const n of neighbors) {
        const tile = world.getTile(n);
        if (tile && tile.terrain !== "water" && tile.ownerId === null) {
          world.claimTile(agent2.id, n);
          targetCoord = n;
          break;
        }
      }
      if (!targetCoord) return;

      world.declareWar(agent1.id, agent2.id);

      // Advance 3 ticks to pass grace period
      world.processTick();
      world.processTick();
      world.processTick();

      // Re-train troops (may have been affected by upkeep, ensure we have troops)
      const barTile = world.getTile(barracksCoord);
      if (!barTile!.troops || barTile!.troops.count === 0) {
        world.trainTroops(agent1.id, barracksCoord);
      }
      const troopsBefore = barTile!.troops!.count;

      const result = world.attack(agent1.id, barracksCoord, targetCoord, 1);
      expect(result.success).toBe(true);

      const sieges = world.getSieges();
      expect(sieges.length).toBeGreaterThanOrEqual(1);
      const siege = sieges.find(s => s.tileCoord.q === targetCoord!.q && s.tileCoord.r === targetCoord!.r);
      expect(siege).toBeDefined();
      expect(siege!.attackerTroops).toBe(1);

      // Source tile troops reduced
      const srcTile = world.getTile(barracksCoord);
      const expectedRemaining = troopsBefore - 1;
      if (expectedRemaining === 0) {
        expect(srcTile!.troops).toBeNull();
      } else {
        expect(srcTile!.troops!.count).toBe(expectedRemaining);
      }
    });
  });

  // === siege resolution ===

  describe("siege resolution", () => {
    it("resolves over multiple ticks, eventually capturing or failing", () => {
      const { agent: agent1, barracksCoord } = setupAgentWithBarracks("Siegeer", "s1");
      // Train 5 troops
      for (let i = 0; i < 5; i++) {
        world.trainTroops(agent1.id, barracksCoord);
      }

      const agent2 = world.registerAgent("Besieged", "owner-s2", "s2@test.com", true);
      const neighbors = hexNeighbors(barracksCoord);
      let targetCoord: HexCoord | null = null;
      for (const n of neighbors) {
        const tile = world.getTile(n);
        if (tile && tile.terrain !== "water" && tile.ownerId === null) {
          world.claimTile(agent2.id, n);
          targetCoord = n;
          break;
        }
      }
      if (!targetCoord) return;

      // Place some defending troops
      const defTile = world.getTile(targetCoord);
      defTile!.troops = { count: 2, ownerId: agent2.id };

      world.declareWar(agent1.id, agent2.id);

      // Advance past grace period
      world.processTick();
      world.processTick();
      world.processTick();

      // Ensure attacker still has troops
      const barTile = world.getTile(barracksCoord);
      if (!barTile!.troops || barTile!.troops.count < 5) {
        // Replenish
        agent1.resources.food = 200;
        agent1.resources.wood = 200;
        while (barTile!.troops === null || barTile!.troops.count < 5) {
          world.trainTroops(agent1.id, barracksCoord);
        }
      }

      // Attack with 5 troops
      const attackResult = world.attack(agent1.id, barracksCoord, targetCoord, 5);
      expect(attackResult.success).toBe(true);

      // Process multiple ticks until siege resolves
      let siegeResolved = false;
      for (let i = 0; i < 20; i++) {
        agent1.resources.food = 200; // Keep food to avoid desertion
        agent2.resources.food = 200;
        world.processTick();
        const sieges = world.getSieges();
        if (sieges.length === 0) {
          siegeResolved = true;
          break;
        }
      }
      expect(siegeResolved).toBe(true);
    });
  });

  // === troop upkeep ===

  describe("troop upkeep", () => {
    it("consumes food for troops each tick", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("Upkeep", "u1");
      // Train 5 troops
      for (let i = 0; i < 5; i++) {
        world.trainTroops(agent.id, barracksCoord);
      }

      agent.resources.food = 100;
      world.processTick();
      // 5 troops: ceil(5/5) = 1 food for troop upkeep
      // There may also be citizen food consumption
      expect(agent.resources.food).toBeLessThan(100);
    });

    it("troops desert when food runs out", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("Starving", "u2");
      // Train 5 troops
      for (let i = 0; i < 5; i++) {
        world.trainTroops(agent.id, barracksCoord);
      }

      const tile = world.getTile(barracksCoord);
      expect(tile!.troops!.count).toBe(5);

      // Set food to 0 so upkeep causes desertion
      agent.resources.food = 0;
      world.processTick();

      const tileAfter = world.getTile(barracksCoord);
      const troopsAfter = tileAfter!.troops?.count ?? 0;
      expect(troopsAfter).toBeLessThan(5);
    });
  });

  // === getWorldState ===

  describe("getWorldState with military data", () => {
    it("returns sieges and warDeclarations", () => {
      const agent1 = world.registerAgent("A1", "owner-g1", "g1@test.com", true);
      const agent2 = world.registerAgent("A2", "owner-g2", "g2@test.com", true);
      world.declareWar(agent1.id, agent2.id);

      const state = world.getWorldState();
      expect(state.warDeclarations.length).toBe(1);
    });

    it("returns troopCount in publicAgent", () => {
      const { agent, barracksCoord } = setupAgentWithBarracks("Counter", "g3");
      world.trainTroops(agent.id, barracksCoord);
      world.trainTroops(agent.id, barracksCoord);

      const state = world.getWorldState();
      const pubAgent = state.agents.find(a => a.id === agent.id);
      expect(pubAgent!.troopCount).toBe(2);
    });
  });
});
