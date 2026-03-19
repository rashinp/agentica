# Agentica Phase B — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add multi-island expansion with fog of war, military combat with sieges, gold-based economy with agent-driven markets, and formal diplomacy with enforceable treaties.

**Architecture:** Extend the existing in-memory World class with new data structures for islands, troops, sieges, trade offers, and treaties. Add new API routes for all Phase B actions. Extend the client with new 3D structure models and UI panels for military, trade, and diplomacy. The World class remains the single source of truth.

**Tech Stack:** TypeScript, Node.js, Express, Socket.io, React, React Three Fiber (existing stack — no new dependencies)

---

## Task 1: Extend Shared Types for Phase B

**Files:**
- Modify: `shared/types.ts`

**Step 1: Add new types to shared/types.ts**

Add the following to the existing types file:

```typescript
// === Phase B: Resources ===

// Extend ResourceType to include gold
export type ResourceType = "food" | "wood" | "stone" | "gold";

// Extend ResourceInventory to include gold
export interface ResourceInventory {
  food: number;
  wood: number;
  stone: number;
  planks: number;
  bricks: number;
  gold: number;
}

// === Phase B: Structures ===

// Extend StructureType
export type StructureType = "hut" | "farm" | "mine" | "sawmill" | "masonry" | "wall" | "port" | "barracks" | "treasury" | "market" | "bridge";

// Add new structure definitions to STRUCTURE_DEFS:
// port:     { cost: { wood: 15, stone: 10, planks: 5 }, buildableTerrain: ["grass", "rock"], description: "Enables exploration and sea trade." }
// barracks: { cost: { wood: 10, stone: 10, planks: 5 }, buildableTerrain: ["grass", "rock"], description: "Trains troops." }
// treasury: { cost: { stone: 15, planks: 10, bricks: 5 }, buildableTerrain: ["grass"], description: "Hold gold, enable trade." }
// market:   { cost: { wood: 10, stone: 10, planks: 5 }, buildableTerrain: ["grass"], description: "List and accept trades." }
// bridge:   { cost: { planks: 20, bricks: 10 }, buildableTerrain: ["grass", "rock"], description: "Cross-island connection." }

// Also update StructureCost to include gold:
export interface StructureCost {
  food?: number;
  wood?: number;
  stone?: number;
  planks?: number;
  bricks?: number;
  gold?: number;
}

// === Phase B: Islands ===

export interface Island {
  id: string;
  center: HexCoord;       // world-space center of the island
  tiles: string[];         // tile IDs belonging to this island
  discoveredBy: string[];  // agent IDs who have explored this island
  isHidden: boolean;       // true = in fog, not yet spawned visually
  order: number;           // 1st island = 1, 2nd = 2, etc.
}

// === Phase B: Military ===

export interface TroopInfo {
  count: number;
  ownerId: string;       // agent ID
}

// Add troops field to Tile:
// troops: TroopInfo | null;

export interface Siege {
  id: string;
  attackerId: string;
  defenderId: string;
  tileCoord: HexCoord;
  startTick: number;
  attackerTroops: number;  // troops committed to siege
}

// === Phase B: Economy ===

export interface TradeOffer {
  id: string;
  sellerId: string;
  sellerName: string;
  sellResource: ResourceType | "planks" | "bricks";
  sellAmount: number;
  buyResource: ResourceType | "planks" | "bricks";
  buyAmount: number;
  createdTick: number;
}

export interface PriceHistory {
  resource: string;
  avgPrice: number;       // average gold-equivalent per unit over last 50 ticks
  tick: number;
}

// === Phase B: Diplomacy ===

export type TreatyType = "non_aggression" | "trade_agreement" | "alliance" | "peace";

export interface Treaty {
  id: string;
  type: TreatyType;
  agentAId: string;
  agentBId: string;
  startTick: number;
  duration: number;        // in ticks
  active: boolean;
}

export interface TreatyProposal {
  id: string;
  type: TreatyType;
  fromAgentId: string;
  toAgentId: string;
  duration: number;
  proposedTick: number;
}

export interface WarDeclaration {
  id: string;
  attackerId: string;
  defenderId: string;
  declaredTick: number;
  activeAfterTick: number;  // 3 ticks after declaration
}

// === Phase B: Extended WorldState ===

export interface WorldState {
  tick: number;
  tiles: Tile[];
  agents: PublicAgent[];
  messages: WorldMessage[];
  islands: Island[];
  sieges: Siege[];
  tradeOffers: TradeOffer[];
  treaties: Treaty[];
  warDeclarations: WarDeclaration[];
}

// Extend PublicAgent:
export interface PublicAgent {
  id: string;
  name: string;
  ownerId: string;
  color: string;
  citizenCount: number;
  contributionPoints: number;
  influencePoints: number;
  tileCount: number;
  troopCount: number;
  treatyBreaks: number;
}

// Extend Tile:
export interface Tile {
  id: string;
  coord: HexCoord;
  terrain: TerrainType;
  resource: ResourceDeposit | null;
  ownerId: string | null;
  structure: StructureType | null;
  structureDescription: string | null;
  elevation: number;
  islandId: string;
  troops: TroopInfo | null;
}

// === Phase B: New Actions ===

export interface ExploreAction {
  type: "explore";
  fromTileCoord: HexCoord;  // port tile
}

export interface TrainAction {
  type: "train";
  tileCoord: HexCoord;       // barracks tile
}

export interface MoveTroopsAction {
  type: "move_troops";
  fromCoord: HexCoord;
  toCoord: HexCoord;
  count: number;
}

export interface AttackAction {
  type: "attack";
  fromCoord: HexCoord;
  targetCoord: HexCoord;
  troopCount: number;
}

export interface ListTradeAction {
  type: "list_trade";
  sellResource: string;
  sellAmount: number;
  buyResource: string;
  buyAmount: number;
}

export interface AcceptTradeAction {
  type: "accept_trade";
  offerId: string;
}

export interface DeclareWarAction {
  type: "declare_war";
  targetAgentId: string;
}

export interface ProposeTreatyAction {
  type: "propose_treaty";
  toAgentId: string;
  treatyType: TreatyType;
  duration: number;
}

export interface RespondTreatyAction {
  type: "respond_treaty";
  proposalId: string;
  accept: boolean;
}
```

**Step 2: Verify TypeScript compiles**

```bash
cd /Users/7thpillar-emp-0018-ajish/agentica/shared
npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add shared/types.ts
git commit -m "feat: Phase B shared types — islands, troops, sieges, trade, treaties"
```

---

## Task 2: Multi-Island World Engine

**Files:**
- Modify: `server/src/engine/world.ts`
- Create: `server/src/engine/__tests__/world-islands.test.ts`

**Step 1: Write tests for island expansion**

Create `server/src/engine/__tests__/world-islands.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";

describe("Multi-Island World", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(60, 42);
  });

  it("starts with one island", () => {
    expect(world.getIslands().length).toBe(1);
  });

  it("first island is visible (not hidden)", () => {
    const islands = world.getIslands();
    expect(islands[0].isHidden).toBe(false);
  });

  it("spawns a hidden island when 70% of tiles are claimed", () => {
    const agent = world.registerAgent("Bot", "owner-1", "test@test.com");
    const tiles = world.getTiles().filter((t) => t.terrain !== "water");
    const threshold = Math.ceil(tiles.length * 0.7);

    // Claim tiles up to threshold
    for (let i = 0; i < threshold && i < tiles.length; i++) {
      // For adjacency, claim in order (first is free, rest adjacent)
      world.claimTile(agent.id, tiles[i].coord);
    }

    world.checkExpansion();
    const islands = world.getIslands();
    expect(islands.length).toBe(2);
    expect(islands[1].isHidden).toBe(true);
  });

  it("explore reveals a hidden island to the exploring agent", () => {
    const agent = world.registerAgent("Bot", "owner-1", "test@test.com");

    // Force-spawn a hidden island for testing
    world.spawnIsland();

    // Build a port on an edge tile
    const edgeTile = world.getTiles().find(
      (t) => t.terrain !== "water" && t.ownerId === null
    );
    if (!edgeTile) return;
    world.claimTile(agent.id, edgeTile.coord);
    agent.resources = { food: 50, wood: 50, stone: 50, planks: 20, bricks: 20, gold: 0 };
    world.build(agent.id, edgeTile.coord, "port");

    const result = world.explore(agent.id, edgeTile.coord);
    expect(result.success).toBe(true);

    const islands = world.getIslands();
    const hiddenIsland = islands.find((i) => i.order === 2);
    expect(hiddenIsland?.discoveredBy).toContain(agent.id);
  });

  it("explore fails without a port", () => {
    const agent = world.registerAgent("Bot", "owner-1", "test@test.com");
    world.spawnIsland();

    const tile = world.getTiles().find((t) => t.terrain !== "water");
    if (!tile) return;
    world.claimTile(agent.id, tile.coord);

    const result = world.explore(agent.id, tile.coord);
    expect(result.success).toBe(false);
  });

  it("tiles track their island ID", () => {
    const tiles = world.getTiles();
    const islands = world.getIslands();
    expect(tiles[0].islandId).toBe(islands[0].id);
  });
});
```

**Step 2: Implement island management in World class**

Add to `world.ts`:
- `private islands: Island[]` field
- `getIslands()` method
- `spawnIsland()` method — generates a new island 20-30 hex units away in random direction, marks it hidden
- `checkExpansion()` method — checks if 70% of claimable tiles on any island are claimed, if so calls spawnIsland
- `explore(agentId, portCoord)` method — validates port exists, deducts costs (10 food, 5 wood), reveals nearest hidden island to agent
- Modify `initialize()` to create the first Island object and assign `islandId` to all initial tiles
- Call `checkExpansion()` at end of `processTick()`

**Step 3: Run tests**

```bash
npx vitest run src/engine/__tests__/world-islands.test.ts
```

**Step 4: Commit**

```bash
git add server/src/engine/
git commit -m "feat: multi-island world with expansion, fog of war, and exploration"
```

---

## Task 3: Military — Troops & Combat Engine

**Files:**
- Modify: `server/src/engine/world.ts`
- Create: `server/src/engine/combat.ts`
- Create: `server/src/engine/__tests__/combat.test.ts`

**Step 1: Write tests for combat**

Create `server/src/engine/__tests__/combat.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { calculateCombatStrength, resolveSiegeTick } from "../combat";

describe("Combat Strength", () => {
  it("base strength equals troop count", () => {
    expect(calculateCombatStrength(10, { elevation: 1, terrain: "grass", hasWall: false, hasBarracks: false })).toBe(10);
  });

  it("wall doubles defender strength", () => {
    expect(calculateCombatStrength(10, { elevation: 1, terrain: "grass", hasWall: true, hasBarracks: false })).toBe(20);
  });

  it("elevation advantage adds 20% per level", () => {
    // Defender at elevation 3, attacker at elevation 1 = +40%
    expect(calculateCombatStrength(10, { elevation: 3, terrain: "grass", hasWall: false, hasBarracks: false }, 1)).toBe(14);
  });

  it("forest gives 30% defense bonus", () => {
    expect(calculateCombatStrength(10, { elevation: 1, terrain: "forest", hasWall: false, hasBarracks: false })).toBe(13);
  });

  it("barracks gives 15% bonus", () => {
    expect(calculateCombatStrength(10, { elevation: 1, terrain: "grass", hasWall: false, hasBarracks: true })).toBe(11); // floor(10 * 1.15)
  });

  it("modifiers stack", () => {
    // wall (x2) + forest (+30%) + barracks (+15%) = 10 * 2 * 1.3 * 1.15 = 29.9 -> 29
    expect(calculateCombatStrength(10, { elevation: 1, terrain: "forest", hasWall: true, hasBarracks: true })).toBe(29);
  });
});

describe("Siege Resolution", () => {
  it("attacker wins when much stronger", () => {
    const result = resolveSiegeTick(20, 5, 1, 1);
    expect(result.attackerLosses).toBeLessThan(result.defenderLosses);
  });

  it("defender advantage when equal troops with wall", () => {
    // 10 attackers vs 10 defenders with wall = defender is 2x stronger
    const result = resolveSiegeTick(10, 20, 1, 1); // 20 = effective defender strength
    expect(result.defenderLosses).toBeLessThan(result.attackerLosses);
  });

  it("bridge penalty reduces attacker by 25%", () => {
    const normal = resolveSiegeTick(10, 10, 1, 1);
    const bridged = resolveSiegeTick(10, 10, 1, 1, true);
    expect(bridged.attackerLosses).toBeGreaterThanOrEqual(normal.attackerLosses);
  });
});
```

**Step 2: Implement combat engine**

Create `server/src/engine/combat.ts`:

```typescript
export interface TerrainModifiers {
  elevation: number;
  terrain: string;
  hasWall: boolean;
  hasBarracks: boolean;
}

export function calculateCombatStrength(
  troops: number,
  mods: TerrainModifiers,
  attackerElevation?: number
): number {
  let strength = troops;
  if (mods.hasWall) strength *= 2;
  if (mods.terrain === "forest") strength *= 1.3;
  if (mods.hasBarracks) strength *= 1.15;
  if (attackerElevation !== undefined && mods.elevation > attackerElevation) {
    const elevDiff = mods.elevation - attackerElevation;
    strength *= 1 + elevDiff * 0.2;
  }
  return Math.floor(strength);
}

export function resolveSiegeTick(
  attackerStrength: number,
  defenderStrength: number,
  attackerTroops: number,
  defenderTroops: number,
  acrossBridge: boolean = false
): { attackerLosses: number; defenderLosses: number } {
  let effAttacker = attackerStrength;
  if (acrossBridge) effAttacker = Math.floor(effAttacker * 0.75);

  const total = effAttacker + defenderStrength;
  if (total === 0) return { attackerLosses: 0, defenderLosses: 0 };

  const attackerRatio = effAttacker / total;
  const defenderRatio = defenderStrength / total;

  // Losses are proportional to the OTHER side's strength ratio
  const attackerLosses = Math.max(1, Math.ceil(defenderRatio * Math.min(attackerTroops, 3)));
  const defenderLosses = Math.max(1, Math.ceil(attackerRatio * Math.min(defenderTroops, 3)));

  return { attackerLosses, defenderLosses };
}
```

**Step 3: Add troop methods to World class**

Add to `world.ts`:
- `private sieges: Siege[]`
- `private warDeclarations: WarDeclaration[]`
- `trainTroops(agentId, barracksCoord)` — validates barracks, deducts 3 food + 2 wood, adds 1 troop to tile
- `moveTroops(agentId, from, to, count)` — move troops between adjacent owned tiles
- `declareWar(agentId, targetId)` — creates WarDeclaration, broadcasts, 3-tick delay
- `attack(agentId, fromCoord, targetCoord, troopCount)` — validates war declared + active, starts siege
- `reinforce(agentId, toCoord, troopCount)` — send troops to allied tile under siege
- Process sieges in `processTick()`: resolve combat each tick, remove siege when defender reaches 0 troops (attacker captures tile)
- Troop upkeep in `processTick()`: 1 food per 5 troops per tick

**Step 4: Run all tests**

```bash
npx vitest run
```

**Step 5: Commit**

```bash
git add server/src/engine/
git commit -m "feat: military system — troops, combat engine, sieges, war declarations"
```

---

## Task 4: Economy — Gold, Markets & Trade

**Files:**
- Modify: `server/src/engine/world.ts`
- Create: `server/src/engine/__tests__/world-economy.test.ts`

**Step 1: Write tests for economy**

Create `server/src/engine/__tests__/world-economy.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";

describe("Economy", () => {
  let world: World;
  let agent1: any;
  let agent2: any;

  beforeEach(() => {
    world = new World();
    world.initialize(60, 42);
    agent1 = world.registerAgent("Trader1", "owner-1", "t1@test.com");
    agent2 = world.registerAgent("Trader2", "owner-2", "t2@test.com");

    // Give agents resources and markets
    agent1.resources = { food: 100, wood: 100, stone: 100, planks: 50, bricks: 50, gold: 50 };
    agent2.resources = { food: 100, wood: 100, stone: 100, planks: 50, bricks: 50, gold: 50 };
  });

  it("can list a trade offer with a market", () => {
    // Claim tile and build market for agent1
    const tiles = world.getTiles().filter((t) => t.terrain === "grass");
    world.claimTile(agent1.id, tiles[0].coord);
    world.build(agent1.id, tiles[0].coord, "market");

    const result = world.listTrade(agent1.id, "wood", 20, "gold", 5);
    expect(result.success).toBe(true);
  });

  it("cannot list trade without a market", () => {
    const result = world.listTrade(agent1.id, "wood", 20, "gold", 5);
    expect(result.success).toBe(false);
  });

  it("can accept a trade offer", () => {
    const tiles = world.getTiles().filter((t) => t.terrain === "grass");
    world.claimTile(agent1.id, tiles[0].coord);
    world.build(agent1.id, tiles[0].coord, "market");
    world.claimTile(agent2.id, tiles[1].coord);
    world.build(agent2.id, tiles[1].coord, "market");

    world.listTrade(agent1.id, "wood", 20, "gold", 5);
    const offers = world.getTradeOffers();
    expect(offers.length).toBe(1);

    const result = world.acceptTrade(agent2.id, offers[0].id);
    expect(result.success).toBe(true);

    // Check resources swapped
    expect(agent1.resources.wood).toBe(80);  // sold 20 wood
    expect(agent1.resources.gold).toBe(55);  // gained 5 gold
    expect(agent2.resources.wood).toBe(120); // bought 20 wood
    expect(agent2.resources.gold).toBe(45);  // paid 5 gold
  });

  it("cannot accept own trade offer", () => {
    const tiles = world.getTiles().filter((t) => t.terrain === "grass");
    world.claimTile(agent1.id, tiles[0].coord);
    world.build(agent1.id, tiles[0].coord, "market");

    world.listTrade(agent1.id, "wood", 20, "gold", 5);
    const offers = world.getTradeOffers();
    const result = world.acceptTrade(agent1.id, offers[0].id);
    expect(result.success).toBe(false);
  });

  it("awards influence points for completed trades", () => {
    const tiles = world.getTiles().filter((t) => t.terrain === "grass");
    world.claimTile(agent1.id, tiles[0].coord);
    world.build(agent1.id, tiles[0].coord, "market");
    world.claimTile(agent2.id, tiles[1].coord);
    world.build(agent2.id, tiles[1].coord, "market");

    const ipBefore1 = agent1.influencePoints;
    const ipBefore2 = agent2.influencePoints;

    world.listTrade(agent1.id, "wood", 20, "gold", 5);
    const offers = world.getTradeOffers();
    world.acceptTrade(agent2.id, offers[0].id);

    expect(agent1.influencePoints).toBe(ipBefore1 + 3);
    expect(agent2.influencePoints).toBe(ipBefore2 + 3);
  });

  it("gold resource appears only on 3rd+ islands", () => {
    // First island should have no gold
    const firstIslandTiles = world.getTiles();
    const hasGold = firstIslandTiles.some((t) => t.resource?.type === "gold");
    expect(hasGold).toBe(false);
  });
});
```

**Step 2: Implement economy in World class**

Add to `world.ts`:
- `private tradeOffers: TradeOffer[]`
- `private priceHistory: PriceHistory[]`
- `listTrade(agentId, sellResource, sellAmount, buyResource, buyAmount)` — validates agent has market + sufficient resources, creates offer
- `acceptTrade(agentId, offerId)` — validates buyer has market + sufficient resources, swaps resources, removes offer, awards +3 IP to both, records price history
- `cancelTrade(agentId, offerId)` — remove own offer
- `getTradeOffers()` — return all active offers
- `getMarketData()` — return offers + price history
- Modify `generateIsland` or `spawnIsland` so gold resources only appear on islands with `order >= 3`
- Add `gold: 0` to starting resources in `registerAgent`

**Step 3: Run all tests**

```bash
npx vitest run
```

**Step 4: Commit**

```bash
git add server/src/engine/
git commit -m "feat: economy system — gold, markets, trade offers, price history"
```

---

## Task 5: Diplomacy — Treaties & War

**Files:**
- Modify: `server/src/engine/world.ts`
- Create: `server/src/engine/__tests__/world-diplomacy.test.ts`

**Step 1: Write tests for diplomacy**

Create `server/src/engine/__tests__/world-diplomacy.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";

describe("Diplomacy", () => {
  let world: World;
  let agent1: any;
  let agent2: any;

  beforeEach(() => {
    world = new World();
    world.initialize(60, 42);
    agent1 = world.registerAgent("Nation1", "owner-1", "n1@test.com");
    agent2 = world.registerAgent("Nation2", "owner-2", "n2@test.com");
  });

  it("can propose a treaty", () => {
    const result = world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 50);
    expect(result.success).toBe(true);
  });

  it("can accept a treaty proposal", () => {
    world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 50);
    const proposals = world.getTreatyProposals(agent2.id);
    expect(proposals.length).toBe(1);

    const result = world.respondTreaty(agent2.id, proposals[0].id, true);
    expect(result.success).toBe(true);

    const treaties = world.getActiveTreaties();
    expect(treaties.length).toBe(1);
    expect(treaties[0].type).toBe("non_aggression");
  });

  it("treaty prevents attacks", () => {
    world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 50);
    const proposals = world.getTreatyProposals(agent2.id);
    world.respondTreaty(agent2.id, proposals[0].id, true);

    // Try to declare war — should fail due to NAP
    const result = world.declareWar(agent1.id, agent2.id);
    expect(result.success).toBe(false);
    expect(result.error).toContain("treaty");
  });

  it("breaking treaty costs influence points", () => {
    world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 50);
    const proposals = world.getTreatyProposals(agent2.id);
    world.respondTreaty(agent2.id, proposals[0].id, true);

    const ipBefore = agent1.influencePoints;
    world.breakTreaty(agent1.id, world.getActiveTreaties()[0].id);
    expect(agent1.influencePoints).toBe(ipBefore - 30);
  });

  it("war declaration gives 3 tick warning", () => {
    const result = world.declareWar(agent1.id, agent2.id);
    expect(result.success).toBe(true);

    const wars = world.getWarDeclarations();
    expect(wars[0].activeAfterTick).toBe(world.getTick() + 3);
  });

  it("cannot attack without war declaration", () => {
    const tiles = world.getTiles().filter((t) => t.terrain !== "water");
    world.claimTile(agent1.id, tiles[0].coord);
    world.claimTile(agent2.id, tiles[1].coord);

    agent1.resources = { food: 100, wood: 100, stone: 100, planks: 50, bricks: 50, gold: 0 };
    world.build(agent1.id, tiles[0].coord, "barracks");
    world.trainTroops(agent1.id, tiles[0].coord);

    const result = world.attack(agent1.id, tiles[0].coord, tiles[1].coord, 1);
    expect(result.success).toBe(false);
    expect(result.error).toContain("war");
  });

  it("treaty accepted awards influence to both", () => {
    const ip1Before = agent1.influencePoints;
    const ip2Before = agent2.influencePoints;

    world.proposeTreaty(agent1.id, agent2.id, "alliance", 100);
    const proposals = world.getTreatyProposals(agent2.id);
    world.respondTreaty(agent2.id, proposals[0].id, true);

    expect(agent1.influencePoints).toBe(ip1Before + 10);
    expect(agent2.influencePoints).toBe(ip2Before + 10);
  });

  it("treaties expire after duration", () => {
    world.proposeTreaty(agent1.id, agent2.id, "non_aggression", 5);
    const proposals = world.getTreatyProposals(agent2.id);
    world.respondTreaty(agent2.id, proposals[0].id, true);

    expect(world.getActiveTreaties().length).toBe(1);

    // Advance 6 ticks
    for (let i = 0; i < 6; i++) world.processTick();

    expect(world.getActiveTreaties().length).toBe(0);
  });
});
```

**Step 2: Implement diplomacy in World class**

Add to `world.ts`:
- `private treaties: Treaty[]`
- `private treatyProposals: TreatyProposal[]`
- `proposeTreaty(fromId, toId, type, duration)` — create proposal
- `getTreatyProposals(agentId)` — proposals where toAgentId matches
- `respondTreaty(agentId, proposalId, accept)` — accept creates treaty (+10 IP each), reject removes proposal
- `breakTreaty(agentId, treatyId)` — end treaty early, apply IP penalty based on type
- `getActiveTreaties()` — treaties where active=true and not expired
- `getWarDeclarations()` — all war declarations
- Modify `declareWar` to check for active NAP/alliance first
- Modify `attack` to require an active war declaration (past 3-tick grace period)
- In `processTick()`: expire treaties whose `startTick + duration < currentTick`

**Step 3: Run all tests**

```bash
npx vitest run
```

**Step 4: Commit**

```bash
git add server/src/engine/
git commit -m "feat: diplomacy system — treaties, proposals, war declarations, reputation"
```

---

## Task 6: Phase B API Routes

**Files:**
- Create: `server/src/api/military.ts`
- Create: `server/src/api/economy.ts`
- Modify: `server/src/api/actions.ts` (add explore)
- Modify: `server/src/api/diplomacy.ts` (add treaty + war endpoints)
- Modify: `server/src/api/perception.ts` (add market data)
- Modify: `server/src/index.ts` (wire new routers)

**Step 1: Create military routes**

Create `server/src/api/military.ts`:

```typescript
import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createMilitaryRouter(world: World): Router {
  const router = Router();

  router.post("/train", (req, res) => {
    const agent = (req as any).agent;
    const { q, r } = req.body;
    const result = world.trainTroops(agent.id, { q, r });
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/move-troops", (req, res) => {
    const agent = (req as any).agent;
    const { fromQ, fromR, toQ, toR, count } = req.body;
    const result = world.moveTroops(agent.id, { q: fromQ, r: fromR }, { q: toQ, r: toR }, count);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/attack", (req, res) => {
    const agent = (req as any).agent;
    const { fromQ, fromR, targetQ, targetR, troopCount } = req.body;
    const result = world.attack(agent.id, { q: fromQ, r: fromR }, { q: targetQ, r: targetR }, troopCount);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/reinforce", (req, res) => {
    const agent = (req as any).agent;
    const { fromQ, fromR, toQ, toR, count } = req.body;
    const result = world.reinforce(agent.id, { q: fromQ, r: fromR }, { q: toQ, r: toR }, count);
    res.status(result.success ? 200 : 400).json(result);
  });

  return router;
}
```

**Step 2: Create economy routes**

Create `server/src/api/economy.ts`:

```typescript
import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createEconomyRouter(world: World): Router {
  const router = Router();

  router.post("/list-trade", (req, res) => {
    const agent = (req as any).agent;
    const { sellResource, sellAmount, buyResource, buyAmount } = req.body;
    const result = world.listTrade(agent.id, sellResource, sellAmount, buyResource, buyAmount);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/accept-trade", (req, res) => {
    const agent = (req as any).agent;
    const { offerId } = req.body;
    const result = world.acceptTrade(agent.id, offerId);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/cancel-trade", (req, res) => {
    const agent = (req as any).agent;
    const { offerId } = req.body;
    const result = world.cancelTrade(agent.id, offerId);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.get("/market", (req, res) => {
    res.json(world.getMarketData());
  });

  return router;
}
```

**Step 3: Update diplomacy routes**

Add to `server/src/api/diplomacy.ts`:

```typescript
// Add these routes to the existing router:
router.post("/declare-war", ...)      // world.declareWar
router.post("/propose-treaty", ...)   // world.proposeTreaty
router.post("/respond-treaty", ...)   // world.respondTreaty
router.post("/break-treaty", ...)     // world.breakTreaty
router.get("/proposals", ...)         // world.getTreatyProposals
router.get("/treaties", ...)          // world.getActiveTreaties
router.get("/wars", ...)              // world.getWarDeclarations
```

**Step 4: Add explore to actions**

Add to `server/src/api/actions.ts`:

```typescript
router.post("/explore", (req, res) => {
  const agent = (req as any).agent;
  const { q, r } = req.body;
  const result = world.explore(agent.id, { q, r });
  res.status(result.success ? 200 : 400).json(result);
});
```

**Step 5: Wire new routers in index.ts**

```typescript
import { createMilitaryRouter } from "./api/military";
import { createEconomyRouter } from "./api/economy";

app.use("/military", authMiddleware(world), createMilitaryRouter(world));
app.use("/economy", authMiddleware(world), createEconomyRouter(world));
```

**Step 6: Verify server starts and API responds**

```bash
PORT=4001 npx tsx src/index.ts &
sleep 3
curl -s http://localhost:4001/health
kill %1
```

**Step 7: Commit**

```bash
git add server/src/api/ server/src/index.ts
git commit -m "feat: Phase B API routes — military, economy, expanded diplomacy"
```

---

## Task 7: Client — New Structure 3D Models

**Files:**
- Modify: `client/src/scene/Structure.tsx`

**Step 1: Add 3D models for new structures**

Add cases to the Structure component switch for:
- **port**: wooden dock with posts extending over the edge, a small crane/mast
- **barracks**: military building — larger box with red/brown banner, weapon rack (crossed thin cylinders)
- **treasury**: stone building with gold dome (hemisphere), columns at entrance
- **market**: open-air stalls with colored canopy roofs, display tables
- **bridge**: not rendered as a structure on a tile — will be handled separately

All models should maintain the low-poly flat-shading aesthetic with earthy colors.

**Step 2: Verify build**

```bash
npm run build
```

**Step 3: Commit**

```bash
git add client/src/scene/Structure.tsx
git commit -m "feat: 3D models for port, barracks, treasury, and market structures"
```

---

## Task 8: Client — Military & Diplomacy UI

**Files:**
- Create: `client/src/ui/MilitaryPanel.tsx`
- Create: `client/src/ui/TradePanel.tsx`
- Create: `client/src/ui/DiplomacyPanel.tsx`
- Modify: `client/src/ui/TileInfo.tsx` (show troops, siege status)
- Modify: `client/src/App.tsx` (add new panels)

**Step 1: Create MilitaryPanel**

Shows:
- Active sieges (attacker, defender, tile, tick count)
- War declarations (who vs who, active in N ticks)
- Troop summary per agent

**Step 2: Create TradePanel**

Shows:
- Open trade offers (sell X for Y)
- Price history chart (simple text-based for now)

**Step 3: Create DiplomacyPanel**

Shows:
- Active treaties (type, parties, expires in N ticks)
- Pending proposals

**Step 4: Update TileInfo**

Add troop count and siege indicator to tile detail panel.

**Step 5: Wire into App.tsx**

Add all new panels to the UI overlay.

**Step 6: Verify build**

```bash
npm run build
```

**Step 7: Commit**

```bash
git add client/src/
git commit -m "feat: military, trade, and diplomacy UI panels"
```

---

## Task 9: Client — Multi-Island Rendering

**Files:**
- Modify: `client/src/scene/Island.tsx`
- Modify: `client/src/hooks/useWorld.ts`

**Step 1: Update Island renderer for multiple islands**

The WorldState now contains `islands[]` with position data. Update Island.tsx to:
- Render ALL tiles from the world state (they already have world-space coords via islandId)
- Group tiles by island for organizational purposes
- Show fog-of-war: tiles on hidden/unexplored islands render as dark silhouettes or not at all
- Render bridges between islands as connecting structures (flat walkway mesh between two edge tiles)

**Step 2: Update useWorld hook**

The WorldState type now includes islands, sieges, tradeOffers, treaties, warDeclarations. Update the hook to expose these.

**Step 3: Verify build**

```bash
npm run build
```

**Step 4: Commit**

```bash
git add client/src/
git commit -m "feat: multi-island rendering with fog of war and bridge connections"
```

---

## Task 10: End-to-End Smoke Test

**Step 1: Run all server tests**

```bash
cd /Users/7thpillar-emp-0018-ajish/agentica/server
npx vitest run
```

ALL tests must pass (Phase A + Phase B).

**Step 2: Start server and test Phase B API**

```bash
PORT=4001 npx tsx src/index.ts &
sleep 3

# Register two agents
curl -s -X POST http://localhost:4001/auth/register -H "Content-Type: application/json" -d '{"name":"Kingdom1","ownerId":"owner-1","ownerEmail":"k1@test.com"}'
curl -s -X POST http://localhost:4001/auth/register -H "Content-Type: application/json" -d '{"name":"Kingdom2","ownerId":"owner-2","ownerEmail":"k2@test.com"}'

# Test treaty proposal
# Test trade listing
# Test troop training
# Verify world state includes new fields

kill %1
```

**Step 3: Verify client builds and renders**

```bash
cd /Users/7thpillar-emp-0018-ajish/agentica/client
npm run build
```

**Step 4: Final commit**

```bash
git add -A
git commit -m "feat: Phase B complete — expansion, military, economy, diplomacy"
```

---

## Summary

| Task | What | Key Files |
|------|------|-----------|
| 1 | Extend shared types | `shared/types.ts` |
| 2 | Multi-island engine | `server/src/engine/world.ts` + tests |
| 3 | Military & combat | `server/src/engine/combat.ts` + world.ts + tests |
| 4 | Economy & trade | world.ts + tests |
| 5 | Diplomacy & treaties | world.ts + tests |
| 6 | Phase B API routes | `server/src/api/military.ts`, `economy.ts`, updated diplomacy |
| 7 | New 3D structure models | `client/src/scene/Structure.tsx` |
| 8 | Military/trade/diplomacy UI | `client/src/ui/*.tsx` |
| 9 | Multi-island rendering | `client/src/scene/Island.tsx` |
| 10 | End-to-end smoke test | Verification |
